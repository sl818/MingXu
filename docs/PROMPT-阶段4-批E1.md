# 阶段 4 批 E1 · 今日页卡片注册表（第 1 段：基底 / 结构）

> 2026-12-14 20:05 · 统筹出稿。**H2 已结项（19:12）**，本批是阶段 4 第 8 段。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → **E1** → E2 → E3 → F1 → F2 → G`。
> **本文件里的行号与数字是统筹 20:00 实测的快照，动手前一律重新 `grep -n` 核实**（红线 8）。

---

## 0. 你是谁 / 本批只做三件

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）。

### 0.1 本批只做三件

1. **建 `TODAY_CARDS` 注册表**，把 `viewToday()` 现有的卡片**原样登记**（登记 = 记 id + 渲染入口，**不得改动任何 DOM 输出**）。
2. **`viewToday()` 改为遍历清单渲染** —— 本批**唯一的高风险替换点**，改后输出必须与改前**逐字节一致**。
3. **新增顶层字段 `state.todayLayout` 并做同步**（实际要改**五处**，见 §6.3），字段**只落骨架与默认值、本批不读**（读它属 E2）。

### 0.2 本批不做（越界即打回）

- **零 CSS**：不建 `assets/ui/today.css`（E2 才建）、不改 `assets/app.css`、不改 `assets/theme-v2.css`、不加任何类名或样式、不动 H2 的 5 个 token。
- **零用户可见行为变化**：不做排序 / 显隐 / 尺寸 UI（E2）、不做版式（E2）、不做天气卡（E2）、不做视觉细化（E3）。
- **不动** `todayVisible()`（index.html:4168，v264 起的临时口径「一律列出」）、**不动** `cardOrder` / `cardOrderAt` 的既有排序行为、**不动** 39 条 CSS 阻塞、**不动** `assets/ui/task.css`。
- **不 bump 版本**（阶段 4 全程不 bump，沿用 `?v=332`）、**不出包、不推送、不部署、不装 MySQL**。
- **不动**工作区 108 个历史未跟踪项（`deploy-v248/`、`docs/images/`、`_shots/`、`.preview-shots/`、`HANDOFF.md`、`docs/PROMPT-阶段2-批*.md` 等），**不归置、不入库**。

### 0.3 收益与风险（为什么这一批要小心）

- 收益：以后加卡片**只登记一次**，入口不随卡片数膨胀。阶段 4 唯一「越晚越贵」的功能项。
- 风险一：`viewToday()` 是**一次性结构替换**，包裹层或顺序只要变一个字，14 个 e2e 脚本的选择器就可能失效。
- 风险二：**顶层字段同步漏一处就是静默丢数据**（详见 §6.3 的实测口径 —— 与旧文档说的不完全一样，以本文件为准）。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 交付 1 只交下面四块，然后**停下等批**：

### 1.1 范围与风险表

逐块列出：改哪个文件 / 哪个函数 / 预计行数 / 风险等级 / 回退方式。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **卡片清单**：从 `viewToday()`（index.html:6433–6621）读出**现有全部卡片**，给最终登记表草案。
   统筹核到的 9 块（**你要核实并补全/纠正**）：`backfill-bar`(:6557) · `hero`(:6564，内含 `heroWeekPanel()` / `hero-ring` / `heroNotifyEntryHtml()`) · 今日打卡 `habitHtml`(:6589–6600，含 `vital-grid` 常驻区与 `habit-grid` 其他习惯) · 今日待办 `task-list`(:6602–6603) · `quick-add` `#quick-form`(:6605) · `today-rule`(:6610) · `today-lower`= `weekPanel()` + `moodPanel`(:6611–6614) · `rail` 的 `railRemindHtml()`(:6617) · `#rail-sync`(:6618)。
   **注意**：`backfill-bar` 只在补记模式出现（`isToday ? '' : …`）、`#rail-sync` 是空壳容器（**由 `index.html:1994 / :2044 / :2046` 另行填充**，不在 `viewToday()` 里出内容）—— 这两块是否算「卡片」，在交付 1 给出你的判断与理由。
2. **e2e 触及面**：列出全部引用今日页选择器的脚本（统筹核到 14 个，见 §6.5），逐个说明「逐字节一致前提下是否受影响」。
3. **五处同步点现状**：把 §6.3 的五处逐处 `grep -n` 确认行号，并给出你打算怎么改（改哪一行、插在哪两条之间）。
4. **基线怎么拍**：给出「改前渲染基线」的拍摄方案（状态矩阵 + 存哪 + 用什么比对），**必须有一个真正渲染全部卡片的状态**（裁定 39：判据 1 若没有真正渲染该元素的状态，像素/字节比对就是空的）。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

至少包含下面五条；每条给「你的建议 + 理由 + 代价」：

