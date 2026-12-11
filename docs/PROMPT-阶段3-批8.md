# 阶段 3 · 批 8 提示词 · 任务看板域（task.js）

> 读者：阶段 3 批 8 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **20,830 行**、`core.js` **639 行**、
> `?v=326` **14 处**、`APP_VERSION` 为 **v326**。四项对上即产品文件未变。
> 产品文件最后改动于 `f2e57a8`（批 7）。

---

## 一、任务与角色

把「任务看板域」搬进 **`assets/ui/task.js`**。

**⚠ 本批的可搬数必须你算，我不给估算。** 批 7 的教训：我给 76、实际 45，因为没算闭包。
§十 只给「区间全量清单 + 需要逐个判的分类」，**可搬数由你的闭包分析决定**。

**要做**

1. 按业务域搬任务看板（看板 / 任务卡 / 抽屉 / 评论 / 子任务 / 拖拽 / 归档），进 `assets/ui/task.js`。
2. 版本 **v327**：`?v=327` **15 处** + `APP_VERSION` + SW `VER='327'` + `CACHE` 派生 = **18 点**。
3. SW `ASSETS` 增一行。
4. `check-doc-anchors.py` 语料 += 1（已授权）。

**不做**

- 不搬 6 个 `notifyBoard*`（属通知域，留批 11）
- 不搬 2 个包装（`calTaskTitle` 7,933 / `taskHitsDay` 7,956，批 1/3 已建）
- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署、不修 known-red

**估时**：实现 3.5–4.5h ｜ 验收 1.5h。

> ⚠ 交付 4 **只准备装配命令，不落地 `<script>`**（批 6 的教训）。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批7.md` §四——三表口径、闭包算法、共用件留 L0。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **19 条坑**。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 20830 / 639
grep -c "?v=326" index.html        # 14
grep -n "APP_VERSION = 'v326'" index.html   # 360 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1566–1569
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/task.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表 + 归属判断

**表一 · 搬**：函数名 / 行号 / 自由变量 / 是否用 `LB.state` / 是否用 `let` 视图状态。
**可搬数请用闭包算**（被留 L0 的函数牵连者不能搬），不要按「区间函数数减排除项」估。

**表二 · 不搬**：函数名 / 行号 / 理由。**已知三类**：
① 6 个 `notifyBoard*`（通知域）② 2 个包装 ③ 被 L3 派生函数直调者。

**表三 · `state` 读写矩阵** + **`let` 清单**（只读 / 双向）。

**必须表态的归属点**：

1. **`taskRow`(7,059)** —— 今日页的任务行，与 `medCard`/`vitalCard` 同在「卡片」区。它被 `viewToday` 用还是被看板用？两处都用的话，搬进 `task.js` 后 `viewToday`（L5）要注入——L5→L4 合法，包装透明，但请确认调用点数量。
2. **`dayTasks`(7,919)** —— 批 3 判「留批 8」，本批是它的归属批次。确认它的调用方（今日页？日历？看板？）。
3. **`taskFxRun`(5,583)** —— 动画工具，是被 task 独占还是多域共用？
4. **⚠ 任务域有 9 个视图 `let`，其中 5 个是双向（L4 内写）** —— **必须 getter + setter**，漏了会静默失效。完整读写表见 §十 末。这是本批比批 7 更危险的地方（批 7 的 7 个全只读）。
5. `dragId`(1,708) / `cardSortMode`(1,661) 归属待判——前者可能是通用拖拽，后者可能是今日页卡片排序。

等待期并行：交付 4 **只算命令**。

### 交付 2 · `assets/ui/task.js`

- IIFE + `w.LB.ui.task = { ... }`。
- 两类注入；`state.` → `LB.state.` 跳过字符串与注释。
- 落地后 `node --check`（本批有 `taskModal`/`renderTaskEdit`/`bindTaskDrawer` 等大函数）。

### 交付 3 · 包装 + init

每函数一行 `function` 包装；`init(host)` 位置由依赖决定。

### 交付 4 · 接入 + v327（**交付 2/3 完成后**才落地 `<script>`）

`<script>` 顺序：`17 → 34 → tools → domain → core → essay → breathe → water → calendar → money → health → stats → quit → task → 主 IIFE`（**14 个**）。

版本 **18 点**：`grep -c "?v=327"` 期望 **15**（2 css + 12 script + SW 注册）+ `APP_VERSION` + SW `VER='327'` + `CACHE` 派生。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module task
$PY tools/run_e2e.py --module nav
$PY -u e2e/verify-board-rail.py
$PY -u e2e/verify-confetti.py

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b8.log 2>&1
echo "FULL_EXIT=$?"
```

