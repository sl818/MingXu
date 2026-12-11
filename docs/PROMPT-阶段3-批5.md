# 阶段 3 · 批 5 提示词 · 健康域（用药 / 体重 / 健康小结）

> 读者：阶段 3 批 5 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **24,179 行**、`core.js` **639 行**、
> `?v=323` **11 处**、`APP_VERSION` 为 **v323**。四项对上即产品文件未变。
> 产品文件最后改动于 `b2c39ce`（批 4）。

---

## 一、任务与角色

把「健康域」搬进 **`assets/ui/health.js`**——含用药、体重、健康小结三块。

**这一批与批 4 的本质区别**：批 4 是**连续区块**（11,820–12,973 一整段），批 5 是**跨 7 个区块**取函数，
且候选里混着**数据层函数**（被 `met()` / `countOf()` 等 L3 派生函数调用）——这些**不能进 L4**，
否则又是「数据层 → UI 层」的反向依赖（批 3 的 `cdCatOf` 教训）。

**要做**

1. 按业务域跨 7 个区块取**视图层 + 绑定 + 表单**函数，搬进 `assets/ui/health.js`。
2. **数据层函数留 L0**，通过注入供 L4 使用。
3. 版本 **v324**：`?v=324` **12 处** + `APP_VERSION` + SW `VER='324'`（纯数字）+ `CACHE` 派生 = **15 个同步点**。
4. SW `ASSETS` 增一行。

**不做**

- 不搬数据层（见 §十 候选清单的「数据层」标记者）
- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署、不修 known-red

**估时**：实现 3–4h ｜ 验收 1.5h。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3（含 §3.4）、§9.2。
2. `docs/PROMPT-阶段3-批4.md` §四——两类注入法、字符串跳过、`VIEWS` 必须 `function` 声明、双向 `let` 要 getter+setter。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **18 条坑**，重点第 12（`LB.state` 必补）、
   第 14（「刷新后保持」不是判据）、第 16（注入清单机器提取）。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 24179 / 639
grep -c "?v=323" index.html        # 11
grep -n "APP_VERSION = 'v323'" index.html   # 357 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1562–1565
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/health.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表

**表一 · 搬（视图层）**：函数名 / 行号 / 自由变量 / 是否用 `LB.state` / 是否用 `let` 视图状态。

**表二 · 不搬（数据层 + 通用件）**：函数名 / 行号 / 理由。**判据（本批核心）**：
被 `met()`(4,094) / `countOf()`(3,240) / `assessmentHabits`(4,135) 等 L3 派生函数**直接调用**的 med 函数，
不能进 L4（反向依赖）。§十 已标注「数据层」的候选，逐个确认它们是否真的被 L3 调用。

**表三 · `state` 读写矩阵**：哪些函数写 `state.meds` / `state.mods` 等，写的是字段还是整体。
口径照批 4：`LB.state.<field> = m`（copy-on-write）允许；`LB.state = {...}` 禁止。

**两个必须表态的通用件**：

- `vitalCard`（7,123）——签名带 `h, d`，可能被多个健康域（用药/体重）共用，也可能被 habit 卡用。
  请 grep 它的调用点，判断是「搬进 health.js」还是「留 L5 注入」。
- `monthSummaryData`（8,785）——健康小结，确认它只服务健康域，还是被统计页也用。

等待期并行做：交付 4（`<script>` + SW + v324 十五点）。

### 交付 2 · `assets/ui/health.js`

- IIFE + `w.LB.ui.health = { ... }`。
- 沿用两类注入；`let` 视图状态用 getter（或 getter+setter，若 L4 内也写）。
- `state.` → `LB.state.` 是唯一正文修改，**跳过字符串与注释**。
- 落地后 `node --check`。

### 交付 3 · 包装 + init

每函数一行 `function` 包装（参数个数一致）；`init(host)` 位置由依赖决定（`bind` 之后、首次 `render` 之前）。

### 交付 4 · 接入 + v324

