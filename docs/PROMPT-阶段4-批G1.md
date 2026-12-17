# 阶段 4 批 G1 · 迁移机制（第 1 段）：`schema_migrations` + `tools/migrate.php` + 基线打标 + 增量执行

> 2026-12-17 12:50 · 统筹出稿。**F2 已放行结项（12-17 00:50，12 / 13）**：裁定见 `docs/PROMPT-阶段4-批F2.md` §8/§9；**G 拟拆两段**（G1 机制+基线+增量 / G2 空库回放+线上等价核对+演练，见 `docs/PROMPT-阶段4-统筹接手-5.md` §7）。本批是阶段 4 第 13 段（最后一段）的**第 1 小段 G1**。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → E1 → E2 → E3 → F1 → F2 → **G**`。G1 等 F2 已满足（三渠道/凭证/矩阵/G 边界全部落定，G 不再有前置未决）。
> **本文件行号与数字是统筹 2026-12-17 12:47 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。
> **体量闸门（新规）**：单批目标 ≤2 小时、≤5 笔提交。交付 1 必须给拆笔计划与预估行数/笔数；若交付 1 探明会超预算，当场把剩余拆段（如把安装器衔接或文档拆给 G1b / G2），先放行第一段。

---

## 0. 你是谁 / 本批做什么

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）、**不写 `docs/LEDGER-阶段4.md`**、不预先决定 G2 的口径。
**先交付 1 停批，等我批完再动代码。**

### 0.1 本批做什么

1. **数据层：`schema_migrations` 表进 `db/schema.sql`**
   - 在 `db/schema.sql` 末尾**追加** `schema_migrations` 建表语句（表结构见交付 1 裁定 A；`IF NOT EXISTS`），**12 张既有表定义与顺序一字不动**，只允许在文件头注释补一句表数说明。
   - **硬约束：安装器切分兼容**——`install/index.php:103–117 create_tables()` 的算法是「去 `--` 行注释 → 去 `/* */` 块注释 → `explode(';')` → 逐条 `exec`」。新 DDL 内**不得出现**：字符串字面量里的分号、存储过程/函数/触发器、`DELIMITER`、`;` 之外的语句分隔符。
   - `docs/DEPLOY.md:150` 的「12 张表」清单同步为 13 张（见 §0.1-6）。
2. **`tools/migrate.php`（新建 CLI，唯一迁移入口）**
   - 引导仿 `tools/push_tick.php:17–24`（`:17` define / `:19–22` CLI 404 / `:24` require bootstrap；`:13–15` 为 docblock 注释）：先 `define('LIFEBOARD_API', 1);`，`if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }`，再 `require __DIR__ . '/../api/bootstrap.php'`（`api/bootstrap.php:13 lb_config()` / `:59 lb_db()`；**只读 `db` 段配置，绝不打印/回显数据库密码、完整 DSN、config 文件内容**）。
   - 功能（细节按交付 1 裁定 A–G 落地）：
     - `schema_migrations` 自动 `CREATE TABLE IF NOT EXISTS`；
     - **库状态判定**：空库（0 表）/ 基线库（既有 12 表齐 = 基线签名）/ 残缺库（介于两者之间）→ 按裁定 C 分别走「从 `db/schema.sql` 建基线再跑增量」「只打基线标记、不重放历史」「拒绝并列出缺项/差异」；
     - **基线签名**（表集合 + 关键列集合，清单由交付 1 给）不齐时**禁止打基线标记**，中文列出缺的表/列，退出码非 0；
     - **增量执行**：扫描 `db/migrations/`（历史 10 个文件按裁定 B 处置），按文件名确定性排序，跳过已在 `schema_migrations` 记过的；逐个文件执行、成功后写 `applied` 行（含 `checksum`）；**失败即停**，中文错误（含文件名 + 语句序号 + 脱敏后的原因），非 0 退出；重复执行零动作、零写入；
     - **只动 `schema_migrations` 与增量文件自己的语句**：不 `UPDATE`/`DELETE` 任何既有表，不碰 `app_settings` 既有键（`notify_secret_*` / `notify_rate_*` / `notify_prefs_*` 等）、不碰 `boards.data` 里的 `repeatGenAt` 等任何内容；
     - 命令面（`--status` / `--dry-run` / `--baseline`（若裁定需要）等）与退出码按裁定 E；任何模式都不得把密码打进 stdout/stderr。
   - **不新增任何 `api.php` action、不新增 web 可达入口**；`tools/` 在 nginx 层是 `deny all`（`docs/DEPLOY.md:263`），不用改 nginx 配置。
3. **增量迁移文件规范（落文档）**
   - 命名 `YYYY-MM-DD_<slug>.sql`（正则 + 唯一性校验，由交付 1 给严格规则）；UTF-8；单文件单主题。
   - 只增不删：必需/禁止语句清单（`CREATE TABLE IF NOT EXISTS` / 条件性 `ALTER` 写法；禁止 `DELIMITER`、存储过程/函数/触发器、`USE`、`DROP DATABASE`、`DROP TABLE`、`TRUNCATE`、无 `WHERE` 的 `UPDATE`/`DELETE`；`DROP COLUMN` 须说明理由并经裁定批准）。
   - `migrate.php` 对禁止语句/不合法文件名/已应用文件 checksum 变化（按裁定 D）的行为必须由测试锁死。
   - 历史 10 个文件（`db/migrations/2026-10-23…2026-12-02`）**内容一字不改**；是移入 `db/migrations/legacy/` 还是原位保留 + 忽略清单，由裁定 B 定。
4. **安装器衔接（按裁定 C 二选一，改动最小）**
   - 要么改 `install/index.php`（建表后写基线行 / 复用同一套判定），要么安装器不动、由 `migrate.php` 首次运行识别基线库自动打标。**不得两套互斥的基线定义**。若动 `install/index.php`：安装相关既有测试必须跑，说明覆盖缺口（本机无 MySQL 时安装器无法端到端）。
5. **测试：新增 `e2e/test-migrate.php`（单一新 PHP 单测；是否进 `--quick` 由裁定 H 定，默认进 → `--quick` 20 → 21、`--full` 141 → 142 脚本）**
   - 必测：SQL 切分器（行注释/块注释/单双引号字符串/字符串内分号/多语句）；文件名规范与排序；状态机（空库 / 基线库 / 残缺库 / 有待应用 / 全部已应用）；基线签名（12 表齐通过；缺 1 表或 `users` 缺关键列 → 拒绝且不写任何行）；幂等（重跑 0 动作 0 写入）；失败即停（第 2 个文件坏 SQL → 第 1 个已记、第 2 个不记、退出码非 0、中文错误含文件名）；禁止语句拒跑；checksum 变化拒跑；`--dry-run` 不写库；输出不含密码；`PHP_SAPI` 非 CLI 分支的静态断言（可用 `grep`/源码断言）。
   - **不连真实 MySQL**：用可注入的 PDO/假连接或 sqlite 内存桩（`php -m` 实测有 `pdo_sqlite`/`sqlite3`/`pdo_mysql`/`mysqlnd`）；被测函数必须可被单测包含（结构由裁定 E 定，例如 `LB_MIGRATE_LIB_ONLY` 守护或把纯函数放独立文件）。
   - 新 PHP 单测进 `--quick` 需在 `tools/run_e2e.py:76` `('后端单测', …)` 注册（`--full` 自动收集 `test-` 前缀，无需另行登记）。
   - 既有脚本不改断言（本批预期不动既有业务逻辑；如确需改，逐条说明 + 同步新增断言、不删原用例）。
6. **文档**
   - `docs/DEPLOY.md`：`:26–28` 目录说明（`migrations/` 语义改「按序增量，由 tools/migrate.php 执行」）、`:150` 表清单 12 → 13、`:527` 「更新代码」节（正文至 `:555`）改写为「上传代码 → `php tools/migrate.php --status` → `php tools/migrate.php`」新流程（旧的手工粘贴说明压成历史/回退段，不删用户还需要的历史信息）、`:656` 回滚表「改了表结构」那一行同步；安装令牌/手动执行相关文字不得与新流程矛盾。
   - `db/migrations/README.md`（新建，若裁定 B 不建则并入 DEPLOY）：增量文件写法规范 + 历史 10 个文件的身份说明（已包含于 baseline，不重放）。
   - `docs/CHANGE-MAP.md`：改动条目 + 日志加一行 + 测试清单（按既有格式）。
   - `docs/DATA-MODEL.md` 只在必要时补一句「§9 是前端 state 迁移链，与数据库迁移无关」——**不要动 §9 内容**（`migrateState` 是另一回事）。
   - `gen_ai_context.py`：本批不改 `index.html`，不触发；`check-doc-anchors.py` 必跑。
7. **真实 MySQL 端到端：本批不要求通过，但必须给「待验清单」**
   - 实测本机无 MySQL（见 §4）：`tools/migrate.php` 的真实库验证（基线打标不改数据 / 幂等重跑 / 增量执行 / 失败即停 / 空库建表 / `--status` / `--dry-run`）**交给 G2 与陛下现场**；G1 交付 3 必须如实标「真实 MySQL 未验 · 待 G2/现场」，**不得写已验**；并给出可直接执行的 6 条命令 + 每条期望输出（供 G2 与陛下用）。

### 0.2 本批不做（越界即打回）

- **不做 G2**：不跑空库全量回放验收、不做线上逐表 `SHOW CREATE TABLE` 等价核对、不做线上只打标演练、不出演练报告；`docs/LEDGER-阶段4.md` 不写。
- **不改任何业务代码**：`api.php`、`api/*.php`（含 `api/bootstrap.php`、`api/push.php`、`api/secret_box.php`、`api/schedule.php`、`api/ics.php`）、`assets/`、`index.html`、`home.html`、`service-worker.js` 零改动；不新增 API action。
- **不改业务表结构与数据**：`db/schema.sql` 既有 12 张表的定义/字段/索引/约束不动；不新增 12 张表之外的业务表；`db/migrations/` 历史 10 个文件内容不动、不删。
- **不做前端 state 迁移**：`docs/DATA-MODEL.md` §9 `migrateState` / `normalizeState` 等不碰。
- **不改测试去消红**：既有 e2e 脚本（`e2e/*.py`、`e2e/*.php`）除 `tools/run_e2e.py` 注册新单测外不改；不删旧用例。
- 不 bump（`?v=332`）、不出包、不推送、不部署、不引入 composer/外部库、不动 108 个未跟踪项（`git status --porcelain` 折叠口径；文件级 560 项，不要清理）。
- 不打印/记录/提交 `api/config.php` 或任何真实口令、`mail_secret`、凭证（`app_settings` 里的 `notify_secret_*` 只是被断言「未变」，测试用占位符）。

### 0.3 风险与收益

- **收益**：全新安装从手工建 12 张表变一条命令；今后加表改列不靠人记；线上「已存在只打标不重复执行」；空库与线上结构等价在 G2 收口。
- **风险一：基线误判**（残缺老库被当成基线打标，隐患最大）→ 用「表集合 + 关键列」签名，缺一项即拒并列出缺项；单测锁死。
- **风险二：SQL 切分器切错**（注释/字符串里的分号、`ALTER` 多子句）→ 独立切分器 + 边界单测；安装器现有切分口径要实测确认，改则同步。
- **风险三：失败半执行**（MySQL DDL 隐式提交，事务救不了 DDL）→ 逐文件逐条执行、失败即停、未记 `applied`；增量必须幂等写法；重跑语义写清；真实库演练留给 G2/现场。
- **风险四：打标动作意外改数据** → 打标只写 `schema_migrations`；断言既有表/`app_settings`/`boards.data` 字节不变（可在桩层断言 SQL 白名单：只允许 `CREATE TABLE IF NOT EXISTS schema_migrations` + `INSERT INTO schema_migrations`）。
- **风险五：「本机无 MySQL」下的假绿** → 单测只证明逻辑与切分，真实 MySQL 端到端单列待验，交付 3 明确写「未验」，不许用桩通过冒充真库通过。
- **风险六：越界**（有人想顺手改 `install/` 太多或加 `api/` 接口）→ 红线；`install/index.php` 仅在裁定 C 要求时动、最小 diff。
- **风险七：文档与新流程矛盾**（DEPLOY 多处写着旧手工步骤）→ 交付 3 给修改前后行号对照，`check-doc-anchors.py` 必过。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 交付 1 只交下面四块，然后**停下等批**：

### 1.1 范围与风险表

逐块列：文件 / 函数或锚点（实测行）/ 预计改动量（行）/ 风险等级 / 回退方式 / 归属笔号。至少覆盖：`db/schema.sql`、`db/migrations/`（历史处置 + 新 README）、`tools/migrate.php`（新建）、`tools/run_e2e.py`、`install/index.php`（仅裁定 C 需要时）、`e2e/test-migrate.php`（新建）、`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`、`docs/DATA-MODEL.md`（如只加一句）、`db/migrations/README.md`（如建）。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **现状重核**：`git log -1` 记开工 HEAD 与工作区状态；`git status --porcelain --untracked-files=no` 应为空；`--quick` 基线（**20 绿**，日志目录；约 70s，可跑）——贴汇总行并附解释器完整路径；`git log --oneline -5 -- db/`。
2. **schema 现状**：逐条 `grep -n "CREATE TABLE" db/schema.sql` 给 12 表名 + 行号；`app_settings` 结构（`db/schema.sql:96–100`：`k VARCHAR(64)` / `v TEXT` / PK `k`）；文件尾部（`:154–166` `task_logs`）实际最后行号；表定义里是否含分号字符串（应为 0）。
3. **历史 10 个迁移文件**：逐个列文件名/行数/**SQL 语句类型**（`ALTER TABLE … ADD COLUMN` / `ADD UNIQUE KEY` / `CREATE TABLE` / 其它）；标出哪些语句**不幂等**（如 `2026-10-29_ics_token.sql` 重复执行报「字段已存在」）；列出哪些表/列只出现在 `db/migrations/` 而 `db/schema.sql` 里也有（核对「schema.sql 已包含全部历史迁移的最终结构」——逐文件给对照表；**若有历史迁移的产物不在 schema.sql 里，立刻写出来**，这是基线签名与空库回放的关键坑）。
4. **安装器切分行为实测**：`install/index.php:103–117 create_tables()` 对「行注释含分号」「块注释」「字符串内分号」三类样本的实际输出（给 PHP 小脚本/或纯文本推演 + 实际运行输出，用临时目录，不写库）；确认 `db_is_empty(PDO $pdo): bool`（`:97–101`，`SHOW TABLES` + `count($tables) === 0`）与 `create_tables` 调用点（`:313`）。确认安装器**不**执行 `db/migrations/`。
5. **CLI 引导样板**：`tools/push_tick.php:17–24` 逐行（`:17` define、`:19–22` CLI 404、`:24` require bootstrap；`:13–15` 为 docblock 注释）；`api/bootstrap.php:13–20 lb_config()`（static 缓存、require `api/config.php`）、`:59–74 lb_db()`（DSN `:66–67`、`ERRMODE_EXCEPTION` 等选项 `:68–72`、`EMULATE_PREPARES=false`）、`:84–86 header()` 是否只用于 JSON 响应函数（CLI 下 require bootstrap 是否有输出/副作用——实测 `php -r` 或写 `php tools/xxx.php --help` 的空跑，**不得打印 config 内容**）。给推荐：`migrate.php` 用 `lb_db()` 还是自建 PDO（若自建，如何保证与 `lb_db()` 同参数/同错误模式）。
6. **MySQL 可用性实测**（写进交付 1 定格）：`which mysql mysqld mariadb docker` 结果、`docker info` 结果（预期 daemon 未起）、`php.exe -m | grep -iE "pdo|sqlite|mysql"`（预期 `pdo_mysql mysqlnd pdo_sqlite sqlite3`）。给结论：本机**无** MySQL 服务；测试用 sqlite 内存/桩是否可行（实测一条 `new PDO('sqlite::memory:')` 能否建一个与 `schema_migrations` 同形的表并读写）。
7. **测试面**：`tools/run_e2e.py` `GROUPS`（`:73`）/`QUICK_GROUPS`（`:134`）现状行号；`('后端单测', …)` 现 16 个 php；目录现有 `e2e/*.py` 196 个、`e2e/test-*.php` 17 个，但 `--full` 只收 `test-`/`verify-`/`regression-` 前缀，**实收 141 个脚本**（不是 196+17）；`--quick` = 20（16 PHP 单测 + `verify-api-http` + `verify-ics-subscribe` + 语法 + 文档）；`--full` 141 脚本。确认新增 1 个 PHP 单测后：`--quick` 21 / `--full` 142（其他既有脚本是否受影响：本批不动业务代码，预期 0 影响；`verify-api-http.py` 是否探测 `db/`→403 之类的断言需确认不冲突）。
8. **文档锚点**：`docs/DEPLOY.md` 相关行（`:26–28`、`:107`、`:150`、`:256–265`、`:423`、`:436`、`:527–555`、`:644–656`）；`docs/CHANGE-MAP.md` 末尾日志最后 3 条（看格式与当前末尾行号）；`docs/DATA-MODEL.md` §9 行号范围（只读不改）；`docs/AI-CONTEXT.md` 是否提到 `db/schema.sql`/`tools/`（如提，列出行号与需要的改动——注意 `gen_ai_context` 只扫 `index.html` 模块，`db/`/`tools/` 不归它管）。
9. **既有校验**：`check_shell.py` 结论（当前 SW ASSETS 31 / FIXED 35，本批预期不改 `service-worker.js`/`make_release.py` → 数字不变，确认即可）；`node _check_script.mjs`；`check-doc-anchors.py`。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

每条给「选项 + 你的建议 + 理由 + 代价 + 对测试的影响」：

- **A `schema_migrations` 表结构**：字段集建议 `version VARCHAR(64)`（或 `id INT`）/ `filename VARCHAR(190)` / `checksum CHAR(64)`（sha256）/ `applied_at DATETIME`（或 UNIX 时间戳，与全库 `BIGINT UNSIGNED` 风格待定）/ `exec_ms INT`（可选）/ 主键选谁（`filename` 唯一 vs 代理主键 + `UNIQUE(filename)`）；字符集/引擎与全库一致（`InnoDB utf8mb4 utf8mb4_unicode_ci`）；**baseline 行怎么表示**（选项：①单条 `version='0000_baseline'`、`filename=''`，历史 10 个文件只靠「日期 ≤ baseline 日期 / 在 LEGACY 清单」忽略；②历史 10 个文件名逐条写 `applied`（`checksum` 为文件 sha256，来源标 `legacy`）；③baseline 行 + 历史文件名不写、migrate 规则「只跑晚于 baseline 文件名的」）。给推荐并说明「重复执行/升级后新增文件」的幂等怎么成立。
- **B 历史 10 个文件的处置与基线签名**：
  - 处置选项：①原位保留（不动文件、不进 `legacy/`），`migrate.php` 内置 `LEGACY_FILES` 清单或规则（只执行不在清单内且未 applied 的）——你建议哪种？②移入 `db/migrations/legacy/`（git mv，`migrate.php` 只扫 `db/migrations/*.sql` 非递归）；③其它。注意 DEPLOY 历史文档/脚本引用它们路径（`:423`、`:436`、`:546` 等）——若移动需同步文档。
  - **基线签名**具体清单：12 张表名（全列）+ 每表关键列/约束（重点：`users.session_epoch`、`users.ics_token`、`users.push_webhook`、`users.push_enabled`、`app_settings.k/v`、`push_sent.content`、`task_logs` 存在、`email_codes`/`password_resets` 存在、`boards.rev` 等——以 `db/schema.sql` 与 §1.2-3 对照表为准）。缺任一项时行为：拒打标 + 列出缺项 + 退出码。
  - 判断库「是否含表」的查询（`SHOW TABLES` vs `information_schema`）：MySQL 5.7/8.0 兼容；**无真实 MySQL 时**单测如何验这个查询分支（桩）。
- **C 空库路径与安装器关系**：选项：①`migrate.php` 支持空库：0 表 → 执行 `db/schema.sql`（同一套切分器）→ 记 baseline 行 → 再跑增量（G2 的「空库跑完迁移」直接可验；安装器保持现状不改）；②安装器建库时写 baseline 行（`install/index.php` 改动 + 安装器测试）→ `migrate.php` 只处理已有库；③两者都做（安装器写行 + migrate 能空库初始化）。注意重复执行幂等：安装器写完行后 migrate 再跑不重建。给推荐（倾向①或③：少改 `install/` 风险低；但若「全新安装必须一步到位」要②/③的口径请说明）。
- **D 增量执行语义**：逐文件事务还是逐条（MySQL DDL 隐式提交，事务里跑 DDL 无意义）→ 逐条执行、文件级成功才写 applied；失败后同文件已执行的语句怎么办（依赖幂等写法 vs 失败标记 vs 提供 `--repair`）——态度要明确；是否强制每个文件在「执行前」写占位行？（不建议，占位残留会被误判已应用）；**checksum 检测**：已应用文件内容被改 → 拒跑并中文报「已应用迁移文件被修改：<文件名>」（是否提供 `--force-checksum`？不建议默认）；**并发锁**：`GET_LOCK('lifeboard_migrate', 10)`（MySQL 专用；测试桩如何验）要不要做（建议做，代价小）；**时间来源**：`applied_at` 用 `date('Y-m-d H:i:s')` 还是 DB `NOW()`（时区注意）。
- **E 命令面 / 退出码 / 库函数组织**：
  - 用法面：默认无参 = `up`（空库初始化或打标 + 执行待应用）；`--status`（只读：库状态 / 已应用列表 / 待应用列表 / baseline 状态）；`--dry-run`（打印将执行的语句摘要，不写库不建表）；`--baseline`（显式打标 / 或自动不需要）；`--help`；是否要 `--to <文件名>`（建议不做，除非有理由）。退出码约定（0 成功/无待办；1 执行失败/校验失败；2 用法错误；`--status` 一律 0 除连接失败？）给表。
  - 函数组织：单文件 `tools/migrate.php`（含 CLI 判断 + 全部函数，测试用 `LB_MIGRATE_LIB_ONLY` 守护 / `PHP_SAPI` 分支）还是拆 `tools/migrate_lib.php`（纯函数 + 可注入 PDO/连接）/ 其它；**可测注入点**签名（如 `lb_migrate_run(PDO $pdo, string $dir, array $opts)` / `lb_migrate_status(...)` / 切分器 `lb_migrate_split_sql(string $sql): array`）；错误如何返回（异常 vs 结果数组）；是否复用 `lb_db()` 的 PDO 连接（连接失败的中文消息如何不含密码——注意 `PDOException` 消息可能含 DSN，给脱敏方案）。
  - 输出：UTF-8 中文；`--status` 格式样例（列对齐）；是否加 `--json`（建议不做）。
- **F SQL 切分器与文件校验**：新写切分器还是升级 `install/index.php:103–117`（若升级，安装器行为要同步测；若不动安装器，两套切分会漂移但风险最小）——给推荐与取舍；切分器要处理的边界（`--` 注释只到行尾、`--` 在字符串里不算、`/* */`、`'`/`"` 转义、反斜杠、CRLF、空语句、文件尾无分号）；文件名正则（如 `^(\d{4}-\d{2}-\d{2})_([a-z0-9][a-z0-9_]{0,60})\.sql$`）与**已存在重复日期**怎么办（现 10 个里有 `2026-10-29` ×2、`2026-11-19` ×2、`2026-11-20` ×2 —— 同日多文件按文件名字典序即可，是否允许？给规则）；非法文件名（非日期前缀的 `.sql`）在 `db/migrations/` 里 → 报错拒跑还是忽略（建议报错）；`legacy/` 子目录存在时的扫描行为。
- **G CLI 引导与安全**：`migrate.php` 首行 `LIFEBOARD_API` + `PHP_SAPI` 检查位置（在 require bootstrap 之前）；`api/bootstrap.php` 在 CLI 下 require 是否有副作用（`:84–86 header()` 只在调用响应函数时执行——核实并写清）；错误时是否打印 `PDOException->getMessage()`（含 host/db 名但不含密码？`mysql:host=…;dbname=…` DSN 无密码在 DSN 里，但 `$user` 在 message？实测给样例）；本批不动 `api/` 的确认。
- **H 测试、验收数字与拆笔**：
  - `e2e/test-migrate.php` 检查风格（参照 `e2e/test-push-tick.php` / `test-backup.php`：`assert` 输出格式、计数、退出码）；**进不进 `--quick`**（建议进 `('后端单测', …)`，`--quick` 20 → 21、`--full` 141 → 142；若拆分让 test-migrate 只进 `--full` 需说明）。
  - 造错组（交付 1 给草案）：至少 4 组「造错 → 对应判据红 → 复原 → 绿」，建议：①基线签名缺一表仍被打标；②已应用文件被改仍重跑/不拒；③坏 SQL 文件失败后仍写 applied / 继续跑下一个；④切分器把 `--` 注释里的分号切成语句（或 `--dry-run` 仍写库）。
  - **拆笔计划**：建议 4–5 笔（示例：① `schema_migrations` + `tools/migrate.php` 核心 + 切分/校验/状态机；② CLI 子命令面 + 错误/退出码/脱敏 + 安装器衔接（若裁定 C 要）；③ `e2e/test-migrate.php` + `run_e2e.py` 注册 + 实测；④ 文档（DEPLOY / README / CHANGE-MAP）+ 收口自查）。每笔可独立回退、每笔后 `--quick` 绿；给预估总行数与总耗时（≤2h / ≤5 笔；超了当场拆，如把文档拆给 G1b）。
  - **与提示词不符处**：逐条列（含本文件行号若已漂移、`docs/DEPLOY.md` 现存文字与新流程矛盾处、旧版/任务说明旧口径）。

