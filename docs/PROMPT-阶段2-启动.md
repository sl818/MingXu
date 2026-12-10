# 阶段 2 启动提示词 · 数据函数抽取

> 用法：新会话第一条消息直接读本文件（或整段粘贴）。本文件是**启动与红线**，
> 方案文档由执行会话自己写（`docs/PLAN-阶段2-数据函数抽取.md`），两者不重叠。
> 生成时间：2026-12-09 20:35 ｜ 末次校订：2026-12-09 22:05 ｜ 阶段 1 已完结并推送。
> **行号基线统一取 `0e4cb4a`**（插入 script 之前）；本文不再并列其它提交号，避免查账打架。

---

## 一、任务与角色

**【任务】** 明序（晚风 Todo）· 阶段 2：数据函数抽取 —— 你是本阶段的全程统筹者。

你要统筹全程（分批、每批自验、批间停等用户确认），不是一次做完。

【设计来源（已核实，不必再翻）】
`_preview-e2e-plan-2026-12-08.html`「会话切分」表第 D 行：

```
阶段 2 = 先抽 3 个数据函数 + node --test
产出   = assets/core.js · e2e/test-core.mjs · 工具链同步
```

即：只抽 `normalizeState` / `mergeStates` / `repairBackup` 三个纯数据函数，
**不是** ES 模块化重构，也**不是**按模块拆（那是阶段 3，另开会话）。

---

## 二、开始前必须读的四份（约 15 分钟）

1. `docs/HANDOFF-2026-12-09-阶段1-影响面计算器.md` —— §4 四条口径、§5 七条遗留
2. `docs/CHANGE-MAP.md` 最后一行 —— 阶段 1 的边界
3. `docs/PLAN-阶段1-影响面计算器.md` §7 与 §13 —— 验收口径怎么写才不落空
4. 本文件第三节「已核实现状」—— 别人替你查过，直接用，但要亲自抽验一两处

---

## 三、已核实现状（2026-12-09 20:50 实测，行号以基线 `0e4cb4a` 为准）

> ★ 阶段 2 已于 2026-12-10 完成：三函数已迁至 `assets/core.js`。本节行号为**抽取前基线**，
> 仅作追溯；现行行号见 `docs/AI-CONTEXT.md`。

### 3.1 三个函数都在同一个 IIFE 内

`index.html` 第 116 行 `<script>`、117 行 `(function () {`、118 行 `'use strict';`——
三个函数都是**闭包内**的，不是全局：

| 函数 | 位置 | 行数 |
|---|---|---|
| `normalizeState` | `index.html:1541–1663` | 123 |
| `mergeStates` | `index.html:2330–2594` | 265 |
| `repairBackup` | `index.html:24356–24527` | 172 |

合计约 **560 行**（大括号配平计数，不含注释行单列）。

### 3.2 依赖闭包才是本阶段的真正难点

**计数口径：只数函数体内直接出现的自由变量**——不含 `Math` / `String` / `Number` / `Array` 等内建，
不含属性名（`x.foo` 的 `foo`），不含函数内的局部变量与参数。按此口径实测（2026-12-09 22:00）：

| 函数 | 直接依赖数 |
|---|---|
| `normalizeState` | **24** |
| `mergeStates` | **5** |
| `repairBackup` | **26** |

`mergeStates` 的 5 个（**不含** `notifyLogLater` / `notifyLogNorm`——那两个是 `notifyLogMerge` 的依赖，
而 `notifyLogMerge` 本身留在 IIFE 内，只需注入它，不必连带注入它的下游）：

| 符号 | 类型 | 位置 |
|---|---|---|
| `MODULE_KEYS` | const | `index.html:246` |
| `isPlainObject` | function | `index.html:666` |
| `mergeMoveModule` | function | `index.html:2286` |
| `notifyLogMerge` | function | `index.html:5802` |
| `mergeById` | function | `index.html:13049` |

两条已核实的更正（批 1 执行会话实测，统筹复核通过）：

