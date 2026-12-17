<?php
/**
 * 数据库迁移机制单测（不连真实 MySQL：SQLite 内存 + 可注入读结构闭包 + 日志 PDO）。
 * 覆盖：切分器、文件名/目录/历史清单、禁止语句、基线签名与状态机、空库初始化、
 *       增量/幂等/checksum/失败即停、--dry-run/--status/--baseline 只读语义、锁、脱敏、CLI 静态断言。
 * 运行：php e2e/test-migrate.php
 */
declare(strict_types=1);

define('LIFEBOARD_API', 1);

require __DIR__ . '/../tools/migrate_lib.php';

$ROOT = dirname(__DIR__);
$tmpRoot = sys_get_temp_dir() . '/lb_migrate_test_' . bin2hex(random_bytes(6));
if (!mkdir($tmpRoot, 0777, true) && !is_dir($tmpRoot)) {
    fwrite(STDERR, "无法创建临时目录\n");
    exit(1);
}

$pass = 0;
$fail = 0;
$fails = [];

function chk(string $name, bool $cond, string $detail = ''): void
{
    global $pass, $fail, $fails;
    if ($cond) {
        $pass++;
        echo "  \u{2713} " . $name . "\n";
    } else {
        $fail++;
        $fails[] = $name . ($detail !== '' ? '  << ' . $detail : '');
        echo "  \u{2717} " . $name . ($detail !== '' ? '  << ' . $detail : '') . "\n";
    }
}

function section(string $title): void
{
    echo "\n== " . $title . " ==\n";
}

function expect_throw(callable $fn, string $needle, string $label): void
{
    try {
        $fn();
        chk($label, false, '未抛出异常');
    } catch (Throwable $e) {
        $msg = $e->getMessage();
        chk($label, strpos($msg, $needle) !== false, '实际：' . $msg);
    }
}

class LoggingPdo extends PDO
{
    public array $log = [];

    public function __construct()
    {
        parent::__construct('sqlite::memory:');
        $this->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    }

    public function exec(string $statement): int|false
    {
        $this->log[] = $statement;
        return parent::exec($statement);
    }

    public function query(string $query, ?int $fetchMode = null, mixed ...$fetchModeArgs): PDOStatement|false
    {
        $this->log[] = $query;
        return $fetchMode === null ? parent::query($query) : parent::query($query, $fetchMode, ...$fetchModeArgs);
    }

    public function prepare(string $query, array $options = []): PDOStatement|false
    {
        $this->log[] = $query;
        return parent::prepare($query, $options);
    }
}

function sqlite_migrations_table_ddl(): string
{
    return "CREATE TABLE IF NOT EXISTS schema_migrations (\n"
        . "  version TEXT NOT NULL,\n"
        . "  filename TEXT NOT NULL PRIMARY KEY,\n"
        . "  checksum TEXT NOT NULL,\n"
        . "  source TEXT NOT NULL DEFAULT 'migration',\n"
        . "  applied_at TEXT NOT NULL,\n"
        . "  exec_ms INTEGER NOT NULL DEFAULT 0\n"
        . ")";
}

function sqlite_ddl_for_tables(array $skipTables = [], array $skipCols = [], bool $withMigrationsTable = false): string
{
    $stmts = [];
    foreach (LB_MIGRATE_SIGNATURE as $table => $cols) {
        if (in_array($table, $skipTables, true)) {
            continue;
        }
        $defs = [];
        foreach ($cols as $col) {
            if (in_array($table . '.' . $col, $skipCols, true)) {
                continue;
            }
            $defs[] = '"' . $col . '" TEXT';
        }
        if (!$defs) {
            $defs[] = '"__placeholder" TEXT';
        }
        $stmts[] = 'CREATE TABLE IF NOT EXISTS "' . $table . '" (' . implode(', ', $defs) . ')';
    }
    if ($withMigrationsTable) {
        $stmts[] = sqlite_migrations_table_ddl();
    }
    return implode(";\n", $stmts) . ";\n";
}

function create_sqlite_tables(PDO $pdo, array $skipTables = [], array $skipCols = [], bool $withMigrations = false): void
{
    foreach (lb_migrate_split_sql(sqlite_ddl_for_tables($skipTables, $skipCols, $withMigrations)) as $stmt) {
        $pdo->exec($stmt);
    }
}

function sqlite_pdo(): LoggingPdo
{
    return new LoggingPdo();
}

function sqlite_schema(PDO $pdo): array
{
    $tables = $pdo->query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    )->fetchAll(PDO::FETCH_COLUMN);
    $out = [];
    foreach ($tables as $t) {
        $cols = [];
        $rows = $pdo->query('PRAGMA table_info("' . str_replace('"', '""', (string)$t) . '")')->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as $row) {
            $cols[] = (string)$row['name'];
        }
        $out[(string)$t] = $cols;
    }
    return $out;
}

function sqlite_reader(): Closure
{
    return static function (PDO $pdo): array {
        return sqlite_schema($pdo);
    };
}

function table_names(PDO $pdo): array
{
    return array_map('strval', $pdo->query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    )->fetchAll(PDO::FETCH_COLUMN));
}

function applied_count(PDO $pdo): int
{
    if (!in_array('schema_migrations', table_names($pdo), true)) {
        return -1;
    }
    return (int)$pdo->query('SELECT COUNT(*) FROM schema_migrations')->fetchColumn();
}

function total_changes(PDO $pdo): int
{
    return (int)$pdo->query('SELECT total_changes()')->fetchColumn();
}

function non_read_sql(array $log): array
{
    $out = [];
    foreach ($log as $sql) {
        if (preg_match('/^\s*(SELECT|PRAGMA)\b/i', (string)$sql)) {
            continue;
        }
        $out[] = (string)$sql;
    }
    return $out;
}

