# -*- coding: utf-8 -*-
"""导出一套完整的 logo 资源包（含 SVG 与各尺寸 PNG + 适用范围说明）。

输出到桌面独立文件夹，不动站点里的 icons/。

用法：
    python tools/export_logo_kit.py [输出目录]
    默认：C:\\Users\\<用户>\\Desktop\\明序-logo-套件
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ICON = ROOT / 'icons'
src = (ICON / 'logo.svg').read_text(encoding='utf-8')

GX0, GX1, GY0, GY1 = 277.0, 747.0, 283.0, 737.0
side = max(GX1 - GX0, GY1 - GY0)          # 470
cx, cy = (GX0 + GX1) / 2, (GY0 + GY1) / 2

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / 'Desktop' / '明序-logo-套件'
SVG_DIR, PNG_DIR = OUT / 'svg', OUT / 'png'
SVG_DIR.mkdir(parents=True, exist_ok=True)
PNG_DIR.mkdir(parents=True, exist_ok=True)


def ratio_svg(ratio, size=None):
    """按图形占画布比例产出 SVG；size 给定时改写 width/height 属性"""
    vb = side / ratio
    vx, vy = cx - vb / 2, cy - vb / 2
    s = src.replace('width="1024" height="1024" viewBox="0 0 1024 1024"',
                    'width="1024" height="1024" viewBox="%.2f %.2f %.2f %.2f"' % (vx, vy, vb, vb))
    if size:
        s = s.replace('width="1024" height="1024"', 'width="%d" height="%d"' % (size, size), 1)
    return s


# 三个 SVG 变体：原稿留白 / 紧凑（小尺寸）/ PWA 圆角
(SVG_DIR / 'logo-original.svg').write_text(src, encoding='utf-8')
(SVG_DIR / 'logo-compact.svg').write_text(ratio_svg(0.89), encoding='utf-8')
(SVG_DIR / 'logo-pwa.svg').write_text(ratio_svg(0.76), encoding='utf-8')

# 白色图形（angular-emblem + 两条横条），满幅版只叠它——不要内层圆角方块，否则 iOS 裁圆后是"双层圆角"
white_parts = []
for gid in ('angular-emblem', 'emblem-inner-bars'):
    a = src.index('<g id="%s"' % gid)
    b = src.index('</g>', a) + 4
    white_parts.append(src[a:b])
WHITE = ''.join(white_parts)

# 满幅不透明版（iOS / Windows 磁贴 / 邮件文档）——iOS 会把透明填黑，必须不透明
FULL = """<body style="margin:0;width:%(size)dpx;height:%(size)dpx;background:linear-gradient(180deg,#4daaf0,#2863c8 50%%,#0b2e9b);display:grid;place-items:center">
<svg width="%(size)d" height="%(size)d" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
<g transform="translate(512,510) scale(%(scale)s) translate(-512,-510)">%(white)s</g></svg></body>"""
# 透明版
CLEAR = """<body style="margin:0;padding:0;background:transparent">
<div id="stage" style="width:%(size)dpx;height:%(size)dpx">%(svg)s</div></body>"""

PLAN = [
    # 文件名, 尺寸, 图形占比, 是否满幅不透明
    ('favicon-16.png', 16, 0.89, False),
    ('favicon-32.png', 32, 0.89, False),
    ('favicon-48.png', 48, 0.89, False),
    ('apple-touch-icon-180.png', 180, 0.76, True),
    ('android-192.png', 192, 0.76, False),
    ('android-512.png', 512, 0.76, False),
    ('maskable-512.png', 512, 0.72, True),
    ('ms-tile-150.png', 150, 0.76, True),
    ('logo-1024.png', 1024, 0.76, True),
    ('logo-clear-512.png', 512, 0.76, False),
]

with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    page = br.new_page()
    for name, size, ratio, full in PLAN:
        page.set_viewport_size({'width': size, 'height': size})
        inner = int(size * 0.96)
        s = ratio_svg(ratio, inner)
        if full:
            page.set_content(FULL % {'size': size, 'scale': 1.65, 'white': WHITE})
            page.wait_for_timeout(150)
            page.screenshot(path=str(PNG_DIR / name))
        else:
            page.set_content(CLEAR % {'size': size, 'svg': s})
            page.wait_for_timeout(150)
            page.locator('#stage').screenshot(path=str(PNG_DIR / name), omit_background=True)
        print('  已写 png/%s  %d×%d' % (name, size, size))
    br.close()

README = """# 明序 Logo 资源包

