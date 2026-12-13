<?php
/**
 * SMTP 发信层（QQ 邮箱适配，原生 PHP，零 composer 依赖）。
 *
 * 只负责「把一封文本邮件发出去」和「按 uid 读写发信配置」，
 * 不判断该不该发、不碰 boards / notices / push_sent。
 * 既有的企业微信推送（push.php）与任何收信逻辑都不在本文件职责内。
 *
 * ── QQ 邮箱官方参数（help.mail.qq.com/detail/0/1088）────────────────
 *   SMTP 服务器 smtp.qq.com；SSL/TLS 端口 465（隐式 TLS），
 *   也可用 587（STARTTLS）；登录用户名是完整邮箱地址；
 *   密码栏必须填 16 位授权码，不能填 QQ 登录密码。
 *
 * ── 三个最容易踩的坑（官方 1087 / 1083 / 1071）─────────────────────
 *   1) 授权码 ≠ QQ 密码。第三方客户端必须用授权码；改过 QQ 主密码后，
 *      所有旧授权码立即失效，要重新生成。
 *   2) From 必须和登录账号一致。用 @qq.com / @foxmail.com / @tencent.com
 *      冒充发件人会触发 550 Invalid "From" found in header（无 DKIM 签名）。
 *      本层直接强制 from === user，不给用户填错的机会。
 *   3) 频率限制是账号级的：550 Sender frequency limited。
 *      分钟 / 小时 / 日三级阶梯封禁，换 IP、换域名都没用，只能降低频率。
 *
 * 依赖：bootstrap.php（lb_db / lb_fail…）与 secret_box.php 必须先加载。
 */
if (!defined('LIFEBOARD_API')) {
    http_response_code(404);
    exit;
}

const LB_MAIL_TIMEOUT = 15;          // 单条 SMTP 命令的读写超时（秒）
const LB_MAIL_CONNECT_TIMEOUT = 10;  // TCP / TLS 握手超时
const LB_MAIL_MAX_LINE = 8192;
const LB_MAIL_PORTS = [25, 465, 587, 2525];
/* 批 S / A3：不再接受明文。存量 none 在发送时强制 STARTTLS，见 lb_mail_smtp_send()。 */
const LB_MAIL_SECURES = ['ssl', 'tls'];

/** 单个 IP 是否属于公网可路由地址；内网、保留、组播、CGNAT 一律不算。 */
function lb_mail_ip_public(string $ip): bool
{
    $ip = trim($ip, "[]");
    if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
        return false;
    }
    /* ::ffff:127.0.0.1 这类映射地址要拆出来按 v4 判，否则会被当成公网 */
    if (preg_match('/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i', $ip, $m)) {
        return lb_mail_ip_public($m[1]);
    }
    if (filter_var($ip, FILTER_VALIDATE_IP,
        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
        return false;
    }
    /* CGNAT 100.64.0.0/10 不在 PHP 的保留段表里，单独挡一次 */
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
        $long = ip2long($ip);
        $cgnat = ip2long('100.64.0.0');
        if ($long !== false && $cgnat !== false && ($long >> 22) === ($cgnat >> 22)) {
            return false;
        }
    }
    return true;
}

/** stream_socket_get_name 的返回值（1.2.3.4:465 / [::1]:465）取出 IP 部分。 */
function lb_mail_peer_ip(string $peer): string
{
    if (preg_match('/^\[(.+)\]:\d+$/', $peer, $m)) {
        return $m[1];
    }
    $pos = strrpos($peer, ':');
    return $pos === false ? $peer : substr($peer, 0, $pos);
}

/** 只放行「解析到公网」的域名：配置由用户填写，不能变成内网探测口子。
 *
 *  $ips 只在单测里传桩（不联网）；线上不传，自己解析。
 *  解析不出结果（返回 false 或空数组）一律拒绝，别把「解析失败」变成绕过口。 */
function lb_mail_host_ok(string $host, ?array $ips = null): bool
{
    $host = strtolower(trim($host));
    if ($host === '' || strlen($host) > 190) {
        return false;
    }
    if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
        return false;
    }
    if (in_array($host, ['localhost', 'localhost.localdomain'], true)) {
        return false;
    }
    if (preg_match('/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/', $host) !== 1) {
        return false;
    }
    foreach (['.local', '.internal', '.lan', '.home.arpa'] as $suffix) {
        if (substr($host, -strlen($suffix)) === $suffix) {
            return false;
        }
    }

    if ($ips === null) {
        $ips = [];
        $records = @dns_get_record($host, DNS_A | DNS_AAAA);
        foreach ((array)$records as $record) {
            $ip = (string)($record['ip'] ?? $record['ipv6'] ?? '');
            if ($ip !== '') {
                $ips[] = $ip;
            }
        }
    }
    if (!$ips) {
        return false;   // 解析不到：NXDOMAIN 给空数组，解析器不可用给 false
    }
    foreach ($ips as $ip) {
        if (!lb_mail_ip_public((string)$ip)) {
            return false;   // 任一结果落在内网 / 保留段即拒
        }
    }
    return true;
}

function lb_mail_port_ok(int $port): bool
{
    return in_array($port, LB_MAIL_PORTS, true);
}

function lb_mail_secure_ok(string $secure): bool
{
    return in_array($secure, LB_MAIL_SECURES, true);
}