- **旧六符号表漏了 `mergeById`**（`mergeStates` 的第 5 个依赖，「按 id 合并」分支用它）。
  照旧表建注入名单，该分支会在运行期抛 `TypeError`。
- **`repairBackup` 依赖的是 `normalizeModules`（`:1147`），不是 `ensureModules`（`:1172`）**。
  导入旧备份不走 `migrateState`，两者是独立入口；用错会让导入旧备份丢模块配置。

已核：`repairBackup` 不调用 `normalizeState`（两者可独立抽）。

### 3.3 `e2e/test-merge.mjs` 靠从 index.html 抠源码

它用 `fs.readFileSync('index.html')` + `extractFunction(html, 'mergeStates')`
把源码抠出来用 `new Function` 执行，同时还抠 `isPlainObject` / `mergeMoveModule` /
`MODULE_KEYS` / `notifyLog*`（该文件共 17 处引用这三个函数名）。
**抽走函数后它必崩** → 必须同步改成读 `assets/core.js`。这是本阶段唯一允许的测试改动，
且只改「取源路径」，不改用例语义。

### 3.4 其它五个已核实的坑

| 坑 | 事实 | 后果 |
|---|---|---|
| SW 预缓存清单 | `service-worker.js:6–19` 的 `ASSETS` 只有 `./index.html` + `home.html` + `manifest.json` + 两个 css + 图标 | 不加 `'./assets/core.js?v=' + VER` → **离线取不到 core.js** |
| **SW 缓存键不匹配** | SW 用 `'./assets/app.css?v=' + VER`（拼出 `?v=v318`），HTML 写的是 `?v=318`；而 `caches.match(request)`（`service-worker.js:83`）**默认不忽略 query** | 两者 URL 不相等 → 静态资源离线命中不了缓存。今天只表现为「离线无样式」（JS 全内联），但 `core.js` 承载函数后就是 **`normalizeState is not a function` → 白屏**。批 1 必须改为 `caches.match(request, { ignoreSearch: true })` 并做离线验证 |
| 版本号 4 类 7 处 | `?v=` ×4（`index.html:45/49/115/26917`）/ `APP_VERSION`(:370) / SW `CACHE`(:3) / SW `VER`(:5) | v318 → **v319**，漏一处则客户端拿旧缓存。**v318 起 `core.js` 也带 `?v=`，故 7 处**。注意：`index.html:2607/2931/2946/3016` 的 `v317` 是历史注释，**不许动** |
| `--full` 收录规则 | 只收 `verify-` / `test-` / `regression-` 前缀的脚本 | 产物必须叫 **`e2e/test-core.mjs`**；计划稿写的 `core.test.mjs` **永不进 `--full`** |
| 影响面工具 | `tools/impact.py` 的 `FRONT_PATHS` 含 `assets/` | 新文件自动纳入影响面分析，改完先跑它 |

### 3.5 规模基线

`index.html` 27,443 行；`^\s*function 名(` 形式的声明 **807 处**（注意：旧文档里的
「863」是另一种口径/更早版本，勿直接引用）。**147 个 `.py` + `e2e/test-merge.mjs`**
（合计 148 个脚本）直接引用 `index.html`
（旧说法「174」指的是依赖登录弹窗的脚本数，不是引用 index.html 的数量）。

### 3.6 行号口径与 AI-CONTEXT

**所有行号以基线 `0e4cb4a`（插入 script 之前）为准。** 批 1 在 `index.html:115` 插入一行
`<script src="assets/core.js?v=318"></script>` 之后，**所有 ≥116 的行号统一 +1**：

| 对象 | 插入前 | 插入后 |
|---|---|---|
| `normalizeState` / `mergeStates` / `repairBackup` | 1541 / 2330 / 24356 | 1542 / 2331 / 24357 |
| `MODULE_KEYS` / `isPlainObject` / `mergeMoveModule` | 246 / 666 / 2286 | 247 / 667 / 2287 |
| `notifyLogLater` / `Norm` / `Merge` | 5768 / 5774 / 5802 | 5769 / 5775 / 5803 |
| `APP_VERSION` | 369 | 370 |
| `?v=` 三条（45 / 49 / 27418） | 45 / 49 / 27418 | 45 / 49 / 27419 |
| 历史注释（2607 / 2931 / 2946 / 3016） | — | 各 +1，内容不许动 |

