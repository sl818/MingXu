#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""明序 · e2e 总闸（一条命令跑完回归，一次给结论）

背景：e2e/ 下 180 个脚本，跑法散在文档与记忆里——要记住哪几个是「必跑」、
哪个要 PHP、哪个要 playwright、哪些不能串着跑（串成一条会超时被 SIGTERM）。
漏跑一个就是漏检，而漏跑是静默的。这个脚本把「跑哪些、什么顺序、结果如何」
收成一条命令。

用法：
    python tools/run_e2e.py --quick            # 日常收尾：语法 + 文档 + 后端单测 + 集成
    python tools/run_e2e.py --module habit     # 只跑某模块（+ 语法 + 文档锚点）
    python tools/run_e2e.py --module habit --with-regression   # 再加主回归三件
    python tools/run_e2e.py --full             # 全量（不含视觉 audit），约 60 分钟
    python tools/run_e2e.py --full --with-audit   # 全量 + 视觉 audit，约 75 分钟
    python tools/run_e2e.py --list             # 不跑，只列清单
    python tools/run_e2e.py --plan             # 不跑，只显示将要执行的命令
    python tools/run_e2e.py --quick --live     # 边跑边透传子进程输出（调试挂死用）

诊断：
    每个脚本的输出都会落盘到 e2e-logs/<运行时间戳>/<脚本名>.log（保留最近 5 次运行）。
    红行下方会打印「最后失败断言」与日志路径，不必重跑、不必人肉翻 traceback。
    另有兜底：脚本 exit 0 但输出里有失败项 → 判红（e2e 里 40 个脚本只 print
    失败项、不设退出码，曾让「13/15 通过」也算绿）。

环境：
    PHP 不写死路径。按 --php-bin > 环境变量 PHP_BIN > PATH 里的 php
    > 临时目录 php82/php83/php81 > C:/php/php.exe 依次探测。
    找不到 PHP 时：后端相关脚本整组记「跳过」（黄色），不冒充通过。

退出码：
    0 = 无红（可能有黄）    1 = 有红    2 = 参数错误

铁律（与 CHANGE-MAP 附录一致）：
    · 每个子进程独立超时（默认 300s），超时记红并继续跑下一个，从不重试。
    · exit 0 但输出里有失败项 → 判红（脚本漏设退出码的兜底，别删这条）。
    · 只跑 verify-/test-/regression- 前缀与 check-doc-anchors；
      audit-（视觉审计）需显式 --with-audit；
      live-*（连线上站）、shot-*（截图）、inv/estigate/recon（侦察）永不自动跑。
