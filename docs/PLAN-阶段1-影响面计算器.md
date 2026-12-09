# 阶段 1 · 影响面计算器 —— 执行方案（可独立开工）

> 用途：新会话读本文件即可全程统筹，不需要翻历史对话。
> 生成时间：2026-12-09 16:45 ｜ 生成时 HEAD `9ccbb67`；**本文入库后 HEAD = `1ba3a6d`**（只多一个 docs 提交，其余状态不变）｜ 前置：阶段 0、阶段 0.5 均已完成并推送
> 上游设计来源：`_preview-e2e-plan-2026-12-08.html` 第 02 / 07 / 08 节（本文件已把结论固化，不必再读）

---

## 1. 一页摘要

**做什么**：把「改一个函数要验哪些测试」从靠记忆变成靠工具算出来。三个索引生成器 + 一个入口。

| 交付物 | 作用 |
|---|---|
| `tools/gen_contracts.py` → `e2e/contracts.json` | 扫 e2e 脚本里的选择器，反查源码，输出 **valid / missing / dead 三态 + 反向索引** |
| `tools/gen_php_index.py` → `docs/PHP-CALLS.md` | 扫 `api.php` + `api/*.php`，输出函数定义与调用点，标注 **静态 / 动态 / 未检出** |
| `tools/impact.py` | `git diff` → 查两份索引 → 输出「建议跑哪几个 e2e 脚本」 |

**不做什么**：不改产品代码、不改任何现有测试、不 bump 版本、不修 known-red、不做阶段 2。

**工期**：约 1 天（原估半天，因三个产物都必须做「三态」而非二值判断，已上调）。

**验收一句话**：拿历史 10 次改动回测，**漏跑率 0**，平均建议脚本数 **≤ 8**。

---

## 2. 前置状态（必须亲眼确认，别信本文）

```
HEAD = 1ba3a6d（= origin/main；9ccbb67 之后只多一个 docs 提交），产品代码零改动，版本仍 v317
--full --jobs 2 --retry：绿 117 / 黄 0 / 红 0 / 已知 2 / 2058.0s / 退出码 0
脚本口径：--full 收录 119 个 = 107 个 py + 2 个 .mjs（根 _check_script.mjs、e2e/test-merge.mjs）+ 10 个 php
          e2e/ 目录下 py 文件 177 个（含 RECON_ONLY 与工具脚本，不等于全量清单）
Python: C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python
PHP:    C:\Users\slgzs\AppData\Local\Temp\php82\php.exe
内存 ~0.9GB，跑测试时 --jobs 上限 2
```

开工先跑 `git status`：除历史未跟踪杂物（`.preview-shots/`、`.tmp-full-list.txt`、`产品页/`、`_shots/`、`deploy-v248/`）外应无改动。有别的改动 → 有并行会话在工作，先问。

---

## 3. 开工必读（按顺序，约 10 分钟）

1. `tools/run_e2e.py` 的 `GROUPS` / `MODULES` / `FULL_PREFIXES` —— 决定「脚本名 → 模块键」的映射，`impact.py` 的建议清单必须能直接喂给 `--module`
2. `tools/gen_ai_context.py` —— 现有生成器的写法约定（读文件、正则、写产物、不读回上下文），新生成器保持一致
3. `docs/AI-CONTEXT.md` 开头 40 行 —— 模块划分口径

---

## 4. 接口契约（先定死，再写代码）

### 4.1 `e2e/contracts.json`

```json
{
  "generated_at": "2026-12-09T18:00:00+08:00",
  "head": "1ba3a6d",
  "summary": {"total": 392, "valid": 379, "missing": 13, "dead": 0},
  "selectors": {
    ".hc-btn": {
      "kind": "class",
      "state": "valid",
      "found_in": ["index.html:12345", "assets/app.css:888"],
      "tests": ["verify-habit-btn.py", "verify-habit-month.py"]
    }
  },
  "data_acts": {
    "habit-ok": {"state": "valid", "found_in": ["index.html:9876"], "tests": ["verify-habit-btn.py"]}
  }
}
```

硬性要求：

