<?php
/**
 * 新渠道路由数据层单测（阶段 4 · F1）：
 *   - 后端真源：lb_notify_channels() 5 项；lb_notify_boards() 11×6 键精确顺序、新 3 键全 false；
 *   - 旧数据缺新键 → false；保存合并 / 清除语义；旧扁平投影保持 2 键；
 *   - lb_notify_instances_norm：旧 3 键缺键=true（老规则）、新 3 键缺键=false；
 *   - lb_notify_effective_row：新 3 键缺失按 false、交集含新渠道、空数组=全关、move 实例覆盖；
 *   - 前后端键集合一致（静态读 index.html / assets/ui/notify.js）：白名单含新 id、fallback 11×6
 *     新键全 false、NOTIFY_CHAN_CN 有中文名，且纯 UI 列表（NOTIFY_CHANNELS / MOVE_CHANS）未动。
 *
 * 运行：
 *   C:\Users\slgzs\AppData\Local\Temp\php82\php.exe e2e\test-notify-newch.php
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

function mk_db(): PDO
{
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    return $pdo;
}

echo "[1] 后端真源：渠道表 5 项 / 板块 11×6 键" . PHP_EOL;
$chans = lb_notify_channels();
chk('lb_notify_channels 顺序 wecom,mail,dingtalk,feishu,scmax',
    array_keys($chans) === ['wecom', 'mail', 'dingtalk', 'feishu', 'scmax'], json_encode(array_keys($chans)));
chk('新渠道中文名非空', ($chans['dingtalk'] ?? '') === '钉钉' && ($chans['feishu'] ?? '') === '飞书'
    && ($chans['scmax'] ?? '') === 'Server酱');
chk('lb_notify_channels 不含 browser', !isset($chans['browser']));

$bd = lb_notify_boards();
chk('11 个板块', count($bd) === 11, (string)count($bd));
$keysOk = true;
$newFalse = true;
foreach ($bd as $bid => $row) {
    $k = array_keys($row['channels'] ?? []);
    if ($k !== ['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax']) {
        $keysOk = false;
    }
    foreach (['dingtalk', 'feishu', 'scmax'] as $nch) {
        if (($row['channels'][$nch] ?? null) !== false) {
            $newFalse = false;
        }
    }
}
chk('每板块 6 键精确顺序 wecom,mail,browser,dingtalk,feishu,scmax', $keysOk);
chk('11 板块新 3 键全 false', $newFalse);

echo "[2] 旧数据兼容：缺新键按 false / 旧扁平投影不变" . PHP_EOL;
$pdo = mk_db();
/* 旧 boards 结构（只有 3 键） */
$pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_prefs_301', json_encode([
    'boards' => ['notice' => ['channels' => ['wecom' => true, 'mail' => false, 'browser' => false]]],
])]);
$b301 = lb_notify_boards_load($pdo, 301);
chk('旧 boards 数据缺新键 → 4~6 键 false', $b301['notice']['channels']['dingtalk'] === false
    && $b301['notice']['channels']['feishu'] === false && $b301['notice']['channels']['scmax'] === false
    && $b301['notice']['channels']['wecom'] === true && $b301['notice']['channels']['mail'] === false);
chk('旧 boards 数据未提交板块仍取默认新键 false', $b301['med']['channels']['dingtalk'] === false);

/* 旧 7 类扁平结构 */
$pdo->prepare('INSERT INTO app_settings (k, v) VALUES (?, ?)')->execute(['notify_prefs_302', json_encode([
    'med' => ['wecom' => true, 'mail' => false],
    'habit' => ['wecom' => false, 'mail' => true],
    'report' => ['wecom' => true, 'mail' => false],
])]);
$b302 = lb_notify_boards_load($pdo, 302);
chk('旧扁平迁移后新键 false', $b302['med']['channels']['dingtalk'] === false
    && $b302['water']['channels']['feishu'] === false && $b302['report']['channels']['scmax'] === false);
chk('旧扁平迁移旧渠道继承不变', $b302['med']['channels']['wecom'] === true
    && $b302['med']['channels']['mail'] === false
    && $b302['water']['channels']['mail'] === true);
chk('旧扁平投影仍只有 wecom/mail 两键',
    lb_notify_prefs_flat($b302)['med'] === ['wecom' => true, 'mail' => false]);

echo "[3] 保存合并（新渠道可真开 / 其它板块保留 / 未知键忽略）" . PHP_EOL;
$res = lb_notify_prefs_save($pdo, 303, ['boards' => [
    'notice' => ['channels' => ['dingtalk' => true, 'feishu' => true, 'scmax' => false]],
]]);
chk('保存新渠道成功', $res['ok'] === true, (string)($res['error'] ?? ''));
$b303 = lb_notify_boards_load($pdo, 303);
chk('notice.dingtalk/feishu 读回 true、scmax false', $b303['notice']['channels']['dingtalk'] === true
    && $b303['notice']['channels']['feishu'] === true && $b303['notice']['channels']['scmax'] === false);
