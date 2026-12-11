# 阶段 3 · 批 9 提示词 · 习惯域（habit.js）

> 读者：阶段 3 批 9 的执行会话。**本文件自包含**。  
> **基线不写死 commit**，用四项硬指标：`index.html` **19,240 行**、`core.js` **639 行**、  
> `?v=327` **15 处**、`APP_VERSION` 为 **v327**。四项对上即产品文件未变。  
> 产品文件最后改动于批 8（待提交）。



---

## 一、任务与角色

把「习惯域」搬进 **`assets/ui/habit.js`**。

**本批可搬数由你的闭包分析决定，我不给估算**（批 8 的教训：我给 67、实际 79，因为漏了 dtp 闭包）。

**本批独有的两条红线**：

1. **`habitPulse`(4,350) 是 known-red P2**——它选择器没跟上 v2 卡，导致打卡少一个 260ms 动效。**搬它，但不许修**。修缺陷是阶段 3 收尾后的独立批次。
2. **`monthHabitsInfo`(7,456) 是共用件**（批 6 已判留 L0，被 `monthHabitRowsHtml` 与 `monthOverview` 两处调），**不搬**。

**要做**

1. 搬习惯卡 / 习惯页 / 管理 / 月度行，进 `assets/ui/habit.js`。
2. 版本 **v328**：`?v=328` **16 处** + `APP_VERSION` + SW `VER='328'` + `CACHE` 派生 = **19 点**。
3. SW `ASSETS` 增一行。
4. `check-doc-anchors.py` 语料 += 1（已授权）。

**不做**

- 不搬 2 个迁移（`migrateQuitHabit` 532 / `ensureBreathingHabit` 543）
- 不搬 `monthHabitsInfo`(7,456)（共用件）
- 不修 `habitPulse` 的选择器缺陷
- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署

**估时**：实现 3–4h ｜ 验收 1.5h。

> ⚠ 交付 4 **只准备装配命令，不落地 `<script>`**。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批8.md` §四/§五——闭包算法、双向 `let` 强制校验、非函数体引用。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6 **19 条坑**。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 19240 / 639
grep -c "?v=327" index.html        # 15
grep -n "APP_VERSION = 'v327'" index.html   # 361 附近
grep -nE "get state\(\)|set state\(|get view\(\)|set view\(" index.html  # 应在 1568–1571
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/habit.js` 已存在 / `state` 访问器不在。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 三表 + 归属判断

**表一 · 搬**：函数名 / 行号 / 自由变量 / `LB.state` / 视图 `let`。  
**可搬数用闭包算**（批 8 的七步算法可直接复用）。

**表二 · 不搬**：函数名 / 行号 / 理由。**已知四类**：  
① 2 个迁移 ② `monthHabitsInfo`（共用件）③ 已建包装（`monthHabitRowsHtml` 7,506 / `quitHabit` 7,747 / `dayTasks` 等）  
④ 被 L3 派生函数直调者（`activeHabits` 3,989 / `assessmentHabits` 4,000 / `habitStreak` 4,051 / `habitWeek` 4,107 / `habitDayAcc` 7,730 / `habitDueOn` 9,946）。

**表三 · `state` 读写矩阵** + **`let` 清单**（含双向判定）。

**已知 `let` 候选**：`cardSortMode`(1,662，批 8 踢出归本批) / `habitSort`(9,599)。**请自己再 grep 补全**，并按批 8 的规矩标「只读 / 双向」，双向的写点若在 L4 内必须 setter。

**一个必须表态的点**：`habitCard`(6,249) 是否被 `viewToday` 的 `vitalCard` 分派调用？如果是，搬走后靠包装透明（L5→L4 合法）；如果 `vitalCard` 内部直接引用，需确认包装路径。

等待期并行：交付 4 **只算命令**。

### 交付 2 · `assets/ui/habit.js`

- IIFE + `w.LB.ui.habit = { ... }`。
- 两类注入；`state.` → `LB.state.` 跳过字符串与注释。
- **双向 `let` 的 setter 在 `init` 里强制校验**（缺失直接 `throw`，不静默）。
- 落地后 `node --check`。

### 交付 3 · 包装 + init

每函数一行 `function` 包装；`init(host)` 位置由依赖决定。

### 交付 4 · 接入 + v328（**交付 2/3 完成后**才落地 `<script>`）

