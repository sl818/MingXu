<?php
/**
 * 小习惯 2.0 通知体系专项单测（v229–v241 新逻辑的回归保护网）。
 *
 * 覆盖五块，全是老 test-* 没碰过的新路径：
 *   [1] 习惯矩阵 daily（多时间、次数覆盖、notify 总开关、quit 解禁、渠道下发）
 *   [2] 习惯矩阵 weekdays（每日独立时间）+ weekly 弹性不排程
 *   [3] interval 轮次（anchor 分轮、轮内做一次即停、新一轮重排）
 *   [4] med 三件套（总开关 / mealText / notifyNote / 复诊日排程 / 渠道下发）
 *   [5] task 渠道下发
 *   [6] debt 三层闸（债务级开关 → 全局开关 → 渠道交集）
 *   [7] move 时间矩阵（多趟正文 / 旧 startTime 回落 / 每周选日 / 已记录不催）
 *   [8] 渠道交集实际发送判定（push.php lb_notify_effective_row）
 *   [9] v295 模板变量（截止/标签/子任务/习惯进度/日期星期）字段与渲染
 *   [10] v296 运动模板变量（模式/目标/上次记录）
 *
 * 老路径（suggestTime + notifyFreq）的行为由 test-schedule.php 锁定，这里只抽
 * 两条做锚（quit 无 notifyPlan 不排 / suggestTime 正常排），证明两条路径的分流
 * 判据（notifyPlan 有无）没有写反。
 *
 * 运行：
 *   php e2e/test-habit-notify.php
 *   php -d extension_dir=<php>/ext -d extension=pdo_sqlite e2e/test-habit-notify.php
 */

define('LIFEBOARD_API', 1);

require __DIR__ . '/../api/push.php';   // 连带 schedule.php -> ics.php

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

/* 2026-12-02 是周三（dow=3）；2026-12-03 是周四（dow=4） */
const D = '2026-12-02';
const D_THU = '2026-12-03';

function slots(array $plan): array
{
    return array_map(static function ($x) {
        return $x['time'] . ':' . $x['id'];
    }, $plan);
}

function at(array $plan, string $time, string $id): ?array
{
    foreach ($plan as $p) {
        if ($p['time'] === $time && $p['id'] === $id) {
            return $p;
        }
    }
    return null;
}

function habitCh(array $over = []): array
{
    return array_merge([
        'id' => 'h1', 'name' => '健身', 'type' => 'build', 'target' => 3, 'unit' => '组',
        'notify' => true,
        'notifyPlan' => ['daily' => ['19:00', '08:00', '12:00']],
    ], $over);
}

/* ================================================================ [1] 习惯矩阵 daily */
echo "[1] 习惯矩阵 · daily 多次" . PHP_EOL;

$plan = lb_schedule_day(['habits' => [habitCh()]], D);
chk('daily 三时间全排且升序', slots($plan) === ['08:00:h1', '12:00:h1', '19:00:h1'],
    implode(' | ', slots($plan)));

$p = at($plan, '08:00', 'h1');
chk('多次型正文带进度', $p !== null && strpos($p['body'], '0/3') !== false, (string)($p['body'] ?? ''));
chk('多次型正文带单位', $p !== null && strpos($p['body'], '还差 3组') !== false);

$plan = lb_schedule_day(['habits' => [habitCh()], 'checks' => [D => ['h1' => 1]]], D);
chk('已完成 1 次：第一个时间点不再催', at($plan, '08:00', 'h1') === null);
chk('已完成 1 次：后两个时间点仍催', at($plan, '12:00', 'h1') !== null && at($plan, '19:00', 'h1') !== null);
$p = at($plan, '12:00', 'h1');
chk('正文进度更新为 1/3', $p !== null && strpos($p['body'], '1/3') !== false, (string)($p['body'] ?? ''));

$plan = lb_schedule_day(['habits' => [habitCh()], 'checks' => [D => ['h1' => 3]]], D);
chk('全部完成：整条习惯静默', count($plan) === 0, implode(' | ', slots($plan)));

$off = habitCh(['notify' => false]);
chk('notify 总开关关掉不排', count(lb_schedule_day(['habits' => [$off]], D)) === 0);

$ch = habitCh(['notifyPlan' => ['daily' => ['08:00'], 'channels' => ['mail', 'browser']]]);
$plan = lb_schedule_day(['habits' => [$ch]], D);
chk('习惯级渠道随事件下发',
    $plan[0]['channels'] === ['mail', 'browser'],
    json_encode($plan[0]['channels'] ?? null, JSON_UNESCAPED_UNICODE));
$_h0 = lb_schedule_day(['habits' => [habitCh()]], D)[0];
chk('无渠道配置时 channels 为 null（回落板块默认）',
    array_key_exists('channels', $_h0) && $_h0['channels'] === null);

