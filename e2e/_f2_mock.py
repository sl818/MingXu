# -*- coding: utf-8 -*-
"""阶段 4 批 F2 共享 e2e 辅助（下划线开头：不进入 --full 闸门）。

复用 _boot 的页面服务与登录/数据形状；只额外补齐 F2 相关 mock 路由：
  GET  notify_prefs / notify_secret_status / push_history / push_preview
  POST login(继承) / save / notify_prefs_save / notify_secret_save / notify_secret_test
并把所有请求记入 F2['requests'] 供断言（不回显凭证明文）。
"""
import copy
import json
import os
import secrets
import sys
import threading
import time

_HERE = os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

import _boot as B  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402,F401  （供 from _f2_mock import * 的脚本使用）

ROOT = B.DOC
TODAY = '2026-10-25'

_CH6 = ['wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax']
BOARDS_DEFAULT = {
    'med': {'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'water': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'move': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}, 'instances': {}},
    'breathe': {'channels': {'wecom': True, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'quit': {'channels': {'wecom': False, 'mail': False, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'task': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'habit': {'on': True, 'channels': {'wecom': True, 'mail': False, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'notice': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'countdown': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'debt': {'on': True, 'channels': {'wecom': True, 'mail': True, 'browser': False, 'dingtalk': False, 'feishu': False, 'scmax': False}},
    'report': {'on': True, 'channels': {'wecom': True, 'mail': False, 'browser': True, 'dingtalk': False, 'feishu': False, 'scmax': False}},
}
TEMPLATES = {
    'scenes': {k: {'title': '明序 · {标题}', 'body': '{正文}', 'browser': '明序：{浏览器文案}'}
               for k in ('med', 'task', 'habit', 'water', 'move', 'breathe', 'report', 'notice', 'countdown', 'debt', 'test')},
    'mail': {'color': 'blue', 'footer': '明序', 'mode': 'html'},
}
F2 = {
    'secret': None,
    'secret_ready': True,
    'test_fail': {},
    'requests': [],
    'boards': None,
    'quiet': None,
    'global': None,
    'report': None,
    'templates': None,
    'board_data': None,
    'user': None,
}


def reset(secret=None, boards=None, user=None, board_data=None):
    F2['secret'] = secret if secret is not None else {
        'dingtalk': {'configured': True, 'usable': True},
        'feishu': {'configured': False, 'usable': False},
        'scmax': {'configured': True, 'usable': False},
    }
    F2['secret_ready'] = True
    F2['test_fail'] = {}
    F2['requests'] = []
    F2['boards'] = copy.deepcopy(boards if boards is not None else BOARDS_DEFAULT)
    F2['quiet'] = {'on': False, 'start': '23:00', 'end': '07:00'}
    F2['global'] = True
    F2['report'] = {'morning': '08:20', 'noon': '12:30', 'evening': '20:00'}
    F2['templates'] = copy.deepcopy(TEMPLATES)
    F2['board_data'] = board_data if board_data is not None else copy.deepcopy(B.make_board(TODAY)['data'])
    F2['user'] = user or {'id': 1, 'email': 'test@example.com', 'display_name': '测试', 'is_admin': 1}
    B.USER = F2['user']
    B.sessions.clear()


def _secret_payload():
    return {'ok': True, 'ready': bool(F2['secret_ready']),
            'channels': copy.deepcopy(F2['secret'])}


def _prefs_payload(ok=True):
    return {
        'ok': True,
        'kinds': {'med': '用药', 'task': '待办', 'habit': '习惯', 'water': '喝水', 'move': '运动',
                  'breathe': '478呼吸', 'report': '每日小结', 'notice': '自定义提醒',
                  'countdown': '倒数日', 'debt': '还款', 'test': '测试消息'},
        'channels': {'wecom': '企业微信', 'mail': '邮件', 'dingtalk': '钉钉', 'feishu': '飞书', 'scmax': 'Server酱'},
        'prefs': {},
        'quiet': bool(F2['quiet'].get('on')),
        'report': copy.deepcopy(F2['report']),
        'boards': copy.deepcopy(F2['boards']),
        'quietCfg': copy.deepcopy(F2['quiet']),
        'templates': copy.deepcopy(F2['templates']),
        'global': F2['global'],
    }


def _merge_boards(sub):
    if not isinstance(sub, dict):
        return
    for bid, row in sub.items():
        if not isinstance(row, dict):
            continue
        cur = F2['boards'].setdefault(bid, {'channels': {k: False for k in _CH6}})
        if isinstance(row.get('channels'), dict):
            ch = cur.setdefault('channels', {k: False for k in _CH6})
            for k, v in row['channels'].items():
                if k in _CH6:
                    ch[k] = bool(v)
        if 'on' in row:
            cur['on'] = bool(row['on'])
        if bid == 'move' and isinstance(row.get('instances'), dict):
            insts = cur.setdefault('instances', {})
            for sid, irow in row['instances'].items():
                if not isinstance(irow, dict):
                    continue
                ich = irow.get('channels') or {}
                insts[sid] = {
                    'on': bool(irow.get('on', True)),
                    'channels': {k: bool(ich.get(k)) for k in _CH6},
                }


class H(B.H):
    def _read_body(self):
        n = int(self.headers.get('Content-Length', 0))
        try:
            return json.loads(self.rfile.read(n) or b'{}')
        except Exception:
            return {}

    def do_GET(self):
        if self.path.startswith('/api.php'):
            a = self.path.split('action=')[-1].split('&')[0]
            if a == 'notify_prefs':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j(_prefs_payload())
                return
            if a == 'notify_secret_status':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j(_secret_payload())
                return
            if a == 'push_history':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j({'ok': True, 'items': []})
                return
            if a == 'push_preview':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j({'ok': True, 'date': TODAY, 'items': []})
                return
            if a == 'load':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j({'ok': True, 'data': copy.deepcopy(F2['board_data']), 'rev': 9,
                         'updated_at': 1792813000000})
                return
            if a == 'push_status':
                self._j({'ok': True, 'enabled': True, 'webhook': 'https://example.invalid/hook',
                         'sent_today': 0, 'last_sent': '', 'recent': []})
                return
            if a == 'mail_status':
                self._j({'ok': True, 'crypto_ready': True, 'recipient': 'test@example.com',
                         'config': {'host': 'smtp.example.invalid', 'port': 465, 'secure': 'ssl',
                                    'user': 'test@example.com', 'from': 'test@example.com', 'name': '测试',
                                    'hasSecret': True, 'enabled': True, 'lastError': '', 'lastTestAt': ''}})
                return
            if a == 'site_mail_status':
                self._j({'ok': True, 'config': {}, 'ready': False, 'admin_email': 'test@example.com'})
                return
            if a == 'me':
                F2['requests'].append({'m': 'GET', 'a': a})
                self._j({'ok': True, 'user': B.sessions.get(self._sid()), 'csrf': 'x',
                         'registration_open': False, 'registration_mode': 'closed', 'need_code': False,
                         'code_ready': False, 'site_name': '明序'})
                return
            if a == 'task_log_list':
                self._j({'ok': True, 'logs': []})
                return
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/api.php'):
            a = self.path.split('action=')[-1].split('&')[0]
            if a == 'login':
                sid = secrets.token_hex(8)
                B.sessions[sid] = F2['user']
                self._j({'ok': True, 'user': F2['user'], 'csrf': 'x', 'registration_open': False},
                        eh={'Set-Cookie': 'sid=' + sid + '; Path=/'})
                return
            if a == 'notify_prefs_save':
                body = self._read_body()
                F2['requests'].append({'m': 'POST', 'a': a, 'body': copy.deepcopy(body)})
                if 'boards' in body:
                    _merge_boards(body.get('boards'))
                if 'quiet' in body:
                    q = body.get('quiet')
                    if isinstance(q, dict):
                        F2['quiet'] = {'on': bool(q.get('on')), 'start': str(q.get('start') or '23:00'),
                                       'end': str(q.get('end') or '07:00')}
                    else:
                        F2['quiet']['on'] = bool(q)
                if 'report' in body and isinstance(body.get('report'), dict):
                    F2['report'] = body['report']
                if 'global' in body:
                    F2['global'] = bool(body.get('global'))
                self._j(_prefs_payload())
                return
            if a == 'notify_secret_save':
                body = self._read_body()
                F2['requests'].append({'m': 'POST', 'a': a, 'body': copy.deepcopy(body)})
                if not (F2['user'] or {}).get('is_admin'):
                    self._j({'ok': False, 'error': '需要管理员权限', 'code': 'forbidden'}, 403)
                    return
                ch = str(body.get('channel') or '')
                if ch not in F2['secret']:
                    self._j({'ok': False, 'error': '未知的通知渠道', 'code': 'bad_channel'}, 400)
                    return
                if body.get('value') and body.get('clear'):
                    self._j({'ok': False, 'error': '不能同时填写凭证和清除', 'code': 'secret_save_failed'}, 400)
                    return
                if body.get('clear'):
                    F2['secret'][ch] = {'configured': False, 'usable': False}
                elif str(body.get('value') or '').strip():
                    F2['secret'][ch] = {'configured': True, 'usable': bool(F2['secret_ready'])}
                self._j(_secret_payload())
                return
            if a == 'notify_secret_test':
                body = self._read_body()
                F2['requests'].append({'m': 'POST', 'a': a, 'body': copy.deepcopy(body)})
                if not (F2['user'] or {}).get('is_admin'):
                    self._j({'ok': False, 'error': '需要管理员权限', 'code': 'forbidden'}, 403)
                    return
                ch = str(body.get('channel') or '')
                if ch not in F2['secret'] or not F2['secret'][ch].get('configured'):
                    self._j({'ok': False, 'error': '该渠道尚未配置凭证', 'code': 'secret_missing'}, 400)
                    return
                if F2['test_fail'].get(ch):
                    self._j({'ok': False, 'error': '没发出去：HTTP 502：钉钉返回 19024：未命中关键词（请把机器人关键词设为「明序」）',
                             'code': 'notify_test_failed'}, 502)
                    return
                self._j({'ok': True, 'channel': ch, 'target': '**** 已脱敏目标 ****'})
                return
            if a == 'save' or a == 'force':
                body = self._read_body()
                F2['requests'].append({'m': 'POST', 'a': a})
                if a == 'save':
                    F2['board_data'] = copy.deepcopy(body.get('data') or F2['board_data'])
                    try:
                        B.stats['saves'][0] += 1
                    except Exception:
                        pass
                self._j({'ok': True, 'rev': 10, 'updated_at': 1792813000000})
                return
            if a == 'task_log_add':
                body = self._read_body()
                self._j({'ok': True})
                return
        return super().do_POST()


def start(**kw):
    reset(**kw)
    srv = B.TS(('127.0.0.1', 0), H)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


def stop(srv):
    try:
        srv.shutdown()
        srv.server_close()
    except Exception:
        pass


def login(pg, port):
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(700)
    if pg.locator('[data-act="cloud-login"]').count() > 0:
        try:
            pg.locator('[data-act="cloud-login"]').last.click()
            pg.wait_for_timeout(300)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2400)
        except Exception:
            pass


def go(pg, nav):
    pg.evaluate("""v => {
        const els = [...document.querySelectorAll('[data-nav="' + v + '"]')];
        const e = els.find(x => x.offsetParent !== null) || els[0];
        if (e) e.click();
    }""", nav)
    pg.wait_for_timeout(700)


def chk(name, ok, detail=''):
    if ok:
        print('  \u2713 ' + name)
    else:
        print('  \u2717 ' + name + ('  << ' + str(detail) if detail != '' else ''))


class Checker:
    def __init__(self, title):
        self.title = title
        self.p = 0
        self.fails = []

    def chk(self, name, ok, detail=''):
        if ok:
            self.p += 1
            print('  \u2713 ' + name)
        else:
            self.fails.append(name)
            print('  \u2717 ' + name + ('  << ' + str(detail) if detail != '' else ''))

    def done(self):
        print('\n' + '=' * 46)
        print('%s：%d 通过 / %d 失败' % (self.title, self.p, len(self.fails)))
        if self.fails:
            print('失败：' + ' / '.join(self.fails))
        return 0 if not self.fails else 1
