<?php
/**
 * 邮件层单测。只测纯逻辑与本地加解密，不发真实 SMTP 请求。
 *
 * 运行：
 *   php -d extension_dir=<php>/ext -d extension=openssl e2e/test-mailer.php
 */

define('LIFEBOARD_API', 1);

/* 便携 PHP 默认不带 openssl，缺了会让「加密组件可用」等 4 项直接红。
   这里显式提示，避免把环境问题误读成代码缺陷。 */
if (!function_exists('openssl_encrypt')) {
    echo "警告：当前 PHP 未加载 openssl，加密相关用例会失败。
";
    echo "      用 -d extension_dir=<php>/ext -d extension=openssl 重跑。

";
}

/* secret_box / mailer 依赖 bootstrap 里的两个小工具，这里给最小替身，
   避免测试去连真实数据库。mail_secret 固定值只用于本测试进程；
   批 C（2026-12-13）起这两处改为读全局，[9] 要切换「config 有密钥 / 只有库内密钥」两种现场。 */
$GLOBALS['TEST_MAIL_SECRET'] = str_repeat('a', 64);
$GLOBALS['TEST_SETTINGS'] = [];

function lb_config(): array
{
    return ['mail_secret' => (string)$GLOBALS['TEST_MAIL_SECRET']];
}
function lb_strlen(string $value): int
{
    return function_exists('mb_strlen') ? (int)mb_strlen($value, 'UTF-8') : strlen($value);
}
/* 独立测试没有 bootstrap，给 lb_setting 一个最小替身：默认返回 $default（站点名/配置都回落默认），
   只有测试显式塞进 TEST_SETTINGS 的键才给值。 */
function lb_setting(string $key, string $default = ''): string
{
    return (string)($GLOBALS['TEST_SETTINGS'][$key] ?? $default);
}
/* secret_box 在「库里没有密钥」时会生成并落库；这个替身只写进程内数组，不碰数据库。 */
function lb_save_settings(array $kv): void
{
    foreach ($kv as $k => $v) {
        $GLOBALS['TEST_SETTINGS'][$k] = $v;
    }
}

require __DIR__ . '/../api/secret_box.php';
require __DIR__ . '/../api/mailer.php';

/* 子进程模式（[9] 用）：lb_secret_key() 用函数静态变量缓存，首次调用后就固定，
   一个进程里无法再切换密钥来源。要分别观察「config 路线」与「库内密钥路线」，
   只能各起一个子进程跑往返。用法：php e2e/test-mailer.php --secret-route db */
if (($argv[1] ?? '') === '--secret-route') {
    $route = $argv[2] ?? 'cfg';
    if ($route === 'db') {
        $GLOBALS['TEST_MAIL_SECRET'] = '';
        $GLOBALS['TEST_SETTINGS'] = ['mail_secret_key' => str_repeat('b', 64)];
    }
    $plain = 'route-' . $route;
    $enc = lb_secret_encrypt($plain);
    $good = ($enc !== '' && lb_secret_decrypt($enc) === $plain);
    echo $good ? 'OK ' . $enc : 'FAIL';
    exit($good ? 0 : 1);
}

$pass = 0;
$fail = 0;

function chk(string $name, $cond, string $note = ''): void
{
    global $pass, $fail;
    if ($cond) {
        $pass++;
        echo "  ✓ " . $name . PHP_EOL;
    } else {
        $fail++;
        echo "  ✗ " . $name . ($note !== '' ? '  [' . $note . ']' : '') . PHP_EOL;
    }
}