$note = habitCh(['notifyNote' => '记得先热身']);
$plan = lb_schedule_day(['habits' => [$note]], D);
chk('通知备注进正文', strpos($plan[0]['body'], '记得先热身') !== false);

/* quit 解禁：有 notifyPlan 就排，文案用失守语义 */
$quit = habitCh([
    'id' => 'q1', 'name' => '戒烟', 'type' => 'quit', 'target' => 1, 'unit' => '',
    'notifyPlan' => ['daily' => ['09:00']],
]);
$plan = lb_schedule_day(['habits' => [$quit]], D);
$p = at($plan, '09:00', 'q1');
chk('quit 带 notifyPlan 进排程（解禁）', $p !== null, implode(' | ', slots($plan)));
chk('quit 单次文案是守住语义', $p !== null && strpos($p['body'], '守住它') !== false, (string)($p['body'] ?? ''));

$quitM = $quit;
$quitM['target'] = 2;
$quitM['notifyPlan']['daily'] = ['09:00', '21:00'];
$plan = lb_schedule_day(['habits' => [$quitM], 'checks' => [D => ['q1' => 1]]], D);
$p = at($plan, '21:00', 'q1');
chk('quit 多次失守文案', $p !== null && strpos($p['body'], '已失守 1/2') !== false, (string)($p['body'] ?? ''));

/* ================================================================ [2] 习惯矩阵 weekdays / weekly */
echo PHP_EOL . "[2] 习惯矩阵 · weekdays 每日独立 / weekly 弹性" . PHP_EOL;

$wd = habitCh([
    'sched' => ['kind' => 'weekdays', 'days' => [3]],
    'notifyPlan' => ['wd' => ['3' => ['07:30', '21:00']]],
]);
$plan = lb_schedule_day(['habits' => [$wd]], D);
chk('选中日（周三）排两个独立时间', slots($plan) === ['07:30:h1', '21:00:h1'], implode(' | ', slots($plan)));
chk('周四（未选中）不排', count(lb_schedule_day(['habits' => [$wd]], D_THU)) === 0);

$wd2 = habitCh([
    'sched' => ['kind' => 'weekdays', 'days' => [3, 4]],
    'notifyPlan' => ['wd' => ['3' => ['06:00'], '4' => ['09:00', '18:00']]],
]);
$plan = lb_schedule_day(['habits' => [$wd2]], D_THU);
chk('每天独立：周四用周四自己的时间组', slots($plan) === ['09:00:h1', '18:00:h1'], implode(' | ', slots($plan)));
chk('每天独立：周三组不影响周四', at($plan, '06:00', 'h1') === null);

$wdEmpty = habitCh([
    'sched' => ['kind' => 'weekdays', 'days' => [3]],
    'notifyPlan' => ['wd' => ['4' => ['08:00']]],
]);
chk('选中日没配时间组则当天静默（不回落 daily）',
    count(lb_schedule_day(['habits' => [$wdEmpty]], D)) === 0);

$flex = habitCh([
    'sched' => ['kind' => 'weekly', 'perWeek' => 3],
    'notifyPlan' => ['channels' => ['wecom'], 'daily' => ['08:00']],
]);
$flexPlan = lb_schedule_day(['habits' => [$flex]], D);
chk('weekly 每天按 weeklyTime 推一次（v288，不再只走日报）',
    count($flexPlan) === 1 && ($flexPlan[0]['time'] ?? '') === '20:00',
    implode(' | ', array_map(static function ($x) { return $x['time']; }, $flexPlan)));
chk('weekly 正文带本周进度',
    strpos((string)($flexPlan[0]['body'] ?? ''), '每周3次') !== false,
    (string)($flexPlan[0]['body'] ?? ''));

/* ================================================================ [3] interval 轮次 */
echo PHP_EOL . "[3] 习惯矩阵 · interval 轮次" . PHP_EOL;

$mkIv = static function (array $over = []) {
    return habitCh(array_merge([
        'notifyPlan' => ['kind' => 'interval', 'intervalDays' => 3, 'intervalTime' => '09:30'],
        'sched' => ['kind' => 'interval', 'intervalDays' => 3, 'anchor' => '2026-12-01'],
    ], $over));
};

$plan = lb_schedule_day(['habits' => [$mkIv()]], D);
chk('轮内未做：intervalTime 单条', slots($plan) === ['09:30:h1'], implode(' | ', slots($plan)));

$done = lb_schedule_day([
    'habits' => [$mkIv()],
    'checks' => ['2026-12-01' => ['h1' => 1]],
], D);
chk('轮内已做过一次：本轮剩余日静默', count($done) === 0, implode(' | ', slots($done)));

