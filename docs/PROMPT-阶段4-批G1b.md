# 阶段 4 批 G1b · 迁移机制（第 2 段）：文档同步 + 全量闸门 + G1 结项回报（G1 拆段之 G1b）

> 2026-12-17 13:52 · 统筹出稿。**G1 拆两段**：G1a 已放行（笔 1 `82c5e40` / 笔 2 `472b515`，`--quick` 21 绿经统筹独立复跑；核验见 `docs/PROMPT-阶段4-批G1.md` §8.5），本文件是 **G1b**——**另开的执行会话**，只做「文档同步 → 全量闸门 → G1 交付 3 结项」，**不改任何代码**。
> 上一份「G1 提示词」`docs/PROMPT-阶段4-批G1.md` 的 §8（裁定 A–H，含 9 条澄清）与 §8.5 仍是本批的约束，动手前先读 §8.1–§8.5（`docs/PROMPT-阶段4-批G1.md:262` 起至文末，约 80 行；不必重读全文）。
> **本文件行号与数字是统筹 2026-12-17 13:50 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。
> 体量：文档 ~150–250 行 + `--full --jobs 1` 一次（约 67 分钟，4002.8s 实测）→ 目标 ≤2h。**先交付 1 停批（轻量，文档方案 + 探测），批后落文档、跑全量、交结项回报。**

---

## 0. 你是谁 / 本批做什么

你是**G1b 的执行会话**（另开的新会话）：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不写 `docs/LEDGER-阶段4.md`、不填自己的提交 SHA 进台账**（统筹填）。**先交付 1 停批，等我批完再动文档。**

### 0.1 本批做什么（**只动文档，不改代码**）

1. **`docs/DEPLOY.md` 全处同步**（快照 748 行）：把「手工粘贴 `db/migrations/*.sql`」的旧流程改写为「`php tools/migrate.php` 唯一入口」的新流程，**逐处列修改前后行号**。至少覆盖：
   - `:26–28` 目录树：`db/schema.sql`（安装器/迁移基线读取）、`db/migrations/`（按序增量，由 `tools/migrate.php` 执行，含 README）。
   - `:51`「`db/` 只在安装时用得到。装完可以把整个目录删掉」→ **必须改写**：迁移工具要读 `db/schema.sql`（`tools/migrate_lib.php:493–495` 缺文件会抛「无法读取基线文件」）与 `db/migrations/`；`/db/` 已在 nginx `deny all`（`:256–265`），不会被浏览器下载，**不能删**。
   - `:107`「**不要手动导入 `db/schema.sql`**，安装向导会自动建表」——保留安装向导口径，并补一句「空库也可直接用 `php tools/migrate.php` 初始化（同样按 `db/schema.sql` 建表并记基线）」；`:132` 权限检查提到 `db/schema.sql` 保持。
   - `:146–150` 安装器建表：「共 12 张表」→ **13 张表**（补 `schema_migrations`；12 张既有表名不动）；`安装器不执行 db/migrations/` 的口径写明（历史 10 个已含于基线，不重放；增量由 `tools/migrate.php` 执行）。
   - `:423`、`:436`（旧功能页提示「先执行 `db/migrations/2026-10-29_*.sql`」）：改写为「运行 `php tools/migrate.php`（已自动按基线处理；历史文件不重放）」或保留历史注记 + 新命令（交付 1 给草案，选一个口吻）。
   - `:527` 「## 10. 更新代码」节（正文 `:529–555`）：**整节重写**为：备份数据库 → 覆盖代码（保留 `api/config.php`、`install.lock`；列出需传的 `db/`、`tools/`）→ `php tools/migrate.php --status`（只读查看）→ `php tools/migrate.php`（空库初始化 / 基线打标 / 执行待应用增量；退出码 0/1/2）→ `php -l` 检查并重载 PHP/Nginx → 浏览器 `Ctrl+F5`。**旧的 v36–v276 手工迁移列表压缩成「历史迁移（legacy，10 个文件，已含于基线，不再重放）」小节**（信息可查、不删光）；`:534/:536/:539/:546/:548/:549` 的旧手工粘贴/命令行指引删除或移入历史小节；保留「更新时不要覆盖 `api/config.php` 和 `install.lock`」。
   - `:649`「`db/` 不参与日常发布」：与新流程不矛盾地改（含 `db/` 或 `tools/` 变更时按「另一类变更」处理 + 跑 `migrate.php`）；`:656` 回滚表行「改了表结构 | 先跑 `db/migrations/` 里的 SQL，再传代码」→「`php tools/migrate.php`（先 `--status` 再执行），再传代码」。
   - 改写后自检：全文 `grep -n "先跑 SQL\|先执行 SQL\|先执行 .*\.sql 再传代码\|粘贴 .*\.sql"` 应无残留矛盾表述（历史小节除外，须标注为历史）。
2. **新建 `db/migrations/README.md`**（~90–130 行；`db/migrations/` 目前只有 10 个 `.sql`、无 README）：
   - 唯一入口 `tools/migrate.php`：命令表（无参=`up` / `--status` / `--dry-run` / `--baseline` / `--help`）、退出码 0/1/2、空库/基线库/残缺库三种库状态与行为、基线签名=12 表 82 列（**「至少包含」语义**：`lb_migrate_missing_signature()` 只查缺表/缺列，多出的列不影响）、并发锁 `lifeboard_migrate_<库名>`。
   - 历史 10 个文件：`LEGACY_FILES` 精确清单（`migrate_lib.php:26–37`）、已含于 `db/schema.sql` 基线、**永不重放、内容不得改**。
   - 增量写法规范：文件名正则 `^(\d{4}-\d{2}-\d{2})_([a-z0-9][a-z0-9_]{0,60})\.sql$` + `checkdate`；同日多文件按完整文件名字典序；UTF-8；单文件单主题；**必须幂等**（失败重跑从该文件头重来）；`ALTER` 尽量单语句成文件（MySQL 无 `ADD COLUMN IF NOT EXISTS`，多语句中途失败需人工核对后重跑）；`--`/`#`/`/* */` 注释与引号/反引号的切分规则；**禁止语句**（`DELIMITER`、`USE`、`DROP DATABASE/SCHEMA`、`DROP TABLE`、`TRUNCATE`、存储过程/函数/触发器、`DROP COLUMN`、无 `WHERE` 的 `UPDATE`/`DELETE`、`LOAD DATA`、`INTO OUTFILE`/`INTO DUMPFILE`、`/*! */` 条件注释）——以 `lb_migrate_forbidden_reason()`（`migrate_lib.php:224` 起）实测为准逐项对齐；已应用文件 checksum 变化 → 整轮拒跑；失败即停不写 applied；不做事务包裹 DDL、不做占位行/`--force`/`--repair`。
   - **`db/schema.sql` 与 migration 同步规则**：新结构既进 `db/schema.sql`（全新安装/空库基线）**又**要有 `db/migrations/YYYY-MM-DD_*.sql` 增量（老站靠增量）；`schema_migrations` 由工具维护，**不要**写进 migration 文件。
   - 与 DEPLOY 分工：DEPLOY 是部署步骤速查，README 是写法规范详版（互相引用，不重复整段）。
