# 阶段 4 批 E2 · 今日页卡片注册表（第 2 段：编辑能力 + 两档版式 + 天气卡骨架）

> 2026-12-15 14:00 · 统筹出稿。**E1 已结项**（2026-12-15 补跑 `--full --jobs 1` = **126 绿 / 0 黄 / 0 红 / 0 已知腐化**，4,457.1s，日志 `e2e-logs/20261215-121311`）。本批是阶段 4 第 9 段。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → E1 → **E2** → E3 → F1 → F2 → G`。
> **本文件里的行号与数字是统筹 2026-12-15 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。

---

## 0. 你是谁 / 本批只做三件

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）。

### 0.1 本批只做三件

1. **让 `todayLayout` 真正被消费 + 今日页编辑态**：排序、显隐、尺寸 / 两档版式（最终 schema 以交付 1 裁定为准）。
   - 必须写出**第一条真实 UI 写入路径**：用户操作 → 写 `state.todayLayout` → bump `state.todayLayoutAt` → `save()`（E1 建议①）。
   - 消费点：`renderRegion()`（index.html:6715–6718）按 `hidden` 过滤 `TODAY_CARDS`、按 `size`/版式挂类；不得只写不读或只读不写。
2. **新建 `assets/ui/today.css`**：本批新增样式**全部**放这里（编辑态、版式、天气卡），**不往 `app.css` 追加**；三处同步：`<link>` / SW `ASSETS` / `make_release.FIXED`，跑 `tools/check_shell.py`（E1 建议④）。
3. **天气卡骨架**：`TODAY_CARDS` append `id:'weather'`、`kind:'card'`、`region:'main'`（位置/默认顺序交付 1 定）；同步占位壳 + 数据源可插拔（默认关闭）+ 超时/失败占位 + 结果本地缓存 + **不阻塞首屏**；**默认不发任何外部请求**（§1.3 D、§2.1-4）。

### 0.2 本批不做（越界即打回）

- **不改 `assets/app.css`**（md5 `4d01b2f28d99ba21e31ca04a98ddfa2a` 必须保持不变）、不往 `app.css` 追加规则、不动 `assets/ui/task.css`；`assets/theme-v2.css` 原则上零改动（只复用现有 token；确需新增见 §2.1-6）。
- **不动 `api.php` / `api/`**（若天气方案确需后端，交付 1 单列申请；统筹倾向驳回）。
- **不新增 state 顶层字段**；只扩既有 `todayLayout` + `todayLayoutAt`（schema 扩展须交付 1 裁定，并按五处同步核查）。
- 不动 `todayVisible()`（index.html:4173，v264 临时口径）、不动 39 条 CSS 阻塞、不动 `app.css` task 域残留等既有遗留。
- **不动既有 `cardOrder` / `cardOrderAt` / `orderedPinnedIds` / `cardSortMode` 的行为**（常驻习惯卡排序）。
- 不动 E1 已登记的 7 张卡 id / kind / region 语义与骨架 4 块（`backfill-bar` 等）；不做 E3 的视觉细化（时钟卡、动效、明暗重做）。
- **不 bump 版本**（阶段 4 全程不 bump，沿用 `?v=332`）、不出包、不推送、不部署、不在本机装 MySQL。
- 不动 108 个历史未跟踪项（不归置、不入库）。

### 0.3 收益与风险（为什么这一批要小心）

- 收益：用户能自己排、藏、调今日页卡片大小与版式；站外卡（天气）有了插槽与容错范式。这是 E 段中第一个**用户可见行为变化**批（E1 零行为变化）。
- 风险一：编辑态易与既有 `cardSortMode`（今日打卡板块的常驻卡排序：声明 :1716，读 :6536 / :6633–6656，动作 :12850–12879，覆盖 `e2e/verify-card-sort.py`）撞车；两套排序态必须讲清共存/互斥。
- 风险二：天气卡若在页面加载时自动发外网请求 → 126 个全量 e2e 脚本里大量 `wait_until='networkidle'` 会被拖慢/假红，甚至依赖真实外网；**默认零外部请求**是硬约束。
- 风险三：`todayLayout` schema 若扩 `order` / 新 `size` 枚举 → `normalizeTodayLayout`（:5983）与 `e2e/verify-today-layout.py`（:82 / :101–103）的旧断言会冲突；漏改 = 静默丢设置。
- 风险四：今日页 DOM 改动会碰既有 e2e 选择器/文案断言（必须摸排并逐项处理）。
- 风险五：`assets/ui/today.css` 漏同步任一处 = 线上 404 无样式 / 离线缺样式 / 出包漏文件。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 交付 1 只交下面四块，然后**停下等批**：

### 1.1 范围与风险表

逐块列：文件 / 函数或选择器 / 预计行数 / 风险等级 / 回退方式。至少覆盖：`index.html`（注册表、`renderRegion` 消费点、编辑态渲染与动作、天气卡）、`assets/ui/today.css`（新建）、`assets/theme-v2.css`（如新增 token）、`service-worker.js`、`tools/make_release.py`、`e2e` 新增/调整脚本、`docs`。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **现状重核**：逐条 `grep -n` 核本文件 §4 的行号；不符逐条列（红线 8）。确认 `TODAY_CARDS` 当前 7 卡、`viewToday()` 的 `ctx` 18 键与遍历点、`normalizeTodayLayout` 现 schema、`window.__lbTodayLayout` 钩子。
2. **e2e 触及面**：谁引用今日页 DOM / 选择器 / 文案 —— 给命令与口径（例：`today-grid|vital-grid|quick-form|hero-ring|today-col|\.rail\b|habit-grid`；再用 `今日|section-head|card-sort` 等文本口径补扫）；逐个判断本批影响（不动 / 需新增断言 / 需修订并同时补断言）。特别看 `verify-card-sort.py`、`verify-today-layout.py`、`verify-mobile-nav.py`、`verify-three-layouts.py`、`shot-today-e1.py`。
3. **现有测试/取证资产**：`verify-today-layout.py`（174 行）哪些断言会被本批有意改动（`注册表正好 7 条` :82、`size` 白名单 :102、`归一结果不含 order 键` :103），你打算怎么改（**只改/新增被行为变更直接命中的断言 + 同时新增断言，不删其余原用例**）；`shot-today-e1.py`（331 行，`LAYOUTS` :56、`STATES` :57）能否复用为回归/取证，或需新脚本。
4. **版式落点实测**：四种 `data-layout`（`top` / `wide` / `flat` / `framed`）与 375 / 390 / 768 / 1024 / 1440 宽下，`.today-grid` / `.today-col` / `.rail` 的现状（`display`、`grid-template-columns`、溢出）；说明新 CSS 挂哪个容器/选择器、为什么不动 `.today-col` 内部结构（E1 建议③）。若认为做 1/2/4 列必须改 `.today-col` 的布局模式，给出「不改 DOM 结构、只改 CSS」的方案与影响面。
5. **天气外部请求面**：统计现有全量 126 个脚本里 `wait_until='networkidle'` 的个数/清单、有无外网路由拦截；给出「默认零外部请求」的判据实现（`page.on('request')` 统计非本机 host）与断网/超时/缓存测试方案。**假时钟注意**：装了 `pg.clock.install()` 的脚本里 `wait_for_function`（rAF）与 `setTimeout` 都不推进，必须显式 `clock.fast_forward` 或避开假时钟。
6. **`--module today` 核查**：确认 `tools/run_e2e.py` 的 `MODULES`（:137 起）有无 `today` 模块（看起来没有）；没有就按本批终态仍跑 `--full --jobs 1` 做计划（§1.3 G）。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

每条给「选项 + 你的建议 + 理由 + 代价」。至少包含：

- **A（必答）排序存哪、与 E1 裁定 7.1-1 的关系**。任务说明 E2 要做今日页卡片「排序」；但 E1 的 `todayLayout` 只有 `{hidden, size}`（无 order），既有 `cardOrder` / `cardOrderAt` 实测只管**常驻习惯卡**（`PINNED_IDS` index.html:184 的 5 个 id；`orderedPinnedIds()` :6005–6015；动作 :12850–12879），与 `TODAY_CARDS` 的 7 个页卡 id **不是同一个集合**。请给：①排序存哪（新增 `todayLayout.order`？其他？）；②`cardOrder` 动不动、是否/为何不做 `cardOrder → todayLayout.order` 迁移（E1 §7.1-1 原句要求"若改判由 todayLayout 接管顺序须单独一笔写迁移"——请核实对象是否成立，并在"与提示词不符处"写明）；③`normalizeTodayLayout` 与 `verify-today-layout.py` 怎么同步改；④`todayLayoutAt` 写入/合并语义保持不变（整份覆盖 + At 比较 + 深拷贝）。
- **B（必答）尺寸 / 版式 schema**。任务说明 E2 同时写「尺寸（1/2/4 列）」与「每卡版式选择（`compact` / `wide` 两档）」，而 E1 的 `size` 只允许 `'compact' | 'wide'`（`normalizeTodayLayout` :5993–6000，`verify-today-layout.py` :102 锁死）。请明确：一个字段还是两个（如 `size` 与 `span`/`layout` 分离）、取值枚举（2 档 vs 3 档、1/2/4 列如何映射）、缺省（不写 = 默认，不预填）、非法值归一、旧值兼容（`compact`/`wide` 永远合法）；`verify-today-layout.py` 的改法（新增断言、保留原用例）。**不要为了凑 1/2/4 破坏已定的合并口径。**
- **C（必答）编辑态交互与入口**。入口位置与文案；与既有「今日打卡」排序按钮（`cardSortMode`）如何互斥/共存；编辑态形态（每卡 ↑↓ 排序、显隐开关、尺寸/版式选择、恢复默认、完成/退出）；**已隐藏卡必须能在编辑态找回**（一隐藏永远找不回 = 不通过）；`kind:'deco'` 不进面板（按 `kind` 过滤，**不做 id 白名单**），`backfill-bar` 不受 hidden 影响；补记模式/空状态下的边界；保存语义（即时写入 vs「完成」时提交；`todayLayoutAt` 何时 bump；「恢复默认」清什么）；键盘可达与触控（`type="button"`、`aria-label`/`title`、`:focus-visible`、`@media (pointer:coarse)` 命中区）。给「用户操作 → 写什么 → 何时 save」的完整表。
- **D（必答）天气卡骨架**：①数据源：可插拔 provider 注册表？默认关闭/未配置；若接某个免费公开 API（写名称、HTTPS、CORS、是否要 key、国内可达性）或用户手填城市/经纬度/定位；若需新增后端接口，单列方案与代价（统筹倾向**不新增后端**）。②缓存与数据源选择存哪：建议 `localStorage`（设备级），**不进 state、不走云同步**；给 key 名、结构、TTL、陈旧缓存显示策略。③请求时机与不阻塞首屏：何时发起（首屏渲染完成后/空闲/用户启用后）、超时阈值与 `AbortController`、并发去重、失败/超时/离线占位文案与固定高度（防 CLS）、重试策略。④**默认零外部请求**：未启用/无配置时只渲染占位、不发起任何 fetch/XHR（写进验收）。⑤文案（中文）与无障碍。
- **E 新 JS 放哪**：编辑态与天气逻辑放 `index.html` 还是新建 `assets/ui/today.js`（或 `weather.js`）？若新建：`<script>` / SW `ASSETS` / `make_release.FIXED` 三处同步 + `_check_script.mjs` + `check_shell`；给行数、回退粒度、`<script>` 插入位置（现有 15 个外链见 index.html:118–132）。
- **F 拆笔计划**：建议 4 笔左右（如 ①`todayLayout` 消费 + 编辑态/schema/actions ②`today.css` + 三处同步 ③天气卡骨架 ④测试与文档）；每笔独立可回退，依赖顺序写清。
- **G 与提示词/任务说明不符处**：逐条列。已知待你核实：①任务说明 E2 写「不跑全量（`--module today`）」——`run_e2e.py` 没有 `today` 模块（`MODULES` :137），`--module today` 会报未知模块；本批按近批口径**终态仍跑 `--full --jobs 1`**。②任务说明 §ok 22 写 E2「须 bump 并走发布流程」——与阶段 4 已定「全程不 bump、出包等 G 之后」冲突，本批**不 bump**（`?v=332`）。③任务说明 E2 的「1/2/4 列 vs compact/wide」与 E1 已落 schema 不一致（见 B）。

### 1.4 交付 1 附：判据与造错草案

把 §2.1 判据与 §2.2 造错细化成可执行脚本清单（脚本名 / 断言点 / 预计耗时），供我批。

---

## 2. 交付 2（批完才动）

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| 1 | **真实 UI 持久化（不许只靠钩子）** | 用真实点击走编辑态：排序 / 隐藏 / 恢复显示 / 尺寸或版式切换 → `state.todayLayout` 真变、`state.todayLayoutAt` 真增、`save()` 真被调用/发出；**刷新（reload）后设置仍生效**；导出→清空→导入后仍在；合并口径不回退（整份覆盖 + At 比较 + 深拷贝，`verify-today-layout.py` 已有断言全保留） |
| 2 | **默认观感与既有行为不回退** | `todayLayout` 为空时，7 张旧卡内容/顺序不变；与 E1 的 `shot-today-e1.py` 既有状态比，**差异必须只有本批有意新增**（weather 卡、编辑入口、必要的新容器/类），逐项列清单 + 证据；`verify-card-sort.py` 全绿；既有断言若有改动逐条说明并已补新断言；**不破坏既有 4 种 `data-layout` 的默认表现** |
| 3 | **编辑态范围与边界** | 面板含全部可编辑卡（`kind:'card'`，含 weather）且**不含** `kind:'deco'`（rule）与 `backfill-bar`（按 kind 过滤，不靠 id 白名单）；隐藏是真不渲染（断言 DOM 里没有该卡，不是 `display:none`）；↑↓ 首尾边界 disabled 且不越界；恢复默认后 `todayLayout` 回默认且 `todayLayoutAt` bump；隐藏卡能在编辑态恢复；退出编辑态后卡片恢复可交互（打卡/待办按钮不被 `pointer-events:none` 卡死） |
| 4 | **天气卡容错与不阻塞** | ①未配置/默认：`page.on('request')` 统计外部 host = 0，占位存在；②断网（`set_offline` 或 route abort）：今日页照常渲染、占位/失败文案出现、pageerror 0；③超时/挂起（route 延迟不响应）：首屏在请求完成前已完整渲染（给测量数字）、超时后落到失败占位而非永久加载态；④HTTP 500/坏 JSON：占位、不抛错；⑤缓存：成功一次后写 `localStorage`，刷新/断网命中缓存直接显示且不请求；TTL 过期后行为按交付 1 裁定（给数字） |
| 5 | **版式与移动端** | 两档版式 + 各尺寸（按裁定后的 schema）在 1440 / 1024 / 768 / 390 / 375 宽下：无横向溢出（`document.documentElement.scrollWidth <= window.innerWidth`）、编辑控件与卡片内容不重叠（给边界盒数据）、编辑控件可点（`pointer:coarse` 命中区实测）；既有 `top`/`wide`/`flat`/`framed` 默认布局在未编辑时不回归 |
| 6 | **CSS 归属与零污染** | `assets/app.css` md5 仍 `4d01b2f28d99ba21e31ca04a98ddfa2a`；`assets/ui/task.css` 零改动；`theme-v2.css` 若未新增 token 则 md5 仍 `32d80ca10c6c504eb0a111bd3475710a`，若新增则逐条列明、明暗两态齐全、现有 token 值零变化；`assets/ui/today.css` 严格口径硬编码色值 = 0（有例外逐条说明；优先复用现有 `--*` token，暗色走 `[data-theme="dark"]` token 值，不用 `prefers-color-scheme`）；`<link>` 位于 `app.css` 之后、`theme-v2.css` 之前；SW `ASSETS` 含 `./assets/ui/today.css?v=' + VER`；`make_release.FIXED` 含 `assets/ui/today.css`（若新增 JS 同样三处齐） |
| 7 | **闸门** | `tools/check_shell.py` 退出码 0；`node e2e/_check_script.mjs` `missing handlers: none`；`e2e/check-doc-anchors.py` 全部锚点通过；`--quick` 绿（当前 15 绿，新增 test 后按实际数）；`--full --jobs 1` 终态：**基线 126 绿 + 新增 verify/test 脚本数 = 期望绿数，0 红 / 0 已知腐化**，退出码 0（贴汇总行 + 解释器完整路径 + 日志目录；若日志轮转触到环境 safe-delete 批量护栏导致进程退出码 1，如实记录 stderr 原文，不当测试红也不隐藏） |
| 8 | **文档** | `docs/CHANGE-MAP.md`：`:64`（`viewToday` / `TODAY_CARDS` 条目）与 `:65`（`todayVisible`）两条 + 新日志行；新增类名/token 清单记入相应文档；行数变动 >500 跑 `tools/gen_ai_context.py`（先看规则；`AI-CONTEXT.md` 现无 today 条目） |

