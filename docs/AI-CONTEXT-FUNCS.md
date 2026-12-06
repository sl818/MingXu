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
| `seedState` | 369 |  |
| `migrateColors` | 441 |  |
| `migratePinned` | 454 |  |
| `migrateStock` | 465 | 把旧的 med.stock（剩余数量）转成基线：从这一刻起按服药记录往下扣。 |
| `migrateMeds` | 493 |  |
| `migrateQuitHabit` | 533 |  |
| `ensureBreathingHabit` | 544 |  |
| `normalizeBodyProfile` | 589 | goalWeight 可选：0 表示没设目标。范围放宽到 20–300kg |
| `hasBodyProfile` | 600 |  |
| `normalizeWeightRecord` | 605 |  |
| `normalizeEssayTags` | 631 |  |
| `normalizeEssayRecord` | 641 |  |
| `isPlainObject` | 659 |  |

### 常驻模块：数据层（26 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isModuleAnchor` | 669 |  |
| `moduleKeyOf` | 672 |  |
| `breatheDefaultTimes` | 681 | 478 提醒的默认时间点 —— 每天几组就几个点，在 07:00–21:00 之间铺开。 |
| `breatheFillTimes` | 700 | 算出 k 个「互不相同」的时间点 —— 保留用户已经改过的，只补缺口。 |
| `moduleDefaults` | 741 |  |
| `seedModules` | 783 | 新用户的第一份模块配置（与 seedState 里那四个锚点的值保持一致） |
| `normalizeMoveSport` | 843 | 运动 2.1（v176）：单个运动实例的字段白名单 + 旧数据迁移。 |
| `normalizeMoveRecord` | 971 | 运动 2.2（v179）：单条运动记录的白名单收敛。 |
| `normalizeModule` | 1031 | 单个模块的字段白名单 + 范围收敛。已有的合法值不覆盖，只补缺失与纠非法。 |
| `normalizeModules` | 1140 | 四个模块整体归一化：缺的从锚点提取，有的只补字段；不认识的模块键原样带过。 |
| `ensureModules` | 1159 | 所有入口（加载 / 保存 / 导入 / 合并）统一在这里补齐模块。 |
| `moduleAsHabit` | 1172 | 把模块映射成「旧 habit 形状」，让 quitCard / breathingCard / moveCardHtml / |
| `moduleHabits` | 1195 | 四个模块的「habit 视图」，按 PINNED_IDS 的顺序给出 |
| `rebuildChecksFromEvents` | 1206 |  |
| `normalizeChecks` | 1223 |  |
| `normalizeSkips` | 1246 | 未完成标记：{日期: {习惯id: 1}} |
| `normalizeCravings` | 1263 | 戒烟事件：{id, t(秒), k:'s'抽了|'r'忍住了, h(习惯id), g(诱因), s(强度0 5)} |
| `normalizePacks` | 1290 | 买烟记录：{id, at(秒), name, price, size} |
| `normalizeMoods` | 1316 |  |
| `ensureStateMaps` | 1325 |  |
| `migrateQuitCravings` | 1355 | 老戒烟记录 → 事件流。用确定性 id（q 习惯id 日期 序号）保证幂等 |
| `migrateQuitPack` | 1393 | 补一包：只给有戒烟习惯、但一条买烟记录都没有的账号补，用戒烟起点当开包时间。 |
| `migrateWater` | 1407 |  |
| `normalizeNotices` | 1423 | 自定义通知：{id, text, time, mode, date, weeks, monthday, on} |
| `normalizeCountdowns` | 1460 | 倒数日：{id, title, date, note, time, remindDays, on} |
| `normalizeState` | 1499 |  |

### 状态迁移（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `migrateState` | 1630 |  |
| `loadLegacyState` | 1672 |  |
| `clearLegacyState` | 1682 |  |

### 云同步状态（35 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cloudDataKey` | 1799 |  |
| `persistCloudMeta` | 1805 |  |
| `resetLocalForAccount` | 1818 |  |
| `save` | 1831 |  |
| `cloudOnLocalChange` | 1841 |  |
| `cloudApi` | 1860 |  |
| `cloudFetchMe` | 1900 |  |
| `cloudStatusText` | 1926 |  |
| `cloudPanelHtml` | 1931 |  |
| `updateSyncIndicator` | 1982 |  |
| `cloudRefreshUI` | 2040 |  |
| `cloudApplyRemote` | 2051 |  |
| `cloudSyncFromServer` | 2080 |  |
| `cloudPush` | 2148 |  |
| `mergeMoveModule` | 2227 | 运动模块单独合并 —— 不再整块取新。 |
| `mergeStates` | 2271 |  |
| `handleCloudError` | 2527 |  |
| `cloudInit` | 2559 |  |
| `regLabel` | 2590 | 注册入口的文案跟注册方式联动：用户点进去之前就该知道要准备邀请码还是验证码 |
| `cloudLoginModal` | 2597 |  |
| `forgotPasswordModal` | 2622 | 找回密码改成发邮件。站点邮件只做这一件事和注册确认，不发提醒。 |
| `cloudDoForgot` | 2638 |  |
| `passwordResetModal` | 2667 |  |
| `cloudDoReset` | 2684 |  |
| `checkResetToken` | 2717 | 邮件里的链接形如 /?reset1&tokenxxx，落地就弹设置新密码 |
| `cloudRegisterModal` | 2727 |  |
| `registerSendCode` | 2775 |  |
| `cloudDoLogin` | 2809 |  |
| `cloudDoRegister` | 2857 |  |
| `cloudLogout` | 2932 |  |
| `cloudAccountModal` | 2975 | 账号弹窗升级成「资料 + 改密」两段，各自独立保存。 |
| `cloudDoSaveProfile` | 3012 |  |
| `cloudDoChangePassword` | 3037 |  |
| `adminPanelHtml` | 3068 |  |
| `openAdminPanel` | 3120 |  |

### 单用户管理对话框（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `adminUserModal` | 3143 |  |
| `adminUserUpdate` | 3214 | 单用户管理对话框的统一提交：写回 adminState 让行内状态即时一致，失败写进各自区的错误行 |
| `adminDoRename` | 3232 |  |
| `adminDoResetPassword` | 3246 |  |
| `adminDoResetEmail` | 3267 |  |
| `adminDoToggleStatus` | 3285 |  |
| `adminSaveSettings` | 3323 |  |
| `flushPendingSave` | 3355 |  |
| `cloudManualSync` | 3374 |  |
| `historyReasonLabel` | 3391 |  |
| `historyDate` | 3395 |  |
| `historyModal` | 3401 |  |
| `loadHistoryList` | 3418 |  |
| `historyPreviewModal` | 3444 |  |
| `restoreHistory` | 3478 |  |
| `cloudMaybePull` | 3503 |  |

### 指标计算（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `countOf` | 3510 |  |
| `isSkipped` | 3516 | 这一天是否被明确记为「没做完」。与「压根没记录」区分开 |
| `setSkipped` | 3520 |  |
| `setCount` | 3531 |  |

### 戒烟：事件流（23 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSmoke` | 3570 | 戒烟是独立类型；老数据里它是 type:'quit' + quitKind:'smoke' |
| `isQuitSemantics` | 3576 | 戒除语义类：quit（普通戒除）与 smoke（戒烟）共用「失守/守住」的行为模型 |
| `isQuit` | 3581 | 小习惯 2.0 铁律：sched 判定、notifyPlan、时间矩阵、提醒路由这些新逻辑 |
| `quitNeedsCheckin` | 3588 |  |
| `isMultiSlip` | 3596 | 戒除的打卡方式（v79） |
| `quitWord` | 3600 |  |
| `craveCn` | 3602 | 按钮文案（含补记诱因弹窗、时间线条目）——只有戒烟有「两个结局」 |
| `quitSlips` | 3607 | 当天「没守住」的次数。戒除/戒烟的事件都存 cravings，k's' 就是失守 |
| `craveList` | 3617 |  |
| `tsDay` | 3621 | 秒级时间戳 → 'YYYY MM DD' / 'HH:MM'（本地时区，和 todayStr 同一口径） |
| `tsHHMM` | 3622 |  |
| `dtLocalVal` | 3627 | <input type"datetime local"> 要的是 'YYYY MM DDTHH:MM'（本地时区，不带秒） |
| `habitById` | 3631 |  |
| `cravingsOf` | 3637 |  |
| `dayCravings` | 3640 |  |
| `lastSmokeTs` | 3643 |  |
| `quitStartDay` | 3649 | 戒烟起点：优先显式设置，否则退回习惯创建日 |
| `quitStreak` | 3656 | 连续无烟天数：今天 最后一次「抽了」那天。今天抽过就是 0； |
| `quitRange` | 3664 | 区间统计。days0 表示只看今天，days>0 表示最近 N 天。 |
| `quitBest` | 3676 | 最长连续无烟段：扫全部「抽了」事件，求相邻两条之间的最大间隔 |
| `quitTotal` | 3694 | 累计无烟天数：起点到今天的天数 有「抽了」的天数 |
| `craveHours` | 3702 | 24 小时分布：只数「抽了」——想抽但忍住的那个时段，其实不是危险时段 |
| `craveTriggers` | 3713 | 失守诱因排行：只数「抽了」。 |

