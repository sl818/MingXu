# 阶段 2 · 数据函数抽取 —— 执行方案（批 1 冻结稿）

> 生成时间：2026-12-09 22:05 ｜ 修订：22:10（按协调文档 §4.1 冻结稿重写接口契约）｜ 产品代码基线 `5d14945`，docs HEAD `78ef2ef`｜ 基线行号 `0e4cb4a`
> 状态：**批 1 交付 1，DI-35 形态已冻结**（协调文档 `PROMPT-阶段2-启动.md` §4.1，2026-12-09 22:00）。
> **本文所有 `index.html` 行号一律是「插入 `<script src="assets/core.js?v=318">` 之后」的值**
> （即原基线 ≥116 的行号 +1）。插入前的值见 `docs/PROMPT-阶段2-启动.md` §3.6 对照表。

---

## 1. 一页摘要

**做什么**：把三个纯数据函数从 `index.html` 的 IIFE 闭包里搬到 `assets/core.js`，用经典脚本 + 单一全局命名空间 `window.LB` 承载；`index.html` 保留同名绑定，调用点零改动。

**本批（批 1）只做地基**：方案冻结 + 空壳 + 测试骨架 + SW 离线修复 + 升 v318。**不搬任何函数，行为零变化**。

**核心结论（先看这一行）**：

> **必抽 3 个符号（三个主函数）/ 可注入 35 个 / 触发退路（>10 个）= 是。**
> 退路形态取 **DI-35**（协调文档 §4.1 已冻结）：`core.js` 只放三个主函数（约 560 行）+ `LB.bind(deps)`；35 个外部符号由 `index.html` 在 `let state = seedState();` 之后**一次性注入**。原启动文档预设的退路（只抽 `normalizeState` + `repairBackup`、舍 `mergeStates`）**经实测不成立**，理由见 §4.3。

**为什么不能只搬 3 个函数了事**：`normalizeState` 与 `repairBackup` 各自牵动 24 / 26 个自由变量，`mergeStates` 只牵动 5 个。真正「最容易搬」的是 `mergeStates`，不是顺序表里排第一的 `normalizeState`。批次顺序因此改为 `mergeStates` → `normalizeState` → `repairBackup`（协调文档 §五已定稿）。

---

## 2. 前置状态（2026-12-09 21:52 实测，非引用文档）

| 项 | 实测值 | 判定 |
|---|---|---|
| `git log -1 --oneline` | `5d14945 docs: 代理端口改为现场读取…` | ✅ 与期望一致 |
| `git status --porcelain -uno` | 0 行 | ✅ 无并行会话 |
| `assets/core.js` / `e2e/test-core.mjs` | 均不存在 | ✅ 纯新增 |
| `?v=317`（index.html） | 45 / 49 / 27418，共 3 条 | ✅ |
| `APP_VERSION = 'v317'` | 1 条（369） | ✅ |
| SW `CACHE` / `VER` | `:3` / `:5` 各 1 条 | ✅ |
| `--plan --full` 条数 | **119** | ✅ 工具未变 |
| 插入点 | 114 行 `input#import-file`、115 空行、116 `<script>`、117 `(function () {`、118 `'use strict';` | ✅ 抽验通过 |
| `normalizeState` 起止 | 1541–1663（123 行） | ✅ `Read` 抽验，函数尾 `}` 在 1663 |
| `mergeStates` 起止 | 2330–2594（265 行） | ✅ 抽验 |
| `repairBackup` 起止 | 24356–24527（172 行） | ✅ 抽验 |

四项硬信号全部正常，未触发停止条件。

> 自检时 HEAD = `5d14945`；其后统筹会话提交 `78ef2ef`（**仅 docs**，把 24/5/26 与 `mergeById`、`normalizeModules` 写回协调文档）。产品代码（`index.html` / `service-worker.js` / `assets/`）自检后零改动，上表数值仍然有效。

---

## 3. 接口契约（批 2 起照此写，批 1 只建壳）

### 3.1 `assets/core.js` 的形态

经典脚本（**非** ES module），整体是一个 IIFE，尾部挂 `window.LB`。批 1 只建壳：

