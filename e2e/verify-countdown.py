# -*- coding: utf-8 -*-
"""倒数日独立页（v313）。

覆盖：导航入口 / 数值带 / 三组卡片 / 分类与配色 / 每年重复 / 置顶 / 暂停 /
进度条 / 编辑弹窗（分类·颜色·重复·置顶·删除气泡+撤销）/ 模块开关。

跑法：python e2e/verify-countdown.py
"""
import os, sys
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


def cd(id_, title, date, cat='other', repeat='', **kw):
    d = {'id': id_, 'title': title, 'date': date, 'cat': cat, 'repeat': repeat,
         'note': '', 'time': '09:00', 'remindDays': [3, 1, 0], 'pin': False, 'on': True,
         'notify': True, 'notifyNote': '', 'notifyPlan': {'channels': ['wecom']},
         'updatedAt': 1}
    d.update(kw)
    return d


def cards(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('.cd-card')].map(el => {
        const q = s => el.querySelector(s);
        const bar = q('.cd-bar i');
        const note = q('.cd-note');
        return {
            title: (q('.cd-lead b') || {}).textContent || '',
            lead: (q('.cd-lead') || {}).textContent || '',
            flag: (q('.cd-flag') || {}).textContent || '',
            num: (q('.cd-big b') || {}).textContent || '',
            unit: (q('.cd-big i') || {}).textContent || '',
            when: (q('.cd-when') || {}).textContent || '',
            tag: (q('.cd-foot-tag') || {}).textContent || '',
            note: note ? note.textContent : '',
            cat: (q('.cd-cat') || {}).textContent || '',
            cd: el.style.getPropertyValue('--cd'),
            pin: el.classList.contains('is-pin'),
            past: el.classList.contains('past'),
            bar: bar ? bar.style.width : '',
            id: el.dataset.id
        };
    })""")


def card_of(pg, title):
    for c in cards(pg):
        if c['title'] == title:
            return c
    return None


def groups(pg):
    return pg.evaluate("""() => [...document.querySelectorAll('.cd-sec')].map(s => ({
        t: s.querySelector('.cd-sec-t').textContent.replace(/\\s+/g, ' ').trim(),
        n: s.querySelectorAll('.cd-card').length
    }))""")


def open_cd(pg):
    pg.evaluate("() => { const b = document.querySelector('[data-nav=\"countdown\"]'); if (b) b.click(); }")
    pg.wait_for_timeout(600)


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
    pg.clock.install(time=datetime(2026, 11, 10, 10, 0, 0))

    board['data']['countdowns'] = [
        cd('e1', '考研初试', '2026-11-20', 'exam', start='2026-09-01', pin=True, note='考场在附中'),
        cd('e2', '妈妈生日', '1969-11-10', 'birth', repeat='yearly', note='订蛋糕'),
        cd('e3', '交房验房', '2026-11-01', 'other', start='2026-08-01'),
        cd('e4', '春节回家', '2027-02-06', 'fest', start='2026-10-01', color='#a78bd0'),
    ]
    board['data']['modules'] = {'countdown': {'on': True, 'updatedAt': ''}}

    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)

    print('\n[1] 导航入口与页面骨架')
    chk('侧栏有「倒数日」', pg.locator('.sidebar [data-nav="countdown"]').count() == 1)
    open_cd(pg)
    chk('进入倒数日页', pg.evaluate("() => document.body.dataset.view") == 'countdown')
    chk('页头有「＋ 新增倒数日」', pg.locator('.page-head [data-act="cd-new"]').count() == 1)
    chk('数值带四格', pg.locator('.stat-grid .stat-card').count() == 4)
    band = pg.evaluate("() => [...document.querySelectorAll('.stat-card')].map(c => c.textContent.replace(/\\s+/g, ' ').trim())")
    chk('最近的一个 = 10 天 · 考研初试', '10' in band[0] and '考研初试' in band[0], str(band[0]))
    chk('今天 1 / 未来 2 / 已过去 1', '1' in band[1] and '2' in band[2] and '1' in band[3], str(band))

    print('\n[2] 分组与卡片')
    g = groups(pg)
    chk('三组齐全：今天 / 未来 / 已过去', [x['t'].split(' ')[0] for x in g] == ['今天', '未来', '已过去'], str(g))
    chk('四张卡都在', len(cards(pg)) == 4)
    c1 = card_of(pg, '考研初试')
    chk('未来卡写「距离…还有」', '距离' in c1['lead'] and c1['flag'] == '还有', str(c1['lead']))
    chk('天数为 10 + 单位「天」', c1['num'] == '10' and c1['unit'] == '天', '%s/%s' % (c1['num'], c1['unit']))
    chk('日期行含年份与星期', '2026 年 11 月 20 日' in c1['when'] and '周' in c1['when'], c1['when'])
    chk('备注上卡', c1['note'] == '考场在附中', c1['note'])

    print('\n[3] 分类与配色')
    chk('考试卡分类写「考试」', c1['cat'] == '考试', c1['cat'])
    chk('考试默认蓝 #5b8ed8', c1['cd'] == '#5b8ed8', c1['cd'])
    chk('生日卡分类写「生日」', (card_of(pg, '妈妈生日') or {}).get('cat') == '生日')
    chk('自定义紫 #a78bd0 生效', (card_of(pg, '春节回家') or {}).get('cd') == '#a78bd0',
        (card_of(pg, '春节回家') or {}).get('cd'))

    print('\n[4] 每年重复与今天')
    b = card_of(pg, '妈妈生日')
    chk('当天卡显示「今天」', b['num'] == '今天', b['num'])
    chk('脚注写「每年第 58 次」', '每年第 58 次' in b['tag'], b['tag'])
    chk('当天卡在「今天」组', g[0]['t'].startswith('今天') and g[0]['n'] == 1, str(g[0]))

    print('\n[5] 已过去')
    o = card_of(pg, '交房验房')
    chk('文案写「已经过去」', o['flag'] == '已经过去', o['flag'])
    chk('天数 9 天', o['num'] == '9', o['num'])
    chk('已过去的卡没有进度条', o['bar'] == '', o['bar'])
    chk('已过去的卡加 .past', o['past'] is True)

    print('\n[6] 进度条')
    chk('未来卡有进度条', c1['bar'] != '', c1['bar'])
    pct = 0.0
    try:
        pct = float(str(c1['bar']).replace('%', '') or 0)
    except ValueError:
        pass
    chk('进度条约 88%（9/1 → 11/20 走了 70/80 天）', 80 <= pct <= 95, c1['bar'])
    chk('今天卡不画进度条', card_of(pg, '妈妈生日')['bar'] == '')

    print('\n[7] 置顶')
    chk('考研卡已置顶（左侧蓝条）', card_of(pg, '考研初试')['pin'] is True)
    fut = [c['title'] for c in cards(pg) if c['title'] in ('考研初试', '春节回家')]
    chk('置顶排在组内第一', fut[0] == '考研初试', str(fut))
    pg.evaluate("""() => {
        const el = [...document.querySelectorAll('.cd-card')].find(c => c.textContent.includes('春节回家'));
        el.querySelector('[data-act="cd-pin"]').click();
    }""")
    pg.wait_for_timeout(500)
    chk('春节卡获得 .is-pin', card_of(pg, '春节回家')['pin'] is True)
    fut2 = [c['title'] for c in cards(pg) if c['title'] in ('考研初试', '春节回家')]
    chk('两个都置顶时仍按天数（10 天在前）', fut2[0] == '考研初试', str(fut2))

    print('\n[8] 暂停提醒')
    pg.evaluate("""() => {
        const el = [...document.querySelectorAll('.cd-card')].find(c => c.textContent.includes('春节回家'));
        el.querySelector('[data-act="cd-toggle"]').click();
    }""")
    pg.wait_for_timeout(500)
    x = card_of(pg, '春节回家')
    chk('脚注写「提醒已暂停」', '提醒已暂停' in x['tag'], x['tag'])
    chk('暂停不影响天数', x['num'] == '88', x['num'])

    print('\n[9] 新增：分类 + 取色器')
    pg.click('.page-head [data-act="cd-new"]')
    pg.wait_for_timeout(400)
    pg.fill('#cd-form input[name="title"]', '取色测试')
    pg.fill('#cd-form input[name="date"]', '2026-12-01')
    chk('弹窗有 5 个分类档位', pg.locator('#cd-form [data-row="cat"] .cd-rd').count() == 5)
    chk('弹窗有 7 个色点（6 预设 + 自定义）', pg.locator('#cd-form .cd-sw').count() == 7)
    chk('弹窗有 2 个重复档位', pg.locator('#cd-form [data-row="rep"] .cd-rd').count() == 2)
    pg.click('#cd-form [data-row="cat"] [data-k="fest"]')
    pg.wait_for_timeout(150)
    chk('选「节日」后默认色变绿',
        pg.evaluate("() => document.querySelector('#cd-form [name=color]').value") == '#59a878')
    pg.click('#cd-form .cd-sw[data-color="#a78bd0"]')
    pg.wait_for_timeout(150)
    chk('点紫色色点写进取色器',
        pg.evaluate("() => document.querySelector('#cd-form [name=color]').value") == '#a78bd0')
    chk('只有 1 个色点是选中态', pg.locator('#cd-form .cd-sw.on').count() == 1)
    pg.click('#cd-form button[type="submit"]')
    pg.wait_for_timeout(800)
    n = card_of(pg, '取色测试')
    chk('新卡出现', n is not None)
    chk('新卡用紫色', (n or {}).get('cd') == '#a78bd0', str(n and n['cd']))
    chk('新卡在「未来」组', groups(pg)[1]['t'].startswith('未来'))

    print('\n[10] 编辑回填')
    pg.evaluate("""() => {
        const el = [...document.querySelectorAll('.cd-card')].find(c => c.textContent.includes('妈妈生日'));
        el.querySelector('[data-act="cd-edit"]').click();
    }""")
    pg.wait_for_timeout(400)
    chk('回填「每年重复」',
        pg.evaluate("() => document.querySelector('#cd-form [data-row=rep] .cd-rd.on').dataset.v") == 'yearly')
    chk('回填置顶开关',
        pg.evaluate("() => !!document.querySelector('#cd-form [data-role=pin-switch]')"))
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(300)

    print('\n[11] 删除：气泡确认 + 撤销')
    pg.evaluate("""() => {
        const el = [...document.querySelectorAll('.cd-card')].find(c => c.textContent.includes('取色测试'));
        el.querySelector('[data-act="cd-edit"]').click();
    }""")
    pg.wait_for_timeout(400)
    chk('编辑态有删除按钮', pg.locator('#cd-form [data-act="cd-del"]').count() == 1)
    pg.click('#cd-form [data-act="cd-del"]')
    pg.wait_for_timeout(350)
    chk('弹出气泡确认', pg.locator('.pop.on').count() == 1)
    chk('气泡写明删的是哪条', '取色测试' in (pg.locator('.pop.on .pt').text_content() or ''), '')
    pg.click('.pop.on [data-pop-yes]')
    pg.wait_for_timeout(600)
    chk('卡片已删除', card_of(pg, '取色测试') is None)
    chk('弹窗已关闭', pg.locator('#cd-form').count() == 0)
    chk('通知条给出撤销', pg.locator('#toasts .nbar .act').count() == 1)
    pg.click('#toasts .nbar .act')
    pg.wait_for_timeout(600)
    chk('撤销后卡片回到原位', card_of(pg, '取色测试') is not None)

    print('\n[12] 模块开关')
    pg.evaluate("() => document.querySelector('[data-nav=\"modules\"]').click()")
    pg.wait_for_timeout(600)
    chk('模块页有倒数日一行',
        pg.evaluate("() => [...document.querySelectorAll('.mdl-row')].filter(r => r.textContent.includes('倒数日')).length") == 1)
    pg.click('[data-act="module-toggle"][data-key="countdown"]')
    pg.wait_for_timeout(700)
    chk('关掉后侧栏无入口', pg.locator('.sidebar [data-nav="countdown"]').count() == 0)
    pg.evaluate("() => document.querySelector('[data-act=\"module-toggle\"][data-key=\"countdown\"]').click()")
    pg.wait_for_timeout(700)
    chk('重新开启后入口回来', pg.locator('.sidebar [data-nav="countdown"]').count() == 1)

    print('\n[13] 弹窗里的置顶开关（v315 修复：原先点不动）')
    pg.evaluate("() => document.querySelector('[data-nav=\"countdown\"]').click()")
    pg.wait_for_timeout(700)
    pg.click('.page-head [data-act="cd-new"]')
    pg.wait_for_timeout(500)
    chk('弹窗有置顶开关', pg.locator('#cd-form [data-role="pin-switch"]').count() == 1)
    pin_cls0 = pg.locator('#cd-form [data-role="pin-switch"]').get_attribute('class') or ''
    chk('新条目默认不置顶', 'on' not in pin_cls0, pin_cls0)
    pg.click('#cd-form [data-role="pin-switch"]')
    pg.wait_for_timeout(250)
    pin_cls1 = pg.locator('#cd-form [data-role="pin-switch"]').get_attribute('class') or ''
    chk('★点一下开关变成开启态', 'on' in pin_cls1, pin_cls1)
    pg.fill('#cd-form input[name="title"]', '置顶测试')
    pg.fill('#cd-form input[name="date"]', '2026-12-02')
    pg.click('#cd-form button[type="submit"]')
    pg.wait_for_timeout(800)
    chk('★保存后卡片带置顶态', (card_of(pg, '置顶测试') or {}).get('pin') is True,
        str(card_of(pg, '置顶测试')))

    print('\n[14] 无 JS 异常')
    chk('桌面无 JS 异常', not errs, str(errs[:2]))

    print('\n===== 倒数日独立页：%d 通过 / %d 失败 =====' % (PASS, FAIL))
    if FAILS:
        print('失败：' + ' / '.join(FAILS))
    br.close()
