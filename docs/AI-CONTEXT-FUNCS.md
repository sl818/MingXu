# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 基础工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `$` | 123 |  |
| `$$` | 124 |  |
| `pad2` | 125 |  |
| `fmt` | 126 |  |
| `parseD` | 127 |  |
| `addDays` | 131 |  |
| `todayStr` | 136 |  |
| `clamp` | 137 |  |
| `esc` | 142 |  |
| `uid` | 145 |  |

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 150 |  |
| `switchRowHtml` | 156 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 162 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 199 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 211 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 376 |  |
| `migrateColors` | 448 |  |
| `migratePinned` | 461 |  |
| `migrateStock` | 472 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 500 |  |
| `migrateQuitHabit` | 540 |  |
| `ensureBreathingHabit` | 551 |  |
| `normalizeBodyProfile` | 596 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 607 |  |
| `normalizeWeightRecord` | 612 |  |
| `normalizeEssayTags` | 638 |  |
| `normalizeEssayRecord` | 648 |  |
| `isPlainObject` | 666 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 676 |  |
| `moduleKeyOf` | 679 |  |
| `breatheDefaultTimes` | 688 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 707 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 748 |  |
| `seedModules` | 790 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 850 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 978 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 1038 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1147 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1172 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1185 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1208 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1219 |  |
| `normalizeChecks` | 1236 |  |
| `normalizeSkips` | 1259 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1276 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1303 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1329 |  |
| `ensureStateMaps` | 1338 |  |
| `migrateQuitCravings` | 1368 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1406 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1420 |  |
| `normalizeNotices` | 1436 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1482 |  |
| `cdCatName` | 1486 |  |
| `cdColorOk` | 1491 |  |
| `normalizeCountdowns` | 1495 |  |
| `normalizeState` | 1541 |  |

