# -*- coding: utf-8 -*-
"""今日页习惯卡 v2 版式：双按钮（未完成 / 完成）+ 徽标 + 次数控件。

历史：本脚本原名「目标 1 次的打卡按钮（v74）」，测的是 v74 那版「单通栏按钮 .habit-done」
（目标 1 次时把 .pip 拉成整条）。习惯卡 2.0 改版后 `.habit-done` 已不存在（全仓 0 处），
现在是每张卡两个按钮：
  · .hc-btn.no   → data-act="habit-no"  文案「未完成」
  · .hc-btn.yes  → data-act="habit-ok"  文案「完成」/「已完成」
目标 1 次与目标多次用同一套按钮，不再靠 .habit-done 区分。
本脚本按当前实现重写（口径：以现有代码为准，不改产品）。
"""
import os, sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
head = open(os.path.join(ROOT, 'e2e', 'verify-batch4.py'), encoding='utf-8').read().split('with sync_playwright() as p:')[0]
sys.argv = [sys.argv[0]]
exec(head)

from playwright.sync_api import sync_playwright

PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ %s' % name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


def cards(pg):
    """今日页习惯卡：名字 / 徽标 / 两个按钮 / 次数 / 格子数 / 是否已完成。"""
    return pg.evaluate("""() => [...document.querySelectorAll('.habit-card.hcard-v2')].map(el => {
        const no = el.querySelector('.hc-btn.no');
        const yes = el.querySelector('.hc-btn.yes');
        const st = el.querySelector('.habit-state');
        const pipn = el.querySelector('.hc-pipn');
        const cnt = el.querySelector('.stepper .habit-count');
        return {
            name: (el.querySelector('.habit-title b') || {}).textContent || '',
            state: st ? (st.textContent || '').trim() : '',
            stateCls: st ? st.className : '',
            noText: no ? (no.textContent || '').trim() : '',
            yesText: yes ? (yes.textContent || '').trim() : '',
            noOn: no ? no.classList.contains('on') : false,
            yesOn: yes ? yes.classList.contains('on') : false,
            noAct: no ? no.dataset.act : '',
            yesAct: yes ? yes.dataset.act : '',
            pips: el.querySelectorAll('.pips .pip').length,
            pipn: pipn ? (pipn.textContent || '').replace(/\\s+/g, '') : '',
            count: cnt ? (cnt.textContent || '').replace(/\\s+/g, '') : '',
            isDone: el.classList.contains('is-done'),
            hasOldBtn: !!el.querySelector('.habit-done')
        };
    })""") if True else []


def card_by(pg, name):
    for c in cards(pg):
        if c['name'] == name:
            return c
    return None