```js
(function (w) {
  'use strict';
  /* 阶段 2：数据函数抽取。批 1 仅建立命名空间，函数仍在 index.html 内。 */
  w.LB = w.LB || {};
})(typeof window !== 'undefined' ? window : globalThis);
```

批 2 起在此基础上追加注入层与函数，最终对外形如 `window.LB = { bind, normalizeState, mergeStates, repairBackup }`。

两条契约（批 1 必须同时成立）：

1. 浏览器：`<script src="assets/core.js?v=318">` 执行后 `window.LB` 是对象；
2. node：`new Function('window', src)(fake)` 能在 `fake` 上挂出 `LB`，**不需要 DOM、不需要 `document`、不需要 `state`**。

幂等：同一份源码在同一个 fake 上执行两次，`fake.LB` 仍是同一个对象（`w.LB = w.LB || {}` 保证）。

### 3.2 注入契约（DI-35，照协调文档 §4.1 冻结稿）

**接口**：`core.js` 内部持有 `let DEPS = null;`，由 `LB.bind(deps)` 赋值。三个主函数**不接收依赖参数**，直接读 `DEPS.xxx`：

```js
// core.js（批 2 起）
let DEPS = null;
function bind(deps) { DEPS = deps; }
w.LB.bind = bind;
w.LB.normalizeState = function (data) {
  if (!DEPS) throw new Error('LB.bind(deps) 未调用：normalizeState');
  /* 正文照搬，唯一改动：外部符号前加 DEPS. —— DEPS.schedOf(...) / DEPS.uid() / DEPS.PRIO[...] */
  return Object.assign(DEPS.seedState(), data);
};
```

**未 bind 就调用必须立刻抛错，不许吞成默认值或 `undefined`**——静默降级会让「漏注入」表现为算错，而不是报错。

**`index.html` 绑定点**：紧跟 `let state = seedState();` 之后（插入后 `:1729` → bind 在 `:1730`），一次性注入 35 项（键名与 IIFE 内同名符号同一引用）：

```js
/* index.html:1730（插入后），全文只此一处 bind */
LB.bind({
  fmt: fmt, parseD: parseD, clamp: clamp, uid: uid,
  PRIO: PRIO, PRIO_MIGRATE: PRIO_MIGRATE, STATUS: STATUS, TAGS: TAGS,
  PINNED_IDS: PINNED_IDS, MODULE_KEYS: MODULE_KEYS, SCHEMA_VERSION: SCHEMA_VERSION,
  /* 14 个 normalize*、2 个 notifyLog*、isPlainObject / mergeById / mergeMoveModule、
     migrateState / ensureModules / seedState、schedOf / sanitizeNotifyPlan —— 全表见 §4.2 */
});
```

**包装函数**（`index.html` 内保留同名绑定，调用点零改动）：

```js
function normalizeState(data) { return LB.normalizeState(data); }
function mergeStates(remote, local) { return LB.mergeStates(remote, local); }
function repairBackup(data) { return LB.repairBackup(data); }
```

用函数声明而非 `const { … } = window.LB`：解构没有提升，位置一旦不在 IIFE 首位就会让更早的调用抛 TDZ；包装是声明，天然可提升，且保留 `name` / `length`。

**`let` 依赖一律用 getter 注入**：本次 35 项经实测为 **11 个 `const` + 24 个 `function` + 0 个 `let`**（逐项标注见 §4.2），本阶段无适用对象。契约仍须写明：批 2–4 若发现某依赖是会被重新赋值的 `let`（典型是 `state`），注入必须写成 `get state() { return state; }`——否则 bind 那一刻的值被冻结，之后 `index.html` 重新赋值就与 `core.js` 里的副本脱钩，**不报错，只算错**。

**绑定点三行证据**（行号均为插入 script 之后）：

| 事实 | 行号 | 说明 |
|---|---|---|
| 最后一个不可提升依赖 `const SCHEMA_VERSION` | `:1671` | 其余 `const` 均 < 300 行；`function` 声明全部提升，无位置约束 |
| `LB.bind(deps)` 执行点 | `:1730` | 紧跟 `let state = seedState();`（`:1729`）之后 |
| 最早运行时调用 `render();` | `:27437` | IIFE 顶层第一条执行语句 |

结论：**1671 < 1730 < 27437**，成立。