$plan4 = lb_schedule_day([
    'habits' => [$mkIv()],
    'checks' => ['2026-12-01' => ['h1' => 1]],
], '2026-12-04');
chk('新一轮（12-04 起）重新排程', count($plan4) === 1 && $plan4[0]['time'] === '09:30',
    implode(' | ', slots($plan4)));

$plan5 = lb_schedule_day(['habits' => [$mkIv()]], '2026-12-05');
chk('轮内第 5 天仍未做也继续催（本轮没做就每天催）',
    count($plan5) === 1 && $plan5[0]['time'] === '09:30');

/* anchor 缺省回落 createdAt */
$ivNoAnchor = $mkIv();
$ivNoAnchor['sched'] = ['kind' => 'interval', 'intervalDays' => 3];
$ivNoAnchor['createdAt'] = '2026-12-01T08:00:00.000Z';
chk('anchor 缺省回落 createdAt（同轮判定不崩）',
    count(lb_schedule_day(['habits' => [$ivNoAnchor]], D)) === 1);

/* ================================================================ [4] 用药三件套 */
echo PHP_EOL . "[4] 用药 · 总开关 / mealText / 备注 / 复诊" . PHP_EOL;

function medCh(array $over = []): array
{
    return array_merge([
        'id' => 'm1', 'name' => '阿莫西林', 'status' => 'active', 'courseType' => 'long',
        'times' => ['08:00', '20:00'], 'doseAmount' => 1, 'doseUnit' => '片',
        'startDate' => '2026-11-01', 'endDate' => '', 'notify' => true,
    ], $over);
}

$off = medCh(['notify' => false]);
chk('用药总开关关掉不排', count(lb_schedule_day(['meds' => [$off]], D)) === 0);

$meal = medCh(['mealTiming' => 'after', 'mealOffset' => 30]);
$plan = lb_schedule_day(['meds' => [$meal]], D);
$p = $plan[0] ?? null;
chk('服药方式进正文（饭后30分钟）', $p !== null && strpos($p['body'], '饭后30分钟') !== false, (string)($p['body'] ?? ''));
chk('mealText 字段随事件下发（{服药方式} 变量）', $p !== null && ($p['mealText'] ?? '') === '饭后30分钟');

/* v257：{药品名称} —— 值必须是纯药名，不带剂量 / 单位 / 时刻 */
chk('medName 字段随事件下发（{药品名称} 变量）', $p !== null && ($p['medName'] ?? '') === '阿莫西林',
    (string)($p['medName'] ?? ''));
$tplName = ['scenes' => ['med' => ['title' => '该吃药了', 'body' => '{药品名称}']]];
$rendered = lb_notify_text_render($tplName, (array)$p);
chk('{药品名称} 渲染结果只有药名', $rendered === "该吃药了\n阿莫西林", $rendered);
chk('{药品名称} 不带剂量时刻', strpos($rendered, '片') === false && strpos($rendered, '08:00') === false, $rendered);
$mrg = lb_notify_merge_med([
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm1', 'title' => '该吃药了', 'body' => 'A 1片', 'medName' => 'A'],
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm2', 'title' => '该吃药了', 'body' => 'B 2片', 'medName' => 'B'],
]);
chk('同刻多药合并后 {药品名称} 是顿号分隔的药名', ($mrg[0]['medName'] ?? '') === 'A、B', (string)($mrg[0]['medName'] ?? ''));

$mealNow = medCh(['mealTiming' => 'before', 'mealOffset' => 0]);
$plan = lb_schedule_day(['meds' => [$mealNow]], D);
chk('饭前立即的写法', strpos($plan[0]['body'], '饭前立即') !== false, $plan[0]['body']);

$note = medCh(['notifyNote' => '不能和牛奶同服']);
$plan = lb_schedule_day(['meds' => [$note]], D);
chk('用药通知备注进正文', strpos($plan[0]['body'], '不能和牛奶同服') !== false);

$ch = medCh(['notifyPlan' => ['channels' => ['wecom']]]);
$plan = lb_schedule_day(['meds' => [$ch]], D);
chk('用药渠道随事件下发', ($plan[0]['channels'] ?? null) === ['wecom'],
    json_encode($plan[0]['channels'] ?? null, JSON_UNESCAPED_UNICODE));

$rev = medCh(['reviewDate' => D]);
$plan = lb_schedule_day(['meds' => [$rev]], D);
$revItem = at($plan, '09:00', 'm1-review');
chk('长期疗程复诊日当天 09:00 排一条', $revItem !== null, implode(' | ', slots($plan)));
chk('复诊标题是「今天复诊」', $revItem !== null && $revItem['title'] === '今天复诊');
chk('复诊正文带药名', $revItem !== null && strpos($revItem['body'], '阿莫西林') !== false);
chk('非复诊日不排复诊条', at(lb_schedule_day(['meds' => [$rev]], D_THU), '09:00', 'm1-review') === null);
chk('短期疗程不排复诊',
    at(lb_schedule_day(['meds' => [medCh(['courseType' => 'short', 'reviewDate' => D])]], D), '09:00', 'm1-review') === null);
