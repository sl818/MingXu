# 阶段 3 · 批 4 提示词 · 金钱域（计划 / 预算 / 清债）

> 读者：阶段 3 批 4 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **25,206 行**、`core.js` **639 行**、
> `?v=322` **10 处**、`APP_VERSION` 为 **v322**。四项对上即产品文件未变。
> 产品文件最后改动于 `d5de633`（批 3）。

---

## 一、任务与角色

把金钱域搬进 **`assets/ui/money.js`**，**约 28 个函数 / ≈1,150 行**。

这是**迄今最大的一批**（批 3 是 691 行），但它是**连续区块**（11,820–12,973），
不需要像批 2 那样跨 8 处取函数——批量大、结构简单，这是本批与批 2 的主要区别。

**要做**

1. 搬主区块 `11,820–12,973`（`moneySubtitle` → `saveMoneyDebt` 结束）。
2. `index.html` 留同名 `function` 包装（**必须是 function 声明，`VIEWS` 顶层立即求值**）。
3. 版本 **v323**：`?v=323` **11 处** + `APP_VERSION` + SW `CACHE` / `VER` = **14 点**。
4. SW `ASSETS` 增一行。
5. **修 SW 的版本串双 v 缺陷**（方案 A，见 §四 交付 6）——这是既存缺陷，不是本批引入，
   但本批本来就要改 SW 的 `ASSETS` 与 `CACHE`，一次改动 + 一次 `--full` 同时覆盖。
6. **给这个缺陷加一条守护**（见 §四 交付 7，已获授权）。

**不做**

- 不搬 `subTabsHtml`（11,801，见 §四 交付 1 的决策点）
- 不搬区块内任何 `return LB.domain.xxx(...)` 的一行包装（先 `grep -n` 数清，逐个跳过）
- 不改 UI、不动 `render()` / `ACTIONS` / `bindView` 本体、不部署、不修 known-red

**估时**：实现 2.5–3.5h ｜ 验收 1.5h（含 SW 改造与守护）。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3（含 §3.4）、§9.2 四条防线。
2. `docs/PROMPT-阶段3-批3.md` **§四 交付 1 / 交付 2** —— 两类注入法、init 位置由依赖决定、`VIEWS` 必须 `function` 声明。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **14 条坑**，特别注意：
   - 第 12 条：`LB.state` 必补（1,562–1,565 先确认在）
   - 第 14 条：**「刷新后保持」不是本产品的行为**，别拿它当判据

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 25206 / 639
grep -c "?v=322" index.html        # 10
grep -n "APP_VERSION = 'v322'" index.html   # 356 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1562–1565
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0（跑闸门前先挪走）
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/money.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表

**表一 · 搬**：函数名 / 行号区间 / 自由变量（非 L0）/ 是否用 `LB.state` / 是否用 `let` 视图状态。
本批 `let` 视图状态候选：`moneyTab` / `moneyRange` 一类，请自己 grep 确认（`grep -nE "^  let money"`）。

**表二 · 不搬**：函数名 / 行号 / 理由。

**表三 · `state` 读写矩阵**（本批审批核心）：哪些函数写 `state.money*`、写的是字段还是整体。
照批 2 的规矩：**只许字段级写**，`LB.state.money = {...}` 这类整体替换一律不许。

**一个必须表态的决策点：`subTabsHtml`(11,801)**

它形如 `subTabsHtml(pageKey, tabs, cur)`，带 `pageKey` 参数，设计上是通用子页面 tabs；
但全仓只有 **1 处调用**（12,856，`viewMoney` 内）。两条路：

- **搬进 `money.js`**：当前零风险，但将来别的域要用就得从 money.js 拿，方向别扭；
- **留 L5 注入**：多一个注入键，但保持「通用工具不下沉到业务域」。

**请在清单里给出你的建议与理由**，我批的时候一并定。

等待期并行做：交付 4（`<script>` + SW + v323 十四点）。

### 交付 2 · `assets/ui/money.js`

