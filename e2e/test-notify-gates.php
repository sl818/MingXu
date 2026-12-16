<?php
/**
 * 阶段 4 批 F2 · C2 五道门 PHP 侧单测（与 e2e/verify-notify-gates.py 共用同一 fixture）。
 *
 * 覆盖：
 *   - lb_notify_in_quiet 边界（start/end 命中、跨夜、s===e、on=false）
 *   - lb_notify_effective_row：板块 on / 实例 on / 实例 channels 覆盖板块 /
 *     item.channels 交集（[]=全关）/ 新 3 键缺键=false
 * fixture：e2e/fixtures/notify-gates-cases.json（JS 侧 notifyEffectiveFor 同表对照）
 */
define('LIFEBOARD_API', 1);

$GLOBALS['TEST_SETTINGS'] = [];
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
require_once __DIR__ . '/../api/secret_box.php';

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

$raw = (string)file_get_contents(__DIR__ . '/fixtures/notify-gates-cases.json');
$fx = json_decode($raw, true);
chk('fixture JSON 可读取', is_array($fx) && isset($fx['cases']) && isset($fx['quiet_cases']),
    json_last_error_msg());

echo "[1] 免打扰边界（lb_notify_in_quiet）" . PHP_EOL;
foreach (($fx['quiet_cases'] ?? []) as $qc) {
    $expect = (bool)$qc['expect'];
    $got = $qc['on'] ? lb_notify_in_quiet((string)$qc['now'], (string)$qc['start'], (string)$qc['end']) : false;
    chk('quiet ' . $qc['now'] . ' ' . $qc['start'] . '-' . $qc['end'] . ' on=' . ($qc['on'] ? '1' : '0'),
        $got === $expect, 'got=' . ($got ? '1' : '0'));
}

echo "[2] effective_row 对照表（与 JS 共用 fixture）" . PHP_EOL;
foreach (($fx['cases'] ?? []) as $c) {
    /* fixture 用统一的 board 字段；服务端事件用 kind/source 区分板块（move 用 source） */
    $ev = $c['item'];
    $bid = (string)($ev['board'] ?? '');
    if ($bid === 'move') {
        $ev['source'] = 'move';
    } else {
        $ev['kind'] = $bid;
    }
    $eff = lb_notify_effective_row($c['boards'], $ev);
    $browser = !empty($eff['channels']['browser']);
    chk($c['name'] . ' · server_on/browser/level',
        $eff['on'] === (bool)$c['server_on'] && $browser === (bool)$c['server_browser']
        && $eff['level'] === $c['server_level'],
        'on=' . var_export($eff['on'], true) . ' browser=' . var_export($browser, true)
        . ' level=' . $eff['level']);
    chk($c['name'] . ' · 与 JS expect_ok 相容',
        ((bool)$c['expect_ok']) === ((bool)$eff['on'] && $browser === true),
        'expect_ok=' . var_export($c['expect_ok'], true) . ' reason=' . ($c['expect_reason'] ?? ''));
}

echo PHP_EOL . "结果：通过 {$pass} / 失败 {$fail}" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
