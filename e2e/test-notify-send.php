<?php
/**
 * 新通知渠道（钉钉 / 飞书 / SCMax）协议单测：不发真实网络请求。
 *
 * 覆盖：
 *   URL/凭证白名单（SSRF）、目标 URL 拼装、请求体与截断/标记、响应解释（HTTP+业务码双判）、
 *   重试策略（400/401/403 不重试、429 Retry-After、5xx/网络有界重试）、脱敏、
 *   限流计数（sqlite 内存 + 注入时间）。
 *
 * 运行：
 *   C:\Users\slgzs\AppData\Local\Temp\php82\php.exe e2e\test-notify-send.php
 */

define('LIFEBOARD_API', 1);

require __DIR__ . '/../api/push.php';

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

/** 假 HTTP：按顺序吐出预设响应（最后一条可重复），记录调用次数与 URL。 */
function fake_http(array $responses, int &$calls, array &$urls): callable
{
    $calls = 0;
    $urls = [];
    return function (string $url, string $payload) use (&$calls, &$urls, $responses) {
        $urls[] = $url;
        $i = $calls < count($responses) ? $calls : count($responses) - 1;
        $r = $responses[$i];
        $r['_payload'] = $payload;
        $calls++;
        return $r;
    };
}

function fake_sleep(array &$waits): callable
{
    $waits = [];
    return function (int $ms) use (&$waits): void {
        $waits[] = $ms;
    };
}

function resp(int $http, ?string $body, array $headers = [], string $error = ''): array
{
    return ['http' => $http, 'body' => $body, 'error' => $error, 'headers' => $headers];
}

$DT = 'https://oapi.dingtalk.com/robot/send?access_token=abcdef1234567890abcd';
$FS = 'https://open.feishu.cn/open-apis/bot/v2/hook/abcdef12-3456_7890';
$SC = 'scx-12345-ABCDEFGHIJKLMNOPQRSTUVWX';
$SC_OLD_SCTP = 'sctp12345tABCDEFGHIJKLMNOPQRSTUV';
$SC_OLD_SCT = 'SCT123456TABCDEFGHIJKLMNOP';

echo "[1] 渠道 id 与中文名" . PHP_EOL;
chk('三渠道 id 顺序固定', lb_notify_channel_ids() === ['dingtalk', 'feishu', 'scmax']);
chk('中文名齐备', lb_notify_channel_cn('dingtalk') === '钉钉'
    && lb_notify_channel_cn('feishu') === '飞书'
    && lb_notify_channel_cn('scmax') === 'Server酱');

echo "[2] 钉钉凭证白名单" . PHP_EOL;
chk('标准钉钉 webhook 通过', lb_notify_secret_check('dingtalk', $DT)['ok'] === true);
chk('http 明文拒绝', lb_notify_secret_check('dingtalk', str_replace('https://', 'http://', $DT))['ok'] === false);
chk('相似域名拒绝', lb_notify_secret_check('dingtalk', 'https://oapi.dingtalk.com.evil.com/robot/send?access_token=abcdef1234567890abcd')['ok'] === false);
chk('错误路径拒绝', lb_notify_secret_check('dingtalk', 'https://oapi.dingtalk.com/robot/other?access_token=abcdef1234567890abcd')['ok'] === false);
chk('带多余参数拒绝', lb_notify_secret_check('dingtalk', $DT . '&foo=1')['ok'] === false);
chk('缺 access_token 拒绝', lb_notify_secret_check('dingtalk', 'https://oapi.dingtalk.com/robot/send')['ok'] === false);
chk('token 太短拒绝', lb_notify_secret_check('dingtalk', 'https://oapi.dingtalk.com/robot/send?access_token=abc')['ok'] === false);
chk('带 userinfo 拒绝', lb_notify_secret_check('dingtalk', 'https://u:p@oapi.dingtalk.com/robot/send?access_token=abcdef1234567890abcd')['ok'] === false);
chk('非 443 端口拒绝', lb_notify_secret_check('dingtalk', 'https://oapi.dingtalk.com:8443/robot/send?access_token=abcdef1234567890abcd')['ok'] === false);
chk('带 fragment 拒绝', lb_notify_secret_check('dingtalk', $DT . '#x')['ok'] === false);
chk('错误文案不回显输入', strpos(lb_notify_secret_check('dingtalk', 'https://evil.com/x?access_token=SECRETSECRET1234')['error'], 'SECRETSECRET') === false);

