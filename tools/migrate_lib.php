<?php
/**
 * 数据库迁移核心库（纯函数，不依赖 api/bootstrap.php；CLI 壳见 tools/migrate.php）。
 *
 * 设计约定：
 *   - 唯一真源：db/schema.sql 是全新安装基线，db/migrations/ 是增量；历史 10 个迁移已包含在基线里，不重放。
 *   - 基线签名 = 12 张业务表 + 全部 82 列；缺任一项即判残缺库，拒绝执行且零写入。
 *   - 增量执行：按文件名字典序；已应用跳过；checksum 在计划阶段校验；失败即停、不写该文件 applied。
 *   - 本文件只做逻辑与规划，不做任何 CLI 输出；输出与退出码由 tools/migrate.php 负责。
 */
declare(strict_types=1);

class LB_MigrateException extends RuntimeException
{
}

class LB_MigrateUsageException extends LB_MigrateException
{
}

const LB_MIGRATE_BASELINE_VERSION = '0000_baseline';
const LB_MIGRATE_BASELINE_FILENAME = '__baseline__';
const LB_MIGRATE_LOCK_PREFIX = 'lifeboard_migrate_';

/** 历史 10 个迁移文件：已包含于 db/schema.sql 基线，永不重放（原位保留，不改内容）。 */
const LB_MIGRATE_LEGACY_FILES = [
    '2026-10-23_board_revisions.sql',
    '2026-10-29_ics_token.sql',
    '2026-10-29_push.sql',
    '2026-10-30_push_content.sql',
    '2026-11-19_notify_channel.sql',
    '2026-11-19_smtp.sql',
    '2026-11-20_email_codes.sql',
    '2026-11-20_password_reset.sql',
    '2026-11-28_push_log.sql',
    '2026-12-02_task_logs.sql',
];

/** 基线签名：12 表 + 全部 82 列（顺序即报错顺序）。 */
const LB_MIGRATE_SIGNATURE = [
    'users' => [
        'id', 'email', 'password_hash', 'display_name', 'is_admin', 'status',
        'session_epoch', 'ics_token', 'push_webhook', 'push_enabled', 'created_at', 'last_login_at',
    ],
    'boards' => ['user_id', 'data', 'rev', 'updated_at'],
    'board_revisions' => ['id', 'user_id', 'rev', 'data', 'reason', 'created_at'],
    'push_sent' => ['id', 'user_id', 'slot_key', 'kind', 'sent_at', 'content', 'channel'],
    'push_log' => ['id', 'user_id', 'at', 'channel', 'board', 'kind', 'slot_key', 'content', 'status', 'error'],
    'user_mail_config' => [
        'user_id', 'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_user', 'from_email', 'from_name',
        'secret_enc', 'enabled', 'last_error', 'last_test_at', 'created_at', 'updated_at',
    ],
    'app_settings' => ['k', 'v'],
    'login_attempts' => ['id', 'ip', 'email', 'at'],
    'register_attempts' => ['id', 'ip', 'at'],
    'email_codes' => ['id', 'email', 'purpose', 'code_hash', 'expires_at', 'used_at', 'ip', 'created_at'],
    'password_resets' => ['id', 'user_id', 'token_hash', 'expires_at', 'used_at', 'created_at'],
    'task_logs' => ['id', 'user_id', 'task_id', 'type', 'from_status', 'to_status', 'at'],
];

/** schema_migrations 建表语句（与 db/schema.sql 末尾一致）。 */
function lb_migrate_table_ddl(): string
{
    return "CREATE TABLE IF NOT EXISTS schema_migrations (\n"
        . "  version VARCHAR(64) NOT NULL,\n"
        . "  filename VARCHAR(190) NOT NULL,\n"
        . "  checksum CHAR(64) NOT NULL,\n"
        . "  source VARCHAR(16) NOT NULL DEFAULT 'migration',\n"
        . "  applied_at DATETIME NOT NULL,\n"
        . "  exec_ms INT UNSIGNED NOT NULL DEFAULT 0,\n"
        . "  PRIMARY KEY (filename),\n"
        . "  KEY idx_schema_migrations_version (version)\n"
        . ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
}

function lb_migrate_is_legacy(string $filename): bool
{
    return in_array($filename, LB_MIGRATE_LEGACY_FILES, true);
}

