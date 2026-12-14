# PROMPT · 阶段 4 批 H2（CSS 试点 · 第 2 段：task 域 token 化）· 2026-12-14 16:30

> **接 H1，在同一个会话里继续**（不要开新会话）。沿用 H1 的边界、判据方法与取图脚本，本文件只写**增量**。
> H1 已结项：`app.css` 4910 → 4616、`assets/ui/task.css` 312 行 / 220 条规则 / 8 个 `@media` 块，10 张基线在 `e2e/shots/h1/baseline/`。

---

## 0. 本批只做三件

1. **task 域硬编码色值 → 语义 token**（模块 CSS 只引用 token，不写色值）；
2. **动效归位**：`keyframes` 加 `kf-task-*` 前缀，并补 `prefers-reduced-motion` 降级；
3. **处理 H1 遗留的 32 条阻塞**（28 条 `:focus-visible` + `.chip` 4 条）—— 用重跑的不动点判定决定它们能否搬。

**不做**：改任何视觉（不调色、不改间距、不改圆角）、**不改** `theme-v2.css` 现有 token 的值（**允许追加**新 token，含 `[data-theme="dark"]` 块）、不碰 `app.css` 里非 task 的规则、不 bump 版本、不出包、不推送。

### 三条批次决定

1. **token 定义放 `assets/theme-v2.css`**（唯一主题层），`task.css` 只引用。理由：暗色基调只改一处；若把 token 定义在 `task.css`，暗色要写两套。
   **注意暗色机制不是 `prefers-color-scheme`，而是 `[data-theme="dark"]`**（`theme-v2.css:121` 起，全仓无 `prefers-color-scheme`）。新增 token 时必须同时在 `:root`（或现有明色定义处）与 `[data-theme="dark"]` 块里各给一条值。
2. **新增 token 的明色值必须与原硬编码值逐字相等** —— 否则像素判据必然红。暗色值按现有覆盖规则给，**给不出就保持阻塞并报我**，不许为了让暗色"看起来差不多"而改明色。
3. **提交三笔**：`tools/` 脚本一笔 → token 化与动效一笔 → 文档一笔。逐个 `git add`。

---

## 1. 交付 1（先做，停一次等我批）

### 1.1 第一件事：把不动点判定脚本收进 `tools/`

H1 的分析脚本在 `%TEMP%`（`h1_analyze.py` / `h1_risk.py` / `h1_doc.py`）。请整理成 **`tools/css_owners.py`**（纯标准库、只读），要求：

- 能复现 H1 的三问与不动点剔除（输入 `assets/app.css` + `assets/ui/*.css` + `index.html` + `assets/ui/*.js`，输出清单数据）；
- 支持 `--json`；退出码 0/1；
- **顺带把"后续留存规则选择器不含类令牌"这条修正写进去**（H1 交付 2 补的那条，28 条 `:focus-visible` 就是它抓出来的）。

提交后本批后续都跑 `tools/css_owners.py`，不再用临时脚本。

### 1.2 口径数字（脚本输出，禁止手算）

| 问 | 要给的 |
|---|---|
| `task.css` 里硬编码色值多少处 | **先给口径**：严格（hex / `rgb()` / `rgba()` / `hsl()`）与宽口径（含 `color-mix()`）各多少；任务说明估的是"40–60 处"，我实测严格口径是 **10** 处，差异要能解释 |
| 其中多少能直接映射到 `theme-v2.css` 现有 token | 逐条列 `原值 → 现有 token`，等值才允许映射 |
| 多少需要新增 token | 列出语义名建议（见 1.3） |
| 动效 | `app.css` 现有 **11 个** `keyframes`（`fadeIn` / `popIn` / `barDrain` / `barOut` / `barIn` / `dwIn` / `bsShine` / `psUp` / `sync-pulse` / `holdGlow` / `holdRing`），`task.css` 里 **0 个**。先判定**哪些被 `task.css` 的 `animation` 引用** —— 只有这些才归位，其余留在 `app.css` 不动；并说明各自是否有 `prefers-reduced-motion` 降级 |

### 1.3 token 命名与映射表

