# 阶段 4 批 E3 · 今日页卡片注册表（第 3 段：视觉细化 + 时钟卡 + 前后对比预览）

> 2026-12-15 19:45 · 统筹出稿。**E2 已放行结项（12-15，9/13）**：`--full --jobs 1` = 129 绿 / 0 黄 / 0 红 / 0 已知腐化（3,810.4s，exit 0，日志 `e2e-logs/20261215-180137`），裁定见 `docs/PROMPT-阶段4-批E2.md` §7/§8。本批是阶段 4 第 10 段，也是 E 段最后一段（**出预览**）。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → E1 → E2 → **E3** → F1 → F2 → G`。E3 等 H2 已满足；**F2 等 E3**（抽屉入口要挂稳定结构）。
> **本文件行号与数字是统筹 2026-12-15 19:45 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。

---

## 0. 你是谁 / 本批只做四件

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）。

### 0.1 本批只做四件

1. **今日页卡片视觉细化**：按 H2 的 token 体系在 `assets/ui/today.css` 内做今日页视觉升级（表面/层级/描边/圆角/间距节奏/标题层级/悬停与焦点/明暗一致性），**颜色 100% 走 token**（`today.css` 严格口径硬编码色值 = 0）。
   - 范围限今日页（选择器限 `.today-*` / `.tl-*` / `.weather-*` 或 `.today-col` 容器之下），**不得改变其它页面的样式**。
   - 保信息密度、全部中文文案、对比度底线（正文 ≥4.5:1、大字/图形 ≥3:1）；不破坏 E2 功能口径（默认空 `todayLayout` 仍零 `.tl-grid`/零 `.today-cell`、四档布局、编辑态、天气卡、移动端无溢出、`pointer:coarse` 命中区）。
2. **动效落地**：按 `docs/design/THEME-SPEC.md` §9.2 运动规范（先读该节全文 :251 起）做克制的状态切换/入场动效；**每条新动效都有 `prefers-reduced-motion: reduce` 降级**并实测。
3. **时钟卡落地**：`TODAY_CARDS` 新增 `id:'clock'` / `kind:'card'` / `region:'main'` / `label:'时钟'`（内容/格式/默认位置/刷新方式由交付 1 裁定）；纯本地时间、无网络、无 state/localStorage、自动兼容 E2 编辑态全部能力；刷新只更新卡内文本节点，**禁止每秒 `render()`**；离开 today 停/不空转。
4. **前后对比预览页（出预览 = 本批核心交付物）**：`_preview-阶段4-E3-今日页视觉对比-2026-12-15.html`（仓库根，`.gitignore:46` 的 `_preview-*.html` 忽略、不入库），单文件离线自包含，展示 before（开工时 HEAD 基线）vs after（本批终态）：明暗两态、默认/编辑态/天气/时钟等状态、逐项改动清单、动效与 reduced-motion 说明、token/判据摘要；截图存 `e2e/shots/e3/`（`.gitignore:3` 的 `e2e/shots/` 忽略、不入库）。

### 0.2 本批不做（越界即打回）

- **不改 `assets/app.css`**（md5 `4d01b2f28d99ba21e31ca04a98ddfa2a` 必须不变）、**不改 `assets/ui/task.css`**（md5 `b7ed90368c2ca530e8d9a4d47d94e222` 不变）。
- `assets/theme-v2.css`：**现有 token 的值一处不许改**；本批原则上零改动（优先复用现有 token）；确需新增才按 H2 先例 append（`:root` 与 `[data-theme="dark"]` 成对 + 逐条列出），暗色机制是 `[data-theme="dark"]`，**不是 `prefers-color-scheme`**。
- **不新增 state 顶层字段、不改 `todayLayout` schema（四键不变）、不改 `normalizeTodayLayout`/合并/兜底的行为**；`todayEditMode` 保持纯视图变量（不进 state）。
- **不动 E1/E2 既有行为**：`todayVisible()` 临时口径、`cardOrder`/`cardSortMode`、编辑态交互与保存语义、四键消费规则、deco 槽位、天气 provider/缓存/默认零请求/`window.__lbWeather` 接口（视觉可改，数据与行为不动）；`api.php`/`api/` 零改动。
- **不新增外部网络请求/外部 CDN/字体/图标库**；不走构建/npm。
- 不动 39 条 CSS 阻塞、`app.css` task 域残留 6 处、通知中心 701–1100px 缺口等既有遗留。
- 不 bump 版本（阶段 4 全程不 bump，`?v=332`）、不出包、不推送、不部署、不装 MySQL。
- 不把预览页/截图纳入 git（它们在 gitignore 内）；不归置 108 个历史未跟踪项。
- 不做 F2（抽屉入口）及其它页面的视觉改版；不做 `/module today`（**不存在**，见 §1.3-H）。

### 0.3 收益与风险（为什么这一批要小心）

- 收益：E 段收官。卡片视觉与结构分离，用户首屏（今日页）观感提升；动效有规范可循；时钟卡成为注册表第 8 张卡（验证「加卡只登记一次」）；产出可给陛下确认的前后对比预览。
- 风险一：**视觉过火**——信息密度下降/对比度失守/暗色发灰，或改动看着像换了产品。方案要克制：沿 theme-v2 的纸感、层级、低饱和风格；每项改动能说清收益。
- 风险二：**动效重播**——`render()` 每次 `innerHTML` 整页重写（`#main`），任意「入场动画」会在每次保存/打卡后整屏闪；THEME-SPEC §9.2 只允许两类动画（class 状态切换 / 视图+日期指纹入场），不能无脑加 `animation` 到卡片。
- 风险三：**样式泄漏到其它页**——`.section-head` / `.task-row` / `.habit-card` / `.panel` 等是共享类；E3 规则若不限定在今日页容器下，会改其它 11 个视图。
- 风险四：**时钟卡**若用 `setInterval` 每秒调 `render()`：输入框焦点丢失、DOM 重建、假时钟测试卡死；若不清 timer：离开今日页仍空转或重复计时。
- 风险五：**既有测试断言的连锁**——加 clock 后 `TODAY_CARDS` 8 条 → 9 条、编辑面板 7 卡 → 8 卡、`rule` deco 槽位索引 5 → 可能 6（取决于 clock 插入位置）；`shot-today-e1.py` 与今日页 HTML/computed style 基线不再逐字节相同（本批有意改版）。只改有意变更断言 + 同时新增断言，不删原用例。
- 风险六：**基线与产物必须用同一版取证脚本**（E1/E2 结论）：改过截图脚本后旧基线作废；before 必须用同版脚本在改代码前拍。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 只读探测 + 设计，交下面四块后**停下等批**：

