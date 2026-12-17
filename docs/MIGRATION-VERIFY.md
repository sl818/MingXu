# 数据库迁移 · 验证与现场演练 SOP

> 适用于 `tools/migrate.php`（迁移唯一入口，G1）与 `tools/migrate_audit.php`（只读审计 / 导出 / 比对，G2）。
> 配套：部署步骤见 [DEPLOY.md](DEPLOY.md) §10；写法规范见 [db/migrations/README.md](../db/migrations/README.md)。
> 本机无 MySQL，下面标「离线样例」的输出由 SQLite 桩驱动单测（`e2e/test-migrate.php` §8）实跑取得；线上真库输出以现场为准。
> 文中 `<...>` 为现场取值占位；除特别注明外命令均在站点根目录执行：`cd /www/wwwroot/todo`。

## 0. 安全前提

1. **先备份**：数据库按 `docs/DEPLOY.md` §8（数据库级备份）/ 宝塔快照留一份；回滚只能靠备份（迁移无自动回滚）。
2. **只读优先**：先 `php tools/migrate.php --status`、`--dry-run`，以及 `php tools/migrate_audit.php`（默认报告 / `--dump` / `--compare`）——这些全部只读（`SHOW`/`SELECT`，不写库、不建表、不加锁）。
3. **写操作只有两个**：`php tools/migrate.php --baseline`（仅写基线行）与 `php tools/migrate.php`（初始化 / 补基线 / 执行增量）。
4. **不碰线上库的验证**：空库回放用独立临时库（如 `todo_migrate_replay`），绝不把回放指向线上库。
5. 本机无 MySQL（见 §F），本 SOP 全部在线上或临时库执行。

## 1. 命令速查

| 命令 | 作用 | 写库 | 加锁 |
|---|---|---|---|
| `php tools/migrate.php --status` | 只读查看库状态、已应用/待应用迁移 | 否 | 否 |
| `php tools/migrate.php --dry-run` | 只读预览将执行的语句摘要 | 否 | 否 |
| `php tools/migrate.php --baseline` | 仅给签名齐全的旧库写基线标记 | 是（仅基线行） | 是 |
| `php tools/migrate.php`（无参） | 空库初始化 / 补基线 / 执行增量 | 是 | 是 |
| `php tools/migrate_audit.php` | 只读体检报告（状态 + 多出的表列 + `schema_migrations` 摘要） | 否 | 否 |
| `php tools/migrate_audit.php --dump` | 逐表归一化表结构（可重定向存文件） | 否 | 否 |
| `php tools/migrate_audit.php --compare <文件>` | 当前库 dump 与文件逐表严格比较 | 否 | 否 |
| `php tools/migrate_audit.php --help`（`-h`） | 中文帮助（不连库） | 否 | 否 |

退出码：`0` 成功/等价/无待办；`1` 执行或校验失败、连接失败、文件不可读、`--compare` 发现差异；`2` 用法错误（未知参数/多参/`--compare` 缺文件）。

### 1.1 归一化规则（`--dump` 与 `--compare` 共用）

`--dump` 取 `SHOW CREATE TABLE` 第 2 列文本，逐表按以下规则归一；`--compare` 在读入文件与现生成 dump 时统一换行与末尾换行（`\r\n`→`\n`、去多余末尾空行）后再比较：

1. CRLF / CR → LF；
2. 去掉表选项 `AUTO_INCREMENT=N`（连同前导空白，不残留双空格）；
3. 整型显示宽度：`tinyint(1)` **保留原样**；`tinyint(N)`（N≠1）、`int(N)`、`smallint(N)`、`mediumint(N)`、`bigint(N)` 去掉 `(N)`（大小写不敏感）；
4. 每行 rtrim，去掉末尾空行；
5. 其余内容原样保留：`ENUM('a','b')` 取值、`CHARSET`/`COLLATE`、索引（`PRIMARY KEY`/`UNIQUE KEY`/`KEY`）、约束、`DEFAULT`。

`--dump` 格式：首行为 `-- lb-migrate-audit dump v1`，之后每表一段 `-- table: <表名>` + 归一化 DDL + 空行；按表名排序；包含 `schema_migrations`（满库共 13 张）。0 表（空库）只输出文件头一行。

