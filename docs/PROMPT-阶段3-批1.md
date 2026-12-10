# 阶段 3 · 批 1 提示词 · 地基三文件 + 注入形态改造

> 读者：阶段 3 批 1 的执行会话。**本文件自包含**，不需要翻历史对话。
> 基线 HEAD `089ccdc`（v319；其前三个提交均为 docs，产品文件自 `be3cbf7` 起未变）
> `index.html` 26,942 行｜`assets/core.js` 626 行
> 统筹方已核实的数据见 §十，**行号一律当场重量，不许抄本文**。

---

## 一、任务与角色

你是阶段 3 **批 1** 的执行会话。这一批只做**地基**，不做业务。

**要做（三件，顺序不可换）**

1. 新建 L0 `assets/tools.js`、L1 `assets/domain/domain.js`、L4 试点 `assets/ui/essay.js`。
2. **改造 `assets/core.js` 的 `bind`**：`Object.assign` → 逐键 `Object.defineProperty`（理由见 §四 T1，**这是本批最关键的一处**）。
3. 版本升 **v320**（7 个固定点）+ SW `ASSETS` 三行 + 加载顺序表首次生效。

**不做**

- 不改任何 UI、不改任何功能行为、不改任何 e2e 断言（`test-core.mjs` 只做**新增**两条用例）。
- 不动 L2（platform）/ L3（store）其余部分，不碰 `render()` / `ACTIONS` / `bindView`。
- 不部署、不出包、不推 CDN。
- 不顺手修任何 known-red（`verify-habit-feedback` / `verify-site-mail`）。

**估时**：实现 3–4h ｜ 验收 1.5h（5 个模块 + 1 次 `--full` 约 35 分钟）。
**这一批是全程唯一「同时动注入表 + 新增三个文件 + 首次改变加载顺序」的批次，风险密度最高。红了不要往下推。**

**执行顺序（交付 1 是审批点，等待期不空转）**

```
交付 1（出清单）→ 停，等「范围批准」
  ↓ 等待期间并行做：交付 5（bind）→ 交付 7（三条用例 + 两段故意红）→ 交付 6（script/SW/v320）
  ↓ 收到批准后一口气做：交付 2（tools.js）→ 交付 3（domain.js）→ 交付 4（essay.js）
  ↓ 然后统一验收（§五），中途不再停
```

---

## 二、必读（4 份，≤15 分钟）

1. `docs/PLAN-阶段3-按模块拆.md` —— §1（粒度判据）、§3（getter/setter 与唯一允许的正文修改）、
   §4（加载顺序契约表）、§4.2（三条硬约束）、§7.6（追认的三个条件）、§8 批 1 行、§9（验收与四条防线）。
2. `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` —— §5（五条基础设施）、§6（九个坑）。
3. `docs/HANDOFF-2026-12-10-阶段2-数据函数抽取.md` §1.1 —— 工厂 + `bind` 形态的既有先例。
4. `assets/core.js` 全文（626 行，可整读，别读 `index.html`）。

---

## 三、现状自检（先跑，出现偏差立即停报）

```bash
git log -3 && git status --porcelain -uno      # HEAD 应为 089ccdc 或其后仅 docs；-uno 应为空
wc -l index.html assets/core.js                # 26942 / 626
node --test e2e/test-core.mjs                  # 10 条全绿
node e2e/test-merge.mjs                        # 16 条全绿
python tools/impact.py                          # 退出 2「产品文件无改动」属正常，报「已过期」才是坏
```

**四条硬信号，任一命中立即停、贴证据、不继续：**

1. `git status --porcelain -uno` 非空 → 可能有并行会话。
2. `wc -l` 不是 26,942 / 626 → 基线与本文不符。
3. `assets/tools.js` / `assets/domain/domain.js` / `assets/ui/essay.js` **任一已存在** → 不是纯新增，先问。
4. `APP_VERSION` 不是 `v319` → 版本已被别的会话动过。

