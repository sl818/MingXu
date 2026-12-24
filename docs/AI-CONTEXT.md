# AI-CONTEXT · 会话弹药包

> **这份文件解决一件事：让接手的 AI 不用先 grep 全文就知道代码在哪。**
> 定位函数直接按这里给的行号 `Read(offset=行号-1, limit=60)`，比全文搜省一个量级。
>
> **行号是快照，不是圣旨。** 漂移了就按函数名就近 grep 一次（`grep -n "function 名字" index.html`）。
> 大改动（行数变化 > 500）或版本大跳之后，重跑 `python tools/gen_ai_context.py` 刷新。
>
> **与 `docs/CHANGE-MAP.md` 的分工**（两份都要读，别混）：
> - 本文件答「**代码在哪**」——函数行号、事件键、字段名。看结构用这份。
> - 地图答「**改这里要同步哪几处**」——三处口径、必跑测试、踩过的坑。动手前用那份。
>
> 维护约定：
> 1. 新增/改名函数不必手工改这份文件，攒几次重跑生成器即可；
> 2. 重跑只重写 `@@AUTO:*@@` 标记内的段落，本文件其余部分（含第 5 节 SOP）不会被动；
> 3. 生成器不猜职责：函数上方没有注释就留空，宁可空白也不编。
>
> **开工提示词在 `docs/AI-PROMPT.md`**（整段复制即用）。注意 `.workbuddy/memory/`
> 不进 git（被 .gitignore 忽略），换账号/换机器会丢——所以「以后 AI 必须知道」的
> 规矩要写进 `docs/` 下的文件，别只写记忆。

---

## 0. 快速事实

@@AUTO:FACTS@@
| 项目 | 实测值 |
| --- | --- |
| 代码版本 | **v334**（`APP_VERSION`） |
| `index.html` 行数 | 14,902 |
| 模块级函数 | 883（有注释 322，覆盖率 36%） |
| `data-act` 键 | 277（在 ACTIONS 表找到 handler 277，100%） |
| `state` 顶层字段 | 29 |
| 主 IIFE 起点 | 第 138 行 |
| `render()` | 第 10489 行 |
@@/AUTO:FACTS@@

---

## 1. 模块目录（先看这里定位，再查明细）

> 分组名与代码里的分节注释一一对应，行范围就是该区块在 `index.html` 里的位置。
> **三步定位法**（比全文 grep 省一个量级）：
> 1. 在本表找到相关模块 → 得到行范围；
> 2. 需要具体函数名时，`Read(offset=起始行, limit=该模块行数)` 或
>    `grep -n "function " index.html | sed -n '<起>,<止>p'` 只在该范围里找；
> 3. 完整函数清单（函数名 + 行号 + 注释首句）在 **`docs/AI-CONTEXT-FUNCS.md`**，
>    只在确实需要通读某模块时再打开它——它是附录，不是每次都读。

