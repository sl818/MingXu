# 阶段 3 · 批 3 提示词 · 日历 / 周视图 / 倒数日（calendar.js）

> 读者：阶段 3 批 3 的执行会话。**本文件自包含**。
> **基线不写死 commit**，用四项硬指标：`index.html` **25,803 行**、`core.js` **639 行**、
> `?v=321` **9 处**、`APP_VERSION` 为 **v321**。四项对上即产品文件未变，HEAD 停在哪个 docs 提交都不影响。
> 产品文件最后改动于 `fa73a3b`（批 2）。

---

## 一、任务与角色

把「日历 / 周视图 / 倒数日」搬进 **`assets/ui/calendar.js`**，**16 个函数 + 1 个常量 / ≈691 行**。

**这一批的主要风险与批 2 不同**：批 2 的风险在 `LB.state`（1 条通道），批 3 的风险在 **4 个 `let` 视图状态**——
`selectedDate` / `calMonth` / `calMode` / `calWeek`。漏掉任何一个的 getter，表现为**切月/切周不生效、不报错**，
比崩溃难查一个量级。这是阶段 2「`let` 必须 getter」的第三次复现。

**要做**

1. 搬主区块 `8,473–9,170`（`calTaskTitle` → `viewMonth` 结束，**连续**），
   **但跳过其中 5 行 domain 包装**（8,500 / 8,502 / 8,507 / 8,605 / 8,626）——它们已经是
   `function xxx() { return LB.domain.xxx(); }` 的一行转发，留在 `index.html` 即可，搬过去等于再包一层。
2. **跨区块 `1,412–1,430` 整块不搬**（`CD_CAT` / `CD_CAT_COLOR` / `CD_PALETTE` +
   `cdCatOf` / `cdCatName` / `cdColorOk`）——实测有 6 处反向依赖，其中两处落在**数据层**
   （`normalizeCountdowns` 1,453/1,454，注册进 `LB.bind` 供 `core.js` 用），搬走会形成
   「数据层 → L4」的反向依赖。详见 §十。
3. `index.html` 保留同名 `function` 包装。
4. 版本 **v322**：`?v=322` **10 处**（2 css + 7 script + SW 注册）+ `APP_VERSION` + SW `CACHE` / `VER` = **13 点**。
5. SW `ASSETS` 增一行。

**不做**

- 不搬 `dayTasks`（8,459，属任务/今日域，留批 8）
- 不搬 `weekPanel`（7,498，属习惯卡周面板，留批 9）
- 不改 UI、不动 `render()` / `ACTIONS` 本体、不部署、不修 known-red

**估时**：实现 2–2.5h ｜ 验收 1.5h。

---

## 二、必读（3 份）

1. `docs/PLAN-阶段3-按模块拆.md` §3（含 §3.4 `LB.state`/`LB.view` 三条约束）、§4.1 加载顺序、§9.2 四条防线。
2. `docs/PROMPT-阶段3-批2.md` **§四 裁定 A** —— 「函数类用 `let` 赋值、`let` 变量用 getter」两类注入法。批 3 直接沿用，但把「2 个 let」变成「4 个 let」。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §6（**13 条坑**，第 12 条 `LB.state` 必补、第 13 条并发假红判据）。

---

## 三、现状自检

```bash
git status --porcelain -uno        # 必须为空
wc -l index.html assets/core.js    # 25803 / 639
grep -c "?v=321" index.html        # 9
grep -n "APP_VERSION = 'v321'" index.html   # 355 附近
node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16
ls e2e-logs 2>/dev/null | wc -l    # 应为 0（跑闸门前先挪走）
```

**四条硬信号**：`git status` 非空 / 行数或版本不符 / `assets/ui/calendar.js` 已存在 / 已有人动过 `calMonth` 一类绑定。

---

## 四、交付（1 是审批点）

### 交付 1（**审批点，做完停一次**）· 两张表

**表一 · 搬（逐函数）**：函数名 / 行号区间 / 自由变量（非 L0）/ 是否用到 `LB.state` / 是否用到 4 个 `let` 中的哪个。

**表二 · 不搬**：函数名 / 行号 / 理由。已知至少两个：`dayTasks`、`weekPanel`。**若你发现第三个该不搬的，一并列出。**

**另加一节 · `let` 变量清单**：逐个说明 `selectedDate` / `calMonth` / `calMode` / `calWeek` 在哪些函数里被读、哪些被写。
**这是本批审批的核心**——漏一个就是静默失效。

等待期并行做：交付 4 的 `<script>` 装配 + SW 一行 + v322 十三点。

### 交付 2 · `assets/ui/calendar.js`

- 形态同 `essay.js` / `breathe.js`：`(function (w) { 'use strict'; ... w.LB.ui.calendar = {...}; })(window);`
- **函数类依赖**（`countOf` / `moduleDefaults` / `save` / `render` 等）：`let xxx;` + `init(host)` 赋值 → 函数体零改。
- **4 个 `let` 视图状态**：挂在一个小对象上用 `get` 动态读（同批 2 的 `J.notifyRoute`），**不许 init 快照**。
- `state` / `view` 裸标识符改写为 `LB.state` / `LB.view`（唯一允许的正文修改）。
- 未 `init` 就调用 → 抛 `new Error('LB.ui.calendar.init 未调用')`，不许静默 undefined。

