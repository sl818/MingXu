# -*- coding: utf-8 -*-
"""天气卡骨架 + D-1 设置闭环（阶段 4 批 E2 · 裁定 D/D-1）。

全部外部请求只走 page.route 桩（不打真网）：
  [A] 默认态：非本机 host 请求 = 0；占位「天气 · 未启用」+「设置」；min-height 96px；
      设置表单不保存不请求；geocode 无结果 / HTTP 500 → 中文提示且不启用；
      启用内置 Open-Meteo（城市北京）→ geocode 1 次 + 天气 1 次 → 写缓存/渲染；
      reload 命中缓存 → 0 新请求直接显示；TTL 过期 → 仅 1 次天气请求（不重复 geocode）；
      500 / 坏 JSON / 断网 → 占位 + 重试；陈旧缓存显示 +「上次结果（HH:MM）」；
      手动重试 → 恢复成功；停用 → 回占位且缓存清除；hidden 时既不渲染也不请求。
  [B] 挂起请求不阻塞首屏（测量到 .hero 可见毫秒数）→ 5000ms 超时落「天气加载超时」+ 重试
      → 手动重试成功。
运行（必须完整路径）：
  C:/Users/slgzs/.workbuddy/binaries/python/envs/default/Scripts/python e2e/verify-weather-card.py
"""
import json
import os
import sys
import time

ROOT = 'C:/Users/slgzs/Desktop/ai-codex/workbuddy/Todo'
sys.path.insert(0, os.path.join(ROOT, 'e2e'))
sys.argv = [sys.argv[0]]
from _boot import *  # noqa: E402,F401,F403
from playwright.sync_api import sync_playwright  # noqa: E402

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


def login(pg):
    if pg.locator('[data-act="cloud-login"]').count():
        pg.click('[data-act="cloud-login"]')
        pg.wait_for_timeout(400)
        pg.fill('input[name="email"]', 'test@example.com')
        pg.fill('input[name="password"]', 'test@example.com')
        pg.click('form.modal-card button[type="submit"]')
        pg.wait_for_timeout(2600)


def wsnap(pg):
    return pg.evaluate("() => window.__lbWeather ? window.__lbWeather.snapshot() : null")


def wait_until(pg, fn, timeout=7000, interval=120):
    end = time.time() + timeout / 1000.0
    while time.time() < end:
        try:
            if fn():
                return True
        except Exception:
            pass
        pg.wait_for_timeout(interval)
    return False


def card_text(pg):
    return (pg.locator('#today-weather-card').inner_text() or '') if pg.locator('#today-weather-card').count() else ''


