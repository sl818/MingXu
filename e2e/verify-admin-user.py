# -*- coding: utf-8 -*-
"""v247 用户管理改版：行内「管理」入口 + 单用户管理对话框
（角色下拉 / 状态 / 改名 / 重置密码 / 重置邮箱）。
mock 的 admin_user_update 实现与 api.php / local-dev.py 同一套校验口径。
用法：python e2e/verify-admin-user.py
"""
import http.server, threading, json, socketserver, secrets, re
from playwright.sync_api import sync_playwright

DOC = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'

USERS = [
    {'id': 1, 'email': 'admin@sl00.top', 'password': 'x', 'display_name': '管理员',
     'is_admin': True, 'status': 'active', 'created_at': '2026-10-22 23:09:07',
     'last_login_at': '2026-11-20 19:05:57', 'session_epoch': 1},
    {'id': 2, 'email': 'test@sl00.top', 'password': 'x', 'display_name': '移动测试账号',
     'is_admin': False, 'status': 'active', 'created_at': '2026-10-23 15:55:09',
     'last_login_at': '2026-11-28 23:56:03', 'session_epoch': 1},
    {'id': 3, 'email': '3337676491@qq.com', 'password': 'x', 'display_name': 'li',
     'is_admin': False, 'status': 'disabled', 'created_at': '2026-11-20 17:59:43',
     'last_login_at': '2026-11-28 12:06:22', 'session_epoch': 1},
]
SETTINGS = {'registration_open': True, 'registration_mode': 'email',
            'site_mail_ready': True, 'invite_code': 'D6695B5A', 'site_name': '明序'}
ADMIN = USERS[0]
sessions = {}
CALLS = []
BOARD = {'version': 2, 'habits': [], 'tasks': [], 'checks': {}, 'essays': [], 'weights': [],
         'meds': [], 'medLogs': {}, 'money': {}, 'settings': {}, 'essayTags': [], 'quit': {}}


def public_user(u):
    return {'id': int(u['id']), 'email': u['email'],
            'display_name': u.get('display_name') or '',
            'is_admin': bool(u.get('is_admin')), 'status': u.get('status') or 'active',
            'created_at': u.get('created_at'), 'last_login_at': u.get('last_login_at')}


def admin_user_update_mock(admin, body):
    """与 api.php admin_user_update 同一套分支与错误码"""
    tid = int(body.get('id') or 0)
    act = body.get('action') or ''
    val = str(body.get('value') or '')
    t = next((x for x in USERS if int(x['id']) == tid), None)
    if not t:
        raise ApiErr('用户不存在', 404, 'not_found')
    if act == 'reset_password':
        if len(val) < 8:
            raise ApiErr('新密码至少 8 位', 400, 'bad_password')
        t['password'] = val
        t['session_epoch'] = int(t.get('session_epoch') or 1) + 1
        return public_user(t)
    if act == 'set_status':
        status = 'disabled' if val == 'disabled' else 'active'
        if tid == int(admin['id']) and status == 'disabled':
            raise ApiErr('不能停用自己的管理员账号', 400, 'cannot_disable_self')
        t['status'] = status
        return public_user(t)
    if act == 'set_display_name':
        name = val.strip()
        if len(name) > 40:
            raise ApiErr('用户名最多 40 个字符', 400, 'bad_display_name')
        t['display_name'] = name
        return public_user(t)
    if act == 'set_email':
        mail = val.strip().lower()
        if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', mail):
            raise ApiErr('邮箱格式不正确', 400, 'bad_email')
        if any(int(x['id']) != tid and x['email'].lower() == mail for x in USERS):
            raise ApiErr('这个邮箱已被其他账号使用', 400, 'email_taken')
        t['email'] = mail
        return public_user(t)
    if act == 'set_admin':
        if tid == int(admin['id']) and val != 'admin':
            raise ApiErr('不能修改自己的管理员角色', 400, 'cannot_demote_self')
        t['is_admin'] = (val == 'admin')
        return public_user(t)
    raise ApiErr('未知的用户操作', 400, 'bad_action')


