# -*- coding: utf-8 -*-
"""v307 彩纸礼花爆开（Confetti burst）逐项验证。

覆盖：完成才喷 / 撤销不喷 / 片数（桌面 36 · 手机 18）/ 彩纸层不挡点击 /
子任务勾选 / 开启「减少动态」时什么都不画 / 飞完整层拿掉 / 不影响任务状态本身。
"""
import http.server, threading, json, socketserver, secrets, sys
from playwright.sync_api import sync_playwright

DOC = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
USER = {'id': 1, 'email': 'test@example.com', 'display_name': '测试', 'is_admin': False}
sessions = {}
TODAY = '2026-12-05'
steps, errs = [], []


def rec(name, ok, detail=''):
    steps.append({'name': name, 'ok': bool(ok)})
    print(('PASS  ' if ok else 'FAIL  ') + name + (('  | ' + detail) if detail else ''))


def task(tid, title, subs=None):
    return {'id': tid, 'title': title, 'note': '', 'tag': '工作', 'priority': '中', 'status': 'todo',
            'due': TODAY, 'createdAt': '2026-10-01T08:00:00Z',
            'subtasks': subs or []}


board = {'data': {
    'version': 2,
    'habits': [{'id': 'h_med', 'name': '用药', 'icon': '💊', 'type': 'build', 'target': 1, 'unit': '次',
                'color': '#6f7f91', 'note': '', 'createdAt': '2026-09-01T08:00:00Z', 'pinned': True, 'med': True}],
    'checks': {}, 'notes': {}, 'moods': {}, 'events': {},
    'meds': [], 'doses': {},
    'bodyProfile': {'age': 30, 'height': 170}, 'weights': [], 'essays': [],
    'tasks': [task('t1', '写季度总结', [{'id': 's1', 'title': '子任务一', 'done': False},
                                         {'id': 's2', 'title': '子任务二', 'done': False}]),
              task('t2', '第二条任务'), task('t3', '第三条任务')],
    'countdowns': [], 'money': {'debts': [], 'log': []},
}, 'rev': 9}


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
                self._j({'ok': True, 'data': board['data'], 'rev': board['rev'], 'updated_at': 1792813000000})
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
            elif a in ('save', 'force'):
                board['data'] = body['data']
                board['rev'] += 1
                self._j({'ok': True, 'rev': board['rev'], 'updated_at': 1792813000000})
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

CF = """() => {
    const layers = document.querySelectorAll('.cf-layer');
    const pieces = document.querySelectorAll('.cf-piece');
    const layer = layers[0];
    return {
        layers: layers.length, pieces: pieces.length,
        pe: layer ? getComputedStyle(layer).pointerEvents : null,
        aria: layer ? layer.getAttribute('aria-hidden') : null,
        pos: layer ? getComputedStyle(layer).position : null,
        anims: pieces.length ? pieces[0].getAnimations().length : 0,
        pieceSize: pieces.length ? (getComputedStyle(pieces[0]).width + 'x' + getComputedStyle(pieces[0]).height) : null
    };
}"""


