# 从零部署「明序」——安装教程

> 给拿到本项目、想装到自己服务器上的人看的步骤。
> 实测环境：宝塔面板 + Nginx + PHP 8.2 + MySQL（2026-12-24 按本文完整走过一次全新安装，全部通过）。
> 文中示例：域名 `todo.example.com`，站点根目录 `/www/wwwroot/todo.example.com`，数据库 `lifeboard`——**请换成你自己的**。

## 0. 你需要什么

- 一台 Linux 云服务器（1 核 1G 能跑，建议 1 核 2G）+ 一个解析到它的域名；
- 宝塔面板（推荐，管理文件/数据库/SSL 最省事）；
- PHP **8.1+**（推荐 8.2），需要扩展：`pdo_mysql`、`openssl`、`curl`（`mbstring` 建议装）；
- MySQL 5.7+ 或 8.0（字符集 `utf8mb4`）；
- 会一点点命令行（下面的命令都可以直接复制到宝塔「终端」执行）。

> 不用宝塔也行：Nginx + PHP-FPM + MySQL 配好即可，把下文路径换成你的实际路径。

---

## 1. 下载安装包

打开 GitHub 仓库的 Releases 页面：

```
https://github.com/sl818/MingXu/releases/latest
```

在 **Assets** 里下载两个压缩包中的**安装包**：

- ✅ **`mingxu-v334-install.zip`**（每个版本号对应，例如 v334）——**全新安装选这个**，里面带 `install/` 安装向导、`README.md`、`LICENSE`、`docs/DEPLOY.md`、`docs/SMTP.md`；
- 同页通常还会附带 `mingxu-v334-update.zip`——那是**已有站点升级用的更新包**（不含 `install/`），新装用户不用下它。

**三点注意：**

1. **要下 Releases 里的安装包，不要点仓库页面的「Code → Download ZIP」**。后者是源码快照，会把 `e2e/`、`docs/`、测试脚本等开发文件一起带进网站目录（既不安全也臃肿）；安装包只含运行必需文件。
2. 解压看一眼结构：`index.html`、`home.html`、`api.php`、`install/`、`api/`、`db/`、`tools/`、`assets/` 等应该**直接在第一层**，不要多套一层文件夹。如果多套了（比如 `mingxu-v334/`），上传时请注意把里面内容放到站点根，不要出现 `/站点根/mingxu-v334/index.html` 这种嵌套。
3. 包内**不应有** `api/config.php`、`install.lock`、`install.token`（它们分别是安装时生成/手动建的）。包内**必须有** `install/index.php`（安装向导）；如果解压后没有它，从仓库 `install/index.php` 单独下载放到站点的 `install/` 目录里。

---

## 2. 建站与建空库（宝塔）

1. 宝塔 → 软件商店：安装 **Nginx**、**PHP 8.2**、**MySQL 8.0**（5.7 也可以）。
2. 宝塔 → 网站 → **添加站点**：
   - 域名：`todo.example.com`
   - 根目录：建议 `/www/wwwroot/todo.example.com`（记下它，下文统称「站点根」）
   - PHP 版本：**8.2**
   - 数据库：选「MySQL」，**同时创建数据库**——数据库名 `lifeboard`、用户名默认同名、密码用随机生成的强密码（**记下来**，安装向导第 2 步要填）、字符集 `utf8mb4`
   - FTP：不创建
3. 确认 PHP 扩展（宝塔终端）：

```bash
/www/server/php/82/bin/php -m | grep -iE 'pdo_mysql|openssl|curl'
```

三条都有输出即可；缺哪个去宝塔 → 软件商店 → PHP-8.2 → 设置 → 安装扩展，装完重启 PHP。

> **不要手动导入 `db/schema.sql`**：安装向导会自动建表，而且要求数据库必须是**空库**（里面有表会被拒绝，避免误覆盖）。
> 安装器只负责建表，不负责建库——所以先在宝塔建好空库。

---

## 3. 上传代码并解压

