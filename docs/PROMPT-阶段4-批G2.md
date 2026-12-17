# 阶段 4 批 G2 · 迁移机制（第 2 段 / 收口）：只读审计比对工具 + 线上演练 SOP + 阶段 4 结项回报（G 拆段之 G2）

> 2026-12-17 17:32 · 统筹出稿。**G1 已放行结项**（G1a 笔 1 `82c5e40` / 笔 2 `472b515`；G1b 笔 3 `f89bed2` / 笔 4 `84ee210`；`--quick` 21 绿、`--full --jobs 1` 142 全绿 exit 0 日志 `e2e-logs/20261217-154102`；核验见 `docs/PROMPT-阶段4-批G1.md` §8.5 与 `docs/PROMPT-阶段4-批G1b.md` §9）。本文件是 **G2**——**另开的执行会话**，是阶段 4 最后一段的最后一步；做完即 **13 / 13 段**（出包/上线仍等陛下指令）。
> 约束基线：`docs/PROMPT-阶段4-批G1.md` §8.1（裁定 A–H：基线签名 12 表 82 列「至少包含」、`--status` 连接成功一律 0、`--baseline` 只打标不跑增量、checksum 计划阶段整轮拒跑、锁 `lifeboard_migrate_<库名>`、退出码 0/1/2 等）与 `docs/PROMPT-阶段4-批G1b.md` §9（G1 结项、真实 MySQL 未验）。本批**不改 G1 已结项的工具**（`tools/migrate.php` / `tools/migrate_lib.php` 零改动）。
> **本文件行号与数字是统筹 2026-12-17 17:30 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。
> 体量：2 个新工具文件 + 单测扩展 + 1 份 SOP + 少量文档 ≈ 700–1,000 行；**不跑 `--full`**（见 §0.2-豁免）；目标 ≤2h。**先交付 1 停批（探测 + 方案 + 裁定 A–H），批后落笔 5/笔 6 → `--quick` 21 → 静态三件 → 交付 3 结项回报。**

---

## 0. 你是谁 / 本批做什么

你是**G2 的执行会话**（另开的新会话）：按本提示词落地、自检、回报。**不改提示词范围外的文件、不写 `docs/LEDGER-阶段4.md`、不填自己的提交 SHA 进台账**（统筹填）。**先交付 1 停批，等我批完再动代码。**

### 0.1 本批做什么（G2 = 只读审计比对工具 + 线上演练 SOP + 收口）

1. **只读审计/比对 CLI（新建 `tools/migrate_audit_lib.php` + `tools/migrate_audit.php`）**
   - 用途：给陛下在现场（线上库 / 临时回放库）**一条命令**完成：库状态与签名体检、逐表 `SHOW CREATE TABLE` 归一化导出、两份 dump 的「差异 0」比对——支撑 G2 的「空库回放 vs 线上等价核对」。
   - **只读硬约束**：只允许 `SHOW …` / `SELECT …`（含 `information_schema`）；**不得** `INSERT`/`UPDATE`/`DELETE`/`ALTER`/`CREATE`/`DROP`/`REPLACE`/`TRUNCATE`；不建表、不加锁、不写任何文件（重定向由 shell 做）。桩层 SQL 白名单断言锁死。
   - CLI-only（仿 `tools/push_tick.php:17–24`：`define('LIFEBOARD_API', 1)` → `PHP_SAPI !== 'cli'` 404 → `require bootstrap` → `require migrate_lib` → `require migrate_audit_lib`）；`api/config.php` 缺失/不完整/连接失败的中文脱敏错误**复用 `lb_migrate_config_missing_message()`（:732）/ `lb_migrate_connection_error()`（:741）/ `lb_migrate_sanitize_text()`（:749）**；不打印密码/user/DSN/config 内容。
   - 命令面（建议，交付 1 裁定 B 定稿）：无参 = 体检报告；`--dump` = 仅输出归一化 DDL（可重定向存文件）；`--compare <file>` = 当前库 dump 与文件比较；`--help`（`-h`，不连库）。退出码：`0` 成功/等价；`1` 失败或发现差异；`2` 用法错误。
   - **默认报告**内容（复用 `lb_migrate_read_db()` :387 / `lb_migrate_collect_status()` :647 / `lb_migrate_format_status()` :798 / `LB_MIGRATE_SIGNATURE` :40 / `lb_migrate_missing_signature()` :348）：库状态（空库/基线库/残缺库 + 缺项列表）、签名之外「多出的表 / 多出的列」（信息性，不阻断——「至少包含」语义）、`schema_migrations` 行摘要、逐表 `SHOW CREATE TABLE` 归一化文本（或提示用 `--dump`）。
   - **归一化规则（写进 lib、单测锁死、SOP 写明）**：取 `SHOW CREATE TABLE` 第 2 列（DDL 文本）；去掉 `AUTO_INCREMENT=\d+`；抹平整型显示宽度：`(int|smallint|mediumint|bigint)\(\d+\)` → 去 `(N)`，`tinyint(1)` **保留**、`tinyint(N)`（N≠1）去 `(N)`（MySQL 5.7 显示 `bigint(20) unsigned`、8.0 显示 `bigint unsigned`；`tinyint(4)` vs `tinyint`）；统一换行为 `\n`、去行尾空白；**按表名排序**输出（每表前加 `-- table: <name>` 之类稳定分隔头，格式交付 1 定稿）。
   - **`--compare <file>`**：读文件与当前库归一化 dump 逐表比较——完全一致 → 输出「等价：N 张表逐表一致」exit 0；有差异 → 输出差异摘要（缺失表/多出表/首个差异表名与首个不同行/片段）exit 1；文件不存在/不可读 → 中文错误 exit 1。
2. **单测扩展（不新增脚本）**：把 audit 的断言**追加进现有 `e2e/test-migrate.php`**（`--quick` 仍 21、`--full` 仍 142；**不新建 `e2e/test-*.php`、不改 `tools/run_e2e.py`**）：
   - 归一化夹具：5.7 与 8.0 两种 `SHOW CREATE TABLE` 文本（整型显示宽度、`AUTO_INCREMENT=12`、CRLF、行尾空格）归一后相等；`tinyint(1)` 不被误抹；`ENUM`/`CHARSET`/`COLLATE`/外键/索引不被破坏；
   - compare：同文 = 等价 exit 0；缺表/多表/改列/改索引 各一例 → 差异 exit 1 且摘要含表名；文件缺失 → exit 1；
   - 报告/只读：假 PDO/闭包桩驱动 `--status` 式报告；SQL 白名单断言（audit 路径只出现 SHOW/SELECT/DESCRIBE/information_schema，无任何写语句关键字）；
   - CLI 静态断言：`migrate_audit.php` 引导顺序、`PHP_SAPI !== 'cli'` 404、argv 先于连库、`--help` exit 0、未知参数 exit 2、无 `$_GET/$_POST/$_REQUEST`；
   - `migrate.php` / `migrate_lib.php` 零改动（diff 断言）。
