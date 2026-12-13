# PROMPT · 阶段 4 批 C（工具补盲）· 2026-12-13 19:28 复核版

> 把本文件全文复制到**新会话**的第一条消息。只读本文件 + 文中点名的文件，不要贴历史对话。
> 本批零功能、零视觉，目标是**把"新增文件要手工三处同步"这件事终结掉**。

---

## 0. 你是谁、边界在哪

你是**执行会话**，只做本批八件。可改：`tools/`、`e2e/`、`service-worker.js`、`install/index.php`、根目录 `_check_script.mjs`、`.github/workflows/check.yml`、两处文档（`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`）。

**不可改**：`index.html`、`assets/**`、`api/**`（含 `api/mailer.php`，一行都不许动）。

产品文件必须 **0 改动**。若你发现"必须改 `index.html` 才能让某个检查通过"——**停手、回报**，不要改。本批**不 bump 版本**。

### 坐标（19:20 实测；动手前用 `git log -1` 复核，行号一律当快照）

| 项 | 值 |
|---|---|
| HEAD | `d47f852`（19:04 地图条目；仍以你开工时的 `git log -1` 为准） |
| 版本 | 线上 v332 / 本地 v332，**本批不动版本** |
| `index.html` | 14,312 行 |
| SW `ASSETS` | `service-worker.js:6`（**27 项**，`'./assets/x.js?v=' + VER` 拼接） |
| `_check_script.mjs` | 仓库根，入口 `const file = process.argv[2] \|\| 'index.html'`（:9） |
| `ACTIONS` 表 | `index.html:12047` |
| `make_release.FIXED` | `tools/make_release.py:39`（**29 项**） |
| `html_asset_refs()` | `tools/make_release.py` 内，**唯一现成的"页面引用推导"实现** |
| 契约索引 | `e2e/contracts.json`，`head=50efd85`，**有效未过期**（产品文件自该点无改动）；`selectors` total 841 / valid 808 / missing 33；`generic` 10 个键 |
| CI | `.github/workflows/check.yml`（现两步：`node _check_script.mjs` + `php -l`） |

### 本机基线（我先跑过，你要自己复跑并核对，不一致就以你的为准并说明）

- `node _check_script.mjs` → `acts used (literal): 95` / `actions defined: 269` / `missing handlers: none` / `handlers without literal use: 174`（269−95=174，自洽）
- `python e2e/check-doc-anchors.py` → 全部锚点核对通过
- `assets/ui/*.js` 共 12 个；`data-act` 出现次数：task 35 / health 36 / money 36 / notify 31 / quit 27 / habit 25 / move 25 / calendar 23 / stats 13 / breathe 1 / essay 1 / water 0
- **页面引用 ⊆ `ASSETS` 已核**：`index.html` 本地 js/css 引用 **17** 个，全部在 ASSETS 内；`home.html` 不引用任何本地 js/css。
- **两处"引用但未缓存"的图片**（不是本批要修的，但检查会扫到）：`index.html` 引用 `images/landing/today.jpg`、`images/landing/stats.jpg`；`home.html` 引用 `icons/apple-touch-icon-180.png` —— 三者都不在 `ASSETS`，见 ① 与 ⑧ 的处理方式。
- **15 个外链 JS 均为纯脚本**：`^\s*(export|import)\s` 命中数全部为 **0** → `vm.Script` 可直接用（你仍需自己复跑一遍确认）。

---

## 1. 八件（逐条给现状、做法、判据、坑）

### ① T5 —— SW `ASSETS` 加断言，并让出包复用同一份推导

**现状**：`ASSETS` 27 项全靠手写；漏一项没有任何检查兜底，表现是线上某个资源 404（v331 前的白屏事故就是这个形态）。`make_release.py` 出包时已有 `html_asset_refs()` 做"页面引用 ⊆ 包内"的自检，但 SW 侧没有对应检查，且两份推导迟早分叉。