1. 宝塔 → 文件 → 进入站点根目录 `/www/wwwroot/todo.example.com`；
2. 把下载的 zip 上传到这里 → 右键「解压」；
3. 解压后确认：站点根目录直接能看到 `index.html`、`home.html`、`api.php`、`install/`、`assets/`、`db/`、`tools/`；
4. **删掉上传的 zip 压缩包**，不要把它留在网站目录里（会被别人直接下载）；
5. **站点根目录不要出现 `index.php`**：本项目根目录没有 `index.php`，安装器只在 `install/index.php`。根目录若有 `index.php`，Nginx 会优先执行它，导致首页 404 或异常。

修正属主与权限（宝塔终端）：

```bash
cd /www/wwwroot/todo.example.com
chown -R www:www .
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
```

（`chown` 若对 `.user.ini` 报 `Operation not permitted` 可忽略：它是宝塔防跨站用的只读文件，不动它。）

安装阶段 PHP 需要能写 `api/config.php`（生成在 `api/` 里）和 `install.lock`（生成在站点根），上面的 `chown` 已满足；装完后 `api/config.php` 会自动写成 640。

---

## 4. 配置 Nginx 与 PHP

### 4.1 Nginx 拦截规则（必须）

宝塔 → 网站 → 点你的站点 → 设置 → **配置文件**，在 `server { ... }` 内加入：

```nginx
client_max_body_size 8m;

# 这些目录只给 PHP 读取 / 安装器使用，禁止浏览器直接访问
location ^~ /api/ {
    deny all;
}
location ^~ /db/ {
    deny all;
}
location ^~ /tools/ {
    deny all;
}
# 每日快照的回退位置（正常情况下备份在站点外，这里是兜底保险）
location ^~ /backups/ {
    deny all;
    return 404;
}

# PWA：清单与 Service Worker
location = /manifest.json {
    types { application/manifest+json json; }
    default_type application/manifest+json;
}
location = /service-worker.js {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}
```

**不要拦 `/api.php`**（它在站点根目录，是全部接口入口）。`install/` 安装阶段需要能访问，装完删掉（见 §6.1）。

可选加固（推荐，防止有人把备份包/导出文件留在网站目录被下载）：

```nginx
location ~* \.(zip|tar|gz|sql|bak)$ {
    deny all;
    return 404;
}
```

保存后在终端验证 Nginx 配置语法（宝塔默认路径）：

```bash
/www/server/nginx/sbin/nginx -t
```

出现 `test is successful` 才算对；页面保存后宝塔一般会自动重载。

### 4.2 PHP 配置

宝塔 → 软件商店 → PHP-8.2 → 设置 → 配置修改，确认/改为：

```ini
post_max_size = 8M
upload_max_filesize = 8M
max_execution_time = 60
max_input_time = 60
display_errors = Off
log_errors = On
session.cookie_httponly = 1
session.cookie_samesite = Lax
```

保存后**重载/重启 PHP-FPM**。`post_max_size` 要大于单次保存的数据上限（接口默认 4MB）。

### 4.3 HTTPS

宝塔 → 网站 → 设置 → SSL → Let's Encrypt → 申请（域名要先解析到这台服务器）→ 打开「强制 HTTPS」。

没有 HTTPS 也能先用 HTTP 跑通，但登录密码会明文传输，**强烈建议上 HTTPS**（PWA 安装也要求 HTTPS）。

---

## 5. 备份目录（站点外）与 PHP 目录白名单

应用的每日快照默认写在**站点目录之外**的同级目录 `/www/wwwroot/lifeboard-backups`（不加密，浏览器访问不到）。建好并给 PHP 用户写权限：

```bash
mkdir -p /www/wwwroot/lifeboard-backups
chown www:www /www/wwwroot/lifeboard-backups
chmod 750 /www/wwwroot/lifeboard-backups
```

### 宝塔特别注意：`open_basedir`（防跨站攻击）

宝塔站点默认会在站点根放一个 `.user.ini`，限制 PHP 只能访问站点目录和 `/tmp`：

```
open_basedir=/www/wwwroot/todo.example.com/:/tmp/
```

这样 PHP **访问不到**平级的 `/www/wwwroot/lifeboard-backups`，保存时备份会静默失败（错误日志里会看到 `open_basedir restriction in effect`，并回退到站点内 `backups/`；回退分支需要密钥，没有密钥会拒绝写盘）。把备份目录加入这个站点的白名单：

