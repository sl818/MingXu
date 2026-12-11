# 阶段 3 · 批 6 提示词 · 统计 + 月度回顾（stats.js）

> 读者：阶段 3 批 6 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **22,868 行**、`core.js` **639 行**、
> `?v=324` **12 处**、`APP_VERSION` 为 **v324**。四项对上即产品文件未变。
> 产品文件最后改动于 `2133296`（批 5）。

---

## 一、任务与角色

把「统计 + 月度回顾」搬进 **`assets/ui/stats.js`**，**16 个候选函数（`monthOverview` 归属待交付 1 定）/ ≈1,300 行**。

**本批与批 5 的一个关键差异**：这两个子域是**耦合**的——`viewStats`(11,547) 内部直接调
`monthReviewBody`(11,832)，所以「统计」和「月度回顾」必须**同一批搬**，否则 `viewStats` 搬走后
要注入 `monthReviewBody`，形成同层横向依赖。

**要做**

1. 搬统计域 + 月度回顾域（§十 候选清单），进 `assets/ui/stats.js`。
2. `monthSummaryData`（批 5 已判「留批 6」）本批纳入。
3. 版本 **v325**：`?v=325` **13 处** + `APP_VERSION` + SW `VER='325'` + `CACHE` 派生 = **16 点**。
4. SW `ASSETS` 增一行。

**不做**

- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署、不修 known-red。

**估时**：实现 3–4h ｜ 验收 1.5h。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批5.md` §四——两类注入、双向 `let`、字符串跳过、数据层留 L0 的判据。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **19 条坑**（第 19 条：impact.py 脚本数按 CSS 类名反查会放大）。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 22868 / 639
grep -c "?v=324" index.html        # 12
grep -n "APP_VERSION = 'v324'" index.html   # 358 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1564–1567
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/stats.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表

**表一 · 搬**：函数名 / 行号 / 自由变量 / 是否用 `LB.state` / 是否用 `let` 视图状态。

**表二 · 不搬**：函数名 / 行号 / 理由。本批要重点判：
`monthOverview`(8,070) 已被证实**被 `calendar.js` 消费**（批 3 的 init 注入表 8,246 `monthOverview: monthOverview`），
不是死代码。搬进 `stats.js` 会让 `calendar.js` 依赖 `LB.ui.stats`，形成横向依赖；留 L0 则两者各自注入。
**请给出归属建议与理由，我批的时候定。** 其余 `month*` 的归属按调用图（`monthOverview` → X、`viewStats`/`openMonthSummary` → Y）逐一定。

**表三 · `state` 读写矩阵**：`viewStats`/`algoModal` 读 `state.moods`/`state.mods` 等，确认无整体替换。

等待期并行做：交付 4（`<script>` + SW + v325 十六点）。

### 交付 2 · `assets/ui/stats.js`

- IIFE + `w.LB.ui.stats = { ... }`。
- 沿用两类注入；`state.` → `LB.state.` 跳过字符串与注释。
- `algoModal`(11,534 行? 见 §十) 是本批最大函数，落地后 `node --check`。

### 交付 3 · 包装 + init

每函数一行 `function` 包装；`init(host)` 位置由依赖决定。

### 交付 4 · 接入 + v325

`<script>` 顺序：`17 → 34 → tools → domain → core → essay → breathe → water → calendar → money → health → stats → 主 IIFE`（**12 个**）。

版本 **16 点**：`grep -c "?v=325"` 期望 **13**（2 css + 10 script + SW 注册）+ `APP_VERSION` + SW `VER='325'` + `CACHE` 派生。

SW `ASSETS` 增 `'./assets/ui/stats.js?v=' + VER`。

### 交付 5 · `check-doc-anchors.py` 语料 += 1（已授权）

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module stats
$PY tools/run_e2e.py --module nav

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b6.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：总数 120 / 红 0 / 退出码 0。** 若「红 1–2、单跑全绿」，按第 13 条三条判据走。

**四条防线**：`stats.js` EXISTS + 裸写 0 + `index.html` view 17 / state 11。

**`state` 写入专项**：统计页切日期范围 → 图表立即变；`algoModal` 打开 → 数据即时。贴「操作前/后」。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `stats`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，函数体逐字节一致。
3. 禁止 `LB.state = {...}` 整体替换。
4. **数据层函数（`calcBmi`/`bmiCategory`/`weightRecords`/`weightForDate`/`weightInRange` 等，批 5 已判留 L0）不许搬**。
5. 不动 `render()` / `ACTIONS` 本体；不修 known-red。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

`git add` 只加：`assets/ui/stats.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`。禁止 `-A` / `.`。

**两笔**：产品 A → 推送 → `gen_contracts.py` + `gen_php_index.py` + `gen_ai_context.py` → 索引文档 B。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 表一 / 表二 / 表三 + `monthOverview` 的调用方判断。
3. 搬运量 + 「N / N / 差异 0」+ 比对方式。
4. `<script>` 实际行号与顺序（12 个）。
5. 版本 16 点实测。
6. `state` 写入验证（操作前/后）。
7. 四条防线输出。
8. `--module stats` / `nav` / `--full` 汇总（含两轮若有红按第 13 条说明）。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 判定 + `impact.py --single` + data-act 计数变化。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`。
2. 交付 1 若发现统计域与月度回顾有**更多耦合**（如 `monthOverview` 被今日页调）→ 先报，不硬塞。
3. 单批超 2 倍估时（8h）→ 停。
4. 新红归因：红在 `stats` / `nav` → 先怀疑 `stats.js` 搬错或 `algoModal` 的 `state` 读，再怀疑测试，最后环境。
5. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-11 15:30 @ `02e9995`）