- **优先复用 `theme-v2.css` 现有 165 个 token**（`--bg` / `--surface` / `--surface-2` / `--text` …，定义在 `:13` 起）；
- 确需新增时用**语义名**（如 `--task-overdue`、`--task-done`），**不要加模块前缀**（E3 要复用这套命名）；
- 每个新增 token 必须同时给**明色值与暗色值**，并注明"暗色值取自哪条现有覆盖"；
- 输出成表：`| 原硬编码值 | 出现处（文件:行） | 目标 token | 明色值 | 暗色值 | 是否有暗色覆盖 |`。

### 1.4 阻塞预判

对 32 条遗留阻塞，用**重跑的不动点判定**给出结论：token 化之后它们是否可搬（token 化会减少属性交集，倒置面随之缩小）。逐条给"可搬 / 仍阻塞 + 原因"。

**停，等我批。**

---

## 2. 交付 2（落地 + 判据）

### 判据（缺一条即打回）

| # | 判据 | 怎么测 |
|---|---|---|
| 1 | **像素 0 差异**（容差 0） | 复用 H1 的 10 张基线（`e2e/shots/h1/baseline/`），搬/改完重拍 `--tag after` 再 `--compare baseline after`，**明暗两态都必须 0** |
| 2 | **计算样式一致** | H1 的 10 份 dump 脚本；`getComputedStyle` 返回的是解析后的值，所以 `hex` → `var()` 只要等值就应当完全一致。若出现差异，说明某个 token 值不等值 |
| 3 | **task 域硬编码色值归零** | 脚本统计 `assets/ui/task.css` 的严格口径色值 = 0（`color-mix()` 单列，若仍存在要逐条说明为什么不是色值） |
| 4 | **动效归位** | **被 task 规则引用的** `keyframes` 全部搬进 `task.css` 并加 `kf-task-*` 前缀（不是把 `app.css` 里 11 个全改）；每个都有 `prefers-reduced-motion` 降级分支；`grep` 确认无其它文件引用旧名字 |
| 5 | **闸门全绿** | `check_shell`、`node _check_script.mjs`、`check-doc-anchors.py`、`--quick`；交付 3 前跑 **`--full --jobs 1`**（约 55 分钟） |

**造错必报**（沿用 H1 的两条，并加一条）：
- 从 `ASSETS` 删 `task.css` → `check_shell` 断言 A 必红；
- `<link>` 挪到 `theme-v2.css` 之后 → 必须出现可见像素差异；
- **新增**：把某个 token 的明色值故意改 1 个色阶 → 判据 1 必须在**对应态**红（证明像素比对真能看见 token 值变化）。

### 会撞车的坑

1. **暗色是最容易翻车的地方**：原硬编码色值在暗色下可能靠 `theme-v2.css` 的同名选择器覆盖；换成 token 后若新 token 没有暗色覆盖，暗色态会变成明色值 —— 表现是**只有暗色那几张基线红**。所以每迁一个值都要看暗色。
2. `theme-v2.css` 只**新增** token，不改现有 token 的值（改了会影响全站）。
3. `keyframes` 改名要同步改 `animation` / `animation-name` 引用；先 `grep` 确认引用只在 `task.css` 内。
4. `prefers-reduced-motion` 降级要放在 `task.css` 的对应 media 块里，不要污染 `theme-v2.css`。
5. 解释器一律写完整路径 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，**禁止裸 `python`**。

---

## 3. 交付节奏（停两次）

- **交付 1**：`tools/css_owners.py` 入库 + 1.2 口径数字 + 1.3 token 映射表 + 1.4 阻塞结论 → **停**。
- **交付 2**：token 化 + 动效归位 + 五条判据实测（含造错）→ **停**。
- **交付 3**：十项回报（含 `--full` 汇总行）。

## 4. 十项回报

1. 终态数字：`--full` / `--quick` 汇总行（附解释器路径）+ `check_shell` + `_check_script` + `check-doc-anchors`；
2. 规模：`git diff --stat` 原文 + `task.css` 前后行数；
3. 五条判据的实测输出（含三组造错）；
4. token 映射表与新增 token 清单（明暗两态）；
5. 32 条阻塞的最终结论（搬了几条、剩几条、原因）；
6. 文档改动（`CHANGE-MAP` + 清单修订）；
7. 未解决项；
8. 与本提示词不符处；
9. 三笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给 E1 的一句话建议（token 体系怎么被 E 批复用）。

---

