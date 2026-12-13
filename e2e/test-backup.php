<?php
/* 每日快照的单元验证：不连数据库，只测「整理 — 落盘 — 读回 — 清理 — 加密」这条链。
 * 运行：php e2e/test-backup.php
 *
 * 批 S / A2 起：
 *   - 文件名带 16 位随机后缀，目录在 Web 根外时不加密；
 *   - 目录退回 Web 根内时必须加密，密钥只来自 config（禁止库内 mail_secret_key）；
 *   - 触发点从「任意请求」收敛到 api.php 的 save / restore 两处（[7] 静态断言守住）。
 */
declare(strict_types=1);

define('LIFEBOARD_API', true);

/* 本测试不加载 bootstrap：给 lb_config 一个可切换的替身，[6] 用它模拟「有没有密钥」 */
$GLOBALS['TEST_BACKUP_CFG'] = ['backup_key' => str_repeat('ab', 32)];
if (!function_exists('lb_config')) {
    function lb_config(): array
    {
        return is_array($GLOBALS['TEST_BACKUP_CFG'] ?? null) ? $GLOBALS['TEST_BACKUP_CFG'] : [];
    }
}

require __DIR__ . '/../api/backup.php';

$pass = 0;
$fails = [];

function chk(string $name, bool $ok, string $detail = ''): void
{
    global $pass, $fails;
    if ($ok) {
        $pass++;
        echo "  \u{2713} {$name}\n";
    } else {
        $fails[] = $name . ($detail !== '' ? ' << ' . $detail : '');
        echo "  \u{2717} {$name}" . ($detail !== '' ? "  << {$detail}" : '') . "\n";
    }
}

/* 取目录里某个日期的正式备份（新命名与旧命名都认） */
function backup_files(string $dir, string $date): array
{
    $out = [];
    foreach ((array)glob($dir . '/' . $date . '*.php') as $f) {
        if (lb_backup_is_mine($f)) {
            $out[] = $f;
        }
    }
    return $out;
}

$dir = sys_get_temp_dir() . '/lb-backup-test-' . bin2hex(random_bytes(4));
$now = strtotime('2026-10-29 12:00:00');

/* ---------------- 1. 备份内容整理 ---------------- */
echo "\n[1] 内容整理\n";
$rows = [
    ['user_id' => '1', 'data' => '{"habits":[],"tasks":[]}', 'rev' => '7'],
    ['user_id' => '2', 'data' => '{"habits":[{"id":"h1"}],"tasks":[]}', 'rev' => '3'],
    ['user_id' => '3', 'data' => '{坏掉的 JSON', 'rev' => '1'],
    ['user_id' => '4', 'rev' => '1'],
    'not-an-array',
];
$payload = lb_backup_payload($rows, '2026-10-29', $now);
chk('坏数据和残缺行被跳过', count($payload['boards']) === 2, (string)count($payload['boards']));
chk('保留了合法用户', isset($payload['boards']['1'], $payload['boards']['2']));
chk('rev 转成整数', $payload['boards']['1']['rev'] === 7);
chk('数据被解析成数组', is_array($payload['boards']['2']['data']));
chk('记下了日期', $payload['date'] === '2026-10-29');
chk('空输入得到空 boards', lb_backup_payload([], '2026-10-29', $now)['boards'] === []);

/* ---------------- 2. 落盘（Web 根外：不加密） ---------------- */
echo "\n[2] 写文件（根外不加密）\n";
$ok = lb_backup_write($dir, '2026-10-29', $payload);
$files = backup_files($dir, '2026-10-29');
$file = $files[0] ?? '';
chk('写入成功', $ok && count($files) === 1 && is_file($file));
chk('文件名是「日期-16位十六进制」',
    (bool)preg_match('/^\d{4}-\d{2}-\d{2}-[0-9a-f]{16}\.php$/', basename($file)), basename($file));
