# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · 统一通知抽屉：开/关/ESC/焦点返回、总闸「全站静默」、免打扰快捷、
当前板块 6 渠道回显 + 真实 POST notify_prefs_save（6 键）+ 矩阵同步 + 历史位不碰 notifyLog。
"""
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403

CT = Checker('通知抽屉（F2）')


def main():
    srv, port = start()
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 950})
        ctx.grant_permissions(['notifications'], origin='http://127.0.0.1:%d' % port)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        login(pg, port)
        pg.wait_for_timeout(800)

        print('[1] 打开/关闭/ESC/焦点返回 + 四分区 + 历史位')
        go(pg, 'meds')
        pg.wait_for_timeout(400)
        ent = pg.locator('[data-act="notify-drawer-open"][data-board="med"]')
        CT.chk('用药页存在通知入口（data-board=med）', ent.count() == 1, ent.count())
        log_before = pg.evaluate("() => JSON.stringify(window.__lbNotifyLog.snapshot())")
        ent.click()
        pg.wait_for_timeout(900)
        CT.chk('抽屉打开（#notify-drawer，role=dialog aria-modal）',
               pg.locator('#modal-root #notify-drawer[role="dialog"][aria-modal="true"]').count() == 1)
        CT.chk('复用既有 .dw 抽屉（不新建第二套遮罩）',
               pg.locator('#modal-root .modal-backdrop > .dw.nr-drawer').count() == 1)
        CT.chk('四分区齐全：全局 / 订阅 / 免打扰 / 历史',
               pg.locator('[data-nrd-sec="global"]').count() == 1
               and pg.locator('[data-nrd-sec="subscr"]').count() == 1
               and pg.locator('[data-nrd-sec="quiet"]').count() == 1
               and pg.locator('[data-nrd-history="slot"]').count() == 1)
        CT.chk('历史位只留容器与说明文本（不接 notifyLog）',
               '后续版本' in (pg.locator('[data-nrd-history="slot"]').inner_text() or ''))
        log_after = pg.evaluate("() => JSON.stringify(window.__lbNotifyLog.snapshot())")
        CT.chk('打开抽屉不改 state.notifyLog', log_before == log_after)
        CT.chk('标题/当前板块中文：用药', '用药' in (pg.locator('#notify-drawer .nrd-sub').inner_text() or ''))

        print('\n[2] 当前板块 6 渠道勾选（回显 + POST 6 键 + 矩阵页同步）')
        grid_ch = pg.locator('#notify-drawer .nrd-ch[data-board="med"]')
        CT.chk('当前板块显示 6 个渠道勾选按钮', grid_ch.count() == 6, grid_ch.count())
        labels = [grid_ch.nth(i).inner_text().replace('✓', '').strip() for i in range(grid_ch.count())]
        CT.chk('6 渠道顺序/中文名（企业微信/邮件/浏览器/钉钉/飞书/Server酱）',
               labels == ['企业微信', '邮件', '浏览器', '钉钉', '飞书', 'Server酱'], labels)
        wecom = pg.locator('#notify-drawer .nrd-ch[data-board="med"][data-ch="wecom"]')
        CT.chk('med.wecom 初始回显为勾选', wecom.get_attribute('aria-checked') == 'true')
        nreq = len(F2['requests'])
        wecom.click()
        pg.wait_for_timeout(900)
        posts = [r for r in F2['requests'][nreq:] if r.get('a') == 'notify_prefs_save']
        CT.chk('改勾选触发真实 POST notify_prefs_save', len(posts) >= 1, F2['requests'][nreq:])
        body = posts[-1]['body'] if posts else {}
        chb = ((body.get('boards') or {}).get('med') or {}).get('channels') if body else None
        CT.chk('请求体 boards.med.channels 是 6 键且 wecom=false',
               isinstance(chb, dict) and set(chb.keys()) == {'wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax'}
               and chb.get('wecom') is False and chb.get('browser') is True, chb)
        CT.chk('抽屉回显切换为未勾选',
               pg.locator('#notify-drawer .nrd-ch[data-board="med"][data-ch="wecom"]').get_attribute('aria-checked') == 'false')
        # 再点回来（turningOn 走配置门 + 板块门）
        pg.locator('#notify-drawer .nrd-ch[data-board="med"][data-ch="wecom"]').click()
        pg.wait_for_timeout(900)
        CT.chk('再点开启：回显 on 且落库 true',
               pg.locator('#notify-drawer .nrd-ch[data-board="med"][data-ch="wecom"]').get_attribute('aria-checked') == 'true'
               and F2['boards']['med']['channels']['wecom'] is True,
               F2['boards']['med']['channels'])
        # 关闭抽屉 → 矩阵页同步
        pg.click('#notify-drawer .dw-x')
        pg.wait_for_timeout(500)
        CT.chk('点 ✕ 关闭抽屉', pg.locator('#notify-drawer').count() == 0)
        go(pg, 'notifyroute')
        pg.wait_for_timeout(800)
        mcell = pg.locator('[data-act="notify-board-ch"][data-b="med"][data-ch="wecom"]')
        CT.chk('矩阵页 med/wecom 勾选与抽屉一致（on）', mcell.count() == 1 and 'on' in (mcell.get_attribute('class') or ''))

        print('\n[3] 全局总闸「全站静默」+ 免打扰快捷')
        go(pg, 'meds')
        pg.wait_for_timeout(400)
        pg.locator('[data-act="notify-drawer-open"][data-board="med"]').click()
        pg.wait_for_timeout(700)
        pg.click('[data-act="nrd-global-toggle"]')
        pg.wait_for_timeout(800)
        CT.chk('总闸关 → 抽屉显示「全站静默」',
               pg.locator('#notify-drawer [data-nrd-silent]').count() == 1
               and '全站静默' in (pg.locator('#notify-drawer').inner_text() or ''))
        CT.chk('总闸关 → mock global=false', F2['global'] is False)
        pg.click('[data-act="nrd-global-toggle"]')
        pg.wait_for_timeout(800)
        CT.chk('总闸恢复 → 「全站静默」消失且 global=true',
               pg.locator('#notify-drawer [data-nrd-silent]').count() == 0 and F2['global'] is True)
        pg.click('[data-act="nrd-quiet-toggle"]')
        pg.wait_for_timeout(800)
        CT.chk('免打扰快捷切换 → mock quiet.on=true & 回显 on',
               F2['quiet']['on'] is True
               and pg.locator('#notify-drawer [data-act="nrd-quiet-toggle"]').get_attribute('aria-checked') == 'true')
        pg.click('[data-act="nrd-quiet-toggle"]')
        pg.wait_for_timeout(800)
        CT.chk('免打扰再切换 → mock quiet.on=false', F2['quiet']['on'] is False)

        print('\n[4] 今日页上下文：11 板块 chip 切换')
        pg.click('#notify-drawer .dw-x')
        pg.wait_for_timeout(400)
        go(pg, 'today')
        pg.wait_for_timeout(400)
        pg.locator('[data-act="notify-drawer-open"][data-board="today"]').click()
        pg.wait_for_timeout(800)
        chips = pg.locator('#notify-drawer .nrd-chip')
        CT.chk('今日页抽屉显示 11 个板块 chip', chips.count() == 11, chips.count())
        CT.chk('默认选中 task（待办）', 'is-on' in (pg.locator('#notify-drawer .nrd-chip[data-b="task"]').get_attribute('class') or ''))
        pg.click('#notify-drawer .nrd-chip[data-b="habit"]')
        pg.wait_for_timeout(400)
        CT.chk('点 chip 切换板块上下文 → habit 6 渠道回显',
               pg.locator('#notify-drawer .nrd-ch[data-board="habit"]').count() == 6
               and pg.locator('#notify-drawer .nrd-ch[data-board="habit"][data-ch="browser"]').get_attribute('aria-checked') == 'true')

        print('\n[5] ESC 关闭 + 焦点返回入口')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(400)
        CT.chk('ESC 关闭抽屉', pg.locator('#notify-drawer').count() == 0)
        focused = pg.evaluate("""() => {
            const a = document.activeElement;
            return !!(a && a.getAttribute && a.getAttribute('data-act') === 'notify-drawer-open'
                      && a.getAttribute('data-board') === 'today');
        }""")
        CT.chk('关闭后焦点回到入口按钮', focused)
        CT.chk('无 JS 运行时异常', len(errs) == 0, errs[:3])
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
