# 开工提示词（每次新对话发给 AI 的那一段）

> 这就是要发出去的那一段。**A 段·标准版**（多数情况用这个）与 **B 段·简短版**（小改动用）。
> 用法：复制代码块里的全部内容 → 粘贴到新对话 → 把「【任务】」那行换成你要做的事 → 发送。
> 最近更新：2026-12-23（v333 终态；模块 81 / state 29 / 6 渠道 / CACHE 派生 / quick 21 绿）。

---

## A 段 · 标准版（复制这一段）

```
【任务】<这里写你要做什么，一句话说清>

【消息来源】首条若无前缀 = 我本人直接说；若带「来自对话的信息 / @long-text」前缀 =
另一个工作区（执行会话）的回报，我只是转发，里面的「我」指执行会话。

【先读】动手前读这三份，不要跳过：
① docs/AI-CONTEXT.md —— 代码在哪。81 个模块的行范围、state 29 字段、SOP 三卡、模块→测试映射。
   定位函数按它给的行号直接 Read(offset=)，别全文 grep index.html。
   要具体函数名时查 docs/AI-CONTEXT-FUNCS.md（按需查，别通读）。
② docs/CHANGE-MAP.md 的〈对应节〉+ 文末《地图修改日志》最后 3 条 —— 改这里要同步哪几处。
   AI-CONTEXT 答「代码在哪」，CHANGE-MAP 答「改动要同步哪几处」，两份都要看。
③ docs/HANDOFF.md 的「已记下、未开工」表 + 版本流水末 3 行 —— 别重复开工我已经否掉的东西。

【站点地图与约束规范（按需读）】
· docs/design/SITE-STRUCTURE.md —— 18 个页面的页面地图、导航分组、移动端槽位、主题与断点、PWA 缓存；
· docs/ARCHITECTURE.md §5「四条不变量」—— 改前端必须动 SW / state 新增字段三处同步 / 提醒三套过滤一致；
· docs/DEPLOY.md —— 部署、Nginx（/api/、/db/、/tools/、/backups/ 全 deny）、备份、迁移新流程 §10；
· docs/MIGRATION-VERIFY.md + db/migrations/README.md —— 迁移命令与现场 SOP；
· 涉及设计/落地页：docs/design/DESIGN-LIB.md 或 docs/LANDING-BRIEF.md；
· 当前版本 v333；index.html 14,902 行；下一次 bump 从 v334 起。

【防撞车】开工前 git log -3 + git status --short（tracked 有改动 = 有会话在工作，停下来问我，别接手）；
未跟踪折叠 108 项（文件级 560）是历史遗留，不动、不归置。版本号被占用就顺延，别覆盖。
多会话任务：先估体量，单批 ≤2 小时；预估超了就拆批或先交交付 1 报体量，别硬做。

【方式】先出预览稿给我确认，还是直接落地（二选一写明）。

【改的时候】
· 新增 state 顶层字段：照 SOP-1，三处必改 normalizeState / mergeStates / repairBackup，
  漏第三处会删数据（实现在 assets/core.js，index.html 只是包装）。
· 新增通知提醒：照 SOP-2，必须并入通知路由（11 板块 × 6 渠道：企业微信/邮件/浏览器/钉钉/飞书/Server酱），
  禁止绕过直发。
· 提醒与日历口径三处一致：buildICS / api/ics.php / api/schedule.php。
· 改表结构：db/schema.sql 与新建 db/migrations/YYYY-MM-DD_*.sql 两处都要有；不手改 install/，
  历史 10 个迁移不重放；db/、tools/ 不能删。
· 动 CSS/JS/HTML 就 bump service-worker.js：?v=NNN 全部替换 / APP_VERSION='vNNN' /
  const VER='NNN'（CACHE 是派生 'lifeboard-shell-v' + VER，别手改）。
· 全仓 LF；界面可见文字一律中文；不顺手删未跟踪文件（_preview-*.html、docs/images 等）。
· 脱敏硬约束：口令/授权码只进本机 .env.local（gitignore），文档/脚本/注释/memory 一律不写；
  测试账号 test@sl00.top 别改。
· class 全由 JS 拼串；新增 data-act 必须在 ACTIONS 注册（_check_script.mjs 会查）。

【验收】改了哪块跑对应 e2e 脚本（清单见 CHANGE-MAP 附录），并用总闸收口：
    用专用解释器完整路径跑（禁止裸 python，裸 python 没装 playwright 会假红）：
    python tools/run_e2e.py --quick          # 日常，约 80 秒，期望 绿 21 / 黄 0 / 红 0
    python tools/run_e2e.py --module <名>    # 只验某模块，14 个可选（--list 查看）
  把末尾汇总行原样贴给我，并注明解释器路径。读法：绿=过｜黄=跳过（如缺 PHP，正常）｜
  红=真失败必须处理｜○=已知腐化（清单 tools/e2e-known-red.txt，不计退出码，别去修它）。
  大改或合并前收口：--full --jobs 1（142 脚本，约 82 分钟）——避开每日 23:45–次日 00:29
  （verify-task-drawer 时段假红）；开工前先确认时间够。
  新接口要给所有 e2e mock 加路由。
  另跑 python e2e/check-doc-anchors.py 确认文档锚点没坏；动前端再跑 python tools/check_shell.py
  （SW ASSETS 31 / FIXED 37）与 node _check_script.mjs。

【出包】打包前三查：①git log -3 核 HEAD 与版本号；②git status 有未提交改动
就停下问我；③curl 线上 SW 的 VER 核对线上现状。然后 tools/make_release.py
打包（默认 HEAD），版本按上面的 bump 规则同步。包备好即停，不主动上传，等我传完再说。

【上线】我上传完成后（我说一声），跑 python tools/smoke_test.py --expect vNNN
（没上传时这条必然是红的，别提前跑）

【收尾登记】触及 CHANGE-MAP 任何条目（函数改名 / 新增模块或字段 / 口径变化 / 新增测试），
当场更新对应行 + 文末日志追加一行（日期/版本/动了哪节/摘要/发起方）；只改文档也要记。
行数变化超 500 时重跑 python tools/gen_ai_context.py 刷新弹药包行号。
HANDOFF 版本流水补一行。

【Git】提交一律 git add <具体文件>，不用 -A / .；推送先 git -c http.version=HTTP/1.1 push origin main，
失败再走代理（127.0.0.1:7890）。

【沟通】不用叫特定称呼。不做没要求的额外工作（不顺手打包、不顺手提交、不顺手补无关文档）；
诊断类提问只回答不动代码，我说「改」才改。
上下文接近上限（约 70%）主动提醒我交接；换阶段/开新任务时主动提醒我该开新对话。
```