**做**：
1. 新建 `tools/check_shell.py`（纯标准库、只读、退出码 0/1，终端输出 ≤40 行）：
   - 解析 SW `ASSETS`：剥掉 `?v=' + VER` 拼接与 `./` 前缀。首项 `'./'` 剥完是空串，**保留成 `'.'`（目录）**、交给断言 B 的 isdir 分支处理，不要直接丢弃——丢了就再也查不出「根路径这一项有没有写」；
   - 推导"页面必需的壳资源"：`index.html` 的本地 `<script src>` + `<link href="*.css">`（**直接复用 `make_release.html_asset_refs` 的逻辑，提取成共享函数，禁止复制第二份正则**）+ `manifest.json` + `home.html` + `'./'`；
   - **图片/图标不进"必需"集合**：实测 `images/landing/*.jpg`（index.html 引用）与 `icons/apple-touch-icon-180.png`（home.html 引用）都不在 ASSETS，若把它们算必需，基线当场就红。图标只做"提示级"输出（打印已引用但未缓存的本地图片清单，**不判红**）；
   - 断言 A：必需资源 ⊆ `ASSETS`，差集非空 → 红并逐项点名（实测基线应为绿：17 ⊂ ASSETS）；
   - 断言 B：`ASSETS` 每项在仓库里真实存在，幽灵项 → 红。**首项 `'./'` 是目录不是文件**，存在性检查要分两支（`os.path.isdir` 判目录、`isfile` 判其余），否则第一次跑就红；
   - 断言 C：`home.html` 与 `icons/apple-touch-icon-180.png` 都在 `make_release.FIXED` 里（见 ⑧）。
2. `tools/make_release.py` 改为 import 该共享函数，删掉自己那份副本（保持行为不变：仍是"包内 ⊇ 页面引用"硬失败）。
3. `.github/workflows/check.yml` 增一步跑 `check_shell.py`。**不引入第三方 action**，不换 runner 版本。

**判据（造错必报，**只对"必需项"成立**）**：删一项必需项（任一 js/css、`manifest.json`、`home.html`，如 `'./assets/ui/move.js?v=' + VER`）→ `check_shell.py` 退出 1 并点名；复原后绿。删 `'./icons/logo.svg'` 这类非必需项**不该红**——它既没被页面引用也没被 manifest 引用，若这里红了说明你把"必需"口径写宽了。再补一次出包侧验证：按上面删项后 `python tools/make_release.py --worktree --allow-dirty` 必须因"页面引用不在包内"拒绝出包。

**坑**：`ASSETS` 是字符串拼接，别用"字面量路径"正则；出包侧的反测试必须 `--worktree --allow-dirty`（默认从 HEAD 读，工作区删项不生效），反测试完把包删掉。

---

### ② T1 —— `_check_script.mjs` 扫全部外链 JS

**现状**：只处理 `index.html` 的内联 `<script>` 块，`assets/ui/*.js` 等 15 个外链脚本从未做过语法校验（v330 一次 ui 语法错是靠 e2e 跑出来的，成本高一个数量级）。

**做**：对 `assets/ui/*.js`（glob）+ `assets/core.js` + `assets/tools.js` + `assets/domain/domain.js` 逐个做语法校验，失败 `exit 1` 并打印 `文件:行:列`；成功保持现有输出风格（`SYNTAX: OK  <path> (<n> chars)`）。

**判据**：在任一 ui js 里造一处语法错（如删一个 `}`）→ 必红；复原后绿。

**坑**：先确认这 15 个文件是不是纯脚本（查有无 `export` / `import` 语句）。**我已核：15 个文件的 top-level `import`/`export` 命中数全为 0，`vm.Script` 可直接用**——你复跑一遍确认即可，不必再设计 ESM 分支。若你复跑结果与我不一致，以你的为准并在交付 1 说明。

---

### ③ T3 —— `check-doc-anchors.py` 语料 glob 化

