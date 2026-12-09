# -*- coding: utf-8 -*-
"""习惯周条 · 日结气泡 + 失守次数角标（v257）

陛下 2026-12-01 提的两件事：
  · 昨天的失守次数在周条上根本看不见；
  · 气泡里「有失守记录」的日子被写成「未打卡」——那是「一整天没操作」的意思。

这组用例锁：
  1. 多次模式、当天 ≥2 次才长角标；1 次、单次模式、养成型都不长；
  2. 悬停/点击开气泡，四类状态文案正确：未完成 / 已守住 / 未打卡 / 无需打卡；
  3. 有失守的日子气泡里**不出现**「未打卡」，只给次数与时刻；
  4. 一整天没有操作才叫「未打卡」；
  5. 副行在历史日期跟着说那一天（「11-30 失守 2 次」不再写「今日」）；
  6. 「查看这一天」只切选中日期，不写 checks/cravings；
  7. Esc 关闭，关闭后气泡不可见。
"""
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from playwright.sync_api import sync_playwright

TODAY = '2026-12-01'
YDAY = '2026-11-30'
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


def habit(hid, name, kind='quit', extra=None):
    h = {'id': hid, 'name': name, 'icon': '🚫', 'type': kind, 'target': 1, 'unit': '次',
         'color': '#7a8471', 'note': '', 'createdAt': '2026-11-01T08:00:00Z',
         'quitStart': '2026-11-01', 'pinned': False, 'med': False}
    if kind == 'build':
        h['target'] = 3
        h['unit'] = '页'
    if extra:
        h.update(extra)
    return h


def cell_info(pg, hid, ds):
    return pg.evaluate("""(args) => {
        const card = document.querySelector('.habit-card[data-hid="' + args[0] + '"]');
        if (!card) return null;
        const cell = card.querySelector('.hw-cell[data-ds="' + args[1] + '"]');
        if (!cell) return null;
        const n = cell.querySelector('.hw-n');
        return { badge: n ? n.textContent : '', cls: cell.className,
                 hasX: !!cell.querySelector('svg') };
    }""", [hid, ds])


def badge(pg, hid):
    return pg.evaluate('''(hid) => {
        const c = document.querySelector('.habit-card[data-hid="' + hid + '"]');
        const b = c && c.querySelector('.habit-state');
        return b ? (b.textContent || '').trim() : '';
    }''', hid)


def tip(pg):
    return pg.evaluate("""() => {
        const t = document.querySelector('.dt');
        if (!t || !t.classList.contains('on')) return null;
        return { text: (t.textContent || '').replace(/\\s+/g, ' ').trim(),
                 go: t.querySelector('.dt-go') ? t.querySelector('.dt-go').textContent.trim() : '',
                 disabled: t.querySelector('.dt-go') ? t.querySelector('.dt-go').disabled : null };
    }""")