- **批 1 不重算** `docs/AI-CONTEXT.md` 与 `docs/AI-CONTEXT-FUNCS.md`；
- **批 5 收尾时统一跑** `python tools/gen_ai_context.py` 重新生成（行数变动 > 500 才需要，
  本次约 560 行会跨过阈值），并在交接里记录生成前后的行数；
- 交付 4 的版本位置**不要用行号描述**，用内容锚点（`grep -n "APP_VERSION = 'v317'"`），
  因为「先插 script 还是先 bump」会改变行号。

### 3.7 `ignoreSearch` 上线后的副作用（务必写进 PLAN 的「已知坑」）

改前：预缓存键是 `?v=v318`、请求是 `?v=318`，永远 miss → 线上**永远走网络**，
所以用户总能拿到最新样式（代价是慢，且有 HTTP 缓存头参与）。
改后：命中缓存 → 线上改走**缓存优先**。

于是「发版必须同步 bump SW 的 `CACHE` / `VER`」从一条纪律**升级为正确性前提**：
漏 bump 就是用户长期看旧样式，没有报错、没有 404，排查成本远高于现在。
所以 §八 红线里的「版本 7 处」不是形式主义——它是 `ignoreSearch` 的配套条件，
两者必须同时成立，缺一个就会出现「缓存命中旧资源且永不自愈」。

---

## 四、三条硬约束（违反即回退）

1. **不用 ES module**：不加 `type="module"`。现有 3 个 `<script>` 是经典脚本、靠执行顺序，
   且 `file://` 直接打开是既有用法（大量 e2e 依赖）。用「经典脚本 + 单一全局命名空间」，
   例如 `core.js` 尾部 `window.LB = { bind, normalizeState, mergeStates, repairBackup }`。
2. **`index.html` 内保留同名绑定**，使全部既有调用点零改动，**不许**改调用方写法。
   两种写法都合法，**本阶段采用包装函数**（2026-12-09 22:00 定）：
   ```js
   function normalizeState(data) { return LB.normalizeState(data); }
   ```
   理由：`const { … } = window.LB` 没有提升，解构位置一旦不在 IIFE 首位，任何更早的调用
   都会抛 TDZ；包装是函数声明，天然可提升，解除这个隐含的位置约束，且保留 `name` / `length`。
   若改用解构，则**必须**放在 IIFE 顶部（`'use strict';` 之后），并且不得在它之前执行任何代码。
3. **行为逐字节等价**：不接受「逻辑一样」的口头保证，要有 `node --test` 用例覆盖
   正常 / 空值 / 旧备份缺字段 / 多设备冲突四类；用例可从 `test-merge.mjs` 现有断言迁移。

### 4.1 注入形态：DI-35（2026-12-09 22:00 冻结）

只搬三个主函数（约 560 行），**35 个依赖由 `index.html` 一次性注入，`core.js` 不搬任何叶子函数**。
这是「能注入就不搬，缩小改动面」的直接落地。

- **接口**：`core.js` 内部持有一个依赖对象，由 `LB.bind(deps)` 赋值；未 bind 就调用 = 立刻报错，
  不许吞成默认值。
- **依赖表口径**：函数体内直接出现的自由变量（不含内建 / 属性名 / 局部变量），每个符号必须标注
  声明方式（`const` / `function` / `let`）。**`let` 一律用 getter 注入**（`get state() { return state; }`），
  否则绑定那一刻的值会被冻结，之后 index.html 重新赋值就与 core.js 里的副本脱钩——不报错，只算错。
- **绑定点要有证据**：必须给出「最后一个不可提升依赖的行号 < bind 行号 < 最早调用行号」三行事实。
  实测参考：`SCHEMA_VERSION` 是 `const`（`:1670`）；`mergeById` 是函数声明（`:13049`，可提升）；
  三函数所有调用点（1718 / 2112 / 2183 / 2237 / 24576）均在函数体内；IIFE 顶层真正执行的是
  `:27437` 起的 `render(); cloudInit(); checkResetToken();`。建议 bind 固定在 `let state = seedState();`
  （`:1728`）之后。