3. **一处一行的同步（小改，不改结构）**：
   - `docs/CHANGE-MAP.md:552`（`## 12. 发布清单` 第 2 条）「含 `db/migrations/` → **先跑 SQL 再传代码**」→ 改为 `php tools/migrate.php` 口径；
   - `docs/BACKEND.md:423`（`### 8.1 发布顺序` 代码块内「`含 db/migrations/ 新文件  →  先跑 SQL`」）→ 同步为工具命令口径；
   - `README.md:477`（目录表格行 `| [db/migrations/](db/migrations) | 增量迁移 SQL |`）与 `README.md:595`（目录结构块 `db/schema.sql         表结构；db/migrations/ 是增量迁移`）→ 各补一句「由 `tools/migrate.php` 执行」类描述（只改这两行，不动其它）。
   - 其余历史/方案文档（`docs/SMTP.md:64/:96–97`、`docs/HANDOFF*.md`、`docs/PLAN-*.md`、`docs/SECURITY.md:13`、历史批 PROMPT 等）**列出：发现但不改**，写进交付 3 的遗留清单（决策权在统筹）。
4. **`docs/CHANGE-MAP.md` 条目 + 日志一行**：在 `## 14. 地图修改日志` 末尾（`:778` 之后）**追加一行**——表头（`:576–577`）为 5 列 `| 日期 | 代码版本 | 改了哪几节 | 改动摘要 | 发起方 |`，照 F1/F2 行样式（如 `:778`）：第 2 列写「待发布（本地 v332 之上，**未 bump**）」、第 3 列写涉及节号（如 `12 / 14`，以实际改动章节为准）、第 5 列写「会话：阶段 4 批 G1b」，只追加不改旧行；改动摘要：G1 迁移机制——新表 `schema_migrations`、`tools/migrate_lib.php` + `tools/migrate.php`、`e2e/test-migrate.php` 进 quick（20→21）、`--full` 142 脚本、文档 4 处；**记 G1a 笔 1 `82c5e40`、笔 2 `472b515`**；不写 G1b 自己的提交号（统筹填台账）；另可在合适小节（如 `§14` 之前或 `§0` 附近）加 1 条指针或按既有惯例只加日志行——交付 1 提案，裁定 E。**只改 `:552` 那 1 行 + 末尾追加**，其余行不动。
5. **`docs/DATA-MODEL.md`（可选，裁定 D）**：`## 9. 迁移链`（:669）开头加 **1 句**「本节是前端 state 迁移链（`migrateState`），与数据库结构迁移（`tools/migrate.php` / `db/migrations/`）无关」；**不动 §9 正文**。
6. **全量闸门 + 静态三件 + G1 交付 3**：
   - `--quick` 21 绿复跑；
   - **`--full --jobs 1` 142 脚本**（141 + `e2e/test-migrate.php`）：142 绿 / 0 黄 / 0 红 / 0 已知腐化，exit 0（约 67 分钟，**避开每日 23:45–次日 00:29 `verify-task-drawer` 假红窗**）；日志目录 `e2e-logs/<时间>/` 142 份；
   - `check_shell.py`（31/35 不变）/ `node _check_script.mjs` / `check-doc-anchors.py` 全过；
   - **G1 交付 3 十项回报**（按 `docs/PROMPT-阶段4-批G1.md` §3；本批把 G1a 与 G1b 合并成 G1 结项报告：逐项说明 G1a 已交部分 + G1b 本次补全部分）。

### 0.2 本批不做（越界即打回）

- **不改任何代码**：`tools/`（含 `migrate.php` / `migrate_lib.php`）、`db/schema.sql`、`db/migrations/*.sql`、`e2e/`、`install/`、`api/`、`assets/`、`index.html`、`home.html`、`service-worker.js` **零改动**（G1b 的 diff 只能出现 `.md` 文件）。发现代码问题**只报告不修**（写交付 3 遗留）。
- 不改 `docs/LEDGER-阶段4.md`；不改 `docs/PROMPT-阶段4-批G1.md`（裁定/核验记录）；不改其它历史批提示词/交接/方案文档（只列不改清单）。
- 不 bump（`?v=332`）、不出包、不推送、不部署、不引入依赖；不动 108 个未跟踪项（折叠口径）/ 560 文件级。
- 不删 DEPLOY 历史信息：旧手工迁移列表压缩进历史小节，备份/回滚/排错/nginx 等原有信息不得删丢。
- 不把真实口令/凭证/`api/config.php` 内容写入文档或日志；不读/不打印 `api/config.php`。

### 0.3 风险与收益

- **收益**：G1 闭环——代码（G1a）+ 文档（G1b）+ 全量闸门（142）→ 阶段 4 最后一段 G1 收口。
- **风险一：文档与新流程矛盾留尾巴** → §0.1-1 的 grep 自证 + 逐处前后行号对照（交付 3）；`check-doc-anchors` 必过。
- **风险二：`:51` 未改**（`db/` 可删的旧说法与 `migrate_lib.php:493–495` 冲突）→ 必须改写。
- **风险三：改坏 `CHANGE-MAP.md`**（长行表格式、UTF-8）→ 只追加 1 行 + 改 `:552` 一行；改后 `git diff` 逐行核对无乱码、列数一致（5 列）。
- **风险四：`--full` 撞假红窗 / 退出码假红** → 避开 23:45–次日 00:29；若落窗，唯一红 `verify-task-drawer` 窗外复跑 59/0 如实写；日志轮转被环境 safe-delete 护栏拦导致进程 exit 1 时如实记录（非测试红），不重跑去消红。
- **风险五：把 G1 结项说得超过实测** → 真实 MySQL 端到端仍**未验**（本机无 MySQL），交付 3 必须如实写「未验 · 待 G2/现场」并给 6 条命令与期望输出。

---

## 1. 交付 1（先做，停一次等我批；轻量）

**不要改文件。** 交付 1 交下面四块后停批：

### 1.1 范围与风险表

