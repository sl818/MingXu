<?php
/**
 * 新渠道凭证安全单测（阶段 4 · F1）：
 *   - 保存后 app_settings 三键是 AES-256-GCM 密文（不等于明文、可被 lb_secret_decrypt 还原）；
 *   - 空值=保留 / clear:true=清除 / 两者同传=拒绝；非法输入中文报错且不回显；
 *   - status 只回布尔，不含任何明文片段；lb_secret_ready()=false 时 fail-closed（子进程实测）；
 *   - 静态断言：push.php 不读环境变量、不读 config.php（渠道凭证来源约束）；
 *   - tools/push_test.php 新渠道参数、输出脱敏、退出码（--check 模式不联网）。
 *
 * 运行：
 *   C:\Users\slgzs\AppData\Local\Temp\php82\php.exe e2e\test-notify-secret.php
 */

define('LIFEBOARD_API', 1);

/* secret_box 的依赖替身（与 e2e/test-mailer.php 同款）：只走进程内数组，不碰真库 */
$GLOBALS['TEST_SETTINGS'] = ['mail_secret_key' => str_repeat('a', 64)];
$GLOBALS['TEST_MAIL_SECRET'] = '';

function lb_config(): array
{
    return ['mail_secret' => (string)($GLOBALS['TEST_MAIL_SECRET'] ?? '')];
}

function lb_setting(string $key, string $default = ''): string
{
    return (string)($GLOBALS['TEST_SETTINGS'][$key] ?? $default);
}

function lb_save_settings(array $kv): void
{
    foreach ($kv as $k => $v) {
        $GLOBALS['TEST_SETTINGS'][$k] = $v;
    }
}

require __DIR__ . '/../api/push.php';
require __DIR__ . '/../api/secret_box.php';

$pass = 0;
$fail = 0;

function chk(string $name, $cond, string $note = ''): void
{
    global $pass, $fail;
    if ($cond) {
        $pass++;
        echo "  ✓ " . $name . PHP_EOL;
    } else {
        $fail++;
        echo "  ✗ " . $name . ($note !== '' ? '  [' . $note . ']' : '') . PHP_EOL;
    }
}

function mk_db(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    return $pdo;
}