3. **演练与线上核对 SOP：新建 `docs/MIGRATION-VERIFY.md`**（~120–180 行；交付 1 裁定 C 定名）——给陛下现场照抄，**每条命令附期望输出原文**（对代码实测，不凭印象）：
   - **0 安全前提**：先备份（`docs/DEPLOY.md` §8 / 宝塔快照）；只读优先（`--status`、`--dry-run`、`migrate_audit.php`）；写操作仅 `--baseline` 与 `up`；本机无 MySQL，全部在线上或临时库执行。
   - **A 线上只打标（不改数据）**：`php tools/migrate.php --status`（期望：`数据库状态：基线库（12 张业务表 / 82 列签名齐全）`、`基线标记：未打标（运行 php tools/migrate.php 或 --baseline 自动补标）`、`已应用迁移：0 条`、`待应用迁移：0 条`，exit 0）→ 记录 12 张业务表 `CHECKSUM TABLE`（给出 SQL 清单）→ `php tools/migrate.php --baseline`（期望 `[OK] 已写入基线标记：0000_baseline（仅打标，未执行增量）`，exit 0）→ 复核 `SELECT version, filename, source, LEFT(checksum,12) AS checksum12, applied_at, exec_ms FROM schema_migrations;`（期望仅 1 行 `0000_baseline / __baseline__ / baseline`）→ `CHECKSUM TABLE` 前后一致 → `php tools/migrate.php`（期望 `[OK] 无待办：基线已打标，无待应用迁移。`，exit 0）→ `--status` 复核基线标记行已出现。
   - **B 空库回放（临时库，绝不碰线上库）**：建临时空库（如 `todo_migrate_replay`）→ 建**最小回放目录**（复制 `api/config.php` 并只改其副本里的库名为临时库、`api/bootstrap.php`、`db/`、`tools/migrate.php`、`tools/migrate_lib.php`、`tools/migrate_audit*.php`）→ `php tools/migrate.php --status`（期望空库 + `基线标记：不适用…`）→ `--dry-run`（期望 `将执行：db/schema.sql（13 条语句，建 13 张表）`、`本次不会写入数据库。`，exit 0）→ `php tools/migrate.php`（期望 `[OK] 已按 db/schema.sql 初始化：执行 13 条语句`、`[OK] 已写入基线标记：0000_baseline`、`[OK] 无待应用迁移。`，exit 0）→ 再跑一次（`[OK] 无待办…` exit 0）→ `php tools/migrate_audit.php --dump > /tmp/replay.sql` → `--status`（基线库 / 已应用 0 / 待应用 0）。测完删临时库与回放目录。
   - **C 线上等价核对（差异 0）**：线上只读 `php tools/migrate_audit.php --dump > /tmp/online.sql`；把 `/tmp/online.sql` 带到回放环境 `php tools/migrate_audit.php --compare /tmp/online.sql`（或 `diff -u` 归一化文本）→ 期望「等价：13 张表逐表一致」exit 0；说明 5.7↔8.0 已由归一化抹平的差异与**仍可能出现的版本差异**如何逐行判定；不一致排查顺序（表→列→索引→约束→排序规则）；**缺列预案**：`--status` 报 `缺列：x.y` 的残缺库不自动打标、零写入 → 人工按 `db/schema.sql` 补列后再 `--baseline`；多出表/列不阻断（「至少包含」）。
   - **D 重复执行幂等**：`up` 连跑两次、`--status`/`--dry-run` 零写入、`CHECKSUM TABLE` 不变、`schema_migrations` 行数不变。
   - **E 发布衔接与回滚**：与 `docs/DEPLOY.md` §10（`:533` 起；新口径「先传代码（含 `db/`、`tools/`），再运行 `php tools/migrate.php` 迁移」）一致；回滚 = 代码回退 + 数据库按备份恢复（迁移只增不删、无自动回滚）；给「现场记录模板」（把命令输出贴回台账/上线前验收清单）。
   - **F 未验边界**：明写本机无 MySQL（无 `mysql/mysqld/mariadb`、`docker info` exit 1、WSL 被沙箱拦）→ 真库四场景交陛下现场；**不得写已验**。
4. **文档与地图（小改）**：
   - `docs/DEPLOY.md` §10（`:533–573`）末尾加 1 行指向 `docs/MIGRATION-VERIFY.md`（验证与演练 SOP）；
   - `db/migrations/README.md` §1（`:6`）/ §8（`:113`）各加 1 行提到 `tools/migrate_audit.php`（只读体检/导出/比对）与 SOP 引用；
   - `docs/CHANGE-MAP.md` 末尾（`:779` 后）追加 1 行日志（5 列，表头 `:576–577`；第 2 列「待发布（本地 v332 之上，**未 bump**）」、第 3 列 `12 / 14`、第 5 列「会话：阶段 4 批 G2」；摘要：只读审计比对工具 + 单测扩展 + `MIGRATION-VERIFY.md` + 阶段 4 收口 13/13；**不写 G2 自己的 SHA**；只追加不改旧行）；
   - 不改 `docs/LEDGER-阶段4.md`、不改 `docs/PROMPT-*`。

### 0.2 本批不做（越界即打回）

- **不改 G1 已结项代码**：`tools/migrate.php`、`tools/migrate_lib.php`、`db/schema.sql`、`db/migrations/*.sql`、`install/` **零改动**（若确需动 `migrate_lib.php` 才能实现，停手回报，不自行改）。不改 `api/`、`assets/`、`index.html`、`home.html`、`service-worker.js`。
- **不改其它 e2e**：只允许在 `e2e/test-migrate.php` 追加断言；不改 `tools/run_e2e.py`（不新增脚本）；不改其它 `e2e/*`。
- **不跑 `--full`（统筹预先裁定，默认豁免）**：本批零产品代码改动（只新增只读 CLI + 扩展 quick 内单测 + 文档），142 全量基线沿用 G1b 终态（`e2e-logs/20261217-154102`，142 全绿 exit 0）；闸门 = `--quick` 21 绿 + `test-migrate.php` + 三静态 + 「全仓无 `migrate_audit` 被产品/e2e 引用」自证。交付 1 如认为必须跑 full，给出理由交统筹改判（届时可能拆 G2a/G2b）。
- **不启动 Docker Desktop / WSL / 安装软件 / 改系统设置**（WSL 被安全策略拦、Docker daemon 未起；不要尝试绕过）；不连接、不改动线上库（本机无 DB 凭据，`.env.local` 只有测试账号 `LB_PWD`）；不读/不打印 `api/config.php`。
- 不 bump（`?v=332`）、不出包、不推送、不部署、不引入依赖；不动 108 未跟踪项（折叠口径；文件级 560）。
- 不删既有文档信息；不把「SOP + 离线单测」写成「真实 MySQL 已验」；凭证/口令零入文档。

### 0.3 风险与收益

- **收益**：陛下一条只读命令完成「线上体检 + 逐表导出 + 差异 0 比对」；一份可照抄 SOP 收口「空库回放 / 线上等价 / 只打标 / 幂等 / 发布衔接」；阶段 4 走到 13/13。
- **风险一：审计脚本破只读** → SQL 白名单断言 + 代码只出现 SHOW/SELECT；单测 + 交付 3 给 grep 自证。
- **风险二：归一化不完善**（5.7/8.0 显示差异、`tinyint(1)` 误抹、CRLF）→ 夹具单测锁死；SOP 写明规则与「仍可能差异逐行判定」。
- **风险三：SOP 期望输出与代码不符** → 每条输出原文对 `migrate.php` / `migrate_lib.php`（`format_status` :798–855、`format_plan` :858–887）实测或引源码行号，不得凭印象。
- **风险四：越界改 G1 代码 / 跑 full 超预算** → 红线；diff 自查只含白名单文件。
- **风险五：把「未验」说成「已验」** → 交付 3 与 SOP 都明写「本机无 MySQL · 真库四场景待陛下现场」；阶段 4 结项报告如实挂账。

---

## 1. 交付 1（先做，停一次等我批；轻量）

**不要改文件。** 交付 1 交下面四块后停批：

### 1.1 范围与风险表

