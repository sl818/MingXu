# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 152 |  |
| `switchRowHtml` | 158 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 164 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 201 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 213 |  |

### 状态与持久化（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 379 |  |
| `migrateColors` | 459 |  |
| `migratePinned` | 472 |  |
| `migrateStock` | 483 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 511 |  |
| `migrateQuitHabit` | 551 |  |
| `ensureBreathingHabit` | 562 |  |
| `normalizeBodyProfile` | 607 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 618 |  |
| `tsNum` | 627 | 时间戳归一（阶段 4 批 D a）：墓碑 / 编辑戳统一存毫秒数字 |
| `normalizeWeightRecord` | 634 |  |
| `normalizeEssayTags` | 668 |  |
| `normalizeEssayRecord` | 678 |  |
| `isPlainObject` | 704 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 714 |  |
| `moduleKeyOf` | 717 |  |
| `breatheDefaultTimes` | 726 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 735 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 737 |  |
| `seedModules` | 779 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 839 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 967 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 1027 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1136 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1161 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1174 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1197 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1208 |  |
| `normalizeChecks` | 1225 |  |
| `normalizeSkips` | 1248 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1265 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1297 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1328 |  |
| `ensureStateMaps` | 1337 |  |
| `migrateQuitCravings` | 1365 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1403 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1417 |  |
| `normalizeNotices` | 1433 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1484 |  |
| `cdCatName` | 1488 |  |
| `cdColorOk` | 1493 |  |
| `normalizeCountdowns` | 1497 |  |
| `normalizeState` | 1547 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1556 |  |
| `loadLegacyState` | 1598 |  |
| `clearLegacyState` | 1608 |  |
| `goHome` | 1713 |  |

### 云同步状态（36 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1833 |  |
| `persistCloudMeta` | 1839 |  |
| `resetLocalForAccount` | 1852 |  |
| `save` | 1865 |  |
| `cloudOnLocalChange` | 1875 |  |
| `cloudApi` | 1894 |  |
| `cloudFetchMe` | 1934 |  |
| `cloudStatusText` | 1960 |  |
| `cloudPanelHtml` | 1965 |  |
| `updateSyncIndicator` | 2016 |  |
| `cloudRefreshUI` | 2074 |  |
| `cloudApplyRemote` | 2085 |  |
| `cloudSyncFromServer` | 2114 |  |
| `cloudPush` | 2182 |  |
| `mergeMoveModule` | 2261 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2306 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2308 |  |
| `cloudInit` | 2346 |  |
| `regLabel` | 2379 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2386 |  |
| `forgotPasswordModal` | 2411 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2427 |  |
| `passwordResetModal` | 2456 |  |
| `cloudDoReset` | 2473 |  |
| `checkResetToken` | 2506 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2516 |  |
| `registerSendCode` | 2564 |  |
| `cloudDoLogin` | 2598 |  |
| `cloudDoRegister` | 2653 |  |
| `cloudLogout` | 2738 |  |
| `cloudAccountModal` | 2782 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2849 |  |
| `cloudSendEmailCode` | 2889 | 改邮箱的验证码：发到新邮箱，60 秒倒计时与注册页同一套节奏 |
| `cloudDoChangePassword` | 2926 |  |
| `adminPanelHtml` | 2957 |  |
| `openAdminPanel` | 3009 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 3032 |  |
| `adminUserUpdate` | 3103 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 3121 |  |
| `adminDoResetPassword` | 3135 |  |
| `adminDoResetEmail` | 3156 |  |
| `adminDoToggleStatus` | 3174 |  |
| `adminSaveSettings` | 3212 |  |
| `flushPendingSave` | 3244 |  |
| `cloudManualSync` | 3263 |  |
| `historyReasonLabel` | 3280 |  |
| `historyDate` | 3284 |  |
| `historyModal` | 3290 |  |
| `loadHistoryList` | 3307 |  |
| `historyPreviewModal` | 3333 |  |
| `restoreHistory` | 3367 |  |
| `cloudMaybePull` | 3392 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3399 |  |
| `isSkipped` | 3405 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3409 |  |
| `setCount` | 3420 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3459 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3465 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3470 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3477 |  |
| `isMultiSlip` | 3485 | 戒除的打卡方式（v79） |
| `quitWord` | 3489 |  |
| `craveCn` | 3491 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3496 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3506 |  |
| `tsDay` | 3510 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3511 |  |
| `dtLocalVal` | 3513 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3514 |  |
| `cravingsOf` | 3520 |  |
| `dayCravings` | 3523 |  |
| `lastSmokeTs` | 3526 |  |
| `quitStartDay` | 3532 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3539 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3547 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3549 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3567 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3575 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3579 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3589 |  |
| `spanOf` | 3618 |  |
| `currentSpan` | 3620 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3626 |  |
| `packUsed` | 3628 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3631 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3638 | 还没轮到的包 库存 |
| `spanOnDay` | 3644 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3654 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3664 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3672 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3677 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3684 |  |
| `packSpanEnd` | 3695 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3698 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3703 |  |
| `packCompareLine` | 3705 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3720 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3741 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3751 |  |
| `addCraving` | 3762 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3831 |  |
| `logHabit` | 3841 |  |
| `logMed` | 3853 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3867 |  |
| `isPrn` | 3870 |  |
| `cnCount` | 3877 |  |
| `mealLabelOf` | 3880 |  |
| `offsetText` | 3884 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3894 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3905 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3918 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3931 |  |
| `medDoseSlots` | 3932 |  |
| `medActiveOn` | 3935 |  |
| `medScheduledFor` | 3942 |  |
| `medScheduledCount` | 3953 |  |
| `doseAt` | 3956 |  |
| `medTakenFor` | 3961 |  |
| `medTakenCount` | 3964 |  |
| `medAllTaken` | 3967 |  |
| `medNextDose` | 3971 |  |
| `hasMedDoses` | 3974 |  |
| `prnKeys` | 3978 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3989 |  |
| `medStockBase` | 3997 |  |
| `medStockUsed` | 4011 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 4044 |  |
| `medStockDays` | 4049 |  |
| `medStockLabel` | 4056 |  |
| `medStockBaseLabel` | 4064 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（32 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 4073 |  |
| `saveStockCheck` | 4075 |  |
| `medCourseLabelOn` | 4077 |  |
| `medCourseLabel` | 4096 |  |
| `takeDose` | 4099 |  |
| `undoDose` | 4116 |  |
| `hasRecords` | 4127 |  |
| `met` | 4140 |  |
| `activeHabits` | 4170 |  |
| `assessmentHabits` | 4181 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4192 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4201 |  |
| `rateOver` | 4207 |  |
| `statsRangeDays` | 4219 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4221 |  |
| `overallStreak` | 4226 |  |
| `habitStreak` | 4232 |  |
| `shiftDay` | 4242 |  |
| `streakOn` | 4245 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4288 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4323 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4333 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4373 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4381 |  |
| `habitWeekDone` | 4384 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4388 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4389 |  |
| `deadlineDiff` | 4392 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4397 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4401 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4405 |  |
| `habitPulse` | 4408 |  |

