# -*- coding: utf-8 -*-
"""戒除习惯的「每日单次 / 每日多次」（v79 起，2026-12-09 按习惯卡 2.0 重写）

数据层一直支持一天多条（失守记录存在 cravings 事件流里，quitSlips = k==='s' 的条数）。
v79 时 UI 用专用按钮区分两者：单次是 .pips .pip 的 toggle，多次是 .quit-add + .quit-undo。
**习惯卡 2.0 之后不再区分**：所有习惯卡统一两个按钮 .hc-btn.no（未完成）/ .hc-btn.yes（完成），
行为差异下沉到 action 里（habit-no 的 isMultiSlip 分支）。所以本脚本改为按双按钮测：

  1. 单次 + 多次都用同一套双按钮（.pips .pip / .quit-add 已从 v2 卡消失）
  2. 单次：点「未完成」= 记失守；再点 = 撤销
  3. 多次：点「未完成」连点 3 次 = 记 3 次（不能被 1 秒去重挡掉，也不能点一次就清零）

  说明：v2 卡不再渲染「今天 N 次」计数行（.habit-count.quit-count 只在旧骨架里），
  所以「记了几次」改为读 mock 的 cravings 数组（服务端事实）+ 卡片副行 .hc-tally 的点数，
  不再读 DOM 里的数字。
  4. 撤销：单次走 toggle（连点两次回到初始），多次只加不减。
  5. 表单里「打卡方式」只对通用戒除显示，戒烟不显示。
"""
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from playwright.sync_api import sync_playwright

PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ %s' % name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


def quit_habit(hid, name, mode=None):
    h = {
        'id': hid, 'name': name, 'icon': '🚫', 'type': 'quit', 'target': 1, 'unit': '次',
        'color': '#c2705f', 'note': '', 'createdAt': '2026-10-01T08:00:00Z',
        'pinned': False, 'med': False, 'quitStart': '2026-10-01',
        'quitPerDay': 0, 'quitPackPrice': 0, 'quitPackSize': 0,
    }
    if mode:
        h['slipMode'] = mode
    return h


def load(pg, habits):
    board['data']['habits'] = habits
    board['data']['cravings'] = []
    board['data']['packs'] = []
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2400)


def card(pg, name):
    """今日页某张习惯卡 v2：双按钮状态、副行、徽标。"""
    return pg.evaluate("""(nm) => {
        const el = [...document.querySelectorAll('.habit-card.hcard-v2')].find(c => {
            const b = c.querySelector('.habit-title b');
            return b && (b.textContent || '').trim() === nm;
        });
        if (!el) return null;
        const no = el.querySelector('.hc-btn.no');
        const yes = el.querySelector('.hc-btn.yes');
        const tally = el.querySelector('.hc-tally');
        const dots = el.querySelectorAll('.hc-dots i');
        return {
            hasNo: !!no, hasYes: !!yes,
            noText: no ? (no.textContent || '').trim() : '',
            yesText: yes ? (yes.textContent || '').trim() : '',
            noOn: no ? no.classList.contains('on') : false,
            yesOn: yes ? yes.classList.contains('on') : false,
            state: ((el.querySelector('.habit-state') || {}).textContent || '').trim(),
            tally: tally ? (tally.textContent || '').replace(/\\s+/g, '') : '',
            dots: dots.length,
            /* 旧 v79 控件，确认确实没了 */
            hasPip: !!el.querySelector('.pips .pip'),
            hasAdd: !!el.querySelector('.quit-add'),
            hasUndo: !!el.querySelector('.quit-undo')
        };
    }""", name)


