# PROMPT · 阶段 4 批 D-a（数据正确性 · 同步语义）· 2026-12-13 22:02

> 把本文件全文复制到**新会话**的第一条消息。只读本文件 + 文中点名的文件，不要贴历史对话。
> **这是阶段 4 风险最高的一批**：动的是全站唯一的数据通道，改错会静默丢数据。

---

## 0. 你是谁、边界在哪

你是**执行会话**，只做本批三件（B1 / B2 / B4）。可改：`assets/core.js`、`assets/ui/*.js`（仅涉及删除与属性拼接处）、`index.html`（仅在必须时，见下）、`e2e/test-core.mjs`、`e2e/test-merge.mjs`、相关 `e2e/verify-*.py`（仅删除类断言）、`docs/CHANGE-MAP.md`。

**不许改**：`assets/app.css`、`assets/theme-v2.css`、`api/**`、`install/**`、SQL 表结构、`index.html` 里与本批无关的任何一行。

### 三条批次决定（已定）

1. **只做 D-a**。D-b（C1 债务 notify / C5 服药业务日期）另批，别顺手做。**B1 的 9 类不是"一个循环"能覆盖的**，合并逻辑分散在 5 处（见下"合并面地图"）。
2. **不 bump 版本、不出包、不推送**。前端改了但本地领先线上，这是允许的；出包等 G 之后统一走流程。
3. **提交三笔**：合并语义（`assets/core.js`）→ 调用侧与加固（`assets/ui/*.js` + `index.html`）→ 测试与文档。每笔 `git add <具体文件>`。

### 坐标（22:02 实测；开工先 `git log -1` 与 `grep -n` 复核）

| 项 | 值 |
|---|---|
| HEAD | `6aa8364` |
| `assets/core.js` | **639 行**；`mergeStates` 工厂 `:12`、导出 `:281`；`mergeByDay` `:88`；`normalizeState` `:293` / `:420`；`repairBackup` `:431` / `:607` |
| 三处同步（前端入口） | `index.html:1488` / `:2236` / `:11603` —— 都只是转发 `window.LB.*`，**真正逻辑在 `core.js`** |
| 现有墓碑 | **只有运动记录**：`assets/ui/move.js:2458`、`:2520`（`deletedAt` + `updatedAt`），`:2531` 撤销时 `delete back.deletedAt` |
| 裸拼 `data-id` | `assets/ui/task.js` **18 处**（`data-id="' + ... + '"`） |
| 现有合并测试 | `e2e/test-core.mjs`（250 行）、`e2e/test-merge.mjs`（191 行） |
| 基线 | `--quick` 全绿 15；`node _check_script` used 259 / defined 270 / missing 0 |

### 合并面在哪（本批最重要的地图，**我核过，不要照旧假设"一个循环搞定"**）

`mergeStates` 的数组合并**分散在 5 处**，策略各不相同：

| # | 位置 | 覆盖实体 | 现行策略 |
|---|---|---|---|
| 1 | `core.js:19` 的 `forEach` 循环 | habits / tasks / meds / weights / essays | 按 id 并集；其中 **habits(:32) 已按 updatedAt**、**meds(:44) 已按 updatedAt + stockBase 特例**、**tasks(:64) 云端为主 + comments 并集**、**weights / essays 无分支 → 云端为主** |
| 2 | `core.js:127` | cravings | `remote.concat(local 中未出现过的)` —— 云端为主 |
| 3 | `core.js:136` | packs | 同上 |
| 4 | `core.js:161` | notices | 同上；**注释里已明写"只在一端删掉会被另一端合并回来"**，这正是 B1 的靶心证据 |
| 5 | `core.js:170` | countdowns | 按 id 去重 + 比 `updatedAt`（v313 起） |

`checks` / `doses` 走 `mergeByDay`（`core.js:88`），**不在上面五处**，本批不碰。

### 开工前必做：把现状读清再动手（交付 1 必须包含结论）

