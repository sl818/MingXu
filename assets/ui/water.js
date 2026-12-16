/* 明序 · L4 业务域：喝水（水条 / 页内设置 / 统计 / 提醒 / 绑定 / 保存）
   阶段 3 批 2（v321）自 index.html 逐函数搬出，函数体逐字节未改。
   唯一允许的正文改动：state → LB.state（本批首次真实使用可写通道）、
   notifyRoute → J.notifyRoute（let 变量走 getter，取快照会静默算错）。
   依赖：L0（assets/tools.js）+ 宿主注入（init 的 14 个函数 + J 的 1 个 getter）。
   未 init 就调用会立刻抛错——与 core.js「LB.bind 未调用」同一形态，不静默降级。
   下面每个函数前的 index.html:a–b 是**搬迁时的行号快照**；原位现已换成同名包装，行号已漂移。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { $, pad2, fmt, addDays, todayStr, clamp, esc } = w.LB.tools;

  /* 宿主注入的函数：init 前调用抛明确错误，不许变成 undefined 后静默算错 */
  function notReady(name) {
    return function () { throw new Error('LB.ui.water.init 未调用：' + name + ' 尚未注入'); };
  }
  const FN_KEYS = ['countOf', 'met', 'streakOn', 'moduleDefaults', 'moduleAsHabit', 'vitalCard',
    'humanDuration', 'notifyBoardChannels', 'notifyRouteLoad', 'saveModuleNotifyChannels',
    'save', 'render', 'notify', 'isPlainObject'];
  const LIVE_KEYS = ['notifyRoute'];

  let countOf = notReady('countOf');
  let met = notReady('met');
  let streakOn = notReady('streakOn');
  let moduleDefaults = notReady('moduleDefaults');
  let moduleAsHabit = notReady('moduleAsHabit');
  let vitalCard = notReady('vitalCard');
  let humanDuration = notReady('humanDuration');
  let notifyBoardChannels = notReady('notifyBoardChannels');
  let notifyRouteLoad = notReady('notifyRouteLoad');
  let saveModuleNotifyChannels = notReady('saveModuleNotifyChannels');
  let save = notReady('save');
  let render = notReady('render');
  let notify = notReady('notify');
  let isPlainObject = notReady('isPlainObject');

  /* notifyRoute（index.html:15795 的 let）走 getter：init 直接赋值只取一次快照，
     之后通知路由加载完成，这里读到的还是 undefined——不报错、只算错。 */
  const J = {
    get notifyRoute() { throw new Error('LB.ui.water.init 未调用：notifyRoute 尚未注入'); }
  };

  function init(host) {
    if (!host) throw new Error('LB.ui.water.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.water.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.water.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      Object.defineProperty(J, k, { get: d.get, configurable: true, enumerable: true });
    }
    countOf = host.countOf;
    met = host.met;
    streakOn = host.streakOn;
    moduleDefaults = host.moduleDefaults;
    moduleAsHabit = host.moduleAsHabit;
    vitalCard = host.vitalCard;
    humanDuration = host.humanDuration;
    notifyBoardChannels = host.notifyBoardChannels;
    notifyRouteLoad = host.notifyRouteLoad;
    saveModuleNotifyChannels = host.saveModuleNotifyChannels;
    save = host.save;
    render = host.render;
    notify = host.notify;
    isPlainObject = host.isPlainObject;
  }


  /* index.html:6858–6858 */
  function waterTimesN(h) { return Math.max(1, Math.min(24, Math.round(Number(h.target) || 9))); }

  /* index.html:6859–6859 */
  function waterPerMl(h) { return Math.max(50, Math.round(Number(h.perMl) || 250)); }

  /* index.html:6860–6863 */
  function waterGoalMl(h) {
    const n = waterTimesN(h), per = waterPerMl(h);
    return Math.max(Number(h.goalMl) || n * per, n * per);
  }

  /* index.html:6864–6871 */
  function waterMlOf(h, count) {
    const n = waterTimesN(h), per = waterPerMl(h);
    const lastMl = waterGoalMl(h) - (n - 1) * per;
    const c = Math.max(0, Math.round(count));
    if (c <= 0) return 0;
    if (c < n) return c * per;
    return (n - 1) * per + lastMl + (c - n) * per;
  }

  /* index.html:6872–6882 */
  function waterLastAt(h, d) {
    if (d !== todayStr() || !Array.isArray(LB.state.events)) return null;
    for (let i = LB.state.events.length - 1; i >= 0; i--) {
      const e = LB.state.events[i];
      if (e && e.id === h.id && e.d === d && Number(e.delta) > 0) {
        const at = new Date(e.at);
        if (!isNaN(at.getTime())) return at;
      }
    }
    return null;
  }

  /* index.html:6884–6904 */
  function waterDayTimes(h, d) {
    if (!Array.isArray(LB.state.events)) return [];
    const raw = [];
    LB.state.events.forEach(e => {
      if (!e || e.id !== h.id || e.d !== d || Number(e.delta) <= 0) return;
      const at = new Date(e.at);
      if (!isNaN(at.getTime())) raw.push(at);
    });
    raw.sort((a, b) => a - b);
    const merged = [];
    raw.forEach(at => {
      const last = merged[merged.length - 1];
      if (last && at.getTime() - last.at.getTime() < 5 * 60000) { last.n++; return; }
      merged.push({ at, n: 1 });
    });
    return merged.map(x => ({
      at: x.at,
      n: x.n,
      label: pad2(x.at.getHours()) + ':' + pad2(x.at.getMinutes()) + (x.n > 1 ? ' ×' + x.n : '')
    }));
  }

  /* index.html:6907–6928 */
  function waterWeekHtml(h) {
    const today = todayStr();
    const goal = waterGoalMl(h) || 1;
    const days = [];
    let sum = 0, cnt = 0;
    for (let i = 6; i >= 0; i--) {
      const ds = fmt(addDays(new Date(), -i));
      const ml = waterMlOf(h, countOf(ds, h.id));
      days.push({ ds, ml, today: ds === today });
      if (i >= 1) { sum += ml; cnt++; }
    }
    const avg = cnt ? Math.round(sum / cnt) : 0;
    const bars = days.map(d => {
      const cls = 'height:' + Math.min(100, Math.max(0, d.ml / goal * 100)).toFixed(1) + '%';
      return '<i class="' + (d.ml > 0 ? 'has' : '') + (d.today ? ' is-today' : '') + '"' +
        ' style="' + cls + '" title="' + d.ds.slice(5) + ' · ' + d.ml + ' ml"></i>';
    }).join('');
    return '<div class="water-week">' +
      '<div class="ww-bars">' + bars + '</div>' +
      '<span class="ww-avg">近 7 天均<b>' + avg + '</b>ml</span>' +
    '</div>';
  }

  /* index.html:6931–6947 */
  function waterDistHtml(h, d) {
    const list = waterDayTimes(h, d);
    if (!list.length) return '';
    const S = 6 * 60, E = 23 * 60;
    const pct = t => {
      const m = t.getHours() * 60 + t.getMinutes();
      return Math.max(0, Math.min(100, (m - S) / (E - S) * 100));
    };
    const dots = list.map(x =>
      '<i style="left:' + pct(x.at).toFixed(2) + '%" title="' + x.label + '"></i>').join('');
    const ticks = [6, 9, 12, 15, 18, 21].map(t =>
      '<span style="left:' + pct(new Date(2000, 0, 1, t, 0)).toFixed(2) + '%">' + pad2(t) + '</span>').join('');
    return '<div class="water-dist">' +
      '<div class="wd-track">' + dots + '</div>' +
      '<div class="wd-axis">' + ticks + '</div>' +
    '</div>';
  }

  /* index.html:6950–6962 */
  function waterPaceText(h, count) {
    const n = waterTimesN(h);
    const left = n - Math.max(0, Math.round(count));
    if (left <= 0) return '';
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const remain = 22 * 60 - nowMin;
    if (remain <= 0) return '已经过了 22:00，还差 ' + left + ' 杯；睡前别一次灌太多';
    if (remain < 20) return '离 22:00 只剩 ' + remain + ' 分钟，还差 ' + left + ' 杯，有点赶';
    const gap = Math.round(remain / left);
    if (gap < 15) return '离 22:00 还有 ' + humanDuration(remain) + '，还差 ' + left + ' 杯，得赶一赶';
    return '离 22:00 还有 ' + humanDuration(remain) + ' · 还差 ' + left + ' 杯 · 建议每 ' + gap + ' 分钟一杯';
  }

  /* index.html:9968–9972 */
  function waterHead(m) {
    return '<div class="page-head">' +
      '<div><h2>喝水</h2><p class="sub">喝水小助手 · 每次 <b>' + esc(m.perMl || 250) + '</b> ml · 每天 <b>' + esc(m.goalMl || 2300) + '</b> ml</p></div>' +
    '</div>';
  }

  /* index.html:9974–9990 */
  function waterBenefitsHtml() {
    const items = [
      ['⚡', '保持精力', '缺水 2% 就会乏力、注意力下降，及时补水让你整天在线。'],
      ['🧠', '提神醒脑', '大脑约 75% 是水，缺水容易头痛、反应变慢。'],
      ['🔥', '帮助控重', '饭前一杯水增加饱腹感，还能小幅提升代谢。'],
      ['🫀', '呵护关节与皮肤', '软骨与皮肤都靠水分润滑和保湿。'],
      ['🛡️', '帮助排毒', '肾脏需要足够水分排出代谢废物。'],
      ['💧', '促进代谢', '帮助身体消化吸收、运输营养到全身。']
    ].map(function (it) {
      return '<div class="w-benefit"><span class="ico">' + it[0] + '</span><b>' + it[1] + '</b><p>' + it[2] + '</p></div>';
    }).join('');
    return '<section class="panel"><h3 class="w-sec-title">喝水的好处</h3>' +
      '<p class="w-sec-lead">为什么每天要喝够水？参考主流喝水应用的科普，帮你养成习惯。</p>' +
      '<div class="w-benefit-grid">' + items + '</div>' +
      '<div class="w-sci"><b>科学建议</b>　《中国居民膳食指南》建议成年人每天饮水 1500–1700 ml，运动或高温天可增至 2300 ml 以上；少量多次，别等口渴才喝。</div>' +
    '</section>';
  }

  /* index.html:9992–10012 */
  function waterSettingsHtml(m) {
    const goal = Math.round(Number(m.goalMl) || 2300);
    const per = Math.round(Number(m.perMl) || 250);
    const cups = Math.round(Number(m.cups) || 9);
    return '<section class="panel"><h3 class="w-sec-title">喝水设置</h3>' +
      '<p class="w-sec-lead">设置直接在本页完成，不再跳出对话框。</p>' +
      '<div class="w-locked"><span class="ico">💧</span><b>喝水</b><span class="lock">🔒 图标与名称由系统固定，不可修改</span></div>' +
      '<form id="water-settings-form">' +
        '<div class="w-fields">' +
          '<div class="w-field"><span class="f-label">每天总量 <span class="unit">(ml)</span></span>' +
            '<input name="goalMl" type="number" min="200" max="8000" step="50" value="' + goal + '"><small>建议 1500–2500 ml</small></div>' +
          '<div class="w-field"><span class="f-label">每次喝多少 <span class="unit">(ml)</span></span>' +
            '<input name="perMl" type="number" min="50" max="1000" step="10" value="' + per + '"><small>一杯约 200–300 ml</small></div>' +
          '<div class="w-field"><span class="f-label">每天几杯 <span class="unit">(次)</span></span>' +
            '<input name="cups" type="number" min="1" max="24" value="' + cups + '"><small>= 总量 ÷ 每次，自动联动</small></div>' +
        '</div>' +
        '<p class="w-link-hint" id="water-link-hint"></p>' +
        '<div class="w-save"><button type="submit" class="btn primary">保存设置</button></div>' +
      '</form>' +
    '</section>';
  }

  /* index.html:10015–10040 */
  function waterHourBuckets(h, days) {
    const buckets = [0, 0, 0, 0, 0, 0];
    const today = todayStr();
    /* v192：统计页要跟随 7/30/90 天，故加可选天数；喝水页不传，仍是近 7 天 */
    /* v203：days = 0 表示「全部」（统计页全部档）—— 不设下限，直接从最早开始算 */
    const n = days === 0 ? 0 : Math.max(1, Number(days) || 7);
    const from = n ? fmt(addDays(new Date(), -(n - 1))) : '';
    (Array.isArray(LB.state.events) ? LB.state.events : []).forEach(function (e) {
      if (!e || e.id !== h.id || Number(e.delta) <= 0) return;
      const ds = String(e.d || '');
      if (ds < from || ds > today) return;
      const at = new Date(e.at);
      if (isNaN(at.getTime())) return;
      const hh = at.getHours();
      let idx;
      if (hh >= 6 && hh < 9) idx = 0;
      else if (hh >= 9 && hh < 12) idx = 1;
      else if (hh >= 12 && hh < 14) idx = 2;
      else if (hh >= 14 && hh < 17) idx = 3;
      else if (hh >= 17 && hh < 20) idx = 4;
      else if (hh >= 20 && hh < 23) idx = 5;
      else return;
      buckets[idx] += Math.round(Number(e.delta));
    });
    return buckets;
  }

  /* index.html:10042–10085 */
  function waterStatsHtml(h) {
    const d = todayStr();
    const goal = waterGoalMl(h) || 1;
    const todayMl = Math.round(waterMlOf(h, countOf(d, h.id)));
    const pct = function (ml) { return Math.max(0, Math.min(100, Math.round(ml / goal * 100))); };
    function avgPct(n) {
      let sum = 0;
      for (let i = n - 1; i >= 0; i--) {
        sum += waterMlOf(h, countOf(fmt(addDays(new Date(), -i)), h.id)) / goal;
      }
      return Math.round(sum / n * 100);
    }
    const p7 = avgPct(7), p30 = avgPct(30);
    const streak = streakOn(h, d);
    let totalMl = 0, met30 = 0, sum7 = 0;
    Object.keys(LB.state.checks || {}).forEach(function (ds) { totalMl += waterMlOf(h, countOf(ds, h.id)); });
    for (let i = 0; i < 30; i++) { if (met(h, fmt(addDays(new Date(), -i)))) met30++; }
    /* v207：改成 i = 0..6（**含今天**）。原来从昨天算起，刚喝完一杯、日均仍是 0，
       看着像没记上；而同一块的 p7 / p30 / met30 都是含今天的，只有这一处不一致。 */
    for (let i = 0; i < 7; i++) { sum7 += waterMlOf(h, countOf(fmt(addDays(new Date(), -i)), h.id)); }
    const avg7 = Math.round(sum7 / 7);
    const buckets = waterHourBuckets(h);
    const maxB = Math.max.apply(null, buckets.concat([1]));
    const LABELS = ['6–9 时', '9–12 时', '12–14 时', '14–17 时', '17–20 时', '20–23 时'];
    const bars = buckets.map(function (n, i) {
      return '<div class="w-hour"><span>' + n + '</span><i style="height:' + Math.round(n / maxB * 72) + 'px"></i><span>' + LABELS[i] + '</span></div>';
    }).join('');
    return '<section class="panel"><h3 class="w-sec-title">数据统计</h3>' +
      '<p class="w-sec-lead">达标 = 当天喝水量 ≥ 目标总量；完成度按天平均。</p>' +
      '<div class="w-kpi-grid">' +
        '<div class="w-kpi"><div class="w-ring" style="--p:' + pct(todayMl) + ';--rc:#dc2626"><b>' + pct(todayMl) + '%</b></div><span class="k-label">今日完成度</span><span class="k-sub">已喝 ' + todayMl + ' / ' + goal + ' ml</span></div>' +
        '<div class="w-kpi"><div class="w-ring" style="--p:' + p7 + ';--rc:#8a6a3a"><b>' + p7 + '%</b></div><span class="k-label">7 天完成度</span><span class="k-sub">近 7 天平均</span></div>' +
        '<div class="w-kpi"><div class="w-ring" style="--p:' + p30 + ';--rc:#75644e"><b>' + p30 + '%</b></div><span class="k-label">30 天完成度</span><span class="k-sub">近 30 天平均</span></div>' +
      '</div>' +
      '<div class="w-mini-grid">' +
        '<div class="w-mini"><b>' + streak + '</b><span>连续达标（天）</span></div>' +
        '<div class="w-mini"><b>' + Math.round(totalMl).toLocaleString() + '</b><span>累计喝水（ml）</span></div>' +
        '<div class="w-mini"><b>' + met30 + '</b><span>近 30 天达标（天）</span></div>' +
        '<div class="w-mini"><b>' + avg7.toLocaleString() + '</b><span>近 7 天日均（ml）</span></div>' +
      '</div>' +
      '<div class="w-hours"><p style="font-size:12.5px;font-weight:600;margin:0 0 10px">喝水时段分布 · 近 7 天（杯）</p><div class="w-hour-bars">' + bars + '</div></div>' +
      '<div class="w-algo"><b>达标算法</b>：当天喝水量 ≥ 目标总量（默认 2300 ml）即达标；今日完成度 = 今日已喝 ÷ 目标；7 天 / 30 天完成度 = 对应周期内每天完成度的平均值。</div>' +
    '</section>';
  }

  /* index.html:10087–10136 */
  function waterNotifyHtml(m) {
    const notify = m.notify !== false;
    /* v216：渠道真源是通知路由的板块矩阵；没加载到就先渲染默认值并触发懒加载 */
    const bc = notifyBoardChannels('water');
    if (notify && !bc.synced && J.notifyRoute === undefined) notifyRouteLoad();
    const mode = m.notifyMode === 'daily' ? 'daily' : 'each';
    const dailyCount = [1, 2, 3].indexOf(Number(m.notifyDailyCount)) >= 0 ? Number(m.notifyDailyCount) : 2;
    const dt = isPlainObject(m.notifyDailyTimes) ? m.notifyDailyTimes : {};
    const CHAN_ITEMS = [['browser', '🔔', '浏览器通知'], ['wecom', '💬', '企业微信群'], ['mail', '✉️', '邮件通知'],
      ['dingtalk', '📌', '钉钉通知'], ['feishu', '🕊️', '飞书通知'], ['scmax', '📮', 'Server酱通知']];
    const chanHtml = CHAN_ITEMS.map(function (c) {
      const on = !!bc.ch[c[0]];
      return '<label class="w-chan' + (on ? ' on' : '') + '"><span class="ci">' + c[1] + '</span>' + c[2] +
        '<input type="checkbox" name="channels" value="' + c[0] + '"' + (on ? ' checked' : '') + '></label>';
    }).join('');
    return '<section class="panel"><h3 class="w-sec-title">喝水提醒</h3>' +
      '<p class="w-sec-lead">按时提醒你喝水，渠道与频率都可自定义。</p>' +
      '<form id="water-notify-form">' +
        '<div class="w-toggle-row"><div><b>开启喝水提醒</b><small>关闭后不推送任何喝水通知</small></div>' +
          '<label class="w-switch"><input type="checkbox" name="notify"' + (notify ? ' checked' : '') + '><i></i></label></div>' +
        '<div id="water-notify-body"' + (notify ? '' : ' class="w-notify-off"') + '>' +
          '<p style="font-size:12.5px;font-weight:600;margin:0 0 10px">提醒渠道（可多选）</p>' +
          '<div class="w-chan-grid">' + chanHtml + '</div>' +
          '<p class="w-freq-note">渠道与「通知路由」页是同一份设置，两边改都生效。</p>' +
          '<div style="margin-top:18px">' +
            '<p style="font-size:12.5px;font-weight:600;margin:0 0 10px">提醒方式</p>' +
            '<div class="w-mode-grid">' +
              '<label class="w-mode' + (mode === 'each' ? ' on' : '') + '"><span>每次喝水提醒</span><span>按杯数均分到一天</span><input type="radio" name="mode" value="each"' + (mode === 'each' ? ' checked' : '') + '></label>' +
              '<label class="w-mode' + (mode === 'daily' ? ' on' : '') + '"><span>每天喝水提醒</span><span>固定每天 1–3 次</span><input type="radio" name="mode" value="daily"' + (mode === 'daily' ? ' checked' : '') + '></label>' +
            '</div>' +
            '<div id="water-mode-each"' + (mode === 'each' ? '' : ' style="display:none"') + '>' +
              '<div class="w-freq-row">' +
                '<div class="w-field"><span class="f-label">从</span><input type="time" name="notifyStart" value="' + esc(m.notifyStart || '08:00') + '"></div>' +
                '<div class="w-field"><span class="f-label">到</span><input type="time" name="notifyEnd" value="' + esc(m.notifyEnd || '21:00') + '"></div>' +
              '</div>' +
              '<p class="w-freq-note">根据「每天 <b>' + Math.round(Number(m.cups) || 9) + '</b> 杯」在起止时间之间均分提醒，最后一杯标红。</p>' +
              '<div class="w-slots" id="water-slots"></div>' +
            '</div>' +
            '<div id="water-mode-daily"' + (mode === 'daily' ? '' : ' style="display:none"') + '>' +
              '<div class="w-freq-row"><span class="f-label">每天提醒次数</span>' +
                '<div class="w-seg" id="water-daily-count">' +
                  [1, 2, 3].map(function (n) { return '<button type="button" data-n="' + n + '"' + (n === dailyCount ? ' class="on"' : '') + '>' + n + ' 次</button>'; }).join('') +
                '</div></div>' +
              '<div class="w-daily-times" id="water-daily-times"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="w-save"><button type="submit" class="btn primary">保存提醒设置</button></div>' +
      '</form>' +
    '</section>';
  }

  /* index.html:10138–10149 */
  function viewWater() {
    const h = moduleAsHabit('water');
    const m = (LB.state.modules && LB.state.modules.water) ? LB.state.modules.water : moduleDefaults('water');
    return '<div class="water-page" style="--hc:' + esc(m.color || '#4c7f96') + '">' +
      waterHead(m) +
      vitalCard(h, todayStr()) +
      waterBenefitsHtml() +
      waterSettingsHtml(m) +
      waterStatsHtml(h) +
      waterNotifyHtml(m) +
    '</div>';
  }

  /* index.html:22002–22076 */
  function bindWaterPage() {
    const sf = $('#water-settings-form');
    if (sf) {
      const g = sf.querySelector('[name="goalMl"]');
      const p = sf.querySelector('[name="perMl"]');
      const c = sf.querySelector('[name="cups"]');
      const hint = $('#water-link-hint');
      const num = function (el, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(Number(el.value) || 0))); };
      const syncHint = function () {
        const goal = num(g, 200, 8000), per = num(p, 50, 1000), cups = num(c, 1, 24);
        const total = cups * per;
        const last = Math.max(per, goal - (cups - 1) * per);
        let html = '每天 <b>' + cups + '</b> 杯 × 每杯 <b>' + per + '</b> ml = <b>' + total + '</b> ml';
        if (goal >= total) {
          html += ' · 总量 <b>' + goal + '</b> ml，最后一杯 <b>' + last + '</b> ml';
        } else {
          html += ' · <b>已超过设定的总量 ' + goal + ' ml</b>，实际按 ' + total + ' ml 算（最后一杯 ' + per + ' ml）';
        }
        if (hint) hint.innerHTML = html;
      };
      if (g && p && c) {
        /* v206：把三向互相覆盖改成**单向**
           · 改「总量」或「每杯」→ 杯数自动重算（杯数是派生量，重算不丢用户数据，这是原设计，保留）
           · 改「杯数」→ **不再倒推覆盖总量**（那是主数据；原来一碰杯数，2300 就永久变成 2250，线上实测复现过）
           真正的目标仍由 waterGoalMl() 读取时兜底（保证最后一杯不溢出）。 */
        g.addEventListener('input', function () { c.value = Math.max(1, Math.ceil(num(g, 200, 8000) / num(p, 50, 1000))); syncHint(); });
        p.addEventListener('input', function () { c.value = Math.max(1, Math.ceil(num(g, 200, 8000) / num(p, 50, 1000))); syncHint(); });
        c.addEventListener('input', syncHint);
        syncHint();
      }
    }

    const nf = $('#water-notify-form');
    if (nf) {
      const sw = nf.querySelector('[name="notify"]');
      if (sw) sw.addEventListener('change', function () {
        const body = $('#water-notify-body');
        if (body) body.classList.toggle('w-notify-off', !sw.checked);
      });
      nf.querySelectorAll('[name="channels"]').forEach(function (box) {
        box.addEventListener('change', function () { box.closest('.w-chan').classList.toggle('on', box.checked); });
      });
      nf.querySelectorAll('[name="mode"]').forEach(function (r) {
        r.addEventListener('change', function () {
          nf.querySelectorAll('.w-mode').forEach(function (x) { x.classList.remove('on'); });
          r.closest('.w-mode').classList.add('on');
          const each = r.value === 'each';
          const e = $('#water-mode-each'), d = $('#water-mode-daily');
          if (e) e.style.display = each ? '' : 'none';
          if (d) d.style.display = each ? 'none' : '';
        });
      });
      const seg = $('#water-daily-count');
      const timesBox = $('#water-daily-times');
      const water = (LB.state.modules && LB.state.modules.water) ? LB.state.modules.water : null;
      const dt = (water && isPlainObject(water.notifyDailyTimes)) ? water.notifyDailyTimes : {};
      const renderDaily = function (n) {
        if (seg) seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', Number(b.dataset.n) === n); });
        const names = ['早上', '中午', '下午'];
        const flds = ['dailyMorning', 'dailyNoon', 'dailyAfternoon'];
        const defaults = [dt.morning || '08:00', dt.noon || '12:30', dt.afternoon || '15:00'];
        let html = '';
        for (let i = 0; i < n; i++) {
          html += '<div class="w-dt-row"><span>' + names[i] + '</span><input type="time" name="' + flds[i] + '" value="' + defaults[i] + '"></div>';
        }
        if (timesBox) timesBox.innerHTML = html;
      };
      if (seg) seg.addEventListener('click', function (ev) {
        const b = ev.target.closest('button'); if (!b) return;
        renderDaily(Number(b.dataset.n));
      });
      const cur = seg ? Number((seg.querySelector('button.on') || seg.querySelector('button')).dataset.n) : 2;
      renderDaily(cur);
    }
  }

  /* index.html:22078–22093 */
  function saveWaterSettings(form) {
    const get = function (n) { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    if (!LB.state.modules) LB.state.modules = {};
    const m = LB.state.modules.water || moduleDefaults('water');
    const per = clamp(Math.round(Number(get('perMl')) || 250), 50, 1000);
    const cups = clamp(Math.round(Number(get('cups')) || 9), 1, 24);
    /* v206：不再用 Math.max(goalMl, cups×per) 抬高用户填的值 —— 那会让「改杯数就吞掉自定义总量」。
       存的就是用户填的；读取时 waterGoalMl() 会取 max 兜底（保证最后一杯不溢出）。 */
    const goal = clamp(Math.round(Number(get('goalMl')) || 2300), 200, 8000);
    m.perMl = per; m.cups = cups; m.goalMl = goal;
    m.updatedAt = new Date().toISOString();
    LB.state.modules.water = m;
    LB.state.modulesAt = Date.now();
    save(); render();
    notify('ok', '喝水设置已保存');
  }

  /* index.html:22095–22130 */
  function saveWaterNotify(form) {
    const get = function (n) { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    if (!LB.state.modules) LB.state.modules = {};
    const m = LB.state.modules.water || moduleDefaults('water');
    m.notify = !!form.querySelector('[name="notify"]').checked;
    /* v216：渠道不再写进模块快照（旧字段保留但不再使用），真源是通知路由板块矩阵。
       时间与频率仍归模块自己（schedule / ICS 读这里）。 */
    const chOn = { wecom: false, mail: false, browser: false, dingtalk: false, feishu: false, scmax: false };
    form.querySelectorAll('[name="channels"]:checked').forEach(function (el) {
      if (chOn[el.value] !== undefined) chOn[el.value] = true;
    });
    const modeEl = form.querySelector('[name="mode"]:checked');
    m.notifyMode = modeEl && modeEl.value === 'daily' ? 'daily' : 'each';
    const segOn = form.querySelector('#water-daily-count button.on');
    m.notifyDailyCount = segOn ? clamp(Number(segOn.dataset.n) || 2, 1, 3) : 2;
    const TIME_OK = function (s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s); };
    const dt = isPlainObject(m.notifyDailyTimes) ? m.notifyDailyTimes : {};
    m.notifyDailyTimes = {
      morning: TIME_OK(get('dailyMorning')) ? get('dailyMorning') : (dt.morning || '08:00'),
      noon: TIME_OK(get('dailyNoon')) ? get('dailyNoon') : (dt.noon || '12:30'),
      afternoon: TIME_OK(get('dailyAfternoon')) ? get('dailyAfternoon') : (dt.afternoon || '15:00')
    };
    m.notifyStart = TIME_OK(get('notifyStart')) ? get('notifyStart') : '08:00';
    m.notifyEnd = TIME_OK(get('notifyEnd')) ? get('notifyEnd') : '21:00';
    m.updatedAt = new Date().toISOString();
    LB.state.modules.water = m;
    LB.state.modulesAt = Date.now();
    save();
    /* 渠道部分更新：成功回填 boards 再重绘（失败则还原为服务端真源并提示） */
    saveModuleNotifyChannels('water', chOn)
      .then(function () { render(); notify('ok', '提醒设置已保存 · 渠道已同步到通知路由'); })
      .catch(function (e) {
        render();
        notify('err', '提醒设置已保存；渠道保存失败：' + (e && e.message ? e.message : '网络错误'));
      });
  }
  w.LB.ui = w.LB.ui || {};
  w.LB.ui.water = {
    init: init,
    waterTimesN: waterTimesN,
    waterPerMl: waterPerMl,
    waterGoalMl: waterGoalMl,
    waterMlOf: waterMlOf,
    waterLastAt: waterLastAt,
    waterDayTimes: waterDayTimes,
    waterWeekHtml: waterWeekHtml,
    waterDistHtml: waterDistHtml,
    waterPaceText: waterPaceText,
    waterHead: waterHead,
    waterBenefitsHtml: waterBenefitsHtml,
    waterSettingsHtml: waterSettingsHtml,
    waterHourBuckets: waterHourBuckets,
    waterStatsHtml: waterStatsHtml,
    waterNotifyHtml: waterNotifyHtml,
    viewWater: viewWater,
    bindWaterPage: bindWaterPage,
    saveWaterSettings: saveWaterSettings,
    saveWaterNotify: saveWaterNotify
  };
})(window);