def slips_of(hid):
    """直接从 mock 的云端数据数失守条数（不依赖 DOM 里的数字）。

    D-a 起删除是墓碑：撤销 = 打 deletedAt 而不是把记录从数组里删掉，
    所以这里只数「活着的」——否则撤销后仍会被算成一条。
    """
    return len([x for x in (board['data'].get('cravings') or [])
                if x.get('h') == hid and x.get('k') == 's' and not x.get('deletedAt')])


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1512, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        # 时钟固定：连点几下都落在同一秒，正好验证 multi 的 1 秒去重被跳过
        pg.clock.install(time=datetime(2026, 11, 10, 10, 0, 0))

        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(600)
        if pg.locator('[data-act="cloud-login"]').count():
            pg.click('[data-act="cloud-login"]')
            pg.wait_for_timeout(400)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2600)

        # 三个：老习惯（无 slipMode）、显式 once、multi
        load(pg, [
            quit_habit('h_q_old', '不熬夜'),
            quit_habit('h_q_once', '不喝奶茶', 'once'),
            quit_habit('h_q_multi', '不喝可乐', 'multi'),
        ])

        print('[1] 习惯卡 2.0：所有戒除卡都是同一套双按钮')
        c = card(pg, '不熬夜')
        chk('卡渲染出来', bool(c), '找不到「不熬夜」卡')
        chk('有「未完成 / 完成」两个按钮', bool(c) and c['hasNo'] and c['hasYes'], str(c))
        chk('v79 的 .pips .pip / .quit-add / .quit-undo 已从 v2 卡消失',
            bool(c) and not c['hasPip'] and not c['hasAdd'] and not c['hasUndo'], str(c))
        chk('未失守时徽标是「今日已完成」（守住即达成）',
            bool(c) and c['state'] == '今日已完成', c['state'] if c else '')
        chk('未失守时「完成」按钮在 on 态', bool(c) and c['yesOn'], str(c))
        chk('未失守时「未完成」按钮不在 on 态', bool(c) and not c['noOn'], str(c))

        print('[2] 单次：点「未完成」记失守，再点撤销')
        pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("不熬夜")) .hc-btn.no')
        pg.wait_for_timeout(700)
        c = card(pg, '不熬夜')
        chk('徽标变成「今日未完成」', bool(c) and c['state'] == '今日未完成', c['state'] if c else '')
        chk('「未完成」按钮进入 on 态', bool(c) and c['noOn'], str(c))
        chk('服务端记了 1 条失守', slips_of('h_q_old') == 1, str(slips_of('h_q_old')))
        chk('副行写「今日失守 1 次」', bool(c) and '失守' in c['tally'], c['tally'] if c else '')

        pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("不熬夜")) .hc-btn.no')
        pg.wait_for_timeout(700)
        c = card(pg, '不熬夜')
        chk('再点一次撤销 → 回到「今日已完成」', bool(c) and c['state'] == '今日已完成',
            c['state'] if c else '')
        chk('服务端失守记录清零', slips_of('h_q_old') == 0, str(slips_of('h_q_old')))

        print('[3] 显式 once 也是同一套双按钮')
        c = card(pg, '不喝奶茶')
        chk('有双按钮', bool(c) and c['hasNo'] and c['hasYes'], str(c))
        chk('没有 v79 专用控件', bool(c) and not c['hasPip'] and not c['hasAdd'], str(c))

        print('[4] multi：连点 3 次记 3 次（不能被 1 秒去重挡掉，也不能一按就清零）')
        c = card(pg, '不喝可乐')
        chk('multi 卡也是双按钮', bool(c) and c['hasNo'] and c['hasYes'], str(c))
        chk('起始 0 条失守', slips_of('h_q_multi') == 0, str(slips_of('h_q_multi')))

        for _ in range(3):
            pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("不喝可乐")) .hc-btn.no')
            pg.wait_for_timeout(600)
        # 轮询到 3 条：并发下第 3 次请求可能晚于固定等待落地（2026-12-09 --jobs 2 实测 cravings=2）。
        # 不能用 wait_for_function（假时钟接管 rAF，必超时）。
        for _ in range(30):                       # 最多 3 秒
            if slips_of('h_q_multi') >= 3:
                break
            pg.wait_for_timeout(100)
        n = slips_of('h_q_multi')
        chk('同一秒内连点 3 次 → 服务端 3 条', n == 3, 'cravings=%d' % n)
        c = card(pg, '不喝可乐')
        chk('徽标是「今日未完成」', bool(c) and c['state'] == '今日未完成', c['state'] if c else '')
        chk('副行写失守 3 次', bool(c) and '失守' in c['tally'] and '3' in c['tally'],
            c['tally'] if c else '')
        chk('副行画出 3 个点', bool(c) and c['dots'] == 3, str(c['dots'] if c else None))

        # 第 4 次仍能继续加（multi 不是 toggle）
        pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("不喝可乐")) .hc-btn.no')
        for _ in range(30):                       # 同上：轮询到 4 条，最多 3 秒
            if slips_of('h_q_multi') >= 4:
                break
            pg.wait_for_timeout(100)
        chk('第 4 次继续累加 → 4 条（multi 不 toggle）', slips_of('h_q_multi') == 4,
            str(slips_of('h_q_multi')))

        print('[5] 单次 vs 多次差异')
        chk('多次模式下点「未完成」不会清零', slips_of('h_q_multi') >= 4, str(slips_of('h_q_multi')))

        print('[6] 表单：打卡方式只给通用戒除')
        pg.evaluate("() => { const b=document.querySelector('[data-nav=\"habits\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        pg.click('[data-act="habit-edit"][data-id="h_q_multi"]')
        pg.wait_for_timeout(600)
        sel = pg.locator('#habit-form select[name="slipMode"]')
        chk('多次习惯的编辑表单有「打卡方式」', sel.count() == 1)
        chk('值回填成 multi', sel.count() == 1 and sel.input_value() == 'multi',
            sel.input_value() if sel.count() else 'n/a')
        chk('它是可见的', sel.count() == 1 and sel.is_visible())
        pg.click('#habit-form [data-act="close-modal"]')
        pg.wait_for_timeout(400)

        # 换成单次再保存，行为应变成 toggle（点一下 = 清零当天失守）
        pg.click('[data-act="habit-edit"][data-id="h_q_multi"]')
        pg.wait_for_timeout(600)
        pg.select_option('#habit-form select[name="slipMode"]', 'once')
        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(900)
        pg.evaluate("() => { const b=document.querySelector('[data-nav=\"today\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        before = slips_of('h_q_multi')
        pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("不喝可乐")) .hc-btn.no')
        pg.wait_for_timeout(800)
        after = slips_of('h_q_multi')
        chk('改成单次后：点一次就清零当天失守（toggle 语义）',
            after == 0 and before > 0, '%d → %d' % (before, after))

        print('[7] 戒烟不受影响（没有「打卡方式」）')
        board['data']['habits'].append({
            'id': 'h_smk', 'name': '戒烟', 'icon': '🚭', 'type': 'smoke', 'target': 0,
            'unit': '根', 'color': '#7a8471', 'note': '', 'createdAt': '2026-10-01T08:00:00Z',
            'pinned': False, 'med': False, 'quitStart': '2026-10-01',
        })
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)
        pg.evaluate("() => { const b=document.querySelector('[data-nav=\"habits\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        pg.click('[data-act="habit-edit"][data-id="h_smk"]')
        pg.wait_for_timeout(600)
        smkSel = pg.locator('#habit-form select[name="slipMode"]')
        chk('戒烟表单里「打卡方式」不可见',
            smkSel.count() == 0 or not smkSel.is_visible(), 'count=%d' % smkSel.count())
        chk('戒烟的「开始日期」仍然可见',
            pg.locator('#habit-form [data-qf-start]').is_visible())
        pg.click('#habit-form [data-act="close-modal"]')
        pg.wait_for_timeout(400)
        pg.evaluate("() => { const b=document.querySelector('[data-nav=\"today\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(900)
        # 戒烟页/今日页都可能有「点一根 / 忍一次」（常驻戒烟卡 + 列表里的戒烟习惯卡），
        # 所以只断言「两种按钮都存在」，不写死等于 1。
        n_smoke = pg.locator('[data-act="crave-smoke"]').count()
        n_resist = pg.locator('[data-act="crave-resist"]').count()
        chk('戒烟卡仍是双按钮（crave-smoke + crave-resist）',
            n_smoke >= 1 and n_resist >= 1, 'smoke=%d resist=%d' % (n_smoke, n_resist))

        chk('无 JS 异常', not errs, str(errs))
        ctx.close()
        br.close()


main()
print('----------------------------')
print('戒除 单次/多次（v2 双按钮）：%d 通过 / %d 失败' % (PASS, FAIL))
if FAILS:
    print('失败项：')
    for f in FAILS:
        print('  -', f)
sys.exit(0 if FAIL == 0 else 1)
