#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""明序 · 影响面计算器（阶段 1 批 3）

把「改这几行要跑哪些 e2e」从靠记忆变成算出来。纯只读工具：不写任何文件、
不改产品代码、不改 e2e 脚本、不自动重建索引。

用法：
    python tools/impact.py                      # 对比工作区 vs HEAD
    python tools/impact.py --base HEAD~1        # 对比指定提交 vs 工作区
    python tools/impact.py --base A --to B      # 对比两个提交（回测用）
    python tools/impact.py --single <commit>    # = --base <commit>~1 --to <commit>
    python tools/impact.py --json               # 机器可读
    python tools/impact.py --explain            # 展开每条建议的全部来源
    python tools/impact.py --owners              # 类归属三张表（源侧，不读索引）

退出码：
    0 = 有建议      2 = 无匹配（需人工判断）      1 = 索引缺失/过期/解析失败

索引新鲜度判据（**不是** head != HEAD）：
    索引有效 ⟺ `git diff --quiet <index.head> HEAD -- index.html assets api.php api/`
    退出码为 0，且 <index.head> 是当前分支的祖先。
    两点必须都成立：
      · 用产品文件 diff 而非 head != HEAD —— 索引提交后 head 必然落后一个提交，
        若中间只夹了 docs/tools 提交，产品文件未变，索引仍然有效；
      · 比较对象是 HEAD 不是工作区 —— 工作区里的未提交改动正是本次要分析的对象，
        若拿它去判过期，每改一行都会误报"索引过期"（本工具就会永远不可用）。

数据来源（均已在库，本工具只读）：
    e2e/contracts.json   selectors / data_acts / attrs 三张表，tests 是反向索引
    docs/PHP-CALLS.md    7 列表格：函数 / 定义 / 静态调用 / 动态调用 / 检测 / action / 备注
    tools/run_e2e.py     MODULES / RECON_ONLY / FULL_PREFIXES —— 决定什么能在 --full 里跑
