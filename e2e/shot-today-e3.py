# -*- coding: utf-8 -*-
"""阶段 4 批 E3 · 今日页视觉落地（裁定 A2 保留范围 + B2 动效）前后取证（不入闸门）。

范围：天气卡 / 编辑面板 / 时钟已跳过（保留原版），本脚本只拍保留区块：
      hero、section-head（打卡/待办）、常驻/习惯卡、待办纸、快速添加、本周与心情、空态、补记、自定义布局。
用法（解释器必须写完整路径）：
    python e2e/shot-today-e3.py --tag before
    python e2e/shot-today-e3.py --tag after
产物（e2e/shots/ 已被 .gitignore 忽略，不入库）：
    e2e/shots/e3/<tag>/<state>-<theme>-<viewport>.jpg   5 态 × 2 主题 × 2 视口 = 20 张
    e2e/shots/e3/<tag>/meta.json
★ before（开工 HEAD）与 after 必须用同一版脚本拍。
"""
import argparse
import copy
import json
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
OUT_ROOT = os.path.join(ROOT, 'e2e', 'shots', 'e3')
_ARGV = sys.argv[1:]
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403
sys.argv = [sys.argv[0]] + _ARGV
from playwright.sync_api import sync_playwright  # noqa: E402

CLOCK = datetime(2026, 10, 25, 10, 0, 0)
THEMES = ['light', 'dark']
STATES = ['default', 'empty', 'backfill', 'edit', 'custom']
VIEWPORTS = [('desktop', 1360, 900), ('mobile', 390, 844)]
LAUNCH_ARGS = ['--disable-lcd-text', '--font-render-hinting=none',
               '--disable-font-subpixel-positioning', '--disable-gpu',
               '--hide-scrollbars', '--disable-threaded-animation']
BASE = copy.deepcopy(board['data'])


def m_empty(d):
    d['habits'] = []
    d['checks'] = {}
    d['moods'] = {}
    d['tasks'] = []
    d['meds'] = []
    d['doses'] = {}
    d['events'] = []
    d['essays'] = []


def m_custom(d):
    d['todayLayout'] = {'hidden': [], 'order': [], 'size': {'hero': 'wide'}, 'span': {'hero': 2}}
    d['todayLayoutAt'] = 1700000000000


def login(pg):
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)


def capture(tag):
    out = os.path.join(OUT_ROOT, tag)
    os.makedirs(out, exist_ok=True)
    meta = {'clock': CLOCK.isoformat(), 'states': STATES, 'themes': THEMES,
            'viewports': [v[0] for v in VIEWPORTS], 'files': []}
    errors = []
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True, args=LAUNCH_ARGS)
        for state in STATES:
            for theme in THEMES:
                board['data'] = copy.deepcopy(BASE)
                if state == 'empty':
                    m_empty(board['data'])
                elif state == 'custom':
                    m_custom(board['data'])
                ctx = br.new_context(viewport={'width': 1360, 'height': 900})
                ctx.add_init_script(
                    "try{localStorage.setItem('lifeboard.theme.mode',%r);"
                    "localStorage.setItem('lifeboard.layout','top');"
                    "localStorage.removeItem('lifeboard.weather.v1');"
                    "localStorage.removeItem('lifeboard.weather.cache.v1');}catch(e){}" % theme)
                pg = ctx.new_page()
                pg.on('pageerror', lambda e: errors.append(str(e)[:160]))
                pg.clock.install(time=CLOCK)
                pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
                login(pg)
                if state == 'backfill':
                    pg.click('[data-act="date-shift"][data-delta="-1"]')
                    pg.wait_for_timeout(320)
                elif state == 'edit':
                    pg.click('[data-act="today-edit"]')
                    pg.wait_for_timeout(320)
                pg.wait_for_timeout(420)   # 等入场动画（200ms）走完
                for vp, w, h in VIEWPORTS:
                    pg.set_viewport_size({'width': w, 'height': h})
                    pg.evaluate("""() => {
                      const b = document.querySelector('.hero-nc-badge'); if (b) b.remove();
                      const sb = document.getElementById('shell-badge'); if (sb) sb.remove();
                      const ts = document.getElementById('toasts'); if (ts) ts.innerHTML = '';
                    }""")
                    pg.mouse.move(1, 1)
                    pg.wait_for_timeout(240)
                    fn = '%s-%s-%s.jpg' % (state, theme, vp)
                    pg.screenshot(path=os.path.join(out, fn), full_page=True,
                                  type='jpeg', quality=82)
                    meta['files'].append(fn)
                ctx.close()
        br.close()
    with open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print('captured %d states x %d themes x %d viewports = %d files -> %s' % (
        len(STATES), len(THEMES), len(VIEWPORTS), len(meta['files']), out))
    print('pageerror: %d %s' % (len(errors), errors[:3]))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tag', required=True)
    a = ap.parse_args()
    return capture(a.tag)


if __name__ == '__main__':
    sys.exit(main())