/**
 * SQL 切分器：按 MySQL 语法切出语句列表（不含结尾分号），去掉注释。
 * 支持 -- / # 行注释、/* *\/ 块注释、单/双引号与反引号、反斜杠转义、双写引号、CRLF、尾语句无分号。
 * 不支持且直接拒绝：/*! ... *\/ 条件注释、未闭合引号/块注释。
 *
 * @return string[]
 */
function lb_migrate_split_sql(string $sql): array
{
    $len = strlen($sql);
    $statements = [];
    $buf = '';
    $quote = '';
    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];
        $next = ($i + 1 < $len) ? $sql[$i + 1] : '';

        if ($quote !== '') {
            $buf .= $ch;
            if ($ch === '\\' && $quote !== '`') {
                if ($i + 1 < $len) {
                    $buf .= $sql[$i + 1];
                    $i++;
                }
                continue;
            }
            if ($ch === $quote) {
                if ($next === $quote) {
                    $buf .= $next;
                    $i++;
                    continue;
                }
                $quote = '';
            }
            continue;
        }

        // -- 行注释（MySQL 要求 -- 后跟空白）
        if ($ch === '-' && $next === '-') {
            $third = ($i + 2 < $len) ? $sql[$i + 2] : '';
            if ($third === '' || strpos(" \t\r\n", $third) !== false) {
                $pos = strpos($sql, "\n", $i);
                if ($pos === false) {
                    $i = $len;
                    break;
                }
                $i = $pos;
                $buf .= "\n";
                continue;
            }
        }

        // # 行注释
        if ($ch === '#') {
            $pos = strpos($sql, "\n", $i);
            if ($pos === false) {
                $i = $len;
                break;
            }
            $i = $pos;
            $buf .= "\n";
            continue;
        }

        // /* */ 块注释；/*! 是 MySQL 条件注释，明文拒绝
        if ($ch === '/' && $next === '*') {
            if ($i + 2 < $len && $sql[$i + 2] === '!') {
                throw new LB_MigrateException('存在不支持的 MySQL 条件注释 /*! ... */');
            }
            $end = strpos($sql, '*/', $i + 2);
            if ($end === false) {
                throw new LB_MigrateException('块注释 /* 未闭合');
            }
            $i = $end + 1;
            $buf .= ' ';
            continue;
        }

        if ($ch === "'" || $ch === '"' || $ch === '`') {
            $quote = $ch;
            $buf .= $ch;
            continue;
        }

        if ($ch === ';') {
            $statement = trim($buf);
            if ($statement !== '') {
                $statements[] = $statement;
            }
            $buf = '';
            continue;
        }

        $buf .= $ch;
    }

    if ($quote !== '') {
        throw new LB_MigrateException('字符串或标识符引号未闭合');
    }

    $statement = trim($buf);
    if ($statement !== '') {
        $statements[] = $statement;
    }

    return $statements;
}

/** 把字符串/反引号内容替换为空格，用于关键字检测（防止字符串里的 WHERE/关键字干扰）。 */
function lb_migrate_unquoted_text(string $sql): string
{
    $len = strlen($sql);
    $out = '';
    $quote = '';
    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];
        $next = ($i + 1 < $len) ? $sql[$i + 1] : '';
        if ($quote !== '') {
            if ($ch === '\\' && $quote !== '`') {
                $i++;
                continue;
            }
            if ($ch === $quote) {
                if ($next === $quote) {
                    $i++;
                    continue;
                }
                $quote = '';
                $out .= ' ';
            }
            continue;
        }
        if ($ch === "'" || $ch === '"' || $ch === '`') {
            $quote = $ch;
            $out .= ' ';
            continue;
        }
        $out .= $ch;
    }
    return $out;
}

