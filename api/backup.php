<?php
/* 明序 · 每日快照
 *
 * 为什么要有这个：历史版本表 board_revisions 和主数据在同一个库，
 * 库挂了、被误删、或者机房出事，主数据和「后悔药」会一起没。
 * 所以每天再往文件系统落一份，跟数据库彻底分开。
 *
 * 落在哪里（批 S / A2 加固）：
 *   首选站点目录之外的同级目录（默认 ../lifeboard-backups，可用 config 的
 *   backup_dir 指定绝对路径）。根外目录即使被静态层直接吐出，也污染不到站点。
 *   只有该目录建不出来 / 不可写时才回退旧的 api/../backups（在 Web 根内）——
 *   此时必须加密落盘，且密钥只能来自 config，绝不能来自数据库：
 *   备份存在的理由就是「库挂了还能捞」，密钥跟着库一起没等于白备。
 *
 * 为什么写成 .php 而不是 .json：万一还是被当 PHP 执行，首行 exit 直接退出。
 * 恢复时用 lb_backup_read()（先试解密，再按旧明文格式解析）。
 *
 * 触发：不再由「任意请求」触发。api.php 只在 save / restore 成功之后调用，
 * 另提供 CLI 入口 tools/backup_now.php 给 cron 用。
 */
if (!defined('LIFEBOARD_API')) {
    http_response_code(404);
    exit;
}

const LB_BACKUP_KEEP_DAYS = 30;   // 保留天数
const LB_BACKUP_MIN_GAP = 1800;   // 当天已有备份时，半小时内不重复写
const LB_BACKUP_ENC_PREFIX = 'LBK1:';   // 回退分支的密文标记（AES-256-GCM）

/* 站点根目录 = api/ 的父目录 */
function lb_backup_webroot(): string
{
    return dirname(__DIR__);
}

/* 规范化成绝对路径：统一分隔符、消掉 . 与 ..，不要求路径存在 */
function lb_backup_norm(string $path): string
{
    $path = str_replace('\\', '/', $path);
    if (!preg_match('#^(?:[A-Za-z]:)?/#', $path)) {
        $path = str_replace('\\', '/', (string)getcwd()) . '/' . $path;
    }
    $drive = '';
    if (preg_match('#^([A-Za-z]:)#', $path, $m)) {
        $drive = $m[1] . '/';
        $path = substr($path, strlen($m[1]));
    }
    $parts = [];
    foreach (explode('/', $path) as $seg) {
        if ($seg === '' || $seg === '.') {
            continue;
        }
        if ($seg === '..') {
            array_pop($parts);
            continue;
        }
        $parts[] = $seg;
    }
    return $drive . '/' . implode('/', $parts);
}

/* 目标目录是否落在 Web 根内。判不清就按「在根内」处理：宁可多加密，不可漏明文。 */
function lb_backup_inside_web(string $dir): bool
{
    $web = realpath(lb_backup_webroot());
    $web = $web !== false ? $web : lb_backup_norm(lb_backup_webroot());
    $target = realpath($dir);
    $target = $target !== false ? $target : lb_backup_norm($dir);
    if ($web === '' || $target === '') {
        return true;
    }
    $webCmp = DIRECTORY_SEPARATOR === '\\' ? strtolower($web) : $web;
    $targetCmp = DIRECTORY_SEPARATOR === '\\' ? strtolower($target) : $target;
    if ($targetCmp === $webCmp) {
        return true;
    }
    return strpos($targetCmp, rtrim($webCmp, '/\\') . DIRECTORY_SEPARATOR) === 0;
}

function lb_backup_ensure_dir(string $dir): bool
{
    if (is_dir($dir)) {
        return is_writable($dir);
    }
    if (@mkdir($dir, 0750, true) || is_dir($dir)) {
        return is_writable($dir);
    }
    return false;
}

/* 备份密钥：只认 config 的 backup_key → mail_secret。
 * 绝不能落到数据库里那把自动生成的密钥——那正是本批要切断的依赖。 */
function lb_backup_key(): string
{
    $cfg = [];
    try {
        $cfg = lb_config();
    } catch (Throwable $e) {
        return '';
    }
    if (!is_array($cfg)) {
        return '';
    }
    foreach (['backup_key', 'mail_secret'] as $name) {
        $value = isset($cfg[$name]) ? trim((string)$cfg[$name]) : '';
        if ($value !== '') {
            return $value;
        }
    }
    return '';
}