补充一条容易看错的：源码中最早出现调用的是 `normalizeState` 的 `:1719`，但它位于函数体内（加载 / 登录路径），**运行时才执行**；同类调用点 `:2113` / `:2184` / `:2238` / `:24577` 也都在函数体内。所以「源码行号早于 bind」不构成冲突，约束的是运行时。

为什么 bind 不放在 IIFE 顶部：`seedState()` 依赖 `SCHEMA_VERSION`（`:1671`，`const`，不可提升），bind 若早于它求值会 TDZ。这正是「最后一个不可提升依赖 < bind」这条证据的意义。

### 3.3 `e2e/test-core.mjs` 的取源契约

- `fs.readFileSync('assets/core.js', 'utf8')`，路径定死相对仓库根（`run_e2e` 的 `Popen` 用 `cwd=ROOT`）；
- **不用** `import.meta.url`（单跑与 run_e2e 的 cwd 假设不一致）；
- 用 `new Function('window', src)(fake)` 执行，**不 import**（core.js 不是模块）；
- 批 1 两条用例：`fake.LB` 是非 null 对象；重复执行后 `fake.LB === first`（用 `strictEqual`）。

---

## 4. 依赖闭包表（本方案的核心）

### 4.1 三个主函数的直接依赖（自由变量口径，机械校验过）

**计数口径**（与协调文档 §3.2 一致）：只数函数体内**直接出现的自由变量**——不含内建（`Math` / `String` / `Number` / `Array` / `isFinite` / `parseInt` / `Date` / `Object`），不含属性名（`x.foo` 的 `foo`、`{ key: v }` 的 `key`）、不含字符串字面量、不含函数体内的局部变量与参数。

核法：先用正则从 IIFE 顶级声明里取「function / const / let」名单，再对三个函数区间做标识符交叉匹配，最后人工剔除误报（`'notify'` 字符串、`notifyPlan:` 属性键、`view:` 属性键、`money:` 属性键、`notifyLog:` 属性键、函数自身名）。结果与逐行阅读一致。

| 主函数 | 插入后行号 | 直接自由变量 | 个数 |
|---|---|---|---|
| `mergeStates` | 2331–2595 | `isPlainObject` `mergeById` `MODULE_KEYS` `mergeMoveModule` `notifyLogMerge` | **5** |
| `normalizeState` | 1542–1664 | `schedOf` `sanitizeNotifyPlan` `parseD` `uid` `PRIO` `PRIO_MIGRATE` `normalizeWeightRecord` `normalizeEssayRecord` `normalizeBodyProfile` `normalizeChecks` `isPlainObject` `normalizeMoods` `normalizeCravings` `normalizeSkips` `normalizePacks` `normalizeNotices` `normalizeCardOrder` `normalizeMoney` `normalizeNavOrder` `normalizeCountdowns` `notifyLogNorm` `migrateState` `ensureModules` `seedState` | **24** |
| `repairBackup` | 24357–24528 | `uid` `fmt` `parseD` `clamp` `PINNED_IDS` `schedOf` `sanitizeNotifyPlan` `STATUS` `TAGS` `PRIO` `PRIO_MIGRATE` `normalizeWeightRecord` `normalizeEssayRecord` `normalizeBodyProfile` `normalizeChecks` `normalizeMoods` `normalizeModules` `SCHEMA_VERSION` `normalizeCravings` `normalizePacks` `normalizeNotices` `notifyLogNorm` `normalizeCountdowns` `normalizeCardOrder` `normalizeMoney` `normalizeNavOrder` | **26** |

三个主函数自身依赖的**内部辅助**（`mergeByDay`、`fixId`、`has`、`list`、`obj`、`dateStr`）都定义在函数体内，随函数体一起搬走，不占注入面。

`mergeStates` 的 5 个里**不含** `notifyLogLater` / `notifyLogNorm`——它们是 `notifyLogMerge` 的下游，而 `notifyLogMerge` 本身留在 IIFE，只注入它即可。

### 4.2 并发合并后的注入面（去重 35 项，含声明方式）

