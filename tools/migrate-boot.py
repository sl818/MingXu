#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""阶段 0.5 第 2 批迁移器：把 e2e 脚本的 `exec(verify-batch4 head)` 引导换成 `from _boot import *`。

纯文本重构，不改任何断言。四类写法：

  V1 单行  head = open(...).read().split('with sync_playwright() as p:')[0]
  V2 两行  head = open(...).read()   +   head = head.split(...)[0]
  V5 跨行  同 V1，但 open(...) 的参数跨物理行（verify-calendar-v47.py，实为 io.open）
  V6 异名  _b4 = open(...).read()    +   _code = _b4.split(...)[0]（capture_styles.py）

替换规则（逐字）：
  open/split 语句 → sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
  exec(...)      → from _boot import *  # noqa: E402,F401,F403
  V2/V6 的 split 行整体删除；V1/V5 的整条语句（可能跨行）替换为上面一行
  中间所有行（sys.argv 重置、_ARGS = sys.argv[1:]）原样保留

用法：
  python tools/migrate-boot.py --dry
  python tools/migrate-boot.py --apply
"""
import argparse
import ast
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E2E = os.path.join(ROOT, 'e2e')

# 本批不动：_boot 自身、batch4 自身（批 4）、stock-v31（批 3，改源码再 exec）
SKIP = {'_boot.py', 'verify-batch4.py', 'verify-stock-v31.py'}
EXPECT_HITS = 61

INSERT_LINE = 'sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))\n'
IMPORT_LINE = ('from _boot import *  # noqa: E402,F401,F403  '
               '（mock server 在 import 时启动，port 已就绪）\n')

_END = r'[ \t]*(?:\r?\n|\Z)'
_ARG = r'(?:[^()\\]|\\.|\([^()]*\))*'          # 允许一层嵌套括号、允许跨行
_SPLIT = (r'[ \t\r\n]*\.split\([ \t]*[\'"]with sync_playwright\(\) as p:[\'"]'
          r'[ \t]*\)[ \t]*\[[ \t]*0[ \t]*\]')

RE_EXEC = re.compile(r'^[ \t]*exec\((?P<v>[A-Za-z_]\w*)\)[ \t]*' + _END, re.M)
RE_ONE = re.compile(
    r'^[ \t]*(?P<v>[A-Za-z_]\w*)[ \t]*=[ \t]*(?:io\.)?open\(' + _ARG + r'\)'
    r'(?:[ \t\r\n]*\.read\(\))?' + _SPLIT + _END, re.M)
RE_OPENREAD = re.compile(
    r'^[ \t]*(?P<v>[A-Za-z_]\w*)[ \t]*=[ \t]*(?:io\.)?open\(' + _ARG + r'\)'
    r'(?:[ \t\r\n]*\.read\(\))[ \t]*' + _END, re.M)
RE_SPLIT_SAME = re.compile(
    r'^[ \t]*(?P<v>[A-Za-z_]\w*)[ \t]*=[ \t]*(?P=v)[ \t]*' + _SPLIT + _END, re.M)
RE_SPLIT_OTHER = re.compile(
    r'^[ \t]*(?P<v2>[A-Za-z_]\w*)[ \t]*=[ \t]*(?P<v1>[A-Za-z_]\w*)[ \t]*' + _SPLIT + _END, re.M)


def lineno(text, pos):
    return text.count('\n', 0, pos) + 1


def classify(text):
    """返回 (kind, edits, detail) 或抛出 ValueError 说明未命中。"""
    m_exec = RE_EXEC.search(text)
    if not m_exec:
        raise ValueError('未找到 exec(...) 行')
    if len(RE_EXEC.findall(text)) > 1:
        raise ValueError('exec(...) 出现多次')
    ev = m_exec.group('v')
    head = text[:m_exec.start()]

    # V1 / V5：单条语句（可能跨行）自带 split
    for m in RE_ONE.finditer(head):
        if m.group('v') != ev:
            continue
        kind = 'V5' if '\n' in m.group(0).rstrip('\n') else 'V1'
        edits = [(m.start(), m.end(), INSERT_LINE),
                 (m_exec.start(), m_exec.end(), IMPORT_LINE)]
        return kind, edits, (lineno(text, m.start()), lineno(text, m.start()))

    # V2：两行，同名
    m_split = None
    for m in RE_SPLIT_SAME.finditer(head):
        if m.group('v') == ev:
            m_split = m
    if m_split:
        m_open = None
        for m in RE_OPENREAD.finditer(head[:m_split.start()]):
            if m.group('v') == ev:
                m_open = m
        if m_open is None:
            raise ValueError('V2 找到 split 行但没找到同名 open(...).read() 行')
        edits = [(m_open.start(), m_open.end(), INSERT_LINE),
                 (m_split.start(), m_split.end(), ''),
                 (m_exec.start(), m_exec.end(), IMPORT_LINE)]
        return 'V2', edits, (lineno(text, m_open.start()), lineno(text, m_split.start()))

    # V6：两行，异名
    m_split = None
    for m in RE_SPLIT_OTHER.finditer(head):
        if m.group('v2') == ev:
            m_split = m
    if m_split:
        src = m_split.group('v1')
        m_open = None
        for m in RE_OPENREAD.finditer(head[:m_split.start()]):
            if m.group('v') == src:
                m_open = m
        if m_open is None:
            raise ValueError('V6 找到 %s.split 但没找到 %s = open(...).read() 行' % (ev, src))
        edits = [(m_open.start(), m_open.end(), INSERT_LINE),
                 (m_split.start(), m_split.end(), ''),
                 (m_exec.start(), m_exec.end(), IMPORT_LINE)]
        return 'V6', edits, (lineno(text, m_open.start()), lineno(text, m_split.start()))

    raise ValueError('未命中：exec(%s) 之前找不到对应的 open(...).read().split(...)[0]' % ev)


def apply_edits(text, edits):
    for s, e, new in sorted(edits, key=lambda x: x[0], reverse=True):
        text = text[:s] + new + text[e:]
    return text


def targets():
    out = []
    for path in sorted(glob.glob(os.path.join(E2E, '*.py'))):
        name = os.path.basename(path)
        if name in SKIP:
            continue
        with open(path, encoding='utf-8') as f:
            text = f.read()
        if 'verify-batch4.py' in text:
            out.append((name, path, text))
    return out


def ast_refs(path):
    """AST 精确判定：返回 (是否真实 open(...verify-batch4.py...) 调用, 是否有真实 exec(...) 语句)。

    只看代码，docstring / 注释里的提及一律不计（这就是 --dry 之外 verify-fix-v30 与 _boot 的误报来源）。
    """
    with open(path, encoding='utf-8') as f:
        tree = ast.parse(f.read())
    ref = ex = False
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            f = node.func
            fname = (f.id if isinstance(f, ast.Name)
                     else f.attr if isinstance(f, ast.Attribute) else '')
            if fname == 'exec':
                ex = True
            if fname == 'open':
                for a in ast.walk(node):
                    if (isinstance(a, ast.Constant) and isinstance(a.value, str)
                            and 'verify-batch4.py' in a.value):
                        ref = True
    return ref, ex


def verify_scan():
    left_ref, left_exec = [], []
    for path in sorted(glob.glob(os.path.join(E2E, '*.py'))):
        name = os.path.basename(path)
        ref, ex = ast_refs(path)
        if ref:
            left_ref.append(name)
        if ex:
            left_exec.append(name)
    print('仍真实引用 verify-batch4.py：%s' % (left_ref or '无'))
    print('仍有真实 exec(...) 语句：%s' % (left_exec or '无'))
    ok = True
    if set(left_ref) - SKIP:
        print('[FAIL] 非豁免文件仍真实引用 verify-batch4.py')
        ok = False
    if set(left_exec) - SKIP:
        print('[FAIL] 非豁免文件仍走 exec(...)')
        ok = False
    if ok:
        print('[OK] verify 通过：除豁免项（_boot/batch4/stock-v31）外已无 exec 引导残留')
    return 0 if ok else 2


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--dry', action='store_true', help='只打印将改位置，不写盘')
    g.add_argument('--apply', action='store_true', help='实际写盘')
    g.add_argument('--verify', action='store_true', help='只复扫残留（AST 精确判定），不写盘')
    args = ap.parse_args()

    if args.verify:
        return verify_scan()

    rows, errs, applied = [], [], 0
    for name, path, text in targets():
        try:
            kind, edits, (l0, l1) = classify(text)
        except ValueError as ex:
            errs.append((name, str(ex)))
            continue
        rows.append((name, kind, l0, l1, len(edits)))
        if args.apply:
            new = apply_edits(text, edits)
            with open(path, 'w', encoding='utf-8', newline='\n') as f:
                f.write(new)
            applied += 1

    print('=' * 78)
    print('%-40s %-4s %-9s %s' % ('文件', '写法', '行号', '编辑数'))
    print('-' * 78)
    for name, kind, l0, l1, n in rows:
        rng = str(l0) if l0 == l1 else '%d-%d' % (l0, l1)
        print('%-40s %-4s %-9s %d' % (name, kind, rng, n))
    print('-' * 78)

    from collections import Counter
    cnt = Counter(r[1] for r in rows)
    print('命中 %d 个：%s' % (len(rows), dict(cnt)))
    if errs:
        print('\n未命中 %d 个：' % len(errs))
        for name, msg in errs:
            print('  %-40s %s' % (name, msg))

    if args.dry:
        if len(rows) != EXPECT_HITS or errs:
            print('\n[FAIL] 期望命中 %d 个且无未命中，实际 %d 命中 / %d 未命中'
                  % (EXPECT_HITS, len(rows), len(errs)))
            return 2
        print('\n[OK] dry 通过：%d 个文件全部命中，无未命中' % len(rows))
        return 0

    # --apply：复扫
    print('\n已写盘 %d 个文件。复扫（AST 精确判定）……' % applied)
    left_ref, left_exec = [], []
    for path in sorted(glob.glob(os.path.join(E2E, '*.py'))):
        name = os.path.basename(path)
        ref, ex = ast_refs(path)
        if ref:
            left_ref.append(name)
        if ex:
            left_exec.append(name)
    print('仍真实引用 verify-batch4.py：%s' % (left_ref or '无'))
    print('仍有真实 exec(...) 语句：%s' % (left_exec or '无'))

    ok = True
    if set(left_ref) - SKIP:
        print('[FAIL] 仍有非豁免文件真实引用 verify-batch4.py')
        ok = False
    if set(left_exec) - SKIP:
        print('[FAIL] 仍有非豁免文件走 exec(...)')
        ok = False
    if applied != EXPECT_HITS:
        print('[FAIL] 写盘数 %d != 期望 %d' % (applied, EXPECT_HITS))
        ok = False
    print('\n[OK] apply 完成' if ok else '\n[FAIL] 见上')
    return 0 if ok else 2


if __name__ == '__main__':
    sys.exit(main())
