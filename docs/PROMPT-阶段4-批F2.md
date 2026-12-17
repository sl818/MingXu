# 阶段 4 批 F2 · 通知 · 第 2 段：抽屉 + 12 入口接线 + 凭证/矩阵 UI + 提醒口径修正（C2/C3/C4）

> 2026-12-16 16:10 · 统筹出稿。**F1 已放行结项（12-16 15:45，11 / 13）**：裁定见 `docs/PROMPT-阶段4-批F1.md` §8/§9；**E3 已放行结项（12-16 12:40）**：裁定见 `docs/PROMPT-阶段4-批E3.md` §8。本批是阶段 4 第 12 段。
> 顺序硬约束：`A0 → C → S → D-a → D-b → H1 → H2 → E1 → E2 → E3 → F1 → **F2** → G`。F2 等 E3（稳定壳层）与 F1（三渠道接口/数据/UI 数据面）均已满足。
> **本文件行号与数字是统筹 2026-12-16 16:00 实测快照，动手前一律重新 `grep -n` 核实**（红线 8）。

---

## 0. 你是谁 / 本批做什么

你是**本批的执行会话**：按本提示词落地、自检、回报十项。**不改提示词范围外的文件、不自行决定排期、不填自己的提交 SHA 进台账**（统筹填）。
本批 UI 体量大（任务说明估 2.5–3 天、1 会话、1 次全量）：**先交付 1 停批**，批完再动代码。

### 0.1 本批四件

1. **统一通知抽屉 + 12 入口接线**
   - **抽屉**：一个可复用的抽屉/面板（复用既有弹层体系，不新建第二套），内容含：
     - **全局渠道配置**：wecom/mail/browser 现状行（沿用 `notifyRouteGlobalHtml` 口径）+ **三新渠道凭证卡**（钉钉/飞书/SCMax：只写不回显输入框、placeholder 显示「已配置/未配置」、保存/清除/测试按钮，见 §0.1-2）；
     - **当前板块订阅**：打开时按板块上下文显示该板块 6 渠道勾选（读写走既有 `notifyBoardChannels` / `notifyRouteSave` / `saveModuleNotifyChannels` 数据路径；改动即时保存并反映到矩阵页）；move 板块含实例入口（`notifyMoveInstance`）时按既有语义处理或注明不做；
     - **免打扰 / 总闸快捷**：`notifyRoute.global` 总开关、`notifyRoute.quiet`（`on/start/end`）快捷展示与切换（总闸关时明确显示「全站静默」）；
     - **结构预留历史位**：只留容器/分区与注释，**不新建历史系统、不接 `notifyLog` 数据**（是否并入 `notifyLog` 留待后续裁定）。
   - **入口**：**11 板块页 + 今日页各一个入口，共 12 个**；**统一一个 `data-act` + 板块上下文**（`data-board` 或等效），**不做 12 套按钮**；挂**稳定壳层**（E3 提示：`.shell-top .st-right` 或 `.today-col .today-layout-bar` 同级真实节点），**不得挂进会被 todayLayout 自定义布局包裹的 `.today-cell`/卡片内部**；不得破坏 E3/E2 口径（默认零 `.tl-grid`/零 `.today-cell`、TODAY_CARDS 8 卡与 rule 槽位不动、今日页 `todayEditMode` 互斥规则不动）。今日页既有通知中心入口（`.hero-nc-btn` / `data-act="shell-remind"`，`heroNotifyEntryHtml`）与顶栏 `shell-remind` **不得删除或覆盖**，与抽屉的关系（并存/合并）在交付 1 提方案。
   - **入口遍历断言**：12 个入口逐一存在、可见、点击打开抽屉且板块上下文正确；未登录/landing 不显示。
2. **三新渠道 UI 接线（F1 数据/接口 → 页面）**
   - 矩阵列 `NOTIFY_CHANNELS`（notify.js:207）**3 → 6**（顺序 `wecom, mail, browser, dingtalk, feishu, scmax`）；矩阵表头/勾选/保存/只读态沿用现状；`notifyBoardChannels`（:668）已兜底 6 键。
   - `notifyChannelState`（:693）/ `notifyChannelReady`（:719）/ `notifyBoardGate`（:726）补三新渠道分支：新渠道可用性来自 F1 `notify_secret_status` 的 `usable`（+ 板块门禁）；**普通用户读状态的权限口径见 §1.3-A 裁定**。
   - `MOVE_CHANS`（index.html:360）与 `assets/ui/{breathe,water,move,calendar,habit,health,money,task}.js` 的 UI 渠道数组/名称映射补齐三渠道（中文名：钉钉 / 飞书 / Server酱，与后端 `lb_notify_channels()` 一致）；`NOTIFY_SRC_CN`（notify.js:224）等历史/来源标签补中文名；帮助文案写明**钉钉/飞书自定义关键词填「明序」**（F1 已在正文尾附 `—— 明序`），加签不支持、建议关键词或 IP 白名单。
   - `push_diag.php` 只读适配为可选项（做则列交付 1；不做记遗留）。
   - 原则：新渠道默认全 off（F1 已定，不改用户旧勾选）；保存只走既有 `notify_prefs_save`（6 键）；**不改 F1 后端发送器/凭证/限流/选人逻辑**（权限拍板 A 除外，见 §1.3）。
3. **提醒口径修正 C2/C3/C4（任务说明定版）**
   - **C2 五道门**：`notifyPing`（`assets/ui/notify.js:633`；`index.html:5601` 包装）现在只判 `notifyBrowserChannelOn(remindKind(it))`（:595，仅板块 browser 渠道 + key 前缀猜板块 :5585）。补五道门：①全局总闸 `notifyRoute.global === false` → 全静默；②免打扰 `notifyInQuietNow(notifyRoute.quiet)` 命中 → 不弹；③板块开关（`board.on === false`；模块板块/实例按服务端 `notifyBoardOn`/`notifyMoveInstance` 语义）；④ move 实例 `on`；⑤实例 `channels` 与条目 `channels` 交集。`remindItems()`（index.html:4949）条目**直接带 `board` 与实例字段（如 `sport`/`channels`）**，不再靠 key 前缀猜板块（前缀逻辑可留兜底）；判定口径与后端 `lb_notify_effective_row()`（api/push.php:1709）一致（`on` 缺键=true、6 渠道、habit/task/debt/med/countdown 事件带 `channels` 时与板块取交集、空数组合法=全关）。`force` 验证推送是否不受门禁限制按裁定 E。
   - **C3 排除已取消 + 逾期语义（2026-12-13 已定版）**：`remindItems()` 里 `open` filter（index.html:4965，现只 `status !== 'done'`）补 `status !== 'cancelled'`（旧坐标 :4759）；重复任务改用 `taskHitsDay`；**逾期语义三句**：**a)** 逾期任务常驻今日待办主列表并红色催办，直到完成；**b)** 逾期后**只在逾期当天推一次**通知，之后静默；**c)** 月度重复任务**本期一直挂着，做完才生成下一条**。五处对齐：**`remindItems` / `api/schedule.php` / `taskHitsDay` / ICS（`buildICS` :12127 + `api/ics.php`）/ 今日待办**，逐处验证，不允许再各自为政。
   - **C4 重复任务**：`completeRecurringTask`（assets/ui/task.js:1847）复制下一条时补 `notify` / `notifyPlan` / `notifyTime` / 起止时间（以任务模型实际字段为准）/ 子任务 `subtasks` / 评论 `comments`；`uncompleteRecurringTask`（:1886）**保留下一条已被改动过的记录**（现状：下一条 `status==='done'` 直接 return，其余打墓碑——按「保留下一条已被改动过的记录」重定，方案交交付 1 裁定 G）。

### 0.2 本批不做（越界即打回）

- 不动 G（迁移机制、`db/schema.sql`、`db/migrations/`、`schema_migrations`）；不新增数据库表。
- 不改 F1 已交付的发送器/凭证读写/限流/选人/`tools/push_test.php`/`tools/push_tick.php`（权限拍板 A 允许动 `notify_secret_status` 鉴权一处，须获批后再改并同步其测试）。
- 不做 E3 跳过项：时钟卡、天气细化/TTL、编辑态视觉；不改 `assets/ui/today.css` 既有规则（新样式按 §1.3-C 落新文件）；不改 `assets/app.css`（预期零改动）。
- 不改通知中心主逻辑（`notifyCenterModal`/`notifyLog` 等）；抽屉只留历史位。
- 不 bump（阶段 4 全程不 bump，`?v=332`）、不出包、不推送、不部署；不写 `docs/LEDGER-阶段4.md`；不动 108 个未跟踪项；不引入外部库/CDN；不发外部网络请求（`notify_secret_test` 由管理员手动按钮触发除外）。

