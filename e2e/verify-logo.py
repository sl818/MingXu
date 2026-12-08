# -*- coding: utf-8 -*-
"""图标资源校验（v270）：文件尺寸、页面引用、manifest 声明、侧边栏 logo 是否真的渲染出来。

跑法：python e2e/verify-logo.py
"""
import json
import secrets
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PASS = 0
FAIL = 0
FAILS = []


def chk(name, ok, detail=''):
    global PASS, FAIL
    if ok:
        PASS += 1
        print('  ✓ %s' % name)
    else:
        FAIL += 1
        FAILS.append(name)
        print('  ✗ %s  << %s' % (name, detail))


USER = {'id': 1, 'email': 'test@example.com', 'name': '测试', 'is_admin': 1}
SESSIONS = {}


class H(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        if self.path.startswith('/api.php') and 'action=login' in self.path:
            n = int(self.headers.get('Content-Length', 0))
            self.rfile.read(n)
            sid = secrets.token_hex(8)
            SESSIONS[sid] = USER
            b = json.dumps({'ok': True, 'user': USER, 'csrf': 'x'}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(b)))
            self.send_header('Set-Cookie', 'sid=' + sid + '; Path=/')
            self.end_headers()
            self.wfile.write(b)
            return
        self.send_response(404)
        self.end_headers()

    def do_GET(self):
        if self.path.startswith('/api.php') and 'action=me' in self.path:
            b = json.dumps({'ok': True, 'user': USER, 'csrf': 'x'}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(b)))
            self.end_headers()
            self.wfile.write(b)
            return
        return super().do_GET()


LOGIN_JS = """async () => {
  const me = await (await fetch('/api.php?action=me', {credentials:'same-origin'})).json();
  await fetch('/api.php?action=login', {method:'POST', credentials:'same-origin',
    headers:{'Content-Type':'application/json','X-CSRF-Token': me.csrf},
    body: JSON.stringify({email:'test@example.com', password:'test@example.com'})});
}"""

SIDE_JS = """() => {
  const img = document.querySelector('.brand .logo img');
  if (!img) return null;
  const r = img.getBoundingClientRect();
  return {src: img.getAttribute('src'), w: img.naturalWidth,
          cw: Math.round(r.width), ch: Math.round(r.height)};
}"""