*本提示词由阶段 4 统筹会话于 2026-12-14 16:30 生成。行号均为快照，开工前重核。*

---

## 7. 统筹裁定（2026-12-14 16:45，优先于上文冲突处）

执行会话开工前做了事实核对，以下为裁定：

### 7.1 动效归位**从本批移除**

实测 `task.css` 里 `animation` / `-webkit-animation` **0 次**，`app.css` 的 11 个 `keyframes` 无一被它引用 → 判据 4 天然满足，无事可做。给 `task.css` 加动效属于**改视觉**，与 §0「不做：改任何视觉」冲突。

- **判据 4 改为**：确认 `task.css` 无 animation 引用（0 个），11 个 keyframes 原地不动。
- **判据 1 的口径必须写明**：那 10 张基线是在注入 `*{animation:none!important;transition:none!important}` 之后拍的，**判据 1 不覆盖动效**。本批不动动效，所以无影响，但口径要写进交付。
- 动效归位记入遗留，等 E 批视觉细化时再谈。

### 7.2 32 条阻塞：**本批不解**

token 化只动色值，28 条 `:focus-visible` 冲突的属性是 `border-radius`，属性交集不会缩小 → 重跑仍是阻塞；`.chip` 4 条的阻塞原因是选择器含无引用类，与 token 化无关。

- **§1.4 改为**：用收编后的工具重跑一次，**确认结论仍成立**（作为工具自检），不要求本批搬动任何一条。
- 28 条：台账记「**永久阻塞，除非将来统一调整焦点环策略**」（根因是 `app.css:2702` 的全局 `:focus-visible{border-radius:8px}`，改它影响全站）。
- `.chip` 4 条：需先清死代码 —— `.due-row` / `.quick-due` / `.tk-p` 实测都只在 `app.css` 出现（`index.html` 与 `assets/ui/*.js` 均为 0）。**注意**：`tk-p` 的子串 `tk-props2` 在 `assets/ui/task.js:1247`，别把它误判成引用。清死代码属另批。

### 7.3 三条口径修正

1. **token 映射表按唯一名口径**：`theme-v2.css` 唯一 token 名 **88** 个，165 是"定义处次数"（明暗各一份）。
2. **dark 覆盖：删 4 条、留 1 条（2026-12-14 16:50 修正）**
   - **删** `task.css:201–204` 四个 `[data-theme="dark"] .prio-badge.p-*`（设 `--pc`）—— 前提是这四个优先级色的新 token 在 `theme-v2.css` 的 `[data-theme="dark"]` 块里有**等值**暗色值（`#7EA2FF` / `#6FD3A5` / `#F0B45A` / `#F08A82`）；暗色态判据 1/2 一旦有差异立即恢复并标阻塞。
   - **留** `task.css:196` 的 `[data-theme="dark"] .pill-st{--pc:#7EA2FF}`：`.pill-st` 的基础规则因 `:focus-visible` 冲突被列入 28 条永久阻塞、留在 `app.css:2132`（`--pc:var(--action)`），所以这一条是 **`.pill-st` 默认态唯一的暗色来源**，删掉暗色会回落到明色蓝。改为**值 token 化**：`--pc:var(--task-pill-st)`，并在 `theme-v2.css` 的 `[data-theme="dark"]` 块新增 `--task-pill-st:#7EA2FF`（**只在 dark 块定义**，明色不使用，交付里注明）。
   - **口径提醒**：`app.css:2138–2139` 还有 `.pill-st.doing` / `.pill-st.done` 的暗色覆盖（`#F08A82` / `#6FD3A5`），属于被阻塞的 `.pill-st` 家族，**本批不动**；判据 3 的"硬编码归零"只统计 `assets/ui/task.css`，交付里写明这个口径。
   - **token 命名避开 `--pc` 语义**：`--pc` 是逐元素自定义属性（优先级色），新 token 是主题层全局变量，不要混用命名。
3. **`.tk-sub input:checked::after` 的 `#fff` 批准新增明暗同值 token**（编号不变） —— 前提是先用**暗色基线**证明该处当前计算值确实是 `#fff`（给证据：计算样式 dump 或像素取样）。若暗色下并非 `#fff`，则不能同值，按阻塞处理。

### 7.4 工具收编范围扩大

