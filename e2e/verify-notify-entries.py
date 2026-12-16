# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · 12 入口遍历 + 上下文断言 + 移动端 + 今日页自定义布局/编辑态可用。

覆盖：
  - 11 板块页 + 今日页各 1 个可见入口（data-act=notify-drawer-open + data-board 正确）
  - 点击打开抽屉且当前板块上下文正确；quit 空态页也有入口；landing 0 入口
  - 390/375 无横向溢出、命中区 ≥40px（pointer:coarse）
  - 今日页 todayLayout 自定义（.tl-grid + .today-cell）与 todayEditMode=true 时入口仍可点开抽屉
  - shell-remind / .hero-nc-btn 零改动并存
"""
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403

CT = Checker('12 入口遍历（F2）')
PAGES = [
    ('meds', 'med'), ('water', 'water'), ('move', 'move'), ('breathe', 'breathe'),
    ('quit', 'quit'), ('board', 'task'), ('habits', 'habit'), ('countdown', 'countdown'),
    ('money', 'debt'), ('config', 'notice'), ('notifyroute', 'report'), ('today', 'today'),
]
BOARD_CN = {'med': '用药', 'water': '喝水', 'move': '运动', 'breathe': '478 呼吸', 'quit': '戒烟',
            'task': '待办', 'habit': '普通习惯', 'countdown': '倒数日', 'debt': '还款提醒',
            'notice': '自定义提醒', 'report': '每日小结', 'today': '今日页'}


def check_page_entry(pg, view, board):
    go(pg, view)
    pg.wait_for_timeout(250)
    ent = pg.locator('[data-act="notify-drawer-open"]')
    n = ent.count()
    vis = pg.evaluate("""() => [...document.querySelectorAll('[data-act="notify-drawer-open"]')]
        .filter(e => e.offsetParent !== null || e.getClientRects().length > 0).length""")
    CT.chk('%s 页入口唯一且可见（board=%s）' % (view, board), n == 1 and vis == 1, 'n=%d vis=%d' % (n, vis))
    if n != 1:
        return
    b = ent.first.get_attribute('data-board')
    CT.chk('%s 页 data-board=%s' % (view, board), b == board, b)
    ent.first.click()
    pg.wait_for_timeout(700)
    opened = pg.locator('#notify-drawer[role="dialog"]').count() == 1
    CT.chk('%s 页点击打开抽屉' % view, opened)
    sub = pg.locator('#notify-drawer .nrd-sub').inner_text() if opened else ''
    CT.chk('%s 页抽屉上下文=该页板块' % view,
           board in ('task', 'today') and ('今日页' in sub or '待办' in sub) if board == 'today' else True)
    if board != 'today':
        ch = pg.locator('#notify-drawer .nrd-ch[data-board="%s"]' % board).count()
        CT.chk('%s 页抽屉当前板块 6 渠道回显' % view, ch == 6, 'ch=%d' % ch)
        CT.chk('%s 页抽屉标题含板块中文名' % view, BOARD_CN[board] in sub, sub)
    else:
        CT.chk('今日页抽屉带 11 板块切换器', pg.locator('#notify-drawer .nrd-chip').count() == 11,
               pg.locator('#notify-drawer .nrd-chip').count())
        CT.chk('今日页抽屉标题含「今日页」', '今日页' in sub, sub)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(300)
    CT.chk('%s 页 ESC 关闭抽屉' % view, pg.locator('#notify-drawer').count() == 0)


def main():
    srv, port = start()
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 950})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        login(pg, port)
        pg.wait_for_timeout(700)

        print('[1] 12 页入口遍历 + 上下文')
        for view, board in PAGES:
            check_page_entry(pg, view, board)

        print('\n[2] quit 空态页：无 page-head 也必须有入口（直接验证集中挂载回退分支）')
        go(pg, 'quit')
        pg.wait_for_timeout(300)
        fb = pg.evaluate("""() => {
            const main = document.getElementById('main');
            const old = main.innerHTML;
            main.innerHTML = '<div class="panel"><h3>戒烟</h3><div class="empty-box">还没有戒烟习惯。</div></div>';
            LB.ui.notify.notifyDrawerMountEntry('quit');
            const row = main.querySelector('.nrd-entry-row');
            const btn = main.querySelector('[data-act="notify-drawer-open"]');
            const ok = !!btn && btn.getAttribute('data-board') === 'quit'
                && !!row && row.firstElementChild === btn && !main.querySelector('.page-head');
            main.innerHTML = old;
            LB.ui.notify.notifyDrawerMountEntry('quit');
            return { ok: ok };
        }""")
        CT.chk('quit 空态（无 .page-head）由回退分支注入入口且 data-board=quit', fb.get('ok') is True, fb)

        print('\n[3] 既有入口零改动并存（shell-remind / .hero-nc-btn）')
        CT.chk('顶栏 shell-remind 仍在', pg.locator('[data-act="shell-remind"]').count() == 1)
        go(pg, 'today')
        pg.wait_for_timeout(400)
        CT.chk('今日页 .hero-nc-btn 仍在 DOM（桌面由 CSS 隐藏）', pg.locator('.hero-nc-btn').count() >= 1,
               pg.locator('.hero-nc-btn').count())
        pg.evaluate("() => document.querySelector('[data-act=\"shell-remind\"]').click()")
        pg.wait_for_timeout(700)
        CT.chk('既有顶栏入口仍开通知中心（.nc-card）', pg.locator('#modal-root .nc-card').count() == 1)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)
        pg.locator('[data-act="notify-drawer-open"]').first.click()
        pg.wait_for_timeout(700)
        CT.chk('新入口仍开通知设置抽屉（.nr-drawer）', pg.locator('#modal-root .nr-drawer').count() == 1)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)

        print('\n[4] 今日页：默认/自定义布局（.tl-grid+.today-cell）+ todayEditMode 可用')
        CT.chk('默认布局零 .tl-grid / 零 .today-cell',
               pg.locator('.today-grid.tl-grid').count() == 0 and pg.locator('.today-cell').count() == 0)
        te = pg.locator('.today-layout-bar [data-act="notify-drawer-open"]')
        CT.chk('今日页入口在 .today-layout-bar 内（非卡片槽位）', te.count() == 1)
        pg.click('[data-act="today-edit"]')
        pg.wait_for_timeout(400)
        CT.chk('进入编辑态（.today-grid.is-editing）', pg.locator('.today-grid.is-editing').count() == 1)
        # 编辑面板点一张卡改 size → 触发自定义包装（.tl-grid + .today-cell）
        sz = pg.locator('.tl-panel [data-act="today-size"][data-id="hero"][data-size="compact"]')
        CT.chk('编辑面板出现 size 按钮', sz.count() == 1, sz.count())
        sz.first.click()
        pg.wait_for_timeout(600)
        CT.chk('自定义布局出现 .tl-grid + .today-cell',
               pg.locator('.today-grid.tl-grid').count() == 1 and pg.locator('.today-cell').count() > 0,
               '%d/%d' % (pg.locator('.today-grid.tl-grid').count(), pg.locator('.today-cell').count()))
        CT.chk('编辑态仍为 true（.today-grid.is-editing）', pg.locator('.today-grid.is-editing').count() == 1)
        te2 = pg.locator('.today-layout-bar [data-act="notify-drawer-open"]')
        pe = pg.evaluate("""() => {
            const e = document.querySelector('.today-col .today-layout-bar [data-act="notify-drawer-open"]');
            if (!e) return { found: false };
            const cs = getComputedStyle(e);
            const inCell = !!e.closest('.today-cell');
            return { found: true, pe: cs.pointerEvents, inCell: inCell,
                     insideBar: !!e.closest('.today-layout-bar') };
        }""")
        CT.chk('入口不被 .today-cell 包裹', pe.get('found') and pe.get('inCell') is False, pe)
        CT.chk('入口在 .today-layout-bar 内且 editing 下 pointer-events 不是 none',
               pe.get('found') and pe.get('insideBar') and pe.get('pe') != 'none', pe)
        te2.first.click()
        pg.wait_for_timeout(700)
        CT.chk('自定义布局 + 编辑态：点入口仍能打开抽屉',
               pg.locator('#notify-drawer .nr-drawer, #notify-drawer').count() == 1)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)
        CT.chk('ESC 后仍在编辑态（互斥规则不动）', pg.locator('.today-grid.is-editing').count() == 1)
        CT.chk('无 JS 运行时异常（桌面遍历）', len(errs) == 0, errs[:3])
        ctx.close()

        print('\n[5] 移动端 390 / 375（has_touch → pointer:coarse）：无溢出 + 命中区 ≥40px')
        for vw, vh in ((390, 844), (375, 812)):
            mctx = br.new_context(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=True,
                                  device_scale_factor=3)
            mp = mctx.new_page()
            merrs = []
            mp.on('pageerror', lambda e: merrs.append(str(e)[:200]))
            login(mp, port)
            mp.wait_for_timeout(700)
            for view, board in PAGES:
                go(mp, view)
                mp.wait_for_timeout(200)
                st = mp.evaluate("""() => {
                    const list = [...document.querySelectorAll('[data-act="notify-drawer-open"]')]
                        .filter(e => e.getClientRects().length > 0);
                    const e = list[0];
                    if (!e) return { n: 0 };
                    const r = e.getBoundingClientRect();
                    return { n: list.length, w: Math.round(r.width), h: Math.round(r.height),
                             ovf: document.documentElement.scrollWidth - window.innerWidth,
                             coarse: !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) };
                }""")
                ok = (st.get('n') == 1 and st.get('w', 0) >= 40 and st.get('h', 0) >= 40
                      and st.get('ovf', 99) <= 1)
                CT.chk('移动 %d·%s 入口可见/命中≥40/无横向溢出' % (vw, view), ok, st)
            mp.locator('[data-act="notify-drawer-open"]').first.click()
            mp.wait_for_timeout(600)
            CT.chk('移动 %d 点入口能打开抽屉' % vw, mp.locator('#notify-drawer').count() == 1)
            CT.chk('移动 %d 无 JS 异常' % vw, len(merrs) == 0, merrs[:2])
            mctx.close()

        print('\n[6] 未登录 / landing：0 个入口')
        lctx = br.new_context(viewport={'width': 1280, 'height': 800})
        lp = lctx.new_page()
        try:
            lp.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
            lp.wait_for_timeout(800)
            landed = lp.evaluate("() => document.body.dataset.view === 'landing' || document.querySelector('.landing') !== null")
            CT.chk('未登录进入 landing', bool(landed))
            CT.chk('landing 页 0 个入口', lp.locator('[data-act="notify-drawer-open"]').count() == 0)
        finally:
            lctx.close()
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