- 形态同前三批：IIFE + `w.LB.ui.money = { ... }`。
- 沿用两类注入：函数/常量 → `let` + `init(host)` 赋值（函数体零改）；`let` 视图状态 → getter 对象。
- **区块内一行 domain 包装全部跳过**：搬前先 `grep -n "return LB.domain\." index.html | awk -F: '$1>=11820 && $1<=12973'`
  把清单打出来，逐个跳过，并在回报里贴这条命令的输出。
- `state.` → `LB.state.` 是唯一允许的正文修改。
- **未 `init` 就调用 → 抛明确错误**。
- 落地后立刻 `node --check assets/ui/money.js`（本批有 5 个 modal 函数，字符串拼接密集）。

### 交付 3 · `index.html` 包装 + init

- 每函数一行 `function xxx(a,b) { return LB.ui.money.xxx(a,b); }`，**参数个数与原函数一致**。
- `init(host)` 位置：**由依赖决定**（批 3 的教训——`const` 若声明在区块内，1622 区取值会 TDZ）。
  满足「`bind` 之后、首次 `render()` 之前」即可。

### 交付 4 · 接入 + v323

`<script>` 顺序：`17 → 34 → tools → domain → core → essay → breathe → water → calendar → money → 主 IIFE`（**10 个**）。

版本 **14 点**，两层数清：

- `grep -c "?v=323"` 期望 **11**：2 css + 8 script + SW 注册
- 另 3 处非 `?v=`：`APP_VERSION`、SW `CACHE`、SW `VER`

SW `ASSETS` 增 `'./assets/ui/money.js?v=' + VER`，`CACHE` 改 `lifeboard-shell-v323`。

### 交付 5 · `check-doc-anchors.py` 语料 += 1（已授权）

### 交付 6 · SW 版本串改造（既存缺陷，本批顺手修）

**缺陷**：`service-worker.js:5` 是 `const VER = 'v322'`（带 v），而 `ASSETS` 写成
`'./assets/app.css?v=' + VER` → 拼出 **`?v=v322`**；`index.html` 里却是 **`?v=322`**。
两串不一致，只因 `service-worker.js:90` 用了 `caches.match(request, { ignoreSearch: true })`
才没暴露。缺陷于 `2ba9e8f`（v128）引入，存活约 190 个版本。

**改法（方案 A，语义最干净）**：

```js
const VER = '323';                            /* 纯数字串，与 index.html 的 ?v= 逐字符对齐 */
const CACHE = 'lifeboard-shell-v' + VER;      /* 派生，不手写 */
```

- `CACHE` 必须改成派生，**不许**同时保留 `'lifeboard-shell-v323'` 字面量（两处定义 = 又一个新的双源）。
- `ASSETS` 的 10 行 `'?v=' + VER` 保持不动，改完自动得到 `?v=323`。
- **第 4 行那句注释要改**：原文「HTML 里也是同一个版本串」是错的（正是它掩盖了不一致），
  改成「HTML 的 `?v=` 与本文的 `VER` 必须是同一个数字串」。
- **不要顺手去掉 `ignoreSearch`**。那是缓存匹配语义变更，要单独一批评估。
- 改完验证 `CACHE` 仍等于 `lifeboard-shell-v323`（与旧命名同构，老用户不会多下一次全量）。

### 交付 7 · 给双 v 加守护（**本条已获授权，第 5 条例外**）

在 `e2e/verify-notify-center.py` 里加一条断言（它已经是「版本一致性」的归属地）：

> 读 `service-worker.js` 的 `const VER` 值，断言 `'v' + VER === APP_VERSION`。

实现注意：

- 用正则取 `const VER = '([^']+)'` 与 `const APP_VERSION = '([^']+)'`，**不要**把值写死在测试里。
- 断言失败时的报错信息要带两个实际值，例：`SW VER='v322' ≠ APP_VERSION='v323'`。
- **必须做负向对照**：把 SW 的 `VER` 临时改成 `'999'`，确认该脚本变红，贴输出，再恢复。

理由留档：这个缺陷活了 190 个版本，根因是 `grep -rl "service-worker" e2e/*.py` 零命中——
没有任何脚本核对这两个串。方案 A 从结构上消除了双 v，但「VER 与 APP_VERSION 同步」仍需人工，
这条断言就是那个人的替代品。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module money
$PY tools/run_e2e.py --module nav
$PY -u e2e/verify-budget-actions.py    # 无模块归属，手跑
$PY -u e2e/verify-money-intro.py       # 无模块归属，手跑

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b4.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：总数 120 / 红 0 / 退出码 0。** 若出现「红 1–2、单跑全绿」，按交接第 13 条三条判据走。

