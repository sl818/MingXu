"""核对文档里的锚点是否真实存在，防止文档撒谎。

抽四类锚点逐个验证：
  1. 反引号里的 函数名(  → index.html 或 api/*.php 里要有 function 函数名
  2. data-act="x" / 'x': 形式的 ACTIONS 键 → ACTIONS 里要有这个键
  3. 文件路径（api/xxx.php、themes/xxx.css 等）→ 磁盘上要存在
  4. CSS 类名 .xxx → index.html 或 themes/*.css 里要出现

只报"文档提到但代码里没有"的，这是真正会误导下一个人的。

例外：写在「已删除 / 废弃 / 移除」这类说明行里的符号是历史记录，不是撒谎，直接跳过。
否则每删一个功能，那段「vNN 删掉了 xxx」的说明都会变成假报错。
"""
import glob
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 文档都在 docs/ 下（根目录只留 README.md 作入口）
DOCS = ['docs/ARCHITECTURE.md', 'docs/FRONTEND.md', 'docs/BACKEND.md',
        'docs/DATA-MODEL.md', 'docs/README.md', 'docs/HANDOFF.md',
        'docs/DEPLOY.md',
        'docs/REFACTOR-PLAN.md', 'docs/CHANGE-MAP.md',
        # AI 弹药包（函数行号索引）2026-12-06 起；附录 AI-CONTEXT-FUNCS.md 是纯生成物，
        # 里面的函数名全部来自代码扫描，天然不会出现「文档有、代码无」，故不纳入检查。
        'docs/AI-CONTEXT.md',
        'docs/RENAME-PLAN.md',
        'docs/MOVE-OPTIMIZATION.md',
        'docs/SMTP.md', 'README.md',
        # docs/HANDOFF-2026-12-08-交接.md 不纳入检查：它是单次会话的交接快照，
        # 里面必然出现「历史函数名」（如已回退的 bug 名）、「计划中的文件名」
        # （core.js / contracts.json）和第三方 API（wait_for_timeout），
        # 这些不是「文档有、代码无」的失效引用，硬改写法会削弱记录价值。
        # 待办技术债（P0）2026-11-24 起
        'docs/P0-喝水模块通知渠道路由.md',
        # 通知路由现状与方案汇总 2026-11-27 起
        'docs/通知路由方案汇总.md',
        # 通知字段落地改动清单（待实施，含新增函数符号）2026-11-27 起
        'docs/通知字段落地改动清单.md',
        # 通知路由落地执行方案（工单，待实施，含新增符号）2026-11-27 起
        'docs/通知路由落地执行方案.md',
        # 倒数日独立页执行工单（待实施，含拟新增符号）2026-12-07 起
        'docs/倒数日独立页执行方案.md',
        # 回归提速与体系分析 2026-12-07 起
        'docs/回归提速分析-2026-12.md',
        # 架构判断与升级待办 2026-11-27 起
        'docs/架构升级评估对照.md',
        'docs/两万行单文件对策.md',
        'docs/组件规范与日期控件待办.md',
        # 开工提示词：AI-PROMPT.md 是 2026-12-06 起的现行版本（含三件套与打包三查）；
        # 给外部AI的开工提示词.md 已标为历史存档，仍纳入检查以免它反向腐化误导。
        'docs/AI-PROMPT.md',
        'docs/给外部AI的开工提示词.md',
        # 用户管理改版前后对比页 2026-11-30 起（引用的都是已落地函数名）
        'docs/用户管理改版对比.html',
        # 待办列内滚动 + 页脚贴底对比页 2026-12-01 起（v256，引用的都是已落地类名/函数名）
        'docs/待办列内滚动-前后对比.html',
        # 设计类文档 2026-11-23 起集中在 docs/design/
        # 只核对「还会指导未来改动」的几份；THEME-SPEC / AI-THEME-GUIDE 是六皮肤时代的存档，
        # 正文必然提到已删除的 themes/*.css，纳进来只会制造固定噪音。
        'docs/design/README.md', 'docs/design/SITE-STRUCTURE.md',
        'docs/design/BRAND.md', 'docs/design/DESIGN-LIB.md',
        'docs/design/THEME-V2-PLAN.md', 'docs/design/REVIEW-2026-11-23.md',
        # 设计资料预览 2026-12-04 起（文案编辑器变量总览；引用的都是已落地函数名）
        'docs/设计资料预览/文案编辑器变量总览.html']