$revCh = medCh(['reviewDate' => D, 'notifyPlan' => ['channels' => ['mail']]]);
$revItem = at(lb_schedule_day(['meds' => [$revCh]], D), '09:00', 'm1-review');
chk('复诊条走同一渠道下发', $revItem !== null && ($revItem['channels'] ?? null) === ['mail']);

/* ================================================================ [5] 待办渠道 */
echo PHP_EOL . "[5] 待办 · 渠道 / 总开关 / 备注" . PHP_EOL;

$task = ['id' => 't1', 'title' => '交报告', 'status' => 'todo', 'due' => D,
    'repeat' => 'none', 'notifyTime' => '09:00', 'note' => '',
    'notify' => true, 'notifyPlan' => ['channels' => ['mail']]];
$plan = lb_schedule_day(['tasks' => [$task]], D);
chk('任务级渠道随事件下发', ($plan[0]['channels'] ?? null) === ['mail']);
chk('任务 notify 总开关', count(lb_schedule_day(['tasks' => [array_merge($task, ['notify' => false])]], D)) === 0);
chk('任务通知备注进正文',
    strpos(lb_schedule_day(['tasks' => [array_merge($task, ['notifyNote' => '带上工牌'])]], D)[0]['body'], '带上工牌') !== false);

/* ================================================================ [6] 债务三层闸 */
echo PHP_EOL . "[6] 债务 · 三层闸 / 渠道" . PHP_EOL;

function debtCh(array $over = []): array
{
    return array_merge([
        'id' => 'd1', 'name' => '房贷', 'balance' => 300000, 'min' => 3000,
        'due' => 5, 'notify' => true,
        'notifyPlan' => ['channels' => ['mail', 'browser']],
    ], $over);
}
function debtState(array $debts, array $over = []): array
{
    return array_merge([
        'money' => [
            'on' => true,
            'notify' => ['on' => true, 'time' => '09:00', 'before' => [3, 1, 0]],
            'debts' => $debts,
        ],
    ], $over);
}

/* D=12-02，due=5 → 还有 3 天，命中 before 档 */
$plan = lb_schedule_debts(debtState([debtCh()]), D);
chk('债务级开 + 全局开：正常排', count($plan) === 1, implode(' | ', slots($plan)));
chk('还款正文带余额与最低还款（number_format 千分位为空串）',
    strpos($plan[0]['body'], '还剩 ¥300000') !== false && strpos($plan[0]['body'], '最低 ¥3000') !== false,
    $plan[0]['body']);
chk('债务级渠道随事件下发', ($plan[0]['channels'] ?? null) === ['mail', 'browser']);

chk('第一层闸：债务级 notify=false 不排',
    count(lb_schedule_debts(debtState([debtCh(['notify' => false])]), D)) === 0);
chk('第一层闸：还款日 0/不填不排（无还款日强制关）',
    count(lb_schedule_debts(debtState([debtCh(['due' => 0])]), D)) === 0);
$offGlobal = debtState([debtCh()]);
$offGlobal['money']['notify']['on'] = false;
chk('第二层闸：全局 money.notify.on=false 整段静默',
    count(lb_schedule_debts($offGlobal, D)) === 0);
$offMod = debtState([debtCh()]);
$offMod['money']['on'] = false;
chk('第二层闸：清债模块停用整段静默',
    count(lb_schedule_debts($offMod, D)) === 0);
chk('已还清不提醒',
    count(lb_schedule_debts(debtState([debtCh(['balance' => 0])]), D)) === 0);
chk('不在 before 档位不排（还差 8 天）',
    count(lb_schedule_debts(debtState([debtCh(['due' => 10])]), D)) === 0);

/* ================================================================ [7] 运动时间矩阵 */
echo PHP_EOL . "[7] 运动 · 多趟矩阵 / 回落 / 选日 / 已记录" . PHP_EOL;

function moveState(array $sports, array $records = []): array
{
    return ['modules' => ['move' => [
        'on' => true, 'notify' => true, 'name' => '运动', 'icon' => '🏃',
        'sports' => $sports, 'records' => $records,
    ]]];
}

$sp1 = ['id' => 's1', 'key' => 'run', 'name' => '跑步', 'icon' => '🏃',
    'freqKind' => 'daily', 'times' => ['07:00', '19:00'], 'notifyNote' => '先拉伸'];
