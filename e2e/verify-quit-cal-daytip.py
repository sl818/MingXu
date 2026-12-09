# -*- coding: utf-8 -*-
"""戒烟月历 · 日结气泡（v259）

陛下 2026-12-01：戒烟页的月历也要同样的气泡，显示当天抽烟数量、忍住次数、买烟信息。
约束（陛下强调）：**月历格子已有的元素一个都不许改**——不加角标、不加悬停、不改尺寸。

这组用例锁：
  1. 格子仍是原样：52px 高、类名 bad/ok/today/fut、内容「N 支 / ✓ / ·」，无新增样式；
  2. 点开当天：抽烟 / 忍住 / 买烟 三段齐全；
  3. 没买烟写「无」；一天两笔写明「另一笔 ¥X · 时刻」；
  4. 整天没记录写「这天没有记录」，不写 0 支；
  5. 未来日不可点（没有 data-act，点了不弹）；
  6. Esc 关闭，且开气泡不写 checks / cravings / packs。
"""
import os
import sys
from datetime import datetime, timedelta

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from playwright.sync_api import sync_playwright

PASS = FAIL = 0
FAILS = []
TODAY = datetime(2026, 11, 30)


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ %s' % name)
    else:
        FAIL += 1
        print('  ✗ %s  << %s' % (name, detail))
        FAILS.append(name)


def ts(d, hh=12, mm=0):
    return int(datetime(d.year, d.month, d.day, hh, mm).timestamp())


def day(n):
    return TODAY - timedelta(days=(TODAY.day - n))


def seed():
    board['data']['habits'] = [{
        'id': 'h_drink', 'name': '戒烟', 'icon': '🚭', 'type': 'quit', 'quitKind': 'smoke',
        'target': 1, 'unit': '支', 'color': '#7a8a6f', 'note': '',
        'createdAt': '2026-08-20T00:00:00Z', 'quitStart': '2026-08-20',
    }]
    board['data']['checks'] = {}
    board['data']['skips'] = {}
    crav = []
    # 11-29：抽 5 支 + 忍 2 次（有买烟）
    for i in range(5):
        crav.append({'id': 's29_%d' % i, 'h': 'h_drink', 'k': 's', 't': ts(day(29), 8 + i, 5)})
    for i in range(2):
        crav.append({'id': 'r29_%d' % i, 'h': 'h_drink', 'k': 'r', 't': ts(day(29), 20, i * 10)})
    # 11-18：只忍没抽（正式代码里格子画 ✓）
    for i in range(5):
        crav.append({'id': 'r18_%d' % i, 'h': 'h_drink', 'k': 'r', 't': ts(day(18), 19, i * 5)})
    # 11-12：抽 6 支 + 两笔买烟
    for i in range(6):
        crav.append({'id': 's12_%d' % i, 'h': 'h_drink', 'k': 's', 't': ts(day(12), 9 + i, 10)})
    # 11-25：整天没记录（不造任何数据）
    board['data']['cravings'] = crav
    board['data']['packs'] = [
        {'id': 'p1', 'at': ts(day(29), 9, 40), 'name': '玉溪', 'price': 23, 'size': 20},
        {'id': 'p2', 'at': ts(day(12), 9, 10), 'name': '玉溪', 'price': 23, 'size': 20},
        {'id': 'p3', 'at': ts(day(12), 21, 40), 'name': '中南海', 'price': 18, 'size': 20},
    ]


def cell(pg, n):
    ds = '2026-11-%02d' % n
    return pg.evaluate("""(ds) => {
        const c = document.querySelector('.qc-grid .qc-day[data-ds="' + ds + '"]');
        if (!c) return null;
        const cs = getComputedStyle(c);
        return { cls: c.className, h: cs.height, minH: cs.minHeight,
                 style: c.getAttribute('style') || '',
                 text: (c.textContent || '').trim(),
                 act: c.getAttribute('data-act') || '' };
    }""", ds)


def tip(pg):
    return pg.evaluate("""() => {
        const t = document.querySelector('.dt');
        if (!t || !t.classList.contains('on')) return null;
        return { text: (t.textContent || '').replace(/\\s+/g, ' ').trim(),
                 noFoot: t.classList.contains('no-foot'),
                 btn: !!t.querySelector('.dt-go') };
    }""")


def click_cell(pg, n):
    pg.evaluate("""(ds) => {
        const c = document.querySelector('.qc-grid .qc-day[data-ds="' + ds + '"]');
        if (c) c.click();
    }""", '2026-11-%02d' % n)
    pg.wait_for_timeout(260)


