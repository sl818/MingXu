# 阶段 3 · 批 2 提示词 · 水 / 呼吸业务域（breathe.js + water.js）

> 读者：阶段 3 批 2 的执行会话。**本文件自包含**。
> **基线不写死 commit**——写死必过期：每加一个 docs 提交就落后一次（批 1、批 2 各踩过一回）。
> 判据改用四项硬指标：`index.html` **26,511 行**、`core.js` **639 行**、`?v=320` **7 处**、
> `APP_VERSION` 为 **v320**。四项对上即产品文件未变，HEAD 停在哪个 docs 提交都不影响。
> 产品文件最后改动于 `09fdc00`（阶段 3 批 1）。
> 统筹方实测数据见 §十；**行号一律当场重量，不许抄本文**。

---

## 一、任务与角色

批 2 把「水」与「呼吸法」两个**业务域**的全部函数搬进 `assets/ui/breathe.js` 与 `assets/ui/water.js`。

**⚠ 这一批与批 1 有一个本质区别，先看清楚：**

批 1 搬的 domain/essay 对 `state` 裸写为 0，所以 `LB.state` 通道一次都没被真实用到。
**批 2 是这条通道的首次真实使用**——`saveWaterSettings` / `saveWaterNotify` / `saveBreatheSettings` /
`saveBreatheNotify` 会写 `state`，`waterDayTimes` / `waterLastAt` 读 `state.events`。
这比 PLAN §7.5 预计的「批 7 首次」提前了 5 批。**好处是早暴露，代价是这一批必须把四条防线跑满。**

**要做**

1. 按业务域跨区块取函数（**不是按连续区块切**，见 §十 的分布）：`assets/ui/breathe.js` + `assets/ui/water.js`。
2. `index.html` 保留同名 `function` 包装（调用点零改动）。
3. 版本 **v321**：`?v=321` **9 处**（含 SW 注册那行）+ `APP_VERSION` + SW `CACHE` / `VER`，
   合计 **12 个同步点**（两层分开数，见交付 4）。
4. SW `ASSETS` 增两行。
5. 把 `verify-notify-center.py` 的计数断言改成**语义断言**（见交付 5，已授权）。

**不做**

- 不搬 `migrateWater`（1,404，数据迁移，属 L3，跟 `migrateState` 同批）
- 不搬 `statsWaterPanel`（11,239）/ `statsBreathePanel`（11,308）（统计视图，留批 6）
- 不搬 `waterNotifySlots`（23,968，**嵌套函数**，闭包捕获外层变量，搬走即断）
- 不改 UI、不改功能行为、不动 `render()` / `ACTIONS` / `bindView` 本体
- 不部署、不出包、不修 known-red

**估时**：实现 2.5–3h ｜ 验收 1.5h（4 个模块 + 3 个手跑脚本 + `--full`）。

---

## 二、必读（4 份，≤15 分钟）

1. `docs/PLAN-阶段3-按模块拆.md` —— §3（含 **§3.4 `LB.state` / `LB.view` 三条约束**）、§4.1 加载顺序、§9.2 四条防线。
2. `docs/PROMPT-阶段3-批1.md` §四 **T1 / T2** —— `Object.assign` 吃掉 accessor 的原理、为什么断言要打宿主。批 2 是这个原理的第一次实战。
3. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §5（多文件五条基础设施）、§6（**十一**个坑，第 10/11 条是批 1 新增）。
4. `assets/core.js` 全文（639 行，重点看 614–640 的 `bind` 与镜像）。

---

## 三、现状自检（先跑，偏差立即停报）

```bash
git log -3 && git status --porcelain -uno      # -uno 必须为空；HEAD 不校验 commit，只要求产品文件未变
wc -l index.html assets/core.js                # 26511 / 639
grep -c "?v=320" index.html                    # 7
node --test e2e/test-core.mjs                  # 13 / 13
node e2e/test-merge.mjs                        # 16 / 16
python tools/impact.py                          # 退出 2「产品文件无改动」属正常
ls e2e-logs 2>/dev/null | wc -l                # 跑闸门前应为 0（见 §9 止损第 1 条）
```

**四条硬信号，任一命中立即停：**

1. `git status --porcelain -uno` 非空 → 可能有并行会话。
2. `wc -l` 不是 26,511 / 639。
3. `assets/ui/breathe.js` 或 `assets/ui/water.js` **已存在**。
4. `APP_VERSION` 不是 `v320`。

