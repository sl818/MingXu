<?php
/**
 * 新渠道 tick 集成单测（阶段 4 · F1，sqlite 内存 + 假 HTTP，不联网）：
 *   - 只开新渠道、无 wecom/mail 的用户能被选中发出；
 *   - 默认全 off：零发送零噪声（未配旧渠道也不该产生新渠道日志）；
 *   - 总闸关 / 免打扰 / 板块停用 → 不发；
 *   - 缺凭证 → 中文 fail 一条（once 不刷屏），不调 HTTP；
 *   - 合并：同 tick 同用户同新渠道多条 → 1 次调用、正文含每条，旧渠道仍逐条不变；
 *   - 限流：分钟上限 / 24h 上限（app_settings 计数，注入时间），窗口过后恢复；
 *   - 失败撤占位下分钟可重试；
 *   - move 实例（boards.move.instances）开新渠道也能被选中并生效。
 *
 * 运行：
 *   C:\Users\slgzs\AppData\Local\Temp\php82\php.exe e2e\test-notify-tick-newch.php
 */

define('LIFEBOARD_API', 1);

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

const TD = '2026-12-16';
const HOOK_W = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test';
const DT = 'https://oapi.dingtalk.com/robot/send?access_token=abcdef1234567890abcd';
const FS = 'https://open.feishu.cn/open-apis/bot/v2/hook/abcdef12-3456_7890';
const SC = 'scx-12345-ABCDEFGHIJKLMNOPQRSTUVWX';

function db_tick(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT, status TEXT DEFAULT "active", push_webhook TEXT, push_enabled INTEGER DEFAULT 0)');
    $pdo->exec('CREATE TABLE boards (user_id INTEGER PRIMARY KEY, data TEXT, rev INTEGER, updated_at INTEGER)');
    $pdo->exec('CREATE TABLE push_sent (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, slot_key TEXT, kind TEXT, sent_at TEXT, content TEXT, channel TEXT DEFAULT "wecom")');
    $pdo->exec('CREATE UNIQUE INDEX uq_push_sent_ch ON push_sent (user_id, slot_key, channel)');
    $pdo->exec('CREATE TABLE push_log (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, at TEXT, channel TEXT, board TEXT, kind TEXT, slot_key TEXT, content TEXT, status TEXT, error TEXT)');
    $pdo->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE user_mail_config (user_id INTEGER PRIMARY KEY, enabled INTEGER DEFAULT 0)');
    return $pdo;
}

function state_notices(int $n = 1, string $time = '08:00'): array
{
    $notices = [];
    for ($i = 1; $i <= $n; $i++) {
        $notices[] = ['id' => 'nt' . $i, 'text' => '提醒内容' . $i, 'time' => $time, 'mode' => 'daily', 'on' => true];
    }
    return ['notices' => $notices];
}

function state_move_sport(): array
{
    return ['modules' => ['move' => ['on' => true, 'sports' => [[
        'id' => 'sp1', 'key' => 'steps', 'name' => '晨跑', 'times' => ['08:00'],
        'freqKind' => 'daily', 'tIdx' => 0, 'tVal' => 1000,
    ]]]]];
}

function boards_with(array $changes): array
{
    $bd = lb_notify_boards();
    foreach ($changes as $bid => $ch) {
        foreach ($ch as $k => $v) {
            $bd[$bid]['channels'][$k] = $v;
        }
    }
    return $bd;
}

function set_prefs(PDO $pdo, int $uid, array $boards): void
{
    $pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
        ->execute(['notify_prefs_' . $uid, json_encode(['boards' => $boards], JSON_UNESCAPED_UNICODE)]);
}

function add_user(PDO $pdo, int $id, ?string $hook, int $enabled, array $state, ?array $boards = null): void
{
    $pdo->prepare('INSERT INTO users (id, email, status, push_webhook, push_enabled) VALUES (?, ?, "active", ?, ?)')
        ->execute([$id, 'u' . $id . '@x.y', $hook, $enabled]);
    $pdo->prepare('INSERT INTO boards (user_id, data, rev, updated_at) VALUES (?, ?, 1, 0)')
        ->execute([$id, json_encode($state, JSON_UNESCAPED_UNICODE)]);
    if ($boards !== null) {
        set_prefs($pdo, $id, $boards);
    }
}

function log_rows(PDO $pdo, int $uid, ?string $channel = null): array
{
    if ($channel === null) {
        $st = $pdo->prepare('SELECT * FROM push_log WHERE user_id = ? ORDER BY id ASC');
        $st->execute([$uid]);
    } else {
        $st = $pdo->prepare('SELECT * FROM push_log WHERE user_id = ? AND channel = ? ORDER BY id ASC');
        $st->execute([$uid, $channel]);
    }
    return $st->fetchAll();
}

