# 阶段 3 · 批 7 提示词 · 戒烟域（quit.js）

> 读者：阶段 3 批 7 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **21,914 行**、`core.js` **639 行**、
> `?v=325` **13 处**、`APP_VERSION` 为 **v325**。四项对上即产品文件未变。
> 产品文件最后改动于 `b4ab5b8`（批 6）。

---

## 一、任务与角色

把「戒烟域」搬进 **`assets/ui/quit.js`**，**80 个候选（4 个迁移不搬、3 个 domain 包装不计）/ 可搬 76 个 / ≈2,200 行**。

**这是迄今函数最多的单域**（批 5 是 61、批 6 是 16）。风险不在跨区块（虽然确实散在 5 处），
而在**三个归属难题**（§十 已标），以及**函数数多、容易漏搬**（§十 的清单是区间全量，不是关键词筛）。

**要做**

1. 按业务域搬戒烟域视图 + 面板 + 弹窗，进 `assets/ui/quit.js`。
2. 版本 **v326**：`?v=326` **14 处** + `APP_VERSION` + SW `VER='326'` + `CACHE` 派生 = **17 点**。
3. SW `ASSETS` 增一行。
4. `check-doc-anchors.py` 语料 += 1（已授权）。

**不做**

- 不搬 4 个迁移函数（`migrateQuitHabit` 530 / `normalizePacks` 1,244 / `migrateQuitCravings` 1,309 / `migrateQuitPack` 1,347）——属 L3，与 `migrateState` 同批
- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署、不修 known-red

**估时**：实现 3.5–4.5h ｜ 验收 1.5h。

> ⚠ 交付 4 **只准备装配命令，不落地 `<script>`**（批 6 的教训：落地后 `quit.js` 不存在会 404）。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批6.md` §四——三表口径、共用件留 L0、`SETTER_KEYS` 判断方法。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **19 条坑**。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 21914 / 639
grep -c "?v=325" index.html        # 13
grep -n "APP_VERSION = 'v325'" index.html   # 359 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1565–1568
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/quit.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表 + 三个归属判断

**表一 · 搬**：函数名 / 行号 / 自由变量 / 是否用 `LB.state` / 是否用 `let` 视图状态。

**表二 · 不搬**：函数名 / 行号 / 理由。判据同批 5/6：
被 `met()`(4,094) / `streakOn` / `habitDayAcc` / `hasRecords` 等 L3 派生函数**直接调用**的戒烟函数 → 留 L0。

**表三 · `state` 读写矩阵** + **`let` 清单**（逐个标「只读 / 双向」，双向的要 getter+setter）。

**必须给结论的三个归属难题**（§十 已给证据，请你复核并表态）：

1. **`quitCard`(6,548)** —— 被 `vitalCard`(7,033) 调（`if (isSmoke(h)) return quitCard(h, d)`）和 `viewQuit`(8,264) 调。
   搬进 `quit.js` → `vitalCard`（留 L5）要依赖 `LB.ui.quit`，形成 **L5 → L4 的反向边**。
   **留 L0 还是搬？** 批 5 的 `vitalCard` 是留 L5 的，请考虑一致性。
2. **`dayTipQuitHtml`(16,588)** —— 被 **19,997** 的 `openDayTip(el, h, el.dataset.ds, dayTipQuitHtml)` 作为**回调**传入。
   它服务「日历日提示」，内容是戒烟。搬进 `quit.js` 要改 19,997 的注入；留 L0 则 `quit.js` 注入它。
   **属戒烟域还是日历域？**
3. **数据层 26 个**（3,302–3,656，`isSmoke`/`quitStreak`/`quitRange`/`pack*` 等）——
   逐个判「被 L3 调 / 只被本单位调 / 纯工具」，**不要一刀切**（批 5 的 29 个里只有 5 个真被 L3 直调）。

等待期并行：交付 4 **只算命令**（`<script>` 落点、版本 17 点清单），不落地。

### 交付 2 · `assets/ui/quit.js`

- IIFE + `w.LB.ui.quit = { ... }`。
- 两类注入；`state.` → `LB.state.` 跳过字符串与注释。
- `viewQuit` 与 30 个面板/弹窗函数体量大，落地后 `node --check`。

### 交付 3 · 包装 + init

每函数一行 `function` 包装；`init(host)` 位置由依赖决定。

### 交付 4 · 接入 + v326（**交付 2/3 完成后**才落地 `<script>`）

`<script>` 顺序：`17 → 34 → tools → domain → core → essay → breathe → water → calendar → money → health → stats → quit → 主 IIFE`（**13 个**）。

版本 **17 点**：`grep -c "?v=326"` 期望 **14**（2 css + 11 script + SW 注册）+ `APP_VERSION` + SW `VER='326'` + `CACHE` 派生。

SW `ASSETS` 增 `'./assets/ui/quit.js?v=' + VER`。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module quit
$PY tools/run_e2e.py --module nav

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b7.log 2>&1
echo "FULL_EXIT=$?"
```

`--module quit` 含 7 个脚本：`verify-quit-page` / `-pack` / `-sum` / `-cal-daytip` / `-checkin` / `-backfill` / `-multi`。

**判据：总数 120 / 红 0 / 退出码 0。** 假红按第 13 条三条判据走。