### 1.4 交付 1 附：判据与造错草案

把 §2.1 判据与 §2.2 造错细化成可执行脚本清单（脚本名 / 断言点 / 是否进 `--quick` / 预计耗时），供我批。

---

## 2. 交付 2（批完才动）

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| G1-1 | **表与 `schema.sql`** | `db/schema.sql` 含 13 个 `CREATE TABLE`（12 既有 + `schema_migrations`），既有 12 表定义逐字节未变（`git diff db/schema.sql` 只有追加；可用「旧文 sha256/行内容对照」证明）；新 DDL 能被 `install/index.php` 的切分算法正确切出并执行（桩/切分实测）；`docs/DEPLOY.md:150` 表清单 13 张一致 |
| G1-2 | **CLI 与安全** | `php tools/migrate.php --help` 中文可用、退出码 0；无参/`up` 在无 MySQL 环境的错误消息为中文、**不含密码/`api/config.php` 内容**（给实际输出）；`PHP_SAPI !== 'cli'` 时 404 分支静态断言；`api/` 零改动（`git diff --stat` 列明）；不新增 `api.php` action |
| G1-3 | **状态判定与基线** | 单测：空库（0 表）/基线库（签名齐）/残缺库（缺表或缺列）三种输入 → 对应行为（建基线 / 只打标 / 拒绝并列缺项+非 0）；打标只执行 `CREATE TABLE IF NOT EXISTS schema_migrations` + `INSERT`（桩层 SQL 白名单断言：无 UPDATE/DELETE/ALTER 既有表）；基线库 `app_settings` 既有键、`boards.data`、`repeatGenAt` 等不被任何语句触及（桩层断言） |
| G1-4 | **增量执行与幂等** | 单测：目录内多个增量按文件名序执行；已 applied 跳过；**重复执行 = 0 动作 0 写入**（桩统计 `exec` 次数/INSERT 次数）；成功后才写 applied 行且含 checksum；`--dry-run` 不建表不写库不执行（桩断言）；`--status` 只读（零 INSERT/UPDATE） |
| G1-5 | **失败即停 / 拒跑** | 单测：坏 SQL 文件（第 2 个文件）→ 第 1 个已记、第 2 个不记、后续不执行、退出码非 0、中文错误含文件名；已应用文件 checksum 变化 → 拒跑+中文提示+非 0；非法文件名 → 拒跑；禁止语句（`DROP DATABASE`/`TRUNCATE`/`DELIMITER`/无 WHERE 的 DELETE）→ 拒跑；每条都有红→复原先证 |
| G1-6 | **切分器与规范** | 单测覆盖 §1.3-F 全部边界（行注释分号不切、块注释、单双引号内分号、转义、CRLF、尾无分号、空语句）；同日多文件按字典序；文件名为历史 10 个 + 新命名规则全部通过校验；实测切分 `db/schema.sql` 得到 13 条语句、无残留注释定义错误（给输出） |
| G1-7 | **安装器衔接（按裁定 C）** | 若动 `install/index.php`：最小 diff + 安装相关测试结果 + 说明无 MySQL 下的验证边界；若不动：给出 `migrate.php` 对「安装器刚建好的库」的识别实测（桩/静态）；`docs/DEPLOY.md` 新旧流程无矛盾（逐处列出修改前后行号） |
| G1-8 | **既有回归与闸门** | `--quick` **21 绿**（若裁定进 quick；含新 `test-migrate.php` + 原 20：`test-notify-gates` 等 16 PHP + `verify-api-http` + `verify-ics-subscribe` + `check_shell` + `check-doc-anchors`），日志目录与解锁器完整路径；`--full --jobs 1` 终态 **142 脚本**（141 + 新 `test-migrate.php`）= 142 绿 / 0 红 / 0 已知腐化（避开 `verify-task-drawer` 假红窗 **每日 23:45–次日 00:29**；若落窗如实写窗外复跑 59/0）退出码 0；`node _check_script.mjs` 过；`check_shell.py` 通过数字不变；`check-doc-anchors.py` 通过 |
| G1-9 | **文档 + 待验清单 + 自查** | `docs/CHANGE-MAP.md` 改动条目 + 日志一行；`db/migrations/README.md`（如建）；`docs/DEPLOY.md` 更新处逐条列；`docs/DATA-MODEL.md` 未动 §9（`git diff` 证明或只有 1 句）；交付 3 附 **真实 MySQL 待验清单**（6 条命令 + 期望输出，明写「本机未验 · 待 G2/现场」）；`git status --porcelain --untracked-files=no` 空；未跟踪 108（折叠口径） |

