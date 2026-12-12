# 阶段 3 · 批 10 提示词 · 运动域（move.js）

> 读者：阶段 3 批 10 的执行会话。**本文件自包含**。
> **基线硬指标**：`index.html` **18,100 行** / `core.js` **639 行** / `?v=328` **16 处** / `APP_VERSION` **v328**。
> 产品文件最后改动于 `0dfd39f`（批 9）。**全量基线已确认干净：120 / 118 / 0 / 2 / 退出码 0 / 1723.6s（2026-12-12 05:07）。**

---

## 一、任务与角色

把「运动域」搬进 **`assets/ui/move.js`**。

**⚠ 可搬数由你的闭包算，我不给估算**（批 7 估 76 实 45、批 8 估 67 实 79、批 9 估 36 实 27）。
§十 只给「区间全量清单 + 分类」，**可搬数与体量由你决定**。

**本批的体量预警**：关键词命中 **77 个函数**，是迄今最多；粗估 **2,350–3,200 行**，
**很可能触及 2,500 行止损线**。若交付 1 算出 >2,500 行或 >85 函数，**先停报，我评估拆 10a/10b**——
**不许自行拆**。提前想好切法备选：10a = 卡片+记录（5,896–6,264 + 13,990–15,262），10b = 模块+统计（7,319–7,952）。

**要做**

1. 搬运动域视图 + 卡片 + 记录 + 统计，进 `assets/ui/move.js`。
2. 版本 **v329**：`?v=329` **17 处** + `APP_VERSION` + SW `VER='329'` + `CACHE` 派生 = **20 点**。
3. SW `ASSETS` 增一行；`check-doc-anchors.py` 语料 += 1（已授权）。

**不做**

- 不搬 3 个迁移（`normalizeMoveSport` 794 / `normalizeMoveRecord` 922 / `mergeMoveModule` 2,189）
- 不搬 `statsMovePanel`(8,417，批 6 包装)、`notifyMoveInstance`(9,840，通知域)
- 不改 UI、不动 `render()` / `ACTIONS`、不部署、不修 known-red

**估时**：实现 3.5–4.5h ｜ 验收 1.5h。

> ⚠ 交付 4 **只准备装配命令，不落地 `<script>`**。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批9.md` §四/§五——闭包七步、双向 `let` 强制校验、`schedDraft` 的教训。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **21 条坑**（第 19/20 条与本批相关）。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 18100 / 639
grep -c "?v=328" index.html        # 16
grep -n "APP_VERSION = 'v328'" index.html   # 362 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1568–1571
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 1（基线日志），跑闸门前移走
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/move.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表 + 归属判断

**表一 · 搬** / **表二 · 不搬** / **表三 · `state` 矩阵 + `let` 清单**（双向的必须 setter）。

**必须表态的归属点**：

1. **`moveMet`(7,395)** —— 被 L3 调（3,967 的 `met` 链路里 `return moveMet(d)`），**大概率留 L0**。
2. **`moveIsRestOn`(7,379)** —— 被 `moveCardHtml`(6,272/6,273) 调；若 `moveCardHtml` 搬走，它可随搬，也可留 L0。
3. **`moveCardHtml`(6,264)** —— 被 `vitalCard` 分派？请 grep 调用点确认。
4. **`let` 清单** —— 请 `grep -nE "^  let [a-z]*(move|Move)"` 与全仓 `^  let` 对一遍，逐个标只读/双向。
   **批 9 的教训**：漏一个双向 `let` 就是静默失效（`schedDraft` 事件）。

等待期并行：交付 4 **只算命令**。

### 交付 2 · `assets/ui/move.js`

IIFE + `w.LB.ui.move = {...}`；两类注入；`state.` → `LB.state.` 跳过字符串与注释；
**双向 `let` 的 setter 在 `init` 里强制 `throw`**；落地后 `node --check`。

### 交付 3 · 包装 + init

每函数一行 `function` 包装；`init(host)` 位置由依赖决定。

### 交付 4 · 接入 + v329（**交付 2/3 完成后**才落地 `<script>`）

`<script>` 顺序：`… → task → habit → move → 主 IIFE`（**17 个** = 2 前置内联 + 14 外链 + 1 主 IIFE）。

版本 **20 点**：`grep -c "?v=329"` 期望 **17**（2 css + 14 script + SW 注册）+ `APP_VERSION` + SW `VER='329'` + `CACHE` 派生。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe
node --test e2e/test-core.mjs; node e2e/test-merge.mjs
$PY tools/run_e2e.py --module move
$PY tools/run_e2e.py --module nav
$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b10.log 2>&1
echo "FULL_EXIT=$?"
```

`--module move` 含 **10 个脚本**：`verify-move` / `-compat-v176` / `-chan-v177` / `-freq-notify-v178` /
`-modes-v179` / `-flow-v181` / `-lock-v183` / `-rules-v184` / `-full-v185` / `-fixes-v197`。

**判据：120 / 118 / 0 / 2 / 退出码 0**（基线 1723.6s，内存足时约 1,700–2,100s）。