$raw = $file !== '' ? (string)file_get_contents($file) : '';
chk('首行是 exit 守卫（公网访问也不会吐数据）', strpos($raw, '<?php exit; ?>') === 0, substr($raw, 0, 20));
chk('根外正文是合法 JSON', is_array(json_decode(trim(substr($raw, strpos($raw, "\n") + 1)), true)));
chk('根外不加密（能直接看到 boards 字段）', strpos($raw, '"boards"') !== false);
chk('没有留下临时文件', count((array)glob($dir . '/tmp-*.php')) === 0);
chk('拒绝非法日期', lb_backup_write($dir, '../../etc/passwd', $payload) === false);
chk('目录不存在时能自建', (function () use ($payload) {
    $d = sys_get_temp_dir() . '/lb-backup-mk-' . bin2hex(random_bytes(4)) . '/deep';
    $ok = lb_backup_write($d, '2026-10-29', $payload) && count(backup_files($d, '2026-10-29')) === 1;
    array_map('unlink', (array)glob($d . '/*'));
    @rmdir($d);
    @rmdir(dirname($d));
    return $ok;
})());

/* ---------------- 3. 读回 ---------------- */
echo "\n[3] 读回\n";
$back = $file !== '' ? lb_backup_read($file) : null;
chk('能读回', is_array($back));
chk('用户数一致', is_array($back) && count($back['boards']) === 2);
chk('内容一致', is_array($back) && $back['boards']['2']['data']['habits'][0]['id'] === 'h1');
chk('文件不存在返回 null', lb_backup_read($dir . '/1999-01-01.php') === null);
$badFile = $dir . '/broken.php';
file_put_contents($badFile, "<?php exit; ?>\n{不是 JSON");
chk('内容损坏返回 null', lb_backup_read($badFile) === null);
unlink($badFile);

/* 旧命名（明文）仍能读，兼容历史文件 */
$legacyRead = $dir . '/2026-10-27.php';
file_put_contents($legacyRead, "<?php exit; ?>\n" . json_encode($payload, JSON_UNESCAPED_UNICODE));
chk('历史明文命名仍能读回', (function () use ($legacyRead) {
    $p = lb_backup_read($legacyRead);
    return is_array($p) && count($p['boards']) === 2;
})());
unlink($legacyRead);

/* ---------------- 4. 清理 ---------------- */
echo "\n[4] 清理\n";
$old = $dir . '/2026-09-01.php';                                    // 旧命名，过期
$oldNew = $dir . '/2026-08-15-0123456789abcdef.php';                // 新命名，过期
$fresh = $dir . '/2026-10-28-0123456789abcdef.php';
file_put_contents($old, "<?php exit; ?>\n{}");
file_put_contents($oldNew, "<?php exit; ?>\n{}");
file_put_contents($fresh, "<?php exit; ?>\n{}");
$stale = $dir . '/tmp-deadbeef.php';
file_put_contents($stale, "<?php exit; ?>\n{}");
touch($stale, $now - 3 * 86400);
$keep = $dir . '/notes.php';
file_put_contents($keep, "<?php // 别删我");
file_put_contents($dir . '/readme.txt', 'x');

$removed = lb_backup_prune($dir, 30, $now);
chk('超过 30 天的旧命名被删掉', !is_file($old) && $removed === 2, 'removed=' . $removed);
chk('超过 30 天的新命名也被删掉', !is_file($oldNew));
chk('未过期的保留', is_file($fresh));
chk('过期的临时文件被清掉', !is_file($stale));
chk('不属于自己命名的文件不碰', is_file($keep));
chk('非 php 文件不碰', is_file($dir . '/readme.txt'));
chk('今天的备份还在', is_file($file));

/* 30 天边界：正好 30 天内的保留 */
file_put_contents($dir . '/2026-09-30.php', "<?php exit; ?>\n{}");
lb_backup_prune($dir, 30, $now);
chk('第 29 天（09-30）仍在保留期内', is_file($dir . '/2026-09-30.php'));

