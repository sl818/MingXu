<?php
/**
 * 数据库迁移只读审计库（纯函数，不依赖 api/bootstrap.php；CLI 壳见 tools/migrate_audit.php）。
 *
 * 设计约定：
 *   - 只读硬约束：只允许 SHOW / SELECT / DESCRIBE（含 information_schema）；不写库、不建表、不加锁、不写文件。
 *   - 复用 tools/migrate_lib.php 的状态收集与文本格式化（lb_migrate_collect_status / lb_migrate_format_status /
 *     LB_MIGRATE_SIGNATURE / lb_migrate_sanitize_text），不重复实现状态机。
 *   - 归一化只抹平 MySQL 5.7 / 8.0 的显示差异：整型显示宽度（tinyint(1) 保留）、AUTO_INCREMENT=N、CRLF、行尾空白；
 *     ENUM 取值、CHARSET/COLLATE、索引/约束原样保留。
 *   - 本文件不做任何 CLI 输出；输出与退出码由 tools/migrate_audit.php 负责。
 */
declare(strict_types=1);

const LB_MIGRATE_AUDIT_DUMP_HEADER = '-- lb-migrate-audit dump v1';

class LB_MigrateAuditException extends RuntimeException
{
}

class LB_MigrateAuditUsageException extends LB_MigrateAuditException
{
}

/**
 * 只读 SQL 守卫：仅放行 SHOW / SELECT / DESCRIBE（DESC），写语句与其它语句一律拒绝。
 * 在每条审计查询发出前调用，桩层单测再对日志做白名单断言（双重锁死）。
 */
function lb_migrate_audit_sql_guard(string $sql): void
{
    $u = strtoupper(ltrim($sql));
    if (preg_match('/^(INSERT|UPDATE|DELETE|REPLACE|ALTER|CREATE|DROP|TRUNCATE|RENAME|LOCK|UNLOCK|FLUSH|SET|CALL|GRANT|REVOKE|LOAD|HANDLER)\b/', $u)) {
        throw new LB_MigrateAuditException('审计工具只读：拒绝执行写语句');
    }
    if (!preg_match('/^(SHOW|SELECT|DESCRIBE|DESC)\b/', $u)) {
        throw new LB_MigrateAuditException('审计工具只读：仅允许 SHOW / SELECT / DESCRIBE');
    }
}

/** 只读查询入口（先过守卫再执行）。 */
function lb_migrate_audit_readonly_query(PDO $pdo, string $sql, ?int $fetchMode = null): PDOStatement
{
    lb_migrate_audit_sql_guard($sql);
    $stmt = $fetchMode === null ? $pdo->query($sql) : $pdo->query($sql, $fetchMode);
    if ($stmt === false) {
        throw new LB_MigrateAuditException('只读查询失败');
    }
    return $stmt;
}

/**
 * MySQL 5.7 / 8.0 显示差异归一化：
 *   1) CRLF / CR → LF；
 *   2) 去掉表选项 AUTO_INCREMENT=N（连同前导空白，避免残留双空格）；
 *   3) 整型显示宽度：tinyint(1) 保留原样；其它 int/smallint/mediumint/bigint（及 tinyint(N≠1)）去 (N)；
 *   4) 每行 rtrim，去掉末尾空行；
 *   5) 其余内容（ENUM 取值、CHARSET/COLLATE、索引、约束、DEFAULT 等）原样保留。
 */
function lb_migrate_audit_normalize_ddl(string $ddl): string
{
    $text = str_replace(["\r\n", "\r"], "\n", $ddl);
    $text = (string)preg_replace('/[ \t]+AUTO_INCREMENT=\d+/i', '', $text);
    $text = (string)preg_replace_callback(
        '/\b(tinyint|smallint|mediumint|int|bigint)[ \t]*\((\d+)\)/i',
        static function (array $m): string {
            if (strtolower($m[1]) === 'tinyint' && $m[2] === '1') {
                return $m[0];
            }
            return $m[1];
        },
        $text
    );
    $lines = explode("\n", $text);
    $lines = array_map(static fn (string $line): string => rtrim($line), $lines);
    while ($lines !== [] && end($lines) === '') {
        array_pop($lines);
    }
    return implode("\n", $lines);
}

