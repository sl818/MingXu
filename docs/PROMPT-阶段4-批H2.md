# PROMPT · 阶段 4 批 H2（CSS 试点 · 第 2 段：task 域 token 化）· 2026-12-14 16:30

> **接 H1，在同一个会话里继续**（不要开新会话）。沿用 H1 的边界、判据方法与取图脚本，本文件只写**增量**。
> H1 已结项：`app.css` 4910 → 4616、`assets/ui/task.css` 312 行 / 220 条规则 / 8 个 `@media` 块，10 张基线在 `e2e/shots/h1/baseline/`。

---

## 0. 本批只做三件

1. **task 域硬编码色值 → 语义 token**（模块 CSS 只引用 token，不写色值）；
2. **动效归位**：`keyframes` 加 `kf-task-*` 前缀，并补 `prefers-reduced-motion` 降级；
3. **处理 H1 遗留的 32 条阻塞**（28 条 `:focus-visible` + `.chip` 4 条）—— 用重跑的不动点判定决定它们能否搬。

**不做**：改任何视觉（不调色、不改间距、不改圆角）、**不改** `theme-v2.css` 现有 token 的值（**允许追加**新 token，含 `[data-theme="dark"]` 块）、不碰 `app.css` 里非 task 的规则、不 bump 版本、不出包、不推送。

### 三条批次决定

1. **token 定义放 `assets/theme-v2.css`**（唯一主题层），`task.css` 只引用。理由：暗色基调只改一处；若把 token 定义在 `task.css`，暗色要写两套。
   **注意暗色机制不是 `prefers-color-scheme`，而是 `[data-theme="dark"]`**（`theme-v2.css:121` 起，全仓无 `prefers-color-scheme`）。新增 token 时必须同时在 `:root`（或现有明色定义处）与 `[data-theme="dark"]` 块里各给一条值。
2. **新增 token 的明色值必须与原硬编码值逐字相等** —— 否则像素判据必然红。暗色值按现有覆盖规则给，**给不出就保持阻塞并报我**，不许为了让暗色"看起来差不多"而改明色。
3. **提交三笔**：`tools/` 脚本一笔 → token 化与动效一笔 → 文档一笔。逐个 `git add`。

---

## 1. 交付 1（先做，停一次等我批）

### 1.1 第一件事：把不动点判定脚本收进 `tools/`

H1 的分析脚本在 `%TEMP%`（`h1_analyze.py` / `h1_risk.py` / `h1_doc.py`）。请整理成 **`tools/css_owners.py`**（纯标准库、只读），要求：

- 能复现 H1 的三问与不动点剔除（输入 `assets/app.css` + `assets/ui/*.css` + `index.html` + `assets/ui/*.js`，输出清单数据）；
- 支持 `--json`；退出码 0/1；
- **顺带把"后续留存规则选择器不含类令牌"这条修正写进去**（H1 交付 2 补的那条，28 条 `:focus-visible` 就是它抓出来的）。

提交后本批后续都跑 `tools/css_owners.py`，不再用临时脚本。

### 1.2 口径数字（脚本输出，禁止手算）

| 问 | 要给的 |
|---|---|
| `task.css` 里硬编码色值多少处 | **先给口径**：严格（hex / `rgb()` / `rgba()` / `hsl()`）与宽口径（含 `color-mix()`）各多少；任务说明估的是"40–60 处"，我实测严格口径是 **10** 处，差异要能解释 |
| 其中多少能直接映射到 `theme-v2.css` 现有 token | 逐条列 `原值 → 现有 token`，等值才允许映射 |
| 多少需要新增 token | 列出语义名建议（见 1.3） |
| 动效 | `app.css` 现有 **11 个** `keyframes`（`fadeIn` / `popIn` / `barDrain` / `barOut` / `barIn` / `dwIn` / `bsShine` / `psUp` / `sync-pulse` / `holdGlow` / `holdRing`），`task.css` 里 **0 个**。先判定**哪些被 `task.css` 的 `animation` 引用** —— 只有这些才归位，其余留在 `app.css` 不动；并说明各自是否有 `prefers-reduced-motion` 降级 |

### 1.3 token 命名与映射表