1. **`core.js` 的 `mergeStates` 逐分支读一遍**，列出：哪些实体已经按 `updatedAt` 判新旧（注释里已有"习惯也按 updatedAt""新的一侧整体胜出"），哪些仍硬编码"云端为主"。**别重复实现已有的逻辑，也别把已有的改坏。**
2. **`normalizeState` / `repairBackup` 对每个实体的字段白名单**抄出来，标出哪些会**丢弃未知字段**——墓碑字段一旦被白名单丢掉，删了就会复活。
3. **引用面盘点**：`grep -n "id ===\|find(t =>\|\.taskId\|\.habitId\|\.medId"` 之类，列出"按 ID 互相引用"的位置。B4 重生成 ID 会破坏这些引用。
4. 找出现有删除入口：`habit-del` / `task-del` / `med-del` / `weight-del` / `essay-del` 等对应的 handler，确认它们现在是**真删**还是软删。

---

## 1. 三件具体做什么

### B1 · 统一墓碑（9 类可删实体）

**现状**：`deletedAt` 只在运动记录里有（`move.js:2458`）。其余实体删除是**真删**，于是"A 设备删除、B 设备还持有旧副本"时，合并按 id 并集会把记录**复活**。

**做**：
- 给 **habits / tasks / meds / weights / essays / countdowns / cravings / packs / notices**（9 类）补 `deletedAt` + `updatedAt`；删除入口改为写 `{deletedAt: now, updatedAt: now}`，**不真删**。
- **必须逐个合并块改**（见上面地图）：只改 `:19` 那个循环，cravings / packs / notices 三处的 `concat` 策略仍会把墓碑覆盖回来——**注释里已经承认了这个后果**。countdowns（`:170`）虽然比 `updatedAt`，但它不处理删除，同样要补墓碑单调。
- **删除单调**：合并时墓碑只增不减——对端即使没有该记录、或该记录 `deletedAt` 为空，也**不得清除**本地已有的 `deletedAt`。
- **读取侧过滤**：所有渲染与统计必须在入口过滤 `deletedAt`（照 `move.js:247` 的写法）。这是最容易漏的一步：漏一处就是"删了还在列表里"。
- **保留期清理**：墓碑保留 30–90 天（`index.html:943` 注释里已有"30 天后清理"的约定，沿用同一口径），清理逻辑**不在本批做**，但要把字段和口径写进注释。

**明确不做**：`checks` / `doses` 这类"按天按槽"的记录**不加墓碑**。理由：它们是幂等集合，取消打卡/撤销服药的本质是"置空"而不是"删除一条",套墓碑会把 `mergeByDay` 变成两套语义。这条写进代码注释，防止下批有人照搬。

### B2 · 冲突判定改 `updatedAt`

**现状**：**真正要改的只有 tasks / weights / essays** —— habits（`:32`）、meds（`:44`）、countdowns（`:170`）**已经按 `updatedAt`**，不要重复实现，更不要改坏它们。tasks 的 `:64–78` 注释自述"其余字段仍维持云端为主，不整体 assign"，weights / essays 则是没有分支、`cur` 直接保留。

**做**：同 ID 冲突改为比 `updatedAt`：
- 本地更晚 → 本地胜出（整条或按字段，取决于现状结构，**沿用现有粒度**，不要顺手改成字段级）；
- 两边都无 `updatedAt`（老数据）→ **维持云端为主**（这条是回归保护，不许"优化"成其他规则）；
- 平手（相等）→ 云端为主（保证合并是确定性的，同输入同输出）。

**必须验证的回归**：改完后"两端都是老数据"的合并结果，必须与改动前**逐字节相同**。这条用一份固定 JSON 快照对比，不许凭感觉。

### B4 · ID 安全字符集 + 属性拼接转义

**现状**：`assets/ui/task.js` 有 **18 处** `data-id="' + t.id + '"` 裸拼；全仓没有 `sanitizeId`；`normalizeState` 只清洗业务字段，不校验 ID 字符集。恶意备份可把 `id` 写成 `x" onclick="...`。