### 交付 3 · `index.html` 包装 + init

- 每个搬走的函数留一行 `function xxx(a,b) { return LB.ui.calendar.xxx(a,b); }`，**参数个数与原函数一致**（`length` 不能变）。
- `init(host)` 调用放在 `LB.bind({...})` 之后、首次 `render()` 之前。

### 交付 4 · 接入 + v322

`<script>` 顺序：`17 内联 → 34 内联 → tools → domain → core → essay → breathe → water → calendar → 主 IIFE`（**9 个**）。

版本 **13 点**，两层数清：

- `grep -c "?v=322"` 期望 **10**：45 css / 49 css / 115–121 七个 script / SW 注册行
- 另 3 处非 `?v=`：`APP_VERSION`、SW `CACHE`、SW `VER`

SW `ASSETS` 增 `'./assets/ui/calendar.js?v=' + VER`，`CACHE` 改 `lifeboard-shell-v322`。

### 交付 5 · `check-doc-anchors.py` 语料 += 1（已授权，同前两批先例）

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

$PY tools/run_e2e.py --module calendar
$PY tools/run_e2e.py --module nav
$PY tools/run_e2e.py --module task      # dayTasks 未搬但同区块，防误伤
$PY -u e2e/verify-countdown-notify.py   # 无模块归属，手跑

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b3.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：总数 120 / 红 0 / 退出码 0。**
⚠ 批 2 在并发负载下出现「红 1–2、单跑全绿」的假红（交接第 13 条）。本批若同样出现，按三条判据走：
① 红项两轮是否重叠 ② 单跑是否绿 ③ `--quick` 是否显著变慢。**三条同时成立才判环境偶发**，否则算真红。

**四条防线**（贴输出）

```bash
test -f assets/ui/calendar.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/ui/calendar.js   # 0
grep -cE "^[[:space:]]+view[[:space:]]*=[^=]"  index.html                    # 17
grep -cE "^[[:space:]]+state[[:space:]]*=[^=]" index.html                    # 11
```

**`let` 状态的专项验证（本批核心，不能省）**

逐个验，每项贴「操作前 / 操作后 / 刷新后」三行：

1. `calMode`：月视图 → 切「周」→ 刷新，仍是周视图
2. `calMonth`：切到上个月 → 刷新，仍停在上个月
3. `calWeek`：周视图里翻到下周 → 刷新，仍在下周
4. `selectedDate`：在日历里点某天 → 打开详情 → 数据是该天的

**任何一项刷新后回落默认值 = getter 漏了或写成了快照，必须修，不许放过。**

**首屏双冒烟**：`file://` + 本地 http 各一次，0 error / 0 pageerror；贴 `Object.keys(LB.ui)`。

---

## 六、红线

1. 不整读 `index.html`；不改任何 e2e 断言（除交付 5 已授权项）。
2. 除 `state`→`LB.state`、`view`→`LB.view` 两类替换外，**函数体逐字节一致**。
3. **禁止 `LB.state = {...}` 整体替换**。
4. 不动 `render()` / `ACTIONS` / `bindView` 本体；不修 known-red。
5. **验收通过、统筹书面放行后**才允许提交推送（批 2 提前提交了，本批不重复）。
6. 不部署、不出包、不推 CDN。

---

## 七、提交与推送

`git add` 只加：`assets/ui/calendar.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
`docs/CHANGE-MAP.md` `docs/AI-CONTEXT.md` `docs/AI-CONTEXT-FUNCS.md`。
**禁止** `-A` / `.`；提交前 `git show --stat --oneline HEAD` 逐行核。

**两笔提交，顺序不能反**（批 1 的教训、批 2 做对了）：

1. 产品改动 commit A → 推送
2. **再**跑 `gen_contracts.py` + `gen_php_index.py`（`head` 此时才等于 A）→ 索引与文档 commit B

推送用 `env -u http_proxy … git -c http.version=HTTP/1.1 push`，失败改 `-c http.proxy=http://127.0.0.1:7890`（近两次直连一成一败，直接走代理也可）。SHA 用 `--verify` 双值判定。

---

## 八、回报格式（10 项）

1. 自检六条原始输出。
2. 表一 / 表二 / `let` 清单。
3. 搬运量 + 「N 个函数 / N 个真一致 / 差异 0」+ 比对方式（反向还原后比对）。
4. `<script>` 实际行号与顺序（9 个）。
5. 版本 13 点实测（`?v=322` 计数 + 三个非 `?v=` 点原文）。
6. **4 个 `let` 的三行验证**（操作前/后/刷新后）。
7. 四条防线输出（含 `EXISTS`）。
8. `--module` 三次 + 手跑 + `--full` 汇总（总数/绿/红/已知/退出码/用时），两轮若有红按三条判据说明。
9. 双冒烟 + `Object.keys(LB.ui)` + `check-doc-anchors` 退出码。
10. 两笔 commit 的 `git show --stat` + SHA 双值判定 + `impact.py --single 575e7d9`。