### 一包烟的区间（44 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packSpans` | 3733 |  |
| `spanOf` | 3762 |  |
| `currentSpan` | 3770 | 当前这包 第一个没抽满的；全抽满了就退回最后一包，用来展示「已抽完」状态 |
| `currentPack` | 3776 |  |
| `packUsed` | 3781 | 这包抽掉几支。封顶到 size —— 超出部分归下一包，归不进去就是「未归包」的散烟 |
| `packOrphans` | 3787 | 没归进任何一包的支数：库存空的时候抽的那些。 |
| `packStock` | 3794 | 还没轮到的包 库存 |
| `spanOnDay` | 3800 | 某一天结束时（23:59:59）正在抽的那包。历史日期要显示「那天的烟盒」 |
| `usedUntil` | 3810 | 这包截至 ts 已经抽掉几支（不含 ts 之后的记录） |
| `backfillLeft` | 3820 | 那天还能补几支：那包在那天结束时的剩余。0 表示那天已经抽完了。 |
| `backfillSlots` | 3828 | 补记用的时间槽：那天 06:00 起每 30 分钟一个，跳过已被占用的分钟。 |
| `packBlocked` | 3854 | 库存为 0 且当前这包已经抽满 不能再记。 |
| `packSpanText` | 3861 |  |
| `packSpanEnd` | 3872 | 时长终点：用户软确认过就用确认值，没确认就用最后一条记录的时刻 |
| `packSpanTextOf` | 3875 | 抽完了算「首支 → 末支」，还在抽算「开包 → 现在」。 |
| `packSpan` | 3880 |  |
| `packCompareLine` | 3884 | 上一包 vs 这一包：两边都按「首支 → 末支」算，不再用「下一包的开包时间」倒推 |
| `packGridHtml` | 3899 | d 省略 今天，画当前这包；传了历史日期就画「那天结束时的样子」 |
| `quitSaved` | 3920 | 省钱：按「累计无烟天数」折算，不用「连续」—— |
| `quitNextMile` | 3930 |  |
| `addCraving` | 3941 | day：补记哪一天（可选）。不传 记「现在」，与老行为完全一致。 |
| `undoCraving` | 4010 |  |
| `logHabit` | 4020 |  |
| `logMed` | 4032 | 服药也进操作日志：以前只有习惯打卡写 events，所以统计页永远看不到用药 |
| `medById` | 4046 |  |
| `isPrn` | 4049 |  |
| `cnCount` | 4056 |  |
| `mealLabelOf` | 4059 |  |
| `offsetText` | 4063 | 间隔时长口语化：0→立即 · 30→半小时 · 60→1 小时 · 90→1.5 小时 · 其余→N 分钟 |
| `mealTimingText` | 4073 | 餐前/餐后 + 多久，例如「餐后半小时」「餐前 15 分钟」「随餐」 |
| `medDayText` | 4084 | 今天是服药第几天：短期显示「第 5/7 天」，长期「第 12 天」 |
| `defaultSlots` | 4097 | 按次数给出默认时间点 |
| `timeSlotsHtml` | 4110 |  |
| `medDoseSlots` | 4127 |  |
| `medActiveOn` | 4130 |  |
| `medScheduledFor` | 4137 |  |
| `medScheduledCount` | 4148 |  |
| `doseAt` | 4151 |  |
| `medTakenFor` | 4156 |  |
| `medTakenCount` | 4159 |  |
| `medAllTaken` | 4162 |  |
| `medNextDose` | 4166 |  |
| `hasMedDoses` | 4169 |  |
| `prnKeys` | 4173 |  |

### 库存：基线 + 按记录推算（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medStockBaseAtMs` | 4184 |  |
| `medStockBase` | 4192 |  |
| `medStockUsed` | 4200 | 基线之后已服的累计剂量（含按需记录）。撤销会删掉记录，所以余量会自动退回。 |
| `medStockRemain` | 4218 |  |
| `medStockDays` | 4223 |  |
| `medStockLabel` | 4230 |  |
| `medStockBaseLabel` | 4238 | 基线登记日期，用于让人判断这个数字是不是旧了 |

### 库存盘点（39 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `openStockCheck` | 4247 |  |
| `saveStockCheck` | 4285 |  |
| `medCourseLabelOn` | 4312 |  |
| `medCourseLabel` | 4331 |  |
| `takeDose` | 4334 |  |
| `undoDose` | 4346 |  |
| `hasRecords` | 4357 |  |
| `met` | 4370 |  |
| `activeHabits` | 4400 |  |
| `assessmentHabits` | 4411 | 小习惯 2.0 的日口径 |
| `todayVisible` | 4422 | 今日页该不该出现这张卡：要做的显示；今天不需要做的不显示； |
| `dayStats` | 4431 |  |
| `rateOver` | 4437 |  |
| `statsRangeDays` | 4449 | 把「统计档位天数」转成日期数组。R 0 表示「全部」—— |
| `dayQualified` | 4470 |  |
| `overallStreak` | 4475 |  |
| `habitStreak` | 4481 |  |
| `shiftDay` | 4491 |  |
| `streakOn` | 4494 | 某一天的连续天数（不是固定的「今天」）：切到历史日期时也要说真话。 |
| `habitWeek` | 4537 | 最近 7 天点阵：把「坚持」从形容词变成可数的格子。 |
| `weekMonday` | 4574 | 本周的周一（周序从这天起算；项目里「周几」一律 0 6 且 0周日） |
| `habitDayMark` | 4584 | 一天的「标记」：圈里画什么、本周计数怎么算，都只认这一个函数。 |
| `dayIsOverdue` | 4624 | 这一格「已经过去了、而且本该做」——只有这种日子才配判「未完成」（v260 陛下定）。 |
| `habitWeekLabelled` | 4632 |  |
| `habitWeekDone` | 4669 | 本周已达标的格数（分母固定 7）。与圈共用 habitDayMark，两者不可能再对不上。 |
| `isDeadlineHabit` | 4680 | 截止型习惯：在某个时刻之前完成才算「准时」。 |
| `checkTimeOf` | 4684 |  |
| `deadlineDiff` | 4696 | 相对截止时刻差多少分钟：>0 超时，<0 提前。 |
| `habitBest` | 4711 | 最长纪录：和 streakOn 同一套口径，只是取「历史最大值」而不是「当前值」。 |
| `canAnimate` | 4773 | 打卡的即时回馈。render() 会重建整张卡，所以动效必须排在重绘之后 |
| `buzz` | 4777 |  |
| `habitPulse` | 4780 |  |
| `habitStateText` | 4806 | 一张卡同一时刻只有一个「今天怎样」，右上角用文字说，不用猜图标。 |
| `liveTasks` | 4823 | } 未归档的任务：看板、今日、右栏、日历一律只看这一批 |
| `archivedTasks` | 4827 |  |
| `pendingTasks` | 4832 |  |
| `taskRepeatLabel` | 4838 |  |
| `dueText` | 4843 |  |
| `greet` | 4856 |  |

### 图标与小组件（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `iconSpriteHtml` | 4893 | P3：图标雪碧图。ICONS 仍是唯一来源——启动时把全部图标注入一次 <symbol> |
| `icon` | 4898 |  |
| `ring` | 4901 |  |

### 全局搜索（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isSearchOpen` | 4927 | 用 DOM 判断浮层是否开着，不用布尔量 |
| `searchPool` | 4929 |  |
| `searchTextOf` | 4975 |  |
| `searchResults` | 4979 |  |
| `searchHighlight` | 4992 |  |

### 命令面板（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `findHabitByName` | 5010 |  |
| `parseCommand` | 5023 |  |
| `runCommand` | 5084 |  |
| `searchBodyHtml` | 5153 |  |
| `openSearch` | 5193 |  |
| `searchSyncCount` | 5215 |  |
| `searchRerenderBody` | 5231 |  |
| `closeSearch` | 5238 |  |
| `searchLocate` | 5253 |  |
| `searchGo` | 5263 |  |

### 打开即提醒（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindDismissedOn` | 5316 |  |
| `remindItems` | 5324 | 四类提醒来源：用药、重复任务到点、过截止日的待办、该打卡的习惯。 |
| `todayTodoItems` | 5504 | 顶栏角标的数据源 —— 今天还没做完的业务事项。 |

### 站内通知中心（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyLogNow` | 5662 |  |
| `notifyLogLater` | 5666 |  |
| `notifyLogNorm` | 5672 | 规范化：normalizeState / repairBackup 共用（顶层字段三处同步之二） |
| `notifyLogMerge` | 5700 | 合并（Q6 B）：条目按 id 并集 |
| `notifyLog` | 5718 |  |
| `notifyLogUnreadCount` | 5724 |  |
| `notifyLogAtFor` | 5732 | 条目进入流水的时刻：事项自带时刻且已过点就用它，否则用「发现时刻」。 |
| `notifyLogPrune` | 5741 | 裁剪（Q4）：保留最近 30 天 + 最多 200 条，超出从最旧的开始丢。 |
| `notifyLogSync` | 5756 | 巡检（Q3 A）：写入新出现的事项 + 推断完成（Q10 A）+ 裁剪（Q4）。 |
| `notifyLogMarkRead` | 5820 |  |
| `notifyLogReadAll` | 5836 | Q5 A：一次把**全部未读**（含更早日期）标为已读 |
| `notifyLogRelTime` | 5850 |  |
| `notifyLogDayLabel` | 5868 |  |

### 彩纸礼花爆开（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `confettiBurst` | 5894 | let cfLive 0 |
| `confettiDone` | 5983 | 完成时喷一把：手机片数减半（实现不看屏幕大小，由调用方给） |

