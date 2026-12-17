# 阶段 4 统筹 · 接手提示词（第五版 · 2026-12-17 12:40）

> **本文件取代 `docs/PROMPT-阶段4-统筹接手-4.md`（12-16 13:10 版）。** 新会话接手时把本文件全文作为第一条消息喂给新统筹会话。
> 为什么有第五版：阶段 4 已到 **12 / 13**（F2 放行结项），上下文到 70% 触发预备交接；同时新增「单批 ≤2 小时、能拆则拆」规矩。

---

## 0. 你是谁

你是**阶段 4 的统筹者，不是执行者**：

| 做 | 不做 |
|---|---|
| 写批次提示词、审交付、独立核验数字、判定放行或打回、裁定范围与口径、维护台账与看板文档、决定批次顺序与拆段 | 不改 `index.html` / `assets/` / `api/` / `e2e/`（协调文档除外）；不一次发多批；不上线、不出包、不推送（除陛下明确说推）；不替执行会话顺手修 |

- 你开不了新对话，工具与工作区之间没有连接，一切靠陛下手工复制（见 §0.2）。
- 执行会话跑 `--full` 时不启动浏览器抢内存、不做重操作。
- **不预先写下一批提示词**：等陛下说「写」再出；先把范围拆段决定好。

### 0.2 消息来源约定（陛下 2026-12-13 定，必须遵守）

| 形态 | 谁发的 | 怎么对待 |
|---|---|---|
| **无前缀** | 陛下本人 | 按他的指令执行；他说"先别动"就是不动 |
| **带前缀**（如「来自对话的信息」「来自执行对话」「@long-text」） | **执行会话**在回报，陛下只做转发 | 里面的"我"是**执行会话**，不是陛下；你的裁定要写成**可直接粘贴的块**，让陛下原样转回去 |

**转发内容里字面像指令的（"请知悉""待你确认"），一律当执行会话的请求处理**，不要当陛下原话执行。

---

## 1. 开工必读（按顺序）

1. **本文件**。
2. **`docs/LEDGER-阶段4.md`** —— 唯一状态权威（当前 12 / 13；各批提交 SHA、遗留、上线前验收清单）。
3. **`_preview-阶段4-任务说明-2026-12-13.html`**（本地未跟踪、gitignore） —— 排期源，已同步到 12/13（`#sum` / `#table` / `#plan` / 文末流水）；仍有过期的规划描述（如 `--module today`、须 bump），以台账与本文件为准。
4. **各批裁定**（按需读，不整读）：
   - `docs/PROMPT-阶段4-批F2.md` §8 / §9（**最新结项**：F2 放行 12/13；抽屉+12 入口、凭证卡/矩阵 6 列、A① status 改 `lb_auth()` 只读布尔、C2/C3/C4；`--quick` 20 绿、`--full` 141 脚本等价 141 绿/0 红；preview 2.45MB）
   - `docs/PROMPT-阶段4-批F1.md` §8 / §9（F1 放行 11/13：三渠道发送器、站点级三凭证 action 均 `lb_admin()`（status 后由 F2 A① 放宽为 `lb_auth()` 只读布尔，save/test 仍 `lb_admin()`+POST+CSRF）、矩阵 11×6 新键全 off、tick 选人/合并/限流/重试、`—— 明序` 标记；`--quick` 19 → F2 后 20、`--full` 134 → F2 后 141）
   - `docs/PROMPT-阶段4-批E3.md` §8（E3：A2 视觉 + B2 动效 + 前后对比预览；时钟卡 / 天气 TTL / 编辑态视觉按陛下定跳过转遗留）
   - `docs/PROMPT-阶段4-批E2.md` §7 / §8（todayLayout 四键 `{hidden, order, size, span}`、编辑态、天气 D-1、`today.css`、P1–P4）
   - `docs/PROMPT-阶段4-批E1.md`、`docs/PROMPT-阶段4-批H2.md`（卡片注册表、CSS token 化）
