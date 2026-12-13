# PROMPT · 阶段 4 批 S（安全四项：A2 / A3 / A4 / A6）· 2026-12-13 20:50

> 把本文件全文复制到**新会话**的第一条消息。只读本文件 + 文中点名的文件，不要贴历史对话。
> **这是阶段 4 第一次真动后端。** 四条都是"仓库 public + 线上可被直接试"的攻击路径，判据不是"功能正常"，而是**旧攻击复现失败**。

---

## 0. 你是谁、边界在哪

你是**执行会话**，只做本批四条。可改：`api/backup.php`、`api/mailer.php`、`api.php`、`install/index.php`、`db/schema.sql`（**仅在确需时**，见 A4）、`index.html`（**仅 A4 的账号弹窗**）、`assets/ui/*.js`（仅 A4 触达处）、`e2e/`（对应单测与 mock）、`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`。

**不许改**：`assets/app.css`、`assets/theme-v2.css`、登录弹窗的现有邮箱登录流程（**176 个 e2e 的第一步靠它**）。

### 三条批次级决定（已定，不要重开）

1. **不 bump 版本、不出包、不推送**。A4 会改 `index.html`，本地版本号仍是 v332、线上也是 v332，这种"本地领先"是允许的；出包等 G 批之后统一走发布流程。
2. **不新增数据库表、不写迁移脚本**。A4 复用现成的 `email_codes`（`purpose` 字段已支持多用途）；迁移机制是 G 批的事。
3. **提交按三笔**：S1（A2+A3+A6）一笔 → S2（A4）一笔 → 文档一笔。每笔 `git add <具体文件>`，**不用 `-A` / `.`**。

### 坐标（20:50 实测；开工先用 `git log -1` 与 `grep -n` 复核，行号当快照）

| 项 | 值 |
|---|---|
| HEAD | `a7c301c`（以你开工时为准） |
| 版本 | 线上 v332 / 本地 v332，**本批不动** |
| `api/backup.php` | 168 行；`lb_backup_dir():23`、`lb_backup_is_mine():29`、`lb_backup_write():54`、`lb_backup_read():82`、`lb_backup_prune():100`、`lb_daily_backup():131` |
| 备份触发点 | `api.php:60` —— **无条件调用**（这是 A2 的一半问题） |
| boards 写入点 | `api.php` `case 'restore':1147`、`case 'save':1200`；实际 UPDATE 在 `:1183` `:1260`，INSERT 在 `:1236` |
| `lb_mail_host_ok()` | `api/mailer.php:37`；调用点 `:219` `:272` `:412` `:511` `:977` |
| 用户邮件配置保存 | `api/mailer.php:505–545`（`secret` 传空 = 保留旧密文，**这是 A3 的另一半问题**） |
| 站点邮件配置保存 | `api/mailer.php:967`（`lb_site_mail_cfg_save`，同一套 host 校验，**两条路都要改**） |
| `lb_site_mail_ready()` | `api/mailer.php:958`；发送 `lb_site_mail_send():1020` |
| 改邮箱分支 | `api.php:1272` `case 'profile_save'`，逻辑 `1283–1292`（只校验格式与唯一性就 UPDATE） |
| 会话纪元 | `api/bootstrap.php:158/167`（校验）、`:305`（登录时写入）；登录推进在 `api.php:163` |
| 安装器 | `install/index.php`：`$LOCK:18`、锁守卫 `:245`、`install_lock():178`、错误回显 `:303` `:391`、写配置 `:337` 前后 |
| `email_codes` | `db/schema.sql:123`（`email` / `purpose` / `code_hash` / `expires_at` / `used_at` / `ip`） |
| 发码限流范式 | `api.php:181` `case 'register_code'`（三重限流：快/日/IP，`:205–228`） |

### 环境（硬约束，先读这条）

**跑任何 Python 都必须写完整路径**：`C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`。

**禁止敲裸 `python`。** 本机有两套解释器：PATH 上的是 `binaries/python/versions/3.13.12`，**没有 playwright、没有 icalendar**；`tools/run_e2e.py:55` 是 `PY = sys.executable or 'python'` —— 你敲哪个 python，e2e 就在哪个环境里跑。敲错的表现是 `verify-ics-subscribe.py` 在 `import icalendar` 阶段崩溃，被记成"红"，然后你会去查一个不存在的缺陷（2026-12-13 实际发生过一次，白查一轮）。

