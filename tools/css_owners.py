#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CSS 类归属与搬运层叠判定（阶段 4 批 H1/H2 收编版）。

只读、纯标准库。H1 期间这套逻辑散在 %TEMP% 的 h1_analyze.py / h1_risk.py 里，
本文件收编并补上 H1 交付 2 的两条修正。

用法（解释器必须写完整路径，PATH 上那套没有 playwright）：
    python tools/css_owners.py                 三问 + 规则分类 + 不动点 + 阻塞清单（人读）
    python tools/css_owners.py --json          同上，机器可读
    python tools/css_owners.py --colors        统计 assets/ui/task.css 的硬编码色值
    python tools/css_owners.py --selfcheck     与 tools/impact.py --owners 对账（口径一致性）

退出码：0 = 正常；1 = 用法或数据错误（不设 impact.py 的 2）。

口径说明
--------
· **归属**复用 `tools/impact.py`（批 C 建）：直接 import 它的正则、语料与模块划分，
  并调用 `build_class_owners()` 拿到 app.css 口径；再把候选源扩展到
  `assets/app.css` + `assets/ui/*.css`（H1 搬走后有 76 个类只存在于 task.css，
  只扫 app.css 会漏）。扩展只改「候选集合」，引用模块的判定逻辑一行不动。
· **层叠倒置判定**：把规则从 app.css 搬进 task.css 后，它与「原本排在它后面的
  app.css 留存规则」的相对顺序会反转。顺序只在
  **特异性相等 + 同一属性 + 重要性相同 + 命中同一元素** 时改变胜者。
  「命中同一元素」用两条判据近似：① 两条选择器共享类令牌；② 留存规则的选择器
  **不含任何类令牌**（H1 交付 2 补的修正，28 条 `:focus-visible` 就是它抓出来的）。
  两条都不满足的组合静态不可判定，只能靠像素/计算样式判据兜底。
