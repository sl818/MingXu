# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 141 |  |
| `switchRowHtml` | 147 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 153 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 190 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 202 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 367 |  |
| `migrateColors` | 439 |  |
| `migratePinned` | 452 |  |
| `migrateStock` | 463 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 491 |  |
| `migrateQuitHabit` | 531 |  |
| `ensureBreathingHabit` | 542 |  |
| `normalizeBodyProfile` | 587 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 598 |  |
| `normalizeWeightRecord` | 603 |  |
| `normalizeEssayTags` | 629 |  |
| `normalizeEssayRecord` | 639 |  |
| `isPlainObject` | 657 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 667 |  |
| `moduleKeyOf` | 670 |  |
| `breatheDefaultTimes` | 679 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 688 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 690 |  |
| `seedModules` | 732 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 792 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 920 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 980 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1089 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1114 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1127 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1150 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1161 |  |
| `normalizeChecks` | 1178 |  |
| `normalizeSkips` | 1201 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1218 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1245 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1271 |  |
| `ensureStateMaps` | 1280 |  |
| `migrateQuitCravings` | 1310 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1348 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1362 |  |
| `normalizeNotices` | 1378 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1424 |  |
| `cdCatName` | 1428 |  |
| `cdColorOk` | 1433 |  |
| `normalizeCountdowns` | 1437 |  |
| `normalizeState` | 1484 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1493 |  |
| `loadLegacyState` | 1535 |  |
| `clearLegacyState` | 1545 |  |
| `goHome` | 1647 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1759 |  |
| `persistCloudMeta` | 1765 |  |
| `resetLocalForAccount` | 1778 |  |
| `save` | 1791 |  |
| `cloudOnLocalChange` | 1801 |  |
| `cloudApi` | 1820 |  |
| `cloudFetchMe` | 1860 |  |
| `cloudStatusText` | 1886 |  |
| `cloudPanelHtml` | 1891 |  |
| `updateSyncIndicator` | 1942 |  |
| `cloudRefreshUI` | 2000 |  |
| `cloudApplyRemote` | 2011 |  |
| `cloudSyncFromServer` | 2040 |  |
| `cloudPush` | 2108 |  |
| `mergeMoveModule` | 2187 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2232 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2234 |  |
| `cloudInit` | 2272 |  |
| `regLabel` | 2305 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2312 |  |
| `forgotPasswordModal` | 2337 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2353 |  |
| `passwordResetModal` | 2382 |  |
| `cloudDoReset` | 2399 |  |
| `checkResetToken` | 2432 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2442 |  |
| `registerSendCode` | 2490 |  |
| `cloudDoLogin` | 2524 |  |
| `cloudDoRegister` | 2579 |  |
| `cloudLogout` | 2664 |  |
| `cloudAccountModal` | 2708 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2745 |  |
| `cloudDoChangePassword` | 2770 |  |
| `adminPanelHtml` | 2801 |  |
| `openAdminPanel` | 2853 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2876 |  |
| `adminUserUpdate` | 2947 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2965 |  |
| `adminDoResetPassword` | 2979 |  |
| `adminDoResetEmail` | 3000 |  |
| `adminDoToggleStatus` | 3018 |  |
| `adminSaveSettings` | 3056 |  |
| `flushPendingSave` | 3088 |  |
| `cloudManualSync` | 3107 |  |
| `historyReasonLabel` | 3124 |  |
| `historyDate` | 3128 |  |
| `historyModal` | 3134 |  |
| `loadHistoryList` | 3151 |  |
| `historyPreviewModal` | 3177 |  |
| `restoreHistory` | 3211 |  |
| `cloudMaybePull` | 3236 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3243 |  |
| `isSkipped` | 3249 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3253 |  |
| `setCount` | 3264 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3303 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3309 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3314 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3321 |  |
| `isMultiSlip` | 3329 | 戒除的打卡方式（v79） |
| `quitWord` | 3333 |  |
| `craveCn` | 3335 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3340 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3350 |  |
| `tsDay` | 3354 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3355 |  |
| `dtLocalVal` | 3357 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3358 |  |
| `cravingsOf` | 3364 |  |
| `dayCravings` | 3367 |  |
| `lastSmokeTs` | 3370 |  |
| `quitStartDay` | 3376 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3383 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3391 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3393 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3411 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3419 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3423 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3433 |  |
| `spanOf` | 3462 |  |
| `currentSpan` | 3464 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3470 |  |
| `packUsed` | 3472 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3475 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3482 | 还没轮到的包 库存 |
| `spanOnDay` | 3488 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3498 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3508 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3516 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3521 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3528 |  |
| `packSpanEnd` | 3539 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3542 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3547 |  |
| `packCompareLine` | 3549 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3564 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3585 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3595 |  |
| `addCraving` | 3606 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3675 |  |
| `logHabit` | 3685 |  |
| `logMed` | 3697 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3711 |  |
| `isPrn` | 3714 |  |
| `cnCount` | 3721 |  |
| `mealLabelOf` | 3724 |  |
| `offsetText` | 3728 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3738 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3749 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3762 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3775 |  |
| `medDoseSlots` | 3776 |  |
| `medActiveOn` | 3779 |  |
| `medScheduledFor` | 3786 |  |
| `medScheduledCount` | 3797 |  |
| `doseAt` | 3800 |  |
| `medTakenFor` | 3805 |  |
| `medTakenCount` | 3808 |  |
| `medAllTaken` | 3811 |  |
| `medNextDose` | 3815 |  |
| `hasMedDoses` | 3818 |  |
| `prnKeys` | 3822 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3833 |  |
| `medStockBase` | 3841 |  |
| `medStockUsed` | 3849 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3867 |  |
| `medStockDays` | 3872 |  |
| `medStockLabel` | 3879 |  |
| `medStockBaseLabel` | 3887 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3896 |  |
| `saveStockCheck` | 3898 |  |
| `medCourseLabelOn` | 3900 |  |
| `medCourseLabel` | 3919 |  |
| `takeDose` | 3922 |  |
| `undoDose` | 3934 |  |
| `hasRecords` | 3945 |  |
| `met` | 3958 |  |
| `activeHabits` | 3988 |  |
| `assessmentHabits` | 3999 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4010 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4019 |  |
| `rateOver` | 4025 |  |
| `statsRangeDays` | 4037 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4039 |  |
| `overallStreak` | 4044 |  |
| `habitStreak` | 4050 |  |
| `shiftDay` | 4060 |  |
| `streakOn` | 4063 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4106 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4143 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4153 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4193 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4201 |  |
| `habitWeekDone` | 4238 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4249 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4253 |  |
| `deadlineDiff` | 4265 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4280 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4342 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4346 |  |
| `habitPulse` | 4349 |  |
| `habitStateText` | 4375 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4392 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4396 |  |
| `pendingTasks` | 4401 |  |
| `taskRepeatLabel` | 4407 |  |
| `dueText` | 4412 |  |
| `greet` | 4425 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4470 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4475 |  |
| `ring` | 4478 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4504 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4506 |  |
| `searchTextOf` | 4552 |  |
| `searchResults` | 4556 |  |
| `searchHighlight` | 4569 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4587 |  |
| `parseCommand` | 4600 |  |
| `runCommand` | 4661 |  |
| `searchBodyHtml` | 4730 |  |
| `openSearch` | 4770 |  |
| `searchSyncCount` | 4792 |  |
| `searchRerenderBody` | 4808 |  |
| `closeSearch` | 4815 |  |
| `searchLocate` | 4830 |  |
| `searchGo` | 4840 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4893 |  |
| `remindItems` | 4901 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5080 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5238 |  |
| `notifyLogLater` | 5242 |  |
| `notifyLogNorm` | 5248 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5276 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5294 |  |
| `notifyLogUnreadCount` | 5300 |  |
| `notifyLogAtFor` | 5308 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5317 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5332 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5396 |  |
| `notifyLogReadAll` | 5412 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5426 |  |
| `notifyLogDayLabel` | 5444 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5470 | let cfLive 0 |
| `confettiDone` | 5559 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5578 |  |
| `taskFxRun` | 5583 |  |
| `heroNotifyEntryHtml` | 5601 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5616 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5633 |  |
| `notifyCenterHtml` | 5651 |  |
| `notifyCenterRefresh` | 5708 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5714 |  |
| `remindBannerHtml` | 5726 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5745 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5756 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5771 |  |
| `notifyWanted` | 5778 |  |
| `notifyState` | 5783 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5789 |  |
| `notifyMarkSent` | 5796 |  |
| `notifyEnable` | 5804 |  |
| `notifyDisable` | 5826 |  |
| `remindKind` | 5835 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5847 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5853 |  |
| `notifyPing` | 5883 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5920 |  |
| `isStandalone` | 5925 |  |
| `installApp` | 5930 |  |
| `installTipDismissed` | 5943 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5968 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5977 |  |
| `notify` | 5982 |  |
| `startNbar` | 6036 |  |
| `pauseNbar` | 6043 |  |
| `resumeNbar` | 6051 |  |
| `restartNbar` | 6060 |  |
| `removeNbar` | 6072 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6080 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6122 |  |
| `habitCard` | 6264 |  |
| `craveTagModal` | 6454 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6460 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6603 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6617 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6629 |  |
| `isArchived` | 6633 |  |
| `doseTimes` | 6637 |  |
| `humanDuration` | 6649 |  |
| `waterTimesN` | 6659 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6660 |  |
| `waterGoalMl` | 6661 |  |
| `waterMlOf` | 6662 |  |
| `waterLastAt` | 6663 |  |
| `waterDayTimes` | 6665 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6668 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6671 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6674 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6679 |  |
| `moveMonthCount` | 6694 |  |
| `moveLastText` | 6706 |  |
| `moveUsualTime` | 6720 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6733 |  |
| `moveRingHtml` | 6744 |  |
| `moveCardHtml` | 6765 |  |
| `fmtDur` | 6825 |  |
| `habitTotalCount` | 6832 |  |
| `breathWavePath` | 6839 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6854 |  |
| `breathingCard` | 6858 |  |
| `vitalCard` | 6941 |  |
| `medCard` | 7055 |  |
| `medSheetHtml` | 7057 |  |
| `taskRow` | 7059 |  |
| `weekPanel` | 7077 |  |
| `heroWeekPanel` | 7119 |  |
| `railWeekHtml` | 7159 | 右栏：本周概览 |
| `railRemindHtml` | 7192 | 右栏：下一次用药提醒 |
| `viewToday` | 7227 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7441 |  |
| `boardMdText` | 7449 |  |
| `boardMiniCalHtml` | 7453 |  |
| `boardUpcomingHtml` | 7485 |  |
| `taskDetailHtml` | 7527 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7551 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7562 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 7579 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 7628 |  |
| `taskStats` | 7641 |  |
| `taskStatsPanel` | 7654 |  |
| `viewBoard` | 7686 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 7782 |  |
| `quitPanelBody` | 7790 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 7792 |  |
| `monthHabitRowsHtml` | 7842 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 7845 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 7893 |  |
| `dayTasks` | 7919 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 7933 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 7940 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 7949 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 7951 |  |
| `taskHitsDay` | 7956 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 7959 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 7963 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 7969 |  |
| `cdCycle` | 7973 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 7976 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 7977 |  |
| `cdColorOf` | 7978 |  |
| `cdCard` | 7982 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 7984 |  |
| `viewCountdown` | 7988 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 7992 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 7994 |  |
| `cdSyncSwatches` | 7998 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8000 |  |
| `viewCalendar` | 8004 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 8006 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 8039 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 8044 |  |
| `medAdherenceRange` | 8046 |  |
| `medAdherenceMoM` | 8050 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 8052 |  |
| `monthReviewBody` | 8054 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 8066 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 8076 |  |
| `openMonthSummary` | 8078 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 8083 |  |
| `quitPageHead` | 8087 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 8089 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 8101 | let breatheStatRange 7 |
| `breatheGroups` | 8102 |  |
| `breatheCycles` | 8103 |  |
| `breatheHead` | 8105 |  |
| `breatheBenefitsHtml` | 8107 |  |
| `breatheSettingsHtml` | 8109 |  |
| `breatheRangeAgg` | 8112 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 8116 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 8119 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 8121 |  |
| `viewBreathe` | 8123 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 8126 |  |
| `waterBenefitsHtml` | 8128 |  |
| `waterSettingsHtml` | 8130 |  |
| `waterHourBuckets` | 8133 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 8135 |  |
| `waterNotifyHtml` | 8137 |  |
| `viewWater` | 8139 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 8141 |  |
| `moveSports` | 8144 |  |
| `moveRecords` | 8148 |  |
| `moveSportById` | 8155 |  |
| `moveTargetOf` | 8159 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 8165 | 某运动在某天的记录 |
| `moveProgress` | 8173 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 8185 |  |
| `movePendingRec` | 8192 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 8201 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 8209 |  |
| `moveMet` | 8217 | 运动模块整体达标。 |
| `moveFreqText` | 8225 |  |
| `moveHead` | 8238 |  |
| `moveSportRingHtml` | 8249 |  |
| `moveSportCardHtml` | 8259 |  |
| `moveSportsHtml` | 8396 |  |
| `moveRecSummary` | 8409 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 8441 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 8455 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 8468 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 8520 |  |
| `moveStatBounds` | 8527 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 8545 |  |
| `moveStatVolume` | 8549 |  |
| `moveStatMetricVal` | 8552 |  |
| `moveStatDayScore` | 8560 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 8564 |  |
| `moveStatBuckets` | 8632 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 8671 | —— 手写图表 —— |
| `moveStatMiniSvg` | 8702 |  |
| `moveStatBarsHtml` | 8712 |  |
| `moveStatRankHtml` | 8728 |  |
| `moveStatDistHtml` | 8736 |  |
| `moveStatRingHtml` | 8744 |  |
| `moveStatKpiHtml` | 8752 |  |
| `moveStatDeltaHtml` | 8756 |  |
| `moveStatMetrics` | 8765 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 8774 |  |
| `moveNotifyHtml` | 9194 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 9216 |  |
| `statsWaterPanel` | 9229 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 9233 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 9239 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 9245 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 9248 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 9253 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 9255 |  |
| `quitDailySmoke` | 9268 | 汇总派生值（v107） |
| `quitStartAvg` | 9269 |  |
| `quitNowAvg` | 9270 |  |
| `quitWeekAvgs` | 9271 |  |
| `quitSumCardsHtml` | 9273 |  |
| `quitSumPanel` | 9276 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 9282 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 9285 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 9288 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 9291 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 9294 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 9297 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 9299 |  |
| `quitBaselineModal` | 9302 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 9303 |  |
| `quitHoursStrip` | 9307 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 9311 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 9326 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 9329 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 9332 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 9334 |  |
| `packModal` | 9335 |  |
| `savePackForm` | 9337 |  |
| `backfillModal` | 9341 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 9343 |  |
| `packCfModal` | 9346 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 9348 |  |
| `algoModal` | 9355 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 9363 |  |
| `money` | 9400 |  |
| `moneyNum` | 9404 |  |
| `moneyList` | 9405 |  |
| `moneyTypeLabel` | 9409 |  |
| `moneyStrategyLabel` | 9413 |  |
| `moneyLive` | 9418 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 9424 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 9441 |  |
| `ymNow` | 9452 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 9453 |  |
| `ymLabel` | 9454 |  |
| `ymShort` | 9456 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 9461 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 9478 |  |
| `moneyOrder` | 9552 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 9579 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 9682 |  |
| `subTabsHtml` | 9686 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 9705 |  |
| `moneyFmt` | 9709 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 9711 |  |
| `moneyOverviewView` | 9713 |  |
| `moneyDebtsView` | 9715 |  |
| `moneyDebtsSummaryHtml` | 9719 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 9728 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 9731 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 9734 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 9737 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 9746 |  |
| `moneyCats` | 9747 |  |
| `moneySum` | 9748 |  |
| `moneyBudgetSplit` | 9749 |  |
| `moneyDailySpentThisMonth` | 9752 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 9753 |  |
| `moneyBudgetView` | 9755 |  |
| `moneyIncomeModal` | 9757 |  |
| `saveMoneyIncome` | 9759 |  |
| `moneyCatModal` | 9761 |  |
| `saveMoneyCat` | 9763 |  |
| `moneySpendModal` | 9765 |  |
| `saveMoneySpend` | 9767 |  |
| `moneyLogView` | 9769 |  |
| `moneySnowModal` | 9771 |  |
| `saveMoneySnow` | 9773 |  |
| `moneyLogModal` | 9775 |  |
| `saveMoneyLog` | 9777 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 9786 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 9791 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 9793 |  |
| `moneyToolsView` | 9795 |  |
| `moneyIntroModal` | 9800 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 9802 |  |
| `moneyDebtModal` | 9804 |  |
| `saveMoneyDebt` | 9806 |  |
| `viewStats` | 9832 |  |
| `statsSegHtml` | 9835 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 9878 |  |
| `bmiCategory` | 9885 |  |
| `weightRecords` | 9894 |  |
| `weightForDate` | 9902 |  |
| `weightInRange` | 9907 |  |
| `weightRangeSwitchHtml` | 9913 |  |
| `weightLineChart` | 9916 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 9918 |  |
| `weightSummaryHtml` | 9920 |  |
| `weightFatPanel` | 9924 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 9926 |  |
| `weightStatsPanel` | 9931 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 9938 |  |
| `habitManageRows` | 9947 |  |
| `archivedHabitRows` | 10007 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 10021 |  |
| `medMealRank` | 10023 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 10024 |  |
| `medShortName` | 10026 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 10029 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 10031 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 10052 |  |
| `isPeriodic` | 10093 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 10101 |  |
| `notifyPlanOf` | 10131 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 10158 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 10168 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 10172 |  |
| `schedWdTagRefresh` | 10177 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 10196 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 10213 |  |
| `schedDueRaw` | 10225 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 10237 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 10249 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 10259 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 10268 |  |
| `habitDueOn` | 10282 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 10301 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 10314 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 10393 |  |
| `viewWeight` | 10411 |  |
| `essayAll` | 10437 |  |
| `essayList` | 10443 |  |
| `essayExcerpt` | 10448 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 10467 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 10471 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 10474 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 10475 |  |
| `mdList` | 10478 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 10482 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 10486 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 10490 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 10492 |  |
| `viewEssays` | 10494 |  |
| `morePagesSheet` | 10540 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 10577 |  |
| `installTipHtml` | 10600 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 10620 |  |
| `icsLoad` | 10625 |  |
| `icsReset` | 10642 |  |
| `icsCopy` | 10666 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 10693 |  |
| `pushLoad` | 10699 |  |
| `pushHookInput` | 10722 |  |
| `pushSave` | 10731 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 10757 |  |
| `pushBoxHtml` | 10775 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 10869 |  |
| `saveModuleNotifyChannels` | 10878 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 10888 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 10895 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 10919 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 10945 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 10952 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 10973 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 10979 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 10994 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 11032 |  |
| `notifyGuardChannelsIn` | 11051 |  |
| `notifyWatchChannelGuards` | 11093 |  |
| `notifyItemsUsingChannel` | 11112 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 11134 |  |
| `mailStateText` | 11139 |  |
| `mailLoad` | 11146 |  |
| `mailValues` | 11164 |  |
| `mailCheck` | 11176 |  |
| `mailSave` | 11189 |  |
| `mailTest` | 11206 |  |
| `siteMailLoad` | 11238 |  |
| `siteMailPanelHtml` | 11252 |  |
| `siteMailSave` | 11304 |  |
| `siteMailTest` | 11327 |  |
| `mailPanelHtml` | 11338 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 11410 |  |
| `installBoxHtml` | 11418 |  |
| `remindPanelHtml` | 11435 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 11479 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 11499 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 11509 |  |
| `noticePanelHtml` | 11528 |  |
| `viewModules` | 11561 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 11599 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 11641 |  |
| `notifyRouteLoad` | 11647 |  |
| `notifyHistoryLoad` | 11687 |  |
| `renderNotifyHistory` | 11702 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 11716 |  |
| `notifyHistoryHtml` | 11775 |  |
| `notifyRoutePanel` | 11803 |  |
| `notifyRouteGlobalHtml` | 11808 |  |
| `notifyBoardOn` | 11837 |  |
| `notifyChannelAllOn` | 11844 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 11854 |  |
| `notifyRouteTplUserBodyHtml` | 11915 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 12006 |  |
| `notifyTplVars` | 12035 |  |
| `notifyTplApply` | 12111 |  |
| `notifyColorHex` | 12118 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 12126 |  |
| `notifyMailCardHtml` | 12141 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 12163 |  |
| `notifyInQuietNow` | 12199 |  |
| `notifyRowChannels` | 12214 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 12228 |  |
| `notifyLocalKind` | 12277 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 12289 |  |
| `notifyPlanFiltered` | 12343 |  |
| `notifyPriClass` | 12366 |  |
| `notifyCardChanRow` | 12371 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 12392 |  |
| `renderNotifyPlanList` | 12430 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 12456 |  |
| `siteTplHtmlBody` | 12464 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 12488 |  |
| `notifySiteTplPreviewHtml` | 12539 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 12554 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 12571 |  |
| `notifySiteTplReset` | 12592 |  |
| `notifySiteTplTest` | 12603 |  |
| `notifyRoutePlanHtml` | 12616 |  |
| `viewNotifyRoute` | 12658 |  |
| `notifyRouteSaveCore` | 12687 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 12717 |  |
| `notifyTplSave` | 12722 |  |
| `notifyTplReset` | 12747 |  |
| `notifyTplResetAll` | 12761 |  |
| `notifyRouteRefreshPlan` | 12791 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 12804 |  |
| `saveNoticeForm` | 12868 |  |
| `noticeSendNow` | 12901 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 12917 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 12961 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 12982 |  |
| `normalizeNavOrder` | 13097 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 13113 |  |
| `siteFooter` | 13133 |  |
| `lpPageCard` | 13164 |  |
| `lpNoteCard` | 13172 |  |
| `landingHtml` | 13177 |  |
| `bootSkelHtml` | 13283 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 13309 |  |
| `updateShell` | 13612 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 13666 |  |
| `bindView` | 13773 |  |
| `bindBoardContext` | 13821 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 13840 |  |
| `cnDate` | 13844 |  |
| `archiveTask` | 13848 |  |
| `unarchiveTask` | 13858 |  |
| `archiveModal` | 13869 |  |
| `taskArchViewModal` | 13905 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 13944 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 13957 |  |
| `reorderTask` | 14050 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 14086 |  |
| `openBreathingModal` | 14091 |  |
| `breathingStart` | 14113 |  |
| `modalInputSnapshot` | 14195 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 14205 |  |
| `openModal` | 14216 |  |
| `closeModal` | 14250 |  |
| `bindTaskForm` | 14277 |  |
| `bindHabitForm` | 14305 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 14367 |  |
| `taskSubsHtml` | 14372 |  |
| `taskFoldOpen` | 14384 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 14390 |  |
| `bindTaskSubs` | 14402 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 14464 |  |
| `prioBadgeCls` | 14470 |  |
| `taskDateLabel` | 14474 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 14488 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 14493 |  |
| `taskLogText` | 14499 |  |
| `taskLogItemHtml` | 14511 |  |
| `taskCommentHtml` | 14516 |  |
| `taskTimelineHtml` | 14530 |  |
| `taskTimelineCount` | 14542 |  |
| `refreshTaskTimeline` | 14545 |  |
| `addTaskComment` | 14556 |  |
| `bindTaskTimeline` | 14573 |  |
| `taskLogAdd` | 14621 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 14629 |  |
| `renderTaskDetail` | 14640 |  |
| `bindTaskDetail` | 14724 |  |
| `taskFormSig` | 14759 |  |
| `isTaskDirty` | 14784 |  |
| `tryTaskClose` | 14798 |  |
| `dtpRangeLabel` | 14816 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 14834 |  |
| `dtpRangeRefresh` | 14843 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 14853 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 14953 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 14995 |  |
| `dtpNextHalf` | 15012 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 15020 |  |
| `dtpPanelDateText` | 15025 |  |
| `dtpTimeVal` | 15037 |  |
| `dtpSetTimeVal` | 15038 |  |
| `dtpIsCross` | 15039 |  |
| `dtpSyncEndTime` | 15041 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 15046 |  |
| `bindDtpEl` | 15076 |  |
| `dtpPickDay` | 15145 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 15167 |  |
| `renderDtpTimeList` | 15184 |  |
| `openDtpTl` | 15211 |  |
| `closeDtpTl` | 15219 |  |
| `dtpApplyTimeInput` | 15226 |  |
| `dtpStepTime` | 15244 |  |
| `renderTaskDtp` | 15254 |  |
| `openTaskDtp` | 15306 |  |
| `closeTaskDtp` | 15337 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 15363 | let popOpenedAt 0 |
| `confirmPopOpen` | 15384 |  |
| `openConfirmPop` | 15389 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 15428 |  |
| `dayTipNextDue` | 15441 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 15450 |  |
| `dayTipQuitHtml` | 15531 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 15557 |  |
| `closeDayTip` | 15584 |  |
| `dayTipOpen` | 15591 |  |
| `scheduleDayTipHide` | 15595 |  |
| `closeConfirmPop` | 15618 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 15627 |  |
| `undoReinsert` | 15635 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 15643 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 15671 |  |
| `initSchedForm` | 15983 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 16029 |  |
| `medFormModal` | 16117 |  |
| `bindMedForm` | 16119 |  |
| `profileModal` | 16121 |  |
| `saveBodyProfileForm` | 16123 |  |
| `weightModal` | 16125 |  |
| `bindWeightForm` | 16127 |  |
| `saveWeightForm` | 16129 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 16133 |  |
| `mdApply` | 16136 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 16140 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 16159 |  |
| `saveEssayForm` | 16185 |  |
| `helpModal` | 16223 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 16246 |  |
| `saveTaskForm` | 16250 |  |
| `saveHabitForm` | 16363 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 16520 |  |
| `bindModuleForm` | 16577 |  |
| `saveModuleForm` | 16603 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 16676 |  |
| `bindWaterPage` | 16690 |  |
| `saveWaterSettings` | 16692 |  |
| `saveWaterNotify` | 16694 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 16699 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 16701 |  |
| `saveBreatheSettings` | 16703 |  |
| `saveBreatheNotify` | 16705 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 16716 |  |
| `moveChanState` | 16749 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 16779 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 16818 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 17131 |  |
| `moveSkippedRecs` | 17217 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 17229 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 17241 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 17252 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 17260 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 17390 |  |
| `moveDataFields` | 17614 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 17621 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 17633 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 17648 |  |
| `saveMoveNotify` | 17775 |  |
| `movePushFixed` | 17790 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 17819 |  |
| `moveSkipConfirm` | 17851 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 17867 |  |
| `moveUndoSport` | 17887 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 17908 |  |
| `moveEditRecord` | 17942 |  |
| `moveDelRecord` | 17948 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 17992 |  |
| `repairBackup` | 17995 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 18002 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 18074 |  |
| `download` | 18080 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 18109 |  |
| `icsFold` | 18113 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 18115 |  |
| `icsLocal` | 18120 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 18124 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 18128 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 18130 |  |
| `buildICS` | 18132 |  |
| `quickAddModal` | 18490 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 18513 |  |
| `nextRepeatDate` | 18515 |  |
| `completeRecurringTask` | 18517 |  |
| `uncompleteRecurringTask` | 18551 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 20472 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2827 | 是 |
| `admin-panel` | 1914 | 是 |
| `admin-user-close` | 2888 | 是 |
| `admin-user-email` | 2927 | 是 |
| `admin-user-name-save` | 2914 | 是 |
| `admin-user-password` | 2921 | 是 |
| `admin-user-status` | 2907 | 是 |
| `app-install` | 10609 | 是 |
| `archive-clear` | 13896 | 是 |
| `archive-open` | 7750 | 是 |
| `board-filter-clear` | 7759 | 是 |
| `board-filter-day` | 7473 | 是 |
| `board-focus` | 7498 | 是 |
| `board-quick` | 7714 | 是 |
| `board-tag` | 7717 | 是 |
| `breathing-start` | 6935 | 是 |
| `card-move` | 7285 | 是 |
| `card-sort` | 7389 | 是 |
| `card-sort-reset` | 7388 | 是 |
| `clear-done` | 7749 | 是 |
| `close-modal` | 2330 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2740 | 是 |
| `cloud-login` | 1638 | 是 |
| `cloud-logout` | 1915 | 是 |
| `cloud-register` | 1927 | 是 |
| `cloud-retry` | 1928 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4734 | 是 |
| `crave-backfill` | 6551 | 是 |
| `crave-resist` | 6300 | 是 |
| `crave-smoke` | 6298 | 是 |
| `crave-tag` | 6313 | 是 |
| `crave-undo` | 6318 | 是 |
| `date-shift` | 7361 | 是 |
| `date-today` | 7354 | 是 |
| `day-tip` | 4229 | 是 |
| `day-tip-go` | 15524 | 是 |
| `essay-del` | 10514 | 是 |
| `essay-edit` | 10513 | 是 |
| `essay-md-toggle` | 16178 | 是 |
| `essay-new` | 10528 | 是 |
| `essay-tag-filter` | 10504 | 是 |
| `essay-view` | 10506 | 是 |
| `export-csv` | 11488 | 是 |
| `export-json` | 11486 | 是 |
| `forgot-password` | 2328 | 是 |
| `habit-archive` | 10000 | 是 |
| `habit-dec` | 6220 | 是 |
| `habit-del` | 10001 | 是 |
| `habit-edit` | 9998 | 是 |
| `habit-inc` | 6223 | 是 |
| `habit-new` | 10398 | 是 |
| `habit-no` | 6239 | 是 |
| `habit-ok` | 6242 | 是 |
| `habit-restore` | 10013 | 是 |
| `habit-set` | 6213 | 是 |
| `habit-sort` | 9942 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3202 | 是 |
| `history-preview` | 3167 | 是 |
| `history-restore` | 3168 | 是 |
| `ics-copy` | 11460 | 是 |
| `ics-export` | 11462 | 是 |
| `ics-reset` | 11461 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 10610 | 是 |
| `mail-cancel` | 11397 | 是 |
| `mail-off` | 11398 | 是 |
| `mail-save` | 11396 | 是 |
| `mail-test` | 11213 | 是 |
| `module-toggle` | 11582 | 是 |
| `more-go` | 10551 | 是 |
| `more-open` | 13754 | 是 |
| `move-add-rec` | 8243 | 是 |
| `move-del` | 8391 | 是 |
| `move-do` | 8350 | 是 |
| `move-edit` | 8390 | 是 |
| `move-fill` | 8344 | 是 |
| `move-goto` | 6820 | 是 |
| `move-log` | 8389 | 是 |
| `move-new` | 8244 | 是 |
| `move-rec` | 8367 | 是 |
| `move-skip` | 17559 | 是 |
| `move-skip-ok` | 17862 | 是 |
| `move-stat-metric` | 8898 | 是 |
| `move-stat-mode` | 8803 | 是 |
| `move-stat-range` | 8820 | 是 |
| `move-undo` | 8346 | 是 |
| `nav-reset` | 12954 | 是 |
| `notice-del` | 11542 | 是 |
| `notice-edit` | 11541 | 是 |
| `notice-new` | 11547 | 是 |
| `notice-send` | 11538 | 是 |
| `notice-toggle` | 11539 | 是 |
| `notice-wk` | 12811 | 是 |
| `notify-board-ch` | 11862 | 是 |
| `notify-board-toggle` | 11874 | 是 |
| `notify-channel-master` | 11899 | 是 |
| `notify-global-toggle` | 11822 | 是 |
| `notify-hist-refresh` | 11798 | 是 |
| `notify-item` | 5641 | 是 |
| `notify-more` | 5703 | 是 |
| `notify-off` | 11447 | 是 |
| `notify-on` | 11448 | 是 |
| `notify-plan-clear` | 12652 | 是 |
| `notify-plan-item` | 12411 | 是 |
| `notify-plan-refresh` | 12653 | 是 |
| `notify-quiet-toggle` | 11889 | 是 |
| `notify-readall` | 5698 | 是 |
| `notify-site-mailmode` | 12518 | 是 |
| `notify-site-reset` | 12529 | 是 |
| `notify-site-save` | 12527 | 是 |
| `notify-site-scene` | 12501 | 是 |
| `notify-site-test` | 12528 | 是 |
| `notify-site-var` | 12513 | 是 |
| `notify-tpl-insert` | 11982 | 是 |
| `notify-tpl-mailmode` | 11988 | 是 |
| `notify-tpl-reset` | 11998 | 是 |
| `notify-tpl-reset-all` | 11999 | 是 |
| `notify-tpl-save` | 11997 | 是 |
| `notify-tpl-scene` | 11925 | 是 |
| `notify-tpl-tab` | 12020 | 是 |
| `pack-cf-edit` | 6560 | 是 |
| `pack-cf-ok` | 6559 | 是 |
| `pack-open` | 3572 | 是 |
| `pick-week-day` | 7099 | 是 |
| `profile-save` | 2726 | 是 |
| `push-cancel` | 10811 | 是 |
| `push-edit` | 10812 | 是 |
| `push-off` | 10814 | 是 |
| `push-refresh` | 10815 | 是 |
| `push-save` | 10810 | 是 |
| `push-test` | 10813 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6333 | 是 |
| `quit-dec` | 6343 | 是 |
| `quit-mark` | 6349 | 是 |
| `reg-send-code` | 2471 | 是 |
| `remind-dismiss` | 5740 | 是 |
| `remind-go` | 5739 | 是 |
| `reset` | 11489 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4762 | 是 |
| `set-layout` | 12989 | 是 |
| `set-mode` | 13017 | 是 |
| `set-mood` | 7340 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 11297 | 是 |
| `site-mail-test` | 11298 | 是 |
| `subtab` | 9689 | 是 |
| `sync-dismiss` | 1996 | 是 |
| `task-arch-view` | 13882 | 是 |
| `task-archive` | 7544 | 是 |
| `task-archive-del` | 13884 | 是 |
| `task-cancel` | 14939 | 是 |
| `task-del` | 7608 | 是 |
| `task-done-toggle` | 14714 | 是 |
| `task-edit` | 7073 | 是 |
| `task-md-toggle` | 14881 | 是 |
| `task-move` | 7604 | 是 |
| `task-new` | 7732 | 是 |
| `task-range` | 7670 | 是 |
| `task-restore` | 7606 | 是 |
| `task-toggle` | 7064 | 是 |
| `task-unarchive` | 13883 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7320 | 是 |
| `today-expand` | 7321 | 是 |