### 2.2 造错必报（只跑绿不算验过）

至少 4 组。**造错 → 确认对应判据变红（给输出）→ 复原 → 复跑绿**；造错样本先自证「能红」；不许改产品去消测试红：
- 建议：①基线签名去掉一张表/一列仍放行打标 → 判据 G1-3 红；②改掉已应用的增量文件内容后仍正常重跑 → G1-5 红；③坏 SQL 文件失败后仍记 applied 或继续执行下一文件 → G1-5 红；④`--dry-run` 仍然写库/执行（或切分器把注释里的分号切出来）→ G1-4 / G1-6 红。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors`；日志目录名。
2. **规模**：`git diff --stat <开工前 HEAD>..HEAD`（**基线 SHA 不要从本文件抄**；开工 `git log -1` 记下并写进交付）；逐文件行数变化（`db/schema.sql`、`tools/migrate.php`、`e2e/test-migrate.php`、`tools/run_e2e.py`、`install/index.php` 若动、`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`）。
3. **判据实测**：§2.1 九条逐条数字与命令。
4. **造错**：≥4 组「造错 → 红 → 复原 → 绿」证据。
5. **机制落地清单**：`schema_migrations` 最终 DDL（字段/键/字符集）；`tools/migrate.php` 命令表 + 退出码表 + 状态机（空库/基线/残缺/待应用/已应用）文字流程；基线签名清单（表 + 列）；历史 10 文件处置；切分器规则；禁止语句清单与检测方法；checksum/并发锁/错误脱敏实现说明。
6. **真实 MySQL 状态**：如实写「未验 · 本机无 MySQL」，给 6 条待验命令 + 期望输出（给 G2 与陛下现场用）；**不得写已验**。
7. **文档改动**：`docs/CHANGE-MAP.md` 改动条目与行号 + 日志行；其它文档（DEPLOY 修改前后行号对照）；`gen_ai_context` 是否跑（本批预期不跑）。
8. **未解决项 / 遗留**：新增遗留单列；既有遗留照记（不要在本批顺手修）。
9. **与提示词不符处**（含交付 1 之后新发现的）。
10. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` 空输出 + 未跟踪 108（折叠口径）+ 给 **G2** 的建议（空库回放怎么做、线上等价核对给什么脚本/SOP、「线上只打标」步骤、G1 已留接口/函数名）。