> 解释器必须用 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe`（PATH 上的 3.13.12 缺 `icalendar`，会假红）。

---

## 四、交付（编号 1–6；交付 1 是审批点）

### 交付 1（**审批点，做完停一次**）· 「不搬清单」

跨区块挖取，**漏项风险高于边界风险**，所以这次只审一件事：**有没有该搬的没搬、不该搬的搬了。**

产出两列：

| 函数 | 处置 | 理由 |
|---|---|---|
| （§十 清单里每一个） | 搬 / 不搬 | 不搬必须给原因 |

判据：

- **搬**的前提：自由变量全部落在 `L0 ∪ 已建的 LB 出口 ∪ LB.state/LB.view ∪ 本域内`。
- **不搬**的三种正当理由：① 依赖 `migrateState` / 数据迁移；② 属统计视图（批 6）；③ 嵌套函数。
- 如果发现**跨域依赖**（例如某个 water 函数调 `met()` 或 `habitNo()`），写进清单并说明——那说明它不属于本域，或需要把依赖也一起注入。

**等待期并行做**（与范围无关）：交付 4 的 `<script>` 装配与 SW 两行、v321 七点、交付 5 的断言改写。

获批后一口气做 2/3，中途不再停。

### 交付 2 · `assets/ui/breathe.js`

- 形态沿用 `essay.js`：`(function (w) { 'use strict'; ... w.LB.ui = w.LB.ui || {}; w.LB.ui.breathe = {...}; })(window);`
- **函数体逐字节一致**；`state` / `view` 的裸标识符改写为 `LB.state` / `LB.view`（这是唯一允许的正文修改，见 PLAN §3.2）。
- 声明 `const D = w.LB;` 或直接用 `w.LB.state`，二选一，全文件统一。

### 交付 3 · `assets/ui/water.js`

同交付 2。**重点**：`saveWaterSettings` / `saveWaterNotify` 里对 `state` 的写，必须走 `LB.state`，
且**只做字段级写**（`LB.state.modules.water = ...`），禁止 `LB.state = {...}` 整体替换（PLAN §3.4 第 3 条）。

### 交付 4 · `index.html` 接入 + v321

- `<script>` 顺序（**17 / 34 两段内联保持原位**；现有 115–118 之后追加两行，主 IIFE 顺延）：

```
17 内联 → 34 内联 → tools.js → domain/domain.js → core.js → ui/essay.js
      → ui/breathe.js → ui/water.js → 主 IIFE
```

- 版本同步 **12 个点**，分两层数，别混：

  - **`grep -c "?v=321" index.html` 期望 9**：45 `app.css` / 49 `theme-v2.css` / 115 tools /
    116 domain / 117 core / 118 essay / **新增 breathe** / **新增 water** / **SW 注册那行**
    （现 26,486，加两行后约 26,488）。
  - **另 3 处不是 `?v=` 形式**：`APP_VERSION`（现 353）、SW `CACHE`、SW `VER`。

  9 + 3 = 12。**回报里两层分开报**，只报「9」会漏掉 SW 的三个点。
- SW `ASSETS` 增两行：`'./assets/ui/breathe.js?v=' + VER`、`'./assets/ui/water.js?v=' + VER`，**不写死 321**。
- `CACHE` 改 `lifeboard-shell-v321`。

### 交付 5 · `verify-notify-center.py` 改语义（**本条已获授权**）

现状是 `src.count('?v=' + ver) == 7` —— 每加一个 `<script src>` 就得改一次数字，是脆断言。本批改成：

> **每个 `<script src="...">` 的 URL 都必须带 `?v=` + 当前版本，且该版本等于 `APP_VERSION`。**

实现建议：正则取出所有 `<script src="([^"]+)">`，逐个断言含 `?v=`；再断言 `?v=` 后的值 === `ver`；
外加原有的「两个 css 也带 `?v=`」保持不动。**不再断言总次数。**

⚠ 这是**改断言语义**，不是改字面量，已由统筹书面授权（第 4 条例外）。改完必须做一次负向对照：
把任意一个 `<script src>` 的 `?v=` 去掉，确认该脚本变红；恢复后转绿。**这段对照输出要贴。**

### 交付 6 · `e2e/check-doc-anchors.py` 语料 += 2（**本条已获授权**）

与批 1 纳 `tools/domain/essay` 同一先例，只加取源、不改规则。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13（本批不新增用例）
node e2e/test-merge.mjs            # 16 / 16

# 四个模块（水条在 habit 区、提醒影响 calendar）
$PY tools/run_e2e.py --module habit
$PY tools/run_e2e.py --module stats
$PY tools/run_e2e.py --module calendar
$PY tools/run_e2e.py --module nav