### v308 · 完成 / 撤销那一刻的过渡（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `fxReduced` | 6002 |  |
| `taskFxRun` | 6007 |  |
| `heroNotifyEntryHtml` | 6025 | 今日页 Hero 右上角的通知中心入口（**仅窄屏**，PC 桌面端不设）。 |
| `heroNotifyEntryRefresh` | 6040 | Hero 入口的角标就地刷新：巡检写入 / 已读 / 全部已读之后都要跟着变。 |
| `notifyCenterItemHtml` | 6057 |  |
| `notifyCenterHtml` | 6075 |  |
| `notifyCenterRefresh` | 6132 | 面板开着时只重绘面板内容，不动整页（否则会打断滚动位置） |
| `notifyCenterModal` | 6138 |  |
| `remindBannerHtml` | 6150 | 最多铺 3 条，剩下的折成「还有 N 条」—— |
| `remindSync` | 6169 | 标题闪烁：只闪计数，切回来立即恢复原标题 |
| `remindStop` | 6180 |  |

### 系统通知（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifySupported` | 6195 |  |
| `notifyWanted` | 6202 |  |
| `notifyState` | 6207 | off / granted / denied / default / unsupported —— 设置页按这个改文案 |
| `notifySentKeys` | 6213 |  |
| `notifyMarkSent` | 6220 |  |
| `notifyEnable` | 6228 |  |
| `notifyDisable` | 6250 |  |
| `remindKind` | 6259 | 浏览器通知也套同一份文案模板。remindItems 的条目只有 key/text/view |
| `notifyBrowserChannelOn` | 6271 | 板块的浏览器渠道：关掉就不弹本地通知（服务端不发送，这一列只由前端消费） |
| `notifyBrowserTpl` | 6277 |  |
| `notifyPing` | 6307 |  |

### 装到主屏（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `isIOS` | 6344 |  |
| `isStandalone` | 6349 |  |
| `installApp` | 6354 |  |
| `installTipDismissed` | 6367 |  |

### 通知条（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `legacyToast` | 6392 | 旧实现整块保留，仅由 LEGACY_TOAST 使用 |
| `toastHM` | 6401 |  |
| `notify` | 6406 |  |
| `startNbar` | 6460 |  |
| `pauseNbar` | 6467 |  |
| `resumeNbar` | 6475 |  |
| `restartNbar` | 6484 |  |
| `removeNbar` | 6496 | 退场动画只用于自然超时 / 主动撤销；队列腾位走同步 remove |
| `toast` | 6504 |  |

### 非常驻习惯卡（19 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitCardV2` | 6546 |  |
| `habitCard` | 6688 |  |
| `craveTagModal` | 6878 | 补记诱因：点卡片上的时间条目进来。 |
| `quitCard` | 6911 | 戒烟常驻卡。主视觉是「一包 20 支」，不是进度环—— |
| `normalizeCardOrder` | 7054 | 顺序数组只做去重和剔空值，**不剔未知 id**：将来 PINNED_IDS 加卡片时 |
| `orderedPinnedIds` | 7068 | 常驻卡的显示顺序：先按用户排过的，没排到的按 PINNED_IDS 原顺序补在后面。 |
| `isPinned` | 7080 |  |
| `isArchived` | 7084 |  |
| `doseTimes` | 7088 |  |
| `humanDuration` | 7100 |  |
| `waterTimesN` | 7110 | 喝水：毫升换算 / 上次时刻 / 今日时间线 |
| `waterPerMl` | 7111 |  |
| `waterGoalMl` | 7112 |  |
| `waterMlOf` | 7116 |  |
| `waterLastAt` | 7124 |  |
| `waterDayTimes` | 7136 | 今日每次喝水的时刻；5 分钟内的连点合并成一条（14:45 ×3） |
| `waterWeekHtml` | 7159 | 右上：近 7 天迷你柱（均量只算前 6 天，今天还没过完） |
| `waterDistHtml` | 7183 | 底部：06:00–23:00 分布条 |
| `waterPaceText` | 7202 | 节奏建议：还剩几杯、离 22:00 还有多久、建议多久一杯 |

### 运动卡：本周七段环 + 连续 / 本月 / 上次 /（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekDaysOf` | 7219 |  |
| `moveMonthCount` | 7234 |  |
| `moveLastText` | 7246 |  |
| `moveUsualTime` | 7260 | 最近 12 次的平均时刻，样本少于 3 次就不猜 |
| `moveLastWeekCount` | 7273 |  |
| `moveRingHtml` | 7284 |  |
| `moveCardHtml` | 7305 |  |
| `fmtDur` | 7365 |  |
| `habitTotalCount` | 7372 |  |
| `breathWavePath` | 7379 | 4 7 8 波形：一个周期里吸 / 屏 / 呼 的宽度比 4 : 7 : 8 |
| `breathHHMM` | 7394 |  |
| `breathingCard` | 7398 |  |
| `vitalCard` | 7481 |  |
| `medCard` | 7595 |  |
| `medSheetHtml` | 7749 |  |
| `taskRow` | 7840 |  |
| `weekPanel` | 7858 |  |
| `heroWeekPanel` | 7900 |  |
| `railWeekHtml` | 7940 | 右栏：本周概览 |
| `railRemindHtml` | 7973 | 右栏：下一次用药提醒 |
| `viewToday` | 8008 |  |

### 看板视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `boardDayLabel` | 8222 |  |
| `boardMdText` | 8230 |  |
| `boardMiniCalHtml` | 8234 |  |
| `boardUpcomingHtml` | 8266 |  |
| `taskDetailHtml` | 8308 | 双击展开的任务详情：备注全文 + 元信息 |
| `taskSubsBar` | 8332 | 卡片上的子任务进度：一眼看出推进到哪，不用点开 |
| `taskStub` | 8343 | 卡片左栏的截止日票根：数字 + 月份 + 说明（今天/明天/逾期 N 天/周X）。 |
| `taskCard` | 8360 |  |

### 任务完成度（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskPool` | 8409 |  |
| `taskStats` | 8422 |  |
| `taskStatsPanel` | 8435 |  |
| `viewBoard` | 8467 |  |

### 日历视图（8 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthMedPanel` | 8563 |  |
| `quitPanelBody` | 8613 | 戒烟分析面板。只对 quit 习惯出现，没有戒烟习惯就完全不渲染。 |
| `monthHabitsInfo` | 8671 |  |
| `monthHabitRowsHtml` | 8721 | 本月习惯的逐条进度：统计页用 |
| `monthOverview` | 8745 | 日历页底部的三卡：小结 / 心情 / 体重 |
| `monthWeightSide` | 8793 |  |
| `dayTasks` | 8819 | 某一天到期的待办（月视图格子用）。 |
| `calTaskTitle` | 8833 | 格子里只放得下很短一行，超长的截断 |

### 周视图（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `weekStartOf` | 8845 | 那一周的周一（周日 getDay()0，要往前回 6 天） |
| `hhmmMin` | 8850 |  |
| `taskHitsDay` | 8859 | 某条待办是否「命中」这一天。单次看 due，每月重复按「几号」展开 |
| `weekDayBlocks` | 8872 | 一天里的所有安排：blocks 是有时间的，allday 是没时间的待办 |
| `calTabsHtml` | 8956 |  |

### 倒数日（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `cdDiff` | 8965 |  |
| `cdSub` | 8970 |  |
| `cdDateCn` | 8975 |  |
| `countdownRow` | 8984 |  |
| `countdownPanelHtml` | 9009 |  |
| `countdownModal` | 9038 |  |
| `saveCountdownForm` | 9094 |  |
| `viewWeek` | 9140 |  |
| `viewCalendar` | 9266 | 两个视图共用底部卡片：底部卡看的是「正在浏览的那个月」 |
| `viewMonth` | 9281 |  |

### 统计视图（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `monthReviewData` | 9407 | 本月回顾：把「这个月整体怎么样」收成一张卡。 |

### 用药依从率（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medAdherenceDay` | 9472 |  |
| `medAdherenceRange` | 9487 |  |
| `medAdherenceMoM` | 9499 | 本月 vs 上月「同期」——不是拿半截月份去比整月。 |
| `medTrendBody` | 9515 |  |
| `monthReviewBody` | 9566 |  |

### 月度健康小结（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `habitDayAcc` | 9601 | 某天某个习惯的「完成度」，0~1。 |
| `monthSummaryData` | 9611 |  |
| `openMonthSummary` | 9730 |  |

### 戒烟页：宽卡 + 月历 + 汇总 + 买烟记录（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitHabit` | 9813 |  |
| `quitPageHead` | 9821 | 戒烟页标题：跟用药/待办页一样的 page head。 |
| `viewQuit` | 9842 |  |

### 478 呼吸法独立页（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `breatheModule` | 9872 | let breatheStatRange 7 |
| `breatheGroups` | 9875 |  |
| `breatheCycles` | 9876 |  |
| `breatheHead` | 9878 |  |
| `breatheBenefitsHtml` | 9886 |  |
| `breatheSettingsHtml` | 9905 |  |
| `breatheRangeAgg` | 9927 | 区间聚合：组数 / 次数 / 达标天数 / 达标率 / 完成度。R0 表示「全部」。 |
| `breatheStatsBody` | 9955 | 统计内容（三环 + 6 小卡 + 趋势 + 算法说明）—— 478 页内与统计页的 478 块**共用这一段** |
| `breatheStatsHtml` | 10020 | 478 页内的「数据统计」区块：标题 + 档位条 + 上面那段内容（四档与统计页统一为 近 7 天/近 30 天/近 90 天/全部） |
| `breatheNotifyHtml` | 10034 |  |
| `viewBreathe` | 10076 |  |