### 2.2 造错必报（只跑绿不算验过）

至少四组。每组 **造错 → 确认对应判据变红（给输出）→ 复原 → 复跑变绿**；造错样本先自证「能红」；不许改产品去消测试红：

- **A（持久化断链）**：UI 写入时不 bump `todayLayoutAt`（或漏调 `save()`）→ 刷新后改动丢失 → 判据 1 必红。
- **B（消费失效）**：`renderRegion` 不按 `hidden` 过滤（或 order 不生效）→ 判据 3 必红（隐藏卡仍在 DOM）。
- **C（天气容错失效）**：去掉超时/`AbortController` 或让 fetch 异常不被捕获 → 挂起/断网用例下判据 4 必红（首屏被阻塞 / 永久 loading / pageerror）。注意假时钟下 `wait_for_function` 与 `setTimeout` 不推进。
- **D（资源同步失效）**：从 `service-worker.js` `ASSETS` 删 `today.css` → `check_shell.py` 断言 A 必红（退出码 1）；或把 `<link>` 挪到 `theme-v2.css` 之后 → 版式/样式判据红（选做，两项都做更好）。
- 可选 **E（恢复默认/隐藏恢复失效）**：恢复默认不清 `hidden`/`order`，或编辑态不显示已隐藏卡 → 判据 3 红。

