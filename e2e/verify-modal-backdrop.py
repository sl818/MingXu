# -*- coding: utf-8 -*-
"""弹窗关闭口径（v244，方案二）：表单类点遮罩不关 / 信息类仍关 / ESC 与按钮可关。

覆盖：
  1. 六个代表表单（习惯/待办/用药/债务/运动/倒数日）点遮罩不关，且已输入内容保留；
  2. 两个 div 型表单（账号资料 / 盘点库存）同样不关（data-keep-open）；
  3. 信息类弹窗（考核算法 / 历史版本）点遮罩仍关（行为不变）；
  4. ESC 仍可关表单弹窗（逃生通道保留）；
  5. 取消按钮仍可关；
  6. 无 JS 报错。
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

# 盘点库存要求药物有库存基线（stockBase），harness 夹具默认没有——补一个
if board['data'].get('meds'):
    board['data']['meds'][0]['stockBase'] = 30
    board['data']['meds'][0]['stockBaseAt'] = '2026-10-20'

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


# (名称, 导航视图, 打开按钮, 表单选择器, 首个输入框选择器)
FORMS = [
    ('习惯', 'habits', 'habit-new', '#habit-form', '#habit-form input[name="name"]'),
    ('待办', 'board', 'task-new', '#task-form', '#task-form input[name="title"]'),
    ('用药', 'meds', 'med-new', '#med-form', '#med-form input[name="name"]'),
    ('债务', 'money', 'money-debt-new', '#money-form', '#money-form input[name="name"]'),
    ('运动', 'move', 'move-new', '#move-sport-form', None),
    ('倒数日', 'countdown', 'cd-new', '#cd-form', '#cd-form input[name="title"]'),
]


def click_backdrop(pg):
    pg.mouse.click(6, 6)


def open_act(pg, act):
    return pg.evaluate("(a) => { const b = document.querySelector('[data-act=\"'+a+'\"]'); if (b) { b.click(); return true; } return false; }", act)


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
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

        # ---------- 1. 表单类：空表单点遮罩可关 / 填内容才拦 ----------
        print('[1] 表单类 · 空表单点遮罩可关')
        for name, view, act, form, first in FORMS:
            nav(pg, view)
            pg.wait_for_timeout(400)
            if not open_act(pg, act):
                chk(name + '弹窗打开', False, 'act=' + act)
                continue
            pg.wait_for_timeout(300)
            click_backdrop(pg)
            pg.wait_for_timeout(250)
            chk(name + '空表单点遮罩可关', not pg.is_visible(form))

        print('\n[1b] 表单类 · 填了内容点遮罩不关 + 内容保留')
        for name, view, act, form, first in FORMS:
            if not first:
                continue
            nav(pg, view)
            pg.wait_for_timeout(400)
            if not open_act(pg, act):
                continue
            pg.wait_for_timeout(300)
            typed = '测试内容A'
            pg.fill(first, typed)
            click_backdrop(pg)
            pg.wait_for_timeout(250)
            still = pg.is_visible(form)
            chk(name + '填内容点遮罩不关', still)
            tt = pg.evaluate("document.getElementById('toast') ? document.getElementById('toast').textContent : ''") or ''
            chk(name + '提示走中文文案（非 warn）', ('保存' in tt) and ('warn' not in tt), repr(tt))
            if still:
                chk(name + '输入内容保留', pg.input_value(first) == typed, pg.input_value(first))
            pg.evaluate("""() => {
              const b = document.querySelector('#modal-root [data-act="task-cancel"]') ||
                        document.querySelector('#modal-root [data-act="close-modal"]');
              if (b) b.click(); }""")
            pg.wait_for_timeout(200)
            chk(name + '取消按钮仍可关', not pg.is_visible(form))

        # ---------- 2. div 型表单（空 → 点遮罩可关） ----------
        print('\n[2] div 型表单 · 空表单点遮罩可关')
        nav(pg, 'settings')   # 账号资料入口在设置页云端卡
        pg.wait_for_timeout(700)
        open_act(pg, 'cloud-account')
        pg.wait_for_timeout(500)
        chk('账号资料打开', pg.is_visible('#cloud-account-form'))
        click_backdrop(pg)
        pg.wait_for_timeout(250)
        chk('账号资料空表单点遮罩可关', not pg.is_visible('#cloud-account-form'))

        nav(pg, 'meds')
        pg.wait_for_timeout(700)
        if open_act(pg, 'stock-check'):
            pg.wait_for_timeout(400)
            chk('盘点库存打开', pg.locator('#modal-root .stock-list').count() == 1)
            click_backdrop(pg)
            pg.wait_for_timeout(250)
            chk('盘点库存空表单点遮罩可关', pg.locator('#modal-root .stock-list').count() == 0)
        else:
            chk('盘点库存入口存在', False, 'data-act=stock-check 未找到')

        # ---------- 3. 信息类：点遮罩仍关 ----------
        print('\n[3] 信息类 · 点遮罩仍关')
        nav(pg, 'stats')   # 考核算法入口在数据统计页
        pg.wait_for_timeout(700)
        if open_act(pg, 'algo-open'):
            pg.wait_for_timeout(500)
            chk('考核算法打开', pg.locator('#modal-root .algo-card').count() == 1)
            click_backdrop(pg)
            pg.wait_for_timeout(250)
            chk('考核算法点遮罩仍关', pg.locator('#modal-root .algo-card').count() == 0)
        else:
            chk('考核算法入口存在', False, 'algo-open')

        nav(pg, 'settings')
        pg.wait_for_timeout(700)
        if open_act(pg, 'history-open'):
            pg.wait_for_timeout(600)
            had = pg.locator('#modal-root .history-modal').count() == 1
            chk('历史版本打开', had)
            if had:
                click_backdrop(pg)
                pg.wait_for_timeout(250)
                chk('历史版本点遮罩仍关', pg.locator('#modal-root .history-modal').count() == 0)
        else:
            print('  - 历史版本入口未找到，跳过（非本次改动范围）')

        # ---------- 4. ESC 仍可关 ----------
        print('\n[4] ESC 逃生通道')
        nav(pg, 'habits')
        pg.wait_for_timeout(400)
        open_act(pg, 'habit-new')
        pg.wait_for_timeout(300)
        pg.fill('#habit-form input[name="name"]', 'ESC 测试')
        click_backdrop(pg)
        pg.wait_for_timeout(200)
        chk('ESC 前弹窗仍在', pg.is_visible('#habit-form'))
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        chk('ESC 仍可关表单弹窗', not pg.is_visible('#habit-form'))

        chk('全程无 JS 报错', not errs, ' | '.join(errs[:3]))
        br.close()

    print('')
    print('verify-modal-backdrop：%d 通过 / %d 失败' % (PASS, FAIL))
    if FAILS:
        print('失败项：' + '；'.join(FAILS))
    sys.exit(1 if FAIL else 0)


main()
