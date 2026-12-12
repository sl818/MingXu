# -*- coding: utf-8 -*-
"""v304 站内通知中心逐项验证。

覆盖：静态三处同步 / 巡检写入 / 角标 Q1-C / 面板开合 / 点条目已读+跳转 /
全部已读（Q5-A）/ 已读进 state 同步云端 / 完成推断（Q10-A，含「只推断当天」与
「模块关闭不算完成」两条保护）/ 合并取较晚（Q6-B）/ 裁剪 30 天·200 条（Q4）/ 规范化。
纯函数走 window.__lbNotifyLog 钩子（norm / merge / prune / snapshot / sync）。
"""
import http.server, threading, json, socketserver, secrets, sys, re
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

DOC = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
USER = {'id': 1, 'email': 'test@example.com', 'display_name': '测试', 'is_admin': False}
sessions = {}
NOW = datetime.now()
TODAY = NOW.strftime('%Y-%m-%d')
OVERDUE = (NOW - timedelta(days=3)).strftime('%Y-%m-%d')
NEXTDAY = (NOW + timedelta(days=1)).strftime('%Y-%m-%d')
OLDDAY = (NOW - timedelta(days=40)).strftime('%Y-%m-%d')
ONLY = sys.argv[1] if len(sys.argv) > 1 else None


def habit(hid, name, target, unit, pinned=False, med=False, color='#2f6f5e'):
    return {'id': hid, 'name': name, 'icon': '✅', 'type': 'build', 'target': target, 'unit': unit,
            'color': color, 'note': '', 'createdAt': '2026-09-01T08:00:00Z', 'pinned': pinned, 'med': med}


def task(tid, title, due, status='todo'):
    return {'id': tid, 'title': title, 'note': '', 'tag': '工作', 'priority': '中',
            'status': status, 'due': due, 'createdAt': '2026-10-01T08:00:00Z'}


def base_data():
    return {
        'version': 2,
        'habits': [
            habit('h_med', '用药', 2, '次', pinned=True, med=True, color='#6f7f91'),
            habit('h_read', '读书', 3, '页', color='#6b5b8e'),
        ],
        'checks': {}, 'notes': {}, 'moods': {}, 'events': {},
        'meds': [{'id': 'm1', 'name': '阿莫西林', 'purpose': '其他', 'form': '片', 'strength': '',
                  'doseAmount': 1, 'doseUnit': '片', 'times': ['08:00', '20:00'], 'courseType': 'long',
                  'startDate': '2026-01-01', 'endDate': '', 'reviewDate': '', 'status': 'active',
                  'stock': '', 'note': ''}],
        'doses': {},
        'bodyProfile': {'age': 30, 'height': 170},
        'weights': [], 'essays': [],
        'tasks': [task('t_today', '今天到期的事', TODAY), task('t_over', '逾期的事', OVERDUE)],
        'countdowns': [{'id': 'c1', 'title': '纪念日', 'date': TODAY, 'on': True}],
        'money': {'debts': [], 'log': []},
    }


board = {'data': base_data(), 'rev': 9}
SAVES = [0]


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
                SAVES[0] += 1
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

steps, errs = [], []


def rec(name, ok, detail=''):
    steps.append({'name': name, 'ok': bool(ok)})
    print(('PASS  ' if ok else 'FAIL  ') + name + (('  | ' + detail) if detail else ''))


def run(sec):
    if ONLY and ONLY != sec:
        return False
    print('\n===== %s =====' % sec)
    return True


def login(pg):
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)


def reopen(pg):
    """同 context 的新页面已带登录态：直接等云端数据加载，不走登录表单"""
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(2600)


def snap(pg):
    return pg.evaluate('() => window.__lbNotifyLog.snapshot()')


def badge(pg):
    return pg.evaluate("""() => { const b = document.getElementById('shell-badge');
        return { text: b.textContent, hidden: b.hidden, muted: b.classList.contains('is-muted') }; }""")


def open_panel(pg):
    pg.click('[data-act="shell-remind"]')
    pg.wait_for_timeout(350)


