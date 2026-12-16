# -*- coding: utf-8 -*-
"""通知路由页（v211）：页面入口、板块矩阵、模块派生、模板编辑、真实数据列表、旧入口移除。

运行：
  python e2e/verify-notify-route.py
"""
import json
import secrets
import threading
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PASS = 0
FAIL = 0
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


USER = {'id': 1, 'email': 'test@example.com', 'name': '测试', 'is_admin': 1}
SITE_TEST = {}
SITE_TPL = {
    'scenes': {
        'register_code': {'title': '【{站点名}】注册验证码',
                          'body': '你的注册验证码是：{验证码}\n\n{有效期}内有效，只能用一次。'},
        'password_reset': {'title': '【{站点名}】重置密码',
                           'body': '请点链接重置：{重置链接}'},
    },
    'mail': {'color': 'blue', 'footer': '', 'mode': 'html'},
}
sessions = {}
board = {
    'data': {
        'habits': [], 'tasks': [], 'meds': [], 'checks': {}, 'doses': {},
        'modules': {'water': {'on': True}, 'move': {'on': True}, 'breathe': {'on': True}, 'quit': {'on': False}},
        'modulePrefs': {'meds': {'on': True}},
        'notices': [{'id': 'nt1', 'text': '晚上吃药后写日记', 'time': '00:01',
                     'mode': 'daily', 'on': True}],
    },
    'rev': 1,
}
SAVED = {'prefs': None, 'templates': None}