```bash
cd /www/wwwroot/todo.example.com
cp -p .user.ini /tmp/user.ini.bak
chattr -i .user.ini
printf '%s\n' 'open_basedir=/www/wwwroot/todo.example.com/:/tmp/:/www/wwwroot/lifeboard-backups/' > .user.ini
cat .user.ini
chattr +i .user.ini
```

然后宝塔 → 软件商店 → PHP-8.2 → 设置 → **重载配置**（或重启）。

> - `.user.ini` 有防篡改锁定，不改它之前要先 `chattr -i`，改完 `chattr +i` 锁回；备份文件 `/tmp/user.ini.bak` 留作回滚。
> - 如果你在 `api/config.php` 里自定义了 `backup_dir`，同样要把那个绝对路径加进 `open_basedir` 白名单。
> - **不要把备份目录放在站点目录里面**；如果确实只能放站点内，必须在 `api/config.php` 里配置 `backup_key`（否则程序拒绝把明文备份落进 Web 根目录）。

---

## 6. 运行安装向导

### 6.1 先建安装令牌

没有令牌时安装器直接返回 404（防止全新服务器被别人抢先注册成管理员）：

```bash
cd /www/wwwroot/todo.example.com
touch install.token
```

### 6.2 打开安装向导

浏览器访问（HTTP 或 HTTPS 都行，按你已配好的）：

```
https://todo.example.com/install/index.php
```

（`/install/` 也会进到向导。）

**第 1 步 · 环境检查**：8 项——PHP 8.1+、PDO MySQL、Session、JSON、`db/schema.sql` 可读、`api/` 可写、`api/config.php` 可写、站点根可写。全绿后点下一步。

- 如果提示 `api/config.php 已有真实数据库配置`：说明之前装过或上传了带配置的包；要重装请先删除 `api/config.php` 并清空数据库。

**第 2 步 · 连接数据库**：填第 2 步建库时的信息——地址 `127.0.0.1`、端口 `3306`、数据库名 `lifeboard`、用户名 `lifeboard`、数据库密码；点「测试连接并建表」。

- 填错密码/连不上时，页面**只显示固定中文**「数据库连接或建表失败，请检查地址、库名与账号是否正确。」，不会打印 `SQLSTATE`、主机名等技术细节（细节只进服务器 PHP 错误日志）。
- 连接成功后安装器会确认库是空的，然后按 `db/schema.sql` 建 **13 张表**：`users`、`boards`、`board_revisions`、`push_sent`、`push_log`、`user_mail_config`、`app_settings`、`login_attempts`、`register_attempts`、`email_codes`、`password_resets`、`task_logs`、`schema_migrations`。
- 若提示「数据库里已经有表了」：换一个空库，或清空该库后重试。
- 安装器**不执行** `db/migrations/` 里的历史迁移文件（它们已并入 `db/schema.sql` 基线，不重放）；以后表结构升级由 `php tools/migrate.php` 负责（见 §9）。

**第 3 步 · 创建管理员**：

- 管理员邮箱（登录名，不会发邮件，任意合法邮箱格式即可）；
- 显示名称；
- 密码至少 **8 位** + 确认密码。

点「完成安装」。安装器会：

1. 生成 `api/config.php`（数据库连接信息 + 随机 64 位十六进制 `mail_secret`，权限 640）；
2. 在 `app_settings` 写入 `site_url`（当前 `协议://域名`，没写则不覆盖已有值）；
3. 创建第一个管理员账号（`is_admin=1`）；
4. 生成**邀请码**并打开注册开关；
5. 生成 `install.lock`，锁定安装向导。

**第 4 步 · 完成**：页面显示管理员邮箱和**邀请码**——把邀请码记下来（给要注册的人用）。

### 6.3 装完必须清理

```bash
cd /www/wwwroot/todo.example.com
rm -rf install
rm -f install.token
ls -l install.lock
```

- **`install/` 和 `install.token` 都要删**；`install.lock` **保留**。
- 清理后安装入口应为 404，首页应为 200。

### 6.4 装完自检