/** 返回禁止语句的中文原因；允许则返回 null。 */
function lb_migrate_forbidden_reason(string $statement): ?string
{
    if (strpos($statement, '/*!') !== false) {
        return '禁止语句：MySQL 条件注释 /*! ... */';
    }
    $plain = lb_migrate_unquoted_text($statement);
    $u = strtoupper((string)preg_replace('/\s+/', ' ', trim($plain)));

    if (preg_match('/^DELIMITER(?:\s|$)/', $u)) {
        return '禁止语句：DELIMITER（不支持自定义分隔符/存储过程）';
    }
    if (preg_match('/^USE(?:\s|$)/', $u)) {
        return '禁止语句：USE（不得切换数据库）';
    }
    if (preg_match('/\bDROP\s+(?:DATABASE|SCHEMA)\b/', $u)) {
        return '禁止语句：DROP DATABASE/SCHEMA';
    }
    if (preg_match('/\bDROP\s+TABLE\b/', $u)) {
        return '禁止语句：DROP TABLE';
    }
    if (preg_match('/\bTRUNCATE\b/', $u)) {
        return '禁止语句：TRUNCATE';
    }
    if (preg_match('/\b(?:CREATE|ALTER|DROP)\s+(?:DEFINER\s*=\s*\S+\s+)?(?:PROCEDURE|FUNCTION|TRIGGER)\b/', $u)) {
        return '禁止语句：存储过程/函数/触发器';
    }
    if (preg_match('/\bLOAD\s+DATA\b/', $u)) {
        return '禁止语句：LOAD DATA';
    }
    if (preg_match('/\bINTO\s+(?:OUTFILE|DUMPFILE)\b/', $u)) {
        return '禁止语句：INTO OUTFILE/DUMPFILE';
    }
    if (preg_match('/\bDROP\s+COLUMN\b/', $u)) {
        return '禁止语句：DROP COLUMN（须先经裁定批准）';
    }
    if (preg_match('/^(?:UPDATE|DELETE)\b/', $u) && !preg_match('/\bWHERE\b/', $u)) {
        return '禁止语句：UPDATE/DELETE 缺少 WHERE（禁止全表修改/删除）';
    }
    return null;
}

/** 文件名规范校验：通过返回 null，否则返回中文原因。 */
function lb_migrate_filename_error(string $name): ?string
{
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})_([a-z0-9][a-z0-9_]{0,60})\.sql$/', $name, $m)) {
        return '迁移文件名不合规范（要求 YYYY-MM-DD_slug.sql，slug 为小写字母/数字/下划线，最长 61 位）';
    }
    if (!checkdate((int)$m[2], (int)$m[3], (int)$m[1])) {
        return '迁移文件名日期不合法';
    }
    return null;
}

/**
 * 扫描迁移目录顶层 *.sql（非递归，忽略子目录），排除历史 10 个文件并校验文件名，按字典序返回。
 *
 * @return array{migrations: string[], legacy: string[]}
 */
function lb_migrate_list_directory(string $dir): array
{
    if (!is_dir($dir)) {
        throw new LB_MigrateException('迁移目录不存在：' . $dir);
    }
    $items = scandir($dir);
    if ($items === false) {
        throw new LB_MigrateException('无法读取迁移目录：' . $dir);
    }
    $migrations = [];
    $legacy = [];
    foreach ($items as $name) {
        if ($name === '.' || $name === '..') {
            continue;
        }
        $path = $dir . '/' . $name;
        if (is_dir($path)) {
            continue;
        }
        if (substr($name, -4) !== '.sql') {
            continue;
        }
        if (lb_migrate_is_legacy($name)) {
            $legacy[] = $name;
            continue;
        }
        $err = lb_migrate_filename_error($name);
        if ($err !== null) {
            throw new LB_MigrateException($err . '：' . $name);
        }
        $migrations[] = $name;
    }
    sort($migrations, SORT_STRING);
    sort($legacy, SORT_STRING);
    return ['migrations' => array_values($migrations), 'legacy' => array_values($legacy)];
}

/**
 * 读取并校验单个迁移文件（切分 + 禁止语句），返回语句列表。
 *
 * @return string[]
 */
function lb_migrate_parse_file(string $filename, string $sql): array
{
    $err = lb_migrate_filename_error($filename);
    if ($err !== null) {
        throw new LB_MigrateException($err . '：' . $filename);
    }
    try {
        $statements = lb_migrate_split_sql($sql);
    } catch (LB_MigrateException $e) {
        throw new LB_MigrateException('迁移文件 ' . $filename . '：' . $e->getMessage());
    }
    if (!$statements) {
        throw new LB_MigrateException('迁移文件 ' . $filename . ' 没有任何可执行 SQL');
    }
    foreach ($statements as $i => $statement) {
        $reason = lb_migrate_forbidden_reason($statement);
        if ($reason !== null) {
            throw new LB_MigrateException('迁移文件 ' . $filename . ' 第 ' . ($i + 1) . ' 条语句：' . $reason);
        }
    }
    return $statements;
}

