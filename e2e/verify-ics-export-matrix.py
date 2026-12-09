# -*- coding: utf-8 -*-
"""前端 buildICS 矩阵导出（v243）专项：真实点导出按钮下载 .ics，解析 VEVENT。

口径与 api/ics.php 批 6 对称：
  daily 多时间 → 多 VEVENT（FREQ=DAILY，id 带 -HH:MM 后缀）
  weekdays 每日独立 → 每选中日×每时间一条（FREQ=WEEKLY;BYDAY=）
  interval → FREQ=DAILY;INTERVAL=N
  weekly 弹性 → 不进日历
  quit 带 notifyPlan → 解禁进日历；quit 无 notifyPlan → 仍不进
  无 notifyPlan 旧路径 → 单条 suggestTime（id 不带时间后缀，行为不变）
"""
import io
import os
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

# ---------- 给 mock 补订阅状态接口（同 verify-ics-ui：没有它设置页不出订阅块） ----------
MOCK_ICS = {'url': None}

_orig_get = H.do_GET


def _get(self):
    if self.path.startswith('/api.php') and 'action=ics_status' in self.path:
        self._j({'ok': True, 'url': MOCK_ICS['url']})
        return
    _orig_get(self)


H.do_GET = _get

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


def habit(hid, name, **kw):
    h = {'id': hid, 'name': name, 'icon': '🔔', 'type': 'build', 'target': 1, 'unit': '次',
         'createdAt': '2026-09-01T08:00:00Z', 'notify': True}
    h.update(kw)
    return h


# 覆盖 harness 的习惯列表，只留本专项夹具
board['data']['habits'] = [
    habit('h_daily', '每日两次', notifyPlan={'daily': ['08:00', '19:30']}),
    habit('h_wd', '一三五', sched={'kind': 'weekdays', 'days': [1, 3]},
          notifyPlan={'wd': {'1': ['07:30'], '3': ['09:00', '21:00']}}),
    habit('h_iv', '隔两天', sched={'kind': 'interval', 'intervalDays': 3, 'anchor': '2026-10-01'},
          notifyPlan={'intervalTime': '09:30'}),
    habit('h_flex', '每周三次', sched={'kind': 'weekly'}, notifyPlan={'daily': ['08:00']}),
    habit('h_qnp', '戒烟新', type='quit', notifyPlan={'daily': ['09:00']}),
    habit('h_old', '旧习惯', suggestTime='08:00', notifyFreq='daily'),
    habit('h_qold', '戒烟旧', type='quit', suggestTime='09:00'),
    habit('h_off', '关提醒', notifyPlan={'daily': ['08:00']}, notify=False),
]


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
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

        nav(pg, 'config')   # 日历订阅块在「配置」页（v211 起），不在「设置」页
        pg.wait_for_timeout(600)

        with pg.expect_download() as dl:
            pg.click('[data-act="ics-export"]')
        f = dl.value.path()
        text = io.open(f, encoding='utf-8', errors='replace').read()

        # 逐事件解析：UID → RRULE
        events = {}
        cur_uid = None
        for line in text.splitlines():
            if line.startswith('UID:'):
                cur_uid = line[4:].split('@')[0].strip()   # 去掉 @wanfeng-todo 域后缀
                events[cur_uid] = ''
            elif line.startswith('RRULE:') and cur_uid:
                events[cur_uid] = line[6:].strip()

        def evs(prefix):
            return {k: v for k, v in events.items() if k.startswith(prefix)}

        # ---- daily 多时间 ----
        d = evs('habit-h_daily-')
        chk('daily 多时间出两条 VEVENT', len(d) == 2, str(list(d)))
        chk('daily id 带时间后缀', 'habit-h_daily-08:00' in d and 'habit-h_daily-19:30' in d, str(list(d)))
        chk('daily RRULE 都是 FREQ=DAILY', all(v == 'FREQ=DAILY' for v in d.values()), str(d))

        # ---- weekdays 每日独立 ----
        w = evs('habit-h_wd-')
        chk('weekdays 一三五各配各的时间共三条', len(w) == 3, str(list(w)))
        chk('周一 07:30 进日历', 'habit-h_wd-1-07:30' in w and w.get('habit-h_wd-1-07:30') == 'FREQ=WEEKLY;BYDAY=MO', str(w))
        chk('周三 09:00 与 21:00 都进且 BYDAY=WE',
            w.get('habit-h_wd-3-09:00') == 'FREQ=WEEKLY;BYDAY=WE' and w.get('habit-h_wd-3-21:00') == 'FREQ=WEEKLY;BYDAY=WE', str(w))

        # ---- interval ----
        iv = evs('habit-h_iv-')
        chk('interval 单条且 INTERVAL=3',
            len(iv) == 1 and list(iv.values())[0] == 'FREQ=DAILY;INTERVAL=3', str(iv))

        # ---- weekly 弹性 ----
        # v288 起 weekly 按每日推送时间进日历（默认 20:00）
        fx = evs('habit-h_flex-')
        chk('weekly 按每天 20:00 进日历', list(fx) == ['habit-h_flex-20:00'] and fx.get('habit-h_flex-20:00') == 'FREQ=DAILY', str(fx))

        # ---- quit 解禁 / 旧 quit 不进 ----
        chk('quit 带 notifyPlan 解禁进日历', 'habit-h_qnp-09:00' in events, str([k for k in events if 'h_qnp' in k]))
        chk('quit 无 notifyPlan 仍不进日历', not any(k.startswith('habit-h_qold') for k in events),
            str([k for k in events if 'h_qold' in k]))

        # ---- 旧路径不变 ----
        old = evs('habit-h_old')
        chk('旧路径单条且 id 不带时间后缀', 'habit-h_old' in old and old['habit-h_old'] == 'FREQ=DAILY', str(old))
        chk('旧习惯没有带后缀的重复条目', len(old) == 1, str(list(old)))

        # ---- 总开关 ----
        chk('notify=false 不进日历', not any('h_off' in k for k in events))

        chk('无 JS 异常', not errs, ' | '.join(errs[:3]))
        br.close()

    print('')
    print('verify-ics-export-matrix：%d 通过 / %d 失败' % (PASS, FAIL))
    if FAILS:
        print('失败项：' + '；'.join(FAILS))
    sys.exit(1 if FAIL else 0)


main()