### 0.3 风险与收益

- 收益：12 个页面入口同源、用户可就地改本板块订阅；新三渠道在矩阵/凭证/门禁全接线；「关了还弹、该弹不弹」与重复任务丢通知根治。
- 风险一：**12 入口是静默腐化点**（任务说明原话）→ 入口遍历断言 + 上下文断言 + 移动端可用。
- 风险二：**样式落点**：新样式落 `assets/ui/notify.css`（新建；任务说明口径）；三处同步 `<link>`（建议 today.css 之后、theme-v2.css 之前）/SW ASSETS/`make_release.FIXED` + `check_shell`；硬编码色值 0（严格口径）、暗色复用 token、`prefers-reduced-motion` 与 `pointer:coarse` 补全；不得改 `app.css`/`today.css`；如需压过 theme-v2 既有规则，限定 `.nr-*` 新命名空间、不写广域 `!important`。
- 风险三：**C2 五道门与服务端不一致** → 与服务端 `lb_notify_effective_row()` 同 fixture 对照（PHP + 前端各自断言）。
- 风险四：**C3 五处各自为政** → 一份语义表（逾期定义/去重键/日期边界）+ 五处逐处断言；`api/schedule.php` 有「逾期不按点提醒」现状（:181），按新口径改；ICS `:446–448` 现状「逾期单次跳过」同样按新口径核对。
- 风险五：**权限**：`notify_secret_status/save/test` 均为 `lb_admin()`（F1 §8）；矩阵页/抽屉对所有登录用户显示新渠道可用性——**见 §1.3-A 拍板**，不得未批先放宽。
- 风险六：**测试面连锁**：F2 会真正改 UI DOM（新增列/入口/抽屉）与任务语义（C3/C4）。通知面既有 py（`verify-notify-route/center/toast`、`verify-push-ui/lock`、`verify-countdown-notify`、`verify-habit-notify`、`verify-move-chan-v177`、`verify-move-freq-notify-v178`、`verify-breathe-page`、`verify-mobile-nav` 等）与任务面（`verify-task-drawer` 等）可能变红；有意变更的旧断言更新时**必须同时新增断言、不删原用例**，逐条在交付 3 说明。
- 风险七：**浏览器通知测试**：Playwright 下要 stub `Notification` / `ServiceWorkerRegistration.prototype.showNotification` 或导出纯函数测试钩子（`window.__lbNotify` 之类），交付 1 说明方案；假时钟坑照旧（`clock.install()` 下 `wait_for_function`/`setTimeout` 不推进，别用「等条件」硬替代）。

---

## 1. 交付 1（先做，停一次等我批）

**不要写产品代码。** 交付 1 只交下面四块，然后**停下等批**：

### 1.1 范围与风险表

逐块列：文件 / 函数或常量（实测行）/ 预计改动量 / 风险等级 / 回退方式。至少覆盖：`index.html`（12 入口、C2/C3 相关函数、数组常量）、`assets/ui/notify.js`（抽屉/矩阵/门禁/凭证卡/标签）、新建 `assets/ui/notify.css`、`assets/ui/task.js`（C4）、`assets/domain/domain.js`（taskHitsDay 若需动）、`api/schedule.php`、`api/ics.php`、`api.php`（仅当 A 获批放宽 `notify_secret_status`）、`api/push.php`（预期不动）、`tools/push_diag.php`（可选）、`service-worker.js`、`tools/make_release.py`、e2e 测试/mock、文档。

### 1.2 前置探测（必须给命令与输出，不接受口述）

1. **现状重核**：逐条 `grep -n` 核 §4 行号；`git log -1` 记开工 HEAD 与工作区状态；`--quick` / `--full` 基线。
2. **12 入口落点图**：11 板块 → 实际页面/view → 现有挂载节点（选择器 + 行号）→ 推荐入口位；逐板块给：
   - `med`（viewMeds）/`water`（viewWater）/`move`（viewMove）/`breathe`（viewBreathe）/`quit`（viewQuit）/`task`（viewBoard）/`habit`（viewHabits）/`countdown`（viewCountdown）/`debt`（viewMoney）/`notice`（自定义提醒——现在哪个页面承载？）/`report`（每日小结——`config` 页哪块？）+ 今日页（`viewToday`）。
   - 无独立页面的板块（如 notice/report）落点必须给方案（放其所属页/合并到今日或 config/或允许入口在顶栏全局 + board 上下文由 view 映射）；每个入口给「稳定壳层」位置与为什么不会被 `.tl-grid`/`.today-cell` 包裹或 `todayEditMode` 禁用（E3 提示）。
   - 与现有入口共存：`.st-right` 的 `shell-remind`（:65）、今日 hero `.hero-nc-btn`、各模块弹窗里的通知勾选（`notifyGuardChannelsIn` :793 / `notifyWatchChannelGuards` :834 / `saveModuleNotifyChannels` :676 / `MOVE_CHANS`）、`NOTIFY_BOARDS` 的 `entry:'route'|'dual'` 字段是否仍有效——哪些保留、哪些被抽屉取代、哪些并列。
3. **抽屉方案**：复用哪个弹层（`openModal`/`.modal-card`/气泡/`notifyCenterModal` :517 结构/其它）；DOM 与类名命名空间（建议 `.nr-drawer` + `.nrd-*`，不冲撞 `.nr-*` 现有路由页样式）；打开/关闭/ESC/遮罩/焦点返回；移动端（≤560px）形态；打开时取数顺序（`notifyRoute === undefined` → `notifyRouteLoad()`；凭证状态管理员/普通用户各自怎么取）；失败/加载中文占位；**是否发外部请求=0**。
4. **凭证与矩阵数据流**：`notifyRouteLoad`（:874）响应字段清单（api.php:1155 返回的 `ok/kinds/channels/prefs/quiet/report/boards/quietCfg/templates/global` 实测）；凭证状态调用方（抽屉/矩阵/配置页）与 403 降级；矩阵 6 列渲染路径（`notifyRouteBoardsHtml` :1080、`NOTIFY_CHANNELS` :207、`notifyRowChannels` :1439、`notifyRowState` :1454）与保存（`notifyRouteSaveCore` :1858）；`notifyChannelState/Ready/BoardGate` 输入输出现状。
5. **C2 五道门现状逐行**：`notifyPing` :633、`notifyBrowserChannelOn` :595、`notifyBrowserTpl` :602、`notifyBoardGate` :726、`notifyInQuietNow` :1428、`notifyMoveInstance` :686、`remindItems()` :4949–5111 全量条目类型（key 前缀 / 现有字段 text/view/… 逐类列）、`remindKind` :5585、`notifyBoardOn` :1062。对照服务端 `lb_notify_effective_row()`（push.php:1709–1744）给差异表：缺哪道门、现由谁承担、浏览器通道怎么补、`remindItems` 各条目要补哪些字段。
6. **C3/C4 五处现状**：
   - `remindItems()` 待办段（:4963–4976）与 `todayTodoItems()`（:5128）逾期/重复语义现状；`taskHitsDay`（assets/domain/domain.js:33–43）；`api/schedule.php` 待办段（:169–195，含 :181「逾期不按点提醒」）与早报（:778–833）；`api/ics.php`（:418/:430/:446–448）；`buildICS`（index.html:12127）对逾期/重复/已取消的过滤。五处现状列成一张表 + 目标「已定版三句」逐处差。
   - `completeRecurringTask`（assets/ui/task.js:1847–1885）与任务模型字段全清单（`notify/notifyPlan/notifyTime/startTime/endTime?/subtasks/comments/…`，字段名以 `assets/ui/task.js` 保存逻辑 :1747–1801 与 `normalizeState` 为准）：现在复制哪些、缺哪些、哪些不该复制；`uncompleteRecurringTask`（:1886–1905）现状与「保留下一条已被改动过的记录」的可行性。
   - 受影响旧测试清单（PHP 单测 `test-schedule.php`/`test-ics.php`/`test-habit-notify.php`/`test-push-tick.php` 对逾期/重复/cancelled 的断言；py `verify-task-*`、`verify-countdown-notify` 等）。
