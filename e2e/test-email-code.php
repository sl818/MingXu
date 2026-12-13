<?php
/* 验证码三件套（限流 / 发码 / 消费）的桩验证：SQLite 顶替 MySQL，不连真实库。
 * 运行：php e2e/test-email-code.php
 *
 * 覆盖批 S2 / A4 的后端核心：
 *   - 三重限流（60 秒 / 邮箱日上限 / IP 日上限）只有一份实现，两个入口共用；
 *   - 验证码只存 sha256、只能用一次、重发即废、过期失效、跨用途不通用；
 *   - profile_save 的编排顺序（先密码、后验证码）与会话纪元推进，用源码断言守住。
 * 不覆盖：真实的 200 路径、双会话 401 —— 那些需要 MySQL 与会话，见交付说明。
 */
declare(strict_types=1);

define('LIFEBOARD_ACTIONS_ONLY', true);
ob_start();
require __DIR__ . '/../api.php';
ob_end_clean();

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

if (!extension_loaded('pdo_sqlite')) {
    echo "跳过：当前 PHP 没开 pdo_sqlite\n";
    exit(0);
}

$pdo = new PDO('sqlite::memory:');
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$pdo->exec('CREATE TABLE email_codes ('
    . 'id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, purpose TEXT NOT NULL,'
    . ' code_hash TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, ip TEXT, created_at TEXT)');

$ins = $pdo->prepare('INSERT INTO email_codes (email, purpose, code_hash, expires_at, ip, created_at)'
    . ' VALUES (?, ?, ?, ?, ?, ?)');

function seed(PDOStatement $stmt, string $email, string $purpose, int $agoSeconds, string $ip = ''): void
{
    $stmt->execute([$email, $purpose, hash('sha256', 'seed'), date('Y-m-d H:i:s', time() + 600),
        $ip, date('Y-m-d H:i:s', time() - $agoSeconds)]);
}

/* ---------------- 1. 三重限流 ---------------- */
echo "\n[1] 三重限流（两个入口共用一套阈值）\n";
chk('空表放行', lb_code_limit_guard($pdo, 'a@x.com', '1.2.3.4') === null);

seed($ins, 'a@x.com', 'register', 30, '1.2.3.4');
$g = lb_code_limit_guard($pdo, 'a@x.com', '1.2.3.4');
chk('同邮箱 60 秒内重复发 → too_fast', is_array($g) && $g[2] === 'too_fast', is_array($g) ? $g[2] : 'null');

$pdo->exec('DELETE FROM email_codes');
for ($i = 0; $i < 10; $i++) {
    seed($ins, 'b@x.com', 'register', 3600 + $i, '2.2.2.2');
}
$g = lb_code_limit_guard($pdo, 'b@x.com', '2.2.2.2');
chk('同邮箱当天第 11 条 → email_quota', is_array($g) && $g[2] === 'email_quota', is_array($g) ? $g[2] : 'null');

$pdo->exec('DELETE FROM email_codes');
for ($i = 0; $i < 20; $i++) {
    seed($ins, 'u' . $i . '@x.com', 'register', 3600 + $i, '9.9.9.9');
}
$g = lb_code_limit_guard($pdo, 'fresh@x.com', '9.9.9.9');
chk('同 IP 当天第 21 条 → ip_quota', is_array($g) && $g[2] === 'ip_quota', is_array($g) ? $g[2] : 'null');

/* ---------------- 2. 发码与消费 ---------------- */
echo "\n[2] 发码与消费\n";
$pdo->exec('DELETE FROM email_codes');
$code = lb_code_issue($pdo, 'c@x.com', 'email_change', '5.5.5.5');
chk('发码是 6 位数字', (bool)preg_match('/^\d{6}$/', $code), $code);

$row = $pdo->query('SELECT code_hash, used_at, purpose FROM email_codes ORDER BY id DESC LIMIT 1')->fetch();
chk('库里只存 sha256', $row['code_hash'] === hash('sha256', $code));
chk('库里没有明文码', strpos((string)$row['code_hash'], $code) === false);
chk('新码未使用', $row['used_at'] === null);
chk('purpose 记为 email_change', $row['purpose'] === 'email_change');

chk('find 能找到', lb_code_find($pdo, 'c@x.com', 'email_change', $code) > 0);
chk('跨用途找不到（register 不通用）', lb_code_find($pdo, 'c@x.com', 'register', $code) === 0);
chk('错码找不到', lb_code_find($pdo, 'c@x.com', 'email_change', '000000') === 0);

chk('首次消费成功', lb_code_consume($pdo, 'c@x.com', 'email_change', $code));
chk('同码第二次消费失败（只能一次）', !lb_code_consume($pdo, 'c@x.com', 'email_change', $code));

/* ---------------- 3. 重发作废旧码 ---------------- */
echo "\n[3] 重发与过期\n";
$pdo->exec('DELETE FROM email_codes');
$c1 = lb_code_issue($pdo, 'd@x.com', 'email_change', '');
$c2 = lb_code_issue($pdo, 'd@x.com', 'email_change', '');
chk('重发后旧码失效', lb_code_find($pdo, 'd@x.com', 'email_change', $c1) === 0);
chk('重发后新码可用', lb_code_find($pdo, 'd@x.com', 'email_change', $c2) > 0);