class ApiErr(Exception):
    def __init__(self, msg, status=400, code=''):
        super().__init__(msg)
        self.msg = msg
        self.status = status
        self.code = code


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _j(self, obj, status=200, eh=None):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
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
                self._j({'ok': True, 'users': [public_user(x) for x in USERS] if u else []})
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
        CALLS.append((a, body))
        if a == 'login':
            sid = secrets.token_hex(8)
            sessions[sid] = ADMIN
            self._j({'ok': True, 'user': public_user(ADMIN), 'csrf': 'x', 'site_name': '明序'},
                    eh={'Set-Cookie': 'sid=' + sid + '; Path=/'})
            return
        if a == 'admin_user_update':
            u = self._auth()
            if not u:
                self._j({'ok': False, 'error': '请先登录', 'code': 'unauthenticated'}, 401)
                return
            if not u.get('is_admin'):
                self._j({'ok': False, 'error': '需要管理员权限', 'code': 'forbidden'}, 403)
                return
            try:
                self._j({'ok': True, 'user': admin_user_update_mock(u, body)})
            except ApiErr as e:
                self._j({'ok': False, 'error': e.msg, 'code': e.code}, e.status)
            return
        if a in ('save', 'force'):
            self._j({'ok': True, 'rev': 2, 'updated_at': 1792813000000})
            return
        self._j({'ok': False, 'error': '?', 'code': 'x'}, 404)