逐文件列：文件 / 实测锚点（行号）/ 预计改动行数 / 风险 / 回退 / 笔号。至少覆盖：`tools/migrate_audit_lib.php`（新）、`tools/migrate_audit.php`（新）、`e2e/test-migrate.php`（追加）、`docs/MIGRATION-VERIFY.md`（新）、`docs/DEPLOY.md`（+1 行）、`db/migrations/README.md`（+1–2 行）、`docs/CHANGE-MAP.md`（+1 行）。给 2 笔建议：笔 5 = 审计 lib + CLI + `test-migrate.php` 追加（`--quick` 21）；笔 6 = SOP + DEPLOY/README/CHANGE-MAP。

### 1.2 前置探测（必须给命令与输出）

1. **现状**：`git log -1`（快照 `836f8a0`）；`git status --porcelain --untracked-files=no` 空；折叠 108 / 文件级 560；`git log --oneline -8`（确认 `82c5e40` `472b515` `f89bed2` `84ee210` 在链上）；`--quick` 21 绿基线（贴汇总行 + 解释器完整路径 + 日志目录）；`php e2e/test-migrate.php` → 111/0。
2. **MySQL/Docker 实测**：`which mysql mysqld mariadb`（无）；`docker info`（exit 1）；**不尝试启动 Docker Desktop / WSL**（WSL 被安全策略拦）；PHP 版本与模块（`pdo_mysql/pdo_sqlite/sqlite3`）；结论：本机无真库，走 SOP 路径。
3. **G1 代码锚点复核**（`grep -n` 输出）：`migrate_lib.php` 常量 :21–23 / :26–37 / :40；函数 :62 `lb_migrate_table_ddl`、:88 `split_sql`、:224 `forbidden_reason`、:266 `filename_error`、:282 `list_directory`、:324 `parse_file`、:348 `missing_signature`、:367 `mysql_schema`、:387 `read_db`、:430 `build_plan`、:531 `ensure_table`、:536 `insert_baseline`、:558 `apply`、:627 `apply_baseline_only`、:647 `collect_status`、:695 `parse_args`、:718 `usage_text`、:732 `config_missing_message`、:741 `connection_error`、:749 `sanitize_text`、:769 `lock_name`、:779 `lock`、:791 `unlock`、:798 `format_status`、:858 `format_plan`；`migrate.php` 引导 :17/:19–22/:24–25 与全部 `[OK]/[错误]/[用法错误]` 输出原文（grep）；`format_status`/`format_plan` 的全部输出行原文（给 `--status` / `--dry-run` 期望输出用）。
4. **`SHOW CREATE TABLE` 归一化依据**：本机无真库 → 以公开已知的 5.7/8.0 差异构造夹具（整型显示宽度 `bigint(20)` vs `bigint`、`tinyint(4)` vs `tinyint`、`tinyint(1)` 保留、`AUTO_INCREMENT=12`、`DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`、CRLF）；`db/schema.sql` 里实际用到的类型/关键字清单（`grep` 统计：`INT UNSIGNED`、`BIGINT UNSIGNED`、`TINYINT(1)`、`VARCHAR`、`ENUM`、`DATETIME`、`LONGTEXT`、`TEXT`、`CHAR`、`DECIMAL?` 等，确认归一化规则不误伤）；给夹具样例 2 段（5.7 版 / 8.0 版）与归一化后应相等的结果。
5. **测试面与引用**：`e2e/test-migrate.php` 结构（末尾计数输出方式、`chk()` 助手、现有 111 断言分布）；`grep -rn "migrate_audit" .`（全仓无命中，新名字不冲突；确认 e2e 与产品代码无引用 `tools/migrate_*` 之外的东西）；`tools/run_e2e.py` 不动（quick 21 / full 142 计数不变）；`check-doc-anchors.py` / `check_shell.py`（31/35）/ `node _check_script.mjs` 现状通过。
6. **文档锚点**：`docs/DEPLOY.md`（767 行；§10 `:533`–`:573`，`:535` 新口径、`:565` legacy、`:575` §11）；`db/migrations/README.md`（116 行；`## 1.` :6、`## 8.` :113）；`docs/CHANGE-MAP.md`（779 行；`:576–577` 表头、`:779` 末行）；`docs/DATA-MODEL.md` §9 已注记（不改）。

### 1.3 需要裁定的取舍（A–H）

每条给「选项 + 建议 + 理由 + 代价」：

- **A 审计 CLI 形态**：选项：①（建议）新增 `tools/migrate_audit_lib.php`（纯函数：归一化、dump 拼装、compare、报告拼装、可注入 PDO/读结构闭包）+ `tools/migrate_audit.php`（CLI 壳），复用 `migrate_lib.php` 的状态/签名/脱敏；② 只写 SOP + SQL，不加工具（省事但线上核对靠手工肉眼 diff）；③ 给 `migrate.php` 加 `--audit`/`--dump`（**不建议**：动 G1 已结项 CLI 面，测试与文档连锁）。给推荐。
- **B 审计命令面 / 输出 / 归一化规则 / 退出码**：
  - 命令：默认报告 / `--dump` / `--compare <file>` / `--help`（`-h`）；是否要 `--json`（不建议）。
  - 默认报告输出分栏与示例（库状态、签名缺项、多出表/列、`schema_migrations` 摘要、dump 提示）；是否复用 `lb_migrate_format_status()` 原文再追加两段（建议：前半直接复用，新增「多出的表/列」段）。
  - `--dump` 格式：每表 `-- table: <name>` + 归一化 DDL + 空行；按表名排序；是否包含 `schema_migrations`（建议：**包含**，让「空库回放 vs 线上」连它也比；或按裁定 B 说明）；文件头是否写一行 `-- lb-migrate-audit dump v1`（建议写，便于识别）。
  - 归一化规则清单（见 §0.1-1）逐条给正则与反例（`tinyint(1)`、`int(11)`、`AUTO_INCREMENT=5`、行尾 `\r`、`DEFAULT 'a;b'` 等）。
  - `--compare`：一致/差异/读文件失败 的文案与退出码；差异摘要粒度（首个差异表 + 首个不同行 + 行号，或逐表列出）。
  - 只读白名单如何测（桩 PDO 记录 SQL → 断言只含 `SHOW`/`SELECT`/`DESCRIBE` 且无写关键字）。
- **C SOP 落点**：新建 `docs/MIGRATION-VERIFY.md`（建议）还是并入 `docs/DEPLOY.md` 附录；文件名（`MIGRATION-VERIFY.md` / `MIGRATE-RUNBOOK.md`）；`docs/DEPLOY.md` §10 引用加在哪一行（建议 `:537` 引文段末或 §10 末尾一行）；`db/migrations/README.md` §1/§8 加行位置；`docs/CHANGE-MAP.md` 日志行第 3 列节号（建议 `12 / 14`）。
- **D 测试放置**：追加进 `e2e/test-migrate.php`（建议，quick 仍 21 / full 仍 142）；或新 `e2e/test-migrate-audit.php`（quick 22 / full 143 → 需重跑 full，不建议）；预计新增断言数。
- **E 闸门**：默认**不跑 `--full`**（理由见 §0.2），交付 3 需给豁免自证（`grep -rn "migrate_audit"` 无产品/e2e 引用；`git diff --name-only` 仅白名单文件；`--quick` 21 绿）；如交付 1 有强理由要跑 full，请写清并接受拆段。
- **F SOP 细节**：最小回放目录做法（复制 `api/config.php` 副本改库名；是否需要 `api/secret_box.php`？`migrate.php` 只 require bootstrap + migrate_lib，`migrate_audit.php` 同——列清最小文件集并实测依赖）；`CHECKSUM TABLE` 12 表 SQL 清单；缺列补齐预案措辞；线上 `--baseline` 前是否要求先 `migrate_audit.php --dump` 留底（建议留）；回滚步骤。
- **G 交付 3 的「阶段 4 收尾」**：13/13 段总结要点、给陛下的「现场执行 6 步清单」（一页可复制）、上线前验收清单（A2/A3/A4/A6 + G1/G2 真库待验 + 三渠道真实发送待现场）——只给建议稿，台账由统筹改。
- **H 其它发现 / 与提示词不符处**。