`<script>` 顺序：`… → quit → task → habit → 主 IIFE`（**16 个** = 2 前置内联 + 13 外链 + 1 主 IIFE）。

版本 **19 点**：`grep -c "?v=328"` 期望 **16**（2 css + 13 script + SW 注册）+ `APP_VERSION` + SW `VER='328'` + `CACHE` 派生。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module habit
$PY tools/run_e2e.py --module nav

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b9.log 2>&1
echo "FULL_EXIT=$?"
```

`--module habit` 含 7 个脚本：`verify-habit-btn` / `-daytip` / `-deadline` / `-feedback` / `-month` / `-sched` / `-notify`。

> **`verify-habit-feedback` 是 known-red（P2）**，本批**预期仍红**——那是既有产品缺陷，不是本批引入。  
> 判据：该脚本红 + 其余 6 绿 + `--full` 总数 120 / 绿 118 / 红 0 / 已知 2 / 退出码 0。

**四条防线**：`habit.js` EXISTS + 裸写 0 + `index.html` view 17 / state 11。

**`state` 写入专项**：打卡一次 → 连续天数/周条/日历立即变；改习惯目标 → 卡片立即变；归档一个习惯 → 列表消失、归档区出现。

**双向 `let` 专项**（若有）：按批 8 的四项验证方式。

**首屏双冒烟**：`file://` + http；`Object.keys(LB.ui)` 应含 `habit`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e 断言（除交付 5）。
2. 除 `state`→`LB.state`、视图 `let`→getter 两类替换外，函数体逐字节一致。
3. 禁止 `LB.state = {...}` 整体替换。
4. **不许修 `habitPulse` 的选择器**（known-red P2，搬移保持原样）。
5. 不搬 `monthHabitsInfo`（共用件）与 2 个迁移。
6. 验收通过、统筹书面放行后才提交。
7. 不部署、不出包。

---

## 七、提交与推送

**A**：`assets/ui/habit.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`  
**B**：`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md` `docs/PHP-CALLS.md`  
`e2e/contracts.json`

> **B 不含 HANDOFF 台账。** 台账由统筹在收到 A/B SHA 后自行补一行——避免「B 里写自己的 SHA」  
> 的自引用死循环（批 8 因此多了一笔 C 笔 `879ca32`）。执行会话**不碰 `docs/HANDOFF-*`**。  
> 本批只有 **A/B 两笔**，没有第三笔。

禁止 `-A` / `.`。顺序：A → 推送 → 三个生成器 → B。

---

## 八、回报格式（10 项）

1. 自检七条原始输出。
2. 表一 / 表二 / 表三 + `habitCard` 归属 + 闭包算法说明。
3. 搬运量 + 「N / N / 差异 0」+ 正向改写比对 + 反向残留 0。
4. `<script>` 实际行号与顺序（15 个）。
5. 版本 19 点实测。
6. `state` 写入 + 双向 `let` 验证。
7. 四条防线 + host 键数。
8. `--module habit`（含 known-red 1 条）/ `nav` / `--full` 汇总。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors`。
10. 两笔 commit 的 stat + SHA 三值 + `impact.py --single` + data-act 变化。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`。
2. 可搬函数 >85 或体量 >2,500 行 → 停报。
3. 若发现「非函数体引用 `let`」（批 8 的 `dtpEl` 同类）→ 先报，不硬塞。
4. 单批超 2 倍估时（9h）→ 停。
5. 新红归因：`habit` 红先看是否 `habitPulse`（known-red）之外的脚本，再看搬移。
6. 回退：`git revert <commit>`。

---

## 十、已核实数据（统筹实测 2026-12-11 20:10）

**关键词命中 35 个，但含 2 迁移 + 5 包装 + 6 个 L3 数据层**：