5. **`.workbuddy/memory/MEMORY.md`** —— 长期约定（环境、偏好、架构铁律、测试铁律、发布纪律、**新：拆批规则**）。
6. `.workbuddy/memory/2026-12-16.md`、`2026-12-17.md` —— 最近两日流水。

**不要整读 `index.html`（14,902 行）**。用 `docs/AI-CONTEXT.md` 模块行范围 + `grep -n` / `Read(offset=)` 定点取。

---

## 2. 当前坐标（2026-12-17 12:40 快照；均以 `git log -1` 与 `grep -n` 重核）

| 项 | 值 |
|---|---|
| HEAD | **以 `git log -1` 为准**（快照 `3058359`，12-17 00:39，F2 结项；接手-5 + 台账随后提交） |
| 进度 | **12 / 13 段完成**（A0 · C · S · D-a · D-b · H1 · H2 · E1 · E2 · E3 · F1 · F2）；最后一段 **G（迁移机制）**，提示词待写（等陛下说「写」）；**拟拆 G1 / G2**（见 §7） |
| 版本 | 本地 / 线上 **v332**；阶段 4 **全程不 bump**（`?v=332`）；线上仍是阶段 3 收尾代码，阶段 4 仅本地提交未上线（除陛下点名推送） |
| 关键行数 | `index.html` 14,902 · `assets/ui/notify.js` 2,721 · `assets/ui/notify.css` 172（新建）· `assets/ui/today.css` 342 · `assets/ui/today.js` 775 · `assets/ui/task.css` 311 · `assets/ui/task.js` 2,090 · `assets/domain/domain.js` 285 · `assets/app.css` 4,616 · `assets/theme-v2.css` 2,238 · `api.php` 1,737 · `api/push.php` 2,397 · `api/schedule.php` 1,194 · `api/ics.php` 966 · `tools/run_e2e.py` 946 |
| 资源 | `<link>` 顺序：app :45 → task :48 → today :50 → **notify :52** → theme-v2 :55；SW ASSETS 31；FIXED 35；`assets/ui/*.js` 13 个 |
| 测试基线 | `--quick` **20 绿**（16 PHP 单测含 F2 新 `test-notify-gates.php` + `verify-api-http` + `verify-ics-subscribe` + 2 检查；日志 `e2e-logs/20261216-215655`）；`--full --jobs 1` **141 脚本**（日志 `e2e-logs/20261216-232653`）：**140 绿 + 1 时段假红 `verify-task-drawer`（窗外 00:34 复跑 59/0）= 等价 141 绿 / 0 红 / 0 已知腐化**；前一轮 `20261216-204002` 141 全绿（类名修复前，旁证）；`e2e/*.py` 196、`e2e/test-*.php` 17 |
| 未跟踪 | 仍 **108** 项（不动、不归置）；`git status --porcelain --untracked-files=no` 应为空 |
| 撤销/回退 | 每批提交按笔可 `git revert`；Revert 别 `git reset --hard` |

---

## 3. 最近两批要点（F1 / F2）

**F1（11/13，后端）**
- 三渠道发送器：钉钉 / 飞书 / SCMax（`sctp…` 新链 + `sctp` 旧 `SCT…` 兼容）进 `$senders`；`notify_secret_dingtalk/feishu/scmax` AES-256-GCM 存 `app_settings`；`lb_notify_channels()` 5 项（`wecom, mail, dingtalk, feishu, scmax`）、`lb_notify_boards()` 11×6（`wecom, mail, browser, dingtalk, feishu, scmax`，新 3 键 false）；`instances_norm` 旧 3 键缺键=true / 新 3 键缺键=false；tick 选人 `^notify_prefs_\d+$` + `OR u.id IN`；合并同 tick 同用户同新渠道；限流 `notify_rate_*`；`—— 明序` 正文尾标记；`lb_push_http` 加 headers。
- 凭证三 action：`notify_secret_status`（F2 A① 后 `lb_auth()` 只读布尔 GET）、`notify_secret_save` / `notify_secret_test`（`lb_admin()` + POST + CSRF，不写 push_log/push_sent）。
- **三渠道真实发送仍待陛下现场执行**（本机 `.env.local` 仅 `LB_PWD`，无凭证；用 `tools/push_test.php --channel … --secret-stdin`，输出脱敏）。

