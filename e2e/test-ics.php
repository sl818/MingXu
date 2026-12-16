<?php
/* 服务端日历订阅的单元验证：不连数据库，只测「把 state 转成 iCalendar」这段。
 * 运行：php e2e/test-ics.php
 */
declare(strict_types=1);

define('LIFEBOARD_API', true);
require __DIR__ . '/../api/ics.php';

$pass = 0;
$fails = [];

function chk(string $name, bool $ok, string $detail = ''): void
{
    global $pass, $fails;
    if ($ok) {
        $pass++;
        echo "  \u{2713} {$name}\n";
    } else {
        $fails[] = $name . ($detail !== '' ? ' << ' . $detail : '');
        echo "  \u{2717} {$name}" . ($detail !== '' ? "  << {$detail}" : '') . "\n";
    }
}

$tz = new DateTimeZone('Asia/Shanghai');
$now = new DateTimeImmutable('2026-10-25 10:00:00', $tz);

$state = [
    'meds' => [
        ['id' => 'm1', 'name' => '阿莫西林', 'status' => 'active', 'courseType' => 'long', 'times' => ['08:00', '20:00'],
         'startDate' => '2026-10-01', 'endDate' => '', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
        ['id' => 'm2', 'name' => '维生素D', 'status' => 'active', 'courseType' => 'long', 'times' => ['12:00'],
         'startDate' => '2026-10-01', 'endDate' => '', 'doseAmount' => 2, 'doseUnit' => '粒', 'note' => '随餐'],
        ['id' => 'm3', 'name' => '头孢克肟', 'status' => 'active', 'courseType' => 'short', 'times' => ['09:00'],
         'startDate' => '2026-10-20', 'endDate' => '2026-10-30', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
        // 疗程已经结束，不该进日历
        ['id' => 'm4', 'name' => '过期疗程', 'status' => 'active', 'courseType' => 'short', 'times' => ['09:00'],
         'startDate' => '2026-10-01', 'endDate' => '2026-10-10', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
        // 已经停药
        ['id' => 'm5', 'name' => '已停药', 'status' => 'stopped', 'courseType' => 'long', 'times' => ['08:00'],
         'startDate' => '2026-10-01', 'endDate' => '', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
        ['id' => 'm6', 'name' => '没有时间', 'status' => 'active', 'courseType' => 'long', 'times' => [],
         'startDate' => '2026-10-01', 'endDate' => '', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
        // 备用药（按需服用）：没有固定时刻，不该进日历
        ['id' => 'm7', 'name' => '布洛芬', 'status' => 'active', 'courseType' => 'prn', 'times' => ['08:00'],
         'startDate' => '2026-10-01', 'endDate' => '', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => '疼的时候吃'],
        // 长期药却填了结束日：不该因此停（只有 short 才看 endDate）
        ['id' => 'm8', 'name' => '长期药带结束日', 'status' => 'active', 'courseType' => 'long', 'times' => ['21:00'],
         'startDate' => '2026-10-01', 'endDate' => '2026-10-10', 'doseAmount' => 1, 'doseUnit' => '片', 'note' => ''],
    ],
    'tasks' => [
        ['id' => 't1', 'title' => '每月复盘', 'status' => 'todo', 'due' => '2026-10-25',
         'repeat' => 'monthly', 'notifyTime' => '07:30', 'repeatDay' => 25],
        ['id' => 't2', 'title' => '本月报', 'status' => 'todo', 'due' => '2026-10-25',
         'repeat' => 'monthly', 'notifyTime' => '18:00', 'repeatDay' => 20],
        ['id' => 't3', 'title' => '交房租', 'status' => 'todo', 'due' => '2026-10-25',
         'repeat' => 'monthly', 'notifyTime' => '10:30', 'repeatDay' => 1],
        ['id' => 't4', 'title' => '三天后体检', 'status' => 'todo', 'due' => '2026-10-28', 'note' => '空腹'],
        // 填了时间块的：日历按开始时间画、按时长定长度（不是通知时间）
        ['id' => 't8', 'title' => '项目评审会', 'status' => 'todo', 'due' => '2026-10-28',
         'notifyTime' => '09:00', 'startTime' => '14:30', 'duration' => 90],
        // 今天 9 点已过，单次任务不再进日历
        ['id' => 't5', 'title' => '今天已过点', 'status' => 'todo', 'due' => '2026-10-25'],
        ['id' => 't6', 'title' => '已完成', 'status' => 'done', 'due' => '2026-10-28'],
        ['id' => 't7', 'title' => '逾期任务', 'status' => 'todo', 'due' => '2026-10-20'],
        // 已取消：日历必须和推送同口径排除，否则「日历还有、手机不响」
        ['id' => 't9', 'title' => '已取消任务', 'status' => 'cancelled', 'due' => '2026-10-28'],
    ],
    'habits' => [
        ['id' => 'h1', 'name' => '478呼吸法', 'icon' => '🌬️', 'suggestTime' => '15:00', 'note' => ''],
        ['id' => 'h2', 'name' => '看书', 'icon' => '📖', 'note' => ''],
        ['id' => 'h3', 'name' => '已归档', 'icon' => 'x', 'suggestTime' => '09:00',
         'archivedAt' => '2026-10-01T00:00:00Z'],
        ['id' => 'h4', 'name' => '戒烟', 'icon' => '🚭', 'type' => 'quit', 'suggestTime' => '09:00'],
    ],
];

$built = lb_ics_build($state, $now);
$text = $built['text'];
$lines = array_values(array_filter(explode("\r\n", $text)));

/* ---------------- 1. 外壳 ---------------- */
echo "\n[1] 外壳\n";
chk('以 BEGIN:VCALENDAR 开头', strpos($text, 'BEGIN:VCALENDAR') === 0);
chk('以 END:VCALENDAR 结尾', str_ends_with(rtrim($text), 'END:VCALENDAR'));
chk('声明了版本', strpos($text, 'VERSION:2.0') !== false);
chk('带 VTIMEZONE', substr_count($text, 'BEGIN:VTIMEZONE') === 1);
chk('时区偏移 +0800', strpos($text, 'TZOFFSETTO:+0800') !== false);
chk('日历名已转义写入', strpos($text, 'X-WR-CALNAME:') !== false);
chk('第一行就是 BEGIN:VCALENDAR（前面没有 BOM 或空行）', strpos($text, 'BEGIN:VCALENDAR') === 0);
chk('全程 CRLF，没有裸 LF', preg_match("/(?<!\r)\n/", $text) === 0);
/* 下面两条是小米日历不认订阅的直接原因，别再改回去 */
chk('不带 METHOD（订阅源不需要，带上会被当成会议邀请）',
    strpos($text, 'METHOD:') === false);
chk('声明了刷新间隔（客户端据此决定多久来拉一次）',
    strpos($text, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H') !== false
    && strpos($text, 'X-PUBLISHED-TTL:PT6H') !== false);

/* ---------------- 2. 事件数量 ---------------- */
echo "\n[2] 事件筛选\n";
$vevents = substr_count($text, 'BEGIN:VEVENT');
chk('总事件数 11', $built['count'] === 11 && $vevents === 11, 'count=' . $built['count'] . ' vevent=' . $vevents);
chk('在吃的药仍是 5 条（新增的时间块用例是待办，不影响药）',
    substr_count($text, 'UID:med-') === 5, (string)substr_count($text, 'UID:med-'));
chk('疗程结束后不进日历', strpos($text, '过期疗程') === false);
chk('停药的不进日历', strpos($text, '已停药') === false);
chk('没有时间的药不进日历', strpos($text, '没有时间') === false);
/* 下面两条以前是错的：备用药被当成每日服药导出、长期药被 endDate 提前截断 */
chk('备用药（按需服用）不进日历', strpos($text, '布洛芬') === false);
chk('长期药填了结束日也不该停', strpos($text, '长期药带结束日') !== false);
chk('待办：5 条（月重复 ×3 + 未来单次 + 时间块）',
    substr_count($text, 'UID:task-') === 5, (string)substr_count($text, 'UID:task-'));
chk('已完成的不进日历', strpos($text, '已完成') === false);
chk('已取消的不进日历（与推送同口径，别只排除 done）', strpos($text, '已取消任务') === false);
chk('逾期的单次任务不进日历', strpos($text, '逾期任务') === false);

/* F2 · C3：月度重复 DTSTART 对齐 repeatDay（t1 due 25/rd25 07:30 今天已过 → 11-25；
   t2 due 25/rd20 → 11-20；t3 due 25/rd1 → 11-01），且单次逾期仍不进日历 */
$vev = static function (string $text, string $uid): string {
    $pos = strpos($text, 'UID:' . $uid);
    if ($pos === false) {
        return '';
    }
    $s = strrpos(substr($text, 0, $pos), 'BEGIN:VEVENT');
    $e = strpos($text, 'END:VEVENT', $pos);
    return ($s !== false && $e !== false) ? substr($text, $s, $e - $s) : '';
};
$b1 = $vev($text, 'task-t1');
$b2 = $vev($text, 'task-t2');
$b3 = $vev($text, 'task-t3');
chk('月度首轮 t1（repeatDay=25，今日时刻已过）DTSTART=20261125T073000',
    strpos($b1, 'DTSTART;TZID=Asia/Shanghai:20261125T073000') !== false, substr($b1, 0, 160));
chk('月度首轮 t2（repeatDay=20 ≠ due 日）DTSTART 对齐 20261120T180000',
    strpos($b2, 'DTSTART;TZID=Asia/Shanghai:20261120T180000') !== false, substr($b2, 0, 160));
chk('月度首轮 t3（repeatDay=1）DTSTART 对齐 20261101T103000',
    strpos($b3, 'DTSTART;TZID=Asia/Shanghai:20261101T103000') !== false, substr($b3, 0, 160));
chk('年度/月度谓词：taskHitsDay / overdue（PHP 镜像）',
    lb_task_hits_day(['id' => 'x', 'status' => 'todo', 'due' => '2026-09-28', 'repeat' => 'monthly', 'repeatDay' => 29], '2026-10-29') === true
    && lb_task_hits_day(['id' => 'x', 'status' => 'todo', 'due' => '2026-09-28', 'repeat' => 'monthly', 'repeatDay' => 28], '2026-10-29') === false);
chk('F2 逾期谓词：单次 due+1 才成立、重复/取消不成立',
    lb_task_is_overdue(['status' => 'todo', 'due' => '2026-10-24'], '2026-10-25') === true
    && lb_task_overdue_notify_day(['status' => 'todo', 'due' => '2026-10-24'], '2026-10-25') === true
    && lb_task_overdue_notify_day(['status' => 'todo', 'due' => '2026-10-24'], '2026-10-26') === false
    && lb_task_is_overdue(['status' => 'cancelled', 'due' => '2026-10-24'], '2026-10-25') === false
    && lb_task_is_overdue(['status' => 'todo', 'due' => '2026-10-20', 'repeat' => 'monthly', 'repeatDay' => 24], '2026-10-25') === false);
chk('F2 首个命中日：单次未来 due / 过去空；月度对齐 repeatDay',
    lb_task_first_hit_on_or_after(['status' => 'todo', 'due' => '2026-10-28'], '2026-10-25') === '2026-10-28'
    && lb_task_first_hit_on_or_after(['status' => 'todo', 'due' => '2026-10-20'], '2026-10-25') === ''
    && lb_task_first_hit_on_or_after(['status' => 'todo', 'due' => '2026-10-25', 'repeat' => 'monthly', 'repeatDay' => 20], '2026-10-25') === '2026-11-20');
/* 时间块：日历按「开始时间」画，不是通知时间；长度按 duration，不是固定 15 分钟 */
$ev8 = '';
if (preg_match('/BEGIN:VEVENT.*?项目评审会.*?END:VEVENT/s', $text, $mm8)) {
    $ev8 = $mm8[0];
}
chk('有开始时间的任务进了日历', $ev8 !== '');
chk('DTSTART 用开始时间 14:30 而不是通知时间 09:00',
    strpos($ev8, 'T143000') !== false, $ev8 === '' ? '(没有这条事件)' : substr($ev8, 0, 200));
chk('DTEND 按 90 分钟算（16:00）', strpos($ev8, 'T160000') !== false,
    $ev8 === '' ? '' : substr($ev8, 0, 200));
chk('今天已过点的单次任务不进日历', strpos($text, '今天已过点') === false);
chk('习惯：只导出有建议时间的 1 条',
    substr_count($text, 'UID:habit-') === 1, (string)substr_count($text, 'UID:habit-'));
chk('归档习惯不进日历', strpos($text, '已归档') === false);
chk('戒除型习惯不进日历', strpos($text, '戒烟') === false);

/* ---------------- 3. 时间正确性 ---------------- */
echo "\n[3] 时间\n";
chk('DTSTART 一律带 TZID',
    substr_count($text, 'DTSTART;TZID=Asia/Shanghai:') === 11,
    (string)substr_count($text, 'DTSTART;TZID=Asia/Shanghai:'));
chk('没有把时刻写成 UTC（否则 BYDAY 会偏一天）',
    !preg_match('/DTSTART[^:]*:\d{8}T\d{6}Z/', $text));
chk('晚上 8 点那条仍是 20:00', strpos($text, 'T200000') !== false);
chk('早于 8 点的任务保持 07:30', strpos($text, 'T073000') !== false);
chk('上午 9 点的药推到明天（今天已过）', strpos($text, '20261026T090000') !== false);
chk('DTEND 都比 DTSTART 晚', (function () use ($lines) {
    $starts = [];
    $ends = [];
    foreach ($lines as $l) {
        if (strpos($l, 'DTSTART;') === 0) {
            $starts[] = substr($l, strrpos($l, ':') + 1);
        } elseif (strpos($l, 'DTEND;') === 0) {
            $ends[] = substr($l, strrpos($l, ':') + 1);
        }
    }
    if (count($starts) !== count($ends)) {
        return false;
    }
    foreach ($starts as $i => $s) {
        if ($ends[$i] <= $s) {
            return false;
        }
    }
    return true;
})());

/* ---------------- 4. 重复规则 ---------------- */
echo "\n[4] 重复规则\n";
chk('每日重复', strpos($text, 'RRULE:FREQ=DAILY') !== false);
chk('每月重复带 BYMONTHDAY=25（t1 每月 25 号）',
    strpos($text, 'RRULE:FREQ=MONTHLY;BYMONTHDAY=25') !== false);
chk('每月重复带 BYMONTHDAY=1', strpos($text, 'RRULE:FREQ=MONTHLY;BYMONTHDAY=1') !== false);
chk('有停药日的疗程写了 UNTIL', strpos($text, ';UNTIL=') !== false);
chk('UNTIL 是 UTC（以 Z 结尾）', (bool)preg_match('/UNTIL=\d{8}T\d{6}Z/', $text));

/* ---------------- 5. 提醒 ---------------- */
echo "\n[5] 提醒\n";
chk('每个事件都带 VALARM', substr_count($text, 'BEGIN:VALARM') === 11,
    (string)substr_count($text, 'BEGIN:VALARM'));
chk('提醒零延迟触发', substr_count($text, 'TRIGGER:-PT0M') === 11);

/* ---------------- 6. 格式合规 ---------------- */
echo "\n[6] 格式\n";
$maxBytes = 0;
$badLine = '';
foreach ($lines as $l) {
    $b = strlen($l);
    if ($b > $maxBytes) {
        $maxBytes = $b;
        $badLine = $l;
    }
}
chk('每行不超过 75 字节（RFC 5545 折行）', $maxBytes <= 75, 'max=' . $maxBytes);
/* 不依赖 mbstring：preg_match 的 /u 修饰符内部就会校验 UTF-8，
   遇到非法字节序列直接返回 false */
chk('折行后是合法 UTF-8（中文没被切坏）', preg_match('//u', $text) === 1);
chk('中文药名完整保留', strpos($text, '阿莫西林') !== false);
chk('备注进了 DESCRIPTION', strpos($text, '空腹') !== false);
chk('UID 唯一', (function () use ($lines) {
    $uids = [];
    foreach ($lines as $l) {
        if (strpos($l, 'UID:') === 0) {
            $uids[] = substr($l, 4);
        }
    }
    return count($uids) === count(array_unique($uids));
})());

/* ---------------- 7. 异常输入 ---------------- */
echo "\n[7] 异常输入\n";
$empty = lb_ics_build([], $now);
chk('空数据不报错且返回空日历', $empty['count'] === 0
    && strpos($empty['text'], 'BEGIN:VCALENDAR') === 0);
chk('空日历也有 VTIMEZONE', strpos($empty['text'], 'BEGIN:VTIMEZONE') !== false);
$weird = lb_ics_build([
    'meds' => [null, 'x', ['id' => 'a', 'status' => 'active', 'times' => ['99:99', 'garbage']]],
    'tasks' => [['id' => 'b', 'status' => 'todo', 'due' => '不是日期'], 42],
    'habits' => [['id' => 'c', 'suggestTime' => '25:00']],
], $now);
chk('字段缺失/类型不对时不崩', $weird['count'] === 0, 'count=' . $weird['count']);

/* ---------------- 8. 折行不切坏多字节 ---------------- */
echo "\n[8] 折行\n";
$long = str_repeat('很长的中文备注', 12);
$one = lb_ics_build([
    'tasks' => [['id' => 'z', 'title' => '长备注', 'status' => 'todo',
                 'due' => '2026-10-28', 'note' => $long]],
], $now);
$okUtf8 = preg_match('//u', $one['text']) === 1;
chk('长中文备注折行后仍是合法 UTF-8', $okUtf8);
$plain = strip_tags($one['text']);
chk('折行后拼回原文（去掉续行空格和转义）', (function () use ($plain, $long) {
    $joined = str_replace(["\r\n ", "\\n"], ['', ''], $plain);
    return strpos($joined, $long) !== false || strpos(str_replace('\\,', ',', $joined), $long) !== false;
})());

/* ------------------------------------------------------------------ */
echo "[9] 还款日进订阅" . PHP_EOL;

$debtState = static function (array $over = [], array $nt = []): array {
    return ['money' => [
        'notify' => array_merge(['on' => true, 'time' => '09:00', 'before' => [3, 1, 0]], $nt),
        'debts' => [array_merge([
            'id' => 'd1', 'name' => '信用卡A', 'type' => 'card', 'balance' => 38000,
            'start' => 45000, 'apr' => 18, 'min' => 1900, 'due' => 5, 'note' => '',
        ], $over)],
    ]];
};

$built = lb_ics_build($debtState(), $now);
chk('开关开着才有还款日', strpos($built['text'], '还款') !== false, (string)$built['count']);
chk('UID 带 debt- 前缀', strpos($built['text'], 'UID:debt-d1@') !== false);
chk('RRULE 是每月 5 号', strpos($built['text'], 'FREQ=MONTHLY;BYMONTHDAY=5') !== false);
chk('描述里有剩余和最低', strpos($built['text'], '38000') !== false
    && strpos($built['text'], '1900') !== false);

$off = lb_ics_build($debtState([], ['on' => false]), $now);
chk('开关关着不进订阅', strpos($off['text'], 'UID:debt-d1@') === false, (string)$off['count']);

$none = lb_ics_build(['money' => ['debts' => [['id' => 'd1', 'name' => 'X', 'balance' => 100, 'due' => 5]]]], $now);
chk('没有 notify 字段时不进订阅', strpos($none['text'], 'UID:debt-d1@') === false);

$paid = lb_ics_build($debtState(['balance' => 0]), $now);
chk('已还清的不进订阅', strpos($paid['text'], 'UID:debt-d1@') === false);

/* v110：还款日 0 / 空 = 没有具体还款日（亲友借款那种），不进订阅 */
$nod0 = lb_ics_build($debtState(['due' => 0]), $now);
chk('还款日填 0 不进订阅', strpos($nod0['text'], 'UID:debt-d1@') === false, (string)$nod0['count']);
$nodn = lb_ics_build($debtState(['due' => null]), $now);
chk('还款日为空不进订阅', strpos($nodn['text'], 'UID:debt-d1@') === false);

$nine = lb_ics_build($debtState([], ['time' => '21:30']), $now);
chk('用提醒时刻 21:30', strpos($nine['text'], 'T213000') !== false,
    substr($nine['text'], (int)strpos($nine['text'], 'DTSTART'), 60));
chk('从下一个还款日开始（11-05）',
    strpos($nine['text'], 'DTSTART;TZID=Asia/Shanghai:20261105T213000') !== false,
    substr($nine['text'], (int)strpos($nine['text'], 'DTSTART'), 60));

/* 10 月有 31 号、今天才 25 号 → 下次就是**本月**的 10-31，不能推到下个月。
   这条曾经是错的：从「今天」起算的话，10-25 已经过点，一步就跳到 11-30，
   把本月还剩的那次还款整个吞掉。 */
$m31 = lb_ics_build($debtState(['due' => 31], ['time' => '09:00']), $now);
chk('本月还款日还没到就排在本月（10-31）',
    strpos($m31['text'], 'DTSTART;TZID=Asia/Shanghai:20261031T090000') !== false,
    substr($m31['text'], (int)strpos($m31['text'], 'DTSTART'), 60));

/* 换到 11 月：11 月只有 30 天，31 号要落到月末 */
$nov = new DateTimeImmutable('2026-11-25 10:00:00', $tz);
$m31b = lb_ics_build($debtState(['due' => 31], ['time' => '09:00']), $nov);
chk('31 号在 11 月落到 30 号',
    strpos($m31b['text'], 'DTSTART;TZID=Asia/Shanghai:20261130T090000') !== false,
    substr($m31b['text'], (int)strpos($m31b['text'], 'DTSTART'), 60));

/* v194：478 呼吸 —— 每天固定时间推送，做几组就有几个时间点。
   口径必须和前端 buildICS 一致：UID 形如 habit-h_breathe-1 / -2 / -3。 */
$breathState = static function (array $times, array $extra = []): array {
    return ['modules' => ['breathe' => array_merge([
        'on' => true, 'name' => '478呼吸法', 'icon' => '🌬️', 'note' => '4-7-8 呼吸',
        'notify' => true, 'groups' => 3, 'cycles' => 4, 'notifyTimes' => $times,
        'suggestTime' => '15:00',
    ], $extra)]];
};
$bt = lb_ics_build($breathState(['07:00', '13:00', '21:00']), $now);
$btx = $bt['text'];
chk('478：三个时间点进订阅',
    substr_count($btx, 'UID:habit-h_breathe-') === 3, (string)substr_count($btx, 'UID:habit-h_breathe-'));
chk('478：UID 带序号',
    strpos($btx, 'UID:habit-h_breathe-1@') !== false && strpos($btx, 'UID:habit-h_breathe-3@') !== false);
chk('478：时刻 07:00 / 13:00 / 21:00 都在',
    strpos($btx, 'T070000') !== false && strpos($btx, 'T130000') !== false && strpos($btx, 'T210000') !== false);
chk('478：标题写明第几组',
    strpos($btx, '第 1 组') !== false && strpos($btx, '第 3 组') !== false);
chk('478：每天重复', substr_count($btx, 'RRULE:FREQ=DAILY') >= 3,
    (string)substr_count($btx, 'RRULE:FREQ=DAILY'));
$btOff = lb_ics_build($breathState(['07:00'], ['notify' => false]), $now);
chk('478：关掉提醒不进订阅', strpos($btOff['text'], 'UID:habit-h_breathe') === false);
/* 老数据没有 notifyTimes → 按「每天几组」算默认时间点（与前端 / schedule.php 同口径） */
$btOld = lb_ics_build($breathState([], ['notifyTimes' => null]), $now);
chk('478：没有时间点时按组数兜底出 3 个默认点',
    substr_count($btOld['text'], 'UID:habit-h_breathe-') === 3, (string)substr_count($btOld['text'], 'UID:habit-h_breathe-'));
chk('478：兜底时间点是 07:00 / 14:00 / 21:00（不是 35:00 这种非法值）',
    strpos($btOld['text'], 'T070000') !== false && strpos($btOld['text'], 'T140000') !== false
    && strpos($btOld['text'], 'T210000') !== false && strpos($btOld['text'], 'T350000') === false,
    (string)substr_count($btOld['text'], 'UID:habit-h_breathe-'));
$btOne = lb_ics_build($breathState([], ['notifyTimes' => null, 'groups' => 1]), $now);
chk('478：1 组时兜底 15:00',
    substr_count($btOne['text'], 'UID:habit-h_breathe-') === 1 && strpos($btOne['text'], 'T150000') !== false,
    (string)substr_count($btOne['text'], 'UID:habit-h_breathe-'));

/* v200：上限 5 + 同一时刻只出一条 + 脏数据超量按组数截断 */
$btDup = lb_ics_build($breathState(['07:00', '07:00', '13:00']), $now);
chk('478：重复时刻只出一条',
    substr_count($btDup['text'], 'UID:habit-h_breathe-') === 2,
    (string)substr_count($btDup['text'], 'UID:habit-h_breathe-'));
$btOver = lb_ics_build($breathState(['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00'], ['groups' => 7]), $now);
chk('478：脏数据 7 个时间点也只按上限出 5 条',
    substr_count($btOver['text'], 'UID:habit-h_breathe-') === 5,
    (string)substr_count($btOver['text'], 'UID:habit-h_breathe-'));
$btCap = lb_ics_build($breathState([], ['notifyTimes' => null, 'groups' => 9]), $now);
chk('478：组数 9 被夹到上限 5（兜底出 5 条）',
    substr_count($btCap['text'], 'UID:habit-h_breathe-') === 5,
    (string)substr_count($btCap['text'], 'UID:habit-h_breathe-'));

/* v288：每周 N 次进订阅日历，按「每日推送时间」（默认 20:00）每天一条。
   ICS 无法表达「本周达成即停」，达成后日历仍有条目——陛下 2026-12-03 拍板：无所谓。 */
$wkHabit = static function (array $np = []): array {
    return ['habits' => [[
        'id' => 'hw9', 'name' => '健身', 'icon' => '🏃', 'type' => 'build', 'target' => 1,
        'notify' => true,
        'sched' => ['kind' => 'weekly', 'perWeek' => 3],
        'notifyPlan' => array_merge(['channels' => ['wecom']], $np),
    ]]];
};
$wkIcs = lb_ics_build($wkHabit(), $now);
chk('每周 N 次：默认 20:00 进订阅',
    strpos($wkIcs['text'], 'DTSTART;TZID=Asia/Shanghai:20261025T200000') !== false,
    (string)substr($wkIcs['text'], (int)strpos($wkIcs['text'], 'DTSTART'), 60));
chk('每周 N 次：UID 带习惯 id 与时刻',
    strpos($wkIcs['text'], 'UID:habit-hw9-20:00') !== false);
chk('每周 N 次：每天重复',
    strpos($wkIcs['text'], 'FREQ=DAILY') !== false);
$wkIcs2 = lb_ics_build($wkHabit(['weeklyTime' => '21:15']), $now);
chk('每周 N 次：用自定义推送时间',
    strpos($wkIcs2['text'], 'DTSTART;TZID=Asia/Shanghai:20261025T211500') !== false,
    (string)substr($wkIcs2['text'], (int)strpos($wkIcs2['text'], 'DTSTART'), 60));

/* v289：周几型「跟随基准日」——某天没落键就用展示序第一天的时间；
   且 UID 带星期后缀，跟随之后各天时间相同也不会撞。 */
$wdIcs = lb_ics_build(['habits' => [[
    'id' => 'hwf1', 'name' => '跟随', 'icon' => '📌', 'type' => 'build', 'target' => 1, 'notify' => true,
    'sched' => ['kind' => 'weekdays', 'days' => [1, 4]],
    'notifyPlan' => ['channels' => ['wecom'], 'wd' => ['1' => ['09:15']]],
]]], $now);
chk('周几型：缺键的天用基准日时间进订阅',
    strpos($wdIcs['text'], 'DTSTART;TZID=Asia/Shanghai:20261029T091500') !== false,
    (string)substr($wdIcs['text'], (int)strpos($wdIcs['text'], 'DTSTART'), 60));
chk('周几型：两天各一条 VEVENT', substr_count($wdIcs['text'], 'UID:habit-hwf1-') === 2,
    (string)substr_count($wdIcs['text'], 'UID:habit-hwf1-'));
chk('周几型：UID 带星期后缀（时间相同也不撞）',
    strpos($wdIcs['text'], 'UID:habit-hwf1-1-09:15@') !== false
    && strpos($wdIcs['text'], 'UID:habit-hwf1-4-09:15@') !== false);

/* v313：倒数日 —— 只出目标日当天，每年重复用 RRULE，提前档位不进订阅 */
$cdState = static function (array $list, array $mod = []): array {
    return ['countdowns' => $list, 'modules' => array_merge(['countdown' => ['on' => true]], $mod)];
};
$cd = static function (array $over = []): array {
    return array_merge([
        'id' => 'c1', 'title' => '考研初试', 'date' => '2026-11-20', 'note' => '',
        'time' => '10:15', 'remindDays' => [3, 1, 0], 'on' => true, 'repeat' => '', 'cat' => 'exam',
    ], $over);
};

$cdBuilt = lb_ics_build($cdState([$cd()]), $now);
chk('倒数日进订阅', strpos($cdBuilt['text'], 'UID:cd-c1@') !== false, (string)$cdBuilt['count']);
chk('倒数日标题带 📅', strpos($cdBuilt['text'], 'SUMMARY:📅 考研初试') !== false);
chk('一次性用设定时刻', strpos($cdBuilt['text'], 'DTSTART;TZID=Asia/Shanghai:20261120T101500') !== false);
chk('一次性不写 RRULE', strpos($cdBuilt['text'], 'RRULE:FREQ=YEARLY') === false);
chk('提前档位不多出事件（remindDays 只影响推送）',
    substr_count($cdBuilt['text'], 'UID:cd-c1@') === 1, (string)substr_count($cdBuilt['text'], 'UID:cd-c1@'));

$cdPast = lb_ics_build($cdState([$cd(['date' => '2026-10-01'])]), $now);
chk('过期的一次性不进订阅', strpos($cdPast['text'], 'UID:cd-c1@') === false);

$cdYear = lb_ics_build($cdState([$cd(['date' => '2026-12-25', 'time' => '08:30', 'repeat' => 'yearly'])]), $now);
chk('每年重复写 RRULE:FREQ=YEARLY', strpos($cdYear['text'], 'RRULE:FREQ=YEARLY') !== false);
chk('每年重复起点取下一次', strpos($cdYear['text'], 'DTSTART;TZID=Asia/Shanghai:20261225T083000') !== false);

/* 2/29：2026 是平年，下一次落在 2027-02-28 */
$cdLeap = lb_ics_build($cdState([$cd(['date' => '2024-02-29', 'time' => '09:00', 'repeat' => 'yearly'])]), $now);
chk('2/29 平年落 2/28', strpos($cdLeap['text'], 'DTSTART;TZID=Asia/Shanghai:20270228T090000') !== false);

$cdOff = lb_ics_build($cdState([$cd()], ['countdown' => ['on' => false]]), $now);
chk('模块关掉不进订阅', strpos($cdOff['text'], 'UID:cd-c1@') === false);

$cdOnOff = lb_ics_build($cdState([$cd(['on' => false])]), $now);
chk('单条暂停不进订阅', strpos($cdOnOff['text'], 'UID:cd-c1@') === false);

/* 通知开关只管通知：关掉后日历订阅照样有（陛下 2026-12-07 口径） */
$cdNoNotify = lb_ics_build($cdState([$cd(['notify' => false])]), $now);
chk('关掉通知不影响订阅', strpos($cdNoNotify['text'], 'UID:cd-c1@') !== false);

$cdNoTime = lb_ics_build($cdState([$cd(['time' => '9:00'])]), $now);
chk('时刻非法时回落 09:00', strpos($cdNoTime['text'], '20261120T090000') !== false);

echo "\n" . str_repeat('=', 46) . "\n";
echo 'PASS ' . $pass . ' / ' . ($pass + count($fails)) . "\n";

if ($fails) {
    foreach ($fails as $f) {
        echo '  FAIL: ' . $f . "\n";
    }
    exit(1);
}
echo "服务端日历生成全部通过\n";