| # | 类别 | 符号（声明方式 @ 插入后行号） | 数量 |
|---|---|---|---|
| 1 | 工具 | `fmt`（const `:127`）`parseD`（const `:128`）`clamp`（const `:138`）`uid`（const `:146`） | 4 |
| 2 | 常量 | `TAGS`（const `:169`）`PRIO`（const `:173`）`PRIO_MIGRATE`（const `:174`）`STATUS`（const `:183`）`PINNED_IDS`（const `:187`）`MODULE_KEYS`（const `:247`）`SCHEMA_VERSION`（const `:1671`） | 7 |
| 3 | 数据归一化（留在 IIFE） | `normalizeBodyProfile`（fn `:597`）`normalizeWeightRecord`（fn `:613`）`normalizeEssayRecord`（fn `:649`）`normalizeChecks`（fn `:1237`）`normalizeSkips`（fn `:1260`）`normalizeCravings`（fn `:1277`）`normalizePacks`（fn `:1304`）`normalizeMoods`（fn `:1330`）`normalizeNotices`（fn `:1437`）`normalizeCountdowns`（fn `:1496`）`normalizeModules`（fn `:1148`）`normalizeCardOrder`（fn `:7157`）`normalizeMoney`（fn `:13067`）`normalizeNavOrder`（fn `:18686`） | 14 |
| 4 | 通知 | `notifyLogNorm`（fn `:5775`）`notifyLogMerge`（fn `:5803`） | 2 |
| 5 | 合并专用 | `isPlainObject`（fn `:667`）`mergeMoveModule`（fn `:2287`）`mergeById`（fn `:13050`） | 3 |
| 6 | 状态入口 | `seedState`（fn `:377`）`ensureModules`（fn `:1173`）`migrateState`（fn `:1673`） | 3 |
| 7 | 排程 / 通知计划 | `schedOf`（fn `:15358`）`sanitizeNotifyPlan`（fn `:15407`） | 2 |
| — | **合计** | **const 11 + function 24 + let 0** | **35** |

**`let` 数量为 0**：本阶段不需要 getter 注入，但契约保留（见 §3.2）——批 2–4 若引入 `let` 依赖（如 `state`），必须子 getter，否则值被冻结。

### 4.3 结论行与退路判定

> **必抽 3 个符号 / 可注入 35 个 / 触发退路 = 是（35 ≫ 10）。**

**原预设退路不成立的理由**：启动文档 §九 写的是「必要时只抽 `normalizeState` + `repairBackup`，`mergeStates` 留给阶段 3」。实测三个函数的依赖数是 24 / 26 / **5**，`mergeStates` 恰恰是依赖最少、最好搬的一个。按该退路执行，等于「砍掉最容易的、硬扛两个最难的」，方向相反。

**退路形态（DI-35，协调文档 §4.1 已于 2026-12-09 22:00 冻结）**：

1. **只搬 3 个主函数**，35 个依赖由 `LB.bind(deps)` 一次性注入，不搬任何叶子函数。`core.js` 约 560 行，`index.html` 只增一处 bind + 三个包装函数。
2. 符合批 1 提示词 §交付 1 的原始指导——「能注入就不搬，缩小改动面」。
3. 代价：注入表 35 项，漏一项 = 运行时 `DEPS.xxx` 为 `undefined`（`TypeError` 或算出错值）。两道对策：① 未 bind 就调用立刻抛错（§3.2）；② 批 2 起加「缺键必须报错」断言（§6.3）。

### 4.4 两处实测更正（协调文档 §3.2 已收录）

1. `mergeById`（`:13050`）是 `mergeStates` 的第 5 个依赖，**旧六符号表漏了它**。只按旧表建注入名单，`mergeStates` 的「清债」分支会在运行期抛 `TypeError`。
2. `repairBackup` 依赖 `normalizeModules`（`:1148`），**不是** `ensureModules`（`:1173`）。导入旧备份不走 `migrateState`，两者是独立入口；用错会让导入旧备份丢模块配置。

---

## 5. 三条硬约束（违反即回退）

1. **不用 ES module**：不加 `type="module"`、不用 `import/export`、不引入构建工具与 npm 依赖。三个 `<script>` 靠执行顺序，`file://` 直接打开是既有用法（大量 e2e 依赖）。
2. **`index.html` 内保留同名绑定**：抽走函数后必须存在同名可调用符号（`function normalizeState(data){…}` 薄包装），**不许改任何调用点写法**。
3. **行为逐字节等价**：不接受「逻辑一样」的口头保证。批 2–4 每搬一个函数，`node --test` 必须有「正常 / 空值」用例，并从 `test-merge.mjs` 现有断言迁移「旧备份缺字段 / 多设备冲突」两类。