### 2.3 测试纪律

- 新增测试**必须**以 `verify-` / `test-` / `regression-` 开头才进 `--full`；`shot-*` 只作取证、不进闸门（输出在 `e2e/shots/`，已 gitignore，不入库）。
- **不改产品让测试变绿**；行为确属有意变更时允许改测试，但必须**同时新增**证明新行为的断言，且**不许删原用例**；本批会动的旧断言逐条说明（原因 + 替换/新增了哪条）。
- 不要把「等条件」替换固定等待（105 个脚本装假时钟，`wait_for_function` 的 rAF 在假时钟下不推进）；天气超时用例特别注意。
- 测试不得依赖真实外网：天气请求走 `page.route` / provider 注入 / 本地桩；默认路径断言 **0 个外部请求**。
- **跑 Python 一律写完整路径** `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，**禁止裸 `python`**。
- 截图/取证若做：跨会话 PNG 有稀疏抗锯齿差，只作取证；判据用 DOM / 计算样式 / 几何数字（沿用 E1 结论）。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors` 结果；日志目录名。
2. **规模**：`git diff --stat <你开工前的 HEAD>..HEAD`（**基线 SHA 不要从本文件抄**；开工第一件事 `git log -1` 记下并写进交付）；另给逐文件行数变化：`index.html`、`assets/core.js`（若动）、`assets/ui/today.css`（行数/规则数/@media 数）、新增 JS 若有。
3. **判据实测**：§2.1 八条逐条给数字与命令。
4. **造错**：四组（或五组）逐条给「造错 → 红 → 复原 → 绿」的证据。
5. **设计落地摘要**：`todayLayout` 终态 schema；编辑态入口/交互/保存语义；尺寸/版式映射；天气数据源/超时/缓存 key 与 TTL/默认关闭证据；新增 CSS 类名清单（不得撞已有类名）。
6. **文档改动**：`docs/CHANGE-MAP.md` 受影响条目与行号 + 新日志行；token/类名清单；`gen_ai_context` 是否跑。
7. **未解决项 / 遗留**：照记，不自作主张消号；新增遗留单列。
8. **与提示词不符处**（含交付 1 之后新发现的）。
9. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` **空输出**（108 个历史未跟踪项按约定不动；新增未跟踪产物不入库、不归置）。
10. **给 E3 的建议**：视觉细化怎么接 `today.css` 的类/token（时钟卡、动效、reduced-motion 等）。

---

## 4. 事实核对（统筹 2026-12-15 13:40 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | `d618d87`（12-14 22:47，纯文档提交）——**以 `git log -1` 为准** |
| 版本 | 本地与线上 v332；阶段 4 **全程不 bump**（沿用 `?v=332`） |
| 行数 | `index.html` **14,670** · `assets/core.js` **744** · `assets/app.css` **4,616** · `assets/theme-v2.css` **2,238** · `assets/ui/task.css` **311** · `service-worker.js` **129** |
| md5（快照） | `app.css` `4d01b2f28d99ba21e31ca04a98ddfa2a` · `theme-v2.css` `32d80ca10c6c504eb0a111bd3475710a` · `task.css` `b7ed90368c2ca530e8d9a4d47d94e222` · `index.html` `05780851e40fd544af5cf82f805c94d3` · `core.js` `fecb101b0174e71ff9e04c20798e0bad` |
| e2e | `e2e/*.py` **183**；`--full --jobs 1` 当前 **126 绿 / 0 黄 / 0 红 / 0 已知腐化**（12-15 12:13–13:27 补跑，4,457.1s，日志 `e2e-logs/20261215-121311`，126 份）；`--quick` 15 绿 |
| 解释器 | Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`；浏览器 `channel='chrome'` |

### 4.2 今日页渲染链（E1 改造后的现状）

| 项 | 位置（快照） | 备注 |
|---|---|---|
| `TODAY_CARDS` | `index.html:6576–6584` | **7 卡**：`hero` / `habits` / `tasks` / `quick-add` / `rule`(deco) / `week-mood` / `rail-remind`；**还没有 `weather`**。约定注释 :6481–6499（id / kind / region / ctx 18 键） |
| `viewToday()` | `index.html:6586–6741`（156 行） | 零参；`VIEWS` 注册 `index.html:9721`（`today: viewToday`）；渲染入口 `index.html:10446` |
| 薄包装 | `renderTodayHero` :6500 · `renderTodayHabits` :6527 · `renderTodayTasks` :6546 · `renderTodayQuickAdd` :6552 · `renderTodayRule` :6559–6561 · `renderTodayLower` :6564 · `renderTodayRailRemind` :6572 | |
| `ctx` | :6709–6714 | **18 键**：d, isToday, st, pct, dd, streak, pend, doneToday, visibleHabits, pinned, pinnedIds, others, habitHtml, habitMeta, taskHtml, mood, moodPanel, sub |
| `renderRegion` | :6715–6718 | `TODAY_CARDS.filter(region).map(c => c.render(ctx)).join('')`；**hidden / 排序 / 尺寸挂类在这里接** |
| 骨架（不进注册表） | :6720–6740 | `backfill-bar` :6724–6729（固定输出，本批也不给开关）· `.today-grid` :6730 · `.today-col` :6731 · `aside.rail` :6734 · `#rail-sync` :6738（空壳，`updateSyncIndicator` :1997–2048 异步填） |
| `todayVisible()` | :4173 | **本批不动**（v264 临时口径） |
| `todayLayout` 归一 | `normalizeTodayLayout` :5983–6001 | 现 schema `{ hidden: [], size: {} }`；hidden 去重字符串、**不白名单**；size 只留 `'compact' | 'wide'`；无 order |
| 五处同步 | `seedState` :430–431 · `normalizeState` `core.js:506–507` · `mergeStates` `core.js:341–347`（整份覆盖 + At 比较 + **深拷贝 :346**）· `repairBackup` `core.js:698–699` · `LB.bind` 注入 `index.html:1655`（`LB.bind` 起 :1616） | 任何 schema 扩字段逐处核对 |
| e2e 钩子 | `window.__lbTodayLayout` :5777–5788 | `norm` / `merge` / `snapshot`；E2 起必须有真实 UI 写入（钩子保留） |
| 保存 | `save()` :1846–1854；`cloudOnLocalChange` :1856–1873（`cloud.timer` 600ms 防抖 :1870–1871） | 写偏好后调 `save()` 复用既有防抖，不必另造定时器 |

### 4.3 既有编辑态（`cardSortMode`，要复用其交互模式、但别破坏）

| 项 | 位置（快照） | 备注 |
|---|---|---|
| 声明 | `cardSortMode`（`let`）:1716 | 只管常驻习惯卡（`vital-grid`）内排序 |
| 读点 | :6536 / :6633–6656 | 今日打卡 section-head 的「排序 / 恢复默认 / 完成」按钮 + 卡右上 `.card-sortbar` |
| 动作 | `card-sort` :12850–12854 · `card-move` :12855–12872 · `card-sort-reset` :12873–12879 | `card-move` 写整份 `state.cardOrder = ids`、`cardOrderAt = Date.now()`、`save()`、`render()` |
| CSS | `app.css:1105`（`.card-sortbar`）· `:1114–1120`（`.vital-grid.is-sorting …` 禁用卡内控件、只放行 `.csb`） | 新编辑态可参照「排序中禁用卡内按钮」，但样式**写进 `today.css`** |
| 既有测试 | `e2e/verify-card-sort.py`（193 行） | 不得让其断言回退 |

### 4.4 布局 / CSS 现状

- 样式加载：`index.html` `app.css` :45 → `assets/ui/task.css` :48（注释 :46–47 说明顺序必须 `app.css → ui/task.css → theme-v2.css`）→ `theme-v2.css` :52。**`today.css` 插在 `app.css` 之后、`theme-v2.css` 之前**。
- `assets/app.css` 今日页：`.today-grid{display:block}` :3157 · `.today-col{min-width:0}` :3158 · `.rail{display:none}` :3159 · `:root:is([data-layout="wide"],[data-layout="flat"],[data-layout="framed"]) .today-grid{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:22px;align-items:start}` :3160–3163 · `.rail{display:flex…sticky…}` :3164–3167 · `… .today-lower .week-panel{display:none}` :3169 · `… .today-lower{grid-template-columns:1fr}` :3170。响应式：`@media (max-width:1180px)` :3241（列宽 248px）；`@media (max-width:960px)` :3247–3248（`1fr` + `.rail{display:none}`）。
- 主题：`theme-v2.css` `:root` 起 :12，`[data-theme="dark"]` 起 :127；**暗色是 `[data-theme="dark"]` 块，不是 `prefers-color-scheme`**。H2 追加的 5 个 token 在 :109–112 / :215–219（快照）。先 grep 可复用 token（`--bg/--surface/--surface-2/--text/--muted/--line/--accent/--action/--on-accent/--bad/--shadow` 等）。
- 资源同步三处：`index.html` `<link>` · `service-worker.js` `ASSETS`（`task.css` 在 :12，`VER='332'`）· `tools/make_release.py` `FIXED`（`task.css` 在 :51）。改完跑 `tools/check_shell.py`（三断言 A/B/C）。若新增 JS 同样三处 + `e2e/_check_script.mjs`。
- 触控 `@media (pointer:coarse)` 见 `app.css:67/3319/3474`、`task.css:311`、`theme-v2.css:581` 等；减动效 `prefers-reduced-motion` 见 `app.css:1979/2523`、`theme-v2.css:1552/2192`（新增 transition/animation 必须补降级）。

### 4.5 e2e / 测试资产

- `e2e/verify-today-layout.py`（174 行）：`[2] 注册表（静态）` 有 `注册表正好 7 条`（:82）；`[3]` 有 `size` 白名单（:102）、`归一结果不含 order 键`（:103）等 —— 本批若加 weather / 扩 size / 加 order，**必须同步改这几条**（同时新增断言，不删其它用例）。
- `e2e/shot-today-e1.py`（331 行）：`LAYOUTS = [('top','default'), ('flat','wide')]`（:56）、`STATES` 8 态（:57）；产物 `e2e/shots/today-e1/`（gitignore）。口径：基线与产物必须同版脚本；PNG 只作取证不作判据，判据用 HTML + dump。
- `tools/run_e2e.py`：`MODULES` :137–170（habit/quit/task/money/weight/essay/med/move/calendar/stats/nav/notify/admin/data）——**没有 today 模块**。参数：`--quick` / `--full` / `--module <名>` / `--jobs N` / `--retry`；`--full` 只收集 `verify-` / `test-` / `regression-` 前缀脚本。
- `e2e/_boot.py`（282 行，本地 mock server）：`boot(today='2026-10-25', save_mode='plain'|'locked')`；POST `save` 写回 `board['data']`，同进程重新加载能读回（刷新持久化可测）；`save_mode='locked'` 可测冲突合并。

### 4.6 阶段 4 / 前批已定口径（**不要重开**）

- E1 六条 E2 建议（`docs/PROMPT-阶段4-批E1.md` §9.6，全部采纳）：①先消费 `todayLayout` + 写第一条 UI 写入路径 + bump `todayLayoutAt`；②编辑态复用 `cardSortMode` 那套（排序模式 + ↑↓ + 恢复默认/完成），不造拖拽；`kind:'deco'` 与 `backfill-bar` 不进面板（按 kind 过滤，不做 id 白名单）；③版式两档作用在 `.today-grid` 的 `grid-template-columns`（default 档是 `display:block`，需新版式规则），**别改 `.today-col` 内部结构**；④新建 `assets/ui/today.css` 三处同步 + `check_shell`；⑤天气卡登记 `id:'weather'`、`kind:'card'`、接口就绪再填（本批升级为骨架）；⑥将来若改判由 `todayLayout` 接管顺序：**单独一笔**写迁移，不与编辑态混。
- E1 裁定（§7/§8/§9）：`todayLayout` 与 `cardOrder` 关系；合并整份覆盖 + `At` + 深拷贝；`todayLayout` 不带 order（E2 若改须裁定，见 §1.3 A）。H1/H2：`app.css` 4,616 行、`task.css` 311 行、39 条阻塞一条不搬。
- 阶段 4 全程不 bump（`?v=332`）；不出包、不推送、不部署、不装 MySQL。
- 108 个历史未跟踪项不算改动、不归置；`git status` 判据一律 `git status --porcelain --untracked-files=no`。

---

## 5. 红线（本批相关）

1. 不整读 `index.html`（14,670 行）：`grep -n` / `Read(offset=)` 定点取。
2. 不用 `git add -A` / `.`（一律 `git add <具体文件>`）。
3. 不改产品让测试变绿；有意行为变更时允许改测试但必须同时新增断言、不许删原用例。
4. 不接受自报数字：每条判据给命令与输出。
5. 数字化断言必须脚本输出（不许手算）。
6. 跑 Python 一律写完整路径，禁止裸 `python`。
7. 不钉 HEAD SHA（写「以 `git log -1` 为准」）。
8. 动手前重新 `grep` 行号；本文件行号是快照。
9. 「找不到」≠「不存在」（先确认搜的是不是同一个东西）。
10. 判据样本必须先自证「能红」（造错四组就是干这个的）。
11. 静态分析有盲区，必须有判据兜底。
12. 不填自己的 SHA 进台账；执行不改 `docs/LEDGER-阶段4.md`。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 可用内存 <1.8 GB 时并行出假红 | 必须 `--jobs 1`；慢 ≠ 红，判据是红项数 + 退出码 |
| `verify-task-drawer` 23:30–23:59 必红 | 验收避开该时段 |
| 新测试不进闸门 = 没写 | `verify-` / `test-` / `regression-` 前缀才进 `--full` |
| 假时钟：`pg.clock.install()` 下 `wait_for_function`（rAF）与 `setTimeout` 不推进 | 超时/天气用例显式 `clock.fast_forward` 或避开假时钟；别用「等条件」硬替代 |
| 天气请求打外网 | 默认零请求；测试 `page.route` 拦截，别让 CI 依赖外网 |
| `--full` 里的配额类/偶发假红 | 先看 `e2e-logs/<时间>/<脚本>.log` 原文，别改测试去消；`--retry` 可兜偶发 |
| `--full` 绿色但进程退出码 1 | 已知环境 safe-delete 批量护栏拦日志轮转（`e2e-logs/` 第 6 个旧目录被拦）；如实记录，别当测试红 |
| 108 个未跟踪项 | 不算改动、不归置；判据用 `--porcelain --untracked-files=no` |
| 广域 CSS 选择器 / `!important` | 新样式限在今日页新类/新属性；不得影响其它页；`grep` + 浏览器实测验证 |
| `data-layout` 四档 / 断点 | `.today-grid` 是 `display:block`（top 档）与 `display:grid`（wide/flat/framed）；新规则两头都要验 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定题 A–G / 判据草案 / 与提示词不符处。
- [ ] 交付 2：三块落地 + 判据 1–8 脚本输出 + 造错 A–D（可选 E）+ `git diff` 自查（`app.css` md5、无越界）。
- [ ] 交付 3：十项回报 + `--full --jobs 1` 汇总行（附解释器路径、退出码、日志目录）+ `git status --porcelain --untracked-files=no` 空输出。
- [ ] 不 bump、不出包、不推送、不部署。

---

*本提示词由阶段 4 统筹会话于 2026-12-15 生成。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 7. 统筹裁定（2026-12-15 14:20 · 交付 1 已放行，进交付 2，优先于上文冲突处）

**交付 1 放行。** 统筹独立重算（脚本/命令实跑，不采信自报）：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| HEAD / 工作区 | `7bbe6dc` · tracked 零改动 · 未跟踪 108 | `git log -1` = `7bbe6dc`；`--porcelain --untracked-files=no` 空；未跟踪 108 | 一致 |
| 行数 / md5 | 14,670 / 744 / 4,616 / 2,238 / 311 / 129，md5 五项未变 | 逐项复跑一致；`app.css` `4d01b2f2…` / `theme-v2.css` `32d80ca1…` / `task.css` `b7ed9036…` | 一致 |
| **`theme-v2.css:265–267`** | 非 top 档强制 `.today-grid{display:block}`、`.rail{display:none!important}`，覆盖 `app.css:3160–3170` 两栏规则 | 实读 `assets/theme-v2.css` :265 `.rail{display:none!important;}`、:266 `:root:is([data-layout="wide"],[data-layout="flat"],[data-layout="framed"]) .today-grid{display:block;}`、:267 `… .today-lower .week-panel{display:block;}`；`verify-three-layouts.py:176` 断言 `todayGrid == 'block'`、:187 断言无右栏 | **成立（本批版式设计主约束）** |
| e2e 触及面计数 | 16 脚本；今日文本 61 | 同口径复跑：today-grid 2 / vital-grid 3 / quick-form 1 / hero-ring 5 / today-col 2 / `.rail` 5 / habit-grid 1 / section-head 0 / card-sort 2；今日 61 | 一致 |
| 网络面 | 172 脚本用 `networkidle`（239 处）、`route(` 0、`set_offline\|abort(` 0、`clock.install` 109 | 复跑：172 / 239 / 0 / 0；`clock.install` 计数未逐一复核（接受） | 一致（关键面已核） |
| `check_shell` 计数 | SW 28 / 引用 18 / 必需 21 / FIXED 32 | 实跑：28 / 18 / 21 / 32，断言 A/B/C 通过 | 一致 |
| `verify-today-layout.py` | 39 通过 / 0 失败（基线） | 实跑：39 通过 / 0 失败 | 一致 |
| `--module today` | 未知模块，exit 2 | 复跑一致（`MODULES` :137 无 today） | 一致 |
| `_check_script.mjs` 路径 | 在仓库根，`e2e/` 下不存在 | `ls e2e/_check_script.mjs` 不存在；根 `_check_script.mjs` 6,094B；`run_e2e.py:74` 调 `mjs('_check_script.mjs')`；其 `:19` `const dir='assets/ui'` 自动扫 `assets/ui/*.js` | **提示词笔误成立**（§7.6） |

### 7.1 裁定 A —— 采纳 A1：`todayLayout` 新增独立 `order`，`cardOrder` 零改动、无迁移

- **终态 schema**：`todayLayout = { hidden: [], order: [], size: {}, span: {} }` + 顶层 `todayLayoutAt`（不新增顶层 state 字段）。
- `order`：字符串数组（`kind:'card'` 的 id）；`normalizeTodayLayout` 对 `order` 做「trim、丢非字符串/空串、去重、**不按白名单过滤**」（同 `hidden` 思路）；建议加长度上限（如 `slice(0, 64)`）防无界增长；渲染时未知 id 忽略。
- **`cardOrder` / `cardOrderAt` / `orderedPinnedIds` / `cardSortMode` 一行不动**；E1 §7.1-1 的「`cardOrder → todayLayout.order` 迁移」前提经核实不成立（`cardOrder` 只存 `PINNED_IDS` :184 的 5 个习惯卡 id，与 7 个页卡 id 不相交、无迁移对象）。本裁定为对其前提的澄清：**不写迁移**，但必须把这句理由写进 `normalizeTodayLayout` 注释 + `docs/CHANGE-MAP.md`。
- **排序作用域**：只在 **同一 region 内**生效——main 的卡按 `order` 排序、rail 的卡按 `order` 排序，不跨区移动；面板里 rail 只有单卡，跨区 ↑↓ disabled。
- **排序算法（采纳你的表述）**：`region` 内先剔除 `kind:'card'` 且在 `hidden` 的卡 → 按 `order.indexOf(id)` 稳定排序 → 未出现在 `order` 的卡按注册表原顺序追加到尾部。
- **deco（`rule`）位置（新增硬要求，交付 2 必须实现并断言）**：`order` 与 `hidden` 都不作用于 `kind:'deco'`；渲染时 **deco 保留槽位**——遍历该 region 注册表顺序的过滤序列（hidden 只剔除 card），`deco` 原样在该位置输出，`card` 依次从已排序队列填入其余槽位。效果：空 `order` 时顺序/HTML 与现状一致；自定义排序后 `rule` 既不消失、也不被排到末尾/开头。加断言：默认顺序不变；排序后 `rule` 仍在原槽位（主区第 5 个槽位，隐藏卡时随过滤序列压缩）；`rule` 不受 `hidden` 影响。
- 运行时钩子 `window.__lbTodayLayout`（`norm`/`merge`/`snapshot`）保留，不改成产品逻辑。

### 7.2 裁定 B —— 采纳 B-2：`size` 两档版式保留，新增 `span` 管 1/2/4 列

- `size: { cardId: 'compact' | 'wide' }` 保持 E1 枚举/白名单与 `verify-today-layout.py:102` 原断言；含义＝**每卡版式两档**。
- 新增 `span: { cardId: 1 | 2 | 4 }`：只接受**数字** `1`/`2`/`4`（其余丢）；含义＝**列宽跨度**；缺省不写＝占整行（现状）。
- 1/2/4 映射与你的断点（桌面 ≥1180px 4 轨、701–1179px 2 轨、≤700px 1 轨；窄屏钳制）**认可**；`span` 只对 `region:'main'` 生效（rail 忽略）。
- **`.tl-grid` / `.today-cell` 包装只在用户自定义（`size` 或 `span` 非空）时出现**：默认空 `todayLayout` 时**零 wrapper、零 `.tl-grid`**，`.today-grid` 仍 `display:block`（`verify-three-layouts.py:176/187` 必须继续通过；E1 快照默认 HTML 只多编辑入口与天气占位）。若只有 `size` 无 `span`，是否进 `.tl-grid` 由你定，但默认态必须不变。
- **版式两档必须有可断言的计算样式/几何差异**（不能只是空类）：compact / wide 各自改变什么写进注释与文档；测试抽样断言 compact ≠ wide ≠ 默认（computed style/几何）；本批视觉保持克制，优先复用现有 token（`theme-v2.css` 预期 0 改动）。
- **四档布局实测**：`span` 网格与样式必须在 `top` 与非 top（至少 `flat` 或 `wide` 之一）都生效（要盖过 `theme-v2.css:265–267`，用限定在 `.tl-*` 的高权重选择器，如 `:root:is(...) .today-grid.tl-grid`；不许用广域 `!important` 影响其它页）；`@media (max-width:700px)` / `≤960px` 不横向溢出。
- `normalizeTodayLayout` 返回固定四键；`verify-today-layout.py` 的 `:52` 默认串、`:82` 卡数（P3 后 8）、`:103` 键集合、`:108` 快照默认值按新 schema 更新并新增 order/span 归一断言；**原 `[4]` 合并、深拷贝、`[5]` 归一、`[6]` 导入导出用例逐条保留**。

### 7.3 裁定 C —— 采纳，编辑态按以下口径落地

- **入口**：`.today-layout-bar` 放 `.today-col` 顶部（不进 `TODAY_CARDS`）；非编辑态只显示「编辑布局」按钮；编辑态显示提示 + 「恢复默认」+「完成」。`renderRegion` 在自定义包装模式下如 `.today-col{display:contents}`，工具条与面板必须 `grid-column:1/-1` 占整行。
- **面板**：`div.tl-panel`（`role="region"`、中文 `aria-label`）按 `TODAY_CARDS.filter(c => c.kind === 'card')` 列出全部卡（**按 kind 过滤，不做 id 白名单**；含 weather；不含 `rule` deco、不含不进注册表的 `backfill-bar`）；可给注册表项加 `label` 字段（不改 id/kind/region）。每行：中文卡名、↑、↓、隐藏/显示、版式（默认/紧凑/宽）、列宽（默认/1 列/2 列/4 列）；首尾与跨区单卡对应按钮 `disabled`。
- **隐藏 = 真不渲染**（`renderRegion` 不输出，DOM 不存在，不是 `display:none`）；被隐藏卡在面板里仍保留一行（标「已隐藏」+「显示」）可找回。
- **互斥**：进入今日编辑态时若 `cardSortMode` 为真先置 `false`；点 `card-sort` 进入常驻卡排序时若今日编辑态为真先退出；**切走 today 视图时退出今日编辑态**；两者永不同时为真。默认态 `verify-card-sort.py` 行为不变。
- **保存语义**：即时写入（采纳你的表）；每个改变动作：整份更新 `state.todayLayout` → `state.todayLayoutAt = Date.now()` → `save()` → `render()`；进入/退出编辑态不写、不 bump；「恢复默认」把四键清空 `{hidden:[],order:[],size:{},span:{}}` 并 bump + `save()`（保持编辑态）；`save()` 既有 600ms 防抖（`index.html:1870–1871`）复用，不另造定时器。
- **可访问性**：全部按钮 `type="button"`、中文 `aria-label`/`title`；`:focus-visible` 可见；`@media (pointer:coarse)` 命中区 ≥40px；编辑态期间卡内业务按钮不可误触（参照 `app.css:1114–1120` 的 `is-sorting` 思路），完成/退出后恢复可点（要有断言）。
- 离开 today 后不得残留编辑态样式/禁点类。

### 7.4 裁定 D —— 骨架方案采纳；**追加 D-1：「数据源可选」必须有用户闭环（内置 1 个免密钥 provider + 最小设置入口）**

- **采纳**：provider 注册表（`window.__lbWeather` 作注册/注入口，保留 e2e 注入）、配置 `localStorage` 键 `lifeboard.weather.v1`（`{enabled:false, provider:'', place:{name:'',lat:null,lon:null}}`）、缓存键 `lifeboard.weather.cache.v1`（`{provider, place, data:{text,tempC}, fetchedAt}`）、TTL 30 分钟、超时 5000ms + `AbortController` + 并发去重、首屏后宏任务发起、固定 `min-height:96px` 防 CLS、失败/超时/500/坏 JSON 落占位 +「重试」按钮（仅手动）、陈旧缓存显示 +「上次更新 HH:MM」、`pageerror` = 0、**默认 `enabled:false` 零外部请求**。不进 state、不走云同步。
- **追加 D-1（硬要求）**：任务说明的「**数据源可选**」不能只有空注册表：
  1. 内置 **≥1 个免密钥 HTTPS、浏览器直连的 provider**（推荐 Open-Meteo：城市名 → geocoding → 当前天气；不新增后端、不把任何 key 放前端；若换别的免密钥源，交付 2 说明理由与 CORS/可达性）。WMO 天气码 → 中文文案（晴/多云/阴/小雨/…）。
  2. 提供一个**最小中文设置入口**（建议挂在天气卡未启用/未配置态内：「设置」→ 内联小表单：数据源下拉（未启用 / 已注册 provider）+ 城市名输入 + 保存/停用；位置用城市名 geocode，结果存 `place` 一并缓存；**不做浏览器定位权限**，记遗留）。选择启用并保存后才发请求；停用/清除回占位；geocode 无结果或失败 → 中文提示且不写入 enabled。
  3. 天气卡默认登记位置：`TODAY_CARDS` 追加 `{ id:'weather', region:'main', kind:'card', label:'天气', render: renderTodayWeather }`，放在 `quick-add` 之后、`rule` 之前；未启用态占位文案中文（如「天气 · 未启用」+「设置」）。被 `hidden` 时既不渲染也不发请求。
  4. 所有测试只走 `page.route` / 注入 provider，**不打真网**；默认路径断言非本机 host 请求数 = 0；启用内置源成功、缓存命中、TTL 过期、断网、超时、500、坏 JSON、geocode 失败各有用例。
  - 说明：这是对交付 1「纯骨架、无内置源」的**追加裁定**，依据任务说明 E2「数据源可选、失败/超时占位、不阻塞首屏、结果本地缓存」中「可选」须用户可达；其余按你方案。真实源只在用户显式启用后请求，不影响默认零请求与现有 172 个 `networkidle` 脚本。

### 7.5 裁定 E/F —— 采纳新文件 `assets/ui/today.js` 与 P1–P4 四笔

- **JS 落点**：接受新建 `assets/ui/today.js`（`LB.ui.today`）；`<script src="assets/ui/today.js?v=332">` 插 `index.html:132`（notify.js）之后；SW `ASSETS` 在 `:28` 后加 `./assets/ui/today.js?v=' + VER`；`tools/make_release.FIXED` 在 `:69` 后加 `'assets/ui/today.js'`。`_check_script.mjs` 自动扫 `assets/ui/*.js`（:19）覆盖语法与 `data-act`。
- **拆笔**：按你的 P1 → P2 → P3 → P4 执行，每笔 `git add <具体文件>`、独立可回退：
  - **P1**：新建 `assets/ui/today.css` + `<link>`（task.css :48 后、theme-v2 :52 前）/ SW `ASSETS` / `FIXED` 三处 + `e2e/verify-today-css.py`；零行为变化、`check_shell` 绿。
  - **P2**：`seedState` / `normalizeTodayLayout`（扩 `order`/`span`，保留 `size`）/ `renderRegion` 消费 / 编辑态动作 + 工具条/面板 + `assets/ui/today.js`（编辑面板与纯函数）+ `<script>` 三处同步；修订 `verify-today-layout.py` + 新增 `verify-today-edit.py`。
  - **P3**：`weather` 登记 + `renderTodayWeather` + `today.js` 天气 provider/配置/缓存/超时 + D-1 内置源与设置入口 + 天气样式；`verify-today-layout.py` 卡数 7→8 + 新增 `verify-weather-card.py`。
  - **P4**：`docs/CHANGE-MAP.md`（`:64`/`:65` + 新日志行）+ 文档（如 `AI-CONTEXT` 需更新先核对规则）+ `shot-today-e1.py` 新基线说明（不入库）。
- 版本不 bump（`?v=332`）、不出包、不推送、不部署。

### 7.6 提示词订正与判据补丁（交付 2 起生效）

- **订正**：正文里 `node e2e/_check_script.mjs` 有误（`e2e/` 下无此文件）；正确命令是仓库根 `node _check_script.mjs`（`run_e2e.py:74` 即按根路径调）。交付 3/文档一律用正确命令。
- **事实补记**：`theme-v2.css:265–267` 已把四档布局统一为单列、无右栏（E1 提示词里关于 `wide` 两栏的描述已被主题层覆盖；本批默认布局仍为单列，与 `verify-three-layouts.py` 一致）。
- **判据补丁**：§2.1 第 2 条「默认观感差异仅有意新增」接受你在交付 1 列的白名单（编辑入口/天气占位/为自定义包装所必需但不出现于默认态的类）；第 3 条增加 **deco 槽位保持 / 跨区排序不串区 / 离开 today 退出编辑态** 断言；第 5 条增加 **四档布局下 span 网格生效（top + 至少一档非 top）、size 两档有可断言差异、`.tl-grid` 高权重覆盖 theme-v2**；第 4 条增加 **D-1 设置入口启用前 0 请求、启用后仅 1 次、geocode 失败不启用**；第 7 条 `--quick` 仍为 **15 绿**（新 `verify-*` 不进 `--quick`），`--full` 期望 **126 + 3 = 129 绿 / 0 红 / 0 已知腐化**（若增删脚本按实测数，交付 3 写明）。
- 造错 A–D 按你草案执行（可选 E）；假时钟注意点同 §2.3。

### 7.7 交付 2 前别再问的口径

- 所有 `today.js` 新增符号挂 `LB.ui.today` 或被 `index.html` 引用前先确认 `LB.ui` 命名空间已有（其它 12 个 ui 模块同构）；新增 `data-act` 必须全部进 `ACTIONS`（`_check_script.mjs` 会抓 missing handlers）。
- `normalizeTodayLayout` 的旧值兼容：旧 `{hidden,size}` 归一后自动补 `order: [], span: {}`；旧 `size:'compact'|'wide'` 全保留；`todayLayoutAt` 语义/合并语义不变。
- 交付 2 的自检输出请直接贴命令与数字；交付 3 按 §3 十项，附 `--full --jobs 1` 汇总行（解释器完整路径）、退出码、日志目录。

---

## 8. 统筹裁定（2026-12-15 · 交付 3 · **E2 放行结项**）

**E2 放行结项，进度 9 / 13。** 统筹独立复算（实跑/读日志，不采信自报）：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| HEAD / 工作区 | `5105d36` · tracked 零改动 · 未跟踪 108 | `git log -1` = `5105d36`（19:11:29）；`--porcelain --untracked-files=no` 0 行；`git status --porcelain \| grep '^??'` = 108 | 一致 |
| 规模 `7bbe6dc..HEAD` | 15 文件 +2,256 / −37 | `git diff --numstat` 合计 **15 文件 +2,270 / −37**（多 14 行＝`5105d36` 新增断言；你报的是该笔之前口径）；会话自有 12 文件 **+2,107 / −36**（除 CI 80/0 + 统筹 LEDGER 1/1 + 提示词 82/0）；逐文件与 §2 一致 | 订正（非阻塞） |
| 行数 | index 14,825 · core 744 · today.css 169 · today.js 775 · SW 131 · make_release 270 | `wc -l` 逐项一致；`e2e/*.py` 183 → **186**；`app.css` 4,616 / `theme-v2.css` 2,238 / `task.css` 311 未变 | 一致 |
| md5 零污染 | app/theme-v2/task 未变 | 复算 `4d01b2f2…` / `32d80ca1…` / `b7ed9036…` 均等于开工前 | 一致 |
| 全量闸门 | 129 绿 / 0 黄 / 0 红 / 0 腐化，3810.4s，exit 0，日志 `20261215-180137`（129 份） | 日志目录 **129 份**；逐日志扫「非 0 失败」**0 命中**（仅 `verify-batch4` 的 socketserver Traceback 噪声，同日志 20/20 通过，与既有记录一致）；`git diff b3ed3b8..HEAD -- index.html assets/ service-worker.js tools/` 为空 → **全量之后的 2 笔只动测试/文档，产品树与全量时相同**；`5105d36` 新增断言由统筹实跑复验 **71/0** | 一致 |
| `--quick` | 15 绿，52.1s，日志 `20261215-190714` | **统筹独立复跑：绿 15 / 黄 0 / 红 0 / 用时 63.1s / exit 0**（日志 `20261215-191918`） | 一致 |
| 静态三件 | `check_shell` 通过（SW 30）、`_check_script` missing none、`check-doc-anchors` 通过 | 复跑：`check_shell` **SW 30 / 引用 20 / 必需 23 / FIXED 34**，断言 A/B/C 通过 exit 0；`node _check_script.mjs` exit 0 `missing handlers: none`（15 个动态 `data-act` 仅提示含新 `today-hide/show/size/span`）；锚点全部通过 exit 0 | 一致 |
| 新增/修订测试 | edit 71/0 · layout 48/0 · weather 41/0 · css 19/0 · three-layouts 28/28 · card-sort 27/27 | **统筹逐条独立实跑**：71/0 · 48/0 · 41/0 · 19/0 · 28/28 · **27/0**，全部 exit 0 | 一致 |
| 范围红线 | 不 bump、不出包、不推送、无新顶层 state、api 零改 | `?v=332`；`api.php`/`api/` 零改动；`todayEditMode` 纯视图变量；天气只进 localStorage；`cardOrder`/`cardSortMode` 零改（`verify-card-sort` 27/0、`verify-three-layouts` 28/28 实跑通过） | 合规 |
| 造错 A–E | 逐一红→复原→绿 | 接受报告（结局断言由统筹实跑 71/0 覆盖）；产品树与造错前一致 | 采信 |

### 8.1 环境假红与测试改动（已核，不追改）

- run2（128/1）、run3（125/4）为环境/慢机假红（单独复跑均全绿）；run4 终态 **129/0/0/0**。未改测试消产品红；`verify-weather-card.py` 首屏等待放宽仅把判据改为「状态证明未阻塞」（0ddcedc），可接受。
- 全量之后 `5105d36` 仅补 2 条 `rule`/deco 断言（产品零改动），统筹已单独实跑 71/0。

### 8.2 落地确认（对照 §7 裁定）

- A：`todayLayout` 四键 `{hidden, order, size, span}`；order 同 region、不白名单、上限 64；`cardOrder` 零改动无迁移；`rule` deco 槽位保持已实现并断言（隐藏卡压缩后仍在过滤序列槽位）。
- B：`size` 保留 compact/wide（两档计算样式差异已断言：默认 padding 0/border 0、compact 10/12、wide 16/20）；`span` 数字 1/2/4 仅 main；`.tl-grid`/`.today-cell` 仅自定义时出现，默认零 wrapper；四档布局下高权重覆盖 `theme-v2:265–267` 生效；移动端 375–1440 无横向溢出、控件不重叠、`pointer:coarse` ≥40px。
- C：工具条/面板按 `kind:'card'` 过滤 7 卡（含 weather，排除 rule/backfill）；隐藏=DOM 不存在且面板可找回；与 `cardSortMode` 双向互斥、切走 today 退出；即时写入 `todayLayoutApply` → bump → `save()` → `render()`；恢复默认清四键并保持编辑态。
- D/D-1：默认 `enabled:false` 零外部请求；内置 Open-Meteo（geocode→当前天气、WMO 中文）+ 天气卡「设置」最小闭环（源下拉/城市/保存/停用，geocode 失败不启用）；缓存 `lifeboard.weather.cache.v1` TTL 30min、超时 5000ms；失败占位 + 手动重试 + 陈旧缓存「上次结果 HH:MM」；`min-height:96px`；隐藏不渲染不请求；`window.__lbWeather` 注入口保留。
- E/F：`assets/ui/today.js` 挂 `LB.ui.today`（775 行），`<link>`/`<script>`/SW/FIXED 三处同步齐；提交链 P1 `59f6fea` → P2 `a6ea985` → P3 `699aec3` → P4 `b3ed3b8`，补笔 `0ddcedc`（测试加固）· `667d3dc`（文档补记）· `5105d36`（补断言）。并行 CI 提交 `fcc9eb5`/`44826dd` 非本批（不入本批台账）。

### 8.3 遗留（照记，不阻塞结项）

1. 浏览器定位权限未做（城市名 geocode 口径）。
2. 真实 Open-Meteo 外网未实测：测试全走 `page.route` 桩；首次线上启用需实测 CORS/可达性（失败仅落占位，不影响默认零请求）。
3. 观察到的小缺口（E3 或单笔顺手修）：同会话停留超过 TTL（30min）后若再次 render，卡面会显示「天气加载中…」并带旧值，但 `weatherAutoTried` 已为真不会自动重发请求（需刷新/重进）；建议过期时自动重拉或给「重试」。不影响验收判据。
4. 既有遗留未动：`todayVisible()` 临时口径 · 39 条 CSS 阻塞 · `app.css` task 域残留 6 处 · 通知中心 701–1100px 无入口 · 浏览器定位。
5. E2 产品代码随本批提交，**未 bump、未出包、未部署**；推送按陛下指示进行（本批结项后随本地历史推至 `origin/main`）。

### 8.4 下一步

- 阶段 4 剩：**E3（视觉细化 + 出预览）→ F1 → F2 → G**；候选 D-c / L / U / I 不排。
- **E3 是新的一批**：请陛下开新对话，等到该环节且陛下说「写」再出 E3 提示词（按"不预先写下一批提示词"规则）。E3 必带：前后对比预览页（P2 改版必须出）、动效补 `prefers-reduced-motion`、token 复用（不硬编码色值）、不破坏默认零 wrapper 口径、可顺手处理 §8.3-3。

