# db/migrations/ —— 数据库增量迁移规范

> 部署步骤速查见 [docs/DEPLOY.md](../../docs/DEPLOY.md) §10「更新代码」；本文件是写法与规则的详版。
> 唯一入口是命令行工具 `php tools/migrate.php`：**先传代码（含 `db/`、`tools/`），再运行迁移**。

## 1. 命令与退出码

| 命令 | 作用 | 写库 | 加锁 |
|---|---|---|---|
| `php tools/migrate.php`（无参 = up） | 空库按基线建表 / 旧站补基线 / 执行待应用增量 | 是 | 是 |
| `php tools/migrate.php --status` | 只读查看库状态、已应用与待应用迁移 | 否 | 否 |
| `php tools/migrate.php --dry-run` | 只读预览将执行的语句摘要（不建表、不执行） | 否 | 否 |
| `php tools/migrate.php --baseline` | 仅给签名齐全的旧库写基线标记，不执行增量 | 是（仅基线行） | 是 |
| `php tools/migrate.php --help`（`-h`） | 显示中文帮助（不连库） | 否 | 否 |

退出码：`0` 成功 / 无待办（`--status` 读完库状态**一律 0**，残缺库也在正文列出缺项）；`1` 执行或校验失败（连接失败、残缺库、已应用文件被改、禁止语句、文件名不合法、锁失败、缺 `api/config.php`）；`2` 参数不合法（单次只能给一个选项）。

常用顺序（部署时，完整步骤见 DEPLOY §10）：

```bash
cd /www/wwwroot/todo
php tools/migrate.php --status     # 先看：库状态 / 已应用 / 待应用（只读）
php tools/migrate.php --dry-run    # 再看：将执行什么（只读）
php tools/migrate.php              # 执行：初始化 / 补基线 / 应用增量
```

> 只读体检 / 逐表导出 / 等价比对用 `php tools/migrate_audit.php`（无参报告、`--dump` 导出归一化表结构、`--compare <文件>` 比对；只读 `SHOW`/`SELECT`）；现场演练与期望输出见 [docs/MIGRATION-VERIFY.md](../../docs/MIGRATION-VERIFY.md)。

## 2. 库状态与行为

| 状态 | 判定（`lb_migrate_read_db`） | `up` | `--dry-run` | `--baseline` |
|---|---|---|---|---|
| 空库 | 业务表 0 张 **且** `schema_migrations` 无任何记录 | 执行 `db/schema.sql`（13 表）→ 写基线行 → 跑增量 | 只输出摘要，exit 0 | **拒绝**，exit 1（提示用 `up`） |
| 基线库 | 12 张业务表 + 82 列签名齐全（`schema_migrations` 不计入） | 缺基线行则补写；只跑待应用增量 | 输出摘要，exit 0 | 无基线行→写行 exit 0；已有→无动作 exit 0 |
| 残缺库 | 其它（缺表/缺列，含只剩 `schema_migrations` 的异常情况） | **拒绝**，exit 1，零写入（连建表都不做） | **拒绝**，exit 1 | **拒绝**，exit 1 |

- 业务表 = 除 `schema_migrations` 外的表；基线签名 `LB_MIGRATE_SIGNATURE`（`tools/migrate_lib.php`）= **12 表 82 列**。
- 签名是「**至少包含**」：只检查缺表（`缺表：x`）/ 缺列（`缺列：x.y`），多出的列或表不报错、不删除。
- 安装器刚建好的库（13 表 0 行）首次运行 `up`：识别为基线库，只补写基线行，不改任何业务数据。

`--status` 正文示例（基线库、尚有 1 个待应用增量时）：

```text
数据库状态：基线库（12 张业务表 / 82 列签名齐全）
基线标记：0000_baseline / __baseline__ / 2026-12-17 14:30:00 / 校验 3f2a9c1e7b40
已应用迁移：0 条
待应用迁移：1 条
  - 2026-12-20_example_change.sql
历史迁移（已包含于基线，不重放）：10 个（当前目录存在 10 个）
```

## 3. 记录与基线行

- `schema_migrations` 表由工具维护（DDL 见 `db/schema.sql` 末尾与 `lb_migrate_table_ddl()`）：`version`、`filename`(PK)、`checksum`、`source`、`applied_at`、`exec_ms`。**不要写进任何 migration 文件**。
- 基线行只有一条：`version='0000_baseline'`、`filename='__baseline__'`、`source='baseline'`、`checksum`=当时 `db/schema.sql` 的 sha256；仅留痕、**永不校验**（`--status` 显示前 12 位）；只在缺失时插入。
- 增量在文件全部语句成功后写一行：`version`=去掉 `.sql` 的文件名、`checksum`=文件内容 sha256、`source='migration'`、`applied_at`=PHP 本机时间、`exec_ms`=执行耗时；失败不写。

## 4. 历史迁移（legacy，10 个文件）

已包含在 `db/schema.sql` 基线中（`LB_MIGRATE_LEGACY_FILES`），**永不重放、内容不得改、文件原位保留**：

- `2026-10-23_board_revisions.sql`　·　`2026-10-29_ics_token.sql`　·　`2026-10-29_push.sql`
- `2026-10-30_push_content.sql`　·　`2026-11-19_notify_channel.sql`　·　`2026-11-19_smtp.sql`
- `2026-11-20_email_codes.sql`　·　`2026-11-20_password_reset.sql`　·　`2026-11-28_push_log.sql`
- `2026-12-02_task_logs.sql`

## 5. 增量文件写法规范

