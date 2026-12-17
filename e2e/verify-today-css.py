# -*- coding: utf-8 -*-
"""今日页样式资源归属与零污染检查（阶段 4 批 E2）。

只做静态断言（不启动浏览器，<1s）：
  A. app.css / task.css / theme-v2.css 的 md5 必须保持基线不变（本批不改它们）；
  B. assets/ui/today.css 存在，且严格口径硬编码色值 = 0、不用 prefers-color-scheme；
  C. <link> 顺序必须 app.css → ui/task.css → ui/today.css → theme-v2.css；
  D. service-worker.js ASSETS 与 tools/make_release.py FIXED 均含 today.css；
     （若 P2 已引入 assets/ui/today.js，同样要求三处：页面 <script> / SW / FIXED）
运行：C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python e2e/verify-today-css.py
"""
import hashlib
import os
import re
import sys

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
PASS = FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ ' + name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()


def md5(rel):
    with open(os.path.join(ROOT, rel), 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()


print('[1] 既有样式零改动（md5）')
chk('app.css md5 保持基线', md5('assets/app.css') == '4d01b2f28d99ba21e31ca04a98ddfa2a', md5('assets/app.css'))
chk('task.css md5 保持基线', md5('assets/ui/task.css') == 'b7ed90368c2ca530e8d9a4d47d94e222', md5('assets/ui/task.css'))
chk('theme-v2.css md5 保持基线', md5('assets/theme-v2.css') == '32d80ca10c6c504eb0a111bd3475710a', md5('assets/theme-v2.css'))

print('[2] today.css 归属与约束')
today_css_path = os.path.join(ROOT, 'assets/ui/today.css')
chk('assets/ui/today.css 存在', os.path.isfile(today_css_path))
css = read('assets/ui/today.css') if os.path.isfile(today_css_path) else ''
chk('today.css 非空', len(css.strip()) > 0)
# 严格口径：去掉注释后不出现 #hex / rgb() / rgba() / hsl() / hsla()
css_nocomment = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
hex_colors = re.findall(r'#[0-9a-fA-F]{3,8}\b', css_nocomment)
func_colors = re.findall(r'\b(?:rgba?|hsla?)\s*\(', css_nocomment)
chk('硬编码色值 = 0（#hex）', len(hex_colors) == 0, str(hex_colors[:6]))
chk('硬编码色值 = 0（rgb/hsl）', len(func_colors) == 0, str(func_colors[:6]))
chk('不用 prefers-color-scheme（暗色走 [data-theme="dark"] token）',
    'prefers-color-scheme' not in css_nocomment)
chk('today.css 含 pointer:coarse 命中区', 'pointer:coarse' in css_nocomment)
chk('today.css 含 prefers-reduced-motion 降级', 'prefers-reduced-motion' in css_nocomment)

print('[3] <link> 顺序（app → task → today → theme-v2）')
idx = read('index.html')
pos = {}
for key, needle in [('app', 'href="assets/app.css?v='), ('task', 'href="assets/ui/task.css?v='),
                    ('today', 'href="assets/ui/today.css?v='), ('theme', 'href="assets/theme-v2.css?v=')]:
    pos[key] = idx.find(needle)
chk('四个 stylesheet 链接均存在', all(v >= 0 for v in pos.values()), str(pos))
if all(v >= 0 for v in pos.values()):
    chk('顺序 app < task < today < theme', pos['app'] < pos['task'] < pos['today'] < pos['theme'], str(pos))
    chk('today.css 的 <link> 位于 theme-v2.css 之前', pos['today'] < pos['theme'])

print('[4] 三处资源同步')
sw = read('service-worker.js')
chk('SW ASSETS 含 today.css', "'./assets/ui/today.css?v=' + VER" in sw)
mk = read('tools/make_release.py')
chk('make_release.FIXED 含 today.css', "'assets/ui/today.css'" in mk)

if os.path.isfile(os.path.join(ROOT, 'assets/ui/today.js')):
    print('[4b] today.js 三处同步')
    m_today = re.search(r'<script src="assets/ui/today\.js\?v=\d+"></script>', idx)
    chk('index.html 引用 today.js（带 ?v= 版本串）', bool(m_today), '未找到 today.js 带版本串的 script')
    chk('SW ASSETS 含 today.js', "'./assets/ui/today.js?v=' + VER" in sw)
    chk('make_release.FIXED 含 today.js', "'assets/ui/today.js'" in mk)
    m_tj = re.search(r'assets/ui/today\.js\?v=\d+', idx)
    m_nj = re.search(r'assets/ui/notify\.js\?v=\d+', idx)
    chk('today.js 插在 notify.js 之后', bool(m_tj and m_nj) and m_tj.start() > m_nj.start(),
        'today=%s notify=%s' % (m_tj.start() if m_tj else None, m_nj.start() if m_nj else None))

print()
print('===== 今日页 CSS 归属：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(1 if FAIL else 0)