function baseline_db(string $schemaFile): LoggingPdo
{
    $pdo = sqlite_pdo();
    create_sqlite_tables($pdo, [], [], true);
    $stmt = $pdo->prepare(
        'INSERT INTO schema_migrations (version, filename, checksum, source, applied_at, exec_ms) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        '0000_baseline',
        '__baseline__',
        hash('sha256', is_file($schemaFile) ? (string)file_get_contents($schemaFile) : ''),
        'baseline',
        '2026-12-17 13:00:00',
        0,
    ]);
    $pdo->log = [];
    return $pdo;
}

register_shutdown_function(static function () use ($tmpRoot): void {
    $walk = static function (string $dir) use (&$walk): void {
        if (!is_dir($dir)) {
            return;
        }
        foreach (scandir($dir) ?: [] as $f) {
            if ($f === '.' || $f === '..') {
                continue;
            }
            $p = $dir . '/' . $f;
            if (is_dir($p)) {
                $walk($p);
            } else {
                @unlink($p);
            }
        }
        @rmdir($dir);
    };
    $walk($tmpRoot);
});

/* ------------------------------------------------------------------ 1 */
section('1. SQL 切分器');

$s = lb_migrate_split_sql("-- foo; bar\nSELECT 1;\nSELECT 2;");
chk('行注释中的分号不切语句（2 条）', $s === ['SELECT 1', 'SELECT 2'], json_encode($s, JSON_UNESCAPED_UNICODE));

$s = lb_migrate_split_sql("/* a; b; */\nSELECT 3;");
chk('块注释中的分号不切语句', $s === ['SELECT 3'], json_encode($s));

$s = lb_migrate_split_sql("SELECT 'a;b';\nSELECT 2;");
chk('单引号字符串内分号不切', $s === ["SELECT 'a;b'", 'SELECT 2'], json_encode($s));

$s = lb_migrate_split_sql("SELECT \"a;b\";");
chk('双引号字符串内分号不切', $s === ['SELECT "a;b"'], json_encode($s));

$s = lb_migrate_split_sql("SELECT 'it\\'s;ok';");
chk('反斜杠转义引号不误切', $s === ["SELECT 'it\\'s;ok'"], json_encode($s));

$s = lb_migrate_split_sql("SELECT 'it''s;ok';");
chk('双写引号转义不误切', $s === ["SELECT 'it''s;ok'"], json_encode($s));

$s = lb_migrate_split_sql('SELECT `a;b` FROM t;');
chk('反引号标识符内分号不切', $s === ['SELECT `a;b` FROM t'], json_encode($s));

$s = lb_migrate_split_sql("SELECT 1;\r\nSELECT 2\r\n");
chk('CRLF + 尾语句无分号', $s === ['SELECT 1', 'SELECT 2'], json_encode($s));

$s = lb_migrate_split_sql(";;; -- only comment;\n ; ");
chk('空语句与纯注释被丢弃', $s === [], json_encode($s));

$s = lb_migrate_split_sql("# hash; comment\nSELECT 4;");
chk('# 行注释分号不切', $s === ['SELECT 4'], json_encode($s));

expect_throw(static function (): void {
    lb_migrate_split_sql('/*!50000 SELECT 1 */ SELECT 2;');
}, '条件注释', '/*! 条件注释直接拒绝');
expect_throw(static function (): void {
    lb_migrate_split_sql("SELECT 'unterminated;");
}, '引号未闭合', '未闭合引号拒绝');
expect_throw(static function (): void {
    lb_migrate_split_sql('/* never closed');
}, '未闭合', '未闭合块注释拒绝');

$schemaSql = (string)file_get_contents($ROOT . '/db/schema.sql');
$s = lb_migrate_split_sql($schemaSql);
$allCreate = count($s) === 13;
foreach ($s as $stmt) {
    if (strpos($stmt, 'CREATE TABLE IF NOT EXISTS ') !== 0) {
        $allCreate = false;
        break;
    }
}
chk('真实 db/schema.sql 新切分器切出 13 条且均为 CREATE TABLE IF NOT EXISTS', $allCreate, '实际 ' . count($s));

$naive = preg_replace('/^\s*--.*$/m', '', $schemaSql);
$naive = preg_replace('#/\*.*?\*/#s', '', (string)$naive);
$parts = array_values(array_filter(array_map('trim', explode(';', (string)$naive)), static function (string $x): bool {
    return $x !== '';
}));
chk(
    '安装器算法对 schema.sql 仍切出 13 条（第 13 条为 schema_migrations）',
    count($parts) === 13 && strpos($parts[12], 'CREATE TABLE IF NOT EXISTS schema_migrations') === 0,
    '实际 ' . count($parts)
);

$ddl = trim(lb_migrate_table_ddl());
chk('migrate_lib 建表 DDL 与 schema.sql 中 DDL 一致', strpos($schemaSql, $ddl) !== false);

/* ------------------------------------------------------------------ 2 */
section('2. 文件名 / 目录 / 历史清单');

chk('合法文件名通过', lb_migrate_filename_error('2026-12-18_add_notify_x.sql') === null);
chk(
    '同日多文件允许（仅文件名层面）',
    lb_migrate_filename_error('2026-12-18_a.sql') === null && lb_migrate_filename_error('2026-12-18_b.sql') === null
);
chk(
    '历史 10 个常量恰好 10 个且全部符合规范正则',
    count(LB_MIGRATE_LEGACY_FILES) === 10
    && count(array_unique(LB_MIGRATE_LEGACY_FILES)) === 10
    && count(array_filter(LB_MIGRATE_LEGACY_FILES, static function (string $f): bool {
        return lb_migrate_filename_error($f) === null;
    })) === 10
);