srv = ThreadingHTTPServer(('127.0.0.1', 0), lambda *a, **kw: H(*a, directory=str(ROOT), **kw))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    br = pw.chromium.launch(channel='chrome')
    pg = br.new_page(viewport={'width': 1440, 'height': 900})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(600)

    print('\n[1] 图标文件')
    sizes = {'icons/favicon-32.png': 32, 'icons/icon-192.png': 192,
             'icons/icon-512.png': 512, 'icons/icon-maskable-512.png': 512}
    for path, want in sizes.items():
        resp = pg.request.get('http://127.0.0.1:%d/%s' % (port, path))
        chk('%s 可访问且是 PNG' % path,
            resp.status == 200 and resp.headers.get('content-type', '').startswith('image/png'),
            '%s %s' % (resp.status, resp.headers.get('content-type')))
        dim = pg.evaluate("""async (u) => {
          const img = new Image();
          img.src = u;
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        }""", 'http://127.0.0.1:%d/%s' % (port, path))
        chk('%s 尺寸 %dx%d' % (path, want, want), list(dim) == [want, want], str(dim))

    print('\n[1b] 矢量终版 SVG')
    resp = pg.request.get('http://127.0.0.1:%d/icons/logo.svg' % port)
    chk('icons/logo.svg 可访问且是 SVG',
        resp.status == 200 and 'svg' in resp.headers.get('content-type', ''),
        '%s %s' % (resp.status, resp.headers.get('content-type')))
    svg_body = resp.text()
    chk('SVG 里没有残留文字（水印已删）', '<text' not in svg_body and '豆包' not in svg_body)
    resp2 = pg.request.get('http://127.0.0.1:%d/icons/logo-compact.svg' % port)
    chk('icons/logo-compact.svg 可访问',
        resp2.status == 200 and 'svg' in resp2.headers.get('content-type', ''),
        '%s %s' % (resp2.status, resp2.headers.get('content-type')))
    compact = resp2.text()
    chk('紧凑版 viewBox 已收紧（不再 0 0 1024 1024）',
        'viewBox="0 0 1024 1024"' not in compact, compact[:120])
    chk('SVG 带渐变定义', 'linearGradient' in svg_body)

    print('\n[2] 页面引用')
    links = pg.evaluate("""() => [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')]
        .map(l => ({rel: l.rel, href: l.getAttribute('href'), type: l.getAttribute('type')}))""")
    hrefs = {l['rel']: l['href'] for l in links}
    icon_hrefs = [l['href'] for l in links if l['rel'] == 'icon']
    chk('favicon 的矢量版指向紧凑版',
        any(h.endswith('logo-compact.svg') for h in icon_hrefs), str(icon_hrefs))
    chk('favicon 指向 favicon-32.png',
        any(h.endswith('favicon-32.png') for h in icon_hrefs), str(links))
    chk('apple-touch-icon 指向 icon-192.png',
        hrefs.get('apple-touch-icon', '').endswith('icons/icon-192.png'), str(hrefs))
    chk('manifest 仍指向 manifest.json', hrefs.get('manifest', '').endswith('manifest.json'), str(hrefs))
    chk('favicon 优先用矢量 SVG',
        any(l.get('type') == 'image/svg+xml' for l in links), str(links))

    print('\n[3] 侧边栏 logo')
    logo = pg.evaluate("""() => {
      const box = document.querySelector('.brand .logo');
      if (!box) return null;
      const img = box.querySelector('img');
      return img ? {src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight} : null;
    }""")
    chk('侧边栏 logo 用紧凑版矢量', bool(logo) and logo.get('src', '').endswith('icons/logo-compact.svg'),
        json.dumps(logo, ensure_ascii=False))
    chk('侧边栏 logo 真的加载出来了', bool(logo) and logo.get('w', 0) > 0, json.dumps(logo, ensure_ascii=False))

    print('\n[4] manifest 声明')
    mf = json.loads(pg.request.get('http://127.0.0.1:%d/manifest.json' % port).text())
    srcs = [i['src'] for i in mf.get('icons', [])]
    chk('manifest 声明了 192 / 512 两档 any 图标',
        all(x in srcs for x in ('icons/icon-192.png', 'icons/icon-512.png')),
        json.dumps(srcs, ensure_ascii=False))
    # v274：去掉 maskable —— 它强制满幅底，主屏会多一圈白/米边（陛下要求不要外圈）
    chk('manifest 不再声明 maskable（避免主屏白圈）',
        not any(i.get('purpose') == 'maskable' for i in mf.get('icons', [])),
        json.dumps(mf.get('icons'), ensure_ascii=False))
    chk('manifest 不再把 SVG 当安装图标（它偏满幅）',
        not any(i.get('src', '').endswith('.svg') for i in mf.get('icons', [])),
        json.dumps(srcs, ensure_ascii=False))
    chk('主题色已跟新图标（不再是旧的绿）', mf.get('theme_color', '').lower() != '#1f6b57',
        str(mf.get('theme_color')))
    chk('any 图标带透明四角（不是满幅蓝）',
        __import__('PIL.Image').Image.open(ROOT / 'icons/icon-512.png').convert('RGBA').getpixel((3, 3))[3] == 0,
        '')

    print('\n[5] 登录后的应用内侧边栏')
    pg.evaluate(LOGIN_JS)
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1800)
    side = pg.evaluate(SIDE_JS)
    chk('应用内侧边栏 logo 是新图标且渲染出来', bool(side) and side.get('w', 0) > 0,
        json.dumps(side, ensure_ascii=False))
    # 输出到 _shots/（未跟踪的截图目录）。原来写 docs/images/logo-sidebar.png——
    # 那是被 git 跟踪的源码目录，每跑一次就覆写一次，git status 永远显示「已修改」。
    Path('_shots').mkdir(exist_ok=True)
    pg.screenshot(path='_shots/logo-sidebar.png', clip={'x': 0, 'y': 0, 'width': 300, 'height': 220})

    chk('无 JS 报错', len(errs) == 0, json.dumps(errs[:3], ensure_ascii=False))
    br.close()

srv.shutdown()
print('\n==============================================')
print('图标校验：%d 通过 / %d 失败' % (PASS, FAIL))
if FAILS:
    print('失败：' + ' / '.join(FAILS))
raise SystemExit(0 if FAIL == 0 else 1)