# 三个无模块归属的脚本，手跑
$PY -u e2e/verify-water.py
$PY -u e2e/verify-breath.py
$PY -u e2e/verify-breathe-page.py

$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b2.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：总数 120 / 红 0 / 退出码 0。** 绿 118–119、已知 1–2 属正常波动。

**四条防线（每条贴输出）**

```bash
test -f assets/ui/breathe.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/ui/breathe.js   # 必须 0
test -f assets/ui/water.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/ui/water.js     # 必须 0

grep -cE "^[[:space:]]+view[[:space:]]*=[^=]"  index.html                   # 17
grep -cE "^[[:space:]]+state[[:space:]]*=[^=]" index.html                   # 11
```

**state 写入的专项验证（本批新增，不能省）**

`saveWaterSettings` 改完设置后，`state.modules.water` 必须真的变。至少验一次：
走 UI 改一个水目标 → 刷新页面 → 值还在。回报里贴「改前值 / 改后值 / 刷新后值」三行。
**这是 `LB.state` 写通道唯一能证明「真回写宿主」的方式**，不是靠单测。

**首屏双冒烟**：`file://` 直开 + 本地 http 各一次；控制台 0 error / 0 pageerror；
回报贴出 `breathe/water` 两个域在 `window.LB.ui` 下确实存在（`Object.keys`）。

---

## 六、红线

1. 不整读 `index.html`（26,511 行）。
2. 不改任何 e2e 断言，**除交付 5 / 6 两处已授权项**；其余一律不动。
3. 不用 ESM；不改 `index.html` 文件名。
4. 除 `state`→`LB.state`、`view`→`LB.view` 两类替换外，**函数体逐字节一致**。
5. **禁止 `LB.state = {...}` 整体替换**（PLAN §3.4 第 3 条）。
6. 不动 `render()` / `ACTIONS` / `bindView` 本体；不修 known-red。
7. 不部署、不出包、不推 CDN。

---

## 七、提交与推送

`git add` 只加具体文件：

```
assets/ui/breathe.js  assets/ui/water.js  index.html  service-worker.js
e2e/verify-notify-center.py  e2e/check-doc-anchors.py
docs/CHANGE-MAP.md  docs/AI-CONTEXT.md  docs/AI-CONTEXT-FUNCS.md
e2e/contracts.json  docs/PHP-CALLS.md
```

**禁止** `git add -A` / `git add .`。提交前 `git show --stat --oneline HEAD` 逐行核对。

推送与 SHA 判定（同批 1，`echo $?` 必须与 push 同一次调用；失败再走 `-c http.proxy=http://127.0.0.1:7890`）：

```bash
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY git -c http.version=HTTP/1.1 push origin main > /tmp/push-b2.log 2>&1
echo "PUSH_EXIT=$?"
h=$(git rev-parse --verify HEAD 2>/dev/null); rc1=$?
r=$(git rev-parse --verify origin/main 2>/dev/null); rc2=$?
if [ $rc1 -ne 0 ] || [ $rc2 -ne 0 ]; then echo "SHA 取不到(rc=$rc1/$rc2)"
elif [ "$h" = "$r" ]; then echo "已同步 $h"
else echo "未同步 HEAD=$h origin=$r"; fi
```

**收尾必做，顺序不能反**（批 1 在这里踩过，导致索引一提交就过期）：

1. **先提交并推送产品改动**（commit A）。
2. **再**跑 `gen_contracts.py` + `gen_php_index.py`。这两个脚本用 `git rev-parse HEAD` 写 `head` 字段，
   必须在 A **之后**跑；在 A 之前跑，`head` 会停在 A 之前的 commit，索引一提交就被判过期。
   （批 1 就是提交前重建，`head` 停在 `90b69ef`，而产品提交是 `09fdc00` → `impact.py` 至今报过期。）
3. 索引 + 文档**单独提交**（commit B），再 `impact.py --single 575e7d9` 验退出 0。

即本批应有两笔提交：`阶段3批2：…（v321）` 与 `docs: 索引重建与文档`。

---

## 八、回报格式（10 项）

1. 自检六条命令的原始输出。
2. 交付 1 的「搬 / 不搬」两列表 + 跨域依赖说明（若有）。
3. `breathe.js` / `water.js` 各搬了多少函数、「N 个函数 / N 个真一致 / 差异 0」+ 比对方式。
4. `index.html` 里 `<script>` 的实际**行号与顺序**（应为 9 个），原样贴。
5. 版本 **12 点**实测：`grep -c '?v=321'`（期望 **9**，含 SW 注册）+ `APP_VERSION` + SW `CACHE` / `VER`
   三行原文 + `ASSETS` 两行原文。