---

## 6. 执行批次

| 批 | 内容 | 自验 |
|---|---|---|
| **1（本批）** | 方案 + `core.js` 空壳 + `test-core.mjs` 骨架 + SW 预缓存 + `ignoreSearch` + 升 v318 | `node --test` 绿 2 条；离线三断言；`--full` **120 / 118 / 0 / 2** |
| 2 | 抽 **`mergeStates`**（5 依赖注入）+ 改 `test-merge.mjs` 取源 + 用例 | `test-merge.mjs` 15/15；`--module data` 绿 |
| 3 | 抽 **`normalizeState`**（24 依赖注入）+ 用例 | `node --test` 绿；`--module habit --module quit --module calendar` 绿 |
| 4 | 抽 `repairBackup`（26 依赖注入）+ 用例 | `node --test` 绿；`--module data` 绿 |
| 5 | 收尾：CHANGE-MAP 一行 + 交接 + `gen_ai_context.py` + 文档口径回填 | `--full` 仍 **120 / 118 / 0 / 2** |

### 6.1 批次顺序（已定，协调文档 §五）

按依赖数单调递增：**批 2 `mergeStates`(5) → 批 3 `normalizeState`(24) → 批 4 `repairBackup`(26)**。

理由：注入机制在批 2 以最小面（5 项）建立并验证，批 3/4 只是往同一张表加键；`mergeStates` 另有 `test-merge.mjs` 的 15 条断言兜底，是三个函数里验证强度最高的，先搬它错得最快也最响。

### 6.2 `test-merge.mjs` 的改法（批 2）

现文件用 `fs.readFileSync('index.html')` + `extractFunction` 抠源码。批 2 改为：`mergeStates` 从 `assets/core.js` 抠，它的 5 个依赖仍从 `index.html` 抠（都还在原位），装配后 `LB.bind(deps)` 再调用。**只改取源与装配，不改任何断言语义。**

### 6.3 批 2 起的第一条断言（防止注入表漏键）

`test-core.mjs` 加一条：**未 bind 就调用主函数，必须抛错**；再用「缺键的 deps」调用，必须抛出可识别错误，不得静默返回错值。注入表完整性由此从「靠人眼」变成「靠测试」。

---

## 7. 验收（批 1，逐条贴命令与输出）

1. `node --test e2e/test-core.mjs` → 2 条通过
2. `node e2e/test-core.mjs` → 退出码 0
3. 在线：控制台无报错，`window.LB` 为对象，页面与改前一致
4. 离线：断网刷新 → 有样式完整渲染 + `window.LB` 存在 + 无报错（附改前对照）
5. `grep -n "v317" index.html service-worker.js` → 只剩 4 条历史注释
6. `grep -n "core.js" service-worker.js` → ASSETS 含 `'./assets/core.js?v=' + VER`
7. `grep -n "ignoreSearch" service-worker.js` → 1 处（静态分支）
8. `python e2e/check-doc-anchors.py` 通过
9. `--full --jobs 2 --retry` → 总数 120 / 绿 118 / 红 0 / 已知 2 / 退出码 0（解释器用 `envs/default` 绝对路径，输出重定向到文件）
10. `git status --porcelain -- <5 个路径>` → 2 个 ` M` + 3 个 `??`

---

## 8. 红线

1. **批 1 不搬函数**：`normalizeState` / `mergeStates` / `repairBackup` 仍在 `index.html` 原地。想「顺手搬一个」就停——那是批 2。
2. 不改 `test-merge.mjs`（批 2）；不改任何 e2e 断言。
3. 不用 `type="module"`、不加 npm 依赖、不引入构建工具。
4. SW 只改静态分支的匹配（`:83` → `ignoreSearch`）；导航分支 65–79、通知分支、activate 清理都不碰。
5. 不改 `index.html` 文件名与目录结构；**批 1 不重算 AI-CONTEXT**（批 5 统一跑）。
6. 不上线、不出包、不推 CDN。
7. 提交只 `git add <具体文件>`，禁 `-A` / `.`。
8. **版本 4 类 6 处必须同步**——见 §9 第 1 条，这不是纪律而是正确性前提。
9. **`LB.bind` 未调用时必须抛错**：core.js 不得为 `DEPS` 提供任何默认值或空对象兜底，否则「漏注入」会静默算错。