def login(pg):
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)
    pg.evaluate("() => { const n = document.querySelector('[data-nav=\"board\"]'); if (n) n.click(); }")
    pg.wait_for_timeout(900)


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)

    # ---------- 桌面 1440 ----------
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    ctx.add_init_script("try{ localStorage.setItem('lifeboard.layout','flat'); }catch(e){}")
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    login(pg)

    # ---------- v308：完成 / 撤销的过渡 ----------
    if True:
        # 完成：先播过渡，状态尚未切换
        pg.click('.task-check[data-id="t1"]')
        pg.wait_for_timeout(140)
        st1 = pg.evaluate("""() => {
            const c = document.querySelector('article.task[data-id="t1"]');
            if (!c) return null;
            const h = c.querySelector('h4');
            const r = h.getBoundingClientRect();
            const rng = document.createRange(); rng.selectNodeContents(h);
            return { completing: c.classList.contains('is-completing'),
                     checked: c.querySelector('.task-check').classList.contains('on'),
                     inDoneCol: !!c.closest('.colbox:nth-child(2)'),
                     h4W: Math.round(r.width), textW: Math.round(rng.getBoundingClientRect().width),
                     bgSize: getComputedStyle(h).backgroundSize,
                     opacity: Number(getComputedStyle(c).opacity) };
        }""")
        rec('点击后立刻进入 .is-completing', bool(st1) and st1['completing'], json.dumps(st1, ensure_ascii=False))
        rec('过渡期内状态尚未切换（圆圈未勾、仍在原列）', bool(st1) and not st1['checked'] and not st1['inDoneCol'])
        rec('删除线只覆盖文字宽度（h4 宽 = 文字宽）', bool(st1) and abs(st1['h4W'] - st1['textW']) <= 2,
            'h4=%d text=%d' % (st1['h4W'] if st1 else -1, st1['textW'] if st1 else -1))
        pg.wait_for_timeout(950)
        st2 = pg.evaluate("""() => {
            const c = document.querySelector('article.task[data-id="t1"]');
            return { exists: !!c, checked: c ? c.querySelector('.task-check').classList.contains('on') : null,
                     doneCls: c ? c.classList.contains('done') : null,
                     bgSize: c ? getComputedStyle(c.querySelector('h4')).backgroundSize : null };
        }""")
        rec('过渡播完才落库（圆圈已勾、卡片带 .done、删除线 100%）',
            st2['checked'] and st2['doneCls'] and st2['bgSize'].startswith('100%'), json.dumps(st2, ensure_ascii=False))
        # 撤销：反向过渡
        pg.click('.task-check[data-id="t1"]')
        pg.wait_for_timeout(140)
        st3 = pg.evaluate("""() => { const c = document.querySelector('article.task[data-id="t1"]');
            return c ? { uncompleting: c.classList.contains('is-uncompleting'), checked: c.querySelector('.task-check').classList.contains('on') } : null; }""")
        rec('撤销也播反向过渡（Q3-B）', bool(st3) and st3['uncompleting'] and st3['checked'],
            json.dumps(st3, ensure_ascii=False))
        pg.wait_for_timeout(700)
        st4 = pg.evaluate("""() => { const c = document.querySelector('article.task[data-id="t1"]');
            return c ? { checked: c.querySelector('.task-check').classList.contains('on'), doneCls: c.classList.contains('done') } : null; }""")
        rec('撤销播完恢复为未完成', bool(st4) and not st4['checked'] and not st4['doneCls'], json.dumps(st4, ensure_ascii=False))

    rec('初始没有彩纸层', pg.evaluate(CF)['layers'] == 0)
    pg.click('.task-check[data-id="t1"]')
    pg.wait_for_timeout(260)
    cf = pg.evaluate(CF)
    rec('勾选完成 → 喷出彩纸层', cf['layers'] == 1, json.dumps(cf, ensure_ascii=False))
    rec('桌面片数 36', cf['pieces'] == 36, 'pieces=%d' % cf['pieces'])
    rec('彩纸层不挡点击（pointer-events:none + aria-hidden）', cf['pe'] == 'none' and cf['aria'] == 'true',
        'pe=%s aria=%s' % (cf['pe'], cf['aria']))
    rec('彩纸层是 fixed（视口坐标）', cf['pos'] == 'fixed')
    rec('每片恰好一个 WAAPI 动画', cf['anims'] == 1, 'anims=%d' % cf['anims'])
    rec('片尺寸 8x12', cf['pieceSize'] == '8pxx12px', cf['pieceSize'])
    pg.wait_for_timeout(900)   # v308：过渡 700ms 后才落库，这里等播完再查
    rec('任务确实变成已完成（彩纸 + 过渡都不影响功能）',
        pg.evaluate("() => !!document.querySelector('.task-check.on[data-id=\"t1\"]')"))
    pg.wait_for_timeout(1900)
    cf2 = pg.evaluate(CF)
    rec('飞完整层拿掉', cf2['layers'] == 0 and cf2['pieces'] == 0, json.dumps(cf2, ensure_ascii=False))

    # 撤销 → 不喷
    pg.click('.task-check[data-id="t1"]')
    pg.wait_for_timeout(300)
    rec('撤销完成 → 不喷彩纸', pg.evaluate(CF)['layers'] == 0)

    # 子任务勾选
    # v248：点卡片先进详情视图，✎ 或详情底栏「编辑」才进编辑表单（子任务在表单里）
    pg.evaluate("() => { const el = document.querySelector('article.task[data-id=\"t1\"]'); if (el) el.click(); }")
    pg.wait_for_timeout(900)
    pg.click('.dw [data-act="task-edit"]')
    pg.wait_for_timeout(1000)
    subs = pg.evaluate("() => document.querySelectorAll('#task-form .tk-sub input[type=checkbox]').length")
    rec('抽屉里有子任务勾选框', subs >= 2, '子任务 %d 个' % subs)
    if subs:
        pg.click('#task-form .tk-sub input[type=checkbox] >> nth=0')
        pg.wait_for_timeout(260)
        cf3 = pg.evaluate(CF)
        rec('勾子任务 → 喷彩纸', cf3['layers'] == 1 and cf3['pieces'] == 36, json.dumps(cf3, ensure_ascii=False))
        pg.wait_for_timeout(900)   # v308：done 类等过渡播完才加
        rec('子任务行标记为 done', pg.evaluate("() => !!document.querySelector('#task-form .tk-sub.done')"))
        pg.wait_for_timeout(1900)
        pg.click('#task-form .tk-sub input[type=checkbox] >> nth=0')
        pg.wait_for_timeout(300)
        rec('取消勾选子任务 → 不喷', pg.evaluate(CF)['layers'] == 0)
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(400)
    ctx.close()

    # ---------- 减少动态 ----------
    ctx2 = br.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1,
                          reduced_motion='reduce')
    ctx2.add_init_script("try{ localStorage.setItem('lifeboard.layout','flat'); }catch(e){}")
    pg2 = ctx2.new_page()
    pg2.on('pageerror', lambda e: errs.append('rm: ' + str(e)[:160]))
    login(pg2)
    pg2.click('.task-check[data-id="t2"]')
    pg2.wait_for_timeout(300)
    cfr = pg2.evaluate(CF)
    rec('开启「减少动态」→ 什么都不画', cfr['layers'] == 0 and cfr['pieces'] == 0, json.dumps(cfr, ensure_ascii=False))
    rec('减少动态下不做过渡（无 .is-completing）',
        not pg2.evaluate("() => !!document.querySelector('.is-completing, .is-uncompleting')"))
    rec('减少动态下任务照样完成（最终状态直接可见）',
        pg2.evaluate("() => !!document.querySelector('.task-check.on[data-id=\"t2\"]')"))
    ctx2.close()

    # ---------- 手机 390：片数减半 ----------
    ctx3 = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    ctx3.add_init_script("try{ localStorage.setItem('lifeboard.layout','flat'); }catch(e){}")
    pg3 = ctx3.new_page()
    pg3.on('pageerror', lambda e: errs.append('m: ' + str(e)[:160]))
    login(pg3)
    pg3.click('.task-check[data-id="t3"]')
    pg3.wait_for_timeout(260)
    cfm = pg3.evaluate(CF)
    rec('手机 390 → 片数减半为 18', cfm['pieces'] == 18, 'pieces=%d' % cfm['pieces'])
    ctx3.close()
    br.close()

print('\nJS 报错: %d' % len(errs))
for e in errs[:6]:
    print('  ! ' + e)
ok = sum(1 for s in steps if s['ok'])
print('\n通过 %d / %d' % (ok, len(steps)))
sys.exit(0 if ok == len(steps) and not errs else 1)