/* 把配置里的密钥归一成 32 字节：64 位 hex 直接转二进制，其它字符串按 sha256 派生 */
function lb_backup_crypt_key(): string
{
    $raw = lb_backup_key();
    if ($raw === '') {
        return '';
    }
    if (preg_match('/^[0-9a-fA-F]{64}$/', $raw)) {
        $bin = hex2bin($raw);
        return is_string($bin) ? $bin : '';
    }
    return hash('sha256', $raw, true);
}

/* 加密一段正文；不可用时返回空串（调用方据此拒绝写盘，绝不回落明文） */
function lb_backup_seal(string $plain): string
{
    $key = lb_backup_crypt_key();
    if ($key === '' || !function_exists('openssl_encrypt')) {
        return '';
    }
    $iv = random_bytes(12);
    $tag = '';
    $ct = @openssl_encrypt($plain, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, '', 16);
    if (!is_string($ct)) {
        return '';
    }
    return LB_BACKUP_ENC_PREFIX . base64_encode($iv . $tag . $ct);
}

/* 解密；不是本格式、密钥缺失或被篡改都返回空串 */
function lb_backup_open(string $enc): string
{
    if (strpos($enc, LB_BACKUP_ENC_PREFIX) !== 0) {
        return '';
    }
    $raw = base64_decode(substr($enc, strlen(LB_BACKUP_ENC_PREFIX)), true);
    if (!is_string($raw) || strlen($raw) <= 28) {
        return '';
    }
    $key = lb_backup_crypt_key();
    if ($key === '') {
        return '';
    }
    $pt = @openssl_decrypt(substr($raw, 28), 'aes-256-gcm', $key, OPENSSL_RAW_DATA,
        substr($raw, 0, 12), substr($raw, 12, 16));
    return is_string($pt) ? $pt : '';
}

/* 解析实际使用的目录与是否需要加密。
 * 返回 ['dir' => 目录, 'inside' => 是否在 Web 根内]。 */
function lb_backup_target(): array
{
    $cfg = [];
    try {
        $cfg = lb_config();
    } catch (Throwable $e) {
        $cfg = [];
    }
    $custom = is_array($cfg) ? trim((string)($cfg['backup_dir'] ?? '')) : '';
    $primary = $custom !== '' ? $custom : dirname(__DIR__, 2) . '/lifeboard-backups';

    if (lb_backup_ensure_dir($primary)) {
        return ['dir' => $primary, 'inside' => lb_backup_inside_web($primary)];
    }

    /* 回退：老目录还在 Web 根内，必须加密兜底 */
    $legacy = __DIR__ . '/../backups';
    lb_backup_ensure_dir($legacy);
    error_log('lifeboard backup: 备份目录未移出 Web 根（' . $primary . ' 不可写），已回退到 ' . $legacy);
    return ['dir' => $legacy, 'inside' => true];
}

function lb_backup_dir(): string
{
    $target = lb_backup_target();
    return $target['dir'];
}

/* 只认自己写出来的文件名，别的文件一概不碰。
 * 兼容历史命名 YYYY-MM-DD.php 与批 S 起的新命名 YYYY-MM-DD-<16hex>.php */
function lb_backup_is_mine(string $path): bool
{
    return (bool)preg_match('/^\d{4}-\d{2}-\d{2}(?:-[0-9a-f]{16})?\.php$/', basename($path));
}

/* 把查出来的 boards 行整理成备份结构。纯函数，方便单独验证。 */
function lb_backup_payload(array $rows, string $date, int $now): array
{
    $boards = [];
    foreach ($rows as $row) {
        if (!is_array($row) || !array_key_exists('user_id', $row) || !array_key_exists('data', $row)) {
            continue;
        }
        $data = json_decode((string)$row['data'], true);
        if (!is_array($data)) {
            continue;   // 坏数据跳过，别让一条坏记录毁掉整份备份
        }
        $boards[(string)$row['user_id']] = [
            'rev' => (int)($row['rev'] ?? 0),
            'data' => $data,
        ];
    }
    return ['at' => date('c', $now), 'date' => $date, 'boards' => $boards];
}