/* ---------------- 5. 完整链路（用 SQLite 顶替 MySQL 的 boards 表） ---------------- */
echo "\n[5] 完整链路\n";
if (!extension_loaded('pdo_sqlite')) {
    echo "  - 跳过（当前 PHP 没开 pdo_sqlite）\n";
} else {
    $db = new PDO('sqlite::memory:');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $db->exec('CREATE TABLE boards (user_id INTEGER PRIMARY KEY, data TEXT, rev INTEGER, updated_at INTEGER)');
    $ins = $db->prepare('INSERT INTO boards (user_id, data, rev, updated_at) VALUES (?, ?, ?, ?)');

    $bdir = sys_get_temp_dir() . '/lb-backup-e2e-' . bin2hex(random_bytes(4));
    $today = date('Y-m-d');

    lb_daily_backup($db, $bdir);
    chk('空库不生成备份', count(backup_files($bdir, $today)) === 0);

    $ins->execute([1, '{"habits":[],"tasks":[]}', 5, 1]);
    $ins->execute([2, '{"habits":[{"id":"h1"}],"tasks":[]}', 9, 2]);
    lb_daily_backup($db, $bdir);

    $todayFiles = backup_files($bdir, $today);
    chk('有数据后生成当天文件', count($todayFiles) === 1);
    $got = $todayFiles ? lb_backup_read($todayFiles[0]) : null;
    chk('两个用户都在里面', is_array($got) && count($got['boards']) === 2);
    chk('rev 与库里一致', is_array($got) && $got['boards']['2']['rev'] === 9,
        is_array($got) ? (string)$got['boards']['2']['rev'] : '');

    $count1 = count(backup_files($bdir, $today));
    lb_daily_backup($db, $bdir);
    chk('半小时内不重复写盘', count(backup_files($bdir, $today)) === $count1);

    /* 把当天文件都推到 1 小时前，再写一次应当新增一份带最新 rev 的 */
    foreach (backup_files($bdir, $today) as $f) {
        touch($f, time() - 3600);
    }
    clearstatcache();
    $db->exec('UPDATE boards SET rev = 10 WHERE user_id = 2');
    lb_daily_backup($db, $bdir);
    clearstatcache();
    $after = backup_files($bdir, $today);
    chk('过了间隔会新增一份', count($after) === $count1 + 1, 'count=' . count($after));
    $latest = null;
    foreach ($after as $f) {
        $latest = $latest === null ? $f : (filemtime($f) >= filemtime($latest) ? $f : $latest);
    }
    $got2 = $latest !== null ? lb_backup_read($latest) : null;
    chk('新备份是最新数据', is_array($got2) && $got2['boards']['2']['rev'] === 10,
        is_array($got2) ? (string)$got2['boards']['2']['rev'] : '');

    $db2 = new PDO('sqlite::memory:');
    $db2->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $threw = false;
    try {
        lb_daily_backup($db2, $bdir);   // 这张库没有 boards 表
    } catch (Throwable $e) {
        $threw = true;
    }
    chk('查库出错不会把异常抛给调用方', !$threw);

    array_map('unlink', (array)glob($bdir . '/*.php'));
    @rmdir($bdir);
    $db = null;
    $db2 = null;
}

/* ---------------- 6. 回退分支：Web 根内必须加密 ---------------- */
echo "\n[6] 回退分支：Web 根内必须加密\n";
$inside = __DIR__ . '/.tmp-backup-inside-' . bin2hex(random_bytes(3));
@mkdir($inside, 0750, true);
chk('测试目录确实被判为 Web 根内', lb_backup_inside_web($inside));

$payloadIn = lb_backup_payload([
    ['user_id' => '9', 'data' => '{"habits":[{"id":"secret"}],"tasks":[]}', 'rev' => '4'],
], '2026-10-29', $now);

$GLOBALS['TEST_BACKUP_CFG'] = ['backup_key' => str_repeat('cd', 32)];
$okIn = lb_backup_write($inside, '2026-10-29', $payloadIn);
$inFiles = backup_files($inside, '2026-10-29');
chk('根内写入成功', $okIn && count($inFiles) === 1);
$inFile = $inFiles[0] ?? '';
$inRaw = $inFile !== '' ? (string)file_get_contents($inFile) : '';
chk('根内文件名同样带 16 位随机后缀',
    (bool)preg_match('/^\d{4}-\d{2}-\d{2}-[0-9a-f]{16}\.php$/', basename($inFile)), basename($inFile));
chk('根内首行仍是 exit 守卫', strpos($inRaw, '<?php exit; ?>') === 0);
chk('根内落盘不含 boards 明文', strpos($inRaw, '"boards"') === false && strpos($inRaw, 'secret') === false);
chk('根内落盘是 LBK1 密文', strpos($inRaw, 'LBK1:') !== false);
$backIn = $inFile !== '' ? lb_backup_read($inFile) : null;
chk('加密备份能读回', is_array($backIn) && count($backIn['boards']) === 1);
chk('加密备份内容正确', is_array($backIn) && $backIn['boards']['9']['data']['habits'][0]['id'] === 'secret');

