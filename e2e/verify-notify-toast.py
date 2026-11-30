# -*- coding: utf-8 -*-
"""右上角通知条（S1）：位置 / 四类语义 / 时长 / 队列 / 去重 / 撤销 / 镜像兼容。

镜像兼容是本轮的重点：#toast 必须继续存在、带 .show、文本一致——
全仓 250 处旧 toast() 调用与 44 处 e2e 断言都靠它，破了就会分不清是谁的问题。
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


def chk(name, ok, detail=''):
    global PASS
    if ok:
        PASS += 1
        print('  \u2713 %s' % name)
    else:
        FAILS.append((name, detail))
        print('  \u2717 %s  << %s' % (name, detail))


def bars(pg):
    """当前队列里的通知条（按 DOM 顺序）"""
    return pg.evaluate("""() => Array.from(document.querySelectorAll('#toasts .nbar'))
        .filter(el => !el._dead)
        .map(el => ({
          kind: (el.className.match(/\\b(ok|err|warn|info)\\b/) || ['', ''])[1],
          t1: (el.querySelector('.t1') || {}).textContent || '',
          t2: (el.querySelector('.t2') || {}).textContent || '',
          act: !!el.querySelector('.act'),
          tm: (el.querySelector('.tm') || {}).textContent || '',
          icon: el.querySelectorAll('.ic svg path').length,
          life: el.style.getPropertyValue('--life')
        }))""")


def clear(pg):
    pg.evaluate("""() => { const h = document.getElementById('toasts');
        while (h.firstChild) h.removeChild(h.firstChild); }""")


def fire(pg, kind, t1, t2='', opts='null'):
    pg.evaluate("([k,a,b,o]) => window.__lbNotify(k,a,b,o)", [kind, t1, t2])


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

    print('\n[1] 容器与位置')
    geo = pg.evaluate("""() => {
        const h = document.getElementById('toasts');
        const m = document.getElementById('toast');
        const cs = getComputedStyle(h), ms = getComputedStyle(m);
        return {has: !!h, pos: cs.position, top: cs.top, right: cs.right, z: cs.zIndex,
                width: Math.round(h.getBoundingClientRect().width),
                mirror: m.classList.contains('mirror'), display: ms.display,
                mw: Math.round(m.getBoundingClientRect().width),
                live: m.getAttribute('aria-live')};
    }""")
    chk('#toasts 容器存在', geo['has'])
    chk('固定右上角 top 72 / right 16', geo['pos'] == 'fixed' and geo['top'] == '72px' and geo['right'] == '16px',
        '%s %s %s' % (geo['pos'], geo['top'], geo['right']))
    chk('宽 340', geo['width'] == 340, str(geo['width']))
    chk('z-index 900（高于抽屉 810）', geo['z'] == '900', geo['z'])
    chk('#toast 是镜像且未 display:none', geo['mirror'] and geo['display'] != 'none',
        '%s / %s' % (geo['mirror'], geo['display']))
    chk('镜像缩到 1px（视觉隐藏仍可播报）', geo['mw'] == 1, str(geo['mw']))
    chk('镜像是 aria-live=polite', geo['live'] == 'polite', str(geo['live']))

    print('\n[2] 四类语义')
    for k, label in [('ok', '成功'), ('err', '失败'), ('warn', '警告'), ('info', '信息')]:
        clear(pg)
        fire(pg, k, label + '标题', label + '副文')
        got = bars(pg)
        chk('%s：一条且 class 正确' % label, len(got) == 1 and got[0]['kind'] == k, str(got))
        chk('%s：主副文案都在' % label,
            got and got[0]['t1'] == label + '标题' and got[0]['t2'] == label + '副文', str(got))
        chk('%s：有 SVG 图标' % label, got and got[0]['icon'] > 0, str(got))
        chk('%s：时刻显示符合规则' % label,
            got and ((bool(got[0]['tm']) == (k in ('ok', 'err')))), str(got))

    print('\n[3] 旧 toast() 与 #toast 镜像')
    clear(pg)
    pg.evaluate("() => window.__lbToast('旧调用文本')")
    pg.wait_for_timeout(120)
    mir = pg.evaluate("""() => { const m = document.getElementById('toast');
        return {show: m.classList.contains('show'), txt: m.textContent}; }""")
    chk('镜像带 .show（旧断言依赖）', mir['show'])
    chk('镜像文本与提示一致', mir['txt'] == '旧调用文本', mir['txt'])
    got = bars(pg)
    chk('旧调用落到 info 类', len(got) == 1 and got[0]['kind'] == 'info', str(got))
    pg.wait_for_timeout(3600)
    chk('3.6s 后镜像收起', not pg.evaluate(
        "() => document.getElementById('toast').classList.contains('show')"))

    print('\n[4] 时长分档')
    clear(pg)
    fire(pg, 'ok', '成功条')
    pg.wait_for_timeout(3100)
    chk('成功条 3.1s 仍在', len(bars(pg)) == 1)
    pg.wait_for_timeout(600)
    chk('成功条 3.7s 已消失', len(bars(pg)) == 0)
    fire(pg, 'err', '失败条', '网络超时')
    pg.wait_for_timeout(3600)
    chk('失败条 3.6s 仍在（5s 档）', len(bars(pg)) == 1, str(bars(pg)))
    pg.wait_for_timeout(1700)
    chk('失败条 5.3s 已消失', len(bars(pg)) == 0)

    print('\n[5] 队列上限与去重')
    clear(pg)
    for i in range(5):
        fire(pg, 'info', '第 %d 条' % (i + 1))
    got = bars(pg)
    chk('连发 5 条只留 3 条', len(got) == 3, str([g['t1'] for g in got]))
    chk('留下的是最后 3 条', [g['t1'] for g in got] == ['第 3 条', '第 4 条', '第 5 条'],
        str([g['t1'] for g in got]))
    clear(pg)
    fire(pg, 'ok', '同文案')
    fire(pg, 'ok', '同文案')
    pg.wait_for_timeout(80)
    chk('同文案去重为 1 条', len(bars(pg)) == 1, str(len(bars(pg))))

    print('\n[6] 撤销动作')
    clear(pg)
    pg.evaluate("""() => { window.__hit = 0;
        window.__lbNotify('ok', '任务已删除', '「标题」已移出看板', {
          life: 5000,
          act: { label: '撤销', fn: function () { window.__hit = 1; } }
        }); }""")
    pg.wait_for_timeout(120)
    got = bars(pg)
    chk('带动作的条有按钮', got and got[0]['act'], str(got))
    chk('有动作时不显示时刻', got and not got[0]['tm'], str(got))
    chk('动作条是 5s 档', got and got[0]['life'] == '5s', str(got))
    pg.click('#toasts .nbar .act')
    pg.wait_for_timeout(300)
    chk('点撤销回调执行', pg.evaluate("() => window.__hit") == 1)
    chk('点完立即收起', len(bars(pg)) == 0)

    print('\n[7] 悬停暂停')
    clear(pg)
    fire(pg, 'ok', '悬停测试')
    pg.hover('#toasts .nbar')
    pg.wait_for_timeout(3700)
    chk('悬停 3.7s 仍在（倒计时暂停）', len(bars(pg)) == 1, str(len(bars(pg))))
    pg.mouse.move(10, 10)
    pg.wait_for_timeout(3600)
    chk('移开后按剩余时间走完', len(bars(pg)) == 0)

    print('\n[8] 失败类不加重试')
    clear(pg)
    fire(pg, 'err', '保存失败', '网络超时，改动还在本地')
    pg.wait_for_timeout(120)
    txt = pg.locator('#toasts .nbar').inner_text()
    chk('失败副文不出现「重试」', '重试' not in txt, txt.replace('\n', ' '))
    chk('失败有原因副文', '网络超时' in txt, txt.replace('\n', ' '))

    print('\n[9] 手机 ≤720 顶部整宽')
    mctx = br.new_context(viewport={'width': 390, 'height': 844})
    mpg = mctx.new_page()
    mpg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    mpg.wait_for_timeout(700)
    mgeo = mpg.evaluate("""() => { const h = document.getElementById('toasts');
        const cs = getComputedStyle(h);
        return {top: cs.top, left: cs.left, right: cs.right,
                width: Math.round(h.getBoundingClientRect().width)}; }""")
    chk('手机 top 12 / 左右 12', mgeo['top'] == '12px' and mgeo['left'] == '12px' and mgeo['right'] == '12px', str(mgeo))
    chk('手机整宽（390-24=366）', mgeo['width'] == 366, str(mgeo['width']))
    mctx.close()

    print('\n[10] 控制台')
    chk('无 JS 报错', not errs, '; '.join(errs[:3]))

    ctx.close()
    br.close()

print('\n通过 %d 项，失败 %d 项' % (PASS, len(FAILS)))
for n, d in FAILS:
    print(' - %s  << %s' % (n, d))
sys.exit(1 if FAILS else 0)
