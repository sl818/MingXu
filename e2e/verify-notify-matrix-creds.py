# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · 矩阵 6 列 + 渠道状态/门禁 + 凭证卡（管理员/非管理员 · 只写不回显）。

用法（完整解释器路径）：python e2e/verify-notify-matrix-creds.py
"""
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403

CT = Checker('矩阵 6 列 + 凭证卡（F2）')
SAMPLE_SECRET = 'https://open.feishu.cn/open-apis/bot/v2/hook/TEST-PLACEHOLDER-123456'


def run_admin(br, port):
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    ctx.grant_permissions(['notifications'], origin='http://127.0.0.1:%d' % port)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
    login(pg, port)
    pg.wait_for_timeout(800)

    print('[1] 矩阵 6 列（表头顺序/11×6/新渠道默认 off/旧 3 渠道回显）')
    go(pg, 'notifyroute')
    pg.wait_for_timeout(800)
    ths = [x.strip() for x in pg.locator('.nrd-matrix .nr-table thead th').all_inner_texts()]
    CT.chk('矩阵表头 6 渠道中文名与顺序',
           ths == ['板块', '启用', '企业微信', '邮件', '浏览器', '钉钉', '飞书', 'Server酱'], ths)
    CT.chk('矩阵表 11 板块 × 6 渠道 = 66 个勾选',
           pg.locator('.nrd-matrix [data-act="notify-board-ch"]').count() == 66,
           pg.locator('.nrd-matrix [data-act="notify-board-ch"]').count())
    on_new = pg.locator('.nrd-matrix [data-act="notify-board-ch"][data-ch="dingtalk"].on,'
                        '.nrd-matrix [data-act="notify-board-ch"][data-ch="feishu"].on,'
                        '.nrd-matrix [data-act="notify-board-ch"][data-ch="scmax"].on').count()
    CT.chk('新 3 渠道默认全部未勾选（老数据缺键=false）', on_new == 0, on_new)
    task_old = {ch: ('on' in (pg.locator('.nrd-matrix [data-b="task"][data-ch="%s"]' % ch).get_attribute('class') or ''))
                for ch in ('wecom', 'mail', 'browser')}
    CT.chk('旧 3 渠道显示/行为不变（task = 企微+邮件+浏览器）',
           task_old == {'wecom': True, 'mail': True, 'browser': True}, task_old)
    # 保存往返 6 键：task.dingtalk 打开
    n0 = len(F2['requests'])
    pg.locator('.nrd-matrix [data-b="task"][data-ch="dingtalk"]').click()
    pg.wait_for_timeout(900)
    saves = [r for r in F2['requests'][n0:] if r.get('a') == 'notify_prefs_save']
    chs = (((saves[-1]['body'].get('boards') if saves else {}) or {}).get('task') or {}).get('channels')
    CT.chk('矩阵保存 POST notify_prefs_save 往返 6 键（dingtalk=true）',
           bool(saves) and isinstance(chs, dict)
           and set(chs.keys()) == {'wecom', 'mail', 'browser', 'dingtalk', 'feishu', 'scmax'}
           and chs.get('dingtalk') is True and chs.get('wecom') is True, chs)
    CT.chk('矩阵格子回显为已勾选',
           'on' in (pg.locator('.nrd-matrix [data-b="task"][data-ch="dingtalk"]').get_attribute('class') or ''))
    pg.locator('.nrd-matrix [data-b="task"][data-ch="dingtalk"]').click()
    pg.wait_for_timeout(700)

    print('\n[2] 凭证卡（管理员）：只写不回显 / 保存 / 清除确认 / 测试成功与 502')
    go(pg, 'meds')
    pg.wait_for_timeout(400)
    pg.locator('[data-act="notify-drawer-open"][data-board="med"]').click()
    pg.wait_for_timeout(1000)
    CT.chk('三张凭证卡（钉钉/飞书/Server酱）',
           pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred]').count() == 3)
    st_texts = {ch: (pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="%s"] .nrd-cred-state' % ch).inner_text() or '')
                for ch in ('dingtalk', 'feishu', 'scmax')}
    CT.chk('凭证状态来自 usable：钉钉可用 / 飞书未配置 / Server酱已配置暂不可用',
           '可用' in st_texts['dingtalk'] and '未配置' in st_texts['feishu'] and '暂不可用' in st_texts['scmax'],
           st_texts)
    inp = pg.locator('#notify-drawer [data-nrd-input="feishu"]')
    CT.chk('输入框 type=password autocomplete=off 且 value 为空',
           inp.count() == 1 and inp.get_attribute('type') == 'password'
           and inp.get_attribute('autocomplete') == 'off' and (inp.get_attribute('value') or '') == '',
           inp.get_attribute('value'))
    CT.chk('placeholder 显示未配置状态', '未配置' in (inp.get_attribute('placeholder') or ''),
           inp.get_attribute('placeholder'))
    CT.chk('帮助文案含「明序」「不支持加签，建议关键词或 IP 白名单」',
           '明序' in (pg.locator('#notify-drawer .nrd-help').inner_text() or '')
           and '不支持加签，建议关键词或 IP 白名单' in (pg.locator('#notify-drawer .nrd-help').inner_text() or ''))
    CT.chk('notifyChannelState 新渠道两态（dingtalk ok / feishu 未配置 / scmax 暂不可用）',
           pg.evaluate("""() => {
               const n = LB.ui.notify;
               return n.notifyChannelState('dingtalk').ok === true
                   && n.notifyChannelState('feishu').ok === false
                   && (n.notifyChannelState('feishu').reason || '').indexOf('还没配置') >= 0
                   && n.notifyChannelState('scmax').ok === false
                   && (n.notifyChannelState('scmax').reason || '').indexOf('不可用') >= 0;
           }"""))

    n0 = len(F2['requests'])
    inp.fill(SAMPLE_SECRET)
    pg.locator('#notify-drawer [data-act="nrd-cred-save"][data-ch="feishu"]').click()
    pg.wait_for_timeout(900)
    saves = [r for r in F2['requests'][n0:] if r.get('a') == 'notify_secret_save']
    CT.chk('保存走 notify_secret_save，请求体 {channel,value}',
           len(saves) == 1 and saves[0]['body'] == {'channel': 'feishu', 'value': SAMPLE_SECRET},
           saves)
    CT.chk('保存后输入框 value 清空且 DOM 无凭证明文',
           pg.locator('#notify-drawer [data-nrd-input="feishu"]').input_value() == ''
           and SAMPLE_SECRET not in (pg.locator('#notify-drawer').inner_html() or ''))
    CT.chk('保存后卡片刷新为已配置·可用（响应只回布尔）',
           '可用' in (pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="feishu"] .nrd-cred-state').inner_text() or '')
           and F2['secret']['feishu'] == {'configured': True, 'usable': True},
           F2['secret'])

    # 清除：二次确认气泡 → clear:true
    pg.locator('#notify-drawer [data-act="nrd-cred-clear"][data-ch="feishu"]').click()
    pg.wait_for_timeout(400)
    CT.chk('清除弹既有确认气泡（data-pop-yes）', pg.locator('[data-pop-yes]').count() >= 1)
    n1 = len(F2['requests'])
    pg.locator('[data-pop-yes]').first.click()
    pg.wait_for_timeout(900)
    clrs = [r for r in F2['requests'][n1:] if r.get('a') == 'notify_secret_save']
    CT.chk('确认后 POST {channel,clear:true}',
           len(clrs) == 1 and clrs[0]['body'] == {'channel': 'feishu', 'clear': True}, clrs)
    CT.chk('清除后卡片显示未配置',
           '未配置' in (pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="feishu"] .nrd-cred-state').inner_text() or '')
           and F2['secret']['feishu'] == {'configured': False, 'usable': False})

    # 测试按钮：成功（脱敏 target）
    pg.locator('#notify-drawer [data-act="nrd-cred-test"][data-ch="dingtalk"]').click()
    pg.wait_for_timeout(900)
    msg_ok = pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="dingtalk"] .nrd-cred-msg').inner_text()
    CT.chk('测试成功显示已发出 + 脱敏目标',
           '已发出' in msg_ok and '已脱敏目标' in msg_ok, msg_ok)
    # 测试失败：502 中文脱敏原因直显
    F2['test_fail']['dingtalk'] = True
    pg.locator('#notify-drawer [data-act="nrd-cred-test"][data-ch="dingtalk"]').click()
    pg.wait_for_timeout(900)
    msg_bad = pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="dingtalk"] .nrd-cred-msg').inner_text()
    CT.chk('测试 502：中文脱敏原因直接展示', '没发出去' in msg_bad and '明序' in msg_bad, msg_bad)
    F2['test_fail']['dingtalk'] = False

    print('\n[3] ready=false：禁用输入/保存/测试并提示加密组件不可用')
    F2['secret_ready'] = False
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(300)
    pg.locator('[data-act="notify-drawer-open"][data-board="med"]').click()
    pg.wait_for_timeout(1000)
    st_rdy = pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="dingtalk"]').inner_text()
    CT.chk('ready=false 显示「加密组件不可用」提示', '加密组件不可用' in st_rdy, st_rdy[:120])
    CT.chk('ready=false 禁用输入/保存/测试',
           pg.locator('#notify-drawer [data-nrd-input="dingtalk"]').is_disabled()
           and pg.locator('#notify-drawer [data-act="nrd-cred-save"][data-ch="dingtalk"]').is_disabled()
           and pg.locator('#notify-drawer [data-act="nrd-cred-test"][data-ch="dingtalk"]').is_disabled())
    F2['secret_ready'] = True
    pg.keyboard.press('Escape')
    pg.wait_for_timeout(200)
    CT.chk('管理员上下文无 JS 异常', len(errs) == 0, errs[:3])
    ctx.close()


def run_non_admin(br, port):
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    ctx.grant_permissions(['notifications'], origin='http://127.0.0.1:%d' % port)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
    login(pg, port)
    pg.wait_for_timeout(800)
    print('\n[4] 非管理员（裁定 A①）：只读状态 + 无编辑控件 + 不调 save/test')
    go(pg, 'notifyroute')
    pg.wait_for_timeout(700)
    CT.chk('非管理员矩阵仍 6 列 66 格', pg.locator('.nrd-matrix [data-act="notify-board-ch"]').count() == 66)
    go(pg, 'meds')
    pg.wait_for_timeout(300)
    pg.locator('[data-act="notify-drawer-open"][data-board="med"]').click()
    pg.wait_for_timeout(1000)
    CT.chk('非管理员看到 3 张凭证卡状态（只读布尔）',
           pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred]').count() == 3
           and '可用' in (pg.locator('#notify-drawer .nrd-cred-card[data-nrd-cred="dingtalk"] .nrd-cred-state').inner_text() or ''))
    CT.chk('非管理员看不到输入/保存/清除/测试控件',
           pg.locator('#notify-drawer .nrd-cred-input').count() == 0
           and pg.locator('#notify-drawer [data-act="nrd-cred-save"]').count() == 0
           and pg.locator('#notify-drawer [data-act="nrd-cred-clear"]').count() == 0
           and pg.locator('#notify-drawer [data-act="nrd-cred-test"]').count() == 0)
    CT.chk('非管理员显示「凭证由管理员配置」',
           '凭证由管理员配置' in (pg.locator('#notify-drawer').inner_text() or ''))
    CT.chk('非管理员确实请求了只读 status（A①）',
           any(r.get('a') == 'notify_secret_status' for r in F2['requests']))
    CT.chk('非管理员未调用 save/test',
           not any(r.get('a') in ('notify_secret_save', 'notify_secret_test') for r in F2['requests']))
    CT.chk('非管理员无 403/JS 异常', len(errs) == 0, errs[:3])
    ctx.close()


def main():
    srv, port = start()
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        run_admin(br, port)
        stop(srv)
        srv, port = start(user={'id': 2, 'email': 'user@example.com', 'display_name': '普通用户', 'is_admin': 0})
        run_non_admin(br, port)
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