7. **e2e 影响面与计数**：预计必改/新增脚本（通知面 + 任务面 + 入口遍历 + 五道门 + C3/C4）与断言数；`--quick` 是否加新 PHP 单测（预期 19 → 19+N）；`--full` 期望 **134 + 新增脚本数**；mock 需要的 `notify_secret_status/save/test` 路由与响应形状（注意 admin 权限）。
8. **截图/预览方案**：F2 是 UI 改版（抽屉 + 12 入口 + 矩阵 6 列），按用户硬约定**必须出「前后对比网页」**：before 用开工 HEAD（`49d1012` 之后首个提交即代码基线，记进交付 3）与终态、同一版取证脚本拍；状态矩阵至少含明/暗 × 抽屉关/开 × 桌面(1440)/移动(390) + 矩阵 6 列 + 今日页入口（默认/自定义布局）；输出 `e2e/shots/f2/before|after/`（不入库）+ 根目录 `_preview-阶段4-F2-通知抽屉-2026-12-16.html`（单文件离线自包含、零外链，沿用 E3 预览页做法，gitignore）。
9. **外部依赖 / 真机面**：无新外部请求；`notify_secret_test` 在 UI 上仅管理员可触发（若 A 放宽 status 仅只读）；三渠道真发已由 F1 留待陛下现场执行（不阻塞 F2）。

### 1.3 需要裁定的取舍（**必须提出，不要自己拍**）

每条给「选项 + 你的建议 + 理由 + 代价」：

- **A 普通用户读新渠道可用状态（跨批权限问题，必答）**：F1 把 `notify_secret_status` 定为 `lb_admin()`，但矩阵页/抽屉对**所有登录用户**都要显示三新渠道「可用/未配置」。选项：①（建议）`notify_secret_status` 放宽为 `lb_auth()`（GET 只读、只回布尔，无秘密），`save`/`test` 保持 `lb_admin()`；②把三渠道布尔并入 `notify_prefs` 响应（`channel_status` 之类，保持 status 全 admin）；③保持 admin-only，普通用户矩阵把新渠道显示为「不可用/灰」且不展示状态。选哪条都要给 F1 测试（`test-notify-secret.php` 的权限断言）怎么改、F2 新增断言、以及安全论证（无片段/长度/哈希）。
- **B 抽屉形态与 12 入口挂载**：抽屉复用哪个弹层组件（与 `notifyCenterModal` / 任务抽屉 / 气泡确认的关系）；入口统一形态（一个全局 `data-act` + `data-board`？顶栏 `.st-right` 放一个全局按钮再按 view 映射 board？还是每页一个锚点共享同一 handler？）；今日页入口放 `.today-layout-bar` 同级还是 `.st-right`；`notice`/`report` 无独立页时的落点；移动端与底部 4-tab/更多抽屉的冲突；与 `.hero-nc-btn`（通知中心）并存还是合并（**必须保住 `shell-remind` 入口与通知中心**）；抽屉打开时是否隐藏/关闭编辑态（与 `todayEditMode` 互斥）。
- **C 样式落点与资源同步**：新建 `assets/ui/notify.css`（推荐，按任务说明）；`<link>` 位置（建议 `today.css` 之后、`theme-v2.css` 之前）；`SW ASSETS`（当前 30 项）、`make_release.FIXED`（当前 34 项）、`check_shell` 预期数字变化；严格口径（硬编码色值 0、无 `prefers-color-scheme`、含 `prefers-reduced-motion` 与 `pointer:coarse`、命名空间 `.nr-*`/`.nrd-*` 不碰旧类）；是否要动 `today.css`/`app.css`（预期 0 改动）；若确需覆盖 theme-v2 既有规则怎么写（限定新类）。
- **D 凭证卡 UI 与交互**：三渠道卡片布局（名称/状态点/输入框/保存/清除/测试/帮助文案）；输入框类型（`type="password"` 还是 text？只写不回显、保存后清空输入、placeholder「已配置」）；清除是否二次确认（用既有气泡确认 `openConfirmPop` 还是抽屉内联确认）；测试按钮 loading/成功/失败（HTTP 502 中文脱敏文案直接展示）；`lb_secret_ready=false` 时卡片状态；保存成功后的刷新；关键词「明序」提示与 IP 白名单说明位置；管理员/非管理员两种呈现（接 A）。
- **E C2 五道门实现与单一真源**：前端判定放哪（notify.js 内部函数 + 可测导出；是否建 `notifyEffectiveFor(it)` 镜像服务端）；判定顺序（总闸→免打扰→板块/实例 on→channels 交集）；`remindItems` 各条目的 `board`/实例字段回填清单；`notifyBrowserTpl` 用 `it.board` 取代 `remindKind(it)` 后旧前缀兜底是否保留；`force` 验证推送是否豁免门禁（现注释：force 不受渠道开关限制）；`notifyPing` 里 `notifyRoute === undefined` 先 `notifyRouteLoad()` 的行为保持。
- **F C3 逾期语义五处落地**：五处分别改什么、由谁提供单一谓词（`domain.js` 加函数？还是各自实现 + 对照测试）；「逾期后只在逾期当天推一次」的判定与去重键（`task-<id>` 现有 `notifySentKeys` 按 key 去重——是否需要带日期键）；「逾期任务常驻今日待办主列表并红色催办」在哪渲染（`todayTodoItems` 已有逾期 pri=2；今日待办主列表渲染处与样式落点——`notify.css` 还是今日任务区）；「月度重复本期挂着、做完才生成下一条」与 `taskHitsDay`/`completeRecurringTask`/schedule/ICS 的现状差；`api/schedule.php` 逾期段与 `api/ics.php` :446–448 处置；对既有测试的影响。
- **G C4 复制字段清单**：`completeRecurringTask` 逐字段「复制/不复制」表（依据任务模型）；`uncompleteRecurringTask` 对「下一条已被改动过」的判定（哪些字段算改动：`updatedAt !== createdAt`？子任务/评论/完成状态？）与保留下来的实现；是否复制 `notify` 类字段后需同步 `notifyPlan` 的 `channels` 合法性；测试断言清单。
- **H 拆笔计划与测试**：建议 6–8 笔（示例：① `notify.css` + 抽屉骨架 + 三处同步；② 12 入口 + 遍历测试；③ 矩阵 6 列 + 渠道状态 + 凭证卡 + 权限 A；④ C2 五道门；⑤ C3 逾期语义五处；⑥ C4 重复任务；⑦ 测试/mock 更新与新增；⑧ 文档 + 预览）；每笔可独立回退、每笔后 `--quick` 绿；新 PHP 单测是否进 quick（预期 19 → 19+N）；`--full` 期望 134 + 新增脚本数；与提示词/任务说明不符处逐条列（已知：任务说明写 `--full` 120 绿是旧数，现基线 134；`--module notify` 只跑 7 个 py 不含 PHP 单测与 UI 新面；`docs/PROMPT-阶段4-统筹接手-4.md` 快照旧；F1 交付 3 的 F2 建议逐条核；旧 `index.html:4759` 现为 :4965 等）。

### 1.4 交付 1 附：判据与造错草案

把 §2.1 判据与 §2.2 造错细化成可执行脚本清单（脚本名 / 断言点 / 是否进 `--quick` / 预计耗时），供我批。

---

## 2. 交付 2（批完才动）

### 2.1 判据（逐条给脚本输出，不接受口述；贴汇总行附解释器完整路径）