/** 官方明确要求 From 与登录账号一致；顺带挡掉邮件头注入。 */
function lb_mail_from_ok(string $from, string $user): bool
{
    return $from !== '' && $user !== ''
        && strtolower($from) === strtolower($user)
        && filter_var($from, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * 把 SMTP 的响应翻译成人话。纯函数，便于单测。
 * $stage 只用来给认证失败补一句上下文，不影响错误码本身。
 *
 * @return array{ok:bool, msg:string}
 */
function lb_mail_explain(int $code, string $text, string $stage = ''): array
{
    $low = strtolower($text);
    if ($code >= 200 && $code < 300) {
        return ['ok' => true, 'msg' => 'ok'];
    }

    /* 认证阶段：官方 1087 —— 第三方客户端必须用 16 位授权码 */
    if ($code === 535 || ($code === 530 && $stage === 'auth')) {
        return ['ok' => false, 'msg' =>
            '认证失败：这里要填 16 位授权码，不是 QQ 登录密码。'
            . '先到 QQ 邮箱 → 设置 → 账号与安全 → 开启 SMTP 服务并生成授权码；'
            . '如果之前改过 QQ 主密码，旧授权码会全部失效，需要重新生成。'
            . ($text !== '' ? '（服务端：' . $text . '）' : '')];
    }
    /* 官方 1083：From 含腾讯系域名但无 DKIM 签名 */
    if ($code === 550 && (strpos($low, 'invalid "from"') !== false || strpos($low, 'from') !== false && strpos($low, 'invalid') !== false)) {
        return ['ok' => false, 'msg' =>
            '发件人被拒：邮件 From 必须和登录账号完全一致，不能用别的 QQ / foxmail 地址发信。'
            . '（服务端：' . $text . '）'];
    }
    /* 官方 1071：账号级频率限制，换 IP 无效 */
    if ($code === 550 && (strpos($low, 'frequency limited') !== false || strpos($low, 'frequency') !== false)) {
        return ['ok' => false, 'msg' =>
            '发信太频繁被临时限制：这是发件账号级的分钟 / 小时 / 日三级限流，换 IP 或换域名都没用。'
            . '请暂停发信一段时间，并把通知时间错开。'];
    }
    if ($code === 550 || $code === 553 || $code === 554) {
        return ['ok' => false, 'msg' =>
            '服务器拒收：检查收件人地址是否有效。'
            . ($text !== '' ? '（服务端：' . $text . '）' : '')];
    }
    if ($code === 421) {
        return ['ok' => false, 'msg' =>
            '服务器暂时不可用或连接数超限，稍后再试。'
            . ($text !== '' ? '（服务端：' . $text . '）' : '')];
    }
    if ($code === 450 || $code === 451 || $code === 452) {
        return ['ok' => false, 'msg' =>
            '服务器临时故障，稍后再试。' . ($text !== '' ? '（服务端：' . $text . '）' : '')];
    }
    if ($code === 530) {
        return ['ok' => false, 'msg' =>
            '未通过认证：确认 SMTP 服务已开启、端口与加密方式匹配。'
            . ($text !== '' ? '（服务端：' . $text . '）' : '')];
    }
    if ($code === 0) {
        return ['ok' => false, 'msg' => '连接或读取超时，检查端口（SSL 用 465）、服务器出站防火墙是否放行。'];
    }
    return ['ok' => false, 'msg' => 'SMTP 返回 ' . $code . ($text !== '' ? '：' . $text : '')];
}

/** RFC 2047：非 ASCII 主题 / 称呼必须编码，顺带去掉换行防头注入。 */
function lb_mail_header_text(string $s): string
{
    $s = str_replace(["\r", "\n"], '', $s);
    if ($s === '' || preg_match('/^[\x20-\x7E]+$/', $s) === 1) {
        return $s;
    }
    return '=?UTF-8?B?' . base64_encode($s) . '?=';
}

/** base64 正文按 76 列折行，符合 RFC 2045。 */
function lb_mail_body_b64(string $text): string
{
    return rtrim(chunk_split(base64_encode($text), 76, "\r\n"), "\r\n");
}

/**
 * 读一条 SMTP 响应（可能多行）。
 * text 是末行文本；raw 是全部行 —— EHLO 的 STARTTLS / AUTH 能力在中间行，
 * 只看 text 会把 QQ 的 587 端口误判成「不支持 STARTTLS」。
 */
function lb_mail_cmd($fp, string $cmd, string &$err): array
{
    if ($cmd !== '' && fwrite($fp, $cmd . "\r\n") === false) {
        $err = '写入 SMTP 连接失败';
        return ['code' => 0, 'text' => '', 'raw' => []];
    }
    $code = 0;
    $text = '';
    $raw = [];
    while (count($raw) < 100) {
        $line = fgets($fp, LB_MAIL_MAX_LINE);
        if ($line === false) {
            $err = '读取 SMTP 响应超时';
            return ['code' => 0, 'text' => $text, 'raw' => $raw];
        }
        $clean = rtrim($line, "\r\n");
        $raw[] = $clean;
        if (preg_match('/^(\d{3})([ -])(.*)$/', $clean, $m) === 1) {
            $code = (int)$m[1];
            $text = $m[3];
            if ($m[2] === ' ') {
                return ['code' => $code, 'text' => $text, 'raw' => $raw];
            }
        }
    }
    $err = 'SMTP 响应行数异常';
    return ['code' => 0, 'text' => $text, 'raw' => $raw];
}

/** 按字符安全截断，给精简环境兜底（可能没装 mbstring）。 */
function lb_mail_clip(string $s, int $limit): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $limit, 'UTF-8');
    }
    if (strlen($s) <= $limit) {
        return $s;
    }
    $piece = substr($s, 0, $limit);
    while (strlen($piece) > 0 && (ord($piece[strlen($piece) - 1]) & 0xC0) === 0x80) {
        $piece = substr($piece, 0, -1);
    }
    return $piece;
}

/**
 * 发一封纯文本邮件。$cfg 为已校验的地址数组：
 * host / port / secure / user / from / name / secret。
 *
 * 刻意不抛异常：调用方可能是每分钟一次的定时任务，一封坏信不该中断整轮。
 */