逐文件列：文件 / 实测锚点行号 / 预计改动行数 / 风险 / 回退 / 归属笔号。至少覆盖：`docs/DEPLOY.md`、`db/migrations/README.md`（新建）、`docs/CHANGE-MAP.md`、`docs/BACKEND.md`、`README.md`、`docs/DATA-MODEL.md`（如裁定 D 做）。给 2 笔建议拆法（笔 3 = DEPLOY + README + 三处一行同步；笔 4 = CHANGE-MAP 条目/日志 + DATA-MODEL 一句；或合并为 1 笔——交付 1 给建议）。

### 1.2 前置探测（必须给命令与输出）

1. **现状**：`git log -1 --format='%H %ad %s'` 记开工 HEAD（快照应为 `5896e96` 或其后统筹的 G1b 提示词提交）；`git status --porcelain --untracked-files=no` 空；`git status --porcelain | wc -l` = 108；`git ls-files --others --exclude-standard | wc -l` = 560；`git log --oneline -4`（确认 `82c5e40`、`472b515` 在链上）；`--quick` 21 绿基线（贴汇总行 + 解释器完整路径 + 日志目录，约 80s）；`php e2e/test-migrate.php` → 111/0。
2. **DEPLOY 逐处现状**（`grep -n` + `sed -n` 输出）：`:26–28`、`:51`、`:107`、`:132`、`:146–152`（确认 `:150` 当前「共 12 张表」原文）、`:256–265`、`:289`、`:423`、`:436`、`:527–555`（节标题 + 全部正文行号）、`:649–656`（`:656` 原文）。另给 `grep -n "migrations\|先跑 SQL\|先执行\|粘贴.*\.sql"` 在 DEPLOY 全文件的全部命中（确认你列出的清单完整）。
3. **其它文档现状**：`docs/CHANGE-MAP.md` `:549–557`（`:552` 原文）、`:569`（§14 标题）、`:576–577`（日志表头 5 列）、`:776–778`（最后两行日志）；`docs/BACKEND.md:418–428`；`README.md:470–480`、`:590–600`；`docs/DATA-MODEL.md:665–675`（§9 标题与开头）。
4. **代码事实核对**（写 README/DEPLOY 前必须核，给命令与输出；不得凭印象写）：
   - `tools/migrate.php` 命令面（`--status/--dry-run/--baseline/--help`）与退出码（`grep -n "exit(" tools/migrate.php`）；`lb_migrate_parse_args`（`migrate_lib.php:695` 附近）；
   - `LB_MIGRATE_SIGNATURE`（`:40` 起）表/列数量（12 表 82 列）与 `lb_migrate_missing_signature`（`:348`）「至少包含」语义；
   - `LB_MIGRATE_LEGACY_FILES`（`:26–37`）10 个文件名；
   - `lb_migrate_forbidden_reason`（`:224`）返回的全部中文原因清单（逐条抄出，与 README 禁止清单一一对齐）；
   - `lb_migrate_filename_error`（`:266`）文件名正则；切分器 `lb_migrate_split_sql`（`:88`）支持的注释/引号规则；
   - `lb_migrate_build_plan`（`:430`）中读 `schemaFile` 的位置（`:493–495`）与失败消息；基线/空库/残缺/checksum 拒跑的分支位置；
   - `lb_migrate_lock_name`（`:769`）锁名规则与超时（`:779`）；
   - `lb_migrate_collect_status`（`:647`）`--status` 输出分栏（供 DEPLOY 描述 `--status` 看到什么）。
5. **锚点校验现状**：`e2e/check-doc-anchors.py` 通过（记输出）；`tools/check_shell.py` 通过（确认 31 / 35）；`node _check_script.mjs` 通过。
6. **全量基线**：上一次 `--full --jobs 1` 用时（执行侧可引用 G1a/统筹记录约 4002.8s ≈ 67 分钟）与日志目录；确认当前时间距 23:45 假红窗还够（若批后开跑可能接近 23:45，交付 1 先提时间窗安排）。

### 1.3 需要裁定的取舍（少量；多数已定，别再重开 A–H）

每条给「选项 + 建议 + 理由 + 代价」：

- **A DEPLOY「更新代码」节结构**：小节标题是否保留 `## 10. 更新代码`（编号不动以免影响其它文档引用）；给改写后的节选草案（≤40 行，含命令块与退出码小表）；旧 v36–v276 历史迁移列表压成「历史迁移（legacy）」放节末还是移到附录/折叠块；`:423/:436` 改写口吻（直接给命令 vs 保留历史注记+命令）。
- **B `db/migrations/README.md` 大纲**：章节列表 + 篇幅估计（建议 ≤130 行）；与 DEPLOY 分工（DEPLOY 速查 / README 规范详版，互相引用）；是否写「本目录 .sql 由 `tools/migrate.php` 扫描，不递归子目录、非 `.sql` 忽略、顶层不合法 `.sql` 拒跑」等目录规则（以 `lb_migrate_list_directory` `:282` 实测为准）。
- **C 一行级同步范围**：建议做 `CHANGE-MAP.md:552`、`BACKEND.md:423`、`README.md:477`、`README.md:595` 四处（各 1 行内）；其余（SMTP/HANDOFF/PLAN/SECURITY 等）只列不改——确认或增减。
- **D `DATA-MODEL.md` 1 句**：加不加（建议加，§9 开头 :669 后 1 句；只加这一句）。
- **E CHANGE-MAP 记录方式**：只在 `## 14. 地图修改日志` 末尾追加 1 行（建议，仿 F1/F2），还是另需一个小节条目？日志行里是否写 G1a 两笔 SHA（`82c5e40`/`472b515`，建议写，G1b 自己的不写）；`§12 发布清单`（:549–557）第 2 条即 :552 已含在 C。
- **F 笔数与提交拆分**：2 笔（笔 3 = DEPLOY + README + 一行同步×4；笔 4 = CHANGE-MAP + DATA-MODEL）还是 1 笔 docs？每笔后 `check-doc-anchors` 必过；给预估总行数。**是否在落完文档后、开 `--full` 之前先贴一次 `--quick` 21**（建议是，80s，便宜）。
- **G `--full` 时间窗与汇报**：开跑时间点（须保证结束早于 23:45，且开始距 23:45 ≥70 分钟——实测 4002.8s；若不够，等次日或先交文档提交再按提示词裁定方式处理，**不得**为赶时间跳过全量）；若撞窗/假红/exit 1 护栏，按 §0.3 风险四处理；`--full` 期间无并行会话（本会话独占）。
- **H 其它发现**：探测中发现的与提示词不符处 / 其它文档过期表述（列清单，不改）。

