# 阶段 4 批 F1 · 通知 · 第 1 段：三渠道后端 + 路由数据层

> 2026-12-16 13:30 · 统筹出稿。**E3 已放行结项（12-16，10 / 13）**：裁定见 `docs/PROMPT-阶段4-批E3.md` §8。本批是阶段 4 第 11 段；F2 等 E3 已满足。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → E1 → E2 → E3 → **F1** → F2 → G`。
> **本文件行号与数字是统筹 2026-12-16 13:30 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。

---

## 0. 你是谁 / 本批只做三件

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）。

### 0.1 本批只做三件

1. **三渠道发送器**：**钉钉 / 飞书 / SCMax（Server酱³）** 接入 `$senders`（统一签名 `($row, $text, &$why)`；在 `tools/push_tick.php:55` 的装配表里追加）。
   - 凭证从 `app_settings` 三键经 `lb_secret_decrypt()` 读取：`notify_secret_dingtalk` / `notify_secret_feishu` / `notify_secret_scmax`（与邮箱授权码同一套 AES-256-GCM；`api/secret_box.php` `lb_secret_ready/encrypt/decrypt`）。
   - **不读环境变量、不读 `config.php`**；任何输出/日志/错误文案**不回显明文**（含 webhook URL 的 token/SendKey）。
   - 三渠道走**通知路由**（矩阵/总闸/免打扰/实例/板块门禁），**禁止直发**；旧 wecom/mail 行为与签名保持兼容。
2. **路由数据层（五处同步的数据侧 + 全部漏点）**：
   - 后端 `lb_notify_channels()` 增三渠道中文名；`lb_notify_boards()` 的 11 板块 × 渠道矩阵给三渠道 **默认全 off**；`lb_notify_instances_norm()` / `lb_notify_effective_row()` 及所有渠道枚举循环纳入新渠道（缺键默认 false）。
   - 前端数据侧：`CHS`（index.html:895；同级 `CH`×3 :1044/:1074/:1113）、`HABIT_NOTIFY_CHANNELS`（:8177）、`NOTIFY_BOARD_FALLBACK`（:8785 起）与 `NOTIFY_CHAN_CN`（:8830）等**数据归一/默认兜底**列表纳入新渠道（新渠道默认 false）；旧数据缺键兼容。
   - e2e mock / 测试：凡 mock `notify_prefs` / boards / channels 或对键集合、默认值有断言的脚本同步补齐；**有意变更的旧断言更新时必须同时新增断言，不删其它原用例**。
3. **凭证与测试数据面（F2 页面 UI 的前置）**：凭证读写（加密存/解密取、`lb_secret_ready()` 守卫、空值与清除语义）、状态查询（**不含明文**）、测试发送能力；新增后端 API action（`auth` + `CSRF`，POST 约束）供 F2 页面调用；扩展 `tools/push_test.php` 支持三渠道**命令行传参自测**（值不落库、不进日志、输出脱敏）。
   - **本批不做 F2 的页面/抽屉/入口/矩阵列 UI**（见 §0.2）；接口命名/字段形状由交付 1 提案后裁定。
   - **不新增/修改数据库表结构**（`db/schema.sql`、`db/migrations/` 零改动；落库只用 `app_settings` 的键值）。

### 0.2 本批不做（越界即打回）

- **不做 F2**：不加抽屉、不加 11 个入口、不改通知路由页/配置页/各模块弹窗的**可见 UI**（不增按钮/列/输入框/文案；不改现有 DOM/像素；**F1 改数据常量不得让页面多出新渠道列**）。若某个前端列表同时用于「渲染」和「归一化」，保留 UI 列表原样（F2 再扩），只扩归一化白名单/默认值；或在交付 1 说明怎么拆。
- **不改既有渠道行为**：`lb_push_send` / `lb_push_wecom_adapter` / `lb_mail_channel_sender` / `push_status` / `push_save` / `push_test` / `push_off` / `mail_*` 的旧调用签名、旧断言文案、旧响应字段保持（可向后兼容扩展但不破坏旧测试）；`push_sent` / `push_log` 表结构不改。
- **不绕过通知路由**：三渠道不得在任何入口直发；一切经 `$senders` + 矩阵/总闸/免打扰/实例门禁。
- **口令/凭证明文红线**：仓库任何文件（代码/测试/文档/注释/日志）不写真实凭证；测试用占位符或本地桩。
- 不动其它批次/页面/功能：E3 跳过三项（时钟卡/天气 TTL/编辑态视觉）、39 条 CSS 阻塞、`today.css`、`api.php` 里与通知无关的 action、`api/ics.php`、`api/schedule.php` 等（仅当交付 1 证明 F1 必须动且获批才动）。
- 不 bump 版本（阶段 4 全程不 bump，`?v=332`）、不出包、不推送、不部署、不装 MySQL；不动 108 个历史未跟踪项；不改 `docs/LEDGER-阶段4.md`。
- 不引入 composer/外部 SDK；HTTP 走现有 curl/stream 方案（可扩展 `lb_push_http` 或新增 helper，向后兼容）。

### 0.3 收益与风险（为什么这一批要小心）

- 收益：手机端可达（SCMax / Server酱³ 自带 App），钉钉群、飞书群同批接入；全部继承现有免打扰 / 模板 / 总闸 / 去重 / 历史 / 11 板块矩阵，**替代「自写原生安卓 APP」**。
- 风险一：**漏一处 = 「开关有、通知不到」**。渠道枚举散落在后端 push.php 多处、前端 index.html / assets/ui/*.js 多处、e2e mock 多处（交付 1 先给全量清单，不要凭印象改）。
- 风险二：**选人 SQL**：`lb_push_tick_run()` 的 `$rows` 目前只选 `push_enabled=1`（企微）或 `user_mail_config.enabled=1`（邮件）的用户（`api/push.php:1304–1315`）→ 只开了新渠道的用户根本不会被选中。必须设计并验收新选人/门禁口径（不要破坏旧行为）。
- 风险三：**门禁交集**：`lb_notify_effective_row()` 只在 5 个板块把 `['wecom','mail','browser']` 与事件 `channels` 取交集（`api/push.php:1032`），`lb_notify_instances_norm()`（:998）只清洗三渠道 → 不补新渠道就会被静默抹掉或默认变 true。
- 风险四：**限流与重试**：SCMax 双维度（24h 1000 次 + 每分钟 50 条）；钉钉 20 条/分、飞书 100 次/分 → 需要合并降噪与限额；**400/401/403 不重试**；**429 读 `Retry-After`**；超时/5xx 要有界重试策略；`lb_push_http()`（:124）现不返回响应头，需在不破坏旧签名的前提下拿到 `Retry-After`。
- 风险五：**凭证安全**：`app_settings` 中三键必须为密文；`lb_secret_ready()=false`（无 key）时必须 fail-closed 且中文报错；状态接口只给是否已配置/开关，不给明文片段；错误消息、日志、测试输出不得泄密；请求 URL 必须做 host/path/https 白名单（防 SSRF）。
- 风险六：**既有测试/契约连锁**：`e2e/test-notify-prefs.php:200` 断言 `array_keys($bd['notice']['channels']) === ['wecom','mail','browser']`（加新渠道必改 + 加新断言）；`verify-notify-route.py` 等 mock 的 boards / channels 结构、`lib` 声称的默认值；`--quick` 固定 15 脚本（若新增 PHP 单测要进 `--quick` 需改 `tools/run_e2e.py` GROUPS，否则只在 `--full` 收集）。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 交付 1 只交下面四块，然后**停下等批**：

### 1.1 范围与风险表

逐块列：文件 / 函数或常量 / 预计改动量 / 风险等级 / 回退方式。至少覆盖：`api/push.php`（发送器 / 凭证 / 默认矩阵 / effective / instances / tick / helper）、`api.php`（新 action 或扩展）、`api/secret_box.php`（是否需动：预期不动）、`tools/push_tick.php`、`tools/push_test.php`、`tools/push_diag.php`（是否需只读适配）、`index.html`（数据常量）、`assets/ui/notify.js`（数据/门禁 helper，非 UI）、其它 `assets/ui/*.js` 渠道清洗常量、e2e `test-*.php` / `verify-*.py` / mock、文档。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **现状重核**：逐条 `grep -n` 核 §4 行号；确认 `lb_push_tick_run()` 选人 SQL、`$senders` 装配、`lb_secret_*`、当前 full/quick 基线。
2. **渠道枚举全量清单**（命令 + 逐处处置）：`grep` 全仓 `wecom|mail|browser` 的数组/循环/白名单/默认值/标签，按「后端数据面 / 前端归一化数据面 / UI 呈现（**F2 留**）/ 测试 mock / 文档」分类。至少覆盖并核实：
   - 后端：`api/push.php` :464 `lb_notify_channels` · :470 `lb_notify_defaults` · :488 `lb_notify_boards` · :516 `boards_load` · :563 / :584 `prefs_flat` · :590 `boards_save` · :624 / :998 `instances_norm` · :1009 / :1032 `effective_row` · :1276–1495 `tick_run`（另 `api.php:1092` 返回 `channels`）。
   - 前端：`index.html` `MOVE_CHANS` :360 · `CHS` :895 · `CH`×3 :1044/:1074/:1113 · `HABIT_NOTIFY_CHANNELS` :8177 · `NOTIFY_BOARD_FALLBACK` :8785 · `NOTIFY_CHAN_CN` :8830 · `NOTIFY_BOARDS` :9391；`assets/ui/notify.js` `NOTIFY_CHANNELS` :207 · `notifyBoardChannels` :668 · `notifyChannelState` :693 · :953 · :1447 · :1470 · :1596；`assets/ui/{breathe,water,move,calendar,habit,health,money,task}.js` 的渠道数组/图标/名称映射（哪些属 UI 留 F2、哪些属归一化必改）。
   - 测试/文档：`e2e/test-push.php` / `test-push-tick.php` / `test-notify-channel.php` / `test-notify-prefs.php` / `test-habit-notify.php` / `test-schedule.php` / `test-ics.php` 及 12 个 mock `notify_prefs` 的 `e2e/*.py`（`regression-v3.py`、`verify-notify-route.py`、`verify-countdown-notify.py`、`verify-move-chan-v177.py`、`verify-move-freq-notify-v178.py`、`verify-breathe-page.py`、`verify-register-code.py`、`site-mail` 等）与 `shot-*.py`。
   - 给最终表：总共多少处、F1 改哪些、F2 留哪些、每处理由。
3. **凭证与加密机制现状**：`api/secret_box.php`（key 生成/持久化 `mail_secret_key`、`lb_secret_ready`、encrypt/decrypt 失败行为）；`app_settings` 写入助手（`lb_setting`/`lb_save_settings`? 核实函数名与文件）；`push_save`（api.php:616）的 auth/CSRF 模式；`tools/push_test.php` 现状（63 行，只支持企微 webhook、命令行限定、脱敏 `lb_mask`）；**本机 `.env.local` 只有 `LB_PWD`（无渠道凭证）**，实发需陛下提供或另定。
4. **tick / 选人 / 门禁链路**：`lb_push_tick_run` 的 SQL（:1304–1321）、`$senders` 循环、`push_sent` 占位/删除重试、全局总闸/免打扰/板块/实例/事件 channels 交集的判定顺序；给出新渠道如何进入现有链路的具体方案（尤其**选人 SQL 怎么加新渠道用户而不拖累旧用户**、缺凭证时是 fail 日志还是 skip、默认全 off 时是否会刷失败日志）。用 sqlite 内存单测或假 sender 验证思路。
5. **外部渠道协议核实**（给文档依据/URL/参数；不要猜）：
   - 钉钉群机器人：`https://oapi.dingtalk.com/robot/send?access_token=…`；`msgtype=text`；响应 `errcode/errmsg`（0=ok）；限流 20 条/分；是否需要加签（若凭证只存 webhook URL，说明加签不支持及由用户在机器人侧选「自定义关键词」的替代口径）。
   - 飞书群机器人：`https://open.feishu.cn/open-apis/bot/v2/hook/…`；`msg_type=text`；响应 `code/msg/StatusCode`；限流 100 次/分；是否需签名校验（同上）。
   - SCMax（Server酱³）：SendKey `sctp…` → `https://<uid>.push.ft07.com/send/<SendKey>.send`（uid = `sctp` 与 `t` 之间的数字）；POST `title`（≤100 字、不含换行）/ `desp`（≤32KB，支持 Markdown）；成功 `code=0`；限流 24h 1000 + 每分钟 50（超出由本地先拦）；旧 `SCT…` key（`sctapi.ftqq.com/<key>.send`）是否兼容由你定并说明。
   - 凭证主数据形态与校验：每渠道一个凭证（钉钉/飞书完整 webhook URL？SCMax SendKey？）；URL 白名单 host/path/https、query 参数要求、长度上限；拒绝非白名单/畸形输入的中文错误。
6. **e2e 影响面与计数**：列出必改/新增测试与预计断言数；`--quick` 组是否需加新 php 单测（要改 `tools/run_e2e.py` GROUPS 才进 quick；否则新 `test-*.php`/`verify-*.py` 只进 `--full`）；`--full` 期望 **130 + 新增脚本数**。给出 mock HTTP 桩方案（PHP 本地 socket/`file` 桩，不打真网）与测试隔离办法。
7. **真实发送验收方案**：`tools/push_test.php` 扩展的参数形态（`--channel` / `--url` / `--key` / stdin / 环境变量——注意凭证不得经环境变量被产品读取，仅 CLI 一次性传入）、输出脱敏规则、成功/失败退出码；若当前会话拿不到三凭证，写清「由陛下现场执行」的命令模板（不含真值）与交付 3 如何记待验。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

每条给「选项 + 你的建议 + 理由 + 代价」：

- **A 凭证模型与 F1/F2 接口边界**：三键 `notify_secret_dingtalk/feishu/scmax` 在 `app_settings` 是**全局/站点级**还是要 per-uid？是否另需启用开关（每渠道一个 on/off？）与「保存/清除/空值=保留原值」语义；状态/保存/测试三个 API action 的命名与请求/响应形状（参考 `mail_*`/`push_*` 风格）；凭证校验失败的提示文案；状态只回 `configured/ready` 不泄密；F2 页面只调用这些接口。**若你发现 `app_settings` 按用户存的旧惯例冲突，必须指出并提议**。
- **B 渠道数据模型与单一真源**：后端/前端各列表怎么同步不漂移（建议：后端 `lb_notify_channels()`/`lb_notify_boards()` 是唯一真源；前端常量按它补，并在测试里锁两侧键集合一致）。`lb_notify_channels()` 是否要含 `browser`（现状不含，注释写明 browser 只是数据列）——新三渠道是否进该函数？`lb_notify_defaults()`（旧 7 类扁平）与 `lb_notify_prefs_flat()` 是否保持只返回 `wecom/mail`（兼容旧扁平 UI；建议保持，新增只在 `boards`）。`NOTIFY_CHAN_CN`/`NOTIFY_CHANNELS` 等纯 UI 标签表留 F2 还是本批补数据（不影响 DOM）。
- **C 三渠道协议与安全实现**：每个渠道的凭证格式、URL 白名单函数、payload 构造、响应解释、成功/失败判定、错误文案（中文）、超时（复用 `LB_PUSH_TIMEOUT=6` 还是每渠道不同）、`lb_push_http` 返回头扩展方案（向后兼容旧调用/测试）、是否需要加签/关键字口径、SCMax 旧 SCT key 兼容与否。
- **D 降噪 / 限流 / 重试**：**同一 tick 同一用户同一新渠道多条 due 合并为一条**（正文拼接；仅新渠道，wecom/mail 逐条不变）是否采纳？限流计数放哪（`push_log` 统计 vs `app_settings` 计数 vs 内存；跨用户全局还是按用户；时钟如何注入测试）；各限额数值（SCMax 1000/24h、50/min；钉钉 20/min；飞书 100/min）；**429 `Retry-After` 处理**（同 tick 不重试？最长等待上限？下个 cron tick 再试？）、400/401/403 **只尝试一次**、5xx/网络错误有界重试（几次/间隔；总时长不拖垮 cron）；超限时记 `skip`/`fail` 及中文原因；与 `push_sent` 占位/删除（失败下分钟重试）的交互。
- **E tick 选人与门禁**：SQL 只选 wecom/mail 用户怎么办（建议：把「有任一已配渠道且板块可推」的用户纳入；或当新渠道已配置时把 active 用户全部纳入并由门禁过滤——给成本与回归风险）；新渠道凭证全局只配一份时，是否等价于「已配置=可用于所有用户」，与现有 per-user `push_enabled`/`mail_enabled` 的语义差异；缺凭证时默认全 off 不应刷失败日志（只有用户显式在某板块开了该渠道且已配但发送失败才失败）。
- **F 拆笔计划**：建议 5 笔左右、每笔可独立回退（例：① 发送器+协议校验/解释+单测 ② 凭证加密读写+API action+CLI 工具 ③ 路由数据层五处+effective/instances/defaults ④ tick 集成（选人/合并/限流/重试）+单测与测试更新 ⑤ 前端数据常量 + e2e mock 更新 + 文档）。给每笔文件、依赖、回退方式。
- **G 与提示词/任务说明不符处**：逐条列。已知：①旧 `docs/PLAN-阶段4-后续路线与决策.md` §4 写 SCMax SendKey「只放服务器环境变量 `SERVERCHAN_SENDKEY`」——已被 2026-12-13 裁定（`app_settings` AES-256-GCM + 页面填写）覆盖，按本提示词；②任务说明 F1 写 `--module notify` / 判据文本有「三渠道真实发 1 条」，而 `run_e2e.py --module notify` 只跑 7 个 py 脚本、不含后端 PHP 单测；终态仍跑 `--full --jobs 1`；③`lb_notify_channels()` 现只列 `wecom/mail`（不是 3 渠道）与前端 `NOTIFY_CHANNELS` 含 browser 的差异；④「三凭证已具备」不在仓库（本机 `.env.local` 只有 `LB_PWD`），实发验收需另行安排；等等（以你 grep 为准）。

### 1.4 交付 1 附：判据与造错草案

把 §2.1 八条判据与 §2.2 造错细化成可执行脚本清单（脚本名 / 断言点 / 是否进 `--quick` / 预计耗时），供我批。

---

## 2. 交付 2（批完才动）

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| 1 | **三渠道发送器（桩 HTTP，不打真网）** | 本地桩/假 HTTP 验证：钉钉 / 飞书 / SCMax 各自成功、业务错误码（如 errcode≠0 / code≠0 / StatusCode≠0）、HTTP 400/401/403 **不重试**（尝试次数=1）、HTTP 429 解析 `Retry-After` 并按其处理、HTTP 5xx/网络错误按裁定有界重试/失败、超时；URL 白名单拒绝 http/相似域/错误路径/非白名单 host（SSRF 断言）；日志/错误文案不含凭证片段（查输出断言）；消息截断/长度限制（SCMax title≤100、desp≤32KB；其余按裁定） |
| 2 | **凭证安全** | 保存后查 `app_settings` 三键值为密文（不等于明文、可被 `lb_secret_decrypt` 还原；数据库/接口/日志/错误均无明文）；`lb_secret_ready()`=false 时保存/发送 fail-closed 且中文提示；状态接口只返回已配置/开关，不含明文/片段；不读环境变量/`config.php`（静态断言）；空值/清除/覆盖语义按裁定断言；`tools/push_test.php` 三渠道传参、输出脱敏、不写库/日志、退出码正确 |
| 3 | **路由数据层五处+漏点** | `lb_notify_channels()` 含三新渠道中文名；`lb_notify_boards()` 11 板块每板块 `channels` 含 6 键（`wecom, mail, browser, dingtalk, feishu, scmax`，顺序按裁定）且新三键**全 false**；`lb_notify_boards_load` 老数据缺新键→false、`boards_save` 合并保留；`lb_notify_instances_norm` / `lb_notify_effective_row` 的新渠道默认 false 且参与事件 channels 交集；前端 `NOTIFY_BOARD_FALLBACK` 11×6 新键全 false；`CHS`/`CH`×3/`HABIT_NOTIFY_CHANNELS`/归一化白名单接受三新 id、拒绝未知；旧 `wecom/mail/browser` 数据归一无变化；`lb_notify_prefs_flat()` 旧 7 类形状保持（按裁定）；前后端键集合一致性断言 |
| 4 | **tick 集成 / 门禁 / 选人** | sqlite 内存 + 假 sender 验证：只开新渠道（未配/未开 wecom、mail）的用户能被选中并收到（选人 SQL 修正）；默认全 off 时零发送零噪声；某板块开某新渠道且凭证可用 → 仅该板块该渠道发送；总闸关 → 全静默；免打扰时段 → 跳过；板块/实例关闭 → skip；事件 `channels`（habit/task/debt/med/countdown）交集含新渠道且空数组=不走任何渠道；缺凭证→按裁定（fail/skip）中文原因且不刷屏；`push_sent` 按 `(user,slot_key,channel)` 去重、失败撤占位下分钟可重试；旧 wecom/mail 逐条行为与日志不变 |
| 5 | **降噪 / 限流 / 重试** | 同一 tick 同一用户同一新渠道多条 due → 合并成 **1 次**发送、正文包含每条（调用次数与内容断言）；旧渠道仍逐条；限额：SCMax 24h≤1000 + 每分钟≤50、钉钉≤20/min、飞书≤100/min（可注入时钟/计数，超限不发、记中文原因、窗口过恢复）；429 遵守 `Retry-After`（不立即重发）；400/401/403 不重试；重试次数/总时长有界断言 |
| 6 | **真实发 1 条（三渠道）** | 凭证具备时：用 `tools/push_test.php` 各发 1 条真实消息，贴**脱敏后**的结果（不得出现完整 token/key；不落库）；若当前会话确实拿不到凭证，如实写「待陛下现场执行」+ 命令模板（不含真值），并给桩测试证据——**不许伪造真发** |
| 7 | **不改 UI / 旧行为回归** | 现有 `test-push.php`、`test-push-tick.php`、`test-notify-channel.php`、`test-notify-prefs.php`（有意改的断言逐条列 + 已加新断言）、`test-habit-notify.php` 全绿；`verify-push-ui.py`、`verify-push-lock.py`、`verify-notify-route.py`、`verify-notify-center.py`、`verify-countdown-notify.py`、`verify-ics-export-matrix.py` 等通知面 py 全绿；页面无新增 DOM/列（抽样确认）；`api.php` 旧 action 行为不变；`api/schedule.php`/`api/ics.php` 零改（除非获批） |
| 8 | **闸门** | `check_shell.py` exit 0；`node _check_script.mjs` 缺 handler 0；`e2e/check-doc-anchors.py` 全过；`--quick` 绿 15（若把新 php 单测加进 GROUPS 按实测数）；`--full --jobs 1` 终态 **130 + 新增 `test-`/`verify-` 脚本数** 绿 / 0 红 / 0 已知腐化，退出码 0（避开 23:45–次日 00:29；若唯一红为 `verify-task-drawer` 时段假红，窗外复跑 59/0 并如实写）；贴汇总行 + 解释器完整路径 + 日志目录 |
| 9 | **文档** | `docs/CHANGE-MAP.md`：push/api 相关条目 + F1 日志行 + 渠道清单变更；相关文档（如 `docs/BACKEND.md` 若写渠道列表）同步；`gen_ai_context.py` 规则：行数变动 >500 才跑；锚点通过 |

### 2.2 造错必报（只跑绿不算验过）

至少四组（建议五组）。**造错 → 确认对应判据变红（给输出）→ 复原 → 复跑绿**；造错样本先自证「能红」；不许改产品去消测试红：

- **A（漏同步）**：从 `lb_notify_boards()` 的默认或 `lb_notify_effective_row()` 的渠道循环删掉一个新渠道 → 判据 3/4 必红（保存后键丢 / 实例或事件交集把新渠道抹掉）。
- **B（错误码/重试）**：把 403 当作可重试，或 429 不读 `Retry-After` → 判据 1/5 必红。
- **C（凭证泄露/明文）**：把凭证明文写 `app_settings`，或让错误消息拼接完整 URL/SendKey → 判据 2 必红（DB 值断言 / 脱敏扫描）。
- **D（降噪/限流失效）**：去掉同 tick 合并，或去掉某渠道分钟限额 → 判据 5 必红（调用次数 / 超限仍发）。
- 可选 **E（选人漏用户）**：恢复 `lb_push_tick_run` 旧 WHERE（只认 wecom/mail）→ 只开新渠道用户收不到 → 判据 4 必红。

### 2.3 测试纪律

- **不改产品让测试变绿**；有意行为变更时允许改测试，但必须**同时新增**断言、**不许删原用例**；本批会动的旧断言（`test-notify-prefs.php:200` 渠道键集合、boards 默认结构等）逐条在交付 3 说明原因 + 新增了哪条。
- 新增测试前缀 `verify-` / `test-` / `regression-` 才进 `--full`；新 PHP 单测若要进 `--quick` 必须改 `tools/run_e2e.py` 的 GROUPS 并说明；`shot-*` 不进闸门。
- 外部 HTTP 一律本地桩/假函数，**不打真网**（真实发送是单独的判据 6，手动/CLI）；超时/限流用例用可注入时钟或纯函数，别依赖真实等待；别用 `wait_for_function` 替代固定等待（假时钟坑）。
- **跑 Python 一律写完整路径** `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP 用 `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`（需 `pdo_sqlite sqlite3` 等扩展；**禁止裸 `python`**）。
- 不把任何真实 token/URL 写进测试、日志、文档；测试数据用明显占位符。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors`；日志目录名。
2. **规模**：`git diff --stat <开工前 HEAD>..HEAD`（**基线 SHA 不要从本文件抄**；开工 `git log -1` 记下并写进交付）；逐文件行数变化（`api/push.php`、`api.php`、`index.html`、`tools/push_test.php`、`tools/push_tick.php`、前端数据常量所在文件、测试）。
3. **判据实测**：§2.1 九条逐条数字与命令。
4. **造错**：≥4 组「造错 → 红 → 复原 → 绿」证据。
5. **渠道落地清单**：三渠道凭证键/URL 校验/请求体/响应解释/限流数值/重试策略；五处+漏点同步逐处表（旧值→新值）；合并降噪与选人 SQL 方案；新 API action 契约。
6. **真实发送状态**：三渠道各是否已真发 1 条（脱敏输出/命令模板/待陛下执行）——如实写，不伪造。
7. **文档改动**：`docs/CHANGE-MAP.md` 改动条目与行号 + F1 日志行；其它文档；`gen_ai_context` 是否跑。
8. **未解决项 / 遗留**：新增遗留单列；既有遗留照记。
9. **与提示词不符处**（含交付 1 之后新发现的）。
10. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` 空输出 + 未跟踪仍 108；给 F2 的建议（抽屉入口、配置 UI 怎么接 F1 的凭证接口/字段、板块矩阵列如何加、11 入口清单）。

---

## 4. 事实核对（统筹 2026-12-16 13:30 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | `96a8c16`（12-16 12:46，E3 放行裁定入库）——**以 `git log -1` 为准**（随后统筹会提交接手-4/F1 提示词） |
| 版本 | 本地/线上 v332；**阶段 4 全程不 bump**（`?v=332`） |
| 行数 | `index.html` **14,835** · `assets/core.js` 744 · `assets/app.css` 4,616 · `assets/theme-v2.css` 2,238 · `assets/ui/task.css` 311 · `assets/ui/today.css` 342 · `assets/ui/today.js` 775 · **`api/push.php` 1,495** · `api.php` **1,664** · `api/secret_box.php` 130 · `api/mailer.php` 1,146 · `api/schedule.php` 1,189 · `tools/push_tick.php` 103 · `tools/push_test.php` 63 · `tools/push_diag.php` 204 · `assets/ui/notify.js` 2,099 |
| 测试基线 | `--full --jobs 1` = **130 脚本 → 129 绿 + `verify-task-drawer` 1 时段假红（窗外复跑 59/0）= 等价 130 绿 / 0 红 / 0 已知**（日志 `e2e-logs/20261215-230608`）；`--quick` = **15 绿**（含 11 个 PHP 单测：`test-ics / schedule / push / push-tick / habit-notify / notify-channel / notify-prefs / mailer / site-mail / backup / email-code`）；`e2e/*.py` 188 |
| 本机凭证 | `.env.local` 仅 `LB_PWD`（无三渠道凭证）；仓库公开（GitHub public）——**凭证绝不入库** |
| 解释器 | Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe` |

### 4.2 关键锚点（快照）

**后端 `api/push.php`（1,495 行）**
- 常量/基础：`LB_PUSH_HOST`/`TIMEOUT=6`/`MAX_BYTES=2000` :21–24 · `lb_push_url_ok` :33（只认 `qyapi.weixin.qq.com` https `/cgi-bin/webhook/send`）· `lb_push_clip` :52 · `lb_push_interpret` :91 · `lb_push_http` :124（返回 `{http, body, error}`，**不含响应头**）· `lb_push_send` :180（`lb_push_url_ok` → payload `{msgtype,text:{content}}` → `lb_push_http` → interpret）· `lb_push_log_add` :314。
- 矩阵/路由：`lb_notify_kinds` :451 · **`lb_notify_channels` :464 `['wecom'=>'企业微信','mail'=>'邮件']`** · `lb_notify_defaults` :470（旧 7 类只 wecom/mail）· **`lb_notify_boards` :488**（11 板块，每板块 `channels` 只有 `wecom/mail/browser`；move 另有 `instances`）· `lb_notify_boards_load` :516 · `lb_notify_prefs_flat` :577（只投影 wecom/mail）· `lb_notify_boards_save` :590 · `lb_notify_prefs_load` :651 / `_save` :658。
- 事件/门禁：`lb_notify_instances_norm` :988（只清 `['wecom','mail','browser']`）· `lb_notify_effective_row` :1009（1009–1045；5 板块交集循环 `['wecom','mail','browser']` :1032）。
- 发送器/分发：`lb_push_wecom_adapter` :1162 · `lb_mail_channel_sender` :1172 · `lb_push_tick_run` :1284（签名 `($pdo,$date,$hm,$senders,$dry=false,$grace=3)`；`$senders` 接受单 callable 或 `[['channel'=>'wecom','fn'=>fn], …]`；:1304–1321 选人 SQL **`push_enabled=1 AND push_webhook` OR `user_mail_config.enabled=1`**；:1409 逐 sender 循环；:1425+ 占位/失败删除；:1440 失败日志；:1450 清理 7 天/14 天）。
- 外部调用装配：`tools/push_tick.php:55–58`（`$senders = [ wecom adapter, mail sender ]`，:59 `lb_push_tick_run($pdo,$date,$hm,$senders,$dry,3)`）；`tools/push_test.php`（63 行；只企微 `lb_push_send`，CLI-only，`lb_mask` 脱敏）；`tools/push_diag.php`（204 行，只读诊断，需按需适配）。

**API `api.php`（1,664 行）**
- `case 'push_status'` :570（返回 `{ok, enabled, webhook 原文, sent_today, last_sent, recent}`）· `push_save` :616（校验 `lb_push_url_ok`、写 `users.push_webhook/push_enabled`）· `push_test` :638（发企微）· `push_off` :663 · `push_preview` :676 · `push_history` :748 · `mail_status/save/test` :823/:836/:857 · `notify_prefs` :1083（返回 `channels => lb_notify_channels()`、`boards => lb_notify_boards_load` 等）· `notify_prefs_save` :1106（`boards`/`prefs` 兼容，键：`quiet`/`report`/`global`）。**无三渠道凭证相关 action（F1 新增）**。
- `api/secret_box.php`（130 行）：`lb_secret_key` :28（`app_settings.mail_secret_key`，首次自动生成）· `lb_secret_ready` :76 · `lb_secret_encrypt` :87 · `lb_secret_decrypt` :109。

**前端（数据侧 vs UI）**
- `index.html`（14,835）：`MOVE_CHANS` :360（UI 标签，F2）· **`CHS` :895**（move 归一化）· `CH`/`CH2` :1044/:1074/:1113（模块归一化白名单）· **`HABIT_NOTIFY_CHANNELS` :8177**（`sanitizeNotifyPlan` 用，:8184）· **`NOTIFY_BOARD_FALLBACK` :8785–8800**（11 板块 3 渠道默认，与后端一致）· `NOTIFY_CHAN_CN` :8830 · `NOTIFY_BOARDS` :9391（11 板块 UI 定义）· `notifyChannelState` 委托 `LB.ui.notify`。
- `assets/ui/notify.js`（2,099）：`NOTIFY_CHANNELS` :207（**UI 列，F2 留**）· `notifyBoardChannels` :668 · `notifyChannelState` :693（wecom/mail/browser 分支）· `notifyChannelReady` :719 · `notifyBoardGate` :726 · `notifyRouteLoad` :~879 · 矩阵渲染 :1084/:1111/:1121 · 渠道门禁计算 :1447/:1470 · 标签 :953/:1596（UI）。`assets/ui/{breathe,water,move,calendar,habit,health,money,task}.js` 各有渠道数组/名称映射（多为 UI；交付 1 分类）。

**e2e / 测试**
- PHP 单测：`e2e/test-push.php` 117 行（29 断言，URL/clip/interpret）· `test-push-tick.php` 400 行 · `test-notify-channel.php` 217 行 · `test-notify-prefs.php` 418 行（**`:200` `array_keys($bd['notice']['channels']) === ['wecom','mail','browser']`**；:206+ 旧扁平迁移；:216 flat 2 键；等）· `test-habit-notify.php` 602 行。
- py mock：12 个含 `notify_prefs` mock（`verify-notify-route.py` / `regression-v3.py` / `shot-*.py` / `verify-countdown-notify.py` / `verify-move-chan-v177.py` / `verify-move-freq-notify-v178.py` / `verify-breathe-page.py` / `verify-register-code.py` / `verify-site-mail.py` / `verify-admin-user.py` 等）；`verify-notify-route.py` :58–68 有写死的 BOARDS（3 渠道）、:151 `channels: {wecom:'企业微信', mail:'邮件'}`。
- `tools/run_e2e.py`：`QUICK_GROUPS` :123；`('后端单测', [...])` :76–87（11 个 php）；`MODULES` :137–170（`notify` 7 个 py：`verify-notify-route/toast/center` + modal×2 + push-ui/lock）；`--full` 自动收集 `test-`/`verify-`/`regression-` 前缀。

### 4.3 既有约定/雷区（本批相关）

- `docs/PROMPT-阶段4-统筹接手.md` §6 决策：「三渠道凭证：AES-256-GCM 加密存 `app_settings`（键 `notify_secret_scmax` / `notify_secret_dingtalk` / `notify_secret_feishu`），页面填写。**不用环境变量、不读 config.php**。三凭证已齐。」旧 PLAN §4 的 `SERVERCHAN_SENDKEY` 环境变量口径作废。
- 永久约束：一切通知必须并入通知路由矩阵，禁止绕过直发；新渠道默认全 off（不改变任何现存用户的默认行为）。
- 凭证不写进仓库/日志/测试/文档；口令只在 `.env.local`（gitignore）；测试用占位符。
- 提交一律 `git add <具体文件>`；不用 `-A`/`.`；不改 `docs/LEDGER-阶段4.md`。
- 全程不 bump；不出包/不推送/不部署；不动 108 未跟踪项。
- PHP 运行：`C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`（需 `-d extension_dir=... -d extension=...` 按既有脚本运行方式；`pdo_sqlite sqlite3` 必启）；Python 完整路径。

---

## 5. 红线（本批相关）

1. 不整读 `index.html`（14,835 行）/ `api/push.php` 整篇死读——用 `grep -n` / `Read(offset=)` 定点取。
2. 不用 `git add -A` / `.`。
3. 不改产品让测试变绿；有意行为变更时允许改测试但必须同时新增断言、不许删原用例。
4. 不接受自报数字：每条判据给命令与输出。
5. 数字化断言必须脚本输出（禁止手算）。
6. 跑 Python 一律写完整路径，禁止裸 `python`。
7. 不钉 HEAD SHA（写「以 `git log -1` 为准」）。
8. 动手前重新 `grep` 行号；本文件行号是快照。
9. 「找不到」≠「不存在」（搜不到先确认搜的是不是同一个东西）。
10. 判据样本必须先自证「能红」（造错组）。
11. 静态分析有盲区，必须有判据兜底。
12. 不填自己的 SHA 进台账；执行不改 `docs/LEDGER-阶段4.md`；**凭证绝不入仓/入日志**。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 可用内存 <1.8 GB 时并行出假红 | 必须 `--jobs 1`；慢 ≠ 红，判据是红项数 + 退出码 |
| `verify-task-drawer` 假红窗 | **每日 23:45–次日 00:29**（23:45–23:59 断 :152；00:00–00:29 断 :229）；验收避开，窗外复跑 59/0 |
| 新测试不进闸门 = 没写 | `verify-` / `test-` / `regression-` 前缀才进 `--full`；新 PHP 单测进 `--quick` 需改 `run_e2e.py` GROUPS |
| 假时钟：`pg.clock.install()` 下 `wait_for_function`（rAF）与 `setTimeout` 不推进 | 限流/超时用可注入时钟或纯函数；别用「等条件」硬替代 |
| `--full` 里的偶发/配额假红 | 先看 `e2e-logs/<时间>/<脚本>.log` 原文，别改测试去消；`--retry` 可兜偶发 |
| `--full` 绿色但进程退出码 1 | 环境 safe-delete 批量护栏拦日志轮转（第 6 个旧目录）；如实记录，不当测试红 |
| 108 个未跟踪项 | 不算改动、不归置；`git status --porcelain --untracked-files=no` 空 |
| 广域改动/默认值变更 | 新渠道**默认全 off**；不改旧用户默认发送；旧数据缺键按 false；UI 无新列（F2 做） |
| 凭证泄漏 | `app_settings` 存密文；脱敏输出；错误消息不拼完整 URL/SendKey；测试占位符 |
| 选人 SQL 漏新渠道用户 | 交付 1 必须专门核 `lb_push_tick_run` 的 WHERE；验收加「只开新渠道的用户收到」 |
| SSRF | URL host/path/https 白名单逐渠道校验；禁止任意 URL 直发（`tools/push_test.php` 的传参也要同校验或明确仅 CLI 风险） |
| 真外网 | 所有自动测试用本地桩；真实发 1 条只走手动 CLI（判据 6），不写进自动测试 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定题 A–G / 渠道枚举全量清单 / 协议核实 / 判据与造错草案 / 与提示词不符处。
- [ ] 交付 2：三渠道发送器 + 凭证 + 数据层 + tick 集成 + CLI + 测试落地；判据 1–9 脚本输出；造错 A–D（可选 E）；`git diff` 自查（未越界到 F2 UI/其它批/表结构/bump）。
- [ ] 交付 3：十项回报 + `--full --jobs 1` 汇总行（解释器路径、退出码、日志目录）+ `git status --porcelain --untracked-files=no` 空 + 未跟踪 108 + 真实发送状态如实。
- [ ] 不 bump、不出包、不推送、不部署；凭证零泄露。

---

*本提示词由阶段 4 统筹会话于 2026-12-16 13:30 生成。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-16 13:50 · 交付 1 放行，进交付 2）

> 交付 1 已核：基线 `f1e82c1`、工作区洁净；行数/锚点/脚本数与快照一致；`--quick` 15/0/0（日志 `e2e-logs/20261216-133348`，15 份）；`lb_notify_instances_norm` 缺键=true 规则（:998）、`schema.sql:52/65` `channel VARCHAR(16)`、`api/bootstrap.php:231 lb_admin()`、`bootstrap.php:290` MySQL upsert、`tools/local-dev.py:49/810`、`mailer.php:525–650`、12 个 py mock 均属实。**以下裁定优先于上文冲突处。**

### 8.1 A–G 裁定

- **A（凭证模型与接口）采纳 A① + 三 action，收紧鉴权**：
  - 三键站点级全局：`notify_secret_dingtalk` / `notify_secret_feishu` / `notify_secret_scmax`，`app_settings` 存 AES-256-GCM 密文；不新增 per-uid 凭证。
  - **三个 action 一律用 `lb_admin()` 鉴权**（站点级凭证影响全站，仿 `site_mail_*` :905–957 的管理员门禁）；`save`/`test` 另加 `lb_require_post()` + `lb_require_csrf()`；`status` 用 GET（非 GET → 405，仿 `push_status` :571）。
  - `save` 入参 `{channel, value?, clear?}`：value 非空 → 校验 + `lb_secret_encrypt` 落库；value 空/缺且无 clear → 保留原值；`clear:true` → 删键；`value` 与 `clear:true` 同时出现 → 400；非法 channel → 400 中文（不回显输入值）。
  - `status` 只回布尔：`{ok, ready, channels:{dingtalk:{configured, usable}, feishu:{…}, scmax:{…}}}`（`usable = configured && ready`）；**不得回显任何凭证片段、长度或哈希**。
  - `notify_secret_test` 用已存凭证向该渠道目标发一条测试消息（含「明序 · 凭证测试」+ 北京时间），**不写 push_log / push_sent**；成功 200 回 ok + 脱敏目标；失败 502 + `lb_notify_redact` 后的中文原因。
  - `lb_secret_ready()=false` fail-closed：save 带值 → 400「加密组件不可用，无法保存凭证」；发送/测试 → 中文「加密组件不可用」；status 可 `configured=true, usable=false`。
  - 密钥来源：**不动 `api/secret_box.php`**；接受 `lb_secret_key()` 先读 `lb_config()['mail_secret']`（加密密钥非渠道凭证）——提示词「不读 config.php」红线仅约束渠道凭证来源。
- **B（数据模型单一真源）采纳**：
  - 后端 `lb_notify_channels()` 5 项顺序 `wecom, mail, dingtalk, feishu, scmax`；`lb_notify_boards()` 11 板块每板块 6 键顺序 `wecom, mail, browser, dingtalk, feishu, scmax`，新 3 键全 `false`；`lb_notify_defaults()` / `lb_notify_prefs_flat()` 保持旧 7 类只 `wecom/mail` 不动。
  - 前端数据面：`CHS` :895、`CH` :1044 / `CH2` :1074 / `CH` :1113、`HABIT_NOTIFY_CHANNELS` :8177 各追加 3 个 id（顺序 `dingtalk, feishu, scmax`）；`NOTIFY_BOARD_FALLBACK` :8785–8797 每板块补 `dingtalk:false, feishu:false, scmax:false`；`NOTIFY_CHAN_CN` :8830 补中文名；`notify.js:670` 默认对象补 3 个 false。**纯 UI 列表（`MOVE_CHANS` :360、`NOTIFY_CHANNELS` :207、`NOTIFY_BOARDS` :9391、notify.js 渲染/标签/门禁 UI）本批零改动**。
  - 一致性锁定进测试：PHP 断言后端 5 键序 / 6 键序 / 新键全 false；同一脚本（或新 `verify-` py）读 `index.html`/`notify.js` 静态断言前端白名单含三新 id、fallback 11×6 新键全 false、`NOTIFY_CHAN_CN` 含中文名。
  - `test-notify-prefs.php:200` 更新为 6 键精确序断言 **+ 新增**「新 3 键默认 false」「`lb_notify_channels()` 5 项」断言；旧扁平迁移 / flat 2 键断言保留。
- **C（协议与安全实现）采纳**：
  - URL 白名单按提案：钉钉仅 https + `oapi.dingtalk.com` + `/robot/send` + query 仅 `access_token`（`^[A-Za-z0-9_-]{16,128}$`）；飞书仅 https + `open.feishu.cn` + `^/open-apis/bot/v2/hook/[A-Za-z0-9_-]{8,128}$` 无 query；SCMax `^sctp(\d{1,10})t[A-Za-z0-9]{8,64}$` → `https://{uid}.push.ft07.com/send/{key}.send`；兼容旧 `SCT[A-Za-z0-9]{10,80}` → `https://sctapi.ftqq.com/{key}.send`。一律拒绝 http、非 443 端口、userinfo、fragment、多余参数。
  - 请求体：钉钉 `{"msgtype":"text","text":{"content":…}}`；飞书 `{"msg_type":"text","content":{"text":…}}`；SCMax JSON `{title, desp}`（title = 正文首行去换行截 32 字，采纳 G-10；desp ≤ 32KB）。**响应一律 HTTP + JSON 业务码双判**：钉钉 `errcode===0`、飞书 `code===0`（无 code 时看 `StatusCode===0`）、SCMax `code===0`；HTTP 200 带非 0 码按业务失败。
  - 新渠道正文尾固定标记 `—— 明序`（常量单处定义；先按渠道上限截断正文再追加标记，最终不超限）；写进文档，F2 帮助文案说明「关键词填 明序」。
  - `lb_push_http` 返回追加 `headers`（小写键名 map），**旧 3 键、旧签名、旧调用与旧测试不变**；curl 与 stream 两分支都要拿到响应头（curl 用 `CURLOPT_HEADERFUNCTION`，不得把响应头混进 body）。
  - `lb_notify_redact()` 覆盖所有 `$why`、日志、`notify_secret_test` 与 CLI 输出：完整 URL、`access_token=`、hook 段、SendKey 一律打码。
  - 不做加签（凭证只存 URL/Key）；替代口径「关键词 明序 / IP 白名单」写进文档与 F2。
- **D（降噪 / 限流 / 重试）采纳**：
  - 合并：同 tick、同用户、同新渠道多条 due 合并 1 次发送（正文 `\n\n———\n\n` 拼接）；逐 item 占位 `push_sent`，成功逐 item 记 ok，失败删全部占位下分钟重试；旧渠道仍逐条。
  - 限流：`app_settings` 三键 `notify_rate_dingtalk` / `notify_rate_feishu` / `notify_rate_scmax`（JSON，固定分钟窗 + 固定日窗（北京时间日界））；限额钉钉 20/min、飞书 100/min、SCMax 50/min + 1000/24h；一次发送动作计 1 次（重试不另计）；超限不发 + 中文原因（once 记 fail 防刷屏）+ 撤销占位，窗口过后下分钟自动重试；时间注入可测。
  - 重试：400/401/403/404/410 **只试 1 次**；429 读 `Retry-After`（秒）：≤2s 等待后重试 1 次，>2s 或缺失立即失败（下分钟自然重试）；5xx/网络错误/超时最多 2 次尝试、间隔 0.3s；总尝试 ≤2；等待走可注入 sleeper。
- **E（tick 选人与门禁）采纳，补两条硬口径**：
  - 选人：保留旧 WHERE，追加 `OR u.id IN (…)`；uid 集合来自 `app_settings` 键 `^notify_prefs_\d+$` 的 boards JSON：任一板块 `channels[新渠道] === true`（严格布尔 true）或 `boards.move.instances[*].channels[新渠道] === true`；坏 JSON/缺键容错跳过；集合为空则 SQL 不加 OR（等价旧语句）。仅开新渠道、无 wecom/mail 的用户必须能被选中。
  - **`lb_notify_instances_norm`：旧 3 键保持 `!isset || !empty`（缺键=true），新 3 键改为 `!empty(...)`（缺键=false）**；`lb_notify_effective_row` 交集循环 6 渠道、新键缺失按 false；`channels` 空数组语义不变。
  - 缺凭证预检：仅当 `$eff['channels'][$chan]` 为 true 且凭证缺/不可解密 → 记 1 条 fail（once，中文原因）不调 HTTP 不占位；未勾渠道在 `!$eff['channels'][$chan]` 处静默跳过（默认全 off 零日志零噪声）。
  - 凭证全局一份语义：配置即全站该渠道可用，但用户级仍需在板块/条目显式开；旧 wecom/mail 的 `push_enabled`/`mail_enabled` 语义不动。
- **F（拆笔）采纳 5 笔**：① 协议/发送器 + `test-notify-send.php`；② 凭证 + 3 action + `push_test.php` + `test-notify-secret.php`；③ 数据层 + 前端常量 + `notify.js:670` + `test-notify-prefs.php` 更新 + `test-notify-newch.php` + 12 py mock + `local-dev.py`；④ tick 集成 + `test-notify-tick-newch.php` + `run_e2e.py` 后端单测组加 4 个新单测；⑤ 文档。每笔后 `--quick` 绿（第 1–3 笔仍 15，第 4 笔起 19）。
- **G（不符处）全部接受**：G-6 密钥来源按 A；G-7 instances_norm 按 E；G-8 driver-aware upsert 写 `push.php`（仿 :636），不动 `bootstrap.php`；G-9 `local-dev.py` 属 tracked 测试桩可改；G-10 SCMax title 32；G-11 双判；G-12 无迁移。

### 8.2 判据数字（以此为准）

- `--quick`：**19 绿**（15 + 4 个新 php 单测，进 `run_e2e.py` `('后端单测', …)`）；`--full --jobs 1`：**134 脚本 = 134 绿 / 0 红 / 0 已知腐化**（避开 23:45–次日 00:29；若落窗，唯一红 `verify-task-drawer` 窗外复跑 59/0 如实写）；退出码 0。
- 判据 1–9 与造错 A–E 按 §1.4 执行；造错样本先自证能红。
- 本裁定追加红线：三 action 必须 `lb_admin()`；status 响应不含任何凭证片段/长度/哈希；`notify_secret_test` 不写 `push_log`/`push_sent`；`lb_notify_instances_norm` 新 3 键缺键=false、旧 3 键规则不动。
- 不写 `docs/LEDGER-阶段4.md`；不 bump、不出包、不推送、不部署；凭证零入仓/入日志。

---

## 9. 统筹裁定（2026-12-16 15:45 · 交付 3 · **F1 放行结项**）

> 独立复核：HEAD `af18f24`；五笔 `b2ab105` → `482a3a6` → `d53b300` → `b62c894` → `af18f24`；已跟踪零改动、未跟踪 108；`a79f569..HEAD` = 24 文件 **+2,380 / −112**（与自报一致）；`--quick` 独立复跑 **19 / 0 / 0**（72.5s，退出码 0，日志 `e2e-logs/20261216-154143`）；全量日志 `e2e-logs/20261216-142310` 134 份、`verify-task-drawer` 59/0、`verify-batch4` Traceback 为既有 socketserver 噪声（20/20）；静态三件全过（SW 30 / 引用 20 / 必需 23 / FIXED 34；缺 handler 0；锚点通过）。抽查代码与裁定一致：三 action 均 `lb_admin()`（status GET 非 GET→405、save/test POST+CSRF，`api.php:907/920/941`）；`lb_notify_channels()` 5 项序；`lb_notify_boards()` 11×6 新键全 false；`instances_norm` 旧 3 键缺键=true / 新 3 键缺键=false；tick 选人 `^notify_prefs_\d+$` + `OR u.id IN`；`notify_rate_*` 三键；`lb_push_http` 追加 `headers`；`push.php` 无 `getenv/$_ENV/$_SERVER` 读取；`secret_box.php`/`schedule.php`/`ics.php`/`db/`/`service-worker.js` 零改动；`index.html` 仅 17 行数据常量（无 DOM）。

### 9.1 验收结论

- 判据 1–9 全部通过：send 87/0、secret 39/0、newch 39/0、tick-newch 32/0、prefs 98/0；旧单测 push 28/0、push-tick 63/0、notify-channel 27/0、habit-notify 111/0。
- 造错 A-1 / A-2 / B-1 / B-2 / C-1 / C-2 / D-1 / D-2 / E 全部「红 → 复原 → 绿」证据齐全。
- 闸门：`--quick` **19 绿**（4 个新单测进 `后端单测` 组）；`--full --jobs 1` **134 脚本 = 134 绿 / 0 红 / 0 已知腐化**，4,129.5s，退出码 0（日志 `20261216-142310`）。
- 范围：未越界到 F2 UI；`docs/LEDGER-阶段4.md` 未改；未 bump（`?v=332`）；未出包/未推送/未部署；凭证零入仓。

### 9.2 遗留（不阻塞）

1. **三渠道真实发送待陛下现场执行**（本机无凭证）：`printf '%s' "$SECRET" | <PHP> tools/push_test.php --channel dingtalk|feishu|scmax --secret-stdin`（可先加 `--check` 只验格式）；输出仅脱敏目标/结果/耗时。
2. F2 未做：凭证配置/测试 UI、矩阵列（`NOTIFY_CHANNELS` 6 项）、`notifyChannelState/Ready` 新渠道分支、`MOVE_CHANS` 与各模块 UI 渠道列表、历史/标签中文名、`push_diag.php` 只读适配、11 入口接线。
3. `notify_rate_*` 为固定分钟窗 + 北京时间自然日窗（本地前置保护，非滚动 24h）；免费版 5 条/日等服务侧额度以服务端返回为准。
4. 已修：`tools/push_test.php` 原缺 `LIFEBOARD_API` 定义导致 CLI 静默退出，笔 2 补 `define('LIFEBOARD_API', 1)`。
5. 既有遗留照记（通知中心 701–1100px 无入口、E3 跳过三项、39 条 CSS 阻塞等）。

### 9.3 下一步

- 进度 **11 / 13**；剩余 **F2**（抽屉 12 入口接线 + 凭证/矩阵 UI）→ **G**（迁移机制）。
- F2 是新的一批：**请陛下开新对话**；F2 提示词等陛下说「写」再出（将带本批接口契约：`notify_secret_status/save/test` 形状、`NOTIFY_CHANNELS` 6 列、`notifyChannelState` 三分支、`—— 明序` 关键词提示、11 入口清单、不破坏默认零请求）。