| 分类                | 行号                                         | 内容                                                                                                                                                       | 处置                                                                                                             |
| ----------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 迁移                | 532 / 543                                  | `migrateQuitHabit` `ensureBreathingHabit`                                                                                                                | **不搬**                                                                                                         |
| 模块转换              | 1,128 / 1,151                              | `moduleAsHabit` `moduleHabits`                                                                                                                           | **留 L0**（已被 `assessmentHabits` 4,005 调 → L3 派生；另被 4,997 / 5,133 消费）                                            |
| 数据层               | 3,359–4,107                                | `habitById` `activeHabits` `assessmentHabits` `habitStreak` `habitWeek` `habitDayMark` `habitWeekLabelled` `habitWeekDone` `isDeadlineHabit` `habitBest` | **多数留 L0**（被 `met`/`habitDayAcc` 调）                                                                            |
| 动作 / 文案           | 3,686 / 4,376 / 4,588                      | `logHabit` `habitStateText` `findHabitByName`                                                                                                            | `logHabit` 被 ACTIONS(17,329/17,342/17,571) + habit 内部(4,678/13,586) 调 → **待判**（与批 7 的 `takeDose` 同类，留 L0 则零注入） |
| **动效（known-red）** | **4,350**                                  | **`habitPulse`**                                                                                                                                         | **搬，不修**                                                                                                       |
| 习惯卡 | 6,107 / 6,249 / 6,817 | `habitCardV2` `habitCard` `habitTotalCount` | **`habitCardV2` 与 `habitCard` 必须同批**（6,251 内分派）；`habitTotalCount` 留 L0（另被 `breathingCard` 6,855 调） |
| **节奏编辑器** | 9,832 / 9,836 / 9,841 / 9,860 / 9,877 / 14,237 / 14,549 | `schedWdOrder` `schedWdSame` `schedWdTagRefresh` `schedSyncBarHtml` `schedSyncBarRefresh` **`schedRender`(151 行)** **`initSchedForm`(45 行)** | **首版漏列，本批纳入**（`habitModal` 日程区的唯一实现，`schedDraft` 是它的状态） |
| 共用件               | 7,456                                      | `monthHabitsInfo`                                                                                                                                        | **不搬**（批 6 判）                                                                                                  |
| L3 派生             | 7,730 / 9,946                              | `habitDayAcc` `habitDueOn`                                                                                                                               | **不搬**                                                                                                         |
| 批 5 夹心            | 9,602 / 9,611 / 9,671                      | `habitSortHtml` `habitManageRows` `archivedHabitRows`                                                                                                    | 搬（批 5 判「留批 9」）                                                                                                 |
| 月度行               | 9,965 / 9,978                              | `habitMonthRow` `habitMonthOverview`                                                                                                                     | 搬                                                                                                              |
| 视图与绑定             | 10,057 / 13,714 / 14,595 / 14,812 / 14,818 | `viewHabits` `bindHabitForm` `habitModal` `currentHabit` `saveHabitForm`                                                                                 | 搬                                                                                                              |

**`let` 清单（2026-12-11 21:00 实测修正，首版写错两条）**：

| let | 定义 | 读 | 写 | 判定 |
|---|---|---|---|---|
| `habitSort` | 9,599 | 9,605 / 9,623 / 9,625（L4 内） | 18,008（ACTIONS） | 只读 → **getter** |
| **`schedDraft`** | **14,235** | `schedRender` 47 / `initSchedForm` 30 / `saveHabitForm` 18 / `schedSyncBarHtml` 3 / `schedWdTagRefresh` 3 | **14,550（`initSchedForm` 内）** | **双向 → getter + setter** |
| ~~`cardSortMode`~~ | 1,662 | 7,243–7,356（**全在 `viewToday`**） | 17,427 / 17,429（ACTIONS） | **搬移集合内零引用 → 不注入，留 L0** |

> **`schedDraft` 是首版漏列的双向 `let`**，另被 5 处页面级 `document` 委托监听直接读改
> （14,392–14,449 `click` / 14,468 `input` / 14,500–14,545 `change`），与批 8 的 `dtpEl` 同类：
> **声明留宿主，getter + setter 注入**。漏 setter 的表现是「打开编辑弹窗后节奏区空白、保存时节奏被重置」，不报错。

| 其他                       | 值                                  |
| ------------------------ | ---------------------------------- |
| `index.html` / `core.js` | 19,240 / 639                       |
| `?v=327` / `APP_VERSION` | 15 / 361                           |
| `state` 访问器              | 1,568–1,571                        |
| 裸写                       | 17 / 11                            |
| 用例                       | 13 / 16                            |
| 全量基线                     | 120 / 118 / 0 / 2 / 0（批 8，2854.3s） |
| `assets/ui/` 已建          | 9 个（essay…task）                    |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
