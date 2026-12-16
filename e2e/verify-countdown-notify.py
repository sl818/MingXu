# -*- coding: utf-8 -*-
"""倒数日通知三件套（v242）弹窗自查：真实打开弹窗、关键交互走一遍。

覆盖：
  1. 新增弹窗：提醒折叠区存在、开关默认开、渠道默认勾企微+浏览器、备注框存在；
  2. 交互：开关可切换、渠道可勾、备注可输入、保存成功；
  3. 数据层：保存 payload 落库带 notify/notifyPlan.channels/notifyNote；
  4. 编辑回填：重开弹窗开关/渠道/备注与保存值一致；关开关再保存落库 notify=false；
  5. 计算样式：sw 42px 开关、chan-row 主题底、cols2 双列（>720px）；
  6. 浏览器链路：倒数日命中档位时提醒横幅出现「还有 N 天」（仅本地时间 ≥9 点可测）；
  7. 无 JS 异常。
"""
import os, sys

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from datetime import date, timedelta, datetime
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


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())

        # 固定时钟（10:00，>9 点，横幅断言稳定可用）
        pg.clock.install(time=datetime(2026, 12, 2, 10, 0, 0))
        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(500)
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)

        nav(pg, 'countdown')
        pg.wait_for_timeout(400)

        # ---------- 1. 新增弹窗 ----------
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"cd-new\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(300)
        chk('倒数日弹窗打开', pg.is_visible('#cd-form'))
        chk('提醒折叠区存在', pg.query_selector('#cd-form details.cd-fold') is not None)
        chk('折叠区默认收起', pg.evaluate("() => !document.querySelector('#cd-form details.cd-fold').open"))
        pg.evaluate("() => { document.querySelector('#cd-form details.cd-fold').open = true; }")
        pg.wait_for_timeout(100)
        chk('总开关默认开', pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').classList.contains('on')"))
        # 注意：本地 mock 没有 notify_prefs 接口，渠道闸门拉不到配置会把勾选取消（notifyGuardChannelsIn）。
        # 所以「默认勾选项」断言读的是渲染出来的 checked 属性（defaultChecked），不是运行时状态。
        chan = pg.evaluate("""() => [...document.querySelectorAll('#cd-form [data-channel]')].map(c => [c.dataset.channel, c.defaultChecked])""")
        cd = dict(chan)
        chk('渠道默认：企微+浏览器勾选', cd.get('wecom') is True and cd.get('browser') is True and cd.get('mail') is False, str(cd))
        chk('F2 六渠道：新 3 渠道默认不勾选（钉钉/飞书/Server酱）',
            len(chan) == 6 and cd.get('dingtalk') is False and cd.get('feishu') is False and cd.get('scmax') is False,
            str(cd))
        chk('通知备注输入框存在', pg.is_visible('#cd-form [name="notifyNote"]'))
        chk('旧「每次提醒的时刻」仍在', pg.is_visible('#cd-form [name="time"]'))

        # ---------- 2. 交互 ----------
        pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').click()")
        pg.wait_for_timeout(100)
        chk('开关可关闭', pg.evaluate("() => !document.querySelector('#cd-form [data-role=\"notify-switch\"]').classList.contains('on')"))
        pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').click()")
        pg.wait_for_timeout(100)
        chk('开关可再打开', pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').classList.contains('on')"))
        pg.evaluate("() => { document.querySelector('#cd-form details.cd-fold').open = true; }")
        pg.wait_for_timeout(100)
        # 三个渠道全勾：直接置 checked 并打上 notifyTouched（模拟用户点选），
        # 否则渠道闸门会因为 mock 没有 notify_prefs 把勾取消掉
        pg.evaluate("""() => {
            document.querySelectorAll('#cd-form [data-channel]').forEach(c => {
                c.checked = true;
                c.dataset.notifyTouched = '1';
            });
        }""")
        pg.fill('#cd-form [name="title"]', '考研初试')
        tgt = '2026-12-05'   # 固定时钟是 2026-12-02，+3 天正好命中 remindDays [3,1,0]
        pg.fill('#cd-form [name="date"]', tgt)
        pg.fill('#cd-form [name="notifyNote"]', '记得带准考证')
        pg.evaluate("() => document.querySelector('#cd-form details.cd-fold').open = true")
        pg.click('#cd-form button[type="submit"]')
        pg.wait_for_timeout(1400)   # save 有 600ms 防抖

        # ---------- 3. 数据层落库 ----------
        saved = (board.get('data') or {}).get('countdowns') or []
        chk('保存落库一条倒数日', len(saved) == 1, json.dumps(saved, ensure_ascii=False)[:200])
        c0 = saved[0] if saved else {}
        chk('落库 notify=true', c0.get('notify') is True, str(c0.get('notify')))
        chk('落库 notifyPlan.channels 六渠道（F2 全选）',
            (c0.get('notifyPlan') or {}).get('channels') == ['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax'],
            str(c0.get('notifyPlan')))
        chk('落库 notifyNote', c0.get('notifyNote') == '记得带准考证', str(c0.get('notifyNote')))

        # ---------- 4. 编辑回填 ----------
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"cd-edit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(300)
        chk('编辑弹窗打开', pg.is_visible('#cd-form'))
        pg.evaluate("() => { document.querySelector('#cd-form details.cd-fold').open = true; }")
        pg.wait_for_timeout(100)
        chk('回填：开关 on', pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').classList.contains('on')"))
        cd2 = dict(pg.evaluate("""() => [...document.querySelectorAll('#cd-form [data-channel]')].map(c => [c.dataset.channel, c.defaultChecked])"""))
        chk('回填：六渠道全勾', len(cd2) == 6 and all(cd2.values()), str(cd2))
        chk('回填：通知备注', pg.input_value('#cd-form [name="notifyNote"]') == '记得带准考证')
        # 关开关 + 只留邮件 → 保存
        pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').click()")
        pg.evaluate("""() => {
            document.querySelectorAll('#cd-form [data-channel]').forEach(c => {
                c.checked = c.dataset.channel === 'mail';
                c.dataset.notifyTouched = '1';
            });
        }""")
        pg.click('#cd-form button[type="submit"]')
        pg.wait_for_timeout(1400)
        saved2 = (board.get('data') or {}).get('countdowns') or []
        chk('二次保存仍是一条', len(saved2) == 1, str(len(saved2)))
        chk('落库 notify=false', (saved2[0] if saved2 else {}).get('notify') is False)
        chk('落库渠道只剩 mail', ((saved2[0] if saved2 else {}).get('notifyPlan') or {}).get('channels') == ['mail'],
            str((saved2[0] if saved2 else {}).get('notifyPlan')))

        # ---------- 5. 计算样式 ----------
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"cd-edit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => { document.querySelector('#cd-form details.cd-fold').open = true; }")
        pg.wait_for_timeout(150)
        sw_w = pg.evaluate("() => getComputedStyle(document.querySelector('#cd-form .sw')).width")
        chk('开关宽 42px（主题化生效）', sw_w == '42px', sw_w)
        chan_bg = pg.evaluate("() => getComputedStyle(document.querySelector('#cd-form .chan-row')).backgroundColor")
        chk('渠道行有主题底色（非透明）', chan_bg not in ('rgba(0, 0, 0, 0)', 'transparent'), chan_bg)
        cols = pg.evaluate("() => getComputedStyle(document.querySelector('#cd-form .cols2')).gridTemplateColumns.split(' ').length")
        chk('宽口 cols2 双列', cols == 2, str(cols))

        # ---------- 6. 720px 单列回落 ----------
        pg.set_viewport_size({'width': 390, 'height': 800})
        pg.wait_for_timeout(250)
        cols_m = pg.evaluate("() => getComputedStyle(document.querySelector('#cd-form .cols2')).gridTemplateColumns.split(' ').length")
        chk('390px cols2 单列回落', cols_m == 1, str(cols_m))
        overflow = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        chk('390px 无横向溢出', overflow <= 0, str(overflow))
        pg.set_viewport_size({'width': 1440, 'height': 1000})
        pg.keyboard.press('Escape')
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"close-modal\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(200)

        # ---------- 7. 浏览器链路（横幅）：时钟固定在 2026-12-02 10:00，横幅可测 ----------
        # 第 6 步保存的是 notify=false，先走编辑弹窗把开关打开
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"cd-edit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(300)
        pg.evaluate("() => document.querySelector('#cd-form [data-role=\"notify-switch\"]').click()")
        pg.click('#cd-form button[type="submit"]')
        pg.wait_for_timeout(1400)
        # 横幅只铺前 3 条：清掉用药/待办/习惯等竞争来源，让倒数日条目露出来
        board['data']['meds'] = []
        board['data']['tasks'] = []
        board['data']['habits'] = []
        board['data']['modules'] = {}
        board['data']['notices'] = []
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(1200)
        bar = pg.evaluate("() => { const el = document.querySelector('.remind-bar'); return el ? el.textContent : ''; }")
        chk('提醒横幅出现倒数日条目', '考研初试' in bar and '还有 3 天' in bar, bar[:160])

        chk('无 JS 异常', not errs, ' | '.join(errs[:3]))

        br.close()

    print('')
    print('通过 %d / 失败 %d' % (PASS, FAIL))
    if FAILS:
        print('失败项：' + '；'.join(FAILS))
    sys.exit(1 if FAIL else 0)


main()