foreach ([
    'no_date.sql',
    '2026-12-18_Upper.sql',
    '2026-12-18_bad-name.sql',
    '2026-12-18_.sql',
    '2026-12-1_short.sql',
    '2026-13-01_badmonth.sql',
    '2026-02-30_badday.sql',
    '2026-12-18_ok.txt',
    str_repeat('a', 62) . '2026-12-18_x.sql',
] as $bad) {
    chk('非法文件名拒绝：' . substr($bad, 0, 40), lb_migrate_filename_error($bad) !== null);
}

$d2 = $tmpRoot . '/dir2';
mkdir($d2);
mkdir($d2 . '/legacy');
file_put_contents($d2 . '/README.md', 'ignored');
file_put_contents($d2 . '/2026-12-20_b.sql', 'SELECT 2;');
file_put_contents($d2 . '/2026-12-20_a.sql', 'SELECT 1;');
file_put_contents($d2 . '/legacy/2026-12-21_old.sql', 'SELECT 99;');
file_put_contents($d2 . '/' . LB_MIGRATE_LEGACY_FILES[0], 'SELECT 0;');
$list = lb_migrate_list_directory($d2);
chk(
    '目录扫描：非 .sql 与子目录忽略、历史文件排除、同日按字典序',
    $list['migrations'] === ['2026-12-20_a.sql', '2026-12-20_b.sql']
    && $list['legacy'] === [LB_MIGRATE_LEGACY_FILES[0]],
    json_encode($list, JSON_UNESCAPED_UNICODE)
);

$dBadName = $tmpRoot . '/dir_badname';
mkdir($dBadName);
file_put_contents($dBadName . '/bad.sql', 'SELECT 1;');
expect_throw(static function () use ($dBadName): void {
    lb_migrate_list_directory($dBadName);
}, 'bad.sql', '顶层非法 .sql 拒跑并报文件名');

/* ------------------------------------------------------------------ 3 */
section('3. 禁止语句清单');

$forbidden = [
    'DROP DATABASE x' => 'DROP DATABASE',
    'DROP SCHEMA x' => 'DROP DATABASE/SCHEMA',
    'DROP TABLE users' => 'DROP TABLE',
    'TRUNCATE TABLE users' => 'TRUNCATE',
    'DELIMITER $$' => 'DELIMITER',
    'USE other_db' => 'USE',
    'CREATE PROCEDURE p() BEGIN SELECT 1; END' => '存储过程',
    'CREATE FUNCTION f() RETURNS INT RETURN 1' => '存储过程',
    'CREATE TRIGGER trg BEFORE INSERT ON users FOR EACH ROW SET @x=1' => '存储过程',
    "LOAD DATA INFILE '/tmp/x' INTO TABLE users" => 'LOAD DATA',
    "SELECT * INTO OUTFILE '/tmp/x' FROM users" => 'OUTFILE',
    "SELECT * INTO DUMPFILE '/tmp/x' FROM users" => 'DUMPFILE',
    'ALTER TABLE users DROP COLUMN session_epoch' => 'DROP COLUMN',
    "UPDATE users SET status='disabled'" => '缺少 WHERE',
    'DELETE FROM users' => '缺少 WHERE',
    "UPDATE users SET status='WHERE'" => '缺少 WHERE',
    '/*!50000 DROP TABLE users */' => '条件注释',
];
foreach ($forbidden as $sql => $needle) {
    $reason = lb_migrate_forbidden_reason($sql);
    chk(
        '禁止：' . substr($sql, 0, 44),
        $reason !== null && strpos($reason, $needle) !== false,
        'reason=' . (string)$reason
    );
}

foreach ([
    'CREATE TABLE IF NOT EXISTS t (a INT)',
    'ALTER TABLE t ADD COLUMN b INT',
    'ALTER TABLE t ADD UNIQUE KEY u (b)',
    'INSERT INTO t (a) VALUES (1)',
    "INSERT INTO t (a) VALUES ('DROP TABLE users')",
    'UPDATE t SET a=1 WHERE id=2',
    'DELETE FROM t WHERE id=2',
] as $allowedSql) {
    $reason = lb_migrate_forbidden_reason($allowedSql);
    chk('允许：' . substr($allowedSql, 0, 44), $reason === null, 'reason=' . (string)$reason);
}

$err = null;
try {
    lb_migrate_parse_file('2026-12-18_bad.sql', "CREATE TABLE ok (a INT);\nDROP TABLE users;");
} catch (Throwable $e) {
    $err = $e->getMessage();
}
chk(
    'parse_file 报「文件名 + 第 2 条语句 + 禁止原因」',
    $err !== null
    && strpos($err, '2026-12-18_bad.sql') !== false
    && strpos($err, '第 2 条语句') !== false
    && strpos($err, '禁止语句：DROP TABLE') !== false,
    (string)$err
);

/* ------------------------------------------------------------------ 4 */
section('4. 基线签名 / 状态机（只读探测、残缺库零写入、空库初始化）');

$schemaFixture = $tmpRoot . '/schema_fixture.sql';
file_put_contents($schemaFixture, sqlite_ddl_for_tables([], [], false));
$emptyDir = $tmpRoot . '/dir_empty';
mkdir($emptyDir);

$p0 = sqlite_pdo();
$r = lb_migrate_read_db($p0, sqlite_reader());
chk('空库（0 表）判为 empty', $r['state'] === 'empty' && $r['business_count'] === 0 && !$r['baseline_marked']);

$p1 = sqlite_pdo();
$p1->exec(sqlite_migrations_table_ddl());
$r = lb_migrate_read_db($p1, sqlite_reader());
chk('只有 schema_migrations（0 行）仍判为 empty', $r['state'] === 'empty' && $r['has_migrations_table'] === true);

