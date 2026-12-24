# 台账 · 阶段 4（统筹维护）

> **当前统筹交接文件：`docs/PROMPT-阶段4-统筹接手-5.md`（2026-12-17 12:40，取代第四版）。状态与进度以本文件为准（当前 13 / 13：阶段 4 全部完成——G 拆 G1/G2 均已放行结项 12-17；上线前验收清单见本文件；出包 / 上线等陛下指令）。**
> 只记「状态 / 放行判断 / 提交 SHA」，不记执行细节。执行细节进各批提示词与 `.workbuddy/memory/YYYY-MM-DD.md`。
> **SHA 由统筹填**（执行会话不填自己的）。

## 顺序（硬约束）

`A0 → C → S → D-a → D-b → H1 → H2 → E1 → E2 → E3 → F1 → F2 → G`
候选（不占工期，点名才启动）：L 社会化登录 · U 图片方案 · I AI 写入接口

## 状态

| 段 | 内容 | 状态 | 提示词 | 交付 | 提交 | 放行 |
|---|---|---|---|---|---|---|
| A0 | 口令轮换 + 6 文件脱敏 | 完成（2026-12-13） | — | — | `638007d` | 已放行 |
| **C** | 工具补盲八件（T5/T1/T3/⑪/impact/A1/A5/T4） | **已放行结项（20:32）** | `docs/PROMPT-阶段4-批C.md` | 1 ✓ 2 ✓ 3 ✓ | `b36f57f` `58b0861` `7195eb6` `0f15d4c` | 已放行 |
| **S** | 安全四件（A2 备份 / A3 SMTP / A4 改邮箱 / A6 安装令牌） | **已放行结项（21:52）** | `docs/PROMPT-阶段4-批S.md` | 1 ✓ 2 ✓ 3 ✓ | `0fcdbfb` `3ada4dd` `6aa8364` `5dcec92`（4 笔：第 4 笔是 21:59 补的"define 只许在 e2e/"边界固化） | 已放行 |
| **D-a** | 墓碑统一（B1）+ `updatedAt` 判定（B2）+ 转义（B4-1） | **已放行结项（12-14 11:50）** | `docs/PROMPT-阶段4-批D-a.md` | 1 ✓ 2a ✓ 2b ✓ 3 ✓ | `0910e5f` `459c3fa` `d4f8780` `d19149b` `52eb86d` | 已放行 |
| D-c | B4-2 ID 清洗与引用修正（52 行引用面） | 新登记，待排（不插队） | — | — | — | — |
| **D-b** | C1 债务级通知三字段 + C5 服药业务日期 | **已放行结项（12-14 13:45）** | `docs/PROMPT-阶段4-批D-b.md` | 1 ✓ 2 ✓ 3 ✓ | `dc69bad` `e3c07d4` `b952b38` | 已放行 |
| **H1** | CSS 试点：类名清单 + `task` 独占类纯搬运（220 条 / `app.css` 4910→4616） | **已放行结项（16:25）** | `docs/PROMPT-阶段4-批H1.md` | 1 ✓ 2 ✓ 3 ✓ | `14ab391` `423c307` `74441d3` `fccf54d` `fb2b0d5` `a11cacb` | 已放行 |
| **H2** | CSS 试点：task 域 token 化（动效归位已移出本批；39 条阻塞不解，只做工具自检） | **已放行结项（19:12）** | `docs/PROMPT-阶段4-批H2.md` | 1 ✓ 2 ✓ 3 ✓ | `d939b22` `ae23f22` `adfc614` `44ab5d8` | 已放行（裁定 §7/§8/§9） |
| E1 | 今日页卡片注册表（登记） | **已结项**（12-15 补跑 `--full --jobs 1` = 126 绿 / 0 黄 / 0 红 / 0 已知腐化，4,457.1s） | `docs/PROMPT-阶段4-批E1.md` | 1 ✓ 2 ✓ 3 ✓ | `52238db` `52705d8` `70b6f01` `2c55d48` `f2bbc2d` `dbb4552` | 已放行（裁定 §7/§8/§9；欠账已清） |
| E2 | 今日页卡片编辑态 + 两档版式 + 天气卡骨架（新建 `today.css`） | **已放行结项（12-15 19:20，9/13）** | `docs/PROMPT-阶段4-批E2.md` | 1 ✓ 2 ✓ 3 ✓ | `59f6fea` `a6ea985` `699aec3` `b3ed3b8` `0ddcedc` `667d3dc` `5105d36` | 已放行（裁定 §7/§8；`--full` 129 绿 / 0 红 / 0 已知腐化） |
| E3 | 今日页视觉细化（A2）+ 动效（B2）+ 前后对比预览（C 时钟卡 / D 天气 / E 编辑态按陛下定跳过） | **已放行结项（12-16 12:40，10/13）** | `docs/PROMPT-阶段4-批E3.md` | 3 ✓（A2+B2 范围） | `889f919` `82394a0` `94a26ff` | 已放行（裁定 §8；full 129绿 + 1 时段假红、窗外复跑 59/0 等价 130 绿） |
| F1 | 通知路由升级：三渠道（钉钉/飞书/SCMax）后端 + 路由数据层 | **已放行结项（12-16 15:45，11/13）** | `docs/PROMPT-阶段4-批F1.md` | 1 ✓ 2 ✓ 3 ✓ | `b2ab105` `482a3a6` `d53b300` `b62c894` `af18f24` | 已放行（裁定 §8/§9；`--quick` 19 绿；`--full` 134 绿/0 红/0 已知；三渠道真实发送待陛下现场执行） |
| F2 | 通知 · 第 2 段：抽屉 + 12 入口 + 凭证/矩阵 UI + 提醒口径修正（C2/C3/C4） | **已放行结项（12-17 00:50，12 / 13）** | `docs/PROMPT-阶段4-批F2.md` | 1 ✓ 2 ✓ 3 ✓ | `282e141` `ab52216` `18d667d` `65fbbac` `9c2c86e` `bc49894` `5751f63` `d6139f6` `420cc8e` `3058359` | 已放行（裁定 §8/§9；`--quick` 20 绿；`--full` 141 脚本：140 绿 + `verify-task-drawer` 时段假红（窗外复跑 59/0）= 等价 141 绿 / 0 红；预览页 2.45MB） |
| G | `schema_migrations` + `tools/migrate.php`（拆 G1 机制 / G2 只读审计比对+SOP+收口） | **G 已放行结项（12-17 18:05）——阶段 4 = 13 / 13 段完成**（G1 17:22 放行；G2 18:05 放行） | `docs/PROMPT-阶段4-批G1.md`（§8.1–§8.5）+ `docs/PROMPT-阶段4-批G1b.md`（§8/§9）+ `docs/PROMPT-阶段4-批G2.md`（§8 裁定、§9 结项） | G1a 2 ✓；G1b 3 ✓；G2 3 ✓ | `82c5e40` `472b515` `f89bed2` `84ee210` `325c8a5` `ece5e4c` | 已放行（quick 21 独立复跑；test-migrate 165/0；full 142 沿用 G1b 终态第二轮全绿 exit 0；G2 豁免 full；真实 MySQL 四场景待现场 SOP） |