1. **`todayLayout` 与既有 `cardOrder` / `cardOrderAt` 的关系**。现状：常驻卡顺序由 `cardOrder`（id 数组）+ `cardOrderAt` 管（`normalizeCardOrder` index.html:5943、`orderedPinnedIds` :5957、写入 :12749/:12755；合并在 `core.js:268–273`）。选项：①`todayLayout` 只管「清单 / 显隐 / 版式」，顺序继续归 `cardOrder`；②`todayLayout` 接管顺序并一次性迁移 `cardOrder`；③两者并存、E2 再定优先级。**统筹倾向 ①**（E1 零行为变化，迁移留到 E2），但要你给出风险评估。
2. **`todayLayout` 的字段形状与 `At` 时间戳放哪**。既有同构写法是「整份偏好 + 独立 `xxxAt` 顶层字段」（`cardOrder`/`cardOrderAt`、`navOrder`/`navOrderAt`）。建议形状：`{ order: [id…], hidden: [id…], size: { id: 'compact' | 'wide' } }` + `todayLayoutAt`（毫秒数字）。**是否采纳独立 `At` 字段由你判**。
3. **`mergeStates` 的合并口径**。建议与 `cardOrder`/`navOrder` 同构：**整份覆盖 + `At` 比较**（本地 `At` 大则整体覆盖；平手取远端；两边都 0 保持远端）。**禁止按 id 并集**（会拼出两端交错的顺序）。你要确认这条在 `todayLayout` 上没有例外。
4. **注册表的渲染签名**。现有各卡渲染入口形态不一（`heroWeekPanel()` / `weekPanel()` / `moodPanel` 是字符串 / `railRemindHtml()` / `habitHtml` / `taskHtml` / `<form id="quick-form">`）。统一成 `render(ctx)` 还是保留各自函数 + 统一登记元信息？**给出你选的签名与理由**，并说明「补记模式」「空状态」这类条件怎么表达。
5. **卡片 id 的稳定性约定**：id 不得随文案/顺序变化、不得与 CSS 类名耦合、新增卡片只登记一次。给出命名规则。

### 1.4 与提示词不符处

任何你认为本提示词写错/过时/与代码不符的地方，**逐条列出**（H2 那批执行会话抓出过 6 处行号错，这是被鼓励的）。

---

## 2. 交付 2（落地 + 自检 + 反测试）

批完才动。**建议拆三笔提交**（能独立回退）：

1. `TODAY_CARDS` 注册表 + `viewToday()` 遍历渲染（**零行为变化**）；
2. `state.todayLayout` + 五处同步 + 合并/规范化实现；
3. 文档（`docs/CHANGE-MAP.md` 受影响条目与行号、`docs/AI-CONTEXT.md` 若行号变动）。

**提交一律 `git add <具体文件>`，禁止 `-A` / `.`。**

### 2.1 判据（逐条给脚本输出，不接受口述）

| # | 判据 | 口径 |
|---|---|---|
| 1 | **渲染逐字节一致** | 改前/改后 `viewToday()` 输出（或 `#main` 的 innerHTML）**逐字节相同**。状态矩阵至少覆盖：今天有数据 / 今天空状态 / 补记模式 / 常驻卡有自定义排序 / 无任何习惯 / 待办超 `TODAY_REST_LIMIT`(6) 条折叠 / 有逾期分组 / 有已完成分组 / 明暗两态。**必须含一个真正渲染全部卡片的状态**。**⚠️ 必须在固定假时钟下拍**：`greet()`（`index.html:4452`）依赖 `new Date().getHours()`、`todayStr()` 依赖当天 —— 沿用 `e2e/shot-task-h1.py` 的 `CLOCK = 2026-10-25 10:00` + `pg.clock.install(time=CLOCK)`，并显式控制 `selectedDate`（今天 / 补记某天）。否则逐字节比对会**假红**，而**不许靠改产品消除**（红线 3） |
| 2 | **计算样式差异 0** | 沿用 `e2e/shot-task-h1.py` 的 dump 口径（75 个标准属性 + `:root` 自定义属性；**状态要换成今日页的**，不要照抄 task 的 10 态），有差异元素 0、动画属性差异 0 |
| 3 | **五处同步齐** | 静态断言（五处都能看到该字段的处理）+ 运行时三项：①导出 → 清空 → 导入后 `todayLayout` 仍在且被规范化；②两端合并：本地 `At` 更大则整体覆盖、平手取远端、**local-only 不丢**；③脏值（`order` 不是数组 / `size` 非法值 / `At` 是 ISO 字符串）被归一。**注意**：本批 UI 不读不写该字段，运行时三项**通过测试钩子写入**（如 `window.__lbTodayLayout` 之类的纯函数/写入钩子，参照 v304 `window.__lbNotifyLog` 的做法），不要求做 UI 入口 |
| 4 | **零 CSS 改动** | `git diff --stat` 里**不得出现** `assets/app.css` / `assets/theme-v2.css` / `assets/ui/task.css` / 任何 `*.css` |
| 5 | **闸门** | `check_shell` 退出码 0；`_check_script.mjs` `missing handlers: none`；`e2e/check-doc-anchors.py` 全部锚点通过；`--quick` **绿 15 / 黄 0 / 红 0** |
| 6 | **全量** | `--full --jobs 1`，基线 **125 绿 / 0 红**；你新增的 `verify-*` / `test-*` 脚本会**抬高总数**，交付里写明「125 + 新增 N」 |

### 2.2 造错必报（只跑绿不算验过）

至少三组，每组**故意造错 → 确认对应检查变红 → 复原 → 复跑变绿**：