# 待实施文档：描述的是「将要新增」的符号，不是声称现在就有。
# 对这些文档，除了「已删除」豁免，还豁免「待新增 / 计划引入」行里的符号。
PLAN_DOCS = {
    'docs/架构升级评估对照.md',
    'docs/两万行单文件对策.md',
    'docs/组件规范与日期控件待办.md',
    'docs/通知字段落地改动清单.md',
    'docs/通知路由落地执行方案.md',
    'docs/倒数日独立页执行方案.md',
}

# 已知的"不是代码符号"的白名单，避免误报
NOT_CODE = {
    'json()', 'array()', 'string()', 'int()', 'bool()', 'number()', 'object()',
    'continue()', 'return()', 'if()', 'for()', 'function()', 'isset()', 'empty()',
    'Number()', 'String()', 'Array()', 'Math.max()', 'Math.round()',
    'Date.now()', 'JSON.parse()', 'JSON.stringify()', 'Object.assign()',
    'parseInt()', 'isFinite()', 'getComputedStyle()', 'querySelector()',
    'addEventListener()', 'setTimeout()', 'setInterval()', 'require()',
    'require_once()', 'define()', 'date()', 'strtotime()', 'count()',
    'trim()', 'is_array()', 'json_decode()', 'json_encode()', 'error_log()',
    'password_verify()', 'microtime()', 'round()', 'strlen()', 'substr()',
    'slice()', 'split()', 'join()', 'replace()', 'filter()', 'map()',
    'forEach()', 'sort()', 'push()', 'concat()', 'indexOf()', 'includes()',
    'FormData()',  # 浏览器内置
}


def load(p):
    return io.open(p, encoding='utf-8', newline='').read().replace('\r\n', '\n')


# 文档里会写、但不是本项目代码符号的词：检测器规则名、ARIA 属性、标准 CSS 函数。
# 加进来是为了让 3b 那条「形如 act」的启发式不乱报。
EXTERNAL_TERMS = {
    'nested-cards', 'low-contrast', 'skipped-heading', 'text-occlusion',
    'undersized-ui-text', 'tiny-text', 'side-tab', 'overused-font',
    'cream-palette', 'hero-eyebrow-chip', 'kicker-above-heading',
    'design-system-color', 'design-system-font-size', 'design-system-radius',
    'design-system-font', 'flat-type-hierarchy',
    'aria-labelledby', 'aria-modal', 'aria-hidden', 'aria-live',
    'min-width', 'min-height', 'max-width', 'max-height',
    'auto-fit', 'minmax', 'placeholder', 'sepia',
    # 六皮肤时代的 key，文档里当历史名词提到
    'skin-cloud', 'data-skin',
}