$p2 = sqlite_pdo();
create_sqlite_tables($p2, [], [], false);
$r = lb_migrate_read_db($p2, sqlite_reader());
chk(
    '12 表 82 列齐全判 baseline（schema_migrations 表未建也成立）',
    $r['state'] === 'baseline' && $r['missing'] === [] && $r['baseline_marked'] === false && !$r['has_migrations_table']
);

$p3 = sqlite_pdo();
create_sqlite_tables($p3, ['task_logs'], [], false);
$r = lb_migrate_read_db($p3, sqlite_reader());
chk(
    '缺 1 表判 partial 并列出缺表',
    $r['state'] === 'partial' && in_array('缺表：task_logs', $r['missing'], true),
    json_encode($r['missing'], JSON_UNESCAPED_UNICODE)
);

$p4 = sqlite_pdo();
create_sqlite_tables($p4, [], ['users.session_epoch'], false);
$r = lb_migrate_read_db($p4, sqlite_reader());
chk(
    '缺 users.session_epoch 判 partial 并列出缺列（不误报缺表）',
    $r['state'] === 'partial'
    && in_array('缺列：users.session_epoch', $r['missing'], true)
    && !in_array('缺表：users', $r['missing'], true),
    json_encode($r['missing'], JSON_UNESCAPED_UNICODE)
);

$p5 = sqlite_pdo();
create_sqlite_tables($p5, ['task_logs'], [], false);
$p5->exec("INSERT INTO app_settings (k, v) VALUES ('notify_secret_qq', 'sentinel')");
$p5->exec("INSERT INTO boards (user_id, data) VALUES (1, '{\"repeatGenAt\":123}')");
$beforeNames5 = table_names($p5);
$beforeChanges5 = total_changes($p5);
$err = null;
try {
    lb_migrate_build_plan($p5, $emptyDir, $ROOT . '/db/schema.sql', sqlite_reader());
} catch (Throwable $e) {
    $err = $e->getMessage();
}
chk(
    '残缺库 build_plan 拒绝并中文列出缺项',
    $err !== null && strpos($err, '数据库结构残缺') !== false && strpos($err, '缺表：task_logs') !== false,
    (string)$err
);
chk(
    '残缺库拒绝时零写入（不建 schema_migrations、无行变更、哨兵不变）',
    table_names($p5) === $beforeNames5
    && !in_array('schema_migrations', table_names($p5), true)
    && total_changes($p5) === $beforeChanges5
    && $p5->query("SELECT v FROM app_settings WHERE k='notify_secret_qq'")->fetchColumn() === 'sentinel'
    && $p5->query('SELECT data FROM boards WHERE user_id=1')->fetchColumn() === '{"repeatGenAt":123}'
);

$p5->log = [];
$st5 = lb_migrate_collect_status($p5, $emptyDir, $ROOT . '/db/schema.sql', sqlite_reader());
chk(
    'status 对残缺库返回 partial + 缺项且零写入',
    $st5['db']['state'] === 'partial'
    && in_array('缺表：task_logs', $st5['db']['missing'], true)
    && non_read_sql($p5->log) === []
    && total_changes($p5) === $beforeChanges5
    && table_names($p5) === $beforeNames5
);
$txt5 = lb_migrate_format_status($st5);
chk('status 文本标明残缺库并列缺项', strpos($txt5, '残缺库') !== false && strpos($txt5, '缺表：task_logs') !== false);

// 基线库自动补基线行（模拟旧库/安装器建好 12 表但无记录）
$p6 = sqlite_pdo();
create_sqlite_tables($p6, [], [], false);
$p6->exec("INSERT INTO app_settings (k, v) VALUES ('notify_secret_qq', 'sentinel-secret')");
$p6->exec("INSERT INTO boards (user_id, data) VALUES (1, '{\"repeatGenAt\":987}')");
$p6->log = [];
$plan6 = lb_migrate_build_plan($p6, $emptyDir, $schemaFixture, sqlite_reader());
chk(
    '基线库计划：baseline_needed=true、pending=0、不重建表',
    $plan6['state'] === 'baseline'
    && $plan6['baseline_needed'] === true
    && $plan6['pending'] === []
    && $plan6['schema_statement_count'] === 0
);
$p6->log = [];
$summary6 = lb_migrate_apply($p6, $plan6, ['ensure_ddl' => sqlite_migrations_table_ddl()]);
$log6 = $p6->log;
$rows6 = $p6->query('SELECT * FROM schema_migrations')->fetchAll(PDO::FETCH_ASSOC);
chk(
    '基线打标写入 1 行 baseline（字段/校验/时间格式）',
    count($rows6) === 1
    && $summary6['baseline_marked'] === true
    && $summary6['initialized'] === false
    && $rows6[0]['version'] === '0000_baseline'
    && $rows6[0]['filename'] === '__baseline__'
    && $rows6[0]['source'] === 'baseline'
    && $rows6[0]['checksum'] === hash('sha256', (string)file_get_contents($schemaFixture))
    && (string)$rows6[0]['exec_ms'] === '0'
    && preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', (string)$rows6[0]['applied_at']) === 1,
    json_encode($rows6, JSON_UNESCAPED_UNICODE)
);
$badLog6 = [];
foreach ($log6 as $sql) {
    if (preg_match('/^(CREATE TABLE IF NOT EXISTS schema_migrations\b|INSERT INTO schema_migrations\b)/i', trim((string)$sql))) {
        continue;
    }
    $badLog6[] = $sql;
}
chk('打标阶段 SQL 白名单（仅 schema_migrations 建表 + INSERT）', $badLog6 === [], json_encode($badLog6));
chk(
    '打标不改既有数据（app_settings / boards 哨兵不变）',
    $p6->query("SELECT v FROM app_settings WHERE k='notify_secret_qq'")->fetchColumn() === 'sentinel-secret'
    && $p6->query('SELECT data FROM boards WHERE user_id=1')->fetchColumn() === '{"repeatGenAt":987}'
);