`--compare` 语义：严格相等；一致输出 `等价：N 张表逐表一致。` exit 0（0 表对 0 表 → `等价：0 张表逐表一致。` exit 0）；差异输出缺表/多表/首个差异表与首个不同行（当前/文件片段）exit 1。

## A. 线上只打标（不改业务数据）

适用：线上已是签名齐全（12 张业务表 / 82 列）的旧库，只补基线标记。

### A1 只读体检

```bash
php tools/migrate.php --status
```

期望（exit 0）：

```
数据库状态：基线库（12 张业务表 / 82 列签名齐全）
基线标记：未打标（运行 php tools/migrate.php 或 --baseline 自动补标）
已应用迁移：0 条
待应用迁移：0 条
历史迁移（已包含于基线，不重放）：10 个（当前目录存在 10 个）
```

- 若显示 `数据库状态：残缺库…`：**不要打标**，转 §C.4 缺列预案。
- 可选留底（只读）：`php tools/migrate_audit.php --dump > /tmp/online-before-baseline.sql`（建议留）。

### A2 记录 12 张业务表校验和

```sql
CHECKSUM TABLE `users`, `boards`, `board_revisions`, `push_sent`, `push_log`, `user_mail_config`, `app_settings`, `login_attempts`, `register_attempts`, `email_codes`, `password_resets`, `task_logs`;
```

把 12 行结果贴入 §E 现场记录模板（打标前后逐表一致）。

### A3 打标（唯一写操作）

```bash
php tools/migrate.php --baseline
```

期望（exit 0）：

```
[OK] 已写入基线标记：0000_baseline（仅打标，未执行增量）
```

（再次执行输出 `[OK] 基线标记已存在，无动作（仅打标，未执行增量）`。）

### A4 复核基线行

```sql
SELECT version, filename, source, LEFT(checksum, 12) AS checksum12, applied_at, exec_ms FROM schema_migrations;
```

期望：仅 1 行，`version=0000_baseline`、`filename=__baseline__`、`source=baseline`、`checksum12=<前12位>`、`exec_ms=0`、`applied_at=<时间>`；`checksum12` 与 `--dry-run` 里 `schema.sql 校验 <前12位>` 一致。

### A5 复核 CHECKSUM TABLE 与 A2 一致

重跑 §A2 的同一条 `CHECKSUM TABLE`：12 张业务表与打标前完全一致（打标只写 `schema_migrations`）。

### A6 复核无待办

```bash
php tools/migrate.php
```

期望（exit 0）：

```
[OK] 无待办：基线已打标，无待应用迁移。
```

再跑 `php tools/migrate.php --status`，期望：

```
数据库状态：基线库（12 张业务表 / 82 列签名齐全）
基线标记：0000_baseline / __baseline__ / <applied_at> / 校验 <前12位>
已应用迁移：0 条
待应用迁移：0 条
历史迁移（已包含于基线，不重放）：10 个（当前目录存在 10 个）
```

## B. 空库回放（临时库，绝不碰线上库）

### B1 建临时空库