所以本批所有命令一律长这样：
- `C:/Users/.../envs/default/Scripts/python tools/run_e2e.py --quick`
- `C:/Users/.../envs/default/Scripts/python tools/check_shell.py`
- `C:/Users/.../envs/default/Scripts/python tools/impact.py --owners`

**交付 3 的 `--quick` 汇总行必须附上解释器路径**，否则我按无效证据处理。

### 前置探测（开工第一件事，结果写进交付 1）

逐项跑，把**命令与输出**记下来：
1. `git log -1 --oneline`、`git status --porcelain --untracked-files=no`（应为空）。
2. `php -v`、`php -m | grep -E 'openssl|pdo_mysql|pdo_sqlite|mbstring'`。
3. **MySQL 是否可用**（A4 的验证码表与 A6 的实装都要它）：
   `php -r "new PDO('mysql:host=127.0.0.1;dbname=test','root','');"` —— 报错就记为"无可用库"，**不要自己去装 MySQL，也不要连线上库**。
4. `python tools/run_e2e.py --quick` 基线（现在应为 14 绿 / 0 黄 / 0 红；若仍 1 红且是 `icalendar`，记下来，与本批无关）。
5. `python tools/check_shell.py` 与 `node _check_script.mjs` 基线（均应退出 0；`used 258 / defined 269`）。

**没有 MySQL 时的处理**：A2 用 SQLite 注入（`e2e/test-backup.php` 已是这个路子）；A3 用桩；A4 与 A6 的"真装/真改"标为**未实装验证**，如实写进交付 3 的未解决项，**不许伪造通过**。

---

## 1. 交付节奏（本批停两次）

- **交付 1**：范围与风险表（四条逐条：改哪些文件 / 新增什么 / 判据 / 反测试 / 兼容与回退）+ 前置探测结果 → **停，等我批**。
- **交付 2**：**S1 = A2 + A3 + A6** 落地 + 自检 + 反测试 → **停**。
- **交付 3**：**S2 = A4** 落地 + 自检 + 反测试 + 十项回报。

为什么拆两段：A2/A3/A6 是纯后端与安装器，A4 要动前端弹窗和 e2e；混在一起出问题时，回退粒度会变成"整批回退"。

---

## 2. 四条（每条：利用路径 → 修法 → 必须复现的旧攻击 → 反测试 → 兼容）

### A2 · 备份

**利用路径**：`backups/` 在 Web 根内（`api/backup.php:23` → `api/../backups`），文件名 `YYYY-MM-DD.php` 可枚举；`api.php:60` **任何请求**（含未登录）都会触发写盘。首行虽为 `<?php exit; ?>`，但防护只成立在"PHP 被正确执行"这一个前提上——一旦 nginx/PHP 配置变化、或文件被静态层/备份同步工具吐出，泄露的是**全站所有用户的完整数据**。此外匿名者可反复触发，制造磁盘与 IO 压力。

**修法（三条同时做）**：
1. **目录移出 Web 根**：`lb_backup_dir()` 改为「`api/config.php` 里可选的 `backup_dir`（绝对路径）」→ 否则默认 `dirname(__DIR__, 2) . '/lifeboard-backups'`（站点目录之外的同级目录）。**若该目录不可写**，回退旧 `backups/`，但此时必须启用第 2、3 条（加密 + 随机后缀），并在 `error_log` 记一条"备份目录未移出 Web 根"。
2. **文件名加随机后缀**：`YYYY-MM-DD-<16位hex>.php`。同时保留对旧命名 `YYYY-MM-DD.php` 的**读取兼容**与 prune 兼容（两种命名都认，只删自己写的）。
3. **内容加密落盘**：`lb_secret_encrypt(json)` 后再落盘（复用 `api/secret_box.php`，密钥就是 A5 那把 `mail_secret`）。读取时先试 `lb_secret_decrypt`，失败再按旧明文格式解析（兼容历史文件）。**注意**：加密不可用（密钥缺失/openssl 缺失）时，**宁可跳过本次备份并记 error_log**，也不要把明文写进 Web 根内的目录。

**触发条件改法**：删掉 `api.php:60` 的无条件调用，改为在 **`case 'save'` 与 `case 'restore'` 成功之后**调用（两处都是已登录写请求）。另加 `tools/backup_now.php`（**只允许 CLI**：`PHP_SAPI !== 'cli'` 直接 exit），供 cron 使用；`DEPLOY.md` 写一行宝塔计划任务示例。

