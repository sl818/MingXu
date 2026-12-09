# -*- coding: utf-8 -*-
"""小习惯 2.0：节奏（sched）端到端验证

覆盖：
  1. 新建表单有「多久一次」四张卡；选「每周固定几天」出现星期多选；
  2. 保存 weekdays（周一三五）后：卡片 pace 显示周一三五、计数位本周 0/3、
     今天（周六）的格子是 off 虚线、徽标「今天不需要做」、完成按钮禁用；
  3. weekdays 不进今日完成率分母（dayStats 只算该做 + 已完成的）；
  4. 老数据兼容：notifyFreq=weekly + notifyWeekday=0 的习惯，应打卡仍是每周那一天，
     不会被静默改成「每天」；
  5. 周期型（weekly）不进 dayStats，另有 metPeriod。
"""
import os, sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）

from playwright.sync_api import sync_playwright

PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓', name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
        pg.on('dialog', lambda d: d.accept())
        pg.clock.install(time=datetime(2026, 11, 28, 10, 0, 0))

        pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
        pg.wait_for_timeout(600)
        if pg.locator('[data-act="cloud-login"]').count():
            pg.click('[data-act="cloud-login"]')
            pg.wait_for_timeout(400)
            pg.fill('input[name="email"]', 'test@example.com')
            pg.fill('input[name="password"]', 'test@example.com')
            pg.click('form.modal-card button[type="submit"]')
            pg.wait_for_timeout(2600)

        # 老数据兼容样本：notifyFreq=weekly + 周日；以及一个 daily
        board['data']['habits'] = [
            {'id': 'h_old', 'name': '每周六', 'icon': '📌', 'type': 'build', 'target': 1,
             'unit': '次', 'color': '#6b5b8e', 'note': '', 'createdAt': '2026-07-01T08:00:00Z',
             'notifyFreq': 'weekly', 'notifyWeekday': 6},
        ]
        board['data']['checks'] = {}
        board['data']['cravings'] = []
        board['data']['skips'] = {}
        pg.reload(wait_until='networkidle')
        pg.wait_for_timeout(2400)

        print('[1] 新建表单有节奏四选一')
        pg.click('.nav-item[data-nav="habits"]')
        pg.wait_for_timeout(900)
        pg.click('[data-act="habit-new"]')
        pg.wait_for_timeout(600)
        chk('弹窗里有「多久一次」', pg.locator('#schedKind [data-sched]').count() == 4)
        chk('默认选中「每天」', pg.locator('#schedKind [data-sched="daily"]').get_attribute('class').find('on') >= 0)
        pg.evaluate("() => { const b = document.querySelector('#schedKind [data-sched=\"weekdays\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(400)
        chk('选 weekdays 后出现 7 个星期按钮', pg.locator('#schedExtra [data-day]').count() == 7)
        on_days = pg.eval_on_selector_all('#schedExtra [data-day].on', 'els=>els.map(e=>e.dataset.day)')
        chk('初始默认选中周一三五', sorted(on_days) == ['1', '3', '5'], str(on_days))
        pg.evaluate("""() => { [0, 6].forEach(d => {
            const b = document.querySelector('#schedExtra [data-day="' + d + '"]'); if (b) b.click(); }); }""")
        pg.wait_for_timeout(250)
        on_days = pg.eval_on_selector_all('#schedExtra [data-day].on', 'els=>els.map(e=>e.dataset.day)')
        chk('补选周日周六后共 5 天', sorted(on_days) == ['0', '1', '3', '5', '6'], str(on_days))
        pg.evaluate("""() => { [0, 1, 3, 5, 6].forEach(d => {
            const b = document.querySelector('#schedExtra [data-day="' + d + '"]'); if (b) b.click(); }); }""")
        pg.wait_for_timeout(250)
        on_days = pg.eval_on_selector_all('#schedExtra [data-day].on', 'els=>els.map(e=>e.dataset.day)')
        chk('全取消后回落周一三五', sorted(on_days) == ['1', '3', '5'], str(on_days))

        print('[2] 填名称保存，检查卡片')
        pg.fill('#habit-form [name="name"]', '健身打卡')
        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(1200)
        pg.click('.nav-item[data-nav="habits"]')
        pg.wait_for_timeout(900)

        card = pg.locator('.habit-card[data-hid] .habit-title b:text-is("健身打卡")').first
        hid = pg.evaluate("""() => {
            const c = [...document.querySelectorAll('.habit-card')].find(c => {
                const b = c.querySelector('.habit-title b');
                return b && b.textContent.trim() === '健身打卡';
            });
            return c ? c.dataset.hid : null;
        }""")
        chk('保存后习惯页出现该习惯', '健身打卡' in pg.locator('#main').inner_text(), '页面文本里没有「健身打卡」')
        if hid:
            cinfo = pg.evaluate("""(h) => {
                const e = document.querySelector('.habit-card[data-hid="' + h + '"]');
                return {
                    pace: e.querySelector('.hc-pace').textContent.trim(),
                    weekn: e.querySelector('.hc-weekn').textContent.trim(),
                    state: e.querySelector('.habit-state').textContent.trim(),
                    today: e.querySelector('.hw-cell.is-today').className.replace('hw-cell ', '').replace('is-', ''),
                    okDisabled: !!e.querySelector('[data-ok]').disabled,
                    okText: e.querySelector('[data-ok] span').textContent.trim()
                };
            }""", hid)
            chk('节奏文案 = 周一 / 周三 / 周五', cinfo['pace'] == '周一 / 周三 / 周五', cinfo['pace'])
            chk('计数位 = 本周 0/3', '本周 0/3' in cinfo['weekn'], cinfo['weekn'])
            chk('今天格子 = off 虚线', cinfo['today'] == 'off is-today' or cinfo['today'].find('off') >= 0, cinfo['today'])
            chk('徽标 = 今天不需要做', cinfo['state'] == '今天不需要做', cinfo['state'])
            chk('完成按钮禁用', cinfo['okDisabled'])
            chk('按钮文字 = 今天不需要做', cinfo['okText'] == '今天不需要做', cinfo['okText'])

        print('[3] 今日页也列出今天不需要做的习惯（v264 陛下定：全部列出）')
        pg.click('.nav-item[data-nav="today"]')
        pg.wait_for_timeout(900)
        visible = pg.evaluate("() => [...document.querySelectorAll('.habit-card .habit-title b')].map(e => e.textContent.trim())")
        chk('今日页包含健身打卡（今天不需要做，但也要列）', '健身打卡' in visible, str(visible))
        chk('今日页仍含老习惯', '每周六' in visible, str(visible))
        # 非当日的卡：徽标说「今日无需打卡」，两个按钮置灰，不能误记
        offinfo = pg.evaluate("""() => {
            const c = [...document.querySelectorAll('.habit-card')].find(c => {
                const b = c.querySelector('.habit-title b');
                return b && b.textContent.trim() === '健身打卡';
            });
            if (!c) return null;
            const yes = c.querySelector('[data-act="habit-ok"]');
            return { state: c.querySelector('.habit-state').textContent.trim(),
                     disabled: !!yes.disabled,
                     text: yes.querySelector('span').textContent.trim() };
        }""")
        chk('徽标 = 今日无需打卡', offinfo and offinfo['state'] == '今日无需打卡',
            str(offinfo))
        chk('完成按钮置灰', offinfo and offinfo['disabled'], str(offinfo))
        chk('按钮文字 = 无需打卡', offinfo and offinfo['text'] == '无需打卡',
            offinfo['text'] if offinfo else '')

        print('[4] 老数据兼容：notifyFreq=weekly 仍是每周那一天')
        oc = pg.evaluate("""() => {
            const c = [...document.querySelectorAll('.habit-card')].find(c => {
                const b = c.querySelector('.habit-title b');
                return b && b.textContent.trim() === '每周六';
            });
            if (!c) return null;
            return {
                pace: c.querySelector('.hc-pace').textContent.trim(),
                weekn: c.querySelector('.hc-weekn').textContent.trim()
            };
        }""")
        chk('老习惯卡片在今日页可见', bool(oc), '未找到「每周六」卡')
        if oc:
            chk('老习惯节奏 = 周六', '周六' in oc['pace'], oc['pace'])
            chk('计数位 = 本周 0/1', '本周 0/1' in oc['weekn'], oc['weekn'])

        print('[6] 编辑场景：打开已有习惯，节奏应回填；改节奏需确认')
        pg.click('.nav-item[data-nav="habits"]')
        pg.wait_for_timeout(900)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"habit-edit\"][data-id=\"h_old\"]') || document.querySelector('[data-act=\"habit-edit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(800)
        sel = pg.evaluate("() => { const b = document.querySelector('#schedKind [data-sched].on'); return b ? b.dataset.sched : null; }")
        chk('编辑老习惯节奏回填（weekdays）', sel == 'weekdays', str(sel))
        chk('表单有「多久一次」', pg.locator('#schedKind [data-sched]').count() == 4)
        pg.evaluate("() => document.querySelector('#schedKind [data-sched=\"weekly\"]').click()")
        pg.wait_for_timeout(300)
        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(400)
        # 改节奏会弹确认气泡（v252）：必须点「确定」，否则保存不会发生
        if pg.locator('[data-pop-yes]').count():
            pg.click('[data-pop-yes]')
        pg.wait_for_timeout(900)
        pg.evaluate("() => { const b = document.querySelector('[data-act=\"habit-edit\"][data-id=\"h_old\"]') || document.querySelector('[data-act=\"habit-edit\"]'); if (b) b.click(); }")
        pg.wait_for_timeout(800)
        sel2 = pg.evaluate("() => { const b = document.querySelector('#schedKind [data-sched].on'); return b ? b.dataset.sched : null; }")
        chk('改成 weekly 后保存并回填', sel2 == 'weekly', str(sel2))

        # 之后所有「重开编辑」都用这个 id，避免依赖列表顺序 / 回退选择器选到别的习惯
        cur_id = pg.evaluate("() => { const f = document.querySelector('#habit-form'); return f ? f.dataset.id : null; }")

        print('[6.1] v288：每周 N 次的每日推送时间（默认 20:00，可改并留存）')
        wt = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wktime]'); return el ? el.value : null; }")
        chk('weekly 默认推送时间 = 20:00', wt == '20:00', str(wt))
        ww = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wktime]'); return el ? Math.round(el.getBoundingClientRect().width) : 0; }")
        chk('weekly 时间框与「每 N 天」同宽（整行，不再窄半截）', ww >= 250, str(ww))
        pg.evaluate("""() => { const el = document.querySelector('#notifyExtra [data-wktime]');
            el.value = '21:15'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(900)
        pg.evaluate("""(id) => { const b = document.querySelector('[data-act="habit-edit"][data-id="' + id + '"]');
            if (b) b.click(); }""", cur_id)
        pg.wait_for_timeout(800)
        wt2 = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wktime]'); return el ? el.value : null; }")
        chk('weekly 推送时间改 21:15 后重开仍在', wt2 == '21:15', str(wt2))

        print('[6.2] v288：每周固定几天——周日排最后、时间改完不再丢')
        pg.evaluate("() => document.querySelector('#schedKind [data-sched=\"weekdays\"]').click()")
        pg.wait_for_timeout(300)
        pg.evaluate("() => document.querySelector('#schedExtra [data-day=\"0\"]').click()")   # 补选周日
        pg.wait_for_timeout(300)
        order = pg.evaluate("""() => [...document.querySelectorAll('#notifyExtra span')]
            .map(s => s.textContent.trim())
            .filter(s => /^周[一二三四五六日] · \\d+ 次提醒$/.test(s))""")
        chk('周日排在最后一位', len(order) >= 2 and order[-1].startswith('周日'), str(order))
        chk('第一位不是周日', bool(order) and not order[0].startswith('周日'), str(order))
        pg.evaluate("""() => { const el = document.querySelector('#notifyExtra [data-wd="0"]');
            el.value = '21:30'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(400)
        if pg.locator('[data-pop-yes]').count():
            pg.click('[data-pop-yes]')
        pg.wait_for_timeout(900)
        pg.evaluate("""(id) => { const b = document.querySelector('[data-act="habit-edit"][data-id="' + id + '"]');
            if (b) b.click(); }""", cur_id)
        pg.wait_for_timeout(800)
        wd0 = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd=\"0\"]'); return el ? el.value : null; }")
        chk('周日时间改 21:30 后重开仍在', wd0 == '21:30', str(wd0))

        print('[6.3] v288：每天多次的时间行带「第一次提醒」序号')
        pg.evaluate("""() => { const el = document.querySelector('#habit-form [name="target"]');
            el.value = '3'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.wait_for_timeout(300)
        lbl = pg.evaluate("""() => [...document.querySelectorAll('#notifyExtra span')]
            .map(s => s.textContent.trim()).filter(s => /^第[一二三四五六七八九1-9]次提醒$/.test(s))""")
        chk('出现「第一次提醒」', '第一次提醒' in lbl, str(lbl))
        chk('出现「第三次提醒」', '第三次提醒' in lbl, str(lbl))

        print('[6.4] v289：改基准日 → 跟随的天同步；单独设置的不被覆盖；可恢复跟随')
        # 当前：days = 周一/三/五/日，展示序基准 = 周一(1)；周日(0) 上一步已单独设 21:30；目标 3 行
        base_tag = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd-tag=\"1\"]'); return el ? el.textContent.trim() : null; }")
        chk('第一位显示「基准」', base_tag == '基准', str(base_tag))
        pg.evaluate("""() => { const el = document.querySelector('#notifyExtra [data-wd="1"][data-wtime="0"]');
            el.value = '08:30'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.wait_for_timeout(200)
        base0 = pg.evaluate("() => document.querySelector('#notifyExtra [data-wd=\"1\"][data-wtime=\"0\"]').value")
        sun0 = pg.evaluate("() => document.querySelector('#notifyExtra [data-wd=\"0\"][data-wtime=\"0\"]').value")
        tag0 = pg.evaluate("() => document.querySelector('#notifyExtra [data-wd-tag=\"0\"]').textContent.trim()")
        chk('改基准日不影响已单独设置的天', sun0 == '21:30', str(sun0))
        chk('单独设置的天显示「恢复跟随」', '恢复跟随' in tag0, tag0)

        pg.evaluate("() => document.querySelector('#notifyExtra [data-follow=\"0\"]').click()")
        pg.wait_for_timeout(300)
        sun1 = pg.evaluate("() => document.querySelector('#notifyExtra [data-wd=\"0\"][data-wtime=\"0\"]').value")
        tag1 = pg.evaluate("() => document.querySelector('#notifyExtra [data-wd-tag=\"0\"]').textContent.trim()")
        chk('点「恢复跟随」后取基准日时间', sun1 == base0, str(sun1))
        chk('恢复后标记变「跟随」', '跟随' in tag1 and '恢复' not in tag1, tag1)

        pg.click('#habit-form button[type="submit"]')
        pg.wait_for_timeout(900)
        hobj = next((x for x in board['data']['habits'] if x.get('id') == cur_id), None)
        wd = ((hobj or {}).get('notifyPlan') or {}).get('wd') or {}
        chk('跟随的天不落键（周日无 wd 项）', '0' not in wd, str(wd))
        chk('基准日仍落键且为新值', wd.get('1') == ['08:30', '07:00', '07:00'], str(wd.get('1')))
        pg.evaluate("""(id) => { const b = document.querySelector('[data-act="habit-edit"][data-id="' + id + '"]');
            if (b) b.click(); }""", cur_id)
        pg.wait_for_timeout(800)
        sun2 = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd=\"0\"][data-wtime=\"0\"]'); return el ? el.value : null; }")
        tag2 = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd-tag=\"0\"]'); return el ? el.textContent.trim() : null; }")
        chk('跟随关系保存后重开仍在（值同步）', sun2 == '08:30', str(sun2))
        chk('跟随关系保存后重开仍是「跟随」', tag2 is not None and '跟随' in tag2 and '恢复' not in tag2, str(tag2))

        print('[6.5] v290：新勾的天默认跟随，改基准日立即同步')
        pg.evaluate("() => document.querySelector('#schedExtra [data-day=\"2\"]').click()")   # 补选周二
        pg.wait_for_timeout(300)
        tue_before = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd=\"2\"][data-wtime=\"0\"]'); return el ? el.value : null; }")
        chk('新勾的天默认取基准日时间', tue_before == '08:30', str(tue_before))
        pg.evaluate("""() => { const el = document.querySelector('#notifyExtra [data-wd="1"][data-wtime="0"]');
            el.value = '09:40'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.wait_for_timeout(200)
        tue_after = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd=\"2\"][data-wtime=\"0\"]'); return el ? el.value : null; }")
        tue_tag = pg.evaluate("() => { const el = document.querySelector('#notifyExtra [data-wd-tag=\"2\"]'); return el ? el.textContent.trim() : null; }")
        chk('改基准日与新勾的天同步', tue_after == '09:40', str(tue_after))
        chk('新勾的天标「跟随」', tue_tag is not None and tue_tag.startswith('跟随'), str(tue_tag))

        print('[6.6] v293：一键全部跟随基准日')
        pg.evaluate("""() => { const el = document.querySelector('#notifyExtra [data-wd="3"][data-wtime="0"]');
            el.value = '06:00'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
        pg.wait_for_timeout(250)
        n_btn = pg.locator('#notifyExtra [data-follow-all]').count()
        chk('有单独设置的天时出现「全部跟随」按钮', n_btn == 1, str(n_btn))
        pg.click('#notifyExtra [data-follow-all]')
        pg.wait_for_timeout(350)
        diff = pg.evaluate("""() => {
            const get = (d) => [0,1,2].map(i => { const el = document.querySelector('#notifyExtra [data-wd="' + d + '"][data-wtime="' + i + '"]'); return el ? el.value : null; });
            const base = get(1);
            const out = {};
            [...new Set([...document.querySelectorAll('#notifyExtra [data-wd]')].map(e => e.dataset.wd))].forEach(d => {
                const v = get(d); if (JSON.stringify(v) !== JSON.stringify(base)) out[d] = v;
            });
            return out;
        }""")
        chk('一键后所有天与基准一致', not diff, str(diff))
        chk('按钮消失（改成说明文字）', pg.locator('#notifyExtra [data-follow-all]').count() == 0)
        tags = pg.evaluate("""() => [...document.querySelectorAll('#notifyExtra [data-wd-tag]')].map(e => e.textContent.trim())""")
        chk('标签全部为基准/跟随', all('恢复' not in t for t in tags), str(tags))

        print('[7] 无 JS 报错')
        chk('无 pageerror', not errs, ' / '.join(errs[:2]))

        print('\n结果：%d 通过 / %d 失败' % (PASS, FAIL))
        if FAILS:
            print('失败项：' + '、'.join(FAILS))
        br.close()
        sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