function lb_mail_smtp_send(array $cfg, string $to, string $subject, string $body, ?string &$err, string $html = ''): bool
{
    $err = '';
    $host = (string)$cfg['host'];
    $port = (int)$cfg['port'];
    /* 存量 none：保存入口已不再接受，但历史配置仍要能发。
       不再明文投递——统一按 STARTTLS 走，服务器不支持就本次失败。 */
    $secure = (string)$cfg['secure'];
    $legacyPlain = ($secure === 'none');
    if ($legacyPlain) {
        $secure = 'tls';
    }
    $user = (string)$cfg['user'];
    $from = (string)$cfg['from'];
    $name = (string)$cfg['name'];
    $secret = (string)$cfg['secret'];

    if (!lb_mail_host_ok($host) || !lb_mail_port_ok($port) || !lb_mail_secure_ok($secure)) {
        $err = 'SMTP 服务器 / 端口 / 加密方式不合法';
        return false;
    }
    if (!lb_mail_from_ok($from, $user) || filter_var($to, FILTER_VALIDATE_EMAIL) === false) {
        $err = '发件人必须与登录账号一致，且收件人邮箱要合法';
        return false;
    }
    if ($secret === '') {
        $err = '还没填授权码';
        return false;
    }
    $subject = str_replace(["\r", "\n"], '', $subject);
    if ($subject === '' || $body === '') {
        $err = '主题或正文为空';
        return false;
    }

    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'peer_name' => $host,
            'SNI_enabled' => true,
            'crypto_method' => STREAM_CRYPTO_METHOD_TLS_CLIENT,
        ],
    ]);
    $fp = @stream_socket_client(
        $remote,
        $errno,
        $errstr,
        LB_MAIL_CONNECT_TIMEOUT,
        STREAM_CLIENT_CONNECT,
        $ctx
    );
    if (!$fp) {
        $hint = ($secure === 'ssl' && $port === 465)
            ? '服务器出站 465 端口可能被防火墙拦了。'
            : '检查端口与加密方式是否匹配（QQ：465+SSL/TLS 或 587+STARTTLS）。';
        $err = '连不上 ' . $host . ':' . $port . '：' . ($errstr !== '' ? $errstr : '网络不通') . ' ' . $hint;
        return false;
    }
    stream_set_timeout($fp, LB_MAIL_TIMEOUT);

    /* DNS 有 TTL 竞态（rebinding）：连接建好后再按实际对端 IP 判一次 */
    $peer = @stream_socket_get_name($fp, true);
    $peerIp = is_string($peer) ? lb_mail_peer_ip($peer) : '';
    if ($peerIp === '' || !lb_mail_ip_public($peerIp)) {
        fclose($fp);
        $err = '服务器实际连到了内网地址，已中止（请检查 SMTP 服务器地址）';
        return false;
    }

    $r = lb_mail_cmd($fp, '', $err);                    // 220 greeting
    if ($err !== '' || $r['code'] !== 220) {
        fclose($fp);
        $err = $err !== '' ? $err : ('服务器没有回应 220：' . $r['text']);
        return false;
    }

    $hello = substr((string)strrchr($from, '@'), 1);
    if ($hello === '' || !lb_mail_host_ok($hello)) {
        $hello = $host;
    }
    $r = lb_mail_cmd($fp, 'EHLO ' . $hello, $err);
    if ($err !== '' || $r['code'] !== 250) {
        fclose($fp);
        $err = $err !== '' ? $err : ('EHLO 被拒：' . lb_mail_explain($r['code'], $r['text'])['msg']);
        return false;
    }
    $ehlo = implode("\n", $r['raw']);

    /* 587 端口：文档把它也写成「SSL/TLS」，实际协议是 STARTTLS——
       先明文连上再升级。升级后能力列表作废，必须重新 EHLO。 */
    if ($secure === 'tls') {
        if (stripos($ehlo, 'STARTTLS') === false) {
            fclose($fp);
            $err = $legacyPlain
                ? '该服务器不支持加密（STARTTLS），本次未发送。请改为 SSL/465 或 STARTTLS/587'
                : '服务器不支持 STARTTLS，请改用 SSL/TLS + 465 端口';
            return false;
        }
        $r = lb_mail_cmd($fp, 'STARTTLS', $err);
        if ($err !== '' || $r['code'] !== 220) {
            fclose($fp);
            $err = $err !== '' ? $err : ('STARTTLS 失败：' . $r['text']);
            return false;
        }
        if (!@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            fclose($fp);
            $err = 'TLS 升级失败：检查服务器 CA 证书（php.ini 的 openssl.cafile）';
            return false;
        }
        $r = lb_mail_cmd($fp, 'EHLO ' . $hello, $err);
        if ($err !== '' || $r['code'] !== 250) {
            fclose($fp);
            $err = $err !== '' ? $err : ('升级后 EHLO 被拒：' . $r['text']);
            return false;
        }
        $ehlo = implode("\n", $r['raw']);
    }

    /* 统一走 AUTH LOGIN：QQ / Foxmail / 大多数国内邮箱都支持，
       且比 PLAIN 少一个「服务器是否声明 PLAIN」的解析分支。
       能力里没写 AUTH 也照试一次，服务器会在 5xx 里明确回绝。 */
    $r = lb_mail_cmd($fp, 'AUTH LOGIN', $err);
    if ($err !== '' || $r['code'] !== 334) {
        fclose($fp);
        if ($err === '' && stripos($ehlo, 'AUTH') === false) {
            $err = '服务器没有声明 AUTH 能力：确认连的是 SMTP 端口（465 / 587），不是 POP3 / IMAP';
        } else {
            $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'auth')['msg'];
        }
        return false;
    }
    $r = lb_mail_cmd($fp, base64_encode($user), $err);
    if ($err !== '' || $r['code'] !== 334) {
        fclose($fp);
        $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'auth')['msg'];
        return false;
    }
    $r = lb_mail_cmd($fp, base64_encode($secret), $err);
    if ($err !== '' || $r['code'] !== 235) {
        fclose($fp);
        $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'auth')['msg'];
        return false;
    }

    $r = lb_mail_cmd($fp, 'MAIL FROM:<' . $from . '>', $err);
    if ($err !== '' || $r['code'] !== 250) {
        fclose($fp);
        $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'mailfrom')['msg'];
        return false;
    }
    $r = lb_mail_cmd($fp, 'RCPT TO:<' . $to . '>', $err);
    if ($err !== '' || ($r['code'] !== 250 && $r['code'] !== 251)) {
        fclose($fp);
        $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'rcpt')['msg'];
        return false;
    }
    $r = lb_mail_cmd($fp, 'DATA', $err);
    if ($err !== '' || $r['code'] !== 354) {
        fclose($fp);
        $err = $err !== '' ? $err : ('DATA 被拒：' . lb_mail_explain($r['code'], $r['text'])['msg']);
        return false;
    }

    $domain = substr((string)strrchr($from, '@'), 1);
    $headers = [
        'Date: ' . date('r'),
        'From: ' . (($name !== '' ? lb_mail_header_text($name) . ' ' : '') . '<' . $from . '>'),
        'To: <' . $to . '>',
        'Subject: ' . lb_mail_header_text($subject),
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . $domain . '>',
        'MIME-Version: 1.0',
    ];
    $html = trim($html);
    if ($html !== '') {
        /* v211：纯文本 + HTML 卡片两个 part，客户端自己挑能显示的。
           boundary 随机，避免与正文内容撞上。 */
        $boundary = 'lb-' . bin2hex(random_bytes(12));
        $headers[] = 'Content-Type: multipart/alternative; boundary="' . $boundary . '"';
        $message = implode("\r\n", $headers) . "\r\n\r\n"
            . '--' . $boundary . "\r\n"
            . 'Content-Type: text/plain; charset=UTF-8' . "\r\n"
            . 'Content-Transfer-Encoding: base64' . "\r\n\r\n"
            . lb_mail_body_b64($body) . "\r\n"
            . '--' . $boundary . "\r\n"
            . 'Content-Type: text/html; charset=UTF-8' . "\r\n"
            . 'Content-Transfer-Encoding: base64' . "\r\n\r\n"
            . lb_mail_body_b64($html) . "\r\n"
            . '--' . $boundary . '--' . "\r\n.\r\n";
    } else {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: base64';
        $message = implode("\r\n", $headers) . "\r\n\r\n" . lb_mail_body_b64($body) . "\r\n.\r\n";
    }
    if (fwrite($fp, $message) === false) {
        fclose($fp);
        $err = '发送正文失败';
        return false;
    }
    $r = lb_mail_cmd($fp, '', $err);
    fclose($fp);
    if ($err !== '' || $r['code'] !== 250) {
        $err = $err !== '' ? $err : lb_mail_explain($r['code'], $r['text'], 'data')['msg'];
        return false;
    }
    return true;
}