BOARDS = {
    'med': {'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'water': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'move': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'breathe': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'quit': {'channels': {'wecom': False, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'task': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'habit': {'on': True, 'channels': {'wecom': True, 'mail': False, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'notice': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'countdown': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'debt': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'report': {'on': True, 'channels': {'wecom': True, 'mail': False, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
}
SCENES = {k: {'title': '{标题}' if k not in ('med', 'task') else ('该吃药了' if k == 'med' else '该做这件事了'),
              'body': '{正文}', 'browser': '{浏览器文案}'}
          for k in ('med', 'task', 'habit', 'water', 'move', 'breathe', 'report', 'notice', 'countdown', 'debt', 'test')}


class H(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _j(self, o, s=200):
        b = json.dumps(o, ensure_ascii=False).encode()
        self.send_response(s)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _sid(self):
        for p in (self.headers.get('Cookie', '') or '').split(';'):
            p = p.strip()
            if p.startswith('sid='):
                return p[4:]

    def do_GET(self):
        if not self.path.startswith('/api.php'):
            return super().do_GET()
        a = self.path.split('action=')[-1].split('&')[0]
        if a == 'status':
            self._j({'ok': True, 'installed': True})
        elif a == 'me':
            self._j({'ok': True, 'user': sessions.get(self._sid()), 'csrf': 'x'})
        elif a == 'push_status':
            self._j({'ok': True, 'enabled': False, 'webhook': '', 'sent_today': 0, 'recent': []})
        elif a == 'mail_status':
            self._j({'ok': True, 'config': {'enabled': False, 'hasSecret': False}})
        elif a == 'push_preview':
            self._j({'ok': True, 'date': '2026-11-27', 'items': [
                # v261：条目级渠道随预览一起下发（数组 = 该条实际勾的；[] = 一个都不走）
                {'id': 'm1', 'time': '08:00', 'kind': 'med', 'source': 'med', 'priority': '紧急',
                 'title': '该吃药了', 'body': '阿莫西林 1片', 'channels': ['wecom']},
                {'id': 't1', 'time': '09:00', 'kind': 'task', 'source': 'task', 'priority': '当日',
                 'title': '该做这件事了', 'body': '交周报', 'channels': [],
                 # v295/v296：模板变量字段（点卡片后不能丢）
                 'tag': '工作', 'taskPriority': '紧急', 'dueTime': '18:00',
                 'subtaskDone': 1, 'subtaskTotal': 3, 'date': '2026-11-27'},
                {'id': 'h_water', 'time': '10:30', 'kind': 'habit', 'source': 'water', 'priority': '日常',
                 'title': '喝水', 'body': '今天还差 4 杯',
                 'target': 9, 'unit': '杯', 'count': 5, 'date': '2026-11-27'},
                {'id': 'c1', 'time': '12:00', 'kind': 'countdown', 'source': 'countdown', 'priority': '当日',
                 'title': '生日', 'body': '还有 3 天'},
                {'id': 'n1', 'time': '15:00', 'kind': 'notice', 'source': 'notice', 'priority': '当日',
                 'title': '自定义提醒', 'body': '去取快递'},
                {'id': 'r1', 'time': '20:00', 'kind': 'report', 'source': 'report', 'priority': '日常',
                 'title': '今日小结', 'body': '今日完成 2 项'},
            ]})
        elif a == 'site_mail_tpl':
            self._j({'ok': True, 'tpl': SITE_TPL,
                     'scenes': [['register_code', '注册验证码'], ['password_reset', '找回密码链接']],
                     'vars': ['{验证码}', '{重置链接}', '{有效期}', '{站点名}', '{用户邮箱}'],
                     'required': {'register_code': '{验证码}', 'password_reset': '{重置链接}'}})
        elif a == 'push_history':
            self._j({'ok': True, 'items': [
                {'key': '2026-11-27|med|m1|08:00', 'at': '2026-11-27 08:00:00',
                 'kind': 'med', 'board': 'med', 'content': '该吃药了\n阿莫西林 1片', 'status': 'ok',
                 'rows': [
                     {'channel': 'wecom', 'status': 'ok', 'error': ''},
                     {'channel': 'mail', 'status': 'ok', 'error': ''}]},
                {'key': '2026-11-27|task|t1|09:00', 'at': '2026-11-27 09:00:00',
                 'kind': 'task', 'board': 'task', 'content': '该做这件事了\n交周报', 'status': 'part',
                 'rows': [
                     {'channel': 'wecom', 'status': 'ok', 'error': ''},
                     # v267：同渠道多次尝试折叠成一行，tries = 尝试次数
                     {'channel': 'mail', 'status': 'fail', 'error': 'SMTP：535 授权码不对', 'tries': 3}]},
                {'key': '2026-11-27|habit|sport-sp1|10:30', 'at': '2026-11-27 10:30:00',
                 'kind': 'habit', 'board': 'move', 'content': '晨跑\n该开始运动了', 'status': 'skip',
                 'rows': [{'channel': '', 'status': 'skip', 'error': '该运动的通知已关闭'}]},
            ]})
        elif a == 'notify_prefs':
            self._j({'ok': True, 'kinds': {'med': '用药提醒', 'task': '待办到点', 'habit': '习惯提醒',
                                          'countdown': '倒数日', 'notice': '自定义提醒',
                                          'debt': '还款提醒', 'report': '每日小结'},
                     'channels': {'wecom': '企业微信', 'mail': '邮件', 'dingtalk': '钉钉',
                                  'feishu': '飞书', 'scmax': 'Server酱'},
                     'prefs': {k: {'wecom': True, 'mail': k not in ('habit', 'report')}
                               for k in ('med', 'task', 'habit', 'countdown', 'notice', 'debt', 'report')},
                     'quiet': False, 'quietCfg': {'on': False, 'start': '23:00', 'end': '07:00'},
                     'report': {'morning': '08:20', 'noon': '12:30', 'evening': '20:00'},
                     'boards': BOARDS, 'templates': {'scenes': SCENES,
                                                     'mail': {'color': 'blue', 'footer': '明序 · 个人生活提醒'}},
                     'global': True})
        elif a == 'load':
            self._j({'ok': True, 'data': board['data'], 'rev': board['rev'], 'updated_at': 1792813000000})
        elif a == 'ics_status':
            self._j({'ok': True, 'url': None})
        else:
            self._j({'ok': False, 'error': '?'}, 404)

    def do_POST(self):
        if not self.path.startswith('/api.php'):
            return super().do_POST()
        a = self.path.split('action=')[-1].split('&')[0]
        n = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(n) or b'{}')
        if a == 'login':
            sid = secrets.token_hex(8)
            sessions[sid] = USER
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            b = json.dumps({'ok': True, 'user': USER, 'csrf': 'x'}).encode()
            self.send_header('Content-Length', str(len(b)))
            self.send_header('Set-Cookie', 'sid=' + sid + '; Path=/')
            self.end_headers()
            self.wfile.write(b)
            return
        if a in ('save', 'force'):
            board['data'] = body['data']
            board['rev'] += 1
            self._j({'ok': True, 'rev': board['rev'], 'updated_at': 1792813000000})
        elif a == 'notify_prefs_save':
            SAVED['prefs'] = body
            self._j({'ok': True, 'prefs': {}, 'boards': body.get('boards') or BOARDS,
                     'quiet': False, 'quietCfg': body.get('quiet') or {'on': False},
                     'report': body.get('report') or {}})
        elif a == 'notify_templates_save':
            SAVED['templates'] = body
            self._j({'ok': True, 'templates': body.get('templates') or {}})
        elif a == 'site_mail_tpl_save':
            SITE_TPL['scenes'] = (body.get('scenes') or SITE_TPL['scenes'])
            SITE_TPL['mail'] = (body.get('mail') or SITE_TPL['mail'])
            self._j({'ok': True, 'tpl': SITE_TPL})
        elif a == 'site_mail_tpl_reset':
            self._j({'ok': True, 'tpl': SITE_TPL})
        elif a == 'site_mail_tpl_test':
            SITE_TEST['body'] = body
            self._j({'ok': True, 'to': 'test@example.com', 'scene': (body or {}).get('scene', ''),
                     'subject': '【明序】试发'})
        else:
            self._j({'ok': False, 'error': '?'}, 404)


srv = ThreadingHTTPServer(('127.0.0.1', 0), lambda *a, **kw: H(*a, directory=str(ROOT), **kw))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    pg = br.new_page(viewport={'width': 1440, 'height': 1000})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # 固定时钟：remindItems 有「9 点后才产出」的门槛，真实凌晨跑这个测试
    # 本地条目永远为空（local-notice 断言超时）。装 10:00 让它全天可跑。
    pg.clock.install(time=datetime(2026, 12, 2, 10, 0, 0))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)

    print('\n[1] 页面入口与基础结构')
    chk('导航有「通知路由」', pg.locator('[data-nav="notifyroute"]').count() == 1)
    pg.click('[data-nav="notifyroute"]')
    pg.wait_for_timeout(1200)
    chk('进入通知路由页', pg.evaluate("() => document.body.dataset.view") == 'notifyroute')
    chk('五个板块面板（v216 加历史记录）', pg.locator('.nr-panel').count() == 5, str(pg.locator('.nr-panel').count()))
    chk('板块表 11 行', pg.locator('.nr-table tbody tr').count() == 11, str(pg.locator('.nr-table tbody tr').count()))
    chk('模块类行标注「跟随功能模块开关」',
        pg.locator('.nr-table tbody tr', has_text='用药').first.inner_text().find('跟随功能模块') >= 0)
    chk('F2 存在 6 渠道列（表头 = 2 固定 + 6 渠道 = 8）', pg.locator('.nr-table thead th').count() == 8)
    ths = [x.strip() for x in pg.locator('.nr-table thead th').all_inner_texts()]
    chk('F2 表头 6 渠道中文名与顺序',
        ths[2:] == ['企业微信', '邮件', '浏览器', '钉钉', '飞书', 'Server酱'], str(ths))

    print('\n[2] 板块开关与渠道')
    row_task = pg.locator('.nr-table tbody tr', has_text='待办').first
    chk('待办默认启用', 'off' not in (row_task.get_attribute('class') or ''))
    pg.click('[data-act="notify-board-toggle"][data-b="task"]')
    pg.wait_for_timeout(400)
    chk('点击后待办变停用',
        'off' in (pg.locator('.nr-table tbody tr', has_text='待办').first.get_attribute('class') or ''))
    pg.click('[data-act="notify-board-toggle"][data-b="task"]')
    pg.wait_for_timeout(400)
    chk('再点恢复启用',
        'off' not in (pg.locator('.nr-table tbody tr', has_text='待办').first.get_attribute('class') or ''))

    pg.click('[data-act="notify-board-ch"][data-b="task"][data-ch="mail"]')
    pg.wait_for_timeout(400)
    chk('邮件渠道取消勾选',
        'on' not in (pg.locator('[data-act="notify-board-ch"][data-b="task"][data-ch="mail"]').get_attribute('class') or ''))

    pg.click('[data-act="notify-board-toggle"][data-b="med"]')
    pg.wait_for_timeout(300)
    chk('模块类板块提示去功能模块页', '功能模块' in pg.locator('#toast').inner_text())

    print('\n[3] 免打扰与小结时刻（自动保存）')
    pg.click('[data-act="notify-quiet-toggle"]')
    pg.wait_for_timeout(700)
    chk('免打扰开关可切换', 'on' in (pg.locator('[data-act="notify-quiet-toggle"]').get_attribute('class') or ''))
    pg.fill('#nr-quiet-start', '22:30')
    pg.wait_for_timeout(700)
    pg.fill('#nr-quiet-end', '06:30')
    pg.wait_for_timeout(900)
    chk('时间改动自动保存（无需点保存按钮）',
        SAVED['prefs'] is not None and 'boards' in SAVED['prefs'] and
        SAVED['prefs']['quiet']['start'] == '22:30' and SAVED['prefs']['quiet']['end'] == '06:30',
        json.dumps(SAVED['prefs'], ensure_ascii=False)[:200])
    chk('保存按钮已移除（全自动保存）', pg.locator('[data-act="notify-route-save"]').count() == 0)

    print('\n[3c] 渠道一键总开关（v284）')
    masters = pg.locator('[data-act="notify-channel-master"]')
    chk('F2 六个渠道一键开关都存在', masters.count() == 6, str(masters.count()))
    def master_on(ch):
        return 'on' in (pg.locator('[data-act="notify-channel-master"][data-ch="%s"]' % ch).get_attribute('class') or '')
    chk('初始三渠道开关都灭（各有板块未全开）',
        not master_on('wecom') and not master_on('mail') and not master_on('browser'))
    chk('F2 新 3 渠道一键开关也全灭（默认全 false）',
        not master_on('dingtalk') and not master_on('feishu') and not master_on('scmax'))
    # 点「邮件」一键开关 → 走开启 → 邮箱未配置 → 被配置门拦下，开关保持灭
    pg.click('[data-act="notify-channel-master"][data-ch="mail"]')
    pg.wait_for_timeout(700)
    toast_txt = pg.locator('#toasts .nbar').last.inner_text() if pg.locator('#toasts .nbar').count() else ''
    chk('未配置渠道一键开启被拦（开关保持灭）', not master_on('mail'))
    chk('拦下给出去配置邮箱的提示', '还没配置邮箱' in toast_txt, toast_txt[:120])

    print('\n[3b] 全局总开关')
    chk('默认开启', 'on' in (pg.locator('[data-act="notify-global-toggle"]').get_attribute('class') or ''))
    pg.click('[data-act="notify-global-toggle"]')
    pg.wait_for_timeout(1000)
    chk('关闭后保存请求 global=False',
        SAVED['prefs'] is not None and SAVED['prefs'].get('global') is False,
        json.dumps(SAVED['prefs'], ensure_ascii=False)[:160])
    chk('数据列表标出总开关关闭', '总开关关闭' in pg.locator('#nr-grid').inner_text(),
        pg.locator('#nr-grid').inner_text()[:120])
    pg.click('[data-act="notify-global-toggle"]')
    pg.wait_for_timeout(1000)
    chk('恢复后列表回到会发送', '总开关关闭' not in pg.locator('#nr-grid').inner_text())

    print('\n[4] 文案模板编辑')
    pg.click('[data-act="notify-tpl-scene"][data-s="med"]')
    pg.wait_for_timeout(500)
    before = pg.locator('#nr-tpl-title').input_value()
    pg.fill('#nr-tpl-title', '吃药提醒 · {时间}')
    pg.wait_for_timeout(300)
    chk('输入即时反映到预览区', '吃药提醒' in pg.locator('#nr-tpl-preview').inner_text(),
        pg.locator('#nr-tpl-preview').inner_text())
    pg.click('[data-act="notify-tpl-save"]')
    pg.wait_for_timeout(900)
    chk('模板保存请求带上自定义标题',
        SAVED['templates'] is not None and
        SAVED['templates'].get('templates', {}).get('scenes', {}).get('med', {}).get('title') == '吃药提醒 · {时间}',
        json.dumps(SAVED['templates'], ensure_ascii=False)[:200])
    chk('模板默认值仍可恢复', before in ('该吃药了', '{标题}'), before)

    # v257：{药品名称} 变量（值只含药名，用户填什么就是什么）
    body_before = pg.locator('#nr-tpl-body').input_value()
    chk('模板变量含「药品名称」',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{药品名称}"]').count() == 1)
    pg.fill('#nr-tpl-body', 'X')
    pg.click('[data-act="notify-tpl-insert"][data-v="{药品名称}"]')
    pg.wait_for_timeout(250)
    chk('点变量插入光标处（{药品名称}）',
        '{药品名称}' in pg.locator('#nr-tpl-body').input_value(),
        pg.locator('#nr-tpl-body').input_value())
    pg.fill('#nr-tpl-body', body_before)

    # v291：{药品名称} / {服药方式} 是用药专属变量，其余场景不该露出
    chk('用药场景变量条含「服药方式」',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{服药方式}"]').count() == 1)
    # v295：通用 9 项 + 日期 + 星期 + 两个用药专属 = 13
    chk('用药场景变量条 13 个、对照表 13 行',
        pg.locator('.nr-vars .nr-var').count() == 13 and
        pg.locator('.nr-vartable .nr-varrow').count() == 13,
        '%d / %d' % (pg.locator('.nr-vars .nr-var').count(),
                     pg.locator('.nr-vartable .nr-varrow').count()))
    pg.click('[data-act="notify-tpl-scene"][data-s="water"]')
    pg.wait_for_timeout(400)
    chk('切到喝水后变量条不含两个用药专属变量',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{药品名称}"]').count() == 0 and
        pg.locator('[data-act="notify-tpl-insert"][data-v="{服药方式}"]').count() == 0,
        pg.locator('.nr-vars').inner_text())
    chk('切到喝水后对照表也不含这两个',
        '药品名称' not in pg.locator('.nr-vartable').inner_text() and
        '服药方式' not in pg.locator('.nr-vartable').inner_text(),
        pg.locator('.nr-vartable').inner_text()[:160])
    # 喝水：9 通用 + 日期 + 星期 + 进度 + 剩余 = 13
    chk('切到喝水后变量条 13 个、对照表 13 行',
        pg.locator('.nr-vars .nr-var').count() == 13 and
        pg.locator('.nr-vartable .nr-varrow').count() == 13,
        '%d / %d' % (pg.locator('.nr-vars .nr-var').count(),
                     pg.locator('.nr-vartable .nr-varrow').count()))
    chk('喝水场景有 {习惯进度} / {习惯剩余}',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{习惯进度}"]').count() == 1 and
        pg.locator('[data-act="notify-tpl-insert"][data-v="{习惯剩余}"]').count() == 1)
    chk('喝水场景没有 {习惯截止}（只给习惯）',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{习惯截止}"]').count() == 0)

    # v314：倒数日场景 —— 9 通用 + 日期 + 星期 + 五个倒数日专属 = 16
    pg.click('[data-act="notify-tpl-scene"][data-s="countdown"]')
    pg.wait_for_timeout(400)
    chk('倒数日场景五个专属变量都在',
        all(pg.locator('[data-act="notify-tpl-insert"][data-v="%s"]' % v).count() == 1
            for v in ['{倒数日名称}', '{剩余天数}', '{目标日期}', '{每年第几次}', '{倒数日分类}']),
        pg.locator('.nr-vars').inner_text()[:200])
    chk('倒数日场景变量条 16 个、对照表 16 行',
        pg.locator('.nr-vars .nr-var').count() == 16 and
        pg.locator('.nr-vartable .nr-varrow').count() == 16,
        '%d / %d' % (pg.locator('.nr-vars .nr-var').count(),
                     pg.locator('.nr-vartable .nr-varrow').count()))
    chk('倒数日场景没有用药专属变量',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{药品名称}"]').count() == 0)

    # v295：待办场景的两个专属组
    pg.click('[data-act="notify-tpl-scene"][data-s="task"]')
    pg.wait_for_timeout(400)
    chk('待办场景变量条 15 个（9 通用 + 日期 + 星期 + 4 个待办专属）',
        pg.locator('.nr-vars .nr-var').count() == 15,
        str(pg.locator('.nr-vars .nr-var').count()))
    chk('待办场景含截止 / 优先级 / 标签 / 子任务进度',
        all(pg.locator('[data-act="notify-tpl-insert"][data-v="%s"]' % v).count() == 1
            for v in ['{任务截止}', '{任务优先级}', '{标签}', '{子任务进度}']),
        pg.locator('.nr-vars').inner_text())
    chk('待办场景不含习惯专属变量',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{习惯进度}"]').count() == 0 and
        pg.locator('[data-act="notify-tpl-insert"][data-v="{药品名称}"]').count() == 0)

    # v295：习惯场景
    pg.click('[data-act="notify-tpl-scene"][data-s="habit"]')
    pg.wait_for_timeout(400)
    chk('习惯场景变量条 14 个',
        pg.locator('.nr-vars .nr-var').count() == 14,
        str(pg.locator('.nr-vars .nr-var').count()))
    chk('习惯场景含进度 / 剩余 / 截止',
        all(pg.locator('[data-act="notify-tpl-insert"][data-v="%s"]' % v).count() == 1
            for v in ['{习惯进度}', '{习惯剩余}', '{习惯截止}']))
    chk('习惯场景不含 {任务截止}',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{任务截止}"]').count() == 0)

    # v296：运动三项
    pg.click('[data-act="notify-tpl-scene"][data-s="move"]')
    pg.wait_for_timeout(400)
    chk('运动场景变量条 14 个（9 通用 + 日期 + 星期 + 3 个运动专属）',
        pg.locator('.nr-vars .nr-var').count() == 14,
        str(pg.locator('.nr-vars .nr-var').count()))
    chk('运动场景含目标 / 模式 / 上次运动',
        all(pg.locator('[data-act="notify-tpl-insert"][data-v="%s"]' % v).count() == 1
            for v in ['{运动目标}', '{运动模式}', '{上次运动}']),
        pg.locator('.nr-vars').inner_text())
    chk('运动场景不含待办专属变量',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{任务截止}"]').count() == 0)
    pg.click('[data-act="notify-tpl-scene"][data-s="med"]')
    pg.wait_for_timeout(400)
    chk('切回用药后两个专属变量恢复',
        pg.locator('[data-act="notify-tpl-insert"][data-v="{药品名称}"]').count() == 1 and
        pg.locator('[data-act="notify-tpl-insert"][data-v="{服药方式}"]').count() == 1)

    pg.click('[data-act="notify-tpl-mailmode"][data-m="plain"]')
    pg.wait_for_timeout(300)
    chk('切纯文本后预览同步', '邮件（纯文本）' in pg.locator('#nr-tpl-preview').inner_text())
    pg.click('[data-act="notify-tpl-mailmode"][data-m="html"]')
    pg.wait_for_timeout(300)
    chk('HTML 卡片预览存在', pg.locator('.nr-mailprev').count() == 1)
    # v285/v286：卡片预览带明序 logo（标题与 logo 同行，无独立站点名行）
    chk('预览卡片带明序 logo',
        pg.locator('.nr-mailprev svg').count() >= 1 and '明序' in pg.locator('.nr-mailprev').inner_text())
    # v284：主题色由 4 个固定色块改成 <input type="color"> 选色器，可填任意 hex
    pg.evaluate("""() => {
      const el = document.getElementById('nr-tpl-color');
      el.value = '#0c6e42';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }""")
    pg.wait_for_timeout(300)
    chk('选色器换色生效（绿色）',
        '#0c6e42' in (pg.locator('.nr-mailprev').inner_html() or ''))
    pg.fill('#nr-tpl-footer', '测试页脚')
    pg.click('[data-act="notify-tpl-save"]')
    pg.wait_for_timeout(900)
    chk('保存带上邮件模式、页脚与选色',
        SAVED['templates']['templates']['mail']['mode'] == 'html' and
        SAVED['templates']['templates']['mail']['footer'] == '测试页脚' and
        SAVED['templates']['templates']['mail']['color'] == '#0c6e42',
        json.dumps(SAVED['templates'].get('templates', {}).get('mail', {}), ensure_ascii=False))

    print('\n[5] 用户通知数据列表（卡片网格，对齐设计稿）')
    cards = pg.locator('#nr-grid .nr-card')
    N_SERVER = 6
    n0 = cards.count()
    chk('服务端 %d 条都渲染成卡片（另含本地提醒）' % N_SERVER,
        all(pg.locator('[data-act="notify-plan-item"][data-id="%s"]' % i).count() == 1
            for i in ('m1', 't1', 'h_water', 'c1', 'n1', 'r1')) and n0 >= N_SERVER, str(n0))
    body = pg.locator('#nr-grid').inner_text()
    chk('显示用药与喝水', ('该吃药了' in body) and ('喝水' in body), body[:120])
    chk('默认按优先级分组', '紧急' in body and '当日' in body and '日常' in body, body[:80])
    chk('卡片带类目徽标', '用药提醒' in body and '每日小结' in body, '')
    chk('卡片带时间与状态', '08:00' in body and ('会发送' in body or '本地' in body), body[:200])
    chk('卡片带功能与来源脚注', '功能：喝水' in body and '来源：服务端排程' in body, '')
    # v224：渠道行——勾的亮（实色）、没勾的灰虚
    chk('v224 卡片带渠道行', '渠道' in body and ('企微 ●' in body or '企微' in body), body[:60])
    med_row = pg.locator('#nr-grid [data-id="m1"]').inner_text()
    # v261：卡片画的是「实际会走的渠道」（条目 ∩ 板块），不再一律画板块三格
    chk('用药卡只亮条目勾的企微', med_row.count('●') == 1 and '企微 ●' in med_row, med_row[:200])
    chk('用药卡标明已按条目取交集', '取交集' in med_row, med_row[:200])
    task_row = pg.locator('#nr-grid [data-id="t1"]').inner_text()
    chk('条目没选渠道的卡片三格全灰', task_row.count('●') == 0, task_row[:200])
    chk('条目没选渠道的卡片标「条目未选渠道」', '条目未选渠道' in task_row, task_row[:200])
    chk('条目没选渠道的卡片写明不会推送', '不会推送' in task_row, task_row[:200])
    # v223：自定义提醒有浏览器本地通知了——remindItems 的 notice 条目进列表
    chk('v223 自定义提醒出现在列表（本地条目）',
        pg.locator('#nr-grid [data-id="local-notice-nt1"]').count() == 1,
        str(pg.locator('#nr-grid [data-id="local-notice-nt1"]').count()))
    nt_row = pg.locator('#nr-grid [data-id="local-notice-nt1"]').inner_text()
    chk('本地自定义提醒带时刻与「本地」状态', '00:01' in nt_row and '本地' in nt_row, nt_row[:120])
    stat_txt = pg.locator('#nr-plan-stat').inner_text()
    chk('统计行给出条数 / 类目数 / 当前显示',
        '个类目' in stat_txt and '当前显示' in stat_txt, stat_txt)

    print('\n[5b] 筛选：类目 / 优先级 / 状态')
    pg.select_option('#nr-f-cat', 'med')
    pg.wait_for_timeout(400)
    chk('按类目筛只剩用药 1 张', pg.locator('#nr-grid .nr-card').count() == 1, str(pg.locator('#nr-grid .nr-card').count()))
    pg.select_option('#nr-f-cat', '')
    pg.select_option('#nr-f-pri', '当日')
    pg.wait_for_timeout(400)
    chk('按优先级筛出 3 张', pg.locator('#nr-grid .nr-card').count() == 3, str(pg.locator('#nr-grid .nr-card').count()))
    pg.select_option('#nr-f-pri', '')
    pg.wait_for_timeout(300)
    # v261：状态筛选要能筛出新增的两档
    pg.select_option('#nr-f-st', '条目未选渠道')
    pg.wait_for_timeout(400)
    chk('按状态筛出「条目未选渠道」1 张', pg.locator('#nr-grid .nr-card').count() == 1,
        str(pg.locator('#nr-grid .nr-card').count()))
    pg.select_option('#nr-f-st', '')
    pg.wait_for_timeout(300)
    chk('清理筛选后回到初始数量', pg.locator('#nr-grid .nr-card').count() == n0,
        '%d vs %d' % (pg.locator('#nr-grid .nr-card').count(), n0))

    print('\n[5c] 排序：按类目 / 按时间')
    pg.select_option('#nr-f-sort', 'category')
    pg.wait_for_timeout(400)
    gtext = pg.locator('#nr-grid').inner_text()
    chk('按类目排序出现类目分组条', '用药提醒' in gtext and '每日小结' in gtext, gtext[:80])
    pg.select_option('#nr-f-sort', 'time')
    pg.wait_for_timeout(400)
    chk('按时间排序不打分组条', pg.locator('.nr-group').count() == 0,
        str(pg.locator('.nr-group').count()))
    pg.select_option('#nr-f-sort', 'priority')
    pg.wait_for_timeout(300)

    print('\n[5d] 点卡片应用真实内容到模板预览')
    before_prev = pg.locator('#nr-tpl-preview').inner_text()
    pg.click('[data-act="notify-plan-item"][data-id="h_water"]')
    pg.wait_for_timeout(400)
    chk('卡片高亮', pg.locator('[data-act="notify-plan-item"][data-id="h_water"].on').count() == 1)
    after_prev = pg.locator('#nr-tpl-preview').inner_text()
    chk('模板预览换成该条内容', '今天还差 4 杯' in after_prev and '今天还差 4 杯' not in before_prev,
        after_prev[:80])
    # v297：点卡片后新增变量不能变空（notifyPlanRows 白名单漏字段的真实回归）
    pg.click('[data-act="notify-tpl-scene"][data-s="water"]')
    pg.wait_for_timeout(500)
    rows_txt = pg.locator('.nr-vartable').inner_text()
    chk('点卡片后 {习惯进度} 仍有值', '5/9杯' in rows_txt, rows_txt[:160])
    pg.click('[data-act="notify-plan-item"][data-id="t1"]')
    pg.wait_for_timeout(400)
    pg.click('[data-act="notify-tpl-scene"][data-s="task"]')
    pg.wait_for_timeout(500)
    rows_task = pg.locator('.nr-vartable').inner_text()
    chk('点卡片后 {标签} / {任务优先级} 仍有值', '工作' in rows_task and '紧急' in rows_task, rows_task[:200])
    chk('点卡片后 {任务截止} 是「今天 18:00」', '今天 18:00' in rows_task, rows_task[:200])
    chk('点卡片后 {子任务进度} 是「还剩 2 项」', '还剩 2 项' in rows_task, rows_task[:200])
    pg.click('[data-act="notify-plan-clear"]')
    pg.wait_for_timeout(300)
    pg.click('[data-act="notify-plan-clear"]')
    pg.wait_for_timeout(400)
    chk('清除选择后取消高亮', pg.locator('.nr-card.on').count() == 0)
    chk('预览回到按场景取样的内容', '今天还差 4 杯' not in pg.locator('#nr-tpl-preview').inner_text())
    pg.click('[data-act="notify-board-toggle"][data-b="water"]')
    pg.wait_for_timeout(300)
    chk('模块板块不能直接停用（提示去功能模块）', '功能模块' in pg.locator('#toast').inner_text())

    print('\n[5e] 历史推送记录面板（v216）')
    hist = pg.locator('#nr-hist-list .nr-card')
    chk('历史面板有 3 组（按提醒聚合）', hist.count() == 3, str(hist.count()))
    htxt = pg.locator('#nr-hist-list').inner_text()
    chk('聚合状态：成功/部分成功/未发送',
        '成功' in htxt and '部分成功' in htxt and '未发送' in htxt, htxt[:140])
    chk('逐渠道成败徽标', '企微 ✓ 已发送' in htxt and '邮件 ✗ 失败' in htxt, htxt[:160])
    chk('浏览器标「本地」', '浏览器 · 本地' in htxt, '')
    chk('失败原因透传（SMTP 授权码）', '535' in htxt, htxt[:160])
    chk('skip 原因透传（已关闭）', '已关闭' in htxt, '')
    pg.select_option('#nr-h-st', 'fail')
    pg.wait_for_timeout(400)
    chk('按失败筛选只剩 1 组', pg.locator('#nr-hist-list .nr-card').count() == 1,
        str(pg.locator('#nr-hist-list .nr-card').count()))
    # v267：重试次数要标出来 + 面板里写清「失败会按分钟重试」的口径
    chk('失败渠道标出重试次数（已重试 2 次）', '已重试 2 次' in htxt, htxt[:200])
    chk('失败原因行带尝试次数', '已尝试 3 次' in htxt, htxt[:200])
    chk('面板写明失败会按分钟重试', '按分钟自动重试' in pg.inner_text('#nr-hist-list')
        or '按分钟自动重试' in pg.locator('.nr-panel').last.inner_text(),
        pg.locator('.nr-panel').last.inner_text()[:200])
    pg.select_option('#nr-h-st', '')
    pg.wait_for_timeout(300)

    print('\n[6] 配置页旧入口已移除')
    pg.click('[data-nav="config"]')
    pg.wait_for_timeout(900)
    chk('配置页没有通知通道矩阵', pg.locator('.mx-table').count() == 0)
    chk('配置页没有今日推送计划', pg.locator('text=今日推送计划').count() == 0)
    chk('配置页仍有最近发送', pg.locator('text=最近发送').count() >= 1)

    print('\n[7] v266 三道门：配置门 / 关闭影响数 / 历史态标黄')

    # 7a. 路由页开关：渠道没配置就不许开（开关不翻转）
    pg.click('[data-nav="notifyroute"]')
    pg.wait_for_timeout(900)
    mail_chip = '[data-act="notify-board-ch"][data-b="task"][data-ch="mail"]'
    # 先确保它是关着的，再点「开」——未配置的渠道应该开不了
    if 'on' in (pg.locator(mail_chip).get_attribute('class') or ''):
        pg.click(mail_chip)
        pg.wait_for_timeout(600)
    pg.click(mail_chip)
    pg.wait_for_timeout(900)
    chk('未配置的渠道开不了：开关保持原状',
        'on' not in (pg.locator(mail_chip).get_attribute('class') or ''),
        pg.locator(mail_chip).get_attribute('class') or '')
    toast_txt = pg.locator('#toasts .nbar').last.inner_text() if pg.locator('#toasts .nbar').count() else ''
    chk('拦截时给出「还未进行相关渠道配置」的提示',
        '相关渠道配置' in toast_txt or '还没配置' in toast_txt, toast_txt[:120])
    chk('拦截提示带「去开启」按钮', pg.locator('#toasts .nbar .act').count() >= 1,
        toast_txt[:120])

    # 7b. 关掉一个正在用的渠道要说清影响多少条
    wecom_chip = '[data-act="notify-board-ch"][data-b="med"][data-ch="wecom"]'
    pg.click(wecom_chip)
    pg.wait_for_timeout(800)
    toast_txt = pg.locator('#toasts .nbar').last.inner_text() if pg.locator('#toasts .nbar').count() else ''
    chk('关闭渠道时提示影响条数', '条提醒将不再走该渠道' in toast_txt, toast_txt[:120])

    # 7c. 历史态：条目里存着的渠道被板块关掉 → 取消勾选 + 标黄说明
    BOARDS['task']['channels']['mail'] = False
    board['data']['tasks'] = [{
        'id': 't9', 'title': '历史渠道被拦的任务', 'note': '', 'tag': '工作', 'priority': '中',
        'status': 'todo', 'due': '2026-11-27', 'createdAt': '2026-11-26T08:00:00Z',
        'notify': True, 'notifyPlan': {'channels': ['mail', 'wecom']},
    }]
    board['rev'] += 1
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2000)
    pg.click('.nav-item[data-nav="board"]')
    pg.wait_for_timeout(1200)
    pg.click('.board .task')
    pg.wait_for_timeout(1000)
    # 抽屉默认是详情态，编辑表单要再点一次「编辑」
    if pg.locator('#task-form').count() == 0:
        pg.click('#modal-root [data-act="task-edit"]')
        pg.wait_for_timeout(1000)
    chk('抽屉里有渠道勾选框（F2：6 个）', pg.locator('#task-form [data-channel]').count() == 6,
        str(pg.locator('#task-form [data-channel]').count()))
    chk('F2 任务抽屉含新 3 渠道勾选框（钉钉/飞书/Server酱）',
        pg.locator('#task-form [data-channel="dingtalk"]').count() == 1
        and pg.locator('#task-form [data-channel="feishu"]').count() == 1
        and pg.locator('#task-form [data-channel="scmax"]').count() == 1)
    mail_box = pg.locator('#task-form [data-channel="mail"]')
    chk('被板块拦下的渠道自动取消勾选', mail_box.count() == 1 and not mail_box.is_checked(),
        str(mail_box.is_checked() if mail_box.count() else 'missing'))
    chk('给出标黄说明', pg.locator('#task-form .chan-warn').count() >= 1,
        str(pg.locator('#task-form .chan-warn').count()))
    if pg.locator('#task-form .chan-warn').count():
        warn_txt = pg.locator('#task-form .chan-warn').first.text_content() or ''
        chk('黄条写明是邮件被拦下', '邮件' in warn_txt, warn_txt[:120])

    # 7d. 在弹窗里勾一个没配置的渠道 → 立刻被取消 + 提示
    wecom_box = pg.locator('#task-form [data-channel="wecom"]')
    if wecom_box.count():
        # 折叠区里的复选框不可见，直接派发 change 事件走同一套门检
        pg.evaluate("() => { const el = document.querySelector('#task-form [data-channel=\"wecom\"]');"
                    " if (el) { el.checked = true; el.dispatchEvent(new Event('change', {bubbles: true})); } }")
        pg.wait_for_timeout(1200)
        chk('未配置的渠道勾不上（被弹窗拦回）', not wecom_box.is_checked(),
            str(wecom_box.is_checked()))
        t2 = pg.locator('#toasts .nbar').last.inner_text() if pg.locator('#toasts .nbar').count() else ''
        chk('弹窗拦截也有提示', '相关渠道配置' in t2 or '还没配置' in t2, t2[:120])

    # 7e. 第二道门：板块通知没开 → 条目里的渠道同样被拦下
    pg.click('#task-form [data-act="task-cancel"]')
    pg.wait_for_timeout(500)
    pg.click('[data-nav="notifyroute"]')
    pg.wait_for_timeout(900)
    pg.click('[data-act="notify-board-toggle"][data-b="task"]')
    pg.wait_for_timeout(600)
    pg.click('.nav-item[data-nav="board"]')
    pg.wait_for_timeout(1000)
    pg.click('.board .task')
    pg.wait_for_timeout(900)
    if pg.locator('#task-form').count() == 0:
        pg.click('#modal-root [data-act="task-edit"]')
        pg.wait_for_timeout(900)
    warn2 = pg.locator('#task-form .chan-warn').first.text_content() if pg.locator('#task-form .chan-warn').count() else ''
    chk('板块通知关掉时，条目渠道被拦并说明原因',
        '未开启通知' in (warn2 or ''), (warn2 or '没有黄条')[:120])

    print('\n[8] v268 站点邮件模板（管理员专属）')
    # 上一段可能留着抽屉遮罩，重新载入最稳
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2000)
    pg.click('[data-nav="notifyroute"]')
    pg.wait_for_timeout(1800)
    chk('管理员能看到「站点邮件」分类',
        pg.locator('[data-act="notify-tpl-tab"][data-t="site"]').count() == 1,
        str(pg.locator('[data-act="notify-tpl-tab"][data-t="site"]').count()))
    pg.click('[data-act="notify-tpl-tab"][data-t="site"]')
    pg.wait_for_timeout(900)
    chk('站点邮件面板有「注册验证码」场景',
        pg.locator('[data-act="notify-site-scene"][data-s="register_code"]').count() == 1)
    chk('站点邮件面板有「找回密码链接」场景',
        pg.locator('[data-act="notify-site-scene"][data-s="password_reset"]').count() == 1)
    chk('变量条里有 {验证码}',
        pg.locator('[data-act="notify-site-var"][data-v="{验证码}"]').count() == 1)
    chk('变量条里有 {重置链接}',
        pg.locator('[data-act="notify-site-var"][data-v="{重置链接}"]').count() == 1)
    chk('有保存 / 试发 / 恢复默认三个按钮',
        pg.locator('[data-act="notify-site-save"]').count() == 1
        and pg.locator('[data-act="notify-site-test"]').count() == 1
        and pg.locator('[data-act="notify-site-reset"]').count() == 1)
    site_txt = pg.inner_text('#nr-st-preview') if pg.locator('#nr-st-preview').count() else ''
    chk('预览用假值渲染（能看到 123456）', '123456' in site_txt, site_txt[:160])
    chk('预览里有 HTML 卡片', pg.locator('#nr-st-preview .nr-mailprev').count() == 1,
        str(pg.locator('#nr-st-preview .nr-mailprev').count()))
    chk('站点邮件面板有主题色选色器', pg.locator('#nr-st-color').count() == 1,
        str(pg.locator('#nr-st-color').count()))
    # v284：站点邮件主题色也走选色器，可填任意 hex
    pg.evaluate("""() => {
      const el = document.getElementById('nr-st-color');
      el.value = '#b3261e';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }""")
    pg.wait_for_timeout(400)
    chk('站点邮件选色器换色生效',
        '#b3261e' in (pg.locator('#nr-st-preview .nr-mailprev').inner_html() or ''))
    # v268 首版三处修正：实时预览 / 变量插入生效 / 试发按场景
    pg.fill('#nr-st-body', '你的验证码是 {验证码}，{有效期}内有效')
    pg.wait_for_timeout(400)
    chk('正文一改，预览实时跟着变',
        '你的验证码是' in pg.inner_text('#nr-st-preview'),
        pg.inner_text('#nr-st-preview')[:120])
    chk('预览用假值替换了变量',
        '123456' in pg.inner_text('#nr-st-preview'),
        pg.inner_text('#nr-st-preview')[:120])
    pg.click('[data-act="notify-site-var"][data-v="{站点名}"]')
    pg.wait_for_timeout(400)
    body_val = pg.locator('#nr-st-body').input_value() or ''
    chk('点变量能插进正文框（且不被重绘冲掉）', '{站点名}' in body_val, body_val[:140])
    pg.click('[data-act="notify-site-scene"][data-s="password_reset"]')
    pg.wait_for_timeout(700)
    chk('切到找回密码场景后变量变了',
        '{重置链接}' in (pg.locator('#nr-st-body').input_value() or ''),
        (pg.locator('#nr-st-body').input_value() or '')[:120])
    pg.click('[data-act="notify-site-test"]')
    pg.wait_for_timeout(900)
    chk('试发带上当前场景', (SITE_TEST.get('body') or {}).get('scene') == 'password_reset',
        json.dumps(SITE_TEST.get('body'), ensure_ascii=False))
    pg.click('[data-act="notify-tpl-tab"][data-t="user"]')
    pg.wait_for_timeout(700)
    chk('切回提醒文案分类正常',
        pg.locator('[data-act="notify-tpl-scene"][data-s="med"]').count() == 1)

    # 普通用户不该看到站点邮件分类
    USER['is_admin'] = 0
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2200)
    pg.click('[data-nav="notifyroute"]')
    pg.wait_for_timeout(1600)
    chk('普通用户看不到站点邮件分类',
        pg.locator('[data-act="notify-tpl-tab"][data-t="site"]').count() == 0,
        str(pg.locator('[data-act="notify-tpl-tab"][data-t="site"]').count()))
    USER['is_admin'] = 1

    chk('无 JS 运行时异常', len(errs) == 0, json.dumps(errs[:3], ensure_ascii=False))
    br.close()

srv.shutdown()
print('\n==============================================')
print('通知路由页：%d 通过 / %d 失败' % (PASS, FAIL))
if FAILS:
    print('失败：' + ' / '.join(FAILS))
raise SystemExit(0 if FAIL == 0 else 1)
