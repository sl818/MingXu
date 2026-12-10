# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 136 |  |
| `switchRowHtml` | 142 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 148 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 185 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 197 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 362 |  |
| `migrateColors` | 434 |  |
| `migratePinned` | 447 |  |
| `migrateStock` | 458 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 486 |  |
| `migrateQuitHabit` | 526 |  |
| `ensureBreathingHabit` | 537 |  |
| `normalizeBodyProfile` | 582 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 593 |  |
| `normalizeWeightRecord` | 598 |  |
| `normalizeEssayTags` | 624 |  |
| `normalizeEssayRecord` | 634 |  |
| `isPlainObject` | 652 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 662 |  |
| `moduleKeyOf` | 665 |  |
| `breatheDefaultTimes` | 674 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 683 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 685 |  |
| `seedModules` | 727 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 787 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 915 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 975 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1084 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1109 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1122 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1145 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1156 |  |
| `normalizeChecks` | 1173 |  |
| `normalizeSkips` | 1196 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1213 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1240 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1266 |  |
| `ensureStateMaps` | 1275 |  |
| `migrateQuitCravings` | 1305 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1343 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1357 |  |
| `normalizeNotices` | 1373 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1419 |  |
| `cdCatName` | 1423 |  |
| `cdColorOk` | 1428 |  |
| `normalizeCountdowns` | 1432 |  |
| `normalizeState` | 1479 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1488 |  |
| `loadLegacyState` | 1530 |  |
| `clearLegacyState` | 1540 |  |
| `goHome` | 1642 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1754 |  |
| `persistCloudMeta` | 1760 |  |
| `resetLocalForAccount` | 1773 |  |
| `save` | 1786 |  |
| `cloudOnLocalChange` | 1796 |  |
| `cloudApi` | 1815 |  |
| `cloudFetchMe` | 1855 |  |
| `cloudStatusText` | 1881 |  |
| `cloudPanelHtml` | 1886 |  |
| `updateSyncIndicator` | 1937 |  |
| `cloudRefreshUI` | 1995 |  |
| `cloudApplyRemote` | 2006 |  |
| `cloudSyncFromServer` | 2035 |  |
| `cloudPush` | 2103 |  |
| `mergeMoveModule` | 2182 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2227 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2229 |  |
| `cloudInit` | 2267 |  |
| `regLabel` | 2300 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2307 |  |
| `forgotPasswordModal` | 2332 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2348 |  |
| `passwordResetModal` | 2377 |  |
| `cloudDoReset` | 2394 |  |
| `checkResetToken` | 2427 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2437 |  |
| `registerSendCode` | 2485 |  |
| `cloudDoLogin` | 2519 |  |
| `cloudDoRegister` | 2574 |  |
| `cloudLogout` | 2659 |  |
| `cloudAccountModal` | 2703 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2740 |  |
| `cloudDoChangePassword` | 2765 |  |
| `adminPanelHtml` | 2796 |  |
| `openAdminPanel` | 2848 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2871 |  |
| `adminUserUpdate` | 2942 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2960 |  |
| `adminDoResetPassword` | 2974 |  |
| `adminDoResetEmail` | 2995 |  |
| `adminDoToggleStatus` | 3013 |  |
| `adminSaveSettings` | 3051 |  |
| `flushPendingSave` | 3083 |  |
| `cloudManualSync` | 3102 |  |
| `historyReasonLabel` | 3119 |  |
| `historyDate` | 3123 |  |
| `historyModal` | 3129 |  |
| `loadHistoryList` | 3146 |  |
| `historyPreviewModal` | 3172 |  |
| `restoreHistory` | 3206 |  |
| `cloudMaybePull` | 3231 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3238 |  |
| `isSkipped` | 3244 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3248 |  |
| `setCount` | 3259 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3298 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3304 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3309 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3316 |  |
| `isMultiSlip` | 3324 | 戒除的打卡方式（v79） |
| `quitWord` | 3328 |  |
| `craveCn` | 3330 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3335 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3345 |  |
| `tsDay` | 3349 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3350 |  |
| `dtLocalVal` | 3352 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3353 |  |
| `cravingsOf` | 3359 |  |
| `dayCravings` | 3362 |  |
| `lastSmokeTs` | 3365 |  |
| `quitStartDay` | 3371 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3378 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3386 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3398 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3416 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3424 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3435 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3455 |  |
| `spanOf` | 3484 |  |
| `currentSpan` | 3492 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3498 |  |
| `packUsed` | 3503 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3509 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3516 | 还没轮到的包 库存 |
| `spanOnDay` | 3522 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3532 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3542 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3550 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3576 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3583 |  |
| `packSpanEnd` | 3594 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3597 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3602 |  |
| `packCompareLine` | 3606 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3621 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3642 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3652 |  |
| `addCraving` | 3663 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3732 |  |
| `logHabit` | 3742 |  |
| `logMed` | 3754 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3768 |  |
| `isPrn` | 3771 |  |
| `cnCount` | 3778 |  |
| `mealLabelOf` | 3781 |  |
| `offsetText` | 3785 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3795 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3806 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3819 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3832 |  |
| `medDoseSlots` | 3849 |  |
| `medActiveOn` | 3852 |  |
| `medScheduledFor` | 3859 |  |
| `medScheduledCount` | 3870 |  |
| `doseAt` | 3873 |  |
| `medTakenFor` | 3878 |  |
| `medTakenCount` | 3881 |  |
| `medAllTaken` | 3884 |  |
| `medNextDose` | 3888 |  |
| `hasMedDoses` | 3891 |  |
| `prnKeys` | 3895 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3906 |  |
| `medStockBase` | 3914 |  |
| `medStockUsed` | 3922 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3940 |  |
| `medStockDays` | 3945 |  |
| `medStockLabel` | 3952 |  |
| `medStockBaseLabel` | 3960 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3969 |  |
| `saveStockCheck` | 4007 |  |
| `medCourseLabelOn` | 4034 |  |
| `medCourseLabel` | 4053 |  |
| `takeDose` | 4056 |  |
| `undoDose` | 4068 |  |
| `hasRecords` | 4079 |  |
| `met` | 4092 |  |
| `activeHabits` | 4122 |  |
| `assessmentHabits` | 4133 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4144 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4153 |  |
| `rateOver` | 4159 |  |
| `statsRangeDays` | 4171 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4192 |  |
| `overallStreak` | 4197 |  |
| `habitStreak` | 4203 |  |
| `shiftDay` | 4213 |  |
| `streakOn` | 4216 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4259 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4296 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4306 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4346 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4354 |  |
| `habitWeekDone` | 4391 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4402 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4406 |  |
| `deadlineDiff` | 4418 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4433 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4495 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4499 |  |
| `habitPulse` | 4502 |  |
| `habitStateText` | 4528 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4545 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4549 |  |
| `pendingTasks` | 4554 |  |
| `taskRepeatLabel` | 4560 |  |
| `dueText` | 4565 |  |
| `greet` | 4578 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4623 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4628 |  |
| `ring` | 4631 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4657 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4659 |  |
| `searchTextOf` | 4705 |  |
| `searchResults` | 4709 |  |
| `searchHighlight` | 4722 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4740 |  |
| `parseCommand` | 4753 |  |
| `runCommand` | 4814 |  |
| `searchBodyHtml` | 4883 |  |
| `openSearch` | 4923 |  |
| `searchSyncCount` | 4945 |  |
| `searchRerenderBody` | 4961 |  |
| `closeSearch` | 4968 |  |
| `searchLocate` | 4983 |  |
| `searchGo` | 4993 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5046 |  |
| `remindItems` | 5054 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5233 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5391 |  |
| `notifyLogLater` | 5395 |  |
| `notifyLogNorm` | 5401 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5429 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5447 |  |
| `notifyLogUnreadCount` | 5453 |  |
| `notifyLogAtFor` | 5461 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5470 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5485 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5549 |  |
| `notifyLogReadAll` | 5565 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5579 |  |
| `notifyLogDayLabel` | 5597 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5623 | let cfLive 0 |
| `confettiDone` | 5712 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5731 |  |
| `taskFxRun` | 5736 |  |
| `heroNotifyEntryHtml` | 5754 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5769 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5786 |  |
| `notifyCenterHtml` | 5804 |  |
| `notifyCenterRefresh` | 5861 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5867 |  |
| `remindBannerHtml` | 5879 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5898 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5909 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5924 |  |
| `notifyWanted` | 5931 |  |
| `notifyState` | 5936 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5942 |  |
| `notifyMarkSent` | 5949 |  |
| `notifyEnable` | 5957 |  |
| `notifyDisable` | 5979 |  |
| `remindKind` | 5988 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6000 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6006 |  |
| `notifyPing` | 6036 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6073 |  |
| `isStandalone` | 6078 |  |
| `installApp` | 6083 |  |
| `installTipDismissed` | 6096 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6121 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6130 |  |
| `notify` | 6135 |  |
| `startNbar` | 6189 |  |
| `pauseNbar` | 6196 |  |
| `resumeNbar` | 6204 |  |
| `restartNbar` | 6213 |  |
| `removeNbar` | 6225 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6233 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6275 |  |
| `habitCard` | 6417 |  |
| `craveTagModal` | 6607 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6640 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6783 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6797 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6809 |  |
| `isArchived` | 6813 |  |
| `doseTimes` | 6817 |  |
| `humanDuration` | 6829 |  |
| `waterTimesN` | 6839 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6840 |  |
| `waterGoalMl` | 6841 |  |
| `waterMlOf` | 6842 |  |
| `waterLastAt` | 6843 |  |
| `waterDayTimes` | 6845 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6848 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6851 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6854 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6859 |  |
| `moveMonthCount` | 6874 |  |
| `moveLastText` | 6886 |  |
| `moveUsualTime` | 6900 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6913 |  |
| `moveRingHtml` | 6924 |  |
| `moveCardHtml` | 6945 |  |
| `fmtDur` | 7005 |  |
| `habitTotalCount` | 7012 |  |
| `breathWavePath` | 7019 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7034 |  |
| `breathingCard` | 7038 |  |
| `vitalCard` | 7121 |  |
| `medCard` | 7235 |  |
| `medSheetHtml` | 7389 |  |
| `taskRow` | 7480 |  |
| `weekPanel` | 7498 |  |
| `heroWeekPanel` | 7540 |  |
| `railWeekHtml` | 7580 | 右栏：本周概览 |
| `railRemindHtml` | 7613 | 右栏：下一次用药提醒 |
| `viewToday` | 7648 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7862 |  |
| `boardMdText` | 7870 |  |
| `boardMiniCalHtml` | 7874 |  |
| `boardUpcomingHtml` | 7906 |  |
| `taskDetailHtml` | 7948 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7972 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7983 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8000 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8049 |  |
| `taskStats` | 8062 |  |
| `taskStatsPanel` | 8075 |  |
| `viewBoard` | 8107 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8203 |  |
| `quitPanelBody` | 8253 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8311 |  |
| `monthHabitRowsHtml` | 8361 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8385 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8433 |  |
| `dayTasks` | 8459 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8473 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8483 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8500 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8502 |  |
| `taskHitsDay` | 8507 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8510 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8594 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8605 |  |
| `cdCycle` | 8609 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8626 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8627 |  |
| `cdColorOf` | 8632 |  |
| `cdCard` | 8638 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8676 |  |
| `viewCountdown` | 8684 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8734 |  |
| `saveCountdownForm` | 8821 |  |
| `cdSyncSwatches` | 8888 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8902 |  |
| `viewCalendar` | 9029 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 9042 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 9177 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 9242 |  |
| `medAdherenceRange` | 9257 |  |
| `medAdherenceMoM` | 9269 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 9285 |  |
| `monthReviewBody` | 9336 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 9371 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 9381 |  |
| `openMonthSummary` | 9500 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 9583 |  |
| `quitPageHead` | 9591 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9612 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9642 | let breatheStatRange 7 |
| `breatheGroups` | 9643 |  |
| `breatheCycles` | 9644 |  |
| `breatheHead` | 9646 |  |
| `breatheBenefitsHtml` | 9648 |  |
| `breatheSettingsHtml` | 9650 |  |
| `breatheRangeAgg` | 9653 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9657 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 9660 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 9662 |  |
| `viewBreathe` | 9664 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 9667 |  |
| `waterBenefitsHtml` | 9669 |  |
| `waterSettingsHtml` | 9671 |  |
| `waterHourBuckets` | 9674 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 9676 |  |
| `waterNotifyHtml` | 9678 |  |
| `viewWater` | 9680 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 9682 |  |
| `moveSports` | 9685 |  |
| `moveRecords` | 9689 |  |
| `moveSportById` | 9696 |  |
| `moveTargetOf` | 9700 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 9706 | 某运动在某天的记录 |
| `moveProgress` | 9714 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 9726 |  |
| `movePendingRec` | 9733 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 9742 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 9750 |  |
| `moveMet` | 9758 | 运动模块整体达标。 |
| `moveFreqText` | 9766 |  |
| `moveHead` | 9779 |  |
| `moveSportRingHtml` | 9790 |  |
| `moveSportCardHtml` | 9800 |  |
| `moveSportsHtml` | 9937 |  |
| `moveRecSummary` | 9950 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 9982 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 9996 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 10009 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 10061 |  |
| `moveStatBounds` | 10068 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 10086 |  |
| `moveStatVolume` | 10090 |  |
| `moveStatMetricVal` | 10093 |  |
| `moveStatDayScore` | 10101 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 10105 |  |
| `moveStatBuckets` | 10173 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 10212 | —— 手写图表 —— |
| `moveStatMiniSvg` | 10243 |  |
| `moveStatBarsHtml` | 10253 |  |
| `moveStatRankHtml` | 10269 |  |
| `moveStatDistHtml` | 10277 |  |
| `moveStatRingHtml` | 10285 |  |
| `moveStatKpiHtml` | 10293 |  |
| `moveStatDeltaHtml` | 10297 |  |
| `moveStatMetrics` | 10306 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 10315 |  |
| `moveNotifyHtml` | 10735 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 10757 |  |
| `statsWaterPanel` | 10770 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 10839 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 10865 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 10960 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 10995 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 11039 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 11092 |  |
| `quitDailySmoke` | 11166 | 汇总派生值（v107） |
| `quitStartAvg` | 11169 |  |
| `quitNowAvg` | 11178 |  |
| `quitWeekAvgs` | 11184 |  |
| `quitSumCardsHtml` | 11200 |  |
| `quitSumPanel` | 11362 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 11370 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 11399 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 11416 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 11468 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 11479 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 11513 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 11561 |  |
| `quitBaselineModal` | 11578 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 11600 |  |
| `quitHoursStrip` | 11624 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 11646 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 11691 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 11713 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 11736 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 11769 |  |
| `packModal` | 11826 |  |
| `savePackForm` | 11845 |  |
| `backfillModal` | 11884 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 11908 |  |
| `packCfModal` | 11940 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 11954 |  |
| `algoModal` | 11974 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 12075 |  |
| `money` | 12112 |  |
| `moneyNum` | 12116 |  |
| `moneyList` | 12117 |  |
| `moneyTypeLabel` | 12121 |  |
| `moneyStrategyLabel` | 12125 |  |
| `moneyLive` | 12130 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 12136 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 12153 |  |
| `ymNow` | 12164 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 12165 |  |
| `ymLabel` | 12166 |  |
| `ymShort` | 12168 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 12173 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 12190 |  |
| `moneyOrder` | 12264 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 12291 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 12394 |  |
| `subTabsHtml` | 12398 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 12417 |  |
| `moneyFmt` | 12430 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 12432 |  |
| `moneyOverviewView` | 12447 |  |
| `moneyDebtsView` | 12499 |  |
| `moneyDebtsSummaryHtml` | 12546 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 12578 |  |
| `moneyCustomOrderHtml` | 12629 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 12645 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 12686 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 12722 |  |
| `moneyCats` | 12725 |  |
| `moneySum` | 12729 |  |
| `moneyBudgetSplit` | 12734 |  |
| `moneyDailySpentThisMonth` | 12747 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 12756 |  |
| `moneyBudgetView` | 12771 |  |
| `moneyIncomeModal` | 12889 |  |
| `saveMoneyIncome` | 12905 |  |
| `moneyCatModal` | 12922 |  |
| `saveMoneyCat` | 12946 |  |
| `moneySpendModal` | 12966 |  |
| `saveMoneySpend` | 12991 |  |
| `moneyLogView` | 13014 |  |
| `moneySnowModal` | 13045 |  |
| `saveMoneySnow` | 13063 |  |
| `moneyLogModal` | 13080 |  |
| `saveMoneyLog` | 13105 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 13141 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 13146 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 13159 |  |
| `moneyToolsView` | 13207 |  |
| `moneyIntroModal` | 13314 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 13432 |  |
| `moneyDebtModal` | 13457 |  |
| `saveMoneyDebt` | 13515 |  |
| `viewStats` | 13572 |  |
| `statsSegHtml` | 13904 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 13914 |  |
| `bmiCategory` | 13921 |  |
| `weightRecords` | 13930 |  |
| `weightForDate` | 13938 |  |
| `weightInRange` | 13943 |  |
| `weightRangeSwitchHtml` | 13949 |  |
| `weightLineChart` | 13956 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 14040 |  |
| `weightSummaryHtml` | 14049 |  |
| `weightFatPanel` | 14076 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 14113 |  |
| `weightStatsPanel` | 14137 |  |
| `habitSortHtml` | 14179 |  |
| `habitManageRows` | 14188 |  |
| `archivedHabitRows` | 14248 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 14268 |  |
| `medMealRank` | 14278 |  |
| `medSortFn` | 14282 |  |
| `medShortName` | 14292 |  |
| `medRowHtml` | 14300 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 14380 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 14473 |  |
| `isPeriodic` | 14514 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 14522 |  |
| `notifyPlanOf` | 14552 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 14579 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 14589 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 14593 |  |
| `schedWdTagRefresh` | 14598 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 14617 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 14634 |  |
| `schedDueRaw` | 14646 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 14658 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 14670 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 14680 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 14689 |  |
| `habitDueOn` | 14703 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 14722 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 14735 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 14814 |  |
| `viewWeight` | 14832 |  |
| `essayAll` | 14923 |  |
| `essayList` | 14929 |  |
| `essayExcerpt` | 14934 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 14953 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 14957 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 14960 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 14961 |  |
| `mdList` | 14964 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 14968 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 14972 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 14976 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 14978 |  |
| `viewEssays` | 14980 |  |
| `morePagesSheet` | 15026 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 15063 |  |
| `installTipHtml` | 15086 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 15106 |  |
| `icsLoad` | 15111 |  |
| `icsReset` | 15128 |  |
| `icsCopy` | 15152 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 15179 |  |
| `pushLoad` | 15185 |  |
| `pushHookInput` | 15208 |  |
| `pushSave` | 15217 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 15243 |  |
| `pushBoxHtml` | 15261 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 15355 |  |
| `saveModuleNotifyChannels` | 15364 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 15374 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 15381 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 15405 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 15431 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 15438 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 15459 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 15465 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 15480 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 15518 |  |
| `notifyGuardChannelsIn` | 15537 |  |
| `notifyWatchChannelGuards` | 15579 |  |
| `notifyItemsUsingChannel` | 15598 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 15620 |  |
| `mailStateText` | 15625 |  |
| `mailLoad` | 15632 |  |
| `mailValues` | 15650 |  |
| `mailCheck` | 15662 |  |
| `mailSave` | 15675 |  |
| `mailTest` | 15692 |  |
| `siteMailLoad` | 15724 |  |
| `siteMailPanelHtml` | 15738 |  |
| `siteMailSave` | 15790 |  |
| `siteMailTest` | 15813 |  |
| `mailPanelHtml` | 15824 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 15896 |  |
| `installBoxHtml` | 15904 |  |
| `remindPanelHtml` | 15921 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 15965 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 15985 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 15995 |  |
| `noticePanelHtml` | 16014 |  |
| `viewModules` | 16047 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 16085 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 16127 |  |
| `notifyRouteLoad` | 16133 |  |
| `notifyHistoryLoad` | 16173 |  |
| `renderNotifyHistory` | 16188 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 16202 |  |
| `notifyHistoryHtml` | 16261 |  |
| `notifyRoutePanel` | 16289 |  |
| `notifyRouteGlobalHtml` | 16294 |  |
| `notifyBoardOn` | 16323 |  |
| `notifyChannelAllOn` | 16330 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 16340 |  |
| `notifyRouteTplUserBodyHtml` | 16401 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 16492 |  |
| `notifyTplVars` | 16521 |  |
| `notifyTplApply` | 16597 |  |
| `notifyColorHex` | 16604 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 16612 |  |
| `notifyMailCardHtml` | 16627 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 16649 |  |
| `notifyInQuietNow` | 16685 |  |
| `notifyRowChannels` | 16700 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 16714 |  |
| `notifyLocalKind` | 16763 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 16775 |  |
| `notifyPlanFiltered` | 16829 |  |
| `notifyPriClass` | 16852 |  |
| `notifyCardChanRow` | 16857 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 16878 |  |
| `renderNotifyPlanList` | 16916 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 16942 |  |
| `siteTplHtmlBody` | 16950 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 16974 |  |
| `notifySiteTplPreviewHtml` | 17025 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 17040 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 17057 |  |
| `notifySiteTplReset` | 17078 |  |
| `notifySiteTplTest` | 17089 |  |
| `notifyRoutePlanHtml` | 17102 |  |
| `viewNotifyRoute` | 17144 |  |
| `notifyRouteSaveCore` | 17173 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 17203 |  |
| `notifyTplSave` | 17208 |  |
| `notifyTplReset` | 17233 |  |
| `notifyTplResetAll` | 17247 |  |
| `notifyRouteRefreshPlan` | 17277 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 17290 |  |
| `saveNoticeForm` | 17354 |  |
| `noticeSendNow` | 17387 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 17403 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 17447 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 17468 |  |
| `normalizeNavOrder` | 17583 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 17599 |  |
| `siteFooter` | 17619 |  |
| `lpPageCard` | 17650 |  |
| `lpNoteCard` | 17658 |  |
| `landingHtml` | 17663 |  |
| `bootSkelHtml` | 17769 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 17795 |  |
| `updateShell` | 18098 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 18152 |  |
| `bindView` | 18259 |  |
| `bindBoardContext` | 18307 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 18326 |  |
| `cnDate` | 18330 |  |
| `archiveTask` | 18334 |  |
| `unarchiveTask` | 18344 |  |
| `archiveModal` | 18355 |  |
| `taskArchViewModal` | 18391 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 18430 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 18443 |  |
| `reorderTask` | 18536 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 18572 |  |
| `openBreathingModal` | 18577 |  |
| `breathingStart` | 18599 |  |
| `modalInputSnapshot` | 18681 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 18691 |  |
| `openModal` | 18702 |  |
| `closeModal` | 18736 |  |
| `bindTaskForm` | 18763 |  |
| `bindHabitForm` | 18791 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 18853 |  |
| `taskSubsHtml` | 18858 |  |
| `taskFoldOpen` | 18870 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 18876 |  |
| `bindTaskSubs` | 18888 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 18950 |  |
| `prioBadgeCls` | 18956 |  |
| `taskDateLabel` | 18960 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 18974 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 18979 |  |
| `taskLogText` | 18985 |  |
| `taskLogItemHtml` | 18997 |  |
| `taskCommentHtml` | 19002 |  |
| `taskTimelineHtml` | 19016 |  |
| `taskTimelineCount` | 19028 |  |
| `refreshTaskTimeline` | 19031 |  |
| `addTaskComment` | 19042 |  |
| `bindTaskTimeline` | 19059 |  |
| `taskLogAdd` | 19107 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 19115 |  |
| `renderTaskDetail` | 19126 |  |
| `bindTaskDetail` | 19210 |  |
| `taskFormSig` | 19245 |  |
| `isTaskDirty` | 19270 |  |
| `tryTaskClose` | 19284 |  |
| `dtpRangeLabel` | 19302 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 19320 |  |
| `dtpRangeRefresh` | 19329 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 19339 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 19439 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 19481 |  |
| `dtpNextHalf` | 19498 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 19506 |  |
| `dtpPanelDateText` | 19511 |  |
| `dtpTimeVal` | 19523 |  |
| `dtpSetTimeVal` | 19524 |  |
| `dtpIsCross` | 19525 |  |
| `dtpSyncEndTime` | 19527 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 19532 |  |
| `bindDtpEl` | 19562 |  |
| `dtpPickDay` | 19631 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 19653 |  |
| `renderDtpTimeList` | 19670 |  |
| `openDtpTl` | 19697 |  |
| `closeDtpTl` | 19705 |  |
| `dtpApplyTimeInput` | 19712 |  |
| `dtpStepTime` | 19730 |  |
| `renderTaskDtp` | 19740 |  |
| `openTaskDtp` | 19792 |  |
| `closeTaskDtp` | 19823 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 19849 | let popOpenedAt 0 |
| `confirmPopOpen` | 19870 |  |
| `openConfirmPop` | 19875 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 19914 |  |
| `dayTipNextDue` | 19927 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 19936 |  |
| `dayTipQuitHtml` | 20017 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 20070 |  |
| `closeDayTip` | 20097 |  |
| `dayTipOpen` | 20104 |  |
| `scheduleDayTipHide` | 20108 |  |
| `closeConfirmPop` | 20131 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 20140 |  |
| `undoReinsert` | 20148 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 20156 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 20184 |  |
| `initSchedForm` | 20496 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 20542 |  |
| `medFormModal` | 20630 |  |
| `bindMedForm` | 20752 |  |
| `profileModal` | 20818 |  |
| `saveBodyProfileForm` | 20838 |  |
| `weightModal` | 20873 |  |
| `bindWeightForm` | 20908 |  |
| `saveWeightForm` | 20932 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 20976 |  |
| `mdApply` | 20979 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 20983 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 21002 |  |
| `saveEssayForm` | 21028 |  |
| `helpModal` | 21066 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 21089 |  |
| `saveTaskForm` | 21093 |  |
| `saveHabitForm` | 21206 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 21363 |  |
| `bindModuleForm` | 21420 |  |
| `saveModuleForm` | 21446 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 21519 |  |
| `bindWaterPage` | 21533 |  |
| `saveWaterSettings` | 21535 |  |
| `saveWaterNotify` | 21537 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 21542 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 21544 |  |
| `saveBreatheSettings` | 21546 |  |
| `saveBreatheNotify` | 21548 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 21559 |  |
| `moveChanState` | 21592 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 21622 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 21661 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 21974 |  |
| `moveSkippedRecs` | 22060 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 22072 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 22084 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 22095 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 22103 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 22233 |  |
| `moveDataFields` | 22457 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 22464 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 22476 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 22491 |  |
| `saveMoveNotify` | 22618 |  |
| `movePushFixed` | 22633 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 22662 |  |
| `moveSkipConfirm` | 22694 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 22710 |  |
| `moveUndoSport` | 22730 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 22751 |  |
| `moveEditRecord` | 22785 |  |
| `moveDelRecord` | 22791 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 22835 |  |
| `repairBackup` | 22960 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 22967 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 23039 |  |
| `download` | 23045 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 23074 |  |
| `icsFold` | 23078 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 23080 |  |
| `icsLocal` | 23085 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 23089 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 23093 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 23095 |  |
| `buildICS` | 23097 |  |
| `quickAddModal` | 23455 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 23478 |  |
| `nextRepeatDate` | 23488 |  |
| `completeRecurringTask` | 23490 |  |
| `uncompleteRecurringTask` | 23524 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 25445 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2822 | 是 |
| `admin-panel` | 1909 | 是 |
| `admin-user-close` | 2883 | 是 |
| `admin-user-email` | 2922 | 是 |
| `admin-user-name-save` | 2909 | 是 |
| `admin-user-password` | 2916 | 是 |
| `admin-user-status` | 2902 | 是 |
| `algo-open` | 13832 | 是 |
| `app-install` | 15095 | 是 |
| `archive-clear` | 18382 | 是 |
| `archive-open` | 8171 | 是 |
| `board-filter-clear` | 8180 | 是 |
| `board-filter-day` | 7894 | 是 |
| `board-focus` | 7919 | 是 |
| `board-quick` | 8135 | 是 |
| `board-tag` | 8138 | 是 |
| `breathe-goto` | 10849 | 是 |
| `breathing-start` | 7115 | 是 |
| `cal-mode` | 8596 | 是 |
| `cal-today` | 9145 | 是 |
| `card-move` | 7706 | 是 |
| `card-sort` | 7810 | 是 |
| `card-sort-reset` | 7809 | 是 |
| `cd-cat` | 8751 | 是 |
| `cd-del` | 8670 | 是 |
| `cd-edit` | 8668 | 是 |
| `cd-new` | 8710 | 是 |
| `cd-pin` | 8664 | 是 |
| `cd-rd` | 8742 | 是 |
| `cd-rep` | 8756 | 是 |
| `cd-swatch` | 8760 | 是 |
| `cd-toggle` | 8666 | 是 |
| `clear-done` | 8170 | 是 |
| `close-modal` | 2325 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2735 | 是 |
| `cloud-login` | 1633 | 是 |
| `cloud-logout` | 1910 | 是 |
| `cloud-register` | 1922 | 是 |
| `cloud-retry` | 1923 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4887 | 是 |
| `crave-backfill` | 6731 | 是 |
| `crave-clear` | 9606 | 是 |
| `crave-clear-day` | 11665 | 是 |
| `crave-del` | 6629 | 是 |
| `crave-resist` | 6453 | 是 |
| `crave-set-s` | 6617 | 是 |
| `crave-set-tag` | 6612 | 是 |
| `crave-smoke` | 6451 | 是 |
| `crave-tag` | 6466 | 是 |
| `crave-undo` | 6471 | 是 |
| `date-shift` | 7782 | 是 |
| `date-today` | 7775 | 是 |
| `day-tip` | 4382 | 是 |
| `day-tip-go` | 20010 | 是 |
| `essay-del` | 15000 | 是 |
| `essay-edit` | 14999 | 是 |
| `essay-md-toggle` | 21021 | 是 |
| `essay-new` | 15014 | 是 |
| `essay-tag-filter` | 14990 | 是 |
| `essay-view` | 14992 | 是 |
| `export-csv` | 15974 | 是 |
| `export-json` | 15972 | 是 |
| `forgot-password` | 2323 | 是 |
| `habit-archive` | 14241 | 是 |
| `habit-dec` | 6373 | 是 |
| `habit-del` | 14242 | 是 |
| `habit-edit` | 14239 | 是 |
| `habit-inc` | 6376 | 是 |
| `habit-new` | 14819 | 是 |
| `habit-no` | 6392 | 是 |
| `habit-ok` | 6395 | 是 |
| `habit-restore` | 14254 | 是 |
| `habit-set` | 6366 | 是 |
| `habit-sort` | 14183 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3197 | 是 |
| `history-preview` | 3162 | 是 |
| `history-restore` | 3163 | 是 |
| `ics-copy` | 15946 | 是 |
| `ics-export` | 15948 | 是 |
| `ics-reset` | 15947 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 15096 | 是 |
| `mail-cancel` | 15883 | 是 |
| `mail-off` | 15884 | 是 |
| `mail-save` | 15882 | 是 |
| `mail-test` | 15699 | 是 |
| `med-card-next` | 7351 | 是 |
| `med-card-pick` | 7338 | 是 |
| `med-card-prev` | 7343 | 是 |
| `med-del` | 14374 | 是 |
| `med-edit` | 14370 | 是 |
| `med-new` | 7286 | 是 |
| `med-next` | 7275 | 是 |
| `med-open` | 7279 | 是 |
| `med-prn` | 7461 | 是 |
| `med-prn-undo` | 7462 | 是 |
| `med-toggle` | 14371 | 是 |
| `module-edit` | 9605 | 是 |
| `module-toggle` | 16068 | 是 |
| `money-cat-del` | 12846 | 是 |
| `money-cat-new` | 13446 | 是 |
| `money-debt-del` | 12530 | 是 |
| `money-debt-edit` | 12529 | 是 |
| `money-debt-new` | 12452 | 是 |
| `money-extra-save` | 12601 | 是 |
| `money-income-del` | 12829 | 是 |
| `money-income-new` | 13445 | 是 |
| `money-intro` | 13444 | 是 |
| `money-loan-calc` | 13258 | 是 |
| `money-log-new` | 13021 | 是 |
| `money-log-undo` | 13035 | 是 |
| `money-notify-day` | 13293 | 是 |
| `money-notify-save` | 13299 | 是 |
| `money-notify-toggle` | 13287 | 是 |
| `money-order-move` | 12634 | 是 |
| `money-plan-toggle` | 12702 | 是 |
| `money-rate-calc` | 13217 | 是 |
| `money-snow-del` | 12619 | 是 |
| `money-snow-new` | 12623 | 是 |
| `money-spend-del` | 12877 | 是 |
| `money-spend-new` | 13447 | 是 |
| `money-spend-ym` | 12867 | 是 |
| `money-strategy` | 12589 | 是 |
| `month-shift` | 9142 | 是 |
| `month-summary` | 9357 | 是 |
| `more-go` | 15037 | 是 |
| `more-open` | 18240 | 是 |
| `move-add-rec` | 9784 | 是 |
| `move-del` | 9932 | 是 |
| `move-do` | 9891 | 是 |
| `move-edit` | 9931 | 是 |
| `move-fill` | 9885 | 是 |
| `move-goto` | 7000 | 是 |
| `move-log` | 9930 | 是 |
| `move-new` | 9785 | 是 |
| `move-rec` | 9908 | 是 |
| `move-skip` | 22402 | 是 |
| `move-skip-ok` | 22705 | 是 |
| `move-stat-metric` | 10439 | 是 |
| `move-stat-mode` | 10344 | 是 |
| `move-stat-range` | 10361 | 是 |
| `move-undo` | 9887 | 是 |
| `nav-reset` | 17440 | 是 |
| `notice-del` | 16028 | 是 |
| `notice-edit` | 16027 | 是 |
| `notice-new` | 16033 | 是 |
| `notice-send` | 16024 | 是 |
| `notice-toggle` | 16025 | 是 |
| `notice-wk` | 17297 | 是 |
| `notify-board-ch` | 16348 | 是 |
| `notify-board-toggle` | 16360 | 是 |
| `notify-channel-master` | 16385 | 是 |
| `notify-global-toggle` | 16308 | 是 |
| `notify-hist-refresh` | 16284 | 是 |
| `notify-item` | 5794 | 是 |
| `notify-more` | 5856 | 是 |
| `notify-off` | 15933 | 是 |
| `notify-on` | 15934 | 是 |
| `notify-plan-clear` | 17138 | 是 |
| `notify-plan-item` | 16897 | 是 |
| `notify-plan-refresh` | 17139 | 是 |
| `notify-quiet-toggle` | 16375 | 是 |
| `notify-readall` | 5851 | 是 |
| `notify-site-mailmode` | 17004 | 是 |
| `notify-site-reset` | 17015 | 是 |
| `notify-site-save` | 17013 | 是 |
| `notify-site-scene` | 16987 | 是 |
| `notify-site-test` | 17014 | 是 |
| `notify-site-var` | 16999 | 是 |
| `notify-tpl-insert` | 16468 | 是 |
| `notify-tpl-mailmode` | 16474 | 是 |
| `notify-tpl-reset` | 16484 | 是 |
| `notify-tpl-reset-all` | 16485 | 是 |
| `notify-tpl-save` | 16483 | 是 |
| `notify-tpl-scene` | 16411 | 是 |
| `notify-tpl-tab` | 16506 | 是 |
| `pack-cf-edit` | 6740 | 是 |
| `pack-cf-ok` | 6739 | 是 |
| `pack-del` | 11805 | 是 |
| `pack-edit` | 11804 | 是 |
| `pack-fold` | 11813 | 是 |
| `pack-more` | 11818 | 是 |
| `pack-new` | 9607 | 是 |
| `pack-open` | 3629 | 是 |
| `pack-stat-dim` | 11741 | 是 |
| `pick-day` | 9106 | 是 |
| `pick-week-day` | 7520 | 是 |
| `print-summary` | 9573 | 是 |
| `profile-edit` | 14846 | 是 |
| `profile-save` | 2721 | 是 |
| `push-cancel` | 15297 | 是 |
| `push-edit` | 15298 | 是 |
| `push-off` | 15300 | 是 |
| `push-refresh` | 15301 | 是 |
| `push-save` | 15296 | 是 |
| `push-test` | 15299 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6486 | 是 |
| `quit-baseline` | 11540 | 是 |
| `quit-compare-dim` | 11485 | 是 |
| `quit-day-tip` | 11013 | 是 |
| `quit-dec` | 6496 | 是 |
| `quit-mark` | 6502 | 是 |
| `quit-month-shift` | 11022 | 是 |
| `quit-month-today` | 11025 | 是 |
| `quit-tl-toggle` | 11543 | 是 |
| `quit-trend-range` | 11077 | 是 |
| `reg-send-code` | 2466 | 是 |
| `remind-dismiss` | 5893 | 是 |
| `remind-go` | 5892 | 是 |
| `reset` | 15975 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4915 | 是 |
| `set-layout` | 17475 | 是 |
| `set-mode` | 17503 | 是 |
| `set-mood` | 7761 | 是 |
| `set-stats-range` | 13836 | 是 |
| `set-weight-range` | 13951 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 15783 | 是 |
| `site-mail-test` | 15784 | 是 |
| `stats-log-toggle` | 13796 | 是 |
| `stats-quit-fold` | 13890 | 是 |
| `stats-weight-range` | 14147 | 是 |
| `stock-check` | 14445 | 是 |
| `stock-check-save` | 4000 | 是 |
| `subtab` | 12401 | 是 |
| `sync-dismiss` | 1991 | 是 |
| `task-arch-view` | 18368 | 是 |
| `task-archive` | 7965 | 是 |
| `task-archive-del` | 18370 | 是 |
| `task-cancel` | 19425 | 是 |
| `task-del` | 8029 | 是 |
| `task-done-toggle` | 19200 | 是 |
| `task-edit` | 7494 | 是 |
| `task-md-toggle` | 19367 | 是 |
| `task-move` | 8025 | 是 |
| `task-new` | 8153 | 是 |
| `task-range` | 8091 | 是 |
| `task-restore` | 8027 | 是 |
| `task-toggle` | 7485 | 是 |
| `task-unarchive` | 18369 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7741 | 是 |
| `today-expand` | 7742 | 是 |
| `water-goto` | 10806 | 是 |
| `week-shift` | 8996 | 是 |
| `week-today` | 8999 | 是 |
| `weight-del` | 14874 | 是 |
| `weight-edit` | 14873 | 是 |
| `weight-new` | 14880 | 是 |
| `wk-open` | 8951 | 是 |
