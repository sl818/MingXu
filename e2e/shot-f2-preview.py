# -*- coding: utf-8 -*-
"""阶段 4 批 F2 预览：before（1fb7fa7 代码面）与 after（终态）同脚本拍图并生成单文件离线对比页。

输出（均不入库）：
  e2e/shots/f2/before/*.jpg
  e2e/shots/f2/after/*.jpg
  _preview-阶段4-F2-通知抽屉-2026-12-16.html
"""
import base64
import io
import json
import os
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403
import _boot as B  # noqa: E402

SHOTS = os.path.join(ROOT, 'e2e', 'shots', 'f2')
BEFORE_ROOT = os.path.join(os.environ.get('TEMP', r'C:\Users\slgzs\AppData\Local\Temp'), 'f2-before')
if not os.path.isfile(os.path.join(BEFORE_ROOT, 'index.html')):
    BEFORE_ROOT = r'C:\Users\slgzs\AppData\Local\Temp\f2-before'

STATES = [
    ('desktop_light_meds_closed', '桌面 1440 · 明 · 板块页（用药）· 抽屉关', 'desktop', 'light', 1440, 900),
    ('desktop_light_meds_open', '桌面 1440 · 明 · 板块页（用药）· 抽屉开', 'desktop', 'light', 1440, 900),
    ('desktop_light_today_closed', '桌面 1440 · 明 · 今日页 · 入口默认布局', 'desktop', 'light', 1440, 900),
    ('desktop_light_today_open', '桌面 1440 · 明 · 今日页 · 抽屉开', 'desktop', 'light', 1440, 900),
    ('desktop_light_today_custom', '桌面 1440 · 明 · 今日页 · 自定义布局', 'desktop', 'light', 1440, 900),
    ('desktop_light_matrix', '桌面 1440 · 明 · 矩阵 6 列', 'desktop', 'light', 1440, 900),
    ('desktop_dark_meds_closed', '桌面 1440 · 暗 · 板块页（用药）· 抽屉关', 'desktop', 'dark', 1440, 900),
    ('desktop_dark_today_open', '桌面 1440 · 暗 · 今日页 · 抽屉开', 'desktop', 'dark', 1440, 900),
    ('desktop_dark_matrix', '桌面 1440 · 暗 · 矩阵 6 列', 'desktop', 'dark', 1440, 900),
    ('mobile_light_today_closed', '移动 390 · 明 · 今日页入口', 'mobile', 'light', 390, 844),
    ('mobile_light_today_open', '移动 390 · 明 · 今日页抽屉', 'mobile', 'light', 390, 844),
    ('mobile_dark_today_open', '移动 390 · 暗 · 今日页抽屉', 'mobile', 'dark', 390, 844),
]


def init_script(theme):
    return ("try{localStorage.setItem('lifeboard.layout','flat');"
            "localStorage.setItem('lifeboard.skin','paper');"
            "localStorage.setItem('lifeboard.theme.mode','%s')}catch(e){}" % theme)


def snap(pg, name, outdir):
    pg.screenshot(path=os.path.join(outdir, name + '.jpg'), type='jpeg', quality=72)


def capture(root, outdir):
    os.makedirs(outdir, exist_ok=True)
    B.DOC = root
    srv, port = start()
    try:
        with sync_playwright() as pw:
            br = pw.chromium.launch(channel='chrome', headless=True)
            for name, label, kind, theme, w, h in STATES:
                kw = {'viewport': {'width': w, 'height': h}}
                if kind == 'mobile':
                    kw.update({'has_touch': True, 'is_mobile': True, 'device_scale_factor': 2})
                ctx = br.new_context(**kw)
                ctx.add_init_script(init_script(theme))
                pg = ctx.new_page()
                pg.set_default_timeout(10000)
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
                pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
                login(pg, port)
                pg.wait_for_timeout(650)
                if name in ('desktop_light_meds_closed', 'desktop_dark_meds_closed'):
                    go(pg, 'meds'); pg.wait_for_timeout(350)
                elif name in ('desktop_light_meds_open',):
                    go(pg, 'meds'); pg.wait_for_timeout(350)
                    e = pg.locator('[data-act="notify-drawer-open"]')
                    if e.count() > 0:
                        e.first.click(); pg.wait_for_timeout(800)
                elif name in ('desktop_light_today_closed', 'mobile_light_today_closed'):
                    go(pg, 'today'); pg.wait_for_timeout(400)
                elif name in ('desktop_light_today_open', 'desktop_dark_today_open', 'mobile_light_today_open', 'mobile_dark_today_open'):
                    go(pg, 'today'); pg.wait_for_timeout(400)
                    e = pg.locator('.today-layout-bar [data-act="notify-drawer-open"]')
                    if e.count() == 0:
                        e = pg.locator('[data-act="notify-drawer-open"]')
                    if e.count() > 0:
                        e.first.click(); pg.wait_for_timeout(850)
                elif name == 'desktop_light_today_custom':
                    go(pg, 'today'); pg.wait_for_timeout(400)
                    ed = pg.locator('[data-act="today-edit"]')
                    if ed.count() > 0:
                        ed.first.click(); pg.wait_for_timeout(350)
                        sz = pg.locator('.tl-panel [data-act="today-size"][data-id="hero"][data-size="compact"]')
                        if sz.count() > 0:
                            sz.first.click(); pg.wait_for_timeout(550)
                        done = pg.locator('.tl-bar-acts [data-act="today-edit"]')
                        if done.count() > 0:
                            done.first.click(); pg.wait_for_timeout(350)
                elif name in ('desktop_light_matrix', 'desktop_dark_matrix'):
                    go(pg, 'notifyroute'); pg.wait_for_timeout(800)
                    try:
                        tb = pg.locator('.nr-table')
                        if tb.count() > 0:
                            tb.first.scroll_into_view_if_needed()
                        pg.wait_for_timeout(300)
                    except Exception:
                        pass
                snap(pg, name, outdir)
                ctx.close()
            br.close()
    finally:
        stop(srv)