### 墓碑读取侧的**唯一入口**（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `aliveList` | 4420 |  |
| `aliveHabits` | 4423 |  |
| `aliveTasks` | 4424 |  |
| `aliveMeds` | 4425 |  |
| `aliveWeights` | 4426 |  |
| `aliveEssays` | 4427 |  |
| `aliveCountdowns` | 4428 |  |
| `aliveCravings` | 4429 |  |
| `alivePacks` | 4430 |  |
| `aliveNotices` | 4431 |  |
| `habitStateText` | 4442 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4443 |  |
| `archivedTasks` | 4447 |  |
| `pendingTasks` | 4452 |  |
| `taskRepeatLabel` | 4458 |  |
| `dueText` | 4463 |  |
| `greet` | 4476 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4521 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4526 |  |
| `ring` | 4529 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4555 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4557 |  |
| `searchTextOf` | 4603 |  |
| `searchResults` | 4607 |  |
| `searchHighlight` | 4620 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4638 |  |
| `parseCommand` | 4651 |  |
| `runCommand` | 4712 |  |
| `searchBodyHtml` | 4781 |  |
| `openSearch` | 4821 |  |
| `searchSyncCount` | 4843 |  |
| `searchRerenderBody` | 4859 |  |
| `closeSearch` | 4866 |  |
| `searchLocate` | 4881 |  |
| `searchGo` | 4891 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 4944 |  |
| `remindItems` | 4952 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5170 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5328 |  |
| `notifyLogLater` | 5329 |  |
| `notifyLogNorm` | 5335 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5363 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5381 |  |
| `notifyLogUnreadCount` | 5382 |  |
| `notifyLogAtFor` | 5386 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5390 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5394 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5396 |  |
| `notifyLogReadAll` | 5399 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5401 |  |
| `notifyLogDayLabel` | 5402 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5417 | let cfLive 0 |
| `confettiDone` | 5506 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5524 |  |
| `taskFxRun` | 5526 |  |
| `heroNotifyEntryHtml` | 5532 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5536 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5553 |  |
| `notifyCenterHtml` | 5555 |  |
| `notifyCenterRefresh` | 5558 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5560 |  |
| `remindBannerHtml` | 5564 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5583 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5594 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5609 |  |
| `notifyWanted` | 5611 |  |
| `notifyState` | 5614 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5616 |  |
| `notifyMarkSent` | 5618 |  |
| `notifyEnable` | 5620 |  |
| `notifyDisable` | 5622 |  |
| `remindKind` | 5627 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 5639 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 5641 |  |
| `notifyPing` | 5643 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 5648 |  |
| `isStandalone` | 5653 |  |
| `installApp` | 5658 |  |
| `installTipDismissed` | 5671 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 5696 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 5705 |  |
| `notify` | 5710 |  |
| `startNbar` | 5764 |  |
| `pauseNbar` | 5771 |  |
| `resumeNbar` | 5779 |  |
| `restartNbar` | 5788 |  |
| `removeNbar` | 5800 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 5808 |  |

### 非常驻习惯卡（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 5863 |  |
| `habitCard` | 5865 |  |
| `craveTagModal` | 5870 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 5876 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6019 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `normalizeTodayLayout` | 6047 | 今日页版式偏好（阶段 4 批 E1 落骨架 |
| `orderedPinnedIds` | 6085 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6097 |  |
| `isArchived` | 6101 |  |
| `doseTimes` | 6105 |  |
| `humanDuration` | 6117 |  |
| `waterTimesN` | 6127 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6128 |  |
| `waterGoalMl` | 6129 |  |
| `waterMlOf` | 6130 |  |
| `waterLastAt` | 6131 |  |
| `waterDayTimes` | 6133 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6136 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6139 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6142 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6147 |  |
| `moveMonthCount` | 6162 |  |
| `moveLastText` | 6164 |  |
| `moveUsualTime` | 6167 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 6169 |  |
| `moveRingHtml` | 6171 |  |
| `moveCardHtml` | 6173 |  |
| `fmtDur` | 6175 |  |
| `habitTotalCount` | 6182 |  |
| `breathWavePath` | 6189 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 6204 |  |
| `breathingCard` | 6208 |  |
| `vitalCard` | 6291 |  |
| `medCard` | 6405 |  |
| `medSheetHtml` | 6407 |  |
| `taskRow` | 6409 |  |
| `weekPanel` | 6411 |  |
| `heroWeekPanel` | 6453 |  |
| `railWeekHtml` | 6493 | 右栏：本周概览 |
| `railRemindHtml` | 6526 | 右栏：下一次用药提醒 |