**四条防线**：`quit.js` EXISTS + 裸写 0 + `index.html` view 17 / state 11。

**`state` 写入专项**：戒烟打卡一次 → 连续天数/日历立即变；记一次买烟 → 库存与统计立即变。贴「操作前/后」。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `quit`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，函数体逐字节一致。
3. 禁止 `LB.state = {...}` 整体替换。
4. 4 个迁移函数不许搬。
5. 不动 `render()` / `ACTIONS` / `bindView`；不修 known-red。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

`git add` 只加：`assets/ui/quit.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`。禁止 `-A` / `.`。

**两笔**：产品 A → 推送 → `gen_contracts.py` + `gen_php_index.py` + `gen_ai_context.py` → 索引文档 B
（B 可含 `e2e/contracts.json` / `docs/PHP-CALLS.md` / `HANDOFF` 台账，批 6 已追认此做法）。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 表一 / 表二 / 表三 + **三个归属难题的结论与依据**。
3. 搬运量 + 「N / N / 差异 0」+ 比对方式。
4. `<script>` 实际行号与顺序（13 个）。
5. 版本 17 点实测。
6. `state` 写入验证（操作前/后）。
7. 四条防线输出 + host 键数（`Object.keys(host)`）。
8. `--module quit` / `nav` / `--full` 汇总。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 判定 + `impact.py --single`（第 19 条坑：脚本数按 CSS 类名放大，看 `--full`）+ data-act 变化。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`。
2. **若交付 1 清单显示实搬 >2,500 行、或可搬函数 >85 个，先停报**，我评估是否拆 7a/7b——不许自行拆。
   本批是 76 个函数，已是单批上限附近。
3. 三个归属难题若发现更多跨域边（如 `quitCard` 还被别的域调），先报。
4. 单批超 2 倍估时（9h）→ 停。
5. 新红归因：红在 `quit` / `nav` → 先怀疑 `quit.js` 搬错或数据层误搬，再怀疑测试，最后环境。
6. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-11 16:45 @ `9a65edf`）

**80 个候选，分 5 处**（4 迁移不搬 + 3 个 domain 包装不计 → 可搬 **76 个**）：

| 区块 | 行号 | 内容 | 处置 |
|---|---|---|---|
| 迁移 | 530 / 1,244 / 1,309 / 1,347 | `migrateQuitHabit` `normalizePacks` `migrateQuitCravings` `migrateQuitPack` | **不搬**（L3） |
| 数据层 | 3,302–3,660（**40 个**） | `isSmoke` `isQuitSemantics` `isQuit` `quitNeedsCheckin` `isMultiSlip` `quitWord` `craveCn` `quitSlips` `craveList` `habitById` `cravingsOf` `dayCravings` `lastSmokeTs` `quitStartDay` `quitStreak` `quitRange` `quitBest` `quitTotal` `craveHours` `craveTriggers` `packSpans` `spanOf` `currentSpan` `currentPack` `packUsed` `packOrphans` `packStock` `spanOnDay` `usedUntil` `backfillLeft` `backfillSlots` `packBlocked` `packSpanText` `packSpanEnd` `packSpanTextOf` `packSpan` `packCompareLine` `packGridHtml` `quitSaved` `quitNextMile` | **逐个判**（`quitStreak` 3,382 调 `streakOn` → 传递读 state，类同批 5 的 `medScheduledCount`） |
| 卡片 | 6,548 | `quitCard` | **归属待判**（被 vitalCard 7,033 调） |
| 面板 | 7,878 + 9,433–10,392（**30 个**） | `quitPanelBody` `quitCalPanel` `quitTrendPanel` `quitTrendSvg` `quitDailySmoke` `quitStartAvg` `quitNowAvg` `quitWeekAvgs` `quitSumCardsHtml` `quitSumPanel` `quitAchieve` `quitStatRange` `quitCompare` `quitCmpTag` `quitPeriodPanel` `quitAchievePanel` `quitHealthTimeline` `quitBaselineModal` `saveQuitBaseline` `quitHoursStrip` `craveClearModal` `packStatWindow` `packStatOf` `quitPackStatHtml` `quitPacksPanel` `packModal` `savePackForm` `backfillModal` `saveBackfillForm` `packCfModal` `savePackCfForm` | 搬 |
| 视图入口 | 8,227 / 8,235 / 8,256 | `quitHabit` `quitPageHead` `viewQuit` | 搬 |
| 日提示 | 16,588 | `dayTipQuitHtml` | **归属待判**（19,997 作回调传入） |

> **区间内 3 个 domain 包装不计入**：`tsDay`(3,353) `tsHHMM`(3,354) `dtLocalVal`(3,356) 是
> `return LB.domain.xxx()` 的一行转发，批 1 已搬，**留在 index.html 不动**。
> 它们夹在戒烟数据层中间，按区间整段搬会误卷进去。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 21,914 行 / 639 行 |
| `?v=325` / `APP_VERSION` | 13 处 / 359 行 |
| `state` 访问器 | 1,565–1,568 |
| 裸写 | `view =` 17 · `state =` 11 |
| 用例 | 13 / 16 |
| 全量基线 | 120 / 118 / 0 / 2 / 0（批 6） |
| `assets/ui/` 已建 | essay breathe water calendar money health stats（7 个） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