# ---------------- 静态：顶层字段三处同步 ----------------
src = open(DOC + '/index.html', encoding='utf-8').read()
html = src          # 只含 index.html：下面 <script src> / <link> 的版本断言必须只看这一份
# v318 起 core.js 承载数据函数：静态断言改为联合取源，否则批 2/3/4 搬走函数后这里会逐批转红
try:
    src += '\n' + open(DOC + '/assets/core.js', encoding='utf-8').read()
except OSError:
    pass
# 阶段 3 批 11a（v330）：通知日志 / 中心 / 渠道 / 门禁搬入 assets/ui/notify.js。
# 同上一条，只改取源——「Hero 入口刷新挂三处」的调用点已随 notifyLogSync / MarkRead / ReadAll 一起搬走。
try:
    src += '\n' + open(DOC + '/assets/ui/notify.js', encoding='utf-8').read()
except OSError:
    pass
if run('static'):
    rec('normalizeState 里有 notifyLog', 'data.notifyLog = notifyLogNorm(data.notifyLog);' in src)
    rec('repairBackup 的 out 里有 notifyLog', 'notifyLog: notifyLogNorm(data.notifyLog),' in src)
    rec('mergeStates 里有 notifyLog 合并', 'out.notifyLog = notifyLogMerge(remote.notifyLog, local.notifyLog);' in src)
    m = re.search(r"APP_VERSION = 'v(\d+)'", src)
    ver = m.group(1) if m else ''
    # v321 起改成语义断言：原来断言「?v= 出现 7 次」，每加一个 <script src> 就要改一次数字，
    # 是脆断言。现在断言「每个 <script src> 的 URL 都带 ?v= + 当前版本」——数量不再写死。
    tags = re.findall(r'<script[^>]*\ssrc="([^"]+)"', html)
    nover = [u for u in tags if '?v=' not in u]
    wrong = [u for u in tags if '?v=' in u and u.split('?v=', 1)[1].split('&')[0] != ver]
    rec('每个 <script src> 都带 ?v=（共 %d 个）' % len(tags),
        bool(ver) and bool(tags) and not nover, '缺 ?v= 的：%s' % (json.dumps(nover, ensure_ascii=False) if nover else '无'))
    rec('<script src> 的 ?v= 全部等于 APP_VERSION',
        bool(ver) and not wrong, 'APP_VERSION=v%s · 不一致：%s' % (ver, json.dumps(wrong, ensure_ascii=False) if wrong else '无'))
    links = re.findall(r'<link[^>]*href="([^"]+\.css[^"]*)"', html)
    rec('两个 css 都带当前版本（共 %d 个）' % len(links),
        len(links) >= 2 and all('?v=' in u for u in links)
        and all(u.split('?v=', 1)[1].split('&')[0] == ver for u in links),
        json.dumps(links, ensure_ascii=False))
    rec('Hero 入口刷新函数已挂在三处状态变更点',
        src.count('heroNotifyEntryRefresh();') == 3, '调用 %d 次' % src.count('heroNotifyEntryRefresh();'))
    # v323：SW 版本串「双 v」缺陷的守护。该缺陷自 2ba9e8f(v128) 存活约 190 个版本，
    # 根因是 e2e 里没有任何脚本核对这两个串；方案 A 从结构上消除了双 v 来源，
    # 但「VER 与 APP_VERSION 同步」仍需人工，这条断言就是那个人的替代品。
    # 值全部正则取，不写死——否则每次发版都要改测试。
    try:
        swsrc = open(DOC + '/service-worker.js', encoding='utf-8').read()
    except OSError:
        swsrc = ''
    msw = re.search(r"const VER = '([^']+)'", swsrc)
    swver = msw.group(1) if msw else ''
    rec('SW 的 VER 与 APP_VERSION 同步（\'v\' + VER === APP_VERSION）',
        bool(swver) and ('v' + swver) == ('v' + ver),
        'SW VER=%s · APP_VERSION=v%s' % (swver or '<未找到>', ver or '<未找到>'))

