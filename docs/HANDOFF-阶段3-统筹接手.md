# 阶段 3 统筹交接 · 2026-12-12 20:10（12 批全部完成 / 收尾四步待启动）

> **这是给你的第一条消息**：读它，你就是阶段 3 的统筹者。**拆分已结束，现在只剩收尾。**
> 前一版停在「11b 待发」，已被本文件替换，**以本文件为准**。

---

## 0. 你的职责边界

**做**：写批次提示词、审交付（三表/五归属/10 项回报）、核验回报、判定放行/打回、授测试例外、维护台账与文档、主持收尾四步。

**不做**：不改 `index.html` / `assets/` / `e2e/`（协调文档除外）、不上线不出包、不替执行会话「顺手修」。

**红线**：不整读 `index.html`（现 14,309 行，用 `grep -n` 定点取）；不用 `git add -A`；不改产品让测试变绿。
**不接受自报数字**：每批至少自己重算一项（复核口径见 §4 第七款）。

---

## 1. 一句话现状

阶段 3 **12 批全部完成**（1–10 + 11a + 11b），HEAD `18e5f88`，已推 origin/main。
`index.html` 26,942 → **14,309 行（−46.9%）**，`assets/ui/` **12 个文件**（11 域 + `notify.js` 2,099 行），版本 **v331**（线上仍 **v317**）。
全量基线：**120 / 118 / 0 / 2 / 0**（`--jobs 1` 约 3,450s；`--jobs 2` 需可用内存 ≥1.8 GB）。

**契约失真已知且已归因**（不是断链）：`contracts.json` missing 比 v330 多 42 条（attrs 61→86、selectors 74→91），
39 条在 `assets/ui/notify.js` 静态命中、3 条是 `data-v` 拼串，**真实断链 0**；`_check_script.mjs` 的
`acts used (literal)` 116 → **95**（`actions defined 269`、`missing handlers: none`，缺口 174 全是字面量随搬迁出 `index.html`）。

---

## 2. 立刻要做：收尾四步（顺序不能反）

### ① 全量确认 —— ✅ 已由 11b 的 `--full` 覆盖，不必重跑

判据已满足：`e2e-logs/20261212-182441/` 120 份日志、绿 118 / 黄 0 / 红 0 / 已知 2（`verify-habit-feedback`、`verify-site-mail`）/ 退出码 0 / 3,450.7s / 起跑可用内存 950 MB / **未用 `--retry`**。
三个产品文件已用 sha256 核对（`index.html 1f08b003` / `notify.js 6e064d44` / `service-worker.js 3c6c71e2`），
其后的 B 笔只动 `docs/` 与 `e2e/contracts.json`。**重跑 57 分钟没有新信息。**

### ② 两个工具口径（三项一起改，单独一笔提交）

1. `tools/gen_ai_context.py`：扫 `assets/ui/*.js`（第 18 条坑，`data-act` 已虚降到 95）；
2. `tools/gen_ai_context.py`：FACTS 行数 `len(split('\n'))` 比 `wc -l` 恒 **+1**（文档写 14,310、实测 14,309），顺手减 1；
3. `tools/gen_contracts.py`：`valid` 判定纳入 `assets/ui/*.js`（v330 时 missing 133 条里 100+ 是搬出去的选择器，11b 后为 177 条）。

改完重跑两个生成器 + `python e2e/check-doc-anchors.py` + `--quick`；`contracts.json` 改动较大时补一次 `--full`。
**判定口径**：valid 应回升到接近 v329 的 933 一档（不是全绿——动态拼串仍会留在 missing，属正常）。

### ③ 部署一次（线上 v317 → v331）

一次把 v318–v331 全部推上去。部署后必须验三件事：
① SW 缓存名已是 `lifeboard-shell-v331`、旧缓存被清；② `assets/ui/*.js` 12 个文件都能 200；
③ 通知路由页在**线上**能渲染（拆分产物最集中的一页）。
**先部署、后修缺陷**——否则线上出问题无法归因（本步必须早于 ④）。

### ④ 修两条 known-red

- `verify-habit-feedback`（P2）：`habitPulse` 选择器没跟 v2 卡（15/17 通过，红项是「动效打在两处」）；
- `verify-site-mail`（P3）：`siteMailLoad` 缺 `render()` 导致面板不重绘（19 通过 / 7 失败）。

两条清单里都写明「补哪一行就绿」。修完各自跑 `--module habit` / `--module notify` 复验，再跑一次 `--full` 收官。

---

## 3. 关键资产

| 文件 | 内容 |
|---|---|
| `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` | **23 条坑全文 + 12 批台账**（每批 commit / 验收 / 行数，累计核账已闭合到 14,309） |
| `docs/PLAN-阶段3-按模块拆.md` | 方案、分层（L0–L5）、`LB` 通道三条约束（§3.4）、验收判据（§9） |
| `docs/CHANGE-MAP.md` | 每次改动的定位地图；§9.4 是通知域全部口径，文末是逐版本日志行 |
| `docs/AI-CONTEXT.md` / `-FUNCS.md` | 模块行范围 / 854 函数索引（行号是快照，漂移就按名字 grep） |
| `docs/PROMPT-阶段3-批1~11.md` + `批11b.md` | 已发提示词，批 11 与 11b 是范本 |
| `_preview-阶段3收益对比-2026-12-11.html` | 收益与代价实测，含「六件事」 |
| `_preview-汇报-背景修改与35条建议-2026-12-11.html` | 35 条原始建议（B 组 24 条大部分未做，是阶段 4 的来源） |