function sent_rows(PDO $pdo, int $uid, ?string $channel = null): int
{
    if ($channel === null) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM push_sent WHERE user_id = ?');
        $st->execute([$uid]);
    } else {
        $st = $pdo->prepare('SELECT COUNT(*) FROM push_sent WHERE user_id = ? AND channel = ?');
        $st->execute([$uid, $channel]);
    }
    return (int)$st->fetchColumn();
}

/** 假 HTTP：$body 可改；记录每次调用 */
function fake_http(array &$calls, string &$body): callable
{
    return function (string $url, string $payload) use (&$calls, &$body) {
        $calls[] = ['url' => $url, 'payload' => $payload];
        return ['http' => 200, 'body' => $body, 'error' => '', 'headers' => []];
    };
}

/** 新旧五渠道 senders；旧渠道记录日志，新渠道走真 lb_notify_channel_sender + 假 HTTP */
function all_senders(PDO $pdo, callable $http, callable $sleep, array &$oldLog): array
{
    $mkOld = function (string $name) use (&$oldLog) {
        return function (array $row, string $text, ?string &$why) use ($name, &$oldLog) {
            $oldLog[] = $name . ':' . $text;
            return true;
        };
    };
    return [
        ['channel' => 'wecom', 'fn' => $mkOld('wecom')],
        ['channel' => 'mail', 'fn' => $mkOld('mail')],
        ['channel' => 'dingtalk', 'fn' => lb_notify_channel_sender($pdo, 'dingtalk', $http, $sleep)],
        ['channel' => 'feishu', 'fn' => lb_notify_channel_sender($pdo, 'feishu', $http, $sleep)],
        ['channel' => 'scmax', 'fn' => lb_notify_channel_sender($pdo, 'scmax', $http, $sleep)],
    ];
}

$OK_BODY = '{"errcode":0,"errmsg":"ok","code":0,"StatusCode":0,"StatusMessage":"success","pushid":"1","message_id":"1"}';
$noSleep = function (int $ms): void {
};

echo "[1] 只开新渠道（无 wecom/mail）的用户能被选中并收到" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    add_user($pdo, 10, '', 0, state_notices(1), boards_with([
        'notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'dingtalk' => true],
    ]));
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls, $body), $noSleep, $oldLog));
    chk('只开钉钉的用户被选中发出', count($calls) === 1 && $r['sent'] === 1, json_encode($r, JSON_UNESCAPED_UNICODE));
    chk('发往已存凭证的钉钉 URL', ($calls[0]['url'] ?? '') === DT);
    $pl = json_decode((string)($calls[0]['payload'] ?? ''), true);
    chk('正文含提醒内容与固定标记', is_array($pl) && strpos($pl['text']['content'], '提醒内容1') !== false
        && strpos($pl['text']['content'], LB_NOTIFY_CHANNEL_MARK) !== false);
    chk('旧渠道一次未调', $oldLog === []);
    $lr = log_rows($pdo, 10, 'dingtalk');
    chk('push_log 记 1 条 dingtalk ok', count($lr) === 1 && $lr[0]['status'] === 'ok');
    chk('push_sent 占位 1 条 dingtalk', sent_rows($pdo, 10, 'dingtalk') === 1);
}

echo "[2] 默认全 off：零发送零噪声；只开旧渠道的照旧" . PHP_EOL;
{
    $pdo = db_tick();
    add_user($pdo, 11, HOOK_W, 1, state_notices(1)); // 用默认 boards（新渠道全 false）
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls, $body), $noSleep, $oldLog));
    chk('默认 boards 下新渠道 0 次调用', count($calls) === 0);
    chk('三新渠道零日志', log_rows($pdo, 11, 'dingtalk') === [] && log_rows($pdo, 11, 'feishu') === []
        && log_rows($pdo, 11, 'scmax') === []);
    chk('旧企微照常逐条发出（1 条）', count($oldLog) === 1 && strpos($oldLog[0], 'wecom:') === 0
        && $r['sent'] === 1, json_encode($oldLog, JSON_UNESCAPED_UNICODE));

    /* 用户 12：无旧配置、默认 boards → 既不该被选中，也不该产生日志 */
    add_user($pdo, 12, '', 0, state_notices(1));
    $calls2 = [];
    $oldLog2 = [];
    $r2 = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls2, $body), $noSleep, $oldLog2));
    chk('无旧配置且未开新渠道的用户不被选中', count($calls2) === 0 && $oldLog2 === []
        && log_rows($pdo, 12) === []);
}