| # | 判据 | 口径 |
|---|---|---|
| 1 | **12 入口遍历** | 登录态：11 板块页 + 今日页逐页打开（可复用 `goView`/`data-nav` 导航），每页对应入口存在且可见、点击打开抽屉且抽屉当前板块=该页 board；未登录（landing）0 个入口；移动端 390/375 无溢出、可点命中区 ≥40px（`pointer:coarse`）；今日页在 `todayLayout` 自定义 size/span（`.tl-grid`+`.today-cell` 包裹）与 `todayEditMode` 下入口仍可用/不被禁用；不改 TODAY_CARDS 8 卡/rule 槽位 |
| 2 | **抽屉功能** | 打开/关闭/ESC/遮罩/焦点返回；显示全局总闸（关时文案「全站静默」）；免打扰快捷可切换；当前板块 6 渠道勾选正确回显（矩阵数据）；抽屉内改勾选 → 真实 POST `notify_prefs_save`（mock 计数）→ `notifyRoute.boards` 更新 → 矩阵页刷新后反映一致；总闸/免打扰快捷同；切换板块入口打开抽屉时上下文随之切换；历史位容器存在但不请求 `notifyLog`；无 JS 异常 |
| 3 | **凭证卡（管理员/非管理员按 A）** | 管理员：输入框只写不回显（保存后 DOM/响应均无明文；placeholder 已配置/未配置 正确）、保存走 `notify_secret_save`（请求体 `{channel,value}` 断言，响应只回布尔）、清除走 `clear:true` 后状态变未配置、测试走 `notify_secret_test` 成功/失败（502 中文脱敏原因直显）、`ready=false` 显示不可用；非管理员：按裁定 A 呈现（无编辑权/无 403 报错）；静态断言页面无凭证明文/片段 |
| 4 | **矩阵 6 列 + 渠道状态** | 表头 6 渠道中文名与顺序 `企业微信/邮件/浏览器/钉钉/飞书/Server酱`；11 板块 × 6 勾选；新 3 渠道默认未勾（老数据缺键 false）；`notifyChannelState/Ready` 对新渠道按 `usable` 显示（已配置可用/未配置提示，两种状态都测）；保存往返 6 键不丢；旧 3 渠道显示/行为回归不变；明暗两态可读（对比度抽检） |
| 5 | **三新渠道 UI 面** | `MOVE_CHANS` 与 `breathe/water/move/calendar/habit/health/money/task` 的 UI 渠道列表含钉钉/飞书/Server酱中文名且勾选保存走原有路径；`NOTIFY_SRC_CN`/历史来源标签中文名；矩阵/抽屉帮助文案含「告警关键词填 明序」；`notifyGuardChannelsIn`/守卫对三新渠道生效（取消勾选弹告知/阻止，按现有语义）；后端发送器未改（`git diff` 断言或单测照过） |
| 6 | **C2 五道门** | 纯函数/驱动 `notifyPing`（stub Notification / `showNotification`）：构造各来源 `remindItems` 条目（med/task/habit/water/move/breathe/notice/countdown 等）逐一验证 ①总闸关→0 弹；②免打扰命中→0 弹（边界 start/end）；③板块 `on=false`→0；④move 实例 `on=false`→0；⑤实例 `channels`/条目 `channels` 无 browser→0（空数组=全关）；⑥全开→弹且 title/body 模板、点击 `data.view` 正确；⑦`force` 行为按裁定 E；与服务端 `lb_notify_effective_row()` 同 fixture 对照表一致（PHP 单测 + JS 断言）；`remindKind` 不再作为唯一板块来源 |
| 7 | **C3 逾期语义** | a) 逾期任务常驻今日待办主列表 + 红色催办标识直到完成（完成即消失）；b) 逾期通知只在逾期当天推一次（同日刷新/多次调用不重推；次日不再推）；c) 月度重复任务本期挂着、做完才生成下一条；已取消待办不出现在 `remindItems`/今日提醒/今日待办（`status !== 'cancelled'` 生效）；重复任务 `remindItems` 用 `taskHitsDay`；五处（`remindItems`/`api/schedule.php`/`taskHitsDay`/ICS 前端+`api/ics.php`/今日待办）对同一 fixture 输出一致（逐处断言 + 对照表） |
| 8 | **C4 重复任务** | 完成月度重复 → 下一条逐字段断言复制了 `notify`/`notifyPlan`/`notifyTime`/起止时间/子任务/评论（按裁定 G 清单）；不复制字段断言未复制；取消完成时「下一条已被改动过」被保留（按裁定 G 行为断言）；旧断言（`verify-task-*`/`test-*` 中相关项）有意变更逐条列 + 新增 |
| 9 | **回归 / 零污染** | 既有通知面 py（`verify-notify-route` / `verify-notify-center` / `verify-notify-toast` / `verify-push-ui` / `verify-push-lock` / `verify-countdown-notify` / `verify-habit-notify` / `verify-move-chan-v177` / `verify-move-freq-notify-v178` / `verify-breathe-page` / `verify-mobile-nav` 等）全绿；任务面 `verify-task-*` 全绿（有意改断言逐条列）；F1 四个新单测与 `test-notify-prefs` 照过；`app.css`/`today.css`/`theme-v2.css` md5 未变（或 theme-v2 逐条列）；`api/push.php` 零改动（除非 A 获批）；`check_shell` / `node _check_script.mjs` / `check-doc-anchors` 全过；`--quick` **19 + N** 绿；`--full --jobs 1` 终态 **134 + 新增脚本数** 绿 / 0 红 / 0 已知腐化，退出码 0（避开 23:45–次日 00:29；若落窗，唯一红 `verify-task-drawer` 窗外复跑 59/0 如实写）；贴汇总行 + 解释器完整路径 + 日志目录 |
| 10 | **文档 + 预览** | `docs/CHANGE-MAP.md`：通知/任务相关条目 + F2 日志行 + 测试清单；`docs/BACKEND.md` 若涉及；`gen_ai_context.py` 规则（行数变动 >500 才跑）；锚点通过；**前后对比预览页** `_preview-阶段4-F2-通知抽屉-2026-12-16.html` 单文件离线自包含（before/after 明暗 × 抽屉闭/开 × 桌面/移动 + 矩阵 6 列 + 今日入口；改动清单/动效/token 表），截图存 `e2e/shots/f2/`（不入库） |

### 2.2 造错必报（只跑绿不算验过）

至少四组（建议五组）。**造错 → 确认对应判据变红（给输出）→ 复原 → 复跑绿**；造错样本先自证「能红」；不许改产品去消测试红：

- **A（入口漏/上下文错）**：删掉某页入口或把某页 `data-board` 写错 → 判据 1 入口遍历必红。
- **B（五道门失效）**：`notifyPing` 去掉总闸 / 免打扰 / 实例门之一 → 判据 6 必红（总闸关仍弹等）。
- **C（C3 失效）**：`remindItems` 去掉 `cancelled` 过滤，或逾期当天判断失效（次日仍推/当天不推）→ 判据 7 必红。
- **D（C4 字段漏）**：`completeRecurringTask` 少复制 `notifyPlan` 或 `notifyTime` → 判据 8 必红。
- **E（凭证泄露/矩阵丢键）**：凭证卡片把明文回填进 DOM（或错误响应回显），或矩阵保存丢新键 → 判据 3/4 必红。
- 可选 **F（抽屉不落库）**：抽屉勾选只改内存不调 `notify_prefs_save` → 判据 2 必红。

### 2.3 测试纪律