### 1.4 交付 1 附：G1 结项判据与自查草案（对应 §2.1）

把 §2.1 逐条落成「命令 + 期望输出 + 记录位置」清单；无新增造错（G1a 4 组已做），给 2 个小验证：①文档禁止清单与 `lb_migrate_forbidden_reason()` 实测清单逐项对照输出；②`check-doc-anchors` 过。

---

## 2. 交付 2（批后直接落文档 → 全量 → **交付 3 结项回报**）

本段无独立「交付 2 报告」：批后按裁定提交笔 3 / 笔 4，跑 `--quick` 21 与 `--full --jobs 1` 142，然后直接交 **G1 交付 3**（§3）。若中途发现需要改代码/大改方案，**停手回报**，不得自行扩围。

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| G1b-1 | **DEPLOY 同步** | §0.1-1 各处逐处改完，交付 3 给「修改前后行号对照表」；`:150` 变「共 13 张表」含 `schema_migrations`；`:51` 改为 `db/` 不可删（含 nginx deny 说明）；`:527` 节新流程含 `php tools/migrate.php --status` / `php tools/migrate.php` 与退出码；历史 10 个文件以「历史迁移（legacy）」保留可查；`:423/:436/:649/:656` 同步；`grep -n "先跑 SQL\|先执行 SQL\|先执行 .*\.sql 再传代码\|粘贴 .*\.sql" docs/DEPLOY.md` 无残留矛盾表述（历史小节除外） |
| G1b-2 | **`db/migrations/README.md`** | 新建（给行数）；含 §0.1-2 全部要点且与代码实测一致（文件名正则、禁止清单逐项对 `lb_migrate_forbidden_reason()`、legacy 10 名对 `LB_MIGRATE_LEGACY_FILES`、命令/退出码对 `migrate.php`、锁名对 `lb_migrate_lock_name`）；`schema.sql` 与 migration 同步规则写明；不写「已验证真实 MySQL」 |
| G1b-3 | **其它文档同步** | `CHANGE-MAP.md`：`:552` 改 + 末尾追加日志一行（5 列、只追加不改旧行、无乱码）；`BACKEND.md:423` 同步；`README.md:477/:595` 同步；`DATA-MODEL.md` §9 只 1 句（按裁定 D）且正文未动（`git diff` 证明）；其它历史文档「发现不改」清单已列 |
| G1b-4 | **静态三件** | `check_shell.py` 通过（SW ASSETS 31 / FIXED 35 不变）；`node _check_script.mjs` 通过；`check-doc-anchors.py` 全部锚点通过（贴输出） |
| G1b-5 | **闸门** | `--quick` **21 绿**复跑（贴汇总行 + 解释器完整路径 + 日志目录）；`php e2e/test-migrate.php` 111/0；**`--full --jobs 1` 142 脚本**（141 + `test-migrate.php`）= 142 绿 / 0 黄 / 0 红 / 0 已知腐化，exit 0（避开 23:45–次日 00:29；若落窗或护栏导致 exit 1，如实写 + 窗外单跑 `verify-task-drawer` 结论）；日志目录与 142 份计数 |
| G1b-6 | **G1 判据回查** | G1-1..G1-9 全表逐条回查（G1a 的 G1-1..G1-7 引 §8.5 实测并复核 `test-migrate.php` 111/0；G1-8/G1-9 本次实测）；**真实 MySQL 6 条待验命令 + 每条期望输出**（基线打标不改数据 / 幂等重跑 / 增量执行 / 失败即停 / 空库建表 / `--status`/`--dry-run`），明写「本机未验 · 待 G2/现场」 |
| G1b-7 | **范围与提交** | `git diff --name-only 472b515..HEAD` 只含 `.md` 文件（`db/migrations/README.md`、`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`、`docs/BACKEND.md`、`README.md`、`docs/DATA-MODEL.md` 按裁定）；`git diff --stat <开工 HEAD>..HEAD` 并给行数；`git status --porcelain --untracked-files=no` 空；未跟踪 108（折叠口径）；未改 `docs/LEDGER-阶段4.md`；未 bump/未出包/未推送/未部署 |

### 2.2 小验证（无新增造错）

G1a 已完成 4 组造错（见 §8.5），G1b 不重复。给 2 个文档小验证输出：
1. README/DEPLOY 写的禁止语句清单 vs `lb_migrate_forbidden_reason()` 返回原因逐项对照（命令 + 输出）；
2. `check-doc-anchors.py` 通过输出。

---

## 3. 交付 3（**G1 结项报告**：十项回报，合并 G1a + G1b）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 142 脚本（绿/黄/红/已知腐化/用时/退出码）、`--quick` 21 绿、`test-migrate.php` 111/0、`check_shell` / `_check_script` / `check-doc-anchors`、日志目录名（含 142 份计数）。
2. **规模**：`git diff --stat 472b515..HEAD`（G1b 文档笔）；`git diff --name-only 472b515..HEAD`；并汇总 G1 全段（`4c6f516..HEAD`）：G1a 5 文件 +1,998/−1 + G1b 文档 N 行；逐文件行数（`db/schema.sql` 178、`tools/migrate_lib.php` 887、`tools/migrate.php` 122、`e2e/test-migrate.php` 975、`tools/run_e2e.py` 947、`docs/DEPLOY.md` 改后行数、`db/migrations/README.md` 行数、`docs/CHANGE-MAP.md` 改后行数、`README.md`、`docs/BACKEND.md`、`docs/DATA-MODEL.md` 是否动）。
3. **判据实测**：§2.1 G1b-1..G1b-7 逐条数字与命令 + G1-1..G1-9 回查表（G1a 部分引 §8.5）。
4. **造错**：G1a 4 组（引 §8.5 实测结论即可，不必重跑）+ §2.2 两个小验证输出。
5. **机制落地清单（G1 全貌）**：`schema_migrations` DDL；`tools/migrate.php` 命令表 + 退出码 + 状态机（空库/基线/残缺/待应用/已应用）；基线签名（12 表 82 列，「至少包含」）；历史 10 文件处置；切分器规则；禁止语句清单；checksum/并发锁/脱敏实现；**文档改动清单（DEPLOY 逐处前后行号 + README + 三处一行同步 + CHANGE-MAP + DATA-MODEL）**。
6. **真实 MySQL 状态**：如实写「未验 · 本机无 MySQL（`which mysql/mysqld/mariadb` 无、`docker info` exit 1；PHP 8.2.29 有 `pdo_mysql/pdo_sqlite/sqlite3`）」；给 **6 条待验命令 + 期望输出**（给 G2 与陛下现场用）；**不得写已验**。
7. **文档改动**：`docs/CHANGE-MAP.md` 条目与行号 + 日志行、DEPLOY 前后行号对照、README 大纲、其它文档；`gen_ai_context` 是否跑（预期不跑，`index.html` 未动）。
8. **未解决项 / 遗留**：新增遗留单列（如「发现但不改」的历史文档清单）；既有遗留照记。
9. **与提示词不符处**。
10. **提交号**（G1b 笔 3 / 笔 4 的 SHA；并复核 G1a `82c5e40` `472b515`）+ `git status --porcelain --untracked-files=no` 空输出 + 未跟踪 108（折叠口径）+ **给 G2 的建议**（空库回放怎么做、线上 `SHOW CREATE TABLE` 等价核对给什么脚本/SOP、「线上只打标」步骤、G1 已留的函数/命令入口、G2 提示词需要写进去的接口/口径）。