/** 校验基线签名，返回缺项中文列表（空数组=齐全）。 */
function lb_migrate_missing_signature(array $schema): array
{
    $missing = [];
    foreach (LB_MIGRATE_SIGNATURE as $table => $cols) {
        if (!array_key_exists($table, $schema)) {
            $missing[] = '缺表：' . $table;
            continue;
        }
        $have = array_map('strval', (array)$schema[$table]);
        foreach ($cols as $col) {
            if (!in_array($col, $have, true)) {
                $missing[] = '缺列：' . $table . '.' . $col;
            }
        }
    }
    return $missing;
}

/** MySQL 结构读取器：SHOW TABLES + SHOW COLUMNS（MySQL 5.7/8.0 通用）。 */
function lb_migrate_mysql_schema(PDO $pdo): array
{
    $out = [];
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    foreach ($tables as $table) {
        $t = (string)$table;
        $cols = [];
        $rows = $pdo->query('SHOW COLUMNS FROM `' . str_replace('`', '``', $t) . '`')->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as $row) {
            $cols[] = (string)($row['Field'] ?? '');
        }
        $out[$t] = $cols;
    }
    return $out;
}

/**
 * 只读探测数据库结构、基线签名与已应用记录（不写库，不建表）。
 * 状态：empty(0 张业务表) / baseline(签名齐全) / partial(其它，含「只剩 schema_migrations」的异常情况)。
 */
function lb_migrate_read_db(PDO $pdo, ?callable $schemaReader = null): array
{
    $reader = $schemaReader ?? 'lb_migrate_mysql_schema';
    $schema = $reader($pdo);
    if (!is_array($schema)) {
        throw new LB_MigrateException('读取数据库结构失败');
    }
    $hasTable = array_key_exists('schema_migrations', $schema);
    $applied = [];
    if ($hasTable) {
        $rows = $pdo->query('SELECT version, filename, checksum, source, applied_at, exec_ms FROM schema_migrations')
            ->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as $row) {
            $applied[(string)$row['filename']] = $row;
        }
    }
    $business = $schema;
    unset($business['schema_migrations']);
    $missing = lb_migrate_missing_signature($business);
    $count = count($business);
    if ($count === 0 && !$applied) {
        $state = 'empty';
    } elseif (!$missing) {
        $state = 'baseline';
    } else {
        $state = 'partial';
    }
    return [
        'state' => $state,
        'business_count' => $count,
        'has_migrations_table' => $hasTable,
        'applied' => $applied,
        'applied_count' => count($applied),
        'baseline_marked' => array_key_exists(LB_MIGRATE_BASELINE_FILENAME, $applied),
        'missing' => $missing,
        'schema' => $schema,
    ];
}

/**
 * 计划阶段（只读）：探测 DB、校验目录/文件名/禁止语句/已应用文件 checksum，产出待执行计划。
 * 任何校验失败在真正执行前抛出 LB_MigrateException（整轮拒跑、零执行）。
 */