function lb_backup_write(string $dir, string $date, array $payload): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        return false;
    }
    if (!lb_backup_ensure_dir($dir)) {
        return false;
    }
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        return false;
    }

    /* 目录还在 Web 根内：必须加密。密钥不可用就放弃本次备份，绝不写明文。 */
    if (lb_backup_inside_web($dir)) {
        $json = lb_backup_seal($json);
        if ($json === '') {
            error_log('lifeboard backup: 备份目录在 Web 根内且没有可用密钥'
                . '（config 的 backup_key / mail_secret），拒绝写盘');
            return false;
        }
    }

    $final = $dir . '/' . $date . '-' . bin2hex(random_bytes(8)) . '.php';
    /* 临时文件也用 .php 结尾：万一写一半被访问，只会执行 exit，不会泄露半个文件 */
    $tmp = $dir . '/tmp-' . bin2hex(random_bytes(6)) . '.php';
    if (@file_put_contents($tmp, "<?php exit; ?>\n" . $json) === false) {
        return false;
    }
    @chmod($tmp, 0640);
    if (!@rename($tmp, $final)) {
        @unlink($tmp);
        return false;
    }
    @chmod($final, 0640);
    return true;
}

/* 读回备份：跳过首行的 exit 守卫；密文先解密，非密文按旧明文 JSON 解析 */
function lb_backup_read(string $file): ?array
{
    if (!is_file($file)) {
        return null;
    }
    $raw = @file_get_contents($file);
    if ($raw === false) {
        return null;
    }
    $pos = strpos($raw, "\n");
    if ($pos === false) {
        return null;
    }
    $body = trim(substr($raw, $pos + 1));
    if ($body === '') {
        return null;
    }
    if (strpos($body, LB_BACKUP_ENC_PREFIX) === 0) {
        $body = lb_backup_open($body);
        if ($body === '') {
            return null;
        }
    }
    $data = json_decode($body, true);
    return is_array($data) ? $data : null;
}

/* 清掉过期备份和写失败留下的临时文件，返回删了几个正式备份 */
function lb_backup_prune(string $dir, int $keepDays, int $now): int
{
    $removed = 0;
    $limit = $now - $keepDays * 86400;
    $files = glob($dir . '/*.php');
    if (!is_array($files)) {
        return 0;
    }
    foreach ($files as $file) {
        $base = basename($file);
        $mtime = @filemtime($file);
        if ($mtime === false) {
            continue;
        }
        if (strpos($base, 'tmp-') === 0) {
            if ($mtime < $now - 86400) {
                @unlink($file);   // 写一半留下的垃圾，超过一天就清
            }
            continue;
        }
        if (!lb_backup_is_mine($file)) {
            continue;
        }
        $ts = strtotime(substr($base, 0, 10) . ' 00:00:00');
        if ($ts !== false && $ts < $limit) {
            if (@unlink($file)) {
                $removed++;
            }
        }
    }
    return $removed;
}

/* 入口。一天最多备一份，当天已有且不超过半小时就跳过，
   所以正常使用下每天写盘十几次，不会每保存一次就落一遍。
   $pdo / $dir 只在测试时注入（用 SQLite 和临时目录），线上不传。 */
function lb_daily_backup(?PDO $pdo = null, ?string $dir = null): void
{
    try {
        $now = time();
        $date = date('Y-m-d', $now);
        if ($dir === null) {
            $target = lb_backup_target();
            $dir = $target['dir'];
        }

        /* 当天是否已有备份：新旧两种命名都以日期开头，glob 一次即可 */
        foreach ((array)glob($dir . '/' . $date . '*.php') as $existing) {
            if (!lb_backup_is_mine($existing)) {
                continue;
            }
            $mtime = @filemtime($existing);
            if ($mtime !== false && $mtime > $now - LB_BACKUP_MIN_GAP) {
                return;
            }
        }

        $rows = ($pdo !== null ? $pdo : lb_db())->query('SELECT user_id, data, rev FROM boards')->fetchAll();
        if (!$rows) {
            return;   // 还没有任何数据，没必要备
        }

        $payload = lb_backup_payload($rows, $date, $now);
        if (!$payload['boards']) {
            return;
        }

        if (lb_backup_write($dir, $date, $payload)) {
            lb_backup_prune($dir, LB_BACKUP_KEEP_DAYS, $now);
        }
    } catch (Throwable $e) {
        // 备份失败绝不能影响正常读写
        error_log('lifeboard backup: ' . $e->getMessage());
    }
}
