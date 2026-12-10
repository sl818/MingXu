# PLAN · 阶段 3 按模块拆

> **状态：待批（§7 / §8 已按 2026-12-10 15:07 意见重排）。** 方案未批，不发任何代码批。
> 基线 HEAD `aedc721`（v319）｜实测时间 2026-12-10 14:52–15:10
> `index.html` 26,942 行｜`assets/core.js` 626 行｜模块级函数 864（806 个 `function 名(` + 58 个 `const 名 = (`）
> 本文回答 `docs/HANDOFF-2026-12-10-阶段3-接手步骤.md` §4 的六个问题。

---

## 0. 前提与已批决策

| # | 决策 | 状态 |
|---|---|---|
| ① | **视图层动**，形态是「同名包装 + getter/setter 对」，先试点、加载顺序成表、验收加赋值一致性 | 已批 |
| ② | **每批 bump 版本**，起点 v320 | 已批 |
| ③ | **不压闸门**，只允许两处合并 → 实际 11 批 | 已批（15:07） |
| ④ | setter 端到端延后到批 7，以四条防线替代 | 已批（15:07） |

`--full` 基线不动：**总数 120 / 红 0 / 退出码 0**，约 2,111.6s。

---

## 1. 目标粒度（问题 1）

**判据是依赖闭合，不是行数。**

- **硬判据**：单个文件内所有函数的自由变量，必须全部来自上游层已导出的符号。
  机检：`tools/gen_callgraph.py` 输出「函数 → 自由变量」表，对每个文件求
  `(该文件所有函数的自由变量集合) − (上游 exports)`，**必须为空集**。
  非空 → 说明要么分层划错，要么有反向调用，不许靠注入强行抹平。
- **软指标**：`index.html` 最终保留 HTML 骨架 + L5 引导，**≤ 4,000 行**。
- **明确不做**：不为凑「3–4k 行」去切高耦合块。`render()`（18,923–19,029，107 行）是**分派器**
  不是巨型函数，它和 `ACTIONS`（24,678）、`bindView`（19,031）一起留在 L5，**整块不动**。
  切它们收益为负：264 处 `render(` 调用点全在 L5 内部，切开只是把同层调用改成跨层调用。

**分层（假设，批 1 用调用图证实或证伪）**

```
L0  tools      基础工具与常量      ≈ 250 行   ← 已核实无依赖（124–146，10 个 const 箭头）
L1  domain     纯领域             **实测 175 行**（原估 2.0k，假设失效）
               └ 日期基元 / 金额格式化 / ICS 生成
               └ 统计口径（met·dayStats·rateOver·taskStats·habitDayAcc）闭包读 state
                 → 归 L3 派生层，**不属 L1**（批 1 实测，2026-12-10 16:00）
L2  platform   DOM·存储·通知·HTTP  ≈ 1.5k
L3  store      state·迁移·合并·同步           ← 已在 core.js（626 行），本阶段只做增量
L4  views      ×N 业务文件域       ≈ 14k
L5  core       ACTIONS·render·启动 ← 留在 index.html
```

收敛方向 **L4 → L3 → L2 → L1 → L0 单向**。反向边一律视为切分错误，先收敛再切文件。

---

## 2. 模块边界（问题 2）

**14 个测试模块不是切分单位。** 切分单位是**业务文件域**，验收单位是**测试模块 + 补充脚本**，
三者不要求同名（用户 15:07 定的口径）。

三条实测依据：

1. `run_e2e.py --module` 只认 14 个名字（`tools/run_e2e.py:136` `MODULES`）：
   `admin, calendar, data, essay, habit, med, money, move, nav, notify, quit, stats, task, weight`。
   **没有 `health`、没有 `plan`。**
2. 更严格的一条（本次实测，比原口径更窄）：`verify-water.py` / `verify-breath.py` /
   `verify-breathe-page.py` / `verify-cmd-v43.py` **不在任何模块名单里**，逐行核对 `MODULES` 全表确认。
   它们只在 `--full` 或单跑时执行。
3. `countdown` 归 `calendar`；`essay` 模块只有 1 个脚本。

**因此批次表用三列：文件域 / 验收模块 / 补充脚本（手跑）。** 见 §8。

---

## 3. 跨模块调用（问题 3）