$p6->log = [];
$plan6b = lb_migrate_build_plan($p6, $emptyDir, $schemaFixture, sqlite_reader());
$p6->log = [];
$summary6b = lb_migrate_apply($p6, $plan6b, ['ensure_ddl' => sqlite_migrations_table_ddl()]);
chk(
    '基线库二次运行：0 动作 0 写入',
    $plan6b['baseline_needed'] === false
    && $summary6b['baseline_marked'] === false
    && $summary6b['applied'] === []
    && $p6->log === []
    && applied_count($p6) === 1,
    json_encode($p6->log, JSON_UNESCAPED_UNICODE)
);

// 空库初始化（schema fixture 只含 12 表；ensure_ddl 补 schema_migrations）
$p7 = sqlite_pdo();
$plan7 = lb_migrate_build_plan($p7, $emptyDir, $schemaFixture, sqlite_reader());
chk(
    '空库计划：state=empty、12 条 schema 语句、baseline_needed',
    $plan7['state'] === 'empty'
    && $plan7['schema_statement_count'] === 12
    && $plan7['baseline_needed'] === true
    && $plan7['pending'] === []
);
$txt7 = lb_migrate_format_plan($plan7, true);
chk(
    '空库 dry-run 摘要含初始化/基线/零写入',
    strpos($txt7, 'db/schema.sql') !== false
    && strpos($txt7, '12 条语句') !== false
    && strpos($txt7, '不会写入') !== false
);
chk('空库 dry-run 零写入（仍未建表）', table_names($p7) === []);
$summary7 = lb_migrate_apply($p7, $plan7, ['ensure_ddl' => sqlite_migrations_table_ddl()]);
$names7 = table_names($p7);
$r7 = lb_migrate_read_db($p7, sqlite_reader());
chk(
    '空库 up：建 12 业务表 + schema_migrations + 1 基线行，终态基线已打标',
    count($names7) === 13
    && in_array('users', $names7, true)
    && in_array('schema_migrations', $names7, true)
    && applied_count($p7) === 1
    && $summary7['initialized'] === true
    && $summary7['baseline_marked'] === true
    && $r7['state'] === 'baseline'
    && $r7['baseline_marked'] === true,
    json_encode($names7)
);

// --baseline 只打标不执行增量
$dBaseOnly = $tmpRoot . '/dir_baseonly';
mkdir($dBaseOnly);
file_put_contents($dBaseOnly . '/2026-12-18_would_create.sql', 'CREATE TABLE should_not_exist (id INTEGER);');
$p8 = sqlite_pdo();
create_sqlite_tables($p8, [], [], false);
$plan8 = lb_migrate_build_plan($p8, $dBaseOnly, $schemaFixture, sqlite_reader());
chk(
    'baseline 计划 pending=1 但 --baseline 不执行',
    $plan8['state'] === 'baseline' && $plan8['baseline_needed'] === true && count($plan8['pending']) === 1
);
$marked8 = lb_migrate_apply_baseline_only($p8, $plan8, ['ensure_ddl' => sqlite_migrations_table_ddl()]);
chk(
    '--baseline 只写 baseline 行、不执行增量',
    $marked8 === true
    && applied_count($p8) === 1
    && !in_array('should_not_exist', table_names($p8), true)
);
$plan8b = lb_migrate_build_plan($p8, $dBaseOnly, $schemaFixture, sqlite_reader());
$p8->log = [];
$marked8b = lb_migrate_apply_baseline_only($p8, $plan8b, ['ensure_ddl' => sqlite_migrations_table_ddl()]);
chk(
    '--baseline 幂等：已存在返回 false 零写入，pending 仍留给 up',
    $marked8b === false
    && $p8->log === []
    && $plan8b['baseline_needed'] === false
    && count($plan8b['pending']) === 1
);

$p9 = sqlite_pdo();
expect_throw(static function () use ($p9): void {
    lb_migrate_apply_baseline_only($p9, ['state' => 'empty', 'baseline_marked' => false, 'baseline_checksum' => '']);
}, '空库不能只打基线', '空库 --baseline 拒绝并提示用 up');

/* ------------------------------------------------------------------ 5 */
section('5. 增量执行 / 幂等 / checksum / dry-run / status / 锁');

$dInc = $tmpRoot . '/dir_inc';
mkdir($dInc);
file_put_contents(
    $dInc . '/2026-12-18_b_notes.sql',
    "ALTER TABLE mig_a ADD COLUMN note TEXT;\nUPDATE mig_a SET note='x' WHERE id=1;"
);
file_put_contents(
    $dInc . '/2026-12-18_a_create.sql',
    "CREATE TABLE IF NOT EXISTS mig_a (id INTEGER);\nINSERT INTO mig_a (id) VALUES (1);"
);
$p10 = baseline_db($schemaFixture);
$plan10 = lb_migrate_build_plan($p10, $dInc, $schemaFixture, sqlite_reader());
chk(
    '增量按文件名字典序（a 在 b 前）',
    array_column($plan10['pending'], 'filename') === ['2026-12-18_a_create.sql', '2026-12-18_b_notes.sql'],
    json_encode(array_column($plan10['pending'], 'filename'))
);
$summary10 = lb_migrate_apply($p10, $plan10);
$apps10 = $p10->query(
    "SELECT version, filename, checksum, source, applied_at, exec_ms FROM schema_migrations WHERE filename <> '__baseline__' ORDER BY filename"
)->fetchAll(PDO::FETCH_ASSOC);
chk(
    '增量执行写 2 条 applied（version / 64 位 checksum / source / 时间格式）',
    count($apps10) === 2
    && $summary10['applied'] === ['2026-12-18_a_create.sql', '2026-12-18_b_notes.sql']
    && $apps10[0]['version'] === '2026-12-18_a_create'
    && $apps10[1]['version'] === '2026-12-18_b_notes'
    && $apps10[0]['source'] === 'migration'
    && strlen((string)$apps10[0]['checksum']) === 64
    && $apps10[0]['checksum'] === hash('sha256', (string)file_get_contents($dInc . '/2026-12-18_a_create.sql'))
    && preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/', (string)$apps10[0]['applied_at']) === 1
    && (int)$apps10[1]['exec_ms'] >= 0,
    json_encode($apps10, JSON_UNESCAPED_UNICODE)
);
chk('增量语句实际生效', $p10->query('SELECT note FROM mig_a WHERE id=1')->fetchColumn() === 'x');