---

## 五、执行批次（每批自验，批间停等确认）

| 批 | 内容 | 验收 |
|---|---|---|
| 1 | 方案文档 + 依赖闭包分析 + 建 `assets/core.js`（只放命名空间骨架，行为零变化）+ `e2e/test-core.mjs` 骨架 + SW 预缓存 + **SW 匹配改 `ignoreSearch` 并做离线验证** + 版本升 v318 | `node --test e2e/test-core.mjs` 能跑；断网刷新页面完整、`window.LB` 存在；`--full --jobs 2 --retry` **总数 120 / 绿 118 / 红 0 / 已知 2**（新增 `test-core.mjs` 使总数 119→120，绿数从 117 变 118，**不是回归**） |
| 2 | 抽 **`mergeStates`**（依赖最少：5 个）+ 改 `test-merge.mjs` 读 core.js + 用例 | `test-merge.mjs` 15/15；`--module data` 绿 |
| 3 | 抽 **`normalizeState`**（24 个依赖）+ 用例 | `node --test` 绿；habit / quit / calendar **三个模块分别跑**（`--module` 每次只能给一个）绿 |
| 4 | 抽 `repairBackup`（26 个依赖）+ 用例 | `node --test` 绿；`--module data` 绿 |
| 5 | 收尾：`CHANGE-MAP` 一行 + 交接 + `--quick` 绿 14 + `gen_ai_context.py` 重算 + **版本 7 点同步升 v319** + 文档口径回填 | 见第十节（完成后回报五问）；`--full` 对比基线仍为 **120 / 118 / 0 / 2** |

- 批 1 与批 5 必须跑 `--full --jobs 2 --retry`（约 34 分钟）；中间批跑相关模块，
  但**每批都要跑 `node --test e2e/test-core.mjs`**。
- 每批落盘后立刻单独 commit（`git add <具体文件>`，禁 `-A` / `.`）。
- ⚠ **`--module` 每次只能给一个**：`run_e2e.py` 里它是普通参数（非 `action='append'`），
  写 `--module habit --module quit` 时**只跑 `quit`**（2026-12-10 实测 `--plan` 只剩 `[模块:quit]`）。
  要跑多个模块就分多次调用——否则验收看起来绿的，实际漏了两个模块。
- **`tools/impact.py` 在批 2–4 期间不可用**：`e2e/contracts.json`（head `1fc38f6`）与
  `docs/PHP-CALLS.md`（head `68c6d0f`）自批 1 改产品文件后即过期，工具按设计**不自动重建**。
  替代做法：`grep -rn "<符号名>" e2e/*.py e2e/*.mjs` 得手工清单，并在回报里**贴命令与结果**
  （不接受「已 grep」这种自报）；**批 5 统一跑** `python tools/gen_contracts.py` +
  `python tools/gen_ai_context.py` 重建，并在交接记录重建前后的行数。
- ⚠ **改动清单不要手工列**：批 2 曾按提示词里写死的「5 个文件」核对，实际提交是 5 个但组成不同
  （`service-worker.js` 未改、`check-doc-anchors.py` 改了）。从批 3 起，验收改为
  **`git show --stat --oneline HEAD` 逐行核对**：出现在提交里但不在计划内的文件，必须给出理由。
- **顺序按依赖数从小到大**（5 → 24 → 26），让注入机制先在最小面上建起来；`mergeStates` 另有
  `test-merge.mjs` 的 15 条断言兜底，是三个函数里验证强度最高的一个，先搬它错得最快也最响。

### 5.1 批 1 的审批点与核对命令（本阶段唯一一次单审批点）

**只保留一个审批点：交付 1 的方案文档**（含依赖闭包结论）。第一步的现状核对降级为自检——
贴出结果，无异常直接进交付 1，不必等确认。只有下面四种情况需要停下报告：