/** 对外的底层发送入口：先按官方限制校验，再真正连接 SMTP。 */
function lb_mail_send(array $cfg, string $to, string $subject, string $body, ?string &$err, string $html = ''): bool
{
    $err = '';
    $host = trim((string)($cfg['host'] ?? ''));
    $port = (int)($cfg['port'] ?? 465);
    $secure = (string)($cfg['secure'] ?? 'ssl');
    $user = trim((string)($cfg['user'] ?? ''));
    $from = trim((string)($cfg['from'] ?? ''));
    $name = trim((string)($cfg['name'] ?? ''));
    $secret = (string)($cfg['secret'] ?? '');
    /* 存量 none：保存层已拒绝，发送层放行但按 STARTTLS 走（见 lb_mail_smtp_send） */
    $secureCheck = ($secure === 'none') ? 'tls' : $secure;

    /* 校验顺序：先做零成本的本地检查，最后才解析 DNS（host 校验要联网，放最后能少一次解析） */
    if (!lb_mail_port_ok($port)) {
        $err = '端口只能用 25 / 465 / 587 / 2525；QQ 邮箱推荐 465';
        return false;
    }
    if (!lb_mail_secure_ok($secureCheck)) {
        $err = '安全协议只能是 SSL/TLS 或 STARTTLS（不再支持明文投递）';
        return false;
    }
    if (filter_var($user, FILTER_VALIDATE_EMAIL) === false) {
        $err = '用户名要填完整邮箱地址，例如 123456789@qq.com';
        return false;
    }
    if (!lb_mail_from_ok($from, $user)) {
        $err = '发件人必须和用户名（登录账号）完全一致，否则会被判为伪造发件人（550 Invalid "From"）';
        return false;
    }
    if (!lb_mail_host_ok($host)) {
        $err = 'SMTP 服务器只能用「能解析到公网」的域名（例如 smtp.qq.com）；'
            . '内网地址或无法解析的域名会被拒绝';
        return false;
    }
    if (lb_strlen($name) > 60) {
        $err = '称呼最多 60 个字';
        return false;
    }
    return lb_mail_smtp_send([
        'host' => $host, 'port' => $port, 'secure' => $secure,
        'user' => $user, 'from' => $from, 'name' => $name, 'secret' => $secret,
    ], $to, $subject, $body, $err, $html);
}

/* ───────────────── 配置读写（每用户一份，授权码只存密文） ───────────────── */

/** 读取内部配置（含解密后的授权码）。绝不能直接回给前端。 */
function lb_mail_cfg_load(PDO $pdo, int $uid): array
{
    $default = [
        'host' => 'smtp.qq.com', 'port' => 465, 'secure' => 'ssl',
        'user' => '', 'from' => '', 'name' => '', 'secret' => '',
        'enabled' => false, 'hasSecret' => false, 'lastError' => '', 'lastTestAt' => '',
    ];
    try {
        $st = $pdo->prepare('SELECT * FROM user_mail_config WHERE user_id = ? LIMIT 1');
        $st->execute([$uid]);
        $row = $st->fetch();
    } catch (PDOException $e) {
        return $default; // 迁移还没跑时，页面仍能正常打开
    }
    if (!$row) {
        return $default;
    }
    $enc = (string)($row['secret_enc'] ?? '');
    return [
        'host' => (string)($row['smtp_host'] ?? 'smtp.qq.com'),
        'port' => (int)($row['smtp_port'] ?? 465),
        'secure' => (string)($row['smtp_secure'] ?? 'ssl'),
        'user' => (string)($row['smtp_user'] ?? ''),
        'from' => (string)($row['from_email'] ?? ''),
        'name' => (string)($row['from_name'] ?? ''),
        'secret' => $enc !== '' ? lb_secret_decrypt($enc) : '',
        'enabled' => (int)($row['enabled'] ?? 0) === 1,
        'hasSecret' => $enc !== '',
        'lastError' => (string)($row['last_error'] ?? ''),
        'lastTestAt' => (string)($row['last_test_at'] ?? ''),
    ];
}

/** 给前端的配置：授权码只给一个「有没有」的布尔，任何片段都不回显。 */
function lb_mail_cfg_public(array $cfg): array
{
    return [
        'host' => (string)$cfg['host'],
        'port' => (int)$cfg['port'],
        'secure' => (string)$cfg['secure'],
        'user' => (string)$cfg['user'],
        'from' => (string)$cfg['from'],
        'name' => (string)$cfg['name'],
        'hasSecret' => !empty($cfg['hasSecret']),
        'enabled' => !empty($cfg['enabled']),
        'lastError' => (string)$cfg['lastError'],
        'lastTestAt' => (string)$cfg['lastTestAt'],
    ];
}

/**
 * 保存配置。$in['secret'] 留空 = 保留原授权码（前端不回显，留空是常态）。
 * @return array{ok:bool,error:string,cfg:array}
 */