---

## 9. 已知坑

1. **`ignoreSearch` 上线后，`?v=` 不再具备自我失效能力。** 改前预缓存键是 `?v=v318`、请求是 `?v=318`，永远 miss，线上永远走网络，用户总能拿到最新资源（慢但正确）；改后缓存命中，走缓存优先。于是「版本 4 类 6 处同步 bump」从**纪律**升级为**正确性前提**：漏 bump 会让用户长期看旧样式，且无报错、无 404、无法自愈，排查成本远高于现在。`ignoreSearch` 与「6 处同步」必须同时成立，缺一个就是「命中旧资源且永不自愈」。
2. 预缓存键拼的是 `'./assets/app.css?v=' + VER` → `?v=v318`（双 v），与 HTML 的 `?v=318` 不相等。这正是旧代码永远 miss 的根因；`ignoreSearch` 后两者都能命中，**不要顺手去「修正」这个双 v**——改了会让已缓存的旧键失效一次，且对行为无收益。
3. `repairBackup` 的契约是「不认识的顶层键原样带过」（24522–24526），搬运时这段兜底循环必须原样保留；删掉它会让导入备份静默丢新字段。
4. `normalizeState` 末尾是 `Object.assign(seedState(), data)`——`seedState` 是**函数**不是常量，注入表必须传引用，不能传 `seedState()` 的求值结果。
5. `mergeStates` 第一行两个守卫（`!remote` / `!local` 直接返回对侧）是「一端为空」的语义，搬运时不能合并成一行。
6. 页面顺序：`core.js` 必须在主 `<script>` **之前**加载（`index.html:115` 插入），否则 IIFE 里的 `LB.xxx` 是 `undefined`，整站白屏。
7. **bind 位置不能提前到 `SCHEMA_VERSION` 之前**：`:1671` 是 `const`，`seedState()` 与 bind 的 deps 字面量都依赖它；提前求值会抛 TDZ。§3.2 的三行证据就是为这条服务，改绑定点要重新验一次。
8. **`let` 依赖若直接传值（不用 getter），绑定那刻的值会被冻结**。表现为「改了一个设置，只有刷新前生效，重开又变回去」，不报错。本阶段 35 项无 `let`，但批 2–4 若新增依赖必须先判声明方式。

---

## 10. 止损

- 单批超 2 倍估时 → 停下汇报，不硬推。
- 抽某函数时若发现依赖数比本表多 3 个以上 → 停，回来重算闭包表（说明我漏读了分支）。
- 离线验证改完仍失败：先查旧 SW 是否还在控制（需 `skipWaiting` + 关掉全部标签重开），再查 ASSETS 是否真的装上；**不要**改成 `addAll` 或删缓存逻辑来绕。
- `--full` 出现非预期红：`git stash push -- index.html assets/ service-worker.js`（**不要** stash `e2e/`，会把 `_boot.py` 带走），单跑该脚本判定是否自己引入。
- `core.js` 在 node 里跑不起来：先改骨架契约，不要改测试迁就——契约错了后面三批全歪。

---

## 11. 冻结状态

**本文件是阶段 2 唯一审批点，相关口径已定稿：**

| 项 | 结论 | 依据 |
|---|---|---|
| 依赖表口径 | 自由变量（不含内建 / 属性名 / 字面量 / 局部变量） | 协调文档 §3.2 |
| 三个函数依赖数 | `normalizeState` 24 / `mergeStates` 5（含 `mergeById`）/ `repairBackup` 26（用 `normalizeModules`） | 逐行阅读 + 机械交叉校验 |
| 注入形态 | DI-35：`LB.bind(deps)` + 包装函数 + `let` 用 getter | 协调文档 §4.1（22:00 冻结） |
| 批次顺序 | `mergeStates`(5) → `normalizeState`(24) → `repairBackup`(26) | 协调文档 §五 |

本文件不再向用户提新的选择题；执行交付 2–5 时若与上述任一项冲突，**停下汇报**，不得自行改口径。