$plan = lb_schedule_day(moveState([$sp1]), D);
chk('daily 两趟全排', count($plan) === 2, implode(' | ', slots($plan)));
$p = at($plan, '07:00', 'sport-s1');
chk('多趟正文带「第 1/2 趟」', $p !== null && strpos($p['body'], '第 1/2 趟') !== false, (string)($p['body'] ?? ''));
chk('第二趟标「第 2/2 趟」', strpos((string)at($plan, '19:00', 'sport-s1')['body'], '第 2/2 趟') !== false);
chk('运动备注进正文', $p !== null && strpos($p['body'], '先拉伸') !== false);
chk('运动实例 id 下发（sport 字段）', $p !== null && ($p['sport'] ?? '') === 's1');
chk('运动来源 source=move', $p !== null && $p['source'] === 'move');

$old = ['id' => 's2', 'key' => 'walk', 'name' => '散步', 'freqKind' => 'daily', 'startTime' => '18:30'];
$plan = lb_schedule_day(moveState([$old]), D);
chk('旧 startTime 单时间回落', count($plan) === 1 && $plan[0]['time'] === '18:30', implode(' | ', slots($plan)));
chk('单趟不带「第 i/N 趟」', strpos($plan[0]['body'], '趟') === false, $plan[0]['body']);

$sel = ['id' => 's3', 'key' => 'gym', 'name' => '撸铁', 'freqKind' => 'weekly',
    'weekSel' => [0], 'times' => ['10:00']];
chk('每周选日不含今天则不排', count(lb_schedule_day(moveState([$sel]), D)) === 0);
chk('每周选日命中则排',
    count(lb_schedule_day(moveState([$sel]), '2026-12-06')) === 1);   // 12-06 是周日

$recDone = ['d' => D, 'sportId' => 's1', 'steps' => 3000];
chk('今天已记录的运动不再催', count(lb_schedule_day(moveState([$sp1], [$recDone]), D)) === 0);

$dirty = ['id' => 's4', 'key' => 'run', 'name' => '脏数据', 'freqKind' => 'daily',
    'times' => ['25:00', 'abc', '08:15']];
chk('times 全脏但留一个合法值只排合法值',
    count(lb_schedule_day(moveState([$dirty]), D)) === 1 && lb_schedule_day(moveState([$dirty]), D)[0]['time'] === '08:15');

/* ================================================================ [8] 渠道交集实际发送判定 */
echo PHP_EOL . "[8] 渠道交集 · lb_notify_effective_row" . PHP_EOL;

function boardRow(array $ch, bool $on = true): array
{
    return ['on' => $on, 'channels' => array_merge(
        ['wecom' => false, 'mail' => false, 'browser' => false], $ch
    )];
}

$all = ['wecom' => true, 'mail' => true, 'browser' => true];

/* 习惯：板块全开 + 习惯级 [mail,browser] → 只发 mail+browser */
$eff = lb_notify_effective_row(['habit' => boardRow($all)],
    ['kind' => 'habit', 'source' => 'habit', 'channels' => ['mail', 'browser']]);
chk('交集：板块全开收窄到习惯级勾选',
    $eff['channels']['mail'] === true && $eff['channels']['browser'] === true && $eff['channels']['wecom'] === false,
    json_encode($eff, JSON_UNESCAPED_UNICODE));
chk('交集命中时 level=habit', $eff['level'] === 'habit');

/* 交集为空 → 三渠道全关（不发） */
$eff = lb_notify_effective_row(['habit' => boardRow(['mail' => true, 'browser' => true])],
    ['kind' => 'habit', 'source' => 'habit', 'channels' => ['wecom']]);
chk('交集空：板块没开的渠道全部关死',
    $eff['channels']['wecom'] === false && $eff['channels']['mail'] === false && $eff['channels']['browser'] === false);

/* 板块总闸关 → 无论习惯级怎么勾都不发 */
$eff = lb_notify_effective_row(['habit' => boardRow($all, false)],
    ['kind' => 'habit', 'source' => 'habit', 'channels' => ['mail']]);
chk('板块总闸关：习惯级勾了也不发', $eff['on'] === false);

/* 无习惯级渠道 → 回落板块配置 */
$eff = lb_notify_effective_row(['habit' => boardRow($all)], ['kind' => 'habit', 'source' => 'habit']);
chk('无事件级渠道回落板块默认', $eff['level'] === 'board' && $eff['channels']['wecom'] === true);

/* v261：条目级渠道是**空数组** = 「此条一个渠道都不走」，不再回落板块默认 */
$eff = lb_notify_effective_row(['habit' => boardRow($all)],
    ['kind' => 'habit', 'source' => 'habit', 'channels' => []]);
chk('条目渠道为空：三个渠道全关（此条不推送）',
    $eff['channels']['wecom'] === false && $eff['channels']['mail'] === false && $eff['channels']['browser'] === false,
    json_encode($eff, JSON_UNESCAPED_UNICODE));
chk('条目渠道为空：仍算 level=habit（不是回落）', $eff['level'] === 'habit');

