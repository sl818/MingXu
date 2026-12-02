# -*- coding: utf-8 -*-
"""PWA 图标：按 SVG 原比例重出「圆角方块 + 透明四周」（v273）。

背景：v272 把留白裁到 89%，圆角被顶到画布边缘，PWA 图标看起来就是「一整片蓝 + 一个 M」。
陛下要求：按 SVG 等比例放大、保留圆角、不要满片蓝。

做法：viewBox 仍以图形外接正方形为中心，只调整内边距，得到不同「图形占比」。
本脚本输出三档对比图（46% / 68% / 76%），并把默认档（76%）落到 icon-192 / icon-512。

跑法：python tools/build_pwa_icon.py
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ICON = ROOT / 'icons'
src = (ICON / 'logo.svg').read_text(encoding='utf-8')

# 图形外接框（app-icon 路径）：x 277..747, y 283..737
GX0, GX1, GY0, GY1 = 277.0, 747.0, 283.0, 737.0
side = max(GX1 - GX0, GY1 - GY0)   # 470
cx, cy = (GX0 + GX1) / 2, (GY0 + GY1) / 2


def svg_with_ratio(ratio):
    """ratio = 图形占画布的比例（0.46 = 原稿留白，0.89 = v272 的紧凑版）"""
    vb = side / ratio
    vx, vy = cx - vb / 2, cy - vb / 2
    return src.replace(
        'width="1024" height="1024" viewBox="0 0 1024 1024"',
        'width="1024" height="1024" viewBox="%.2f %.2f %.2f %.2f"' % (vx, vy, vb, vb)
    )


HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
#stage{width:%(size)dpx;height:%(size)dpx}
#stage svg{width:100%%;height:100%%;display:block}
</style></head><body><div id="stage">%(svg)s</div></body></html>"""

RATIOS = {'46%（原稿留白）': 0.46, '68%': 0.68, '76%（默认）': 0.76, '89%（v272 紧凑）': 0.89}

with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    page = br.new_page()

    # 1) 三档对比图
    page.set_viewport_size({'width': 1100, 'height': 300})
    cells = ''.join(
        '<div style="text-align:center;font:12px/1.6 -apple-system,Segoe UI,sans-serif;color:#333">'
        '<div style="width:220px;height:220px;background:#eef1f6;border-radius:14px;overflow:hidden">'
        '<div style="width:220px;height:220px">%s</div></div>'
        '<div style="margin-top:8px">%s</div></div>'
        % (svg_with_ratio(r).replace('width="1024" height="1024"', 'width="220" height="220"'), name)
        for name, r in RATIOS.items())
    page.set_content(
        '<body style="margin:0;padding:22px;background:#fff;display:flex;gap:26px">%s</body>' % cells)
    page.wait_for_timeout(300)
    page.screenshot(path=str(ROOT / 'docs/images/logo-pwa-ratios.png'), full_page=True)
    print('已写 docs/images/logo-pwa-ratios.png')

    # 2) 落默认档（76%）到 PWA 用的两档
    for size in (192, 512):
        page.set_viewport_size({'width': size, 'height': size})
        page.set_content(HTML % {'size': size, 'svg': svg_with_ratio(0.76)})
        page.wait_for_timeout(120)
        page.locator('#stage').screenshot(path=str(ICON / ('icon-%d.png' % size)), omit_background=True)
        print('已写 icons/icon-%d.png（图形占比 76%%）' % size)

    # 3) maskable：Android 会把它裁成圆形/圆角方，所以必须满幅不透明。
    #    底色用启动背景色 #f3eee4（不是一片蓝），中间放同一个圆角方块 —— 裁切后
    #    看到的是「浅底 + 蓝圆角方块」，与 any 图标视觉统一。
    # v274：manifest 已不再声明 maskable（它会强制满幅底，主屏必然多一圈白/米边）。
    # 这份文件只作兼容保留：满幅渐变蓝、无浅底，万一被某环境读取也不会出现白圈。
    mask_page = '''<body style="margin:0;width:512px;height:512px;display:grid;place-items:center">
<div style="width:512px;height:512px;background:linear-gradient(180deg,#4daaf0,#2863c8 50%%,#0b2e9b);
display:grid;place-items:center"><div style="width:368px;height:368px">%(svg)s</div></div></body>'''
    page.set_viewport_size({'width': 512, 'height': 512})
    page.set_content(mask_page % {'svg': svg_with_ratio(0.76).replace(
        'width="1024" height="1024"', 'width="368" height="368"')})
    page.wait_for_timeout(200)
    page.screenshot(path=str(ICON / 'icon-maskable-512.png'))
    print('已写 icons/icon-maskable-512.png（#f3eee4 底 + 圆角方块）')
    br.close()