### 今日页卡片注册表（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `renderTodayHero` | 6580 |  |
| `renderTodayHabits` | 6607 |  |
| `renderTodayTasks` | 6626 |  |
| `renderTodayQuickAdd` | 6632 |  |
| `renderTodayRule` | 6639 |  |
| `renderTodayLower` | 6644 | 薄包装：weekPanel() 与 moodPanel 都不改，只负责套上 .today lower 容器 |
| `renderTodayRailRemind` | 6652 | 薄包装：不碰 railRemindHtml() 本身。 |
| `renderTodayWeather` | 6658 | 天气卡骨架（阶段 4 批 E2 · 裁定 D/D 1）：渲染与数据都在 LB.ui.today |
| `renderTodayLayoutBar` | 6663 | 工具条 + 编辑面板（阶段 4 批 E2） |
| `viewToday` | 6682 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 6902 |  |
| `boardMdText` | 6904 |  |
| `boardMiniCalHtml` | 6906 |  |
| `boardUpcomingHtml` | 6908 |  |
| `taskDetailHtml` | 6911 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 6914 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 6918 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 6920 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 6929 |  |
| `taskStats` | 6931 |  |
| `taskStatsPanel` | 6933 |  |
| `viewBoard` | 6935 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 6940 |  |
| `quitPanelBody` | 6948 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 6950 |  |
| `monthHabitRowsHtml` | 7000 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 7003 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 7051 |  |
| `dayTasks` | 7077 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 7091 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 7098 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 7107 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 7109 |  |
| `taskHitsDay` | 7114 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `taskIsOverdue` | 7116 | 阶段 4 批 F2 · C3：逾期 / 逾期首日 / 首个命中日的单一谓词包装（与 domain.js / PHP 镜像同口径） |
| `taskOverdueNotifyDay` | 7117 |  |
| `taskFirstHitOnOrAfter` | 7118 |  |
| `weekDayBlocks` | 7121 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 7125 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 7131 |  |
| `cdCycle` | 7135 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 7138 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 7139 |  |
| `cdColorOf` | 7140 |  |
| `cdCard` | 7144 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 7146 |  |
| `viewCountdown` | 7150 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 7154 | 提醒档位 CD_REMIND 已迁至 assets/ui/calendar.js（源 8731–8732） |
| `saveCountdownForm` | 7156 |  |
| `cdSyncSwatches` | 7160 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 7162 |  |
| `viewCalendar` | 7166 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 7168 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 7201 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 7206 |  |
| `medAdherenceRange` | 7208 |  |
| `medAdherenceMoM` | 7212 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 7214 |  |
| `monthReviewBody` | 7216 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 7228 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 7238 |  |
| `openMonthSummary` | 7240 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 7245 |  |
| `quitPageHead` | 7249 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 7251 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 7263 | let breatheStatRange 7 |
| `breatheGroups` | 7264 |  |
| `breatheCycles` | 7265 |  |
| `breatheHead` | 7267 |  |
| `breatheBenefitsHtml` | 7269 |  |
| `breatheSettingsHtml` | 7271 |  |
| `breatheRangeAgg` | 7274 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 7278 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 7281 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 7283 |  |
| `viewBreathe` | 7285 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 7288 |  |
| `waterBenefitsHtml` | 7290 |  |
| `waterSettingsHtml` | 7292 |  |
| `waterHourBuckets` | 7295 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 7297 |  |
| `waterNotifyHtml` | 7299 |  |
| `viewWater` | 7301 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 7303 |  |
| `moveSports` | 7304 |  |
| `moveRecords` | 7305 |  |
| `moveSportById` | 7306 |  |
| `moveTargetOf` | 7308 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 7310 | 某运动在某天的记录 |
| `moveProgress` | 7312 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 7313 |  |
| `movePendingRec` | 7316 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 7318 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 7319 |  |
| `moveMet` | 7325 | 运动模块整体达标。 |
| `moveFreqText` | 7333 |  |
| `moveHead` | 7335 |  |
| `moveSportRingHtml` | 7337 |  |
| `moveSportCardHtml` | 7339 |  |
| `moveSportsHtml` | 7341 |  |
| `moveRecSummary` | 7344 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 7346 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 7356 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 7359 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 7374 |  |
| `moveStatBounds` | 7378 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 7379 |  |
| `moveStatVolume` | 7380 |  |
| `moveStatMetricVal` | 7381 |  |
| `moveStatDayScore` | 7384 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 7385 |  |
| `moveStatBuckets` | 7387 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 7390 | —— 手写图表 —— |
| `moveStatMiniSvg` | 7391 |  |
| `moveStatBarsHtml` | 7392 |  |
| `moveStatRankHtml` | 7393 |  |
| `moveStatDistHtml` | 7394 |  |
| `moveStatRingHtml` | 7395 |  |
| `moveStatKpiHtml` | 7396 |  |
| `moveStatDeltaHtml` | 7397 |  |
| `moveStatMetrics` | 7399 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 7401 |  |
| `moveNotifyHtml` | 7407 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 7409 |  |
| `statsWaterPanel` | 7414 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 7418 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 7424 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 7430 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 7433 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 7438 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 7440 |  |
| `quitDailySmoke` | 7453 | 汇总派生值（v107） |
| `quitStartAvg` | 7454 |  |
| `quitNowAvg` | 7455 |  |
| `quitWeekAvgs` | 7456 |  |
| `quitSumCardsHtml` | 7458 |  |
| `quitSumPanel` | 7461 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 7467 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 7470 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 7473 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 7476 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 7479 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 7482 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 7484 |  |
| `quitBaselineModal` | 7487 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 7488 |  |
| `quitHoursStrip` | 7492 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 7496 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 7511 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 7514 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 7517 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 7519 |  |
| `packModal` | 7520 |  |
| `savePackForm` | 7522 |  |
| `backfillModal` | 7526 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 7528 |  |
| `packCfModal` | 7531 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 7533 |  |
| `algoModal` | 7540 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 7548 |  |
| `money` | 7585 |  |
| `moneyNum` | 7589 |  |
| `moneyList` | 7590 |  |
| `moneyTypeLabel` | 7594 |  |
| `moneyStrategyLabel` | 7598 |  |
| `moneyLive` | 7603 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 7609 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 7626 |  |
| `ymNow` | 7637 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 7638 |  |
| `ymLabel` | 7639 |  |
| `ymShort` | 7641 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 7646 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 7663 |  |
| `moneyOrder` | 7754 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 7781 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 7884 |  |
| `subTabsHtml` | 7888 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 7907 |  |
| `moneyFmt` | 7911 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 7913 |  |
| `moneyOverviewView` | 7915 |  |
| `moneyDebtsView` | 7917 |  |
| `moneyDebtsSummaryHtml` | 7921 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 7930 | MONEY_TABLE_PREVIEW 已迁至 assets/ui/money.js（源 11979） |
| `moneyCustomOrderHtml` | 7933 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 7936 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 7939 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 7948 |  |
| `moneyCats` | 7949 |  |
| `moneySum` | 7950 |  |
| `moneyBudgetSplit` | 7951 |  |
| `moneyDailySpentThisMonth` | 7954 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 7955 |  |
| `moneyBudgetView` | 7957 |  |
| `moneyIncomeModal` | 7959 |  |
| `saveMoneyIncome` | 7961 |  |
| `moneyCatModal` | 7963 |  |
| `saveMoneyCat` | 7965 |  |
| `moneySpendModal` | 7967 |  |
| `saveMoneySpend` | 7969 |  |
| `moneyLogView` | 7971 |  |
| `moneySnowModal` | 7973 |  |
| `saveMoneySnow` | 7975 |  |
| `moneyLogModal` | 7977 |  |
| `saveMoneyLog` | 7979 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 7988 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 7993 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 7995 |  |
| `moneyToolsView` | 7997 |  |
| `moneyIntroModal` | 8002 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 8004 |  |
| `moneyDebtModal` | 8006 |  |
| `saveMoneyDebt` | 8008 |  |
| `viewStats` | 8034 |  |
| `statsSegHtml` | 8037 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 8080 |  |
| `bmiCategory` | 8087 |  |
| `weightRecords` | 8096 |  |
| `weightForDate` | 8104 |  |
| `weightInRange` | 8109 |  |
| `weightRangeSwitchHtml` | 8115 |  |
| `weightLineChart` | 8118 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 8120 |  |
| `weightSummaryHtml` | 8122 |  |
| `weightFatPanel` | 8126 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 8128 |  |
| `weightStatsPanel` | 8133 | 统计页的体重块：自带 7/30/90/全部 四档（体重页那一套照搬过来）。 |
| `habitSortHtml` | 8139 |  |
| `habitManageRows` | 8141 |  |
| `archivedHabitRows` | 8143 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 8146 |  |
| `medMealRank` | 8148 | 板块内排序：餐前 → 随餐 → 空腹 → 餐后 → 未设置，同组按第一个服药时间 |
| `medSortFn` | 8149 |  |
| `medShortName` | 8151 | 药名简称：去掉常见剂型后缀，太长再截断——用于卡片顶部的药名条 |
| `medRowHtml` | 8154 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 8156 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 8177 |  |
| `isPeriodic` | 8218 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 8226 |  |
| `notifyPlanOf` | 8256 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 8283 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 8293 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 8294 |  |
| `schedWdTagRefresh` | 8296 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 8299 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 8300 |  |
| `schedDueRaw` | 8304 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 8316 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 8328 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 8338 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 8347 |  |
| `habitDueOn` | 8361 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 8380 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 8383 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 8385 |  |
| `viewWeight` | 8387 |  |
| `essayAll` | 8413 |  |
| `essayList` | 8419 |  |
| `essayExcerpt` | 8424 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 8443 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 8447 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 8450 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 8451 |  |
| `mdList` | 8454 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 8458 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 8462 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 8466 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 8468 |  |
| `viewEssays` | 8470 |  |
| `morePagesSheet` | 8516 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 8553 |  |
| `installTipHtml` | 8576 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 8596 |  |
| `icsLoad` | 8601 |  |
| `icsReset` | 8618 |  |
| `icsCopy` | 8642 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 8669 |  |
| `pushLoad` | 8675 |  |
| `pushHookInput` | 8698 |  |
| `pushSave` | 8707 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 8733 |  |
| `pushBoxHtml` | 8751 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 8845 |  |
| `saveModuleNotifyChannels` | 8849 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 8852 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 8855 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 8879 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 8882 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 8885 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 8888 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 8891 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 8895 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 8929 | 历史态修正：条目里存着的渠道，现在被板块拦下或渠道没配置 → 取消勾选 + 标黄说明 |
| `notifyGuardChannelsIn` | 8931 |  |
| `notifyWatchChannelGuards` | 8934 | 任何带 [data channel] 的区块一挂到页面上就自动过一遍门（弹窗、模块页都覆盖） |
| `notifyItemsUsingChannel` | 8937 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 8947 |  |
| `mailStateText` | 8952 |  |
| `mailLoad` | 8959 |  |
| `mailValues` | 8977 |  |
| `mailCheck` | 8989 |  |
| `mailSave` | 9002 |  |
| `mailTest` | 9019 |  |
| `siteMailLoad` | 9051 |  |
| `siteMailPanelHtml` | 9068 |  |
| `siteMailSave` | 9120 |  |
| `siteMailTest` | 9143 |  |
| `mailPanelHtml` | 9154 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 9226 |  |
| `installBoxHtml` | 9234 |  |
| `remindPanelHtml` | 9251 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 9295 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 9315 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 9325 |  |
| `noticePanelHtml` | 9344 |  |
| `viewModules` | 9377 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 9415 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 9502 |  |
| `notifyRouteLoad` | 9504 |  |
| `notifyHistoryLoad` | 9506 |  |
| `renderNotifyHistory` | 9509 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 9512 |  |
| `notifyHistoryHtml` | 9514 |  |
| `notifyRoutePanel` | 9516 |  |
| `notifyRouteGlobalHtml` | 9518 |  |
| `notifyBoardOn` | 9520 |  |
| `notifyChannelAllOn` | 9523 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 9525 |  |
| `notifyRouteTplUserBodyHtml` | 9528 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 9530 |  |
| `notifyTplVars` | 9533 |  |
| `notifyTplApply` | 9535 |  |
| `notifyColorHex` | 9538 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 9540 |  |
| `notifyMailCardHtml` | 9543 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 9545 |  |
| `notifyInQuietNow` | 9547 |  |
| `notifyRowChannels` | 9554 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 9556 |  |
| `notifyLocalKind` | 9570 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 9572 |  |
| `notifyPlanFiltered` | 9574 |  |
| `notifyPriClass` | 9576 |  |
| `notifyCardChanRow` | 9579 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 9581 |  |
| `renderNotifyPlanList` | 9584 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 9590 |  |
| `siteTplHtmlBody` | 9593 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 9595 |  |
| `notifySiteTplPreviewHtml` | 9598 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 9601 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 9603 |  |
| `notifySiteTplReset` | 9605 |  |
| `notifySiteTplTest` | 9607 |  |
| `notifyRoutePlanHtml` | 9609 |  |
| `viewNotifyRoute` | 9611 |  |
| `notifyRouteSaveCore` | 9614 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 9616 |  |
| `notifyTplSave` | 9618 |  |
| `notifyTplReset` | 9620 |  |
| `notifyTplResetAll` | 9622 |  |
| `notifyRouteRefreshPlan` | 9624 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 9627 |  |
| `saveNoticeForm` | 9691 |  |
| `noticeSendNow` | 9724 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 9740 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 9784 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 9805 |  |
| `normalizeNavOrder` | 9920 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 9936 |  |
| `siteFooter` | 9956 |  |
| `lpPageCard` | 9987 |  |
| `lpNoteCard` | 9995 |  |
| `landingHtml` | 10000 |  |
| `bootSkelHtml` | 10106 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 10132 |  |
| `updateShell` | 10435 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 10489 |  |
| `bindView` | 10611 |  |
| `bindBoardContext` | 10659 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 10664 |  |
| `cnDate` | 10666 |  |
| `archiveTask` | 10669 |  |
| `unarchiveTask` | 10671 |  |
| `archiveModal` | 10673 |  |
| `taskArchViewModal` | 10677 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 10683 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 10685 |  |
| `reorderTask` | 10687 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 10695 |  |
| `openBreathingModal` | 10700 |  |
| `breathingStart` | 10722 |  |
| `modalInputSnapshot` | 10804 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 10814 |  |
| `openModal` | 10825 |  |
| `closeModal` | 10859 |  |
| `bindTaskForm` | 10886 |  |
| `bindHabitForm` | 10888 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 10893 |  |
| `taskSubsHtml` | 10895 |  |
| `taskFoldOpen` | 10899 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 10901 |  |
| `bindTaskSubs` | 10903 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 10911 |  |
| `prioBadgeCls` | 10913 |  |
| `taskDateLabel` | 10915 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 10923 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 10924 |  |
| `taskLogText` | 10925 |  |
| `taskLogItemHtml` | 10926 |  |
| `taskCommentHtml` | 10927 |  |
| `taskTimelineHtml` | 10928 |  |
| `taskTimelineCount` | 10929 |  |
| `refreshTaskTimeline` | 10930 |  |
| `addTaskComment` | 10931 |  |
| `bindTaskTimeline` | 10932 |  |
| `taskLogAdd` | 10934 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 10935 |  |
| `renderTaskDetail` | 10937 |  |
| `bindTaskDetail` | 10939 |  |
| `taskFormSig` | 10945 |  |
| `isTaskDirty` | 10947 |  |
| `tryTaskClose` | 10949 |  |
| `dtpRangeLabel` | 10953 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 10955 |  |
| `dtpRangeRefresh` | 10958 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 10961 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 10964 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 10974 | let dtpEl null, dtpAnchor null |
| `dtpNextHalf` | 10977 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 10979 |  |
| `dtpPanelDateText` | 10981 |  |
| `dtpTimeVal` | 10983 |  |
| `dtpSetTimeVal` | 10984 |  |
| `dtpIsCross` | 10985 |  |
| `dtpSyncEndTime` | 10987 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 10989 |  |
| `bindDtpEl` | 10991 |  |
| `dtpPickDay` | 10994 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 10996 |  |
| `renderDtpTimeList` | 10998 |  |
| `openDtpTl` | 11000 |  |
| `closeDtpTl` | 11002 |  |
| `dtpApplyTimeInput` | 11004 |  |
| `dtpStepTime` | 11006 |  |
| `renderTaskDtp` | 11008 |  |
| `openTaskDtp` | 11010 |  |
| `closeTaskDtp` | 11012 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 11067 | let popOpenedAt 0 |
| `confirmPopOpen` | 11088 |  |
| `openConfirmPop` | 11093 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 11132 |  |
| `dayTipNextDue` | 11145 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 11154 |  |
| `dayTipQuitHtml` | 11235 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 11261 |  |
| `closeDayTip` | 11288 |  |
| `dayTipOpen` | 11295 |  |
| `scheduleDayTipHide` | 11299 |  |
| `closeConfirmPop` | 11322 |  |