echo "[3] 飞书凭证白名单" . PHP_EOL;
chk('标准飞书 webhook 通过', lb_notify_secret_check('feishu', $FS)['ok'] === true);
chk('http 拒绝', lb_notify_secret_check('feishu', str_replace('https://', 'http://', $FS))['ok'] === false);
chk('错 host 拒绝', lb_notify_secret_check('feishu', 'https://open.larksuite.com/open-apis/bot/v2/hook/abcdef123456')['ok'] === false);
chk('带 query 拒绝', lb_notify_secret_check('feishu', $FS . '?a=1')['ok'] === false);
chk('错路径拒绝', lb_notify_secret_check('feishu', 'https://open.feishu.cn/open-apis/bot/v1/hook/abcdef123456')['ok'] === false);
chk('hook 段太短拒绝', lb_notify_secret_check('feishu', 'https://open.feishu.cn/open-apis/bot/v2/hook/abc')['ok'] === false);
chk('端口 8443 拒绝', lb_notify_secret_check('feishu', 'https://open.feishu.cn:8443/open-apis/bot/v2/hook/abcdef123456')['ok'] === false);

echo "[4] Server酱 Max SendKey（只认 scx- 新 Key）与目标 URL" . PHP_EOL;
chk('scx 新 key 通过', lb_notify_secret_check('scmax', $SC)['ok'] === true);
chk('旧 sctp key 拒绝', lb_notify_secret_check('scmax', $SC_OLD_SCTP)['ok'] === false);
chk('旧 SCT key 拒绝', lb_notify_secret_check('scmax', $SC_OLD_SCT)['ok'] === false);
chk('大写前缀拒绝', lb_notify_secret_check('scmax', 'SCX-12345-ABCDEFGHIJKLMNOPQRSTUVWX')['ok'] === false);
chk('uid 非数字拒绝', lb_notify_secret_check('scmax', 'scx-abcde-ABCDEFGHIJKLMNOPQRSTUVWX')['ok'] === false);
chk('后段非 24 位拒绝', lb_notify_secret_check('scmax', 'scx-12345-ABCDEFGHIJKLMNOPQRSTUV')['ok'] === false
    && lb_notify_secret_check('scmax', $SC . 'X')['ok'] === false);
chk('乱串拒绝', lb_notify_secret_check('scmax', 'not-a-sendkey')['ok'] === false);
chk('带空白拒绝', lb_notify_secret_check('scmax', $SC . ' x')['ok'] === false);
chk('未知渠道拒绝', lb_notify_secret_check('sms', 'whatever')['ok'] === false);
chk('钉钉 URL 原样返回', lb_notify_target_url('dingtalk', $DT) === $DT);
chk('飞书 URL 原样返回', lb_notify_target_url('feishu', $FS) === $FS);
chk('scx 目标 URL 走 Max 新版 /v1/send', lb_notify_target_url('scmax', $SC) === 'https://12345.max.ft07.com/v1/send');
chk('旧 sctp/SCT key 无目标 URL', lb_notify_target_url('scmax', $SC_OLD_SCTP) === ''
    && lb_notify_target_url('scmax', $SC_OLD_SCT) === '');
chk('脱敏目标不含凭证', strpos(lb_notify_target_masked('scmax', $SC), 'ABCDEFGH') === false
    && lb_notify_target_masked('scmax', $SC) === '<uid>.max.ft07.com/v1/send'
    && strpos(lb_notify_target_masked('dingtalk', $DT), 'abcdef1234') === false
    && strpos(lb_notify_target_masked('feishu', $FS), 'abcdef12') === false);

echo "[5] 请求体与截断 / 固定标记" . PHP_EOL;
$dj = json_decode((string)lb_notify_payload('dingtalk', "该吃药了\n阿莫西林 1 片"), true);
chk('钉钉 payload 形状', is_array($dj) && $dj['msgtype'] === 'text'
    && strpos($dj['text']['content'], '阿莫西林') !== false, (string)json_encode($dj, JSON_UNESCAPED_UNICODE));
chk('钉钉正文含固定标记', is_array($dj) && substr($dj['text']['content'], -strlen(LB_NOTIFY_CHANNEL_MARK)) === LB_NOTIFY_CHANNEL_MARK);
$fj = json_decode((string)lb_notify_payload('feishu', "提醒\n正文"), true);
chk('飞书 payload 形状', is_array($fj) && $fj['msg_type'] === 'text' && strpos($fj['content']['text'], '正文') !== false);
chk('飞书正文含固定标记', is_array($fj) && substr($fj['content']['text'], -strlen(LB_NOTIFY_CHANNEL_MARK)) === LB_NOTIFY_CHANNEL_MARK);
$long = str_repeat('a', 30000);
$dLong = json_decode((string)lb_notify_payload('dingtalk', $long), true);
chk('钉钉超长正文截断到 20KB 内', is_array($dLong) && strlen($dLong['text']['content']) <= LB_NOTIFY_TEXT_MAX,
    (string)(is_array($dLong) ? strlen($dLong['text']['content']) : -1));