**做（分两步，第一步必须先完成）**：
1. **转义加固（必做）**：转义函数**已经存在** —— `assets/tools.js:26` 的 `const esc = s => String(...).replace(/[&<>"']/g, ...)`，`task.js` 已用它 **57 次**。所以本批不是"引入转义"，而是**补齐没走 `esc()` 的拼接处**：`task.js` 里 **18 处** `data-id="' + ... + '"` 裸拼（两个口径都是 18，我核过）。**先做这一步，它与 ID 清洗解耦。**
2. **ID 清洗**：新增 `sanitizeId(id)`——只允许 `[A-Za-z0-9_-]{1,64}`，非法则**重生成**（时间戳 + 随机后缀）并**修正引用**。
   **判据门槛**：若盘点出的"按 ID 引用"位置超过 **10 处**，**停手，把清单报给我**，不要自己决定怎么迁移。引用面过大时，ID 清洗应拆成独立小批。

---

## 2. 验收判据（造错必报，缺一条即打回）

| # | 判据 | 怎么造错验它 |
|---|---|---|
| 1 | **删除不复活**：A 端删除 → B 端仍持旧副本（无墓碑）→ 合并两次 → 该记录始终不可见 | 把墓碑合并改成"取对端" → 必红 |
| 2 | **本地编辑胜出**：本地改 title/status 且 `updatedAt` 更晚，远端是旧版 → 合并后是本地值 | 把 B2 改回"云端为主" → 必红 |
| 3 | **老数据回归**：两端都无 `updatedAt`/`deletedAt` 的固定快照，合并结果与改动前**逐字节相同** | 把"两边都 0 → 云端为主"改成"本地胜出" → 必红 |
| 4 | **ID 注入**：`id` 含 `"` `<` `>` 空格 → 被重生成，渲染后 DOM 里不出现注入的属性/节点 | 去掉 `esc()` 或去掉 `sanitizeId` → 必红 |
| 5 | **删了不显示**：删除后刷新页面，列表/统计/看板都不再出现；刷新前后 DOM 计数可对比 | 注释掉任一渲染处的 `deletedAt` 过滤 → 必红 |

**测试必须先造错再看红**：先在 `test-merge.mjs` 里写"删除会复活"的用例，跑一次看到红，再改 `core.js`。只跑绿不算验过。

## 3. 会直接撞车的坑（都在项目里踩过）

1. **三处同步**：`normalizeState` / `mergeStates` / `repairBackup` 任一漏掉墓碑字段，都会导致"删了复活"或"导入备份后复活"。逐个确认白名单**保留** `deletedAt`/`updatedAt`，不要求新增顶层 state 字段（这些是数组元素内的字段）。
2. **`mergeByDay`（`:88`）不要动**——`checks`/`doses` 走的是按天映射，与 id 并集是两套逻辑。
3. **`move.js:2531` 的撤销**：运动记录撤销时会 `delete back.deletedAt`；其它实体统一墓碑后，撤销打卡/恢复任务也要有对称的"清墓碑"路径，否则用户点撤销无效。
4. **性能**：合并每次同步都跑，别引入 O(n²) 的 `filter(...includes)`；用 `Map`。
5. **`index.html` 的 `renderXxx` 分散在 `assets/ui/*.js`**：过滤放在**数据进入渲染函数之前**（或函数首行），不要在每个 `innerHTML` 前各写一遍。
6. **测试数据不删**：造测试记录用临时 ID，别动真实账号的数据。
7. 本机**没有 MySQL**，所有验证走前端 + `test-*.mjs`/`test-*.py` 的 mock；不要试图连库。

## 4. 交付节奏（停两次）

- **交付 1**：第 0 节的四项现状结论（哪些已按 updatedAt、白名单会丢什么、引用面清单、删除入口清单）+ 范围与风险表 → **停，等我批**。
- **交付 2**：落地 + 自检 + 五条判据的反测试输出 → **停**。
- **交付 3**：十项回报，且**必须含一次 `--full --jobs 1`**（约 3,300 秒 / 55 分钟）。这是数据通道批次，`--quick` 不足以作证。

