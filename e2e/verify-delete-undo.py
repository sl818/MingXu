# -*- coding: utf-8 -*-
"""删除类操作的统一保险（v249）：气泡确认 + 5s 可撤销通知。

覆盖五个代表性场景（倒数日 / 买烟记录 / 体重 / 自定义通知 / 随笔）：
每条验证「气泡弹出 → 确认删除 → 可撤销条 → 点撤销 → 实体恢复」。
永久类与警示类确认不在本范围（仍走系统 confirm，见 LANDING-BRIEF/CHANGE-MAP）。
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


def pop_info(pg):
    return pg.evaluate("""() => { const p = document.querySelector('.pop');
        return p && p.classList.contains('on')
          ? { t: (p.querySelector('.pt')||{}).textContent,
              d: (p.querySelector('.pd')||{}).textContent,
              yes: (p.querySelector('[data-pop-yes]')||{}).textContent }
          : null; }""")


def pop_yes(pg):
    # 用 DOM click：Playwright 的 scrollIntoView 会触发 window scroll，把「滚动即收起」的气泡关掉
    pg.evaluate("() => { const b = document.querySelector('.pop.on [data-pop-yes]'); if (b) b.click(); }")


def last_toast(pg):
    return pg.evaluate("""() => { const els = document.querySelectorAll('#toasts .nbar');
        const el = els[els.length-1];
        if (!el) return '';
        const k = (el.className.match(/\\b(ok|err|warn|info)\\b/) || ['', ''])[1];
        return k + '|' + (el.querySelector('.t1')||{}).textContent + '|act=' + !!el.querySelector('.act'); }""")


def undo(pg):
    pg.evaluate("() => { const b = document.querySelector('#toasts .nbar:last-child .act'); if (b) b.click(); }")


def clear_toasts(pg):
    pg.evaluate("""() => { const h = document.getElementById('toasts');
        while (h.firstChild) h.removeChild(h.firstChild); }""")


def nav(pg, key):
    pg.click('.mobile-tabbar [data-nav="%s"], [data-nav="%s"]' % (key, key) if False else
             '[data-nav="%s"] >> visible=true' % key) if False else None
    # 侧栏 / 底栏都可能命中，取第一个可见的
    locs = pg.locator('[data-nav="%s"]' % key)
    for i in range(locs.count()):
        if locs.nth(i).is_visible():
            locs.nth(i).click()
            break
    pg.wait_for_timeout(600)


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

    def create_and_delete(nav_key, new_act, fill, del_sel, gone_sel, pop_title, ok_text, rest_hint):
        """通用五步：新建 → 删除（气泡） → 确认 → 撤销 → 校验恢复"""
        nav(pg, nav_key)
        before = pg.locator(del_sel).count()
        pg.click('[data-act="%s"]' % new_act)
        pg.wait_for_timeout(500)
        fill(pg)
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(1200)
        mid = pg.locator(del_sel).count()
        rec('新建成功（%s）' % new_act, mid == before + 1, '%d → %d' % (before, mid))
        pg.locator(del_sel).last.click()
        pg.wait_for_timeout(300)
        pop = pop_info(pg)
        rec('气泡弹出且文案匹配', pop and pop['t'] == pop_title, str(pop))
        clear_toasts(pg)
        pop_yes(pg)
        pg.wait_for_timeout(600)
        rec('删除生效', pg.locator(del_sel).count() == mid - 1,
            '%d → %d' % (mid, pg.locator(del_sel).count()))
        rec('成功条带撤销动作', ok_text in last_toast(pg), last_toast(pg))
        undo(pg)
        pg.wait_for_timeout(800)
        rec('撤销后实体恢复', pg.locator(del_sel).count() == mid,
            '%d → %d' % (mid - 1, pg.locator(del_sel).count()))
        rec('恢复出「已恢复」信息条', ('info|已恢复' in last_toast(pg)) and (rest_hint in last_toast(pg)),
            last_toast(pg))

    print('\n[1] 倒数日')
    # v313 起倒数日独立成页（data-nav="countdown"），日历页只在页头留入口
    create_and_delete(
        'countdown', 'cd-new',
        lambda pg: (pg.fill('#cd-form [name="title"]', '【撤销测试】倒数日'),
                    pg.fill('#cd-form [name="date"]', '2027-01-01')),
        '[data-act="cd-del"]', '[data-act="cd-del"]',
        '删除「【撤销测试】倒数日」？', '倒数日已删除', '已恢复')

    print('\n[2] 买烟记录')
    create_and_delete(
        'quit', 'pack-new',
        lambda pg: (pg.fill('#pack-form [name="name"]', '【撤销测试】牌子'),
                    pg.fill('#pack-form [name="price"]', '25'),
                    pg.fill('#pack-form [name="size"]', '20')),
        '[data-act="pack-del"]', '[data-act="pack-del"]',
        '删除这条买烟记录？', '买烟记录已删除', '已恢复')

    print('\n[3] 体重记录')
    # 体重弹窗的日期默认今天，气泡文案带日期——单独写，不走通用模板的标题断言
    nav(pg, 'weight')
    before = pg.locator('[data-act="weight-del"]').count()
    pg.click('[data-act="weight-new"]')
    pg.wait_for_timeout(500)
    pg.fill('#weight-form [name="weight"]', '72.5')
    if pg.locator('#weight-form [name="height"]').count():
        pg.fill('#weight-form [name="height"]', '170')
    if pg.locator('#weight-form [name="age"]').count():
        pg.fill('#weight-form [name="age"]', '30')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(1200)
    mid = pg.locator('[data-act="weight-del"]').count()
    rec('体重新建成功', mid == before + 1, '%d → %d' % (before, mid))
    pg.locator('[data-act="weight-del"]').last.click()
    pg.wait_for_timeout(300)
    pop = pop_info(pg)
    rec('体重气泡弹出', pop and '体重记录' in pop['t'], str(pop))
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(600)
    rec('体重删除生效', pg.locator('[data-act="weight-del"]').count() == mid - 1)
    rec('体重成功条带撤销', '体重记录已删除' in last_toast(pg), last_toast(pg))
    undo(pg)
    pg.wait_for_timeout(800)
    rec('体重撤销恢复', pg.locator('[data-act="weight-del"]').count() == mid)
    rec('体重恢复信息条', 'info|已恢复' in last_toast(pg), last_toast(pg))

    print('\n[4] 自定义通知')
    nav(pg, 'config')
    before = pg.locator('[data-act="notice-del"]').count()
    pg.click('[data-act="notice-new"]')
    pg.wait_for_timeout(500)
    pg.fill('#notice-form [name="text"]', '【撤销测试】自定义通知内容')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(1200)
    mid = pg.locator('[data-act="notice-del"]').count()
    rec('通知新建成功', mid == before + 1, '%d → %d' % (before, mid))
    pg.locator('[data-act="notice-del"]').last.click()
    pg.wait_for_timeout(300)
    pop = pop_info(pg)
    rec('通知气泡弹出', pop and '删除这条通知' in pop['t'], str(pop))
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(600)
    rec('通知删除生效', pg.locator('[data-act="notice-del"]').count() == mid - 1)
    rec('通知成功条带撤销', '通知已删除' in last_toast(pg), last_toast(pg))
    undo(pg)
    pg.wait_for_timeout(800)
    rec('通知撤销恢复', pg.locator('[data-act="notice-del"]').count() == mid)
    rec('通知恢复信息条', 'info|已恢复' in last_toast(pg), last_toast(pg))

    print('\n[5] 随笔')
    nav(pg, 'essays')
    pg.click('[data-act="essay-new"]')
    pg.wait_for_timeout(500)
    pg.fill('#essay-form [name="title"]', '【撤销测试】随笔')
    pg.fill('#essay-form [name="text"]', '正文内容，用来验证删除与恢复。')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(1200)
    cards = pg.locator('.essay-card', has_text='【撤销测试】随笔')
    rec('随笔新建成功', cards.count() == 1, str(cards.count()))
    cards.first.click()
    pg.wait_for_timeout(600)
    pg.click('.essay-view [data-act="essay-del"]')
    pg.wait_for_timeout(300)
    pop = pop_info(pg)
    rec('随笔气泡弹出', pop and '删除这篇随笔' in pop['t'], str(pop))
    clear_toasts(pg)
    pop_yes(pg)
    pg.wait_for_timeout(600)
    rec('随笔删除生效', pg.locator('.essay-card', has_text='【撤销测试】随笔').count() == 0)
    rec('随笔成功条带撤销', '随笔已删除' in last_toast(pg), last_toast(pg))
    undo(pg)
    pg.wait_for_timeout(800)
    rec('随笔撤销恢复', pg.locator('.essay-card', has_text='【撤销测试】随笔').count() == 1)
    rec('随笔恢复信息条', 'info|已恢复' in last_toast(pg), last_toast(pg))

    print('\n[6] 清债：删一笔开销')
    nav(pg, 'money')
    # 进入「预算」子页找「记一笔开销」；子页 tab 是 data-act="subtab" data-page="money" data-tab="budget"
    sub = pg.locator('[data-act="subtab"][data-page="money"][data-tab="budget"]')
    if sub.count():
        sub.first.click()
        pg.wait_for_timeout(500)
    spend_before = pg.locator('[data-act="money-spend-del"]').count()
    btn = pg.locator('[data-act="money-spend-new"]')
    if btn.count():
        # 没有分类时开销弹窗会拒绝打开——先建一个分类预算
        btn.first.click()
        pg.wait_for_timeout(400)
        if not pg.evaluate("() => !!document.getElementById('money-spend-form')"):
            clear_toasts(pg)
            cat_new = pg.locator('[data-act="money-cat-new"]')
            if cat_new.count():
                cat_new.first.click()
                pg.wait_for_timeout(500)
                if pg.locator('#money-cat-form [name="name"]').count():
                    pg.fill('#money-cat-form [name="name"]', '【撤销测试】吃饭')
                if pg.locator('#money-cat-form [name="budget"]').count():
                    pg.fill('#money-cat-form [name="budget"]', '1500')
                pg.click('#money-cat-form button[type="submit"]')
                pg.wait_for_timeout(1000)
            pg.locator('[data-act="money-spend-new"]').first.click()
            pg.wait_for_timeout(500)
        rec('开销弹窗能打开（分类已就绪）', pg.evaluate("() => !!document.getElementById('money-spend-form')"))
        # 记一笔开销表单（#money-spend-form）：金额 / 分类 / 日期 / 备注
        for nm, v in [('amount', '88.5'), ('note', '【撤销测试】开销')]:
            if pg.locator('#money-spend-form [name="%s"]' % nm).count():
                pg.fill('#money-spend-form [name="%s"]' % nm, v)
        if pg.locator('#money-spend-form [name="catId"]').count():
            pg.select_option('#money-spend-form [name="catId"]', index=0)
        pg.click('#money-spend-form button[type="submit"]')
        pg.wait_for_timeout(1200)
        mid = pg.locator('[data-act="money-spend-del"]').count()
        rec('开销新建成功', mid == spend_before + 1, '%d → %d' % (spend_before, mid))
        pg.locator('[data-act="money-spend-del"]').last.click()
        pg.wait_for_timeout(300)
        pop = pop_info(pg)
        rec('开销气泡弹出', pop and '删除这笔开销' in pop['t'], str(pop))
        clear_toasts(pg)
        pop_yes(pg)
        pg.wait_for_timeout(600)
        rec('开销删除生效', pg.locator('[data-act="money-spend-del"]').count() == mid - 1)
        rec('开销成功条带撤销', '开销已删除' in last_toast(pg), last_toast(pg))
        undo(pg)
        pg.wait_for_timeout(800)
        rec('开销撤销恢复', pg.locator('[data-act="money-spend-del"]').count() == mid)
        rec('开销恢复信息条', 'info|已恢复' in last_toast(pg), last_toast(pg))
    else:
        rec('找到「记一笔开销」入口', False, '预算子页入口未命中，检查 subtab')

    print('\n[7] 控制台')
    rec('无 JS 报错', not errs, '; '.join(errs[:3]))

    ctx.close()
    br.close()

print('\n通过 %d 项，失败 %d 项' % (PASS, len(FAILS)))
for n, d in FAILS:
    print(' - %s  << %s' % (n, d))
sys.exit(1 if FAILS else 0)