`%TEMP%` 里的 **`h1_move.py`（搬运器）也要收进 `tools/`**，并给 `tools/css_owners.py` 补「统计 `task.css` 硬编码色值」的能力（否则交付 2 又会冒临时脚本）。

- **归属数据复用 `tools/impact.py --owners --json`**（批 C 建、H1 全程用），不要另起一套口径，避免两套漂移；
- 退出码定义：`0` = 正常，`1` = 用法或数据错误（不需要 `impact.py` 的 2）。
- **判据 2 的 dump 不必改**：现有 dump 取 75 个标准属性 + `:root` 自定义属性，不含元素级 `--pc`；但 `--pc` 的消费属性（`app.css:2133–2144` 的 `color` / `border-*-color` / `background`）都在 dump 里，token 值不等值必然在判据 2 暴露。**不要为此改 dump 或重拍基线**。

### 7.5 两条提醒

- **基线必须用 `e2e/shots/h1/baseline/`（搬运前那组）**，不能用 `after/` —— 用 after 等于只验 H2 单批，用 baseline 才是"H1+H2 合起来视觉零变化"。
- **`--full` 的总数基线是 125**（D-a/D-b 加了 `verify-*`），不是 120。


---

## 8. 统筹裁定（2026-12-14 17:20 · 交付 1 已放行，优先于上文冲突处）

交付 1 已核验通过，**放行进交付 2**。统筹独立重算（不接受自报数字）结果如下，**与你的报告逐项吻合**：

| 项 | 你的数字 | 统筹重算 | 结论 |
|---|---|---|---|
| `app.css` md5 | `4d01b2f28d99` | `4d01b2f28d99ba21e31ca04a98ddfa2a` | 一致 |
| `task.css` 严格色值 | 10 条 / 10 处 | 10 行（196–204、241）、hex 出现 10 次 | 一致 |
| 宽口径（含 `color-mix()`） | 19 条 / 19 处 | 9 处 `color-mix()`，输入全为 `var()` | 一致 |
| `task.css` animation | 0 | `grep -c animation` = 0 | 一致 |
| `app.css` keyframes | 11 | 11 | 一致 |
| `prefers-reduced-motion` | 4 处 | `app.css:1979/2523`、`theme-v2.css:1537/2177` | 一致 |
| token 行首唯一名 | 88 | 88 | 一致 |
| token 根块唯一名 | 89 | 89（`:root` ∪ `[data-theme="dark"]`） | 一致 |
| 两文件根块并集 | 90 | 90（+ `app.css :root` 28 个） | 一致 |
| 定义处次数 | 165 | **165 = 根块内定义处合计**（`:root` 89 + dark 76） | 一致 |
| 可搬候选 → 不动点后 | 35 → 0 | 实跑 `css_owners.py`：35 → 0，剔除 35 | 一致 |
| 阻塞总数 | 39 = 28 + 7 + 4 | 实跑：focus-visible 28 / 共享类 7（9 对）/ 无引用类 4 | 一致 |
| `--selfcheck` 对账 | 四项一致 | 1247 / 1185 / 251 / 62 全 OK，退出码 0 | 一致 |
| `--on-accent` 明暗同值 | `#ffffff` / `#ffffff` | `theme-v2.css:27` 与 `:136` | 一致 |
| `--action` 暗色 | `#2c68ff` ≠ `#7EA2FF` | `:35` 与 `:142` 均 `#2c68ff` | 你的"不能复用"判断成立 |

**交付 1 放行。** 以下为交付 2 的裁定：

### 8.1 `impact.py` 是否扩 glob —— 授权，但单独一笔

- **授权**给 `tools/impact.py` 加**可选**的候选源参数（把 `assets/ui/*.css` 纳入），**默认行为必须逐字节不变**（现有 e2e / 文档 / H1 口径零回归）。
- **单独一笔提交**，不与 token 化混在一起（能独立回退）。
- 扩完后 `css_owners.py --selfcheck` 仍须对账通过 —— 口径是"**以 `app.css` 单独为源时与 `impact.py` 默认参数一致**"，不是两工具在扩源后互相一致（那等于自己对自己）。
- 理由：H1 搬走后有 76 个类只存在于 `task.css`，E2/E3 还要复用这套归属数据；两套候选源长期并存正是红线 5 的温床。

### 8.2 阻塞口径改为 39 条（提示词的 32 条是漏算）