with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', headless=True)

    # ============================================================ Context A
    ctx = br.new_context(viewport={'width': 1512, 'height': 950})
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:180]))
    ext = []
    pg.on('request', lambda r: ext.append(r.url) if not any(h in r.url for h in ('127.0.0.1', 'localhost')) else None)

    geo_calls = [0]
    weather_calls = [0]
    geo_mode = ['ok']
    w_mode = ['ok']
    w_payload = [{'current': {'temperature_2m': 12.3, 'weather_code': 1}}]

    def geo_handler(route):
        geo_calls[0] += 1
        m = geo_mode[0]
        if m == 'empty':
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'results': []}))
        elif m == '500':
            route.fulfill(status=500, content_type='application/json', body='{}')
        else:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({
                'results': [{'name': '北京', 'latitude': 39.9, 'longitude': 116.4}]}))

    def w_handler(route):
        weather_calls[0] += 1
        m = w_mode[0]
        if m == '500':
            route.fulfill(status=500, content_type='application/json', body='{}')
        elif m == 'badjson':
            route.fulfill(status=200, content_type='application/json', body='not-json')
        elif m == 'abort':
            route.abort()
        elif m == 'hang':
            return   # 故意不响应：请求保持挂起
        else:
            route.fulfill(status=200, content_type='application/json',
                          body=json.dumps(w_payload[0], ensure_ascii=False))

    pg.route('https://geocoding-api.open-meteo.com/**', geo_handler)
    pg.route('https://api.open-meteo.com/**', w_handler)
    pg.goto('http://127.0.0.1:%d/index.html' % port, wait_until='networkidle')
    pg.wait_for_timeout(700)
    login(pg)
    pg.wait_for_timeout(700)

    print('[A1] 默认关闭：零外部请求 + 占位 + 固定高度')
    chk('默认非本机 host 请求数 = 0', len(ext) == 0, str(ext[:5]))
    chk('默认配置 enabled=false / 无缓存 / 未打开设置',
        (wsnap(pg) or {}).get('config', {}).get('enabled') is False and
        wsnap(pg).get('cache') is None and wsnap(pg).get('settingsOpen') is False, str(wsnap(pg)))
    chk('内置 provider open-meteo 已注册', 'open-meteo' in (wsnap(pg) or {}).get('providers', []),
        str((wsnap(pg) or {}).get('providers')))
    chk('默认占位「天气 · 未启用」+「设置」按钮',
        pg.locator('#today-weather-card').count() == 1 and '天气 · 未启用' in card_text(pg) and
        pg.locator('#today-weather-card [data-act="weather-settings"]').count() == 1)
    mh = pg.evaluate("() => { const e=document.getElementById('today-weather-card'); const cs=getComputedStyle(e); return {min: cs.minHeight, h: Math.round(e.getBoundingClientRect().height)}; }")
    chk('天气卡 min-height:96px 防 CLS', mh['min'] == '96px' and mh['h'] >= 96, str(mh))
    chk('默认不渲染设置表单', pg.locator('.weather-form').count() == 0)

    print('[A2] 设置入口：配置菜单 / 不保存不请求 / geocode 失败不启用')
    pg.click('#today-weather-card [data-act="weather-settings"]')
    pg.wait_for_timeout(220)
    opts = pg.locator('.weather-form [name="provider"] option').all_inner_texts()
    chk('设置表单出现：数据源下拉含未启用 + Open-Meteo、城市输入',
        pg.locator('.weather-form').count() == 1 and len(opts) >= 2 and
        any('未启用' in x for x in opts) and any('Open-Meteo' in x for x in opts) and
        pg.locator('.weather-form [name="city"]').count() == 1, str(opts))
    chk('打开设置表单本身不请求', len(ext) == 0 and weather_calls[0] == 0 and geo_calls[0] == 0)
    pg.select_option('.weather-form [name="provider"]', 'open-meteo')
    pg.fill('.weather-form [name="city"]', '不存在城')
    geo_mode[0] = 'empty'
    pg.click('.weather-form [data-act="weather-save"]')
    ok_empty = wait_until(pg, lambda: '找不到城市' in (wsnap(pg) or {}).get('formMsg', ''))
    chk('geocode 无结果 → 中文提示「找不到城市…」', ok_empty and '找不到城市' in card_text(pg), card_text(pg))
    chk('geocode 无结果 → 不写入 enabled、无天气请求、仍为未启用占位',
        wsnap(pg)['config']['enabled'] is False and weather_calls[0] == 0 and
        '天气 · 未启用' in card_text(pg), str(wsnap(pg)['config']))
    geo_mode[0] = '500'
    pg.click('.weather-form [data-act="weather-save"]')
    ok_g500 = wait_until(pg, lambda: '查找城市失败' in (wsnap(pg) or {}).get('formMsg', ''))
    chk('geocode HTTP 500 → 中文提示「查找城市失败…」且仍不启用',
        ok_g500 and wsnap(pg)['config']['enabled'] is False and weather_calls[0] == 0,
        str(wsnap(pg)))
    chk('失败后表单仍保留输入的城市名', pg.locator('.weather-form [name="city"]').input_value() == '不存在城')

    print('[A3] 启用内置 Open-Meteo：先 geocode 后天气，各 1 次，写缓存/渲染')
    ext.clear()
    geo_calls[0] = 0
    weather_calls[0] = 0
    geo_mode[0] = 'ok'
    w_mode[0] = 'ok'
    pg.fill('.weather-form [name="city"]', '北京')
    pg.click('.weather-form [data-act="weather-save"]')
    ok_en = wait_until(pg, lambda: (wsnap(pg) or {}).get('status') == 'ok' and
                       (wsnap(pg).get('cache') or {}).get('data', {}).get('tempC') == 12.3, timeout=8000)
    sw = wsnap(pg)
    chk('保存成功 → 启用并只请求 1 次 geocode + 1 次天气',
        ok_en and geo_calls[0] == 1 and weather_calls[0] == 1, 'geo=%s w=%s snap=%s' % (geo_calls[0], weather_calls[0], sw))
    chk('配置存 localStorage：enabled/provider/place',
        sw['config'] == {'enabled': True, 'provider': 'open-meteo',
                         'place': {'name': '北京', 'lat': 39.9, 'lon': 116.4}}, str(sw['config']))
    chk('缓存结构 {provider,place,data,fetchedAt}，TTL=30min',
        sw['cache']['provider'] == 'open-meteo' and sw['cache']['data'] == {'text': '晴间多云', 'tempC': 12.3} and
        sw['cache']['fetchedAt'] > 0 and sw['ttlMs'] == 1800000 and sw['timeoutMs'] == 5000, str(sw['cache']))
    chk('外链只访问 open-meteo 域（允许的两个桩地址）',
        len(ext) == 2 and all('open-meteo.com' in u for u in ext), str(ext))
    chk('卡片渲染 12.3°C + 晴间多云 + 更新于 + 设置按钮',
        '12.3°C' in card_text(pg) and '晴间多云' in card_text(pg) and '更新于' in card_text(pg) and
        pg.locator('#today-weather-card [data-act="weather-settings"]').count() == 1, card_text(pg))
    chk('成功保存后设置表单收起', wsnap(pg)['settingsOpen'] is False and pg.locator('.weather-form').count() == 0)

    print('[A4] 缓存：TTL 内 reload 直接命中不请求；TTL 过期仅重拉天气不 geocode')
    old_fa = wsnap(pg)['cache']['fetchedAt']
    geo_calls[0] = 0
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(1300)
    chk('TTL 内 reload：0 次新请求，直接显示缓存 12.3°C',
        geo_calls[0] == 0 and weather_calls[0] == 0 and '12.3°C' in card_text(pg),
        'geo=%s w=%s card=%s' % (geo_calls[0], weather_calls[0], card_text(pg)))
    chk('缓存 fetchedAt 未被改写', wsnap(pg)['cache']['fetchedAt'] == old_fa)
    pg.evaluate("""() => {
        const c = JSON.parse(localStorage.getItem('lifeboard.weather.cache.v1') || '{}');
        c.fetchedAt = Date.now() - 1800000 - 1000;
        localStorage.setItem('lifeboard.weather.cache.v1', JSON.stringify(c));
    }""")
    w_payload[0] = {'current': {'temperature_2m': 20.5, 'weather_code': 3}}
    geo_calls[0] = 0
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    ok_ttl = wait_until(pg, lambda: '20.5°C' in card_text(pg), timeout=7000)
    chk('TTL 过期：仅重拉 1 次天气（geocode=0），显示新值 20.5°C 阴',
        ok_ttl and weather_calls[0] == 1 and geo_calls[0] == 0 and '阴' in card_text(pg),
        'geo=%s w=%s card=%s' % (geo_calls[0], weather_calls[0], card_text(pg)))
    chk('TTL 过期重拉后缓存 fetchedAt 更新',
        wsnap(pg)['cache']['fetchedAt'] > old_fa and wsnap(pg)['cache']['data']['tempC'] == 20.5,
        str(wsnap(pg)['cache']))

    print('[A5] 失败容错：500 / 坏 JSON / 断网 + 陈旧缓存 + 手动重试')
    # 陈旧缓存 + 500：应显示旧值 + 上次结果 + 重试
    pg.evaluate("""() => {
        const c = JSON.parse(localStorage.getItem('lifeboard.weather.cache.v1') || '{}');
        c.fetchedAt = Date.now() - 1800000 - 1000;
        localStorage.setItem('lifeboard.weather.cache.v1', JSON.stringify(c));
    }""")
    w_mode[0] = '500'
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    ok_500 = wait_until(pg, lambda: (wsnap(pg) or {}).get('status') == 'error', timeout=6000)
    pg.wait_for_timeout(700)
    chk('HTTP 500 → error 占位 + 重试按钮 + pageerror 0',
        ok_500 and '暂时无法获取天气' in card_text(pg) and
        pg.locator('#today-weather-card [data-act="weather-retry"]').count() == 1 and not errs,
        card_text(pg) + ' / ' + str(errs))
    chk('陈旧缓存：显示旧值 20.5°C +「显示上次结果（HH:MM）」',
        '20.5°C' in card_text(pg) and '显示上次结果' in card_text(pg), card_text(pg))
    chk('失败后不自动重试循环（请求数保持 1 次）', weather_calls[0] == 1, str(weather_calls[0]))
    # 无缓存 + 坏 JSON
    pg.evaluate("() => localStorage.removeItem('lifeboard.weather.cache.v1')")
    w_mode[0] = 'badjson'
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    ok_bad = wait_until(pg, lambda: (wsnap(pg) or {}).get('status') == 'error', timeout=6000)
    chk('坏 JSON → 失败占位 + 无缓存旧值 + pageerror 0',
        ok_bad and '暂时无法获取天气' in card_text(pg) and '显示上次结果' not in card_text(pg) and
        wsnap(pg)['cache'] is None and not errs, card_text(pg))
    # 无缓存 + 断网
    w_mode[0] = 'abort'
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    ok_off = wait_until(pg, lambda: (wsnap(pg) or {}).get('status') == 'error', timeout=6000)
    chk('断网（route.abort）→ 失败占位 + pageerror 0',
        ok_off and '暂时无法获取天气' in card_text(pg) and not errs, card_text(pg))
    # 手动重试成功
    w_mode[0] = 'ok'
    w_payload[0] = {'current': {'temperature_2m': 15.6, 'weather_code': 0}}
    weather_calls[0] = 0
    pg.click('#today-weather-card [data-act="weather-retry"]')
    ok_retry = wait_until(pg, lambda: '15.6°C' in card_text(pg) and (wsnap(pg) or {}).get('status') == 'ok', timeout=6000)
    chk('点重试 → 发起 1 次请求并恢复成功 15.6°C 晴',
        ok_retry and '晴' in card_text(pg) and weather_calls[0] == 1 and
        wsnap(pg)['cache']['data'] == {'text': '晴', 'tempC': 15.6},
        'w=%s card=%s' % (weather_calls[0], card_text(pg)))

    print('[A6] 停用：回占位、清缓存、之后零请求')
    pg.click('#today-weather-card [data-act="weather-settings"]')
    pg.wait_for_timeout(200)
    chk('已启用态点设置也能打开表单并带停用按钮',
        pg.locator('.weather-form [data-act="weather-disable"]').count() == 1)
    pg.click('.weather-form [data-act="weather-disable"]')
    pg.wait_for_timeout(300)
    sw = wsnap(pg)
    chk('停用：config 清除 / 缓存清除 / 占位回归',
        sw['config'] == {'enabled': False, 'provider': '', 'place': {'name': '', 'lat': None, 'lon': None}} and
        sw['cache'] is None and '天气 · 未启用' in card_text(pg), str(sw))
    geo_calls[0] = 0
    weather_calls[0] = 0
    ext.clear()
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(800)
    chk('停用后 reload：零请求、仍占位',
        geo_calls[0] == 0 and weather_calls[0] == 0 and len(ext) == 0 and '天气 · 未启用' in card_text(pg),
        'geo=%s w=%s ext=%s' % (geo_calls[0], weather_calls[0], ext[:3]))

    print('[A7] 被 hidden 时既不渲染也不发请求')
    pg.click('#today-weather-card [data-act="weather-settings"]')
    pg.wait_for_timeout(200)
    pg.select_option('.weather-form [name="provider"]', 'open-meteo')
    pg.fill('.weather-form [name="city"]', '北京')
    w_payload[0] = {'current': {'temperature_2m': 8.8, 'weather_code': 2}}
    pg.click('.weather-form [data-act="weather-save"]')
    wait_until(pg, lambda: (wsnap(pg) or {}).get('status') == 'ok', timeout=7000)
    chk('hidden 用例前置：已启用并成功获取', '8.8°C' in card_text(pg), card_text(pg))
    pg.evaluate("() => localStorage.removeItem('lifeboard.weather.cache.v1')")
    board['data']['todayLayout'] = {'hidden': ['weather'], 'order': [], 'size': {}, 'span': {}}
    board['data']['todayLayoutAt'] = 1700000000000
    geo_calls[0] = 0
    weather_calls[0] = 0
    pg.reload(wait_until='networkidle')
    pg.wait_for_timeout(900)
    chk('hidden=weather：卡片不在 DOM、零请求（配置仍 enabled）',
        pg.locator('#today-weather-card').count() == 0 and weather_calls[0] == 0 and geo_calls[0] == 0 and
        wsnap(pg)['config']['enabled'] is True,
        'w=%s geo=%s cfg=%s' % (weather_calls[0], geo_calls[0], wsnap(pg)['config']))
    board['data']['todayLayout'] = {'hidden': [], 'order': [], 'size': {}, 'span': {}}
    board['data']['todayLayoutAt'] = 0

    chk('Context A 无 JS 异常', not errs, str(errs))
    state_b = ctx.storage_state()
    ctx.close()

    # ============================================================ Context B
    print('[B] 挂起请求不阻塞首屏 + 5000ms 超时 + 手动重试（注入桩 provider，零外网）')
    ctx2 = br.new_context(viewport={'width': 1512, 'height': 950}, storage_state=state_b)
    # 通过拦截 window.__lbWeather 的赋值，在模块注册后立刻注入一个可挂起的桩 provider
    ctx2.add_init_script("""(() => {
        try {
            localStorage.setItem('lifeboard.weather.v1', JSON.stringify({
                enabled: true, provider: 'stub-hang',
                place: { name: '测试城', lat: 1, lon: 2 }
            }));
            localStorage.removeItem('lifeboard.weather.cache.v1');
        } catch (e) {}
        window.__stubCalls = 0;
        window.__stubMode = 'hang';
        Object.defineProperty(window, '__lbWeather', {
            configurable: true,
            get() { return window.__lbw; },
            set(v) {
                window.__lbw = v;
                if (v && v.register) {
                    v.register('stub-hang', {
                        label: '挂起桩',
                        geocode: () => Promise.resolve({ name: '测试城', lat: 1, lon: 2 }),
                        fetchWeather: () => {
                            window.__stubCalls++;
                            if (window.__stubMode === 'hang') return new Promise(function () {});
                            return Promise.resolve({ text: '晴', tempC: 6.7 });
                        }
                    });
                }
            }
        });
    })();""")
    pg2 = ctx2.new_page()
    errs2 = []
    pg2.on('pageerror', lambda e: errs2.append(str(e)[:180]))
    ext2 = []
    pg2.on('request', lambda r: ext2.append(r.url) if not any(h in r.url for h in ('127.0.0.1', 'localhost')) else None)

    t0 = time.monotonic()
    pg2.goto('http://127.0.0.1:%d/index.html' % port, wait_until='commit')
    # 页面完整渲染：.hero 已可见（此时桩 provider 的 Promise 永挂起）
    # 超时放宽到 15s：慢机环境（全量串行/CPU 争用）下本地启动也可能 >5s，
    # 判据不是「启动快」而是「首屏在请求完成前已渲染」—— 用状态仍为 idle/loading 证明未阻塞。
    pg2.wait_for_selector('.today-col .hero', state='visible', timeout=15000)
    first_paint_ms = round((time.monotonic() - t0) * 1000, 1)
    st_now = (wsnap(pg2) or {}).get('status')
    chk('天气请求挂起时首屏已完整渲染（.hero 可见，状态仍为加载占位而非拒绝）',
        first_paint_ms < 15000 and st_now in ('idle', 'loading', 'ok'),
        '%sms status=%s' % (first_paint_ms, st_now))
    chk('挂起期间卡片处于「天气加载中…」占位（非永久空占位）',
        '天气加载中' in card_text(pg2), card_text(pg2))
    chk('挂起期间页面其它区域可用（快速添加输入框存在）', pg2.locator('#quick-form').count() == 1)
    ok_to = wait_until(pg2, lambda: (wsnap(pg2) or {}).get('status') == 'timeout', timeout=12000)
    chk('约 5000ms 后落到「天气加载超时」占位 + 重试按钮（pageerror 0）',
        ok_to and '天气加载超时' in card_text(pg2) and
        pg2.locator('#today-weather-card [data-act="weather-retry"]').count() == 1 and not errs2,
        'status=%s card=%s errs=%s' % ((wsnap(pg2) or {}).get('status'), card_text(pg2), errs2[:2]))
    pg2.wait_for_timeout(700)
    calls1 = pg2.evaluate("() => window.__stubCalls")
    chk('超时后不自动重试循环（桩调用数保持 1 次）', calls1 == 1, str(calls1))
    pg2.evaluate("() => { window.__stubMode = 'ok'; window.__stubCalls = 0; }")
    pg2.click('#today-weather-card [data-act="weather-retry"]')
    ok_r2 = wait_until(pg2, lambda: '6.7°C' in card_text(pg2) and (wsnap(pg2) or {}).get('status') == 'ok', timeout=6000)
    calls2 = pg2.evaluate("() => window.__stubCalls")
    chk('点重试后成功：显示 6.7°C 晴 + 缓存写入（桩调用 1 次）',
        ok_r2 and '晴' in card_text(pg2) and calls2 == 1 and
        (wsnap(pg2)['cache'] or {}).get('data', {}).get('tempC') == 6.7,
        'calls=%s card=%s' % (calls2, card_text(pg2)))
    chk('Context B 全程零外部请求、无 JS 异常', len(ext2) == 0 and not errs2, str(ext2[:3]) + ' / ' + str(errs2[:2]))
    ctx2.close()
    br.close()

print()
print('===== 天气卡 / 设置闭环：%d 通过 / %d 失败 =====' % (PASS, FAIL))
if FAILS:
    print('失败项：', FAILS)
sys.exit(1 if FAIL else 0)
