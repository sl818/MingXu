# -*- coding: utf-8 -*-
"""今日页版式偏好 state.todayLayout（阶段 4 批 E1）。

E1 是**零行为变化**批：UI 不读不写这个字段，正常点击不会让它变化。
所以判据 3 分两层来测：

  [静态] 五处同步点必须都在 —— seedState / normalizeState / mergeStates /
         repairBackup / LB.bind deps。删掉任何一处这里就红；
         这一层是「漏改 = 静默丢数据」的唯一兜底。
  [运行时] 走真实代码路径（LB.normalizeState / LB.repairBackup /
         LB.mergeStates 与 window.__lbTodayLayout 钩子），验证
         归一 / 合并口径 / 导出→清空→导入。

用法（解释器必须写完整路径）：
    python e2e/verify-today-layout.py
"""
import json
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动）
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


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


IDX = read('index.html')
CORE = read('assets/core.js')

print('[1] 五处同步点（静态）')
chk('seedState 有 todayLayout 默认值', 'todayLayout: { hidden: [], order: [], size: {}, span: {} },' in IDX)
chk('seedState 有 todayLayoutAt', 'todayLayoutAt: 0,' in IDX)
chk('normalizeTodayLayout 已定义', 'function normalizeTodayLayout(raw)' in IDX)
chk('LB.bind deps 已注入', 'normalizeTodayLayout: normalizeTodayLayout,' in IDX)
chk('normalizeState 归一 layout',
    'data.todayLayout = normalizeTodayLayout(data.todayLayout);' in CORE)
chk('normalizeState 归一 At',
    'data.todayLayoutAt = Math.max(0, Math.round(Number(data.todayLayoutAt) || 0));' in CORE)
chk('mergeStates 整份覆盖 + 深拷贝',
    'out.todayLayout = JSON.parse(JSON.stringify(src));' in CORE)
chk('repairBackup out 表显式列出',
    'todayLayout: normalizeTodayLayout(data.todayLayout),' in CORE)
chk('两处 deps 解构都含它（normalize + repair）',
    CORE.count('normalizeTodayLayout } = deps;') == 2,
    str(CORE.count('normalizeTodayLayout } = deps;')))
chk('兜底仍在（显式列出 + 兜底 两层并存）',
    'Object.keys(data).forEach(function (k) {' in CORE and 'out[k] = data[k];' in CORE)

print('[2] 注册表（静态）')
for cid, kind in [('hero', 'card'), ('habits', 'card'), ('tasks', 'card'),
                  ('quick-add', 'card'), ('weather', 'card'), ('rule', 'deco'),
                  ('week-mood', 'card'), ('rail-remind', 'card')]:
    ok = ("id: '%s', region:" % cid) in IDX and ("id: '%s', region: 'main', kind: '%s'"
                                                  % (cid, kind) in IDX or
                                                  "id: '%s', region: 'rail', kind: '%s'"
                                                  % (cid, kind) in IDX)
    chk('登记 %s 且 kind=%s' % (cid, kind), ok)
BLOCK = ''
if 'const TODAY_CARDS = [' in IDX:
    BLOCK = IDX.split('const TODAY_CARDS = [', 1)[1].split('];', 1)[0]
chk('注册表正好 8 条（E1 七卡 + E2 weather）', BLOCK.count('id:') == 8, str(BLOCK.count('id:')))
chk('weather 位于 quick-add 之后、rule 之前',
    BLOCK.find("id: 'quick-add'") < BLOCK.find("id: 'weather'") < BLOCK.find("id: 'rule'"))
chk('骨架不在注册表内', ('backfill' not in BLOCK and 'rail-sync' not in BLOCK
                      and 'today-grid' not in BLOCK and 'today-col' not in BLOCK))

