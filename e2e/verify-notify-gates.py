# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · C2 五道门（JS 侧）与 PHP 同 fixture 对照 + notifyPing 驱动。

用法（解释器完整路径）：python e2e/verify-notify-gates.py
"""
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403  (also re-exports sync_playwright via _boot)

CT = Checker('通知五道门（C2）')
FX = json.load(open(os.path.join(ROOT, 'e2e', 'fixtures', 'notify-gates-cases.json'), encoding='utf-8'))

STUB = """
window.__notes = [];
window.__errs = [];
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
  } catch (e) { window.__errs.push(String(e)); }
})();
"""


def main():
    data = copy.deepcopy(B.make_board('2026-10-25')['data'])
    # 只留待办（due=2026-10-24 → 10-25 正好 due+1 逾期首日）让 remindItems 只产 task-late
    data['meds'] = []
    data['habits'] = []
    data['checks'] = {}
    data['modules'] = {'water': {'on': False}, 'breathe': {'on': False}, 'quit': {'on': False}}
    data['modulePrefs'] = {'meds': {'on': True}}
    data['tasks'] = [{
        'id': 'g1', 'title': '逾期首日测试', 'note': '', 'tag': '工作', 'priority': '中',
        'status': 'todo', 'due': '2026-10-24', 'repeat': 'none', 'createdAt': '2026-10-01T08:00:00Z'
    }]
    srv, port = start(board_data=data)
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 950})
        ctx.add_init_script(STUB)
        ctx.grant_permissions(['notifications'], origin='http://127.0.0.1:%d' % port)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        login(pg, port)
        pg.wait_for_timeout(900)

        print('[1] 纯函数：免打扰边界（JS notifyInQuietNow 与 PHP 同 fixture）')
        jsq = pg.evaluate("""cases => cases.map(c => LB.ui.notify.notifyInQuietNow(
            {on: c.on, start: c.start, end: c.end}, c.now))""", FX['quiet_cases'])
        for c, got in zip(FX['quiet_cases'], jsq):
            CT.chk('quiet %s %s-%s on=%s -> %s' % (c['now'], c['start'], c['end'], c['on'], c['expect']),
                   got == c['expect'], got)

        print('\n[2] 纯函数：notifyEffectiveFor 与 PHP effective_row 同 fixture')
        for c in FX['cases']:
            route = {'global': True, 'quiet': {'on': False, 'start': '23:00', 'end': '07:00'}, 'boards': c['boards']}
            res = pg.evaluate("""a => LB.ui.notify.notifyEffectiveFor(a.item, {route: a.route, nowHm: '12:00'})""",
                              {'item': c['item'], 'route': route})
            CT.chk(c['name'], res.get('ok') == c['expect_ok'] and (res.get('ok') or res.get('reason') == c['expect_reason']),
                   json.dumps(res, ensure_ascii=False))

        print('\n[3] 纯函数：全局总闸 / 免打扰 / 模块开关')
        base_route = {'global': True, 'quiet': {'on': False, 'start': '23:00', 'end': '07:00'},
                      'boards': copy.deepcopy(BOARDS_DEFAULT)}
        g_off = pg.evaluate("""r => LB.ui.notify.notifyEffectiveFor({board: 'task'}, {route: r, nowHm: '12:00'})""",
                            {**base_route, 'global': False})
        CT.chk('global=false → 全静默（reason=global）', g_off.get('ok') is False and g_off.get('reason') == 'global', g_off)
        q_hit = pg.evaluate("""r => LB.ui.notify.notifyEffectiveFor({board: 'task'}, {route: r, nowHm: '23:30'})""",
                            {**base_route, 'quiet': {'on': True, 'start': '23:00', 'end': '07:00'}})
        CT.chk('免打扰命中(23:30) → reason=quiet', q_hit.get('ok') is False and q_hit.get('reason') == 'quiet', q_hit)
        q_end = pg.evaluate("""r => LB.ui.notify.notifyEffectiveFor({board: 'task'}, {route: r, nowHm: '07:00'})""",
                            {**base_route, 'quiet': {'on': True, 'start': '23:00', 'end': '07:00'}})
        CT.chk('免打扰结束边界(07:00) → 不拦', q_end.get('ok') is True, q_end)
        mod_off = pg.evaluate("""r => {
            const m = LB.state.modules || {};
            const old = m.move;
            LB.state.modules = Object.assign({}, m, {move: {on: false}});
            const res = LB.ui.notify.notifyEffectiveFor({board: 'move'}, {route: r, nowHm: '12:00'});
            m.move = old;
            return res;
        }""", base_route)
        CT.chk('模块板块关闭（move on=false）→ reason=board', mod_off.get('ok') is False and mod_off.get('reason') == 'board', mod_off)
        no_ch = pg.evaluate("""r => LB.ui.notify.notifyEffectiveFor({board: 'task', channels: []}, {route: r, nowHm: '12:00'})""",
                            base_route)
        CT.chk('item.channels=[] → 全关 reason=channel', no_ch.get('ok') is False and no_ch.get('reason') == 'channel', no_ch)

        print('\n[4] notifyPing 驱动（stub showNotification）')
        pg.evaluate("() => localStorage.setItem('lifeboard.notify.on', '1')")
        # 首次 ping：task browser=true，全开 → 弹 1 条
        res = pg.evaluate("""async () => {
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(false);
            return window.__notes;
        }""")
        CT.chk('全开：notifyPing 弹出 1 条', len(res) == 1, json.dumps(res, ensure_ascii=False))
        if res:
            n = res[0]
            CT.chk('标题/正文走浏览器模板（it.board=task，非 key 前缀猜）',
                   '明序' in n.get('title', '') and '逾期' in n.get('body', ''), n)
            CT.chk('点击跳转 data.view 正确（today）', (n.get('data') or {}).get('view') == 'today', n)
            CT.chk('tag 与条目 key 一致', n.get('tag') == 'task-late', n.get('tag'))
        # 去重：同一天再 ping → 0 条
        res2 = pg.evaluate("""async () => { window.__notes = []; await LB.ui.notify.notifyPing(false); return window.__notes; }""")
        CT.chk('已发送去重：同日再 ping 0 条', len(res2) == 0, res2)

        # 关闭 task 板块 browser 渠道 → 非 force 0 条；force 只跳渠道门仍 1 条
        toggled = pg.evaluate("""async () => {
            await LB.ui.notify.nrdBoardCh({disabled: false, dataset: {board: 'task', ch: 'browser'}});
            return true;
        }""")
        CT.chk('抽屉保存路径可关闭 task.browser', toggled is True)
        res3 = pg.evaluate("""async () => {
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(false);
            return window.__notes;
        }""")
        CT.chk('板块渠道 browser=false：非 force 0 条', len(res3) == 0, res3)
        res4 = pg.evaluate("""async () => {
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(true);
            return window.__notes;
        }""")
        CT.chk('force 只跳渠道门与去重：仍弹 1 条', len(res4) == 1, res4)

        # 全局总闸关 → force 也 0 条（仍受①②③④约束）
        off_res = pg.evaluate("""async () => {
            await LB.ui.notify.nrdGlobalToggle();
            localStorage.removeItem('lifeboard.notify.sent');
            window.__notes = [];
            await LB.ui.notify.notifyPing(true);
            return { notes: window.__notes };
        }""")
        CT.chk('全局总闸关：force 也 0 条（仍受总闸约束）', len(off_res['notes']) == 0, off_res)
        CT.chk('无 JS 运行时异常', len(errs) == 0, errs[:3])
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
