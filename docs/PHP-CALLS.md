# PHP 后端调用索引

> 本文件由 `tools/gen_php_index.py` 生成，**请勿手改**。改动 PHP 后重跑即可。

generated_at: 2026-12-10T22:07:35+08:00
head: d5de633
reproduce: python tools/gen_php_index.py

## 口径

- 扫描范围：`api.php` + `api/*.php` 共 **10** 个文件；不扫 `e2e/test-*.php`（那是测试，不是被测代码）。
- 函数定义 **158 处 / 157 个函数名**：`api.php` 3、`api/bootstrap.php` 29、`api/mailer.php` 38、`api/push.php` 51、`api/schedule.php` 9、`api/ics.php` 17、`api/backup.php` 7、`api/secret_box.php` 4、`api/config.php` 0、`api/config.example.php` 0。
- `lb_mail_color_ok` 在 `api/push.php:854` 与 `api/mailer.php:631` 各定义一次，两处均有 `function_exists` 守卫（生效的是 push.php:854，其加载顺序先于 mailer.php），故表格 158 行含 2 行同名，函数名去重后为 157 个。
- `api/config.php` / `api/config.example.php` 含部署配置，**只统计函数数，内容不写入产物**。
- case 标签 **44** = 43 个具名 action + 1 个 `case ''`（api.php:1494，空 action 兜底）。
  **44 个标签 ≠ 同数分支体**：`save`(api.php:1200) 与 `force`(api.php:1201) 是 fallthrough，共用同一分支体（1201–1271），故 case 分支体只有 **43** 个（表中记作 `save, force`）；`default` 另计，不在 44 个 case 内。
- `?ics=<token>` 兼容分支（api.php:12）把 `action` 映射为 `ics`，归入既有 `case 'ics'`。
- 「直接调用点 703」是**出现次数**口径（不是表格行数）：`grep -hoE 'lb_[a-z_0-9]*\\(' api.php api/*.php | wc -l` 得 867，减 158 处定义得 **709（粗口径）**；本生成器先剥掉注释与字符串，得 **703**，比粗口径少 6 处，少掉的正是 `/** 见 lb_x() */` 这类提及。表格是**函数行数** 158 行，三组数字量纲各不相同，不可互推。
- 字符串回调（如 `array_map('lb_ics_fold', …)`）**不计入**该出现次数，单列在「调用检测」。「调用点（动态）」列记录 `'lb_x'` 作为回调字符串的出现位置（file:line），**不计入 703**；`function_exists(` 括号内的存在性检查一律排除，不进该列。
- 「调用点（动态）」当前仅 2 行有值（`lb_ics_fold`、`lb_public_user`），其余 156 行为 `—`。
- 三态自洽：静态 150 + 静态+动态 1 + 动态 1 + 未检出 6 = 158。
- action 归属分布：**71** 个函数直接出现在 case 块内（有 action）；**81** 个有调用但只被其它函数调用，标 `—` 并在备注写「间接（经 lb_yyy）」；**6** 个未检出。
- **「未检出」不是死代码**：只表示静态扫描没找到调用点，可能来自 include 顺序、`function_exists` 条件定义、cron/CLI 入口。禁止据此删除函数。
- 已排除的四类误算：`if (!function_exists('lb_x'))` 定义守卫（5 处：mailer.php 4 + push.php 1）、`function_exists('lb_x')` 条件调用检查（3 个字符串：mailer.php:749、push.php:1182 两处）、注释/docblock 中的函数名、非回调上下文的字符串文案。

## 函数索引