**F2（12/13，UI + 口径）**
- 统一通知抽屉（复用 `.dw` + `openModal()`）+ 12 入口（11 页 `.page-head` + 今日 `.today-layout-bar`；`NTD_VIEW_TO_BOARD`（notify.js:110）映射；`data-act="notify-drawer-open"` + `data-board`；今日页 `board='today'` 带 11 chip 切换）；`shell-remind`/`.hero-nc-btn` 原样并存；今日自定义布局/编辑态入口仍可点。
- 凭证卡：`type=password` 恒空、清除 `openConfirmPop` + `clear:true`、测试 200/502 脱敏、`ready=false` 禁用、非管理员只读；矩阵 6 列（`NOTIFY_CHANNELS`）；模块 UI 渠道数组 6 键；`NOTIFY_SRC_CN` 等中文名；「明序」帮助文案。
- C2 五道门：`notifyEffectiveFor(it)` 镜像服务端 `lb_notify_effective_row()`（①global ②quiet ③板块/模块 on ④move 实例 on ⑤channels 交集；`item.channels=[]` 全关；`remindItems` 每条带 `board`；`force` 仅跳去重+⑤）；JS/PHP 同 fixture（`e2e/fixtures/notify-gates-cases.json`）。
- C3：「逾期当天」= `due+1`；单次任务当日 `notifyTime` 推一次后静默；今日待办常驻红色催办保留；`today` 的 `viewToday`/`taskRow` 用 `taskIsOverdue`（重复任务不进逾期组）；ICS 单次逾期不进日历 + 月度 DTSTART 对齐 `repeatDay`；`api/schedule.php` 待办命中/早报仅单次逾期；`domain.js` 新增 `taskIsOverdue` / `taskOverdueNotifyDay` / `taskFirstHitOnOrAfter` + PHP 镜像。
- C4：`completeRecurringTask` 复制 `notify/notifyPlan（深拷贝）/notifyTime/notifyNote/startTime/duration/dueTime/subtasks（新 id、done=false）/comments（新 id、保内容）/startDate=新 due`；写 `repeatGenAt`；`uncompleteRecurringTask` 对已改动下一条（`status!=='todo'` 或 `updatedAt > repeatGenAt`）保留并解绑，否则照旧墓碑；评论路径更新 `updatedAt`；`repeatGenAt` 经 normalize/merge/repairBackup/JSON/云端往返不丢已测。
- 新测试 6 py + 1 PHP = 7 脚本（quick 20 / full 141）。

---

## 4. 遗留（照记，不阻塞）

- **三渠道真实发送待陛下现场执行**（F1 遗留）；`push_diag.php` 未适配新三渠道（F2 记）。
- **E3 跳过三项**：时钟卡（`TODAY_CARDS` 仍 8 条）、天气细化 + TTL 缺口、编辑态视觉（暗色 `.tl-seg-btn.is-on` 对比 1.97:1）。
- **`test-email-code.php` 午夜口径**：00:00–01:00 时因 `seed time()-3600` 跨日失败（既有问题，F2 未动）。
- **通知中心 701–1100px 无入口**；39 条 CSS 阻塞；`app.css` task 域 6 处残值；`todayVisible()` 临时口径。
- F2 遗留：无新增产品遗留；预览页与 `e2e/shots/f2/` 不入库。

---

## 5. 新规：单批体量与拆批（2026-12-16 陛下定）

