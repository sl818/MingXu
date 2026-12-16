# -*- coding: utf-8 -*-
"""用户管理改版 · 前后对比截图。
用法：python shots-admin-user.py <输出前缀，如 docs/images/admin-user-before>
改前跑一次（旧行内按钮版，只有列表图），改后跑一次（列表 + 单用户管理对话框）。
"""
import http.server, threading, json, socketserver, secrets, sys
from playwright.sync_api import sync_playwright

DOC = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
PREFIX = sys.argv[1] if len(sys.argv) > 1 else 'docs/images/admin-user-shot'

USERS = [
    {'id': 1, 'email': 'admin@sl00.top', 'display_name': '管理员', 'is_admin': True,
     'status': 'active', 'created_at': '2026-10-22 23:09:07', 'last_login_at': '2026-11-20 19:05:57'},
    {'id': 2, 'email': 'slgzs88@qq.com', 'display_name': '测试用户', 'is_admin': False,
     'status': 'active', 'created_at': '2026-10-23 00:04:59', 'last_login_at': '2026-10-23 15:51:03'},
    {'id': 4, 'email': 'test@sl00.top', 'display_name': '移动测试账号', 'is_admin': False,
     'status': 'active', 'created_at': '2026-10-23 15:55:09', 'last_login_at': '2026-11-28 23:56:03'},
    {'id': 6, 'email': 'sl@sl00.top', 'display_name': '晚风', 'is_admin': True,
     'status': 'active', 'created_at': '2026-10-24 19:51:22', 'last_login_at': '2026-11-30 13:19:40'},
    {'id': 7, 'email': '3337676491@qq.com', 'display_name': 'li', 'is_admin': False,
     'status': 'disabled', 'created_at': '2026-11-20 17:59:43', 'last_login_at': '2026-11-28 12:06:22'},
]
SETTINGS = {'registration_open': True, 'registration_mode': 'email',
            'site_mail_ready': True, 'invite_code': 'D6695B5A', 'site_name': '明序'}
ADMIN = USERS[0]
sessions = {}
BOARD = {'version': 2, 'habits': [], 'tasks': [], 'checks': {}, 'essays': [], 'weights': [],
         'meds': [], 'medLogs': {}, 'money': {}, 'settings': {}, 'essayTags': [], 'quit': {}}


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _j(self, obj, code=200, eh=None):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        for k, v in (eh or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def _auth(self):
        for part in (self.headers.get('Cookie') or '').split(';'):
            if part.strip().startswith('sid='):
                return sessions.get(part.strip()[4:])
        return None

    def do_GET(self):
        p = self.path.split('?')[0]
        if p in ('/index.html', '/'):
            body = open(DOC + '/index.html', 'rb').read()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p.startswith('/assets/') or p.startswith('/icons/') or p == '/manifest.json':
            try:
                body = open(DOC + p, 'rb').read()
                self.send_response(200)
                self.send_header('Content-Length', str(len(body)))
                ct = 'text/css' if p.endswith('.css') else 'application/javascript' if p.endswith('.js') else 'application/octet-stream'
                self.send_header('Content-Type', ct)
                self.end_headers()
                self.wfile.write(body)
            except Exception:
                self.send_response(404)
                self.end_headers()
            return
        if p.startswith('/api.php'):
            a = self.path.split('action=')[-1].split('&')[0]
            u = self._auth()
            if a == 'me':
                self._j({'ok': True, 'user': u, 'csrf': 'x', 'site_name': '明序',
                         'registration_open': True, 'registration_mode': 'email'})
            elif a == 'status':
                self._j({'ok': True, 'installed': True})
            elif a == 'load':
                self._j({'ok': True, 'data': BOARD, 'rev': 1, 'updated_at': 1792813000000})
            elif a == 'admin_users':
                self._j({'ok': True, 'users': USERS if u else []})
            elif a == 'admin_settings':
                self._j({'ok': True, 'settings': SETTINGS})
            elif a in ('push_status', 'ics_status'):
                self._j({'ok': True, 'enabled': False, 'webhook_set': False, 'token': 'x', 'url': 'x'})
            elif a == 'mail_status':
                self._j({'ok': True, 'config': {'hasSecret': False, 'enabled': False}, 'crypto_ready': True, 'recipient': 'a@b.com'})
            elif a == 'site_mail_status':
                self._j({'ok': True, 'config': {'host': 'smtp.qq.com', 'port': 465, 'secure': 'ssl',
                                                'user': 'a@b.com', 'from': 'a@b.com', 'name': '明序',
                                                'hasSecret': True}, 'ready': True, 'admin_email': 'a@b.com'})
            elif a == 'notify_prefs':
                self._j({'ok': True, 'kinds': {}, 'channels': {
                    'wecom': '企业微信', 'mail': '邮件', 'dingtalk': '钉钉',
                    'feishu': '飞书', 'scmax': 'Server酱'}, 'prefs': {}, 'quiet': False,
                         'report': {}, 'boards': {}, 'quietCfg': {'on': False, 'start': '23:00', 'end': '07:00'},
                         'templates': {}, 'global': True})
            elif a == 'push_preview':
                self._j({'ok': True, 'date': '2026-11-30', 'items': []})
            elif a == 'push_history':
                self._j({'ok': True, 'items': []})
            else:
                self._j({'ok': False, 'error': 'unknown'}, 404)
            return
        self.send_response(404)
        self.end_headers()

    def do_POST(self):
        if not self.path.startswith('/api.php'):
            self.send_response(405)
            self.end_headers()
            return
        a = self.path.split('action=')[-1].split('&')[0]
        n = int(self.headers.get('Content-Length', 0))
        try:
            body = json.loads(self.rfile.read(n) or b'{}')
        except Exception:
            body = {}
        if a == 'login':
            sid = secrets.token_hex(8)
            sessions[sid] = ADMIN
            self._j({'ok': True, 'user': ADMIN, 'csrf': 'x', 'site_name': '明序'},
                    eh={'Set-Cookie': 'sid=' + sid + '; Path=/'})
        elif a in ('save', 'force'):
            self._j({'ok': True, 'rev': 2, 'updated_at': 1792813000000})
        else:
            self._j({'ok': False, 'error': '?', 'code': 'x'}, 404)


class TS(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


srv = TS(('127.0.0.1', 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1360, 'height': 900},
                         device_scale_factor=2)
    pg = ctx.new_page()
    pg.add_init_script("try{localStorage.setItem('lifeboard.theme.mode','light')}catch(e){}")
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(900)
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(500)
        pg.fill('input[name="email"]', 'admin@sl00.top')
        pg.fill('input[name="password"]', 'x')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(1600)
    pg.evaluate("() => { const s=document.querySelector('[data-nav=\"settings\"]'); if(s) s.click(); }")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const b=document.querySelector('[data-act=\"admin-panel\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(1200)
    panel = pg.locator('#admin-panel')
    if panel.count():
        panel.screenshot(path=PREFIX + '-panel.png')
        print('已截：' + PREFIX + '-panel.png')
        btn = pg.locator('[data-act="admin-manage"]').first
        if btn.count():
            btn.click()
            pg.wait_for_timeout(900)
            card = pg.locator('#admin-user-card')
            if card.count():
                card.screenshot(path=PREFIX + '-detail.png')
                print('已截：' + PREFIX + '-detail.png')
            else:
                print('未找到 #admin-user-card（改前版本属正常）')
        else:
            print('无「管理」按钮（改前版本属正常，只截列表）')
    else:
        print('未找到 #admin-panel，请检查登录/导航')
    br.close()
srv.shutdown()