## 已定决策（24 项，权威在 `_preview-阶段4-任务说明-2026-12-13.html#ok`）

不在本文件复述细节，只记「不要重开」：三渠道凭证（AES-256-GCM 存 `app_settings`，不用环境变量）· 逾期语义五处统一 · CSS 只拆 `task` · E 批新建 `assets/ui/today.css` · S 批不与功能批同会话 · B3 不修 · B5 只补差集 · 图片/社会化登录/AI 只留档。

## 上线前验收清单（本机缺 MySQL，欠账在此，不散落）

- A2：未登录任意请求不落盘；登录 save 后外部目录出现 `YYYY-MM-DD-<16hex>.php` 且为密文/明文（按分支）。
- A4：改邮箱 200 路径（`users.email` 真变、`session_epoch` +1）；另一会话下一秒 401。
- A6：install 第 3 步真装（建管理员、写 config、生成 install.lock）。
- A3：`smtp.qq.com:465` 真实发信一条；本机假 SMTP 收不到任何凭据。
- 线上 `/www/wwwroot` 若不可写 → 回退站点内分支，此时必须配 `backup_key`，否则拒写（DEPLOY.md 已写）。
- G1/G2：按 `docs/MIGRATION-VERIFY.md` 现场 6 步——只读快照（`migrate.php --status`/`--dry-run` + `migrate_audit.php --dump` 留底 + 12 表 `CHECKSUM TABLE`）→ `migrate.php --baseline` 只打标（复核 `schema_migrations` 仅 1 行 `0000_baseline / __baseline__ / baseline`、CHECKSUM 不变、`up` 无待办）→ 空库回放（临时库 13 表）→ `migrate_audit.php --compare` 差异 0 → 幂等复核；5.7↔8.0 显示差异按 SOP §C3 判定。
- F1：三渠道真实发送现场执行（`printf '%s' "$SECRET" | php tools/push_test.php --channel dingtalk|feishu|scmax --secret-stdin`，脱敏输出）。

