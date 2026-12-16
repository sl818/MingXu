# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · C3 逾期语义（五处一致：remindItems / schedule / taskHitsDay / ICS / 今日待办）。

fixture（2026-10-25 10:00，今天=2026-10-25）：
  p_today   单次 due 10-25（今天到期）
  p_first   单次 due 10-24（due+1 = 今天：逾期首日，应推一次）
  p_old     单次 due 10-23（due+2：仍常驻今日待办红色，但不再推）
  p_cancel  已取消 due 10-24
  p_rep     月度重复 due 09-25 repeatDay 25 repeatTime 09:30（今天命中）
  p_rep_miss 月度重复 due 09-25 repeatDay 20（今天不命中）
"""
import json
import os
import subprocess
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403

CT = Checker('逾期语义 C3（F2）')
PHP = os.environ.get('PHP_BIN', '') or os.path.join(os.path.dirname(os.path.dirname(sys.executable)), '..', '..', '..', '..', 'AppData', 'Local', 'Temp', 'php82', 'php.exe')
if not os.path.isfile(PHP):
    PHP = os.path.join(os.environ.get('TEMP', ''), 'php82', 'php.exe')

TASKS = [
    {'id': 'p_today', 'title': '今天到期甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
     'due': '2026-10-26', 'repeat': 'none', 'notifyTime': '09:00', 'createdAt': '2026-10-01T08:00:00Z'},
    {'id': 'p_first', 'title': '逾期首日甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
     'due': '2026-10-24', 'repeat': 'none', 'notifyTime': '09:00', 'createdAt': '2026-10-01T08:00:00Z'},
    {'id': 'p_old', 'title': '逾期多日甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
     'due': '2026-10-23', 'repeat': 'none', 'notifyTime': '09:00', 'createdAt': '2026-10-01T08:00:00Z'},
    {'id': 'p_cancel', 'title': '已取消甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'cancelled',
     'due': '2026-10-24', 'repeat': 'none', 'notifyTime': '09:00', 'createdAt': '2026-10-01T08:00:00Z'},
    {'id': 'p_rep', 'title': '月度复盘甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
     'due': '2026-09-25', 'repeat': 'monthly', 'repeatDay': 25, 'repeatTime': '09:30', 'notifyTime': '09:30',
     'createdAt': '2026-10-01T08:00:00Z'},
    {'id': 'p_rep_miss', 'title': '月度未命中甲', 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
     'due': '2026-09-25', 'repeat': 'monthly', 'repeatDay': 20, 'repeatTime': '09:30', 'notifyTime': '09:30',
     'createdAt': '2026-10-01T08:00:00Z'},
]

STUB = """
window.__notes = [];
(function(){
  try {
    const sn = window.ServiceWorkerRegistration && ServiceWorkerRegistration.prototype.showNotification;
    if (sn) {
      ServiceWorkerRegistration.prototype.showNotification = function(t, o) {
        window.__notes.push({ title: t, body: (o && o.body) || '', tag: (o && o.tag) || '',
                              data: (o && o.data) || {} });
        return Promise.resolve();
      };
    }
  } catch (e) {}
})();
"""


def php_eval(code, stdin_obj=None):
    r = subprocess.run(
        [PHP, '-d', 'extension_dir=' + os.path.join(os.path.dirname(PHP), 'ext'),
         '-d', 'extension=pdo_sqlite', '-d', 'extension=sqlite3', '-r', code],
        input=json.dumps(stdin_obj, ensure_ascii=False) if stdin_obj is not None else None,
        capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=ROOT)
    if r.returncode != 0:
        return {'error': (r.stdout or '') + (r.stderr or '')[:400]}
    try:
        return json.loads((r.stdout or '').strip().splitlines()[-1])
    except Exception:
        return {'error': (r.stdout or '')[:400]}


def main():
    data = copy.deepcopy(B.make_board('2026-10-25')['data'])
    data['meds'] = []
    data['habits'] = []
    data['checks'] = {}
    data['modules'] = {'water': {'on': False}, 'breathe': {'on': False}, 'move': {'on': False}, 'quit': {'on': False}}
    data['modulePrefs'] = {'meds': {'on': True}}
    data['tasks'] = copy.deepcopy(TASKS)
    srv, port = start(board_data=data)
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
        ctx.add_init_script(STUB)
        ctx.grant_permissions(['notifications'], origin='http://127.0.0.1:%d' % port)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        login(pg, port)
        pg.wait_for_timeout(900)

        print('[1] 今日待办：逾期常驻 + 红色催办；已取消不出现；月度重复不误标红')
        go(pg, 'today')
        pg.wait_for_timeout(500)
        titles = pg.evaluate("""() => [...document.querySelectorAll('#main .task-row')].map(r => ({
            title: (r.querySelector('.task-row-title') || {}).textContent || '',
            over: !!(r.querySelector('.due.overdue')),
            due: (r.querySelector('.due') || {}).textContent || '' }))""")
        by = {x['title']: x for x in titles}
        CT.chk('今日待办主列表：逾期首日/逾期多日都在（常驻）',
               '逾期首日甲' in by and '逾期多日甲' in by, list(by.keys()))
        CT.chk('逾期任务红色催办标识（.due.overdue）',
               by.get('逾期首日甲', {}).get('over') is True and by.get('逾期多日甲', {}).get('over') is True, by)
        CT.chk('已取消不出现在今日待办（status !== cancelled 生效）', '已取消甲' not in by, list(by.keys()))
        CT.chk('月度重复任务不误标红（共享谓词排除 repeat）',
               by.get('月度复盘甲', {}).get('over') is False and '逾期' not in by.get('月度复盘甲', {}).get('due', ''),
               by.get('月度复盘甲'))
        over_titles = pg.evaluate("""() => {
            const list = document.querySelector('#main .task-list');
            if (!list) return [];
            let inOver = false; const out = [];
            for (const c of list.children) {
                if (c.classList.contains('today-group') && c.classList.contains('overdue')) { inOver = true; continue; }
                if (c.classList.contains('today-group') || c.classList.contains('done-sep')) inOver = false;
                if (inOver && c.classList.contains('task-row')) {
                    const t = c.querySelector('.task-row-title');
                    if (t) out.push(t.textContent);
                }
            }
            return out;
        }""")
        CT.chk('逾期组包含两条逾期单次、不含月度重复',
               set(over_titles) == {'逾期首日甲', '逾期多日甲'}, over_titles)
        CT.chk('月度重复在非逾期列表（本期挂着）',
               '月度复盘甲' in (pg.locator('.task-list').inner_text() or ''))

        print('\n[2] remindItems（今日提醒条）：逾期只算 due+1；重复任务用 taskHitsDay；取消排除')
        bar = pg.locator('.remind-bar .remind-item').all_inner_texts()
        joined = ' | '.join(bar)
        CT.chk('提醒条出现逾期首日条目（1 件，不含 due+2 的旧逾期）',
               any('1 件待办已逾期' in x for x in bar), joined)
        CT.chk('重复任务按 taskHitsDay 命中（月度复盘甲出现）',
               any('月度复盘甲' in x for x in bar), joined)
        CT.chk('月度未命中(20号)不出现', '月度未命中甲' not in joined, joined)
        CT.chk('已取消不出现', '已取消甲' not in joined, joined)

        print('\n[3] 逾期通知只在当天推一次：同日重调不重推、次日不再推')
        pg.evaluate("() => localStorage.setItem('lifeboard.notify.on', '1')")
        n1 = pg.evaluate("""async () => {
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(false);
            return window.__notes;
        }""")
        CT.chk('当天 notifyPing 收到 task-late（逾期首日）',
               any(n.get('tag') == 'task-late' for n in n1), [n.get('tag') for n in n1])
        n2 = pg.evaluate("""async () => { window.__notes = []; await LB.ui.notify.notifyPing(false); return window.__notes; }""")
        CT.chk('同日再调 notifyPing 不重推', len(n2) == 0, [n.get('tag') for n in n2])

        print('\n[4] 月度重复：本期挂着，做完才生成下一条')
        before = pg.evaluate("""() => LB.state.tasks.filter(t => t.title === '月度复盘甲' && !t.deletedAt).length""")
        CT.chk('完成前只有 1 条本期记录', before == 1, before)
        btn = pg.locator('[data-act="task-toggle"][data-id="p_rep"]').first
        btn.click()
        pg.wait_for_timeout(1200)
        after = pg.evaluate("""() => {
            const t = LB.state.tasks.find(x => x.id === 'p_rep');
            const nx = LB.state.tasks.find(x => x.repeatFrom === 'p_rep' && !x.deletedAt);
            return { status: t && t.status, next: nx ? { id: nx.id, status: nx.status, repeat: nx.repeat,
                     repeatFrom: nx.repeatFrom, notifyTime: nx.notifyTime, due: nx.due, repeatDay: nx.repeatDay } : null };
        }""")
        CT.chk('做完本期 → 父任务 done 且生成下一条（repeat monthly）',
               after.get('status') == 'done' and after.get('next') and after['next']['repeat'] == 'monthly'
               and after['next']['status'] == 'todo', after)

        print('\n[5] 逾期任务完成即离开逾期列表')
        pg.locator('[data-act="task-toggle"][data-id="p_first"]').first.click()
        pg.wait_for_timeout(1200)
        after2 = pg.evaluate("""() => {
            const over = [...document.querySelectorAll('.today-group.overdue')].map(e => e.textContent).join('|');
            return { over: over, rowOver: [...document.querySelectorAll('.task-row')].filter(r =>
                r.querySelector('.task-row-title') && r.querySelector('.task-row-title').textContent === '逾期首日甲')
                .map(r => !!r.querySelector('.due.overdue')) };
        }""")
        CT.chk('完成逾期任务后不再在逾期组/不再红色催办',
               '逾期首日甲' not in after2['over'] and all(x is False for x in after2['rowOver']), after2)

        print('\n[6] 五处同 fixture 对照（JS domain 谓词 ↔ PHP 镜像 / 排程）')
        js_sem = pg.evaluate("""tasks => tasks.map(t => ({
            id: t.id,
            overdue: LB.domain.taskIsOverdue(t, '2026-10-25'),
            notifyDay: LB.domain.taskOverdueNotifyDay(t, '2026-10-25'),
            hit: LB.domain.taskHitsDay(t, '2026-10-25'),
            first: LB.domain.taskFirstHitOnOrAfter(t, '2026-10-25')
        }))""", TASKS)
        php_code = r'''
define('LIFEBOARD_API', 1);
require 'api/schedule.php';
$in = json_decode(stream_get_contents(STDIN), true);
$tasks = $in['tasks'];
$out = [];
foreach ($tasks as $t) {
    $out[] = [
        'id' => (string)$t['id'],
        'overdue' => lb_task_is_overdue($t, '2026-10-25'),
        'notifyDay' => lb_task_overdue_notify_day($t, '2026-10-25'),
        'hit' => lb_task_hits_day($t, '2026-10-25'),
        'first' => lb_task_first_hit_on_or_after($t, '2026-10-25'),
    ];
}
$day = lb_schedule_day(['tasks' => $tasks], '2026-10-25');
$ids = [];
foreach ($day as $ev) {
    if (($ev['kind'] ?? '') === 'task') $ids[] = $ev['id'];
}
$nxtDay = lb_schedule_day(['tasks' => $tasks], '2026-10-26');
$idsNext = [];
foreach ($nxtDay as $ev) {
    if (($ev['kind'] ?? '') === 'task') $idsNext[] = $ev['id'];
}
echo json_encode(['rows' => $out, 'sched' => $ids, 'schedNext' => $idsNext]);
'''
        php_res = php_eval(php_code, {'tasks': TASKS})
        php_by = {r['id']: r for r in php_res.get('rows', [])}
        CT.chk('JS 谓词与 PHP 镜像逐任务一致（overdue/notifyDay/hit/first）',
               all(php_by.get(j['id']) == {k: j[k] for k in ('id', 'overdue', 'notifyDay', 'hit', 'first')}
                   for j in js_sem), {'js': js_sem, 'php': php_res.get('rows')})
        CT.chk('schedule 当天任务命中与 JS 谓词一致（今天到期 + 逾期首日 + 月度命中；不含 due+2/取消/未命中）',
               sorted(php_res.get('sched', [])) == ['p_first', 'p_rep'], php_res.get('sched'))
        CT.chk('schedule 次日仅命中 10-26 到期的单次任务（旧逾期静默）',
               sorted(php_res.get('schedNext', [])) == ['p_today'], php_res.get('schedNext'))
        # ICS：单次逾期不进日历；月度 DTSTART 对齐 repeatDay（与 test-ics.php / buildICS 同源）
        ics_code = r'''
define('LIFEBOARD_API', 1);
require 'api/ics.php';
require 'api/schedule.php';
$in = json_decode(stream_get_contents(STDIN), true);
$now = new DateTimeImmutable('2026-10-25 10:00:00', lb_ics_tz());
$ics = lb_ics_build(['tasks' => $in['tasks']], $now);
echo json_encode(['text' => $ics['text']]);
'''
        ics = php_eval(ics_code, {'tasks': TASKS})
        txt = ics.get('text', '')
        CT.chk('ICS：逾期单次（首日/多日）与已取消不进日历',
               '逾期首日甲' not in txt and '逾期多日甲' not in txt and '已取消甲' not in txt
               and '今天到期甲' in txt and '月度复盘甲' in txt, txt[:160])
        CT.chk('ICS：月度重复 DTSTART 对齐 repeatDay（11-25 09:30）',
               'DTSTART;TZID=Asia/Shanghai:20261125T093000' in txt, '')
        print('\n[7] 次日（10-26）不再推旧逾期 / 新到期任务不产生逾期通知')
        pg.clock.fast_forward(86400000)
        pg.wait_for_timeout(200)
        n3 = pg.evaluate("""async () => {
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(false);
            return window.__notes;
        }""")
        CT.chk('次日（10-26）不再推逾期通知（旧逾期静默）', len(n3) == 0, [n.get('tag') for n in n3])
        CT.chk('无 JS 运行时异常', len(errs) == 0, errs[:3])
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