echo "[1] SMTP 主机校验（防 SSRF）" . PHP_EOL;
/* 批 S / A3 起 host 校验会解析 DNS。这里一律传桩，单测不联网、不受解析器环境影响。 */
chk('smtp.qq.com 通过（解析到公网）', lb_mail_host_ok('smtp.qq.com', ['157.148.54.32', '2408:8756:f50:200f::4b']));
chk('smtp.exmail.qq.com 通过', lb_mail_host_ok('smtp.exmail.qq.com', ['1.2.3.4']));
chk('空串拒绝', !lb_mail_host_ok(''));
chk('IPv4 拒绝', !lb_mail_host_ok('127.0.0.1'));
chk('IPv6 拒绝', !lb_mail_host_ok('::1'));
chk('localhost 拒绝', !lb_mail_host_ok('localhost'));
chk('.local 内网域名拒绝', !lb_mail_host_ok('mail.local'));
chk('带端口的写法拒绝', !lb_mail_host_ok('smtp.qq.com:465'));
chk('乱字符拒绝', !lb_mail_host_ok('not a host'));
chk('解析为空拒绝（NXDOMAIN 给空数组）', !lb_mail_host_ok('nx.example.com', []));
chk('解析到 127.0.0.1 拒绝', !lb_mail_host_ok('mail.example.com', ['127.0.0.1']));
chk('解析到 10.0.0.5 拒绝', !lb_mail_host_ok('mail.corp.com', ['10.0.0.5']));
chk('解析到 172.16.3.9 拒绝', !lb_mail_host_ok('mail.corp.com', ['172.16.3.9']));
chk('解析到 192.168.1.1 拒绝', !lb_mail_host_ok('mail.corp.com', ['192.168.1.1']));
chk('解析到 169.254.169.254 拒绝（云元数据）', !lb_mail_host_ok('meta.example.com', ['169.254.169.254']));
chk('解析到 0.0.0.0 拒绝', !lb_mail_host_ok('zero.example.com', ['0.0.0.0']));
chk('解析到 100.64.0.1 拒绝（CGNAT）', !lb_mail_host_ok('cgnat.example.com', ['100.64.0.1']));
chk('解析到 ::1 拒绝', !lb_mail_host_ok('v6.example.com', ['::1']));
chk('解析到 fc00::1 拒绝', !lb_mail_host_ok('v6.example.com', ['fc00::1']));
chk('解析到 fe80::1 拒绝', !lb_mail_host_ok('v6.example.com', ['fe80::1']));
chk('解析到 IPv4-mapped 内网拒绝', !lb_mail_host_ok('v6.example.com', ['::ffff:127.0.0.1']));
chk('多条里只要一条内网就拒', !lb_mail_host_ok('mixed.example.com', ['1.2.3.4', '10.1.1.1']),
    '1.2.3.4 + 10.1.1.1');
chk('公网 IPv4 + IPv6 同时通过', lb_mail_host_ok('ok.example.com', ['1.2.3.4', '2408:8756:f50:200f::4b']));
chk('IP 判定：8.8.8.8 是公网', lb_mail_ip_public('8.8.8.8'));
chk('IP 判定：192.168.0.1 不是公网', !lb_mail_ip_public('192.168.0.1'));
chk('IP 判定：非法字符串不算公网', !lb_mail_ip_public('not-an-ip'));

echo PHP_EOL . "[2] 端口 / 协议 / 发件人" . PHP_EOL;
chk('465 允许', lb_mail_port_ok(465));
chk('587 允许', lb_mail_port_ok(587));
chk('80 拒绝', !lb_mail_port_ok(80));
chk('ssl 允许', lb_mail_secure_ok('ssl'));
chk('tls 允许', lb_mail_secure_ok('tls'));
chk('none 拒绝（批 S / A3：不再允许明文投递）', !lb_mail_secure_ok('none'));
chk('starttls 拒绝（界面值必须统一）', !lb_mail_secure_ok('starttls'));
chk('发件人与用户名一致通过', lb_mail_from_ok('a@qq.com', 'a@qq.com'));
chk('大小写不同仍视为同一账号', lb_mail_from_ok('A@qq.com', 'a@qq.com'));
chk('冒用别的发件人被挡', !lb_mail_from_ok('b@qq.com', 'a@qq.com'));
chk('非邮箱被挡', !lb_mail_from_ok('notmail', 'notmail'));

echo PHP_EOL . "[3] QQ 官方报错翻译" . PHP_EOL;
$v = lb_mail_explain(535, 'Authentication failed', 'auth');
chk('535 指向授权码', strpos($v['msg'], '16 位授权码') !== false && strpos($v['msg'], '不是 QQ 登录密码') !== false, $v['msg']);
chk('535 提示改密码后授权码失效', strpos($v['msg'], '旧授权码会全部失效') !== false, $v['msg']);
$v = lb_mail_explain(550, 'Invalid "From" found in header');
chk('550 Invalid From 指向发件人一致', strpos($v['msg'], '必须和登录账号完全一致') !== false, $v['msg']);
$v = lb_mail_explain(550, 'Sender frequency limited');
chk('550 frequency 指向账号级限流', strpos($v['msg'], '换 IP 或换域名都没用') !== false, $v['msg']);
chk('250 判成功', lb_mail_explain(250, 'ok')['ok']);
chk('421 提示稍后再试', strpos(lb_mail_explain(421, 'service unavailable')['msg'], '稍后再试') !== false);
chk('0 = 连接超时', strpos(lb_mail_explain(0, '')['msg'], '超时') !== false);

