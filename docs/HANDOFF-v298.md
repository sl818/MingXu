# 交接：v298 · 侧栏壳 + 平铺 / 留白双布局

> 写于 2026-12-04 17:15 · 基线提交 `b5b3dc8` · 目标版本 **v298**
> 用途：开新对话时把本文整段贴进去，或让新会话先读这个文件。

---

## 1. 这次做了什么（背景）

把「今日页」的外壳改造成 Trackie 式的侧栏壳，并让内容宽度有两种模式：

- **平铺**：左侧栏 + 内容铺满可用宽度（原 `wide` 布局的形态，内容不再限宽）
- **留白**：左侧栏 + 内容定宽 1600 居中（两侧留白，2600 视口下每侧约 480px）

外壳（顶栏 60、侧栏 280、可折叠、菜单悬停动效）是**两套布局共用**的，不是留白专属。

设计稿（不在版本库）：`docs/design/留白布局设计稿.html`，单文件、样式内联，双击可看。

---

## 2. 现状

| 项 | 状态 |
|---|---|
| 版本号 | **v308**（`APP_VERSION` / SW `CACHE` / SW `VER` / `?v=308` 四处已同步；v303 被首页展示页预览稿占用，陛下令跳过）；线上是 v305 |
| 本地提交 | `6f1db94`（v304 站内通知中心）+ `009ce4b`（v305 Hero 通知入口）+ v306（弹层避开顶栏）+ v307（完成彩纸动效）+ 本轮 v308 提交（完成过渡） |
| 推送 | v304、v305 已推送（2026-12-05，origin/main = `7b1691b`）；v306、v307、v308 提交待推 |
| 更新包 | `Todo-update.zip`（HEAD 来源，包内版本 v308） |
| 线上 | **v305**（已上传；`smoke_test --expect v305` 6/6 通过，SW VER = v305）；v306、v307、v308 待上传 |

---

## 3. 已完成（8 项）

1. **宽度收口**
   `assets/theme-v2.css` 顶部新增 `--shell-max`（top/flat = `none`，framed = `1600px`），原先四处 `max-width:none` 全部改为 `var(--shell-max,none)`。
   验证：P0 阶段做过 1440 视口整页像素比对，`diff bbox = None`（观感零变化）。

2. **两套布局值**
   `index.html` 首屏内联脚本与 `let layout` 均支持 `flat` / `framed`；读到旧 `wide` 自动归一 `flat`；`top` 保留可用。

3. **外壳**
   - `<header class="shell-top">`：固定 60px，含菜单键（✕/☰ 交叉过渡）、页面名、搜索、＋、铃铛（带角标）、明暗、账号胶囊；
   - 侧栏：`fixed; top:60px; width:280px; height:calc(100vh-60px)`；
   - 主区：`.app{padding-left:280px}` + `transition`，折叠时归零；
   - 折叠：`body.side-collapsed`，250ms `cubic-bezier(.16,1,.3,1)`，状态存 `localStorage['lifeboard.side']`。

4. **菜单微交互**
   悬停 `translateX(4px)` + `--surface-2` 背景，200ms；选中项 `::before` 3px 左条常驻。

5. **设置页**
   「排版」两张卡：平铺 / 留白；当前值为 `top` 时追加一张「顶部导航条（旧）」兼容卡（切走后不再显示）。

6. **导航分组**
   `NAV_GROUPS = ['记录','健康','回顾','设置']`；健康组收纳 用药管理 / 戒烟 / 喝水 / 运动 / 478呼吸法 / 体重与BMI（共 17 项不变）。
   `navOrderHtml()` 的「是否默认顺序」改为按分组序比较，否则默认态下「恢复默认」按钮不会变灰。

7. **测试全绿**

   | 脚本 | 结果 |
   |---|---|
   | `node _check_script.mjs` | 无缺失 handler |
   | `e2e/regression-v3.py` | 28 / 28 |
   | `e2e/verify-v15.py` | 44 / 44 |
   | `e2e/verify-nav-order.py` | 17 / 17 |
   | `e2e/verify-mobile-nav.py` | 44 / 44 |
   | `e2e/verify-batch3.py` | 60 / 60 |
   | `e2e/check-doc-anchors.py` | 通过 |