---

## 4. 事实核对（统筹 2026-12-17 12:47 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | **以 `git log -1` 为准**（快照 `3157bf9`，12-17 12:41；本提示词随后提交） |
| 进度 | **12 / 13**（F2 结项）；剩 G（拟拆 G1/G2）；本批 G1 |
| 版本 | 本地/线上 **v332**；阶段 4 全程不 bump（`?v=332`） |
| 关键行数 | `db/schema.sql` **166**（12 表）· `install/index.php`（`$SCHEMA` :35；`db_is_empty` :97–101；`create_tables` :103–117；调用 :313）· `api/bootstrap.php`（`lb_config` :13–20；`lb_db` :59–74；`header()` :84–86）· `tools/push_tick.php`（引导 :17–24）· `tools/run_e2e.py`（`GROUPS` :73；`后端单测` :76–93；`QUICK_GROUPS` :134）· `tools/check_shell.py` 通过（SW ASSETS 31 / FIXED 35）· `docs/DEPLOY.md` 748 行（db 目录 :26–28；表清单 :150；nginx deny :256–265；更新代码 :527（正文至 :555）；回滚表 :652–656，`改了表结构` 在 :656）· `docs/CHANGE-MAP.md` 778 行 |
| `db/migrations/` | **10 个历史文件**：`2026-10-23_board_revisions.sql` · `2026-10-29_ics_token.sql` · `2026-10-29_push.sql` · `2026-10-30_push_content.sql` · `2026-11-19_notify_channel.sql` · `2026-11-19_smtp.sql` · `2026-11-20_email_codes.sql` · `2026-11-20_password_reset.sql` · `2026-11-28_push_log.sql` · `2026-12-02_task_logs.sql`（同日多文件共 3 组） |
| 环境 | 本机**无 MySQL**：`which mysql/mysqld/mariadb` 无；`docker` CLI 在但 daemon 未起（`docker info` 实测失败）；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe` 模块有 `pdo_mysql mysqlnd pdo_sqlite sqlite3`；Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`（**禁裸 `python`**） |
| 测试基线 | `--quick` **20 绿**（16 PHP 单测 + `verify-api-http` + `verify-ics-subscribe` + 语法 + 文档）；`--full --jobs 1` **141 脚本**（目录现有 `e2e/*.py` 196 个、`e2e/test-*.php` 17 个；`--full` 只收 `test-`/`verify-`/`regression-` 前缀，实收 141 个）：等价 141 绿 / 0 红 / 0 已知腐化（`verify-task-drawer` 时段假红窗每日 23:45–次日 00:29）；`e2e-known-red.txt` 已清零 |
| 未跟踪 | 仍 **108** 项（`git status --porcelain` 折叠口径；`git ls-files --others` 文件级 560，**不动、不归置**）；`git status --porcelain --untracked-files=no` 应为空 |
| 撤销/回退 | 每笔提交按笔可 `git revert`；别 `git reset --hard` |