$beforeChanges10 = total_changes($p10);
$plan10b = lb_migrate_build_plan($p10, $dInc, $schemaFixture, sqlite_reader());
$p10->log = [];
$summary10b = lb_migrate_apply($p10, $plan10b);
chk(
    '重复执行：pending=0、0 动作 0 写入',
    $plan10b['pending'] === []
    && $summary10b['applied'] === []
    && $summary10b['baseline_marked'] === false
    && $p10->log === []
    && total_changes($p10) === $beforeChanges10,
    json_encode($p10->log, JSON_UNESCAPED_UNICODE)
);

// 历史文件不重放
$dLegacy = $tmpRoot . '/dir_legacy';
mkdir($dLegacy);
file_put_contents($dLegacy . '/' . LB_MIGRATE_LEGACY_FILES[0], 'CREATE TABLE legacy_ran (id INTEGER);');
file_put_contents($dLegacy . '/2026-12-18_ok.sql', 'CREATE TABLE ok_ran (id INTEGER);');
$p11 = baseline_db($schemaFixture);
$plan11 = lb_migrate_build_plan($p11, $dLegacy, $schemaFixture, sqlite_reader());
chk(
    '历史文件不进 pending、不重放',
    array_column($plan11['pending'], 'filename') === ['2026-12-18_ok.sql']
    && in_array(LB_MIGRATE_LEGACY_FILES[0], $plan11['legacy_present'], true)
);
lb_migrate_apply($p11, $plan11);
$names11 = table_names($p11);
chk(
    '历史文件内容（即使含建表）未被执行',
    in_array('ok_ran', $names11, true) && !in_array('legacy_ran', $names11, true),
    json_encode($names11)
);

// checksum 变化：计划阶段拒跑、零执行
$dSum = $tmpRoot . '/dir_sum';
mkdir($dSum);
$fSum = $dSum . '/2026-12-18_a.sql';
file_put_contents($fSum, 'CREATE TABLE sum_a (id INTEGER);');
$p12 = baseline_db($schemaFixture);
lb_migrate_apply($p12, lb_migrate_build_plan($p12, $dSum, $schemaFixture, sqlite_reader()));
file_put_contents($fSum, 'CREATE TABLE sum_a (id INTEGER); -- modified');
file_put_contents($dSum . '/2026-12-18_b.sql', 'CREATE TABLE sum_b (id INTEGER);');
$beforeNames12 = table_names($p12);
$beforeChanges12 = total_changes($p12);
$p12->log = [];
$err12 = null;
try {
    lb_migrate_build_plan($p12, $dSum, $schemaFixture, sqlite_reader());
} catch (Throwable $e) {
    $err12 = $e->getMessage();
}
$writes12 = non_read_sql($p12->log);
chk(
    '已应用文件被修改：计划阶段拒跑并报文件名',
    $err12 !== null && strpos($err12, '已应用迁移文件被修改：2026-12-18_a.sql') !== false,
    (string)$err12
);
chk(
    'checksum 不一致整轮拒跑零执行（新文件 B 未建表、零写入）',
    !in_array('sum_b', table_names($p12), true)
    && table_names($p12) === $beforeNames12
    && total_changes($p12) === $beforeChanges12
    && $writes12 === [],
    json_encode($writes12, JSON_UNESCAPED_UNICODE)
);

unlink($fSum);
expect_throw(static function () use ($p12, $dSum, $schemaFixture): void {
    lb_migrate_build_plan($p12, $dSum, $schemaFixture, sqlite_reader());
}, '已应用的迁移文件不存在：2026-12-18_a.sql', '已应用文件缺失拒跑');

// dry-run / status 零写入
$dDry = $tmpRoot . '/dir_dry';
mkdir($dDry);
file_put_contents($dDry . '/2026-12-18_dry.sql', 'CREATE TABLE dry_tbl (id INTEGER);');
$p13 = baseline_db($schemaFixture);
$beforeChanges13 = total_changes($p13);
$p13->log = [];
$plan13 = lb_migrate_build_plan($p13, $dDry, $schemaFixture, sqlite_reader());
$txt13 = lb_migrate_format_plan($plan13, true);
$writes13 = non_read_sql($p13->log);
chk(
    'dry-run 计划/摘要：列出待应用、零写入零执行',
    strpos($txt13, '2026-12-18_dry.sql') !== false
    && strpos($txt13, '不会写入') !== false
    && !in_array('dry_tbl', table_names($p13), true)
    && total_changes($p13) === $beforeChanges13
    && $writes13 === [],
    json_encode($writes13, JSON_UNESCAPED_UNICODE)
);