```sql
CREATE DATABASE `todo_migrate_replay` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### B2 建最小回放目录

只需下列 8 个文件（不需要 `api/secret_box.php` 等其它文件）：`api/config.php`（**副本**，只把 `db.name` 改成 `todo_migrate_replay`，其它字段不动）、`api/bootstrap.php`、`db/schema.sql`、`db/migrations/*.sql`（保留 10 个历史文件，`--status` 输出才一致）、`tools/migrate.php`、`tools/migrate_lib.php`、`tools/migrate_audit.php`、`tools/migrate_audit_lib.php`。

```bash
mkdir -p /tmp/lb-replay/api /tmp/lb-replay/db /tmp/lb-replay/tools
cp /www/wwwroot/todo/api/bootstrap.php /tmp/lb-replay/api/
cp /www/wwwroot/todo/api/config.php   /tmp/lb-replay/api/    # 仅副本，改 db.name = todo_migrate_replay
cp /www/wwwroot/todo/db/schema.sql    /tmp/lb-replay/db/
cp -r /www/wwwroot/todo/db/migrations /tmp/lb-replay/db/migrations
cp /www/wwwroot/todo/tools/migrate.php /www/wwwroot/todo/tools/migrate_lib.php \
   /www/wwwroot/todo/tools/migrate_audit.php /www/wwwroot/todo/tools/migrate_audit_lib.php \
   /tmp/lb-replay/tools/
cd /tmp/lb-replay
```

### B3 空库只读状态

```bash
php tools/migrate.php --status
```

期望（exit 0）：

```
数据库状态：空库（0 张业务表）
基线标记：不适用（空库，运行 php tools/migrate.php 将按 db/schema.sql 初始化）
已应用迁移：0 条
待应用迁移：0 条
历史迁移（已包含于基线，不重放）：10 个（当前目录存在 10 个）
```

### B4 空库预览

```bash
php tools/migrate.php --dry-run
```

期望（exit 0）：

```
模式：--dry-run（只读预览，不写库、不建表）
数据库状态：空库
将执行：db/schema.sql（13 条语句，建 13 张表）
将写入基线标记：0000_baseline（schema.sql 校验 <前12位>）
待应用迁移：0 个
本次不会写入数据库。
```

（当前仓库 `db/schema.sql` 的校验前 12 位实测为 `f71179328b33`。）

### B5 首次执行初始化

```bash
php tools/migrate.php
```

期望（exit 0）：

```
[OK] 已按 db/schema.sql 初始化：执行 13 条语句
[OK] 已写入基线标记：0000_baseline
[OK] 无待应用迁移。
```

### B6 第二次执行（幂等）

```bash
php tools/migrate.php
```

期望（exit 0）：

```
[OK] 无待办：基线已打标，无待应用迁移。
```

### B7 导出回放库 dump

```bash
php tools/migrate_audit.php --dump > /tmp/replay.sql
```

期望：文件首行 `-- lb-migrate-audit dump v1`，其后 13 段 `-- table: <表名>`（含 `schema_migrations`），按表名排序，每段后空行。**离线样例**（SQLite 桩驱动单测输出，真实 MySQL 会带 `ENGINE=InnoDB DEFAULT CHARSET=...` 等完整表选项，以现场为准）：

```
-- lb-migrate-audit dump v1
-- table: app_settings
CREATE TABLE `app_settings` (
  `k` varchar(64) NOT NULL,
  PRIMARY KEY (`k`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci

-- table: schema_migrations
CREATE TABLE `schema_migrations` (
  ...
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
```

### B8 回放库状态确认

```bash
php tools/migrate.php --status
```

期望：`数据库状态：基线库（12 张业务表 / 82 列签名齐全）`、`基线标记：0000_baseline / __baseline__ / <applied_at> / 校验 <前12位>`、`已应用迁移：0 条`、`待应用迁移：0 条`。

### B9 清理

```sql
DROP DATABASE `todo_migrate_replay`;
```

```bash
rm -rf /tmp/lb-replay /tmp/replay.sql
```

## C. 线上等价核对（差异 0）

### C1 线上只读导出

```bash
cd /www/wwwroot/todo
php tools/migrate_audit.php --dump > /tmp/online.sql
```

### C2 带回放环境比对

```bash
cd /tmp/lb-replay
php tools/migrate_audit.php --compare /tmp/online.sql
```

期望（exit 0）：

```
等价：13 张表逐表一致。
```

（0 表对 0 表 → `等价：0 张表逐表一致。` exit 0；也可直接 `diff -u /tmp/replay.sql /tmp/online.sql` 看归一化文本差异。）

### C3 差异判定

已由归一化抹平（无需人工判断）：整型显示宽度（`int(11)`↔`int`、`bigint(20)`↔`bigint`、`tinyint(4)`↔`tinyint`，`tinyint(1)` 两边都保留）、`AUTO_INCREMENT=N`、CRLF / 行尾空白、文件换行与末尾换行。

仍可能出现的版本差异（逐行判定；只是显示差异则忽略，结构差异转 C.4/C.5）：
- 表/列 `COLLATE` 显式或省略（如 `utf8mb4_unicode_ci` vs 默认排序规则）；
- `DATETIME` 默认值显示为 `CURRENT_TIMESTAMP` / `current_timestamp()`；
- 索引/约束书写差异、`USING BTREE` 是否显示、`COMMENT` 是否显示。

排查顺序：表（缺表/多表）→ 列（缺列/多列/类型）→ 索引（`PRIMARY KEY`/`UNIQUE KEY`/`KEY`）→ 约束（外键等）→ 排序规则/表选项。

差异输出样例（exit 1）：

```
差异：当前库 13 张表 / 文件 13 张表；不一致表 1 张，仅当前库有表 0 张，仅文件有表 0 张。
  - 差异表：users（第 5 行）
      当前：  `email` varchar(190) NOT NULL,
      文件：  `email` varchar(255) NOT NULL,
```

### C4 缺列预案（残缺库）

若 `--status` 报：

```
数据库状态：残缺库（缺 N 项，up / --dry-run 会拒绝执行）
  - 缺列：x.y
基线标记：未打标（残缺库不自动打标）
```

则：残缺库下 `--baseline` / `up` 一律拒绝执行、零写入；人工先备份，按 `db/schema.sql` 对应表补列（SQL 经审核），再 `php tools/migrate.php --status` 确认 12 张表 / 82 列签名齐全后执行 `--baseline`。

### C5 多出表 / 列

「至少包含」语义：默认报告会列出多出的表/列（信息性，不阻断打标与 `up`）；`--compare` 为严格比对，若报「仅当前库有表 / 仅文件有表」，确认是预期扩展后按差异说明判定。**离线样例**（SQLite 桩驱动；`zz_extra` 表与 `users.extra_col` 列）：

```
多出的表（信息性，不阻断——「至少包含」语义）：1 张
  - zz_extra
多出的列（信息性，不阻断——「至少包含」语义）：1 列
  - users.extra_col
schema_migrations 行摘要：共 1 条（基线 1 条，增量 0 条）
```

## D. 重复执行幂等

- `php tools/migrate.php` 连跑两次：第一次按实际待办输出（空库见 §B5 / 已打标输出 `[OK] 无待办：基线已打标，无待应用迁移。`），第二次同样输出无待办或仅输出实际变化；
- 同一组 `CHECKSUM TABLE`（§A2 的 12 张表）前后一致；
- `SELECT COUNT(*) FROM schema_migrations;` 行数不变（基线库为 1）；
- `--status` / `--dry-run` 零写入（`--dry-run` 末行 `本次不会写入数据库。`），不改变 `CHECKSUM TABLE` 结果。

## E. 发布衔接与回滚

- 顺序与 [DEPLOY.md](DEPLOY.md) §10 一致：**先传代码（含 `db/`、`tools/`），再运行 `php tools/migrate.php` 迁移**；更新时不要覆盖 `api/config.php` 与 `install.lock`。
- 回滚：代码回退（git / 备份包）+ 数据库按备份恢复（DEPLOY §8 / 宝塔快照）；迁移只增不删、**无自动回滚**；恢复数据库前先停写。
- 现场记录模板（把命令输出原样贴回台账 / 上线前验收清单）：

```
日期/时间：
操作人：
环境：线上 / 临时库 todo_migrate_replay
版本：v332
1) --status 输出：
2) CHECKSUM TABLE 12 表（打标前）：
3) --dump 留底文件（/tmp/online-before-baseline.sql 大小/时间）：
4) --baseline 输出：
5) SELECT ... FROM schema_migrations 结果：
6) CHECKSUM TABLE 12 表（打标后）：      一致：是/否
7) php tools/migrate.php 输出：
8) --status 复核输出：
9) 空库回放初始化 / 二次执行输出：
10) --compare /tmp/online.sql 输出：      退出码：
11) 异常与处置：
```

## F. 未验边界

- 本机无 MySQL：`which mysql mysqld mariadb` 均无、`docker info` exit 1、WSL 被安全策略拦；本 SOP 与 `e2e/test-migrate.php`（SQLite 内存 + 桩 PDO）只验证逻辑与命令输出文案，**不代表真实 MySQL 已验**。
- 真实库四场景（A 只打标 / B 空库回放 / C 等价核对 / D 幂等）**待陛下现场按本文件执行**；执行后把输出贴回 §E 模板与上线前验收清单。
- 真库若出现超出 §1.1 归一化范围的差异，先按 §C.3 逐行判定并回报，不自行放宽比对。
