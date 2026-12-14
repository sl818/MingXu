# PROMPT · 阶段 4 批 D-b（数据正确性 · 业务口径）· 2026-12-14 11:55

> 把本文件全文复制到**新会话**的第一条消息。只读本文件 + 文中点名的文件，不要贴历史对话。
> 本批接 D-a 之后。D-a 已把 9 类实体改成墓碑删除，**本批最大的风险是照搬那套做法到不该用的地方**。

---

## 0. 你是谁、边界在哪

你是**执行会话**，只做两件（C1 / C5）。可改：`index.html`（`normalizeMoney` 与服药相关函数）、`assets/core.js`（仅 money 白名单清洗处）、`assets/ui/money.js` / `assets/ui/health.js`（仅表单与写入点）、`e2e/`（相关测试与 `test-email-code.php` 配额隔离）、`docs/CHANGE-MAP.md`。

**不许改**：`assets/app.css`、`assets/theme-v2.css`、`api/**`、`install/**`、SQL、`assets/ui/*.js` 里与本批无关的行。

### 三条批次决定

1. **不 bump 版本、不出包、不推送**。
2. **提交三笔**：C1 一笔 → C5 一笔 → 测试与文档一笔。逐个 `git add <文件>`，不用 `-A`。
3. **不许把墓碑做法扩展到 `checks` / `doses` / `skips`**（D-a 明确排除，理由见下）。

### 开工前必读：D-a 留下的地基（不知道这些就会改错）

| 事实 | 位置 | 对本批的含义 |
|---|---|---|
| 9 类实体（habits/tasks/meds/weights/essays/countdowns/cravings/packs/notices）已是**墓碑删除**，读取走聚合入口 | `index.html:4367` `aliveList()` 及 `aliveHabits/aliveTasks/aliveMeds…` | 本批**不碰**这 9 类的删除与读取 |
| `checks` / `doses` / `skips` 走 `mergeByDay`，**按置空语义**，没有墓碑 | `core.js:113–116` | C5 改服药记录时**不要**给它加 `deletedAt`；撤销服药 = 置空该时段 |
| 时间戳归一函数 | `numTs`（`core.js:24`）与 `tsNum`（`index.html:611`）：`Number()` 失败回落 `Date.parse()` | 你新增的时间字段要复用它，别自己写 `Number()`（D-a 在这里踩过：ISO 字符串被读成 0） |
| **money 六子集仍是"云端为主"**（`debts`/`log`/`snowflakes`/`incomes`/`cats`/`spends`），删除会复活 | `core.js:282` 一带（`mergeById` 是注入依赖） | **R8 另批**。本批只补字段，**不要顺手给 debts 加墓碑** |
| 渲染层已有"不许绕过入口直读"的断言 | `e2e/test-no-direct-read.mjs` | 你新增的读取若绕过 `aliveList`，这条断言会红 |

### 坐标（11:55 实测；开工先 `git log -1` 与 `grep -n` 复核）

| 项 | 值 |
|---|---|
| HEAD | `9b6e5db`（以你开工时为准） |
| `normalizeMoney` | `index.html:7373`；`debts` 白名单从 `:7379` 起（现为 `id/name/type/balance/start/apr/min/due/…`，**无 notify / notifyPlan / channels**） |
| `notifyPlan` 清洗范式 | `core.js:384`（habits）、`:401`（tasks）——用 `sanitizeNotifyPlan()`，无此键不写 |
| `medStockUsed` | `index.html:3978` |
| `takeDose` | `index.html:4051`（现在写 `at: new Date().toISOString()`） |
| 基线 | `--quick` 15 绿 / 0 红；`--full` 123 绿 / 1 红（那 1 红是 `test-email-code` 配额假红，见 §3） |

---

## 1. 两件

### C1 · 债务级通知设置被白名单吃掉

**现状**：`normalizeMoney` 的 `debts` 白名单只认 `id/name/type/balance/start/apr/min/due/note/u`。用户给某笔债务设的提醒（`notify` / `notifyPlan` / `channels`）在**每次同步后被 `normalizeState` 剥掉** —— 界面能设、设完一同步就没。

