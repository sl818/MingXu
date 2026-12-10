# 改动地图

> 改某个功能之前先查这张表：**要动哪几处、跑哪个测试**。
> 目的不是给人看的说明书，是省掉每次从头 grep 的探索。
> 加功能时顺手补一行；表里的函数名都能在代码里搜到，对不上就说明表过期了。

**给智能体的两步约定**（`.workbuddy/memory/MEMORY.md` 同步写了）：
1. **开工先读**：任何改动前读本表建立结构认知，再读文末「修改日志」最后 3 条，
   看有没有并行会话刚改过同一节——撞上就先停下来问，别两个人改同一块。
   本表是导航不是圣旨，函数名与口径仍要在代码里核实。
2. **改完登记**：改动触及本表任何条目（函数名改名/删除、新增模块或顶层字段、合并口径变化、
   新增测试脚本、主题/导航口径变化），当场更新对应行 + 在文末日志追加一条，不许攒着。

**两份配套文件（2026-12-06 起，与本表分工明确，开工都该先扫一眼）**：

| 文件 | 答什么问题 | 什么时候读 |
| --- | --- | --- |
| `docs/AI-CONTEXT.md`（294 行） | **代码在哪**：77 个模块的行范围、state 27 字段、data-act 统计、模块→测试映射、SOP 三卡 | 想定位函数、或要动 state 顶层字段 / 通知 / 发布时 |
| `tools/run_e2e.py` | **怎么验**：一条命令跑回归（`--quick` / `--module <名>` / `--full`） | 改完代码收尾必跑 `--quick` |

> **开工提示词在 `docs/AI-PROMPT.md`**（整段复制即可用，含完整版与极简版）。
> 注意 `.workbuddy/memory/` 不进 git（被 `.gitignore` 忽略），换账号/换机器会丢——
> 所以「以后 AI 必须知道」的规矩一律写进 `docs/` 下这几份文件，别只写进记忆。

> 明细函数清单（855 个，含行号与注释首句）在 `docs/AI-CONTEXT-FUNCS.md`，按需查、别通读。
> 行号是快照：漂了就近 grep 函数名；行数变化超 500 时重跑 `python tools/gen_ai_context.py`。

**最后更新**：2026-12-06 · 对应代码版本 **v312**（`service-worker.js` 的 `CACHE`）。
下文出现的 `v31` / `v88` / `v127` 等是历史版本锚点，不是当前版本。
测试项数会随版本变化，**以脚本实测输出为准**，括号里的数字仅作量级参考。

---

## 0. 通用铁律

| 改了什么 | 必须同时改 | 验证 |
| --- | --- | --- |
| 新增**顶层字段**（`state.xxx`） | `normalizeState` / `mergeStates` / `repairBackup` 三处 | `verify-import-keep`(13) |
| 新增**可编辑实体** | 合并按 id 并集、带 `updatedAt`；单值比较时间戳 | 同上 |
| 新增前端会调的**接口** | 所有 e2e mock 都要加路由 | `verify-api-http`(33) |
| 改 CSS / JS / HTML | `service-worker.js` 的 `CACHE` 递增 | — |
| 删 UI | 先 grep `e2e/` 里的选择器与文案 | 相关 verify |
| 改列 / 加列（数据库） | 先跑 SQL 再传代码，检测函数要容错 | `verify-api-http` |

**行尾**：全仓库 LF（`.gitattributes` 锁定）。写文件一率用 `\n`，不要掺 `\r`。

**跑表格对齐 / 批量格式化类脚本后，必须核对章节序列。**（2026-11-27 实测教训）
`docs/PRD-HABITS-V2.md` 做过一次纯排版重排（表格补对齐空格）：体积 25KB → 59KB，
行数 730 → 724 几乎没变，文件照常能解析，**却静默吞掉了整章「十三、上线计划、依赖与上线后验证」**，
事后没人发现。原因是这类脚本按"块"重写，段落边界判断错就整段消失，而体积与行数都不会报警。
验收两条，缺一不可：

1. `grep -nE "^#{1,2} " <file>` 对比处理前后的章节标题序列，**一条不能少**；
2. 交叉引用要能落地——文档里写「依赖三档 ✅（13.2）」，就得确认 `13.2` 真的存在。

同类风险：`sed -i` 批量替换、正则清理注释块、自动去重/合并表格、IDE 的"格式化整个文件"。

---

## 1. 习惯

| 位置 | 说明 |
| --- | --- |
| `viewToday` / `habitCard(h,d,compact)` | 今日页卡片；`compact` 分支是常驻区窄卡，改卡片结构要保住它 |
| `todayVisible(h, d)` | 今日页列哪些习惯。**v264 起一律列出**（只滤归档与模块锚点）——习惯页没有独立入口，卡片只长在今日页，光靠节奏筛选会让人以为习惯丢了。非当日的周几型：徽标「今日无需打卡」、两个按钮置灰（记了也画不出勾）。统计分母不受影响（`assessmentHabits` 另算）。**⚠️ 这是临时口径：后续要改回「只显示今天该做的，不做的收起来」，改这一个 `return` 即可，别在别处再加第二套过滤** |
| `habitWeekLabelled` / `habitWeekDone` / `dayTipHtml` | 周条七格。**v257 起格子可点可聚焦，点开 `.dt` 日结气泡**（挂 body，卡片有 overflow:hidden）。角标 `.hw-n` 只在「多次模式 + 当天 ≥2 次」输出。`habitDayMark(h,ds,d)` 的第三参是**未来基准日，必须传 `todayStr()`**——传选中日会把选中日之后的过去格子画成「还没到」，记录等于被藏起来（v257 修）。气泡内容全部现算，不存字段 |
| `dayIsOverdue(h, ds)` | **v261 判定助手**：这一格「过去了、而且本该做」才判「未完成」。只覆盖 `daily` / `weekdays` 型且非戒除/戒烟/用药——`weekly`（一周凑够 N 次）、`interval`（轮内做一次）、`monthly` 单日没做不等于没完成，套上去会冤枉人。气泡与卡片徽标都调它：今天 1/5 = 进行中，昨天 1/5 或 0/5 = 未完成 |
| `habitCardV2` 右上徽标 | 前缀按选中日切换：今天「今日…」、历史「当日…」（v262）。养成型历史日另有更硬的判定（未完成 / 已完成 / 无需打卡），见上一条 |

- **一切新通知必须并入通知路由（2026-11-28 陛下定）**：新增/改动任何提醒，一律走路由链路——
  kind+source 映射到 `lb_notify_boards` 板块（`api/push.php` 的 `lb_notify_board_of()`，第 972 行；
  旧文档曾写作 board_for 这个名字，但该函数在 push.php 里从来不存在，2026-12-06 建 AI-CONTEXT 时核实修正），过板块渠道开关、
  免打扰时段、文案模板（12 场景）与全局渠道配置检测；**禁止绕过路由直发**。习惯 2.0 的
  时间矩阵（每周几×每日次数）、interval 轮次通知的接入映射见 `docs/HABITS-NOTIFY-SPEC.md` §5。
  改通知相关跑 `test-ics.php` / `test-schedule.php` / `test-push.php` / `test-push-tick.php` / `verify-notify-route.py`。| `viewHabits` / `habitManageRows` | 习惯管理页 |
| `habitMonthOverview` / `habitDueOn` / `habitMonthRow` | 本月概览；统计页「本月」分段也调同一个函数 |
| `met(h,d)` / `dayStats` / `rateOver` / `habitDayAcc` | 达标与完成率口径 |
| `QUIT_CHECKIN_FROM` / `quitNeedsCheckin(h,d)` | v204 起戒除类（quit）必须主动打卡：生效日 2026-11-27 起写 `checks` 才算守住；戒烟（smoke）与生效日前历史走老口径。改动要同步 `habitDayMark` / `streakOn` / `quitStreak` / `habitBest` / 三个按钮 handler。**v214 起**：当天有失守时 `habit-ok` / `quit-mark` 先逐次撤销失守（一次一条），撤完再点才写 `checks`——因为 `met()` 对 quit 先判失守短路，不撤失守就永远不达标（v204 漏了这条，多次模式会卡死）。**v255 起**：`addCraving(hid,kind,day)` 多了第三个可选参数——补记某天时事件写该日 12:00（不是 `Date.now()`），`habit-no` 必须传 `selectedDate`；同日多条按秒顺延并重排 `cravings`（`lastSmokeTs`/`undoCraving` 依赖 t 升序）。不传 `day` = 实时记录，行为不变；时间戳而非新日期字段，是因为 `normalizeCravings` 是白名单、`mergeStates` 按 id+t 并集 |
| `normalizeState` | 习惯清洗**就在它内部**（约 1384 行起）：频率、截止时刻、目标数；没有单独的 `normalizeHabits` |
| `schedDraft` / `initSchedForm` / `saveHabitForm` | **提醒时间矩阵（`notifyPlan`）的草稿**，只在弹窗里、不进 state。**v288 三件事**：①周几时间框属性统一为 `data-wtime`（第几次）+ `data-wd`（天）——原来生成 `data-wtime-<天>` 却用 `[data-wtime]` 委托，改的时间永远进不了草稿、保存按 07:00 写回（「时间丢失」根因）；②老习惯（无 `notifyPlan`）回填时用旧 `suggestTime` 补齐，不再一律 07:00；③weekly 新增 `notifyPlan.weeklyTime`（默认 20:00），**必须同时在 `sanitizeNotifyPlan` 白名单里**，否则 `normalizeState` 每次加载就把它洗掉。时间行带「第N次提醒」序号；`target` 上限收到 9（模块锚点卡仍 99） |
| 周几排序 | **展示序 = 周一→周日**（`(x+6)%7`），存储也按这个序写。v288 起 `schedOf` 与保存都按此排；以前按 0-6 升序，选了周日就会让它排第一。自定义通知的「每周 X」文案同理 |
| 周几时间「跟随」（v289） | **缺键 = 跟随基准日**：`notifyPlan.wd` 里没有某天 = 用展示序第一个选中日的时间。界面标「跟随 周X」，改过任一行自动变「单独设置」并给「恢复跟随 周X」入口；保存时与基准日完全一致的天**不落键**（所以改基准日它们自动跟着变）。三处回落必须一致：`notifyPlanOf` / `api/schedule.php` / `api/ics.php`，且后端按 `((d+6)%7)` 取首日、不看数组顺序。**改判定要同步 `verify-habit-sched` / `e2e/test-schedule.php` / `e2e/test-ics.php`**。v294 把提醒区的渠道勾选改成全站统一的 `.chan-row`（原来手写 inline-flex 且无 nowrap，中文任意处断行，「企业微信」两行、「浏览器」三行）。v293 加「全部跟随 周X」一键条（`schedSyncBarHtml` / `schedSyncBarRefresh`，只在还有单独设置的天时出现；改某天后局部刷新，不重建输入框）。v290 修：`schedRender` 里基准日对齐后的数组必须**写回草稿**（只补不截），否则基准日与其它天长度不一致、「谁在跟随」判定全失败（线上实测：新勾的天不同步） |
| 周几型 ICS 的 UID（v289） | `habit-<习惯id>-<星期>-<时刻>`。跟随之后各天时间相同，只用时刻会撞 UID（日历客户端会把多天并成一个）。同时修起点：先挪到该星期再算下一次，否则 DTSTART 的星期与 `BYDAY` 对不上（v289 前一直错，只是没人断言） |

**改判定必须同步** `algoModal`（考核算法弹窗是代码镜像，不同步就等于文档在撒谎）。

测试：`verify-habit-btn`(31)、`verify-quit-multi`(32)、`verify-habit-month`(38)、
`verify-habit-deadline`(16)、`verify-habit-feedback`(16)、`verify-quit-checkin`(21，v204 主动打卡 + v214 多次模式逐次撤销)、
`verify-habit-sched`(26，v219 节奏 sched：四选一表单/weekdays off/老数据 notifyFreq 兼容；v288 起含每周N次推送时间留存、周日排最后、周几时间不丢、时间行序号)、
`verify-quit-backfill`(18，v255 补卡：戒除失守必须落在选中日期，含多次模式与撤销)、
`verify-habit-daytip`(42，v257 周条角标 + 日结气泡；v261 起含「过去日 1/5 与 0/5 判未完成、今天仍进行中」)、
`verify-quit-cal-daytip`(33，v259 戒烟月历气泡：抽烟/忍住/买烟、格子零改动、未来日不可点)。
注：前四个脚本里找 `.pips .pip` / `.habit-done` 的断言在 v2 卡片改版后已腐化，改前版本同样失败，不算回归信号；
`verify-habit-month` 的 14 项失败同为模块化改版后的既有腐化（基线对照已确认），不计入回归信号。

---

## 2. 戒烟

| 位置 | 说明 |
| --- | --- |
| `viewQuit` / `quitCard` | 页面与卡片；**v282 起**数据汇总精简为 8 张状态卡（`quitSumCardsHtml(h,true,true)` 的 onlyState），时间维度指标移到「周期对比」面板 |
| `quitCalPanel` / `dayTipQuitHtml` | 月历格子。**v259 起格子可点**（`data-act="quit-day-tip" data-ds`，未来日不绑），气泡给当天抽烟数 / 忍住次数 / 买烟记录。格子类名、尺寸、图例一律没改——改这块时别给 `.qc-day` 加样式。**v261 口径**：养成型过去日没做满判未完成，见 §1 的 `dayIsOverdue` |
| `normalizePacks` | `packs` 只有 `{id,at,name,price,size,cf}`，**加字段必须同步这个白名单** |
| `quitPackStatHtml` / `packStatOf` / `packStatWindow` | **v310 买烟统计（月/季/年）**：只给总量、**不做涨跌也不与上期比**——买烟是存量动作，包数与金额本身就是答案，加增减徽标反而误导。四格 = 买烟包数 / 买烟花费 / 平均每包 / 折合每支（**明确不含「每支成本」**，避免与数据汇总那张重复）。窗口 = 该档首日 00:00 → 今天 24:00；`季` 取「月份除 3 向下取整 ×3」当季首月、`年` 取 1/1。价格缺失的包**计入包数但不计入金额**（不猜 0 元），副行会写「N 包未填」。状态变量 `quitPackStatDim`（模块级，不进 state，默认「月」）；动作 `pack-stat-dim`（白名单兜底回落「月」）。**两处复用同一函数**：戒烟页在「数据汇总」上方独立 `<div class="panel">` 包一层（`compact=false`，带「记一笔」按钮）；统计页传 `compact=true` 嵌进「戒烟」块内部（`.pack-stat.compact` 用顶部分隔线代替外框，隐藏按钮，标题降级）。买烟列表面板标题由「买烟记录」改为**「买烟明细」**以免与统计块重名。 |
| `packSpans` / `openAt` | 库存与当前包，全是派生量，一个字段都不存 |
| `quitPeriodPanel` / `quitCompare` | **v309 重做**：档位由六档（昨日/三日/周/月/季/年）改为**五档（今日/周/月/季/年）**，删「三日」；主数字（大字）恒为**本期**，对比行写**上期**。**「今日」= 今天 00:00 到现在（含今天，实时增长）vs 昨天整天 00:00–24:00**，两侧天数不等，对比行尾部注明「今天算到现在」。其余四档口径不变（周=本周一起，月/季/年=首日至今天，上期取等长同期）。**v309 起上期一律截断到本期首日前一天**（`prevCap`）——此前上期按「上期首日 + 相同天数」取，遇 3/31、6/30、9/30 这类「本期比上期长」的日子会越界压进本期造成重复计数。`quitCompare` 返回值新增 `prevDays` / `note` 两个字段，`note` 非空时拼在对比行末尾。`quit-compare-dim` 的 handler 加白名单兜底（非法值回落「月」）。`quitCmpTag` 未改（减=绿 `--good` / 增=红 `--bad`）。 |
| `quitAchievePanel` / `quitAchieve` | **v282 累计成就**：少吸 = 基线×总天数 − 实抽，省钱/重获生命（每支 11 分钟）据此派生；基线复用 `modules.quit.perDay/packPrice/packSize`（**已有字段，不新增存储**），无基线时显示「先设定基线」 |
| `quitHealthTimeline` | **v282 健康恢复 9 段**（WHO 口径，`QUIT_HEALTH` 常量），按 `quitStreak` 解锁；折叠态由 `quitTlOpen` 控制 |
| `quitBaselineModal` / `saveQuitBaseline` | **v283 基线设定弹窗**：四项（开始戒烟日期 + 戒烟前每天几支 + 包价 + 包支数），说明做成浅底块与字段分开；保存写 `modules.quit`（含 `startDate`），`#quit-base-form` 在全局 submit 单独接线。`quitStartDay` 优先 `startDate`，空则退回习惯创建日 |
| `quitTrendPanel` / `quitTrendSvg` | **v282 趋势图加「年」档**（365，按月聚合 12 点、每点=该月日均）+ 日均环比；签名 `quitTrendSvg(days,avg,range,isYear)` |
| `quitStartAvg` / `quitNowAvg` / `quitWeekAvgs` | 减量进度与近 4 周 |

测试：`verify-quit-page`(32)、`verify-quit-pack`(57)、`verify-quit-sum`(50，**v309 起含周期对比五档 / 默认月 / 今日档「昨天」+「今天算到现在」断言**；**v310 起含买烟统计 16 项：三档 / 默认月 / 四格标签 / 无「每支成本」/ 无涨跌徽标 / 本月包数与金额对数 / 平均每包 / 折合每支 / 季≥月 / 年≥季 / 副行范围 / 统计页紧凑版落位**。注意 `verify-quit-page` 的 `SUM` 选择器已改为按「数据汇总」面板标题定位——戒烟页现在有两个 `.qsum-grid`，取第一个会拿到买烟统计)、`verify-quit-cal-daytip`(33)、`verify-quit-checkin`(21)、`verify-quit-backfill`(18)、`verify-quit-multi`(32，**v264 今日页口径后既有失败，与戒烟统计无关**)。

---

## 3. 待办

| 位置 | 说明 |
| --- | --- |
| `viewBoard` / `taskCard` | 看板与卡片；卡片末尾有垃圾桶删除键（与抽屉删除共用 task-del → 气泡确认 + 5s 撤销） |
| `taskModal()` | **v246 起是右侧抽屉**（`.dw`，600px，≤720 全宽）；`<form id="task-form">`、全部 name、全部 data-act 原样保留；关闭拦截 `tryTaskClose`（新建态恒不关，编辑态比快照），底栏「取消」是明确放弃（`task-cancel`，强制关）。**v306**：flat / framed 布局下抽屉改为从顶栏下沿开始（`top:var(--shell-top-h)`、`height:calc(100vh - var(--shell-top-h))`，仅 >1100px）——v298 的固定顶栏（`z-index:90`）压住了 `.modal-backdrop`（`z-index:80`），抽屉虽自带 `z-index:810` 但被父级层叠上下文锁在 80，顶部 60px（含标题行与 ×）被吃掉 |
| `startDate` / `dueTime` | v246 新增任务字段；**v287 起编辑态「开始」「截止」合并成一行「时间范围」**（`dtpRangeFieldHtml`），四个 hidden（`startDate` / `startTime` / `due` / `dueTime`）原样保留，保存逻辑不变 |
| `openTaskDtp` / `renderTaskDtp` / `dtpSlots` | 自绘**日期范围**面板（D0 已拍板自绘，不引 flatpickr）。v287 起：①一个日历点两下定起止，区间色带连续（`.dtp-grid.rng`，gap 归零 + 整格底色）；②时间走右上角输入框 + 下拉列表（`.dtp-tl`），点框才展开，未设时自动填 `dtpNextHalf()`＝严格晚于此刻的下一个半小时整点；③跨天时止时间沿用起时间（`dtpSyncEndTime`）；④单日模式（底栏切换）只落当前端点；⑤**开始日晚于截止日直接拦**：不形成逆序区间，提示后把该日转成新起点；`saveTaskForm` 另有兜底校验。今天只列此刻之后的时刻、步长 15 分钟 |
| `closeTaskDtp` | 面板挂在 `body` 上，**`closeModal` 必须调它**，否则 ESC 关抽屉后面板留在页面上（v287 修） |
| 彩纸礼花爆开（v307） | 完成任务时的彩纸动效，**范围＝今日待办 / 看板卡片 / 详情底栏 / 子任务**（陛下定）。`confettiBurst(origin, opts)` + `confettiDone(origin)` 内联在主脚本（原生 JS + WAAPI，**不用 canvas**：每片一个 `<i class="cf-piece">`、恰好一个动画，关键帧按物理算好——方向 = 正上方 ±35°、初速度 [0.6,1]×700px/s、g 取到「飞完落在起点下方 260px」、共转 ±(360–1080)°、前 70% 不透明后 30% 淡出）。参数：duration 1600ms · spread 70° · power 700px/s · fall 260px；**手机（≤700px）片数减半** 36→18。彩纸层 `.cf-layer` 是 `fixed; z-index:9999; pointer-events:none; aria-hidden`，不挡点击；**开启「减少动态」时什么都不画**（`matchMedia('(prefers-reduced-motion: reduce)')`）；飞完 / cancel / 动画被外部取消都走同一个 `finish()`（拿掉层、片数还回去、resolve，只做一次）；`allSettled` 兜住取消时的拒绝。**只在「完成」分支调用**——`task-toggle` / `task-done-toggle` 的撤销分支与子任务取消勾选都不喷；完成本身由 notify + 卡片样式表达，彩纸失败（try/catch）不影响功能。样式 `.cf-layer` / `.cf-piece` 在 `theme-v2.css`，打印隐藏。测试 `verify-confetti.py`(24，v308 起含过渡断言)。**v308（陛下定 Q1–Q5）**：完成 / 撤销那一刻的过渡——`taskFxRun(el, cls, apply)` 先给宿主加 `.is-completing` / `.is-uncompleting`，**等过渡播完才 `save() + render()` 落库换列**（划线 350ms · 变灰 400ms · 完成后再停留 300ms；撤销只等划线+变灰）。删除线用**背景渐变 + `background-size` 过渡**（`text-decoration` 做不出「从左划出」）；陛下要求「删除线不要这么长」→ 看板 `h4` 用 `display:inline` + `box-decoration-break:clone`（只覆盖文字、多行每行各自划出）、今日待办 `.task-row-title` 用 `width:fit-content`、抽屉标题 `.dw-hd .t b` 用 `fit-content`；子任务 `span` 是 flex item（撑满）→ 改用 `text-decoration-color` 渐显。终态 `.done` 也统一成背景线（`text-decoration:none` 盖掉 app.css），过渡末 → render 后线位不跳动。宿主选择 `el.closest('.task, .task-row, .tk-sub, .dw')`。**坑：子任务在编辑态不重建 DOM，`disabled` 必须在 apply 后解除，否则勾选框永久禁用**（v308 实测抓到）。减少动态时不做过渡直接终态 |
| `deleteTaskWithUndo` / `openConfirmPop` | 删除 + 5s 撤销统一入口；气泡是 body 级 fixed（.dw 有 transform 不能放里面） |
| `taskStats` | 任务统计；改它要同步 `algoModal` |
| `taskArchViewModal` | 已归档任务的只读弹窗（备注按 `mdRender` 块级渲染，容器加 `md` 类关掉 pre-wrap） |
| `liveTasks` / `orderedNav` | 取数范围与导航顺序 |
| `dragAutoScroll` | v256 新增：列内滚动后，原生 HTML5 拖拽不会自己滚到可视区外。指针进入 `.col-body` 上下 44px 边带时按偏离量线性加速；卡片 `dragover` 与 `.col-body` `dragover` 两处都调用（卡片那条 `stopPropagation`，不能只挂在容器上） |

**列内滚动（v256）**：样式全在 `assets/theme-v2.css` 的「v256 · 列内滚动」段（`.board` 的 `--col-max`、`.col` 的 `max-height`、`.col-body` 的 `overflow-y:auto`）。改这组必须知道三件事：①`assets/app.css` 的同名规则**不要再动**，改动一律写在 theme-v2（后加载）；②`≤960px` 单列堆叠不套内部滚动；③滚动条只写 `::-webkit-scrollbar`，**别混写 `scrollbar-width`/`scrollbar-color`**——Chrome 看到标准属性就整段忽略 webkit 定制。

测试：`verify-task-drawer`(59，v287 重写日期段：自动填充/区间高亮/逆序警告/四字段落值/清除/单日/通知时间跟随)、`verify-archive`(52)、`verify-batch3`(60)、`verify-task-subtasks`(43)、`verify-task-board-v2`(20)。

---

## 4. 清债

| 位置 | 说明 |
| --- | --- |
| `viewMoney` + `moneyOverviewView` / `moneyDebtsView` / `moneyBudgetView` / `moneyPlanView` / `moneyLogView` / `moneyToolsView` | 六个子页 |
| `subTab` 字典 | 子页状态**不进 state**，进了就要改三处清洗，且两端会互相覆盖 |
| `normalizeMoney` | `state.money` 的清洗；`due = 0` 表示没有具体还款日。**`clearedAt` 不在白名单里**——结清态一律看 `balance <= 0`，不要指望这个字段存活 |
| `moneyDebtsSummaryHtml` | 债务页底部汇总；分母是初始总额，平均年化按余额加权 |
| `moneyLogView` | 还款记录页。**v312**：日期跨年补年份——今年内仍 `MM-DD`，往年显示 `YY-MM-DD`（`25-06-05`），跨年行带 `.is-old`。列宽 **所有行统一 56px**（每行 `.mlog` 是独立网格，只给 `.is-old` 加宽会让债名错位） |
| `moneyPlanView` 的多还列表 | **v312**：渲染前过滤 `ym` 不合法的记录。`normalizeMoney` 会把非法 `ym` 清洗成空串，但空串仍会渲染出一行「— ¥1500」幽灵行；模拟层按 `ym === 当月` 匹配，空串永不命中，所以**只是显示噪声，不动数据** |
| `moneyOverviewView` 的 hero | **v312**：KPI 下加 `.mh-note` 口径说明——「已还」= 初始总额 − 当前欠款（含直接改余额），与「记录」页流水合计**不是同一个数**。改这里别删说明，两个「已还」会互相打架 |

**还款日四处口径必须一致**：`dayDebts`（页面日历）、`buildICS`（导出）、
`api/ics.php`（订阅）、`lb_schedule_debts`（企微提醒）。`due = 0` 四处都跳过。

测试：`verify-money-v88`(20) / `v89`(24) / `v90`(29) / `v91`(34) / `v92`(23) / `v94`(32) / `v95`(24)、
`verify-debt-card`(22)、`verify-budget-actions`(25)、`verify-money-intro`(24)。

**v312 起两笔既有失败（与清债逻辑无关，改前基线同样失败，stash 对照已确认）**：
`verify-money-v95` 的「流水分类名 700」（锁的是旧色号）、`verify-budget-actions` 的
4 条「三个动作同色」（锁的是 v113 时期按钮配色，现行设计已用蓝/红两色）。改这两处 UI 前先看它们。

---

## 5. 体重

| 位置 | 说明 |
| --- | --- |
| `viewWeight` | 页面：档案卡 → hero → 两栏（折线图 + 统计/体脂） |
| `weightLineChart` / `weightSummaryHtml` / `weightFatPanel` / `weightFatSpark` | 图表与右栏两块 |
| `normalizeWeightRecord` | 记录清洗；`fat` 可选、0 表示没量 |

折线图 viewBox 是 600×340。**改高度会让写死坐标的断言失效**，测试里从 viewBox 推边界。

测试：`verify-weight-chart`(27)、`verify-weight-fat`(21)、`audit-weight`(18)。

---

## 6. 随笔 / 用药

| 位置 | 说明 |
| --- | --- |
| `viewEssays` / `essayModal` / `saveEssayForm` | 随笔；正文是 `text` 字段 |
| `viewMeds` / `medById` / `medScheduledCount` / `medScheduledFor` | 用药；用药清洗走 `migrateMeds`，没有单独的 `normalizeMeds` / `doseCount` |
| `normalizeState`（`doses` 原样带过）/ `mergeStates`（`doses` 三层并集） | 用药合并单独写，不能和 `checks` 混在一起 |

测试：`verify-med-page` / `verify-med-form` / `verify-med-card` / `verify-med-collapse`、
`verify-stock-v31`、`verify-stockcheck-v40`。

---

## 6.1 运动（v179 起，当前最复杂的模块）

数据在 `state.modules.move`，含 `sports[]` 与 `records[]` 两个数组。**改动前先看 `docs/MOVE-FIX-PLAN-v197.md`**。

### 清洗与白名单

| 位置 | 说明 |
| --- | --- |
| `normalizeMoveSport` | 实例字段白名单：`tIdx`/`tVal`（目标档与值）、`freqKind`/`freqN`/`perDay`/`weekSel`、`recMode`/`fixedSteps`、`fields[]`、`distLocked`、`notifyOn`/`channels` |
| `normalizeMoveRecord` | 记录字段白名单 + **真实日期校验**；带 `updatedAt`（合并比新）、`deletedAt`（软删除墓碑，30 天后清理）、`pending`/`skipped` |
| `normalizeModule` / `normalizeModules` | 模块层清洗；外键原样带过，别被洗掉 |
| `MOVE_TYPES` / `MOVE_PICKABLE` | 模式库；`retired:true` 仍保留渲染（游泳/瑜伽），新建列表用 `MOVE_PICKABLE` 过滤 |

加模式 / 加字段要同步四处：`MOVE_TYPES`、记录白名单、补数据 `fieldsHtml`（已动态化）、统计 `moveStatsHtml`。

### 合并（并发口径，v198）

`mergeMoveModule(remote, local)` 单独写，**不能整块取新**：

- `sports` / `records` 都按 `id` 并集合并；只有一端有的直接保留。
- `records` 墓碑优先：任一端有 `deletedAt`，合并后就是删掉的，不会被旧数据复活。
- 两端都有时比 `updatedAt`，新的一侧胜出。
- 模块级配置字段整体取较新的一侧。

### 打卡状态机（v181）

非步数打卡先落一条 `pending` 记录并弹数据表单；`movePendingRec()` 找到待填记录时主按钮锁成「记录数据」，「补数据」入口换成「撤销这一次」。填完或点「跳过不记录」（二次确认后置 `skipped`）才放行下一次。记录字段的 `pending` / `skipped` 老数据默认 false。

- `moveRecords()` 过滤墓碑；页面一律用它，不直接读 `m.records`。
- `moveStalePendings` / `moveUnfinishedRecs`：跨天 pending 与「跳过 + 待填」近 30 天列表。
- `closeModal()` 对 `data-must-settle="1"` 的待填弹窗禁止 ESC / 遮罩关闭。

### 统计口径（v197，改前必读）

- `moveStatAgg`：步数是**打卡数据**，跳过也计；时长 / 距离 / 心率等是**运动后数据**，跳过不计。`pending` 单列，不算「有详细数据」。
- `moveStatBounds`：all 范围的起点按**当前模式**最早记录，不用全局最早。
- `moveStatDayScore`：有详细时长按时长；纯步数按 100 步 ≈ 1 分钟折算（否则步数和时长画进同一张热力图会整片全红）。
- 非步数达标 = 当天记录数 ≥ `weekly ? perDay : freqN`；步数按累计步数 ≥ `tVal`。
- 休息日不纳入考核（`moveMet`）：所有实例当天都按计划休息时返回 true。

改 `met` / `dayStats` / `rateOver` / `habitDayAcc` 相关口径时，**同步 `algoModal`**，运动统计也一样。

测试：`verify-move`(基础) / `verify-move-compat-v176` / `verify-move-chan-v177` /
`verify-move-freq-notify-v178` / `verify-move-modes-v179` / `verify-move-flow-v181` /
`verify-move-lock-v183` / `verify-move-rules-v184` / `verify-move-full-v185` /
`verify-move-fixes-v197`；合并逻辑另有 `e2e/test-merge.mjs`。

**手写 / 导入运动假数据时的三个硬约束（2026-12-06 实测踩过）**：

1. `sports[].tIdx` 必须在 `MOVE_TYPES[key].targets` 长度内 —— `steps`/`rope`/`strength`/`ball` 只有 1 档（`tIdx` 只能是 0），`run`/`walk`/`ride`/`swim` 有 2 档（距离 / 时长）。写超范围会被 `normalizeMoveSport` 打回 0。
2. `records[].sportId` 必须指向**真实存在的实例 id**。只写 `key` 不写 `sportId` 时，`moveSkippedRecs` / `moveStalePendings` 会退回按 `key` 匹配；一旦写了 `sportId` 却对不上任何实例，这条记录就**永远不会**产生「待补」提示，也进不了补数据列表。
3. 待补胶囊有两个来源：`moveSkippedRecs`（近 6 天内 `skipped`）+ `moveStalePendings`（`pending` 且 `d !== 今天`）。**今天的 pending 不进胶囊**，由卡片主按钮「记录数据」接管——造数据时想看到胶囊，pending 的日期必须早于今天。