提示词 §7.2 的"32 条"= 28 + 4，**漏了 7 条共享类令牌冲突**（9 对冲突、7 条候选规则）。台账与交接文档按 **39 条**记：

- **28 条** `:focus-visible` —— 永久阻塞（除非将来统一调整焦点环策略）；
- **7 条** 共享类令牌（`.ts-chip:hover`、`.bcal-d:hover`、`.arch-zone:hover`、`.arch-row .ar-btn:hover`、`.dtp-grid .d:hover`、`.dtp-time-box:hover`、`.dtp-tl button:hover`）；
- **4 条** 无引用类（`.due-row .chip` ×2、`.task-sheet .tk-p:focus-within`、`#task-form .quick-due .chip`）。

**本批仍一条不搬**，只做工具自检。交付 2 的报告里请按 39 条写。

### 8.3 token 数字口径：以后必须写明用的是哪一个

四个数都成立，但**口径不同**，混用必错：

| 数 | 口径 | 用途 |
|---|---|---|
| 88 | 行首 `grep` 唯一名（漏 3 个非行首、多数 2 个根块外的） | **不作判据** |
| 89 | `theme-v2.css` 根块内唯一名 | 判据用这个 |
| 90 | 两文件根块并集（含 `app.css :root` 28 个） | 说明"有效池"时用 |
| 165 | 根块内定义处次数 | 只作规模参考 |

### 8.4 行号纠错（提示词 §7.2 写错）

全局 `:focus-visible{border-radius:8px}` 的真实行号是 **`app.css:2502`**，不是 §7.2 写的 `2702`（H1 搬走 294 行后行号下移）。**不改产品、不改判据**，只作记录；交付里引用行号请用 2502。

### 8.5 交付 2 的执行确认

- token 映射照你 1.3 的表执行：新增 **5 个**（`--task-prio-normal/medium/urgent/critical` + `--task-pill-st`），`--task-pill-st` **只在 `[data-theme="dark"]` 块定义**；`#fff` → **复用现有 `--on-accent`**（明暗同值已核实，不必新增）。
- 命名避开 `--pc` 语义（逐元素属性）—— 你的方案已满足。
- **判据 3「硬编码归零」只统计 `assets/ui/task.css`**（`app.css:2138–2139` 的 `.pill-st.doing/.done` 属被阻塞家族，本批不动），交付里写明这条口径。
- 判据 1 的基线用 **`e2e/shots/h1/baseline/`**；判据 1 **不覆盖动效**（基线是注入 `*{animation:none!important;transition:none!important}` 后拍的），交付里写明。
- **版本不 bump**（阶段 4 全程不 bump，新 CSS 沿用 `?v=332`）。
- 交付 3 须跑 **`--full --jobs 1`**，与 **125 绿**基线对比 —— 这同时补掉 **H1 未跑全量**的欠账。
- 交付 3 的 `git status` 判据是 `git status --porcelain --untracked-files=no`（tracked 零改动）；**工作区有 108 个历史未跟踪项，不算改动、不要归置**。

---

## 9. 统筹裁定（2026-12-14 17:55 · 交付 2 已放行，优先于上文冲突处）

