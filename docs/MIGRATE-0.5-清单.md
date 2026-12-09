# 阶段 0.5 · 迁移清单（第 0 步产出）

> 生成时间 2026-12-09 12:2x ｜ HEAD `f7e7d5f docs: 裁定 2 条 known-red 暂缓处理（都是产品缺陷，数据风险零）` ｜ 仅过程材料，供第 2 批 `--dry` 人工核对用

## 1. 总览

| 项 | 值 |
|---|---|
| 引用 `verify-batch4.py` 的文件 | 64 |
| 其中 `exec(head)` | 63 |
| 其中 `exec(_code)`（capture_styles） | 1 |
| V1 单行含 split | 42 |
| V2 两行式 | 20 |
| V6 变量名 _b4 | 1 |
| V5 open 跨行 | 1 |
| 保留 `sys.argv = [sys.argv[0]]` 重置 | 63 |
| 预存 `_ARGS` | 2 |

**与 handoff 第 6 节的差异**：原表 5 种写法求和 82 ≠ 63，实测为 4 类共 64 个文件（42/20/1/1），无「无 split」写法。新增第 6 种：`capture_styles.py` 用 `_b4`/`_code` 变量名，且未重置 `sys.argv`。

## 2. 全量清单

| # | 文件 | 写法 | 引导块行号（open / split / exec） | 保留 argv 重置 |
|---|---|---|---|---|
| 1 | `e2e/audit-cmd-contrast.py` | V2 两行式 | 11 / 12 / 14 | 是 |
| 2 | `e2e/audit-contrast-v30.py` | V1 单行含 split | 6 / 6 / 8 | 是 |
| 3 | `e2e/audit-contrast-v33.py` | V1 单行含 split | 6 / 6 / 8 | 是 |
| 4 | `e2e/audit-stock-contrast.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 5 | `e2e/capture_styles.py` | V6 变量名 _b4 | 11 / 12 / 14 | 否 |
| 6 | `e2e/diff-theme-detail.py` | V2 两行式 | 14 / 15 / 18 | 是 |
| 7 | `e2e/snap-styles.py` | V1 单行含 split | 14 / 14 / 16 | 是 |
| 8 | `e2e/snapshot-theme.py` | V2 两行式 | 19 / 20 / 23 | 是 |
| 9 | `e2e/verify-algo-modal.py` | V1 单行含 split | 14 / 14 / 16 | 是 |
| 10 | `e2e/verify-backfill.py` | V1 单行含 split | 7 / 7 / 9 | 是 |
| 11 | `e2e/verify-budget-actions.py` | V1 单行含 split | 11 / 11 / 13 | 是 |
| 12 | `e2e/verify-calendar-v47.py` | V5 open 跨行 | 15 / 16 / 18 | 是 |
| 13 | `e2e/verify-card-sort.py` | V1 单行含 split | 11 / 11 / 13 | 是 |
| 14 | `e2e/verify-cmd-v43.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 15 | `e2e/verify-countdown-calendar.py` | V1 单行含 split | 14 / 14 / 16 | 是 |
| 16 | `e2e/verify-countdown-notify.py` | V1 单行含 split | 16 / 16 / 18 | 是 |
| 17 | `e2e/verify-countdown.py` | V1 单行含 split | 13 / 13 / 15 | 是 |
| 18 | `e2e/verify-debt-card.py` | V1 单行含 split | 14 / 14 / 16 | 是 |
| 19 | `e2e/verify-delete-undo.py` | V2 两行式 | 13 / 14 / 16 | 是 |
| 20 | `e2e/verify-fix-v30.py` | V2 两行式 | 10 / 11 / 13 | 是 |
| 21 | `e2e/verify-habit-btn.py` | V1 单行含 split | 16 / 16 / 18 | 是 |
| 22 | `e2e/verify-habit-daytip.py` | V1 单行含 split | 22 / 22 / 24 | 是 |
| 23 | `e2e/verify-habit-deadline.py` | V1 单行含 split | 18 / 18 / 20 | 是 |
| 24 | `e2e/verify-habit-feedback.py` | V1 单行含 split | 17 / 17 / 19 | 是 |
| 25 | `e2e/verify-habit-month.py` | V1 单行含 split | 24 / 24 / 26 | 是 |
| 26 | `e2e/verify-habit-sched.py` | V1 单行含 split | 17 / 17 / 19 | 是 |
| 27 | `e2e/verify-ics-export-matrix.py` | V1 单行含 split | 18 / 18 / 20 | 是 |
| 28 | `e2e/verify-ics-subscribe.py` | V2 两行式 | 30 / 31 / 33 | 是 |
| 29 | `e2e/verify-ics-ui.py` | V2 两行式 | 13 / 14 / 16 | 是 |
| 30 | `e2e/verify-ics-v33.py` | V2 两行式 | 8 / 9 / 11 | 是 |
| 31 | `e2e/verify-import-keep.py` | V2 两行式 | 22 / 23 / 25 | 是 |
| 32 | `e2e/verify-mobile-nav.py` | V1 单行含 split | 7 / 7 / 9 | 是 |
| 33 | `e2e/verify-modal-backdrop.py` | V1 单行含 split | 18 / 18 / 20 | 是 |
| 34 | `e2e/verify-modal-mobile-2a.py` | V1 单行含 split | 17 / 17 / 19 | 是 |
| 35 | `e2e/verify-money-intro.py` | V1 单行含 split | 10 / 10 / 12 | 是 |
| 36 | `e2e/verify-money-v88.py` | V1 单行含 split | 13 / 13 / 15 | 是 |
| 37 | `e2e/verify-money-v89.py` | V1 单行含 split | 11 / 11 / 13 | 是 |
| 38 | `e2e/verify-money-v90.py` | V1 单行含 split | 11 / 11 / 13 | 是 |
| 39 | `e2e/verify-money-v91.py` | V1 单行含 split | 9 / 9 / 11 | 是 |
| 40 | `e2e/verify-money-v92.py` | V1 单行含 split | 10 / 10 / 12 | 是 |
| 41 | `e2e/verify-money-v94.py` | V1 单行含 split | 11 / 11 / 13 | 是 |
| 42 | `e2e/verify-money-v95.py` | V1 单行含 split | 18 / 18 / 20 | 是 |
| 43 | `e2e/verify-nav-order.py` | V1 单行含 split | 10 / 10 / 12 | 是 |
| 44 | `e2e/verify-notice.py` | V1 单行含 split | 7 / 7 / 9 | 是 |
| 45 | `e2e/verify-notify-toast.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 46 | `e2e/verify-push-lock.py` | V1 单行含 split | 13 / 13 / 15 | 是 |
| 47 | `e2e/verify-push-ui.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 48 | `e2e/verify-quit-backfill.py` | V1 单行含 split | 14 / 14 / 16 | 是 |
| 49 | `e2e/verify-quit-cal-daytip.py` | V1 单行含 split | 20 / 20 / 22 | 是 |
| 50 | `e2e/verify-quit-checkin.py` | V1 单行含 split | 21 / 21 / 23 | 是 |
| 51 | `e2e/verify-quit-multi.py` | V1 单行含 split | 24 / 24 / 26 | 是 |
| 52 | `e2e/verify-quit-pack.py` | V1 单行含 split | 7 / 7 / 9 | 是 |
| 53 | `e2e/verify-quit-page.py` | V1 单行含 split | 17 / 17 / 19 | 是 |
| 54 | `e2e/verify-quit-sum.py` | V1 单行含 split | 8 / 8 / 10 | 是 |
| 55 | `e2e/verify-remind-v33.py` | V2 两行式 | 7 / 8 / 10 | 是 |
| 56 | `e2e/verify-stats-v80.py` | V1 单行含 split | 17 / 17 / 19 | 是 |
| 57 | `e2e/verify-stock-v31.py` | V2 两行式 | 11 / 12 / 50 | 是 |
| 58 | `e2e/verify-stockcheck-v40.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 59 | `e2e/verify-summary-v42.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 60 | `e2e/verify-task-comments.py` | V2 两行式 | 11 / 12 / 14 | 是 |
| 61 | `e2e/verify-task-drawer.py` | V2 两行式 | 12 / 13 / 15 | 是 |
| 62 | `e2e/verify-trend-v41.py` | V2 两行式 | 18 / 19 / 21 | 是 |
| 63 | `e2e/verify-v170.py` | V1 单行含 split | 6 / 6 / 8 | 是 |
| 64 | `e2e/verify-weight-fat.py` | V1 单行含 split | 10 / 10 / 12 | 是 |