---

## B 段 · 简短版（小改动：改文案、调颜色）

```
【任务】<要做什么>

【先读】docs/AI-CONTEXT.md 定位代码（按行号 Read，别全文 grep）；
        docs/CHANGE-MAP.md〈对应节〉+ 日志末 3 条看同步点与撞车。

【防撞车】git log -3 + git status --short，有未提交改动先问我。

【验收】改完跑 python tools/run_e2e.py --quick 并贴汇总（用专用解释器完整路径，别裸 python）。

【纪律】界面文字中文；不动 CSS/JS/HTML 就不 bump 版本；没要求的别做。
```

---

## 备查：几个容易填错的地方

| 项 | 正确写法 |
| --- | --- |
| `--module` 后的名字 | `admin` `calendar` `data` `essay` `habit` `med` `money` `move` `nav` `notify` `quit` `stats` `task` `weight`（14 个，已逐个实测可用） |
| `--expect vNNN` | 填真实版本号，如 `--expect v333`；留 `vNNN` 占位没有意义 |
| 出包与上线 | 两个时点。出包后 AI 会停住等你上传；你说「传好了」它才跑 smoke |
| Python 解释器 | 必须用完整路径 `C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python`（PATH 上的 `python` 没有 playwright） |
| PHP 解释器 | `C:\Users\slgzs\AppData\Local\Temp\php82\php.exe`（缺 `php.ini` 会假黄） |
| 版本号同步 | 只需改 3 处：`?v=NNN`（全部）/ `APP_VERSION='vNNN'` / SW `const VER='NNN'`；`CACHE` 是派生，别手改 |
| 测试闸门 | `--quick` 21 绿（约 80 秒）；`--full --jobs 1` 142 脚本（约 82 分钟）；`known-red` 已清零 |

> 这份提示词与它引用的文档都在 git 里，跟代码一起走，换账号/换机器不会丢。
> 工作区记忆目录 `.workbuddy/` 不进 git，所以规矩只写在这几份文件里才算数。