### 1.1 范围与风险表

逐块列：文件 / 函数或选择器 / 预计改动量 / 风险等级 / 回退方式。至少覆盖：`assets/ui/today.css`（7 节现有 + E3 新增分区）、`assets/theme-v2.css`（0 或新增 token 清单）、`index.html`（`TODAY_CARDS` 加 clock、时钟渲染、如需 class 钩子）、`assets/ui/today.js`（时钟/可选 TTL 修）、新增/修订 e2e、文档与预览/截图产物。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **现状重核**：逐条 `grep -n` 核 §4 行号；确认 `TODAY_CARDS` 现 8 条（7 `kind:'card'` + 1 deco `rule`，含 weather、无 clock）、`verify-today-css/layout/edit/weather` 现通过数（19/48/71/41）、md5、行数。
2. **Token 实地清点**：从 `theme-v2.css`（`:root` :12/:118、`[data-theme="dark"]` :127）列出**可用 token 清单**（按 表面/文字/线/强调/语义色/圆角/阴影/过渡 分类，给真实名字与值），标明 E3 计划复用的、以及拟新增的（新增给语义名、不含模块前缀、明暗值；先证明现有 token 不够用）。
3. **今日页 CSS 触点与作用域**：现有 `today.css` 7 节（:13 工具条 / :23 面板 / :69 包装模式 / :103 1180 断点 / :111 700 断点 / :122 编辑态禁点 / :131 天气卡 / :159 coarse / :167 reduced-motion）与 `app.css:3157–3170`、`:3241`、`:3247–3248`、`theme-v2.css:265–267` 的关系；给出 E3 每条新规则的选择器前缀（如何保证**只作用今日页**）与四档布局/断点下的适配。
4. **取证与基线方案**：说明复用 `e2e/shot-today-e1.py`（336 行，`:58` THEMES / `:61` LAYOUTS / `:62` STATES）还是新建 `e2e/shot-today-e3.py`（`shot-*` 不进闸门）；列**状态矩阵**（至少：light/dark × 桌面 1360×900 / 移动 390×844 × 默认有数据 / 空态 / 补记 / 编辑态 / 天气未启用 / 天气成功 / 天气失败 / 时钟）；流程：**同一版脚本 → 先在开工 HEAD（`94a6895`）代码上拍 `before` → 实现 → 再拍 `after`**；产物放 `e2e/shots/e3/before|after/`；预览页用这些图（base64 内嵌）。
5. **对比度取样计划**：列 ≥8 对关键 文本/背景（正文、次要字 `--muted` 类、卡片标题、强调数字、按钮文字、占位/未启用、错误文案、链接/焦点），说明明暗两态各怎么计算、阈值（正文 ≥4.5:1；大字 ≥3:1；图形/控件边界 ≥3:1 若适用）。
6. **动效清单与 reduced-motion 覆盖表**：逐条给「触发（class 切换/视图指纹/焦点）· 动的属性 · 时长/缓动 · 是否可能整页重播 · reduced-motion 对应声明」；先在 §1.3-B 拿裁定。
7. **时钟卡技术方案评估**：timer 启动/停止时机（进入 today / 离开 / 隐藏 / 卡被移出）、刷新粒度、局部更新的 DOM 节点、假时钟可测性（`pg.clock.install` + `fast_forward`，**不能用 `wait_for_function`**——假时钟下 rAF 不推进）；确认不影响其它脚本（默认有计时器但无网络/无 state 写）。
8. **e2e 影响面与改法**：`grep` 全部 186 个 `e2e/*.py` 中会受「注册表 8→9 / 面板 7→8 卡 / rule 槽位 / 今日页 HTML/CSS 基线」影响的脚本与断言行（至少 `verify-today-layout.py`、`verify-today-edit.py`、`verify-weather-card.py`、`verify-today-css.py`、`shot-today-e1.py`，以及其它引用 `.today-*`/`今日` 卡数的脚本），逐条给改法：**只改有意变更直接命中的断言 + 同时新增断言，不删其它原用例**。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