**做**：
1. 白名单补 `notify` / `notifyPlan` / `channels`，清洗方式**复用 `sanitizeNotifyPlan()`**（照 `core.js:384` 的用法），不要另写一套；
2. **三处同步都要过**：保存（表单）→ 合并（`core.js:282` 的 money 分支不动，只保证字段不被洗掉）→ 导入备份（`repairBackup` 经同一批 `normalize*`）；
3. 表单侧确认这三个字段真的会被写进 state（现在可能只存在内存里没落库）。

**判据（造错必报）**：设一次债务提醒 → 立刻同步 → 刷新 → 提醒仍在；导出备份再导入 → 仍在；把白名单那行注释掉 → 必须红。

### C5 · 补记/预记服药按"当前时刻"扣库存

**现状**：`takeDose`（`:4051`）写 `at: new Date().toISOString()`；`medStockUsed`（`:3978`）拿 `e.at` 与**基线时刻**比较，与业务日期无关。结果：补记昨天的药会按"现在"扣、预记明天的药会**立即**扣。

**做**：
1. 服药记录存**业务发生日期/时刻**（用户选的那天/那个时段），`at` 保留为"操作时刻"但不再作为库存比较依据；
2. `medStockUsed` 改按**业务日期**比较；
3. **存量兼容**：老记录没有业务日期字段 → 回退用 `at`（不许迁移全表，不许因为缺字段就算错）；
4. 不给 `doses` 加墓碑（见上表）。

**判据（造错必报，四条都要实测）**：
- 补记昨天的药 → 扣的是昨天那次的量，不是现在；
- 预记明天的药 → **不立即扣**库存；
- 当天正常服药 → 行为与改前完全一致（回归）；
- 存量老数据 → 库存计算结果与改前一致。
造错：把比较改回 `at` → 上面第 1、2 条必须红。

---

## 2. 交付节奏（停两次）

- **交付 1**：两项的范围与风险表 + 你对"三处同步里 debts 字段到底在哪一步被洗掉"的定位结论 → **停，等我批**。
- **交付 2**：落地 + 自检 + 六条判据的反测试输出 → **停**。
- **交付 3**：十项回报，**必须含 `--full --jobs 1`**（约 55 分钟）。数据通道批次，`--quick` 不足以作证。

## 3. 顺手做一件：隔离 `test-email-code` 的配额

`--full` 下它会红：当天配额被前一次全量跑掉，配额断言取到 null（单独复跑 34/34，属环境假红）。请把它改成**不消耗真实当日配额**（例如用独立的 email/IP 作用域或测试内清表），让闸门回到干净态。改完贴单跑与 `--full` 里的结果。

## 4. 红线

1. 不改产品让测试变绿；若确属行为变更必须改测试，**要同时新增**证明新行为的断言，且不许删原用例。
2. 不整读 `index.html`（14,000+ 行），一律 `grep -n`。
3. `git add <具体文件>`，不用 `-A` / `.`；三笔提交。
4. 数字化断言必须脚本输出后粘贴，禁止手算。
5. 不碰线上库、不推送、不 bump、不出包。
6. **不许把墓碑扩展到 `checks` / `doses` / `skips` / `money` 六子集**。

## 5. 十项回报

1. 终态数字：`--full` 汇总行（绿/红/已知）+ `--quick` + `node _check_script` + `check_shell` + `check-doc-anchors`；
2. 规模：`git diff --stat` 原文；
3. 六条判据的"造错→红→复原"输出；
4. C5 存量回归的对比结果（改前改后同一份老数据，库存数字必须相同）；
5. 三处同步各自的证据（哪一行保证字段不被洗掉）；
6. 文档改动（`CHANGE-MAP` 条目）；
7. 未解决项（尤其 debts 若还缺某条路径）；
8. 与提示词不符处（行号/事实有误直接说）；
9. 三笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给下一批（H1）的一句话建议。

---

*本提示词由阶段 4 统筹会话于 2026-12-14 11:55 生成。行号均为快照，开工前重核。*
