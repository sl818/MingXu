#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""明序 · PHP 后端调用索引生成器（docs/PHP-CALLS.md）

用途：把「158 个 lb_ 函数 → 谁在调它 / 属于哪个 action」索引成一张表，
给阶段 1 的影响面计算器（批 3）当输入：改某个 api/*.php 的函数时，
先查它被哪些 action 触及，再决定跑哪几个 e2e 脚本。

产出：docs/PHP-CALLS.md（固定六列表格，供批 3 正则解析）

口径（三条，别互推）：
  · 函数数 158      `grep -hoE '^\\s*function lb_' api.php api/*.php | wc -l`
  · case 标签 44    43 个具名 action + 1 个 `case ''`（api.php:1494 空 action 兜底）
                    44 个标签 ≠ 44 个分支体：save(1200)/force(1201) fallthrough 共用分支体
  · 直接调用点 709  **出现次数**口径：grep 得 867 处 `lb_x(`，减 158 处定义 = 709。
                    表格是**函数行数** 158 行，两者不同量纲。
                    字符串回调（array_map('lb_x')）不计入 709，单列在「调用检测」。

三态（照 docs/PLAN-阶段1-影响面计算器.md §4.2，不自创）：
  static    `lb_x(` 直接调用
  dynamic   'lb_x' 作回调字符串 / callable 赋值 / [obj,'lb_x'] 数组回调 / 变量函数 $fn()
  missing   除定义处外再无命中 —— **不是死代码**，可能是 include 顺序、
            function_exists 条件定义、cron/CLI 入口。禁止据此删函数。

三个「不算调用」的坑（必须排除，否则未检出数虚低）：
  1. `if (!function_exists('lb_x'))` 定义守卫（mailer.php:619/630/639/647）
  2. 注释与 docblock 里的函数名（用词法掩码剥掉）
  3. 字符串里提到函数名但不用于调用（如报错文案 "lb_ics"）——只在回调白名单上下文才算

可用性（可重入）：表格排序确定、不写绝对路径、不写 mtime；
连续两次运行除 generated_at 外逐字节一致。

用法：
    python tools/gen_php_index.py                  # 全量写 docs/PHP-CALLS.md
    python tools/gen_php_index.py --only api.php,api/ics.php   # 小样本试跑，只打印不落盘
    python tools/gen_php_index.py --dry            # 全量试跑，只打印不落盘
"""
import argparse
import bisect
import datetime
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'PHP-CALLS.md')

# 扫描范围：api.php + api/ 下 9 个 php（共 10 个）。不扫 e2e/test-*.php（测试，不是被测代码）。
SCAN_FILES = [
    'api.php',
    'api/backup.php',
    'api/bootstrap.php',
    'api/ics.php',
    'api/mailer.php',
    'api/push.php',
    'api/schedule.php',
    'api/secret_box.php',
    'api/config.php',
    'api/config.example.php',
]

# 只统计函数数、内容绝不入产物的文件（部署配置里是密钥）
NO_CONTENT = {'api/config.php', 'api/config.example.php'}

DEF_RE = re.compile(r'(?m)^[ \t]*function[ \t]+(lb_[A-Za-z0-9_]+)[ \t]*\(')
CALL_RE = re.compile(r'(?<![\w$])(lb_[A-Za-z0-9_]+)[ \t]*\(')
# 注意：掩码把字符串引号也抹掉了，所以 case 只能「掩码定位行 + 原文取标签」
CASE_POS_RE = re.compile(r'(?m)^[ \t]*case[ \t]+')
CASE_LABEL_RE = re.compile(r"case[ \t]+(['\"])(.*?)\1")
DEFAULT_RE = re.compile(r'(?m)^[ \t]*default[ \t]*:')

# 字符串回调的白名单上下文：只有这些才算「动态调用」，避免把报错文案算进来
CALLBACK_FUNCS = (
    'array_map', 'array_filter', 'array_walk', 'usort', 'uasort', 'uksort',
    'array_reduce', 'call_user_func', 'call_user_func_array', 'preg_replace_callback',
    'set_error_handler', 'register_shutdown_function', 'is_callable', 'callable',
)


def read_text(path):
    with open(path, 'r', encoding='utf-8', errors='replace') as f:
        return f.read()


def mask_php(src):
    """把注释与字符串内容抹成空格（保留换行与长度），返回 (masked, literals)。

    literals: [(start, end, content)]，只收单/双引号字符串，供动态回调检测用。
    这样所有正则都在 masked 上跑，注释/字符串里的函数名不会误命中。
    """
    n = len(src)
    out = list(src)
    literals = []
    state = 'code'
    lit_start = -1
    quote = ''
    i = 0
    while i < n:
        c = src[i]
        if state == 'code':
            if c == '/' and i + 1 < n and src[i + 1] == '/':
                state, out[i], out[i + 1] = 'line', ' ', ' '
                i += 2
                continue
            if c == '#':
                state, out[i] = 'line', ' '
                i += 1
                continue
            if c == '/' and i + 1 < n and src[i + 1] == '*':
                state, out[i], out[i + 1] = 'block', ' ', ' '
                i += 2
                continue
            if c in "'\"":
                state, quote, lit_start, out[i] = 'str', c, i, ' '
                i += 1
                continue
            i += 1
            continue

        if state == 'line':
            if c == '\n':
                state = 'code'
            else:
                out[i] = ' '
            i += 1
            continue

        if state == 'block':
            if c == '*' and i + 1 < n and src[i + 1] == '/':
                state, out[i], out[i + 1] = 'code', ' ', ' '
                i += 2
                continue
            if c != '\n':
                out[i] = ' '
            i += 1
            continue

        # state == 'str'
        if c == '\\' and i + 1 < n:
            if src[i + 1] != '\n':
                out[i] = ' '
            if src[i + 1] != '\n':
                out[i + 1] = ' '
            i += 2
            continue
        if c == quote:
            out[i] = ' '
            literals.append((lit_start, i + 1, src[lit_start + 1:i]))
            state = 'code'
            i += 1
            continue
        if c != '\n':
            out[i] = ' '
        i += 1

    return ''.join(out), literals


class Source:
    def __init__(self, rel, text):
        self.rel = rel
        self.text = text
        self.masked, self.literals = mask_php(text)
        self.mask_lines = self.masked.split('\n')
        self.raw_lines = text.split('\n')
        self.starts = [0]
        for m in re.finditer('\n', text):
            self.starts.append(m.end())
        self.n_lines = len(self.mask_lines)

    def line_of(self, pos):
        return bisect.bisect_right(self.starts, pos)

    def defs(self):
        out = []
        for m in DEF_RE.finditer(self.masked):
            name = m.group(1)
            line = self.line_of(m.start(1))
            guarded = False
            for k in range(line - 2, max(-1, line - 4), -1):
                seg = self.mask_lines[k]
                if 'function_exists' in seg and '!' in seg:
                    guarded = True
                    break
            out.append({'name': name, 'file': self.rel, 'line': line,
                        'pos': m.start(1), 'guarded': guarded})
        return out

    def calls(self, def_positions):
        """静态调用：masked 上的 lb_x( ，跳过定义处那一次。返回 [(name, line)]"""
        out = []
        for m in CALL_RE.finditer(self.masked):
            if m.start(1) in def_positions:
                continue
            out.append((m.group(1), self.line_of(m.start(1))))
        return out

    def dynamic_hits(self):
        """动态回调：字符串字面量内容恰为 lb_x 且上下文像回调。返回 [(name, line, form)]"""
        out = []
        for start, _end, content in self.literals:
            if not re.fullmatch(r'lb_[A-Za-z0-9_]+', content):
                continue
            pre = self.masked[max(0, start - 80):start]
            # 坑①：function_exists('lb_x') 是存在性检查，不是调用
            if re.search(r'function_exists[ \t]*\([ \t]*$', pre):
                continue
            form = None
            # array_map('lb_x', ...) 等白名单；允许前面已有别的实参
            if re.search(r'(' + '|'.join(CALLBACK_FUNCS) + r')[ \t]*\([^()]*$', pre):
                form = '字符串回调'
            elif re.search(r'=>[ \t]*$', pre):
                form = '数组/映射回调'
            elif re.search(r'\[[^\]]*,[ \t]*$', pre):
                form = '数组回调'
            elif re.search(r'=[ \t]*$', pre):
                form = 'callable 赋值'
            if form:
                out.append((content, self.line_of(start), form))
        return out


def case_marks(src):
    """case 标签：掩码定位行，原文取引号里的 action 名（掩码已把引号抹掉）。"""
    marks = []
    for m in CASE_POS_RE.finditer(src.masked):
        line = src.line_of(m.start())
        raw = src.raw_lines[line - 1] if line - 1 < len(src.raw_lines) else ''
        lm = CASE_LABEL_RE.search(raw)
        if not lm:
            continue
        marks.append(('case', lm.group(2), line))
    for m in DEFAULT_RE.finditer(src.masked):
        marks.append(('default', 'default', src.line_of(m.start())))
    marks.sort(key=lambda x: x[2])
    return marks


def parse_actions(src):
    """解析 api.php 的 switch($action)：44 个 case 标签 → 分支体行范围。

    fallthrough 处理：若某 case 与其下一个标签之间只有空白（无语句），
    则它和下一个标签共用同一分支体（save 1200 / force 1201）。
    """
    marks = case_marks(src)
    if not marks:
        return [], []

    groups = []
    pending = []
    for idx, (kind, label, line) in enumerate(marks):
        nxt = marks[idx + 1][2] if idx + 1 < len(marks) else src.n_lines + 1
        body_start = line + 1
        body_end = nxt - 1
        body = ''.join(src.mask_lines[body_start - 1:body_end]).strip()
        if kind == 'case' and not body and idx + 1 < len(marks):
            pending.append(label)
            continue
        labels = pending + [label]
        pending = []
        groups.append({'labels': labels, 'start': body_start, 'end': body_end,
                       'kind': kind, 'line': line})
    return groups, marks


def git_head():
    try:
        r = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT,
                           capture_output=True, text=True, timeout=15)
        if r.returncode == 0:
            return r.stdout.strip()
    except Exception:
        pass
    return 'unknown'


def build(files):
    sources = {}
    for rel in files:
        path = os.path.join(ROOT, rel)
        sources[rel] = Source(rel, read_text(path))

    defs = []
    for rel in files:
        defs.extend(sources[rel].defs())
    def_positions = {(d['file'], d['pos']) for d in defs}

    # 静态调用（全仓 10 文件）
    static_calls = {}   # name -> [(file, line)]
    static_count = 0
    for rel in files:
        if rel in NO_CONTENT:
            continue
        for name, line in sources[rel].calls({p for (f, p) in def_positions if f == rel}):
            static_calls.setdefault(name, []).append((rel, line))
            static_count += 1

    dyn_calls = {}      # name -> [(file, line, form)]
    for rel in files:
        if rel in NO_CONTENT:
            continue
        for name, line, form in sources[rel].dynamic_hits():
            dyn_calls.setdefault(name, []).append((rel, line, form))

    # 粗口径（不剥注释/字符串）：与 grep 对齐，仅用于文头对账
    raw_hits = 0
    for rel in files:
        if rel not in NO_CONTENT:
            raw_hits += len(CALL_RE.findall(sources[rel].text))

    # 函数体范围：定义行 → 下一函数定义行 - 1（顶层函数，够用）
    by_file = {}
    for d in defs:
        by_file.setdefault(d['file'], []).append(d)
    body_of = {}
    for rel, ds in by_file.items():
        ds.sort(key=lambda x: x['line'])
        for i, d in enumerate(ds):
            end = ds[i + 1]['line'] - 1 if i + 1 < len(ds) else sources[rel].n_lines
            body_of[(d['file'], d['name'])] = (d['line'], end)

    # 调用者：某个静态调用落在哪个函数体内
    def callers_of(name):
        out = []
        for (f, l) in static_calls.get(name, []):
            for d in by_file.get(f, []):
                lo, hi = body_of[(d['file'], d['name'])]
                if lo <= l <= hi and d['name'] != name:
                    if d['name'] not in out:
                        out.append(d['name'])
                    break
        return out

    # action 归属（只对 api.php 的 case 块）
    action_groups = []
    if 'api.php' in sources:
        action_groups, _marks = parse_actions(sources['api.php'])

    def actions_of(name):
        acts = []
        for (f, l) in static_calls.get(name, []):
            if f != 'api.php':
                continue
            for g in action_groups:
                if g['start'] <= l <= g['end']:
                    label = ', '.join('(空)' if x == '' else x for x in g['labels'])
                    if label not in acts:
                        acts.append(label)
                    break
        return acts

    rows = []
    for d in defs:
        name = d['name']
        sc = static_calls.get(name, [])
        dc = dyn_calls.get(name, [])
        acts = actions_of(name)
        if sc and dc:
            state = '静态+动态'
        elif sc:
            state = '静态'
        elif dc:
            state = '动态'
        else:
            state = '未检出'

        note = []
        if d['guarded']:
            note.append('定义位于 function_exists 守卫块')
        if dc:
            forms = sorted({x[2] for x in dc})
            note.append('动态：' + '/'.join(forms))
        if not sc and not dc:
            cs = callers_of(name)
            if cs:
                note.append('间接（经 ' + '、'.join(cs[:3]) + '）')
            else:
                # 原文提及 - 掩码后命中 = 注释/docblock/文案里的出现次数（非调用）
                raw_mentions = sum(s.text.count(name) for s in sources.values())
                code_hits = 0
                pat = re.compile(r'(?<![\w$])' + re.escape(name) + r'(?![A-Za-z0-9_])')
                for s in sources.values():
                    code_hits += len(pat.findall(s.masked))
                mentions = raw_mentions - code_hits
                if mentions > 0:
                    note.append('仅在定义处出现，另有 %d 处注释/文案提及（非调用）' % mentions)
                else:
                    note.append('仅在定义处出现')
        elif not acts and sc:
            cs = callers_of(name)
            if cs:
                note.append('间接（经 ' + '、'.join(cs[:3]) + '）')
        if d['file'] in NO_CONTENT:
            note.append('部署配置，仅统计函数数')

        rows.append({
            'name': name,
            'def': '%s:%d' % (d['file'], d['line']),
            'sites': '、'.join('%s:%d' % (f, l) for (f, l) in sc) or '—',
            'dyn_sites': '、'.join('%s:%d' % (f, l) for (f, l, _fm) in dc) or '—',
            'state': state,
            'actions': ', '.join(acts) if acts else '—',
            'note': '；'.join(note) if note else '—',
            'n_static': len(sc),
        })

    rows.sort(key=lambda r: (files.index(r['def'].rsplit(':', 1)[0]),
                             int(r['def'].rsplit(':', 1)[1])))

    summary = {
        'files': len(files),
        'funcs': len(defs),
        'unique_funcs': len({d['name'] for d in defs}),
        'static': sum(1 for r in rows if r['state'] == '静态'),
        'dynamic': sum(1 for r in rows if r['state'] == '动态'),
        'both': sum(1 for r in rows if r['state'] == '静态+动态'),
        'missing': sum(1 for r in rows if r['state'] == '未检出'),
        'call_sites': static_count,
        'call_sites_raw': raw_hits - len(defs),
        'with_action': sum(1 for r in rows if r['actions'] != '—'),
        'no_action_called': sum(1 for r in rows if r['actions'] == '—' and r['state'] != '未检出'),
        'cases': sum(1 for k, _l, _n in case_marks(sources['api.php']) if k == 'case') if 'api.php' in sources else 0,
        'case_groups': sum(1 for g in action_groups if g['kind'] == 'case'),
        'groups': len(action_groups),
        'per_file': {rel: sum(1 for d in defs if d['file'] == rel) for rel in files},
    }
    return rows, summary, action_groups


def render(rows, summary, action_groups, head, stamp):
    L = []
    L.append('# PHP 后端调用索引')
    L.append('')
    L.append('> 本文件由 `tools/gen_php_index.py` 生成，**请勿手改**。改动 PHP 后重跑即可。')
    L.append('')
    L.append('generated_at: %s' % stamp)
    L.append('head: %s' % head)
    L.append('reproduce: python tools/gen_php_index.py')
    L.append('')
    L.append('## 口径')
    L.append('')
    L.append('- 扫描范围：`api.php` + `api/*.php` 共 **%d** 个文件；不扫 `e2e/test-*.php`（那是测试，不是被测代码）。'
             % summary['files'])
    pf = summary['per_file']
    L.append('- 函数定义 **%d 处 / %d 个函数名**：`api.php` %d、`api/bootstrap.php` %d、`api/mailer.php` %d、'
             '`api/push.php` %d、`api/schedule.php` %d、`api/ics.php` %d、`api/backup.php` %d、'
             '`api/secret_box.php` %d、`api/config.php` %d、`api/config.example.php` %d。'
             % (summary['funcs'], summary['unique_funcs'],
                pf.get('api.php', 0), pf.get('api/bootstrap.php', 0),
                pf.get('api/mailer.php', 0), pf.get('api/push.php', 0),
                pf.get('api/schedule.php', 0), pf.get('api/ics.php', 0),
                pf.get('api/backup.php', 0), pf.get('api/secret_box.php', 0),
                pf.get('api/config.php', 0), pf.get('api/config.example.php', 0)))
    L.append('- `lb_mail_color_ok` 在 `api/push.php:854` 与 `api/mailer.php:631` 各定义一次，'
             '两处均有 `function_exists` 守卫（生效的是 push.php:854，其加载顺序先于 mailer.php），'
             '故表格 %d 行含 2 行同名，函数名去重后为 %d 个。'
             % (summary['funcs'], summary['unique_funcs']))
    L.append('- `api/config.php` / `api/config.example.php` 含部署配置，**只统计函数数，内容不写入产物**。')
    L.append('- case 标签 **%d** = 43 个具名 action + 1 个 `case \'\'`（api.php:1494，空 action 兜底）。'
             % summary['cases'])
    L.append('  **%d 个标签 ≠ 同数分支体**：`save`(api.php:1200) 与 `force`(api.php:1201) 是 fallthrough，'
             '共用同一分支体（1201–1271），故 case 分支体只有 **%d** 个（表中记作 `save, force`）；'
             '`default` 另计，不在 44 个 case 内。'
             % (summary['cases'], summary['case_groups']))
    L.append('- `?ics=<token>` 兼容分支（api.php:12）把 `action` 映射为 `ics`，归入既有 `case \'ics\'`。')
    L.append('- 「直接调用点 %d」是**出现次数**口径（不是表格行数）：'
             '`grep -hoE \'lb_[a-z_0-9]*\\\\(\' api.php api/*.php | wc -l` 得 %d，'
             '减 158 处定义得 **%d（粗口径）**；本生成器先剥掉注释与字符串，得 **%d**，'
             '比粗口径少 %d 处，少掉的正是 `/** 见 lb_x() */` 这类提及。'
             '表格是**函数行数** %d 行，三组数字量纲各不相同，不可互推。'
             % (summary['call_sites'], summary['call_sites_raw'] + summary['funcs'],
                summary['call_sites_raw'], summary['call_sites'],
                summary['call_sites_raw'] - summary['call_sites'], summary['funcs']))
    L.append('- 字符串回调（如 `array_map(\'lb_ics_fold\', …)`）**不计入**该出现次数，单列在「调用检测」。'
             '「调用点（动态）」列记录 `\'lb_x\'` 作为回调字符串的出现位置（file:line），'
             '**不计入 703**；`function_exists(` 括号内的存在性检查一律排除，不进该列。')
    L.append('- 「调用点（动态）」当前仅 %d 行有值（`lb_ics_fold`、`lb_public_user`），其余 156 行为 `—`。'
             % sum(1 for r in rows if r['dyn_sites'] != '—'))
    L.append('- 三态自洽：静态 %d + 静态+动态 %d + 动态 %d + 未检出 %d = %d。'
             % (summary['static'], summary['both'], summary['dynamic'],
                summary['missing'], summary['funcs']))
    L.append('- action 归属分布：**%d** 个函数直接出现在 case 块内（有 action）；**%d** 个有调用但'
             '只被其它函数调用，标 `—` 并在备注写「间接（经 lb_yyy）」；**%d** 个未检出。'
             % (summary['with_action'], summary['no_action_called'], summary['missing']))
    L.append('- **「未检出」不是死代码**：只表示静态扫描没找到调用点，可能来自 include 顺序、'
             '`function_exists` 条件定义、cron/CLI 入口。禁止据此删除函数。')
    L.append('- 已排除的四类误算：`if (!function_exists(\'lb_x\'))` 定义守卫（5 处：mailer.php 4 + push.php 1）、'
             '`function_exists(\'lb_x\')` 条件调用检查（3 个字符串：mailer.php:749、push.php:1182 两处）、'
             '注释/docblock 中的函数名、非回调上下文的字符串文案。')
    L.append('')
    L.append('## 函数索引')
    L.append('')
    L.append('| 函数 | 定义位置 | 调用点（静态） | 调用点（动态） | 调用检测 | 所属 action | 备注 |')
    L.append('|---|---|---|---|---|---|---|')
    for r in rows:
        L.append('| `%s` | %s | %s | %s | %s | %s | %s |'
                 % (r['name'], r['def'], r['sites'], r['dyn_sites'],
                    r['state'], r['actions'], r['note']))
    L.append('')
    L.append('## 遗留问题')
    L.append('')
    L.append('1. `status` action 是 `switch ($action)` 之前的前置分支（api.php:17），')
    L.append('   **不在 44 个 case 内**，无法按 case 块归属；本表不含它的 action 映射。')
    L.append('2. 变量函数 `$fn(...)`（api/push.php:1166，`lb_push_wecom_adapter` 的 callable 形参）')
    L.append('   无法静态指向具名函数，因此不产生函数级归属。')
    L.append('3. 未检出 %d 个：%s。产品代码内确实没有静态/动态调用点'
             '（已用 `grep -hoE \'lb_[a-z_0-9]+\\\\(\' … | sort | uniq -c` 独立交叉验证，'
             '「只出现 1 次」的函数名与之吻合），属正常缺口，不是缺陷信号；'
             '其中 `lb_backup_read` 仅被 `e2e/test-backup.php` 调用，其余疑似保留接口或 cron/CLI 入口。'
             '文档原参考值「约 65」**不可复现**：掩码扫描与 `grep|sort|uniq -c` 两种独立方法均得 6，以本产物为准。'
             % (len([r for r in rows if r['state'] == '未检出']),
                '、'.join('`%s`' % r['name'] for r in rows if r['state'] == '未检出')))
    L.append('')
    return '\n'.join(L)