### 3.1 形态：DI 扩到可写绑定

沿用 `assets/core.js` 已验证的工厂 + `LB.bind(deps)`，把只读 getter 扩成 **getter/setter 对**：

```js
window.LB.bind({
  get state() { return state; },
  set state(v) { state = v; },
  get view()  { return view;  },
  set view(v)  { view = v;   },
  // …其余只读依赖保持 getter（阶段 2 的 35 键不变）
});
```

**为什么必须带 setter**：只给 getter 时，`state = v` 在模块作用域内要么落成局部变量、
要么在严格模式下抛错；前者**不报错、不白屏，只是页面不切换、状态不回写**——比崩溃难查一个量级。
这与阶段 2「`let` 必须 getter 注入」是同一类错误的两面：那次防读到旧值，这次防写到空处。

### 3.2 唯一允许的正文修改

| 原写法 | 改写为 | 说明 |
|---|---|---|
| `state` | `D.state` | 读、属性写、整体重赋值统吃（setter 兜住后者） |
| `view` | `D.view` | 同上 |
| 其他 35 个注入键 | 保持阶段 2 的 `D.xxx` | 已有先例 |

**除这两类替换外，函数体必须逐字节一致。** 改写用脚本执行，`git diff` 里只允许出现
`state` → `D.state`、`view` → `D.view` 两种行形态；出现任何第三种改动，该批打回。

### 3.3 裸写判据（固定口径，后续每批沿用同一条命令）

```bash
grep -cE "^[[:space:]]+view[[:space:]]*=[^=]"  index.html   # 17
grep -cE "^[[:space:]]+state[[:space:]]*=[^=]" index.html   # 11（另有 let state = 1 处，合计 12）
```

**上界的含义**：这 17 + 11 行是「搬走视图文件后必须变成 `D.state` / `D.view`」的**全部**行。
宽口径里的 `state.view = x`（18 处属性写）走 getter 即可，**不计入**上界。
`state` 是对象，内部可变（`state.tasks.push`）不需要 setter，只有整体重赋值需要。

### 3.4 L4 的读写通道：`LB.state` / `LB.view`（批 1 定，2026-12-10 16:00）

`D` 是 `core.js` 的模块私有对象，L4 文件拿不到。所以 `bind` 在写 `D` 的同时，
把 **accessor 键**额外镜像到 `window.LB`：

```js
for (const k of Object.keys(deps)) {
  const desc = Object.getOwnPropertyDescriptor(deps, k);
  Object.defineProperty(D, k, desc);
  if ((desc.get || desc.set) && !Object.prototype.hasOwnProperty.call(w.LB, k)) {
    Object.defineProperty(w.LB, k, desc);   /* 只有 accessor 镜像，35 个普通键不铺开 */
  }
}
```

三条约束（后续批次必须遵守）：

1. **只镜 accessor**（当前仅 `state` / `view` 两个），不把 35 个键铺到 `LB` 上，避免与
   `LB.bind` / `LB.mergeStates` 等既有导出撞名；`hasOwnProperty` 守卫已兜住撞名，但撞名即视为设计错误，要改名。
2. **`LB.state` / `LB.view` 是 L4 读写宿主的唯一通道**，不得绕过它去改 `D`。
3. **禁止整体替换 `LB.state` 本身**：`LB.state = {}` 会重置全局状态，必须禁止。
   但**「字段级写」有两种形态，都允许**（批 4 澄清，2026-12-10 23:00）：

   | 形态 | 例子 | 判定 |
   |---|---|---|
   | 改子对象内部 | `LB.state.tasks.push(...)` | 允许 |
   | **替换子对象**（copy-on-write） | `LB.state.money = m`（`m` 是 `normalizeMoney()` 的深拷贝） | **允许**，这是既有设计 |
   | 替换整个 state | `LB.state = {...}` | **禁止** |

   判据：赋值左侧是否只有 `LB.state.<一个字段>`。是 → 允许；只有 `LB.state` → 禁止。
   把 `LB.state.money = m` 改写成 `LB.state.money.debts.push(...)` 是**语义变更**（从 copy-on-write 变成原地改共享对象），
   不属于「等价搬移」，不许做。