/* v261：排程要原样下发空数组（区别于「键不存在＝回落板块」） */
$planEmpty = lb_schedule_day(['meds' => [medCh(['notifyPlan' => ['channels' => []]])]], D);
chk('排程下发空数组（不是 null）',
    isset($planEmpty[0]) && is_array($planEmpty[0]['channels']) && count($planEmpty[0]['channels']) === 0,
    json_encode($planEmpty[0]['channels'] ?? null));
$planNone = lb_schedule_day(['meds' => [medCh()]], D);
chk('没有 notifyPlan 时才下发 null（回落板块）',
    isset($planNone[0]) && array_key_exists('channels', $planNone[0]) && $planNone[0]['channels'] === null,
    json_encode($planNone[0]['channels'] ?? null));

/* v261：同一时刻多种药合并时，渠道取交集 */
$mrg2 = lb_notify_merge_med([
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm1', 'title' => 't', 'body' => 'A', 'channels' => ['wecom']],
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm2', 'title' => 't', 'body' => 'B', 'channels' => ['wecom', 'mail']],
]);
chk('合并后渠道取交集', json_encode($mrg2[0]['channels'] ?? null) === json_encode(['wecom']),
    json_encode($mrg2[0]['channels'] ?? null));
$mrg3 = lb_notify_merge_med([
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm3', 'title' => 't', 'body' => 'C', 'channels' => []],
    ['time' => '08:00', 'kind' => 'med', 'id' => 'm4', 'title' => 't', 'body' => 'D', 'channels' => ['wecom']],
]);
chk('合并里有空选渠道 → 整条不推送',
    is_array($mrg3[0]['channels'] ?? null) && count($mrg3[0]['channels']) === 0,
    json_encode($mrg3[0]['channels'] ?? null));

/* task / debt / med 同一套交集 */
foreach (['task' => ['kind' => 'task', 'source' => 'task'], 'debt' => ['kind' => 'debt', 'source' => 'debt']] as $bid => $ev) {
    $eff = lb_notify_effective_row([$bid => boardRow($all)], array_merge($ev, ['channels' => ['mail']]));
    chk($bid . ' 板块同样走交集',
        $eff['level'] === 'habit' && $eff['channels']['mail'] === true && $eff['channels']['wecom'] === false,
        json_encode($eff, JSON_UNESCAPED_UNICODE));
}

/* med：med 弹窗渠道存在 notifyPlan，随排程下发后必须同样与 med 板块取交集 */
$eff = lb_notify_effective_row(['med' => boardRow($all)],
    ['kind' => 'med', 'source' => 'med', 'channels' => ['mail']]);
chk('med 板块走交集（弹窗渠道真实生效）',
    $eff['level'] === 'habit' && $eff['channels']['mail'] === true && $eff['channels']['wecom'] === false,
    json_encode($eff, JSON_UNESCAPED_UNICODE));

/* countdown：倒数日级渠道与 countdown 板块取交集（v242） */
$eff = lb_notify_effective_row(['countdown' => boardRow($all)],
    ['kind' => 'countdown', 'source' => 'countdown', 'channels' => ['mail']]);
chk('countdown 板块走交集（倒数日弹窗渠道真实生效）',
    $eff['level'] === 'habit' && $eff['channels']['mail'] === true && $eff['channels']['wecom'] === false,
    json_encode($eff, JSON_UNESCAPED_UNICODE));

/* move 实例优先机制不受影响 */
$moveBoard = boardRow($all);
$moveBoard['instances'] = [
    's1' => ['on' => true, 'channels' => ['wecom' => true, 'mail' => false, 'browser' => false]],
];
$eff = lb_notify_effective_row(['move' => $moveBoard], ['kind' => 'habit', 'source' => 'move', 'sport' => 's1']);
chk('move 实例优先不受交集改动影响',
    $eff['level'] === 'instance' && $eff['channels']['wecom'] === true && $eff['channels']['mail'] === false,
    json_encode($eff, JSON_UNESCAPED_UNICODE));

/* ================================================================ [9] 路径分流锚 */
echo PHP_EOL . "[9] 新旧路径分流锚" . PHP_EOL;

$oldQuit = ['id' => 'q9', 'name' => '戒烟旧数据', 'type' => 'quit', 'target' => 1,
    'suggestTime' => '09:00', 'notify' => true];
chk('quit 无 notifyPlan 走旧路径（不排）',
    count(lb_schedule_day(['habits' => [$oldQuit]], D)) === 0);

$oldBuild = ['id' => 'h9', 'name' => '旧习惯', 'type' => 'build', 'target' => 1,
    'suggestTime' => '08:00', 'notify' => true, 'notifyFreq' => 'daily'];
$plan = lb_schedule_day(['habits' => [$oldBuild]], D);
chk('旧习惯 suggestTime 照常排（分流判据是 notifyPlan 有无）',
    count($plan) === 1 && $plan[0]['time'] === '08:00', implode(' | ', slots($plan)));

