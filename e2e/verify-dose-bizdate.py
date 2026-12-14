# -*- coding: utf-8 -*-
"""阶段 4 批 D-b 验证：C1 债务级通知白名单 + C5 服药库存按业务日期。

C1 · debts 白名单此前只有 id/name/type/balance/start/apr/min/due/note/u，
     写入端 assets/ui/money.js:1235–1247 写的 notify / notifyPlan / notifyNote
     下一次 normalizeState(core.js:676) / repairBackup(core.js:488) /
     任一 normalizeMoney(money()) 写回就被洗掉，api/schedule.php:1150 与 :1182
     永远只读到「缺省」。

C5 · medStockUsed 原先拿 e.at（操作时刻）与基线时刻比，与业务日期无关：
     补记基线之前那天的药会按「现在」扣，预记明天的药会立即扣。
     改后口径（2026-12-14 裁决）：
       biz > baseDay                  → 扣
       biz == baseDay 且 at > base    → 扣（与改前一致）
       biz < baseDay                  → 不扣
       biz > today                    → 不扣（预记）
       无 bizDate（存量）              → 回退按 at（与改前逐字一致）
     不给 doses 加墓碑：撤销仍是 undoDose 的 delete。
"""
import json
import os
import re
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动）

srv, port, board, stats = boot()

TODAY = '2026-10-25'
PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ %s' % name)
    else:
        FAIL += 1
        FAILS.append((name, detail))
        print('  ✗ %s  << %s' % (name, detail))


def login(pg):
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(600)
    if pg.locator('[data-act="cloud-login"]').count() == 0:
        pg.wait_for_timeout(2600)
        return
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(400)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2600)


def nav(pg, v, w=900):
    pg.evaluate("""v => { const b=document.querySelector('[data-nav="'+v+'"]'); if(b) b.click(); }""", v)
    pg.wait_for_timeout(w)


def debt0(pg):
    """读本地 state 里第一笔债的三个债务级通知字段。"""
    return pg.evaluate("""() => {
        const d = (LB.state.money && LB.state.money.debts || [])[0];
        if (!d) return null;
        return {
            id: d.id, name: d.name, due: d.due,
            hasNotify: Object.prototype.hasOwnProperty.call(d, 'notify'),
            notify: d.notify,
            hasPlan: Object.prototype.hasOwnProperty.call(d, 'notifyPlan'),
            channels: d.notifyPlan ? d.notifyPlan.channels : undefined,
            hasNote: Object.prototype.hasOwnProperty.call(d, 'notifyNote'),
            note: d.notifyNote
        };
    }""")


def stock_of(pg, name='阿莫西林'):
    """读药品行上的库存标签里的数字（medStockLabel → medStockRemain → medStockUsed）。"""
    txt = pg.evaluate("""nm => {
        const row=[...document.querySelectorAll('.med-row')].find(x=>x.textContent.indexOf(nm)>=0);
        return row ? (row.querySelector('.med-row-stock')||{}).textContent||'' : '';
    }""", name)
    m = re.search(r'剩\s*([0-9.]+)', txt)
    return (float(m.group(1)) if m else None), txt


def set_stock(pg, base_ms, doses):
    """把 m_long1 的基线与 doses 整体替换后重渲染药品页。"""
    pg.evaluate("""([baseMs, doses]) => {
        const m = (LB.state.meds||[]).find(x => x.id === 'm_long1');
        m.stockBase = 30;
        m.stockBaseAt = baseMs;
        m.stockReview = false;
        m.doseAmount = 1;
        m.doseUnit = '片';
        m.times = ['08:00', '20:00'];
        m.status = 'active';
        LB.state.doses = doses;
    }""", [base_ms, doses])
    # LB.ui.health 没有 render；重渲染走主 nav（点一次切走再切回，确保整页重建）
    nav(pg, 'stats', 350)
    nav(pg, 'meds', 650)


def ms_of(pg, y, mo, d, h, mi):
    """本地时区的毫秒时间戳（在页面里算，避免 Python/浏览器时区口径不一致）。"""
    return pg.evaluate("([y,mo,d,h,mi]) => new Date(y, mo-1, d, h, mi, 0).getTime()", [y, mo, d, h, mi])


