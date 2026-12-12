# 阶段 3 · 批 11b 提示词（精简版）· 通知路由矩阵 + 模板

> **其余全部沿用 `docs/PROMPT-阶段3-批11.md`**：交付 1 三表 + 五归属为审批点、交付 2/3/4 合并一次落地、
> 四条防线、`--full` 判据 120/118/0/2/0、内存 <1.8 GB 降 `--jobs 1`、不动 known-red、不部署不出包。
> 本文件只写**与 11a 不同的部分**。

---

## 一、范围锚点（11a 落地后实测）

| 项 | 值 |
|---|---|
| `index.html` | **15,337 行** · `?v=330` **18 处** · `APP_VERSION` **v330** |
| `notify.js` | **839 行** · **38 函数** · **39 导出键** |
| **11b 候选** | **43 函数 / 1,018 行**（`viewNotifyRoute` **10,043–10,188 / 146 行**视图入口，**不是巨型函数**）

> **⚠ 行号是 11a 落地后实测**（比 11a 前整体前移 473 行）。执行前必须 `grep -n` 复测，别用批 11 提示词里的旧值。 |
| **11b 双向 `let`** | **4 个**：`notifyRoute` / `siteMailTpl` / `nrActiveItem` / `notifyHistory` |

**版本**：`v331`，**21 点不变**（`?v=331` 18 处 + `APP_VERSION` + SW `VER='331'` + `CACHE` 派生）。
**`<script>` 仍 18 个**——`notify.js` 已存在，**无新文件**。

---

## 二、⚠ 本批特有第 4 个坑（不说必炸）

`notifyBoardName` / `notifyRouteLoad` / `notifyRowChannels` 在 11a 里是**注入的 `let`**（`let x = notReady(...)`）。
11b 把它们搬进同一模块后，模块内会**同时存在**：

```js
let notifyBoardName = notReady(...);   // 11a 的注入形式
function notifyBoardName(...) { ... }  // 11b 的真身
```

**同名 `let` + `function` 声明 = `SyntaxError`**，`node --check` 就挂。

**交付 2 必须同时做三件事**：

1. 删掉这 3 个 `FN_KEYS` 条目，与对应的 `let ... = notReady(...)`；
2. 从 `index.html` 的 host 对象里删掉这 3 个键；
3. 模块内调用点**不用改**（局部函数名同名，调用形态不变）。

**连带**：11a 头注释里「11b 落地后 init 引用自动指向新包装」这句要改成
「11b 把这 3 个键从注入提升为模块内函数」。请在交付 1 的归属判断里一并列出。

---

## 三、4 个双向 `let` 的写点（11a 前实测，两侧都在）

| let | 写点 |
|---|---|
| `notifyRoute` | 9,038 / 9,064（`notifyRouteLoad` 内） |
| `siteMailTpl` | 9,056 / 9,060（`notifyRouteLoad` 内） |
| `nrActiveItem` | 14,372（宿主 ACTIONS） |
| `notifyHistory` | 9,078 / 9,080（`notifyHistoryLoad` 内）+ 14,377（宿主 ACTIONS） |

**`init` 只校验「setter 存在」，不校验语义**——所以 4 个都必须端到端验证「操作后立即生效」：

- `notifyRoute`：改一个板块的渠道开关 → 重新打开配置页仍是新值
- `siteMailTpl`：改模板 → 保存 → 重开预览是新内容
- `nrActiveItem`：点一条历史 → 高亮 → 刷新保持
- `notifyHistory`：加载更多 → 条目数增加且不重复

---

## 四、交付与验收（沿用 11a）

**交付 1**：三表 + 五归属（含上面第 4 坑的归属判断）。做完停。

**交付 2/3/4 合并**：写实现 → 删注入键 → 加包装（**无新 `<script>`**）→ 升 v331 → `node --check` → 双冒烟。

**验收专项**（本批独有）：

1. **通道矩阵完整**：11 板块 × 3 渠道的开关状态，改一个只影响那一个
2. **免打扰/总闸**（11a 未触及，本批才搬 `notifyInQuietNow`/`viewNotifyRoute`）：开免打扰 → 时段内静默、时段外恢复；关总闸 → 全静默
3. **模板**：改模板变量 → 预览 → 保存 → 重开一致

**红线补一条**：删注入键时**不许顺手改 `index.html` 的其他 host 键**，只删这 3 个。

---

## 五、提交

**A**：`assets/ui/notify.js` `index.html` `service-worker.js`（无新文件、无锚点语料变更）
**B**：`CHANGE-MAP` `AI-CONTEXT` `AI-CONTEXT-FUNCS` `PHP-CALLS` `e2e/contracts.json`

**B 不含 HANDOFF**（我填）。推送按第 21 条：直连 → **7890** → 环境代理。

---

## 六、跑完之后

11b 是**阶段 3 的最后一批**。落地后拆分完成，但阶段 3 还有四步收尾（全量确认 → 两个工具口径 → 部署 → 两条 known-red），**顺序不能反**，等你指令。