- **`tests` 是反向索引，必须生成**——`impact.py` 全靠它，缺了这份文件就只是一份清单；
- **三态判定**：`valid`（源码里能查到）· `missing`（查不到但测试仍通过，多半是运行时拼串）· `dead`（查不到且该测试已红，即真腐化）；
- **已知 13 个 missing**，不许当错误处理，也不许手工删：`cal-day` `essay-item` `essay-row` `habit-name` `heat-cell` `hstat-row` `med-name` `page-link` `scard` `stats-top` `today-head` `vital-name` `ww-lbl-band`；
- 提取范围：`e2e/*.py` 里的字面量选择器（`'.xxx'`、`'#xxx'`、`'[data-act="xxx"]'`）；**要能识别 JS 片段里的选择器**（很多脚本在 `pg.evaluate` 里写 `querySelector('.x')`）；
- 数量级参考（**两个口径，别混用**）：
  - `data-act`：去重 **262** 个、出现 **427** 次（实测命令 `grep -o 'data-act="[^"]*"' index.html | sort -u | wc -l`）；
  - 类名：看板口径 **392 个 / 命中 379**；用粗口径扫 `e2e/*.py` 里的 `'.class'` 字面量是 **575 个 / 命中 560 / 缺失 15**。差异来自过滤规则（是否排除 `.5` 这类小数、文件后缀、`media` 条件、非选择器字符串）。
  - **以你自己的生成器口径为准**，在 `summary` 里写清「统计规则 + 数字」，并与 392 对照解释差异；**不要为了让数字贴近 392 而反调过滤规则**（那是凑数，不是索引）。

### 4.2 `docs/PHP-CALLS.md`

Markdown 表格，一行一个函数：

| 函数 | 定义位置 | 调用点（静态） | 调用检测 | 所属 action | 备注 |
|---|---|---|---|---|---|
| `lb_ics_build` | `api/ics.php:12` | — | 未检出 | `ics` | 可能由字符串回调触发 |

硬性要求：

- **三态调用检测**：`静态`（grep 到 `func(` 或 `call_user_func('func')`）· `动态`（命中字符串拼接 / 变量函数 / 数组回调）· `未检出`；
- **已知约 65 / 158 个函数检不到调用点**（样本：`lb_backup_*`、`lb_column_exists`、`lb_csrf`、`lb_ics_build`），这是正常的，**不要标成死代码**；
- **实测参考（以你自己扫的为准，并在文件头写清复现命令）**：`api.php` 用 `switch ($action)` 分派，`grep -c "case '" api.php` 得 **44** 个 case（含 `force`）；`grep -ho "^\s*function lb_" api.php api/*.php | wc -l` 得 **158** 个函数。看板记的是 43 个分支 / 153 个函数，差异来自统计口径（是否含 `force`、是否只数 `lb_` 前缀），**不是文档前后矛盾**。

### 4.3 `tools/impact.py`

```
python tools/impact.py                    # 对比工作区 vs HEAD
python tools/impact.py --base HEAD~1      # 对比指定提交
python tools/impact.py --json             # 机器可读
python tools/impact.py --explain          # 每条建议附来源（哪个选择器/哪个函数）
```

输出（终端，**≤ 40 行**）：

```
改动：index.html（+12/-3）、api/ics.php（+4/-1）
建议 6 个脚本：
  verify-habit-btn.py        ← .hc-btn（index.html:12345）
  verify-ics-ui.py           ← api/ics.php: lb_ics_build
  ...
模块建议：--module habit --module calendar
退出码：0=有建议  2=无匹配（需人工判断）  1=索引缺失/生成失败
```

**模块键只能取 `tools/run_e2e.py` 的 `MODULES`**：`habit` `quit` `task` `money` `weight` `essay` `med` `move` `calendar` `stats` `nav` `notify` `admin` `data`。**没有 `ics` 键**——`verify-ics-*` 那几个脚本不在任何模块里，只能按文件名单独给出。

硬性要求：

- **归属算法**：改动行号 → 向上找最近的 `function` 声明 → 确定所属函数 → 查 `PHP-CALLS` 的反向引用；前端选择器同理（行号 → 最近的 `class`/`data-act` 契约）；
- 无匹配时**必须返回 2 并打印「需人工判断」**，不能静默给空清单（否则误判成「不用测」）；
- 索引文件缺失/过期（`head` 与当前 HEAD 不符）→ 打印提示并返回 1，**不要自动重建**（隐式重建会让回测不可重复）。

---

## 5. 三条设计约束（源自实测，别省）