6. 交付 5 的**负向对照输出**（去掉一个 `?v=` → 该脚本红；恢复 → 绿）。
7. `saveWaterSettings` 的三行值（改前 / 改后 / 刷新后）。
8. 四条防线输出（含两个 `EXISTS` 行）。
9. 四模块 + 三手跑 + 全量的汇总（总数/绿/红/已知/退出码/用时）。
10. 双冒烟结果 + `Object.keys(LB.ui)` 的原文 + `check-doc-anchors` 退出码 + 索引重建后 `impact.py` 结果。

---

## 九、止损

1. **跑闸门前先清 `e2e-logs/`**（挪到 `/tmp` 比删安全）。`_rotate_logs` 会一次删一百多个文件，
   在带批量删除保护的环境里被拦下，表现为「汇总全绿但 exit 1」——这是假红，不是产品问题
   （批 1 踩过，我已复现）。
2. 交付 1 发现某函数**跨域依赖**（调 `met` / `habitNo` / `taskPool` 等）→ 先报，不硬塞。
3. 单批超 2 倍估时（8h）→ 停下汇报。
4. `--full` 新红归因顺序：**红在 habit / stats / calendar → 先怀疑 `water.js`/`breathe.js` 搬错或
   `LB.state` 写通道**（这三个模块是水与呼吸的主要调用方），再怀疑测试，最后才怀疑环境。
   判「是否自己引入」：`git stash push -- index.html assets/ service-worker.js` 后单跑该脚本
   （**不要** stash `e2e/`）。
5. 首屏空白但控制台无报错 → 先查 `<script>` 顺序与 `LB.ui` 的挂载时机，不要先怀疑 CSS。
6. 回退：`git revert <本批 commit>`，整块退。

---

## 十、已核实数据（统筹实测 2026-12-10 17:40 @ `09fdc00`，产品文件其后未变）

**40 个候选函数，分布 7+1 处**（这是「业务域切」而非「区块切」，与 PLAN 的粗估不同）：

| 位置 | 内容 | 数 | 处置 |
|---|---|---|---|
| 672 / 691 | `breatheDefaultTimes` / `breatheFillTimes` | 2 | 搬 breathe |
| 1,404 | `migrateWater` | 1 | **不搬**（L3 迁移） |
| 6,858–6,950 | `waterTimesN` `waterPerMl` `waterGoalMl` `waterMlOf` `waterLastAt` `waterDayTimes` `waterWeekHtml` `waterDistHtml` `waterPaceText` | 9 | 搬 water（**注意：这段在 habit 区块内**） |
| 9,750–9,954 | `breatheModule` `breatheGroups` `breatheCycles` `breatheHead` `breatheBenefitsHtml` `breatheSettingsHtml` `breatheRangeAgg` `breatheStatsBody` `breatheStatsHtml` `breatheNotifyHtml` `viewBreathe` | 11 | 搬 breathe |
| 9,968–10,138 | `waterHead` `waterBenefitsHtml` `waterSettingsHtml` `waterHourBuckets` `waterStatsHtml` `waterNotifyHtml` `viewWater` | 7 | 搬 water |
| 11,239 / 11,308 | `statsWaterPanel` / `statsBreathePanel` | 2 | **不搬**（批 6 统计） |
| 22,002–22,237 | `bindWaterPage` `saveWaterSettings` `saveWaterNotify` `syncBreatheTimes` `bindBreathePage` `saveBreatheSettings` `saveBreatheNotify` | 7 | 搬（**state 写入全在这里**） |
| 23,968 | `waterNotifySlots` | 1 | **不搬**（嵌套函数） |

可搬合计 **36 个**，估 ≈800 行。

| 其他 | 值 |
|---|---|
| `index.html` / `core.js` | 26,511 行 / 639 行 |
| `?v=320` / `APP_VERSION` | 7 处 / 353 行 |
| 裸写（行首） | `view =` 17 · `state =` 11 |
| 全量基线 | 120 / 红 0 / 退出码 0（批 1 实测 2244.0s） |
| 模块名 | 仅 14 个（水与呼吸**无模块名**，只能手跑或走 `--full`） |

**这些数字会因你的改动漂移。写进回报或下一批提示词前，自己 `grep -n` 复测。**
