# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 134 |  |
| `switchRowHtml` | 140 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 146 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 183 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 195 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 360 |  |
| `migrateColors` | 432 |  |
| `migratePinned` | 445 |  |
| `migrateStock` | 456 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 484 |  |
| `migrateQuitHabit` | 524 |  |
| `ensureBreathingHabit` | 535 |  |
| `normalizeBodyProfile` | 580 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 591 |  |
| `normalizeWeightRecord` | 596 |  |
| `normalizeEssayTags` | 622 |  |
| `normalizeEssayRecord` | 632 |  |
| `isPlainObject` | 650 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 660 |  |
| `moduleKeyOf` | 663 |  |
| `breatheDefaultTimes` | 672 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 691 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 732 |  |
| `seedModules` | 774 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 834 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 962 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 1022 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1131 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1156 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1169 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1192 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1203 |  |
| `normalizeChecks` | 1220 |  |
| `normalizeSkips` | 1243 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1260 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1287 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1313 |  |
| `ensureStateMaps` | 1322 |  |
| `migrateQuitCravings` | 1352 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1390 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1404 |  |
| `normalizeNotices` | 1420 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1466 |  |
| `cdCatName` | 1470 |  |
| `cdColorOk` | 1475 |  |
| `normalizeCountdowns` | 1479 |  |
| `normalizeState` | 1526 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1535 |  |
| `loadLegacyState` | 1577 |  |
| `clearLegacyState` | 1587 |  |
| `goHome` | 1661 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1773 |  |
| `persistCloudMeta` | 1779 |  |
| `resetLocalForAccount` | 1792 |  |
| `save` | 1805 |  |
| `cloudOnLocalChange` | 1815 |  |
| `cloudApi` | 1834 |  |
| `cloudFetchMe` | 1874 |  |
| `cloudStatusText` | 1900 |  |
| `cloudPanelHtml` | 1905 |  |
| `updateSyncIndicator` | 1956 |  |
| `cloudRefreshUI` | 2014 |  |
| `cloudApplyRemote` | 2025 |  |
| `cloudSyncFromServer` | 2054 |  |
| `cloudPush` | 2122 |  |
| `mergeMoveModule` | 2201 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2246 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2248 |  |
| `cloudInit` | 2286 |  |
| `regLabel` | 2319 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2326 |  |
| `forgotPasswordModal` | 2351 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2367 |  |
| `passwordResetModal` | 2396 |  |
| `cloudDoReset` | 2413 |  |
| `checkResetToken` | 2446 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2456 |  |
| `registerSendCode` | 2504 |  |
| `cloudDoLogin` | 2538 |  |
| `cloudDoRegister` | 2593 |  |
| `cloudLogout` | 2678 |  |
| `cloudAccountModal` | 2722 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2759 |  |
| `cloudDoChangePassword` | 2784 |  |
| `adminPanelHtml` | 2815 |  |
| `openAdminPanel` | 2867 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2890 |  |
| `adminUserUpdate` | 2961 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2979 |  |
| `adminDoResetPassword` | 2993 |  |
| `adminDoResetEmail` | 3014 |  |
| `adminDoToggleStatus` | 3032 |  |
| `adminSaveSettings` | 3070 |  |
| `flushPendingSave` | 3102 |  |
| `cloudManualSync` | 3121 |  |
| `historyReasonLabel` | 3138 |  |
| `historyDate` | 3142 |  |
| `historyModal` | 3148 |  |
| `loadHistoryList` | 3165 |  |
| `historyPreviewModal` | 3191 |  |
| `restoreHistory` | 3225 |  |
| `cloudMaybePull` | 3250 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3257 |  |
| `isSkipped` | 3263 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3267 |  |
| `setCount` | 3278 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3317 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3323 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3328 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3335 |  |
| `isMultiSlip` | 3343 | 戒除的打卡方式（v79） |
| `quitWord` | 3347 |  |
| `craveCn` | 3349 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3354 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3364 |  |
| `tsDay` | 3368 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3369 |  |
| `dtLocalVal` | 3371 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3372 |  |
| `cravingsOf` | 3378 |  |
| `dayCravings` | 3381 |  |
| `lastSmokeTs` | 3384 |  |
| `quitStartDay` | 3390 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3397 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3405 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3417 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3435 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3443 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3454 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3474 |  |
| `spanOf` | 3503 |  |
| `currentSpan` | 3511 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3517 |  |
| `packUsed` | 3522 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3528 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3535 | 还没轮到的包 库存 |
| `spanOnDay` | 3541 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3551 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3561 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3569 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3595 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3602 |  |
| `packSpanEnd` | 3613 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3616 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3621 |  |
| `packCompareLine` | 3625 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3640 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3661 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3671 |  |
| `addCraving` | 3682 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3751 |  |
| `logHabit` | 3761 |  |
| `logMed` | 3773 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3787 |  |
| `isPrn` | 3790 |  |
| `cnCount` | 3797 |  |
| `mealLabelOf` | 3800 |  |
| `offsetText` | 3804 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3814 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3825 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3838 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3851 |  |
| `medDoseSlots` | 3868 |  |
| `medActiveOn` | 3871 |  |
| `medScheduledFor` | 3878 |  |
| `medScheduledCount` | 3889 |  |
| `doseAt` | 3892 |  |
| `medTakenFor` | 3897 |  |
| `medTakenCount` | 3900 |  |
| `medAllTaken` | 3903 |  |
| `medNextDose` | 3907 |  |
| `hasMedDoses` | 3910 |  |
| `prnKeys` | 3914 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3925 |  |
| `medStockBase` | 3933 |  |
| `medStockUsed` | 3941 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3959 |  |
| `medStockDays` | 3964 |  |
| `medStockLabel` | 3971 |  |
| `medStockBaseLabel` | 3979 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3988 |  |
| `saveStockCheck` | 4026 |  |
| `medCourseLabelOn` | 4053 |  |
| `medCourseLabel` | 4072 |  |
| `takeDose` | 4075 |  |
| `undoDose` | 4087 |  |
| `hasRecords` | 4098 |  |
| `met` | 4111 |  |
| `activeHabits` | 4141 |  |
| `assessmentHabits` | 4152 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4163 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4172 |  |
| `rateOver` | 4178 |  |
| `statsRangeDays` | 4190 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4211 |  |
| `overallStreak` | 4216 |  |
| `habitStreak` | 4222 |  |
| `shiftDay` | 4232 |  |
| `streakOn` | 4235 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4278 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4315 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4325 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4365 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4373 |  |
| `habitWeekDone` | 4410 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4421 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4425 |  |
| `deadlineDiff` | 4437 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4452 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4514 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4518 |  |
| `habitPulse` | 4521 |  |
| `habitStateText` | 4547 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4564 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4568 |  |
| `pendingTasks` | 4573 |  |
| `taskRepeatLabel` | 4579 |  |
| `dueText` | 4584 |  |
| `greet` | 4597 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4642 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4647 |  |
| `ring` | 4650 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4676 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4678 |  |
| `searchTextOf` | 4724 |  |
| `searchResults` | 4728 |  |
| `searchHighlight` | 4741 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4759 |  |
| `parseCommand` | 4772 |  |
| `runCommand` | 4833 |  |
| `searchBodyHtml` | 4902 |  |
| `openSearch` | 4942 |  |
| `searchSyncCount` | 4964 |  |
| `searchRerenderBody` | 4980 |  |
| `closeSearch` | 4987 |  |
| `searchLocate` | 5002 |  |
| `searchGo` | 5012 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5065 |  |
| `remindItems` | 5073 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5252 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5410 |  |
| `notifyLogLater` | 5414 |  |
| `notifyLogNorm` | 5420 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5448 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5466 |  |
| `notifyLogUnreadCount` | 5472 |  |
| `notifyLogAtFor` | 5480 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5489 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5504 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5568 |  |
| `notifyLogReadAll` | 5584 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5598 |  |
| `notifyLogDayLabel` | 5616 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5642 | let cfLive 0 |
| `confettiDone` | 5731 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5750 |  |
| `taskFxRun` | 5755 |  |
| `heroNotifyEntryHtml` | 5773 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5788 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5805 |  |
| `notifyCenterHtml` | 5823 |  |
| `notifyCenterRefresh` | 5880 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5886 |  |
| `remindBannerHtml` | 5898 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5917 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5928 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5943 |  |
| `notifyWanted` | 5950 |  |
| `notifyState` | 5955 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5961 |  |
| `notifyMarkSent` | 5968 |  |
| `notifyEnable` | 5976 |  |
| `notifyDisable` | 5998 |  |
| `remindKind` | 6007 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6019 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6025 |  |
| `notifyPing` | 6055 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6092 |  |
| `isStandalone` | 6097 |  |
| `installApp` | 6102 |  |
| `installTipDismissed` | 6115 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6140 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6149 |  |
| `notify` | 6154 |  |
| `startNbar` | 6208 |  |
| `pauseNbar` | 6215 |  |
| `resumeNbar` | 6223 |  |
| `restartNbar` | 6232 |  |
| `removeNbar` | 6244 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6252 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6294 |  |
| `habitCard` | 6436 |  |
| `craveTagModal` | 6626 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6659 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6802 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6816 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6828 |  |
| `isArchived` | 6832 |  |
| `doseTimes` | 6836 |  |
| `humanDuration` | 6848 |  |
| `waterTimesN` | 6858 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6859 |  |
| `waterGoalMl` | 6860 |  |
| `waterMlOf` | 6864 |  |
| `waterLastAt` | 6872 |  |
| `waterDayTimes` | 6884 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6907 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6931 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6950 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6967 |  |
| `moveMonthCount` | 6982 |  |
| `moveLastText` | 6994 |  |
| `moveUsualTime` | 7008 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 7021 |  |
| `moveRingHtml` | 7032 |  |
| `moveCardHtml` | 7053 |  |
| `fmtDur` | 7113 |  |
| `habitTotalCount` | 7120 |  |
| `breathWavePath` | 7127 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7142 |  |
| `breathingCard` | 7146 |  |
| `vitalCard` | 7229 |  |
| `medCard` | 7343 |  |
| `medSheetHtml` | 7497 |  |
| `taskRow` | 7588 |  |
| `weekPanel` | 7606 |  |
| `heroWeekPanel` | 7648 |  |
| `railWeekHtml` | 7688 | 右栏：本周概览 |
| `railRemindHtml` | 7721 | 右栏：下一次用药提醒 |
| `viewToday` | 7756 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7970 |  |
| `boardMdText` | 7978 |  |
| `boardMiniCalHtml` | 7982 |  |
| `boardUpcomingHtml` | 8014 |  |
| `taskDetailHtml` | 8056 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 8080 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 8091 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8108 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8157 |  |
| `taskStats` | 8170 |  |
| `taskStatsPanel` | 8183 |  |
| `viewBoard` | 8215 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8311 |  |
| `quitPanelBody` | 8361 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8419 |  |
| `monthHabitRowsHtml` | 8469 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8493 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8541 |  |
| `dayTasks` | 8567 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8581 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8591 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8608 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8610 |  |
| `taskHitsDay` | 8615 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8618 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8702 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8713 |  |
| `cdCycle` | 8717 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8734 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8735 |  |
| `cdColorOf` | 8740 |  |
| `cdCard` | 8746 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8784 |  |
| `viewCountdown` | 8792 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8842 |  |
| `saveCountdownForm` | 8929 |  |
| `cdSyncSwatches` | 8996 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 9010 |  |
| `viewCalendar` | 9137 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 9150 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 9285 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 9350 |  |
| `medAdherenceRange` | 9365 |  |
| `medAdherenceMoM` | 9377 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 9393 |  |
| `monthReviewBody` | 9444 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 9479 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 9489 |  |
| `openMonthSummary` | 9608 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 9691 |  |
| `quitPageHead` | 9699 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9720 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9750 | let breatheStatRange 7 |
| `breatheGroups` | 9753 |  |
| `breatheCycles` | 9754 |  |
| `breatheHead` | 9756 |  |
| `breatheBenefitsHtml` | 9764 |  |
| `breatheSettingsHtml` | 9783 |  |
| `breatheRangeAgg` | 9805 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9833 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 9898 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 9912 |  |
| `viewBreathe` | 9954 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 9968 |  |
| `waterBenefitsHtml` | 9974 |  |
| `waterSettingsHtml` | 9992 |  |
| `waterHourBuckets` | 10015 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 10042 |  |
| `waterNotifyHtml` | 10087 |  |
| `viewWater` | 10138 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 10151 |  |
| `moveSports` | 10154 |  |
| `moveRecords` | 10158 |  |
| `moveSportById` | 10165 |  |
| `moveTargetOf` | 10169 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 10175 | 某运动在某天的记录 |
| `moveProgress` | 10183 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 10195 |  |
| `movePendingRec` | 10202 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 10211 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 10219 |  |
| `moveMet` | 10227 | 运动模块整体达标。 |
| `moveFreqText` | 10235 |  |
| `moveHead` | 10248 |  |
| `moveSportRingHtml` | 10259 |  |
| `moveSportCardHtml` | 10269 |  |
| `moveSportsHtml` | 10406 |  |
| `moveRecSummary` | 10419 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 10451 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 10465 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 10478 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 10530 |  |
| `moveStatBounds` | 10537 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 10555 |  |
| `moveStatVolume` | 10559 |  |
| `moveStatMetricVal` | 10562 |  |
| `moveStatDayScore` | 10570 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 10574 |  |
| `moveStatBuckets` | 10642 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 10681 | —— 手写图表 —— |
| `moveStatMiniSvg` | 10712 |  |
| `moveStatBarsHtml` | 10722 |  |
| `moveStatRankHtml` | 10738 |  |
| `moveStatDistHtml` | 10746 |  |
| `moveStatRingHtml` | 10754 |  |
| `moveStatKpiHtml` | 10762 |  |
| `moveStatDeltaHtml` | 10766 |  |
| `moveStatMetrics` | 10775 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 10784 |  |
| `moveNotifyHtml` | 11204 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 11226 |  |
| `statsWaterPanel` | 11239 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 11308 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 11334 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 11429 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 11464 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 11508 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 11561 |  |
| `quitDailySmoke` | 11635 | 汇总派生值（v107） |
| `quitStartAvg` | 11638 |  |
| `quitNowAvg` | 11647 |  |
| `quitWeekAvgs` | 11653 |  |
| `quitSumCardsHtml` | 11669 |  |
| `quitSumPanel` | 11831 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 11839 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 11868 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 11885 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 11937 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 11948 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 11982 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 12030 |  |
| `quitBaselineModal` | 12047 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 12069 |  |
| `quitHoursStrip` | 12093 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 12115 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 12160 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 12182 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 12205 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 12238 |  |
| `packModal` | 12295 |  |
| `savePackForm` | 12314 |  |
| `backfillModal` | 12353 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 12377 |  |
| `packCfModal` | 12409 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 12423 |  |
| `algoModal` | 12443 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 12544 |  |
| `money` | 12581 |  |
| `moneyNum` | 12585 |  |
| `moneyList` | 12586 |  |
| `moneyTypeLabel` | 12590 |  |
| `moneyStrategyLabel` | 12594 |  |
| `moneyLive` | 12599 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 12605 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 12622 |  |
| `ymNow` | 12633 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 12634 |  |
| `ymLabel` | 12635 |  |
| `ymShort` | 12637 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 12642 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 12659 |  |
| `moneyOrder` | 12733 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 12760 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 12863 |  |
| `subTabsHtml` | 12867 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 12886 |  |
| `moneyFmt` | 12899 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 12901 |  |
| `moneyOverviewView` | 12916 |  |
| `moneyDebtsView` | 12968 |  |
| `moneyDebtsSummaryHtml` | 13015 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 13047 |  |
| `moneyCustomOrderHtml` | 13098 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 13114 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 13155 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 13191 |  |
| `moneyCats` | 13194 |  |
| `moneySum` | 13198 |  |
| `moneyBudgetSplit` | 13203 |  |
| `moneyDailySpentThisMonth` | 13216 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 13225 |  |
| `moneyBudgetView` | 13240 |  |
| `moneyIncomeModal` | 13358 |  |
| `saveMoneyIncome` | 13374 |  |
| `moneyCatModal` | 13391 |  |
| `saveMoneyCat` | 13415 |  |
| `moneySpendModal` | 13435 |  |
| `saveMoneySpend` | 13460 |  |
| `moneyLogView` | 13483 |  |
| `moneySnowModal` | 13514 |  |
| `saveMoneySnow` | 13532 |  |
| `moneyLogModal` | 13549 |  |
| `saveMoneyLog` | 13574 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 13610 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 13615 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 13628 |  |
| `moneyToolsView` | 13676 |  |
| `moneyIntroModal` | 13783 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 13901 |  |
| `moneyDebtModal` | 13926 |  |
| `saveMoneyDebt` | 13984 |  |
| `viewStats` | 14041 |  |
| `statsSegHtml` | 14373 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 14383 |  |
| `bmiCategory` | 14390 |  |
| `weightRecords` | 14399 |  |
| `weightForDate` | 14407 |  |
| `weightInRange` | 14412 |  |
| `weightRangeSwitchHtml` | 14418 |  |
| `weightLineChart` | 14425 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 14509 |  |
| `weightSummaryHtml` | 14518 |  |
| `weightFatPanel` | 14545 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 14582 |  |
| `weightStatsPanel` | 14606 |  |
| `habitSortHtml` | 14648 |  |
| `habitManageRows` | 14657 |  |
| `archivedHabitRows` | 14717 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 14737 |  |
| `medMealRank` | 14747 |  |
| `medSortFn` | 14751 |  |
| `medShortName` | 14761 |  |
| `medRowHtml` | 14769 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 14849 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 14942 |  |
| `isPeriodic` | 14983 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 14991 |  |
| `notifyPlanOf` | 15021 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 15048 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 15058 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 15062 |  |
| `schedWdTagRefresh` | 15067 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 15086 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 15103 |  |
| `schedDueRaw` | 15115 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 15127 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 15139 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 15149 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 15158 |  |
| `habitDueOn` | 15172 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 15191 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 15204 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 15283 |  |
| `viewWeight` | 15301 |  |
| `essayAll` | 15392 |  |
| `essayList` | 15398 |  |
| `essayExcerpt` | 15403 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 15422 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 15426 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 15429 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 15430 |  |
| `mdList` | 15433 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 15437 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 15441 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 15445 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 15447 |  |
| `viewEssays` | 15449 |  |
| `morePagesSheet` | 15495 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 15532 |  |
| `installTipHtml` | 15555 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 15575 |  |
| `icsLoad` | 15580 |  |
| `icsReset` | 15597 |  |
| `icsCopy` | 15621 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 15648 |  |
| `pushLoad` | 15654 |  |
| `pushHookInput` | 15677 |  |
| `pushSave` | 15686 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 15712 |  |
| `pushBoxHtml` | 15730 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 15824 |  |
| `saveModuleNotifyChannels` | 15833 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 15843 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 15850 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 15874 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 15900 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 15907 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 15928 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 15934 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 15949 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 15987 |  |
| `notifyGuardChannelsIn` | 16006 |  |
| `notifyWatchChannelGuards` | 16048 |  |
| `notifyItemsUsingChannel` | 16067 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 16089 |  |
| `mailStateText` | 16094 |  |
| `mailLoad` | 16101 |  |
| `mailValues` | 16119 |  |
| `mailCheck` | 16131 |  |
| `mailSave` | 16144 |  |
| `mailTest` | 16161 |  |
| `siteMailLoad` | 16193 |  |
| `siteMailPanelHtml` | 16207 |  |
| `siteMailSave` | 16259 |  |
| `siteMailTest` | 16282 |  |
| `mailPanelHtml` | 16293 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 16365 |  |
| `installBoxHtml` | 16373 |  |
| `remindPanelHtml` | 16390 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 16434 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 16454 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 16464 |  |
| `noticePanelHtml` | 16483 |  |
| `viewModules` | 16516 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 16554 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 16596 |  |
| `notifyRouteLoad` | 16602 |  |
| `notifyHistoryLoad` | 16642 |  |
| `renderNotifyHistory` | 16657 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 16671 |  |
| `notifyHistoryHtml` | 16730 |  |
| `notifyRoutePanel` | 16758 |  |
| `notifyRouteGlobalHtml` | 16763 |  |
| `notifyBoardOn` | 16792 |  |
| `notifyChannelAllOn` | 16799 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 16809 |  |
| `notifyRouteTplUserBodyHtml` | 16870 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 16961 |  |
| `notifyTplVars` | 16990 |  |
| `notifyTplApply` | 17066 |  |
| `notifyColorHex` | 17073 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 17081 |  |
| `notifyMailCardHtml` | 17096 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 17118 |  |
| `notifyInQuietNow` | 17154 |  |
| `notifyRowChannels` | 17169 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 17183 |  |
| `notifyLocalKind` | 17232 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 17244 |  |
| `notifyPlanFiltered` | 17298 |  |
| `notifyPriClass` | 17321 |  |
| `notifyCardChanRow` | 17326 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 17347 |  |
| `renderNotifyPlanList` | 17385 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 17411 |  |
| `siteTplHtmlBody` | 17419 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 17443 |  |
| `notifySiteTplPreviewHtml` | 17494 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 17509 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 17526 |  |
| `notifySiteTplReset` | 17547 |  |
| `notifySiteTplTest` | 17558 |  |
| `notifyRoutePlanHtml` | 17571 |  |
| `viewNotifyRoute` | 17613 |  |
| `notifyRouteSaveCore` | 17642 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 17672 |  |
| `notifyTplSave` | 17677 |  |
| `notifyTplReset` | 17702 |  |
| `notifyTplResetAll` | 17716 |  |
| `notifyRouteRefreshPlan` | 17746 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 17759 |  |
| `saveNoticeForm` | 17823 |  |
| `noticeSendNow` | 17856 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 17872 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 17916 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 17937 |  |
| `normalizeNavOrder` | 18052 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 18068 |  |
| `siteFooter` | 18088 |  |
| `lpPageCard` | 18119 |  |
| `lpNoteCard` | 18127 |  |
| `landingHtml` | 18132 |  |
| `bootSkelHtml` | 18238 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 18264 |  |
| `updateShell` | 18567 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 18621 |  |
| `bindView` | 18728 |  |
| `bindBoardContext` | 18776 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 18795 |  |
| `cnDate` | 18799 |  |
| `archiveTask` | 18803 |  |
| `unarchiveTask` | 18813 |  |
| `archiveModal` | 18824 |  |
| `taskArchViewModal` | 18860 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 18899 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 18912 |  |
| `reorderTask` | 19005 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 19041 |  |
| `openBreathingModal` | 19046 |  |
| `breathingStart` | 19068 |  |
| `modalInputSnapshot` | 19150 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 19160 |  |
| `openModal` | 19171 |  |
| `closeModal` | 19205 |  |
| `bindTaskForm` | 19232 |  |
| `bindHabitForm` | 19260 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 19322 |  |
| `taskSubsHtml` | 19327 |  |
| `taskFoldOpen` | 19339 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 19345 |  |
| `bindTaskSubs` | 19357 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 19419 |  |
| `prioBadgeCls` | 19425 |  |
| `taskDateLabel` | 19429 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 19443 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 19448 |  |
| `taskLogText` | 19454 |  |
| `taskLogItemHtml` | 19466 |  |
| `taskCommentHtml` | 19471 |  |
| `taskTimelineHtml` | 19485 |  |
| `taskTimelineCount` | 19497 |  |
| `refreshTaskTimeline` | 19500 |  |
| `addTaskComment` | 19511 |  |
| `bindTaskTimeline` | 19528 |  |
| `taskLogAdd` | 19576 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 19584 |  |
| `renderTaskDetail` | 19595 |  |
| `bindTaskDetail` | 19679 |  |
| `taskFormSig` | 19714 |  |
| `isTaskDirty` | 19739 |  |
| `tryTaskClose` | 19753 |  |
| `dtpRangeLabel` | 19771 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 19789 |  |
| `dtpRangeRefresh` | 19798 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 19808 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 19908 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 19950 |  |
| `dtpNextHalf` | 19967 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 19975 |  |
| `dtpPanelDateText` | 19980 |  |
| `dtpTimeVal` | 19992 |  |
| `dtpSetTimeVal` | 19993 |  |
| `dtpIsCross` | 19994 |  |
| `dtpSyncEndTime` | 19996 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 20001 |  |
| `bindDtpEl` | 20031 |  |
| `dtpPickDay` | 20100 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 20122 |  |
| `renderDtpTimeList` | 20139 |  |
| `openDtpTl` | 20166 |  |
| `closeDtpTl` | 20174 |  |
| `dtpApplyTimeInput` | 20181 |  |
| `dtpStepTime` | 20199 |  |
| `renderTaskDtp` | 20209 |  |
| `openTaskDtp` | 20261 |  |
| `closeTaskDtp` | 20292 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 20318 | let popOpenedAt 0 |
| `confirmPopOpen` | 20339 |  |
| `openConfirmPop` | 20344 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 20383 |  |
| `dayTipNextDue` | 20396 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 20405 |  |
| `dayTipQuitHtml` | 20486 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 20539 |  |
| `closeDayTip` | 20566 |  |
| `dayTipOpen` | 20573 |  |
| `scheduleDayTipHide` | 20577 |  |
| `closeConfirmPop` | 20600 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 20609 |  |
| `undoReinsert` | 20617 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 20625 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 20653 |  |
| `initSchedForm` | 20965 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 21011 |  |
| `medFormModal` | 21099 |  |
| `bindMedForm` | 21221 |  |
| `profileModal` | 21287 |  |
| `saveBodyProfileForm` | 21307 |  |
| `weightModal` | 21342 |  |
| `bindWeightForm` | 21377 |  |
| `saveWeightForm` | 21401 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 21445 |  |
| `mdApply` | 21448 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 21452 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 21471 |  |
| `saveEssayForm` | 21497 |  |
| `helpModal` | 21535 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 21558 |  |
| `saveTaskForm` | 21562 |  |
| `saveHabitForm` | 21675 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 21832 |  |
| `bindModuleForm` | 21889 |  |
| `saveModuleForm` | 21915 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 21988 |  |
| `bindWaterPage` | 22002 |  |
| `saveWaterSettings` | 22078 |  |
| `saveWaterNotify` | 22095 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 22135 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 22149 |  |
| `saveBreatheSettings` | 22187 |  |
| `saveBreatheNotify` | 22220 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 22267 |  |
| `moveChanState` | 22300 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 22330 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 22369 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 22682 |  |
| `moveSkippedRecs` | 22768 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 22780 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 22792 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 22803 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 22811 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 22941 |  |
| `moveDataFields` | 23165 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 23172 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 23184 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 23199 |  |
| `saveMoveNotify` | 23326 |  |
| `movePushFixed` | 23341 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 23370 |  |
| `moveSkipConfirm` | 23402 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 23418 |  |
| `moveUndoSport` | 23438 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 23459 |  |
| `moveEditRecord` | 23493 |  |
| `moveDelRecord` | 23499 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 23543 |  |
| `repairBackup` | 23668 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 23675 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 23747 |  |
| `download` | 23753 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 23782 |  |
| `icsFold` | 23786 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 23788 |  |
| `icsLocal` | 23793 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 23797 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 23801 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 23803 |  |
| `buildICS` | 23805 |  |
| `quickAddModal` | 24163 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 24186 |  |
| `nextRepeatDate` | 24196 |  |
| `completeRecurringTask` | 24198 |  |
| `uncompleteRecurringTask` | 24232 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 26153 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2841 | 是 |
| `admin-panel` | 1928 | 是 |
| `admin-user-close` | 2902 | 是 |
| `admin-user-email` | 2941 | 是 |
| `admin-user-name-save` | 2928 | 是 |
| `admin-user-password` | 2935 | 是 |
| `admin-user-status` | 2921 | 是 |
| `algo-open` | 14301 | 是 |
| `app-install` | 15564 | 是 |
| `archive-clear` | 18851 | 是 |
| `archive-open` | 8279 | 是 |
| `board-filter-clear` | 8288 | 是 |
| `board-filter-day` | 8002 | 是 |
| `board-focus` | 8027 | 是 |
| `board-quick` | 8243 | 是 |
| `board-tag` | 8246 | 是 |
| `breathe-goto` | 11318 | 是 |
| `breathing-start` | 7223 | 是 |
| `cal-mode` | 8704 | 是 |
| `cal-today` | 9253 | 是 |
| `card-move` | 7814 | 是 |
| `card-sort` | 7918 | 是 |
| `card-sort-reset` | 7917 | 是 |
| `cd-cat` | 8859 | 是 |
| `cd-del` | 8778 | 是 |
| `cd-edit` | 8776 | 是 |
| `cd-new` | 8818 | 是 |
| `cd-pin` | 8772 | 是 |
| `cd-rd` | 8850 | 是 |
| `cd-rep` | 8864 | 是 |
| `cd-swatch` | 8868 | 是 |
| `cd-toggle` | 8774 | 是 |
| `clear-done` | 8278 | 是 |
| `close-modal` | 2344 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2754 | 是 |
| `cloud-login` | 1652 | 是 |
| `cloud-logout` | 1929 | 是 |
| `cloud-register` | 1941 | 是 |
| `cloud-retry` | 1942 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4906 | 是 |
| `crave-backfill` | 6750 | 是 |
| `crave-clear` | 9714 | 是 |
| `crave-clear-day` | 12134 | 是 |
| `crave-del` | 6648 | 是 |
| `crave-resist` | 6472 | 是 |
| `crave-set-s` | 6636 | 是 |
| `crave-set-tag` | 6631 | 是 |
| `crave-smoke` | 6470 | 是 |
| `crave-tag` | 6485 | 是 |
| `crave-undo` | 6490 | 是 |
| `date-shift` | 7890 | 是 |
| `date-today` | 7883 | 是 |
| `day-tip` | 4401 | 是 |
| `day-tip-go` | 20479 | 是 |
| `essay-del` | 15469 | 是 |
| `essay-edit` | 15468 | 是 |
| `essay-md-toggle` | 21490 | 是 |
| `essay-new` | 15483 | 是 |
| `essay-tag-filter` | 15459 | 是 |
| `essay-view` | 15461 | 是 |
| `export-csv` | 16443 | 是 |
| `export-json` | 16441 | 是 |
| `forgot-password` | 2342 | 是 |
| `habit-archive` | 14710 | 是 |
| `habit-dec` | 6392 | 是 |
| `habit-del` | 14711 | 是 |
| `habit-edit` | 14708 | 是 |
| `habit-inc` | 6395 | 是 |
| `habit-new` | 15288 | 是 |
| `habit-no` | 6411 | 是 |
| `habit-ok` | 6414 | 是 |
| `habit-restore` | 14723 | 是 |
| `habit-set` | 6385 | 是 |
| `habit-sort` | 14652 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3216 | 是 |
| `history-preview` | 3181 | 是 |
| `history-restore` | 3182 | 是 |
| `ics-copy` | 16415 | 是 |
| `ics-export` | 16417 | 是 |
| `ics-reset` | 16416 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 15565 | 是 |
| `mail-cancel` | 16352 | 是 |
| `mail-off` | 16353 | 是 |
| `mail-save` | 16351 | 是 |
| `mail-test` | 16168 | 是 |
| `med-card-next` | 7459 | 是 |
| `med-card-pick` | 7446 | 是 |
| `med-card-prev` | 7451 | 是 |
| `med-del` | 14843 | 是 |
| `med-edit` | 14839 | 是 |
| `med-new` | 7394 | 是 |
| `med-next` | 7383 | 是 |
| `med-open` | 7387 | 是 |
| `med-prn` | 7569 | 是 |
| `med-prn-undo` | 7570 | 是 |
| `med-toggle` | 14840 | 是 |
| `module-edit` | 9713 | 是 |
| `module-toggle` | 16537 | 是 |
| `money-cat-del` | 13315 | 是 |
| `money-cat-new` | 13915 | 是 |
| `money-debt-del` | 12999 | 是 |
| `money-debt-edit` | 12998 | 是 |
| `money-debt-new` | 12921 | 是 |
| `money-extra-save` | 13070 | 是 |
| `money-income-del` | 13298 | 是 |
| `money-income-new` | 13914 | 是 |
| `money-intro` | 13913 | 是 |
| `money-loan-calc` | 13727 | 是 |
| `money-log-new` | 13490 | 是 |
| `money-log-undo` | 13504 | 是 |
| `money-notify-day` | 13762 | 是 |
| `money-notify-save` | 13768 | 是 |
| `money-notify-toggle` | 13756 | 是 |
| `money-order-move` | 13103 | 是 |
| `money-plan-toggle` | 13171 | 是 |
| `money-rate-calc` | 13686 | 是 |
| `money-snow-del` | 13088 | 是 |
| `money-snow-new` | 13092 | 是 |
| `money-spend-del` | 13346 | 是 |
| `money-spend-new` | 13916 | 是 |
| `money-spend-ym` | 13336 | 是 |
| `money-strategy` | 13058 | 是 |
| `month-shift` | 9250 | 是 |
| `month-summary` | 9465 | 是 |
| `more-go` | 15506 | 是 |
| `more-open` | 18709 | 是 |
| `move-add-rec` | 10253 | 是 |
| `move-del` | 10401 | 是 |
| `move-do` | 10360 | 是 |
| `move-edit` | 10400 | 是 |
| `move-fill` | 10354 | 是 |
| `move-goto` | 7108 | 是 |
| `move-log` | 10399 | 是 |
| `move-new` | 10254 | 是 |
| `move-rec` | 10377 | 是 |
| `move-skip` | 23110 | 是 |
| `move-skip-ok` | 23413 | 是 |
| `move-stat-metric` | 10908 | 是 |
| `move-stat-mode` | 10813 | 是 |
| `move-stat-range` | 10830 | 是 |
| `move-undo` | 10356 | 是 |
| `nav-reset` | 17909 | 是 |
| `notice-del` | 16497 | 是 |
| `notice-edit` | 16496 | 是 |
| `notice-new` | 16502 | 是 |
| `notice-send` | 16493 | 是 |
| `notice-toggle` | 16494 | 是 |
| `notice-wk` | 17766 | 是 |
| `notify-board-ch` | 16817 | 是 |
| `notify-board-toggle` | 16829 | 是 |
| `notify-channel-master` | 16854 | 是 |
| `notify-global-toggle` | 16777 | 是 |
| `notify-hist-refresh` | 16753 | 是 |
| `notify-item` | 5813 | 是 |
| `notify-more` | 5875 | 是 |
| `notify-off` | 16402 | 是 |
| `notify-on` | 16403 | 是 |
| `notify-plan-clear` | 17607 | 是 |
| `notify-plan-item` | 17366 | 是 |
| `notify-plan-refresh` | 17608 | 是 |
| `notify-quiet-toggle` | 16844 | 是 |
| `notify-readall` | 5870 | 是 |
| `notify-site-mailmode` | 17473 | 是 |
| `notify-site-reset` | 17484 | 是 |
| `notify-site-save` | 17482 | 是 |
| `notify-site-scene` | 17456 | 是 |
| `notify-site-test` | 17483 | 是 |
| `notify-site-var` | 17468 | 是 |
| `notify-tpl-insert` | 16937 | 是 |
| `notify-tpl-mailmode` | 16943 | 是 |
| `notify-tpl-reset` | 16953 | 是 |
| `notify-tpl-reset-all` | 16954 | 是 |
| `notify-tpl-save` | 16952 | 是 |
| `notify-tpl-scene` | 16880 | 是 |
| `notify-tpl-tab` | 16975 | 是 |
| `pack-cf-edit` | 6759 | 是 |
| `pack-cf-ok` | 6758 | 是 |
| `pack-del` | 12274 | 是 |
| `pack-edit` | 12273 | 是 |
| `pack-fold` | 12282 | 是 |
| `pack-more` | 12287 | 是 |
| `pack-new` | 9715 | 是 |
| `pack-open` | 3648 | 是 |
| `pack-stat-dim` | 12210 | 是 |
| `pick-day` | 9214 | 是 |
| `pick-week-day` | 7628 | 是 |
| `print-summary` | 9681 | 是 |
| `profile-edit` | 15315 | 是 |
| `profile-save` | 2740 | 是 |
| `push-cancel` | 15766 | 是 |
| `push-edit` | 15767 | 是 |
| `push-off` | 15769 | 是 |
| `push-refresh` | 15770 | 是 |
| `push-save` | 15765 | 是 |
| `push-test` | 15768 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6505 | 是 |
| `quit-baseline` | 12009 | 是 |
| `quit-compare-dim` | 11954 | 是 |
| `quit-day-tip` | 11482 | 是 |
| `quit-dec` | 6515 | 是 |
| `quit-mark` | 6521 | 是 |
| `quit-month-shift` | 11491 | 是 |
| `quit-month-today` | 11494 | 是 |
| `quit-tl-toggle` | 12012 | 是 |
| `quit-trend-range` | 11546 | 是 |
| `reg-send-code` | 2485 | 是 |
| `remind-dismiss` | 5912 | 是 |
| `remind-go` | 5911 | 是 |
| `reset` | 16444 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4934 | 是 |
| `set-breathe-range` | 9903 | 是 |
| `set-layout` | 17944 | 是 |
| `set-mode` | 17972 | 是 |
| `set-mood` | 7869 | 是 |
| `set-stats-range` | 14305 | 是 |
| `set-weight-range` | 14420 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 16252 | 是 |
| `site-mail-test` | 16253 | 是 |
| `stats-log-toggle` | 14265 | 是 |
| `stats-quit-fold` | 14359 | 是 |
| `stats-weight-range` | 14616 | 是 |
| `stock-check` | 14914 | 是 |
| `stock-check-save` | 4019 | 是 |
| `subtab` | 12870 | 是 |
| `sync-dismiss` | 2010 | 是 |
| `task-arch-view` | 18837 | 是 |
| `task-archive` | 8073 | 是 |
| `task-archive-del` | 18839 | 是 |
| `task-cancel` | 19894 | 是 |
| `task-del` | 8137 | 是 |
| `task-done-toggle` | 19669 | 是 |
| `task-edit` | 7602 | 是 |
| `task-md-toggle` | 19836 | 是 |
| `task-move` | 8133 | 是 |
| `task-new` | 8261 | 是 |
| `task-range` | 8199 | 是 |
| `task-restore` | 8135 | 是 |
| `task-toggle` | 7593 | 是 |
| `task-unarchive` | 18838 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7849 | 是 |
| `today-expand` | 7850 | 是 |
| `water-goto` | 11275 | 是 |
| `week-shift` | 9104 | 是 |
| `week-today` | 9107 | 是 |
| `weight-del` | 15343 | 是 |
| `weight-edit` | 15342 | 是 |
| `weight-new` | 15349 | 是 |
| `wk-open` | 9059 | 是 |