生成日期：2026-12-02　｜　来源：`明序logo设计资料/终版/-logo-1-.svg`（已去豆包水印）
主色：渐变 `#4daaf0 → #2863c8 → #0b2e9b`；图形：白色 M 形波峰 + 两条横线

---

## 一、SVG（矢量，任意尺寸不糊）

| 文件 | 图形占比 | 适用 |
|---|---|---|
| `svg/logo-original.svg` | 46%（原稿留白） | 设计稿对接、印刷排版、需要原比例的场景 |
| `svg/logo-compact.svg` | 89%（裁白） | 小尺寸位图导出源；网页内 logo（侧边栏、落地页） |
| `svg/logo-pwa.svg` | 76%（圆角留白） | PWA 安装图标源；需要看到圆角的方形场景 |

> 说明：图形在原稿画布里只占 46%，四周留白多。直接用小尺寸会显得很小，
> 所以另做了 89% 与 76% 两个「收紧版」。

## 二、PNG 位图

| 文件 | 尺寸 | 底 | 适用 |
|---|---|---|---|
| `png/favicon-16.png` | 16×16 | 透明 | 浏览器标签页（小标签） |
| `png/favicon-32.png` | 32×32 | 透明 | 浏览器标签页、书签栏 |
| `png/favicon-48.png` | 48×48 | 透明 | Windows 桌面快捷方式、部分书签 |
| `png/apple-touch-icon-180.png` | 180×180 | **不透明** | iOS「添加到主屏幕」（iOS 会自己加圆角，且**透明会被填黑**） |
| `png/android-192.png` | 192×192 | 透明四角 | Android 主屏 / PWA 安装图标（any） |
| `png/android-512.png` | 512×512 | 透明四角 | PWA 安装包主图 / 应用商店素材 |
| `png/maskable-512.png` | 512×512 | 满幅渐变 | Android 自适应图标（maskable，系统裁切成圆形/圆角方） |
| `png/ms-tile-150.png` | 150×150 | 不透明 | Windows 磁贴 / 开始菜单固定 |
| `png/logo-1024.png` | 1024×1024 | 不透明 | 文档、邮件正文、PPT、印刷小图 |
| `png/logo-clear-512.png` | 512×512 | 透明四角 | 页面内展示、需要透明背景的排版 |

## 三、三条容易踩的坑

1. **iOS 图标不能透明**：`apple-touch-icon` 带透明通道时，iOS 会把透明部分**填成黑色**。
   本套件里 iOS/Windows/文档用的都是不透明满幅版。
2. **maskable 必须满幅**：它会被系统裁成圆形或圆角方形，透明边会被乱填。
   代价是「圆角由系统决定」，你自己的圆角保不住——想要自己的圆角，就别声明 maskable，只用 any。
3. **小尺寸要收紧留白**：16~48px 用 89% 版；如果直接用原稿（46%），M 形会小到看不清。

## 四、按平台怎么挑

| 平台 | 用哪个 |
|---|---|
| 浏览器标签页 | favicon-32（+ 16 兜底）、SVG 优先 |
| iOS 主屏 | apple-touch-icon-180 |
| Android 主屏 / PWA | android-192 + android-512（要系统裁切就用 maskable-512） |
| Windows 开始菜单 | ms-tile-150 |
| 文档 / 邮件 / PPT | logo-1024 |
| 网页内 logo | svg/logo-compact.svg（矢量，任意尺寸） |
"""
(OUT / 'README.md').write_text(README, encoding='utf-8')

# 总览图
print('\n输出目录：', OUT)
print('   svg/', ', '.join(sorted(p.name for p in SVG_DIR.iterdir())))
print('   png/', ', '.join(sorted(p.name for p in PNG_DIR.iterdir())))
(OUT / 'README.md').exists() and print('   README.md')