function lb_mail_cfg_save(PDO $pdo, int $uid, array $in): array
{
    $old = lb_mail_cfg_load($pdo, $uid);
    $host = trim((string)($in['host'] ?? $old['host']));
    $port = (int)($in['port'] ?? $old['port']);
    $secure = (string)($in['secure'] ?? $old['secure']);
    $user = trim((string)($in['user'] ?? $old['user']));
    $from = trim((string)($in['from'] ?? $old['from']));
    $name = trim((string)($in['name'] ?? $old['name']));
    $secret = (string)($in['secret'] ?? '');
    $enabled = !empty($in['enabled']);

    if (!lb_mail_port_ok($port)) {
        return ['ok' => false, 'error' => '端口只能用 25 / 465 / 587 / 2525；QQ 邮箱推荐 465', 'cfg' => $old];
    }
    if (!lb_mail_secure_ok($secure)) {
        return ['ok' => false, 'error' => '安全协议只能是 ssl / tls（不再支持明文投递）', 'cfg' => $old];
    }
    /* 换了服务器或登录账号却沿用旧授权码，等于把用户授权码送去新服务器，直接拒绝。
       放在 DNS 校验之前：这是纯本地判断，不该等一次网络解析。 */
    $hostChanged = $host !== trim((string)($old['host'] ?? ''));
    $userChanged = $user !== trim((string)($old['user'] ?? ''));
    if (($hostChanged || $userChanged) && $secret === '') {
        return ['ok' => false, 'error' => '服务器地址或登录账号变更后，必须重新填写授权码', 'cfg' => $old];
    }
    if (!lb_mail_host_ok($host)) {
        return ['ok' => false, 'error' => 'SMTP 服务器只能用「能解析到公网」的域名（例如 smtp.qq.com）；内网地址或无法解析的域名会被拒绝', 'cfg' => $old];
    }
    if ($user !== '' && filter_var($user, FILTER_VALIDATE_EMAIL) === false) {
        return ['ok' => false, 'error' => '用户名要填完整邮箱地址，例如 123456789@qq.com', 'cfg' => $old];
    }
    if ($from !== '' && !lb_mail_from_ok($from, $user)) {
        return ['ok' => false, 'error' => '发件人必须和用户名完全一致，否则会被判为伪造发件人（550 Invalid "From"）', 'cfg' => $old];
    }
    if (lb_strlen($name) > 60) {
        return ['ok' => false, 'error' => '称呼最多 60 个字', 'cfg' => $old];
    }
    if ($secret !== '' && !lb_secret_ready()) {
        return ['ok' => false, 'error' => '加密组件不可用：请执行数据库迁移，或在 api/config.php 配置 mail_secret', 'cfg' => $old];
    }
    if ($enabled && ($user === '' || $secret === '' && !$old['hasSecret'])) {
        return ['ok' => false, 'error' => '启用前先填好用户名和授权码', 'cfg' => $old];
    }

    $enc = $secret !== '' ? lb_secret_encrypt($secret) : null;
    if ($secret !== '' && $enc === '') {
        return ['ok' => false, 'error' => '授权码加密失败，配置未保存', 'cfg' => $old];
    }
    try {
        /* secret_enc 传 null = 保留原密文；ON DUPLICATE KEY 保证一个用户只有一行 */
        $st = $pdo->prepare(
            'INSERT INTO user_mail_config
                (user_id, smtp_host, smtp_port, smtp_secure, smtp_user, from_email, from_name, secret_enc, enabled, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE
                smtp_host = VALUES(smtp_host), smtp_port = VALUES(smtp_port),
                smtp_secure = VALUES(smtp_secure), smtp_user = VALUES(smtp_user),
                from_email = VALUES(from_email), from_name = VALUES(from_name),
                secret_enc = COALESCE(VALUES(secret_enc), secret_enc),
                enabled = VALUES(enabled), updated_at = NOW()'
        );
        $st->execute([$uid, $host, $port, $secure, $user, $from, $name, $enc, $enabled ? 1 : 0]);
    } catch (PDOException $e) {
        return ['ok' => false, 'error' => '保存失败：' . $e->getMessage(), 'cfg' => $old];
    }
    $cfg = lb_mail_cfg_load($pdo, $uid);
    $cfg['enabled'] = $enabled;
    return ['ok' => true, 'error' => '', 'cfg' => $cfg];
}

/** 记录一次测试结果（成功也留时间，失败留原因给页面显示）。 */
function lb_mail_cfg_mark(PDO $pdo, int $uid, bool $ok, string $error): void
{
    try {
        $st = $pdo->prepare(
            'UPDATE user_mail_config SET last_test_at = NOW(), last_error = ? WHERE user_id = ?'
        );
        $st->execute([$ok ? '' : lb_mail_clip($error, 500), $uid]);
    } catch (PDOException $e) {
        /* 写日志失败不该让测试结果本身丢失 */
    }
}

/**
 * 通知调用入口：给业务代码发一封邮件到用户自己的邮箱。
 * 例：$ok = lb_mail_send_to_user(lb_db(), $uid, '该吃药了', '...', $why);
 *
 * 没配置、没开启、没授权码时返回 false 并写清楚原因，绝不静默吞掉。
 */
function lb_mail_send_to_user(PDO $pdo, int $uid, string $subject, string $body, ?string &$err, string $html = ''): bool
{
    $err = '';
    $cfg = lb_mail_cfg_load($pdo, $uid);
    if (!$cfg['enabled'] || $cfg['user'] === '') {
        $err = '用户没有开启邮件提醒';
        return false;
    }
    if ($cfg['secret'] === '') {
        $err = '授权码无法解密，请在配置页重新填写';
        return false;
    }
    /* v260 修：收件人是**账号绑定邮箱**（users.email），不是 SMTP 登录账号。
       两者本来就允许不同——很多人拿一个专用发信邮箱发提醒，收件仍应是自己的主邮箱。
       v258 及以前直接把 $cfg['user'] 当收件人（SMTP 层又强制 from === user），
       结果提醒被投进发件箱自己，账号邮箱永远收不到。
       账号邮箱缺失或非法时才回落 SMTP 账号：宁可按老路径送达，也不要静默不发。 */
    $to = lb_mail_recipient($pdo, $uid);
    if ($to === '') {
        $to = (string)$cfg['user'];
    }
    return lb_mail_send($cfg, $to, $subject, $body, $err, $html);
}

/** 账号绑定的收件邮箱（users.email）；查不到或非法返回空串，由调用方决定回落策略 */
function lb_mail_recipient(PDO $pdo, int $uid): string
{
    try {
        $st = $pdo->prepare('SELECT email FROM users WHERE id = ? LIMIT 1');
        $st->execute([$uid]);
        $email = trim((string)$st->fetchColumn());
    } catch (PDOException $e) {
        return '';
    }
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false ? $email : '';
}

/* 邮件卡片主题色：接受 #RRGGBB（大小写均可）或旧四关键字，一律返回合法 hex */
if (!function_exists('lb_mail_color')) {
    function lb_mail_color(string $color): string
    {
        if (preg_match('/^#[0-9a-fA-F]{6}$/', $color) === 1) {
            return strtolower($color);
        }
        $palette = ['blue' => '#2C68FF', 'green' => '#0c6e42', 'amber' => '#8a5808', 'red' => '#b3261e'];
        return $palette[$color] ?? $palette['blue'];
    }
}
/* 主题色字段校验：合法 hex 或旧四关键字才接受（模板保存用） */
if (!function_exists('lb_mail_color_ok')) {
    function lb_mail_color_ok(string $color): bool
    {
        return preg_match('/^#[0-9a-fA-F]{6}$/', $color) === 1
            || in_array($color, ['blue', 'green', 'amber', 'red'], true);
    }
}

/* 站点名（邮件卡片品牌行用）：默认「明序」，管理员可在站点邮件配置里改 */
if (!function_exists('lb_mail_site_name')) {
    function lb_mail_site_name(): string
    {
        return (string)lb_setting('site_mail_name', '明序');
    }
}
/* 明序 logo：base64 PNG 内嵌（规避邮件客户端屏蔽外链图、Outlook 不支持 SVG）。
   运行时读 icons/icon-192.png + 静态缓存；文件缺失返回空串（品牌行整体省略、不影响正文）。 */
if (!function_exists('lb_mail_logo_img')) {
    function lb_mail_logo_img(int $size = 30): string
    {
        static $b64 = null;
        if ($b64 === null) {
            $b64 = '';
            $data = @file_get_contents(dirname(__DIR__) . '/icons/icon-192.png');
            if ($data !== false) {
                $b64 = base64_encode($data);
            }
        }
        if ($b64 === '') {
            return '';
        }
        return '<img src="data:image/png;base64,' . $b64 . '" width="' . $size . '" height="' . $size
            . '" alt="' . htmlspecialchars(lb_mail_site_name(), ENT_QUOTES, 'UTF-8') . '"'
            . ' style="display:block;border-radius:7px;border:0">';
    }
}

/** 通知邮件的 HTML 卡片：内联样式为主，客户端兼容性优先；调用方传入的 title/body/footer 会先转义 */
function lb_notify_mail_card(string $title, string $body, string $footer = '', string $color = 'blue',
                             bool $bodyIsHtml = false): string
{
    $c = lb_mail_color($color);
    $t = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    /* v268：$bodyIsHtml = true 时正文已是调用方拼好的安全 HTML（站点邮件模板要把
       重置链接变成可点的 <a>），不再二次转义——否则链接与换行都会坏掉。 */
    $b = $bodyIsHtml ? $body : nl2br(htmlspecialchars($body, ENT_QUOTES, 'UTF-8'));
    $f = htmlspecialchars($footer, ENT_QUOTES, 'UTF-8');
    $foot = $f !== ''
        ? '<div style="margin-top:18px;padding-top:12px;border-top:1px solid #e6e9ef;font-size:12px;color:#7a8494">' . $f . '</div>'
        : '';
    /* v286：logo + 标题同行（logo 左侧、标题右侧，标题即文案编辑部的 title）；
       logo 取不到时标题退化为单独一行，正文不受影响 */
    $logo = lb_mail_logo_img(30);
    $head = $logo !== ''
        ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr>'
            . '<td style="vertical-align:middle;width:30px">' . $logo . '</td>'
            . '<td style="vertical-align:middle;padding-left:10px;font-size:17px;font-weight:700;color:#1c2430">' . $t . '</td>'
            . '</tr></table>'
        : '<div style="font-size:17px;font-weight:700;color:#1c2430;margin-bottom:10px">' . $t . '</div>';
    return '<div style="margin:0;padding:18px;background:#f4f6fa;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">'
        . '<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6e9ef">'
        . '<div style="height:4px;background:' . $c . '"></div>'
        . '<div style="padding:20px 22px">'
        . $head
        . '<div style="font-size:14px;line-height:1.7;color:#333b48">' . $b . '</div>'
        . $foot
        . '</div></div></div>';
}

/* ===== 站点邮件模板（v268）=====
 *
 * 注册验证码 / 找回密码链接这两封邮件的文案，**管理员一份、全站共用**：
 * 存 app_settings 的 site_mail_tpl，接口层用 lb_admin() 守卫——普通用户看不到也改不了。
 * 提醒通知的模板是每个用户一份（notify_tpl_<uid>），两者不要混。
 *
 * 模板里可用的变量：{验证码} {重置链接} {有效期} {站点名} {用户邮箱}。
 * 「关键变量」必须在正文里出现，缺了就拒绝保存——否则全站都收不到验证码。
 */

function lb_site_mail_tpl_scenes(): array
{
    return ['register_code' => '注册验证码', 'password_reset' => '找回密码链接'];
}

/** 模板里可用的变量（前端变量条也用这一份） */
function lb_site_mail_tpl_vars(): array
{
    return ['{验证码}', '{重置链接}', '{有效期}', '{站点名}', '{用户邮箱}'];
}

/** 每个场景必须出现的关键变量 */
function lb_site_mail_tpl_required(): array
{
    return ['register_code' => '{验证码}', 'password_reset' => '{重置链接}'];
}

function lb_site_mail_tpl_defaults(): array
{
    return [
        'scenes' => [
            'register_code' => [
                'title' => '【{站点名}】注册验证码',
                'body' => "你的注册验证码是：{验证码}\n\n{有效期}内有效，只能用一次。\n"
                    . '如果不是你本人操作，忽略这封邮件即可。',
            ],
            'password_reset' => [
                'title' => '【{站点名}】重置密码',
                'body' => "有人在{站点名}上申请重置这个账号的密码。\n\n"
                    . "点下面的链接设置新密码，链接 {有效期}内有效、只能用一次：\n{重置链接}\n\n"
                    . '如果不是你本人操作，忽略这封邮件即可，密码不会被改动。',
            ],
        ],
        'mail' => ['color' => 'blue', 'footer' => '', 'mode' => 'html'],
    ];
}

/** 本文件的限长工具（mailer 可能被单独 require，不保证 push.php 的助手在场） */
function lb_site_mail_clip(string $s, int $limit): string
{
    if (function_exists('lb_notify_clip')) {
        return lb_notify_clip($s, $limit);
    }
    return function_exists('mb_substr') ? mb_substr($s, 0, $limit, 'UTF-8') : substr($s, 0, $limit);
}

function lb_site_mail_tpl_load(): array
{
    $out = lb_site_mail_tpl_defaults();
    $raw = '';
    try {
        $st = lb_db()->prepare('SELECT v FROM app_settings WHERE k = ? LIMIT 1');
        $st->execute(['site_mail_tpl']);
        $raw = (string)$st->fetchColumn();
    } catch (PDOException $e) {
        return $out;
    }
    if ($raw === '') {
        return $out;
    }
    $j = json_decode($raw, true);
    if (!is_array($j)) {
        return $out;
    }
    $sc = isset($j['scenes']) && is_array($j['scenes']) ? $j['scenes'] : [];
    foreach ($out['scenes'] as $id => $row) {
        if (!isset($sc[$id]) || !is_array($sc[$id])) {
            continue;
        }
        foreach (['title', 'body'] as $k) {
            if (array_key_exists($k, $sc[$id])) {
                $out['scenes'][$id][$k] = lb_site_mail_clip((string)$sc[$id][$k], $k === 'title' ? 120 : 2000);
            }
        }
    }
    $mail = isset($j['mail']) && is_array($j['mail']) ? $j['mail'] : [];
    if (isset($mail['color']) && lb_mail_color_ok((string)$mail['color'])) {
        $out['mail']['color'] = (string)$mail['color'];
    }
    if (isset($mail['footer'])) {
        $out['mail']['footer'] = lb_site_mail_clip((string)$mail['footer'], 60);
    }
    if (isset($mail['mode']) && in_array((string)$mail['mode'], ['plain', 'html'], true)) {
        $out['mail']['mode'] = (string)$mail['mode'];
    }
    return $out;
}

/** 存模板。关键变量缺失直接拒绝——模板坏了 = 全站收不到验证码。 */
function lb_site_mail_tpl_save(array $in): array
{
    $cur = lb_site_mail_tpl_load();
    $sc = isset($in['scenes']) && is_array($in['scenes']) ? $in['scenes'] : [];
    $req = lb_site_mail_tpl_required();
    $names = lb_site_mail_tpl_scenes();
    foreach ($cur['scenes'] as $id => $row) {
        if (!isset($sc[$id]) || !is_array($sc[$id])) {
            continue;
        }
        $body = array_key_exists('body', $sc[$id]) ? (string)$sc[$id]['body'] : (string)$row['body'];
        $need = (string)($req[$id] ?? '');
        if ($need !== '' && strpos($body, $need) === false) {
            return ['ok' => false, 'error' => ($names[$id] ?? $id) . '的正文必须包含 ' . $need
                . '（少了它这封信就失效了）'];
        }
        foreach (['title', 'body'] as $k) {
            if (array_key_exists($k, $sc[$id])) {
                $cur['scenes'][$id][$k] = lb_site_mail_clip((string)$sc[$id][$k], $k === 'title' ? 120 : 2000);
            }
        }
    }
    $mail = isset($in['mail']) && is_array($in['mail']) ? $in['mail'] : [];
    if (isset($mail['color']) && lb_mail_color_ok((string)$mail['color'])) {
        $cur['mail']['color'] = (string)$mail['color'];
    }
    if (isset($mail['footer'])) {
        $cur['mail']['footer'] = lb_site_mail_clip((string)$mail['footer'], 60);
    }
    if (isset($mail['mode']) && in_array((string)$mail['mode'], ['plain', 'html'], true)) {
        $cur['mail']['mode'] = (string)$mail['mode'];
    }
    $sql = lb_db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite'
        ? 'INSERT INTO app_settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v'
        : 'INSERT INTO app_settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)';
    try {
        lb_db()->prepare($sql)->execute(['site_mail_tpl', json_encode($cur, JSON_UNESCAPED_UNICODE)]);
    } catch (PDOException $e) {
        return ['ok' => false, 'error' => '保存失败：' . $e->getMessage()];
    }
    return ['ok' => true, 'tpl' => $cur];
}

/** 恢复默认 */
function lb_site_mail_tpl_reset(): array
{
    $sql = lb_db()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite'
        ? 'DELETE FROM app_settings WHERE k = ?'
        : 'DELETE FROM app_settings WHERE k = ?';
    try {
        lb_db()->prepare($sql)->execute(['site_mail_tpl']);
    } catch (PDOException $e) {
        return ['ok' => false, 'error' => '恢复失败：' . $e->getMessage()];
    }
    return ['ok' => true, 'tpl' => lb_site_mail_tpl_defaults()];
}

/** 拼 HTML 正文：文本转义、{重置链接} 变成可点链接（其余变量按文本插值） */
function lb_site_mail_tpl_html_body(string $bodyTpl, array $vars): string
{
    $parts = preg_split('/(\{[^{}]+\})/u', $bodyTpl, -1, PREG_SPLIT_DELIM_CAPTURE);
    $out = '';
    foreach ((array)$parts as $p) {
        if ($p === '') {
            continue;
        }
        if ($p[0] === '{' && substr($p, -1) === '}') {
            if ($p === '{重置链接}') {
                $url = (string)($vars[$p] ?? '');
                if (preg_match('#^https?://#i', $url) === 1) {
                    $esc = htmlspecialchars($url, ENT_QUOTES, 'UTF-8');
                    $out .= '<a href="' . $esc . '" style="color:#2C68FF;text-decoration:underline;">' . $esc . '</a>';
                } else {
                    $out .= htmlspecialchars($url, ENT_QUOTES, 'UTF-8');
                }
                continue;
            }
            $out .= nl2br(htmlspecialchars((string)($vars[$p] ?? ''), ENT_QUOTES, 'UTF-8'));
            continue;
        }
        $out .= nl2br(htmlspecialchars($p, ENT_QUOTES, 'UTF-8'));
    }
    return $out;
}

/**
 * 渲染一个站点邮件场景。
 * 返回 ['title' => 主题, 'body' => 纯文本正文, 'html' => HTML 卡片（mode=plain 时为空）]
 */
function lb_site_mail_tpl_render(string $sceneId, array $vars, ?array $tpl = null): array
{
    $tpl = is_array($tpl) ? $tpl : lb_site_mail_tpl_load();
    $def = lb_site_mail_tpl_defaults();
    $row = (isset($tpl['scenes'][$sceneId]) && is_array($tpl['scenes'][$sceneId]))
        ? $tpl['scenes'][$sceneId]
        : ($def['scenes'][$sceneId] ?? null);
    if (!is_array($row)) {
        return ['title' => '明序', 'body' => '', 'html' => ''];
    }
    $titleTpl = (string)($row['title'] ?? '');
    $bodyTpl = (string)($row['body'] ?? '');
    $title = strtr($titleTpl, $vars);
    $body = strtr($bodyTpl, $vars);
    $html = '';
    if ((string)($tpl['mail']['mode'] ?? 'html') === 'html') {
        $html = lb_notify_mail_card(
            $title,
            lb_site_mail_tpl_html_body($bodyTpl, $vars),
            (string)($tpl['mail']['footer'] ?? ''),
            (string)($tpl['mail']['color'] ?? 'blue'),
            true
        );
    }
    return ['title' => $title, 'body' => $body, 'html' => $html];
}

/* ===== 站点邮件（v125）=====
 *
 * 用途**严格限定两件事**：注册确认、找回密码。
 * 提醒通知绝不走这条通道——那是每个用户自己的 user_mail_config。
 * 这样站点邮箱不会被当成群发中继，用户的通知也只从他们自己绑的邮箱发出。
 *
 * 配置存 app_settings（管理员配一次，全站共用），授权码与用户级那套一样走 AES-256-GCM。
 */

function lb_site_mail_cfg_load(): array
{
    $enc = '';
    try {
        $enc = (string)lb_setting('site_mail_secret_enc', '');
    } catch (Throwable $e) {
        $enc = '';
    }
    $secret = $enc !== '' ? lb_secret_decrypt($enc) : '';
    return [
        'host' => (string)lb_setting('site_mail_host', ''),
        'port' => (int)lb_setting('site_mail_port', 465),
        'secure' => (string)lb_setting('site_mail_secure', 'ssl'),
        'user' => (string)lb_setting('site_mail_user', ''),
        'from' => (string)lb_setting('site_mail_from', ''),
        'name' => (string)lb_setting('site_mail_name', '明序'),
        'secret' => $secret,
        'hasSecret' => $enc !== '',
    ];
}

/** 对外只给「有没有配授权码」，不给任何片段 */
function lb_site_mail_cfg_public(array $cfg): array
{
    return [
        'host' => $cfg['host'],
        'port' => $cfg['port'],
        'secure' => $cfg['secure'],
        'user' => $cfg['user'],
        'from' => $cfg['from'],
        'name' => $cfg['name'],
        'hasSecret' => $cfg['hasSecret'],
    ];
}

function lb_site_mail_ready(): bool
{
    $c = lb_site_mail_cfg_load();
    return $c['host'] !== '' && $c['user'] !== '' && $c['from'] !== '' && $c['secret'] !== '';
}

/**
 * 保存站点邮件配置。secret 传空 = 保留已存的（与用户级一致，避免每次保存都要重填授权码）。
 */
function lb_site_mail_cfg_save(array $in): array
{
    $host = trim((string)($in['host'] ?? ''));
    $port = (int)($in['port'] ?? 465);
    $secure = (string)($in['secure'] ?? 'ssl');
    $user = trim((string)($in['user'] ?? ''));
    $from = trim((string)($in['from'] ?? ''));
    $name = trim((string)($in['name'] ?? ''));
    $secret = (string)($in['secret'] ?? '');

    if ($port < 1 || $port > 65535) {
        return ['ok' => false, 'error' => '端口应该在 1–65535 之间'];
    }
    if (!in_array($secure, ['ssl', 'tls'], true)) {
        return ['ok' => false, 'error' => '安全协议只能是 SSL/TLS 或 STARTTLS（不再支持明文）'];
    }
    /* 与用户级同一条规则：换了服务器或发信账号，旧授权码必须重填。
       同样放在 DNS 之前。 */
    $oldSite = lb_site_mail_cfg_load();
    $hostChanged = $host !== (string)($oldSite['host'] ?? '');
    $userChanged = $user !== (string)($oldSite['user'] ?? '');
    if (($hostChanged || $userChanged) && $secret === '') {
        return ['ok' => false, 'error' => '服务器地址或发信账号变更后，必须重新填写授权码'];
    }
    if ($host === '' || !lb_mail_host_ok($host)) {
        return ['ok' => false, 'error' => 'SMTP 服务器只能用「能解析到公网」的域名，例如 smtp.qq.com'];
    }
    if (!filter_var($user, FILTER_VALIDATE_EMAIL)) {
        return ['ok' => false, 'error' => '用户名要填完整邮箱地址'];
    }
    if ($from === '') {
        $from = $user;
    }
    if ($from !== $user) {
        return ['ok' => false, 'error' => '发件人必须和用户名完全一致，否则会被判为伪造发件人'];
    }

    $vals = [
        'site_mail_host' => $host,
        'site_mail_port' => (string)$port,
        'site_mail_secure' => $secure,
        'site_mail_user' => $user,
        'site_mail_from' => $from,
        'site_mail_name' => $name,
    ];
    if ($secret !== '') {
        $enc = lb_secret_encrypt($secret);
        if ($enc === '') {
            return ['ok' => false, 'error' => '授权码加密失败：服务器 openssl 不可用'];
        }
        $vals['site_mail_secret_enc'] = $enc;
    }
    try {
        lb_save_settings($vals);
    } catch (Throwable $e) {
        return ['ok' => false, 'error' => '保存失败：' . $e->getMessage()];
    }
    return ['ok' => true, 'cfg' => lb_site_mail_cfg_public(lb_site_mail_cfg_load())];
}

/** 用站点配置发一封。仅供注册确认与找回密码调用，别接到提醒调度里。 */
function lb_site_mail_send(string $to, string $subject, string $body, ?string &$err, string $html = ''): bool
{
    $cfg = lb_site_mail_cfg_load();
    if (!$cfg['hasSecret']) {
        $err = '站点邮件还没配授权码';
        return false;
    }
    if ($cfg['secret'] === '') {
        $err = '站点邮件授权码无法解密，请在设置里重新填一次';
        return false;
    }
    /* v268：$html 非空时走 multipart（纯文本 part 仍在，客户端自己挑） */
    return lb_mail_send($cfg, $to, $subject, $body, $err, $html);
}

/** 站点根地址：优先用设置里的 site_url，否则按请求头拼 */
function lb_site_url(): string
{
    $configured = '';
    try {
        $configured = trim((string)lb_setting('site_url', ''));
    } catch (Throwable $e) {
        $configured = '';
    }
    if ($configured !== '') {
        return rtrim($configured, '/');
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $host = (string)($_SERVER['HTTP_HOST'] ?? 'localhost');
    return ($https ? 'https://' : 'http://') . $host;
}