每条给「选项 + 你的建议 + 理由 + 代价」。必须覆盖：

- **A（视觉方案）今日页视觉方向与范围**：给 **≥2 个可选视觉方向**（或 1 主 1 备）与推荐：逐块说明改什么/不改什么（hero 概览、今日打卡 section-head + vital/habit 卡、待办 section-head + task-list、quick-add、week-mood、天气卡、右栏 rail-remind、编辑工具条/面板、空状态/补记模式）；卡片层级（表面/描边/圆角/阴影）、标题与数字排版层级、间距节奏、悬停/焦点、明暗两态的差异策略；明确「用现有哪些 token / 新增哪些 token（明暗值）」。**不要只写"更好看"**：每条改动给 CSS 属性级目标与验收方式。
- **B（动效）动效清单与实现**：哪些值得做（例：卡片悬停/焦点、按钮 active、编辑态进入/退出、打卡完成反馈、天气刷新/加载淡入、时钟秒点？）；**是否纯 CSS transition**；是否做入场动画（若做必须按视图指纹，同视图数据刷新不得重播）；每条给属性（只许 `transform`/`opacity` 等合成器属性，禁动 width/height/margin/padding/top/left/box-shadow）、时长（≤400ms）、同屏并发（≤3）、`prefers-reduced-motion` 降级；明确「不做」的清单（无限循环/视差/弹性等）。
- **C（时钟卡）**：内容与格式（如 `HH:MM:SS` 或 `HH:MM` + 日期/星期/问候；24 小时制、本地时区；中文）；默认位置（append 到注册表哪里？给理由，并明确对 `rule` deco 槽位与现有槽位断言的影响）；刷新粒度（每秒/每分钟）与实现（`textContent` 局部更新；timer 句柄如何随视图/隐藏停止；多次 `render()` 不重复建 timer）；是否显示秒；无障碍（不设逐秒 `aria-live`；`<time>` 语义可考虑）；是否可点击（建议不可点，纯展示）；测试方案（假时钟固定 2026-10-25 10:00:00 → 显示预期；`fast_forward` 后变化；不触发 `render()`；隐藏/切页停）。
- **D（天气+遗留）**：天气卡在 E3 视觉细化到什么程度（默认未启用 / 启用成功 / 加载 / 失败 / 陈旧缓存 / 设置表单的视觉统一）；**E2 §8.3-3 的 TTL 缺口是否顺手修**（同会话超 30min 后卡面「加载中…」带旧值但 `weatherAutoTried` 已真不重发；修法建议：`onTodayRendered`/`weatherCardHtml` 在 !fresh 且 status=ok 时重置或触发一次 refresh，或该态给「重试」；**若修单独一笔 + 新增断言**；不改默认零请求、不改缓存/TTL/接口；不修则记遗留）。
- **E（编辑态/设置表单视觉）**：`.today-layout-bar` / `.tl-panel` / `.tl-row` / `.tl-btn` / `.tl-seg-btn` / `.weather-form` 是否同批统一到新视觉；按钮约定（新建类蓝 `--action`；保存/确认/删除/重置/退出红 `.btn.primary`）；触控 `pointer:coarse` 命中区 ≥40px 保持；不破坏 E2 71 条断言。
- **F（取证/预览）**：新 `e2e/shot-today-e3.py` 还是复用 `shot-today-e1.py`（及基线重拍注意）；状态矩阵与产物命名；预览页分区（总览差异 / 明暗对照 / 状态矩阵 / 动效与 reduced-motion / token 清单 / 未改项 / 判据摘要）；图片内嵌 base64 与单文件大小上限（建议 ≤10MB）；预览页是否只读展示、不引入外链资源。
- **G（拆笔）**：建议 4–5 笔，每笔独立可回退：① `today.css` 视觉基础 + token（+动效，可独立一笔）② 时钟卡（`index.html` `TODAY_CARDS`/`renderTodayClock` + `today.js` + `today.css` 片段 + 测试与注册表断言更新）③ 天气/编辑态视觉（+ 可选 TTL 修，单独子笔）④ e2e 新/改测试 ⑤ 文档 + 预览页（预览/截图不入库）。给出每笔文件清单与依赖。
- **H（与提示词/任务说明不符处）**：逐条列并核实。已知：①任务说明 E3 写 `--module today`+截图对比、判据只写 `--quick` 绿——`tools/run_e2e.py` 的 `MODULES`（:137–170）**没有 today 模块**，本批终态仍跑 `--full --jobs 1`（基线 129＋新增脚本数）；②任务说明 §ok 22 的「E3 须 bump」与阶段 4「全程不 bump（`?v=332`）」冲突，按后者；③`e2e/*.py` 已 186 个（旧数字 181/183 过期）；④`shot-today-e1.py` 已 336 行、LAYOUTS 在 :61、STATES :62；⑤本批 E3 允许 `theme-v2.css` 追加 token 而 E2 说"预期 0 改动"——以 §0.2 为准（只 append 新增，不改旧值）。其余以你 grep 为准。