### 1.4 交付 1 附：判据与造错草案（对应 §2.1）

把 §2.1 逐条落成「命令 + 期望输出 + 记录位置」；造错草案 ≥2 组（建议：①归一化去掉 `AUTO_INCREMENT` 规则 → compare 误红；②`--compare` 遇差异仍 exit 0 → 单测红；③audit 路径加一条写 SQL → 白名单红）。

---

## 2. 交付 2（批后直接做 → **交付 3 结项回报**）

本段无独立「交付 2 报告」：批后按裁定提交笔 5（审计 lib + CLI + `test-migrate.php` 追加，`--quick` 21）→ 笔 6（SOP + DEPLOY/README/CHANGE-MAP）→ `--quick` 21 → 静态三件 → **G2 交付 3（G2 结项 + 阶段 4 收尾）**。若中途发现需改 G1 代码/大改方案，**停手回报**，不得自行扩围。

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| G2-1 | **审计 CLI 与只读** | 新建 `tools/migrate_audit_lib.php` + `tools/migrate_audit.php`；`php tools/migrate_audit.php --help` 中文 exit 0（不连库）；无 MySQL 实测默认报告/`--dump` → 中文脱敏错误 exit 1（无 user/pass/DSN/config 内容）；`PHP_SAPI !== 'cli'` 404 静态断言；桩层 SQL 白名单：audit 路径只出现 SHOW/SELECT/DESCRIBE/information_schema，**零写语句**；`api/config.php` 缺失走 `lb_migrate_config_missing_message()` 中文 exit 1 |
| G2-2 | **归一化 / dump / compare** | 单测夹具：5.7 版与 8.0 版 `SHOW CREATE TABLE`（整型显示宽度、`AUTO_INCREMENT`、CRLF、行尾空白）归一后相等；`tinyint(1)` 保留；`db/schema.sql` 用到的类型/约束不被误伤；`--dump` 表按名排序、含文件头；`--compare` 同文 = 「等价：N 张表逐表一致」exit 0；缺表/多表/改列/改索引各一例 → exit 1 且摘要含表名；文件缺失 exit 1 |
| G2-3 | **单测扩展与造错** | `php e2e/test-migrate.php` 全过（给新总数，原 111 → 111+N）；不新增 e2e 脚本、`tools/run_e2e.py` 未改；造错 ≥2 组「造错 → 红 → 复原 → 绿」证据 |
| G2-4 | **SOP** | `docs/MIGRATION-VERIFY.md` 含 §0.1-3 的 0/A/B/C/D/E/F 全部场景；每条命令的期望输出与 `migrate.php` / `format_status` :798–855 / `format_plan` :858–887 实测原文一致（逐条给对照）；含「现场记录模板」；明写本机无 MySQL、真库四场景待现场；不写已验 |
| G2-5 | **文档与地图** | `docs/DEPLOY.md` §10 加 1 行引用（给行号）；`db/migrations/README.md` §1/§8 各 1 行（给行号）；`docs/CHANGE-MAP.md` 末尾追加 1 行（5 列、表头 `:576–577`、第 2 列「待发布（本地 v332 之上，**未 bump**）」、第 3 列 `12 / 14`、第 5 列「会话：阶段 4 批 G2」、不写自己 SHA、无乱码）；`check-doc-anchors.py` 通过 |
| G2-6 | **闸门（豁免 full）** | `--quick` **21 绿**（贴汇总行 + 解释器完整路径 + 日志目录）；`php e2e/test-migrate.php` 全过；`check_shell.py` 通过（SW ASSETS 31 / FIXED 35）；`node _check_script.mjs` exit 0；`check-doc-anchors.py` 通过；**不跑 `--full`** 的自证：`grep -rn "migrate_audit"` 无产品/e2e 引用（除 `test-migrate.php` 的断言字符串）、`git diff --name-only` 仅白名单文件、142 基线沿用 `e2e-logs/20261217-154102` |
| G2-7 | **范围与提交** | `git diff --name-only <开工 HEAD>..HEAD` 仅：`tools/migrate_audit_lib.php`（新）、`tools/migrate_audit.php`（新）、`e2e/test-migrate.php`、`docs/MIGRATION-VERIFY.md`（新）、`docs/DEPLOY.md`、`db/migrations/README.md`、`docs/CHANGE-MAP.md`；`tools/migrate.php` / `tools/migrate_lib.php` / `db/schema.sql` / `db/migrations/*.sql` / `api/` / `assets/` / `index.html` / `install/` / `service-worker.js` **零改动**；tracked 空；未跟踪 108（折叠口径）；未改 LEDGER；未 bump/未出包/未推送/未部署 |

### 2.2 造错（只跑绿不算验过）

至少 2 组（建议 3 组）：**造错 → 确认对应判据变红（给输出）→ 复原 → 复跑绿**；造错样本先自证「能红」；不许改产品去消测试红。

---

## 3. 交付 3（**G2 结项 + 阶段 4 收尾**：十项回报）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--quick` 21 绿（绿/黄/红/已知腐化/用时/退出码/日志目录）；`php e2e/test-migrate.php` 新总数；`check_shell` / `_check_script` / `check-doc-anchors`；`--full` 豁免说明（引 142 基线日志 `20261217-154102` 与自证）。
2. **规模**：`git diff --stat <开工 HEAD>..HEAD`、`--name-only`；逐文件行数（`migrate_audit_lib.php`、`migrate_audit.php`、`test-migrate.php` 改后、`docs/MIGRATION-VERIFY.md`、`DEPLOY.md` 改后、`db/migrations/README.md` 改后、`CHANGE-MAP.md` 改后）。
3. **判据实测**：§2.1 G2-1..G2-7 逐条数字与命令。
4. **造错**：≥2 组证据。
5. **工具与 SOP 落地清单**：audit 命令表 + 退出码 + 归一化规则逐条 + 只读自证 + 默认报告/`--dump`/`--compare` 输出样例（SQLite/桩下）；SOP 场景 A–F 命令清单。
6. **真实 MySQL 状态**：如实写「**未验** · 本机无 MySQL（`which mysql/mysqld/mariadb` 无、`docker info` exit 1、WSL 被安全策略拦）」；给陛下的「现场执行 6 步清单」（A 只读快照 → B `--baseline` → C 复核 → D 空库回放 → E compare → F `up` 幂等；一页可复制，含期望输出）；**不得写已验**。
7. **文档改动**：`docs/MIGRATION-VERIFY.md` 大纲；`docs/DEPLOY.md` / `db/migrations/README.md` / `docs/CHANGE-MAP.md` 前后行号；`gen_ai_context` 未跑（`index.html` 未动）。
8. **未解决项 / 遗留**：新增遗留单列（如真库待现场、发现的其它过期文档）；既有遗留照记（三渠道真实发送待现场、`push_diag.php` 未适配、E3 跳过三项、`test-email-code.php` 跨日假红、通知中心 701–1100px 无入口、39 条 CSS 阻塞、`verify-notify-center.py` 偶发等）。
9. **与提示词不符处**。
10. **提交号**（G2 笔 5 / 笔 6 的 SHA；复核 G1a `82c5e40`/`472b515`、G1b `f89bed2`/`84ee210`）+ `git status --porcelain --untracked-files=no` 空 + 未跟踪 108（折叠口径）+ **阶段 4 收尾建议**（13/13 完成表述、上线前验收清单建议稿：A2/A3/A4/A6 + G1/G2 真库待验 + 三渠道真实发送待现场；出包/上线仍等陛下指令）。