$p14 = baseline_db($schemaFixture);
$beforeChanges14 = total_changes($p14);
$p14->log = [];
$st14 = lb_migrate_collect_status($p14, $dDry, $schemaFixture, sqlite_reader());
$writes14 = non_read_sql($p14->log);
chk(
    'status 只读：列待应用 1、零写入',
    $st14['pending'] === ['2026-12-18_dry.sql']
    && total_changes($p14) === $beforeChanges14
    && $writes14 === [],
    json_encode($writes14, JSON_UNESCAPED_UNICODE)
);
$txt14 = lb_migrate_format_status($st14);
chk(
    'status 文本含基线库 / 基线标记 / 待应用 1 条 / 历史 10 个',
    strpos($txt14, '基线库') !== false
    && strpos($txt14, '基线标记：0000_baseline') !== false
    && strpos($txt14, '待应用迁移：1 条') !== false
    && strpos($txt14, '历史迁移（已包含于基线，不重放）：10 个') !== false
);

// 锁语义
$p15 = sqlite_pdo();
$GLOBALS['lb_lock_calls'] = [];
$GLOBALS['lb_lock_ret'] = '1';
$p15->sqliteCreateFunction('GET_LOCK', static function ($name, $timeout): string {
    $GLOBALS['lb_lock_calls'][] = ['get', (string)$name, (int)$timeout];
    return (string)$GLOBALS['lb_lock_ret'];
}, 2);
$p15->sqliteCreateFunction('RELEASE_LOCK', static function ($name): int {
    $GLOBALS['lb_lock_calls'][] = ['release', (string)$name];
    return 1;
}, 1);
$lockName = lb_migrate_lock($p15, 'todo_db');
chk(
    '锁名带库名 lifeboard_migrate_<库名>（timeout=10）',
    $lockName === 'lifeboard_migrate_todo_db'
    && $GLOBALS['lb_lock_calls'][0] === ['get', 'lifeboard_migrate_todo_db', 10],
    json_encode($GLOBALS['lb_lock_calls'])
);
lb_migrate_unlock($p15, $lockName);
chk('释放锁调用 RELEASE_LOCK', end($GLOBALS['lb_lock_calls']) === ['release', 'lifeboard_migrate_todo_db']);
chk(
    '超长库名锁名截断到 64 字符',
    strlen(lb_migrate_lock_name(str_repeat('a', 80))) === 64
    && strpos(lb_migrate_lock_name(str_repeat('a', 80)), 'lifeboard_migrate_') === 0
);
$GLOBALS['lb_lock_ret'] = '0';
expect_throw(static function () use ($p15): void {
    lb_migrate_lock($p15, 'busy_db');
}, '另一个迁移进程正在运行', '抢锁失败中文报错');

/* ------------------------------------------------------------------ 6 */
section('6. 失败即停 / 重试语义 / 禁止语句拒跑');

$dFail = $tmpRoot . '/dir_fail';
mkdir($dFail);
file_put_contents($dFail . '/2026-12-18_01_ok.sql', 'CREATE TABLE f1 (id INTEGER);');
file_put_contents($dFail . '/2026-12-18_02_bad.sql', 'ALTER TABLE no_such_table ADD COLUMN z INTEGER;');
file_put_contents($dFail . '/2026-12-18_03_later.sql', 'CREATE TABLE f3 (id INTEGER);');
$p16 = baseline_db($schemaFixture);
$plan16 = lb_migrate_build_plan($p16, $dFail, $schemaFixture, sqlite_reader());
chk('失败组计划 3 个 pending', count($plan16['pending']) === 3);
$err16 = null;
try {
    lb_migrate_apply($p16, $plan16);
} catch (Throwable $e) {
    $err16 = $e->getMessage();
}
chk(
    '坏 SQL 抛错含「文件名 + 第 1 条语句」',
    $err16 !== null && strpos($err16, '执行迁移失败：2026-12-18_02_bad.sql 第 1 条语句') !== false,
    (string)$err16
);
$applied16 = $p16->query(
    "SELECT filename FROM schema_migrations WHERE filename <> '__baseline__' ORDER BY filename"
)->fetchAll(PDO::FETCH_COLUMN);
$names16 = table_names($p16);
chk(
    '失败即停：第 1 个已记、第 2 个不记、第 3 个未执行',
    $applied16 === ['2026-12-18_01_ok.sql']
    && in_array('f1', $names16, true)
    && !in_array('f3', $names16, true),
    json_encode([$applied16, $names16], JSON_UNESCAPED_UNICODE)
);
$plan16b = lb_migrate_build_plan($p16, $dFail, $schemaFixture, sqlite_reader());
chk(
    '重跑计划跳过已记、从失败文件头重试',
    array_column($plan16b['pending'], 'filename') === ['2026-12-18_02_bad.sql', '2026-12-18_03_later.sql']
);

$dFail2 = $tmpRoot . '/dir_fail2';
mkdir($dFail2);
file_put_contents(
    $dFail2 . '/2026-12-18_multi.sql',
    "CREATE TABLE part1 (id INTEGER);\nALTER TABLE no_such_table ADD COLUMN z INTEGER;"
);
$p17 = baseline_db($schemaFixture);
$err17 = null;
try {
    lb_migrate_apply($p17, lb_migrate_build_plan($p17, $dFail2, $schemaFixture, sqlite_reader()));
} catch (Throwable $e) {
    $err17 = $e->getMessage();
}
chk(
    '同文件第 2 条失败：报第 2 条、不写 applied（第 1 条已执行留痕）',
    $err17 !== null
    && strpos($err17, '2026-12-18_multi.sql 第 2 条语句') !== false
    && applied_count($p17) === 1
    && in_array('part1', table_names($p17), true),
    (string)$err17
);