function lb_migrate_build_plan(PDO $pdo, string $dir, string $schemaFile, ?callable $schemaReader = null): array
{
    $db = lb_migrate_read_db($pdo, $schemaReader);

    if ($db['state'] === 'partial') {
        throw new LB_MigrateException(
            "数据库结构残缺，拒绝执行迁移（未做任何写入）：\n  - "
            . implode("\n  - ", $db['missing'])
        );
    }

    $list = lb_migrate_list_directory($dir);
    $files = $list['migrations'];

    $meta = [];
    foreach ($files as $filename) {
        $path = $dir . '/' . $filename;
        $sql = file_get_contents($path);
        if ($sql === false) {
            throw new LB_MigrateException('无法读取迁移文件：' . $filename);
        }
        $meta[$filename] = [
            'filename' => $filename,
            'checksum' => hash('sha256', $sql),
            'sql' => $sql,
        ];
    }

    // checksum 校验必须在任何执行之前完成
    foreach ($db['applied'] as $filename => $row) {
        if ($filename === LB_MIGRATE_BASELINE_FILENAME || lb_migrate_is_legacy($filename)) {
            continue;
        }
        if (!isset($meta[$filename])) {
            throw new LB_MigrateException('已应用的迁移文件不存在：' . $filename);
        }
        $expected = (string)($row['checksum'] ?? '');
        $actual = $meta[$filename]['checksum'];
        if (!hash_equals($expected, $actual)) {
            throw new LB_MigrateException(
                '已应用迁移文件被修改：' . $filename . '（期望 ' . $expected . '，实际 ' . $actual . '）'
            );
        }
    }

    $pending = [];
    foreach ($files as $filename) {
        if (isset($db['applied'][$filename])) {
            continue;
        }
        $statements = lb_migrate_parse_file($filename, $meta[$filename]['sql']);
        $pending[] = [
            'filename' => $filename,
            'version' => substr($filename, 0, -4),
            'checksum' => $meta[$filename]['checksum'],
            'statements' => $statements,
        ];
    }

    $schemaStatements = [];
    $schemaChecksum = '';
    $baselineNeeded = !$db['baseline_marked'];
    if ($db['state'] === 'empty' || $baselineNeeded) {
        $schemaSql = file_get_contents($schemaFile);
        if ($schemaSql === false) {
            throw new LB_MigrateException('无法读取基线文件：' . $schemaFile);
        }
        $schemaChecksum = hash('sha256', $schemaSql);
        if ($db['state'] === 'empty') {
            try {
                $schemaStatements = lb_migrate_split_sql($schemaSql);
            } catch (LB_MigrateException $e) {
                throw new LB_MigrateException('基线文件 db/schema.sql：' . $e->getMessage());
            }
            if (!$schemaStatements) {
                throw new LB_MigrateException('基线文件 db/schema.sql 没有任何可执行 SQL');
            }
            foreach ($schemaStatements as $i => $statement) {
                $reason = lb_migrate_forbidden_reason($statement);
                if ($reason !== null) {
                    throw new LB_MigrateException('基线文件 db/schema.sql 第 ' . ($i + 1) . ' 条语句：' . $reason);
                }
            }
        }
    }

    return [
        'state' => $db['state'],
        'db' => $db,
        'baseline_marked' => $db['baseline_marked'],
        'baseline_needed' => $baselineNeeded,
        'baseline_checksum' => $schemaChecksum,
        'baseline_version' => LB_MIGRATE_BASELINE_VERSION,
        'schema_statements' => $schemaStatements,
        'schema_statement_count' => count($schemaStatements),
        'pending' => $pending,
        'legacy_present' => $list['legacy'],
        'applied_count' => $db['applied_count'],
    ];
}

function lb_migrate_ensure_table(PDO $pdo, ?string $ddl = null): void
{
    $pdo->exec($ddl ?? lb_migrate_table_ddl());
}

function lb_migrate_insert_baseline(PDO $pdo, string $checksum): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO schema_migrations (version, filename, checksum, source, applied_at, exec_ms) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        LB_MIGRATE_BASELINE_VERSION,
        LB_MIGRATE_BASELINE_FILENAME,
        $checksum,
        'baseline',
        date('Y-m-d H:i:s'),
        0,
    ]);
}

/**
 * 执行计划（up）：空库初始化 + 基线打标 + 待应用增量。
 * 注意：MySQL DDL 隐式提交，失败即停；失败文件不写 applied，重跑会从该文件头重试。
 *
 * @param array{ensure_ddl?: string} $opts
 * @return array{initialized: bool, baseline_marked: bool, applied: string[]}
 */