---

## 4. 事实核对（统筹 2026-12-17 17:30 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | **以 `git log -1` 为准**（快照 `836f8a0`，12-17 17:22，G1b 交付 3 核验/G1 结项入库；随后统筹提交本提示词） |
| G1 提交链 | `82c5e40`（G1a 笔 1）→ `472b515`（笔 2）→ `5896e96` → `e1f16f3` → `70702b0` → `2990781` → `f89bed2`（G1b 笔 3）→ `84ee210`（笔 4） |
| 进度 | 阶段 4：**12 / 13 段**（G 拆 G1 已结项 / G2 本批）；G2 结项即 **13 / 13**；出包/上线仍等陛下指令 |
| 版本 | 本地/线上 **v332**；阶段 4 全程不 bump（`?v=332`） |
| 关键行数 | `db/schema.sql` 178（13 表）· `tools/migrate_lib.php` 887 · `tools/migrate.php` 122 · `e2e/test-migrate.php` **975** · `tools/run_e2e.py` 947（`GROUPS` :73；`后端单测` :76–93 尾行 `test-migrate.php` :93；`QUICK_GROUPS` :135）· `docs/DEPLOY.md` **767**（§10 `:533–573`；`:535` 新口径；`:565` legacy；`:575` §11）· `db/migrations/README.md` **116**（`## 1.` :6；`## 2.` :27；`## 3.` :50；`## 4.` :56；`## 5.` :65；`## 6.` :98；`## 7.` :106；`## 8.` :113）· `docs/CHANGE-MAP.md` **779**（`:552`、`:43` 已同步；`:569` §14；`:576–577` 表头；`:779` 末行）· `docs/DATA-MODEL.md` 758 · `docs/BACKEND.md` 520 · `README.md` 631 |
| 测试口径 | `--quick` **21 绿**（17 后端单测含 `test-migrate.php` + `verify-api-http` + `verify-ics-subscribe` + 语法 + 文档）；`--full --jobs 1` **142 脚本**（141 + `test-migrate.php`；G1b 终态 142 全绿 exit 0，日志 `e2e-logs/20261217-154102`，4943.3s）；目录 `e2e/*.py` 196、`e2e/test-*.php` 18；本批不新增脚本 → 计数不变 |
| 环境 | 本机**无 MySQL**：`mysql/mysqld/mariadb` 无；`docker info` exit 1（daemon 未起）；WSL 被安全策略拦（不要尝试）；PHP 8.2.29 有 `pdo_mysql/pdo_sqlite/sqlite3`；Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`（**禁裸 `python`**）；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`；`.env.local` 仅 `LB_PWD`（无 DB 凭据） |
| 未跟踪 | 折叠 **108** 项（`git status --porcelain`）；文件级 560；不动、不归置 |

### 4.2 关键锚点（快照）

**`tools/migrate_lib.php`（887 行，纯函数 + 可注入 PDO/reader；G1 已结项，本批零改动）**
- 常量：`LB_MIGRATE_BASELINE_VERSION='0000_baseline'` :21 · `LB_MIGRATE_BASELINE_FILENAME='__baseline__'` :22 · `LB_MIGRATE_LOCK_PREFIX='lifeboard_migrate_'` :23 · `LB_MIGRATE_LEGACY_FILES` :26–37（10 个）· `LB_MIGRATE_SIGNATURE` :40（12 表 82 列）
- 函数：`lb_migrate_table_ddl` :62 · `lb_migrate_is_legacy` :76 · `lb_migrate_split_sql` :88 · `lb_migrate_unquoted_text` :190 · `lb_migrate_forbidden_reason` :224 · `lb_migrate_filename_error` :266 · `lb_migrate_list_directory` :282 · `lb_migrate_parse_file` :324 · `lb_migrate_missing_signature` :348 · `lb_migrate_mysql_schema` :367 · `lb_migrate_read_db` :387 · `lb_migrate_build_plan` :430 · `lb_migrate_ensure_table` :531 · `lb_migrate_insert_baseline` :536 · `lb_migrate_apply` :558 · `lb_migrate_apply_baseline_only` :627 · `lb_migrate_collect_status` :647 · `lb_migrate_parse_args` :695 · `lb_migrate_usage_text` :718 · `lb_migrate_config_missing_message` :732 · `lb_migrate_connection_error` :741 · `lb_migrate_sanitize_text` :749 · `lb_migrate_lock_name` :769 · `lb_migrate_lock` :779 · `lb_migrate_unlock` :791 · `lb_migrate_format_status` :798 · `lb_migrate_format_plan` :858
- `--status` 输出原文（`:798–855`）：`数据库状态：空库（0 张业务表）` / `数据库状态：基线库（12 张业务表 / 82 列签名齐全）` / `数据库状态：残缺库（缺 N 项，up / --dry-run 会拒绝执行）` + `  - 缺项`；`基线标记：不适用（空库，运行 php tools/migrate.php 将按 db/schema.sql 初始化）` / `基线标记：未打标（运行 php tools/migrate.php 或 --baseline 自动补标）` / `基线标记：<version> / <filename> / <time> / 校验 <前12>` / `基线标记：未打标（残缺库不自动打标）`；`已应用迁移：N 条`（`  - 文件名 | version | source | applied_at | checksum前12`）；`待应用迁移：N 条`（`  - 文件名`）；`警告：已应用迁移文件被修改：<f>` / `警告：已应用的迁移文件不存在：<f>`；`历史迁移（已包含于基线，不重放）：10 个（当前目录存在 M 个）`
- `--dry-run` 输出原文（`:858–887`）：`模式：--dry-run（只读预览，不写库、不建表）`；空库 `数据库状态：空库` + `将执行：db/schema.sql（N 条语句，建 13 张表）`；`将写入基线标记：0000_baseline（schema.sql 校验 <前12>）` / `基线标记：已存在（无需写入）`；`待应用迁移：N 个` + `  1. <文件名>（K 条语句，校验 <前12>）`；`无待办：基线已打标，无待应用迁移。`；`本次不会写入数据库。`

**`tools/migrate.php`（122 行，CLI 壳；本批零改动）**
- 引导：`define('LIFEBOARD_API', 1)` :17 · `PHP_SAPI !== 'cli'` 404 :19–22 · `require bootstrap` :24 · `require migrate_lib` :25；argv 解析先于连库；`api/config.php` 缺失检查在 `lb_db()` 之前；锁仅 `up`/`--baseline`；输出原文：`[OK] 无待办：基线已打标，无待应用迁移。` :91 · `[OK] 已按 db/schema.sql 初始化：执行 N 条语句` :95 · `[OK] 已写入基线标记：0000_baseline` :98 · `[OK] 已应用迁移 N 个：…` :101 · `[OK] 无待应用迁移。` :103 · `[OK] 已写入基线标记：0000_baseline（仅打标，未执行增量）` :84 · `[OK] 基线标记已存在，无动作（仅打标，未执行增量）` :85 · `[错误] …` :111 · `[用法错误] …` :31/:108。

