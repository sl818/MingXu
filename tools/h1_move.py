#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""CSS 规则搬运器（阶段 4 批 H1/H2 收编版）。

把「选择器只含 task 独占类」的规则从 `assets/app.css` 原样搬进
`assets/ui/task.css`，并从 app.css 删除。**零改写**：规则文本按字符偏移切片、
逐字节复制，不做任何规范化；`@media` 里的规则连同条件一起搬。

用法（解释器必须写完整路径）：
    python tools/css_owners.py --json > plan.json      # 先出计划（含 excluded_starts）
    python tools/h1_move.py --plan plan.json           # 试运行，不写文件
    python tools/h1_move.py --plan plan.json --apply   # 写入 app.css 与 task.css

`--plan` 里的 `excluded_starts` 是**源 app.css 的行号**（选择器首行），
由 `tools/css_owners.py` 的不动点判定产出；不在计划里的可搬规则一律搬走。

搬运规则
--------
· 顶层规则：整条原样搬。
· `@media` 块内**只有**可搬规则：整块原样搬（含 `@media` 包裹行）。
· `@media` 块内**混有**留存规则：在 task.css 里按原条件重建块，
  只放可搬规则并保持它们在原文件中的相对顺序；原缩进一并保留。

校验（任何一条不过即退出码 1，不写文件）
----------------------------------------
· 规则文本逐条出现在 task.css 中（零改写）；
· task.css 内各规则的相对顺序与源文件一致；
· 新 app.css 是源文件的**逐行子序列**（只删未改）。
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import css_owners as C  # noqa: E402

APP = os.path.join(ROOT, 'assets', 'app.css')
TASK = os.path.join(ROOT, 'assets', 'ui', 'task.css')

HEAD = (
    '/* ============================================================\n'
    '   task 模块样式（阶段 4 批 H1 从 assets/app.css 原样搬出）\n'
    '\n'
    '   · 本文件内容由 tools/h1_move.py 生成，选择器 / 属性 / 值 / 相对顺序\n'
    '     与原 app.css 逐字节一致；改动前请先改 app.css 的对应规则并同步搬回。\n'
    '   · 加载顺序必须是 app.css → ui/task.css → theme-v2.css；\n'
    '     放到 theme-v2.css 之后会让暗色局部失效。\n'
    '   · 归属与层叠判定见 tools/css_owners.py 与 docs/CSS-类名归属清单-2026-12-14.md。\n'
    '   ============================================================ */\n'
)


class PlanError(Exception):
    pass