```bash
curl -s https://todo.example.com/api.php?action=status
# 期望：{"ok":true,"installed":true}

curl -s -o /dev/null -w "首页 / -> %{http_code}\n" https://todo.example.com/
# 期望：200

for u in db/schema.sql api/config.php tools/migrate_lib.php install/index.php backups/; do
  printf '%s  /%s\n' "$(curl -s -o /dev/null -w '%{http_code}' https://todo.example.com/$u)" "$u"
done
# 期望全部 403 或 404，不能有 200
```

然后浏览器打开 `https://todo.example.com/`：用刚建的管理员邮箱和密码登录 → 改一条待办并保存 → 看备份是否生成：

```bash
ls -lt /www/wwwroot/lifeboard-backups | head -5
```

正常应出现一个 `2026-xx-xx-<16位十六进制>.php` 文件（属主 `www`、权限 640）；开头是 `<?php exit; ?>` 加一行 JSON。若没有生成，先看宝塔网站错误日志 `/www/wwwlogs/todo.example.com.error.log` 最后几行，常见原因：§5 的 `open_basedir` 没改或 PHP 没重载、目录权限不对。

---

## 7. 登录、注册与管理员

- 打开域名：首页是官网介绍页；点「登录」输入管理员邮箱和密码进入工作台。
- 新用户注册：登录弹窗或首页 →「注册」→ 填写显示名称、邮箱、密码（≥8 位）、邀请码。管理员可在「用户管理」里把注册模式改成：邀请码 / 邮箱验证码 / 关闭。
- 设置 → 云同步 →「用户管理」（管理员可见）：用户列表、重置密码（对方所有已登录设备立即退出）、停用/启用账号、修改邀请码/注册开关/站点名称。
- 站点为**单设备登录**：同一账号后登录的设备会把前一设备踢下线。
- 管理员接口只返回账号字段，**没有读取其他用户看板数据的接口**；但如果需要绝对隔离，请自行评估「管理员可重置密码」这一固有权限。
- 忘记密码：登录弹窗「找回密码」会显示联系邮箱；管理员在「用户管理」里重置密码。

---

## 8. 通知与定时任务（可选）

登录后，个人提醒在「设置 → 提醒」里配置；全站级渠道凭证由管理员在「通知设置」抽屉里填。

### 8.1 通知渠道

支持 6 个渠道：浏览器通知、邮件、企业微信机器人、钉钉机器人、飞书机器人、Server酱 Max。

- **邮件提醒**：设置 → 提醒 → 邮件提醒，填 `smtp.qq.com`、端口 `465`、安全协议 `SSL/TLS`、用户名完整邮箱、16 位 QQ 邮箱授权码（不是 QQ 登录密码）。保存后点「发信测试」。
- **钉钉 / 飞书机器人**：群机器人 Webhook 完整地址；机器人安全设置选「自定义关键词」填 `明序`（本站消息末尾会带 `—— 明序`），**不支持加签**，也建议搭配关闭 IP 白名单（服务器出口 IP 可能变化）。
- **Server酱 Max**：只认 Max 版 SendKey `scx-<uid>-<24位>`（在 https://max.ft07.com 的「Key 管理」获取；旧版 Server酱³ 的 `sctp…`/`SCT…` 已不再支持）。
- 凭证保存后不会回显明文，只能覆盖；每个渠道卡片都有「测试发送」。所有渠道都必须走通知路由矩阵（11 板块 × 6 渠道），不会绕过矩阵直发。

### 8.2 每分钟推送（需要手机到点响）

宝塔 → 计划任务 → 添加任务：

- 类型：Shell 脚本
- 周期：**每 1 分钟**（代码只往前宽容 3 分钟，不能改稀）
- 脚本：

```bash
cd /www/wwwroot/todo.example.com && /www/server/php/82/bin/php tools/push_tick.php
```

（PHP 路径按实际版本调整，`ls /www/server/php/` 看目录名。）

自测（只打印不真发）：

```bash
cd /www/wwwroot/todo.example.com
/www/server/php/82/bin/php tools/push_tick.php --dry
```

### 8.3 每日快照的定时兜底（可选）

快照在每次保存/恢复成功时触发；长期没人登录的站点可加一个每天一次的定时任务：

```bash
cd /www/wwwroot/todo.example.com && /www/server/php/82/bin/php tools/backup_now.php
```