### 4.2 关键锚点（快照，动手前 `grep -n` 重核）

**`db/schema.sql`（166 行，12 表）**
- 表：`users` :5 · `boards` :23 · `board_revisions` :32 · `push_sent` :45 · `push_log` :61 · `user_mail_config` :78 · **`app_settings` :96（`k VARCHAR(64) PK` / `v TEXT`）** · `login_attempts` :102 · `register_attempts` :111 · `email_codes` :123 · `password_resets` :141 · `task_logs` :155。
- 全部 `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`；文件尾 :166。

**`install/index.php`**
- `$SCHEMA = $ROOT . '/db/schema.sql'` :35；`db_is_empty(PDO $pdo): bool` :97–101（`SHOW TABLES` + `count($tables) === 0`，**没有** `has_tables` 这个函数）；`create_tables(PDO, string): void` :103–117（`:107` 无法读取异常、`:109–110` 正则去 `--`/`/* */` 注释、`:111` `explode(';')`、`:112–116` 逐条 `exec`）；`:313` `create_tables($pdo, $SCHEMA)`。安装器**不跑** `db/migrations/`。

**`api/bootstrap.php`**
- `lb_config()` :13（`static $cfg`；`require __DIR__ . '/config.php'`）；`lb_session_start()` :37（`:56 session_start()`）；`lb_db()` :59（`:66–67` `mysql:host=…;port=…`；`ERRMODE_EXCEPTION` / `FETCH_ASSOC` / `EMULATE_PREPARES=false`）；`:84–86` `header()` 在 JSON 输出函数内。`api/config.php` 本机存在（gitignore），**不许读内容/打印**。

**CLI 惯例（`tools/push_tick.php` :17–24；`:13–15` 为 docblock 注释）**
- `define('LIFEBOARD_API', 1);` → `if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }` → `require __DIR__ . '/../api/bootstrap.php';`。

**`tools/run_e2e.py`**
- `GROUPS` :73；`('后端单测', [...])` :76–93 共 16 个 `php('e2e/test-*.php')`；`('集成', [verify-ics-subscribe, verify-api-http])` :94–97；`QUICK_GROUPS = ['语法','文档','后端单测','集成']` :134；`--full` 自动收 `e2e/` 下 `test-`/`verify-`/`regression-` 前缀（含新增 `test-migrate.php`）。