/* ================================================================ [10] 倒数日三件套（v242） */
echo PHP_EOL . "[10] 倒数日 · 总开关 / 备注 / 渠道" . PHP_EOL;

function cdCh(array $over = []): array
{
    /* D=2026-12-02，target=12-05 → 还有 3 天，命中 remindDays [3] */
    return array_merge([
        'id' => 'c1', 'title' => '考研', 'date' => '2026-12-05',
        'time' => '09:00', 'remindDays' => [3, 1, 0], 'on' => true, 'notify' => true,
        'note' => '', 'notifyNote' => '记得带准考证', 'notifyPlan' => ['channels' => ['mail', 'browser']],
    ], $over);
}

$plan = lb_schedule_countdowns(['countdowns' => [cdCh()]], D);
chk('倒数日命中档位正常排一条', count($plan) === 1, implode(' | ', slots($plan)));
chk('倒数日标题带 📅 与名字', strpos($plan[0]['title'], '考研') !== false);
chk('倒数日正文带天数', strpos($plan[0]['body'], '还有 3 天') !== false);
chk('通知备注进正文', strpos($plan[0]['body'], '记得带准考证') !== false);
chk('倒数日级渠道随事件下发', ($plan[0]['channels'] ?? null) === ['mail', 'browser'],
    json_encode($plan[0]['channels'] ?? null, JSON_UNESCAPED_UNICODE));

chk('倒数日 notify 总开关关掉不排',
    count(lb_schedule_countdowns(['countdowns' => [cdCh(['notify' => false])]], D)) === 0);
chk('倒数日 on=false（记录级停用）不排',
    count(lb_schedule_countdowns(['countdowns' => [cdCh(['on' => false])]], D)) === 0);
chk('没有通知备注时正文不带空行',
    strpos(lb_schedule_countdowns(['countdowns' => [cdCh(['notifyNote' => ''])]], D)[0]['body'], '还有 3 天 · 2026-12-05') === 0,
    lb_schedule_countdowns(['countdowns' => [cdCh(['notifyNote' => ''])]], D)[0]['body']);
$_c0 = lb_schedule_countdowns(['countdowns' => [cdCh(['notifyPlan' => null])]], D)[0];
chk('无渠道配置时 channels 为 null',
    array_key_exists('channels', $_c0) && $_c0['channels'] === null);

/* ================================================================ [9] v295 模板变量 */
echo PHP_EOL . "[9] v295 模板变量 · 字段下发与渲染" . PHP_EOL;

/* 待办：截止时刻 / 标签 / 任务优先级 / 子任务进度 */
$t295 = array_merge($task, [
    'dueTime' => '18:00', 'tag' => '工作', 'priority' => '高',
    'subtasks' => [
        ['id' => 's1', 'title' => '收集数据', 'done' => true],
        ['id' => 's2', 'title' => '写结论', 'done' => false],
        ['id' => 's3', 'title' => '   ', 'done' => false],   // 空标题不计
    ],
]);
$p295 = lb_schedule_day(['tasks' => [$t295]], D)[0];
chk('待办事件带 dueTime', ($p295['dueTime'] ?? null) === '18:00');
chk('待办事件带标签与任务优先级',
    ($p295['tag'] ?? '') === '工作' && ($p295['taskPriority'] ?? '') === '高');
chk('子任务计数跳过空标题',
    ($p295['subtaskTotal'] ?? -1) === 2 && ($p295['subtaskDone'] ?? -1) === 1,
    ($p295['subtaskTotal'] ?? '-') . '/' . ($p295['subtaskDone'] ?? '-'));

$tpl295 = ['scenes' => [
    'task' => ['title' => '{标题}', 'body' => '{任务截止}|{任务优先级}|{标签}|{子任务进度}|{日期}|{星期}'],
    'habit' => ['title' => '{标题}', 'body' => '{习惯进度}|{习惯剩余}|{习惯截止}'],
    'water' => ['title' => '{标题}', 'body' => '{习惯进度}|{习惯剩余}'],
]];
$evTask = array_merge($p295, ['date' => D]);
chk('待办变量渲染（方案 A：今天 + 时刻）',
    strpos(lb_notify_text_render($tpl295, $evTask), '今天 18:00|高|工作|还剩 1 项|2026-12-02|周三') !== false,
    lb_notify_text_render($tpl295, $evTask));

/* 习惯：进度 / 剩余 / 截止 */
$h295 = habitCh(['target' => 5, 'unit' => '页', 'deadline' => '22:00']);
$hp = at(lb_schedule_day(['habits' => [$h295]], D), '08:00', 'h1');
chk('习惯事件带 target / unit / count',
    ($hp['target'] ?? 0) === 5 && ($hp['unit'] ?? '') === '页' && ($hp['count'] ?? -1) === 0);