@@AUTO:FUNCINDEX@@
| 模块 | 行范围 | 函数数 |
| --- | --- | --- |
| 组件 HTML 构建器 | 152–213 | 5 |
| 状态与持久化 | 379–704 | 14 |
| 常驻模块：数据层 | 714–1547 | 29 |
| 状态迁移 | 1556–1713 | 4 |
| 云同步状态 | 1833–3009 | 36 |
| 单用户管理对话框 | 3032–3392 | 16 |
| 指标计算 | 3399–3420 | 4 |
| 戒烟：事件流 | 3459–3579 | 23 |
| 一包烟的区间 | 3589–3978 | 44 |
| 库存：基线 + 按记录推算 | 3989–4064 | 7 |
| 库存盘点 | 4073–4408 | 32 |
| 墓碑读取侧的**唯一入口** | 4420–4476 | 17 |
| 图标与小组件 | 4521–4529 | 3 |
| 全局搜索 | 4555–4620 | 5 |
| 命令面板 | 4638–4891 | 10 |
| 打开即提醒 | 4944–5170 | 3 |
| 站内通知中心 | 5328–5402 | 13 |
| 彩纸礼花爆开 | 5417–5506 | 2 |
| v308 · 完成 / 撤销那一刻的过渡 | 5524–5594 | 11 |
| 系统通知 | 5609–5643 | 11 |
| 装到主屏 | 5648–5671 | 4 |
| 通知条 | 5696–5808 | 9 |
| 非常驻习惯卡 | 5863–6142 | 20 |
| 运动卡：本周七段环 + 连续 / 本月 / 上次 / | 6147–6526 | 20 |
| 今日页卡片注册表 | 6580–6682 | 10 |
| 看板视图 | 6902–6920 | 8 |
| 任务完成度 | 6929–6935 | 4 |
| 日历视图 | 6940–7098 | 9 |
| 周视图 | 7107–7125 | 8 |
| 倒数日 | 7131–7168 | 14 |
| 统计视图 | 7201–7201 | 1 |
| 用药依从率 | 7206–7216 | 5 |
| 月度健康小结 | 7228–7240 | 3 |
| 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录 | 7245–7251 | 3 |
| 478 呼吸法独立页 | 7263–7285 | 11 |
| 喝水页改版 | 7288–7301 | 7 |
| 运动页 2.0 | 7303–7359 | 21 |
| 运动数据统计 | 7374–7461 | 33 |
| v282 戒烟统计改版：累计成就 / 周期对比 / | 7467–7496 | 11 |
| v310 买烟统计 | 7511–7540 | 11 |
| 清债 | 7548–7781 | 17 |
| 通用子页面 | 7884–7888 | 2 |
| 清债页 | 7907–7921 | 6 |
| 计划 | 7930–7939 | 4 |
| 预算 | 7948–7979 | 18 |
| 工具 | 7988–8037 | 10 |
| 设置视图 | 8080–8143 | 15 |
| 用药页面：进行中 / 未开始 / 暂停 / 已停用 | 8146–8156 | 6 |
| 小习惯 2.0 · 节奏 | 8177–8218 | 2 |
| 通知计划 | 8226–8424 | 21 |
| 随笔正文的轻量 Markdown 渲染 | 8443–8576 | 13 |
| 日历订阅 | 8596–8642 | 4 |
| 手机推送 | 8669–8751 | 6 |
| 邮件提醒 | 8845–8855 | 4 |
| v266 · 通知渠道三道门 | 8879–9154 | 22 |
| 提醒设置面板 | 9226–9251 | 3 |
| 配置页：自定义通知 | 9295–9415 | 6 |
| 通知路由 | 9502–9584 | 29 |
| v268 站点邮件模板 | 9590–9624 | 16 |
| 通知表单 | 9627–10106 | 13 |
| 拖拽换位排序 | 10132–10659 | 5 |
| 拖拽 | 10664–10687 | 9 |
| 弹窗 | 10695–10888 | 9 |
| 子任务 | 10893–10903 | 5 |
| 待办抽屉 | 10911–10915 | 3 |
| 待办评论与动态 | 10923–10961 | 21 |
| 抽屉内部绑定：dtp / 预览 / 快选后同步截止时 | 10964–10964 | 1 |
| 日期范围选择器 | 10974–11012 | 20 |
| 删除确认气泡 | 11067–11093 | 3 |
| 习惯周条 · 日结气泡 | 11132–11322 | 9 |
| 通用「删除 + 撤销」通知 | 11331–11339 | 2 |
| 墓碑写入 | 11352–11386 | 4 |
| 小习惯 2.0：表单里的节奏草稿 | 11393–11571 | 10 |
| Markdown 工具条 | 11575–11665 | 6 |
| 动作 | 11688–11692 | 3 |
| 健康模块设置表单 | 11788–11871 | 3 |
| 喝水页改版 | 11944–11950 | 4 |
| 478 呼吸法页改版 | 11955–11961 | 4 |
| 运动 2.0 | 11969–12123 | 29 |
| 日历导出 | 12152–12574 | 14 |
| 事件绑定 | 14542–14542 | 1 |
@@/AUTO:FUNCINDEX@@

完整明细：`docs/AI-CONTEXT-FUNCS.md`（共 855 个函数，按同一套模块分组）。

---

## 2. data-act 事件表