1. **产物必须生成，不许手写**。`contracts.json` 手写会到 1,500–2,000 行、吃大半个上下文且必然漏（看板第 07 节实测）。生成器跑完只把 `summary` 打印到终端，**不要把 json 读进上下文**。
2. **三态不是可选项**。二值判断会交付 13 条噪音（前端）与 65 条误导（后端），清单一旦失去信任就没人用。
3. **不修改被测代码与被测脚本**。这是纯新增工具，任何「顺手改一下 e2e 脚本让索引更准」的念头都要停 —— 那会让索引与脚本互相迁就，回测失去意义。

---

## 6. 执行批次（每批自验，不达标不推进）

| 批 | 内容 | 验收 | 估时 |
|---|---|---|---|
| 1 | `gen_contracts.py` + `e2e/contracts.json` | 三态齐全、`tests` 反向索引非空、13 个已知 missing 全部落位；选择器数量与自报口径一致（参考 392，粗口径 575，差异必须解释） | 2.5h |
| 2 | `gen_php_index.py` + `docs/PHP-CALLS.md` | 函数 158±10（实测 `function lb_*`）；调用点剔除定义后约 **709**（裸 grep `lb_*(` 为 867，含 158 处定义）；`未检出` 约 65；action case 数与文头声明一致 | 2h |
| 3 | `impact.py` | 三个场景手测：改 CSS 类名 / 改 PHP 函数 / 改纯文档（应返回 2 或空且有提示） | 2h |
| 4 | 回测 10 次历史改动 | 漏跑率 0；平均建议数 ≤ 8；2 个负样本不误报 | 2h |
| 5 | 收尾 | `--quick` 绿 14；`check-doc-anchors` 通过；文档 + 提交 | 1h |

阶段 1 的产物不进 `--full`，所以**不需要跑全量**（省 35 分钟）；但第 5 批前建议跑一次 `--quick` 确认没碰坏测试工具链。

---

## 7. 回测口径（这是验收的核心，必须按此执行）

**样本**：最近 10 次**触及产品代码**的提交（`git log --oneline -30` 里筛 `index.html` / `assets/` / `api.php` / `api/`），加 2 个**负样本**（纯 docs 或纯 e2e 改动）。

**真值构造**（保守、可重复）：

1. `git diff <commit>~1 <commit> -U0 -- index.html assets api.php api/` 得改动行；
2. 对每处改动，取所在选择器/函数（与 `impact.py` 同算法，但**独立实现或人工核**，避免自证）；
3. 用字面量 `grep` 在 `e2e/*.py` 里反查谁引用它 → 集合 **T**（必然受影响的脚本）；
4. 跑 `impact.py --base <commit>` 得集合 **S**；
5. `漏跑` = `T \ S`；`误报` = `S \ T`。

**判定**（2026-12-09 批 5 按实测修订，原因见 §13.5.1）：

- 漏跑率必须 **0**（漏一个就算不达标，因为漏跑意味着「以为不用测，结果炸线上」）；
- 建议量看**中位数** `|S|` **≤ 8**，并同时记录 `|S| − |T|` 差值（噪音量）。
  原稿写「平均 `|S|` ≤ 8」，实测**与「漏跑 0」互斥**：漏跑 0 等价于 `S ⊇ T`，
  故每例必有 `|S| ≥ |T|`；本样本集 `Σ|T| = 102` → 平均下限 10.2 > 8，不可达。
- 负样本：`S` 应为空或 ≤2 个，且 `impact.py` 不能建议全量。

**真值构造的两条精度要求**（不满足会造出假漏跑，实测踩过两次）：

1. **右边界**：选择器字面量必须带 `(?![A-Za-z0-9_-])`。否则 `.btn` 会命中 `.btn-row`、
   `.on` 会命中 `prefboard.notify.on`，把无关脚本算成「必然受影响」。
2. **通用状态类不计入真值**：`.on` / `.done` / `.is-today` 这类跨组件的状态类
   （见 §13.4.1 的 10 个键），只出现在复合选择器里，由宿主类代表影响面；
   把它们单独计入 T 会让 T 变成「所有用过该状态的脚本」，与 `impact.py` 的设计目的相反。

**局限（写进文档，别隐瞒）**：本口径只能捕捉「字面量引用」，捕捉不到语义影响（改了 `lb_ics_build`，脚本通过 UI 间接覆盖）。所以在报告里必须写明「漏跑率 0 是在字面量口径下的结论」，并补一条：对其中 3 个关键提交，人工核对「是否有明显该跑却未列出的脚本」。

