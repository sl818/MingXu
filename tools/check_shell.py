# -*- coding: utf-8 -*-
"""外壳资源自检：SW ASSETS ↔ 页面引用 ↔ 发布清单。

为什么要有这个脚本（v331 前的白屏就是这个形态）：
    service-worker.js 的 ASSETS 是手写的 27 项，漏一项的表现是线上某个资源
    404（页面样式/脚本缺一块），而此前没有任何检查兜底——出包脚本只查
    「页面引用 ⊆ 包内」，SW 侧是空白。两份推导各写一份必然分叉，所以
    「页面引用推导」收在本文件里作唯一实现，make_release 反过来 import 它。

三条断言：
    A  必需资源 ⊆ SW ASSETS
       必需 = index.html 的本地 <script src> + 本地 css <link href>
             + manifest.json + home.html + './'
    B  SW ASSETS 每项在仓库里真实存在
       （首项 './' 是目录不是文件，按 os.path.isdir 判，其余按 isfile）
    C  发布清单 make_release.FIXED 含 home.html 与 icons/apple-touch-icon-180.png

图片/图标不进「必需」集合：实测 index.html 引用的 images/landing/*.jpg 与
home.html 引用的 icons/apple-touch-icon-180.png 都不在 ASSETS，把它们算必需
基线当场就红。所以只做提示级输出（打印已引用但未缓存的本地图片），不判红。

为什么不 import make_release 取 FIXED：make_release 要 import 本文件取
html_asset_refs，反过来 import 就是环形导入。这里用 ast 静态解析列表字面量，
既避环，也让本脚本能在 CI 里独立跑。

只读、纯标准库。用法：python tools/check_shell.py
退出码 0 = 全部通过，1 = 有断言失败。
"""
import ast
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 页面外壳以外的东西（图片只提示）。这里只用于提示输出，不参与判定。
IMAGE_EXT = ('.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif', '.ico')


def _read(path):
    with open(path, 'r', encoding='utf-8', errors='replace') as fh:
        return fh.read()


# ---------------------------------------------------------------- 页面引用推导
def html_asset_refs(html):
    """index.html 里所有本地 <script src> 与 css <link href>。

    剥掉 ?v= 查询串与 ./ 前缀，跳过 http(s)/协议相对/data: 外链。
    用途：出包后拿「页面真正会请求的路径」反查包内文件——清单手写会漏（v331 前只列了两个 css）。

    2026-12-13 批 C：从 tools/make_release.py 原样迁入本文件（正则、外链跳过、
    去 query、去 ./ 四件事一字未改），两边共用同一份实现。
    """
    urls = re.findall(r'<script[^>]*\ssrc="([^"]+)"', html)
    urls += re.findall(r'<link[^>]*\shref="([^"]+\.css[^"]*)"', html)
    out = []
    for u in urls:
        if u.startswith(('http://', 'https://', '//', 'data:')):
            continue
        p = u.split('?', 1)[0]
        if p.startswith('./'):
            p = p[2:]
        if p not in out:
            out.append(p)
    return out


# ---------------------------------------------------------------- SW ASSETS
def sw_assets(path=None):
    """解析 service-worker.js 的 ASSETS，返回规范化后的路径列表。

    ASSETS 是字符串拼接（'./assets/x.js?v=' + VER），不能拿「字面量路径」正则扫。
    先取引号里的原文，再从 '?' 处截断（等价于剥掉 '?v=' + VER），最后去 './'。
    首项 './' 剥完是空串，保留成 '.'（目录），交给断言 B 的 isdir 分支——丢掉就再也
    查不出「根路径这一项有没有写」。
    """
    sw = _read(path or os.path.join(ROOT, 'service-worker.js'))
    m = re.search(r'const ASSETS = \[(.*?)\n\];', sw, re.S)
    if not m:
        raise ValueError('service-worker.js 里找不到 const ASSETS = [ ... ];')
    out = []
    for raw in re.findall(r"'([^']*)'", m.group(1)):
        p = raw.split('?', 1)[0]
        if p.startswith('./'):
            p = p[2:]
        if p == '':
            p = '.'
        if p not in out:
            out.append(p)
    return out


