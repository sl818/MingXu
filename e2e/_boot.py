# -*- coding: utf-8 -*-
"""e2e 共享引导：mock server + 测试数据 + 断言/导航 helper。

设计原则：代码共享、状态不共享。
每个脚本 import 一次，拿到独立的 server / board / stats。

来源：原 `e2e/verify-batch4.py` 第 1–192 行的引导段（63 个脚本用 exec 复制它）。
迁移后脚本只需：

    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from _boot import *

行为与原引导段逐行等价；差异只有三处（均为消除缺陷，不改变语义）：
  1. DOC 由 __file__ 推导，不再硬编码绝对路径
  2. SAVES / LOAD_DELAY / CONFLICTS 收进 stats，由 boot() 每次新建
     （不再挂模块级 list；返回的 saves / load_delay / conflicts 与旧名同名）
  3. board 改由 make_board() 工厂现造，默认日期仍为 '2026-10-25'
"""
import http.server
import json
import os
import socketserver
import secrets
import sys
import threading
import time
from datetime import date, datetime

# ★ 必须导出：24 个脚本自身不 import playwright，靠原引导段的这一行拿到 sync_playwright
from playwright.sync_api import sync_playwright  # noqa: F401

DOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USER = {'id': 1, 'email': 'test@example.com', 'display_name': '测试', 'is_admin': False}
sessions = {}
TODAY = '2026-10-25'
# 与原引导段一致：脚本在 import 前已把 sys.argv 重置为 [argv0]，此处恒为 None；
# verify-batch4.py 自己保留命令行时才有效。
ONLY = sys.argv[1] if len(sys.argv) > 1 else None


# ---------------------------------------------------------------- 造数 helper
def habit(hid, name, target, unit, pinned=False, med=False, color='#2f6f5e', note=''):
    return {'id': hid, 'name': name, 'icon': '✅', 'type': 'build', 'target': target, 'unit': unit,
            'color': color, 'note': note, 'createdAt': '2026-09-01T08:00:00Z', 'pinned': pinned, 'med': med}


def med(mid, name, course, times, start='2026-10-01', end=''):
    return {'id': mid, 'name': name, 'purpose': '其他', 'form': '片', 'strength': '',
            'doseAmount': 1, 'doseUnit': '片', 'times': times, 'courseType': course,
            'startDate': start, 'endDate': end, 'reviewDate': '', 'status': 'active',
            'stock': '', 'note': ''}


def task(tid, title, tag, prio, status, due):
    return {'id': tid, 'title': title, 'note': '备注 ' + tid, 'tag': tag,
            'priority': prio, 'status': status, 'due': due, 'createdAt': '2026-10-01T08:00:00Z'}


def make_checks():
    """逐日打卡：读 3 页连续 5 天、夜跑连续 2 天、喝水 1 天、事项复盘 0 天 + 上月数据。"""
    checks = {
        '2026-10-21': {'h_read': 3, 'h_run': 1},
        '2026-10-22': {'h_read': 3},
        '2026-10-23': {'h_read': 3, 'h_run': 1},
        '2026-10-24': {'h_read': 3, 'h_run': 1, 'h_water': 9, 'h_plan': 1},
        '2026-10-25': {'h_read': 3, 'h_run': 1, 'h_water': 3},
    }
    for d in range(1, 31):                       # 上月数据（用于 3.4 的「与上月对比」）
        checks['2026-09-%02d' % d] = {'h_read': 3, 'h_run': 1} if d % 2 == 0 else {}
    return checks


def make_tasks(today='2026-10-25'):
    tasks = [
        task('o1', '逾期甲', '工作', '高', 'todo', '2026-10-22'),
        task('o2', '逾期乙', '生活', '中', 'todo', '2026-10-23'),
        task('t1', '今日甲', '健康', '中', 'todo', today),
        task('t2', '今日乙', '学习', '低', 'todo', today),
        task('d1', '已完成甲', '健康', '中', 'done', today),
    ]
    tasks[-1]['doneAt'] = today
    return tasks


def make_board(today='2026-10-25', checks=None, tasks=None):
    """默认日期必须保持 '2026-10-25'：9 个脚本在 import 之后才覆盖 TODAY。

    它们构造 board 时用的仍是这个默认值，改了会让断言飘。
    """
    checks = make_checks() if checks is None else checks
    tasks = make_tasks(today) if tasks is None else tasks
    return {'data': {
        'version': 2,
        'habits': [
            habit('h_med', '用药', 2, '次', pinned=True, med=True, color='#6f7f91'),
            habit('h_water', '喝水', 9, '杯', pinned=True, color='#4c7f96'),
            habit('h_read', '读书', 3, '页', color='#6b5b8e'),
            habit('h_run', '夜跑', 1, '次', color='#b5733f'),
            habit('h_plan', '事项复盘', 1, '次', color='#7a6a3f'),
        ],
        'checks': checks, 'notes': {}, 'moods': {'2026-10-25': 'happy'}, 'events': [],
        'meds': [
            med('m_long1', '阿莫西林', 'long', ['08:00', '20:00']),
            med('m_long2', '维生素D', 'long', ['12:00']),
            med('m_short1', '头孢克肟', 'short', ['09:00'], start='2026-10-20', end='2026-10-30'),
            med('m_short2', '布洛芬', 'short', ['08:00'], start='2026-10-24', end='2026-10-28'),
            med('m_prn1', '止痛片', 'prn', []),
            med('m_prn2', '感冒灵', 'prn', []),
        ],
        'doses': {today: {'m_long1': {'08:00': {'at': 1}}}},
        'bodyProfile': {'age': 30, 'height': 170},
        'weights': [
            {'id': 'w1', 'date': '2026-10-01', 'weight': 70.0, 'height': 170, 'age': 30, 'bmi': 24.2},
            {'id': 'w2', 'date': '2026-10-10', 'weight': 69.4, 'height': 170, 'age': 30, 'bmi': 24.0},
            {'id': 'w3', 'date': '2026-10-25', 'weight': 68.4, 'height': 170, 'age': 30, 'bmi': 23.7},
        ],
        'essays': [{'id': 'e1', 'date': today, 'title': '海边散步', 'text': '今天风很大',
                    'tags': ['生活'], 'createdAt': '2026-10-01T08:00:00Z', 'updatedAt': 1}],
        'tasks': tasks,
    }, 'rev': 9}