### 现场验收记录（2026-12-24，线上真环境）

- ✅ **Nginx 访问控制**：线上站点配置原缺 `/api/`、`/db/`、`/tools/`、`/backups/` 四段 `location ^~`（`/db/schema.sql` 等 200 可下载）。已按 DEPLOY §6.1 补齐并 `nginx -t`/`reload`。复测：`/db/schema.sql`、`/db/migrations/README.md`、`/db/migrations/2026-10-29_push.sql`、`/tools/migrate_lib.php`、`/tools/migrate_audit_lib.php`、`/api/config.php` = 403；`/install/index.php` = 404；`/backups/` = 404；首页 200、`api.php?action=status` = `{"ok":true,"installed":true}`。
- ✅ **G-0 数据库已备份**：宝塔手动数据库备份 `todo_csl88_top_2026-12-24_14-22-0…`（1.93 MB，14:22:04）；站点目录备份 `todo.csl88.top_20261224_142240.tar.gz`（4.47 MB）。
- ✅ **G-1 迁移只读体检**：`--status` → 基线库、未打标、已应用 0 / 待应用 0、历史迁移 10；`--dry-run` exit 0（`schema.sql` 校验 `f71179328b33`、末行「本次不会写入数据库。」）；`migrate_audit.php --dump` 留底 `/tmp/online-before-baseline.sql`（7,605 B，12 张表）+ 12 表 CHECKSUM 已记。
- ✅ **G-2 打基线**：`migrate.php --baseline` → `[OK] 已写入基线标记：0000_baseline（仅打标，未执行增量）`，exit 0（applied_at 2026-12-24 14:44:50）。
- ✅ **G-3 打标后复核**：`--status` → 基线标记 `0000_baseline / __baseline__ / 2026-12-24 14:44:50 / 校验 f71179328b33`；12 表 CHECKSUM 打标前后逐行一致（12/12）；`migrate.php` → `[OK] 无待办：基线已打标，无待应用迁移。` exit 0。
- ✅ **G-4 空库回放**：临时库 `todo_migrate_replay`（`/tmp/lb-replay` 配置副本）；`--status` 空库（0 张业务表）→ `--dry-run` 13 条语句 / 13 张表 → 初始化 `[OK] 已按 db/schema.sql 初始化：执行 13 条语句` + 写基线 → 二次执行 `[OK] 无待办` → 状态基线库（12 表 / 82 列、applied_at 15:01:01、校验 f71179328b33）。
- ✅ **G-5 等价比对（含顺序差异判定）**：`--compare /tmp/online-after-baseline.sql` 报 2 张表不一致（`push_log` 第 6 行 `board` vs `kind`；`users` 第 9 行 `ics_token` vs `created_at`，exit 1）。逐表排序行比对：两张表列名/类型/默认值/索引行**完全一致**，仅列顺序不同（线上为历史 ALTER 后加列排尾，`schema.sql` 为逻辑顺序）；13 张表全部排序后逐表一致（13/13「同」），按 SOP §C3 判为可接受显示差异。临时库与 `/tmp` 回放文件待清理（`/tmp/online-before-baseline.sql`、`/tmp/online-after-baseline.sql` 留证）。
- ✅ **F1 三渠道真实发送**（2026-12-24 站点 UI「测试发送」现场）：钉钉、飞书、Server酱（SCMax）三张凭证卡保存后点测试发送均提示成功，对应钉钉群、飞书群、手机 App 均实际收到含「明序」字样的测试消息；凭证只写不回显（脱敏）。
  - ⚠️ **SCMax 版本适配缺口（2026-12-24 记录）**：当前产品按 **Server酱³** 协议实现（只认 `sctp…`/`SCT…`，目标拼 `https://<uid>.push.ft07.com/send/<key>.send`）。官方公告 Server酱³ 将于 2027 Q1 停止运营，由 **Server酱 Max** 替代；Max 新 SendKey 为 `scx-<uid>-<24位>`、专属域名 `https://<uid>.max.ft07.com`、新接口 `POST /v1/send`（兼容接口 `/send/{key}` 支持老协议）。本次三渠道测试走的是迁移/兼容后仍可用的旧 `sctp` Key；**Max 新协议适配另开对话处理**（陛下 2026-12-24 决定）。