**四条防线**（贴输出）

```bash
test -f assets/ui/money.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/ui/money.js   # 0
grep -cE "^[[:space:]]+view[[:space:]]*=[^=]"  index.html                  # 17
grep -cE "^[[:space:]]+state[[:space:]]*=[^=]" index.html                  # 11
```

**`state` 写入专项验证（本批风险点）**

金钱域写 `state.money*` 的地方比水/呼吸多。至少验三次「改 → 即时生效」：

1. 记账一笔支出 → 列表立即出现、本月合计变化
2. 改预算上限 → 进度条/剩余立即变化
3. 还一笔债（`saveMoneyDebt`）→ 债务列表与汇总同时更新

每项贴「操作前值 / 操作后值」。**不要求刷新后保持**（第 14 条坑：金钱数据是落库的，但视图状态不是）。

**SW 版本串一致性机检（本批新增，缺一不可）**

```bash
grep -c "?v=v" service-worker.js              # 必须 0（双 v 已消除）
grep -c "'?v=' + VER" service-worker.js       # 期望 10（2 css + 8 js）
grep -E "^const VER" service-worker.js        # 应为 '323'
grep -E "^const CACHE" service-worker.js      # 应为 'lifeboard-shell-v' + VER（派生）
grep -oE "\?v=[0-9]+" index.html | sort -u    # 只应出现 ?v=323
```

最后一条是**正向对照**：SW 拼出的版本与 `index.html` 的 `?v=` 必须逐字符相同。
改前 `?v=v322` vs `?v=322`，改后两边都是 `?v=323`。

**首屏双冒烟**：`file://` + http 各一次，0 error；贴 `Object.keys(LB.ui)` 与 `money` 导出项数。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，**函数体逐字节一致**。
3. **禁止整体替换 `state` 或 `state.money`**。
4. 不动 `render()` / `ACTIONS` / `bindView` 本体；不修 known-red。
5. **验收通过、统筹书面放行后**才提交推送。
6. 不部署、不出包。
7. **不改 `caches.match` 的 `ignoreSearch`**。双 v 修完不等于可以收紧缓存匹配——那是行为变更，
   要单独一批评估（改错会让离线直接白屏）。本批只动字符串来源。

---

## 七、提交与推送

`git add` 只加：`assets/ui/money.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`。禁止 `-A` / `.`。

**两笔，顺序不能反**：产品 commit A → 推送 → **再**跑 `gen_contracts.py` + `gen_php_index.py` → 索引文档 commit B。
（批 3 的 `d5de633` / `78efef4` 就是这个形态，照抄。）

---

## 八、回报格式（10 项）

1. 自检八条原始输出。
2. 表一 / 表二 / `state` 读写矩阵 + `subTabsHtml` 的建议与理由。
3. `grep "return LB.domain\."` 在 11,820–12,973 区间的输出（证明跳过清单完整）。
4. 搬运量 + 「N 个函数 / N 个真一致 / 差异 0」+ 比对方式。
5. `<script>` 实际行号与顺序（10 个）。
6. 版本 14 点实测。
7. 三次 `state` 写入验证（操作前 / 操作后）。
8. 四条防线输出。
9. `--module money` / `nav` / 两个手跑 / `--full` 汇总。
10. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors` + 两笔 commit 的 stat 与 SHA 判定。
11. **SW 改造实测**：五条机检输出（含 `?v=v` 计数为 0）+ `CACHE` 派生后的实际值 + 守护断言的**负向对照输出**。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`（第 10 条坑）。
2. **本批体量 1,150 行是单批上限内最接近的**。若交付 1 清单显示实际 >1,500 行，
   先停报，我评估是否拆 4a/4b——**不许自行拆**。
