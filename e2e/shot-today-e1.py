# -*- coding: utf-8 -*-
"""阶段 4 批 E1 · 今日页卡片注册表改造前后取证（8 态 × 明暗 × 两档布局）。

用途：给判据 1（今日页逐字节 0 差异）与判据 2（计算样式 dump 0 差异）提供可复跑证据。

用法（解释器必须写完整路径，PATH 上那套没有 playwright）：
    python e2e/shot-today-e1.py --tag baseline
    python e2e/shot-today-e1.py --tag after
    python e2e/shot-today-e1.py --compare baseline after

产物（e2e/shots/ 已被 .gitignore 忽略，不入库）：
    e2e/shots/today-e1/<tag>/<state>-<theme>.html            8×2 = 16 份 #main innerHTML 原文
    e2e/shots/today-e1/<tag>/dump-<state>-<theme>-<lay>.json  8×2×2 = 32 份计算样式
    e2e/shots/today-e1/<tag>/<state>-<theme>-<lay>.png        8×2×2 = 32 张
    e2e/shots/today-e1/<tag>/meta.json

★ 为什么必须拍两档布局（2026-12-14 统筹裁定，实测依据）：
    .rail{display:none}（app.css:3159），只有 [data-layout=flat|framed] 才显示；
    而 flat 下 .today-lower .week-panel{display:none}（app.css:3166）。
    display:none 的子树没有 box，getComputedStyle 的 width/height/
    grid-template-columns 等**几何属性退化成 auto/默认值** —— 只拍默认布局时，
    右栏的任何几何改动都会被 dump 漏掉（假绿）。两档都拍才覆盖得到。

比较口径：**容差 0**。HTML 逐字节 sha256 相等；dump 逐元素逐属性相等。

★ **基线与产物必须用「同一版脚本」拍，否则不可比**（E1 结项时统筹点出）：
    改过抓取流程（归一哪些节点 / 等待多久 / 鼠标焦点怎么处理）之后，之前拍好的
    <tag> 目录**立即作废**，必须连同基线一起重拍。否则比出来的差异是**脚本差异**，
    不是产品差异。
    实例（2026-12-14）：去噪前拍的 `after`(20:42) 与去噪后的 `base2`(22:29) 比，
    dump 只有 4/32 相同；换成同一版脚本的 `base2` vs `af1` 后 32/32 全同。
    同理 PNG 只在**同会话背靠背**两拍才逐像素相同，跨会话必有稀疏文字抗锯齿差。

★ E2（2026-12-15）之后默认态有意新增：`.today-layout-bar`（编辑布局入口）与
    `#today-weather-card`（天气占位「天气 · 未启用」+ 设置按钮），空 todayLayout 仍
    零 `.tl-grid` / 零 `.today-cell`。采集新基线必须用同一版脚本重拍；与 E1 baseline
    的差异白名单见 docs/CHANGE-MAP.md E2 日志行（只作取证，不进闸门）。
"""
import argparse
import copy
import hashlib
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_ARGV = sys.argv[1:]                  # _boot 会把 argv 清空，先存一份
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）
sys.argv = [sys.argv[0]] + _ARGV

from playwright.sync_api import sync_playwright  # noqa: E402

SHOTS = os.path.join(ROOT, 'e2e', 'shots', 'today-e1')
CLOCK = datetime(2026, 10, 25, 10, 0, 0)
THEMES = ['light', 'dark']
# (data-layout 值, 产物里的短名)。'top' = 默认单栏（rail 隐藏、week-panel 可见）；
# 'flat' = 两栏（rail 可见、week-panel 隐藏）。
LAYOUTS = [('top', 'default'), ('flat', 'wide')]
STATES = ['all', 'empty', 'backfill', 'custom-order', 'no-habits', 'many-tasks', 'overdue', 'done']

# 渲染确定性参数（与 shot-task-h1.py 同一组，两遍逐像素/逐字节 0 差异的前提）
# --hide-scrollbars：实测同一状态在两次运行里 .remind-bar 的 width 会抖 0.5–1.6px，
# 根因是整页高度差一点 → 纵向滚动条出现/消失 → 全宽容器回流。取证不需要滚动条，
# 隐藏掉才能让「全宽元素 width」可比。
LAUNCH_ARGS = ['--disable-lcd-text', '--font-render-hinting=none',
               '--disable-font-subpixel-positioning', '--disable-gpu',
               '--hide-scrollbars',
               '--run-all-compositor-stages-before-draw', '--disable-checker-imaging',
               '--disable-threaded-animation', '--disable-threaded-scrolling',
               '--disable-image-animation-resync', '--disable-partial-raster']