`<script>` 顺序：`17 → 34 → tools → domain → core → essay → breathe → water → calendar → money → health → 主 IIFE`（**11 个**）。

版本 **15 个同步点**，三层：

- `grep -c "?v=324" index.html` 期望 **12**：2 css + 9 script + SW 注册
- `APP_VERSION = 'v324'`
- SW：`VER = '324'`（纯数字）+ `CACHE = 'lifeboard-shell-v' + VER`（派生，**在 VER 之后**）

SW `ASSETS` 增 `'./assets/ui/health.js?v=' + VER`。

### 交付 5 · `check-doc-anchors.py` 语料 += 1（已授权）

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module med
$PY tools/run_e2e.py --module weight
$PY tools/run_e2e.py --module nav

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b5.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：总数 120 / 红 0 / 退出码 0。** 若「红 1–2、单跑全绿」，按第 13 条三条判据走。

**四条防线**（贴输出）：`test -f assets/ui/health.js && echo EXISTS`；`health.js` 裸写 0；`index.html` view 17 / state 11。

**`state` 写入专项验证**：用药改一次剂量/时间 → 立即生效；体重记一次 → 图表立即变化。贴「操作前/后」。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `health`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，函数体逐字节一致。
3. 禁止 `LB.state = {...}` 整体替换；禁止把 copy-on-write 改成原地 `push`。
4. **数据层函数一个都不许搬进 L4**（反向依赖）。
5. 不动 `render()` / `ACTIONS` / `bindView`；不修 known-red。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

`git add` 只加：`assets/ui/health.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`。禁止 `-A` / `.`。