`--module task` 含 5 个脚本：`verify-task-drawer` / `-subtasks` / `-board-v2` / `-comments` / `verify-archive`。

**判据：总数 120 / 红 0 / 退出码 0。**

**四条防线**：`task.js` EXISTS + 裸写 0 + `index.html` view 17 / state 11。

**`state` 写入专项**：新建任务 → 看板立即出现；拖动改状态 → 列位置立即变；加评论 → 时间线立即追加。贴「操作前/后」。

**5 个双向 `let` 专项（本批独有，不能省）**：

| let | 验证动作 | 期望 |
|---|---|---|
| `detailTaskId` | 点任务卡打开详情抽屉 | 日志/评论自动回填，不是空白 |
| `taskSnap` / `taskSigNoChan` | 打开编辑抽屉，改一个字段 | 关闭时有「未保存」确认（脏检测生效） |
| `taskSnapNoChan` | 同上 | 同上 |
| `dragId` | 拖动一张卡到另一列 | 落位成功、卡片不乱飞 |

任何一项「没反应」= setter 漏了，**不许放过**。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `task`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，函数体逐字节一致。
3. 禁止 `LB.state = {...}` 整体替换。
4. 6 个 `notifyBoard*` 不许搬（属通知域）。
5. 不动 `render()` / `ACTIONS` / `bindView`；不修 known-red。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

**A（产品 + 测试取源）**：`assets/ui/task.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
**B（文档与索引）**：`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`
`docs/PHP-CALLS.md` `e2e/contracts.json` + HANDOFF 台账批 8 行

禁止 `-A` / `.`。顺序：A → 推送 → `gen_contracts.py` + `gen_php_index.py` + `gen_ai_context.py` → B。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 表一 / 表二 / 表三 + 三个归属点结论 + **闭包算法说明**。
3. 搬运量 + 「N / N / 差异 0」+ 比对方式 + 反向残留标识符 0。
4. `<script>` 实际行号与顺序（14 个）。
5. 版本 18 点实测。
6. `state` 写入验证（操作前/后）。
7. 四条防线 + host 键数（`Object.keys(host)`）。
8. `--module task` / `nav` / 两个手跑 / `--full` 汇总。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 三值 + `impact.py --single`（第 19 条坑）+ data-act 变化。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`。
2. **若可搬函数 >85 个或体量 >2,500 行，先停报**，我评估是否拆 8a/8b。
3. 归属点若发现更多跨域边，先报。
4. 单批超 2 倍估时（9h）→ 停。
5. 新红归因：红在 `task` / `nav` → 先怀疑 `task.js` 搬错或拖拽状态，再怀疑测试，最后环境。
6. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-11 18:20 @ `5dd7a56`）

**关键词命中 67 个，但不是全部属任务域**（这是本批最容易错的地方）：