chk('习惯事件带 deadline', ($hp['deadline'] ?? '') === '22:00');
chk('习惯变量渲染',
    strpos(lb_notify_text_render($tpl295, array_merge($hp, ['date' => D])), '0/5页|还差 5页|22:00') !== false,
    lb_notify_text_render($tpl295, array_merge($hp, ['date' => D])));

/* 单目标习惯不硬凑 0/1 */
$hp1 = at(lb_schedule_day(['habits' => [habitCh(['target' => 1])]], D), '08:00', 'h1');
chk('单目标习惯的进度与剩余留空',
    trim((string)lb_notify_text_render($tpl295, array_merge($hp1, ['date' => D]))) !== '',
    lb_notify_text_render($tpl295, array_merge($hp1, ['date' => D])));
chk('单目标习惯没有 0/1 这种噪音',
    strpos(lb_notify_text_render($tpl295, array_merge($hp1, ['date' => D])), '0/1') === false);

/* 写错的变量原样保留（说明「变量表保留全量键」并不掩盖拼写错误） */
$tplBad = ['scenes' => ['task' => ['title' => '{药名}', 'body' => 'x']]];
chk('未知变量原样保留', lb_notify_text_render($tplBad, ['kind' => 'task', 'source' => 'task']) === "{药名}\nx",
    lb_notify_text_render($tplBad, ['kind' => 'task', 'source' => 'task']));

/* ================================================================ [10] v296 运动变量 */
echo PHP_EOL . "[10] v296 运动变量 · 模式 / 目标 / 上次记录" . PHP_EOL;

$spSteps = ['id' => 's9', 'key' => 'steps', 'name' => '每日步数',
    'freqKind' => 'daily', 'times' => ['08:00'], 'tIdx' => 0, 'tVal' => 8000];
$ps = lb_schedule_day(moveState([$spSteps]), D)[0];
chk('运动事件带模式中文名', ($ps['moveName'] ?? '') === '每日步数');
chk('运动事件带目标与单位', ($ps['moveTarget'] ?? 0) === 8000 && ($ps['moveUnit'] ?? '') === '步');
chk('没有历史记录时 moveLast 为空', ($ps['moveLast'] ?? 'x') === '');

$tplM = ['scenes' => ['move' => ['title' => '{运动模式}', 'body' => '目标 {运动目标}｜上次 {上次运动}']]];
$txtM = lb_notify_text_render($tplM, $ps);
chk('运动变量渲染（目标带单位、无记录留空）',
    strpos($txtM, '每日步数') === 0 && strpos($txtM, '目标 8000 步') !== false && strpos($txtM, '上次') !== false,
    $txtM);

/* 上次记录：排除墓碑（deletedAt）与跳过（skipped），取最近一条有效 */
$recs = [
    ['id' => 'r1', 'sportId' => 's1', 'key' => 'run', 'd' => '2026-11-30',
        'at' => '2026-11-30T07:10:00', 'dist' => 5.2, 'dur' => 32],
    ['id' => 'r2', 'sportId' => 's1', 'key' => 'run', 'd' => '2026-12-01',
        'at' => '2026-12-01T07:10:00', 'dist' => 9, 'dur' => 50,
        'deletedAt' => '2026-12-01T08:00:00'],
    ['id' => 'r3', 'sportId' => 's1', 'key' => 'run', 'd' => '2026-11-29',
        'at' => '2026-11-29T07:10:00', 'dist' => 7, 'skipped' => true],
];
$spRun = ['id' => 's1', 'key' => 'run', 'name' => '晨跑',
    'freqKind' => 'daily', 'times' => ['07:00'], 'tIdx' => 0, 'tVal' => 5];
$pr = lb_schedule_day(moveState([$spRun], $recs), D)[0];
chk('上次运动排除墓碑与跳过', ($pr['moveLast'] ?? '') === '5.2', (string)($pr['moveLast'] ?? ''));
chk('目标单位按 tIdx 取（0=距离/公里）', ($pr['moveUnit'] ?? '') === '公里');
chk('目标值格式化不留小数点', ($pr['moveTarget'] ?? 0) === 5);

$spDur = ['id' => 's2', 'key' => 'walk', 'name' => '散步',
    'freqKind' => 'daily', 'times' => ['18:30'], 'tIdx' => 1, 'tVal' => 30];
$pd = lb_schedule_day(moveState([$spDur]), D)[0];
chk('tIdx=1 取时长单位（分钟）', ($pd['moveUnit'] ?? '') === '分钟' && ($pd['moveTarget'] ?? 0) === 30);

echo PHP_EOL . "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" . PHP_EOL;
echo "通过 {$pass} 项，失败 {$fail} 项" . PHP_EOL;
exit($fail > 0 ? 1 : 0);