$pdo->exec('DELETE FROM email_codes');
$ins->execute(['e@x.com', 'email_change', hash('sha256', '123456'),
    date('Y-m-d H:i:s', time() - 1), '', date('Y-m-d H:i:s', time() - 700)]);
chk('过期码无效', !lb_code_consume($pdo, 'e@x.com', 'email_change', '123456'));
chk('过期码未被标记使用', (bool)(int)$pdo->query('SELECT COUNT(*) FROM email_codes WHERE used_at IS NULL')->fetchColumn());

/* ---------------- 4. 源码断言：编排与「不复制阈值」 ---------------- */
echo "\n[4] 源码断言\n";
$src = (string)file_get_contents(__DIR__ . '/../api.php');

$start = strpos($src, "case 'profile_save':");
$end = strpos($src, "case 'change_password':");
$seg = ($start !== false && $end !== false && $end > $start) ? substr($src, $start, $end - $start) : '';
chk('能截取到 profile_save 段', $seg !== '');

$posEmailChanged = strpos($seg, '$email === $oldEmail');
$posPwd = strpos($seg, 'password_verify');
$posConsume = strpos($seg, 'lb_code_consume');
chk('只改昵称有独立分支', $posEmailChanged !== false);
chk('改邮箱先校验密码', strpos($seg, 'if (!password_verify(') !== false);
chk('密码校验在消费验证码之前（密码错不烧码）',
    $posPwd !== false && $posConsume !== false && $posPwd < $posConsume);
chk('改邮箱推进 session_epoch', strpos($seg, 'session_epoch = ?') !== false);
chk('当前会话同步新纪元（本机不掉线）', strpos($seg, '$_SESSION[\'epoch\'] = $newEpoch') !== false);
chk('旧邮箱通知不阻塞主流程', strpos($seg, 'error_log') !== false && strpos($seg, 'lb_secure_mail_send') !== false);

chk('限流函数只定义一次', substr_count($src, 'function lb_code_limit_guard(') === 1);
chk('两个入口都调限流（定义 1 + 调用 2）', substr_count($src, 'lb_code_limit_guard(') === 3,
    (string)substr_count($src, 'lb_code_limit_guard('));
chk('阈值码只出现一份：too_fast', substr_count($src, "'too_fast'") === 1,
    (string)substr_count($src, "'too_fast'"));
chk('阈值码只出现一份：email_quota', substr_count($src, "'email_quota'") === 1);
chk('阈值码只出现一份：ip_quota', substr_count($src, "'ip_quota'") === 1);
chk('email_change_code 用同一套发码函数', substr_count($src, 'lb_code_issue(') === 3,
    (string)substr_count($src, 'lb_code_issue('));

/* ---------------- 5. 测试开关只能由测试定义 ---------------- */
echo "\n[5] 测试开关的边界（LIFEBOARD_ACTIONS_ONLY）\n";
/* 批 S 放行时统筹附的约束：define 只允许出现在 e2e/ 下。
   理由：api.php 用 defined() 判定，请求侧改不了常量；但一旦有人从产品代码里定义它，
   等于给整站开一个「跳过安装锁与路由」的后门。 */
$root = dirname(__DIR__);
$needle = "define('LIFEBOARD_ACTIONS_ONLY'";
$productFiles = array_merge(
    [$root . '/api.php', $root . '/index.html', $root . '/home.html', $root . '/service-worker.js'],
    (array)glob($root . '/api/*.php'),
    (array)glob($root . '/tools/*.php'),
    (array)glob($root . '/install/*.php'),
    (array)glob($root . '/assets/*.js'),
    (array)glob($root . '/assets/*/*.js')
);
$bad = [];
foreach ($productFiles as $p) {
    if (is_file($p) && strpos((string)file_get_contents($p), $needle) !== false) {
        $bad[] = str_replace('\\', '/', substr($p, strlen($root) + 1));
    }
}
chk('产品代码里没有定义该开关（api.php / api / tools / install / assets / 两个 html）',
    $bad === [], implode(',', $bad));

$e2eDefs = [];
foreach ((array)glob($root . '/e2e/*.php') as $p) {
    if (strpos((string)file_get_contents($p), $needle) !== false) {
        $e2eDefs[] = basename($p);
    }
}
chk('全仓只有 e2e/ 下定义，且只有 test-email-code.php', $e2eDefs === ['test-email-code.php'],
    implode(',', $e2eDefs));
chk('api.php 只判定、不定义', strpos($src, $needle) === false
    && strpos($src, "defined('LIFEBOARD_ACTIONS_ONLY')") !== false);

echo "\n" . str_repeat('=', 46) . "\n";
echo 'PASS ' . $pass . ' / ' . ($pass + count($fails)) . "\n";
if ($fails) {
    foreach ($fails as $f) {
        echo '  FAIL: ' . $f . "\n";
    }
    exit(1);
}
echo "验证码链路全部通过\n";