1. `git status --porcelain -uno` 非空（可能有并行会话在工作）；
2. `--full` 条数不是 119（工具或环境已变）；
3. `assets/core.js` 或 `e2e/test-core.mjs` 已存在（不是纯新增）；
4. 版本不是 v317（可能已被别的会话 bump 过）。

**核对命令（照抄，别自创）**：

```bash
# 全量条数：当前 119；加 test-core.mjs 后应为 120
python tools/run_e2e.py --plan --full 2>/dev/null | grep -cE '\.(py|mjs|php)$'

# 只核这 5 个文件的改动状态（本批所有改动都应在这 5 个路径里）
git status --porcelain -- index.html service-worker.js assets/core.js \
    e2e/test-core.mjs "docs/PLAN-阶段2-数据函数抽取.md"
```

- ⚠ **不要用 `wc -l` 数条数**：实测 `--plan --full` 输出 **137 行** =
  2 行头（`PHP=` / `PY=`）+ 8 个组标题 + 若干空行 + 119 条命令。
- ⚠ **不要裸用 `git status --porcelain`**：当前有 **101 行未跟踪杂物**
  （`.preview-shots/`、`docs/images/*.png`、`产品页/`、`_shots/`、`deploy-v248/` …），
  目标的那 5 条会被埋掉，没法判断。
- ⚠ **不要用 `git diff --stat` 验收新增文件**：它只统计已跟踪文件，`assets/core.js` 等
  三个新文件根本不会出现。

**交付 1 的硬指标**：依赖闭包表必须给出**结论行**——「必抽 N 个符号 / 可注入 M 个 /
是否触发退路（>10 个）」。只给符号清单不给结论，视为方案未完成，不进交付 2。

**交付 2 的测试规模**：`e2e/test-core.mjs` 首批 **2 条用例**（`fake.LB` 是对象、`fake.LB !== null`）；
批 2 起每个函数至少「正常 / 空值」各一条，抽完三个函数应 **≥ 6 条**。完成后报实际条数。
`node:test` 输出是 TAP，run_e2e 的计数列会显示 `—`（它只认 `PASS x/y` 与 `x/y 通过`），
**这是正常的**，判红仍靠退出码。

---

## 六、复核与测量纪律（阶段 1 用血换的）

1. **不接受自报数字**：任何「绿了 / 降了」都要贴命令与输出；抽查要独立实现，不自证。
2. **字面量统计必须带右边界**：`.btn` 会命中 `.btn-row`、`.on` 会命中 `pg.on(`
   —— 阶段 1 因此造过 102 条假漏跑。
3. **不为指标好看调阈值**：指标与实现冲突时，先判断「指标是否可达」，写清数学理由再改判据。
4. **归因要有证据链**：「哪个键 + 哪个脚本的哪一行」；缺此只能写「未查」，不许写「已查明」。
5. 改完 `index.html` 先跑 `python tools/impact.py`，按它给的脚本清单安排验证。

---

## 七、上下文纪律

- `index.html` 27,443 行 / 1.4MB：**禁止整体读**，用 `impact.py` 或 `grep -n` 定位 + 定点 Read。
- `--full` 输出只看汇总与红行（日志落 `e2e-logs/`）。
- 报错只读最后 20 行 + 失败断言行。
- 上下文告急 → 立刻写半成品交接（已完成批、待办批、已知偏差）。

---

## 八、红线

1. 本阶段**要改产品代码**（与阶段 1 相反）：每次改 `index.html` / `assets/` 必 bump **4 类 7 处**
   （v317 → v318）+ SW 预缓存；**上线与出包不主动做**，等用户明确指令。
   ⚠ 批 1 上了 `ignoreSearch` 之后，版本同步从「纪律」变成「正确性前提」——漏 bump =
   用户长期看旧样式且永不自愈（见 §3.7）。
   **★ 阶段 2 例外（2026-12-10 定）**：本阶段不部署，线上仍是 v317，中间版本没有客户端接收者。
   故**版本号只在两处动**：批 1 已升 v318；批 5 收尾统一升 v319，同时同步 **7 个点**
   （index 45 / 49 / 115 / 27419 / 370 + SW `CACHE` / `VER`），并全量重跑确认 120 / 118 / 0 / 2。
   **批 2 / 3 / 4 一律不动版本号**——每多一次 bump 就多 7 个同步点、多一个「半同步」窗口。
   例外前提是「不部署」；若中途要上线验证，此例外作废，恢复每批 bump。