- **A（合并漏改）**：让 `mergeStates` 不处理 `todayLayout` → **本地新增的 `todayLayout` 在合并后丢失**（这是本批最真实的风险，见 §6.3）→ 判据 3 必须红。
- **B（顺序错位）**：让遍历顺序与原顺序差一位 → 判据 1 的逐字节比对必须红。
- **C（规范化漏改）**：让 `normalizeState` 不处理 `todayLayout` → 脏值原样带过 → 判据 3 的脏值用例必须红。
- 可选 **D（deps 漏注入）**：新 normalizer 不进 `LB.bind({...})` → 调用时抛 `TypeError: … is not a function`（**不是** `LB.bind 未调用`）。

### 2.3 测试纪律

- 新增测试**必须**以 `verify-` / `test-` / `regression-` 开头才进 `--full`；`shot-*` 只做取证、不进闸门。
- **不改产品让测试变绿**；行为确属有意变更时允许改测试，但必须**同时新增**证明新行为的断言，且不许删原用例。本批应为零行为变更，理论上不需要改任何既有断言 —— 若需要，交付里逐条说明。
- **别用「等条件」替换固定等待**（`e2e/` 105 个脚本装了 `pg.clock.install()` 假时钟，`wait_for_function` 在假时钟下不推进）。
- **跑 Python 一律写完整路径**：`C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；**禁止裸 `python`**（PATH 上那套没有 playwright / icalendar，会造出假红）。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行时**必须附解释器完整路径**）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors` 结果；日志目录名。
2. **规模**：`git diff --stat <你开工前的 HEAD>..HEAD` —— **基线 SHA 不要从本文件抄**（红线 7：统筹每轮会提交协调文档，钉了必然对不上），开工第一件事 `git log -1` 记下 SHA 并写进交付。另给：`viewToday()` 改前/改后行数、`index.html` 与 `assets/core.js` 的行数变化。
3. **判据实测**：§2.1 六条逐条给数字与命令。
4. **造错**：三组（或四组）逐条给「造错 → 红 → 复原 → 绿」的证据。
5. **卡片登记表**：最终 `TODAY_CARDS` 的 id 清单与渲染入口。
6. **文档改动**：`docs/CHANGE-MAP.md` 受影响条目与行号（`:64` `viewToday` / `habitCard`、`:65` `todayVisible` 两条；`viewToday` 行号一定会变，**必须更新**）。统筹核过 `docs/AI-CONTEXT.md` **没有** viewToday / 今日页条目（grep 无命中），所以本批通常不用改它；**行数变动 >500 才跑 `tools/gen_ai_context.py`**。
7. **未解决项 / 遗留**：照记 —— 动效归位（等 E 批）· `app.css` task 域残留 6 处 · 39 条 CSS 阻塞 · 今日页 701–1100px 通知入口缺口 · `todayVisible` 临时口径。
8. **与提示词不符处**（含交付 1 之后新发现的）。
9. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` **空输出**（108 个未跟踪项按约定不动）。
10. **给 E2 的建议**：编辑态（排序 / 显隐 / 尺寸 1-2-4 列）、版式两档、天气卡骨架、`assets/ui/today.css` 的建法，以及 `todayLayout` 何时开始被读。

---

## 4. 事实核对（统筹 20:00 实测 · 动手前重新 `grep -n`）

### 4.1 今日页渲染链

| 项 | 位置（快照） | 备注 |
|---|---|---|
| `viewToday()` | `index.html:6433–6621`（**189 行**） | 任务说明写的「6,248 起 / 188 行」**已过期**（那时 `index.html` 是 14,312 行）。**零参调用**：`VIEWS[view]()`（:10326），注册表遍历**不得改签名** |
| 注册进 `VIEWS` | `index.html:9601` | `today: viewToday` |
| 渲染入口 | `index.html:10326` | `$('#main').innerHTML = remindBannerHtml() + installTipHtml() + (VIEWS[view] \|\| viewToday)() + siteFooter()` |
| `todayVisible()` | `index.html:4168` | **本批不动**（v264 临时口径「一律列出」） |
| `TODAY_REST_LIMIT` | `index.html:6637`（=6） | 今日待办折叠阈值 |
| `cardOrder` 机制 | `normalizeCardOrder` `:5943` · `orderedPinnedIds` `:5957` · 写入 `:12749` / `:12755` | 本批**不动其行为** |

### 4.2 顶层字段同步：**实际是五处，不是三处**

旧文档一律说「`normalizeState` / `mergeStates` / `repairBackup` 三处」。实测**要改五处**：

| # | 位置（快照） | 不改的后果（实测口径） |
|---|---|---|
| 1 | `seedState()` `index.html:374` | 新 state 没有该键 → 代码读到 `undefined`（`normalizeState` 末尾是 `Object.assign(seedState(), data)`） |
| 2 | `normalizeState` 实现 `assets/core.js:505`（工厂 `makeNormalizeState` **:356** 起，deps 解构 :357–362；`cardOrder`/`navOrder` 归一在 **:486–491**） | 脏值不被归一 |
| 3 | `mergeStates` 实现 `assets/core.js:351`（工厂 `makeMergeStates` **:10** 起，**`const out = Object.assign({}, remote)` 在 :16**） | **远端没有、本地有的新字段会在合并后丢失** —— 这是本批最真实的风险 |
| 4 | `repairBackup` 实现 `assets/core.js:692`（工厂 `makeRepairBackup` **:510** 起，deps 解构 :514–515，`out` 表在 :650） | **不会删数据** —— :682–686 有兜底「不认识的顶层键原样带过」。漏改的后果是**不被规范化**，不是被删。任务说明里「漏改 `repairBackup` 会让配置被删且不报错」**已过时** |
| 5 | `window.LB.bind({...})` `index.html:1612`（deps 注入；参照 `normalizeCardOrder: :1646`、`normalizeNavOrder: :1650`） | 新 normalizer 没注入 → 调用时抛 `TypeError: normalizeTodayLayout is not a function`（**不是** `LB.bind 未调用` 那个错） |

`core.js` 的 `bind()`（:700 起）用 `Object.keys(deps)` 自动遍历，**不需要改**。

### 4.3 传输层无白名单（风险只在本地三函数）

- 云保存是整份：`index.html:3234` `body: JSON.stringify({ base_rev: cloud.rev, data: state })`
- 导出也是整份：`index.html:13470` `JSON.stringify(state, null, 2)`

→ **不需要改 `api.php` / `api/`**。风险只在 §4.2 的五处。

### 4.4 既有同构字段（照抄它们的写法）

| 字段 | 规范化 | 合并 | 备注 |
|---|---|---|---|
| `cardOrder` + `cardOrderAt` | `index.html:5943` / `core.js:486–487` | `core.js:268–273`（整份覆盖 + `At` 比较） | 注释写明「不能按 id 并集合并，会拼出交错顺序」 |
| `navOrder` + `navOrderAt` | `index.html:9659` / `core.js:490–491` | 同构 | |
| `notifyLog` | `core.js:495`（v304，注释在 :494） | 按 id 并集 + `readAt`/`doneAt` 取较晚 | 反例：**集合类**才并集 |

### 4.5 e2e 触及面（统筹按 `today-grid|vital-grid|quick-form|hero-ring|today-col|\.rail\b|habit-grid` 命中 **14** 个，交付 1 须自己跑一遍并给命令）

`e2e/audit-contrast-v3.py` · `live-mobile.py` · `regression-rebuild.py` · `regression-v3.py` · `verify-batch2.py` · `verify-board-rail.py` · `verify-card-sort.py` · `verify-habit-feedback.py` · `verify-med-card.py` · `verify-mobile-hero.py` · `verify-notify-center.py` · `verify-ring.py` · `verify-three-layouts.py` · `verify-v170.py`

**口径提醒**：去掉 `\.rail\b` 只剩 11 个；换成 `today-*` / `hero-*` / `backfill-bar` / `rail-sync` 这类更宽的选择器又会命中另一批（`live-check-ratio.py`、`verify-batch3.py`、`verify-fixes.py`、`shot-task-h1.py` 等）。**引用时必须写明用的是哪个口径**（红线 5）。**判据 1 逐字节一致成立时，它们理论上零影响** —— 但交付 1 要逐个确认。

### 4.6 其它

- `assets/ui/` 现有 13 个文件（12 个 `*.js` + `task.css`），**没有 `today.css`**（E2 才建）。
- 全量基线：**125 绿 / 0 红 / 已知腐化 0**（H2 交付 3 实测，4,334.5s，退出码 0）。
- 阶段 4 顺序约束：**E 与 H 不并行**（都写 `app.css`）—— 本批零 CSS，与 H 已无冲突；**E3 等 H2**（已满足）。

---

## 5. 红线（本批相关，逐条都是踩过的）

1. **不整读 `index.html`**（14,550 行）：用 `grep -n` / `Read(offset=)` 定点取；函数级查 `docs/AI-CONTEXT-FUNCS.md`。
2. **不用 `git add -A` / `.`**。
3. **不改产品让测试变绿**；确属有意变更时允许改测试，但必须同时新增断言、不许删原用例。
4. **不接受自报数字**：每条判据给命令与输出。
5. **数字化断言必须脚本输出**（阶段 3 出过 4 次手算错）。
6. **跑 Python 一律写完整路径，禁止裸 `python`**。
7. **不要钉 HEAD 的 SHA**（统筹每轮提交协调文档，钉了必然对不上）；写「以 `git log -1` 为准」。
8. **动手前重新 `grep` 行号**；本文件行号是快照。
9. **「找不到」不等于「不存在」**：搜不到符号时先确认搜的是不是同一个东西。
10. **判据样本必须先自证「能红」**：造错三组就是干这个的。
11. **静态分析有盲区，必须有判据兜底**（H1 的静态分析漏了无类令牌的全局 `:focus-visible`，是 dump 抓到真差异后回退的）。
12. **不填自己的 SHA 进台账**；协调文档由统筹维护。

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 可用内存 **<1.8 GB** 时并行出假红 | 必须 `--jobs 1`；慢 ≠ 红，判据是红项数 + 退出码 |
| `verify-task-drawer` 在 **23:30–23:59** 必红 | 验收避开该时段 |
| 新测试不进闸门 = 没写 | 只有 `verify-` / `test-` / `regression-` 前缀进 `--full` |
| `--full` 里的配额类假红 | 出现红先看当次 `e2e-logs/<时间>/<脚本>.log` 原文，别改测试去消 |
| 108 个未跟踪项 | 不算改动、不归置；`git status` 判据是 `--porcelain --untracked-files=no` |
| 裸 `python` | 见红线 6 |

---

## 7. 统筹裁定（2026-12-14 20:20 · 交付 1 已放行，优先于上文冲突处）

**交付 1 放行，进交付 2。** 统筹独立重算（脚本/命令实跑，非采信自报）：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| 结构映射 | 7 卡 + 骨架 | 逐行核：`backfill-bar` 6557–6561 · `hero` 6564–6585 · 打卡 head 6589–6599 + `habitHtml` 6600 · 待办 6602 + 6603 · `quick-form` 6605–6608 · `today-rule` 6610 · `today-lower` 6611–6614 · `aside` 6616 / `railRemindHtml` 6617 / `rail-sync` 6618 / `</aside>` 6619 / `</div>` 6620 | 全部吻合 |
| e2e 触及面 | 口径 A = 14，真实结构性依赖 13 | 复跑 = 14；`verify-batch2.py:190` 的 `today-col` 命中确实来自 `[data-act="today-collapse"]` → **假命中成立** | 一致 |
| 结构性依赖扫描 | 0 命中 | 复跑（`today-col >` / `today-grid >` / `today-lower >` / `.rail >` / `:nth-child` / `:first-child` / `:last-child`）= **0 命中** | 一致 |
| `.rail{display:none}` | `app.css:3159` | :3159 精确命中；`wide/flat/framed` 下 `.rail{display:flex}` 与 `.today-lower .week-panel{display:none}`（:3166）成立 | **你的新发现成立** |
| `updateSyncIndicator` | :1992–2048（:1994 取元素、:2042–2046 写内容） | :1992 起、:1994 `getElementById('rail-sync')` | 一致 |
| `seedState` 插入锚点 | :427 `navOrderAt: 0,` 之后 | :426 `navOrder: []` · :427 `navOrderAt: 0,` · :428 倒数日注释 | 一致 |
| merge 插入锚点 | navOrder 块 :329–336 之后 | 注释 :330 · `lNAt` :331 · `}` :336 | 一致 |
| repair 插入锚点 | out 表 :650，navOrder :678–679，`};` :680 | :678 `navOrder:` · :679 `navOrderAt:`（**无逗号**）· :680 `};` | 一致 |
| `e2e/shots/` 不入库 | 是 | `.gitignore:3` = `e2e/shots/` | 一致 |
| `shot-task-h1.py` 参数 | 75 属性 dump + `LAUNCH_ARGS` | `LAUNCH_ARGS` 在 :54，`launch(args=LAUNCH_ARGS)` 在 :225 | 一致 |
| `e2e/*.py` 计数 | 181（记忆记 178） | **181** | 一致（记忆由统筹订正） |

### 7.1 五条取舍裁定

1. **`todayLayout` 不带 `order` —— 采纳。** E1 schema 定为 `{ hidden: [], size: {} }` + 顶层 `todayLayoutAt`。你的理由成立：E1 是零行为变化批、`cardOrder` 已被 `verify-card-sort`（27 断言）覆盖、再加一个恒空 `order` 等于双源真相。
   **附条件**：①E1 **不得预留 `order` 键**（预留就是恒空字段）；②将来 E2 若改判由 `todayLayout` 接管顺序，必须写 `cardOrder → todayLayout.order` 的**迁移**，且**单独一笔提交**，不与 E2 的编辑态混。
2. **独立 `todayLayoutAt` —— 采纳。** 与 `cardOrderAt` / `navOrderAt` 完全同构，合并靠 `At` 比较。
3. **合并口径：整份覆盖 + `At` 比较、禁并集、无例外 —— 采纳。**
   **追加一条**：`out.todayLayout` 必须**深拷贝**（`JSON.parse(JSON.stringify(...))` 或逐键 clone）。`navOrder` 用 `.slice()` 是因为它是数组；`todayLayout` 是对象，直接引用 `local` 会让 `out` 与 `local` 共享引用，后续任何 mutate 都会污染源对象。
4. **渲染签名 `render(ctx)` —— 采纳。** 你的 18 个局部量清单是对的，零参形式会让各卡重算 `dayStats()` / `pendingTasks()`，既重复又可能不一致。
   **追加两条**：①`ctx` 的键清单要在交付 2 里列出并写进代码注释（下一个接手者只看注册表是看不出依赖的）；②`weekPanel()` / `moodPanel` / `railRemindHtml()` 在各自 `render(ctx)` 内做薄包装即可，不必改这三个既有函数。
5. **卡片 id 约定 —— 采纳**（kebab-case · 永久不改名 · 不得等于任何 CSS 类名 · 新增只 append）。`rule` 归 `kind: 'deco'`，E2 编辑态按 `kind` 过滤而非 id 白名单 —— 你的判断对。

### 7.2 你请裁定的三处

1. **E1 不带 `order`** → 采纳，见 §7.1-1。
2. **登记粒度 7 卡（标题 + 卡体同卡）—— 认可。** 骨架 4 块不登记：`backfill-bar`（固定输出、**E2 也不给开关**）、`today-grid` / `today-col` / `aside` 外壳、`#rail-sync`（两段式语义，硬登记会破坏「一次渲染 = 遍历」）。
   **追加**：骨架「为什么固定输出」的理由要写进交付 2 的代码注释，否则 E2 会有人把它当漏登记的卡片补进去。
3. **判据 1/2 的布局口径 —— 同意**：HTML 逐字节只拍默认布局（布局不改 DOM）；**dump + 截图必须拍 `default` + `wide` 两档**。
   **追加造错 E（必做）**：故意改坏 `rail-remind` 的渲染 → **`wide` 档必须红**（默认档可能不红）。这一条正是用来证明「两档都拍」不是多余的 —— 你 §4-5 发现的 `display:none` 只有在造错时才能证明判据真的有效。

### 7.3 交付 2 的追加要求

- **`--full` 总数会变**：新增 `e2e/verify-today-layout.py` 进闸门 → 基线 **125 + 1 = 126**；若再加第二个 `verify-` 则 127。交付 3 **必须写明实际总数**，不要写 125。
- `e2e/shot-today-e1.py` 是 `shot-` 前缀，**不进闸门**（只取证）；`e2e/shots/` 已 gitignore，基线不入库 ✓。
- **B5 给 `core.js:679` 补逗号属必要改动，认可**；但**不得删 :682–686 的兜底**（显式列出 + 兜底并存，两层都留）。
- 判据 3 的测试钩子 `window.__lbTodayLayout` 认可（与 v304 `window.__lbNotifyLog` 同构）。
- **造错 A 必须真的能红**：建议先在真实合并路径上跑一次「`mergeStates` 未处理 `todayLayout`」确认 local-only 真的丢了，再用单测断言锁住。
- 三笔提交顺序按你给的：①注册表 + 遍历渲染 ②`todayLayout` + 五处同步 ③文档。

### 7.4 提示词两处精度订正（不影响结论）

- §4.1 写的 `cardOrder` 写入 `:12749 / :12755` 指的是 **`cardOrderAt = Date.now()`** 两行；`cardOrder = …` 在 **:12748 / :12754**。同一分支，不算错，但你核得对。
- §1.2 写的 `#rail-sync` 由 `:1994 / :2044 / :2046` 填充不够精确 —— 实际全部在 `updateSyncIndicator()` **:1992–2048** 内（:1994 取元素、:2002 隐藏、:2042–2046 写 `hidden`/`className`/`innerHTML`）。

### 7.5 记忆项订正（统筹侧处理，你不用动）

`e2e/*.py` 实测 **181** 个（长期记忆记的 178 已过期），由统筹更新 `MEMORY.md`。

---

*本文件由阶段 4 统筹会话于 2026-12-14 20:05 生成。行号与数字为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-14 21:35 · 交付 2 已放行，优先于上文冲突处）

**交付 2 放行**（全量仍在跑，交付 3 待补）。统筹**只做静态核验**（未启动浏览器，避免与 `--full` 抢内存造假红），逐项实跑结果：

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| 三笔提交 | `52238db` / `52705d8` / `70b6f01` | 三笔齐、顺序正确；tracked 零改动 | 一致 |
| 规模 | 5 文件 +680 / −56 | `git diff --stat 271af1e..HEAD` = **5 files, 680 insertions, 56 deletions** | 一致 |
| 行数 | `index.html` 14,670 · `core.js` 744 · `viewToday` 156 行 | 14,670 / 744 / `viewToday` = **6586–6741（156 行）** | 一致 |
| 判据 4 零 CSS | 0 | `git diff --name-only \| grep -c '\.css'` = **0** | 一致 |
| 判据 1 | 16/16 HTML sha256 相同 | **独立逐文件 sha256：16/16 相同** | 一致 |
| 判据 2 | 32/32 dump 相同（default + wide） | **独立逐文件 sha256：32/32 dump JSON 相同** | 一致 |
| 五处同步 | 齐 | `seedState` :430–431 · `normalizeState` core.js:506–507 · `mergeStates` :341–347 · `repairBackup` :698–699 · `LB.bind` **:1655** | 齐 |
| 裁定 7.1-3 深拷贝 | — | `core.js:346` = `JSON.parse(JSON.stringify(src))`，注释在 :339 说明为何不能用 `.slice()` | **满足** |
| 裁定「不得删兜底」 | — | `repairBackup` 兜底仍在 **:702–706**；`:695` `navOrderAt` 已补逗号 | 满足 |
| 裁定「不留恒空 order」 | — | `normalizeTodayLayout`（:5983）schema = `{hidden, size}`，**无 order**；注释写明将来迁移 `cardOrder → order` 单独一笔 | 满足 |
| 注册表 | 7 卡 | `TODAY_CARDS`（:6576）7 条；`rule` 为 `kind:'deco'`；region `main`/`rail` | 一致 |
| 造错 B | 16 份 HTML 全红 | `baseline vs err-b`：**HTML 0/16 相同** | 一致 |
| 造错 E 第一版 | 两档都红 | `baseline vs err-e`：default **16/32 不同**、wide **19/32 不同** | 一致 |
| 造错 E 第二版 | default 0 红 / wide 16 红 | `baseline vs err-e2`：**default 32/32 相同**、**wide 16 个 dump 全不同**（另 1 张 PNG 见 §8.1） | **精确复现** |
| 复原复拍 | 绿 | `baseline vs after2`：HTML 16/16 + dump 32/32 相同 | 一致 |
| 版本 | 未 bump | `?v=332` | 一致 |

### 8.1 ⚠️ 统筹发现的新问题：wide 档 PNG 不稳定（你没报）

- `baseline vs after`：**HTML 16/16 同、dump 32/32 同，但 `backfill-dark-wide.png` 与 `backfill-light-wide.png` 两张不同**；
- `baseline vs after2`（复原复拍）：飘的换成 `backfill-dark-wide.png` + `empty-light-wide.png`。

→ **wide 档的截图每次都可能不同，且飘的文件不固定**；dump 与 HTML 完全稳定。结论：**wide 档像素比对目前不能当判据**（会假红）。

**交付 3 必须处理**：①定位原因（过渡中间帧 / `sticky` / 滚动条 / 字体渲染，给证据）；②二选一 —— 修取证脚本（延长轮询或注入 `*{transition:none!important}`）后复拍证明稳定，**或**明确写「wide 档 PNG 只作取证、不作判据，判据以 HTML + dump 为准」；③**不许改产品去消**（红线 3）。

### 8.2 接受你对造错 E 的更正 —— 我的 §7 表述过头了

你在 §7 核验表里看到的「只拍默认布局会让 `rail-remind` 的 dump 假绿」**不准确**，现更正为：

> **漏检的是「只在某个布局下才生效的规则」与该布局下的派生几何，不是所有几何属性。** Chrome 对 `display:none` 子树**照旧返回计算值**（你实测 `.rail-card{width:211px}` 两档都红）。

**要求不变**（dump + 截图仍必须拍 `default` + `wide` 两档），**造错 E 的方法改为**「改一条只在 `wide/flat/framed` 生效的规则」—— 你用 `.today-grid` 列宽 280→260 复现成功，正是这条。交付 3 的判据说明请按更正后的表述写。

### 8.3 覆盖缺口：判据 1/2 不覆盖 hero 通知入口

`shot-today-e1.py` 在抓取前**摘除 `.hero-nc-badge`**、并把 `.hero-nc-btn` 的 `aria-label` 归一为「通知中心」（脚本 :195–201）。统筹已核：baseline 的 **HTML 与 dump 里 `hero-nc-badge` 均为 0 命中** → 这部分输出（属 `heroNotifyEntryHtml()`，在 `renderTodayHero` 内）**不在判据 1/2 覆盖范围内**。

E1 未改该函数，风险低；但**交付 3 必须写明这个缺口**，且 E2/E3 若动 hero 通知入口，必须补一条覆盖它的判据。

### 8.4 统筹暂缓的一项核验

`e2e/verify-today-layout.py`（174 行 / 6 节：五处静态 · 注册表静态 · 钩子与归一 · 合并口径 · 归一进真实 state · 导出→清空→导入）**我没有实跑** —— 你的 `--full` 正在跑，我启动浏览器会抢内存造出假红。静态部分我已核（五处同步、注册表、钩子、合并深拷贝、兜底未删）。**交付 3 请贴它的完整输出 + 解释器完整路径**，我会在全量结束后补跑复核。

### 8.5 交付 3 追加清单

1. `--full --jobs 1` 的**实际总数**（预期 126）、退出码、用时、日志目录；贴汇总行必须附解释器完整路径。
2. 十项回报（终态数字 / 规模 / 判据 / 造错 / 登记表 / 文档 / 未解决项 / 与提示词不符处 / 提交号 / 给 E2 的建议）。
3. §8.1 的 wide PNG 不稳定：原因 + 处理方式。
4. §8.3 的 hero 通知入口覆盖缺口：写明。
5. §8.2 的判据说明按更正后的表述写。
6. 遗留照记：`todayVisible` 临时口径 · 39 条 CSS 阻塞 · `app.css` task 域残留 6 处 · 动效归位 · 今日页 701–1100px 通知入口缺口。

---

## 9. 统筹裁定（2026-12-14 22:45 · 交付 3 · **E1 有条件结项**）

### 9.1 核验（统筹实跑，含两项此前暂缓的补跑）

| 项 | 你的报告 | 统筹重算 | 结论 |
|---|---|---|---|
| 提交 | 5 笔 `52238db`→`52705d8`→`70b6f01`→`2c55d48`→`f2bbc2d` | 五笔齐、顺序正确；tracked 零改动 | 一致 |
| 规模 | 8 文件 +763 / −58（其中统筹 `314f6d3` 2 文件 +62/−1） | `271af1e..HEAD` = **8 files, 763 insertions, 58 deletions**；`314f6d3` = 2 文件 +62/−1 → 你的 6 文件 +701/−57 | 一致 |
| 全量 | 绿 125 / 红 1 / 126 条 / 4017.2s | 日志 `e2e-logs/20261214-211004/` **126 份**；真失败扫描**只命中 `test-core.mjs`**（`# fail 6`） | 一致 |
| **`verify-today-layout.py`** | 39 通过 / 0 失败 | **统筹补跑：39 通过 / 0 失败，退出码 0**（此前因全量在跑而暂缓） | 一致 |
| **`test-core.mjs` 修复** | 补桩后 13/13 | **统筹补跑：13 pass / 0 fail，退出码 0** | 修复确认 |
| `2c55d48` 合规性 | 只补桩 | diff 复核：**只新增 `normalizeTodayLayout` 桩键，未删、未弱化任何断言**；桩只保证形状、不复制业务规则（业务归一由 `verify-today-layout.py` 覆盖） | 符合红线 3 |
| 判据 1 / 2 | 16/16 HTML + 32/32 dump | **`base2 vs af1` / `base2 vs af2`：HTML 16/16 + dump 32/32 相同** | 一致 |
| 背靠背稳定性 | 32/32 PNG 逐像素相同 | **`af1 vs af2`：HTML 16/16 + dump 32/32 + PNG 32/32 全部相同** | 一致 |
| 零 CSS | 0 | `grep -c '\.css'` = 0 | 一致 |
| 文档 | CHANGE-MAP 改；AI-CONTEXT 未改 | `index.html` +120 行（< 500，不跑 `gen_ai_context.py`）；`AI-CONTEXT.md` 无 viewToday 条目 | 一致 |
| 版本 | 未 bump / 未出包 / 未推送 | `?v=332` | 一致 |

### 9.2 一条口径提醒（引用判据 2 时必须写明比的是哪一对）

`base2 vs after` 的 dump **只有 4/32 相同** —— 因为 `after`（20:42）是**去噪前**脚本拍的、`base2`（22:29）是**去噪后**拍的，**取证脚本变了就不可比，不是产品差异**。判据 2 的正确引用是 **`base2 vs af1`（或 `af2`）= 32/32**。交付文档与 E2 复用这套取证时，请把"基线与产物必须用同一版脚本拍"写进脚本注释。

### 9.3 wide 档 PNG：定位与结论（接受你的处理）

- 三因：`#shell-badge` 未读角标随机有/无（`index.html:64`，在 `#main` 之外）· 侧栏 `--side-hover` 6% 白罩停在 `transition:background .16s` 中间帧 · 其余 92% 是每通道 ±1 栅格噪声。
- 修法（不碰产品）：抓取前摘 `#shell-badge`、归一铃铛 `aria-label`、`mouse.move(1,1)` + `blur()` + 等待 → **背靠背 32/32 逐像素相同**（我已复算）。
- **接受你不用 `*{transition:none!important}` 的偏离**：`transition-property` / `animation-name` 都在 dump 的 75 属性表里，全局禁用会反过来削弱判据 2 的覆盖面。理由成立。
- 结论不变：**PNG 只作取证、不作判据**；判据以 **HTML + dump** 为准（跨会话仍有 1728px / 0.045% 稀疏抗锯齿差）。

### 9.4 时间窗订正（你说宽了，结论不变）

`verify-task-drawer` 的真实假红窗口是 **23:30–23:59**，不是 23:00–00:30 —— `e2e/verify-task-drawer.py:146–152` 要求自动填的时间 **大于当前分钟数**，23:30 之后"下一个半小时整点"跨天变 `00:00`（= 0 分钟），断言必失败。你避开该时段的决定正确，只是窗口比你说的窄。

### 9.5 裁定：**E1 有条件结项**

- **E1 结项**，进度 **8 / 13**。五笔提交入台账。
- **欠账一条（与 H1 那笔同性质）**：**`--full --jobs 1` 需在 23:30–00:30 之外补跑一次，确认 126 绿 / 0 红**。理由：末两笔 `2c55d48`（测试桩）与 `f2bbc2d`（取证脚本）虽都不动产品，但**闸门终态未复跑**（首轮是 125 绿 / 1 红）。由 **E2 开工前第一件事补**，或陛下另开任务补。

### 9.6 E2 建议：全部采纳

1. **第一笔就让 `todayLayout` 被消费**（按 `hidden` 过滤 `TODAY_CARDS`、按 `size` 挂类），并**必须写第一条 UI 写入路径 + bump `todayLayoutAt`** —— 字段恒空时任何"读到脏值"的假设都没被真实数据验证过。
2. 编辑态**复用 `cardSortMode` 那套**（排序模式 + ↑↓ + 恢复默认/完成），不造拖拽；`kind:'deco'` 与 `backfill-bar` 不进编辑面板（按 `kind` 过滤，不做 id 白名单）。
3. 版式两档作用在 **`.today-grid` 的 `grid-template-columns`**（default 档是 `display:block`，需新版式规则），**别改 `.today-col` 内部结构** —— 否则逐字节判据大面积翻红。
4. 新建 `assets/ui/today.css` 须同时改三处（`<link>` / SW `ASSETS` / `make_release.FIXED`）+ 跑 `check_shell`。
5. 天气卡先只登记 `id:'weather'`、`kind:'card'`、`render` 返回空串，接口就绪再填。
6. 若将来改判由 `todayLayout` 接管顺序：按裁定 7.1-1，**单独一笔**写 `cardOrder → todayLayout.order` 迁移。
