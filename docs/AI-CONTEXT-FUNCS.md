# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 142 |  |
| `switchRowHtml` | 148 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 154 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 191 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 203 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 368 |  |
| `migrateColors` | 440 |  |
| `migratePinned` | 453 |  |
| `migrateStock` | 464 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 492 |  |
| `migrateQuitHabit` | 532 |  |
| `ensureBreathingHabit` | 543 |  |
| `normalizeBodyProfile` | 588 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 599 |  |
| `normalizeWeightRecord` | 604 |  |
| `normalizeEssayTags` | 630 |  |
| `normalizeEssayRecord` | 640 |  |
| `isPlainObject` | 658 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 668 |  |
| `moduleKeyOf` | 671 |  |
| `breatheDefaultTimes` | 680 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 689 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 691 |  |
| `seedModules` | 733 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 793 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 921 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 981 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1090 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1115 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1128 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1151 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1162 |  |
| `normalizeChecks` | 1179 |  |
| `normalizeSkips` | 1202 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1219 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1246 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1272 |  |
| `ensureStateMaps` | 1281 |  |
| `migrateQuitCravings` | 1311 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1349 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1363 |  |
| `normalizeNotices` | 1379 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1425 |  |
| `cdCatName` | 1429 |  |
| `cdColorOk` | 1434 |  |
| `normalizeCountdowns` | 1438 |  |
| `normalizeState` | 1485 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1494 |  |
| `loadLegacyState` | 1536 |  |
| `clearLegacyState` | 1546 |  |
| `goHome` | 1648 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1760 |  |
| `persistCloudMeta` | 1766 |  |
| `resetLocalForAccount` | 1779 |  |
| `save` | 1792 |  |
| `cloudOnLocalChange` | 1802 |  |
| `cloudApi` | 1821 |  |
| `cloudFetchMe` | 1861 |  |
| `cloudStatusText` | 1887 |  |
| `cloudPanelHtml` | 1892 |  |
| `updateSyncIndicator` | 1943 |  |
| `cloudRefreshUI` | 2001 |  |
| `cloudApplyRemote` | 2012 |  |
| `cloudSyncFromServer` | 2041 |  |
| `cloudPush` | 2109 |  |
| `mergeMoveModule` | 2188 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2233 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2235 |  |
| `cloudInit` | 2273 |  |
| `regLabel` | 2306 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2313 |  |
| `forgotPasswordModal` | 2338 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2354 |  |
| `passwordResetModal` | 2383 |  |
| `cloudDoReset` | 2400 |  |
| `checkResetToken` | 2433 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2443 |  |
| `registerSendCode` | 2491 |  |
| `cloudDoLogin` | 2525 |  |
| `cloudDoRegister` | 2580 |  |
| `cloudLogout` | 2665 |  |
| `cloudAccountModal` | 2709 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2746 |  |
| `cloudDoChangePassword` | 2771 |  |
| `adminPanelHtml` | 2802 |  |
| `openAdminPanel` | 2854 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2877 |  |
| `adminUserUpdate` | 2948 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2966 |  |
| `adminDoResetPassword` | 2980 |  |
| `adminDoResetEmail` | 3001 |  |
| `adminDoToggleStatus` | 3019 |  |
| `adminSaveSettings` | 3057 |  |
| `flushPendingSave` | 3089 |  |
| `cloudManualSync` | 3108 |  |
| `historyReasonLabel` | 3125 |  |
| `historyDate` | 3129 |  |
| `historyModal` | 3135 |  |
| `loadHistoryList` | 3152 |  |
| `historyPreviewModal` | 3178 |  |
| `restoreHistory` | 3212 |  |
| `cloudMaybePull` | 3237 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3244 |  |
| `isSkipped` | 3250 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3254 |  |
| `setCount` | 3265 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3304 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3310 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3315 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3322 |  |
| `isMultiSlip` | 3330 | 戒除的打卡方式（v79） |
| `quitWord` | 3334 |  |
| `craveCn` | 3336 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3341 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3351 |  |
| `tsDay` | 3355 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3356 |  |
| `dtLocalVal` | 3358 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3359 |  |
| `cravingsOf` | 3365 |  |
| `dayCravings` | 3368 |  |
| `lastSmokeTs` | 3371 |  |
| `quitStartDay` | 3377 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3384 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3392 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3394 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3412 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3420 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3424 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3434 |  |
| `spanOf` | 3463 |  |
| `currentSpan` | 3465 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3471 |  |
| `packUsed` | 3473 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3476 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3483 | 还没轮到的包 库存 |
| `spanOnDay` | 3489 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3499 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3509 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3517 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3522 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3529 |  |
| `packSpanEnd` | 3540 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3543 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3548 |  |
| `packCompareLine` | 3550 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3565 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3586 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3596 |  |
| `addCraving` | 3607 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3676 |  |
| `logHabit` | 3686 |  |
| `logMed` | 3698 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3712 |  |
| `isPrn` | 3715 |  |
| `cnCount` | 3722 |  |
| `mealLabelOf` | 3725 |  |
| `offsetText` | 3729 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3739 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3750 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3763 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3776 |  |
| `medDoseSlots` | 3777 |  |
| `medActiveOn` | 3780 |  |
| `medScheduledFor` | 3787 |  |
| `medScheduledCount` | 3798 |  |
| `doseAt` | 3801 |  |
| `medTakenFor` | 3806 |  |
| `medTakenCount` | 3809 |  |
| `medAllTaken` | 3812 |  |
| `medNextDose` | 3816 |  |
| `hasMedDoses` | 3819 |  |
| `prnKeys` | 3823 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3834 |  |
| `medStockBase` | 3842 |  |
| `medStockUsed` | 3850 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3868 |  |
| `medStockDays` | 3873 |  |
| `medStockLabel` | 3880 |  |
| `medStockBaseLabel` | 3888 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3897 |  |
| `saveStockCheck` | 3899 |  |
| `medCourseLabelOn` | 3901 |  |
| `medCourseLabel` | 3920 |  |
| `takeDose` | 3923 |  |
| `undoDose` | 3935 |  |
| `hasRecords` | 3946 |  |
| `met` | 3959 |  |
| `activeHabits` | 3989 |  |
| `assessmentHabits` | 4000 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4011 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4020 |  |
| `rateOver` | 4026 |  |
| `statsRangeDays` | 4038 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4040 |  |
| `overallStreak` | 4045 |  |
| `habitStreak` | 4051 |  |
| `shiftDay` | 4061 |  |
| `streakOn` | 4064 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4107 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4144 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4154 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4194 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4202 |  |
| `habitWeekDone` | 4239 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4250 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4254 |  |
| `deadlineDiff` | 4266 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4281 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4343 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4347 |  |
| `habitPulse` | 4350 |  |
| `habitStateText` | 4376 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4393 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4397 |  |
| `pendingTasks` | 4402 |  |
| `taskRepeatLabel` | 4408 |  |
| `dueText` | 4413 |  |
| `greet` | 4426 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4471 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4476 |  |
| `ring` | 4479 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4505 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4507 |  |
| `searchTextOf` | 4553 |  |
| `searchResults` | 4557 |  |
| `searchHighlight` | 4570 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4588 |  |
| `parseCommand` | 4601 |  |
| `runCommand` | 4662 |  |
| `searchBodyHtml` | 4731 |  |
| `openSearch` | 4771 |  |
| `searchSyncCount` | 4793 |  |
| `searchRerenderBody` | 4809 |  |
| `closeSearch` | 4816 |  |
| `searchLocate` | 4831 |  |
| `searchGo` | 4841 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4894 |  |
| `remindItems` | 4902 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5081 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5239 |  |
| `notifyLogLater` | 5243 |  |
| `notifyLogNorm` | 5249 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5277 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5295 |  |
| `notifyLogUnreadCount` | 5301 |  |
| `notifyLogAtFor` | 5309 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5318 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5333 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5397 |  |
| `notifyLogReadAll` | 5413 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5427 |  |
| `notifyLogDayLabel` | 5445 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5471 | let cfLive 0 |
| `confettiDone` | 5560 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5578 |  |
| `taskFxRun` | 5580 |  |
| `heroNotifyEntryHtml` | 5586 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5601 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5618 |  |
| `notifyCenterHtml` | 5636 |  |
| `notifyCenterRefresh` | 5693 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5699 |  |
| `remindBannerHtml` | 5711 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5730 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5741 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5756 |  |
| `notifyWanted` | 5763 |  |
| `notifyState` | 5768 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5774 |  |
| `notifyMarkSent` | 5781 |  |
| `notifyEnable` | 5789 |  |
| `notifyDisable` | 5811 |  |
| `remindKind` | 5820 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5832 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5838 |  |
| `notifyPing` | 5868 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5905 |  |
| `isStandalone` | 5910 |  |
| `installApp` | 5915 |  |
| `installTipDismissed` | 5928 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5953 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5962 |  |
| `notify` | 5967 |  |
| `startNbar` | 6021 |  |
| `pauseNbar` | 6028 |  |
| `resumeNbar` | 6036 |  |
| `restartNbar` | 6045 |  |
| `removeNbar` | 6057 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6065 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6107 |  |
| `habitCard` | 6249 |  |
| `craveTagModal` | 6439 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6445 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6588 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6602 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6614 |  |
| `isArchived` | 6618 |  |
| `doseTimes` | 6622 |  |
| `humanDuration` | 6634 |  |
| `waterTimesN` | 6644 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6645 |  |
| `waterGoalMl` | 6646 |  |
| `waterMlOf` | 6647 |  |
| `waterLastAt` | 6648 |  |
| `waterDayTimes` | 6650 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6653 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6656 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6659 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6664 |  |
| `moveMonthCount` | 6679 |  |
| `moveLastText` | 6691 |  |
| `moveUsualTime` | 6705 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6718 |  |
| `moveRingHtml` | 6729 |  |
| `moveCardHtml` | 6750 |  |
| `fmtDur` | 6810 |  |
| `habitTotalCount` | 6817 |  |
| `breathWavePath` | 6824 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6839 |  |
| `breathingCard` | 6843 |  |
| `vitalCard` | 6926 |  |
| `medCard` | 7040 |  |
| `medSheetHtml` | 7042 |  |
| `taskRow` | 7044 |  |
| `weekPanel` | 7046 |  |
| `heroWeekPanel` | 7088 |  |
| `railWeekHtml` | 7128 | 右栏：本周概览 |
| `railRemindHtml` | 7161 | 右栏：下一次用药提醒 |
| `viewToday` | 7196 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7408 |  |
| `boardMdText` | 7410 |  |
| `boardMiniCalHtml` | 7412 |  |
| `boardUpcomingHtml` | 7414 |  |
| `taskDetailHtml` | 7417 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7420 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7424 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 7426 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 7435 |  |
| `taskStats` | 7437 |  |
| `taskStatsPanel` | 7439 |  |
| `viewBoard` | 7441 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 7446 |  |
| `quitPanelBody` | 7454 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 7456 |  |
| `monthHabitRowsHtml` | 7506 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 7509 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 7557 |  |
| `dayTasks` | 7583 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 7597 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 7604 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 7613 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 7615 |  |
| `taskHitsDay` | 7620 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 7623 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 7627 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 7633 |  |
| `cdCycle` | 7637 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 7640 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 7641 |  |
| `cdColorOf` | 7642 |  |
| `cdCard` | 7646 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 7648 |  |
| `viewCountdown` | 7652 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 7656 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 7658 |  |
| `cdSyncSwatches` | 7662 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 7664 |  |
| `viewCalendar` | 7668 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 7670 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 7703 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 7708 |  |
| `medAdherenceRange` | 7710 |  |
| `medAdherenceMoM` | 7714 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 7716 |  |
| `monthReviewBody` | 7718 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 7730 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 7740 |  |
| `openMonthSummary` | 7742 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 7747 |  |
| `quitPageHead` | 7751 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 7753 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 7765 | let breatheStatRange 7 |
| `breatheGroups` | 7766 |  |
| `breatheCycles` | 7767 |  |
| `breatheHead` | 7769 |  |
| `breatheBenefitsHtml` | 7771 |  |
| `breatheSettingsHtml` | 7773 |  |
| `breatheRangeAgg` | 7776 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 7780 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 7783 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 7785 |  |
| `viewBreathe` | 7787 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 7790 |  |
| `waterBenefitsHtml` | 7792 |  |
| `waterSettingsHtml` | 7794 |  |
| `waterHourBuckets` | 7797 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 7799 |  |
| `waterNotifyHtml` | 7801 |  |
| `viewWater` | 7803 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 7805 |  |
| `moveSports` | 7808 |  |
| `moveRecords` | 7812 |  |
| `moveSportById` | 7819 |  |
| `moveTargetOf` | 7823 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 7829 | 某运动在某天的记录 |
| `moveProgress` | 7837 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 7849 |  |
| `movePendingRec` | 7856 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 7865 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 7873 |  |
| `moveMet` | 7881 | 运动模块整体达标。 |
| `moveFreqText` | 7889 |  |
| `moveHead` | 7902 |  |
| `moveSportRingHtml` | 7913 |  |
| `moveSportCardHtml` | 7923 |  |
| `moveSportsHtml` | 8060 |  |
| `moveRecSummary` | 8073 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 8105 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 8119 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 8132 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 8184 |  |
| `moveStatBounds` | 8191 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 8209 |  |
| `moveStatVolume` | 8213 |  |
| `moveStatMetricVal` | 8216 |  |
| `moveStatDayScore` | 8224 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 8228 |  |
| `moveStatBuckets` | 8296 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 8335 | —— 手写图表 —— |
| `moveStatMiniSvg` | 8366 |  |
| `moveStatBarsHtml` | 8376 |  |
| `moveStatRankHtml` | 8392 |  |
| `moveStatDistHtml` | 8400 |  |
| `moveStatRingHtml` | 8408 |  |
| `moveStatKpiHtml` | 8416 |  |
| `moveStatDeltaHtml` | 8420 |  |
| `moveStatMetrics` | 8429 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 8438 |  |
| `moveNotifyHtml` | 8858 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 8880 |  |
| `statsWaterPanel` | 8893 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 8897 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 8903 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 8909 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 8912 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 8917 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 8919 |  |
| `quitDailySmoke` | 8932 | 汇总派生值（v107） |
| `quitStartAvg` | 8933 |  |
| `quitNowAvg` | 8934 |  |
| `quitWeekAvgs` | 8935 |  |
| `quitSumCardsHtml` | 8937 |  |
| `quitSumPanel` | 8940 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 8946 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 8949 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 8952 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 8955 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 8958 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 8961 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 8963 |  |
| `quitBaselineModal` | 8966 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 8967 |  |
| `quitHoursStrip` | 8971 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 8975 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 8990 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 8993 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 8996 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 8998 |  |
| `packModal` | 8999 |  |
| `savePackForm` | 9001 |  |
| `backfillModal` | 9005 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 9007 |  |
| `packCfModal` | 9010 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 9012 |  |
| `algoModal` | 9019 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 9027 |  |
| `money` | 9064 |  |
| `moneyNum` | 9068 |  |
| `moneyList` | 9069 |  |
| `moneyTypeLabel` | 9073 |  |
| `moneyStrategyLabel` | 9077 |  |
| `moneyLive` | 9082 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 9088 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 9105 |  |
| `ymNow` | 9116 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 9117 |  |
| `ymLabel` | 9118 |  |
| `ymShort` | 9120 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 9125 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 9142 |  |
| `moneyOrder` | 9216 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 9243 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 9346 |  |
| `subTabsHtml` | 9350 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 9369 |  |
| `moneyFmt` | 9373 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 9375 |  |
| `moneyOverviewView` | 9377 |  |
| `moneyDebtsView` | 9379 |  |
| `moneyDebtsSummaryHtml` | 9383 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 9392 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 9395 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 9398 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 9401 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 9410 |  |
| `moneyCats` | 9411 |  |
| `moneySum` | 9412 |  |
| `moneyBudgetSplit` | 9413 |  |
| `moneyDailySpentThisMonth` | 9416 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 9417 |  |
| `moneyBudgetView` | 9419 |  |
| `moneyIncomeModal` | 9421 |  |
| `saveMoneyIncome` | 9423 |  |
| `moneyCatModal` | 9425 |  |
| `saveMoneyCat` | 9427 |  |
| `moneySpendModal` | 9429 |  |
| `saveMoneySpend` | 9431 |  |
| `moneyLogView` | 9433 |  |
| `moneySnowModal` | 9435 |  |
| `saveMoneySnow` | 9437 |  |
| `moneyLogModal` | 9439 |  |
| `saveMoneyLog` | 9441 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 9450 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 9455 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 9457 |  |
| `moneyToolsView` | 9459 |  |
| `moneyIntroModal` | 9464 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 9466 |  |
| `moneyDebtModal` | 9468 |  |
| `saveMoneyDebt` | 9470 |  |
| `viewStats` | 9496 |  |
| `statsSegHtml` | 9499 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 9542 |  |
| `bmiCategory` | 9549 |  |
| `weightRecords` | 9558 |  |
| `weightForDate` | 9566 |  |
| `weightInRange` | 9571 |  |
| `weightRangeSwitchHtml` | 9577 |  |
| `weightLineChart` | 9580 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 9582 |  |
| `weightSummaryHtml` | 9584 |  |
| `weightFatPanel` | 9588 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 9590 |  |
| `weightStatsPanel` | 9595 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 9602 |  |
| `habitManageRows` | 9611 |  |
| `archivedHabitRows` | 9671 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 9685 |  |
| `medMealRank` | 9687 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 9688 |  |
| `medShortName` | 9690 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 9693 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 9695 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 9716 |  |
| `isPeriodic` | 9757 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 9765 |  |
| `notifyPlanOf` | 9795 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 9822 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 9832 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 9836 |  |
| `schedWdTagRefresh` | 9841 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 9860 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 9877 |  |
| `schedDueRaw` | 9889 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 9901 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 9913 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 9923 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 9932 |  |
| `habitDueOn` | 9946 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 9965 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 9978 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 10057 |  |
| `viewWeight` | 10075 |  |
| `essayAll` | 10101 |  |
| `essayList` | 10107 |  |
| `essayExcerpt` | 10112 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 10131 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 10135 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 10138 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 10139 |  |
| `mdList` | 10142 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 10146 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 10150 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 10154 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 10156 |  |
| `viewEssays` | 10158 |  |
| `morePagesSheet` | 10204 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 10241 |  |
| `installTipHtml` | 10264 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 10284 |  |
| `icsLoad` | 10289 |  |
| `icsReset` | 10306 |  |
| `icsCopy` | 10330 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 10357 |  |
| `pushLoad` | 10363 |  |
| `pushHookInput` | 10386 |  |
| `pushSave` | 10395 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 10421 |  |
| `pushBoxHtml` | 10439 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 10533 |  |
| `saveModuleNotifyChannels` | 10542 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 10552 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 10559 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 10583 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 10609 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 10616 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 10637 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 10643 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 10658 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 10696 |  |
| `notifyGuardChannelsIn` | 10715 |  |
| `notifyWatchChannelGuards` | 10757 |  |
| `notifyItemsUsingChannel` | 10776 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 10798 |  |
| `mailStateText` | 10803 |  |
| `mailLoad` | 10810 |  |
| `mailValues` | 10828 |  |
| `mailCheck` | 10840 |  |
| `mailSave` | 10853 |  |
| `mailTest` | 10870 |  |
| `siteMailLoad` | 10902 |  |
| `siteMailPanelHtml` | 10916 |  |
| `siteMailSave` | 10968 |  |
| `siteMailTest` | 10991 |  |
| `mailPanelHtml` | 11002 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 11074 |  |
| `installBoxHtml` | 11082 |  |
| `remindPanelHtml` | 11099 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 11143 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 11163 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 11173 |  |
| `noticePanelHtml` | 11192 |  |
| `viewModules` | 11225 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 11263 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 11305 |  |
| `notifyRouteLoad` | 11311 |  |
| `notifyHistoryLoad` | 11351 |  |
| `renderNotifyHistory` | 11366 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 11380 |  |
| `notifyHistoryHtml` | 11439 |  |
| `notifyRoutePanel` | 11467 |  |
| `notifyRouteGlobalHtml` | 11472 |  |
| `notifyBoardOn` | 11501 |  |
| `notifyChannelAllOn` | 11508 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 11518 |  |
| `notifyRouteTplUserBodyHtml` | 11579 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 11670 |  |
| `notifyTplVars` | 11699 |  |
| `notifyTplApply` | 11775 |  |
| `notifyColorHex` | 11782 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 11790 |  |
| `notifyMailCardHtml` | 11805 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 11827 |  |
| `notifyInQuietNow` | 11863 |  |
| `notifyRowChannels` | 11878 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 11892 |  |
| `notifyLocalKind` | 11941 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 11953 |  |
| `notifyPlanFiltered` | 12007 |  |
| `notifyPriClass` | 12030 |  |
| `notifyCardChanRow` | 12035 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 12056 |  |
| `renderNotifyPlanList` | 12094 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 12120 |  |
| `siteTplHtmlBody` | 12128 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 12152 |  |
| `notifySiteTplPreviewHtml` | 12203 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 12218 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 12235 |  |
| `notifySiteTplReset` | 12256 |  |
| `notifySiteTplTest` | 12267 |  |
| `notifyRoutePlanHtml` | 12280 |  |
| `viewNotifyRoute` | 12322 |  |
| `notifyRouteSaveCore` | 12351 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 12381 |  |
| `notifyTplSave` | 12386 |  |
| `notifyTplReset` | 12411 |  |
| `notifyTplResetAll` | 12425 |  |
| `notifyRouteRefreshPlan` | 12455 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 12468 |  |
| `saveNoticeForm` | 12532 |  |
| `noticeSendNow` | 12565 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 12581 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 12625 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 12646 |  |
| `normalizeNavOrder` | 12761 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 12777 |  |
| `siteFooter` | 12797 |  |
| `lpPageCard` | 12828 |  |
| `lpNoteCard` | 12836 |  |
| `landingHtml` | 12841 |  |
| `bootSkelHtml` | 12947 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 12973 |  |
| `updateShell` | 13276 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 13330 |  |
| `bindView` | 13437 |  |
| `bindBoardContext` | 13485 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 13490 |  |
| `cnDate` | 13492 |  |
| `archiveTask` | 13495 |  |
| `unarchiveTask` | 13497 |  |
| `archiveModal` | 13499 |  |
| `taskArchViewModal` | 13503 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 13509 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 13511 |  |
| `reorderTask` | 13513 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 13521 |  |
| `openBreathingModal` | 13526 |  |
| `breathingStart` | 13548 |  |
| `modalInputSnapshot` | 13630 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 13640 |  |
| `openModal` | 13651 |  |
| `closeModal` | 13685 |  |
| `bindTaskForm` | 13712 |  |
| `bindHabitForm` | 13714 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 13776 |  |
| `taskSubsHtml` | 13778 |  |
| `taskFoldOpen` | 13782 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 13784 |  |
| `bindTaskSubs` | 13786 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 13794 |  |
| `prioBadgeCls` | 13796 |  |
| `taskDateLabel` | 13798 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 13806 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 13807 |  |
| `taskLogText` | 13808 |  |
| `taskLogItemHtml` | 13809 |  |
| `taskCommentHtml` | 13810 |  |
| `taskTimelineHtml` | 13811 |  |
| `taskTimelineCount` | 13812 |  |
| `refreshTaskTimeline` | 13813 |  |
| `addTaskComment` | 13814 |  |
| `bindTaskTimeline` | 13815 |  |
| `taskLogAdd` | 13817 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 13818 |  |
| `renderTaskDetail` | 13820 |  |
| `bindTaskDetail` | 13822 |  |
| `taskFormSig` | 13828 |  |
| `isTaskDirty` | 13830 |  |
| `tryTaskClose` | 13832 |  |
| `dtpRangeLabel` | 13836 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 13838 |  |
| `dtpRangeRefresh` | 13841 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 13844 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 13847 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 13857 | let dtpEl null, dtpAnchor null |
| `dtpNextHalf` | 13860 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 13862 |  |
| `dtpPanelDateText` | 13864 |  |
| `dtpTimeVal` | 13866 |  |
| `dtpSetTimeVal` | 13867 |  |
| `dtpIsCross` | 13868 |  |
| `dtpSyncEndTime` | 13870 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 13872 |  |
| `bindDtpEl` | 13874 |  |
| `dtpPickDay` | 13877 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 13879 |  |
| `renderDtpTimeList` | 13881 |  |
| `openDtpTl` | 13883 |  |
| `closeDtpTl` | 13885 |  |
| `dtpApplyTimeInput` | 13887 |  |
| `dtpStepTime` | 13889 |  |
| `renderTaskDtp` | 13891 |  |
| `openTaskDtp` | 13893 |  |
| `closeTaskDtp` | 13895 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 13950 | let popOpenedAt 0 |
| `confirmPopOpen` | 13971 |  |
| `openConfirmPop` | 13976 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 14015 |  |
| `dayTipNextDue` | 14028 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 14037 |  |
| `dayTipQuitHtml` | 14118 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 14144 |  |
| `closeDayTip` | 14171 |  |
| `dayTipOpen` | 14178 |  |
| `scheduleDayTipHide` | 14182 |  |
| `closeConfirmPop` | 14205 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 14214 |  |
| `undoReinsert` | 14222 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 14230 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 14237 |  |
| `initSchedForm` | 14549 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 14595 |  |
| `medFormModal` | 14683 |  |
| `bindMedForm` | 14685 |  |
| `profileModal` | 14687 |  |
| `saveBodyProfileForm` | 14689 |  |
| `weightModal` | 14691 |  |
| `bindWeightForm` | 14693 |  |
| `saveWeightForm` | 14695 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 14699 |  |
| `mdApply` | 14702 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 14706 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 14725 |  |
| `saveEssayForm` | 14751 |  |
| `helpModal` | 14789 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 14812 |  |
| `saveTaskForm` | 14816 |  |
| `saveHabitForm` | 14818 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 14975 |  |
| `bindModuleForm` | 15032 |  |
| `saveModuleForm` | 15058 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 15131 |  |
| `bindWaterPage` | 15145 |  |
| `saveWaterSettings` | 15147 |  |
| `saveWaterNotify` | 15149 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 15154 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 15156 |  |
| `saveBreatheSettings` | 15158 |  |
| `saveBreatheNotify` | 15160 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 15171 |  |
| `moveChanState` | 15204 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 15234 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 15273 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 15586 |  |
| `moveSkippedRecs` | 15672 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 15684 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 15696 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 15707 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 15715 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 15845 |  |
| `moveDataFields` | 16069 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 16076 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 16088 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 16103 |  |
| `saveMoveNotify` | 16230 |  |
| `movePushFixed` | 16245 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 16274 |  |
| `moveSkipConfirm` | 16306 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 16322 |  |
| `moveUndoSport` | 16342 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 16363 |  |
| `moveEditRecord` | 16397 |  |
| `moveDelRecord` | 16403 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 16447 |  |
| `repairBackup` | 16450 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 16457 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 16529 |  |
| `download` | 16535 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 16564 |  |
| `icsFold` | 16568 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 16570 |  |
| `icsLocal` | 16575 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 16579 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 16583 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 16585 |  |
| `buildICS` | 16587 |  |
| `quickAddModal` | 16945 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 16968 |  |
| `nextRepeatDate` | 16970 |  |
| `completeRecurringTask` | 16972 |  |
| `uncompleteRecurringTask` | 16974 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 18882 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2828 | 是 |
| `admin-panel` | 1915 | 是 |
| `admin-user-close` | 2889 | 是 |
| `admin-user-email` | 2928 | 是 |
| `admin-user-name-save` | 2915 | 是 |
| `admin-user-password` | 2922 | 是 |
| `admin-user-status` | 2908 | 是 |
| `app-install` | 10273 | 是 |
| `breathing-start` | 6920 | 是 |
| `card-move` | 7254 | 是 |
| `card-sort` | 7358 | 是 |
| `card-sort-reset` | 7357 | 是 |
| `close-modal` | 2331 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2741 | 是 |
| `cloud-login` | 1639 | 是 |
| `cloud-logout` | 1916 | 是 |
| `cloud-register` | 1928 | 是 |
| `cloud-retry` | 1929 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4735 | 是 |
| `crave-backfill` | 6536 | 是 |
| `crave-resist` | 6285 | 是 |
| `crave-smoke` | 6283 | 是 |
| `crave-tag` | 6298 | 是 |
| `crave-undo` | 6303 | 是 |
| `date-shift` | 7330 | 是 |
| `date-today` | 7323 | 是 |
| `day-tip` | 4230 | 是 |
| `day-tip-go` | 14111 | 是 |
| `essay-del` | 10178 | 是 |
| `essay-edit` | 10177 | 是 |
| `essay-md-toggle` | 14744 | 是 |
| `essay-new` | 10192 | 是 |
| `essay-tag-filter` | 10168 | 是 |
| `essay-view` | 10170 | 是 |
| `export-csv` | 11152 | 是 |
| `export-json` | 11150 | 是 |
| `forgot-password` | 2329 | 是 |
| `habit-archive` | 9664 | 是 |
| `habit-dec` | 6205 | 是 |
| `habit-del` | 9665 | 是 |
| `habit-edit` | 9662 | 是 |
| `habit-inc` | 6208 | 是 |
| `habit-new` | 10062 | 是 |
| `habit-no` | 6224 | 是 |
| `habit-ok` | 6227 | 是 |
| `habit-restore` | 9677 | 是 |
| `habit-set` | 6198 | 是 |
| `habit-sort` | 9606 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3203 | 是 |
| `history-preview` | 3168 | 是 |
| `history-restore` | 3169 | 是 |
| `ics-copy` | 11124 | 是 |
| `ics-export` | 11126 | 是 |
| `ics-reset` | 11125 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 10274 | 是 |
| `mail-cancel` | 11061 | 是 |
| `mail-off` | 11062 | 是 |
| `mail-save` | 11060 | 是 |
| `mail-test` | 10877 | 是 |
| `module-toggle` | 11246 | 是 |
| `more-go` | 10215 | 是 |
| `more-open` | 13418 | 是 |
| `move-add-rec` | 7907 | 是 |
| `move-del` | 8055 | 是 |
| `move-do` | 8014 | 是 |
| `move-edit` | 8054 | 是 |
| `move-fill` | 8008 | 是 |
| `move-goto` | 6805 | 是 |
| `move-log` | 8053 | 是 |
| `move-new` | 7908 | 是 |
| `move-rec` | 8031 | 是 |
| `move-skip` | 16014 | 是 |
| `move-skip-ok` | 16317 | 是 |
| `move-stat-metric` | 8562 | 是 |
| `move-stat-mode` | 8467 | 是 |
| `move-stat-range` | 8484 | 是 |
| `move-undo` | 8010 | 是 |
| `nav-reset` | 12618 | 是 |
| `notice-del` | 11206 | 是 |
| `notice-edit` | 11205 | 是 |
| `notice-new` | 11211 | 是 |
| `notice-send` | 11202 | 是 |
| `notice-toggle` | 11203 | 是 |
| `notice-wk` | 12475 | 是 |
| `notify-board-ch` | 11526 | 是 |
| `notify-board-toggle` | 11538 | 是 |
| `notify-channel-master` | 11563 | 是 |
| `notify-global-toggle` | 11486 | 是 |
| `notify-hist-refresh` | 11462 | 是 |
| `notify-item` | 5626 | 是 |
| `notify-more` | 5688 | 是 |
| `notify-off` | 11111 | 是 |
| `notify-on` | 11112 | 是 |
| `notify-plan-clear` | 12316 | 是 |
| `notify-plan-item` | 12075 | 是 |
| `notify-plan-refresh` | 12317 | 是 |
| `notify-quiet-toggle` | 11553 | 是 |
| `notify-readall` | 5683 | 是 |
| `notify-site-mailmode` | 12182 | 是 |
| `notify-site-reset` | 12193 | 是 |
| `notify-site-save` | 12191 | 是 |
| `notify-site-scene` | 12165 | 是 |
| `notify-site-test` | 12192 | 是 |
| `notify-site-var` | 12177 | 是 |
| `notify-tpl-insert` | 11646 | 是 |
| `notify-tpl-mailmode` | 11652 | 是 |
| `notify-tpl-reset` | 11662 | 是 |
| `notify-tpl-reset-all` | 11663 | 是 |
| `notify-tpl-save` | 11661 | 是 |
| `notify-tpl-scene` | 11589 | 是 |
| `notify-tpl-tab` | 11684 | 是 |
| `pack-cf-edit` | 6545 | 是 |
| `pack-cf-ok` | 6544 | 是 |
| `pack-open` | 3573 | 是 |
| `pick-week-day` | 7068 | 是 |
| `profile-save` | 2727 | 是 |
| `push-cancel` | 10475 | 是 |
| `push-edit` | 10476 | 是 |
| `push-off` | 10478 | 是 |
| `push-refresh` | 10479 | 是 |
| `push-save` | 10474 | 是 |
| `push-test` | 10477 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6318 | 是 |
| `quit-dec` | 6328 | 是 |
| `quit-mark` | 6334 | 是 |
| `reg-send-code` | 2472 | 是 |
| `remind-dismiss` | 5725 | 是 |
| `remind-go` | 5724 | 是 |
| `reset` | 11153 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4763 | 是 |
| `set-layout` | 12653 | 是 |
| `set-mode` | 12681 | 是 |
| `set-mood` | 7309 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 10961 | 是 |
| `site-mail-test` | 10962 | 是 |
| `subtab` | 9353 | 是 |
| `sync-dismiss` | 1997 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7289 | 是 |
| `today-expand` | 7290 | 是 |