---

## 4. 事实核对（统筹 2026-12-17 13:50 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | **以 `git log -1` 为准**（快照 `5896e96`，12-17 13:43，G1a 核验放行；随后统筹提交本提示词） |
| G1a 提交 | 笔 1 `82c5e40`（`db/schema.sql` 166→178 + `tools/migrate_lib.php` 887 + `tools/migrate.php` 122）；笔 2 `472b515`（`e2e/test-migrate.php` 975 + `tools/run_e2e.py` +1，注册行 :93） |
| 进度 | 阶段 4：**12 / 13 段**；G 拆 G1a（已放行）/ G1b（本批）/ G2（待写）；本批完成即 G1 结项，阶段 4 剩 G2 |
| 版本 | 本地/线上 **v332**；阶段 4 全程不 bump（`?v=332`） |
| 关键行数 | `db/schema.sql` **178**（13 `CREATE TABLE`）· `tools/migrate_lib.php` **887** · `tools/migrate.php` **122** · `e2e/test-migrate.php` **975** · `tools/run_e2e.py` **947**（`GROUPS` :73；`('后端单测')` 尾行 `php('e2e/test-migrate.php')` :93；`QUICK_GROUPS` :135）· `docs/DEPLOY.md` **748** · `docs/CHANGE-MAP.md` **778** · `docs/DATA-MODEL.md` **756** · `docs/BACKEND.md`（:423）· `README.md`（:477/:595） |
| 测试口径 | `--quick` **21 绿**（16 个旧 PHP 单测 + `test-migrate.php` = 17 个后端单测，加 2 集成 + 2 检查 = 21）；目录 `e2e/*.py` 196、`e2e/test-*.php` **18**（17 旧 + `test-migrate.php`）；`--full --jobs 1` **142 脚本** = 141 + `test-migrate.php` |
| 环境 | 本机无 MySQL（`mysql/mysqld/mariadb` 无、`docker info` exit 1）；Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`（**禁裸 `python`**）；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe` |
| 未跟踪 | 折叠 **108** 项（`git status --porcelain`）；文件级 560；不动、不归置 |

### 4.2 关键锚点（快照）

**`tools/migrate_lib.php`（887 行，纯函数 + 可注入 PDO/reader）**
- 常量：`LB_MIGRATE_BASELINE_VERSION='0000_baseline'` :21 · `LB_MIGRATE_BASELINE_FILENAME='__baseline__'` :22 · `LB_MIGRATE_LOCK_PREFIX='lifeboard_migrate_'` :23 · `LB_MIGRATE_LEGACY_FILES` :26–37（10 个）· `LB_MIGRATE_SIGNATURE` :40（12 表 82 列）
- 函数：`lb_migrate_table_ddl` :62 · `lb_migrate_is_legacy` :76 · `lb_migrate_split_sql` :88 · `lb_migrate_unquoted_text` :190 · `lb_migrate_forbidden_reason` :224（含 `LOAD DATA` :251、`INTO OUTFILE/DUMPFILE` :253、`DROP COLUMN` :257 等）· `lb_migrate_filename_error` :266 · `lb_migrate_list_directory` :282 · `lb_migrate_parse_file` :324 · `lb_migrate_missing_signature` :348（只查缺表/缺列=「至少包含」）· `lb_migrate_mysql_schema` :367 · `lb_migrate_read_db` :387 · `lb_migrate_build_plan` :430（读 `schemaFile` :493–495）· `lb_migrate_ensure_table` :531 · `lb_migrate_insert_baseline` :536 · `lb_migrate_apply` :558（空库初始化循环 :563–572，`exec` :566、报错文本 :569）· `lb_migrate_apply_baseline_only` :627 · `lb_migrate_collect_status` :647 · `lb_migrate_parse_args` :695 · `lb_migrate_usage_text` :718 · `lb_migrate_config_missing_message` :732 · `lb_migrate_connection_error` :741 · `lb_migrate_sanitize_text` :749 · `lb_migrate_lock_name` :769 · `lb_migrate_lock` :779 · `lb_migrate_unlock` :791 · `lb_migrate_format_status` :798 · `lb_migrate_format_plan` :858

**`tools/migrate.php`（122 行，CLI 壳）**
- 引导：`define('LIFEBOARD_API', 1)` :17 · `PHP_SAPI !== 'cli'` 404 :19–22 · `require bootstrap` :24 · `require migrate_lib` :25；argv 解析先于连库（`--help` exit 0）；`api/config.php` 缺失检查在 `lb_db()` 之前；锁仅 `up`/`--baseline`；异常退出码 1/2；`--status` 只读不分锁。

**`docs/DEPLOY.md`（748 行）**
- `:26–28` 目录树（db/schema.sql、db/migrations/）· `:51`「db/ 只在安装时用得到…可以删掉」· `:107`「不要手动导入 schema.sql」· `:132` 权限检查 · `:146–150` 安装器建表（`:150` 12 张表清单）· `:256–265` nginx `deny all`（api/db/tools；`:260` `/db/`）· `:289` 403 示例 · `:423` ics_token 旧提示 · `:436` push 旧提示 · `:527` `## 10. 更新代码`（正文 `:529–555`；`:534/:536/:539` 旧列表、`:546/:548/:549` 覆盖/手工粘贴、`:553/:555` 注意项）· `:649–656` 回滚节（`:649` db 不参与日常发布、`:652–656` 表、`:656`「改了表结构」行）。

**`docs/CHANGE-MAP.md`（778 行）**
- `## 12. 发布清单` :549（`:552`「含 `db/migrations/` → 先跑 SQL 再传代码」）；`## 14. 地图修改日志` :569；日志表头 `:576–577`（5 列 `| 日期 | 代码版本 | 改了哪几节 | 改动摘要 | 发起方 |`）；末尾日志行 :776、:778（只追加）。