**文档**
- `docs/DEPLOY.md`：`db/` 树 :26–28；不手导 schema 说明 :107；表清单（12 张）：:150；nginx `deny all` :256–265；「更新代码」节 :527（正文 :529–555，旧手工迁移列表在内）；回滚节 :644–656（表 :652–656，`:656` 为唯一一行「改了表结构」）；`:423/:436` 旧迁移文件路径。
- `docs/CHANGE-MAP.md` 末尾日志格式：参照最后 3 条。
- `docs/DATA-MODEL.md` §9「迁移链」（:669 起）是**前端 state 的 `migrateState`**，与本批无关，不要动。

### 4.3 既有约定 / 雷区（本批相关）

- 永久约束：一切通知必并入通知路由矩阵（本批不涉）；新渠道默认全 off（不涉）；**凭证/口令绝不入仓、入日志、入文档**；`api/config.php`、`.env.local` 只在本机。
- **阶段 4 全程不 bump**（`?v=332`）；不出包/不推送/不部署。
- 提交一律 `git add <具体文件>`（不用 `-A`/`.`）；提交说明中文；`docs/LEDGER-阶段4.md` 由统筹填，执行会话不改。
- 改 `index.html` 才需 `gen_ai_context.py`（本批不动它，预期不跑）。
- 只记「当前唯一真源」：`db/schema.sql` 是全新安装的基线，`db/migrations/` 是增量；**两处不得出现对同一表结构的互斥定义**（历史 10 个文件按裁定 B 标记为 legacy，不自动重放）。
- 沿用 `tools/*.php` CLI 风格与 PHP 版本（本机 PHP 8.2；线上 8.2；语法不要用 8.3+ 特性）。

---

## 5. 红线（本批相关）

1. 不整读 `db/schema.sql` 以外的大文件无意义；`docs/DEPLOY.md` 用 `grep -n` / `Read(offset=)` 定点；**绝不读取/打印 `api/config.php` 内容**（只通过 `lb_config()` 程序化取用，输出一律脱敏）。
2. 不用 `git add -A` / `.`；不改 `docs/LEDGER-阶段4.md`；不填自己的 SHA 进台账。
3. 不改产品/业务代码让测试变绿；确实要改既有测试断言时逐条说明 + 新增断言 + 不删原用例（本批预期不改既有断言）。
4. 不接受自报数字：每条判据给命令与输出。
5. 数字化断言必须脚本输出（禁止手算）。
6. 跑 Python 一律写完整路径，**禁止裸 `python`**；PHP 用 `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`。
7. 不钉 HEAD SHA（写「以 `git log -1` 为准」）；动手前重新 `grep` 行号；本文件行号是快照。
8. 「找不到」≠「不存在」；判据样本必须先自证「能红」（造错组）。
9. 静态分析有盲区，必须有判据兜底；**不得把「桩/单测通过」写成「真实 MySQL 已验」**。
10. 不新增 web 可达入口 / `api.php` action；`tools/migrate.php` 必须 CLI-only（非 CLI 404）。
11. 不重放历史 10 个迁移、不修改/删除它们内容；不改 12 张既有表定义与数据。
12. 凭证/口令/`mail_secret`/`notify_secret_*` 绝不入仓/入日志/入测试/入文档（测试用占位符）。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 可用内存 <1.8 GB 时并行出假红 | 必须 `--jobs 1`；慢 ≠ 红，判据是红项数 + 退出码 |
| `verify-task-drawer` 假红窗 | **每日 23:45–次日 00:29**；验收避开；窗外复跑 59/0 |
| 新测试不进闸门 = 没写 | 新 PHP 单测进 `--quick` 需改 `run_e2e.py` `('后端单测', …)`；`test-` 前缀自动进 `--full` |
| 假时钟：`pg.clock.install()` 下 `wait_for_function` 不推进 | 本批为 PHP 单测，不涉浏览器；若写 py 辅助不得用「等条件」替代固定等待 |
| MySQL DDL 隐式提交（事务救不了） | 逐条执行、失败即停、不写 applied、增量写幂等语句；如实交代重跑语义 |
| 安装器切分器 `explode(';')` 太弱 | 新 DDL 不得含字符串内分号；新切分器单独测；**不要依赖安装器做迁移** |
| `app_settings` 既有键/凭据被误删改 | 打标只 `INSERT schema_migrations`；桩层 SQL 白名单（无 DELETE/UPDATE/ALTER 既有表）；断言 `notify_secret_*`/`notify_rate_*`/`notify_prefs_*` 不动 |
| 无 MySQL 却宣称验过 | 交付 3 明写「真实 MySQL 未验 · 待 G2/现场」；给可执行命令 |
| `PDOException` 消息带 DSN/用户名泄漏 | 错误脱敏（只留「连接失败 + host/库名」或统一中文提示）；实测输出核验不含 `pass` |
| 历史 10 个迁移位于 `db/migrations/` 被新机制误跑 | 裁定 B：legacy 清单/legacy 目录；单测「历史文件不被执行」；`--status` 不列它们为待应用 |
| 108 个未跟踪项（折叠口径；文件级 560） | 不算改动、不归置；`git status --porcelain --untracked-files=no` 空 |
| 越界改 `api/` / `assets/` / `index.html` | 红线；`git diff --stat` 交付 3 自查列出 |
| `--full` 绿色但进程退出码 1 | 环境 safe-delete 护栏拦日志轮转（历史现象）；如实记录，不当测试红 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定题 A–H / 判据与造错草案 / 拆笔计划 / 与提示词不符处。
- [ ] 交付 2：`schema_migrations` + `tools/migrate.php` + 切分器 + 基线签名 + 增量执行 + 安装器衔接（按裁定）+ `e2e/test-migrate.php` + 文档；判据 G1-1..G1-9 脚本输出；造错 4 组（红→复原→绿）；`git diff --stat` 自查未越界到 `api/`/`assets/`/`index.html`/`LEDGER`。
- [ ] 交付 3：十项回报 + `--full --jobs 1` 汇总行（解释器路径、退出码、日志目录）+ `--quick` 21 绿（若裁定进 quick）+ `git status --porcelain --untracked-files=no` 空 + 未跟踪 108 + 真实 MySQL「未验 · 待 G2/现场」+ G2 建议。
- [ ] 不 bump、不出包、不推送、不部署；不改 `docs/LEDGER-阶段4.md`；凭证/口令零泄露。

---

*本提示词由阶段 4 统筹会话于 2026-12-17 12:50 生成（G1）。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-17 13:16 · G1 交付 1 放行；**G1 拆为 G1a / G1b**，先做 G1a）

> 交付 1 已核：开工 HEAD `5051ba1`、tracked 空、未跟踪折叠 108（文件级 560）；`--quick` 20 绿（日志 `e2e-logs/20261217-130747/`，解释器路径与提示词一致）；独立复核 **12 表共 82 列**（与交付 1 列签名一致，`users` 12 / `boards` 4 / `board_revisions` 6 / `push_sent` 7 / `push_log` 10 / `user_mail_config` 13 / `app_settings` 2 / `login_attempts` 4 / `register_attempts` 3 / `email_codes` 8 / `password_resets` 6 / `task_logs` 7）；历史 10 文件产物 vs `schema.sql` 对照 0 缺失；实测切分（行注释分号 2 条、块注释 1 条、字符串内分号 3 条会切坏 → 支持「新写切分器、不动安装器」）；`db_is_empty` :97–101、`create_tables` :103–117、`push_tick` :17–24、`run_e2e` :134 与提示词快照一致。**以下裁定优先于上文冲突处。**

