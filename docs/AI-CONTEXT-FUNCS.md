# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 143 |  |
| `switchRowHtml` | 149 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 155 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 192 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 204 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 369 |  |
| `migrateColors` | 441 |  |
| `migratePinned` | 454 |  |
| `migrateStock` | 465 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 493 |  |
| `migrateQuitHabit` | 533 |  |
| `ensureBreathingHabit` | 544 |  |
| `normalizeBodyProfile` | 589 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 600 |  |
| `normalizeWeightRecord` | 605 |  |
| `normalizeEssayTags` | 631 |  |
| `normalizeEssayRecord` | 641 |  |
| `isPlainObject` | 659 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 669 |  |
| `moduleKeyOf` | 672 |  |
| `breatheDefaultTimes` | 681 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 690 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 692 |  |
| `seedModules` | 734 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 794 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 922 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 982 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1091 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1116 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1129 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1152 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1163 |  |
| `normalizeChecks` | 1180 |  |
| `normalizeSkips` | 1203 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1220 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1247 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1273 |  |
| `ensureStateMaps` | 1282 |  |
| `migrateQuitCravings` | 1312 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1350 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1364 |  |
| `normalizeNotices` | 1380 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1426 |  |
| `cdCatName` | 1430 |  |
| `cdColorOk` | 1435 |  |
| `normalizeCountdowns` | 1439 |  |
| `normalizeState` | 1486 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1495 |  |
| `loadLegacyState` | 1537 |  |
| `clearLegacyState` | 1547 |  |
| `goHome` | 1649 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1761 |  |
| `persistCloudMeta` | 1767 |  |
| `resetLocalForAccount` | 1780 |  |
| `save` | 1793 |  |
| `cloudOnLocalChange` | 1803 |  |
| `cloudApi` | 1822 |  |
| `cloudFetchMe` | 1862 |  |
| `cloudStatusText` | 1888 |  |
| `cloudPanelHtml` | 1893 |  |
| `updateSyncIndicator` | 1944 |  |
| `cloudRefreshUI` | 2002 |  |
| `cloudApplyRemote` | 2013 |  |
| `cloudSyncFromServer` | 2042 |  |
| `cloudPush` | 2110 |  |
| `mergeMoveModule` | 2189 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2234 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2236 |  |
| `cloudInit` | 2274 |  |
| `regLabel` | 2307 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2314 |  |
| `forgotPasswordModal` | 2339 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2355 |  |
| `passwordResetModal` | 2384 |  |
| `cloudDoReset` | 2401 |  |
| `checkResetToken` | 2434 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2444 |  |
| `registerSendCode` | 2492 |  |
| `cloudDoLogin` | 2526 |  |
| `cloudDoRegister` | 2581 |  |
| `cloudLogout` | 2666 |  |
| `cloudAccountModal` | 2710 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2747 |  |
| `cloudDoChangePassword` | 2772 |  |
| `adminPanelHtml` | 2803 |  |
| `openAdminPanel` | 2855 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2878 |  |
| `adminUserUpdate` | 2949 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2967 |  |
| `adminDoResetPassword` | 2981 |  |
| `adminDoResetEmail` | 3002 |  |
| `adminDoToggleStatus` | 3020 |  |
| `adminSaveSettings` | 3058 |  |
| `flushPendingSave` | 3090 |  |
| `cloudManualSync` | 3109 |  |
| `historyReasonLabel` | 3126 |  |
| `historyDate` | 3130 |  |
| `historyModal` | 3136 |  |
| `loadHistoryList` | 3153 |  |
| `historyPreviewModal` | 3179 |  |
| `restoreHistory` | 3213 |  |
| `cloudMaybePull` | 3238 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3245 |  |
| `isSkipped` | 3251 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3255 |  |
| `setCount` | 3266 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3305 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3311 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3316 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3323 |  |
| `isMultiSlip` | 3331 | 戒除的打卡方式（v79） |
| `quitWord` | 3335 |  |
| `craveCn` | 3337 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3342 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3352 |  |
| `tsDay` | 3356 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3357 |  |
| `dtLocalVal` | 3359 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3360 |  |
| `cravingsOf` | 3366 |  |
| `dayCravings` | 3369 |  |
| `lastSmokeTs` | 3372 |  |
| `quitStartDay` | 3378 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3385 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3393 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3395 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3413 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3421 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3425 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3435 |  |
| `spanOf` | 3464 |  |
| `currentSpan` | 3466 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3472 |  |
| `packUsed` | 3474 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3477 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3484 | 还没轮到的包 库存 |
| `spanOnDay` | 3490 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3500 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3510 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3518 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3523 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3530 |  |
| `packSpanEnd` | 3541 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3544 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3549 |  |
| `packCompareLine` | 3551 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3566 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3587 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3597 |  |
| `addCraving` | 3608 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3677 |  |
| `logHabit` | 3687 |  |
| `logMed` | 3699 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3713 |  |
| `isPrn` | 3716 |  |
| `cnCount` | 3723 |  |
| `mealLabelOf` | 3726 |  |
| `offsetText` | 3730 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3740 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3751 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3764 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3777 |  |
| `medDoseSlots` | 3778 |  |
| `medActiveOn` | 3781 |  |
| `medScheduledFor` | 3788 |  |
| `medScheduledCount` | 3799 |  |
| `doseAt` | 3802 |  |
| `medTakenFor` | 3807 |  |
| `medTakenCount` | 3810 |  |
| `medAllTaken` | 3813 |  |
| `medNextDose` | 3817 |  |
| `hasMedDoses` | 3820 |  |
| `prnKeys` | 3824 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3835 |  |
| `medStockBase` | 3843 |  |
| `medStockUsed` | 3851 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3869 |  |
| `medStockDays` | 3874 |  |
| `medStockLabel` | 3881 |  |
| `medStockBaseLabel` | 3889 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3898 |  |
| `saveStockCheck` | 3900 |  |
| `medCourseLabelOn` | 3902 |  |
| `medCourseLabel` | 3921 |  |
| `takeDose` | 3924 |  |
| `undoDose` | 3936 |  |
| `hasRecords` | 3947 |  |
| `met` | 3960 |  |
| `activeHabits` | 3990 |  |
| `assessmentHabits` | 4001 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4012 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4021 |  |
| `rateOver` | 4027 |  |
| `statsRangeDays` | 4039 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4041 |  |
| `overallStreak` | 4046 |  |
| `habitStreak` | 4052 |  |
| `shiftDay` | 4062 |  |
| `streakOn` | 4065 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4108 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4143 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4153 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4193 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4201 |  |
| `habitWeekDone` | 4204 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4208 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4209 |  |
| `deadlineDiff` | 4212 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4217 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4221 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4225 |  |
| `habitPulse` | 4228 |  |
| `habitStateText` | 4231 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4232 |  |
| `archivedTasks` | 4236 |  |
| `pendingTasks` | 4241 |  |
| `taskRepeatLabel` | 4247 |  |
| `dueText` | 4252 |  |
| `greet` | 4265 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4310 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4315 |  |
| `ring` | 4318 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4344 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4346 |  |
| `searchTextOf` | 4392 |  |
| `searchResults` | 4396 |  |
| `searchHighlight` | 4409 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4427 |  |
| `parseCommand` | 4440 |  |
| `runCommand` | 4501 |  |
| `searchBodyHtml` | 4570 |  |
| `openSearch` | 4610 |  |
| `searchSyncCount` | 4632 |  |
| `searchRerenderBody` | 4648 |  |
| `closeSearch` | 4655 |  |
| `searchLocate` | 4670 |  |
| `searchGo` | 4680 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4733 |  |
| `remindItems` | 4741 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 4920 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5078 |  |
| `notifyLogLater` | 5082 |  |
| `notifyLogNorm` | 5088 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5116 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5134 |  |
| `notifyLogUnreadCount` | 5140 |  |
| `notifyLogAtFor` | 5148 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5157 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5172 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5236 |  |
| `notifyLogReadAll` | 5252 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5266 |  |
| `notifyLogDayLabel` | 5284 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5310 | let cfLive 0 |
| `confettiDone` | 5399 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5417 |  |
| `taskFxRun` | 5419 |  |
| `heroNotifyEntryHtml` | 5425 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5440 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5457 |  |
| `notifyCenterHtml` | 5475 |  |
| `notifyCenterRefresh` | 5532 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5538 |  |
| `remindBannerHtml` | 5550 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5569 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5580 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5595 |  |
| `notifyWanted` | 5602 |  |
| `notifyState` | 5607 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5613 |  |
| `notifyMarkSent` | 5620 |  |
| `notifyEnable` | 5628 |  |
| `notifyDisable` | 5650 |  |
| `remindKind` | 5659 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5671 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5677 |  |
| `notifyPing` | 5707 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5744 |  |
| `isStandalone` | 5749 |  |
| `installApp` | 5754 |  |
| `installTipDismissed` | 5767 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5792 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5801 |  |
| `notify` | 5806 |  |
| `startNbar` | 5860 |  |
| `pauseNbar` | 5867 |  |
| `resumeNbar` | 5875 |  |
| `restartNbar` | 5884 |  |
| `removeNbar` | 5896 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 5904 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 5946 |  |
| `habitCard` | 5948 |  |
| `craveTagModal` | 5953 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 5959 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6102 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6116 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6128 |  |
| `isArchived` | 6132 |  |
| `doseTimes` | 6136 |  |
| `humanDuration` | 6148 |  |
| `waterTimesN` | 6158 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6159 |  |
| `waterGoalMl` | 6160 |  |
| `waterMlOf` | 6161 |  |
| `waterLastAt` | 6162 |  |
| `waterDayTimes` | 6164 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6167 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6170 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6173 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6178 |  |
| `moveMonthCount` | 6193 |  |
| `moveLastText` | 6205 |  |
| `moveUsualTime` | 6219 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6232 |  |
| `moveRingHtml` | 6243 |  |
| `moveCardHtml` | 6264 |  |
| `fmtDur` | 6324 |  |
| `habitTotalCount` | 6331 |  |
| `breathWavePath` | 6338 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6353 |  |
| `breathingCard` | 6357 |  |
| `vitalCard` | 6440 |  |
| `medCard` | 6554 |  |
| `medSheetHtml` | 6556 |  |
| `taskRow` | 6558 |  |
| `weekPanel` | 6560 |  |
| `heroWeekPanel` | 6602 |  |
| `railWeekHtml` | 6642 | 右栏：本周概览 |
| `railRemindHtml` | 6675 | 右栏：下一次用药提醒 |
| `viewToday` | 6710 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 6922 |  |
| `boardMdText` | 6924 |  |
| `boardMiniCalHtml` | 6926 |  |
| `boardUpcomingHtml` | 6928 |  |
| `taskDetailHtml` | 6931 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 6934 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 6938 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 6940 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 6949 |  |
| `taskStats` | 6951 |  |
| `taskStatsPanel` | 6953 |  |
| `viewBoard` | 6955 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 6960 |  |
| `quitPanelBody` | 6968 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 6970 |  |
| `monthHabitRowsHtml` | 7020 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 7023 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 7071 |  |
| `dayTasks` | 7097 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 7111 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 7118 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 7127 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 7129 |  |
| `taskHitsDay` | 7134 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 7137 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 7141 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 7147 |  |
| `cdCycle` | 7151 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 7154 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 7155 |  |
| `cdColorOf` | 7156 |  |
| `cdCard` | 7160 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 7162 |  |
| `viewCountdown` | 7166 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 7170 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 7172 |  |
| `cdSyncSwatches` | 7176 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 7178 |  |
| `viewCalendar` | 7182 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 7184 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 7217 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 7222 |  |
| `medAdherenceRange` | 7224 |  |
| `medAdherenceMoM` | 7228 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 7230 |  |
| `monthReviewBody` | 7232 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 7244 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 7254 |  |
| `openMonthSummary` | 7256 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 7261 |  |
| `quitPageHead` | 7265 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 7267 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 7279 | let breatheStatRange 7 |
| `breatheGroups` | 7280 |  |
| `breatheCycles` | 7281 |  |
| `breatheHead` | 7283 |  |
| `breatheBenefitsHtml` | 7285 |  |
| `breatheSettingsHtml` | 7287 |  |
| `breatheRangeAgg` | 7290 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 7294 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 7297 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 7299 |  |
| `viewBreathe` | 7301 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 7304 |  |
| `waterBenefitsHtml` | 7306 |  |
| `waterSettingsHtml` | 7308 |  |
| `waterHourBuckets` | 7311 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 7313 |  |
| `waterNotifyHtml` | 7315 |  |
| `viewWater` | 7317 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 7319 |  |
| `moveSports` | 7322 |  |
| `moveRecords` | 7326 |  |
| `moveSportById` | 7333 |  |
| `moveTargetOf` | 7337 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 7343 | 某运动在某天的记录 |
| `moveProgress` | 7351 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 7363 |  |
| `movePendingRec` | 7370 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 7379 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 7387 |  |
| `moveMet` | 7395 | 运动模块整体达标。 |
| `moveFreqText` | 7403 |  |
| `moveHead` | 7416 |  |
| `moveSportRingHtml` | 7427 |  |
| `moveSportCardHtml` | 7437 |  |
| `moveSportsHtml` | 7574 |  |
| `moveRecSummary` | 7587 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 7619 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 7633 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 7646 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 7698 |  |
| `moveStatBounds` | 7705 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 7723 |  |
| `moveStatVolume` | 7727 |  |
| `moveStatMetricVal` | 7730 |  |
| `moveStatDayScore` | 7738 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 7742 |  |
| `moveStatBuckets` | 7810 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 7849 | —— 手写图表 —— |
| `moveStatMiniSvg` | 7880 |  |
| `moveStatBarsHtml` | 7890 |  |
| `moveStatRankHtml` | 7906 |  |
| `moveStatDistHtml` | 7914 |  |
| `moveStatRingHtml` | 7922 |  |
| `moveStatKpiHtml` | 7930 |  |
| `moveStatDeltaHtml` | 7934 |  |
| `moveStatMetrics` | 7943 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 7952 |  |
| `moveNotifyHtml` | 8372 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 8394 |  |
| `statsWaterPanel` | 8407 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 8411 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 8417 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 8423 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 8426 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 8431 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 8433 |  |
| `quitDailySmoke` | 8446 | 汇总派生值（v107） |
| `quitStartAvg` | 8447 |  |
| `quitNowAvg` | 8448 |  |
| `quitWeekAvgs` | 8449 |  |
| `quitSumCardsHtml` | 8451 |  |
| `quitSumPanel` | 8454 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 8460 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 8463 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 8466 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 8469 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 8472 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 8475 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 8477 |  |
| `quitBaselineModal` | 8480 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 8481 |  |
| `quitHoursStrip` | 8485 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 8489 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 8504 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 8507 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 8510 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 8512 |  |
| `packModal` | 8513 |  |
| `savePackForm` | 8515 |  |
| `backfillModal` | 8519 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 8521 |  |
| `packCfModal` | 8524 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 8526 |  |
| `algoModal` | 8533 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 8541 |  |
| `money` | 8578 |  |
| `moneyNum` | 8582 |  |
| `moneyList` | 8583 |  |
| `moneyTypeLabel` | 8587 |  |
| `moneyStrategyLabel` | 8591 |  |
| `moneyLive` | 8596 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 8602 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 8619 |  |
| `ymNow` | 8630 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 8631 |  |
| `ymLabel` | 8632 |  |
| `ymShort` | 8634 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 8639 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 8656 |  |
| `moneyOrder` | 8730 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 8757 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 8860 |  |
| `subTabsHtml` | 8864 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 8883 |  |
| `moneyFmt` | 8887 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 8889 |  |
| `moneyOverviewView` | 8891 |  |
| `moneyDebtsView` | 8893 |  |
| `moneyDebtsSummaryHtml` | 8897 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 8906 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 8909 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 8912 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 8915 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 8924 |  |
| `moneyCats` | 8925 |  |
| `moneySum` | 8926 |  |
| `moneyBudgetSplit` | 8927 |  |
| `moneyDailySpentThisMonth` | 8930 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 8931 |  |
| `moneyBudgetView` | 8933 |  |
| `moneyIncomeModal` | 8935 |  |
| `saveMoneyIncome` | 8937 |  |
| `moneyCatModal` | 8939 |  |
| `saveMoneyCat` | 8941 |  |
| `moneySpendModal` | 8943 |  |
| `saveMoneySpend` | 8945 |  |
| `moneyLogView` | 8947 |  |
| `moneySnowModal` | 8949 |  |
| `saveMoneySnow` | 8951 |  |
| `moneyLogModal` | 8953 |  |
| `saveMoneyLog` | 8955 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 8964 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 8969 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 8971 |  |
| `moneyToolsView` | 8973 |  |
| `moneyIntroModal` | 8978 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 8980 |  |
| `moneyDebtModal` | 8982 |  |
| `saveMoneyDebt` | 8984 |  |
| `viewStats` | 9010 |  |
| `statsSegHtml` | 9013 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 9056 |  |
| `bmiCategory` | 9063 |  |
| `weightRecords` | 9072 |  |
| `weightForDate` | 9080 |  |
| `weightInRange` | 9085 |  |
| `weightRangeSwitchHtml` | 9091 |  |
| `weightLineChart` | 9094 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 9096 |  |
| `weightSummaryHtml` | 9098 |  |
| `weightFatPanel` | 9102 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 9104 |  |
| `weightStatsPanel` | 9109 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 9115 |  |
| `habitManageRows` | 9117 |  |
| `archivedHabitRows` | 9119 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 9122 |  |
| `medMealRank` | 9124 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 9125 |  |
| `medShortName` | 9127 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 9130 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 9132 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 9153 |  |
| `isPeriodic` | 9194 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 9202 |  |
| `notifyPlanOf` | 9232 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 9259 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 9269 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 9270 |  |
| `schedWdTagRefresh` | 9272 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 9275 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 9276 |  |
| `schedDueRaw` | 9280 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 9292 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 9304 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 9314 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 9323 |  |
| `habitDueOn` | 9337 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 9356 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 9359 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 9361 |  |
| `viewWeight` | 9363 |  |
| `essayAll` | 9389 |  |
| `essayList` | 9395 |  |
| `essayExcerpt` | 9400 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 9419 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 9423 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 9426 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 9427 |  |
| `mdList` | 9430 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 9434 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 9438 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 9442 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 9444 |  |
| `viewEssays` | 9446 |  |
| `morePagesSheet` | 9492 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 9529 |  |
| `installTipHtml` | 9552 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 9572 |  |
| `icsLoad` | 9577 |  |
| `icsReset` | 9594 |  |
| `icsCopy` | 9618 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 9645 |  |
| `pushLoad` | 9651 |  |
| `pushHookInput` | 9674 |  |
| `pushSave` | 9683 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 9709 |  |
| `pushBoxHtml` | 9727 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 9821 |  |
| `saveModuleNotifyChannels` | 9830 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 9840 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 9847 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 9871 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 9897 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 9904 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 9925 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 9931 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 9946 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 9984 |  |
| `notifyGuardChannelsIn` | 10003 |  |
| `notifyWatchChannelGuards` | 10045 |  |
| `notifyItemsUsingChannel` | 10064 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 10086 |  |
| `mailStateText` | 10091 |  |
| `mailLoad` | 10098 |  |
| `mailValues` | 10116 |  |
| `mailCheck` | 10128 |  |
| `mailSave` | 10141 |  |
| `mailTest` | 10158 |  |
| `siteMailLoad` | 10190 |  |
| `siteMailPanelHtml` | 10204 |  |
| `siteMailSave` | 10256 |  |
| `siteMailTest` | 10279 |  |
| `mailPanelHtml` | 10290 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 10362 |  |
| `installBoxHtml` | 10370 |  |
| `remindPanelHtml` | 10387 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 10431 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 10451 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 10461 |  |
| `noticePanelHtml` | 10480 |  |
| `viewModules` | 10513 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 10551 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 10593 |  |
| `notifyRouteLoad` | 10599 |  |
| `notifyHistoryLoad` | 10639 |  |
| `renderNotifyHistory` | 10654 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 10668 |  |
| `notifyHistoryHtml` | 10727 |  |
| `notifyRoutePanel` | 10755 |  |
| `notifyRouteGlobalHtml` | 10760 |  |
| `notifyBoardOn` | 10789 |  |
| `notifyChannelAllOn` | 10796 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 10806 |  |
| `notifyRouteTplUserBodyHtml` | 10867 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 10958 |  |
| `notifyTplVars` | 10987 |  |
| `notifyTplApply` | 11063 |  |
| `notifyColorHex` | 11070 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 11078 |  |
| `notifyMailCardHtml` | 11093 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 11115 |  |
| `notifyInQuietNow` | 11151 |  |
| `notifyRowChannels` | 11166 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 11180 |  |
| `notifyLocalKind` | 11229 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 11241 |  |
| `notifyPlanFiltered` | 11295 |  |
| `notifyPriClass` | 11318 |  |
| `notifyCardChanRow` | 11323 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 11344 |  |
| `renderNotifyPlanList` | 11382 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 11408 |  |
| `siteTplHtmlBody` | 11416 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 11440 |  |
| `notifySiteTplPreviewHtml` | 11491 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 11506 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 11523 |  |
| `notifySiteTplReset` | 11544 |  |
| `notifySiteTplTest` | 11555 |  |
| `notifyRoutePlanHtml` | 11568 |  |
| `viewNotifyRoute` | 11610 |  |
| `notifyRouteSaveCore` | 11639 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 11669 |  |
| `notifyTplSave` | 11674 |  |
| `notifyTplReset` | 11699 |  |
| `notifyTplResetAll` | 11713 |  |
| `notifyRouteRefreshPlan` | 11743 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 11756 |  |
| `saveNoticeForm` | 11820 |  |
| `noticeSendNow` | 11853 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 11869 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 11913 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 11934 |  |
| `normalizeNavOrder` | 12049 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 12065 |  |
| `siteFooter` | 12085 |  |
| `lpPageCard` | 12116 |  |
| `lpNoteCard` | 12124 |  |
| `landingHtml` | 12129 |  |
| `bootSkelHtml` | 12235 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 12261 |  |
| `updateShell` | 12564 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 12618 |  |
| `bindView` | 12725 |  |
| `bindBoardContext` | 12773 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 12778 |  |
| `cnDate` | 12780 |  |
| `archiveTask` | 12783 |  |
| `unarchiveTask` | 12785 |  |
| `archiveModal` | 12787 |  |
| `taskArchViewModal` | 12791 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 12797 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 12799 |  |
| `reorderTask` | 12801 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 12809 |  |
| `openBreathingModal` | 12814 |  |
| `breathingStart` | 12836 |  |
| `modalInputSnapshot` | 12918 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 12928 |  |
| `openModal` | 12939 |  |
| `closeModal` | 12973 |  |
| `bindTaskForm` | 13000 |  |
| `bindHabitForm` | 13002 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 13007 |  |
| `taskSubsHtml` | 13009 |  |
| `taskFoldOpen` | 13013 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 13015 |  |
| `bindTaskSubs` | 13017 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 13025 |  |
| `prioBadgeCls` | 13027 |  |
| `taskDateLabel` | 13029 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 13037 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 13038 |  |
| `taskLogText` | 13039 |  |
| `taskLogItemHtml` | 13040 |  |
| `taskCommentHtml` | 13041 |  |
| `taskTimelineHtml` | 13042 |  |
| `taskTimelineCount` | 13043 |  |
| `refreshTaskTimeline` | 13044 |  |
| `addTaskComment` | 13045 |  |
| `bindTaskTimeline` | 13046 |  |
| `taskLogAdd` | 13048 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 13049 |  |
| `renderTaskDetail` | 13051 |  |
| `bindTaskDetail` | 13053 |  |
| `taskFormSig` | 13059 |  |
| `isTaskDirty` | 13061 |  |
| `tryTaskClose` | 13063 |  |
| `dtpRangeLabel` | 13067 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 13069 |  |
| `dtpRangeRefresh` | 13072 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 13075 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 13078 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 13088 | let dtpEl null, dtpAnchor null |
| `dtpNextHalf` | 13091 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 13093 |  |
| `dtpPanelDateText` | 13095 |  |
| `dtpTimeVal` | 13097 |  |
| `dtpSetTimeVal` | 13098 |  |
| `dtpIsCross` | 13099 |  |
| `dtpSyncEndTime` | 13101 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 13103 |  |
| `bindDtpEl` | 13105 |  |
| `dtpPickDay` | 13108 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 13110 |  |
| `renderDtpTimeList` | 13112 |  |
| `openDtpTl` | 13114 |  |
| `closeDtpTl` | 13116 |  |
| `dtpApplyTimeInput` | 13118 |  |
| `dtpStepTime` | 13120 |  |
| `renderTaskDtp` | 13122 |  |
| `openTaskDtp` | 13124 |  |
| `closeTaskDtp` | 13126 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 13181 | let popOpenedAt 0 |
| `confirmPopOpen` | 13202 |  |
| `openConfirmPop` | 13207 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 13246 |  |
| `dayTipNextDue` | 13259 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 13268 |  |
| `dayTipQuitHtml` | 13349 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 13375 |  |
| `closeDayTip` | 13402 |  |
| `dayTipOpen` | 13409 |  |
| `scheduleDayTipHide` | 13413 |  |
| `closeConfirmPop` | 13436 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 13445 |  |
| `undoReinsert` | 13453 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 13461 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 13468 |  |
| `initSchedForm` | 13630 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 13632 |  |
| `medFormModal` | 13634 |  |
| `bindMedForm` | 13636 |  |
| `profileModal` | 13638 |  |
| `saveBodyProfileForm` | 13640 |  |
| `weightModal` | 13642 |  |
| `bindWeightForm` | 13644 |  |
| `saveWeightForm` | 13646 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 13650 |  |
| `mdApply` | 13653 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 13657 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 13676 |  |
| `saveEssayForm` | 13702 |  |
| `helpModal` | 13740 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 13763 |  |
| `saveTaskForm` | 13765 |  |
| `saveHabitForm` | 13767 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 13834 |  |
| `bindModuleForm` | 13891 |  |
| `saveModuleForm` | 13917 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 13990 |  |
| `bindWaterPage` | 14004 |  |
| `saveWaterSettings` | 14006 |  |
| `saveWaterNotify` | 14008 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 14013 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 14015 |  |
| `saveBreatheSettings` | 14017 |  |
| `saveBreatheNotify` | 14019 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 14030 |  |
| `moveChanState` | 14063 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 14093 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 14132 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 14445 |  |
| `moveSkippedRecs` | 14531 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 14543 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 14555 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 14566 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 14574 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 14704 |  |
| `moveDataFields` | 14928 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 14935 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 14947 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 14962 |  |
| `saveMoveNotify` | 15089 |  |
| `movePushFixed` | 15104 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 15133 |  |
| `moveSkipConfirm` | 15165 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 15181 |  |
| `moveUndoSport` | 15201 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 15222 |  |
| `moveEditRecord` | 15256 |  |
| `moveDelRecord` | 15262 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 15306 |  |
| `repairBackup` | 15309 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 15316 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 15388 |  |
| `download` | 15394 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 15423 |  |
| `icsFold` | 15427 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 15429 |  |
| `icsLocal` | 15434 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 15438 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 15442 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 15444 |  |
| `buildICS` | 15446 |  |
| `quickAddModal` | 15804 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 15827 |  |
| `nextRepeatDate` | 15829 |  |
| `completeRecurringTask` | 15831 |  |
| `uncompleteRecurringTask` | 15833 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 17741 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2829 | 是 |
| `admin-panel` | 1916 | 是 |
| `admin-user-close` | 2890 | 是 |
| `admin-user-email` | 2929 | 是 |
| `admin-user-name-save` | 2916 | 是 |
| `admin-user-password` | 2923 | 是 |
| `admin-user-status` | 2909 | 是 |
| `app-install` | 9561 | 是 |
| `breathing-start` | 6434 | 是 |
| `card-move` | 6768 | 是 |
| `card-sort` | 6872 | 是 |
| `card-sort-reset` | 6871 | 是 |
| `close-modal` | 2332 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2742 | 是 |
| `cloud-login` | 1640 | 是 |
| `cloud-logout` | 1917 | 是 |
| `cloud-register` | 1929 | 是 |
| `cloud-retry` | 1930 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4574 | 是 |
| `crave-backfill` | 6050 | 是 |
| `crave-resist` | 6090 | 是 |
| `crave-smoke` | 6087 | 是 |
| `crave-undo` | 6091 | 是 |
| `date-shift` | 6844 | 是 |
| `date-today` | 6837 | 是 |
| `day-tip-go` | 13342 | 是 |
| `essay-del` | 9466 | 是 |
| `essay-edit` | 9465 | 是 |
| `essay-md-toggle` | 13695 | 是 |
| `essay-new` | 9480 | 是 |
| `essay-tag-filter` | 9456 | 是 |
| `essay-view` | 9458 | 是 |
| `export-csv` | 10440 | 是 |
| `export-json` | 10438 | 是 |
| `forgot-password` | 2330 | 是 |
| `habit-dec` | 6433 | 是 |
| `habit-inc` | 6491 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3204 | 是 |
| `history-preview` | 3169 | 是 |
| `history-restore` | 3170 | 是 |
| `ics-copy` | 10412 | 是 |
| `ics-export` | 10414 | 是 |
| `ics-reset` | 10413 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 9562 | 是 |
| `mail-cancel` | 10349 | 是 |
| `mail-off` | 10350 | 是 |
| `mail-save` | 10348 | 是 |
| `mail-test` | 10165 | 是 |
| `module-toggle` | 10534 | 是 |
| `more-go` | 9503 | 是 |
| `more-open` | 12706 | 是 |
| `move-add-rec` | 7421 | 是 |
| `move-del` | 7569 | 是 |
| `move-do` | 7528 | 是 |
| `move-edit` | 7568 | 是 |
| `move-fill` | 7522 | 是 |
| `move-goto` | 6319 | 是 |
| `move-log` | 7567 | 是 |
| `move-new` | 7422 | 是 |
| `move-rec` | 7545 | 是 |
| `move-skip` | 14873 | 是 |
| `move-skip-ok` | 15176 | 是 |
| `move-stat-metric` | 8076 | 是 |
| `move-stat-mode` | 7981 | 是 |
| `move-stat-range` | 7998 | 是 |
| `move-undo` | 7524 | 是 |
| `nav-reset` | 11906 | 是 |
| `notice-del` | 10494 | 是 |
| `notice-edit` | 10493 | 是 |
| `notice-new` | 10499 | 是 |
| `notice-send` | 10490 | 是 |
| `notice-toggle` | 10491 | 是 |
| `notice-wk` | 11763 | 是 |
| `notify-board-ch` | 10814 | 是 |
| `notify-board-toggle` | 10826 | 是 |
| `notify-channel-master` | 10851 | 是 |
| `notify-global-toggle` | 10774 | 是 |
| `notify-hist-refresh` | 10750 | 是 |
| `notify-item` | 5465 | 是 |
| `notify-more` | 5527 | 是 |
| `notify-off` | 10399 | 是 |
| `notify-on` | 10400 | 是 |
| `notify-plan-clear` | 11604 | 是 |
| `notify-plan-item` | 11363 | 是 |
| `notify-plan-refresh` | 11605 | 是 |
| `notify-quiet-toggle` | 10841 | 是 |
| `notify-readall` | 5522 | 是 |
| `notify-site-mailmode` | 11470 | 是 |
| `notify-site-reset` | 11481 | 是 |
| `notify-site-save` | 11479 | 是 |
| `notify-site-scene` | 11453 | 是 |
| `notify-site-test` | 11480 | 是 |
| `notify-site-var` | 11465 | 是 |
| `notify-tpl-insert` | 10934 | 是 |
| `notify-tpl-mailmode` | 10940 | 是 |
| `notify-tpl-reset` | 10950 | 是 |
| `notify-tpl-reset-all` | 10951 | 是 |
| `notify-tpl-save` | 10949 | 是 |
| `notify-tpl-scene` | 10877 | 是 |
| `notify-tpl-tab` | 10972 | 是 |
| `pack-cf-edit` | 6059 | 是 |
| `pack-cf-ok` | 6058 | 是 |
| `pack-open` | 3574 | 是 |
| `pick-week-day` | 6582 | 是 |
| `profile-save` | 2728 | 是 |
| `push-cancel` | 9763 | 是 |
| `push-edit` | 9764 | 是 |
| `push-off` | 9766 | 是 |
| `push-refresh` | 9767 | 是 |
| `push-save` | 9762 | 是 |
| `push-test` | 9765 | 是 |
| `quick-add` | 60 | 是 |
| `reg-send-code` | 2473 | 是 |
| `remind-dismiss` | 5564 | 是 |
| `remind-go` | 5563 | 是 |
| `reset` | 10441 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4602 | 是 |
| `set-layout` | 11941 | 是 |
| `set-mode` | 11969 | 是 |
| `set-mood` | 6823 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 10249 | 是 |
| `site-mail-test` | 10250 | 是 |
| `subtab` | 8867 | 是 |
| `sync-dismiss` | 1998 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 6803 | 是 |
| `today-expand` | 6804 | 是 |