2. 不改任何 e2e 断言。**已授权例外见下**（不再写死条数，新增须统筹书面同意），
   都限定「只改取源 / 常量，不改用例语义」，并且必须在交接里写明理由：
   - `test-merge.mjs` 的取源路径（`index.html` → `assets/core.js`）；
   - `verify-notify-center.py` 的两处静态假设：取源改为「`index.html` + `assets/core.js` 联合」、
     `?v=` 计数由 3 改 4。理由：v318 新增 `<script src="assets/core.js?v=318">` 是第 4 处；
     且批 2/3/4 把三函数搬走后，该脚本 174–176 行的「函数体内有某字符串」断言会逐批转红，
     一次改完优于分三批各红一次。（2026-12-09 批 1 实测：该红为 `?v=318 出现 4 次`，
     是计划内行为变更，不是产品缺陷。）
   - `check-doc-anchors.py` 的扫描语料纳入 `assets/core.js`（+6 行，只追加语料，不改匹配规则）。
     理由：函数搬走后，`docs/DATA-MODEL.md` 对 `mergeByDay()` 这类**内嵌辅助**的引用会变成
     「函数不存在」的假报错；与 v116 把 CSS 外移后纳入 `app.css`、v282 外移主题后纳入
     `theme-v2.css` 同类。负向对照已做：临时移走 `assets/core.js` 时该检查器仍准确报出
     `[函数不存在] mergeByDay()` 一条，说明它没有因此放过真实缺失。
3. 不改 `index.html` 文件名（147 个 `.py` + `test-merge.mjs` 直接引用它）。
4. 不做阶段 3（按模块拆）与任何 UI 改版。
5. 三个已知产品缺陷（`verify-habit-feedback` / `verify-site-mail` 两条 known-red、
   `lb_mail_color_ok` 死副本）**不在本阶段修**，只记录。

---

## 九、止损

- 单批超 2 倍估时 → 停下汇报，别硬推。
- **依赖判据（2026-12-09 22:00 修订，取代原「>10 个符号」）**：DI 形态下，24 / 26 个依赖只是
  注入项，不搬任何叶子函数，符号数量本身不再构成停止条件。原「超过 10 个符号就停下重评」
  **作废**（按原判据，批 3 的 `normalizeState`(24) 与批 4 的 `repairBackup`(26) 一开工就违规）。
  新的停下条件是下面三条任一成立：
  1. 注入表里出现**无法以稳定引用传入**的符号（例如被反复重新赋值的 `let` 且无法 getter 化）；
  2. 依赖表**无法用脚本穷举验证**（只能靠人肉看，等于没有判据）；
  3. 抽完后 `--module` 验证出现**无法归因的红**（既不是自己引入，也不是已知腐化）。
- **若必须退，退的是依赖最多、验证最弱的那个**：`repairBackup`（26 个依赖、无独立测试）
  应优先放弃，而不是 `mergeStates`（5 个依赖 + `test-merge.mjs` 15 条断言）。
  原文档写「必要时只抽 `normalizeState` + `repairBackup`，`mergeStates` 留给阶段 3」——
  方向相反，已作废；实测依赖数 24 / 5 / 26，`mergeStates` 恰恰是最好搬的。
- `--full` 出现新红：先判「是不是自己引入」——用
  `git stash push -- index.html assets/ service-worker.js` 后单跑该脚本
  （批 1 同时改了 SW，**三路径缺一不可**，只 stash 前两个会让 `ignoreSearch` 留在工作区，
  单跑的前提就不干净了）；
  （**不要** `git stash push -- e2e/`，会把 `_boot.py` 一起 stash 掉，全批崩）；
  再判「产品行为是否有意变更」；最后才考虑是否需要改测试。顺序不可颠倒。