def open_cell(pg, hid, ds):
    """点开某张卡某一天的格子（不依赖悬停延迟）"""
    pg.evaluate("""(args) => {
        const card = document.querySelector('.habit-card[data-hid="' + args[0] + '"]');
        const cell = card && card.querySelector('.hw-cell[data-ds="' + args[1] + '"]');
        if (cell) cell.click();
    }""", [hid, ds])
    pg.wait_for_timeout(260)


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1512, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())
        pg.clock.install(time=datetime(2026, 12, 1, 10, 0, 0))

        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(600)
        if pg.locator('[data-act="cloud-login"]').count():
            pg.click('[data-act="cloud-login"]')
            pg.wait_for_timeout(400)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2600)

        def ts(y, m, d, hh, mm):
            return int(datetime(y, m, d, hh, mm).timestamp())

        board['data']['habits'] = [
            habit('h_qm', '不喝含糖饮料', 'quit', {'slipMode': 'multi'}),
            habit('h_q1', '不熬夜', 'quit'),
            habit('h_q3', '不喝酒', 'quit'),
            habit('h_read', '读书', 'build', {'target': 3, 'unit': '页'}),
            habit('h_pg', '背单词', 'build', {'target': 2, 'unit': '次'}),
            habit('h_bd', '健身', 'build', {'target': 1, 'unit': '次', 'sched': {'kind': 'weekdays', 'days': [1, 3, 5]}}),
        ]
        board['data']['checks'] = {
            YDAY: {'h_bd': 1, 'h_read': 1, 'h_pg': 1},   # 昨天读书 1/3（且被标记未完成）、背单词 1/2
            '2026-11-29': {},                      # 前天一条没记
            TODAY: {'h_q1': 1, 'h_read': 1},       # 今天读书 1/3（还能继续做）
        }
        board['data']['cravings'] = [
            {'id': 'c1', 'h': 'h_qm', 'k': 's', 't': ts(2026, 11, 30, 10, 5)},
            {'id': 'c2', 'h': 'h_qm', 'k': 's', 't': ts(2026, 11, 30, 20, 41)},
            {'id': 'c3', 'h': 'h_qm', 'k': 's', 't': ts(2026, 12, 1, 9, 12)},
            {'id': 'c4', 'h': 'h_qm', 'k': 's', 't': ts(2026, 12, 1, 14, 3)},
            {'id': 'c5', 'h': 'h_qm', 'k': 's', 't': ts(2026, 12, 1, 21, 40)},
            {'id': 'c9', 'h': 'h_q1', 'k': 's', 't': ts(2026, 11, 30, 0, 42)},
        ]
        # 11-30 手动标记过「未完成」的多次习惯（有 2/5 的记录）——气泡必须交代次数
        board['data']['skips'] = {YDAY: {'h_read': 1}}
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)

        print('[1] 角标：多次 ≥2 才长')
        c_y = cell_info(pg, 'h_qm', YDAY)
        c_t = cell_info(pg, 'h_qm', TODAY)
        chk('昨天 2 次 → 角标「2」', c_y and c_y['badge'] == '2', str(c_y))
        chk('今天 3 次 → 角标「3」', c_t and c_t['badge'] == '3', str(c_t))
        chk('角标不影响 ✕', c_y and c_y['hasX'], str(c_y))
        c_s = cell_info(pg, 'h_q1', YDAY)
        chk('单次模式 1 次 → 无角标', c_s is not None and c_s['badge'] == '', str(c_s))
        chk('单次模式仍是 ✕', c_s and c_s['hasX'], str(c_s))

        print('[2] 失守日的气泡：未完成 + 次数 + 时刻，不出现「未打卡」')
        open_cell(pg, 'h_qm', YDAY)
        t = tip(pg)
        chk('气泡已打开', t is not None, 'tip none')
        chk('状态「未完成」', t and '未完成' in t['text'], t['text'] if t else '')
        chk('失守次数 2 次', t and '失守' in t['text'] and '2 次' in t['text'], t['text'] if t else '')
        chk('列出当天时刻', t and '10:05' in t['text'] and '20:41' in t['text'], t['text'] if t else '')
        chk('不再出现「未打卡」', t and '未打卡' not in t['text'], t['text'] if t else '')
        chk('有「查看这一天」', t and '查看这一天' in t['go'], t['go'] if t else '')

        print('[3] 守住日的气泡：已守住 / 已打卡 / 失守 0 次')
        open_cell(pg, 'h_q1', TODAY)
        t = tip(pg)
        chk('状态「已守住」', t and '已守住' in t['text'], t['text'] if t else '')
        chk('打卡「已打卡」', t and '已打卡' in t['text'], t['text'] if t else '')
        chk('失守 0 次', t and '0 次' in t['text'], t['text'] if t else '')

        print('[4] 一整天没操作：这才叫「未打卡」')
        open_cell(pg, 'h_q3', TODAY)
        t = tip(pg)
        chk('状态「未打卡」', t and '未打卡' in t['text'], t['text'] if t else '')
        chk('说明「这天没有操作」', t and '这天没有操作' in t['text'], t['text'] if t else '')
        chk('提示可点完成补卡', t and '补卡' in t['text'], t['text'] if t else '')

        print('[5] 副行跟日期：切到昨天说「11-30 失守」')
        pg.evaluate("() => document.querySelector('[data-act=\"date-shift\"][data-delta=\"-1\"]').click()")
        pg.wait_for_timeout(700)
        msg = pg.evaluate("""() => {
            const card = document.querySelector('.habit-card[data-hid="h_qm"]');
            const t = card && card.querySelector('.hc-tally');
            return t ? t.textContent.replace(/\\s+/g, ' ').trim() : '';
        }""")
        chk('副行写「11-30 失守 2 次」', '11-30' in msg and '2' in msg, msg)
        chk('副行不再写「今日失守」', '今日失守' not in msg, msg)

        print('[6] 不需要做的日子：无需打卡 + 下次（周一三五型看周二）')
        open_cell(pg, 'h_bd', TODAY)
        t = tip(pg)
        chk('状态「无需打卡」', t and '无需打卡' in t['text'], t['text'] if t else '')
        chk('给出下次应打卡日', t and '下次' in t['text'] and '周三' in t['text'], t['text'] if t else '')

        print('[7] 养成型：过去日没做满 = 未完成，0 条也是；今天 = 进行中')
        # 此时选中日 = 11-30（上一节切过）
        open_cell(pg, 'h_read', YDAY)
        t = tip(pg)
        chk('昨天 1/3 气泡徽标「未完成」', t and '未完成' in t['text'], t['text'] if t else '')
        chk('气泡给出 1 / 3 页', t and '1 / 3' in t['text'], t['text'] if t else '')
        chk('气泡给出还差 2 页', t and '还差' in t['text'] and '2 页' in t['text'], t['text'] if t else '')
        chk('卡片徽标也是「未完成」', badge(pg, 'h_read') == '未完成', badge(pg, 'h_read'))
        # 没被标记、只是没做满的历史日（走 part 分支）
        open_cell(pg, 'h_pg', YDAY)
        t = tip(pg)
        chk('未标记的过去日 1/2 也判「未完成」', t and '未完成' in t['text'], t['text'] if t else '')
        chk('并给出 1 / 2', t and '1 / 2' in t['text'], t['text'] if t else '')
        open_cell(pg, 'h_qm', YDAY)   # 换个格子再回来，确保是重新算的
        open_cell(pg, 'h_read', YDAY)
        t = tip(pg)
        chk('手动标记未完成的日子仍给出「完成 1 / 3」',
            t and '完成' in t['text'] and '1 / 3' in t['text'], t['text'] if t else '')
        chk('并给出还差 2 页', t and '还差' in t['text'] and '2 页' in t['text'], t['text'] if t else '')
        chk('同时保留「标记为未完成」', t and '标记为未完成' in t['text'], t['text'] if t else '')
        open_cell(pg, 'h_read', TODAY)
        t = tip(pg)
        chk('今天 1/3 仍是「进行中」', t and '进行中' in t['text'], t['text'] if t else '')
        # 卡片徽标跟的是「选中日」：此刻还停在 11-30，所以下面这一节不再断言「今天的徽标」——
        # 先看过去日 0 条，最后切回今天再验「今日待打卡」没被历史判定污染。
        pg.evaluate("() => document.querySelector('[data-act=\"date-shift\"][data-delta=\"-1\"]').click()")
        pg.wait_for_timeout(650)
        open_cell(pg, 'h_read', '2026-11-29')
        t = tip(pg)
        chk('过去日 0 条也判「未完成」', t and '未完成' in t['text'], t['text'] if t else '')
        chk('明细写「当天没有记录」', t and '当天没有记录' in t['text'], t['text'] if t else '')
        chk('卡片徽标「未完成」', badge(pg, 'h_read') == '未完成', badge(pg, 'h_read'))
        pg.evaluate("() => document.querySelector('[data-act=\"date-today\"]').click()")
        pg.wait_for_timeout(650)
        chk('切回今天徽标是「今日待打卡」', badge(pg, 'h_read') == '今日待打卡', badge(pg, 'h_read'))

        print('[8] 「查看这一天」只切日期，不写数据')
        open_cell(pg, 'h_qm', YDAY)
        t = tip(pg)
        pg.click('.dt .dt-go')
        pg.wait_for_timeout(800)
        after_today = pg.evaluate("""() => {
            const card = document.querySelector('.habit-card[data-hid="h_qm"]');
            const c = card && card.querySelector('.hw-cell.is-today');
            return c ? c.dataset.ds : '';
        }""")
        chk('选中日期切到 11-30', after_today == YDAY, after_today)
        chk('气泡已关闭', tip(pg) is None, 'still open')
        saved = board['data']
        chk('未写入 checks', not (saved.get('checks') or {}).get('h_qm'), str((saved.get('checks') or {}).get('h_qm')))
        chk('未新增 cravings', len(saved.get('cravings') or []) == 6, str(len(saved.get('cravings') or [])))

        print('[9] Esc 关闭')
        open_cell(pg, 'h_qm', YDAY)
        chk('重新打开', tip(pg) is not None, 'not open')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(200)
        chk('Esc 后关闭', tip(pg) is None, 'still open')

        chk('无 JS 报错', not errs, ' / '.join(errs[:2]))
        print('\n结果：%d 通过 / %d 失败' % (PASS, FAIL))
        if FAILS:
            print('失败项：' + '、'.join(FAILS))
        br.close()
        sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
