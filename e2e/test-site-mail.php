<?php
/**
 * 站点邮件模板（v268）：注册验证码 / 找回密码链接两封邮件的文案。
 *
 * 覆盖四块：
 *   [1] 默认模板与兜底（没存过 → 用内置默认，不许空白）
 *   [2] 关键变量校验（正文少了 {验证码} / {重置链接} → 拒绝保存）
 *   [3] 渲染（变量替换、未知变量原样保留、主题跟着站点名走）
 *   [4] HTML 卡片（{重置链接} 变成可点链接；纯文本模式不出卡片）
 *
 * 运行：
 *   php -d extension_dir=<php>/ext -d extension=pdo_sqlite e2e/test-site-mail.php
 */

define('LIFEBOARD_API', 1);

/* mailer.php 不依赖 bootstrap，这里给最小替身：内存 SQLite + app_settings 表 */
$GLOBALS['SITE_DB'] = null;
function lb_db(): PDO
{
    if ($GLOBALS['SITE_DB'] === null) {
        $pdo = new PDO('sqlite::memory:');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->exec('CREATE TABLE app_settings (k TEXT PRIMARY KEY, v TEXT)');
        $GLOBALS['SITE_DB'] = $pdo;
    }
    return $GLOBALS['SITE_DB'];
}
function lb_setting(string $key, string $default = ''): string
{
    if ($key === 'site_name') {
        return '明序';
    }
    return $default;
}
function lb_config(): array
{
    return ['mail_secret' => str_repeat('a', 64)];
}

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

/* ------------------------------------------------------------------ */
echo "[1] 默认模板与兜底" . PHP_EOL;
$def = lb_site_mail_tpl_defaults();
chk('默认有两个场景', count($def['scenes']) === 2, json_encode(array_keys($def['scenes'])));
chk('验证码正文含 {验证码}', strpos((string)($def['scenes']['register_code']['body'] ?? ''), '{验证码}') !== false);
chk('重置链接正文含 {重置链接}', strpos((string)($def['scenes']['password_reset']['body'] ?? ''), '{重置链接}') !== false);
chk('主题用 {站点名} 占位（站点改名自动跟随）',
    strpos((string)($def['scenes']['register_code']['title'] ?? ''), '{站点名}') !== false);
$load = lb_site_mail_tpl_load();
chk('没存过也能拿到默认（不会空白）', count($load['scenes']) === 2);

/* ------------------------------------------------------------------ */
echo PHP_EOL . "[2] 关键变量校验" . PHP_EOL;
$bad = lb_site_mail_tpl_save(['scenes' => [
    'register_code' => ['title' => '验证码', 'body' => '这里没有变量'],
]]);
chk('验证码正文缺 {验证码} → 拒绝保存', empty($bad['ok']), json_encode($bad, JSON_UNESCAPED_UNICODE));
chk('拒绝时给出人话原因', strpos((string)($bad['error'] ?? ''), '{验证码}') !== false,
    (string)($bad['error'] ?? ''));
$bad2 = lb_site_mail_tpl_save(['scenes' => [
    'password_reset' => ['title' => '重置', 'body' => '这里没有变量'],
]]);
chk('重置链接正文缺 {重置链接} → 拒绝保存', empty($bad2['ok']), json_encode($bad2, JSON_UNESCAPED_UNICODE));

$good = lb_site_mail_tpl_save(['scenes' => [
    'register_code' => ['title' => '【{站点名}】注册验证码', 'body' => '你的验证码是 {验证码}，{有效期}内有效。'],
    'password_reset' => ['title' => '【{站点名}】重置密码', 'body' => '请点链接重置：{重置链接}'],
], 'mail' => ['color' => 'green', 'footer' => '明序', 'mode' => 'html']]);
chk('合法模板保存成功', !empty($good['ok']), json_encode($good, JSON_UNESCAPED_UNICODE));
$load2 = lb_site_mail_tpl_load();
chk('保存后能读回来', strpos((string)($load2['scenes']['register_code']['body'] ?? ''), '{验证码}') !== false);
chk('卡片配色一起存了', ($load2['mail']['color'] ?? '') === 'green', json_encode($load2['mail'] ?? null));
/* v284：站点邮件主题色支持任意 hex，非法值不覆盖 */
lb_site_mail_tpl_save(['mail' => ['color' => '#0C6E42']]);
chk('站点邮件 hex 主题色读回', (lb_site_mail_tpl_load()['mail']['color'] ?? '') === '#0C6E42');
lb_site_mail_tpl_save(['mail' => ['color' => 'not-a-color!']]);
chk('站点邮件非法主题色不覆盖', (lb_site_mail_tpl_load()['mail']['color'] ?? '') === '#0C6E42');

