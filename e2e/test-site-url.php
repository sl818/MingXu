<?php
/**
 * 站点地址（site_url）与安装器写入的单测。不连数据库、不发网络。
 *
 * 为什么要有这份：api/mailer.php 的 lb_site_url() 优先读 app_settings 的 site_url，
 * 取不到才回落 $_SERVER['HTTP_HOST']。而全仓此前**没有任何地方写**这个设置，
 * 所以重置链接的域名永远跟随请求头（Host 头投毒）。批 C 让安装器在 step 3 写一次，
 * 这里把两头都钉住：
 *   [1] install_site_url() 纯函数：scheme 判定、无 Host 时给空串、结果不带路径
 *   [2] lb_site_url() 消费端：有配置就无视 Host，没配置才回落
 *   [3] write_config()：写出的 api/config.php 里 mail_secret 是 64 hex，且没有 app_key
 *
 * [1][3] 用「按函数边界抽源码再 eval」而不是 require install/index.php：那个文件是
 * 可直接执行的向导（session_start + 输出 HTML + 跑安装步骤），require 会立刻渲染页面；
 * 抽出来求值的仍是仓库里的真实实现，不是复制一份逻辑。抽的是函数体到配平的 '}' 为止，
 * 这两个函数体内不含字符串里的花括号。
 *
 * 运行：php e2e/test-site-url.php
 */
define('LIFEBOARD_API', 1);

/* mailer.php 依赖 bootstrap 的这几个小工具，这里给最小替身（同 test-mailer.php 的做法）。 */
function lb_strlen(string $value): int
{
    return function_exists('mb_strlen') ? (int)mb_strlen($value, 'UTF-8') : strlen($value);
}

function lb_config(): array
{
    return [];
}

/* 站点设置：测试里按需切换，模拟「库里已有 site_url」与「库是空的」两种现场。
   $GLOBALS['TEST_SITE_URL'] = null 表示没有这条记录。 */
function lb_setting(string $key, string $default = ''): string
{
    if ($key === 'site_url' && isset($GLOBALS['TEST_SITE_URL'])) {
        return (string)$GLOBALS['TEST_SITE_URL'];
    }
    return $default;
}

require __DIR__ . '/../api/secret_box.php';
require __DIR__ . '/../api/mailer.php';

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

/** 从安装器源码里抽出一个顶层函数（含签名与函数体），用于求值。 */
function pull_function(string $src, string $name): string
{
    $pos = strpos($src, 'function ' . $name . '(');
    if ($pos === false) {
        fwrite(STDERR, '安装器里找不到函数 ' . $name . PHP_EOL);
        exit(1);
    }
    $open = strpos($src, '{', $pos);
    if ($open === false) {
        fwrite(STDERR, '函数 ' . $name . ' 没有函数体' . PHP_EOL);
        exit(1);
    }
    $depth = 0;
    $len = strlen($src);
    for ($i = $open; $i < $len; $i++) {
        $c = $src[$i];
        if ($c === '{') {
            $depth++;
        } elseif ($c === '}') {
            $depth--;
            if ($depth === 0) {
                return substr($src, $pos, $i - $pos + 1);
            }
        }
    }
    fwrite(STDERR, '函数 ' . $name . ' 的花括号不平衡' . PHP_EOL);
    exit(1);
}

$installer = (string)file_get_contents(__DIR__ . '/../install/index.php');
eval(pull_function($installer, 'install_site_url') . PHP_EOL);
eval(pull_function($installer, 'write_config') . PHP_EOL);

echo '[1] install_site_url()：安装器写入的站址' . PHP_EOL;
$u = install_site_url(['HTTPS' => 'on', 'HTTP_HOST' => 'demo.example']);
chk('HTTPS=on 时给 https', $u === 'https://demo.example', $u);
$u = install_site_url(['HTTPS' => 'off', 'HTTP_HOST' => 'demo.example']);
chk('HTTPS=off 时给 http', $u === 'http://demo.example', $u);
$u = install_site_url(['HTTP_X_FORWARDED_PROTO' => 'https', 'HTTP_HOST' => 'demo.example']);
chk('反代头 X-Forwarded-Proto: https 视为 https', $u === 'https://demo.example', $u);
$u = install_site_url(['HTTPS' => 'on', 'HTTP_HOST' => 'demo.example', 'REQUEST_URI' => '/install/?step=3']);
chk('结果不含路径（安装器在 /install/ 下，不能把路径写进去）', substr_count($u, '/') === 2, $u);
$u = install_site_url(['HTTP_HOST' => '  ']);
chk('Host 为空时给空串（不写半截地址）', $u === '', $u);
$u = install_site_url([]);
chk('Host 键缺失时不报错且给空串', $u === '', $u);

echo PHP_EOL . '[2] lb_site_url()：配置优先、才回落 Host' . PHP_EOL;
$GLOBALS['TEST_SITE_URL'] = 'https://todo.example/';
$_SERVER['HTTP_HOST'] = 'evil.example';
$_SERVER['HTTPS'] = 'off';
chk('有 site_url 时无视恶意 Host', lb_site_url() === 'https://todo.example', lb_site_url());
$GLOBALS['TEST_SITE_URL'] = null;
chk('没有 site_url 时回落 Host（证明测试能观察差别，不是恒真）',
    lb_site_url() === 'http://evil.example', lb_site_url());
$_SERVER['HTTPS'] = 'on';
chk('回落时也遵守 HTTPS 判定', lb_site_url() === 'https://evil.example', lb_site_url());
unset($_SERVER['HTTP_HOST'], $_SERVER['HTTPS']);

echo PHP_EOL . '[3] write_config()：写 mail_secret，不写 app_key' . PHP_EOL;
$tmp = sys_get_temp_dir() . '/lb-config-test-' . bin2hex(random_bytes(4)) . '.php';
write_config($tmp, [
    'host' => '127.0.0.1', 'port' => '3306', 'name' => 'db',
    'user' => 'u', 'pass' => 'p',
]);
$raw = (string)file_get_contents($tmp);
$cfg = include $tmp;          // 生成的文件带 LIFEBOARD_API 守卫，上面已定义
@unlink($tmp);
chk('返回了数组', is_array($cfg));
chk('不再写 app_key', strpos($raw, "'app_key'") === false && !isset($cfg['app_key']));
$secret = is_array($cfg) ? (string)($cfg['mail_secret'] ?? '') : '';
chk('mail_secret 长度 64', strlen($secret) === 64, 'len=' . strlen($secret));
chk('mail_secret 全为十六进制', preg_match('/^[0-9a-f]{64}$/', $secret) === 1);
chk('数据库账号仍写入', is_array($cfg) && ($cfg['db']['name'] ?? '') === 'db');

echo PHP_EOL . "通过 " . $pass . " / " . ($pass + $fail) . PHP_EOL;
exit($fail > 0 ? 1 : 0);