### 喝水页改版（7 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `waterHead` | 10090 |  |
| `waterBenefitsHtml` | 10096 |  |
| `waterSettingsHtml` | 10114 |  |
| `waterHourBuckets` | 10137 | 近 7 天喝水时刻，按 6 个时段分桶（从 events 的 at 时刻取） |
| `waterStatsHtml` | 10164 |  |
| `waterNotifyHtml` | 10209 |  |
| `viewWater` | 10260 |  |

### 运动页 2.0（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveModule` | 10273 |  |
| `moveSports` | 10276 |  |
| `moveRecords` | 10280 |  |
| `moveSportById` | 10287 |  |
| `moveTargetOf` | 10291 | 当前目标档：类型库里可能有第二档（健走/骑行/跳绳/游泳的「时长」） |
| `moveRecsOfSport` | 10297 | 某运动在某天的记录 |
| `moveProgress` | 10305 | 当天的进度：步数档看累计步数；其余档「有记录即完成」（值条数，目标1） |
| `moveSportDone` | 10317 |  |
| `movePendingRec` | 10324 | 今天还没填数据的那条打卡记录（打卡时置 pending，填完或跳过才清）。 |
| `moveIsRestOn` | 10333 | 某运动在指定日期是否「按计划休息」：只有「每周 N 天」且当天不在勾选里才成立 |
| `moveIsRest` | 10341 |  |
| `moveMet` | 10349 | 运动模块整体达标。 |
| `moveFreqText` | 10357 |  |
| `moveHead` | 10370 |  |
| `moveSportRingHtml` | 10381 |  |
| `moveSportCardHtml` | 10391 |  |
| `moveSportsHtml` | 10528 |  |
| `moveRecSummary` | 10541 | 一条记录的文字摘要（明细列表与「今日已记录」共用） |
| `moveRecHM` | 10573 | 记录的 HH:MM（用于明细与今日已记录，陛下要求「记录日志要带时间」） |
| `moveRecLogFields` | 10587 | 打卡日志里的数据行：只有每日步数有（打卡时填的步数 + 记录方式） |
| `moveRecFieldLines` | 10600 | 运动后数据（达标后补录的那些字段） |

### 运动数据统计（33 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveStatNum` | 10652 |  |
| `moveStatBounds` | 10659 | modeKey 传当前模式时，「全部」范围的起点取这个模式自己的最早记录 —— |
| `moveStatKm` | 10677 |  |
| `moveStatVolume` | 10681 |  |
| `moveStatMetricVal` | 10684 |  |
| `moveStatDayScore` | 10692 | 当天运动量（分钟）：有详细时长按时长；只有步数的天按 100 步 ≈ 1 分钟折算。 |
| `moveStatAgg` | 10696 |  |
| `moveStatBuckets` | 10764 | 趋势分桶：今日按 2 小时 / ≤31 天按日 / ≤120 天按周 / 更久按月 |
| `moveStatLineSvg` | 10803 | —— 手写图表 —— |
| `moveStatMiniSvg` | 10834 |  |
| `moveStatBarsHtml` | 10844 |  |
| `moveStatRankHtml` | 10860 |  |
| `moveStatDistHtml` | 10868 |  |
| `moveStatRingHtml` | 10876 |  |
| `moveStatKpiHtml` | 10884 |  |
| `moveStatDeltaHtml` | 10888 |  |
| `moveStatMetrics` | 10897 | 某个模式的趋势指标（第一个是默认） |
| `moveStatsHtml` | 10906 |  |
| `moveNotifyHtml` | 11326 | 页面底部的「运动明细」总表撤掉了 —— 记录改为在每张卡片里看 |
| `viewMove` | 11348 |  |
| `statsWaterPanel` | 11361 | 统计页的「喝水」块 —— 原来只有「今日 + 本周/本月达标 + 累计毫升」 |
| `statsBreathePanel` | 11430 | 统计页的「478呼吸法」块 —— 与喝水块同构：今日 + 考核三块 + 近 N 天 KPI + 每日趋势 + 算法说明 |
| `statsMovePanel` | 11456 | 统计页的「运动」块 —— 原来只有「今日 + 本周/本月达标天数 + 累计次数」 |
| `moduleStatPanel` | 11551 | 统计页：喝火 / 运动 / 478 各成一块（v172）。 |
| `quitCalPanel` | 11586 | 月历：每天抽了几支。有点一根的日子标红，点过但没抽的标 ✓，其余空白 |
| `quitTrendPanel` | 11630 | 抽烟趋势折线图：x 轴日期、y 轴每日「点一根」次数，右上角切周/月/季/年。 |
| `quitTrendSvg` | 11683 |  |
| `quitDailySmoke` | 11757 | 汇总派生值（v107） |
| `quitStartAvg` | 11760 |  |
| `quitNowAvg` | 11769 |  |
| `quitWeekAvgs` | 11775 |  |
| `quitSumCardsHtml` | 11791 |  |
| `quitSumPanel` | 11953 | 戒烟页要一整块面板。统计页并进「戒烟」块里，只取卡片那部分 |

### v282 戒烟统计改版：累计成就 / 周期对比 /（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `quitAchieve` | 11961 | 累计成就：照旧应抽（基线×总天数）减去实抽，得到少吸支数、省钱、重获生命。 |
| `quitStatRange` | 11990 | 区间统计：从 start 起 days 天（含当天）内的抽烟次数 / 买烟消费。 |
| `quitCompare` | 12007 | 周期对比：本期 vs 上期同期（同样天数）。六个维度。 |
| `quitCmpTag` | 12059 | 增减徽标：减少绿（好事），增加红，持平/无数据灰。 |
| `quitPeriodPanel` | 12070 | 周期对比面板：六档 tab + 抽烟次数 / 买烟消费两卡。 |
| `quitAchievePanel` | 12104 | 累计成就面板：4 卡 + 基线按钮 + 健康时间线折叠入口。 |
| `quitHealthTimeline` | 12152 |  |
| `quitBaselineModal` | 12169 | 基线设定弹窗：只含三项，保存到 modules.quit 的 perDay/packPrice/packSize |
| `saveQuitBaseline` | 12191 |  |
| `quitHoursStrip` | 12215 | 24 小时时段条（戒烟页速览）。统计页也有 24 根柱，那是「分析」视角、可切区间； |
| `craveClearModal` | 12237 | 按天清空抽烟记录。删的是这一天全部的 cravings（含「忍一次」） |

### v310 买烟统计（11 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `packStatWindow` | 12282 | 某一档的窗口：[起始 00:00, 现在]，以及表头文案。 |
| `packStatOf` | 12304 | 窗口内的买烟聚合。价格缺失的包不计入金额（不猜 0 元），但计入包数。 |
| `quitPackStatHtml` | 12327 | 一块买烟统计。compact 统计页用（嵌在戒烟块里，标题降到 h4 级别、不带外框）。 |
| `quitPacksPanel` | 12360 |  |
| `packModal` | 12417 |  |
| `savePackForm` | 12436 |  |
| `backfillModal` | 12475 | 补记昨天：填数量，不是一支一支地点。 |
| `saveBackfillForm` | 12499 |  |
| `packCfModal` | 12531 | 末支确认的第二档：用户想改时间才弹这个窗。 |
| `savePackCfForm` | 12545 |  |
| `algoModal` | 12565 | 考核算法说明（v81）。 |

### 清债（17 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySeed` | 12666 |  |
| `money` | 12703 |  |
| `moneyNum` | 12707 |  |
| `moneyList` | 12711 |  |
| `moneyTypeLabel` | 12715 |  |
| `moneyStrategyLabel` | 12719 |  |
| `moneyLive` | 12724 | 还在欠的债。余额 ≤ 0.01 视为还完（跟原版一致） |
| `dayDebts` | 12730 | 某天是不是还款日。debts[].due 是「每月几号」，小月按月末算 —— |
| `moneyTotals` | 12747 |  |
| `ymNow` | 12758 | 月份工具（不带时分秒，避免夏令时那种坑） |
| `ymAdd` | 12762 |  |
| `ymLabel` | 12768 |  |
| `ymShort` | 12773 | 表格 / 对比表里用短格式：手机上「2028 年 5 月」会被挤成两行 |
| `mergeById` | 12781 | 按 id 并集，**同一 id 取 u 更大的那份**。 |
| `normalizeMoney` | 12798 |  |
| `moneyOrder` | 12872 | 策略只决定顺序，金额分配逻辑三套完全一样 |
| `moneySimulate` | 12899 | 逐月模拟。规则跟原版「还清日」一致 |

### 通用子页面（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `subTabOf` | 13002 |  |
| `subTabsHtml` | 13006 |  |

### 清债页（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySubtitle` | 13025 |  |
| `moneyFmt` | 13038 | 金额显示。整数不补小数，有角分才补两位 —— |
| `moneyCurveSvg` | 13044 |  |
| `moneyOverviewView` | 13059 |  |
| `moneyDebtsView` | 13111 |  |
| `moneyDebtsSummaryHtml` | 13158 | 页底汇总（v111）。口径跟总览 hero 一致：分母是**初始总额**，不另算一套； |

### 计划（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyPlanView` | 13190 |  |
| `moneyCustomOrderHtml` | 13241 | 自定义顺序：只有选了「自定义」才显示，↑↓ 调 |
| `moneyCompareHtml` | 13257 | 三种办法并排对比：还清日 / 总利息 / 第一笔什么时候清掉 |
| `moneyTableHtml` | 13298 | 逐月还款表 |