with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    # 顶栏壳（铃铛 / 角标）只在 flat / framed 布局出现，默认布局不出壳
    ctx.add_init_script("try{ localStorage.setItem('lifeboard.layout','flat'); }catch(e){}")
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    pg.on('console', lambda m: errs.append(m.text[:140]) if m.type == 'error' else None)
    login(pg)

    # ---------------- 巡检写入 + 角标 Q1-C ----------------
    if run('sync'):
        s = snap(pg)
        kinds = sorted(set(x['kind'] for x in s['items']))
        rec('巡检把今天未完成事项写进流水', len(s['items']) >= 4, '条数 %d · kinds %s' % (len(s['items']), kinds))
        rec('流水覆盖用药 / 待办 / 习惯 / 倒数日四类',
            set(['med', 'task', 'habit', 'countdown']).issubset(set(kinds)), json.dumps(kinds, ensure_ascii=False))
        rec('每条 id 都带今天日期后缀',
            all(x['id'].endswith('|' + TODAY) for x in s['items']),
            json.dumps([x['id'] for x in s['items']][:4], ensure_ascii=False))
        rec('新写入条目全部未读', all(x['readAt'] == '' for x in s['items']))
        b = badge(pg)
        rec('角标 = 未读条数（Q1-C 有未读时）',
            b['text'] == str(len(s['items'])) and not b['hidden'] and not b['muted'], json.dumps(b, ensure_ascii=False))

    # ---------------- Hero 右上角入口（v305，窄屏专用） ----------------
    if run('hero'):
        d1440 = pg.evaluate("""() => { const s = document.querySelector('.hero-nc-slot');
            return s ? getComputedStyle(s).display : 'absent'; }""")
        rec('PC 桌面端不设入口（1440 下隐藏）', d1440 == 'none', 'display=%s' % d1440)

        pg.set_viewport_size({'width': 390, 'height': 844})
        pg.wait_for_timeout(700)
        geo = pg.evaluate("""() => {
            const btn = document.querySelector('.hero-nc-btn');
            if (!btn) return null;
            const card = document.querySelector('.hero').getBoundingClientRect();
            const date = document.querySelector('.hero-date').getBoundingClientRect();
            const s = btn.getBoundingClientRect();
            const ring = document.querySelector('.hero-ring').getBoundingClientRect();
            const r = x => Math.round(x);
            return { cardRight: r(card.right), dateTop: r(date.top), dateBottom: r(date.bottom),
                     btnLeft: r(s.left), btnRight: r(s.right), btnTop: r(s.top), btnBottom: r(s.bottom),
                     ringTop: r(ring.top),
                     chips: Array.from(document.querySelectorAll('.hero-chips > *')).map(e => e.textContent.trim()) };
        }""")
        rec('390 下 Hero 右上角入口可见', bool(geo), json.dumps(geo, ensure_ascii=False))
        if geo:
            rec('与日期行同一行（垂直区间相交）',
                geo['btnTop'] < geo['dateBottom'] and geo['btnBottom'] > geo['dateTop'],
                'date %d–%d / btn %d–%d' % (geo['dateTop'], geo['dateBottom'], geo['btnTop'], geo['btnBottom']))
            gap = geo['cardRight'] - geo['btnRight']
            rec('贴右侧边缘（距卡片右边 = 卡片内边距，约 16px）', 10 <= gap <= 22,
                'cardRight=%d btnRight=%d gap=%d' % (geo['cardRight'], geo['btnRight'], gap))
            rec('在环形进度上方（不压环形进度）', geo['btnBottom'] <= geo['ringTop'],
                'btnBottom=%d ringTop=%d' % (geo['btnBottom'], geo['ringTop']))
            rec('「待办 N 条」胶囊保留', any('待办' in c for c in geo['chips']),
                json.dumps(geo['chips'], ensure_ascii=False))

        unread_now = len([x for x in snap(pg)['items'] if not x['readAt']])
        badge_txt = pg.evaluate("() => { const b = document.querySelector('.hero-nc-badge'); return b ? b.textContent : ''; }")
        if unread_now == 0:
            rec('无未读时不显示角标', badge_txt == '', '角标=%r' % badge_txt)
        else:
            rec('入口角标 = 未读条数', badge_txt == (str(unread_now) if unread_now <= 99 else '99+'),
                '角标=%s 未读=%d' % (badge_txt, unread_now))

        pg.click('.hero-nc-btn')
        pg.wait_for_timeout(800)
        rec('点 Hero 入口弹出通知中心面板', pg.evaluate("() => !!document.querySelector('#modal-root .nc-card')"))
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        pg.set_viewport_size({'width': 1440, 'height': 900})
        pg.wait_for_timeout(600)

    # ---------------- 面板开合 ----------------
    if run('panel'):
        open_panel(pg)
        info = pg.evaluate("""() => ({
            card: !!document.querySelector('#modal-root .nc-card'),
            items: document.querySelectorAll('.nc-item').length,
            unread: document.querySelectorAll('.nc-item.is-unread').length,
            head: (document.querySelector('.nc-head') || {}).innerText || '',
            groups: Array.from(document.querySelectorAll('.nc-group')).map(e => e.textContent.trim()),
            readallDisabled: (document.querySelector('[data-act="notify-readall"]') || {}).disabled
        })""")
        rec('点铃铛弹出通知中心面板', info['card'], json.dumps(info['head'], ensure_ascii=False))
        rec('面板条目数 = 流水条数', info['items'] == len(snap(pg)['items']), '面板 %d' % info['items'])
        rec('面板未读条数 = 角标数字（Q1-C）',
            info['unread'] == int(badge(pg)['text']), '未读 %d / 角标 %s' % (info['unread'], badge(pg)['text']))
        rec('分组标题是「今天」', info['groups'] == ['今天'], json.dumps(info['groups'], ensure_ascii=False))
        rec('有未读时「全部已读」可点', info['readallDisabled'] is False)
        # 点遮罩关闭（避开 fixed 顶栏 / 底部 tabbar，点左侧中部）
        pg.mouse.click(8, 420)
        pg.wait_for_timeout(300)
        rec('点遮罩关闭面板', not pg.evaluate("() => !!document.querySelector('#modal-root .nc-card')"))
        # ESC 关闭
        open_panel(pg)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(300)
        rec('ESC 关闭面板', not pg.evaluate("() => !!document.querySelector('#modal-root .nc-card')"))

    # ---------------- 单条已读 + 跳转 ----------------
    if run('read'):
        open_panel(pg)
        first = pg.evaluate("""() => { const el = document.querySelector('.nc-item');
            return { id: el.dataset.id, view: el.dataset.view || '' }; }""")
        view_before = pg.evaluate('() => document.body.dataset.view')
        pg.click('.nc-item >> nth=0')
        pg.wait_for_timeout(500)
        s = snap(pg)
        hit = [x for x in s['items'] if x['id'] == first['id']]
        rec('点条目标记为已读', bool(hit) and hit[0]['readAt'] != '', json.dumps(hit[0] if hit else {}, ensure_ascii=False))
        rec('点条目后面板关闭', not pg.evaluate("() => !!document.querySelector('#modal-root .nc-card')"))
        view_after = pg.evaluate('() => document.body.dataset.view')
        rec('点条目跳到对应页面', view_after != view_before,
            '%s → %s（条目 view=%s）' % (view_before, view_after, hit[0]['view'] if hit else '?'))
        b = badge(pg)
        rec('角标随未读数减 1', b['text'] == str(len(s['items']) - 1), json.dumps(b, ensure_ascii=False))
        # 已读进 state 并同步云端
        pg.wait_for_timeout(1500)
        cloud = board['data'].get('notifyLog')
        rec('已读写进 state 并同步云端', bool(cloud) and any(
            x['id'] == first['id'] and x['readAt'] for x in cloud['items']),
            '云端流水条数 %s' % (len(cloud['items']) if cloud else '无'))

    # ---------------- 全部已读（Q5-A）----------------
    if run('readall'):
        open_panel(pg)
        pg.click('[data-act="notify-readall"]')
        pg.wait_for_timeout(500)
        s = snap(pg)
        rec('全部已读后未读为 0', all(x['readAt'] for x in s['items']))
        st = pg.evaluate("""() => ({ unread: document.querySelectorAll('.nc-item.is-unread').length,
            disabled: document.querySelector('[data-act="notify-readall"]').disabled,
            head: document.querySelector('.nc-head').innerText.replace(/\\s+/g, ' ').trim() })""")
        rec('面板里未读条目清零、按钮置灰', st['unread'] == 0 and st['disabled'] is True, json.dumps(st, ensure_ascii=False))
        b = badge(pg)
        rec('角标回落到「今天未完成数」并降级（Q1-C 无未读时）',
            b['muted'] and not b['hidden'] and b['text'] != '0', json.dumps(b, ensure_ascii=False))
        pg.wait_for_timeout(1500)
        cloud = board['data'].get('notifyLog') or {'items': []}
        rec('全部已读同步云端', all(x['readAt'] for x in cloud['items']), '云端 %d 条' % len(cloud['items']))
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(250)

    # ---------------- 完成推断（Q10-A）----------------
    if run('done'):
        saved = json.loads(json.dumps(board['data']))
        for t in board['data']['tasks']:
            if t['id'] == 't_over':
                t['status'] = 'done'
        board['rev'] += 1
        pg2 = ctx.new_page()
        pg2.on('pageerror', lambda e: errs.append('pg2: ' + str(e)[:140]))
        reopen(pg2)
        s2 = snap(pg2)
        over = [x for x in s2['items'] if x['key'] == 'task-t_over']
        rec('当天事项做完 → 补 doneAt', bool(over) and over[0]['doneAt'] != '',
            json.dumps(over[0] if over else {}, ensure_ascii=False))
        open_panel(pg2)
        done_ui = pg2.evaluate("""() => { const el = document.querySelector('.nc-item.is-done');
            return el ? { tag: (el.querySelector('.nc-tag') || {}).textContent || '' } : null; }""")
        rec('面板里已完成条目带「已完成」徽标（Q7-A 留档）',
            bool(done_ui) and done_ui['tag'] == '已完成', json.dumps(done_ui, ensure_ascii=False))
        pg2.close()

        # 保护①：模块关闭不算完成
        board['data'] = json.loads(json.dumps(saved))
        board['data']['modulePrefs'] = {'meds': {'on': False, 'at': 1}}
        board['rev'] += 1
        pg3 = ctx.new_page()
        pg3.on('pageerror', lambda e: errs.append('pg3: ' + str(e)[:140]))
        reopen(pg3)
        s3 = snap(pg3)
        meds = [x for x in s3['items'] if x['kind'] == 'med']
        rec('模块关闭不算完成（用药条目不补 doneAt）',
            bool(meds) and all(x['doneAt'] == '' for x in meds),
            json.dumps([{'id': x['id'], 'doneAt': x['doneAt']} for x in meds], ensure_ascii=False))
        pg3.close()
        board['data'] = json.loads(json.dumps(saved))
        board['rev'] += 1

    # ---------------- 跨天：只推断当天 ----------------
    if run('nextday'):
        pg4 = ctx.new_page()
        pg4.on('pageerror', lambda e: errs.append('pg4: ' + str(e)[:140]))
        reopen(pg4)
        pg4.clock.install(time=datetime(NOW.year, NOW.month, NOW.day, 10, 0, 0) + timedelta(days=1))
        pg4.wait_for_timeout(200)
        pg4.evaluate('() => window.__lbNotifyLog.sync()')
        s4 = snap(pg4)
        next_items = [x for x in s4['items'] if x['id'].endswith('|' + NEXTDAY)]
        rec('跨天后新一天事项另起条目（旧条目保留）', len(next_items) >= 1,
            '次日 %d 条 / 总 %d 条' % (len(next_items), len(s4['items'])))
        cd = [x for x in s4['items'] if x['kind'] == 'countdown' and x['id'].endswith('|' + TODAY)]
        rec('跨天消失的倒数日**不**补 doneAt（只推断当天）',
            bool(cd) and cd[0]['doneAt'] == '', json.dumps(cd[0] if cd else {}, ensure_ascii=False))
        pg4.close()

    # ---------------- 合并取较晚（Q6-B）----------------
    if run('merge'):
        r = pg.evaluate("""() => window.__lbNotifyLog.merge(
            { items: [{ id: 'k1|2026-10-25', key: 'k1', at: '2026-10-25T08:00', readAt: '2026-10-25T10:00', doneAt: '' }],
              updatedAt: '2026-10-25T10:00' },
            { items: [{ id: 'k1|2026-10-25', key: 'k1', at: '2026-10-25T08:00', readAt: '2026-10-25T10:05', doneAt: '' },
                      { id: 'k2|2026-10-25', key: 'k2', at: '2026-10-25T09:00', readAt: '', doneAt: '' }],
              updatedAt: '2026-10-25T10:05' })""")
        k1 = [x for x in r['items'] if x['id'] == 'k1|2026-10-25']
        rec('两侧都有 readAt → 取较晚（Q6-B）',
            bool(k1) and k1[0]['readAt'] == '2026-10-25T10:05', json.dumps(k1[0] if k1 else {}, ensure_ascii=False))
        rec('条目按 id 并集', len(r['items']) == 2, '合并后 %d 条' % len(r['items']))
        r2 = pg.evaluate("""() => window.__lbNotifyLog.merge(
            { items: [{ id: 'k3|2026-10-25', key: 'k3', at: '2026-10-25T08:00', readAt: '2026-10-25T10:00', doneAt: '' }] },
            { items: [{ id: 'k3|2026-10-25', key: 'k3', at: '2026-10-25T08:00', readAt: '', doneAt: '' }] })""")
        k3 = r2['items'][0]
        rec('一侧为空 → 取非空（已读不被抹掉）', k3['readAt'] == '2026-10-25T10:00', json.dumps(k3, ensure_ascii=False))
        rec('updatedAt 取较晚', r['updatedAt'] == '2026-10-25T10:05', r['updatedAt'])

    # ---------------- 裁剪（Q4）----------------
    if run('prune'):
        many = [{'id': 'x%d|%s' % (i, TODAY), 'key': 'x%d' % i, 'at': '%sT08:%02d' % (TODAY, i % 60),
                 'readAt': '', 'doneAt': ''} for i in range(250)]
        many.append({'id': 'old|%s' % OLDDAY, 'key': 'old', 'at': OLDDAY + 'T08:00', 'readAt': '', 'doneAt': ''})
        kept = pg.evaluate('items => window.__lbNotifyLog.prune(items)', many)
        rec('超 200 条裁到 200', len(kept) == 200, '输入 251 → 保留 %d' % len(kept))
        rec('40 天前的条目被裁掉', not any(x['id'].startswith('old|') for x in kept))
        fresh = pg.evaluate('items => window.__lbNotifyLog.prune(items)', [
            {'id': 'a|' + TODAY, 'at': TODAY + 'T08:00'}, {'id': 'b|' + OLDDAY, 'at': OLDDAY + 'T08:00'}])
        rec('30 天内条目保留、30 天外丢弃', len(fresh) == 1 and fresh[0]['id'].startswith('a|'),
            json.dumps([x['id'] for x in fresh], ensure_ascii=False))

    # ---------------- 规范化 ----------------
    if run('norm'):
        n = pg.evaluate("""() => window.__lbNotifyLog.norm({ items: [
            { id: 'a|2026-10-25', key: 'a', title: 'x'.repeat(500), at: '2026-10-25T08:00' },
            { id: 'a|2026-10-25', key: 'a', title: '重复', at: '2026-10-25T09:00' },
            null, { key: '无 id' }, 'not-an-object'
        ] })""")
        rec('重复 id 去重', len(n['items']) == 1, '规范化后 %d 条' % len(n['items']))
        rec('超长标题截断到 120', len(n['items'][0]['title']) == 120, '长度 %d' % len(n['items'][0]['title']))
        rec('缺字段补成字符串', n['items'][0]['readAt'] == '' and n['items'][0]['doneAt'] == '')
        rec('非对象 / 无 id 丢弃', all(isinstance(x, dict) and x['id'] for x in n['items']))

    br.close()

print('\nJS/console 报错: %d' % len(errs))
for e in errs[:8]:
    print('  ! ' + e)
ok = sum(1 for s in steps if s['ok'])
print('\n通过 %d / %d' % (ok, len(steps)))
sys.exit(0 if ok == len(steps) and not errs else 1)