**其它**
- `docs/BACKEND.md:423`（`### 8.1 发布顺序` 代码块「含 db/migrations/ 新文件 → 先跑 SQL」）；`README.md:477`（目录表格行）、`:595`（目录结构手写块）；`docs/DATA-MODEL.md` `## 9. 迁移链` :669（`migrateState` 前端链，正文不动）。
- `check_shell.py`：通过（SW ASSETS 31 / FIXED 35）；`e2e/check-doc-anchors.py` 通过。

### 4.3 既有约定 / 雷区（本批相关）

- **只动 `.md`**：G1b diff 出现任何非 `.md` 文件 = 越界（`db/migrations/README.md`、`docs/*.md`、根 `README.md` 除外）。
- 文档/脚本/注释/日志一律中文；`docs/CHANGE-MAP.md` 只追加日志行 + 改 `:552` 一行，别重排表；改后 `git diff` 检查无乱码（该文件单行极长、约 322KB，实测文件本身 UTF-8 合法；Windows 终端 `tail/cut` 可能因控制台编码显示乱码，**以 `git diff` / Read 工具为准**）。
- 提交一律 `git add <具体文件>`；提交说明中文；`docs/LEDGER-阶段4.md` 不写。
- `verify-task-drawer` 时段假红窗每日 **23:45–次日 00:29**；`--full` 实测约 4002.8s（67 分钟）；`--jobs 1` 必须；日志轮转被环境 safe-delete 护栏拦导致进程 exit 1 时如实记，不重跑消红。
- 不 bump、不出包、不推送、不部署；凭证/口令不入文档。

---

## 5. 红线（本批相关）

1. 不改任何代码/测试/SQL/前端；只动文档（G1b diff 只允许 `.md`）。
2. 不改 `docs/LEDGER-阶段4.md`、`docs/PROMPT-阶段4-批G1.md`；不填自己的 SHA 进台账。
3. 不用 `git add -A` / `.`；提交说明中文。
4. 不接受自报数字：每条判据给命令与输出；贴汇总行附解释器完整路径；**禁止裸 `python`**。
5. 不钉 HEAD SHA（写「以 `git log -1` 为准」）；动手前重新 `grep` 行号。
6. 「找不到」≠「不存在」；写进 README/DEPLOY 的每条规则必须来自代码实测或 `grep`，不得凭印象。
7. 不把「代码/桩通过」写成「真实 MySQL 已验」；真实库 6 条命令明写「未验 · 待 G2/现场」。
8. 不删 DEPLOY 原有重要信息（备份/回滚/排错/nginx/安装令牌等）；旧手工迁移只压成历史小节。
9. 不越权裁定：交付 1 里 A–H 由统筹批；批前不改文件。
10. 不改写历史批提示词/交接/方案文档（只列清单报统筹）。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| `--full --jobs 1` 约 67 分钟，接近 23:45 会撞 `verify-task-drawer` 假红窗 | 开跑前估算：开始时间须 ≤ 22:35（留 70 分钟余量）；不够则先交文档提交、回报统筹，按裁定安排 |
| 内存 <1.8 GB 并行出假红 | 必须 `--jobs 1` |
| `--full` 绿色但进程 exit 1 | 环境 safe-delete 护栏拦日志轮转（历史现象）；如实记录不当测试红；不重跑消红 |
| 漏登新脚本 / 计数写错 | `--full` 实收 142（141 + `test-migrate.php` 已在 `run_e2e.py:93` 注册，`--full` 自动收 `test-` 前缀）；`e2e/*.py` 196、`e2e/test-*.php` 18——别把目录总数写成脚本数 |
| `CHANGE-MAP.md` 表格式/编码 | 只追加 1 行（5 列，表头见 :576–577）+ 改 `:552` 一行；改后以 `git diff` / Read 工具核对无乱码 |
| DEPLOY `:51` 未改 | 必改（`migrate_lib.php:493–495` 读 `db/schema.sql`，缺则「无法读取基线文件」；nginx `/db/` deny :260 防下载） |
| 写 README 时凭印象 | 每条规则对 `migrate_lib.php` 函数/常量实测（§4.2 锚点）；`check-doc-anchors` 必过 |
| 108 个未跟踪项（折叠口径；文件级 560） | 不算改动、不归置；`git status --porcelain --untracked-files=no` 空 |
| 把 G1b 写成「改了工具」 | 本次零代码改动；`git diff --name-only 472b515..HEAD` 只含 `.md` 自证 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定 A–H / G1 结项判据草案 / 时间窗安排 / 与提示词不符处。
- [ ] 批后：笔 3 / 笔 4（按裁定笔数）；DEPLOY 逐处 + README + 三处一行同步 + CHANGE-MAP 日志 + DATA-MODEL 1 句（按裁定）；`check-doc-anchors` / `check_shell` / `_check_script` 过。
- [ ] 闸门：`--quick` 21 绿（含解释器路径 + 日志目录）+ `--full --jobs 1` 142 绿 / 0 红 / 0 已知（exit 0，避开假红窗，贴汇总行）+ `test-migrate.php` 111/0。
- [ ] 交付 3：十项回报（G1 结项，合并 G1a）+ 6 条真实 MySQL 待验命令与期望输出（如实「未验 · 待 G2/现场」）+ G2 建议 + `git status --porcelain --untracked-files=no` 空 + 未跟踪 108 + `git diff --name-only 472b515..HEAD` 只含 `.md`。
- [ ] 不 bump、不出包、不推送、不部署；不改 `docs/LEDGER-阶段4.md`；凭证/口令零泄露。

---

*本提示词由阶段 4 统筹会话于 2026-12-17 13:52 生成（G1b，G1 第 2 段）。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-17 14:14 · G1b 交付 1 放行，进文档 → `--quick` → `--full 142` → 交付 3）

> 交付 1 已核：开工 HEAD `70702b0`、tracked 空、未跟踪折叠 108（文件级 560）；`--quick` 21 绿 92.9s（日志 `e2e-logs/20261217-135808/`，21 份，解释器路径正确）；`test-migrate.php` 111/0；DEPLOY 19 处命中清单无遗漏（`12 张表` 仅 `:150`）；`migrate.php` 退出码/锁/命令面、`LB_MIGRATE_SIGNATURE` 12 表 82 列、`LEGACY_FILES` 10 名、`lb_migrate_forbidden_reason()` 11 条原因、`lb_migrate_build_plan` 读 `schemaFile` :492–495、`read_db` 空库=业务表 0 且无 applied 行、`--status` 残缺 exit 0、`list_directory` 不递归等实测与代码一致。**以下裁定优先于上文冲突处。**