### 预算（18 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneySpendMonth` | 13334 |  |
| `moneyCats` | 13337 |  |
| `moneySum` | 13341 |  |
| `moneyBudgetSplit` | 13346 |  |
| `moneyDailySpentThisMonth` | 13359 | 本月日常类已花。分类被删掉的流水按「日常」算—— |
| `moneyDailyLeft` | 13368 |  |
| `moneyBudgetView` | 13383 |  |
| `moneyIncomeModal` | 13501 |  |
| `saveMoneyIncome` | 13517 |  |
| `moneyCatModal` | 13534 |  |
| `saveMoneyCat` | 13558 |  |
| `moneySpendModal` | 13578 |  |
| `saveMoneySpend` | 13603 |  |
| `moneyLogView` | 13626 |  |
| `moneySnowModal` | 13657 |  |
| `saveMoneySnow` | 13675 |  |
| `moneyLogModal` | 13692 |  |
| `saveMoneyLog` | 13717 |  |

### 工具（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moneyRateWords` | 13753 | 月息几分：1 分 1% 月息，1 厘 0.1% |
| `moneyAprOf` | 13762 | 真实年化：借 cash，每月还 pay，还 n 期。 |
| `moneyRiskRows` | 13775 |  |
| `moneyToolsView` | 13823 |  |
| `moneyIntroModal` | 13930 | 清债介绍：功能 / 算法 / 用法 / 来源。 |
| `viewMoney` | 14048 |  |
| `moneyDebtModal` | 14073 |  |
| `saveMoneyDebt` | 14131 |  |
| `viewStats` | 14188 |  |
| `statsSegHtml` | 14520 | 统计页分段控件：一组按钮，当前格高亮。状态是模块级变量，见 statsHabitTab |

### 设置视图（15 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `calcBmi` | 14530 |  |
| `bmiCategory` | 14537 |  |
| `weightRecords` | 14546 |  |
| `weightForDate` | 14554 |  |
| `weightInRange` | 14559 |  |
| `weightRangeSwitchHtml` | 14565 |  |
| `weightLineChart` | 14572 | 历史体重折线图：等比缩放的 SVG，含健康区间背景带 |
| `weightBandText` | 14656 |  |
| `weightSummaryHtml` | 14665 |  |
| `weightFatPanel` | 14692 | 体脂（v114）：只做记录和趋势，**不给参考范围** —— 不同体脂秤的算法差异很大 |
| `weightFatSpark` | 14729 |  |
| `weightStatsPanel` | 14753 |  |
| `habitSortHtml` | 14795 |  |
| `habitManageRows` | 14804 |  |
| `archivedHabitRows` | 14864 |  |

### 用药页面：进行中 / 未开始 / 暂停 / 已停用（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `medPhaseOf` | 14884 |  |
| `medMealRank` | 14894 |  |
| `medSortFn` | 14898 |  |
| `medShortName` | 14908 |  |
| `medRowHtml` | 14916 | 一行一种药：主信息＝每天几次 / 每次几颗 / 餐前餐后多久（重点），次要信息＝用途厂商疗程 |
| `viewMeds` | 14996 |  |

### 小习惯 2.0 · 节奏（2 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedOf` | 15089 |  |
| `isPeriodic` | 15130 | 弹性配额型：不进 dayStats，单列「本周节奏」 |

### 通知计划（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `sanitizeNotifyPlan` | 15138 |  |
| `notifyPlanOf` | 15168 | 归一化读取：按节奏回落默认（无配置也能排程）。 |
| `schedDaysText` | 15195 | 「周一/三/五」这种展示文案：按展示序（周一在前）排，不是真实周序 |
| `schedWdOrder` | 15205 | 每周固定几天的「基准日」与「跟随」判定。 |
| `schedWdSame` | 15209 |  |
| `schedWdTagRefresh` | 15214 | 只重画某天的「基准 / 跟随 / 恢复跟随」标记——重建整个 innerHTML 会在输入时丢焦点 |
| `schedSyncBarHtml` | 15233 | 「一键全部跟随基准日」的条。渲染与局部刷新共用一套 HTML |
| `schedSyncBarRefresh` | 15250 |  |
| `schedDueRaw` | 15262 | 这一天「有没有被要求」——纯函数，不看是否已达成。 |
| `weekDone` | 15274 | 本周（周一起）已有几天做了——按日粒度，不递归 |
| `metPeriod` | 15286 | 本周期达成情况；非周期型返回 null |
| `intervalRoundStart` | 15296 | interval（每 N 天）：以 anchor 为原点分轮，轮内做一次即本轮完成。 |
| `intervalDone` | 15305 |  |
| `habitDueOn` | 15319 | 应打卡 sched 说了算。notifyFreq 从这里彻底退出，只管提醒。 |
| `habitMonthRow` | 15338 | 某个习惯在 [1 号, upto 号] 区间里的达标与应打卡天数 |
| `habitMonthOverview` | 15351 | 整块汇总。没有需要打卡的习惯时返回空串，页面不留一块空板。 |
| `viewHabits` | 15430 |  |
| `viewWeight` | 15448 |  |
| `essayAll` | 15539 |  |
| `essayList` | 15545 |  |
| `essayExcerpt` | 15550 |  |

### 随笔正文的轻量 Markdown 渲染（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdSafeUrl` | 15571 | 链接地址只放行 http / https / mailto； |
| `mdInline` | 15579 | 行内语法：反斜杠转义 → 行内代码 → 删除线 → 粗体 → 斜体 → 链接。 |
| `mdCells` | 15608 | 表格：| 单元格 | 单元格 | 的内容行拆成数组 |
| `mdTableSep` | 15614 |  |
| `mdList` | 15619 | 列表建树：主列表 + 缩进挂到上一项的子列表（缩进 2 空格或 1 个 Tab 算一级） |
| `mdRender` | 15655 | 块级语法：围栏代码块、水平线、标题、表格、列表（含任务项与嵌套）、引用、段落。 |
| `mdInlineAll` | 15757 | 卡片摘要：全部压成行内（列表变「·」、表格变「a · b」、代码块变行内码） |
| `mdClip` | 15796 | 摘要截断：尽量切在换行处，并把被切断的行内标记补齐 |
| `essayPreviewHtml` | 15809 |  |
| `viewEssays` | 15814 |  |
| `morePagesSheet` | 15860 | 手机端「更多」抽屉：一次列出所有页面，不必再进设置往下找。 |
| `viewMore` | 15897 |  |
| `installTipHtml` | 15920 | 今日页顶部的安装提示：只在没装、没被关掉时出现，点 × 之后永久不打扰 |

### 日历订阅（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsStateText` | 15940 |  |
| `icsLoad` | 15945 |  |
| `icsReset` | 15959 |  |
| `icsCopy` | 15983 |  |

### 手机推送（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `pushStateText` | 16010 |  |
| `pushLoad` | 16016 |  |
| `pushHookInput` | 16039 |  |
| `pushSave` | 16048 | useInputtrue 才读输入框；否则一律用已保存的地址。 |
| `pushTest` | 16074 |  |
| `pushBoxHtml` | 16092 |  |

### 邮件提醒（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardChannels` | 16186 |  |
| `saveModuleNotifyChannels` | 16195 | 模块页只提交自己那一个板块；后端按已存值合并，其他板块不受影响。 |
| `notifyMoveInstance` | 16205 | 运动实例的通知设置（真源：boards.move.instances） |
| `saveMoveInstance` | 16212 | 运动弹窗保存实例设置：只提交这一个运动，其他实例不受影响 |

### v266 · 通知渠道三道门（22 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyChannelState` | 16236 | ① 渠道配置检测（同步版：只看已经加载好的配置） |
| `notifyChannelReady` | 16262 | ① 异步版：先把配置拉下来再判（第一次用时） |
| `notifyBoardGate` | 16269 | ②③ 板块层：板块启用 + 该渠道在板块里开着 |
| `notifyGateToast` | 16290 | 拦下时的提示：带「去开启」按钮（target 为空 站内没法解决，不给按钮） |
| `notifyChannelBoardOf` | 16296 | 这枚勾选属于哪个板块（五个条目弹窗 + 三个模块页共用） |
| `notifyUncheck` | 16311 | 取消勾选：派发一次 change，让习惯弹窗的 schedDraft 跟着更新 |
| `notifyChanWarnNote` | 16349 |  |
| `notifyGuardChannelsIn` | 16368 |  |
| `notifyWatchChannelGuards` | 16410 |  |
| `notifyItemsUsingChannel` | 16429 | 今日排程里有多少条会走这个渠道（关渠道前的提示用） |
| `mailField` | 16451 |  |
| `mailStateText` | 16456 |  |
| `mailLoad` | 16463 |  |
| `mailValues` | 16481 |  |
| `mailCheck` | 16493 |  |
| `mailSave` | 16506 |  |
| `mailTest` | 16523 |  |
| `siteMailLoad` | 16555 |  |
| `siteMailPanelHtml` | 16569 |  |
| `siteMailSave` | 16621 |  |
| `siteMailTest` | 16644 |  |
| `mailPanelHtml` | 16655 |  |

### 提醒设置面板（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `remindStatusText` | 16727 |  |
| `installBoxHtml` | 16735 |  |
| `remindPanelHtml` | 16752 |  |

### 配置页：自定义通知（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dataPanelHtml` | 16796 | 数据管理：从设置页原样搬过来，只是换了个地方住 |
| `noticePast` | 16816 | 单次通知「日期 + 时刻」已经过去 不会再发了。 |
| `noticeWhenText` | 16826 |  |
| `noticePanelHtml` | 16845 |  |
| `viewModules` | 16878 | 功能模块页（预览版）—— 开关状态存本机 localStorage，停用的隐藏/过滤逻辑下一版接入 |
| `viewConfig` | 16914 |  |