echo PHP_EOL . "[4] MIME 编码" . PHP_EOL;
chk('中文主题走 RFC2047', strpos(lb_mail_header_text('该吃药了'), '=?UTF-8?B?') === 0);
chk('纯 ASCII 主题不编码', lb_mail_header_text('Test Mail') === 'Test Mail');
chk('主题里的换行被剥掉', strpos(lb_mail_header_text("a\r\nBcc: x@y.com"), "\n") === false);
$wrapped = lb_mail_body_b64(str_repeat('用药提醒内容', 200));
$lines = explode("\r\n", $wrapped);
$max = 0;
foreach ($lines as $line) {
    $max = max($max, strlen($line));
}
chk('base64 每行不超过 76 列', $max <= 76, 'max=' . $max);
chk('base64 往返一致', base64_decode(str_replace("\r\n", '', $wrapped), true) === str_repeat('用药提醒内容', 200));

echo PHP_EOL . "[5] 授权码加解密" . PHP_EOL;
chk('加密组件可用', lb_secret_ready());
$enc = lb_secret_encrypt('abcdefghijklmnop');
chk('密文非空', $enc !== '');
chk('密文不含明文授权码', strpos($enc, 'abcdefghijklmnop') === false);
chk('解密回到原文', lb_secret_decrypt($enc) === 'abcdefghijklmnop');
chk('密文被篡改后解密失败', lb_secret_decrypt(substr($enc, 0, -4) . 'AAAA') === '');
chk('中文授权码往返一致', lb_secret_decrypt(lb_secret_encrypt('授权码中文测试')) === '授权码中文测试');
chk('空串不加密', lb_secret_encrypt('') === '');

echo PHP_EOL . "[6] 发送前的配置拦截（不发网络）" . PHP_EOL;
$base = [
    'host' => 'smtp.qq.com', 'port' => 465, 'secure' => 'ssl',
    'user' => 'a@qq.com', 'from' => 'a@qq.com', 'name' => '明序', 'secret' => 'x',
];
$why = '';
chk('合法配置的各项校验都通过',
    lb_mail_host_ok($base['host'], ['157.148.54.32']) && lb_mail_port_ok($base['port'])
    && lb_mail_secure_ok($base['secure']) && lb_mail_from_ok($base['from'], $base['user']));
$bad = $base;
$bad['host'] = '127.0.0.1';
lb_mail_send($bad, 'a@qq.com', '主题', '正文', $why);
chk('内网地址被挡', strpos($why, '只能用') !== false, $why);
$bad = $base;
$bad['port'] = 80;
lb_mail_send($bad, 'a@qq.com', '主题', '正文', $why);
chk('非 SMTP 端口被挡', strpos($why, '端口只能用') !== false, $why);
$bad = $base;
$bad['from'] = 'b@qq.com';
lb_mail_send($bad, 'a@qq.com', '主题', '正文', $why);
chk('发件人不一致被挡（550 Invalid From 的预防）', strpos($why, '必须和用户名') !== false, $why);
$bad = $base;
$bad['user'] = 'notmail';
lb_mail_send($bad, 'a@qq.com', '主题', '正文', $why);
chk('用户名不是完整邮箱被挡', strpos($why, '完整邮箱地址') !== false, $why);

echo PHP_EOL . '[7] 通知邮件 HTML 卡片（v211）' . PHP_EOL;
$card = lb_notify_mail_card('该吃药了 <x>', "阿莫西林 1片\n记得饭后", '明序 · 测试', 'green');
chk('卡片是 HTML', strpos($card, '<div') === 0);
chk('标题被转义', strpos($card, '&lt;x&gt;') !== false && strpos($card, '<x>') === false);
chk('换行转成 br', strpos($card, '阿莫西林 1片<br') !== false);
chk('主题色生效', strpos($card, '#0c6e42') !== false);
chk('页脚写入', strpos($card, '明序 · 测试') !== false);
/* v285/v286：卡片带明序 logo（base64 PNG 内嵌），标题与 logo 同行、不再有独立站点名行 */
chk('卡片带 logo（base64 PNG 内嵌）', strpos($card, 'data:image/png;base64,') !== false);
chk('标题与 logo 同行（标题仍在卡片里）', strpos($card, '该吃药了') !== false);
chk('不再有独立站点名行（「明序」仅 logo alt + 页脚两处）', substr_count($card, '明序') === 2);
/* v284：主题色支持任意 hex（选色器），大小写归一；非法值回落默认蓝 */
$card_hex = lb_notify_mail_card('标题', '正文', '', '#B3261E');
chk('自定义 hex 主题色生效（大小写归一）', strpos($card_hex, '#b3261e') !== false);
$card_bad = lb_notify_mail_card('标题', '正文', '', '不存在的色');
chk('非法主题色回落默认蓝', strpos($card_bad, '#2C68FF') !== false);

