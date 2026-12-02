# -*- coding: utf-8 -*-
"""用矢量终版 icons/logo.svg 渲染整套图标资源（v271）。

为什么不用位图反推：SVG 是设计终版，路径是矢量的——边缘没有插值毛边，
渐变也精确。渲染走浏览器（Playwright），透明底保留。

产出：
  icons/icon-192.png        圆角方块 + 透明角（PWA any）
  icons/icon-512.png        同上
  icons/icon-maskable-512.png  满幅蓝底 + 白色图形缩到安全区（Android 裁圆用）
  icons/favicon-32.png      标签页兜底（老浏览器不认 SVG 时用）

跑法：python tools/build_logo_svg.py
"""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ICON = ROOT / 'icons'
svg_text = (ICON / 'logo.svg').read_text(encoding='utf-8')

# 白色图形（emblem + 两条横条）单独一份，用于 maskable 的安全区版本
white_parts = []
for gid in ('angular-emblem', 'emblem-inner-bars'):
    start = svg_text.index('<g id="%s"' % gid)
    end = svg_text.index('</g>', start) + len('</g>')
    white_parts.append(svg_text[start:end])
white_svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
             + ''.join(white_parts) + '</svg>')

HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
#stage{width:%(size)dpx;height:%(size)dpx}
#stage svg{width:100%%;height:100%%;display:block}
</style></head><body><div id="stage">%(svg)s</div></body></html>"""


def render(page, svg, size, out):
    page.set_viewport_size({'width': size, 'height': size})
    page.set_content(HTML % {'size': size, 'svg': svg})
    page.wait_for_timeout(120)
    page.locator('#stage').screenshot(path=str(out), omit_background=True)
    print('已写', out.name)


with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    page = br.new_page()
    for size in (32, 192, 512):
        render(page, svg_text, size, ICON / ('favicon-32.png' if size == 32 else 'icon-%d.png' % size))

    # maskable：满幅渐变底（沿用 SVG 的三段渐变）+ 白色图形缩到 66% 安全区
    bg_svg = """<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4daaf0"/><stop offset="0.5" stop-color="#2863c8"/>
        <stop offset="1" stop-color="#0b2e9b"/></linearGradient></defs>
      <rect width="1024" height="1024" fill="url(#g)"/></svg>"""
    safe = 676  # 1024 × 66%
    off = (1024 - safe) // 2
    composite = ("""<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">"""
                 + bg_svg[bg_svg.index('<defs>'):bg_svg.index('</svg>')]
                 + '<g transform="translate(%d,%d) scale(%.5f)">%s</g></svg>'
                 % (off, off, safe / 1024.0, ''.join(white_parts)))
    render(page, composite, 512, ICON / 'icon-maskable-512.png')
    br.close()
print('完成')
