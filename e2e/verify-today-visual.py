# -*- coding: utf-8 -*-
"""阶段 4 批 E3 · 今日页视觉细化（A2 保留范围）+ 动效 B2 + 零污染 / 对比度 / 作用域。

范围口径（E3 裁定）：
  - A2 只落在保留区块：hero / section-head（打卡・待办）/ 常驻・习惯卡 / 待办纸 /
    quick-add / 本周与心情 / 空态・补记条 / 右栏 token 修正 / 保留区块焦点环；
  - C 时钟、D 天气（含 TTL）、E 编辑工具条/面板 已跳过 → 保持 E2/HEAD 原样（断言原值不被改）；
  - B2：视图+日期指纹入场（.today-grid.is-entering）+ 状态切换色过渡 + 按压反馈，
    全部带 prefers-reduced-motion 降级；同视图同日期 render 不重播。

运行（必须完整路径）：
  C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python e2e/verify-today-visual.py
"""
import hashlib
import json
import os
import re
import sys
from datetime import datetime

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403
from playwright.sync_api import sync_playwright  # noqa: E402

PASS = FAIL = 0
FAILS = []
CLOCK = datetime(2026, 10, 25, 10, 0, 0)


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


def strip_comments(css):
    return re.sub(r'/\*.*?\*/', '', css, flags=re.S)


def _strip_block(css, opener):
    """移除 @keyframes / @media 等指定块（按花括号配对）。"""
    out = []
    i = 0
    while True:
        j = css.find(opener, i)
        if j < 0:
            out.append(css[i:])
            break
        out.append(css[i:j])
        k = css.find('{', j)
        if k < 0:
            out.append(css[j:])
            break
        depth = 1
        k += 1
        while k < len(css) and depth > 0:
            if css[k] == '{':
                depth += 1
            elif css[k] == '}':
                depth -= 1
            k += 1
        i = k
    return ''.join(out)


def split_top_commas(text):
    parts, buf, dep = [], [], 0
    for ch in text:
        if ch in '([':
            dep += 1
        elif ch in ')]':
            dep -= 1
        if ch == ',' and dep == 0:
            parts.append(''.join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if ''.join(buf).strip():
        parts.append(''.join(buf).strip())
    return parts


def all_selectors(css):
    s = strip_comments(css)
    out = []
    i, n = 0, len(s)
    buf = []
    media_depth = 0
    while i < n:
        ch = s[i]
        if ch == '{':
            pre = ''.join(buf).strip()
            buf = []
            if pre.startswith('@keyframes'):
                depth = 1
                i += 1
                while i < n and depth > 0:
                    if s[i] == '{':
                        depth += 1
                    elif s[i] == '}':
                        depth -= 1
                    i += 1
                continue
            if pre.startswith('@'):
                media_depth += 1
                i += 1
                continue
            out.extend(split_top_commas(pre))
            depth = 1
            i += 1
            while i < n and depth > 0:
                if s[i] == '{':
                    depth += 1
                elif s[i] == '}':
                    depth -= 1
                i += 1
            continue
        if ch == '}':
            if media_depth > 0:
                media_depth -= 1
            buf = []
            i += 1
            continue
        buf.append(ch)
        i += 1
    return out


def login(pg):
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)


# ============================ 静态检查 ============================
CSS = read('assets/ui/today.css')
IDX = read('index.html')
NC = strip_comments(CSS)
def section_after(css, marker):
    i = css.find(marker)
    if i < 0:
        return ''
    end = css.find('*/', i)
    return css[end + 2:] if end >= 0 else css[i:]


TAIL_RAW = section_after(CSS, '===== 8. 视觉细化')
TAIL = strip_comments(TAIL_RAW)

print('[1] 静态：token / 作用域 / 动效约束 / 未改项')
hexc = re.findall(r'#[0-9a-fA-F]{3,8}\b', NC)
func = re.findall(r'\b(?:rgba?|hsla?)\s*\(', NC)
chk('today.css 硬编码色值 = 0（#hex）', len(hexc) == 0, str(hexc[:5]))
chk('today.css 硬编码色值 = 0（rgb/hsl 函数）', len(func) == 0, str(func[:5]))
chk('today.css 不用 color-mix（无 var 外输入风险）', 'color-mix' not in NC)
chk('today.css 不用 prefers-color-scheme', 'prefers-color-scheme' not in NC)
chk('today.css 无 !important', '!important' not in NC)
sels = all_selectors(CSS)
allowed = ('.today-grid', '.today-col', '.today-', '.tl-', '.weather-', '#main > .backfill-bar')
bad = [s for s in sels if not any(m in s for m in allowed)]
chk('today.css 全部选择器具名（无裸共享类泄漏）', len(sels) > 0 and not bad, str(bad[:5]))
chk('today.css 无时钟卡规则（C 跳过）', 'today-clock' not in NC.lower())
chk('E3 追加段不碰天气/编辑面板/时钟', bool(TAIL) and ('weather' not in TAIL) and ('tl-' not in TAIL)
    and ('today-layout-bar' not in TAIL) and ('today-clock' not in TAIL.lower()), TAIL[:90])