### 1.4 交付 1 附：判据与造错草案

把 §2.1 九条与 §2.2 造错细化成可执行脚本清单（脚本名 / 断言点 / 预计耗时）+ before/after 截图矩阵，供我批。

---

## 2. 交付 2（批完才动）

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| 1 | **视觉规格落地且截图为证** | 按 §1 裁定后的「视觉规格表」逐项核对（给对照表：项 / 规格 / 实测 / 证据）；`e2e/shots/e3/before/`（开工 HEAD `94a6895` 代码 + 同版脚本）与 `e2e/shots/e3/after/`（终态）覆盖 §1 矩阵（明暗 × 桌面/移动 × 默认/空/补记/编辑/天气/时钟）；PNG **不作为 pixel-0 判据**（E3 有意改版；跨会话抗锯齿差沿用 E1 口径），以规格核对 + 计算样式/几何断言 + 预览页为准 |
| 2 | **几何与响应式不回退** | 1440 / 1024 / 768 / 390 / 375 宽无横向溢出（`scrollWidth <= innerWidth`）；编辑态控件与卡内容不重叠（边界盒）；`pointer:coarse` 命中区 ≥40px；四档 `data-layout`（top/wide/flat/framed）正常；默认空 `todayLayout` 仍零 `.today-cell`/零 `.tl-grid`；`verify-three-layouts.py` 28/28、`verify-card-sort.py` 27/0、既有编辑/天气测试全绿（按新卡数更新后） |
| 3 | **Token 合规与零污染** | `assets/ui/today.css` 严格口径硬编码色值（`#hex`/`rgb()`/`rgba()`/`hsl()`）= **0**（`color-mix()` 输入须全为 `var()` 才允许）；无 `prefers-color-scheme`；`assets/app.css` md5 `4d01b2f2…`、`assets/ui/task.css` md5 `b7ed9036…` 不变；`theme-v2.css`：未新增则 md5 `32d80ca1…` 不变，若新增则逐条列 `:root`+`[data-theme="dark"]` 值且**现有 token 值零变**；所有新规则选择器限今日页作用域（静态扫描 + 抽样其它页 computed style 与 E2 一致/未受影响，至少抽 2 个非今日视图） |
| 4 | **对比度** | 按 §1.2-5 的取样表，明暗两态实测 ≥4.5:1（正文）/ ≥3:1（大字与图形）；不用 `--muted` 压彩底、`--bad` 不用小字；给每一对的数值与计算命令 |
| 5 | **动效规范 + reduced-motion** | 新增 animation/transition：只动合成器属性（`transform`/`opacity` 等，静态扫描无 width/height/top/left/margin/padding/box-shadow 动画）；时长 ≤400ms；同屏 ≤3；无 infinite；**`prefers-reduced-motion: reduce` 实测**（`emulate_media(reduced_motion='reduce')` 下关键元素 computed `transitionDuration`/`animationDuration` = 0s 或无动画）；非 reduce 下有预期声明；**同视图数据刷新（打卡/保存）不重播入场动画**（按 THEME-SPEC §9.2 的两种允许动画，给验证） |
| 6 | **时钟卡** | `TODAY_CARDS` 9 条（8 card + rule deco），`clock` 的 id/kind/region/label 正确；假时钟 2026-10-25 10:00:00 显示符合裁定格式；`fast_forward` 1s/60s 后文本更新；**不触发整页 `render()`**（证据：tick 后仍保留此前聚焦的输入框/标记节点或等价断言）；隐藏时不渲染且不再更新/timer 停；切走 today 后不空转、无 pageerror；无 state 写入、无 localStorage、无任何网络请求；无逐秒 `aria-live`；编辑面板含 clock 且 排序/隐藏/版式/列宽 生效；`verify-today-layout.py` / `verify-today-edit.py` / `verify-weather-card.py` 更新后全绿（计数按实） |
| 7 | **预览页（出预览）** | `_preview-阶段4-E3-今日页视觉对比-2026-12-15.html` 存在且**离线自包含**（无 `http(s)://` 外链资源/CDN；图片 base64 内嵌）；含 before/after 明暗两态对比、状态矩阵、逐项改动清单、动效与 reduced-motion 表、token 清单、未做项/遗留、判据摘要；中文界面；大小合理（建议 ≤10MB） |
| 8 | **闸门** | `check_shell.py` 退出码 0；`node _check_script.mjs` 缺 handler 0；`e2e/check-doc-anchors.py` 全过；`--quick` **绿 15 / 黄 0 / 红 0**；`--full --jobs 1` 终态 **129 + 新增 verify/test 脚本数**（例：新增 `verify-today-clock.py` 则 130）绿 / 0 红 / 0 已知腐化，退出码 0（贴汇总行 + 解释器完整路径 + 日志目录；若日志轮转触发 safe-delete 护栏致 exit 1，如实记 stderr，不当测试红） |
| 9 | **文档** | `docs/CHANGE-MAP.md`：`:64`（`viewToday`/`TODAY_CARDS`）、`:65`（`todayVisible` 标注零改动）更新 + 新增 clock/token/动效条目 + E3 日志行；`docs/PROMPT` 不动；行数变动 >500 才跑 `tools/gen_ai_context.py`（先核规则） |