**`docs/DEPLOY.md`（767 行）**
- `:26–31` 目录树（`db/`、`tools/migrate.php`、`tools/migrate_lib.php`）· `:53–54` `db/` 不能删 · `:110–111` 安装向导/空库可 `migrate.php` 初始化 · `:154` 共 13 张表 · `:156` 安装器不执行 migrations · `:261–270` nginx deny · `:429` ics 旧命令注记 · `:442–443` push 步骤 · **`§10 更新代码` :533–573**（`:535` 先传代码再迁移；`:539–543` 退出码表；`:545–560` 六步；`:562` 不覆盖 config/install.lock；`:565–573` legacy 小节）· `:575` `## 11. 排错` · `:667–669` 回滚节说明 · `:675` 改了表结构行。

**`db/migrations/README.md`（116 行）**
- `## 1. 命令与退出码` :6 · `## 2. 库状态与行为` :27 · `## 3. 记录与基线行` :50 · `## 4. 历史迁移（legacy，10 个文件）` :56 · `## 5. 增量文件写法规范` :65 · `## 6. 目录扫描、校验与并发` :98 · `## 7. schema.sql 与 migration 同步规则` :106 · `## 8. 分工与边界` :113（`:116` 明写「SQLite 桩不代表真实 MySQL 已验」）。

**`docs/CHANGE-MAP.md`（779 行）**
- `:43` 常改约定表（已改新口径）· `:552` §12 发布清单第 2 条（已改新口径）· `:569` §14 标题 · `:576–577` 日志表头 5 列（`| 日期 | 代码版本 | 改了哪几节 | 改动摘要 | 发起方 |`）· `:779` 末行（G1 日志行）。

**其它**
- `docs/DATA-MODEL.md:669` §9 已注「与数据库迁移无关」；`docs/BACKEND.md:423`、`README.md:477/:595` 已同步；`check_shell.py` 通过（SW ASSETS 31 / 引用 21 / 必需 24 / FIXED 35）；`e2e/check-doc-anchors.py` 通过。

### 4.3 既有约定 / 雷区（本批相关）

- **只读**：`migrate_audit*.php` 只能 SHOW/SELECT（含 information_schema）；不写库、不建表、不加锁、不写文件；不打印密码/user/DSN/config 内容。
- **CLI 惯例**：仿 `tools/push_tick.php:17–24`（define → `PHP_SAPI !== 'cli'` 404 → require bootstrap）；先解析 argv（`--help` 不连库）再连库；`api/config.php` 缺失/连接失败复用 `lb_migrate_*` 中文脱敏函数。
- **不改 G1 已结项文件**（`migrate.php`/`migrate_lib.php`/`schema.sql`/`db/migrations/*.sql`/`install/`）；`test-migrate.php` 只追加断言不删原用例；不新增 e2e 脚本（quick 21 / full 142 计数不变）。
- 提交一律 `git add <具体文件>`；提交说明中文；不写 `docs/LEDGER-阶段4.md`；不填自己 SHA。
- 不 bump、不出包、不推送、不部署；凭证/口令不入文档；不动 108 未跟踪（560 文件级）。
- `docs/CHANGE-MAP.md` 只追加日志行（5 列，表头 `:576–577`）+ 本轮不改既有行；改后以 `git diff` / Read 工具核对无乱码（文件单行极长约 323KB，UTF-8 合法；终端 `tail/cut` 可能显乱码）。
- 不启动 Docker Desktop / WSL / 装软件；不连线上库；不读/打印 `api/config.php`。
- 不跑 `--full`（§0.2 豁免）；如交付 1 要跑 full，须先回报统筹改判。

---

## 5. 红线（本批相关）

1. 不改 G1 已结项代码（`tools/migrate.php`、`tools/migrate_lib.php`、`db/schema.sql`、`db/migrations/*.sql`、`install/`）与任何产品代码/前端/`api/`；G2 diff 只允许 §2.1 G2-7 白名单文件。
2. 审计工具**只读**（SHOW/SELECT only），不写库不建表不加锁；桩层 SQL 白名单单测锁死。
3. 不改 `docs/LEDGER-阶段4.md`、不改 `docs/PROMPT-*`；不填自己的 SHA 进台账。
4. 不用 `git add -A` / `.`；提交说明中文。
5. 不接受自报数字：每条判据给命令与输出；贴汇总行附解释器完整路径；**禁止裸 `python`**。
6. 不钉 HEAD SHA（写「以 `git log -1` 为准」）；动手前重新 `grep` 行号；本文件行号是快照。
7. 写进 SOP 的每条命令与期望输出必须来自代码/实测，不得凭印象；**不得把「SOP + 离线单测」写成「真实 MySQL 已验」**。
8. 不删既有文档信息；不把旧信息改丢。
9. 不越权裁定：交付 1 里 A–H 由统筹批；批前不改文件。
10. 不启动 Docker Desktop / WSL / 装软件；不连线上库；凭证零泄露。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 审计脚本被写进写操作 | 只 SHOW/SELECT；白名单单测；交付 3 grep 自证 `INSERT|UPDATE|DELETE|ALTER|CREATE TABLE|DROP|REPLACE|TRUNCATE` 在 audit 文件中的出现位置（注释/字符串除外） |
| 归一化误伤 `tinyint(1)` 或 ENUM/CHARSET | 夹具单测锁死：`tinyint(1)` 保留、`tinyint(4)` 去宽、`bigint(20)`→`bigint`、`AUTO_INCREMENT=\d+` 去、`ENUM('a','b')` 不动 |
| 5.7 vs 8.0 真实差异超出归一化 | SOP 写明「仍可能差异」判定与逐行说明；真机结果由陛下回传后可按需补规则（G2 不改 G1 代码，若需改规则走后续） |
| SOP 期望输出写错 | 逐条对 `format_status` :798–855、`format_plan` :858–887、`migrate.php` :84/:85/:91/:95/:98/:101/:103 原文；交付 3 给对照 |
| 误跑 `--full`（82 分钟） | §0.2 豁免；闸门只 quick 21 + `test-migrate.php` + 三静态 + 豁免自证；交付 1 有异议先回报 |
| 追加单测改坏原 111 断言 | 只追加不改旧断言；`chk()` 助手沿用；改后 `php e2e/test-migrate.php` 全过（总数 111+N）；`--quick` 21 绿 |
| `CHANGE-MAP.md` 表格式/编码 | 只追加 1 行（5 列，表头 :576–577）；改后以 `git diff` / Read 核对无乱码 |
| 108 个未跟踪项（折叠口径；文件级 560） | 不算改动、不归置；`git status --porcelain --untracked-files=no` 空 |
| 越界改 `migrate_lib.php` | 红线；若真需要（例如复用函数签名不合适），停手回报，由统筹决定是否扩围 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测（含 MySQL/Docker 实测与归一化夹具）/ 裁定 A–H / 判据与造错草案 / 与提示词不符处。
- [ ] 批后：笔 5（`tools/migrate_audit_lib.php` + `tools/migrate_audit.php` + `e2e/test-migrate.php` 追加，`--quick` 21）→ 笔 6（`docs/MIGRATION-VERIFY.md` + `docs/DEPLOY.md` 1 行 + `db/migrations/README.md` 1–2 行 + `docs/CHANGE-MAP.md` 日志 1 行）；`check-doc-anchors` / `check_shell` / `_check_script` 过。
- [ ] 闸门：`--quick` 21 绿（贴汇总行 + 解释器路径 + 日志目录）+ `php e2e/test-migrate.php` 全过（新总数）+ **不跑 `--full`** 的豁免自证（`grep -rn "migrate_audit"`、`git diff --name-only` 白名单）。
- [ ] 交付 3：十项回报（G2 结项 + 阶段 4 收尾）+ 给陛下的「现场执行 6 步清单」（明写真库未验 · 待现场）+ 上线前验收清单建议稿 + `git status --porcelain --untracked-files=no` 空 + 未跟踪 108 + 未改 `migrate.php`/`migrate_lib.php`/`schema.sql` 等自证。
- [ ] 不 bump、不出包、不推送、不部署；不改 `docs/LEDGER-阶段4.md`；凭证/口令零泄露。