echo "[3] 总闸关 / 免打扰 / 板块停用 → 不发" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    $bd = boards_with(['notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'dingtalk' => true]]);
    add_user($pdo, 13, '', 0, state_notices(1), $bd);
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $http = fake_http($calls, $body);

    lb_notify_global_save($pdo, 13, false);
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    chk('总闸关：零调用零日志', count($calls) === 0 && log_rows($pdo, 13) === [] && ($r['global_skipped'] ?? 0) === 1);
    lb_notify_global_save($pdo, 13, true);

    lb_notify_quiet_save($pdo, 13, ['on' => true, 'start' => '08:00', 'end' => '09:00']);
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    chk('免打扰时段：零调用零日志', count($calls) === 0 && log_rows($pdo, 13) === [] && ($r['quiet_skipped'] ?? 0) === 1);
    lb_notify_quiet_save($pdo, 13, ['on' => false, 'start' => '08:00', 'end' => '09:00']);

    $bd['notice']['on'] = false;
    set_prefs($pdo, 13, $bd);
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    chk('板块停用：零调用、skip 日志', count($calls) === 0 && $r['sent'] === 0
        && count(log_rows($pdo, 13)) === 1 && log_rows($pdo, 13)[0]['status'] === 'skip'
        && strpos((string)log_rows($pdo, 13)[0]['error'], '板块已停用') !== false);
}

echo "[4] 缺凭证：中文 fail 一条（once 不刷屏），不调 HTTP" . PHP_EOL;
{
    $pdo = db_tick();
    add_user($pdo, 14, '', 0, state_notices(1), boards_with([
        'notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'dingtalk' => true],
    ]));
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $http = fake_http($calls, $body);
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    $lr = log_rows($pdo, 14, 'dingtalk');
    chk('缺凭证：不调 HTTP、记 1 条 fail', count($calls) === 0 && count($lr) === 1
        && $lr[0]['status'] === 'fail' && strpos((string)$lr[0]['error'], '未配置') !== false, json_encode($lr, JSON_UNESCAPED_UNICODE));
    chk('缺凭证不占位（push_sent 0）', sent_rows($pdo, 14, 'dingtalk') === 0);
    $r2 = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    chk('同一条再跑不重复刷日志（once）', count($calls) === 0 && count(log_rows($pdo, 14, 'dingtalk')) === 1);
}

echo "[5] 合并：同 tick 同用户同新渠道多条 → 1 次调用；旧渠道仍逐条" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    add_user($pdo, 15, HOOK_W, 1, state_notices(2), boards_with([
        'notice' => ['wecom' => true, 'mail' => false, 'browser' => false, 'dingtalk' => true],
    ]));
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls, $body), $noSleep, $oldLog));
    chk('钉钉合并成 1 次调用', count($calls) === 1, 'calls=' . count($calls));
    $pl = json_decode((string)($calls[0]['payload'] ?? ''), true);
    $content = is_array($pl) ? (string)($pl['text']['content'] ?? '') : '';
    chk('合并正文包含两条且用 ——— 分隔', strpos($content, '提醒内容1') !== false
        && strpos($content, '提醒内容2') !== false && strpos($content, '———') !== false, $content);
    chk('旧企微仍逐条发 2 次', count($oldLog) === 2, json_encode($oldLog, JSON_UNESCAPED_UNICODE));
    chk('钉钉逐 item 记 2 条 ok + 2 条占位', count(log_rows($pdo, 15, 'dingtalk')) === 2
        && sent_rows($pdo, 15, 'dingtalk') === 2);
    chk('sent 计数 = 旧 2 + 新 2', $r['sent'] === 4, 'sent=' . $r['sent']);
    chk('未开的飞书/SCMax 零日志', log_rows($pdo, 15, 'feishu') === [] && log_rows($pdo, 15, 'scmax') === []);
}