**四条防线**：`move.js` EXISTS + 裸写 0 + `index.html` view 17 / state 11。

**`state` 写入专项**：记一次运动 → 卡片环/进度立即变；改运动目标 → 卡片立即变；跳过/撤销 → 记录状态与列表同步。

**双向 `let` 专项**（若有）：按批 8 的四项验证。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `move`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，逐字节一致。
3. 禁止 `LB.state = {...}`；禁止把 copy-on-write 改原地 `push`。
4. 3 个迁移函数、`statsMovePanel`、`notifyMoveInstance` 不许搬。
5. 不动 `render()` / `ACTIONS` / `bindView`；不修 known-red。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

**A**：`assets/ui/move.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
**B**：`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md` `docs/PHP-CALLS.md` `e2e/contracts.json`

**B 不含 HANDOFF 台账**（我填）。禁止 `-A` / `.`。顺序：A → 推送 → 三个生成器 → B。

推送失败时按第 21 条坑：直连 → **7890** → 环境代理，别怀疑仓库。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 三表 + 四个归属点结论 + **闭包算法说明 + 实际体量（对照 2,500 止损线）**。
3. 搬运量 + 「N / N / 差异 0」+ 正向改写比对 + 反向残留 0。
4. `<script>` 实际行号与顺序（17 个）。
5. 版本 20 点实测。
6. `state` 写入 + 双向 `let` 验证。
7. 四条防线 + host 键数。
8. `--module move` / `nav` / `--full` 汇总。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 三值 + `impact.py --single` + data-act 变化。

---

## 九、止损

1. 跑闸门前移走 `e2e-logs/`（保留基线日志到 /tmp）。
2. **可搬 >85 函数或体量 >2,500 行 → 先停报**，我评估拆 10a/10b。
3. 发现「非函数体引用 `let`」（批 8 `dtpEl` / 批 9 `schedDraft` 同类）→ 先报。
4. 单批超 2 倍估时（9h）→ 停。
5. 新红归因：先看是否内存不足（第 13 条三判据）→ 再看时间是否在 23:00–00:30（第 20 条）→ 最后怀疑搬移。
6. 回退：`git revert <commit>`。

---

## 十、已核实数据（统筹实测 2026-12-12 05:10 @ `c61678e`）

**关键词命中 77 个，散在 7 处**（含 3 迁移 + 2 包装/他域）：

| 区块 | 行号 | 内容 | 处置 |
|---|---|---|---|
| 迁移 | 794 / 922 / 2,189 | `normalizeMoveSport` `normalizeMoveRecord` `mergeMoveModule` | **不搬** |
| 卡片 | 5,896–6,264 | `moveMonthCount` `moveLastText` `moveUsualTime` `moveLastWeekCount` `moveRingHtml` `moveCardHtml`(共 6，约 369 行) | 搬（`moveCardHtml` 归属待确认） |
| 模块 + 统计 | 7,319–7,952 | `moveModule` `moveSports` `moveRecords` `moveSportById` `moveTargetOf` `moveRecsOfSport` `moveProgress` `moveSportDone` `movePendingRec` `moveIsRestOn` `moveIsRest` `moveMet` `moveFreqText` `moveHead` `moveSportRingHtml` `moveSportCardHtml` `moveSportsHtml` `moveRecSummary` `moveRecHM` `moveRecLogFields` `moveRecFieldLines` `moveStat*`(11) `moveStatsHtml`(共约 30，634 行) | 逐个判（`moveMet` 被 L3 调） |
| 通知 + 视图 | 8,372–8,417 | `moveNotifyHtml` `viewMove` | 搬（`statsMovePanel` 8,417 是包装，不搬） |
| 绑定 + 弹窗 | 13,990–15,262 | `bindMovePage` `moveChanState` `moveSportModal` `bindMoveSportForm` `saveMoveSportForm` `moveSkippedRecs` `moveStalePendings` `moveUnfinishedRecs` `moveRecDayIndexOf` `moveRecListModal` `moveRecordModal` `moveDataFields` `moveFieldsFilled` `markMovePending` `saveMoveRecordForm` `saveMoveNotify` `movePushFixed` `moveDoSport` `moveSkipConfirm` `moveSkipRec` `moveUndoSport` `moveDelSport` `moveEditRecord` `moveDelRecord`（24 个，**1,273 行**） | 搬 |

**已确认的 L3 调用**：`moveMet`(7,395) ← 3,967（met 链路 `return moveMet(d)`）；`moveIsRestOn`(7,379) ← 6,272/6,273（`moveCardHtml` 内）。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 18,100 / 639 |
| `?v=328` / `APP_VERSION` | 16 / 362 |
| `state` 访问器 | 1,568–1,571 |
| 裸写 | 17 / 11 |
| 用例 | 13 / 16 |
| 全量基线 | **120 / 118 / 0 / 2 / 0 / 1723.6s**（2026-12-12 05:07） |
| `assets/ui/` 已建 | 10 个（essay…habit） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
