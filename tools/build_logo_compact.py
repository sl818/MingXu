# -*- coding: utf-8 -*-
"""从矢量终版生成「紧凑版」图标与 favicon（v272）。

问题：终版 SVG 的 viewBox 是 1024×1024，但图形只占 x277–747 / y283–737（约 46%），
四周各留 27% 空白 —— 小尺寸下（favicon、侧边栏、落地页）图形显得极小。

做法：把 viewBox 收紧到图形外接正方形 + 6% 内边距，得到一个「图形占比 94%」的紧凑版，
小尺寸场景全部改用它；maskable 仍按规范留安全区（满幅底 + 图形 72%）。

产出：
  icons/logo-compact.svg        紧凑版矢量（favicon / 侧边栏 / 落地页用）
  icons/favicon-32.png          紧凑版 32px 兜底
  icons/icon-192.png            紧凑版（PWA any）
  icons/icon-512.png            紧凑版（PWA any）
  icons/icon-maskable-512.png   满幅渐变底 + 图形 72% 安全区

跑法：python tools/build_logo_compact.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ICON = ROOT / 'icons'
src = (ICON / 'logo.svg').read_text(encoding='utf-8')

# 图形外接框（从 app-icon 路径取）：x 277..747, y 283..737
GX0, GX1, GY0, GY1 = 277.0, 747.0, 283.0, 737.0
side = max(GX1 - GX0, GY1 - GY0)          # 470
pad = side * 0.06                           # 6% 内边距
vb_side = side + pad * 2
cx, cy = (GX0 + GX1) / 2, (GY0 + GY1) / 2
vx, vy = cx - vb_side / 2, cy - vb_side / 2

compact = src.replace(
    'width="1024" height="1024" viewBox="0 0 1024 1024"',
    'width="1024" height="1024" viewBox="%.2f %.2f %.2f %.2f"' % (vx, vy, vb_side, vb_side)
)
(ICON / 'logo-compact.svg').write_text(compact, encoding='utf-8')
print('已写 icons/logo-compact.svg  viewBox=%.1f %.1f %.1f %.1f（图形占比 %.0f%%）'
      % (vx, vy, vb_side, vb_side, side / vb_side * 100))

# 白色图形单独抽出（maskable 用）
white_parts = []
for gid in ('angular-emblem', 'emblem-inner-bars'):
    s0 = src.index('<g id="%s"' % gid)
    s1 = src.index('</g>', s0) + 4
    white_parts.append(src[s0:s1])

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


# maskable：满幅三段渐变底 + 白色图形缩到 72% 居中
safe = 1024 * 0.72
off = (1024 - safe) / 2
bg = ('<defs><linearGradient id="g" x1="0" y1="283" x2="0" y2="737" gradientUnits="userSpaceOnUse">'
      '<stop offset="0" stop-color="#4daaf0"/><stop offset="0.5" stop-color="#2863c8"/>'
      '<stop offset="1" stop-color="#0b2e9b"/></linearGradient></defs>'
      '<rect width="1024" height="1024" fill="url(#g)"/>')
maskable = ('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            + bg + '<g transform="translate(%.1f,%.1f) scale(%.4f)">%s</g></svg>'
            % (off, off, safe / 1024.0, ''.join(white_parts)))

with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    page = br.new_page()
    for size in (32, 192, 512):
        render(page, compact, size, ICON / ('favicon-32.png' if size == 32 else 'icon-%d.png' % size))
    render(page, maskable, 512, ICON / 'icon-maskable-512.png')
    br.close()
print('完成')
