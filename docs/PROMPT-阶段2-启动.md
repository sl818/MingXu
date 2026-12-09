# 阶段 2 启动提示词 · 数据函数抽取

> 用法：新会话第一条消息直接读本文件（或整段粘贴）。本文件是**启动与红线**，
> 方案文档由执行会话自己写（`docs/PLAN-阶段2-数据函数抽取.md`），两者不重叠。
> 生成时间：2026-12-09 20:35 ｜ 生成时 HEAD `64bf43a` ｜ 阶段 1 已完结并推送。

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

## 三、已核实现状（2026-12-09 20:35 实测，行号以 HEAD `64bf43a` 为准）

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

`mergeStates` 依赖 IIFE 内的其它符号，它们都不是全局：

| 符号 | 位置 |
|---|---|
| `MODULE_KEYS`（const） | `index.html:246` |
| `isPlainObject` | `index.html:666` |
| `mergeMoveModule` | `index.html:2286` |
| `notifyLogLater` | `index.html:5768` |
| `notifyLogNorm` | `index.html:5774` |
| `notifyLogMerge` | `index.html:5802` |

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
| 版本号 4 类 6 处 | `?v=` ×3（`index.html:45/49/27418`）/ `APP_VERSION`(:369) / SW `CACHE`(:3) / SW `VER`(:5) | v317 → **v318**，漏一处则客户端拿旧缓存。注意：`index.html:2607/2931/2946/3016` 的 `v317` 是历史注释，**不许动** |
| `--full` 收录规则 | 只收 `verify-` / `test-` / `regression-` 前缀的脚本 | 产物必须叫 **`e2e/test-core.mjs`**；计划稿写的 `core.test.mjs` **永不进 `--full`** |
| 影响面工具 | `tools/impact.py` 的 `FRONT_PATHS` 含 `assets/` | 新文件自动纳入影响面分析，改完先跑它 |

### 3.5 规模基线

`index.html` 27,443 行；`^\s*function 名(` 形式的声明 **807 处**（注意：旧文档里的
「863」是另一种口径/更早版本，勿直接引用）。**147 个 e2e 脚本**直接引用 `index.html`
（旧说法「174」指的是依赖登录弹窗的脚本数，不是引用 index.html 的数量）。

---

## 四、三条硬约束（违反即回退）

1. **不用 ES module**：不加 `type="module"`。现有 3 个 `<script>` 是经典脚本、靠执行顺序，
   且 `file://` 直接打开是既有用法（大量 e2e 依赖）。用「经典脚本 + 单一全局命名空间」，
   例如 `core.js` 尾部 `window.LB = { normalizeState, mergeStates, repairBackup }`。
2. **`index.html` 内保留同名绑定**：抽走后在 IIFE 顶部写
   `const { normalizeState, mergeStates, repairBackup } = window.LB;`
   使全部既有调用点零改动。**不许**改调用方写法。
3. **行为逐字节等价**：不接受「逻辑一样」的口头保证，要有 `node --test` 用例覆盖
   正常 / 空值 / 旧备份缺字段 / 多设备冲突四类；用例可从 `test-merge.mjs` 现有断言迁移。

---

## 五、执行批次（每批自验，批间停等确认）

| 批 | 内容 | 验收 |
|---|---|---|
| 1 | 方案文档 + 依赖闭包分析 + 建 `assets/core.js`（只放命名空间骨架，行为零变化）+ `e2e/test-core.mjs` 骨架 + SW 预缓存 + **SW 匹配改 `ignoreSearch` 并做离线验证** + 版本升 v318 | `node --test e2e/test-core.mjs` 能跑；断网刷新页面完整、`window.LB` 存在；`--full --jobs 2 --retry` 绿 117 / 红 0 / 已知 2 |
| 2 | 抽 `normalizeState` + 用例 | `node --test` 绿；`--module habit --module quit --module calendar` 绿 |
| 3 | 抽 `mergeStates` + 改 `test-merge.mjs` 读 core.js + 用例 | `test-merge.mjs` 15/15；`--module data` 绿 |
| 4 | 抽 `repairBackup` + 用例 | `node --test` 绿；`--module data` 绿 |
| 5 | 收尾：`CHANGE-MAP` 一行 + 交接 + `--quick` 绿 14 + 文档口径回填 | 见第七节 |

- 批 1 与批 5 必须跑 `--full --jobs 2 --retry`（约 34 分钟）；中间批跑相关模块，
  但**每批都要跑 `node --test e2e/test-core.mjs`**。
- 每批落盘后立刻单独 commit（`git add <具体文件>`，禁 `-A` / `.`）。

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

1. 本阶段**要改产品代码**（与阶段 1 相反）：每次改 `index.html` / `assets/` 必 bump v318 四处 +
   SW 预缓存；**上线与出包不主动做**，等用户明确指令。
2. 不改任何 e2e 断言。唯一例外是 `test-merge.mjs` 的取源路径（`index.html` → `assets/core.js`），
   只改取源、不改用例语义，并在交接写明理由。
3. 不改 `index.html` 文件名（147 个 e2e 直接引用它）。
4. 不做阶段 3（按模块拆）与任何 UI 改版。
5. 三个已知产品缺陷（`verify-habit-feedback` / `verify-site-mail` 两条 known-red、
   `lb_mail_color_ok` 死副本）**不在本阶段修**，只记录。

---

## 九、止损

- 单批超 2 倍估时 → 停下汇报，别硬推。
- 若抽某个函数时发现依赖闭包牵扯超过 10 个符号 → 停下重新评估「是否值得抽这一个」，
  必要时只抽 `normalizeState` + `repairBackup`，`mergeStates` 留给阶段 3（要写明理由）。
- `--full` 出现新红：先判「是不是自己引入」——用 `git stash push -- index.html assets/` 后单跑该脚本
  （**不要** `git stash push -- e2e/`，会把 `_boot.py` 一起 stash 掉，全批崩）；
  再判「产品行为是否有意变更」；最后才考虑是否需要改测试。顺序不可颠倒。

---

## 十、完成后回报（写进交接文档）

1. 三个函数抽取后的行数与 `core.js` 总行数；
2. `node --test` 用例数与覆盖的语义类别；
3. 抽取前后 `--full` 的绿 / 红 / 已知对比（必须都是 117 / 0 / 2）；
4. `test-merge.mjs` 的改动量与理由；
5. 遗留：哪些依赖仍留在 IIFE、`mergeStates` 若未抽的原因。
