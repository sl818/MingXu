#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""明序 · 前端选择器契约索引生成器（e2e/contracts.json）

用途：把「测试脚本依赖了哪些选择器」反过来索引成「选择器 → 谁在用」，
让后续的 tools/impact.py 能按改动点算出要跑哪几个 e2e 脚本，不必靠人记。

产出：e2e/contracts.json
  {
    "generated_at": ..., "head": ...,
    "summary": {...},                  # 口径、三态计数、对账数字（见下）
    "selectors": {".hc-btn": {"kind":"class","state":"valid",
                              "found_in":["index.html:12345"], "tests":[...], "refs":N}},
    "data_acts": {"habit-ok": {"state":"valid","found_in":[...],"tests":[...],"refs":N}},
    "attrs":     {"[data-nav=\"today\"]": {"kind":"attr", ...}}
  }
  三张表都带反向索引 tests（非空、数组、按文件名排序），这是批 3 的输入。

三态（不是二值，别偷懒）：
  valid   源码里查得到；found_in 给出命中位置（最多 5 处）
  missing 查不到，但至少有一个**绿的**脚本在用它 —— 多半是运行时拼串生成类名，
          **不是错误**，禁止当失败处理、禁止手工删
  dead    查不到，且用它的脚本**全部**在 tools/e2e-known-red.txt 里 —— 这才是真腐化
  （口径说明：只要有任一绿脚本引用，就判 missing 而不是 dead。因为绿脚本能跑通，
    说明该选择器在运行时确实存在；把红脚本的嫌疑单独算成 dead 会误伤。）