- **不改产品让测试变绿**；有意行为变更时允许改测试，但必须**同时新增**断言、**不许删原用例**；本批会动的旧断言（通知面 12+ mock 三渠道→6、矩阵 3 列→6、任务面 C3/C4 相关、`verify-mobile-nav` 入口数等）逐条在交付 3 说明原因 + 新增了哪条。
- 新增测试前缀 `verify-` / `test-` / `regression-` 才进 `--full`；新 PHP 单测若要进 `--quick` 必须改 `tools/run_e2e.py` 的 GROUPS 并说明；`shot-*` 不进闸门。
- **跑 Python 一律写完整路径** `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP 用 `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`（需 `pdo_sqlite sqlite3` 等扩展；**禁止裸 `python`**）。
- 不改 `docs/LEDGER-阶段4.md`；不把任何真实凭证/URL/口令写进测试、日志、文档；测试用占位符。
- 浏览器通知/弹层测试：stub 而非真发；固定等待与假时钟坑照旧；长弹窗里 Playwright `click` 失效时用 `requestSubmit()`（先例在案）。

---

## 3. 交付 3（十项回报 + 全量）

1. **终态数字**（贴汇总行必须附解释器完整路径）：`--full --jobs 1` 与 `--quick` 的绿/黄/红/已知腐化/用时/退出码；`check_shell` / `_check_script` / `check-doc-anchors`；日志目录名。
2. **规模**：`git diff --stat <开工前 HEAD>..HEAD`（**基线 SHA 不要从本文件抄**；开工 `git log -1` 记下并写进交付）；逐文件行数变化（`index.html`、`notify.js`、`notify.css`、`task.js`、`domain.js`、`schedule.php`、`ics.php`、`api.php`（若 A）、测试）。
3. **判据实测**：§2.1 十条逐条数字与命令。
4. **造错**：≥4 组「造错 → 红 → 复原 → 绿」证据。
5. **落地清单**：12 入口表（页 → board → 选择器 → 上下文属性）；抽屉分区与数据流；凭证卡交互；矩阵 6 列与状态来源；C2 五道门判定顺序与 `remindItems` 字段表；C3 五处改前/改后口径表；C4 复制/保留清单；新增/改动测试清单与断言数；新增 CSS 类名清单（旧 CSS 无碰撞）。
6. **预览与截图**：预览页路径/大小/帧数/自包含断言；before/after 截图目录；与开工基线对比结论（哪些有意变化、哪些应零差异）。
7. **文档改动**：`docs/CHANGE-MAP.md` 条目与行号 + F2 日志行 + 测试清单；其它文档；`gen_ai_context` 是否跑。
8. **未解决项 / 遗留**：新增遗留单列；既有遗留照记（三渠道真发待陛下、E3 跳过三项、通知中心 701–1100px 无入口、39 条 CSS 阻塞等）。
9. **与提示词不符处**（含交付 1 之后新发现的）。
10. **提交号**（按笔列出）+ `git status --porcelain --untracked-files=no` 空输出 + 未跟踪仍 108；给 G 的建议（迁移基线/增量方案、与 F1/F2 的接口边界）。

---

## 4. 事实核对（统筹 2026-12-16 16:00 实测 · 动手前重新 `grep -n`）

### 4.1 现状坐标

| 项 | 值（快照） |
|---|---|
| HEAD | `49d1012`（12-16 15:46，F1 结项裁定入库）——**以 `git log -1` 为准**（随后统筹会提交 F2 提示词与流水） |
| 版本 | 本地/线上 v332；**阶段 4 全程不 bump**（`?v=332`） |
| 行数 | `index.html` **14,835** · `assets/ui/notify.js` **2,099** · `assets/ui/task.js` **2,046** · `assets/domain/domain.js` **244** · `api/push.php` **2,397** · `api.php` **1,736** · `api/schedule.php` **1,189** · `api/ics.php` **862** · `assets/ui/today.css` 342 · `assets/ui/today.js` 775 · `assets/app.css` 4,616 · `assets/theme-v2.css` 2,238 · `assets/ui/task.css` 311 |
| 资源现状 | `<link>` 顺序：`app.css?v=332` :45 → `ui/task.css?v=332` :48 → `ui/today.css?v=332` :50 → `theme-v2.css?v=332` :53；**尚无 `assets/ui/notify.css`**；SW ASSETS 30 项；发布清单 FIXED 34 项；`assets/ui/*.js` 13 个 |
| 测试基线 | `--quick` **19 绿**（15 个 PHP 单测含 F1 新增 4 个 + `verify-api-http` + `verify-ics-subscribe` + 文档/脚本检查）；`--full --jobs 1` **134 脚本 = 134 绿 / 0 红 / 0 已知腐化**（4,129.5s，日志 `e2e-logs/20261216-142310`）；`e2e/*.py` 188；`e2e/test-*.php` 16；`verify-task-drawer` 时段假红窗每日 23:45–次日 00:29 |
| 凭证/真发 | `.env.local` 仅 `LB_PWD`；三渠道真发待陛下现场执行（F1 遗留，非 F2 阻塞） |
| 解释器 | Python `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`；PHP `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe` |

### 4.2 关键锚点（快照）

**前端 `index.html`（14,835 行）**
- 顶栏：`.st-right` :62（内含 `data-act="shell-remind"` :65；动作处理器 :14134）；今日 hero 通知中心按钮来自 `heroNotifyEntryHtml`（notify.js:420；index 包装 :5490 / 刷新 :5494）。
- 今日页：`todayEditMode` :1727；`today-grid` 类拼接 :6824（`tl-grid`/`is-editing`/`is-entering`）；编辑动作 :12971/:13002–13008；离开 today 退出编辑态 :10457/:14477；**`.today-layout-bar` 渲染在 `.today-col` 顶部**（CSS `today.css:14`）；E1/E2 口径：默认零 `.tl-grid`/零 `.today-cell`。
- 渠道常量（F1 已扩 6）：`MOVE_CHANS` :360（**UI，F2 补**）；`CHS` :895；`CH`/`CH2` :1044/:1074/:1113；`HABIT_NOTIFY_CHANNELS` :8177；`NOTIFY_BOARD_FALLBACK` :8785–8797；`NOTIFY_CHAN_CN` :8830。
- 提醒/待办：`todayVisible` :4189；`remindItems()` :4949–5111（**`open` filter :4965 只 `status !== 'done'`**；重复任务提醒 :4963–4976；自定义提醒段 :5063 起）；`todayTodoItems()` :5128–? （已排除 cancelled :5154；逾期仅单次 pri 2 :5167–5173 附近）；`remindKind` :5585；`notifyBrowserChannelOn` :5597；`notifyPing` :5601；`notifyChannelState` :8833 / `notifyChannelReady` :8836 / `notifyBoardGate` :8839 / `notifyInQuietNow` :9501；`taskHitsDay` 包装 :7072；`buildICS` :12127。
- 视图/导航：`NOTIFY_BOARDS` :9391–9403（11 板块，含 `entry:'route'|'dual'` 字段）；`notifyRouteLoad` 包装 :9458；`viewNotifyRoute` :9565；`notifyRouteSave` :9570；`notifyRouteRefreshPlan` :9578；`VIEWS` :9816（`notifyroute: viewNotifyRoute`）；`NAV` :9817–9839+（`notifyroute` :9838）。
- 重复任务：`completeRecurringTask` 包装 :12512 / `uncompleteRecurringTask` 包装 :12514；调用点 :13172/:13177/:13208/:13209/:13424/:13431。

**`assets/ui/notify.js`（2,099 行）**
- 常量：`NOTIFY_CHANNELS` :207（**UI 列仍 3 项**）；`NOTIFY_TPL_SCENES` :209；`NOTIFY_HIST_STATUS` :216；`NOTIFY_HIST_CHIP` :220；`NOTIFY_SRC_CN` :224；`NOTIFY_KIND_CN` :230。
- 通知中心：`heroNotifyEntryHtml` :420；`notifyCenterItemHtml` :434；`notifyCenterHtml` :453；`notifyCenterRefresh` :510；`notifyCenterModal` :517。
- 门禁/状态：`notifyBrowserChannelOn` :595（只读 `boards[kind].channels.browser !== false`）；`notifyBrowserTpl` :602；`notifyPing` :633（仅 `notifyBrowserChannelOn(remindKind(i))`）；`notifyBoardChannels` :668；`saveModuleNotifyChannels` :676；`notifyMoveInstance` :686；`notifyChannelState` :693；`notifyChannelReady` :719；`notifyBoardGate` :726；`notifyGateToast` :747；`notifyChannelBoardOf` :753；`notifyUncheck` :767；`notifyChanWarnNote` :773；`notifyGuardChannelsIn` :793；`notifyWatchChannelGuards` :834；`notifyItemsUsingChannel` :852；`notifyBoardName` :867。
- 路由页：`notifyRouteLoad` :874；`notifyHistoryLoad` :915；`notifyRoutePanel` :1026；`notifyRouteGlobalHtml` :1032；`notifyBoardOn` :1062；`notifyChannelAllOn` :1069；`notifyRouteBoardsHtml` :1080（`NOTIFY_CHANNELS.map` :1085/:1111/:1121）；`notifyRouteTplUserBodyHtml` :1141；`notifyRouteTplHtml` :1233；`notifyInQuietNow` :1428；`notifyRowChannels` :1439；`notifyRowState` :1454；`viewNotifyRoute` :1829；`notifyRouteSaveCore` :1858；`notifyRouteSave` :1889。
- 域注入：`index.html` :1688 `LB.ui.breathe.init(host)`（water 同块；host 含 `get notifyRoute()`）、:1691 `LB.ui.today.init(...)`、:9451 `LB.ui.notify.init(host)`（:9409 起 host 对象：`remindItems`/`remindKind`/`openModal`/`openConfirmPop`/`NOTIFY_*` 常量 + `get/set notifyRoute`、`notifyPlan`、`pushCfg`、`mailCfg` 等）；`assets/ui/notify.js` `init(host)` :143。

**后端 `api.php`（1,736 行）**
- `notify_secret_status` :907（GET + `lb_admin()`）；`notify_secret_save` :920（POST + `lb_admin()` + `lb_require_csrf()`，`lb_notify_secret_apply`）；`notify_secret_test` :941（POST + `lb_admin()` + CSRF，`lb_notify_dispatch`，不写 push_log/push_sent）；`site_mail_*` 管理员门禁先例 :977–1072（`site_mail_test` :1058）；`notify_prefs` :1155（返回 `ok/kinds/channels`（5 项 :1164）`/prefs/quiet/report/boards/quietCfg/templates/global`）；`notify_prefs_save` :1178。

**后端 `api/push.php`（2,397 行）**
- `lb_notify_channel_ids()` :272（仅新 3 渠道 `dingtalk/feishu/scmax`）；`lb_notify_channels()` :1152（5 项 `wecom/mail/dingtalk/feishu/scmax`）；`lb_notify_boards()` :1183（11×6 新键全 false）；`lb_notify_boards_load` :1211；`lb_notify_boards_save` :1285；`lb_notify_board_of` :1668；`lb_notify_instances_norm` :1684（旧 3 键缺键=true / 新 3 键缺键=false）；`lb_notify_effective_row` :1709（6 渠道交集；habit/task/debt/med/countdown 事件 `channels` 交集、空数组=全关）；`lb_push_tick_run` :1987。

**任务/排程/ICS**
- `assets/domain/domain.js` :33–43 `taskHitsDay`（:34 已排除 done/cancelled；monthly 按 `repeatDay` 命中、`ds >= due`）。
- `assets/ui/task.js`：`completeRecurringTask` :1847–1885（现复制 title/note/tag/priority/repeat*/due/createdAt/updatedAt 等，**未复制 notify/notifyPlan/notifyTime/起止时间/子任务/评论**）；`uncompleteRecurringTask` :1886–1905；保存字段 :1747–1801（`notifyPlan` :1796、`notifyTime` :1801、`subtasks` :1776）；`notify` 展示 :555；`notifyPlan.channels` :1016/:1286。
- `api/schedule.php`（1,189）：待办提醒段 :169–195（:175 跳过 done/cancelled；**:181 注释「只提醒今天到的，逾期的不按点提醒」**）；早报 :778–833（:814 跳过 cancelled，:820 `$overdue` 计数）。
- `api/ics.php`（862）：:418 排除 done/cancelled；:430 repeat monthly；:446–448 逾期单次 `continue`（「逾期的交给页内提醒」）。

