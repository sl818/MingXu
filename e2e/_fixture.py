# -*- coding: utf-8 -*-
"""e2e 就绪判定工具 —— 附一次失败的批量尝试记录（2026-12-08）。

## 先说结论：**不要拿它批量替换现有脚本的固定等待**

2026-12-08 实测发现一个硬约束：本项目 **127 个脚本里有 92 个**调用了
`pg.clock.install(...)` 装**假时钟**（为了稳定模拟跨天/跨时段）。Playwright 的
clock mock 会接管 `setTimeout` / `requestAnimationFrame` / `Date`——
`wait_for_function` 正是用 `requestAnimationFrame` 轮询的，**在假时钟下轮询不推进**，
于是它只能干等到超时再抛异常，反而比原来的固定等待更慢更不可靠。

实测证据（`verify-breath.py`，该脚本装了 clock mock）：

| 写法 | 结果 |
|---|---|
| `pg.wait_for_timeout(2600)`（原样） | **38/38 全绿** |
| `login_ready(pg)`（等条件，超时 8s） | exit=1，点不到 `breathing-start` |
| `login_ready(pg, timeout=3000)` | 34/38，仍红 |

批量替换 127 个文件 / 139 处后跑 `--full --jobs 2`：绿 96 / 红 8，其中
`verify-breath` / `verify-water` / `verify-med-carousel` / `verify-med-collapse`
等都是这次改出来的新红。**已全部回退**（`git checkout -- e2e/`）。

## 那这两条数据还算数吗？算

同一轮实测拿到的真实耗时（mock 端记录 API 时序）：

    0.17s  me 请求
    0.23s  login 请求     0.25s  login 响应
    0.28s  load 请求      0.30s  load 响应
    0.99s  save 请求      1.00s  save 响应   ← v317 起登录成功会同步写一次库

**登录全程 1.0 秒完成，而脚本普遍固定等 2.6–3.0 秒**，148 处合计白等约 4 分钟。
全仓 `wait_for_timeout` 共 **2097 处、1904 秒 = 31.7 分钟**（占串行全量 75.4 分钟的 42%）。

这些数字说明「等待是大头」，但**不代表能用等条件替换**——假时钟这个约束挡在前面。

## 什么场景可以用

只适用于**没有 `pg.clock.install(...)` 的脚本**（约 35 个）。即便如此，单独改它们的
收益约 50 秒，不值得为此改动代码。所以本模块**当前没有调用方**，留作：

1. 新写脚本且**不需要假时钟**时，优先用 `login_ready` / `page_ready` / `text_ready`；
2. 记下这个约束，别再重复「用等条件替换固定等待」的尝试。

## 用法（无假时钟时）

    pg.click('form.modal-card button[type="submit"]')
    login_ready(pg)          # 原来：pg.wait_for_timeout(2600)

    go(pg, 'stats')
    page_ready(pg, '.task-stat')        # 原来：pg.wait_for_timeout(1200)

    pg.click('[data-act="task-done-toggle"]')
    text_ready(pg, '#task-tl', '完成了任务')   # 这类异步回填，固定等待本来就不可靠

**注意**：`text_ready` 那一条是例外——`verify-task-comments.py` 已经用
`wait_for_function` 修好了，它**没有** `clock.install`，所以能用。
判断能不能用，先 grep 这个文件有没有 `clock.install`。
"""
import time


def login_ready(pg, timeout=8000, min_main=10000):
    """等登录真正完成（离开 landing 且主内容已渲染）。

    前提：**页面没有装 Playwright 假时钟**（`pg.clock.install`），否则轮询不推进。

    pg        : Playwright Page
    timeout   : 最多等多久（毫秒）
    min_main  : 主区 HTML 长度下限。未登录落地页约 5.7k，登录后约 23.7k
    """
    try:
        pg.wait_for_function(
            """() => {
                const v = (document.body.dataset.view || '');
                if (!v || v === 'landing') return false;
                const m = document.getElementById('main');
                return !!(m && m.innerHTML.length > %d);
            }""" % min_main,
            timeout=timeout)
    except Exception:
        pass   # 吞掉超时，让调用方后续断言给出真实失败信息
    return pg


def page_ready(pg, sel, timeout=8000):
    """等某个选择器出现。前提同上：不要在有假时钟的页面上用。"""
    try:
        pg.wait_for_selector(sel, timeout=timeout, state='attached')
    except Exception:
        pass
    return pg


def text_ready(pg, sel, needle, timeout=8000):
    """等某个元素里出现指定文字。前提同上：不要在有假时钟的页面上用。"""
    try:
        pg.wait_for_function(
            """() => {
                const el = document.querySelector(%r);
                return !!(el && el.textContent.indexOf(%r) >= 0);
            }""" % (sel, needle),
            timeout=timeout)
    except Exception:
        pass
    return pg