- ✅ **A2 每日备份**：
  - 未登录 30 次请求前后备份文件数 `0 -> 0`（不落盘）。
  - 备份目录 `/www/wwwroot/lifeboard-backups`（站点外，`drwxr-x--- www:www`）；首次网页保存遇到 **PHP `open_basedir`** 隔离（`.user.ini` 仅允许 `todo.csl88.top/:/tmp/`，备份进程回退站点内 `backups/` 且无密钥拒写）→ 已把 `/www/wwwroot/lifeboard-backups/` 加入 `.user.ini` 白名单（先备份 `/tmp/user.ini.bak-20261224`，`chattr -i` 改完 `chattr +i` 锁回）并重载 PHP-8.2。
  - 登录保存后生成 `2026-12-24-606ac964d244a1f0.php`（674,794 B，`www:www`，17:00）；首行 `<?php exit; ?>` + 明文 JSON（含 `"boards"`，站点外不加密）；`tools/backup_now.php` 以 www 运行成功（写 `2026-12-24-72e9d613e9b6743a.php`，后挪至 `/tmp/lifeboard-test/` 留证）；`/backups/` -> 404。
  - 备注：Nginx `error_page 404 /404.html;` 但根目录无 `404.html`，404 时错误日志有 `open() .../404.html failed` 噪音（不影响功能，待整理）。
- ✅ **A3 SMTP 邮件提醒**：
  - 正常发信：账号「邮件提醒」填 `smtp.qq.com:465 + SSL/TLS` + QQ 邮箱 16 位授权码，保存后点「发信测试」→ 页面提示「发出去了，看看邮箱」，账号邮箱实际收到测试邮件（2026-12-24 17:06）。
  - 三条安全拒绝均按预期被拦（页面中文提示、配置未被改坏，刷新后仍为 `smtp.qq.com / SSL/TLS / 465` 且已开启）：① 内网地址 `127.0.0.1` 被拒（前端先拦「服务器只接受域名，例如 smtp.qq.com」；后端同规则文案为「SMTP 服务器只能用『能解析到公网』的域名…」）；② 改服务器地址为 `smtp.163.com` 且授权码留空 → 「服务器地址或登录账号变更后，必须重新填写授权码」；③ 安全协议选「不加密」→ 「安全协议只能是 ssl / tls（不再支持明文投递）」。
- ✅ **A4 改邮箱**（额外管理员测试账号 id=7，未用 `test@sl00.top`；测完已改回）：
  - 只改昵称保存 → 成功、不出现密码/验证码框。
  - 拒绝路径：缺当前密码 → 「改邮箱需要先输入当前密码」；错当前密码 + 随意 6 位码 → 「当前密码不正确」；点发送验证码 → 按钮 60 秒倒计时、新邮箱收到 6 位码；错验证码 → 「验证码不正确或已过期，请重新获取」；邮箱均未变。
  - 成功路径：正确密码 + 正确验证码 → 提示「邮箱已更换，旧邮箱已收到通知」；旧邮箱实际收到「【明序】邮箱已变更」通知邮件；当前浏览器刷新仍登录；`session_epoch` 21 → 22（改邮箱 +1）；旧邮箱登录报「邮箱或密码不正确」，新邮箱登录成功（登录再 +1 → 23），原浏览器刷新被踢下线，新会话正常。
  - 已改回原邮箱：提示正确；SQL 复核 `email` 恢复原值、`session_epoch` 24（22 → 登录 23 → 改回 24）；退出后用原邮箱重登成功。