### 通知路由（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyBoardName` | 16956 |  |
| `notifyRouteLoad` | 16962 |  |
| `notifyHistoryLoad` | 17002 |  |
| `renderNotifyHistory` | 17017 | 只重绘历史面板（筛选切换时不整页 render） |
| `notifyHistoryRowsHtml` | 17031 |  |
| `notifyHistoryHtml` | 17090 |  |
| `notifyRoutePanel` | 17118 |  |
| `notifyRouteGlobalHtml` | 17123 |  |
| `notifyBoardOn` | 17152 |  |
| `notifyChannelAllOn` | 17159 | 该渠道是否在所有板块都开着（渠道一键总开关的状态；全开才 ON） |
| `notifyRouteBoardsHtml` | 17169 |  |
| `notifyRouteTplUserBodyHtml` | 17230 | 用户提醒文案模板的正文部分（分类切换在 notifyRouteTplHtml 里） |
| `notifyRouteTplHtml` | 17307 |  |
| `notifyTplVars` | 17336 |  |
| `notifyTplApply` | 17398 |  |
| `notifyColorHex` | 17405 | 主题色：接受 #RRGGBB 或旧关键字，返回 hex（与后端 lb_mail_color 同口径） |
| `notifyLogoHtml` | 17413 |  |
| `notifyMailCardHtml` | 17428 | 与后端 lb_notify_mail_card 同款（内联样式）；两边改一处必须同步另一处 |
| `notifyTplPreview` | 17450 |  |
| `notifyInQuietNow` | 17486 |  |
| `notifyRowChannels` | 17501 | 这条提醒实际会走哪些渠道。 |
| `notifyRowState` | 17515 |  |
| `notifyLocalKind` | 17564 | 浏览器本地提醒没有 kind，靠 key 与文案反推——只用于类目展示与板块判定 |
| `notifyPlanRows` | 17576 |  |
| `notifyPlanFiltered` | 17630 |  |
| `notifyPriClass` | 17653 |  |
| `notifyCardChanRow` | 17658 | 数据列表卡片的「渠道行」——这条提醒会走哪些渠道，勾的亮、没勾的灰虚 |
| `notifyPlanCardsHtml` | 17679 |  |
| `renderNotifyPlanList` | 17717 | 只重绘网格与统计，不整页 render（否则下拉会丢焦点） |

### v268 站点邮件模板（16 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `siteTplVarsFor` | 17743 |  |
| `siteTplHtmlBody` | 17751 | 站点模板正文 → HTML（与后端 lb_site_mail_tpl_html_body 同口径：文本转义、重置链接可点） |
| `notifySiteTplHtml` | 17775 |  |
| `notifySiteTplPreviewHtml` | 17826 | 站点邮件预览（标题/正文用假值替换；HTML 卡片同步） |
| `notifySiteTplSync` | 17841 | 实时刷新预览 + 把编辑内容同步进状态（切场景时不丢） |
| `notifySiteTplSave` | 17858 |  |
| `notifySiteTplReset` | 17879 |  |
| `notifySiteTplTest` | 17890 |  |
| `notifyRoutePlanHtml` | 17903 |  |
| `viewNotifyRoute` | 17945 |  |
| `notifyRouteSaveCore` | 17974 | 保存核心。silenttrue 时静默（自动保存用，不弹「已保存」），false 弹提示 |
| `notifyRouteSave` | 18004 |  |
| `notifyTplSave` | 18009 |  |
| `notifyTplReset` | 18034 |  |
| `notifyTplResetAll` | 18048 |  |
| `notifyRouteRefreshPlan` | 18078 |  |

### 通知表单（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `noticeModal` | 18091 |  |
| `saveNoticeForm` | 18155 |  |
| `noticeSendNow` | 18188 | 单次的过期了可以直接再发一遍，不用改日期再等 |
| `navOrderHtml` | 18204 | 设置页的「导航顺序」：只给组内 ↑↓。 |
| `mountNavDrag` | 18248 | 设置页「导航顺序」：每次渲染后给每个组的 .dr list 挂拖拽排序。 |
| `viewSettings` | 18269 |  |
| `normalizeNavOrder` | 18381 | 导航顺序的清洗：只留字符串 + 去重。 |
| `orderedNav` | 18397 |  |
| `siteFooter` | 18417 |  |
| `lpPageCard` | 18448 |  |
| `lpNoteCard` | 18456 |  |
| `landingHtml` | 18461 |  |
| `bootSkelHtml` | 18567 | 骨架屏 HTML：骨架区（<main> 里）与这里的写法要一致，改一处记得改另一处 |

### 拖拽换位排序（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dragReorder` | 18593 |  |
| `updateShell` | 18896 | 侧栏壳的顶栏同步（标题 / 账号 / 提醒角标 / 折叠态） |
| `render` | 18950 |  |
| `bindView` | 19057 |  |
| `bindBoardContext` | 19105 |  |

### 拖拽（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `clearDropMarks` | 19124 |  |
| `cnDate` | 19128 |  |
| `archiveTask` | 19140 |  |
| `unarchiveTask` | 19150 |  |
| `archiveModal` | 19161 |  |
| `taskArchViewModal` | 19197 | 归档任务的只读详情（v108）。归档行里已经有完成时间/优先级/标签/截止 |
| `dragAutoScroll` | 19236 | 列内可滚动之后，原生 HTML5 拖拽不会自己滚到可视区外—— |
| `bindBoard` | 19249 |  |
| `reorderTask` | 19342 |  |

### 弹窗（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `stopBreathing` | 19378 |  |
| `openBreathingModal` | 19383 |  |
| `breathingStart` | 19405 |  |
| `modalInputSnapshot` | 19487 | 点遮罩关闭的输入快照 / 脏检测。 |
| `modalInputsDirty` | 19497 |  |
| `openModal` | 19508 |  |
| `closeModal` | 19542 |  |
| `bindTaskForm` | 19569 |  |
| `bindHabitForm` | 19597 |  |

### 子任务（5 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskSubs` | 19659 |  |
| `taskSubsHtml` | 19664 |  |
| `taskFoldOpen` | 19676 | 折叠区里有内容就默认展开，否则用户会以为没设过。 |
| `taskSubCount` | 19682 |  |
| `bindTaskSubs` | 19694 |  |

### 待办抽屉（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskModal` | 19756 |  |
| `prioBadgeCls` | 19762 |  |
| `taskDateLabel` | 19766 |  |

### 待办评论与动态（21 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `taskLogAtMs` | 19780 | let detailTaskId ''; 当前详情抽屉任务 id（异步日志回填用） |
| `taskLogTimeLabel` | 19785 |  |
| `taskLogText` | 19791 |  |
| `taskLogItemHtml` | 19803 |  |
| `taskCommentHtml` | 19808 |  |
| `taskTimelineHtml` | 19822 |  |
| `taskTimelineCount` | 19834 |  |
| `refreshTaskTimeline` | 19837 |  |
| `addTaskComment` | 19848 |  |
| `bindTaskTimeline` | 19865 |  |
| `taskLogAdd` | 19913 | 写一条日志（fire and forget；未登录 / 表未迁移都静默跳过） |
| `taskLogLoad` | 19921 |  |
| `renderTaskDetail` | 19932 |  |
| `bindTaskDetail` | 20016 |  |
| `taskFormSig` | 20051 |  |
| `isTaskDirty` | 20076 |  |
| `tryTaskClose` | 20090 |  |
| `dtpRangeLabel` | 20108 | 时间范围字段（v287）：一个按钮显示「起 → 止」，点击开范围面板 |
| `dtpRangeFieldHtml` | 20126 |  |
| `dtpRangeRefresh` | 20135 | 把四个隐藏字段的现值同步回范围按钮的文案 |
| `renderTaskEdit` | 20145 | 编辑态表单（原 taskModal 主体）：新建态 / 详情底栏「编辑」/ ✎ 铅笔都会到这里 |

### 抽屉内部绑定：dtp / 预览 / 快选后同步截止时（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindTaskDrawer` | 20245 |  |

### 日期范围选择器（20 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `dtpSlots` | 20287 |  |
| `dtpNextHalf` | 20304 | 自动填充：严格晚于此刻的下一个半小时整点（16:10 → 16:30、16:31 → 17:00） |
| `dtpOneDay` | 20312 |  |
| `dtpPanelDateText` | 20317 |  |
| `dtpTimeVal` | 20329 |  |
| `dtpSetTimeVal` | 20330 |  |
| `dtpIsCross` | 20331 |  |
| `dtpSyncEndTime` | 20333 | 跨天：止时间未设时沿用起的时间 |
| `ensureDtpEl` | 20338 |  |
| `bindDtpEl` | 20368 |  |
| `dtpPickDay` | 20437 | 点日期：范围两次定起止；逆序直接拦下；单日只写当前端点 |
| `dtpConfirm` | 20459 |  |
| `renderDtpTimeList` | 20476 |  |
| `openDtpTl` | 20503 |  |
| `closeDtpTl` | 20511 |  |
| `dtpApplyTimeInput` | 20518 |  |
| `dtpStepTime` | 20536 |  |
| `renderTaskDtp` | 20546 |  |
| `openTaskDtp` | 20598 |  |
| `closeTaskDtp` | 20629 |  |

### 删除确认气泡（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensurePopEl` | 20655 | let popOpenedAt 0 |
| `confirmPopOpen` | 20676 |  |
| `openConfirmPop` | 20681 | 气泡支持每场景文案（删除类统一走气泡 + 可撤销通知） |