def iso_of(pg, y, mo, d, h, mi):
    return pg.evaluate("([y,mo,d,h,mi]) => new Date(y, mo-1, d, h, mi, 0).toISOString()", [y, mo, d, h, mi])


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    # 假时钟停在 2026-10-25 12:00 —— todayStr() 与「现在」都稳定
    pg.clock.install(time=datetime(2026, 10, 25, 12, 0, 0))
    login(pg)

    # ================================================================ C1
    print('[C1] 债务级通知三字段不被 normalizeMoney 洗掉')
    nav(pg, 'money')
    pg.evaluate("""() => { const b=document.querySelector('[data-act="money-debt-new"]'); if(b) b.click(); }""")
    pg.wait_for_timeout(700)
    pg.fill('#money-form [name="name"]', '批D-b测试债')
    pg.fill('#money-form [name="balance"]', '10000')
    pg.fill('#money-form [name="due"]', '5')
    # 提醒三件套在 <details class="debt-fold"> 里，默认收起 → 先展开
    pg.evaluate("""() => {
        const f = document.getElementById('money-form');
        const d = f.querySelector('details.debt-fold');
        if (d) d.open = true;
    }""")
    pg.wait_for_timeout(300)
    pg.fill('#money-form [name="notifyNote"]', '先还最低再考虑多还')
    print('    [探针] 提交前表单态:', json.dumps(pg.evaluate("""() => {
        const f = document.getElementById('money-form');
        const sw = f.querySelector('[data-role="debt-notify-switch"]');
        return {
            due: f.querySelector('[name="due"]').value,
            swOn: sw ? sw.classList.contains('on') : null,
            swLocked: sw ? sw.classList.contains('locked') : null,
            checked: [...f.querySelectorAll('[data-channel]')].map(c => c.dataset.channel + '=' + c.checked)
        };
    }"""), ensure_ascii=False))
    # 长弹窗里 click 会「执行但不落到元素」，提交一律用 requestSubmit
    pg.evaluate("""() => { document.getElementById('money-form').requestSubmit(); }""")
    pg.wait_for_timeout(2200)

    d = debt0(pg)
    chk('新建后 state 里有三字段',
        d and d['hasNotify'] and d['hasPlan'] and d['hasNote'],
        json.dumps(d, ensure_ascii=False))
    chk('due=5 且开关默认未开 → notify === false（填还款日只解锁，不自动开）',
        d and d['notify'] is False, json.dumps(d, ensure_ascii=False))
    chk('渠道按提交时的勾选状态保存（勾选态见探针，属既有 UI 行为，非本批范围）',
        d and d['hasPlan'] and isinstance(d['channels'], list), json.dumps(d, ensure_ascii=False))
    chk('notifyNote 原样保存', d and d['note'] == '先还最低再考虑多还', json.dumps(d, ensure_ascii=False))

    # 改成「开关关 + 渠道全不勾」：直接改 state 再触发一次 money 写操作
    # （money.js 的 normalizeMoney(money()) 写回路径），验证空数组与 false 都不被洗掉。
    nav(pg, 'money')
    pg.evaluate("""() => {
        const d = LB.state.money.debts[0];
        d.notify = false;
        d.notifyPlan = { channels: [] };
        LB.state.moneyAt = Date.now();
    }""")
    pg.evaluate("""() => { const b=document.querySelector('[data-act="money-notify-save"]'); if(b) b.click(); }""")
    pg.wait_for_timeout(1500)
    d = debt0(pg)
    chk('关闭开关后 notify === false（不是被洗掉）', d and d['notify'] is False, json.dumps(d, ensure_ascii=False))
    chk('空渠道数组被保留（不是丢键）', d and d['hasPlan'] and d['channels'] == [],
        json.dumps(d, ensure_ascii=False))

    # 判据 1：设一次 → 同步 → 刷新 → 仍在（normalizeState 路径）
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2800)
    d = debt0(pg)
    chk('刷新后 notify === false 仍在', d and d['notify'] is False, json.dumps(d, ensure_ascii=False))
    chk('刷新后空渠道数组仍在', d and d['hasPlan'] and d['channels'] == [], json.dumps(d, ensure_ascii=False))
    chk('刷新后 notifyNote 仍在', d and d['note'] == '先还最低再考虑多还', json.dumps(d, ensure_ascii=False))

    # 判据 2：任一 money 写操作（normalizeMoney(money()) 写回路径）后仍在
    nav(pg, 'money')
    pg.evaluate("""() => { const b=document.querySelector('[data-act="money-notify-save"]'); if(b) b.click(); }""")
    pg.wait_for_timeout(1500)
    d = debt0(pg)
    chk('money 写操作后三字段仍在',
        d and d['notify'] is False and d['hasPlan'] and d['channels'] == []
        and d['note'] == '先还最低再考虑多还', json.dumps(d, ensure_ascii=False))

    # 判据 3：导出再导入仍在
    exported = pg.evaluate("""() => JSON.stringify(LB.state.money)""")
    pg.evaluate("""raw => { LB.state.money = JSON.parse(raw); LB.state.moneyAt = Date.now(); }""", exported)
    pg.evaluate("""() => { const b=document.querySelector('[data-act="money-notify-save"]'); if(b) b.click(); }""")
    pg.wait_for_timeout(1500)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(2800)
    d = debt0(pg)
    chk('导出再导入 + 刷新后三字段仍在',
        d and d['notify'] is False and d['hasPlan'] and d['channels'] == []
        and d['note'] == '先还最低再考虑多还', json.dumps(d, ensure_ascii=False))

    # 源码断言：白名单确实带了三字段（注释掉那行必红）
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    chk('源码：debts 白名单含 notify / notifyPlan / notifyNote',
        "notify: due > 0 ? d.notify !== false : false" in src
        and 'if (np) rec.notifyPlan = np;' in src
        and "notifyNote: String(d.notifyNote || '').slice(0, 60)" in src)
    chk('源码：notify 用 !== false 而不是 !!（服务端 ?? true）',
        'notify: due > 0 ? d.notify !== false : false' in src
        and "notify: !!d.notify" not in src)

    # ================================================================ C5
    print('\n[C5] 服药库存按业务日期扣减')
    nav(pg, 'meds')
    base_today = ms_of(pg, 2026, 10, 25, 10, 0)      # 基线登记：今天 10:00
    base_old = ms_of(pg, 2026, 10, 20, 10, 0)        # 基线登记：5 天前 10:00
    at_now = iso_of(pg, 2026, 10, 25, 12, 0)         # 操作时刻：现在
    at_0800 = iso_of(pg, 2026, 10, 25, 8, 0)         # 今天 08:00
    at_old = iso_of(pg, 2026, 10, 24, 12, 0)

    def one(biz, at):
        e = {'at': at}
        if biz is not None:
            e['bizDate'] = biz
        return {TODAY: {'m_long1': {'08:00': e}}}

    # 判据 1：补记基线之前那天的药 → 不扣（基线里已经算过那天）
    set_stock(pg, base_today, one('2026-10-24', at_now))
    v, raw = stock_of(pg)
    chk('判据1 补记基线前那天（biz=10-24 < base=10-25）→ 不扣，剩 30', v == 30.0, '%s | %s' % (v, raw))

    # 判据 2：预记明天 → 不立即扣
    set_stock(pg, base_today, one('2026-10-26', at_now))
    v, raw = stock_of(pg)
    chk('判据2 预记明天（biz=10-26 > today）→ 不扣，剩 30', v == 30.0, '%s | %s' % (v, raw))

    # 判据 3：当天正常服药 → 与改前完全一致（扣）
    set_stock(pg, base_today, one('2026-10-25', at_now))
    v, raw = stock_of(pg)
    chk('判据3 当天正常服药（biz=base 且 at>base）→ 扣，剩 29', v == 29.0, '%s | %s' % (v, raw))

    # 判据 5（裁决新增）：基线今天 10:00 + 今天 08:00 的记录 → 改前改后都不扣
    set_stock(pg, base_today, one('2026-10-25', at_0800))
    v, raw = stock_of(pg)
    chk('判据5 基线今天10:00 + 今天08:00记录 → 不扣，剩 30', v == 30.0, '%s | %s' % (v, raw))

    # 判据 4：存量老数据（无 bizDate）→ 回退 at，与改前一致
    set_stock(pg, base_today, one(None, at_now))
    v, raw = stock_of(pg)
    chk('判据4 存量无 bizDate，at>base → 扣，剩 29（与改前一致）', v == 29.0, '%s | %s' % (v, raw))
    set_stock(pg, base_today, one(None, at_0800))
    v, raw = stock_of(pg)
    chk('判据4 存量无 bizDate，at<=base → 不扣，剩 30（与改前一致）', v == 30.0, '%s | %s' % (v, raw))

    # 分支覆盖：biz > baseDay 且 <= today → 扣
    set_stock(pg, base_old, one('2026-10-24', at_old))
    v, raw = stock_of(pg)
    chk('分支 biz>baseDay（base=10-20, biz=10-24）→ 扣，剩 29', v == 29.0, '%s | %s' % (v, raw))
    set_stock(pg, base_old, one('2026-10-26', at_now))
    v, raw = stock_of(pg)
    chk('分支 biz>today（base=10-20, biz=10-26）→ 不扣，剩 30', v == 30.0, '%s | %s' % (v, raw))

    # 撤销仍是 delete，不引入墓碑
    src2 = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    chk('源码：doses 未引入 deletedAt 墓碑', 'doses' in src2 and 'deletedAt' not in src2.split('function medStockUsed')[1][:1200])

    # takeDose 写 bizDate
    chk('源码：takeDose 写 bizDate 且保留 at',
        'rec.bizDate = String(d);' in src2 and "const rec = { at: new Date().toISOString() };" in src2)

    print('\n[错误汇总]')
    chk('全程无 JS 异常', len(errs) == 0, json.dumps(errs[:3], ensure_ascii=False))

    print('\n===== 批 D-b：%d 通过 / %d 失败 =====' % (PASS, FAIL))
    for n, dd in FAILS:
        print('  - %s | %s' % (n, dd))
    ctx.close()
    br.close()

sys.exit(1 if FAIL else 0)