chk('未提交的旧键保持默认', $b303['notice']['channels']['wecom'] === true && $b303['task']['channels']['dingtalk'] === false);
$res2 = lb_notify_prefs_save($pdo, 303, ['boards' => [
    'task' => ['channels' => ['dingtalk' => true]],
]]);
$b303b = lb_notify_boards_load($pdo, 303);
chk('第二次保存其它板块时原 notice 新渠道保留', $res2['ok'] === true
    && $b303b['notice']['channels']['dingtalk'] === true && $b303b['notice']['channels']['feishu'] === true
    && $b303b['task']['channels']['dingtalk'] === true);
$res3 = lb_notify_boards_save($pdo, 303, ['boards' => [
    'notice' => ['channels' => ['sms' => true, 'dingtalk' => false]],
]]);
$b303c = lb_notify_boards_load($pdo, 303);
chk('未知渠道键被忽略、已知渠道可关', $res3['ok'] === true && $b303c['notice']['channels']['dingtalk'] === false
    && !array_key_exists('sms', $b303c['notice']['channels']));
$flat = lb_notify_prefs_flat($b303c);
chk('新结构投影回旧 7 类仍仅 wecom/mail', array_keys($flat) === ['med', 'task', 'habit', 'countdown', 'notice', 'debt', 'report']
    && array_keys($flat['notice']) === ['wecom', 'mail']);

echo "[4] instances_norm：旧 3 键缺键=true / 新 3 键缺键=false" . PHP_EOL;
$in = lb_notify_instances_norm([
    'sp0' => ['on' => true],
    'sp1' => ['on' => true, 'channels' => ['wecom' => false, 'dingtalk' => true]],
    'sp2' => ['on' => false, 'channels' => ['feishu' => true, 'scmax' => true, 'browser' => false]],
]);
$c0 = $in['sp0']['channels'];
chk('旧 3 键缺键仍为 true（老规则不变）', $c0['wecom'] === true && $c0['mail'] === true && $c0['browser'] === true);
chk('新 3 键缺键为 false', $c0['dingtalk'] === false && $c0['feishu'] === false && $c0['scmax'] === false);
chk('提供的旧键 false 保留', $in['sp1']['channels']['wecom'] === false && $in['sp1']['channels']['mail'] === true);
chk('提供的新键 true 保留', $in['sp1']['channels']['dingtalk'] === true && $in['sp1']['channels']['feishu'] === false);
chk('sp2 新键/浏览器按提交值', $in['sp2']['channels']['feishu'] === true && $in['sp2']['channels']['scmax'] === true
    && $in['sp2']['channels']['browser'] === false && $in['sp2']['on'] === false);
chk('每实例 channels 6 键精确顺序', array_keys($c0) === ['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax']);

echo "[5] effective_row：新键默认 false / 交集 / 空数组 / 实例覆盖" . PHP_EOL;
$boardsOld = ['notice' => ['channels' => ['wecom' => true, 'mail' => true, 'browser' => true]]];
$eff0 = lb_notify_effective_row($boardsOld, ['kind' => 'notice', 'id' => 'n1']);
chk('老 boards 缺新键 → 新键 false（不默认变 true）', $eff0['channels']['dingtalk'] === false
    && $eff0['channels']['feishu'] === false && $eff0['channels']['scmax'] === false
    && $eff0['channels']['wecom'] === true);

$boards2 = [
    'task' => ['on' => true, 'channels' => [
        'wecom' => true, 'mail' => true, 'browser' => true,
        'dingtalk' => true, 'feishu' => true, 'scmax' => true,
    ]],
];
$eff1 = lb_notify_effective_row($boards2, ['kind' => 'task', 'id' => 'n2', 'channels' => ['wecom', 'dingtalk']]);
chk('交集含新渠道：只留 wecom/dingtalk', $eff1['channels']['wecom'] === true && $eff1['channels']['dingtalk'] === true
    && $eff1['channels']['feishu'] === false && $eff1['channels']['scmax'] === false
    && $eff1['channels']['mail'] === false && $eff1['channels']['browser'] === false);
$eff2 = lb_notify_effective_row($boards2, ['kind' => 'task', 'id' => 'n3', 'channels' => []]);
chk('空数组 = 一个渠道都不走（新渠道也 false）', $eff2['channels'] === [
    'wecom' => false, 'mail' => false, 'browser' => false,
    'dingtalk' => false, 'feishu' => false, 'scmax' => false,
]);
$eff3 = lb_notify_effective_row($boards2, ['kind' => 'task', 'id' => 'n4']);
chk('无 channels 键 = 走板块默认（新渠道全 true）', $eff3['channels']['dingtalk'] === true
    && $eff3['channels']['scmax'] === true);

$boardsMove = [
    'move' => [
        'channels' => ['wecom' => true, 'mail' => false, 'browser' => false, 'dingtalk' => false, 'feishu' => false, 'scmax' => false],
        'instances' => ['sp1' => ['on' => true, 'channels' => [
            'wecom' => false, 'mail' => false, 'browser' => false,
            'dingtalk' => true, 'feishu' => false, 'scmax' => false,
        ]]],
    ],
];
$eff4 = lb_notify_effective_row($boardsMove, ['kind' => 'habit', 'source' => 'move', 'sport' => 'sp1', 'id' => 'sp1']);
chk('move 实例覆盖板块：实例 dingtalk=true', $eff4['level'] === 'instance' && $eff4['board'] === 'move'
    && $eff4['channels']['dingtalk'] === true && $eff4['channels']['wecom'] === false);