/**
 * 只读读取全部表的归一化 DDL（SHOW TABLES → SHOW CREATE TABLE，取第 2 列）。
 *
 * @return array<string,string> table => 归一化 DDL（按表名排序）
 */
function lb_migrate_audit_read_ddls(PDO $pdo): array
{
    $tables = lb_migrate_audit_readonly_query($pdo, 'SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    $names = [];
    foreach ($tables as $t) {
        $names[] = (string)$t;
    }
    sort($names, SORT_STRING);
    $out = [];
    foreach ($names as $name) {
        $rows = lb_migrate_audit_readonly_query(
            $pdo,
            'SHOW CREATE TABLE `' . str_replace('`', '``', $name) . '`'
        )->fetchAll(PDO::FETCH_NUM);
        if (!$rows || !isset($rows[0][1])) {
            throw new LB_MigrateAuditException('读取表结构失败：' . $name);
        }
        $out[$name] = lb_migrate_audit_normalize_ddl((string)$rows[0][1]);
    }
    return $out;
}

/**
 * 拼装归一化 dump 文本：首行文件头，之后每表 `-- table: <name>` + 归一化 DDL + 空行，按表名排序。
 * 0 表（空库）时只输出文件头一行。
 *
 * @param array<string,string> $ddls table => DDL（未归一化亦可）
 */
function lb_migrate_audit_build_dump(array $ddls): string
{
    $names = array_map('strval', array_keys($ddls));
    sort($names, SORT_STRING);
    $out = LB_MIGRATE_AUDIT_DUMP_HEADER . "\n";
    foreach ($names as $name) {
        $out .= '-- table: ' . $name . "\n";
        $out .= lb_migrate_audit_normalize_ddl((string)$ddls[$name]) . "\n\n";
    }
    return $out;
}

/** 统一换行（CRLF/CR → LF）与末尾单个换行，保证重定向文件与内存串可比。 */
function lb_migrate_audit_normalize_dump_text(string $text): string
{
    $text = str_replace(["\r\n", "\r"], "\n", $text);
    return rtrim($text, "\n") . "\n";
}

/**
 * 把 dump 文本解析为 table => 归一化 DDL 块。
 *
 * @return array<string,string>
 */
function lb_migrate_audit_parse_dump(string $text): array
{
    $lines = explode("\n", lb_migrate_audit_normalize_dump_text($text));
    if (($lines[0] ?? '') !== LB_MIGRATE_AUDIT_DUMP_HEADER) {
        throw new LB_MigrateAuditException('比对文件格式不合法：缺少文件头 ' . LB_MIGRATE_AUDIT_DUMP_HEADER);
    }
    $tables = [];
    $current = null;
    $buf = [];
    $flush = static function () use (&$tables, &$current, &$buf): void {
        if ($current !== null) {
            while ($buf !== [] && end($buf) === '') {
                array_pop($buf);
            }
            $tables[$current] = implode("\n", $buf);
        }
        $current = null;
        $buf = [];
    };
    $count = count($lines);
    for ($i = 1; $i < $count; $i++) {
        $line = $lines[$i];
        if (preg_match('/^-- table: (.+)$/', $line, $m)) {
            $flush();
            $current = $m[1];
            continue;
        }
        if ($current !== null) {
            $buf[] = $line;
        }
    }
    $flush();
    ksort($tables, SORT_STRING);
    return $tables;
}

/** 读取比对文件；不存在/不可读抛中文异常。 */
function lb_migrate_audit_read_dump_file(string $path): string
{
    if ($path === '' || !is_file($path) || !is_readable($path)) {
        throw new LB_MigrateAuditException('无法读取比对文件：' . $path);
    }
    $text = file_get_contents($path);
    if ($text === false) {
        throw new LB_MigrateAuditException('无法读取比对文件：' . $path);
    }
    return $text;
}

/**
 * 严格比对两份 dump（统一换行后再比）：完全一致 → 等价 exit 0；有任一处不同 → 差异摘要 exit 1。
 *
 * @return array{equivalent:bool, table_count:int, diff_count:int, message:string, exit:int}
 */
function lb_migrate_audit_compare(string $currentDump, string $fileText): array
{
    $cur = lb_migrate_audit_parse_dump($currentDump);
    $file = lb_migrate_audit_parse_dump($fileText);
    $curNames = array_keys($cur);
    $fileNames = array_keys($file);
    $onlyCur = array_values(array_diff($curNames, $fileNames));
    $onlyFile = array_values(array_diff($fileNames, $curNames));
    $common = array_values(array_intersect($curNames, $fileNames));
    sort($onlyCur, SORT_STRING);
    sort($onlyFile, SORT_STRING);
    sort($common, SORT_STRING);

    $diffs = [];
    foreach ($common as $name) {
        if ($cur[$name] === $file[$name]) {
            continue;
        }
        $a = explode("\n", $cur[$name]);
        $b = explode("\n", $file[$name]);
        $max = max(count($a), count($b));
        $lineNo = 0;
        $lineCur = '';
        $lineFile = '';
        for ($i = 0; $i < $max; $i++) {
            $x = $a[$i] ?? null;
            $y = $b[$i] ?? null;
            if ($x !== $y) {
                $lineNo = $i + 1;
                $lineCur = $x === null ? '（无此行）' : (string)$x;
                $lineFile = $y === null ? '（无此行）' : (string)$y;
                break;
            }
        }
        $diffs[] = ['table' => (string)$name, 'line' => $lineNo, 'current' => $lineCur, 'file' => $lineFile];
    }

    if ($onlyCur === [] && $onlyFile === [] && $diffs === []) {
        $n = count($curNames);
        return [
            'equivalent' => true,
            'table_count' => $n,
            'diff_count' => 0,
            'message' => '等价：' . $n . " 张表逐表一致。\n",
            'exit' => 0,
        ];
    }

    $lines = [];
    $lines[] = '差异：当前库 ' . count($curNames) . ' 张表 / 文件 ' . count($fileNames) . ' 张表；'
        . '不一致表 ' . count($diffs) . ' 张，仅当前库有表 ' . count($onlyCur) . ' 张，仅文件有表 ' . count($onlyFile) . ' 张。';
    foreach ($onlyCur as $t) {
        $lines[] = '  - 仅当前库有表：' . $t;
    }
    foreach ($onlyFile as $t) {
        $lines[] = '  - 仅文件有表：' . $t;
    }
    foreach ($diffs as $d) {
        $lines[] = '  - 差异表：' . $d['table'] . '（第 ' . $d['line'] . ' 行）';
        $lines[] = '      当前：' . $d['current'];
        $lines[] = '      文件：' . $d['file'];
    }
    return [
        'equivalent' => false,
        'table_count' => count($curNames),
        'diff_count' => count($diffs) + count($onlyCur) + count($onlyFile),
        'message' => implode("\n", $lines) . "\n",
        'exit' => 1,
    ];
}

/**
 * 相对基线签名多出的表 / 列（信息性，不阻断——「至少包含」语义）。
 * schema_migrations 不计入「多出的表」。
 *
 * @param array<string,array<int,string>> $schema table => 列名列表
 * @return array{tables:string[], columns:string[]}
 */
function lb_migrate_audit_extras(array $schema): array
{
    $extraTables = [];
    $extraColumns = [];
    foreach ($schema as $table => $cols) {
        $t = (string)$table;
        if ($t === 'schema_migrations') {
            continue;
        }
        if (!array_key_exists($t, LB_MIGRATE_SIGNATURE)) {
            $extraTables[] = $t;
            continue;
        }
        $known = array_map('strval', LB_MIGRATE_SIGNATURE[$t]);
        foreach ((array)$cols as $col) {
            $c = (string)$col;
            if (!in_array($c, $known, true)) {
                $extraColumns[] = $t . '.' . $c;
            }
        }
    }
    sort($extraTables, SORT_STRING);
    sort($extraColumns, SORT_STRING);
    return ['tables' => $extraTables, 'columns' => $extraColumns];
}

/**
 * 默认报告 = lb_migrate_format_status() 原文 + 多出的表/列 + schema_migrations 行摘要 + dump/compare 提示。
 *
 * @param array $status lb_migrate_collect_status() 的返回值
 */
function lb_migrate_audit_format_report(array $status): string
{
    $text = lb_migrate_format_status($status);
    $db = $status['db'];
    $schema = (isset($db['schema']) && is_array($db['schema'])) ? $db['schema'] : [];
    $extras = lb_migrate_audit_extras($schema);

    $text .= "\n多出的表（信息性，不阻断——「至少包含」语义）：" . count($extras['tables']) . " 张\n";
    foreach ($extras['tables'] as $t) {
        $text .= '  - ' . $t . "\n";
    }
    $text .= '多出的列（信息性，不阻断——「至少包含」语义）：' . count($extras['columns']) . " 列\n";
    foreach ($extras['columns'] as $c) {
        $text .= '  - ' . $c . "\n";
    }

    if (empty($db['has_migrations_table'])) {
        $text .= "schema_migrations：表不存在（空库）\n";
    } else {
        $total = (int)$db['applied_count'];
        $baseline = !empty($db['baseline_marked']) ? 1 : 0;
        $text .= 'schema_migrations 行摘要：共 ' . $total . ' 条（基线 ' . $baseline
            . ' 条，增量 ' . max(0, $total - $baseline) . " 条）\n";
    }
    $text .= "导出与比对：php tools/migrate_audit.php --dump > online.sql；到回放环境执行 php tools/migrate_audit.php --compare online.sql\n";
    return $text;
}

function lb_migrate_audit_usage_text(): string
{
    return "用法：php tools/migrate_audit.php [选项]\n"
        . "\n"
        . "  （无参数）          只读体检报告（库状态 / 缺项 / 多出的表列 / schema_migrations 摘要）\n"
        . "  --dump              输出逐表归一化表结构（可重定向存文件；只读，不写库）\n"
        . "  --compare <文件>    当前库归一化 dump 与文件逐表比较（完全一致退出 0，有差异退出 1）\n"
        . "  --help（-h）        显示本帮助（不连库）\n"
        . "\n"
        . "只读约束：仅 SHOW / SELECT / DESCRIBE（含 information_schema）；不写库、不建表、不加锁。\n"
        . "退出码：0 成功/等价；1 失败或发现差异（含连接失败、文件不可读）；2 用法错误。\n";
}

/**
 * 参数解析（纯函数，先于连库）：无参=report / --dump / --compare <文件> / --help（-h）；
 * 未知参数、多参、--compare 缺文件抛 LB_MigrateAuditUsageException。
 */
function lb_migrate_audit_parse_args(array $argv): array
{
    $args = array_slice($argv, 1);
    if ($args === []) {
        return ['command' => 'report', 'file' => null];
    }
    if (count($args) === 1) {
        if ($args[0] === '--help' || $args[0] === '-h') {
            return ['command' => 'help', 'file' => null];
        }
        if ($args[0] === '--dump') {
            return ['command' => 'dump', 'file' => null];
        }
        if ($args[0] === '--compare') {
            throw new LB_MigrateAuditUsageException('--compare 需要一个文件路径');
        }
    }
    if (count($args) === 2 && $args[0] === '--compare' && $args[1] !== '' && $args[1][0] !== '-') {
        return ['command' => 'compare', 'file' => $args[1]];
    }
    throw new LB_MigrateAuditUsageException('参数不合法：' . implode(' ', $args));
}