def to_today(pg):
    pg.evaluate("() => { const b=document.querySelector('[data-nav=\"today\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(900)


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1512, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    pg.on('dialog', lambda d: d.accept())
    pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))

    # mock 里：h_run 目标 1（今天已完成）、h_plan 目标 1（今天没打）、h_read 目标 3
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)
    to_today(pg)

    all_cards = cards(pg)
    print('[0] v2 卡结构')
    chk('今日页有习惯卡', len(all_cards) >= 3, f"{len(all_cards)} 张：{[c['name'] for c in all_cards]}")
    chk('旧版 .habit-done 已全部消失（v2 改双按钮）',
        all(not c['hasOldBtn'] for c in all_cards), str([c['name'] for c in all_cards if c['hasOldBtn']]))
    chk('每张卡都有「未完成 / 完成」两个按钮',
        all(c['noAct'] == 'habit-no' and c['yesAct'] == 'habit-ok' for c in all_cards),
        str([(c['name'], c['noAct'], c['yesAct']) for c in all_cards]))
    chk('「未完成」按钮文案统一', all(c['noText'] == '未完成' for c in all_cards),
        str([(c['name'], c['noText']) for c in all_cards]))

    print('[1] 已打卡 / 未打卡两种状态')
    run = card_by(pg, '夜跑')
    plan = card_by(pg, '事项复盘')
    chk('夜跑（mock 今天已打）存在', run is not None, str(run))
    chk('夜跑「完成」按钮在 on 态', bool(run) and run['yesOn'], str(run))
    chk('夜跑「完成」按钮文案是「已完成」', bool(run) and run['yesText'] == '已完成',
        run['yesText'] if run else '')
    chk('夜跑徽标是「今日已完成」', bool(run) and run['state'] == '今日已完成',
        run['state'] if run else '')
    chk('夜跑卡片带 is-done', bool(run) and run['isDone'], str(run))

    chk('事项复盘（mock 今天没打）存在', plan is not None, str(plan))
    chk('事项复盘「完成」按钮不在 on 态', bool(plan) and not plan['yesOn'], str(plan))
    chk('事项复盘「完成」按钮文案是「完成」', bool(plan) and plan['yesText'] == '完成',
        plan['yesText'] if plan else '')
    chk('事项复盘「未完成」按钮不在 on 态', bool(plan) and not plan['noOn'], str(plan))
    chk('事项复盘徽标是「今日待打卡」', bool(plan) and plan['state'] == '今日待打卡',
        plan['state'] if plan else '')
    chk('事项复盘卡片没有 is-done', bool(plan) and not plan['isDone'], str(plan))

    print('[2] 点「完成」→ 打卡')
    pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("事项复盘")) .hc-btn.yes')
    pg.wait_for_timeout(800)
    plan = card_by(pg, '事项复盘')
    chk('徽标变成「今日已完成」', bool(plan) and plan['state'] == '今日已完成', plan['state'] if plan else '')
    chk('「完成」按钮进入 on 态', bool(plan) and plan['yesOn'], str(plan))
    chk('卡片进入 is-done', bool(plan) and plan['isDone'], str(plan))

    print('[3] 再点「完成」→ 撤销')
    pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("事项复盘")) .hc-btn.yes')
    pg.wait_for_timeout(800)
    plan = card_by(pg, '事项复盘')
    chk('徽标回到「今日待打卡」', bool(plan) and plan['state'] == '今日待打卡', plan['state'] if plan else '')
    chk('「完成」按钮退出 on 态', bool(plan) and not plan['yesOn'], str(plan))
    chk('卡片退出 is-done', bool(plan) and not plan['isDone'], str(plan))

    print('[4] 点「未完成」→ 记为未完成（区别于待打卡）')
    pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("事项复盘")) .hc-btn.no')
    pg.wait_for_timeout(800)
    plan = card_by(pg, '事项复盘')
    chk('徽标变成「今日未完成」', bool(plan) and plan['state'] == '今日未完成', plan['state'] if plan else '')
    chk('「未完成」按钮进入 on 态', bool(plan) and plan['noOn'], str(plan))
    chk('「未完成」后卡片不带 is-done', bool(plan) and not plan['isDone'], str(plan))
    # 复原，避免影响后续
    pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("事项复盘")) .hc-btn.no')
    pg.wait_for_timeout(700)
    chk('再点「未完成」可撤销回待打卡',
        bool(card_by(pg, '事项复盘')) and card_by(pg, '事项复盘')['state'] == '今日待打卡',
        str(card_by(pg, '事项复盘')))

    print('[5] 目标 >= 2 的卡仍是格子（不受双按钮影响）')
    read = card_by(pg, '读书')
    chk('读书有 3 个格子', bool(read) and read['pips'] == 3, str(read))
    chk('读书次数显示 0/3 或 3/3 形式', bool(read) and '/' in read['pipn'], read['pipn'] if read else '')
    pg.click('.habit-card.hcard-v2:has(.habit-title b:text-is("读书")) .pip[data-val="1"]')
    pg.wait_for_timeout(700)
    read = card_by(pg, '读书')
    chk('点第 1 格记 1 页（次数变 1/3）', bool(read) and read['pipn'].startswith('1/'), read['pipn'] if read else '')

    print('[6] 历史日期也能改')
    pg.evaluate("() => document.querySelector('[data-act=\"date-shift\"][data-delta=\"-1\"]').click()")
    pg.wait_for_timeout(800)
    old = card_by(pg, '事项复盘')
    chk('昨天那天的卡也有双按钮', bool(old) and old['noAct'] == 'habit-no', str(old))
    # v261 有意设计：养成型（daily / weekdays）切到历史日期时，徽标按「这一天做满没有」
    # 直接写「已完成 / 未完成」，**不带「当日」前缀**（见 index.html badge 计算第二段）。
    # 「当日」前缀只留给戒除 / 用药 / 周期型这些走默认分支的卡。
    chk('昨天徽标是历史口径（「已完成」或「未完成」，不是「今日…」）',
        bool(old) and old['state'] in ('已完成', '未完成'), old['state'] if old else '')
    chk('历史日期按钮不禁用',
        pg.evaluate("""() => {
            const el = [...document.querySelectorAll('.habit-card.hcard-v2')]
                .find(x => (x.querySelector('.habit-title b')||{}).textContent === '事项复盘');
            const b = el && el.querySelector('.hc-btn.yes');
            return !!b && !b.disabled;
        }"""))
    pg.evaluate("() => document.querySelector('[data-act=\"date-shift\"][data-delta=\"1\"]').click()")
    pg.wait_for_timeout(600)

    print('[7] 按钮尺寸与文案不溢出')
    box = pg.evaluate("""() => {
        const yes = document.querySelector('.habit-card.hcard-v2 .hc-btn.yes');
        const no = document.querySelector('.habit-card.hcard-v2 .hc-btn.no');
        const pick = (b) => {
            if (!b) return null;
            const r = b.getBoundingClientRect();
            const sp = b.querySelector('span');
            const sr = sp ? sp.getBoundingClientRect() : null;
            return {h: Math.round(r.height), w: Math.round(r.width),
                    textW: sr ? Math.round(sr.width) : 0,
                    overflow: sr ? (sr.right > r.right + 1 || sr.left < r.left - 1) : false};
        };
        const acts = document.querySelector('.habit-card.hcard-v2 .hc-acts');
        return {yes: pick(yes), no: pick(no), actsW: acts ? Math.round(acts.getBoundingClientRect().width) : 0};
    }""")
    chk('「完成」按钮有高度（>=28px）', bool(box['yes']) and box['yes']['h'] >= 28, str(box.get('yes')))
    chk('「未完成」按钮有高度（>=28px）', bool(box['no']) and box['no']['h'] >= 28, str(box.get('no')))
    chk('两个按钮文字都没有溢出', not (box['yes'] or {}).get('overflow') and
        not (box['no'] or {}).get('overflow'), str(box))

    chk('无 JS 异常', not errs, str(errs))
    ctx.close()
    br.close()

print()
print('===== 习惯卡 v2 双按钮：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(0 if not FAILS else 1)