- ✅ **A6 安装器令牌**：
  - 无令牌只读核对：`/install/index.php` -> 404（Nginx 默认 404 页，正文无 INSTALL/PHP 版本/可写状态）、`/install/` -> 403、`/api/config.php` -> 403。
  - 临时令牌门禁：`install/` 目录**已为空**（`install/index.php` 已按部署规范删除），`install.lock`（39 B，www:www）保留；`touch install.token` 后访问仍 404（Nginx 默认页，无安装入口文件，安全性不受影响），随即 `rm -f install.token`，删后 404；`ls -l install.lock install.token` 确认 `install.token` 不存在、`install.lock` 仍在。
  - ✅ **A6c 全新安装（临时站点 `2todo.csl88.top` + 空库 `todo_install_test`）**：线上 `install/` 为空（入口已删），从 GitHub raw 补传 `install/index.php`（25,025 B）→ 放 `install.token` → 第 1 步 8 项环境检查全绿 → 第 2 步故意错库密码只显示固定中文「数据库连接或建表失败，请检查地址、库名与账号是否正确。」（无 SQLSTATE/Access denied）→ 正确密码建 13 张表 → 第 3 步建管理员（生成 `api/config.php` 471 B 640 + `install.lock` 39 B + 邀请码）→ 第 4 步完成；`api.php?action=status` = `{"ok":true,"installed":true}`；安装器复查 403「已经安装过了」；删 `install/` 与 `install.token` 后入口 404、首页 200；临时站管理员登录/保存正常。临时站点与临时库已删。
- ⚠️ **验收中另发现两条待办（未改产品代码）**：
  1. **线上 `https://todo.csl88.top/Todo-update.zip` 返回 200**（3.35 MB 源码包可被公开下载；内含 docs/e2e 等，不含 `api/config.php`）。`/README.md`、`/e2e/`、`/tools/migrate_lib.php`、`/db/schema.sql` 均已 404/403。建议删/移该 zip 或 Nginx 拦截压缩包后缀（待陛下定）。
  2. **发布打包缺安装器**：`tools/make_release.py` 的 `FIXED`/`AUTO` 未含 `install/index.php`，现有 `Todo-update.zip`（66 文件）无 `install/` → 新用户下载后装不了（GitHub 发版前须补，且排除 `install.token`/`install.lock`/`api/config.php`）。

## 遗留（跨批备忘）

- **H1 未跑 `--full`**：H1 动了 `app.css` 并新增 `task.css`，但交付 3 只贴了 `--quick` 15 绿，全量未复跑。**H2 交付 3 一并补**，与 125 绿基线对比。

- **E3 跳过项（陛下 2026-12-15/16 定「先不做这三个」，待点名）**：①**时钟卡**未做（`TODAY_CARDS` 仍 8 条、无 clock）；②**天气卡视觉细化 + E2 TTL 缺口未修**（同会话超 30min 后 `weatherAutoTried` 已真不重发，卡面「加载中…」带旧值；天气卡保持 E2 原版 12px/白底/96px）；③**编辑态视觉细化**未做（`.tl-panel`/工具条/天气设置保持 E2 原样；暗色 `.tl-seg-btn.is-on` 对比 1.97:1 为 E2 既有，待修）。
- **`verify-task-drawer` 时段性假红窗**：每日 **23:45–次日 00:29**（23:45–23:59 `时间自动填下一个半小时整点` :152 + 00:00–00:29 `没动过通知时间时自动跟随开始时间` :229；根因 `assets/ui/task.js:1362` `dtpNextHalf` 的夹值与 00:30 列表槽重合）。验收避开；窗外独立复跑 59/0。未改测试/产品。
- **`verify-notify-center.py` 偶发几何假红**（2026-12-17 G1b 全量首轮）：52/53，断言「贴右侧边缘…」`cardRight=362 btnRight=410 gap=-48`（日志 `e2e-logs/20261217-142703/`）；单跑 53/53、次轮全量 142 全绿（`20261217-154102`）。**未登记 known-red**（保持清零口径）；再遇同类连续 2 次再评估。
- **G1 文档「发现但不改」清单**（裁定 H，G1b 交付 3 §8）：`SECURITY.md:13`、`docs/ARCHITECTURE.md:30/:124/:237`、`docs/SMTP.md:64/:96–97`、`docs/HANDOFF*.md`、`docs/PLAN-*.md`、`docs/LANDING-BRIEF.md:158`、`docs/倒数日独立页执行方案.md:174`、`docs/通知*`、`docs/reports/*`、历史批 PROMPT。
- **G1 真实 MySQL 端到端未验**：6 条待验命令见 G1b 交付 3 §6（统筹已收；G2 提示词将写入）；交 G2/现场。