---

## 九、止损

1. 跑闸门前清 `e2e-logs/`（挪到 `/tmp`，第 10 条坑）。
2. 发现某函数**跨域依赖**（调 `taskPool` / `habitNo` / `met` 等）→ 先报，不硬塞。
3. 单批超 2 倍估时 → 停。
4. 新红归因：红在 `calendar` / `nav` / `task` → 先怀疑 `calendar.js` 搬错或 4 个 `let` 的 getter，再怀疑测试，最后怀疑环境。
5. 切月/切周刷新后回落 = getter 问题，**不要先去改 UI**。
6. 回退：`git revert <commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-10 20:30 @ `7779973`）

**主区块 8,473–9,170（连续，约 698 行；扣掉 5 行包装 = 实搬 693 行）**

> ⚠ 下表只给**起点行**。唯一的终点是 **9,170**（`viewMonth` 结束，紧接 9,177 的 `monthReviewData`）。
> 其余每个函数的体量请自行按括号配平确定——`viewMonth` 本身就有 **128 行**（9,042–9,170），
> 误当它 1 行会切掉区块末尾。

| 行 | 函数 | 备注 |
|---|---|---|
| 8,473 | `calTaskTitle` | 起点 |
| 8,483 | `dayCountdowns` | |
| 8,500 / 8,502 / 8,507 | `weekStartOf` / `hhmmMin` / `taskHitsDay` | **已是 domain 包装（各 1 行），不必搬** |
| 8,510 | `weekDayBlocks` | |
| 8,594 | `calTabsHtml` | |
| 8,605 / 8,626 | `cdDiff` / `cdProgress` | **已是 domain 包装（各 1 行），不必搬** |
| 8,609 / 8,627 / 8,632 / 8,638 / 8,676 | `cdCycle` / `cdWhenCn` / `cdColorOf` / `cdCard` / `cdSection` | |
| 8,684 | `viewCountdown` | |
| 8,734 | `countdownModal` | |
| 8,821 | `saveCountdownForm` | |
| 8,888 | `cdSyncSwatches` | |
| 8,902 | `viewWeek` | |
| 9,029 | `viewCalendar` | |
| 9,042–9,170 | `viewMonth` | **区块终点，128 行** |

### 跨区块 1,412–1,430 —— **整块不搬**（批 3 实测修正，2026-12-10 20:50）

| 符号 | 行 | 不搬理由（实测引用点） |
|---|---|---|
| `cdCatOf` | 1,419–1,422 | `normalizeCountdowns` **1,453** 调用 → 数据层 → L4 反向依赖 |
| `cdColorOk` | 1,428–1,430 | `normalizeCountdowns` **1,454** 调用，同上 |
| `cdCatName` | 1,423–1,427 | 通知模板 **16,591**（`{倒数日分类}`）调用；与 `cdCatOf` 同一张分类表 |
| `CD_CAT` | **1,412–1,415**（多行数组） | 被上述三个函数用；`countdownModal` **8,749** 也用 |
| `CD_CAT_COLOR` | 1,416 | `ACTIONS` **23,967 / 23,969**（`cd-cat` 取默认色） |
| `CD_PALETTE` | 1,417 | `8,758` 单处；与 `CD_CAT_COLOR` 是配色双生，拆开收益 1 行、成本是两处维护 |

### 区块内另有 5 个常量**不能搬**（域外引用）

| 常量 | 行 | 域外引用 |
|---|---|---|
| `WK_HOUR_H` | 8,497 | `render()` **18,301**（周视图滚动定位） |
| `WK_KIND_CN` | 8,592 | `ACTIONS` **23,669**（`wk-open` 弹层标题） |
| `WEEK_CN` | **152**（文件顶部） | `7,512 / 7,553 / 7,591 / 7,783 / 7,937`…（habit / board 区大量使用） |
| `MONTH_CN` | **153**（文件顶部） | `7,900 / 9,154 / 11,028` |
| `MOOD_MAP` | **166**（文件顶部） | `1,270 / 9,076 / 25,040` |

> 后三个是全仓公共常量，**不在区块内**，`index.html` 顶部 152–166 定义。它们与 `WK_*`、`CD_*`
> 一样，以**注入值**的形式提供给 L4（`const` 内容不变，按引用注入安全）。

**不搬**：`dayTasks`（8,459，任务域）、`weekPanel`（7,498，习惯周面板）。

**4 个 `let` 视图状态**：`selectedDate` 1,647 · `calMonth` 1,653 · `calMode` 1,673 · `calWeek` 1,674。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 25,803 行 / 639 行 |
| `?v=321` / `APP_VERSION` | 9 处 / 355 行 |
| `state` 访问器 | 1,562–1,565（`get/set state` + `get/set view`，批 2 已补，**先确认在**） |
| 裸写（行首） | `view =` 17 · `state =` 11 |
| 用例 | `test-core` 13 / `test-merge` 16 |
| `render()` | 18,152 |
| 全量基线 | 120 条；批 2 实测 116–117 绿 / 1–2 红（环境） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