### 状态迁移（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1672 |  |
| `loadLegacyState` | 1714 |  |
| `clearLegacyState` | 1724 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1841 |  |
| `persistCloudMeta` | 1847 |  |
| `resetLocalForAccount` | 1860 |  |
| `save` | 1873 |  |
| `cloudOnLocalChange` | 1883 |  |
| `cloudApi` | 1902 |  |
| `cloudFetchMe` | 1942 |  |
| `cloudStatusText` | 1968 |  |
| `cloudPanelHtml` | 1973 |  |
| `updateSyncIndicator` | 2024 |  |
| `cloudRefreshUI` | 2082 |  |
| `cloudApplyRemote` | 2093 |  |
| `cloudSyncFromServer` | 2122 |  |
| `cloudPush` | 2190 |  |
| `mergeMoveModule` | 2269 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2313 |  |
| `handleCloudError` | 2579 |  |
| `cloudInit` | 2611 |  |
| `regLabel` | 2642 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2649 |  |
| `forgotPasswordModal` | 2674 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2690 |  |
| `passwordResetModal` | 2719 |  |
| `cloudDoReset` | 2736 |  |
| `checkResetToken` | 2769 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2779 |  |
| `registerSendCode` | 2827 |  |
| `cloudDoLogin` | 2861 |  |
| `cloudDoRegister` | 2909 |  |
| `cloudLogout` | 2984 |  |
| `cloudAccountModal` | 3027 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 3064 |  |
| `cloudDoChangePassword` | 3089 |  |
| `adminPanelHtml` | 3120 |  |
| `openAdminPanel` | 3172 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 3195 |  |
| `adminUserUpdate` | 3266 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 3284 |  |
| `adminDoResetPassword` | 3298 |  |
| `adminDoResetEmail` | 3319 |  |
| `adminDoToggleStatus` | 3337 |  |
| `adminSaveSettings` | 3375 |  |
| `flushPendingSave` | 3407 |  |
| `cloudManualSync` | 3426 |  |
| `historyReasonLabel` | 3443 |  |
| `historyDate` | 3447 |  |
| `historyModal` | 3453 |  |
| `loadHistoryList` | 3470 |  |
| `historyPreviewModal` | 3496 |  |
| `restoreHistory` | 3530 |  |
| `cloudMaybePull` | 3555 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3562 |  |
| `isSkipped` | 3568 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3572 |  |
| `setCount` | 3583 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3622 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3628 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3633 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3640 |  |
| `isMultiSlip` | 3648 | 戒除的打卡方式（v79） |
| `quitWord` | 3652 |  |
| `craveCn` | 3654 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3659 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3669 |  |
| `tsDay` | 3673 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3674 |  |
| `dtLocalVal` | 3679 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3683 |  |
| `cravingsOf` | 3689 |  |
| `dayCravings` | 3692 |  |
| `lastSmokeTs` | 3695 |  |
| `quitStartDay` | 3701 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3708 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3716 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3728 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3746 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3754 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3765 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3785 |  |
| `spanOf` | 3814 |  |
| `currentSpan` | 3822 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3828 |  |
| `packUsed` | 3833 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3839 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3846 | 还没轮到的包 库存 |
| `spanOnDay` | 3852 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3862 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3872 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3880 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3906 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3913 |  |
| `packSpanEnd` | 3924 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3927 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3932 |  |
| `packCompareLine` | 3936 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3951 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3972 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3982 |  |
| `addCraving` | 3993 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 4062 |  |
| `logHabit` | 4072 |  |
| `logMed` | 4084 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 4098 |  |
| `isPrn` | 4101 |  |
| `cnCount` | 4108 |  |
| `mealLabelOf` | 4111 |  |
| `offsetText` | 4115 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 4125 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 4136 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 4149 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 4162 |  |
| `medDoseSlots` | 4179 |  |
| `medActiveOn` | 4182 |  |
| `medScheduledFor` | 4189 |  |
| `medScheduledCount` | 4200 |  |
| `doseAt` | 4203 |  |
| `medTakenFor` | 4208 |  |
| `medTakenCount` | 4211 |  |
| `medAllTaken` | 4214 |  |
| `medNextDose` | 4218 |  |
| `hasMedDoses` | 4221 |  |
| `prnKeys` | 4225 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 4236 |  |
| `medStockBase` | 4244 |  |
| `medStockUsed` | 4252 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 4270 |  |
| `medStockDays` | 4275 |  |
| `medStockLabel` | 4282 |  |
| `medStockBaseLabel` | 4290 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 4299 |  |
| `saveStockCheck` | 4337 |  |
| `medCourseLabelOn` | 4364 |  |
| `medCourseLabel` | 4383 |  |
| `takeDose` | 4386 |  |
| `undoDose` | 4398 |  |
| `hasRecords` | 4409 |  |
| `met` | 4422 |  |
| `activeHabits` | 4452 |  |
| `assessmentHabits` | 4463 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4474 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4483 |  |
| `rateOver` | 4489 |  |
| `statsRangeDays` | 4501 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4522 |  |
| `overallStreak` | 4527 |  |
| `habitStreak` | 4533 |  |
| `shiftDay` | 4543 |  |
| `streakOn` | 4546 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4589 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4626 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4636 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4676 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4684 |  |
| `habitWeekDone` | 4721 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4732 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4736 |  |
| `deadlineDiff` | 4748 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4763 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4825 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4829 |  |
| `habitPulse` | 4832 |  |
| `habitStateText` | 4858 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4875 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4879 |  |
| `pendingTasks` | 4884 |  |
| `taskRepeatLabel` | 4890 |  |
| `dueText` | 4895 |  |
| `greet` | 4908 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4953 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4958 |  |
| `ring` | 4961 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4987 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4989 |  |
| `searchTextOf` | 5035 |  |
| `searchResults` | 5039 |  |
| `searchHighlight` | 5052 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 5070 |  |
| `parseCommand` | 5083 |  |
| `runCommand` | 5144 |  |
| `searchBodyHtml` | 5213 |  |
| `openSearch` | 5253 |  |
| `searchSyncCount` | 5275 |  |
| `searchRerenderBody` | 5291 |  |
| `closeSearch` | 5298 |  |
| `searchLocate` | 5313 |  |
| `searchGo` | 5323 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5376 |  |
| `remindItems` | 5384 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5563 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5721 |  |
| `notifyLogLater` | 5725 |  |
| `notifyLogNorm` | 5731 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5759 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5777 |  |
| `notifyLogUnreadCount` | 5783 |  |
| `notifyLogAtFor` | 5791 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5800 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5815 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5879 |  |
| `notifyLogReadAll` | 5895 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5909 |  |
| `notifyLogDayLabel` | 5927 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5953 | let cfLive 0 |
| `confettiDone` | 6042 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 6061 |  |
| `taskFxRun` | 6066 |  |
| `heroNotifyEntryHtml` | 6084 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 6099 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 6116 |  |
| `notifyCenterHtml` | 6134 |  |
| `notifyCenterRefresh` | 6191 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 6197 |  |
| `remindBannerHtml` | 6209 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 6228 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 6239 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 6254 |  |
| `notifyWanted` | 6261 |  |
| `notifyState` | 6266 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 6272 |  |
| `notifyMarkSent` | 6279 |  |
| `notifyEnable` | 6287 |  |
| `notifyDisable` | 6309 |  |
| `remindKind` | 6318 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6330 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6336 |  |
| `notifyPing` | 6366 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6403 |  |
| `isStandalone` | 6408 |  |
| `installApp` | 6413 |  |
| `installTipDismissed` | 6426 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6451 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6460 |  |
| `notify` | 6465 |  |
| `startNbar` | 6519 |  |
| `pauseNbar` | 6526 |  |
| `resumeNbar` | 6534 |  |
| `restartNbar` | 6543 |  |
| `removeNbar` | 6555 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6563 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6605 |  |
| `habitCard` | 6747 |  |
| `craveTagModal` | 6937 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6970 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 7113 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 7127 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 7139 |  |
| `isArchived` | 7143 |  |
| `doseTimes` | 7147 |  |
| `humanDuration` | 7159 |  |
| `waterTimesN` | 7169 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 7170 |  |
| `waterGoalMl` | 7171 |  |
| `waterMlOf` | 7175 |  |
| `waterLastAt` | 7183 |  |
| `waterDayTimes` | 7195 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 7218 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 7242 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 7261 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 7278 |  |
| `moveMonthCount` | 7293 |  |
| `moveLastText` | 7305 |  |
| `moveUsualTime` | 7319 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 7332 |  |
| `moveRingHtml` | 7343 |  |
| `moveCardHtml` | 7364 |  |
| `fmtDur` | 7424 |  |
| `habitTotalCount` | 7431 |  |
| `breathWavePath` | 7438 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7453 |  |
| `breathingCard` | 7457 |  |
| `vitalCard` | 7540 |  |
| `medCard` | 7654 |  |
| `medSheetHtml` | 7808 |  |
| `taskRow` | 7899 |  |
| `weekPanel` | 7917 |  |
| `heroWeekPanel` | 7959 |  |
| `railWeekHtml` | 7999 | 右栏：本周概览 |
| `railRemindHtml` | 8032 | 右栏：下一次用药提醒 |
| `viewToday` | 8067 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 8281 |  |
| `boardMdText` | 8289 |  |
| `boardMiniCalHtml` | 8293 |  |
| `boardUpcomingHtml` | 8325 |  |
| `taskDetailHtml` | 8367 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 8391 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 8402 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8419 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8468 |  |
| `taskStats` | 8481 |  |
| `taskStatsPanel` | 8494 |  |
| `viewBoard` | 8526 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8622 |  |
| `quitPanelBody` | 8672 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8730 |  |
| `monthHabitRowsHtml` | 8780 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8804 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8852 |  |
| `dayTasks` | 8878 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8892 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8902 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8919 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8924 |  |
| `taskHitsDay` | 8933 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8946 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 9030 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 9041 |  |
| `cdCycle` | 9049 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 9066 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 9082 |  |
| `cdColorOf` | 9087 |  |
| `cdCard` | 9093 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 9131 |  |
| `viewCountdown` | 9139 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 9189 |  |
| `saveCountdownForm` | 9276 |  |
| `cdSyncSwatches` | 9343 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 9357 |  |
| `viewCalendar` | 9484 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 9497 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 9632 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 9697 |  |
| `medAdherenceRange` | 9712 |  |
| `medAdherenceMoM` | 9724 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 9740 |  |
| `monthReviewBody` | 9791 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 9826 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 9836 |  |
| `openMonthSummary` | 9955 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 10038 |  |
| `quitPageHead` | 10046 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 10067 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 10097 | let breatheStatRange 7 |
| `breatheGroups` | 10100 |  |
| `breatheCycles` | 10101 |  |
| `breatheHead` | 10103 |  |
| `breatheBenefitsHtml` | 10111 |  |
| `breatheSettingsHtml` | 10130 |  |
| `breatheRangeAgg` | 10152 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 10180 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 10245 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 10259 |  |
| `viewBreathe` | 10301 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 10315 |  |
| `waterBenefitsHtml` | 10321 |  |
| `waterSettingsHtml` | 10339 |  |
| `waterHourBuckets` | 10362 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 10389 |  |
| `waterNotifyHtml` | 10434 |  |
| `viewWater` | 10485 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 10498 |  |
| `moveSports` | 10501 |  |
| `moveRecords` | 10505 |  |
| `moveSportById` | 10512 |  |
| `moveTargetOf` | 10516 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 10522 | 某运动在某天的记录 |
| `moveProgress` | 10530 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 10542 |  |
| `movePendingRec` | 10549 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 10558 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 10566 |  |
| `moveMet` | 10574 | 运动模块整体达标。 |
| `moveFreqText` | 10582 |  |
| `moveHead` | 10595 |  |
| `moveSportRingHtml` | 10606 |  |
| `moveSportCardHtml` | 10616 |  |
| `moveSportsHtml` | 10753 |  |
| `moveRecSummary` | 10766 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 10798 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 10812 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 10825 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 10877 |  |
| `moveStatBounds` | 10884 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 10902 |  |
| `moveStatVolume` | 10906 |  |
| `moveStatMetricVal` | 10909 |  |
| `moveStatDayScore` | 10917 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 10921 |  |
| `moveStatBuckets` | 10989 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 11028 | —— 手写图表 —— |
| `moveStatMiniSvg` | 11059 |  |
| `moveStatBarsHtml` | 11069 |  |
| `moveStatRankHtml` | 11085 |  |
| `moveStatDistHtml` | 11093 |  |
| `moveStatRingHtml` | 11101 |  |
| `moveStatKpiHtml` | 11109 |  |
| `moveStatDeltaHtml` | 11113 |  |
| `moveStatMetrics` | 11122 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 11131 |  |
| `moveNotifyHtml` | 11551 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 11573 |  |
| `statsWaterPanel` | 11586 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 11655 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 11681 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 11776 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 11811 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 11855 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 11908 |  |
| `quitDailySmoke` | 11982 | 汇总派生值（v107） |
| `quitStartAvg` | 11985 |  |
| `quitNowAvg` | 11994 |  |
| `quitWeekAvgs` | 12000 |  |
| `quitSumCardsHtml` | 12016 |  |
| `quitSumPanel` | 12178 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 12186 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 12215 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 12232 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 12284 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 12295 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 12329 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 12377 |  |
| `quitBaselineModal` | 12394 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 12416 |  |
| `quitHoursStrip` | 12440 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 12462 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 12507 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 12529 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 12552 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 12585 |  |
| `packModal` | 12642 |  |
| `savePackForm` | 12661 |  |
| `backfillModal` | 12700 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 12724 |  |
| `packCfModal` | 12756 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 12770 |  |
| `algoModal` | 12790 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 12891 |  |
| `money` | 12928 |  |
| `moneyNum` | 12932 |  |
| `moneyList` | 12936 |  |
| `moneyTypeLabel` | 12940 |  |
| `moneyStrategyLabel` | 12944 |  |
| `moneyLive` | 12949 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 12955 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 12972 |  |
| `ymNow` | 12983 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 12987 |  |
| `ymLabel` | 12993 |  |
| `ymShort` | 12998 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 13006 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 13023 |  |
| `moneyOrder` | 13097 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 13124 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 13227 |  |
| `subTabsHtml` | 13231 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 13250 |  |
| `moneyFmt` | 13263 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 13269 |  |
| `moneyOverviewView` | 13284 |  |
| `moneyDebtsView` | 13336 |  |
| `moneyDebtsSummaryHtml` | 13383 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 13415 |  |
| `moneyCustomOrderHtml` | 13466 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 13482 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 13523 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 13559 |  |
| `moneyCats` | 13562 |  |
| `moneySum` | 13566 |  |
| `moneyBudgetSplit` | 13571 |  |
| `moneyDailySpentThisMonth` | 13584 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 13593 |  |
| `moneyBudgetView` | 13608 |  |
| `moneyIncomeModal` | 13726 |  |
| `saveMoneyIncome` | 13742 |  |
| `moneyCatModal` | 13759 |  |
| `saveMoneyCat` | 13783 |  |
| `moneySpendModal` | 13803 |  |
| `saveMoneySpend` | 13828 |  |
| `moneyLogView` | 13851 |  |
| `moneySnowModal` | 13882 |  |
| `saveMoneySnow` | 13900 |  |
| `moneyLogModal` | 13917 |  |
| `saveMoneyLog` | 13942 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 13978 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 13987 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 14000 |  |
| `moneyToolsView` | 14048 |  |
| `moneyIntroModal` | 14155 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 14273 |  |
| `moneyDebtModal` | 14298 |  |
| `saveMoneyDebt` | 14356 |  |
| `viewStats` | 14413 |  |
| `statsSegHtml` | 14745 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 14755 |  |
| `bmiCategory` | 14762 |  |
| `weightRecords` | 14771 |  |
| `weightForDate` | 14779 |  |
| `weightInRange` | 14784 |  |
| `weightRangeSwitchHtml` | 14790 |  |
| `weightLineChart` | 14797 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 14881 |  |
| `weightSummaryHtml` | 14890 |  |
| `weightFatPanel` | 14917 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 14954 |  |
| `weightStatsPanel` | 14978 |  |
| `habitSortHtml` | 15020 |  |
| `habitManageRows` | 15029 |  |
| `archivedHabitRows` | 15089 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 15109 |  |
| `medMealRank` | 15119 |  |
| `medSortFn` | 15123 |  |
| `medShortName` | 15133 |  |
| `medRowHtml` | 15141 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 15221 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 15314 |  |
| `isPeriodic` | 15355 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 15363 |  |
| `notifyPlanOf` | 15393 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 15420 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 15430 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 15434 |  |
| `schedWdTagRefresh` | 15439 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 15458 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 15475 |  |
| `schedDueRaw` | 15487 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 15499 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 15511 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 15521 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 15530 |  |
| `habitDueOn` | 15544 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 15563 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 15576 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 15655 |  |
| `viewWeight` | 15673 |  |
| `essayAll` | 15764 |  |
| `essayList` | 15770 |  |
| `essayExcerpt` | 15775 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 15796 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 15804 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 15833 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 15839 |  |
| `mdList` | 15844 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 15880 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 15982 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 16021 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 16034 |  |
| `viewEssays` | 16039 |  |
| `morePagesSheet` | 16085 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 16122 |  |
| `installTipHtml` | 16145 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 16165 |  |
| `icsLoad` | 16170 |  |
| `icsReset` | 16184 |  |
| `icsCopy` | 16208 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 16235 |  |
| `pushLoad` | 16241 |  |
| `pushHookInput` | 16264 |  |
| `pushSave` | 16273 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 16299 |  |
| `pushBoxHtml` | 16317 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 16411 |  |
| `saveModuleNotifyChannels` | 16420 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 16430 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 16437 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 16461 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 16487 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 16494 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 16515 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 16521 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 16536 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 16574 |  |
| `notifyGuardChannelsIn` | 16593 |  |
| `notifyWatchChannelGuards` | 16635 |  |
| `notifyItemsUsingChannel` | 16654 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 16676 |  |
| `mailStateText` | 16681 |  |
| `mailLoad` | 16688 |  |
| `mailValues` | 16706 |  |
| `mailCheck` | 16718 |  |
| `mailSave` | 16731 |  |
| `mailTest` | 16748 |  |
| `siteMailLoad` | 16780 |  |
| `siteMailPanelHtml` | 16794 |  |
| `siteMailSave` | 16846 |  |
| `siteMailTest` | 16869 |  |
| `mailPanelHtml` | 16880 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 16952 |  |
| `installBoxHtml` | 16960 |  |
| `remindPanelHtml` | 16977 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 17021 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 17041 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 17051 |  |
| `noticePanelHtml` | 17070 |  |
| `viewModules` | 17103 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 17141 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 17183 |  |
| `notifyRouteLoad` | 17189 |  |
| `notifyHistoryLoad` | 17229 |  |
| `renderNotifyHistory` | 17244 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 17258 |  |
| `notifyHistoryHtml` | 17317 |  |
| `notifyRoutePanel` | 17345 |  |
| `notifyRouteGlobalHtml` | 17350 |  |
| `notifyBoardOn` | 17379 |  |
| `notifyChannelAllOn` | 17386 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 17396 |  |
| `notifyRouteTplUserBodyHtml` | 17457 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 17549 |  |
| `notifyTplVars` | 17578 |  |
| `notifyTplApply` | 17654 |  |
| `notifyColorHex` | 17661 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 17669 |  |
| `notifyMailCardHtml` | 17684 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 17706 |  |
| `notifyInQuietNow` | 17742 |  |
| `notifyRowChannels` | 17757 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 17771 |  |
| `notifyLocalKind` | 17820 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 17832 |  |
| `notifyPlanFiltered` | 17886 |  |
| `notifyPriClass` | 17909 |  |
| `notifyCardChanRow` | 17914 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 17935 |  |
| `renderNotifyPlanList` | 17973 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 17999 |  |
| `siteTplHtmlBody` | 18007 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 18031 |  |
| `notifySiteTplPreviewHtml` | 18082 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 18097 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 18114 |  |
| `notifySiteTplReset` | 18135 |  |
| `notifySiteTplTest` | 18146 |  |
| `notifyRoutePlanHtml` | 18159 |  |
| `viewNotifyRoute` | 18201 |  |
| `notifyRouteSaveCore` | 18230 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 18260 |  |
| `notifyTplSave` | 18265 |  |
| `notifyTplReset` | 18290 |  |
| `notifyTplResetAll` | 18304 |  |
| `notifyRouteRefreshPlan` | 18334 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 18347 |  |
| `saveNoticeForm` | 18411 |  |
| `noticeSendNow` | 18444 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 18460 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 18504 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 18525 |  |
| `normalizeNavOrder` | 18640 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 18656 |  |
| `siteFooter` | 18676 |  |
| `lpPageCard` | 18707 |  |
| `lpNoteCard` | 18715 |  |
| `landingHtml` | 18720 |  |
| `bootSkelHtml` | 18826 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 18852 |  |
| `updateShell` | 19155 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 19209 |  |
| `bindView` | 19316 |  |
| `bindBoardContext` | 19364 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 19383 |  |
| `cnDate` | 19387 |  |
| `archiveTask` | 19399 |  |
| `unarchiveTask` | 19409 |  |
| `archiveModal` | 19420 |  |
| `taskArchViewModal` | 19456 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 19495 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 19508 |  |
| `reorderTask` | 19601 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 19637 |  |
| `openBreathingModal` | 19642 |  |
| `breathingStart` | 19664 |  |
| `modalInputSnapshot` | 19746 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 19756 |  |
| `openModal` | 19767 |  |
| `closeModal` | 19801 |  |
| `bindTaskForm` | 19828 |  |
| `bindHabitForm` | 19856 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 19918 |  |
| `taskSubsHtml` | 19923 |  |
| `taskFoldOpen` | 19935 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 19941 |  |
| `bindTaskSubs` | 19953 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 20015 |  |
| `prioBadgeCls` | 20021 |  |
| `taskDateLabel` | 20025 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 20039 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 20044 |  |
| `taskLogText` | 20050 |  |
| `taskLogItemHtml` | 20062 |  |
| `taskCommentHtml` | 20067 |  |
| `taskTimelineHtml` | 20081 |  |
| `taskTimelineCount` | 20093 |  |
| `refreshTaskTimeline` | 20096 |  |
| `addTaskComment` | 20107 |  |
| `bindTaskTimeline` | 20124 |  |
| `taskLogAdd` | 20172 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 20180 |  |
| `renderTaskDetail` | 20191 |  |
| `bindTaskDetail` | 20275 |  |
| `taskFormSig` | 20310 |  |
| `isTaskDirty` | 20335 |  |
| `tryTaskClose` | 20349 |  |
| `dtpRangeLabel` | 20367 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 20385 |  |
| `dtpRangeRefresh` | 20394 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 20404 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 20504 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 20546 |  |
| `dtpNextHalf` | 20563 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 20571 |  |
| `dtpPanelDateText` | 20576 |  |
| `dtpTimeVal` | 20588 |  |
| `dtpSetTimeVal` | 20589 |  |
| `dtpIsCross` | 20590 |  |
| `dtpSyncEndTime` | 20592 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 20597 |  |
| `bindDtpEl` | 20627 |  |
| `dtpPickDay` | 20696 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 20718 |  |
| `renderDtpTimeList` | 20735 |  |
| `openDtpTl` | 20762 |  |
| `closeDtpTl` | 20770 |  |
| `dtpApplyTimeInput` | 20777 |  |
| `dtpStepTime` | 20795 |  |
| `renderTaskDtp` | 20805 |  |
| `openTaskDtp` | 20857 |  |
| `closeTaskDtp` | 20888 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 20914 | let popOpenedAt 0 |
| `confirmPopOpen` | 20935 |  |
| `openConfirmPop` | 20940 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 20979 |  |
| `dayTipNextDue` | 20992 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 21001 |  |
| `dayTipQuitHtml` | 21082 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 21135 |  |
| `closeDayTip` | 21162 |  |
| `dayTipOpen` | 21169 |  |
| `scheduleDayTipHide` | 21173 |  |
| `closeConfirmPop` | 21196 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 21205 |  |
| `undoReinsert` | 21213 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 21221 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 21249 |  |
| `initSchedForm` | 21548 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 21594 |  |
| `medFormModal` | 21682 |  |
| `bindMedForm` | 21804 |  |
| `profileModal` | 21870 |  |
| `saveBodyProfileForm` | 21890 |  |
| `weightModal` | 21925 |  |
| `bindWeightForm` | 21960 |  |
| `saveWeightForm` | 21984 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 22028 |  |
| `mdApply` | 22043 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 22083 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 22102 |  |
| `saveEssayForm` | 22128 |  |
| `helpModal` | 22166 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 22189 |  |
| `saveTaskForm` | 22193 |  |
| `saveHabitForm` | 22306 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 22463 |  |
| `bindModuleForm` | 22520 |  |
| `saveModuleForm` | 22546 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 22619 |  |
| `bindWaterPage` | 22633 |  |
| `saveWaterSettings` | 22709 |  |
| `saveWaterNotify` | 22726 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 22766 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 22780 |  |
| `saveBreatheSettings` | 22818 |  |
| `saveBreatheNotify` | 22851 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 22898 |  |
| `moveChanState` | 22931 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 22961 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 23000 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 23313 |  |
| `moveSkippedRecs` | 23399 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 23411 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 23423 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 23434 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 23442 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 23572 |  |
| `moveDataFields` | 23796 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 23803 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 23815 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 23830 |  |
| `saveMoveNotify` | 23957 |  |
| `movePushFixed` | 23972 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 24001 |  |
| `moveSkipConfirm` | 24033 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 24049 |  |
| `moveUndoSport` | 24069 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 24090 |  |
| `moveEditRecord` | 24124 |  |
| `moveDelRecord` | 24130 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 24174 |  |
| `repairBackup` | 24298 |  |
| `handleImport` | 24476 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 24548 |  |
| `download` | 24554 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 24595 |  |
| `icsFold` | 24605 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 24619 |  |
| `icsLocal` | 24627 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 24634 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 24640 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 24646 |  |
| `buildICS` | 24669 |  |
| `quickAddModal` | 25027 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 25050 |  |
| `nextRepeatDate` | 25060 |  |
| `completeRecurringTask` | 25072 |  |
| `uncompleteRecurringTask` | 25106 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 27027 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 3146 | 是 |
| `admin-panel` | 1996 | 是 |
| `admin-user-close` | 3207 | 是 |
| `admin-user-email` | 3246 | 是 |
| `admin-user-name-save` | 3233 | 是 |
| `admin-user-password` | 3240 | 是 |
| `admin-user-status` | 3226 | 是 |
| `algo-open` | 14673 | 是 |
| `app-install` | 16154 | 是 |
| `archive-clear` | 19447 | 是 |
| `archive-open` | 8590 | 是 |
| `board-filter-clear` | 8599 | 是 |
| `board-filter-day` | 8313 | 是 |
| `board-focus` | 8338 | 是 |
| `board-quick` | 8554 | 是 |
| `board-tag` | 8557 | 是 |
| `breathe-goto` | 11665 | 是 |
| `breathing-start` | 7534 | 是 |
| `cal-mode` | 9032 | 是 |
| `cal-today` | 9600 | 是 |
| `card-move` | 8125 | 是 |
| `card-sort` | 8229 | 是 |
| `card-sort-reset` | 8228 | 是 |
| `cd-cat` | 9206 | 是 |
| `cd-del` | 9125 | 是 |
| `cd-edit` | 9123 | 是 |
| `cd-new` | 9165 | 是 |
| `cd-pin` | 9119 | 是 |
| `cd-rd` | 9197 | 是 |
| `cd-rep` | 9211 | 是 |
| `cd-swatch` | 9215 | 是 |
| `cd-toggle` | 9121 | 是 |
| `clear-done` | 8589 | 是 |
| `close-modal` | 2667 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 3059 | 是 |
| `cloud-login` | 2008 | 是 |
| `cloud-logout` | 1997 | 是 |
| `cloud-register` | 2009 | 是 |
| `cloud-retry` | 2010 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 5217 | 是 |
| `crave-backfill` | 7061 | 是 |
| `crave-clear` | 10061 | 是 |
| `crave-clear-day` | 12481 | 是 |
| `crave-del` | 6959 | 是 |
| `crave-resist` | 6783 | 是 |
| `crave-set-s` | 6947 | 是 |
| `crave-set-tag` | 6942 | 是 |
| `crave-smoke` | 6781 | 是 |
| `crave-tag` | 6796 | 是 |
| `crave-undo` | 6801 | 是 |
| `date-shift` | 8201 | 是 |
| `date-today` | 8194 | 是 |
| `day-tip` | 4712 | 是 |
| `day-tip-go` | 21075 | 是 |
| `essay-del` | 16059 | 是 |
| `essay-edit` | 16058 | 是 |
| `essay-md-toggle` | 22121 | 是 |
| `essay-new` | 16073 | 是 |
| `essay-tag-filter` | 16049 | 是 |
| `essay-view` | 16051 | 是 |
| `export-csv` | 17030 | 是 |
| `export-json` | 17028 | 是 |
| `forgot-password` | 2665 | 是 |
| `habit-archive` | 15082 | 是 |
| `habit-dec` | 6703 | 是 |
| `habit-del` | 15083 | 是 |
| `habit-edit` | 15080 | 是 |
| `habit-inc` | 6706 | 是 |
| `habit-new` | 15660 | 是 |
| `habit-no` | 6722 | 是 |
| `habit-ok` | 6725 | 是 |
| `habit-restore` | 15095 | 是 |
| `habit-set` | 6696 | 是 |
| `habit-sort` | 15024 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3521 | 是 |
| `history-preview` | 3486 | 是 |
| `history-restore` | 3487 | 是 |
| `ics-copy` | 17002 | 是 |
| `ics-export` | 17004 | 是 |
| `ics-reset` | 17003 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 16155 | 是 |
| `mail-cancel` | 16939 | 是 |
| `mail-off` | 16940 | 是 |
| `mail-save` | 16938 | 是 |
| `mail-test` | 16755 | 是 |
| `md-ins` | 22038 | 是 |
| `med-card-next` | 7770 | 是 |
| `med-card-pick` | 7757 | 是 |
| `med-card-prev` | 7762 | 是 |
| `med-del` | 15215 | 是 |
| `med-edit` | 15211 | 是 |
| `med-new` | 7705 | 是 |
| `med-next` | 7694 | 是 |
| `med-open` | 7698 | 是 |
| `med-prn` | 7880 | 是 |
| `med-prn-undo` | 7881 | 是 |
| `med-toggle` | 15212 | 是 |
| `module-edit` | 10060 | 是 |
| `module-toggle` | 17124 | 是 |
| `money-cat-del` | 13683 | 是 |
| `money-cat-new` | 14287 | 是 |
| `money-debt-del` | 13367 | 是 |
| `money-debt-edit` | 13366 | 是 |
| `money-debt-new` | 13289 | 是 |
| `money-extra-save` | 13438 | 是 |
| `money-income-del` | 13666 | 是 |
| `money-income-new` | 14286 | 是 |
| `money-intro` | 14285 | 是 |
| `money-loan-calc` | 14099 | 是 |
| `money-log-new` | 13858 | 是 |
| `money-log-undo` | 13872 | 是 |
| `money-notify-day` | 14134 | 是 |
| `money-notify-save` | 14140 | 是 |
| `money-notify-toggle` | 14128 | 是 |
| `money-order-move` | 13471 | 是 |
| `money-plan-toggle` | 13539 | 是 |
| `money-rate-calc` | 14058 | 是 |
| `money-snow-del` | 13456 | 是 |
| `money-snow-new` | 13460 | 是 |
| `money-spend-del` | 13714 | 是 |
| `money-spend-new` | 14288 | 是 |
| `money-spend-ym` | 13704 | 是 |
| `money-strategy` | 13426 | 是 |
| `month-shift` | 9597 | 是 |
| `month-summary` | 9812 | 是 |
| `more-go` | 16096 | 是 |
| `more-open` | 19297 | 是 |
| `move-add-rec` | 10600 | 是 |
| `move-del` | 10748 | 是 |
| `move-do` | 10707 | 是 |
| `move-edit` | 10747 | 是 |
| `move-fill` | 10701 | 是 |
| `move-goto` | 7419 | 是 |
| `move-log` | 10746 | 是 |
| `move-new` | 10601 | 是 |
| `move-rec` | 10724 | 是 |
| `move-skip` | 23741 | 是 |
| `move-skip-ok` | 24044 | 是 |
| `move-stat-metric` | 11255 | 是 |
| `move-stat-mode` | 11160 | 是 |
| `move-stat-range` | 11177 | 是 |
| `move-undo` | 10703 | 是 |
| `nav-reset` | 18497 | 是 |
| `notice-del` | 17084 | 是 |
| `notice-edit` | 17083 | 是 |
| `notice-new` | 17089 | 是 |
| `notice-send` | 17080 | 是 |
| `notice-toggle` | 17081 | 是 |
| `notice-wk` | 18354 | 是 |
| `notify-board-ch` | 17404 | 是 |
| `notify-board-toggle` | 17416 | 是 |
| `notify-channel-master` | 17441 | 是 |
| `notify-global-toggle` | 17364 | 是 |
| `notify-hist-refresh` | 17340 | 是 |
| `notify-item` | 6124 | 是 |
| `notify-more` | 6186 | 是 |
| `notify-off` | 16989 | 是 |
| `notify-on` | 16990 | 是 |
| `notify-plan-clear` | 18195 | 是 |
| `notify-plan-item` | 17954 | 是 |
| `notify-plan-refresh` | 18196 | 是 |
| `notify-quiet-toggle` | 17431 | 是 |
| `notify-readall` | 6181 | 是 |
| `notify-site-mailmode` | 18061 | 是 |
| `notify-site-reset` | 18072 | 是 |
| `notify-site-save` | 18070 | 是 |
| `notify-site-scene` | 18044 | 是 |
| `notify-site-test` | 18071 | 是 |
| `notify-site-var` | 18056 | 是 |
| `notify-tpl-insert` | 17525 | 是 |
| `notify-tpl-mailmode` | 17531 | 是 |
| `notify-tpl-reset` | 17541 | 是 |
| `notify-tpl-reset-all` | 17542 | 是 |
| `notify-tpl-save` | 17540 | 是 |
| `notify-tpl-scene` | 17467 | 是 |
| `notify-tpl-tab` | 17563 | 是 |
| `pack-cf-edit` | 7070 | 是 |
| `pack-cf-ok` | 7069 | 是 |
| `pack-del` | 12621 | 是 |
| `pack-edit` | 12620 | 是 |
| `pack-fold` | 12629 | 是 |
| `pack-more` | 12634 | 是 |
| `pack-new` | 10062 | 是 |
| `pack-open` | 3959 | 是 |
| `pack-stat-dim` | 12557 | 是 |
| `pick-day` | 9561 | 是 |
| `pick-week-day` | 7939 | 是 |
| `print-summary` | 10028 | 是 |
| `profile-edit` | 15687 | 是 |
| `profile-save` | 3045 | 是 |
| `push-cancel` | 16353 | 是 |
| `push-edit` | 16354 | 是 |
| `push-off` | 16356 | 是 |
| `push-refresh` | 16357 | 是 |
| `push-save` | 16352 | 是 |
| `push-test` | 16355 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6816 | 是 |
| `quit-baseline` | 12356 | 是 |
| `quit-compare-dim` | 12301 | 是 |
| `quit-day-tip` | 11829 | 是 |
| `quit-dec` | 6826 | 是 |
| `quit-mark` | 6832 | 是 |
| `quit-month-shift` | 11838 | 是 |
| `quit-month-today` | 11841 | 是 |
| `quit-tl-toggle` | 12359 | 是 |
| `quit-trend-range` | 11893 | 是 |
| `reg-send-code` | 2808 | 是 |
| `remind-dismiss` | 6223 | 是 |
| `remind-go` | 6222 | 是 |
| `reset` | 17031 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 5245 | 是 |
| `set-breathe-range` | 10250 | 是 |
| `set-layout` | 18532 | 是 |
| `set-mode` | 18560 | 是 |
| `set-mood` | 8180 | 是 |
| `set-stats-range` | 14677 | 是 |
| `set-weight-range` | 14792 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 16839 | 是 |
| `site-mail-test` | 16840 | 是 |
| `stats-log-toggle` | 14637 | 是 |
| `stats-quit-fold` | 14731 | 是 |
| `stats-weight-range` | 14988 | 是 |
| `stock-check` | 15286 | 是 |
| `stock-check-save` | 4330 | 是 |
| `subtab` | 13234 | 是 |
| `sync-dismiss` | 2078 | 是 |
| `task-arch-view` | 19433 | 是 |
| `task-archive` | 8384 | 是 |
| `task-archive-del` | 19435 | 是 |
| `task-cancel` | 20490 | 是 |
| `task-del` | 8448 | 是 |
| `task-done-toggle` | 20265 | 是 |
| `task-edit` | 7913 | 是 |
| `task-md-toggle` | 20432 | 是 |
| `task-move` | 8444 | 是 |
| `task-new` | 8572 | 是 |
| `task-range` | 8510 | 是 |
| `task-restore` | 8446 | 是 |
| `task-toggle` | 7904 | 是 |
| `task-unarchive` | 19434 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 8160 | 是 |
| `today-expand` | 8161 | 是 |
| `water-goto` | 11622 | 是 |
| `week-shift` | 9451 | 是 |
| `week-today` | 9454 | 是 |
| `weight-del` | 15715 | 是 |
| `weight-edit` | 15714 | 是 |
| `weight-new` | 15721 | 是 |
| `wk-open` | 9406 | 是 |