/* ------------------------------------------------------------------ */
echo PHP_EOL . "[3] 渲染" . PHP_EOL;
$vars = [
    '{验证码}' => 'A1B2C3',
    '{重置链接}' => 'https://todo.csl88.top/?reset=1&token=abc123',
    '{有效期}' => '10 分钟',
    '{站点名}' => '明序',
    '{用户邮箱}' => 'me@example.com',
];
$r = lb_site_mail_tpl_render('register_code', $vars);
chk('正文里验证码被替换', strpos((string)$r['body'], 'A1B2C3') !== false, (string)$r['body']);
chk('正文里没有残留占位符 {验证码}', strpos((string)$r['body'], '{验证码}') === false, (string)$r['body']);
chk('主题里的站点名被替换', strpos((string)$r['title'], '明序') !== false, (string)$r['title']);
chk('主题里没有残留 {站点名}', strpos((string)$r['title'], '{站点名}') === false, (string)$r['title']);
$r2 = lb_site_mail_tpl_render('register_code', ['{验证码}' => 'X']);
chk('未知变量原样保留（不吞掉也不报错）', strpos((string)$r2['body'], '{有效期}') !== false, (string)$r2['body']);
$r3 = lb_site_mail_tpl_render('password_reset', $vars);
chk('重置链接被替换进正文', strpos((string)$r3['body'], 'token=abc123') !== false, (string)$r3['body']);

/* ------------------------------------------------------------------ */
echo PHP_EOL . "[4] HTML 卡片" . PHP_EOL;
chk('HTML 模式出卡片', strpos((string)$r3['html'], '<div') !== false, substr((string)$r3['html'], 0, 80));
chk('重置链接是可点链接',
    strpos((string)$r3['html'], '<a href="https://todo.csl88.top/?reset=1&amp;token=abc123"') !== false
    && strpos((string)$r3['html'], 'token=abc123') !== false,
    substr((string)$r3['html'], 0, 240));
chk('正文里的用户文本被转义（不能注入）',
    lb_site_mail_tpl_save(['scenes' => [
        'register_code' => ['title' => 't', 'body' => 'x<script>alert(1)</script>{验证码}'],
    ]])['ok'] ?? false);
$inj = lb_site_mail_tpl_render('register_code', $vars);
chk('模板里的标签被转义成文本', strpos((string)$inj['html'], '<script>') === false
    && strpos((string)$inj['html'], '&lt;script&gt;') !== false, substr((string)$inj['html'], 0, 200));

$plain = lb_site_mail_tpl_save(['mail' => ['mode' => 'plain']]);
chk('切纯文本模式', !empty($plain['ok']), json_encode($plain, JSON_UNESCAPED_UNICODE));
$r4 = lb_site_mail_tpl_render('register_code', $vars);
chk('纯文本模式不出 HTML 卡片', (string)$r4['html'] === '', (string)$r4['html']);
chk('纯文本正文仍带验证码', strpos((string)$r4['body'], 'A1B2C3') !== false);

/* ------------------------------------------------------------------ */
echo PHP_EOL . "[5] 恢复默认" . PHP_EOL;
$reset = lb_site_mail_tpl_reset();
chk('恢复默认成功', !empty($reset['ok']), json_encode($reset, JSON_UNESCAPED_UNICODE));
$load3 = lb_site_mail_tpl_load();
chk('恢复后回到内置默认文案',
    strpos((string)($load3['scenes']['register_code']['body'] ?? ''), '10 分钟内有效') !== false
    || strpos((string)($load3['scenes']['register_code']['body'] ?? ''), '{有效期}') !== false,
    (string)($load3['scenes']['register_code']['body'] ?? ''));

echo PHP_EOL . '----------------------------' . PHP_EOL;
echo '通过 ' . $pass . ' 项，失败 ' . $fail . ' 项' . PHP_EOL;
exit($fail === 0 ? 0 : 1);