镜像的 `configurable` 必须为 true（对象字面量 accessor 默认即是），否则第二次 `bind` 无法重定义。

---

## 4. 加载顺序（问题 4）

**这是阶段 2 没有的变量。** 阶段 2 只搬三个纯数据函数，无 DOM 依赖；视图层一搬，
`render()` 就依赖「DOM 已就绪 + `state` 已初始化」，而这两件事原本靠同一 IIFE 内顺序执行隐式保证。
拆成文件后顺序变成显式契约，**漏了的表现是首屏空白且不报错**。

### 4.1 契约表

| 序 | 文件 | 依赖 | 必须满足 |
|---|---|---|---|
| 1 | `assets/app.css` `theme-v2.css` | — | — |
| 2 | `assets/tools.js`（L0） | 无 | 必须在一切 JS 之前 |
| 3 | `assets/domain.js`（L1） | 只依赖 L0 | 纯函数，无 DOM / 无 state |
| 4 | `assets/core.js`（L3） | 只依赖 L1 | 现有 626 行，`bind` 由 index.html 调用 |
| 5 | `assets/views/*.js`（L4） | L0–L3 | 文件之间**不许互相 require**；跨视图调用走 `LB.views.x` |
| 6 | `<script>` L5（index.html 内联 IIFE） | 全部 | 末尾 `iconSpriteHtml()`（26,934）→ `render()`（26,935）→ `cloudInit()`（26,936）→ `checkResetToken()`（26,937） |

### 4.2 三条硬约束

1. **`window.LB.bind({...})` 必须发生在任何 L4 文件执行其函数之前**。L4 文件在顶层只注册、不执行。
2. **`state` 初始化（1,608）→ `bind`（1,621）→ 首次 `render()`（26,935）** 的相对顺序与现在完全一致。
3. **首屏用例**：批 1 起每批必跑 `verify-three-layouts.py` + `verify-nav-order.py`（`nav` 模块）。

---

## 5. SW 预缓存与版本策略（问题 5）

**每批 bump，起点 v320。** 依据：`service-worker.js:84` 已是 `caches.match(request, { ignoreSearch: true })`，
命中缓存就走缓存；新增文件必然改 `ASSETS`，`ASSETS` 变了不换 `CACHE` 名 → 已安装的 SW 复用旧缓存 → 离线必错。

| 项 | 做法 |
|---|---|
| 版本号 | 批 1 起 **v320**，每批 +1 |
| 7 个固定点 | `?v=` ×4（index 45 / 49 / 115 / 26917）+ `APP_VERSION`（370）+ SW `CACHE`（3）/ `VER`（5） |
| 新增文件 | 每个 `<script src>` 带 `?v=NNN`；`ASSETS` 写 `'./assets/xxx.js?v=' + VER`，**不写死版本号** |
| 历史注释 | `index.html:2607 / 2931 / 2946 / 3016` 的 `v317` 是注释，**不许动** |
| 验证 | bump 后**必跑 `--full`**——缓存名变了，离线路径才算真验过 |

---

## 6. 回退粒度（问题 6）

- **一文件域一提交**，出问题整块 `revert`，不做部分回滚。
- 批内若发现边界划错：先回退，**不要边拆边改方案**（否则 diff 里既有搬移又有修正，无法归因）。
- 回退不改 `e2e/`：`git stash push -- <本批产品文件>`，**不许** `git stash push -- e2e/`
  （会把 `_boot.py` 带走，全批崩——阶段 0.5 已踩）。

---

## 7. 口径修正记录（原「三处不一致」，已全部对齐）

用户 2026-12-10 15:07 确认三条均为我方表述错误并给出更正。本节留档，防止后续会话重犯。

### 7.1 模块名：只有 14 个，无 health / plan

完整清单（`tools/run_e2e.py:136`）：
`admin, calendar, data, essay, habit, med, money, move, nav, notify, quit, stats, task, weight`

- `--module health` / `--module plan` → 「未知模块」，**不可执行**。
- **追加实测（比原口径更严格）**：`verify-water.py` / `verify-breath.py` / `verify-breathe-page.py` /
  `verify-cmd-v43.py` **也不在任何模块名单里**。所以「喝水、呼吸在 habit」这条更正同样不成立——
  它们在代码上确属 habit 域（共用 `RECORD_IDS` 与习惯记录），但 `--module habit` **跑不到**它们。