### 通用「删除 + 撤销」通知（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 11331 |  |
| `undoReinsert` | 11339 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |

### 墓碑写入（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `softDel` | 11352 |  |
| `softDelWhere` | 11361 | 条件式批量打戳（一整天几十条失守一次性撤销时用） |
| `softRestore` | 11373 | 恢复：清掉墓碑并把 updatedAt 顶到当下，否则下一次同步会被另一端的 |
| `deleteTaskWithUndo` | 11386 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 11393 |  |
| `initSchedForm` | 11555 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 11557 |  |
| `medFormModal` | 11559 |  |
| `bindMedForm` | 11561 |  |
| `profileModal` | 11563 |  |
| `saveBodyProfileForm` | 11565 |  |
| `weightModal` | 11567 |  |
| `bindWeightForm` | 11569 |  |
| `saveWeightForm` | 11571 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 11575 |  |
| `mdApply` | 11578 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 11582 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 11601 |  |
| `saveEssayForm` | 11627 |  |
| `helpModal` | 11665 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 11688 |  |
| `saveTaskForm` | 11690 |  |
| `saveHabitForm` | 11692 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 11788 |  |
| `bindModuleForm` | 11845 |  |
| `saveModuleForm` | 11871 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 11944 |  |
| `bindWaterPage` | 11946 |  |
| `saveWaterSettings` | 11948 |  |
| `saveWaterNotify` | 11950 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 11955 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 11957 |  |
| `saveBreatheSettings` | 11959 |  |
| `saveBreatheNotify` | 11961 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 11969 | 渠道能力检测（v177）：勾选渠道时如实告诉用户「这个渠道现在能不能真的收到」。 |
| `moveChanState` | 11973 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 11977 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 11981 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 11983 |  |
| `moveSkippedRecs` | 11989 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 11992 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 11995 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 11997 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 11999 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 12001 |  |
| `moveDataFields` | 12005 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 12007 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 12009 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 12011 |  |
| `saveMoveNotify` | 12013 |  |
| `movePushFixed` | 12016 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 12018 |  |
| `moveSkipConfirm` | 12021 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 12023 |  |
| `moveUndoSport` | 12026 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 12028 |  |
| `moveEditRecord` | 12030 |  |
| `moveDelRecord` | 12033 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 12035 |  |
| `repairBackup` | 12038 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 12045 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 12117 |  |
| `download` | 12123 |  |

