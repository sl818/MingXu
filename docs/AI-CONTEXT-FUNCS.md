# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 145 |  |
| `switchRowHtml` | 151 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 157 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 194 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 206 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 371 |  |
| `migrateColors` | 443 |  |
| `migratePinned` | 456 |  |
| `migrateStock` | 467 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 495 |  |
| `migrateQuitHabit` | 535 |  |
| `ensureBreathingHabit` | 546 |  |
| `normalizeBodyProfile` | 591 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 602 |  |
| `normalizeWeightRecord` | 607 |  |
| `normalizeEssayTags` | 633 |  |
| `normalizeEssayRecord` | 643 |  |
| `isPlainObject` | 661 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 671 |  |
| `moduleKeyOf` | 674 |  |
| `breatheDefaultTimes` | 683 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 692 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 694 |  |
| `seedModules` | 736 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 796 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 924 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 984 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1093 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1118 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1131 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1154 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1165 |  |
| `normalizeChecks` | 1182 |  |
| `normalizeSkips` | 1205 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1222 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1249 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1275 |  |
| `ensureStateMaps` | 1284 |  |
| `migrateQuitCravings` | 1314 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1352 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1366 |  |
| `normalizeNotices` | 1382 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1428 |  |
| `cdCatName` | 1432 |  |
| `cdColorOk` | 1437 |  |
| `normalizeCountdowns` | 1441 |  |
| `normalizeState` | 1488 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1497 |  |
| `loadLegacyState` | 1539 |  |
| `clearLegacyState` | 1549 |  |
| `goHome` | 1651 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1763 |  |
| `persistCloudMeta` | 1769 |  |
| `resetLocalForAccount` | 1782 |  |
| `save` | 1795 |  |
| `cloudOnLocalChange` | 1805 |  |
| `cloudApi` | 1824 |  |
| `cloudFetchMe` | 1864 |  |
| `cloudStatusText` | 1890 |  |
| `cloudPanelHtml` | 1895 |  |
| `updateSyncIndicator` | 1946 |  |
| `cloudRefreshUI` | 2004 |  |
| `cloudApplyRemote` | 2015 |  |
| `cloudSyncFromServer` | 2044 |  |
| `cloudPush` | 2112 |  |
| `mergeMoveModule` | 2191 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2236 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2238 |  |
| `cloudInit` | 2276 |  |
| `regLabel` | 2309 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2316 |  |
| `forgotPasswordModal` | 2341 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2357 |  |
| `passwordResetModal` | 2386 |  |
| `cloudDoReset` | 2403 |  |
| `checkResetToken` | 2436 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2446 |  |
| `registerSendCode` | 2494 |  |
| `cloudDoLogin` | 2528 |  |
| `cloudDoRegister` | 2583 |  |
| `cloudLogout` | 2668 |  |
| `cloudAccountModal` | 2712 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2749 |  |
| `cloudDoChangePassword` | 2774 |  |
| `adminPanelHtml` | 2805 |  |
| `openAdminPanel` | 2857 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2880 |  |
| `adminUserUpdate` | 2951 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2969 |  |
| `adminDoResetPassword` | 2983 |  |
| `adminDoResetEmail` | 3004 |  |
| `adminDoToggleStatus` | 3022 |  |
| `adminSaveSettings` | 3060 |  |
| `flushPendingSave` | 3092 |  |
| `cloudManualSync` | 3111 |  |
| `historyReasonLabel` | 3128 |  |
| `historyDate` | 3132 |  |
| `historyModal` | 3138 |  |
| `loadHistoryList` | 3155 |  |
| `historyPreviewModal` | 3181 |  |
| `restoreHistory` | 3215 |  |
| `cloudMaybePull` | 3240 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3247 |  |
| `isSkipped` | 3253 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3257 |  |
| `setCount` | 3268 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3307 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3313 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3318 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3325 |  |
| `isMultiSlip` | 3333 | 戒除的打卡方式（v79） |
| `quitWord` | 3337 |  |
| `craveCn` | 3339 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3344 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3354 |  |
| `tsDay` | 3358 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3359 |  |
| `dtLocalVal` | 3361 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3362 |  |
| `cravingsOf` | 3368 |  |
| `dayCravings` | 3371 |  |
| `lastSmokeTs` | 3374 |  |
| `quitStartDay` | 3380 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3387 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3395 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3397 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3415 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3423 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3427 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3437 |  |
| `spanOf` | 3466 |  |
| `currentSpan` | 3468 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3474 |  |
| `packUsed` | 3476 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3479 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3486 | 还没轮到的包 库存 |
| `spanOnDay` | 3492 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3502 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3512 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3520 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3525 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3532 |  |
| `packSpanEnd` | 3543 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3546 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3551 |  |
| `packCompareLine` | 3553 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3568 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3589 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3599 |  |
| `addCraving` | 3610 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3679 |  |
| `logHabit` | 3689 |  |
| `logMed` | 3701 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3715 |  |
| `isPrn` | 3718 |  |
| `cnCount` | 3725 |  |
| `mealLabelOf` | 3728 |  |
| `offsetText` | 3732 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3742 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3753 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3766 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3779 |  |
| `medDoseSlots` | 3780 |  |
| `medActiveOn` | 3783 |  |
| `medScheduledFor` | 3790 |  |
| `medScheduledCount` | 3801 |  |
| `doseAt` | 3804 |  |
| `medTakenFor` | 3809 |  |
| `medTakenCount` | 3812 |  |
| `medAllTaken` | 3815 |  |
| `medNextDose` | 3819 |  |
| `hasMedDoses` | 3822 |  |
| `prnKeys` | 3826 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3837 |  |
| `medStockBase` | 3845 |  |
| `medStockUsed` | 3853 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3871 |  |
| `medStockDays` | 3876 |  |
| `medStockLabel` | 3883 |  |
| `medStockBaseLabel` | 3891 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3900 |  |
| `saveStockCheck` | 3902 |  |
| `medCourseLabelOn` | 3904 |  |
| `medCourseLabel` | 3923 |  |
| `takeDose` | 3926 |  |
| `undoDose` | 3938 |  |
| `hasRecords` | 3949 |  |
| `met` | 3962 |  |
| `activeHabits` | 3992 |  |
| `assessmentHabits` | 4003 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4014 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4023 |  |
| `rateOver` | 4029 |  |
| `statsRangeDays` | 4041 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4043 |  |
| `overallStreak` | 4048 |  |
| `habitStreak` | 4054 |  |
| `shiftDay` | 4064 |  |
| `streakOn` | 4067 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4110 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4145 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4155 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4195 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4203 |  |
| `habitWeekDone` | 4206 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4210 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4211 |  |
| `deadlineDiff` | 4214 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4219 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4223 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4227 |  |
| `habitPulse` | 4230 |  |
| `habitStateText` | 4233 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4234 |  |
| `archivedTasks` | 4238 |  |
| `pendingTasks` | 4243 |  |
| `taskRepeatLabel` | 4249 |  |
| `dueText` | 4254 |  |
| `greet` | 4267 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4312 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4317 |  |
| `ring` | 4320 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4346 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4348 |  |
| `searchTextOf` | 4394 |  |
| `searchResults` | 4398 |  |
| `searchHighlight` | 4411 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4429 |  |
| `parseCommand` | 4442 |  |
| `runCommand` | 4503 |  |
| `searchBodyHtml` | 4572 |  |
| `openSearch` | 4612 |  |
| `searchSyncCount` | 4634 |  |
| `searchRerenderBody` | 4650 |  |
| `closeSearch` | 4657 |  |
| `searchLocate` | 4672 |  |
| `searchGo` | 4682 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4735 |  |
| `remindItems` | 4743 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 4922 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5080 |  |
| `notifyLogLater` | 5081 |  |
| `notifyLogNorm` | 5087 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5115 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5133 |  |
| `notifyLogUnreadCount` | 5134 |  |
| `notifyLogAtFor` | 5138 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5142 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5146 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5148 |  |
| `notifyLogReadAll` | 5151 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5153 |  |
| `notifyLogDayLabel` | 5154 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5169 | let cfLive 0 |
| `confettiDone` | 5258 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5276 |  |
| `taskFxRun` | 5278 |  |
| `heroNotifyEntryHtml` | 5284 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5288 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5305 |  |
| `notifyCenterHtml` | 5307 |  |
| `notifyCenterRefresh` | 5310 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5312 |  |
| `remindBannerHtml` | 5316 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5335 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5346 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5361 |  |
| `notifyWanted` | 5363 |  |
| `notifyState` | 5366 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5368 |  |
| `notifyMarkSent` | 5370 |  |
| `notifyEnable` | 5372 |  |
| `notifyDisable` | 5374 |  |
| `remindKind` | 5379 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5391 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5393 |  |
| `notifyPing` | 5395 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5400 |  |
| `isStandalone` | 5405 |  |
| `installApp` | 5410 |  |
| `installTipDismissed` | 5423 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5448 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5457 |  |
| `notify` | 5462 |  |
| `startNbar` | 5516 |  |
| `pauseNbar` | 5523 |  |
| `resumeNbar` | 5531 |  |
| `restartNbar` | 5540 |  |
| `removeNbar` | 5552 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 5560 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 5602 |  |
| `habitCard` | 5604 |  |
| `craveTagModal` | 5609 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 5615 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 5758 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 5772 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 5784 |  |
| `isArchived` | 5788 |  |
| `doseTimes` | 5792 |  |
| `humanDuration` | 5804 |  |
| `waterTimesN` | 5814 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 5815 |  |
| `waterGoalMl` | 5816 |  |
| `waterMlOf` | 5817 |  |
| `waterLastAt` | 5818 |  |
| `waterDayTimes` | 5820 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 5823 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 5826 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 5829 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 5834 |  |
| `moveMonthCount` | 5849 |  |
| `moveLastText` | 5851 |  |
| `moveUsualTime` | 5854 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 5856 |  |
| `moveRingHtml` | 5858 |  |
| `moveCardHtml` | 5860 |  |
| `fmtDur` | 5862 |  |
| `habitTotalCount` | 5869 |  |
| `breathWavePath` | 5876 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 5891 |  |
| `breathingCard` | 5895 |  |
| `vitalCard` | 5978 |  |
| `medCard` | 6092 |  |
| `medSheetHtml` | 6094 |  |
| `taskRow` | 6096 |  |
| `weekPanel` | 6098 |  |
| `heroWeekPanel` | 6140 |  |
| `railWeekHtml` | 6180 | 右栏：本周概览 |
| `railRemindHtml` | 6213 | 右栏：下一次用药提醒 |
| `viewToday` | 6248 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 6460 |  |
| `boardMdText` | 6462 |  |
| `boardMiniCalHtml` | 6464 |  |
| `boardUpcomingHtml` | 6466 |  |
| `taskDetailHtml` | 6469 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 6472 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 6476 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 6478 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 6487 |  |
| `taskStats` | 6489 |  |
| `taskStatsPanel` | 6491 |  |
| `viewBoard` | 6493 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 6498 |  |
| `quitPanelBody` | 6506 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 6508 |  |
| `monthHabitRowsHtml` | 6558 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 6561 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 6609 |  |
| `dayTasks` | 6635 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 6649 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 6656 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 6665 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 6667 |  |
| `taskHitsDay` | 6672 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 6675 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 6679 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 6685 |  |
| `cdCycle` | 6689 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 6692 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 6693 |  |
| `cdColorOf` | 6694 |  |
| `cdCard` | 6698 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 6700 |  |
| `viewCountdown` | 6704 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 6708 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 6710 |  |
| `cdSyncSwatches` | 6714 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 6716 |  |
| `viewCalendar` | 6720 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 6722 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 6755 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 6760 |  |
| `medAdherenceRange` | 6762 |  |
| `medAdherenceMoM` | 6766 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 6768 |  |
| `monthReviewBody` | 6770 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 6782 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 6792 |  |
| `openMonthSummary` | 6794 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 6799 |  |
| `quitPageHead` | 6803 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 6805 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 6817 | let breatheStatRange 7 |
| `breatheGroups` | 6818 |  |
| `breatheCycles` | 6819 |  |
| `breatheHead` | 6821 |  |
| `breatheBenefitsHtml` | 6823 |  |
| `breatheSettingsHtml` | 6825 |  |
| `breatheRangeAgg` | 6828 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 6832 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 6835 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 6837 |  |
| `viewBreathe` | 6839 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 6842 |  |
| `waterBenefitsHtml` | 6844 |  |
| `waterSettingsHtml` | 6846 |  |
| `waterHourBuckets` | 6849 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 6851 |  |
| `waterNotifyHtml` | 6853 |  |
| `viewWater` | 6855 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 6857 |  |
| `moveSports` | 6858 |  |
| `moveRecords` | 6859 |  |
| `moveSportById` | 6860 |  |
| `moveTargetOf` | 6862 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 6864 | 某运动在某天的记录 |
| `moveProgress` | 6866 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 6867 |  |
| `movePendingRec` | 6870 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 6872 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 6873 |  |
| `moveMet` | 6879 | 运动模块整体达标。 |
| `moveFreqText` | 6887 |  |
| `moveHead` | 6889 |  |
| `moveSportRingHtml` | 6891 |  |
| `moveSportCardHtml` | 6893 |  |
| `moveSportsHtml` | 6895 |  |
| `moveRecSummary` | 6898 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 6900 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 6910 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 6913 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 6928 |  |
| `moveStatBounds` | 6932 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 6933 |  |
| `moveStatVolume` | 6934 |  |
| `moveStatMetricVal` | 6935 |  |
| `moveStatDayScore` | 6938 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 6939 |  |
| `moveStatBuckets` | 6941 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 6944 | —— 手写图表 —— |
| `moveStatMiniSvg` | 6945 |  |
| `moveStatBarsHtml` | 6946 |  |
| `moveStatRankHtml` | 6947 |  |
| `moveStatDistHtml` | 6948 |  |
| `moveStatRingHtml` | 6949 |  |
| `moveStatKpiHtml` | 6950 |  |
| `moveStatDeltaHtml` | 6951 |  |
| `moveStatMetrics` | 6953 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 6955 |  |
| `moveNotifyHtml` | 6961 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 6963 |  |
| `statsWaterPanel` | 6968 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 6972 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 6978 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 6984 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 6987 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 6992 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 6994 |  |
| `quitDailySmoke` | 7007 | 汇总派生值（v107） |
| `quitStartAvg` | 7008 |  |
| `quitNowAvg` | 7009 |  |
| `quitWeekAvgs` | 7010 |  |
| `quitSumCardsHtml` | 7012 |  |
| `quitSumPanel` | 7015 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 7021 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 7024 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 7027 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 7030 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 7033 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 7036 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 7038 |  |
| `quitBaselineModal` | 7041 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 7042 |  |
| `quitHoursStrip` | 7046 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 7050 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 7065 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 7068 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 7071 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 7073 |  |
| `packModal` | 7074 |  |
| `savePackForm` | 7076 |  |
| `backfillModal` | 7080 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 7082 |  |
| `packCfModal` | 7085 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 7087 |  |
| `algoModal` | 7094 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 7102 |  |
| `money` | 7139 |  |
| `moneyNum` | 7143 |  |
| `moneyList` | 7144 |  |
| `moneyTypeLabel` | 7148 |  |
| `moneyStrategyLabel` | 7152 |  |
| `moneyLive` | 7157 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 7163 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 7180 |  |
| `ymNow` | 7191 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 7192 |  |
| `ymLabel` | 7193 |  |
| `ymShort` | 7195 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 7200 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 7217 |  |
| `moneyOrder` | 7291 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 7318 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 7421 |  |
| `subTabsHtml` | 7425 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 7444 |  |
| `moneyFmt` | 7448 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 7450 |  |
| `moneyOverviewView` | 7452 |  |
| `moneyDebtsView` | 7454 |  |
| `moneyDebtsSummaryHtml` | 7458 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 7467 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 7470 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 7473 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 7476 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 7485 |  |
| `moneyCats` | 7486 |  |
| `moneySum` | 7487 |  |
| `moneyBudgetSplit` | 7488 |  |
| `moneyDailySpentThisMonth` | 7491 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 7492 |  |
| `moneyBudgetView` | 7494 |  |
| `moneyIncomeModal` | 7496 |  |
| `saveMoneyIncome` | 7498 |  |
| `moneyCatModal` | 7500 |  |
| `saveMoneyCat` | 7502 |  |
| `moneySpendModal` | 7504 |  |
| `saveMoneySpend` | 7506 |  |
| `moneyLogView` | 7508 |  |
| `moneySnowModal` | 7510 |  |
| `saveMoneySnow` | 7512 |  |
| `moneyLogModal` | 7514 |  |
| `saveMoneyLog` | 7516 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 7525 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 7530 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 7532 |  |
| `moneyToolsView` | 7534 |  |
| `moneyIntroModal` | 7539 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 7541 |  |
| `moneyDebtModal` | 7543 |  |
| `saveMoneyDebt` | 7545 |  |
| `viewStats` | 7571 |  |
| `statsSegHtml` | 7574 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 7617 |  |
| `bmiCategory` | 7624 |  |
| `weightRecords` | 7633 |  |
| `weightForDate` | 7641 |  |
| `weightInRange` | 7646 |  |
| `weightRangeSwitchHtml` | 7652 |  |
| `weightLineChart` | 7655 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 7657 |  |
| `weightSummaryHtml` | 7659 |  |
| `weightFatPanel` | 7663 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 7665 |  |
| `weightStatsPanel` | 7670 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 7676 |  |
| `habitManageRows` | 7678 |  |
| `archivedHabitRows` | 7680 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 7683 |  |
| `medMealRank` | 7685 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 7686 |  |
| `medShortName` | 7688 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 7691 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 7693 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 7714 |  |
| `isPeriodic` | 7755 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 7763 |  |
| `notifyPlanOf` | 7793 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 7820 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 7830 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 7831 |  |
| `schedWdTagRefresh` | 7833 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 7836 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 7837 |  |
| `schedDueRaw` | 7841 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 7853 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 7865 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 7875 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 7884 |  |
| `habitDueOn` | 7898 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 7917 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 7920 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 7922 |  |
| `viewWeight` | 7924 |  |
| `essayAll` | 7950 |  |
| `essayList` | 7956 |  |
| `essayExcerpt` | 7961 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 7980 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 7984 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 7987 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 7988 |  |
| `mdList` | 7991 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 7995 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 7999 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 8003 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 8005 |  |
| `viewEssays` | 8007 |  |
| `morePagesSheet` | 8053 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 8090 |  |
| `installTipHtml` | 8113 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 8133 |  |
| `icsLoad` | 8138 |  |
| `icsReset` | 8155 |  |
| `icsCopy` | 8179 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 8206 |  |
| `pushLoad` | 8212 |  |
| `pushHookInput` | 8235 |  |
| `pushSave` | 8244 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 8270 |  |
| `pushBoxHtml` | 8288 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 8382 |  |
| `saveModuleNotifyChannels` | 8386 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 8389 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 8392 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 8416 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 8419 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 8422 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 8425 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 8428 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 8432 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 8466 | 历史态修正：条目里存着的渠道，现在被板块拦下或渠道没配置 → 取消勾选 + 标黄说明 |
| `notifyGuardChannelsIn` | 8468 |  |
| `notifyWatchChannelGuards` | 8471 | 任何带 [data channel] 的区块一挂到页面上就自动过一遍门（弹窗、模块页都覆盖） |
| `notifyItemsUsingChannel` | 8474 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 8484 |  |
| `mailStateText` | 8489 |  |
| `mailLoad` | 8496 |  |
| `mailValues` | 8514 |  |
| `mailCheck` | 8526 |  |
| `mailSave` | 8539 |  |
| `mailTest` | 8556 |  |
| `siteMailLoad` | 8588 |  |
| `siteMailPanelHtml` | 8602 |  |
| `siteMailSave` | 8654 |  |
| `siteMailTest` | 8677 |  |
| `mailPanelHtml` | 8688 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 8760 |  |
| `installBoxHtml` | 8768 |  |
| `remindPanelHtml` | 8785 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 8829 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 8849 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 8859 |  |
| `noticePanelHtml` | 8878 |  |
| `viewModules` | 8911 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 8949 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 9036 |  |
| `notifyRouteLoad` | 9038 |  |
| `notifyHistoryLoad` | 9040 |  |
| `renderNotifyHistory` | 9043 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 9046 |  |
| `notifyHistoryHtml` | 9048 |  |
| `notifyRoutePanel` | 9050 |  |
| `notifyRouteGlobalHtml` | 9052 |  |
| `notifyBoardOn` | 9054 |  |
| `notifyChannelAllOn` | 9057 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 9059 |  |
| `notifyRouteTplUserBodyHtml` | 9062 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 9064 |  |
| `notifyTplVars` | 9067 |  |
| `notifyTplApply` | 9069 |  |
| `notifyColorHex` | 9072 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 9074 |  |
| `notifyMailCardHtml` | 9077 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 9079 |  |
| `notifyInQuietNow` | 9081 |  |
| `notifyRowChannels` | 9088 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 9090 |  |
| `notifyLocalKind` | 9104 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 9106 |  |
| `notifyPlanFiltered` | 9108 |  |
| `notifyPriClass` | 9110 |  |
| `notifyCardChanRow` | 9113 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 9115 |  |
| `renderNotifyPlanList` | 9118 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 9124 |  |
| `siteTplHtmlBody` | 9127 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 9129 |  |
| `notifySiteTplPreviewHtml` | 9132 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 9135 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 9137 |  |
| `notifySiteTplReset` | 9139 |  |
| `notifySiteTplTest` | 9141 |  |
| `notifyRoutePlanHtml` | 9143 |  |
| `viewNotifyRoute` | 9145 |  |
| `notifyRouteSaveCore` | 9148 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 9150 |  |
| `notifyTplSave` | 9152 |  |
| `notifyTplReset` | 9154 |  |
| `notifyTplResetAll` | 9156 |  |
| `notifyRouteRefreshPlan` | 9158 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 9161 |  |
| `saveNoticeForm` | 9225 |  |
| `noticeSendNow` | 9258 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 9274 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 9318 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 9339 |  |
| `normalizeNavOrder` | 9454 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 9470 |  |
| `siteFooter` | 9490 |  |
| `lpPageCard` | 9521 |  |
| `lpNoteCard` | 9529 |  |
| `landingHtml` | 9534 |  |
| `bootSkelHtml` | 9640 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 9666 |  |
| `updateShell` | 9969 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 10023 |  |
| `bindView` | 10130 |  |
| `bindBoardContext` | 10178 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 10183 |  |
| `cnDate` | 10185 |  |
| `archiveTask` | 10188 |  |
| `unarchiveTask` | 10190 |  |
| `archiveModal` | 10192 |  |
| `taskArchViewModal` | 10196 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 10202 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 10204 |  |
| `reorderTask` | 10206 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 10214 |  |
| `openBreathingModal` | 10219 |  |
| `breathingStart` | 10241 |  |
| `modalInputSnapshot` | 10323 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 10333 |  |
| `openModal` | 10344 |  |
| `closeModal` | 10378 |  |
| `bindTaskForm` | 10405 |  |
| `bindHabitForm` | 10407 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 10412 |  |
| `taskSubsHtml` | 10414 |  |
| `taskFoldOpen` | 10418 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 10420 |  |
| `bindTaskSubs` | 10422 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 10430 |  |
| `prioBadgeCls` | 10432 |  |
| `taskDateLabel` | 10434 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 10442 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 10443 |  |
| `taskLogText` | 10444 |  |
| `taskLogItemHtml` | 10445 |  |
| `taskCommentHtml` | 10446 |  |
| `taskTimelineHtml` | 10447 |  |
| `taskTimelineCount` | 10448 |  |
| `refreshTaskTimeline` | 10449 |  |
| `addTaskComment` | 10450 |  |
| `bindTaskTimeline` | 10451 |  |
| `taskLogAdd` | 10453 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 10454 |  |
| `renderTaskDetail` | 10456 |  |
| `bindTaskDetail` | 10458 |  |
| `taskFormSig` | 10464 |  |
| `isTaskDirty` | 10466 |  |
| `tryTaskClose` | 10468 |  |
| `dtpRangeLabel` | 10472 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 10474 |  |
| `dtpRangeRefresh` | 10477 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 10480 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 10483 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 10493 | let dtpEl null, dtpAnchor null |
| `dtpNextHalf` | 10496 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 10498 |  |
| `dtpPanelDateText` | 10500 |  |
| `dtpTimeVal` | 10502 |  |
| `dtpSetTimeVal` | 10503 |  |
| `dtpIsCross` | 10504 |  |
| `dtpSyncEndTime` | 10506 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 10508 |  |
| `bindDtpEl` | 10510 |  |
| `dtpPickDay` | 10513 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 10515 |  |
| `renderDtpTimeList` | 10517 |  |
| `openDtpTl` | 10519 |  |
| `closeDtpTl` | 10521 |  |
| `dtpApplyTimeInput` | 10523 |  |
| `dtpStepTime` | 10525 |  |
| `renderTaskDtp` | 10527 |  |
| `openTaskDtp` | 10529 |  |
| `closeTaskDtp` | 10531 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 10586 | let popOpenedAt 0 |
| `confirmPopOpen` | 10607 |  |
| `openConfirmPop` | 10612 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 10651 |  |
| `dayTipNextDue` | 10664 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 10673 |  |
| `dayTipQuitHtml` | 10754 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 10780 |  |
| `closeDayTip` | 10807 |  |
| `dayTipOpen` | 10814 |  |
| `scheduleDayTipHide` | 10818 |  |
| `closeConfirmPop` | 10841 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 10850 |  |
| `undoReinsert` | 10858 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 10866 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 10873 |  |
| `initSchedForm` | 11035 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 11037 |  |
| `medFormModal` | 11039 |  |
| `bindMedForm` | 11041 |  |
| `profileModal` | 11043 |  |
| `saveBodyProfileForm` | 11045 |  |
| `weightModal` | 11047 |  |
| `bindWeightForm` | 11049 |  |
| `saveWeightForm` | 11051 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 11055 |  |
| `mdApply` | 11058 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 11062 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 11081 |  |
| `saveEssayForm` | 11107 |  |
| `helpModal` | 11145 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 11168 |  |
| `saveTaskForm` | 11170 |  |
| `saveHabitForm` | 11172 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 11268 |  |
| `bindModuleForm` | 11325 |  |
| `saveModuleForm` | 11351 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 11424 |  |
| `bindWaterPage` | 11426 |  |
| `saveWaterSettings` | 11428 |  |
| `saveWaterNotify` | 11430 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 11435 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 11437 |  |
| `saveBreatheSettings` | 11439 |  |
| `saveBreatheNotify` | 11441 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 11449 | 渠道能力检测（v177）：勾选渠道时如实告诉用户「这个渠道现在能不能真的收到」。 |
| `moveChanState` | 11453 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 11457 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 11461 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 11463 |  |
| `moveSkippedRecs` | 11469 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 11472 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 11475 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 11477 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 11479 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 11481 |  |
| `moveDataFields` | 11485 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 11487 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 11489 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 11491 |  |
| `saveMoveNotify` | 11493 |  |
| `movePushFixed` | 11496 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 11498 |  |
| `moveSkipConfirm` | 11501 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 11503 |  |
| `moveUndoSport` | 11506 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 11508 |  |
| `moveEditRecord` | 11510 |  |
| `moveDelRecord` | 11513 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 11515 |  |
| `repairBackup` | 11518 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 11525 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 11597 |  |
| `download` | 11603 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 11632 |  |
| `icsFold` | 11636 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 11638 |  |
| `icsLocal` | 11643 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 11647 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 11651 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 11653 |  |
| `buildICS` | 11655 |  |
| `quickAddModal` | 12013 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 12036 |  |
| `nextRepeatDate` | 12038 |  |
| `completeRecurringTask` | 12040 |  |
| `uncompleteRecurringTask` | 12042 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 13950 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 位置 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2831 | 是 |
| `admin-panel` | 1918 | 是 |
| `admin-user-close` | 2892 | 是 |
| `admin-user-email` | 2931 | 是 |
| `admin-user-name-save` | 2918 | 是 |
| `admin-user-password` | 2925 | 是 |
| `admin-user-status` | 2911 | 是 |
| `algo-open` | `assets/ui/stats.js`:1049 | 是 |
| `app-install` | 8122 | 是 |
| `archive-clear` | `assets/ui/task.js`:530 | 是 |
| `archive-open` | `assets/ui/task.js`:433 | 是 |
| `board-filter-clear` | `assets/ui/task.js`:442 | 是 |
| `board-filter-day` | `assets/ui/task.js`:168 | 是 |
| `board-focus` | `assets/ui/task.js`:193 | 是 |
| `board-quick` | `assets/ui/task.js`:397 | 是 |
| `board-tag` | `assets/ui/task.js`:400 | 是 |
| `breathe-goto` | `assets/ui/stats.js`:557 | 是 |
| `breathing-start` | 5972 | 是 |
| `cal-mode` | `assets/ui/calendar.js`:236 | 是 |
| `cal-today` | `assets/ui/calendar.js`:781 | 是 |
| `card-move` | 6306 | 是 |
| `card-sort` | 6410 | 是 |
| `card-sort-reset` | 6409 | 是 |
| `cd-cat` | `assets/ui/calendar.js`:386 | 是 |
| `cd-del` | `assets/ui/calendar.js`:303 | 是 |
| `cd-edit` | `assets/ui/calendar.js`:301 | 是 |
| `cd-new` | `assets/ui/calendar.js`:343 | 是 |
| `cd-pin` | `assets/ui/calendar.js`:297 | 是 |
| `cd-rd` | `assets/ui/calendar.js`:377 | 是 |
| `cd-rep` | `assets/ui/calendar.js`:391 | 是 |
| `cd-swatch` | `assets/ui/calendar.js`:395 | 是 |
| `cd-toggle` | `assets/ui/calendar.js`:299 | 是 |
| `clear-done` | `assets/ui/task.js`:432 | 是 |
| `close-modal` | 2334 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2744 | 是 |
| `cloud-login` | 1642 | 是 |
| `cloud-logout` | 1919 | 是 |
| `cloud-register` | 1931 | 是 |
| `cloud-retry` | 1932 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4576 | 是 |
| `crave-backfill` | 5706 | 是 |
| `crave-clear` | `assets/ui/quit.js`:342 | 是 |
| `crave-clear-day` | `assets/ui/quit.js`:1001 | 是 |
| `crave-del` | `assets/ui/quit.js`:256 | 是 |
| `crave-resist` | 5746 | 是 |
| `crave-set-s` | `assets/ui/quit.js`:244 | 是 |
| `crave-set-tag` | `assets/ui/quit.js`:239 | 是 |
| `crave-smoke` | 5743 | 是 |
| `crave-tag` | `assets/ui/habit.js`:452 | 是 |
| `crave-undo` | 5747 | 是 |
| `date-shift` | 6382 | 是 |
| `date-today` | 6375 | 是 |
| `day-tip` | `assets/ui/habit.js`:122 | 是 |
| `day-tip-go` | 10747 | 是 |
| `essay-del` | 8027 | 是 |
| `essay-edit` | 8026 | 是 |
| `essay-md-toggle` | 11100 | 是 |
| `essay-new` | 8041 | 是 |
| `essay-tag-filter` | 8017 | 是 |
| `essay-view` | 8019 | 是 |
| `export-csv` | 8838 | 是 |
| `export-json` | 8836 | 是 |
| `forgot-password` | 2332 | 是 |
| `habit-archive` | `assets/ui/habit.js`:651 | 是 |
| `habit-dec` | 5971 | 是 |
| `habit-del` | `assets/ui/habit.js`:652 | 是 |
| `habit-edit` | `assets/ui/habit.js`:649 | 是 |
| `habit-inc` | 6029 | 是 |
| `habit-new` | `assets/ui/habit.js`:814 | 是 |
| `habit-no` | `assets/ui/habit.js`:379 | 是 |
| `habit-ok` | `assets/ui/habit.js`:382 | 是 |
| `habit-restore` | `assets/ui/habit.js`:663 | 是 |
| `habit-set` | `assets/ui/habit.js`:353 | 是 |
| `habit-sort` | `assets/ui/habit.js`:594 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3206 | 是 |
| `history-preview` | 3171 | 是 |
| `history-restore` | 3172 | 是 |
| `ics-copy` | 8810 | 是 |
| `ics-export` | 8812 | 是 |
| `ics-reset` | 8811 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 8123 | 是 |
| `mail-cancel` | 8747 | 是 |
| `mail-off` | 8748 | 是 |
| `mail-save` | 8746 | 是 |
| `mail-test` | 8563 | 是 |
| `md-ins` | `assets/ui/essay.js`:258 | 是 |
| `med-card-next` | `assets/ui/health.js`:200 | 是 |
| `med-card-pick` | `assets/ui/health.js`:187 | 是 |
| `med-card-prev` | `assets/ui/health.js`:192 | 是 |
| `med-del` | `assets/ui/health.js`:403 | 是 |
| `med-edit` | `assets/ui/health.js`:399 | 是 |
| `med-new` | `assets/ui/health.js`:135 | 是 |
| `med-next` | `assets/ui/health.js`:124 | 是 |
| `med-open` | `assets/ui/health.js`:128 | 是 |
| `med-prn` | `assets/ui/health.js`:310 | 是 |
| `med-prn-undo` | `assets/ui/health.js`:311 | 是 |
| `med-toggle` | `assets/ui/health.js`:400 | 是 |
| `module-edit` | `assets/ui/quit.js`:341 | 是 |
| `module-toggle` | 8932 | 是 |
| `money-cat-del` | `assets/ui/money.js`:542 | 是 |
| `money-cat-new` | `assets/ui/money.js`:1143 | 是 |
| `money-debt-del` | `assets/ui/money.js`:230 | 是 |
| `money-debt-edit` | `assets/ui/money.js`:229 | 是 |
| `money-debt-new` | `assets/ui/money.js`:151 | 是 |
| `money-extra-save` | `assets/ui/money.js`:294 | 是 |
| `money-income-del` | `assets/ui/money.js`:525 | 是 |
| `money-income-new` | `assets/ui/money.js`:1142 | 是 |
| `money-intro` | `assets/ui/money.js`:1141 | 是 |
| `money-loan-calc` | `assets/ui/money.js`:956 | 是 |
| `money-log-new` | `assets/ui/money.js`:724 | 是 |
| `money-log-undo` | `assets/ui/money.js`:738 | 是 |
| `money-notify-day` | `assets/ui/money.js`:991 | 是 |
| `money-notify-save` | `assets/ui/money.js`:997 | 是 |
| `money-notify-toggle` | `assets/ui/money.js`:985 | 是 |
| `money-order-move` | `assets/ui/money.js`:327 | 是 |
| `money-plan-toggle` | `assets/ui/money.js`:395 | 是 |
| `money-rate-calc` | `assets/ui/money.js`:915 | 是 |
| `money-snow-del` | `assets/ui/money.js`:312 | 是 |
| `money-snow-new` | `assets/ui/money.js`:316 | 是 |
| `money-spend-del` | `assets/ui/money.js`:573 | 是 |
| `money-spend-new` | `assets/ui/money.js`:1144 | 是 |
| `money-spend-ym` | `assets/ui/money.js`:563 | 是 |
| `money-strategy` | `assets/ui/money.js`:282 | 是 |
| `month-shift` | `assets/ui/calendar.js`:778 | 是 |
| `month-summary` | `assets/ui/stats.js`:277 | 是 |
| `more-go` | 8064 | 是 |
| `more-open` | 10111 | 是 |
| `move-add-rec` | `assets/ui/move.js`:328 | 是 |
| `move-del` | `assets/ui/move.js`:476 | 是 |
| `move-do` | `assets/ui/move.js`:435 | 是 |
| `move-edit` | `assets/ui/move.js`:475 | 是 |
| `move-fill` | `assets/ui/move.js`:429 | 是 |
| `move-goto` | `assets/ui/move.js`:229 | 是 |
| `move-log` | `assets/ui/move.js`:474 | 是 |
| `move-new` | `assets/ui/move.js`:329 | 是 |
| `move-rec` | `assets/ui/move.js`:452 | 是 |
| `move-skip` | `assets/ui/move.js`:2124 | 是 |
| `move-skip-ok` | `assets/ui/move.js`:2423 | 是 |
| `move-stat-metric` | `assets/ui/move.js`:956 | 是 |
| `move-stat-mode` | `assets/ui/move.js`:861 | 是 |
| `move-stat-range` | `assets/ui/move.js`:878 | 是 |
| `move-undo` | `assets/ui/move.js`:431 | 是 |
| `nav-reset` | 9311 | 是 |
| `notice-del` | 8892 | 是 |
| `notice-edit` | 8891 | 是 |
| `notice-new` | 8897 | 是 |
| `notice-send` | 8888 | 是 |
| `notice-toggle` | 8889 | 是 |
| `notice-wk` | 9168 | 是 |
| `notify-board-ch` | `assets/ui/notify.js`:1088 | 是 |
| `notify-board-toggle` | `assets/ui/notify.js`:1100 | 是 |
| `notify-channel-master` | `assets/ui/notify.js`:1125 | 是 |
| `notify-global-toggle` | `assets/ui/notify.js`:1046 | 是 |
| `notify-hist-refresh` | `assets/ui/notify.js`:1020 | 是 |
| `notify-item` | `assets/ui/notify.js`:442 | 是 |
| `notify-more` | `assets/ui/notify.js`:505 | 是 |
| `notify-off` | 8797 | 是 |
| `notify-on` | 8798 | 是 |
| `notify-plan-clear` | `assets/ui/notify.js`:1822 | 是 |
| `notify-plan-item` | `assets/ui/notify.js`:1619 | 是 |
| `notify-plan-refresh` | `assets/ui/notify.js`:1823 | 是 |
| `notify-quiet-toggle` | `assets/ui/notify.js`:1115 | 是 |
| `notify-readall` | `assets/ui/notify.js`:500 | 是 |
| `notify-site-mailmode` | `assets/ui/notify.js`:1684 | 是 |
| `notify-site-reset` | `assets/ui/notify.js`:1695 | 是 |
| `notify-site-save` | `assets/ui/notify.js`:1693 | 是 |
| `notify-site-scene` | `assets/ui/notify.js`:1667 | 是 |
| `notify-site-test` | `assets/ui/notify.js`:1694 | 是 |
| `notify-site-var` | `assets/ui/notify.js`:1679 | 是 |
| `notify-tpl-insert` | `assets/ui/notify.js`:1208 | 是 |
| `notify-tpl-mailmode` | 13483 | 是 |
| `notify-tpl-reset` | `assets/ui/notify.js`:1224 | 是 |
| `notify-tpl-reset-all` | `assets/ui/notify.js`:1225 | 是 |
| `notify-tpl-save` | `assets/ui/notify.js`:1223 | 是 |
| `notify-tpl-scene` | `assets/ui/notify.js`:1151 | 是 |
| `notify-tpl-tab` | `assets/ui/notify.js`:1247 | 是 |
| `pack-cf-edit` | 5715 | 是 |
| `pack-cf-ok` | 5714 | 是 |
| `pack-del` | `assets/ui/quit.js`:1125 | 是 |
| `pack-edit` | `assets/ui/quit.js`:1124 | 是 |
| `pack-fold` | `assets/ui/quit.js`:1133 | 是 |
| `pack-more` | `assets/ui/quit.js`:1138 | 是 |
| `pack-new` | `assets/ui/quit.js`:343 | 是 |
| `pack-open` | 3576 | 是 |
| `pack-stat-dim` | `assets/ui/quit.js`:1061 | 是 |
| `pick-day` | `assets/ui/calendar.js`:742 | 是 |
| `pick-week-day` | 6120 | 是 |
| `print-summary` | `assets/ui/stats.js`:473 | 是 |
| `profile-edit` | `assets/ui/health.js`:1032 | 是 |
| `profile-save` | 2730 | 是 |
| `push-cancel` | 8324 | 是 |
| `push-edit` | 8325 | 是 |
| `push-off` | 8327 | 是 |
| `push-refresh` | 8328 | 是 |
| `push-save` | 8323 | 是 |
| `push-test` | 8326 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | `assets/ui/habit.js`:472 | 是 |
| `quit-baseline` | `assets/ui/quit.js`:892 | 是 |
| `quit-compare-dim` | `assets/ui/quit.js`:838 | 是 |
| `quit-day-tip` | `assets/ui/quit.js`:386 | 是 |
| `quit-dec` | `assets/ui/habit.js`:482 | 是 |
| `quit-mark` | `assets/ui/habit.js`:488 | 是 |
| `quit-month-shift` | `assets/ui/quit.js`:395 | 是 |
| `quit-month-today` | `assets/ui/quit.js`:398 | 是 |
| `quit-tl-toggle` | `assets/ui/quit.js`:895 | 是 |
| `quit-trend-range` | `assets/ui/quit.js`:447 | 是 |
| `reg-send-code` | 2475 | 是 |
| `remind-dismiss` | 5330 | 是 |
| `remind-go` | 5329 | 是 |
| `reset` | 8839 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4604 | 是 |
| `set-breathe-range` | `assets/ui/breathe.js`:294 | 是 |
| `set-layout` | 9346 | 是 |
| `set-mode` | 9374 | 是 |
| `set-mood` | 6361 | 是 |
| `set-stats-range` | `assets/ui/stats.js`:1053 | 是 |
| `set-weight-range` | `assets/ui/health.js`:1111 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 8647 | 是 |
| `site-mail-test` | 8648 | 是 |
| `stats-log-toggle` | `assets/ui/stats.js`:1013 | 是 |
| `stats-quit-fold` | `assets/ui/stats.js`:1107 | 是 |
| `stats-weight-range` | `assets/ui/health.js`:1300 | 是 |
| `stock-check` | `assets/ui/health.js`:474 | 是 |
| `stock-check-save` | `assets/ui/health.js`:640 | 是 |
| `subtab` | 7428 | 是 |
| `sync-dismiss` | 2000 | 是 |
| `task-arch-view` | `assets/ui/task.js`:516 | 是 |
| `task-archive` | `assets/ui/task.js`:238 | 是 |
| `task-archive-del` | `assets/ui/task.js`:518 | 是 |
| `task-cancel` | `assets/ui/task.js`:1295 | 是 |
| `task-del` | `assets/ui/task.js`:299 | 是 |
| `task-done-toggle` | `assets/ui/task.js`:1078 | 是 |
| `task-edit` | `assets/ui/task.js`:132 | 是 |
| `task-md-toggle` | `assets/ui/task.js`:1237 | 是 |
| `task-move` | `assets/ui/task.js`:295 | 是 |
| `task-new` | `assets/ui/task.js`:415 | 是 |
| `task-range` | `assets/ui/task.js`:353 | 是 |
| `task-restore` | `assets/ui/task.js`:297 | 是 |
| `task-toggle` | `assets/ui/task.js`:123 | 是 |
| `task-unarchive` | `assets/ui/task.js`:517 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 6341 | 是 |
| `today-expand` | 6342 | 是 |
| `water-goto` | `assets/ui/stats.js`:516 | 是 |
| `week-shift` | `assets/ui/calendar.js`:632 | 是 |
| `week-today` | `assets/ui/calendar.js`:635 | 是 |
| `weight-del` | `assets/ui/health.js`:1060 | 是 |
| `weight-edit` | `assets/ui/health.js`:1059 | 是 |
| `weight-new` | `assets/ui/health.js`:1066 | 是 |
| `wk-open` | `assets/ui/calendar.js`:587 | 是 |