$dForbid = $tmpRoot . '/dir_forbid';
mkdir($dForbid);
file_put_contents(
    $dForbid . '/2026-12-18_badstmt.sql',
    "CREATE TABLE ok2 (id INTEGER);\nDROP TABLE users;"
);
$p18 = baseline_db($schemaFixture);
$beforeChanges18 = total_changes($p18);
expect_throw(static function () use ($p18, $dForbid, $schemaFixture): void {
    lb_migrate_build_plan($p18, $dForbid, $schemaFixture, sqlite_reader());
}, '禁止语句：DROP TABLE', 'pending 含禁止语句：计划阶段拒跑');
chk(
    '禁止语句拒跑零执行零写入',
    !in_array('ok2', table_names($p18), true) && total_changes($p18) === $beforeChanges18
);

$dNameBad = $tmpRoot . '/dir_namebad';
mkdir($dNameBad);
file_put_contents($dNameBad . '/bad.sql', 'SELECT 1;');
$p19 = baseline_db($schemaFixture);
expect_throw(static function () use ($p19, $dNameBad, $schemaFixture): void {
    lb_migrate_build_plan($p19, $dNameBad, $schemaFixture, sqlite_reader());
}, 'bad.sql', '非法文件名：计划阶段拒跑');

/* ------------------------------------------------------------------ 7 */
section('7. 脱敏 / CLI 引导静态断言 / --help 子进程');

$san = lb_migrate_sanitize_text(
    'SQLSTATE error for user alice password=placeholder_pass_123 dsn mysql:host=127.0.0.1',
    ['host' => '127.0.0.1', 'name' => 'lifeboard', 'user' => 'alice', 'pass' => 'placeholder_pass_123']
);
chk(
    '错误文本脱敏：密码与用户名被抹掉、password=xxx 兜底',
    strpos($san, 'placeholder_pass_123') === false
    && strpos($san, 'alice') === false
    && strpos($san, 'password=***') !== false,
    $san
);
$connMsg = lb_migrate_connection_error([
    'host' => '127.0.0.1', 'name' => 'lifeboard', 'user' => 'alice', 'pass' => 'placeholder_pass_123',
]);
chk(
    '连接失败提示只含 host/库名，不含密码/用户名/DSN',
    strpos($connMsg, '连接数据库失败') !== false
    && strpos($connMsg, '127.0.0.1') !== false
    && strpos($connMsg, 'lifeboard') !== false
    && strpos($connMsg, 'placeholder_pass_123') === false
    && strpos($connMsg, 'alice') === false
    && strpos($connMsg, 'mysql:') === false,
    $connMsg
);
$missingMsg = lb_migrate_config_missing_message($tmpRoot . '/no_such_config.php');
chk('config 缺失返回中文提示', $missingMsg !== null && strpos($missingMsg, 'api/config.php') !== false, (string)$missingMsg);
chk('config 存在返回 null', lb_migrate_config_missing_message(__FILE__) === null);

$cliSrc = (string)file_get_contents($ROOT . '/tools/migrate.php');
$pDefine = strpos($cliSrc, "define('LIFEBOARD_API', 1)");
$pSapi = strpos($cliSrc, "PHP_SAPI !== 'cli'");
$p404 = strpos($cliSrc, 'http_response_code(404)');
$pBoot = strpos($cliSrc, "require __DIR__ . '/../api/bootstrap.php'");
$pLib = strpos($cliSrc, "require __DIR__ . '/migrate_lib.php'");
$pCfg = strpos($cliSrc, 'lb_migrate_config_missing_message(');
$pDb = strpos($cliSrc, '$pdo = lb_db()');
chk(
    'CLI 静态：define → PHP_SAPI 404 → bootstrap → migrate_lib 顺序正确',
    $pDefine !== false && $pSapi !== false && $p404 !== false && $pBoot !== false && $pLib !== false
    && $pDefine < $pSapi && $pSapi < $pBoot && $pBoot < $pLib
);
chk('CLI 静态：config 缺失检查在 lb_db() 之前', $pCfg !== false && $pDb !== false && $pCfg < $pDb);
chk(
    'CLI 静态：无 $_GET/$_POST 等 web 入口',
    strpos($cliSrc, '$_GET') === false && strpos($cliSrc, '$_POST') === false && strpos($cliSrc, '$_REQUEST') === false
);
$libSrc = (string)file_get_contents($ROOT . '/tools/migrate_lib.php');
chk(
    'migrate_lib 不 require bootstrap（可直接单测包含）',
    preg_match('/require[^\n;]*bootstrap/i', $libSrc) === 0 && strpos($libSrc, 'LIFEBOARD_API') === false
);

$phpBin = PHP_BINARY;
$scriptPath = $ROOT . '/tools/migrate.php';
$out1 = [];
$code1 = 0;
exec(escapeshellarg($phpBin) . ' ' . escapeshellarg($scriptPath) . ' --help 2>&1', $out1, $code1);
$outText1 = implode("\n", $out1);
chk(
    'CLI --help 退出码 0、中文用法含各子命令',
    $code1 === 0
    && strpos($outText1, '用法：php tools/migrate.php') !== false
    && strpos($outText1, '--status') !== false
    && strpos($outText1, '--dry-run') !== false
    && strpos($outText1, '--baseline') !== false,
    'code=' . $code1 . ' out=' . $outText1
);

$out2 = [];
$code2 = 0;
exec(escapeshellarg($phpBin) . ' ' . escapeshellarg($scriptPath) . ' --nope 2>&1', $out2, $code2);
chk(
    'CLI 未知参数退出码 2、中文用法错误（解析先于连库）',
    $code2 === 2 && strpos(implode("\n", $out2), '用法错误') !== false,
    'code=' . $code2
);

echo "\n----------------------------------------\n";
echo "通过 {$pass} / 失败 {$fail}\n";
if ($fail > 0) {
    echo "失败项：\n - " . implode("\n - ", $fails) . "\n";
    exit(1);
}
exit(0);