**现状订正**：该脚本的语料**已经包含** 12 个 ui js（`e2e/check-doc-anchors.py:149-156`，硬编码清单）。缺的**不是**"没纳入"，而是**硬编码**——以后新增 `assets/ui/*.js` 不会自动进语料，文档引用新文件里的函数会被假判成"不存在"。

**做**：把 149-156 的硬编码清单改为 `glob('assets/ui/*.js')`，保留 `assets/tools.js`、`assets/domain/domain.js` 两项；排除逻辑、`DOCS` 名单、`EXTERNAL_TERMS` 全不动。

**判据（造错必报）**：新建临时 `assets/ui/zz-probe.js` 定义 `function zzProbeProbe(){return 1}`，在某份 `DOCS` 文档里写 `` `zzProbeProbe()` `` → 必须绿（证明 glob 生效）；删掉 probe 文件 → 必须红（函数不存在）；两者复原。

**坑**：全仓统一 **LF**（实测该文件 CRLF 0 / LF 324），正常编辑即可，不需要任何换行兼容逻辑；但**别整文件重写**——只动那 8 行。`DOCS` 名单不在本批范围。

---

### ④ ⑪ —— `data-act` 卡口（口径 = **动作名去重**）

**现状**：覆盖检查已存在，但 `used` 只取 `index.html` 的字面量（95 个），而 `defined` 是 269 —— 差额 174 里绝大部分是**在 ui/*.js 里生成的 act**（如 `data-act="' + (cancelled ? 'task-restore' : 'task-toggle') + '"`）。所以这个卡口今天基本测不出东西。

**做**（仍写在 `_check_script.mjs`，与 ② 同一文件）：
- `used` = `index.html` ∪ ② 里那 15 个 js 文件 的 `data-act="<动作名>"` **纯字面量**并集，按名去重（现有实现已用 `Set`，保持口径，别改成计次数）；
- `defined` = `ACTIONS` 键，去重（保持现有解析，`ACTIONS` 仍在 `index.html`）；
- `used - defined` 非空 → `exit 1`（今日已是 1，保留）；
- `extra` 照旧只报告不判红，但**必须给出去重计数**，用于证明扩展有效。

**判据（三组，必做）**：
1. `index.html` 静态 HTML 里加 `data-act="zzz-probe"` → 必红；
2. `assets/ui/task.js` 里加一处 `data-act="zzz-probe"` 字面量 → 必红（这是本次新增的能力）；
3. `ACTIONS` 里加 `'zzz-probe': el` 但代码里不用 → **只增 extra，不红**。

**坑（最重要）**：扩语料后若冒出红项或异常项，**先分类再回报**：① 真死键；② 动态拼接被误判成字面量；③ 块注释里的示例文本（v316 遗留的 `[data-act="cloud-login"]` 就在注释里，**不得计入**）。**禁止为了让检查变绿而加白名单、加豁免、改产品**——分类清单原样报上来，由统筹裁定。

**预演数字（我按同一正则预跑，供你对照；口径差 ±1 属正常，以最终实现为准）**：
`index.html` 95 个 + 15 个 js 新增 **163** 个 → 并集 **258**；`missing` 保持 **0**（不产生任何新增红）；`extra` 从 **174 降到 11**。若你跑出来的 `missing` 不为空，说明取源或正则写错了，**先自查再上报**，不要直接当"真死键"汇报。

---

### ⑤ `impact.py` —— 共用类降权 + 按引用模块推导归属（H1/H2 的输入表）

**现状，含一个必须纠正的预期**：`prefer_specific()`（`tools/impact.py:512`）已经在做 generic 降权；但 `contracts.json` **只收录被 e2e 测试引用过**的选择器（841 条），`.card` / `.row` / `.muted` 这类到处在用的类根本不在索引里。所以"共用类"不能靠 contracts 判，必须**从源码侧扫**——照"用 `found_in` 推导"的写法会做出一张漏掉大半的表。这条我复核时验证过：`found_in` 里 `.task-check` 只出现在 `theme-v2.css`，按它推导会把 task 的类判成 css。

**做**：
1. **源侧归属表**：候选 = `assets/app.css` 的类令牌（实测去重 **1323**）；归属 = 该令牌在 `index.html` + 15 个外链 JS 中的引用模块（`index.html` → `main`，`assets/ui/x.js` → `x`）。**CSS 文件本身不算模块**，它只提供候选集合。
   实测参考：有引用 **1261** / 无引用 **62** / 跨模块（≥2 模块）**252** / `task` 专属 **137**；各模块类数 `main` 467、`task` 217、`move` 200、`health` 184、`money` 140、`notify` 117、`habit` 116、`calendar` 113、`stats` 112、`quit` 107、`water` 66、`breathe` 63、`essay` 24。**你复算后报你自己的数**，差异要能解释（注释未剥、大小写、拼接残缺都会造成差别），不许改数字去对齐我的。
2. **共用类降权**：跨模块 ≥2 的类标 `shared`，在建议清单里单列、默认不计入条数（与既有 generic 降权并存，互不替代）；`--json` 加 `shared_hits`。
3. **新增 `--owners`**：三张表 —— ①模块 → 类清单（按引用数降序）；②跨模块共用类；③无引用类（改名漏改的候选）。终端 ≤40 行，`--json` 给全量。
   **命名注意**：别叫 `--modules`——`impact.py` 已有 `out['modules']`（`run_e2e.MODULES` 的 e2e 分组），同名会混。

**判据（造错必报）**：
- **降权 A/B**（不需要临时提交，`--base HEAD` 默认就比工作区）：把 `assets/app.css` 里 `.habit-done.on{…}`（:656 一带）某条属性值微调 → 用 **HEAD 版**（`git show HEAD:tools/impact.py > /tmp/impact_old.py`）跑一次记条数 A，用**新版**跑一次记 B，要求 **B 显著小于 A**（generic `.on` 的 32 个脚本被剥离）。两次终端输出都贴。
- **归属正确**：`--owners` 里 `.col-count` 必须只落在 `task`（唯一引用点是 `assets/ui/task.js:414`）；`.habit-done` 只落在 `habit`。
- **表完整性**：模块类数之和 ≥ 有引用类数 1261，「无引用」应为 62（脚本核对，禁止手算）。

**坑**：`contracts.json` 的 `head=50efd85` 早于 HEAD，但产品文件未变、**索引有效**——不要重建索引、不要改 `head` 字段、不要动 `generic` 阈值（改阈值须重跑 `gen_contracts.py` 注释里那 12 例回测，不在本批）。`EXT_TOKENS`（`.py` `.md` 等）不是类名。统计口径要写明只扫 `assets/app.css`，`theme-v2.css` 不计入（H1 只拆 `task`）。

---

### ⑥ A1 —— 安装器写 `site_url`

**现状**：`lb_site_url()`（`api/mailer.php:1036-1051`）只读 `lb_setting('site_url')`，取不到就回落 `$_SERVER['HTTP_HOST']`；**全仓没有任何地方写这个设置**，所以重置链接的域名永远跟随请求头（Host 头投毒）。

**做（不改 `api/mailer.php`）**：
- 落点：`install/index.php` 的 step 3 里，`$pdo->commit()`（:334）**之后**、`write_config()`（:337）之前，单独一段 `try/catch` 写一行 `app_settings`（表结构 `db/schema.sql:96-100`，`k`/`v` 两列）；
- **不要复用上面那条语句**（:330 是 `ON DUPLICATE KEY UPDATE v = VALUES(v)`，会覆盖已有域名）。这里要「已存在不覆盖」，用 `INSERT IGNORE INTO app_settings (k, v) VALUES ('site_url', ?)`；
- 值 = `scheme . '://' . host`，**不含路径**（安装器挂在 `/install/` 下，别把 `/install` 带进去）；scheme 判定与 `lb_site_url()` 现行逻辑一致（`HTTPS` 非 off 或 `X-Forwarded-Proto === 'https'`）；
- **写失败不得中断安装**：`catch (Throwable)` 吞掉，在完成页追加一行提示即可；不要放进上面那个事务里（那会让一次写设置失败拖垮整个安装）。

**判据（造错必报）**：
1. **函数层（必做，不依赖数据库）**：新增 `e2e/test-site-url.php`，照 `e2e/test-mailer.php` 的桩法（它已用 `lb_config()` 桩替代 bootstrap），这里桩 `lb_setting()` 返回不同值，断言：① 有 `site_url` 时，即使 `$_SERVER['HTTP_HOST']='evil.example'` 也返回配置值；② 无 `site_url` 时回落 Host（证明测试确实能观察差别，不是恒真）。
2. **安装层（能做就做）**：若本机有可用 MySQL，实装一遍 → `SELECT v FROM app_settings WHERE k='site_url'` 等于安装域名；再跑一次安装（或伪造重复提交）→ 值不被覆盖。
3. **本机无 MySQL 时不要硬造**：安装层判据如实标成"未实装验证，待测试站执行"，**不许伪造通过**，也不许为了跑通去连线上库。

安装器不加载 `api/bootstrap.php`，`lb_setting()` 不可用，只能用它自己的 PDO；`install/` 不进发布包（`make_release.AUTO` 只收 `api*.php` / `tools/*.php`），改它不影响出包。

---

### ⑦ A5 —— 安装器把随机密钥写成 `mail_secret`

**现状**：`install/index.php:118` 生成 `$appKey = bin2hex(random_bytes(32))`，写进 `config['app_key']`（:131）；**全仓 `app_key` 零读取方**（已 grep 确认）。`api/secret_box.php:39` 读的是 `config['mail_secret']`，取不到就落到库里的 `mail_secret_key` —— 即**密钥与密文同库**，DB 一泄露全解。

**做**：随机 32 字节改写成 `mail_secret`（64 hex，`secret_box.php:45-50` 正认 64 hex 走 `hex2bin`）；`app_key` 一并移除；同步改 `docs/DEPLOY.md:152` 的文案（现在写的是"随机 app_key"）；核对 `api/config.example.php` 里 `mail_secret` 的注释与本改动一致。

**判据（造错必报）**：
- 装完后 `api/config.php` 里 `mail_secret` 是 64 位 hex（字符串长度与字符集都断言）。
- **加解密往返不必另起炉灶**：`e2e/test-mailer.php` 已经 `require` 了 `secret_box.php` 并桩掉 `lb_config()`（固定 `str_repeat('a',64)`），直接扩它 —— 加一组「`mail_secret` 为空、桩 `lb_setting` 返回 `mail_secret_key` → 仍能往返」的用例，即可在不连库的情况下证明**两条路都在、config 优先**。
- 需要 openssl；缺扩展时按该文件头部的提示加 `-d extension=openssl` 重跑，别把环境问题记成代码缺陷。

**坑**：老站不会自动获得该值（只有新装才有）——**不写迁移脚本、不碰线上库**，在 `DEPLOY.md` 加一句"已安装站点需手工补 `mail_secret`，否则仍用库内密钥"即止。`app_key` 删掉后 `write_config()` 的返回值也要一并清理（别留个无人接收的变量）。

---

### ⑧ T4 —— `home.html` 进发布清单（已定方案 ①）

**现状**：`make_release.FIXED`（:39，29 项）没有 `home.html`，而 SW `ASSETS` 第 9 行有 `'./home.html'` —— 两处不一致，换机恢复会丢官网。同一处还漏了 **`icons/apple-touch-icon-180.png`**：`home.html` 引用了它、磁盘上确实存在，但既不在 `FIXED` 也不在 `ASSETS`，出包后官网在 iOS 上是无图标。

**做**：`FIXED` 补 `'home.html'` 与 `'icons/apple-touch-icon-180.png'` 两项；① 里的断言 C 覆盖这两项；`docs/DEPLOY.md` 写明"官网随包发布，与工作台同域"。

**判据**：从 `FIXED` 分别删掉 `home.html`、删掉 `icons/apple-touch-icon-180.png` → `check_shell.py` 各红一次；出包（反测试时用 `--worktree --allow-dirty`）后 `unzip -l` 能看到这两项。**不要顺手把该图标加进 SW `ASSETS`** —— 那会动缓存清单，本批只补发布清单。

**坑**：`FIXED` 是 `make_release.py` 里手写的列表，别改成 glob（打包安全靠逐项列出，注释里写明了原因）。

---

## 2. 验收纪律「造错必报」

- 八件每件都要走完 **基线 → 造错（看到红）→ 复原（看到绿）** 三步，三份输出都要贴（截断到关键行即可）。
- 反测试做完，`git status --porcelain` 必须回到空（tracked 0 改动），并把该命令的空输出贴出来。
- **只跑绿不算验过**；也不许用"注释掉断言""加白名单"的方式凑绿。真红就报，由统筹裁定。

## 3. 三段式交付

**交付 1（写完停，等我批）**：范围与风险表——逐件列「改哪个文件 / 新增什么 / 判据怎么测 / 反向测试怎么造 / 风险与回退」；外加三项前置结论：① 复跑 15 个外链 JS 的 ESM 检测（我的结论是全 0，若不一致以你为准）；② 复跑 ④ 的预演数字（并集 258 / extra 11），报你自己的值；③ ⑤ 的源侧归属复算（1323 / 1261 / 62 / 252 / task 137），差异要能解释。**不要动代码**。

**交付 2（落地后停）**：落地 + 自检，含八件的反测试实际输出。

**交付 3（十项回报）**：
1. 终态数字（每项检查的实际输出：`used`/`defined`/`missing`/`extra`、`check_shell` 各项断言通过数、锚点通过、`--quick` 绿红）；
2. 规模（`git diff --stat` 原文，文件数与净增删行）；
3. 反测试（八件各自的造错/复原摘要）；
4. `python tools/run_e2e.py --quick` 结果 + 相关 `--module`（本批不改产品，说明"无对应模块"即可）；
5. 文档改动清单；
6. 未解决项与风险（④ 的红项分类、⑥ 的安装实测边界）；
7. **与提示词不符处**——若发现我写的行号/事实有误，直接指出，不要照着错的事实硬做；
8. 提交号码（只报，不填台账）；
9. `git status` 干净证明；
10. 给下一批的一句话建议（可选）。

## 4. 红线（本批相关）

1. 不整读 `index.html`（14,312 行），一律 `grep -n` 定点取。
2. 提交一律 `git add <具体文件>`，**不用 `-A` / `.`**。提交拆两笔：工具一笔（`tools/` + `service-worker.js` + `_check_script.mjs` + `e2e/` + `.github/` + `install/`）→ 文档一笔（`docs/DEPLOY.md`、`docs/CHANGE-MAP.md`）。
3. **不改产品让检查变绿**；产品问题只报告。
4. 数字化断言必须脚本输出后粘贴，禁止正文手算（阶段 3 出过 4 次手算错）。
5. 任何文档/脚本/注释出现账号口令，一律换占位符；口令只在本机 `.env.local`。
6. 只提交、不推送、不出包上线、不 bump 版本、不改 `index.html` / `assets/` / `api/`。

## 5. 不做

- 不重建 `contracts.json` / `PHP-CALLS.md` 索引；不改 `generic` 判定阈值；不新增预览页；不动 `e2e` 断言；不碰 `e2e-known-red.txt`。
- 不顺手修与本批无关的既有红项（例如 `verify-ics-subscribe` 缺 `icalendar` 包）——看到就报。

---

*本提示词由阶段 4 统筹会话于 2026-12-13 19:28 复核。行号均为快照，开工先用 `git log -1` 与 `grep -n` 重核。*