**既有测试面（行数快照）**：`verify-notify-route.py` 746（mock `BOARDS` :57–68 **F1 已扩为 6 键**；渠道标签等其余 mock 处由交付 1 `grep -n` 重核）/ `verify-notify-center.py` 472 / `verify-notify-toast.py` 200 / `verify-push-ui.py` 299 / `verify-push-lock.py` 210 / `verify-countdown-notify.py` 191 / `verify-habit-notify.py` 80 / `verify-move-chan-v177.py` 326 / `verify-move-freq-notify-v178.py` 386 / `verify-breathe-page.py` 583 / `verify-mobile-nav.py` 186 / `verify-task-drawer.py` 403；PHP 单测 `test-schedule.php` / `test-ics.php` / `test-habit-notify.php` 602 / `test-notify-prefs.php` 418 / `test-notify-newch.php` 224 / `test-notify-send.php` 296 / `test-notify-secret.php` 239 / `test-notify-tick-newch.php` 390。

### 4.3 既有约定/雷区（本批相关）

- 永久约束：一切通知并入通知路由（kind+source → 11 板块 × 6 渠道矩阵/免打扰/模板/总闸），禁止绕过直发；新渠道默认全 off。
- E1/E2/E3 口径：`todayLayout` 四键 `{hidden, order, size, span}`；默认空配置零 `.tl-grid`/零 `.today-cell`；`todayEditMode` 与 `cardSortMode` 互斥、切走 today 退出；TODAY_CARDS 8 条（7 card + rule deco）；E3 只新增 `.today-grid.is-entering`（无 DOM 结构改动）、视图/日期指纹变量不入 state；F2 入口必须挂稳定壳层。
- F1 契约：`notify_secret_status` → `{ok, ready, channels:{dingtalk:{configured,usable}, feishu:{…}, scmax:{…}}}`；`notify_secret_save` `{channel, value?, clear?}`（value 与 clear 同传 400）；`notify_secret_test` `{channel}` → 200 `{ok, channel, target(脱敏)}` / 失败 502 中文脱敏；三 action 现均 `lb_admin()`；`—— 明序` 标记仅在正文尾；`lb_notify_boards()` 6 键顺序 `wecom, mail, browser, dingtalk, feishu, scmax`。
- 用户硬偏好：界面文字一律中文；新建类按钮蓝 `--action`、保存/确认/删除/重置/退出红 `.btn.primary`；**每个页面 P2 改版必须出「前后对比网页」**；不做预览稿直接落地（先交付 1 停批）。
- 提交一律 `git add <具体文件>`；不用 `-A`/`.`；不改 `docs/LEDGER-阶段4.md`。
- 全程不 bump；不出包/不推送/不部署；不动 108 未跟踪项；凭证不写进仓库/日志/测试/文档（测试用占位符）。
- 测试纪律：`verify-task-drawer` 时段假红窗每日 23:45–次日 00:29；假时钟坑；`--full` 日志轮转被 safe-delete 护栏拦时退出码 1 非测试红；`--full` 期望 = 134 + 新增脚本数。

---

## 5. 红线（本批相关）

1. 不整读 `index.html`（14,835 行）/ `notify.js`（2,099 行）/ `push.php`（2,397 行）——用 `grep -n` / `Read(offset=)` 定点取。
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
13. **未批先动 = 越界**：交付 1 未放行前不写产品代码；A–H 裁定未回不擅自放宽权限/改 `notify_secret_status`。

---

## 6. 雷区

| 雷 | 对策 |
|---|---|
| 可用内存 <1.8 GB 时并行出假红 | 必须 `--jobs 1`；慢 ≠ 红，判据是红项数 + 退出码 |
| `verify-task-drawer` 假红窗 | 每日 23:45–次日 00:29；验收避开，窗外复跑 59/0 |
| 新测试不进闸门 = 没写 | `verify-` / `test-` / `regression-` 前缀才进 `--full`；新 PHP 单测进 `--quick` 需改 `run_e2e.py` GROUPS |
| 假时钟：`pg.clock.install()` 下 `wait_for_function`（rAF）与 `setTimeout` 不推进 | 通知/免打扰时间用可注入时钟或纯函数；别用「等条件」硬替代 |
| 长弹窗里 Playwright `click` 不落元素 | 用 `form.requestSubmit()` 或直接触发；先例在案 |
| 12 入口腐化 | 遍历断言 + 上下文断言 + 移动端断言；入口位置不得受 `.tl-grid` 包裹/`todayEditMode` 禁用 |
| 抽屉造成第二套弹层/遮罩 | 复用既有弹层组件与遮罩体系；关闭后焦点回入口按钮；不新增 body 级常驻遮挡 |
| 样式污染 | 新规则全部进 `assets/ui/notify.css`，命名空间 `.nr-*`/`.nrd-*`；不写裸 `.section-head` 等泛选择器；不碰 `app.css`/`today.css`；硬编码色值 0；theme-v2 覆盖限定新类 |
| 矩阵 6 列丢键/旧数据 | 新 3 键默认 false；保存往返 6 键不丢；`notifyBoardChannels` 缺键兜底保留；旧 3 渠道显示/行为回归抽检 |
| 权限缺口 | A 裁定前不动 `notify_secret_status`；非管理员 403 必须被 UI 优雅处理（不弹裸错误） |
| C2 口径漂移 | 与服务端 `lb_notify_effective_row()` 同 fixture；总闸/免打扰/板块 on/实例 on/实例 channels/条目 channels 空数组逐条对照 |
| C3 五处不一致 | 逐处改 + 逐处断言 + 对照表；`remindItems`/`todayTodoItems`/`taskHitsDay`/schedule/ICS/今日渲染一一核 |
| C4 复制漏字段 | 按裁定 G 字段清单逐字段断言（复制与不复制都断言） |
| 108 个未跟踪项 | 不算改动、不归置；`git status --porcelain --untracked-files=no` 空 |
| 凭证泄漏 | 抽屉/矩阵不存不回显凭证明文；`notify_secret_*` 响应只布尔；测试占位符 |
| 真外网 | 无新外部请求；`notify_secret_test` 仅管理员手动触发，自动测试全部 mock |
| 预览页吃时间/体积 | 单文件离线自包含、截图 base64 控制帧数（E3 先例 16 帧 4.6MB）；before 必须同版脚本拍开工基线 |

---

## 7. 交付前自查

- [ ] 交付 1 停：范围表 / 前置探测 / 裁定题 A–H / 12 入口表 / 抽屉方案 / C2 五道门差异表 / C3 五处对照 / C4 字段清单 / 判据与造错草案 / 与提示词不符处。
- [ ] 交付 2：抽屉 + 12 入口 + 凭证卡/矩阵 6 列 + 渠道状态 + C2/C3/C4 + `notify.css` 三处同步 + 测试落地；判据 1–10 脚本输出；造错 A–E（可选 F）；`git diff` 自查（未越界到 G/E3 跳过项/bump/后端发送器）。
- [ ] 交付 3：十项回报 + `--full --jobs 1` 汇总行（解释器路径、退出码、日志目录）+ `git status --porcelain --untracked-files=no` 空 + 未跟踪 108 + 预览页与截图。
- [ ] 不 bump、不出包、不推送、不部署；凭证零泄露。

---

*本提示词由阶段 4 统筹会话于 2026-12-16 16:10 生成。行号与数字均为快照，接手后先 `git log -1` 与 `grep -n` 重核。*

---

## 8. 统筹裁定（2026-12-16 17:35 · 交付 1 放行，进交付 2）