chk('钉钉截断后仍以标记结尾', is_array($dLong) && substr($dLong['text']['content'], -strlen(LB_NOTIFY_CHANNEL_MARK)) === LB_NOTIFY_CHANNEL_MARK);
$fLong = json_decode((string)lb_notify_payload('feishu', $long), true);
chk('飞书超长正文截断到 20KB 内', is_array($fLong) && strlen($fLong['content']['text']) <= LB_NOTIFY_TEXT_MAX);
$sj = json_decode((string)lb_notify_payload('scmax', "标题行\n第二行正文", $SC), true);
chk('SCMax payload 形状', is_array($sj) && $sj['title'] === '标题行' && strpos($sj['desp'], '第二行正文') !== false);
chk('SCMax payload 带 key 字段（/v1/send JSON 兜底鉴权）', is_array($sj) && ($sj['key'] ?? '') === $SC);
chk('SCMax desp 含固定标记', is_array($sj) && strpos($sj['desp'], LB_NOTIFY_CHANNEL_MARK) !== false);
$sTitle = json_decode((string)lb_notify_payload('scmax', str_repeat('标', 60) . "\n正文", $SC), true);
chk('SCMax title 截 32 字且无换行', is_array($sTitle) && mb_strlen($sTitle['title'], 'UTF-8') === 32
    && strpos($sTitle['title'], "\n") === false, (string)(is_array($sTitle) ? mb_strlen($sTitle['title'], 'UTF-8') : -1));
$sLong = json_decode((string)lb_notify_payload('scmax', "标题\n" . str_repeat('b', 40000), $SC), true);
chk('SCMax desp ≤32KB 且标记保留', is_array($sLong) && strlen($sLong['desp']) <= LB_NOTIFY_SCMAX_DESP_MAX
    && substr($sLong['desp'], -strlen(LB_NOTIFY_CHANNEL_MARK)) === LB_NOTIFY_CHANNEL_MARK,
    (string)(is_array($sLong) ? strlen($sLong['desp']) : -1));
chk('空内容返回 null', lb_notify_payload('dingtalk', " \n ") === null);
chk('未知渠道返回 null', lb_notify_payload('sms', 'x') === null);

echo "[6] 响应解释（HTTP + 业务码双判）" . PHP_EOL;
chk('钉钉 errcode=0 成功', lb_notify_interpret('dingtalk', 200, '{"errcode":0,"errmsg":"ok"}')['ok'] === true);
chk('钉钉 errcode=310000 失败并提示关键词', lb_notify_interpret('dingtalk', 200, '{"errcode":310000,"errmsg":"keywords not in content"}')['ok'] === false
    && strpos(lb_notify_interpret('dingtalk', 200, '{"errcode":310000,"errmsg":"x"}')['msg'], '明序') !== false);
chk('钉钉 410100 判限流', lb_notify_interpret('dingtalk', 200, '{"errcode":410100,"errmsg":"send too fast"}')['rate_limited'] === true);
chk('钉钉 HTTP500 判可重试', lb_notify_interpret('dingtalk', 500, 'x')['retryable'] === true);
chk('钉钉 HTTP403 判不可重试', lb_notify_interpret('dingtalk', 403, 'x')['retryable'] === false);
chk('钉钉非 JSON 失败', lb_notify_interpret('dingtalk', 200, '<html>')['ok'] === false);
chk('飞书 code=0 成功', lb_notify_interpret('feishu', 200, '{"StatusCode":0,"StatusMessage":"success","code":0,"msg":"success"}')['ok'] === true);
chk('飞书只有 StatusCode=0 也成功', lb_notify_interpret('feishu', 200, '{"StatusCode":0,"StatusMessage":"success"}')['ok'] === true);
chk('飞书 code=19024 关键词失败', lb_notify_interpret('feishu', 200, '{"code":19024,"msg":"Key Words Not Found"}')['ok'] === false
    && strpos(lb_notify_interpret('feishu', 200, '{"code":19024,"msg":"x"}')['msg'], '明序') !== false);