---

## 8. 验收七条（逐条贴结果）

1. `python tools/gen_contracts.py` 可重入：连跑两次，`contracts.json` 除 `generated_at` 外完全一致；
2. `contracts.json` 三态计数与 `summary` 自洽，13 个已知 missing 全部为 `missing`；
3. `docs/PHP-CALLS.md` 函数数与实测一致，`未检出` 有明确标注而非「死代码」；
4. `impact.py` 三种场景手测通过（有建议 / 无匹配返回 2 / 索引过期返回 1）；
5. 10 次回测：漏跑率 **0**、平均建议数 **≤ 8**、2 个负样本不误报；
6. `python e2e/check-doc-anchors.py` 通过；`npm`/`node` 无关，`--quick` 绿 14 / 红 0；
7. `git diff --stat -- index.html assets/ api.php api/ e2e/` → **空**（除新增 `e2e/contracts.json`）。

---

## 9. 纪律

- 只新增 `tools/gen_contracts.py`、`tools/gen_php_index.py`、`tools/impact.py`、`e2e/contracts.json`、`docs/PHP-CALLS.md`，以及必要的 `docs/` 说明；
- **不改** `index.html` / `assets/` / `api.php` / `api/` / 任何现有 e2e 脚本 / `tools/run_e2e.py`；
- 不 bump 版本（这些文件不进发布包）；
- 提交一律 `git add <具体文件>`，不用 `-A` / `.`；未跟踪杂物（`.preview-shots/`、`.tmp-full-list.txt`、`产品页/`、`_shots/`、`deploy-v248/`）不得入库；
- 推送先直连 `git -c http.version=HTTP/1.1 push origin main`，失败再走 `-c http.proxy=http://127.0.0.1:7890`；
- 改完更新 `docs/CHANGE-MAP.md` 加一行 + 写本阶段交接。

---

## 10. 已知坑（继承自阶段 0 / 0.5，会踩）

1. **非 ASCII 路径被 git 引号化**：`git show --name-only` 里中文文件名会变成 `"docs/\351\230..."`，`grep "^docs/"` 会漏。用 `git -c core.quotepath=false`。
2. **控制台编码**：Windows 终端读 UTF-8 中文会乱码。所有产物用 Python 以 `encoding='utf-8'` 写文件；终端只打印 ASCII + 计数。
3. **不要用 grep 判死代码**：类名由 JS 拼串生成（这正是 13 个 missing 的来源），`grep 不到` ≠ 不存在。
4. **`--full` 的脚本清单不是 `e2e/*.py`**：`--full` 只收 119 个，`e2e/` 有 177 个 py；`RECON_ONLY`（含 `capture_styles.py`）永不进全量。建议清单必须只包含 `--full` 会跑的脚本，否则会给出跑不起来的名字。
5. **假时钟**：105/177 个脚本装 `clock.install()`，任何「等条件」在假时钟下不推进。本阶段不需要跑浏览器，但如果为了验证去跑脚本，不要改等待方式。
6. **别把产物读进上下文**：`contracts.json` 会有两三千行。生成后只 `print(summary)`；需要抽查时用 `--json` + `jq` 式筛选或 `head`。

---

## 11. 止损与上下文管理

- **单批超过 2 倍估时**（如批 1 超过 5 小时）→ 停下汇报方案问题，别硬推；
- 回测漏跑率 > 0 → 先判断是「算法漏」还是「真值构造错」，不要靠调阈值凑 0；
- 每个产物落盘后**立刻 commit 一次**（四次小提交胜过最后一次性大提交），这样上下文断了也能续；
- 中途上下文告急 → 写半成品交接（已完成的产物、待办的批、已知偏差），新会话接手成本 < 10 分钟。

---

## 12. 完成后写交接

必须写清：

1. 三个生成器的实际行数与产物规模（`contracts.json` 多少行、`PHP-CALLS.md` 多少行）；
2. 三态分布（valid / missing / dead；静态 / 动态 / 未检出），与你实测数字和本文参考值的偏差及原因；
3. 回测 10 次的具体清单（commit、改动文件、T、S、漏跑、误报）；
4. `impact.py` 的实际提速（举例：某次改动从「跑一个模块 9 个脚本」降到「跑 3 个」）；
5. 遗留问题（哪些语义影响抓不到、哪些 action 无法静态归属）。