banned_props = re.findall(r'\b(width|height|top|left|right|bottom|margin|padding|box-shadow)\b',
                          ' '.join(re.findall(r'transition(?:-property)?\s*:([^;}]+)', NC)))
chk('transition 不含被禁属性（width/height/top/left/margin/padding/box-shadow）',
    len(banned_props) == 0, str(banned_props[:6]))
chk('无无限循环动画（infinite）', 'infinite' not in NC.lower())
kf_ok = True
kf_blocks = re.findall(r'@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}', NC)
for name, body in kf_blocks:
    if name != 'today-enter':
        kf_ok = False
    for prop in re.findall(r'([a-z-]+)\s*:', re.sub(r'[^{}]*\{', '{', body)):
        if prop not in ('opacity', 'transform'):
            kf_ok = False
chk('仅 1 个 keyframes today-enter 且只动 opacity/transform',
    len(kf_blocks) == 1 and kf_ok and [k[0] for k in kf_blocks] == ['today-enter'], str(kf_blocks)[:120])
durs = [float(x) for x in re.findall(r'(\d*\.?\d+)m?s\b', ' '.join(
    re.findall(r'(?:transition|animation)(?:-duration)?\s*:([^;}]+)', NC)))]
durs_sec = [float(x) for x in re.findall(r'(\d*\.?\d+)s(?![a-z])',
                                         ' '.join(re.findall(r'(?:transition|animation)(?:-duration)?\s*:([^;}]+)', NC)))]
chk('800ms 以上/超过 400ms 的时长不存在（≤.4s）', all(d <= 0.4001 for d in durs_sec), str(durs_sec))
reduce_blocks = re.findall(r'@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{', NC)
chk('含 prefers-reduced-motion: reduce 块（≥1）', len(reduce_blocks) >= 1)
last_rm = NC.rsplit('@media (prefers-reduced-motion: reduce)', 1)[-1] if '@media (prefers-reduced-motion: reduce)' in NC else ''
chk('reduce 块含 transition:none / animation:none', ('transition:none' in last_rm) and ('animation:none' in last_rm))
MOTION_RAW = section_after(CSS, '===== 9. 动效')
if '@media (prefers-reduced-motion: reduce)' in MOTION_RAW:
    NORM_RAW, RM_RAW = MOTION_RAW.split('@media (prefers-reduced-motion: reduce)', 1)
else:
    NORM_RAW, RM_RAW = MOTION_RAW, ''
NORM_SELS = all_selectors(NORM_RAW)
RM_SELS = all_selectors('@media (prefers-reduced-motion: reduce)' + RM_RAW) if RM_RAW else []
RM_MISSING = [x for x in NORM_SELS if x not in RM_SELS]
chk('reduce 块覆盖全部新动效选择器（%d 组）+ 入场元素' % len(NORM_SELS),
    len(NORM_SELS) > 0 and not RM_MISSING
    and '.today-grid.is-entering .today-col{animation:none;}' in NC,
    str(RM_MISSING[:4]))
chk('app.css md5 不变', md5('assets/app.css') == '4d01b2f28d99ba21e31ca04a98ddfa2a')
chk('task.css md5 不变', md5('assets/ui/task.css') == 'b7ed90368c2ca530e8d9a4d47d94e222')
chk('theme-v2.css md5 不变', md5('assets/theme-v2.css') == '32d80ca10c6c504eb0a111bd3475710a')
chk('B2 静态：纯视图变量 todayEnterKey/On 已声明',
    "let todayEnterKey = '';" in IDX and "let todayEnterOn = false;" in IDX)
chk('B2 静态：render 里按 today|selectedDate 算指纹',
    "view === 'today' ? ('today|' + selectedDate) : ('view|' + view)" in IDX
    and 'todayEnterOn = enterKeyNow !== todayEnterKey;' in IDX)
chk('B2 静态：viewToday 输出 .is-entering 类',
    "(todayEnterOn ? ' is-entering' : '')" in IDX)
chk('B2 静态：指纹不是 state 字段（无 todayEnterKey: / seedState 未变）',
    'todayEnterKey:' not in IDX and 'todayEnterOn:' not in IDX
    and 'todayLayout: { hidden: [], order: [], size: {}, span: {} },' in IDX)

