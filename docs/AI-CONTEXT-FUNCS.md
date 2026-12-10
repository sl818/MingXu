# AI-CONTEXT 附录 · 完整函数清单

> 由 `tools/gen_ai_context.py` 生成，**整份自动重写，不要手改**。
> 主文件是 `docs/AI-CONTEXT.md`；本文件只在需要通读某模块时打开。
> 「职责」取自函数上方注释首句；空白 = 该函数原本就没有注释。

---

### 基础工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `$` | 124 |  |
| `$$` | 125 |  |
| `pad2` | 126 |  |
| `fmt` | 127 |  |
| `parseD` | 128 |  |
| `addDays` | 132 |  |
| `todayStr` | 137 |  |
| `clamp` | 138 |  |
| `esc` | 143 |  |
| `uid` | 146 |  |

### 组件 HTML 构建器（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `gtitleHtml` | 151 |  |
| `switchRowHtml` | 157 | 「开启提醒」开关行：待办/习惯/用药/倒数日共用； |
| `fieldHtml` | 163 | 字段：<label class"field"><span>标签</span>控件</label> |
| `isModuleOn` | 200 | 模块启用/停用的统一入口。 |
| `setModuleOn` | 212 |  |

### 状态与持久化（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `seedState` | 377 |  |
| `migrateColors` | 449 |  |
| `migratePinned` | 462 |  |
| `migrateStock` | 473 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 501 |  |
| `migrateQuitHabit` | 541 |  |
| `ensureBreathingHabit` | 552 |  |
| `normalizeBodyProfile` | 597 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 608 |  |
| `normalizeWeightRecord` | 613 |  |
| `normalizeEssayTags` | 639 |  |
| `normalizeEssayRecord` | 649 |  |
| `isPlainObject` | 667 |  |

### 常驻模块：数据层（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 677 |  |
| `moduleKeyOf` | 680 |  |
| `breatheDefaultTimes` | 689 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 708 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 749 |  |
| `seedModules` | 791 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 851 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 979 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 1039 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1148 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1173 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1186 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1209 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1220 |  |
| `normalizeChecks` | 1237 |  |
| `normalizeSkips` | 1260 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1277 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1304 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1330 |  |
| `ensureStateMaps` | 1339 |  |
| `migrateQuitCravings` | 1369 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1407 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1421 |  |
| `normalizeNotices` | 1437 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `cdCatOf` | 1483 |  |
| `cdCatName` | 1487 |  |
| `cdColorOk` | 1492 |  |
| `normalizeCountdowns` | 1496 |  |
| `normalizeState` | 1543 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |

### 状态迁移（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1552 |  |
| `loadLegacyState` | 1594 |  |
| `clearLegacyState` | 1604 |  |
| `goHome` | 1678 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1790 |  |
| `persistCloudMeta` | 1796 |  |
| `resetLocalForAccount` | 1809 |  |
| `save` | 1822 |  |
| `cloudOnLocalChange` | 1832 |  |
| `cloudApi` | 1851 |  |
| `cloudFetchMe` | 1891 |  |
| `cloudStatusText` | 1917 |  |
| `cloudPanelHtml` | 1922 |  |
| `updateSyncIndicator` | 1973 |  |
| `cloudRefreshUI` | 2031 |  |
| `cloudApplyRemote` | 2042 |  |
| `cloudSyncFromServer` | 2071 |  |
| `cloudPush` | 2139 |  |
| `mergeMoveModule` | 2218 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2263 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleCloudError` | 2265 |  |
| `cloudInit` | 2303 |  |
| `regLabel` | 2336 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2343 |  |
| `forgotPasswordModal` | 2368 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2384 |  |
| `passwordResetModal` | 2413 |  |
| `cloudDoReset` | 2430 |  |
| `checkResetToken` | 2463 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2473 |  |
| `registerSendCode` | 2521 |  |
| `cloudDoLogin` | 2555 |  |
| `cloudDoRegister` | 2610 |  |
| `cloudLogout` | 2695 |  |
| `cloudAccountModal` | 2739 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 2776 |  |
| `cloudDoChangePassword` | 2801 |  |
| `adminPanelHtml` | 2832 |  |
| `openAdminPanel` | 2884 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 2907 |  |
| `adminUserUpdate` | 2978 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 2996 |  |
| `adminDoResetPassword` | 3010 |  |
| `adminDoResetEmail` | 3031 |  |
| `adminDoToggleStatus` | 3049 |  |
| `adminSaveSettings` | 3087 |  |
| `flushPendingSave` | 3119 |  |
| `cloudManualSync` | 3138 |  |
| `historyReasonLabel` | 3155 |  |
| `historyDate` | 3159 |  |
| `historyModal` | 3165 |  |
| `loadHistoryList` | 3182 |  |
| `historyPreviewModal` | 3208 |  |
| `restoreHistory` | 3242 |  |
| `cloudMaybePull` | 3267 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3274 |  |
| `isSkipped` | 3280 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3284 |  |
| `setCount` | 3295 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3334 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3340 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3345 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3352 |  |
| `isMultiSlip` | 3360 | 戒除的打卡方式（v79） |
| `quitWord` | 3364 |  |
| `craveCn` | 3366 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3371 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3381 |  |
| `tsDay` | 3385 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3386 |  |
| `dtLocalVal` | 3391 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3395 |  |
| `cravingsOf` | 3401 |  |
| `dayCravings` | 3404 |  |
| `lastSmokeTs` | 3407 |  |
| `quitStartDay` | 3413 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3420 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3428 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3440 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3458 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3466 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3477 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3497 |  |
| `spanOf` | 3526 |  |
| `currentSpan` | 3534 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3540 |  |
| `packUsed` | 3545 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3551 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3558 | 还没轮到的包 库存 |
| `spanOnDay` | 3564 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3574 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3584 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3592 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3618 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3625 |  |
| `packSpanEnd` | 3636 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3639 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3644 |  |
| `packCompareLine` | 3648 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3663 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3684 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3694 |  |
| `addCraving` | 3705 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 3774 |  |
| `logHabit` | 3784 |  |
| `logMed` | 3796 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 3810 |  |
| `isPrn` | 3813 |  |
| `cnCount` | 3820 |  |
| `mealLabelOf` | 3823 |  |
| `offsetText` | 3827 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 3837 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 3848 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 3861 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 3874 |  |
| `medDoseSlots` | 3891 |  |
| `medActiveOn` | 3894 |  |
| `medScheduledFor` | 3901 |  |
| `medScheduledCount` | 3912 |  |
| `doseAt` | 3915 |  |
| `medTakenFor` | 3920 |  |
| `medTakenCount` | 3923 |  |
| `medAllTaken` | 3926 |  |
| `medNextDose` | 3930 |  |
| `hasMedDoses` | 3933 |  |
| `prnKeys` | 3937 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 3948 |  |
| `medStockBase` | 3956 |  |
| `medStockUsed` | 3964 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 3982 |  |
| `medStockDays` | 3987 |  |
| `medStockLabel` | 3994 |  |
| `medStockBaseLabel` | 4002 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 4011 |  |
| `saveStockCheck` | 4049 |  |
| `medCourseLabelOn` | 4076 |  |
| `medCourseLabel` | 4095 |  |
| `takeDose` | 4098 |  |
| `undoDose` | 4110 |  |
| `hasRecords` | 4121 |  |
| `met` | 4134 |  |
| `activeHabits` | 4164 |  |
| `assessmentHabits` | 4175 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4186 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4195 |  |
| `rateOver` | 4201 |  |
| `statsRangeDays` | 4213 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4234 |  |
| `overallStreak` | 4239 |  |
| `habitStreak` | 4245 |  |
| `shiftDay` | 4255 |  |
| `streakOn` | 4258 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4301 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4338 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4348 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4388 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4396 |  |
| `habitWeekDone` | 4433 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4444 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4448 |  |
| `deadlineDiff` | 4460 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4475 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4537 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4541 |  |
| `habitPulse` | 4544 |  |
| `habitStateText` | 4570 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4587 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4591 |  |
| `pendingTasks` | 4596 |  |
| `taskRepeatLabel` | 4602 |  |
| `dueText` | 4607 |  |
| `greet` | 4620 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4665 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4670 |  |
| `ring` | 4673 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4699 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4701 |  |
| `searchTextOf` | 4747 |  |
| `searchResults` | 4751 |  |
| `searchHighlight` | 4764 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 4782 |  |
| `parseCommand` | 4795 |  |
| `runCommand` | 4856 |  |
| `searchBodyHtml` | 4925 |  |
| `openSearch` | 4965 |  |
| `searchSyncCount` | 4987 |  |
| `searchRerenderBody` | 5003 |  |
| `closeSearch` | 5010 |  |
| `searchLocate` | 5025 |  |
| `searchGo` | 5035 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5088 |  |
| `remindItems` | 5096 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5275 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5433 |  |
| `notifyLogLater` | 5437 |  |
| `notifyLogNorm` | 5443 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5471 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5489 |  |
| `notifyLogUnreadCount` | 5495 |  |
| `notifyLogAtFor` | 5503 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5512 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5527 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5591 |  |
| `notifyLogReadAll` | 5607 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5621 |  |
| `notifyLogDayLabel` | 5639 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5665 | let cfLive 0 |
| `confettiDone` | 5754 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 5773 |  |
| `taskFxRun` | 5778 |  |
| `heroNotifyEntryHtml` | 5796 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 5811 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 5828 |  |
| `notifyCenterHtml` | 5846 |  |
| `notifyCenterRefresh` | 5903 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 5909 |  |
| `remindBannerHtml` | 5921 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 5940 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 5951 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 5966 |  |
| `notifyWanted` | 5973 |  |
| `notifyState` | 5978 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 5984 |  |
| `notifyMarkSent` | 5991 |  |
| `notifyEnable` | 5999 |  |
| `notifyDisable` | 6021 |  |
| `remindKind` | 6030 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6042 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6048 |  |
| `notifyPing` | 6078 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6115 |  |
| `isStandalone` | 6120 |  |
| `installApp` | 6125 |  |
| `installTipDismissed` | 6138 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6163 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6172 |  |
| `notify` | 6177 |  |
| `startNbar` | 6231 |  |
| `pauseNbar` | 6238 |  |
| `resumeNbar` | 6246 |  |
| `restartNbar` | 6255 |  |
| `removeNbar` | 6267 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6275 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6317 |  |
| `habitCard` | 6459 |  |
| `craveTagModal` | 6649 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6682 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 6825 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 6839 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 6851 |  |
| `isArchived` | 6855 |  |
| `doseTimes` | 6859 |  |
| `humanDuration` | 6871 |  |
| `waterTimesN` | 6881 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 6882 |  |
| `waterGoalMl` | 6883 |  |
| `waterMlOf` | 6887 |  |
| `waterLastAt` | 6895 |  |
| `waterDayTimes` | 6907 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 6930 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 6954 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 6973 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 6990 |  |
| `moveMonthCount` | 7005 |  |
| `moveLastText` | 7017 |  |
| `moveUsualTime` | 7031 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 7044 |  |
| `moveRingHtml` | 7055 |  |
| `moveCardHtml` | 7076 |  |
| `fmtDur` | 7136 |  |
| `habitTotalCount` | 7143 |  |
| `breathWavePath` | 7150 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7165 |  |
| `breathingCard` | 7169 |  |
| `vitalCard` | 7252 |  |
| `medCard` | 7366 |  |
| `medSheetHtml` | 7520 |  |
| `taskRow` | 7611 |  |
| `weekPanel` | 7629 |  |
| `heroWeekPanel` | 7671 |  |
| `railWeekHtml` | 7711 | 右栏：本周概览 |
| `railRemindHtml` | 7744 | 右栏：下一次用药提醒 |
| `viewToday` | 7779 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 7993 |  |
| `boardMdText` | 8001 |  |
| `boardMiniCalHtml` | 8005 |  |
| `boardUpcomingHtml` | 8037 |  |
| `taskDetailHtml` | 8079 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 8103 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 8114 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8131 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8180 |  |
| `taskStats` | 8193 |  |
| `taskStatsPanel` | 8206 |  |
| `viewBoard` | 8238 |  |

### 日历视图（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8334 |  |
| `quitPanelBody` | 8384 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8442 |  |
| `monthHabitRowsHtml` | 8492 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8516 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8564 |  |
| `dayTasks` | 8590 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8604 | 格子里只放得下很短一行，超长的截断 |
| `dayCountdowns` | 8614 | 某天的倒数日 —— 只认「目标日当天」。 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8631 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8636 |  |
| `taskHitsDay` | 8645 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8658 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8742 |  |

### 倒数日（14 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8753 |  |
| `cdCycle` | 8761 | 这条「下一次」是哪天、还有几天、第几次 |
| `cdProgress` | 8778 | 进度条：起点 → 目标日 |
| `cdWhenCn` | 8794 |  |
| `cdColorOf` | 8799 |  |
| `cdCard` | 8805 | 一张卡：分类 → 「距离…还有 / 已经过去」→ 大数字 → 日期 → 备注 → 进度条 → 四个动作 |
| `cdSection` | 8843 |  |
| `viewCountdown` | 8851 | 倒数日页：数值带 + 今天/未来/已过去三组。 |
| `countdownModal` | 8901 |  |
| `saveCountdownForm` | 8988 |  |
| `cdSyncSwatches` | 9055 | 取色圆点的选中态：命中某个预设就点亮它，否则点亮第 7 个「自定义」。 |
| `viewWeek` | 9069 |  |
| `viewCalendar` | 9196 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 9209 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 9344 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 9409 |  |
| `medAdherenceRange` | 9424 |  |
| `medAdherenceMoM` | 9436 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 9452 |  |
| `monthReviewBody` | 9503 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 9538 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 9548 |  |
| `openMonthSummary` | 9667 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 9750 |  |
| `quitPageHead` | 9758 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9779 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9809 | let breatheStatRange 7 |
| `breatheGroups` | 9812 |  |
| `breatheCycles` | 9813 |  |
| `breatheHead` | 9815 |  |
| `breatheBenefitsHtml` | 9823 |  |
| `breatheSettingsHtml` | 9842 |  |
| `breatheRangeAgg` | 9864 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9892 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 9957 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 9971 |  |
| `viewBreathe` | 10013 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 10027 |  |
| `waterBenefitsHtml` | 10033 |  |
| `waterSettingsHtml` | 10051 |  |
| `waterHourBuckets` | 10074 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 10101 |  |
| `waterNotifyHtml` | 10146 |  |
| `viewWater` | 10197 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 10210 |  |
| `moveSports` | 10213 |  |
| `moveRecords` | 10217 |  |
| `moveSportById` | 10224 |  |
| `moveTargetOf` | 10228 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 10234 | 某运动在某天的记录 |
| `moveProgress` | 10242 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 10254 |  |
| `movePendingRec` | 10261 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 10270 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 10278 |  |
| `moveMet` | 10286 | 运动模块整体达标。 |
| `moveFreqText` | 10294 |  |
| `moveHead` | 10307 |  |
| `moveSportRingHtml` | 10318 |  |
| `moveSportCardHtml` | 10328 |  |
| `moveSportsHtml` | 10465 |  |
| `moveRecSummary` | 10478 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 10510 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 10524 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 10537 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 10589 |  |
| `moveStatBounds` | 10596 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 10614 |  |
| `moveStatVolume` | 10618 |  |
| `moveStatMetricVal` | 10621 |  |
| `moveStatDayScore` | 10629 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 10633 |  |
| `moveStatBuckets` | 10701 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 10740 | —— 手写图表 —— |
| `moveStatMiniSvg` | 10771 |  |
| `moveStatBarsHtml` | 10781 |  |
| `moveStatRankHtml` | 10797 |  |
| `moveStatDistHtml` | 10805 |  |
| `moveStatRingHtml` | 10813 |  |
| `moveStatKpiHtml` | 10821 |  |
| `moveStatDeltaHtml` | 10825 |  |
| `moveStatMetrics` | 10834 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 10843 |  |
| `moveNotifyHtml` | 11263 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 11285 |  |
| `statsWaterPanel` | 11298 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 11367 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 11393 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 11488 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 11523 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 11567 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 11620 |  |
| `quitDailySmoke` | 11694 | 汇总派生值（v107） |
| `quitStartAvg` | 11697 |  |
| `quitNowAvg` | 11706 |  |
| `quitWeekAvgs` | 11712 |  |
| `quitSumCardsHtml` | 11728 |  |
| `quitSumPanel` | 11890 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 11898 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 11927 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 11944 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 11996 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 12007 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 12041 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 12089 |  |
| `quitBaselineModal` | 12106 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 12128 |  |
| `quitHoursStrip` | 12152 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 12174 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 12219 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 12241 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 12264 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 12297 |  |
| `packModal` | 12354 |  |
| `savePackForm` | 12373 |  |
| `backfillModal` | 12412 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 12436 |  |
| `packCfModal` | 12468 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 12482 |  |
| `algoModal` | 12502 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 12603 |  |
| `money` | 12640 |  |
| `moneyNum` | 12644 |  |
| `moneyList` | 12648 |  |
| `moneyTypeLabel` | 12652 |  |
| `moneyStrategyLabel` | 12656 |  |
| `moneyLive` | 12661 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 12667 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 12684 |  |
| `ymNow` | 12695 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 12699 |  |
| `ymLabel` | 12705 |  |
| `ymShort` | 12710 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 12718 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 12735 |  |
| `moneyOrder` | 12809 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 12836 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 12939 |  |
| `subTabsHtml` | 12943 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 12962 |  |
| `moneyFmt` | 12975 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 12981 |  |
| `moneyOverviewView` | 12996 |  |
| `moneyDebtsView` | 13048 |  |
| `moneyDebtsSummaryHtml` | 13095 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 13127 |  |
| `moneyCustomOrderHtml` | 13178 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 13194 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 13235 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 13271 |  |
| `moneyCats` | 13274 |  |
| `moneySum` | 13278 |  |
| `moneyBudgetSplit` | 13283 |  |
| `moneyDailySpentThisMonth` | 13296 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 13305 |  |
| `moneyBudgetView` | 13320 |  |
| `moneyIncomeModal` | 13438 |  |
| `saveMoneyIncome` | 13454 |  |
| `moneyCatModal` | 13471 |  |
| `saveMoneyCat` | 13495 |  |
| `moneySpendModal` | 13515 |  |
| `saveMoneySpend` | 13540 |  |
| `moneyLogView` | 13563 |  |
| `moneySnowModal` | 13594 |  |
| `saveMoneySnow` | 13612 |  |
| `moneyLogModal` | 13629 |  |
| `saveMoneyLog` | 13654 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 13690 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 13699 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 13712 |  |
| `moneyToolsView` | 13760 |  |
| `moneyIntroModal` | 13867 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 13985 |  |
| `moneyDebtModal` | 14010 |  |
| `saveMoneyDebt` | 14068 |  |
| `viewStats` | 14125 |  |
| `statsSegHtml` | 14457 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 14467 |  |
| `bmiCategory` | 14474 |  |
| `weightRecords` | 14483 |  |
| `weightForDate` | 14491 |  |
| `weightInRange` | 14496 |  |
| `weightRangeSwitchHtml` | 14502 |  |
| `weightLineChart` | 14509 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 14593 |  |
| `weightSummaryHtml` | 14602 |  |
| `weightFatPanel` | 14629 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 14666 |  |
| `weightStatsPanel` | 14690 |  |
| `habitSortHtml` | 14732 |  |
| `habitManageRows` | 14741 |  |
| `archivedHabitRows` | 14801 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 14821 |  |
| `medMealRank` | 14831 |  |
| `medSortFn` | 14835 |  |
| `medShortName` | 14845 |  |
| `medRowHtml` | 14853 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 14933 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 15026 |  |
| `isPeriodic` | 15067 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 15075 |  |
| `notifyPlanOf` | 15105 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 15132 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 15142 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 15146 |  |
| `schedWdTagRefresh` | 15151 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 15170 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 15187 |  |
| `schedDueRaw` | 15199 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 15211 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 15223 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 15233 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 15242 |  |
| `habitDueOn` | 15256 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 15275 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 15288 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 15367 |  |
| `viewWeight` | 15385 |  |
| `essayAll` | 15476 |  |
| `essayList` | 15482 |  |
| `essayExcerpt` | 15487 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 15508 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 15516 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 15545 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 15551 |  |
| `mdList` | 15556 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 15592 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 15694 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 15733 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 15746 |  |
| `viewEssays` | 15751 |  |
| `morePagesSheet` | 15797 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 15834 |  |
| `installTipHtml` | 15857 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 15877 |  |
| `icsLoad` | 15882 |  |
| `icsReset` | 15899 |  |
| `icsCopy` | 15923 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 15950 |  |
| `pushLoad` | 15956 |  |
| `pushHookInput` | 15979 |  |
| `pushSave` | 15988 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 16014 |  |
| `pushBoxHtml` | 16032 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 16126 |  |
| `saveModuleNotifyChannels` | 16135 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 16145 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 16152 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 16176 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 16202 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 16209 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 16230 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 16236 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 16251 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 16289 |  |
| `notifyGuardChannelsIn` | 16308 |  |
| `notifyWatchChannelGuards` | 16350 |  |
| `notifyItemsUsingChannel` | 16369 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 16391 |  |
| `mailStateText` | 16396 |  |
| `mailLoad` | 16403 |  |
| `mailValues` | 16421 |  |
| `mailCheck` | 16433 |  |
| `mailSave` | 16446 |  |
| `mailTest` | 16463 |  |
| `siteMailLoad` | 16495 |  |
| `siteMailPanelHtml` | 16509 |  |
| `siteMailSave` | 16561 |  |
| `siteMailTest` | 16584 |  |
| `mailPanelHtml` | 16595 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 16667 |  |
| `installBoxHtml` | 16675 |  |
| `remindPanelHtml` | 16692 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 16736 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 16756 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 16766 |  |
| `noticePanelHtml` | 16785 |  |
| `viewModules` | 16818 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 16856 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 16898 |  |
| `notifyRouteLoad` | 16904 |  |
| `notifyHistoryLoad` | 16944 |  |
| `renderNotifyHistory` | 16959 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 16973 |  |
| `notifyHistoryHtml` | 17032 |  |
| `notifyRoutePanel` | 17060 |  |
| `notifyRouteGlobalHtml` | 17065 |  |
| `notifyBoardOn` | 17094 |  |
| `notifyChannelAllOn` | 17101 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 17111 |  |
| `notifyRouteTplUserBodyHtml` | 17172 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 17263 |  |
| `notifyTplVars` | 17292 |  |
| `notifyTplApply` | 17368 |  |
| `notifyColorHex` | 17375 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 17383 |  |
| `notifyMailCardHtml` | 17398 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 17420 |  |
| `notifyInQuietNow` | 17456 |  |
| `notifyRowChannels` | 17471 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 17485 |  |
| `notifyLocalKind` | 17534 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 17546 |  |
| `notifyPlanFiltered` | 17600 |  |
| `notifyPriClass` | 17623 |  |
| `notifyCardChanRow` | 17628 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 17649 |  |
| `renderNotifyPlanList` | 17687 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 17713 |  |
| `siteTplHtmlBody` | 17721 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 17745 |  |
| `notifySiteTplPreviewHtml` | 17796 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 17811 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 17828 |  |
| `notifySiteTplReset` | 17849 |  |
| `notifySiteTplTest` | 17860 |  |
| `notifyRoutePlanHtml` | 17873 |  |
| `viewNotifyRoute` | 17915 |  |
| `notifyRouteSaveCore` | 17944 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 17974 |  |
| `notifyTplSave` | 17979 |  |
| `notifyTplReset` | 18004 |  |
| `notifyTplResetAll` | 18018 |  |
| `notifyRouteRefreshPlan` | 18048 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 18061 |  |
| `saveNoticeForm` | 18125 |  |
| `noticeSendNow` | 18158 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 18174 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 18218 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 18239 |  |
| `normalizeNavOrder` | 18354 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 18370 |  |
| `siteFooter` | 18390 |  |
| `lpPageCard` | 18421 |  |
| `lpNoteCard` | 18429 |  |
| `landingHtml` | 18434 |  |
| `bootSkelHtml` | 18540 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 18566 |  |
| `updateShell` | 18869 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 18923 |  |
| `bindView` | 19030 |  |
| `bindBoardContext` | 19078 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 19097 |  |
| `cnDate` | 19101 |  |
| `archiveTask` | 19113 |  |
| `unarchiveTask` | 19123 |  |
| `archiveModal` | 19134 |  |
| `taskArchViewModal` | 19170 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 19209 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 19222 |  |
| `reorderTask` | 19315 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 19351 |  |
| `openBreathingModal` | 19356 |  |
| `breathingStart` | 19378 |  |
| `modalInputSnapshot` | 19460 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 19470 |  |
| `openModal` | 19481 |  |
| `closeModal` | 19515 |  |
| `bindTaskForm` | 19542 |  |
| `bindHabitForm` | 19570 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 19632 |  |
| `taskSubsHtml` | 19637 |  |
| `taskFoldOpen` | 19649 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 19655 |  |
| `bindTaskSubs` | 19667 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 19729 |  |
| `prioBadgeCls` | 19735 |  |
| `taskDateLabel` | 19739 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 19753 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 19758 |  |
| `taskLogText` | 19764 |  |
| `taskLogItemHtml` | 19776 |  |
| `taskCommentHtml` | 19781 |  |
| `taskTimelineHtml` | 19795 |  |
| `taskTimelineCount` | 19807 |  |
| `refreshTaskTimeline` | 19810 |  |
| `addTaskComment` | 19821 |  |
| `bindTaskTimeline` | 19838 |  |
| `taskLogAdd` | 19886 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 19894 |  |
| `renderTaskDetail` | 19905 |  |
| `bindTaskDetail` | 19989 |  |
| `taskFormSig` | 20024 |  |
| `isTaskDirty` | 20049 |  |
| `tryTaskClose` | 20063 |  |
| `dtpRangeLabel` | 20081 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 20099 |  |
| `dtpRangeRefresh` | 20108 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 20118 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 20218 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 20260 |  |
| `dtpNextHalf` | 20277 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 20285 |  |
| `dtpPanelDateText` | 20290 |  |
| `dtpTimeVal` | 20302 |  |
| `dtpSetTimeVal` | 20303 |  |
| `dtpIsCross` | 20304 |  |
| `dtpSyncEndTime` | 20306 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 20311 |  |
| `bindDtpEl` | 20341 |  |
| `dtpPickDay` | 20410 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 20432 |  |
| `renderDtpTimeList` | 20449 |  |
| `openDtpTl` | 20476 |  |
| `closeDtpTl` | 20484 |  |
| `dtpApplyTimeInput` | 20491 |  |
| `dtpStepTime` | 20509 |  |
| `renderTaskDtp` | 20519 |  |
| `openTaskDtp` | 20571 |  |
| `closeTaskDtp` | 20602 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 20628 | let popOpenedAt 0 |
| `confirmPopOpen` | 20649 |  |
| `openConfirmPop` | 20654 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 20693 |  |
| `dayTipNextDue` | 20706 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 20715 |  |
| `dayTipQuitHtml` | 20796 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 20849 |  |
| `closeDayTip` | 20876 |  |
| `dayTipOpen` | 20883 |  |
| `scheduleDayTipHide` | 20887 |  |
| `closeConfirmPop` | 20910 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 20919 |  |
| `undoReinsert` | 20927 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 20935 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 20963 |  |
| `initSchedForm` | 21275 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 21321 |  |
| `medFormModal` | 21409 |  |
| `bindMedForm` | 21531 |  |
| `profileModal` | 21597 |  |
| `saveBodyProfileForm` | 21617 |  |
| `weightModal` | 21652 |  |
| `bindWeightForm` | 21687 |  |
| `saveWeightForm` | 21711 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 21755 |  |
| `mdApply` | 21770 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 21810 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 21829 |  |
| `saveEssayForm` | 21855 |  |
| `helpModal` | 21893 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 21916 |  |
| `saveTaskForm` | 21920 |  |
| `saveHabitForm` | 22033 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 22190 |  |
| `bindModuleForm` | 22247 |  |
| `saveModuleForm` | 22273 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 22346 |  |
| `bindWaterPage` | 22360 |  |
| `saveWaterSettings` | 22436 |  |
| `saveWaterNotify` | 22453 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 22493 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 22507 |  |
| `saveBreatheSettings` | 22545 |  |
| `saveBreatheNotify` | 22578 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 22625 |  |
| `moveChanState` | 22658 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 22688 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 22727 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 23040 |  |
| `moveSkippedRecs` | 23126 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 23138 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 23150 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 23161 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 23169 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 23299 |  |
| `moveDataFields` | 23523 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 23530 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 23542 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 23557 |  |
| `saveMoveNotify` | 23684 |  |
| `movePushFixed` | 23699 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 23728 |  |
| `moveSkipConfirm` | 23760 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 23776 |  |
| `moveUndoSport` | 23796 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 23817 |  |
| `moveEditRecord` | 23851 |  |
| `moveDelRecord` | 23857 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 23901 |  |
| `repairBackup` | 24026 | 阶段 2：实现已移至 assets/core.js，依赖由 IIFE 内 bind 注入 |
| `handleImport` | 24033 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 24105 |  |
| `download` | 24111 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 24152 |  |
| `icsFold` | 24162 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 24176 |  |
| `icsLocal` | 24184 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 24191 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 24197 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 24203 |  |
| `buildICS` | 24226 |  |
| `quickAddModal` | 24584 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 24607 |  |
| `nextRepeatDate` | 24617 |  |
| `completeRecurringTask` | 24629 |  |
| `uncompleteRecurringTask` | 24663 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 26584 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 2858 | 是 |
| `admin-panel` | 1945 | 是 |
| `admin-user-close` | 2919 | 是 |
| `admin-user-email` | 2958 | 是 |
| `admin-user-name-save` | 2945 | 是 |
| `admin-user-password` | 2952 | 是 |
| `admin-user-status` | 2938 | 是 |
| `algo-open` | 14385 | 是 |
| `app-install` | 15866 | 是 |
| `archive-clear` | 19161 | 是 |
| `archive-open` | 8302 | 是 |
| `board-filter-clear` | 8311 | 是 |
| `board-filter-day` | 8025 | 是 |
| `board-focus` | 8050 | 是 |
| `board-quick` | 8266 | 是 |
| `board-tag` | 8269 | 是 |
| `breathe-goto` | 11377 | 是 |
| `breathing-start` | 7246 | 是 |
| `cal-mode` | 8744 | 是 |
| `cal-today` | 9312 | 是 |
| `card-move` | 7837 | 是 |
| `card-sort` | 7941 | 是 |
| `card-sort-reset` | 7940 | 是 |
| `cd-cat` | 8918 | 是 |
| `cd-del` | 8837 | 是 |
| `cd-edit` | 8835 | 是 |
| `cd-new` | 8877 | 是 |
| `cd-pin` | 8831 | 是 |
| `cd-rd` | 8909 | 是 |
| `cd-rep` | 8923 | 是 |
| `cd-swatch` | 8927 | 是 |
| `cd-toggle` | 8833 | 是 |
| `clear-done` | 8301 | 是 |
| `close-modal` | 2361 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 2771 | 是 |
| `cloud-login` | 1669 | 是 |
| `cloud-logout` | 1946 | 是 |
| `cloud-register` | 1958 | 是 |
| `cloud-retry` | 1959 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 4929 | 是 |
| `crave-backfill` | 6773 | 是 |
| `crave-clear` | 9773 | 是 |
| `crave-clear-day` | 12193 | 是 |
| `crave-del` | 6671 | 是 |
| `crave-resist` | 6495 | 是 |
| `crave-set-s` | 6659 | 是 |
| `crave-set-tag` | 6654 | 是 |
| `crave-smoke` | 6493 | 是 |
| `crave-tag` | 6508 | 是 |
| `crave-undo` | 6513 | 是 |
| `date-shift` | 7913 | 是 |
| `date-today` | 7906 | 是 |
| `day-tip` | 4424 | 是 |
| `day-tip-go` | 20789 | 是 |
| `essay-del` | 15771 | 是 |
| `essay-edit` | 15770 | 是 |
| `essay-md-toggle` | 21848 | 是 |
| `essay-new` | 15785 | 是 |
| `essay-tag-filter` | 15761 | 是 |
| `essay-view` | 15763 | 是 |
| `export-csv` | 16745 | 是 |
| `export-json` | 16743 | 是 |
| `forgot-password` | 2359 | 是 |
| `habit-archive` | 14794 | 是 |
| `habit-dec` | 6415 | 是 |
| `habit-del` | 14795 | 是 |
| `habit-edit` | 14792 | 是 |
| `habit-inc` | 6418 | 是 |
| `habit-new` | 15372 | 是 |
| `habit-no` | 6434 | 是 |
| `habit-ok` | 6437 | 是 |
| `habit-restore` | 14807 | 是 |
| `habit-set` | 6408 | 是 |
| `habit-sort` | 14736 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3233 | 是 |
| `history-preview` | 3198 | 是 |
| `history-restore` | 3199 | 是 |
| `ics-copy` | 16717 | 是 |
| `ics-export` | 16719 | 是 |
| `ics-reset` | 16718 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 15867 | 是 |
| `mail-cancel` | 16654 | 是 |
| `mail-off` | 16655 | 是 |
| `mail-save` | 16653 | 是 |
| `mail-test` | 16470 | 是 |
| `md-ins` | 21765 | 是 |
| `med-card-next` | 7482 | 是 |
| `med-card-pick` | 7469 | 是 |
| `med-card-prev` | 7474 | 是 |
| `med-del` | 14927 | 是 |
| `med-edit` | 14923 | 是 |
| `med-new` | 7417 | 是 |
| `med-next` | 7406 | 是 |
| `med-open` | 7410 | 是 |
| `med-prn` | 7592 | 是 |
| `med-prn-undo` | 7593 | 是 |
| `med-toggle` | 14924 | 是 |
| `module-edit` | 9772 | 是 |
| `module-toggle` | 16839 | 是 |
| `money-cat-del` | 13395 | 是 |
| `money-cat-new` | 13999 | 是 |
| `money-debt-del` | 13079 | 是 |
| `money-debt-edit` | 13078 | 是 |
| `money-debt-new` | 13001 | 是 |
| `money-extra-save` | 13150 | 是 |
| `money-income-del` | 13378 | 是 |
| `money-income-new` | 13998 | 是 |
| `money-intro` | 13997 | 是 |
| `money-loan-calc` | 13811 | 是 |
| `money-log-new` | 13570 | 是 |
| `money-log-undo` | 13584 | 是 |
| `money-notify-day` | 13846 | 是 |
| `money-notify-save` | 13852 | 是 |
| `money-notify-toggle` | 13840 | 是 |
| `money-order-move` | 13183 | 是 |
| `money-plan-toggle` | 13251 | 是 |
| `money-rate-calc` | 13770 | 是 |
| `money-snow-del` | 13168 | 是 |
| `money-snow-new` | 13172 | 是 |
| `money-spend-del` | 13426 | 是 |
| `money-spend-new` | 14000 | 是 |
| `money-spend-ym` | 13416 | 是 |
| `money-strategy` | 13138 | 是 |
| `month-shift` | 9309 | 是 |
| `month-summary` | 9524 | 是 |
| `more-go` | 15808 | 是 |
| `more-open` | 19011 | 是 |
| `move-add-rec` | 10312 | 是 |
| `move-del` | 10460 | 是 |
| `move-do` | 10419 | 是 |
| `move-edit` | 10459 | 是 |
| `move-fill` | 10413 | 是 |
| `move-goto` | 7131 | 是 |
| `move-log` | 10458 | 是 |
| `move-new` | 10313 | 是 |
| `move-rec` | 10436 | 是 |
| `move-skip` | 23468 | 是 |
| `move-skip-ok` | 23771 | 是 |
| `move-stat-metric` | 10967 | 是 |
| `move-stat-mode` | 10872 | 是 |
| `move-stat-range` | 10889 | 是 |
| `move-undo` | 10415 | 是 |
| `nav-reset` | 18211 | 是 |
| `notice-del` | 16799 | 是 |
| `notice-edit` | 16798 | 是 |
| `notice-new` | 16804 | 是 |
| `notice-send` | 16795 | 是 |
| `notice-toggle` | 16796 | 是 |
| `notice-wk` | 18068 | 是 |
| `notify-board-ch` | 17119 | 是 |
| `notify-board-toggle` | 17131 | 是 |
| `notify-channel-master` | 17156 | 是 |
| `notify-global-toggle` | 17079 | 是 |
| `notify-hist-refresh` | 17055 | 是 |
| `notify-item` | 5836 | 是 |
| `notify-more` | 5898 | 是 |
| `notify-off` | 16704 | 是 |
| `notify-on` | 16705 | 是 |
| `notify-plan-clear` | 17909 | 是 |
| `notify-plan-item` | 17668 | 是 |
| `notify-plan-refresh` | 17910 | 是 |
| `notify-quiet-toggle` | 17146 | 是 |
| `notify-readall` | 5893 | 是 |
| `notify-site-mailmode` | 17775 | 是 |
| `notify-site-reset` | 17786 | 是 |
| `notify-site-save` | 17784 | 是 |
| `notify-site-scene` | 17758 | 是 |
| `notify-site-test` | 17785 | 是 |
| `notify-site-var` | 17770 | 是 |
| `notify-tpl-insert` | 17239 | 是 |
| `notify-tpl-mailmode` | 17245 | 是 |
| `notify-tpl-reset` | 17255 | 是 |
| `notify-tpl-reset-all` | 17256 | 是 |
| `notify-tpl-save` | 17254 | 是 |
| `notify-tpl-scene` | 17182 | 是 |
| `notify-tpl-tab` | 17277 | 是 |
| `pack-cf-edit` | 6782 | 是 |
| `pack-cf-ok` | 6781 | 是 |
| `pack-del` | 12333 | 是 |
| `pack-edit` | 12332 | 是 |
| `pack-fold` | 12341 | 是 |
| `pack-more` | 12346 | 是 |
| `pack-new` | 9774 | 是 |
| `pack-open` | 3671 | 是 |
| `pack-stat-dim` | 12269 | 是 |
| `pick-day` | 9273 | 是 |
| `pick-week-day` | 7651 | 是 |
| `print-summary` | 9740 | 是 |
| `profile-edit` | 15399 | 是 |
| `profile-save` | 2757 | 是 |
| `push-cancel` | 16068 | 是 |
| `push-edit` | 16069 | 是 |
| `push-off` | 16071 | 是 |
| `push-refresh` | 16072 | 是 |
| `push-save` | 16067 | 是 |
| `push-test` | 16070 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6528 | 是 |
| `quit-baseline` | 12068 | 是 |
| `quit-compare-dim` | 12013 | 是 |
| `quit-day-tip` | 11541 | 是 |
| `quit-dec` | 6538 | 是 |
| `quit-mark` | 6544 | 是 |
| `quit-month-shift` | 11550 | 是 |
| `quit-month-today` | 11553 | 是 |
| `quit-tl-toggle` | 12071 | 是 |
| `quit-trend-range` | 11605 | 是 |
| `reg-send-code` | 2502 | 是 |
| `remind-dismiss` | 5935 | 是 |
| `remind-go` | 5934 | 是 |
| `reset` | 16746 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 4957 | 是 |
| `set-breathe-range` | 9962 | 是 |
| `set-layout` | 18246 | 是 |
| `set-mode` | 18274 | 是 |
| `set-mood` | 7892 | 是 |
| `set-stats-range` | 14389 | 是 |
| `set-weight-range` | 14504 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 16554 | 是 |
| `site-mail-test` | 16555 | 是 |
| `stats-log-toggle` | 14349 | 是 |
| `stats-quit-fold` | 14443 | 是 |
| `stats-weight-range` | 14700 | 是 |
| `stock-check` | 14998 | 是 |
| `stock-check-save` | 4042 | 是 |
| `subtab` | 12946 | 是 |
| `sync-dismiss` | 2027 | 是 |
| `task-arch-view` | 19147 | 是 |
| `task-archive` | 8096 | 是 |
| `task-archive-del` | 19149 | 是 |
| `task-cancel` | 20204 | 是 |
| `task-del` | 8160 | 是 |
| `task-done-toggle` | 19979 | 是 |
| `task-edit` | 7625 | 是 |
| `task-md-toggle` | 20146 | 是 |
| `task-move` | 8156 | 是 |
| `task-new` | 8284 | 是 |
| `task-range` | 8222 | 是 |
| `task-restore` | 8158 | 是 |
| `task-toggle` | 7616 | 是 |
| `task-unarchive` | 19148 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 7872 | 是 |
| `today-expand` | 7873 | 是 |
| `water-goto` | 11334 | 是 |
| `week-shift` | 9163 | 是 |
| `week-today` | 9166 | 是 |
| `weight-del` | 15427 | 是 |
| `weight-edit` | 15426 | 是 |
| `weight-new` | 15433 | 是 |
| `wk-open` | 9118 | 是 |