chk('飞书 11232 判限流', lb_notify_interpret('feishu', 200, '{"code":11232,"msg":"rate limit"}')['rate_limited'] === true);
chk('飞书 code 非 0 即使 HTTP200 也失败', lb_notify_interpret('feishu', 200, '{"code":19001,"msg":"invalid"}')['ok'] === false);
chk('SCMax Max 接口 message_id 成功', lb_notify_interpret('scmax', 200, '{"pushid":"401","message_id":"401"}')['ok'] === true);
chk('SCMax 只有 pushid 也成功', lb_notify_interpret('scmax', 200, '{"pushid":"401"}')['ok'] === true);
chk('SCMax 缺 message_id/pushid 失败并带 error', lb_notify_interpret('scmax', 200, '{"error":"invalid_key"}')['ok'] === false
    && strpos(lb_notify_interpret('scmax', 200, '{"error":"invalid_key"}')['msg'], 'invalid_key') !== false);
chk('SCMax 旧 SC3 code=0 响应不再算成功', lb_notify_interpret('scmax', 200, '{"code":0,"message":""}')['ok'] === false);
chk('429 解析 Retry-After', lb_notify_interpret('dingtalk', 429, '', ['retry-after' => '2'])['retry_after'] === 2
    && lb_notify_interpret('dingtalk', 429, '', ['retry-after' => '2'])['rate_limited'] === true);