## 3. 覆盖 `TODAY` 的脚本（9 个，全部在 exec 之后）

| 文件 | TODAY 行 | 值/类型 |
|---|---|---|
| `e2e/verify-habit-daytip.py` | 28 | `'2026-12-01'` |
| `e2e/verify-habit-month.py` | 45 | `datetime(2026, 10, 25)` |
| `e2e/verify-money-v90.py` | 91 | `date.today()` |
| `e2e/verify-money-v92.py` | 48 | `datetime.now()` |
| `e2e/verify-quit-backfill.py` | 20 | `'2026-11-29'` |
| `e2e/verify-quit-cal-daytip.py` | 28 | `datetime(2026, 11, 30)` |
| `e2e/verify-quit-page.py` | 38 | `datetime(2026, 10, 25)` |
| `e2e/verify-quit-sum.py` | 34 | `datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)` |
| `e2e/verify-stock-v31.py` | 52 | `'2026-10-25'` |

> 结论：9 个全部在 `exec` 之后赋值，构造 board 时用的是默认 `'2026-10-25'`。`_boot.make_board()` 默认值必须钉死 `'2026-10-25'`。先前用 `^TODAY =` 数到 20 个，是因为把 73 个非 exec 脚本算了进来；限定在这 64 个内是 9 个，与 handoff 一致。

## 4. 改前基线存档

| 脚本 | 改前结果 | 退出码 |
|---|---|---|
| `e2e/audit-cmd-contrast.py` | 元素缺失 0 / 低于 WCAG AA 0（无 n/m 汇总行） | 0 |
| `e2e/verify-habit-btn.py` | 35 通过 / 0 失败 | 0 |

## 5. 第 2 批迁移器必须处理的三件事

1. 只替换 open / split / exec 三行，**保留** `sys.argv = [sys.argv[0]]` 与 `_ARGS = sys.argv[1:]`（63 个有此重置，2 个存了 `_ARGS`）。
2. `verify-calendar-v47.py` 的 `open(...)` 跨物理行（V5），正则需跨行匹配。
3. `capture_styles.py` 变量名为 `_b4`/`_code`（V6），单列一条规则。