function lb_migrate_apply(PDO $pdo, array $plan, array $opts = []): array
{
    $ensureDdl = $opts['ensure_ddl'] ?? null;
    $summary = ['initialized' => false, 'baseline_marked' => false, 'applied' => []];

    if ($plan['state'] === 'empty') {
        foreach ($plan['schema_statements'] as $i => $statement) {
            try {
                $pdo->exec($statement);
            } catch (Throwable $e) {
                throw new LB_MigrateException(
                    '初始化 db/schema.sql 第 ' . ($i + 1) . ' 条语句失败：' . $e->getMessage()
                );
            }
        }
        $summary['initialized'] = true;
    }

    if ($plan['baseline_needed']) {
        try {
            lb_migrate_ensure_table($pdo, $ensureDdl);
            lb_migrate_insert_baseline($pdo, (string)$plan['baseline_checksum']);
        } catch (Throwable $e) {
            throw new LB_MigrateException('写入基线标记失败：' . $e->getMessage());
        }
        $summary['baseline_marked'] = true;
    }

    foreach ($plan['pending'] as $file) {
        $started = hrtime(true);
        foreach ($file['statements'] as $i => $statement) {
            try {
                $pdo->exec($statement);
            } catch (Throwable $e) {
                throw new LB_MigrateException(
                    '执行迁移失败：' . $file['filename'] . ' 第 ' . ($i + 1) . ' 条语句：' . $e->getMessage()
                );
            }
        }
        $execMs = (int)round((hrtime(true) - $started) / 1000000);
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO schema_migrations (version, filename, checksum, source, applied_at, exec_ms) VALUES (?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $file['version'],
                $file['filename'],
                $file['checksum'],
                'migration',
                date('Y-m-d H:i:s'),
                $execMs,
            ]);
        } catch (Throwable $e) {
            throw new LB_MigrateException(
                '写入迁移记录失败：' . $file['filename'] . '：' . $e->getMessage()
            );
        }
        $summary['applied'][] = $file['filename'];
    }

    return $summary;
}

/**
 * --baseline：仅给签名齐全的库写基线标记，不执行增量。
 * 返回 true=本次写入了基线行；false=已存在或无需动作。
 *
 * @param array{ensure_ddl?: string} $opts
 */
function lb_migrate_apply_baseline_only(PDO $pdo, array $plan, array $opts = []): bool
{
    if ($plan['state'] === 'empty') {
        throw new LB_MigrateException('空库不能只打基线：请运行 php tools/migrate.php 按 db/schema.sql 初始化');
    }
    if ($plan['baseline_marked']) {
        return false;
    }
    try {
        lb_migrate_ensure_table($pdo, $opts['ensure_ddl'] ?? null);
        lb_migrate_insert_baseline($pdo, (string)$plan['baseline_checksum']);
    } catch (Throwable $e) {
        throw new LB_MigrateException('写入基线标记失败：' . $e->getMessage());
    }
    return true;
}

/**
 * 只读状态收集（--status）：不建表、不写入；目录/校验问题记入 dir_error 等字段，不抛异常。
 */
function lb_migrate_collect_status(PDO $pdo, string $dir, string $schemaFile, ?callable $schemaReader = null): array
{
    $db = lb_migrate_read_db($pdo, $schemaReader);
    $result = [
        'db' => $db,
        'migrations' => [],
        'legacy_present' => [],
        'pending' => [],
        'dir_error' => null,
        'missing_applied_files' => [],
        'checksum_mismatches' => [],
    ];
    try {
        $list = lb_migrate_list_directory($dir);
    } catch (LB_MigrateException $e) {
        $result['dir_error'] = $e->getMessage();
        return $result;
    }
    $result['migrations'] = $list['migrations'];
    $result['legacy_present'] = $list['legacy'];
    foreach ($list['migrations'] as $filename) {
        if (!isset($db['applied'][$filename])) {
            $result['pending'][] = $filename;
            continue;
        }
        $sql = file_get_contents($dir . '/' . $filename);
        if ($sql === false) {
            $result['missing_applied_files'][] = $filename;
            continue;
        }
        $sum = hash('sha256', $sql);
        $expected = (string)($db['applied'][$filename]['checksum'] ?? '');
        if (!hash_equals($expected, $sum)) {
            $result['checksum_mismatches'][] = $filename;
        }
    }
    foreach ($db['applied'] as $filename => $row) {
        if ($filename === LB_MIGRATE_BASELINE_FILENAME || lb_migrate_is_legacy($filename)) {
            continue;
        }
        if (!in_array($filename, $list['migrations'], true)) {
            $result['missing_applied_files'][] = $filename;
        }
    }
    return $result;
}

