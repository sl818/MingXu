<?php
/* 手动/cron 触发当天快照。只能在命令行运行。
 *
 * 用法（在站点根目录下）：
 *   php tools/backup_now.php
 *   crontab：0 4 * * * /usr/bin/php /www/wwwroot/todo.csl88.top/tools/backup_now.php
 *
 * 为什么还要这个入口：批 S 起 api.php 不再对任意请求做备份，
 * 只在 save / restore 成功后触发。长期没人登录的站点需要一个定时兜底。
 *
 * 退出码：0 = 已有当天备份或本次写入成功；1 = 写入失败（含目录不可写、密钥缺失）。
 */
declare(strict_types=1);

define('LIFEBOARD_API', true);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$root = dirname(__DIR__);
require $root . '/api/bootstrap.php';
require $root . '/api/backup.php';
/* secret_box 只提供 lb_secret_* 给邮件用；备份加密是 backup.php 自带的
 * （密钥只取 config，不碰库内密钥），这里 require 只是保持入口与 api.php 一致。 */
require_once $root . '/api/secret_box.php';

function lb_say(string $line): void
{
    fwrite(STDOUT, $line . "\n");
}

$target = lb_backup_target();
$dir = $target['dir'];
$inside = !empty($target['inside']);
$date = date('Y-m-d');

lb_say('备份目录：' . $dir . ($inside ? '（Web 根内，落盘会加密）' : '（Web 根外，不加密）'));

/* 根内 + 没有可用密钥 = 写了也会被拒，提前给出明确原因，别让 cron 静默失败 */
if ($inside && lb_backup_key() === '') {
    fwrite(STDERR, "拒绝写盘：备份目录在 Web 根内，但 config 里没有 backup_key / mail_secret。\n");
    fwrite(STDERR, "请把备份目录移到 Web 根外（config 的 backup_dir），或在 api/config.php 配置密钥。\n");
    exit(1);
}

$before = [];
foreach ((array)glob($dir . '/' . $date . '*.php') as $file) {
    if (lb_backup_is_mine($file)) {
        $before[] = $file;
    }
}

lb_daily_backup();

$after = [];
foreach ((array)glob($dir . '/' . $date . '*.php') as $file) {
    if (lb_backup_is_mine($file)) {
        $after[] = $file;
    }
}

if (count($after) > count($before)) {
    $new = array_values(array_diff($after, $before));
    lb_say('已写入：' . implode(', ', array_map('basename', $new)));
    exit(0);
}

if ($after) {
    lb_say('当天已有备份，未重复写盘：' . implode(', ', array_map('basename', $after)));
    exit(0);
}

fwrite(STDERR, "没有生成备份：可能没有任何 boards 数据，或写入失败（详见 PHP error_log）。\n");
exit(1);
