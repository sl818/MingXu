# -*- coding: utf-8 -*-
"""阶段 4 批 H1 · 搬运前后取证：五态 × 明暗 = 10 张截图 + 计算样式 dump。

用途：给判据 1（像素 0 差异）与判据 2（计算样式 dump 一致）提供可复跑的证据。

用法（解释器必须写完整路径，PATH 上那套没有 playwright）：
    python e2e/shot-task-h1.py --tag baseline
    python e2e/shot-task-h1.py --tag after
    python e2e/shot-task-h1.py --compare baseline after

产物（e2e/shots/ 已被 .gitignore 忽略，不入库）：
    e2e/shots/h1/<tag>/<state>-<theme>.png        10 张
    e2e/shots/h1/<tag>/dump-<state>-<theme>.json  10 份
    e2e/shots/h1/<tag>/meta.json                  视口 / 选择器 / 元素数

五态（2026-12-14 统筹裁定）：
    list     今日页待办列表（逾期组 / 今天到期 / 已完成分组）
    board    待办看板（三列 + 卡片 + 右栏）
    drawer   任务抽屉编辑态，含 dtp 日期面板与时刻列表同时展开
    archive  看板页加高视口，同时拍到右栏逾期面板（.bup）与归档槽（.arch-zone）
    mobile   390×844 移动端（pointer:coarse 生效）

比较口径：**容差 0**。任何 1 个像素不同、任何 1 个计算属性不同，都算失败（退出码 1）。
"""
import argparse
import io
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_ARGV = sys.argv[1:]                  # _boot 会把 argv 清空，先存一份
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]          # _boot 会读 argv[1] 当 ONLY，必须清掉
from _boot import *  # noqa: E402,F401,F403  （mock server 在 import 时启动，port 已就绪）
sys.argv = [sys.argv[0]] + _ARGV

SHOTS = os.path.join(ROOT, 'e2e', 'shots', 'h1')
CLOCK = datetime(2026, 10, 25, 10, 0, 0)
STATES = ['list', 'board', 'drawer', 'archive', 'mobile']
# 阶段 4 批 H2 追加：token 化改的是 .prio-badge.p-* / .pill-st / .tk-sub input:checked::after，
# 这三个只在「任务详情态」出现，上面 5 态一个都不渲染 → 判据 1/2 对 token 化是空覆盖。
# 故单列一个注入式状态专门覆盖它们；默认不拍，保证 H1 的 10 张基线与既有产物继续有效。
EXTRA_STATES = ['token']
ALL_STATES = STATES + EXTRA_STATES
THEMES = ['light', 'dark']

# 渲染确定性参数。
# 同状态两遍运行曾出现 ±1 单通道噪声（最多 2370 像素 / 0.02%），位置随机漂移：
# 先是顶栏 link-btn 文字（LCD/灰度抗锯齿取整），加了 --disable-lcd-text 后又跑到
# 卡片圆角与右边缘（瓦片边界抗锯齿）。故再加 --run-all-compositor-stages-before-draw
# 等一组参数，要求两遍逐像素 0 差异，否则判据 1 的「容差 0」没有意义。
LAUNCH_ARGS = ['--disable-lcd-text', '--font-render-hinting=none',
               '--disable-font-subpixel-positioning', '--disable-gpu',
               '--run-all-compositor-stages-before-draw', '--disable-checker-imaging',
               '--disable-threaded-animation', '--disable-threaded-scrolling',
               '--disable-image-animation-resync', '--disable-partial-raster']

