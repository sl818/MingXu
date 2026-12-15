# -*- coding: utf-8 -*-
"""今日页卡片布局编辑（阶段 4 批 E2）。

真实点击路径（不靠 __lbTodayLayout 钩子写入）验证：
  [1] 默认态：空 todayLayout → 零 wrapper / 零 .tl-grid，默认顺序不变
  [2] 编辑态入口/面板：按 kind:'card' 过滤（不含 rule/backfill）、首尾/跨区 disabled、
      编辑中卡内业务按钮 pointer-events:none；进入编辑态不写 state/不 bump/不 save
  [3] 隐藏 = 真不渲染（DOM 不存在）+ 写 state/At/save + reload 持久化 + 面板可找回
  [4] 排序：同 region ↑↓、边界 disabled、不跨区、deco rule 槽位保持
  [5] size/span：包装模式、两档版式计算样式差异（默认≠compact≠wide）、
      四档 data-layout 下 .tl-grid 覆盖 theme-v2 生效、移动端无横向溢出
  [6] 恢复默认：四键清空 + bump + save + 保持编辑态
  [7] 退出编辑态：卡内按钮恢复可点；与 cardSortMode 互斥；切走 today 自动退出
  [8] pointer:coarse 命中区 ≥40px（独立触屏 context）
运行（必须完整路径）：
  C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python e2e/verify-today-edit.py
"""
import os
import sys

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403
from playwright.sync_api import sync_playwright  # noqa: E402

PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ ' + name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


