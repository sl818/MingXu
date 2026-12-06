# 开工提示词（每次新对话发给 AI 的那一段）

> 这就是要发出去的那一段。**A 段·标准版**（多数情况用这个）与 **B 段·简短版**（小改动用）。
> 用法：复制代码块里的全部内容 → 粘贴到新对话 → 把「【任务】」那行换成你要做的事 → 发送。

---

## A 段 · 标准版（复制这一段）

```
【任务】<这里写你要做什么，一句话说清>

【先读】动手前读这三份，不要跳过：
① docs/AI-CONTEXT.md —— 代码在哪。78 个模块的行范围、state 27 字段、SOP 三卡。
   定位函数按它给的行号直接 Read(offset=)，别全文 grep index.html。
   要具体函数名时查 docs/AI-CONTEXT-FUNCS.md（按需查，别通读）。
② docs/CHANGE-MAP.md 的〈对应节〉+ 文末《地图修改日志》最后 3 条 —— 改这里要同步哪几处。
   AI-CONTEXT 答「代码在哪」，CHANGE-MAP 答「改动要同步哪几处」，两份都要看。
③ docs/HANDOFF.md 的「已记下、未开工」表 —— 别重复开工我已经否掉的东西。
   <如与设计/落地页相关：另读 docs/design/DESIGN-LIB.md 或 docs/LANDING-BRIEF.md>

【防撞车】开工前 git log -3 + git status --short。
有未提交改动 = 有会话正在工作，停下来问我，别接手。
版本号若已被占用就顺延，别覆盖。

【方式】先出预览稿给我确认，还是直接落地（二选一写明）。

【改的时候】
· 新增 state 顶层字段：照 SOP-1，三处必改 normalizeState / mergeStates / repairBackup，
  漏第三处会删数据。
· 新增通知提醒：照 SOP-2，必须并入通知路由（11 板块 × 3 渠道），禁止绕过直发。
· 提醒与日历口径三处一致：buildICS / api/ics.php / api/schedule.php。
· 动 CSS/JS/HTML 就 bump service-worker.js，版本四处同步：
  ?v=NNN（全部替换）/ APP_VERSION / SW 的 CACHE / SW 的 VER。
· 全仓 LF；界面可见文字一律中文。

【验收】改了哪块跑对应 e2e 脚本（清单见 CHANGE-MAP 附录），并用总闸收口：
    python tools/run_e2e.py --quick          # 日常，约 50 秒
    python tools/run_e2e.py --module <名>    # 只验某模块，14 个可选（--list 查看）
  把末尾汇总贴给我。读法：绿=过｜黄=跳过（如缺 PHP，正常）｜红=真失败必须处理｜
  ○=已知腐化（清单 tools/e2e-known-red.txt，不计退出码，别去修它）。
  e2e 用专用解释器、分批跑别串一条；新接口要给所有 e2e mock 加路由。
  另跑 python e2e/check-doc-anchors.py 确认文档锚点没坏。

【出包】打包前三查：①git log -3 核 HEAD 与版本号；②git status 有未提交改动
就停下问我；③curl 线上 SW 的 VER 核对线上现状。然后 tools/make_release.py
打包（默认 HEAD），版本四处 bump。包备好即停，不主动上传，等我传完再说。

【上线】我上传完成后（我说一声），跑 python tools/smoke_test.py --expect vNNN
（没上传时这条必然是红的，别提前跑）

【收尾登记】触及 CHANGE-MAP 任何条目（函数改名 / 新增模块或字段 / 口径变化 / 新增测试），
当场更新对应行 + 文末日志追加一行（日期/版本/动了哪节/摘要/发起方）；只改文档也要记。
行数变化超 500 时重跑 python tools/gen_ai_context.py 刷新弹药包行号。

【沟通】不用叫特定称呼。不做没要求的额外工作（不顺手打包、不顺手提交）；
诊断类提问只回答不动代码，我说「改」才改。
```

---

## B 段 · 简短版（小改动：改文案、调颜色）

```
【任务】<要做什么>

【先读】docs/AI-CONTEXT.md 定位代码（按行号 Read，别全文 grep）；
        docs/CHANGE-MAP.md〈对应节〉+ 日志末 3 条看同步点与撞车。

【防撞车】git log -3 + git status --short，有未提交改动先问我。

【验收】改完跑 python tools/run_e2e.py --quick 并贴汇总。

【纪律】界面文字中文；不动 CSS/JS/HTML 就不 bump 版本；没要求的别做。
```

---

## 备查：三个容易填错的地方

| 项 | 正确写法 |
| --- | --- |
| `--module` 后的名字 | `admin` `calendar` `data` `essay` `habit` `med` `money` `move` `nav` `notify` `quit` `stats` `task` `weight`（14 个，已逐个实测可用） |
| `--expect vNNN` | 填真实版本号，如 `--expect v313`；留 `vNNN` 占位没有意义 |
| 出包与上线 | 两个时点。出包后 AI 会停住等你上传；你说「传好了」它才跑 smoke |

> 这份提示词与它引用的文档都在 git 里，跟代码一起走，换账号/换机器不会丢。
> 工作区记忆目录 `.workbuddy/` 不进 git，所以规矩只写在这几份文件里才算数。