- **落地**：批次表用三列，第三列「补充脚本」专门兜这类缺口。见 §8。

### 7.2 `plan` 是文件域，不是批次也不是模块

原表述「move / plan / notify 各自一批」用域名词指批次，才造成「plan 无处可指」的歧义。
正确定义：`plan` 是**业务文件域**（日历 / 周视图 / 倒数日 / 计划 / 预算 / 清债），
验收拆到 `calendar` + `money`。见 §8 批 3、批 4。

### 7.3 view / state 裸写判据：17 / 11（行首，缩进后）

复现命令见 §3.3，后续每批用同一条，不换口径。宽口径（含 `state.view =` 属性写 18 处）
走 getter 即可，不计入上界。

### 7.4 批次数：11（已批准，不再放开并批）

理由不是稳妥，是**回退单位**：单批 4–6k 行时 `--full` 红了无法一眼定位，
只能整批 revert 或逐个二分——省下的 35 分钟会以小时为单位还回去。

### 7.5 essay 试点验证不到 setter（已批准延后 + 四条防线）

essay 两块（487 行）裸写 **0 处**，只能证明「新文件 → SW → `?v=` → 加载顺序 → 首屏」。
setter 真实路径延后到**批 7（quit）**。替代防线见 §9.2，四条缺一不可。

### 7.6 需追认：第 3 次合并（domain 并入批 1）

11 批的算法：13 个代码组 − 2 次授权合并 = 11。但 `domain`（L1，纯领域 ≈2k 行）若独立成批，总数变 12。
**我的处理是把 domain 并入批 1**，理由：

- domain **零依赖、纯函数、无 DOM、无 state**，归类上属「地基」而非「业务域」；
- 与 `tools.js` 同属 L0/L1，分开两批会导致 `LB.bind` 的注入表被改两次（第一次指 `index.html`、
  第二次指 `tools.js`），多一次半同步窗口，正是阶段 2 要避免的那类浪费。

**已追认（2026-12-10 15:14）：11 批按现表执行。** 附三个条件，已并入 §8 批 1 与 §9.3：

1. `domain.js` **逐函数逐字节比对**（不是抽样），回报给「N 个函数 / N 个真一致 / 差异 0」，
   方式照阶段 2：`git show HEAD^:index.html` 切片 vs 新文件正文。
2. 批 1 加跑 `--module calendar` 与 `--module stats`（ICS 与统计口径的调用方就在这两个模块；
   `--full` 虽覆盖，模块级能早 30 分钟定位）。批 1 = **5 个模块 + 1 次全量**（`essay`/`data`/`calendar`/`stats`/`nav`）。
3. 批 1 红的归因顺序写进提示词：红在 `calendar` / `stats` / `notify` → **先怀疑 `domain.js` 搬错或加载顺序，再怀疑环境**。

---

## 8. 批次表（11 批，三列，待批）

体量按「代码区块行数 + 专属辅助函数」估算，实际以调用图定界为准。
「验收模块」列只写 `--module` 能认的名字；跑不到的写进「补充脚本」并注明单跑。