> 视图层全部走 `data-act` 事件委托（分发点 `ACTIONS` 表，约第 24839 行）。
> 「点这个按钮进哪个函数」的查法：**不要通读全表**，直接
> `grep -n "'cloud-sync'" index.html` 看它在 `ACTIONS` 里的绑定，
> 或 `grep -n 'data-act="cloud-sync"' index.html` 找按钮出处。
>
> 全量清单（键 / 行号 / 是否有 handler）在 `docs/AI-CONTEXT-FUNCS.md` 末尾的
> 「data-act 全量」一节。本节只给统计与可疑项。

@@AUTO:DATAACTS@@
| 项目 | 值 |
| --- | --- |
| data-act 键总数 | 277 |
| 在 ACTIONS 表找到 handler | 277 |
| 无 handler（可疑死键） | 0 |

全部键都有 handler，没有可疑死键。
@@/AUTO:DATAACTS@@

---

## 3. state 顶层字段

> 新增字段必改三处（`normalizeState` / `mergeStates` / `repairBackup`），详见第 5 节 SOP-1。

@@AUTO:FIELDS@@
```
state.version
state.schemaVersion
state.view
state.habits
state.modules
state.modulesAt
state.checks
state.skips
state.notes
state.moods
state.events
state.meds
state.doses
state.cravings
state.packs
state.notices
state.cardOrder
state.cardOrderAt
state.money
state.moneyAt
state.navOrder
state.navOrderAt
state.todayLayout
state.todayLayoutAt
state.countdowns
state.bodyProfile
state.weights
state.essays
state.tasks
```
@@/AUTO:FIELDS@@

---

## 4. 模块 → 测试映射

> 摘自 `CHANGE-MAP.md` 各节的「测试：」行。改某个模块后，先跑这里列的脚本。
> 也可以用总闸：`python tools/run_e2e.py --module <模块名>`（模块名见脚本 `--list`）。

@@AUTO:TESTS@@
**1. 习惯**：`verify-habit-btn.py`、`verify-quit-multi.py`、`verify-habit-month.py`

**2. 戒烟**：`verify-quit-page.py`、`verify-quit-pack.py`、`verify-quit-sum.py`、`verify-quit-cal-daytip.py`、`verify-quit-checkin.py`、`verify-quit-backfill.py`、`verify-quit-multi.py`

**3. 待办**：`verify-task-drawer.py`、`verify-archive.py`、`verify-batch3.py`、`verify-task-subtasks.py`、`verify-task-board-v2.py`

**4. 清债**：`verify-money-v88.py`

**5. 体重**：`verify-weight-chart.py`、`verify-weight-fat.py`、`audit-weight.py`

**6. 随笔 / 用药**：`verify-med-page.py`、`verify-med-form.py`、`verify-med-card.py`、`verify-med-collapse.py`

**6.1 运动（v179 起，当前最复杂的模块）**：`verify-move.py`、`verify-move-compat-v176.py`、`verify-move-chan-v177.py`

**7. 日历与提醒（三处口径）**：`verify-ics-subscribe.py`、`verify-ics-ui.py`

**8. 统计**：`verify-stats-v80.py`、`verify-batch3.py`、`verify-algo-modal.py`、`audit-contrast-v33.py`

**9.1 任务编辑与子任务（v127；v246 抽屉化）**：`verify-task-subtasks.py`、`verify-task-drawer.py`

**9.2 注册**：`verify-register-code.py`

**9.3 站点邮件与找回密码**：`verify-site-mail.py`

**9.4 通知与提醒**：`test-push-tick.php`、`test-notify-channel.php`、`test-mailer.php`、`test-habit-notify.php`

**9.5 账号与资料**：`verify-profile.py`

**9.6 用户管理改版（v248）**：`verify-admin-user.py`

**10. 云同步 / 备份**：`verify-import-keep.py`

**11. 推送**：`test-notify-secret.php`、`test-notify-newch.php`、`test-notify-tick-newch.php`

@@/AUTO:TESTS@@

---

## 5. 标准操作流（SOP）

> 三张卡，每张背后都有一次真实事故或陛下明确的口径。**照卡做，别现场推理。**