/** 跑子进程（可传 stdin），返回 [exitCode, stdout, stderr]；$target 默认本脚本 */
function run_php(array $args, string $stdin = '', array $ini = [], ?string $target = null): array
{
    $cmd = [PHP_BINARY];
    foreach ($ini as $k => $v) {
        $cmd[] = '-d';
        $cmd[] = $k . '=' . $v;
    }
    $cmd[] = $target !== null ? $target : __FILE__;
    foreach ($args as $a) {
        $cmd[] = $a;
    }
    $descr = [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
    $proc = proc_open($cmd, $descr, $pipes);
    if (!is_resource($proc)) {
        return [-1, '', 'proc_open failed'];
    }
    fwrite($pipes[0], $stdin);
    fclose($pipes[0]);
    $out = stream_get_contents($pipes[1]);
    $err = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($proc);
    return [$code, (string)$out, (string)$err];
}

$DT = 'https://oapi.dingtalk.com/robot/send?access_token=abcdef1234567890abcd';
$FS = 'https://open.feishu.cn/open-apis/bot/v2/hook/abcdef12-3456_7890';
$SC = 'scx-12345-ABCDEFGHIJKLMNOPQRSTUVWX';
$SC_OLD_SCTP = 'sctp12345tABCDEFGHIJKLMNOPQRSTUV';
$SC_OLD_SCT = 'SCT123456TABCDEFGHIJKLMNOP';
$CLI = __DIR__ . '/../tools/push_test.php';

/* 子进程模式：openssl_encrypt/decrypt 被 disable_functions 禁用 → lb_secret_ready()=false */
if (($argv[1] ?? '') === '--ready-false') {
    chk('ready=false（openssl 加密函数被禁用）', lb_secret_ready() === false);
    $pdo = mk_db();
    $pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_secret_dingtalk', 'dummy-cipher']);
    $st = lb_notify_secret_status($pdo);
    chk('ready=false 时 status ready=false 且 usable=false',
        $st['ready'] === false && $st['channels']['dingtalk']['configured'] === true
        && $st['channels']['dingtalk']['usable'] === false);
    $res = lb_notify_secret_set($pdo, 'feishu', $FS);
    chk('ready=false 时保存 fail-closed', $res['ok'] === false && strpos($res['error'], '加密组件不可用') !== false);
    $err = '';
    $plain = lb_notify_secret_get($pdo, 'dingtalk', $err);
    chk('ready=false 时读取 fail-closed', $plain === '' && strpos($err, '加密组件不可用') !== false);
    echo "READY_FALSE pass={$pass} fail={$fail}" . PHP_EOL;
    exit($fail > 0 ? 1 : 0);
}

$pdo = mk_db();

echo "[1] 保存 → 密文落库 → 解密读回" . PHP_EOL;
$r1 = lb_notify_secret_set($pdo, 'dingtalk', $DT);
chk('钉钉凭证保存成功', $r1['ok'] === true, (string)($r1['error'] ?? ''));
$st1 = $pdo->prepare('SELECT v FROM app_settings WHERE k = ?');
$st1->execute(['notify_secret_dingtalk']);
$encDT = (string)$st1->fetchColumn();
chk('app_settings 值非空且不等于明文', $encDT !== '' && $encDT !== $DT && strpos($encDT, 'access_token=') === false);
chk('库里不是明文片段', strpos($encDT, 'abcdef1234567890abcd') === false);
chk('密文可被 lb_secret_decrypt 还原', lb_secret_decrypt($encDT) === $DT);
$err = '';
$gotDT = lb_notify_secret_get($pdo, 'dingtalk', $err);
chk('读取凭证明文一致', $gotDT === $DT && $err === '');
$st = lb_notify_secret_status($pdo);
chk('status：钉钉 configured/usable 均 true', $st['ready'] === true
    && $st['channels']['dingtalk'] === ['configured' => true, 'usable' => true]);
chk('status：未配置渠道 false', $st['channels']['feishu'] === ['configured' => false, 'usable' => false]
    && $st['channels']['scmax'] === ['configured' => false, 'usable' => false]);

echo "[2] 保存/保留/清除/冲突语义（lb_notify_secret_apply）" . PHP_EOL;
$keep = lb_notify_secret_apply($pdo, 'dingtalk', ['value' => '   ']);
chk('空值且无 clear = 保留原值', $keep['ok'] === true && lb_notify_secret_get($pdo, 'dingtalk') === $DT);
$both = lb_notify_secret_apply($pdo, 'dingtalk', ['value' => $FS, 'clear' => true]);
chk('value 与 clear 同传被拒', $both['ok'] === false && strpos($both['error'], '不能同时') !== false);
chk('同传被拒后原值未变', lb_notify_secret_get($pdo, 'dingtalk') === $DT);
$badCh = lb_notify_secret_apply($pdo, 'sms', ['value' => 'x']);
chk('未知渠道被拒', $badCh['ok'] === false);
$badV = lb_notify_secret_apply($pdo, 'feishu', ['value' => 'https://evil.example.com/open-apis/bot/v2/hook/abcdef123456']);
chk('非法飞书 URL 被拒且提示中文', $badV['ok'] === false && strpos($badV['error'], '飞书机器人地址不合法') !== false);
chk('非法值未落库', lb_notify_secret_status($pdo)['channels']['feishu']['configured'] === false);
$okFS = lb_notify_secret_apply($pdo, 'feishu', ['value' => $FS]);
chk('飞书凭证保存成功', $okFS['ok'] === true && lb_notify_secret_get($pdo, 'feishu') === $FS);
$clr = lb_notify_secret_apply($pdo, 'dingtalk', ['clear' => true]);
chk('clear:true 清除成功', $clr['ok'] === true);
$err = '';
chk('清除后读取为空并提示未配置', lb_notify_secret_get($pdo, 'dingtalk', $err) === ''
    && strpos($err, '未配置') !== false);
$cnt = (int)$pdo->query("SELECT COUNT(*) FROM app_settings WHERE k = 'notify_secret_dingtalk'")->fetchColumn();
chk('清除后键已删除', $cnt === 0);
lb_notify_secret_set($pdo, 'dingtalk', $DT);

echo "[3] Server酱 Max 只接受 scx- 新 key / 拒绝旧 key / 覆盖保存" . PHP_EOL;
$badOld = lb_notify_secret_set($pdo, 'scmax', $SC_OLD_SCTP);
chk('旧 sctp key 被拒且提示 scx-', $badOld['ok'] === false && strpos($badOld['error'], 'scx-') !== false
    && lb_notify_secret_get($pdo, 'scmax') === '');
$badSct = lb_notify_secret_set($pdo, 'scmax', $SC_OLD_SCT);
chk('旧 SCT key 被拒', $badSct['ok'] === false);
$okSC = lb_notify_secret_set($pdo, 'scmax', $SC);
chk('scx 新 key 保存成功', $okSC['ok'] === true && lb_notify_secret_get($pdo, 'scmax') === $SC);
$SC2 = 'scx-12345-ZYXWVUTSRQPONMLKJIHGFEDC';
$okOver = lb_notify_secret_set($pdo, 'scmax', $SC2);
chk('scx 新 key 可覆盖保存', $okOver['ok'] === true && lb_notify_secret_get($pdo, 'scmax') === $SC2);
lb_notify_secret_set($pdo, 'scmax', $SC);

/* 旧版本残留：库里已有旧 sctp 密文时 status 必须如实标为不可用（等管理员覆盖） */
$pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
    ->execute(['notify_secret_scmax', lb_secret_encrypt($SC_OLD_SCTP)]);
$stResid = lb_notify_secret_status($pdo);
chk('库中残留旧 sctp key：configured=true 但 usable=false',
    $stResid['channels']['scmax'] === ['configured' => true, 'usable' => false]);
lb_notify_secret_set($pdo, 'scmax', $SC);

echo "[4] status 唯一形状与零泄露" . PHP_EOL;
$stAll = lb_notify_secret_status($pdo);
$jSt = (string)json_encode($stAll, JSON_UNESCAPED_UNICODE);
chk('status 顶层只有 ready/channels', array_keys($stAll) === ['ready', 'channels']);
chk('每个渠道只有 configured/usable 两个布尔',
    array_keys($stAll['channels']['dingtalk']) === ['configured', 'usable']
    && is_bool($stAll['channels']['dingtalk']['configured'])
    && is_bool($stAll['channels']['dingtalk']['usable']));
chk('status JSON 不含任何凭证片段', strpos($jSt, 'abcdef1234567890abcd') === false
    && strpos($jSt, 'abcdef12-3456_7890') === false
    && strpos($jSt, 'ABCDEFGHIJKLMNOPQRSTUVWX') === false
    && strpos($jSt, 'oapi.dingtalk.com') === false
    && strpos($jSt, 'open.feishu.cn') === false);
chk('status 无长度/哈希类字段', strpos($jSt, 'len') === false && strpos($jSt, 'hash') === false);

echo "[5] 静态约束：渠道凭证不读环境变量 / config.php" . PHP_EOL;
$src = (string)file_get_contents(__DIR__ . '/../api/push.php');
chk('push.php 无 getenv(', strpos($src, 'getenv(') === false);
chk('push.php 无 lb_config(', strpos($src, 'lb_config(') === false);
chk('push.php 无 $_ENV / $_SERVER', strpos($src, '$_ENV') === false && strpos($src, '$_SERVER') === false);
chk('凭证键名三处齐备', strpos($src, "'notify_secret_dingtalk'") !== false
    && strpos($src, "'notify_secret_feishu'") !== false
    && strpos($src, "'notify_secret_scmax'") !== false);

echo "[6] 发送器闭包 lb_notify_channel_sender" . PHP_EOL;
$pdo->exec("DELETE FROM app_settings WHERE k = 'notify_secret_feishu'");
{
    $calls = 0;
    $fake = function (string $url, string $payload) use (&$calls) {
        $calls++;
        return ['http' => 200, 'body' => '{"errcode":0,"errmsg":"ok"}', 'error' => '', 'headers' => []];
    };
    $fn = lb_notify_channel_sender($pdo, 'dingtalk', $fake, function (int $ms): void {});
    $why = '';
    $ok = $fn(['id' => 7], '该吃药了', $why);
    chk('已配置渠道发送器能发出', $ok === true && $calls === 1 && $why === '');
    $fn2 = lb_notify_channel_sender($pdo, 'feishu', $fake, function (int $ms): void {});
    $why = '';
    $ok2 = $fn2(['id' => 7], '该吃药了', $why);
    chk('未配置渠道返回中文原因且不发请求', $ok2 === false && $calls === 1 && strpos($why, '未配置') !== false);
}

echo "[7] tools/push_test.php 新渠道 CLI（--check 不联网）" . PHP_EOL;
{
    $r = run_php(['--channel', 'dingtalk', '--secret-stdin', '--check'], $DT, [], $CLI);
    chk('钉钉 --check 退出码 0', $r[0] === 0, 'code=' . $r[0] . ' err=' . $r[2]);
    chk('钉钉 --check 输出脱敏目标', strpos($r[1], 'access_token=****') !== false
        && strpos($r[1], 'abcdef1234567890abcd') === false, $r[1]);
    $r = run_php(['--channel', 'feishu', '--secret', $FS, '--check'], '', [], $CLI);
    chk('飞书 --check 退出码 0 且脱敏', $r[0] === 0 && strpos($r[1], 'hook/****') !== false
        && strpos($r[1], 'abcdef12-3456_7890') === false, $r[1] . $r[2]);
    $r = run_php(['--channel', 'scmax', '--secret-stdin', '--check'], $SC, [], $CLI);
    chk('SCMax --check 退出码 0 且脱敏', $r[0] === 0 && strpos($r[1], '<uid>.max.ft07.com/v1/send') !== false
        && strpos($r[1], 'ABCDEFGHIJKLMNOPQRSTUVWX') === false, $r[1] . $r[2]);
    $r = run_php(['--channel', 'scmax', '--secret', 'bad-key', '--check'], '', [], $CLI);
    chk('非法凭证退出码 2 且不回显输入', $r[0] === 2 && strpos($r[2], 'SendKey 不合法') !== false
        && strpos($r[2], 'bad-key') === false, $r[2]);
    $r = run_php(['--channel', 'scmax', '--secret-stdin', '--check'], $SC_OLD_SCTP, [], $CLI);
    chk('旧 sctp key 退出码 2 且不回显输入', $r[0] === 2 && strpos($r[2], 'SendKey 不合法') !== false
        && strpos($r[2], $SC_OLD_SCTP) === false, $r[2]);
    $r = run_php(['--channel', 'sms', '--secret', 'x', '--check'], '', [], $CLI);
    chk('未知渠道退出码 2', $r[0] === 2 && strpos($r[2], '未知的通知渠道') !== false, $r[2]);
    $r = run_php(['--channel', 'dingtalk', '--secret-stdin', '--check'], '', [], $CLI);
    chk('缺凭证退出码 2', $r[0] === 2 && strpos($r[2], '缺少凭证') !== false, $r[2]);
    $r = run_php(['--help'], '', [], $CLI);
    chk('--help 退出码 0', $r[0] === 0 && strpos($r[1], '用法') !== false);
    chk('CLI 不写库（文件无数据库/配置写入调用）', strpos((string)file_get_contents($CLI), 'lb_notify_secret_set') === false
        && strpos((string)file_get_contents($CLI), 'lb_db(') === false
        && strpos((string)file_get_contents($CLI), 'lb_save_settings') === false);
}

echo "[8] lb_secret_ready()=false 子进程实测" . PHP_EOL;
{
    $r = run_php(['--ready-false'], '', ['disable_functions' => 'openssl_encrypt,openssl_decrypt']);
    chk('ready=false 子进程 4 项全过', $r[0] === 0 && strpos($r[1], 'READY_FALSE pass=4 fail=0') !== false,
        'code=' . $r[0] . ' out=' . $r[1] . ' err=' . $r[2]);
}

echo "[9] A① 权限接线（status 只读 lb_auth / save·test 仍 lb_admin）" . PHP_EOL;
{
    $apiSrc = (string)file_get_contents(__DIR__ . '/../api.php');
    $grab = function (string $caseName) use ($apiSrc): string {
        $pos = strpos($apiSrc, "case '" . $caseName . "':");
        if ($pos === false) {
            return '';
        }
        $rest = substr($apiSrc, $pos);
        $end = strpos($rest, 'break;');
        return $end === false ? $rest : substr($rest, 0, $end + 6);
    };
    $blkStatus = $grab('notify_secret_status');
    $blkSave = $grab('notify_secret_save');
    $blkTest = $grab('notify_secret_test');
    chk('status 分支存在且调 lb_auth() 不调 lb_admin()',
        $blkStatus !== '' && strpos($blkStatus, 'lb_auth();') !== false
        && strpos($blkStatus, 'lb_admin(') === false);
    chk('status 仍 GET-only（非 GET 405）',
        strpos($blkStatus, "lb_fail('请使用 GET', 405") !== false);
    chk('save 仍 POST + lb_admin + CSRF',
        $blkSave !== '' && strpos($blkSave, 'lb_require_post();') !== false
        && strpos($blkSave, 'lb_admin();') !== false && strpos($blkSave, 'lb_require_csrf();') !== false);
    chk('test 仍 POST + lb_admin + CSRF',
        $blkTest !== '' && strpos($blkTest, 'lb_require_post();') !== false
        && strpos($blkTest, 'lb_admin();') !== false && strpos($blkTest, 'lb_require_csrf();') !== false);
    chk('status 响应只含 ok/ready/channels（不回显凭证）',
        strpos($blkStatus, "'ok' => true") !== false && strpos($blkStatus, "'ready'") !== false
        && strpos($blkStatus, "'channels'") !== false && strpos($blkStatus, 'value') === false);
}

echo PHP_EOL . "结果：通过 {$pass} / 失败 {$fail}" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