echo PHP_EOL . '[8] 提醒邮件收件人 = 账号邮箱，不是发件邮箱（v260）' . PHP_EOL;
if (!extension_loaded('pdo_sqlite')) {
    echo "  - 跳过：当前 PHP 未加载 pdo_sqlite" . PHP_EOL;
} else {
    /* 真实场景：用户拿专用发信邮箱（SMTP 登录）发提醒，收件应是账号绑定的主邮箱。
       v258 及以前把 SMTP 账号当收件人，提醒全进了发件箱自己。 */
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT)');
    $pdo->exec("INSERT INTO users (id, email) VALUES (1, 'me@example.com'), (2, ''), (3, 'not-an-email')");

    chk('收件人取 users.email', lb_mail_recipient($pdo, 1) === 'me@example.com', lb_mail_recipient($pdo, 1));
    chk('账号邮箱为空返回空串（调用方回落 SMTP 账号）', lb_mail_recipient($pdo, 2) === '');
    chk('账号邮箱非法返回空串', lb_mail_recipient($pdo, 3) === '');
    chk('用户不存在返回空串', lb_mail_recipient($pdo, 99) === '');

    /* 多用户隔离：每个 uid 取自己的资料邮箱，绝不复用别人的（也不许写死某个地址） */
    $pdo->exec("INSERT INTO users (id, email) VALUES (4, 'other@example.org')");
    chk('两个用户各取各的邮箱',
        lb_mail_recipient($pdo, 1) === 'me@example.com'
        && lb_mail_recipient($pdo, 4) === 'other@example.org',
        lb_mail_recipient($pdo, 1) . ' / ' . lb_mail_recipient($pdo, 4));

    /* 直接锁住接线：源码里那行不能再出现 lb_mail_send($cfg, $cfg['user'] */
    $src = (string)file_get_contents(__DIR__ . '/../api/mailer.php');
    chk('发信调用不再把 SMTP 账号当收件人',
        strpos($src, "lb_mail_send(\$cfg, \$cfg['user']") === false);
    chk('发信调用改用 lb_mail_recipient', strpos($src, 'lb_mail_recipient($pdo, $uid)') !== false);
}

echo PHP_EOL . '[9] mail_secret 的两条来源：config 优先，库内密钥兜底（批 C）' . PHP_EOL;
/* 安装器此前只写 app_key（全仓零读取方），真正的密钥永远落在 app_settings.mail_secret_key，
   与密文同库——DB 一泄露全解。批 C 让新装站点把随机密钥写进 config.php 的 mail_secret，
   老站（已安装）仍靠库内密钥。两条路都要能往返，且 config 有值时库里的值不得参与。 */
$routeOut = static function (string $route): array {
    $cmd = escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(__FILE__) . ' --secret-route ' . $route;
    $out = [];
    $rc = 0;
    exec($cmd . ' 2>&1', $out, $rc);
    return [$rc, trim(implode("\n", $out))];
};
[$rcCfg, $outCfg] = $routeOut('cfg');
chk('config 路线：子进程里加密 → 解密回到原文', $rcCfg === 0 && strpos($outCfg, 'OK ') === 0, $outCfg);
[$rcDb, $outDb] = $routeOut('db');
chk('库内密钥路线（mail_secret 为空、settings 有 mail_secret_key）：同样能往返',
    $rcDb === 0 && strpos($outDb, 'OK ') === 0, $outDb);

/* 两条路的密文互不通用：本进程缓存的是 config 密钥（section [5] 已用过），
   拿它去解「库内密钥路线」的密文必须失败——失败才说明 config 有值时库里的值没参与。 */
$dbCt = substr($outDb, 3);
chk('config 密钥解不开库内密钥路线的密文（两把不混用）', $dbCt !== '' && lb_secret_decrypt($dbCt) === '');