# 与 e2e/shot-task-h1.py 同一份属性表（判据 2 的覆盖面以此为准：75 项）
PROPS = ['color', 'background-color', 'background-image', 'background-size', 'background-position',
         'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
         'border-top-color', 'border-bottom-color', 'border-top-style', 'border-radius',
         'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
         'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
         'font-size', 'font-weight', 'font-family', 'line-height', 'letter-spacing',
         'display', 'position', 'top', 'right', 'bottom', 'left', 'z-index',
         'width', 'height', 'min-width', 'min-height', 'max-width',
         'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis',
         'align-items', 'align-self', 'justify-content', 'gap', 'order',
         'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row',
         'opacity', 'transform', 'box-shadow', 'overflow-x', 'overflow-y',
         'text-align', 'text-decoration-line', 'text-transform', 'white-space',
         'animation-name', 'animation-duration', 'transition-property', 'transition-duration',
         'fill', 'stroke', 'stroke-width', 'outline-style', 'outline-width', 'cursor']

JS_DUMP = """
(props) => {
  const vars = [];
  try {
    for (const [k, v] of document.documentElement.computedStyleMap()) {
      if (k.indexOf('--') === 0) vars.push([k, String(v)]);
    }
    vars.sort();
  } catch (e) {}
  const els = [];
  document.querySelectorAll('#main *').forEach((el, i) => {
    const cs = getComputedStyle(el);
    const d = {};
    for (const p of props) d[p] = cs.getPropertyValue(p);
    els.push([el.tagName + '.' + (el.className || ''), d]);
  });
  return {vars: vars, els: els};
}
"""

BASE = copy.deepcopy(board['data'])


def _tasks():
    return copy.deepcopy(BASE['tasks'])


def m_all(d):
    pass


def m_empty(d):
    d['habits'] = []
    d['checks'] = {}
    d['moods'] = {}
    d['tasks'] = []
    d['meds'] = []
    d['doses'] = {}
    d['events'] = []
    d['essays'] = []


def m_backfill(d):
    pass   # 数据不动，加载后点「前一天」进补记模式


def m_custom_order(d):
    d['cardOrder'] = ['h_water', 'h_med']
    d['cardOrderAt'] = 1700000000000


def m_no_habits(d):
    d['habits'] = []
    d['checks'] = {}


def m_many_tasks(d):
    d['tasks'] = [task('mt%d' % i, '今日事项 %d' % i, '工作', '中', 'todo', '2026-10-25')
                  for i in range(9)]


def m_overdue(d):
    d['tasks'] = [t for t in _tasks() if t.get('due') and t['due'] < '2026-10-25']


def m_done(d):
    d['tasks'] = [t for t in _tasks() if t.get('status') == 'done']


MUT = {'all': m_all, 'empty': m_empty, 'backfill': m_backfill, 'custom-order': m_custom_order,
       'no-habits': m_no_habits, 'many-tasks': m_many_tasks, 'overdue': m_overdue, 'done': m_done}


def apply_state(name):
    board['data'] = copy.deepcopy(BASE)
    MUT[name](board['data'])


def login(pg):
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)