8. **文档**
   `docs/CHANGE-MAP.md`：日志新增 v298 一行、§9 新增四行（布局值域 / 内容宽度 / 侧栏壳 / 侧栏动效）、版本行改 v298。

---

## 4. 未完成

### P0 · 上线前必须做（**5/5 已完成，2026-12-04 17:35**）

| # | 事项 | 结果 |
|---|---|---|
| 1 | 上传并跑冒烟 | 已上传；`smoke_test.py --expect v298` 6 / 6 通过 |
| 2 | 核对线上 SW | `VER = v298`、`CACHE = lifeboard-shell-v298`，首页 `APP_VERSION = v298`、`?v=298` |
| 3 | 推送代码 | 已推送，`origin/main = b5b3dc8`（直连重试第三次成功；7890 代理未监听） |
| 4 | 打印样式 | 浏览器打印仿真（flat）：`#shell-top` `display:none` / 高度 0，`.app` 整体隐藏；月度小结打印 1440 全宽、高 645、无裁切重叠。**注**：普通页面 Ctrl+P 本就是空白（`body > *:not(#modal-root)` 规则自 v116 起），非 v298 回归 |
| 5 | 对比度审计 | `audit-contrast-v33` / `audit-stock-contrast` / `audit-cmd-contrast` 均 0 处低于 AA；v33 的 34 个 `.habit-done` 缺失为既有 |

### P1 · 方案已承诺、代码未做

| # | 事项 | 现状与做法 |
|---|---|---|
| 6 | **平铺 ≥1900 自动 5 列** | **已发版 v299**：`assets/theme-v2.css` 的「7b」节加了 `@media (min-width:1900px){:root[data-layout="flat"] .vital-grid{...repeat(5)...}}`；实测 flat 1920/1980/2280 = 5 列，framed 全程 4 列。**包已生成待上传** |
| 7 | 登录页兜底 | **已验证无残留**：`side=off/on` 两种记忆下，登录页 body 均无 `side-collapsed`，顶栏/侧栏 `display:none`，`.app` 左内边距 0、主区左缘 0、无横向溢出 |
| 8 | 铃铛角标口径 | **已按新口径落地（v300）**：角标不再取 `remindItems()`，改为 `todayTodoItems()`——今天还没做完的业务事项（用药未服时刻 / 待办今天到期 + 已逾期 / 习惯今天该做未做满 / 倒数日今天到期 / 清债今天还款日；功能模块关闭整块不计；小结与公告不计；不看板块开关 / 免打扰 / 渠道勾选）。点「今日不再提醒」数字保留、只降级配色（跨天恢复）；点击跳到排序第一项所在页面。**站内通知中心（弹窗列表）陛下定暂不做**；今日页提醒条保留，与角标不同源 |

### P2 · 收尾

| # | 事项 | 说明 |
|---|---|---|
| 9 | `docs/HANDOFF.md` 流水 | **已补** v298 一行（含 P0 五项结果与 P1 走查结论） |
| 10 | 遗留脚本 | **已修（2026-12-04，未发版）**：`e2e/test-layout.py` 重写为 v300 语义（top/flat/framed、顶栏 fixed 60、侧栏 fixed 280、折叠往返、持久化、旧 wide 归一），自带 mock 服务，**16/16 通过**；`e2e/live-desktop.py` 删掉 v135 已删除的「9 套皮肤」段、布局段改 flat/framed + 壳断言、`BASE`/账号改环境变量（`LB_BASE` / `LB_EMAIL` / `LB_PWD`，默认线上 + 测试账号），语法通过但**未跑**（会真实登录并做打卡往返，需陛下许可） |
| 11 | 设计稿入库 | `docs/design/` 被 `.gitignore` 的 `design/` 规则忽略，设计稿不入库（已确认） |

