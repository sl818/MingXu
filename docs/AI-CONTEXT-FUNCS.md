# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 137 |  |
| `switchRowHtml` | 143 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 149 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 186 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 198 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 363 |  |
| `migrateColors` | 435 |  |
| `migratePinned` | 448 |  |
| `migrateStock` | 459 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 487 |  |
| `migrateQuitHabit` | 527 |  |
| `ensureBreathingHabit` | 538 |  |
| `normalizeBodyProfile` | 583 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 594 |  |
| `normalizeWeightRecord` | 599 |  |
| `normalizeEssayTags` | 625 |  |
| `normalizeEssayRecord` | 635 |  |
| `isPlainObject` | 653 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 663 |  |
| `moduleKeyOf` | 666 |  |
| `breatheDefaultTimes` | 675 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 684 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 686 |  |
| `seedModules` | 728 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 788 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 916 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 976 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1085 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1110 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1123 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1146 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1157 |  |
| `normalizeChecks` | 1174 |  |
| `normalizeSkips` | 1197 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1214 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1241 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1267 |  |
| `ensureStateMaps` | 1276 |  |
| `migrateQuitCravings` | 1306 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1344 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1358 |  |
| `normalizeNotices` | 1374 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1420 |  |
| `cdCatName` | 1424 |  |
| `cdColorOk` | 1429 |  |
| `normalizeCountdowns` | 1433 |  |
| `normalizeState` | 1480 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1489 |  |
| `loadLegacyState` | 1531 |  |
| `clearLegacyState` | 1541 |  |
| `goHome` | 1643 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1755 |  |
| `persistCloudMeta` | 1761 |  |
| `resetLocalForAccount` | 1774 |  |
| `save` | 1787 |  |
| `cloudOnLocalChange` | 1797 |  |
| `cloudApi` | 1816 |  |
| `cloudFetchMe` | 1856 |  |
| `cloudStatusText` | 1882 |  |
| `cloudPanelHtml` | 1887 |  |
| `updateSyncIndicator` | 1938 |  |
| `cloudRefreshUI` | 1996 |  |
| `cloudApplyRemote` | 2007 |  |
| `cloudSyncFromServer` | 2036 |  |
| `cloudPush` | 2104 |  |
| `mergeMoveModule` | 2183 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2228 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2230 |  |
| `cloudInit` | 2268 |  |
| `regLabel` | 2301 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2308 |  |
| `forgotPasswordModal` | 2333 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2349 |  |
| `passwordResetModal` | 2378 |  |
| `cloudDoReset` | 2395 |  |
| `checkResetToken` | 2428 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2438 |  |
| `registerSendCode` | 2486 |  |
| `cloudDoLogin` | 2520 |  |
| `cloudDoRegister` | 2575 |  |
| `cloudLogout` | 2660 |  |
| `cloudAccountModal` | 2704 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2741 |  |
| `cloudDoChangePassword` | 2766 |  |
| `adminPanelHtml` | 2797 |  |
| `openAdminPanel` | 2849 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2872 |  |
| `adminUserUpdate` | 2943 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2961 |  |
| `adminDoResetPassword` | 2975 |  |
| `adminDoResetEmail` | 2996 |  |
| `adminDoToggleStatus` | 3014 |  |
| `adminSaveSettings` | 3052 |  |
| `flushPendingSave` | 3084 |  |
| `cloudManualSync` | 3103 |  |
| `historyReasonLabel` | 3120 |  |
| `historyDate` | 3124 |  |
| `historyModal` | 3130 |  |
| `loadHistoryList` | 3147 |  |
| `historyPreviewModal` | 3173 |  |
| `restoreHistory` | 3207 |  |
| `cloudMaybePull` | 3232 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3239 |  |
| `isSkipped` | 3245 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3249 |  |
| `setCount` | 3260 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3299 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3305 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3310 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3317 |  |
| `isMultiSlip` | 3325 | 戒除的打卡方式（v79） |
| `quitWord` | 3329 |  |
| `craveCn` | 3331 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3336 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3346 |  |
| `tsDay` | 3350 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3351 |  |
| `dtLocalVal` | 3353 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3354 |  |
| `cravingsOf` | 3360 |  |
| `dayCravings` | 3363 |  |
| `lastSmokeTs` | 3366 |  |
| `quitStartDay` | 3372 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3379 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3387 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3399 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3417 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3425 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3436 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3456 |  |
| `spanOf` | 3485 |  |
| `currentSpan` | 3493 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3499 |  |
| `packUsed` | 3504 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3510 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3517 | 还没轮到的包 库存 |
| `spanOnDay` | 3523 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3533 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3543 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3551 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3577 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3584 |  |
| `packSpanEnd` | 3595 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3598 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3603 |  |
| `packCompareLine` | 3607 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3622 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3643 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3653 |  |
| `addCraving` | 3664 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3733 |  |
| `logHabit` | 3743 |  |
| `logMed` | 3755 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3769 |  |
| `isPrn` | 3772 |  |
| `cnCount` | 3779 |  |
| `mealLabelOf` | 3782 |  |
| `offsetText` | 3786 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3796 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3807 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3820 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3833 |  |
| `medDoseSlots` | 3850 |  |
| `medActiveOn` | 3853 |  |
| `medScheduledFor` | 3860 |  |
| `medScheduledCount` | 3871 |  |
| `doseAt` | 3874 |  |
| `medTakenFor` | 3879 |  |
| `medTakenCount` | 3882 |  |
| `medAllTaken` | 3885 |  |
| `medNextDose` | 3889 |  |
| `hasMedDoses` | 3892 |  |
| `prnKeys` | 3896 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3907 |  |
| `medStockBase` | 3915 |  |
| `medStockUsed` | 3923 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3941 |  |
| `medStockDays` | 3946 |  |
| `medStockLabel` | 3953 |  |
| `medStockBaseLabel` | 3961 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3970 |  |
| `saveStockCheck` | 4008 |  |
| `medCourseLabelOn` | 4035 |  |
| `medCourseLabel` | 4054 |  |
| `takeDose` | 4057 |  |
| `undoDose` | 4069 |  |
| `hasRecords` | 4080 |  |
| `met` | 4093 |  |
| `activeHabits` | 4123 |  |
| `assessmentHabits` | 4134 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4145 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4154 |  |
| `rateOver` | 4160 |  |
| `statsRangeDays` | 4172 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4193 |  |
| `overallStreak` | 4198 |  |
| `habitStreak` | 4204 |  |
| `shiftDay` | 4214 |  |
| `streakOn` | 4217 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4260 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4297 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4307 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4347 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4355 |  |
| `habitWeekDone` | 4392 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4403 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4407 |  |
| `deadlineDiff` | 4419 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4434 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4496 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4500 |  |
| `habitPulse` | 4503 |  |
| `habitStateText` | 4529 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4546 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4550 |  |
| `pendingTasks` | 4555 |  |
| `taskRepeatLabel` | 4561 |  |
| `dueText` | 4566 |  |
| `greet` | 4579 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4624 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4629 |  |
| `ring` | 4632 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4658 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4660 |  |
| `searchTextOf` | 4706 |  |
| `searchResults` | 4710 |  |
| `searchHighlight` | 4723 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4741 |  |
| `parseCommand` | 4754 |  |
| `runCommand` | 4815 |  |
| `searchBodyHtml` | 4884 |  |
| `openSearch` | 4924 |  |
| `searchSyncCount` | 4946 |  |
| `searchRerenderBody` | 4962 |  |
| `closeSearch` | 4969 |  |
| `searchLocate` | 4984 |  |
| `searchGo` | 4994 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5047 |  |
| `remindItems` | 5055 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5234 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5392 |  |
| `notifyLogLater` | 5396 |  |
| `notifyLogNorm` | 5402 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5430 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5448 |  |
| `notifyLogUnreadCount` | 5454 |  |
| `notifyLogAtFor` | 5462 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5471 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5486 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5550 |  |
| `notifyLogReadAll` | 5566 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5580 |  |
| `notifyLogDayLabel` | 5598 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5624 | let cfLive 0 |
| `confettiDone` | 5713 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5732 |  |
| `taskFxRun` | 5737 |  |
| `heroNotifyEntryHtml` | 5755 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5770 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5787 |  |
| `notifyCenterHtml` | 5805 |  |
| `notifyCenterRefresh` | 5862 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5868 |  |
| `remindBannerHtml` | 5880 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5899 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5910 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5925 |  |
| `notifyWanted` | 5932 |  |
| `notifyState` | 5937 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5943 |  |
| `notifyMarkSent` | 5950 |  |
| `notifyEnable` | 5958 |  |
| `notifyDisable` | 5980 |  |
| `remindKind` | 5989 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6001 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6007 |  |
| `notifyPing` | 6037 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6074 |  |
| `isStandalone` | 6079 |  |
| `installApp` | 6084 |  |
| `installTipDismissed` | 6097 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6122 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6131 |  |
| `notify` | 6136 |  |
| `startNbar` | 6190 |  |
| `pauseNbar` | 6197 |  |
| `resumeNbar` | 6205 |  |
| `restartNbar` | 6214 |  |
| `removeNbar` | 6226 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6234 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6276 |  |
| `habitCard` | 6418 |  |
| `craveTagModal` | 6608 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6641 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6784 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6798 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6810 |  |
| `isArchived` | 6814 |  |
| `doseTimes` | 6818 |  |
| `humanDuration` | 6830 |  |
| `waterTimesN` | 6840 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6841 |  |
| `waterGoalMl` | 6842 |  |
| `waterMlOf` | 6843 |  |
| `waterLastAt` | 6844 |  |
| `waterDayTimes` | 6846 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6849 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6852 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6855 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6860 |  |
| `moveMonthCount` | 6875 |  |
| `moveLastText` | 6887 |  |
| `moveUsualTime` | 6901 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6914 |  |
| `moveRingHtml` | 6925 |  |
| `moveCardHtml` | 6946 |  |
| `fmtDur` | 7006 |  |
| `habitTotalCount` | 7013 |  |
| `breathWavePath` | 7020 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7035 |  |
| `breathingCard` | 7039 |  |
| `vitalCard` | 7122 |  |
| `medCard` | 7236 |  |
| `medSheetHtml` | 7390 |  |
| `taskRow` | 7481 |  |
| `weekPanel` | 7499 |  |
| `heroWeekPanel` | 7541 |  |
| `railWeekHtml` | 7581 | 右栏：本周概览 |
| `railRemindHtml` | 7614 | 右栏：下一次用药提醒 |
| `viewToday` | 7649 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7863 |  |
| `boardMdText` | 7871 |  |
| `boardMiniCalHtml` | 7875 |  |
| `boardUpcomingHtml` | 7907 |  |
| `taskDetailHtml` | 7949 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7973 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7984 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8001 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8050 |  |
| `taskStats` | 8063 |  |
| `taskStatsPanel` | 8076 |  |
| `viewBoard` | 8108 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8204 |  |
| `quitPanelBody` | 8254 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8312 |  |
| `monthHabitRowsHtml` | 8362 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8386 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8434 |  |
| `dayTasks` | 8460 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8474 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8481 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8490 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8492 |  |
| `taskHitsDay` | 8497 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8500 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8504 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8510 |  |
| `cdCycle` | 8514 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8517 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8518 |  |
| `cdColorOf` | 8519 |  |
| `cdCard` | 8523 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8525 |  |
| `viewCountdown` | 8529 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8533 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 8535 |  |
| `cdSyncSwatches` | 8539 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8541 |  |
| `viewCalendar` | 8545 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 8547 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 8580 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 8645 |  |
| `medAdherenceRange` | 8660 |  |
| `medAdherenceMoM` | 8672 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 8688 |  |
| `monthReviewBody` | 8739 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 8774 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 8784 |  |
| `openMonthSummary` | 8903 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 8986 |  |
| `quitPageHead` | 8994 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9015 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9045 | let breatheStatRange 7 |
| `breatheGroups` | 9046 |  |
| `breatheCycles` | 9047 |  |
| `breatheHead` | 9049 |  |
| `breatheBenefitsHtml` | 9051 |  |
| `breatheSettingsHtml` | 9053 |  |
| `breatheRangeAgg` | 9056 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9060 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 9063 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 9065 |  |
| `viewBreathe` | 9067 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 9070 |  |
| `waterBenefitsHtml` | 9072 |  |
| `waterSettingsHtml` | 9074 |  |
| `waterHourBuckets` | 9077 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 9079 |  |
| `waterNotifyHtml` | 9081 |  |
| `viewWater` | 9083 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 9085 |  |
| `moveSports` | 9088 |  |
| `moveRecords` | 9092 |  |
| `moveSportById` | 9099 |  |
| `moveTargetOf` | 9103 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 9109 | 某运动在某天的记录 |
| `moveProgress` | 9117 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 9129 |  |
| `movePendingRec` | 9136 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 9145 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 9153 |  |
| `moveMet` | 9161 | 运动模块整体达标。 |
| `moveFreqText` | 9169 |  |
| `moveHead` | 9182 |  |
| `moveSportRingHtml` | 9193 |  |
| `moveSportCardHtml` | 9203 |  |
| `moveSportsHtml` | 9340 |  |
| `moveRecSummary` | 9353 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 9385 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 9399 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 9412 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 9464 |  |
| `moveStatBounds` | 9471 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 9489 |  |
| `moveStatVolume` | 9493 |  |
| `moveStatMetricVal` | 9496 |  |
| `moveStatDayScore` | 9504 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 9508 |  |
| `moveStatBuckets` | 9576 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 9615 | —— 手写图表 —— |
| `moveStatMiniSvg` | 9646 |  |
| `moveStatBarsHtml` | 9656 |  |
| `moveStatRankHtml` | 9672 |  |
| `moveStatDistHtml` | 9680 |  |
| `moveStatRingHtml` | 9688 |  |
| `moveStatKpiHtml` | 9696 |  |
| `moveStatDeltaHtml` | 9700 |  |
| `moveStatMetrics` | 9709 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 9718 |  |
| `moveNotifyHtml` | 10138 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 10160 |  |
| `statsWaterPanel` | 10173 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 10242 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 10268 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 10363 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 10398 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 10442 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 10495 |  |
| `quitDailySmoke` | 10569 | 汇总派生值（v107） |
| `quitStartAvg` | 10572 |  |
| `quitNowAvg` | 10581 |  |
| `quitWeekAvgs` | 10587 |  |
| `quitSumCardsHtml` | 10603 |  |
| `quitSumPanel` | 10765 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 10773 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 10802 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 10819 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 10871 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 10882 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 10916 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 10964 |  |
| `quitBaselineModal` | 10981 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 11003 |  |
| `quitHoursStrip` | 11027 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 11049 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 11094 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 11116 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 11139 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 11172 |  |
| `packModal` | 11229 |  |
| `savePackForm` | 11248 |  |
| `backfillModal` | 11287 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 11311 |  |
| `packCfModal` | 11343 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 11357 |  |
| `algoModal` | 11377 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 11478 |  |
| `money` | 11515 |  |
| `moneyNum` | 11519 |  |
| `moneyList` | 11520 |  |
| `moneyTypeLabel` | 11524 |  |
| `moneyStrategyLabel` | 11528 |  |
| `moneyLive` | 11533 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 11539 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 11556 |  |
| `ymNow` | 11567 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 11568 |  |
| `ymLabel` | 11569 |  |
| `ymShort` | 11571 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 11576 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 11593 |  |
| `moneyOrder` | 11667 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 11694 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 11797 |  |
| `subTabsHtml` | 11801 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 11820 |  |
| `moneyFmt` | 11833 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 11835 |  |
| `moneyOverviewView` | 11850 |  |
| `moneyDebtsView` | 11902 |  |
| `moneyDebtsSummaryHtml` | 11949 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 11981 |  |
| `moneyCustomOrderHtml` | 12032 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 12048 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 12089 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 12125 |  |
| `moneyCats` | 12128 |  |
| `moneySum` | 12132 |  |
| `moneyBudgetSplit` | 12137 |  |
| `moneyDailySpentThisMonth` | 12150 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 12159 |  |
| `moneyBudgetView` | 12174 |  |
| `moneyIncomeModal` | 12292 |  |
| `saveMoneyIncome` | 12308 |  |
| `moneyCatModal` | 12325 |  |
| `saveMoneyCat` | 12349 |  |
| `moneySpendModal` | 12369 |  |
| `saveMoneySpend` | 12394 |  |
| `moneyLogView` | 12417 |  |
| `moneySnowModal` | 12448 |  |
| `saveMoneySnow` | 12466 |  |
| `moneyLogModal` | 12483 |  |
| `saveMoneyLog` | 12508 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 12544 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 12549 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 12562 |  |
| `moneyToolsView` | 12610 |  |
| `moneyIntroModal` | 12717 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 12835 |  |
| `moneyDebtModal` | 12860 |  |
| `saveMoneyDebt` | 12918 |  |
| `viewStats` | 12975 |  |
| `statsSegHtml` | 13307 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 13317 |  |
| `bmiCategory` | 13324 |  |
| `weightRecords` | 13333 |  |
| `weightForDate` | 13341 |  |
| `weightInRange` | 13346 |  |
| `weightRangeSwitchHtml` | 13352 |  |
| `weightLineChart` | 13359 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 13443 |  |
| `weightSummaryHtml` | 13452 |  |
| `weightFatPanel` | 13479 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 13516 |  |
| `weightStatsPanel` | 13540 |  |
| `habitSortHtml` | 13582 |  |
| `habitManageRows` | 13591 |  |
| `archivedHabitRows` | 13651 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 13671 |  |
| `medMealRank` | 13681 |  |
| `medSortFn` | 13685 |  |
| `medShortName` | 13695 |  |
| `medRowHtml` | 13703 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 13783 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 13876 |  |
| `isPeriodic` | 13917 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 13925 |  |
| `notifyPlanOf` | 13955 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 13982 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 13992 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 13996 |  |
| `schedWdTagRefresh` | 14001 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 14020 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 14037 |  |
| `schedDueRaw` | 14049 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 14061 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 14073 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 14083 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 14092 |  |
| `habitDueOn` | 14106 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 14125 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 14138 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 14217 |  |
| `viewWeight` | 14235 |  |
| `essayAll` | 14326 |  |
| `essayList` | 14332 |  |
| `essayExcerpt` | 14337 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 14356 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 14360 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 14363 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 14364 |  |
| `mdList` | 14367 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 14371 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 14375 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 14379 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 14381 |  |
| `viewEssays` | 14383 |  |
| `morePagesSheet` | 14429 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 14466 |  |
| `installTipHtml` | 14489 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 14509 |  |
| `icsLoad` | 14514 |  |
| `icsReset` | 14531 |  |
| `icsCopy` | 14555 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 14582 |  |
| `pushLoad` | 14588 |  |
| `pushHookInput` | 14611 |  |
| `pushSave` | 14620 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 14646 |  |
| `pushBoxHtml` | 14664 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 14758 |  |
| `saveModuleNotifyChannels` | 14767 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 14777 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 14784 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 14808 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 14834 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 14841 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 14862 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 14868 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 14883 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 14921 |  |
| `notifyGuardChannelsIn` | 14940 |  |
| `notifyWatchChannelGuards` | 14982 |  |
| `notifyItemsUsingChannel` | 15001 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 15023 |  |
| `mailStateText` | 15028 |  |
| `mailLoad` | 15035 |  |
| `mailValues` | 15053 |  |
| `mailCheck` | 15065 |  |
| `mailSave` | 15078 |  |
| `mailTest` | 15095 |  |
| `siteMailLoad` | 15127 |  |
| `siteMailPanelHtml` | 15141 |  |
| `siteMailSave` | 15193 |  |
| `siteMailTest` | 15216 |  |
| `mailPanelHtml` | 15227 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 15299 |  |
| `installBoxHtml` | 15307 |  |
| `remindPanelHtml` | 15324 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 15368 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 15388 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 15398 |  |
| `noticePanelHtml` | 15417 |  |
| `viewModules` | 15450 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 15488 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 15530 |  |
| `notifyRouteLoad` | 15536 |  |
| `notifyHistoryLoad` | 15576 |  |
| `renderNotifyHistory` | 15591 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 15605 |  |
| `notifyHistoryHtml` | 15664 |  |
| `notifyRoutePanel` | 15692 |  |
| `notifyRouteGlobalHtml` | 15697 |  |
| `notifyBoardOn` | 15726 |  |
| `notifyChannelAllOn` | 15733 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 15743 |  |
| `notifyRouteTplUserBodyHtml` | 15804 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 15895 |  |
| `notifyTplVars` | 15924 |  |
| `notifyTplApply` | 16000 |  |
| `notifyColorHex` | 16007 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 16015 |  |
| `notifyMailCardHtml` | 16030 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 16052 |  |
| `notifyInQuietNow` | 16088 |  |
| `notifyRowChannels` | 16103 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 16117 |  |
| `notifyLocalKind` | 16166 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 16178 |  |
| `notifyPlanFiltered` | 16232 |  |
| `notifyPriClass` | 16255 |  |
| `notifyCardChanRow` | 16260 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 16281 |  |
| `renderNotifyPlanList` | 16319 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 16345 |  |
| `siteTplHtmlBody` | 16353 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 16377 |  |
| `notifySiteTplPreviewHtml` | 16428 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 16443 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 16460 |  |
| `notifySiteTplReset` | 16481 |  |
| `notifySiteTplTest` | 16492 |  |
| `notifyRoutePlanHtml` | 16505 |  |
| `viewNotifyRoute` | 16547 |  |
| `notifyRouteSaveCore` | 16576 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 16606 |  |
| `notifyTplSave` | 16611 |  |
| `notifyTplReset` | 16636 |  |
| `notifyTplResetAll` | 16650 |  |
| `notifyRouteRefreshPlan` | 16680 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 16693 |  |
| `saveNoticeForm` | 16757 |  |
| `noticeSendNow` | 16790 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 16806 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 16850 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 16871 |  |
| `normalizeNavOrder` | 16986 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 17002 |  |
| `siteFooter` | 17022 |  |
| `lpPageCard` | 17053 |  |
| `lpNoteCard` | 17061 |  |
| `landingHtml` | 17066 |  |
| `bootSkelHtml` | 17172 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 17198 |  |
| `updateShell` | 17501 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 17555 |  |
| `bindView` | 17662 |  |
| `bindBoardContext` | 17710 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 17729 |  |
| `cnDate` | 17733 |  |
| `archiveTask` | 17737 |  |
| `unarchiveTask` | 17747 |  |
| `archiveModal` | 17758 |  |
| `taskArchViewModal` | 17794 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 17833 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 17846 |  |
| `reorderTask` | 17939 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 17975 |  |
| `openBreathingModal` | 17980 |  |
| `breathingStart` | 18002 |  |
| `modalInputSnapshot` | 18084 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 18094 |  |
| `openModal` | 18105 |  |
| `closeModal` | 18139 |  |
| `bindTaskForm` | 18166 |  |
| `bindHabitForm` | 18194 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 18256 |  |
| `taskSubsHtml` | 18261 |  |
| `taskFoldOpen` | 18273 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 18279 |  |
| `bindTaskSubs` | 18291 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 18353 |  |
| `prioBadgeCls` | 18359 |  |
| `taskDateLabel` | 18363 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 18377 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 18382 |  |
| `taskLogText` | 18388 |  |
| `taskLogItemHtml` | 18400 |  |
| `taskCommentHtml` | 18405 |  |
| `taskTimelineHtml` | 18419 |  |
| `taskTimelineCount` | 18431 |  |
| `refreshTaskTimeline` | 18434 |  |
| `addTaskComment` | 18445 |  |
| `bindTaskTimeline` | 18462 |  |
| `taskLogAdd` | 18510 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 18518 |  |
| `renderTaskDetail` | 18529 |  |
| `bindTaskDetail` | 18613 |  |
| `taskFormSig` | 18648 |  |
| `isTaskDirty` | 18673 |  |
| `tryTaskClose` | 18687 |  |
| `dtpRangeLabel` | 18705 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 18723 |  |
| `dtpRangeRefresh` | 18732 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 18742 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 18842 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 18884 |  |
| `dtpNextHalf` | 18901 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 18909 |  |
| `dtpPanelDateText` | 18914 |  |
| `dtpTimeVal` | 18926 |  |
| `dtpSetTimeVal` | 18927 |  |
| `dtpIsCross` | 18928 |  |
| `dtpSyncEndTime` | 18930 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 18935 |  |
| `bindDtpEl` | 18965 |  |
| `dtpPickDay` | 19034 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 19056 |  |
| `renderDtpTimeList` | 19073 |  |
| `openDtpTl` | 19100 |  |
| `closeDtpTl` | 19108 |  |
| `dtpApplyTimeInput` | 19115 |  |
| `dtpStepTime` | 19133 |  |
| `renderTaskDtp` | 19143 |  |
| `openTaskDtp` | 19195 |  |
| `closeTaskDtp` | 19226 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 19252 | let popOpenedAt 0 |
| `confirmPopOpen` | 19273 |  |
| `openConfirmPop` | 19278 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 19317 |  |
| `dayTipNextDue` | 19330 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 19339 |  |
| `dayTipQuitHtml` | 19420 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 19473 |  |
| `closeDayTip` | 19500 |  |
| `dayTipOpen` | 19507 |  |
| `scheduleDayTipHide` | 19511 |  |
| `closeConfirmPop` | 19534 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 19543 |  |
| `undoReinsert` | 19551 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 19559 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 19587 |  |
| `initSchedForm` | 19899 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 19945 |  |
| `medFormModal` | 20033 |  |
| `bindMedForm` | 20155 |  |
| `profileModal` | 20221 |  |
| `saveBodyProfileForm` | 20241 |  |
| `weightModal` | 20276 |  |
| `bindWeightForm` | 20311 |  |
| `saveWeightForm` | 20335 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 20379 |  |
| `mdApply` | 20382 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 20386 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 20405 |  |
| `saveEssayForm` | 20431 |  |
| `helpModal` | 20469 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 20492 |  |
| `saveTaskForm` | 20496 |  |
| `saveHabitForm` | 20609 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 20766 |  |
| `bindModuleForm` | 20823 |  |
| `saveModuleForm` | 20849 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 20922 |  |
| `bindWaterPage` | 20936 |  |
| `saveWaterSettings` | 20938 |  |
| `saveWaterNotify` | 20940 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 20945 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 20947 |  |
| `saveBreatheSettings` | 20949 |  |
| `saveBreatheNotify` | 20951 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 20962 |  |
| `moveChanState` | 20995 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 21025 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 21064 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 21377 |  |
| `moveSkippedRecs` | 21463 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 21475 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 21487 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 21498 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 21506 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 21636 |  |
| `moveDataFields` | 21860 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 21867 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 21879 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 21894 |  |
| `saveMoveNotify` | 22021 |  |
| `movePushFixed` | 22036 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 22065 |  |
| `moveSkipConfirm` | 22097 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 22113 |  |
| `moveUndoSport` | 22133 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 22154 |  |
| `moveEditRecord` | 22188 |  |
| `moveDelRecord` | 22194 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 22238 |  |
| `repairBackup` | 22363 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 22370 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 22442 |  |
| `download` | 22448 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 22477 |  |
| `icsFold` | 22481 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 22483 |  |
| `icsLocal` | 22488 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 22492 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 22496 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 22498 |  |
| `buildICS` | 22500 |  |
| `quickAddModal` | 22858 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 22881 |  |
| `nextRepeatDate` | 22891 |  |
| `completeRecurringTask` | 22893 |  |
| `uncompleteRecurringTask` | 22927 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 24848 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2823 | 是 |
| `admin-panel` | 1910 | 是 |
| `admin-user-close` | 2884 | 是 |
| `admin-user-email` | 2923 | 是 |
| `admin-user-name-save` | 2910 | 是 |
| `admin-user-password` | 2917 | 是 |
| `admin-user-status` | 2903 | 是 |
| `algo-open` | 13235 | 是 |
| `app-install` | 14498 | 是 |
| `archive-clear` | 17785 | 是 |
| `archive-open` | 8172 | 是 |
| `board-filter-clear` | 8181 | 是 |
| `board-filter-day` | 7895 | 是 |
| `board-focus` | 7920 | 是 |
| `board-quick` | 8136 | 是 |
| `board-tag` | 8139 | 是 |
| `breathe-goto` | 10252 | 是 |
| `breathing-start` | 7116 | 是 |
| `card-move` | 7707 | 是 |
| `card-sort` | 7811 | 是 |
| `card-sort-reset` | 7810 | 是 |
| `clear-done` | 8171 | 是 |
| `close-modal` | 2326 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2736 | 是 |
| `cloud-login` | 1634 | 是 |
| `cloud-logout` | 1911 | 是 |
| `cloud-register` | 1923 | 是 |
| `cloud-retry` | 1924 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4888 | 是 |
| `crave-backfill` | 6732 | 是 |
| `crave-clear` | 9009 | 是 |
| `crave-clear-day` | 11068 | 是 |
| `crave-del` | 6630 | 是 |
| `crave-resist` | 6454 | 是 |
| `crave-set-s` | 6618 | 是 |
| `crave-set-tag` | 6613 | 是 |
| `crave-smoke` | 6452 | 是 |
| `crave-tag` | 6467 | 是 |
| `crave-undo` | 6472 | 是 |
| `date-shift` | 7783 | 是 |
| `date-today` | 7776 | 是 |
| `day-tip` | 4383 | 是 |
| `day-tip-go` | 19413 | 是 |
| `essay-del` | 14403 | 是 |
| `essay-edit` | 14402 | 是 |
| `essay-md-toggle` | 20424 | 是 |
| `essay-new` | 14417 | 是 |
| `essay-tag-filter` | 14393 | 是 |
| `essay-view` | 14395 | 是 |
| `export-csv` | 15377 | 是 |
| `export-json` | 15375 | 是 |
| `forgot-password` | 2324 | 是 |
| `habit-archive` | 13644 | 是 |
| `habit-dec` | 6374 | 是 |
| `habit-del` | 13645 | 是 |
| `habit-edit` | 13642 | 是 |
| `habit-inc` | 6377 | 是 |
| `habit-new` | 14222 | 是 |
| `habit-no` | 6393 | 是 |
| `habit-ok` | 6396 | 是 |
| `habit-restore` | 13657 | 是 |
| `habit-set` | 6367 | 是 |
| `habit-sort` | 13586 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3198 | 是 |
| `history-preview` | 3163 | 是 |
| `history-restore` | 3164 | 是 |
| `ics-copy` | 15349 | 是 |
| `ics-export` | 15351 | 是 |
| `ics-reset` | 15350 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 14499 | 是 |
| `mail-cancel` | 15286 | 是 |
| `mail-off` | 15287 | 是 |
| `mail-save` | 15285 | 是 |
| `mail-test` | 15102 | 是 |
| `med-card-next` | 7352 | 是 |
| `med-card-pick` | 7339 | 是 |
| `med-card-prev` | 7344 | 是 |
| `med-del` | 13777 | 是 |
| `med-edit` | 13773 | 是 |
| `med-new` | 7287 | 是 |
| `med-next` | 7276 | 是 |
| `med-open` | 7280 | 是 |
| `med-prn` | 7462 | 是 |
| `med-prn-undo` | 7463 | 是 |
| `med-toggle` | 13774 | 是 |
| `module-edit` | 9008 | 是 |
| `module-toggle` | 15471 | 是 |
| `money-cat-del` | 12249 | 是 |
| `money-cat-new` | 12849 | 是 |
| `money-debt-del` | 11933 | 是 |
| `money-debt-edit` | 11932 | 是 |
| `money-debt-new` | 11855 | 是 |
| `money-extra-save` | 12004 | 是 |
| `money-income-del` | 12232 | 是 |
| `money-income-new` | 12848 | 是 |
| `money-intro` | 12847 | 是 |
| `money-loan-calc` | 12661 | 是 |
| `money-log-new` | 12424 | 是 |
| `money-log-undo` | 12438 | 是 |
| `money-notify-day` | 12696 | 是 |
| `money-notify-save` | 12702 | 是 |
| `money-notify-toggle` | 12690 | 是 |
| `money-order-move` | 12037 | 是 |
| `money-plan-toggle` | 12105 | 是 |
| `money-rate-calc` | 12620 | 是 |
| `money-snow-del` | 12022 | 是 |
| `money-snow-new` | 12026 | 是 |
| `money-spend-del` | 12280 | 是 |
| `money-spend-new` | 12850 | 是 |
| `money-spend-ym` | 12270 | 是 |
| `money-strategy` | 11992 | 是 |
| `month-summary` | 8760 | 是 |
| `more-go` | 14440 | 是 |
| `more-open` | 17643 | 是 |
| `move-add-rec` | 9187 | 是 |
| `move-del` | 9335 | 是 |
| `move-do` | 9294 | 是 |
| `move-edit` | 9334 | 是 |
| `move-fill` | 9288 | 是 |
| `move-goto` | 7001 | 是 |
| `move-log` | 9333 | 是 |
| `move-new` | 9188 | 是 |
| `move-rec` | 9311 | 是 |
| `move-skip` | 21805 | 是 |
| `move-skip-ok` | 22108 | 是 |
| `move-stat-metric` | 9842 | 是 |
| `move-stat-mode` | 9747 | 是 |
| `move-stat-range` | 9764 | 是 |
| `move-undo` | 9290 | 是 |
| `nav-reset` | 16843 | 是 |
| `notice-del` | 15431 | 是 |
| `notice-edit` | 15430 | 是 |
| `notice-new` | 15436 | 是 |
| `notice-send` | 15427 | 是 |
| `notice-toggle` | 15428 | 是 |
| `notice-wk` | 16700 | 是 |
| `notify-board-ch` | 15751 | 是 |
| `notify-board-toggle` | 15763 | 是 |
| `notify-channel-master` | 15788 | 是 |
| `notify-global-toggle` | 15711 | 是 |
| `notify-hist-refresh` | 15687 | 是 |
| `notify-item` | 5795 | 是 |
| `notify-more` | 5857 | 是 |
| `notify-off` | 15336 | 是 |
| `notify-on` | 15337 | 是 |
| `notify-plan-clear` | 16541 | 是 |
| `notify-plan-item` | 16300 | 是 |
| `notify-plan-refresh` | 16542 | 是 |
| `notify-quiet-toggle` | 15778 | 是 |
| `notify-readall` | 5852 | 是 |
| `notify-site-mailmode` | 16407 | 是 |
| `notify-site-reset` | 16418 | 是 |
| `notify-site-save` | 16416 | 是 |
| `notify-site-scene` | 16390 | 是 |
| `notify-site-test` | 16417 | 是 |
| `notify-site-var` | 16402 | 是 |
| `notify-tpl-insert` | 15871 | 是 |
| `notify-tpl-mailmode` | 15877 | 是 |
| `notify-tpl-reset` | 15887 | 是 |
| `notify-tpl-reset-all` | 15888 | 是 |
| `notify-tpl-save` | 15886 | 是 |
| `notify-tpl-scene` | 15814 | 是 |
| `notify-tpl-tab` | 15909 | 是 |
| `pack-cf-edit` | 6741 | 是 |
| `pack-cf-ok` | 6740 | 是 |
| `pack-del` | 11208 | 是 |
| `pack-edit` | 11207 | 是 |
| `pack-fold` | 11216 | 是 |
| `pack-more` | 11221 | 是 |
| `pack-new` | 9010 | 是 |
| `pack-open` | 3630 | 是 |
| `pack-stat-dim` | 11144 | 是 |
| `pick-week-day` | 7521 | 是 |
| `print-summary` | 8976 | 是 |
| `profile-edit` | 14249 | 是 |
| `profile-save` | 2722 | 是 |
| `push-cancel` | 14700 | 是 |
| `push-edit` | 14701 | 是 |
| `push-off` | 14703 | 是 |
| `push-refresh` | 14704 | 是 |
| `push-save` | 14699 | 是 |
| `push-test` | 14702 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6487 | 是 |
| `quit-baseline` | 10943 | 是 |
| `quit-compare-dim` | 10888 | 是 |
| `quit-day-tip` | 10416 | 是 |
| `quit-dec` | 6497 | 是 |
| `quit-mark` | 6503 | 是 |
| `quit-month-shift` | 10425 | 是 |
| `quit-month-today` | 10428 | 是 |
| `quit-tl-toggle` | 10946 | 是 |
| `quit-trend-range` | 10480 | 是 |
| `reg-send-code` | 2467 | 是 |
| `remind-dismiss` | 5894 | 是 |
| `remind-go` | 5893 | 是 |
| `reset` | 15378 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4916 | 是 |
| `set-layout` | 16878 | 是 |
| `set-mode` | 16906 | 是 |
| `set-mood` | 7762 | 是 |
| `set-stats-range` | 13239 | 是 |
| `set-weight-range` | 13354 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 15186 | 是 |
| `site-mail-test` | 15187 | 是 |
| `stats-log-toggle` | 13199 | 是 |
| `stats-quit-fold` | 13293 | 是 |
| `stats-weight-range` | 13550 | 是 |
| `stock-check` | 13848 | 是 |
| `stock-check-save` | 4001 | 是 |
| `subtab` | 11804 | 是 |
| `sync-dismiss` | 1992 | 是 |
| `task-arch-view` | 17771 | 是 |
| `task-archive` | 7966 | 是 |
| `task-archive-del` | 17773 | 是 |
| `task-cancel` | 18828 | 是 |
| `task-del` | 8030 | 是 |
| `task-done-toggle` | 18603 | 是 |
| `task-edit` | 7495 | 是 |
| `task-md-toggle` | 18770 | 是 |
| `task-move` | 8026 | 是 |
| `task-new` | 8154 | 是 |
| `task-range` | 8092 | 是 |
| `task-restore` | 8028 | 是 |
| `task-toggle` | 7486 | 是 |
| `task-unarchive` | 17772 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7742 | 是 |
| `today-expand` | 7743 | 是 |
| `water-goto` | 10209 | 是 |
| `weight-del` | 14277 | 是 |
| `weight-edit` | 14276 | 是 |
| `weight-new` | 14283 | 是 |