> 交付 1 已核：开工 HEAD `1fb7fa7`、工作区洁净、未跟踪 108；`--quick` 日志 `e2e-logs/20261216-162749` 19 份（test-notify-send 87/0）；关键事实抽查属实：`schedule.php` 早报在 :792–867（旧快照 778–833 漂移）、`task.js` `payload` :1773 起（旧 1747–1801 漂移）、`theme-v2.css:1965` flat/framed ≤1100px 隐藏 `.shell-top`、`remindItems` `open` filter :4965 仅排 done、`task-late` :4980 对所有单次逾期每天产、`viewToday` `overdueList` :6716 用 `t.due < now` 未排重复、`notifyBoardGate` :726 `bch && bch[ch] === false`（缺键放行）、`api.php:911` `lb_admin()` 在 `notify_secret_status` 内。§1.3 的 8 条不符处全部接受。**以下裁定优先于上文冲突处。**

### 8.1 A–H 裁定

- **A 采纳 A①（覆盖 F1 §8「三 action 一律 lb_admin」中的 status 条款）**：
  - `notify_secret_status`（`api.php:911`）由 `lb_admin()` 改为 `lb_auth()`，**仍 GET-only**（非 GET 405），响应只 `{ok, ready, channels:{dingtalk:{configured,usable}, feishu:{…}, scmax:{…}}}` 布尔，**不含任何片段/长度/哈希**；`notify_secret_save`/`notify_secret_test` **保持 `lb_admin()` + POST + `lb_require_csrf()`** 不动。
  - 同步改 `test-notify-secret.php`：非管理员调 status 断言 200 + 形状/无片段；**新增**非管理员调 save/test 仍 403 断言（不得删旧用例）。
  - F2 新 py 断言：普通用户矩阵/抽屉能显示三渠道状态（只读布尔），且看不到输入/保存/清除/测试控件；管理员两种状态（`ready` 真/假、`usable` 真/假）都渲染。
- **B 采纳集中注入 B1 + 复用 `.dw`/`openModal()`**：
  - `notifyDrawerMountEntry(view)` 在 `render()` 写完 `#main.innerHTML` 后调用；`VIEW_TO_BOARD`：`meds→med, water→water, move→move, breathe→breathe, quit→quit, board→task, habits→habit, countdown→countdown, money→debt, config→notice, notifyroute→report, today→today`；其它视图/landing/未登录不挂。
  - `notifyDrawerEntryHtml(board)` 统一 `data-act="notify-drawer-open"` + `data-board`；11 页注入 `.page-head` 末尾（quit 空态回退 `#main` 顶部）；今日页注入 `.today-layout-bar` 末尾（不包 `.today-cell`、不破坏 E2 零 wrapper/编辑态互斥；编辑态 `.today-col > *:not(.today-layout-bar):not(.tl-panel) button` 禁点不波及该栏）；**`shell-remind` / `.hero-nc-btn` / `heroNotifyEntryHtml` 零改动、并存**（它们开通知中心，新入口开抽屉）。
  - 抽屉复用 `.dw` + `openModal()`（`role="dialog" aria-modal="true"` 中文 aria-label、`.dw-x`/ESC/遮罩关闭、焦点回入口）；今日页 `board='today'` 订阅区含 11 板块 chip 切换器（初选 `task`）；加载/失败中文态 + 重试；**内部状态一律不进 state**。
  - 交付 2 必须证明入口在今日页 `todayLayout` 自定义（`.tl-grid`+`.today-cell` 包裹）与 `todayEditMode=true` 时仍可点开抽屉；quit 空态页同样有入口。
- **C 采纳 + 数字**：新建 `assets/ui/notify.css`，`<link>` 在 `today.css`（:50）之后、`theme-v2.css`（:53）之前；SW ASSETS **30→31**、`make_release.FIXED` **34→35**；`check_shell` 预期 **SW 31 / 页面引用 21 / 必需 24 / FIXED 35**；类命名空间 `.nr-entry*`/`.nr-drawer`/`.nrd-*`；硬编码色值 **0**、无 `prefers-color-scheme`、含 `prefers-reduced-motion` + `pointer:coarse`（命中区 ≥40px）；`app.css`/`today.css`/`theme-v2.css` md5 不变；新增类在旧 CSS 碰撞计数 0。
- **D 采纳凭证卡方案 + 硬要求**：输入 `type="password"`、`autocomplete="off"`、**任何时刻 value 为空**（不回显/不预填）；placeholder 状态文案；保存（`.btn.primary`）成功清空并刷新状态；清除走 `openConfirmPop` 二次确认后 POST `{channel,clear:true}`；测试按钮 loading + 200 脱敏 target / 502 中文脱敏 error 直显；`ready=false` 禁用输入/保存/测试并中文提示；非管理员只读 + 「凭证由管理员配置」，不得调 save/test；帮助文案含「钉钉/飞书自定义关键词填 明序」「不支持加签，建议关键词或 IP 白名单」；DOM/响应/console 无明文断言。
- **E 采纳 `notifyEffectiveFor(it)` 镜像 `lb_notify_effective_row`**：
  - 判定顺序：①`V.notifyRoute.global === false` → 不弹；②`notifyInQuietNow(V.notifyRoute.quiet)` 命中 → 不弹；③板块 on（模块类板块按 `isModuleOn`，其余 `row.on === false`）；④move 实例 on（`board==='move' && it.sport && 实例存在 && inst.on === false`）；⑤channels 交集（仅当 `item.channels` 为数组时交集，**`[]`=全关**；新 3 键缺键=false；渠道来源按服务端 effective_row：move 实例优先，否则板块）。
  - `remindItems` 每条带 `board`：`med-overdue`/`med-pending`→`med`、`task-*`/`task-late`→`task`、`habit2-*`/`habit-*`→`habit`、`water`→`water`、`notice-*`→`notice`、`cd-*`→`countdown`（现无 move 条目；用合成 fixture 覆盖实例门）；**适用条目（habit/task/debt/med/countdown 对应来源）仅当原始 `channels` 为数组时带 `channels`（含 `[]`）；否则不带该键**（与服务端 `isset && is_array` 语义一致）。
  - `notifyBrowserTpl` 用 `it.board || remindKind(it)`（`remindKind` 仅兜底保留）；`notifyPing` 保持「未加载先静默 load」；load 失败 fail-open（同旧默认行为）；`force` 采纳：只跳过「已发送去重」与 ⑤渠道勾选门，**仍受 ①②③④ 约束**。
  - 导出 `LB.ui.notify.notifyEffectiveFor` 等供 e2e；PHP `test-notify-gates.php` 与 JS 用**同一 fixture 表**对照（global off / quiet 边界 start・end・s===e / 板块 on false / 模块关 / 实例 on false / 实例 channels browser false / item.channels=[] / 缺键默认）。
- **F 采纳 C3 五处落地 + 口径钉死**：
  - 单一谓词进 `assets/domain/domain.js` + PHP 镜像：`taskIsOverdue(t,d)`（非归档/非 done/非 cancelled 且 `repeat==='none'` 且有效 `due<d`）、`taskOverdueNotifyDay(t,d)`（`taskIsOverdue && addDays(due,1)===d`）、`taskFirstHitOnOrAfter(t,from)`（ICS 月度首轮对齐）；`taskHitsDay` 不改。
  - **「逾期当天」= `due+1`（进入逾期首日）**：单次任务在 `due+1===today` 的 `notifyTime` 推一次（`schedule.php`），前端 `remindItems` 亦只在 `due+1===today` 产生 `task-late`（之后静默）；今日待办常驻 + 红色催办保留（`todayTodoItems` 已对齐；`viewToday` `overdueList` 与 `taskRow` 改用 `taskIsOverdue`——**重复任务不再进逾期组/不误标红**）。
  - 五处：①`remindItems` 补 `status !== 'cancelled'`、重复任务提醒改用 `taskHitsDay`、`task-late` 只做 `due+1===today`；②`api/schedule.php` 待办改 PHP `taskHitsDay` 镜像（月度重复按月内 repeatDay 命中，尊重 `notify:false` 与 `notifyTime`）+ 逾期首日单条，早报 `overdue` 只计单次；③谓词；④ICS：单次逾期仍不进日历（写口径表、保留 `test-ics.php:115` 断言），月度 DTSTART 用 `taskFirstHitOnOrAfter` 对齐 repeatDay（前端 `buildICS` + `api/ics.php` 同步）；⑤`viewToday` 逾期组 + `taskRow` 共享谓词。
  - 旧测试有意更新 + 新增断言：`test-schedule.php`（逾期不提醒→逾期首日一次/次日不推 + 月度命中）、`test-ics.php`（月度 DTSTART 首轮、逾期不进日历）、`verify-remind-v33.py`（初始条数/逾期条仅当日）；不删原用例、逐条说明。