# ---------------------------------------------------------------- mock server
# ★ H / TS 必须是模块级名字：5 个脚本猴补丁 H.do_GET
#   （verify-ics-ui / audit-contrast-v33 / verify-push-lock / verify-push-ui /
#     verify-ics-export-matrix）。实测 server 起后改类方法仍生效，无需重构。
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
            elif a == 'push_status':
                self._j({'ok': True, 'enabled': False, 'webhook': '',
                         'sent_today': 0, 'last_sent': '', 'recent': []})
            elif a == 'push_preview':
                # 推送中心会拉今日计划；不实现会 404，被当成 console 报错
                self._j({'ok': True, 'date': '2026-10-25', 'items': []})
            elif a == 'task_log_list':
                self._j({'ok': True, 'logs': TASK_LOGS})
            elif a == 'ics_status':
                # 订阅地址默认没有；专门的 verify-ics-ui.py 会覆盖这个路由做交互测试
                self._j({'ok': True, 'url': None})
            elif a == 'load':
                if stats['load_delay'][0]:
                    time.sleep(stats['load_delay'][0] / 1000.0)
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
                if SAVE_MODE == 'locked' and a == 'save':
                    base = body.get('base_rev')
                    if base is not None and int(base) != board['rev']:
                        # 模拟另一台设备先写过：返回 409 + 云端现状，前端应合并后重试
                        stats['conflicts'][0] += 1
                        self._j({'ok': False, 'error': '数据已被更新', 'code': 'conflict',
                                 'remote': {'data': board['data'], 'rev': board['rev']}}, 409)
                        return
                board['data'] = body['data']
                board['rev'] += 1
                try:
                    stats['saves'][0] += 1
                except NameError:
                    pass
                self._j({'ok': True, 'rev': board['rev'], 'updated_at': 1792813000000})
            elif a == 'task_log_add':
                TASK_LOGS.append({'type': body.get('type', ''), 'from': body.get('from', ''),
                                  'to': body.get('to', ''), 'at': int(time.time() * 1000)})
                self._j({'ok': True})
            else:
                self._j({'ok': False, 'error': '?'}, 404)
        else:
            self.send_response(405)
            self.end_headers()


class TS(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def boot(today='2026-10-25', *, save_mode='plain', checks=None, tasks=None):
    """起 server + 造数据，全部状态现造。

    返回 (srv, port, board, stats)
      stats = {'saves': [0], 'load_delay': [0], 'conflicts': [0]}
    save_mode:
      'plain'  → save / force 都直接写（原行为）
      'locked' → save 校验 base_rev：与云端 rev 不一致时返回 409 + remote（云端现状），
                 前端应合并后重试；force 永不校验；base_rev 为 None 时不校验。
                 只统计 stats['conflicts']，落盘逻辑与 plain 相同。
    """
    global CHECKS, TASKS, TASK_LOGS, board, stats, srv, port, SAVE_MODE
    global saves, load_delay, conflicts

    stats = {'saves': [0], 'load_delay': [0], 'conflicts': [0]}
    saves, load_delay, conflicts = stats['saves'], stats['load_delay'], stats['conflicts']
    SAVE_MODE = save_mode
    CHECKS = make_checks() if checks is None else checks
    TASKS = make_tasks(today) if tasks is None else tasks
    TASK_LOGS = []
    board = make_board(today, CHECKS, TASKS)
    steps.clear()                                   # 同进程重复 boot 时不带脏值
    errs.clear()

    srv = TS(('127.0.0.1', 0), H)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port, board, stats


# ---------------------------------------------------------------- 结果收集
steps, errs = [], []
CHECKS = {}
TASKS = []
TASK_LOGS = []
board = {}
stats = {'saves': [0], 'load_delay': [0], 'conflicts': [0]}
saves, load_delay, conflicts = stats['saves'], stats['load_delay'], stats['conflicts']
SAVE_MODE = 'plain'


def rec(name, ok, detail=''):
    steps.append({'name': name, 'ok': bool(ok)})
    print(('PASS  ' if ok else 'FAIL  ') + name + (('  | ' + detail) if detail else ''))


def nav(pg, v):
    pg.evaluate("v => { const b=document.querySelector('[data-nav=\"'+v+'\"]'); if(b) b.click(); }", v)
    pg.wait_for_timeout(450)


def run(sec):
    if ONLY and ONLY != sec:
        return False
    print('\n===== %s =====' % sec)
    return True


# ---------------------------------------------------------------- 模块级自动 boot
# 让脚本除了 import 之外一行都不用改：看到的仍是同名模块级变量，行为不变。
srv, port, board, stats = boot()

# 故意不写 __all__：原 exec(head) 会把引导段**全部**名字灌进脚本命名空间，
# 包括 http/json/os/socketserver/secrets/sys/threading/time/datetime 与 sync_playwright。
# 显式列表极易漏（已实测漏掉 sync_playwright 崩 24 个、漏 datetime 崩 1 个），
# 保持「import * 即等价于原来的注入」最安全。