| 批 | 文件域（业务域） | 代码区块（行号） | 体量 | 验收模块 | 补充脚本（手跑） |
|---|---|---|---|---|---|
| 1 | **tools.js（L0）+ domain.js（L1）+ ui/essay.js 试点** | 124–146（11 符号）；domain 29 符号 ≈175 行；15,502–15,749 + 21,755–21,806 ≈489 行 | ≈0.7k | `essay` · `data` · `calendar` · `stats` · `nav` | — |
| 2 | **habits 域：breathe.js + water.js** | 9,809–10,013；22,493–22,578；10,027–10,197；22,346–22,453 | ≈570 | `habit`（仅覆盖习惯卡） | `verify-breath.py` · `verify-breathe-page.py` · `verify-water.py` |
| 3 | **plan.js（a）：日历 + 周视图 + 倒数日** | 8,334–8,614；8,631–8,742；8,753–9,209 | ≈846 | `calendar` | `verify-countdown-notify.py` |
| 4 | **plan.js（b）：计划 + 预算 + 清债** | 13,127–13,235；13,271–13,654；12,603–12,836；12,962–13,095 | ≈1.0k | `money` | `verify-budget-actions.py` |
| 5 | **health.js：用药 + 体重 + 本月健康小结** | 9,409–9,503；9,538–9,667；14,821–14,933；22,190–22,273 | ≈900 | `med` · `weight` | — |
| 6 | **stats.js** | 9,344–9,667 部分；10,589–11,890 | ≈1.5k | `stats` | `verify-stock-v31.py` · `verify-stockcheck-v40.py` |
| 7 | **quit.js** | 3,334–4,620；9,750–9,779；11,898–12,502 | ≈2.2k | `quit` | — |
| 8 | **task.js** | 7,993–8,238；18,566–19,315；19,632–20,602 | ≈2.2k | `task` | `verify-board-rail.py` · `verify-card-sort.py` · `verify-delete-undo.py` · `verify-details1.py` · `verify-cmd-v43.py` |
| 9 | **habit.js（习惯卡）** | 6,317–6,973；15,026–15,067；20,693–21,711 | ≈2.2k | `habit` | `verify-batch2.py` |
| 10 | **move.js** | 6,990–7,779；10,210–10,537；22,625–24,111 | ≈4.4k | `move` | `verify-confetti.py` |
| 11 | **notify.js** | 5,433–5,639；5,966–6,078；15,075–15,487；16,176–16,595；16,736–17,687；17,713–18,540 | ≈3.5k | `notify` | `verify-site-mail.py` · `verify-notice.py` · `verify-ring.py` · `verify-smtp-form.py` · `verify-ics-subscribe.py` |

**顺序原则**：按「被依赖度」从低到高，不按行数。地基先立；视图从纯渲染的 essay 起；
耦合最重的 `move`（10 个脚本、跨统计与通知）与 `notify`（1,750+1,800 行）殿后。

**两处已知超限，提前说明**：

- 批 1 体量 2.7k（超出「≤2k 更稳」的经验值），但全部是零依赖纯函数，注入表最小，风险实际最低。
- 批 10 `move` 4.4k 是「整块 revert 仍可接受」的上限。若调用图显示必须再拆，拆为 10a/10b，
  总数变 12——**那时另行请示，不自行拆分**。

**落在视图区块内、需 setter 的真实裸写点**（§7.5 的替代防线要盯的就是这两处）：

| 位置 | 内容 | 批次 | 必跑用例 |
|---|---|---|---|
| 24,080–24,092 | 运动 2.0 导入与重置（`state = clean` / `view = 'today'`） | 批 10 | `verify-move-full-v185.py` + `verify-import-keep.py`（`data` 模块） |
| 5,041 / 5,059 | 命令面板跳转（`view = 'board'` / `view = it.view`） | 批 8 | `verify-cmd-v43.py`（单跑，无模块归属） |

> 命令面板在 4,782–5,035，属 L5 core，**不搬**；但它在批 8（task 域同源导航）的验证面内，
> 故列入批 8 的补充脚本，确保跳转链路有回归。

---

## 9. 每批验收判据

### 9.1 命令（解释器必须绝对路径）

```bash
PY=C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python.exe

node --test e2e/test-core.mjs          # 批 1 起 13 条（原 10 + 3 条机制：正向 / 反向 / 累积）
node e2e/test-merge.mjs                # 16 条
$PY tools/run_e2e.py --module <本批>    # 一次一个，多次调用
$PY tools/run_e2e.py --full --jobs 2 --retry > e2e-logs/full-<批号>.log 2>&1
echo "FULL_EXIT=$?"                    # 与上一行同一次调用
```

**判据：总数 120 / 红 0 / 退出码 0。** 绿 118–119、已知 1–2 属正常波动，不据此追改动。

### 9.2 setter 的四条防线（缺一不可）

1. **正向用例**：`bind` 给了 get/set → `LB.view = 'x'` → **宿主变量 `=== 'x'`**（不是断言 `LB.view`，
   后者在 `Object.assign` 拍平后也绿）。
2. **反向用例（判别力证明）**：只给 getter、不给 setter → 写回后**宿主值不变**。
   没有这条，正向用例在 setter 断掉时也可能绿。