### 8.1 裁定 A–H（全部采纳，附澄清条款）

- **A 表结构：采纳建议 DDL**（`schema_migrations`：`version VARCHAR(64)` / `filename VARCHAR(190)` PK / `checksum CHAR(64)` / `source VARCHAR(16) DEFAULT 'migration'` / `applied_at DATETIME` / `exec_ms INT UNSIGNED DEFAULT 0` / `KEY idx_schema_migrations_version(version)`，`InnoDB utf8mb4 utf8mb4_unicode_ci`）；基线 = 单条 `version='0000_baseline'`、`filename='__baseline__'`、`source='baseline'`、`checksum` = 当时 `schema.sql` 的 sha256（**仅留痕、永不校验**；`--status` 显示前 12 位）。基线行只在缺失时插入。
- **B 历史处置与签名：采纳 B① + 82 列全签名**：历史 10 文件原位不动，`migrate_lib.php` 内置 `LEGACY_FILES`（10 个精确文件名），扫 `db/migrations/*.sql` 非递归、排除清单。基线签名 = 12 表 + 全部 82 列（表/列清单以上表与交付 1 为准）；缺任一项 → 中文列 `缺表：x` / `缺列：x.y`，exit 1，**零写入**。结构读取用可注入闭包；MySQL 用 `SHOW TABLES` + ``SHOW COLUMNS FROM `表` ``（5.7/8.0 通用）。
- **C 空库路径：采纳 C①**：`migrate.php` 空库（业务表数 0，忽略 `schema_migrations` 自身）→ 新切分器执行 `db/schema.sql`（13 表）→ 校验 12 表签名 → 写基线行 → 跑增量。`install/index.php` **0 改动**（安装器建 13 表 0 行后，首次 `migrate.php` 识别基线齐全只补基线行）。
- **D 执行语义：采纳，加 3 条澄清**：
  - 逐文件逐条执行、不用事务包裹 DDL；失败即停不写该文件 applied、不跑后续、exit 1，消息含「文件名 + 第 N 条语句 + 脱敏原因」；重跑从该失败文件头重试，作者负责幂等（README 写明；`ALTER` 尽量单语句单文件）。
  - **checksum 校验在计划阶段（任何执行前）完成**：已应用文件 sha256 与记录不符 → 整轮拒跑、零执行、exit 1（中文「已应用迁移文件被修改：<filename>」）；不提供 `--force-checksum`。
  - **顺序与锁**：先只读探测库状态/签名；**残缺库拒绝时零写入（不得先建表）**；仅在空库/基线路径才 `CREATE TABLE IF NOT EXISTS schema_migrations`。锁名**带库名**：`lifeboard_migrate_<库名>`（>64 截断）`GET_LOCK(…, 10)`，仅 `up` 与 `--baseline` 加锁（`--status`/`--dry-run` 只读不加锁）；拒锁 → 中文「另一个迁移进程正在运行，请稍后重试」exit 1。SQLite 桩用 `sqliteCreateFunction` 注册 `GET_LOCK`/`RELEASE_LOCK`。`applied_at` 用 PHP `date('Y-m-d H:i:s')` 绑定，`exec_ms` 用 `hrtime`。
- **E 命令面与组织：采纳，加 4 条澄清**：
  - 退出码：`0` 成功/无待办；`--status` 连接成功并读完库状态**一律 0**（残缺在正文醒目列出缺项；仅连接/查询失败 1）；`1` 执行失败/校验失败（残缺库 `up`/`--dry-run`、checksum、禁止语句、非法文件名、锁失败、连接失败）；`2` 参数互斥/未知参数。
  - **`--baseline` 只打标、不执行增量**：仅对签名齐全的库有效（无基线行→写行 exit 0；已有→幂等 0 动作 exit 0）；空库 → exit 1 提示用 `up`；残缺库 → exit 1。
  - **`--dry-run` 对空库**也要输出「将执行 db/schema.sql（13 表）+ baseline + N 条待应用增量」摘要、零写入、exit 0。
  - **`api/config.php` 缺失**：`lb_db()` 之前 `is_file` 检查，中文「未找到 api/config.php…」exit 1，不得裸 fatal；输出格式、脱敏（不打印 PDO 原始消息/DSN/用户名/密码；SQL 失败消息把 `user`/`pass` 出现处替换 `***`）按建议。双文件组织 `tools/migrate_lib.php`（纯函数 + 可注入 PDO/reader，不依赖 bootstrap）+ `tools/migrate.php`（CLI 壳）采纳；函数名按建议即可。
- **F 切分与校验：采纳 + 补 2 项禁止**：新写切分器在 `migrate_lib.php`、不动 `install/index.php`；单测同时断言「新切分器 13 条」「安装器算法 13 条」；文件名正则 + `checkdate` 合法性；同日多文件按完整文件名字典序；非 `.sql` 子目录忽略、顶层不合法 `.sql` 拒跑。禁止清单在原 5 类基础上**补 `LOAD DATA`、`INTO OUTFILE`、`INTO DUMPFILE`**；`/*! … */` 条件注释直接拒跑。
- **G CLI 与安全：采纳**：引导顺序 `define('LIFEBOARD_API', 1)` → `PHP_SAPI !== 'cli'` 404 → `require bootstrap` → `require migrate_lib`；**先解析 argv（`--help` 不连库）再调 `lb_db()`**；不动 `api/`、不新增 action。
- **H 测试与拆段：采纳进 `--quick`（20 → 21；`--full` 141 → 142），但加 2 条硬修**：
  - **`test-migrate.php` 不得断言文档内容**（如「DEPLOY 写 13 张表」）——文档在 G1b 才改，断言文档会让 G1a 的 quick 变红；文档一致性由 G1b 自查与 `check-doc-anchors.py` 担保。
  - 4 组造错按 §1.4 在 G1a 做完（红→复原→绿），不连真实 MySQL；`test-migrate.php` 仅用 SQLite 内存 + 闭包/假 PDO 桩。

### 8.2 拆段决定：**G1 = G1a（本会话继续）+ G1b（另开新会话）**

依据新规「交付 1 探明体量超预算当场拆段」：`--full --jobs 1` 单项实测约 66.7 分钟，整批 2.5–3h 超 2h 目标 → 拆。**本会话现在只做 G1a，做完停批等核；G1b 另开新会话，其提示词待 G1a 交付后由陛下说「写」再出。**

**G1a（本会话续做，目标 ≤1.5h）**
1. 笔 1：`db/schema.sql`（追加 `schema_migrations`，+13 行；头注释表数说明）+ `tools/migrate_lib.php` + `tools/migrate.php`。提交后跑 `--quick`（应仍 **20 绿**）。
2. 笔 2：`e2e/test-migrate.php` + `tools/run_e2e.py` `('后端单测')` 注册一行。提交后跑 `--quick`（应 **21 绿**，贴汇总行 + 解释器完整路径 + 日志目录）。
3. 造错 4 组（§1.4 ①②③④）在笔 2 后做：造错→红（给输出）→复原→绿。
4. **G1a 不做的**：不跑 `--full`（留给 G1b）；**不改任何 `docs/*.md`**（含 `DEPLOY.md` / `README.md` / `CHANGE-MAP.md` / `DATA-MODEL.md`，全部留给 G1b，这是对「触及地图当场更新」的显式豁免）；不改 `docs/LEDGER-阶段4.md`；不 bump、不出包、不推送。
5. **G1a 交付 2 报告（非结项）**：两笔提交号 + 开工/终态 HEAD + `git diff --stat` 规模 + `--quick` 20 → 21 两次汇总行（含解释器路径与日志目录）+ 判据 **G1-1..G1-7** 的脚本输出（G1-8 的 `--full` 与 G1-9 文档项留给 G1b）+ 造错 4 组证据 + 判据表逐条打勾/未做项 + 未解决/与提示词不符处 + **给 G1b 的接续点**（笔 1–2 的 SHA、待改文档清单与锚点行号、`--full` 前置注意）+ `git status --porcelain --untracked-files=no` 空 + 未跟踪 108（折叠口径）。