### 习惯周条 · 日结气泡（9 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `ensureDayTipEl` | 20720 |  |
| `dayTipNextDue` | 20733 | 这一天之后的下一次应打卡日（「无需打卡」时给个去处，别让人以为欠账） |
| `dayTipHtml` | 20742 |  |
| `dayTipQuitHtml` | 20823 | 戒烟月历的当天明细（v259）：抽了几支、忍了几次、当天有没有买烟。 |
| `openDayTip` | 20876 |  |
| `closeDayTip` | 20903 |  |
| `dayTipOpen` | 20910 |  |
| `scheduleDayTipHide` | 20914 |  |
| `closeConfirmPop` | 20937 |  |

### 通用「删除 + 撤销」通知（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `notifyUndoable` | 20946 |  |
| `undoReinsert` | 20954 | 按原位置重插一条；有 id 的做幂等判重，连点撤销不会重复插 |
| `deleteTaskWithUndo` | 20962 | 删除 + 撤销：抽屉与看板卡片共用一套（陛下定的 5s 撤销窗口）。 |

### 小习惯 2.0：表单里的节奏草稿（10 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `schedRender` | 20990 |  |
| `initSchedForm` | 21289 | 弹窗渲染后调用：把 h.sched 拷进草稿并画上选中态。 |
| `habitModal` | 21335 |  |
| `medFormModal` | 21423 |  |
| `bindMedForm` | 21545 |  |
| `profileModal` | 21611 |  |
| `saveBodyProfileForm` | 21631 |  |
| `weightModal` | 21666 |  |
| `bindWeightForm` | 21701 |  |
| `saveWeightForm` | 21725 |  |

### Markdown 工具条（6 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `mdToolbarHtml` | 21769 |  |
| `mdApply` | 21784 | 行级标记：取光标所在整行（跨行逐行），已带同款标记则取消 |
| `essayViewModal` | 21824 | 随笔全文弹窗：只读，正文按 Markdown 渲染。 |
| `essayModal` | 21843 |  |
| `saveEssayForm` | 21869 |  |
| `helpModal` | 21907 |  |

### 动作（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `currentHabit` | 21930 |  |
| `saveTaskForm` | 21934 |  |
| `saveHabitForm` | 22047 |  |

### 健康模块设置表单（3 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moduleModal` | 22204 |  |
| `bindModuleForm` | 22261 |  |
| `saveModuleForm` | 22287 |  |

### 喝水页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `bindMovePage` | 22360 |  |
| `bindWaterPage` | 22374 |  |
| `saveWaterSettings` | 22450 |  |
| `saveWaterNotify` | 22467 |  |

### 478 呼吸法页改版（4 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `syncBreatheTimes` | 22507 | 组数一变，提醒区的时间框数量跟着变（已填的值保留，新增的补不重复的默认点）。 |
| `bindBreathePage` | 22521 |  |
| `saveBreatheSettings` | 22559 |  |
| `saveBreatheNotify` | 22592 |  |

### 运动 2.0（29 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `moveLoadChanCfg` | 22639 |  |
| `moveChanState` | 22672 | 单个渠道的能力状态：{ ok, pending?, reason } |
| `moveSportModal` | 22702 | 渠道提示的渲染放在弹窗里（要读 chanSel 闭包），这里只留能力判断 |
| `bindMoveSportForm` | 22741 | 弹窗里的所有选择都先存在闭包里，提交时由 _moveState() 一次性取出。 |
| `saveMoveSportForm` | 23054 |  |
| `moveSkippedRecs` | 23140 | 跳过了记录数据的那些次（最近 7 天内的都算数，等着用户补填） |
| `moveStalePendings` | 23152 | 跨天的待填记录（今天的 pending 由主按钮「记录数据」管，不重复提示）。 |
| `moveUnfinishedRecs` | 23164 | 补数据列表 跳过的 + 待填的（pending），近 30 天。 |
| `moveRecDayIndexOf` | 23175 | 这条记录是「当天第几次」（补数据列表跨天，序号要按各自那天算） |
| `moveRecListModal` | 23183 | 补数据列表 / 今日任务记录，两个弹窗共用一套行渲染 |
| `moveRecordModal` | 23313 |  |
| `moveDataFields` | 23537 | 这个运动「运动后数据」要填的字段清单。 |
| `moveFieldsFilled` | 23544 | 这条记录在指定字段里有没有填上有效数据（0 与空串都算没填） |
| `markMovePending` | 23556 | 给某条记录打上「待填运动后数据」的标记 |
| `saveMoveRecordForm` | 23571 |  |
| `saveMoveNotify` | 23698 |  |
| `movePushFixed` | 23713 | 每日步数「每次记录固定步数」：点一下直接累加，不弹输入框（v176 陛下指出过） |
| `moveDoSport` | 23742 |  |
| `moveSkipConfirm` | 23774 | 跳过记录这次的详细数据 —— 仍算完成，但统计里看不到时长/距离等，先讲清楚再跳 |
| `moveSkipRec` | 23790 |  |
| `moveUndoSport` | 23810 | 撤销：删当天这条运动的最后一条记录（多次记录时逐条退，不会一次清空整天） |
| `moveDelSport` | 23831 |  |
| `moveEditRecord` | 23865 |  |
| `moveDelRecord` | 23871 | 删一条记录。keepOpentrue 时留在「补数据」弹窗里，重新打开它让列表刷新 |
| `saveMedForm` | 23915 |  |
| `repairBackup` | 24039 |  |
| `handleImport` | 24217 | 从「导出备份 JSON」还原数据，让备份链条闭环。 |
| `csvCell` | 24289 |  |
| `download` | 24295 |  |

### 日历导出（13 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `icsEsc` | 24336 |  |
| `icsFold` | 24346 | RFC 5545 折行：每行不超过 75 字节，续行以单个空格开头。 |
| `icsUtc` | 24360 |  |
| `icsLocal` | 24368 | 本地时间字段，配合 DTSTART;TZID 使用。 |
| `icsAddDays` | 24375 | 按天推进但保留时分。全局 addDays() 只保留年月日 |
| `icsUtcCst` | 24381 | 把一个「北京时间的某天某时」换算成 UTC，供 RRULE 的 UNTIL 使用。 |
| `icsEvent` | 24387 |  |
| `buildICS` | 24410 |  |
| `quickAddModal` | 24745 | 移动端悬浮「+」：一处进入所有新建动作 |
| `refreshMedSheet` | 24768 |  |
| `nextRepeatDate` | 24778 |  |
| `completeRecurringTask` | 24790 |  |
| `uncompleteRecurringTask` | 24824 |  |

### 事件绑定（1 个）

| 函数 | 行号 | 职责 |
| --- | --- | --- |
| `goView` | 26706 | 统一跳页入口：底部 tab、抽屉、通知点击都走这里 |


---

## data-act 全量

> 主文件只用统计；需要具体键时才来这里查。