### SOP-1 · 新增 `state` 顶层字段

**为什么有这张卡**：v31 库存、v78 导入删数据、v198 运动记录复活——三次数据事故的共同原因是「三处只改了一两处」。
漏 `repairBackup` 会在导入/恢复时直接删数据。

**锚点**：`seedState()` 里的 `money` 块——当年就是为防三处漏改，才把清债整块收口成一个子对象而不是十个顶层字段。
（`money` 相关函数：`moneySeed` / `moneyList` / `normalizeMoney`，行号见第 1 节「清债」分组。）

**步骤**：
1. `seedState()`（第 379 行）补默认值；
2. `normalizeState`（第 1547 行，实现在 `assets/core.js:521`）补清洗——仿同类型字段的白名单段；
3. `mergeStates`（第 2306 行，实现在 `assets/core.js:363`）补合并——追加型走 id 并集，单值走时间戳比较；
4. `repairBackup`（第 12038 行，实现在 `assets/core.js:712`）补兜底——**这处最常被忘，漏了会删数据**；
5. 验证：`python tools/run_e2e.py --module data`（含 `verify-import-keep`）；
6. 登记：`CHANGE-MAP.md` 通用铁律表已有此条，只需文末「地图修改日志」追加一行。

**判断口径**：如果一个新功能需要 3 个以上顶层字段，学 `money` 那样收口成一个子对象。

### SOP-2 · 新增通知 / 提醒

**为什么有这张卡**：2026-11-28 陛下定的死规矩——**一切新通知必须并入通知路由，禁止绕过直发**。
绕过路由的通知不受板块开关、免打扰、模板、全局总闸控制，用户关不掉。

**锚点**：`api/push.php` 的 `lb_notify_boards()`（11 板块定义，第 1183 行）与
`lb_notify_board_of()`（kind/source → 板块映射，第 1668 行）。

**步骤**：
1. 在 `lb_notify_board_of()` 里定义 kind/source → 11 板块的映射（板块见下）；
2. **三处口径必须一致**：前端 `buildICS` / `api/ics.php` / `api/schedule.php`；
3. 模板场景：`lb_notify_tpl_scenes()`（`api/push.php`，第 1533 行）+ `notifyRouteTplUserBodyHtml()`（按场景过滤变量，先例见 v291 的 `{药品名称}` 只在用药场景露出）；
4. 验证：`python tools/run_e2e.py --module notify`（含 test-ics / test-schedule / test-push / test-push-tick / verify-notify-route）；
5. 登记：地图 9.4 节 + 文末日志。

**11 板块**：用药 / 待办 / 习惯 / 喝水 / 运动 / 478 / 戒除 / 自定义 / 倒数日 / 还款 / 小结。
**6 渠道**：企业微信 / 邮件 / 浏览器 / 钉钉 / 飞书 / Server酱（`lb_notify_channel_ids()`；F1/F2 起）。

### SOP-3 · 发布出包

**为什么有这张卡**：v248 事故——`status` 接口 200 不代表站正常（连库接口全 500 时它照样 200）。
发布后必须三条全绿才算发对。

**步骤**：
1. **打包前三查**：①`git log -3` 核 HEAD 与版本号；②`git status --short` 有未提交改动 = 有会话在工作，停下问陛下；③`curl` 线上 SW 的 `VER` 核对线上现状；
2. 版本三处同步：`?v=NNN`（replace_all）/ `APP_VERSION` / SW 的 `VER`（`CACHE` 是派生 `'lifeboard-shell-v' + VER`，不手改）；
3. `python tools/make_release.py`（**默认取 HEAD 已提交内容**，不要用 `--worktree`）；
4. 包备好**即停**，不主动上传，等陛下传完；
5. 陛下确认线上已更新后，跑 `python tools/smoke_test.py --expect vNNN`；
6. 登记：`HANDOFF.md` 流水 + `CHANGE-MAP.md` 文末日志。

**版本被占用**：并行会话可能已经 bump 了相邻版本号（v257 / v303 都被抢过），此时**顺延**，不要覆盖对方。