**必须复现的旧攻击（修前先做一遍，留输出）**：
- 未登录 `GET /api.php?action=none`（或任意 404 action）→ 观察 `backups/` 下出现当天文件（修前应该会）。
- `curl /backups/YYYY-MM-DD.php` → 返回空（PHP 执行了 exit）。

**判据（修后）**：
- 未登录任意请求跑 30 次 → `backups/` 与新的外部目录**都不新增文件**。
- 登录后 `save` 一次 → 外部目录出现一个 `YYYY-MM-DD-<hex>.php`，`head -c 32` 看到的是 `<?php exit; ?>` 之后**密文**，不是 `{"at":`。
- `curl /backups/新文件名` → 404 或空（文件已不在 Web 根）；用旧文件名访问历史文件 → 仍返回空。
- 用 `lb_backup_read()` 能读回新格式与旧格式各一份，`boards` 数量一致。

**反测试（造错必报）**：
- 把 `lb_backup_write` 的加密分支注释掉 → 检查脚本/单测必须红（**要求你写一个断言"落盘内容以 `<?php exit; ?>` 开头且不含 `"boards"` 明文"的用例**，这是本批唯一能长期守住这条线的机制）。
- 把随机后缀改回固定日期名 → 同一用例应红（文件名必须匹配 `-\d{4}-\d{2}-\d{2}-[0-9a-f]{16}\.php$` 之类的断言）。

**兼容与坑**：
- 历史备份**不迁移、不删除**（误删不可逆）；prune 只处理"自己命名的"文件，旧命名也照旧按 30 天清理（保持现状）。
- 先 `grep -rn "lb_backup_dir\|backups/" tools/ api/`，确认 `tools/restore_backup.php` 等是否有读路径依赖，有就同步改——**不许只改一处让恢复工具失效**。
- `e2e/test-backup.php` 会因格式变化而红：**允许更新它的断言**，但必须同时保留"空输入 / 非法日期 / prune 边界"三类原有用例，并新增上面那两条安全断言。

---

### A3 · SMTP

**利用路径**：`lb_mail_host_ok()`（`api/mailer.php:37`）已经拒绝 IP 字面量、`localhost` 与四类内网后缀，**但从不解析 DNS**。攻击者（或被盗的管理员会话）填一个**解析到内网/保留地址**的域名 → 服务器向 `127.0.0.1:25`、`169.254.169.254:80`（云元数据）等发起连接 → 内网探测 / SSRF。更直接的变现：把 host 改成自己的服务器，**授权码留空**（`:505–545` 的 `secret` 传空 = 保留旧密文）→ 触发 `mail_test`，服务器把**用户邮箱授权码**送去攻击者的 SMTP。此外 `secure=none` 允许凭据明文传输。

**修法（四条同时做，**用户级 `:505` 与站点级 `:967` 两条路都要改**）**：
1. **解析并拒绝私网/保留地址**：`dns_get_record($host, DNS_A | DNS_AAAA)`，任一结果落在以下网段即拒：`10/8`、`172.16/12`、`192.168/16`、`127/8`、`169.254/16`、`0/8`、`100.64/10`、`::1`、`fc00::/7`、`fe80::/10`、IPv4-mapped IPv6。**解析为空也拒**（不让"解析失败"变成绕过口）。
2. **连接时二次校验**：`fsockopen` 之后用 `stream_socket_get_name($fp, true)` 取实际对端 IP，再按同一份网段表判一次（防 DNS rebinding 的 TTL 竞态）。
3. **host 变更必须重填授权码**：保存时若 `$host !== $old['host']` 且 `$secret === ''` → 直接拒绝，提示"服务器地址变更后必须重新填写授权码"。同理 `smtp_user` 变更。
4. **`secure=none` 关闭**：保存时拒绝 `none`（提示改用 `ssl` 或 `tls`）；**已存量的 `none` 配置**在发送时强制走 STARTTLS，失败则本次发送失败并给出明确文案（"该服务器不支持加密，请改为 SSL/465 或 STARTTLS/587"）。这是一次**有意的行为变更**，`DEPLOY.md` 必须写明。

**必须复现的旧攻击（修前做一遍）**：
- 保存 `host=127.0.0.1` → 现在会被拒绝（这是已有的正确行为，记录它，别拆）。
- 保存 `host=example.com`（把 `example.com` 的 A 记录指向 `127.0.0.1` 无法在本机造，**改用本地 hosts 或直接给 `lb_mail_host_ok` 喂解析结果桩**）→ 记录修前"能通过校验"。
- 配好授权码后把 host 改成另一台（本地起一个假 SMTP 监听 2525）→ 修前能看到授权码被送到新 host。

