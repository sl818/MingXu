# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 138 |  |
| `switchRowHtml` | 144 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 150 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 187 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 199 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 364 |  |
| `migrateColors` | 436 |  |
| `migratePinned` | 449 |  |
| `migrateStock` | 460 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 488 |  |
| `migrateQuitHabit` | 528 |  |
| `ensureBreathingHabit` | 539 |  |
| `normalizeBodyProfile` | 584 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 595 |  |
| `normalizeWeightRecord` | 600 |  |
| `normalizeEssayTags` | 626 |  |
| `normalizeEssayRecord` | 636 |  |
| `isPlainObject` | 654 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 664 |  |
| `moduleKeyOf` | 667 |  |
| `breatheDefaultTimes` | 676 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 685 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 687 |  |
| `seedModules` | 729 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 789 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 917 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 977 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1086 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1111 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1124 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1147 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1158 |  |
| `normalizeChecks` | 1175 |  |
| `normalizeSkips` | 1198 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1215 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1242 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1268 |  |
| `ensureStateMaps` | 1277 |  |
| `migrateQuitCravings` | 1307 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1345 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1359 |  |
| `normalizeNotices` | 1375 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1421 |  |
| `cdCatName` | 1425 |  |
| `cdColorOk` | 1430 |  |
| `normalizeCountdowns` | 1434 |  |
| `normalizeState` | 1481 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1490 |  |
| `loadLegacyState` | 1532 |  |
| `clearLegacyState` | 1542 |  |
| `goHome` | 1644 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1756 |  |
| `persistCloudMeta` | 1762 |  |
| `resetLocalForAccount` | 1775 |  |
| `save` | 1788 |  |
| `cloudOnLocalChange` | 1798 |  |
| `cloudApi` | 1817 |  |
| `cloudFetchMe` | 1857 |  |
| `cloudStatusText` | 1883 |  |
| `cloudPanelHtml` | 1888 |  |
| `updateSyncIndicator` | 1939 |  |
| `cloudRefreshUI` | 1997 |  |
| `cloudApplyRemote` | 2008 |  |
| `cloudSyncFromServer` | 2037 |  |
| `cloudPush` | 2105 |  |
| `mergeMoveModule` | 2184 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2229 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2231 |  |
| `cloudInit` | 2269 |  |
| `regLabel` | 2302 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2309 |  |
| `forgotPasswordModal` | 2334 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2350 |  |
| `passwordResetModal` | 2379 |  |
| `cloudDoReset` | 2396 |  |
| `checkResetToken` | 2429 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2439 |  |
| `registerSendCode` | 2487 |  |
| `cloudDoLogin` | 2521 |  |
| `cloudDoRegister` | 2576 |  |
| `cloudLogout` | 2661 |  |
| `cloudAccountModal` | 2705 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2742 |  |
| `cloudDoChangePassword` | 2767 |  |
| `adminPanelHtml` | 2798 |  |
| `openAdminPanel` | 2850 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2873 |  |
| `adminUserUpdate` | 2944 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2962 |  |
| `adminDoResetPassword` | 2976 |  |
| `adminDoResetEmail` | 2997 |  |
| `adminDoToggleStatus` | 3015 |  |
| `adminSaveSettings` | 3053 |  |
| `flushPendingSave` | 3085 |  |
| `cloudManualSync` | 3104 |  |
| `historyReasonLabel` | 3121 |  |
| `historyDate` | 3125 |  |
| `historyModal` | 3131 |  |
| `loadHistoryList` | 3148 |  |
| `historyPreviewModal` | 3174 |  |
| `restoreHistory` | 3208 |  |
| `cloudMaybePull` | 3233 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3240 |  |
| `isSkipped` | 3246 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3250 |  |
| `setCount` | 3261 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3300 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3306 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3311 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3318 |  |
| `isMultiSlip` | 3326 | 戒除的打卡方式（v79） |
| `quitWord` | 3330 |  |
| `craveCn` | 3332 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3337 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3347 |  |
| `tsDay` | 3351 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3352 |  |
| `dtLocalVal` | 3354 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3355 |  |
| `cravingsOf` | 3361 |  |
| `dayCravings` | 3364 |  |
| `lastSmokeTs` | 3367 |  |
| `quitStartDay` | 3373 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3380 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3388 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3400 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3418 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3426 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3437 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3457 |  |
| `spanOf` | 3486 |  |
| `currentSpan` | 3494 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3500 |  |
| `packUsed` | 3505 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3511 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3518 | 还没轮到的包 库存 |
| `spanOnDay` | 3524 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3534 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3544 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3552 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3578 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3585 |  |
| `packSpanEnd` | 3596 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3599 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3604 |  |
| `packCompareLine` | 3608 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3623 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3644 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3654 |  |
| `addCraving` | 3665 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3734 |  |
| `logHabit` | 3744 |  |
| `logMed` | 3756 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3770 |  |
| `isPrn` | 3773 |  |
| `cnCount` | 3780 |  |
| `mealLabelOf` | 3783 |  |
| `offsetText` | 3787 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3797 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3808 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3821 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3834 |  |
| `medDoseSlots` | 3851 |  |
| `medActiveOn` | 3854 |  |
| `medScheduledFor` | 3861 |  |
| `medScheduledCount` | 3872 |  |
| `doseAt` | 3875 |  |
| `medTakenFor` | 3880 |  |
| `medTakenCount` | 3883 |  |
| `medAllTaken` | 3886 |  |
| `medNextDose` | 3890 |  |
| `hasMedDoses` | 3893 |  |
| `prnKeys` | 3897 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3908 |  |
| `medStockBase` | 3916 |  |
| `medStockUsed` | 3924 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3942 |  |
| `medStockDays` | 3947 |  |
| `medStockLabel` | 3954 |  |
| `medStockBaseLabel` | 3962 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 3971 |  |
| `saveStockCheck` | 4009 |  |
| `medCourseLabelOn` | 4036 |  |
| `medCourseLabel` | 4055 |  |
| `takeDose` | 4058 |  |
| `undoDose` | 4070 |  |
| `hasRecords` | 4081 |  |
| `met` | 4094 |  |
| `activeHabits` | 4124 |  |
| `assessmentHabits` | 4135 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4146 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4155 |  |
| `rateOver` | 4161 |  |
| `statsRangeDays` | 4173 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4194 |  |
| `overallStreak` | 4199 |  |
| `habitStreak` | 4205 |  |
| `shiftDay` | 4215 |  |
| `streakOn` | 4218 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4261 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4298 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4308 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4348 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4356 |  |
| `habitWeekDone` | 4393 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4404 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4408 |  |
| `deadlineDiff` | 4420 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4435 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4497 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4501 |  |
| `habitPulse` | 4504 |  |
| `habitStateText` | 4530 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4547 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4551 |  |
| `pendingTasks` | 4556 |  |
| `taskRepeatLabel` | 4562 |  |
| `dueText` | 4567 |  |
| `greet` | 4580 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4625 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4630 |  |
| `ring` | 4633 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4659 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4661 |  |
| `searchTextOf` | 4707 |  |
| `searchResults` | 4711 |  |
| `searchHighlight` | 4724 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4742 |  |
| `parseCommand` | 4755 |  |
| `runCommand` | 4816 |  |
| `searchBodyHtml` | 4885 |  |
| `openSearch` | 4925 |  |
| `searchSyncCount` | 4947 |  |
| `searchRerenderBody` | 4963 |  |
| `closeSearch` | 4970 |  |
| `searchLocate` | 4985 |  |
| `searchGo` | 4995 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5048 |  |
| `remindItems` | 5056 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5235 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5393 |  |
| `notifyLogLater` | 5397 |  |
| `notifyLogNorm` | 5403 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5431 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5449 |  |
| `notifyLogUnreadCount` | 5455 |  |
| `notifyLogAtFor` | 5463 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5472 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5487 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5551 |  |
| `notifyLogReadAll` | 5567 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5581 |  |
| `notifyLogDayLabel` | 5599 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5625 | let cfLive 0 |
| `confettiDone` | 5714 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5733 |  |
| `taskFxRun` | 5738 |  |
| `heroNotifyEntryHtml` | 5756 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5771 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5788 |  |
| `notifyCenterHtml` | 5806 |  |
| `notifyCenterRefresh` | 5863 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5869 |  |
| `remindBannerHtml` | 5881 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5900 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5911 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5926 |  |
| `notifyWanted` | 5933 |  |
| `notifyState` | 5938 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5944 |  |
| `notifyMarkSent` | 5951 |  |
| `notifyEnable` | 5959 |  |
| `notifyDisable` | 5981 |  |
| `remindKind` | 5990 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6002 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6008 |  |
| `notifyPing` | 6038 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6075 |  |
| `isStandalone` | 6080 |  |
| `installApp` | 6085 |  |
| `installTipDismissed` | 6098 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6123 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6132 |  |
| `notify` | 6137 |  |
| `startNbar` | 6191 |  |
| `pauseNbar` | 6198 |  |
| `resumeNbar` | 6206 |  |
| `restartNbar` | 6215 |  |
| `removeNbar` | 6227 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6235 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6277 |  |
| `habitCard` | 6419 |  |
| `craveTagModal` | 6609 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6642 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6785 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6799 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6811 |  |
| `isArchived` | 6815 |  |
| `doseTimes` | 6819 |  |
| `humanDuration` | 6831 |  |
| `waterTimesN` | 6841 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6842 |  |
| `waterGoalMl` | 6843 |  |
| `waterMlOf` | 6844 |  |
| `waterLastAt` | 6845 |  |
| `waterDayTimes` | 6847 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6850 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6853 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6856 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6861 |  |
| `moveMonthCount` | 6876 |  |
| `moveLastText` | 6888 |  |
| `moveUsualTime` | 6902 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6915 |  |
| `moveRingHtml` | 6926 |  |
| `moveCardHtml` | 6947 |  |
| `fmtDur` | 7007 |  |
| `habitTotalCount` | 7014 |  |
| `breathWavePath` | 7021 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7036 |  |
| `breathingCard` | 7040 |  |
| `vitalCard` | 7123 |  |
| `medCard` | 7237 |  |
| `medSheetHtml` | 7391 |  |
| `taskRow` | 7482 |  |
| `weekPanel` | 7500 |  |
| `heroWeekPanel` | 7542 |  |
| `railWeekHtml` | 7582 | 右栏：本周概览 |
| `railRemindHtml` | 7615 | 右栏：下一次用药提醒 |
| `viewToday` | 7650 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7864 |  |
| `boardMdText` | 7872 |  |
| `boardMiniCalHtml` | 7876 |  |
| `boardUpcomingHtml` | 7908 |  |
| `taskDetailHtml` | 7950 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 7974 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 7985 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8002 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8051 |  |
| `taskStats` | 8064 |  |
| `taskStatsPanel` | 8077 |  |
| `viewBoard` | 8109 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8205 |  |
| `quitPanelBody` | 8255 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8313 |  |
| `monthHabitRowsHtml` | 8363 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8387 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8435 |  |
| `dayTasks` | 8461 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8475 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8482 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8491 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8493 |  |
| `taskHitsDay` | 8498 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8501 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8505 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8511 |  |
| `cdCycle` | 8515 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8518 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8519 |  |
| `cdColorOf` | 8520 |  |
| `cdCard` | 8524 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8526 |  |
| `viewCountdown` | 8530 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8534 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 8536 |  |
| `cdSyncSwatches` | 8540 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 8542 |  |
| `viewCalendar` | 8546 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 8548 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 8581 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 8646 |  |
| `medAdherenceRange` | 8661 |  |
| `medAdherenceMoM` | 8673 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 8689 |  |
| `monthReviewBody` | 8740 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 8775 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 8785 |  |
| `openMonthSummary` | 8904 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 8987 |  |
| `quitPageHead` | 8995 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9016 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9046 | let breatheStatRange 7 |
| `breatheGroups` | 9047 |  |
| `breatheCycles` | 9048 |  |
| `breatheHead` | 9050 |  |
| `breatheBenefitsHtml` | 9052 |  |
| `breatheSettingsHtml` | 9054 |  |
| `breatheRangeAgg` | 9057 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9061 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 9064 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 9066 |  |
| `viewBreathe` | 9068 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 9071 |  |
| `waterBenefitsHtml` | 9073 |  |
| `waterSettingsHtml` | 9075 |  |
| `waterHourBuckets` | 9078 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 9080 |  |
| `waterNotifyHtml` | 9082 |  |
| `viewWater` | 9084 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 9086 |  |
| `moveSports` | 9089 |  |
| `moveRecords` | 9093 |  |
| `moveSportById` | 9100 |  |
| `moveTargetOf` | 9104 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 9110 | 某运动在某天的记录 |
| `moveProgress` | 9118 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 9130 |  |
| `movePendingRec` | 9137 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 9146 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 9154 |  |
| `moveMet` | 9162 | 运动模块整体达标。 |
| `moveFreqText` | 9170 |  |
| `moveHead` | 9183 |  |
| `moveSportRingHtml` | 9194 |  |
| `moveSportCardHtml` | 9204 |  |
| `moveSportsHtml` | 9341 |  |
| `moveRecSummary` | 9354 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 9386 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 9400 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 9413 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 9465 |  |
| `moveStatBounds` | 9472 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 9490 |  |
| `moveStatVolume` | 9494 |  |
| `moveStatMetricVal` | 9497 |  |
| `moveStatDayScore` | 9505 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 9509 |  |
| `moveStatBuckets` | 9577 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 9616 | —— 手写图表 —— |
| `moveStatMiniSvg` | 9647 |  |
| `moveStatBarsHtml` | 9657 |  |
| `moveStatRankHtml` | 9673 |  |
| `moveStatDistHtml` | 9681 |  |
| `moveStatRingHtml` | 9689 |  |
| `moveStatKpiHtml` | 9697 |  |
| `moveStatDeltaHtml` | 9701 |  |
| `moveStatMetrics` | 9710 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 9719 |  |
| `moveNotifyHtml` | 10139 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 10161 |  |
| `statsWaterPanel` | 10174 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 10243 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 10269 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 10364 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 10399 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 10443 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 10496 |  |
| `quitDailySmoke` | 10570 | 汇总派生值（v107） |
| `quitStartAvg` | 10573 |  |
| `quitNowAvg` | 10582 |  |
| `quitWeekAvgs` | 10588 |  |
| `quitSumCardsHtml` | 10604 |  |
| `quitSumPanel` | 10766 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 10774 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 10803 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 10820 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 10872 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 10883 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 10917 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 10965 |  |
| `quitBaselineModal` | 10982 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 11004 |  |
| `quitHoursStrip` | 11028 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 11050 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 11095 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 11117 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 11140 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 11173 |  |
| `packModal` | 11230 |  |
| `savePackForm` | 11249 |  |
| `backfillModal` | 11288 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 11312 |  |
| `packCfModal` | 11344 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 11358 |  |
| `algoModal` | 11378 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 11479 |  |
| `money` | 11516 |  |
| `moneyNum` | 11520 |  |
| `moneyList` | 11521 |  |
| `moneyTypeLabel` | 11525 |  |
| `moneyStrategyLabel` | 11529 |  |
| `moneyLive` | 11534 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 11540 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 11557 |  |
| `ymNow` | 11568 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 11569 |  |
| `ymLabel` | 11570 |  |
| `ymShort` | 11572 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 11577 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 11594 |  |
| `moneyOrder` | 11668 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 11695 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 11798 |  |
| `subTabsHtml` | 11802 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 11821 |  |
| `moneyFmt` | 11825 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 11827 |  |
| `moneyOverviewView` | 11829 |  |
| `moneyDebtsView` | 11831 |  |
| `moneyDebtsSummaryHtml` | 11835 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 11844 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 11847 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 11850 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 11853 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 11862 |  |
| `moneyCats` | 11863 |  |
| `moneySum` | 11864 |  |
| `moneyBudgetSplit` | 11865 |  |
| `moneyDailySpentThisMonth` | 11868 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 11869 |  |
| `moneyBudgetView` | 11871 |  |
| `moneyIncomeModal` | 11873 |  |
| `saveMoneyIncome` | 11875 |  |
| `moneyCatModal` | 11877 |  |
| `saveMoneyCat` | 11879 |  |
| `moneySpendModal` | 11881 |  |
| `saveMoneySpend` | 11883 |  |
| `moneyLogView` | 11885 |  |
| `moneySnowModal` | 11887 |  |
| `saveMoneySnow` | 11889 |  |
| `moneyLogModal` | 11891 |  |
| `saveMoneyLog` | 11893 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 11902 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 11907 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 11909 |  |
| `moneyToolsView` | 11911 |  |
| `moneyIntroModal` | 11916 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 11918 |  |
| `moneyDebtModal` | 11920 |  |
| `saveMoneyDebt` | 11922 |  |
| `viewStats` | 11948 |  |
| `statsSegHtml` | 12280 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 12290 |  |
| `bmiCategory` | 12297 |  |
| `weightRecords` | 12306 |  |
| `weightForDate` | 12314 |  |
| `weightInRange` | 12319 |  |
| `weightRangeSwitchHtml` | 12325 |  |
| `weightLineChart` | 12332 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 12416 |  |
| `weightSummaryHtml` | 12425 |  |
| `weightFatPanel` | 12452 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 12489 |  |
| `weightStatsPanel` | 12513 |  |
| `habitSortHtml` | 12555 |  |
| `habitManageRows` | 12564 |  |
| `archivedHabitRows` | 12624 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 12644 |  |
| `medMealRank` | 12654 |  |
| `medSortFn` | 12658 |  |
| `medShortName` | 12668 |  |
| `medRowHtml` | 12676 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 12756 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 12849 |  |
| `isPeriodic` | 12890 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 12898 |  |
| `notifyPlanOf` | 12928 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 12955 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 12965 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 12969 |  |
| `schedWdTagRefresh` | 12974 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 12993 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 13010 |  |
| `schedDueRaw` | 13022 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 13034 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 13046 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 13056 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 13065 |  |
| `habitDueOn` | 13079 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 13098 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 13111 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 13190 |  |
| `viewWeight` | 13208 |  |
| `essayAll` | 13299 |  |
| `essayList` | 13305 |  |
| `essayExcerpt` | 13310 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 13329 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 13333 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 13336 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 13337 |  |
| `mdList` | 13340 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 13344 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 13348 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 13352 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 13354 |  |
| `viewEssays` | 13356 |  |
| `morePagesSheet` | 13402 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 13439 |  |
| `installTipHtml` | 13462 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 13482 |  |
| `icsLoad` | 13487 |  |
| `icsReset` | 13504 |  |
| `icsCopy` | 13528 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 13555 |  |
| `pushLoad` | 13561 |  |
| `pushHookInput` | 13584 |  |
| `pushSave` | 13593 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 13619 |  |
| `pushBoxHtml` | 13637 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 13731 |  |
| `saveModuleNotifyChannels` | 13740 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 13750 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 13757 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 13781 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 13807 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 13814 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 13835 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 13841 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 13856 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 13894 |  |
| `notifyGuardChannelsIn` | 13913 |  |
| `notifyWatchChannelGuards` | 13955 |  |
| `notifyItemsUsingChannel` | 13974 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 13996 |  |
| `mailStateText` | 14001 |  |
| `mailLoad` | 14008 |  |
| `mailValues` | 14026 |  |
| `mailCheck` | 14038 |  |
| `mailSave` | 14051 |  |
| `mailTest` | 14068 |  |
| `siteMailLoad` | 14100 |  |
| `siteMailPanelHtml` | 14114 |  |
| `siteMailSave` | 14166 |  |
| `siteMailTest` | 14189 |  |
| `mailPanelHtml` | 14200 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 14272 |  |
| `installBoxHtml` | 14280 |  |
| `remindPanelHtml` | 14297 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 14341 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 14361 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 14371 |  |
| `noticePanelHtml` | 14390 |  |
| `viewModules` | 14423 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 14461 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 14503 |  |
| `notifyRouteLoad` | 14509 |  |
| `notifyHistoryLoad` | 14549 |  |
| `renderNotifyHistory` | 14564 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 14578 |  |
| `notifyHistoryHtml` | 14637 |  |
| `notifyRoutePanel` | 14665 |  |
| `notifyRouteGlobalHtml` | 14670 |  |
| `notifyBoardOn` | 14699 |  |
| `notifyChannelAllOn` | 14706 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 14716 |  |
| `notifyRouteTplUserBodyHtml` | 14777 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 14868 |  |
| `notifyTplVars` | 14897 |  |
| `notifyTplApply` | 14973 |  |
| `notifyColorHex` | 14980 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 14988 |  |
| `notifyMailCardHtml` | 15003 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 15025 |  |
| `notifyInQuietNow` | 15061 |  |
| `notifyRowChannels` | 15076 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 15090 |  |
| `notifyLocalKind` | 15139 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 15151 |  |
| `notifyPlanFiltered` | 15205 |  |
| `notifyPriClass` | 15228 |  |
| `notifyCardChanRow` | 15233 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 15254 |  |
| `renderNotifyPlanList` | 15292 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 15318 |  |
| `siteTplHtmlBody` | 15326 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 15350 |  |
| `notifySiteTplPreviewHtml` | 15401 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 15416 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 15433 |  |
| `notifySiteTplReset` | 15454 |  |
| `notifySiteTplTest` | 15465 |  |
| `notifyRoutePlanHtml` | 15478 |  |
| `viewNotifyRoute` | 15520 |  |
| `notifyRouteSaveCore` | 15549 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 15579 |  |
| `notifyTplSave` | 15584 |  |
| `notifyTplReset` | 15609 |  |
| `notifyTplResetAll` | 15623 |  |
| `notifyRouteRefreshPlan` | 15653 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 15666 |  |
| `saveNoticeForm` | 15730 |  |
| `noticeSendNow` | 15763 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 15779 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 15823 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 15844 |  |
| `normalizeNavOrder` | 15959 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 15975 |  |
| `siteFooter` | 15995 |  |
| `lpPageCard` | 16026 |  |
| `lpNoteCard` | 16034 |  |
| `landingHtml` | 16039 |  |
| `bootSkelHtml` | 16145 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 16171 |  |
| `updateShell` | 16474 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 16528 |  |
| `bindView` | 16635 |  |
| `bindBoardContext` | 16683 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 16702 |  |
| `cnDate` | 16706 |  |
| `archiveTask` | 16710 |  |
| `unarchiveTask` | 16720 |  |
| `archiveModal` | 16731 |  |
| `taskArchViewModal` | 16767 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 16806 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 16819 |  |
| `reorderTask` | 16912 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 16948 |  |
| `openBreathingModal` | 16953 |  |
| `breathingStart` | 16975 |  |
| `modalInputSnapshot` | 17057 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 17067 |  |
| `openModal` | 17078 |  |
| `closeModal` | 17112 |  |
| `bindTaskForm` | 17139 |  |
| `bindHabitForm` | 17167 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 17229 |  |
| `taskSubsHtml` | 17234 |  |
| `taskFoldOpen` | 17246 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 17252 |  |
| `bindTaskSubs` | 17264 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 17326 |  |
| `prioBadgeCls` | 17332 |  |
| `taskDateLabel` | 17336 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 17350 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 17355 |  |
| `taskLogText` | 17361 |  |
| `taskLogItemHtml` | 17373 |  |
| `taskCommentHtml` | 17378 |  |
| `taskTimelineHtml` | 17392 |  |
| `taskTimelineCount` | 17404 |  |
| `refreshTaskTimeline` | 17407 |  |
| `addTaskComment` | 17418 |  |
| `bindTaskTimeline` | 17435 |  |
| `taskLogAdd` | 17483 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 17491 |  |
| `renderTaskDetail` | 17502 |  |
| `bindTaskDetail` | 17586 |  |
| `taskFormSig` | 17621 |  |
| `isTaskDirty` | 17646 |  |
| `tryTaskClose` | 17660 |  |
| `dtpRangeLabel` | 17678 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 17696 |  |
| `dtpRangeRefresh` | 17705 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 17715 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 17815 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 17857 |  |
| `dtpNextHalf` | 17874 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 17882 |  |
| `dtpPanelDateText` | 17887 |  |
| `dtpTimeVal` | 17899 |  |
| `dtpSetTimeVal` | 17900 |  |
| `dtpIsCross` | 17901 |  |
| `dtpSyncEndTime` | 17903 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 17908 |  |
| `bindDtpEl` | 17938 |  |
| `dtpPickDay` | 18007 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 18029 |  |
| `renderDtpTimeList` | 18046 |  |
| `openDtpTl` | 18073 |  |
| `closeDtpTl` | 18081 |  |
| `dtpApplyTimeInput` | 18088 |  |
| `dtpStepTime` | 18106 |  |
| `renderTaskDtp` | 18116 |  |
| `openTaskDtp` | 18168 |  |
| `closeTaskDtp` | 18199 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 18225 | let popOpenedAt 0 |
| `confirmPopOpen` | 18246 |  |
| `openConfirmPop` | 18251 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 18290 |  |
| `dayTipNextDue` | 18303 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 18312 |  |
| `dayTipQuitHtml` | 18393 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 18446 |  |
| `closeDayTip` | 18473 |  |
| `dayTipOpen` | 18480 |  |
| `scheduleDayTipHide` | 18484 |  |
| `closeConfirmPop` | 18507 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 18516 |  |
| `undoReinsert` | 18524 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 18532 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 18560 |  |
| `initSchedForm` | 18872 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 18918 |  |
| `medFormModal` | 19006 |  |
| `bindMedForm` | 19128 |  |
| `profileModal` | 19194 |  |
| `saveBodyProfileForm` | 19214 |  |
| `weightModal` | 19249 |  |
| `bindWeightForm` | 19284 |  |
| `saveWeightForm` | 19308 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 19352 |  |
| `mdApply` | 19355 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 19359 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 19378 |  |
| `saveEssayForm` | 19404 |  |
| `helpModal` | 19442 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 19465 |  |
| `saveTaskForm` | 19469 |  |
| `saveHabitForm` | 19582 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 19739 |  |
| `bindModuleForm` | 19796 |  |
| `saveModuleForm` | 19822 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 19895 |  |
| `bindWaterPage` | 19909 |  |
| `saveWaterSettings` | 19911 |  |
| `saveWaterNotify` | 19913 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 19918 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 19920 |  |
| `saveBreatheSettings` | 19922 |  |
| `saveBreatheNotify` | 19924 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 19935 |  |
| `moveChanState` | 19968 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 19998 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 20037 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 20350 |  |
| `moveSkippedRecs` | 20436 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 20448 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 20460 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 20471 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 20479 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 20609 |  |
| `moveDataFields` | 20833 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 20840 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 20852 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 20867 |  |
| `saveMoveNotify` | 20994 |  |
| `movePushFixed` | 21009 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 21038 |  |
| `moveSkipConfirm` | 21070 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 21086 |  |
| `moveUndoSport` | 21106 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 21127 |  |
| `moveEditRecord` | 21161 |  |
| `moveDelRecord` | 21167 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 21211 |  |
| `repairBackup` | 21336 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 21343 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 21415 |  |
| `download` | 21421 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 21450 |  |
| `icsFold` | 21454 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 21456 |  |
| `icsLocal` | 21461 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 21465 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 21469 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 21471 |  |
| `buildICS` | 21473 |  |
| `quickAddModal` | 21831 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 21854 |  |
| `nextRepeatDate` | 21864 |  |
| `completeRecurringTask` | 21866 |  |
| `uncompleteRecurringTask` | 21900 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 23821 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2824 | 是 |
| `admin-panel` | 1911 | 是 |
| `admin-user-close` | 2885 | 是 |
| `admin-user-email` | 2924 | 是 |
| `admin-user-name-save` | 2911 | 是 |
| `admin-user-password` | 2918 | 是 |
| `admin-user-status` | 2904 | 是 |
| `algo-open` | 12208 | 是 |
| `app-install` | 13471 | 是 |
| `archive-clear` | 16758 | 是 |
| `archive-open` | 8173 | 是 |
| `board-filter-clear` | 8182 | 是 |
| `board-filter-day` | 7896 | 是 |
| `board-focus` | 7921 | 是 |
| `board-quick` | 8137 | 是 |
| `board-tag` | 8140 | 是 |
| `breathe-goto` | 10253 | 是 |
| `breathing-start` | 7117 | 是 |
| `card-move` | 7708 | 是 |
| `card-sort` | 7812 | 是 |
| `card-sort-reset` | 7811 | 是 |
| `clear-done` | 8172 | 是 |
| `close-modal` | 2327 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2737 | 是 |
| `cloud-login` | 1635 | 是 |
| `cloud-logout` | 1912 | 是 |
| `cloud-register` | 1924 | 是 |
| `cloud-retry` | 1925 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4889 | 是 |
| `crave-backfill` | 6733 | 是 |
| `crave-clear` | 9010 | 是 |
| `crave-clear-day` | 11069 | 是 |
| `crave-del` | 6631 | 是 |
| `crave-resist` | 6455 | 是 |
| `crave-set-s` | 6619 | 是 |
| `crave-set-tag` | 6614 | 是 |
| `crave-smoke` | 6453 | 是 |
| `crave-tag` | 6468 | 是 |
| `crave-undo` | 6473 | 是 |
| `date-shift` | 7784 | 是 |
| `date-today` | 7777 | 是 |
| `day-tip` | 4384 | 是 |
| `day-tip-go` | 18386 | 是 |
| `essay-del` | 13376 | 是 |
| `essay-edit` | 13375 | 是 |
| `essay-md-toggle` | 19397 | 是 |
| `essay-new` | 13390 | 是 |
| `essay-tag-filter` | 13366 | 是 |
| `essay-view` | 13368 | 是 |
| `export-csv` | 14350 | 是 |
| `export-json` | 14348 | 是 |
| `forgot-password` | 2325 | 是 |
| `habit-archive` | 12617 | 是 |
| `habit-dec` | 6375 | 是 |
| `habit-del` | 12618 | 是 |
| `habit-edit` | 12615 | 是 |
| `habit-inc` | 6378 | 是 |
| `habit-new` | 13195 | 是 |
| `habit-no` | 6394 | 是 |
| `habit-ok` | 6397 | 是 |
| `habit-restore` | 12630 | 是 |
| `habit-set` | 6368 | 是 |
| `habit-sort` | 12559 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3199 | 是 |
| `history-preview` | 3164 | 是 |
| `history-restore` | 3165 | 是 |
| `ics-copy` | 14322 | 是 |
| `ics-export` | 14324 | 是 |
| `ics-reset` | 14323 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 13472 | 是 |
| `mail-cancel` | 14259 | 是 |
| `mail-off` | 14260 | 是 |
| `mail-save` | 14258 | 是 |
| `mail-test` | 14075 | 是 |
| `med-card-next` | 7353 | 是 |
| `med-card-pick` | 7340 | 是 |
| `med-card-prev` | 7345 | 是 |
| `med-del` | 12750 | 是 |
| `med-edit` | 12746 | 是 |
| `med-new` | 7288 | 是 |
| `med-next` | 7277 | 是 |
| `med-open` | 7281 | 是 |
| `med-prn` | 7463 | 是 |
| `med-prn-undo` | 7464 | 是 |
| `med-toggle` | 12747 | 是 |
| `module-edit` | 9009 | 是 |
| `module-toggle` | 14444 | 是 |
| `month-summary` | 8761 | 是 |
| `more-go` | 13413 | 是 |
| `more-open` | 16616 | 是 |
| `move-add-rec` | 9188 | 是 |
| `move-del` | 9336 | 是 |
| `move-do` | 9295 | 是 |
| `move-edit` | 9335 | 是 |
| `move-fill` | 9289 | 是 |
| `move-goto` | 7002 | 是 |
| `move-log` | 9334 | 是 |
| `move-new` | 9189 | 是 |
| `move-rec` | 9312 | 是 |
| `move-skip` | 20778 | 是 |
| `move-skip-ok` | 21081 | 是 |
| `move-stat-metric` | 9843 | 是 |
| `move-stat-mode` | 9748 | 是 |
| `move-stat-range` | 9765 | 是 |
| `move-undo` | 9291 | 是 |
| `nav-reset` | 15816 | 是 |
| `notice-del` | 14404 | 是 |
| `notice-edit` | 14403 | 是 |
| `notice-new` | 14409 | 是 |
| `notice-send` | 14400 | 是 |
| `notice-toggle` | 14401 | 是 |
| `notice-wk` | 15673 | 是 |
| `notify-board-ch` | 14724 | 是 |
| `notify-board-toggle` | 14736 | 是 |
| `notify-channel-master` | 14761 | 是 |
| `notify-global-toggle` | 14684 | 是 |
| `notify-hist-refresh` | 14660 | 是 |
| `notify-item` | 5796 | 是 |
| `notify-more` | 5858 | 是 |
| `notify-off` | 14309 | 是 |
| `notify-on` | 14310 | 是 |
| `notify-plan-clear` | 15514 | 是 |
| `notify-plan-item` | 15273 | 是 |
| `notify-plan-refresh` | 15515 | 是 |
| `notify-quiet-toggle` | 14751 | 是 |
| `notify-readall` | 5853 | 是 |
| `notify-site-mailmode` | 15380 | 是 |
| `notify-site-reset` | 15391 | 是 |
| `notify-site-save` | 15389 | 是 |
| `notify-site-scene` | 15363 | 是 |
| `notify-site-test` | 15390 | 是 |
| `notify-site-var` | 15375 | 是 |
| `notify-tpl-insert` | 14844 | 是 |
| `notify-tpl-mailmode` | 14850 | 是 |
| `notify-tpl-reset` | 14860 | 是 |
| `notify-tpl-reset-all` | 14861 | 是 |
| `notify-tpl-save` | 14859 | 是 |
| `notify-tpl-scene` | 14787 | 是 |
| `notify-tpl-tab` | 14882 | 是 |
| `pack-cf-edit` | 6742 | 是 |
| `pack-cf-ok` | 6741 | 是 |
| `pack-del` | 11209 | 是 |
| `pack-edit` | 11208 | 是 |
| `pack-fold` | 11217 | 是 |
| `pack-more` | 11222 | 是 |
| `pack-new` | 9011 | 是 |
| `pack-open` | 3631 | 是 |
| `pack-stat-dim` | 11145 | 是 |
| `pick-week-day` | 7522 | 是 |
| `print-summary` | 8977 | 是 |
| `profile-edit` | 13222 | 是 |
| `profile-save` | 2723 | 是 |
| `push-cancel` | 13673 | 是 |
| `push-edit` | 13674 | 是 |
| `push-off` | 13676 | 是 |
| `push-refresh` | 13677 | 是 |
| `push-save` | 13672 | 是 |
| `push-test` | 13675 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6488 | 是 |
| `quit-baseline` | 10944 | 是 |
| `quit-compare-dim` | 10889 | 是 |
| `quit-day-tip` | 10417 | 是 |
| `quit-dec` | 6498 | 是 |
| `quit-mark` | 6504 | 是 |
| `quit-month-shift` | 10426 | 是 |
| `quit-month-today` | 10429 | 是 |
| `quit-tl-toggle` | 10947 | 是 |
| `quit-trend-range` | 10481 | 是 |
| `reg-send-code` | 2468 | 是 |
| `remind-dismiss` | 5895 | 是 |
| `remind-go` | 5894 | 是 |
| `reset` | 14351 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4917 | 是 |
| `set-layout` | 15851 | 是 |
| `set-mode` | 15879 | 是 |
| `set-mood` | 7763 | 是 |
| `set-stats-range` | 12212 | 是 |
| `set-weight-range` | 12327 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 14159 | 是 |
| `site-mail-test` | 14160 | 是 |
| `stats-log-toggle` | 12172 | 是 |
| `stats-quit-fold` | 12266 | 是 |
| `stats-weight-range` | 12523 | 是 |
| `stock-check` | 12821 | 是 |
| `stock-check-save` | 4002 | 是 |
| `subtab` | 11805 | 是 |
| `sync-dismiss` | 1993 | 是 |
| `task-arch-view` | 16744 | 是 |
| `task-archive` | 7967 | 是 |
| `task-archive-del` | 16746 | 是 |
| `task-cancel` | 17801 | 是 |
| `task-del` | 8031 | 是 |
| `task-done-toggle` | 17576 | 是 |
| `task-edit` | 7496 | 是 |
| `task-md-toggle` | 17743 | 是 |
| `task-move` | 8027 | 是 |
| `task-new` | 8155 | 是 |
| `task-range` | 8093 | 是 |
| `task-restore` | 8029 | 是 |
| `task-toggle` | 7487 | 是 |
| `task-unarchive` | 16745 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7743 | 是 |
| `today-expand` | 7744 | 是 |
| `water-goto` | 10210 | 是 |
| `weight-del` | 13250 | 是 |
| `weight-edit` | 13249 | 是 |
| `weight-new` | 13256 | 是 |