### 8.1 A–H 裁定（全部采纳，附 3 条修正/澄清）

- **A（DEPLOY §10 结构）采纳，但草案引文必须改**：草案首句 blockquote 写「先迁移再传代码」——与步骤 2–4（先覆盖代码再 `--status`/执行）自相矛盾，且工具首次上线时服务器上还没有 `tools/migrate.php`。**改为「先传代码（含 `db/`、`tools/`），再运行 `php tools/migrate.php` 迁移」**；步骤 2 后可加一句可选提示：「要最小化窗口：先传 `db/` 与 `tools/`（不改变站点行为）→ `--status`/`--dry-run`/执行迁移 → 再传其余代码」。其余采纳：保留 `## 10. 更新代码` 编号；legacy 用普通 `### 历史迁移（legacy，10 个文件，已含于基线，不再重放）` 小节（不用 HTML 折叠）；退出码表 0/1/2；`:423/:436` 用「历史注记 + 新命令」草案；`:51` 按 §0.1-1 改写（`db/` 不可删 + nginx `deny all` + `migrate_lib.php:493–495` 读 `schema.sql`）。
- **B（`db/migrations/README.md` 大纲）采纳**：8 节、~125 行（上限 130）；目录规则写（以 `:282–317` 实测为准）；空库判定按代码原文「业务表 0 **且** 无 applied 行」；11 条禁止原因逐项对齐（`DROP DATABASE/SCHEMA` 为一条原因）；`--status` 残缺仍 exit 0 只读要写明。
- **C（一行级同步）采纳**：`CHANGE-MAP.md:552`、`BACKEND.md:423`、`README.md:477`、`README.md:595` 共 4 处；改写后 `CHANGE-MAP.md:552` 与 `BACKEND.md:423` 的口径均为「传代码后运行 `php tools/migrate.php`」（与 A 一致，不得再出现「先跑 SQL」）；其余只列不改。
- **D（DATA-MODEL 1 句）采纳**：`:669` 标题后 1 句，§9 正文一字不动。
- **E（CHANGE-MAP 日志）采纳**：只在 `## 14` 末尾（`:778` 后）追加 1 行，5 列（表头 `:576–577`）；第 2 列「待发布（本地 v332 之上，**未 bump**）」、第 3 列 `12 / 14`、第 5 列「会话：阶段 4 批 G1b」；摘要含 G1a 两笔 `82c5e40`/`472b515` 与文档改动；不写 G1b 自己的 SHA；不另加指针小节。
- **F（拆笔）采纳 2 笔**：**笔 3** = `docs/DEPLOY.md` + `db/migrations/README.md`（新建）+ `docs/CHANGE-MAP.md:552` + `docs/BACKEND.md:423` + `README.md:477/:595`；**笔 4** = `docs/CHANGE-MAP.md` 末尾日志行 + `docs/DATA-MODEL.md` 1 句。每笔提交后 `check-doc-anchors.py` 必过；笔 4 后先 `--quick` 21，再 `--full --jobs 1`。
- **G（时间窗）采纳**：当前 14:14，按计划 14:30–15:10 开跑、15:40–16:20 结束可行；**硬门槛开跑 ≤22:35**（留 70 分钟）；`--full` 期间本会话独占；若落窗/护栏 exit 1，按 §0.3 风险四如实记录，不重跑消红。
- **H（不符处）采纳并记录**：`docs/SECURITY.md` 不存在（实为根 `SECURITY.md:13`）、`docs/ARCHITECTURE.md:30/:124/:237`、`docs/SMTP.md:64/:96–97`、`PLAN/HANDOFF/LANDING-BRIEF/通知*/reports` 等命中 → 全部**只列不改**，写进交付 3 的「发现但不改」遗留清单（`PLAN-*` 与历史 PROMPT 可不逐个列行，给「文件名 + 1 句」即可）。

### 8.2 数字口径与附加红线（G1b 终态）

- 文档 diff：**只 6 个 `.md`**（`docs/DEPLOY.md`、`db/migrations/README.md`（新）、`docs/CHANGE-MAP.md`、`docs/BACKEND.md`、`README.md`、`docs/DATA-MODEL.md`）；`git diff --name-only 472b515..HEAD` 只含 `.md`。
- 残留自证：`grep -n "先跑 SQL\|先执行 SQL\|先执行 .*\.sql 再传代码\|粘贴 .*\.sql" docs/DEPLOY.md` 无矛盾残留（历史小节除外）；`grep -n "先跑 SQL" docs/CHANGE-MAP.md docs/BACKEND.md` 无残留。
- 闸门：`--quick` **21 绿**（复跑）；`php e2e/test-migrate.php` 111/0；**`--full --jobs 1` 142 脚本** = 142 绿 / 0 黄 / 0 红 / 0 已知腐化，exit 0；`check_shell`（31/35）/ `_check_script` / `check-doc-anchors` 全过。
- 交付 3：G1 结项十项（合并 G1a + G1b）；真实 MySQL 6 条待验命令 + 期望输出、明写「未验 · 待 G2/现场」；G2 建议；`git status --porcelain --untracked-files=no` 空 + 未跟踪 108（折叠口径）。
- 不改 `docs/LEDGER-阶段4.md`；不 bump、不出包、不推送、不部署；凭证/口令零泄露。
- 笔 3 里改 `docs/CHANGE-MAP.md` 的 `:552` 与笔 4 追加日志行是同一文件两次编辑，均可独立 `git revert`（笔 4 先退）；提交一律 `git add <具体文件>`、中文说明。

### 8.3 下一步

- 按 §8.1 落笔 3 → 笔 4 → `--quick` 21 → `--full --jobs 1` 142 → 交 **G1 交付 3（结项报告）**。
- 交付 3 后我核验；G1 结项即阶段 4 为 **12 / 13 段 + G2 待写**；**G2 提示词等 G1 结项后、陛下说「写」再出**（另开新会话；届时写入 G1 已留命令/函数入口、真实 MySQL 待验 6 条、线上只打标步骤）。

---

## 9. 统筹裁定（2026-12-17 17:22 · G1b 交付 3 · **G1 放行结项**）