def main():
    index = load(os.path.join(ROOT, 'index.html'))
    backend_src = ''
    for f in sorted(os.listdir(os.path.join(ROOT, 'api'))):
        if f.endswith('.php'):
            backend_src += load(os.path.join(ROOT, 'api', f))
    root_php = ''
    for f in ('api.php',):
        root_php += load(os.path.join(ROOT, f))
    tools_src = ''
    for f in sorted(os.listdir(os.path.join(ROOT, 'tools'))):
        if f.endswith('.php'):
            tools_src += load(os.path.join(ROOT, 'tools', f))
    # v116：CSS 已外移到 assets/app.css，符号不再全在 index.html 里。
    # 不把这份算进去，所有 .class 和 CSS 关键字都会变成「不存在」的假报错。
    app_css = ''
    app_css_path = os.path.join(ROOT, 'assets', 'app.css')
    if os.path.exists(app_css_path):
        app_css = load(app_css_path)
    all_code = index + app_css + backend_src + root_php + tools_src
    # 阶段 2 批 2：数据函数开始搬入 assets/core.js（mergeStates 及其内嵌 mergeByDay /
    # mergeChecksByDay 等辅助）。语料不含这份，DATA-MODEL 里对这些函数的引用会全部变成
    # 「函数不存在」的假报错——与 v116 把 CSS 外移后必须纳入 app.css 同理，只改取源。
    core_js_path = os.path.join(ROOT, 'assets', 'core.js')
    core_js = load(core_js_path) if os.path.exists(core_js_path) else ''
    all_code += core_js
    # 阶段 3 批 1：L0/L1/L4 试点迁出 assets/tools.js、assets/domain/domain.js、
    # assets/ui/essay.js。同上一条，只改取源——不纳入的话 todayStr / addDays 等
    # 会变成「函数不存在」的假报错，而它们只是换了文件。
    # 阶段 3 批 8（v327）：任务看板域搬入 assets/ui/task.js。同上，只改取源。
    # 阶段 3 批 9（v328）：习惯域搬入 assets/ui/habit.js。同上，只改取源。
    # 阶段 3 批 10（v329）：运动域搬入 assets/ui/move.js。同上，只改取源。
    # 阶段 3 批 11a（v330）：通知域（中心/日志/渠道/门禁）搬入 assets/ui/notify.js。同上，只改取源。
    # 批 C（2026-12-13）：ui 语料改成 glob——硬编码清单时，以后新增 assets/ui/*.js
    # 不会自动进语料，文档引用新文件里的函数会被假判成「不存在」。只改取源，排除逻辑不动。
    for p in ([os.path.join(ROOT, 'assets', 'tools.js'),
               os.path.join(ROOT, 'assets', 'domain', 'domain.js')]
              + sorted(glob.glob(os.path.join(ROOT, 'assets', 'ui', '*.js')))):
        if os.path.exists(p):
            all_code += load(p)

    themes_css = ''
    themes_dir = os.path.join(ROOT, 'themes')
    if os.path.isdir(themes_dir):
        for f in sorted(os.listdir(themes_dir)):
            if f.endswith('.css'):
                themes_css += load(os.path.join(themes_dir, f))
    # v282：主题笔触外移到 assets/theme-v2.css，新增类只写这里；不纳入扫描会把
    # CHANGE-MAP 引用的 .qcmp / .qsum-fold 等判成「不存在」的假报错。
    theme2_css = ''
    theme2_path = os.path.join(ROOT, 'assets', 'theme-v2.css')
    if os.path.exists(theme2_path):
        theme2_css = load(theme2_path)
    # 阶段 4 批 H1（2026-12-14）：task 模块样式从 app.css 搬进 assets/ui/task.css。
    # 与上面 v282 同理——不纳入扫描会把 FRONTEND.md 引用的 .board-shell / .task-view 等
    # 判成「不存在」的假报错。用 glob 不硬编码：以后新增 assets/ui/*.css 自动进语料。
    ui_css = ''
    for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'ui', '*.css'))):
        ui_css += load(p)
    all_css = index + app_css + theme2_css + themes_css + ui_css

    # ACTIONS 键集合
    m = re.search(r'const ACTIONS = \{(.*?)\n  \};', index, re.S)
    act_block = m.group(1) if m else ''
    action_keys = set(re.findall(r"^    '?([a-zA-Z0-9_-]+)'?:", act_block, re.M))

    # VIEWS 键
    m = re.search(r'const VIEWS = \{(.*?)\};', index, re.S)
    view_keys = set(k.strip() for k in m.group(1).split(',')) if m else set()
    view_keys = set(k.split(':')[0].strip().strip("'\"") for k in view_keys if ':' in k)

    # 后端 action
    api_actions = set(re.findall(r"case '([a-z_]+)':", root_php))

    problems = []
    del_by_doc = {}

    def deletion_spans(text, doc):
        """收集出现在「已删除 / 废弃 / 移除」说明行里的反引号符号，后面按行豁免。
        待实施文档（PLAN_DOCS）额外豁免「新增 / 引入 / 下载 / 待建 / 抽成」行——
        那些是「将要有的」符号，不是「声称已经有的」。"""
        out = set()
        for line in text.split('\n'):
            killed = re.search(r'删|移除|废弃|去掉|失效', line)
            planned = doc in PLAN_DOCS and re.search(r'新增|引入|下载|待建|抽成|待新增|计划', line)
            if killed or planned:
                out.update(x.strip() for x in re.findall(r'`([^`\n]+)`', line))
        return out

    for doc in DOCS:
        path = os.path.join(ROOT, doc)
        if not os.path.isfile(path):
            problems.append((doc, '整个文件缺失', ''))
            continue
        text = load(path)
        del_by_doc[doc] = deletion_spans(text, doc)
        code_spans = re.findall(r'`([^`\n]+)`', text)

        # 1. 函数名（只认干净标识符，跳过伪代码和内置方法）
        for span in code_spans:
            body = span.strip()
            if ' ' in body or '$' in body or "'" in body or '"' in body:
                continue
            # SQL 列类型（VARCHAR(190) / TINYINT(1)）不是函数调用，别当锚点。
            # 用通用规则而不是逐个加白名单，否则每种长度都要补一次。
            if re.match(r'^[A-Z][A-Z0-9_]*\s*\(\s*\d+\s*(,\s*\d+\s*)?\)$', body):
                continue
            fm = re.match(r'^([A-Za-z_][A-Za-z0-9_]*)\s*\(', body)
            if not fm:
                continue
            fn = fm.group(1)
            if fn + '()' in NOT_CODE or fn in NOT_CODE:
                continue
            if len(fn) < 4:
                continue
            if not re.search(r'function\s+' + re.escape(fn) + r'\b', all_code) \
                    and not re.search(r'\b' + re.escape(fn) + r'\s*[:=]', all_code):
                problems.append((doc, '函数不存在', body[:60]))

        # 2. data-act 值
        for act in re.findall(r'data-act="([a-z-]+)"', text):
            if act not in action_keys:
                problems.append((doc, 'ACTIONS 缺这个键', 'data-act="%s"' % act))

        # 3. 显式写的 ACTIONS 键 `'x':`
        for act in re.findall(r"ACTIONS\['([a-z-]+)'\]", text):
            if act not in action_keys:
                problems.append((doc, 'ACTIONS 缺这个键', act))

        # 3b. 文档表格里写成 `xxx` 且形如 act 的（形如 动词-名词）
        for span in code_spans:
            s = span.strip()
            if re.match(r'^[a-z]+(-[a-z]+)+$', s) and len(s) > 5:
                if s in EXTERNAL_TERMS:
                    continue
                if s in action_keys or s in all_code:
                    continue
                if os.path.exists(os.path.join(ROOT, 'e2e', s + '.py')):
                    continue
                problems.append((doc, '疑似 act/标识不存在', s))

        # 4. 文件路径：写了目录就按路径找；只写文件名就按文件名在整个项目里找
        all_files = set()
        for dirpath, _dirs, files in os.walk(ROOT):
            if any(x in dirpath for x in ('.git', 'beifen-dsh', 'node_modules')):
                continue
            # 跳过根目录的 design/（截图与原型），但 **不要** 跳过 docs/design/（2026-11-23 起的设计文档目录）
            rel = os.path.relpath(dirpath, ROOT)
            if rel.split(os.sep)[0] == 'design':
                continue
            for f in files:
                all_files.add(f)
        for p in re.findall(r'`([A-Za-z0-9_./-]+\.(?:php|css|js|json|mjs|sql|md))`', text):
            if p.startswith('/') or '*' in p:
                continue
            # 占位符（YYYY / xx / ...）是说明用的，不是真文件
            if 'YYYY' in p or 'XX' in p or '...' in p:
                continue
            # 以 ../ 开头的按「文档所在目录」解析（文档在 docs/ 下时指向仓库根）
            if p.startswith('../'):
                if os.path.exists(os.path.normpath(os.path.join(ROOT, os.path.dirname(doc), p))):
                    continue
                problems.append((doc, '文件不存在', p))
                continue
            # 示例文件名：形如 2026-10-29.php 的备份快照举例
            base = os.path.basename(p)
            if re.match(r'^\d{4}-\d{2}-\d{2}\.', base):
                continue
            if os.path.exists(os.path.join(ROOT, p.replace('/', os.sep))):
                continue
            # 只写了文件名（没有目录）且项目里存在同名文件 → 算通过
            if '/' not in p and p in all_files:
                continue
            problems.append((doc, '文件不存在', p))


        # 5. CSS 类
        for cls in re.findall(r'`\.([a-zA-Z][a-zA-Z0-9_-]{2,})`', text):
            # .gitignore / .env / .htaccess 这类是文件名，不是 CSS 类
            if cls.lower() in ('gitignore', 'gitattributes', 'env', 'htaccess', 'user', 'project',
                               'svn', 'ds', 'lock', 'ini', 'json', 'php', 'md', 'py'):
                continue
            if ('.' + cls) not in all_css:
                problems.append((doc, 'CSS 类不存在', '.' + cls))

    # 去重
    seen = set()
    out = []
    for doc, kind, detail in problems:
        spans = del_by_doc.get(doc, set())
        if any(x and (x in detail or detail in x) for x in spans):
            continue
        k = (doc, kind, detail)
        if k in seen:
            continue
        seen.add(k)
        out.append(k)

    if not out:
        print('全部锚点核对通过：没有发现"文档提到、代码里没有"的符号。')
        return 0

    print('发现 %d 处不一致：' % len(out))
    cur = None
    for doc, kind, detail in sorted(out):
        if doc != cur:
            print('\n──── %s' % doc)
            cur = doc
        print('  [%s] %s' % (kind, detail))
    return 1


if __name__ == '__main__':
    sys.exit(main())