def b64(path):
    data = io.open(path, 'rb').read()
    return 'data:image/jpeg;base64,' + base64.b64encode(data).decode('ascii')


def build_preview():
    before_dir = os.path.join(SHOTS, 'before')
    after_dir = os.path.join(SHOTS, 'after')
    cards = []
    filters = {'全部': 'all', '桌面': 'desktop', '移动': 'mobile', '明': 'light', '暗': 'dark'}
    cur_dir = ''  # #6195 placeholder
    for name, label, kind, theme, w, h in STATES:
        bp = os.path.join(before_dir, name + '.jpg')
        ap = os.path.join(after_dir, name + '.jpg')
        if not (os.path.isfile(bp) and os.path.isfile(ap)):
            continue
        cards.append('<section class="card" data-k="%s %s">' % (kind, theme) +
            '<h3>' + label + '</h3>' +
            '<div class="pair">' +
              '<figure><figcaption>before · 1fb7fa7</figcaption><img alt="before %s" src="%s"></figure>' % (label, b64(bp)) +
              '<figure><figcaption>after · F2 终态</figcaption><img alt="after %s" src="%s"></figure>' % (label, b64(ap)) +
            '</div></section>')
    body = ''.join(cards)
    html = '''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>阶段 4 批 F2 · 通知抽屉 前后对比</title>
<style>
:root{--bg:#f6f1e7;--surface:#fffdf8;--text:#2b2823;--muted:#6f6a60;--line:#d9cfbd;--accent:#2C68FF;--good:#2f7d5c;--bad:#b23a3a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.65 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
header{padding:26px 24px 10px;max-width:1500px;margin:0 auto}
h1{font-size:22px;margin:0 0 6px}h2{font-size:16px;margin:22px 0 8px}
.lead{color:var(--muted);margin:0 0 8px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.bar button{font:inherit;font-size:12.5px;padding:5px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--text);cursor:pointer}
.bar button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.wrap{max-width:1500px;margin:0 auto;padding:0 24px 40px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px;margin:0 0 16px}
.card h3{font-size:13.5px;margin:0 0 10px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
figure{margin:0;min-width:0}
figcaption{font-size:11.5px;color:var(--muted);margin-bottom:4px}
figure img{width:100%;height:auto;display:block;border:1px solid var(--line);border-radius:8px;background:#fff}
.note{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:0 0 16px}
.note li{margin:3px 0}
table{border-collapse:collapse;width:100%;font-size:12.5px;margin-top:6px}
th,td{border:1px solid var(--line);padding:6px 8px;text-align:left}
th{background:#f1ece2}
code{font-family:ui-monospace,Consolas,monospace;font-size:12px}
@media(max-width:760px){.pair{grid-template-columns:1fr}}
</style></head><body>
<header>
<h1>阶段 4 批 F2 · 通知抽屉 / 12 入口 / 6 渠道矩阵 / 凭证卡 · 前后对比</h1>
<p class="lead">before 基线 1fb7fa7（开工代码面）↔ after F2 终态；同脚本同状态拍摄（视口：桌面 1440×900 / 移动 390×844，明暗两态）。单文件离线自包含，无任何外部资源引用。</p>
<div class="bar" id="bar"></div>
</header>
<div class="wrap">
<div class="note">
<b>改动清单（F2）</b>
<ul>
<li>统一通知抽屉（复用既有 .dw + openModal，不新建遮罩）：全局总控（总闸/三旧渠道/三新凭证卡）、当前板块 6 渠道勾选、免打扰快捷、历史预留位。</li>
<li>12 页入口集中注入：11 板块页 .page-head 末尾 + 今日页 .today-layout-bar 末尾（不包 .today-cell、编辑态可点、quit 空态回退）；shell-remind / .hero-nc-btn 原样并存。</li>
<li>矩阵 3 列 → 6 列（企业微信/邮件/浏览器/钉钉/飞书/Server酱）；各模块弹窗/模块页 UI 渠道补 3 新渠道（6 键）；历史记录渠道中文名。</li>
<li>三新渠道凭证卡（只写不回显，type=password value 恒空；保存/清除确认/测试脱敏；ready=false 禁用；非管理员只读）；A① notify_secret_status 放宽 lb_auth 只读。</li>
<li>C2 五道门 notifyEffectiveFor（总闸 / 免打扰 / 板块 on / 实例 on / 渠道交集）对齐服务端 lb_notify_effective_row；remindItems 条目带 board/channels。</li>
<li>C3 逾期语义五处统一：取消排除、月度重复 taskHitsDay、逾期通知仅 due+1 首日一次、今日待办常驻红色催办、ICS 单次逾期不进 + 月度 DTSTART 对齐 repeatDay。</li>
<li>C4 月度重复任务下一条复制 notify/notifyPlan/notifyTime/起止时间/子任务/评论（深拷贝）+ repeatGenAt；取消完成时已改动的下一条保留。</li>
<li>新增 assets/ui/notify.css（硬编码色值 0、含 reduced-motion 与 coarse 40px 命中区），SW 30→31 / FIXED 34→35；不改 app.css / today.css / theme-v2.css；api/push.php 零改动。</li>
</ul>
</div>
<div class="note">
<b>token / 资源表</b>
<table><thead><tr><th>项</th><th>before</th><th>after</th></tr></thead><tbody>
<tr><td>assets/ui/notify.css</td><td>无</td><td>新建（变量 token，无硬编码色）</td></tr>
<tr><td>SW ASSETS</td><td>30 项</td><td>31 项（+notify.css?v=332）</td></tr>
<tr><td>发布清单 FIXED</td><td>34 项</td><td>35 项（+notify.css）</td></tr>
<tr><td>矩阵列数</td><td>3 渠道（表头 5 列）</td><td>6 渠道（表头 8 列，新 3 键默认 false）</td></tr>
<tr><td>12 页入口</td><td>无</td><td>12 个（统一 data-act=notify-drawer-open + data-board）</td></tr>
<tr><td>接口权限</td><td>notify_secret_status 仅 admin</td><td>status 只读 lb_auth；save/test 仍 lb_admin</td></tr>
<tr><td>评测脚本</td><td>--quick 19 / --full 134</td><td>--quick 20 / --full 141（6 py + 1 PHP）</td></tr>
</tbody></table>
</div>
<div id="cards">__BODY__</div>
</div>
<script>
(function(){
  var defs = __FILTERS__;
  var bar = document.getElementById('bar');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#cards .card'));
  function set(k){
    Array.prototype.forEach.call(bar.children, function(b){ b.classList.toggle('on', b.dataset.k === k); });
    cards.forEach(function(c){ c.style.display = (k === 'all' || c.dataset.k.split(' ').indexOf(k) >= 0) ? '' : 'none'; });
  }
  Object.keys(defs).forEach(function(label, i){
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.dataset.k = defs[label];
    b.addEventListener('click', function(){ set(defs[label]); });
    bar.appendChild(b);
  });
  set('all');
})();
</script>
</body></html>'''
    html = html.replace('__BODY__', body).replace('__FILTERS__', json.dumps(filters, ensure_ascii=False))
    out = os.path.join(ROOT, '_preview-阶段4-F2-通知抽屉-2026-12-16.html')
    io.open(out, 'w', encoding='utf-8', newline='').write(html)
    return out


def main():
    print('capture before...', flush=True)
    capture(BEFORE_ROOT, os.path.join(SHOTS, 'before'))
    print('capture after...', flush=True)
    capture(ROOT, os.path.join(SHOTS, 'after'))
    out = build_preview()
    sz = os.path.getsize(out)
    print('preview:', out, round(sz / 1024 / 1024, 2), 'MB')


if __name__ == '__main__':
    main()