def build(text, task_only, excluded):
    rules, atblocks = C.parse_css(text)
    for r in rules:
        cls = C.sel_classes(r['prelude'])
        r['classes'] = cls
        e = [c for c in cls if c in task_only]
        o = [c for c in cls if c not in task_only]
        r['bucket'] = ('no_class' if not cls else
                       'movable' if e and not o else
                       'blocked_mixed' if e and o else 'other')
        if len(r['at_stack']) > 1:
            raise PlanError('嵌套 at 规则，本工具未支持：%s' % r['prelude'])

    movable = sorted((r for r in rules
                      if r['bucket'] == 'movable' and r['line'] not in excluded),
                     key=lambda r: r['start'])
    mv_ids = {id(r) for r in movable}

    blocks = sorted(atblocks, key=lambda b: b['start'])
    for r in rules:
        r['block'] = None
        for b in blocks:
            if b['start'] < r['start'] and r['end'] <= b['end']:
                if r['block'] is None or b['start'] > r['block']['start']:
                    r['block'] = b

    units, handled = [], set()
    for r in movable:
        b = r['block']
        if b is None:
            units.append((r['start'], text[r['start']:r['end']], 'rule'))
            continue
        if id(b) in handled:
            continue
        handled.add(id(b))
        b_rules = [x for x in rules if b['start'] < x['start'] and x['end'] <= b['end']]
        b_mv = [x for x in b_rules if id(x) in mv_ids]
        if len(b_mv) == len(b_rules):
            units.append((b['start'], text[b['start']:b['end']], 'block'))
        else:
            parts = []
            for x in b_mv:
                ls = text.rfind('\n', 0, x['start']) + 1
                pre = text[ls:x['start']]
                parts.append((pre if pre.strip() == '' else '') + text[x['start']:x['end']])
            units.append((b['start'], '%s{\n%s\n}' % (b['prelude'], '\n'.join(parts)),
                          'rebuilt'))
    units.sort(key=lambda u: u[0])

    dels = []
    for b in blocks:
        b_rules = [x for x in rules if b['start'] < x['start'] and x['end'] <= b['end']]
        b_mv = [x for x in b_rules if id(x) in mv_ids]
        if b_mv and len(b_mv) == len(b_rules):
            dels.append((b['start'], b['end']))
    for r in movable:
        if r['block'] is not None:
            b_rules = [x for x in rules if r['block']['start'] < x['start']
                       and x['end'] <= r['block']['end']]
            b_mv = [x for x in b_rules if id(x) in mv_ids]
            if len(b_mv) == len(b_rules):
                continue
        dels.append((r['start'], r['end']))
    dels.sort()

    out, pos = [], 0
    for s, e in dels:
        if s < pos:
            raise PlanError('删除区间重叠')
        ls = text.rfind('\n', 0, s) + 1
        if text[ls:s].strip() == '':
            j = e
            while j < len(text) and text[j] in ' \t':
                j += 1
            if j < len(text) and text[j] == '\n':
                out.append(text[pos:ls])
                pos = j + 1
                continue
        out.append(text[pos:s])
        pos = e
    out.append(text[pos:])
    new_app = ''.join(out)

    new_task = HEAD + '\n' + '\n'.join(u[1] for u in units) + '\n'

    # ---- 校验
    for r in movable:
        if text[r['start']:r['end']] not in new_task:
            raise PlanError('规则文本未原样出现在 task.css：%r' % r['prelude'][:60])
    idx = [new_task.find(text[r['start']:r['end']]) for r in movable]
    if -1 in idx or idx != sorted(idx):
        raise PlanError('task.css 内相对顺序与源文件不一致')

    old_lines = text.split('\n')
    new_lines = new_app.split('\n')
    i = 0
    for line in new_lines:
        j = i
        while j < len(old_lines) and old_lines[j] != line:
            j += 1
        if j == len(old_lines):
            raise PlanError('新 app.css 出现源文件里没有的行：%r' % line[:60])
        i = j + 1

    return {
        'movable': movable, 'units': units, 'new_app': new_app, 'new_task': new_task,
        'src_lines': len(text.splitlines()), 'app_lines': len(new_app.splitlines()),
        'task_lines': len(new_task.splitlines()),
        'removed_lines': len(text.splitlines()) - len(new_app.splitlines()),
        'src_md5': hashlib.md5(text.encode('utf-8')).hexdigest()[:12],
        'app_md5': hashlib.md5(new_app.encode('utf-8')).hexdigest()[:12],
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description='CSS 规则搬运器（零改写）')
    ap.add_argument('--plan', required=True, help='css_owners.py --json 的输出')
    ap.add_argument('--src', default=APP, help='源 app.css（默认工作区）')
    ap.add_argument('--out-css', default=APP)
    ap.add_argument('--out-task', default=TASK)
    ap.add_argument('--apply', action='store_true', help='真正写文件（默认只试运行）')
    args = ap.parse_args(argv)

    try:
        if not os.path.exists(args.plan):
            raise PlanError('找不到计划文件 %s' % args.plan)
        with io.open(args.plan, encoding='utf-8') as fh:
            plan = json.load(fh)
        if 'excluded_starts' not in plan:
            raise PlanError('计划里没有 excluded_starts（用 css_owners.py --json 生成）')
        excluded = set(plan['excluded_starts'])

        ow = C.load_owners()
        task_only = {t for t, m in ow['owners'].items() if m == {'task'}}
        text = C.read(args.src)
        res = build(text, task_only, excluded)

        kinds = {}
        for _, _, k in res['units']:
            kinds[k] = kinds.get(k, 0) + 1
        print('可搬规则 %d 条；输出单元 %d 个（整块 %d / 重建块 %d / 顶层规则 %d）'
              % (len(res['movable']), len(res['units']),
                 kinds.get('block', 0), kinds.get('rebuilt', 0), kinds.get('rule', 0)))
        print('app.css %d 行 → %d 行（删除 %d 行）'
              % (res['src_lines'], res['app_lines'], res['removed_lines']))
        print('task.css %d 行 / %d 字节'
              % (res['task_lines'], len(res['new_task'].encode('utf-8'))))
        print('app.css md5 %s → %s' % (res['src_md5'], res['app_md5']))
        print('校验：零改写 / 相对顺序 / 纯删除 —— 全部通过')

        if not args.apply:
            print('（试运行，未写文件；加 --apply 生效）')
            return 0
        with io.open(args.out_task, 'w', encoding='utf-8', newline='') as fh:
            fh.write(res['new_task'])
        with io.open(args.out_css, 'w', encoding='utf-8', newline='') as fh:
            fh.write(res['new_app'])
        print('已写入 %s 与 %s' % (args.out_task, args.out_css))
        return 0
    except PlanError as exc:
        sys.stderr.write('错误：%s\n' % exc)
        return 1


if __name__ == '__main__':
    sys.exit(main())
