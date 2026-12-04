# -*- coding: utf-8 -*-
"""布局 / 壳测试（v298 起）：top / flat / framed 三值、顶栏 + 侧栏壳、折叠、持久化、旧 wide 归一。
自带 mock 服务，不碰真实账号。"""
import http.server, threading, json, socketserver, secrets, sys
from playwright.sync_api import sync_playwright

DOC = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
USER = {'id': 1, 'email': 't@t.top', 'display_name': 'T', 'is_admin': False}
sessions = {}
board = {'data': {'version': 2, 'view': 'today', 'habits': [
    {'id': 'h_med', 'name': '用药', 'icon': '💊', 'type': 'build', 'target': 1, 'unit': '次', 'color': '#2f6f5e', 'note': '', 'createdAt': '2026-10-23T00:00:00Z', 'pinned': True, 'med': True, 'archivedAt': ''},
    {'id': 'h_water', 'name': '喝水', 'icon': '💧', 'type': 'build', 'target': 8, 'unit': '杯', 'color': '#4c7f96', 'note': '', 'createdAt': '2026-10-23T00:00:00Z', 'pinned': True, 'archivedAt': ''},
    {'id': 'h_move', 'name': '运动', 'icon': '🏃', 'type': 'build', 'target': 1, 'unit': '次', 'color': '#b5733f', 'note': '', 'createdAt': '2026-10-23T00:00:00Z', 'pinned': True, 'archivedAt': ''},
    {'id': 'h_breathe', 'name': '478呼吸法', 'icon': '🌬️', 'type': 'build', 'target': 1, 'unit': '次', 'color': '#5b8f8a', 'note': '', 'createdAt': '2026-10-23T00:00:00Z', 'pinned': True, 'optional': True, 'archivedAt': ''}],
    'checks': {}, 'notes': {}, 'moods': {}, 'events': [], 'meds': [], 'doses': {},
    'bodyProfile': {'age': 30, 'height': 170}, 'weights': [], 'essays': [], 'tasks': [
    {'id': 't1', 'title': '收被单被子', 'note': '', 'tag': '生活', 'priority': '中', 'status': 'todo', 'due': '2026-10-24', 'createdAt': '2026-10-23T08:00:00Z'}]}, 'rev': 5}


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=DOC, **kw)

    def log_message(self, *a):
        pass

    def _j(self, o, s=200, eh=None):
        b = json.dumps(o, ensure_ascii=False).encode()
        self.send_response(s)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        for k, v in (eh or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def _sid(self):
        for p in (self.headers.get('Cookie', '') or '').split(';'):
            p = p.strip()
            if p.startswith('sid='):
                return p[4:]

    def do_GET(self):
        if self.path.startswith('/api.php'):
            a = self.path.split('action=')[-1].split('&')[0]
            if a == 'status':
                self._j({'ok': True, 'installed': True, 'registration_open': False})
            elif a == 'me':
                self._j({'ok': True, 'user': sessions.get(self._sid()), 'csrf': 'x', 'registration_open': False})
            elif a == 'load':
                self._j({'ok': True, 'data': board['data'], 'rev': board['rev'], 'updated_at': 0})
            else:
                self._j({'ok': False, 'error': '?'}, 404)
        else:
            super().do_GET()

    def do_POST(self):
        if self.path.startswith('/api.php'):
            a = self.path.split('action=')[-1].split('&')[0]
            n = int(self.headers.get('Content-Length', 0))
            body = json.loads(self.rfile.read(n) or b'{}')
            if a == 'login':
                sid = secrets.token_hex(8)
                sessions[sid] = USER
                self._j({'ok': True, 'user': USER, 'csrf': 'x'}, eh={'Set-Cookie': 'sid=' + sid + '; Path=/'})
            elif a == 'save':
                if int(body.get('base_rev', 0)) == board['rev']:
                    board['data'] = body['data']; board['rev'] += 1
                    self._j({'ok': True, 'rev': board['rev']})
                else:
                    self._j({'ok': False, 'code': 'conflict', 'remote': {'data': board['data'], 'rev': board['rev']}}, 409)
            elif a == 'force':
                board['data'] = body['data']; board['rev'] += 1
                self._j({'ok': True, 'rev': board['rev']})
            else:
                self._j({'ok': False, 'error': '?'}, 404)
        else:
            self.send_response(405)
            self.end_headers()


class TS(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


srv = TS(('127.0.0.1', 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

results = []


def check(cond, name):
    results.append((name, bool(cond)))
    print(('PASS  ' if cond else 'FAIL  ') + name)


def layout_state(pg):
    return pg.evaluate("""() => {
        const sb = document.querySelector('.sidebar');
        const top = document.querySelector('.shell-top');
        const app = document.querySelector('.app');
        const main = document.querySelector('#main') || document.querySelector('.main');
        const cs = e => e ? getComputedStyle(e) : null;
        const s = cs(sb), t = cs(top), a = cs(app), m = cs(main);
        return {
            attr: document.documentElement.getAttribute('data-layout'),
            collapsed: document.body.classList.contains('side-collapsed'),
            topPos: t ? t.position : null,
            topH: top ? Math.round(top.getBoundingClientRect().height) : null,
            sbPos: s ? s.position : null,
            sbW: sb ? Math.round(sb.getBoundingClientRect().width) : null,
            sbTransform: s ? s.transform : null,
            appPadLeft: a ? a.paddingLeft : null,
            mainMaxW: m ? m.maxWidth : null
        };
    }""")


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{port}/index.html', wait_until='networkidle')
    pg.wait_for_timeout(800)
    pg.click('[data-act="cloud-login"]'); pg.wait_for_timeout(500)
    pg.fill('input[name="email"]', 't@t.top'); pg.fill('input[name="password"]', '12345678')
    pg.click('form.modal-card button[type="submit"]'); pg.wait_for_timeout(3000)

    st = layout_state(pg)
    print('初始:', st)
    check(st['attr'] == 'top', '默认布局 = top（无本地偏好）')

    # ---------- 设置页排版卡 ----------
    pg.click('.nav-item[data-nav="settings"]'); pg.wait_for_timeout(1200)
    cards = pg.evaluate("() => [...document.querySelectorAll('.layout-card')].map(e => e.dataset.layout)")
    print('排版卡:', cards)
    check('flat' in cards and 'framed' in cards, '设置页有「平铺 / 留白」两张卡')
    check('top' in cards, '当前是 top 时追加旧版兼容卡')

    # ---------- 切平铺 ----------
    pg.click('.layout-card[data-layout="flat"]'); pg.wait_for_timeout(1500)
    st2 = layout_state(pg)
    print('切到 flat:', st2)
    check(st2['attr'] == 'flat', '切换后 data-layout = flat')
    check(st2['topPos'] == 'fixed' and st2['topH'] == 60, '顶栏 fixed 60px')
    check(st2['sbPos'] == 'fixed' and st2['sbW'] == 280, '侧栏 fixed 280px')
    check(st2['appPadLeft'] == '280px', '主区左内边距 280px')
    check(st2['mainMaxW'] == 'none', '平铺：内容不限宽（--shell-max = none）')

    # ---------- 折叠 / 展开 ----------
    pg.click('.shell-top [data-act="shell-side"]'); pg.wait_for_timeout(700)
    st3 = layout_state(pg)
    print('折叠后:', st3)
    check(st3['collapsed'], '点菜单键 → body.side-collapsed')
    check(st3['appPadLeft'] == '0px', '折叠后主区左内边距归零')
    check('matrix' in str(st3['sbTransform']), '折叠后侧栏滑出视口')
    pg.click('.shell-top [data-act="shell-side"]'); pg.wait_for_timeout(700)
    st4 = layout_state(pg)
    check((not st4['collapsed']) and st4['appPadLeft'] == '280px', '再点一次复原')

    # ---------- 切留白 ----------
    pg.click('.nav-item[data-nav="settings"]'); pg.wait_for_timeout(1000)
    pg.click('.layout-card[data-layout="framed"]'); pg.wait_for_timeout(1500)
    st5 = layout_state(pg)
    print('切到 framed:', st5)
    check(st5['attr'] == 'framed', '切换后 data-layout = framed')
    check(st5['mainMaxW'] == '1600px', '留白：内容定宽 1600（--shell-max）')

    # ---------- 持久化 ----------
    pg.click('.layout-card[data-layout="flat"]'); pg.wait_for_timeout(1200)
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(2500)
    st6 = layout_state(pg)
    print('刷新后:', st6)
    check(st6['attr'] == 'flat' and st6['sbPos'] == 'fixed', '刷新后保持平铺（持久化）')

    # ---------- 旧 wide 归一 ----------
    pg.evaluate("() => localStorage.setItem('lifeboard.layout','wide')")
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(2500)
    st7 = layout_state(pg)
    print('旧 wide:', st7)
    check(st7['attr'] == 'flat', '旧 wide 读取时归一为 flat')

    # 恢复默认 top，避免影响后续
    pg.evaluate("() => localStorage.setItem('lifeboard.layout','top')")
    print('\nJS 异常:', len(errs))
    for e in errs:
        print('  ', e)
    b.close()

srv.shutdown()
passed = sum(1 for _, ok in results if ok)
print(f'\n===== 布局 / 壳测试：{passed}/{len(results)} 通过 =====')
sys.exit(0 if passed == len(results) and not errs else 1)