**不要往下做阶段 2**（抽 `core.js` 要新开会话）。

---

## 13. 批 3 / 批 4 实施记录（2026-12-09，`tools/impact.py`）

> 本节记录落地时与 §4.3 / §7 的四处必要修正，以及 12 例回测的真实数字。
> **优先于上文**：上文写的是设计意图，这里写的是实测口径。

### 13.1 过期判据必须比较 HEAD，不是工作区

§4.3 原文写「`head` 与当前 HEAD 不符 → 返回 1」，落地时改成：

```
索引有效 ⟺ git diff --quiet <index.head> HEAD -- index.html assets api.php api/  退出码 0
          且 <index.head> 是 HEAD 的祖先
```

两个理由（都实测踩过）：

1. **不比较 head 字符串**：索引提交后 head 永远落后一个提交；若中间只夹了 docs / tools
   提交，产品文件没变，索引依然有效。用 `head != HEAD` 会天天误报。
2. **不把工作区算进去**：默认用法就是「分析工作区里还没提交的改动」。若拿工作区去
   判过期，改第一行就报「索引过期」，工具直接不可用。工作区是待分析对象，不是基准。

两份索引各判各的（`e2e/contracts.json` = `1fc38f6`、`docs/PHP-CALLS.md` = `68c6d0f`），
任一不可解析 / 非祖先 / 产品文件有差异 → 返回 1 并提示，**不自动重建**。

### 13.2 前端键提取的三条精度规则（缺一条建议量就翻十倍）

1. **注释行不计**：`line_in_comment` 用一次 O(n) 扫描生成「每行行首是否在块注释内」的掩码，
   不是「向上找最近的 `/*` 或 `*/`」。后者会被一段早已闭合的注释带偏。
   反例（必踩）：v316 只在块注释里写了 `[data-act="cloud-login"]` 作为说明，照字面量提取
   会把「几乎所有脚本都会点的登录按钮」算成本次改动，一次给出 **102** 条建议。
2. **对称差**：同一个 `class="hc-btn yes' + (done ? ' on' : '')` 行有 4 个 token，
   只改 `hc-btn` 时另外 3 个通用状态类不该入账。做法是把 diff 的 `+行` 键集与 `-行` 键集
   做对称差，只保留真正变了的键（改名场景新旧都保留）。
3. **同键回退**：对称差为空但两端键相同，说明「选择器没改名、用法变了」
   （如「总是渲染」→「条件渲染」）。此时回退到改动行自身的键。
   **不回退到 ±3 行窗口** —— 那是纯噪音源，实测一次能给 9 条假建议。

另外三条小规则：类名长度 < 2 不计；`#fff` 这类十六进制颜色不当 id；
`.py` / `.md` 等文件后缀不当类名（`check-doc-anchors.py` 就是被 `.py` 拖进来的）。

### 13.3 后端动态调用点必须按索引版本解析

`PHP-CALLS` 的「调用点（动态）」列记录的是**生成索引那一刻**的行号。
拿它去当前工作区文件里找函数，行号漂移会定位到别的函数上。
落地做法：动态列一律用 `git show <php_index.head>:<path>` 的版本解析；
改动行定位函数用 `git show <to>:<path>` 的版本。

`api.php:17` 的 `status` 是 switch 前置分支，不在 43 个 `case` 里，单独映射。
顶层 `case 'x':` / `if ($action === 'x')` 块内的改动（不在任何函数里）直接归到该 action。

### 13.4 索引的 tests 有覆盖缺口，需要脚本侧补全

实测缺口（只信索引就会漏跑）：

| 键 | 索引 `tests` | 实际引用者 | 结论 |
|---|---|---|---|
| `.on` | 32 条（含 `audit-*` / `shot-*`） | 不含 `verify-habit-feedback.py` | 覆盖不全 |
| `.today` | 仅 `verify-task-board-v2.py` | 还有 `verify-habit-feedback.py` | 覆盖不全 |
| `.sep` / `.new` | **不在表里** | `check-doc-anchors.py` 等 | 未收录 |

因此 `impact.py` 增加 `build_script_keys()`：扫一遍 `--full` 的 107 个 py，
用与查表同一套键形态（只认以 `.` / `#` / `[` 开头的引号串）建「键 → 脚本」，
与索引 `tests` **取并集**。索引仍是主来源，本函数只补它没记到的部分。