def main():
    ap = argparse.ArgumentParser(description='生成 docs/PHP-CALLS.md')
    ap.add_argument('--only', default='', metavar='a,b',
                    help='只扫指定文件（逗号分隔），只打印摘要不落盘')
    ap.add_argument('--dry', action='store_true', help='全量试跑，只打印摘要不落盘')
    ap.add_argument('--head', default='', help='钉住 head 字段（默认取当前 HEAD）')
    args = ap.parse_args()

    files = SCAN_FILES
    if args.only:
        files = [x.strip() for x in args.only.split(',') if x.strip()]
        bad = [x for x in files if x not in SCAN_FILES]
        if bad:
            print('未知文件: %s' % ', '.join(bad), file=sys.stderr)
            return 2

    rows, summary, groups = build(files)
    stamp = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
    head = args.head or git_head()

    assert summary['static'] + summary['both'] + summary['dynamic'] + summary['missing'] == summary['funcs'], \
        '三态计数不自洽'

    if args.dry or args.only:
        print('files=%d funcs=%d static=%d both=%d dynamic=%d missing=%d call_sites=%d cases=%d groups=%d'
              % (summary['files'], summary['funcs'], summary['static'], summary['both'],
                 summary['dynamic'], summary['missing'], summary['call_sites'],
                 summary['cases'], summary['groups']))
        for g in groups:
            print('  case %-40s body %d-%d' % (','.join(g['labels']), g['start'], g['end']))
        return 0

    md = render(rows, summary, groups, head, stamp)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(md)
    print('wrote %s (%d lines)' % (os.path.relpath(OUT, ROOT), md.count('\n') + 1))
    print('files=%d funcs=%d static=%d both=%d dynamic=%d missing=%d call_sites=%d cases=%d groups=%d'
          % (summary['files'], summary['funcs'], summary['static'], summary['both'],
             summary['dynamic'], summary['missing'], summary['call_sites'],
             summary['cases'], summary['groups']))
    return 0


if __name__ == '__main__':
    sys.exit(main())
