# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 140 |  |
| `switchRowHtml` | 146 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 152 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 189 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 201 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 366 |  |
| `migrateColors` | 438 |  |
| `migratePinned` | 451 |  |
| `migrateStock` | 462 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 490 |  |
| `migrateQuitHabit` | 530 |  |
| `ensureBreathingHabit` | 541 |  |
| `normalizeBodyProfile` | 586 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 597 |  |
| `normalizeWeightRecord` | 602 |  |
| `normalizeEssayTags` | 628 |  |
| `normalizeEssayRecord` | 638 |  |
| `isPlainObject` | 656 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 666 |  |
| `moduleKeyOf` | 669 |  |
| `breatheDefaultTimes` | 678 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 687 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 689 |  |
| `seedModules` | 731 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 791 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 919 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 979 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1088 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1113 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1126 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1149 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1160 |  |
| `normalizeChecks` | 1177 |  |
| `normalizeSkips` | 1200 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1217 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1244 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1270 |  |
| `ensureStateMaps` | 1279 |  |
| `migrateQuitCravings` | 1309 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1347 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1361 |  |
| `normalizeNotices` | 1377 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1423 |  |
| `cdCatName` | 1427 |  |
| `cdColorOk` | 1432 |  |
| `normalizeCountdowns` | 1436 |  |
| `normalizeState` | 1483 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1492 |  |
| `loadLegacyState` | 1534 |  |
| `clearLegacyState` | 1544 |  |
| `goHome` | 1646 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1758 |  |
| `persistCloudMeta` | 1764 |  |
| `resetLocalForAccount` | 1777 |  |
| `save` | 1790 |  |
| `cloudOnLocalChange` | 1800 |  |
| `cloudApi` | 1819 |  |
| `cloudFetchMe` | 1859 |  |
| `cloudStatusText` | 1885 |  |
| `cloudPanelHtml` | 1890 |  |
| `updateSyncIndicator` | 1941 |  |
| `cloudRefreshUI` | 1999 |  |
| `cloudApplyRemote` | 2010 |  |
| `cloudSyncFromServer` | 2039 |  |
| `cloudPush` | 2107 |  |
| `mergeMoveModule` | 2186 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2231 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2233 |  |
| `cloudInit` | 2271 |  |
| `regLabel` | 2304 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2311 |  |
| `forgotPasswordModal` | 2336 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2352 |  |
| `passwordResetModal` | 2381 |  |
| `cloudDoReset` | 2398 |  |
| `checkResetToken` | 2431 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2441 |  |
| `registerSendCode` | 2489 |  |
| `cloudDoLogin` | 2523 |  |
| `cloudDoRegister` | 2578 |  |
| `cloudLogout` | 2663 |  |
| `cloudAccountModal` | 2707 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2744 |  |
| `cloudDoChangePassword` | 2769 |  |
| `adminPanelHtml` | 2800 |  |
| `openAdminPanel` | 2852 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2875 |  |
| `adminUserUpdate` | 2946 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2964 |  |
| `adminDoResetPassword` | 2978 |  |
| `adminDoResetEmail` | 2999 |  |
| `adminDoToggleStatus` | 3017 |  |
| `adminSaveSettings` | 3055 |  |
| `flushPendingSave` | 3087 |  |
| `cloudManualSync` | 3106 |  |
| `historyReasonLabel` | 3123 |  |
| `historyDate` | 3127 |  |
| `historyModal` | 3133 |  |
| `loadHistoryList` | 3150 |  |
| `historyPreviewModal` | 3176 |  |
| `restoreHistory` | 3210 |  |
| `cloudMaybePull` | 3235 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3242 |  |
| `isSkipped` | 3248 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3252 |  |
| `setCount` | 3263 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3302 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3308 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3313 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3320 |  |
| `isMultiSlip` | 3328 | 戒除的打卡方式（v79） |
| `quitWord` | 3332 |  |
| `craveCn` | 3334 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3339 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3349 |  |
| `tsDay` | 3353 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3354 |  |
| `dtLocalVal` | 3356 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3357 |  |
| `cravingsOf` | 3363 |  |
| `dayCravings` | 3366 |  |
| `lastSmokeTs` | 3369 |  |
| `quitStartDay` | 3375 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3382 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3390 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3402 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3420 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3428 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3439 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3459 |  |
| `spanOf` | 3488 |  |
| `currentSpan` | 3496 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3502 |  |
| `packUsed` | 3507 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3513 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3520 | 还没轮到的包 库存 |
| `spanOnDay` | 3526 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3536 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3546 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3554 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3580 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3587 |  |
| `packSpanEnd` | 3598 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3601 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3606 |  |
| `packCompareLine` | 3610 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3625 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3646 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3656 |  |
| `addCraving` | 3667 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3736 |  |
| `logHabit` | 3746 |  |
| `logMed` | 3758 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3772 |  |
| `isPrn` | 3775 |  |
| `cnCount` | 3782 |  |
| `mealLabelOf` | 3785 |  |
| `offsetText` | 3789 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3799 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3810 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3823 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3836 |  |
| `medDoseSlots` | 3837 |  |
| `medActiveOn` | 3840 |  |
| `medScheduledFor` | 3847 |  |
| `medScheduledCount` | 3858 |  |
| `doseAt` | 3861 |  |
| `medTakenFor` | 3866 |  |
| `medTakenCount` | 3869 |  |
| `medAllTaken` | 3872 |  |
| `medNextDose` | 3876 |  |
| `hasMedDoses` | 3879 |  |
| `prnKeys` | 3883 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3894 |  |
| `medStockBase` | 3902 |  |
| `medStockUsed` | 3910 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3928 |  |
| `medStockDays` | 3933 |  |
| `medStockLabel` | 3940 |  |
| `medStockBaseLabel` | 3948 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3957 |  |
| `saveStockCheck` | 3959 |  |
| `medCourseLabelOn` | 3961 |  |
| `medCourseLabel` | 3980 |  |
| `takeDose` | 3983 |  |
| `undoDose` | 3995 |  |
| `hasRecords` | 4006 |  |
| `met` | 4019 |  |
| `activeHabits` | 4049 |  |
| `assessmentHabits` | 4060 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4071 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4080 |  |
| `rateOver` | 4086 |  |
| `statsRangeDays` | 4098 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4100 |  |
| `overallStreak` | 4105 |  |
| `habitStreak` | 4111 |  |
| `shiftDay` | 4121 |  |
| `streakOn` | 4124 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4167 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4204 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4214 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4254 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4262 |  |
| `habitWeekDone` | 4299 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4310 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4314 |  |
| `deadlineDiff` | 4326 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4341 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4403 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4407 |  |
| `habitPulse` | 4410 |  |
| `habitStateText` | 4436 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4453 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4457 |  |
| `pendingTasks` | 4462 |  |
| `taskRepeatLabel` | 4468 |  |
| `dueText` | 4473 |  |
| `greet` | 4486 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4531 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4536 |  |
| `ring` | 4539 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4565 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4567 |  |
| `searchTextOf` | 4613 |  |
| `searchResults` | 4617 |  |
| `searchHighlight` | 4630 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4648 |  |
| `parseCommand` | 4661 |  |
| `runCommand` | 4722 |  |
| `searchBodyHtml` | 4791 |  |
| `openSearch` | 4831 |  |
| `searchSyncCount` | 4853 |  |
| `searchRerenderBody` | 4869 |  |
| `closeSearch` | 4876 |  |
| `searchLocate` | 4891 |  |
| `searchGo` | 4901 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4954 |  |
| `remindItems` | 4962 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5141 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5299 |  |
| `notifyLogLater` | 5303 |  |
| `notifyLogNorm` | 5309 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5337 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5355 |  |
| `notifyLogUnreadCount` | 5361 |  |
| `notifyLogAtFor` | 5369 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5378 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5393 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5457 |  |
| `notifyLogReadAll` | 5473 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5487 |  |
| `notifyLogDayLabel` | 5505 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5531 | let cfLive 0 |
| `confettiDone` | 5620 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5639 |  |
| `taskFxRun` | 5644 |  |
| `heroNotifyEntryHtml` | 5662 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5677 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5694 |  |
| `notifyCenterHtml` | 5712 |  |
| `notifyCenterRefresh` | 5769 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5775 |  |
| `remindBannerHtml` | 5787 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5806 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5817 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5832 |  |
| `notifyWanted` | 5839 |  |
| `notifyState` | 5844 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5850 |  |
| `notifyMarkSent` | 5857 |  |
| `notifyEnable` | 5865 |  |
| `notifyDisable` | 5887 |  |
| `remindKind` | 5896 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5908 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5914 |  |
| `notifyPing` | 5944 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5981 |  |
| `isStandalone` | 5986 |  |
| `installApp` | 5991 |  |
| `installTipDismissed` | 6004 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6029 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6038 |  |
| `notify` | 6043 |  |
| `startNbar` | 6097 |  |
| `pauseNbar` | 6104 |  |
| `resumeNbar` | 6112 |  |
| `restartNbar` | 6121 |  |
| `removeNbar` | 6133 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6141 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6183 |  |
| `habitCard` | 6325 |  |
| `craveTagModal` | 6515 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6548 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6691 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6705 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6717 |  |
| `isArchived` | 6721 |  |
| `doseTimes` | 6725 |  |
| `humanDuration` | 6737 |  |
| `waterTimesN` | 6747 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6748 |  |
| `waterGoalMl` | 6749 |  |
| `waterMlOf` | 6750 |  |
| `waterLastAt` | 6751 |  |
| `waterDayTimes` | 6753 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6756 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6759 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6762 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6767 |  |
| `moveMonthCount` | 6782 |  |
| `moveLastText` | 6794 |  |
| `moveUsualTime` | 6808 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6821 |  |
| `moveRingHtml` | 6832 |  |
| `moveCardHtml` | 6853 |  |
| `fmtDur` | 6913 |  |
| `habitTotalCount` | 6920 |  |
| `breathWavePath` | 6927 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6942 |  |
| `breathingCard` | 6946 |  |
| `vitalCard` | 7029 |  |
| `medCard` | 7143 |  |
| `medSheetHtml` | 7145 |  |
| `taskRow` | 7147 |  |
| `weekPanel` | 7165 |  |
| `heroWeekPanel` | 7207 |  |
| `railWeekHtml` | 7247 | 右栏：本周概览 |
| `railRemindHtml` | 7280 | 右栏：下一次用药提醒 |
| `viewToday` | 7315 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7529 |  |
| `boardMdText` | 7537 |  |
| `boardMiniCalHtml` | 7541 |  |
| `boardUpcomingHtml` | 7573 |  |
| `taskDetailHtml` | 7615 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7639 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7650 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 7667 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 7716 |  |
| `taskStats` | 7729 |  |
| `taskStatsPanel` | 7742 |  |
| `viewBoard` | 7774 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 7870 |  |
| `quitPanelBody` | 7878 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 7936 |  |
| `monthHabitRowsHtml` | 7986 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 7989 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8037 |  |
| `dayTasks` | 8063 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8077 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8084 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8093 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8095 |  |
| `taskHitsDay` | 8100 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8103 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8107 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8113 |  |
| `cdCycle` | 8117 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8120 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8121 |  |
| `cdColorOf` | 8122 |  |
| `cdCard` | 8126 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8128 |  |
| `viewCountdown` | 8132 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8136 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 8138 |  |
| `cdSyncSwatches` | 8142 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8144 |  |
| `viewCalendar` | 8148 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 8150 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 8183 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 8188 |  |
| `medAdherenceRange` | 8190 |  |
| `medAdherenceMoM` | 8194 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 8196 |  |
| `monthReviewBody` | 8198 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 8210 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 8220 |  |
| `openMonthSummary` | 8222 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 8227 |  |
| `quitPageHead` | 8235 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 8256 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 8286 | let breatheStatRange 7 |
| `breatheGroups` | 8287 |  |
| `breatheCycles` | 8288 |  |
| `breatheHead` | 8290 |  |
| `breatheBenefitsHtml` | 8292 |  |
| `breatheSettingsHtml` | 8294 |  |
| `breatheRangeAgg` | 8297 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 8301 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 8304 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 8306 |  |
| `viewBreathe` | 8308 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 8311 |  |
| `waterBenefitsHtml` | 8313 |  |
| `waterSettingsHtml` | 8315 |  |
| `waterHourBuckets` | 8318 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 8320 |  |
| `waterNotifyHtml` | 8322 |  |
| `viewWater` | 8324 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 8326 |  |
| `moveSports` | 8329 |  |
| `moveRecords` | 8333 |  |
| `moveSportById` | 8340 |  |
| `moveTargetOf` | 8344 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 8350 | 某运动在某天的记录 |
| `moveProgress` | 8358 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 8370 |  |
| `movePendingRec` | 8377 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 8386 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 8394 |  |
| `moveMet` | 8402 | 运动模块整体达标。 |
| `moveFreqText` | 8410 |  |
| `moveHead` | 8423 |  |
| `moveSportRingHtml` | 8434 |  |
| `moveSportCardHtml` | 8444 |  |
| `moveSportsHtml` | 8581 |  |
| `moveRecSummary` | 8594 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 8626 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 8640 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 8653 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 8705 |  |
| `moveStatBounds` | 8712 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 8730 |  |
| `moveStatVolume` | 8734 |  |
| `moveStatMetricVal` | 8737 |  |
| `moveStatDayScore` | 8745 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 8749 |  |
| `moveStatBuckets` | 8817 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 8856 | —— 手写图表 —— |
| `moveStatMiniSvg` | 8887 |  |
| `moveStatBarsHtml` | 8897 |  |
| `moveStatRankHtml` | 8913 |  |
| `moveStatDistHtml` | 8921 |  |
| `moveStatRingHtml` | 8929 |  |
| `moveStatKpiHtml` | 8937 |  |
| `moveStatDeltaHtml` | 8941 |  |
| `moveStatMetrics` | 8950 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 8959 |  |
| `moveNotifyHtml` | 9379 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 9401 |  |
| `statsWaterPanel` | 9414 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 9418 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 9424 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 9430 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 9433 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 9477 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 9530 |  |
| `quitDailySmoke` | 9604 | 汇总派生值（v107） |
| `quitStartAvg` | 9607 |  |
| `quitNowAvg` | 9616 |  |
| `quitWeekAvgs` | 9622 |  |
| `quitSumCardsHtml` | 9638 |  |
| `quitSumPanel` | 9800 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 9808 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 9837 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 9854 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 9906 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 9917 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 9951 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 9999 |  |
| `quitBaselineModal` | 10016 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 10038 |  |
| `quitHoursStrip` | 10062 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 10084 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 10129 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 10151 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 10174 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 10207 |  |
| `packModal` | 10264 |  |
| `savePackForm` | 10283 |  |
| `backfillModal` | 10322 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 10346 |  |
| `packCfModal` | 10378 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 10392 |  |
| `algoModal` | 10412 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 10420 |  |
| `money` | 10457 |  |
| `moneyNum` | 10461 |  |
| `moneyList` | 10462 |  |
| `moneyTypeLabel` | 10466 |  |
| `moneyStrategyLabel` | 10470 |  |
| `moneyLive` | 10475 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 10481 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 10498 |  |
| `ymNow` | 10509 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 10510 |  |
| `ymLabel` | 10511 |  |
| `ymShort` | 10513 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 10518 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 10535 |  |
| `moneyOrder` | 10609 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 10636 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 10739 |  |
| `subTabsHtml` | 10743 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 10762 |  |
| `moneyFmt` | 10766 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 10768 |  |
| `moneyOverviewView` | 10770 |  |
| `moneyDebtsView` | 10772 |  |
| `moneyDebtsSummaryHtml` | 10776 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 10785 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 10788 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 10791 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 10794 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 10803 |  |
| `moneyCats` | 10804 |  |
| `moneySum` | 10805 |  |
| `moneyBudgetSplit` | 10806 |  |
| `moneyDailySpentThisMonth` | 10809 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 10810 |  |
| `moneyBudgetView` | 10812 |  |
| `moneyIncomeModal` | 10814 |  |
| `saveMoneyIncome` | 10816 |  |
| `moneyCatModal` | 10818 |  |
| `saveMoneyCat` | 10820 |  |
| `moneySpendModal` | 10822 |  |
| `saveMoneySpend` | 10824 |  |
| `moneyLogView` | 10826 |  |
| `moneySnowModal` | 10828 |  |
| `saveMoneySnow` | 10830 |  |
| `moneyLogModal` | 10832 |  |
| `saveMoneyLog` | 10834 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 10843 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 10848 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 10850 |  |
| `moneyToolsView` | 10852 |  |
| `moneyIntroModal` | 10857 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 10859 |  |
| `moneyDebtModal` | 10861 |  |
| `saveMoneyDebt` | 10863 |  |
| `viewStats` | 10889 |  |
| `statsSegHtml` | 10892 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 10935 |  |
| `bmiCategory` | 10942 |  |
| `weightRecords` | 10951 |  |
| `weightForDate` | 10959 |  |
| `weightInRange` | 10964 |  |
| `weightRangeSwitchHtml` | 10970 |  |
| `weightLineChart` | 10973 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 10975 |  |
| `weightSummaryHtml` | 10977 |  |
| `weightFatPanel` | 10981 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 10983 |  |
| `weightStatsPanel` | 10988 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 10995 |  |
| `habitManageRows` | 11004 |  |
| `archivedHabitRows` | 11064 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 11078 |  |
| `medMealRank` | 11080 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 11081 |  |
| `medShortName` | 11083 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 11086 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 11088 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 11109 |  |
| `isPeriodic` | 11150 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 11158 |  |
| `notifyPlanOf` | 11188 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 11215 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 11225 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 11229 |  |
| `schedWdTagRefresh` | 11234 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 11253 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 11270 |  |
| `schedDueRaw` | 11282 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 11294 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 11306 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 11316 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 11325 |  |
| `habitDueOn` | 11339 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 11358 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 11371 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 11450 |  |
| `viewWeight` | 11468 |  |
| `essayAll` | 11494 |  |
| `essayList` | 11500 |  |
| `essayExcerpt` | 11505 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 11524 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 11528 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 11531 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 11532 |  |
| `mdList` | 11535 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 11539 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 11543 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 11547 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 11549 |  |
| `viewEssays` | 11551 |  |
| `morePagesSheet` | 11597 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 11634 |  |
| `installTipHtml` | 11657 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 11677 |  |
| `icsLoad` | 11682 |  |
| `icsReset` | 11699 |  |
| `icsCopy` | 11723 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 11750 |  |
| `pushLoad` | 11756 |  |
| `pushHookInput` | 11779 |  |
| `pushSave` | 11788 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 11814 |  |
| `pushBoxHtml` | 11832 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 11926 |  |
| `saveModuleNotifyChannels` | 11935 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 11945 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 11952 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 11976 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 12002 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 12009 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 12030 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 12036 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 12051 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 12089 |  |
| `notifyGuardChannelsIn` | 12108 |  |
| `notifyWatchChannelGuards` | 12150 |  |
| `notifyItemsUsingChannel` | 12169 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 12191 |  |
| `mailStateText` | 12196 |  |
| `mailLoad` | 12203 |  |
| `mailValues` | 12221 |  |
| `mailCheck` | 12233 |  |
| `mailSave` | 12246 |  |
| `mailTest` | 12263 |  |
| `siteMailLoad` | 12295 |  |
| `siteMailPanelHtml` | 12309 |  |
| `siteMailSave` | 12361 |  |
| `siteMailTest` | 12384 |  |
| `mailPanelHtml` | 12395 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 12467 |  |
| `installBoxHtml` | 12475 |  |
| `remindPanelHtml` | 12492 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 12536 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 12556 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 12566 |  |
| `noticePanelHtml` | 12585 |  |
| `viewModules` | 12618 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 12656 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 12698 |  |
| `notifyRouteLoad` | 12704 |  |
| `notifyHistoryLoad` | 12744 |  |
| `renderNotifyHistory` | 12759 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 12773 |  |
| `notifyHistoryHtml` | 12832 |  |
| `notifyRoutePanel` | 12860 |  |
| `notifyRouteGlobalHtml` | 12865 |  |
| `notifyBoardOn` | 12894 |  |
| `notifyChannelAllOn` | 12901 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 12911 |  |
| `notifyRouteTplUserBodyHtml` | 12972 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 13063 |  |
| `notifyTplVars` | 13092 |  |
| `notifyTplApply` | 13168 |  |
| `notifyColorHex` | 13175 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 13183 |  |
| `notifyMailCardHtml` | 13198 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 13220 |  |
| `notifyInQuietNow` | 13256 |  |
| `notifyRowChannels` | 13271 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 13285 |  |
| `notifyLocalKind` | 13334 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 13346 |  |
| `notifyPlanFiltered` | 13400 |  |
| `notifyPriClass` | 13423 |  |
| `notifyCardChanRow` | 13428 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 13449 |  |
| `renderNotifyPlanList` | 13487 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 13513 |  |
| `siteTplHtmlBody` | 13521 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 13545 |  |
| `notifySiteTplPreviewHtml` | 13596 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 13611 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 13628 |  |
| `notifySiteTplReset` | 13649 |  |
| `notifySiteTplTest` | 13660 |  |
| `notifyRoutePlanHtml` | 13673 |  |
| `viewNotifyRoute` | 13715 |  |
| `notifyRouteSaveCore` | 13744 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 13774 |  |
| `notifyTplSave` | 13779 |  |
| `notifyTplReset` | 13804 |  |
| `notifyTplResetAll` | 13818 |  |
| `notifyRouteRefreshPlan` | 13848 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 13861 |  |
| `saveNoticeForm` | 13925 |  |
| `noticeSendNow` | 13958 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 13974 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 14018 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 14039 |  |
| `normalizeNavOrder` | 14154 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 14170 |  |
| `siteFooter` | 14190 |  |
| `lpPageCard` | 14221 |  |
| `lpNoteCard` | 14229 |  |
| `landingHtml` | 14234 |  |
| `bootSkelHtml` | 14340 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 14366 |  |
| `updateShell` | 14669 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 14723 |  |
| `bindView` | 14830 |  |
| `bindBoardContext` | 14878 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 14897 |  |
| `cnDate` | 14901 |  |
| `archiveTask` | 14905 |  |
| `unarchiveTask` | 14915 |  |
| `archiveModal` | 14926 |  |
| `taskArchViewModal` | 14962 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 15001 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 15014 |  |
| `reorderTask` | 15107 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 15143 |  |
| `openBreathingModal` | 15148 |  |
| `breathingStart` | 15170 |  |
| `modalInputSnapshot` | 15252 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 15262 |  |
| `openModal` | 15273 |  |
| `closeModal` | 15307 |  |
| `bindTaskForm` | 15334 |  |
| `bindHabitForm` | 15362 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 15424 |  |
| `taskSubsHtml` | 15429 |  |
| `taskFoldOpen` | 15441 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 15447 |  |
| `bindTaskSubs` | 15459 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 15521 |  |
| `prioBadgeCls` | 15527 |  |
| `taskDateLabel` | 15531 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 15545 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 15550 |  |
| `taskLogText` | 15556 |  |
| `taskLogItemHtml` | 15568 |  |
| `taskCommentHtml` | 15573 |  |
| `taskTimelineHtml` | 15587 |  |
| `taskTimelineCount` | 15599 |  |
| `refreshTaskTimeline` | 15602 |  |
| `addTaskComment` | 15613 |  |
| `bindTaskTimeline` | 15630 |  |
| `taskLogAdd` | 15678 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 15686 |  |
| `renderTaskDetail` | 15697 |  |
| `bindTaskDetail` | 15781 |  |
| `taskFormSig` | 15816 |  |
| `isTaskDirty` | 15841 |  |
| `tryTaskClose` | 15855 |  |
| `dtpRangeLabel` | 15873 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 15891 |  |
| `dtpRangeRefresh` | 15900 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 15910 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 16010 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 16052 |  |
| `dtpNextHalf` | 16069 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 16077 |  |
| `dtpPanelDateText` | 16082 |  |
| `dtpTimeVal` | 16094 |  |
| `dtpSetTimeVal` | 16095 |  |
| `dtpIsCross` | 16096 |  |
| `dtpSyncEndTime` | 16098 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 16103 |  |
| `bindDtpEl` | 16133 |  |
| `dtpPickDay` | 16202 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 16224 |  |
| `renderDtpTimeList` | 16241 |  |
| `openDtpTl` | 16268 |  |
| `closeDtpTl` | 16276 |  |
| `dtpApplyTimeInput` | 16283 |  |
| `dtpStepTime` | 16301 |  |
| `renderTaskDtp` | 16311 |  |
| `openTaskDtp` | 16363 |  |
| `closeTaskDtp` | 16394 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 16420 | let popOpenedAt 0 |
| `confirmPopOpen` | 16441 |  |
| `openConfirmPop` | 16446 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 16485 |  |
| `dayTipNextDue` | 16498 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 16507 |  |
| `dayTipQuitHtml` | 16588 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 16641 |  |
| `closeDayTip` | 16668 |  |
| `dayTipOpen` | 16675 |  |
| `scheduleDayTipHide` | 16679 |  |
| `closeConfirmPop` | 16702 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 16711 |  |
| `undoReinsert` | 16719 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 16727 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 16755 |  |
| `initSchedForm` | 17067 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 17113 |  |
| `medFormModal` | 17201 |  |
| `bindMedForm` | 17203 |  |
| `profileModal` | 17205 |  |
| `saveBodyProfileForm` | 17207 |  |
| `weightModal` | 17209 |  |
| `bindWeightForm` | 17211 |  |
| `saveWeightForm` | 17213 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 17217 |  |
| `mdApply` | 17220 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 17224 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 17243 |  |
| `saveEssayForm` | 17269 |  |
| `helpModal` | 17307 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 17330 |  |
| `saveTaskForm` | 17334 |  |
| `saveHabitForm` | 17447 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 17604 |  |
| `bindModuleForm` | 17661 |  |
| `saveModuleForm` | 17687 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 17760 |  |
| `bindWaterPage` | 17774 |  |
| `saveWaterSettings` | 17776 |  |
| `saveWaterNotify` | 17778 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 17783 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 17785 |  |
| `saveBreatheSettings` | 17787 |  |
| `saveBreatheNotify` | 17789 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 17800 |  |
| `moveChanState` | 17833 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 17863 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 17902 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 18215 |  |
| `moveSkippedRecs` | 18301 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 18313 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 18325 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 18336 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 18344 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 18474 |  |
| `moveDataFields` | 18698 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 18705 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 18717 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 18732 |  |
| `saveMoveNotify` | 18859 |  |
| `movePushFixed` | 18874 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 18903 |  |
| `moveSkipConfirm` | 18935 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 18951 |  |
| `moveUndoSport` | 18971 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 18992 |  |
| `moveEditRecord` | 19026 |  |
| `moveDelRecord` | 19032 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 19076 |  |
| `repairBackup` | 19079 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 19086 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 19158 |  |
| `download` | 19164 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 19193 |  |
| `icsFold` | 19197 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 19199 |  |
| `icsLocal` | 19204 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 19208 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 19212 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 19214 |  |
| `buildICS` | 19216 |  |
| `quickAddModal` | 19574 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 19597 |  |
| `nextRepeatDate` | 19599 |  |
| `completeRecurringTask` | 19601 |  |
| `uncompleteRecurringTask` | 19635 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 21556 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2826 | 是 |
| `admin-panel` | 1913 | 是 |
| `admin-user-close` | 2887 | 是 |
| `admin-user-email` | 2926 | 是 |
| `admin-user-name-save` | 2913 | 是 |
| `admin-user-password` | 2920 | 是 |
| `admin-user-status` | 2906 | 是 |
| `app-install` | 11666 | 是 |
| `archive-clear` | 14953 | 是 |
| `archive-open` | 7838 | 是 |
| `board-filter-clear` | 7847 | 是 |
| `board-filter-day` | 7561 | 是 |
| `board-focus` | 7586 | 是 |
| `board-quick` | 7802 | 是 |
| `board-tag` | 7805 | 是 |
| `breathing-start` | 7023 | 是 |
| `card-move` | 7373 | 是 |
| `card-sort` | 7477 | 是 |
| `card-sort-reset` | 7476 | 是 |
| `clear-done` | 7837 | 是 |
| `close-modal` | 2329 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2739 | 是 |
| `cloud-login` | 1637 | 是 |
| `cloud-logout` | 1914 | 是 |
| `cloud-register` | 1926 | 是 |
| `cloud-retry` | 1927 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4795 | 是 |
| `crave-backfill` | 6639 | 是 |
| `crave-clear` | 8250 | 是 |
| `crave-clear-day` | 10103 | 是 |
| `crave-del` | 6537 | 是 |
| `crave-resist` | 6361 | 是 |
| `crave-set-s` | 6525 | 是 |
| `crave-set-tag` | 6520 | 是 |
| `crave-smoke` | 6359 | 是 |
| `crave-tag` | 6374 | 是 |
| `crave-undo` | 6379 | 是 |
| `date-shift` | 7449 | 是 |
| `date-today` | 7442 | 是 |
| `day-tip` | 4290 | 是 |
| `day-tip-go` | 16581 | 是 |
| `essay-del` | 11571 | 是 |
| `essay-edit` | 11570 | 是 |
| `essay-md-toggle` | 17262 | 是 |
| `essay-new` | 11585 | 是 |
| `essay-tag-filter` | 11561 | 是 |
| `essay-view` | 11563 | 是 |
| `export-csv` | 12545 | 是 |
| `export-json` | 12543 | 是 |
| `forgot-password` | 2327 | 是 |
| `habit-archive` | 11057 | 是 |
| `habit-dec` | 6281 | 是 |
| `habit-del` | 11058 | 是 |
| `habit-edit` | 11055 | 是 |
| `habit-inc` | 6284 | 是 |
| `habit-new` | 11455 | 是 |
| `habit-no` | 6300 | 是 |
| `habit-ok` | 6303 | 是 |
| `habit-restore` | 11070 | 是 |
| `habit-set` | 6274 | 是 |
| `habit-sort` | 10999 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3201 | 是 |
| `history-preview` | 3166 | 是 |
| `history-restore` | 3167 | 是 |
| `ics-copy` | 12517 | 是 |
| `ics-export` | 12519 | 是 |
| `ics-reset` | 12518 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 11667 | 是 |
| `mail-cancel` | 12454 | 是 |
| `mail-off` | 12455 | 是 |
| `mail-save` | 12453 | 是 |
| `mail-test` | 12270 | 是 |
| `module-edit` | 8249 | 是 |
| `module-toggle` | 12639 | 是 |
| `more-go` | 11608 | 是 |
| `more-open` | 14811 | 是 |
| `move-add-rec` | 8428 | 是 |
| `move-del` | 8576 | 是 |
| `move-do` | 8535 | 是 |
| `move-edit` | 8575 | 是 |
| `move-fill` | 8529 | 是 |
| `move-goto` | 6908 | 是 |
| `move-log` | 8574 | 是 |
| `move-new` | 8429 | 是 |
| `move-rec` | 8552 | 是 |
| `move-skip` | 18643 | 是 |
| `move-skip-ok` | 18946 | 是 |
| `move-stat-metric` | 9083 | 是 |
| `move-stat-mode` | 8988 | 是 |
| `move-stat-range` | 9005 | 是 |
| `move-undo` | 8531 | 是 |
| `nav-reset` | 14011 | 是 |
| `notice-del` | 12599 | 是 |
| `notice-edit` | 12598 | 是 |
| `notice-new` | 12604 | 是 |
| `notice-send` | 12595 | 是 |
| `notice-toggle` | 12596 | 是 |
| `notice-wk` | 13868 | 是 |
| `notify-board-ch` | 12919 | 是 |
| `notify-board-toggle` | 12931 | 是 |
| `notify-channel-master` | 12956 | 是 |
| `notify-global-toggle` | 12879 | 是 |
| `notify-hist-refresh` | 12855 | 是 |
| `notify-item` | 5702 | 是 |
| `notify-more` | 5764 | 是 |
| `notify-off` | 12504 | 是 |
| `notify-on` | 12505 | 是 |
| `notify-plan-clear` | 13709 | 是 |
| `notify-plan-item` | 13468 | 是 |
| `notify-plan-refresh` | 13710 | 是 |
| `notify-quiet-toggle` | 12946 | 是 |
| `notify-readall` | 5759 | 是 |
| `notify-site-mailmode` | 13575 | 是 |
| `notify-site-reset` | 13586 | 是 |
| `notify-site-save` | 13584 | 是 |
| `notify-site-scene` | 13558 | 是 |
| `notify-site-test` | 13585 | 是 |
| `notify-site-var` | 13570 | 是 |
| `notify-tpl-insert` | 13039 | 是 |
| `notify-tpl-mailmode` | 13045 | 是 |
| `notify-tpl-reset` | 13055 | 是 |
| `notify-tpl-reset-all` | 13056 | 是 |
| `notify-tpl-save` | 13054 | 是 |
| `notify-tpl-scene` | 12982 | 是 |
| `notify-tpl-tab` | 13077 | 是 |
| `pack-cf-edit` | 6648 | 是 |
| `pack-cf-ok` | 6647 | 是 |
| `pack-del` | 10243 | 是 |
| `pack-edit` | 10242 | 是 |
| `pack-fold` | 10251 | 是 |
| `pack-more` | 10256 | 是 |
| `pack-new` | 8251 | 是 |
| `pack-open` | 3633 | 是 |
| `pack-stat-dim` | 10179 | 是 |
| `pick-week-day` | 7187 | 是 |
| `profile-save` | 2725 | 是 |
| `push-cancel` | 11868 | 是 |
| `push-edit` | 11869 | 是 |
| `push-off` | 11871 | 是 |
| `push-refresh` | 11872 | 是 |
| `push-save` | 11867 | 是 |
| `push-test` | 11870 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6394 | 是 |
| `quit-baseline` | 9978 | 是 |
| `quit-compare-dim` | 9923 | 是 |
| `quit-day-tip` | 9451 | 是 |
| `quit-dec` | 6404 | 是 |
| `quit-mark` | 6410 | 是 |
| `quit-month-shift` | 9460 | 是 |
| `quit-month-today` | 9463 | 是 |
| `quit-tl-toggle` | 9981 | 是 |
| `quit-trend-range` | 9515 | 是 |
| `reg-send-code` | 2470 | 是 |
| `remind-dismiss` | 5801 | 是 |
| `remind-go` | 5800 | 是 |
| `reset` | 12546 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4823 | 是 |
| `set-layout` | 14046 | 是 |
| `set-mode` | 14074 | 是 |
| `set-mood` | 7428 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 12354 | 是 |
| `site-mail-test` | 12355 | 是 |
| `subtab` | 10746 | 是 |
| `sync-dismiss` | 1995 | 是 |
| `task-arch-view` | 14939 | 是 |
| `task-archive` | 7632 | 是 |
| `task-archive-del` | 14941 | 是 |
| `task-cancel` | 15996 | 是 |
| `task-del` | 7696 | 是 |
| `task-done-toggle` | 15771 | 是 |
| `task-edit` | 7161 | 是 |
| `task-md-toggle` | 15938 | 是 |
| `task-move` | 7692 | 是 |
| `task-new` | 7820 | 是 |
| `task-range` | 7758 | 是 |
| `task-restore` | 7694 | 是 |
| `task-toggle` | 7152 | 是 |
| `task-unarchive` | 14940 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7408 | 是 |
| `today-expand` | 7409 | 是 |
