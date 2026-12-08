# -*- coding: utf-8 -*-
"""待办评论与动态（v276）：任务类型精简 / 字段归位 / 评论增删改 / 系统日志 / 搜索。

沿用 verify-batch4 的 mock（含 task_log_add / task_log_list 路由与 TASK_LOGS 内存）。
"""
import io
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
head = io.open(os.path.join(ROOT, 'e2e', 'verify-batch4.py'), encoding='utf-8').read()
head = head.split('with sync_playwright() as p:')[0]
sys.argv = [sys.argv[0]]
exec(head)

PASS = 0
FAILS = []


def rec(name, ok, detail=''):
    global PASS
    if ok:
        PASS += 1
        print('  \u2713 %s' % name)
    else:
        FAILS.append((name, detail))
        print('  \u2717 %s  << %s' % (name, detail))


def q(pg, sel):
    return pg.evaluate("""(s) => { const el = document.querySelector(s); return el ? el.textContent.trim() : null; }""", sel)


def clear_toasts(pg):
    pg.evaluate("""() => { const h = document.getElementById('toasts'); if (h) while (h.firstChild) h.removeChild(h.firstChild); }""")


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(600)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)
    pg.click('[data-nav="board"]')
    pg.wait_for_timeout(600)

    print('\n[1] 任务类型精简 + 字段归位')
    pg.click('[data-act="task-new"]')
    pg.wait_for_timeout(500)
    opts = pg.evaluate("[...document.querySelectorAll('#task-form [name=\"repeat\"] option')].map(o=>o.value)")
    rec('任务类型只剩 none/monthly', opts == ['none', 'monthly'], str(opts))
    rec('时长在主体 .tk-props2', pg.evaluate("!!document.querySelector('.tk-props2 [name=\"duration\"]')"))
    rec('任务类型在主体 .tk-props2', pg.evaluate("!!document.querySelector('.tk-props2 [name=\"repeat\"]')"))
    rec('提醒折叠区无「时间与类型」', pg.evaluate("(function(){var d=document.querySelector('#task-form details');return d?(d.innerText.indexOf('时间与类型')<0):null;})()"))
    rec('提醒折叠区无「每周几」', pg.evaluate("!(document.querySelector('#task-form details [data-repeat-for=weekly]'))"))
    # 选「每月」后出现「每月几号」
    pg.select_option('#task-form [name="repeat"]', 'monthly')
    pg.wait_for_timeout(150)
    rec('选每月后出现「每月几号」', pg.evaluate("(function(){var el=document.querySelector('#task-form [data-repeat-for=monthly]');return !!el && getComputedStyle(el).display!=='none';})()"))

    print('\n[2] 新建 + 评论增删改')
    pg.select_option('#task-form [name="repeat"]', 'none')
    pg.fill('#task-form [name="title"]', '清理内存')
    clear_toasts(pg)
    pg.click('#task-form button[type="submit"]')
    pg.wait_for_timeout(900)
    rec('保存后回详情态', pg.evaluate("!!document.getElementById('task-drawer') && !document.getElementById('task-form')"))
    rec('详情有「评论与动态」区块', pg.evaluate("!!document.getElementById('task-tl')"))
    rec('详情有评论输入框', pg.evaluate("!!document.getElementById('task-cm-input')"))

    clear_toasts(pg)
    pg.fill('#task-cm-input', '清了浏览器缓存约 200MB')
    pg.click('#task-cm-send')
    pg.wait_for_timeout(400)
    rec('发评论后出现 1 条评论', pg.evaluate("document.querySelectorAll('#task-tl .tk-tl-cm').length") == 1,
        str(pg.evaluate("document.querySelectorAll('#task-tl .tk-tl-cm').length")))
    rec('时间线显示「创建了任务」日志', '创建了任务' in (q(pg, '#task-tl') or ''), q(pg, '#task-tl'))

    # 编辑评论
    pg.hover('#task-tl .tk-tl-cm')
    pg.wait_for_timeout(120)
    pg.click('#task-tl [data-cm-edit]')
    pg.wait_for_timeout(200)
    rec('编辑态出现 textarea', pg.evaluate("!!document.querySelector('#task-tl .tk-cm-edit')"))
    pg.fill('#task-tl .tk-cm-edit', '清了缓存和 Cookie')
    pg.click('#task-tl [data-cm-save]')
    pg.wait_for_timeout(400)
    rec('编辑评论生效', 'Cookie' in (q(pg, '#task-tl .tk-tl-cm .tk-cm-text') or ''),
        q(pg, '#task-tl .tk-tl-cm .tk-cm-text'))

    # 删除评论
    pg.hover('#task-tl .tk-tl-cm')
    pg.wait_for_timeout(120)
    pg.click('#task-tl [data-cm-del]')
    pg.wait_for_timeout(300)
    rec('删除评论后清空', pg.evaluate("document.querySelectorAll('#task-tl .tk-tl-cm').length") == 0)

    print('\n[3] 系统日志埋点（mock TASK_LOGS）')
    pg.wait_for_timeout(500)
    types = [x.get('type') for x in TASK_LOGS]
    rec('新建写入 create 日志', 'create' in types, str(types))
    # 标为完成 -> status
    pg.click('#task-drawer [data-act="task-done-toggle"]')
    # v308 起抽屉里有过渡动画，播完才进回调 save()/render()/taskLogAdd()；
    # 之后还要 POST task_log_add → GET task_log_list 回读 → refreshTaskTimeline 重绘。
    # 四段异步串联，原来固定等 700ms 不够（实测约 1.2s）——改成等条件，最多 8s。
    try:
        pg.wait_for_function(
            "() => { const el = document.getElementById('task-tl');"
            " return !!(el && el.textContent.indexOf('完成了任务') >= 0); }",
            timeout=8000)
    except Exception:
        pass   # 超时就让下面的断言给出失败详情，别在这里吞掉信息
    types = [x.get('type') for x in TASK_LOGS]
    rec('标为完成写入 status 日志', 'status' in types, str(types))
    rec('时间线显示「完成了任务」', '完成了任务' in (q(pg, '#task-tl') or ''), q(pg, '#task-tl'))

    print('\n[4] 搜索命中任务评论')
    # 先给任务加一条评论
    pg.fill('#task-cm-input', '特别关键词 zzzcomment')
    pg.click('#task-cm-send')
    pg.wait_for_timeout(400)
    pg.keyboard.press('Escape')   # 关抽屉（详情态 ESC 直接关）
    pg.wait_for_timeout(300)
    pg.keyboard.press('Control+k')
    pg.wait_for_timeout(300)
    pg.fill('#search-input', 'zzzcomment')
    pg.wait_for_timeout(400)
    body = pg.evaluate("(document.getElementById('search-body')||{}).innerText")
    rec('搜索结果含「任务评论」来源标注', bool(body) and '任务评论' in body, (body or '')[:120])

    print('\n[5] 拖拽换列写 status 日志（v277 补埋点）')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)   # 关搜索
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)   # 关抽屉（若仍开）
    before = len(TASK_LOGS)
    pg.drag_and_drop('.task[data-id="t2"]', '.col[data-status="done"] .col-body')
    pg.wait_for_timeout(900)
    drag_logs = [x for x in TASK_LOGS[before:] if x.get('type') == 'status']
    rec('拖拽 t2 到已完成列产生 status 日志', len(drag_logs) >= 1, str(drag_logs))

    print('\n[6] 控制台')
    rec('无 JS 报错', not errs, str(errs))

    br.close()

print('\n===== 待办评论与动态：%d 通过 / %d 失败 =====' % (PASS, len(FAILS)))
if FAILS:
    for n, d in FAILS:
        print('  FAIL', n, '::', d)
    sys.exit(1)
