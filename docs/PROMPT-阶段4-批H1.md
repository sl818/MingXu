# PROMPT · 阶段 4 批 H1（CSS 试点 · 第 1 段：纯搬运）· 2026-12-14 13:55

> 把本文件全文复制到**新会话**的第一条消息。只读本文件 + 文中点名的文件，不要贴历史对话。
> **本批只做 H1。** H2（token 化）与 H1 共用一个会话，但**要等我下一份指令**才动，本批不许顺手做。

---

## 0. 你是谁、边界在哪

你是**执行会话**。可改：`assets/app.css`（**只删被搬走的规则**）、新建 `assets/ui/task.css`、`index.html`（只加一条 `<link>`）、`service-worker.js`（`ASSETS` 加一项）、`tools/make_release.py`（`FIXED` 加一项）、`docs/CHANGE-MAP.md`、新增一个清单文档。

**不许改**：`assets/theme-v2.css`、`api/**`、`install/**`、任何 JS 逻辑、任何类名与属性值（**搬运 = 零改写**）。

### 四条批次决定（已定）

1. **不 bump 版本、不出包、不推送。** 新 CSS 用**当前**版本串：`?v=332`（与 `service-worker.js` 的 `VER` 一致），版本升级等统一发版时三处一起改。
2. **只搬 task 独占类。** 共用类（被 ≥2 个模块引用）**原地留在 `app.css`**，本批**不新建 `components.css`** —— 那是 H2/E 阶段的重构，动 252 个共用类的归属风险太大。
3. **零改写**：选择器、属性、值、**相对顺序**一律不动；`@media` 块里的规则要连同 media 条件一起搬。
4. **提交两笔**：交付 0 清单一笔（文档）→ 搬运一笔（CSS + 三处同步 + 清单引用）。

### 坐标（13:55 实测；开工先 `git log -1` 与 `grep -n` 复核）

| 项 | 值 |
|---|---|
| HEAD | **以 `git log -1` 为准**（统筹每轮提交协调文档，本文件写的 SHA 必然已过期） |
| `assets/app.css` | 4,910 行 |
| `assets/theme-v2.css` | 2,223 行（**本批不许动**） |
| 归属表工具 | `python tools/impact.py --owners`（批 C 建的，源侧扫 `app.css` 类令牌 × 引用模块） |
| 已知实测（**批 C 时**） | 候选 1323 / 有引用 1261 / 无引用 62 / 跨模块共用 252 / `task` 专属 137。D-a / D-b 改过 `index.html` 与 `assets/ui/*.js`，**这些数字可能已漂**（我复跑 `--owners` 仍是 1323/1261/62/252，但 `core` 从 18 变 19），**一律以你实跑为准** |
| 现有截图工具 | `e2e/shot-compare-v185.py`、`e2e/diff-theme-detail.py`（可参考，不必照搬） |
| 基线 | `--quick` 15 绿 / 0 红；`--full` 125 绿 / 0 红；`check_shell` 通过；`_check_script` missing none |