**判据（修后）**：
- 上面三条旧攻击全部失败，且报错在**界面可见、不含内部 IP 细节**。
- 正常配置（`smtp.qq.com:465/ssl`）仍能发信（`mail_test` 成功）。
- 本机假 SMTP 收不到任何凭据（因为 host 变更被拒）。

**反测试（造错必报）**：
- 把网段判断改成"只拒 10/8" → 用 `192.168.1.1` 解析桩跑单测，必须红。
- 把"host 变更需重填"去掉 → 用"改 host + 空 secret"的直接调用，必须红。

**坑**：`dns_get_record` 在部分环境无 DNS 可用（返回 false）→ 按"拒绝"处理，并在错误文案里提示"服务器无法解析该域名"。别在这里抛未捕获异常。

---

### A4 · 改邮箱

**利用路径**：`api.php:1283–1292` 只校验格式与唯一性，然后直接 `UPDATE users SET display_name, email`。任何拿到会话的人（XSS、共享电脑、被偷的设备）都能把账号邮箱改成自己的，随后走"忘记密码"接管账号；**受害者不会收到任何通知**。

**修法（后端 + 前端，缺一不可）**：
1. **后端**：`profile_save` 拆成两条路径 —— 只改昵称走原逻辑；**邮箱变化必须同时满足**：`current_password` 校验通过、`code` 与 `email_codes`（`purpose='email_change'`、未过期、未使用）匹配、且校验后把该码置 `used_at`。全部通过才 UPDATE。
2. **验证码发送**：新增 action `email_change_code`，照 `case 'register_code'`（`api.php:181`）的三重限流（60 秒一次 / 每日上限 / 每 IP 上限）实现，`purpose` 用 `'email_change'`，发到**新邮箱**。
3. **会话纪元**：UPDATE 成功后 `session_epoch = session_epoch + 1`，并在**当前会话**里把 `$_SESSION['epoch']` 同步成新值（这样"本机不掉线、其它设备全踢"；不同步会把用户自己也踢下线）。
4. **通知旧邮箱**：`lb_site_mail_ready()` 为真则发一封"邮箱已变更"通知到**旧地址**；未配置站点邮件则跳过并 `error_log`，**不阻塞改邮箱**。
5. **前端**：`index.html` 的账号弹窗（`cloudAccountModal()` `index.html:2712`；提交 `cloudDoSaveProfile()` `:2749`；弹窗 HTML 在 2712 之后）增加「当前密码」「新邮箱验证码」「发送验证码」三件。新按钮必须走 `data-act` 并在 `ACTIONS` 里注册（**⑪ 卡口会拦**）。验证码按钮的 60 秒倒计时照 `reg-send-code`（`index.html` 内）的现成写法。
6. **只许在"邮箱确实变了"时才要密码与验证码**：只改昵称不许多余步骤（否则每个用户改个名字都要收码）。

**判据（四条路径，缺一即打回）**：
- 不带 `current_password` → 400，邮箱不变。
- 密码错 → 400，且不消耗验证码。
- 验证码错/过期/已用 → 400，邮箱不变。
- 全对 → 200，`users.email` 变了，`session_epoch` +1，当前会话仍可用，**另一个会话（可用两个浏览器或先复制 cookie 实测）立刻 401**。
- 旧邮箱收到通知（站点邮件可用时）。

**反测试（造错必报）**：
- 把密码校验注释掉 → 上面第 1 条必须红。
- 把 `used_at` 更新去掉 → 同一验证码连用两次必须红（第二次应拒）。
- 把 `epoch` 递增去掉 → "另一会话应 401"必须红。

**坑**：
- 验证码表按 `email + purpose` 建索引（已有 `idx_code_email`），新用途**不要新建表**。
- `e2e/verify-profile.py` 现在只填昵称，会因新校验而红：**允许更新它**，但必须新增两条安全断言（缺密码/错码被拒），不许只把旧断言删掉凑绿。
- e2e 的 API mock 在 `e2e/_boot.py`（`do_POST` 在 `:177`）里，要补 `email_change_code` 路由，否则 mock 下拿不到码。
- 前端改动后必须重跑 `node _check_script.mjs`（`used` 会从 258 上升，`missing` 必须仍为 0）。

---

### A6 · 安装器