# 与 e2e/diff-theme-detail.py 同一份属性表（判据 2 的覆盖面以此为准）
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
  document.querySelectorAll('*').forEach((el, i) => {
    const cs = getComputedStyle(el);
    const d = {};
    for (const p of props) d[p] = cs.getPropertyValue(p);
    for (const pe of ['::before', '::after']) {
      const ps = getComputedStyle(el, pe);
      d['pseudo' + pe] = ps.getPropertyValue('content') + '|' + ps.getPropertyValue('color') + '|' +
        ps.getPropertyValue('background-color') + '|' + ps.getPropertyValue('border-top-width') + '|' +
        ps.getPropertyValue('width') + '|' + ps.getPropertyValue('height');
    }
    els.push([i, el.tagName, String(el.className).slice(0, 60), d]);
  });
  return { vars: vars, els: els, count: document.querySelectorAll('*').length };
}
"""

# 动画/过渡类属性：与动画当前相位无关，单独在冻结**之前**取一份。
# 全量 dump 在冻结之后取（否则无限动画的 opacity 之类会随相位漂移，两次运行对不上）。
ANIM_PROPS = ['animation-name', 'animation-duration', 'animation-delay',
              'animation-iteration-count', 'animation-play-state', 'animation-fill-mode',
              'animation-direction', 'animation-timing-function',
              'transition-property', 'transition-duration', 'transition-delay',
              'transition-timing-function']

JS_ANIM = """
(props) => {
  const out = [];
  document.querySelectorAll('*').forEach((el, i) => {
    const cs = getComputedStyle(el);
    const d = {};
    for (const p of props) d[p] = cs.getPropertyValue(p);
    out.push([i, el.tagName, String(el.className).slice(0, 60), d]);
  });
  return out;
}
"""

# 截图前注入：冻结全部动画与过渡。
# 顶栏有无限循环的 sync-pulse，Playwright 的 animations='disabled' 对无限动画
# 「取消到初始态、截完再播」，两次运行相位不同 → 移动端自比对出现 4960/2370 像素差。
# dump 在注入**之前**取，所以判据 2 仍能如实看到 animation-*/transition-* 的真实计算值。
FREEZE_CSS = '*,*::before,*::after{animation:none !important;transition:none !important}'

# 每个状态「必须出现在画面里」的关键选择器（拍完自检，不在画面里就报错）
MUST = {
    'list': ['.task-row', '.task-row-main', '.check', '.today-group', '.done-sep'],
    'board': ['.board-shell', '.col-head', '.col-body'],
    'drawer': ['#task-form', '.dw', '.dtp.on', '.dtp-grid', '.dtp-time-box'],
    'archive': ['.board-rail', '.bup', '.arch-zone', '.az-ico'],
    'mobile': ['.board-shell', '.mobile-tab'],
    'token': ['.pill-st', '.prio-badge.p-normal', '.prio-badge.p-medium',
              '.prio-badge.p-urgent', '.prio-badge.p-critical', '.tk-sub input'],
}

# token 状态：把 token 化的三类元素注入到看板页固定位置（app 不会重绘 body 子节点）。
JS_INJECT_TOKEN = """
() => {
  const host = document.createElement('div');
  host.id = '__token_probe';
  host.style.cssText = 'position:fixed;left:24px;top:96px;z-index:99999;'
    + 'background:var(--surface);padding:14px 16px;display:flex;gap:12px;align-items:center;'
    + 'border:1px solid var(--line);border-radius:10px';
  host.innerHTML =
    '<span class="pill-st">待办</span>'
    + '<span class="prio-badge p-normal">普通</span>'
    + '<span class="prio-badge p-medium">中等</span>'
    + '<span class="prio-badge p-urgent">紧急</span>'
    + '<span class="prio-badge p-critical">严重</span>'
    + '<div class="tk-sub"><input type="checkbox" checked></div>';
  document.body.appendChild(host);
}
"""


def login(pg, mobile=False):
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(500)
    pg.click('[data-act="cloud-login"]')
    pg.wait_for_timeout(350)
    pg.fill('input[name="email"]', 'test@example.com')
    pg.fill('input[name="password"]', 'test@example.com')
    pg.click('form.modal-card button[type="submit"]')
    pg.wait_for_timeout(2400)


def go(pg, view, mobile=False):
    sel = '.mobile-tab[data-nav="%s"]' % view if mobile else '.nav-item[data-nav="%s"]' % view
    pg.evaluate("s => { const b=document.querySelector(s); if(b) b.click(); }", sel)
    pg.wait_for_timeout(900)


def setup(pg, state):
    """把页面带到目标状态。返回该状态用于自检的关键选择器。"""
    if state == 'list':
        go(pg, 'today')
    elif state == 'board':
        go(pg, 'board')
    elif state == 'drawer':
        go(pg, 'board')
        pg.click('[data-act="task-new"]')
        pg.wait_for_timeout(700)
        pg.click('#task-form [data-dtp="range"]')
        pg.wait_for_timeout(600)
        pg.click('.dtp [data-dtp-time]')          # 展开时刻列表（.dtp-tl.on）
        pg.wait_for_timeout(600)
    elif state == 'archive':
        go(pg, 'board')
    elif state == 'mobile':
        go(pg, 'board', mobile=True)
    elif state == 'token':
        go(pg, 'board')
        pg.evaluate(JS_INJECT_TOKEN)
        pg.wait_for_timeout(500)
    return MUST[state]


def viewport_of(state):
    if state == 'mobile':
        return {'width': 390, 'height': 844}
    if state == 'list':
        # 今日页待办列表在首屏之下（实测 y≈1680，已完成分组更低），加高视口让三组都入画，不滚动
        return {'width': 1440, 'height': 2400}
    if state == 'archive':
        # .board-rail 只在 min-width:1520px 且 data-layout="top" 时才 display:flex
        return {'width': 1600, 'height': 1700}
    return {'width': 1440, 'height': 900}


def layout_of(state):
    return 'top' if state in ('mobile', 'archive') else 'flat'


def shoot(tag, states=None):
    states = states or STATES
    out = os.path.join(SHOTS, tag)
    os.makedirs(out, exist_ok=True)
    meta = {'tag': tag, 'clock': CLOCK.isoformat(), 'states': {}}
    with sync_playwright() as p:
        br = p.chromium.launch(channel='chrome', headless=True, args=LAUNCH_ARGS)
        for state in states:
            for theme in THEMES:
                vp = viewport_of(state)
                ctx_kw = {'viewport': vp}
                if state == 'mobile':
                    ctx_kw.update(is_mobile=True, has_touch=True, device_scale_factor=2)
                ctx = br.new_context(**ctx_kw)
                pg = ctx.new_page()
                layout = layout_of(state)
                pg.add_init_script(
                    "try{localStorage.setItem('lifeboard.layout','%s');"
                    "localStorage.setItem('lifeboard.theme.mode','%s')}catch(e){}" % (layout, theme))
                pg.clock.install(time=CLOCK)
                login(pg, mobile=(state == 'mobile'))
                must = setup(pg, state)
                pg.wait_for_timeout(1200)

                # 自检：关键选择器必须存在且在视口内
                probe = pg.evaluate(
                    """(sels) => sels.map(s => {
                        const el = document.querySelector(s);
                        if (!el) return [s, false, null];
                        const r = el.getBoundingClientRect();
                        const inView = r.width > 0 && r.height > 0 &&
                            r.bottom > 0 && r.right > 0 &&
                            r.top < innerHeight && r.left < innerWidth;
                        return [s, inView, [Math.round(r.x), Math.round(r.y),
                                            Math.round(r.width), Math.round(r.height)]];
                    })""", must)
                missing = [x for x in probe if not x[1]]

                name = '%s-%s' % (state, theme)
                anim = pg.evaluate(JS_ANIM, ANIM_PROPS)   # 冻结前：动画类属性
                pg.add_style_tag(content=FREEZE_CSS)
                pg.wait_for_timeout(400)
                data = pg.evaluate(JS_DUMP, PROPS)        # 冻结后：全量计算样式
                data['anim'] = anim
                with io.open(os.path.join(out, 'dump-%s.json' % name), 'w', encoding='utf-8') as fh:
                    json.dump(data, fh, ensure_ascii=False)
                pg.screenshot(path=os.path.join(out, name + '.png'), full_page=False)

                meta['states'][name] = {
                    'viewport': vp, 'layout': layout, 'theme': theme,
                    'elements': data['count'], 'probe': probe,
                }
                print('  %-16s 元素 %-5d 截图 %s.png%s'
                      % (name, data['count'], name,
                         ('  << 关键选择器未入画: %s'
                          % ', '.join(x[0] for x in missing)) if missing else ''))
                ctx.close()
        br.close()
    with io.open(os.path.join(out, 'meta.json'), 'w', encoding='utf-8') as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=1)
    print('已写出 %s' % out)


# 不参与渲染的 head 元素：搬运后 index.html 多了一条 <link href="assets/ui/task.css">，
# 会让 querySelectorAll('*') 的下标整体后移 1 位。比较时两边都剔除这些标签。
HEAD_TAGS = {'HEAD', 'TITLE', 'META', 'LINK', 'STYLE', 'SCRIPT', 'BASE', 'NOSCRIPT'}


def _filt(arr):
    return [e for e in arr if e[1] not in HEAD_TAGS]


def compare(a_tag, b_tag, states=None):
    states = states or STATES
    from PIL import Image
    import numpy as np

    da = os.path.join(SHOTS, a_tag)
    db = os.path.join(SHOTS, b_tag)
    bad = 0
    print('== 判据 1 · 像素比对（容差 0）==')
    total_px = 0
    total_diff = 0
    for state in states:
        for theme in THEMES:
            name = '%s-%s' % (state, theme)
            ia = Image.open(os.path.join(da, name + '.png')).convert('RGB')
            ib = Image.open(os.path.join(db, name + '.png')).convert('RGB')
            if ia.size != ib.size:
                print('  %-16s 尺寸不同 %s vs %s  << 失败' % (name, ia.size, ib.size))
                bad += 1
                continue
            xa = np.asarray(ia, dtype=np.int16)
            xb = np.asarray(ib, dtype=np.int16)
            diff = (xa != xb).any(axis=2)
            n = int(diff.sum())
            px = xa.shape[0] * xa.shape[1]
            total_px += px
            total_diff += n
            print('  %-16s %dx%d  差异像素 %d / %d'
                  % (name, ia.size[0], ia.size[1], n, px))
            if n:
                bad += 1
    print('  合计差异像素 %d；总像素 %d' % (total_diff, total_px))

    print('== 判据 2 · 计算样式 dump 比对 ==')
    for state in states:
        for theme in THEMES:
            name = '%s-%s' % (state, theme)
            a = json.load(io.open(os.path.join(da, 'dump-%s.json' % name), encoding='utf-8'))
            b = json.load(io.open(os.path.join(db, 'dump-%s.json' % name), encoding='utf-8'))
            va, vb = dict(a['vars']), dict(b['vars'])
            keys = sorted(set(va) | set(vb))
            # :root 自定义属性分三类：新增（本批新增 token，预期）/ 删除 / 值变化（后两类必须为 0）
            var_added = [k for k in keys if k not in va]
            var_removed = [k for k in keys if k not in vb]
            var_changed = [k for k in keys if k in va and k in vb and va[k] != vb[k]]
            var_diff = var_removed + var_changed
            ea_all, eb_all = _filt(a['els']), _filt(b['els'])
            aa_all, ab_all = _filt(a.get('anim', [])), _filt(b.get('anim', []))
            el_diff = 0
            struct = ''
            for ea, eb in zip(ea_all, eb_all):
                if ea[1] != eb[1] or ea[2] != eb[2]:
                    struct = '结构错位 at %d: %s.%s vs %s.%s' % (ea[0], ea[1], ea[2], eb[1], eb[2])
                    break
                if any(ea[3][p] != eb[3][p] for p in ea[3]):
                    el_diff += 1
            anim_diff = 0
            for aa, ab in zip(aa_all, ab_all):
                if aa[1] != ab[1] or aa[2] != ab[2]:
                    struct = '动画表结构错位 at %d' % aa[0]
                    break
                if any(aa[3][p] != ab[3][p] for p in aa[3]):
                    anim_diff += 1
            print('  %-16s 元素 %d/%d（渲染元素 %d/%d）  变量新增 %d / 变化 %d / 删除 %d  '
                  '有差异元素 %d  动画属性差异元素 %d%s'
                  % (name, a['count'], b['count'], len(ea_all), len(eb_all),
                     len(var_added), len(var_changed), len(var_removed),
                     el_diff, anim_diff, ('  << ' + struct) if struct else ''))
            if (var_diff or el_diff or anim_diff or struct
                    or len(ea_all) != len(eb_all) or len(aa_all) != len(ab_all)):
                bad += 1
                for k in var_diff[:10]:
                    print('      变量 %s: %r -> %r' % (k, va.get(k), vb.get(k)))
    print('== 结论：%s（失败项 %d）==' % ('全部一致' if not bad else '存在差异', bad))
    return 1 if bad else 0


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--tag')
    ap.add_argument('--compare', nargs=2, metavar=('A', 'B'))
    ap.add_argument('--states', help='只拍/只比这些状态，逗号分隔（可选：%s）'
                    % '、'.join(ALL_STATES))
    args = ap.parse_args()
    states = None
    if args.states:
        states = [x.strip() for x in args.states.split(',') if x.strip()]
        unknown = [x for x in states if x not in ALL_STATES]
        if unknown:
            ap.error('未知状态：%s' % '、'.join(unknown))
    if args.compare:
        sys.exit(compare(args.compare[0], args.compare[1], states))
    if not args.tag:
        ap.error('需要 --tag 或 --compare')
    shoot(args.tag, states)