## 5. 十项回报

1. 终态数字：`--full` 汇总行（绿/红/已知）+ `--quick` + `node _check_script`（used/defined/missing）+ `check_shell`；
2. 规模：`git diff --stat` 原文；
3. 五条判据的"造错→红→复原"输出；
4. 老数据逐字节回归对比的结果（贴 diff 命令与空输出）；
5. 三处同步各自的确认（白名单保留墓碑字段的证据）；
6. 文档改动（`CHANGE-MAP` 条目）；
7. 未解决项（尤其 ID 清洗若因引用面超 10 处被搁置）；
8. 与提示词不符处（行号/事实有误直接指出）；
9. 三笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给 D-b 的一句话建议。

---

*本提示词由阶段 4 统筹会话于 2026-12-13 22:02 生成。行号均为快照，开工前重核。*

---

## 6. 交付 1 批复（2026-12-13 22:25，优先于上文）

### 6.1 执行会话抓对的四处（以它的实测为准）

1. **合并面是 7 处，我写的 5 处漏了两处**：`core.js:211`（`money` 的 debts/log/snowflakes/incomes/cats/spends 六子集，走 `mergeById`）与 `core.js:274`（`notifyLog`）。
2. `mergeByDay` 覆盖的是 **checks / doses / skips 三个键**（`:113–116`），我写成两个。
3. **`index.html:2142` 是 `normalizeState(mergeStates(remote.data, state))`** —— 合并结果每次还要过一遍 `normalizeState` 才落库。这条决定 B1 成败：白名单不认墓碑，等于没做。
4. tasks / weights **全站没有写入 `updatedAt` 的地方**（tasks 只有 comments 的），只改合并判定会永远平手。

### 6.2 三个裁定

| 问题 | 裁定 |
|---|---|
| B4 第 2 步（ID 清洗） | **挂起**。52 行 / 6 类硬引用远超 10 处门槛，拆独立小批（登记 D-c，不插队）。本批只做 18 处转义补齐 |
| `normalizeEssayRecord` 的 `\|\| Date.now()` | **必须改**：改为 `Number(e.updatedAt) \|\| 0`，并在**新建随笔处**显式写 `updatedAt`。它是既有缺陷——每次规范化把老随笔刷成"当下"，B2 打开比较后两端时间会反复跳动；我核过 `assets/ui/essay.js` 不用 `updatedAt` 排序，改成 0 不破坏展示 |
| B2 是否含写入点 | **必须含**：tasks 新建/编辑/状态/归档、weights 新建/编辑都要写 `updatedAt`，否则判据 2 永远平手 |

### 6.3 四条硬要求

- **R1**：5 个白名单必须同批补 `deletedAt`/`updatedAt` —— `normalizeWeightRecord` / `normalizeEssayRecord` / `normalizeCravings` / `normalizePacks` / `normalizeNotices` / `normalizeCountdowns` 都在 **`index.html`**（:607 / :643 / :1222 / :1249 / :1382 / :1441），**不在 core.js**，别找错文件。
- **R5**：先建 9 个"剔除墓碑"的聚合入口，再改渲染；`state.x.length` 这类计数一律走入口。
- **R7**：`checks` / `doses` 的物理清理**保持现状**，但撤销必须能还原——实测"删习惯 → 撤销 → 打卡记录还在"。
- **R4 / R3**：墓碑写入一律 clone（`Object.assign({}, item, {...})`），不改 `remote` 里的元素；packs 的 `cf` 回填改 `Object.assign({}, p, {cf: lp.cf})`。

### 6.4 交付节奏

范围比原估大，允许把交付 2 拆成 **2a（数据层：白名单 + 7 处合并 + 写入点 + 转义）** 与 **2b（读取层：聚合入口 + 渲染替换）**，每步停一次。但 **B1 的数据层必须一次做完**，不许半成品。