- **G 采纳 C4 清单 + `repeatGenAt`**：
  - 复制：`notify`、`notifyPlan`（深拷贝 channels，经 `sanitizeNotifyPlan` 保合法 6 键，`[]` 保留）、`notifyTime`、`notifyNote`、`startTime`、`duration`、`dueTime`、`subtasks`（深拷贝、新 id、`done=false`）、`comments`（深拷贝保内容/时间/顺序、id 重新生成）、`startDate`=新 `due`；不复制/新值：`id`、`status:'todo'`、`createdAt`、`updatedAt`、`doneAt:null`、`prevStatus:''`、`repeatNextId:''`、`repeatFrom: t.id`、无 `archivedAt/deletedAt`；写 `repeatGenAt = Date.now()` 且 `updatedAt` 同值。
  - `uncompleteRecurringTask`：下一条视为已改动若 `next.status !== 'todo'` **或** (`next.repeatGenAt && next.updatedAt > next.repeatGenAt`) → **保留**（清 `next.repeatFrom=''`、清 `t.repeatNextId=''`，不打墓碑）；否则照旧 `taskTomb(next.id,true)` + 清 `t.repeatNextId`。任务评论新增/编辑/删除路径必须更新 `t.updatedAt = Date.now()`（交付 2 先核实 :920–990，缺则补）。
  - **`repeatGenAt` 新字段持久化证明**：交付 2 必须验证导出→导入、`normalizeState` / `mergeStates` / `repairBackup` / 云端往返均保留 `repeatGenAt`（若 normalize 有字段白名单会抹掉，须补保留或改方案并在交付 2 报告）；交付 3 加断言。深拷贝断言：改新任务 `notifyPlan.channels` 不污染旧任务。
- **H 采纳 7 笔顺序 + 修正脚本数**：交付 1 正文写「5 py + 1 PHP」，但 §1.4 表列 **6 个新 py**（`verify-notify-drawer` / `verify-notify-entries` / `verify-notify-matrix-creds` / `verify-notify-gates` / `verify-task-overdue-v2` / `verify-task-recurring-c4`）+ 1 PHP（`e2e/test-notify-gates.php`，进 `后端单测` 组）。**按 6 py + 1 PHP = 7 新脚本计：`--quick` 19 → 20 绿；`--full --jobs 1` 终态期望 134 + 7 = 141 脚本 / 0 红 / 0 已知腐化**（若最终改数须逐条说明实际脚本名数与原因）。每笔后 `--quick` 绿；第 7 笔文档 + 预览。`docs/LEDGER-阶段4.md` 不改；不越界到 G / E3 跳过项 / F1 发送器（A① 的 `api.php:911` 一行 + `test-notify-secret.php` 权限断言更新属本批范围）。

### 8.2 与交付 1 不符处之外的补充要求

- 交付 2 的 `git diff` 自查须能证明：`api/push.php` 零改动（md5 或 numstat 0）、`assets/domain/domain.js` 仅新增谓词（`taskHitsDay` 原逻辑不动）、`docs/LEDGER-阶段4.md` 零改动、`db/` 零改动、未 bump（`?v=332`）。
- 预览页 before 用 `1fb7fa7` 代码面（或明确记录实际 before 基线 SHA），after 终态；明暗 × 抽屉闭/开 × 桌面 1440/移动 390 + 矩阵 6 列 + 今日入口默认/自定义布局；单文件离线自包含（零外链、无 `http(s)://` 资源引用），体积目标 ≤6MB。
- 造错 A–E（可选 F）全部先自证「能红」→ 复原 → 复跑绿；对应脚本见 §1.4 表。
- 三新渠道真实发送仍为 F1 遗留（待陛下现场执行），不阻塞本批；`push_diag.php` 不做适配记遗留。

---

## 9. 统筹裁定（2026-12-17 12:40 · 交付 3 · **F2 放行结项（12 / 13）**）

> 独立复核：HEAD `3058359`；十笔 `282e141` → `ab52216` → `18d667d` → `65fbbac` → `9c2c86e` → `bc49894` → `5751f63` → `d6139f6` → `420cc8e` → `3058359`；已跟踪零改动、未跟踪 108；`1e41ceb..HEAD` = 40 文件 +4,552/−1,241。`--full --jobs 1` 日志 `e2e-logs/20261216-232653` 141 份：红扫描仅 `verify-task-drawer`（58 通过 / 1 失败，`没动过通知时间时自动跟随开始时间 << 00:30 → 00:30`，落每日 23:45–次日 00:29 假红窗边界）+ `verify-batch4` 既有噪声（20/20）；窗外（00:34）单跑 `verify-task-drawer` 59/0 已如实记录；其余 140 全绿（抽查 entries 130/0、drawer 27/0、matrix-creds 30/0、gates 38/0、overdue-v2 22/0、recurring-c4 23/0、test-notify-gates 37/0、test-notify-secret 44/0、test-schedule 195/0、test-ics 102/102、verify-remind-v33 61/61）。前一轮全量 `e2e-logs/20261216-204002` 141 全绿 / 4,090.4s（`e2e-logs/f2-final-full.out`，类名碰撞修复前）作旁证。`--quick` 日志 `e2e-logs/20261216-215655` 20 份全绿（含 `test-notify-gates.php` 进后端单测组）；`check_shell` SW 31 / 引用 21 / 必需 24 / FIXED 35 通过；`_check_script.mjs` 缺 handler 0；锚点通过。抽查与裁定一致：`api.php` 仅 :911 `lb_admin()`→`lb_auth()` + 注释（+3/−2）；`<link>` 顺序 app :45 → task :48 → today :50 → **notify :52** → theme-v2 :55；`api/push.php` md5 `aac80516…` 未变；`app.css`/`today.css`/`theme-v2.css`/`task.css`/`db/`/`docs/LEDGER-阶段4.md` 零 diff；预览页 2,570,028B、`http(s)://` 0 次、24 帧 base64；`e2e/shots/f2/before|after` 各 12 张。

### 9.1 验收结论

- 判据 1–10 全部通过（数字见交付 3 §3）；造错 A–F 全部「先红 → 复原 → 绿」（entries 127/3→130/0、gates 36/2→38/0、overdue 19/3→22/0、recurring-c4 红→23/0、matrix-creds 28/2→30/0、drawer 24/3→27/0）。
- 闸门：`--quick` **20 绿**；`--full --jobs 1` **141 脚本：140 绿 + `verify-task-drawer` 1 时段假红（窗外复跑 59/0）= 等价 141 绿 / 0 红 / 0 已知腐化**；退出码以正文 §1 为准 = **1（含唯一假红）**——尾部延迟通知里「exit 0」为误记，对应 `204002` 那轮全绿；不影响终态结论。
- 范围：未越界到 G/E3 跳过项/F1 发送器；`api/push.php` 零改动；`docs/LEDGER-阶段4.md` 未改；未 bump（`?v=332`）；未出包/未推送/未部署；凭证零入仓。
- 多出的 3 笔提交（凭证/通道修复拆分、`.nr-entry`→`.nrd-entry` 类名碰撞修复、文档类名同步）均为自查收口，接受；`.nr-entry` 与 `app.css` 旧类撞名发现并改名是对的。

### 9.2 遗留（不阻塞）

1. **三渠道真实发送仍待陛下现场执行**（F1 遗留，非 F2）；`push_diag.php` 未适配新三渠道（记遗留）。
2. 既有遗留照记：E3 跳过三项（时钟卡 / 天气 TTL / 编辑态视觉）、通知中心 701–1100px 无入口、39 条 CSS 阻塞、`test-email-code.php` 在 00:00–01:00 因 `seed time()-3600` 跨日失败的既有午夜口径问题（F2 未动，另记）。
3. 预览页与 `e2e/shots/f2/` 均本地 gitignore、不入库。

### 9.3 下一步

- 进度 **12 / 13**；最后一段 **G（迁移机制）**。按 2026-12-16 新规（单批 ≤2 小时、能拆则拆）：**拆成 G1（`schema_migrations` + `tools/migrate.php` + 现有 schema 基线打标 + 增量执行/幂等/中文错误）与 G2（空库全量回放 + 线上结构等价核对 + 重复执行幂等演练 + 发布衔接）**，各走独立会话与交付 1/3。
- G 的边界提醒：迁移工具不得改动/覆盖 `repeatGenAt`、6 键矩阵缺键语义（新 3 键缺键=false/旧 3 键缺键=true）、凭证密文；台账与手交接续见 `docs/PROMPT-阶段4-统筹接手-5.md`（本次一并入库）。