**候选 16 个函数，跨 4 个区块**（统计 + 月度回顾，两子域耦合）：

| 区块 | 行号 | 函数 | 备注 |
|---|---|---|---|
| 工具 | 4,097 | `statsRangeDays` | 小工具 |
| 月度回顾 | 7,888 / 7,996 / 8,046 / 8,070 / 8,118 / 8,264 / 8,339 / 8,384 | `monthMedPanel` `monthHabitsInfo` `monthHabitRowsHtml` `monthOverview` `monthWeightSide` `monthReviewData` `monthReviewBody` `monthSummaryData` | `monthSummaryData` 批 5 判留批 6，本批纳入 |
| 统计面板 | 9,773 / 9,842 / 9,868 / 9,963 | `statsWaterPanel` `statsBreathePanel` `statsMovePanel` `moduleStatPanel`（分发器） | `moduleStatPanel` 按 key 分发到三个 panel |
| 统计主体 | 10,977–11,077 / 11,547–11,878 / 11,879–11,888 | `algoModal`（**101 行**，不是 570）`viewStats`（332 行）`statsSegHtml`（10 行） | **中间 11,078–11,546 是 money 数据层 + 包装，不搬**；`viewStats` 11,832 调 `monthReviewBody`；`algoModal` 由 ACTIONS 20,644 分发 |

**耦合证据**：`viewStats`(11,547) 内部 11,832 调 `monthReviewBody()`；`algoModal` 由 `ACTIONS['algo-open']`(20,644) 分发。

**⚠ 本批最关键的归属难题：`monthOverview`(8,070) 被日历域消费，不是死代码。**

`monthOverview` 的唯一「消费者」是 **`calendar.js`**——它在批 3 的 init 注入表（现 8,246）里
`monthOverview: monthOverview`，供日历月视图调用。所以：

- 搬进 `stats.js` → `calendar.js` 的注入要改成 `LB.ui.stats.monthOverview`，形成 **calendar → stats 横向依赖**；
- 留 L0 → `calendar.js` 和 `stats.js` 各自注入它，无横向依赖。

**交付 1 必须先把「月度回顾」的完整调用图拉出来**（`monthOverview` → 哪些 `month*`，
`viewStats`/`openMonthSummary` → 哪些 `month*`），再决定每个 `month*` 的归属，**不要按 §十 的清单照搬**。
§十 的月度回顾 8 个是候选，不是最终名单。

**数据层留 L0**：`calcBmi`/`bmiCategory`/`weightRecords`/`weightForDate`/`weightInRange`（批 5 已判，现在是函数体仍在 index.html，本批不碰）。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 22,868 行 / 639 行 |
| `?v=324` / `APP_VERSION` | 12 处 / 358 行 |
| `state` 访问器 | 1,564–1,567 |
| 裸写 | `view =` 17 · `state =` 11 |
| 用例 | 13 / 16 |
| 全量基线 | 120 / 118 / 0 / 2 / 0（批 5 补跑） |
| `assets/ui/` 已建 | essay breathe water calendar money health（6 个） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
