/* 明序 · L4 业务域：478 呼吸法（介绍 / 设置 / 统计 / 提醒 / 绑定 / 保存）
   阶段 3 批 2（v321）自 index.html 逐函数搬出，函数体逐字节未改。
   唯一允许的正文改动：state → LB.state（本批首次真实使用可写通道）、
   breatheStatRange / notifyRoute → J.xxx（两个 let 变量走 getter，取快照会静默算错）。
   依赖：L0（assets/tools.js）+ 宿主注入（init 的 15 个函数 + J 的 2 个 getter）。
   未 init 就调用会立刻抛错——与 core.js「LB.bind 未调用」同一形态，不静默降级。
   下面每个函数前的 index.html:a–b 是**搬迁时的行号快照**；原位现已换成同名包装，行号已漂移。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { $, pad2, fmt, addDays, todayStr, clamp, esc, BREATHE_MAX_GROUPS } = w.LB.tools;

  /* 宿主注入的函数：init 前调用抛明确错误，不许变成 undefined 后静默算错 */
  function notReady(name) {
    return function () { throw new Error('LB.ui.breathe.init 未调用：' + name + ' 尚未注入'); };
  }
  const FN_KEYS = ['countOf', 'met', 'streakOn', 'moduleDefaults', 'moduleAsHabit', 'vitalCard',
    'fmtDur', 'moveStatLineSvg', 'moveStatBarsHtml', 'notifyBoardChannels', 'notifyRouteLoad',
    'saveModuleNotifyChannels', 'save', 'render', 'notify'];
  const LIVE_KEYS = ['notifyRoute', 'breatheStatRange'];

  let countOf = notReady('countOf');
  let met = notReady('met');
  let streakOn = notReady('streakOn');
  let moduleDefaults = notReady('moduleDefaults');
  let moduleAsHabit = notReady('moduleAsHabit');
  let vitalCard = notReady('vitalCard');
  let fmtDur = notReady('fmtDur');
  let moveStatLineSvg = notReady('moveStatLineSvg');
  let moveStatBarsHtml = notReady('moveStatBarsHtml');
  let notifyBoardChannels = notReady('notifyBoardChannels');
  let notifyRouteLoad = notReady('notifyRouteLoad');
  let saveModuleNotifyChannels = notReady('saveModuleNotifyChannels');
  let save = notReady('save');
  let render = notReady('render');
  let notify = notReady('notify');

  /* 两个 let 变量（index.html:15795 notifyRoute / 9748 breatheStatRange）走 getter：
     init 直接赋值只取一次快照，之后 ACTIONS 改了它，这里读到的还是旧值——不报错、只算错。
     与阶段 2「let 依赖必须 getter 注入」同源。 */
  const J = {
    get notifyRoute() { throw new Error('LB.ui.breathe.init 未调用：notifyRoute 尚未注入'); },
    get breatheStatRange() { throw new Error('LB.ui.breathe.init 未调用：breatheStatRange 尚未注入'); }
  };

  function init(host) {
    if (!host) throw new Error('LB.ui.breathe.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.breathe.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.breathe.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      Object.defineProperty(J, k, { get: d.get, configurable: true, enumerable: true });
    }
    countOf = host.countOf;
    met = host.met;
    streakOn = host.streakOn;
    moduleDefaults = host.moduleDefaults;
    moduleAsHabit = host.moduleAsHabit;
    vitalCard = host.vitalCard;
    fmtDur = host.fmtDur;
    moveStatLineSvg = host.moveStatLineSvg;
    moveStatBarsHtml = host.moveStatBarsHtml;
    notifyBoardChannels = host.notifyBoardChannels;
    notifyRouteLoad = host.notifyRouteLoad;
    saveModuleNotifyChannels = host.saveModuleNotifyChannels;
    save = host.save;
    render = host.render;
    notify = host.notify;
  }


  /* index.html:672–682 */
  function breatheDefaultTimes(n) {
    const k = Math.max(1, Math.min(BREATHE_MAX_GROUPS, Math.round(Number(n) || 1)));
    const from = 7 * 60, to = 21 * 60;
    const out = [];
    for (let i = 0; i < k; i++) {
      /* 先落到 5 分钟刻度，再转成 HH:MM（先除后加，顺序反了会算出 45:30 这种非法值） */
      const mm = k === 1 ? 15 * 60 : Math.round((from + (to - from) * (i / (k - 1))) / 5) * 5;
      out.push(pad2(Math.floor(mm / 60) % 24) + ':' + pad2(mm % 60));
    }
    return out;
  }

  /* index.html:691–730 */
  function breatheFillTimes(olds, k) {
    const n = Math.max(1, Math.min(BREATHE_MAX_GROUPS, Math.round(Number(k) || 1)));
    const TIME_OK = function (s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')); };
    const src = Array.isArray(olds) ? olds : [];
    const used = {};
    const out = new Array(n).fill('');
    /* 第一轮：按**位置**收旧值里合法且不重复的 —— 位置固定，第 N 组还是第 N 组 */
    for (let i = 0; i < n; i++) {
      const s = String(src[i] || '');
      if (TIME_OK(s) && !used[s]) {
        used[s] = 1;
        out[i] = s;
      }
    }
    /* 第二轮：空位优先取 dflt 里还没被占用的（用户心里的「建议值」还是那几个） */
    const dflt = breatheDefaultTimes(n);
    for (let i = 0; i < n; i++) {
      if (out[i]) continue;
      const t = dflt.filter(function (x) { return !used[x]; })[0];
      if (t) {
        used[t] = 1;
        out[i] = t;
      }
    }
    /* 第三轮：还空着的（用户填了重复值、dflt 又用完了）→ 07:00–21:00 找空档 */
    for (let i = 0; i < n; i++) {
      if (out[i]) continue;
      for (let m = 7 * 60; m <= 21 * 60; m += 5) {
        const t = pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
        if (used[t]) continue;
        used[t] = 1;
        out[i] = t;
        break;
      }
    }
    /* v204：按时间升序返回。线上拟真测试发现：1 组 15:00 → 改 3 组，会得出
       15:00 / 07:00 / 14:00 这种乱序（保留旧值 + 追加缺口的必然结果）。
       「第 N 个时间点 = 第 N 组」的语义要求它单调递增，所以这里统一排一次。 */
    return out.filter(Boolean).sort(function (a, b) { return a < b ? -1 : (a > b ? 1 : 0); });
  }

  /* index.html:9750–9752 */
  function breatheModule() {
    return (LB.state.modules && LB.state.modules.breathe) ? LB.state.modules.breathe : moduleDefaults('breathe');
  }

  /* index.html:9753–9753 */
  function breatheGroups(m) { return Math.max(1, Math.min(BREATHE_MAX_GROUPS, Math.round(Number(m.groups) || 1))); }

  /* index.html:9754–9754 */
  function breatheCycles(m) { return Math.max(1, Math.min(8, Math.round(Number(m.cycles) || 4))); }

  /* index.html:9756–9762 */
  function breatheHead(m) {
    const g = breatheGroups(m), c = breatheCycles(m);
    return '<div class="page-head">' +
      '<div><h2>478呼吸法</h2><p class="sub">4-7-8 呼吸 · 每天 <b>' + g + '</b> 组 · 每组 <b>' + c +
        '</b> 次循环 · 一组约 <b>' + fmtDur(c * 19) + '</b></p></div>' +
    '</div>';
  }

  /* index.html:9764–9781 */
  function breatheBenefitsHtml() {
    const items = [
      ['🌬️', '快速镇静', '长呼气能较快激活副交感神经，心率跟着慢下来，人容易静下来。'],
      ['😌', '缓解焦虑', '把注意力放在数秒数上，紧张感会跟着每一次呼气散掉。'],
      ['💤', '改善睡眠', '睡前做一组，配合鼻吸口呼，身体会更快滑进深睡。'],
      ['🧠', '提升专注', '稳定的呼吸节奏帮你收敛思绪，把注意力拉回当下。'],
      ['❤️', '稳定血压', '规律练习有助血管张力稳定，坚持越久收益越明显。'],
      ['🫁', '温和练肺', '屏息与深呼吸交替，是对呼吸肌一次不费力的训练。']
    ].map(function (it) {
      return '<div class="w-benefit"><span class="ico">' + it[0] + '</span><b>' + it[1] + '</b><p>' + it[2] + '</p></div>';
    }).join('');
    return '<section class="panel"><h3 class="w-sec-title">478呼吸法的介绍</h3>' +
      '<p class="w-sec-lead">4-7-8 呼吸把注意力交给呼吸本身，是最容易上手的放松练习之一。</p>' +
      '<div class="w-benefit-grid">' + items + '</div>' +
      '<div class="w-sci"><b>怎么做</b>　吸气 4 秒 → 屏息 7 秒 → 呼气 8 秒，一组做 4 次循环（约 1 分 16 秒）。' +
        '刚开始屏息 7 秒会略感憋气，可以先把循环减到 2–3 次，熟练了再加回来。</div>' +
    '</section>';
  }

  /* index.html:9783–9802 */
  function breatheSettingsHtml(m) {
    const g = breatheGroups(m), c = breatheCycles(m);
    return '<section class="panel"><h3 class="w-sec-title">478呼吸法设置</h3>' +
      '<p class="w-sec-lead">设置直接在本页完成，不再跳出对话框。</p>' +
      '<div class="w-locked"><span class="ico">🌬️</span><b>478呼吸法</b>' +
        '<span class="lock">🔒 图标、名称、颜色与备注由系统固定，不可修改</span></div>' +
      /* v200：novalidate + 输入框不设 max —— 否则浏览器原生校验会在 submit 之前把提交拦掉，
         用户点「保存设置」毫无反应（代码里的 clamp 根本走不到）。范围交给保存时收敛并回填。 */
      '<form id="breathe-settings-form" novalidate>' +
        '<div class="w-fields br-fields">' +
          '<div class="w-field"><span class="f-label">每天几组 <span class="unit">(组)</span></span>' +
            '<input name="groups" type="number" min="1" step="1" value="' + g + '"><small>1–' + BREATHE_MAX_GROUPS + ' 组，提醒时间点跟着组数走</small></div>' +
          '<div class="w-field"><span class="f-label">每组循环次数 <span class="unit">(次)</span></span>' +
            '<input name="cycles" type="number" min="1" step="1" value="' + c + '"><small>1–8 次，一组 = 吸4·屏7·呼8</small></div>' +
        '</div>' +
        '<p class="w-link-hint" id="breathe-link-hint"></p>' +
        '<div class="w-save"><button type="submit" class="btn primary">保存设置</button></div>' +
      '</form>' +
    '</section>';
  }

  /* index.html:9805–9829 */
  function breatheRangeAgg(h, R) {
    const target = Math.max(1, Number(h.target) || 1);
    const dates = [];
    if (!R) {
      Object.keys(LB.state.checks || {}).sort().forEach(function (ds) {
        if (countOf(ds, h.id) > 0) dates.push(ds);
      });
    } else {
      for (let i = R - 1; i >= 0; i--) dates.push(fmt(addDays(new Date(), -i)));
    }
    const counts = dates.map(function (ds) { return countOf(ds, h.id); });
    let sum = 0, metN = 0, active = 0, maxN = 0, pctSum = 0;
    counts.forEach(function (n, i) {
      sum += n;
      if (n > 0) active++;
      if (n > maxN) maxN = n;
      if (met(h, dates[i])) metN++;
      pctSum += Math.min(1, n / target);
    });
    return {
      dates: dates, counts: counts, sum: sum, metN: metN, active: active, maxN: maxN,
      pct: dates.length ? Math.round(pctSum / dates.length * 100) : 0,
      rate: dates.length ? Math.round(metN / dates.length * 100) : 0
    };
  }

  /* index.html:9833–9895 */
  function breatheStatsBody(h, R) {
    const d = todayStr();
    const target = Math.max(1, Number(h.target) || 1);
    const cycles = Math.max(1, Math.min(8, Number(h.breatheCycles) || 4));
    const todayN = countOf(d, h.id);
    const todayPct = Math.max(0, Math.min(100, Math.round(todayN / target * 100)));
    const streak = streakOn(h, d);
    R = [0, 7, 30, 90].indexOf(Number(R)) >= 0 ? Number(R) : 30;
    const agg = breatheRangeAgg(h, R);
    const rLab = R ? '近 ' + R + ' 天' : '全部';
    /* 累计（全部历史） */
    let allGroups = 0;
    Object.keys(LB.state.checks || {}).forEach(function (ds) {
      allGroups += countOf(ds, h.id);
    });
    let trend;
    if (R) {
      const labels = agg.dates.map(function (ds) { return ds.slice(5); });
      trend = '<h4 class="stt-sub">每日完成 <span class="stt-sub-n">组 · ' + rLab + '</span></h4>' +
        moveStatLineSvg(agg.counts, labels, { labelStep: R <= 7 ? 1 : (R <= 30 ? 5 : 15) });
    } else {
      const byMonth = {};
      Object.keys(LB.state.checks || {}).forEach(function (ds) {
        const n = countOf(ds, h.id);
        if (n > 0) { const mk = ds.slice(0, 7); byMonth[mk] = (byMonth[mk] || 0) + n; }
      });
      const mks = Object.keys(byMonth).sort().slice(-12);
      const items = mks.map(function (mk) { return { l: mk.slice(2), v: byMonth[mk] }; });
      trend = '<h4 class="stt-sub">按月完成 <span class="stt-sub-n">组 · 最近 ' + mks.length + ' 个月</span></h4>' +
        (items.length ? moveStatBarsHtml(items, { fill: true }) : '<p class="stt-none">还没有任何记录。</p>');
    }
    return '<div class="w-kpi-grid">' +
        '<div class="w-kpi"><div class="w-ring" style="--p:' + todayPct + ';--rc:#5b8f8a"><b>' + todayPct + '%</b></div>' +
          '<span class="k-label">今日完成度</span><span class="k-sub">已完成 ' + todayN + ' / ' + target + ' 组</span></div>' +
        '<div class="w-kpi"><div class="w-ring" style="--p:' + agg.pct + ';--rc:#7a6a4a"><b>' + agg.pct + '%</b></div>' +
          /* v204：说清「按现在设的几组折算」——改目标后历史会重算，别让人以为数据丢了 */
          '<span class="k-label">' + rLab + '完成度</span><span class="k-sub">按现行 ' + target + ' 组折算</span></div>' +
        /* v202：连续达标不用环（streak×10 当进度，超过 10 天就满环，看不出差别）→ 纯数字 */
        '<div class="w-kpi br-plain"><b class="k-big">' + streak + '</b>' +
          '<span class="k-label">连续达标（天）</span><span class="k-sub">' +
          (streak ? '当前已连续 ' + streak + ' 天' : '还没有连续达标') + '</span></div>' +
      '</div>' +
      '<div class="w-mini-grid br-mini-grid">' +
        '<div class="w-mini"><b>' + agg.sum + '</b><span>' + rLab + '完成组数</span></div>' +
        '<div class="w-mini"><b>' + (agg.sum * cycles) + '</b><span>' + rLab + '呼吸次数</span></div>' +
        '<div class="w-mini"><b>' + agg.metN + '</b><span>' + rLab + '达标天数</span></div>' +
        '<div class="w-mini"><b>' + agg.rate + '%</b><span>' + rLab + '达标率</span></div>' +
        '<div class="w-mini"><b>' + allGroups + '</b><span>累计组数</span></div>' +
        '<div class="w-mini"><b>' + (allGroups * cycles) + '</b><span>累计呼吸次数</span></div>' +
      '</div>' +
      '<div class="w-hours br-trend">' + trend + '</div>' +
      '<div class="w-algo"><b>达标算法</b>：当天完成的组数 ≥ 每天几组（当前 ' + target + ' 组）即达标；' +
        '呼吸次数按「组数 × 每组循环次数（当前 ' + cycles + ' 次）」折算。' +
        /* v204（方案 A）：把「改目标会重算历史」明说出来 —— 这是按当前目标折算的必然结果，
           不写清楚，用户把 1 组改成 3 组后会以为历史数据丢了。 */
        '<b>改了「每天几组」之后，历史达标天数会按新目标重新判定</b>（所有日子用同一把尺子量，' +
        '所以调高目标时以前的达标天数会变少）。' +
        /* v201（方案 A）：两档分母不同，说明要分开写 ——
           「近 N 天」含没记录的日子，分母就是 N；「全部」只统计有记录的日子，分母是有记录的天数。 */
        (R ? rLab + '达标率 = 达标天数 ÷ ' + rLab + '（没记录的日子算 0）。'
          : '全部达标率 = 达标天数 ÷ <b>有记录的天数</b>（只统计有记录的日子）。') +
      '</div>';
  }

  /* index.html:9898–9910 */
  function breatheStatsHtml(h) {
    const R = J.breatheStatRange;
    const RLAB = [[7, '近 7 天'], [30, '近 30 天'], [90, '近 90 天'], [0, '全部']];
    const switchHtml = '<div class="br-range">' + RLAB.map(function (x) {
      return '<button type="button" class="' + (R === x[0] ? 'active' : '') +
        '" data-act="set-breathe-range" data-range="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    return '<section class="panel"><h3 class="w-sec-title">数据统计</h3>' +
      '<p class="w-sec-lead">达标 = 当天完成的组数 ≥ 每天几组；呼吸次数 = 组数 × 每组循环次数。</p>' +
      switchHtml +
      breatheStatsBody(h, R) +
    '</section>';
  }

  /* index.html:9912–9952 */
  function breatheNotifyHtml(m) {
    const notify = m.notify !== false;
    /* v216：渠道真源是通知路由板块矩阵；没加载到先渲染默认值并触发懒加载 */
    const bc = notifyBoardChannels('breathe');
    if (notify && !bc.synced && J.notifyRoute === undefined) notifyRouteLoad();
    const groups = breatheGroups(m);
    const times = (Array.isArray(m.notifyTimes) && m.notifyTimes.length) ? m.notifyTimes : breatheDefaultTimes(groups);
    const CHAN_ITEMS = [['browser','🔔','浏览器通知'], ['wecom','💬','企业微信群'], ['mail','✉️','邮件通知'],
      ['dingtalk','📌','钉钉通知'], ['feishu','🕊️','飞书通知'], ['scmax','📮','Server酱通知']];
    const chanHtml = CHAN_ITEMS.map(function (c) {
      const on = !!bc.ch[c[0]];
      return '<label class="w-chan' + (on ? ' on' : '') + '"><span class="ci">' + c[1] + '</span>' + c[2] +
        '<input type="checkbox" name="channels" value="' + c[0] + '"' + (on ? ' checked' : '') + '></label>';
    }).join('');
    const timeRows = times.slice(0, groups).map(function (t, i) {
      return '<div class="w-dt-row"><span>第 ' + (i + 1) + ' 组</span>' +
        '<input type="time" name="bt' + i + '" value="' + esc(t) + '"></div>';
    }).join('');
    return '<section class="panel"><h3 class="w-sec-title">478呼吸法提醒</h3>' +
      '<p class="w-sec-lead">每天固定时间提醒你做一组；做几组就有几个提醒点。</p>' +
      '<form id="breathe-notify-form">' +
        '<div class="w-toggle-row"><div><b>开启呼吸提醒</b><small>关闭后不推送任何呼吸提醒</small></div>' +
          '<label class="w-switch"><input type="checkbox" name="notify"' + (notify ? ' checked' : '') + '><i></i></label></div>' +
        '<div id="breathe-notify-body"' + (notify ? '' : ' class="w-notify-off"') + '>' +
          '<p style="font-size:12.5px;font-weight:600;margin:0 0 10px">提醒渠道（可多选）</p>' +
          '<div class="w-chan-grid">' + chanHtml + '</div>' +
          /* v216：渠道真源是通知路由板块矩阵（breathe 板块），这里勾选直接生效；
             与「通知路由」页同一份数据，两边改都同步。 */
          '<p class="w-chan-note">渠道与「通知路由」页是同一份设置，两边改都生效。</p>' +
          '<div style="margin-top:18px">' +
            '<p style="font-size:12.5px;font-weight:600;margin:0 0 10px">提醒方式</p>' +
            '<div class="w-mode-grid br-mode-grid"><label class="w-mode on"><span>每天固定时间推送</span>' +
              '<span>按「每天几组」生成提醒点</span><input type="radio" name="mode" value="daily" checked></label></div>' +
            '<div class="w-daily-times" id="breathe-times">' + timeRows + '</div>' +
            '<p class="w-freq-note">按「每天 <b>' + groups + '</b> 组」自动生成 ' + groups +
              ' 个提醒时间，逐个可以改；真实推送通道稍后开放，这里先把设置记下来。</p>' +
          '</div>' +
        '</div>' +
        '<div class="w-save"><button type="submit" class="btn primary">保存提醒设置</button></div>' +
      '</form>' +
    '</section>';
  }

  /* index.html:9954–9965 */
  function viewBreathe() {
    const h = moduleAsHabit('breathe');
    const m = breatheModule();
    return '<div class="breathe-page" style="--hc:' + esc(m.color || '#5b8f8a') + '">' +
      breatheHead(m) +
      vitalCard(h, todayStr()) +
      breatheBenefitsHtml() +
      breatheSettingsHtml(m) +
      breatheStatsHtml(h) +
      breatheNotifyHtml(m) +
    '</div>';
  }

  /* index.html:22135–22147 */
  function syncBreatheTimes(n) {
    const box = $('#breathe-times');
    if (!box) return;
    const cur = Array.prototype.map.call(box.querySelectorAll('input[type="time"]'), function (el) { return el.value; });
    const k = Math.max(1, Math.min(BREATHE_MAX_GROUPS, Math.round(Number(n) || 1)));
    const times = breatheFillTimes(cur, k);
    let html = '';
    for (let i = 0; i < k; i++) {
      html += '<div class="w-dt-row"><span>第 ' + (i + 1) + ' 组</span>' +
        '<input type="time" name="bt' + i + '" value="' + esc(times[i] || '') + '"></div>';
    }
    box.innerHTML = html;
  }

  /* index.html:22149–22185 */
  function bindBreathePage() {
    const sf = $('#breathe-settings-form');
    if (sf) {
      const g = sf.querySelector('[name="groups"]');
      const c = sf.querySelector('[name="cycles"]');
      const hint = $('#breathe-link-hint');
      const num = function (el, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(Number(el.value) || 0))); };
      const syncHint = function () {
        const gr = num(g, 1, BREATHE_MAX_GROUPS), cy = num(c, 1, 8);
        /* 输入时**不**夹住输入框（夹了没法先打「1」再打「2」），只在提示里告诉他超了 */
        const rawG = Math.round(Number(g.value) || 0), rawC = Math.round(Number(c.value) || 0);
        if (hint) hint.innerHTML = '每天 <b>' + gr + '</b> 组 · 每组 <b>' + cy + '</b> 次循环 = 每天 <b>' +
          (gr * cy) + '</b> 次呼吸（约 <b>' + fmtDur(gr * cy * 19) + '</b>）' +
          (rawG > BREATHE_MAX_GROUPS ? ' · <b>上限 ' + BREATHE_MAX_GROUPS + ' 组</b>，保存后按 ' + BREATHE_MAX_GROUPS + ' 组存' : '') +
          (rawG < 1 ? ' · <b>至少 1 组</b>' : '') +
          (rawC > 8 ? ' · <b>每组最多 8 次</b>' : '') +
          (rawC < 1 ? ' · <b>每组至少 1 次</b>' : '');
        syncBreatheTimes(gr);
      };
      if (g && c) {
        g.addEventListener('input', syncHint);
        c.addEventListener('input', syncHint);
        syncHint();
      }
    }
    const nf = $('#breathe-notify-form');
    if (nf) {
      const sw = nf.querySelector('[name="notify"]');
      if (sw) sw.addEventListener('change', function () {
        const body = $('#breathe-notify-body');
        if (body) body.classList.toggle('w-notify-off', !sw.checked);
      });
      nf.querySelectorAll('[name="channels"]').forEach(function (box) {
        box.addEventListener('change', function () { box.closest('.w-chan').classList.toggle('on', box.checked); });
      });
    }
  }

  /* index.html:22187–22218 */
  function saveBreatheSettings(form) {
    const get = function (n) { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    if (!LB.state.modules) LB.state.modules = {};
    const m = LB.state.modules.breathe || moduleDefaults('breathe');
    const prevGroups = breatheGroups(m);
    const rawG = Math.round(Number(get('groups')) || 0);
    const rawC = Math.round(Number(get('cycles')) || 0);
    const groups = clamp(rawG, 1, BREATHE_MAX_GROUPS);
    const cycles = clamp(rawC, 1, 8);
    const old = Array.isArray(m.notifyTimes) ? m.notifyTimes : [];
    /* v200：扩组数时保留已填的时间点、只补不重复的缺口。
       以前直接取 dflt[i]，dflt 末位恒为 21:00，而旧末位通常也是 21:00 →
       补出一个一模一样的时刻 → 后端推送去重把后一条吃掉，那一组永远收不到提醒。 */
    const times = breatheFillTimes(old, groups);
    m.groups = groups;
    m.cycles = cycles;
    m.notifyTimes = times;
    m.suggestTime = times[0] || m.suggestTime;
    m.updatedAt = new Date().toISOString();
    LB.state.modules.breathe = m;
    LB.state.modulesAt = Date.now();
    /* render 会用新的 groups 重绘输入框 → 被夹住的值自动回填到界面上（用户看得见改成了几） */
    save(); render();
    /* v204（方案 A）：改组数会让历史达标天数按新目标重判，明说一句，别让人以为数据丢了 */
    notify('ok', rawG > BREATHE_MAX_GROUPS
      ? '已保存 · 每天几组按上限改为 ' + BREATHE_MAX_GROUPS + ' 组，历史达标率会按新目标重算'
      : (rawC > 8 ? '已保存 · 每组循环次数按上限改为 8 次'
        : ((rawG < 1 || rawC < 1) ? '已保存 · 数值已按最小 1 修正'
          : (groups !== prevGroups
            ? '已保存 · 每天 ' + groups + ' 组，历史达标率会按新目标重算'
            : '478呼吸法设置已保存'))));
  }

  /* index.html:22220–22256 */
  function saveBreatheNotify(form) {
    if (!LB.state.modules) LB.state.modules = {};
    const m = LB.state.modules.breathe || moduleDefaults('breathe');
    m.notify = !!form.querySelector('[name="notify"]').checked;
    /* v216：渠道不再写进模块快照，真源是通知路由板块矩阵（breathe） */
    const chOn = { wecom: false, mail: false, browser: false, dingtalk: false, feishu: false, scmax: false };
    form.querySelectorAll('[name="channels"]:checked').forEach(function (el) {
      if (chOn[el.value] !== undefined) chOn[el.value] = true;
    });
    /* v200：以界面上实际存在的输入框为准 —— 用户把「每天几组」改大但没点「保存设置」时，
       提醒区已经多出几个框，以前只读已保存的 groups，多填的时间会被静默丢掉。 */
    const boxes = Array.prototype.slice.call(form.querySelectorAll('[name^="bt"]'));
    const olds = boxes.map(function (el) { return String(el.value || '').trim(); });
    const prevGroups = breatheGroups(m);
    const n = clamp(boxes.length || prevGroups, 1, BREATHE_MAX_GROUPS);
    const TIME_OK = function (s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')); };
    const valid = olds.filter(TIME_OK);
    const dup = valid.length !== new Set(valid).size;
    const times = breatheFillTimes(olds, n);
    m.groups = n;
    m.notifyTimes = times;
    m.suggestTime = times[0] || m.suggestTime;
    m.notifyFreq = 'daily';
    m.updatedAt = new Date().toISOString();
    LB.state.modules.breathe = m;
    LB.state.modulesAt = Date.now();
    save();
    const baseMsg = dup
      ? '提醒设置已保存 · 重复的时间已自动错开'
      : (n !== prevGroups ? '提醒设置已保存 · 每天几组同步为 ' + n + ' 组' : '提醒设置已保存');
    saveModuleNotifyChannels('breathe', chOn)
      .then(function () { render(); notify('ok', baseMsg + ' · 渠道已同步到通知路由'); })
      .catch(function (e) {
        render();
        notify('err', baseMsg + '；渠道保存失败：' + (e && e.message ? e.message : '网络错误'));
      });
  }
  w.LB.ui = w.LB.ui || {};
  w.LB.ui.breathe = {
    init: init,
    breatheDefaultTimes: breatheDefaultTimes,
    breatheFillTimes: breatheFillTimes,
    breatheModule: breatheModule,
    breatheGroups: breatheGroups,
    breatheCycles: breatheCycles,
    breatheHead: breatheHead,
    breatheBenefitsHtml: breatheBenefitsHtml,
    breatheSettingsHtml: breatheSettingsHtml,
    breatheRangeAgg: breatheRangeAgg,
    breatheStatsBody: breatheStatsBody,
    breatheStatsHtml: breatheStatsHtml,
    breatheNotifyHtml: breatheNotifyHtml,
    viewBreathe: viewBreathe,
    syncBreatheTimes: syncBreatheTimes,
    bindBreathePage: bindBreathePage,
    saveBreatheSettings: saveBreatheSettings,
    saveBreatheNotify: saveBreatheNotify
  };
})(window);