> 独立复核（统筹）：终态 HEAD `84ee210`；笔 3 `f89bed2`（5 文件：`docs/DEPLOY.md`、`db/migrations/README.md`（新）、`docs/CHANGE-MAP.md`、`docs/BACKEND.md`、`README.md`，+173/−38）→ 笔 4 `84ee210`（2 文件：`docs/CHANGE-MAP.md`、`docs/DATA-MODEL.md`，+3/−0）；G1a 两笔 `82c5e40`/`472b515` 在链上；`git diff --stat 2990781..HEAD` = **6 `.md` +176/−38**，`--name-only` 仅 `.md`（`472b515..HEAD` 9 文件全 `.md`，另 3 为统筹台账/提示词）；tracked 空、未跟踪折叠 108（文件级 560）；改后行数 `DEPLOY.md` 767 · `db/migrations/README.md` 116 · `CHANGE-MAP.md` 779 · `DATA-MODEL.md` 758 · `BACKEND.md` 520 · `README.md` 631，与自报一致。

### 9.1 验收结论

- **内容抽查通过**：`DEPLOY.md:533` §10 保留编号、`:535` 新口径「**先传代码（含 `db/`、`tools/`），再运行 `php tools/migrate.php` 迁移**」（§8.1-A 修正已落实）、退出码表、六步（含最小窗口可选句）、`:565` 普通 `### 历史迁移（legacy…）` 小节、`:575` 下一节顺延；`:53–54` `db/` 不能删（含 `migrate_lib_build_plan` 与 nginx deny）；`:154` 共 13 张表含 `schema_migrations`；`:429/:442–443/:667–669/:675` 同步。`db/migrations/README.md` 116 行 8 节，命令/退出码/三状态/基线行/legacy 10/写法规范/11 条禁止原因（与 `lb_migrate_forbidden_reason()` 逐项一致）/目录与锁/schema 同步规则/「SQLite 桩不代表真实 MySQL 已验」全部与代码实测对齐。`CHANGE-MAP.md:779` 5 列日志行（`2026-12-17 | 待发布（本地 v332 之上，**未 bump**） | 12 / 14 | …含 `82c5e40`/`472b515`… | 会话：阶段 4 批 G1b`）、`:552` 与 `:43` 同口径；`DATA-MODEL.md` §9 仅 +2 行（1 句引用块 + 空行），正文零改动；`BACKEND.md:423`、`README.md:477/:595` 各 1 行。
- **残留自证（统筹实跑）**：`grep -n "先跑 SQL\|先执行 SQL\|先执行 .*\.sql 再传代码\|粘贴 .*\.sql" docs/DEPLOY.md` → exit 1 无输出；`grep -n "先跑 SQL" docs/CHANGE-MAP.md docs/BACKEND.md` → exit 1 无输出。
- **静态三件（统筹实跑）**：`check-doc-anchors.py` 通过；`check_shell.py` 通过（SW ASSETS 31 / 引用 21 / 必需 24 / FIXED 35）；`node _check_script.mjs` exit 0（`PHP BOM: none`）。
- **单测与闸门**：`php e2e/test-migrate.php` → **111/0**（统筹实跑）；`--quick` **独立复跑 21 绿 / 0 黄 / 0 红 / 0 已知腐化**，106.5s（解释器 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，日志 `e2e-logs/20261217-172048/`，21 份）；`--full --jobs 1` 第二轮 **142 脚本全绿 exit 0**（4943.3s，日志 `e2e-logs/20261217-154102/` 实点 142 份，内含 `verify-notify-center.py.log`「通过 53 / 53」、`test-migrate.php.log`「通过 111 / 失败 0」）。
- **首轮偶发假红（如实披露，接受）**：首轮 `e2e-logs/20261217-142703/`（142 份）唯一红 `verify-notify-center.py` 52/53，断言「贴右侧边缘…」`cardRight=362 btnRight=410 gap=-48`（统筹已核日志原文）；单跑 53/53、次轮全量绿，两轮日志均保留。判定为偶发 UI 几何假红（G1a 未触前端、G1b 只改 `.md`）；**不登记 `known-red`**（保持清零口径），记入遗留观察项（再遇同类连续 2 次再评估）。
- **越权 1 行追认**：`CHANGE-MAP.md:43`（常改约定表）原不在授权范围，但为满足 §8.2「grep 无残留」而同步，单行可独立回退——**追认，无需回退**。
- **G1-1..G1-9 全过**（G1a 引 §8.5 + G1b 本次实测回查）；G1b-1..G1b-7 全过；未改 `docs/LEDGER-阶段4.md`、未 bump、未出包/推送/部署；凭证零入文档。

### 9.2 遗留（不阻塞）

1. **真实 MySQL 端到端未验**（本机无 MySQL）：G1b 交付 3 §6 的 6 条命令 + 期望输出留 G2/现场；`README.md` 已明写「SQLite 桩不代表真实 MySQL 已验」。
2. **「发现但不改」清单**（裁定 H）：`SECURITY.md:13`、`docs/ARCHITECTURE.md:30/:124/:237`、`docs/SMTP.md:64/:96–97`、`docs/HANDOFF*.md`、`docs/PLAN-*.md`、`docs/LANDING-BRIEF.md:158`、`docs/倒数日独立页执行方案.md:174`、`docs/通知*`、`docs/reports/*`、历史批 PROMPT——记遗留，不阻塞。
3. **`verify-notify-center.py` 偶发几何假红**（见 §9.1）；不登记 known-red。
4. 既有遗留照记（三渠道真实发送待现场、`push_diag.php` 未适配、E3 跳过三项、`test-email-code.php` 00:00–01:00 跨日假红、通知中心 701–1100px 无入口、39 条 CSS 阻塞等）。

### 9.3 状态与下一步

- **G1 放行结项**（G1a 笔 1 `82c5e40` / 笔 2 `472b515`；G1b 笔 3 `f89bed2` / 笔 4 `84ee210`）。阶段 4 仍 **12 / 13 段**——G 段只剩 **G2**（空库回放 + 线上等价核对 + 只打标演练 + 发布衔接）。
- **G2 提示词等陛下说「写」再出**（另开新会话）；写入：G1 已留入口（`tools/migrate.php` 命令/退出码、`migrate_lib.php` 函数、`LB_MIGRATE_SIGNATURE`/`LEGACY_FILES`、锁名）、真实 MySQL 6 条待验命令（交付 3 §6）、线上只打标步骤、`SHOW CREATE TABLE` 等价核对口径（5.7/8.0 格式差异）、缺项补齐预案（残缺库按缺项人工补列后再 `--baseline`，不擅改产品）、发布衔接与回滚。
- G1 提交链：`82c5e40 → 472b515 → 5896e96 → e1f16f3 → 70702b0 → 2990781 → f89bed2 → 84ee210`（+ 统筹本验收提交）。
