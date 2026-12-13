# -*- coding: utf-8 -*-
"""复现：戒除类切昨日补卡 → 点「完成」正常；点「未完成」失守落到今天（2026-12-01 陛下报）

场景：今天 11-29，切到 11-28，点「完成」（checks 写到 11-28，正常）；
再点「未完成」，期望 cravings 落在 11-28，实际落在 11-29。

只做诊断，不改任何产品代码。
"""
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from playwright.sync_api import sync_playwright

TODAY = '2026-11-29'
YDAY = '2026-11-28'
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


def qh(hid, name, mode=''):
    h = {'id': hid, 'name': name, 'icon': '🚫', 'type': 'quit', 'target': 1, 'unit': '次',
         'color': '#7a8471', 'note': '', 'createdAt': '2026-11-01T08:00:00Z',
         'quitStart': '2026-11-01', 'pinned': False, 'med': False}
    if mode:
        h['slipMode'] = mode
    return h


def card(pg, name):
    return pg.evaluate("""(name) => {
        const el = [...document.querySelectorAll('.habit-card')].find(c => {
            const b = c.querySelector('.habit-title b');
            return b && (b.textContent || '').trim() === name;
        });
        if (!el) return null;
        const st = el.querySelector('.habit-state');
        const tally = el.querySelector('.hc-tally');
        return {
            state: st ? (st.textContent || '').trim() : '',
            tally: tally ? (tally.textContent || '').replace(/\\s+/g, ' ').trim() : '',
            done: el.classList.contains('is-done')
        };
    }""", name)


def click(pg, name, act):
    pg.evaluate("""(args) => {
        const el = [...document.querySelectorAll('.habit-card')].find(c => {
            const b = c.querySelector('.habit-title b');
            return b && (b.textContent || '').trim() === args[0];
        });
        if (!el) return;
        const btn = el.querySelector('[data-act="' + args[1] + '"]');
        if (btn) btn.click();
    }""", [name, act])
    pg.wait_for_timeout(1300)


def shift(pg, delta):
    pg.evaluate("d => { const b=document.querySelector('[data-act=\"date-shift\"][data-delta=\"'+d+'\"]'); if(b) b.click(); }", str(delta))
    pg.wait_for_timeout(700)


