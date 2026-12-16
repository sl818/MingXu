<?php
/**
 * 命令行发送测试：验证通知渠道凭证是否真的能到手机 / 群。
 *
 * 用法：
 *   企微（旧用法，保持不变）：
 *     php tools/push_test.php "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx"
 *     php tools/push_test.php "https://..." "自定义内容"
 *     LB_PUSH_WEBHOOK="https://..." php tools/push_test.php
 *   新渠道（阶段 4 · F1）：钉钉 / 飞书 / SCMax（Server酱）
 *     echo -n "<webhook 或 SendKey>" | php tools/push_test.php --channel dingtalk --secret-stdin
 *     echo -n "<...>" | php tools/push_test.php --channel feishu   --secret-stdin --msg "标题|正文"
 *     echo -n "<...>" | php tools/push_test.php --channel scmax    --secret-stdin
 *     php tools/push_test.php --channel scmax --secret "<key>"      # 不推荐：argv 在 ps 里可见
 *     php tools/push_test.php --channel dingtalk --secret-stdin --check   # 只校验格式、不发（不联网）
 *
 * 纪律：
 *   - 只允许命令行运行。浏览器访问一律拒绝。
 *   - 这个文件不写任何配置、不落库、不留任何痕迹；key 属于敏感信息，输出一律脱敏。
 *   - 新渠道走与产品相同的白名单校验与发送器（lb_notify_secret_check / lb_notify_dispatch）。
 *
 * 退出码：0 成功（--check 时=格式通过） · 1 发送失败 · 2 用法或校验错误
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo "这个脚本只能在命令行运行。\n";
    exit(1);
}

define('LIFEBOARD_API', 1);

require __DIR__ . '/../api/push.php';

/* 脱敏：只留前 8 位和后 4 位，方便确认填的是哪一条，又不至于泄露 */
function lb_mask(string $url): string
{
    if (!preg_match('/key=([^&]+)/', $url, $m)) {
        return $url === '' ? '(空)' : substr($url, 0, 40) . '…';
    }
    $k = $m[1];
    $n = strlen($k);
    if ($n <= 12) {
        return 'key=' . substr($k, 0, 4) . '****';
    }
    return 'key=' . substr($k, 0, 8) . '****' . substr($k, -4);
}

$args = array_slice($argv, 1);

/* 新渠道模式：只要出现 --channel 就走新路径；否则保持旧企微用法 */
$channel = '';
if (in_array('--channel', $args, true)) {
    $i = array_search('--channel', $args, true);
    $channel = isset($args[$i + 1]) ? (string)$args[$i + 1] : '';
} elseif (in_array('--help', $args, true) || in_array('-h', $args, true)) {
    echo "用法：\n"
        . "  旧版（企业微信）：php tools/push_test.php \"<webhook>\" [\"内容\"]\n"
        . "  新版（钉钉/飞书/SCMax）：php tools/push_test.php --channel <dingtalk|feishu|scmax> --secret-stdin [--msg \"内容\"] [--check]\n";
    exit(0);
}

if ($channel !== '') {
    $secVal = '';
    $msg = '';
    $useStdin = in_array('--secret-stdin', $args, true);
    $checkOnly = in_array('--check', $args, true);
    $i = array_search('--secret', $args, true);
    if ($i !== false && isset($args[$i + 1])) {
        $secVal = (string)$args[$i + 1];
    }
    $m = array_search('--msg', $args, true);
    if ($m !== false && isset($args[$m + 1])) {
        $msg = (string)$args[$m + 1];
    }
    if (!in_array($channel, lb_notify_channel_ids(), true)) {
        fwrite(STDERR, '未知的通知渠道（可选：dingtalk / feishu / scmax）' . PHP_EOL);
        exit(2);
    }
    if ($useStdin) {
        $in = stream_get_contents(STDIN);
        $secVal = $in === false ? '' : trim($in);
    }
    if ($secVal === '') {
        fwrite(STDERR, '缺少凭证：请用 --secret-stdin 从标准输入提供（推荐），或 --secret 传参' . PHP_EOL);
        exit(2);
    }
    $chk = lb_notify_secret_check($channel, $secVal);
    if (!$chk['ok']) {
        /* 校验文案不含输入值；再统一过一遍脱敏兜底 */
        fwrite(STDERR, lb_notify_redact($chk['error'], [$secVal]) . PHP_EOL);
        exit(2);
    }
    if ($msg === '') {
        $msg = "明序 测试消息\n"
            . '时间是 ' . date('Y-m-d H:i:s') . "\n"
            . '如果你在手机上看到这条，说明推送通道已经通了。';
    }
    $lines = [
        '渠道：' . lb_notify_channel_cn($channel) . '（' . $channel . '）',
        '目标：' . lb_notify_target_masked($channel, $secVal),
    ];
    if ($checkOnly) {
        $lines[] = '凭证格式：通过';
        $lines[] = '结果：仅校验（未发送）';
        echo implode(PHP_EOL, $lines), PHP_EOL;
        exit(0);
    }
    $start = microtime(true);
    $why = '';
    $ok = lb_notify_dispatch($channel, $secVal, $msg, $why);
    $cost = (int)round((microtime(true) - $start) * 1000);
    $lines[] = '结果：' . ($ok ? '成功' : '失败');
    $lines[] = '耗时：' . $cost . ' ms';
    if (!$ok) {
        $lines[] = '原因：' . lb_notify_redact($why, [$secVal]);
    }
    echo implode(PHP_EOL, $lines), PHP_EOL;
    exit($ok ? 0 : 1);
}

/* ===== 以下是旧企业微信用法，行为保持不变 ===== */
$webhook = getenv('LB_PUSH_WEBHOOK') ?: ($args[0] ?? '');
$msg = $args[1] ?? '';

if ($msg === '') {
    $msg = "明序 测试消息\n"
        . '时间是 ' . date('Y-m-d H:i:s') . "\n"
        . '如果你在手机上看到这条，说明推送通道已经通了。';
}

$start = microtime(true);
$ok = lb_push_send($webhook, $msg, $err);
$cost = (int)round((microtime(true) - $start) * 1000);

$lines = [
    'webhook：' . lb_mask($webhook),
    '结果：' . ($ok ? '成功' : '失败'),
    '耗时：' . $cost . ' ms',
];
if (!$ok) {
    $lines[] = '原因：' . $err;
}

echo implode(PHP_EOL, $lines), PHP_EOL;
exit($ok ? 0 : 1);