---

## 7. 日历与提醒（三处口径）

同一条规则要在**三个地方**成立，改一处必须改另两处：

1. 前端 `buildICS`（下载 .ics）与页面日历 `dayDebts`（还款日）；**没有 `dayHabits`**，习惯提醒不进页面日历
2. `api/ics.php`（订阅地址）
3. `api/schedule.php` 的 `lb_schedule_notices` / `lb_schedule_debts` / `lb_schedule_countdowns`（企微推送；倒数日 v242 起带 notify 总开关 / notifyNote / 渠道下发）

**倒数日（v313 前端 / v314 后端）**：三处口径统一为「**只出目标日当天**」——提前档位（`remindDays`）只决定推送，不进页面日历格（`dayCountdowns`）、也不进 .ics（两处都只按 `cdCycle` / `lb_cd_target` 的下一次日期生成一条事件）；每年重复用 `RRULE:FREQ=YEARLY`，2/29 平年落 2/28。页面日历的显示**不受通知开关影响**（`on` / `notify` 只管通知），只受模块开关 `isModuleOn('countdown')` 约束。`lb_cd_target` / `lb_cd_nth` 定义在 `api/ics.php`，由 `schedule.php` require 复用。**v314 起后端三处已上线**（`lb_schedule_countdowns` 带模块闸 + 每年换算，`api/ics.php` 出倒数日事件，`push.php` 认五个模板变量）。

`lb_schedule_day` 被前两处复用，**不要把提醒塞进去**，否则订阅里会多条目。

测试：`e2e/test-ics.php`(64)、`e2e/test-schedule.php`(130)、`verify-ics-subscribe`(9)、`verify-ics-ui`。

---

## 8. 统计

| 位置 | 说明 |
| --- | --- |
| `viewStats` | 6 块：总览 / 习惯 / 用药 / 戒烟 / 体重 / 任务完成度 |
| `statsSegHtml` | 分段控件；`stats-habit-tab` 与 `stats-med-tab` 的选项在 `viewStats` 里 |
| `monthReviewBody` | 本月回顾 |

**改 `met` / `dayStats` / `rateOver` / `habitDayAcc` / `taskStats` 必须同步 `algoModal`**。

测试：`verify-stats-v80`、`verify-batch3`(60)、`verify-algo-modal`、`audit-contrast-v33`。

---

## 9. 导航 / 布局 / 主题

| 位置 | 说明 |
| --- | --- |
| `NAV` / `MORE_PAGES` / `orderedNav` | 18 个页面；手机上部分进「更多」抽屉 |
| 倒数日入口（v313） | 独立页 `countdown`，导航顺序 **日历 → 倒数日 → 统计**（同属「回顾」组）。三处同步：`VIEWS`、`NAV`、`MORE_PAGES`；模块关闭后入口隐藏（`orderedNav` 的过滤名单要加 `countdown`）、书签回仪表盘（`render()` 兜底名单同步）。日历页页头两个 `head` 各有一个「倒数日 →」按钮（`data-nav="countdown"`） |
| 布局值域（v298） | `top`（旧顶栏，兼容不出卡）/ `flat`（平铺）/ `framed`（留白）；旧 `wide` 读取时归一为 `flat`。设置页只出「平铺 / 留白」两张卡，当前是 `top` 时追加兼容卡 |
| 内容宽度（v298） | **唯一来源 `--shell-max`**：`top`/`flat` = `none`，`framed` = `1600`。定义在 `theme-v2.css` 顶部；`app.css` 里的 1240/1200 已被主题层覆盖，别再去那里改 |
| 侧栏壳（v298） | `.shell-top`（固定 60，菜单键/页名/搜索/＋/铃铛/明暗/账号）+ `.sidebar`（`fixed; top:60; width:280`）+ 主区 `padding-left` 过渡。折叠走 `body.side-collapsed`，状态存 `lifeboard.side`，**两套布局共用** |
| 侧栏动效（v298） | 菜单项悬停向右位移 4px（`transform`）+ `--surface-2` 高亮，200ms `cubic-bezier(.16,1,.3,1)`；选中项 `::before` 3px 左条常驻。改值时注意壳规则带 `:root:is(...)` 权重，折叠态要同等前缀才盖得住 |
| 常驻卡列数（v299） | `.vital-grid`（今日页真正用的容器）在 `theme-v2.css` 的「7b」节：默认 2 列、`≥1200` 3 列、`≥1700` 4 列、`≤720` 1 列；**`≥1900` 且 `data-layout="flat"` 时 5 列**（`:root[data-layout="flat"]` 权重高于裸 `.vital-grid`，`framed` 不受影响仍是 4 列）。实测 flat 1920/1980/2280 = 5 列，framed 全程 4 列 |
| 顶栏铃铛角标（v300 / v304） | 数字 = `todayTodoItems().length`（**今天还没做完的业务事项**，与发信排程彻底解耦，不看板块开关 / 免打扰 / 渠道勾选）。口径：用药今天每个未服时刻、待办今天到期（`taskHitsDay`，含每月重复按「几号」展开）+ 已逾期（**仅单次任务**）、习惯今天该做（`habitDueOn`）且没做满（用药类习惯不重复计、戒烟与运动不计、**每周 N 次型计入**）、倒数日今天到期、清债今天是还款日（每笔各一项）；功能模块关闭整块不计；小结与自定义公告不计。排序：用药已过点 > 待办已逾期 > 用药未到点 > 习惯未到点 > 其他。**点「今日不再提醒」数字保留**，只加 `.is-muted` 把红色降级为中性色（`surface-3` 底 + 正文色字 + 发丝描边），跨天自动恢复；超 99 显示 `99+`。今日页提醒条（`remindItems` 口径：9 点后、已到点、最多 3 条）**保留不动**，与角标不同源。**v301**：喝水 / 478 只有「用户有相关设置」才计入（`updatedAt ≠ createdAt`）。**v302**：待办逾期排除重复任务（与提醒条同口径；注意规范化层只保留 `repeat = monthly`，其它值一律归一为 `none`）、习惯改用 `activeHabits + habitDueOn + moduleHabits`（不再用 `assessmentHabits`，它会排除每周 N 次型）。**v304（陛下定 Q1-C）**：角标改为**未读优先**——有未读显示 `notifyLog` 未读条数（红），无未读回落今天未完成数并加 `.is-muted`；`.is-muted` 条件 = `未读为 0 \|\| remindDismissedOn()`。点铃铛（`shell-remind`）由「跳第一项 + toast」改为**开通知中心面板**（`notifyCenterModal`），跳转能力由面板内条目点击承担 |
| 站内通知中心（v304） | 新顶层字段 **`state.notifyLog`**（必改三处：`normalizeState` / `mergeStates` / `repairBackup`，漏第三处会删数据）。结构 `{ items: [{id, key, kind, view, title, body, at, readAt, doneAt}], updatedAt }`，`id = todayTodoItems 的 key + '|' + 日期`。**已读 / 全部已读进 state 同步云端**（`notifyLogMarkRead` / `notifyLogReadAll`，Q5-A 全部已读=全部未读）；合并按 id 并集、`readAt` / `doneAt` **取较晚**（Q6-B）。写入 = `notifyLogSync()` 巡检（Q3-A：现有 1 分钟定时器 + 每次 `render()` 尾部各跑一次，幂等，稳态不写 state）；完成态 = **巡检推断**（Q10-A：只推断当天 + 模块关闭不算完成，两条保护）；裁剪 = `notifyLogPrune()` 保留最近 30 天且最多 200 条（Q4，Q9 不做手动清空）。面板 `notifyCenterModal` 挂 `openModal` 的 `.modal-card.nc-card`（Q2-A 居中弹窗，窄屏贴底 bottom sheet），样式在 `theme-v2.css` 的 `.nc-*`；条目点击 = 标已读 + 关面板 + `goView(view)`。不做筛选（Q8）。站内面板只展示、不外发，**不走通知路由**。e2e：`e2e/verify-notify-center.py`（41 项），纯函数走 `window.__lbNotifyLog` 钩子（`norm` / `merge` / `prune` / `snapshot` / `sync`）。**v305（陛下定）**：窄屏（≤700px）今日页 Hero **右上角**新增通知中心入口 `heroNotifyEntryHtml()`——铃铛与日期行对齐、贴右边缘；「待办 N 条」胶囊保留、环形进度位置不动；**PC 桌面端不设**（`theme-v2.css` 默认隐藏 + ≤700px 显示）。角标与顶栏同口径，并由 `heroNotifyEntryRefresh()` 在巡检写入 / 已读 / 全部已读三处就地刷新（render 时流水还是空的，只靠渲染会漏首次角标）。网格：`app.css` 的 ≤700px 段首行由 `"date date"` 改 `"date nc"`，`.hero-nc-slot{grid-area:nc;justify-self:end;align-self:center}`。**残留缺口：701–1100px 仍无入口**（顶栏壳在该区间退场、Hero 入口只到 700px） |
| 弹窗关闭口径（v244） | `openModal` 里遮罩 mousedown 只在「非表单弹窗」注册：卡片是 `<form class="modal-card">` 或带 `data-keep-open="1"`（账号资料、盘点库存两个 div 型特例）时**点遮罩不关**，防填一半误触丢失；**ESC / 取消 / × / 保存后自动关全保留**。新增表单弹窗默认自动被拦（判据是 `<form>`），div 型有输入的要补 `data-keep-open`。`closeModal` 的 `data-must-settle` 强制逻辑（运动补数据）不变。**v280 起改为「有改动才拦」（空表单点遮罩可关），见日志 v280**。**v306**：flat / framed 下居中弹窗 `max-height:calc(88vh - var(--shell-top-h))`（通知中心面板为 `min(680px, calc(88vh - var(--shell-top-h)))`）——高度接近 88vh 时居中后的顶部会伸进 60px 固定顶栏，扣掉顶栏高度后视口 ≥500px 时 `top ≥ 60px` |
| 主题 | **只有 1 套**（暖纸 / 白卡 / 一支红笔），分浅色与深色两态；v135 起六套皮肤机制已全部删除 |
| 明暗切换 | `<html data-theme="light\|dark">`，首屏内联脚本按 localStorage 设置（v2 起**取消按时间自动判断**），防闪白 |
| 主题样式位置 | `assets/theme-v2.css`（唯一主题，加载在 `app.css` 之后） |

**CSS 顺序**：`assets/app.css` → `assets/theme-v2.css`。主题层在后加载，会压掉 `app.css` 的裸类名，
自定义按钮样式要考虑这层覆盖（旧皮肤时代要带 `:root[data-skin]` 前缀，该机制已删除）。

对比度：`audit-contrast-v33`（页面）、`audit-stock-contrast`（弹窗）、`audit-cmd-contrast`（命令卡）。

---

## 8.9 主题层的约定

| 规则 | 说明 |
| --- | --- |
| 主题**只改令牌与笔触** | 在 `assets/theme-v2.css` 覆盖变量与必要组件，不写页面结构和数据逻辑 |
| 规范出处 | 根目录 `DESIGN.md`（v2）；`docs/design/THEME-V2-PLAN.md` 是需求与执行记录 |
| 焦点轮廓 | **只在 `app.css` 定义一次**，不要在主题层复制 |
| 新增组件 | 样式只写 `app.css`；改完跑三套对比度审计 + 明暗两态截图比对 |
| 历史教训 | 旧皮肤层曾有 76 条重绘组件的规则，所以现在禁止在主题层重绘组件 |

## 9.0 静态资源缓存（v128）

| 位置 | 说明 |
| --- | --- |
| `index.html` 的 `<link>` | 全部带 `?v=NNN`，与 SW 版本一致。**改版本时必须同步改这里** |
| `service-worker.js` 的 `VER` | ASSETS 里统一拼 `?v=' + VER` |
| SW `install` | 逐个 `fetch(..., {cache:'reload'})` + `cache.put`，**不能用 `cache.addAll`**（会吃 HTTP 缓存） |
| `tools/make_release.py` | 打包前校验 HTML 的 `?v=` 与 SW 的 `CACHE`/`VER` 一致，不一致直接拒绝 |
| `index.html` 的 SW 注册 | **必须带 `?v=NNN` 和 `updateViaCache:'none'`**，裸地址会因 HTTP 缓存永不更新（v131 踩过） |

踩坑：v127 发版后，同一账号在两个浏览器上一个样式正常、一个全丢——因为旧 CSS 被重新缓存进了新 SW。

## 9.1 任务编辑与子任务（v127；v246 抽屉化）

| 位置 | 说明 |
| --- | --- |
| `taskModal()` | **v246 起是右侧抽屉**（详见第 3 节）；类名仍统一 `tk-` 前缀，**别用 `ts-`**（与「任务完成度」组件冲突） |
| `taskSubs` / `taskSubsHtml` / `bindTaskSubs` | 子任务渲染与增删勾；数据在 `task.subtasks`（v246 起子任务**不加备注字段**，陛下定） |
| `taskSubsBar()` | 卡片上的进度条，`1/2` + 进度 |
| `taskFoldOpen()` | 折叠区默认展开的判定：有开始时间/时长/重复/通知变化就展开（v246 起真正接线） |
| 卡片点击 | **单击**开抽屉；原来的双击内联展开已移除 |
| `normalizeState` | 子任务规整：非数组补空、去空标题、补 id；v246 另做优先级 3→4 档迁移与 startDate/dueTime 补默认。**v287 起 startDate 只在「缺键」时补默认，空串保留**（单日模式「只设截止」靠它存住） |
| `PRIO_RANK` | 优先级排序统一用它（pendingTasks / dayTasks 都引用），别再写本地 rank 表 |

测试：`verify-task-subtasks.py`(41)、`verify-task-drawer.py`(47)。

## 9.2 注册

| 位置 | 说明 |
| --- | --- |
| `lb_reg_mode()` / `lb_reg_public()`（`api/bootstrap.php`） | 三种注册方式；兼容旧 `registration_open` |
| `api.php` 的 `register_code` | 发注册验证码；限流 60 秒 / 每天 10 条 / IP 20 条 |
| `api.php` 的 `register` | 按模式校验邀请码或验证码；验证码校验在 INSERT 之前 |
| `email_codes` 表 | 迁移 `2026-11-20_email_codes.sql`；只存 sha256、10 分钟、一次性 |
| 前端 | `cloudRegisterModal`（按 `data-mode` 渲两套字段）、`registerSendCode`、`regLabel()` |
| **const 撞名坑（v317 已修）** | `cloudDoRegister()` 里局部 `const mode = form.getAttribute('data-mode')` 与函数内 `mode = 'app'`（全局模式变量）撞名，赋值抛 `TypeError: Assignment to constant variable.`，表现是**「注册成功却提示注册失败」**（账号已建成、能登录）。该 bug 由 v126 引入、存在 18 天。局部变量已改名 `regMode`——**以后在 `cloudDoRegister` 里新增局部变量别再叫 `mode`** |

测试：`verify-register-code.py`(22)。

## 9.3 站点邮件与找回密码

| 位置 | 说明 |
| --- | --- |
| `lb_site_mail_cfg_load` / `_save`（`api/mailer.php`） | 站点级发信配置，存 `app_settings` 的 `site_mail_*` |
| `lb_site_mail_send()` | **只给注册确认和找回密码用**，别接到提醒调度里。v268 起加 `$html` 参数（走 multipart，纯文本 part 仍在），站点邮件也能用 HTML 卡片 |
| `lb_site_mail_tpl_load` / `_save` / `_reset`（v268） | **站点邮件模板**：注册验证码 / 找回密码链接两封邮件的文案，**管理员一份、全站共用**，存 `app_settings` 的 `site_mail_tpl`。变量：`{验证码} {重置链接} {有效期} {站点名} {用户邮箱}`。**关键变量缺失直接拒绝保存**（验证码场景必须含 `{验证码}`、重置场景必须含 `{重置链接}`）——模板坏了等于全站收不到验证码 |
| `lb_site_mail_tpl_render` / `_html_body`（v268） | 渲染模板 → 主题 / 纯文本正文 / HTML 卡片。正文文本一律转义；`{重置链接}` 在 HTML 卡片里是**可点链接**（只允许 http/https）。模板缺失或渲染异常 → 回落内置默认文案 |
| `api.php` 的 `password_forgot` / `password_reset` | token 存 sha256、30 分钟、一次性；防枚举 |
| `password_resets` 表 | 迁移 `2026-11-20_password_reset.sql` |
| 前端 | `forgotPasswordModal` / `passwordResetModal` / `checkResetToken` / `siteMailPanelHtml` |

测试：`verify-site-mail.py`(25)。

## 9.4 通知与提醒

| 位置 | 说明 |
| --- | --- |
| `lb_schedule_day` 等（`api/schedule.php`） | 算出「某天几点该提醒什么」；只产出事件，不发 |
| 习惯 weekly 排程（v288） | 每周 N 次不再「只进日报」：`api/schedule.php` 与 `api/ics.php` 都改成**每天**按 `notifyPlan.weeklyTime`（默认 20:00）产出/进日历，按「**本周一至今 `checks` 累计 ≥ perWeek**」当天起停推、下周一自动恢复；正文 = `每周N次 · 已完成 x 次 · 还剩 y 次未完成`（经模板 `{正文}` 渲染）。ICS 无法表达「本周达成即停」，达成后日历仍有条目（陛下 2026-12-03 拍板：无所谓）。同版修 `api/ics.php` 的 `$emit` 倒序 bug：原来「边发边推」，当天已过点的时刻会写一条过去事件、当天未到的时刻一条都不出（与前端 `buildICS` 相反），现在统一为先推进到下一次再写 |
| 事件字段（v211） | 13 个产出点统一带 `source`（med/task/habit/water/move/breathe/report/notice/countdown/debt）+ `priority`（紧急/当日/日常）；任务另带 `tag`/`taskPriority`，习惯带 `habitType`，运动带 `sport`，还款带 `due`。**只增不改**，去重键仍是 `日期\|kind\|id\|时间`；`push_preview` 已对齐五源并透传这些字段 |
| `lb_push_tick_run()`（`api/push.php`） | 每分钟调度。发送前过板块闸门（基础板块 on=false 整条跳过、渠道按 11 板块矩阵过滤）；文案走模板渲染 |
| 通道 | `wecom`（企业微信）、`mail`（邮件）。加通道只需往 `$senders` 里加一项，不动调度核心；`browser` 只是板块数据列，服务端不发送 |
| 去重 | `push_sent` 唯一键 `(user_id, slot_key, channel)`。**channel 列必须迁移**，否则多通道互相顶掉 |
| `tools/push_tick.php` | cron 入口，传两个通道；输出带通道标记 |
| `lb_notify_boards_load` / `_save`（v211） | 11 板块 × 3 渠道，存 `{"boards":{...}}`；模块五板块不存 on；旧 7 类扁平读取时原地迁移（habit 渠道继承给 water/move/breathe）。`lb_notify_prefs_load/_save` 保留为旧 7 类兼容层 |
| `lb_notify_kinds()` | 七种事件类型，**必须与 `schedule.php` 产出的 kind 一致**（notice / debt 容易写错） |
| `lb_notify_merge_med()` | 同时刻的用药合并成一条；只动 `med`，合并后 id 为 `batch_<time>`；v211 起合并结果保留 source/priority；v257 起另带 `medName`（各味药名用「、」拼接，供 `{药品名称}` 变量）；**v265 起合并结果带 `channels`＝各条渠道的交集**（否则「A 只发企微、B 只发邮件」合并成一条会把两边都发出去） |
| `lb_notify_quiet_cfg` / `_save`（v211） | 免打扰 `{on,start,end}`，默认关 + 23:00–07:00；旧 `'1'/'0'` 兼容；`lb_notify_in_quiet($hm,$start,$end)` 支持跨夜 |
| 渠道一键开关（v284，前端） | 通知路由页「免打扰时间段」行右侧三个开关（企微/邮件/浏览器），一键把该渠道在**所有板块**全开/全关；状态＝全开才 ON（`notifyChannelAllOn`）；开启先过 v266 配置门（未配置不动作）、关闭直接生效，改完立即 `notifyRouteSave` 保存 |
| 板块总控自动保存（v285，前端） | 「板块总控」所有改动（板块启用开关 / 渠道勾选 / 免打扰开关 / 免打扰与小结时间 input）改动后即 `notifyRouteSaveCore(true)` 静默保存，**无「保存通知设置」按钮**（改说明「改动自动保存」）；`notifyRouteSave` = `notifyRouteSaveCore(false)` + render（仅全局总开关用，弹「已保存」提示） |
| `lb_notify_tpl_load` / `_save`（v211） | 文案模板存 `notify_tpl_<uid>`：`{scenes:{…}, mail:{color,footer}}`，11 场景白名单，零迁移。**v284 起 `mail.color` 支持任意 hex（`#RRGGBB`）**，旧四关键字仍兼容，校验走 `lb_mail_color_ok` |
| `lb_notify_text_render`（v211 / v257） | 模板渲染：**11 个变量**（v257 加 `{药品名称}`），source 优先、kind 兜底；**不做转义**（转义只在邮件 HTML 分支）。v257 的 `{药品名称}` 只给药名本身——值来自排程条目新增的 `medName`（`api/schedule.php` 用药段两处产出：时段条 + 复诊条；同刻多药合并后由 `lb_notify_merge_med` 用「、」拼接）。不要拿 `{正文}` 代替它：正文带剂量、单位与服药时刻 |
| 模板变量扩充 · 批 2（v296） | 新增 3 个运动变量：`{运动模式}` `{运动目标}` `{上次运动}`。`api/schedule.php` 新增 `lb_move_meta()`（**PHP 侧最小模式表**：name + targets 的 field/unit，顺序与前端 `MOVE_TYPES` 对齐，**加模式要同时改两处**）、`lb_move_last_value()`（上次记录，排除 `deletedAt` 墓碑 / `pending` / `skipped`，与 `moveStatAgg` 同口径）、`lb_move_num()`；运动事件带 `moveName/moveTarget/moveUnit/moveLast`。变量条：运动场景 11→14。**踩坑**：这三个助手必须写在文件级——写进 `lb_schedule_notices()` 体内会变成「每次调用重新声明」，第二次调用直接 Fatal |
| 数据列表行映射（v297，前端） | `notifyPlanRows()` 原来是**白名单拼行**：`tag` / `taskPriority` / `dueTime` / `subtask*` / `target` / `unit` / `count` / `deadline` / `move*` / `date` 全被丢掉。表现＝**点任一张卡片后，变量对照表里这些行突然变空**、模板预览也跟着空（不点卡片时回落到原始 `notifyPlan` 对象，所以看不出来）。改为 `Object.assign({}, it, {归一化字段})` 整条铺开，以后 `push_preview` 再加字段这里不用跟着改。**新增事件字段时，这个映射是第 6 个要检查的点** |
| 模板变量扩充 · 批 1（v295） | 新增 9 个模板变量：`{任务截止}` `{任务优先级}` `{标签}` `{子任务进度}` `{习惯进度}` `{习惯剩余}` `{习惯截止}` `{日期}` `{星期}`。字段来源：`api/schedule.php` 待办段（`dueTime`/`subtaskDone`/`subtaskTotal`）、习惯两条路径与喝水/478（`target`/`unit`/`count`/`deadline`）；`{日期}`/`{星期}` 由 `push.php` tick 与 `api.php` 的 `push_preview` **统一注入**事件（五个产出点不必各改一遍）。渲染在 `lb_notify_text_render` 的变量表里，口径：`{任务截止}` 方案 A（`今天 18:00`/`今天`，因为排程只挑 due=当天）；`{习惯进度}`/`{习惯剩余}` 仅 `target>1` 才给数字。**新增事件字段必须同步 `push_preview` 白名单**，否则前端预览拿不到值 |
| 变量按场景过滤（v291，前端） | `notifyRouteTplUserBodyHtml()` 的变量条与对照表共用一份数组：`{药品名称}` / `{服药方式}` **只在 `notifyTplScene === 'med'` 时输出**，其余 10 个场景只列 9 个通用变量。**`notifyTplVars()` 的键不能删**——删了历史模板里残留的占位符会被当未知变量原样露出（值仍为空串即可）。后端 `lb_notify_text_render` 的 11 键映射不变，非用药事件本就取到空串 |
| `lb_notify_board_of`（v211） | 事件 → 板块 id；habit 三兄弟靠 source 区分 |
| `lb_notify_effective_row`（v216 实例优先 / 批 4 交集 / v265 空数组语义） | 事件生效配置：move 板块带 sport 时实例优先（实例渠道**替换**板块，不是交集）；**habit/task/debt/med/countdown 五板块走「事件自带渠道 × 板块渠道」交集**（v242 起补齐 med/countdown），交集空则全关；level=board/instance/habit。**v265：事件渠道是空数组 = 「此条一个渠道都不走」，不再回落板块默认**；只有键不存在（老数据）才回落 |
| 弹窗通知三件套（v242） | habit/task/med/debt/countdown 五弹窗统一「notify 总开关（`data-role="notify-switch"`，document 级 click 委托）+ `notifyPlan.channels` 渠道勾选 + `notifyNote` 备注」；倒数日弹窗（`countdownModal`/`saveCountdownForm`/`normalizeCountdowns` 白名单 + `remindItems` 倒数日本地条目 + `remindKind` 的 `cd-` 前缀映射）为 v242 补齐 |
| `lb_mail_smtp_send` / `lb_notify_mail_card`（v211） | 邮件支持 `multipart/alternative`：纯文本 + HTML 卡片两个 part；卡片内联样式，配色/页脚取模板；旧 5 参调用不变，第 6 参可选 HTML。**v284 起主题色走 `lb_mail_color` 解析任意 hex**（旧四关键字仍兼容，非法值回落默认蓝）。**v285 起加明序 logo（`lb_mail_logo_img` base64 PNG 内嵌）；v286 起头部改「logo + 标题」同行**——标题即文案编辑部的 title，站点名不再作可见文字（仅留 logo `alt`），logo 取不到时标题退化为单独一行 |
| `lb_notify_report_load` / `_save` | 每日小结三个时刻，空串 = 不发；非法值拒绝写入 |
| `lb_push_log_add`（v267 加 `$once`） | 写推送日志。**`$once = true`：同一 `(slot_key, channel)` 只记一条**——给「渠道没配置」这类每分钟都会重判的失败用（企微未配置 / 邮件未开启），否则历史里同一条提醒会堆出一串一模一样的失败 |
| `lb_push_log_list`（v267 折叠） | 按 `slot_key` 聚合历史。**同一 `(提醒, 渠道)` 的多次尝试折叠成一行**并带 `tries`（尝试次数）；SQL 按 `at DESC` 排序，先读到的是最新那次，留它当最终状态。数据库仍每次留痕，折叠只发生在展示层 |
| `notifyChannelState` / `notifyChannelReady`（v266） | **渠道配置检测**：企微＝地址非空且启用；邮件＝启用＋host＋user＋授权码；浏览器＝系统权限 granted。**未授权与被系统拒绝分开说**（后者站内无解，不给「去开启」按钮）。同步版看已加载的配置，异步版先把配置拉下来再判 |
| `notifyBoardGate`（v266） | **板块两道门**：模块类板块（med/water/move/breathe/quit）的启用派生自 `isModuleOn()`，其余板块看 `boards.<id>.on`；再查 `boards.<id>.channels[渠道]` 是否开着。任一不过 → 「该功能未开启通知」/「该通知渠道未启用」 |
| `notifyUncheck` / `notifyGuardChannelsIn`（v266） | **勾选拦截与历史态修正**：勾选时过三道门（配置 → 板块 → 渠道），不过就取消勾选并弹提示（带「去开启」）；打开旧条目时把已被拦下的渠道取消勾选 + `.chan-warn` 黄条说明。取消勾选要派发一次 `change`，否则习惯弹窗的 `schedDraft.channels` 留着旧值。`MutationObserver` 盯着 `[data-channel]` 出现的区块，五个弹窗一套逻辑 |
| `notifyItemsUsingChannel`（v266） | 关渠道前算「今天有多少条提醒会走它」，用来提示「关闭后 N 条提醒将不再走该渠道」 |
| `.chan-warn`（v266，theme-v2.css） | 渠道被拦下的黄条样式（走 `--gold-soft` / `--gold-ink`，明暗两态都成立） |
| `lb_schedule_reports($state, $date, $times)` | 第三参数可选，不传用默认 08:20/12:30/20:00（旧调用不受影响） |

测试：`test-push-tick.php`(44) / `test-notify-channel.php`(18) / `test-mailer.php`(44) / `test-habit-notify.php`(82，五模块新通知逻辑专项：矩阵/交集/复诊/三层闸/多趟/倒数日)。

## 9.5 账号与资料

| 位置 | 说明 |
| --- | --- |
| `cloudAccountModal` | 账号资料弹窗：名称、邮箱、改密两段。**不是 `<form>`**，两个按钮各自 `data-act` |
| `cloudDoSaveProfile` / `cloudDoChangePassword` | 分别读卡片里的字段，各自校验 |
| `api.php` 的 `profile_save` | 名称 1–40 字、邮箱格式 + 唯一性；改邮箱不踢会话 |
| `api.php` 的 `change_password` | 旧密码校验 + 新密码 ≥8 位 + `session_epoch` 递增（其他设备失效） |
| 入口 | 三区左下角 `.su-card`（整卡可点）、设置页「资料」按钮 |

测试：`verify-profile.py`(20)。

## 9.6 用户管理改版（v248）

| 位置 | 说明 |
| --- | --- |
| `adminPanelHtml` | 列表行收窄为「信息 + 状态徽标 + 管理」单按钮；行内不再有 reset/toggle 按钮 |
| `adminUserModal(id)` | 单用户管理对话框（v248）：**紧凑单列**（陛下定：不要分割卡片、不要滚轮）——账号信息（角色下拉 + 只读时间）/ 账号状态 / 修改用户名 / 重置密码 / 重置邮箱 各一行，小标题行内联状态徽标，720px；`data-keep-open="1"` 点遮罩不关（v244 口径）；自己的角色下拉禁用 |
| `adminUserUpdate(payload, errId, okText)` | 统一提交：写回 `adminState.users`，失败写进各区的错误行 |
| `adminDoRename` / `adminDoResetPassword` / `adminDoResetEmail` / `adminDoToggleStatus` | 四个动作 handler；重置邮箱成功后原地更新标题与只读邮箱，状态切换原地刷徽标与按钮 |
| `api.php` 的 `admin_user_update` | 新增 action：`set_display_name`（trim 后 ≤40 字，留空清空）、`set_email`（格式 + 全站唯一 + 统一小写，对齐 login 口径）、`set_admin`（不能改自己，`cannot_demote_self`）；原 `reset_password` / `set_status` 不变 |
| `tools/local-dev.py` | mock 的 `admin_user_update` 同步五个 action 分支 |

已删除：`adminResetModal` / `adminDoReset` / `adminToggleUser` 与 submit 委托里的 `admin-reset-form` 分支（先 grep 过 e2e，无选择器引用）。
预览稿 `docs/用户管理预览.html`（静态假数据）与前后对比页 `docs/用户管理改版对比.html`。

测试：新增 `verify-admin-user.py`(43)；`verify-api-http`(33)、`verify-register-code`(22，含面板入口)、`verify-modal-backdrop`(28) 照跑。

## 9.7 官网 home.html 与工作台的关系（v316 起，方案 C）