/** 命令行参数解析（纯函数）：up / status / dry-run / baseline / help；互斥或未知参数抛 LB_MigrateUsageException。 */
function lb_migrate_parse_args(array $argv): array
{
    $args = array_slice($argv, 1);
    if ($args === []) {
        return ['command' => 'up'];
    }
    if (count($args) === 1) {
        if ($args[0] === '--help' || $args[0] === '-h') {
            return ['command' => 'help'];
        }
        if ($args[0] === '--status') {
            return ['command' => 'status'];
        }
        if ($args[0] === '--dry-run') {
            return ['command' => 'dry-run'];
        }
        if ($args[0] === '--baseline') {
            return ['command' => 'baseline'];
        }
    }
    throw new LB_MigrateUsageException('参数不合法：' . implode(' ', $args));
}

function lb_migrate_usage_text(): string
{
    return "用法：php tools/migrate.php [选项]\n"
        . "\n"
        . "  （无参数）    初始化空库 / 自动打基线 / 执行待应用增量\n"
        . "  --status      只读查看数据库状态、已应用与待应用迁移\n"
        . "  --dry-run     只读预览将执行的语句摘要（不写库、不建表）\n"
        . "  --baseline    仅给签名齐全的基线库写基线标记（不执行增量）\n"
        . "  --help        显示本帮助\n"
        . "\n"
        . "退出码：0 成功/无待办；1 执行或校验失败（含连接失败）；2 用法错误。\n";
}

/** api/config.php 缺失时在 lb_db() 之前给中文提示；存在返回 null。 */
function lb_migrate_config_missing_message(string $configFile): ?string
{
    if (is_file($configFile)) {
        return null;
    }
    return '未找到 api/config.php，请先完成安装或恢复配置文件。';
}

/** 连接失败统一中文提示：只含 host/库名，不回显 PDO 原始消息/DSN/用户名/密码。 */
function lb_migrate_connection_error(array $db): string
{
    $host = (string)($db['host'] ?? '');
    $name = (string)($db['name'] ?? '');
    return '连接数据库失败（host: ' . $host . '，数据库: ' . $name . '）：请检查 api/config.php 的 db 配置。';
}

/** 错误文本脱敏：抹掉配置里的密码与用户名，并兜底 password=xxx 形式。 */
function lb_migrate_sanitize_text(string $text, array $db): string
{
    $secrets = [];
    foreach (['pass', 'user'] as $key) {
        $v = isset($db[$key]) ? (string)$db[$key] : '';
        if ($v !== '') {
            $secrets[] = $v;
        }
    }
    usort($secrets, static function (string $a, string $b): int {
        return strlen($b) <=> strlen($a);
    });
    foreach ($secrets as $secret) {
        $text = str_replace($secret, '***', $text);
    }
    $text = (string)preg_replace('/password\s*=\s*\S+/i', 'password=***', $text);
    return $text;
}

/** 锁名：lifeboard_migrate_<库名>，超过 64 字符截断。 */
function lb_migrate_lock_name(string $dbName): string
{
    $name = LB_MIGRATE_LOCK_PREFIX . $dbName;
    if (strlen($name) > 64) {
        $name = substr($name, 0, 64);
    }
    return $name;
}

/** 获取迁移锁（MySQL GET_LOCK）；超时/失败抛中文异常。返回实际锁名供释放。 */
function lb_migrate_lock(PDO $pdo, string $dbName, int $timeout = 10): string
{
    $name = lb_migrate_lock_name($dbName);
    $stmt = $pdo->prepare('SELECT GET_LOCK(?, ?)');
    $stmt->execute([$name, $timeout]);
    $got = $stmt->fetchColumn();
    if ((string)$got !== '1') {
        throw new LB_MigrateException('另一个迁移进程正在运行，请稍后重试');
    }
    return $name;
}

function lb_migrate_unlock(PDO $pdo, string $name): void
{
    $stmt = $pdo->prepare('SELECT RELEASE_LOCK(?)');
    $stmt->execute([$name]);
}