（建议用 `www` 用户跑，或宝塔计划任务默认 root 也没关系，文件属主不影响读取；手动跑可 `sudo -u www ...`。）

---

## 9. 升级已有站点

> 只对已经装好的站点。**不要**再建 `install.token`、不要再跑安装向导。

1. **备份**：宝塔 → 数据库 → 备份；把站点目录也打包备份一份。
2. 下载新版本的 **`mingxu-v334-update.zip` 更新包**（Release Assets 里带 `-update` 的那个；不需要 `install/`）。
3. 上传并覆盖代码，**保留** `api/config.php`、`install.lock`、`.user.ini`（建议上传前先删掉新解压包里的 `install/`，或覆盖后再次删除它；安装完成后本站点不需要安装目录）。
4. 修正权限（宝塔终端）：

```bash
cd /www/wwwroot/todo.example.com
chown -R www:www .
find . -type d -exec chmod 755 {} \;
find . -type f -exec chmod 644 {} \;
```

5. 如果新版本带了数据库结构变更（`db/`、`tools/` 有改动），按顺序执行：

```bash
cd /www/wwwroot/todo.example.com
PHP=/www/server/php/82/bin/php
$PHP tools/migrate.php --status     # 只读：看库状态
$PHP tools/migrate.php --dry-run    # 只读：预览将执行的变更
$PHP tools/migrate.php              # 执行（会加锁；空库会建表，旧库补基线后跑增量）
```

详细说明与回滚见 [MIGRATION-VERIFY.md](MIGRATION-VERIFY.md)。

6. 重载 PHP/Nginx，浏览器 Ctrl+F5 强刷；`curl -s https://你的域名/api.php?action=me` 能返回 JSON 即正常。

**不要覆盖的东西**：`api/config.php`（数据库密码、`mail_secret`）、`install.lock`、`.user.ini`、`backups/`、站点外备份目录。

---

## 10. 备份与恢复

### 10.1 应用自带的每日快照

- 触发：`save` 或 `restore` 成功之后；当天已有备份且 30 分钟内不重复写；超过 30 天自动清理；
- 位置：`api/config.php` 的 `backup_dir` → 否则 `/www/wwwroot/lifeboard-backups`（站点外，明文 JSON，首行 `<?php exit; ?>`）→ 都不可写时回退站点内 `backups/` 并**强制加密**（需要 `backup_key` 或 `mail_secret`，都没有则拒绝写盘）；
- 文件名：`YYYY-MM-DD-<16位随机十六进制>.php`；
- 恢复：

```bash
ls /www/wwwroot/lifeboard-backups/2026-12-24-*.php    # 先确认是哪份
/www/server/php/82/bin/php /www/wwwroot/todo.example.com/tools/restore_backup.php /www/wwwroot/lifeboard-backups/2026-12-24-xxxx.php          # 预演，只列不写
/www/server/php/82/bin/php /www/wwwroot/todo.example.com/tools/restore_backup.php /www/wwwroot/lifeboard-backups/2026-12-24-xxxx.php --yes    # 确认写回
```

### 10.2 数据库级备份（建议一定配上）

宝塔 → 数据库 → 找到 `lifeboard` → 备份（或设置每日自动备份，保留 7–14 天）。
也可以命令行：

```bash
mysqldump --single-transaction --default-character-set=utf8mb4 \
  -u lifeboard -p lifeboard | gzip > /www/backup/lifeboard-$(date +%F).sql.gz
# 恢复：
gunzip < /www/backup/lifeboard-2026-12-24.sql.gz | mysql -u lifeboard -p lifeboard
```

再配合云厂商的服务器快照，三层互相独立。

---

## 11. 排错速查

