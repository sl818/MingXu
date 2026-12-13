# -*- coding: utf-8 -*-
"""阶段 4 批 D-a（B1/B2/B4-1）端到端验收：墓碑、撤销还原、聚合入口、属性注入。

覆盖交付判据 4 / 5，以及两条「关联数据被物理清」的撤销路径：
  [1] 判据 5：删除前 / 删除后 / 刷新后 三个 DOM 计数（刷新不回魂），并确认
      state 里那条记录还在、只是带 deletedAt（墓碑，不是真删）。
  [2] 任务删除 → 撤销 → 卡片回到原数量、墓碑被清掉。
  [3] habits → checks：新建习惯 → 今天打 2 次 → 删除 → 撤销 → 打卡记录还在
      （state 计数回到 2，今日卡片显示「2 / 2」）。
  [4] meds → doses：今天记一次服药 → 删除用药 → 撤销 → 那一格服药记录还原。
  [5] 判据 4：id 含引号时，渲染后不产生注入的属性或节点；属性值仍能原样读回。
  [6] 聚合入口：直接塞三条带墓碑的记录，任何列表都不显示（但仍留在 state 里）。

说明：种子数据的 checks/doses 落在 mock 的固定日期 2026-10-25，浏览器真实日期
不是那一天，所以 [3]/[4] 改成「今天」现场造数据，避免拿日期打空。
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403

PASS = 0
FAILS = []


def rec(name, ok, detail=''):
    global PASS
    if ok:
        PASS += 1
        print('  \u2713 %s' % name)
    else:
        FAILS.append((name, detail))
        print('  \u2717 %s  << %s' % (name, detail))


def pop_yes(pg):
    pg.evaluate("() => { const b = document.querySelector('.pop.on [data-pop-yes]'); if (b) b.click(); }")


def pop_on(pg):
    return pg.evaluate("() => !!document.querySelector('.pop.on')")


def last_toast(pg):
    return pg.evaluate("""() => { const els = document.querySelectorAll('#toasts .nbar');
        const el = els[els.length-1]; if (!el) return '';
        const k = (el.className.match(/\\b(ok|err|warn|info)\\b/) || ['', ''])[1];
        return k + '|' + (el.querySelector('.t1')||{}).textContent + '|act=' + !!el.querySelector('.act'); }""")


def undo(pg):
    pg.evaluate("() => { const b = document.querySelector('#toasts .nbar:last-child .act'); if (b) b.click(); }")


def clear_toasts(pg):
    pg.evaluate("() => { const h = document.getElementById('toasts'); while (h.firstChild) h.removeChild(h.firstChild); }")


def nav(pg, key):
    locs = pg.locator('[data-nav="%s"]' % key)
    for i in range(locs.count()):
        if locs.nth(i).is_visible():
            locs.nth(i).click()
            break
    pg.wait_for_timeout(600)


def rerender(pg):
    """没有全局 render 可用：主题开关一次会走完整 render（再切回来恢复原主题）。"""
    pg.evaluate("() => { const b = document.querySelector('[data-act=\"theme\"]'); if (b) { b.click(); b.click(); } }")
    pg.wait_for_timeout(500)


def count(pg, sel):
    return pg.locator(sel).count()


def today(pg):
    return pg.evaluate("""() => { const d = new Date();
        const p = n => String(n).padStart(2, '0');
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }""")


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(600)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)
    D = today(pg)
    print('（浏览器今天 = %s）' % D)

    print('\n[1] 判据 5：删除前 / 删除后 / 刷新后（任务）')
    nav(pg, 'board')
    before = count(pg, '.task[data-id]')
    rec('看板卡片基线 > 0', before > 0, str(before))
    idx = pg.evaluate("""() => { const el = [...document.querySelectorAll('.task[data-id]')]
        .find(x => (x.innerText || '').indexOf('今日甲') >= 0); return el ? el.getAttribute('data-id') : ''; }""")
    rec('找到要删的种子任务', bool(idx), str(idx))
    pg.evaluate("""() => { const el = [...document.querySelectorAll('.task[data-id]')]
        .find(x => (x.innerText || '').indexOf('今日甲') >= 0);
        const b = el && el.querySelector('[data-act="task-del"]'); if (b) b.click(); }""")
    pg.wait_for_timeout(300)
    rec('删除前气泡弹出', pop_on(pg))
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(700)
    after = count(pg, '.task[data-id]')
    rec('删除后卡片数 -1', after == before - 1, '%d → %d' % (before, after))
    tomb = pg.evaluate("""(tid) => { const t = (LB.state.tasks || []).find(x => x.id === tid);
        return t ? { has: true, deletedAt: Number(t.deletedAt) || 0, updatedAt: Number(t.updatedAt) || 0 } : { has: false }; }""", idx)
    rec('记录仍在 state 里（不是真删）', tomb['has'])
    rec('墓碑与时间戳都是毫秒数字', tomb['deletedAt'] > 0 and tomb['updatedAt'] > 0, str(tomb))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(2600)
    nav(pg, 'board')
    pg.wait_for_timeout(600)
    refreshed = count(pg, '.task[data-id]')
    rec('刷新后仍是删除后的数量（不回魂）', refreshed == after, '%d vs %d' % (refreshed, after))
    tomb2 = pg.evaluate("""(tid) => { const t = (LB.state.tasks || []).find(x => x.id === tid);
        return t ? Number(t.deletedAt) || 0 : 0; }""", idx)
    rec('刷新后墓碑还在（白名单没吃掉）', tomb2 > 0, str(tomb2))

    print('\n[2] 任务删除 → 撤销 → 卡片回来')
    nav(pg, 'board')
    base2 = count(pg, '.task[data-id]')
    idx2 = pg.evaluate("""() => { const el = [...document.querySelectorAll('.task[data-id]')]
        .find(x => (x.innerText || '').indexOf('今日乙') >= 0); return el ? el.getAttribute('data-id') : ''; }""")
    pg.evaluate("""() => { const el = [...document.querySelectorAll('.task[data-id]')]
        .find(x => (x.innerText || '').indexOf('今日乙') >= 0);
        const b = el && el.querySelector('[data-act="task-del"]'); if (b) b.click(); }""")
    pg.wait_for_timeout(300)
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(700)
    rec('删除后 -1', count(pg, '.task[data-id]') == base2 - 1)
    rec('成功条带撤销动作', '任务已删除' in last_toast(pg) and 'act=true' in last_toast(pg), last_toast(pg))
    undo(pg)
    pg.wait_for_timeout(800)
    rec('撤销后卡片回到原数量', count(pg, '.task[data-id]') == base2, '%d vs %d' % (count(pg, '.task[data-id]'), base2))
    back = pg.evaluate("""(tid) => { const t = (LB.state.tasks || []).find(x => x.id === tid);
        return t ? Number(t.deletedAt) || 0 : -1; }""", idx2)
    rec('撤销后墓碑被清掉', back == 0, str(back))

    print('\n[3] habits → checks：删习惯 → 撤销 → 打卡记录还在')
    nav(pg, 'habits')
    pg.click('[data-act="habit-new"]')
    pg.wait_for_timeout(500)
    pg.fill('#habit-form [name="name"]', '【墓碑测试】习惯')
    if pg.locator('#habit-form [name="target"]').count():
        pg.evaluate("""() => { const el = document.querySelector('#habit-form [name="target"]');
            el.value = '2'; el.dispatchEvent(new Event('input', {bubbles:true})); }""")
    # 长弹窗里 Playwright 的 click 可能「执行但没落到元素」：统一用 requestSubmit
    pg.evaluate("() => { const f = document.getElementById('habit-form'); if (f) f.requestSubmit(); }")
    pg.wait_for_timeout(1200)
    hid = pg.evaluate("""() => { const h = (LB.state.habits || []).find(x => x.name === '【墓碑测试】习惯' && !x.deletedAt);
        return h ? h.id : ''; }""")
    rec('习惯新建成功', bool(hid), str(hid))
    nav(pg, 'today')
    if pg.locator('[data-act="habit-inc"][data-id="%s"]' % hid).count():
        for _ in range(2):
            pg.click('[data-act="habit-inc"][data-id="%s"]' % hid)
            pg.wait_for_timeout(300)
    else:
        # 目标 ≤ 6 时是 pips：点第 2 格直接把次数打到 2
        pg.evaluate("""(h) => {
            const pips = [...document.querySelectorAll('[data-act="habit-set"][data-id="' + h + '"]')];
            const target = pips.find(x => x.getAttribute('data-val') === '2') || pips[pips.length - 1];
            if (target) target.click();
        }""", hid)
        pg.wait_for_timeout(400)
    cnt = pg.evaluate("() => { const d = LB.state.checks[%r] || {}; return 0; }" % D)  # 占位，下行按 id 取
    cnt = pg.evaluate("""(args) => { const d = (LB.state.checks || {})[args.d] || {};
        return Number(d[args.h]) || 0; }""", {'d': D, 'h': hid})
    rec('今天已打 2 次', cnt == 2, str(cnt))
    nav(pg, 'habits')
    pg.evaluate("""(h) => { const el = [...document.querySelectorAll('.habit-row')]
        .find(x => x.querySelector('[data-act="habit-del"][data-id="' + h + '"]'));
        const b = el && el.querySelector('[data-act="habit-del"]'); if (b) b.click(); }""", hid)
    pg.wait_for_timeout(300)
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(700)
    st = pg.evaluate("""(args) => { const d = (LB.state.checks || {})[args.d] || {};
        const h = (LB.state.habits || []).find(x => x.id === args.h) || {};
        return { c: Number(d[args.h]) || 0, tomb: Number(h.deletedAt) || 0 }; }""", {'d': D, 'h': hid})
    rec('删除时 checks 按现状物理清掉', st['c'] == 0, str(st))
    rec('习惯记录本身仍在（带墓碑）', st['tomb'] > 0, str(st))
    undo(pg)
    pg.wait_for_timeout(900)
    st2 = pg.evaluate("""(args) => { const d = (LB.state.checks || {})[args.d] || {};
        const h = (LB.state.habits || []).find(x => x.id === args.h) || {};
        return { c: Number(d[args.h]) || 0, tomb: Number(h.deletedAt) || 0 }; }""", {'d': D, 'h': hid})
    rec('撤销后墓碑清掉', st2['tomb'] == 0, str(st2))
    rec('撤销后打卡记录还原为 2', st2['c'] == 2, str(st2))
    nav(pg, 'today')
    cntTxt = pg.evaluate("""(h) => {
        const pips = [...document.querySelectorAll('[data-act="habit-set"][data-id="' + h + '"]')];
        const on = pips.filter(x => x.classList.contains('on')).length;
        const box = pips.length && pips[0].closest('.hc-pips');
        const n = box && box.querySelector('.hc-pipn');
        return { on: on, txt: n ? n.textContent.replace(/\\s+/g, '') : '' };
    }""", hid)
    rec('今日卡片显示 2 个已点亮的 pip 且计数为 2/2',
        cntTxt['on'] == 2 and cntTxt['txt'].startswith('2/2'), str(cntTxt))

    print('\n[4] meds → doses：删用药 → 撤销 → 服药记录还在')
    nav(pg, 'meds')
    took = pg.evaluate("""(d) => { const m = (LB.state.meds || []).find(x => x.id === 'm_long1');
        const day = (LB.state.doses || {})[d] || {}; return Object.keys(day['m_long1'] || {}).length; }""", D)
    if pg.locator('[data-act="med-take"][data-id="m_long1"]').count():
        pg.locator('[data-act="med-take"][data-id="m_long1"]').first.click()
        pg.wait_for_timeout(800)
    took2 = pg.evaluate("""(d) => { const day = (LB.state.doses || {})[d] || {};
        return Object.keys(day['m_long1'] || {}).length; }""", D)
    rec('今天记了一次服药', took2 == took + 1, '%d → %d' % (took, took2))
    pg.evaluate("() => { const b = document.querySelector('[data-act=\"med-del\"][data-id=\"m_long1\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(300)
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(700)
    rec('删除后用药行消失', pg.locator('[data-act="med-del"][data-id="m_long1"]').count() == 0)
    ms = pg.evaluate("""(d) => { const m = (LB.state.meds || []).find(x => x.id === 'm_long1');
        const day = (LB.state.doses || {})[d] || {};
        return { tomb: Number((m||{}).deletedAt) || 0, slots: Object.keys(day['m_long1'] || {}).length }; }""", D)
    rec('用药记录仍在（带墓碑）', ms['tomb'] > 0, str(ms))
    rec('删除时 doses 按现状物理清掉', ms['slots'] == 0, str(ms))
    undo(pg)
    pg.wait_for_timeout(900)
    ms2 = pg.evaluate("""(d) => { const m = (LB.state.meds || []).find(x => x.id === 'm_long1');
        const day = (LB.state.doses || {})[d] || {};
        return { tomb: Number((m||{}).deletedAt) || 0, slots: Object.keys(day['m_long1'] || {}).length }; }""", D)
    rec('撤销后用药行回来', pg.locator('[data-act="med-del"][data-id="m_long1"]').count() >= 1)
    rec('撤销后墓碑清掉', ms2['tomb'] == 0, str(ms2))
    rec('撤销后今天那次服药记录还原', ms2['slots'] == took2, '%d vs %d' % (ms2['slots'], took2))

    print('\n[5] 判据 4：id 注入不产生属性 / 节点')
    nav(pg, 'board')
    evil = 'x" onclick="window.__pwned=1'
    pg.evaluate("""(evil) => {
        LB.state.tasks.unshift({ id: evil, title: '注入测试', note: '', status: 'todo',
          tag: '其他', priority: '普通', startDate: '', due: '2026-10-25', createdAt: '',
          updatedAt: Date.now(), repeat: 'none' });
    }""", evil)
    rerender(pg)
    pwned = pg.evaluate("() => !!window.__pwned")
    rec('没有执行注入脚本（window.__pwned 未置位）', pwned is False, str(pwned))
    injected = pg.evaluate("""() => {
        const bad = [...document.querySelectorAll('#main *')].filter(el =>
          el.getAttribute && (String(el.getAttribute('onclick') || '').indexOf('__pwned') >= 0));
        return { bad: bad.length, injected: !!document.querySelector('[onclick*="__pwned"]') };
    }""")
    rec('DOM 里没有注入出来的 onclick 属性', injected['bad'] == 0 and injected['injected'] is False, str(injected))
    roundtrip = pg.evaluate("""(evil) => { const el = [...document.querySelectorAll('.task[data-id]')]
        .find(x => x.getAttribute('data-id') === evil); return !!el; }""", evil)
    rec('转义后属性值仍能原样读回（是转义不是丢弃）', roundtrip, str(roundtrip))
    pg.evaluate("""(evil) => { LB.state.tasks = LB.state.tasks.filter(x => x.id !== evil); }""", evil)
    rerender(pg)

    print('\n[6] 聚合入口：带墓碑的记录不显示')
    pg.evaluate("""() => {
        LB.state.tasks.unshift({ id: 'tomb_probe', title: '墓碑探针', status: 'todo', tag: '其他',
          priority: '普通', due: '2026-10-25', createdAt: '', updatedAt: Date.now(),
          deletedAt: Date.now(), repeat: 'none' });
        LB.state.habits.push({ id: 'h_tomb_probe', name: '墓碑习惯', icon: '✅', type: 'build',
          target: 1, unit: '次', color: '#2f6f5e', createdAt: '', updatedAt: Date.now(), deletedAt: Date.now() });
        LB.state.notices.unshift({ id: 'n_tomb_probe', text: '墓碑通知', time: '20:00', mode: 'daily',
          date: '', weeks: [], monthday: 1, on: true, updatedAt: Date.now(), deletedAt: Date.now() });
    }""")
    rerender(pg)
    nav(pg, 'board')
    rec('看板不显示墓碑任务', pg.locator('.task[data-id="tomb_probe"]').count() == 0)
    nav(pg, 'habits')
    rec('习惯管理列表不显示墓碑习惯', pg.locator('.habit-row', has_text='墓碑习惯').count() == 0)
    nav(pg, 'config')
    rec('自定义通知列表不显示墓碑通知', pg.locator('[data-act="notice-del"][data-id="n_tomb_probe"]').count() == 0)
    kept = pg.evaluate("""() => ({
        t: (LB.state.tasks || []).some(x => x.id === 'tomb_probe'),
        h: (LB.state.habits || []).some(x => x.id === 'h_tomb_probe'),
        n: (LB.state.notices || []).some(x => x.id === 'n_tomb_probe') })""")
    rec('三条墓碑都还留在 state 里（过滤而不是删除）', kept['t'] and kept['h'] and kept['n'], str(kept))

    print('\n[7] 控制台')
    rec('无 JS 报错', not errs, '; '.join(errs[:3]))

    ctx.close()
    br.close()

print('\n通过 %d 项，失败 %d 项' % (PASS, len(FAILS)))
for n, d in FAILS:
    print(' - %s  << %s' % (n, d))
sys.exit(1 if FAILS else 0)