| 位置 | 说明 |
| --- | --- |
| `home.html` | 独立官网（约 7200 行，单文件，CSS/JS 全内联）。设计稿 `_preview-landing-d-warm.html` **保留不动**——改官网就改 `home.html`，别再改设计稿 |
| 入口 | nginx `index home.html index.php index.html …`：`/` → 官网，`/index.html` → 工作台。**仓库内没有 nginx 配置**，改配置要去宝塔面板；配置模板在 `产品页/nginx-todo.csl88.top.conf` |
| 登录态 | 同域 session cookie（`path=/`、SameSite=Lax、httponly）。官网与工作台天然共享，**后端零改动** |
| 官网接口 | `me` / `login` / `register` / `register_code` / `password_forgot` / `password_reset`，全部带 `X-CSRF-Token`；每次提交前先 `me` 刷新 csrf（登录会 `session_regenerate_id`，旧 token 失效） |
| `goHome()` | 唯一的「跳官网」入口，在 `index.html` 的 `mode` 定义处。**两处豁免**：`IS_LOCAL_HOST`（localhost / 127.0.0.1 / \[::1\]——174 个 e2e 脚本未登录打开 index.html 后要点 `[data-act="cloud-login"]`，跳走会让它们第一步就失败且报错看不出根因）、`HAS_RESET_TOKEN`（`?reset=1&token=` 长度 ≥32，token 只在地址栏，跳转会丢） |
| 调用点 | `cloudInit()` 未登录 / 连不上服务器；`cloudLogout()` 退出登录；`handleCloudError()` 的 401 分支（v317 加） |
| 死循环防护 | 判定以 `cloudFetchMe()` 的服务端结果为准，**不看前端缓存**。官网检测到已登录会 `location.replace('index.html')` |
| 重置链接 | `api.php` 用 `lb_site_url().'/?reset=1&token='` → **指向根路径**。官网（`#reset-form`）与工作台（`checkResetToken()`）各有一套处理，改一处要同步另一处 |
| SW 缓存键 | navigate 必须按 `origin + pathname`（去 query）。写死 `'./index.html'` 会让官网与工作台离线缓存互相覆盖；去 query 是为了不让 `?reset=1&token=` 进缓存 |
| 旧首页 | 主站 `landingHtml()` **只在本地 host 渲染**（e2e 脚本点登录按钮要用）；线上未登录一律跳官网。**主站旧登录弹窗 `data-act="cloud-login"` 永远别删** |

测试：官网 17 项端到端 + 10 组宽度×主题（自建脚本在 `.preview-shots/`，未进 `e2e/`）。

---

## 10. 云同步 / 备份

| 位置 | 说明 |
| --- | --- |
| `cloudPush` / `base_rev` | 乐观锁；冲突时 `mergeStates` 自动合并，**界面无提示** |
| `mergeStates` | `habits` 以云端为主、本地只补新增 id；`checks` 按天取较大值 |
| `mergeStates` · 倒数日（v313） | 条目按 `id` 并集，**同 id 按 `updatedAt`（数值毫秒）取较新**，否则一端刚改的颜色 / 分类 / 置顶会被另一端旧快照盖回；老条目无 `updatedAt`（=0）仍是云端为主。`modules.countdown` 也走「按 `updatedAt` 取较新」（`MODULE_KEYS.concat(['countdown'])`），它**不在 `MODULE_KEYS` 里**——`normalizeModules` 单独清洗、`setModuleOn` 单独写 `{on, updatedAt}`，别套 `moduleDefaults` |
| `repairBackup` | 导入时的清洗；不认识顶层键要原样带过（别退回白名单） |
| 导出 | 全量 `JSON.stringify(state)`，设置页那个就是完整备份 |
| **同步失败不切 landing（v317）** | `cloudSyncFromServer()` 里 4 处 `mode = 'landing'` 已全部去掉：同步失败停在 app 模式显示 `cloud.error` 与重试入口，不再渲染已废弃的旧首页。401 由 `handleCloudError` 走 `goHome()`。`cloudDoLogin` / `cloudDoRegister` 把 sync 移出主 try——否则同步失败会被报成「登录失败 / 注册失败」，而账号其实已经登上/建好 |

测试：`verify-import-keep`(13)、`e2e/test-backup.php`。

---

## 11. 推送

| 位置 | 说明 |
| --- | --- |
| `api/push.php` | `lb_push_send(webhook, content, &$err, $type)`，签名被反射测试锁死 |
| `tools/push_tick.php` | 宝塔每分钟调用，**不能带 `--dry`** |
| `pushLoad` / `pushSave` | 面板在两处（设置 + 配置），搬家要同步重绘条件 |

测试：`e2e/test-push.php`、`e2e/test-push-tick.php`、`verify-push-ui`、`verify-push-lock`。

---

## 12. 发布清单

1. `service-worker.js` 的 `CACHE` 递增（改 CSS / JS / HTML 就必须）
2. 含 `db/migrations/` → **先跑 SQL 再传代码**
3. 含 `api/` → 同时传 PHP
4. `Todo-update.zip` 按 23 个文件重打（2026-11-18 起含 `assets/app.css`）
5. 线上核对 md5，不看部署记录

---

## 13. 升级判断与待办（2026-11-27）

| 文档 | 用途 |
| --- | --- |
| `docs/架构升级评估对照.md` | 外部《明序架构升级建议书》的逐条评估：哪些前提错了、哪些可采纳 |
| `docs/两万行单文件对策.md` | 单文件规模问题的三条路径与推荐做法 |
| `docs/组件规范与日期控件待办.md` | 组件规范 / 日期控件 / 动效规范的实施待办；落地后回头补进本表 |

---

## 14. 地图修改日志（只追加，不改旧行）

> 每次动本表**当场追加一行**，写清改了哪几节、对应什么代码改动、由谁发起。
> 作用：① 两个智能体/会话撞同一任务时，靠最后几条发现对方已动过，避免重复改或互相覆盖；
> ② 本表哪天又对不上代码了，能顺着日志定位是哪次改动漏同步。
> 纯问答与只读分析不记；只改文档也要记。日期取本机当天。