$eff5 = lb_notify_effective_row($boardsMove, ['kind' => 'habit', 'source' => 'move', 'sport' => 'sp9', 'id' => 'sp9']);
chk('无实例记录回落板块：dingtalk=false', $eff5['level'] === 'board' && $eff5['channels']['dingtalk'] === false
    && $eff5['channels']['wecom'] === true);

echo "[6] 前端数据面静态一致性（index.html / assets/ui/notify.js）" . PHP_EOL;
$html = (string)file_get_contents(__DIR__ . '/../index.html');
$js = (string)file_get_contents(__DIR__ . '/../assets/ui/notify.js');
$newIds = "['browser', 'wecom', 'mail', 'dingtalk', 'feishu', 'scmax']";
chk('index.html CHS 白名单含新 3 id', strpos($html, 'const CHS = ' . $newIds . ';') !== false);
chk('index.html CH 白名单含新 3 id（两处）',
    substr_count($html, 'const CH = ' . $newIds . ';') >= 2);
chk('index.html CH2 白名单含新 3 id', strpos($html, 'const CH2 = ' . $newIds . ';') !== false);
chk('index.html HABIT_NOTIFY_CHANNELS 含新 3 id',
    strpos($html, "const HABIT_NOTIFY_CHANNELS = ['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax'];") !== false);
chk('index.html NOTIFY_CHAN_CN 含新渠道中文名',
    strpos($html, "dingtalk: '钉钉'") !== false && strpos($html, "feishu: '飞书'") !== false
    && strpos($html, "scmax: 'Server酱'") !== false);

/* fallback：11 行，每行含 6 键且新 3 键 false */
$fbOk = preg_match('/const NOTIFY_BOARD_FALLBACK = \{(.*?)\n  \};/s', $html, $fbM) === 1;
$fbRows = 0;
$fbNewFalse = true;
if ($fbOk) {
    foreach (preg_split('/\r?\n/', $fbM[1]) as $line) {
        if (trim($line) === '') {
            continue;
        }
        if (preg_match('/^\s*(\w+): \{ (.*) \},?$/', $line, $rm) !== 1) {
            $fbOk = false;
            continue;
        }
        $fbRows++;
        foreach (['dingtalk: false', 'feishu: false', 'scmax: false'] as $needle) {
            if (strpos($rm[2], $needle) === false) {
                $fbNewFalse = false;
            }
        }
    }
}
chk('NOTIFY_BOARD_FALLBACK 解析到 11 板块', $fbOk === true && $fbRows === 11, 'rows=' . $fbRows);
chk('NOTIFY_BOARD_FALLBACK 每板块新 3 键全 false', $fbRows === 11 && $fbNewFalse);

chk('notify.js 默认兜底对象含新 3 键 false',
    strpos($js, '|| { wecom: true, mail: false, browser: true, dingtalk: false, feishu: false, scmax: false }') !== false);
chk('F2：notify.js NOTIFY_CHANNELS 6 项（顺序 wecom,mail,browser,dingtalk,feishu,scmax）',
    strpos($js, "['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],") !== false
    && strpos($js, "['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']") !== false);
chk('F2：index.html MOVE_CHANS 6 项含新渠道中文名',
    strpos($html, "const MOVE_CHANS = [['browser', '浏览器通知'], ['wecom', '企业微信群'], ['mail', '邮件通知'],") !== false
    && strpos($html, "['dingtalk', '钉钉通知'], ['feishu', '飞书通知'], ['scmax', 'Server酱通知']];") !== false);
$uiFiles = [
    'assets/ui/water.js', 'assets/ui/breathe.js', 'assets/ui/habit.js', 'assets/ui/health.js',
    'assets/ui/money.js', 'assets/ui/calendar.js', 'assets/ui/task.js',
];
foreach ($uiFiles as $uf) {
    $srcU = (string)file_get_contents(__DIR__ . '/../' . $uf);
    chk('F2 UI 渠道数组含三新渠道：' . $uf,
        strpos($srcU, "'dingtalk'") !== false && strpos($srcU, "'feishu'") !== false && strpos($srcU, "'scmax'") !== false);
}
$jsF2 = (string)file_get_contents(__DIR__ . '/../assets/ui/notify.js');
chk('F2 帮助文案含「明序」与「不支持加签，建议关键词或 IP 白名单」',
    strpos($jsF2, '钉钉/飞书自定义关键词填 明序') !== false
    && strpos($jsF2, '不支持加签，建议关键词或 IP 白名单') !== false);
chk('F2 历史渠道标签映射含三新渠道', strpos($jsF2, "dingtalk: '钉钉', feishu: '飞书', scmax: 'Server酱'") !== false);

echo PHP_EOL . "结果：通过 {$pass} / 失败 {$fail}" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