**利用路径**：`install/index.php` 只靠 `install.lock`（`:245`）判定"装过没"。**全新服务器上没有任何锁**，任何访问者都能打开向导：① 自己建库、建管理员，把站点变成他的；② 在 step 2 通过报错把 PDO 原文（含主机、库名、账号）回显到页面（`:303` `:391`）；③ 反复试库耗尽连接。
**前置**：只需站点可达、且管理员还没装。

**修法**：
1. **安装令牌（文件门禁）**：`install/` 下所有请求，先判站点根 `install.token` 是否存在；不存在 → **直接 404 + 纯文本**，不渲染任何向导页面（连"环境检查"也不给，那个页面会泄露 PHP 版本与目录可写状态）。存在则继续，`install.lock` 逻辑保持不变。
2. **`DEPLOY.md` 写清流程**：上传后先 `touch install.token`（内容随意）→ 访问 `/install/` → 装完删掉 `install.token` 与 `install/` 目录。**验收文档里必须出现这两条删除命令**，否则下次部署又会把向导留在线上。
3. **错误信息泛化**：`:303` `:391` 的 `$e->getMessage()` 不再上屏，改为固定文案 + `error_log('lifeboard install: ' . $e->getMessage())`。DB 连接失败只提示"数据库连接失败，请检查地址、库名与账号"。

**判据（修后）**：
- 无 `install.token` → `curl -i /install/` 返回 **404**，body 里没有 `INSTALL`、没有 PHP 版本、没有目录可写状态。
- `touch install.token` 后 → 正常显示 step 1；删掉 → 又回到 404。
- 故意填错库密码 → 页面只显示固定文案，`PDOException` 原文只出现在 PHP error_log 里（贴日志片段证明）。

**反测试（造错必报）**：
- 把 token 判断改成 `if (false)` → 上面的 404 断言必须红。
- 把 `getMessage()` 放回页面 → "body 不含 `SQLSTATE`"这条断言必须红。

**坑**：`install.token` 必须加进 `.gitignore`（现有已忽略 `api/config.php` / `install.lock` / `backups/`，只缺这一行）；同时 `CONTRIBUTING.md` / `pull_request_template.md` 里已有的"不要提交 install.lock / backups/"清单可以顺带补一行 token（属文档一笔）。

---

## 3. 提交与回退

| 笔 | 内容 |
|---|---|
| S1 | `api/backup.php`、`api/mailer.php`、`api.php`（A2 触发点 + A3 保存路径）、`install/index.php`、`tools/backup_now.php`（新）、`e2e/test-backup.php`、`e2e/test-mailer.php`、`.gitignore` |
| S2 | `api.php`（A4）、`index.html`（账号弹窗）、`e2e/verify-profile.py`、`e2e/_boot.py` 等 mock |
| 文档 | `docs/DEPLOY.md`、`docs/CHANGE-MAP.md`、`CONTRIBUTING.md`/PR 模板各一行 |

**回退**：每个文件 `git checkout <本批第一笔之前的 SHA> -- <file>`；本批**无数据库迁移**，因此无 SQL 回滚。若 A4 已上线后要退，注意 `session_epoch` 已被推进（不可逆但无害：所有人重登一次）。

## 4. 红线（本批特有，逐条都是踩过的）

1. **不改产品让测试变绿**；但本批确有"行为有意变更"（A2 格式、A4 校验、A3 禁 none），此时**允许改测试**，前提是同时**新增**证明新行为的断言，且原有用例不得删除。
2. 不整读 `index.html`（14,312 行），一律 `grep -n`。
3. `git add <具体文件>`，不用 `-A` / `.`。
4. 数字化断言必须脚本输出后粘贴，禁止手算。
5. 任何文档/脚本/注释不得出现账号口令；口令只在本机 `.env.local`。
6. **不碰线上库、不碰线上 SMTP 配置、不推送、不 bump 版本、不出包**。
7. 登录弹窗的**现有邮箱登录流程**一行不改（176 个 e2e 的第一步靠它）。

## 5. 不做

- 不做 B 系列（墓碑/合并语义）、不做 C 系列（提醒口径）——那是 D / F2 的事。
- 不做 G 的迁移机制（本批刻意不新增表）。
- 不顺手修 `verify-ics-subscribe`、不重建索引、不动 `contracts.json` / `PHP-CALLS.md`。
- 不新增预览页；A4 的界面变更用一张截图 + 文字说明即可，不另做对比页（这条例外：若界面差异大，等我看过截图再定）。

## 6. 交付 3 的十项回报