---

*本提示词由阶段 4 统筹会话于 2026-12-17 17:32 生成（G2，G 第 2 段 / 阶段 4 收口）。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-17 17:46 · G2 交付 1 放行，进笔 5 → 笔 6 → `--quick` 21 → 交付 3）

> 交付 1 已核：开工 HEAD `1a336a5`（提示词提交，快照 `836f8a0` 为其父，符合预期）；tracked 空、未跟踪折叠 108（文件级 560）；`--quick` 21 绿 125.2s（日志 `e2e-logs/20261217-173501/`，21 份，解释器路径正确）；`test-migrate.php` 111/0；`db/schema.sql` 类型盘点独立复核一致（`INT UNSIGNED`×12、`BIGINT UNSIGNED`×11、`TINYINT(1)`×3、`SMALLINT`×1、`JSON`×1、`ENUM(`×2，无 DECIMAL/FLOAT/DOUBLE/BOOLEAN）；G1 锚点（`migrate_lib` 函数/常量行号、`format_status` :798–855、`format_plan` :858–887、`migrate.php` 输出行号）与提示词一致；`git grep migrate_audit` 仅命中本提示词（产品/e2e/tools 零占用）。**以下裁定优先于上文冲突处。**

### 8.1 A–H 裁定（全部采纳，附 4 条澄清）

- **A 形态：采纳 ①**——新建 `tools/migrate_audit_lib.php`（纯函数 + 可注入 PDO/结构读取器）+ `tools/migrate_audit.php`（CLI 壳），复用 `lb_migrate_read_db` / `collect_status` / `format_status` / `LB_MIGRATE_SIGNATURE` / `lb_migrate_config_missing_message` / `connection_error` / `sanitize_text`；不改 `tools/migrate.php`、`tools/migrate_lib.php`。
- **B 命令面/输出/归一化：采纳，附 3 条澄清**：
  - 默认报告 = 复用 `lb_migrate_format_status()` 原文 + 追加「多出的表/列（信息性，不阻断——「至少包含」语义）」段 + `schema_migrations` 行摘要 + `--dump` 提示；不写库、不建表、不加锁。
  - `--dump`：首行 `-- lb-migrate-audit dump v1`；每表 `-- table: <name>` + 归一化 DDL + 空行；按表名排序；**包含 `schema_migrations`**（共 13 张）。**0 表（空库）时**：输出仅文件头（不报错、exit 0）；`--compare` 0 表对 0 表 → `等价：0 张表逐表一致。` exit 0。
  - 归一化 6 条规则采纳（`tinyint(1)` 保留、`tinyint(N)` N≠1 去宽、整型显示宽度大小写不敏感、去 `AUTO_INCREMENT=\d+`、CRLF→LF、行尾 rtrim）；**额外要求**：`--compare` 读入文件与现生成 dump 在比较前统一换行（`\r\n`→`\n`）与末尾换行处理，保证 `--dump > file` 重定向结果与内存串逐字节可比；严格相等语义（一致 exit 0 `等价：N 张表逐表一致。`；差异 exit 1 并给缺表/多表/首个差异表与首个不同行；文件不可读中文 exit 1）。只读白名单单测（桩 PDO 记录含 prepare 的全部 SQL；只允许 `SHOW`/`SELECT`/`DESCRIBE`/`information_schema`）采纳。
- **C 落点：采纳**：新建 `docs/MIGRATION-VERIFY.md`；`docs/DEPLOY.md` 在 `:573` 后加 1 行（指向 SOP）；`db/migrations/README.md` 在 `:25` 后与 `:116` 后各加 1 行（audit 工具 + SOP 引用）；`docs/CHANGE-MAP.md` 第 3 列 `12 / 14`。
- **D 测试：采纳**：追加进 `e2e/test-migrate.php` 新增 `section('8. 只读审计 / 归一化 / dump / compare / 白名单')`，约 40–55 条断言（111 → 约 151–166）；`--quick` 仍 21、`--full` 仍 142；`tools/run_e2e.py` 不动；只追加不改原 111 断言。
- **E 闸门：同意豁免 `--full`**：闸门 = `--quick` 21 绿（贴汇总行 + 解释器完整路径 + 日志目录）+ `php e2e/test-migrate.php` 新总数 + `check_shell`（31/35）/ `_check_script` / `check-doc-anchors` + 豁免自证（`git grep -n "migrate_audit"` 除本提示词/单测断言外无产品/e2e 引用；`git diff --name-only` 仅白名单 7 文件；142 基线沿用 `e2e-logs/20261217-154102`）。
- **F SOP 细节：采纳**：最小回放目录依赖清单 = `api/config.php`（副本改库名）+ `api/bootstrap.php` + `db/schema.sql` + `db/migrations/*.sql`（保留 10 个 legacy 使输出一致）+ `tools/migrate.php` + `tools/migrate_lib.php` + `tools/migrate_audit_lib.php` + `tools/migrate_audit.php`（不需 `api/secret_box.php`）；`--baseline` 前先 `--dump > /tmp/xxx.sql` 留底；`CHECKSUM TABLE` 12 张业务表 SQL 清单；缺列预案；回滚（代码回退 + 备份恢复，无自动回滚）。
- **G 交付 3：采纳**：十项回报（G2 结项 + 阶段 4 收尾）+ 给陛下的「现场执行 6 步清单」（A 只读快照 → B `--baseline` → C 复核 → D 空库回放 → E `--compare` → F `up` 幂等，一页可复制，含期望输出）+ 上线前验收清单建议稿（A2/A3/A4/A6 + G1/G2 真库待验 + 三渠道真实发送待现场）；明写「真库未验 · 待陛下现场」。
- **H 采纳**：H-1 以 `git log -1` 为准（`1a336a5`）；H-3 无真库下的默认报告/`--dump` 输出样例由 SQLite/桩驱动单测给出，SOP 里**必须标注为离线样例**，不得冒充实测；「config 缺失/连接失败」的中文脱敏路径可实测。

### 8.2 附加红线与交付口径

- 只读硬约束：audit 只 `SHOW`/`SELECT`/`DESCRIBE`（含 `information_schema`）；不写库、不建表、不加锁、不写文件；不打印密码/user/DSN/config 内容；`PHP_SAPI !== 'cli'` 404；argv 解析先于连库（`--help` 不连库 exit 0；未知/多参 exit 2）。
- diff 白名单（7 文件）：`tools/migrate_audit_lib.php`（新）、`tools/migrate_audit.php`（新）、`e2e/test-migrate.php`、`docs/MIGRATION-VERIFY.md`（新）、`docs/DEPLOY.md`、`db/migrations/README.md`、`docs/CHANGE-MAP.md`；`migrate.php` / `migrate_lib.php` / `db/schema.sql` / `db/migrations/*.sql` / `install/` / `api/` / `assets/` / `index.html` / `service-worker.js` **零改动**。
- 提交：**笔 5** = `tools/migrate_audit_lib.php` + `tools/migrate_audit.php` + `e2e/test-migrate.php`（提交后 `php e2e/test-migrate.php` 新总数全过、`--quick` 21 绿）；**笔 6** = `docs/MIGRATION-VERIFY.md` + `docs/DEPLOY.md` + `db/migrations/README.md` + `docs/CHANGE-MAP.md`（每笔后 `check-doc-anchors` 必过；笔 6 后 `--quick` 21 复跑）。`git add <具体文件>`、中文说明。
- 造错 3 组按草案执行（归一化去 `AUTO_INCREMENT` 规则 → compare 误红；`--compare` 差异仍 exit 0 → 红；audit 路径塞写语句 → 白名单红；均红→复原→绿）。
- 不跑 `--full`；不 bump、不出包、不推送、不部署；不改 `docs/LEDGER-阶段4.md`、不改 `docs/PROMPT-*`；不启动 Docker Desktop/WSL；不连线上库；不动 108 未跟踪项。

