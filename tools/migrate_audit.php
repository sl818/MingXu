<?php
/**
 * 数据库迁移只读审计 CLI（仅命令行可执行，web 访问一律 404）。
 *
 * 用法：php tools/migrate_audit.php [选项]
 *   （无参数）          只读体检报告（库状态 / 缺项 / 多出的表列 / schema_migrations 摘要）
 *   --dump              输出逐表归一化表结构（可重定向存文件；只读，不写库）
 *   --compare <文件>    当前库归一化 dump 与文件逐表比较（完全一致退出 0，有差异退出 1）
 *   --help（-h）        显示帮助（不连库）
 *
 * 退出码：0 成功/等价；1 失败或发现差异（含连接失败、文件不可读）；2 用法错误。
 * 只读约束：仅 SHOW / SELECT / DESCRIBE（含 information_schema）；不写库、不建表、不加锁。
 * 安全：不打印 api/config.php 内容、密码、DSN 或用户名；连接失败只给 host/库名。
 */
declare(strict_types=1);

define('LIFEBOARD_API', 1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../api/bootstrap.php';
require __DIR__ . '/migrate_lib.php';
require __DIR__ . '/migrate_audit_lib.php';

$argvList = $_SERVER['argv'] ?? [];
try {
    $parsed = lb_migrate_audit_parse_args(is_array($argvList) ? $argvList : []);
} catch (LB_MigrateAuditUsageException $e) {
    fwrite(STDERR, '[用法错误] ' . $e->getMessage() . "\n" . lb_migrate_audit_usage_text());
    exit(2);
}
$command = $parsed['command'];

if ($command === 'help') {
    echo lb_migrate_audit_usage_text();
    exit(0);
}

$compareText = null;
if ($command === 'compare') {
    try {
        $compareText = lb_migrate_audit_read_dump_file((string)$parsed['file']);
        lb_migrate_audit_parse_dump($compareText);
    } catch (Throwable $e) {
        fwrite(STDERR, '[错误] ' . $e->getMessage() . "\n");
        exit(1);
    }
}

$configFile = __DIR__ . '/../api/config.php';
$missingMsg = lb_migrate_config_missing_message($configFile);
if ($missingMsg !== null) {
    fwrite(STDERR, $missingMsg . "\n");
    exit(1);
}

try {
    $cfg = lb_config();
} catch (Throwable $e) {
    fwrite(STDERR, "读取 api/config.php 失败：请检查配置文件格式与权限。\n");
    exit(1);
}
$db = (is_array($cfg) && isset($cfg['db']) && is_array($cfg['db'])) ? $cfg['db'] : [];
if (!isset($db['host'], $db['name'], $db['user'], $db['pass']) || $db['host'] === '' || $db['name'] === '') {
    fwrite(STDERR, "api/config.php 的 db 配置不完整，请检查 host / name / user / pass。\n");
    exit(1);
}

try {
    $pdo = lb_db();
} catch (Throwable $e) {
    fwrite(STDERR, lb_migrate_connection_error($db) . "\n");
    exit(1);
}

$dir = __DIR__ . '/../db/migrations';
$schemaFile = __DIR__ . '/../db/schema.sql';
$exitCode = 0;

try {
    if ($command === 'report') {
        $status = lb_migrate_collect_status($pdo, $dir, $schemaFile);
        echo lb_migrate_audit_format_report($status);
    } elseif ($command === 'dump') {
        $ddls = lb_migrate_audit_read_ddls($pdo);
        echo lb_migrate_audit_build_dump($ddls);
    } else {
        $ddls = lb_migrate_audit_read_ddls($pdo);
        $result = lb_migrate_audit_compare(
            lb_migrate_audit_build_dump($ddls),
            (string)$compareText
        );
        echo $result['message'];
        $exitCode = (int)$result['exit'];
    }
} catch (LB_MigrateAuditUsageException $e) {
    fwrite(STDERR, '[用法错误] ' . $e->getMessage() . "\n" . lb_migrate_audit_usage_text());
    $exitCode = 2;
} catch (Throwable $e) {
    fwrite(STDERR, '[错误] ' . lb_migrate_sanitize_text($e->getMessage(), $db) . "\n");
    $exitCode = 1;
}
exit($exitCode);