### 2.2 造错必报（只跑绿不算验过）

至少四组（可选第五组）。**造错 → 确认对应判据变红（给输出）→ 复原 → 复跑变绿**；造错样本先自证「能红」；不许改产品去消测试红：

- **A（token/暗色）**：`today.css` 中一处颜色写死 hex（或新增 token 只写 `:root` 漏 `[data-theme="dark"]`）→ 判据 3（硬编码扫描）或判据 4（暗色对比度/计算样式）必红。
- **B（reduced-motion 缺失）**：删掉一条新动效的 `prefers-reduced-motion` 降级声明 → `emulate_media(reduced_motion='reduce')` 判据 5 必红。
- **C（时钟卡）**：停掉 tick，或改成每秒调 `render()` → 判据 6 必红（时间不更新 / 聚焦或标记节点丢失）。
- **D（作用域泄漏）**：把一条今日页规则写成广域选择器（如裸 `.section-head` / `.task-row`）→ 判据 3 的非今日页抽样或静态作用域扫描必红。
- 可选 **E（TTL 修复若做）**：撤销 TTL 修复 → 新用例必红。

### 2.3 测试纪律

- 新增测试必须 `verify-` / `test-` / `regression-` 前缀才进 `--full`；`shot-*` 只作取证不进闸门。
- **不改产品让测试变绿**；行为确属有意变更时允许改测试，但必须**同时新增**证明新行为的断言，且**不许删原用例**；本批会动的旧断言（8→9、面板 7→8 卡、rule 槽位、默认 html/computed 基线）逐条在交付 3 说明原因 + 新增了哪条。
- 别用「等条件」替换固定等待；时钟/动效用例注意假时钟：`pg.clock.install()` 下 `wait_for_function`（rAF）与 `setTimeout` 不推进，需 `fast_forward` 或避开假时钟。
- 截图/取证若做：基线必须同版脚本（改脚本后连同 before 重拍）；跨会话 PNG 有稀疏抗锯齿差，只作展示/取证。
- **跑 Python 一律写完整路径** `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，**禁止裸 `python`**。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors` 结果；日志目录名。
2. **规模**：`git diff --stat <开工前 HEAD>..HEAD`（**基线 SHA 不要从本文件抄**；开工第一件事 `git log -1` 记下并写进交付）；逐文件行数变化：`today.css`（行数/规则数/@media 数）、`today.js`、`index.html`、`theme-v2.css`（若新增 token）、新增/修订测试行数。
3. **判据实测**：§2.1 九条逐条给数字与命令。
4. **造错**：四组（或五组）逐条「造错 → 红 → 复原 → 绿」证据。
5. **视觉落地清单**：逐卡 before→after 要点；新增 token 表（明/暗值）；动效表（触发/属性/时长/reduced）；时钟卡细节（内容/位置/刷新/停止）；天气卡与编辑态视觉；TTL 是否修。
6. **预览页与截图**：预览页绝对路径 + 截图目录 `e2e/shots/e3/` 文件清单（before/after 各多少张）；说明我已可用 `present_files` 打开给陛下看。
7. **文档改动**：`docs/CHANGE-MAP.md` 条目与行号 + E3 日志行；`gen_ai_context.py` 是否跑（行数变动 >500 才跑）。
8. **未解决项 / 遗留**：照记（不自行消号）；新增遗留单列。
9. **与提示词不符处**（含交付 1 之后新发现的）。
10. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` **空输出** + 未跟踪项仍 108 个（新预览/截图都被 gitignore 忽略，若多出未跟踪说明）；给 F1 / F2 的建议（F2 抽屉入口挂稳定结构，今日页结构改动清单）。

---

## 4. 事实核对（统筹 2026-12-15 19:45 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | `94a6895`（19:23:32，E2 放行裁定入库）——**以 `git log -1` 为准** |
| 版本 | 本地与线上 v332；阶段 4 **全程不 bump**（`?v=332`） |
| 行数 | `index.html` **14,825** · `assets/core.js` **744** · `assets/app.css` **4,616** · `assets/theme-v2.css` **2,238** · `assets/ui/task.css` **311** · `assets/ui/today.css` **169** · `assets/ui/today.js` **775** · `service-worker.js` **131** · `tools/make_release.py` **270** |
| md5 | `app.css` `4d01b2f28d99ba21e31ca04a98ddfa2a` · `theme-v2.css` `32d80ca10c6c504eb0a111bd3475710a` · `task.css` `b7ed90368c2ca530e8d9a4d47d94e222` · `today.css` `a301b3ffc855757872fe480c8a00bbeb` · `today.js` `bdd8c46ebbf3a89dbd5a5e68690862b4` |
| e2e / 闸门 | `e2e/*.py` **186**；`--full --jobs 1` 基线 **129 绿 / 0 黄 / 0 红 / 0 已知腐化**（3,810.4s，日志 `e2e-logs/20261215-180137`）；`--quick` 绿 15 |
| 今日页测试现态 | `verify-today-css.py` 93 行 / **19** 断言 · `verify-today-layout.py` 238 行 / **48** · `verify-today-edit.py` 417 行 / **71** · `verify-weather-card.py` 385 行 / **41** · `shot-today-e1.py` 336 行（`:58` THEMES / `:61` LAYOUTS / `:62` STATES 8 态） |
| 解释器 | Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`；浏览器 `channel='chrome'` |

### 4.2 今日页关键锚点（E2 之后）

| 项 | 位置（快照） | 备注 |
|---|---|---|
| `TODAY_CARDS` | `index.html:6624–6633` | **8 条**：hero / habits / tasks / quick-add / weather / **rule(deco)** / week-mood / rail-remind；每项有 `label`。E3 加 `clock` → **9 条** |
| `viewToday()` | `index.html:6635` 起（至约 :6832） | 零参；`VIEWS` 注册 `index.html:9811`（`today: viewToday`）；渲染入口 `index.html:10538`（`$('#main').innerHTML = … (VIEWS[view] \|\| viewToday)() …`） |
| `renderRegion` | `index.html:6776` | hidden / order / size / span 消费；deco 槽位；`.today-cell` 包装仅自定义时 |
| `renderTodayWeather` | `index.html:6611` | 调 `LB.ui.today.weatherCardHtml()` |
| `renderTodayLayoutBar` | `index.html:6616` | 调 `LB.ui.today.layoutBarHtml(...)`；工具条/面板 |
| 版式 helper | `renderTodayHero` :6533（其余函数在其后） | 薄包装约定保留 |
| `todayLayout` 归一 / 钩子 | `normalizeTodayLayout` `index.html:6000` · `__lbTodayLayout` :5791 · `todayEditMode` :1727 | 四键 `{hidden, order, size, span}`；`todayLayoutApply` :12508；`card-sort` 互斥动作 :12961/:12997 |
| 天气子系统 | `assets/ui/today.js:229–753`（weather 部分）· `onTodayRendered` :513 · `weatherRefresh` :472 · `weatherCardHtml` :656 · `weatherAutoTried` :262 | E2 §8.3-3：同会话超 TTL 后 `weatherAutoTried` 为真不重发，卡面落「天气加载中…」带旧值（可选修，见 §1.3-D） |
| CSS 分区 | `today.css`：1 工具条 :13 · 2 面板 :23 · 3 自定义包装 :69 · `@media 1180` :103 · `@media 700` :111 · 4 编辑态禁点 :122 · 5 天气卡 :131 · 6 coarse :159 · 7 reduced-motion :167 | E3 新样式追加/细化在本文件，分区继续标号 |
| 主题 token | `theme-v2.css` `:root` :12 / :118，`[data-theme="dark"]` :127；根块唯一 token 名 **89**（H2 口径） | 现有 token 值不许改；新增只能 append 两态 |

### 4.3 相关工具 / 约定 / 雷区

- `e2e/shot-today-e1.py`（336 行）：`e2e/shots/today-e1/` 已 gitignore；`e2e/shots/` 被 `.gitignore:3` 忽略；根目录 `_preview-*.html` 被 `.gitignore:46` 忽略。
- 取证确定性参数：`shot-task-h1.py` 同组 Chrome 参数（`--disable-lcd-text` 等）与防白屏/防重播注入（注入 `animation:none/transition:none` 会削弱动效证据——E3 若拍动效需另拍或用 `emulate_media`，交付 1 说明）。
- 主题与运动规范：`docs/design/THEME-SPEC.md` §9.2 运动规范（:251 起）、§10 可访问性（:299 起）——**硬性约束先于设计偏好**。
- H2 先例：`docs/PROMPT-阶段4-批H2.md` §7（token 定义放 `theme-v2.css`、新 token 两态值、`today.css` 只 `var()`）；H1/H2 结论：39 条阻塞不动、`app.css` 4,616 行不动。
- E2 已定口径（不重开）：`docs/PROMPT-阶段4-批E2.md` §7/§8（四键 schema、order 同 region 不白名单、deco 槽位、size/span、编辑态即时写入、天气 D-1 内置 Open-Meteo + 设置入口、`today.css` 硬编码 0、默认零 wrapper/零 `.tl-grid`）。
- 工具：`tools/check_shell.py`（现 SW 30 / 引用 20 / 必需 23 / FIXED 34）；`node _check_script.mjs`（根，勿写 e2e/）；`e2e/check-doc-anchors.py`。
- 阶段 4 全程不 bump；`api.php`/`api/` 不改；108 个历史未跟踪项不算改动、不归置；`git status` 判据用 `--porcelain --untracked-files=no`。

---

## 5. 红线（本批相关）

1. 不整读 `index.html`（14,825 行）：`grep -n` / `Read(offset=)` 定点取。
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
| 假时钟：`pg.clock.install()` 下 `wait_for_function`（rAF）与 `setTimeout` 不推进 | 时钟/动效用例用 `fast_forward` 或避开假时钟；别用「等条件」硬替代 |
| `--full` 里的配额类/偶发假红 | 先看 `e2e-logs/<时间>/<脚本>.log` 原文，别改测试去消；`--retry` 可兜偶发 |
| `--full` 绿色但进程退出码 1 | 已知环境 safe-delete 批量护栏拦日志轮转（第 6 个旧目录）；如实记录，别当测试红 |
| 108 个未跟踪项 | 不算改动、不归置；判据用 `--porcelain --untracked-files=no`；预览页/截图在 gitignore 内不应出现在 `git status` |
| 广域 CSS / `!important` | 新规则限今日页容器/命名空间；不得影响其它视图；`grep` + 抽样实测 |
| 动效重播 | 读 THEME-SPEC §9.2：状态切换 transition 或视图+日期指纹入场；`render()` 整体重写 `#main`，别无脑挂卡片 `animation` |
| 视觉改动覆盖了语义/可点区域 | 悬停、active、focus-visible 都验证；编辑/保存/重试等按钮仍可点，`pointer:coarse` 命中区不退步 |
| 默认空布局口径被破坏 | 默认无 `.tl-cell`/`.tl-grid`；四档布局与 `verify-three-layouts` 28/28 仍绿 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定题 A–H / 判据与造错草案 / 与提示词不符处。
- [ ] 交付 2：视觉/动效/时钟/预览落地 + 判据 1–9 脚本输出 + 造错 A–D（可选 E）+ 截图矩阵 before/after 同版脚本 + `git diff` 自查（app.css/task.css md5、today.css 硬编码 0、theme-v2 现有值未改）。
- [ ] 交付 3：十项回报 + `--full --jobs 1` 汇总行（解释器路径、退出码、日志目录）+ `git status --porcelain --untracked-files=no` 空输出 + 未跟踪仍 108 + 预览页路径。
- [ ] 不 bump、不出包、不推送、不部署。

---

*本提示词由阶段 4 统筹会话于 2026-12-15 生成。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-16 12:40 · 交付 3 · **E3 放行结项**）

**E3 放行结项，进度 10 / 13。** 本批按陛下裁定**只保留 A2 视觉 + B2 动效 + 前后对比预览**；C 时钟卡 / D 天气视觉+TTL / E 编辑态视觉由陛下「先不做这三个」跳过，转遗留（不阻塞结项，不视为交付缺项）。统筹独立复算（实跑/读日志，不采信自报）：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| HEAD / 工作区 | `94a26ff` · tracked 零改动 · 未跟踪 108 | `git log -1` = `94a26ff`；`--porcelain --untracked-files=no` 0；未跟踪 108；三笔 `889f919` → `82394a0` → `94a26ff` | 一致 |
| 规模 `51e64fe..HEAD` | 5 文件 +993/−3 | `git diff --stat` 复算 **5 files +993/−3**：`today.css` +173（169→**342**）· `index.html` +11/−1（14,825→**14,835**）· `verify-today-visual.py` 675 · `shot-today-e3.py` 130 · `CHANGE-MAP.md` +4/−2（→770）；`e2e/*.py` 186→**188** | 一致 |
| 零污染 | app/task/theme-v2/today.js 未改 | md5 复算：`app.css` `4d01b2f2…`、`task.css` `b7ed9036…`、`theme-v2.css` `32d80ca1…`、`today.js` `bdd8c46e…`、`core.js` `3e888bcb…`；`today.css` 引用的 token（`--hero-chip-bg/border/text` `--radius` `--radius-sm` `--line-strong` `--accent-2` `--accent-soft` `--on-accent` `--action`）在 `theme-v2.css` 均存在（各 1–2 处定义） | 一致 |
| `--quick` | 15/0/0，57.9s | 统筹独立复跑：**绿 15 / 黄 0 / 红 0**，74.1s，exit 0（日志 `e2e-logs/20261216-124140`） | 一致 |
| 静态三件 | `check_shell` / `_check_script` / 锚点全过 | 复跑：SW 30 / 引用 20 / 必需 23 / FIXED 34 全 PASS；`node _check_script.mjs` exit 0 `missing handlers: none`；`check-doc-anchors` 全部通过 | 一致 |
| 全量 | 129 绿 / 0 黄 / 1 红（`verify-task-drawer` 时段假红）；日志 130 份 | 日志目录 `e2e-logs/20261215-230608` **130 份**；红项扫描仅 `verify-task-drawer.py.log`；该日志末行 `- 没动过通知时间时自动跟随开始时间 << 00:30 → 00:30 (开始 00:30)`（通过 58 / 失败 1）；**统筹 12:41 窗内独立复跑：通过 59 / 失败 0，exit 0** → 时段假红成立，等价 **130 绿 / 0 红 / 0 已知腐化** | 一致（见 §8.1） |
| 今日页测试 | visual 62/0；css 19 / layout 48 / edit 71 / weather 41 / three-layouts 28 / card-sort 27 | **独立复跑 `verify-today-visual.py`：62 通过 / 0 失败 exit 0；`verify-today-css.py`：19/0 exit 0**；其余 5 项日志核对通过 | 一致 |
| 预览页 | 4.7MB，16 帧 base64 | `_preview-阶段4-E3-今日页视觉对比-2026-12-15.html` **4,831,228 B**，含 **16 个 `data:image`**、`http(s)://` 出现 **0 次**（无外链/CDN）；`e2e/shots/e3/before|after/` 各 **21 项**（20 jpg + meta）；均 gitignore | 一致 |
| 跳过项 | C/D/E 未做 | `TODAY_CARDS` 仍 8 条（无 clock）、`today.js` md5 未变（TTL 未修）、编辑面板原样 —— 与陛下裁定一致 | 合规 |

### 8.1 时窗订正（本轮又一发现，写入记忆与台账）

`verify-task-drawer.py` 的时段性假红窗**不是**旧记的 23:30–23:59，也**不止** 00:00–00:29；按当前代码两条断言各自触发：

1. **23:45–23:59**：`时间自动填下一个半小时整点`（`e2e/verify-task-drawer.py:152`）。`dtpNextHalf()`（`assets/ui/task.js:1362–1368`）把 23:45 之后的“下一个半小时”夹到 `23:45`，不再严格晚于当前时刻 → 断言必失败（23:44 及之前、00:00–23:44 正常）。
2. **00:00–00:29**：`没动过通知时间时自动跟随开始时间`（`:229`）。此时 `dtpNextHalf()` 得 `00:30`，且测试选的是当月 10 号（非今天）→ 时间列表从 `00:00` 起，第 3 槽正是 `00:30`；前置自动跟随把 `notifyTime` 也写成 `00:30`，于是 `nt_before != st_now` 必失败。00:30 起 `dtpNextHalf` 变 `01:00`，恢复。

→ **验收避开每日 23:45–次日 00:29**（跨午夜连续窗）。本次全量 23:06 起跑、约 00:12 跑到该脚本，正好落入 00:00–00:29 所以红；00:32 与 12:41 两次窗外独立复跑均 59/0。**未改测试、未改产品**，按假红记录。

### 8.2 落地确认（A2 + B2）

- **A2 保留范围**：`section-head` 改浅纸带（去金线、左 4px 红标）、hero 16px + chips token 化、常驻/习惯卡 16px + 顶部浅纸带（`:not(.is-done)` 保留完成态）、待办合并为一张纸 + 发丝行、quick-add 浅底托槽、周/心情 `--surface-2` 16px、空态/补记条、rail token 修正、保留区块焦点环 `--action`；明暗 11 对对比度全达标（报告值抽样：hero h1 15.92/13.35、按钮 4.83/4.83、焦点环 4.63/3.16；修复占位 2.76→5.69、补记按钮暗 2.26→5.29）；`today.css` 硬编码色值 0、`!important` 0、无 `prefers-color-scheme`；选择器全具名且限今日页（造错 D 实证裸 `.section-head` 会红 + 探针泄漏）。
- **B2 动效**：M1 状态色过渡 140ms、M2 按压 `scale(.97)` 90ms、B2 入场 200ms（单元素 `.today-col`，key=`today|selectedDate` / `view|view`）；只动合成器/色属性、≤400ms、无 infinite；`prefers-reduced-motion: reduce` 覆盖全（造错 B 实证缺一组即红）；`todayEnterKey/todayEnterOn` 是纯视图变量（不进 state；同视图同日期重绘不重播；切日期/切回播 200ms——造错 C′ 实证恒 true 会红）。
- **造错 A–D（+C′ 替代时钟组）** 予采信：最终态均由统筹实跑 visual 62/0 覆盖。
- **预览页**：已由执行会话以 present_files 打开过一次；本会话收尾由统筹再次 present 给陛下。

### 8.3 遗留（照记，不阻塞结项）

1. **时钟卡（C）未做**：陛下裁定先不做；`TODAY_CARDS` 仍 8 条、无 clock。待点名再启动（原 E3 判据 §2.1-6 保存备用）。
2. **天气卡视觉细化 + E2 §8.3-3 TTL 缺口（D）未做**：天气卡保持 E2 原版（12px/白底实线/96px）；`onTodayRendered` 同会话超 30min 后 `weatherAutoTried` 已真不重发（卡面「加载中…」带旧值）仍在。
3. **编辑态视觉细化（E）未做**：`.today-layout-bar` / `.tl-panel` / 天气设置表单保持 E2 原样；测试发现暗色 `.tl-seg-btn.is-on` 对比度 **1.97:1**（E2 既有，留待视觉批次修）。
4. `verify-task-drawer` 时段假红仍在（窗：每日 23:45–次日 00:29，见 §8.1）；未修测试/产品。
5. 既有遗留照旧：`todayVisible()` 临时口径 · 39 条 CSS 阻塞 · `app.css` task 域残留 6 处 · 动效归位 · 通知中心 701–1100px 入口 · 天气定位权限。
6. E3 产品代码未 bump（`?v=332`）、未出包、未部署；提交 `889f919` / `82394a0` / `94a26ff`。

### 8.4 下一步

- 阶段 4 剩：**F1（三渠道后端 + 数据层：钉钉/飞书/SCMax）→ F2（抽屉 12 入口接线）→ G（`schema_migrations` + `migrate.php`）**；候选 D-c / L / U / I 不排。
- F2 等 E3 已满足。E3 只新增 `.today-grid.is-entering` 类名、无 DOM 结构改动；F2 挂稳定壳层（`.shell-top .st-right` 或 `.today-col .today-layout-bar` 同级真实节点），不要挂会被 `.today-cell` 包裹的卡内。
- F1 注意：一切通知渠道必须并入通知路由（CHS + 路由矩阵 + 注册表），禁止绕过直发；每渠道 mock 路由与单测。
- **F1 是新的一批**：请陛下开新对话；提示词按「不预先写下一批」等陛下说「写」再出。
