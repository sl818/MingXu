# -*- coding: utf-8 -*-
"""待办抽屉（S2）：外壳 / 新建拦截 / dtp / 保存 / 脏拦截 / 删除撤销 / 徽章 / 状态文案。

铁律背景：#task-form、全部 name、全部 data-act 必须原样保留；
本脚本既验证新交互（dtp、气泡、撤销），也验证旧入口没被换壳弄断。
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
head = io.open(os.path.join(ROOT, 'e2e', 'verify-batch4.py'), encoding='utf-8').read()
head = head.split('with sync_playwright() as p:')[0]
sys.argv = [sys.argv[0]]
exec(head)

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


def drawer(pg):
    return pg.evaluate("""() => {
        const f = document.getElementById('task-form');
        if (!f) return null;
        const dw = f.closest('.dw');
        const val = n => { const el = f.querySelector('[name="' + n + '"]'); return el ? el.value : null; };
        const prio = f.querySelector('select[name="priority"]');
        const st = f.querySelector('select[name="status"]');
        return {
          dw: !!dw,
          z: dw ? getComputedStyle(dw).zIndex : '',
          width: dw ? Math.round(dw.getBoundingClientRect().width) : 0,
          isNew: f.dataset.isNew,
          title: val('title'), startDate: val('startDate'), startTime: val('startTime'),
          due: val('due'), dueTime: val('dueTime'),
          prioOpts: prio ? Array.from(prio.options).map(o => o.value) : [],
          prioSel: prio ? prio.value : '',
          statusText: st ? st.options[st.selectedIndex].text : '',
          dtpOpen: !!document.querySelector('.dtp.on'),
          firstSlot: (function () {
            const b = document.querySelector('.dtp.on .dtp-tl button');
            return b ? b.textContent : '';
          })()
        };
    }""")


def clear_toasts(pg):
    pg.evaluate("""() => { const h = document.getElementById('toasts');
        while (h.firstChild) h.removeChild(h.firstChild); }""")


def last_toast(pg):
    return pg.evaluate("""() => { const h = document.getElementById('toasts');
        const el = h.lastElementChild;
        if (!el) return '';
        const k = (el.className.match(/\\b(ok|err|warn|info)\\b/) || ['', ''])[1];
        return k + '|' + (el.querySelector('.t1') || {}).textContent; }""")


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
    pg.click('[data-nav="board"]')
    pg.wait_for_timeout(600)

    print('\n[1] 新建抽屉：外壳与字段')
    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(600)
    d = drawer(pg)
    rec('#task-form 在 .dw 里', d and d['dw'], str(d))
    rec('抽屉层级 810（低于通知条 900）', d and d['z'] == '810', str(d and d['z']))
    rec('新建/编辑抽屉宽 720（v279 单列专注）', d and d['width'] == 720, str(d and d['width']))
    rec('新建态标记', d and d['isNew'] == '1', str(d and d['isNew']))
    rec('优先级四档齐全', d and d['prioOpts'] == ['普通', '中等', '紧急', '非常紧急'], str(d and d['prioOpts']))
    rec('新建默认优先级 = 普通（陛下定）', d and d['prioSel'] == '普通', str(d and d['prioSel']))
    rec('状态文案 = 未开始（key 仍是 todo）', d and d['statusText'] == '未开始', str(d and d['statusText']))
    rec('开始日期默认今天', d and d['startDate'] == d['due'], '%s / %s' % (d and d['startDate'], d and d['due']))

    print('\n[2] 新建态 · 空表单点遮罩/ESC/✕ 可关')
    clear_toasts(pg)
    pg.mouse.click(300, 450)   # 遮罩
    pg.wait_for_timeout(400)
    rec('空表单点遮罩可关', drawer(pg) is None)

    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(400)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    rec('空表单 ESC 可关', drawer(pg) is None)

    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(400)
    pg.click('.dw .dw-x')
    pg.wait_for_timeout(300)
    rec('空表单点 ✕ 可关', drawer(pg) is None)

    print('\n[2b] 新建态 · 填了内容点遮罩不关 + 提示')
    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(400)
    pg.fill('#task-form input[name="title"]', '有内容的新任务')
    clear_toasts(pg)
    pg.mouse.click(300, 450)   # 遮罩
    pg.wait_for_timeout(400)
    rec('填了内容点遮罩不关', drawer(pg) is not None)
    rec('拦截提示走右上角通知条', 'warn|新任务还没保存' in last_toast(pg), last_toast(pg))
    clear_toasts(pg)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    rec('填了内容 ESC 也不关', drawer(pg) is not None)
    # 取消 = 明确放弃：直接关（预览定稿），并出「已放弃新建」信息条
    clear_toasts(pg)
    pg.click('#task-form [data-act="task-cancel"]')
    pg.wait_for_timeout(400)
    rec('新建态点取消直接关（明确放弃）', drawer(pg) is None)
    rec('放弃时有信息条', 'info|已放弃新建' in last_toast(pg), last_toast(pg))

    print('\n[3] 日期范围面板（v286）')
    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(500)
    pg.click('#task-form [data-dtp="range"]')
    pg.wait_for_timeout(400)
    d = drawer(pg)
    rec('.dtp 打开', d and d['dtpOpen'])

    # 时间自动填充：下一个半小时整点，且晚于当前时刻
    fill = pg.evaluate("""() => { const el = document.querySelector('.dtp.on [data-dtp-time]');
        const n = new Date();
        return { v: el ? el.value : '', now: n.getHours() * 60 + n.getMinutes() }; }""")
    v = fill['v']
    ok_fill = len(v) == 5 and v[-2:] in ('00', '30') and (int(v[:2]) * 60 + int(v[3:])) > fill['now']
    rec('时间自动填下一个半小时整点', ok_fill, '%s (now %d)' % (v, fill['now']))

    # 当月 10 号 → 15 号
    d1, d2 = pg.evaluate("""() => { const p = n => ('0' + n).slice(-2);
        const t = new Date(); const y = t.getFullYear(), m = t.getMonth() + 1;
        return [y + '-' + p(m) + '-10', y + '-' + p(m) + '-15']; }""")
    pg.click('.dtp-grid [data-day="%s"]' % d1)
    pg.wait_for_timeout(200)
    pg.click('.dtp-grid [data-day="%s"]' % d2)
    pg.wait_for_timeout(250)
    rng = pg.evaluate("""() => ({ s: !!document.querySelector('.dtp-grid .rng-s'),
        e: !!document.querySelector('.dtp-grid .rng-e'),
        i: document.querySelectorAll('.dtp-grid .rng-in').length })""")
    rec('区间两端 + 中间高亮', rng['s'] and rng['e'] and rng['i'] >= 3, str(rng))

    # 逆序：第三次点击重开起点（15 号），再点 10 号 → 提示并转成新起点，不成区间
    clear_toasts(pg)
    pg.click('.dtp-grid [data-day="%s"]' % d2)
    pg.wait_for_timeout(200)
    pg.click('.dtp-grid [data-day="%s"]' % d1)
    pg.wait_for_timeout(250)
    rng2 = pg.evaluate("""() => ({ s: !!document.querySelector('.dtp-grid .rng-s'),
        e: !!document.querySelector('.dtp-grid .rng-e'),
        i: document.querySelectorAll('.dtp-grid .rng-in').length })""")
    rec('逆序不成立区间（无截止、无中间段）', (not rng2['e']) and rng2['i'] == 0, str(rng2))
    rec('逆序走右上角警告', 'warn|截止日不能早于开始日' in last_toast(pg), last_toast(pg))

    # 逆序点击已把 10 号转成新起点，再点 15 号即得 10 → 15
    pg.click('.dtp-grid [data-day="%s"]' % d2)
    pg.wait_for_timeout(200)
    pg.click('.dtp.on [data-dtp-ok]')
    pg.wait_for_timeout(300)
    d = drawer(pg)
    rec('确定后面板收起', not d['dtpOpen'])
    rec('四个隐藏字段落值', d['startDate'] == d1 and d['due'] == d2 and bool(d['startTime']),
        '%s/%s/%s' % (d['startDate'], d['due'], d['startTime']))
    rec('字段按钮显示区间', '→' in pg.locator('#task-form [data-dtp="range"] .v').inner_text(),
        pg.locator('#task-form [data-dtp="range"] .v').inner_text())

    # 清除：四个字段一起空
    pg.click('#task-form [data-dtp="range"]')
    pg.wait_for_timeout(300)
    pg.click('.dtp.on [data-dtp-clear]')
    pg.wait_for_timeout(300)
    d = drawer(pg)
    rec('清除后四个字段为空',
        d['startDate'] == '' and d['startTime'] == '' and d['due'] == '' and d['dueTime'] == '',
        '%s/%s/%s/%s' % (d['startDate'], d['startTime'], d['due'], d['dueTime']))

    # 单日模式：只写一端
    pg.click('#task-form [data-dtp="range"]')
    pg.wait_for_timeout(300)
    rec('空值打开默认范围模式', pg.locator('.dtp.on [data-dtp-mode]').inner_text() == '切换为单日',
        pg.locator('.dtp.on [data-dtp-mode]').inner_text())
    pg.click('.dtp.on [data-dtp-mode]')
    pg.wait_for_timeout(200)
    rec('模式切换为范围', pg.locator('.dtp.on [data-dtp-mode]').inner_text() == '切换为范围')
    pg.click('.dtp-grid [data-day="%s"]' % d1)
    pg.wait_for_timeout(200)
    pg.click('.dtp.on [data-dtp-ok]')
    pg.wait_for_timeout(300)
    d = drawer(pg)
    rec('单日只写开始、截止留空', d['startDate'] == d1 and d['due'] == '',
        '%s/%s' % (d['startDate'], d['due']))

    # 通知时间自动跟随开始时间
    nt_before = pg.evaluate("() => document.querySelector('#task-form [name=\"notifyTime\"]').value")
    pg.click('#task-form [data-dtp="range"]')
    pg.wait_for_timeout(300)
    pg.click('.dtp.on [data-dtp-time]')
    pg.wait_for_timeout(250)
    pg.click('.dtp.on .dtp-tl button:nth-child(3)')
    pg.wait_for_timeout(200)
    pg.click('.dtp.on [data-dtp-ok]')
    pg.wait_for_timeout(300)
    nt_after = pg.evaluate("() => document.querySelector('#task-form [name=\"notifyTime\"]').value")
    st_now = drawer(pg)['startTime']
    rec('没动过通知时间时自动跟随开始时间', nt_before != st_now and nt_after == st_now,
        '%s → %s (开始 %s)' % (nt_before, nt_after, st_now))

    print('\n[4] 保存：新任务落卡')
    pg.fill('#task-form .tk-title', '【抽屉测试】写季度总结')
    pg.fill('#task-form .tk-note', '先写 **大纲**，再填内容')
    pg.click('#task-form button[type="submit"]')
    pg.wait_for_timeout(1400)
    detail = pg.evaluate("""() => { const dw = document.getElementById('task-drawer');
        return dw ? { form: !!document.getElementById('task-form'),
                      hd: (dw.querySelector('.dw-hd b')||{}).textContent,
                      md: !!dw.querySelector('.note-box.md'),
                      ft: Array.from(dw.querySelectorAll('.dw-ft .btn')).map(b => b.textContent.trim()) } : null; }""")
    rec('保存后回详情视图（预览定稿）', detail and not detail['form'] and detail['hd'] == '【抽屉测试】写季度总结', str(detail))
    rec('详情底栏是 编辑/标为完成/删除/关闭', detail and detail['ft'] == ['编辑', '标为完成', '删除任务', '关闭'], str(detail and detail['ft']))
    card = pg.locator('.task', has_text='【抽屉测试】写季度总结')
    rec('卡片出现在看板', card.count() == 1, str(card.count()))
    rec('卡片优先级徽章显示「普通」', '普通' in card.first.locator('.prio').inner_text(),
        card.first.locator('.prio').inner_text())
    rec('卡片备注走行内渲染（strong）', '<strong' in card.first.locator('p').inner_html(),
        card.first.locator('p').inner_html()[:80])
    rec('卡片上有垃圾桶删除键', card.first.locator('.icon-btn.del').count() == 1)
    rec('详情里任务描述按块级渲染', detail and detail['md'])
    # 详情底栏「编辑」进表单，核对落库值回填（state 在 IIFE 里读不到——查表单）
    pg.click('#task-drawer [data-act="task-edit"]')
    pg.wait_for_timeout(600)
    d = drawer(pg)
    rec('落库值回填：优先级 普通 / startDate 已存 / dueTime 未设为空',
        d['prioSel'] == '普通' and bool(d['startDate']) and d['dueTime'] == '',
        str({k: d[k] for k in ('prioSel', 'startDate', 'dueTime')}))
    rec('备注回填原 Markdown 源文', '大纲' in pg.locator('#task-form .tk-note').input_value(),
        pg.locator('#task-form .tk-note').input_value()[:40])
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)

    print('\n[5] 编辑态：脏拦截与保存')
    pg.locator('.task', has_text='【抽屉测试】写季度总结').first.click()
    pg.wait_for_timeout(600)
    rec('点卡片默认进详情（不出表单）',
        pg.evaluate("() => !!document.getElementById('task-drawer') && !document.getElementById('task-form')"))
    pg.click('#task-drawer [data-act="task-edit"]')
    pg.wait_for_timeout(600)
    d = drawer(pg)
    rec('详情「编辑」进编辑表单', d is not None and d['isNew'] == '0', str(d and d['isNew']))
    clear_toasts(pg)
    pg.fill('#task-form .tk-title', '【抽屉测试】写季度总结（改）')
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    rec('有未保存修改时 ESC 不关', drawer(pg) is not None)
    rec('脏拦截提示出现', 'warn|有未保存的修改' in last_toast(pg), last_toast(pg))
    pg.click('#task-form button[type="submit"]')
    pg.wait_for_timeout(1400)
    rec('保存后回详情且标题已改',
        pg.evaluate("() => { const dw = document.getElementById('task-drawer');"
                    " return dw && !document.getElementById('task-form') &&"
                    " (dw.querySelector('.dw-hd b')||{}).textContent === '【抽屉测试】写季度总结（改）'; }"))
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    # 干净态：详情 ESC 直接关；进编辑不动任何字段再 ESC 也直接关
    pg.locator('.task', has_text='写季度总结（改）').first.click()
    pg.wait_for_timeout(600)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    rec('详情态 ESC 直接关', drawer(pg) is None)
    pg.locator('.task', has_text='写季度总结（改）').first.click()
    pg.wait_for_timeout(500)
    pg.click('#task-drawer [data-act="task-edit"]')
    pg.wait_for_timeout(500)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    rec('编辑态没改动时 ESC 直接关', drawer(pg) is None)

    print('\n[6] 删除 + 撤销（抽屉内）')
    pg.locator('.task', has_text='写季度总结（改）').first.click()
    pg.wait_for_timeout(600)
    pg.click('#task-drawer [data-act="task-del"]')
    pg.wait_for_timeout(300)
    pop = pg.evaluate("() => { const p = document.querySelector('.pop');"
                      " return p ? {on: p.classList.contains('on'),"
                      " t: (p.querySelector('.pt')||{}).textContent,"
                      " d: (p.querySelector('.pd')||{}).textContent} : null; }")
    rec('气泡确认弹出且文案正确', pop and pop['on'] and pop['t'] == '删除这个任务？' and pop['d'] == '删除后不可恢复。', str(pop))
    pg.click('.pop [data-pop-yes]')
    pg.wait_for_timeout(500)
    rec('删除后卡片消失', pg.locator('.task', has_text='写季度总结（改）').count() == 0)
    nbar = pg.evaluate("""() => { const el = document.querySelector('#toasts .nbar.ok:last-child');
        return el ? {t: (el.querySelector('.t1')||{}).textContent, act: !!el.querySelector('.act')} : null; }""")
    rec('删除成功条带「撤销」动作', nbar and nbar['t'] == '任务已删除' and nbar['act'], str(nbar))
    pg.click('#toasts .nbar .act')
    pg.wait_for_timeout(700)
    rec('撤销后卡片回到原列', pg.locator('.task', has_text='写季度总结（改）').count() == 1)
    info = pg.evaluate("""() => { const els = document.querySelectorAll('#toasts .nbar');
        const el = els[els.length-1];
        if (!el) return '';
        const k = (el.className.match(/\\b(ok|err|warn|info)\\b/) || ['', ''])[1];
        return k + '|' + (el.querySelector('.t1')||{}).textContent; }""")
    rec('恢复后出「已恢复」信息条', 'info|已恢复' in info, info)

    print('\n[7] 看板卡片删除键 + 撤销')
    card2 = pg.locator('.task', has_text='写季度总结（改）').first
    card2.locator('.icon-btn.del').click()
    pg.wait_for_timeout(300)
    rec('卡片删除键弹同一个气泡', pg.evaluate("() => !!document.querySelector('.pop.on')"))
    pg.click('.pop [data-pop-yes]')
    pg.wait_for_timeout(500)
    rec('删除生效', pg.locator('.task', has_text='写季度总结（改）').count() == 0)
    pg.wait_for_timeout(5200)   # 等 5s 撤销窗口过去，任务真删
    rec('撤销窗口过后不复活', pg.locator('.task', has_text='写季度总结（改）').count() == 0)

    print('\n[8] Markdown：编辑预览与归档只读')
    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(500)
    pg.fill('#task-form .tk-title', '【MD 测试】任务')
    pg.fill('#task-form .tk-note', '# 标题一\n- 清单项')
    pg.click('#task-form [data-act="task-md-toggle"]')
    pg.wait_for_timeout(300)
    md = pg.evaluate("""() => { const pv = document.getElementById('task-md-preview');
        const ta = document.querySelector('#task-form [name=\"note\"]');
        return {hidden: pv.hasAttribute('hidden'), html: pv.innerHTML,
                taHidden: ta.parentNode.hasAttribute('hidden')}; }""")
    rec('预览渲染块级 Markdown', '<h1>' in md['html'] and '<li>' in md['html'], md['html'][:80])
    rec('预览时 textarea 隐藏', md['taHidden'])
    pg.click('#task-form [data-act="task-md-toggle"]')
    pg.wait_for_timeout(200)
    rec('切回编辑态 textarea 回来', not pg.evaluate(
        "() => document.querySelector('#task-form [name=\"note\"]').parentNode.hasAttribute('hidden')"))
    pg.click('#task-form button[type="submit"]')
    pg.wait_for_timeout(1200)
    t3 = pg.locator('.task', has_text='【MD 测试】任务').first
    t3.evaluate("el => el.querySelector('[data-act=\"task-archive\"]').click()") if t3.locator('[data-act="task-archive"]').count() else None
    if t3.locator('[data-act="task-archive"]').count():
        pg.wait_for_timeout(600)
        pg.click('[data-act="archive-open"]')
        pg.wait_for_timeout(500)
        pg.locator('.bup-row, .archive-row, [data-act="task-arch-view"]').first.click()
        pg.wait_for_timeout(400)
        tv = pg.evaluate("""() => { const el = document.querySelector('.tv-note.md');
            return el ? el.innerHTML.slice(0, 120) : null; }""")
        rec('归档只读弹窗按块级渲染', tv and '<h1>' in tv, str(tv))
        pg.keyboard.press('Escape')

    print('\n[9] 看板列标题与杂项')
    heads = pg.evaluate("""() => Array.from(document.querySelectorAll('.board .col-head, .board h3'))
        .map(e => e.textContent.trim())""")
    rec('看板第一列标题 = 未开始', any('未开始' in h for h in heads), str(heads[:4]))

    print('\n[10] 手机 390：抽屉全宽')
    mctx = br.new_context(viewport={'width': 390, 'height': 844})
    mpg = mctx.new_page()
    mpg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    mpg.wait_for_timeout(700)
    mpg.click('[data-act="cloud-login"]')
    mpg.wait_for_timeout(400)
    mpg.fill('input[name="email"]', 'test@example.com')
    mpg.fill('input[name="password"]', 'test@example.com')
    mpg.click('form.modal-card button[type="submit"]')
    mpg.wait_for_timeout(2600)
    mpg.click('.mobile-tabbar [data-nav="board"]')
    mpg.wait_for_timeout(500)
    mpg.click('[data-act="task-new"]')
    mpg.wait_for_timeout(600)
    mw = mpg.evaluate("() => Math.round(document.querySelector('.dw').getBoundingClientRect().width)")
    rec('手机上抽屉全宽（390）', mw == 390, str(mw))
    mctx.close()

    print('\n[11] 控制台')
    rec('无 JS 报错', not errs, '; '.join(errs[:3]))

    ctx.close()
    br.close()

print('\n通过 %d 项，失败 %d 项' % (PASS, len(FAILS)))
for n, d in FAILS:
    print(' - %s  << %s' % (n, d))
sys.exit(1 if FAILS else 0)