/* 密钥被清空 → 拒绝写盘，绝不回落明文 */
$GLOBALS['TEST_BACKUP_CFG'] = [];
$beforeCnt = count(backup_files($inside, '2026-10-29'));
$okNoKey = lb_backup_write($inside, '2026-10-29', $payloadIn);
chk('根内无密钥时拒绝写盘', $okNoKey === false && count(backup_files($inside, '2026-10-29')) === $beforeCnt);

/* 只用 mail_secret 也能加密（第二条来源） */
$GLOBALS['TEST_BACKUP_CFG'] = ['mail_secret' => str_repeat('ef', 32)];
$okMail = lb_backup_write($inside, '2026-10-30', $payloadIn);
$mailFiles = backup_files($inside, '2026-10-30');
chk('缺 backup_key 时回落到 mail_secret 加密', $okMail && count($mailFiles) === 1);
chk('mail_secret 路线能读回', $mailFiles && is_array(lb_backup_read($mailFiles[0])));

/* 篡改密文 → 读不出 */
$GLOBALS['TEST_BACKUP_CFG'] = ['backup_key' => str_repeat('cd', 32)];
if ($inFile !== '') {
    $tampered = $inside . '/2026-09-09-' . bin2hex(random_bytes(8)) . '.php';
    $cut = substr($inRaw, 0, -12) . 'AAAAAAAAAAAA';
    file_put_contents($tampered, $cut);
    chk('密文被篡改后读回 null', lb_backup_read($tampered) === null);
    @unlink($tampered);
}

array_map('unlink', (array)glob($inside . '/*'));
@rmdir($inside);
$GLOBALS['TEST_BACKUP_CFG'] = ['backup_key' => str_repeat('ab', 32)];

/* ---------------- 7. 静态结构断言（不依赖库与网络） ---------------- */
echo "\n[7] 静态结构断言\n";
$apiSrc = (string)file_get_contents(__DIR__ . '/../api.php');
$callCount = substr_count($apiSrc, 'lb_daily_backup(');
chk('api.php 恰好两处 lb_daily_backup(', $callCount === 2, (string)$callCount);

$posSwitch = strpos($apiSrc, 'switch ($action)');
$posRestore = strpos($apiSrc, "case 'restore':");
$posSave = strpos($apiSrc, "case 'save':");
$posProfile = strpos($apiSrc, "case 'profile_save':");
$calls = [];
if (preg_match_all('/lb_daily_backup\(\);/', $apiSrc, $m, PREG_OFFSET_CAPTURE)) {
    foreach ($m[0] as $hit) {
        $calls[] = (int)$hit[1];
    }
}
chk('两处都是无参调用（不带注入的库/目录）', count($calls) === 2);
chk('顶层 switch 之后才有调用（无裸调用）', $calls && $posSwitch !== false && $calls[0] > $posSwitch);
chk('一处落在 case restore 内',
    count($calls) === 2 && $posRestore !== false && $posSave !== false
    && $calls[0] > $posRestore && $calls[0] < $posSave);
chk('一处落在 case save 内',
    count($calls) === 2 && $posSave !== false && $posProfile !== false
    && $calls[1] > $posSave && $calls[1] < $posProfile);

$bkSrc = (string)file_get_contents(__DIR__ . '/../api/backup.php');
chk('backup.php 不引用库内密钥 mail_secret_key', strpos($bkSrc, 'mail_secret_key') === false);
chk('backup.php 密钥只认 config 的 backup_key / mail_secret',
    strpos($bkSrc, "'backup_key'") !== false && strpos($bkSrc, "'mail_secret'") !== false);
chk('backup.php 明确「无密钥拒绝写盘」', strpos($bkSrc, '拒绝写盘') !== false);

/* ---------------- 收尾 ---------------- */
array_map('unlink', (array)glob($dir . '/*'));
@rmdir($dir);

echo "\n" . str_repeat('=', 46) . "\n";
echo 'PASS ' . $pass . ' / ' . ($pass + count($fails)) . "\n";
if ($fails) {
    foreach ($fails as $f) {
        echo '  FAIL: ' . $f . "\n";
    }
    exit(1);
}
echo "快照逻辑全部通过\n";