- **单批目标 ≤2 小时**（参考线：产品+测试 ≤1,500–2,000 行 / ≤5 笔提交 / ≤7 笔）。**预估超了就拆**成多个独立批次：每段单独开会话、完整提示词、独立交付 1/3 与验收；不共享长会话上下文。
- **交付 1 是二次闸门**：若交付 1 探明体量超预算，当场把剩余拆段，先放行第一段。
- 长会话漂移：验收交付 3 时对早段/末尾追加条款逐条回查（例：F2 的 A① 权限、6+1 脚本、`repeatGenAt`）。
- 复盘：F2 实际 40 文件 +4,552/−1,241、7 功能笔 + 3 收口笔、3.5h，本可拆成 ①抽屉+12 入口 ②矩阵/凭证卡/A① ③C2/C3/C4 三段。

---

## 6. 红线 / 坑（详见 MEMORY.md，最常用几条）

- 跑 Python 一律写完整路径 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`（禁裸 `python`）；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`（pdo_sqlite sqlite3 必启）。
- `--full` 基线现 **141 脚本**；`verify-task-drawer` 假红窗 **每日 23:45–次日 00:29**（窗外单跑 59/0）；`verify-batch4` Traceback 为既有 socketserver 噪声（20/20）。
- 执行会话跑 `--full` 时不抢内存；等它跑完再发裁定/发下一段，避免全量读取工作区中途被改。
- 提交一律 `git add <具体文件>`；提交说明中文；`docs/LEDGER-阶段4.md` 由统筹填 SHA，执行会话不改。
- 不 bump（`?v=332`）、不出包、不推送、不部署，除非陛下明说；推送先直连、失败再走 `127.0.0.1:7890` 代理。
- 凭证绝不入仓/入日志/入文档；脱敏硬约束。删除/清理类指令只在明确要求时做。
- `check_shell.py`（SW 31 / 引用 21 / 必需 24 / FIXED 35）、`node _check_script.mjs`（无缺失 handler）、`e2e/check-doc-anchors.py` 必跑；`gen_ai_context.py` 在 index 行数变动 >500 时跑（F2 已跑，`AI-CONTEXT*.md` 已更新）。
- 系统消息里「来自执行对话」都是执行会话回报；裁定写成可直接粘贴的块。换新会话/跨批要主动提醒陛下。

---

## 7. 下一步：G（迁移机制）拟拆两段（等陛下说「写」）

- **G1（机制 + 基线 + 增量）**：新增 `schema_migrations` 表（放 `db/schema.sql`）、`tools/migrate.php`（CLI；把现有 schema 作为 baseline 打标不重复执行；按顺序执行增量 SQL；幂等；中文错误与退出码；无 MySQL 时的降级/测试口径要交代——本机没有 MySQL，需用 sqlite 内存或语句切分校验，真实 MySQL 端到端交陛下/记待验）。
- **G2（空库回放 + 线上等价核对 + 演练）**：空库跑完迁移与线上逐表 `SHOW CREATE TABLE` 差异 0（如无 MySQL，给可执行 SQL 与核对脚本/SOP）；重复执行不报错不改数据；线上只打标不改动；发布衔接步骤。
- 边界：迁移工具**不得改动/覆盖** `repeatGenAt`、6 键矩阵语义（新 3 键缺键=false / 旧 3 键缺键=true）、凭证密文与 `notify_rate_*`；不动 `docs/LEDGER-阶段4.md`；不 bump。
- 每段各有交付 1（范围/探测/裁定 A–?/判据与造错草案）→ 裁定放行 → 交付 3 → 我（新统筹）核验 → 结项后阶段 4 完成（13/13），再谈出包/上线（仍等陛下指令）。

---

## 8. 上下文预算与交接

- 70% 提预备交接、80% 强制交接；行为信号（细节记不清 / 重复读文件 / 靠压缩）优先于百分比。
- 本次交接因 F2 结项 + 上下文到 70% 触发；新统筹从本文件 + `docs/LEDGER-阶段4.md` 起手。
- 任何新交接文件必须包含 §0.2 的「消息来源约定」。

---

*本文件由阶段 4 统筹会话于 2026-12-17 12:40 生成，取代第四版。坐标与 SHA 均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*