**交付 2 放行，进交付 3。** 统筹独立重算（脚本/命令实跑，非采信自报）结果如下：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| 三笔提交 | `d939b22`→`ae23f22`→`adfc614` | 顺序与内容一致；tracked 零改动 | 一致 |
| 改动范围 | — | `ae23f22` 仅 `tools/` 两文件；`adfc614` 仅 `theme-v2.css` / `task.css` / `e2e/shot-task-h1.py`；**`app.css` md5 仍 `4d01b2f28d99…`** | 干净 |
| 5 个 token | 明 `:109–112`（4 个）/ 暗 `:215–219`（5 个） | 位置与值全部核对；`--task-pill-st` **只在 dark 块** | 一致 |
| 明暗值逐字相等 | 是 | 与 `HEAD~1` 的 `task.css` 原值逐字比对：明 `#2C68FF/#2f7d5c/#96601F/#c0483c`、暗 `#7EA2FF/#6FD3A5/#F0B45A/#F08A82/#7EA2FF` 全等 | 一致 |
| 判据 3 | `task.css` 严格 0 / `color-mix()` 9 | `grep` 严格 hex = **0**；`color-mix` = **9** | 一致 |
| 规则数 220→216 | 是 | `{` 计数 228→224（=220→216 条规则），`@media` 8→8 | 一致 |
| 判据 1 | 0 差异 / 20,169,280 | **复跑 `--compare baseline after`：0 差异 / 20,169,280**；dump 新增 4(明)/5(暗)、变化 0、删除 0、有差异元素 0 | 一致 |
| 判据 1′ | 0 差异 / 2,592,000 | **复跑 `--compare token-base token-after --states token`：0 差异 / 2,592,000**，退出码 0 | 一致 |
| 造错 B | 997,823 像素 / 74–89 元素 | **复跑 `--compare baseline err-order`：997,823 像素 / 74–89 元素**，退出码 1 | 一致 |
| 造错 C | 明 148 像素 / 1 元素 | **复跑 `--compare token-base token-err --states token`：明 148 / 暗 0、有差异元素 1**，**退出码 1**（判据确实能红） | 一致 |
| `impact.py` 默认不变 | 是 | `--owners --json` 仍 `candidates 1247 / referenced 1185`；`--selfcheck` 四项 OK | 裁定 8.1 满足 |
| `check_shell` | 通过 | 实跑通过，退出码 0 | 一致 |
| `--quick` | 绿 15 / 黄 0 / 红 0（61.2s） | **独立复跑：绿 15 / 黄 0 / 红 0，83.8s，退出码 0**（仅耗时差异） | 一致 |
| 版本不 bump | 是 | `task.css?v=332`、`theme-v2.css?v=332` | 一致 |
| token 状态补充 | 默认仍 10 态 | `STATES` 仍 5 态 ×明暗 = 10 张，`EXTRA_STATES=['token']`；`baseline/meta.json` 仍 10 态、clock 未变 | 处理方式正确 |

**你那条"必须先说的发现"成立**：三个选择器在原 10 态里一个都不渲染，不补 token 态则判据 1/2 与造错 C 全是空覆盖。补得对，且没有破坏默认 10 态与 H1 基线。

### 9.1 一条待补口径：`app.css` 的"6 处 task 域色值"

我按"选择器含 task 域类名"数到 **5–7 行**：`app.css:134`（`.task-row.done .check` 的 `#fff`）、`:1716`（`.prio`）、`:1717`（`.task`）、`:2138` / `:2139`（`.pill-st.doing/.done` 暗色，必属）；`:2648`（`.md-task`）与 `:3740`（`.mv-pill`）是否计入取决于口径。

**交付 3 请给出你算"6 处"的脚本命令**（红线 5：数字化断言必须脚本输出），或按实际改写该数字。判据 3 只统计 `assets/ui/task.css`，**不受影响**。

### 9.2 一条口径区分（写进交付 3 文档）

- 5 个新 token：明暗值与原硬编码**逐字相等**（字符串级）。
- `#fff` → `var(--on-accent)`：是**等值不等字**（`#fff` vs `#ffffff`），由判据 1/1′ 的像素 0 差异覆盖。

交付 3 的文档里请把这两类分开写，避免下一批照抄"逐字相等"时把 `--on-accent` 复用误判为违规。

### 9.3 交付 3 范围确认

1. **文档笔**：`docs/CHANGE-MAP.md` + 清单修订（task 域 token 化、5 个 token、`--task-pill-st` 只在 dark、39 条阻塞、token 四口径、`app.css:2502`）。`tools`/`docs` 改动**不需 bump**。
2. **`--full --jobs 1`**：与 **125 绿**基线对比（同时补掉 H1 未跑全量的欠账）；贴汇总行时**必须附解释器完整路径**（红线 6）。
3. **十项回报**：终态数字、规模、反测试、文档、未解决项、与提示词不符处、提交号、`git status --porcelain --untracked-files=no` 空输出、给下一批的建议。
4. **不要**：`git add -A` / `.`；不要归置 108 个未跟踪项；不要 bump 版本；不要动 `app.css`（39 条阻塞一条不搬）；不要为本机补上线前验收去装 MySQL。
5. **已知遗留照记**：动效归位（等 E 批）· `app.css` task 域残留色值（等清死代码/解阻塞）· 39 条阻塞 · `impact.py` 扩源已完成（`ae23f22`）。