### 8.3 下一步

- 按 §8.1 落笔 5 → 笔 6 → `--quick` 21 → 静态三件 → 交 **G2 交付 3（G2 结项 + 阶段 4 收尾：13 / 13 段）**。
- 交付 3 后我核验并结项；阶段 4 即 **13 / 13 段完成**；出包 / 上线仍等陛下明确指令（上线前验收清单与真库待验项挂台账）。

---

## 9. 统筹裁定（2026-12-17 18:05 · G2 交付 3 · **G2 放行结项 / 阶段 4 = 13 / 13 段完成**）

> 独立复核（统筹）：终态 HEAD `ece5e4c`；笔 5 `325c8a5`（3 文件 +849：`tools/migrate_audit_lib.php` 367、`tools/migrate_audit.php` 106、`e2e/test-migrate.php` 975→1351 只追加 §8 +376）→ 笔 6 `ece5e4c`（4 文件 +358：`docs/MIGRATION-VERIFY.md` 352、`docs/DEPLOY.md` 767→769、`db/migrations/README.md` 116→119、`docs/CHANGE-MAP.md` 779→780）；G1 四笔 `82c5e40`/`472b515`/`f89bed2`/`84ee210` 在链上；`git diff --stat 52fa7e3..HEAD` = **7 文件 +1,207 / −0**（仅白名单 7 文件）；受保护文件（`tools/migrate.php`/`migrate_lib.php`/`db/schema.sql`/`db/migrations/*.sql`/`install/`/`api/`/`assets/`/`index.html`/`home.html`/`service-worker.js`）diff 为空；tracked 空、未跟踪折叠 108（文件级 560）。

### 9.1 验收结论

- **审计 CLI 实测（统筹实跑）**：`php tools/migrate_audit.php --help` 中文用法 exit 0（不连库）；无 MySQL 下默认报告 exit 1 `连接数据库失败（host: 127.0.0.1，数据库: lifeboard）：请检查 api/config.php 的 db 配置。`（无 user/pass/DSN）；`--compare /tmp/nope_xyz.sql` → `[错误] 无法读取比对文件：…` exit 1。源码抽查：引导 `define → PHP_SAPI 404 → bootstrap → migrate_lib → migrate_audit_lib`；argv 解析先于 config 检查/连库；`--compare` 先读文件再连库；退出码 0/1/2；`audit_lib`/`audit.php` 无 `->exec(`/`->prepare(`；只读守卫 `lb_migrate_audit_sql_guard`/`readonly_query`（:29/:41）只放行 SHOW/SELECT/DESCRIBE；归一化 `lb_migrate_audit_normalize_ddl`（:59）、dump（:114/:127/:138）、compare（:192）、report（:301）、extras（:270）齐备。
- **单测（统筹实跑）**：`php e2e/test-migrate.php` → **通过 165 / 失败 0**（原 111 + §8 共 54 条，`section('8. …')` 在 :970）；`--quick` **独立复跑 21 绿 / 0 黄 / 0 红 / 0 已知腐化**，105.4s（解释器 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，日志 `e2e-logs/20261217-180503/`，21 份）。
- **静态三件（统筹实跑）**：`check-doc-anchors.py` 通过；`check_shell.py` 通过（SW ASSETS 31 / FIXED 35）；`node _check_script.mjs` exit 0（`PHP BOM: none`）。
- **SOP 抽查**：`docs/MIGRATION-VERIFY.md` 352 行，章节 0 / 1（含 1.1 归一化）/ A1–A6 / B1–B9 / C1–C5 / D / E / F 齐全；`:5` 明写「本机无 MySQL、离线样例由 SQLite 桩驱动单测取得」；离线样例（`--dump`、多出表列等）已标「离线样例」；含现场记录模板与未验边界。`DEPLOY.md:575`（§10 末 1 行）、`db/migrations/README.md:27` 与 `:119`、`CHANGE-MAP.md:780`（5 列，`2026-12-17 | 待发布（本地 v332 之上，**未 bump**） | 12 / 14 | … | 会话：阶段 4 批 G2`）经 Read/diff 核对无乱码；`git grep migrate_audit` 命中仅 `tools/` 两文件、`e2e/test-migrate.php`、`db/migrations/README.md`、`docs/`（含本提示词），产品/e2e 其它零引用。
- **造错 3 组**：①去 `AUTO_INCREMENT` 归一规则 → 162/3 → 复原 165/0；②`--compare` 差异 exit 0 → 161/4 → 165/0；③audit 路径注入 `CREATE TABLE` → 161/4 → 165/0。齐全。
- **豁免 `--full` 成立**：零产品代码改动；142 基线沿用 `e2e-logs/20261217-154102`（G1b 终态全绿 exit 0）；git diff 白名单 + `git grep` 自证如上。
- **G2-1..G2-7 全过**；未改 `docs/LEDGER-阶段4.md`、未改 `docs/PROMPT-*`、未 bump/未出包/未推送/未部署；凭证零入文档。

### 9.2 备注与遗留（不阻塞）

- 交付 3 不符处照记：SOP 352 行（预估 120–180，内容未删项，接受）；DEPLOY/README 因空行净增 2/3 行；断言 54 条在区间内；config 缺失分支用既有单测 + 静态断言覆盖（本机 config 存在，真机缺失路径未触发）——接受。
- **真实 MySQL 四场景未验**（本机无 MySQL / `docker info` exit 1 / WSL 被拦）：SOP `docs/MIGRATION-VERIFY.md` + G2 交付 3 §6「现场执行 6 步」交陛下现场；已入台账「上线前验收清单」。
- 5.7↔8.0 真机若出现超出归一化规则的显示差异 → 按 SOP §C3 逐行判定并回报（G2 不改 G1 代码，需扩规则另开批）。
- 既有遗留照记（三渠道真实发送待现场、`push_diag.php` 未适配、E3 跳过三项、`test-email-code.php` 跨日假红、通知中心 701–1100px 无入口、39 条 CSS 阻塞、`verify-notify-center.py` 偶发、`verify-task-drawer` 时段假红等）。

### 9.3 状态与下一步

- **G2 放行结项**（笔 5 `325c8a5` / 笔 6 `ece5e4c`）；**阶段 4 = 13 / 13 段全部完成**（A0 · C · S · D-a · D-b · H1 · H2 · E1 · E2 · E3 · F1 · F2 · G=G1+G2）。
- G 提交链：`82c5e40 → 472b515 → 5896e96 → e1f16f3 → 70702b0 → 2990781 → f89bed2 → 84ee210 → 836f8a0 → 1a336a5 → 52fa7e3 → 325c8a5 → ece5e4c`（+ 统筹本验收提交）。
- **出包 / 上线仍等陛下明确指令**；上线前验收清单（台账）已补 G1/G2 现场 6 步与三渠道真实发送。阶段 4 之后的可选候选（L 社会化登录 / U 图片方案 / I AI 写入接口）仍未排期，点名才启动。