| 分类 | 行号 | 内容 | 处置 |
|---|---|---|---|
| 任务数据 | 4,392–4,407 | `liveTasks` `archivedTasks` `pendingTasks` `taskRepeatLabel` | 逐个判（可能被 L3 调） |
| 动画工具 | 5,583 | `taskFxRun` | 待判（是否多域共用） |
| 今日页任务行 | 7,059 | `taskRow` | **归属待判**（与 vitalCard/medCard 同区） |
| 看板主体 | 7,441–7,686 | `boardDayLabel` `boardMdText` `boardMiniCalHtml` `boardUpcomingHtml` `taskDetailHtml` `taskSubsBar` `taskStub` `taskCard` `taskPool` `taskStats` `taskStatsPanel` `viewBoard` | 搬 |
| 今日任务 | 7,919 | `dayTasks` | **批 3 判留批 8**，本批纳入 |
| 包装（不搬） | 7,933 / 7,956 | `calTaskTitle` / `taskHitsDay` | 批 1/3 已建，留原位 |
| **通知域（不搬）** | 10,869–11,854 | `notifyBoardChannels` `notifyBoardGate` `notifyChannelBoardOf` `notifyBoardName` `notifyBoardOn` `notifyRouteBoardsHtml` | **留批 11**，名字带 Board 但不是任务域 |
| 绑定与动作 | 13,821–15,337 | `bindBoardContext` `archiveTask` `unarchiveTask` `taskArchViewModal` `bindBoard` `reorderTask` `bindTaskForm` `taskSubs` `taskSubsHtml` `taskFoldOpen` `taskSubCount` `bindTaskSubs` `taskModal` `taskDateLabel` `taskLogAtMs` `taskLogTimeLabel` `taskLogText` `taskLogItemHtml` `taskCommentHtml` `taskTimelineHtml` `taskTimelineCount` `refreshTaskTimeline` `addTaskComment` `bindTaskTimeline` `taskLogAdd` `taskLogLoad` `renderTaskDetail` `bindTaskDetail` `taskFormSig` `isTaskDirty` `tryTaskClose` `renderTaskEdit` `bindTaskDrawer` `renderTaskDtp` `openTaskDtp` `closeTaskDtp` `deleteTaskWithUndo` | 搬 |
| 保存 | 16,250 | `saveTaskForm` | 搬 |
| 重复任务 | 18,517 / 18,551 | `completeRecurringTask` `uncompleteRecurringTask` | 逐个判 |

> **`notifyBoard*` 6 个是本批最隐蔽的陷阱**：它们名字含 `Board`、代码位置夹在任务区附近，
> 但内容是「通知路由按板块分发」（读 `notifyRoute.boards`）。**属于批 11，不要搬进 `task.js`。**

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 20,830 行 / 639 行 |
| `?v=326` / `APP_VERSION` | 14 处 / 360 行 |
| `state` 访问器 | 1,566–1,569 |
| 裸写 | `view =` 17 · `state =` 11 |
| 用例 | 13 / 16 |
| 全量基线 | 120 / 118 / 0 / 2 / 0（批 7，2105.0s） |
| `assets/ui/` 已建 | essay breathe water calendar money health stats quit（8 个） |

### 任务域视图 `let` 的读写表（**9 个，其中 5 个双向**）

| let | 定义行 | 写点 | 判定 |
|---|---|---|---|
| `taskRange` | 1,684 | 18,610（ACTIONS） | 只读 → getter |
| `boardFilterDay` | 7,421 | 19,373–19,396（ACTIONS） | 只读 → getter |
| `todayTasksOpen` | 7,432 | 19,353 / 19,357（ACTIONS） | 只读 → getter |
| `boardQuick` | 7,436 | 19,372 / 19,384（ACTIONS） | 只读 → getter |
| `boardTag` | 7,437 | 19,378（ACTIONS） | 只读 → getter |
| **`detailTaskId`** | 14,486 | **14,642（`renderTaskDetail` 内）** | **双向 → getter + setter** |
| **`taskSnap`** | 14,754 | **14,791 / 14,948（`bindTaskDetail` / `renderTaskEdit` 内）** | **双向 → getter + setter** |
| **`taskSigNoChan`** | 14,756 | **14,780（`bindTaskDetail` 内）** | **双向 → getter + setter** |
| **`taskSnapNoChan`** | 14,757 | **14,792 / 14,949** | **双向 → getter + setter** |

> **这 4 个表单快照 `let` + `detailTaskId` 是本批的静默失效源**：如果只给 getter，
> 「打开抽屉后异步日志回填失败」「表单脏检测永远显示未改」「拖拽状态丢失」都会发生，
> 而且**不报错**。判据：写点在 14,6xx–14,9xx（`bindTaskDetail` / `renderTaskDetail` / `renderTaskEdit`），
> 都在 L4 内，**不在 ACTIONS**。
>
> `dragId`(1,708，写点 13,960/13,970 在 `bindBoard` 内) 与 `cardSortMode`(1,661，写点 19,017 在 ACTIONS)
> 归属待你判——`dragId` 若被看板独占则也是双向。

**数字会漂移，写进回报前自己 `grep -n` 复测。**