· task.css 内部规则与被搬规则的相对顺序由搬运器保持，**不参与**倒置判定。
"""
from __future__ import annotations

import argparse
import glob
import io
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import impact  # noqa: E402  （顶层只有常量与 def，import 无副作用）

APP_CSS = os.path.join(ROOT, 'assets', 'app.css')
UI_DIR = os.path.join(ROOT, 'assets', 'ui')
TASK_CSS = os.path.join(UI_DIR, 'task.css')

RE_CLASS = re.compile(r'\.([A-Za-z_][\w-]*)')
RE_ID = re.compile(r'#([A-Za-z_][\w-]*)')
RE_ATTR = re.compile(r'\[[^\]]*\]')
RE_PROP = re.compile(r'([-A-Za-z]+)\s*:')
RE_STRICT_COLOR = re.compile(r'#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(')
RE_COLOR_MIX = re.compile(r'\bcolor-mix\s*\(')

PSEUDO_ELEMENTS = ('::before', '::after', '::placeholder', '::selection',
                   '::marker', '::first-line', '::first-letter', '::backdrop')
COMBINATORS = ' >+~'


class DataError(Exception):
    """数据或用法错误（退出码 1）。"""


def read(path):
    with io.open(path, encoding='utf-8', errors='replace') as fh:
        return fh.read()


# ---------------------------------------------------------------- CSS 解析
def parse_css(text):
    """带字符偏移的 CSS 解析。返回 (rules, atblocks)。

    rule = {prelude, decls, start, end, line, at_stack}
      start/end 为字符偏移（end 为右花括号之后），line 为选择器首行。
    """
    rules, atblocks = [], []
    stack = []
    buf, buf_start, buf_line = [], None, None
    decl = []
    i, n = 0, len(text)
    line = 1
    in_comment = False
    in_str = None
    in_str_to = None          # 字符串内容写回哪个缓冲（prelude / 声明）

    def _sink():
        return decl if in_str_to == 'decl' else buf

    while i < n:
        ch = text[i]
        if ch == '\n':
            line += 1
        if in_comment:
            if ch == '*' and i + 1 < n and text[i + 1] == '/':
                in_comment = False
                i += 2
                continue
            i += 1
            continue
        if in_str:
            if ch == '\\' and i + 1 < n:
                _sink().append(ch)
                _sink().append(text[i + 1])
                i += 2
                continue
            if ch == in_str:
                in_str = None
            _sink().append(ch)
            i += 1
            continue
        if ch == '/' and i + 1 < n and text[i + 1] == '*':
            in_comment = True
            i += 2
            continue
        if ch in '"\'':
            in_str = ch
            in_str_to = 'decl' if (stack and stack[-1]['kind'] == 'rule') else 'buf'
            _sink().append(ch)
            i += 1
            continue
        if ch == '{':
            prelude = ''.join(buf).strip()
            if buf_start is None:
                buf_start = i
                buf_line = line
            buf = []
            at_stack = [d['prelude'] for d in stack if d['kind'] == 'at']
            stack.append({'kind': 'at' if prelude.startswith('@') else 'rule',
                          'prelude': prelude, 'start': buf_start, 'line': buf_line,
                          'at_stack': at_stack, 'decls': []})
            buf_start = buf_line = None
            i += 1
            continue
        if ch == '}':
            if decl and stack and stack[-1]['kind'] == 'rule':
                s = ''.join(decl).strip()
                if s:
                    stack[-1]['decls'].append(s)
            decl = []
            if stack:
                node = stack.pop()
                node['end'] = i + 1
                (atblocks if node['kind'] == 'at' else rules).append(node)
            buf_start = buf_line = None
            i += 1
            continue
        if ch == ';':
            if stack and stack[-1]['kind'] == 'rule':
                decl.append(ch)
                s = ''.join(decl).strip()
                if s:
                    stack[-1]['decls'].append(s)
                decl = []
            else:
                buf.append(ch)
                buf = []
                buf_start = buf_line = None
            i += 1
            continue
        if not stack or stack[-1]['kind'] == 'at':
            if buf_start is None and not ch.isspace():
                buf_start = i
                buf_line = line
            buf.append(ch)
        else:
            decl.append(ch)
        i += 1
    return rules, atblocks


def sel_classes(sel):
    s = RE_ATTR.sub('[]', sel)
    s = re.sub(r'"[^"]*"|\'[^\']*\'', '', s)
    return [t for t in RE_CLASS.findall(s)
            if len(t) >= 2 and t not in impact.EXT_TOKENS]


def split_parts(sel):
    parts, depth, cur, q = [], 0, [], None
    for ch in sel:
        if q:
            cur.append(ch)
            if ch == q:
                q = None
            continue
        if ch in '"\'':
            q = ch
            cur.append(ch)
            continue
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(''.join(cur).strip())
            cur = []
            continue
        cur.append(ch)
    if ''.join(cur).strip():
        parts.append(''.join(cur).strip())
    return [p for p in parts if p]


def rightmost(part):
    s = part.strip()
    depth = 0
    for i in range(len(s) - 1, -1, -1):
        ch = s[i]
        if ch in ')]':
            depth += 1
        elif ch in '([':
            depth -= 1
        elif depth == 0 and ch in COMBINATORS:
            return s[i + 1:].strip()
    return s


def specificity(part):
    """整条选择器的 (id, class, element)。"""
    s = part
    ids = len(re.findall(r'#[A-Za-z_][\w-]*', s))
    s = re.sub(r'#[A-Za-z_][\w-]*', ' ', s)
    cls = len(re.findall(r'\.[A-Za-z_][\w-]*', s))
    cls += len(re.findall(r'\[[^\]]*\]', s))
    cls += len(re.findall(r'(?<!:):[A-Za-z-]+', s))
    s = re.sub(r'\.[A-Za-z_][\w-]*', ' ', s)
    s = re.sub(r'\[[^\]]*\]', ' ', s)
    s = re.sub(r'(?<!:):[A-Za-z-]+', ' ', s)
    els = len(re.findall(r'(?<![\w-])[A-Za-z][\w-]*', s))
    return (ids, cls, els)


def tag_of(compound):
    """右侧复合里的元素名与伪元素。"""
    s = compound
    pe = ''
    for p in PSEUDO_ELEMENTS:
        if p in s:
            pe = p
            s = s.replace(p, ' ')
            break
    s = re.sub(r'#[A-Za-z_][\w-]*', ' ', s)
    s = re.sub(r'\.[A-Za-z_][\w-]*', ' ', s)
    s = re.sub(r'\[[^\]]*\]', ' ', s)
    s = re.sub(r'(?<!:):[A-Za-z-]+', ' ', s)
    m = re.findall(r'(?<![\w-])[A-Za-z][\w-]*', s)
    return (m[0].lower() if m else ''), pe


def decl_map(decls):
    """属性 -> 是否 !important（同名多条取最后一次）。"""
    out = {}
    for d in decls:
        d = d.strip().rstrip(';')
        if not d or ':' not in d:
            continue
        name, val = d.split(':', 1)
        out[name.strip().lower()] = '!important' in val
    return out


# ---------------------------------------------------------------- 归属
def load_owners():
    """复用 impact.py 的归属口径，候选源扩展到 app.css + assets/ui/*.css。"""
    base = impact.build_class_owners()          # app.css 口径（与 --owners --json 一致）
    cands = set(base['candidates'])
    owners = {t: set(m) for t, m in base['owners'].items()}

    extra_src = sorted(glob.glob(os.path.join(UI_DIR, '*.css')))
    extra = set()
    for p in extra_src:
        css = impact.RE_CSS_COMMENT.sub('', read(p))
        extra |= {t for t in impact.RE_OWNER_TAG.findall(css) if len(t) >= 2}
    new = extra - cands
    if new:
        corpus = [('main', os.path.join(ROOT, 'index.html'))]
        if os.path.isdir(UI_DIR):
            for f in sorted(os.listdir(UI_DIR)):
                if f.endswith('.js'):
                    corpus.append((f[:-3], os.path.join(UI_DIR, f)))
        corpus += impact.OWNER_INFRA
        for mod, path in corpus:
            toks = set(impact.RE_OWNER_TOKEN.findall(read(path)))
            for t in new & toks:
                owners.setdefault(t, set()).add(mod)
    cands |= extra

    ui_scope = set(base['ui_modules'])
    shared = {t for t, mods in owners.items() if len(mods & ui_scope) >= 2}
    per = {}
    for mods in owners.values():
        for m in mods:
            per[m] = per.get(m, 0) + 1
    return {
        'candidates': cands,
        'owners': owners,
        'ui_modules': base['ui_modules'],
        'infra_modules': base['infra_modules'],
        'shared': shared,
        'per_module': per,
        'unreferenced': sorted(t for t in cands if t not in owners),
        'app_only_candidates': len(base['candidates']),
        'extended_from_ui_css': sorted(new),
        'extra_sources': [os.path.relpath(p, ROOT).replace('\\', '/') for p in extra_src],
    }


# ---------------------------------------------------------------- 判定
def classify(rules, task_only):
    for r in rules:
        cls = sel_classes(r['prelude'])
        r['classes'] = cls
        e = [c for c in cls if c in task_only]
        o = [c for c in cls if c not in task_only]
        r['bucket'] = ('no_class' if not cls else
                       'movable' if e and not o else
                       'blocked_mixed' if e and o else 'other')
        r['declmap'] = decl_map(r['decls'])


def conflicts(mov, stay):
    """返回会因顺序反转而改变胜者的 (可搬规则, 留存规则) 对。"""
    out = []
    for R in mov:
        rc = set(R['classes'])
        for S in stay:
            if S['start'] <= R['start']:
                continue
            shared = bool(rc & set(S['classes']))
            broad = not S['classes']          # 留存规则选择器不含类令牌
            if not (shared or broad):
                continue
            for a in split_parts(R['prelude']):
                rs = specificity(a)
                ra, rpe = tag_of(rightmost(a))
                for b in split_parts(S['prelude']):
                    if rs != specificity(b):
                        continue
                    sb, spe = tag_of(rightmost(b))
                    if ra and sb and ra != sb:
                        continue
                    if rpe != spe:
                        continue
                    props = sorted(set(R['declmap']) & set(S['declmap']))
                    dec = [p for p in props if R['declmap'][p] == S['declmap'][p]]
                    if not dec:
                        continue
                    out.append({
                        'moved': a.strip(), 'moved_line': R['line'],
                        'stays': b.strip(), 'stays_line': S['line'],
                        'props': dec, 'spec': '%d/%d/%d' % rs,
                        'why': '共享类令牌' if shared else '留存规则无类令牌',
                    })
    return out


def fixpoint(rules, seed_excluded=()):
    """迭代剔除会倒置的可搬规则，直到不再产生新的冲突。"""
    excluded = set(seed_excluded)
    rounds = []
    for _ in range(20):
        mov = [r for r in rules if r['bucket'] == 'movable' and r['line'] not in excluded]
        stay = [r for r in rules if r['bucket'] != 'movable' or r['line'] in excluded]
        cs = conflicts(mov, stay)
        bad = {c['moved_line'] for c in cs}
        rounds.append({'pairs': len(cs), 'newly_excluded': sorted(bad)})
        if not bad:
            break
        excluded |= bad
    return excluded, rounds


def color_stats(path):
    if not os.path.exists(path):
        raise DataError('找不到 %s' % path)
    text = read(path)
    rules, _ = parse_css(text)
    strict, mix = [], []
    for r in rules:
        s = ' '.join(r['decls'])
        sv = RE_STRICT_COLOR.findall(s)
        mv = RE_COLOR_MIX.findall(s)
        line = text[:r['start']].count('\n') + 1
        if sv:
            strict.append({'selector': r['prelude'], 'line': line, 'values': sv})
        if mv:
            mix.append({'selector': r['prelude'], 'line': line, 'values': mv})
    return {
        'file': os.path.relpath(path, ROOT).replace('\\', '/'),
        'rules': len(rules),
        'strict_rules': len(strict),
        'strict_occurrences': sum(len(x['values']) for x in strict),
        'color_mix_rules': len(mix),
        'color_mix_occurrences': sum(len(x['values']) for x in mix),
        'strict_detail': strict,
        'color_mix_detail': mix,
    }


# ---------------------------------------------------------------- 输出
def build_report(src=APP_CSS):
    ow = load_owners()
    task_only = {t for t, m in ow['owners'].items() if m == {'task'}}
    task_ref = {t for t, m in ow['owners'].items() if 'task' in m}
    task_shared = task_ref - task_only

    text = read(src)
    rules, _ = parse_css(text)
    classify(rules, task_only)
    excluded, rounds = fixpoint(rules)
    movable = [r for r in rules if r['bucket'] == 'movable' and r['line'] not in excluded]

    stay = [r for r in rules if r['bucket'] != 'movable' or r['line'] in excluded]
    cs = conflicts([r for r in rules if r['bucket'] == 'movable' and r['line'] in excluded],
                   [r for r in stay if r['line'] not in excluded])
    by_line = {}
    for c in cs:
        by_line.setdefault(c['moved_line'], []).append(c)

    blocked_mixed = [r for r in rules if r['bucket'] == 'blocked_mixed']
    unreferenced_block = []
    for r in blocked_mixed:
        o = sorted({c for c in r['classes'] if c not in task_only})
        un = [c for c in o if c in set(ow['unreferenced'])]
        if un:
            unreferenced_block.append({'selector': r['prelude'], 'line': r['line'],
                                       'unreferenced': un})

    return {
        'owners': {
            'candidates': len(ow['candidates']),
            'referenced': len(ow['owners']),
            'unreferenced': len(ow['unreferenced']),
            'shared': len(ow['shared']),
            'task_referenced': len(task_ref),
            'task_only': len(task_only),
            'task_shared': len(task_shared),
            'app_only_candidates': ow['app_only_candidates'],
            'extended_from_ui_css': ow['extended_from_ui_css'],
            'extra_sources': ow['extra_sources'],
        },
        'rules': {
            'app_css_total': len(rules),
            'movable_candidates': sum(1 for r in rules if r['bucket'] == 'movable'),
            'movable_after_fixpoint': len(movable),
            'excluded': len(excluded),
            'blocked_mixed': len(blocked_mixed),
            'blocked_by_unreferenced': len(unreferenced_block),
        },
        'fixpoint_rounds': rounds,
        'excluded_starts': sorted(excluded),
        'excluded_detail': [
            {'line': ln, 'selector': [r for r in rules if r['line'] == ln][0]['prelude'],
             'conflicts': by_line.get(ln, [])}
            for ln in sorted(excluded)
        ],
        'movable_detail': [{'line': r['line'], 'selector': r['prelude']} for r in movable],
        'blocked_by_unreferenced_detail': unreferenced_block,
    }


def render(rep):
    o, r = rep['owners'], rep['rules']
    L = []
    A = L.append
    A('明序 · CSS 类归属与搬运层叠判定（只读）')
    A('')
    A('== 归属（复用 tools/impact.py 口径，候选源 = app.css + assets/ui/*.css）==')
    A('  候选 %d / 有引用 %d / 无引用 %d / 跨模块共用 %d'
      % (o['candidates'], o['referenced'], o['unreferenced'], o['shared']))
    A('  task 引用 %d / task 独占 %d / task 引用但非独占 %d'
      % (o['task_referenced'], o['task_only'], o['task_shared']))
    A('  impact.py --owners 只扫 app.css：候选 %d；本工具扩展进来 %d 个类（来自 %s）'
      % (o['app_only_candidates'], len(o['extended_from_ui_css']),
         '、'.join(o['extra_sources']) or '—'))
    A('')
    A('== app.css 规则分类 ==')
    A('  规则总数 %d / 可搬候选 %d / 不动点后仍可搬 %d / 剔除 %d'
      % (r['app_css_total'], r['movable_candidates'],
         r['movable_after_fixpoint'], r['excluded']))
    A('  含共用类被阻塞 %d 条；其中因无引用类阻塞 %d 条'
      % (r['blocked_mixed'], r['blocked_by_unreferenced']))
    A('')
    A('== 不动点轮次 ==')
    for i, rd in enumerate(rep['fixpoint_rounds']):
        A('  第 %d 轮：冲突 %d 对，新增剔除 %d 条'
          % (i, rd['pairs'], len(rd['newly_excluded'])))
    A('')
    A('== 剔除清单（层叠倒置，不可搬）==')
    for d in rep['excluded_detail']:
        A('  app.css:%-5d %s' % (d['line'], d['selector'][:70]))
        for c in d['conflicts'][:3]:
            A('      ↔ app.css:%-5d %-40s 属性 %s（%s）'
              % (c['stays_line'], c['stays'][:40], '、'.join(c['props']), c['why']))
    A('')
    A('== 因无引用类被阻塞（含共用类或死类，本批不动）==')
    for d in rep['blocked_by_unreferenced_detail']:
        A('  app.css:%-5d %-50s 无引用类 %s'
          % (d['line'], d['selector'][:50], '、'.join('.' + c for c in d['unreferenced'])))
    return '\n'.join(L)


def render_colors(cs):
    L = []
    A = L.append
    A('明序 · %s 硬编码色值统计' % cs['file'])
    A('')
    A('  规则 %d 条' % cs['rules'])
    A('  严格口径（hex / rgb() / rgba() / hsl()）：%d 条规则 / %d 处'
      % (cs['strict_rules'], cs['strict_occurrences']))
    A('  color-mix()（单列，输入为 var() 时不是硬编码色值）：%d 条规则 / %d 处'
      % (cs['color_mix_rules'], cs['color_mix_occurrences']))
    A('')
    A('  严格口径逐条：')
    for d in cs['strict_detail']:
        A('    %-6d %-46s %s' % (d['line'], d['selector'][:46], d['values']))
    A('')
    A('  color-mix() 逐条：')
    for d in cs['color_mix_detail']:
        A('    %-6d %-46s %s' % (d['line'], d['selector'][:46], len(d['values'])))
    return '\n'.join(L)


def selfcheck():
    """与 tools/impact.py --owners --json 对账，确认 app.css 口径一致。"""
    base = impact.build_class_owners()
    mine = {
        'candidates': len(base['candidates']),
        'referenced': len(base['owners']),
        'unreferenced': len(base['unreferenced']),
        'shared': len(base['shared']),
    }
    proc = subprocess.run([sys.executable, os.path.join(HERE, 'impact.py'),
                           '--owners', '--json'], capture_output=True, cwd=ROOT)
    if proc.returncode != 0:
        raise DataError('impact.py --owners --json 退出码 %d' % proc.returncode)
    cli = json.loads(proc.stdout.decode('utf-8'))
    theirs = {
        'candidates': cli['candidates'],
        'referenced': cli['referenced'],
        'unreferenced': len(cli['unreferenced']),
        'shared': len(cli['shared']),
    }
    ok = mine == theirs
    print('== 与 tools/impact.py --owners --json 对账（app.css 口径）==')
    for k in sorted(mine):
        print('  %-12s 本工具 %-6d impact.py %-6d %s'
              % (k, mine[k], theirs[k], 'OK' if mine[k] == theirs[k] else '不一致'))
    print('  结论：%s' % ('口径一致' if ok else '口径不一致'))
    return 0 if ok else 1


def main(argv=None):
    ap = argparse.ArgumentParser(description='CSS 类归属与搬运层叠判定（只读）')
    ap.add_argument('--json', action='store_true', help='机器可读输出')
    ap.add_argument('--colors', action='store_true', help='统计 assets/ui/task.css 硬编码色值')
    ap.add_argument('--selfcheck', action='store_true', help='与 impact.py --owners 对账')
    ap.add_argument('--src', default=APP_CSS, help='要分析的 app.css（默认工作区）')
    args = ap.parse_args(argv)

    try:
        if args.selfcheck:
            return selfcheck()
        if args.colors:
            cs = color_stats(TASK_CSS)
            print(json.dumps(cs, ensure_ascii=False, indent=1) if args.json
                  else render_colors(cs))
            return 0
        if not os.path.exists(args.src):
            raise DataError('找不到 %s' % args.src)
        rep = build_report(args.src)
        print(json.dumps(rep, ensure_ascii=False, indent=1) if args.json else render(rep))
        return 0
    except DataError as exc:
        sys.stderr.write('错误：%s\n' % exc)
        return 1


if __name__ == '__main__':
    sys.exit(main())
