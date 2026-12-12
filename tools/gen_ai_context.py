#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""明序 · AI 弹药包生成器（docs/AI-CONTEXT.md）

用途：把 index.html 里「代码在哪」这件事预先提取成一份带行号的索引，
让接手任务的 AI 直接按行号 Read，不必每次 grep 全文热身。

产出四张表：
  1. 函数索引   按分节注释分组，每条：函数名 / 行号 / 注释首句（没有注释就留空，绝不猜）
  2. data-act   所有 data-act 键 → ACTIONS 表里是否有 handler
  3. state 字段 seedState() 返回对象的顶层键
  4. 模块测试   CHANGE-MAP 各节的「测试：」行 → 脚本名

用法：
    python tools/gen_ai_context.py              # 写 docs/AI-CONTEXT.md（只写骨架区）
    python tools/gen_ai_context.py --dry        # 只打印统计，不写文件
    python tools/gen_ai_context.py --stats      # 打印覆盖率详情

重要：本脚本只重写 AI-CONTEXT.md 中标记为「自动生成」的两段
（@@AUTO:FUNCS@@ … @@/AUTO:FUNCS@@ 与 @@AUTO:FACTS@@ … @@/AUTO:FACTS@@），
正文其他部分（说明、SOP）原样保留 —— 所以既能刷新行号，又不会吃掉手写内容。
"""
import argparse
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'docs', 'AI-CONTEXT.md')
OUT_FUNCS = os.path.join(ROOT, 'docs', 'AI-CONTEXT-FUNCS.md')
MAP = os.path.join(ROOT, 'docs', 'CHANGE-MAP.md')

# ---------------------------------------------------------------- 正则

# 函数定义：只认模块级 `  function xxx(` / `  async function xxx(`（两个空格缩进）
RE_FUNC = re.compile(r'^  (async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(')
# 也收 `  const xxx = function` / `  const xxx = (...) =>` / `  const $ = sel =>`（单行箭头）
RE_FUNC_VAR = re.compile(
    r'^  (?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?'
    r'(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)'
)

# 分节注释：===== 或 ---------- 包裹的标题
RE_SEC_EQUALS = re.compile(r'^\s*/\*\s*=+\s*$')
RE_SEC_DASH = re.compile(r'^\s*/\*\s*-+\s*(.+?)\s*-*\s*$')
RE_SEC_TITLE = re.compile(r'^\s*(?:/\*\s*)?([^\n*]{2,60}?)\s*(?:\*/)?\s*$')

# ACTIONS 表起止
RE_ACTIONS_START = re.compile(r'^\s*const ACTIONS\s*=\s*\{')
RE_ACT_KEY = re.compile(r"^\s{4}'([^']+)'\s*:\s*(?:async\s*)?(?:el|\(|function|async|[A-Za-z_$])")

# data-act 出现在 JS 里（模板串）或 HTML 属性里
RE_DATA_ACT = re.compile(r'data-act="([^"]+)"')


def read_lines(path):
    with io.open(path, encoding='utf-8', newline='') as fh:
        return fh.read().replace('\r\n', '\n').replace('\r', '\n').split('\n')


def comment_above(lines, idx):
    """从函数定义行向上找紧邻的注释块，返回首句；分节标记不算职责。

    返回 (text, kind)；kind ∈ {'block','section','none'}
    只有「注释块与函数定义之间没有其他代码」时才算紧邻——上一条语句的结尾
    不算注释，这一点曾让一批函数被误配上一句无关的代码当职责。
    """
    j = idx - 1
    # 只跳过紧贴的空行
    while j >= 0 and lines[j].strip() == '':
        j -= 1
    if j < 0:
        return '', 'none'

    line = lines[j].rstrip()
    stripped = line.strip()

    # 单行注释 // 形式
    if stripped.startswith('//'):
        parts = []
        while j >= 0 and lines[j].strip().startswith('//'):
            parts.insert(0, lines[j].strip()[2:].strip())
            j -= 1
        return clean_first_sentence(' '.join(parts)), 'block'

    # 块注释结尾 */
    if stripped.endswith('*/'):
        collected = []
        k = j
        found_open = False
        while k >= 0 and (j - k) < 30:
            collected.insert(0, lines[k])
            if '/*' in lines[k]:
                found_open = True
                break
            k -= 1
        if not found_open:
            return '', 'none'
        body = '\n'.join(collected)
        # 分节标记：===== / ---------- 包裹
        if re.match(r'^\s*/\*\s*=+', body) or re.match(r'^\s*/\*\s*-{5,}', body):
            return extract_section_title(body), 'section'
        return clean_first_sentence(body), 'block'

    # 其余情况（上一行是代码）→ 没有紧邻注释
    return '', 'none'


def extract_section_title(body):
    """从整段注释里取出简短标题（只取第一行有效内容，最长 26 字）。"""
    t = body
    t = re.sub(r'/\*+', '', t)
    t = re.sub(r'\*+/', '', t)
    t = t.replace('=', '')
    # 分节标题通常写成 `/* ---------- 标题 ----------`，破折号成串出现，取中间那段
    t = re.sub(r'-{3,}', '\n', t)
    lines = [ln.strip().strip('-').strip() for ln in t.split('\n')]
    for ln in lines:
        ln = re.sub(r'\s+', ' ', ln).strip()
        if not ln:
            continue
        # 去掉版本号前缀保留说明
        ln = re.sub(r'^v\d+[：:、]\s*', '', ln)
        # 只截到第一个中文句号 / 分号 / 括号说明之前
        ln = re.split(r'[。；;]', ln)[0]
        ln = re.sub(r'\s*[（(].*$', '', ln).strip()
        if ln:
            return ln[:26]
    return ''


def clean_first_sentence(body):
    """把注释块清成一句话：去掉符号、合并空白、截到第一个句号/换行。"""
    t = body
    t = re.sub(r'/\*+', '', t)
    t = re.sub(r'\*+/', '', t)
    t = re.sub(r'^\s*\*\s?', '', t, flags=re.M)
    t = re.sub(r'\s*\*/\s*$', '', t)
    t = t.replace('=', '').replace('-', ' ')
    lines = [ln.strip() for ln in t.split('\n') if ln.strip()]
    if not lines:
        return ''
    first = lines[0]
    # 去掉开头的「vNNN：」这类版本前缀，但保留后面的说明
    first = re.sub(r'^v\d+[：:、]\s*', '', first)
    first = re.sub(r'\s+', ' ', first).strip(' 　:：,，')
    if len(first) > 46:
        cut = re.split(r'[。；;]', first)[0]
        first = cut if len(cut) >= 8 else first[:46] + '…'
    return first


def scan_functions(lines):
    """返回 [(section, name, lineno, duty)]，section 是最近的分节标题。"""
    out = []
    section = '(未分组)'
    i = 0
    while i < len(lines):
        line = lines[i]
        m = RE_FUNC.match(line) or RE_FUNC_VAR.match(line)
        if m:
            name = m.group(2) if RE_FUNC.match(line) else m.group(1)
            duty, kind = comment_above(lines, i)
            if kind == 'section' and duty:
                section = duty
                out.append((section, name, i + 1, ''))
            else:
                out.append((section, name, i + 1, duty))
            i += 1
            continue
        # 分节标题（不在函数上方，而是独立一行）
        if re.match(r'^\s*/\*\s*-{5,}', line) or re.match(r'^\s*/\*\s*={5,}', line):
            j = i
            collected = []
            while j < len(lines) and j < i + 8:
                collected.append(lines[j])
                if '*/' in lines[j]:
                    break
                j += 1
            body = '\n'.join(collected)
            title = extract_section_title(body)
            title = re.sub(r'\s*[（(].*$', '', title).strip()
            if title and len(title) <= 26:
                section = title
            i = j + 1
            continue
        i += 1
    return out


def scan_actions(lines):
    """解析 const ACTIONS = { ... }，返回键集合。"""
    keys = set()
    start = None
    for i, line in enumerate(lines):
        if RE_ACTIONS_START.match(line):
            start = i
            break
    if start is None:
        return keys
    depth = 0
    for i in range(start, min(len(lines), start + 3000)):
        line = lines[i]
        depth += line.count('{') - line.count('}')
        if i > start:
            m = RE_ACT_KEY.match(line)
            if m:
                keys.add(m.group(1))
        if depth <= 0 and i > start:
            break
    return keys


def _act_key(line):
    """从一行里取 data-act 字面量键；拼串（以 + 开头 / 含单引号）不算。"""
    out = []
    for m in RE_DATA_ACT.finditer(line):
        key = m.group(1)
        if key and not key.startswith('+') and "'" not in key:
            out.append(key)
    return out


def scan_data_acts(lines):
    """扫描全文出现的 data-act 值。

    阶段 3（v330 起）函数搬进 assets/ui/*.js 后，模板串里的 data-act 字面量也随函数出走了，
    只扫 index.html 会让计数持续虚降（v331 实测 95）。这里一并扫 ui 目录，
    位置记成 `assets/ui/x.js:NNN`，与 index.html 的纯行号并列（同一列「位置」）。
    """
    found = {}
    for i, line in enumerate(lines):
        for key in _act_key(line):
            found.setdefault(key, str(i + 1))
    ui_dir = os.path.join(ROOT, 'assets', 'ui')
    if os.path.isdir(ui_dir):
        for fn in sorted(os.listdir(ui_dir)):
            if not fn.endswith('.js'):
                continue
            rel = 'assets/ui/' + fn
            try:
                sub = read_lines(os.path.join(ui_dir, fn))
            except OSError:
                continue
            for i, line in enumerate(sub):
                for key in _act_key(line):
                    found.setdefault(key, '`%s`:%d' % (rel, i + 1))
    return found


def scan_state_fields(lines):
    """从 seedState() 的 return { ... } 里取顶层键。"""
    fields = []
    start = None
    for i, line in enumerate(lines):
        if re.search(r'function\s+seedState\s*\(', line):
            start = i
            break
    if start is None:
        return fields
    # 找 return {
    ret = None
    for i in range(start, min(len(lines), start + 60)):
        if re.search(r'return\s*\{\s*$', lines[i]):
            ret = i
            break
    if ret is None:
        return fields
    depth = 0
    for i in range(ret, min(len(lines), ret + 400)):
        line = lines[i]
        depth += line.count('{') - line.count('}')
        # 顶层键：4 空格缩进的 `key:`，且不在嵌套对象里
        m = re.match(r'^      ([A-Za-z_$][\w$]*)\s*:', line)
        if m and depth >= 1:
            fields.append(m.group(1))
        if depth <= 0 and i > ret:
            break
    return fields


def scan_map_tests():
    """从 CHANGE-MAP 抓「测试：」行的脚本名，返回 {节标题: [脚本]}。"""
    if not os.path.isfile(MAP):
        return {}
    lines = read_lines(MAP)
    result = {}
    section = ''
    for line in lines:
        m = re.match(r'^##\s+(.+)$', line)
        if m:
            section = m.group(1).strip()
            continue
        if line.startswith('测试：') or line.startswith('测试:'):
            names = re.findall(r'`([a-zA-Z0-9\-]+\.(?:py|php|mjs))`', line)
            if not names:
                names = re.findall(r'`(verify-[a-zA-Z0-9\-]+|test-[a-zA-Z0-9\-]+|audit-[a-zA-Z0-9\-]+)', line)
                names = [n + '.py' for n in names]
            if names and section:
                result.setdefault(section, [])
                for n in names:
                    if n not in result[section]:
                        result[section].append(n)
    return result


# ---------------------------------------------------------------- 渲染

def count_lines(lines):
    """read_lines 按 \\n 切分，文件以换行结尾时会多出一个空元素；行数以 wc -l 为准。"""
    n = len(lines)
    if n and lines[-1] == '':
        n -= 1
    return n


def render_facts(lines, funcs, actions, data_acts, fields):
    total_act = len(data_acts)
    mapped = sum(1 for k in data_acts if k in actions)
    comment_cov = sum(1 for _, _, _, d in funcs if d)
    ver = ''
    for line in lines:
        m = re.search(r"APP_VERSION\s*=\s*'([^']+)'", line)
        if m:
            ver = m.group(1)
            break
    main_if = ''
    for i, line in enumerate(lines):
        if re.match(r'^\s*<script>', line) and i > 50:
            main_if = str(i + 1)
            break
    render_line = next((str(n) for s, name, n, _ in funcs if name == 'render'), '?')
    out = []
    out.append('| 项目 | 实测值 |')
    out.append('| --- | --- |')
    out.append('| 代码版本 | **%s**（`APP_VERSION`） |' % (ver or '?'))
    out.append('| `index.html` 行数 | %s |' % format(count_lines(lines), ','))
    out.append('| 模块级函数 | %d（有注释 %d，覆盖率 %d%%） |'
               % (len(funcs), comment_cov, round(comment_cov * 100 / max(len(funcs), 1))))
    out.append('| `data-act` 键 | %d（在 ACTIONS 表找到 handler %d，%d%%） |'
               % (total_act, mapped, round(mapped * 100 / max(total_act, 1))))
    out.append('| `state` 顶层字段 | %d |' % len(fields))
    out.append('| 主 IIFE 起点 | 第 %s 行 |' % (main_if or '?'))
    out.append('| `render()` | 第 %s 行 |' % render_line)
    return '\n'.join(out)


def render_funcs_index(funcs):
    """主文件用的模块目录：每个分组只给「行号范围 + 函数数 + 首个函数名」，
    让 AI 先凭目录定位到分组，再去附录查具体函数，或直接 grep 该范围。"""
    groups = []
    for sec, name, lineno, duty in funcs:
        if not groups or groups[-1][0] != sec:
            groups.append([sec, lineno, lineno, 0, name])
        groups[-1][2] = lineno
        groups[-1][3] += 1
    out = ['| 模块 | 行范围 | 函数数 |', '| --- | --- | --- |']
    for sec, start, end, cnt, first in groups:
        out.append('| %s | %d–%d | %d |' % (sec, start, end, cnt))
    return '\n'.join(out)


def render_data_acts_summary(data_acts, actions):
    """主文件只放统计 + 可疑项，全量清单进附录。"""
    total = len(data_acts)
    nogh = sorted(k for k in data_acts if k not in actions)
    out = ['| 项目 | 值 |', '| --- | --- |',
           '| data-act 键总数 | %d |' % total,
           '| 在 ACTIONS 表找到 handler | %d |' % (total - len(nogh)),
           '| 无 handler（可疑死键） | %d |' % len(nogh)]
    if nogh:
        out.append('')
        out.append('无 handler 的键：' + '、'.join('`%s`' % k for k in nogh))
    else:
        out.append('')
        out.append('全部键都有 handler，没有可疑死键。')
    return '\n'.join(out)


def render_funcs(funcs):
    """完整明细（写进附录文件）。"""
    groups = []
    cur = None
    for sec, name, lineno, duty in funcs:
        if cur is None or cur[0] != sec:
            cur = (sec, [])
            groups.append(cur)
        cur[1].append((name, lineno, duty))

    out = []
    for sec, items in groups:
        out.append('### %s（%d 个）' % (sec, len(items)))
        out.append('')
        out.append('| 函数 | 行号 | 职责 |')
        out.append('| --- | --- | --- |')
        for name, lineno, duty in items:
            out.append('| `%s` | %d | %s |' % (name, lineno, duty or ''))
        out.append('')
    return '\n'.join(out)


def render_data_acts(data_acts, actions):
    out = ['| data-act | 位置 | ACTIONS 有 handler |', '| --- | --- | --- |']
    for key in sorted(data_acts):
        out.append('| `%s` | %s | %s |' % (key, data_acts[key], '是' if key in actions else '**否**'))
    return '\n'.join(out)


def render_fields(fields):
    out = ['```']
    for f in fields:
        out.append('state.' + f)
    out.append('```')
    return '\n'.join(out)


def render_tests(map_tests):
    out = []
    for sec, names in map_tests.items():
        out.append('**%s**：%s' % (sec, '、'.join('`%s`' % n for n in names)))
        out.append('')
    return '\n'.join(out)


def replace_block(text, tag, body):
    """替换 @@AUTO:tag@@ … @@/AUTO:tag@@ 之间的内容。"""
    start = '@@AUTO:%s@@' % tag
    end = '@@/AUTO:%s@@' % tag
    i = text.find(start)
    j = text.find(end)
    if i < 0 or j < 0:
        return text, False
    return text[:i + len(start)] + '\n' + body + '\n' + text[j:], True


SKELETON = """# AI-CONTEXT · 会话弹药包

> **这份文件解决一件事：让接手的 AI 不用先 grep 全文就知道代码在哪。**
> 定位函数直接按这里给的行号 `Read(offset=行号-1, limit=60)`，比全文搜省一个量级。
>
> **行号是快照，不是圣旨。** 漂移了就按函数名就近 grep 一次（`grep -n "function 名字" index.html`）。
> 大改动（行数变化 > 500）或版本大跳之后，重跑 `python tools/gen_ai_context.py` 刷新。
>
> **与 `docs/CHANGE-MAP.md` 的分工**（两份都要读，别混）：
> - 本文件答「**代码在哪**」——函数行号、事件键、字段名。看结构用这份。
> - 地图答「**改这里要同步哪几处**」——三处口径、必跑测试、踩过的坑。动手前用那份。
>
> 维护约定：
> 1. 新增/改名函数不必手工改这份文件，攒几次重跑生成器即可；
> 2. 重跑只重写 `@@AUTO:*@@` 标记内的段落，本文件其余部分（含第 5 节 SOP）不会被动；
> 3. 生成器不猜职责：函数上方没有注释就留空，宁可空白也不编。
>
> **开工提示词在 `docs/AI-PROMPT.md`**（整段复制即用）。注意 `.workbuddy/memory/`
> 不进 git，换账号会丢——规矩要写进 `docs/` 下的文件，别只写记忆。

---

## 0. 快速事实

@@AUTO:FACTS@@
（运行生成器填充）
@@/AUTO:FACTS@@

---

## 1. 模块目录（先看这里定位，再查明细）

> 分组名与代码里的分节注释一一对应，行范围就是该区块在 `index.html` 里的位置。
> **三步定位法**（比全文 grep 省一个量级）：
> 1. 在本表找到相关模块 → 得到行范围；
> 2. 需要具体函数名时，`Read(offset=起始行, limit=该模块行数)` 或
>    `grep -n "function " index.html | sed -n '<起>,<止>p'` 只在该范围里找；
> 3. 完整函数清单（函数名 + 行号 + 注释首句）在 **`docs/AI-CONTEXT-FUNCS.md`**，
>    只在确实需要通读某模块时再打开它——它是附录，不是每次都读。

@@AUTO:FUNCINDEX@@
（运行生成器填充）
@@/AUTO:FUNCINDEX@@

完整明细：`docs/AI-CONTEXT-FUNCS.md`（共 @@FUNC_COUNT@@ 个函数，按同一套模块分组）。

---

## 2. data-act 事件表

> 视图层全部走 `data-act` 事件委托（分发点 `ACTIONS` 表，约第 24839 行）。
> 「点这个按钮进哪个函数」的查法：**不要通读全表**，直接
> `grep -n "'cloud-sync'" index.html` 看它在 `ACTIONS` 里的绑定，
> 或 `grep -n 'data-act="cloud-sync"' index.html` 找按钮出处。
>
> 全量清单（键 / 行号 / 是否有 handler）在 `docs/AI-CONTEXT-FUNCS.md` 末尾的
> 「data-act 全量」一节。本节只给统计与可疑项。

@@AUTO:DATAACTS@@
（运行生成器填充）
@@/AUTO:DATAACTS@@

---

## 3. state 顶层字段

> 新增字段必改三处（`normalizeState` / `mergeStates` / `repairBackup`），详见第 5 节 SOP-1。

@@AUTO:FIELDS@@
（运行生成器填充）
@@/AUTO:FIELDS@@

---

## 4. 模块 → 测试映射

> 摘自 `CHANGE-MAP.md` 各节的「测试：」行。改某个模块后，先跑这里列的脚本。
> 也可以用总闸：`python tools/run_e2e.py --module <模块名>`（模块名见脚本 `--list`）。

@@AUTO:TESTS@@
（运行生成器填充）
@@/AUTO:TESTS@@

---

## 5. 标准操作流（SOP）

> 三张卡，每张背后都有一次真实事故或陛下明确的口径。**照卡做，别现场推理。**

### SOP-1 · 新增 `state` 顶层字段

**为什么有这张卡**：v31 库存、v78 导入删数据、v198 运动记录复活——三次数据事故的共同原因是「三处只改了一两处」。
漏 `repairBackup` 会在导入/恢复时直接删数据。

**锚点**：`seedState()` 里的 `money` 块——当年就是为防三处漏改，才把清债整块收口成一个子对象而不是十个顶层字段。
（`money` 相关函数：`moneySeed` / `moneyList` / `normalizeMoney`，行号见第 1 节「清债」分组。）

**步骤**：
1. `seedState()`（第 @@L:seedState@@ 行）补默认值；
2. `normalizeState`（第 @@L:normalizeState@@ 行）补清洗——仿同类型字段的白名单段；
3. `mergeStates`（第 @@L:mergeStates@@ 行）补合并——追加型走 id 并集，单值走时间戳比较；
4. `repairBackup`（第 @@L:repairBackup@@ 行）补兜底——**这处最常被忘，漏了会删数据**；
5. 验证：`python tools/run_e2e.py --module data`（含 `verify-import-keep`）；
6. 登记：`CHANGE-MAP.md` 通用铁律表已有此条，只需文末「地图修改日志」追加一行。

**判断口径**：如果一个新功能需要 3 个以上顶层字段，学 `money` 那样收口成一个子对象。

### SOP-2 · 新增通知 / 提醒

**为什么有这张卡**：2026-11-28 陛下定的死规矩——**一切新通知必须并入通知路由，禁止绕过直发**。
绕过路由的通知不受板块开关、免打扰、模板、全局总闸控制，用户关不掉。

**锚点**：`api/push.php` 的 `lb_notify_boards()`（11 板块定义，第 488 行）与
`lb_notify_board_of()`（kind/source → 板块映射，第 972 行）。

**步骤**：
1. 在 `lb_notify_board_of()` 里定义 kind/source → 11 板块的映射（板块见下）；
2. **三处口径必须一致**：前端 `buildICS` / `api/ics.php` / `api/schedule.php`；
3. 模板场景：`lb_notify_tpl_scenes()`（`api/push.php`，第 838 行）+ `notifyRouteTplUserBodyHtml()`（按场景过滤变量，先例见 v291 的 `{药品名称}` 只在用药场景露出）；
4. 验证：`python tools/run_e2e.py --module notify`（含 test-ics / test-schedule / test-push / test-push-tick / verify-notify-route）；
5. 登记：地图 9.4 节 + 文末日志。

**11 板块**：用药 / 待办 / 习惯 / 喝水 / 运动 / 478 / 戒除 / 自定义 / 倒数日 / 还款 / 小结。
**3 渠道**：企业微信 / 邮件 / 浏览器。

### SOP-3 · 发布出包

**为什么有这张卡**：v248 事故——`status` 接口 200 不代表站正常（连库接口全 500 时它照样 200）。
发布后必须三条全绿才算发对。

**步骤**：
1. **打包前三查**：①`git log -3` 核 HEAD 与版本号；②`git status --short` 有未提交改动 = 有会话在工作，停下问陛下；③`curl` 线上 SW 的 `VER` 核对线上现状；
2. 版本四处同步：`?v=NNN`（replace_all）/ `APP_VERSION` / SW 的 `CACHE` / SW 的 `VER`；
3. `python tools/make_release.py`（**默认取 HEAD 已提交内容**，不要用 `--worktree`）；
4. 包备好**即停**，不主动上传，等陛下传完；
5. 陛下确认线上已更新后，跑 `python tools/smoke_test.py --expect vNNN`；
6. 登记：`HANDOFF.md` 流水 + `CHANGE-MAP.md` 文末日志。

**版本被占用**：并行会话可能已经 bump 了相邻版本号（v257 / v303 都被抢过），此时**顺延**，不要覆盖对方。
"""


def main():
    ap = argparse.ArgumentParser(description='生成 docs/AI-CONTEXT.md 弹药包')
    ap.add_argument('--dry', action='store_true', help='只打印统计，不写文件')
    ap.add_argument('--stats', action='store_true', help='打印覆盖率详情')
    args = ap.parse_args()

    if not os.path.isfile(INDEX):
        sys.stderr.write('找不到 index.html：%s\n' % INDEX)
        return 1

    lines = read_lines(INDEX)
    funcs = scan_functions(lines)
    actions = scan_actions(lines)
    data_acts = scan_data_acts(lines)
    fields = scan_state_fields(lines)
    map_tests = scan_map_tests()

    # 供 SOP 锚点用的行号
    anchors = {}
    for sec, name, lineno, duty in funcs:
        if name in ('seedState', 'normalizeState', 'mergeStates', 'repairBackup'):
            anchors.setdefault(name, lineno)

    facts = render_facts(lines, funcs, actions, data_acts, fields)
    body_funcs = render_funcs(funcs)
    body_index = render_funcs_index(funcs)
    body_acts = render_data_acts_summary(data_acts, actions)
    body_acts_full = render_data_acts(data_acts, actions)
    body_fields = render_fields(fields)
    body_tests = render_tests(map_tests)

    if args.stats:
        cov = sum(1 for _, _, _, d in funcs if d)
        print('函数 %d，有注释 %d（%d%%）' % (len(funcs), cov, round(cov * 100 / max(len(funcs), 1))))
        print('data-act %d，有 handler %d' % (len(data_acts), sum(1 for k in data_acts if k in actions)))
        print('state 字段 %d：%s' % (len(fields), ', '.join(fields)))
        print('SOP 锚点：', anchors)
        missing = [k for k in ('seedState', 'normalizeState', 'mergeStates', 'repairBackup') if k not in anchors]
        if missing:
            print('⚠ 缺锚点：', missing)
        nogh = [k for k in data_acts if k not in actions]
        if nogh:
            print('无 handler 的 data-act（%d）：%s' % (len(nogh), ', '.join(sorted(nogh))))
        return 0

    if args.dry:
        print(facts)
        print()
        print('函数 %d 个，分组 %d 个' % (len(funcs), len({s for s, _, _, _ in funcs})))
        return 0

    # 读现有文件（没有就用骨架），只替换 AUTO 段
    if os.path.isfile(OUT):
        with io.open(OUT, encoding='utf-8', newline='') as fh:
            text = fh.read().replace('\r\n', '\n')
        template = text
    else:
        template = SKELETON

    # SOP 锚点的 @@L:xxx@@ 占位也要替换
    for key, lineno in anchors.items():
        template = template.replace('@@L:%s@@' % key, str(lineno))
    for key in ('seedState', 'normalizeState', 'mergeStates', 'repairBackup'):
        template = re.sub(r'@@L:%s@@' % key, str(anchors.get(key, '?')), template)
    template = template.replace('@@FUNC_COUNT@@', str(len(funcs)))

    ok = True
    for tag, body in (('FACTS', facts), ('FUNCINDEX', body_index),
                      ('DATAACTS', body_acts), ('FIELDS', body_fields),
                      ('TESTS', body_tests)):
        template, done = replace_block(template, tag, body)
        if not done:
            sys.stderr.write('⚠ 未找到 @@AUTO:%s@@ 标记，跳过\n' % tag)
            ok = False

    if not ok and os.path.isfile(OUT):
        sys.stderr.write('现有文件缺少标记，为免吞掉手写内容，已中止。请先按骨架补回标记。\n')
        return 2

    with io.open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(template)

    # 附录：完整函数明细（整份重写，无标记、无手写内容，纯粹是生成物）
    appendix = ['# AI-CONTEXT 附录 · 完整函数清单', '',
                '> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。',
                '> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。',
                '> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。', '',
                '---', '', body_funcs, '', '---', '',
                '## data-act 全量', '',
                '> 主文件只用统计；需要具体键时才来这里查。', '',
                body_acts_full, '']
    with io.open(OUT_FUNCS, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(appendix))

    cov = sum(1 for _, _, _, d in funcs if d)
    print('已写入 %s' % OUT)
    print('已写入 %s' % OUT_FUNCS)
    print('  函数 %d（注释覆盖 %d%%）｜ data-act %d ｜ state 字段 %d ｜ 分组 %d'
          % (len(funcs), round(cov * 100 / max(len(funcs), 1)), len(data_acts),
             len(fields), len({s for s, _, _, _ in funcs})))
    return 0


if __name__ == '__main__':
    sys.exit(main())