def capture(tag):
    out = os.path.join(SHOTS, tag)
    os.makedirs(out, exist_ok=True)
    meta = {'clock': CLOCK.isoformat(), 'states': STATES, 'themes': THEMES,
            'layouts': [l[1] for l in LAYOUTS], 'files': []}
    errors = []
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True, args=LAUNCH_ARGS)
        for state in STATES:
            for theme in THEMES:
                ctx = br.new_context(viewport={'width': 1512, 'height': 950})
                ctx.add_init_script(
                    "try{localStorage.setItem('lifeboard.theme.mode',%r);"
                    "localStorage.setItem('lifeboard.layout','top');}catch(e){}" % theme)
                pg = ctx.new_page()
                pg.on('pageerror', lambda e: errors.append(str(e)[:180]))
                pg.clock.install(time=CLOCK)
                apply_state(state)
                pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
                login(pg)
                if state == 'backfill':
                    pg.click('[data-act="date-shift"][data-delta="-1"]')
                    pg.wait_for_timeout(350)
                pg.wait_for_timeout(250)

                base = '%s-%s' % (state, theme)
                # 归一运行期噪声（**两处未读角标**，都随本次会话触发的通知条数变化，
                # 属运行期状态而非视图结构）：
                #   ① #main 内 hero 卡的 .hero-nc-badge；
                #   ② #main **之外**顶栏铃铛的 #shell-badge（实测 wide 档 PNG 差异
                #      193px 正是它：baseline 有红点「1」、复拍没有）。
                # 另把鼠标移到视口左上角并 blur，避免侧栏 nav 的 6% hover 遮罩
                # 停在过渡中间帧（实测整行均匀 +2~+5 色差、文字与几何逐像素一致）。
                pg.evaluate("""() => {
                  const b = document.querySelector('.hero-nc-badge');
                  if (b) b.remove();
                  const btn = document.querySelector('.hero-nc-btn');
                  if (btn) btn.setAttribute('aria-label', '通知中心');
                  const sb = document.getElementById('shell-badge');
                  if (sb) sb.remove();
                  const bell = document.querySelector('.st-btn[data-act="shell-remind"]');
                  if (bell) bell.setAttribute('aria-label', '提醒');
                  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
                }""")
                pg.mouse.move(1, 1)
                pg.wait_for_timeout(220)
                html = pg.evaluate("() => document.getElementById('main').innerHTML")
                with open(os.path.join(out, base + '.html'), 'w', encoding='utf-8', newline='') as f:
                    f.write(html)
                meta['files'].append(base + '.html')

                for lay, layname in LAYOUTS:
                    pg.evaluate("l => document.documentElement.setAttribute('data-layout', l)", lay)
                    # .app{padding-left:var(--shell-side-w);transition:padding-left .25s}
                    # —— 切到 flat 时左内距从 0 动画到 280px，等不够就抓到过渡中间帧
                    # （实测 279.689 / 279.916px 两个值，全宽元素跟着抖 0.2~1.7px）。
                    # 这里不用固定等待，轮询 #main 宽度直到连续两次一致再落定。
                    prev = None
                    for _ in range(50):
                        w = pg.evaluate(
                            "() => document.getElementById('main').getBoundingClientRect().width")
                        if prev is not None and abs(w - prev) < 0.01:
                            break
                        prev = w
                        pg.wait_for_timeout(50)
                    pg.wait_for_timeout(260)   # 颜色/背景过渡（.15~.25s）也走完
                    # 切换布局后光标下的元素会变，可能触发 nav hover 过渡；再兜一次。
                    pg.mouse.move(1, 1)
                    pg.wait_for_timeout(140)
                    dump = pg.evaluate(JS_DUMP, PROPS)
                    fn = 'dump-%s-%s.json' % (base, layname)
                    with open(os.path.join(out, fn), 'w', encoding='utf-8') as f:
                        json.dump(dump, f, ensure_ascii=False)
                    meta['files'].append(fn)
                    pg.screenshot(path=os.path.join(out, '%s-%s.png' % (base, layname)),
                                  full_page=True)
                ctx.close()
        br.close()
    with open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print('captured %d states x %d themes -> %s' % (len(STATES), len(THEMES), out))
    print('pageerror: %d %s' % (len(errors), errors[:3]))
    return 0


def _sha(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def compare(a_tag, b_tag):
    a = os.path.join(SHOTS, a_tag)
    b = os.path.join(SHOTS, b_tag)
    fails = []
    checked = 0
    for name in sorted(os.listdir(a)):
        if not name.endswith('.html'):
            continue
        pa, pb = os.path.join(a, name), os.path.join(b, name)
        checked += 1
        if not os.path.exists(pb):
            fails.append('%s << 缺失（after 没拍到这个状态）' % name)
            continue
        if _sha(pa) != _sha(pb):
            fails.append('%s << innerHTML 逐字节不同' % name)
    for name in sorted(os.listdir(a)):
        if not name.startswith('dump-'):
            continue
        pa, pb = os.path.join(a, name), os.path.join(b, name)
        if not os.path.exists(pb):
            fails.append('%s << 缺失' % name)
            continue
        ja = json.load(open(pa, encoding='utf-8'))
        jb = json.load(open(pb, encoding='utf-8'))
        if ja['vars'] != jb['vars']:
            fails.append('%s << :root 自定义属性不同' % name)
        if len(ja['els']) != len(jb['els']):
            fails.append('%s << 元素数 %d -> %d' % (name, len(ja['els']), len(jb['els'])))
            continue
        for i, (ea, eb) in enumerate(zip(ja['els'], jb['els'])):
            if ea[0] != eb[0]:
                fails.append('%s << 第 %d 个元素身份不同 %s -> %s' % (name, i, ea[0], eb[0]))
                break
            for p in PROPS:
                if ea[1].get(p) != eb[1].get(p):
                    fails.append('%s << #%d %s %s: %r -> %r' % (name, i, ea[0], p,
                                                                ea[1].get(p), eb[1].get(p)))
                    break
            else:
                continue
            break
    print('比对 %s -> %s：检查 %d 份 HTML + %d 份 dump' %
          (a_tag, b_tag, checked, len([n for n in os.listdir(a) if n.startswith('dump-')])))
    if fails:
        print('FAIL %d 处差异' % len(fails))
        for f in fails[:20]:
            print('  ✗ ' + f)
        return 1
    print('OK 全部一致（容差 0）')
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tag')
    ap.add_argument('--compare', nargs=2, metavar=('A', 'B'))
    a = ap.parse_args()
    if a.compare:
        return compare(a.compare[0], a.compare[1])
    if not a.tag:
        print('需要 --tag 或 --compare A B')
        return 2
    return capture(a.tag)


if __name__ == '__main__':
    sys.exit(main())
