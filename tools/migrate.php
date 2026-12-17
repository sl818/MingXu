<?php
/**
 * 数据库迁移 CLI（唯一迁移入口；仅命令行可执行，web 访问一律 404）。
 *
 * 用法：php tools/migrate.php [选项]
 *   （无参数）    空库按 db/schema.sql 初始化 / 基线库自动打标 / 执行待应用增量
 *   --status      只读查看数据库状态、已应用与待应用迁移
 *   --dry-run     只读预览将执行的语句摘要（不写库、不建表）
 *   --baseline    仅给签名齐全的基线库写基线标记（不执行增量）
 *   --help        显示帮助
 *
 * 退出码：0 成功/无待办；1 执行或校验失败（含连接失败）；2 用法错误。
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

$argvList = $_SERVER['argv'] ?? [];
try {
    $parsed = lb_migrate_parse_args(is_array($argvList) ? $argvList : []);
} catch (LB_MigrateUsageException $e) {
    fwrite(STDERR, '[用法错误] ' . $e->getMessage() . "\n" . lb_migrate_usage_text());
    exit(2);
}
$command = $parsed['command'];

if ($command === 'help') {
    echo lb_migrate_usage_text();
    exit(0);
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
$lockName = null;

try {
    if ($command === 'status') {
        $status = lb_migrate_collect_status($pdo, $dir, $schemaFile);
        echo lb_migrate_format_status($status);
    } elseif ($command === 'dry-run') {
        $plan = lb_migrate_build_plan($pdo, $dir, $schemaFile);
        echo lb_migrate_format_plan($plan, true);
    } elseif ($command === 'baseline') {
        $lockName = lb_migrate_lock($pdo, (string)$db['name']);
        $plan = lb_migrate_build_plan($pdo, $dir, $schemaFile);
        $marked = lb_migrate_apply_baseline_only($pdo, $plan);
        echo $marked
            ? '[OK] 已写入基线标记：' . LB_MIGRATE_BASELINE_VERSION . "（仅打标，未执行增量）\n"
            : "[OK] 基线标记已存在，无动作（仅打标，未执行增量）\n";
    } else {
        $lockName = lb_migrate_lock($pdo, (string)$db['name']);
        $plan = lb_migrate_build_plan($pdo, $dir, $schemaFile);
        $nothing = $plan['state'] === 'baseline' && !$plan['baseline_needed'] && !$plan['pending'];
        if ($nothing) {
            echo "[OK] 无待办：基线已打标，无待应用迁移。\n";
        } else {
            $summary = lb_migrate_apply($pdo, $plan);
            if ($summary['initialized']) {
                echo '[OK] 已按 db/schema.sql 初始化：执行 ' . $plan['schema_statement_count'] . " 条语句\n";
            }
            if ($summary['baseline_marked']) {
                echo '[OK] 已写入基线标记：' . LB_MIGRATE_BASELINE_VERSION . "\n";
            }
            if ($summary['applied']) {
                echo '[OK] 已应用迁移 ' . count($summary['applied']) . ' 个：' . implode('、', $summary['applied']) . "\n";
            } else {
                echo "[OK] 无待应用迁移。\n";
            }
        }
    }
} catch (LB_MigrateUsageException $e) {
    fwrite(STDERR, '[用法错误] ' . $e->getMessage() . "\n" . lb_migrate_usage_text());
    $exitCode = 2;
} catch (Throwable $e) {
    fwrite(STDERR, '[错误] ' . lb_migrate_sanitize_text($e->getMessage(), $db) . "\n");
    $exitCode = 1;
} finally {
    if ($lockName !== null) {
        try {
            lb_migrate_unlock($pdo, $lockName);
        } catch (Throwable $e) {
            // 释放失败不覆盖主流程退出码
        }
    }
}
exit($exitCode);