| 现象 | 原因 / 处理 |
|---|---|
| `/install/index.php` 返回 404 | 没建 `install.token`，或包里没有 `install/index.php`（去仓库补传）；装完后返回 404 是正常的 |
| 安装页 403 | `install.lock` 已存在（已装过）；要重装须删 `install.lock` + `api/config.php` + 清空数据库 |
| 安装页空白 / 500 | 看 `/www/wwwlogs/域名.error.log`；查 PHP 版本、`pdo_mysql`、`api/` 与站点根是否 `www` 可写 |
| 数据库连接失败（固定中文提示） | 地址/端口/库名/用户名/密码错；`127.0.0.1` 不行试 `localhost`；MySQL 是否运行；具体原因看 PHP 错误日志 |
| 提示数据库不是空库 | 换空库或清空该库后再试 |
| 装完首页 404 | ① 站点根目录是否错传了一个 `index.php`（本项目根目录没有它，删掉）；② Nginx `index` 列表是否含 `index.html`；③ 访问 `/index.html` 是否 200 |
| 保存后不生成备份文件 | 看错误日志：`open_basedir restriction in effect` → 按 §5 把 `/www/wwwroot/lifeboard-backups/` 加入 `.user.ini` 并重载 PHP-8.2；或目录非 `www` 可写；或 30 分钟内刚备份过；或没有看板数据 |
| 备份回退到了站点内 `backups/` 且没文件 | 外部目录不可写且没配 `backup_key`/`mail_secret`，防明文落 Web 根被拒；把外部目录建好并加白名单即可 |
| 保存 413 | 调大 Nginx `client_max_body_size`、PHP `post_max_size` / `upload_max_filesize`，并重载 |
| `/assets/...` CSS/JS 403 | 上传解压后权限不对：`find . -type f -exec chmod 644 {} \;`、目录 755，`chown -R www:www .` |
| 登录提示「会话校验失败」 | Cookie 被拦 / 域名或协议不一致 / `session.save_path` 不可写；清 Cookie 再试，确认 HTTPS 与访问域名一致 |
| 同一账号另一设备被踢 | 正常：单设备登录。新登录会把旧会话挤下线 |
| 邮件发不出去 | 用授权码不是 QQ 密码；465 配 SSL、587 配 STARTTLS；QQ 改密码后授权码失效需重生成 |
| 到点没有推送 | 没加每分钟计划任务，或没在通知路由矩阵里给对应板块勾渠道；先 `push_tick.php --dry` 看是否到了该发的时间 |
| 邮件提醒页保存报「服务器只能是公网域名」 | SMTP 服务器只接受能解析到公网域名的地址，内网/保留地址会被拒（安全设计）；改服务器地址后必须重填授权码 |
| 页面显示旧版本 / 样式没变 | Ctrl+F5 强刷；确认 `service-worker.js` 的版本号已随包更新 |

日志位置：宝塔 → 网站 → 你的站点 → 日志（`/www/wwwlogs/你的域名.log`、`.error.log`）；PHP 错误日志在宝塔 PHP 设置里可见。

---

## 12. 安全清单（部署后请过一遍）

- 宝塔面板：改强密码、改默认端口、开面板 SSL/安全入口，不要把 8888 直接暴露公网；
- 云防火墙只放行 80 / 443 / 22（SSH），**不要放行 3306**；
- 数据库用户只授权 `lifeboard` 库，不用 root 跑应用；应用连接地址 `127.0.0.1`；
- `api/config.php` 权限 640，不进 git、不发给别人；
- Nginx 必须有 §4.1 的四段拦截（`/api/` `/db/` `/tools/` `/backups/`）；顺手拦住压缩包后缀；
- 安装阶段才建 `install.token`，装完删除 `install/` 与 `install.token`，保留 `install.lock`；
- 网站目录里不要留安装包 zip、数据库导出、文档、测试脚本等；
- 全站 HTTPS；登录 Cookie 为 HttpOnly + SameSite=Lax；
- 备份目录在站点外、权限 750；回退站点内时必须配 `backup_key`；
- 注册默认走邀请码；不开放时在管理员面板关闭；
- 定期升级 PHP / MySQL / 宝塔，并给服务器做快照。

---

## 13. 相关文档

- [db/migrations/README.md](../db/migrations/README.md)：数据库迁移文件写法与命名规范
- [MIGRATION-VERIFY.md](MIGRATION-VERIFY.md)：迁移现场验证步骤（只读体检 / 打基线 / 空库回放 / 等价核对）
- [SMTP.md](SMTP.md)：QQ 邮箱授权码与 SMTP 细节
- [ARCHITECTURE.md](ARCHITECTURE.md)：整体架构与代码目录说明