| 日期 | 代码版本 | 改了哪几节 | 改动摘要 | 发起方 |
| --- | --- | --- | --- | --- |
| 2026-11-27 | v202 | 表头 / 6.1 / 1 / 6 / 7 / 9 / 13 | 建表后首次校准：补运动整节、修 4 个死函数名、修主题口径、加版本表头与升级文档索引 | 会话：改动地图校准 |
| 2026-11-27 | v202 | 表头 / 14 | 加「开工两步约定」与本节修改日志，并在 MEMORY.md 写入开工必读规则 | 会话：地图智能体指导 |
| 2026-11-27 | v204 | 1 / 14 | 补 v204 戒除类主动打卡的判定入口（`QUIT_CHECKIN_FROM` / `quitNeedsCheckin`）与同步点；新增 `verify-quit-checkin`(15)、前后对比页 | 会话：戒除类自动打卡修复（与 v204 提交撞车，代码已由并行会话落地，本行补记导航与新验证） |
| 2026-11-27 | v204 | 0 / 14 | 通用铁律新增：表格对齐 / 批量格式化脚本跑完必须核对章节序列（`PRD-HABITS-V2.md` 曾被静默吞掉整章十三，体积与行数均未报警） | 会话：PRD 缺章修复 |
| 2026-11-27 | v205 | 表头 | 校正对应代码版本 v202 → v205（线上与本地均已 v205，本地领先 origin 4 个提交）；同批校正根 `README.md`、`docs/README.md` 里过期的页面数与行数 | 会话：版本号校正 |
| 2026-11-27 | v214 | 1 / 14 | 修 v204 回归：戒除类当天有失守时，「完成」按钮无法撤销（`met()` 失守短路 + `habit-ok` 只写 checks）。改为逐次撤销一条；`verify-quit-checkin` 15→21 项新增多次模式用例 | 会话：戒除失守撤销修复 |
| 2026-11-27 | v207 | 14 | 新增 `docs/通知路由方案汇总.md`（三渠道现状、11 类功能推送文案、缺口与建议）与 `docs/通知路由管理预览.html`（离线交互预览）；`e2e/check-doc-anchors.py` 的文档清单同步登记。纯文档，未动代码 | 会话：通知路由方案汇总 |
| 2026-11-28 | v220 | 1 / 6 | 小习惯 2.0 落地：sched 数据层+判定层+展示层+表单四选一；interval 以 anchor 分轮（不拿上次完成日推算）；月报排除周期型；兼容层还原 notifyFreq=weekly/monthly 旧语义；新增 verify-habit-sched(13) | 会话：习惯节奏落地 |
| 2026-11-27 | v207 | 14 | 汇总文档补功能→类目映射与三级优先级排序；新增 `docs/通知路由示例数据.json`（32 条 / 12 功能）；预览页接入数据筛选排序、点击载入解析与戒除对照项。纯文档，未动代码 | 会话：通知分类与示例数据 |
| 2026-11-27 | v207 | 14 | 预览页新增通知渠道总控（全局总开关 + 三渠道独立开关 / 多选 + 全开全关），拦截结果接入路由解析；汇总文档补第 8.7 节说明落地缺口。纯文档，未动代码 | 会话：渠道总控预览 |
| 2026-11-27 | v207 | 14 | 汇总文档新增第 9 节「实例级 / 模块级落地审计」：逐层完成度、按功能覆盖矩阵、P0/P1 问题清单与整改顺序（原第 9 节顺延为第 10 节）。只读审计结论落文档，未动产品代码 | 会话：通知路由落地审计 |
| 2026-11-27 | v207 | 14 | 预览页渠道总控复刻运动弹窗的配置检测：三渠道状态点 + 逐条检测反馈 + 模拟配置开关 + 选中高亮/未选中灰暗，检测结果参与路由拦截；汇总文档补配置检测落地语义。纯文档，未动产品代码 | 会话：渠道配置检测预览 |
| 2026-11-27 | v208 | 14 | 预览页新增文案模板编辑器（按场景改标题 / 正文 / 浏览器文案 + 中文变量插入 + 恢复默认）与邮件 HTML 卡片预览（纯文本 / 卡片切换、主题色、页脚、内联样式源码）；汇总文档补第 10.1 节与产品落地缺口。纯文档，未动产品代码 | 会话：文案模板与邮件卡片预览 |
| 2026-11-27 | v208 | 14 | 汇总文档新增第 11 节「模块启用 / 停用与通知路由合并方案」（单一板块数据源、存储方案 A/B、免打扰时间段、小结时刻、判定顺序）；预览页接入 11 板块总控、全局免打扰时段与每日小结时刻，拦截接入路由解析。纯文档，未动产品代码 | 会话：模块与通知路由合并 |
| 2026-11-27 | v208 | 14 | 预览页文案模板编辑器新增「变量取值」列表：九个变量跟随场景 / 数据项显示真实内容、可直接改并按项或场景分别保存、未引用变量给提示；汇总文档第 10 节与 10.1 节同步说明。纯文档，未动产品代码 | 会话：变量取值随场景联动 |
| 2026-11-27 | v208 | 14 | 按陛下确认，变量取值区改为只读展示：移除九个输入框 / 文本域与变量编辑、保存、恢复逻辑，保留跟随场景与数据项切换；汇总文档第 10 节与 10.1 节同步改为“只读不可改”。纯文档，未动产品代码 | 会话：变量取值改只读 |
| 2026-11-27 | v208 | 14 | 模板编辑器布局优化：变量取值从右侧整列移到编辑框下方、压成横向紧凑卡片；右侧改为「实时通知预览」（新增预览页渲染函数，与解析结果共用同一份文案数据）；编辑框高度收紧。汇总文档第 10、10.1 节同步。纯文档，未动产品代码 | 会话：编辑器布局优化 |
| 2026-11-27 | v208 | 14 | 新增 `docs/通知字段落地改动清单.md`：把预览 9 变量逐项映射到真实落点（补 source + priority）、后端 13 个排程产出点 / 模板层 / multipart / 接口、独立导航页 8 处挂载、浏览器通知渲染、测试与发布清单、7 条风险。陛下已定：先清单确认后动代码；管理页独立导航页。登记进 `check-doc-anchors.py` 的 DOCS + PLAN_DOCS。纯文档，未动产品代码 | 会话：通知字段落地清单 |
| 2026-11-27 | v209 | 14 | 板块总控接入 v209 功能模块开关：预览页新增「功能模块开关 · 同步源」（五开关，默认对齐实测截图 1/5 仅戒烟），模块类板块（用药/喝水/运动/478/戒烟）的启用列改为派生值——读 `modOn`（对齐 `isModuleOn()`），点击走 `setModuleOn()` 同语义，停用行置灰 + 渠道锁定 + 路由判定拦截；批量启用/停用按钮限定基础板块。汇总文档补 11.8 节、改动清单 3.3 / 第 4 节同步（notifyBoards 模块板块只存渠道不存启用）。纯文档，未动产品代码 | 会话：功能模块与路由同步 |
| 2026-11-27 | v209 | 14 | 新增 `docs/通知路由落地执行方案.md`（交另一会话执行的落地工单）：需求确认表、目标页面五板块（页面 key `notifyroute` 进 NAV 设置组）、阶段 1~8 依赖链（排程补 source/priority → 偏好表扩 11 板块（方案 B，陛下拍板）→ 模板层/邮件卡片 → 发送判定接线 → 前端页与真实数据列表 → e2e → 文档对比页 → 发版）、测试清单、13 条防坑铁律。登记 `check-doc-anchors.py` DOCS+PLAN_DOCS。纯文档，未动产品代码 | 会话：通知路由落地工单 |
| 2026-11-27 | v211 | 9.4 | 批 A 落地：13 个排程产出点补 `source`/`priority` 与附加字段（任务 tag/taskPriority、习惯 habitType、运动 sport、还款 due），只增不改；`push_preview` 对齐五源并透传字段、小结时刻读用户设置；顺手修 `lb_water_slots` 正则缺捕获组导致喝水提醒分钟被截成整点（warning 同步消失）。`test-schedule.php` 143→154（新增 11 条），`test-ics.php` 76、`test-push.php` 28、`test-push-tick.php` 44、`test-notify-channel.php` 27、`regression-v3` 28 全绿 | 会话：通知路由落地批 A |
| 2026-11-27 | v211 | 9.4 | 批 B 后端：`notify_prefs` 扩成 11 板块 × 3 渠道（`{"boards":{...}}`，模块五板块不存 on，旧 7 类扁平读取时原地迁移且 habit 渠道继承给 water/move/breathe）；免打扰扩成 `{on,start,end}`（旧布尔兼容）；新增文案模板 `notify_tpl_<uid>`（11 场景 + 邮件配色页脚）与 `lb_notify_text_render`；tick 接板块闸门 + 模板渲染；`api.php` 的 `notify_prefs` 旧字段保持、新增 boards/quietCfg/templates，新增 `notify_templates_save`。`test-notify-prefs.php` 38→74（新增 11 板块/迁移/时段/模板/闸门接线）。**旧 v210 页面完全兼容（prefs 仍为 7 类、quiet 仍为布尔）**；邮件 multipart + `lb_notify_mail_card` 已落地（`test-mailer.php` 44→49，4 项失败是本地缺 openssl，基线同样失败） | 会话：通知路由落地批 B |
| 2026-11-27 | v211 | 9.4 / 5（导航） | 批 C 前端：新增「通知路由」页（`viewNotifyRoute`，NAV 设置组、移动端更多抽屉、VIEWS 三处挂载）；四块内容——全局总控 / 板块总控（模块派生 + 11 板块渠道 + 免打扰 + 小结时刻）/ 文案模板（场景切换 + 实时预览 + 保存）/ 用户通知数据列表（`push_preview` 真实排程 + `remindItems` 本地提醒合并，标「会发送 / 板块停用 / 免打扰 / 本地」）；配置页移除通知矩阵与今日推送计划（`viewConfig` 不再调 `notifyMatrixHtml`，`pushBoxHtml` 删 pc-sec）；浏览器通知 `notifyPing` 套模板。测试：新增 `verify-notify-route.py` 23 项、`regression-v3.py` 30 项（含新页）、`verify-v15` 35、`verify-nav-order` 17、`verify-mobile-nav.py` 44；`verify-notify-matrix.py` 随旧 UI 退役删除。SW → v211，包已生成 | 会话：通知路由落地批 C |
| 2026-11-27 | v212 | 9.4 | 批 C 收尾（P0+P1）：①新增全局通知总闸 `notify_global_<uid>`（默认开，tick 最前跳过）；②浏览器渠道真正被消费——`notifyPing` 按板块 `channels.browser` 过滤，通知先于页面访问时懒加载配置；③数据列表状态补「总开关关闭 / 渠道留空 / 本地渠道停用」；④全局总控加总开关与快捷动作（企微暂停、邮件去配、浏览器开启通知）；⑤模板区补齐：变量取值表（真实值）、点变量插入光标、邮件样式（纯文本/HTML + 4 主题色 + 页脚）、邮件卡片预览与 HTML 源码、恢复全部默认；⑥模板保存改为基于已存值（部分更新不再重置其他字段），后端支持 `mail.mode`；⑦开关/勾选/胶囊改用 `--good` 绿（红会被读成停用）。测试：`test-notify-prefs.php` 74→81、`verify-notify-route.py` 23→31、`regression-v3.py` 30、`test-mailer.php` 45/49（缺 openssl 4 项基线同样）。SW → v212，包已生成未上传 | 会话：通知路由落地 P0+P1 |
| 2026-11-27 | v213 | 9.4 / 5（导航） / 12（测试） | P2 清理：①删除旧通知矩阵全部死代码——`notifyLoad` / `notifySummary` / `notifyMatrixHtml` / `notifySyncSummary` / `notifySave` 五个函数（140 行）、`notifyPrefs` / `notifyMeta` / `notifyLoading` / `notifyQuiet` / `notifyReport` 五个模块级变量、`bindView` 的 `.mx-table` 绑定、`ACTIONS['notify-save']`、`assets/app.css` 里 24 条 `.mx-*`；②`verify-push-ui.py` 对齐当前 UI 重写流程（未配置时只有「保存」、保存后才出现「发一条测试」；空地址点保存弹「清空即停用」确认）并修正导航设置页→配置页、`.ics-hint` 取到了别的面板共 3 处历史漂移，40/40 通过；③文档清债：根 README 三处「今日推送计划」改指「通知路由」页、`BACKEND.md` 的 `push_preview` 改「五源合并」、`FRONTEND.md` 视图表补 `modules` / `notifyroute` 两行、`HANDOFF.md` 测试现状数字全部按实测更新、`通知路由方案汇总.md` 文首加「实现状态（v212）」并标注第 5 条已修。测试：`verify-push-ui` 40、`verify-notify-route` 31、`regression-v3.py` 30、`verify-v15` 35、`verify-nav-order` 17、`verify-mobile-nav.py` 44、`verify-batch2~4` 51/60/20、`verify-money-v92` 23、`verify-api-http` 33、对比度 0 项违规。SW → v213，包已重新生成未上传 | 会话：通知路由 P2 清债 |
| 2026-11-27 | v215 | 9.4 | 数据列表对齐设计稿（**版本顺延**：并行会话已占 v214 修「戒除类习惯」当天有失守时「完成」无法撤销的问题，本会话从 v214 顺延到 v215）：`notifyRoutePlanHtml` 由单行列表改为**卡片网格**——顶部四筛选（通知类目 / 优先级 / 状态 / 排序）+ 统计行 + 「清除数据项选择」；按排序方式出分组条（优先级 / 类目 / 时间不分组）；卡片为「优先级徽标 + 类目徽标 + 时间 + 状态徽标 / 标题 / 正文 / 功能·来源·id」四行，本地提醒显示「手动」，网格 4 列、max-height 452 滚动。新增 `NOTIFY_KIND_CN` / `NOTIFY_SRC_CN` / `NOTIFY_PRI_RANK`、`notifyPlanFiltered` / `notifyPriClass` / `notifyPlanCardsHtml` / `renderNotifyPlanList` / `notifyLocalKind`；筛选与选中用模块级 `nrFilter` / `nrActiveItem`（不进 state），只重绘网格不整页 render（保下拉焦点）；点卡片把该条真实内容套进模板预览，再点或「清除数据项选择」取消。本地提醒的 kind 归到 habit、细分放 source（类目显示「习惯提醒」、功能显示「喝水」）。CSS 删旧 `.nr-prow` 一套换 `.nr-toolbar` / `.nr-grid` / `.nr-card` / `.nr-badge` / `.nr-group`。测试：`verify-notify-route.py` 31→45（新增卡片字段、四筛选、三排序、选中/清除、统计行）；`regression-v3.py` 30、`verify-v15` 35、`verify-push-ui` 40 全绿。SW → v215，包已生成未上传 | 会话：数据列表对齐设计稿 |
| 2026-11-28 | v222 | 9.4 / 5 / 12（测试）/ 9.3 | **通知个性化落地五阶段**（**版本顺延**：并行会话已占 v216-v221 做小习惯 2.0，本会话从 v216 顺延到 v222）：
①阶段一·渠道双入口：喝水页 / 478 页的渠道 UI 改读写板块矩阵（真源 app_settings boards），`saveModuleNotifyChannels` 部分更新，`lb_notify_boards_save` 改为**基于已存值合并**（原来从默认起底会冲掉未提交板块）；接口 `notify_prefs_save` 的 report 改传入才更新；模块页与路由页改哪边都生效（双向同步）。
②阶段二·运动实例级：板块矩阵 `move.instances={sportId:{on,channels}}`（白名单清洗）；`lb_notify_effective_row` 实例优先回落板块；tick 停用判定提升到 **item 级**（原来在通道循环里会把 skip 记成 N 条）；排程事件 sport 改带实例 id（同类型多实例不撞）；运动弹窗开关与渠道读写 instances；快照不再写 notifyOn/channels（normalize 不再生成默认，旧数据透传）。
③阶段三·撤假 UI：运动页三个 `notifyScenes` 勾选框撤除（后端从未实现）。
④阶段四·统一查看：路由页板块行加接入徽标（✓ 与「喝水页/478页/运动弹窗」同一份设置）。
⑤阶段五·历史推送：新表 `push_log`（ok/fail/skip 三态 + error，迁移 `db/migrations/2026-11-28_push_log.sql`，schema.sql 同步；表不存在静默降级）；tick 记 ok/fail/skip（item 级）；`push_history` 接口；路由页新增「历史推送记录」面板（状态筛选 / 失败原因透传 / 保留 14 天）。测试：`test-notify-prefs.php` 93、`test-push-tick.php` 50、`test-schedule.php` 154、`test-ics.php` 76、`verify-notify-route` 50、`verify-breathe-page` 98、`verify-move-chan-v177` 17、`verify-move-freq-notify-v178` 34、`regression-v3.py` 30 全绿。SW → v222，包已生成未上传 | 会话：通知个性化五阶段 |
| 2026-11-28 | v223 | 9.4 / 5 | 陛下实测两问题修复：①**自定义提醒没有浏览器本地通知**——remindItems 从来不含 notice 条目，
数据列表却标「会发送」（browser 列是虚假承诺）；补上 notice 条目（口径与 `lb_schedule_notices`（后端）一致：once/daily/weekly/monthly+月末回退），
横幅与浏览器通知从此覆盖自定义提醒；数据列表本地条目带真实时刻（显示时刻而非「手动」），类目识别补 notice。
②**勾了渠道但没配置 → 历史记录空**——tick 里通道未配置直接 continue 不落日志；改为「板块没勾静默跳过、勾了未配置记 fail」
（原因：企业微信未配置 / 邮件未开启），判定顺序不可反。测试：`test-push-tick.php` 53（+未配置 fail 落库）、
`verify-notify-route.py` 52（+notice 本地条目/时刻/状态）、`test-notify-prefs.php` 94、`regression-v3.py` 30、`verify-breathe-page` 98 全绿。SW → v223，包已生成未上传 | 会话：通知实测修复 |
| 2026-11-28 | v224 | 9.4 / 12（测试） | **记录项改版：渠道行 + 历史按提醒聚合**（预览稿陛下已批准）：
①数据列表卡片加「渠道行」——`notifyCardChanRow` 按 `notifyBoardChannels` / 运动实例的渠道渲染三徽标（勾选实色 ●、未勾虚灰 ○），
实例关闭的显示「不会走任何渠道」文字；②push_log 加 `board` 列（`lb_push_log_has_board` 检测兼容，老表无列照常落日志；
迁移 `2026-11-28_push_log.sql` 补 ALTER 指引，**v222 用户需补一条 ALTER**）；③`lb_push_log_list` 改按 slot_key **聚合**返回组结构
（rows 逐渠道 status/error，聚合状态 ok/part/fail/skip）；④历史面板按提醒聚合渲染：一张卡 = 一次提醒，聚合状态徽标
（成功/部分成功/失败/未发送）+ 渠道行逐渠道标「✓ 已发送 / ✗ 失败」，失败原因红底条展开，浏览器勾了标「浏览器 · 本地」；
⑤筛选「失败」= 组内任一渠道失败（部分成功也能翻出）。测试：`verify-notify-route.py` 56、`regression-v3.py` 30、
`test-push-tick.php` 53、`test-notify-prefs.php` 94 全绿。SW → v224，包已生成未上传 | 会话：记录项改版 |
| 2026-11-29 | v242 | 7 / 9.4 / 14 | **倒数日通知三件套落地**（陛下点名，参照习惯/运动机制）：①倒数日弹窗加「提醒」折叠区（notify 总开关 switch + 渠道勾选 + notifyNote 备注），`saveCountdownForm` 落库、`normalizeCountdowns` 白名单扩三字段、`sanitizeNotifyPlan` 复用；②浏览器链路补齐——`remindItems` 新增倒数日条目（notify/on/remindDays/时刻四重过滤）、`remindKind` 加 `cd-` 前缀映射（此前倒数日勾「浏览器」永远不弹，v223 notice 同款问题）；③`lb_schedule_countdowns` 加 notify 过滤 + notifyNote 进正文 + channels 下发；④**修复 med 板块交集缺失**——`lb_notify_effective_row` 此前只认 habit/task/debt，med 弹窗渠道勾选实际发送时不生效（专项测试复现后修复），v242 起交集扩为 habit/task/debt/med/countdown；⑤新增 `e2e/test-habit-notify.php` 82 项专项（时间矩阵/交集判定/med 复诊/debt 三层闸/move 多趟/倒数日）+ `e2e/verify-countdown-notify.py` 27 项弹窗自查（真实开窗/回填/落库/计算样式/390px 回落/横幅）；`verify-notify-route.py` 补固定时钟（原依赖真实时间 ≥9 点，凌晨跑必超时——既有环境敏感缺陷）。测试全绿：82+154+76+28+53+27+30+56。SW → v242 | 会话：倒数日通知三件套 |
| 2026-11-29 | v243 | 13（附录）/ 14 | **文档欠账清偿 + 前端 buildICS 矩阵（同批）**①HANDOFF 流水表补 v225–v243 十九条、代码版本/最后更新/页面数/行数校正；②FRONTEND isQuitLike 腐化修正（→ isQuitSemantics + isQuit 双函数口径）与最后更新；③通知路由方案汇总 quit 行按批 3 解禁后现状改写；④各分册（ARCHITECTURE/BACKEND/DATA-MODEL/DEPLOY/SMTP/REFACTOR-PLAN/MOVE-OPTIMIZATION）加「主体内容截至」注记（诚实标注而非虚改日期）；⑤docs/README 版本行 v243 + 行数 22,624/4,554；⑥附录回归分层表新增「通知专项」层（notify-route/countdown/ics-export-matrix/modal-mobile-2a 四脚本）；⑦新增 `verify-habit-notify.py` 运行器（专项 PHP 单测的 Python 入口）与 `verify-ics-export-matrix.py`（导出矩阵 14 项）；⑧`verify-ics-ui.py` 导航修正（订阅块 v211 起在配置页——既有腐化，28/28 复绿）。锚点检查全过（isQuitLike 两处腐化清零）。同批代码：buildICS 矩阵对称化（v243，详见上一条） | 会话：文档流水清偿 |
| 2026-11-30 | v244 | 9 / 14 | **弹窗关闭口径（陛下定方案二）**：`openModal` 遮罩 mousedown 改为条件注册——含 `<form class="modal-card">` 或 `data-keep-open="1"`（账号资料 `#cloud-account-form`、盘点库存两处 div 型特例）的弹窗**点空白不再关闭**，防填一半误触丢内容；ESC/取消/×/保存后自动关全保留；账号类 5 个表单（登录/注册/找回/重置/管理员重置）同拦（陛下确认）。信息类弹窗（算法说明/历史版本/搜索/呼吸/更多抽屉等）行为不变。新增 `verify-modal-backdrop.py` 28 项（六表单不关且内容保留 / 两个 div 特例 / 信息类仍关 / ESC 仍关 / 取消仍关）。回归：batch4 20、regression 30、countdown-notify 27、modal-mobile-2a 21 全绿。SW → v244 | 会话：弹窗遮罩关闭口径 |
| 2026-11-30 | v245 | 附（回归分层）/ 14 | **双批次合并提交（通知 S1 + 随笔 Markdown 增强，后者由并行会话落地）**：①通知条 S1——`notify(kind,t1,t2,opts)` 右上角四类队列（`#toasts` z-index 900 / top72·right16·宽340 / ≤720 顶部整宽）替换 `toast()` 底部提示；`toast(msg)` 签名保留转 info，`#toast` 改为视觉隐藏 aria-live 镜像（继续带 `.show`，兼容 250 处旧调用与 44 处 e2e 断言）；时长 ok/warn/info 3.4s、err 与带动作 5s；队列 ≤3 同步移除、同文案去重、悬停暂停；`LEGACY_TOAST` 一行切回；语义轮第一批 40 处（保存→ok、catch→err、拦截→warn、复制→info）；新增 `verify-notify-toast.py`(46)。②`mdRender` 重写（围栏代码块/表格/任务列表/删除线/水平线/嵌套列表/反斜杠转义/多段引用）+ 随笔编辑工具条 `mdToolbarHtml()/mdApply()`，`verify-essay-md-v185.py` 37/37。css_equiv_check 26 处差异、invariants M6、verify-quit-pack 超时均为基线既有。SW → v245 | 会话：通知 S1 落地 |
| 2026-11-30 | v245 工作区 | 3 / 9.1 / 附 / 14 | **S2 待办弹窗 → 抽屉**：`taskModal` 换 `.dw` 右侧抽屉（600px / ≤720 全宽 / z 810），`#task-form`、全部 name、全部 data-act 保留；新增任务字段 `startDate` / `dueTime`（normalizeState + repairBackup 两处同步 + 迁移，mergeStates 整单并集天然覆盖）；优先级 3→4 档（低→普通、中→中等、高→非常紧急，`PRIO_RANK` 统一排序），新任务默认「普通」（陛下定）；`STATUS.todo` 文案改「未开始」；自绘日期时间面板 `openTaskDtp`（D0 拍板自绘，今天从下一个整半点起、步长 15 分钟），开始时间复用 `startTime` 且通知时间自动跟随照常；删除改气泡确认 + `deleteTaskWithUndo` 5s 撤销（抽屉与卡片垃圾桶键共用）；卡片备注走 `mdInlineAll` 行内渲染、归档只读走 `mdRender` 块级；关闭拦截 `tryTaskClose`（新建态恒不关，底栏「取消」=`task-cancel` 明确放弃强制关）；顺手接线 `taskFoldOpen`（原是死函数，修掉 2 个基线既有失败）。测试改动：`verify-task-subtasks` 39→41（选择器跟抽屉）、`verify-task-board-v2` 按钮数 +1、`verify-modal-backdrop` / `verify-v15` 清理动作换 task-cancel；新增 `verify-task-drawer.py`(47)。`verify-task-detail` 基线既坏（v127 移除双击后未跟上），不算回归。SW 版本待 S3 统一 bump | 会话：通知 S2 落地 |
| 2026-11-30 | v246 | 3 / 9.1 / 附 / 14 / 表头 | **S3 发布**：版本号四处同步 bump 到 v246（`?v=`、`APP_VERSION`、SW `CACHE`/`VER`；v245 已被双批次占用故顺延）；重出 `Todo-update.zip`（25 文件，待上传）；HANDOFF 补 v245/v246 流水、销「任务描述支持 Markdown」待办项；LANDING-BRIEF 状态改「已落地」并记录两处有意取舍（无详情态 / 子任务无备注字段） | 会话：通知 S3 发布 |
| 2026-11-30 | v247 | 9 / 14 | **抽屉头部空白修复**：v230–v232 的 `#task-form` 旧弹窗覆盖块（卡片 16px 内边距 + `#task-form .tk-title` 盒子化 !important）在抽屉里压出头部空白、把标题改成盒子；整块改抽屉口径（去卡片 padding、标题回无边框下划线 17px、field 回 15px）。实测头部→标题 20px。SW → v247 | 会话：抽屉空白修复 |
| 2026-11-30 | v248 | 3 / 9.1 / 14 | **抽屉详情态默认（陛下定，A6 预览口径）**：点卡片进详情视图（描述块级 Markdown / 状态 pill / 四档徽章 / 子任务勾选就地刷新 / 提醒摘要 / 创建时间戳），底栏 编辑·标为完成·删除·关闭；`task-edit`（✎ 与详情「编辑」）直达编辑表单；保存后回详情视图不关抽屉；详情态 ESC/遮罩/✕ 直接关、编辑态拦截不变；修详情态删除后抽屉不关的 bug（判据 #task-drawer）。新增 `.prio-badge/.pill-st/.meta-list/.sub-list/.rem` 详情样式。测试：verify-task-drawer 47→51、task-subtasks 41→43、board-v2 19→20，archive/backdrop/v15/regression/batch3/batch4/mobile-2a 全绿。**注意**：v248 同批混入并行会话的「用户管理改版」（见 9.6），两批共占一个版本号 | 会话：抽屉详情态 |
| 2026-11-30 | v249 | 0（铁律不涉）/ 各模块动作 / 附 / 14 | **删除类统一气泡确认 + 5s 撤销（陛下任务二）**：15 处原生 confirm 换 `openConfirmPop`（支持每场景标题/说明/按钮文案）+ `notifyUndoable`（删除成功条带「撤销」，恢复后出「已恢复」信息条）——运动删实例（连带记录整套恢复）、运动删单条（清墓碑）、买烟记录、清空某天忍住记录、倒数日、用药（连 doses）、习惯（连 checks）、体重、随笔、自定义通知、清债撤销还款/删收入（补上缺失的确认）/删分类/删开销/删债。永久类（归档永久删除/清空全部等 12 处警示确认）仍走系统 confirm，不做撤销。新增 `notifyUndoable`/`undoReinsert` 助手；气泡 focus 改 preventScroll + 开启 250ms 内忽略滚动（focus 归位滚动不再误关气泡）。测试：新增 `verify-delete-undo.py`(38)，money v88/89/90、notice、countdown、essay-md 补气泡点击；batch2/3/4 51/60/20、regression 30、v15 35、mobile-nav 44、admin-user 43、api-http 33、notify-route 56、notify-toast 46、task-drawer 51、task-subtasks 43、board-v2、archive 52、import-keep 15、countdown-notify 27、breathe 98 全绿；quit-pack/notice 面板布局/money-v95 配色为基线既坏。SW → v249 | 会话：删除类统一气泡撤销 |
| 2026-11-30 | — | 14（测试清账，不动代码） | **六笔测试老账清偿（陛下令：没用的删、过时的更新）**：①`verify-quit-pack` 挂死→57/57——根因是种子还按 v169 老口径 `h_smoke` 种事件，v170 起戒烟是独立模块（习惯视图 id=`h_drink`），20 条抽烟全挂幽灵习惯；全部种子 id 改 `h_drink`。②`verify-task-detail` **删除**——测的是 v127 已移除的双击内联展开（`openTaskIds` 无任何写入，死行为）；卡片内 `.task-detail` 死标记保留（verify-archive 拿它当归档按钮锚点）。③`verify-notice` 面板数 3→4（某版加了新面板，布局口径没变）→38/38。④`verify-money-v95` 4 项跟随现行设计——主题层已改「图表单色阶+一支红」且名称 600/13px，旧的锁 700/半级字号/35°色相/深色同色断言全部作废，按新口径重写 →24/24。⑤`css_equiv_check.py` + `css_merge_layers.py` **删除**——CSS 同名选择器合并工具无任何工作流消费，唯一安全网还在给已删除的六套皮肤探针报 26 处差异，属死工具链。⑥`invariants` M6 恢复向量 localStorage 旧键→URL hash 书签场景（v209 的兜底守卫在 render 里一直在岗）→28/28。全部改动仅在 e2e/，不动产品代码，无需 bump | 会话：测试清账 |
| 2026-11-30 | v250 内 | 3 / 14 | **补登：详情态首块间距修复**（提交 `e7eb930`，此前因并行会话写文档欠登）：详情态头部→描述 36px / 头部→元信息 34px——`.sec-t`/`.meta-list` 的 margin-top 叠在 `.dw-body` 20px 内边距上（预览 A5 当时就修过，落地漏了子选择器）；`.dw-body > .desc-sec:first-child > .sec-t:first-child` 与 `.dw-body > .meta-list:first-child` 归零，有/无描述两形态实测 20px | 会话：抽屉详情态 |
| 2026-11-30 | v252 | 0（铁律不涉）/ 全站动作 / 附 / 14 | **陛下两项点名一次交付**：①**永久类/警示类 12 处系统 confirm 全部换气泡，且除 2 处客观不可撤销外全部带 5s 撤销**（撤销是最后一次数据保障）——归档永久删除/清空归档/清理已完成（ removed 列表回插）、导入备份（导入前 state 深副本回滚）、清空全部（同）、恢复历史版本（恢复前内存副本 force 存回，等价服务端快照）、通知模板恢复默认（旧文案副本写回）、习惯节奏修改（整个 habit 快照回写）、停用/启用账号（反向 set_status）、清空推送地址（旧 webhook 写回）；**不带撤销的 2 处**：重新生成订阅链接（服务端生成新地址、旧地址物理不可找回）、退出登录（云端数据重登录即回，本地无可自动恢复副本，已如实报告）。自账号停用不弹气泡（服务端必拦）；`openConfirmPop` 锚点缺失时兜底挂 body 防空指针。②**通知语义轮第二/三批**：剩余 182 处 `toast()` 按规则引擎（括号配平扫描 + 关键词分档）转 `notify(kind,…)`——ok 79+9 / warn 74+2 / err 3+4 / info 17+2，全站直接调用分布 ok 112 / warn 82 / err 24 / info 25；仅剩 9 处动态变量（cloud.error/cmd.label/bad 等）按语义手工归档，`toast()` 只剩函数定义与 LEGACY_TOAST 别名。测试：verify-archive/admin-user/import-keep 补气泡点击与自账号守卫适配，全量回归 14 脚本全绿（notify-toast 46、batch2/3/4 51/60/20、regression 30、v15 35、mobile-nav 44、notify-route 56、task-drawer 51、task-subtasks 43、delete-undo 38、countdown 40、quit-pack 57、import-keep 15、admin-user 43、archive 52）。SW → v252 | 会话：语义轮收尾 + 永久/警示类气泡 |
| 2026-11-30 | 预览 | 14 | **用户管理改版预览稿（陛下点名先看预览）**：新增 `docs/用户管理预览.html`（纯静态假数据 7 账号，令牌对齐 theme-v2）。改版点：①用户行收窄为「信息 + 状态徽标 + 管理」单按钮；②重置密码/停用启用移入单用户管理二级对话框（点遮罩不关，对齐 v244 口径）；③新增重置邮箱（格式+全站唯一校验）与修改用户名（对应 `display_name`，无需加列）。正式落地时 `admin_user_update` 扩 `set_email`/`set_display_name` 两个 action，`tools/local-dev.py` 与 `e2e/verify-register-code.py` 的 mock 同步加路由。纯预览，未动产品代码 | 会话：用户管理改版预览 |
| 2026-11-30 | v248 | 9.5 / 9.6（新增）/ 12（测试）/ 附 / 14 | **用户管理改版落地（陛下批准预览稿）**：①`adminPanelHtml` 行内收成「信息 + 状态徽标 + 管理」；②新增 `adminUserModal` 单用户管理对话框（五区：账号信息/状态/改名/重置密码/重置邮箱，`data-keep-open`，角色下拉自账号禁用，时间字段只读）；③`api.php` 的 `admin_user_update` 扩 `set_display_name`/`set_email`/`set_admin` 三个 action（含 cannot_demote_self / email_taken 等保护）；④删除 `adminResetModal`/`adminDoReset`/`adminToggleUser` 与 `admin-reset-form` submit 死分支；⑤`local-dev.py` mock 同步；⑥新增 `e2e/verify-admin-user.py`(43) 与 `e2e/shots-admin-user.py`（对比页截图工具）；⑦新增 `docs/用户管理改版对比.html`（注册进 check-doc-anchors DOCS）。测试全绿：admin-user 43、api-http 33、regression 30、register-code 22、backdrop 28、batch2 51、batch3 60、batch4 20、v15 35。**版本顺延**：v247 已被并行会话（抽屉头部修复）占用，本会话从 v248 起。SW → v248 | 会话：用户管理改版落地 |
| 2026-11-30 | v250 内 | 3 / 14 | **详情态首块间距修复**（提交 `e7eb930`）：详情态头部→描述 36px / 头部→元信息 34px——`.sec-t`/`.meta-list` 的 margin-top 叠在 `.dw-body` 20px 内边距上（预览 A5 当时就修过，落地漏了子选择器）；`.dw-body > .desc-sec:first-child > .sec-t:first-child` 与 `.dw-body > .meta-list:first-child` 归零，两形态实测 20px。 | 会话：抽屉详情态 |
| 2026-12-02 | v275 | 3 / 9.1 / 14 | **待办抽屉「来回展开」修复（陛下点名）**：根因——`openModal` 每次 `root.innerHTML` 全量重建 `.dw`，新节点重放 `dwIn` 滑入动画，编辑/保存/完成子任务三动作都触发。①详情态完成子任务从「`render()`+`renderTaskDetail(t)` 全量重建抽屉」改为就地刷新（切 `.sub-it` 行 `done` 类 + 更新 `.sec-t em` 计数；保留 `save()`+`render()` 同步看板进度条）；②`openModal` 检测「打开前已存在抽屉」时给新 `.dw` 加 `.no-anim`（编辑↔详情、标为完成、保存等视图切换），CSS 新增 `.dw.no-anim{animation:none;transform:none;transition:none}` 直接停在展开态。测试：verify-task-drawer 51、regression-v3 30、verify-mobile-nav 44 全绿。SW → v275 | 会话：待办抽屉来回展开修复 |
| 2026-12-02 | v276 | 3 / 9.1 / 12 / 14 | **待办抽屉扩展：评论 + 日志 + 字段归位（陛下需求，先出 `_preview-task-drawer-v2.html` 预览后落地）**：①**字段归位**：时长/任务类型从「提醒」折叠区移到主体 `tk-props2`（开始/截止后、快选前），提醒区只剩开关/渠道/通知时间/备注；详情态同步加「类型与时长」行。②**任务类型精简**：删每天/每周，只留单次/每月；`normalizeState`/`repairBackup`/`taskRepeatLabel`/`taskHitsDay`/`buildICS`/`completeRecurringTask`/`nextRepeatDate`/`api/ics.php` 全部收敛为 monthly-only（线上无旧 daily/weekly 数据，陛下确认）。③**任务评论**：`task.comments=[{id,text,at,updatedAt}]`，`normalizeState`/`mergeStates`（按 id 并集）/`repairBackup` 三处；详情态「评论与动态」增删改就地刷新；Ctrl+K 搜索命中评论（kind=`taskcm`，标注「来自任务评论」，点击开抽屉定位）。④**待办日志**：独立表 `task_logs`（`db/migrations/2026-12-02_task_logs.sql` + schema），**不进 boards.data/JSON/备份**；接口 `task_log_add`/`task_log_list`（api.php，表未迁移静默降级）；埋点 创建/修改/状态变更/完成/归档/取消归档；详情与评论混排成统一时间线（只记「修改过」不记字段明细）。新增 `e2e/verify-task-comments.py`(19)；verify-task-subtasks 两处过期断言更新（字段 5→≥5、每日重复下线）；test-ics 种子改 monthly。测试：drawer 51、comments 19、subtasks 43、regression 30、mobile-nav 44、import-keep 15、backdrop 28、api-http 33、test-ics 76、test-schedule 154、test-push 28、batch2/3 51/60、v15 35 全绿（test-push-tick 因本地 PHP 无 sqlite 扩展跳过，环境限制）。**部署须先跑 task_logs 建表 SQL 再传代码**。SW → v276 | 会话：待办评论与日志落地 |
| 2026-12-02 | v277 | 3 / 9.1 / 12 / 14 | **评论时间线内部滚动 + 补状态日志埋点（陛下报）**：①`.tk-tl` 加 `max-height:clamp(240px,40vh,380px);overflow-y:auto`，评论/日志多了在区域内滚动，不再撑长抽屉；`refreshTaskTimeline(t,toBottom)` 加参数——新增/加载滚到底（`box.scrollTop=box.scrollHeight`），编辑/删除保持原位置；打开详情滚到最新。②补状态日志遗漏：`reorderTask`（拖拽换列）与 `task-move` 的「已取消→未开始」分支此前没写日志，现补 `taskLogAdd(id,'status',{from,to})`。verify-task-comments 增拖拽用例 19→20。测试：comments 20、drawer 51、subtasks 43、regression 30 全绿。SW → v277 | 会话：评论日志滚动与埋点补全 |
| 2026-12-02 | v278 | 3 / 9.1 / 14 | **待办抽屉加宽两列（陛下需求，先出 `_preview-task-drawer-v3.html` 预览后落地）**：`.dw` 宽 600→960；新增 `.dw-cols` grid `1.05fr/1fr` gap34，`≤880px` 退回单列。详情态左列=描述/元信息/子任务，右列=提醒设置 + 评论与动态（提醒在上、评论在下，中间 52px 呼吸间距）+ 时间戳；编辑态左列=标题/描述/主体字段/快选/子任务，右列=提醒 details（`border-top` 去掉）。`.tk-tl` 限高 380→560（`clamp(340px,50vh,560px)`）。verify-task-drawer 宽度断言 600→960。测试：drawer 51、comments 20、subtasks 43、regression 30 全绿。SW → v278 | 会话：抽屉两列加宽落地 |
| 2026-12-02 | v279 | 9.1 / 14 | **子任务日志 + 编辑态单列（陛下报）**：①子任务勾选此前无日志——新增 `subtask` 日志类型（api.php 白名单 + `taskLogText`），详情态勾选写 `{type:subtask, from:undone/done, to:done/undone}`，文案「完成了子任务」/「取消了子任务完成」；编辑态子任务属表单保存仍记 `update`。②新建/编辑态「太拥挤」：右列（详情里放提醒+日志的那列）占近半宽度、左列表单被挤窄——新建/编辑改为**单列专注表单**，抽屉收窄到 720（`.dw.dw-task-edit`），提醒折叠区回到主体下方；详情态仍 960 两列。verify-task-drawer 宽度断言 960→720（新建态）。测试：drawer 51、comments 20、api-http 33 全绿。SW → v279 | 会话：子任务日志与编辑态单列 |
| 2026-12-02 | v280 | 9.1 / 14 | **弹窗关闭口径改「有改动才拦」（陛下定，替换 v244 方案二）**：v244 是「含表单/`data-keep-open` 一律点空白不关」，导致空表单也关不掉。改为：`openModal` 打开时对 input/textarea/select 做快照（`modalInputSnapshot`，放在各 bind 之后，避免把默认值误判成改动），点遮罩时 `modalInputsDirty` 比对——**无改动直接关；有改动提示「有未保存的内容」不关**；checkbox/radio 不计入（通知门检会自动取消渠道勾选，非用户改动）。待办抽屉走自己的 `tryTaskClose`，同步改为：新建态**空表单点遮罩/ESC/✕ 可关**，填了内容才拦并提示。ESC/取消/×/保存后自动关不变；`data-must-settle` 补数据弹窗仍强制二选一。测试：modal-backdrop 重写为新口径 32 项、drawer 53 项（新增空表单可关/填内容才拦）、comments 20、subtasks 43、batch4 20、regression 30、mobile-nav 44、import-keep 15 全绿。SW → v280 | 会话：弹窗关闭口径改有改动才拦 |
| 2026-12-02 | v281 | 14 | **修复「有内容点遮罩」提示标题显示成 `warn`（陛下报）**：v280 在 `openModal` 里误用了 `toast('warn',...)`——`toast` 是单参兼容函数（`toast(msg)` → `notify('info', msg)`），三参只取到 `'warn'`，通知条标题就成了英文 `warn`。改为 `notify('warn','有未保存的内容','点「保存」落定，或点「取消」丢弃')`。全局只有这一处误用（`toast(` 仅定义+此调用+1 注释）；待办抽屉本就走 `notify`（新建「新任务还没保存」/编辑「有未保存的修改」，实测正常）。实测买烟/待办新建/待办编辑三处提示均为中文。verify-modal-backdrop 增「提示走中文文案（非 warn）」断言（32→37）。测试：modal-backdrop 37、drawer 53、comments 20、regression 30 全绿。SW → v281 | 会话：提示标题 warn 修复 |
| 2026-12-02 | v282 | 2 / 14 | **戒烟统计改版（陛下需求，先出预览再落地）**：①**周期对比**新面板——六档 `quitCompareDim`（昨日/三日/周/月/季/年），本期 vs 上期**同期**抽烟次数/买烟消费，增减徽标（减=绿 `--good`/增=红 `--bad`）；「三日」= 过去 3 个完整日（D-1..D-3）不含今天。②**累计成就**新面板——少吸/省钱/重获生命/累计总量，基线复用 `modules.quit.perDay/packPrice/packSize`（已有字段零新增存储），无基线引导「先设定基线」。③**健康恢复时间线**（WHO 9 段 `QUIT_HEALTH`）按 `quitStreak` 解锁，默认折叠、独立入口。④**基线设定弹窗**只三项，保存只写 modules.quit 三字段（`#quit-base-form` 在全局 submit 单独接线，避免 `saveModuleForm` 把 startDate 清空）。⑤**趋势图加「年」档**（365 按月聚合 12 点、每点=该月日均）+ 日均环比。⑥数据汇总精简为 8 张状态卡（`quitSumCardsHtml` 的 onlyState 参数），时间指标移到周期对比。新增状态变量 `quitCompareDim`/`quitTlOpen`；CSS 追加 theme-v2（`.qcmp-*`/`.qsum.ach`/`.qsum-fold`/`.qtl-*`）。测试：quit-page 32、quit-sum 23、quit-pack 57、quit-cal-daytip 33、quit-checkin 21、quit-backfill 18、regression 30、mobile-nav 44、v15 35 全绿；quit-multi 32 为 v264 今日页口径既有失败（stash 基线确认，与戒烟统计无关）。SW → v282 | 会话：戒烟统计改版 |
| 2026-12-02 | v283 | 2 / 14 | **基线弹窗补「开始戒烟日期」+ 说明与字段分开（陛下反馈）**：①陛下没看懂「戒烟前每天抽」要填什么、也不知道「哪天开始戒烟」——基线弹窗精简时丢了 `startDate`。补回「开始戒烟日期」字段（写 `modules.quit.startDate`，`quitStartDay` 优先用它、空则退回习惯创建日，累计成就从这天算到今天）。②说明文字原 `.hint`（`margin-bottom:0`）与首字段粘连 → 改浅底块 + 下边距 18px 明显分开。③标签改「戒烟前每天抽几支」「每包几支」更直白。`saveQuitBaseline` 加 `startDate` 写回（合法 `YYYY-MM-DD` 才写）。测试：quit-page 32、regression 30 全绿。SW → v283 | 会话：基线弹窗 |
| 2026-12-03 | v284 | 9.4 / 附 / 14 | **邮件卡片主题色改选色器 + 通知路由渠道一键总开关（两项一个包）**：①邮件 HTML 卡片样式只保留「经典白卡」一种（此前 7 套预览稿作废，`docs/邮件卡片样式预览.html` 留档），顶部色条颜色由 4 个固定色块改成 `<input type="color">` 选色器——用户在文案编辑器（个人提醒模板 + 管理员站点邮件模板）里选任意 hex。后端 `lb_mail_color`/`lb_mail_color_ok`（mailer.php、push.php 各一份，`function_exists` 保护）接受 `#RRGGBB` 或旧四关键字，`lb_notify_mail_card`/`lb_notify_tpl_load/_save`/`lb_site_mail_tpl_load/_save` 同步；前端 `notifyColorHex` + change 事件委托（选色器不挂 click 委托，否则 `preventDefault` 拦掉系统取色器）。②通知路由页「免打扰时间段」行右侧加「渠道一键开关」——企微/邮件/浏览器三个开关，一键把该渠道在所有板块全开/全关（`notifyChannelAllOn` 全开才 ON）；开启先过 v266 配置门（未配置不动作）、关闭直接生效，改完立即保存。测试：test-mailer 58、test-notify-prefs 96、test-site-mail 28、test-push 28、test-push-tick 63、verify-notify-route 98（+4 渠道开关 +2 选色器）、regression 30、mobile-nav 44 全绿。SW → v284 | 会话：邮件选色器与渠道总开关 |
| 2026-12-03 | v285 | 9.4 / 附 / 14 | **邮件卡片补明序 logo + 通知路由全自动保存（陛下报两处）**：①邮件卡片此前只改了选色器、漏了 logo——补回品牌行（logo + 站点名）：后端 `lb_mail_site_name`（`lb_setting('site_mail_name','明序')`）+ `lb_mail_logo_img`（base64 PNG 内嵌 `icons/icon-192.png`，运行时读 + 静态缓存，规避邮件客户端屏蔽外链图 / Outlook 不支持 SVG），`lb_notify_mail_card` 顶部色条下加 table 品牌行；前端 `notifyLogoHtml`（内联 SVG）+ `notifyMailCardHtml` 同步加品牌行。②通知路由页「板块总控」所有改动改自动保存——板块启用开关 / 渠道勾选 / 免打扰开关 / 免打扰与小结时间 input 改动后即 `notifyRouteSaveCore(true)` 静默保存，移除「保存通知设置」按钮改说明「改动自动保存」；`notifyRouteSave` 拆成 `notifyRouteSaveCore(silent)` + 包装（全局总开关仍弹提示）；时间 input 走 change 事件委托自动保存。测试：test-mailer 60（+2 logo）、verify-notify-route 100（+1 自动保存 +1 logo 预览）、test-site-mail 28、test-push 28、test-push-tick 63、test-notify-prefs 96、regression 30、mobile-nav 44 全绿。SW → v285 | 会话：邮件 logo 与自动保存 |
| 2026-12-03 | v286 | 9.4 / 附 / 14 | **邮件卡片头部改「logo + 标题」同行、删独立站点名行（陛下报）**：v285 卡片是「logo + 站点名」品牌行 + 独立标题行，陛下要红框的站点名文字删掉、那个位置放标题（文案编辑部的 title）。改：`lb_notify_mail_card` 与前端 `notifyMailCardHtml` 头部合并成一行——logo 左侧、标题右侧（17px 粗体），站点名不再作为可见文字（仅留 logo 的 `alt`）；logo 取不到时标题退化为单独一行。测试：test-mailer 61（标题同行断言、站点名断言改「明序」仅 alt+页脚两处）、verify-notify-route 100、test-site-mail 28、test-push-tick 63 全绿。SW → v286 | 会话：邮件卡片头部改标题同行 |
| 2026-12-03 | v287 | 3 / 9.1 / 14 | **待办抽屉日期选择器改日期范围 + 时间下拉（陛下三条）**：①编辑态「开始」「截止」两字段合并成一行「时间范围」（`dtpRangeFieldHtml`），四个 hidden 原样保留；②面板重写为范围选择——一个日历点两下定起止、区间色带连续（`.dtp-grid.rng` gap:0 + 整格底色，伪元素跨 gap 会留缝）、跨天时止时间沿用起时间、底栏可切「单日」只设一端；③时间改右上角输入框 + 下拉列表（`.dtp-tl`），点框才展开、自动填 `dtpNextHalf()`（严格晚于此刻的下一个半小时整点）、今天只列此刻之后；④**逆序拦截**：第二次点更早日期 → 右上角 `notify('warn','截止日不能早于开始日')`，不形成区间并把该日转成新起点（只拦不放会把用户卡死）；`saveTaskForm` 另加兜底校验；`normalizeState` 改为「缺键才补 startDate，空串保留」以支持只设截止。⑤修 `closeModal` 未收面板导致 ESC 关抽屉后面板残留。测试：verify-task-drawer 59（[3] 段重写）、verify-task-subtasks 43（断言「开始/截止」→「时间范围」）、regression 30、mobile-nav 44 全绿。预览稿 `docs/task-drawer-dtp-range-preview.html` | 会话：待办抽屉日期范围 |
| 2026-12-03 | v288 | 1 / 9.4 / 14 / 附 | **习惯提醒三修 + 每周N次每日推送（缺陷问题表五条）**：①周几时间框改 `data-wtime`+`data-wd`（原 `data-wtime-<天>` 撞 `[data-wtime]`，改的时间永远存不进，保存写回 07:00）；老习惯回填回落 `suggestTime`；②周日排序统一周一→周日、存储同序；③weekly 新增 `notifyPlan.weeklyTime`（默认 20:00），每天推一次带周进度、本周达标即停、周一恢复，进 ICS；④每 N 天不改口径（已实现，轮内每天催）；⑤时间行加「第N次提醒」、target 上限 9。顺带修 `api/ics.php` `$emit` 倒序bug（过点发过去事件/未到点一条不出） | 会话：缺陷问题表 |
| 2026-12-03 | v289 | 1 / 9.4 / 14 / 附 | **周几「多日多次」时间跟随 + 时间框同宽（陛下报：每天都要重填）**：①口径 `notifyPlan.wd` **缺键 = 跟随基准日**（展示序第一个选中日）；保存时与基准日完全一致的天**不落键**，改基准日它们自动跟；改过任一行转「单独设置」，并给「恢复跟随 周X」入口。三处回落一致：`notifyPlanOf` / `api/schedule.php` / `api/ics.php`，后端按 `(d+6)%7` 取首日、不看数组顺序。②周几型 ICS 的 UID 加星期后缀（跟随后各天时间相同，`habit-id-时刻` 会撞 UID）；③修 DTSTART 起点未对齐 `BYDAY`（原按今天 +7 天推，星期对不上，一直错）；④「每周 N 次」的时间框改成与「每 N 天」同宽。测试：verify-habit-sched 36、test-schedule 167、test-ics 83、ics-export-matrix 14、ics-subscribe 9 | 会话：缺陷问题表（跟进） |
| 2026-12-03 | v290 | 1 / 14 | **线上走查修复：新勾的天不跟随**（测试账号实测）。根因：`schedRender` 里基准日只做了「显示对齐」（DOM 补到 target 行），没写回 `schedDraft.timesWd`——基准日仍是短数组，与其它天长度不等，改基准日时的「谁在跟随」比较全部失败。改为对齐后写回（**只补不截**，避免目标次数清空时截掉已填时段）。补 3 条用例锁死「新勾的天默认跟随 / 改基准日立即同步 / 标跟随」。测试 verify-habit-sched 39 | 会话：缺陷问题表（线上复核） |
| 2026-12-03 | v291 | 9.4 / 14 | **用药专属变量不再外露（陛下点名，文案变量总览的 01 号缺口）**：`{药品名称}` / `{服药方式}` 此前在 11 个场景的变量条与对照表都显示，非用药场景插进去只能得到空白。改：`notifyRouteTplUserBodyHtml()` 里那一份变量数组按场景过滤——`notifyTplScene === 'med'` 才含这两项，其余 10 场景只列 9 个通用变量；按钮条与对照表共用该数组，一处过滤两处生效。**`notifyTplVars()` 的键保留不动**（删了历史模板里残留的占位符会被当未知变量原样露出）。后端 `lb_notify_text_render` 保持 11 键映射（非用药事件取到空串）。测试：verify-notify-route 106（+6：用药 11/11、切喝水后按钮与表均为 9 且不含这两项、切回恢复）、regression 30、mobile-nav 44。预览稿 `docs/设计资料预览/文案编辑器变量总览.html` 同步（缺口 01 转「已修」、实景子页面按新口径过滤）。SW → v291 | 会话：文案变量按场景过滤 |
| 2026-12-03 | v292 | 14 | **出包（陛下点名，仅版本号）**：内容 = v291 全量（含文案变量按场景过滤），四处 bump v291→v292；同时把本地 13 个未推提交同步到 origin/main（远端原停在 v283）。包内回读：index.html 含 `medOnly` 过滤、`APP_VERSION`/SW `CACHE`/`VER` 三处 v292、`?v=292` 三处；28 文件全 644。**未上传**；上传后跑 `python tools/smoke_test.py --expect v292` | 会话：文案变量按场景过滤 |
| 2026-12-04 | v295 | 9.4 / 14 | **文案变量扩充 · 批 1（陛下定，方案 A）**：新增 9 个变量——待办 `{任务截止}`（今天 18:00 / 今天）、`{任务优先级}`、`{标签}`、`{子任务进度}`（还剩 N 项）；习惯/喝水/478 `{习惯进度}` `{习惯剩余}` `{习惯截止}`；通用 `{日期}` `{星期}`。①`schedule.php` 待办段补 `dueTime`/`subtaskDone`/`subtaskTotal`（子任务空标题不计），习惯两条路径补 `target`/`unit`/`count`/`deadline`，喝水补杯数、478 补组数；②`{日期}`/`{星期}` 由 `push.php` tick 与 `api.php` 预览**统一注入** `date`，五个产出点零改动；③`push_preview` 白名单补 9 个字段（含 `mealText`，顺带修掉缺口 05：`{服药方式}` 对照表此前恒空）；④`lb_notify_text_render` 变量表 +9 键，取不到一律空串、**不删键**；⑤前端 `notifyTplVars` 同步口径，变量条从「用药两项过滤」升级为 **按场景白名单**（`VARS_BY_SCENE`）：用药 13 / 待办 15 / 习惯 14 / 喝水·478 13 / 其余 11。测试：test-habit-notify 103（+10）、test-schedule 167、test-push 28、test-push-tick 63、verify-notify-route 114（+8）、regression 30、mobile-nav 44 全绿。SW → v295 | 会话：文案变量批 1 |
| 2026-12-04 | v296 | 9.4 / 14 | **文案变量扩充 · 批 2（运动三项）**：`{运动模式}`（每日步数/跑步/健走/骑行/跳绳/力量/球类/游泳/瑜伽）、`{运动目标}`（`8000 步` / `5 公里` / `30 分钟`，单位按 `tIdx` 取）、`{上次运动}`（上一次有效记录的主指标）。①新增 PHP 侧运动元数据 `lb_move_meta()`——前端 `MOVE_TYPES` 只在 JS，后端原本没有中文名与单位，**加模式从此要同步两处**；②`lb_move_last_value()` 排除墓碑/待填/跳过，与统计页同口径；③`lb_move_num()` 整数不带小数点；④运动事件补 `moveName/moveTarget/moveUnit/moveLast`，`push_preview` 白名单同步；⑤变量条运动场景 11→14。测试：test-habit-notify 111（+8）、test-schedule 167、test-push 28、push-tick 63、verify-notify-route 117（+3）、regression 30、mobile-nav 44 全绿。**踩坑**：助手函数误插进 `lb_schedule_notices()` 体内 → 第二次调用 Fatal「Cannot redeclare」，已提到文件级。SW → v296 | 会话：文案变量批 2 |
| 2026-12-04 | v297 | 9.4 / 附 / 14 | **线上实测修复：点卡片后新增变量全空**（测试账号走查发现）。根因：`notifyPlanRows()` 用白名单拼行，v295/v296 新增字段（tag/taskPriority/dueTime/subtask*/target/unit/count/deadline/move*/date）一个都没带上来；`notifyTplVars()` 优先取「点中的那条」→ 点卡片后对照表与预览同时变空。注意 `{日期}` 有 `todayStr()` 兜底，所以只有它看起来正常，掩盖了问题。改 `Object.assign({}, it, {…})` 整条铺开。测试：verify-notify-route 121（新增 4 条：点卡片后习惯进度/标签/任务截止/子任务进度仍有值）、regression 30、mobile-nav 44 全绿。线上同批走查还确认：后端 `push_preview` 的 20 个字段下发全部正确（含运动 moveLast=3.5）。SW → v297 | 会话：线上走查 |
| 2026-12-04 | v297 | 14 | **文档目录整理（陛下定）**：预览页 `docs/文案编辑器变量总览.html` 移入新建的 `docs/设计资料预览/`；CHANGE-MAP 里的路径引用同步，`e2e/check-doc-anchors.py` 的 DOCS 清单登记新路径（已跑通）。纯文档搬迁，无代码改动、不 bump 版本 | 会话：文案变量 |
| 2026-12-03 | v293 | 1 / 14 | **一键全部跟随基准日（陛下点名）**：存量习惯（旧版把每天存成独立值）逐天点「恢复跟随」太麻烦。在周几时间区上方加一条 `data-follow-bar`：还有单独设置的天 → 出「全部跟随 周X」按钮 + 剩余天数说明；全部跟随 → 换成一行说明不留死按钮。改某天后走 `schedSyncBarRefresh` 局部替换，不重建输入框（避免丢焦点）。测试 verify-habit-sched 43 | 会话：缺陷问题表（跟进） |
| 2026-12-03 | v294 | 1 / 14 | **习惯弹窗「通知渠道」折行修复（陛下截图）**：原来 `chRows()` 手写 `inline-flex` + 默认 `white-space:normal`，中文可在任意字间断行，三个选项被压成 2–3 行、整块 162px。改用全站统一的 `.chan-row`（`app.css` 已有：flex + gap16 + 子 label `nowrap`），结构与任务/用药/债务/倒数日一致，整块 152px 且带浅底框。全站 `inline-flex` 仅此一处，无同类散落。测试 verify-habit-sched 43、notify-route 106、batch2 51、regression 30 | 会话：缺陷问题表（跟进） |
| 2026-11-30 | v251 | 14 | **v251 出包（陛下点名）**：内容 = 线上 v250 全量 + 详情态间距修复；仅版本号 bump v250→v251（四处）。`make_release.py` 默认 HEAD 模式打包，包内核验：版本三处一致 / 权限全 644 / 25 文件依赖核对过。上传后跑 `python tools/smoke_test.py --expect v251`。SW → v251 | 会话：抽屉详情态 |
| 2026-11-30 | v248 | 9.6 / 14 | **对话框紧凑化（陛下看截图反馈：太大、不要分割、不想滚轮）**：`adminUserModal` 去掉五个 `.panel` 分割卡片，改紧凑单列——每个功能一行（输入框 + 按钮同排），小标题行内联状态徽标，宽度 780→720，长说明压成一句；保存/确认按钮按配色铁律用红 `.btn.primary`。`verify-admin-user.py` 43/43 复绿（id 未动），改后详情图重截，包重打。版本号不变（v248 未上传，无缓存问题） | 会话：用户管理改版落地 |
| 2026-11-30 | v248 | 12（发布）/ 14 | **打包事故复盘与根治（线上 500 → 已恢复）**：①事故链——Windows 打包权限位 0600 → root 解压 → www 读不了 api/ → require 全 Permission denied → 除 status 外全 500；.bak 只回滚前端，形成 v245 前端 + v248 后端混搭；assets/ 同被覆盖致硬刷新后 CSS 全 403。②根治——`tools/make_release.py` 显式写 644 权限位（writestr + ZipInfo），新增 `--head` 从已提交内容打包（配套「来源一律 HEAD」铁律）；DEPLOY.md 更新流程补「含 api/ 必补权限 + curl 冒烟」与事故复盘。③恢复——全站 chown/chmod + HEAD 两文件重传，线上已回 v248（外网实测：首页/接口/CSS 全 200）。④HEAD 的 v248 为紧凑版对话框 + 裸输入框；输入框皮肤修复（4 处 label.field 包装）仍在工作区，与并行会话 v249 气泡工作混在一起，待其提交后随正式包上线 | 会话：用户管理改版落地 |
| 2026-11-30 | v248 | 12（发布）/ 14 | **打包脚本机制化加固（防换会话再犯）**：陛下问「换账号/换对话还会不会出这事」——权限位已机制根治，但「从工作区打包」此前靠人记得 `--head`，换对话即失效（本次事故中第二次打包就没跑三查，实测抓到并行会话中间态）。改为**默认即 HEAD 来源**；`--worktree` 需显式指定且**工作区不干净直接拒绝打包**（`--allow-dirty` 才放行）；`--head` 保留为无操作别名。三模式实测通过。DEPLOY.md 用法同步。完整复盘：`docs/reports/打包事故复盘-2026-11-30.md` | 会话：用户管理改版落地 |
| 2026-11-30 | 工具 | 12（发布）/ 14 | **冒烟三连脚本化（陛下批准后落地）**：新增 `tools/smoke_test.py`——status（PHP 入口）/ me（api/ 可加载 + DB 可连）/ 首页 APP_VERSION=线上 SW VER 三条全绿 exit 0，`--expect vNNN` 可选断言期望版本。配套 make_release.py 出包后自检回读全部权限位（非 644 拒绝出包）。DEPLOY.md 发布流程新增「3.1 发布冒烟（必跑）」。线上真跑 6/6 全绿。至此事故三项防再犯全部机制化：权限位根治 / 默认 HEAD 来源 / 冒烟自动化 | 会话：用户管理改版落地 |
| 2026-12-02 | v274（工具） | 附 | **导出 logo 资源套件（陛下要独立文件夹）**：新增 `tools/export_logo_kit.py`，把矢量终版导出成 `桌面/明序-logo-套件/`（不动站点 `icons/`）：`svg/`（logo-original 46% 原稿留白 / logo-compact 89% 小尺寸 / logo-pwa 76% 圆角）、`png/`（favicon 16·32·48、apple-touch-icon-180、android-192/512、maskable-512、ms-tile-150、logo-1024、logo-clear-512）、`README.md`（尺寸→适用范围对照 + 三条踩坑）、`overview.png`（棋盘格总览）。**关键修正**：满幅版（iOS/Windows/文档/maskable）最初是「渐变底 + 内层圆角方块」，iOS 裁圆后会出现**双层圆角**；改为「纯渐变底 + 白色 M 图形」（白色图形从 SVG 提取后放大 1.65 倍居中）。iOS 图标**必须不透明**（透明会被填黑），故 apple-touch-icon 用满幅版。站点资源未变，不需 bump 版本 | 会话：logo 套件导出 |
| 2026-12-02 | v274 | 附 | **PWA 主屏图标去掉白圈（陛下报「为啥还要一圈白色包裹」）**：v273 的 maskable 为了满足「满幅不透明」规范，铺了启动背景色 `#f3eee4` 作底，Android 把它裁成圆角方形后，米色就成了外面那圈白边。结论：**只要声明 maskable，主屏必然是「系统形状 + 满幅底」**，圆角与留白都保不住。改：①`manifest.json` 的 icons **只留 192 / 512 两档 `purpose:any`**，去掉 maskable 与 SVG 条目（SVG 是 89% 紧凑版，被当成安装图标同样会显「一片蓝」）；②`icon-maskable-512.png` 不再被声明，但文件仍生成（改成满幅渐变蓝、无浅底），万一被某环境读取也不会冒白圈；③`tools/build_pwa_icon.py` 的 mask_page 同步改满幅渐变。效果：主屏是「蓝色圆角方块 + 透明四角」，外圈没了。测试：`e2e/verify-logo.py` 27 项（新增 3 条：manifest 不再声明 maskable / 不再把 SVG 当安装图标 / any 图标带透明四角），`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v274，包已生成待上传 | 会话：去掉主屏白圈 |
| 2026-12-02 | v273 | 附 | **PWA 图标改回「圆角方块」比例（陛下报：不要一片蓝底 + 一个 M）**：v272 把留白裁到 89%，蓝色圆角方块顶到画布边缘，PWA 图标看起来就是「一整片蓝 + 一个 M」，圆角被吃掉。改：①`tools/build_pwa_icon.py` 按 SVG 等比例、只调内边距，输出四档对比图（46/68/76/89%）后**落 76%**——蓝色圆角方块占画布 76%，四角留透明，圆角清晰可见；生成 `icon-192` / `icon-512`。②**maskable 一并改**（关键：Android 主屏优先用 maskable，只改 any 主屏仍是一片蓝）：底色从满幅渐变蓝改成启动背景色 `#f3eee4`，中间放同一个 76% 圆角方块 —— 系统裁成圆形后看到的是「浅底 + 蓝圆角方块」，圆形裁切实测不切边。③网页内小尺寸（favicon-32、侧边栏、落地页）继续用 89% 紧凑版——小尺寸需要饱满，与桌面图标各司其职。测试：`e2e/verify-logo.py` 25 项全过、`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v273，包已生成待上传 | 会话：PWA 图标比例 |
| 2026-12-02 | v272 | 附 | **图标显小修正：裁白留边出「紧凑版」+ 容器放大（陛下报）**：截图显示浏览器标签、落地页头部、侧边栏三处图标都太小。根因不在容器尺寸——终版 SVG 的 viewBox 是 1024×1024，图形只占 x277–747 / y283–737（**约 46%**），四周各留 27% 空白，于是 32px favicon 里图形实际只有 ~15px。改：①`tools/build_logo_compact.py` 把 viewBox 收紧到图形外接正方形 + 6% 内边距（`248.8 246.8 526.4 526.4`，图形占比 **89%**），产出 `icons/logo-compact.svg`；用它重渲染 `favicon-32` / `icon-192` / `icon-512`（图形从 46% → 89%）。②容器同步放大：侧边栏 `.logo` 26→30px（top 布局 24→28px）、落地页 `.lp-mark` 30→34px，圆角随之 8→9 / 9→10。③引用改紧凑版：favicon 的矢量条目、侧边栏与落地页的 `<img>`、`manifest.json` 的 SVG 条目都指向 `logo-compact.svg`；maskable 安全区从 66% 提到 72%（圆形裁切实测不切图形）。④SW 预缓存与打包清单加 `logo-compact.svg`。测试：`e2e/verify-logo.py` 25 项（+3：紧凑版可访问 / viewBox 已收紧 / favicon 矢量版指向紧凑版），16px 实测仍可辨 M 形；`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v272，包已生成待上传 | 会话：图标显小修正 |
| 2026-12-02 | v271 | 附 | **矢量终版 SVG 到位：删豆包水印 + 图标改用矢量渲染（v270 的加料）**：陛下给了设计终版 `icons/logo.svg`（1024×1024，三段渐变 `#4daaf0→#2863c8→#0b2e9b` + 圆角方块 + angular-emblem 白色 M 形 + 两条横条），右下角带豆包生成的水印 `<g id="brand-name">…<text data-ocr="豆包AI生成">豆包AI生成</text></g>`。改：①**删水印**——仓库版 `icons/logo.svg` 去掉 brand-name 组与满幅 `#fafafa` 背景组（图标要透明底）；陛下桌面那份 `明序logo设计资料/终版/-logo-1-.svg` 也**原地**只删 brand-name 组，其余一字不动。②`tools/build_logo_svg.py` 用浏览器渲染矢量 SVG 重出全套图标（Playwright 截 `omit_background`），边缘无插值毛边，比 v270 从位图反推的干净得多：`icon-192` / `icon-512`（圆角方块 + 透明角）、`favicon-32`、`icon-maskable-512`（满幅渐变底 + 白色图形缩到 66% 安全区）。③favicon 改为**矢量优先**：`<link rel="icon" type="image/svg+xml" href="icons/logo.svg">`，PNG 两档兜底；`manifest.json` 的 icons 也加 SVG 条目（`sizes:any`）；SW 预缓存与 `make_release.py` 清单加 `icons/logo.svg`。测试：`e2e/verify-logo.py` 22 项（+5：SVG 可访问且是 SVG / SVG 内无残留文字 / 带渐变定义 / favicon 优先矢量 / manifest 声明 SVG），`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v271，包已生成待上传 | 会话：矢量图标终版 |
| 2026-12-01 | v270 | 附 | **换新版图标（陛下提供蓝渐变 M 形标志）**：源图 `icons/logo-src.png`（1316×1149 RGBA）里「M 形波峰 + 两条横线」是**镂空**（透明孔洞），不是白色像素；`tools/build_logo.py` 用 flood fill 把透明区分成「方块外部」与「内部孔洞」，孔洞即白色图形，直接当白色形状用，保证与原稿完全一致。产出：`icons/icon-192.png` / `icon-512.png`（满幅方形 + 蓝色对角渐变 + 白色图形）、`icons/icon-maskable-512.png`（满幅渐变底 + 图形缩到 66% 安全区，Android 裁成圆形不切图形）、`icons/favicon-32.png`（标签页）。接线：①favicon 由旧的内联 data-URI SVG（绿底圆环三横）换成 `icons/favicon-32.png` + `icon-192.png`；②`apple-touch-icon` 不变；③侧边栏 logo 由旧内联 SVG 换成 `<img src="icons/icon-192.png">`，`.logo` 容器去掉底色与阴影（`theme-v2.css`）；④落地页 `.lp-mark` 由 🌿 emoji 换成同一枚图标（`app.css`）；⑤`manifest.json` 的 `theme_color` 由旧绿 `#1f6b57` 改成图标深蓝 `#002294`；⑥SW 预缓存加 `favicon-32.png`，`make_release.py` 打包清单同步（源图 `logo-src.png` 只留仓库不进包）。测试：新增 `e2e/verify-logo.py` 17 项（四个图标可访问 + 尺寸精确、页面引用、侧边栏 logo 真的渲染出来、manifest 声明与主题色、无 JS 报错）；`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v270，包已生成待上传 | 会话：换图标 |
| 2026-12-01 | v269 | 9.3 / 9.4 / 附 | **站点邮件编辑器三处修正（陛下实测报）**：①**没有实时预览**——首版预览是渲染时算好的静态字符串，改正文不动；改成 `notifySiteTplPreviewHtml()` 独立函数 + 文档级 `input` 委托**只重画预览区**（不整页 render，光标不丢），并把编辑内容同步进状态，切场景不丢字。②**点变量按钮不生效**——首版插入后调了 `render()`，而面板是从状态渲染的，一 render 刚插进去的字就被状态里的旧值盖掉；改成插入后同步状态 + 刷预览，**不再整页重绘**。③**找回密码场景试发发的还是验证码**——`site_mail_tpl_test` 首版固定渲染 `register_code`；改成按请求里的 `scene` 渲染（白名单两个场景），假值照旧（验证码 123456 / 重置链接 `?reset=1&token=preview-only`）。顺带修测试脚本：三个 `site_mail_tpl_*` POST 处理原先误插在 mock 的 GET 分支里，POST 一律 404（测试没真正打到后端）；已挪回 `do_POST`。测试：`verify-notify-route.py` 92（新增 4 项：正文一改预览跟着变/预览假值替换/点变量插进正文框且不被重绘冲掉/试发带当前场景），`test-site-mail.php` 26、`test-push-tick.php` 63、`regression-v3.py` 30 全绿。SW → v269，包已生成待上传 | 会话：站点邮件编辑器修正 |
| 2026-12-01 | v268 | 9.3 / 9.4 / 附 | **站点邮件模板化（注册验证码 + 找回密码链接，管理员专属）**：陛下点名这两个场景的邮件文案也要能自定义，且**只有管理员可见可改**；并要求支持文案编辑器的邮箱 HTML 卡片。现状是主题与正文全硬编码在 `api.php`（验证码段 / 找回密码段），站点邮件只发纯文本。改：①`api/mailer.php` 新增 `lb_site_mail_tpl_load/_save/_reset/_render/_html_body`——模板存 `app_settings` 的 `site_mail_tpl`（**站点级一份**，与每人一份的 `notify_tpl_<uid>` 分开），两个场景 `register_code` / `password_reset`，变量 `{验证码} {重置链接} {有效期} {站点名} {用户邮箱}`；**关键变量缺失拒绝保存**（模板坏了 = 全站收不到验证码）；渲染失败回落内置默认文案；正文文本一律转义，`{重置链接}` 在 HTML 卡片里是可点链接（仅 http/https）。②`lb_site_mail_send` 加 `$html` 参数走 multipart（纯文本 part 恒在），`lb_notify_mail_card` 加 `$bodyIsHtml` 以免二次转义。③`api.php` 两处发信改走模板；新增 4 个管理员接口 `site_mail_tpl` / `_save` / `_reset` / `_test`（全部 `lb_admin()` 守卫；试发用**假值**渲染，不生成真验证码/真令牌）。④前端：文案编辑器加「站点邮件（管理员）」分类（`cloud.user.is_admin` 才渲染，普通用户看不到、接口也调不动），含两个场景、变量条、卡片样式（配色/页脚/纯文本或 HTML）、假值预览、保存 / 试发 / 恢复默认。测试：`test-site-mail.php` 26（新增文件：默认兜底/关键变量校验/变量替换/HTML 链接可点/注入转义/纯文本模式/恢复默认）、`verify-notify-route.py` 88（新增 [8] 十二项：管理员可见分类、两个场景、变量条、三个按钮、假值预览、HTML 卡片、切场景、切回、普通用户看不到）。`test-mailer.php` 49、`test-push-tick.php` 63、`regression-v3.py` 30、`verify-mobile-nav.py` 44 全绿。SW → v268，包已生成待上传 | 会话：站点邮件模板 |
| 2026-12-01 | v267 | 9.4 / 附 | **失败日志降噪 + 重试口径写进界面（陛下点头）**：线上实测发现同一条提醒的历史里出现两条一模一样的企微失败行。查因：`lb_push_tick_run` 发送失败会 `DELETE` 掉去重占位（有意设计——撤占位才能让提醒还有机会发出去），于是下一分钟会再试一次，3 分钟窗口内最多 3 次，每次都记一条 fail；另「企业微信未配置」「邮件未开启」两个分支压根不占位，每分钟都记一条，更吵。改：①`lb_push_log_add` 加 `$once` 参数，同一 `(slot_key, channel)` 只记一条，用在那两个「未配置」分支；②`lb_push_log_list` 把同一 `(提醒, 渠道)` 的多次尝试**折叠成一行**并给出 `tries`（SQL 按 at DESC，留最新那次当最终状态，数据库仍每次留痕，折叠只在展示层）；③前端渠道徽标显示「✗ 失败 · 已重试 N 次」、失败原因行标「已尝试 N 次」；④通知路由页「历史推送记录」面板顶部写明口径：**发送失败会按分钟自动重试，提醒时间前后 3 分钟内最多试 3 次，成功即停；同一条提醒同一渠道只显示一条并标注重试次数**。测试：test-push-tick 63（新增 [v267] 十项：未配置只记一条/不再重复记/失败重试留痕/折叠成一行/tries=3/状态与原因保留）、verify-notify-route 77（新增 3 项：重试次数徽标/尝试次数/面板口径文案）。SW → v267，包已生成待上传 | 会话：失败日志降噪 |
| 2026-12-01 | v266 | 9.4 / 附 | **通知渠道三道门（通知路由整改 · 批 2/2）**：陛下定了口径与文案——①渠道没配置「还未进行相关渠道配置，请前往配置后开启」②板块通知没开「{功能}功能未开启通知，请前往通知路由开启通知」③该渠道在板块里没开「该通知渠道未启用，请前往通知路由开启此通知渠道」；顺序＝配置→板块→渠道；提示一律带「去开启」按钮；浏览器区分「未授权」与「已被系统拒绝」。落地：新增 `notifyChannelState` / `notifyChannelReady`（企微＝地址非空且启用、邮件＝启用＋host＋user＋授权码、浏览器＝权限 granted，与 `moveChanState` 同一套口径）、`notifyBoardGate`（模块类板块启用派生自 `isModuleOn()`，其余看 `boards.<id>.on`）、`notifyUncheck`（取消勾选要派发 change，否则习惯弹窗草稿留旧值）、`notifyGuardChannelsIn` + `MutationObserver`（五个弹窗一套逻辑，勾选时过门、打开旧条目时把被拦的渠道取消勾选 + `.chan-warn` 黄条）、`notifyItemsUsingChannel`（关渠道前算影响条数并提示「关闭后 N 条提醒将不再走该渠道」）；路由页渠道开关同样过配置门，未配置则**开关不翻转**。**副作用处理**：门检自动取消勾选会让抽屉的脏检查误判为「用户改了东西」而拦下关闭——`taskFormSig` 拆出「渠道」那一项单独比对，只有它变了不算未保存改动。测试：verify-notify-route 74（新增 [7] 十一项：开关开不了/提示带按钮/关闭影响条数/历史态取消勾选/黄条/弹窗勾不上/板块关掉也拦）、verify-task-drawer 51、verify-task-subtasks 43、verify-habit-notify 92、test-habit-notify 92、verify-notify-toast 46、regression-v3 30、verify-mobile-nav 44 全绿。喝水/478 按运动口径改造仍在未开工表。SW → v266，包已生成待上传 | 会话：通知渠道整改批 2 |
| 2026-12-01 | v265 | 9.4 / 附 | **通知渠道口径与显示（通知路由整改 · 批 1/2）**：陛下实测「用药页勾的渠道与通知路由显示的不一致」——根因是条目级 `notifyPlan.channels` 只在推送时参与交集，路由页的「用户通知数据列表」一律按板块矩阵画三格（`notifyCardChanRow` / `notifyRowState`），而 `push_preview` 根本没下发条目渠道，前端无从知道。改：①`api.php` 的 `push_preview` 补 `channels`（空数组＝此条不推送，缺省＝回落板块）；②`api/schedule.php` 五处产出保留空数组（原来空数组被当成 null，于是一条都不勾反而回落板块默认＝三渠道全发）；③`api/push.php` 的 `lb_notify_effective_row` 把空数组当「此条不推送」，`lb_notify_merge_med` 合并同刻多药时渠道取交集；④前端五处保存（用药/待办/习惯/倒数日/还款）空勾也写入 `{channels: []}`，习惯不再偷偷补默认 wecom+browser；⑤列表按「条目 ∩ 板块」画渠道行，新增两档状态「条目未选渠道」「渠道被板块拦下」，筛选下拉同步；⑥`save()` 打脏标记，进入通知路由页自动重拉今日排程（以前只能手点「刷新」）。**批 2 待做**：三道门（①渠道已配置 → ②板块已启用 → ③该渠道已开）+ 提示文案带「去开启」按钮 + 打开旧条目时取消勾选并标黄「被板块拦下，需配置」+ 路由页开关走同一道配置门 + 关闭渠道时提示「影响 N 条提醒」。**喝水/478 按运动口径改造已记档，本轮不做。** SW → v265，包已生成待上传 | 会话：通知渠道整改批 1 |
| 2026-12-01 | v264 | 1 / 附 / 14 | **今日页列出全部习惯（陛下定，临时口径）**：习惯页没有独立入口，卡片只长在今日页，按节奏筛选会让人以为习惯丢了（陛下报「12 个回今天只剩 8 个」，复现 = `todayVisible` 隐藏周一三五型，非补卡导致）。改：`todayVisible` 除归档/删除外一律返回 true；非当日周几型徽标「今日无需打卡」、两按钮置灰（记了也画不出勾）；统计分母不变。**后续要改回「只显示今天要做的」**，改动点就在 `todayVisible` 的 return，已在 §1 条目里写明。`verify-habit-sched` 的旧断言（今日页不含非当日习惯）改写为新口径，18/1（剩项为既有 weekly 回填腐化）；daytip(42)、batch4(20)、quit-checkin(21)、regression-v3(30) 全绿。SW → v264 | 会话：习惯日结 |
| 2026-12-01 | v263 | 1 / 附 / 14 | **气泡补回「完成 c/target」（陛下报）**：手动标记过「未完成」的日子，气泡只剩一句「标记为未完成」，把当时做到几次丢了——改成先给「完成 2 / 5 次」「还差 3 次」再补状态行。`verify-habit-daytip` 扩到 42（新增标记未完成日、未标记过去日两条视线）。**另修**：无——同日收到的「12 个习惯回今天只剩 8 个」经复现为 `todayVisible()` 按节奏隐藏周几型（v219 e42e117 的设计），不是补卡导致，待陛下定是否改为灰显 | 会话：习惯日结 |
| 2026-12-01 | v262 | 1 / 附 / 14 | **历史日期徽标改「当日…」（陛下点名）**：戒除类切到昨天仍写「今日待打卡」。`habitCardV2` 的徽标前缀改成按选中日切换——今天「今日待打卡/未完成/已完成」，历史「当日待打卡/未完成/已完成」（用药同享这一套）；养成型历史日的「未完成/无需打卡」判定不变。`verify-quit-backfill` 三条断言同步改文案，18/0；quit-checkin(21)、habit-daytip(37) 全绿。SW → v262 | 会话：习惯日结 |
| 2026-12-01 | v261 | 1 / 2 / 附 / 14 | **养成型「过去日没做满」判未完成（陛下报）**：11-30 只做 1/5，气泡却写「进行中」、卡片写「今日待打卡」——判定层 `met()` 是二元的（1/5 就是未达标），是表述层替它说了好话。新增 `dayIsOverdue(h,ds)`：只覆盖 daily/weekdays 型且非戒除/戒烟/用药（weekly/interval/monthly 单日没做不算没完成）；气泡与卡片徽标都按它判——今天 1/5 = 进行中，过去 1/5 与 0/5 = 未完成（0/5 另加一行「当天没有记录」）。`verify-habit-daytip` 扩到 37 项全绿；quit-checkin(21)/quit-backfill(18)/regression-v3(30)/batch4(20) 全绿。SW → v261 | 会话：习惯日结 |
| 2026-12-01 | v259 | 2 / 附 / 14 | **戒烟月历日结气泡（陛下点名）**：戒烟页月历格子可点，气泡给「当天抽烟数量 / 忍住次数 / 买烟信息」。陛下强调格子已有元素一个都不许改——`quitCalPanel` 只加 `data-act`/`data-ds` 两个属性，**零 `.qc-day` 样式覆盖**；新增 `dayTipQuitHtml`，`openDayTip` 加第 4 参复用 `.dt` 外壳（无底部按钮，走 `.dt.no-foot`）。买烟多笔写「另一笔 ¥X · 时刻」，没买写「无」，整天无记录只说「这天没有记录」。新增 `verify-quit-cal-daytip`(33)；quit-pack(57)、habit-daytip 全绿。**`verify-quit-page` 25/7 为既有夹具失配**（脚本用 `h_smoke`，真实记录 id 是 `h_drink`）。SW → v259 | 会话：戒烟月历 |
| 2026-12-01 | v255 | 1 / 附 / 14 | **戒除类补卡失守落到今天（陛下报，v255 修）**：切昨日点「完成」正常，再点「未完成」记失守时不显示在昨日、反而记到了今天。根因——`addCraving(hid,kind)` 无日期参数、一律 `Date.now()`，而 `habit-no` 只传了 `h.id`；`setCount(d,0)` 清的是昨日打卡，失守却写今天，于是「昨日补卡被清 + 今日被误标未完成」双错，月报/趋势/时段分布连带错位。修法：`addCraving` 加可选 `day`，补记写该日 12:00（同日多条秒级顺延）并按 t 重排，1 秒防抖只对实时记录生效，文案改「已补记 MM-DD · 这天失守 N 次」；`habit-no` 传 `selectedDate`。新增 `verify-quit-backfill`(18)，`verify-quit-checkin`(21) 全绿；`verify-quit-sum` 17/6 为既有腐化（stash 基线对照确认）。SW → v255，包已生成待上传 | 会话：戒除补卡 |
| 2026-12-01 | v257 | 1 / 附 / 14 | **周条失守次数 + 日结气泡（陛下点名两轮修订）**：①多次模式的失守日，✕ 右上角加 14px 次数角标（≥2 次才显示；数字进圈方案被否，卡面必须保留 ✕）。②周条格子改为可点/可聚焦，点开 `.dt` 日结气泡：日期+星期+状态、失守次数与当天时刻（最多 3 条）、养成完成 c/target、无需打卡给节奏+下次；底部「查看这一天」只切 `selectedDate`。③文案口径：有失守记录 = **未完成**（不是「未打卡」），「未打卡」只给一整天没操作的日子；无需打卡原来写「不欠账」。④副行「今日失守」在历史日期改说日期。⑤顺手修：`habitDayMark` 的未来基准日改为 `todayStr()`，否则切历史日期时同周后面的过去格子被画成「还没到」。新增 `verify-habit-daytip`(28)；`verify-quit-checkin`(21) / `verify-quit-backfill`(18) / `regression-v3`(30) / `verify-mobile-nav`(44) 全绿；`verify-habit-sched` 15/1 与改前基线一致（既有）。SW → v257，包已生成待上传 | 会话：习惯日结 |
| 2026-12-01 | v258 | 9.4 / 附 | **通知路由新增 `{药品名称}` 模板变量（陛下点名）**：用药场景的文案模板多一个只输出药名的变量，值 = 用户填的药名本身，**不带剂量、单位、服药时刻**（那些仍在 `{正文}` 里）。链路四处：①`api/schedule.php` 用药段两处产出（每个时段条 + 长期疗程复诊条）补 `medName`；②`lb_notify_merge_med` 同刻多药合并时用「、」拼接药名，合并条也有这个变量；③`lb_notify_text_render` 变量表 +1（11 个），`push_preview` 下发 `medName` 供前端取值；④前端 `notifyRouteTplHtml` 变量条插入 `{药品名称}`、`notifyTplVars` 从选中条目取 `sample.medName`、`notifyBrowserTpl` 显式置空（浏览器本地通知按类目聚合，拿不到单味药名，留空比留占位符好）。测试：`test-habit-notify.php` 86（新增 4 项：字段下发 / 只给药名 / 不含剂量时刻 / 合并顿号）、`verify-notify-route.py` 58（新增 2 项：变量条存在 / 点变量插入光标处）、`test-schedule.php` 154、`test-push.php` 28、`test-push-tick.php` 53、`test-ics.php` 76、`verify-habit-notify.py` 86 全绿。**v257 被并行会话（周条角标 `0329dfb`）占用，顺延 v258**。SW → v258，包已生成待上传 | 会话：通知模板变量 |
| 2026-12-01 | v260 | 9.4 / 附 | **提醒邮件收件人修正（陛下实测发现，v260 修）**：配置了邮件渠道后，提醒没有进账号绑定邮箱，而是进了 SMTP 发件邮箱。根因在 `api/mailer.php` 的 `lb_mail_send_to_user()`：收件人写成 `$cfg['user']`（SMTP 登录账号），而 SMTP 层又强制 `from === user`，于是每封提醒都被投回发件箱自己；`mail_test` 接口却用 `users.email`，两条路径口径从 v121 起就不一致。修法：新增 `lb_mail_recipient($pdo,$uid)` 取 `users.email`（过滤非法值），主路径用它当收件人；账号邮箱缺失或非法时才回落 SMTP 账号（宁可按老路径送达，也不静默不发）。前端配置页文案同步改成「测试邮件与到点提醒都只发到你的账号邮箱 X，发件邮箱只负责发、不当作收件箱」。测试：`test-mailer.php` 56（新增 [8] 七项：取 users.email / 空串 / 非法 / 用户不存在 / 两个用户各取各的邮箱 / 源码不再出现 `lb_mail_send($cfg, $cfg['user']` / 已改用 `lb_mail_recipient`），`test-push-tick.php` 53、`test-notify-prefs.php` 94、`test-notify-channel.php` 27 全绿。SW → v260，包已生成待上传；上传后跑 `python tools/smoke_test.py --expect v260` | 会话：邮件收件人修正 |
| 2026-11-30 | v250 | 9.6 / 14 | **v250 补丁包（陛下点名）**：输入框皮肤修复（4 处 label.field 包装，见 22:18 前记录）已随并行会话 v249 提交入库；本版仅版本号 bump v249→v250（四处，diff 核验仅版本号）。内容 = v249 全量 + 修复。`make_release.py --worktree --allow-dirty` 打包（工作区含本轮收尾文档），包内验证：版本 v250 / 修复 4 处 / 权限全 644 / 25 文件依赖核对过。**上传后必跑** `python tools/smoke_test.py --expect v250`。SW → v250 | 会话：用户管理改版落地 |
| 2026-12-04 | v298 | 9 / 附 / 14 | **侧栏壳 + 留白布局（陛下定，P0–P5 一次落地）**：①宽度收口——`theme-v2.css` 四处 `max-width:none` 改为 `var(--shell-max,none)`，`--shell-max` 成为唯一来源（此前 app.css 定义 1240/1200、主题层全抹平，改一处不生效）；②新增布局值 `flat`（平铺）/`framed`（留白），旧 `wide` 读取时归一为 `flat`，`top` 保留兼容不出卡；③壳：`.shell-top` 固定 60 顶栏（菜单键/页名/搜索/＋/铃铛/明暗/账号），侧栏改 `fixed; top:60; width:280`，主区 `padding-left` 同步过渡，`body.side-collapsed` 折叠（250ms，两套布局共用）；④侧栏菜单悬停 200ms 右移 4px + 柔和高亮，选中项常驻 3px 左条；⑤设置页排版改两张卡（平铺/留白），当前为 `top` 时追加一张旧版兼容卡；⑥导航新增「健康」组（用药/戒烟/喝水/运动/478/体重），`NAV_GROUPS` 四组，`navOrderHtml` 的默认顺序改为按分组序比较（否则默认态「恢复默认」按钮不变灰）。测试：regression-v3 28/28、verify-v15 44/44、verify-nav-order 17/17、verify-mobile-nav 44/44、batch3 60/60；`_check_script.mjs` 无缺失 handler。P0 单独做过像素比对（1440 整页 diff = 0）。SW → v298 | 会话：侧栏壳与留白布局 |
| 2026-12-01 | v256 | 3 / 9 / 附 | **待办列内滚动 + 全站页脚贴底（陛下两项需求）**：①四列高度封顶、卡片列表在列内滚动——`.board` 新增 `--col-max:clamp(340px,100vh−470px,780px)`、`.col` 加 `max-height`、`.col-body` 加 `flex:1 1 auto/overflow-y:auto/overscroll-behavior:contain`，列头在滚动容器外天然固定；`≤960px` 单列堆叠不套内部滚动。实测 27 条任务 1440×900：列高 1650→430、文档 2239→1019。**坑：`scrollbar-width`/`scrollbar-color` 与 `::-webkit-scrollbar` 不能混写**——Chrome 见到标准属性就整段忽略伪元素定制，滑块退回系统观感（几乎看不见）。②页脚贴底——根因是 `:root[data-layout="wide"] .app{align-items:start}`（v116 从内联样式搬来，服务已作废的「左栏+主列+右栏」三区）让主列不拉伸，`.site-footer{margin-top:auto}` 没有剩余空间可吃（实测解析 0px）；改 `stretch` 后全站生效，功能模块页页脚距视口底 220px→32px；打印时 `margin-top` 归零防空白页。③配套 `dragAutoScroll()`：原生 HTML5 拖拽不会自己滚，指针进入 `.col-body` 上下 44px 边带按偏离量线性加速（卡片与容器两处 dragover 都要调，卡片那条 `stopPropagation`）。测试：board-v2 20、task-drawer 51、task-subtasks 43、archive 52、regression 30、mobile-nav 44、batch3 60、v15 35 全绿；三套对比度审计 0 处低于 AA（34 个 `.habit-done` 元素缺失为既有）。截图与对比页：`docs/待办列内滚动-前后对比.html` + `docs/images/{before,after}-board-*.png`。**v255 被并行会话（戒烟补卡修复 `254820a`）占用，按规矩顺延 v256**。SW → v256，**已上线 v256**（冒烟 6/6，四文件 md5 与 HEAD 相符） | 会话：待办列内滚动 + 页脚贴底 |
| 2026-12-04 | v299 | 9 / 附 / 14 | **平铺超宽屏 5 列 + v298 交接收尾（陛下点名 bump 出包）**：①`theme-v2.css` 的「7b」节在 `≤720` 那条之后加 `@media (min-width:1900px){:root[data-layout="flat"] .vital-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}`——只对 `flat` 生效，`framed` 仍 4 列（留白 1600/4=376px 的口径不变）。实测 flat 1920/1980/2280 = 5 列（304/316/376px）、framed 全程 4 列、1440 仍 3 列；②v298 的 P0 五项已清（冒烟 6/6、线上 SW v298、推送 `b5b3dc8`、打印态仿真顶栏 `display:none` 无遮挡、三套对比度 0 处低于 AA），P1 第 7 项登录页无 `side-collapsed` 残留、第 8 项确认铃铛角标（本地 `remindItems()`）与通知路由（`push_preview`）**非同源**、口径未统一；③版本号 bump v298→v299（`?v=299` 三处 / `APP_VERSION` / SW `CACHE` / SW `VER`），HANDOFF 流水补 v298 与 v299 两行。测试：`_check_script.mjs` 无缺失 handler、regression-v3 28、verify-v15 44、verify-nav-order 17、verify-mobile-nav 44、verify-batch3 60、check-doc-anchors 通过。SW → v299 | 会话：五列与 v298 收尾 |
| 2026-12-04 | v299 | 9 / 附 / 14 | **铃铛角标跟随「今日不再提醒」（陛下定）**：`updateShell()` 的角标判定加 `!remindDismissedOn()`——点掉提醒条后角标数字当天一并消失，跨天自动恢复（与提醒条 `remindSync()` 同口径；此前角标不跟随，用户关掉提醒条后数字仍亮着）。`remind-dismiss` 走 `render()` → `updateShell()`，点完立即生效。实测：点前角标 5、点后隐藏（0）且提醒条消失、刷新后仍隐藏。**角标与通知路由页仍不同源**（本地待办 vs 后端 `push_preview`），本轮只补漏项、不统一口径。测试链同 v299 全绿。SW → v299（v299 未上传，改动并入同版本） | 会话：角标跟随关闭提醒 |
| 2026-12-04 | v300 | 9 / 附 / 14 | **角标改为「今天还没做完的事项」（陛下定口径，站内通知中心暂不做）**：新增 `todayTodoItems()`——用药今天每个未服时刻、待办今天到期 + 已逾期、习惯今天该做且未做满（排除用药类习惯 / 戒烟 / 运动）、倒数日今天到期、清债今天还款日（每笔一项）；功能模块关闭整块不计；小结与公告不计；**不看**板块开关 / 免打扰 / 渠道勾选（那些只决定发不发信）。排序：用药已过点 > 待办已逾期 > 用药未到点 > 习惯未到点 > 其他。`updateShell()` 角标改取它的长度、超 99 显示 `99+`；**回退 v299 的「关闭后归零」**——点「今日不再提醒」数字保留，只加 `.is-muted` 降级为中性色（`theme-v2.css` 新增一条），跨天恢复。`shell-remind` 由「滚到提醒条并高亮」改为「跳到排序第一项所在页面 + 提示先处理什么」。实测：数字 7；关闭后保留 7 且底色 `#f1e5d0`/字色深棕；清标记后回红 `#dc2626`；点击后落到「用药管理」并提示「先处理：「吃药」08:00 已过点」。今日页提醒条保留不动（与角标不同源）。测试：node 无缺失 handler、regression 28、v15 44、nav-order 17、mobile-nav 44、batch3 60。SW → v300 | 会话：角标口径重写 |
| 2026-12-04 | v300（未发版） | 附 / 14 | **P2 遗留脚本修复**（不在发布包内，不 bump 版本）：①`e2e/test-layout.py` 重写为 v300 语义——top / flat / framed 三值、顶栏 `fixed` 60、侧栏 `fixed` 280、`body.side-collapsed` 折叠往返、持久化、旧 `wide` 归一；自带 mock 服务（不碰真实账号），**16/16 通过**（旧版断言 `side` + 侧栏 flexDirection / app grid 全部作废）；②`e2e/live-desktop.py` 删掉 v135 已删除的「9 套皮肤」段、布局段改 flat / framed + 壳断言、`BASE` / 账号改环境变量（`LB_BASE` / `LB_EMAIL` / `LB_PWD`，默认线上 + 测试账号）、截图目录自动创建；语法通过，**未跑**（会真实登录并做打卡 +1/-1 往返，需陛下许可）。旧选择器 `set-skin` / `data-skin` / `data-layout="side"` 已全清 | 会话：P2 收尾 |
| 2026-12-04 | v301 | 9 / 附 / 14 | **喝水 / 478 计入角标需「用户有相关设置」（陛下选 B）**：`todayTodoItems()` 的习惯分支加判据——模块类只认喝水 / 478，且 `state.modules[key].updatedAt !== createdAt` 才计入（= 用户保存过设置或启停过）。核实五条保存路径都写 `updatedAt`（`saveModuleForm` 21596 / `setModuleOn` 225 / `saveWaterSettings` 21753 / `saveWaterNotify` 21784 / `saveBreatheSettings` 21870），只改通知路由渠道不碰模块；读不到模块快照按「没设置过」处理。**没选 A（值与默认不同）的原因**：A 要维护一份默认值清单、且会漏掉冷门字段。实测：测试账号两项都是默认且从未保存 → 角标 **7 → 5**；拦截 load 响应把 `modules.water.updatedAt` 改成与 `createdAt` 不同后 → **6**（喝水计回、478 仍不计），两个分支都对。测试：node 无缺失 handler、regression 28、v15 44、nav-order 17、mobile-nav 44、batch3 60。SW → v301 | 会话：角标模块判据 |
| 2026-12-04 | v302 | 9 / 附 / 14 | **角标两处口径与提醒条对齐（线上复查发现，陛下定修）**：①**重复任务不算逾期**——提醒条用 `!t.repeat \|\| t.repeat === 'none'` 排除重复任务，角标原先没排除，一条重复任务 due 停在过去且未完成会每天被算「已逾期」并抢到第二优先级；改为「今天该不该做交给 `taskHitsDay`（每月重复按几号展开）+ 逾期仅限单次任务」。**注意规范化层只保留 `repeat = monthly`，其它值一律归一 `none`**，所以实际影响面只有「每月重复」；②**每周 N 次型习惯计入**——原先用 `assessmentHabits()`，它排除 `isPeriodic`（weekly），而提醒条对带 notifyPlan 的 weekly 是计入的；改为 `activeHabits(d).filter(habitDueOn) + moduleHabits()`，未完成判定按型分（weekly 看 `weekDone < perWeek`、其余看 `countOf < target`）。分场景隔离实测（拦截 load 改数据）：空场景 0 / 只有待办 3 / 只有习惯 2 / 全量 5，全部符合预期。测试：node 无缺失 handler、regression 28、v15 44、nav-order 17、mobile-nav 44、batch3 60。SW → v302 | 会话：角标口径对齐 |
| 2026-12-04 | v304 | 9 / 9.4 / 附 / 14 | **站内通知中心落地（陛下拍板 Q1–Q10，先出预览稿后落地）**：①新顶层字段 **`state.notifyLog`**（`{items:[{id,key,kind,view,title,body,at,readAt,doneAt}],updatedAt}`，`id = key + '\|' + 日期`），三处同步齐（`normalizeState` / `mergeStates` / `repairBackup`）；**已读 / 全部已读进 state 同步云端**，合并按 id 并集、`readAt`/`doneAt` **取较晚**（Q6-B）。②写入 = `notifyLogSync()` 巡检（Q3-A：现有 1 分钟定时器 + `render()` 尾部各跑一次；幂等，稳态不写 state、不触发云同步）；完成态 = **巡检推断**（Q10-A，两条保护：只推断当天、模块关闭不算完成）；裁剪 = `notifyLogPrune()` 最近 30 天 / 最多 200 条（Q4，Q9 不做手动清空）。③面板 `notifyCenterModal` 挂 `openModal` 的 `.modal-card.nc-card`（Q2-A 居中弹窗，窄屏贴底 bottom sheet），`.nc-*` 样式在 `theme-v2.css`；条目点击 = 标已读 + 关面板 + `goView(view)`；不做筛选（Q8）；已完成留档置灰（Q7-A）。④角标改 **Q1-C 未读优先**（有未读显示未读数，无未读回落今天未完成数 + `.is-muted`；`.is-muted = 未读为 0 \|\| remindDismissedOn()`）；`shell-remind` 由「跳第一项 + toast」改为开面板。⑤版本 bump v302→**v304**（**v303 被另一会话的首页展示页预览稿占用，陛下令跳过**）。⑥站内面板只展示、不外发，**不走通知路由**；今日页提醒条保留不动。新增 `e2e/verify-notify-center.py` **41 项全绿**（静态三处同步 / 巡检写入 / 角标 C 口径 / 面板开合 / 点条目已读+跳转 / 全部已读 / 云端同步 / 完成推断两条保护 / 跨天只推断当天 / 合并取较晚 / 裁剪 / 规范化），纯函数走 `window.__lbNotifyLog` 钩子。回归链：node 无缺失 handler、regression-v3 28、verify-v15 44、verify-nav-order 17、verify-mobile-nav 44、verify-batch3 60、check-doc-anchors 通过。SW → v304 | 会话：站内通知中心 |
| 2026-12-04 | v305 | 9 / 9.4 / 附 / 14 | **通知中心入口嵌进今日页 Hero 右上角（陛下定，窄屏专用；先出 4 版预览稿后落地）**：①`heroNotifyEntryHtml()` 在 Hero 的 `.hero-ring` 之后插一个 `.hero-nc-slot`（**必须在 `.hero-main` 之外**——窄屏它是 `display:contents`，放里面会被当成网格项）；按钮 `data-act="shell-remind"` 复用已有动作，未读数取 `notifyLogUnreadCount()`（与顶栏角标同口径）。②`app.css` 的 `@media (max-width:700px)` 段 `.hero` 网格首行 `"date date"` → **`"date nc"`**，加 `.hero-nc-slot{grid-area:nc;justify-self:end;align-self:center}`；`sub ring`、`chips chips` 两行不动，「待办 N 条」胶囊保留、环形进度位置不动。③`theme-v2.css` 加 `.hero-nc-btn` / `.hero-nc-badge`（默认 `display:none`，≤700px 显示 = **PC 桌面端不设**；触屏热区一组、打印隐藏一条）。④**实测抓到一个缺陷并修复**：Hero 角标在首次渲染时不显示——巡检在 `render()` 尾部才写入流水，而 `updateShell()` 只刷顶栏角标；新增 `heroNotifyEntryRefresh()` 就地刷新，挂在巡检写入 / 单条已读 / 全部已读三处。⑤版本 bump v304 → **v305**。测试：`verify-notify-center.py` 扩到 **50 项全绿**（新增 8 项 Hero 断言：1440 隐藏 / 390 可见 / 与日期行同一行 / 贴右边缘 gap=16 / 在环形进度上方 / 胶囊保留 / 角标=未读数 / 点击开面板；静态节改「版本号一致性」不再写死版本）；回归链 regression 28、v15 44、nav-order 17、mobile-nav 44、batch3 60、doc-anchors 全绿。**残留缺口：701–1100px 无通知中心入口**（顶栏壳该区间退场、Hero 入口只到 700px）。SW → v305 | 会话：Hero 通知入口 |
| 2026-12-05 | v306 | 3 / 9 / 附 / 14 | **弹层避开固定顶栏（陛下报 bug：flat/framed 下待办抽屉顶部被遮挡；陛下定 A 方案，居中弹窗一并修）**：①**根因**——`.modal-backdrop` 是 `z-index:80`，v298 的 `.shell-top` 是 `position:fixed; z-index:90`；抽屉 `.dw` 虽自带 `z-index:810`，但被父级（backdrop）的层叠上下文锁在 80 这一层，于是顶部 60px（标题行与 ×）被顶栏吃掉。**不动层级**（避免「抽屉盖住顶栏、菜单键仍可点」的错位），改为让弹层从顶栏下沿开始。②抽屉：flat/framed 且 >1100px 时 `top:var(--shell-top-h)`、`height:calc(100vh - var(--shell-top-h))`，与 `.sidebar{top:var(--shell-top-h)}` 同一口径。③居中弹窗：`max-height:calc(88vh - var(--shell-top-h))`（通知中心面板 `min(680px, calc(88vh - var(--shell-top-h)))`）——视口 ≥500px 时居中后 `top ≥ 60px`。④仅 >1100px 生效（≤1100px 顶栏本就隐藏，手机端不受影响）。验证：自写像素级脚本用 `elementFromPoint` 判遮挡，flat / framed 各 6 项共 **12/12 通过**（抽屉 `top=60`、标题行与 × 命中自身未被遮、居中弹窗 `top=106`）；回归链 verify-task-drawer 59、verify-modal-backdrop 37、verify-notify-center 50、regression 28、v15 44、mobile-nav 44、batch3 60、nav-order 17、doc-anchors、node 无缺失 handler 全绿。版本 bump v305 → v306。SW → v306 | 会话：弹层避开顶栏 |
| 2026-12-05 | v307 | 3 / 附 / 14 | **完成任务加「彩纸礼花爆开」动效（陛下给实现，范围：今日待办 / 待办页面 / 子任务）**：①`confettiBurst()` / `confettiDone()` 内联进主脚本（不用 canvas，每片一个 WAAPI 动画、关键帧按物理公式算好；参数 1600ms / 70° / 700px/s / 260px，手机片数减半 36→18）。②三处「完成」入口调用：`task-toggle`（今日待办 `.check` + 看板 `.task-check`）的完成分支、`task-done-toggle`（详情底栏「标为完成」）的完成分支、子任务 `cb.onchange` 的**勾上**分支；**撤销 / 取消勾选一律不喷**。③彩纸层 `fixed; z-index:9999; pointer-events:none; aria-hidden`，不挡点击；**开启「减少动态」时什么都不画**；飞完 / cancel / 被外部取消走同一个 `finish()`（只做一次），`allSettled` 兜住拒绝；彩纸调用包 try/catch，**完成状态本身由 notify + 卡片样式表达**，脚本出错或没执行时内容照样可见。④样式 `.cf-layer` / `.cf-piece` 在 `theme-v2.css`，打印隐藏。⑤新增 `e2e/verify-confetti.py` **17 项全绿**（完成才喷 / 撤销不喷 / 桌面 36 片 / 手机 18 片 / 不挡点击 / 每片恰好一个动画 / 片尺寸 8×12 / 子任务勾选与取消 / 减少动态下不画且任务照样完成 / 飞完整层拿掉 / 不影响任务状态）。回归链 verify-task-drawer 59、verify-task-subtasks 43、regression 28、v15 44、mobile-nav 44、batch3 60、nav-order 17、verify-notify-center 50、doc-anchors、node 无缺失 handler 全绿。版本 bump v306 → v307。SW → v307 | 会话：完成彩纸动效 |
| 2026-12-05 | v308 | 3 / 附 / 14 | **任务完成 / 撤销那一刻的过渡：删除线划出 + 整卡变灰（陛下定 Q1–Q5，先出可交互预览稿）**：①**根因**——点勾选后立刻 `save() + render()`，卡片瞬间换列，看不到「完成的那一刻」（彩纸飞 1600ms 但卡片早不在原地）。②`taskFxRun(el, cls, apply)`：先给宿主（`el.closest('.task, .task-row, .tk-sub, .dw')`）加 `.is-completing` / `.is-uncompleting`，**播完才落库换列**；划线 350ms · 变灰 400ms · 完成后再停留 300ms（Q1）；撤销只等划线+变灰（Q3-B 也播反向过渡）；期间禁用触发按钮防重复点击；减少动态直接终态（Q5）。③**删除线长度**（陛下要求不要横跨整行）：`text-decoration` 做不出划出动画 → 改用背景渐变 + `background-size` 过渡；看板 `h4` 用 `display:inline` + `box-decoration-break:clone`（只覆盖文字、多行每行各自划出）、今日待办 `.task-row-title` 与抽屉标题用 `width:fit-content`；子任务 `span` 是 flex item（撑满）→ 改用 `text-decoration-color` 渐显。终态 `.done` 统一成背景线（`text-decoration:none` 盖掉 app.css），过渡末 → render 后线位不跳动。④Q2-A 整卡 62% 不透明 + 文字转 muted；Q4 彩纸点击瞬间喷、与过渡并行。⑤**实测抓到一个 bug 并修复**：子任务在编辑态不重建 DOM，`disabled` 必须在 apply 后解除，否则勾选框永久禁用。⑥测试 `verify-confetti.py` 扩到 **24 项全绿**（新增 6 条过渡断言：点击即 `.is-completing` / 过渡期内状态未切换 / 删除线只覆盖文字宽（h4 68 = 文字 68）/ 播完才落库 / 撤销反向过渡 / 减少动态无过渡类）；回归 verify-task-drawer 59、verify-task-subtasks 43、verify-task-board-v2 20、regression 28、batch3 60、v15 44、mobile-nav 44、nav-order 17、verify-notify-center 50、doc-anchors 全绿。SW → v308 | 会话：完成过渡 |
| 2026-12-06 | v309 | 2 / 附 / 14 | **戒烟「周期对比」重做（陛下点名，直接落地）**：①**档位六档 → 五档**，删「三日」（`DIMS` = 今日/周/月/季/年），`quitCompare` 里对应分支整块移除。②**原「昨日」改为「今日」**——陛下口径：「昨日这个是和今天对比，昨天就是 00:00 的数据，今天就是包含今天」。实现为本期 = `today 00:00 → 现在`（`curDays=1`，含今天，随时间实时增长）、上期 = `昨天 00:00–24:00`（`prevStart=addDays(today,-1)`）。主数字（大字）取**今天**（陛下选「今日为主」），对比行写「昨天 N 支」并在尾部加 `· 今天算到现在`，说明两侧天数天然不等。③**其余四档口径一律不动**（周=本周一起、月/季/年=首日至今天，上期取等长同期）。④**顺手修一个真实算错数的缺陷**：上期原按「上期首日 + 相同天数」取，遇「本期比上期长」的日子会越界压进本期——3/31 的上月同期覆盖到 3/1~3/3、6/30 的上季同期覆盖到 4/1、9/30 与 5/31 同理，导致两边重复计数、涨跌幅失真。修法：`prevCap = 本期首日 − 上期首日`，`prevDays = min(prevDays, prevCap)`，上期永不越过本期首日。⑤`quitCompare` 返回值新增 `prevDays` / `note`；`quit-compare-dim` handler 加白名单兜底（非法 dim 回落「月」）。⑥`quitCmpTag` 未改（减=绿 `--good` / 增=红 `--bad`，戒烟语义正确）。**覆盖 7 个边界日做了区间推演**（12-06 / 3-31 / 6-30 / 5-31 / 12-01 / 2-01 / 9-30），全部无重叠，截断生效 4 处。测试：`verify-quit-sum` **23 → 30 项全绿**（新增：五档且无「三日」/ 默认「月」/ 今日档有卡 / 对比行写「昨天」/ 标注「今天算到现在」/ **今日档大字 = 今天 00:00 起的支数** / **对比行 = 昨天整天的支数**）；**顺手修掉脚本种子的幽灵 id**——原来种的是 `h_smoke`，而戒烟模块真实记录 id 是 `RECORD_IDS.quit = 'h_drink'`（v170 起独立模块），此前「数据汇总」类断言只查文案所以没暴露，本次加数值断言后立刻炸出，已全改 `h_drink`；verify-quit-page 32、quit-pack 57、quit-cal-daytip 33、quit-checkin 21、quit-backfill 18、regression-v3 28、v15 44、mobile-nav 44、`node _check_script.mjs` 无缺失 handler 全绿；`verify-quit-multi` 超时在 `.pips .pip` 选择器（v2 卡片改版后既有腐化，与本次无关）。SW → v309 | 会话：戒烟周期对比重做 |
| 2026-12-06 | v310 | 2 / 附 / 14 | **买烟统计（月/季/年）落到两处（陛下点名，直接落地）**：①**只给总量、不做对比**——买烟是存量动作，包数与金额本身就是答案，加涨跌徽标反而误导，所以整块**没有任何 `qcmp` 徽标**。②四格 = **买烟包数 / 买烟花费 / 平均每包 / 折合每支**；陛下明确**不加「每支成本」**（数据汇总里那张已存在，避免重复）。③窗口 `packStatWindow`：`月`=本月 1 号 00:00、`季`=当季首月 1 号、`年`=1/1，右界一律到**今天 24:00**（`new Date(y,m,d+1)`，含今天）。价格缺失的包**计入包数但不计入金额**（不猜 0 元），副行写「N 包未填」。④**两处复用同一函数** `quitPackStatHtml(dim, compact)`：戒烟页插在「数据汇总」**上方**、独立 `.panel` 包裹（带「记一笔」按钮）；统计页传 `compact=true` 嵌进「戒烟」块内部（`.pack-stat.compact` 用顶部分隔线代替外框、隐藏按钮、标题降级、Tab 保留）。⑤买烟列表面板标题「买烟记录」→**「买烟明细」**，避免与统计块重名；「记一笔」按钮移入统计块标题。⑥状态变量 `quitPackStatDim`（模块级不进 state，默认「月」）；新动作 `pack-stat-dim`（白名单兜底）。⑦CSS 只在 `theme-v2.css` 追加 `.pack-stat*`（≤720px 破两列、打印隐藏 Tab）。**实测**：1440 两处渲染正常；390 两列 140×2、无横向溢出；三档包数单调递增（月 2 → 季 6 → 年 8），均与种子对数。⑧**顺手修的测试脆弱点**：`verify-quit-page` 的 `SUM` 原取 `document.querySelector('.qsum-grid')` 第一个网格，新增块后取错对象 → 改为按「数据汇总」面板标题定位。测试：`verify-quit-sum` **30 → 49 全绿**（新增 16 项买烟统计断言 + 统计页紧凑版 4 项，另把「12 张卡」拆成「状态卡 12 + 合计 16」两条）；quit-page 32、quit-pack 57、quit-cal-daytip 33、quit-checkin 21、quit-backfill 18、regression-v3 28、v15 44、mobile-nav 44、batch3 60、`node _check_script.mjs` 无缺失 handler 全绿。**已上传 v310** | 会话：买烟统计 |
| 2026-12-06 | v311 | 2 / 附 / 14 | **线上实测（陛下令：测试账号造假数据）抓到一个真实缺陷并修复**：①**做法**——备份测试账号云端数据（rev 1161 / 2 包 / 7 条）→ 临时开戒烟模块 + 写入 22 包（含 3 包无价）+ 2 包去年 + 193 支抽烟 + 66 次忍住 → 线上跑 35 项断言 → **按备份还原**（回读确认 packs 2、cravings 7、`quit.on=false`、导航无戒烟入口、统计页无买烟块，与测试前一致）。②**缺陷**：统计页紧凑版**只靠 CSS `display:none` 藏「记一笔」**，按钮**仍在 DOM 里**，键盘 Tab 能聚焦到看不见的按钮。修法：`compact` 时**根本不生成**该按钮（`(compact ? '' : '<button...>')`），CSS 那条留作兜底并加注释说明原因。③线上其余 34 项全绿：戒烟入口恢复、四格齐全、三档切换、包数/花费单调（月 2→季 22→年 22）、去年 2 包被「年」档正确排除、3 包未填价格时副行写「19 包有价格 · 3 包未填」且平均每包按 19 包算、桌面四列、390px 两列、无横向溢出、无 JS 异常。④新增回归断言 `紧凑版不生成「记一笔」`（校验 DOM 里没有该按钮，不是只看可见性）。测试：`verify-quit-sum` **49 → 50 全绿**、quit-page 32、`node` 无缺失 handler。SW → v311 | 会话：线上实测 |
| 2026-12-06 | v312 | 4 / 附 / 14 | **清债三处修复（陛下逐条点名，全部要修）**：①**一次性多还的「—」幽灵行**——`normalizeMoney` 把非法 `ym` 清洗成空串，但 `moneyPlanView` 无条件渲染，`ymLabel('')` 输出「—」，界面上就是一条「— ¥1500」。修法：渲染前 `.filter(ym 合法)`；**不动数据**（模拟层按 `ym === 当月` 匹配，空串永不命中，纯粹是显示噪声）。实测 4 条脏数据中 2 条非法，列表中只剩 2 条合法项，`load` 回读仍是 4 条。②**还款记录跨年补年份**——原来只 `slice(5)` 输出 `MM-DD`，2025-12-05 与 2026-12-05 长得一模一样。改为：今年内仍 `MM-DD`（列表通常只看近期，不必每行变长），往年显示 `YY-MM-DD`（`25-06-05`），行上加 `.is-old`。③**总览「已还」口径说明**——KPI 下加 `.mh-note`：「已还」= 初始总额 − 当前欠款（含直接改余额），与「记录」页流水合计不是同一个数。**④顺手修的排版缺陷**：`.mlog` 每行自己是独立网格，只给 `.is-old` 加宽会让跨年行的债名右移、看着没对齐；改为**所有行统一 56px 列宽**（像素实测两行债名起点均为 x=117）。样式只加在 `theme-v2.css`（`.mh-note` / `.mlog` 列宽 / `nowrap`）。**本地 mock 验证 13 项全绿**（含「数据层仍 4 条只是不渲染」「同月同日不同年份可区分」）。回归：debt-card 22、money-v88 20、v89 24、v90 29、v91 34、v92 23、v94 32、intro 24 全绿；v95 23/24 与 budget-actions 21/25 为**改前基线同样失败**（stash 对照确认，锁定旧色号），已写入地图备查。SW → v312 | 会话：清债三修 |
| 2026-12-06 | 假数据 | 6.1 / 附 / 14 | **运动模块造假数据，并把三个硬约束写进 6.1**（陛下令：造各种模式、各种频率、带历史的假数据，保留不还原）。11 实例 / 356 条有效记录 + 1 墓碑，跨 89 天。7 种可新建模式 + 2 种已下线模式（swim/yoga 验证 `retired` 仍渲染）；频率覆盖每天 / 每周选日 / 单日多次（跳绳 `perDay=2`）；`recMode` 覆盖 fixed 与 manual；字段填满（配速/步频/心率/组数/负重/踏频/均速/心率区间）；特殊状态含 2 条跨天待填 + 1 条今天待填 + 1 条 skipped + 1 条墓碑。**新增 6.1 末段「手写运动假数据三个硬约束」**：①`tIdx` 必须在 `targets` 长度内（steps/rope/strength/ball 只 1 档）；②`records[].sportId` 必须指向真实实例 id，否则待补永远不出现；③今天的 `pending` 不进「待补」胶囊（只认跨天 pending），造数据想看到胶囊必须把日期设在今天之前。**避免重名**：原账号已有「跑步」「每日步数」，新增实例改名「晨跑」「通勤步数」。验证 19/19 全绿。纯数据与文档，**未动 index.html、未 bump 版本、未出包** | 会话：运动假数据 |

---

## 附：回归脚本分层

| 层 | 脚本 | 项数 |
| --- | --- | --- |
| 语法 | `node _check_script.mjs` | — |
| 后端单测 | `e2e/test-ics.php` / `test-schedule.php` / `test-push.php` / `test-push-tick.php` / `test-habit-notify.php`（运行器 `verify-habit-notify.py`） | 64 / 130 / — / — / 82 |
| 集成 | `verify-ics-subscribe.py` / `verify-api-http.py` | 9 / 33 |
| 主回归 | `regression-v3.py` / `verify-v15.py` / `verify-mobile-nav.py` | 28 / 35 / 44 |
| 批次 | `verify-batch2.py` / `verify-batch3.py` / `verify-batch4.py` | 51 / 60 / 20 |
| 通知专项 | `verify-notify-route.py` / `verify-countdown-notify.py` / `verify-ics-export-matrix.py` / `verify-modal-mobile-2a.py` / `verify-modal-backdrop.py` / `verify-notify-toast.py` / `verify-task-drawer.py` / `verify-delete-undo.py` | 56 / 27 / 14 / 21 / 28 / 46 / 47 / 38 |
| 站内通知中心（v305 起） | `verify-notify-center.py` | 50 |
| 完成动效（v307 起，v308 含过渡） | `verify-confetti.py` | 24 |
| 视觉 | `audit-contrast-v33.py` / `audit-stock-contrast.py` / `audit-cmd-contrast.py` | 2532 取样 |
| 文档 | `e2e/check-doc-anchors.py` | — |

跑法见 `docs/DEPLOY.md`；本机解释器与 PHP 路径写在 `HANDOFF.md` 的验证段。
| 2026-12-06 | 工具 | 表头 / 附 / 14 | **AI 提速三件套之②③：e2e 总闸 + AI 弹药包 + SOP 三卡（陛下批准，纯工具与文档，不碰 index.html，不 bump 版本）**：①**`tools/run_e2e.py` 总闸**——四档 `--quick`（语法/文档/后端单测/集成，约 50s）/ `--module <14 个模块>` / `--full` / `--list`·`--plan`；五个真实坑已处理：PHP 路径五级探测（不写死 `/tmp/php82`，缺失记黄不记绿）、**假绿拦截**（`verify-api-http`/`verify-habit-notify` 缺 PHP 时静默 `exit 0`，据输出「跳过/未找到」降黄）、**假红消除**（`verify-ics-subscribe` 缺 PHP 会崩）、**侦察脚本隔离**（`verify-mobile-hero` 等零断言脚本进 `RECON_ONLY`，`--full` 也不收）、**已知腐化清单** `tools/e2e-known-red.txt`（命中降为 ○ 且不计退出码，解决「一次报二十个红、分不清新引入」）。实测：quick 绿2/黄12/红0；nav 全绿；habit 绿4/黄1/红3（三个红是 `.habit-card .habit-done` 选择器腐化，v2 卡片改版遗留，非本次引入）。②**`docs/AI-CONTEXT.md` 弹药包（291 行）+ `docs/AI-CONTEXT-FUNCS.md` 附录（1522 行）**——双层结构：主文件只放模块目录（78 个模块的行范围/函数数）+ 快速事实 + state 27 字段 + data-act 统计 + 模块→测试映射 + **SOP 三卡**；完整 855 个函数明细进附录按需查（避免「弹药包本身太长、读它就吃掉上下文」）。生成器 `tools/gen_ai_context.py`（`--stats`/`--dry`），只重写 `@@AUTO:*@@` 标记段、幂等（重跑 md5 不变）、不猜职责（无注释就留空）。**行号实测 18/18 精确命中**。③**SOP 三卡**：SOP-1 新增 state 顶层字段（锚 `money` 块，三处同步 + `verify-import-keep`）、SOP-2 新增通知提醒（11 板块 × 3 渠道，禁绕过路由）、SOP-3 发布出包（含**打包前三查**与 smoke 的时序纠正——必须等陛下上传后再跑）。④**顺手修一处文档腐化**：本节第 1 节通知铁律里的 `board_for（旧名，实际不存在）` 在 `api/push.php` 里从来不存在，真实函数是 `lb_notify_board_of()`（第 972 行），建弹药包时核实修正。⑤`e2e/check-doc-anchors.py` 的 `DOCS` 加入 `docs/AI-CONTEXT.md`（附录纯生成物不纳入）。**零发布污染**：`make_release.py` 的 `AUTO` 只收 `tools/*.php`，新增 `.py`/`.txt`/`.md` 均不进包。测试：`check-doc-anchors` 全过、`_check_script.mjs` 通过。**未 bump 版本、未出包** | 会话：AI 提速三件套 |
| 2026-12-06 | 文档 | 表头 / 14 | **`docs/AI-PROMPT.md` 取代旧开工提示词（陛下点名：切账号后记忆不同，必须靠提示词）**：①**根因核实**——`.workbuddy/` 被 `.gitignore` 第 19 行忽略，记忆目录**不进 git**，换账号/换机器即丢失，所以「AI 该守什么规矩」必须落进 `docs/` 下的文件跟随代码走。②新版提示词**自包含**：先读三份（AI-CONTEXT 定位 / CHANGE-MAP 同步点 / HANDOFF 未开工表）、防撞车（git log+status、版本顺延）、state 三处同步与通知路由纪律、**总闸验收**（`run_e2e.py --quick` + 贴汇总 + 绿黄红○四色含义）、**打包前三查**、**smoke 时序纠正**（必须等陛下上传后再跑，提前跑必红）、收尾登记。③分**完整版**与**极简版**两段，日常小改动用极简版省 token。④旧文件 `docs/给外部AI的开工提示词.md` 标为历史存档并加跳转说明（不删除，`check-doc-anchors` 仍纳入以免反向腐化）。⑤**三份文件互相指引**：CHANGE-MAP 表头、AI-CONTEXT.md 头部、生成器骨架均加入 `AI-PROMPT.md` 指引，AI 读任一份都能发现提示词。⑥`check-doc-anchors.py` 的 DOCS 加入 `docs/AI-PROMPT.md`。测试：锚点全过、`_check_script.mjs` 通过。**未 bump 版本、未出包** | 会话：AI 提速三件套 |
| 2026-12-06 | 文档 | 表头 / 14 | **`docs/AI-PROMPT.md` 按陛下实际在用的任务卡重写（以原件为骨架融合，不再另立结构）**：①**以陛下原任务卡为正文主干**——【任务】【先读】【防撞车】【方式】【出包】【验收】【上线】七节顺序与措辞保留，只在其间嵌入新工具：`AI-CONTEXT.md` 定位法（按行号 Read 别全文 grep）、`run_e2e.py` 总闸（`--quick` / `--module`，含绿/黄/红/○ 四色读法）、e2e 分批跑与 mock 路由提醒、`gen_ai_context.py` 刷新时机。②**保留陛下原件的精确表述**：「先出预览稿给我确认，还是直接落地（二选一写明）」「包备好即停，不主动上传，等我传完再说」「上传完成后（我说一声）跑 smoke」等，不改成臣的口气。③新增【改的时候】与【收尾登记】两节（SOP 三处同步 / 通知路由 / 版本四同步 / LF / 中文 / 地图登记）。④极简版保留。⑤文末加「提示词管不到的三件事」：`--module` 名要准（14 个已逐个实测可用）、`--expect vNNN` 要填真版本、出包与上线是两个时点。测试：锚点全过；14 个模块名 `--plan` 全通。**未 bump 版本、未出包** | 会话：AI 提速三件套 |
| 2026-12-07 | 文档 | 14 | **倒数日独立页执行方案立项（陛下定：先出方案、再按方案落地）**：①新增 `docs/倒数日独立页执行方案.md`，把预览已定稿的卡片版（分类 / 每条配色 / 取色器 / 每年重复 / 置顶 / 进度条 / 删除气泡 + 撤销 / 模块开关）落成 11 节工单：数据模型（`countdowns` 加 cat/color/repeat/pin/start，`modules.countdown` 三处同步）、视图与导航、通知与渠道矩阵、文案变量、页面日历、ICS 三处口径、测试计划、发布、**7 个待拍板决策点**。②`HANDOFF.md` 的「已记下、未开工」表加一行：**仪表盘（今日页）重做时加日历渲染，现在不做**，届时复用 `dayCountdowns`。③`e2e/check-doc-anchors.py` 的 DOCS 与 PLAN_DOCS 均加入该工单（含拟新增符号，按待实施文档豁免）。实测锚点全过；顺带纠正一处笔误——通知模板渲染函数真名是 `lb_notify_text_render`（`api/push.php`），文档里另写的那个名字代码里不存在。**未动 index.html、未 bump 版本、未出包** | 会话：倒数日方案 |
| 2026-12-07 | v313 | 7 / 9 / 10 / 附 / 14 | **倒数日独立页落地（只发前端；三处 PHP 未执行、不进包）**：①新页 `viewCountdown` + 卡片网格（分类 chips / 每条配色 6+1 取色器 / 每年重复 / 置顶 / 进度条 / 删除气泡+撤销），导航顺序 日历 → 倒数日 → 统计；模块开关 `modules.countdown` 三处同步（`normalizeModules` 单独清洗、`setModuleOn` 单独写 `{on,updatedAt}`、`mergeStates` 走 `MODULE_KEYS.concat(['countdown'])`）。②`countdowns` 白名单扩 `cat/color/repeat/pin/start/updatedAt`，合并改「同 id 按 `updatedAt` 取较新」（老条目无 `updatedAt` 仍云端为主）。③`cdCycle` / `cdNth`：每年重复取「下一次」，2/29 平年落 2/28；`remindItems` / `todayTodoItems` 的 view 由 `calendar` 改 `countdown` 并加模块闸。④**日历格只出目标日当天**（陛下 16:45 定）——提前档位只走推送、进通知路由用户列表，不进格子；通知开关 `on`/`notify` 只管通知，**关掉后月视图照样显示**。⑤`buildICS` 倒数日事件 UID `cd-<id>`、+15min、每年 `RRULE:FREQ=YEARLY`、过期一次性跳过；实导 .ics 验证 4 条→3 个 VEVENT、2/29 落 `20270228T090000`、无提前档位事件。⑥`NOTIFY_KIND_BY_VIEW` / `_ICON` / `_VIEW_LABEL` / `_MODULE_OF_VIEW` 四表加 countdown；模板五变量 `{倒数日名称}{剩余天数}{目标日期}{每年第几次}{倒数日分类}` **由 `CD_TPL_VARS_READY=false` 暂时挡住**（后端 push.php 未上线，露出会发出字面量，批 2 改 true）。⑦测试：`verify-countdown` 54、`verify-countdown-calendar` 14（新增：提前档位不进格子 3 项 + 关掉通知仍显示 1 项）、`verify-nav-order` 17、`verify-mobile-nav` 44、`verify-countdown-notify` 27、`verify-notify-center` 50、`verify-modal-backdrop` 37、`verify-calendar` 50、doc-anchors、node 全绿。⑧**已知缺口（前端-only 发布）**：基线 `lb_schedule_countdowns` 无模块闸 → 关模块仍推送；每年重复不推送；`api/ics.php` 未改 → 订阅里没有倒数日（与导出不一致）。三处 PHP 待批 2 装解释器后验证 | 会话：倒数日 v313 落地 |
| 2026-12-07 | v314 | 7 / 9.4 / 附 / 14 | **倒数日后端上线（三处 PHP 首次执行并通过）**：①便携版 PHP 8.2.36 解到项目外目录（`%LOCALAPPDATA%\php82`，设 `PHP_BIN`，不动系统 PATH），扩展 `mbstring / pdo_mysql / pdo_sqlite / openssl / curl / fileinfo`——**`pdo_sqlite` 是单测必需**，缺了 4 个 PHP 单测直接 fatal。②从分支 `v313-backend` 取回三处后端，`php -l` 通过后实测：`e2e/test-schedule.php` **188/188**、`e2e/test-ics.php` **96/96**、`e2e/test-push.php` 28、`e2e/test-push-tick.php` 63、`e2e/test-habit-notify.php` 111、`e2e/test-notify-channel.php` 27、`e2e/test-notify-prefs.php` 96、`e2e/test-mailer.php` 61、`e2e/test-site-mail.php` 28、`e2e/test-backup.php` 31、`e2e/verify-api-http.py` 33、`e2e/verify-ics-subscribe.py` 9；`--quick` **绿 14 / 黄 0 / 红 0**。③补用例（此前新代码零覆盖）：`e2e/test-schedule.php` +21 项（每年重复当天/档位/跨年、2-29 平年落 2-28、`cdNth`、五个变量、模块闸三态）；`e2e/test-ics.php` +13 项（进订阅、UID `cd-`、一次性无 RRULE、提前档位不多出事件、过期跳过、每年 RRULE、2-29 起点、模块关/单条暂停不进、关通知仍进、时刻非法回落 09:00）。④`verify-ics-subscribe` 种子加 5 条倒数日（一次性/每年/2-29/过期/暂停），前端与 `api/ics.php` 各出 21 条事件，UID / DTSTART / RRULE / SUMMARY 全等。⑤`verify-ics-subscribe.py` 与 `verify-api-http.py` 的 PHP 路径改为**先认 `PHP_BIN`**、再回落 `%TEMP%/php82|php81`（原来写死临时目录，便携版装在哪都找不到）。⑥前端放开五个模板变量（`CD_TPL_VARS_READY = true`），`verify-notify-route` 补 3 项锁定倒数日场景 16 个变量（9 通用 + 日期 + 星期 + 5 专属），124/124。⑦`verify-notify-route` 的 med/water 13 项断言未受影响（专属变量按场景过滤）。SW → v314 | 会话：倒数日后端上线 |
| 2026-12-07 | 测试 | 附 / 14 | **清掉 4 条 known-red（脚本跟上 UI 迁移，产品代码未动）**：`tools/e2e-known-red.txt` 归零，`--module calendar` 9/9、`--module notify` 9/9 真绿。①**verify-ics-v33**（16/16）：导航 `settings` → `config`（订阅块在配置页）；种子里的 `repeat: daily/weekly` 已失效——v300 起规范化层只保留 `monthly`、时间改用 `startTime`，改成 monthly + `startTime`，断言从 `FREQ=DAILY/WEEKLY;BYDAY` 改为 `FREQ=MONTHLY;BYMONTHDAY=25`。②**verify-ics-ui**（29/29）：`icsReset` 自 v252 走 `openConfirmPop` 气泡，脚本原来等原生 `dialog` 永远等不到——新增 `pop_confirm()` 点 `.pop.on [data-pop-yes]/[data-pop-no]`；另补一条「重新生成前弹气泡确认」。移动端补 `wait_for_selector('#ics-url')`（`ics_status` 异步回填，固定 900ms 会偶发 `w=-1`）。③**verify-remind-v33**（60/60）：同样 `settings` → `config`；`repeat: daily/weekly` 改 monthly；顺手修一处**测试自身的 bug**——打卡按钮用 `[data-act^="habit-"]` + `.first` 会点到别的动作，改精确 `[data-act="habit-ok"]`。④**verify-push-ui**（40/40）：清空确认改点气泡，文案断言跟着改成「推送会停用」（现文案是「清空后推送会停用，5 秒内可撤销找回」）。**判定依据**：四条失败点全部落在 v252（confirm → 气泡）与 v300（面板迁 config、repeat 只留 monthly）两次 UI 迁移，与倒数日无关，所以修脚本而不是改产品 | 会话：批 3 清债 |
| 2026-12-07 | v315 | 9.4 / 7 / 附 / 14 | **线上实测查出三个真 bug 并修复（v313/v314 发布后）**：①**弹窗里的「置顶」开关点不动**——全局 click 委托只处理 `[data-role="notify-switch"]`（`pin-switch` 无处理器），保存时 `pin` 恒为 false，置顶只能靠卡片上的图钉按钮。②**清债弹窗的通知开关点不动**——`data-role="debt-notify-switch"` 同样没被委托覆盖（属性选择器精确匹配），自 `dc2629b` 引入起就是死的。修法：委托补两条分支，**清债那条必须带 `locked` 守卫**——`.sw.locked` 只有 `opacity/cursor`（app.css:4845）、没有 `pointer-events:none`，不挡就会「界面显示已开启却永远不发」（没有还款日就没有排程）。③**配置页首屏「日历订阅」卡在「读取中」**——`icsLoad()` 取到状态后只在 `view === 'settings'` 时 `render()`，而区块在 config 页；同批的 `pushLoad`/`mailLoad` 都写了 `view === 'config'`（`pushLoad` 那段注释就是 v71 修同一个 bug 的记录），只有 `icsLoad` 漏了。④附带修**日历格 title 属性未转义**：倒数日与待办标题直接拼进 HTML 属性，标题含 `"` 会截断属性并把后半截变成正文（线上实测 `A"B<C>D` → 属性在 `A` 处断开、后半截变成正文），两处都包 `esc()`。⑤顺带修 `verify-money-v95` 的**过期种子**：脚本没 mock 时钟、流水写死 `2026-11-03`，预算页显示当月 → 每月换月必红（v312 已记录），改成按当月动态生成，24/24 绿。**新增断言 12 条，每条都用 `git stash` 对照验证过「旧代码上必红」**。**全模块回归零新增失败**（所有红项均与旧代码逐一对照确认为既有腐化：task 2 / habit 5 / move 7 / stats 3 / data 1 / quit 1 / weight 1）。不碰 state 字段、不碰后端。**已上传（21:2x），冒烟 6/6（线上 v315），测试账号线上复测 17/17**：配置页**首次**进入即有订阅地址、状态不再是「读取中」；弹窗置顶开关 `sw`→`sw on` 且保存后卡片带置顶；日历格 title 完整显示 `A"B<C>D`、无挤出来的坏文本；清债开关还款日填 0 时锁定点不动、填 5 解锁后点得动；测试条目已清空、已退出登录、全程无 JS 错误 | 会话：v315 修 bug |
| 2026-12-07 | 文档 | 附 / 1 | **新增《回归提速分析-2026-12.md》**：以 v315 那 2 小时 06 分为样本做时间账单（纯等待跑测试 ≈ 80 min，占 63%），量化测试体系的四个结构性问题——①`run_e2e.py` 串行无并发，73 个脚本顺序跑；②每个脚本自起 server + Chrome，固定开销 ≈ 9.6s × 73 ≈ 12 min；③e2e 里 **869 处 CSS 类名引用**（对比 1,094 处 `data-act`），其中 51 处集中在习惯卡、8 个类名在代码里**已完全消失**（潜伏腐化）；④**20 个红脚本（占 73 个的 27%）**，全部经 stash 对照确认为既有腐化。给出四阶段路线：第一阶段并行化 + 共享 fixture + 可诊断输出（约 1.5h → 全量扫 60 min 变 12–20 min）；第二阶段清 20 红 + `known-red` 常态化；第三阶段选择器契约 + 全面改用 `data-act` + 覆盖率卡口（把腐化从结构性问题降级为约定问题）；第四阶段抽 fixture + 拆 `index.html`。**注意：陛下 2026-12-07 决定「暂时都不做」，本文只是分析，未动工具链** | 会话：v315 复盘 |
| 2026-12-08 | v316 | 新增 9.7 / 9.2 / 10 / 14 | **官网落地（方案 C）**：新增独立 `home.html`（设计稿保留），工作台 `index.html` 不改名，nginx 根路径指向官网；官网接真实 6 个 action（含 reset）；主站新增 `goHome()` 含本地与 reset 两处豁免；SW navigate 缓存键改按 `origin+pathname`；新增 og-cover-v2 与 apple-touch-icon-180。后端零改动，旧登录弹窗保留 | 陈下 |
| 2026-12-08 | v317 | 9.2 / 10 / 14 | **修「注册成功却提示注册失败」**：根因是 `cloudDoRegister` 里 `const mode` 与全局 `mode='app'` 撞名抛 TypeError（v126 引入，18 天），局部改名 `regMode`；同批把 sync 移出登录/注册主 try、去掉 4 处 `mode='landing'`、401 走 `goHome()` | 陈下 |
| 2026-12-08 | 工具 | 附 / 14 | **视觉审计 audit-* 移出 `--full` 默认范围（陛下批准，纯工具，不碰 index.html，不 bump 版本）**：①**依据**——2026-12-08 建立的 v317 全量基线实测：15 个 `audit-*` 脚本合计 **928.7s = 15.5 分钟，占全量 75.4 分钟的 20.5%**，而它们只做对比度/样式取样、**不验证功能**（4 个还常年红）。②**改法**——`tools/run_e2e.py` 的 `FULL_PREFIXES` 去掉 `audit-`；`--full` 组装时跳过 `视觉` 组、`rest` 收集遇到 `audit-` 前缀直接跳过；新增 **`--with-audit`** 开关显式开启。③**实测脚本数**——`--full` **136 → 121**，`--full --with-audit` 仍 **136**（15 个 audit 全在），默认模式 audit 残留 0。④**顺带修一个自己引入的 bug**：首版只把 `audit-` 从 `FULL_PREFIXES` 去掉，导致 `--with-audit` 时 `rest` 的最后一道前缀检查把 12 个 audit 全挡掉（只有 `视觉` 组那 3 个在）——补一条 `fn.startswith('audit-')` 的独立分支才修好，已用 `--plan` 复核。⑤同步更新文件头用法说明与铁律段（原写「只跑 verify-/test-/audit-/regression- 前缀」）。验证：`--quick` 绿 14 / 黄 0 / 红 0；`ast.parse` 语法通过。**未动 index.html、未 bump 版本、未出包** | 会话：audit 移出 --full |
| 2026-12-08 | 测试 | 附 / 14 | **`e2e-known-red.txt` 建立全量基线登记（陛下放开 12-07 暂缓的第 3 条，纯工具，不碰 index.html，不 bump 版本）**：①**依据**——v317 首次 `--full` 实测（绿 101 / 红 35 / 75.4 分钟）+ **逐个单独重跑 31 个全部复现 exit=1**（用时 22 分 26 秒）。②**归属判定**——本次会话只改 `db/schema.sql` / `docs/DEPLOY.md` / `tools/run_e2e.py` / `docs/CHANGE-MAP.md`，`git diff 93f855c..HEAD` 核实**完全没碰 index.html / service-worker.js / assets/**，故与这 31 个红无关。③**登记 31 条**并按根因分三类：A 选择器随 UI 改版消失 15 条（`habit-card .habit-done`、`.sp-chan-opt`、`data-skin`、`.modal-card submit`）、B 脚本自身崩溃 1 条（`verify-stats-v80` 的 `by_label` 返回 None → `None + int`）、C 断言过期 11 条；另 4 条视觉审计（`--with-audit` 才跑）单列一节。④**4 个后端红不登记**——`test-push-tick` / `test-notify-channel` / `test-notify-prefs` / `test-site-mail` 的红是本机 PHP 缺 `pdo_sqlite` 所致（环境问题），补扩展后重跑全绿（63 / 27 / 96 / 28 项），已确认未误登记。⑤**标注「该删而非该修」**：`verify-cloud-skins.py` 测的是 **v135 已删除的皮肤机制**（找 `data-skin="cloud-focus"`），清理时优先删整个脚本。⑥效果：闸门恢复信号价值——只报「新红」，既有腐化标 ○ 不计退出码。验证：`load_known()` 读到 31 条且全为裸文件名；`--quick` 绿 14 / 黄 0 / 红 0 / 退出码 0。**未动 index.html、未 bump 版本、未出包** | 会话：known-red 建基线 |
| 2026-12-08 | 工具 | 附 / 14 | **`run_e2e.py` 脚本级并行 + 内存自适应 + 超时重试（陛下放开 12-07 暂缓的第 1 条；纯工具，不碰 index.html，不 bump 版本）**：①**实测收益**——`--full --jobs 5` 用时 **1411.3s = 23.5 分钟**（串行基线 75.4 分钟，**提速 3.2 倍**）。②**前置检查抓到一处真冲突**：固定端口 `38558` 被 `verify-breathe-page.py` 与 `verify-weight-chart.py` 共用，两脚本都在开头起服务器 → 并行必 `Address already in use`。已改为 `port=0` 探测 + `srv.server_address[1]` 读回，并删掉写死的 `PORT = 38558` 死代码；实测两脚本同时启动无冲突（breathe-page exit=0）。③**并行跑出 2 个新红并定位根因**：`test-layout.py`（`Page.click` 等不到 element stable）与 `verify-modal-mobile-2a.py`（待办弹窗无横向溢出）**串行单独跑均 exit=0**，5 路小规模复现也绿 → 非 CPU 争抢而是**长时间高并发累积**：机器总内存 7.9GB、可用仅 0.9GB，5 路各起 Chrome 加陛下自己的 26 个 chrome 进程，内存不足致渲染不稳。④**对策两条**：**内存自适应封顶**（新增 `_free_mem_gb()`，每路预留 0.9GB，`jobs` 自动下调；实测可用 0.84GB → 封顶 2 路）；**`--retry`** 对「超时/启动失败」类假红重试一次（**断言失败不重试**，那才是真信号）。⑤实现：`concurrent.futures.ThreadPoolExecutor`（子进程 I/O 密集，无需 multiprocessing），`--jobs 1` 退化为原串行行为；实时打印 `[n/总数]` + `flush=True`；**汇总前按「组+脚本名」排稳**（并行完成顺序不固定，便于与基线逐项对照）。⑥验证：`--quick --jobs 4 --retry` 绿 14 / 红 0 / 30.0s；`--quick`（串行）绿 14 / 红 0 / 退出码 0；`ast.parse` 通过。**未动 index.html、未 bump 版本、未出包** | 会话：run_e2e 并行化 |
| 2026-12-08 | 测试 | 附 / 14 | **清红 15 条（31 → 16 登记）+ 修截图污染源码目录（B 方案：只修脚本、产品代码零改动）**：①**修好 9 条**——`verify-stats-v80`（五格「待办」→「未开始」致 `by_label` 返 None → `None + int`）·`test-merge.mjs`（v304 起 `mergeStates` 调 `notifyLogMerge`，`new Function` 未注入 → ReferenceError；**该脚本测的是 v31/v78/v198 三次事故的核心函数**）·`verify-weight-chart`（四档加「近」字）·`verify-archive`（mock 缺 `task_log_add`/`task_log_list` 路由 → 404 → console error）·`verify-algo-modal`（**断言口径错**：比 bottom 却叫「垂直居中」，28px vs 38.4px 必然差 10.4px，改比中心点）·`verify-import-keep`/`verify-delete-undo`（v313 倒数日独立成页、`.cd-item`→`.cd-card`）·`test-conflict`（任务弹窗 `modal-card`→`task-sheet`；v317 登录即同步写库，rev 基线改动态取）·`verify-move-modes-v179`（「记录数据」→「含 N 项数据」）。②**删 5 条**（「该删而非该修」）：`verify-cloud-skins` + 4 个 `audit-*`，全测 v135 已下线的九套皮肤。③**修截图污染**：`verify-logo.py` 截图从被跟踪的 `docs/images/` 改到未跟踪的 `_shots/`。④**清红口径**定为：只修「产品行为没变/有意变更且性质明确」的，遇到需重新定义验证口径的停下报陛下。剩余 16 条性质已分类写进 HANDOFF「测试现状」 | 会话：清红 B 方案 |
| 2026-12-08 | 工具 | 附 / 14 | **修「测试偷偷连线上站」规则漏洞 + 清误提交产物**：①`e2e/verify-online-habits2.py` 真连 `https://todo.csl88.top` 并用 `test@sl00.top` 登录，但文件名无 `live-` 前缀、逃过 `run_e2e.py` 过滤（该过滤只认 `startswith(('live-','shot-','shots-','audit-archive'))`）→ 加进 `RECON_ONLY`；`--full` 121→**119**、`--with-audit` 136→**130**。②`git add -A` 把 `e2e/out-v33.ics`（测试产物）带进版本库，已 `git rm --cached` + `.gitignore` 加 `e2e/out-*.ics`。**教训：提交一律 `git add <具体文件>`** | 会话：清红 B 方案 |
| 2026-12-08 | 测试 | 附 / 14 | **更正误判并修好 `verify-task-comments`（登记 16 → 15）**：此前把「抽屉标完成不写任务日志」判为产品缺陷，**实际是我读代码时停在 `save(); render();` 就下了结论**——紧接着就有 `taskLogAdd(t.id, 'status', {from,to})`，`taskLogLoad` 也会 `refreshTaskTimeline`。真因是脚本固定等 700ms 不够：v308 过渡动画 → save/render/taskLogAdd → POST → GET 回读 → 重绘，四段异步串联约 1.2s。改成 `wait_for_function` 等「完成了任务」（最多 8s），20/20 全绿，产品代码零改动。HANDOFF/MEMORY/基线文档同步改为「修好 10 条、剩余 15 条、性质已查明 4 条」 | 会话：更正误判 |
| 2026-12-08 | 工具 | 附 / 14 | **`run_e2e.py` 失败可诊断输出（交接文档第 7 节第 1 项；纯工具，不碰 index.html，不 bump 版本）**：①**原问题**——`subprocess.run(stdout=PIPE)` 把子进程输出攒到退出才一次性读，超时/挂死时**拿不到任何现场**；红行只打 12 行尾巴，还得人肉在 traceback 里找是哪条断言挂了。②**实时流式收取**——改 `Popen` + 独立读流线程（文本行模式），边跑边进内存、边写 `e2e-logs/<时间戳>/<脚本名>.log`；子进程加 `-u` 与 `PYTHONUNBUFFERED=1`/`PYTHONIOENCODING=utf-8`（**否则 PIPE 下 Python 自身缓冲，超时仍是空的**，这是原实现拿不到现场的真因）。③**红行自解释**——新增 `_assert_lines()`/`_diagnose()` 解析 8 种历史断言格式（`✗ name << detail`、`✓ name`、`PASS name`、`FAIL name | detail`、`[FAIL] name`、`[OK] name`、`FAIL: name | detail`、`[PASS] name`；长标记优先匹配，汇总行 `PASS 12 / 14` 排除），红行下依次打印「最后失败断言 → 最后一条断言 → 日志路径 → 尾巴 12 行」。④**超时不留僵尸**——`_kill_tree()` 用 `taskkill /F /T` 连 Chrome 孙进程一起杀（原来只杀父进程，残留 Chrome 继续占内存，会污染后续并行脚本）；`stdin=DEVNULL` 防脚本误等输入挂死。⑤**开关**——新增 `--live [PATTERN]`（实时回声，可只透传脚本名子串，并行时带 `[脚本名]` 前缀；**默认关**，否则 119 个脚本刷屏）与 `--no-log`；跑完 `_prune_logs()` 只留红/已知腐化的日志，全绿则删掉整个运行目录；`.gitignore` 加 `e2e-logs/`。⑥**验证**——探针脚本（3 条断言后 sleep 60s，timeout=3）实测：实时回声正常、3.6s 被杀、**半截输出 3 行完整保留**、日志落盘、诊断块正确指出「最后失败断言：第二项失败 << 期望 44 实际 38」；`--quick` 绿 14 / 黄 0 / 红 0 / 61.0s / 退出码 0；`--module stats` 实测 `verify-trend-v41` 红行直接给出「最后失败断言：百分比在合理范围 << -1」+ 日志路径，绿 6 / 已知 1，绿脚本日志已清理只剩 1 份。**未动 index.html、未 bump 版本、未出包** | 会话：失败可诊断输出 |
| 2026-12-08 | 工具 | 附 / 14 | **修「内部失败被当成绿」的闸门盲区（交接第 7 节第 2 项；工具 + 一个测试脚本，不碰 index.html，不 bump 版本）**：①**根因**——`e2e/` 下 **40 个脚本**只 print 失败项、从不设退出码，`verify-med-card` 内部 13/15 也 exit 0，总闸按退出码判绿 → 内部失败静默通过。②**两层修复**——(a)**脚本侧**：`verify-med-card.py` 末尾按失败数 `sys.exit(1)`；两处写死「两列」的断言改为按 `theme-v2.css §7b` 的断点推算（新增 `expect_cols(vw, layout)`，1440 视口期望 3 列）——`.vital-grid` 早已按屏宽放开到 2/3/4/5 列，原断言属腐化，改后 13/15 → **15/15**；(b)**运行器侧**：新增 `_internal_failures()`，**exit 0 但输出里有失败项 → 判红**，一次覆盖全部 40 个脚本（逐个加退出码不现实）。③**解析口径（防误判）**——8 种断言格式长标记优先匹配；`FAILED`/`PASSED` 因标记后紧跟字母被排除；`PASS 12 / 14`、「13/15 通过」、「21 通过 / 4 失败」、「通过 13 项，失败 2 项」、「失败 0 项」都认；11 个用例单测全过。④**顺带修正日志策略**——原「只留红/已知腐化日志」在 `--full` 下实测失效（想复查某个绿脚本时文件已删），改为**整次运行全部保留 + 滚动保留最近 5 次**（每次约 2–3MB）。⑤**全量实测**（`--full --jobs 2 --retry`，**34.8 分钟**）：绿 99 / 黄 0 / 红 6 / 已知 14。新拦截抓到 **4 个一直静默的绿**——`verify-backfill`（14 通过 / 1 失败）· `verify-push-lock`（25/2）· `verify-stock-v31`（21/3）· `verify-three-layouts`（15/23，`[wide]` 布局已不存在、三布局越界 6），**逐个单独复跑确认均 exit 0 且确有失败项，无误判**；另 2 个红是并行偶发（`test-merge.mjs` 单跑 15/15、`verify-archive.py` 单跑 52/52）。⑥**这 4 条未登记 known-red、未改断言**——性质待裁定（B 方案口径：产品设计是否已变要先定「什么算对」）。验证：`--quick` 绿 14 / 48.7s / 退出码 0；`--module med` 绿 8（含修好的 `verify-med-card`）。 | 会话：失败可诊断输出 |
| 2026-12-08 | 工具 | 附 / 14 | **本会话收尾：两笔提交推送（`8702b51` / `3f593d0`），HEAD 与 origin/main 同步**。①`8702b51` 失败可诊断输出 + 内部失败兜底 + 日志滚动（详见本表上方同名条目）；②`3f593d0` `verify-med-card` 按失败数 `sys.exit(1)` + 两处「两列」腐化断言改为按 `theme-v2.css §7b` 断点推算的 `expect_cols`，13/15 → **15/15**。③**方案已复核**：6 项假设实测通过（`-u` 已加 / 内存封顶 2 路 / `test-merge` 连跑 3 次全绿 / 前端 392 类名命中 96.7% / 后端 153 函数 702 调用点 / diff 行号精确命中 863 个函数），4 处修正并入看板。④**S2 标注更正（陛下指出）**：「共享 fixture」含两件事——运行环境共享确实否决（假时钟），**代码片段共享可做且必须做**（64 脚本用 `exec` 复制 192 行引导码），新增**阶段 0.5 抽 `e2e/_boot.py`**，原则「代码共享、状态不共享」。⑤**四项已拍板**：4 条静默绿先登记再查性质 · 15 条 known-red（4 直接改/11 按现实现重写）· `file://` 保留（方案 B 出局）· `docs/HANDOFF.md` 为正式版。⑥方案看板 `_preview-e2e-plan-2026-12-08.html`（12 节，`_workbuddy` 外、`.gitignore` 忽略）。验证：锚点全过；`--quick` 绿 14 / 红 0 / 61.0s。**未动 index.html / assets / api，未 bump 版本、未出包** | 会话：失败可诊断输出 |
| 2026-12-09 | 测试 | 附 / 14 | **阶段 0「让红可信」：known-red 15 → 2，`--full` 首次做到 0 条新红（只动 e2e/tools/docs，产品代码零改动、不 bump 版本）**：①**4 条「静默绿」全部查明，都是测试侧问题，不是产品缺陷**——`verify-backfill` 种子用了 `h_smoke` 而 v170 起 `RECORD_IDS.quit='h_drink'`（戒烟是独立模块），`quitHabit()` 返回的 id 恒为 h_drink → `cravingsOf` 数不到记录；表现极具迷惑性（同卡同时显示「连续 1 天没抽」和「还剩 20 支」）。已排除假时钟（去掉仍红）、开包同秒边界（首条 +60s 仍红）、记录数边界（19 条仍显示 20 支）三个假设。`verify-push-lock`（v252 清空地址改 `openConfirmPop` 气泡，脚本还在等原生 dialog）· `verify-stock-v31`（v84 面板合并后操作记录收进「本月/区间/时间线」第三格，默认在本月没有 `.log-row`）· `verify-three-layouts`（wide/side 两套布局已被 v87/v298 删除，只剩 flat/framed/top；另外 top 的 `.nav` 是 `overflow-x:auto`，滚动容器内的 nav-item 天然越界，原「任何元素越界即失败」对它误判）。修好后 15/15 · 28/28 · 24/24 · 28/28 全绿。②**11 条按当前产品实现重写，10 条清空**（habit 4 + move 6 + quit 1，共 222 条断言）：v2 习惯卡把单通栏 `.habit-done` 改成 `.hc-btn.no`+`.hc-btn.yes` 双按钮（habit-btn 35/35 · deadline 16/16 · month 39/39 · quit-multi 30/30）；本月概览多了 `!optional && !isModuleAnchor` 过滤 → 四常驻模块不再计入（应打卡 104→79、达标 47→42、53%、最低项换成隔天习惯）；运动卡在 v170 后是只读 + 「去运动」入口（「19:20 左右/上次 昨天/追平上周/目标步数」文案全删）；`#sp-starttime` 已从新建表单移除只剩读取（v184 38/38）；v249 起删除确认改气泡。**move 6 条的最大坑：运动编辑弹窗变长后，提交按钮在视口外时 Playwright 的 click「执行但不落到元素」——不报错、事件不触发，表现为点了没反应/弹窗不关/数据没存**；改用 `form.requestSubmit()` 后 29/29 · 34/34 · 91/91 · 22/22 全绿。③**2 条并行偶发**：`test-merge.mjs` 在 `run_one` 加 `_is_node_syntax_flake()`（纯 node + SyntaxError 报中文标点，六种形态单测全过，连跑 3 次 15/15）；`verify-archive` 是假时钟下的 save 计数时序，改在 Python 侧轮询 mock 计数器（不受假时钟影响，**没用 wait_for_function**），连跑 3 次 52/52。④**发现 2 个产品缺陷，只报告未修**：(a) `siteMailLoad()` 拉完 `site_mail_status` 没 `render()`，而 `pushLoad`/`icsLoad`/`mailLoad` 三个同类函数都有（注释还写着「v71 搬到配置页后忘了改这里」这个坑），导致管理员「站点邮件」面板永久停在「正在读取…」；补一行即 19/7→25/25。(b) `habitPulse()` 选择器没跟上 v2 卡（找 `.habit-done`/`.hd-dot.today`，实际是 `.hc-btn.yes`/`.hw-cell.is-today`），v2 卡打卡完全没有点击动效（震动是独立调用所以仍有）；补选择器即 17/17。两条都保留 known-red 登记并写明根因，修好即绿。⑤**验证（最终）**：`--full --jobs 2 --retry` → **绿 117 / 黄 0 / 红 0 / 已知 2 / 2013.5s / 退出码 0**，**本项目第一次做到「0 条新红」**；`--quick` 绿 14 / 45.2s。⑥**过程中修 3 个工具问题（都不是产品代码）**：(a) `--full` 扫目录不区分扩展名，把 `.mjs` 塞进 `python -u` 执行路径 → `test-merge.mjs` 长期报 `SyntaxError: invalid character '，'`（Python 3.12 的报错与 node 极像、崩溃 0.4s 与真跑 0.48s 极近，**曾被误判成并行偶发**，白做了 20+ 次单跑、8 路压测、IO 高压、locale 对照）；修法=按扩展名分流 `mjs()`/`py()` + `_node_target()` 解析（`.mjs` 可能在 `e2e/` 也可能在仓库根）。(b) `--retry` 从「只重试进程超时」扩成四类，新增 `_is_unsafe_port_flake()`（随机端口撞 Chrome 黑名单 6666 → `ERR_UNSAFE_PORT`，`verify-med-form` 实测）与 `_is_playwright_wait_flake()`（`waiting for element to be visible, enabled and stable` 超时，6 条实测），并加 `--retries N`（默认 2）；**断言失败一律不重试**。(c) `verify-remind-v33` 勾选后等 600ms 不够 → 改 Python 侧轮询（假时钟下不能用 wait_for_function）。⑦**最终红名单只剩 2 条已知**，都是 10.3 记的产品缺陷 | 会话：阶段 0 |
| 2026-12-09 | 测试 | 附 / 14 | **阶段 0.5 第 2 批：61 个 e2e 脚本的 `exec(verify-batch4 head)` 引导迁移到 `e2e/_boot.py`（纯重构，产品代码零改动、不 bump）**：①新建 `tools/migrate-boot.py`（`--dry`/`--apply`/`--verify`，跨行正则 + AST 复扫），四类写法 **V1 41 / V2 18 / V5 1 / V6 1 = 61**，无第 7 种。②替换模板 `sys.path.insert(...)` + `from _boot import *`，保留全部 `sys.argv` 重置与 2 个 `_ARGS`。③三处实测偏差已处理：**V5 实为 `io.open` 跨行**（正则含 `(?:io\.)?open` 且锚定行首，避免误切半行）· **`capture_styles.py` 是 `sys.argv=['x','none']` 而非「未重置」**（保留在 import 前，`ONLY` 语义不变）· 本批实际 **61 个**（64−2 批1−1 批3）。④验收：`--full --jobs 2 --retry` → **绿 118 / 黄 0 / 红 0 / 已知 1 / 2004.3s / 退出码 0 / 119 个**；`py_compile` 0 报错、`check-doc-anchors` 通过；5 个抽样（calendar-v47/audit-contrast-v33/task-drawer/money-v92/quit-page）通过数与改前逐字一致。⑤差异：`verify-site-mail.py`（known-red 第 2 条）本次 26/26 绿——未改动、不引用 batch4，非本批引入，故绿+1/已知−1；`verify-quit-multi.py` 在 `--jobs 2` 下红 1 次（并发断言 flaky，串行 2 次 30/30、全量 ✓）。⑥纯代码残留仅 `verify-stock-v31.py`（批 3）；`_boot.py` 注释与 `verify-fix-v30.py` docstring 的提及按「纯注释豁免」列出不阻塞。**未提交（批 4 统一提交）** | 会话：阶段 0.5 批 2 |
| 2026-12-09 | 测试 | 附 / 14 | **阶段 0.5 第 3 批：`verify-stock-v31.py` 迁到 `_boot.py` 的 `save_mode='locked'`，e2e 可执行 `exec` 归零（纯重构，产品代码零改动、不 bump）**：①**`_boot.py` 实现 locked**——`H.do_POST` 里 `if SAVE_MODE != 'plain': raise NotImplementedError` 换成 7 行乐观锁：仅 `a == 'save'` 且 `base_rev is not None` 且 `int(base) != board['rev']` → `stats['conflicts'][0] += 1` + 返回 **409 + `remote`（云端 data/rev）** 并 **`return`**（不 return 会继续落盘，409 变脏写）；`force` 永不校验；校验通过后顺序落到原落盘三行——**刻意不拆成 save/force 双分支**，因两者落盘动作完全相同，拆了只是复制三行。②**`verify-stock-v31.py` 294 → 261 行（净 −33）**——删掉 `head` 读取/split、`OLD_SAVE`/`NEW_SAVE` 两段多行字符串、`assert OLD_SAVE in head`、两次 `.replace`、`exec(head)`，换成 `from _boot import *` + `srv, port, board, stats = boot(save_mode='locked')` + `conflicts = stats['conflicts']`；保留 `ROOT`（第 217 行截图用）与 `TODAY='2026-10-25'`；`CONFLICTS[0]` → `conflicts[0]` 6 处字面量替换（4 行，其中 2 行各两次）。③**「board 必须重绑」是本批唯一隐蔽坑**——import 时自动 boot 一次造了字典 A，显式 boot 又造字典 B 并 `global board` 指向 B，而脚本命名空间里的 `board` 仍是 `import *` 拷来的 A；继续用 A 则服务端 rev 永不变、**409 永不触发**且看代码看不出来。同理 `conflicts` 取 `stats['conflicts']`。进程内因此有**两个 server 线程**（import 那个闲置、端口无人用，退出即消失），**不改自动 boot 机制**（62 脚本依赖）。④验收：单跑 **24 通过 / 0 失败（一次通过）**；plain 分支回归 `verify-habit-btn` **35/35**、`verify-money-v92` **23/23**；`grep exec(head)\|exec(_code)` 只剩 `_boot.py` 注释、可执行 exec = 0；`OLD_SAVE/NEW_SAVE` / `CONFLICTS` 均 0；`ROOT` 仍 2 处；`py_compile e2e/*.py` 退出码 0（唯一 `SyntaxWarning` 来自未改的 `verify-batch3.py:275`）。⑤偏差：脚本第 5 行 docstring 仍提及 `verify-batch4.py`（纯注释，按「不改文案」纪律保留）；第 67 行 `datetime.utcfromtimestamp()` 的 `DeprecationWarning` 为既有。**未提交（批 4 统一提交）** | 会话：阶段 0.5 批 3 |
| 2026-12-09 | 测试 | 附 / 14 | **阶段 0.5 第 4 批（收口）：`verify-batch4.py` 自身迁到 `_boot.py`，65 个文件统一引导、可执行 `exec` 归零，批 1–4 一次性提交（纯重构，产品代码零改动、不 bump 版本）**：①**文件手术**——删原第 1–192 行引导段（含 `ONLY`/造数/`H`/`TS`/`rec`/`nav`/`run`/`LOAD_DELAY`），写 8 行头 `from _boot import *`，**398 → 214 行**；`git diff --numstat` = `8 192`，**差异全在头部、正文一行未动**。②**4 处 `LOAD_DELAY[0]` → `load_delay[0]`**（删前行号 240/250/265/287，删后前移到 56/66/81/103；另 3 处 127/128/172 随引导段消失）；改后 `LOAD_DELAY` 归零。③**`ONLY` 例外**——batch4 是唯一靠 `sys.argv[1]` 分段跳过的脚本，**不得在 import 前重置 argv**（其余 62 个都重置了），实测 `python -u e2e/verify-batch4.py 5.2` → **7/7**。④**实测**：单跑改前改后均 **20/20**；`--quick` **绿 14 / 59.3s**；`--full --jobs 2 --retry` → **绿 116 / 黄 0 / 红 1 / 已知 2 / 2129.0s / 退出码 1 / 119 个**。⑤**唯一新红 `verify-task-subtasks.py` 归因为并发偶发**——该文件**本阶段零改动**（自带 inline 引导、不在 64 个迁移名单）、串行连跑 3 次均 **43/43**、`--module task --jobs 2` **7/7**；症状为 `提交里带 subtasks` 通过但内容是新增前那份（`SAVED[-1]` 读到上一笔 save），根因是第 215–216 行 `wait_for_timeout(1200)` 在双浏览器争用下不够。**不改断言、不登记 known-red**。⑥**七条验收全过**：exec 只剩 `_boot.py` 注释 / `from _boot` = **65** / batch4 引用仅注释 4 行 / `py_compile` 退出码 0（唯一 SyntaxWarning 属未改的 batch3:275）/ 锚点全过 / 抽样 habit-btn **35/35**·money-v92 **23/23**·calendar-v47 **50/50** / 产品代码 diff 空。⑦**全阶段**：65 文件 import `_boot`、可执行 exec **0**、引导段 `DOC` 硬编码 **1 → 0**（`_boot.py` 里 `C:/Users/slgzs` 0 处）、`_boot.py` 282 行、`migrate-boot.py` 三档；**39 处 ROOT 硬编码留给 S5**（38 个 `ROOT =` + `test-conflict.py` 的 `DOCROOT`；全仓 112 文件 / 117 处）。⑧**新踩坑**：`run_e2e.py` 的 `PY = sys.executable`，先误用 PATH 上的 3.13.12（无 playwright/icalendar）→ `verify-ics-subscribe` 假红 `No module named 'icalendar'`，必须显式用 `envs/default/Scripts/python`；交接 §8「`git stash push -- e2e/`」**作废**（会把 `_boot.py` 一起 stash，全批崩）。 | 会话：阶段 0.5 批 4 |
| 2026-12-09 | 测试 | 附 / 14 | **假红修复：`verify-task-subtasks` / `verify-quit-multi` 的固定等待换 Python 侧轮询（纯测试侧，产品零改动、不 bump）**：①`task-subtasks` 保存后 1200ms 固定等待改为「快照 `len(SAVED)` → 轮询新增保存，最多 5s」——并发 2 路时 1200ms 内 save 未落地，`SAVED[-1]` 读到上一笔载荷，致「新增那条被保存 / 勾选状态被保存」两条假红（12-09 全量实测 41/43）；②`quit-multi` 连点 3 次后轮询 `slips_of>=3`（最多 3s）、第 4 次轮询 `>=4`；③两处均不用 `wait_for_function`（假时钟接管 rAF 必超时，S3 已否决），断言一字未改。④验证：串行 43/43 ×3、`--module quit --jobs 2` 绿 9 ×2、`--module task --jobs 2` 绿 7 ×1、`--full --jobs 2 --retry` → **绿 117 / 黄 0 / 红 0 / 已知 2 / 2058.0s / 退出码 0**；两脚本在全量里 30/30 与 43/43，耗时 47.0s 未变慢。⑤局限：单次全量绿不足以统计证明（原命中率约 1/3），可信度来自消除竞态本身；再红先串行复验 3 次，勿改 known-red。**未提交** | 会话：阶段 0.5 收尾·假红修复 |
| 2026-12-09 | 工具 | 附 / 14 | **阶段 1 影响面计算器落地（纯新增工具与索引，产品代码零改动、不 bump 版本、未出包）**：①**交付**——`tools/gen_contracts.py`(743)→`e2e/contracts.json`(17911 行/380KB)、`tools/gen_php_index.py`(563)→`docs/PHP-CALLS.md`(195 行)、`tools/impact.py`(1020) 四个新文件，加 `docs/PLAN-阶段1` 与本文档记录；`e2e/*.json` 原被 `.gitignore` 挡住，已补负向规则 `!e2e/contracts.json`。②**前端三态**——selectors 841（class 722 + id 119）= valid 808 + missing 33 + dead 0；13 个已知 missing 全部落位（均为 JS 拼串，非腐化）；另 data_acts 171（165/6）、attrs 193（192/1）；10 个跨组件通用状态类打 `generic` 标记（`.on` 32 tests 等），判据「从不独立出现 + 后缀≥3 + 宿主≥2」。③**后端三态**——158 处定义/157 个函数名、`case` 44（43 具名 + `case ''`，`save`/`force` fallthrough）、直接调用点 703（粗口径 709，差 6 处是注释提及）、未检出 **6**（文档原写「约 65」不可复现，两种独立方法均得 6，已作废该参考值）。④**10 例回测**——新增漏跑 **0**、平均 9.9 / 中位 6、负样本 0/0；原「平均|S|≤8」与「漏跑 0」数学互斥（漏跑 0 ⟹ S⊇T ⟹ 平均下限 10.2），已按实测把 §7 判据改为中位数 ≤8 + 记录 `|S|−|T|` 差值。⑤**顺带查出两个真实问题（只报告未改）**：`lb_mail_color_ok` 在 `api/push.php:854` 与 `api/mailer.php:631` 各定义一次且都有 `function_exists` 守卫，加载顺序使 **mailer 那份永不执行**，只改它不产生任何行为变化；`1dfc286` 的 2 条「绝对漏跑」经核为真值按 `.btn` 前缀误命中 `.btn-row`，非索引缺口（其余 7 条待定性）。⑥**验证**：生成器连跑两次除 `generated_at`/`head` 完全一致且 `--head 1fc38f6` 可复现已提交版；`impact.py` 三场景退出码 0/2/1 正确，篡改 `head` 实测返回 1 且不自动重建；`check-doc-anchors` 通过；`git diff --stat -- index.html assets api.php api/ e2e/` 为空。**未动 index.html / assets / api，未 bump 版本、未出包** | 会话：阶段 1 |
| 2026-12-10 | v319 | 9.2 / 10 / 14 | **阶段 2：三个数据函数抽入 `assets/core.js`（DI-35），v318 → v319**：①**搬移范围**——`mergeStates` / `normalizeState` / `repairBackup` 三个函数（合计约 **560 行**，原在 `index.html` 同一 IIFE 内）迁入新文件 `assets/core.js`（626 行），形态为「工厂 + 返回实现」：`makeMergeStates`(10–279) / `makeNormalizeState`(286–418) / `makeRepairBackup`(425–605)。②**依赖注入 DI-35**——core.js 不闭包捕获任何外部符号，全部由 `index.html:1621` 的 `window.LB.bind({...})` 注入，共 **35 键**（批 2 的 5 + 批 3 的 23 + 批 4 的 7，`isPlainObject` 与 `normalizeState` 共用不重复写）；`bind` 前调用任一函数会抛「LB.bind 未调用」，属设计内行为。③**调用点零改动**——`index.html` 保留三个同名包装（`normalizeState:1543` / `mergeStates:2263` / `repairBackup:24026`），函数体只有一行转发；全仓 **0 处调用点改动**，`node --test e2e/test-core.mjs` 10 条、`e2e/test-merge.mjs` 16 条（15 → 16，增 1 条「钱」用例）锁住语义。④**SW 静态分支修缓存键不匹配**——`service-worker.js:84` 改 `caches.match(request, { ignoreSearch: true })`：原实现预缓存键是 `?v=v318`、HTML 请求是 `?v=318`，**永远 miss**（离线取不到 CSS，`core.js` 落地后即白屏）。⚠ 副作用：此后漏 bump 版本 = 用户长期看旧资源且**无报错、永不自愈**，版本同步从纪律升级为正确性前提（见 `PROMPT-阶段2-启动.md` §3.7）。⑤**版本 7 点同步**——`?v=319` ×4（index 45/49/115/26917）+ `APP_VERSION`(370) + SW `CACHE`(3) / `VER`(5)；`index.html:2607/2931/2946/3016` 的 `v317` 是历史注释不动。⑥**测试基线**：`--full --jobs 2 --retry` = **120 / 119 / 0 / 1**（总数/绿/红/已知，2111.6s，退出码 0）——总数与红数同基线，`verify-site-mail.py` 偶发绿致已知 2→1（详见交接 §1.3）；阶段 1 旧基线 `119 / 117 / 0 / 2` 作废（多出的 1 条是新增 `test-core.mjs`）。⑦**未部署、未出包**——线上仍 v317，等明确指令 | 会话：阶段 2 数据函数抽取 |
| 2026-12-10 | v320 | 1 / 3 / 4 / 4.1 / 5 / 7 / 9 / 10 / 14 | **阶段 3 批 1：地基三文件 + 可写绑定改造（不含业务）**：①**新建 `assets/tools.js`（L0，11 符号 / 37 行）**——自 `index.html:124–146` 整块搬出（`$`/`$$`/`pad2`/`fmt`/`parseD`/`addDays`/`todayStr`/`clamp`/`BREATHE_MAX_GROUPS`/`esc`/`uid`），函数体逐字节未改；`index.html` 改一行解构取回同名绑定（必须留在 IIFE 最前，`const` 无提升）。②**新建 `assets/domain/domain.js`（L1，29 符号 / 244 行）**——日期基元 11 个（`tsDay`/`tsHHMM`/`dtLocalVal`/`shiftDay`/`weekStartOf`/`hhmmMin`/`taskHitsDay`/`cdDiff`/`cdProgress`/`cnDate`/`nextRepeatDate`）、金额基元 7 个（`moneyNum`/`ymNow`/`ymAdd`/`ymLabel`/`ymShort`/`moneyFmt`/`moneyRateWords`）、ICS 基元 11 个（`ICS_DOMAIN`/`ICS_TZ`/`ICS_WEEK`/`ICS_VTIMEZONE`/`icsEsc`/`icsFold`/`icsUtc`/`icsLocal`/`icsAddDays`/`icsUtcCst`/`icsEvent`）。**逐函数逐字节比对：29 个 / 29 个真一致 / 差异 0**。③**新建 `assets/ui/essay.js`（L4 试点，13 符号 / 317 行）**——Markdown 渲染核（`mdSafeUrl`/`mdInline`/`mdCells`/`mdTableSep`/`mdList`/`mdRender`/`mdInlineAll`/`mdClip`/`essayPreviewHtml`）与工具条（`mdToolbarHtml`/`mdApply`）；**13 / 13 真一致 / 差异 0**；本块对 `state`/`view` 裸写 0 处，故不注入 getter/setter，顶部 `esc` 取自 L0（拿不到即抛错，有意快速失败）。④**`index.html` 26511 行（原 26942，−431）**——搬迁处换成 36 个同名函数包装 + 2 个常量别名（`ICS_WEEK`/`ICS_VTIMEZONE`，`buildICS` 仍在用），**调用点零改动**；`<script>` 4 → 7，顺序 17 → 34 → tools → domain → core → ui → 120（原 117 主 IIFE 后移 3 行）。⑤**`assets/core.js` 的 `bind` 改造（本批最关键）**——`Object.assign(D, deps)` 改为逐键 `getOwnPropertyDescriptor` + `defineProperty`：`Object.assign` 会把源对象的 accessor **立即求值**成普通数据属性，导致「读」冻结在 bind 那一刻、「写」只落 `D` 不回写宿主，且两条都不报错。accessor 额外镜像到 `LB`（`LB.state`/`LB.view` 成为 L4 读写宿主的唯一通道；35 个普通键不铺开）；`D` 仍为累积容器，三个 makeXxx 实现的调用方式未动。⑥**版本 v319 → v320**——7 个固定点 + SW `ASSETS` 增三行（写 `'?v=' + VER`，不写死）与 `CACHE` 改 `lifeboard-shell-v320`。⑦**`e2e/test-core.mjs` 10 → 13**（正向 setter 回写宿主 / 反向只给 getter 不回写 / 二次 bind 累积），两段「故意红」已自证：退回 `Object.assign` → 正向红、反向红而累积仍绿；反向 deps 补 `set view` → 仅反向红。⑧**两处测试侧随计划调整（待追认）**：`check-doc-anchors.py` 语料 += 三个新文件（否则 `todayStr`/`addDays` 等成假报错，同阶段 2 纳入 core.js 的先例）；`verify-notify-center.py` 的 `?v=` 计数 4 → 7（新增 3 个 `<script src>`，断言语义不变）。⑨**实测**：`e2e/test-core.mjs` 13/13、`test-merge` 16/16、模块 `essay`/`data`/`calendar`/`stats`/`nav` 全绿（红 0 / 退出码 0）、`--full --jobs 2 --retry` 120 条红 0、`file://` 与 `http://` 双冒烟无 console 报错。⑩**未部署、未出包、未推送**（等明确指令） | 会话：阶段 3 批 1 |
| 2026-12-10 | v321 | 1 / 3 / 4 / 4.1 / 5 / 7 / 9 / 10 / 14 | **阶段 3 批 2：水 / 呼吸两个业务域搬入 L4（36 函数 / 首次真实使用 `LB.state`）**：①**新建 `assets/ui/breathe.js`（17 函数 / 507 行）与 `assets/ui/water.js`（19 函数 / 535 行）**——按**业务域**跨区块挖取，不是按连续区块切：breathe = 674/683 工具 2 + 9642–9664 页 11 + 21542–21548 绑定 4；water = 6839–6854 水条 9（这段在 habit 区块内）+ 9667–9680 页 7 + 21533–21537 绑定 3。**逐函数反向还原比对：36 个 / 36 个真一致 / 差异 0**。②**唯一允许的正文改动**——`state` → `LB.state` **44 处**（breathe 22 / water 22），全部字段级写（`LB.state.modules.water = m` / `LB.state.modulesAt = …`），**无 `LB.state = {...}` 整体替换**；两个 `let` 变量走 getter：`notifyRoute` ×2、`breatheStatRange` ×1 改 `J.xxx`，所以 `ACTIONS['set-breathe-range']`（24483 `breatheStatRange = r`）一行未动、36 个全搬。③**`LB.bind` 首次注入可写 accessor**——`get/set state` + `get/set view`（PLAN §3.1），`LB.state` 成为 L4 读写宿主唯一通道，35 个普通键仍不铺开（§3.4 第 1 条）。⚠ 本批唯一「漏了就整页空白」的点：只搬函数不补 accessor 时 `LB.state` 是 `undefined`，今日页 **0 张习惯卡**且报 `Cannot read properties of undefined (reading 'events')`（实测踩过，5 个 habit 脚本同时红）。④**依赖注入 `init(host)`**——17 个宿主函数（`countOf`/`met`/`streakOn`/`moduleDefaults`/`moduleAsHabit`/`vitalCard`/`fmtDur`/`humanDuration`/`moveStatLineSvg`/`moveStatBarsHtml`/`notifyBoardChannels`/`notifyRouteLoad`/`saveModuleNotifyChannels`/`save`/`render`/`notify`/`isPlainObject`）直接赋值，2 个 `let` 变量**必须传 getter**（传快照直接抛错）；未 init 调用抛「`LB.ui.x.init` 未调用」（同 core.js「LB.bind 未调用」形态，不静默降级）；调用点在 `LB.bind` 之后、首次 `render()` 之前。⑤**`index.html` 26511 → 25803 行（−708）**——搬迁处换 36 个同名包装，**调用点零改动**；`<script>` 6 → 8，顺序 17 → 34 → tools → domain → core → ui/essay → ui/breathe → ui/water → 主 IIFE。⑥**版本 v320 → v321：12 点**——`?v=321` **9 处**（`app.css`/`theme-v2.css` + 6 个 `<script src>` + SW 注册行）+ `APP_VERSION` + SW `CACHE`/`VER`；SW `ASSETS` 增两行（`'?v=' + VER`，不写死）。⑦**`verify-notify-center.py` 版本断言改语义（已授权）**——「`?v=` 出现 7 次」→「每个 `<script src>` 必带 `?v=` 且等于 `APP_VERSION`」+ 两个 css 各自核对，不再数总次数；**负向对照**：去掉 `water.js` 的 `?v=321` → 该断言红、退出码 **1**（通过 6/7），恢复后绿（7/7、退出码 0）。⑧`check-doc-anchors.py` 语料 += 两个新文件（同批 1 先例），核对全过、退出码 0。⑨**实测**——`test-core` 13/13、`test-merge` 16/16；模块 habit 8/0/0（已知 1）、stats 7/0/0、calendar 9/0/0（`verify-remind-v33` 60/60）、nav 5/0/0；手跑 `verify-water` 38/38、`verify-breath` 38/38、`verify-breathe-page` 98/98；`--full --jobs 2 --retry` 两轮 **117 绿 / 1 红 / 2 已知（2515.2s）** 与 **116 绿 / 2 红 / 2 已知（3149.0s）**，3 个红项（`countdown-notify` 导航 `ERR_ABORTED`、`quit-checkin` 卡态未跟上、`quit-multi` 等卡超时）**单跑全部转绿、无一可复现**——本轮机器比批 1 基线慢 40%（2244s → 2515/3149s），判为并行负载偶发，**「红 0」闸门口径未达成，需在空载机器复跑确认**。⑩**`LB.state` 写通道实证**——喝水目标 2300 → 2600（云端 `state.modules.water.goalMl` 同步 2600）→ 刷新后仍 2600；`file://` 与 `http://` 双冒烟 0 console/pageerror，`Object.keys(LB.ui)` = `["essay","breathe","water"]`。⑪**未部署、未出包** | 会话：阶段 3 批 2 |
| 2026-12-10 | v322 | 1 / 3 / 4 / 4.1 / 5 / 7 / 9 / 10 / 14 | **阶段 3 批 3：日历 / 周视图 / 倒数日搬入 L4（16 函数 + CD_REMIND / v322）**：①**新建 `assets/ui/calendar.js`（16 函数 + 1 常量 / 828 行）**——主区块 `index.html:8473–9170` 连续搬取，扣掉 5 行 domain 包装（8500/8502/8507/8605/8626）与 2 个常量（`WK_HOUR_H`/`WK_KIND_CN`），另搬 `CD_REMIND`(8731–8732)。**逐行逐字节反向还原比对：17 个单元 / 17 个真一致 / 差异 0**（按源行号对齐，不依赖大括号配平）。②**唯一允许的正文改动**——`state` → `LB.state` **13 处 / 5 个函数**（全部字段级读写，`saveCountdownForm` 含 `LB.state.countdowns = …` 字段赋值，**无整体替换**）；4 个视图 `let` 改 `V.xxx` **9 处**（`calMode` ×3 / `calMonth` ×4 / `calWeek` ×1 / `selectedDate` ×1）。③**比文档多查出 5 处反向依赖（本批最大的结构性发现，文档 §十 原只记 `CD_CAT`→8749）**——`cdCatOf`/`cdColorOk` 被 `normalizeCountdowns`(1453/1454) 调用，而后者经 `LB.bind`(1588) 供 core.js 的 `normalizeState` 使用，搬走即形成**数据层 → L4 的反向依赖**；`cdCatName` 被通知模板 16591 用；`CD_CAT_COLOR` 被 ACTIONS 23967/23969 用；`WK_HOUR_H` 被 `render()` 18301 用；`WK_KIND_CN` 被 ACTIONS 23669 用。故 `cdCatOf`/`cdCatName`/`cdColorOk` + `CD_CAT`/`CD_CAT_COLOR`/`CD_PALETTE` **整块留 L0**，仅注入。④**`init(host)` 位置不在 1622 区，改主区块末尾 8549–8574**（`LB.ui.calendar.init` @8572）——`WK_HOUR_H`(8487)/`WK_KIND_CN`(8502) 是 `const` 且声明在区块内，1622 区取值命中 TDZ；仍满足「`LB.bind` 之后、首次 `render()` 之前」。注入 **40 键 = 28 函数 + 8 常量 + 4 getter**，静态核对「缺 0 / 多 0 / 重复 0」；`pad2/fmt/parseD/addDays/todayStr/clamp/esc/uid` 走 `LB.tools` 直取。⑤**`index.html` 25803 → 25206 行（−597）**——换 17 行同名包装（`function` 声明，`VIEWS`@17525 顶层即求值，写成 `const` 箭头会让 `VIEWS.calendar` 为 undefined），**调用点零改动**；`<script>` 8 → 9，顺序 17 → 34 → tools → domain → core → essay → breathe → water → calendar → 主 IIFE。⑥**版本 v321 → v322：13 点**——`?v=322` **10 处**（2 css + 7 script + SW 注册）+ `APP_VERSION`(356) + SW `CACHE`/`VER`；SW `ASSETS` 增一行。⑦**4 个视图 `let` 零持久化（实测 0 处 localStorage/sessionStorage/hash 子状态）**——刷新回落是**产品既有语义**，非 getter 缺陷；用搬迁前 v321 副本跑同一交互脚本，四项「操作前/后/刷新后」输出**逐行一致**，getter 正确性由「操作后立即生效」+「与搬迁前逐项等价」两条证据确认。选周后 `week=True`、切上月 `nav=2026 年 11 月`、翻下周 `12月14–20日`、点 2026-12-03 后页面含「12 月 3」。⑧`check-doc-anchors.py` 语料 += 1（同批 1/2 先例），核对全过、退出码 0。⑨**实测**——`test-core` 13/13、`test-merge` 16/16；模块 `calendar` 9/0/0（`verify-remind-v33` 60/60、`verify-ics-ui` 30/30）、`nav` 5/0/0、`task` 7/0/0；手跑 `verify-countdown-notify` 27/27；`--full --jobs 2 --retry` **绿 118 / 黄 0 / 红 0 / 已知 2 / 2513.7s / 退出码 0**（单轮即全绿，未触发并发假红判据，已知 2 条与基线一致）；`file://` 与 `http://` 双冒烟 0 console/pageerror，`Object.keys(LB.ui)` = `["essay","breathe","water","calendar"]`。⑩**未部署、未出包** | 会话：阶段 3 批 3 |