- **优先复用 `theme-v2.css` 现有 165 个 token**（`--bg` / `--surface` / `--surface-2` / `--text` …，定义在 `:13` 起）；
- 确需新增时用**语义名**（如 `--task-overdue`、`--task-done`），**不要加模块前缀**（E3 要复用这套命名）；
- 每个新增 token 必须同时给**明色值与暗色值**，并注明"暗色值取自哪条现有覆盖"；
- 输出成表：`| 原硬编码值 | 出现处（文件:行） | 目标 token | 明色值 | 暗色值 | 是否有暗色覆盖 |`。

### 1.4 阻塞预判

对 32 条遗留阻塞，用**重跑的不动点判定**给出结论：token 化之后它们是否可搬（token 化会减少属性交集，倒置面随之缩小）。逐条给"可搬 / 仍阻塞 + 原因"。

**停，等我批。**

---

## 2. 交付 2（落地 + 判据）

### 判据（缺一条即打回）

| # | 判据 | 怎么测 |
|---|---|---|
| 1 | **像素 0 差异**（容差 0） | 复用 H1 的 10 张基线（`e2e/shots/h1/baseline/`），搬/改完重拍 `--tag after` 再 `--compare baseline after`，**明暗两态都必须 0** |
| 2 | **计算样式一致** | H1 的 10 份 dump 脚本；`getComputedStyle` 返回的是解析后的值，所以 `hex` → `var()` 只要等值就应当完全一致。若出现差异，说明某个 token 值不等值 |
| 3 | **task 域硬编码色值归零** | 脚本统计 `assets/ui/task.css` 的严格口径色值 = 0（`color-mix()` 单列，若仍存在要逐条说明为什么不是色值） |
| 4 | **动效归位** | **被 task 规则引用的** `keyframes` 全部搬进 `task.css` 并加 `kf-task-*` 前缀（不是把 `app.css` 里 11 个全改）；每个都有 `prefers-reduced-motion` 降级分支；`grep` 确认无其它文件引用旧名字 |
| 5 | **闸门全绿** | `check_shell`、`node _check_script.mjs`、`check-doc-anchors.py`、`--quick`；交付 3 前跑 **`--full --jobs 1`**（约 55 分钟） |

**造错必报**（沿用 H1 的两条，并加一条）：
- 从 `ASSETS` 删 `task.css` → `check_shell` 断言 A 必红；
- `<link>` 挪到 `theme-v2.css` 之后 → 必须出现可见像素差异；
- **新增**：把某个 token 的明色值故意改 1 个色阶 → 判据 1 必须在**对应态**红（证明像素比对真能看见 token 值变化）。

### 会撞车的坑

1. **暗色是最容易翻车的地方**：原硬编码色值在暗色下可能靠 `theme-v2.css` 的同名选择器覆盖；换成 token 后若新 token 没有暗色覆盖，暗色态会变成明色值 —— 表现是**只有暗色那几张基线红**。所以每迁一个值都要看暗色。
2. `theme-v2.css` 只**新增** token，不改现有 token 的值（改了会影响全站）。
3. `keyframes` 改名要同步改 `animation` / `animation-name` 引用；先 `grep` 确认引用只在 `task.css` 内。
4. `prefers-reduced-motion` 降级要放在 `task.css` 的对应 media 块里，不要污染 `theme-v2.css`。
5. 解释器一律写完整路径 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，**禁止裸 `python`**。

---

## 3. 交付节奏（停两次）

- **交付 1**：`tools/css_owners.py` 入库 + 1.2 口径数字 + 1.3 token 映射表 + 1.4 阻塞结论 → **停**。
- **交付 2**：token 化 + 动效归位 + 五条判据实测（含造错）→ **停**。
- **交付 3**：十项回报（含 `--full` 汇总行）。

## 4. 十项回报

1. 终态数字：`--full` / `--quick` 汇总行（附解释器路径）+ `check_shell` + `_check_script` + `check-doc-anchors`；
2. 规模：`git diff --stat` 原文 + `task.css` 前后行数；
3. 五条判据的实测输出（含三组造错）；
4. token 映射表与新增 token 清单（明暗两态）；
5. 32 条阻塞的最终结论（搬了几条、剩几条、原因）；
6. 文档改动（`CHANGE-MAP` + 清单修订）；
7. 未解决项；
8. 与本提示词不符处；
9. 三笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给 E1 的一句话建议（token 体系怎么被 E 批复用）。

---

*本提示词由阶段 4 统筹会话于 2026-12-14 16:30 生成。行号均为快照，开工前重核。*