with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1512, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(900)

    print('[3] 钩子与归一')
    chk('window.__lbTodayLayout 已挂', pg.evaluate("() => !!window.__lbTodayLayout"))
    r = pg.evaluate("""() => window.__lbTodayLayout.norm(
        { order: ['tasks', 'tasks', '', null, 7, 'hero'], hidden: ['tasks', 'tasks', '', null, 7],
          size: { hero: 'huge', tasks: 'compact', bad: 3 },
          span: { hero: 2, tasks: '2', bad: 3, zero: 0, four: 4 } })""")
    chk('脏值归一：hidden 去重/去非字符串', r['hidden'] == ['tasks'], str(r['hidden']))
    chk('脏值归一：order trim/去重/丢非字符串', r['order'] == ['tasks', 'hero'], str(r['order']))
    chk('脏值归一：size 只留 compact/wide', r['size'] == {'tasks': 'compact'}, str(r['size']))
    chk('脏值归一：span 只留数字 1/2/4', r['span'] == {'hero': 2, 'four': 4}, str(r['span']))
    chk('归一结果固定四键 hidden/order/size/span',
        list(r.keys()) == ['hidden', 'order', 'size', 'span'], str(list(r.keys())))
    for bad, label in (('null', 'null'), ("'x'", '字符串'), ('[1,2]', '数组')):
        rr = pg.evaluate("() => window.__lbTodayLayout.norm(%s)" % bad)
        chk('非对象输入归一成空（%s）' % label,
            rr == {'hidden': [], 'order': [], 'size': {}, 'span': {}}, str(rr))
    d = pg.evaluate("() => window.__lbTodayLayout.snapshot()")
    chk('新 state 默认是空偏好', d == {'hidden': [], 'order': [], 'size': {}, 'span': {}}, str(d))

    print('[3b] 旧值兼容 / order 上限')
    old = pg.evaluate("""() => window.__lbTodayLayout.norm(
        { hidden: ['tasks'], size: { hero: 'wide' } })""")
    chk('旧 {hidden,size} 自动补 order/span', old ==
        {'hidden': ['tasks'], 'order': [], 'size': {'hero': 'wide'}, 'span': {}}, str(old))
    cap = pg.evaluate("""() => {
        const a = [];
        for (let i = 0; i < 80; i++) a.push('c' + i);
        const r = window.__lbTodayLayout.norm({ order: a });
        return {n: r.order.length, first: r.order[0], last: r.order[r.order.length - 1]};
    }""")
    chk('order 长度上限 64', cap['n'] == 64 and cap['first'] == 'c0' and cap['last'] == 'c63', str(cap))

    print('[4] 合并口径（整份覆盖 + At 比较，禁并集）')
    m = pg.evaluate("""() => window.__lbTodayLayout.merge(
        {hidden: [], size: {}}, 1, {hidden: ['tasks'], size: {hero: 'wide'}}, 500)""")
    chk('本地 At 更大 → 整份覆盖', m['layout'] == {'hidden': ['tasks'], 'size': {'hero': 'wide'}}
        and m['at'] == 500, str(m))
    m = pg.evaluate("""() => window.__lbTodayLayout.merge(
        {hidden: ['a'], size: {}}, 500, {hidden: ['b'], size: {}}, 500)""")
    chk('At 平手 → 取远端', m['layout'] == {'hidden': ['a'], 'size': {}}, str(m))
    m = pg.evaluate("""() => window.__lbTodayLayout.merge(
        {hidden: ['a'], size: {}}, 900, {hidden: ['b'], size: {}}, 500)""")
    chk('远端更新 → 保持远端', m['layout'] == {'hidden': ['a'], 'size': {}}, str(m))
    m = pg.evaluate("""() => window.__lbTodayLayout.merge(
        undefined, 0, {hidden: ['tasks'], size: {}}, 700)""")
    chk('远端没有该字段 + 本地 At>0 → 本地不丢', m['layout'] == {'hidden': ['tasks'], 'size': {}}
        and m['at'] == 700, str(m))
    m = pg.evaluate("""() => window.__lbTodayLayout.merge(
        {hidden: ['x'], size: {}}, 700, undefined, 0)""")
    chk('本地没有该字段 → 保持远端', m['layout'] == {'hidden': ['x'], 'size': {}}, str(m))
    dc = pg.evaluate("""() => {
        const local = {habits: [], tasks: [], todayLayout: {hidden: ['tasks'], size: {hero: 'wide'}},
                       todayLayoutAt: 500};
        const remote = {habits: [], tasks: [], todayLayout: {hidden: [], size: {}}, todayLayoutAt: 1};
        const out = window.LB.mergeStates(remote, local);
        const before = JSON.stringify(out.todayLayout);
        local.todayLayout.hidden.push('habits');
        local.todayLayout.size.hero = 'compact';
        return {same: before === JSON.stringify(out.todayLayout), before: before};
    }""")
    chk('深拷贝：改源对象不污染合并结果', dc['same'], str(dc))
    dc2 = pg.evaluate("""() => {
        const local = {habits: [], tasks: [],
            todayLayout: {hidden: ['tasks'], order: ['tasks', 'hero'],
                          size: {hero: 'wide'}, span: {hero: 2}},
            todayLayoutAt: 600};
        const remote = {habits: [], tasks: [],
            todayLayout: {hidden: [], order: [], size: {}, span: {}}, todayLayoutAt: 1};
        const out = window.LB.mergeStates(remote, local);
        const before = JSON.stringify(out.todayLayout);
        local.todayLayout.order.push('habits');
        local.todayLayout.span.hero = 4;
        local.todayLayout.size.hero = 'compact';
        return {same: before === JSON.stringify(out.todayLayout),
                lay: out.todayLayout};
    }""")
    chk('深拷贝：order/span 新键也不被源对象污染', dc2['same'] and dc2['lay']['order'] == ['tasks', 'hero']
        and dc2['lay']['span'] == {'hero': 2} and dc2['lay']['size'] == {'hero': 'wide'}, str(dc2))

    print('[5] 归一进真实 state（含 At 是 ISO 字符串）')
    n = pg.evaluate("""() => {
        const r = window.LB.normalizeState({habits: [], tasks: [],
            todayLayout: {hidden: ['tasks', 'tasks'], size: {hero: 'wide', bad: 'huge'}},
            todayLayoutAt: '2026-01-01T00:00:00Z'});
        return {at: r.todayLayoutAt, lay: r.todayLayout};
    }""")
    chk('ISO 字符串 At 归一成 0', n['at'] == 0, str(n['at']))
    chk('layout 被规范化（四键）', n['lay'] ==
        {'hidden': ['tasks'], 'order': [], 'size': {'hero': 'wide'}, 'span': {}}, str(n['lay']))
    n2 = pg.evaluate("""() => {
        const r = window.LB.normalizeState({habits: [], tasks: [],
            todayLayout: {hidden: ['tasks'], order: ['tasks', 'hero', 'tasks'],
                          size: {hero: 'wide'}, span: {hero: 2, tasks: '4', bad: 3}},
            todayLayoutAt: 321});
        return r.todayLayout;
    }""")
    chk('order/span 被规范化并保留有效值', n2 ==
        {'hidden': ['tasks'], 'order': ['tasks', 'hero'],
         'size': {'hero': 'wide'}, 'span': {'hero': 2}}, str(n2))

    print('[6] 导出 → 清空 → 导入')
    e = pg.evaluate("""() => {
        window.LB.state.todayLayout = {hidden: ['tasks'], size: {hero: 'wide'}};
        window.LB.state.todayLayoutAt = 123456;
        const dump = JSON.parse(JSON.stringify(window.LB.state));   // 导出形态
        const had = !!(dump.todayLayout && dump.todayLayout.hidden &&
                       dump.todayLayout.hidden.indexOf('tasks') >= 0);
        window.LB.state.todayLayout = {hidden: [], size: {}};        // 清空
        window.LB.state.todayLayoutAt = 0;
        const back = window.LB.normalizeState(window.LB.repairBackup(dump));  // 导入
        return {had: had, lay: back.todayLayout, at: back.todayLayoutAt};
    }""")
    chk('导出内容带着该字段', e['had'])
    chk('导入后字段仍在（旧形态补四键）',
        e['lay'] == {'hidden': ['tasks'], 'order': [], 'size': {'hero': 'wide'}, 'span': {}},
        str(e['lay']))
    chk('导入后 At 保留', e['at'] == 123456, str(e['at']))
    e2 = pg.evaluate("""() => {
        window.LB.state.todayLayout = {hidden: ['quick-add'], order: ['tasks', 'hero'],
                                       size: {tasks: 'compact'}, span: {tasks: 4}};
        window.LB.state.todayLayoutAt = 777;
        const dump = JSON.parse(JSON.stringify(window.LB.state));
        window.LB.state.todayLayout = {hidden: [], order: [], size: {}, span: {}};
        window.LB.state.todayLayoutAt = 0;
        const back = window.LB.normalizeState(window.LB.repairBackup(dump));
        return {lay: back.todayLayout, at: back.todayLayoutAt};
    }""")
    chk('新四键（order/span）导出→清空→导入后仍在',
        e2['lay'] == {'hidden': ['quick-add'], 'order': ['tasks', 'hero'],
                      'size': {'tasks': 'compact'}, 'span': {'tasks': 4}} and e2['at'] == 777,
        str(e2))

    chk('无 JS 异常', not errs, str(errs))
    ctx.close()
    br.close()

print()
print('===== 今日页版式偏好：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(1 if FAIL else 0)