> 解释器警告：PATH 上的 `python` 是 3.13.12（无 `icalendar`），跑 `run_e2e.py` 会假红。
> 必须用 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe`。

---

## 四、交付（编号 1–7；交付 1 是审批点）

### T1 · 技术前提：`Object.assign` 会吃掉 accessor（必须先理解再动手）

现状 `assets/core.js:614`：

```js
function bind(deps) {
  Object.assign(D, deps);   /* ← 问题在这 */
  ...
}
```

`Object.assign` 对源对象上的 getter 会**立即求值**，把结果作为**普通数据属性**写到 `D`。
后果有两个，而且都不报错：

- **读**：`D.state` 冻结成 `bind` 那一刻的值，之后 `index.html` 里 `state` 重赋值，`D.state` 不变 → 读到旧值；
- **写**：`D.view = 'x'` 只改 `D` 自己的属性，**不会**回写到 `index.html` 的 `view` → 页面不切换。

阶段 2 的 DI-35 之所以没暴露这个问题，是因为那 35 个键**全是 `const` / 函数声明**（批 4 的依赖自证已写明），
没有一个是 accessor。本批是第一次真正注入 accessor，**必须先修 `bind`**。

### T2 · 测试必须断言宿主，不能断言 `D`

`Object.assign` 拍平后，`LB.view` 读到的仍是那个值，写进去也「看起来成功」——
**断言 `LB.view` 的用例在这种坏实现下照样绿**。所以两条用例都必须以**宿主变量**为准绳：

- 正向：`bind` 给 get/set → `LB.view = 'x'` → **宿主 `host === 'x'`**（不是 `LB.view === 'x'`）；
- 反向：只给 getter → `LB.view = 'x'` → **宿主 `host` 不变**。

### 交付 1（**审批点，做完停一次**）· 范围清单

不写代码，只出清单。内容：

1. `domain.js` 的**逐函数范围清单**：函数名 / 起止行号 / 自由变量/ 拟归属（dates | money | stats | ics | md）。
   候选种子（**不是最终名单，必须用依赖分析确认**）：
   `fmt` `parseD` `addDays` `todayStr` `pad2` `clamp`（在 124–146 区，多数属 L0）、
   `moneyAt` `mdSafeUrl`(15508) `mdInline`(15516) `mdRender`(15592) `mdToolbarHtml`(21755)、
   ICS 生成与统计口径（`met` / `dayStats` / `rateOver` / `habitDayAcc` / `taskStats`）待定界。
2. 每个候选的**自由变量表**（去注释/字符串/正则、排除 `.属性`、减去体内 `const/let/var` 与参数），
   并回答一句：**它是否只依赖 L0**。不满足的**不进本批**（留给后续批），写进「本批不做」。
3. `essay.js` 的范围：`15,508–15,857` + `21,755–21,893` 两块的确切函数边界。
4. 拟改的 `bind` 新实现（10 行以内，形如逐键 `getOwnPropertyDescriptor` 判断）。

> **审批口径**：统筹只审「范围与分层」，不审方案与代码风格。清单**三列足够**：
> 函数名 / 自由变量 / 是否仅依赖 L0。
> **看到 `state`、`document`、`LB.` 出现在第三列（或自由变量列）的任何一行，立刻停**——
> 那说明该函数不属 `domain`，要重新划界，不许硬塞。
>
> **等待期不要空转**，先做与范围无关的四件事（全部不依赖 domain 边界）：
> 交付 5（`bind` 改造）、交付 7 的三条机制用例与 `test-core` 骨架、交付 6 的三个 `<script>` 装配与
> SW `ASSETS`、版本 v320 七点。做完这些再等清单，不浪费。
>
> **清单获批后一口气搬完（交付 2/3/4），中途不再停。**

### 交付 2 · `assets/tools.js`（L0）

- 从 `index.html:124–146` 整块搬出（`$` `$$` `pad2` `fmt` `parseD` `addDays` `todayStr` `clamp`
  `BREATHE_MAX_GROUPS` `esc` `uid`，**以交付 1 批准清单为准**）。
- 形态：`(function (w) { 'use strict'; ... w.LB = w.LB || {}; w.LB.tools = { ... }; })(window);`
- **函数体逐字节一致**，只允许外面套壳。
- `index.html` 里保留同名 `const` 或改为从 `LB.tools` 解构——**二选一，选改动小的**，并在回报里说明选哪个、为什么。
  ⚠ 若选解构，必须放在 IIFE 顶部（`'use strict';` 之后），且此前不得执行任何代码（`const` 无提升，会踩 TDZ）。

### 交付 3 · `assets/domain/domain.js`（L1）

- 按交付 1 批准清单搬入，**只放零依赖（仅依赖 L0）的纯函数**。
- 形态同上，挂 `w.LB.domain = { ... }`。
- **逐函数逐字节比对**（不是抽样）：`git show HEAD^:index.html` 或 `git show 54d7341:index.html` 切片 vs 新文件正文。
  回报必须给出「**N 个函数 / N 个真一致 / 差异 0**」。
- 任何需要 `state` / `view` / DOM 的函数 → **不进本批**，记入「本批不做」。

### 交付 4 · `assets/ui/essay.js`（L4 试点）

- 搬 `mdSafeUrl` / `mdInline` / `mdRender` / `mdToolbarHtml`（边界以交付 1 为准）。
- **本块对 `state` / `view` 的裸写为 0 处**（已实测），所以**不需要** getter/setter；
  只按需注入只读依赖，挂 `w.LB.ui = w.LB.ui || {}; w.LB.ui.essay = { ... }`。
- `index.html` 保留同名包装：`function mdRender(src) { return LB.ui.essay.mdRender(src); }`，
  **调用点零改动**。
- 这一块的作用是验证全链路（新文件 → SW → `?v=` → 加载顺序 → 首屏），**不是验证 setter**。

### 交付 5 · `assets/core.js` 的 `bind` 改造

```js
function bind(deps) {
  /* 不用 Object.assign：它会把 accessor 立即求值成数据属性（读冻结、写不回宿主）。
     defineProperty 逐键写回 D，天然是「覆盖单键、保留其余」，累积语义不变。 */
  for (const k of Object.keys(deps)) {
    Object.defineProperty(D, k, Object.getOwnPropertyDescriptor(deps, k));
  }
  mergeStatesImpl = makeMergeStates(D);
  normalizeStateImpl = makeNormalizeState(D);
  repairBackupImpl = makeRepairBackup(D);
}
```

要求：

- **不改**三个 `makeXxx(D)` 的调用方式；35 个既有键是数据属性，`getOwnPropertyDescriptor` 直传即等价。
- **必须保留「累积」语义**：`D` 始终是同一个对象，逐键覆盖、其余保留。
  ⚠ **绝对不许改成 `D = deps` / `Object.assign` 之外的「整体替换」写法**——
  `test-merge.mjs` 只 bind 5 个键，一改成整体替换，前三批的 impl 立刻拿不到依赖，
  现象会伪装成「测试环境问题」，极难查。
- `core.js` 行数会变（约 +6 行），不影响 `index.html`。

### 交付 6 · `index.html` 接入 + 版本 v320

1. `<script>` 顺序按 PLAN §4.1 契约表：

```html
<script src="assets/tools.js?v=320"></script>
<script src="assets/domain/domain.js?v=320"></script>
<script src="assets/core.js?v=320"></script>
<script src="assets/ui/essay.js?v=320"></script>
```

（顺序与位置以契约表为准：**17 与 34 两段内联保持原位**；原 115 行那一行 `core.js` 扩成上面 4 行；
117 的主 IIFE 紧随其后不动。）

2. 版本 **7 个固定点**（行号当场 `grep -n` 复核，本文的 45/49/115/26917/370 是 15:14 实测）：
   `?v=320` ×4（index 45 / 49 / 115 / 26917）+ `APP_VERSION`（370）+ SW `CACHE`（3）/ `VER`（5）。
   `index.html:2607/2931/2946/3016` 的 `v317` 是历史注释，**不许动**。
3. `service-worker.js` 的 `ASSETS` 增三行，写成 `'./assets/xxx.js?v=' + VER`，**不写死 320**。
4. `ASSETS` 变了 → `CACHE` 名必须变（`lifeboard-shell-v320`）。

### 交付 7 · `e2e/test-core.mjs` 增三条（10 → 13）

```js
test('可写绑定：setter 回写到宿主（不是写进 D）', ...);   // 断言 宿主 === 'x'
test('可写绑定：只给 getter 时不回写宿主（判别力）', ...);  // 断言 宿主不变
test('可写绑定：二次 bind 累积，前 35 键仍在且可读', ...);  // 先 35 键、再 5 键
```

第三条是给未来重写 `bind` 的人留的防线：没有它，累积语义只存在于注释里。
验证方式——先 `bind` 一份含 `mergeStates` 全部依赖的 35 键对象，再 `bind` 一个只含 5 键的对象，
断言此前 35 键里的任意一个（如 `SCHEMA_VERSION`）仍可读到。

**必须做两次「故意红」自证，缺一即交付 7 未完成：**

| 破坏方式 | 哪条必须红 | 证明什么 |
|---|---|---|
| `bind` 退回 `Object.assign` | **正向用例** | 它测的是宿主，不是 `D` 自己的属性 |
| 删掉注入的 `set view` | **反向用例** | 反向用例真的能区分「有 setter / 无 setter」 |

两段都要贴红输出（含失败断言原文 + 所在行），然后恢复、重跑至 **13 / 13**。
没有这两段，本批无法证明测试有判别力——这是全程唯一一次能证明的机会。

---

## 五、验收（照抄，不要自创）

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs      # 13 / 13
node e2e/test-merge.mjs            # 16 / 16

# 五个模块，逐个跑（--module 每次只能给一个）
$PY tools/run_e2e.py --module essay
$PY tools/run_e2e.py --module data
$PY tools/run_e2e.py --module calendar
$PY tools/run_e2e.py --module stats
$PY tools/run_e2e.py --module nav

# 全量，落文件再读，不要接 head / tail
$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b1.log 2>&1
echo "FULL_EXIT=$?"
```