| data-act | 行号 | ACTIONS 有 handler |
| --- | --- | --- |
| `admin-manage` | 3094 | 是 |
| `admin-panel` | 1954 | 是 |
| `admin-user-close` | 3155 | 是 |
| `admin-user-email` | 3194 | 是 |
| `admin-user-name-save` | 3181 | 是 |
| `admin-user-password` | 3188 | 是 |
| `admin-user-status` | 3174 | 是 |
| `algo-open` | 14448 | 是 |
| `app-install` | 15929 | 是 |
| `archive-clear` | 19188 | 是 |
| `archive-open` | 8531 | 是 |
| `board-filter-clear` | 8540 | 是 |
| `board-filter-day` | 8254 | 是 |
| `board-focus` | 8279 | 是 |
| `board-quick` | 8495 | 是 |
| `board-tag` | 8498 | 是 |
| `breathe-goto` | 11440 | 是 |
| `breathing-start` | 7475 | 是 |
| `cal-mode` | 8958 | 是 |
| `cal-today` | 9375 | 是 |
| `card-move` | 8066 | 是 |
| `card-sort` | 8170 | 是 |
| `card-sort-reset` | 8169 | 是 |
| `cd-del` | 9003 | 是 |
| `cd-edit` | 9001 | 是 |
| `cd-new` | 9010 | 是 |
| `cd-past-more` | 9028 | 是 |
| `cd-rd` | 9046 | 是 |
| `cd-toggle` | 8999 | 是 |
| `clear-done` | 8530 | 是 |
| `close-modal` | 2615 | 是 |
| `cloud-account` | 63 | 是 |
| `cloud-change-password` | 3007 | 是 |
| `cloud-login` | 1966 | 是 |
| `cloud-logout` | 1955 | 是 |
| `cloud-register` | 1967 | 是 |
| `cloud-retry` | 1968 | 是 |
| `cloud-sync` | 109 | 是 |
| `cmd-run` | 5157 | 是 |
| `crave-backfill` | 7002 | 是 |
| `crave-clear` | 9836 | 是 |
| `crave-clear-day` | 12256 | 是 |
| `crave-del` | 6900 | 是 |
| `crave-resist` | 6724 | 是 |
| `crave-set-s` | 6888 | 是 |
| `crave-set-tag` | 6883 | 是 |
| `crave-smoke` | 6722 | 是 |
| `crave-tag` | 6737 | 是 |
| `crave-undo` | 6742 | 是 |
| `date-shift` | 8142 | 是 |
| `date-today` | 8135 | 是 |
| `day-tip` | 4660 | 是 |
| `day-tip-go` | 20816 | 是 |
| `essay-del` | 15834 | 是 |
| `essay-edit` | 15833 | 是 |
| `essay-md-toggle` | 21862 | 是 |
| `essay-new` | 15848 | 是 |
| `essay-tag-filter` | 15824 | 是 |
| `essay-view` | 15826 | 是 |
| `export-csv` | 16805 | 是 |
| `export-json` | 16803 | 是 |
| `forgot-password` | 2613 | 是 |
| `habit-archive` | 14857 | 是 |
| `habit-dec` | 6644 | 是 |
| `habit-del` | 14858 | 是 |
| `habit-edit` | 14855 | 是 |
| `habit-inc` | 6647 | 是 |
| `habit-new` | 15435 | 是 |
| `habit-no` | 6663 | 是 |
| `habit-ok` | 6666 | 是 |
| `habit-restore` | 14870 | 是 |
| `habit-set` | 6637 | 是 |
| `habit-sort` | 14799 | 是 |
| `help` | 78 | 是 |
| `history-open` | 3469 | 是 |
| `history-preview` | 3434 | 是 |
| `history-restore` | 3435 | 是 |
| `ics-copy` | 16777 | 是 |
| `ics-export` | 16779 | 是 |
| `ics-reset` | 16778 | 是 |
| `import-json` | 113 | 是 |
| `install-skip` | 15930 | 是 |
| `mail-cancel` | 16714 | 是 |
| `mail-off` | 16715 | 是 |
| `mail-save` | 16713 | 是 |
| `mail-test` | 16530 | 是 |
| `md-ins` | 21779 | 是 |
| `med-card-next` | 7711 | 是 |
| `med-card-pick` | 7698 | 是 |
| `med-card-prev` | 7703 | 是 |
| `med-del` | 14990 | 是 |
| `med-edit` | 14986 | 是 |
| `med-new` | 7646 | 是 |
| `med-next` | 7635 | 是 |
| `med-open` | 7639 | 是 |
| `med-prn` | 7821 | 是 |
| `med-prn-undo` | 7822 | 是 |
| `med-toggle` | 14987 | 是 |
| `module-edit` | 9835 | 是 |
| `module-toggle` | 16897 | 是 |
| `money-cat-del` | 13458 | 是 |
| `money-cat-new` | 14062 | 是 |
| `money-debt-del` | 13142 | 是 |
| `money-debt-edit` | 13141 | 是 |
| `money-debt-new` | 13064 | 是 |
| `money-extra-save` | 13213 | 是 |
| `money-income-del` | 13441 | 是 |
| `money-income-new` | 14061 | 是 |
| `money-intro` | 14060 | 是 |
| `money-loan-calc` | 13874 | 是 |
| `money-log-new` | 13633 | 是 |
| `money-log-undo` | 13647 | 是 |
| `money-notify-day` | 13909 | 是 |
| `money-notify-save` | 13915 | 是 |
| `money-notify-toggle` | 13903 | 是 |
| `money-order-move` | 13246 | 是 |
| `money-plan-toggle` | 13314 | 是 |
| `money-rate-calc` | 13833 | 是 |
| `money-snow-del` | 13231 | 是 |
| `money-snow-new` | 13235 | 是 |
| `money-spend-del` | 13489 | 是 |
| `money-spend-new` | 14063 | 是 |
| `money-spend-ym` | 13479 | 是 |
| `money-strategy` | 13201 | 是 |
| `month-shift` | 9372 | 是 |
| `month-summary` | 9587 | 是 |
| `more-go` | 15871 | 是 |
| `more-open` | 19038 | 是 |
| `move-add-rec` | 10375 | 是 |
| `move-del` | 10523 | 是 |
| `move-do` | 10482 | 是 |
| `move-edit` | 10522 | 是 |
| `move-fill` | 10476 | 是 |
| `move-goto` | 7360 | 是 |
| `move-log` | 10521 | 是 |
| `move-new` | 10376 | 是 |
| `move-rec` | 10499 | 是 |
| `move-skip` | 23482 | 是 |
| `move-skip-ok` | 23785 | 是 |
| `move-stat-metric` | 11030 | 是 |
| `move-stat-mode` | 10935 | 是 |
| `move-stat-range` | 10952 | 是 |
| `move-undo` | 10478 | 是 |
| `nav-reset` | 18241 | 是 |
| `notice-del` | 16859 | 是 |
| `notice-edit` | 16858 | 是 |
| `notice-new` | 16864 | 是 |
| `notice-send` | 16855 | 是 |
| `notice-toggle` | 16856 | 是 |
| `notice-wk` | 18098 | 是 |
| `notify-board-ch` | 17177 | 是 |
| `notify-board-toggle` | 17189 | 是 |
| `notify-channel-master` | 17214 | 是 |
| `notify-global-toggle` | 17137 | 是 |
| `notify-hist-refresh` | 17113 | 是 |
| `notify-item` | 6065 | 是 |
| `notify-more` | 6127 | 是 |
| `notify-off` | 16764 | 是 |
| `notify-on` | 16765 | 是 |
| `notify-plan-clear` | 17939 | 是 |
| `notify-plan-item` | 17698 | 是 |
| `notify-plan-refresh` | 17940 | 是 |
| `notify-quiet-toggle` | 17204 | 是 |
| `notify-readall` | 6122 | 是 |
| `notify-site-mailmode` | 17805 | 是 |
| `notify-site-reset` | 17816 | 是 |
| `notify-site-save` | 17814 | 是 |
| `notify-site-scene` | 17788 | 是 |
| `notify-site-test` | 17815 | 是 |
| `notify-site-var` | 17800 | 是 |
| `notify-tpl-insert` | 17283 | 是 |
| `notify-tpl-mailmode` | 17289 | 是 |
| `notify-tpl-reset` | 17299 | 是 |
| `notify-tpl-reset-all` | 17300 | 是 |
| `notify-tpl-save` | 17298 | 是 |
| `notify-tpl-scene` | 17240 | 是 |
| `notify-tpl-tab` | 17321 | 是 |
| `pack-cf-edit` | 7011 | 是 |
| `pack-cf-ok` | 7010 | 是 |
| `pack-del` | 12396 | 是 |
| `pack-edit` | 12395 | 是 |
| `pack-fold` | 12404 | 是 |
| `pack-more` | 12409 | 是 |
| `pack-new` | 9837 | 是 |
| `pack-open` | 3907 | 是 |
| `pack-stat-dim` | 12332 | 是 |
| `pick-day` | 9338 | 是 |
| `pick-week-day` | 7880 | 是 |
| `print-summary` | 9803 | 是 |
| `profile-edit` | 15462 | 是 |
| `profile-save` | 2993 | 是 |
| `push-cancel` | 16128 | 是 |
| `push-edit` | 16129 | 是 |
| `push-off` | 16131 | 是 |
| `push-refresh` | 16132 | 是 |
| `push-save` | 16127 | 是 |
| `push-test` | 16130 | 是 |
| `quick-add` | 60 | 是 |
| `quit-add` | 6757 | 是 |
| `quit-baseline` | 12131 | 是 |
| `quit-compare-dim` | 12076 | 是 |
| `quit-day-tip` | 11604 | 是 |
| `quit-dec` | 6767 | 是 |
| `quit-mark` | 6773 | 是 |
| `quit-month-shift` | 11613 | 是 |
| `quit-month-today` | 11616 | 是 |
| `quit-tl-toggle` | 12134 | 是 |
| `quit-trend-range` | 11668 | 是 |
| `reg-send-code` | 2756 | 是 |
| `remind-dismiss` | 6164 | 是 |
| `remind-go` | 6163 | 是 |
| `reset` | 16806 | 是 |
| `search-open` | 59 | 是 |
| `search-pick` | 5185 | 是 |
| `set-breathe-range` | 10025 | 是 |
| `set-layout` | 18276 | 是 |
| `set-mode` | 18304 | 是 |
| `set-mood` | 8121 | 是 |
| `set-stats-range` | 14452 | 是 |
| `set-weight-range` | 14567 | 是 |
| `shell-remind` | 61 | 是 |
| `shell-side` | 53 | 是 |
| `site-mail-save` | 16614 | 是 |
| `site-mail-test` | 16615 | 是 |
| `stats-log-toggle` | 14412 | 是 |
| `stats-quit-fold` | 14506 | 是 |
| `stats-weight-range` | 14763 | 是 |
| `stock-check` | 15061 | 是 |
| `stock-check-save` | 4278 | 是 |
| `subtab` | 13009 | 是 |
| `sync-dismiss` | 2036 | 是 |
| `task-arch-view` | 19174 | 是 |
| `task-archive` | 8325 | 是 |
| `task-archive-del` | 19176 | 是 |
| `task-cancel` | 20231 | 是 |
| `task-del` | 8389 | 是 |
| `task-done-toggle` | 20006 | 是 |
| `task-edit` | 7854 | 是 |
| `task-md-toggle` | 20173 | 是 |
| `task-move` | 8385 | 是 |
| `task-new` | 8513 | 是 |
| `task-range` | 8451 | 是 |
| `task-restore` | 8387 | 是 |
| `task-toggle` | 7845 | 是 |
| `task-unarchive` | 19175 | 是 |
| `theme` | 62 | 是 |
| `today-collapse` | 8101 | 是 |
| `today-expand` | 8102 | 是 |
| `water-goto` | 11397 | 是 |
| `week-shift` | 9233 | 是 |
| `week-today` | 9236 | 是 |
| `weight-del` | 15490 | 是 |
| `weight-edit` | 15489 | 是 |
| `weight-new` | 15496 | 是 |
| `wk-open` | 9189 | 是 |
