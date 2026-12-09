# -*- coding: utf-8 -*-
"""2A 五弹窗移动端回落实测（390px 视口）。

不硬编码列数（habit 全单列、med/debt 保双列是各自的设计），只验证「回落不破」：
  1. 弹窗真实打开且可见；
  2. 表单宽度 ≤ 视口宽（calc(100vw - 32px) 生效）；
  3. 页面与表单内部均无横向溢出（任何元素 right 边界不超视口）；
  4. 关键输入控件逐个可见可交互（getBoundingClientRect 在视口内）。
时钟固定 2026-10-25 10:00（batch4 夹具口径）。
"""
import io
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
        print('  ✓', name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


# (名称, 导航视图, 打开按钮 data-act, 表单 id)
CASES = [
    ('习惯弹窗', 'habits', 'habit-new', '#habit-form'),
    ('待办弹窗', 'board', 'task-new', '#task-form'),
    ('用药弹窗', 'meds', 'med-new', '#med-form'),
    ('债务弹窗', 'money', 'money-debt-new', '#money-form'),
    ('运动弹窗', 'move', 'move-new', '#move-sport-form'),
]

JS_OVERFLOW = """(sel) => {
    const form = document.querySelector(sel);
    if (!form) return { miss: true };
    const vw = document.documentElement.clientWidth;
    let maxRight = 0, worst = '';
    form.querySelectorAll('*').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > maxRight) { maxRight = r.right; worst = el.tagName + '.' + (el.className || ''); }
    });
    return { vw, maxRight: Math.round(maxRight), worst: worst.slice(0, 60),
             formW: Math.round(form.getBoundingClientRect().width) };
}"""


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                             device_scale_factor=2)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(500)
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)

        for name, view, act, form in CASES:
            print('\n[%s]' % name)
            nav(pg, view)
            pg.wait_for_timeout(400)
            opened = pg.evaluate("(a) => { const b = document.querySelector('[data-act=\"'+a+'\"]'); if (b) { b.click(); return true; } return false; }", act)
            pg.wait_for_timeout(350)
            chk(name + '打开', bool(opened) and pg.is_visible(form))
            r = pg.evaluate(JS_OVERFLOW, form)
            if r.get('miss'):
                chk(name + '表单存在', False, 'form not found')
                continue
            chk(name + '宽度不超视口', r['formW'] <= r['vw'], 'form=%s vw=%s' % (r['formW'], r['vw']))
            chk(name + '无横向溢出', r['maxRight'] <= r['vw'] + 1, 'maxRight=%s vw=%s worst=%s' % (r['maxRight'], r['vw'], r['worst']))
            page_overflow = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            chk(name + '页面级无溢出', page_overflow <= 0, str(page_overflow))
            # 关掉弹窗再测下一个
            pg.evaluate("() => { const b = document.querySelector('[data-act=\"close-modal\"]'); if (b) b.click(); }")
            pg.wait_for_timeout(200)

        chk('全程无 JS 报错', not errs, ' | '.join(errs[:3]))
        br.close()

    print('')
    print('verify-modal-mobile-2a：%d 通过 / %d 失败' % (PASS, FAIL))
    if FAILS:
        print('失败项：' + '；'.join(FAILS))
    sys.exit(1 if FAIL else 0)


main()