echo "[6] 限流：分钟上限 / 24h 上限（注入时间），窗口过后恢复" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    add_user($pdo, 16, '', 0, state_notices(1), boards_with([
        'notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'dingtalk' => true],
    ]));
    $ts = strtotime('2026-12-16 08:00:00');
    $minW = intdiv($ts, 60);
    $dayW = (int)date('Ymd', $ts);
    $pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_rate_dingtalk', json_encode([
        'min' => ['w' => $minW, 'n' => 20], 'day' => ['w' => $dayW, 'n' => 20],
    ])]);
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $http = fake_http($calls, $body);
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $http, $noSleep, $oldLog));
    $lr = log_rows($pdo, 16, 'dingtalk');
    chk('钉钉超每分钟 20 条：不发、记中文原因、撤占位', count($calls) === 0 && $r['sent'] === 0
        && sent_rows($pdo, 16, 'dingtalk') === 0 && count($lr) === 1 && $lr[0]['status'] === 'fail'
        && strpos((string)$lr[0]['error'], '每分钟上限') !== false, json_encode($lr, JSON_UNESCAPED_UNICODE));
    $r2 = lb_push_tick_run($pdo, TD, '08:01', all_senders($pdo, $http, $noSleep, $oldLog));
    chk('下一分钟窗口切换后恢复发送', count($calls) === 1 && $r2['sent'] === 1
        && sent_rows($pdo, 16, 'dingtalk') === 1, json_encode($r2, JSON_UNESCAPED_UNICODE));

    /* SCMax 24h 上限 */
    $pdo2 = db_tick();
    lb_notify_secret_set($pdo2, 'scmax', SC);
    add_user($pdo2, 17, '', 0, state_notices(1), boards_with([
        'notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'scmax' => true],
    ]));
    $pdo2->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_rate_scmax', json_encode([
        'min' => ['w' => $minW, 'n' => 0], 'day' => ['w' => $dayW, 'n' => 1000],
    ])]);
    $calls2 = [];
    $oldLog2 = [];
    $r3 = lb_push_tick_run($pdo2, TD, '08:00', all_senders($pdo2, fake_http($calls2, $body), $noSleep, $oldLog2));
    $lr2 = log_rows($pdo2, 17, 'scmax');
    chk('SCMax 24h 1000 条超限：不发 + 中文原因', count($calls2) === 0 && $r3['sent'] === 0
        && count($lr2) === 1 && strpos((string)$lr2[0]['error'], '24 小时上限') !== false,
        json_encode($lr2, JSON_UNESCAPED_UNICODE));
}

echo "[7] 失败撤占位，下分钟可重试（403 不重试）" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    add_user($pdo, 18, '', 0, state_notices(2), boards_with([
        'notice' => ['wecom' => false, 'mail' => false, 'browser' => false, 'dingtalk' => true],
    ]));
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $bad = function (string $url, string $payload) use (&$calls) {
        $calls[] = ['url' => $url, 'payload' => $payload];
        return ['http' => 403, 'body' => 'forbidden', 'error' => '', 'headers' => []];
    };
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, $bad, $noSleep, $oldLog));
    chk('403 只尝试 1 次（合并后仍 1 次 HTTP）', count($calls) === 1, 'calls=' . count($calls));
    chk('失败后占位撤销（push_sent 0）', sent_rows($pdo, 18, 'dingtalk') === 0 && $r['failed'] === 2);
    chk('失败记 2 条 fail', count(log_rows($pdo, 18, 'dingtalk')) === 2
        && log_rows($pdo, 18, 'dingtalk')[0]['status'] === 'fail');
    $calls2 = [];
    $r2 = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls2, $body), $noSleep, $oldLog));
    chk('重试成功：1 次调用 + 2 条占位 + 2 条 ok', count($calls2) === 1 && $r2['sent'] === 2
        && sent_rows($pdo, 18, 'dingtalk') === 2 && count(log_rows($pdo, 18, 'dingtalk')) === 4);
}

echo "[8] move 实例开新渠道：选人 uid 含 instances + 生效实例渠道" . PHP_EOL;
{
    $pdo = db_tick();
    lb_notify_secret_set($pdo, 'dingtalk', DT);
    $bd = lb_notify_boards();
    foreach (['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax'] as $k) {
        $bd['move']['channels'][$k] = false;
    }
    $bd['move']['instances'] = ['sp1' => ['on' => true, 'channels' => [
        'wecom' => false, 'mail' => false, 'browser' => false,
        'dingtalk' => true, 'feishu' => false, 'scmax' => false,
    ]]];
    add_user($pdo, 19, '', 0, state_move_sport(), $bd);
    $calls = [];
    $body = $OK_BODY;
    $oldLog = [];
    $r = lb_push_tick_run($pdo, TD, '08:00', all_senders($pdo, fake_http($calls, $body), $noSleep, $oldLog));
    chk('仅靠 move 实例开钉钉的用户被选中并发出', count($calls) === 1 && $r['sent'] === 1,
        json_encode($r, JSON_UNESCAPED_UNICODE));
    chk('正文是运动实例事件', strpos((string)($calls[0]['payload'] ?? ''), '晨跑') !== false
        || strpos((string)($calls[0]['payload'] ?? ''), '该开始运动了') !== false, (string)($calls[0]['payload'] ?? ''));
    $lr = log_rows($pdo, 19, 'dingtalk');
    chk('日志 ok 且为运动事件', count($lr) === 1 && $lr[0]['status'] === 'ok'
        && $lr[0]['kind'] === 'habit', json_encode($lr, JSON_UNESCAPED_UNICODE));
}

echo PHP_EOL . "结果：通过 {$pass} / 失败 {$fail}" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
