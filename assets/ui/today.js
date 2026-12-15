/* 明序 · L4 业务域：今日页卡片布局编辑（阶段 4 批 E2）
   ------------------------------------------------------------
   仅承载：
     1) 编辑面板 / 工具条 HTML（纯字符串，不碰 DOM 事件）
     2) todayLayout 的纯函数变换（排序 / 隐藏 / 版式 / 列宽 / 恢复默认）
   约定：
     - todayLayout = { hidden: [], order: [], size: {}, span: {} }，四键固定；
     - order 只管 TODAY_CARDS 的卡片顺序，与常驻习惯卡 cardOrder 完全无关；
     - span 只对 region:'main' 生效；rail 忽略（面板上对应按钮禁用）；
     - 所有写 state / bump todayLayoutAt / save() / render() 仍由宿主 ACTIONS 执行，
       本模块不直接读写 state，也不自己保存。
   依赖：LB.tools.esc（tools.js 已加载）。
   ------------------------------------------------------------ */
(function (w) {
  'use strict';

  const { esc, pad2 } = w.LB.tools;

  let hostRender = function () {};
  let hostNotify = function () {};

  function init(host) {
    if (host && typeof host.render === 'function') hostRender = host.render;
    if (host && typeof host.notify === 'function') hostNotify = host.notify;
  }

  function cloneLayout(layout) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    const out = { hidden: [], order: [], size: {}, span: {} };
    if (Array.isArray(l.hidden)) l.hidden.forEach(function (id) {
      if (typeof id === 'string' && id && out.hidden.indexOf(id) < 0) out.hidden.push(id);
    });
    if (Array.isArray(l.order)) l.order.forEach(function (id) {
      if (typeof id === 'string' && id && out.order.indexOf(id) < 0) out.order.push(id);
    });
    if (l.size && typeof l.size === 'object' && !Array.isArray(l.size)) {
      Object.keys(l.size).forEach(function (id) {
        if (id && (l.size[id] === 'compact' || l.size[id] === 'wide')) out.size[id] = l.size[id];
      });
    }
    if (l.span && typeof l.span === 'object' && !Array.isArray(l.span)) {
      Object.keys(l.span).forEach(function (id) {
        const v = l.span[id];
        if (id && (v === 1 || v === 2 || v === 4)) out.span[id] = v;
      });
    }
    return out;
  }

  function cardById(cards, id) {
    for (let i = 0; i < cards.length; i++) {
      if (cards[i] && cards[i].id === id && cards[i].kind === 'card') return cards[i];
    }
    return null;
  }

  /* 某 region 内可编辑卡（kind:'card'）的当前顺序：
     按 order.indexOf(id) 稳定排序；未出现在 order 的卡按注册表原顺序追加到尾部。
     未知 id 忽略；hidden 不影响本函数（面板里已隐藏卡仍占一行、仍可排序）。 */
  function orderedIds(cards, layout, region) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    const order = Array.isArray(l.order) ? l.order : [];
    const list = [];
    cards.forEach(function (c, i) {
      if (!c || c.region !== region || c.kind !== 'card') return;
      list.push({ id: c.id, i: i, o: order.indexOf(c.id) });
    });
    list.sort(function (a, b) {
      if (a.o >= 0 && b.o >= 0) return a.o - b.o;
      if (a.o >= 0) return -1;
      if (b.o >= 0) return 1;
      return a.i - b.i;
    });
    return list.map(function (x) { return x.id; });
  }

  function hasCustomLayout(layout) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    return !!((l.size && typeof l.size === 'object' && Object.keys(l.size).length > 0) ||
              (l.span && typeof l.span === 'object' && Object.keys(l.span).length > 0));
  }

  /* 同一 region 内移动一格；越界/非 card/无变化返回 null（调用方不写、不 bump）。
     写入的是「全部可编辑卡」的完整顺序（main 在前 rail 在后），
     符合 todayLayout 整份覆盖的合并口径，不存「相对移动」。 */
  function moveCard(layout, cards, id, dir) {
    const meta = cardById(cards, id);
    const d = Number(dir) || 0;
    if (!meta || !d) return null;
    const cur = cloneLayout(layout);
    const mainIds = orderedIds(cards, cur, 'main');
    const railIds = orderedIds(cards, cur, 'rail');
    const ids = meta.region === 'main' ? mainIds : railIds;
    const i = ids.indexOf(id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= ids.length) return null;
    const tmp = ids[i];
    ids[i] = ids[j];
    ids[j] = tmp;
    cur.order = mainIds.concat(railIds);
    return cur;
  }

  function setHidden(layout, cards, id, hidden) {
    const meta = cardById(cards, id);
    if (!meta) return null;
    const cur = cloneLayout(layout);
    const at = cur.hidden.indexOf(id);
    if (hidden) {
      if (at < 0) cur.hidden.push(id);
    } else if (at >= 0) {
      cur.hidden.splice(at, 1);
    }
    return cur;
  }

  function setSize(layout, cards, id, size) {
    const meta = cardById(cards, id);
    if (!meta) return null;
    const v = size === 'compact' || size === 'wide' ? size : '';
    const cur = cloneLayout(layout);
    if (!v) delete cur.size[id];
    else cur.size[id] = v;
    return cur;
  }

  function setSpan(layout, cards, id, span) {
    const meta = cardById(cards, id);
    if (!meta || meta.region !== 'main') return null;
    const n = Number(span);
    const v = (span === 1 || span === 2 || span === 4) || (n === 1 || n === 2 || n === 4) ? n : '';
    const cur = cloneLayout(layout);
    if (!v) delete cur.span[id];
    else cur.span[id] = v;
    return cur;
  }

  function resetLayout() {
    return { hidden: [], order: [], size: {}, span: {} };
  }

  function segBtn(act, dataAttr, value, text, current, ar1a, extra) {
    const on = current === value;
    return '<button type="button" class="tl-seg-btn' + (on ? ' is-on' : '') + '"' +
      ' data-act="' + act + '" data-id="' + esc(ar1a) + '" ' + dataAttr + '="' + esc(value) + '"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      (extra || '') + '>' + esc(text) + '</button>';
  }

  /* 顶部工具条 + 编辑面板（仅 editing 时输出面板）。 */
  function layoutBarHtml(opts) {
    const o = opts || {};
    const editing = !!o.editing;
    const cards = Array.isArray(o.cards) ? o.cards : [];
    const layout = cloneLayout(o.layout);
    if (!editing) {
      return '<div class="today-layout-bar">' +
        '<button type="button" class="btn sm tl-edit-btn" data-act="today-edit"' +
          ' aria-label="编辑今日页卡片布局" title="编辑布局">编辑布局</button>' +
      '</div>';
    }
    const hidden = layout.hidden;
    const size = layout.size;
    const span = layout.span;
    const rows = [];
    let total = 0;
    ['main', 'rail'].forEach(function (region) {
      const ids = orderedIds(cards, layout, region);
      ids.forEach(function (id, idx) {
        const meta = cardById(cards, id) || { id: id, label: id, region: region };
        total++;
        const label = meta.label || id;
        const isHidden = hidden.indexOf(id) >= 0;
        const curSize = size[id] || '';
        const curSpan = region === 'main' && (span[id] === 1 || span[id] === 2 || span[id] === 4)
          ? String(span[id]) : '';
        const disUp = idx <= 0;
        const disDown = idx >= ids.length - 1;
        const spanDis = region !== 'main';
        const spanExtra = spanDis ? ' disabled title="右栏卡片不支持列宽"' : '';
        rows.push(
          '<div class="tl-row' + (isHidden ? ' is-hidden' : '') + '" data-tl-row="' + esc(id) +
            '" data-region="' + region + '">' +
            '<span class="tl-name">' + esc(label) + '</span>' +
            (isHidden ? '<span class="tl-badge">已隐藏</span>' : '') +
            '<span class="tl-ctl">' +
              '<button type="button" class="tl-btn" data-act="today-move" data-id="' + esc(id) +
                '" data-dir="-1" aria-label="上移 ' + esc(label) + '" title="上移"' +
                (disUp ? ' disabled' : '') + '>↑</button>' +
              '<button type="button" class="tl-btn" data-act="today-move" data-id="' + esc(id) +
                '" data-dir="1" aria-label="下移 ' + esc(label) + '" title="下移"' +
                (disDown ? ' disabled' : '') + '>↓</button>' +
              '<button type="button" class="tl-btn" data-act="today-' + (isHidden ? 'show' : 'hide') +
                '" data-id="' + esc(id) + '" aria-label="' + (isHidden ? '显示 ' : '隐藏 ') + esc(label) +
                '" title="' + (isHidden ? '显示' : '隐藏') + '">' + (isHidden ? '显示' : '隐藏') + '</button>' +
              '<span class="tl-group" role="group" aria-label="版式 ' + esc(label) + '">' +
                '<span class="tl-group-label">版式</span>' +
                segBtn('today-size', 'data-size', '', '默认', curSize, id, '') +
                segBtn('today-size', 'data-size', 'compact', '紧凑', curSize, id, '') +
                segBtn('today-size', 'data-size', 'wide', '宽', curSize, id, '') +
              '</span>' +
              '<span class="tl-group" role="group" aria-label="列宽 ' + esc(label) + '">' +
                '<span class="tl-group-label">列宽</span>' +
                segBtn('today-span', 'data-span', '', '默认', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '1', '1 列', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '2', '2 列', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '4', '4 列', curSpan, id, spanExtra) +
              '</span>' +
            '</span>' +
          '</div>'
        );
      });
    });
    return '<div class="today-layout-bar is-editing">' +
        '<span class="tl-hint">编辑布局：点 ↑ ↓ 调整顺序，可隐藏卡片或调整版式</span>' +
        '<span class="tl-bar-acts">' +
          '<button type="button" class="btn sm" data-act="today-reset"' +
            ' aria-label="恢复默认布局" title="恢复默认布局">恢复默认</button>' +
          '<button type="button" class="btn primary sm" data-act="today-edit"' +
            ' aria-label="完成编辑" title="完成编辑">完成</button>' +
        '</span>' +
      '</div>' +
      '<div class="tl-panel" role="region" aria-label="编辑今日页卡片">' +
        '<p class="tl-panel-head">共 ' + total + ' 张卡片（按当前顺序；已隐藏的卡片仍在列表里可恢复）</p>' +
        rows.join('') +
      '</div>';
  }

  /* ============================================================================
     天气卡子系统（阶段 4 批 E2 · 裁定 D + D-1）
     ----------------------------------------------------------------------------
     - 配置：localStorage 'lifeboard.weather.v1'（设备级，不进 state、不走云同步）
       { enabled:false, provider:'', place:{ name:'', lat:null, lon:null } }
     - 缓存：localStorage 'lifeboard.weather.cache.v1'
       { provider, place, data:{ text, tempC }, fetchedAt }，TTL 30 分钟
     - 请求：仅当 enabled===true、provider 已注册且 place 有效才发；
       首屏后宏任务（setTimeout 0）发起、并发去重、AbortController 超时 5000ms；
       默认 enabled:false 时 **零外部请求**。
     - 内置 provider：open-meteo（免密钥 HTTPS，浏览器直连）：
       城市名 → geocoding-api.open-meteo.com → api.open-meteo.com 当前天气
     - provider 注册表：window.__lbWeather.register(id, {label, geocode, fetchWeather})
       同一入口也供 e2e 注入桩 provider（不打真网）。
     - 失败/超时/500/坏 JSON 落占位 + 「重试」（仅手动，不自动重试循环）；
       陈旧缓存存在时显示旧值 + 「上次结果（HH:MM）」。
     - 设置入口：未启用/已启用态内的「设置」→ 内联小表单
       （数据源下拉 / 城市名输入 / 保存 / 停用）；geocode 无结果/失败 → 中文提示
       且不写入 enabled；不做浏览器定位权限（遗留）。
     ============================================================================ */
  const WEATHER_CFG_KEY = 'lifeboard.weather.v1';
  const WEATHER_CACHE_KEY = 'lifeboard.weather.cache.v1';
  const WEATHER_TTL = 30 * 60 * 1000;
  const WEATHER_TIMEOUT = 5000;

  const weatherProviders = Object.create(null);
  let weatherStatus = 'idle';   /* idle | loading | ok | error | timeout */
  let weatherError = '';
  let weatherSettingsOpen = false;
  let weatherFormMsg = '';
  let weatherFormMsgBad = false;
  let weatherFormProvider = '';
  let weatherFormCity = '';
  let weatherAutoTried = false;
  let weatherInflight = null;
  let weatherScheduled = false;
  let weatherEpoch = 0;

  function weatherDefaultConfig() {
    return { enabled: false, provider: '', place: { name: '', lat: null, lon: null } };
  }

  function readJson(key) {
    try {
      const s = w.localStorage ? w.localStorage.getItem(key) : null;
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  }

  function writeJson(key, val) {
    try { if (w.localStorage) w.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function readWeatherConfig() {
    const raw = readJson(WEATHER_CFG_KEY);
    const c = weatherDefaultConfig();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return c;
    c.enabled = raw.enabled === true;
    c.provider = typeof raw.provider === 'string' ? raw.provider.trim() : '';
    const p = (raw.place && typeof raw.place === 'object' && !Array.isArray(raw.place)) ? raw.place : {};
    c.place = {
      name: typeof p.name === 'string' ? p.name : '',
      lat: (typeof p.lat === 'number' && isFinite(p.lat)) ? p.lat : null,
      lon: (typeof p.lon === 'number' && isFinite(p.lon)) ? p.lon : null
    };
    return c;
  }

  function writeWeatherConfig(cfg) {
    writeJson(WEATHER_CFG_KEY, {
      enabled: !!(cfg && cfg.enabled),
      provider: (cfg && cfg.provider) || '',
      place: {
        name: (cfg && cfg.place && cfg.place.name) || '',
        lat: (cfg && cfg.place && typeof cfg.place.lat === 'number') ? cfg.place.lat : null,
        lon: (cfg && cfg.place && typeof cfg.place.lon === 'number') ? cfg.place.lon : null
      }
    });
  }

  function readWeatherCache() {
    const raw = readJson(WEATHER_CACHE_KEY);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!raw.data || typeof raw.data !== 'object') return null;
    const fetchedAt = Number(raw.fetchedAt) || 0;
    if (!fetchedAt) return null;
    const p = (raw.place && typeof raw.place === 'object') ? raw.place : {};
    return {
      provider: typeof raw.provider === 'string' ? raw.provider : '',
      place: {
        name: typeof p.name === 'string' ? p.name : '',
        lat: (typeof p.lat === 'number') ? p.lat : null,
        lon: (typeof p.lon === 'number') ? p.lon : null
      },
      data: { text: String(raw.data.text || ''), tempC: Number(raw.data.tempC) },
      fetchedAt: fetchedAt
    };
  }

  function placeKey(place) {
    if (!place) return '';
    return [String(place.name || ''), String(place.lat), String(place.lon)].join('|');
  }

  function weatherCfgUsable(cfg) {
    return !!(cfg && cfg.enabled && cfg.provider && weatherProviders[cfg.provider] &&
      cfg.place && typeof cfg.place.lat === 'number' && isFinite(cfg.place.lat) &&
      typeof cfg.place.lon === 'number' && isFinite(cfg.place.lon));
  }

  function cacheFresh(cache, cfg) {
    if (!cache || !weatherCfgUsable(cfg)) return false;
    if (cache.provider !== cfg.provider) return false;
    if (placeKey(cache.place) !== placeKey(cfg.place)) return false;
    return (Date.now() - cache.fetchedAt) < WEATHER_TTL;
  }

  function registerProvider(id, def) {
    if (typeof id !== 'string' || !id.trim()) return false;
    if (!def || typeof def.fetchWeather !== 'function') return false;
    weatherProviders[id] = {
      id: id,
      label: (typeof def.label === 'string' && def.label) ? def.label : id,
      geocode: (typeof def.geocode === 'function') ? def.geocode : null,
      fetchWeather: def.fetchWeather
    };
    return true;
  }

  function weatherAbortController() {
    try { if (typeof AbortController !== 'undefined') return new AbortController(); } catch (e) {}
    return { signal: undefined, abort: function () {} };
  }

  /* 无论 provider 是否尊重 signal，超时都一定 reject（code:'timeout'） */
  function weatherWithTimeout(promise, controller, ms) {
    return new Promise(function (resolve, reject) {
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        try { if (controller && controller.abort) controller.abort(); } catch (e) {}
        const err = new Error('timeout');
        err.code = 'timeout';
        reject(err);
      }, ms || WEATHER_TIMEOUT);
      Promise.resolve(promise).then(function (v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }, function (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (e && e.name === 'AbortError') {
          const x = new Error('timeout');
          x.code = 'timeout';
          reject(x);
        } else {
          reject(e);
        }
      });
    });
  }

  function weatherCall(fn, ms) {
    const ctl = weatherAbortController();
    let p;
    try { p = Promise.resolve(fn(ctl.signal)); } catch (e) { p = Promise.reject(e); }
    return weatherWithTimeout(p, ctl, ms || WEATHER_TIMEOUT);
  }

  const WEATHER_WMO_TEXT = {
    0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇',
    51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 56: '冻雨', 57: '冻雨',
    61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '冻雨',
    71: '小雪', 73: '中雪', 75: '大雪', 77: '雪粒', 80: '阵雨', 81: '阵雨',
    82: '强阵雨', 85: '阵雪', 86: '阵雪', 95: '雷阵雨', 96: '雷阵雨伴冰雹', 99: '雷阵雨伴冰雹'
  };

  function weatherWmoText(code) {
    return WEATHER_WMO_TEXT[Number(code)] || '多云';
  }

  function weatherFetchJson(url, signal) {
    return w.fetch(url, { method: 'GET', signal: signal, headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res || !res.ok) {
          const e = new Error('http ' + (res ? res.status : '?'));
          e.code = 'http';
          throw e;
        }
        return res.json();
      });
  }

  /* 内置免密钥 HTTPS provider：Open-Meteo（geocode → 当前天气）。
     只由用户显式启用后调用；默认关闭时绝不会执行到 fetch。 */
  const WEATHER_OPEN_METEO = {
    label: 'Open-Meteo（免密钥）',
    geocode: function (city, signal) {
      const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(city) + '&count=1&language=zh&format=json';
      return weatherFetchJson(url, signal).then(function (j) {
        const r = (j && Array.isArray(j.results)) ? j.results[0] : null;
        if (!r || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') {
          const e = new Error('notfound');
          e.code = 'notfound';
          throw e;
        }
        return { name: String(r.name || city), lat: r.latitude, lon: r.longitude };
      });
    },
    fetchWeather: function (place, signal) {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' +
        encodeURIComponent(place.lat) + '&longitude=' + encodeURIComponent(place.lon) +
        '&current=temperature_2m,weather_code&timezone=auto';
      return weatherFetchJson(url, signal).then(function (j) {
        const cur = j && j.current;
        if (!cur || typeof cur.temperature_2m !== 'number' || !isFinite(cur.temperature_2m)) {
          const e = new Error('bad json');
          e.code = 'bad';
          throw e;
        }
        return {
          text: weatherWmoText(cur.weather_code),
          tempC: Math.round(Number(cur.temperature_2m) * 10) / 10
        };
      });
    }
  };
  registerProvider('open-meteo', WEATHER_OPEN_METEO);

  function weatherFmtTime(ts) {
    const d = new Date(Number(ts) || 0);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function weatherRenderSafe() {
    try { if (typeof hostRender === 'function') hostRender(); } catch (e) {}
  }

  function weatherRefresh() {
    if (weatherInflight) return weatherInflight;
    const cfg = readWeatherConfig();
    const def = weatherCfgUsable(cfg) ? weatherProviders[cfg.provider] : null;
    if (!def) return Promise.resolve();
    const ep = weatherEpoch;
    weatherAutoTried = true;
    weatherStatus = 'loading';
    weatherError = '';
    let p;
    p = weatherCall(function (signal) {
      return def.fetchWeather(cfg.place, signal);
    }).then(function (data) {
      if (ep !== weatherEpoch) return;
      if (!data || typeof data.tempC !== 'number' || !isFinite(data.tempC)) {
        const e = new Error('bad data');
        e.code = 'bad';
        throw e;
      }
      writeJson(WEATHER_CACHE_KEY, {
        provider: cfg.provider,
        place: { name: cfg.place.name, lat: cfg.place.lat, lon: cfg.place.lon },
        data: { text: String(data.text || '多云'), tempC: Math.round(Number(data.tempC) * 10) / 10 },
        fetchedAt: Date.now()
      });
      weatherStatus = 'ok';
      weatherError = '';
    }).catch(function (e) {
      if (ep !== weatherEpoch) return;
      weatherError = (e && e.code) ? e.code : 'error';
      weatherStatus = (weatherError === 'timeout') ? 'timeout' : 'error';
    }).then(function () {
      if (weatherInflight === p) weatherInflight = null;
      if (ep === weatherEpoch) weatherRenderSafe();
    });
    weatherInflight = p;
    return p;
  }

  /* 首屏渲染完成后由宿主调用（宿主传入当前是否符合调度条件：view=today 且天气卡未被隐藏）。
     默认未启用 / 无配置 / 卡被隐藏时直接 return —— 零请求。 */
  function onTodayRendered(visible) {
    if (!visible) return;
    const cfg = readWeatherConfig();
    if (!weatherCfgUsable(cfg)) return;
    const cache = readWeatherCache();
    if (cacheFresh(cache, cfg)) {
      weatherStatus = 'ok';
      weatherError = '';
      return;
    }
    if (weatherAutoTried || weatherInflight || weatherScheduled) return;
    weatherScheduled = true;
    setTimeout(function () {
      weatherScheduled = false;
      const cfgNow = readWeatherConfig();
      if (weatherCfgUsable(cfgNow)) weatherRefresh();
    }, 0);
  }

  function weatherRetry() {
    if (weatherInflight) return;
    weatherAutoTried = true;
    weatherStatus = 'loading';
    weatherError = '';
    weatherRenderSafe();
    weatherRefresh();
  }

  function weatherToggleSettings() {
    weatherSettingsOpen = !weatherSettingsOpen;
    if (weatherSettingsOpen) {
      const cfg = readWeatherConfig();
      weatherFormProvider = cfg.provider || '';
      weatherFormCity = (cfg.place && cfg.place.name) ? cfg.place.name : '';
      weatherFormMsg = '';
      weatherFormMsgBad = false;
    } else {
      weatherFormMsg = '';
      weatherFormMsgBad = false;
    }
    weatherRenderSafe();
  }

  function weatherCloseSettings() {
    weatherSettingsOpen = false;
    weatherFormMsg = '';
    weatherFormMsgBad = false;
    weatherRenderSafe();
  }

  function weatherDisable() {
    weatherEpoch++;
    writeWeatherConfig(weatherDefaultConfig());
    try { if (w.localStorage) w.localStorage.removeItem(WEATHER_CACHE_KEY); } catch (e) {}
    weatherStatus = 'idle';
    weatherError = '';
    weatherSettingsOpen = false;
    weatherFormMsg = '';
    weatherFormMsgBad = false;
    weatherAutoTried = false;
    weatherScheduled = false;
    weatherInflight = null;
    weatherRenderSafe();
  }

  /* 点「保存」：读表单 → geocode（异步）→ 成功才写 enabled=true 并清旧缓存后请求；
     geocode 失败/无结果/超时 → 中文提示，**不写 enabled**。 */
  function weatherSaveFromForm(el) {
    const form = (el && el.closest) ? el.closest('.weather-form') : null;
    if (!form) return Promise.resolve();
    const sel = form.querySelector('[name="provider"]');
    const cityEl = form.querySelector('[name="city"]');
    const providerId = sel ? String(sel.value || '') : '';
    const city = cityEl ? String(cityEl.value || '').trim() : '';
    weatherSettingsOpen = true;
    weatherFormProvider = providerId;
    weatherFormCity = city;
    if (!providerId) {
      weatherFormMsg = '';
      weatherFormMsgBad = false;
      weatherDisable();
      return Promise.resolve();
    }
    const def = weatherProviders[providerId];
    if (!def) {
      weatherFormMsg = '数据源不可用，请重新选择';
      weatherFormMsgBad = true;
      weatherRenderSafe();
      return Promise.resolve();
    }
    if (!city) {
      weatherFormMsg = '请输入城市名';
      weatherFormMsgBad = true;
      weatherRenderSafe();
      return Promise.resolve();
    }
    weatherFormMsg = '正在查找城市…';
    weatherFormMsgBad = false;
    weatherRenderSafe();
    const ep = ++weatherEpoch;
    return weatherCall(function (signal) {
      if (!def.geocode) {
        const e = new Error('no geocode');
        e.code = 'notfound';
        throw e;
      }
      return def.geocode(city, signal);
    }).then(function (place) {
      if (ep !== weatherEpoch) return;
      if (!place || typeof place.lat !== 'number' || typeof place.lon !== 'number' ||
          !isFinite(place.lat) || !isFinite(place.lon)) {
        const e = new Error('notfound');
        e.code = 'notfound';
        throw e;
      }
      writeWeatherConfig({
        enabled: true, provider: providerId,
        place: { name: String(place.name || city), lat: place.lat, lon: place.lon }
      });
      try { if (w.localStorage) w.localStorage.removeItem(WEATHER_CACHE_KEY); } catch (e) {}
      weatherSettingsOpen = false;
      weatherFormMsg = '';
      weatherFormMsgBad = false;
      weatherStatus = 'idle';
      weatherError = '';
      weatherAutoTried = false;
      weatherScheduled = false;
      weatherInflight = null;
      weatherRenderSafe();
      setTimeout(function () { if (ep === weatherEpoch) weatherRefresh(); }, 0);
    }).catch(function (e) {
      if (ep !== weatherEpoch) return;
      weatherSettingsOpen = true;
      weatherFormMsg = (e && e.code === 'notfound')
        ? ('找不到城市「' + city + '」，请换个城市名')
        : (e && e.code === 'timeout')
          ? '查找城市超时，请稍后重试'
          : '查找城市失败，请检查网络或换个数据源';
      weatherFormMsgBad = true;
      weatherRenderSafe();
    });
  }

  function weatherCardHtml() {
    const cfg = readWeatherConfig();
    const cache = readWeatherCache();
    const enabled = weatherCfgUsable(cfg);
    const fresh = cacheFresh(cache, cfg);
    const placeTxt = (enabled && cfg.place && cfg.place.name) ? esc(cfg.place.name) : '';
    const setBtn = '<button type="button" class="btn sm" data-act="weather-settings"' +
      ' aria-label="设置天气数据源" title="设置天气数据源">设置</button>';
    let cls = 'weather-card';
    let body = '';
    if (!enabled) {
      cls += ' is-off';
      body = '<div class="weather-head"><span class="weather-title">天气</span>' + setBtn + '</div>' +
        '<div class="weather-meta">天气 · 未启用</div>';
    } else if (fresh) {
      body = '<div class="weather-head"><span class="weather-title">天气' +
          (placeTxt ? ' · ' + placeTxt : '') + '</span>' + setBtn + '</div>' +
        '<div class="weather-main"><span class="weather-temp">' + esc(String(cache.data.tempC)) + '°C</span>' +
        '<span class="weather-desc">' + esc(cache.data.text) + '</span></div>' +
        '<div class="weather-meta">更新于 ' + weatherFmtTime(cache.fetchedAt) + '</div>';
    } else if (weatherStatus === 'timeout' || weatherStatus === 'error') {
      cls += ' is-error';
      const stale = cache
        ? '<div class="weather-main"><span class="weather-temp">' + esc(String(cache.data.tempC)) + '°C</span>' +
          '<span class="weather-desc">' + esc(cache.data.text) + '</span></div>'
        : '';
      const desc = weatherStatus === 'timeout' ? '天气加载超时' : '暂时无法获取天气';
      const meta = desc + (cache ? ' · 显示上次结果（' + weatherFmtTime(cache.fetchedAt) + '）' : '');
      body = '<div class="weather-head"><span class="weather-title">天气' +
          (placeTxt ? ' · ' + placeTxt : '') + '</span>' + setBtn + '</div>' +
        stale +
        '<div class="weather-meta">' + esc(meta) + '</div>' +
        '<div class="weather-acts"><button type="button" class="btn sm" data-act="weather-retry"' +
          ' aria-label="重试获取天气" title="重试">重试</button></div>';
    } else {
      /* enabled 且无新鲜缓存：idle / loading；有陈旧缓存时显示旧值 + 加载中 */
      const stale = cache
        ? '<div class="weather-main"><span class="weather-temp">' + esc(String(cache.data.tempC)) + '°C</span>' +
          '<span class="weather-desc">' + esc(cache.data.text) + '</span></div>'
        : '';
      const meta = '天气加载中…' + (cache ? ' · 上次更新 ' + weatherFmtTime(cache.fetchedAt) : '');
      body = '<div class="weather-head"><span class="weather-title">天气' +
          (placeTxt ? ' · ' + placeTxt : '') + '</span>' + setBtn + '</div>' +
        stale +
        '<div class="weather-meta">' + esc(meta) + '</div>';
    }
    let form = '';
    if (weatherSettingsOpen) {
      const curProv = weatherFormProvider || '';
      const opts = '<option value="">未启用</option>' +
        Object.keys(weatherProviders).map(function (id) {
          return '<option value="' + esc(id) + '"' +
            (id === curProv ? ' selected' : '') + '>' + esc(weatherProviders[id].label) + '</option>';
        }).join('');
      const cityVal = weatherFormCity || '';
      form = '<div class="weather-form">' +
        '<label>数据源<select name="provider">' + opts + '</select></label>' +
        '<label>城市名<input name="city" type="text" maxlength="40" autocomplete="off"' +
          ' placeholder="例如：北京" value="' + esc(cityVal) + '"></label>' +
        (weatherFormMsg
          ? '<div class="weather-msg' + (weatherFormMsgBad ? ' is-bad' : '') + '">' + esc(weatherFormMsg) + '</div>'
          : '') +
        '<div class="weather-form-acts">' +
          '<button type="button" class="btn sm primary" data-act="weather-save"' +
            ' aria-label="保存天气设置" title="保存">保存</button>' +
          '<button type="button" class="btn sm danger" data-act="weather-disable"' +
            ' aria-label="停用天气" title="停用">停用</button>' +
          '<button type="button" class="btn sm" data-act="weather-cancel"' +
            ' aria-label="取消天气设置" title="取消">取消</button>' +
        '</div>' +
      '</div>';
    }
    return '<section class="' + cls + '" id="today-weather-card" aria-label="天气卡">' +
      body + form + '</section>';
  }

  /* e2e 注入 / 观察口（与 __lbTodayLayout 同构：不暴露 state，也不参与产品逻辑） */
  w.__lbWeather = {
    register: registerProvider,
    snapshot: function () {
      return JSON.parse(JSON.stringify({
        config: readWeatherConfig(),
        cache: readWeatherCache(),
        status: weatherStatus,
        error: weatherError,
        settingsOpen: weatherSettingsOpen,
        formMsg: weatherFormMsg,
        formMsgBad: weatherFormMsgBad,
        providers: Object.keys(weatherProviders).map(function (id) { return weatherProviders[id].id; }),
        ttlMs: WEATHER_TTL,
        timeoutMs: WEATHER_TIMEOUT
      }));
    },
    refresh: function () { return weatherRefresh(); },
    retry: weatherRetry,
    ttlMs: WEATHER_TTL,
    timeoutMs: WEATHER_TIMEOUT
  };

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.today = {
    init: init,
    cloneLayout: cloneLayout,
    orderedIds: orderedIds,
    hasCustomLayout: hasCustomLayout,
    moveCard: moveCard,
    setHidden: setHidden,
    setSize: setSize,
    setSpan: setSpan,
    resetLayout: resetLayout,
    layoutBarHtml: layoutBarHtml,
    weatherCardHtml: weatherCardHtml,
    onTodayRendered: onTodayRendered,
    weatherToggleSettings: weatherToggleSettings,
    weatherCloseSettings: weatherCloseSettings,
    weatherDisable: weatherDisable,
    weatherRetry: weatherRetry,
    weatherSaveFromForm: weatherSaveFromForm
  };
})(window);