### 9.1 成败判定：命令不接管道，用 SHA 比对

**开篇原则（本节要根治的那一类错误）**

> **判定必须以「命令真的成功」为准，不接受「看起来对」的结果。**

这类错误的共同形态是：命令其实失败了，但判定环节把它读成成功，**全程没有任何报错**。
本项目在 2026-12-09 一天内踩了三次，表面各不相同：

| 写法 | 为什么会假成功 |
|---|---|
| `git push … \| tail -1` | 管道退出码取最后一个命令，`tail` 成功即返回 0 |
| `grep … \| wc -l` | 同上，`wc` 永远成功；数字还容易被当成结论 |
| `[ "$(git rev-parse A)" = "$(git rev-parse B)" ]` | 两者都失败时输出都是空串，`"" = ""` 成立 |

由这条原则派生出三条硬要求，下文逐条展开：

1. **命令不接管道**——成败只看退出码时，输出必须与判定分离（先落文件，再读文件）；
2. **退出码在同一次调用里读**——跨 shell 的 `$?` 无意义，会读到 0；
3. **判定表达式要能区分「取不到」与「不相等」**——`空 = 空` 不是相等，是双方都没拿到值。

判定顺序固定：**先 `$?`，后内容**。任何「先看输出再猜成败」的做法都会在失败时静默放过。

**背景（已实测）**：管道的退出码取最后一个命令的。
`false | tail -1`、`false | head -1`、`false | cut -c1` **全部返回 0**。
所以 `git push … | tail -1 || 代理推送` 这种写法里，直连失败会被 `tail` 吞掉，
`||` 永远不触发，代理那步根本不会执行——**看起来推送成功，其实没有**。

**不要指望 `set -o pipefail`**：执行会话是逐条复制命令的，每个 Bash 调用都是新 shell，
`pipefail` 只在当前 shell 生效，很容易静默失效。靠两条硬规则即可。

**规则一：成败靠退出码的命令，一律不接管道；要截取输出就先落文件**

```bash
git -c http.version=HTTP/1.1 push origin main > /tmp/push.log 2>&1
echo "exit=$?"          # ← 必须与上一行在【同一次 Bash 调用】里
tail -3 /tmp/push.log
```

★ `echo "exit=$?"` 必须和 `push` 写在**同一个命令块（同一次调用）**里。分两次调用时，
第二个 shell 里的 `$?` 是那个新 shell 上一条命令的退出码（通常是 0），
会读到 0 而误判推送成功——这是本规则最容易失效的地方，比管道吞码更隐蔽。
（Git Bash 里 `/tmp` 指向用户临时目录，可正常读写。若后续要用**原生 Windows 工具**读这个文件，
改用 `> "$TEMP/push.log"`——原生 Python 看不见 Git Bash 的 `/tmp`。）

**规则二：推送后用「两个 SHA 相等」判定，且必须把「取不到」与「不相等」分开**

先看反例——**直接比较两个命令替换会在「都取不到」时假报已同步**（实测）：

```bash
# ✗ 错误写法
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && echo 已同步 || echo 未同步
# 两个 rev-parse 都失败时输出都是空串，"" = "" 成立 → 打印「已同步」
# 触发场景：origin 未配置 / 跟踪引用丢失 / 不在仓库根 / 仓库路径错
```

正确写法（带返回码分支，并把 SHA 打进输出留证）：

```bash
h=$(git rev-parse --verify HEAD 2>/dev/null);      rc1=$?
r=$(git rev-parse --verify origin/main 2>/dev/null); rc2=$?
if [ $rc1 -ne 0 ] || [ $rc2 -ne 0 ]; then
  echo "SHA 取不到（HEAD rc=$rc1 / origin-main rc=$rc2）：查仓库路径、origin 与跟踪引用"
elif [ "$h" = "$r" ]; then echo "已同步 $h"
else echo "未同步 HEAD=$h origin-main=$r"; fi
```