/** --status 文本输出（中文，UTF-8）。 */
function lb_migrate_format_status(array $status): string
{
    $db = $status['db'];
    $lines = [];
    if ($db['state'] === 'empty') {
        $lines[] = '数据库状态：空库（0 张业务表）';
        $lines[] = '基线标记：不适用（空库，运行 php tools/migrate.php 将按 db/schema.sql 初始化）';
    } elseif ($db['state'] === 'baseline') {
        $lines[] = '数据库状态：基线库（12 张业务表 / 82 列签名齐全）';
    } else {
        $lines[] = '数据库状态：残缺库（缺 ' . count($db['missing']) . ' 项，up / --dry-run 会拒绝执行）';
        foreach ($db['missing'] as $m) {
            $lines[] = '  - ' . $m;
        }
        $lines[] = '基线标记：' . ($db['baseline_marked'] ? '已打标' : '未打标（残缺库不自动打标）');
    }

    if ($db['state'] !== 'empty' && $db['baseline_marked']) {
        $row = $db['applied'][LB_MIGRATE_BASELINE_FILENAME];
        $lines[] = '基线标记：' . (string)$row['version'] . ' / ' . (string)$row['filename']
            . ' / ' . (string)$row['applied_at'] . ' / 校验 ' . substr((string)$row['checksum'], 0, 12);
    } elseif ($db['state'] === 'baseline') {
        $lines[] = '基线标记：未打标（运行 php tools/migrate.php 或 --baseline 自动补标）';
    }

    $appliedList = [];
    foreach ($db['applied'] as $filename => $row) {
        if ($filename === LB_MIGRATE_BASELINE_FILENAME) {
            continue;
        }
        $appliedList[] = '  - ' . $filename . ' | ' . (string)$row['version'] . ' | ' . (string)$row['source']
            . ' | ' . (string)$row['applied_at'] . ' | ' . substr((string)$row['checksum'], 0, 12);
    }
    $lines[] = '已应用迁移：' . count($appliedList) . ' 条';
    foreach ($appliedList as $l) {
        $lines[] = $l;
    }

    if ($status['dir_error'] !== null) {
        $lines[] = '待应用迁移：无法读取（' . $status['dir_error'] . '）';
    } else {
        $lines[] = '待应用迁移：' . count($status['pending']) . ' 条';
        foreach ($status['pending'] as $f) {
            $lines[] = '  - ' . $f;
        }
    }

    foreach ($status['checksum_mismatches'] as $f) {
        $lines[] = '警告：已应用迁移文件被修改：' . $f;
    }
    foreach ($status['missing_applied_files'] as $f) {
        $lines[] = '警告：已应用的迁移文件不存在：' . $f;
    }

    $lines[] = '历史迁移（已包含于基线，不重放）：' . count(LB_MIGRATE_LEGACY_FILES) . ' 个（当前目录存在 '
        . count($status['legacy_present']) . ' 个）';
    return implode("\n", $lines) . "\n";
}

/** --dry-run / up 的计划摘要文本。 */
function lb_migrate_format_plan(array $plan, bool $dryRun = true): string
{
    $lines = [];
    if ($dryRun) {
        $lines[] = '模式：--dry-run（只读预览，不写库、不建表）';
    }
    if ($plan['state'] === 'empty') {
        $lines[] = '数据库状态：空库';
        $lines[] = '将执行：db/schema.sql（' . $plan['schema_statement_count'] . ' 条语句，建 13 张表）';
    } else {
        $lines[] = '数据库状态：基线库';
    }
    if ($plan['baseline_needed']) {
        $lines[] = '将写入基线标记：' . $plan['baseline_version']
            . '（schema.sql 校验 ' . substr((string)$plan['baseline_checksum'], 0, 12) . '）';
    } else {
        $lines[] = '基线标记：已存在（无需写入）';
    }
    $lines[] = '待应用迁移：' . count($plan['pending']) . ' 个';
    foreach ($plan['pending'] as $i => $file) {
        $lines[] = '  ' . ($i + 1) . '. ' . $file['filename'] . '（' . count($file['statements'])
            . ' 条语句，校验 ' . substr($file['checksum'], 0, 12) . '）';
    }
    if ($plan['state'] === 'baseline' && !$plan['baseline_needed'] && !$plan['pending']) {
        $lines[] = '无待办：基线已打标，无待应用迁移。';
    } elseif ($dryRun) {
        $lines[] = '本次不会写入数据库。';
    }
    return implode("\n", $lines) . "\n";
}
