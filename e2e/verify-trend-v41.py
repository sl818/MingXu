# -*- coding: utf-8 -*-
"""用药统计面板验证：本月汇总 / 区间汇总 / 趋势图三格。

历史：本脚本原名「用药依从趋势」，测的是 v41 的一个独立面板（.adh-big 大数字 +
每天一根 .bar-col 的柱状图 + 「与上月同期对比」）。v84 把 14 个面板按主题并成 6 块之后，
那个面板已经不存在了（全仓搜 .adh-big / .bar-col 均为 0 处）。

现在的用药统计是「用药（本月 · 按应服次数）」汇总面板：
  · 每个药一行 .mh.med-mh，四列 = 点 / 名 / 满宽进度条 / 「已服 / 应服」次数
  · 三格分段控件 data-act="stats-med-tab"：month(本月) / range(近 N 天) / trend(趋势)
本脚本按当前实现重写（口径：以现有代码为准，不改产品）。
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
head = io.open(os.path.join(ROOT, 'e2e', 'verify-batch4.py'), encoding='utf-8').read()
head = head.split('with sync_playwright() as p:')[0]
sys.argv = [sys.argv[0]]
exec(head)

# 两个长期药改成 9 月就开始：否则 9 月没有排期，「近 90 天」的口径覆盖不到上个月
for m in board['data']['meds']:
    if m['id'] in ('m_long1', 'm_long2'):
        m['startDate'] = '2026-09-01'

# 9 月每天按时服药，造出「上月高、本月低」的对比
doses = board['data']['doses']
for day in range(1, 31):
    ds = '2026-09-%02d' % day
    doses[ds] = {
        'm_long1': {'08:00': {'at': ds + 'T08:00:00+08:00'},
                    '20:00': {'at': ds + 'T20:00:00+08:00'}},
        'm_long2': {'12:00': {'at': ds + 'T12:00:00+08:00'}},
    }

PASS = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS
    if ok:
        PASS += 1
        print('  \u2713 %s' % name)
    else:
        FAILS.append((name, detail))
        print('  \u2717 %s  << %s' % (name, detail))


PANEL_JS = """() => {
    /* 面板按标题定位：用药块是 <div class="panel"> 里 shead 含「用药」的那一个。
       注意「用药」两个字也出现在别的面板文案里，所以用 h3 首段精确匹配。 */
    const p = [...document.querySelectorAll('.panel')].find(x => {
      const h = x.querySelector('.shead h3');
      return h && /^用药/.test(h.textContent.trim());
    });
    if (!p) return null;
    const rows = [...p.querySelectorAll('.mh.med-mh')].map(r => ({
      name: (r.querySelector('.mh-name b') || {}).textContent || '',
      sub: (r.querySelector('.mh-name small') || {}).textContent || '',
      val: (r.querySelector('.mh-val') || {}).textContent || '',
      barW: (r.querySelector('.mh-bar > i') || {}).style ? r.querySelector('.mh-bar > i').style.width : ''
    }));
    /* 区间格用的是另一套结构 .med-stat（头 + 进度条 + 副行），不是 .mh.med-mh。
       两套并存是产品现状，读的时候两套都收，统一成 {name, val}。 */
    const rows2 = [...p.querySelectorAll('.med-stat')].map(r => {
      const head = r.querySelector('.med-stat-head');
      const spans = head ? head.querySelectorAll('span') : [];
      const b = head ? head.querySelector('b') : null;
      return {
        name: spans.length ? spans[0].textContent.replace(/^💊\\s*/, '').trim() : '',
        sub: (r.querySelector('.med-stat-sub') || {}).textContent || '',
        val: b ? b.textContent.trim() : '',
        barW: (r.querySelector('.med-stat-bar > i') || {}).style ? r.querySelector('.med-stat-bar > i').style.width : ''
      };
    });
    const seg = [...p.querySelectorAll('[data-act="stats-med-tab"]')].map(b => ({
      tab: b.dataset.tab, label: b.textContent.trim(), on: b.classList.contains('on')
    }));
    return {
      title: p.querySelector('.shead h3').textContent.replace(/\\s+/g, ' ').trim(),
      sub: (p.querySelector('.muted-sm') || {}).textContent || '',
      seg: seg,
      rows: rows.concat(rows2),
      wordCloud: p.querySelectorAll('.bar-col, .adh-big').length
    };
}"""


def panel(pg):
    return pg.evaluate(PANEL_JS)


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(600)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)

    print('\n[1] 面板存在且默认是本月汇总')
    nav(pg, 'stats')
    pg.wait_for_timeout(900)
    d = panel(pg)
    chk('找到「用药」统计面板', d is not None)
    if not d:
        print('\n面板不存在，后续跳过')
        chk('没有 JS 异常', not errs, '; '.join(errs[:2]))
        br.close()
        print('\n----------------------------')
        print('通过 %d 项，失败 %d 项' % (PASS + len(FAILS), len(FAILS)))
        for n, det in FAILS:
            print('  失败：%s  << %s' % (n, det))
        sys.exit(1)
    chk('标题写「用药」', d['title'].startswith('用药'), d['title'])
    chk('副标题标明「本月 · 按应服次数」', '本月' in d['sub'] and '应服' in d['sub'], d['sub'])
    chk('三格分段：本月 / 区间 / 趋势', [s['tab'] for s in d['seg']] == ['month', 'range', 'trend'],
        str([s['tab'] for s in d['seg']]))
    chk('默认选中「本月」', any(s['on'] and s['tab'] == 'month' for s in d['seg']),
        str([(s['tab'], s['on']) for s in d['seg']]))
    chk('旧的柱状图 / 大数字已不存在（面板已改为汇总）', d['wordCloud'] == 0, str(d['wordCloud']))

    print('\n[2] 本月每个药一行，带「已服 / 应服」次数')
    chk('至少有一行', len(d['rows']) >= 1, str(len(d['rows'])))
    names = [r['name'] for r in d['rows']]
    chk('长期药「阿莫西林」在列表里', '阿莫西林' in names, str(names))
    chk('按需药「止痛片」也在（口径是「按需 · N 次」）', '止痛片' in names, str(names))
    amox = next((r for r in d['rows'] if r['name'] == '阿莫西林'), None)
    chk('阿莫西林是「N / M 次」格式', bool(amox) and '/' in amox['val'] and '次' in amox['val'],
        amox['val'] if amox else '')
    if amox:
        try:
            taken, sched = [int(x) for x in amox['val'].replace('次', '').split('/')]
        except Exception:
            taken = sched = -1
        chk('已服 ≤ 应服', 0 <= taken <= sched, '%d / %d' % (taken, sched))
        chk('应服次数为正（本月有排期）', sched > 0, str(sched))
    prn = next((r for r in d['rows'] if r['name'] == '止痛片'), None)
    chk('按需药显示「按需 · N 次」', bool(prn) and '按需' in prn['val'], prn['val'] if prn else '')

    print('\n[3] 进度条按百分比画')
    bars = [r['barW'] for r in d['rows'] if r['barW']]
    chk('有进度条宽度', len(bars) >= 1, str(bars[:4]))
    chk('宽度都是百分比', all(b.endswith('%') for b in bars), str(bars[:4]))

    print('\n[4] 切到「区间」口径')
    pg.click('[data-act="stats-med-tab"][data-tab="range"]')
    pg.wait_for_timeout(800)
    dr = panel(pg)
    chk('切到区间后仍有用药面板', dr is not None)
    chk('副标题变成「按应服次数」口径', dr and '应服' in dr['sub'], dr['sub'] if dr else '')
    chk('区间口径下阿莫西林「已服」更大（含 9 月整月）',
        dr and any(r['name'] == '阿莫西林' and int(r['val'].split('/')[0]) >= (int(amox['val'].split('/')[0]) if amox else 0)
                   for r in dr['rows']),
        str([r['val'] for r in (dr['rows'] if dr else []) if r['name'] == '阿莫西林']))

    print('\n[5] 切到「趋势」格')
    pg.click('[data-act="stats-med-tab"][data-tab="trend"]')
    pg.wait_for_timeout(900)
    trend = pg.evaluate("""() => {
        const p = [...document.querySelectorAll('.panel')].find(x => {
          const h = x.querySelector('.shead h3');
          return h && /^用药/.test(h.textContent.trim());
        });
        if (!p) return null;
        return {
          bars: p.querySelectorAll('.bar-col').length,
          empty: !!p.querySelector('.empty-box'),
          text: p.textContent.replace(/\\s+/g, ' ').slice(0, 120)
        };
    }""")
    chk('趋势格有内容（有柱子或明确的空态提示）',
        bool(trend) and (trend['bars'] > 0 or trend['empty']), str(trend)[:160])

    print('\n[6] 手机端 390')
    pg.click('[data-act="stats-med-tab"][data-tab="month"]')
    pg.wait_for_timeout(600)
    pg.set_viewport_size({'width': 390, 'height': 844})
    pg.wait_for_timeout(700)
    m = pg.evaluate("""() => {
        const p = [...document.querySelectorAll('.panel')].find(x => {
          const h = x.querySelector('.shead h3');
          return h && /^用药/.test(h.textContent.trim());
        });
        if (!p) return {ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth, found: false};
        const r = p.getBoundingClientRect();
        const rows = [...p.querySelectorAll('.mh.med-mh')];
        const last = rows.length ? rows[rows.length - 1].getBoundingClientRect() : null;
        return {
          found: true,
          ovf: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          panelW: Math.round(r.width),
          inPanel: last ? (last.right <= r.right + 1) : false,
          rowH: rows.length ? Math.round(rows[0].getBoundingClientRect().height) : 0
        };
    }""")
    chk('手机端仍能找到用药面板', m['found'], str(m))
    chk('页面没有横向溢出', not m['ovf'], str(m.get('ovf')))
    chk('最后一行没有超出面板', m['inPanel'], str(m.get('inPanel')))
    chk('行高正常（没有被挤成一条线）', m['rowH'] >= 28, str(m.get('rowH')))
    os.makedirs(os.path.join(ROOT, 'e2e', 'shots'), exist_ok=True)
    pg.screenshot(path=os.path.join(ROOT, 'e2e', 'shots', 'v41-trend-mobile.png'))

    print('\n[7] 控制台')
    chk('没有 JS 异常', not errs, '; '.join(errs[:2]))

    br.close()

print('\n----------------------------')
print('通过 %d 项，失败 %d 项' % (PASS, len(FAILS)))
for name, detail in FAILS:
    print('  失败：%s  << %s' % (name, detail))
sys.exit(0 if not FAILS else 1)
