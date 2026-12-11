# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 139 |  |
| `switchRowHtml` | 145 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 151 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 188 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 200 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 365 |  |
| `migrateColors` | 437 |  |
| `migratePinned` | 450 |  |
| `migrateStock` | 461 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 489 |  |
| `migrateQuitHabit` | 529 |  |
| `ensureBreathingHabit` | 540 |  |
| `normalizeBodyProfile` | 585 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 596 |  |
| `normalizeWeightRecord` | 601 |  |
| `normalizeEssayTags` | 627 |  |
| `normalizeEssayRecord` | 637 |  |
| `isPlainObject` | 655 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 665 |  |
| `moduleKeyOf` | 668 |  |
| `breatheDefaultTimes` | 677 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 686 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 688 |  |
| `seedModules` | 730 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 790 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 918 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 978 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1087 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1112 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1125 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1148 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1159 |  |
| `normalizeChecks` | 1176 |  |
| `normalizeSkips` | 1199 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1216 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1243 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1269 |  |
| `ensureStateMaps` | 1278 |  |
| `migrateQuitCravings` | 1308 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1346 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1360 |  |
| `normalizeNotices` | 1376 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1422 |  |
| `cdCatName` | 1426 |  |
| `cdColorOk` | 1431 |  |
| `normalizeCountdowns` | 1435 |  |
| `normalizeState` | 1482 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1491 |  |
| `loadLegacyState` | 1533 |  |
| `clearLegacyState` | 1543 |  |
| `goHome` | 1645 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1757 |  |
| `persistCloudMeta` | 1763 |  |
| `resetLocalForAccount` | 1776 |  |
| `save` | 1789 |  |
| `cloudOnLocalChange` | 1799 |  |
| `cloudApi` | 1818 |  |
| `cloudFetchMe` | 1858 |  |
| `cloudStatusText` | 1884 |  |
| `cloudPanelHtml` | 1889 |  |
| `updateSyncIndicator` | 1940 |  |
| `cloudRefreshUI` | 1998 |  |
| `cloudApplyRemote` | 2009 |  |
| `cloudSyncFromServer` | 2038 |  |
| `cloudPush` | 2106 |  |
| `mergeMoveModule` | 2185 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2230 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2232 |  |
| `cloudInit` | 2270 |  |
| `regLabel` | 2303 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2310 |  |
| `forgotPasswordModal` | 2335 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2351 |  |
| `passwordResetModal` | 2380 |  |
| `cloudDoReset` | 2397 |  |
| `checkResetToken` | 2430 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2440 |  |
| `registerSendCode` | 2488 |  |
| `cloudDoLogin` | 2522 |  |
| `cloudDoRegister` | 2577 |  |
| `cloudLogout` | 2662 |  |
| `cloudAccountModal` | 2706 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2743 |  |
| `cloudDoChangePassword` | 2768 |  |
| `adminPanelHtml` | 2799 |  |
| `openAdminPanel` | 2851 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2874 |  |
| `adminUserUpdate` | 2945 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2963 |  |
| `adminDoResetPassword` | 2977 |  |
| `adminDoResetEmail` | 2998 |  |
| `adminDoToggleStatus` | 3016 |  |
| `adminSaveSettings` | 3054 |  |
| `flushPendingSave` | 3086 |  |
| `cloudManualSync` | 3105 |  |
| `historyReasonLabel` | 3122 |  |
| `historyDate` | 3126 |  |
| `historyModal` | 3132 |  |
| `loadHistoryList` | 3149 |  |
| `historyPreviewModal` | 3175 |  |
| `restoreHistory` | 3209 |  |
| `cloudMaybePull` | 3234 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3241 |  |
| `isSkipped` | 3247 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3251 |  |
| `setCount` | 3262 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3301 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3307 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3312 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3319 |  |
| `isMultiSlip` | 3327 | 戒除的打卡方式（v79） |
| `quitWord` | 3331 |  |
| `craveCn` | 3333 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3338 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3348 |  |
| `tsDay` | 3352 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3353 |  |
| `dtLocalVal` | 3355 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3356 |  |
| `cravingsOf` | 3362 |  |
| `dayCravings` | 3365 |  |
| `lastSmokeTs` | 3368 |  |
| `quitStartDay` | 3374 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3381 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3389 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3401 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3419 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3427 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3438 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3458 |  |
| `spanOf` | 3487 |  |
| `currentSpan` | 3495 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3501 |  |
| `packUsed` | 3506 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3512 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3519 | 还没轮到的包 库存 |
| `spanOnDay` | 3525 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3535 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3545 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3553 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3579 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3586 |  |
| `packSpanEnd` | 3597 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3600 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3605 |  |
| `packCompareLine` | 3609 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3624 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3645 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3655 |  |
| `addCraving` | 3666 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3735 |  |
| `logHabit` | 3745 |  |
| `logMed` | 3757 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3771 |  |
| `isPrn` | 3774 |  |
| `cnCount` | 3781 |  |
| `mealLabelOf` | 3784 |  |
| `offsetText` | 3788 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3798 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3809 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3822 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3835 |  |
| `medDoseSlots` | 3836 |  |
| `medActiveOn` | 3839 |  |
| `medScheduledFor` | 3846 |  |
| `medScheduledCount` | 3857 |  |
| `doseAt` | 3860 |  |
| `medTakenFor` | 3865 |  |
| `medTakenCount` | 3868 |  |
| `medAllTaken` | 3871 |  |
| `medNextDose` | 3875 |  |
| `hasMedDoses` | 3878 |  |
| `prnKeys` | 3882 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3893 |  |
| `medStockBase` | 3901 |  |
| `medStockUsed` | 3909 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3927 |  |
| `medStockDays` | 3932 |  |
| `medStockLabel` | 3939 |  |
| `medStockBaseLabel` | 3947 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3956 |  |
| `saveStockCheck` | 3958 |  |
| `medCourseLabelOn` | 3960 |  |
| `medCourseLabel` | 3979 |  |
| `takeDose` | 3982 |  |
| `undoDose` | 3994 |  |
| `hasRecords` | 4005 |  |
| `met` | 4018 |  |
| `activeHabits` | 4048 |  |
| `assessmentHabits` | 4059 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4070 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4079 |  |
| `rateOver` | 4085 |  |
| `statsRangeDays` | 4097 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4118 |  |
| `overallStreak` | 4123 |  |
| `habitStreak` | 4129 |  |
| `shiftDay` | 4139 |  |
| `streakOn` | 4142 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4185 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4222 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4232 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4272 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4280 |  |
| `habitWeekDone` | 4317 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4328 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4332 |  |
| `deadlineDiff` | 4344 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4359 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4421 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4425 |  |
| `habitPulse` | 4428 |  |
| `habitStateText` | 4454 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4471 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4475 |  |
| `pendingTasks` | 4480 |  |
| `taskRepeatLabel` | 4486 |  |
| `dueText` | 4491 |  |
| `greet` | 4504 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4549 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4554 |  |
| `ring` | 4557 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4583 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4585 |  |
| `searchTextOf` | 4631 |  |
| `searchResults` | 4635 |  |
| `searchHighlight` | 4648 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4666 |  |
| `parseCommand` | 4679 |  |
| `runCommand` | 4740 |  |
| `searchBodyHtml` | 4809 |  |
| `openSearch` | 4849 |  |
| `searchSyncCount` | 4871 |  |
| `searchRerenderBody` | 4887 |  |
| `closeSearch` | 4894 |  |
| `searchLocate` | 4909 |  |
| `searchGo` | 4919 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4972 |  |
| `remindItems` | 4980 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5159 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5317 |  |
| `notifyLogLater` | 5321 |  |
| `notifyLogNorm` | 5327 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5355 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5373 |  |
| `notifyLogUnreadCount` | 5379 |  |
| `notifyLogAtFor` | 5387 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5396 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5411 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5475 |  |
| `notifyLogReadAll` | 5491 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5505 |  |
| `notifyLogDayLabel` | 5523 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5549 | let cfLive 0 |
| `confettiDone` | 5638 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5657 |  |
| `taskFxRun` | 5662 |  |
| `heroNotifyEntryHtml` | 5680 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5695 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5712 |  |
| `notifyCenterHtml` | 5730 |  |
| `notifyCenterRefresh` | 5787 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5793 |  |
| `remindBannerHtml` | 5805 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5824 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5835 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5850 |  |
| `notifyWanted` | 5857 |  |
| `notifyState` | 5862 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5868 |  |
| `notifyMarkSent` | 5875 |  |
| `notifyEnable` | 5883 |  |
| `notifyDisable` | 5905 |  |
| `remindKind` | 5914 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5926 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5932 |  |
| `notifyPing` | 5962 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5999 |  |
| `isStandalone` | 6004 |  |
| `installApp` | 6009 |  |
| `installTipDismissed` | 6022 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6047 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6056 |  |
| `notify` | 6061 |  |
| `startNbar` | 6115 |  |
| `pauseNbar` | 6122 |  |
| `resumeNbar` | 6130 |  |
| `restartNbar` | 6139 |  |
| `removeNbar` | 6151 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6159 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6201 |  |
| `habitCard` | 6343 |  |
| `craveTagModal` | 6533 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6566 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6709 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6723 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6735 |  |
| `isArchived` | 6739 |  |
| `doseTimes` | 6743 |  |
| `humanDuration` | 6755 |  |
| `waterTimesN` | 6765 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6766 |  |
| `waterGoalMl` | 6767 |  |
| `waterMlOf` | 6768 |  |
| `waterLastAt` | 6769 |  |
| `waterDayTimes` | 6771 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6774 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6777 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6780 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6785 |  |
| `moveMonthCount` | 6800 |  |
| `moveLastText` | 6812 |  |
| `moveUsualTime` | 6826 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6839 |  |
| `moveRingHtml` | 6850 |  |
| `moveCardHtml` | 6871 |  |
| `fmtDur` | 6931 |  |
| `habitTotalCount` | 6938 |  |
| `breathWavePath` | 6945 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6960 |  |
| `breathingCard` | 6964 |  |
| `vitalCard` | 7047 |  |
| `medCard` | 7161 |  |
| `medSheetHtml` | 7163 |  |
| `taskRow` | 7165 |  |
| `weekPanel` | 7183 |  |
| `heroWeekPanel` | 7225 |  |
| `railWeekHtml` | 7265 | 右栏：本周概览 |
| `railRemindHtml` | 7298 | 右栏：下一次用药提醒 |
| `viewToday` | 7333 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7547 |  |
| `boardMdText` | 7555 |  |
| `boardMiniCalHtml` | 7559 |  |
| `boardUpcomingHtml` | 7591 |  |
| `taskDetailHtml` | 7633 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7657 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7668 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 7685 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 7734 |  |
| `taskStats` | 7747 |  |
| `taskStatsPanel` | 7760 |  |
| `viewBoard` | 7792 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 7888 |  |
| `quitPanelBody` | 7938 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 7996 |  |
| `monthHabitRowsHtml` | 8046 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8070 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8118 |  |
| `dayTasks` | 8144 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8158 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8165 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8174 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8176 |  |
| `taskHitsDay` | 8181 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8184 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8188 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8194 |  |
| `cdCycle` | 8198 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8201 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8202 |  |
| `cdColorOf` | 8203 |  |
| `cdCard` | 8207 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8209 |  |
| `viewCountdown` | 8213 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8217 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 8219 |  |
| `cdSyncSwatches` | 8223 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8225 |  |
| `viewCalendar` | 8229 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 8231 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 8264 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 8329 |  |
| `medAdherenceRange` | 8331 |  |
| `medAdherenceMoM` | 8335 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 8337 |  |
| `monthReviewBody` | 8339 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 8374 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 8384 |  |
| `openMonthSummary` | 8503 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 8586 |  |
| `quitPageHead` | 8594 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 8615 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 8645 | let breatheStatRange 7 |
| `breatheGroups` | 8646 |  |
| `breatheCycles` | 8647 |  |
| `breatheHead` | 8649 |  |
| `breatheBenefitsHtml` | 8651 |  |
| `breatheSettingsHtml` | 8653 |  |
| `breatheRangeAgg` | 8656 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 8660 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 8663 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 8665 |  |
| `viewBreathe` | 8667 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 8670 |  |
| `waterBenefitsHtml` | 8672 |  |
| `waterSettingsHtml` | 8674 |  |
| `waterHourBuckets` | 8677 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 8679 |  |
| `waterNotifyHtml` | 8681 |  |
| `viewWater` | 8683 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 8685 |  |
| `moveSports` | 8688 |  |
| `moveRecords` | 8692 |  |
| `moveSportById` | 8699 |  |
| `moveTargetOf` | 8703 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 8709 | 某运动在某天的记录 |
| `moveProgress` | 8717 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 8729 |  |
| `movePendingRec` | 8736 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 8745 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 8753 |  |
| `moveMet` | 8761 | 运动模块整体达标。 |
| `moveFreqText` | 8769 |  |
| `moveHead` | 8782 |  |
| `moveSportRingHtml` | 8793 |  |
| `moveSportCardHtml` | 8803 |  |
| `moveSportsHtml` | 8940 |  |
| `moveRecSummary` | 8953 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 8985 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 8999 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 9012 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 9064 |  |
| `moveStatBounds` | 9071 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 9089 |  |
| `moveStatVolume` | 9093 |  |
| `moveStatMetricVal` | 9096 |  |
| `moveStatDayScore` | 9104 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 9108 |  |
| `moveStatBuckets` | 9176 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 9215 | —— 手写图表 —— |
| `moveStatMiniSvg` | 9246 |  |
| `moveStatBarsHtml` | 9256 |  |
| `moveStatRankHtml` | 9272 |  |
| `moveStatDistHtml` | 9280 |  |
| `moveStatRingHtml` | 9288 |  |
| `moveStatKpiHtml` | 9296 |  |
| `moveStatDeltaHtml` | 9300 |  |
| `moveStatMetrics` | 9309 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 9318 |  |
| `moveNotifyHtml` | 9738 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 9760 |  |
| `statsWaterPanel` | 9773 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 9842 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 9868 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 9963 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 9998 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 10042 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 10095 |  |
| `quitDailySmoke` | 10169 | 汇总派生值（v107） |
| `quitStartAvg` | 10172 |  |
| `quitNowAvg` | 10181 |  |
| `quitWeekAvgs` | 10187 |  |
| `quitSumCardsHtml` | 10203 |  |
| `quitSumPanel` | 10365 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 10373 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 10402 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 10419 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 10471 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 10482 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 10516 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 10564 |  |
| `quitBaselineModal` | 10581 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 10603 |  |
| `quitHoursStrip` | 10627 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 10649 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 10694 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 10716 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 10739 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 10772 |  |
| `packModal` | 10829 |  |
| `savePackForm` | 10848 |  |
| `backfillModal` | 10887 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 10911 |  |
| `packCfModal` | 10943 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 10957 |  |
| `algoModal` | 10977 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 11078 |  |
| `money` | 11115 |  |
| `moneyNum` | 11119 |  |
| `moneyList` | 11120 |  |
| `moneyTypeLabel` | 11124 |  |
| `moneyStrategyLabel` | 11128 |  |
| `moneyLive` | 11133 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 11139 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 11156 |  |
| `ymNow` | 11167 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 11168 |  |
| `ymLabel` | 11169 |  |
| `ymShort` | 11171 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 11176 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 11193 |  |
| `moneyOrder` | 11267 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 11294 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 11397 |  |
| `subTabsHtml` | 11401 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 11420 |  |
| `moneyFmt` | 11424 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 11426 |  |
| `moneyOverviewView` | 11428 |  |
| `moneyDebtsView` | 11430 |  |
| `moneyDebtsSummaryHtml` | 11434 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 11443 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 11446 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 11449 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 11452 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 11461 |  |
| `moneyCats` | 11462 |  |
| `moneySum` | 11463 |  |
| `moneyBudgetSplit` | 11464 |  |
| `moneyDailySpentThisMonth` | 11467 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 11468 |  |
| `moneyBudgetView` | 11470 |  |
| `moneyIncomeModal` | 11472 |  |
| `saveMoneyIncome` | 11474 |  |
| `moneyCatModal` | 11476 |  |
| `saveMoneyCat` | 11478 |  |
| `moneySpendModal` | 11480 |  |
| `saveMoneySpend` | 11482 |  |
| `moneyLogView` | 11484 |  |
| `moneySnowModal` | 11486 |  |
| `saveMoneySnow` | 11488 |  |
| `moneyLogModal` | 11490 |  |
| `saveMoneyLog` | 11492 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 11501 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 11506 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 11508 |  |
| `moneyToolsView` | 11510 |  |
| `moneyIntroModal` | 11515 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 11517 |  |
| `moneyDebtModal` | 11519 |  |
| `saveMoneyDebt` | 11521 |  |
| `viewStats` | 11547 |  |
| `statsSegHtml` | 11879 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 11889 |  |
| `bmiCategory` | 11896 |  |
| `weightRecords` | 11905 |  |
| `weightForDate` | 11913 |  |
| `weightInRange` | 11918 |  |
| `weightRangeSwitchHtml` | 11924 |  |
| `weightLineChart` | 11927 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 11929 |  |
| `weightSummaryHtml` | 11931 |  |
| `weightFatPanel` | 11935 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 11937 |  |
| `weightStatsPanel` | 11942 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 11949 |  |
| `habitManageRows` | 11958 |  |
| `archivedHabitRows` | 12018 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 12032 |  |
| `medMealRank` | 12034 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 12035 |  |
| `medShortName` | 12037 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 12040 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 12042 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 12063 |  |
| `isPeriodic` | 12104 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 12112 |  |
| `notifyPlanOf` | 12142 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 12169 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 12179 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 12183 |  |
| `schedWdTagRefresh` | 12188 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 12207 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 12224 |  |
| `schedDueRaw` | 12236 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 12248 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 12260 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 12270 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 12279 |  |
| `habitDueOn` | 12293 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 12312 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 12325 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 12404 |  |
| `viewWeight` | 12422 |  |
| `essayAll` | 12448 |  |
| `essayList` | 12454 |  |
| `essayExcerpt` | 12459 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 12478 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 12482 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 12485 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 12486 |  |
| `mdList` | 12489 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 12493 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 12497 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 12501 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 12503 |  |
| `viewEssays` | 12505 |  |
| `morePagesSheet` | 12551 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 12588 |  |
| `installTipHtml` | 12611 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 12631 |  |
| `icsLoad` | 12636 |  |
| `icsReset` | 12653 |  |
| `icsCopy` | 12677 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 12704 |  |
| `pushLoad` | 12710 |  |
| `pushHookInput` | 12733 |  |
| `pushSave` | 12742 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 12768 |  |
| `pushBoxHtml` | 12786 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 12880 |  |
| `saveModuleNotifyChannels` | 12889 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 12899 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 12906 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 12930 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 12956 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 12963 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 12984 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 12990 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 13005 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 13043 |  |
| `notifyGuardChannelsIn` | 13062 |  |
| `notifyWatchChannelGuards` | 13104 |  |
| `notifyItemsUsingChannel` | 13123 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 13145 |  |
| `mailStateText` | 13150 |  |
| `mailLoad` | 13157 |  |
| `mailValues` | 13175 |  |
| `mailCheck` | 13187 |  |
| `mailSave` | 13200 |  |
| `mailTest` | 13217 |  |
| `siteMailLoad` | 13249 |  |
| `siteMailPanelHtml` | 13263 |  |
| `siteMailSave` | 13315 |  |
| `siteMailTest` | 13338 |  |
| `mailPanelHtml` | 13349 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 13421 |  |
| `installBoxHtml` | 13429 |  |
| `remindPanelHtml` | 13446 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 13490 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 13510 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 13520 |  |
| `noticePanelHtml` | 13539 |  |
| `viewModules` | 13572 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 13610 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 13652 |  |
| `notifyRouteLoad` | 13658 |  |
| `notifyHistoryLoad` | 13698 |  |
| `renderNotifyHistory` | 13713 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 13727 |  |
| `notifyHistoryHtml` | 13786 |  |
| `notifyRoutePanel` | 13814 |  |
| `notifyRouteGlobalHtml` | 13819 |  |
| `notifyBoardOn` | 13848 |  |
| `notifyChannelAllOn` | 13855 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 13865 |  |
| `notifyRouteTplUserBodyHtml` | 13926 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 14017 |  |
| `notifyTplVars` | 14046 |  |
| `notifyTplApply` | 14122 |  |
| `notifyColorHex` | 14129 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 14137 |  |
| `notifyMailCardHtml` | 14152 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 14174 |  |
| `notifyInQuietNow` | 14210 |  |
| `notifyRowChannels` | 14225 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 14239 |  |
| `notifyLocalKind` | 14288 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 14300 |  |
| `notifyPlanFiltered` | 14354 |  |
| `notifyPriClass` | 14377 |  |
| `notifyCardChanRow` | 14382 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 14403 |  |
| `renderNotifyPlanList` | 14441 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 14467 |  |
| `siteTplHtmlBody` | 14475 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 14499 |  |
| `notifySiteTplPreviewHtml` | 14550 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 14565 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 14582 |  |
| `notifySiteTplReset` | 14603 |  |
| `notifySiteTplTest` | 14614 |  |
| `notifyRoutePlanHtml` | 14627 |  |
| `viewNotifyRoute` | 14669 |  |
| `notifyRouteSaveCore` | 14698 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 14728 |  |
| `notifyTplSave` | 14733 |  |
| `notifyTplReset` | 14758 |  |
| `notifyTplResetAll` | 14772 |  |
| `notifyRouteRefreshPlan` | 14802 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 14815 |  |
| `saveNoticeForm` | 14879 |  |
| `noticeSendNow` | 14912 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 14928 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 14972 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 14993 |  |
| `normalizeNavOrder` | 15108 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 15124 |  |
| `siteFooter` | 15144 |  |
| `lpPageCard` | 15175 |  |
| `lpNoteCard` | 15183 |  |
| `landingHtml` | 15188 |  |
| `bootSkelHtml` | 15294 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 15320 |  |
| `updateShell` | 15623 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 15677 |  |
| `bindView` | 15784 |  |
| `bindBoardContext` | 15832 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 15851 |  |
| `cnDate` | 15855 |  |
| `archiveTask` | 15859 |  |
| `unarchiveTask` | 15869 |  |
| `archiveModal` | 15880 |  |
| `taskArchViewModal` | 15916 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 15955 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 15968 |  |
| `reorderTask` | 16061 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 16097 |  |
| `openBreathingModal` | 16102 |  |
| `breathingStart` | 16124 |  |
| `modalInputSnapshot` | 16206 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 16216 |  |
| `openModal` | 16227 |  |
| `closeModal` | 16261 |  |
| `bindTaskForm` | 16288 |  |
| `bindHabitForm` | 16316 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 16378 |  |
| `taskSubsHtml` | 16383 |  |
| `taskFoldOpen` | 16395 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 16401 |  |
| `bindTaskSubs` | 16413 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 16475 |  |
| `prioBadgeCls` | 16481 |  |
| `taskDateLabel` | 16485 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 16499 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 16504 |  |
| `taskLogText` | 16510 |  |
| `taskLogItemHtml` | 16522 |  |
| `taskCommentHtml` | 16527 |  |
| `taskTimelineHtml` | 16541 |  |
| `taskTimelineCount` | 16553 |  |
| `refreshTaskTimeline` | 16556 |  |
| `addTaskComment` | 16567 |  |
| `bindTaskTimeline` | 16584 |  |
| `taskLogAdd` | 16632 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 16640 |  |
| `renderTaskDetail` | 16651 |  |
| `bindTaskDetail` | 16735 |  |
| `taskFormSig` | 16770 |  |
| `isTaskDirty` | 16795 |  |
| `tryTaskClose` | 16809 |  |
| `dtpRangeLabel` | 16827 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 16845 |  |
| `dtpRangeRefresh` | 16854 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 16864 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 16964 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 17006 |  |
| `dtpNextHalf` | 17023 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 17031 |  |
| `dtpPanelDateText` | 17036 |  |
| `dtpTimeVal` | 17048 |  |
| `dtpSetTimeVal` | 17049 |  |
| `dtpIsCross` | 17050 |  |
| `dtpSyncEndTime` | 17052 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 17057 |  |
| `bindDtpEl` | 17087 |  |
| `dtpPickDay` | 17156 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 17178 |  |
| `renderDtpTimeList` | 17195 |  |
| `openDtpTl` | 17222 |  |
| `closeDtpTl` | 17230 |  |
| `dtpApplyTimeInput` | 17237 |  |
| `dtpStepTime` | 17255 |  |
| `renderTaskDtp` | 17265 |  |
| `openTaskDtp` | 17317 |  |
| `closeTaskDtp` | 17348 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 17374 | let popOpenedAt 0 |
| `confirmPopOpen` | 17395 |  |
| `openConfirmPop` | 17400 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 17439 |  |
| `dayTipNextDue` | 17452 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 17461 |  |
| `dayTipQuitHtml` | 17542 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 17595 |  |
| `closeDayTip` | 17622 |  |
| `dayTipOpen` | 17629 |  |
| `scheduleDayTipHide` | 17633 |  |
| `closeConfirmPop` | 17656 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 17665 |  |
| `undoReinsert` | 17673 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 17681 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 17709 |  |
| `initSchedForm` | 18021 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 18067 |  |
| `medFormModal` | 18155 |  |
| `bindMedForm` | 18157 |  |
| `profileModal` | 18159 |  |
| `saveBodyProfileForm` | 18161 |  |
| `weightModal` | 18163 |  |
| `bindWeightForm` | 18165 |  |
| `saveWeightForm` | 18167 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 18171 |  |
| `mdApply` | 18174 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 18178 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 18197 |  |
| `saveEssayForm` | 18223 |  |
| `helpModal` | 18261 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 18284 |  |
| `saveTaskForm` | 18288 |  |
| `saveHabitForm` | 18401 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 18558 |  |
| `bindModuleForm` | 18615 |  |
| `saveModuleForm` | 18641 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 18714 |  |
| `bindWaterPage` | 18728 |  |
| `saveWaterSettings` | 18730 |  |
| `saveWaterNotify` | 18732 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 18737 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 18739 |  |
| `saveBreatheSettings` | 18741 |  |
| `saveBreatheNotify` | 18743 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 18754 |  |
| `moveChanState` | 18787 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 18817 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 18856 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 19169 |  |
| `moveSkippedRecs` | 19255 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 19267 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 19279 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 19290 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 19298 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 19428 |  |
| `moveDataFields` | 19652 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 19659 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 19671 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 19686 |  |
| `saveMoveNotify` | 19813 |  |
| `movePushFixed` | 19828 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 19857 |  |
| `moveSkipConfirm` | 19889 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 19905 |  |
| `moveUndoSport` | 19925 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 19946 |  |
| `moveEditRecord` | 19980 |  |
| `moveDelRecord` | 19986 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 20030 |  |
| `repairBackup` | 20033 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 20040 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 20112 |  |
| `download` | 20118 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 20147 |  |
| `icsFold` | 20151 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 20153 |  |
| `icsLocal` | 20158 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 20162 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 20166 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 20168 |  |
| `buildICS` | 20170 |  |
| `quickAddModal` | 20528 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 20551 |  |
| `nextRepeatDate` | 20553 |  |
| `completeRecurringTask` | 20555 |  |
| `uncompleteRecurringTask` | 20589 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 22510 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2825 | 是 |
| `admin-panel` | 1912 | 是 |
| `admin-user-close` | 2886 | 是 |
| `admin-user-email` | 2925 | 是 |
| `admin-user-name-save` | 2912 | 是 |
| `admin-user-password` | 2919 | 是 |
| `admin-user-status` | 2905 | 是 |
| `algo-open` | 11807 | 是 |
| `app-install` | 12620 | 是 |
| `archive-clear` | 15907 | 是 |
| `archive-open` | 7856 | 是 |
| `board-filter-clear` | 7865 | 是 |
| `board-filter-day` | 7579 | 是 |
| `board-focus` | 7604 | 是 |
| `board-quick` | 7820 | 是 |
| `board-tag` | 7823 | 是 |
| `breathe-goto` | 9852 | 是 |
| `breathing-start` | 7041 | 是 |
| `card-move` | 7391 | 是 |
| `card-sort` | 7495 | 是 |
| `card-sort-reset` | 7494 | 是 |
| `clear-done` | 7855 | 是 |
| `close-modal` | 2328 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2738 | 是 |
| `cloud-login` | 1636 | 是 |
| `cloud-logout` | 1913 | 是 |
| `cloud-register` | 1925 | 是 |
| `cloud-retry` | 1926 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4813 | 是 |
| `crave-backfill` | 6657 | 是 |
| `crave-clear` | 8609 | 是 |
| `crave-clear-day` | 10668 | 是 |
| `crave-del` | 6555 | 是 |
| `crave-resist` | 6379 | 是 |
| `crave-set-s` | 6543 | 是 |
| `crave-set-tag` | 6538 | 是 |
| `crave-smoke` | 6377 | 是 |
| `crave-tag` | 6392 | 是 |
| `crave-undo` | 6397 | 是 |
| `date-shift` | 7467 | 是 |
| `date-today` | 7460 | 是 |
| `day-tip` | 4308 | 是 |
| `day-tip-go` | 17535 | 是 |
| `essay-del` | 12525 | 是 |
| `essay-edit` | 12524 | 是 |
| `essay-md-toggle` | 18216 | 是 |
| `essay-new` | 12539 | 是 |
| `essay-tag-filter` | 12515 | 是 |
| `essay-view` | 12517 | 是 |
| `export-csv` | 13499 | 是 |
| `export-json` | 13497 | 是 |
| `forgot-password` | 2326 | 是 |
| `habit-archive` | 12011 | 是 |
| `habit-dec` | 6299 | 是 |
| `habit-del` | 12012 | 是 |
| `habit-edit` | 12009 | 是 |
| `habit-inc` | 6302 | 是 |
| `habit-new` | 12409 | 是 |
| `habit-no` | 6318 | 是 |
| `habit-ok` | 6321 | 是 |
| `habit-restore` | 12024 | 是 |
| `habit-set` | 6292 | 是 |
| `habit-sort` | 11953 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3200 | 是 |
| `history-preview` | 3165 | 是 |
| `history-restore` | 3166 | 是 |
| `ics-copy` | 13471 | 是 |
| `ics-export` | 13473 | 是 |
| `ics-reset` | 13472 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 12621 | 是 |
| `mail-cancel` | 13408 | 是 |
| `mail-off` | 13409 | 是 |
| `mail-save` | 13407 | 是 |
| `mail-test` | 13224 | 是 |
| `module-edit` | 8608 | 是 |
| `module-toggle` | 13593 | 是 |
| `month-summary` | 8360 | 是 |
| `more-go` | 12562 | 是 |
| `more-open` | 15765 | 是 |
| `move-add-rec` | 8787 | 是 |
| `move-del` | 8935 | 是 |
| `move-do` | 8894 | 是 |
| `move-edit` | 8934 | 是 |
| `move-fill` | 8888 | 是 |
| `move-goto` | 6926 | 是 |
| `move-log` | 8933 | 是 |
| `move-new` | 8788 | 是 |
| `move-rec` | 8911 | 是 |
| `move-skip` | 19597 | 是 |
| `move-skip-ok` | 19900 | 是 |
| `move-stat-metric` | 9442 | 是 |
| `move-stat-mode` | 9347 | 是 |
| `move-stat-range` | 9364 | 是 |
| `move-undo` | 8890 | 是 |
| `nav-reset` | 14965 | 是 |
| `notice-del` | 13553 | 是 |
| `notice-edit` | 13552 | 是 |
| `notice-new` | 13558 | 是 |
| `notice-send` | 13549 | 是 |
| `notice-toggle` | 13550 | 是 |
| `notice-wk` | 14822 | 是 |
| `notify-board-ch` | 13873 | 是 |
| `notify-board-toggle` | 13885 | 是 |
| `notify-channel-master` | 13910 | 是 |
| `notify-global-toggle` | 13833 | 是 |
| `notify-hist-refresh` | 13809 | 是 |
| `notify-item` | 5720 | 是 |
| `notify-more` | 5782 | 是 |
| `notify-off` | 13458 | 是 |
| `notify-on` | 13459 | 是 |
| `notify-plan-clear` | 14663 | 是 |
| `notify-plan-item` | 14422 | 是 |
| `notify-plan-refresh` | 14664 | 是 |
| `notify-quiet-toggle` | 13900 | 是 |
| `notify-readall` | 5777 | 是 |
| `notify-site-mailmode` | 14529 | 是 |
| `notify-site-reset` | 14540 | 是 |
| `notify-site-save` | 14538 | 是 |
| `notify-site-scene` | 14512 | 是 |
| `notify-site-test` | 14539 | 是 |
| `notify-site-var` | 14524 | 是 |
| `notify-tpl-insert` | 13993 | 是 |
| `notify-tpl-mailmode` | 13999 | 是 |
| `notify-tpl-reset` | 14009 | 是 |
| `notify-tpl-reset-all` | 14010 | 是 |
| `notify-tpl-save` | 14008 | 是 |
| `notify-tpl-scene` | 13936 | 是 |
| `notify-tpl-tab` | 14031 | 是 |
| `pack-cf-edit` | 6666 | 是 |
| `pack-cf-ok` | 6665 | 是 |
| `pack-del` | 10808 | 是 |
| `pack-edit` | 10807 | 是 |
| `pack-fold` | 10816 | 是 |
| `pack-more` | 10821 | 是 |
| `pack-new` | 8610 | 是 |
| `pack-open` | 3632 | 是 |
| `pack-stat-dim` | 10744 | 是 |
| `pick-week-day` | 7205 | 是 |
| `print-summary` | 8576 | 是 |
| `profile-save` | 2724 | 是 |
| `push-cancel` | 12822 | 是 |
| `push-edit` | 12823 | 是 |
| `push-off` | 12825 | 是 |
| `push-refresh` | 12826 | 是 |
| `push-save` | 12821 | 是 |
| `push-test` | 12824 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6412 | 是 |
| `quit-baseline` | 10543 | 是 |
| `quit-compare-dim` | 10488 | 是 |
| `quit-day-tip` | 10016 | 是 |
| `quit-dec` | 6422 | 是 |
| `quit-mark` | 6428 | 是 |
| `quit-month-shift` | 10025 | 是 |
| `quit-month-today` | 10028 | 是 |
| `quit-tl-toggle` | 10546 | 是 |
| `quit-trend-range` | 10080 | 是 |
| `reg-send-code` | 2469 | 是 |
| `remind-dismiss` | 5819 | 是 |
| `remind-go` | 5818 | 是 |
| `reset` | 13500 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4841 | 是 |
| `set-layout` | 15000 | 是 |
| `set-mode` | 15028 | 是 |
| `set-mood` | 7446 | 是 |
| `set-stats-range` | 11811 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 13308 | 是 |
| `site-mail-test` | 13309 | 是 |
| `stats-log-toggle` | 11771 | 是 |
| `stats-quit-fold` | 11865 | 是 |
| `subtab` | 11404 | 是 |
| `sync-dismiss` | 1994 | 是 |
| `task-arch-view` | 15893 | 是 |
| `task-archive` | 7650 | 是 |
| `task-archive-del` | 15895 | 是 |
| `task-cancel` | 16950 | 是 |
| `task-del` | 7714 | 是 |
| `task-done-toggle` | 16725 | 是 |
| `task-edit` | 7179 | 是 |
| `task-md-toggle` | 16892 | 是 |
| `task-move` | 7710 | 是 |
| `task-new` | 7838 | 是 |
| `task-range` | 7776 | 是 |
| `task-restore` | 7712 | 是 |
| `task-toggle` | 7170 | 是 |
| `task-unarchive` | 15894 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7426 | 是 |
| `today-expand` | 7427 | 是 |
| `water-goto` | 9809 | 是 |