class TS(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


srv = TS(('127.0.0.1', 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

ok = [0, 0]


def rec(name, cond, note=''):
    if cond:
        ok[0] += 1
        print('PASS ', name, ' |', str(note)[:80])
    else:
        ok[1] += 1
        print('FAIL ', name, ' |', str(note)[:80])


def calls(action):
    return [b for a, b in CALLS if a == action]


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1360, 'height': 900})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    pg.on('dialog', lambda d: d.accept())
    pg.add_init_script("try{localStorage.setItem('lifeboard.theme.mode','light')}catch(e){}")

    # ---------- 登录 & 打开面板 ----------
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
    rec('用户管理面板打开', pg.locator('#admin-panel').count() == 1)

    print('\n=== 列表行 ===')
    rec('每行有「管理」按钮', pg.locator('[data-act="admin-manage"]').count() == len(USERS))
    rec('行内不再有「重置密码」按钮', pg.locator('[data-act="admin-reset"]').count() == 0)
    rec('行内不再有「停用」按钮', pg.locator('[data-act="admin-toggle"]').count() == 0)
    rec('状态徽标保留（已停用）', '已停用' in pg.locator('#admin-panel').inner_text())
    rec('管理员徽标保留', '管理员' in pg.locator('#admin-panel').inner_text())
    rec('副标题写明点管理进入', '点「管理」' in pg.locator('#admin-panel').inner_text())

    print('\n=== 打开单用户管理对话框（非自己） ===')
    pg.locator('[data-act="admin-manage"]').nth(1).click()   # test@sl00.top
    pg.wait_for_timeout(800)
    card = pg.locator('#admin-user-card')
    rec('对话框打开', card.count() == 1)
    rec('标题带邮箱', 'test@sl00.top' in card.locator('#admin-user-title').inner_text())
    rec('五个区齐全', all(s in card.inner_text() for s in
        ('账号信息', '账号状态', '修改用户名', '重置密码', '重置邮箱')))
    rec('邮箱只读框有值', card.locator('#admin-user-email-view').input_value() == 'test@sl00.top')
    rec('注册时间只读', card.locator('#admin-user-email-view').get_attribute('readonly') is not None)
    ro = card.locator('input[readonly]')
    rec('只读输入框 ≥ 3 个（邮箱/注册/最近登录）', ro.count() >= 3, str(ro.count()))
    rec('角色下拉存在且值正确', card.locator('#admin-user-role').input_value() == 'user')
    rec('自己那行没点开——这里下拉可改', card.locator('#admin-user-role').is_enabled())
    rec('对话框带 data-keep-open', card.get_attribute('data-keep-open') == '1')

    print('\n=== 修改用户名 ===')
    pg.fill('#admin-user-name', '新名字小明')
    pg.click('[data-act="admin-user-name-save"]')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 set_display_name', c and c[-1].get('action') == 'set_display_name', str(c[-1] if c else ''))
    rec('提交了新名字', c and c[-1].get('value') == '新名字小明')
    pg.eval_on_selector('#admin-user-name', 'el => { el.value = "x".repeat(41); }')
    pg.click('[data-act="admin-user-name-save"]')
    pg.wait_for_timeout(500)
    rec('超长名前端拦截不发请求', len(calls('admin_user_update')) == 1,
        pg.locator('#admin-user-name-err').inner_text())

    print('\n=== 重置密码 ===')
    pg.fill('#admin-user-pw', 'short')
    pg.click('[data-act="admin-user-password"]')
    pg.wait_for_timeout(400)
    rec('太短被拦', '至少 8 位' in pg.locator('#admin-user-pw-err').inner_text())
    pg.fill('#admin-user-pw', 'longenough8')
    pg.fill('#admin-user-pw2', 'different999')
    pg.click('[data-act="admin-user-password"]')
    pg.wait_for_timeout(400)
    rec('不一致被拦', '不一致' in pg.locator('#admin-user-pw-err').inner_text())
    pg.fill('#admin-user-pw2', 'longenough8')
    pg.click('[data-act="admin-user-password"]')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 reset_password', c and c[-1].get('action') == 'reset_password')
    rec('成功后输入框清空', pg.locator('#admin-user-pw').input_value() == '')

    print('\n=== 重置邮箱 ===')
    pg.fill('#admin-user-mail', 'not-an-email')
    pg.click('[data-act="admin-user-email"]')
    pg.wait_for_timeout(400)
    rec('格式错被前端拦', '邮箱格式不正确' in pg.locator('#admin-user-mail-err').inner_text())
    pg.fill('#admin-user-mail', 'admin@sl00.top')
    pg.click('[data-act="admin-user-email"]')
    pg.wait_for_timeout(600)
    rec('撞唯一键显示服务端提示',
        '已被其他账号使用' in pg.locator('#admin-user-mail-err').inner_text(),
        pg.locator('#admin-user-mail-err').inner_text())
    pg.fill('#admin-user-mail', 'moved@example.com')
    pg.click('[data-act="admin-user-email"]')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 set_email', c and c[-1].get('action') == 'set_email', str(c[-1] if c else ''))
    rec('标题同步新邮箱', 'moved@example.com' in pg.locator('#admin-user-title').inner_text())
    rec('只读邮箱同步', pg.locator('#admin-user-email-view').input_value() == 'moved@example.com')
    rec('输入框清空', pg.locator('#admin-user-mail').input_value() == '')

    print('\n=== 停用 / 启用 ===')
    pg.click('#admin-user-status-btn')
    pg.wait_for_timeout(300)
    pg.evaluate("() => { const b = document.querySelector('.pop.on [data-pop-yes]'); if (b) b.click(); }")
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 set_status disabled', c and c[-1].get('action') == 'set_status'
        and c[-1].get('value') == 'disabled')
    rec('徽标变「已停用」', pg.locator('#admin-user-status-pill').inner_text() == '已停用')
    rec('按钮变「启用账号」', pg.locator('#admin-user-status-btn').inner_text() == '启用账号')
    pg.click('#admin-user-status-btn')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('再点调 set_status active', c and c[-1].get('value') == 'active')
    rec('徽标变回「正常」', pg.locator('#admin-user-status-pill').inner_text() == '正常')

    print('\n=== 角色下拉 ===')
    pg.select_option('#admin-user-role', 'admin')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 set_admin admin', c and c[-1].get('action') == 'set_admin'
        and c[-1].get('value') == 'admin')
    pg.select_option('#admin-user-role', 'user')
    pg.wait_for_timeout(700)
    c = calls('admin_user_update')
    rec('调了 set_admin user', c and c[-1].get('value') == 'user')

    print('\n=== 遮罩不关 + 返回列表 ===')
    pg.mouse.click(20, 450)
    pg.wait_for_timeout(500)
    rec('点遮罩对话框不关（data-keep-open）', pg.locator('#admin-user-card').count() == 1)
    pg.click('[data-act="admin-user-close"]')
    pg.wait_for_timeout(1200)
    rec('返回列表重开面板', pg.locator('#admin-panel').count() == 1)
    rec('列表行同步了新邮箱', 'moved@example.com' in pg.locator('#admin-panel').inner_text())
    rec('列表行同步了新用户名', '新名字小明' in pg.locator('#admin-panel').inner_text())

    print('\n=== 自己的账号 ===')
    pg.locator('[data-act="admin-manage"]').first.click()
    pg.wait_for_timeout(800)
    rec('自己的角色下拉禁用', pg.locator('#admin-user-role').is_disabled())
    pg.click('#admin-user-status-btn')
    pg.wait_for_timeout(600)
    rec('停用自己被服务端拦（走通知条）',
        '不能停用' in pg.locator('#toasts').inner_text(),
        pg.locator('#toasts').inner_text()[:60])

    rec('无 JS / console 报错', not errs, str(errs[:2]))
    br.close()

srv.shutdown()
print('\n' + '=' * 46)
print('用户管理改版：%d 通过 / %d 失败' % (ok[0], ok[1]))