"""
import argparse
import concurrent.futures
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E2E = os.path.join(ROOT, 'e2e')
PY = sys.executable or 'python'
NODE = shutil.which('node') or 'node'

# ---------------------------------------------------------------- 脚本分组
# 数据源：docs/CHANGE-MAP.md 附「回归脚本分层」表。改分组要同步那张表。

def py(name):
    return ('py', name)


def php(name):
    return ('php', name)


def mjs(name):
    return ('node', name)


GROUPS = [
    ('语法', [mjs('_check_script.mjs')]),
    ('文档', [py('check-doc-anchors.py')]),
    ('后端单测', [
        php('e2e/test-ics.php'),
        php('e2e/test-schedule.php'),
        php('e2e/test-push.php'),
        php('e2e/test-push-tick.php'),
        php('e2e/test-habit-notify.php'),
        php('e2e/test-notify-channel.php'),
        php('e2e/test-notify-prefs.php'),
        php('e2e/test-notify-send.php'),
        php('e2e/test-notify-secret.php'),
        php('e2e/test-notify-newch.php'),
        php('e2e/test-notify-tick-newch.php'),
        php('e2e/test-notify-gates.php'),
        php('e2e/test-mailer.php'),
        php('e2e/test-site-mail.php'),
        php('e2e/test-backup.php'),
        php('e2e/test-email-code.php'),
        php('e2e/test-migrate.php'),
    ]),
    ('集成', [
        py('verify-ics-subscribe.py'),
        py('verify-api-http.py'),
    ]),
    ('主回归', [
        py('regression-v3.py'),
        py('verify-v15.py'),
        py('verify-mobile-nav.py'),
    ]),
    ('批次', [
        py('verify-batch2.py'),
        py('verify-batch3.py'),
        py('verify-batch4.py'),
    ]),
    ('通知专项', [
        py('verify-notify-route.py'),
        py('verify-countdown-notify.py'),
        py('verify-ics-export-matrix.py'),
        py('verify-modal-mobile-2a.py'),
        py('verify-modal-backdrop.py'),
        py('verify-notify-toast.py'),
        py('verify-notify-center.py'),
        py('verify-import-keep.py'),
        py('verify-notify-drawer.py'),
        py('verify-notify-entries.py'),
        py('verify-notify-matrix-creds.py'),
        py('verify-notify-gates.py'),
        py('verify-task-overdue-v2.py'),
        py('verify-task-recurring-c4.py'),
    ]),
    ('视觉', [
        py('audit-contrast-v33.py'),
        py('audit-stock-contrast.py'),
        py('audit-cmd-contrast.py'),
    ]),
]

GROUP_OF = {name: {'scripts': scripts} for name, scripts in GROUPS}

# --quick：日常收尾用。只跑不依赖浏览器重度渲染、几十秒内出结论的那几组。
QUICK_GROUPS = ['语法', '文档', '后端单测', '集成']

# --full：在上面基础上，把 e2e/ 里所有 verify-/test-/regression- 脚本都纳入，
# 已经出现在分组里的不重复跑。
# audit-（视觉/对比度审计）默认不进 --full：2026-12-08 基线实测 15 个 audit 脚本
# 合计 928.7s = 15.5 分钟，占全量 75.4 分钟的 20.5%，而它们只做对比度/样式取样、
# 不验证功能。要跑它们用 --with-audit。
FULL_PREFIXES = ('verify-', 'test-', 'regression-')
FULL_ALLOW = ('check-doc-anchors.py',)

# ---------------------------------------------------------------- 模块映射
# 数据源：CHANGE-MAP 各节的「测试：」行。保守取「改这个模块最该跑的几个」，
# 全覆盖留给 --full。模块名用小写英文，与 CHANGE-MAP 章节一一对应。

MODULES = {
    'habit': ['verify-habit-btn.py', 'verify-habit-daytip.py', 'verify-habit-deadline.py',
              'verify-habit-feedback.py', 'verify-habit-month.py', 'verify-habit-sched.py',
              'verify-habit-notify.py'],
    'quit': ['verify-quit-page.py', 'verify-quit-pack.py', 'verify-quit-sum.py',
             'verify-quit-cal-daytip.py', 'verify-quit-checkin.py', 'verify-quit-backfill.py',
             'verify-quit-multi.py'],
    'task': ['verify-task-drawer.py', 'verify-task-subtasks.py', 'verify-task-board-v2.py',
             'verify-task-comments.py', 'verify-archive.py'],
    'money': ['verify-money-v88.py', 'verify-money-v89.py', 'verify-money-v90.py',
              'verify-money-v91.py', 'verify-money-v92.py', 'verify-money-v94.py',
              'verify-money-v95.py', 'verify-debt-card.py'],
    'weight': ['verify-weight-chart.py', 'verify-weight-fat.py'],
    'essay': ['verify-essay-md-v185.py'],
    'med': ['verify-med-page.py', 'verify-med-form.py', 'verify-med-card.py',
            'verify-med-collapse.py', 'verify-med-carousel.py', 'verify-med-stats.py'],
    'move': ['verify-move.py', 'verify-move-compat-v176.py', 'verify-move-chan-v177.py',
             'verify-move-freq-notify-v178.py', 'verify-move-modes-v179.py',
             'verify-move-flow-v181.py', 'verify-move-lock-v183.py',
             'verify-move-rules-v184.py', 'verify-move-full-v185.py',
             'verify-move-fixes-v197.py'],
    'calendar': ['verify-calendar.py', 'verify-calendar-v47.py', 'verify-ics-ui.py',
                 'verify-ics-v33.py', 'verify-countdown.py', 'verify-countdown-calendar.py',
                 'verify-remind-v33.py'],
    'stats': ['verify-stats-v80.py', 'verify-stats-controls.py', 'verify-algo-modal.py',
              'verify-trend-v41.py', 'verify-summary-v42.py'],
    'nav': ['verify-nav-order.py', 'verify-three-layouts.py', 'test-layout.py'],
    'notify': ['verify-notify-route.py', 'verify-notify-toast.py', 'verify-notify-center.py',
               'verify-notify-drawer.py', 'verify-notify-entries.py', 'verify-notify-matrix-creds.py',
               'verify-notify-gates.py', 'verify-task-overdue-v2.py', 'verify-task-recurring-c4.py',
               'verify-modal-mobile-2a.py', 'verify-modal-backdrop.py', 'verify-push-ui.py',
               'verify-push-lock.py'],
    'admin': ['verify-admin-user.py', 'verify-profile.py', 'verify-register-code.py'],
    'data': ['verify-import-keep.py', 'verify-api-http.py'],
}

# 改任何模块都该顺带跑的安全网（显式 --with-regression 才加，避免每次等太久）
REGRESSION = ['regression-v3.py', 'verify-v15.py', 'verify-mobile-nav.py']

# ---------------------------------------------------------------- 命令拼装

def find_php(explicit=None):
    cands = []
    if explicit:
        cands.append(explicit)
    env = os.environ.get('PHP_BIN')
    if env:
        cands.append(env)
    cands.append(shutil.which('php'))
    tmp = tempfile.gettempdir()
    for v in ('php82', 'php83', 'php81', 'php8'):
        cands.append(os.path.join(tmp, v, 'php.exe'))
    cands += ['C:/php/php.exe', 'C:/php82/php.exe']
    for c in cands:
        if c and os.path.isfile(c):
            return c
    return None


def _node_target(name):
    """node 脚本的绝对路径。

    `.mjs` 一般放在 `e2e/` 下（test-merge.mjs），但 `_check_script.mjs` 在仓库根。
    两种都要能解析：带 `e2e/` 前缀 / 根目录存在 / e2e 目录存在，依次尝试。
    """
    if os.path.isabs(name):
        return name
    cands = []
    if name.replace('\\', '/').startswith('e2e/'):
        cands.append(os.path.join(ROOT, name))
    else:
        cands.append(os.path.join(ROOT, name))
        cands.append(os.path.join(E2E, name))
    for c in cands:
        if os.path.isfile(c):
            return c
    return cands[0]        # 都不在就给第一个，让上层报「脚本不存在」


def build_cmd(spec, php_bin):
    kind, name = spec
    if kind == 'node':
        return [NODE, _node_target(name)]
    if kind == 'php':
        return [php_bin, os.path.join(ROOT, name)]
    # -u：子进程输出不缓冲。否则输出被 PIPE 接管后会攒到进程退出才吐，
    # 超时/挂死时拿不到任何现场（这正是「失败不可诊断」的一半根因）。
    return [PY, '-u', os.path.join(ROOT, 'e2e', name)]


def script_path(spec):
    kind, name = spec
    if kind == 'node':
        return _node_target(name)
    if kind == 'php':
        return os.path.join(ROOT, name)
    return os.path.join(E2E, name)


# 需要 PHP 的 Python 脚本（内部自己探测 tempfile/php82，探测不到就跳过或崩）。
# 总闸在 PHP 缺失时直接把这几个标黄，避免「崩溃记红」或「静默 exit 0 记绿」两种假信号。
PHP_DEPENDENT_PY = {'verify-api-http.py', 'verify-ics-subscribe.py', 'verify-habit-notify.py'}

# 纯侦察脚本：只打印数据、不做断言，本来就不该当回归信号（--full 也不收）。
RECON_ONLY = {
    'verify-mobile-hero.py', 'mobile-recon.py', 'nav-recon.py', 'modal-recon.py', 'recon.py',
    'investigate.py', 'investigate2.py', 'investigate3.py', 'login-recon.py', 'login-dump.py',
    'probe-topnav.py', 'probe-weight-svg.py', 'snap-styles.py', 'capture_styles.py',
    'analyze_themes.py', 'css_dedupe.py', 'diff-theme-detail.py', 'regression-rebuild.py',
    'patch-quit.py', 'patch2.py', 'patch3.py', 'strip_inline_skins.py', 'strip_themes.py',
    'scan-mobile.py', 'full-e2e.py', 'mobile-e2e.py',
    # 2026-12-08：文件名不是 live- 前缀，但真的连线上站（https://todo.csl88.top）
    # 并用测试账号登录——按铁律「连线上站永不自动跑」，收进这里。
    'verify-online-habits2.py',
}

# 静默跳过的标志：脚本里出现「跳过/未找到 + 依赖」但 exit 0，总闸据此把绿改黄。
# 2026-12-14（阶段 4 批 D-b）：补 pdo_sqlite 那条。e2e/test-email-code.php:34 在
# 缺扩展时输出「跳过：当前 PHP 没开 pdo_sqlite」并 exit 0，之前的元组里没有它，
# 于是会被记成「假绿」——比假红更危险（闸门看起来干净，其实没测）。
SKIP_HINTS = ('跳过：找不到', '跳过:找不到', '未找到 php', '未找到 PHP',
              '跳过（找不到', 'PHP 缺失', 'php 不可用',
              '跳过：当前 PHP 没开 pdo_sqlite')

PASS_RE = re.compile(r'PASS\s+(\d+)\s*/\s*(\d+)')
COUNT_RE = re.compile(r'(?:^|\s)(\d+)\s*/\s*(\d+)\s*(?:通过|passed|项)')


def parse_count(text):
    m = PASS_RE.search(text) or COUNT_RE.search(text)
    if m:
        return '%s/%s' % (m.group(1), m.group(2))
    return '—'


# ---------------------------------------------------------------- 诊断辅助
# 本文件是「失败可诊断输出」的核心：把子进程输出边跑边收（不再等进程退出），
# 并从输出里抽出最后一条断言行，让红行自解释。

# 各脚本的断言输出格式并不统一（历史原因），实测覆盖这 8 种：
#   '  ✗ name  << detail' / '  ✓ name' / 'PASS  name' / 'FAIL  name  | detail'
#   '  [FAIL] name  << detail' / '  [OK] name' / '  FAIL: name | detail' / '[PASS] name'
# 长标记必须排在短标记前，否则 '[FAIL]' 会被 'FAIL' 抢先匹配掉。
_ASSERT_MARKS = (('[FAIL]', 'fail'), ('[OK]', 'pass'),
                 ('✗', 'fail'), ('✘', 'fail'), ('✕', 'fail'),
                 ('✓', 'pass'), ('✔', 'pass'),
                 ('FAIL', 'fail'), ('PASS', 'pass'))
# 汇总行「PASS 12 / 14」不是断言，别当成「最后一条断言」。
_SUMMARY_RE = re.compile(r'^\d+\s*/\s*\d+')

# 运行期上下文（main 里赋值，只读，多线程共享安全）
_LOG_DIR = None      # 本次运行的日志目录；None = 不落盘
_LIVE = None         # None = 不回声；'*' = 全部；其他 = 脚本名子串过滤


def _assert_lines(text):
    """从输出里抽出断言行，返回 [(kind, name)]，kind 为 'pass' / 'fail'。"""
    found = []
    for raw in (text or '').splitlines():
        line = raw.strip()
        if not line:
            continue
        for mark, kind in _ASSERT_MARKS:
            if line.startswith(mark):
                nxt = line[len(mark):len(mark) + 1]
                if nxt and (nxt.isalnum() or nxt == '_'):
                    continue        # 'FAILED' / 'PASSED' 之类不是本项目的断言格式
                rest = line[len(mark):].lstrip(' :：-—\t')
                if rest and not _SUMMARY_RE.match(rest):
                    found.append((kind, rest))
                break
    return found


def _diagnose(text):
    """返回 (最后一条断言, 最后一条失败断言)，没有则对应位置为 None。"""
    asserts = _assert_lines(text)
    if not asserts:
        return None, None
    last = asserts[-1]
    last_fail = next((a for a in reversed(asserts) if a[0] == 'fail'), None)
    return last, last_fail


def _internal_failures(text):
    """脚本 exit 0 但输出里明确有失败项时，返回失败数；判不出返回 0。

    背景：e2e/ 下 40 个脚本只 print 失败项、不设退出码，于是「13/15 通过」
    也是 exit 0，总闸按退出码判绿 → **内部失败被当成通过**（2026-12-08 实测
    `verify-med-card` 13/15 却全绿）。这里只做兜底，正确做法仍是脚本自己
    `sys.exit(1)`；两处并存，缺一层都会漏。
    """
    fails = sum(1 for kind, _ in _assert_lines(text) if kind == 'fail')
    # 汇总行优先（它数得更准）：'21 通过 / 4 失败' / '通过 13 项，失败 2 项' / '失败 3 项'
    m = re.search(r'(\d+)\s*通过\s*/\s*(\d+)\s*失败', text)
    if m and int(m.group(2)) > 0:
        return int(m.group(2))
    for pat in (r'(\d+)\s*项\s*失败', r'失败\s*(\d+)\s*项'):
        for m in re.finditer(pat, text):
            if int(m.group(1)) > 0:
                return int(m.group(1))
    # '13/15 通过' / 'PASS 13 / 15'
    for m in re.finditer(r'(\d+)\s*/\s*(\d+)\s*(?:通过|passed)?', text):
        a, b = int(m.group(1)), int(m.group(2))
        if a < b and (m.group(0).strip().endswith(('通过', 'passed'))
                      or text[max(0, m.start() - 5):m.start()].strip().endswith('PASS')):
            return b - a
    return fails


def _log_path(label):
    if not _LOG_DIR:
        return None
    return os.path.join(_LOG_DIR, label + '.log')


def _rel(path):
    """相对仓库根的路径，统一正斜杠（Windows 反斜杠贴进聊天窗口很难读）。"""
    return os.path.relpath(path, ROOT).replace('\\', '/')


def _child_env():
    env = dict(os.environ)
    env['PYTHONUNBUFFERED'] = '1'          # 双保险：-u 之外再压一层
    env['PYTHONIOENCODING'] = 'utf-8'      # 避免 Windows 下 cp936 解码炸掉
    return env


def _kill_tree(proc):
    """超时后连子进程一起杀。Chrome 是孙进程，只杀父进程会留下僵尸继续占内存。"""
    try:
        if os.name == 'nt':
            subprocess.run(['taskkill', '/F', '/T', '/PID', str(proc.pid)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                           timeout=15)
        else:
            proc.kill()
    except Exception:                                       # noqa: BLE001
        try:
            proc.kill()
        except Exception:                                   # noqa: BLE001
            pass


def _echo_live(label):
    if _LIVE is None:
        return False
    return _LIVE == '*' or _LIVE.lower() in label.lower()


def _print_red_detail(r, flush=False):
    """红行的诊断块：最后失败断言 → 最后一条断言 → 日志路径 → 尾巴。"""
    out = r.get('out') or ''
    last, last_fail = _diagnose(out)
    pad = '      '
    if last_fail:
        print(pad + '↳ 最后失败断言：' + last_fail[1][:160], flush=flush)
    if last and last != last_fail:
        print(pad + '↳ 最后一条断言（%s）：%s'
              % ('通过' if last[0] == 'pass' else '失败', last[1][:160]), flush=flush)
    if not last:
        print(pad + '↳ 输出里没有断言行（多半崩在启动/连接阶段，看尾巴）', flush=flush)
    if r.get('log'):
        print(pad + '↳ 完整输出：' + _rel(r['log']), flush=flush)
    tail = [ln for ln in out.strip().splitlines() if ln.strip()][-12:]
    for ln in tail:
        print(pad + '| ' + ln[:160], flush=flush)


# ---------------------------------------------------------------- 执行

def _is_node_syntax_flake(r):
    """「纯 node 脚本报 SyntaxError + 中文标点」—— 曾经被误判成并行偶发。

    **真相（2026-12-09 查明）**：`--full` 扫目录补齐时把 `.mjs` 也当成 `.py`，
    用 `python -u xxx.mjs` 去跑 JavaScript 文件 → 必然报
        SyntaxError: invalid character '，' (U+FF0C)
    这是**确定性 bug，不是偶发**（Python 3.12 的报错格式恰好和 node 很像，
    所以「单跑用 node 是绿的、全量里是红的」被误读成并行争抢）。
    已修：扫目录时按扩展名分流（`.mjs` → `mjs()`）。

    这个判定保留作为**兜底**：万一将来又有 .mjs 走错解释器，至少能重试一次
    再报红，不会静默。判定不变，只是注释改了。
    """
    label = r.get('label', '')
    if not label.endswith(('.mjs', '.js')):
        return False
    if r.get('state') != 'red':
        return False
    out = r.get('out') or ''
    if 'SyntaxError' not in out:
        return False
    # 只认「报的是中文标点」这一种形态；真正写错 JS 语法不会长这样
    zh_punct = '，。；：！？、“”‘’（）《》【】…—'
    has_zh = any(ch in out for ch in zh_punct)
    return has_zh or 'invalid character' in out.lower()


def _is_unsafe_port_flake(r):
    """随机端口撞上 Chrome 的「不安全端口」黑名单。

    `port=0` 让系统分配端口，多数时候是 9xxx；但并行时低号段被占满后会回落到低位，
    一旦落到 Chrome 黑名单里的端口（6665–6669 IRC 等），`page.goto` 直接得到
        net::ERR_UNSAFE_PORT at http://127.0.0.1:6666/index.html
    脚本本身没写这个端口 —— 它用的是 `srv.server_address[1]`。
    重跑一次就换端口，属于纯环境假红。

    实测：`verify-med-form.py` 前三次全量绿（28.2s / 30.7s / 51.9s），
    第四次 14.5s 报 ERR_UNSAFE_PORT，端口 6666。
    """
    if r.get('state') != 'red':
        return False
    out = r.get('out') or ''
    return 'ERR_UNSAFE_PORT' in out


def _is_playwright_wait_flake(r):
    """「Playwright 等元素等到超时」这类并行假红。

    实测（2026-12-09 全量 2 路）：`verify-v15` / `regression-v3` / `verify-mobile-nav` /
    `verify-batch2` / `verify-batch3` / `verify-batch4` 六条在并行下同时红，报的都是
        playwright._impl._errors.TimeoutError
        Call log: waiting for locator(...) - attempting click action
                  - waiting for element to be visible, enabled and stable
    串行单跑全部一次通过（44/44 · 28/28 · 44/44）。本机可用内存只有 ~0.9GB，
    两路各起一个 Chrome，渲染线程抢不到 CPU 时 `stable` 判定（要求两帧位置不变）
    永远满足不了，于是超时——**元素其实存在、也能点，只是被判定为「还在动」**。

    判定要严，别把真正的「选择器写错了」当偶发吞掉：
      ① 必须是 Playwright 的 TimeoutError（选择器写错是 Locator 立即失败，不走超时）
      ② Call log 里必须出现 `waiting for element to be visible, enabled and stable`
         或 `waiting for element to be visible`（前者最典型）
      ③ 不能同时出现 AssertionError / 断言失败（那是真信号）
    """
    if r.get('state') != 'red':
        return False
    out = r.get('out') or ''
    if 'TimeoutError' not in out:
        return False
    if 'visible, enabled and stable' not in out and 'waiting for element to be visible' not in out:
        return False
    # 断言失败不重试——那是脚本在告诉你产品不对
    for bad in ('AssertionError', '  ✗ ', '  FAIL ', '  [FAIL] '):
        if bad in out:
            return False
    return True


def _is_retryable(r):
    """哪些红值得重跑一次（环境假红），哪些不值得（真信号）。"""
    if r.get('state') != 'red':
        return False
    note = r.get('note', '')
    if note.startswith('超时') or note == '启动失败':
        return True                     # 进程级超时 / 起不来
    if _is_node_syntax_flake(r):
        return True                     # 纯 node 脚本 + SyntaxError 报中文标点
    if _is_unsafe_port_flake(r):
        return True                     # 随机端口撞 Chrome 黑名单（ERR_UNSAFE_PORT）
    if _is_playwright_wait_flake(r):
        return True                     # 等元素 stable 超时（并行抢 CPU）
    return False


def run_one(spec, php_bin, timeout, retries=0):
    """跑一个脚本。retries>0 时，环境假红自动重跑。

    并行下资源争抢会偶发三种假红（都已单独跑绿验证过）：
      ① 进程超时 / 启动失败
      ② 纯 node 脚本报「SyntaxError + 中文标点」（test-merge.mjs）
      ③ Playwright 等元素 `visible, enabled and stable` 超时（2026-12-09 实测 6 条）
    断言失败（输出里有 ✗ / FAIL）一律不重试——那才是真信号。
    """
    r = _run_once(spec, php_bin, timeout)
    if retries > 0 and _is_retryable(r):
        first_note = r.get('note', '')
        for attempt in range(retries):
            # node 语法偶发是「读文件拿到半截字节流」，紧接着重跑往往仍被同一个
            # 扫描进程干扰（实测 2 路全量里连中两次）。拉开间隔让它读完。
            if _is_node_syntax_flake(r):
                time.sleep(0.8 + 0.4 * attempt)
            r2 = _run_once(spec, php_bin, timeout)
            if r2['state'] != 'red':
                r2['note'] = (r2['note'] + ' · 重试后通过').strip(' ·')
                return r2
            r = r2
        # 重试用完还是红 —— 把「第一次是怎么红的」也带上，便于判断是不是同一个病
        if first_note and first_note not in (r.get('note') or ''):
            r['note'] = (r.get('note', '') + ' · 重试仍红').strip(' ·')
    return r


def _run_once(spec, php_bin, timeout):
    path = script_path(spec)
    kind, name = spec
    label = os.path.basename(name)
    if not os.path.isfile(path):
        return dict(label=label, state='yellow', note='脚本不存在', secs=0.0, out='')
    if not php_bin and (kind == 'php' or label in PHP_DEPENDENT_PY):
        return dict(label=label, state='yellow', note='未找到 PHP', secs=0.0, out='')

    cmd = build_cmd(spec, php_bin)
    log_path = _log_path(label)
    lines = []
    live = _echo_live(label)
    started = time.time()
    timed_out = False

    try:
        proc = subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                                text=True, encoding='utf-8', errors='replace',
                                bufsize=1, env=_child_env())
    except Exception as e:                                  # noqa: BLE001
        return dict(label=label, state='red', note='启动失败',
                    secs=time.time() - started, count='—', out=str(e), log=None)

    def pump():
        """边读边存：内存一份（判绿/抽断言用）、日志文件一份（事后可查）、
        可选实时回声（--live）。读流独立成线程，主线程才能安心 wait(timeout)。"""
        fh = None
        try:
            if log_path:
                os.makedirs(os.path.dirname(log_path), exist_ok=True)
                fh = open(log_path, 'w', encoding='utf-8', newline='\n')
            for line in proc.stdout:
                line = line.rstrip('\r\n')
                lines.append(line)
                if fh:
                    fh.write(line + '\n')
                if live:
                    print('      │ [%s] %s' % (label, line[:200]), flush=True)
        except Exception:                                   # noqa: BLE001
            pass                                            # 读流失败不影响判定
        finally:
            if fh:
                fh.close()

    reader = threading.Thread(target=pump, daemon=True)
    reader.start()
    try:
        proc.wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        timed_out = True
        _kill_tree(proc)                                    # 连 Chrome 孙进程一起杀
        try:
            proc.wait(timeout=10)
        except Exception:                                   # noqa: BLE001
            pass
    reader.join(timeout=10)
    secs = time.time() - started
    out = '\n'.join(lines)                                  # 超时也有半截现场

    if timed_out:
        state, note = 'red', '超时 %ds' % timeout
    elif proc.returncode == 0:
        state, note = 'green', ''
        # 假绿拦截之一：内部有失败项却 exit 0（脚本没设退出码）→ 判红。
        # 放在「跳过」判定之前：既缺依赖又真失败时，真失败更该被看见。
        nfail = _internal_failures(out)
        if nfail:
            state, note = 'red', '内部 %d 项失败（退出码 0，已拦截）' % nfail
        else:
            # 假绿拦截之二：exit 0 但输出里明确说了「跳过/依赖缺失」→ 降为黄
            low = out.lower()
            for hint in SKIP_HINTS:
                if hint in out or hint.lower() in low:
                    state, note = 'yellow', '脚本自行跳过（依赖缺失）'
                    break
            # 一个断言都没跑（0/0 或没有 PASS/通过字样）也为可疑：至少提示
            cnt = parse_count(out)
            if state == 'green' and cnt != '—' and cnt.startswith('0/'):
                state, note = 'yellow', '0 项执行'
    else:
        state, note = 'red', 'exit %d' % proc.returncode

    return dict(label=label, state=state, note=note, secs=secs,
                count=parse_count(out), out=out, log=log_path)


MARK = {'green': '✓', 'yellow': '▲', 'red': '✗', 'known': '○'}


def _free_mem_gb():
    """可用物理内存（GB）。探测失败抛异常，由调用方兜底。"""
    if os.name == 'nt':
        import ctypes

        class _MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [('dwLength', ctypes.c_ulong),
                        ('dwMemoryLoad', ctypes.c_ulong),
                        ('ullTotalPhys', ctypes.c_ulonglong),
                        ('ullAvailPhys', ctypes.c_ulonglong),
                        ('ullTotalPageFile', ctypes.c_ulonglong),
                        ('ullAvailPageFile', ctypes.c_ulonglong),
                        ('ullTotalVirtual', ctypes.c_ulonglong),
                        ('ullAvailVirtual', ctypes.c_ulonglong),
                        ('ullAvailExtendedVirtual', ctypes.c_ulonglong)]

        st = _MEMORYSTATUSEX()
        st.dwLength = ctypes.sizeof(_MEMORYSTATUSEX)
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st)):
            raise OSError('GlobalMemoryStatusEx failed')
        return st.ullAvailPhys / (1024 ** 3)
    with open('/proc/meminfo') as fh:                    # Linux / macOS 近似
        for line in fh:
            if line.startswith('MemAvailable:'):
                return int(line.split()[1]) / (1024 * 1024)
    raise OSError('无法探测可用内存')

KNOWN_FILE = os.path.join(ROOT, 'tools', 'e2e-known-red.txt')


def load_known():
    """读已知腐化清单。只认裸文件名，'#' 开头与空行忽略。"""
    known = set()
    if not os.path.isfile(KNOWN_FILE):
        return known
    with open(KNOWN_FILE, encoding='utf-8') as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            known.add(os.path.basename(line))
    return known


def write_known(known):
    """把新发现的既有腐化追加进清单（保留原有注释）。"""
    try:
        with open(KNOWN_FILE, encoding='utf-8') as fh:
            text = fh.read()
        if not text.endswith('\n'):
            text += '\n'
        for name in sorted(known):
            text += name + '\n'
        with open(KNOWN_FILE, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(text)
        return True
    except OSError:
        return False


def _rotate_logs(keep_runs=5):
    """只保留最近 keep_runs 次运行的日志目录（目录名就是时间戳，按名排序即可）。

    不再按「绿/红」筛日志：全量跑完才判得出红，筛掉绿的就等于删掉现场——
    2026-12-08 实测踩过（想复查某个绿脚本为什么输出异常时已经没文件了）。
    一个目录约 2–3MB，留 5 次够用。
    """
    root = os.path.join(ROOT, 'e2e-logs')
    if not os.path.isdir(root):
        return
    runs = sorted(d for d in os.listdir(root)
                  if os.path.isdir(os.path.join(root, d)))
    for d in runs[:-keep_runs]:
        shutil.rmtree(os.path.join(root, d), ignore_errors=True)


def main():
    ap = argparse.ArgumentParser(
        description='明序 e2e 总闸：一条命令跑完回归',
        formatter_class=argparse.RawDescriptionHelpFormatter)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument('--quick', action='store_true', help='日常收尾（语法/文档/后端单测/集成）')
    mode.add_argument('--module', metavar='NAME', help='只跑某模块；可选 ' + ', '.join(sorted(MODULES)))
    mode.add_argument('--full', action='store_true', help='全量（含视觉），40–60 分钟')
    # --list / --plan 是修饰开关：可单独用，也可与 --quick/--module/--full 同用
    ap.add_argument('--list', action='store_true', help='列出分组与脚本，不执行')
    ap.add_argument('--plan', action='store_true', help='只打印将要执行的命令，不执行')
    ap.add_argument('--with-regression', action='store_true', help='模块模式额外跑主回归三件')
    ap.add_argument('--php-bin', help='PHP 可执行文件路径（也可用环境变量 PHP_BIN）')
    ap.add_argument('--timeout', type=int, default=300, help='单个脚本超时秒数，默认 300')
    ap.add_argument('--json', action='store_true', help='末尾额外输出 JSON 汇总')
    ap.add_argument('--jobs', type=int, default=1, metavar='N',
                    help='并行路数，默认 1（串行）。实测 5 路把全量从 75.4 分钟压到 23.5 分钟；'
                         '会按可用内存自动封顶（每路约需 0.9GB）')
    ap.add_argument('--retry', action='store_true',
                    help='对环境假红自动重跑（进程超时/启动失败、node 语法偶发、'
                         'Playwright 等元素 stable 超时）；断言失败一律不重试。'
                         '重跑次数由 --retries 控制，默认 2')
    ap.add_argument('--retries', type=int, default=2, metavar='N',
                    help='--retry 的重跑次数，默认 2。并行 2 路时单次重试不够'
                         '（2026-12-09 实测 7 条偶发红，重试 1 次仍有漏网）')
    ap.add_argument('--with-audit', action='store_true',
                    help='--full 时额外跑 audit-* 视觉审计（默认不跑：占全量 20.5% 时间且不验功能）')
    ap.add_argument('--live', nargs='?', const='*', metavar='PATTERN',
                    help='实时透传子进程输出（默认不回声，只落盘）。'
                         '可给脚本名子串只透传匹配的，如 --live habit；不给值=全部')
    ap.add_argument('--no-log', action='store_true',
                    help='不把子进程输出落盘到 e2e-logs/（默认落盘，跑完只留红/已知腐化）')
    ap.add_argument('--accept-known', action='store_true',
                    help='把本次所有红追加进已知腐化清单（建立基线用，先逐个确认确实无关再开）')
    args = ap.parse_args()

    # 没给任何模式时：给了 --list / --plan 就以「全量分组」为底，否则报错提示
    if not (args.quick or args.module or args.full):
        if not (args.list or args.plan):
            ap.error('请指定 --quick / --module NAME / --full（或用 --list / --plan 查看）')
        args.full = True

    php_bin = find_php(args.php_bin)

    # ---- 组装本次要跑的组
    if args.list:
        for name, g in GROUP_OF.items():
            print('\n[%s] %d 个' % (name, len(g['scripts'])))
            for s in g['scripts']:
                print('   ', os.path.basename(s[1]))
        print('\n[模块] %s' % ', '.join(sorted(MODULES)))
        for m, lst in sorted(MODULES.items()):
            print('  %-9s %d 个：%s' % (m, len(lst), ', '.join(x[:-3] for x in lst)))
        return 0

    plan = []                                                   # [(group, [spec])]
    if args.quick:
        for gname in QUICK_GROUPS:
            plan.append((gname, GROUP_OF[gname]['scripts']))
    elif args.module:
        key = args.module.strip().lower()
        if key not in MODULES:
            sys.stderr.write('未知模块 %r。可选：%s\n' % (args.module, ', '.join(sorted(MODULES))))
            return 2
        plan.append(('语法', GROUP_OF['语法']['scripts']))
        plan.append(('文档', GROUP_OF['文档']['scripts']))
        plan.append(('模块:' + key, [py(x) for x in MODULES[key]]))
        if args.with_regression:
            plan.append(('主回归', [py(x) for x in REGRESSION]))
    else:                                                       # --full
        seen = set()
        for gname, scripts_list in GROUPS:
            if gname == '视觉' and not args.with_audit:
                continue                                        # 视觉审计默认不进 --full
            plan.append((gname, scripts_list))
            for s in scripts_list:
                seen.add(os.path.basename(s[1]))
        rest = []
        for fn in sorted(os.listdir(E2E)):
            if not (fn.endswith('.py') or fn.endswith('.mjs')):
                continue
            if fn in seen or fn.startswith('_') or fn.startswith('gen-'):
                continue
            if fn in RECON_ONLY or fn.startswith(('live-', 'shot-', 'shots-', 'audit-archive')):
                continue                                        # 侦察/截图/线上跑，一律不碰
            if fn.startswith('audit-') and not args.with_audit:
                continue                                        # 视觉审计默认不进 --full
            # 按扩展名分流：.mjs 必须走 node（mjs()），否则会被当成 Python 脚本用
            # `python -u xxx.mjs` 去跑 → 必然报 SyntaxError: invalid character '，' (U+FF0C)。
            # 这个 bug 让 test-merge.mjs 在 --full 里长期「红」，还被误判成并行偶发。
            _mk = mjs if fn.endswith('.mjs') else py
            if fn in FULL_ALLOW:
                rest.append(_mk(fn))
                continue
            if fn.startswith('audit-'):
                if args.with_audit:                              # 视觉审计需显式开启
                    rest.append(_mk(fn))
                continue
            if not fn.startswith(FULL_PREFIXES):
                continue
            rest.append(_mk(fn))
        if rest:
            plan.append(('补充', rest))

    if args.plan:
        print('PHP =', php_bin or '（未找到：后端脚本将跳过）')
        print('PY  =', PY)
        for gname, scripts in plan:
            print('\n[%s]' % gname)
            for s in scripts:
                print('   ', ' '.join(build_cmd(s, php_bin or 'php')))
        return 0

    # ---- 执行
    global _LOG_DIR, _LIVE
    _LIVE = args.live
    if not args.no_log:
        _LOG_DIR = os.path.join(ROOT, 'e2e-logs', time.strftime('%Y%m%d-%H%M%S'))
    print('=' * 60)
    print('明序 e2e 总闸')
    print('  Python :', PY)
    print('  PHP    :', php_bin or '未找到（后端脚本记跳过）')
    print('  超时   : %ds/脚本' % args.timeout)
    print('  日志   :', os.path.relpath(_LOG_DIR, ROOT) if _LOG_DIR else '不落盘')
    print('=' * 60)

    results = []
    t0 = time.time()
    # 并行执行：子进程是 I/O 密集型（起 server + Chrome + 等待），线程池足够，
    # 不需要 multiprocessing。--jobs 1 时退化为原来的串行行为。
    jobs = max(1, args.jobs)
    if jobs > 1:
        # 内存自适应上限：每个并发路要起一个 Chrome，实测 7.9GB 机器上 5 路并行
        # 会把可用内存压到 0.9GB，导致元素「等不到 stable」超时（test-layout /
        # verify-modal-mobile-2a 串行绿、并行红）。按可用内存封顶，够则不动。
        try:
            free_gb = _free_mem_gb()
            cap = max(2, int(free_gb / 0.9))            # 每路预留约 0.9GB
            if jobs > cap:
                print('可用内存 %.1fGB：并发 %d → %d 路（每路约需 0.9GB）'
                      % (free_gb, jobs, cap))
                jobs = cap
        except Exception:                                # noqa: BLE001
            pass                                         # 探测失败就按用户给的值跑
    if jobs == 1:
        for gname, scripts in plan:
            print('\n[%s] %d 个脚本' % (gname, len(scripts)))
            for spec in scripts:
                r = run_one(spec, php_bin, args.timeout, args.retries if args.retry else 0)
                r['group'] = gname
                results.append(r)
                print('  %s %-34s %-7s %5.1fs  %s' % (
                    MARK[r['state']], r['label'], r.get('count', '—'), r['secs'], r['note']))
                if r['state'] == 'red' and r['out']:
                    _print_red_detail(r)
    else:
        flat = [(gname, spec) for gname, scripts in plan for spec in scripts]
        print('\n并行 %d 路，共 %d 个脚本' % (jobs, len(flat)))
        done = 0
        with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as ex:
            fut2meta = {ex.submit(run_one, spec, php_bin, args.timeout,
                                  args.retries if args.retry else 0): (gname, spec)
                        for gname, spec in flat}
            for fut in concurrent.futures.as_completed(fut2meta):
                gname, spec = fut2meta[fut]
                r = fut.result()
                r['group'] = gname
                results.append(r)
                done += 1
                print('  [%3d/%d] %s %-34s %-7s %5.1fs  %s' % (
                    done, len(flat), MARK[r['state']], r['label'],
                    r.get('count', '—'), r['secs'], r['note']), flush=True)
                if r['state'] == 'red' and r['out']:
                    _print_red_detail(r, flush=True)

    total = time.time() - t0
    known = load_known()
    for r in results:
        if r['state'] == 'red' and r['label'] in known:
            r['state'] = 'known'
            r['note'] = (r['note'] + ' · 已知腐化').strip(' ·')

    # 并行时完成顺序不固定，汇总前按「组 + 脚本名」排稳，便于与基线逐项对照
    results.sort(key=lambda r: (r.get('group', ''), r['label']))

    g = sum(1 for r in results if r['state'] == 'green')
    y = sum(1 for r in results if r['state'] == 'yellow')
    rd = [r for r in results if r['state'] == 'red']
    kn = [r for r in results if r['state'] == 'known']

    print('\n' + '=' * 60)
    print('汇总：绿 %d / 黄 %d / 红 %d ｜ 已知腐化 %d ｜ 用时 %.1fs'
          % (g, y, len(rd), len(kn), total))
    if y:
        print('  跳过：')
        for r in results:
            if r['state'] == 'yellow':
                print('    ▲ %-34s %s' % (r['label'], r['note']))
    if kn:
        print('  已知腐化（不计入退出码，修好后从 tools/e2e-known-red.txt 删掉）：')
        for r in kn:
            print('    ○ %s' % r['label'])
    if rd:
        print('  新失败（需处理）：')
        for r in rd:
            print('    ✗ %-34s %s' % (r['label'], r['note']))
        print('=' * 60)
    else:
        print('无新失败，可以收尾。' if (y or kn) else '全绿，可以收尾。')
        print('=' * 60)

    if _LOG_DIR:
        n = len(os.listdir(_LOG_DIR)) if os.path.isdir(_LOG_DIR) else 0
        if n:
            print('本次输出：%s/（%d 份，保留最近 5 次）' % (_rel(_LOG_DIR), n))
        else:
            try:
                os.rmdir(_LOG_DIR)                          # 没输出就不留空目录
            except OSError:
                pass
        _rotate_logs()

    if args.json:
        print(json.dumps(dict(total_secs=round(total, 1), green=g, yellow=y,
                              red=len(rd), known=len(kn),
                              items=[{k: v for k, v in r.items() if k != 'out'} for r in results]),
                         ensure_ascii=False, indent=1))

    # --accept-known：把本次所有红记为「既有腐化」写进清单（建立基线用，谨慎）
    if args.accept_known and rd:
        names = [r['label'] for r in rd]
        if write_known(set(names) - known):
            print('\n已把 %d 个红写入 %s（下次起判为已知腐化）' % (len(names), KNOWN_FILE))
        return 0

    return 1 if rd else 0


if __name__ == '__main__':
    sys.exit(main())