**判据**：全量 **总数 120 / 红 0 / 退出码 0**。绿 118–119、已知 1–2 属正常波动。

**四条防线（每条都要贴输出）**

```bash
# 1. 裸写清零：两步，先证文件在
test -f assets/domain/domain.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/domain/domain.js   # 必须 0
test -f assets/ui/essay.js && echo EXISTS
grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/ui/essay.js         # 必须 0

# 2. 赋值一致性：与搬前一致（17 / 11）
grep -cE "^[[:space:]]+view[[:space:]]*=[^=]"  index.html
grep -cE "^[[:space:]]+state[[:space:]]*=[^=]" index.html
```

**首屏冒烟（本批特有，必须做两次）**

1. `file://` 直开 `index.html`：无白屏、控制台无报错、进今日页有内容。
2. `python -m http.server` 起本地服务，访问：同上。
3. 回报里贴出 `index.html` 中**全部 `<script>` 标签**实际行号与顺序。
   现状是 **4 个**（17 主题初始化 / 34 `file://` 检查 / 115 `core.js` / 117 主 IIFE），
   本批新增 3 个后应为 **7 个**，顺序固定为：
   `17 → 34 → tools.js → domain/domain.js → core.js → ui/essay.js → 117 主 IIFE`。
   **原样贴出这 7 行，不接受「已按契约表配置」这种转述。**