---

## 4. 方法论（这次改造真正的资产）

**一、闭包决定可搬数，不能估。** 实测偏差：批 7 估 76 实 45、批 8 估 67 实 79、批 9 估 36 实 27、批 10 估 77 实 71、11b 估 43 实 45。
可靠做法：候选来自**区间全量函数清单** → 词法遮罩（字符串 / 注释 / **正则字面量**）→ 按括号配平取函数体 → 自由变量 ∩ 顶层声明表 → 迭代到不动点。

**二、逐字节等价是唯一硬证据。** 11b 反向还原 45/45 差异 0。
但还要一条**不依赖比对工具覆盖率**的证据：`git diff` 里被删的行若全是元数据，就证明上一批函数体结构性未动。11b 用它证明了 11a 的 38 个函数体零变化——**两条证据不可互相替代**。

**三、区间端点必须两端都能 grep 到 `^  function`，且要列区间内全部函数。**
11b 首版漏 `siteTplHtmlBody`（唯一调用点在已搬函数内 → 只在「站点邮件模板预览」路径 `ReferenceError`，冒烟不点就不暴露），比语法错更贵。

**四、数据层必须留 L0。** 判据：被 `met`/`countOf`/`streakOn`/`habitDayAcc`/`hasRecords`/`mergeStates` 调 → 留 L0。
已留：`moveMet`、`medScheduledCount`、`notifyLogLater/Norm/Merge`、`habitById`、`dayTasks`、`notifyPlanOf`/`sanitizeNotifyPlan`。

**五、双向 `let` 的判据是「模块侧 `V.x =` 有无赋值点」，不是「宿主侧写点数」。**
宿主侧 8,352–8,362 是 `let` 声明块，当写点会数错（11b 交付初版就错在这里）；`obj.x =` 也会误命中。
`init` 只校验 setter 存在，证不了语义——**写进去生效**必须端到端验。

**六、转发包装要程序化核参数。** 宿主留 1 行包装转发到模块时，形参/实参最容易静默丢失（`notifyRouteSaveCore(silent)`、`notifyTplResetAll(anchor)`）。11b 对 83 条包装做了名称 + 形参数 + 实参三重核对，0 问题。**以后每批都跑**。

**七、核验纪律**：不接受自报数字；每批至少自己重算一项；红项先按第 13 条（内存）/ 第 20 条（时间）判，再怀疑搬移；以 `git show --stat` 为准；
报哈希**必须带算法**（11b 报的六个十六进制是 sha256，不带算法时无法快速验证）；mtime 晚于起跑不可怕，要证明的是**首个读取该文件的用例是否晚于 mtime**。

---

## 5. 我犯过的错（新统筹可直接避开）

| 错 | 教训 |
|---|---|
| 用关键词 grep 当候选清单 | 批 7 漏 17 个、批 10 漏 5 个（546 行）；11b 漏 `siteTplHtmlBody` |
| 用区间长度当函数体量 | `algoModal` 570→94、`viewNotifyRoute` 1,115→146 |
| 只核区间两端 | 中间夹着别的域的函数（批 5 夹 habit 3 个、批 10 夹 settings/landing） |
| 交付 3/4 分开 | 中间态白屏（`LB.ui.x` 未定义），必须合并 |
| 台账让执行会话填自己 SHA | 自引用死循环，多出一笔 C。**台账由统筹填** |
| 给行号不重量 | 每批搬移后行号会漂，写提示词前必须重 grep |
| 拿文档里的行数当实测 | `gen_ai_context.py` 恒 +1（14,310 vs 14,309）；台账一律用 `wc -l` |
| 信「我比对过」当唯一证据 | 还要一条不依赖比对工具的：diff 删除行全为元数据 / sha256 |

---

## 6. 环境与工具

- Python（唯一正确解释器）：`C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe`
- PHP：`php82/php.exe`，需 `mbstring openssl curl fileinfo pdo_mysql mysqli gd zip intl sodium pdo_sqlite sqlite3`
- 推送按第 21 条：直连（`-c http.proxy= -c https.proxy=` 最快）→ `127.0.0.1:7890` → 裸 push。11b 两笔**直连一次成功**。
- 全量：`--full --jobs 1`（可用内存 <1.8 GB）或 `--jobs 2`；基线 **120 / 118 / 0 / 2 / 0**
- 已知红只有 `verify-habit-feedback`、`verify-site-mail`（收尾第 ④ 步修）

---

## 7. 接手后第一句该说什么

> 读 `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` 的批 11b 事实与第 23 条坑，按统筹交接 §2 走收尾四步。第 ① 步以 11b 的 `--full` 为准不重跑，先做第 ② 步的三项工具口径，做完停一次等我批。