**两笔**：产品 commit A → 推送 → `gen_contracts.py` + `gen_php_index.py` + **`gen_ai_context.py`**（行数减 >500，必须重跑）→ 索引文档 commit B。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 表一 / 表二 / 表三 + `vitalCard`、`monthSummaryData` 的归属判断。
3. 搬运量 + 「N / N / 差异 0」+ 比对方式。
4. `<script>` 实际行号与顺序（11 个）。
5. 版本 15 点实测（`?v=324` 12 + `APP_VERSION` + SW 两行）。
6. `state` 写入验证（操作前/后）。
7. 四条防线输出。
8. `--module med` / `weight` / `nav` / `--full` 汇总。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 判定 + `impact.py --single` + `gen_ai_context.py` 重跑前后的 data-act 计数。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`。
2. 交付 1 若发现「该不搬的数据层函数」漏判（搬了会形成反向依赖）→ 先报，不硬塞。
3. 单批超 2 倍估时（8h）→ 停。
4. 新红归因：红在 `med` / `weight` / `nav` → 先怀疑 `health.js` 搬错或数据层误搬，再怀疑测试，最后环境。
5. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-11 13:10 @ `ef86e49`）

**候选约 61 个（58 个健康域 + 3 个夹在中间的 habit 域），跨 7 个区块**（这是「业务域切」，不是「区块切」）：

| 区块 | 行号 | 内容 | 处置 |
|---|---|---|---|
| 数据层 | 3,770–4,058 | **32 个**，分三类：①纯数据/辅助约 28 个（`medById` `isPrn` `cnCount` `mealLabelOf` `offsetText` `mealTimingText` `medDayText` `defaultSlots` `timeSlotsHtml` `medDoseSlots` `medActiveOn` `medScheduledFor` `medScheduledCount` `doseAt` `medTakenFor` `medTakenCount` `medAllTaken` `medNextDose` `hasMedDoses` `prnKeys` `medStockBaseAtMs` `medStockBase` `medStockUsed` `medStockRemain` `medStockDays` `medStockLabel` `medStockBaseLabel` `medCourseLabelOn` `medCourseLabel`）②视图弹窗 2 个（`openStockCheck`(3,971) `saveStockCheck`(4,009)）③动作 1 个（`takeDose`(4,058)，写 `state.doses`） | **逐个判**：被 `met` 等 L3 调用的留 L0；弹窗/动作是否属本批由交付 1 定 |
| 卡片 | 7,123 / 7,237 / 7,391 | `vitalCard` / `medCard` / `medSheetHtml` | `vitalCard` 待判通用；另两个搬 |
| 依从率 | 8,646–8,689 | `medAdherenceDay` `medAdherenceRange` `medAdherenceMoM` `medTrendBody` | 搬 |
| 健康小结 | 8,785 | `monthSummaryData` | **不搬**（跨域汇总：习惯+模块+用药+体重+打卡率，15 键含 6 个 L3；调用者 `openMonthSummary`(8,904) 属月度回顾域，留批 6） |
| 体重 | 12,290–12,513 | **12 个**：`calcBmi`(12,290) `bmiCategory` `weightRecords` `weightForDate` `weightInRange` `weightRangeSwitchHtml` `weightLineChart` `weightBandText` `weightSummaryHtml` `weightFatPanel` `weightFatSpark` `weightStatsPanel` | 搬 |
| **habit 夹心** | 12,555 / 12,564 / 12,624 | `habitSortHtml` `habitManageRows` `archivedHabitRows` | **不搬**（habit 域，留批 9） |
| med 排序 + 入口 | 12,644–13,208 | **4 个排序**：`medPhaseOf`(12,644) `medMealRank`(12,654) `medSortFn`(12,658) `medShortName`(12,668)；入口 `viewMeds`(12,756) `viewWeight`(13,208) | 排序若被数据层用则留；入口搬 |
| 绑定保存 | 19,128 / 19,284 / 19,308 / 21,211 | `bindMedForm` `bindWeightForm` `saveWeightForm` `saveMedForm` | 搬 |

**B 组（§十 首版漏列的 6 个，交付 1 实测补入，纳入本批）**：

| 函数 | 行号 | 说明 |
|---|---|---|
| `medRowHtml` | 12,676 | 用药行渲染，`viewMeds` 三处 `.map(medRowHtml)` 引用（12,782/12,785/12,797），**必须与 viewMeds 同搬** |
| `medFormModal` | 19,006 | 用药新增/编辑表单弹窗 |
| `profileModal` | 19,194 | 身体档案弹窗 |
| `saveBodyProfileForm` | 19,214 | 档案保存（写 `bodyProfile`） |
| `weightModal` | 19,249 | 体重记录弹窗 |
| `refreshMedSheet` | 21,854 | 用药弹层刷新（调 `medSheetHtml`） |

> **边界警告**：体重区块（12,290–12,513）与 med 排序（12,644 起）之间**夹着 3 个 habit 函数**
> （12,555–12,624），不要把它们当成健康域一起搬。
> 数据层 32 个不是铁板一块，`openStockCheck`/`saveStockCheck` 是弹窗、`takeDose` 是动作，
> 交付 1 要逐个判「被 L3 调用 / 是视图 / 是动作」，不能一刀切。

> 实搬 **33 个 / 1,477 行**（A 组 27 + B 组 6）；数据层 32 个经交付 1 逐条核，**真正被 L3 直接调用的是 5 个**
> （`medScheduledCount` `medTakenCount` `hasMedDoses` `medScheduledFor` `doseAt`），另有 6 个经传递链触达，
> 其余 18 个不触 L3 但仍按「数据层留 L0」处理。边界判断的关键是「谁调它」：被 `met()`/`countOf()` 调 → 留 L0 注入；只被视图/绑定调 → 搬。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 24,179 行 / 639 行 |
| `?v=323` / `APP_VERSION` | 11 处 / 357 行 |
| `state` 访问器 | 1,562–1,565 |
| 裸写 | `view =` 17 · `state =` 11 |
| 用例 | 13 / 16 |
| 全量基线 | 120 / 118 / 0 / 2 / 0（批 4） |
| `assets/ui/` 已建 | essay breathe water calendar money（5 个） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