**文档锚点**：`$PY e2e/check-doc-anchors.py`（应通过）。

---

## 六、红线

1. **不整读 `index.html`**（26,942 行）；用 `Read(offset=)` 定点。
2. **不改任何 e2e 断言**；`test-core.mjs` 只许**新增**两条，不许改既有 10 条。
3. **不改 `index.html` 文件名**。
4. **不用 ESM**（不加 `type="module"`）——`file://` 直开是既有用法，147 个脚本依赖。
5. **不动** `render()` / `ACTIONS` / `bindView` / 命令面板（4,782–5,035）。
6. **不部署、不出包、不推 CDN**。
7. **不顺手修 known-red**。
8. 除 `state`→`D.state`、`view`→`D.view` 这两类替换外，**函数体逐字节一致**；出现第三种改动即打回。

---

## 七、提交与推送

- `git add` **只加具体文件**：`assets/tools.js` `assets/domain/domain.js` `assets/ui/essay.js`
  `assets/core.js` `index.html` `service-worker.js` `e2e/test-core.mjs`。
- **禁止** `git add -A` / `git add .`（仓库有 100+ 未跟踪产物）。
- 提交前 `git show --stat --oneline HEAD` 逐行核对。
- 推送：

```bash
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY git -c http.version=HTTP/1.1 push origin main > /tmp/push-b1.log 2>&1
echo "PUSH_EXIT=$?"
tail -3 /tmp/push-b1.log
```

（`echo $?` 必须与 `push` 同一次调用。失败再走 `-c http.proxy=http://127.0.0.1:7890`。）

- 推送后判 SHA（**不要**直接比两个命令替换，会「空=空」假报同步）：

