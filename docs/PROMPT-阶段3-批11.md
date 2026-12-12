# 阶段 3 · 批 11 提示词 · 通知域（notify.js，**最后一批**）

> **基线**：`index.html` **15,810 行** / `core.js` 639 / `?v=329` **17 处** / `APP_VERSION` v329。
> 产品文件最后改动 `abd3fc1`。全量基线：120 / 118 / 0 / 2 / 0 / 1711.0s。

---

## 一、任务

把「通知域」搬进 **`assets/ui/notify.js`**。**可搬数由你的闭包算**（候选来自区间全量清单，**不许按名字前缀筛**——第 22 条坑）。

**本批两个特殊点，比其他批更保守**：

1. **`notify`(5,807) 极可能留 L0** —— 全仓 **182 处**调用（通知中心、日志、未读、各域触发点）。它必须在 L0/L3 侧，`notify.js` 通过 `FN_KEYS` 注入。
2. **通知路由是「禁止绕过」的单一真源**（kind+source → 11 板块 × 3 渠道 + 免打扰 + 模板 + 总闸）。搬的是实现，**不是入口**；`viewNotifyRoute`(10,516–11,630) 是 **1,115 行**的巨型视图函数，落地后必须 `node --check` 并单独冒烟。任何「新功能直接发通知」的路径都不许因搬移而出现。

**要做**：搬通知中心 / 日志 / 渠道 / 路由矩阵 / 板块分发，进 `notify.js`；版本 **v330**（`?v=330` **18 处** + `APP_VERSION` + SW `VER='330'` + `CACHE` 派生 = **21 点**）；SW `ASSETS` +1；锚点语料 +1（已授权）。

**不做**：不搬 `notify`(5,807) 主函数、`notifyUndoable`(若被全站调)、3 类配置读取（`siteMail*`/`ics*`/`push*` 若非通知域）；不改 UI、不动 `render()`/`ACTIONS`；不修 known-red；不部署。

**估时**：3–4h ｜ 验收 1.5h。**交付 3+4 合并为一步**（批 10 教训：包装+init+script 必须一次落地，否则中间态白屏）。

---

## 二、必读

1. `docs/PLAN-阶段3-按模块拆.md` §3、§9.2。
2. `docs/PROMPT-阶段3-批10.md` §四/§五（闭包、双向 `let`、注入改写对齐）。
3. `HANDBOOK` §6 **22 条坑**——第 18/19/21/22 条与本批直接相关。

---

## 三、自检

```bash
git status --porcelain -uno      # 空
wc -l index.html                 # 15810
grep -c "?v=329" index.html      # 17
grep -n "APP_VERSION = 'v329'"   # 363
node --test e2e/test-core.mjs; node e2e/test-merge.mjs   # 13/16
```
**硬信号**：`git status` 非空 / 行数版本不符 / `assets/ui/notify.js` 已存在。

---

## 四、交付

**交付 1（审批点）**：三表 + 归属判断。**必须表态**：
1. `notify`(5,807) 留 L0 —— 附 182 处调用点的分类统计（哪些是各域触发、哪些是通知域内部）。
2. **路由矩阵的边界**：哪些函数是「矩阵实现」（可搬），哪些是「入口/总闸」（留 L0）。
3. `notifyLog*`(5,079–5,285) / `notifyCenter*`(5,458–5,539) 是否只被通知域消费。
4. `notifyBoard*` 6 个（批 8 判留本批）。
5. `let` 清单逐个标只读/双向，双向的 setter 在 `init` 强制 `throw`。

**交付 2+3+4 合并**：写 `notify.js` → 加包装 + init + `<script>`（**一次性**）→ `node --check` → 双冒烟。

**接线**：`<script>` 顺序 `… → move → notify → 主 IIFE`（**18 个** = 2 前置内联 + 15 外链 + 1 主 IIFE）。
版本 **21 点**：`?v=330` **18**（2 css + 15 script + SW 注册）+ `APP_VERSION` + SW `VER='330'` + `CACHE` 派生。

---