/* 结构性兜底：源码里 config 分支必须在库内分支之前 return，顺序反了上面这条就形同虚设 */
$boxSrc = (string)file_get_contents(__DIR__ . '/../api/secret_box.php');
$posCfg = strpos($boxSrc, "\$cfg['mail_secret']");
$posDb = strpos($boxSrc, "lb_setting('mail_secret_key'");
chk('源码里 config 分支先于库内分支', $posCfg !== false && $posDb !== false && $posCfg < $posDb);

echo PHP_EOL . '[10] 保存配置：换服务器 / 换账号 / 明文协议（A3）' . PHP_EOL;
if (!extension_loaded('pdo_sqlite')) {
    echo "  - 跳过：当前 PHP 未加载 pdo_sqlite" . PHP_EOL;
} else {
    /* 只测「校验阶段就拒绝」的路径：真正的 INSERT ... ON DUPLICATE KEY 是 MySQL 语法，
       SQLite 跑不了，所以成功落库那条留给线上真环境验证。 */
    $pdo = new PDO('sqlite::memory:');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('CREATE TABLE user_mail_config (user_id INTEGER PRIMARY KEY, smtp_host TEXT, smtp_port INTEGER,'
        . ' smtp_secure TEXT, smtp_user TEXT, from_email TEXT, from_name TEXT, secret_enc TEXT,'
        . ' enabled INTEGER, last_error TEXT, last_test_at TEXT, updated_at TEXT)');
    $pdo->exec("INSERT INTO user_mail_config (user_id, smtp_host, smtp_port, smtp_secure, smtp_user,"
        . " from_email, from_name, secret_enc, enabled) VALUES (1, 'smtp.qq.com', 465, 'ssl',"
        . " 'a@qq.com', 'a@qq.com', '明序', 'x', 1)");

    $baseIn = [
        'host' => 'smtp.qq.com', 'port' => 465, 'secure' => 'ssl',
        'user' => 'a@qq.com', 'from' => 'a@qq.com', 'name' => '明序', 'secret' => '', 'enabled' => true,
    ];

    $in = $baseIn;
    $in['host'] = 'smtp.163.com';
    $r = lb_mail_cfg_save($pdo, 1, $in);
    chk('换服务器但授权码留空 → 拒绝', !$r['ok'] && strpos($r['error'], '必须重新填写授权码') !== false, $r['error']);

    $in = $baseIn;
    $in['user'] = 'b@qq.com';
    $in['from'] = 'b@qq.com';
    $r = lb_mail_cfg_save($pdo, 1, $in);
    chk('换登录账号但授权码留空 → 拒绝', !$r['ok'] && strpos($r['error'], '必须重新填写授权码') !== false, $r['error']);

    $in = $baseIn;
    $in['secure'] = 'none';
    $in['secret'] = 'x';
    $r = lb_mail_cfg_save($pdo, 1, $in);
    chk('保存 secure=none → 拒绝（不再接受明文）', !$r['ok'] && strpos($r['error'], 'ssl / tls') !== false, $r['error']);
}

echo PHP_EOL . '[11] 静态断言：none 不再被当成合法 secure（用户级与站点级同源）' . PHP_EOL;
$src = (string)file_get_contents(__DIR__ . '/../api/mailer.php');
$constOk = (bool)preg_match('/const LB_MAIL_SECURES\s*=\s*\[(.+?)\];/s', $src, $m);
chk('LB_MAIL_SECURES 里没有 none', $constOk && strpos($m[1], "'none'") === false, $constOk ? $m[1] : '常量未匹配');
chk('站点级硬编码数组 [ssl, tls, none] 已消失', strpos($src, "['ssl', 'tls', 'none']") === false);
chk('没有把 none 放进任何合法值数组', !preg_match('/in_array\(\s*\$secure\s*,\s*\[[^\]]*\'none\'/', $src));
chk('只保留两处「识别存量 none」的判断', substr_count($src, "=== 'none'") === 2,
    (string)substr_count($src, "=== 'none'"));
chk('存量 none 会在发送时转成 STARTTLS',
    strpos($src, '$legacyPlain') !== false && strpos($src, "if (\$legacyPlain)") !== false);

echo PHP_EOL . "通过 " . $pass . " / " . ($pass + $fail) . PHP_EOL;
exit($fail > 0 ? 1 : 0);