echo "[7] 重试与等待（注入 http/sleep）" . PHP_EOL;
{
    $calls = 0; $urls = []; $waits = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why, fake_http([resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('成功只调 1 次', $ok === true && $calls === 1 && $waits === []);
    chk('调用的是校验过的 URL', ($urls[0] ?? '') === $DT);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why, fake_http([resp(403, 'forbidden')], $calls, $urls), fake_sleep($waits));
    chk('403 不重试（尝试次数=1）', $ok === false && $calls === 1 && $waits === [], 'calls=' . $calls);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('feishu', $FS, 'hi', $why, fake_http([resp(401, 'no'), resp(200, '{"code":0}')], $calls, $urls), fake_sleep($waits));
    chk('401 不重试', $ok === false && $calls === 1);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('scmax', $SC, 'hi', $why, fake_http([resp(400, 'bad'), resp(200, '{"pushid":"1","message_id":"1"}')], $calls, $urls), fake_sleep($waits));
    chk('400 不重试', $ok === false && $calls === 1);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why,
        fake_http([resp(429, '', ['retry-after' => '1']), resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('429 Retry-After=1s 等待后重试 1 次成功', $ok === true && $calls === 2 && $waits === [1000], json_encode($waits));
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why,
        fake_http([resp(429, '', ['retry-after' => '5']), resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('429 Retry-After>2s 立即失败不等待', $ok === false && $calls === 1 && $waits === []);
    chk('429 原因含 Retry-After', strpos($why, '429') !== false);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('feishu', $FS, 'hi', $why,
        fake_http([resp(500, 'err'), resp(503, 'err')], $calls, $urls), fake_sleep($waits));
    chk('5xx 最多 2 次尝试 + 间隔 300ms', $ok === false && $calls === 2 && $waits === [300], json_encode($waits));
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('feishu', $FS, 'hi', $why,
        fake_http([resp(500, 'err'), resp(200, '{"code":0}')], $calls, $urls), fake_sleep($waits));
    chk('5xx 后重试成功', $ok === true && $calls === 2 && $waits === [300]);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('scmax', $SC, 'hi', $why,
        fake_http([resp(0, null, [], 'timeout'), resp(200, '{"pushid":"1","message_id":"1"}')], $calls, $urls), fake_sleep($waits));
    chk('网络错误重试 1 次', $ok === true && $calls === 2 && $waits === [300]);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why,
        fake_http([resp(200, '{"errcode":310000,"errmsg":"keywords not in content"}'), resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('业务错误码不重试', $ok === false && $calls === 1 && strpos($why, '关键词') !== false);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('feishu', $FS, 'hi', $why,
        fake_http([resp(200, '{"code":19024,"msg":"Key Words Not Found"}')], $calls, $urls), fake_sleep($waits));
    chk('飞书关键词失败不重试', $ok === false && $calls === 1 && strpos($why, '明序') !== false);
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', 'not-a-url', 'hi', $why, fake_http([resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('非法凭证不发请求', $ok === false && $calls === 0 && $why !== '');
}
{
    $calls = 0; $urls = [];
    $ok = lb_notify_dispatch('dingtalk', $DT, '   ', $why, fake_http([resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
    chk('空正文不发请求', $ok === false && $calls === 0);
}

echo "[8] 脱敏" . PHP_EOL;
{
    $calls = 0; $urls = [];
    $leak = 'failed url ' . $DT;
    $ok = lb_notify_dispatch('dingtalk', $DT, 'hi', $why,
        fake_http([resp(0, null, [], $leak), resp(0, null, [], $leak)], $calls, $urls), fake_sleep($waits));
    chk('网络错误原因脱敏（不含完整 URL/token）', $ok === false
        && strpos($why, 'abcdef1234567890abcd') === false
        && strpos($why, 'https://') === false, $why);
}
chk('redact 处理 hook 尾段', strpos(lb_notify_redact('see https://open.feishu.cn/open-apis/bot/v2/hook/abcdef123456'), 'abcdef123456') === false);
chk('redact 处理 scmax scx- key', strpos(lb_notify_redact('key=' . $SC), 'ABCDEFGH') === false
    && strpos(lb_notify_redact('bad ' . $SC), 'ABCDEFGH') === false);
chk('redact 处理旧 sctp key', strpos(lb_notify_redact('bad ' . $SC_OLD_SCTP), 'ABCDEFGH') === false);
chk('redact 处理旧 SCT key', strpos(lb_notify_redact('bad ' . $SC_OLD_SCT), 'ABCDEFGHIJ') === false);
chk('redact 处理显式 secret 片段', lb_notify_redact('oops ' . $DT . ' end', [$DT]) === 'oops **** end');

echo "[9] 响应头解析" . PHP_EOL;
$hs = lb_push_parse_headers(["HTTP/1.1 100 Continue", "", "HTTP/1.1 429 Too Many Requests", "Retry-After: 2", "X-Test: yes", ""]);
chk('只保留最后一块响应头并小写键名', $hs === ['retry-after' => '2', 'x-test' => 'yes'], json_encode($hs));

echo "[10] 限流计数（sqlite 内存 + 注入时间）" . PHP_EOL;
$pdo = new PDO('sqlite::memory:');
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
$stamp = '2026-12-16 08:30:00';
$allOk = true;
for ($i = 1; $i <= 20; $i++) {
    $w = '';
    if (!lb_notify_rate_take($pdo, 'dingtalk', $stamp, $w)) {
        $allOk = false;
    }
}
chk('钉钉每分钟 20 条放行', $allOk === true);
$w = '';
chk('钉钉第 21 条超限不发', lb_notify_rate_take($pdo, 'dingtalk', $stamp, $w) === false && strpos($w, '每分钟上限') !== false, $w);
$w = '';
chk('下一分钟窗口恢复', lb_notify_rate_take($pdo, 'dingtalk', '2026-12-16 08:31:00', $w) === true, $w);

$ts = strtotime($stamp);
$minW = intdiv($ts, 60);
$dayW = (int)date('Ymd', $ts);
$pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_rate_feishu', json_encode(['min' => ['w' => $minW, 'n' => 100], 'day' => ['w' => $dayW, 'n' => 100]])]);
$w = '';
chk('飞书每分钟 100 条超限', lb_notify_rate_take($pdo, 'feishu', $stamp, $w) === false && strpos($w, '100 条/分') !== false, $w);
$pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_rate_scmax', json_encode(['min' => ['w' => $minW, 'n' => 50], 'day' => ['w' => $dayW, 'n' => 0]])]);
$w = '';
chk('SCMax 每分钟 50 条超限', lb_notify_rate_take($pdo, 'scmax', $stamp, $w) === false && strpos($w, '50 条/分') !== false, $w);
$pdo->prepare('UPDATE app_settings SET v = ? WHERE k = ?')->execute([json_encode(['min' => ['w' => $minW, 'n' => 0], 'day' => ['w' => $dayW, 'n' => 1000]]), 'notify_rate_scmax']);
$w = '';
chk('SCMax 24 小时 1000 条超限', lb_notify_rate_take($pdo, 'scmax', $stamp, $w) === false && strpos($w, '24 小时上限') !== false, $w);
$w = '';
chk('未知渠道限流拒绝', lb_notify_rate_take($pdo, 'sms', $stamp, $w) === false);

echo "[11] channel_send（限流 + 发送）" . PHP_EOL;
$pdo2 = new PDO('sqlite::memory:');
$pdo2->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo2->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
$calls = 0; $urls = []; $waits = [];
$ok = lb_notify_channel_send($pdo2, 'dingtalk', $DT, $stamp, '测试', $why, fake_http([resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
chk('channel_send 成功并计数', $ok === true && $calls === 1);
$calls = 0; $urls = [];
$ok = lb_notify_channel_send($pdo2, 'dingtalk', 'bad', $stamp, '测试', $why, fake_http([resp(200, '{"errcode":0}')], $calls, $urls), fake_sleep($waits));
chk('channel_send 非法凭证不发', $ok === false && $calls === 0);

echo PHP_EOL . "结果：通过 {$pass} / 失败 {$fail}" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