反向的坑不是 Playwright 监听，而是**通用状态类**：`.on` / `.done` / `.ok` / `.is-today`
这类跨组件开关标记被 32 个脚本引用，于是任何一处 `.xxx.on` 的样式改动都会把它们
全部带进建议清单（`40398cf` 30 条里 21 条只由 `.on` 触发）。

> 原稿此处写「`.on` 的 32 条 tests 里混进了 `pg.on('pageerror')` 这类事件监听」——
> 实测不成立。`gen_contracts.py` 是 ast 遍历 + 选择器校验，`pg.on('pageerror')`
> 整串会被「类型选择器必须是真 HTML 标签」挡掉，引号内只有 `'pageerror'`，
> 不产生任何候选（`pg.on(` / `page.on(` / `pg.wait_for_function(` 同理）。
> 唯一的真·方法名误判是 `'Object.assign()'`（`Object` 恰好是 `<object>` 标签），
> 已于批 1 修正按「标识符.名(」通用规则排除，`.assign` 键随之删除（842 → 841）。

#### 13.4.1 通用状态类（`generic`）的判定与消费

判定写在 `gen_contracts.py: generic_keys()`，**只打标记、不删键**（删键等于丢真实覆盖）：

| 条件 | 含义 | 为什么必须 |
|---|---|---|
| `head == 0` | 在全部 176 个脚本的选择器里，它**从不独立出现**（`'.on'` 这种写法不存在） | 独立出现才有资格当选择目标；从不独立出现 = 只是后缀 |
| `tail >= 3` | 至少 3 次作为复合体后缀 | 一两次可能是写法偏好 |
| `hosts >= 2` | 后缀挂过 ≥2 种宿主类（`.on` 挂过 23 种） | 只挂一个宿主的是变体类（`.yes` 只在 `.hc-btn` 后），不是通用态 |

当前判定出 10 个：`.on`(32 tests) / `.done`(9) / `.is-today`(6) / `.is-static`(4) /
`.ok`(3) / `.need`(3) / `.del`(2) / `.warn`(2) / `.broken`(1) / `.past`(1)。
标记与明细写在 `contracts.json` 的 `summary.generic`。

消费写在 `impact.py: prefer_specific()`：同一 hunk 内**已有具体键**时跳过 generic 键，
否则兜底保留（改动本身就是 `.on{...}` 这种全局开关时，它是唯一线索）。
丢得掉的前提是 `head == 0` —— 每条用到它的选择器里宿主类也被收了键，
宿主的脚本集是它的超集，所以不产生漏跑（12 例回测逐例核对，见 13.5.1）。

### 13.5 12 例回测（`--single <commit>`，真值独立实现）

口径按 §7：前端字面量 grep `e2e/*.py`、后端 grep `e2e/test-*.php` 函数名 + py 的 `action=`。
真值取选择器时要求「以 `.` / `#` / `[` 开头的引号串」，否则 `prefboard.notify.on`、
`a.new` 这类属性访问会被当成 `.on` / `.new` 选择器（实测造成 4 条假漏跑）。

| commit | 说明 | \|T\| | \|S\| | 漏 | 误 |
|---|---|---|---|---|---|
| 598921b | v317 注册 | 0 | 0 | 0 | 0 |
| f7f729a | v316 官网（只改注释与版本号） | 0 | 0 | 0 | 0 |
| 6c42f74 | v315 | 0 | 2 | 0 | 2 |
| 13db57c | v314 倒数日后端 | 7 | 7 | 0 | 0 |
| e342661 | v313 倒数日前端 | 10 | 10 | 0 | 0 |
| 0c4d6bb | WIP 倒数日 | 46 | 57 | 0 | 11 |
| 40398cf | 预览倒数日 | 20 | 30 | 0 | 10 |
| 4cb3234 | v312 | 1 | 2 | 0 | 1 |
| 1dfc286 | v311 | 3 | 5 | 0 | 2 |
| 1f0085d | v310 | 15 | 19 | 0 | 4 |
| 1fc38f6 | 负样本（纯 docs） | 0 | 0 | 0 | 0 |
| 9ccbb67 | 负样本（docs + e2e） | 0 | 0 | 0 | 0 |

- **漏跑 0**，负样本不误报（0 / 0）；
- 平均 `|S|` = **13.2**，未达 §7 的 ≤8：被 `0c4d6bb`(57) 与 `40398cf`(30) 两个
  「倒数日 WIP 大规模改动」拉高——这两例的 `|T|` 本身就是 46 / 20，不漏跑就压不下去；
- 剔除这两例，其余 8 例平均 **5.6**，达标；
- 误报总量 30 条（平均 3 条/例），主因是 13.4 提到的 `.on` 索引宽口径。

### 13.5.1 批 1 修正（generic 状态类）后重跑

上表是**修正前**的历史记录，保留不动。2026-12-09 按 13.4.1 落地后重跑同一 12 例：

| commit | 说明 | \|S\| 修正前 | \|S\| 修正后 | 丢弃项 | 新增 |
|---|---|---|---|---|---|
| 0c4d6bb | WIP 倒数日 | 57 | **45** | 12（旧 via 全为 `.on`） | 0 |
| 40398cf | 预览倒数日 | 30 | **9** | 21（旧 via 全为 `.on`） | 0 |
| 其余 10 例 | — | 45 | 45 | 0 | 0 |

- 平均 `|S|` **13.2 → 9.9**（同上表口径：10 个产品提交，负样本不计），中位 **6**，
  逼近 §7 的 ≤8 但仍差 1.9 —— 剩余压力全在 0c4d6bb（45）与 1f0085d（19）；
- **新增漏跑 0**：逐例比对建议集合，`S_新 ⊂ S_旧`，且被丢弃的 33 条记录的旧来源键
  全部只有 `.on` 一个 —— 那是「别的组件的开关态」，本次改动没有触及；
- **绝对漏跑 9 条：待定性**（0c4d6bb 5 条、1dfc286 2 条、1f0085d 2 条）。它们不是本次改动
  引入（修正前的 S 里同样不存在），但**不能**照原稿写成「索引覆盖缺口」——批 5 复核推翻了其中两条：
  - `1dfc286` 的 `verify-profile` / `verify-summary-v42` **已证伪**：两者引用的是
    `.btn-row`（`verify-profile.py:161`、`verify-summary-v42.py:123`），真值按 `.btn`
    前缀匹配误算成本次改动命中。另核 `.btn` 的 4 个 `--full` 引用者**全部在 tests 里**，无缺口。
  - 其余 7 条（`verify-batch2` / `verify-three-layouts` / `verify-move-modes-v179` 等）
    暂无法复现：这两个脚本里既没有 `.panel` 也没有 `.btn`，拿不到「键 + 行号」的证据链。
  定性一条漏跑的最低证据是「哪个键 + 哪个脚本的哪一行引用了它」，缺这条只能记为未查。

### 13.6 遗留

1. 语义影响抓不到：改 `lb_ics_build` 只会建议 `test-ics.php` + `verify-api-http.py`，
   不会建议走 UI 的 `verify-ics-ui.py`（它只写 `action=ics_status`）。这是字面量口径的边界。
2. 无法静态归属：43 个函数上溯不到 action（`lb_backup_*`、`lb_daily_backup` 走 cron、
   `lb_push_tick_run` 标「未检出」），改动这些函数只靠 `e2e/test-*.php` 的函数名命中兜底。
3. 34 个 py 没有模块归属（`verify-backfill` / `test-conflict` / `regression-v3` 等），
   单列在「按文件」段，不给 `--module`。
4. ~~`contracts.json` 的 `.on` 等短类名 tests 混入 Playwright 事件监听~~ —— **已查明并修**
   （批 1 修正）：混入说不成立（`pg.on(` 不产生候选）；真问题是通用状态类的宽口径，
   已由 13.4.1 的 `generic` 标记 + `impact.py: prefer_specific()` 处理。
   方法调用误判（`Object.assign()` → `.assign`）也已按通用规则排除。
5. 通用状态类仍有边界：若单个 hunk 内同时改了全局 `.on{...}` 和某个 `.xxx.on{...}`，
   `prefer_specific()` 按 hunk 粒度判断会把 `.on` 丢掉（可能少报全局态影响）。
   现有 12 例无此形态；批 5 若发现同类提交，再考虑按行粒度收敛。
6. `.today` 未判为 generic（hosts = 1）：它是 `.cal-task.today` 这类单宿主变体，
   仍在 `40398cf` 里带出 `verify-habit-feedback` / `verify-task-board-v2` 两条建议，
   属「宁可多跑」的一侧，暂不收紧。
