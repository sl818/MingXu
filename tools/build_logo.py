# -*- coding: utf-8 -*-
"""生成明序新版图标资源（v270）。

源图 `icons/logo-src.png`（1316×1149 RGBA）是一枚蓝色渐变圆角方块，
「M 形波峰 + 两条横线」是**镂空**（透明孔洞），不是白色像素。

本脚本做的事：
  1. 用 flood fill 把透明区分成「方块外部」与「内部孔洞」；
  2. 孔洞即白色图形（M 形 + 两条横线），直接当白色形状用；
  3. 输出：
     - icons/icon-192.png / icon-512.png  满幅方形（与旧图风格一致），蓝色渐变 + 白色图形
     - icons/icon-maskable-512.png        满幅渐变底 + 图形缩到安全区（Android 裁切用）
     - icons/favicon-32.png               浏览器标签页图标（32px，满幅）

跑法：python tools/build_logo.py
"""
import os
from collections import deque
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICON_DIR = os.path.join(ROOT, 'icons')
SRC = os.path.join(ICON_DIR, 'logo-src.png')

im = Image.open(SRC).convert('RGBA')
W, H = im.size
px = im.load()

# ---- 1) 透明像素分两类：外部（flood fill）与内部孔洞 ----
tr = [[px[x, y][3] == 0 for x in range(W)] for y in range(H)]
ext = [[False] * W for _ in range(H)]
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if tr[y][x] and not ext[y][x]:
            ext[y][x] = True
            q.append((x, y))
for y in range(H):
    for x in (0, W - 1):
        if tr[y][x] and not ext[y][x]:
            ext[y][x] = True
            q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and tr[ny][nx] and not ext[ny][nx]:
            ext[ny][nx] = True
            q.append((nx, ny))
holes = [[tr[y][x] and not ext[y][x] for x in range(W)] for y in range(H)]

# ---- 2) 孔洞连通域：最大的是 M 形，其余是两条横线 ----
seen = [[False] * W for _ in range(H)]
comps = []
for y in range(H):
    for x in range(W):
        if holes[y][x] and not seen[y][x]:
            q2 = deque([(x, y)])
            seen[y][x] = True
            pts = []
            while q2:
                cx, cy = q2.popleft()
                pts.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < W and 0 <= ny < H and holes[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True
                            q2.append((nx, ny))
            comps.append(pts)
comps.sort(key=len, reverse=True)
m_pts = comps[0]
bars = []
for c in comps[1:]:
    if len(c) > 2000:
        xs = [p[0] for p in c]
        ys = [p[1] for p in c]
        bars.append((min(xs), min(ys), max(xs), max(ys)))
bars.sort(key=lambda b: b[1])

# ---- 3) 渐变端点（opaque 像素里 x+y 最小 / 最大者）----
opaque = [(x, y) for y in range(0, H, 3) for x in range(0, W, 3) if px[x, y][3] > 240]
opaque.sort(key=lambda p: p[0] + p[1])
C_LIGHT = px[opaque[0][0], opaque[0][1]][:3]
C_DARK = px[opaque[-1][0], opaque[-1][1]][:3]
print('渐变：%s → %s' % (C_LIGHT, C_DARK))

# ---- 4) 白色图形掩码（M + 两条横线）----
src_mask = Image.new('L', (W, H), 0)
mp = src_mask.load()
for (x, y) in m_pts:
    mp[x, y] = 255
for (bx0, by0, bx1, by1) in bars:
    for y in range(by0, by1 + 1):
        for x in range(bx0, bx1 + 1):
            mp[x, y] = 255
BB = im.getbbox()


def white_mask(size):
    return src_mask.crop(BB).resize((size, size), Image.LANCZOS)


def gradient_canvas(size):
    """对角线性渐变（与源图观感一致）"""
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for i in range(size):
        t = i / float(size - 1)
        col = tuple(int(C_LIGHT[k] + (C_DARK[k] - C_LIGHT[k]) * t) for k in range(3))
        d.line([(0, i), (size, i)], fill=col)
        d.line([(i, 0), (i, size)], fill=col)
    return img


for size in (32, 192, 512):
    canvas = gradient_canvas(size)
    canvas.paste((255, 255, 255), (0, 0), white_mask(size))
    name = 'favicon-32.png' if size == 32 else 'icon-%d.png' % size
    canvas.save(os.path.join(ICON_DIR, name))
    print('已写 icons/' + name)

# maskable：图形缩到安全区（66%），背景铺满，Android 裁成圆形也不会切到图形
S = 512
safe = int(S * 0.66)
canvas = gradient_canvas(S)
canvas.paste((255, 255, 255), ((S - safe) // 2, (S - safe) // 2), white_mask(safe))
canvas.save(os.path.join(ICON_DIR, 'icon-maskable-512.png'))
print('已写 icons/icon-maskable-512.png')