def login(pg):
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)
    if not pg.locator('.today-grid').count():
        pg.evaluate("() => { const b=document.querySelector('[data-nav=\"today\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(500)


def snap(pg):
    return pg.evaluate("""() => ({
        lay: JSON.parse(JSON.stringify(window.LB.state.todayLayout)),
        at: window.LB.state.todayLayoutAt
    })""")


def main_order(pg):
    return pg.evaluate("""() => {
        const defs = [
          ['hero', '.today-col .hero'], ['habits', '.today-col .vital-grid'],
          ['tasks', '.today-col .task-list'], ['quick-add', '.today-col #quick-form'],
          ['weather', '.today-col .weather-card'], ['rule', '.today-col .today-rule'],
          ['week-mood', '.today-col .today-lower']
        ];
        const els = [];
        defs.forEach(([id, sel]) => {
          const all = document.querySelectorAll(sel);
          all.forEach(el => els.push({id: id, el: el}));
        });
        els.sort((a, b) => {
          if (a.el === b.el) return 0;
          return (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1;
        });
        return els.map(x => x.id);
    }""")


def cell_style(pg, id):
    return pg.evaluate("""id => {
        const el = document.querySelector('.today-cell[data-tl-card="' + id + '"]');
        if (!el) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {padTop: cs.paddingTop, padLeft: cs.paddingLeft, bw: cs.borderTopWidth,
                bc: cs.borderTopColor, w: Math.round(r.width * 100) / 100,
                cls: el.className, cols: cs.gridColumn, display: getComputedStyle(el.closest('.today-grid')).display,
                gtc: getComputedStyle(el.closest('.today-grid')).gridTemplateColumns};
    }""", id)


def click_row(pg, cid, act, extra=''):
    sel = '[data-tl-row="%s"] [data-act="%s"]%s' % (cid, act, extra)
    pg.locator(sel).first.click()
    pg.wait_for_timeout(260)


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1512, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(700)
    login(pg)
    pg.wait_for_timeout(1000)

    print('[1] 默认态（不进入编辑）')
    s0 = snap(pg)
    chk('默认 todayLayout 四键为空',
        s0['lay'] == {'hidden': [], 'order': [], 'size': {}, 'span': {}}, str(s0['lay']))
    chk('默认无 .tl-grid / 无 .today-cell 包装',
        pg.locator('.today-grid.tl-grid').count() == 0 and pg.locator('.today-cell').count() == 0)
    chk('默认显示「编辑布局」入口',
        pg.locator('.today-layout-bar [data-act="today-edit"]').count() == 1 and
        '编辑布局' in (pg.locator('.today-layout-bar').inner_text() or ''))
    chk('默认无编辑面板', pg.locator('.tl-panel').count() == 0)
    chk('默认主区顺序不变（含 weather 在 quick-add 与 rule 之间）',
        main_order(pg) == ['hero', 'habits', 'tasks', 'quick-add', 'weather', 'rule', 'week-mood'],
        str(main_order(pg)))

    print('[2] 进入编辑态：面板 / 禁用 / 不写不 bump 不 save')
    base = snap(pg)
    saves0 = stats['saves'][0]
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('面板出现且 role=region / 中文 aria-label',
        pg.locator('.tl-panel').count() == 1 and
        pg.locator('.tl-panel').get_attribute('role') == 'region' and
        pg.locator('.tl-panel').get_attribute('aria-label') == '编辑今日页卡片')
    rows = [pg.locator('.tl-row').nth(i).get_attribute('data-tl-row')
            for i in range(pg.locator('.tl-row').count())]
    chk('面板列出全部 kind=card 卡（7 张，含 weather 与 rail-remind）',
        rows == ['hero', 'habits', 'tasks', 'quick-add', 'weather', 'week-mood', 'rail-remind'], str(rows))
    chk('面板含 weather 且标出中文卡名「天气」',
        '天气' in (pg.locator('[data-tl-row="weather"]').inner_text() or ''))
    chk('面板不含 deco rule / 不进注册表的 backfill-bar',
        'rule' not in rows and pg.locator('[data-tl-row="rule"]').count() == 0 and
        '补记' not in (pg.locator('.tl-panel').inner_text() or ''))
    chk('面板每行都有 ↑↓/隐藏/版式/列宽按钮',
        pg.locator('.tl-row [data-act="today-move"]').count() == 14 and
        pg.locator('.tl-row [data-act="today-hide"]').count() == 7 and
        pg.locator('.tl-row [data-act="today-size"]').count() == 21 and
        pg.locator('.tl-row [data-act="today-span"]').count() == 28)
    chk('主区第一张 ↑ 禁用、最后一张 ↓ 禁用',
        pg.locator('[data-tl-row="hero"] [data-dir="-1"]').is_disabled() and
        pg.locator('[data-tl-row="week-mood"] [data-dir="1"]').is_disabled())
    chk('rail 单卡 ↑↓ 都禁用',
        pg.locator('[data-tl-row="rail-remind"] [data-dir="-1"]').is_disabled() and
        pg.locator('[data-tl-row="rail-remind"] [data-dir="1"]').is_disabled())
    chk('rail 单卡列宽按钮禁用',
        pg.locator('[data-tl-row="rail-remind"] [data-act="today-span"]:disabled').count() == 4)
    pe = pg.evaluate("() => { const b=document.querySelector('#quick-form button[type=\"submit\"]'); return b ? getComputedStyle(b).pointerEvents : 'missing'; }")
    chk('编辑态卡内业务按钮 pointer-events:none', pe == 'none', pe)
    chk('进入编辑态不改 todayLayout / At / 不触发 save',
        snap(pg) == base and stats['saves'][0] == saves0, str(snap(pg)) + ' saves=' + str(stats['saves'][0]))

    print('[3] 隐藏 tasks = 真不渲染 + 写 state/At/save + reload 持久化 + 可找回')
    click_row(pg, 'tasks', 'today-hide')
    s1 = snap(pg)
    chk('state.hidden 写入 tasks', s1['lay']['hidden'] == ['tasks'], str(s1['lay']))
    chk('todayLayoutAt 递增', s1['at'] > base['at'], '%s -> %s' % (base['at'], s1['at']))
    chk('隐藏后 DOM 真没有 tasks 卡（.task-list=0）', pg.locator('.today-col .task-list').count() == 0)
    mo_h = main_order(pg)
    chk('隐藏 tasks 后 rule 仍输出且槽位随过滤序列压缩（index 4）',
        mo_h == ['hero', 'habits', 'quick-add', 'weather', 'rule', 'week-mood'], str(mo_h))
    chk('面板里已隐藏卡仍保留一行（标已隐藏 + 显示按钮）',
        pg.locator('[data-tl-row="tasks"]').count() == 1 and
        'is-hidden' in (pg.locator('[data-tl-row="tasks"]').get_attribute('class') or '') and
        pg.locator('[data-tl-row="tasks"] [data-act="today-show"]').count() == 1)
    pg.wait_for_timeout(1100)
    chk('隐藏触发了 save()', stats['saves'][0] > saves0, '%s -> %s' % (saves0, stats['saves'][0]))
    chk('服务端快照存了 hidden', 'tasks' in (board['data'].get('todayLayout') or {}).get('hidden', []),
        str(board['data'].get('todayLayout')))
    # rule 不受 hidden 影响：等本轮 save 落盘后再改内存脏值，即使 hidden 含 rule，deco 仍渲染、不消失
    pg.evaluate("() => { window.LB.state.todayLayout.hidden = ['tasks', 'rule']; }")
    pg.click('.today-layout-bar [data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('hidden 含 rule 时 rule 仍渲染（deco 不参与隐藏）',
        pg.locator('.today-col .today-rule').count() == 1 and
        pg.locator('.today-col .hero').count() == 1 and
        pg.locator('.today-col .task-list').count() == 0)
    pg.evaluate("() => { window.LB.state.todayLayout.hidden = ['tasks']; }")
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2500)
    chk('reload 后 hidden 仍生效（真不渲染）', pg.locator('.today-col .task-list').count() == 0)
    sr = snap(pg)
    chk('reload 后 state.todayLayout 仍是 hidden=[tasks]', sr['lay']['hidden'] == ['tasks'], str(sr['lay']))
    chk('reload 后编辑态自动退出', pg.locator('.tl-panel').count() == 0)

    print('[4] 排序：同区 / 边界 / deco 槽位 / 已隐藏卡找回')
    saves1 = stats['saves'][0]
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('已隐藏 tasks 仍可在面板找回', pg.locator('[data-tl-row="tasks"] [data-act="today-show"]').count() == 1)
    click_row(pg, 'tasks', 'today-show')
    s2 = snap(pg)
    chk('恢复显示：hidden 清空、DOM 恢复 tasks', s2['lay']['hidden'] == [] and
        pg.locator('.today-col .task-list').count() == 1, str(s2['lay']))
    chk('恢复显示也 bump At', s2['at'] > s1['at'], '%s -> %s' % (s1['at'], s2['at']))
    pg.wait_for_timeout(1100)
    chk('恢复显示触发 save()', stats['saves'][0] > saves1)
    at_before = snap(pg)['at']
    click_row(pg, 'tasks', 'today-move', '[data-dir="-1"]')
    s3 = snap(pg)
    chk('tasks 上移写入完整 order（main + rail）',
        s3['lay']['order'] == ['hero', 'tasks', 'habits', 'quick-add', 'weather', 'week-mood', 'rail-remind'],
        str(s3['lay']['order']))
    chk('排序后 DOM 顺序为 hero,tasks,habits,quick-add,weather,rule,week-mood',
        main_order(pg) == ['hero', 'tasks', 'habits', 'quick-add', 'weather', 'rule', 'week-mood'],
        str(main_order(pg)))
    chk('排序 bump At', s3['at'] > at_before)
    # 把 week-mood 连续上移到主区第 1；rule 必须仍留在注册表槽位（第 6 槽，index 5），不被甩到首尾
    for _ in range(5):
        click_row(pg, 'week-mood', 'today-move', '[data-dir="-1"]')
    s4 = snap(pg)
    chk('week-mood 移到主区第 1',
        s4['lay']['order'][:6] == ['week-mood', 'hero', 'tasks', 'habits', 'quick-add', 'weather'],
        str(s4['lay']['order']))
    mo = main_order(pg)
    chk('自定义排序后 rule 仍在原槽位（主区第 6 槽，index 5，随 weather 插入前移一位）',
        mo.index('rule') == 5, str(mo))
    chk('rule 没有被排到首/尾（首 week-mood，rule 之后仍有 weather）',
        mo[0] == 'week-mood' and mo[-1] != 'rule' and len(mo) == 7, str(mo))
    chk('排序后首张 ↑ 禁用 / 主区末张 ↓ 禁用',
        pg.locator('[data-tl-row="week-mood"] [data-dir="-1"]').is_disabled() and
        pg.locator('[data-tl-row="weather"] [data-dir="1"]').is_disabled())
    chk('rail 不参与跨区排序（order 末尾 rail-remind 位置不变）',
        s4['lay']['order'][-1] == 'rail-remind', str(s4['lay']['order']))
    pg.wait_for_timeout(1100)

    print('[5] size / span：包装模式 / 两档差异 / 四档布局生效 / 无溢出')
    orig_layout = pg.evaluate("() => document.documentElement.getAttribute('data-layout') || 'top'")
    click_row(pg, 'hero', 'today-span', '[data-span="2"]')
    s5 = snap(pg)
    chk('span 写入 hero=2（数字）', s5['lay']['span'] == {'hero': 2}, str(s5['lay']['span']))
    chk('进入自定义包装模式：.today-grid.tl-grid + .today-cell',
        pg.locator('.today-grid.tl-grid').count() == 1 and pg.locator('.today-cell').count() == 7)
    chk('hero 卡片挂 tl-span-2', 'tl-span-2' in (cell_style(pg, 'hero') or {}).get('cls', ''))
    st0 = cell_style(pg, 'hero')
    stx = cell_style(pg, 'tasks')
    chk('span 生效（grid 显示、桌面 4 轨、hero 占 2 轨宽度 < 整行 tasks）',
        st0 and stx and st0['display'] == 'grid' and len(st0['gtc'].split()) == 4 and
        0 < st0['w'] < stx['w'] * 0.75, str(st0) + ' / ' + str(stx))
    chk('默认 size（无类）样式：padding-top=0px / border=0px',
        st0['padTop'] == '0px' and st0['bw'] == '0px', str(st0))
    click_row(pg, 'hero', 'today-size', '[data-size="compact"]')
    stc = cell_style(pg, 'hero')
    chk('compact 版式：padding-top 10px / border 1px',
        'tl-size-compact' in stc['cls'] and stc['padTop'] == '10px' and stc['bw'] == '1px', str(stc))
    click_row(pg, 'hero', 'today-size', '[data-size="wide"]')
    stw = cell_style(pg, 'hero')
    chk('wide 版式：padding-top 16px / border 1px',
        'tl-size-wide' in stw['cls'] and stw['padTop'] == '16px' and stw['bw'] == '1px', str(stw))
    chk('三档可断言差异：默认 ≠ compact ≠ wide（padding / border 颜色）',
        st0['padTop'] != stc['padTop'] != stw['padTop'] and st0['bw'] != stc['bw'] and
        stc['bc'] != stw['bc'], str((st0['padTop'], stc['padTop'], stw['padTop'], stc['bc'], stw['bc'])))
    chk('span/size 写入 state', snap(pg)['lay']['span'] == {'hero': 2} and
        snap(pg)['lay']['size'] == {'hero': 'wide'}, str(snap(pg)['lay']))
    # 四档 data-layout 下 .tl-grid 都要生效（盖过 theme-v2.css:265-266）
    lay_res = {}
    for lay in ('top', 'wide', 'flat', 'framed'):
        pg.evaluate("l => document.documentElement.setAttribute('data-layout', l)", lay)
        pg.wait_for_timeout(160)
        st = cell_style(pg, 'hero')
        st_t = cell_style(pg, 'tasks')
        ovf = pg.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")
        lay_res[lay] = (st['display'], len(st['gtc'].split()), round(st['w'], 1),
                        round(st_t['w'], 1), ovf)
    chk('top/wide/flat/framed 下 .tl-grid 均生效（grid / 4轨 / span2 约半宽 / 无溢出）',
        all(v[0] == 'grid' and v[1] == 4 and v[2] < v[3] * 0.75 and v[4]
            for v in lay_res.values()),
        str(lay_res))
    # 移动端 390：1 轨，span 被钳制为整行，无横向溢出
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.evaluate("() => document.documentElement.setAttribute('data-layout', 'flat')")
    pg.wait_for_timeout(220)
    sm = cell_style(pg, 'hero')
    ovf_m = pg.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth")
    chk('390px 编辑态+自定义网格：1 轨、span 钳制整行、无横向溢出',
        sm['display'] == 'grid' and len(sm['gtc'].split()) == 1 and ovf_m,
        str(sm) + ' ovf=' + str(ovf_m))
    pg.set_viewport_size({'width': 1512, 'height': 950})
    pg.evaluate("l => document.documentElement.setAttribute('data-layout', l)", orig_layout)
    pg.wait_for_timeout(200)

    print('[6] 恢复默认：四键清空 + bump + save + 保持编辑态')
    prev = snap(pg)
    saves2 = stats['saves'][0]
    pg.click('[data-act="today-reset"]')
    pg.wait_for_timeout(300)
    s6 = snap(pg)
    chk('恢复默认把四键清空',
        s6['lay'] == {'hidden': [], 'order': [], 'size': {}, 'span': {}}, str(s6['lay']))
    chk('恢复默认 bump At', s6['at'] > prev['at'], '%s -> %s' % (prev['at'], s6['at']))
    chk('恢复默认保持编辑态（面板仍在）', pg.locator('.tl-panel').count() == 1)
    chk('恢复默认后零 wrapper / 零 .tl-grid / 默认顺序',
        pg.locator('.today-cell').count() == 0 and pg.locator('.today-grid.tl-grid').count() == 0 and
        main_order(pg) == ['hero', 'habits', 'tasks', 'quick-add', 'weather', 'rule', 'week-mood'],
        str(main_order(pg)))
    pg.wait_for_timeout(1100)
    chk('恢复默认触发 save()', stats['saves'][0] > saves2)
    chk('服务端快照四键清空',
        board['data'].get('todayLayout') == {'hidden': [], 'order': [], 'size': {}, 'span': {}},
        str(board['data'].get('todayLayout')))

    print('[7] 退出编辑态 / 互斥 / 切走 today 自动退出')
    pg.click('.today-layout-bar [data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('点完成退出编辑态：面板消失、入口回到「编辑布局」',
        pg.locator('.tl-panel').count() == 0 and
        '编辑布局' in (pg.locator('.today-layout-bar').inner_text() or ''))
    pe2 = pg.evaluate("() => { const b=document.querySelector('#quick-form button[type=\"submit\"]'); return b ? getComputedStyle(b).pointerEvents : 'missing'; }")
    chk('退出后卡内按钮恢复可点（pointer-events ≠ none）', pe2 != 'none', pe2)
    date_before = pg.locator('.hero-date span').first.inner_text()
    pg.locator('.hero-arrow[data-delta="-1"]').click()
    pg.wait_for_timeout(300)
    date_after = pg.locator('.hero-date span').first.inner_text()
    chk('退出后卡内按钮可真实触发（点 hero 前一天生效）', date_before != date_after,
        date_before + ' -> ' + date_after)
    pg.locator('.hero-arrow[data-delta="1"]').click()
    pg.wait_for_timeout(300)
    # 常驻卡排序 → 进入今日编辑：先退出 cardSortMode
    pg.click('[data-act="card-sort"]')
    pg.wait_for_timeout(300)
    chk('常驻卡排序态已进入', pg.locator('.card-sortbar').count() > 0)
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('进入今日编辑态自动退出 cardSortMode（两者互斥）',
        pg.locator('.tl-panel').count() == 1 and pg.locator('.card-sortbar').count() == 0)
    # 反方向：编辑态下点 card-sort → 退出今日编辑态（按钮被 pointer-events 禁，DOM click 等价动作触发）
    pg.evaluate("() => { const b=document.querySelector('[data-act=\"card-sort\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(300)
    chk('点常驻卡排序自动退出今日编辑态',
        pg.locator('.tl-panel').count() == 0 and pg.locator('.card-sortbar').count() > 0)
    pg.click('[data-act="card-sort"]')
    pg.wait_for_timeout(300)
    # 切走 today 自动退出
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    chk('重新进入今日编辑态', pg.locator('.tl-panel').count() == 1)
    pg.click('[data-nav="board"]')
    pg.wait_for_timeout(450)
    chk('已切到看板页', pg.locator('.today-grid').count() == 0)
    pg.click('[data-nav="today"]')
    pg.wait_for_timeout(450)
    chk('切回 today 不残留编辑态（无面板/无 is-editing/入口为编辑布局）',
        pg.locator('.tl-panel').count() == 0 and
        pg.locator('.today-grid.is-editing').count() == 0 and
        '编辑布局' in (pg.locator('.today-layout-bar').inner_text() or ''))

    print('[8] 编辑态五档宽无横向溢出、面板与卡不重叠')
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(300)
    geo = {}
    for w in (1440, 1024, 768, 390, 375):
        pg.set_viewport_size({'width': w, 'height': 900})
        pg.wait_for_timeout(220)
        geo[w] = pg.evaluate("""() => {
            const p = document.querySelector('.tl-panel').getBoundingClientRect();
            const first = document.querySelector('.today-col .hero').getBoundingClientRect();
            return {ovf: document.documentElement.scrollWidth <= window.innerWidth,
                    panelBottom: Math.round(p.bottom), heroTop: Math.round(first.top),
                    noOverlap: p.bottom <= first.top + 1};
        }""")
    chk('1440/1024/768/390/375 编辑态无横向溢出',
        all(v['ovf'] for v in geo.values()), str(geo))
    chk('五档宽面板与第一张卡不重叠（边界盒）',
        all(v['noOverlap'] for v in geo.values()), str(geo))
    pg.set_viewport_size({'width': 1512, 'height': 950})
    pg.wait_for_timeout(200)
    pg.click('.today-layout-bar [data-act="today-edit"]')
    pg.wait_for_timeout(250)

    chk('主流程无 JS 异常', not errs, str(errs))
    ctx.close()

    print('[9] 触屏 pointer:coarse 命中区 ≥40px')
    ctx2 = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    pg2 = ctx2.new_page()
    errs2 = []
    pg2.on('pageerror', lambda e: errs2.append(str(e)[:180]))
    pg2.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg2.wait_for_timeout(700)
    login(pg2)
    chk('触屏环境命中 pointer:coarse', pg2.evaluate("() => matchMedia('(pointer: coarse)').matches"))
    pg2.evaluate("() => { const b=document.querySelector('[data-act=\"today-edit\"]'); if(b) b.click(); }")
    pg2.wait_for_timeout(300)
    sizes = pg2.evaluate("""() => {
        const out = [];
        document.querySelectorAll('.tl-btn, .tl-seg-btn').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 || r.height > 0) out.push([Math.round(r.width), Math.round(r.height)]);
        });
        return out;
    }""")
    chk('粗指针下按钮命中区均 ≥40px（宽/高）',
        bool(sizes) and all(a >= 40 and b >= 40 for a, b in sizes),
        str([x for x in sizes if x[0] < 40 or x[1] < 40][:8]) + ' n=' + str(len(sizes)))
    chk('触屏编辑态无横向溢出',
        pg2.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth"))
    chk('触屏流程无 JS 异常', not errs2, str(errs2))
    ctx2.close()
    br.close()

print()
print('===== 今日页布局编辑：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(1 if FAIL else 0)