def main():
    seed()
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())
        pg.clock.install(time=datetime(2026, 11, 30, 21, 0, 0))

        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(600)
        if pg.locator('[data-act="cloud-login"]').count():
            pg.click('[data-act="cloud-login"]')
            pg.wait_for_timeout(400)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2600)
        seed()
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2200)
        pg.evaluate("() => { const b = document.querySelector('[data-nav=\"quit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(900)

        print('[1] 格子维持原样（不加角标 / 不改尺寸 / 不改类名）')
        c29 = cell(pg, 29)
        chk('29 日仍是「5 支」', c29 and c29['text'].endswith('5 支'), str(c29))
        chk('29 日 class 仍是 qc-day bad', c29 and c29['cls'] == 'qc-day bad', str(c29))
        # 戒烟页的格子位于 .quit-top 内，高度是 auto + min-height:46px（1fr 拉伸），
        # 所以不断言具体像素，只断言「没被写内联样式、min-height 仍是线上值」。
        chk('格子没有被写内联样式', c29 and c29['style'] == '', str(c29))
        chk('min-height 仍是 46px', c29 and c29['minH'] == '46px', c29['minH'] if c29 else '')
        c18 = cell(pg, 18)
        chk('18 日（只忍没抽）画 ✓', c18 and c18['text'].endswith('✓'), str(c18))
        c25 = cell(pg, 25)
        chk('25 日（没记录）画 ·', c25 and c25['text'].endswith('·'), str(c25))
        c30 = cell(pg, 30)
        chk('30 日（今天）带 today', c30 and 'today' in c30['cls'], c30['cls'] if c30 else '')
        chk('格子上没有角标元素', pg.eval_on_selector_all('.qc-day .hw-n', 'e => e.length') == 0)

        print('[2] 11-29：抽 5 支 / 忍 2 次 / 买烟 玉溪')
        click_cell(pg, 29)
        t = tip(pg)
        chk('气泡打开', t is not None, 'none')
        chk('徽标「抽了 5 支」', t and '抽了 5 支' in t['text'], t['text'] if t else '')
        chk('抽烟 5 支', t and '抽烟' in t['text'] and '5 支' in t['text'], t['text'] if t else '')
        chk('忍住 2 次', t and '忍住' in t['text'] and '2 次' in t['text'], t['text'] if t else '')
        chk('买烟 玉溪 · 20 支 · ¥23', t and '玉溪 · 20 支 · ¥23' in t['text'], t['text'] if t else '')
        chk('带购买时刻', t and '09:40 买' in t['text'], t['text'] if t else '')
        chk('没有底部按钮', t and not t['btn'], str(t and t['btn']))

        print('[3] 11-18：只忍没抽 + 没买烟')
        click_cell(pg, 18)
        t = tip(pg)
        chk('徽标「忍住了」', t and '忍住了' in t['text'], t['text'] if t else '')
        chk('抽烟 0 支', t and '0 支' in t['text'], t['text'] if t else '')
        chk('忍住 5 次', t and '5 次' in t['text'], t['text'] if t else '')
        chk('买烟写「无」', t and '买烟无' in t['text'].replace(' ', ''), t['text'] if t else '')

        print('[4] 11-25：整天没记录')
        click_cell(pg, 25)
        t = tip(pg)
        chk('徽标「没记录」', t and '没记录' in t['text'], t['text'] if t else '')
        chk('写「这天没有记录」', t and '这天没有记录' in t['text'], t['text'] if t else '')
        chk('不写 0 支', t and '0 支' not in t['text'], t['text'] if t else '')

        print('[5] 11-12：一天两笔买烟')
        click_cell(pg, 12)
        t = tip(pg)
        chk('主笔 玉溪 ¥23', t and '玉溪 · 20 支 · ¥23' in t['text'], t['text'] if t else '')
        chk('另一笔 ¥18 与时刻', t and '另一笔 ¥18' in t['text'] and '21:40' in t['text'],
            t['text'] if t else '')

        print('[6] 未来日不可点')
        pg.evaluate("() => { const b=document.querySelector('[data-act=\"quit-month-shift\"][data-delta=\"1\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(700)
        fut = pg.evaluate("""() => {
            const c = document.querySelector('.qc-grid .qc-day.fut');
            if (!c) return null;
            return { act: c.getAttribute('data-act') || '', text: (c.textContent || '').trim() };
        }""")
        chk('未来日渲染为 fut', fut is not None, str(fut))
        chk('未来日没有 data-act', fut and fut['act'] == '', str(fut))
        pg.evaluate("() => { const c=document.querySelector('.qc-grid .qc-day.fut'); if (c) c.click(); }")
        pg.wait_for_timeout(300)
        chk('点未来日不弹气泡', tip(pg) is None, 'tip open')

        print('[7] Esc 关闭 + 不写数据')
        pg.evaluate("() => { const b=document.querySelector('[data-act=\"quit-month-shift\"][data-delta=\"-1\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(600)
        click_cell(pg, 29)
        chk('气泡已打开', tip(pg) is not None, 'none')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(200)
        chk('Esc 后关闭', tip(pg) is None, 'still open')
        d = board['data']
        chk('cravings 未变（18 条）', len(d.get('cravings') or []) == 18, str(len(d.get('cravings') or [])))
        chk('packs 未变（3 条）', len(d.get('packs') or []) == 3, str(len(d.get('packs') or [])))
        chk('checks 未写', not (d.get('checks') or {}), str(d.get('checks')))

        chk('无 JS 报错', not errs, ' / '.join(errs[:2]))
        print('\n结果：%d 通过 / %d 失败' % (PASS, FAIL))
        if FAILS:
            print('失败项：' + '、'.join(FAILS))
        br.close()
        sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