def dump(pg, tag):
    """从 mock 后端读回真实落盘数据（save 有 600ms 防抖，调用前已等待）"""
    d = board['data']
    checks = {k: v for k, v in (d.get('checks') or {}).items() if v}
    print('  · [%s] checks=%s' % (tag, checks))
    alive = [e for e in (d.get('cravings') or []) if not e.get('deletedAt')]
    for e in alive:
        print('  · [%s] craving %s k=%s t=%s' % (tag, e.get('id'), e.get('k'),
                                                 datetime.fromtimestamp(e.get('t') or 0).strftime('%Y-%m-%d %H:%M')))
    # D-a 起删除是墓碑：云端数组里会保留 deletedAt 的记录，计数只算活着的
    return checks, alive


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1512, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())
        pg.clock.install(time=datetime(2026, 11, 29, 10, 0, 0))

        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(600)
        if pg.locator('[data-act="cloud-login"]').count():
            pg.click('[data-act="cloud-login"]')
            pg.wait_for_timeout(400)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2600)

        board['data']['habits'] = [qh('h_q', '不喝含糖饮料')]
        board['data']['checks'] = {}
        board['data']['cravings'] = []
        board['data']['skips'] = {}
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)

        print('[1] 切到昨日 %s' % YDAY)
        shift(pg, -1)
        c = card(pg, '不喝含糖饮料')
        chk('昨日卡片初始为「当日待打卡」', c and c['state'] == '当日待打卡', c['state'] if c else 'missing')

        print('[2] 昨日点「完成」')
        click(pg, '不喝含糖饮料', 'habit-ok')
        c = card(pg, '不喝含糖饮料')
        chk('昨日变为「当日已完成」', c and c['state'] == '当日已完成', c['state'] if c else '')
        checks, _ = dump(pg, 'after-ok')
        chk('checks 写入昨日 %s' % YDAY, checks.get(YDAY, {}).get('h_q') == 1, str(checks))
        chk('今日 checks 未被写', not (checks.get(TODAY) or {}).get('h_q'), str(checks))

        print('[3] 昨日点「未完成」记失守')
        click(pg, '不喝含糖饮料', 'habit-no')
        c = card(pg, '不喝含糖饮料')
        checks, cravings = dump(pg, 'after-no')
        days = [datetime.fromtimestamp(e['t']).strftime('%Y-%m-%d') for e in cravings]
        chk('cravings 落在昨日 %s' % YDAY, days == [YDAY], '实际 %s' % days)
        chk('昨日卡片显示「当日未完成」', c and c['state'] == '当日未完成',
            (c['state'] if c else 'missing'))
        chk('昨日 checks 的打卡被清掉', not (checks.get(YDAY) or {}).get('h_q'), str(checks))

        print('[4] 切回今日，确认是否被污染')
        shift(pg, 1)
        c = card(pg, '不喝含糖饮料')
        chk('今日仍为「今日待打卡」（不该被昨日补记影响）', c and c['state'] == '今日待打卡',
            c['state'] if c else 'missing')
        chk('今日不必显示失守计数', c and not c['tally'], c['tally'] if c else '')

        print('[5] 多次模式补卡：昨日连点 2 次 = 2 条，今日不动')
        board['data']['habits'] = [qh('h_qm', '不喝奶茶', 'multi')]
        board['data']['checks'] = {}
        board['data']['cravings'] = []
        board['data']['skips'] = {}
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)
        shift(pg, -1)
        click(pg, '不喝奶茶', 'habit-no')
        click(pg, '不喝奶茶', 'habit-no')
        c = card(pg, '不喝奶茶')
        checks, cravings = dump(pg, 'multi-2')
        days = [datetime.fromtimestamp(e['t']).strftime('%Y-%m-%d') for e in cravings]
        chk('两条失守都落在昨日', days == [YDAY, YDAY], '实际 %s' % days)
        chk('两条时间戳不同（同日按秒顺延）', len({e['t'] for e in cravings}) == 2, str(cravings))
        chk('昨日卡片显示失守 2 次', c and '失守2次' in c['tally'].replace(' ', ''),
            c['tally'] if c else '')
        shift(pg, 1)
        c = card(pg, '不喝奶茶')
        chk('今日仍是「今日待打卡」', c and c['state'] == '今日待打卡', c['state'] if c else '')

        print('[6] 补记的失守可撤销（只退一条，与 v214 一致）')
        shift(pg, -1)
        click(pg, '不喝奶茶', 'habit-ok')
        c = card(pg, '不喝奶茶')
        _, cravings = dump(pg, 'multi-undo')
        chk('撤销后昨日剩 1 条', len(cravings) == 1, str(len(cravings)))
        chk('昨日卡片变为失守 1 次', c and '失守1次' in c['tally'].replace(' ', ''),
            c['tally'] if c else '')

        print('[7] 今日实时记录不受补记改动影响')
        board['data']['habits'] = [qh('h_q2', '不喝酒')]
        board['data']['checks'] = {}
        board['data']['cravings'] = []
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)
        click(pg, '不喝酒', 'habit-no')
        checks, cravings = dump(pg, 'today-no')
        days = [datetime.fromtimestamp(e['t']).strftime('%Y-%m-%d') for e in cravings]
        chk('今日记失守仍落在今天', days == [TODAY], '实际 %s' % days)
        chk('今日时间戳是真实时刻（10:00）',
            cravings and datetime.fromtimestamp(cravings[0]['t']).strftime('%H:%M') == '10:00',
            str(cravings))

        chk('无 JS 报错', not errs, ' / '.join(errs[:2]))
        print('\n结果：%d 通过 / %d 失败' % (PASS, FAIL))
        if FAILS:
            print('失败项：' + '、'.join(FAILS))
        br.close()
        sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