1. 前置探测的原始输出（git / php / MySQL 可用性 / `--quick` 基线）；
2. 四条各自的**旧攻击复现**记录（修前）与**失效证明**（修后），成对给出；
3. 反测试（八组）的造错/复原输出；
4. 终态数字：`node _check_script.mjs`（used/defined/missing）、`check_shell`、`--quick`（**必须附解释器完整路径**）、相关 `--module`；
5. 规模：`git diff --stat` 原文；
6. 文档改动清单（含 `install.token` 删除命令是否写进 DEPLOY）；
7. 未解决项（尤其 A4/A6 若因无 MySQL 未实装）；
8. 与提示词不符处（我写的行号/事实有误就直接说，不要照着错的硬做）；
9. 三笔提交号 + `git status --porcelain --untracked-files=no` 空输出；
10. 给下一批（D-a）的一句话建议。

---

*本提示词由阶段 4 统筹会话于 2026-12-13 20:50 生成。行号均为快照，开工前用 `git log -1` 与 `grep -n` 重核。*

---

## 7. 统筹裁定（2026-12-13 21:05，交付 1 批复，优先于上文冲突处）

### 7.1 三个取舍

| 问题 | 裁定 |
|---|---|
| A2 的 `backup_dir` 写在哪 | **选项 A**：允许改 `api/config.example.php`，**只加空键 `backup_dir` 与注释**，不动现有键的顺序与值 |
| A4 验证码邮件模板 | **不采纳"复用 register_code"**。该场景文案是"注册验证码"，对改邮箱是误导，且模板是用户可编辑文案，安全验证码不该走用户可编辑内容。**改为 `lb_site_mail_send()` 直发纯文本**，文案固定在一处函数里 |
| A4 旧邮箱通知 | **选项 A**：直发纯文本，不建模板 |

补一句口径：验证码与"邮箱已变更"属**事务性邮件**，与 `password_reset` 同口径，**不进通知路由矩阵**（矩阵管的是站内/浏览器/IM 的业务提醒）。

### 7.2 一条比原文更严的要求：备份加密密钥不得来自数据库

交付 1 指出"密文可解性与库同生共死"，这条会毁掉备份的意义——备份存在的理由就是"库挂了还能捞"。裁定：

- **默认分支（目录在 Web 根之外）**：**不加密**，靠"根外 + 16 位随机后缀"。恢复不依赖任何密钥，符合备份本意。
- **回退分支（目录仍在 Web 根内）**：**必须加密**，密钥来源顺序 `config['backup_key']` → `config['mail_secret']` → **拒绝写盘 + error_log**。**不允许**在备份同目录生成 key 文件（等于把钥匙和锁放一起），**禁止**使用 `app_settings.mail_secret_key`。
- 因此"落盘不含 `"boards"` 明文"这条断言**只对回退分支成立**，两种分支要分别断言。

### 7.3 三条必须补的静态/结构断言（不依赖数据库与网络）

1. **A2 触发点**：在 `e2e/test-backup.php` 里读 `api.php` 源码断言 —— 顶层（`case` 之外）不存在 `lb_daily_backup(` 调用，且恰好两处调用分别位于 `case 'save'` 与 `case 'restore'` 分支内。这条替代无法在本地执行的"未登录 30 次不落盘"（该判据降级原因见交付 1 第四节，接受）。
2. **A3 两处硬编码同源**：禁 `none` 必须同时改 `lb_mail_secure_ok()`（常量 `LB_MAIL_SECURES`）与站点级的 `in_array($secure, ['ssl','tls','none'])`（`api/mailer.php:983`）。加一条断言：源码中不再出现把 `'none'` 当合法值的分支。
3. **A2 密钥来源**：断言 `api/backup.php` 里不出现 `mail_secret_key`（禁止库内密钥）。

### 7.4 部署侧必须写进 DEPLOY.md 的两段

- 回退分支的 nginx 兜底：`location ^~ /backups/ { deny all; return 404; }`；
- 外部目录：`mkdir -p /www/wwwroot/lifeboard-backups && chown www:www`，并在 `config.example.php` 里显式 `backup_dir` 的填法。

### 7.5 边界重申

- S1 **不碰 `index.html`**；`_boot.py` 无需改（`profile_save` 的 mock 只在 `verify-profile.py:96-101`）。
- `tools/backup_now.php` 必须显式 `require` `bootstrap.php` + `secret_box.php`（`api.php` 的 require 顺序是 backup 在 secret_box 之前，函数延迟解析不出错，但独立入口要自己保证）。
- `email_codes.purpose` 是 `VARCHAR(16)`；`email_change` 占 12，够用，**将来命名别超过 16**。