3. **累积用例**：先 `bind` 35 键、再 `bind` 5 键 → 断言前 35 键仍在且可读。
   这条是给未来重写 `bind` 的人留的——没有它，累积语义只存在于注释里
   （`test-merge.mjs` 只 bind 5 个键，一旦 `bind` 被改成整体替换，前三批的 impl 立刻拿不到依赖，
   现象会像「测试环境问题」）。

以上三条进 `e2e/test-core.mjs`，批 1 落地，总用例 **10 → 13**。
3. **裸写清零（两步，先证文件在、再计数；每批贴两条输出，不自报）**：

   ```bash
   test -f assets/domain/xxx.js && echo EXISTS     # 先证明文件在：grep 对不存在的文件也输出 0、退出码 2
   grep -cE "^[[:space:]]*(state|view)[[:space:]]*=[^=]" assets/domain/xxx.js   # 必须 0
   ```

   口径与 §3.3 对齐（行首缩进后）；**不再用 `[^.[:alnum:]_]`**——它会把行首空格算进去，两处口径会打架。
4. **赋值一致性**：`grep -cE "^[[:space:]]+(state|view)[[:space:]]*=[^=]" index.html` 搬后与搬前一致
   （搬移只改包装不改调用点；数字变了说明误改了别处）。

### 9.3 批 1 起每条必跑的三条

- `nav` 模块（`verify-three-layouts` + `verify-nav-order`）——首屏与切页防线。
- `python e2e/check-doc-anchors.py`。
- `git show --stat --oneline HEAD` 逐行核对（改动清单以它为准，不看提示词里手写的列表）。

### 9.4 归因顺序（批 1 起生效，写进每批提示词）

红出现在 `calendar` / `stats` / `notify` → **先怀疑 `domain.js` 搬错或加载顺序，再怀疑环境**。
理由是这三个模块是 L1 的主要调用方：domain 一旦搬错（日期偏移、金额精度、统计口径），
最先在这三处显形；而环境类假红（端口、`icalendar`、超时）通常表现为整个脚本启动失败而非断言红。

---

## 附录 A · 实测数据（2026-12-10 14:52–15:10 / HEAD `aedc721`）

### A.1 体量

| 对象 | 值 |
|---|---|
| `index.html` | 26,942 行 |
| `assets/core.js` | 626 行 |
| `function 名(` 声明 | 806 |
| `const 名 = (` 箭头 | 58 |
| 模块级函数合计 | 864（与 `AI-CONTEXT` 一致） |
| `state` 引用 | 686 处 |
| `render(` 调用 | 264 处 |
| `render()` 本体 | 18,923–19,029（107 行，分派器，13 个局部声明） |
| `ACTIONS` 表 | 24,678 |
| `let state` / `bind` / 首次 `render()` | 1,608 / 1,621 / 26,935 |

### A.2 裸绑定写分布（需 setter 的行，口径见 §3.3）

**`view =`（17 处）**：2,283 · 2,587 · 2,672 · 2,723 · 5,041 · 5,059 · 18,926 · 24,083 · 24,092 ·
24,728 · 25,403 · 25,699 · 26,198 · 26,206 · 26,587 · 26,926 · 26,930

**`state =`（11 处 + `let state =` 1 处）**：1,810 · 2,050 · 2,099 · 2,115 · 2,171 · 2,660 · 2,717 ·
24,080 · 24,090 · 26,197 · 26,204

> 落在视图区块内的只有 24,080 / 24,083 / 24,090 / 24,092（运动 2.0 导入与重置）与 5,041 / 5,059（命令面板）。
> 其余分布在云同步（1,790–2,884）、导航与启动（25,400–26,940）——**都不搬**。
> 这是 §7.5「延后可以接受」的量化依据：真实风险面是 6 行，不是 37。

### A.3 索引与工作区

| 项 | 值 |
|---|---|
| 重建前 head | `5585786`（已过期） |
| 重建后 | `contracts.json` 17,910 行 / `PHP-CALLS.md` 196 行 |
| `impact.py` | 产品文件无改动时退出 2（「需人工判断」）；`--single 575e7d9` 退出 0，归属 10 个脚本 |
| 提交 | `e2e/contracts.json` · `docs/PHP-CALLS.md` · 本文件，三件，已授权（15:07） |