**G1b（另开新会话，待写提示词）**
- 范围：笔 3（`docs/DEPLOY.md` 全部同步处——至少 `:26–28`、`:51`、`:107`、`:150`、`:423`、`:436`、`:527–555`、`:649`、`:656`；逐处列修改前后行号）+ `db/migrations/README.md`；笔 4（`docs/CHANGE-MAP.md` 条目 + 日志一行（补记 G1a 笔 1–2 SHA）+ 可选 `docs/DATA-MODEL.md` §9 开头 1 句，不动正文）。
- 闸门：`--quick` 21 绿复跑 + **`--full --jobs 1` 142 脚本**绿/0 红/0 已知腐化（避开 23:45–次日 00:29 假红窗）+ `check_shell`（31/35 不变）+ `_check_script` + `check-doc-anchors`；**G1 交付 3 十项回报**（含真实 MySQL 6 条待验命令与期望输出、G2 建议）+ 结项核验。

### 8.3 数字口径（以此为准）

- `--quick`：G1a 笔 1 后 **20** → 笔 2 后 **21**（含 `test-migrate.php`）；G1b 复跑 **21**。
- `--full --jobs 1`：G1b 终态 **142 脚本**（141 + `test-migrate.php`）= 142 绿 / 0 红 / 0 已知腐化，exit 0。
- 规模：约 1,300–1,600 行（含测试与文档），4 笔；G1a 2 笔（约 1,200 行）。
- 新增红线（G1a/G1b 共同）：`tools/migrate.php` 非 CLI 404；不动 `api/`、`assets/`、`index.html`、`home.html`、`service-worker.js`、`install/`；不重放/不改历史 10 文件；`--status`/`--dry-run` 零写入；残缺库拒绝时零写入（含不建 `schema_migrations` 表）；凭证/口令零泄露。

### 8.4 交付 1 不符处/留意项裁定

1. 「体量超 2h」→ 采纳拆 G1a/G1b（见 §8.2）；不按单批 2.5–3h 执行。
2. `DEPLOY.md` 与新流程矛盾点多于提示词列举（`:51`、`:107`、`:423`、`:436`、`:649`）→ 采纳，全部纳入 G1b 笔 3 清单；G1a 不动文档。
3. 其余快照锚点「均无漂移」→ 统筹已抽核一致，接受。

---

*统筹裁定写入时间：2026-12-17 13:16。G1a 执行会话在「请批」后按 §8.2 继续，无需重读全部提示词——以 §8 为准。*

---

## 8.5 G1a 交付 2 核验记录（2026-12-17 13:43 · **G1a 放行，非 G1 结项**）

> 独立复核（统筹）：开工 `4c6f516` → 笔 1 `82c5e40`（`db/schema.sql` + `tools/migrate_lib.php` + `tools/migrate.php`）→ 笔 2 `472b515`（`e2e/test-migrate.php` + `tools/run_e2e.py` 注册一行），终态 HEAD `472b515`；tracked 空、未跟踪折叠 108；`git diff --name-only 4c6f516..HEAD` = 5 文件（`db/schema.sql` / `e2e/test-migrate.php` / `tools/migrate.php` / `tools/migrate_lib.php` / `tools/run_e2e.py`），未越界到 `api/`、`assets/`、`index.html`、`home.html`、`service-worker.js`、`install/`、`docs/`；`git diff --stat` = **+1,998 / −1**（schema 178 行；`migrate_lib.php` 887；`migrate.php` 122；`test-migrate.php` 975）。

### 核验通过项

- **旧 12 表零改动**：`4c6f516:db/schema.sql` 第 2–166 行与终态第 2–166 行 sha256 均为 `06ec0d43…483cb`；diff 仅 2 hunk（头注释 1 行、末尾追加 12 行 `schema_migrations` DDL，`CREATE TABLE` 计数 13）；DDL 与 §8.1-A 一致（PK `filename`、`KEY idx_schema_migrations_version(version)`、`utf8mb4_unicode_ci`）。
- **独立复跑**：`--quick` **21 绿 / 0 黄 / 0 红 / 0 已知腐化**，80.5s（解释器 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`，日志 `e2e-logs/20261217-134226/`，21 份）；`php e2e/test-migrate.php` → **通过 111 / 失败 0**（含 CLI 未知参数 exit 2 子进程实测）。
- **代码抽查与 §8.1 一致**：`migrate.php` 引导顺序 `define('LIFEBOARD_API',1)`（:17）→ `PHP_SAPI!=='cli'` 404（:19）→ require bootstrap/migrate_lib（:24/:25）；argv 解析在连库前（`--help` exit 0）；`api/config.php` 缺失检查先于 `lb_db()`；`lb_db()` 异常走 `lb_migrate_connection_error($db)` 脱敏；锁仅在 `baseline` 与 `up`（`--status`/`--dry-run` 不加锁）；锁名前缀 `lifeboard_migrate_`（`migrate_lib.php:23`，函数 :768–796）；`LB_MIGRATE_LEGACY_FILES` 精确 10 个历史文件名（:26–37）；基线常量 `0000_baseline` / `__baseline__`（:21–22）；禁止清单含 `LOAD DATA`、`INTO OUTFILE/DUMPFILE`、`DROP COLUMN`（:251–257）；基线签名 12 表 82 列（:39 起）。
- **造错 4 组**：①签名删 `task_logs` → 104/7 exit 1；②关 checksum → 110/1；③失败后继续写 applied → 107/4；④停用 `--` 注释 → 108/3；均复原至 111/0，最终 quick 21 绿（执行会话日志 `20261217-133752`）。
- **范围纪律**：未改 `docs/*.md`（含 CHANGE-MAP，§8.2 显式豁免）、未改 LEDGER、未 bump、未出包/推送/部署；真实 MySQL 未验已如实标注。

### 备注（不阻塞）

- 行数 1,998 超交付 1 预估 1,200–1,600（单测 975 + 库 887），功能未越界；接受，不追减。
- G1a 报告 §5 第 4 组造错输出里「真实 db/schema.sql …均 CREATE TABLE… << 实际 13」为造错态输出（非终态缺陷），已复原复绿。
- 待 G1b：文档 4 处（`DEPLOY.md` 至少 `:26–28` `:51` `:107` `:150` `:423` `:436` `:527–555` `:649` `:656`；新建 `db/migrations/README.md`；`CHANGE-MAP.md` 条目 + 日志一行（补记 `82c5e40` `472b515`）；可选 `DATA-MODEL.md` §9 开头 1 句）+ `--quick` 21 复跑 + `--full --jobs 1` **142 脚本**闸门（约 67 分钟，避开每日 23:45–次日 00:29 假红窗）+ 静态三件 + **G1 交付 3 十项回报**（含真实 MySQL 6 条待验命令与期望输出、G2 建议）。

### 状态

- **G1a 放行**（笔 1 `82c5e40`、笔 2 `472b515`）；G1 仍为「进行中」，剩余 **G1b**（另开新会话；其提示词待陛下说「写」再出，届时把 G1a 终态 + 本 §8.5 写进接续提示词）。