提取口径：e2e/*.py 里的**字面量选择器**（176 个 = 目录下 178 个 py 去掉
_boot.py / _fixture.py 两个下划线开头的辅助模块；.mjs 与 php 单测不扫）
  - 形式：'.xxx' / '#xxx' / '[data-act="xxx"]' / '[data-x="xxx"]'
  - 用 ast 遍历字符串常量（比纯正则稳：能处理嵌套引号、f-string、三引号），
    再对字符串内容跑选择器识别。**能识别嵌在 JS 片段里的选择器**——
    大量脚本在 pg.evaluate 里写 querySelector('.x') / locator('.x') / $('.x')，
    做法是整段与「外层字符串里的引号内片段」都扫一遍（不能因为整段像选择器就跳过）。
  - 排除规则（全部显式写在 looks_like_selector 里，不靠运气）：
    小数（.5）、文件后缀（.py/.css/.json/.png…）、CSS 声明与 media 条件（含 ; { } @media）、
    URL 片段（含 ://）、纯英文句子（字符白名单会挡掉大部分）、十六进制色值（#fff）、
    裸后缀字符串（'.py'）、类型选择器不是真 HTML 标签的伪选择器（t.db / php.exe / PIL.Image）、
    含 => / function / window. / document. 的 JS 语句（整段挡，引号内的选择器仍照扫）。
  - 令牌级再排一类（在 tokenize 里，见 is_method_call）：**方法调用**。
    `pg.on(` / `page.once(` / `pg.wait_for_function(` / `Object.assign(` 里的 `.name`
    是方法名，不是类名；判据是「点号前是标识符或 `)`，点号后紧跟 `(`」，
    因此 `.pip.on` / `.hc-btn.yes.on` / `:not(.on)` 这些真实类名一律保留。
  - 源码检索范围：index.html、assets/app.css、assets/theme-v2.css、assets/ui/*.js
    （v331 起纳入 ui 模块；此前只扫前三个，搬迁后 valid 会假性下跌）
  - 通用状态类（`generic` 字段，见 generic_keys）：`.on` / `.done` / `.ok` / `.is-today`
    这类「跨组件开关标记」在测试里从不当独立选择器用，只做复合体后缀。
    它们**照旧入表、tests 照旧记全**，只打一个 generic 标记 —— 是否忽略由
    tools/impact.py 按「本次改动里有没有具体键」决定（见其 front_keys 过滤）。

已知局限（都已实测过，写在这里免得后来者当成 bug）：
  · 散文里出现的 `.xxx`（如断言失败信息）会被计入——实测当前 176 个脚本里 0 例。
  · 测试自己注入的属性（如 page.evaluate 里 setAttribute('data-id','t1')）会被判
    missing，因为它本来就不在源码里。
  · data-act 的模板串 `[data-act="%s"]` 被丢弃（它不是契约，是代码），因此
    data_acts 的 total 比 index.html 的字面量去重数小。

可用性（可重入）：键排序、不写绝对路径、不写 mtime；连续两次运行除 generated_at
外逐字节一致。抽查请用 `--sample N`（只扫前 N 个脚本、不落盘）。

用法：
    python tools/gen_contracts.py                 # 全量写 e2e/contracts.json
    python tools/gen_contracts.py --sample 3      # 小样本试跑，只打印不落盘
    python tools/gen_contracts.py --dry           # 全量试跑，只打印不落盘
"""
import argparse
import ast
import datetime
import io
import json
import os
import re
import subprocess
import sys
import warnings

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E2E = os.path.join(ROOT, 'e2e')
OUT = os.path.join(E2E, 'contracts.json')
KNOWN_RED = os.path.join(ROOT, 'tools', 'e2e-known-red.txt')
SOURCES = ['index.html', os.path.join('assets', 'app.css'), os.path.join('assets', 'theme-v2.css')]
# 阶段 3（v330 起）界面函数搬进 assets/ui/*.js，选择器与 class 也随之出走；
# 只扫 index.html + css 会把它们全判成 missing（v331 实测 valid 132 → 107）。这里动态补齐。
UI_DIR = os.path.join('assets', 'ui')


def source_files():
    files = list(SOURCES)
    ui_abs = os.path.join(ROOT, UI_DIR)
    if os.path.isdir(ui_abs):
        for fn in sorted(os.listdir(ui_abs)):
            if fn.endswith('.js'):
                files.append(os.path.join(UI_DIR, fn))
    return files

# 文档 §4.1 点名的 13 个已知 missing。它们的存在本身就是结论（JS 拼串），
# 既不是错误也不许手工删；生成后逐一核对是否真的落在 missing 里。
KNOWN_MISSING = ['cal-day', 'essay-item', 'essay-row', 'habit-name', 'heat-cell', 'hstat-row',
                 'med-name', 'page-link', 'scard', 'stats-top', 'today-head', 'vital-name',
                 'ww-lbl-band']

# ---------------------------------------------------------------- 正则：选择器文本识别

# 外层字符串里再嵌的引号片段（JS 片段里的 querySelector('.x') 靠这一步切开）
RE_INNER_QUOTED = re.compile(r"""'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`""")
# 去除文本断言伪类：:text-is('今天') / :has-text('…') —— 括号里是文案不是选择器
RE_TEXT_PSEUDO = re.compile(r""":(?:text-is|has-text|text|contains)\(\s*(["'])(?:\\.|(?!\1).)*\1\s*\)""")
# 选择器里允许出现的字符（挡住散文、中文文案、JSON、日志行）
RE_SEL_CHARS = re.compile(r"""^[\sA-Za-z0-9_\-#\[\]="'()>:+~*,^$|%.]+$""")
# 文件后缀（排除 'foo.py' 这类，否则 .py 会被当成类名 py）
RE_FILE_EXT = re.compile(
    r'^[\w./\\-]+\.(?:py|mjs|js|css|json|png|jpe?g|gif|svg|html?|md|txt|php|ico|webp|log|ics|'
    r'zip|xlsx?|pdf|csv|ya?ml|toml|ini|sh|bat|ps1|lock)$', re.I)
# 裸后缀字符串：'.py' / '.js' / '.git'（正则上面那条要求点前有名字，管不到这种）
EXT_WORDS = frozenset((
    'py mjs js jsx ts tsx css json png jpg jpeg gif svg html htm md txt php ico webp log ics '
    'zip xlsx xls pdf csv yaml yml toml ini sh bat ps1 lock db exe git rar 7z mp4 mp3 wav '
    'woff woff2 ttf eot map min bak tmp').split())
# HTML 标签白名单。类型选择器必须是真标签，否则 't.db' / 'php.exe' / 'PIL.Image' /
# 'lifeboard.state.v2' 这些「属性访问被当成选择器」的会全进来（实测多出几十个假类名）。
HTML_TAGS = frozenset((
    'a abbr address area article aside audio b base bdi bdo blockquote body br button canvas '
    'caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed '
    'fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html i '
    'iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript '
    'object ol optgroup option output p param picture pre progress q rp rt ruby s samp script '
    'section select slot small source span strong style sub summary sup table tbody td template '
    'textarea tfoot th thead time title tr track u ul var video wbr '
    'svg path g circle rect line polyline polygon ellipse text tspan defs use symbol clippath '
    'lineargradient radialgradient stop mask pattern foreignobject').split())
# 小数（.5 / 1.5），不是类名
RE_DECIMAL = re.compile(r'^[+-]?\d*\.\d+$')
# 「像个选择器」的最低门槛：必须有 class / id / data-* 之一
RE_TOKEN_HINT = re.compile(r'[.#][A-Za-z_]|\[\s*data-')
# JS 语句特征：箭头函数 / 关键字 / 方法链。命中即整段不是选择器，
# 但**不影响**继续从其引号内片段里取选择器（pg.evaluate 的常见形态）。
RE_JS_NOISE = re.compile(
    r'=>|\b(?:function|return|window|document|console|typeof|new|await|async)\b|\)\s*[.;\[]|\[\s*\.\.\.')
# 十六进制色值（#fff / #2C68FF），不是 id
RE_HEX = re.compile(r'^[0-9a-fA-F]{3,8}$')

# ---------------------------------------------------------------- 正则：从选择器切令牌

RE_DATA_ACT_SEL = re.compile(
    r"""\[\s*data-act\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]+))\s*\]""")
RE_DATA_ATTR_SEL = re.compile(
    r"""\[\s*(data-[a-z][a-z0-9-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]+)))?\s*\]""")
RE_ATTR_ANY = re.compile(r'\[[^\]]*\]')
# 属性值里的模板信号：%s / ${x} / a+b / $var —— 运行时拼的，不是字面量
RE_TEMPLATE_VAL = re.compile(r'[%{}$+]')
RE_CLASS_TOKEN = re.compile(r'\.([A-Za-z_][\w-]*)')
RE_ID_TOKEN = re.compile(r'#([A-Za-z_][\w-]*)')
# 方法调用判定用的「点号后紧跟 (」：`.name` → 方法/属性名，不是类名选择器。
RE_CALL_PAREN = re.compile(r'\s*\(')

# ---------------------------------------------------------------- 正则：源码侧索引

RE_SRC_CLASS_SEL = re.compile(r'\.([A-Za-z_][\w-]*)')
# class 属性取值：**不要求闭合引号配对**。JS 拼串时闭合引号不在同一字面量内，例如
#   '<div class="mh med-mh' + (isPrn(med) ? ' prn' : '') + '" ...>'
# 这里取「class=" 之后直到 同引号 / 换行 / 字符串拼接符 + 之前」的片段，交给下面按空白
# 切分、逐 token 去掉边缘引号再精确比对。
# ⚠ 不做子串匹配、不用 \b 词边界：class="weight-stat-row" 里的 stat-row 必须**不**算命中
#   （CSS 的 .stat-row 并不匹配它），判定只认「切分后的 token == 类名」。
RE_SRC_CLASS_ATTR = re.compile(r"""class\s*=\s*(["'])(.*?)(?=\1|\n|\+|$)""", re.S)
RE_SRC_CLASS_LIST = re.compile(r"""classList\.(?:add|remove|toggle|contains)\(\s*(["'])([^"']*)\1""")
RE_SRC_ID_SEL = re.compile(r'#([A-Za-z_][\w-]*)')
RE_SRC_ID_ATTR = re.compile(r"""\bid\s*=\s*(["'])([^"']*)\1""")
RE_SRC_DATA_ACT = re.compile(r'data-act\s*=\s*"([^"]*)"')
RE_SRC_DATA_ATTR = re.compile(r'\b(data-[a-z][a-z0-9-]*)\s*=\s*"([^"]*)"')
RE_SRC_DATA_BOOL = re.compile(r'\b(data-[a-z][a-z0-9-]*)\b')
# 动作名合法形态。index.html 有 2 处（:7780 / :7895，med-take / med-undo）是 JS 拼串
# `data-act="' + a + '"`，正则会把 `' + a + ` 当值捞出来 —— 用这个白名单挡掉，
# 于是「带完整字面量值的出现次数」= 427 - 2 = 425，去重 = 262。
RE_ACT_NAME = re.compile(r'^[a-z0-9][a-z0-9_-]*$')
# ACTIONS 表里的键：'habit-ok': handler —— 有 handler 也算源码里有
RE_SRC_ACT_KEY = re.compile(r"""^\s{2,8}'([a-z0-9][a-z0-9-]*)'\s*:""")
# 源码侧「看板口径」类名（对照 392 用）：HTML class 属性 + CSS/JS 的 .x
MAX_FOUND_IN = 5


def read_text(path):
    with io.open(path, encoding='utf-8', newline='') as fh:
        return fh.read().replace('\r\n', '\n').replace('\r', '\n')


def git_head():
    """当前 HEAD 短哈希。只作快照标记，取不到就留空，绝不因此失败。"""
    try:
        out = subprocess.check_output(
            ['git', 'rev-parse', '--short', 'HEAD'], cwd=ROOT,
            stderr=subprocess.DEVNULL)
        return out.decode('utf-8', 'replace').strip()
    except Exception:
        return ''


# ---------------------------------------------------------------- 1. 选择器文本识别

def strip_text_pseudo(s):
    """去掉 :text-is('文案') 之类，括号里是可见文案、不是选择器。"""
    return RE_TEXT_PSEUDO.sub(' ', s)


def looks_like_selector(raw):
    """判断一个字符串是否是 CSS 选择器；是则返回规范化文本，否则 None。

    排除规则按顺序写在下面，每一条都是实测踩过的坑：
      1. 空/超长 —— 超长基本是整段 JS，交给 inner-quoted 拆分去处理
      2. 含 ; { } —— CSS 声明块 / JS 语句，整段不是选择器
      3. 含 :// —— URL
      4. @media / @supports —— 媒体条件
      5. 文件后缀 —— 'foo.py' / 'style.css'
      6. 小数 —— '.5' / '1.5'
      7. 字符白名单 —— 中文文案、JSON、日志行会被挡掉
      8. 必须含 class/id/data-* 之一 —— 纯标签名（div）不算契约
    """
    if not raw:
        return None
    s = ' '.join(strip_text_pseudo(raw).split())
    if not s or len(s) > 240:
        return None
    if any(ch in s for ch in ';{}'):
        return None
    if '://' in s or '@media' in s or '@supports' in s or 'url(' in s:
        return None
    if RE_FILE_EXT.match(s):
        return None
    if RE_DECIMAL.match(s):
        return None
    if not RE_SEL_CHARS.match(s):
        return None
    if not RE_TOKEN_HINT.search(s):
        return None
    # 9. 裸后缀：'.py' / '.js' / '.git' —— 不是类名
    if re.match(r'^\.[A-Za-z0-9]{1,6}$', s) and s[1:].lower() in EXT_WORDS:
        return None
    # 10. 类型选择器必须是真 HTML 标签：'t.db' / 'php.exe' / 'PIL.Image' / 'lifeboard.state.v2'
    #     都是 Python 里的属性访问被误当选择器，靠标签白名单一次挡掉。
    for part in re.split(r'[\s>+~,]+', s):
        if not part or part[0] in '.#[:*':
            continue
        m = re.match(r'^([A-Za-z][\w-]*)', part)
        if not m or m.group(1).lower() not in HTML_TAGS:
            return None
    # 11. JS 片段：'() => window.__an' 里的 .__an 是属性访问，不是类名。
    #     这一条只挡「整段」，引号内片段仍会照扫（当初漏掉 .med-name 就是因为在
    #     整段通过后提前 return，结果整串被按属性选择器清洗掉了）。
    if s.startswith('(') or RE_JS_NOISE.search(s):
        return None
    return s


def unescape_inner(s):
    return s.replace("\\'", "'").replace('\\"', '"').replace('\\\\', '\\')


def selector_candidates(text):
    """从一个 py 字符串常量里取出所有候选选择器文本。

    两条路都要走：整段本身就是选择器（最常见），以及整段是 JS 片段、
    引号里才是选择器（pg.evaluate / querySelector / locator / $ 的常见形态）。
    不能因为整段通过就跳过第二条——那样 `() => [...querySelectorAll('.med-row .med-name')]`
    这种会被按属性选择器整段洗掉。
    """
    out = []
    whole = looks_like_selector(text)
    if whole:
        out.append(whole)
    for m in RE_INNER_QUOTED.finditer(text):
        inner = m.group(1) or m.group(2) or m.group(3) or ''
        hit = looks_like_selector(unescape_inner(inner))
        if hit and hit not in out:
            out.append(hit)
    return out


def is_method_call(s, start, end):
    """`s[start:end]` 是 `.name` 且属于方法调用时返回 True。

    判据（**不是给某个名字打特例**）：点号前紧邻一个标识符字符（或链式调用的 `)`），
    点号后紧跟 `(` —— 这是成员访问/方法调用，`.name` 是方法名，不是类名选择器。
      命中：pg.on( / page.once( / pg.wait_for_function( / Object.assign( / el.closest(
      保留：.pip.on / .hc-btn.yes.on / .is-on / `:not(.on)`（后面是 `)`，不是 `(`）
    依据：`.on` 作为 class token 出现在选择器串或 class="..." 里时，后面不会跟 `(`。
    """
    if start <= 0:
        return False
    prev = s[start - 1]
    if not (prev.isalnum() or prev in '_$)'):
        return False
    return bool(RE_CALL_PAREN.match(s[end:]))


# ---------------------------------------------------------------- 通用状态类（generic）

# 通用状态类的判定阈值（见 generic_keys 的理由）。改这两个数字必须重跑 12 例回测：
# 放宽会误伤真实类名（漏跑），收紧则扰不动 `.on` 这类噪音。
GENERIC_MIN_TAIL = 3
GENERIC_MIN_HOSTS = 2


def class_positions(sel):
    """每个 `.class` 令牌在复合体里的位置：'head'（独立出现）还是 'tail'（挂在限定符后）。

    判据用**原串的前一个字符**，不看去掉属性选择器之后的残串 —— 否则
    `[data-day].on` 的 `.on` 会被当成独立选择器（实测踩过这个坑）。
      · 前邻是标识符      → 挂在标签或上一个类后面，host = 该标识符（.pop.on → 'pop'）
      · 前邻是 `]`        → 挂在属性选择器后面，host = 该 `[..]`
      · 前邻是 `(` / `)`  → 伪类内部，host = 该 `:pseudo`（:not(.on) 是反向引用，同样算 tail）
      · 其余（行首/空格/组合符/逗号）→ head，独立出现
    """
    out = []
    for m in RE_CLASS_TOKEN.finditer(sel):
        name, p = m.group(1), m.start()
        if p == 0:
            out.append((name, 'head', ''))
            continue
        c = sel[p - 1]
        if c.isalnum() or c in '_-':
            mm = re.search(r'([A-Za-z][\w-]*)$', sel[:p])
            out.append((name, 'tail', mm.group(1) if mm else '?'))
        elif c == ']':
            j = sel.rfind('[', 0, p)
            out.append((name, 'tail', sel[j:p] if j >= 0 else '[?'))
        elif c in '()':
            j = sel.rfind('(', 0, p)
            mm = re.search(r'(:[A-Za-z-]+)$', sel[:j]) if j > 0 else None
            out.append((name, 'tail', mm.group(1) if mm else '('))
        else:
            out.append((name, 'head', ''))
    return out


def generic_keys(pos_stats):
    """通用状态类：**从不独立出现**（head == 0）、至少挂在 3 个复合体后缀上、
    且宿主 ≥ 2 种。三者缺一不可：

      · head == 0 —— 没有任何脚本拿它单独选择元素，所以它只在「配合宿主」时才有意义；
        这一条同时保证了「去掉它不会丢脚本」：同一条选择器里宿主也被收了键。
      · tail ≥ 3  —— 一次两次可能只是写法偏好，3 次起才算习惯性的状态后缀。
      · hosts ≥ 2 —— 只挂在一个宿主上的（`.yes` 只在 `.hc-btn` 后面）是变体类，不是通用态；
        真正的通用态是 `.on` / `.done` / `.ok` / `.is-today` 这种跨组件的开关标记。
    """
    return {n for n, st in pos_stats.items()
            if st['head'] == 0 and st['tail'] >= GENERIC_MIN_TAIL
            and len(st['hosts']) >= GENERIC_MIN_HOSTS}


def tokenize(sel):
    """选择器文本 → (classes, ids, acts, attrs)。

    两个归并决定（理由写在这里，免得后来者以为是漏了值）：
      · data-act 按**动作名**建键（值就是分派键，必须精确）；
        模板串 `[data-act="%s"]` 这种运行时拼的名字直接丢弃 —— 它不是契约，是代码。
      · 其它 data-* 保留**完整值**做键（`[data-nav="today"]`），这样批 3 能精确定位
        「改了 today 这条导航要跑哪几个脚本」；但三态判定只到**属性名**粒度——
        因为 176 个脚本里的属性值大量是运行时拼的（模板串 / 变量 / 测试夹具日期），
        按值判定会产出 140+ 条恒 missing 的噪音。值里带 % { } $ + 的一律丢弃（不是字面量）。
    """
    classes, ids, acts, attrs = [], [], [], []

    def _act(m):
        val = m.group(1) or m.group(2) or m.group(3)
        if val and RE_ACT_NAME.match(val):
            acts.append(val)
        return ' '

    def _attr(m):
        name = m.group(1)
        val = m.group(2) or m.group(3) or m.group(4)
        if name == 'data-act':          # 已由 _act 收走，避免重复
            return ' '
        if val and RE_TEMPLATE_VAL.search(val):
            return ' '                  # 运行时拼的值，不是字面量
        attrs.append('[%s="%s"]' % (name, val) if val else '[%s]' % name)
        return ' '

    rest = RE_DATA_ACT_SEL.sub(_act, sel)
    rest = RE_DATA_ATTR_SEL.sub(_attr, rest)
    # 剩下的属性选择器整体丢弃：a[href$=".pdf"] 里的 .pdf 不是类名
    rest = RE_ATTR_ANY.sub(' ', rest)

    for m in RE_CLASS_TOKEN.finditer(rest):
        if is_method_call(rest, m.start(), m.end()):
            continue                    # pg.on( / Object.assign( —— 方法名，不是类名
        classes.append(m.group(1))
    for m in RE_ID_TOKEN.finditer(rest):
        name = m.group(1)
        if is_method_call(rest, m.start(), m.end()):
            continue                    # #x 后面紧跟 ( 同样不是 id 选择器
        if RE_HEX.match(name):          # #fff 是色值不是 id
            continue
        ids.append(name)
    return classes, ids, acts, attrs


def string_literals(path):
    """ast 遍历取全部字符串常量（含 f-string 的常量片段）。语法错误返回 None。

    用 ast 而不是正则：能正确处理嵌套引号、三引号、f-string、转义；
    顺手吞掉 SyntaxWarning（被测脚本里常有 '\\s' 这类未转义反斜杠，
    与本脚本无关，不该污染输出）。
    """
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            tree = ast.parse(read_text(path), filename=path)
    except SyntaxError:
        return None
    return [n.value for n in ast.walk(tree)
            if isinstance(n, ast.Constant) and isinstance(n.value, str)]


# ---------------------------------------------------------------- 2. 源码侧索引

def build_source_index():
    """扫 index.html + 两个 css + assets/ui/*.js，建「名字 → 命中位置」索引。一遍过，不按令牌重扫。"""
    idx = {'class': {}, 'id': {}, 'act': {}, 'attr': {}, 'all_class': set()}
    for rel in source_files():
        path = os.path.join(ROOT, rel)
        if not os.path.isfile(path):
            continue
        lines = read_text(path).split('\n')
        for lineno, line in enumerate(lines, 1):
            where = '%s:%d' % (rel.replace(os.sep, '/'), lineno)
            for m in RE_SRC_CLASS_LIST.finditer(line):
                for tok in m.group(2).split():
                    if not re.match(r'^[A-Za-z_][\w-]*$', tok):
                        continue
                    idx['class'].setdefault(tok, []).append(where)
                    idx['all_class'].add(tok)
            for m in RE_SRC_CLASS_ATTR.finditer(line):
                for tok in m.group(2).split():
                    # 拼串断点前最后一个 token 会带尾引号（'med-mh\''），去掉边缘引号后
                    # 再要求整体匹配类名形态 —— 既修掉漏判，又不会退化成子串匹配。
                    tok = tok.strip('\'"')
                    if not re.match(r'^[A-Za-z_][\w-]*$', tok):
                        continue
                    idx['class'].setdefault(tok, []).append(where)
                    idx['all_class'].add(tok)
            for m in RE_SRC_CLASS_SEL.finditer(line):
                idx['class'].setdefault(m.group(1), []).append(where)
                idx['all_class'].add(m.group(1))
            for m in RE_SRC_ID_ATTR.finditer(line):
                val = m.group(2).strip()
                if val and re.match(r'^[A-Za-z_][\w-]*$', val):
                    idx['id'].setdefault(val, []).append(where)
            for m in RE_SRC_ID_SEL.finditer(line):
                if not RE_HEX.match(m.group(1)):
                    idx['id'].setdefault(m.group(1), []).append(where)
            for m in RE_SRC_DATA_ACT.finditer(line):
                if RE_ACT_NAME.match(m.group(1)):
                    idx['act'].setdefault(m.group(1), []).append(where)
            m = RE_SRC_ACT_KEY.match(line)
            if m:
                idx['act'].setdefault(m.group(1), []).append(where)
            # 其它 data-* 选择器：带值的记精确键，裸属性（[data-pop-yes]）记属性名键
            for m in RE_SRC_DATA_ATTR.finditer(line):
                idx['attr'].setdefault('[%s="%s"]' % (m.group(1), m.group(2)), []).append(where)
            for m in RE_SRC_DATA_BOOL.finditer(line):
                idx['attr'].setdefault('[%s]' % m.group(1), []).append(where)
    return idx


def dedup_cap(items, cap=MAX_FOUND_IN):
    seen, out = set(), []
    for it in items:
        if it in seen:
            continue
        seen.add(it)
        out.append(it)
        if len(out) >= cap:
            break
    return out


# ---------------------------------------------------------------- 3. 汇总

def load_known_red():
    if not os.path.isfile(KNOWN_RED):
        return set()
    out = set()
    for line in read_text(KNOWN_RED).split('\n'):
        s = line.strip()
        if s and not s.startswith('#'):
            out.add(s)
    return out


def collect(scripts, pos_stats=None):
    """scripts: [(basename, path)] → 选择器/动作的引用表。

    pos_stats 非 None 时顺带累积「类名在复合体里的位置」统计（generic 判定用）。
    """
    sel_refs = {}        # key → {'kind','tests':set,'refs':int}
    act_refs = {}
    parse_errors = []
    rough_classes = set()    # 粗口径：'.class' 字面量，只为和 575 对账
    whole_classes = set()    # 严口径：只认「整段即选择器」的字符串，与令牌级口径对账

    for name, path in scripts:
        texts = string_literals(path)
        if texts is None:
            parse_errors.append(name)
            continue
        # 粗口径只扫原始文本，不做任何校验（对照 575）
        for m in re.finditer(r"""['"]\.([A-Za-z][\w-]*)""", read_text(path)):
            rough_classes.add(m.group(1))
        for text in texts:
            whole = looks_like_selector(text)
            if whole:
                whole_classes.update(tokenize(whole)[0])
            for sel in selector_candidates(text):
                if pos_stats is not None:
                    for cname, ckind, chost in class_positions(sel):
                        st = pos_stats.setdefault(cname, {'head': 0, 'tail': 0, 'hosts': set()})
                        st[ckind] += 1
                        if ckind == 'tail':
                            st['hosts'].add(chost)
                classes, ids, acts, attrs = tokenize(sel)
                for c in classes:
                    _bump(sel_refs, '.' + c, 'class', name)
                for i in ids:
                    _bump(sel_refs, '#' + i, 'id', name)
                for a in attrs:
                    _bump(sel_refs, a, 'attr', name)
                for a in acts:
                    _bump(act_refs, a, 'act', name)
    return sel_refs, act_refs, parse_errors, rough_classes, whole_classes


def _bump(table, key, kind, test):
    slot = table.get(key)
    if slot is None:
        slot = table[key] = {'kind': kind, 'tests': set(), 'refs': 0}
    slot['tests'].add(test)
    slot['refs'] += 1


def resolve(key, slot, src_index, known_red):
    """三态判定：valid / missing / dead + found_in。"""
    if slot['kind'] == 'act':
        found = src_index['act'].get(key, [])
    elif slot['kind'] == 'id':
        found = src_index['id'].get(key[1:], [])
    elif slot['kind'] == 'class':
        found = src_index['class'].get(key[1:], [])
    else:                       # attr：键带完整值，但判定只到属性名粒度
        m = re.match(r'^\[(data-[a-z0-9-]+)(?:=.*)?\]$', key)
        found = src_index['attr'].get('[%s]' % m.group(1), []) if m else []

    tests = sorted(slot['tests'])
    red = [t for t in tests if t in known_red]
    if found:
        state = 'valid'
    elif tests and len(red) == len(tests):
        state = 'dead'
    else:
        state = 'missing'
    entry = {'state': state, 'found_in': dedup_cap(found), 'tests': tests, 'refs': slot['refs']}
    if slot['kind'] != 'act':
        entry['kind'] = slot['kind']
    if state == 'dead':
        entry['dead_tests'] = red
    return entry


def _kind_counts(table, kind):
    """按 kind 分组的 valid/missing/dead 小计（summary 里与 392 对账用）。"""
    c = {'total': 0, 'valid': 0, 'missing': 0, 'dead': 0}
    for e in table.values():
        if e.get('kind') == kind:
            c['total'] += 1
            c[e['state']] += 1
    return c


def build(sample=0, head=None):
    names = sorted(fn for fn in os.listdir(E2E)
                   if fn.endswith('.py') and not fn.startswith('_'))
    if sample:
        names = names[:sample]
    scripts = [(fn, os.path.join(E2E, fn)) for fn in names]

    pos_stats = {}
    sel_refs, act_refs, parse_errors, rough_classes, whole_classes = collect(scripts, pos_stats)
    known_red = load_known_red()
    src = build_source_index()

    resolved = {k: resolve(k, v, src, known_red) for k, v in sorted(sel_refs.items())}
    # 文档 §4.1 的 selectors 只装 class / id（示例键 .hc-btn、kind "class"）。
    # 其它 data-* 属性选择器（[data-nav="today"] 等）单列一张表，避免把
    # 「392 类名口径」搅浑——它们的语义与类名不同（属性值会被 JS 拼串生成）。
    selectors = {k: v for k, v in resolved.items() if v['kind'] != 'attr'}
    # 通用状态类只打标记、**不删键**：键仍在表里（tests 照旧），由 impact.py 决定
    # 「同一次改动里已有具体键时就不要它」——删除等于丢真实覆盖，会造成漏跑。
    generic = {'.' + n for n in generic_keys(pos_stats) if '.' + n in selectors}
    for k in generic:
        selectors[k]['generic'] = True
    attrs = {k: v for k, v in resolved.items() if v['kind'] == 'attr'}
    data_acts = {k: resolve(k, v, src, known_red) for k, v in sorted(act_refs.items())}

    def counts(table):
        c = {'total': len(table), 'valid': 0, 'missing': 0, 'dead': 0}
        for e in table.values():
            c[e['state']] += 1
        return c

    # ---- 对照数字（只为解释口径差异，不参与三态判定）
    index_html = read_text(os.path.join(ROOT, 'index.html'))
    act_vals = re.findall(r'data-act\s*=\s*"([^"]*)"', index_html)
    act_clean = [v for v in act_vals if RE_ACT_NAME.match(v)]
    # 实测：open_quotes 427；with_value 427（5 处是 JS 拼串，`data-act="' + x + '"`）；
    # valid_names 422；unique 258。文档写的「2 处拼串 / 字面量 425 / 去重 262」是 grep
    # 口径（把拼串残片也当成一个值），差别就在这里，不改规则去贴近它。
    doc_act = {
        'open_quotes': index_html.count('data-act="'),
        'with_value': len(act_vals),
        'valid_names': len(act_clean),
        'unique': len(set(act_clean)),
    }

    class_keys = [k for k, e in selectors.items() if e.get('kind') == 'class']
    id_keys = [k for k, e in selectors.items() if e.get('kind') == 'id']
    src_classes = src['all_class']
    test_classes = set(k[1:] for k in class_keys)
    rough_found = len([c for c in rough_classes if c in src_classes])
    whole_found = len([c for c in whole_classes if c in src_classes])

    sel_counts = counts(selectors)
    act_counts = counts(data_acts)
    attr_counts = counts(attrs)

    summary = {
        'rule': ('选择器 = e2e/*.py 中经 CSS 选择器校验的字面量（含 JS 片段里 querySelector / '
                 'locator / $ 的引号内片段）里的 class / id 令牌去重（令牌级，复合选择器按段拆开）；'
                 '排除小数、文件后缀、CSS 声明与 media、URL、散文、十六进制色值、'
                 '「类型选择器不是真 HTML 标签」的伪选择器（t.db / php.exe / PIL.Image），'
                 '以及方法调用（标识符.名( —— pg.on( / Object.assign(）；'
                 'valid 以 index.html + assets/*.css 源码命中为据。'
                 'data_acts 只收「被测试引用过」的动作（tests 必非空），occurrences = 测试侧出现次数；'
                 '其它 data-* 属性选择器单列在 attrs 表（键保留完整值，三态判定到属性名粒度），'
                 '不计入本组 total。'
                 '输入范围：e2e/ 下 178 个 .py 去掉 2 个下划线开头的辅助模块'
                 '（_boot.py / _fixture.py）共 176 个 —— 辅助模块不是可执行脚本，不扫。'),
        'total': sel_counts['total'],
        'valid': sel_counts['valid'],
        'missing': sel_counts['missing'],
        'dead': sel_counts['dead'],
        'by_kind': {
            k: _kind_counts(selectors, k) for k in ('class', 'id')
        },
        'data_acts': {
            'total': act_counts['total'], 'valid': act_counts['valid'],
            'missing': act_counts['missing'], 'dead': act_counts['dead'],
            'occurrences': sum(e['refs'] for e in data_acts.values()),
            # 两侧口径不同、数值不等属正常，写清避免误读：
            #   测试引用侧 = 本表（只含被脚本引用过的动作，tests 必非空）
            #   源码侧     = index.html 的字面量统计，去掉了 4 条 JS 拼串残片
            'scope': {
                'test_side': {'unique': act_counts['total'],
                              'occurrences': sum(e['refs'] for e in data_acts.values())},
                'index_side': {'unique': len(set(act_clean)),
                               'open_quotes': doc_act['open_quotes'],
                               'valid_names': doc_act['valid_names'],
                               'note': ('262 是原始 grep 去重（含 4 条拼串残片）；'
                                        '258 是去掉残片后的去重数；427 是 data-act=" 出现次数。'
                                        '测试侧只覆盖被引用的动作，与源码侧总数不等属正常。')},
            },
        },
        'attrs': {'total': attr_counts['total'], 'valid': attr_counts['valid'],
                  'missing': attr_counts['missing'], 'dead': attr_counts['dead']},
        'known_missing': {
            'expected': len(KNOWN_MISSING),
            'all_present': all('.%s' % k in selectors and selectors['.%s' % k]['state'] == 'missing'
                               for k in KNOWN_MISSING),
            'not_missing': [k for k in KNOWN_MISSING
                            if not ('.%s' % k in selectors
                                    and selectors['.%s' % k]['state'] == 'missing')],
        },
        'generic': {
            'count': len(generic),
            'keys': sorted(generic),
            'detail': {k: {'tail': pos_stats[k[1:]]['tail'],
                           'hosts': len(pos_stats[k[1:]]['hosts']),
                           'tests': len(selectors[k]['tests'])} for k in sorted(generic)},
            'rule': ('通用状态类（generic）= 测试选择器里**从不独立出现**（head = 0）、'
                     '至少 %d 次作为复合体后缀（tail >= %d）且宿主 >= %d 种。'
                     '只打标记、不删键：impact.py 在同一次改动已提取到具体键时跳过它，'
                     '只有改动本身只涉及通用态（如 `.on{...}`）时才兜底使用 —— '
                     '这样既压掉「一改 .xxx.on 就带出全部 32 个脚本」的噪音，'
                     '又不会因为删键丢掉真实覆盖。'
                     % (GENERIC_MIN_TAIL, GENERIC_MIN_TAIL, GENERIC_MIN_HOSTS)),
        },
        'reconcile': {
            'source_classes': len(src_classes),
            'test_classes': len(test_classes),
            'both': len(test_classes & src_classes),
            'test_only': len(test_classes - src_classes),
            'source_only': len(src_classes - test_classes),
            'rough_quote_scan': {'distinct': len(rough_classes), 'found': rough_found},
            'whole_string_only': {'distinct': len(whole_classes), 'found': whole_found},
            'data_act_in_index': doc_act,
            # 与看板口径 392 的差异（只解释，不为了贴近它反调规则）：
            # 本口径是「令牌级」——复合选择器 .a.b 记 2 条，JS 片段里的选择器也算；
            # 看板 392 是「选择器条目」口径，一个字符串一条。两者不可直接比较。
            'class_scope_note': ('本口径 class 计数 %d 为令牌级（复合选择器拆段 + 计入 JS 引号内片段）；'
                                 '看板 392 为选择器条目级（一个字符串一条）。差异来源即这两项，'
                                 '不是同一把尺子，勿直接对齐。' % len(class_keys)),
        },
        'inputs': {'scripts': len(scripts), 'parse_errors': parse_errors,
                   'note': ('176 = e2e/ 下 178 个 .py 减去 _boot.py / _fixture.py 两个'
                            '下划线开头的辅助模块；.mjs 与 php 后端单测不在本表范围。')},
    }

    payload = {
        'generated_at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
        'head': head or git_head(),
        'summary': summary,
        'selectors': selectors,
        'data_acts': data_acts,
        'attrs': attrs,
    }
    return payload, summary


def main():
    ap = argparse.ArgumentParser(description='生成 e2e/contracts.json（前端选择器契约索引）')
    ap.add_argument('--sample', type=int, default=0, metavar='N',
                    help='只扫前 N 个脚本，只打印不落盘（小样本试跑用）')
    ap.add_argument('--dry', action='store_true', help='全量试跑，只打印不落盘')
    ap.add_argument('--head', default=None, metavar='SHA',
                    help=('钉住 head 字段（默认取当前 HEAD）。只改 tools/ 或 docs/ 的提交不该让'
                          '索引「看起来过期」，所以允许沿用生成基线；过期判据由批 3 定义：'
                          'git diff --quiet <head> -- index.html assets api.php api/'))
    args = ap.parse_args()

    payload, summary = build(sample=args.sample, head=args.head)

    print(json.dumps(summary, ensure_ascii=False, indent=2))

    if args.sample or args.dry:
        print('\n[dry] 未写文件')
        return 0

    text = json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True) + '\n'
    with io.open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(text)
    print('\n写出 %s（%d 行 / %.1f KB）'
          % (os.path.relpath(OUT, ROOT).replace(os.sep, '/'),
             text.count('\n'), len(text.encode('utf-8')) / 1024.0))
    return 0


if __name__ == '__main__':
    sys.exit(main())