**解释器硬约束**：所有 Python 一律写完整路径 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`。**禁止裸 `python`**（PATH 上那套没有 playwright / icalendar，会制造假红，2026-12-13 实际踩过）。

---

## 1. 交付 0（先做，**做完停一次等我批**；在第 3 节的节奏表里它叫"交付 1"，是同一份东西）

用 `python tools/impact.py --owners --json` 的数据，产出一份清单文档（建议 `docs/CSS-类名归属清单-2026-12-14.md`），每条至少含：

`类名` | `命中模块数` | `模块列表` | `建议去向（task.css / 留 app.css）` | `是否带硬编码色值`

并明确回答三问（**数字必须脚本输出，禁止手算**）：

1. **task 域到底多少类** —— 历史文档写"143 类"，口径不明，请给出你的口径与数字；
2. **独占 vs 共用** 各多少（独占 = 只有 `task` 引用）；
3. **独占类里多少带硬编码色值**（十六进制 / `rgb()` / `rgba()`，不含 `var(--…)`）。

同时给我一份**搬运风险预判**：`app.css` 里这些类是否散在 `@media` 块内、是否依赖 `theme-v2.css` 的同名覆盖、是否与共用类写在同一条选择器里（**同一条选择器里既有独占类又有共用类时，不许拆行**——那会改变层叠结果，宁可不搬这一条并在清单里标"阻塞"）。

**停，等我批。** 批完才动 CSS。

---

## 2. 搬运（交付 2）

1. 新建 `assets/ui/task.css`，把清单里"可搬"的规则**原文逐条**放进去，**保持它们在 `app.css` 中的相对顺序**；
2. 从 `app.css` 删掉这些规则（**只删，不改其它任何一行**）；
3. 三处同步（缺一处就是线上白屏）：
   - `index.html`：加 `<link rel="stylesheet" href="assets/ui/task.css?v=332">`，**位置必须在 `app.css` 之后、`theme-v2.css` 之前**（加载顺序 `app.css → ui/task.css → theme-v2.css`，顺序反了暗色会局部失效）；
   - `service-worker.js`：`ASSETS` 加 `'./assets/ui/task.css?v=' + VER`（**用 `VER` 变量，不要写死数字**）；
   - `tools/make_release.py`：`FIXED` 加 `'assets/ui/task.css'`；
4. `python tools/check_shell.py` 会自动校验前两处（批 C 建的断言），必须绿。

### 判据（缺一条即打回）

| # | 判据 | 怎么测 |
|---|---|---|
| 1 | **五态 × 明暗像素 0 差异** | 搬前先存基线截图，搬后同条件重拍，逐像素比对。**"五态"具体是哪五态，开工先确认并报给我**（看 `e2e/verify-task-drawer.py` 与现有 `shot-*` 脚本实际覆盖的状态，不要照我猜的"待办/进行/完成/归档/空态"直接用）。差异必须为 0，有差异就说明搬运改变了层叠 |
| 2 | **计算样式 dump 一致** | 关键节点（任务卡、看板列、弹窗）取 `getComputedStyle` 的关键属性 dump，搬前搬后逐项相同 |
| 3 | **独立加载顺序稳定** | 单独禁用 `app.css` 之外的顺序变化（DevTools 里改加载顺序）能复现问题；固定顺序后恢复 |
| 4 | **断网首访不白屏** | 新 CSS 必须在 SW `ASSETS` 里；断网刷新页面样式正常 |
| 5 | **闸门全绿** | `check_shell`、`node _check_script.mjs`、`python e2e/check-doc-anchors.py`、`--quick`（必要时 `--full`） |

**造错必报**：把 `task.css` 的 `<link>` 挪到 `theme-v2.css` 之后 → 暗色必须出现可见差异（证明判据 1 真能看见问题）；从 `ASSETS` 删掉 `task.css` → `check_shell` 必须红。

---

## 3. 交付节奏（停两次）

- **交付 1**（即任务说明里说的"**交付 0**"，指同一份东西：类名清单）：清单 + 三问答案 + 搬运风险预判（含"阻塞"条目）+ "五态是哪五态"的确认 → **停，等我批**。
- **交付 2**：搬运 + 五条判据的实测输出（含造错）→ **停**。
- **交付 3**：十项回报。

## 4. 红线

1. **零改写**：搬运不得改任何选择器、属性、值、顺序；同一条选择器含共用类时不许拆行。
2. 不动 `theme-v2.css`；不新建 `components.css`；不改类名（存量 862 处类名改写**明确不做**）。
3. `git add <具体文件>`，不用 `-A` / `.`。
4. 数字化断言必须脚本输出后粘贴，禁止手算。
5. 不 bump 版本、不出包、不推送、不碰线上。

## 5. 十项回报

1. 终态数字：`--quick` / `--full`（若跑）汇总行 + `check_shell` + `_check_script` + `check-doc-anchors`，**附解释器路径**；
2. 规模：`git diff --stat` 原文 + `app.css` / `task.css` 前后行数；
3. 五条判据的实测输出（含造错→红→复原）；
4. 清单三问的答案与清单文件路径；
5. 三处同步各自的证据（`index.html` link 位置、`ASSETS` 条目、`FIXED` 条目）；
6. 文档改动；
7. 未解决项（尤其"阻塞"未搬的类）；
8. 与提示词不符处（行号/事实有误直接说）；
9. 两笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给 H2 的一句话建议（token 化的先后顺序）。

---

*本提示词由阶段 4 统筹会话于 2026-12-14 13:55 生成。行号均为快照，开工前重核。*