## 五、验收

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe
node --test e2e/test-core.mjs; node e2e/test-merge.mjs
$PY tools/run_e2e.py --module notify
$PY tools/run_e2e.py --module nav
$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-b11.log 2>&1
echo "FULL_EXIT=$?"
```

**判据：120 / 118 / 0 / 2 / 退出码 0。** 内存 <1.8 GB 时用 `--jobs 1`（第 13 条）；避开 23:00–00:30（第 20 条）。

**专项（本批独有）**：
1. **通知路由不被绕过**：任选 2 个业务域触发（打卡、记一笔钱），确认都走 `notify()` 并落在对应板块的渠道矩阵里，没有直发。
2. **免打扰与总闸**：关掉总闸 → 所有渠道静默；开免打扰时段 → 时段内静默、时段外恢复。
3. **通知中心**：发一条 → 未读数 +1 → 标记已读 → 归零。

**四条防线**：`notify.js` EXISTS + 裸写 0 + `index.html` 17/11 + 双冒烟 `Object.keys(LB.ui)` 含 `notify`。

---

## 六、红线

1. 不整读 `index.html`；不改 e2e（除交付语料）。
2. 除 `state`→`LB.state`、视图 `let`→getter 外逐字节一致。
3. 禁止 `LB.state = {...}`。
4. **`notify` 主函数不许搬**（182 调用点，L3/L0 侧）。
5. **不许让任何业务域绕过路由矩阵**——搬移前后，触发路径必须等价。
6. 验收通过、统筹放行后才提交。7. 不部署不出包。

---

## 七、提交

**A**：`assets/ui/notify.js` `index.html` `service-worker.js` `e2e/check-doc-anchors.py`
**B**：`CHANGE-MAP` `AI-CONTEXT` `AI-CONTEXT-FUNCS` `PHP-CALLS` `e2e/contracts.json`
**B 不含 HANDOFF**（我填）。禁止 `-A`/`.`。推送按第 21 条：直连 → **7890** → 环境代理。

---

## 八、回报（10 项）

自检 / 三表+五个归属 / 搬运量与逐字节 / `<script>` 18 个 / 版本 21 点 / 三项专项（尤其「不被绕过」）/ 四防线+host 键数 / 三组测试 / 双冒烟+锚点 / 两笔 stat+SHA+impact。

---

## 九、止损

1. 跑闸门前移走 `e2e-logs/`。
2. 可搬 >85 函数或 >2,500 行 → **停报**，评估拆 11a/11b（11a = 中心+日志，11b = 路由矩阵）。
3. 发现「非函数体引用 `let`」或「注入/改写不对齐」→ 先报（批 10 的 `notifyRoute` 教训）。
4. 单批超 2 倍估时 → 停。
5. 新红先按第 13 条（内存）/ 第 20 条（时间）判，再怀疑搬移。

---

## 十、已核实数据（2026-12-12 15:32 @ `1cc734d`）

**80 个关键词命中，散在 9 处**（押韵提示：这域最碎）：

| 区块 | 行号 | 内容 |
|---|---|---|
| 通知日志 | 5,079–5,285 | `notifyLogNow` `notifyLogLater` `notifyLogNorm` `notifyLogMerge` `notifyLog` `notifyLogUnreadCount` `notifyLogAtFor` `notifyLogPrune` `notifyLogSync` `notifyLogMarkRead` `notifyLogReadAll` `notifyLogRelTime` `notifyLogDayLabel`（13 个，约 207 行） |
| 通知中心 | 5,458–5,539 | `notifyCenterItemHtml` `notifyCenterHtml` `notifyCenterRefresh` `notifyCenterModal`（4 个，约 82 行） |
| 渠道与模板 | 5,596–5,678 | `notifySupported` `notifyWanted` `notifyState` `notifySentKeys` `notifyMarkSent` `notifyDisable` `notifyBrowserChannelOn` `notifyBrowserTpl`（8 个，约 83 行） |
| **主函数** | **5,807** | **`notify`（182 处调用，留 L0）** |
| 计划 | 8,138 | `notifyPlanOf` |
| | 7,299 / 8,372 / 9,202 / 9,821–10,064 / 13,445 / 14,008 / 15,089 | 零散（含批 8 转来的 `notifyBoard*` 6 个） |
| **路由视图** | **10,516–11,630** | **`viewNotifyRoute`(10,516)，1,115 行** —— 全站最大单函数，本批体量主体。`10,593–11,610` 是它内部区间，不是独立区块 |

| 其他 | 值 |
|---|---|
| `index.html` | 15,810 |
| `?v=329` / `APP_VERSION` | 17 / 363 |
| 访问器 | 1,570–1,573（**实测后写回报**） |
| 裸写 | 17 / 11 |
| 全量基线 | 120 / 118 / 0 / 2 / 0 / 1711.0s |
| `assets/ui/` | 11 个（essay…move） |

**数字会漂移，写进回报前自己 `grep -n` 复测。**