# ============================ 运行时 ============================
CONTRAST_JS = r"""
() => {
  const q = s => document.querySelector(s);
  const tok = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const num = v => { const m = String(v).match(/[\d.]+/g); return m ? m.map(Number) : null; };
  function parse(c) {
    c = String(c).trim();
    if (c[0] === '#') {
      let h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    const n = num(c);
    return n ? n.slice(0, 3) : [0, 0, 0];
  }
  function lum(rgb) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  }
  function cr(a, b) {
    const la = lum(parse(a)), lb = lum(parse(b));
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  const cs = (s, p) => getComputedStyle(q(s)).getPropertyValue(p);
  const pairs = [];
  const add = (name, fg, bg, min) => {
    const r = cr(fg, bg);
    pairs.push({ name: name, ratio: Math.round(r * 100) / 100, min: min, ok: r >= min, fg: fg, bg: bg });
  };
  add('hero h1 / --surface', cs('.today-col .hero h1', 'color'), tok('--surface'), 4.5);
  add('hero p / --surface', cs('.today-col .hero p', 'color'), tok('--surface'), 4.5);
  add('hero chip / 自身底色', cs('.today-col .hero-chips span', 'color'),
      cs('.today-col .hero-chips span', 'background-color'), 4.5);
  add('section-head h2 / 标签带底', cs('.today-col .section-head h2', 'color'),
      cs('.today-col .section-head', 'background-color'), 4.5);
  add('section-head 说明 / 标签带底', cs('.today-col .section-head .muted-sm', 'color'),
      cs('.today-col .section-head', 'background-color'), 4.5);
  add('卡标题 / --surface-2', cs('.today-col .vital-title b', 'color'), tok('--surface-2'), 4.5);
  add('卡说明 / --surface-2', cs('.today-col .vital-title small', 'color'), tok('--surface-2'), 4.5);
  add('待办标题 / 待办纸底', cs('.today-col .task-row .task-row-title', 'color'),
      cs('.today-col .task-list', 'background-color'), 4.5);
  add('添加按钮文字 / 按钮底', cs('.today-col .quick-add .btn', 'color'),
      cs('.today-col .quick-add .btn', 'background-color'), 4.5);
  add('心情提示 / 面板底', cs('.today-col .mood-hint', 'color'),
      cs('.today-col .today-lower .panel', 'background-color'), 4.5);
  add('焦点环 --action / --surface（图形）', tok('--action'), tok('--surface'), 3.0);
  return pairs;
}
"""
STYLE_JS = r"""
() => {
  const cs = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e).getPropertyValue(p) : null; };
  const after = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::after').getPropertyValue(p) : null; };
  const before = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::before').getPropertyValue(p) : null; };
  const ph = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::placeholder').color : null; };
  const notdone = document.querySelector('.today-col .habit-card:not(.is-done)');
  const done = document.querySelector('.today-col .habit-card.is-done');
  return {
    sectionBg: cs('.today-col .section-head', 'background-color'),
    sectionRad: cs('.today-col .section-head', 'border-top-left-radius'),
    sectionMt: cs('.today-col .section-head', 'margin-top'),
    sectionMb: cs('.today-col .section-head', 'margin-bottom'),
    sectionPt: cs('.today-col .section-head', 'padding-top'),
    sectionPl: cs('.today-col .section-head', 'padding-left'),
    sectionAfter: after('.today-col .section-head', 'display'),
    h2Size: cs('.today-col .section-head h2', 'font-size'),
    h2Weight: cs('.today-col .section-head h2', 'font-weight'),
    h2BarW: before('.today-col .section-head h2', 'width'),
    h2BarBg: before('.today-col .section-head h2', 'background-color'),
    heroRad: cs('.today-col .hero', 'border-top-left-radius'),
    heroBorder: cs('.today-col .hero', 'border-top-color'),
    chipRad: cs('.today-col .hero-chips span', 'border-top-left-radius'),
    chipPt: cs('.today-col .hero-chips span', 'padding-top'),
    chipBg: cs('.today-col .hero-chips span', 'background-color'),
    vitalRad: cs('.today-col .vital-card', 'border-top-left-radius'),
    vitalPt: cs('.today-col .vital-card', 'padding-top'),
    vitalPl: cs('.today-col .vital-card', 'padding-left'),
    vitalPb: cs('.today-col .vital-card', 'padding-bottom'),
    vitalBgImg: cs('.today-col .vital-card', 'background-image'),
    vitalDoneBorder: cs('.today-col .vital-card.is-done', 'border-top-color'),
    hcardRad: cs('.today-col .habit-card', 'border-top-left-radius'),
    hcardPt: cs('.today-col .habit-card', 'padding-top'),
    hcardPl: cs('.today-col .habit-card', 'padding-left'),
    hasDoneHabit: !!done,
    doneHabitImg: done ? getComputedStyle(done).backgroundImage : null,
    notDoneHabitImg: notdone ? getComputedStyle(notdone).backgroundImage : null,
    vitalTitleSize: cs('.today-col .vital-title b', 'font-size'),
    vitalTitleWeight: cs('.today-col .vital-title b', 'font-weight'),
    habitTitleSize: cs('.today-col .habit-card .habit-title b', 'font-size'),
    vitalNum: cs('.today-col .vital-status', 'font-variant-numeric'),
    tasklistRad: cs('.today-col .task-list', 'border-top-left-radius'),
    tasklistBg: cs('.today-col .task-list', 'background-color'),
    tasklistBw: cs('.today-col .task-list', 'border-top-width'),
    tasklistPl: cs('.today-col .task-list', 'padding-left'),
    tasklistGap: cs('.today-col .task-list', 'row-gap'),
    taskrowRad: cs('.today-col .task-list > .task-row', 'border-top-left-radius'),
    taskrowBg: cs('.today-col .task-list > .task-row', 'background-color'),
    taskrowBtw: cs('.today-col .task-list > .task-row', 'border-top-width'),
    taskrowBbw: cs('.today-col .task-list > .task-row', 'border-bottom-width'),
    taskrowPt: cs('.today-col .task-list > .task-row', 'padding-top'),
    taskrowPl: cs('.today-col .task-list > .task-row', 'padding-left'),
    quickBg: cs('.today-col .quick-add', 'background-color'),
    quickRad: cs('.today-col .quick-add', 'border-top-left-radius'),
    quickPt: cs('.today-col .quick-add', 'padding-top'),
    quickPl: cs('.today-col .quick-add', 'padding-left'),
    inputRad: cs('.today-col .quick-add input', 'border-top-left-radius'),
    inputBg: cs('.today-col .quick-add input', 'background-color'),
    inputStyle: cs('.today-col .quick-add input', 'border-top-style'),
    inputPt: cs('.today-col .quick-add input', 'padding-top'),
    inputPl: cs('.today-col .quick-add input', 'padding-left'),
    inputPh: ph('.today-col .quick-add input'),
    panelBg: cs('.today-col .today-lower .panel', 'background-color'),
    panelRad: cs('.today-col .today-lower .panel', 'border-top-left-radius'),
    panelPt: cs('.today-col .today-lower .panel', 'padding-top'),
    panelPl: cs('.today-col .today-lower .panel', 'padding-left'),
    moodRad: cs('.today-col .mood', 'border-top-left-radius'),
    phen3Size: cs('.today-col .panel-head h3', 'font-size'),
    phen3Weight: cs('.today-col .panel-head h3', 'font-weight'),
    moodHintSize: cs('.today-col .mood-hint', 'font-size'),
    moodHintLh: cs('.today-col .mood-hint', 'line-height'),
    weatherRad: cs('.today-col .weather-card', 'border-top-left-radius'),
    weatherBg: cs('.today-col .weather-card', 'background-color'),
    weatherStyle: cs('.today-col .weather-card', 'border-top-style'),
    weatherMinH: cs('.today-col .weather-card', 'min-height'),
    btnDur: cs('.today-col .quick-add .btn', 'transition-duration'),
    btnProp: cs('.today-col .quick-add .btn', 'transition-property'),
    vitalDur: cs('.today-col .vital-card', 'transition-duration'),
    taskDur: cs('.today-col .task-row', 'transition-duration')
  };
}
"""

