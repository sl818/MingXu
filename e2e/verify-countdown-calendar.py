# -*- coding: utf-8 -*-
"""日历页里的倒数日标记（v313）。

口径：只出目标日当天（.cal-task.is-cd）—— 提前档位只决定推送，不进格子；
      通知开关（on / notify）只管通知，不影响显示；
      排在待办前面；模块关掉整块不渲染。

跑法：python e2e/verify-countdown-calendar.py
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


def cell(pg, ds):
    return pg.evaluate("""(ds) => {
        const el = document.querySelector('.cal-cell[data-date="' + ds + '"]');
        if (!el) return null;
        return {
            items: [...el.querySelectorAll('.cal-task')].map(i => ({
                t: i.textContent.trim(),
                cd: i.classList.contains('is-cd')
            })),
            more: (el.querySelector('.cal-task-more') || {}).textContent || ''
        };
    }""", ds)


def cd(id_, title, date, cat='other', **kw):
    d = {'id': id_, 'title': title, 'date': date, 'cat': cat, 'repeat': '',
         'note': '', 'time': '09:00', 'remindDays': [3, 1, 0], 'pin': False, 'on': True,
         'notify': True, 'notifyNote': '', 'notifyPlan': {'channels': ['wecom']}, 'updatedAt': 1}
    d.update(kw)
    return d


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
    pg.clock.install(time=datetime(2026, 11, 10, 10, 0, 0))

    board['data']['countdowns'] = [
        cd('e1', '考研初试', '2026-11-20', 'exam'),
        cd('e2', '妈妈生日', '1969-11-10', 'birth', repeat='yearly'),
        cd('e3', '交房验房', '2026-11-01', notify=False),
        # v315：标题里带引号和尖括号——曾经把格子的 title 属性截断，还注入了伪造标签
        cd('e4', 'A"B<C>D', '2026-11-15'),
    ]
    board['data']['modules'] = {'countdown': {'on': True, 'updatedAt': ''}}
    board['data']['tasks'] = [
        {'id': 't1', 'title': '交材料', 'note': '', 'tag': '工作', 'priority': '普通',
         'status': 'todo', 'due': '2026-11-20', 'createdAt': '2026-11-01T08:00:00Z'},
    ]

    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)
    pg.evaluate("() => document.querySelector('[data-nav=\"calendar\"]').click()")
    pg.wait_for_timeout(700)

    print('\n[1] 目标日：实心条目')
    c20 = cell(pg, '2026-11-20')
    chk('11-20 格子取到', c20 is not None)
    hit = [x for x in (c20 or {}).get('items', []) if x['cd']]
    chk('11-20 有倒数日条目', len(hit) == 1, str(c20))
    chk('条目写的是「考研初试」', hit and '考研初试' in hit[0]['t'], str(hit))
    chk('倒数日排在待办前面', (c20 or {}).get('items') and c20['items'][0]['cd'] is True, str(c20))

    print('\n[2] 提前档位不进格子（只走推送）')
    for ds, label in (('2026-11-19', '提前 1 天'), ('2026-11-17', '提前 3 天'), ('2026-11-18', '非档位')):
        c = cell(pg, ds)
        chk('%s（%s）没有倒数日标记' % (ds, label),
            not [x for x in (c or {}).get('items', []) if x['cd']], str(c))

    print('\n[3] 今天 / 已过去 / 关掉通知')
    c10 = cell(pg, '2026-11-10')
    chk('今天有生日条目', [x for x in (c10 or {}).get('items', []) if x['cd']], str(c10))
    c01 = cell(pg, '2026-11-01')
    hit01 = [x for x in (c01 or {}).get('items', []) if x['cd']]
    chk('已过去的目标日仍显示', hit01, str(c01))
    chk('关掉通知的目标日照样显示（只少一条通知）',
        hit01 and '交房验房' in hit01[0]['t'], str(hit01))

    print('\n[4] 关掉模块后整块不渲染')
    pg.evaluate("() => document.querySelector('[data-nav=\"modules\"]').click()")
    pg.wait_for_timeout(600)
    pg.click('[data-act="module-toggle"][data-key="countdown"]')
    pg.wait_for_timeout(700)
    pg.evaluate("() => document.querySelector('[data-nav=\"calendar\"]').click()")
    pg.wait_for_timeout(700)
    chk('关掉后格子里没有倒数日标记', pg.locator('.cal-task.is-cd').count() == 0,
        str(pg.locator('.cal-task.is-cd').count()))
    chk('待办还在（没被误删）', pg.locator('.cal-cell[data-date="2026-11-20"] .cal-task').count() >= 1)

    print('\n[5] 重新开启')
    pg.evaluate("() => document.querySelector('[data-nav=\"modules\"]').click()")
    pg.wait_for_timeout(600)
    pg.evaluate("() => document.querySelector('[data-act=\"module-toggle\"][data-key=\"countdown\"]').click()")
    pg.wait_for_timeout(700)
    pg.evaluate("() => document.querySelector('[data-nav=\"calendar\"]').click()")
    pg.wait_for_timeout(700)
    chk('开回来后标记恢复', pg.locator('.cal-task.is-cd').count() >= 3, str(pg.locator('.cal-task.is-cd').count()))

    print('\n[6] 标题含引号 / 尖括号不会破坏格子（v315 修复：曾未转义）')
    c15 = pg.evaluate("""(ds) => {
        const el = document.querySelector('.cal-cell[data-date="' + ds + '"]');
        if (!el) return null;
        return {
            title: el.getAttribute('title') || '',
            raw: el.outerHTML,
            text: el.textContent || '',
            tasks: el.querySelectorAll('.cal-task').length
        };
    }""", '2026-11-15')
    chk('格子的 title 里能看到完整标题', bool(c15) and 'A"B<C>D' in c15['title'],
        str(c15 and c15['title'])[:120])
    chk('★格子里没有多出被挤出来的坏文本（未转义时属性会提前闭合、标题后半截变成正文）',
        bool(c15) and 'b<c' not in c15['text'], (c15['text'][:80] if c15 else ''))
    chk('格子里只有 1 条条目（没被注出多余元素）', bool(c15) and c15['tasks'] == 1,
        str(c15 and c15['tasks']))

    print('\n[7] 无 JS 异常')
    chk('无 JS 异常', not errs, str(errs[:2]))

    print('\n===== 日历里的倒数日：%d 通过 / %d 失败 =====' % (PASS, FAIL))
    if FAILS:
        print('失败：' + ' / '.join(FAILS))
    br.close()