- 用 `--verify` 而不是裸 `rev-parse`：前者对不可解析的 ref 明确返回非 0，后者可能回显原字符串；
- **必须把两个 SHA 打进输出**：只报「已同步 / 未同步」无法留证，违反 §六 第 1 条
  「不接受自报数字」；
- 上面用的是 `if/elif` 而非 `{ …; return 1; }`：`return` 只能在函数或被 source 的脚本里用，
  逐条粘贴到交互 shell 会报错。写成脚本时才用 `return`。

`git rev-parse --verify origin/main` 读的是本地远端跟踪引用，**只有 push 成功才会更新**，足够判定。
要更严格（连远端别人推的也算）用真网络查询，注意这里同样不能接 `cut`：

```bash
git ls-remote origin refs/heads/main > /tmp/r.txt 2>&1; echo "exit=$?"; cat /tmp/r.txt
```

**同类反例（都属于「退出码被管道改写」）**

| 写法 | 问题 | 替代 |
|---|---|---|
| `git push … \| tail -1 \|\| 代理` | 直连失败被吞，代理不执行 | 规则一 + 规则二 |
| `git ls-remote … \| cut -d$'\t' -f1` | 失败也返回 0 | 落文件后 `cat` / 用 `awk` 前先判 `$?` |
| `run_e2e.py --full \| head` | 红/绿结论丢失；且下游提前关闭管道后 Python 侧抛 `BrokenPipeError`，**脚本可能没跑完就退出、日志不全** | `--full` 一律「重定向到文件 → 看汇总行 → 再看红行」，不要 `head` / `tail` 接在运行命令上 |

上表三条的共同点：**失败没有被读成失败**。凡遇到这类写法，按开篇原则拆成四步再执行——
「执行 → 落文件 → 判 `$?` → 比内容」，中间任何一步都不许用管道接管。

**9.1.1 本机环境的一个坑：「直连」其实不直连**

本机 shell 预设了代理环境变量。**端口每次会话都可能变，不要照抄任何具体值**——
现场读：

```bash
env | grep -i proxy
# 本次实测 5404；写本文时为 8192；另一次会话是 4925。写死必过期。
```

形态固定，端口浮动：

```
https_proxy=http://127.0.0.1:<PORT>     ← <PORT> 随会话分配，≠ 7890
HTTP_PROXY=http://127.0.0.1:<PORT>
NO_PROXY=127.0.0.1,localhost,::1
```

所以不带 `-c http.proxy=` 的 `git push` 会走**环境变量里的那个代理**（端口每次不同），
表现为 `schannel: server closed abruptly` 或 `CONNECT tunnel failed, response 502` ——
看起来像「直连失败」，其实是被一个不通的代理拦下了。

两条可用写法（择一，均实测通过）：

```bash
# A. 显式走 7890（推荐，最省事）
#    7890 是本地客户端代理，不受上面那个环境变量端口影响
git -c http.proxy=http://127.0.0.1:7890 push origin main > /tmp/push.log 2>&1; echo "exit=$?"

# B. 真·直连：先摘掉代理变量
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY \
    git -c http.version=HTTP/1.1 push origin main > /tmp/push.log 2>&1; echo "exit=$?"
```

排查顺序：`exit` 非 0 → 看日志是 `schannel` 还是 `502/407` → 前者多为 TLS 抖动可重试，
后者是代理问题（换 A 的写法，或先确认 7890 在跑）。**不要**因为第一次失败就断定「远端挂了」。

---

## 十、完成后回报（写进交接文档）

1. 三个函数抽取后的行数与 `core.js` 总行数；
2. `node --test` 用例数与覆盖的语义类别；
3. 抽取前后 `--full` 的「总数 / 绿 / 红 / 已知」对比，**两次都应读作 `120 / 118 / 0 / 2`**
   ——两次数值相同即为无回归。注意：阶段 1 的旧基线是 `119 / 117 / 0 / 2`，
   本阶段多出的 1 条是新增的 `e2e/test-core.mjs`，**不是回归也不是漏跑**；
4. `test-merge.mjs` 的改动量与理由；
5. 遗留：哪些依赖仍留在 IIFE、`mergeStates` 若未抽的原因。