---

## 5. 关键决策（不要改回去）

1. **旧 `wide` 归一 `flat`**，`top` 保留但不出卡 → 一旦从 `top` 切走，**没有 UI 入口切回**（有意为之）。
2. **折叠是壳能力**，与内容宽度无关；两套布局共用同一状态。
3. **留白 4 列**（1600 / 4 = 376px），第 5 张常驻卡会掉到第二行——已确认并接受。
4. **壳规则必须带 `:root:is([data-layout="flat"],[data-layout="framed"])` 前缀**，折叠态也要同前缀，否则优先级不够（踩过一次：点了没反应）。
5. 顶栏用 `fixed` 而非 `sticky`：`body` 上有 `overflow-x:hidden`，sticky 在部分浏览器会失效。

---

## 6. 怎么测试

### 6.1 起本地环境

```bash
cd C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo
C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python tools/local-dev.py --port 8899
# 打开 http://127.0.0.1:8899/?autologin=1
```

### 6.2 自动化（按顺序单独跑，别串成一条）

```bash
node _check_script.mjs
<py> e2e/regression-v3.py      # 28 项，含布局切换 / 手机三布局
<py> e2e/verify-v15.py         # 44 项，含 top/flat/framed 三套导航顺序
<py> e2e/verify-nav-order.py   # 17 项，含四组顺序与恢复默认
<py> e2e/verify-mobile-nav.py  # 44 项
<py> e2e/verify-batch3.py      # 60 项
<py> e2e/check-doc-anchors.py
```

`<py>` = `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`

### 6.3 手工验收（数值基线）

| 视口 | 留白：内容左缘 / 宽 | 平铺：左缘 / 宽 | 留白折叠后：左缘 / 宽 |
|---|---|---|---|
| 2560 × 1261 | 620 / 1600 | 280 / 2280 | 480 / 1600 |
| 1920 × 1080 | 300 / 1600 | 280 / 1640 | 160 / 1600 |
| 1440 × 900 | 280 / 1160（未达 1600，铺满） | 280 / 1160 | 0 / 1440 |

交互点：

- 顶栏 ✕ 收起 → 侧栏滑出 250ms、主区同步左移；再点 ☰ 复原；刷新后保持；
- 侧栏菜单悬停 → 右移 4px、背景变 `--surface-2`、200ms（`getComputedStyle().transitionDuration` = `0.2s`）；
- 选中项左侧 3px 红条悬停时不消失；
- 顶栏五个控件：搜索弹窗、新建面板、铃铛（滚动到提醒条并高亮）、明暗切换（图标变太阳/月亮）、账号资料弹窗；
- 设置 → 排版：两张卡（平铺 / 留白），切换后立即生效并记忆；
- ≤1100 视口：侧栏隐藏、顶栏隐藏、主区全宽、底部 tab 正常。

---

## 7. 文件锚点

| 内容 | 位置 |
|---|---|
| 壳样式 | `assets/theme-v2.css` 末尾「v298 · 侧栏壳」段 |
| 排版卡片样式 | 同文件「v298：排版选择卡片」段 |
| 顶栏 DOM | `index.html` `<body>` 后第一个元素 `<header class="shell-top">` |
| 折叠 / 角标同步 | `updateShell()`；动作 `'shell-side'`、`'shell-remind'` |
| 布局值解析 | `index.html` 头部内联脚本 + `let layout`（约 1719 行） |
| 设置页卡片 | `viewSettings()` 的「排版」panel |
| 导航分组 | `NAV` / `NAV_GROUPS`（约 17510 行起） |

---

## 8. 新会话第一步

1. `git log -1` 确认 HEAD = `b5b3dc8`，`git status --short` 确认干净；
2. 读 `docs/CHANGE-MAP.md` 文末最后 3 条日志 + §9 的 v298 四行；
3. 若先上线：上传包 → 冒烟 → 推代码；若先补功能：从 P1 第 6 项（平铺 5 列）开始。