# ---------------------------------------------------------------- 发布清单
def release_fixed(path=None):
    """ast 静态解析 make_release.py 的 FIXED 列表（不 import，避免环形导入）。"""
    src = _read(path or os.path.join(ROOT, 'tools', 'make_release.py'))
    tree = ast.parse(src)
    for node in tree.body:
        if not isinstance(node, ast.Assign):
            continue
        if not any(isinstance(t, ast.Name) and t.id == 'FIXED' for t in node.targets):
            continue
        if not isinstance(node.value, (ast.List, ast.Tuple)):
            break
        return [e.value for e in node.value.elts
                if isinstance(e, ast.Constant) and isinstance(e.value, str)]
    raise ValueError('make_release.py 里找不到字面量列表 FIXED')


# ---------------------------------------------------------------- 断言
def required_shell(refs):
    """页面必需的外壳资源：本地 js/css + manifest.json + home.html + './'。"""
    req = []
    for p in list(refs) + ['manifest.json', 'home.html', '.']:
        if p not in req:
            req.append(p)
    return req


def image_hints(html, home, assets_set):
    """已引用但不在 SW ASSETS 的本地图片（提示级，不判红）。"""
    hits = []
    for label, text in (('index.html', html), ('home.html', home)):
        for u in re.findall(r'(?:src|href)="([^"]+)"', text):
            p = u.split('?', 1)[0]
            if p.startswith('http://') or p.startswith('https://') or p.startswith('//'):
                continue
            if p.startswith('./'):
                p = p[2:]
            if not p.lower().endswith(IMAGE_EXT):
                continue
            if p in assets_set:
                continue
            item = '%s  (%s)' % (p, label)
            if item not in hits:
                hits.append(item)
    return hits


def main():
    index = _read(os.path.join(ROOT, 'index.html'))
    home_path = os.path.join(ROOT, 'home.html')
    home = _read(home_path) if os.path.exists(home_path) else ''
    assets = sw_assets()
    fixed = release_fixed()
    refs = html_asset_refs(index)
    req = required_shell(refs)
    assets_set = set(assets)

    print('明序 · 外壳资源自检（service-worker.js ASSETS ↔ 页面引用 ↔ 发布清单）')
    print('')
    print('SW ASSETS          : %d 项' % len(assets))
    print('页面引用本地 js/css : %d 个' % len(refs))
    print('必需集合           : %d 项（%d js/css + manifest.json + home.html + \'./\'）'
          % (len(req), len(refs)))
    print('发布清单 FIXED     : %d 项' % len(fixed))
    print('')

    failed = 0

    # 断言 A：必需 ⊆ ASSETS
    lack_a = [r for r in req if r not in assets_set]
    if lack_a:
        failed += 1
        print('[FAIL] 断言 A：以下必需资源不在 SW ASSETS 里（线上会 404）：')
        for r in lack_a:
            print('         - %s' % r)
    else:
        print('[PASS] 断言 A：%d 个必需资源全部在 SW ASSETS 内' % len(req))

    # 断言 B：ASSETS 每项真实存在（'.' 按目录判）
    ghost = []
    for a in assets:
        target = ROOT if a == '.' else os.path.join(ROOT, a.replace('/', os.sep))
        ok = os.path.isdir(target) if a == '.' else os.path.isfile(target)
        if not ok:
            ghost.append(a)
    if ghost:
        failed += 1
        print('[FAIL] 断言 B：SW ASSETS 里以下项在仓库中不存在（幽灵项）：')
        for g in ghost:
            print('         - %s' % g)
    else:
        print('[PASS] 断言 B：SW ASSETS %d 项在仓库中均存在（\'.\' 按目录判定）'
              % len(assets))

    # 断言 C：发布清单含官网与 iOS 图标
    need_c = ['home.html', 'icons/apple-touch-icon-180.png']
    lack_c = [f for f in need_c if f not in fixed]
    if lack_c:
        failed += 1
        print('[FAIL] 断言 C：发布清单缺以下文件（换机恢复/出包会丢）：')
        for f in lack_c:
            print('         - %s' % f)
    else:
        print('[PASS] 断言 C：发布清单含 home.html 与 icons/apple-touch-icon-180.png')

    hints = image_hints(index, home, assets_set)
    if hints:
        print('')
        print('[提示] 已引用但未进 SW 缓存的本地图片（不判红，SW 刻意只缓存外壳）：')
        for h in hints:
            print('       - %s' % h)

    print('')
    if failed:
        print('结论：不通过（%d 条断言失败）' % failed)
        return 1
    print('结论：通过')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