### 日历导出（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 12152 |  |
| `icsFold` | 12156 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 12158 |  |
| `icsLocal` | 12163 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 12167 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 12171 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 12173 |  |
| `buildICS` | 12175 |  |
| `quickAddModal` | 12541 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 12564 |  |
| `nextRepeatDate` | 12566 |  |
| `completeRecurringTask` | 12568 |  |
| `uncompleteRecurringTask` | 12570 |  |
| `todayLayoutApply` | 12574 | 阶段 4 批 E2：今日页布局写入统一出口 —— 整份更新 + bump + save() + render() |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 14542 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 位置 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2983 | 是 |
| `admin-panel` | 1988 | 是 |
| `admin-user-close` | 3044 | 是 |
| `admin-user-email` | 3083 | 是 |
| `admin-user-name-save` | 3070 | 是 |
| `admin-user-password` | 3077 | 是 |
| `admin-user-status` | 3063 | 是 |
| `algo-open` | `assets/ui/stats.js`:1049 | 是 |
| `app-install` | 8585 | 是 |
| `archive-clear` | `assets/ui/task.js`:533 | 是 |
| `archive-open` | `assets/ui/task.js`:434 | 是 |
| `board-filter-clear` | `assets/ui/task.js`:443 | 是 |
| `board-filter-day` | `assets/ui/task.js`:169 | 是 |
| `board-focus` | `assets/ui/task.js`:194 | 是 |
| `board-quick` | `assets/ui/task.js`:398 | 是 |
| `board-tag` | `assets/ui/task.js`:401 | 是 |
| `breathe-goto` | `assets/ui/stats.js`:557 | 是 |
| `breathing-start` | 6285 | 是 |
| `cal-mode` | `assets/ui/calendar.js`:236 | 是 |
| `cal-today` | `assets/ui/calendar.js`:782 | 是 |
| `card-move` | 6740 | 是 |
| `card-sort` | 6618 | 是 |
| `card-sort-reset` | 6617 | 是 |
| `cd-cat` | `assets/ui/calendar.js`:386 | 是 |
| `cd-del` | `assets/ui/calendar.js`:303 | 是 |
| `cd-edit` | `assets/ui/calendar.js`:301 | 是 |
| `cd-new` | `assets/ui/calendar.js`:343 | 是 |
| `cd-pin` | `assets/ui/calendar.js`:297 | 是 |
| `cd-rd` | `assets/ui/calendar.js`:377 | 是 |
| `cd-rep` | `assets/ui/calendar.js`:391 | 是 |
| `cd-swatch` | `assets/ui/calendar.js`:395 | 是 |
| `cd-toggle` | `assets/ui/calendar.js`:299 | 是 |
| `clear-done` | `assets/ui/task.js`:433 | 是 |
| `close-modal` | 2404 | 是 |
| `cloud-account` | 69 | 是 |
| `cloud-change-password` | 2823 | 是 |
| `cloud-login` | 1704 | 是 |
| `cloud-logout` | 1989 | 是 |
| `cloud-register` | 2001 | 是 |
| `cloud-retry` | 2002 | 是 |
| `cloud-sync` | 115 | 是 |
| `cmd-run` | 4785 | 是 |
| `crave-backfill` | 5967 | 是 |
| `crave-clear` | `assets/ui/quit.js`:342 | 是 |
| `crave-clear-day` | `assets/ui/quit.js`:1001 | 是 |
| `crave-del` | `assets/ui/quit.js`:256 | 是 |
| `crave-resist` | 6007 | 是 |
| `crave-set-s` | `assets/ui/quit.js`:244 | 是 |
| `crave-set-tag` | `assets/ui/quit.js`:239 | 是 |
| `crave-smoke` | 6004 | 是 |
| `crave-tag` | `assets/ui/habit.js`:455 | 是 |
| `crave-undo` | 6008 | 是 |
| `date-shift` | 6586 | 是 |
| `date-today` | 6589 | 是 |
| `day-tip` | `assets/ui/habit.js`:122 | 是 |
| `day-tip-go` | 11228 | 是 |
| `essay-del` | 8490 | 是 |
| `essay-edit` | 8489 | 是 |
| `essay-md-toggle` | 11620 | 是 |
| `essay-new` | 8504 | 是 |
| `essay-tag-filter` | 8480 | 是 |
| `essay-view` | 8482 | 是 |
| `export-csv` | 9304 | 是 |
| `export-json` | 9302 | 是 |
| `forgot-password` | 2402 | 是 |
| `habit-archive` | `assets/ui/habit.js`:654 | 是 |
| `habit-dec` | 6284 | 是 |
| `habit-del` | `assets/ui/habit.js`:655 | 是 |
| `habit-edit` | `assets/ui/habit.js`:652 | 是 |
| `habit-inc` | 6342 | 是 |
| `habit-new` | `assets/ui/habit.js`:817 | 是 |
| `habit-no` | `assets/ui/habit.js`:382 | 是 |
| `habit-ok` | `assets/ui/habit.js`:385 | 是 |
| `habit-restore` | `assets/ui/habit.js`:666 | 是 |
| `habit-set` | `assets/ui/habit.js`:356 | 是 |
| `habit-sort` | `assets/ui/habit.js`:597 | 是 |
| `help` | 84 | 是 |
| `history-open` | 3358 | 是 |
| `history-preview` | 3323 | 是 |
| `history-restore` | 3324 | 是 |
| `ics-copy` | 9276 | 是 |
| `ics-export` | 9278 | 是 |
| `ics-reset` | 9277 | 是 |
| `import-json` | 119 | 是 |
| `install-skip` | 8586 | 是 |
| `mail-cancel` | 9213 | 是 |
| `mail-off` | 9214 | 是 |
| `mail-save` | 9212 | 是 |
| `mail-test` | 9026 | 是 |
| `md-ins` | `assets/ui/essay.js`:258 | 是 |
| `med-card-next` | `assets/ui/health.js`:200 | 是 |
| `med-card-pick` | `assets/ui/health.js`:187 | 是 |
| `med-card-prev` | `assets/ui/health.js`:192 | 是 |
| `med-del` | `assets/ui/health.js`:403 | 是 |
| `med-edit` | `assets/ui/health.js`:399 | 是 |
| `med-new` | `assets/ui/health.js`:135 | 是 |
| `med-next` | `assets/ui/health.js`:124 | 是 |
| `med-open` | `assets/ui/health.js`:128 | 是 |
| `med-prn` | `assets/ui/health.js`:310 | 是 |
| `med-prn-undo` | `assets/ui/health.js`:311 | 是 |
| `med-toggle` | `assets/ui/health.js`:400 | 是 |
| `module-edit` | `assets/ui/quit.js`:341 | 是 |
| `module-toggle` | 9398 | 是 |
| `money-cat-del` | `assets/ui/money.js`:542 | 是 |
| `money-cat-new` | `assets/ui/money.js`:1143 | 是 |
| `money-debt-del` | `assets/ui/money.js`:230 | 是 |
| `money-debt-edit` | `assets/ui/money.js`:229 | 是 |
| `money-debt-new` | `assets/ui/money.js`:151 | 是 |
| `money-extra-save` | `assets/ui/money.js`:294 | 是 |
| `money-income-del` | `assets/ui/money.js`:525 | 是 |
| `money-income-new` | `assets/ui/money.js`:1142 | 是 |
| `money-intro` | `assets/ui/money.js`:1141 | 是 |
| `money-loan-calc` | `assets/ui/money.js`:956 | 是 |
| `money-log-new` | `assets/ui/money.js`:724 | 是 |
| `money-log-undo` | `assets/ui/money.js`:738 | 是 |
| `money-notify-day` | `assets/ui/money.js`:991 | 是 |
| `money-notify-save` | `assets/ui/money.js`:997 | 是 |
| `money-notify-toggle` | `assets/ui/money.js`:985 | 是 |
| `money-order-move` | `assets/ui/money.js`:327 | 是 |
| `money-plan-toggle` | `assets/ui/money.js`:395 | 是 |
| `money-rate-calc` | `assets/ui/money.js`:915 | 是 |
| `money-snow-del` | `assets/ui/money.js`:312 | 是 |
| `money-snow-new` | `assets/ui/money.js`:316 | 是 |
| `money-spend-del` | `assets/ui/money.js`:573 | 是 |
| `money-spend-new` | `assets/ui/money.js`:1144 | 是 |
| `money-spend-ym` | `assets/ui/money.js`:563 | 是 |
| `money-strategy` | `assets/ui/money.js`:282 | 是 |
| `month-shift` | `assets/ui/calendar.js`:779 | 是 |
| `month-summary` | `assets/ui/stats.js`:277 | 是 |
| `more-go` | 8527 | 是 |
| `more-open` | 10579 | 是 |
| `move-add-rec` | `assets/ui/move.js`:329 | 是 |
| `move-del` | `assets/ui/move.js`:477 | 是 |
| `move-do` | `assets/ui/move.js`:436 | 是 |
| `move-edit` | `assets/ui/move.js`:476 | 是 |
| `move-fill` | `assets/ui/move.js`:430 | 是 |
| `move-goto` | `assets/ui/move.js`:230 | 是 |
| `move-log` | `assets/ui/move.js`:475 | 是 |
| `move-new` | `assets/ui/move.js`:330 | 是 |
| `move-rec` | `assets/ui/move.js`:453 | 是 |
| `move-skip` | `assets/ui/move.js`:2138 | 是 |
| `move-skip-ok` | `assets/ui/move.js`:2437 | 是 |
| `move-stat-metric` | `assets/ui/move.js`:957 | 是 |
| `move-stat-mode` | `assets/ui/move.js`:862 | 是 |
| `move-stat-range` | `assets/ui/move.js`:879 | 是 |
| `move-undo` | `assets/ui/move.js`:432 | 是 |
| `nav-reset` | 9777 | 是 |
| `notice-del` | 9358 | 是 |
| `notice-edit` | 9357 | 是 |
| `notice-new` | 9363 | 是 |
| `notice-send` | 9354 | 是 |
| `notice-toggle` | 9355 | 是 |
| `notice-wk` | 9634 | 是 |
| `notify-board-ch` | `assets/ui/notify.js`:1193 | 是 |
| `notify-board-toggle` | `assets/ui/notify.js`:1205 | 是 |
| `notify-channel-master` | `assets/ui/notify.js`:1230 | 是 |
| `notify-drawer-open` | `assets/ui/notify.js`:2122 | 是 |
| `notify-global-toggle` | `assets/ui/notify.js`:1151 | 是 |
| `notify-hist-refresh` | `assets/ui/notify.js`:1125 | 是 |
| `notify-item` | `assets/ui/notify.js`:462 | 是 |
| `notify-more` | `assets/ui/notify.js`:525 | 是 |
| `notify-off` | 9263 | 是 |
| `notify-on` | 9264 | 是 |
| `notify-plan-clear` | `assets/ui/notify.js`:1930 | 是 |
| `notify-plan-item` | `assets/ui/notify.js`:1727 | 是 |
| `notify-plan-refresh` | `assets/ui/notify.js`:1931 | 是 |
| `notify-quiet-toggle` | `assets/ui/notify.js`:1220 | 是 |
| `notify-readall` | `assets/ui/notify.js`:520 | 是 |
| `notify-site-mailmode` | `assets/ui/notify.js`:1792 | 是 |
| `notify-site-reset` | `assets/ui/notify.js`:1803 | 是 |
| `notify-site-save` | `assets/ui/notify.js`:1801 | 是 |
| `notify-site-scene` | `assets/ui/notify.js`:1775 | 是 |
| `notify-site-test` | `assets/ui/notify.js`:1802 | 是 |
| `notify-site-var` | `assets/ui/notify.js`:1787 | 是 |
| `notify-tpl-insert` | `assets/ui/notify.js`:1313 | 是 |
| `notify-tpl-mailmode` | 14070 | 是 |
| `notify-tpl-reset` | `assets/ui/notify.js`:1329 | 是 |
| `notify-tpl-reset-all` | `assets/ui/notify.js`:1330 | 是 |
| `notify-tpl-save` | `assets/ui/notify.js`:1328 | 是 |
| `notify-tpl-scene` | `assets/ui/notify.js`:1256 | 是 |
| `notify-tpl-tab` | `assets/ui/notify.js`:1352 | 是 |
| `nrd-board-ch` | `assets/ui/notify.js`:2331 | 是 |
| `nrd-board-pick` | `assets/ui/notify.js`:2320 | 是 |
| `nrd-cred-clear` | `assets/ui/notify.js`:2291 | 是 |
| `nrd-cred-save` | `assets/ui/notify.js`:2289 | 是 |
| `nrd-cred-test` | `assets/ui/notify.js`:2293 | 是 |
| `nrd-global-toggle` | `assets/ui/notify.js`:2371 | 是 |
| `nrd-goto` | `assets/ui/notify.js`:2254 | 是 |
| `nrd-quiet-toggle` | `assets/ui/notify.js`:2388 | 是 |
| `nrd-retry` | `assets/ui/notify.js`:2360 | 是 |
| `pack-cf-edit` | 5976 | 是 |
| `pack-cf-ok` | 5975 | 是 |
| `pack-del` | `assets/ui/quit.js`:1125 | 是 |
| `pack-edit` | `assets/ui/quit.js`:1124 | 是 |
| `pack-fold` | `assets/ui/quit.js`:1133 | 是 |
| `pack-more` | `assets/ui/quit.js`:1138 | 是 |
| `pack-new` | `assets/ui/quit.js`:343 | 是 |
| `pack-open` | 3728 | 是 |
| `pack-stat-dim` | `assets/ui/quit.js`:1061 | 是 |
| `pick-day` | `assets/ui/calendar.js`:743 | 是 |
| `pick-week-day` | 6433 | 是 |
| `print-summary` | `assets/ui/stats.js`:473 | 是 |
| `profile-edit` | `assets/ui/health.js`:1033 | 是 |
| `profile-save` | 2809 | 是 |
| `profile-send-code` | 2804 | 是 |
| `push-cancel` | 8787 | 是 |
| `push-edit` | 8788 | 是 |
| `push-off` | 8790 | 是 |
| `push-refresh` | 8791 | 是 |
| `push-save` | 8786 | 是 |
| `push-test` | 8789 | 是 |
| `quick-add` | 66 | 是 |
| `quit-add` | `assets/ui/habit.js`:475 | 是 |
| `quit-baseline` | `assets/ui/quit.js`:892 | 是 |
| `quit-compare-dim` | `assets/ui/quit.js`:838 | 是 |
| `quit-day-tip` | `assets/ui/quit.js`:386 | 是 |
| `quit-dec` | `assets/ui/habit.js`:485 | 是 |
| `quit-mark` | `assets/ui/habit.js`:491 | 是 |
| `quit-month-shift` | `assets/ui/quit.js`:395 | 是 |
| `quit-month-today` | `assets/ui/quit.js`:398 | 是 |
| `quit-tl-toggle` | `assets/ui/quit.js`:895 | 是 |
| `quit-trend-range` | `assets/ui/quit.js`:447 | 是 |
| `reg-send-code` | 2545 | 是 |
| `remind-dismiss` | 5578 | 是 |
| `remind-go` | 5577 | 是 |
| `reset` | 9305 | 是 |
| `search-open` | 65 | 是 |
| `search-pick` | 4813 | 是 |
| `set-breathe-range` | `assets/ui/breathe.js`:294 | 是 |
| `set-layout` | 9812 | 是 |
| `set-mode` | 9840 | 是 |
| `set-mood` | 6795 | 是 |
| `set-stats-range` | `assets/ui/stats.js`:1053 | 是 |
| `set-weight-range` | `assets/ui/health.js`:1112 | 是 |
| `shell-remind` | 67 | 是 |
| `shell-side` | 59 | 是 |
| `site-mail-save` | 9113 | 是 |
| `site-mail-test` | 9114 | 是 |
| `stats-log-toggle` | `assets/ui/stats.js`:1013 | 是 |
| `stats-quit-fold` | `assets/ui/stats.js`:1107 | 是 |
| `stats-weight-range` | `assets/ui/health.js`:1301 | 是 |
| `stock-check` | `assets/ui/health.js`:474 | 是 |
| `stock-check-save` | `assets/ui/health.js`:640 | 是 |
| `subtab` | 7891 | 是 |
| `sync-dismiss` | 2070 | 是 |
| `task-arch-view` | `assets/ui/task.js`:519 | 是 |
| `task-archive` | `assets/ui/task.js`:239 | 是 |
| `task-archive-del` | `assets/ui/task.js`:521 | 是 |
| `task-cancel` | `assets/ui/task.js`:1306 | 是 |
| `task-del` | `assets/ui/task.js`:300 | 是 |
| `task-done-toggle` | `assets/ui/task.js`:1087 | 是 |
| `task-edit` | `assets/ui/task.js`:133 | 是 |
| `task-md-toggle` | `assets/ui/task.js`:1247 | 是 |
| `task-move` | `assets/ui/task.js`:296 | 是 |
| `task-new` | `assets/ui/task.js`:416 | 是 |
| `task-range` | `assets/ui/task.js`:354 | 是 |
| `task-restore` | `assets/ui/task.js`:298 | 是 |
| `task-toggle` | `assets/ui/task.js`:124 | 是 |
| `task-unarchive` | `assets/ui/task.js`:520 | 是 |
| `theme` | 68 | 是 |
| `today-collapse` | 6775 | 是 |
| `today-edit` | `assets/ui/today.js`:158 | 是 |
| `today-expand` | 6776 | 是 |
| `today-move` | `assets/ui/today.js`:187 | 是 |
| `today-reset` | `assets/ui/today.js`:217 | 是 |
| `water-goto` | `assets/ui/stats.js`:516 | 是 |
| `weather-cancel` | `assets/ui/today.js`:723 | 是 |
| `weather-disable` | `assets/ui/today.js`:721 | 是 |
| `weather-retry` | `assets/ui/today.js`:688 | 是 |
| `weather-save` | `assets/ui/today.js`:719 | 是 |
| `weather-settings` | `assets/ui/today.js`:662 | 是 |
| `week-shift` | `assets/ui/calendar.js`:633 | 是 |
| `week-today` | `assets/ui/calendar.js`:636 | 是 |
| `weight-del` | `assets/ui/health.js`:1061 | 是 |
| `weight-edit` | `assets/ui/health.js`:1060 | 是 |
| `weight-new` | `assets/ui/health.js`:1067 | 是 |
| `wk-open` | `assets/ui/calendar.js`:588 | 是 |