"""
from __future__ import annotations

import argparse
import glob
import importlib.util
import io
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONT_PATHS = ['index.html', 'assets/']
BACK_PATHS = ['api.php', 'api/']
PRODUCT_PATHS = FRONT_PATHS + BACK_PATHS

CONTRACTS = os.path.join(ROOT, 'e2e', 'contracts.json')
PHP_INDEX = os.path.join(ROOT, 'docs', 'PHP-CALLS.md')
RUN_E2E = os.path.join(ROOT, 'tools', 'run_e2e.py')
E2E_DIR = os.path.join(ROOT, 'e2e')

# ---------------------------------------------------------------- 正则
RE_HUNK = re.compile(r'^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@')
RE_FUNC_DEF = re.compile(
    r'^\s*(?:(?:public|private|protected|static|final|abstract)\s+)*'
    r'function\s+&?\s*(lb_[A-Za-z0-9_]+)\s*\('
)
RE_CASE = re.compile(r'^\s*case\s+[\'"]([a-z0-9_]+)[\'"]\s*:')
RE_ACTION_IF = re.compile(r'\$action\s*===?\s*[\'"]([a-z0-9_]+)[\'"]')
RE_ATTR = re.compile(r'''([a-zA-Z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')''')
RE_TOKEN = re.compile(r'[A-Za-z_][\w-]*')
RE_CSS_CLASS = re.compile(r'\.([A-Za-z_][\w-]*)')
RE_CSS_ID = re.compile(r'#([A-Za-z_][\w-]*)')
RE_HEX_COLOR = re.compile(r'^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$')
# 文件名后缀不是类名：`.py` / `.md` 会被 CSS 选择器正则或 class 值误抓，
# 一旦入表就会把「引用 a.py 的脚本」全算成受影响（check-doc-anchors.py 就这么进来的）。
EXT_TOKENS = frozenset((
    'py', 'md', 'js', 'mjs', 'json', 'css', 'php', 'html', 'htm', 'png', 'jpg',
    'jpeg', 'svg', 'txt', 'yml', 'yaml', 'sh', 'ico', 'woff', 'woff2', 'map',
    'log', 'zip', 'webp', 'gif',
))
RE_LB_NAME = re.compile(r'lb_[A-Za-z0-9_]+')
RE_LB_CALL = re.compile(r'\b(lb_[A-Za-z0-9_]+)\s*\(')
# 后端→py：只认已知 action 名，避免 data-action= / formaction= 之类误命中
RE_ACTION_EQ = re.compile(r'(?<![\w-])action=([A-Za-z0-9_]+)')
# 脚本里的选择器字面量（用于补全索引缺口）
RE_QUOTED = re.compile(r'''['"`]([^'"`\n]{1,160})['"`]''')
RE_DATA_ACT_LIT = re.compile(r'''data-act\\?=["']([a-z0-9][a-z0-9-]*)''')
RE_ATTR_LIT = re.compile(r'''\[data-([a-z0-9-]+)\\?=["']([^"']{0,80})\\?["']\]''')

MAX_LINES = 40          # 终端输出上限
MAX_SUGGEST_SHOWN = 25  # 超出后截断，剩下去 --json 看
MAX_HOPS = 5            # action 间接上溯上限


# ---------------------------------------------------------------- git 封装
def run_git(args, timeout=180):
    """返回 (rc, stdout, stderr)，全部按 UTF-8 解码（坏字节替换，不抛）。"""
    try:
        p = subprocess.run(['git'] + list(args), cwd=ROOT,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as exc:
        return 129, '', str(exc)
    return (p.returncode,
            p.stdout.decode('utf-8', 'replace'),
            p.stderr.decode('utf-8', 'replace'))


def read_text(path):
    try:
        with io.open(path, encoding='utf-8', errors='replace') as fh:
            return fh.read()
    except OSError:
        return ''


class Rev(object):
    """按版本取文件内容。rev=None 表示工作区。带缓存，避免重复 git show。"""

    def __init__(self, rev=None):
        self.rev = rev
        self._cache = {}

    def text(self, path):
        if path in self._cache:
            return self._cache[path]
        if self.rev is None:
            full = os.path.join(ROOT, path.replace('/', os.sep))
            out = read_text(full) if os.path.isfile(full) else ''
        else:
            rc, out, _ = run_git(['show', '%s:%s' % (self.rev, path)])
            if rc != 0:
                out = ''
        self._cache[path] = out
        return out

    def lines(self, path):
        return self.text(path).splitlines()

    def mask(self, path):
        """行首注释掩码，按文件缓存（27k 行的 index.html 只算一次）。"""
        key = ('\x00mask', path)
        if key not in self._cache:
            self._cache[key] = comment_mask(self.lines(path))
        return self._cache[key]


# ---------------------------------------------------------------- 索引加载
def load_contracts():
    """返回 (data, head, problem)。problem 非空即不可用。"""
    if not os.path.isfile(CONTRACTS):
        return None, None, '缺少 e2e/contracts.json'
    try:
        with io.open(CONTRACTS, encoding='utf-8') as fh:
            data = json.load(fh)
    except (ValueError, OSError) as exc:
        return None, None, 'e2e/contracts.json 解析失败：%s' % exc
    if not isinstance(data, dict) or 'selectors' not in data:
        return None, None, 'e2e/contracts.json 结构异常（缺 selectors）'
    head = (data.get('head') or '').strip()
    if not head:
        return data, None, 'e2e/contracts.json 缺 head 字段'
    return data, head, ''


def _split_cell(cell):
    """拆一格：去反引号、去首尾空白；`—` 视为空。"""
    v = (cell or '').strip().strip('`').strip()
    return '' if v in ('—', '-', '') else v


def load_php_index():
    """解析 docs/PHP-CALLS.md 的 7 列表格。

    返回 (index, head, problem)。index[函数名] 结构：
        defs      [定义位置, ...]    同名双定义时两个都在
        static    [调用点, ...]
        dynamic   [调用点, ...]
        detect    set(静态/动态/...)
        actions   set(action)
        indirect  set(父函数)
        notes     [备注, ...]

    按函数名合并：lb_mail_color_ok 在 push.php:854（生效）与 mailer.php:631（死副本）
    各有一行，合并后保留两个定义位置。
    """
    if not os.path.isfile(PHP_INDEX):
        return None, None, '缺少 docs/PHP-CALLS.md'
    md = read_text(PHP_INDEX)
    if not md:
        return None, None, 'docs/PHP-CALLS.md 为空或不可读'
    m = re.search(r'^head:\s*([0-9a-fA-F]{6,40})\s*$', md, re.M)
    head = m.group(1) if m else ''

    index = {}
    for line in md.splitlines():
        if not line.startswith('| `lb_'):
            continue
        cols = [c for c in line.strip().strip('|').split('|')]
        if len(cols) < 7:
            continue
        name = _split_cell(cols[0])
        if not name:
            continue
        node = index.setdefault(name, {
            'defs': [], 'static': [], 'dynamic': [],
            'detect': set(), 'actions': set(), 'indirect': set(), 'notes': [],
        })
        defloc = _split_cell(cols[1])
        if defloc:
            node['defs'].append(defloc)
        for cell, key in ((cols[2], 'static'), (cols[3], 'dynamic')):
            v = _split_cell(cell)
            if not v:
                continue
            for piece in re.split(r'[、,]\s*', v):
                piece = piece.strip()
                if re.match(r'^\S+\.php:\d+$', piece):
                    node[key].append(piece)
        det = _split_cell(cols[4])
        if det:
            node['detect'].add(det)
        actcell = _split_cell(cols[5])
        if actcell:
            for a in re.split(r'[,、]\s*', actcell):
                a = a.strip().strip('`')
                if re.match(r'^[a-z][a-z0-9_]*$', a):
                    node['actions'].add(a)
        note = (cols[6] or '').strip()
        if note and note != '—':
            node['notes'].append(note)
            # 「间接（经 lb_a、lb_b）」→ 上溯父节点
            mm = re.search(r'经\s*([^）)]*)', note)
            if mm:
                for parent in RE_LB_NAME.findall(mm.group(1)):
                    node['indirect'].add(parent)

    if not index:
        return None, None, 'docs/PHP-CALLS.md 表格解析失败（0 行）'
    return index, head, ''


def check_index(rel, head, label):
    """过期判据。返回问题描述列表（空 = 有效）。"""
    problems = []
    if not head:
        problems.append('%s 未记录 head，无法判定是否过期' % label)
        return problems
    rc, out, err = run_git(['rev-parse', '--verify', '--quiet', head + '^{commit}'])
    if rc != 0:
        problems.append('%s 记录的 head %s 不可解析' % (label, head))
        return problems
    # 1) 产品文件在「索引 head → HEAD」之间是否变过（不看工作区：那是待分析对象）
    rc, out, err = run_git(['diff', '--quiet', head, 'HEAD', '--'] + PRODUCT_PATHS)
    if rc == 0:
        pass
    elif rc == 1:
        problems.append('%s 已过期：head %s 之后产品文件有改动（产品路径需重新生成索引）'
                        % (label, head))
    else:
        problems.append('%s 过期判定失败（git diff 退出码 %d）：%s'
                        % (label, rc, (err or out).strip()[:160]))
        return problems
    # 2) head 必须是当前分支祖先，否则 --base 区间无意义
    rc, out, err = run_git(['merge-base', '--is-ancestor', head, 'HEAD'])
    if rc != 0:
        problems.append('%s 记录的 head %s 不是 HEAD 的祖先' % (label, head))
    return problems


# ---------------------------------------------------------------- --full 脚本集
def load_full_scripts():
    """从 run_e2e.py 取常量，按同一套规则算出 --full 会跑的脚本集。

    run_e2e.py 顶层只有常量与 def，import 无副作用（main 在 __main__ 里）。
    返回 (py_set, php_set, modules, problem)。
    """
    if not os.path.isfile(RUN_E2E):
        return set(), set(), {}, '缺少 tools/run_e2e.py'
    try:
        spec = importlib.util.spec_from_file_location('_run_e2e_consts', RUN_E2E)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        modules = dict(mod.MODULES)
        recon = set(mod.RECON_ONLY)
        prefixes = tuple(mod.FULL_PREFIXES)
        allow = set(mod.FULL_ALLOW)
    except Exception as exc:                      # noqa: BLE001 —— 常量读不到就降级
        return set(), set(), {}, 'tools/run_e2e.py 常量读取失败：%s' % exc

    py_set = set()
    php_set = set()
    try:
        names = sorted(os.listdir(E2E_DIR))
    except OSError as exc:
        return set(), set(), modules, 'e2e/ 目录不可读：%s' % exc
    for fn in names:
        if fn.endswith('.php') and fn.startswith('test-'):
            php_set.add(fn)
            continue
        if not fn.endswith('.py'):
            continue
        if fn in recon or fn.startswith(('live-', 'shot-', 'shots-', 'audit-archive')):
            continue
        if fn.startswith('audit-'):
            continue                              # --full 默认不含审计脚本
        if fn in allow or fn.startswith(prefixes):
            py_set.add(fn)
    return py_set, php_set, modules, ''


# ---------------------------------------------------------------- diff 解析
def collect_hunks(base, to):
    """返回 (hunks, file_stats, problem)。

    hunk = {path, old_start, old_count, new_start, new_count, added, removed}
    added / removed 是 diff 里的 +行 / -行 原文，用于做「键级对称差」——
    只改一个类名时，同一行上相邻的 .on/.no/.done 不该算成本次改动的对象。
    new_count == 0 表示纯删除：语义在旧版本文件上，定位行号用 old_*。
    """
    args = ['diff', '-U0', '--no-color', '--no-renames']
    if to:
        args += [base, to]
    else:
        args += [base]
    args += ['--'] + PRODUCT_PATHS
    rc, out, err = run_git(args)
    if rc not in (0, 1):
        return [], [], 'git diff 失败（%d）：%s' % (rc, (err or out).strip()[:200])

    hunks, cur, hunk = [], None, None
    for line in out.splitlines():
        if line.startswith('+++ '):
            raw = line[4:].strip()
            cur = None if raw == '/dev/null' else (raw[2:] if raw.startswith('b/') else raw)
            hunk = None
        elif line.startswith('@@') and cur:
            m = RE_HUNK.match(line)
            if not m:
                continue
            hunk = {
                'path': cur,
                'old_start': int(m.group(1)),
                'old_count': int(m.group(2)) if m.group(2) is not None else 1,
                'new_start': int(m.group(3)),
                'new_count': int(m.group(4)) if m.group(4) is not None else 1,
                'added': [],
                'removed': [],
            }
            hunks.append(hunk)
        elif hunk is not None and line.startswith('+') and not line.startswith('+++'):
            hunk['added'].append(line[1:])
        elif hunk is not None and line.startswith('-') and not line.startswith('---'):
            hunk['removed'].append(line[1:])

    stats = []
    sargs = ['diff', '--numstat', '--no-renames']
    sargs += [base, to] if to else [base]
    sargs += ['--'] + PRODUCT_PATHS
    rc, sout, _ = run_git(sargs)
    if rc in (0, 1):
        for line in sout.splitlines():
            parts = line.split('\t')
            if len(parts) == 3:
                add, dele, path = parts
                stats.append((path, add, dele))
    return hunks, stats, ''


# ---------------------------------------------------------------- 前端归属
def _attr_keys(line):
    """一行里所有 attribute 字面量 → 契约键列表 [(key, table)]。"""
    out = []
    for m in RE_ATTR.finditer(line):
        name = m.group(1).lower()
        val = m.group(2) if m.group(2) is not None else m.group(3)
        if val is None:
            continue
        # 值里的拼串残片（class="a ${x}"、data-id="' + esc(h.id) + '"）不是字面量选择器。
        # 注意只对 id / data-* 生效：class 的 token 由 RE_TOKEN 抽取，天然只留合法标识符，
        # 整条值过滤会把 class="hc-btn no' + (...) 里的真类名一起误杀。
        dirty = ("' +" in val) or ('${' in val) or ('" +' in val)
        if name == 'class':
            for tok in RE_TOKEN.findall(val):
                if len(tok) >= 2 and tok not in EXT_TOKENS:
                    out.append(('.' + tok, 'selectors'))
        elif dirty:
            continue
        elif name == 'id':
            v = val.strip()
            k = '#' + v
            if v and len(v) >= 2 and not RE_HEX_COLOR.match(k):
                out.append((k, 'selectors'))
        elif name == 'data-act':
            v = val.strip()
            if v:
                out.append((v, 'data_acts'))
        elif name.startswith('data-'):
            out.append(('[%s="%s"]' % (name, val), 'attrs'))
    # JS 里 el.className = 'a b'
    for m in re.finditer(r'''className\s*=\s*(?:"([^"]*)"|'([^']*)')''', line):
        val = m.group(1) if m.group(1) is not None else m.group(2)
        if "' +" in (val or ''):
            continue
        for tok in RE_TOKEN.findall(val or ''):
            out.append(('.' + tok, 'selectors'))
    return out


def css_selector_at(lines, idx):
    """从 idx（0-based）向上找最近的 CSS 选择器块头。"""
    lo = max(-1, idx - 240)
    for j in range(idx, lo, -1):
        s = lines[j]
        if '{' in s:
            head = s.split('{', 1)[0].strip()
            if head.startswith('@'):
                continue                          # @media / @supports 里继续往上
            if head:
                return head
            parts = []
            k = j - 1
            while k > lo and len(parts) < 8:
                t = lines[k].strip()
                if t:
                    parts.insert(0, t)
                if '{' in lines[k] or '}' in lines[k]:
                    break
                k -= 1
            return ' '.join(parts)
        if '}' in s:
            return ''
    return ''


def comment_mask(lines):
    """每行**行首**是否处于块注释内（`/* … */`），一次扫描 O(n)。

    不能用「向上找最近的标记」：一段早已闭合的注释会把后面真正的代码行
    误判成注释（`.pack-stat` 的说明段落就是这么被跳过的），反之亦然。
    """
    mask = [False] * len(lines)
    in_block = False
    for i, line in enumerate(lines):
        mask[i] = in_block
        pos = 0
        while True:
            if in_block:
                j = line.find('*/', pos)
                if j < 0:
                    break
                in_block = False
                pos = j + 2
            else:
                j = line.find('/*', pos)
                if j < 0:
                    break
                in_block = True
                pos = j + 2
    return mask


def line_in_comment(lines, idx, path, mask=None):
    """该行是否落在注释里。

    必须做这一步：v316 的提交只在块注释里写了 `[data-act="cloud-login"]`
    作为说明，若照字面量提取，会把「几乎所有脚本都会点的登录按钮」算成本次
    改动对象，一次给出 102 条建议。注释不是代码，不能当改动。
    """
    if idx < 0 or idx >= len(lines):
        return False
    if mask is None:
        mask = comment_mask(lines)
    if mask[idx]:
        return True
    st = lines[idx].strip()
    if not st:
        return False
    if st.startswith(('//', '<!--', '*/')):
        return True
    if path.endswith('.php') and st.startswith('#'):
        return True
    if st.startswith('*'):
        return True                                  # 块注释续行（惯例以 * 对齐）
    return False


def _css_keys_from_selector(head):
    """CSS 选择器头 → 契约键。跳过十六进制颜色、单字符类名。"""
    out = []
    for t in RE_CSS_CLASS.findall(head):
        if len(t) >= 2 and t not in EXT_TOKENS:
            out.append(('.' + t, 'selectors'))
    for t in RE_CSS_ID.findall(head):
        k = '#' + t
        if len(t) >= 2 and not RE_HEX_COLOR.match(k):
            out.append((k, 'selectors'))
    return out


def _keys_from_line(line, is_css):
    """一行 +行/-行 原文里的契约键。CSS 属性行返回空（需要上下文找选择器）。"""
    st = line.strip()
    if is_css:
        if '{' not in st:
            return []                                 # 属性行，交给窗口回退
        head = st.split('{', 1)[0]
        if ':' in head:
            return []                                 # @media (max-width:600px) {
        return _css_keys_from_selector(head)
    out = _attr_keys(line)
    if st[:1] in ('.', '#') and '{' in st:
        head = st.split('{', 1)[0]
        if ':' not in head:
            out += _css_keys_from_selector(head)
    return out


def prefer_specific(keys, generic_keys, skipped):
    """同一 hunk 内已有具体键时，丢掉通用状态类键（`generic`）。

    为什么丢得：generic 的定义就是「测试里从不独立出现」，每条用到它的选择器里
    宿主类也被收了键，宿主的脚本集是它的超集 —— 丢掉不产生漏跑（12 例回测验证）。
    为什么只丢不删：改动本身只涉及通用态（`.on{...}` 这种全局开关）时，
    下面会走兜底分支把 generic 键留下，此刻它是唯一线索；索引里也从不删键。
    """
    if not generic_keys:
        return keys
    specific = [k for k in keys if k[0] not in generic_keys]
    if not specific:
        return keys                      # 只有通用态：兜底，照旧用它
    for key, _table, loc in keys:
        if key in generic_keys:
            rec = '%s（%s）' % (key, loc)
            if rec not in skipped:
                skipped.append(rec)
    return specific


# ---------------------------------------------------------------- 源侧类归属（批 C）
# 为什么不能靠 contracts.json 判「共用类」：索引只收被 e2e 引用过的选择器（841 条），
# `.card` / `.row` / `.muted` 这类到处在用的类根本不在里面（前两个在 app.css 里连定义
# 都没有，只有注释提过），照 found_in 推导会漏掉大半，甚至把 task 的类判成 css。
# 所以共性判定走源码侧：app.css 提供候选令牌，引用模块从 index.html + 外链 JS 扫。
CSS_OWNER_SRC = os.path.join(ROOT, 'assets', 'app.css')
OWNER_UI_DIR = os.path.join(ROOT, 'assets', 'ui')
OWNER_INFRA = [('core', os.path.join(ROOT, 'assets', 'core.js')),
               ('tools', os.path.join(ROOT, 'assets', 'tools.js')),
               ('domain', os.path.join(ROOT, 'assets', 'domain', 'domain.js'))]
RE_CSS_COMMENT = re.compile(r'/\*[\s\S]*?\*/')
RE_OWNER_TAG = re.compile(r'\.([A-Za-z_][\w-]*)')
# 词边界版：CSS 变量 `--card-bg` 会被裸 token 正则拼出 'card-bg'，不加前缀边界就会把
# `var(--card-bg)` 误算成「用了 .card-bg 这个类」。实测差别：跨模块共用类 257 → 252。
RE_OWNER_TOKEN = re.compile(r'(?<![\w-])[A-Za-z_][\w-]*')


def build_class_owners(include_ui_css=False):
    """app.css 类令牌 → 引用模块（源侧，取工作区版本）。

    模块口径：
      · index.html → main
      · assets/ui/x.js → x（glob，新增模块自动纳入）
      · core / tools / domain 单列，**不并进 main**——只在基础设施层用的类
        （.archived / .rc）并进 main 就会被误判成「主页面专属」，H2 拆 CSS 时看不出。
    shared（跨模块共用）只按 13 个 UI 模块判（main + 12 个 ui）；基础设施层不参与，
    否则 .archived / .rc 会让共用数虚增 2。
    CSS 文件本身不是模块，只提供候选集合；theme-v2.css 不计入（H1 只拆 task）。

    include_ui_css=True（阶段 4 批 H1 之后）：把 assets/ui/*.css 也算进候选源——
    搬走的类只存在于 assets/ui/task.css，只扫 app.css 会漏 76 个。
    **默认 False，行为与扩源前逐字节一致。**
    """
    def read(p):
        try:
            with io.open(p, 'r', encoding='utf-8', errors='replace') as fh:
                return fh.read()
        except OSError:
            return ''

    srcs = [CSS_OWNER_SRC]
    if include_ui_css:
        srcs += sorted(glob.glob(os.path.join(OWNER_UI_DIR, '*.css')))
    css = ''.join(RE_CSS_COMMENT.sub('', read(p)) for p in srcs)
    candidates = {t for t in RE_OWNER_TAG.findall(css) if len(t) >= 2}

    corpus = [('main', os.path.join(ROOT, 'index.html'))]
    ui_mods = []
    if os.path.isdir(OWNER_UI_DIR):
        for f in sorted(os.listdir(OWNER_UI_DIR)):
            if f.endswith('.js'):
                ui_mods.append(f[:-3])
                corpus.append((f[:-3], os.path.join(OWNER_UI_DIR, f)))
    corpus += OWNER_INFRA

    owners = {}
    for mod, path in corpus:
        toks = set(RE_OWNER_TOKEN.findall(read(path)))
        for t in candidates & toks:
            owners.setdefault(t, set()).add(mod)

    ui_scope = set(['main'] + ui_mods)
    per = {}
    for mods in owners.values():
        for m in mods:
            per[m] = per.get(m, 0) + 1
    return {
        'candidates': candidates,
        'owners': owners,                       # token -> set(module)
        'ui_modules': ['main'] + ui_mods,
        'infra_modules': [m for m, _ in OWNER_INFRA],
        'shared': {t for t, mods in owners.items() if len(mods & ui_scope) >= 2},
        'per_module': per,
        'unreferenced': sorted(t for t in candidates if t not in owners),
        'source_label': ('assets/app.css + assets/ui/*.css' if include_ui_css
                         else 'assets/app.css'),
    }


def prefer_shared(keys, table, hits, skipped, mappable=None, fallbacks=None, where=''):
    """跨模块共用类降权（与 generic 降权并存，互不替代）。

    共用类（.on / .done 这类 ≥2 个 UI 模块都在用的类）不能当作「改这里只影响本模块」
    的证据：一改 CSS 所有引用模块都在射程内。只在同一 hunk 已有非共用键时丢。

    **两种漏跑都要堵**（2026-12-13 批 C 收尾修订）：
      1. 全是共用键 —— 没有可丢的对象，原样保留；
      2. 剥离共用键后，剩下的具体键一个都落不到脚本（契约里没有该键，或 tests 全不在
         可跑集合里）。这时剥离等于建议归 0，是更隐蔽的漏跑（`.task.dragging` 改属性值
         就是这形态：.task 被判共用、.dragging 无测试 → 建议 0）。此时把共用键并回并标
         shared_fallback，由人判断而不是静默变空。
    `mappable(key)` 由调用方给（只有它知道 contracts / script_keys / 可跑脚本集）。
    """
    shared = table['shared']
    if not shared:
        return keys

    def is_shared(k):
        return k[1] == 'selectors' and k[0].startswith('.') and k[0][1:] in shared

    specific = [k for k in keys if not is_shared(k)]
    if not specific:
        return keys                      # 形态 1：只有共用态，照旧用它
    dropped = [(k, t, loc) for k, t, loc in keys if is_shared((k, t, loc))]

    if mappable is not None and not any(mappable(k) for k in specific):
        # 形态 2：并回，不让建议变空
        for key, _table, loc in dropped:
            mods = sorted(table['owners'].get(key[1:], []))
            hits.append({'key': key, 'at': loc, 'owners': mods, 'fallback': True})
        if fallbacks is not None:
            fallbacks.append('%s：具体键 %s 无任何脚本可映射，已并回共用键 %s'
                             % (where or '（未知位置）',
                                '、'.join(k[0] for k in specific),
                                '、'.join(k[0] for k, _t, _l in dropped)))
        return keys

    for key, _table, loc in dropped:
        mods = sorted(table['owners'].get(key[1:], []))
        hits.append({'key': key, 'at': loc, 'owners': mods, 'fallback': False})
        rec = '%s（%s，共用 %d 模块）' % (key, loc, len(mods))
        if rec not in skipped:
            skipped.append(rec)
    return specific


def key_has_script(key, table, contracts, script_keys, allowed):
    """该契约键能不能落到「真会跑」的脚本集上（前端键 → py 脚本）。

    口径必须与下面 add() 分支一致：只有 tests 里命中 allowed 的才算落得到，
    否则会被记成 dropped（不计入建议）。
    """
    entry = contracts.get(table, {}).get(key)
    tests = list(entry.get('tests') or []) if entry else []
    for extra in script_keys.get(key, []):
        if extra not in tests:
            tests.append(extra)
    return any(t in allowed for t in tests)


def render_owners(table, as_json=False):
    """--owners 的三张表：模块→类、跨模块共用类、无引用类。终端 ≤40 行。"""
    cands = table['candidates']
    owners = table['owners']
    shared = table['shared']
    if as_json:
        return json.dumps({
            'source': table.get('source_label', 'assets/app.css'),
            'candidates': len(cands),
            'referenced': len(owners),
            'unreferenced': table['unreferenced'],
            'shared': sorted(shared),
            'per_module': dict(sorted(table['per_module'].items(),
                                      key=lambda kv: (-kv[1], kv[0]))),
            'owners': {t: sorted(m) for t, m in sorted(owners.items())},
            'ui_modules': table['ui_modules'],
            'infra_modules': table['infra_modules'],
        }, ensure_ascii=False, indent=1)

    lines = []
    lines.append('明序 · 类归属（源侧：%s 的类令牌 × 引用模块）'
                 % table.get('source_label', 'assets/app.css'))
    lines.append('')
    lines.append('候选 %d / 有引用 %d / 无引用 %d / 跨模块共用 %d'
                 % (len(cands), len(owners), len(table['unreferenced']), len(shared)))
    lines.append('共用判定：main + %d 个 UI 模块；core/tools/domain 只单列归属，不参与共用判定。'
                 % (len(table['ui_modules']) - 1))
    lines.append('')
    lines.append('① 模块 → 类（按引用数降序；同一类可被多个模块引用）')
    order = sorted(table['per_module'].items(), key=lambda kv: (-kv[1], kv[0]))
    for m, n in order:
        tag = '  （基础设施层，不属于任何 UI 模块）' if m in table['infra_modules'] else ''
        lines.append('  %-9s %4d%s' % (m, n, tag))
    lines.append('  合计 %d ≥ 有引用 %d' % (sum(table['per_module'].values()), len(owners)))
    lines.append('')
    top = sorted(shared, key=lambda t: (-len(owners[t]), t))[:10]
    lines.append('② 跨模块共用类（%d 个，按引用模块数降序取前 10）' % len(shared))
    lines.append('  ' + '  '.join('.%s(%d)' % (t, len(owners[t])) for t in top))
    lines.append('')
    none = table['unreferenced']
    lines.append('③ 无引用类（%d 个，改名漏改的候选）' % len(none))
    lines.append('  ' + ' '.join('.' + t for t in none[:15]))
    if len(none) > 15:
        lines.append('  …另 %d 个，用 --owners --json 查看' % (len(none) - 15))
    return '\n'.join(lines[:MAX_LINES])


def front_keys_for(hunk, reader, old_reader):
    """一个前端 hunk 的契约键集合。[('key', 'table', 'path:line')]

    精度顺序（先窄后宽）：
      1. added 键 ⊕ removed 键（对称差）——类名改名的核心场景，只取真正变的键；
      2. CSS 属性行改动时，回退到所在选择器块（CSS 值改不了选择器，只能靠上下文）；
      3. 其余情况不回退：非 CSS 文件里「对称差为空」说明改的是 JS 逻辑/文案，
         此时抓 ±3 行窗口里的邻居类名只会制造误报（实测一次能给 9 条假建议）。
    注释行一律不计（见 line_in_comment）。
    """
    path = hunk['path']
    lines = reader.lines(path)
    if not lines:
        return []
    rlines = old_reader.lines(path)
    is_css = path.endswith('.css')
    mask, rmask = reader.mask(path), old_reader.mask(path)

    added, removed = [], []
    for i, text in enumerate(hunk.get('added') or []):
        ln = hunk['new_start'] + i
        if line_in_comment(lines, ln - 1, path, mask):
            continue
        added += _keys_from_line(text, is_css)
    for i, text in enumerate(hunk.get('removed') or []):
        ln = hunk['old_start'] + i
        if line_in_comment(rlines, ln - 1, path, rmask):
            continue
        removed += _keys_from_line(text, is_css)

    aset, rset = set(added), set(removed)
    keys = [k for k in added if k not in rset] + [k for k in removed if k not in aset]
    if not keys:
        # 两端键完全相同：选择器没改名，但用法变了（如「总是渲染」→「条件渲染」）。
        # 这种情况仍要跑相关测试，所以回退到改动行自身的键。
        keys = added or removed
    if keys:
        loc = '%s:%d' % (path, hunk['new_start'] or hunk['old_start'])
        return [(k, t, loc) for k, t in keys]

    if not is_css:
        return []

    # CSS 属性行：回退到所在选择器块
    if hunk['new_count'] > 0:
        start, count = hunk['new_start'], hunk['new_count']
    else:
        start, count = hunk['old_start'], hunk['old_count']
    if start <= 0:
        start = 1
    out = []
    mask = reader.mask(path)
    for i in range(max(0, start - 1), min(len(lines), start - 1 + count)):
        if line_in_comment(lines, i, path, mask):
            continue
        sel = css_selector_at(lines, i)
        if not sel:
            continue
        loc = '%s:%d' % (path, i + 1)
        for key, table in _css_keys_from_selector(sel):
            out.append((key, table, loc))
    return out


# ---------------------------------------------------------------- 后端归属
def func_at(lines, idx, limit=4000):
    """向上找最近的 function lb_x( 声明。返回 (函数名, 行号)。"""
    lo = max(-1, idx - limit)
    for j in range(idx, lo, -1):
        m = RE_FUNC_DEF.match(lines[j])
        if m:
            return m.group(1), j + 1
    return None, None


def action_at(lines, idx, limit=600):
    """改动落在 switch 顶层（不在任何函数内）时，向上找所属 case / $action 分支。"""
    lo = max(-1, idx - limit)
    for j in range(idx, lo, -1):
        if RE_FUNC_DEF.match(lines[j]):
            return None, None
        m = RE_CASE.match(lines[j])
        if m:
            return m.group(1), j + 1
        m = RE_ACTION_IF.search(lines[j])
        if m:
            return m.group(1), j + 1
    return None, None


def loc_func(loc, reader):
    """`api/ics.php:137` → (函数名, 行号, path)。行号按给定版本解析。"""
    try:
        path, lineno = loc.rsplit(':', 1)
        lineno = int(lineno)
    except (ValueError, AttributeError):
        return None, None, None
    lines = reader.lines(path)
    if not lines:
        return None, None, path
    fn, fl = func_at(lines, min(lineno, len(lines)) - 1)
    return fn, fl, path


def resolve_actions(fn, php, php_reader, depth=0, seen=frozenset()):
    """函数 → action 集合。直接 action 为空时按备注「间接（经 …）」上溯，≤5 跳、防环。

    动态调用点（调用点（动态）列）指向的调用者，它的 action 也算这个函数的入口。
    返回 (actions:set, trace:list[(节点, 跳数, 说明)])。
    """
    if fn in seen:
        return set(), [(fn, depth, '循环，跳过')]
    node = php.get(fn)
    if node is None:
        return set(), [(fn, depth, '索引外函数')]

    acts = set(node['actions'])
    trace = []
    if acts:
        trace.append((fn, depth, '直接 action: ' + ', '.join(sorted(acts))))

    new_seen = seen | {fn}
    if depth >= MAX_HOPS:
        if not acts:
            trace.append((fn, depth, '上溯超过 %d 跳，放弃' % MAX_HOPS))
        return acts, trace

    for parent in sorted(node['indirect']):
        sub, sub_trace = resolve_actions(parent, php, php_reader, depth + 1, new_seen)
        if sub:
            acts |= sub
            trace.append((fn, depth, '间接经 ' + parent))
            trace.extend(sub_trace)

    for loc in node['dynamic']:
        caller, _ln, _p = loc_func(loc, php_reader)
        if not caller or caller == fn:
            continue
        sub, sub_trace = resolve_actions(caller, php, php_reader, depth + 1, new_seen)
        if sub:
            acts |= sub
            trace.append((fn, depth, '动态调用点 %s 的调用者 %s' % (loc, caller)))
            trace.extend(sub_trace)
    return acts, trace


# ---------------------------------------------------------------- action / 函数 → 脚本
def build_script_keys(py_set):
    """扫一遍 --full 脚本，建「契约键 → 脚本」映射，用于补全索引缺口。

    为什么需要：contracts.json 的 tests 有覆盖缺口（实测 `.on` 的 tests 不含
    `verify-habit-feedback.py`；`.sep` / `.new` 压根不在表里）。只信索引会漏跑。
    这里用与查表同一套键形态扫脚本字面量，和索引取并集 —— 索引仍是主来源，
    本函数只补它没记到的部分。
    """
    table = {}
    for fn in sorted(py_set):
        text = read_text(os.path.join(E2E_DIR, fn))
        if not text:
            continue
        keys = set()
        for m in RE_QUOTED.finditer(text):
            s = m.group(1).strip()
            # 只认以 . / # / [ 开头的串：选择器就是这么写的。
            # 不这样收，「prefboard.notify.on」这类属性访问会被当成 .on 选择器。
            if not s or s[0] not in '.#[':
                continue
            for sym, name in re.findall(r'([.#])([A-Za-z_][\w-]*)', s):
                if len(name) >= 2 and name not in EXT_TOKENS:
                    if sym == '#' and RE_HEX_COLOR.match(sym + name):
                        continue
                    keys.add(sym + name)
        for m in RE_DATA_ACT_LIT.finditer(text):
            keys.add(m.group(1))
        for m in RE_ATTR_LIT.finditer(text):
            keys.add('[data-%s="%s"]' % (m.group(1), m.group(2)))
        for k in keys:
            table.setdefault(k, []).append(fn)
    return table


def build_action_to_py(py_set, known_actions):
    """e2e/*.py 里出现 action=xxx（已知 action 名才算）→ 脚本列表。"""
    table = {}
    for fn in sorted(py_set):
        text = read_text(os.path.join(E2E_DIR, fn))
        if not text:
            continue
        for act in set(RE_ACTION_EQ.findall(text)):
            if act in known_actions:
                table.setdefault(act, []).append(fn)
    return table


def build_func_to_php(php_set, known_funcs):
    """e2e/test-*.php 里字面量调用 lb_x( → 脚本列表。"""
    table = {}
    for fn in sorted(php_set):
        text = read_text(os.path.join(E2E_DIR, fn))
        if not text:
            continue
        for name in set(RE_LB_CALL.findall(text)):
            if name in known_funcs:
                table.setdefault(name, []).append(fn)
    return table


# ---------------------------------------------------------------- 输出
def fmt_stat(path, add, dele):
    a = '-' if add == '-' else '+' + add
    d = '-' if dele == '-' else '-' + dele
    return '%s（%s/%s）' % (path, a, d)


def render(result, explain):
    """终端渲染，≤ MAX_LINES 行。"""
    lines = []
    lines.append('对比 %s → %s' % (result['base'], result['to']))
    if not result['files']:
        lines.append('产品文件无改动（index.html / assets / api.php / api/）')
        if result['no_product_changes']:
            lines.append('改动仅涉及非产品路径：%s' % '、'.join(result['no_product_changes'][:4]))
        lines.append('需人工判断：本次改动未触及任何被引用的选择器/函数')
        lines.append('退出码：2')
        return lines

    lines.append('改动：' + '、'.join(result['files']))
    sugg = result['suggestions']
    if not sugg:
        lines.append('建议 0 个脚本')
        lines.append('需人工判断：改动行提取到的选择器/函数在索引里没有对应测试')
        if result.get('unresolved'):
            lines.append('未归属：' + '、'.join(result['unresolved'][:6]))
        lines.append('退出码：2')
        return lines

    lines.append('建议 %d 个脚本：' % len(sugg))
    shown = sugg[:MAX_SUGGEST_SHOWN]
    width = max([len(s['script']) for s in shown] + [12])
    for s in shown:
        first = s['via'][0] if s['via'] else ''
        lines.append('  %-*s ← %s' % (width, s['script'], first))
        if explain:
            for extra in s['via'][1:]:
                lines.append('  %-*s     %s' % (width, '', extra))
            if s.get('dropped'):
                lines.append('  %-*s     （另有 %d 个来源不在 --full 清单，已丢弃）'
                             % (width, '', s['dropped']))
    if len(sugg) > len(shown):
        lines.append('  …另有 %d 个，用 --json 查看完整清单' % (len(sugg) - len(shown)))

    if result['modules']:
        lines.append('模块建议：' + ' '.join('--module %s' % m for m in result['modules']))
    if result['no_module']:
        lines.append('按文件（无模块归属）：' + '、'.join(result['no_module'][:8]) +
                     ('…' if len(result['no_module']) > 8 else ''))
    if result.get('skipped_generic'):
        lines.append('已跳过通用状态类 %d 个（同改动已有具体键）：%s'
                     % (len(result['skipped_generic']),
                        '、'.join(result['skipped_generic'][:4])))
    if result.get('skipped_shared'):
        lines.append('已跳过跨模块共用类 %d 个（同改动已有具体键）：%s'
                     % (len(result['skipped_shared']),
                        '、'.join(result['skipped_shared'][:4])))
    if result.get('shared_fallback'):
        lines.append('共用类降权回退 %d 处（具体键无脚本可映射，已并回，防漏跑）：%s'
                     % (len(result['shared_fallback']),
                        '；'.join(result['shared_fallback'][:2])))
    if explain:
        if result.get('index_miss'):
            lines.append('索引外键 %d 个（历史选择器在当前索引里不存在）：%s'
                         % (len(result['index_miss']), '、'.join(result['index_miss'][:6])))
        if result.get('unresolved'):
            lines.append('无法静态归属：' + '、'.join(result['unresolved'][:6]))
    lines.append('退出码：%d' % result['code'])
    return lines[:MAX_LINES]


def main(argv=None):
    if hasattr(sys.stdout, 'reconfigure'):
        try:
            sys.stdout.reconfigure(encoding='utf-8', errors='replace')
        except (ValueError, OSError):
            pass

    ap = argparse.ArgumentParser(
        prog='impact.py',
        description='明序 · 影响面计算器：git diff → 两份索引 → 建议跑哪些 e2e')
    ap.add_argument('--base', default='HEAD',
                    help='对比基线，默认 HEAD（与工作区比）')
    ap.add_argument('--to', default=None,
                    help='对比目标提交；省略则对比工作区')
    ap.add_argument('--single', default=None,
                    help='等价于 --base <commit>~1 --to <commit>（回测用）')
    ap.add_argument('--json', action='store_true', help='机器可读输出')
    ap.add_argument('--explain', action='store_true', help='展开每条建议的全部来源')
    ap.add_argument('--owners', action='store_true',
                    help='只输出类归属三张表（源侧推导，不需要索引；与 --json 连用给全量）')
    ap.add_argument('--owners-ui-css', action='store_true',
                    help='--owners 的候选源额外纳入 assets/ui/*.css（阶段 4 批 H1 之后用；'
                         '默认不加，输出与扩源前逐字节一致）')
    args = ap.parse_args(argv)

    # --owners 走纯源码扫描，不依赖 contracts.json / PHP-CALLS.md，索引缺失也能出表。
    if args.owners:
        print(render_owners(build_class_owners(args.owners_ui_css), as_json=args.json))
        return 0

    base, to = args.base, args.to
    if args.single:
        base, to = args.single + '~1', args.single

    out = {
        'base': base, 'to': to or '工作区', 'code': 1,
        'files': [], 'suggestions': [], 'modules': [], 'no_module': [],
        'unresolved': [], 'index_miss': [], 'no_product_changes': [],
        'skipped_generic': [], 'skipped_shared': [], 'shared_hits': [],
        'shared_fallback': [], 'errors': [],
    }

    # --- 1. 索引可用性（含过期判据）
    contracts, c_head, c_problem = load_contracts()
    php, p_head, p_problem = load_php_index()
    problems = []
    if c_problem:
        problems.append(c_problem)
    else:
        problems += check_index('e2e/contracts.json', c_head, 'e2e/contracts.json')
    if p_problem:
        problems.append(p_problem)
    else:
        problems += check_index('docs/PHP-CALLS.md', p_head, 'docs/PHP-CALLS.md')

    py_set, php_set, modules, run_problem = load_full_scripts()
    if run_problem:
        problems.append(run_problem)

    if problems:
        out['errors'] = problems
        if args.json:
            print(json.dumps(out, ensure_ascii=False, indent=1))
        else:
            print('索引不可用，未做归属（不会自动重建）：')
            for p in problems:
                print('  · ' + p)
            print('退出码：1')
        return 1

    # --- 2. 改动行
    hunks, stats, diff_problem = collect_hunks(base, to)
    if diff_problem:
        out['errors'] = [diff_problem]
        if args.json:
            print(json.dumps(out, ensure_ascii=False, indent=1))
        else:
            print(diff_problem)
            print('退出码：1')
        return 1
    out['files'] = [fmt_stat(p, a, d) for p, a, d in stats]

    if not hunks:
        # 区分「没改产品文件」与「改了但提取不到」
        # core.quotepath=false：否则中文路径会被转义成 "docs/\351\230..." 直接打给用户
        rc, sout, _ = run_git(['-c', 'core.quotepath=false', 'diff', '--name-only']
                              + ([base, to] if to else [base]))
        others = [x for x in sout.splitlines() if x.strip()][:6]
        out['no_product_changes'] = others
        out['code'] = 2
        lines = render(out, args.explain)
        print(json.dumps(out, ensure_ascii=False, indent=1) if args.json else '\n'.join(lines))
        return 2

    # --- 3. 归属
    new_rev = Rev(to)          # to=None → 工作区
    old_rev = Rev(base)
    # 动态调用点的行号是索引生成时那一刻的行号，必须按索引 head 版本解析，
    # 否则行号漂移会定位到别的函数上。
    php_reader = Rev(p_head)
    known_funcs = set(php)
    known_actions = set()
    for node in php.values():
        known_actions |= node['actions']
    known_actions.add('status')            # api.php:17 的前置分支，不在 case 内

    action_to_py = build_action_to_py(py_set, known_actions)
    func_to_php = build_func_to_php(php_set, known_funcs)
    script_keys = build_script_keys(py_set)
    # contracts.json 里标了 generic 的通用状态类（.on / .done / .ok / .is-today …）。
    # 索引由 gen_contracts 自动判定，这里只消费标记，不写死名单。
    generic_keys = {k for k, v in (contracts.get('selectors') or {}).items()
                    if isinstance(v, dict) and v.get('generic')}
    # 跨模块共用的类只能从源码侧算（索引里根本没有 .card / .row 这类），见 build_class_owners。
    owner_table = build_class_owners()

    module_of = {}
    for mod, files in modules.items():
        for f in files:
            module_of.setdefault(f, mod)

    found = {}          # script -> {'via': [...], 'dropped': n, 'module': str|None}
    unresolved = []
    index_miss = []
    seen_keys = set()

    def add(script, via, dropped=0, module=None):
        rec = found.setdefault(script, {'via': [], 'dropped': 0, 'module': None})
        if via not in rec['via']:
            rec['via'].append(via)
        rec['dropped'] += dropped
        if module and not rec['module']:
            rec['module'] = module

    for h in hunks:
        path = h['path']
        is_front = path == 'index.html' or path.startswith('assets/')
        reader = new_rev if h['new_count'] > 0 else old_rev

        if is_front:
            keys = front_keys_for(h, reader, old_rev)
            if not keys:
                unresolved.append('%s:%d（未提取到选择器）'
                                  % (path, h['new_start'] or h['old_start']))
                continue
            keys = prefer_specific(keys, generic_keys, out['skipped_generic'])
            keys = prefer_shared(
                keys, owner_table, out['shared_hits'], out['skipped_shared'],
                mappable=lambda k: key_has_script(k[0], k[1], contracts, script_keys, py_set),
                fallbacks=out['shared_fallback'],
                where='%s:%d' % (path, h['new_start'] or h['old_start']))
            for key, table, loc in keys:
                if (key, table) in seen_keys:
                    continue
                seen_keys.add((key, table))
                entry = contracts.get(table, {}).get(key)
                tests = list(entry.get('tests') or []) if entry else []
                if not entry:
                    index_miss.append(key)
                for extra in script_keys.get(key, []):
                    if extra not in tests:
                        tests.append(extra)
                if not tests:
                    index_miss.append(key + '(无引用)')
                    continue
                for script in tests:
                    if script in py_set:
                        add(script, '%s（%s）' % (key, loc), module=module_of.get(script))
                    else:
                        add(script, '%s（%s）' % (key, loc), dropped=1,
                            module=module_of.get(script))
        else:
            lines = reader.lines(path)
            if not lines:
                unresolved.append('%s（版本内无此文件）' % path)
                continue
            if h['new_count'] > 0:
                start, count = h['new_start'], h['new_count']
            else:
                start, count = h['old_start'], h['old_count']
            idx = max(0, min(start, len(lines)) - 1)
            if line_in_comment(lines, idx, path, reader.mask(path)):
                continue                          # 改的是注释，不影响运行
            fn, fl = func_at(lines, idx)
            if fn:
                acts, trace = resolve_actions(fn, php, php_reader)
                if not acts:
                    unresolved.append('%s: %s（无 action 可上溯）' % (path, fn))
                for act in sorted(acts):
                    for script in action_to_py.get(act, []):
                        add(script, '%s: %s → action %s' % (path, fn, act),
                            module=module_of.get(script))
                for script in func_to_php.get(fn, []):
                    add(script, '%s: %s（%s）' % (path, fn, 'test-php 直接调用'))
            else:
                act, al = action_at(lines, idx)
                if act:
                    for script in action_to_py.get(act, []):
                        add(script, '%s:%d → action %s' % (path, al, act),
                            module=module_of.get(script))
                else:
                    unresolved.append('%s:%d（不在任何函数/case 内）' % (path, start))

    # 只保留 --full 真会跑的脚本
    suggestions = []
    for script in sorted(found):
        if script not in py_set and script not in php_set:
            continue
        rec = found[script]
        suggestions.append({
            'script': script,
            'via': rec['via'],
            'dropped': rec['dropped'],
            'module': module_of.get(script),
        })
    # 有非 allowed 的脚本被丢光时，明确说一声
    orphan = [s for s in sorted(found) if s not in py_set and s not in php_set]

    out['suggestions'] = suggestions
    out['modules'] = sorted({s['module'] for s in suggestions if s['module']})
    out['no_module'] = sorted(s['script'] for s in suggestions if not s['module'])
    out['unresolved'] = unresolved
    out['index_miss'] = index_miss
    out['code'] = 0 if suggestions else 2
    if orphan:
        out['dropped_scripts'] = orphan

    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print('\n'.join(render(out, args.explain)))
    return out['code']


if __name__ == '__main__':
    sys.exit(main())