- **D-c**（已登记，待排）：B4-2 ID 清洗 + 52 行引用修正。
- **money 六子集仍云端为主**：debts 等删除同样会复活（R8），不在 9 类内，留后续批。
- **墓碑 30 天清理未实现**：只落了字段与口径注释。
- **债务级开关在 ICS 两处不读**（D-b 发现）：前端 `buildICS` 与 `api/ics.php:776` 只看 money 级 `notify.on`，只有 `api/schedule.php:1150` 读债务级 → 关掉某笔债后企微/邮件不发，但导出与订阅日历仍有条目。修需动 `api/ics.php`。
- **`clearedAt` 死字段**：`money.js:1260` 写入、白名单无它、全仓无读取。
- **H1 阻塞 28 条 `:focus-visible` 冲突 → 永久阻塞**：根因是 `app.css:2702` 的全局 `:focus-visible{border-radius:8px}`，改它影响全站；token 化只动色值、不减小属性交集，重跑仍阻塞。**除非将来统一调整焦点环策略，否则不搬**。
- **H1 阻塞 4 条**（`.due-row .chip` ×2 / `#task-form .quick-due .chip` / `.task-sheet .tk-p:focus-within`）：非独占类是**无引用类** `.chip`（只在 `app.css` 出现，`index.html` 与 `assets/ui/*.js` 都搜不到）。无引用 ≠ 无使用（可能由 JS 动态拼类名），本批不动；`chip` 能否搬取决于"无引用类"的口径，需单独核。
- **新建债务默认渠道未勾**（D-b 附带发现）：`money.js:1196` 的"默认勾 wecom+browser"未生效，实测三项皆 false；既有 bug，未动。
- **`test-email-code.php` 在 `--full` 下会假红**：当天配额被前一次全量跑掉后，配额断言取到 null（单独复跑 34/34）。需把配额测试与真实当日配额隔离，否则闸门长期带噪。

- ~~`verify-ics-subscribe.py` 缺 `icalendar` 包~~ → **撤销**。这是**假红**：本机有两套 Python，PATH 上是 `versions/3.13.12`（无 playwright / icalendar），项目约定的 `envs/default` 两样都有。用正确解释器实测 **14 绿 / 0 黄 / 0 红**。pip 安装提议作废，规则写进 `MEMORY.md` 环境节与批 S 提示词。
- A1/A5 的**安装层**只做了函数层验证（本机无 MySQL）；已定**并入 S 批**：S 本身要搭 MySQL 才能验 A2/A3/A4/A6，同一次环境连带验 `site_url`（Host 投毒）与 `mail_secret`（密钥同库），不单独立批。
- `e2e/test-mailer.php` 的 `[9]` 用 `exec()` 起子进程（`lb_secret_key()` 函数静态缓存）；CI 若跑该文件需放行 `exec`。
- `tools/gen_php_index.py` docstring 写 call_sites 709，实测 703（既有注释漂移，未修）。

## 本文件维护规则

- 每批放行后：状态改「已放行」，填 SHA，写一句结论。
- 顺序变更**只改这里的「顺序」行 + 任务说明 §00/§10**；`§09 登记表`只记「已定/待定」，不复述序位（2026-12-13 教训：顺序写 6 处，改一处必漏五处）。
