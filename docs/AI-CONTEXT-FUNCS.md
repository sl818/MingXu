# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 144 |  |
| `switchRowHtml` | 150 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 156 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 193 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 205 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 370 |  |
| `migrateColors` | 442 |  |
| `migratePinned` | 455 |  |
| `migrateStock` | 466 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 494 |  |
| `migrateQuitHabit` | 534 |  |
| `ensureBreathingHabit` | 545 |  |
| `normalizeBodyProfile` | 590 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 601 |  |
| `normalizeWeightRecord` | 606 |  |
| `normalizeEssayTags` | 632 |  |
| `normalizeEssayRecord` | 642 |  |
| `isPlainObject` | 660 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 670 |  |
| `moduleKeyOf` | 673 |  |
| `breatheDefaultTimes` | 682 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 691 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 693 |  |
| `seedModules` | 735 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 795 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 923 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 983 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1092 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1117 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1130 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1153 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1164 |  |
| `normalizeChecks` | 1181 |  |
| `normalizeSkips` | 1204 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1221 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1248 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1274 |  |
| `ensureStateMaps` | 1283 |  |
| `migrateQuitCravings` | 1313 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1351 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1365 |  |
| `normalizeNotices` | 1381 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1427 |  |
| `cdCatName` | 1431 |  |
| `cdColorOk` | 1436 |  |
| `normalizeCountdowns` | 1440 |  |
| `normalizeState` | 1487 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1496 |  |
| `loadLegacyState` | 1538 |  |
| `clearLegacyState` | 1548 |  |
| `goHome` | 1650 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1762 |  |
| `persistCloudMeta` | 1768 |  |
| `resetLocalForAccount` | 1781 |  |
| `save` | 1794 |  |
| `cloudOnLocalChange` | 1804 |  |
| `cloudApi` | 1823 |  |
| `cloudFetchMe` | 1863 |  |
| `cloudStatusText` | 1889 |  |
| `cloudPanelHtml` | 1894 |  |
| `updateSyncIndicator` | 1945 |  |
| `cloudRefreshUI` | 2003 |  |
| `cloudApplyRemote` | 2014 |  |
| `cloudSyncFromServer` | 2043 |  |
| `cloudPush` | 2111 |  |
| `mergeMoveModule` | 2190 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2235 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2237 |  |
| `cloudInit` | 2275 |  |
| `regLabel` | 2308 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2315 |  |
| `forgotPasswordModal` | 2340 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2356 |  |
| `passwordResetModal` | 2385 |  |
| `cloudDoReset` | 2402 |  |
| `checkResetToken` | 2435 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2445 |  |
| `registerSendCode` | 2493 |  |
| `cloudDoLogin` | 2527 |  |
| `cloudDoRegister` | 2582 |  |
| `cloudLogout` | 2667 |  |
| `cloudAccountModal` | 2711 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2748 |  |
| `cloudDoChangePassword` | 2773 |  |
| `adminPanelHtml` | 2804 |  |
| `openAdminPanel` | 2856 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2879 |  |
| `adminUserUpdate` | 2950 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2968 |  |
| `adminDoResetPassword` | 2982 |  |
| `adminDoResetEmail` | 3003 |  |
| `adminDoToggleStatus` | 3021 |  |
| `adminSaveSettings` | 3059 |  |
| `flushPendingSave` | 3091 |  |
| `cloudManualSync` | 3110 |  |
| `historyReasonLabel` | 3127 |  |
| `historyDate` | 3131 |  |
| `historyModal` | 3137 |  |
| `loadHistoryList` | 3154 |  |
| `historyPreviewModal` | 3180 |  |
| `restoreHistory` | 3214 |  |
| `cloudMaybePull` | 3239 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3246 |  |
| `isSkipped` | 3252 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3256 |  |
| `setCount` | 3267 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3306 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3312 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3317 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3324 |  |
| `isMultiSlip` | 3332 | 戒除的打卡方式（v79） |
| `quitWord` | 3336 |  |
| `craveCn` | 3338 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3343 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3353 |  |
| `tsDay` | 3357 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3358 |  |
| `dtLocalVal` | 3360 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3361 |  |
| `cravingsOf` | 3367 |  |
| `dayCravings` | 3370 |  |
| `lastSmokeTs` | 3373 |  |
| `quitStartDay` | 3379 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3386 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3394 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3396 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3414 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3422 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3426 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3436 |  |
| `spanOf` | 3465 |  |
| `currentSpan` | 3467 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3473 |  |
| `packUsed` | 3475 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3478 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3485 | 还没轮到的包 库存 |
| `spanOnDay` | 3491 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3501 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3511 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3519 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3524 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3531 |  |
| `packSpanEnd` | 3542 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3545 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3550 |  |
| `packCompareLine` | 3552 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3567 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3588 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3598 |  |
| `addCraving` | 3609 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3678 |  |
| `logHabit` | 3688 |  |
| `logMed` | 3700 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3714 |  |
| `isPrn` | 3717 |  |
| `cnCount` | 3724 |  |
| `mealLabelOf` | 3727 |  |
| `offsetText` | 3731 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3741 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3752 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3765 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3778 |  |
| `medDoseSlots` | 3779 |  |
| `medActiveOn` | 3782 |  |
| `medScheduledFor` | 3789 |  |
| `medScheduledCount` | 3800 |  |
| `doseAt` | 3803 |  |
| `medTakenFor` | 3808 |  |
| `medTakenCount` | 3811 |  |
| `medAllTaken` | 3814 |  |
| `medNextDose` | 3818 |  |
| `hasMedDoses` | 3821 |  |
| `prnKeys` | 3825 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3836 |  |
| `medStockBase` | 3844 |  |
| `medStockUsed` | 3852 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3870 |  |
| `medStockDays` | 3875 |  |
| `medStockLabel` | 3882 |  |
| `medStockBaseLabel` | 3890 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3899 |  |
| `saveStockCheck` | 3901 |  |
| `medCourseLabelOn` | 3903 |  |
| `medCourseLabel` | 3922 |  |
| `takeDose` | 3925 |  |
| `undoDose` | 3937 |  |
| `hasRecords` | 3948 |  |
| `met` | 3961 |  |
| `activeHabits` | 3991 |  |
| `assessmentHabits` | 4002 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4013 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4022 |  |
| `rateOver` | 4028 |  |
| `statsRangeDays` | 4040 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4042 |  |
| `overallStreak` | 4047 |  |
| `habitStreak` | 4053 |  |
| `shiftDay` | 4063 |  |
| `streakOn` | 4066 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4109 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4144 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4154 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4194 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4202 |  |
| `habitWeekDone` | 4205 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4209 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4210 |  |
| `deadlineDiff` | 4213 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4218 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4222 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4226 |  |
| `habitPulse` | 4229 |  |
| `habitStateText` | 4232 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4233 |  |
| `archivedTasks` | 4237 |  |
| `pendingTasks` | 4242 |  |
| `taskRepeatLabel` | 4248 |  |
| `dueText` | 4253 |  |
| `greet` | 4266 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4311 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4316 |  |
| `ring` | 4319 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4345 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4347 |  |
| `searchTextOf` | 4393 |  |
| `searchResults` | 4397 |  |
| `searchHighlight` | 4410 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4428 |  |
| `parseCommand` | 4441 |  |
| `runCommand` | 4502 |  |
| `searchBodyHtml` | 4571 |  |
| `openSearch` | 4611 |  |
| `searchSyncCount` | 4633 |  |
| `searchRerenderBody` | 4649 |  |
| `closeSearch` | 4656 |  |
| `searchLocate` | 4671 |  |
| `searchGo` | 4681 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4734 |  |
| `remindItems` | 4742 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 4921 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5079 |  |
| `notifyLogLater` | 5083 |  |
| `notifyLogNorm` | 5089 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5117 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5135 |  |
| `notifyLogUnreadCount` | 5141 |  |
| `notifyLogAtFor` | 5149 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5158 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5173 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5237 |  |
| `notifyLogReadAll` | 5253 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5267 |  |
| `notifyLogDayLabel` | 5285 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5311 | let cfLive 0 |
| `confettiDone` | 5400 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5418 |  |
| `taskFxRun` | 5420 |  |
| `heroNotifyEntryHtml` | 5426 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5441 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5458 |  |
| `notifyCenterHtml` | 5476 |  |
| `notifyCenterRefresh` | 5533 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5539 |  |
| `remindBannerHtml` | 5551 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5570 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5581 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5596 |  |
| `notifyWanted` | 5603 |  |
| `notifyState` | 5608 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5614 |  |
| `notifyMarkSent` | 5621 |  |
| `notifyEnable` | 5629 |  |
| `notifyDisable` | 5651 |  |
| `remindKind` | 5660 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5672 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5678 |  |
| `notifyPing` | 5708 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5745 |  |
| `isStandalone` | 5750 |  |
| `installApp` | 5755 |  |
| `installTipDismissed` | 5768 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5793 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5802 |  |
| `notify` | 5807 |  |
| `startNbar` | 5861 |  |
| `pauseNbar` | 5868 |  |
| `resumeNbar` | 5876 |  |
| `restartNbar` | 5885 |  |
| `removeNbar` | 5897 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 5905 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 5947 |  |
| `habitCard` | 5949 |  |
| `craveTagModal` | 5954 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 5960 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6103 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6117 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6129 |  |
| `isArchived` | 6133 |  |
| `doseTimes` | 6137 |  |
| `humanDuration` | 6149 |  |
| `waterTimesN` | 6159 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6160 |  |
| `waterGoalMl` | 6161 |  |
| `waterMlOf` | 6162 |  |
| `waterLastAt` | 6163 |  |
| `waterDayTimes` | 6165 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6168 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6171 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6174 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6179 |  |
| `moveMonthCount` | 6194 |  |
| `moveLastText` | 6196 |  |
| `moveUsualTime` | 6199 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6201 |  |
| `moveRingHtml` | 6203 |  |
| `moveCardHtml` | 6205 |  |
| `fmtDur` | 6207 |  |
| `habitTotalCount` | 6214 |  |
| `breathWavePath` | 6221 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6236 |  |
| `breathingCard` | 6240 |  |
| `vitalCard` | 6323 |  |
| `medCard` | 6437 |  |
| `medSheetHtml` | 6439 |  |
| `taskRow` | 6441 |  |
| `weekPanel` | 6443 |  |
| `heroWeekPanel` | 6485 |  |
| `railWeekHtml` | 6525 | 右栏：本周概览 |
| `railRemindHtml` | 6558 | 右栏：下一次用药提醒 |
| `viewToday` | 6593 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 6805 |  |
| `boardMdText` | 6807 |  |
| `boardMiniCalHtml` | 6809 |  |
| `boardUpcomingHtml` | 6811 |  |
| `taskDetailHtml` | 6814 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 6817 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 6821 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 6823 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 6832 |  |
| `taskStats` | 6834 |  |
| `taskStatsPanel` | 6836 |  |
| `viewBoard` | 6838 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 6843 |  |
| `quitPanelBody` | 6851 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 6853 |  |
| `monthHabitRowsHtml` | 6903 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 6906 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 6954 |  |
| `dayTasks` | 6980 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 6994 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 7001 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 7010 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 7012 |  |
| `taskHitsDay` | 7017 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 7020 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 7024 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 7030 |  |
| `cdCycle` | 7034 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 7037 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 7038 |  |
| `cdColorOf` | 7039 |  |
| `cdCard` | 7043 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 7045 |  |
| `viewCountdown` | 7049 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 7053 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 7055 |  |
| `cdSyncSwatches` | 7059 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 7061 |  |
| `viewCalendar` | 7065 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 7067 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 7100 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 7105 |  |
| `medAdherenceRange` | 7107 |  |
| `medAdherenceMoM` | 7111 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 7113 |  |
| `monthReviewBody` | 7115 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 7127 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 7137 |  |
| `openMonthSummary` | 7139 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 7144 |  |
| `quitPageHead` | 7148 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 7150 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 7162 | let breatheStatRange 7 |
| `breatheGroups` | 7163 |  |
| `breatheCycles` | 7164 |  |
| `breatheHead` | 7166 |  |
| `breatheBenefitsHtml` | 7168 |  |
| `breatheSettingsHtml` | 7170 |  |
| `breatheRangeAgg` | 7173 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 7177 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 7180 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 7182 |  |
| `viewBreathe` | 7184 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 7187 |  |
| `waterBenefitsHtml` | 7189 |  |
| `waterSettingsHtml` | 7191 |  |
| `waterHourBuckets` | 7194 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 7196 |  |
| `waterNotifyHtml` | 7198 |  |
| `viewWater` | 7200 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 7202 |  |
| `moveSports` | 7203 |  |
| `moveRecords` | 7204 |  |
| `moveSportById` | 7205 |  |
| `moveTargetOf` | 7207 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 7209 | 某运动在某天的记录 |
| `moveProgress` | 7211 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 7212 |  |
| `movePendingRec` | 7215 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 7217 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 7218 |  |
| `moveMet` | 7224 | 运动模块整体达标。 |
| `moveFreqText` | 7232 |  |
| `moveHead` | 7234 |  |
| `moveSportRingHtml` | 7236 |  |
| `moveSportCardHtml` | 7238 |  |
| `moveSportsHtml` | 7240 |  |
| `moveRecSummary` | 7243 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 7245 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 7255 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 7258 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 7273 |  |
| `moveStatBounds` | 7277 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 7278 |  |
| `moveStatVolume` | 7279 |  |
| `moveStatMetricVal` | 7280 |  |
| `moveStatDayScore` | 7283 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 7284 |  |
| `moveStatBuckets` | 7286 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 7289 | —— 手写图表 —— |
| `moveStatMiniSvg` | 7290 |  |
| `moveStatBarsHtml` | 7291 |  |
| `moveStatRankHtml` | 7292 |  |
| `moveStatDistHtml` | 7293 |  |
| `moveStatRingHtml` | 7294 |  |
| `moveStatKpiHtml` | 7295 |  |
| `moveStatDeltaHtml` | 7296 |  |
| `moveStatMetrics` | 7298 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 7300 |  |
| `moveNotifyHtml` | 7306 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 7308 |  |
| `statsWaterPanel` | 7313 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 7317 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 7323 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 7329 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 7332 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 7337 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 7339 |  |
| `quitDailySmoke` | 7352 | 汇总派生值（v107） |
| `quitStartAvg` | 7353 |  |
| `quitNowAvg` | 7354 |  |
| `quitWeekAvgs` | 7355 |  |
| `quitSumCardsHtml` | 7357 |  |
| `quitSumPanel` | 7360 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 7366 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 7369 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 7372 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 7375 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 7378 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 7381 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 7383 |  |
| `quitBaselineModal` | 7386 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 7387 |  |
| `quitHoursStrip` | 7391 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 7395 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 7410 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 7413 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 7416 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 7418 |  |
| `packModal` | 7419 |  |
| `savePackForm` | 7421 |  |
| `backfillModal` | 7425 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 7427 |  |
| `packCfModal` | 7430 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 7432 |  |
| `algoModal` | 7439 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 7447 |  |
| `money` | 7484 |  |
| `moneyNum` | 7488 |  |
| `moneyList` | 7489 |  |
| `moneyTypeLabel` | 7493 |  |
| `moneyStrategyLabel` | 7497 |  |
| `moneyLive` | 7502 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 7508 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 7525 |  |
| `ymNow` | 7536 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 7537 |  |
| `ymLabel` | 7538 |  |
| `ymShort` | 7540 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 7545 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 7562 |  |
| `moneyOrder` | 7636 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 7663 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 7766 |  |
| `subTabsHtml` | 7770 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 7789 |  |
| `moneyFmt` | 7793 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 7795 |  |
| `moneyOverviewView` | 7797 |  |
| `moneyDebtsView` | 7799 |  |
| `moneyDebtsSummaryHtml` | 7803 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 7812 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 7815 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 7818 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 7821 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 7830 |  |
| `moneyCats` | 7831 |  |
| `moneySum` | 7832 |  |
| `moneyBudgetSplit` | 7833 |  |
| `moneyDailySpentThisMonth` | 7836 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 7837 |  |
| `moneyBudgetView` | 7839 |  |
| `moneyIncomeModal` | 7841 |  |
| `saveMoneyIncome` | 7843 |  |
| `moneyCatModal` | 7845 |  |
| `saveMoneyCat` | 7847 |  |
| `moneySpendModal` | 7849 |  |
| `saveMoneySpend` | 7851 |  |
| `moneyLogView` | 7853 |  |
| `moneySnowModal` | 7855 |  |
| `saveMoneySnow` | 7857 |  |
| `moneyLogModal` | 7859 |  |
| `saveMoneyLog` | 7861 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 7870 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 7875 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 7877 |  |
| `moneyToolsView` | 7879 |  |
| `moneyIntroModal` | 7884 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 7886 |  |
| `moneyDebtModal` | 7888 |  |
| `saveMoneyDebt` | 7890 |  |
| `viewStats` | 7916 |  |
| `statsSegHtml` | 7919 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 7962 |  |
| `bmiCategory` | 7969 |  |
| `weightRecords` | 7978 |  |
| `weightForDate` | 7986 |  |
| `weightInRange` | 7991 |  |
| `weightRangeSwitchHtml` | 7997 |  |
| `weightLineChart` | 8000 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 8002 |  |
| `weightSummaryHtml` | 8004 |  |
| `weightFatPanel` | 8008 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 8010 |  |
| `weightStatsPanel` | 8015 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 8021 |  |
| `habitManageRows` | 8023 |  |
| `archivedHabitRows` | 8025 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 8028 |  |
| `medMealRank` | 8030 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 8031 |  |
| `medShortName` | 8033 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 8036 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 8038 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 8059 |  |
| `isPeriodic` | 8100 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 8108 |  |
| `notifyPlanOf` | 8138 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 8165 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 8175 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 8176 |  |
| `schedWdTagRefresh` | 8178 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 8181 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 8182 |  |
| `schedDueRaw` | 8186 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 8198 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 8210 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 8220 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 8229 |  |
| `habitDueOn` | 8243 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 8262 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 8265 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 8267 |  |
| `viewWeight` | 8269 |  |
| `essayAll` | 8295 |  |
| `essayList` | 8301 |  |
| `essayExcerpt` | 8306 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 8325 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 8329 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 8332 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 8333 |  |
| `mdList` | 8336 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 8340 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 8344 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 8348 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 8350 |  |
| `viewEssays` | 8352 |  |
| `morePagesSheet` | 8398 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 8435 |  |
| `installTipHtml` | 8458 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 8478 |  |
| `icsLoad` | 8483 |  |
| `icsReset` | 8500 |  |
| `icsCopy` | 8524 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 8551 |  |
| `pushLoad` | 8557 |  |
| `pushHookInput` | 8580 |  |
| `pushSave` | 8589 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 8615 |  |
| `pushBoxHtml` | 8633 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 8727 |  |
| `saveModuleNotifyChannels` | 8736 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 8746 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 8753 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 8777 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 8803 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 8810 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 8831 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 8837 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 8852 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 8890 |  |
| `notifyGuardChannelsIn` | 8909 |  |
| `notifyWatchChannelGuards` | 8951 |  |
| `notifyItemsUsingChannel` | 8970 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 8992 |  |
| `mailStateText` | 8997 |  |
| `mailLoad` | 9004 |  |
| `mailValues` | 9022 |  |
| `mailCheck` | 9034 |  |
| `mailSave` | 9047 |  |
| `mailTest` | 9064 |  |
| `siteMailLoad` | 9096 |  |
| `siteMailPanelHtml` | 9110 |  |
| `siteMailSave` | 9162 |  |
| `siteMailTest` | 9185 |  |
| `mailPanelHtml` | 9196 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 9268 |  |
| `installBoxHtml` | 9276 |  |
| `remindPanelHtml` | 9293 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 9337 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 9357 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 9367 |  |
| `noticePanelHtml` | 9386 |  |
| `viewModules` | 9419 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 9457 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 9499 |  |
| `notifyRouteLoad` | 9505 |  |
| `notifyHistoryLoad` | 9545 |  |
| `renderNotifyHistory` | 9560 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 9574 |  |
| `notifyHistoryHtml` | 9633 |  |
| `notifyRoutePanel` | 9661 |  |
| `notifyRouteGlobalHtml` | 9666 |  |
| `notifyBoardOn` | 9695 |  |
| `notifyChannelAllOn` | 9702 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 9712 |  |
| `notifyRouteTplUserBodyHtml` | 9773 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 9864 |  |
| `notifyTplVars` | 9893 |  |
| `notifyTplApply` | 9969 |  |
| `notifyColorHex` | 9976 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 9984 |  |
| `notifyMailCardHtml` | 9999 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 10021 |  |
| `notifyInQuietNow` | 10057 |  |
| `notifyRowChannels` | 10072 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 10086 |  |
| `notifyLocalKind` | 10135 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 10147 |  |
| `notifyPlanFiltered` | 10201 |  |
| `notifyPriClass` | 10224 |  |
| `notifyCardChanRow` | 10229 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 10250 |  |
| `renderNotifyPlanList` | 10288 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 10314 |  |
| `siteTplHtmlBody` | 10322 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 10346 |  |
| `notifySiteTplPreviewHtml` | 10397 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 10412 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 10429 |  |
| `notifySiteTplReset` | 10450 |  |
| `notifySiteTplTest` | 10461 |  |
| `notifyRoutePlanHtml` | 10474 |  |
| `viewNotifyRoute` | 10516 |  |
| `notifyRouteSaveCore` | 10545 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 10575 |  |
| `notifyTplSave` | 10580 |  |
| `notifyTplReset` | 10605 |  |
| `notifyTplResetAll` | 10619 |  |
| `notifyRouteRefreshPlan` | 10649 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 10662 |  |
| `saveNoticeForm` | 10726 |  |
| `noticeSendNow` | 10759 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 10775 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 10819 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 10840 |  |
| `normalizeNavOrder` | 10955 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 10971 |  |
| `siteFooter` | 10991 |  |
| `lpPageCard` | 11022 |  |
| `lpNoteCard` | 11030 |  |
| `landingHtml` | 11035 |  |
| `bootSkelHtml` | 11141 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 11167 |  |
| `updateShell` | 11470 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 11524 |  |
| `bindView` | 11631 |  |
| `bindBoardContext` | 11679 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 11684 |  |
| `cnDate` | 11686 |  |
| `archiveTask` | 11689 |  |
| `unarchiveTask` | 11691 |  |
| `archiveModal` | 11693 |  |
| `taskArchViewModal` | 11697 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 11703 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 11705 |  |
| `reorderTask` | 11707 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 11715 |  |
| `openBreathingModal` | 11720 |  |
| `breathingStart` | 11742 |  |
| `modalInputSnapshot` | 11824 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 11834 |  |
| `openModal` | 11845 |  |
| `closeModal` | 11879 |  |
| `bindTaskForm` | 11906 |  |
| `bindHabitForm` | 11908 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 11913 |  |
| `taskSubsHtml` | 11915 |  |
| `taskFoldOpen` | 11919 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 11921 |  |
| `bindTaskSubs` | 11923 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 11931 |  |
| `prioBadgeCls` | 11933 |  |
| `taskDateLabel` | 11935 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 11943 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 11944 |  |
| `taskLogText` | 11945 |  |
| `taskLogItemHtml` | 11946 |  |
| `taskCommentHtml` | 11947 |  |
| `taskTimelineHtml` | 11948 |  |
| `taskTimelineCount` | 11949 |  |
| `refreshTaskTimeline` | 11950 |  |
| `addTaskComment` | 11951 |  |
| `bindTaskTimeline` | 11952 |  |
| `taskLogAdd` | 11954 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 11955 |  |
| `renderTaskDetail` | 11957 |  |
| `bindTaskDetail` | 11959 |  |
| `taskFormSig` | 11965 |  |
| `isTaskDirty` | 11967 |  |
| `tryTaskClose` | 11969 |  |
| `dtpRangeLabel` | 11973 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 11975 |  |
| `dtpRangeRefresh` | 11978 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 11981 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 11984 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 11994 | let dtpEl null, dtpAnchor null |
| `dtpNextHalf` | 11997 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 11999 |  |
| `dtpPanelDateText` | 12001 |  |
| `dtpTimeVal` | 12003 |  |
| `dtpSetTimeVal` | 12004 |  |
| `dtpIsCross` | 12005 |  |
| `dtpSyncEndTime` | 12007 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 12009 |  |
| `bindDtpEl` | 12011 |  |
| `dtpPickDay` | 12014 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 12016 |  |
| `renderDtpTimeList` | 12018 |  |
| `openDtpTl` | 12020 |  |
| `closeDtpTl` | 12022 |  |
| `dtpApplyTimeInput` | 12024 |  |
| `dtpStepTime` | 12026 |  |
| `renderTaskDtp` | 12028 |  |
| `openTaskDtp` | 12030 |  |
| `closeTaskDtp` | 12032 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 12087 | let popOpenedAt 0 |
| `confirmPopOpen` | 12108 |  |
| `openConfirmPop` | 12113 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 12152 |  |
| `dayTipNextDue` | 12165 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 12174 |  |
| `dayTipQuitHtml` | 12255 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 12281 |  |
| `closeDayTip` | 12308 |  |
| `dayTipOpen` | 12315 |  |
| `scheduleDayTipHide` | 12319 |  |
| `closeConfirmPop` | 12342 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 12351 |  |
| `undoReinsert` | 12359 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 12367 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 12374 |  |
| `initSchedForm` | 12536 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 12538 |  |
| `medFormModal` | 12540 |  |
| `bindMedForm` | 12542 |  |
| `profileModal` | 12544 |  |
| `saveBodyProfileForm` | 12546 |  |
| `weightModal` | 12548 |  |
| `bindWeightForm` | 12550 |  |
| `saveWeightForm` | 12552 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 12556 |  |
| `mdApply` | 12559 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 12563 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 12582 |  |
| `saveEssayForm` | 12608 |  |
| `helpModal` | 12646 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 12669 |  |
| `saveTaskForm` | 12671 |  |
| `saveHabitForm` | 12673 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 12769 |  |
| `bindModuleForm` | 12826 |  |
| `saveModuleForm` | 12852 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 12925 |  |
| `bindWaterPage` | 12927 |  |
| `saveWaterSettings` | 12929 |  |
| `saveWaterNotify` | 12931 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 12936 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 12938 |  |
| `saveBreatheSettings` | 12940 |  |
| `saveBreatheNotify` | 12942 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 12950 | 渠道能力检测（v177）：勾选渠道时如实告诉用户「这个渠道现在能不能真的收到」。 |
| `moveChanState` | 12954 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 12958 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 12962 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 12964 |  |
| `moveSkippedRecs` | 12970 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 12973 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 12976 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 12978 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 12980 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 12982 |  |
| `moveDataFields` | 12986 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 12988 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 12990 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 12992 |  |
| `saveMoveNotify` | 12994 |  |
| `movePushFixed` | 12997 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 12999 |  |
| `moveSkipConfirm` | 13002 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 13004 |  |
| `moveUndoSport` | 13007 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 13009 |  |
| `moveEditRecord` | 13011 |  |
| `moveDelRecord` | 13014 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 13016 |  |
| `repairBackup` | 13019 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 13026 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 13098 |  |
| `download` | 13104 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 13133 |  |
| `icsFold` | 13137 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 13139 |  |
| `icsLocal` | 13144 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 13148 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 13152 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 13154 |  |
| `buildICS` | 13156 |  |
| `quickAddModal` | 13514 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 13537 |  |
| `nextRepeatDate` | 13539 |  |
| `completeRecurringTask` | 13541 |  |
| `uncompleteRecurringTask` | 13543 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 15451 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2830 | 是 |
| `admin-panel` | 1917 | 是 |
| `admin-user-close` | 2891 | 是 |
| `admin-user-email` | 2930 | 是 |
| `admin-user-name-save` | 2917 | 是 |
| `admin-user-password` | 2924 | 是 |
| `admin-user-status` | 2910 | 是 |
| `app-install` | 8467 | 是 |
| `breathing-start` | 6317 | 是 |
| `card-move` | 6651 | 是 |
| `card-sort` | 6755 | 是 |
| `card-sort-reset` | 6754 | 是 |
| `close-modal` | 2333 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2743 | 是 |
| `cloud-login` | 1641 | 是 |
| `cloud-logout` | 1918 | 是 |
| `cloud-register` | 1930 | 是 |
| `cloud-retry` | 1931 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4575 | 是 |
| `crave-backfill` | 6051 | 是 |
| `crave-resist` | 6091 | 是 |
| `crave-smoke` | 6088 | 是 |
| `crave-undo` | 6092 | 是 |
| `date-shift` | 6727 | 是 |
| `date-today` | 6720 | 是 |
| `day-tip-go` | 12248 | 是 |
| `essay-del` | 8372 | 是 |
| `essay-edit` | 8371 | 是 |
| `essay-md-toggle` | 12601 | 是 |
| `essay-new` | 8386 | 是 |
| `essay-tag-filter` | 8362 | 是 |
| `essay-view` | 8364 | 是 |
| `export-csv` | 9346 | 是 |
| `export-json` | 9344 | 是 |
| `forgot-password` | 2331 | 是 |
| `habit-dec` | 6316 | 是 |
| `habit-inc` | 6374 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3205 | 是 |
| `history-preview` | 3170 | 是 |
| `history-restore` | 3171 | 是 |
| `ics-copy` | 9318 | 是 |
| `ics-export` | 9320 | 是 |
| `ics-reset` | 9319 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 8468 | 是 |
| `mail-cancel` | 9255 | 是 |
| `mail-off` | 9256 | 是 |
| `mail-save` | 9254 | 是 |
| `mail-test` | 9071 | 是 |
| `module-toggle` | 9440 | 是 |
| `more-go` | 8409 | 是 |
| `more-open` | 11612 | 是 |
| `nav-reset` | 10812 | 是 |
| `notice-del` | 9400 | 是 |
| `notice-edit` | 9399 | 是 |
| `notice-new` | 9405 | 是 |
| `notice-send` | 9396 | 是 |
| `notice-toggle` | 9397 | 是 |
| `notice-wk` | 10669 | 是 |
| `notify-board-ch` | 9720 | 是 |
| `notify-board-toggle` | 9732 | 是 |
| `notify-channel-master` | 9757 | 是 |
| `notify-global-toggle` | 9680 | 是 |
| `notify-hist-refresh` | 9656 | 是 |
| `notify-item` | 5466 | 是 |
| `notify-more` | 5528 | 是 |
| `notify-off` | 9305 | 是 |
| `notify-on` | 9306 | 是 |
| `notify-plan-clear` | 10510 | 是 |
| `notify-plan-item` | 10269 | 是 |
| `notify-plan-refresh` | 10511 | 是 |
| `notify-quiet-toggle` | 9747 | 是 |
| `notify-readall` | 5523 | 是 |
| `notify-site-mailmode` | 10376 | 是 |
| `notify-site-reset` | 10387 | 是 |
| `notify-site-save` | 10385 | 是 |
| `notify-site-scene` | 10359 | 是 |
| `notify-site-test` | 10386 | 是 |
| `notify-site-var` | 10371 | 是 |
| `notify-tpl-insert` | 9840 | 是 |
| `notify-tpl-mailmode` | 9846 | 是 |
| `notify-tpl-reset` | 9856 | 是 |
| `notify-tpl-reset-all` | 9857 | 是 |
| `notify-tpl-save` | 9855 | 是 |
| `notify-tpl-scene` | 9783 | 是 |
| `notify-tpl-tab` | 9878 | 是 |
| `pack-cf-edit` | 6060 | 是 |
| `pack-cf-ok` | 6059 | 是 |
| `pack-open` | 3575 | 是 |
| `pick-week-day` | 6465 | 是 |
| `profile-save` | 2729 | 是 |
| `push-cancel` | 8669 | 是 |
| `push-edit` | 8670 | 是 |
| `push-off` | 8672 | 是 |
| `push-refresh` | 8673 | 是 |
| `push-save` | 8668 | 是 |
| `push-test` | 8671 | 是 |
| `quick-add` | 60 | 是 |
| `reg-send-code` | 2474 | 是 |
| `remind-dismiss` | 5565 | 是 |
| `remind-go` | 5564 | 是 |
| `reset` | 9347 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4603 | 是 |
| `set-layout` | 10847 | 是 |
| `set-mode` | 10875 | 是 |
| `set-mood` | 6706 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 9155 | 是 |
| `site-mail-test` | 9156 | 是 |
| `subtab` | 7773 | 是 |
| `sync-dismiss` | 1999 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 6686 | 是 |
| `today-expand` | 6687 | 是 |