- 命名：`YYYY-MM-DD_描述.sql`，正则 `^(\d{4}-\d{2}-\d{2})_([a-z0-9][a-z0-9_]{0,60})\.sql$`；日期须通过 `checkdate`（如 2026-02-30 不合法）；slug 为小写字母/数字/下划线，最长 61 位。
- 顺序：按完整文件名字典序执行（同日多文件同样按完整文件名序，请为同日文件起好可排序的 slug）。
- UTF-8；单个文件只做一件事（单主题），便于失败定位。
- **必须幂等**：失败即停在出错语句，不写该文件 applied、不跑后续；重跑从该文件头重新执行，作者须让已成功的语句重复执行无害。MySQL DDL 隐式提交，工具**不用事务包裹 DDL**，也不提供占位行 / `--force` / `--repair`。
- `ALTER` 尽量单语句成文件：MySQL 无 `ADD COLUMN IF NOT EXISTS`，多语句文件若中途失败，须人工核对缺哪句后重跑。
- 切分与注释：`-- `（`--` 后须空白）与 `#` 行注释、`/* */` 块注释；`'`/`"` 支持反斜杠转义与双写引号，反引号仅双写；支持 CRLF；尾语句可无分号；空语句忽略。**`/*! ... */` 条件注释、未闭合引号或块注释直接拒跑**；文件没有任何可执行 SQL 也拒绝。
- 引号/注释内的分号不算语句分隔；禁止关键字检测前会抹去字符串与反引号内容（避免误报）。

示例文件 `2026-12-20_add_example_flag.sql`（单语句；MySQL 无 `ADD COLUMN IF NOT EXISTS`，重跑前先确认列是否已存在）：

```sql
-- 给 boards 增加示例标志列
ALTER TABLE boards ADD COLUMN example_flag TINYINT(1) NOT NULL DEFAULT 0;
```

### 禁止语句（11 条，与 `lb_migrate_forbidden_reason()` 逐项对应）

| 禁止 | 代码原因（中文原文） |
|---|---|
| MySQL 条件注释 `/*! ... */` | `禁止语句：MySQL 条件注释 /*! ... */` |
| `DELIMITER` | `禁止语句：DELIMITER（不支持自定义分隔符/存储过程）` |
| `USE <库>` | `禁止语句：USE（不得切换数据库）` |
| `DROP DATABASE` / `DROP SCHEMA` | `禁止语句：DROP DATABASE/SCHEMA` |
| `DROP TABLE` | `禁止语句：DROP TABLE` |
| `TRUNCATE` | `禁止语句：TRUNCATE` |
| `CREATE`/`ALTER`/`DROP` 存储过程、函数、触发器（含 `DEFINER=…`） | `禁止语句：存储过程/函数/触发器` |
| `LOAD DATA` | `禁止语句：LOAD DATA` |
| `INTO OUTFILE` / `INTO DUMPFILE` | `禁止语句：INTO OUTFILE/DUMPFILE` |
| `ALTER TABLE … DROP COLUMN` | `禁止语句：DROP COLUMN（须先经裁定批准）` |
| 无 `WHERE` 的 `UPDATE` / `DELETE` | `禁止语句：UPDATE/DELETE 缺少 WHERE（禁止全表修改/删除）` |

## 6. 目录扫描、校验与并发

- 只扫描 `db/migrations/` 顶层 `*.sql`：**不递归子目录**；子目录与非 `.sql` 文件忽略；命中 legacy 清单的直接排除；其余顶层 `.sql` 文件名不合法即**整轮拒跑**。
- 计划阶段（任何执行前）完成全部校验：已应用文件缺失 →「已应用的迁移文件不存在」；内容被改（sha256 不符）→「已应用迁移文件被修改：<filename>」**整轮拒跑、零执行**，不提供跳过校验的参数；待应用文件在此阶段切分并检查禁止语句。
- 并发：`up` 与 `--baseline` 执行前取锁 `GET_LOCK('lifeboard_migrate_<库名>', 10)`（前缀 `lifeboard_migrate_`，总长超 64 字符截断）；10 秒取不到 →「另一个迁移进程正在运行，请稍后重试」exit 1；`--status` / `--dry-run` 只读不加锁。
- 输出与脱敏：不打印 `api/config.php` 内容、密码、DSN 或用户名；连接失败只给 host 与库名；报错文本把配置里的 user/pass 替换为 `***`。
- `--status` 输出分栏：数据库状态、基线标记、已应用迁移（版本 | 来源 | 时间 | 校验前 12 位）、待应用迁移、警告（被修改 / 缺失）、历史迁移数量。

## 7. `db/schema.sql` 与 migration 的同步规则

- 新结构**两边都要有**：进 `db/schema.sql`（全新安装与空库初始化的基线）**且**新建 `db/migrations/YYYY-MM-DD_*.sql` 增量（已上线的老站靠增量补齐）。
- 结构若属基线必需项，同步更新 `tools/migrate_lib.php` 的 `LB_MIGRATE_SIGNATURE`（「12 表 82 列」随之演进）。
- `schema_migrations` 由工具维护，不写进 migration 文件。
- 基线行里的 checksum 只作留痕：后续修改 `db/schema.sql` 不会让已打标的旧库校验失败。

## 8. 分工与边界

- [docs/DEPLOY.md](../../docs/DEPLOY.md) §10 = 部署步骤速查（顺序、退出码、备份与回滚）；本文件 = 写法规范详版，两者互相引用、不重复整段。
- 单测 `e2e/test-migrate.php` 用 SQLite 内存与闭包/假 PDO 桩运行，**不代表真实 MySQL 已验**；真实库验证待部署现场执行。
- 只读核对：`php tools/migrate_audit.php`（默认体检报告 / `--dump` 导出 / `--compare <文件>` 逐表比对；只读，不写库）；现场 SOP 见 [docs/MIGRATION-VERIFY.md](../../docs/MIGRATION-VERIFY.md)。