3. 发现函数跨域依赖（调 `taskPool` / `habitNo` / `medScheduledFor` 等）→ 先报，不硬塞。
4. 单批超 2 倍估时 → 停。
5. 新红归因：红在 `money` / `nav` → 先怀疑 `money.js` 搬错或 `state` 写通道，再怀疑测试，最后怀疑环境。
6. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-10 22:15 @ `78efef4`）

**主区块 11,820–12,973（连续，约 1,155 行 / 30 个函数）**

`moneySubtitle`(11,820) · `moneyFmt`(11,833, **domain 包装，跳过**) · `moneyCurveSvg`(11,835) ·
`moneyOverviewView`(11,850) · `moneyDebtsView`(11,902) · `moneyDebtsSummaryHtml`(11,949) ·
`moneyPlanView`(11,981) · `moneyCustomOrderHtml`(12,032) · `moneyCompareHtml`(12,048) ·
`moneyTableHtml`(12,089) · `moneySpendMonth`(12,125) · `moneyCats`(12,128) · `moneySum`(12,132) ·
`moneyBudgetSplit`(12,137) · `moneyDailySpentThisMonth`(12,150) · `moneyDailyLeft`(12,159) ·
`moneyBudgetView`(12,174) · `moneyIncomeModal`(12,292) · `saveMoneyIncome`(12,308) ·
`moneyCatModal`(12,325) · `saveMoneyCat`(12,349) · `moneySpendModal`(12,369) · `saveMoneySpend`(12,394) ·
`moneyLogView`(12,417) · `moneySnowModal`(12,448) · `saveMoneySnow`(12,466) ·
`moneyLogModal`(12,483) · `saveMoneyLog`(12,508) · `moneyRateWords`(12,544, **domain 包装，跳过**) ·
`moneyAprOf`(12,549) · `moneyRiskRows`(12,562) · `moneyToolsView`(12,610) ·
`moneyIntroModal`(12,717) · `viewMoney`(12,835) · `moneyDebtModal`(12,860) · `saveMoneyDebt`(12,918–12,973)

**边界外（不搬）**

| 符号 | 行 | 理由 |
|---|---|---|
| `subTabsHtml` | 11,801 | 通用子页面 tabs，仅 1 处调用；**待你表态**（见 §四） |
| `viewStats` | 12,975 | 统计域，批 6 |

> **没有 `plan*` 前缀的函数**——PLAN 里说的「计划」实际就是 `moneyPlanView`(11,981)，已在区块内。
> 交付 1 不必再找「计划」这个独立对象。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 25,206 行 / 639 行 |
| `?v=322` / `APP_VERSION` | 10 处 / 356 行 |
| `state` 访问器 | 1,562–1,565（先确认在） |
| 裸写（行首） | `view =` 17 · `state =` 11 |
| 用例 | `test-core` 13 / `test-merge` 16 |
| 全量基线 | 120 条；批 3 实测 **118 绿 / 0 红 / 已知 2 / 2513.7s** |

**数字会漂移，写进回报前自己 `grep -n` 复测。**

### 附加 · SW 双 v 缺陷（2026-12-10 22:48 实测 @ `789c23e`）

| 观测 | 值 |
|---|---|
| `service-worker.js:5` | `const VER = 'v322'`（**带 v**） |
| `service-worker.js:11–19` | `'./assets/app.css?v=' + VER` → 拼出 **`?v=v322`** |
| `index.html` 全部 `?v=` | **`?v=322`**（10 处，不带 v）→ 两串不一致 |
| 为何未暴露 | `service-worker.js:90` `caches.match(request, { ignoreSearch: true })` |
| 引入提交 | `2ba9e8f`（v128），约 190 个版本前 |
| 测试守护 | **无**（`grep -rl "service-worker" e2e/*.py` 零命中） |
| 第 4 行注释 | 「HTML 里也是同一个版本串」——**这句是错的**，正是不一致被掩盖的认知根源 |

影响分级：**当前无功能故障**（`ignoreSearch` 让页面请求仍能命中预缓存）。
隐患一（高）：一旦 `ignoreSearch` 被去掉或收窄，10 个预缓存项全部失效，离线取不到 CSS/JS。
隐患二（中）：缓存键与页面引用永远不同，无法做到「改版本号 = 换新键」的精确汰换。 