```bash
h=$(git rev-parse --verify HEAD 2>/dev/null); rc1=$?
r=$(git rev-parse --verify origin/main 2>/dev/null); rc2=$?
if [ $rc1 -ne 0 ] || [ $rc2 -ne 0 ]; then echo "SHA 取不到（HEAD rc=$rc1 / origin-main rc=$rc2）"
elif [ "$h" = "$r" ]; then echo "已同步 $h"
else echo "未同步 HEAD=$h origin-main=$r"; fi
```

---

## 八、回报格式（10 项，缺项视为未完成）

1. `git log -3` + 自检六条命令的**原始输出**。
2. 交付 1 的范围清单（`domain.js` 逐函数：名字/行号/自由度/归属）+ 「是否只依赖 L0」的结论行。
3. `domain.js` 的**逐函数逐字节比对结果**：「N 个函数 / N 个真一致 / 差异 0」+ 比对方式。
4. `essay.js` 搬了哪几个函数、各自行号区间、正文是否逐字节一致。
5. `bind` 改造前后的 `core.js` diff（`git diff` 片段）。
6. **两段「故意红」的输出**（各含失败断言原文与行号）：① `bind` 退回 `Object.assign` → 正向用例红；
   ② 删掉 `set view` → 反向用例红；恢复后 **13 / 13**。
7. `index.html` 里**全部 `<script>` 标签**的实际行号与顺序（应为 7 个，含 17 / 34 两段内联），原样贴。
8. 版本 7 点 + SW `ASSETS` 三行的实测：`grep -c '?v=320'`（期望 4）、`grep -c "v320"`（期望 6）、`ASSETS` 三行原文。
9. 五模块 + 全量的汇总行（总数/绿/红/已知/用时/退出码），`--full` 从 `e2e-logs/full-b1.log` 读。
10. 四条防线的输出（含 `EXISTS` 行）+ 首屏冒烟两次结果 + `check-doc-anchors` 退出码。

---

## 九、止损

- 交付 1 的清单显示 `domain.js` 候选里**有依赖 `state` / DOM 的函数** → 剔除，不进本批，写进「本批不做」，**不要硬搬**。
- 单批超 **2 倍估时（8h）** → 停下汇报。
- `--full` 出现新红，**归因顺序固定**：
  1. 红在 `calendar` / `stats` / `notify` → **先怀疑 `domain.js` 搬错或加载顺序**（这三个是 L1 的主要调用方），
     再怀疑测试，最后才怀疑环境；
  2. 判「是否自己引入」：`git stash push -- index.html assets/ service-worker.js` 后单跑该脚本
     （**不要** stash `e2e/`，会把 `_boot.py` 带走，全批崩）；
  3. 再判是否计划内变更；
  4. 最后才考虑测试。
- 首屏白屏但**控制台无报错** → 优先查加载顺序（`render()` 读到未初始化的 `state`），
  按 §四交付 6 的四行 `<script>` 顺序逐行对齐；**不要**先怀疑 CSS。
- 回退：`git revert <本批 commit>`，整块退；**不要**边拆边改方案。

---

## 十、已核实数据（统筹实测 2026-12-10 15:14 @ `54d7341`；15:45 复核 @ `089ccdc`，产品文件未变）

| 对象 | 值 |
|---|---|
| `index.html` | 26,942 行 |
| `assets/core.js` | 626 行（`bind` 在 614，`Object.assign` 在 615） |
| 基础工具区 | 124–146（`const $` 在 124，`const uid` 在 146） |
| `mdSafeUrl` / `mdInline` / `mdRender` | 15,508 / 15,516 / 15,592 |
| `mdToolbarHtml` | 21,755 |
| `let state` / `window.LB.bind` | 1,608 / 1,621 |
| 末尾启动 | 26,934 `iconSpriteHtml()` → 26,935 `render()` → 26,936 `cloudInit()` → 26,937 `checkResetToken()` |
| 版本 7 点 | `?v=319` ×4（45 / 49 / 115 / 26917）+ `APP_VERSION` 370 + SW `CACHE` 3 / `VER` 5 |
| `test-core.mjs` / `test-merge.mjs` | 10 条 / 16 条 |
| 裸写（行首） | `view =` 17 · `state =` 11（+`let state` 1） |
| 全量基线 | 120 / 红 0 / 退出码 0，约 2,111.6s |
| 模块名 | 仅 14 个：admin calendar data essay habit med money move nav notify quit stats task weight |

**这些数字会因你的改动而漂移。写进回报或下一批提示词前，必须自己 `grep -n` 复测一次。**