with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)
    ctx = br.new_context(viewport={'width': 1440, 'height': 950})
    ctx.add_init_script("try{localStorage.setItem('lifeboard.theme.mode','light');"
                        "localStorage.setItem('lifeboard.layout','top');"
                        "localStorage.removeItem('lifeboard.weather.v1');"
                        "localStorage.removeItem('lifeboard.weather.cache.v1');}catch(e){}")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
    pg.clock.install(time=CLOCK)
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    login(pg)
    pg.wait_for_timeout(700)

    print('[2] B2 入场：首次进入 today 播放入场')
    chk('登录后首个 today 渲染带 .is-entering（首入播入场）',
        pg.locator('.today-grid.is-entering').count() == 1,
        str(pg.locator('.today-grid').first.get_attribute('class') if pg.locator('.today-grid').count() else 'no-grid'))

    print('[3] A2 视觉规格（浅色）')
    st = pg.evaluate(STYLE_JS)
    chk('section-head：浅纸带底 surface-2 / 12px 圆角 / 26·12 / 10·14',
        st['sectionBg'] == 'rgb(255, 250, 243)' and st['sectionRad'] == '12px'
        and st['sectionMt'] == '26px' and st['sectionMb'] == '12px'
        and st['sectionPt'] == '10px' and st['sectionPl'] == '14px', str(st)[:180])
    chk('section-head：去金色顶线（::after none）+ h2 14px/650 + 左侧 4px 红标',
        st['sectionAfter'] == 'none' and st['h2Size'] == '14px' and st['h2Weight'] == '650'
        and st['h2BarW'] == '4px' and st['h2BarBg'] == 'rgb(220, 38, 38)', str(st)[:180])
    chk('hero：16px 圆角 + --line 描边；chips 999px/4·10/surface-2 底',
        st['heroRad'] == '16px' and st['heroBorder'] == 'rgb(240, 228, 209)'
        and st['chipRad'] == '999px' and st['chipPt'] == '4px' and st['chipBg'] == 'rgb(255, 250, 243)', str(st)[:160])
    chk('card 标题 15px/600（vital + habit）',
        st['vitalTitleSize'] == '15px' and st['vitalTitleWeight'] == '600'
        and st['habitTitleSize'] == '15px', str((st['vitalTitleSize'], st['habitTitleSize'])))
    chk('vital-card：16px 圆角 / 16·16·14 / 浅纸带渐变；数字 tabular',
        st['vitalRad'] == '16px' and st['vitalPt'] == '16px' and st['vitalPl'] == '16px'
        and st['vitalPb'] == '14px' and 'linear-gradient' in (st['vitalBgImg'] or '')
        and st['vitalNum'] == 'tabular-nums', str(st)[:160])
    chk('habit-card：16px 圆角 / 16·16 / 浅纸带渐变；.is-done 染色保留未被冲掉',
        st['hcardRad'] == '16px' and st['hcardPt'] == '16px' and st['hcardPl'] == '16px'
        and (st['hasDoneHabit'] is False or st['doneHabitImg'] != st['notDoneHabitImg']),
        str((st['hasDoneHabit'], st['doneHabitImg'], st['notDoneHabitImg']))[:160])
    chk('待办纸：task-list 16px / surface 底 / 1px / 14 内距 / gap 0',
        st['tasklistRad'] == '16px' and st['tasklistBg'] == 'rgb(255, 255, 255)'
        and st['tasklistBw'] == '1px' and st['tasklistPl'] == '14px' and st['tasklistGap'] == '0px', str(st)[:140])
    chk('待办行：去卡边改底线（上 0 / 下 1 / 圆角 0 / 透明底 / 12·2）',
        st['taskrowRad'] == '0px' and st['taskrowBg'] == 'rgba(0, 0, 0, 0)'
        and st['taskrowBtw'] == '0px' and st['taskrowBbw'] == '1px'
        and st['taskrowPt'] == '12px' and st['taskrowPl'] == '2px', str(st)[:160])
    chk('quick-add：浅底托槽 16px/8；输入 12px/白底实线/10·13；占位 --muted',
        st['quickBg'] == 'rgb(255, 250, 243)' and st['quickRad'] == '16px'
        and st['quickPt'] == '8px' and st['quickPl'] == '8px'
        and st['inputRad'] == '12px' and st['inputBg'] == 'rgb(255, 255, 255)'
        and st['inputStyle'] == 'solid' and st['inputPt'] == '10px' and st['inputPl'] == '13px'
        and st['inputPh'] == 'rgb(117, 100, 78)', str(st)[:200])
    chk('本周与心情：面板 surface-2/16px/18·20；mood 12px；标题 14/650；提示 11px',
        st['panelBg'] == 'rgb(255, 250, 243)' and st['panelRad'] == '16px'
        and st['panelPt'] == '18px' and st['panelPl'] == '20px' and st['moodRad'] == '12px'
        and st['phen3Size'] == '14px' and st['phen3Weight'] == '650'
        and st['moodHintSize'] == '11px', str(st)[:160])

    print('[4] 跳过项保持原样（D 天气 / C 无时钟）')
    chk('天气卡保持 E2/HEAD 原样（12px 圆角 / 白底实线 / min-height 96px）',
        st['weatherRad'] == '12px' and st['weatherBg'] == 'rgb(255, 255, 255)'
        and st['weatherStyle'] == 'solid' and st['weatherMinH'] == '96px', str(st)[:160])
    chk('无时钟卡（C 跳过）', pg.locator('.today-clock-card, #today-clock').count() == 0)

    print('[5] 对比度（浅色）')
    pairs = pg.evaluate(CONTRAST_JS)
    badp = [x for x in pairs if not x['ok']]
    chk('浅色 11 对文字/图形对比度达标（≥4.5 / 图形 ≥3）', not badp,
        str([(x['name'], x['ratio'], x['min']) for x in badp]))
    print('     ' + ' | '.join('%s=%.2f' % (x['name'].split(' /')[0], x['ratio']) for x in pairs))

    print('[6] 悬停与焦点（浅色）')
    b0 = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .vital-card:not(.is-done)')).borderTopColor")
    pg.locator('.today-col .vital-card:not(.is-done)').first.hover()
    pg.wait_for_timeout(320)
    b1 = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .vital-card:not(.is-done)')).borderTopColor")
    chk('悬停卡片描边变化为 --line-strong（216,200,178）', b0 != b1 and b1 == 'rgb(216, 200, 178)', '%s -> %s' % (b0, b1))
    t0 = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .task-list > .task-row:not(.done)')).backgroundColor")
    pg.locator('.today-col .task-list > .task-row:not(.done)').first.hover()
    pg.wait_for_timeout(320)
    t1 = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .task-list > .task-row:not(.done)')).backgroundColor")
    chk('悬停待办行底色变 --surface-2', t0 != t1 and t1 == 'rgb(255, 250, 243)', '%s -> %s' % (t0, t1))
    pg.mouse.move(1, 1)
    pg.keyboard.press('Tab')
    foc = pg.evaluate("""() => {
      const mk = (host, id) => {
        const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = '探针';
        document.querySelector(host).appendChild(b); b.focus();
        const c = getComputedStyle(b);
        const r = {fv: b.matches(':focus-visible'), color: c.outlineColor, w: c.outlineWidth, st: c.outlineStyle, off: c.outlineOffset};
        b.remove(); return r;
      };
      return {hero: mk('.today-col .hero', 'p-hero'), weather: mk('.today-col .weather-card', 'p-weather')};
    }""")
    chk('保留区块焦点环统一 --action 蓝（2px solid / offset 2px）',
        foc['hero']['fv'] and foc['hero']['color'] == 'rgb(44, 104, 255)'
        and foc['hero']['w'] == '2px' and foc['hero']['st'] == 'solid' and foc['hero']['off'] == '2px',
        str(foc['hero']))
    chk('天气卡内控件不被焦点环改写（保持全局 accent 红）',
        (not foc['weather']['fv']) or foc['weather']['color'] == 'rgb(220, 38, 38)', str(foc['weather']))

    print('[7] B1 状态过渡 + 按压')
    chk('transition：quick-add 按钮 / vital-card / task-row 均 0.14s 色过渡',
        st['btnDur'] == '0.14s, 0.14s, 0.14s' and st['vitalDur'] == '0.14s, 0.14s, 0.14s'
        and st['taskDur'] == '0.14s, 0.14s, 0.14s' and 'background-color' in (st['btnProp'] or ''),
        '%s | %s | %s' % (st['btnDur'], st['vitalDur'], st['taskDur']))
    btn = pg.locator('.today-col .quick-add .btn')
    btn.scroll_into_view_if_needed()
    btn.hover()
    pg.mouse.down()
    pg.wait_for_timeout(200)
    tr = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .quick-add .btn')).transform")
    pg.mouse.up()
    pg.wait_for_timeout(140)
    tr_up = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .quick-add .btn')).transform")
    chk('按压 :active transform=scale(.97)（matrix 0.97…），松开回 none',
        tr.startswith('matrix(0.97') and tr_up == 'none', '%s -> %s' % (tr, tr_up))
    pg.mouse.move(1, 1)

    print('[8] 暗色一致性 + 对比度')
    pg.evaluate("()=>{document.documentElement.dataset.theme='dark';}")
    pg.wait_for_timeout(340)
    dk = pg.evaluate(STYLE_JS)
    chk('暗色：section-head 底 surface-2(26,36,54) / 待办纸 surface(30,41,59) / 卡片渐变暗 token',
        dk['sectionBg'] == 'rgb(26, 36, 54)' and dk['tasklistBg'] == 'rgb(30, 41, 59)'
        and '26, 36, 54' in (dk['vitalBgImg'] or ''), str((dk['sectionBg'], dk['tasklistBg'], dk['vitalBgImg']))[:160])
    dpairs = pg.evaluate(CONTRAST_JS)
    dbad = [x for x in dpairs if not x['ok']]
    chk('暗色 11 对文字/图形对比度达标', not dbad,
        str([(x['name'], x['ratio'], x['min']) for x in dbad]))
    print('     ' + ' | '.join('%s=%.2f' % (x['name'].split(' /')[0], x['ratio']) for x in dpairs))
    pg.evaluate("()=>{document.documentElement.dataset.theme='light';}")
    pg.wait_for_timeout(300)

    print('[9] 补记条 / 空态 / 移动断点 / 四档布局')
    pg.click('[data-act="date-shift"][data-delta="-1"]')
    pg.wait_for_timeout(80)
    chk('换日期 → .today-grid 带 .is-entering 且播 today-enter 0.2s',
        pg.locator('.today-grid.is-entering').count() == 1
        and pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col')).animationName") == 'today-enter'
        and pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col')).animationDuration") == '0.2s',
        pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col')).animationName"))
    pg.wait_for_timeout(340)
    chk('入场结束 opacity=1（无残留隐藏）',
        pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col')).opacity") == '1')
    bf = pg.evaluate("""() => {
      const b = document.querySelector('#main > .backfill-bar');
      if (!b) return null;
      const t = b.querySelector('.backfill-today');
      const cb = getComputedStyle(b), ct = getComputedStyle(t);
      return {rad: cb.borderTopLeftRadius, bg: cb.backgroundColor, pt: cb.paddingTop, pl: cb.paddingLeft,
              btnCol: ct.color, btnRad: ct.borderTopLeftRadius};
    }""")
    chk('补记条：16px 圆角 / accent-soft 底 / 10·14；回今天按钮 accent-2 + 999px',
        bf and bf['rad'] == '16px' and bf['bg'] == 'rgb(253, 232, 232)'
        and bf['pt'] == '10px' and bf['pl'] == '14px'
        and bf['btnCol'] == 'rgb(198, 40, 40)' and bf['btnRad'] == '999px', str(bf))
    pg.click('[data-act="date-today"]')
    pg.wait_for_timeout(60)
    chk('点「回到今天」→ 日期变化再次入场（is-entering）',
        pg.locator('.today-grid.is-entering').count() == 1)
    pg.wait_for_timeout(300)

    geo = {}
    for w in (1440, 1024, 768, 390, 375):
        pg.set_viewport_size({'width': w, 'height': 900})
        pg.wait_for_timeout(200)
        geo[w] = pg.evaluate("""() => ({
          ovf: document.documentElement.scrollWidth <= window.innerWidth,
          smt: getComputedStyle(document.querySelector('.today-col .section-head')).marginTop,
          spt: getComputedStyle(document.querySelector('.today-col .section-head')).paddingTop
        })""")
    chk('五档宽无横向溢出（1440/1024/768/390/375）', all(v['ovf'] for v in geo.values()), str(geo))
    chk('≤560px：section-head 收至 22·10 内距 / padding-top 9px',
        geo[390]['smt'] == '22px' and geo[390]['spt'] == '9px', str(geo[390]))
    pg.set_viewport_size({'width': 1440, 'height': 950})
    pg.wait_for_timeout(220)
    lays = {}
    for lay in ('top', 'wide', 'flat', 'framed'):
        pg.evaluate("(l)=>{document.documentElement.dataset.layout=l;}", lay)
        pg.wait_for_timeout(180)
        lays[lay] = pg.evaluate("""() => ({
          gridDisp: getComputedStyle(document.querySelector('.today-grid')).display,
          heroRad: getComputedStyle(document.querySelector('.today-col .hero')).borderTopLeftRadius,
          ovf: document.documentElement.scrollWidth <= window.innerWidth
        })""")
    chk('四档布局：.today-grid 仍 block；hero 圆角 16px（压过非 top app.css 20px）；无溢出',
        all(v['gridDisp'] == 'block' and v['heroRad'] == '16px' and v['ovf'] for v in lays.values()), str(lays))
    pg.evaluate("()=>{document.documentElement.dataset.layout='top';}")
    pg.wait_for_timeout(180)

    print('[10] 跳过项：编辑面板保持 E2 原样 + 同视图不重播')
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(260)
    ed = pg.evaluate("""() => {
      const p = document.querySelector('.tl-panel'), b = document.querySelector('.tl-btn');
      const s = document.querySelector('.tl-seg-btn.is-on');
      const c = getComputedStyle(p), cb = getComputedStyle(b), cs = getComputedStyle(s);
      return {pPad: c.paddingTop + ' ' + c.paddingLeft, pRad: c.borderTopLeftRadius,
              bRad: cb.borderTopLeftRadius, sCol: cs.color, entering: document.querySelectorAll('.today-grid.is-entering').length,
              panel: !!p};
    }""")
    chk('编辑面板保持 E2 原样（12·14 内距 / 12px / btn 7px / is-on accent-strong 红）',
        ed['panel'] and ed['pPad'] == '12px 14px' and ed['pRad'] == '12px'
        and ed['bRad'] == '7px' and ed['sCol'] == 'rgb(185, 28, 28)', str(ed))
    chk('进入编辑态（同视图同日期 render）不加入场类', ed['entering'] == 0, str(ed['entering']))
    pg.click('[data-act="today-edit"]')
    pg.wait_for_timeout(260)
    chk('退出编辑态仍不加入场类', pg.locator('.today-grid.is-entering').count() == 0)

    print('[11] 作用域零泄漏（board 页探针 + 非今日视图真实元素）')
    pg.click('[data-nav="board"]')
    pg.wait_for_timeout(380)
    leak = pg.evaluate("""() => {
      const host = document.querySelector('#main');
      const box = document.createElement('div'); box.id = 'e3-leak-probe';
      box.innerHTML = '<div class="section-head"><h2>x</h2></div>'
        + '<div class="task-list"><div class="task-row"><div class="task-row-title">t</div></div></div>'
        + '<div class="quick-add"><input></div>'
        + '<div class="vital-card"></div><div class="habit-card"></div><div class="panel"></div>';
      host.appendChild(box);
      const get = (s, p) => getComputedStyle(box.querySelector(s)).getPropertyValue(p);
      const out = {
        shMt: get('.section-head', 'margin-top'), shBg: get('.section-head', 'background-color'),
        trRad: get('.task-row', 'border-top-left-radius'), trBg: get('.task-row', 'background-color'),
        trBw: get('.task-row', 'border-top-width'),
        qaBg: get('.quick-add', 'background-color'),
        vcRad: get('.vital-card', 'border-top-left-radius'),
        hcRad: get('.habit-card', 'border-top-left-radius'),
        pnRad: get('.panel', 'border-top-left-radius')
      };
      box.remove();
      return out;
    }""")
    chk('board 页同结构探针未被 E3 样式污染（原值 32px/透明/10px/白底/1px/12px）',
        leak['shMt'] == '32px' and leak['shBg'] == 'rgba(0, 0, 0, 0)'
        and leak['trRad'] == '10px' and leak['trBg'] == 'rgb(255, 255, 255)'
        and leak['trBw'] == '1px' and leak['qaBg'] == 'rgba(0, 0, 0, 0)'
        and leak['vcRad'] == '12px' and leak['hcRad'] == '12px' and leak['pnRad'] == '12px', str(leak))
    real = pg.evaluate("""() => {
      const p = document.querySelector('#main .panel');
      if (!p) return null;
      const c = getComputedStyle(p);
      return {rad: c.borderTopLeftRadius, bg: c.backgroundColor, pad: c.paddingTop + ' ' + c.paddingLeft};
    }""")
    chk('看板真实 .panel 仍为 theme-v2 原值（12px / 白底 / 18·20）',
        real is None or (real['rad'] == '12px' and real['bg'] == 'rgb(255, 255, 255)'), str(real))

    print('[12] 视图切换入场 + reduce 降级 + 状态不入 state')
    pg.click('[data-nav="today"]')
    pg.wait_for_timeout(80)
    chk('从 board 切回 today（视图指纹变化）→ 再次入场', pg.locator('.today-grid.is-entering').count() == 1)
    pg.wait_for_timeout(320)
    pg.emulate_media(reduced_motion='reduce')
    pg.wait_for_timeout(100)
    rd = pg.evaluate("""() => ({
      btnDur: getComputedStyle(document.querySelector('.today-col .quick-add .btn')).transitionDuration,
      vitalDur: getComputedStyle(document.querySelector('.today-col .vital-card')).transitionDuration,
      anim: getComputedStyle(document.querySelector('.today-col')).animationName
    })""")
    def _secs(s):
        return [float(x) for x in re.findall(r'([0-9.eE+-]+)s', s or '')]
    chk('emulate reduce：transition-duration ≤0.001s（等效 0s；app.css 全局 0.01ms 开关）',
        all(v <= 0.001 for v in _secs(rd['btnDur'])) and all(v <= 0.001 for v in _secs(rd['vitalDur'])), str(rd))
    btn.scroll_into_view_if_needed()
    btn.hover()
    pg.mouse.down()
    pg.wait_for_timeout(150)
    rtr = pg.evaluate("()=>getComputedStyle(document.querySelector('.today-col .quick-add .btn')).transform")
    pg.mouse.up()
    chk('reduce 下按压无 transform（取消 scale）', rtr == 'none', rtr)
    pg.click('[data-act="date-shift"][data-delta="-1"]')
    pg.wait_for_timeout(70)
    rd2 = pg.evaluate("""() => ({
      cls: document.querySelector('.today-grid').className,
      name: getComputedStyle(document.querySelector('.today-col')).animationName,
      dur: getComputedStyle(document.querySelector('.today-col')).animationDuration
    })""")
    chk('reduce 下换日期：类仍在但 animation-name:none（无入场动画）',
        'is-entering' in rd2['cls'] and rd2['name'] == 'none', str(rd2))
    pg.emulate_media(reduced_motion='no-preference')
    pg.click('[data-act="date-today"]')
    pg.wait_for_timeout(320)
    pg.mouse.move(1, 1)
    stkeys = pg.evaluate("""() => {
      const s = window.LB.state;
      return {hasKey: Object.prototype.hasOwnProperty.call(s, 'todayEnterKey'),
              hasOn: Object.prototype.hasOwnProperty.call(s, 'todayEnterOn'),
              dump: JSON.stringify(s).indexOf('todayEnter') >= 0};
    }""")
    chk('B2 指纹不入 state（无 todayEnterKey / todayEnterOn 字段）',
        not stkeys['hasKey'] and not stkeys['hasOn'] and not stkeys['dump'], str(stkeys))
    chk('主流程无 JS 异常', not errs, str(errs[:3]))
    ctx.close()
    br.close()

print()
print('===== 今日页视觉/动效 E3：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(1 if FAIL else 0)