| 函数 | 定义位置 | 调用点（静态） | 调用点（动态） | 调用检测 | 所属 action | 备注 |
|---|---|---|---|---|---|---|
| `lb_ics_url` | api.php:64 | api.php:396、api.php:407 | — | 静态 | ics_status, ics_reset | — |
| `lb_prune_revisions` | api.php:76 | api.php:103、api.php:1102 | — | 静态 | history | — |
| `lb_snapshot_board` | api.php:96 | api.php:1181、api.php:1258 | — | 静态 | restore, save, force | — |
| `lb_backup_dir` | api/backup.php:23 | api/backup.php:139 | — | 静态 | — | 间接（经 lb_daily_backup） |
| `lb_backup_is_mine` | api/backup.php:29 | api/backup.php:120 | — | 静态 | — | 间接（经 lb_backup_prune） |
| `lb_backup_payload` | api/backup.php:35 | api/backup.php:156 | — | 静态 | — | 间接（经 lb_daily_backup） |
| `lb_backup_write` | api/backup.php:54 | api/backup.php:161 | — | 静态 | — | 间接（经 lb_daily_backup） |
| `lb_backup_read` | api/backup.php:82 | — | — | 未检出 | — | 仅在定义处出现 |
| `lb_backup_prune` | api/backup.php:100 | api/backup.php:162 | — | 静态 | — | 间接（经 lb_daily_backup） |
| `lb_daily_backup` | api/backup.php:136 | api.php:60 | — | 静态 | — | — |
| `lb_config` | api/bootstrap.php:13 | api.php:1217、api/bootstrap.php:42、api/bootstrap.php:65、api/bootstrap.php:112、api/secret_box.php:38 | — | 静态 | save, force | — |
| `lb_is_https` | api/bootstrap.php:22 | api.php:70、api/bootstrap.php:43 | — | 静态 | — | 间接（经 lb_ics_url、lb_session_start） |
| `lb_session_start` | api/bootstrap.php:37 | api.php:49 | — | 静态 | — | — |
| `lb_db` | api/bootstrap.php:59 | api.php:141、api.php:163、api.php:167、api.php:197、api.php:288、api.php:391、api.php:405、api.php:430、api.php:473、api.php:478、api.php:485、api.php:491、api.php:529、api.php:540、api.php:565、api.php:580、api.php:587、api.php:653、api.php:674、api.php:699、api.php:728、api.php:739、api.php:760、api.php:915、api.php:924、api.php:931、api.php:962、api.php:971、api.php:974、api.php:976、api.php:984、api.php:1010、api.php:1053、api.php:1064、api.php:1074、api.php:1101、api.php:1157、api.php:1225、api.php:1286、api.php:1291、api.php:1309、api.php:1317、api.php:1329、api.php:1358、api.php:1373、api.php:1389、api.php:1402、api.php:1407、api.php:1420、api/backup.php:151、api/bootstrap.php:157、api/bootstrap.php:255、api/bootstrap.php:275、api/bootstrap.php:292、api/bootstrap.php:334、api/bootstrap.php:346、api/bootstrap.php:349、api/bootstrap.php:355、api/bootstrap.php:362、api/bootstrap.php:370、api/bootstrap.php:373、api/mailer.php:760、api/mailer.php:830、api/mailer.php:834、api/mailer.php:844、api/mailer.php:848 | — | 静态 | login, register_code, register, ics_status, ics_reset, ics, push_status, push_save, push_test, push_off, push_preview, push_history, task_log_add, task_log_list, mail_status, mail_save, mail_test, password_forgot, password_reset, notify_prefs, notify_prefs_save, notify_templates_save, mail_off, load, history, restore, save, force, profile_save, change_password, admin_users, admin_user_update | — |
| `lb_strlen` | api/bootstrap.php:76 | api.php:281、api.php:284、api.php:959、api.php:1280、api.php:1305、api.php:1354、api.php:1383、api.php:1474、api/mailer.php:432、api/mailer.php:526 | — | 静态 | register, password_reset, profile_save, change_password, admin_user_update, admin_settings_save | — |
| `lb_json` | api/bootstrap.php:81 | api.php:118、api.php:171、api.php:244、api.php:364、api.php:379、api.php:394、api.php:407、api.php:504、api.php:533、api.php:558、api.php:567、api.php:642、api.php:651、api.php:668、api.php:684、api.php:694、api.php:715、api.php:726、api.php:752、api.php:799、api.php:806、api.php:818、api.php:825、api.php:839、api.php:850、api.php:880、api.php:899、api.php:912、api.php:919、api.php:927、api.php:946、api.php:978、api.php:987、api.php:1037、api.php:1057、api.php:1066、api.php:1079、api.php:1086、api.php:1117、api.php:1144、api.php:1186、api.php:1240、api.php:1246、api.php:1263、api.php:1294、api.php:1321、api.php:1333、api.php:1364、api.php:1377、api.php:1392、api.php:1410、api.php:1423、api.php:1435、api.php:1484、api.php:1498、api/bootstrap.php:99 | — | 静态 | me, login, register_code, register, logout, ics_status, ics_reset, push_status, push_save, push_test, push_off, push_preview, push_history, task_log_add, task_log_list, mail_status, mail_save, mail_test, site_mail_status, site_mail_save, site_mail_tpl, site_mail_tpl_save, site_mail_tpl_reset, site_mail_tpl_test, site_mail_test, password_forgot, password_reset, notify_prefs, notify_prefs_save, notify_templates_save, mail_off, load, history, restore, save, force, profile_save, change_password, admin_users, admin_user_update, admin_settings, admin_settings_save, (空) | — |
| `lb_fail` | api/bootstrap.php:97 | api.php:114、api.php:136、api.php:154、api.php:157、api.php:185、api.php:188、api.php:195、api.php:201、api.php:208、api.php:213、api.php:220、api.php:242、api.php:253、api.php:267、api.php:272、api.php:275、api.php:279、api.php:282、api.php:285、api.php:292、api.php:305、api.php:321、api.php:341、api.php:375、api.php:388、api.php:414、api.php:470、api.php:521、api.php:544、api.php:556、api.php:576、api.php:648、api.php:689、api.php:723、api.php:750、api.php:782、api.php:797、api.php:816、api.php:837、api.php:848、api.php:858、api.php:878、api.php:889、api.php:897、api.php:909、api.php:944、api.php:957、api.php:960、api.php:968、api.php:1017、api.php:1027、api.php:1055、api.php:1071、api.php:1084、api.php:1096、api.php:1111、api.php:1115、api.php:1154、api.php:1164、api.php:1169、api.php:1179、api.php:1210、api.php:1215、api.php:1218、api.php:1281、api.php:1284、api.php:1289、api.php:1306、api.php:1313、api.php:1326、api.php:1350、api.php:1355、api.php:1370、api.php:1384、api.php:1387、api.php:1400、api.php:1405、api.php:1418、api.php:1426、api.php:1431、api.php:1459、api.php:1462、api.php:1469、api.php:1472、api.php:1475、api.php:1502、api.php:1506、api/bootstrap.php:113、api/bootstrap.php:117、api/bootstrap.php:125、api/bootstrap.php:142、api/bootstrap.php:185、api/bootstrap.php:187、api/bootstrap.php:235、api/bootstrap.php:340、api/bootstrap.php:368 | — | 静态 | me, login, register_code, register, logout, ics_status, ics, push_status, push_save, push_test, push_preview, push_history, task_log_list, mail_status, mail_save, mail_test, site_mail_save, site_mail_tpl_save, site_mail_tpl_reset, site_mail_tpl_test, site_mail_test, password_forgot, password_reset, notify_prefs_save, notify_templates_save, load, history, restore, save, force, profile_save, change_password, admin_users, admin_user_update, admin_settings, admin_settings_save, default | — |
| `lb_body` | api/bootstrap.php:106 | api.php:130、api.php:192、api.php:257、api.php:518、api.php:664、api.php:738、api.php:759、api.php:814、api.php:835、api.php:862、api.php:906、api.php:953、api.php:1008、api.php:1052、api.php:1151、api.php:1206、api.php:1277、api.php:1302、api.php:1344、api.php:1452 | — | 静态 | login, register_code, register, push_save, task_log_add, mail_save, mail_test, site_mail_save, site_mail_tpl_save, site_mail_tpl_test, password_forgot, password_reset, notify_prefs_save, notify_templates_save, restore, save, force, profile_save, change_password, admin_user_update, admin_settings_save | — |
| `lb_require_post` | api/bootstrap.php:122 | api.php:127、api.php:182、api.php:248、api.php:373、api.php:401、api.php:515、api.php:537、api.php:562、api.php:661、api.php:735、api.php:756、api.php:811、api.php:832、api.php:843、api.php:854、api.php:885、api.php:904、api.php:951、api.php:1005、api.php:1049、api.php:1061、api.php:1148、api.php:1202、api.php:1273、api.php:1298、api.php:1340、api.php:1448 | — | 静态 | login, register_code, register, logout, ics_reset, push_save, push_test, push_off, task_log_add, mail_save, mail_test, site_mail_save, site_mail_tpl_save, site_mail_tpl_reset, site_mail_tpl_test, site_mail_test, password_forgot, password_reset, notify_prefs_save, notify_templates_save, mail_off, restore, save, force, profile_save, change_password, admin_user_update, admin_settings_save | — |
| `lb_csrf` | api/bootstrap.php:129 | api.php:121 | — | 静态 | me | — |
| `lb_require_csrf` | api/bootstrap.php:137 | api.php:128、api.php:183、api.php:249、api.php:377、api.php:403、api.php:517、api.php:539、api.php:564、api.php:663、api.php:737、api.php:758、api.php:813、api.php:834、api.php:845、api.php:856、api.php:887、api.php:905、api.php:952、api.php:1007、api.php:1051、api.php:1063、api.php:1150、api.php:1204、api.php:1275、api.php:1300、api.php:1342、api.php:1450 | — | 静态 | login, register_code, register, logout, ics_reset, push_save, push_test, push_off, task_log_add, mail_save, mail_test, site_mail_save, site_mail_tpl_save, site_mail_tpl_reset, site_mail_tpl_test, site_mail_test, password_forgot, password_reset, notify_prefs_save, notify_templates_save, mail_off, restore, save, force, profile_save, change_password, admin_user_update, admin_settings_save | — |
| `lb_uid` | api/bootstrap.php:146 | api/bootstrap.php:153 | — | 静态 | — | 间接（经 lb_user） |
| `lb_user` | api/bootstrap.php:151 | api.php:116、api.php:374、api/bootstrap.php:181 | — | 静态 | me, logout | — |
| `lb_auth` | api/bootstrap.php:179 | api.php:390、api.php:402、api.php:472、api.php:516、api.php:538、api.php:563、api.php:578、api.php:650、api.php:662、api.php:691、api.php:725、api.php:736、api.php:757、api.php:982、api.php:1006、api.php:1050、api.php:1062、api.php:1073、api.php:1098、api.php:1149、api.php:1203、api.php:1274、api.php:1299、api/bootstrap.php:233 | — | 静态 | ics_status, ics_reset, push_status, push_save, push_test, push_off, push_preview, push_history, task_log_add, task_log_list, mail_status, mail_save, mail_test, notify_prefs, notify_prefs_save, notify_templates_save, mail_off, load, history, restore, save, force, profile_save, change_password | — |
| `lb_reg_mode` | api/bootstrap.php:200 | api.php:184、api.php:251、api.php:1439、api/bootstrap.php:221 | — | 静态 | register_code, register, admin_settings | — |
| `lb_reg_public` | api/bootstrap.php:219 | api.php:123、api.php:369 | — | 静态 | me, register | — |
| `lb_admin` | api/bootstrap.php:231 | api.php:804、api.php:807、api.php:812、api.php:824、api.php:833、api.php:844、api.php:855、api.php:886、api.php:1328、api.php:1341、api.php:1433、api.php:1449 | — | 静态 | site_mail_status, site_mail_save, site_mail_tpl, site_mail_tpl_save, site_mail_tpl_reset, site_mail_tpl_test, site_mail_test, admin_users, admin_user_update, admin_settings, admin_settings_save | — |
| `lb_public_user` | api/bootstrap.php:240 | api.php:120、api.php:173、api.php:366、api.php:1294、api.php:1364、api.php:1377、api.php:1392、api.php:1410、api.php:1423 | api.php:1335 | 静态+动态 | me, login, register, profile_save, admin_user_update | 动态：字符串回调 |
| `lb_user_by_id` | api/bootstrap.php:253 | api.php:338、api.php:1293、api.php:1348 | — | 静态 | register, profile_save, admin_user_update | — |
| `lb_settings` | api/bootstrap.php:264 | api.php:117、api.php:1434、api/bootstrap.php:286、api/bootstrap.php:298 | — | 静态 | me, admin_settings | — |
| `lb_setting` | api/bootstrap.php:284 | api.php:175、api.php:176、api.php:236、api.php:265、api.php:368、api.php:871、api.php:938、api/bootstrap.php:204、api/bootstrap.php:212、api/mailer.php:642、api/mailer.php:927、api/mailer.php:933、api/mailer.php:934、api/mailer.php:935、api/mailer.php:936、api/mailer.php:937、api/mailer.php:938、api/mailer.php:1040、api/secret_box.php:58 | — | 静态 | login, register_code, register, site_mail_tpl_test, password_forgot | — |
| `lb_save_settings` | api/bootstrap.php:290 | api.php:1478、api/mailer.php:1012、api/secret_box.php:65 | — | 静态 | admin_settings_save | — |
| `lb_session_login` | api/bootstrap.php:301 | api.php:166、api.php:343 | — | 静态 | login, register | — |
| `lb_session_logout` | api/bootstrap.php:309 | api.php:378 | — | 静态 | logout | — |
| `lb_client_ip` | api/bootstrap.php:326 | api/bootstrap.php:338、api/bootstrap.php:347、api/bootstrap.php:356、api/bootstrap.php:361 | — | 静态 | — | 间接（经 lb_throttle_check、lb_throttle_add、lb_throttle_clear） |
| `lb_throttle_check` | api/bootstrap.php:332 | api.php:139 | — | 静态 | login | — |
| `lb_throttle_add` | api/bootstrap.php:344 | api.php:152 | — | 静态 | login | — |
| `lb_throttle_clear` | api/bootstrap.php:353 | api.php:160 | — | 静态 | login | — |
| `lb_register_limit` | api/bootstrap.php:359 | api.php:190、api.php:255 | — | 静态 | register_code, register | — |
| `lb_ics_tz` | api/ics.php:25 | api.php:483、api.php:546、api.php:583、api.php:784、api/ics.php:168、api/ics.php:169、api/ics.php:315 | — | 静态 | push_status, push_test, push_preview, mail_test | — |
| `lb_ics_escape` | api/ics.php:34 | api/ics.php:124、api/ics.php:125、api/ics.php:134、api/ics.php:296、api/ics.php:328 | — | 静态 | — | 间接（经 lb_ics_event、lb_ics_emit_empty、lb_ics_build） |
| `lb_ics_cut` | api/ics.php:44 | api/ics.php:85、api/ics.php:93 | — | 静态 | — | 间接（经 lb_ics_fold） |
| `lb_ics_fold` | api/ics.php:79 | — | api/ics.php:137、api/ics.php:155、api/ics.php:302、api/ics.php:333 | 动态 | — | 动态：字符串回调 |
| `lb_ics_local` | api/ics.php:104 | api/ics.php:122、api/ics.php:123 | — | 静态 | — | 间接（经 lb_ics_event） |
| `lb_ics_utc` | api/ics.php:110 | api/ics.php:121、api/ics.php:400 | — | 静态 | — | 间接（经 lb_ics_event、lb_ics_build） |
| `lb_ics_event` | api/ics.php:115 | api/ics.php:403、api/ics.php:467、api/ics.php:525、api/ics.php:589、api/ics.php:628、api/ics.php:675、api/ics.php:721、api/ics.php:755、api/ics.php:815、api/ics.php:849 | — | 静态 | — | 间接（经 lb_ics_build） |
| `lb_ics_vtimezone` | api/ics.php:140 | api/ics.php:334 | — | 静态 | — | 间接（经 lb_ics_build） |
| `lb_ics_is_date` | api/ics.php:158 | api/ics.php:182、api/ics.php:206、api/ics.php:206、api/ics.php:369、api/ics.php:371、api/ics.php:425、api/ics.php:839、api/schedule.php:29、api/schedule.php:70、api/schedule.php:76、api/schedule.php:151、api/schedule.php:178、api/schedule.php:945、api/schedule.php:1015、api/schedule.php:1034、api/schedule.php:1115 | — | 静态 | — | 间接（经 lb_cd_target、lb_cd_nth、lb_ics_build） |
| `lb_ics_day` | api/ics.php:166 | api/ics.php:317、api/ics.php:389、api/ics.php:396、api/ics.php:429、api/ics.php:848 | — | 静态 | — | 间接（经 lb_ics_build） |
| `lb_cd_target` | api/ics.php:179 | api/ics.php:844、api/schedule.php:1048 | — | 静态 | — | 间接（经 lb_ics_build、lb_schedule_countdowns） |
| `lb_cd_nth` | api/ics.php:200 | api/schedule.php:1049 | — | 静态 | — | 间接（经 lb_schedule_countdowns） |
| `lb_ics_clock` | api/ics.php:212 | api/ics.php:388、api/ics.php:439、api/ics.php:774、api/ics.php:842 | — | 静态 | — | 间接（经 lb_ics_build） |
| `lb_water_slots` | api/ics.php:230 | api/ics.php:622、api/schedule.php:507 | — | 静态 | — | 间接（经 lb_ics_build、lb_schedule_day） |
| `lb_breathe_default_times` | api/ics.php:268 | api/ics.php:697、api/schedule.php:652 | — | 静态 | — | 间接（经 lb_ics_build、lb_schedule_day） |
| `lb_ics_emit_empty` | api/ics.php:289 | api.php:428、api.php:437 | — | 静态 | ics | — |
| `lb_ics_build` | api/ics.php:313 | api.php:446 | — | 静态 | ics | — |
| `lb_mail_host_ok` | api/mailer.php:37 | api/mailer.php:219、api/mailer.php:272、api/mailer.php:412、api/mailer.php:511、api/mailer.php:977 | — | 静态 | — | 间接（经 lb_mail_smtp_send、lb_mail_send、lb_mail_cfg_save） |
| `lb_mail_port_ok` | api/mailer.php:60 | api/mailer.php:219、api/mailer.php:416、api/mailer.php:514 | — | 静态 | — | 间接（经 lb_mail_smtp_send、lb_mail_send、lb_mail_cfg_save） |
| `lb_mail_secure_ok` | api/mailer.php:65 | api/mailer.php:219、api/mailer.php:420、api/mailer.php:517 | — | 静态 | — | 间接（经 lb_mail_smtp_send、lb_mail_send、lb_mail_cfg_save） |
| `lb_mail_from_ok` | api/mailer.php:71 | api/mailer.php:223、api/mailer.php:428、api/mailer.php:523 | — | 静态 | — | 间接（经 lb_mail_smtp_send、lb_mail_send、lb_mail_cfg_save） |
| `lb_mail_explain` | api/mailer.php:84 | api/mailer.php:278、api/mailer.php:320、api/mailer.php:327、api/mailer.php:333、api/mailer.php:340、api/mailer.php:346、api/mailer.php:352、api/mailer.php:394 | — | 静态 | — | 间接（经 lb_mail_smtp_send） |
| `lb_mail_header_text` | api/mailer.php:137 | api/mailer.php:359、api/mailer.php:361 | — | 静态 | — | 间接（经 lb_mail_smtp_send） |
| `lb_mail_body_b64` | api/mailer.php:147 | api/mailer.php:375、api/mailer.php:379、api/mailer.php:384 | — | 静态 | — | 间接（经 lb_mail_smtp_send） |
| `lb_mail_cmd` | api/mailer.php:157 | api/mailer.php:264、api/mailer.php:275、api/mailer.php:291、api/mailer.php:302、api/mailer.php:314、api/mailer.php:324、api/mailer.php:330、api/mailer.php:337、api/mailer.php:343、api/mailer.php:349、api/mailer.php:391 | — | 静态 | — | 间接（经 lb_mail_smtp_send） |
| `lb_mail_clip` | api/mailer.php:187 | api/mailer.php:569 | — | 静态 | — | 间接（经 lb_mail_cfg_mark） |
| `lb_mail_smtp_send` | api/mailer.php:208 | api/mailer.php:436 | — | 静态 | — | 间接（经 lb_mail_send） |
| `lb_mail_send` | api/mailer.php:401 | api.php:786、api/mailer.php:602、api/mailer.php:1032 | — | 静态 | mail_test | — |
| `lb_mail_cfg_load` | api/mailer.php:445 | api.php:728、api.php:762、api/mailer.php:501、api/mailer.php:557、api/mailer.php:584 | — | 静态 | mail_status, mail_test | — |
| `lb_mail_cfg_public` | api/mailer.php:479 | api.php:728、api.php:752 | — | 静态 | mail_status, mail_save | — |
| `lb_mail_cfg_save` | api/mailer.php:499 | api.php:739 | — | 静态 | mail_save | — |
| `lb_mail_cfg_mark` | api/mailer.php:563 | api.php:795 | — | 静态 | mail_test | — |
| `lb_mail_send_to_user` | api/mailer.php:581 | api/push.php:1192 | — | 静态 | — | 间接（经 lb_mail_channel_sender） |
| `lb_mail_recipient` | api/mailer.php:606 | api/mailer.php:598 | — | 静态 | — | 间接（经 lb_mail_send_to_user） |
| `lb_mail_color` | api/mailer.php:620 | api/mailer.php:671 | — | 静态 | — | 定义位于 function_exists 守卫块；间接（经 lb_notify_mail_card） |
| `lb_mail_color_ok` | api/mailer.php:631 | api/mailer.php:785、api/mailer.php:821、api/push.php:910、api/push.php:938 | — | 静态 | — | 定义位于 function_exists 守卫块；间接（经 lb_site_mail_tpl_load、lb_site_mail_tpl_save、lb_notify_tpl_load） |
| `lb_mail_site_name` | api/mailer.php:640 | api/mailer.php:662 | — | 静态 | — | 定义位于 function_exists 守卫块；间接（经 lb_mail_logo_img） |
| `lb_mail_logo_img` | api/mailer.php:648 | api/mailer.php:682 | — | 静态 | — | 定义位于 function_exists 守卫块；间接（经 lb_notify_mail_card） |
| `lb_notify_mail_card` | api/mailer.php:668 | api/mailer.php:903、api/push.php:1185 | — | 静态 | — | 间接（经 lb_site_mail_tpl_render、lb_mail_channel_sender） |
| `lb_site_mail_tpl_scenes` | api/mailer.php:709 | api.php:826、api.php:864、api/mailer.php:803 | — | 静态 | site_mail_tpl, site_mail_tpl_test | — |
| `lb_site_mail_tpl_vars` | api/mailer.php:715 | api.php:827 | — | 静态 | site_mail_tpl | — |
| `lb_site_mail_tpl_required` | api/mailer.php:721 | api.php:828、api/mailer.php:802 | — | 静态 | site_mail_tpl | — |
| `lb_site_mail_tpl_defaults` | api/mailer.php:726 | api/mailer.php:757、api/mailer.php:852、api/mailer.php:890 | — | 静态 | — | 间接（经 lb_site_mail_tpl_load、lb_site_mail_tpl_reset、lb_site_mail_tpl_render） |
| `lb_site_mail_clip` | api/mailer.php:747 | api/mailer.php:780、api/mailer.php:789、api/mailer.php:816、api/mailer.php:825 | — | 静态 | — | 间接（经 lb_site_mail_tpl_load、lb_site_mail_tpl_save） |
| `lb_site_mail_tpl_load` | api/mailer.php:755 | api.php:825、api/mailer.php:800、api/mailer.php:889 | — | 静态 | site_mail_tpl | — |
| `lb_site_mail_tpl_save` | api/mailer.php:798 | api.php:835 | — | 静态 | site_mail_tpl_save | — |
| `lb_site_mail_tpl_reset` | api/mailer.php:842 | api.php:846 | — | 静态 | site_mail_tpl_reset | — |
| `lb_site_mail_tpl_html_body` | api/mailer.php:856 | api/mailer.php:905 | — | 静态 | — | 间接（经 lb_site_mail_tpl_render） |
| `lb_site_mail_tpl_render` | api/mailer.php:887 | api.php:233、api.php:874、api.php:935 | — | 静态 | register_code, site_mail_tpl_test, password_forgot | — |
| `lb_site_mail_cfg_load` | api/mailer.php:923 | api.php:805、api/mailer.php:960、api/mailer.php:1016、api/mailer.php:1022 | — | 静态 | site_mail_status | — |
| `lb_site_mail_cfg_public` | api/mailer.php:945 | api.php:806、api/mailer.php:1016 | — | 静态 | site_mail_status | — |
| `lb_site_mail_ready` | api/mailer.php:958 | api.php:187、api.php:271、api.php:351、api.php:807、api.php:818、api.php:857、api.php:888、api.php:908、api.php:1440、api.php:1461、api/bootstrap.php:227 | — | 静态 | register_code, register, site_mail_status, site_mail_save, site_mail_tpl_test, site_mail_test, password_forgot, admin_settings, admin_settings_save | — |
| `lb_site_mail_cfg_save` | api/mailer.php:967 | api.php:814 | — | 静态 | site_mail_save | — |
| `lb_site_mail_send` | api/mailer.php:1020 | api.php:240、api.php:353、api.php:876、api.php:892、api.php:942 | — | 静态 | register_code, register, site_mail_tpl_test, site_mail_test, password_forgot | — |
| `lb_site_url` | api/mailer.php:1036 | api.php:356、api.php:869、api.php:933 | — | 静态 | register, site_mail_tpl_test, password_forgot | — |
| `lb_push_url_ok` | api/push.php:33 | api.php:520、api/push.php:183 | — | 静态 | push_save | — |
| `lb_push_clip` | api/push.php:52 | api/push.php:192、api/push.php:849 | — | 静态 | — | 间接（经 lb_push_send、lb_notify_clip） |
| `lb_push_interpret` | api/push.php:91 | api/push.php:214 | — | 静态 | — | 间接（经 lb_push_send） |
| `lb_push_http` | api/push.php:124 | api/push.php:203 | — | 静态 | — | 间接（经 lb_push_send） |
| `lb_push_send` | api/push.php:180 | api.php:554 | — | 静态 | push_test | — |
| `lb_push_sent_has_content` | api/push.php:230 | api/push.php:1333 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_table_exists` | api/push.php:258 | api/push.php:1303 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_push_log_ready` | api/push.php:281 | api/push.php:318、api/push.php:352、api/push.php:1485 | — | 静态 | — | 间接（经 lb_push_log_add、lb_push_log_list、lb_push_tick_run） |
| `lb_push_log_has_board` | api/push.php:297 | api/push.php:332、api/push.php:356 | — | 静态 | — | 间接（经 lb_push_log_add、lb_push_log_list） |
| `lb_push_log_add` | api/push.php:314 | api/push.php:1400、api/push.php:1403、api/push.php:1420、api/push.php:1425、api/push.php:1467、api/push.php:1471 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_push_log_list` | api/push.php:350 | api.php:653 | — | 静态 | push_history | — |
| `lb_column_exists` | api/push.php:424 | api/push.php:1334 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_notify_kinds` | api/push.php:451 | api.php:989、api/push.php:473、api/push.php:1108、api/push.php:1113 | — | 静态 | notify_prefs | — |
| `lb_notify_channels` | api/push.php:464 | api.php:990 | — | 静态 | notify_prefs | — |
| `lb_notify_defaults` | api/push.php:470 | — | — | 未检出 | — | 仅在定义处出现 |
| `lb_notify_boards` | api/push.php:488 | api/push.php:518 | — | 静态 | — | 间接（经 lb_notify_boards_load） |
| `lb_notify_board_is_module` | api/push.php:510 | api/push.php:547、api/push.php:609 | — | 静态 | — | 间接（经 lb_notify_boards_load、lb_notify_boards_save） |
| `lb_notify_boards_load` | api/push.php:516 | api.php:985、api/push.php:594、api/push.php:655、api/push.php:1369 | — | 静态 | notify_prefs | — |
| `lb_notify_prefs_flat` | api/push.php:577 | api.php:992、api/push.php:655、api/push.php:667 | — | 静态 | notify_prefs | — |
| `lb_notify_boards_save` | api/push.php:590 | api/push.php:662 | — | 静态 | — | 间接（经 lb_notify_prefs_save） |
| `lb_notify_prefs_load` | api/push.php:651 | — | — | 未检出 | — | 仅在定义处出现 |
| `lb_notify_prefs_save` | api/push.php:658 | api.php:1015 | — | 静态 | notify_prefs_save | — |
| `lb_notify_quiet_defaults` | api/push.php:675 | api/push.php:683、api/push.php:737 | — | 静态 | — | 间接（经 lb_notify_quiet_cfg、lb_notify_quiet_save） |
| `lb_notify_quiet_cfg` | api/push.php:681 | api.php:986、api.php:1036、api/push.php:719、api/push.php:1364 | — | 静态 | notify_prefs, notify_prefs_save | — |
| `lb_notify_quiet_load` | api/push.php:717 | — | — | 未检出 | — | 仅在定义处出现 |
| `lb_notify_in_quiet` | api/push.php:723 | api/push.php:1365 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_notify_quiet_save` | api/push.php:735 | api.php:1021 | — | 静态 | notify_prefs_save | — |
| `lb_notify_global_load` | api/push.php:758 | api.php:1000、api.php:1044、api/push.php:1359 | — | 静态 | notify_prefs, notify_prefs_save | — |
| `lb_notify_global_save` | api/push.php:770 | api.php:1034 | — | 静态 | notify_prefs_save | — |
| `lb_notify_report_load` | api/push.php:779 | api.php:587、api.php:994、api.php:1030、api/push.php:811、api/push.php:1371 | — | 静态 | push_preview, notify_prefs, notify_prefs_save | — |
| `lb_notify_report_save` | api/push.php:809 | api.php:1025 | — | 静态 | notify_prefs_save | — |
| `lb_notify_tpl_scenes` | api/push.php:838 | api/push.php:864 | — | 静态 | — | 间接（经 lb_notify_tpl_defaults） |
| `lb_notify_clip` | api/push.php:844 | api/mailer.php:750、api/push.php:336、api/push.php:342、api/push.php:905、api/push.php:914、api/push.php:933、api/push.php:942 | — | 静态 | — | 间接（经 lb_site_mail_clip、lb_push_log_add、lb_notify_tpl_load） |
| `lb_mail_color_ok` | api/push.php:854 | api/mailer.php:785、api/mailer.php:821、api/push.php:910、api/push.php:938 | — | 静态 | — | 定义位于 function_exists 守卫块；间接（经 lb_site_mail_tpl_load、lb_site_mail_tpl_save、lb_notify_tpl_load） |
| `lb_notify_tpl_defaults` | api/push.php:861 | api/push.php:882 | — | 静态 | — | 间接（经 lb_notify_tpl_load） |
| `lb_notify_tpl_load` | api/push.php:880 | api.php:998、api/push.php:925、api/push.php:1183、api/push.php:1370 | — | 静态 | notify_prefs | — |
| `lb_notify_tpl_save` | api/push.php:922 | api.php:1053 | — | 静态 | notify_templates_save | — |
| `lb_notify_source_cn` | api/push.php:962 | api/push.php:1107 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_notify_board_of` | api/push.php:973 | api/push.php:1011 | — | 静态 | — | 间接（经 lb_notify_effective_row） |
| `lb_notify_instances_norm` | api/push.php:988 | api/push.php:551、api/push.php:613 | — | 静态 | — | 间接（经 lb_notify_boards_load、lb_notify_boards_save） |
| `lb_notify_effective_row` | api/push.php:1009 | api/push.php:1395 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_notify_weekday_cn` | api/push.php:1046 | api/push.php:1136 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_notify_task_due_label` | api/push.php:1057 | api/push.php:1124 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_notify_habit_progress` | api/push.php:1064 | api/push.php:1132 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_notify_habit_left` | api/push.php:1076 | api/push.php:1133 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_cd_cat_cn` | api/push.php:1088 | api/push.php:1151 | — | 静态 | — | 间接（经 lb_notify_text_render） |
| `lb_notify_text_render` | api/push.php:1095 | api/push.php:1393 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_push_wecom_adapter` | api/push.php:1162 | api/push.php:1295 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_mail_channel_sender` | api/push.php:1172 | — | — | 未检出 | — | 仅在定义处出现 |
| `lb_notify_merge_med` | api/push.php:1203 | api/push.php:1388 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_push_tick_run` | api/push.php:1284 | — | — | 未检出 | — | 仅在定义处出现，另有 3 处注释/文案提及（非调用） |
| `lb_schedule_day` | api/schedule.php:27 | api.php:589、api/push.php:1377 | — | 静态 | push_preview | — |
| `lb_schedule_due` | api/schedule.php:752 | api/push.php:1384 | — | 静态 | — | 间接（经 lb_push_tick_run） |
| `lb_schedule_reports` | api/schedule.php:792 | api.php:590、api/push.php:1377 | — | 静态 | push_preview | — |
| `lb_move_meta` | api/schedule.php:887 | api/schedule.php:563 | — | 静态 | — | 间接（经 lb_schedule_day） |
| `lb_move_num` | api/schedule.php:903 | api/schedule.php:608 | — | 静态 | — | 间接（经 lb_schedule_day） |
| `lb_move_last_value` | api/schedule.php:913 | api/schedule.php:566 | — | 静态 | — | 间接（经 lb_schedule_day） |
| `lb_schedule_notices` | api/schedule.php:943 | api.php:591、api/push.php:1377 | — | 静态 | push_preview | — |
| `lb_schedule_countdowns` | api/schedule.php:1013 | api.php:592、api/push.php:1377 | — | 静态 | push_preview | — |
| `lb_schedule_debts` | api/schedule.php:1109 | api.php:593、api/push.php:1377 | — | 静态 | push_preview | — |
| `lb_secret_key` | api/secret_box.php:28 | api/secret_box.php:78、api/secret_box.php:97、api/secret_box.php:124 | — | 静态 | — | 间接（经 lb_secret_ready、lb_secret_encrypt、lb_secret_decrypt） |
| `lb_secret_ready` | api/secret_box.php:76 | api.php:729、api/mailer.php:529、api/secret_box.php:89、api/secret_box.php:111 | — | 静态 | mail_status | — |
| `lb_secret_encrypt` | api/secret_box.php:87 | api/mailer.php:536、api/mailer.php:1005 | — | 静态 | — | 间接（经 lb_mail_cfg_save、lb_site_mail_cfg_save） |
| `lb_secret_decrypt` | api/secret_box.php:109 | api/mailer.php:470、api/mailer.php:931 | — | 静态 | — | 间接（经 lb_mail_cfg_load、lb_site_mail_cfg_load） |

## 遗留问题

1. `status` action 是 `switch ($action)` 之前的前置分支（api.php:17），
   **不在 44 个 case 内**，无法按 case 块归属；本表不含它的 action 映射。
2. 变量函数 `$fn(...)`（api/push.php:1166，`lb_push_wecom_adapter` 的 callable 形参）
   无法静态指向具名函数，因此不产生函数级归属。
3. 未检出 6 个：`lb_backup_read`、`lb_notify_defaults`、`lb_notify_prefs_load`、`lb_notify_quiet_load`、`lb_mail_channel_sender`、`lb_push_tick_run`。产品代码内确实没有静态/动态调用点（已用 `grep -hoE 'lb_[a-z_0-9]+\\(' … | sort | uniq -c` 独立交叉验证，「只出现 1 次」的函数名与之吻合），属正常缺口，不是缺陷信号；其中 `lb_backup_read` 仅被 `e2e/test-backup.php` 调用，其余疑似保留接口或 cron/CLI 入口。文档原参考值「约 65」**不可复现**：掩码扫描与 `grep|sort|uniq -c` 两种独立方法均得 6，以本产物为准。
