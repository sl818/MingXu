/* 明序 · L4 业务域：戒烟（视图 + 面板 + 弹窗 + 表单）
   阶段 3 批 7（v326）自 index.html 逐函数搬出：45 个函数 / 1141 行 + 2 个常量表 / 13 行。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（仅代码标识符；字符串与注释原样保留，本批实测 0 处命中字符串）
     2) 7 个视图 let → V.xxx（全部只读；写点都在宿主 ACTIONS 19,708–19,803，本文件 0 个 setter）
   依赖：L0 assets/tools.js 直取（pad2 fmt parseD addDays todayStr esc clamp uid）
        + 宿主注入 28 函数 + 7 常量 + 7 只读 getter = 42 键。未 init 就调用立刻抛错，不静默降级。
   本文件不含戒烟数据层与常驻卡（isSmoke / quitStreak / packSpans / packBlocked / quitCard 等 32 个）：
   它们被 met(4,094) / streakOn(4,118) / habitStreak(4,111) / hasRecords / addCraving(3,667) /
   vitalCard(7,029) / habitCard 直接调用，留 index.html（L0）；搬走会形成 L0/L5 反调 L4 的接缝。
   其中 quitCard 的 17 个被调函数与 packBlocked（被 addCraving 调用，必须留 L0）缠在一起，
   搬它要注入 5–6 个键并理清 17 个函数依赖，142 行收益不值这个复杂度。 */

(function (w) {
  'use strict';

  const LB = w.LB;
  const { pad2, fmt, parseD, addDays, todayStr, esc, clamp, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.quit.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 28 个宿主函数依赖（全部留 L0 的本域数据层 + 通用组件 + 已拆模块包装） */
  const FN_KEYS = ['backfillLeft', 'closeModal', 'craveCn', 'craveList', 'cravingsOf', 'currentSpan', 'dayCravings', 'dtLocalVal', 'habitById', 'isSmoke', 'lastSmokeTs', 'moduleAsHabit', 'moduleDefaults', 'notify', 'openModal', 'packSpanTextOf', 'packSpans', 'quitBest', 'quitCard', 'quitSaved', 'quitStartDay', 'quitStreak', 'quitTotal', 'render', 'save', 'spanOnDay', 'tsDay', 'tsHHMM'];
  /* 7 个常量表：整表注入（不可变配置，与 calendar.js 注入 CD_REMIND 同类） */
  const CONST_KEYS = ['CRAVE_TRIGGERS', 'DT_WD', 'MONTH_CN', 'PACK_FOLD', 'PACK_PAGE', 'QUIT_MILESTONES', 'QUIT_MILE_CN'];
  /* 7 个视图 let：全部只读，写点全在宿主 ACTIONS（19,708–19,803） */
  const LIVE_KEYS = ['quitCalMonth', 'quitTrendRange', 'quitCompareDim', 'quitTlOpen', 'quitPackOpen', 'quitPackShown', 'quitPackStatDim'];
  const SETTER_KEYS = [];

  let backfillLeft = notReady('backfillLeft');
  let closeModal = notReady('closeModal');
  let craveCn = notReady('craveCn');
  let craveList = notReady('craveList');
  let cravingsOf = notReady('cravingsOf');
  let currentSpan = notReady('currentSpan');
  let dayCravings = notReady('dayCravings');
  let dtLocalVal = notReady('dtLocalVal');
  let habitById = notReady('habitById');
  let isSmoke = notReady('isSmoke');
  let lastSmokeTs = notReady('lastSmokeTs');
  let moduleAsHabit = notReady('moduleAsHabit');
  let moduleDefaults = notReady('moduleDefaults');
  let notify = notReady('notify');
  let openModal = notReady('openModal');
  let packSpanTextOf = notReady('packSpanTextOf');
  let packSpans = notReady('packSpans');
  let quitBest = notReady('quitBest');
  let quitCard = notReady('quitCard');
  let quitSaved = notReady('quitSaved');
  let quitStartDay = notReady('quitStartDay');
  let quitStreak = notReady('quitStreak');
  let quitTotal = notReady('quitTotal');
  let render = notReady('render');
  let save = notReady('save');
  let spanOnDay = notReady('spanOnDay');
  let tsDay = notReady('tsDay');
  let tsHHMM = notReady('tsHHMM');
  let CRAVE_TRIGGERS = null;
  let DT_WD = null;
  let MONTH_CN = null;
  let PACK_FOLD = null;
  let PACK_PAGE = null;
  let QUIT_MILESTONES = null;
  let QUIT_MILE_CN = null;

  const V = {
    get quitCalMonth() { throw new Error('LB.ui.quit.init 未调用：quitCalMonth 尚未注入'); },
    get quitTrendRange() { throw new Error('LB.ui.quit.init 未调用：quitTrendRange 尚未注入'); },
    get quitCompareDim() { throw new Error('LB.ui.quit.init 未调用：quitCompareDim 尚未注入'); },
    get quitTlOpen() { throw new Error('LB.ui.quit.init 未调用：quitTlOpen 尚未注入'); },
    get quitPackOpen() { throw new Error('LB.ui.quit.init 未调用：quitPackOpen 尚未注入'); },
    get quitPackShown() { throw new Error('LB.ui.quit.init 未调用：quitPackShown 尚未注入'); },
    get quitPackStatDim() { throw new Error('LB.ui.quit.init 未调用：quitPackStatDim 尚未注入'); },
  };

  /* 健康恢复时间线（WHO 口径）。按连续无烟天数解锁，纯静态文案，不进 state。 */
  const QUIT_HEALTH = [
    { t: '20 分钟', d: '心率与血压开始回落', day: 0 },
    { t: '8 小时', d: '血液一氧化碳下降一半', day: 0 },
    { t: '24 小时', d: '心脏病发作风险开始下降', day: 1 },
    { t: '48 小时', d: '味觉与嗅觉开始改善', day: 2 },
    { t: '72 小时', d: '支气管放松，呼吸更顺畅', day: 3 },
    { t: '2 周 – 3 个月', d: '血液循环改善，肺功能提升', day: 14 },
    { t: '1 – 9 个月', d: '咳嗽与气短减少', day: 30 },
    { t: '1 年', d: '冠心病风险约为吸烟者一半', day: 365 },
    { t: '5 年', d: '中风风险降至非吸烟者水平', day: 1825 }
  ];

  const PACK_STAT_DIMS = ['月', '季', '年'];

  function init(host) {
    if (!host) throw new Error('LB.ui.quit.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.quit.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] == null) {
        throw new Error('LB.ui.quit.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.quit.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.quit.init：' + k + ' 必须传 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, { get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true });
    }
    backfillLeft = host.backfillLeft;
    closeModal = host.closeModal;
    craveCn = host.craveCn;
    craveList = host.craveList;
    cravingsOf = host.cravingsOf;
    currentSpan = host.currentSpan;
    dayCravings = host.dayCravings;
    dtLocalVal = host.dtLocalVal;
    habitById = host.habitById;
    isSmoke = host.isSmoke;
    lastSmokeTs = host.lastSmokeTs;
    moduleAsHabit = host.moduleAsHabit;
    moduleDefaults = host.moduleDefaults;
    notify = host.notify;
    openModal = host.openModal;
    packSpanTextOf = host.packSpanTextOf;
    packSpans = host.packSpans;
    quitBest = host.quitBest;
    quitCard = host.quitCard;
    quitSaved = host.quitSaved;
    quitStartDay = host.quitStartDay;
    quitStreak = host.quitStreak;
    quitTotal = host.quitTotal;
    render = host.render;
    save = host.save;
    spanOnDay = host.spanOnDay;
    tsDay = host.tsDay;
    tsHHMM = host.tsHHMM;
    CRAVE_TRIGGERS = host.CRAVE_TRIGGERS;
    DT_WD = host.DT_WD;
    MONTH_CN = host.MONTH_CN;
    PACK_FOLD = host.PACK_FOLD;
    PACK_PAGE = host.PACK_PAGE;
    QUIT_MILESTONES = host.QUIT_MILESTONES;
    QUIT_MILE_CN = host.QUIT_MILE_CN;
  }

  function isQuit(h) { return !!h && h.type === 'quit'; }

  function quitRange(h, days) {
    const t0 = parseD(todayStr()).getTime();
    let smoke = 0, resist = 0;
    cravingsOf(h.id).forEach(function (e) {
      const diff = Math.round((t0 - parseD(tsDay(e.t)).getTime()) / 86400000);
      if (days > 0 ? (diff >= days || diff < 0) : diff !== 0) return;
      if (e.k === 's') smoke++; else resist++;
    });
    const total = smoke + resist;
    return { smoke: smoke, resist: resist, total: total, rate: total ? resist / total : 0 };
  }

  function craveHours(hid) {
    const bins = new Array(24).fill(0);
    cravingsOf(hid).forEach(function (e) {
      if (e.k !== 's') return;
      bins[new Date(Number(e.t) * 1000).getHours()]++;
    });
    return bins;
  }

  function craveTriggers(hid) {
    const map = {};
    cravingsOf(hid).forEach(function (e) {
      if (!e.g || e.k !== 's') return;
      map[e.g] = (map[e.g] || 0) + 1;
    });
    return Object.keys(map).map(function (k) {
      const t = CRAVE_TRIGGERS.find(function (x) { return x.k === k; });
      return { k: k, label: t ? t.label : k, n: map[k] };
    }).sort(function (a, b) { return b.n - a.n; });
  }

  function spanOf(h, pack) {
    if (!pack) return null;
    const id = String(pack.id || '');
    const list = packSpans(h);
    for (let i = 0; i < list.length; i++) if (String(list[i].pack.id) === id) return list[i];
    return null;
  }

  function currentPack(h) {
    const sp = currentSpan(h);
    return sp ? sp.pack : null;
  }

  function packUsed(h, pack) {
    const sp = spanOf(h, pack);
    return sp ? sp.used : 0;
  }

  function backfillSlots(h, ds, n) {
    const base = Math.round(parseD(ds).getTime() / 1000);
    const taken = {};
    cravingsOf(h.id).forEach(function (e) {
      if (tsDay(e.t) === ds) taken[Math.round((Number(e.t) - base) / 60)] = 1;
    });
    const out = [];
    /* 起点不能早于这包的开包时刻：早于 openAt 的记录归不进这包，
       会变成「未归包」，补了等于白补。 */
    const sp = spanOnDay(h, ds);
    let m = 6 * 60;
    if (sp && Number(sp.openAt) > base) {
      m = Math.max(m, Math.ceil((Number(sp.openAt) - base) / 60));
    }
    while (out.length < n && m <= 23 * 60 + 30) {
      if (!taken[m]) { out.push(base + m * 60); taken[m] = 1; }
      m += 30;
    }
    /* 一天槽位被塞满的极端情况，直接往后排，保证条数不缺 */
    while (out.length < n) out.push(base + (out.length + 1) * 60);
    return out;
  }

  function packSpan(h, pack) {
    return packSpanTextOf(spanOf(h, pack));
  }

  function craveTagModal(eid) {
    const e = craveList().find(function (x) { return x.id === eid; });
    if (!e) return;
    const opts = CRAVE_TRIGGERS.map(function (t) {
      return '<button type="button" class="tag-chip' + (e.g === t.k ? ' on' : '') +
        '" data-act="crave-set-tag" data-eid="' + eid + '" data-tag="' + t.k + '">' + t.label + '</button>';
    }).join('');
    const st = Number(e.s) || 0;
    const stars = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="cst-btn' + (st === n ? ' on' : '') +
        '" data-act="crave-set-s" data-eid="' + eid + '" data-s="' + n + '">' + n + '</button>';
    }).join('');
    const hh = habitById(e.h);
    const isSmokeH = isSmoke(hh);
    openModal('<div class="modal-card crave-tag-card">' +
      '<h3>' + tsHHMM(e.t) + ' · ' + craveCn(e.k, hh) + '</h3>' +
      '<p class="modal-sub">当时是什么情况？补一下，两三周就能看出主因。</p>' +
      '<div class="ct-chips">' + opts + '</div>' +
      (isSmokeH
        ? '<div class="cst-row"><span>当时有多想</span><div class="cst-btns">' + stars + '</div></div>'
        : '') +
      '<div class="modal-actions">' +
        '<button type="button" class="btn ghost" data-act="crave-del" data-eid="' + eid + '">删掉这条</button>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn primary" data-act="close-modal">完成</button>' +
      '</div>' +
    '</div>');
  }

  function quitPanelBody(range) {
    const qmod = LB.state.modules && LB.state.modules.quit;
    if (!qmod || qmod.on === false) return '';
    const h = quitHabit();
    const streak = quitStreak(h), total = quitTotal(h), best = quitBest(h);
    const q = quitRange(h, range);
    const bins = craveHours(h.id);
    let max = 0;
    bins.forEach(function (n) { if (n > max) max = n; });
    const bars = bins.map(function (n, i) {
      if (!n) return '<i class="qh-bar zero" title="' + pad2(i) + ':00 · 0 次"></i>';
      const hp = max ? Math.max(4, Math.round(n / max * 100)) : 4;
      return '<i class="qh-bar' + (n === max ? ' on' : '') +
        '" style="height:' + hp + '%" title="' + pad2(i) + ':00 · ' + n + ' 次"></i>';
    }).join('');
    const peak = max ? bins.indexOf(max) : -1;
    const smokeN = q.smoke;
    /* 样本太少时「最容易破防」只是噪声——3 条记录里 1 条也能当峰值 */
    const peakText = peak < 0
      ? '还没有「抽了」的记录，时段图还看不出规律'
      : (smokeN < 5
          ? '记录还少（' + smokeN + ' 次），多记几次才看得出规律'
          : '最容易破防：<b>' + pad2(peak) + ':00–' + pad2((peak + 1) % 24) + ':00</b>');
    const trig = craveTriggers(h.id).slice(0, 3);
    const saved = quitSaved(h);
    /* 勋章墙：达成的点亮，没达成的写还差多少——「还差 3 天」比一个灰点更有推动力 */
    const miles = QUIT_MILESTONES.map(function (m) {
      const on = streak >= m;
      return '<div class="qmile-i' + (on ? ' on' : ' dim') + '">' +
        '<b>' + (QUIT_MILE_CN[m] || (m + ' 天')) + '</b>' +
        '<span>' + (on ? '已达成' : '还差 ' + (m - streak) + ' 天') + '</span></div>';
    }).join('');
    return '<div class="sblock">' +
      '<div class="sblock-head"><b>戒烟分析</b><span class="muted-sm">（累计 · 勋章与时段图）</span></div>' +
      '<div class="cal-summary" style="margin:0">' +
        '<span>连续无烟 <b>' + streak + '</b> 天</span>' +
        '<span>累计 <b>' + total + '</b> 天</span>' +
        '<span>最长 <b>' + best + '</b> 天</span>' +
        '<span>抵御率 <b>' + (q.total ? Math.round(q.rate * 100) + '%' : '—') + '</b></span>' +
        (saved ? '<span>省了 <b>¥' + Math.round(saved.money) + '</b></span>' : '') +
      '</div>' +
      '<div class="qmile">' + miles + '</div>' +
      '<div class="qh-wrap"><div class="qh-bars">' + bars + '</div>' +
        '<div class="qh-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>' +
      '</div>' +
      '<div class="crave-meta" style="margin:10px 0 0">' +
        '<span>' + peakText + '</span>' +
        '<span>近 ' + range + ' 天 抽 <b>' + q.smoke + '</b> · 忍 <b>' + q.resist + '</b></span>' +
      '</div>' +
      (trig.length
        ? '<div class="crave-meta" style="margin:6px 0 0">' +
            '<span class="crave-none">失守诱因</span>' +
            trig.map(function (t) { return '<span>' + esc(t.label) + ' <b>' + t.n + '</b></span>'; }).join('') +
          '</div>'
        : '') +
    '</div>';
  }

  function quitHabit() {
    /* 戒烟已是独立模块（v170）。这里返回适配后的 habit 视图，
       戒烟页、统计页、买烟记录、补记弹窗都不必改。 */
    return moduleAsHabit('quit');
  }

  function quitPageHead(h) {
    const todayS = dayCravings(h.id, todayStr()).filter(function (e) { return e.k === 's'; }).length;
    const yestS = dayCravings(h.id, fmt(addDays(new Date(), -1))).filter(function (e) { return e.k === 's'; }).length;
    let sub;
    if (todayS === 0) {
      sub = '连续 ' + quitStreak(h) + ' 天没抽';
    } else {
      const diff = todayS - yestS;
      sub = '今天抽了 ' + todayS + ' 支 · ' +
        (diff > 0 ? '比昨天多 ' + diff + ' 支' : (diff < 0 ? '比昨天少 ' + (-diff) + ' 支' : '和昨天一样'));
    }
    return '<div class="page-head">' +
      '<div><h2>戒烟</h2><p>' + sub + '</p></div>' +
      '<div class="head-actions">' +
        '<button class="btn" data-act="module-edit" data-key="quit">设置</button>' +
        '<button class="btn danger-red" data-act="crave-clear">清空记录</button>' +
        '<button class="btn new" data-act="pack-new">记一笔买烟</button>' +
      '</div>' +
    '</div>';
  }

  function viewQuit() {
    const h = quitHabit();
    if (!h) {
      return '<div class="panel"><h3>戒烟</h3><div class="empty-box">还没有戒烟习惯。去「习惯」页添加一个类型为「戒除」的习惯。</div></div>';
    }
    return '<div class="quit-page">' +
      quitPageHead(h) +
      '<div class="quit-top">' +
        '<div class="quit-hero">' + quitCard(h, todayStr(), true) + '</div>' +
        quitCalPanel(h) +
      '</div>' +
      quitPacksPanel(h) +
      quitPeriodPanel(h) +
      '<div class="panel">' + quitPackStatHtml(V.quitPackStatDim, false) + '</div>' +
      quitSumPanel(h) +
      quitAchievePanel(h) +
      quitTrendPanel(h) +
    '</div>';
  }

  function quitCalPanel(h) {
    const y = V.quitCalMonth.getFullYear(), m = V.quitCalMonth.getMonth();
    /* 周一起始，跟主日历页一致 */
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const today = todayStr();
    const startDay = quitStartDay(h);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="qc-day blank"></div>';
    for (let dd = 1; dd <= total; dd++) {
      const ds = fmt(new Date(y, m, dd));
      if (ds > today) { cells += '<div class="qc-day fut"><span>' + dd + '</span></div>'; continue; }
      const evs = dayCravings(h.id, ds);
      const ns = evs.filter(function (e) { return e.k === 's'; }).length;
      const nr = evs.length - ns;
      const cls = ns > 0 ? 'bad' : (nr > 0 ? 'ok' : '');
      /* v259：只加数据属性，格子外观、类名、尺寸一律不动 */
      cells += '<div class="qc-day ' + cls + (ds === today ? ' today' : '') + '"' +
        ' data-act="quit-day-tip" data-ds="' + ds + '">' +
        '<span>' + dd + '</span>' +
        '<b>' + (ns ? ns + ' 支' : (nr ? '✓' : '·')) + '</b>' +
      '</div>';
    }
    return '<div class="panel">' +
      '<div class="qc-head">' +
        '<h3>戒烟月历</h3>' +
        '<div class="month-nav">' +
          '<button class="arrow" data-act="quit-month-shift" data-delta="-1" aria-label="上个月">‹</button>' +
          '<b>' + y + ' 年 ' + (m + 1) + ' 月</b>' +
          '<button class="arrow" data-act="quit-month-shift" data-delta="1" aria-label="下个月">›</button>' +
          '<button class="btn sm ghost" data-act="quit-month-today">本月</button>' +
        '</div>' +
      '</div>' +
      '<div class="qc-wd">' + MONTH_CN.map(function (w) {
        return '<span>' + w + '</span>';
      }).join('') + '</div>' +
      '<div class="qc-grid">' + cells + '</div>' +
      '<div class="qc-legend muted-sm">红=抽了 · 绿✓=忍住 · 灰·=没记</div>' +
    '</div>';
  }

  function quitTrendPanel(h) {
    const range = V.quitTrendRange;
    const today = new Date();
    const isYear = range === 365;
    const days = [];
    let total = 0;
    if (isYear) {
      const nowM = new Date(today.getFullYear(), today.getMonth(), 1);
      for (let i = 11; i >= 0; i--) {
        const ms = new Date(nowM.getFullYear(), nowM.getMonth() - i, 1);
        const mDays = new Date(ms.getFullYear(), ms.getMonth() + 1, 0).getDate();
        let n = 0;
        for (let dd = 1; dd <= mDays; dd++) {
          n += dayCravings(h.id, fmt(new Date(ms.getFullYear(), ms.getMonth(), dd)))
            .filter(function (e) { return e.k === 's'; }).length;
        }
        days.push({ date: (ms.getMonth() + 1) + '月', v: Math.round(n / mDays * 10) / 10 });
        total += n;
      }
    } else {
      for (let i = range - 1; i >= 0; i--) {
        const ds = fmt(addDays(today, -i));
        const n = dayCravings(h.id, ds).filter(function (e) { return e.k === 's'; }).length;
        days.push({ date: ds, v: n });
        total += n;
      }
    }
    const avg = total / range;
    /* 环比：本区间日均 vs 前一个同长区间日均 */
    let prevTotal = 0;
    for (let i = range * 2 - 1; i >= range; i--) {
      prevTotal += dayCravings(h.id, fmt(addDays(today, -i)))
        .filter(function (e) { return e.k === 's'; }).length;
    }
    const prevAvg = prevTotal / range;
    const RANGE_CN = { 7: '周', 30: '月', 90: '季', 365: '年' };
    const tabs = [7, 30, 90, 365].map(function (r) {
      return '<button type="button" class="qt-tab' + (r === range ? ' on' : '') +
        '" data-act="quit-trend-range" data-range="' + r + '">' + RANGE_CN[r] + '</button>';
    }).join('');
    const body = total
      ? quitTrendSvg(days, avg, range, isYear)
      : '<div class="qt-empty">这个区间还没有抽烟记录，记几笔之后这里会画出趋势</div>';
    return '<div class="panel"><div class="qc-head">' +
      '<h3>抽烟趋势</h3>' +
      '<div class="qt-tabs">' + tabs + '</div>' +
      '</div>' +
      '<div class="qt-sub muted-sm">近 ' + range + ' 天 · 日均 ' + avg.toFixed(1) + ' 支' +
        '<span class="qcmp-inline">日均较前 ' + range + ' 天 ' + quitCmpTag(avg, prevAvg) + '</span></div>' +
      body +
    '</div>';
  }

  function quitTrendSvg(days, avg, range, isYear) {
    const W = 960, H = 150, L = 34, R = 16, T = 14, B = 24;
    const pw = W - L - R, ph = H - T - B;
    let hi = 1;
    days.forEach(function (d) { if (d.v > hi) hi = d.v; });
    hi = Math.max(1, Math.ceil(hi));
    const yy = function (v) { return T + (hi - v) / hi * ph; };
    const xx = function (i) { return days.length === 1 ? L + pw / 2 : L + i / (days.length - 1) * pw; };

    let g = '';
    /* y 轴刻度：hi 小时每个整数一个刻度（0/1/2...），hi 大时取 0/中/顶 三个。
       别用 Math.round(hi*(1-t)) 那套——hi=1 时中间刻度 round 成 1，和顶部重复。 */
    const ticks = [];
    if (hi <= 3) { for (let v = 0; v <= hi; v++) ticks.push(v); }
    else { ticks.push(0, Math.round(hi / 2), hi); }
    ticks.forEach(function (v) {
      const y = yy(v);
      g += '<line class="qt-grid" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '"/>';
      g += '<text class="qt-lbl" x="' + (L - 6) + '" y="' + (y + 3.4).toFixed(1) + '" text-anchor="end">' + v + '</text>';
    });

    /* 平均虚线：一眼看出最近在平均线之上还是之下 */
    const ay = yy(Math.min(avg, hi));
    g += '<line class="qt-avg" x1="' + L + '" y1="' + ay.toFixed(1) + '" x2="' + (W - R) + '" y2="' + ay.toFixed(1) + '"><title>平均 ' + avg.toFixed(1) + ' 支</title></line>';
    /* 平均标签放左上：放右上会盖住最新数据点（折线尾部） */
    g += '<text class="qt-avg-lbl" x="' + (L + 4) + '" y="' + (ay - 4).toFixed(1) + '" text-anchor="start">平均 ' + avg.toFixed(1) + '</text>';

    /* 折线连所有天（含 0 值），圆点只标有抽烟的天 */
    const d = days.map(function (dd, i) {
      return (i ? 'L' : 'M') + xx(i).toFixed(1) + ',' + yy(dd.v).toFixed(1);
    }).join(' ');
    g += '<path class="qt-line" d="' + d + '"/>';
    days.forEach(function (dd, i) {
      if (!dd.v) return;
      const last = i === days.length - 1;
      g += '<circle class="qt-dot' + (last ? ' last' : '') + '" cx="' + xx(i).toFixed(1) + '" cy="' + yy(dd.v).toFixed(1) + '" r="' + (last ? 3.6 : 2.6) + '">' +
        '<title>' + dd.date + ' · ' + dd.v + ' 支</title></circle>';
    });

    /* x 轴标签：年档按月隔月标；7 天每天，30 天每 7 天，90 天每 15 天 */
    let idx = [];
    if (isYear) {
      for (let i = 0; i < days.length; i++) {
        if (i % 2 === 0 || i === days.length - 1) idx.push(i);
      }
    } else {
      const step = range <= 7 ? 1 : (range <= 30 ? 7 : 15);
      for (let i = 0; i < days.length; i += step) idx.push(i);
      if (idx[idx.length - 1] !== days.length - 1) idx.push(days.length - 1);
    }
    const used = [];
    idx.forEach(function (i) {
      const cx = Math.round(xx(i));
      if (used.indexOf(cx) >= 0) return;
      used.push(cx);
      const label = isYear ? days[i].date : days[i].date.slice(5).replace('-', '/');
      g += '<text class="qt-lbl" x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle">' +
        label + '</text>';
    });

    return '<svg class="qt-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="抽烟趋势折线图">' + g + '</svg>';
  }

  function quitDailySmoke(h, ds) {
    return dayCravings(h.id, ds).filter(function (e) { return e.k === 's'; }).length;
  }

  function quitStartAvg(h) {
    const start = parseD(quitStartDay(h));
    const today = parseD(todayStr());
    const n = Math.min(7, Math.round((today - start) / 86400000) + 1);
    if (!(n > 0)) return 0;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += quitDailySmoke(h, fmt(addDays(start, i)));
    return sum / n;
  }

  function quitNowAvg(h, days) {
    const d = days || 7;
    let sum = 0;
    for (let i = 0; i < d; i++) sum += quitDailySmoke(h, fmt(addDays(new Date(), -i)));
    return sum / d;
  }

  function quitWeekAvgs(h) {
    const start = quitStartDay(h);
    const out = [];
    for (let w = 3; w >= 0; w--) {
      let sum = 0, n = 0;
      for (let i = 0; i < 7; i++) {
        const ds = fmt(addDays(new Date(), -(w * 7 + i)));
        if (ds < start || ds > todayStr()) continue;
        sum += quitDailySmoke(h, ds);
        n++;
      }
      out.push(n ? sum / n : 0);
    }
    return out;
  }

  function quitSumCardsHtml(h, withHours, onlyState) {
    const packs = Array.isArray(LB.state.packs) ? LB.state.packs : [];
    const now = new Date();
    const dow = (now.getDay() + 6) % 7;
    const monday = addDays(now, -dow); monday.setHours(0, 0, 0, 0);
    const monthFirst = new Date(now.getFullYear(), now.getMonth(), 1);
    const nowTs = now.getTime() / 1000;
    const since = function (ms) {
      return packs.filter(function (p) { return p.at >= ms / 1000 && p.at <= nowTs; });
    };
    const wk = since(monday.getTime());
    const mo = since(monthFirst.getTime());
    const sumPrice = function (arr) {
      return arr.reduce(function (s, p) { return s + (Number(p.price) || 0); }, 0);
    };
    const wkCost = sumPrice(wk);
    const moCost = sumPrice(mo);

    const t0 = todayStr();
    const todayS = dayCravings(h.id, t0).filter(function (e) { return e.k === 's'; }).length;
    const yestS = dayCravings(h.id, fmt(addDays(now, -1)))
      .filter(function (e) { return e.k === 's'; }).length;
    const diff = todayS - yestS;
    const diffText = diff === 0
      ? '和昨天一样'
      : (diff > 0 ? '比昨天多 ' + diff + ' 支' : '比昨天少 ' + (-diff) + ' 支');

    /* 平均每天：分母 = 戒烟天数（上限 30） */
    const spanDays = Math.min(30, Math.max(1,
      Math.round((parseD(t0).getTime() - parseD(quitStartDay(h)).getTime()) / 86400000) + 1));
    let sumDays = 0;
    for (let i = 0; i < spanDays; i++) {
      sumDays += dayCravings(h.id, fmt(addDays(now, -i)))
        .filter(function (e) { return e.k === 's'; }).length;
    }
    const avg = sumDays / spanDays;

    /* 忍住：累计次数 + 忍住率。分母是「想抽的次数」（抽了 + 忍住），不是天数——
       这才回答得了「每次想抽的时候我有多大概率忍住」。 */
    let smokeAll = 0, resistAll = 0;
    cravingsOf(h.id).forEach(function (e) { if (e.k === 's') smokeAll++; else resistAll++; });
    const tries = smokeAll + resistAll;
    const resistRate = tries ? Math.round(resistAll / tries * 100) : 0;

    /* 每支成本：按「本月买的烟」的单价加权；本月没买就退回最近一包。
       拿当月消耗去除会低估——买来的包可能还有大半没抽。 */
    const unitOf = function (arr) {
      let cost = 0, sticks = 0;
      arr.forEach(function (p) {
        const pr = Number(p.price) || 0;
        if (!pr) return;
        cost += pr;
        sticks += Math.max(1, Number(p.size) || 20);
      });
      return sticks ? { unit: cost / sticks, sticks: sticks } : null;
    };
    let unit = unitOf(mo);
    let unitSub = unit ? '按本月 ' + unit.sticks + ' 支均价' : '';
    if (!unit && packs.length) {
      unit = unitOf(packs.slice(-1));
      if (unit) unitSub = '按最近一包均价';
    }

    /* 上次抽：按事件时间算。quitStreak 是按天算的，回答不了「几小时前」 */
    const lastTs = lastSmokeTs(h.id);
    /* 这里不复用 packSpanText：那是给「这包抽了多久」写的，会输出
       「1 小时 33 分」，手机两列卡面里折成三行。卡面要的是紧凑值 */
    let lastText = '还没有记录';
    const lastMin = lastTs ? Math.max(0, Math.round((nowTs - Number(lastTs)) / 60)) : 0;
    if (lastTs) {
      lastText = lastMin < 60
        ? lastMin + ' 分钟前'
        : (lastMin < 1440 ? (lastMin / 60).toFixed(1) + ' 小时前'
          : Math.round(lastMin / 1440) + ' 天前');
    }
    const lastSub = lastTs ? tsDay(lastTs).slice(5) + ' ' + tsHHMM(lastTs) : '想抽时点一下';

    const streak = quitStreak(h), best = quitBest(h);
    const streakSub = best > streak
      ? '最长 ' + best + ' 天'
      : (streak > 0 ? '就是最长纪录' : (best ? '最长 ' + best + ' 天' : '还没开始'));

    /* ---- v107 新增的四格：减量进度 / 无烟天数 / 本周守住 / 近 4 周走向 ---- */
    /* 减量进度：起始 7 天日均 → 近 7 天日均。起始就是 0 支的没什么可降，
       直接说「一开始就没抽」，不要硬算一个 0% 出来。 */
    const qStartAvg = quitStartAvg(h);
    const qNowAvg = quitNowAvg(h, 7);
    const qCut = qStartAvg > 0.3
      ? Math.round((qStartAvg - qNowAvg) / qStartAvg * 100)
      : null;

    /* 无烟天数：从戒烟起点到今天，一支没记的天数。
       戒除型不点就是没抽，所以「没记录」在这里按守住算。 */
    const qStart = parseD(quitStartDay(h));
    const qDays = Math.max(1, Math.round((parseD(t0) - qStart) / 86400000) + 1);
    let qDry = 0;
    for (let i = 0; i < qDays; i++) {
      if (!quitDailySmoke(h, fmt(addDays(new Date(), -i)))) qDry++;
    }

    /* 本周守住：本周已过且有记录覆盖的天数里，0 支的天数。 */
    let qWeekDry = 0, qWeekDays = 0;
    for (let i = 0; i < 7; i++) {
      const dt = addDays(new Date(), -i);
      const ds = fmt(dt);
      if (ds < quitStartDay(h) || ds > t0) continue;
      qWeekDays++;
      if (!quitDailySmoke(h, ds)) qWeekDry++;
    }

    /* 近 4 周走向：4 根柱，末根是本周。最高的一根定高度基准。 */
    const qWeeks = quitWeekAvgs(h);
    const qWMax = Math.max(0.5, Math.max.apply(null, qWeeks));
    const qSpark = qWeeks.map(function (v, i) {
      const hp = Math.max(6, Math.round(v / qWMax * 100));
      return '<i class="' + (i === 3 ? 'last' : '') + '" style="height:' + hp + '%"' +
        ' title="第 ' + (i + 1) + ' 周 · 日均 ' + v.toFixed(1) + ' 支"></i>';
    }).join('');
    const qWTrend = (function () {
      const a = qWeeks[0], b = qWeeks[3];
      if (!a && !b) return '这四周都没记抽烟';
      if (b < a - 0.2) return '从 <b>' + a.toFixed(1) + '</b> 降到 <b>' + b.toFixed(1) + '</b> 支/天';
      if (b > a + 0.2) return '从 <b>' + a.toFixed(1) + '</b> 升到 <b>' + b.toFixed(1) + '</b> 支/天';
      return '四周稳定在 <b>' + b.toFixed(1) + '</b> 支/天';
    })();

    const card = function (label, big, sub) {
      return '<div class="qsum"><small>' + label + '</small><b>' + big + '</b><span>' + sub + '</span></div>';
    };
    const headCards = onlyState ? '' :
        card('今天', todayS + ' 支', diffText) +
        card('本周买烟', wk.length + ' 包', '¥' + wkCost.toFixed(0)) +
        card('本月消费', '¥' + moCost.toFixed(0) + ' 元', '按买烟日期 · ' + mo.length + ' 包') +
        card('平均每天', avg.toFixed(1) + ' 支',
          '近 ' + spanDays + ' 天' + (avg > 0 ? ' · 折合每 ' + (24 / avg).toFixed(1) + ' 小时一根' : ''));
    return '<div class="qsum-grid">' + headCards +
        card('连续无烟', streak + ' 天', streakSub) +
        /* 抵御率当主数字：它回答「每次想抽我多大把握忍住」，
           比「忍住了 N 次」这个累计值更能反映当下的自控力。 */
        card('抵御率', tries ? resistRate + '%' : '—',
          tries ? '想抽 ' + tries + ' 次 · 忍住 ' + resistAll + ' 次' : '还没有记录') +
        card('每支成本', unit ? '¥' + unit.unit.toFixed(2) : '—',
          unit ? unitSub : '买烟时填价格就能算') +
        card('上次抽', lastText, lastSub) +
        /* ---- v107 新增 ---- */
        card('减量进度',
          qCut === null ? '—' : (qCut > 0 ? '↓ ' + qCut + '%' : (qCut < 0 ? '↑ ' + (-qCut) + '%' : '持平')),
          qCut === null
            ? '开始时就没有抽烟记录'
            : '起始 7 天 ' + qStartAvg.toFixed(1) + ' → 近 7 天 ' + qNowAvg.toFixed(1) + ' 支/天') +
        card('无烟天数', qDry + ' / ' + qDays + ' 天',
          '占 ' + Math.round(qDry / qDays * 100) + '% · 从 ' + quitStartDay(h).slice(5) + ' 起算') +
        card('本周守住', qWeekDry + ' / ' + qWeekDays + ' 天',
          qWeekDays ? '本周已过 ' + qWeekDays + ' 天，没记抽烟 ' + qWeekDry + ' 天' : '本周还没开始') +
        '<div class="qsum"><small>近 4 周</small>' +
          '<div class="qs-spark">' + qSpark + '</div>' +
          '<span>' + qWTrend + '</span></div>' +
      '</div>' +
      (withHours === false ? '' : quitHoursStrip(h));
  }

  function quitSumPanel(h) {
    return '<div class="panel"><h3>数据汇总</h3>' + quitSumCardsHtml(h, true, true) + '</div>';
  }

  function quitAchieve(h) {
    const perDay = Number(h.quitPerDay) || 0;
    const price = Number(h.quitPackPrice) || 0;
    const pack = Math.max(1, Number(h.quitPackSize) || 20);
    const start = parseD(quitStartDay(h));
    const today = parseD(todayStr());
    const spanDays = Math.max(1, Math.round((today - start) / 86400000) + 1);
    let actual = 0;
    cravingsOf(h.id).forEach(function (e) {
      if (e.k !== 's') return;
      if (parseD(tsDay(e.t)).getTime() >= start.getTime()) actual++;
    });
    const hasBase = perDay > 0 && price > 0;
    const baseline = spanDays * perDay;
    const savedSticks = hasBase ? Math.max(0, baseline - actual) : 0;
    const unit = price / pack;
    const savedMoney = hasBase ? savedSticks * unit : 0;
    const regainedMin = savedSticks * 11;
    const packs = (Array.isArray(LB.state.packs) ? LB.state.packs : []).filter(function (p) {
      return Number(p.at) * 1000 >= start.getTime();
    }).length;
    return {
      hasBase: hasBase, spanDays: spanDays, actual: actual, baseline: baseline,
      savedSticks: savedSticks, savedMoney: savedMoney, regainedMin: regainedMin,
      packs: packs, perDay: perDay, price: price, pack: pack
    };
  }

  function quitStatRange(h, start, days) {
    const s = start.getTime() / 1000;
    const e = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days).getTime() / 1000;
    let smoke = 0;
    cravingsOf(h.id).forEach(function (ev) {
      const t = Number(ev.t);
      if (ev.k === 's' && t >= s && t < e) smoke++;
    });
    let cost = 0, packs = 0;
    (Array.isArray(LB.state.packs) ? LB.state.packs : []).forEach(function (p) {
      const t = Number(p.at);
      if (t >= s && t < e) { cost += Number(p.price) || 0; packs++; }
    });
    return { smoke: smoke, cost: cost, packs: packs };
  }

  function quitCompare(h, dim) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let curStart, curDays, prevStart, prevDays, labelCur, labelPrev;
    if (dim === '今日') {
      /* v309：本期 = 今天 00:00 到现在（含今天，实时增长）；上期 = 昨天整天 00:00–24:00。
         今天是「还没过完的一天」，与完整一天对比时把这一点说清楚，免得读数误判。 */
      curStart = today; curDays = 1;
      prevStart = addDays(today, -1); prevDays = 1;
      labelCur = '今天'; labelPrev = '昨天';
    } else if (dim === '周') {
      const dow = (now.getDay() + 6) % 7;
      const monday = addDays(today, -dow);
      curStart = monday; curDays = dow + 1;
      prevStart = addDays(monday, -7); prevDays = curDays;
      labelCur = '本周'; labelPrev = '上周同期';
    } else if (dim === '季') {
      const qm = Math.floor(now.getMonth() / 3) * 3;
      const qFirst = new Date(now.getFullYear(), qm, 1);
      curStart = qFirst; curDays = Math.round((today - qFirst) / 86400000) + 1;
      const pq = new Date(now.getFullYear(), qm - 3, 1);
      prevStart = pq; prevDays = curDays;
      labelCur = '本季'; labelPrev = '上季同期';
    } else if (dim === '年') {
      const yFirst = new Date(now.getFullYear(), 0, 1);
      curStart = yFirst; curDays = Math.round((today - yFirst) / 86400000) + 1;
      const py = new Date(now.getFullYear() - 1, 0, 1);
      prevStart = py; prevDays = curDays;
      labelCur = '本年'; labelPrev = '去年同期';
    } else {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      curStart = first; curDays = now.getDate();
      const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevStart = pm; prevDays = curDays;
      labelCur = '本月'; labelPrev = '上月同期';
    }
    /* v309：上期一律截断到本期首日前一天，绝不许压进本期。
       起因：上期按「上期首日 + 相同天数」取，遇到上期本身更短就会越界——
       3/31 取上月同期会覆盖到 3/1~3/3，与本期的 3/1~3/3 重复计数，两边都虚高。 */
    const prevCap = Math.round((curStart - prevStart) / 86400000);
    if (isFinite(prevCap) && prevCap > 0) prevDays = Math.min(prevDays, prevCap);
    const cur = quitStatRange(h, curStart, curDays);
    const prev = quitStatRange(h, prevStart, prevDays);
    /* 今日档：本期是没过完的一天，两侧天数天然不等，徽标后补一句口径说明。 */
    const note = (dim === '今日') ? '今天算到现在' : '';
    return {
      cur: cur, prev: prev, labelCur: labelCur, labelPrev: labelPrev,
      days: curDays, prevDays: prevDays, note: note
    };
  }

  function quitCmpTag(cur, prev) {
    if (!cur && !prev) return '<i class="qcmp flat">无记录</i>';
    if (!prev) return '<i class="qcmp up">↑ 新增</i>';
    const pct = Math.round((cur - prev) / prev * 100);
    if (pct === 0) return '<i class="qcmp flat">持平</i>';
    return pct < 0
      ? '<i class="qcmp down">↓ ' + Math.abs(pct) + '%</i>'
      : '<i class="qcmp up">↑ ' + pct + '%</i>';
  }

  function quitPeriodPanel(h) {
    const dim = V.quitCompareDim;
    const r = quitCompare(h, dim);
    const DIMS = ['今日', '周', '月', '季', '年'];
    const tabs = DIMS.map(function (d) {
      return '<button type="button" class="qt-tab' + (d === dim ? ' on' : '') +
        '" data-act="quit-compare-dim" data-dim="' + d + '">' + d + '</button>';
    }).join('');
    return '<div class="panel">' +
      '<div class="qc-head">' +
        '<h3>周期对比</h3>' +
        '<div class="qt-tabs">' + tabs + '</div>' +
      '</div>' +
      '<div class="qcmp-grid">' +
        '<div class="qcmp-card">' +
          '<small>抽烟次数</small>' +
          '<b>' + r.cur.smoke + ' 支</b>' +
          '<div class="qcmp-row">' + quitCmpTag(r.cur.smoke, r.prev.smoke) +
            '<span class="muted-sm">' + r.labelPrev + ' ' + r.prev.smoke + ' 支' +
              (r.note ? ' · ' + r.note : '') + '</span></div>' +
        '</div>' +
        '<div class="qcmp-card">' +
          '<small>买烟消费</small>' +
          '<b>¥' + Math.round(r.cur.cost) + '</b>' +
          '<div class="qcmp-row">' + quitCmpTag(r.cur.cost, r.prev.cost) +
            '<span class="muted-sm">' + r.labelPrev + ' ¥' + Math.round(r.prev.cost) +
              (r.prev.packs ? ' · ' + r.prev.packs + ' 包' : '') +
              (r.note ? ' · ' + r.note : '') + '</span></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function quitAchievePanel(h) {
    const a = quitAchieve(h);
    let cards;
    if (a.hasBase) {
      const hrs = a.regainedMin / 60;
      const hrsText = hrs >= 100 ? '约 ' + Math.round(hrs) + ' 小时'
        : (hrs >= 1 ? '约 ' + hrs.toFixed(1) + ' 小时' : Math.round(a.regainedMin) + ' 分钟');
      cards =
        '<div class="qsum ach"><small>累计少吸</small><b>' + a.savedSticks + ' 支</b>' +
          '<span>照旧应 ' + a.baseline + ' 支 · 实抽 ' + a.actual + ' 支</span></div>' +
        '<div class="qsum ach"><small>累计省钱</small><b>¥' + Math.round(a.savedMoney) + '</b>' +
          '<span>按基线 ¥' + a.price + '/包 · ' + a.pack + ' 支</span></div>' +
        '<div class="qsum ach"><small>重获生命</small><b>' + hrsText + '</b>' +
          '<span>按每支 11 分钟估算</span></div>' +
        '<div class="qsum ach"><small>累计总量</small><b>' + a.actual + ' 支 · ' + a.packs + ' 包</b>' +
          '<span>戒烟 ' + a.spanDays + ' 天以来的全部记录</span></div>';
    } else {
      cards =
        '<div class="qsum ach" style="grid-column:1/-1;text-align:center">' +
          '<small>累计成就</small>' +
          '<b style="font-size:16px">先设定基线</b>' +
          '<span>填好「戒烟前每天几支 / 每包价格」，这里就能算出少吸多少、省了多少钱</span>' +
        '</div>';
    }
    return '<div class="panel">' +
      '<div class="qc-head">' +
        '<h3>累计成就</h3>' +
        '<button class="btn sm" data-act="quit-baseline">设定基线</button>' +
      '</div>' +
      '<div class="qsum-grid">' + cards + '</div>' +
      '<button class="qsum-fold' + (V.quitTlOpen ? ' open' : '') + '" data-act="quit-tl-toggle">' +
        '健康恢复时间线（WHO 口径 · ' + (V.quitTlOpen ? '展开' : '收起') + '）<i>▾</i></button>' +
      '<div class="qtl' + (V.quitTlOpen ? ' open' : '') + '">' + quitHealthTimeline(h) + '</div>' +
    '</div>';
  }

  function quitHealthTimeline(h) {
    const streak = quitStreak(h);
    return QUIT_HEALTH.map(function (x) {
      const done = streak >= x.day;
      let st;
      if (done) st = '已达成';
      else if (x.day <= 30) st = '还差 ' + (x.day - streak) + ' 天';
      else if (x.day < 365) st = '还差 ' + Math.round((x.day - streak) / 30) + ' 个月';
      else st = '还差 ' + (Math.round((x.day - streak) / 365 * 10) / 10) + ' 年';
      return '<div class="qtl-i ' + (done ? 'done' : 'todo') + '">' +
        '<div class="qtl-t">' + x.t + '</div><div class="qtl-dot"></div>' +
        '<div class="qtl-d">' + x.d + '</div>' +
        '<div class="qtl-st">' + st + '</div></div>';
    }).join('');
  }

  function quitBaselineModal() {
    const m = (LB.state.modules && LB.state.modules.quit) ? LB.state.modules.quit : moduleDefaults('quit');
    openModal(
      '<form class="modal-card" id="quit-base-form" novalidate>' +
        '<h3>戒烟前基线设定</h3>' +
        /* 说明单独成一块（浅底 + 下边距），和下面的输入字段分开，避免和第一个标签贴在一起 */
        '<p class="hint" style="margin:0 0 18px;padding:10px 12px;background:var(--surface-2);border-radius:9px;line-height:1.7">' +
          '填「开始戒烟之前」的抽烟情况，用来算累计少吸多少支、省了多少钱。累计从下面的「开始戒烟日期」一直算到今天。' +
        '</p>' +
        '<div class="form-grid">' +
          '<label class="field"><span>开始戒烟日期</span><input name="startDate" type="date" value="' + esc(m.startDate || '') + '"></label>' +
          '<label class="field"><span>戒烟前每天抽几支</span><input name="perDay" type="number" min="0" max="100" value="' + (Number(m.perDay) || '') + '" placeholder="例如 20"></label>' +
          '<label class="field"><span>每包价格（元）</span><input name="packPrice" type="number" min="0" step="0.5" value="' + (Number(m.packPrice) || '') + '" placeholder="例如 30"></label>' +
          '<label class="field"><span>每包几支</span><input name="packSize" type="number" min="1" max="50" value="' + (Number(m.packSize) || 20) + '"></label>' +
        '</div>' +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">保存基线</button>' +
        '</div>' +
      '</form>');
  }

  function saveQuitBaseline(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    if (!LB.state.modules) LB.state.modules = {};
    const prev = LB.state.modules.quit || moduleDefaults('quit');
    /* 开始戒烟日期：合法 YYYY-MM-DD 才写，空串表示未设（quitStartDay 会退回习惯创建日） */
    const s = get('startDate');
    prev.startDate = /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
    prev.perDay = clamp(Math.round(Number(get('perDay')) || 0), 0, 100);
    prev.packPrice = Math.max(0, Math.min(9999, Number(get('packPrice')) || 0));
    prev.packSize = clamp(Math.round(Number(get('packSize')) || 20), 1, 50);
    prev.updatedAt = new Date().toISOString();
    LB.state.modules.quit = prev;
    LB.state.modulesAt = Date.now();
    save();
    closeModal();
    render();
    notify('ok', '基线已保存');
  }

  function quitHoursStrip(h) {
    const bins = craveHours(h.id);
    let max = 0, total = 0;
    bins.forEach(function (n) { total += n; if (n > max) max = n; });
    const bars = bins.map(function (n, i) {
      const hp = max ? Math.max(n ? 8 : 3, Math.round(n / max * 100)) : 3;
      return '<i class="qs-bar' + (n === 0 ? ' zero' : (n === max ? ' on' : '')) +
        '" style="height:' + hp + '%" title="' + pad2(i) + ':00 · ' + n + ' 支"></i>';
    }).join('');
    let tip;
    if (!total) tip = '还没有记录，记几笔就能看出你栽在哪个时段';
    else if (total < 5) tip = '样本还少（' + total + ' 支），先攒几天';
    else tip = '最常见：' + pad2(bins.indexOf(max)) + ':00 前后 · ' + max + ' 支';
    return '<div class="qsum-hours">' +
      '<div class="qs-head"><small>时段分布</small><span>' + tip + '</span></div>' +
      '<div class="qs-bars">' + bars + '</div>' +
      '<div class="qs-axis"><span>0 点</span><span>6</span><span>12</span><span>18</span><span>23 点</span></div>' +
    '</div>';
  }

  function craveClearModal() {
    const h = quitHabit();
    if (!h) return;
    const map = {};
    craveList().forEach(function (e) {
      if (e.h !== h.id) return;
      const ds = tsDay(e.t);
      if (!map[ds]) map[ds] = { s: 0, r: 0 };
      if (e.k === 's') map[ds].s++; else map[ds].r++;
    });
    const days = Object.keys(map).sort().reverse();
    const rows = days.map(function (ds) {
      const b = map[ds];
      const parts = [];
      if (b.s) parts.push(b.s + ' 支');
      if (b.r) parts.push(b.r + ' 次忍');
      return '<div class="cc-row">' +
        '<b>' + ds.slice(5) + '</b>' +
        '<small>' + (parts.join(' · ') || '无记录') + '</small>' +
        '<button class="btn danger-red sm" data-act="crave-clear-day" data-ds="' + ds + '">清空</button>' +
      '</div>';
    }).join('');
    openModal('<div class="modal-card">' +
      '<h3>清空抽烟记录</h3>' +
      '<p class="muted-sm">按天清空。删的是这一天的全部记录（含「忍一次」），删完不可恢复。</p>' +
      '<div class="cc-list">' + (rows || '<div class="empty-box">还没有任何记录。</div>') + '</div>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">关闭</button></div>' +
    '</div>');
  }

  function packStatWindow(dim) {
    const now = new Date();
    const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start, label, range;
    if (dim === '季') {
      const qm = Math.floor(now.getMonth() / 3) * 3;
      start = new Date(now.getFullYear(), qm, 1);
      label = '本季';
      range = String(qm + 1) + ' 月 — ' + (now.getMonth() + 1) + ' 月';
    } else if (dim === '年') {
      start = new Date(now.getFullYear(), 0, 1);
      label = '本年';
      range = now.getFullYear() + ' 年';
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      label = '本月';
      range = (now.getMonth() + 1) + ' 月';
    }
    return { start: start, label: label, range: range, end: t0 };
  }

  function packStatOf(dim) {
    const w = packStatWindow(dim);
    const s = w.start.getTime() / 1000;
    const e = new Date(w.end.getFullYear(), w.end.getMonth(), w.end.getDate() + 1).getTime() / 1000;
    const list = (Array.isArray(LB.state.packs) ? LB.state.packs : []).filter(function (p) {
      const t = Number(p.at);
      return t >= s && t < e;
    });
    let cost = 0, priced = 0, sticks = 0;
    list.forEach(function (p) {
      const pr = Number(p.price) || 0;
      const sz = Math.max(1, Number(p.size) || 20);
      sticks += sz;
      if (pr > 0) { cost += pr; priced++; }
    });
    return {
      packs: list.length, cost: cost, priced: priced, sticks: sticks,
      avgPack: priced ? cost / priced : null,
      label: w.label, range: w.range
    };
  }

  function quitPackStatHtml(dim, compact) {
    const d = dim || V.quitPackStatDim;
    const r = packStatOf(d);
    const tabs = PACK_STAT_DIMS.map(function (x) {
      return '<button type="button" class="qt-tab' + (x === d ? ' on' : '') +
        '" data-act="pack-stat-dim" data-dim="' + x + '">' + x + '</button>';
    }).join('');
    /* 四格的副行都写「这一档是什么范围」，比重复主数字更有用。 */
    const cards =
      '<div class="qsum"><small>买烟包数</small><b>' + r.packs + ' 包</b>' +
        '<span>' + r.label + ' · ' + r.range + '</span></div>' +
      '<div class="qsum"><small>买烟花费</small><b>¥' + Math.round(r.cost) + '</b>' +
        '<span>' + (r.priced < r.packs ? r.priced + ' 包有价格 · ' + (r.packs - r.priced) + ' 包未填' : r.label + ' 累计支出') +
        '</span></div>' +
      '<div class="qsum"><small>平均每包</small><b>' + (r.avgPack === null ? '—' : '¥' + r.avgPack.toFixed(1)) + '</b>' +
        '<span>' + (r.avgPack === null ? '买烟时填价格就能算' : '按有价格的 ' + r.priced + ' 包算') + '</span></div>' +
      '<div class="qsum"><small>折合每支</small><b>' +
        (r.sticks && r.cost ? '¥' + (r.cost / r.sticks).toFixed(2) : '—') + '</b>' +
        '<span>' + (r.sticks && r.cost ? '共 ' + r.sticks + ' 支 · 按价格折算' : '还没有带价格的记录') + '</span></div>';
    /* 紧凑版（统计页）不生成「记一笔」——那里是看统计的地方，记一笔回戒烟页。
       只靠 CSS 隐藏是不够的：按钮还在 DOM 里，键盘 Tab 仍能聚焦到它。 */
    const head =
      '<div class="qc-head">' +
        '<h3><span>买烟记录' + (compact ? ' <span class="muted-sm">（' +
          (r.label === '本月' ? '按月统计' : r.label === '本季' ? '按季统计' : '按年统计') + '）</span>' : '') +
          '</span>' +
          (compact ? '' : '<button class="btn primary sm" data-act="pack-new">记一笔</button>') + '</h3>' +
        '<div class="qt-tabs">' + tabs + '</div>' +
      '</div>';
    return '<div class="pack-stat' + (compact ? ' compact' : '') + '">' +
      head + '<div class="qsum-grid">' + cards + '</div></div>';
  }

  function quitPacksPanel(h) {
    const spans = packSpans(h);
    const cur = currentSpan(h);
    const curId = cur && !cur.done ? String(cur.pack.id) : '';
    const now = Math.round(Date.now() / 1000);
    const all = spans.slice().reverse();
    const total = all.length;
    const shown = total <= PACK_FOLD ? total
      : (V.quitPackOpen ? Math.min(total, Math.max(PACK_FOLD, V.quitPackShown)) : PACK_FOLD);
    const rows = all.slice(0, shown).map(function (sp) {
      const p = sp.pack;
      const isCur = String(p.id) === curId;
      const stocking = !sp.done && sp.openAt > now;
      let st, stCn, meta;
      if (sp.done) {
        st = 'done'; stCn = '已抽完';
        meta = sp.size + '/' + sp.size + ' 支 · 抽了 ' + packSpanTextOf(sp);
      } else if (stocking) {
        st = 'stock'; stCn = '库存';
        meta = sp.size + ' 支 · 还没拆';
      } else {
        st = 'live'; stCn = '在抽';
        meta = sp.used + '/' + sp.size + ' 支 · 还剩 ' + (sp.size - sp.used) + ' 支';
      }
      return '<div class="qpack' + (isCur ? ' cur' : '') + '">' +
        '<div class="qpack-main">' +
          /* 不再挂「当前」小标签：状态标签里的「在抽」已经是这个意思，
             两个并排看着像两条不同的信息。靠 .qpack.cur 的边框做高亮就够了。 */
          '<b>' + esc(p.name || '未命名') +
            '<i class="qpack-st ' + st + '">' + stCn + '</i>' +
          '</b>' +
          '<small>' + tsDay(p.at).slice(5) + ' ' + tsHHMM(p.at) + ' 买' +
            ' · ' + (p.price ? '¥' + p.price : '未填价格') +
            ' · ' + meta + '</small>' +
        '</div>' +
        '<button class="icon-btn" data-act="pack-edit" data-id="' + esc(p.id) + '" title="编辑">✎</button>' +
        '<button class="icon-btn danger" data-act="pack-del" data-id="' + esc(p.id) + '" title="删除">🗑</button>' +
      '</div>';
    }).join('');
    const rest = total - shown;
    /* 折叠条：总数在左，动作在右。收起时写「只看最近 5 条」，
       展开时写「已显示 X / N」——都是事实陈述，不用「展开/收起」这种动词当主文案。 */
    const fold = total <= PACK_FOLD ? '' :
      '<button type="button" class="qpack-fold' + (V.quitPackOpen ? ' open' : '') + '"' +
        ' data-act="pack-fold" aria-expanded="' + (V.quitPackOpen ? 'true' : 'false') + '">' +
        '<span>共 ' + total + ' 条 · ' + (V.quitPackOpen ? '已显示 ' + shown + ' 条' : '只看最近 ' + PACK_FOLD + ' 条') + '</span>' +
        '<i>⌄</i>' +
      '</button>';
    const more = (V.quitPackOpen && rest > 0)
      ? '<button type="button" class="qpack-more" data-act="pack-more">再显示 ' +
          Math.min(PACK_PAGE, rest) + ' 条（还剩 ' + rest + ' 条）</button>'
      : '';
    return '<div class="panel"><h3>买烟明细</h3>' +
      fold +
      '<div class="qpack-list">' + (rows || '<div class="empty-box">还没有买烟记录，点右上角「记一笔」。</div>') + '</div>' +
      more + '</div>';
  }

  function packModal(pack) {
    const isNew = !pack;
    const p = pack || { name: '', price: '', size: 20, at: Math.round(Date.now() / 1000) };
    openModal('<form class="modal-card" id="pack-form" data-id="' + esc(p.id || '') + '">' +
      '<h3>' + (isNew ? '记一笔买烟' : '编辑买烟记录') + '</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>买烟日期</span><input type="date" name="date" value="' + tsDay(p.at) + '"></label>' +
        '<label class="field"><span>时间</span><input type="time" name="time" value="' + tsHHMM(p.at) + '"></label>' +
        '<label class="field"><span>烟的名称</span><input name="name" maxlength="20" value="' + esc(p.name || '') + '" placeholder="例如：黄鹤楼"></label>' +
        '<label class="field"><span>价格（元）</span><input name="price" type="number" min="0" step="0.5" value="' + (Number(p.price) || '') + '" placeholder="例如 25"></label>' +
        '<label class="field"><span>一包几支（可选）</span><input name="size" type="number" min="1" max="50" value="' + (Number(p.size) || 20) + '"></label>' +
      '</div>' +
      '<p class="hint">时间用来分清同一天买的两包。这包从什么时候开始算，要等上一包抽完——没抽完就先算库存。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  function savePackForm(form) {
    const id = form.dataset.id || '';
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const date = get('date');
    const time = get('time');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { notify('warn', '请选一个买烟日期'); return; }
    if (!/^\d{2}:\d{2}$/.test(time)) { notify('warn', '请填一个买烟时间'); return; }
    /* 日期只到天，同一天买两包会撞成同一个时刻；加上时分才分得清先后 */
    const at = Math.round(parseD(date).getTime() / 1000) +
      (Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))) * 60;
    const name = get('name');
    const price = Math.max(0, Math.min(99999, Number(get('price')) || 0));
    const size = clamp(parseInt(get('size'), 10) || 20, 1, 50);
    if (!Array.isArray(LB.state.packs)) LB.state.packs = [];
    if (id) {
      const p = LB.state.packs.find(function (x) { return x.id === id; });
      if (p) {
        /* 支数一改，「末支是哪一支」就变了，旧的抽完确认作废 */
        if (Number(p.size) !== size) p.cf = 0;
        p.at = at; p.name = name; p.price = price; p.size = size;
      }
    } else {
      LB.state.packs.push({ id: uid(), at: at, name: name, price: price, size: size });
    }
    /* at 主键 + id 次键：同一分钟买两包时，两端算出来的顺序必须一致 */
    LB.state.packs.sort(function (a, b) {
      return (Number(a.at) - Number(b.at)) || String(a.id).localeCompare(String(b.id));
    });
    save();
    render();
    closeModal();
    notify('ok', '买烟记录已保存');
  }

  function backfillModal(ds) {
    const h = quitHabit();
    if (!h) return;
    const left = backfillLeft(h, ds);
    if (left <= 0) { notify('warn', '昨天没有可补的余量'); return; }
    const have = cravingsOf(h.id).filter(function (e) { return tsDay(e.t) === ds; }).length;
    openModal('<form class="modal-card" id="backfill-form" data-ds="' + ds + '">' +
      '<h3>补记 ' + ds.slice(5) + '</h3>' +
      '<p class="muted-sm">这包在昨天结束时还剩 <b>' + left + '</b> 支，最多补 ' + left + ' 支。' +
        (have ? '当天已经记了 ' + have + ' 条。' : '当天还没有任何记录。') + '</p>' +
      '<div class="form-grid">' +
        '<label class="field"><span>抽了几支</span>' +
          '<input type="number" name="smoke" min="0" max="' + left + '" value="0"></label>' +
        '<label class="field"><span>忍了几次</span>' +
          '<input type="number" name="resist" min="0" max="60" value="0"></label>' +
      '</div>' +
      '<p class="hint">时间是按当天 06:00 起每 30 分钟一支补的，只影响「那天抽了几支」。' +
      '首末两支的真实时间，用卡面上的「改时间」确认。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">补记</button></div>' +
    '</form>');
  }

  function saveBackfillForm(form) {
    const ds = form.dataset.ds || '';
    const h = quitHabit();
    if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(ds)) return;
    /* 只补昨天。挡住改 data-ds 的越界调用 */
    if (ds !== fmt(addDays(new Date(), -1))) { notify('warn', '只能补昨天'); return; }
    const left = backfillLeft(h, ds);
    const rawSmoke = parseInt((form.querySelector('[name="smoke"]') || {}).value, 10) || 0;
    const resistN = clamp(parseInt((form.querySelector('[name="resist"]') || {}).value, 10) || 0, 0, 60);
    if (rawSmoke < 0) { notify('warn', '支数不能是负数'); return; }
    if (rawSmoke > left) { notify('warn', '这天最多补 ' + left + ' 支'); return; }
    if (!rawSmoke && !resistN) { notify('warn', '两个都填 0，没有要补的'); return; }
    const times = backfillSlots(h, ds, rawSmoke + resistN);
    if (!Array.isArray(LB.state.cravings)) LB.state.cravings = [];
    for (let i = 0; i < rawSmoke; i++) {
      LB.state.cravings.push({ id: uid(), t: times[i], k: 's', h: h.id, g: '', s: 0 });
    }
    for (let i = 0; i < resistN; i++) {
      LB.state.cravings.push({ id: uid(), t: times[rawSmoke + i], k: 'r', h: h.id, g: '', s: 0 });
    }
    /* 槽位是散着给的，整体排一遍，区间算法要拿有序列 */
    LB.state.cravings.sort(function (a, b) { return Number(a.t) - Number(b.t); });
    save();
    render();
    closeModal();
    const parts = [];
    if (rawSmoke) parts.push(rawSmoke + ' 支');
    if (resistN) parts.push(resistN + ' 次忍');
    notify('ok', '已补记 ' + parts.join(' · '));
  }

  function packCfModal(pack, sp) {
    openModal('<form class="modal-card" id="pack-cf-form" data-id="' + esc(pack.id) + '">' +
      '<h3>这包是什么时候抽完的</h3>' +
      '<p class="muted-sm">只影响「抽了多久」这个数字，不改打卡记录，也不改动支数。</p>' +
      '<label class="field"><span>抽完时间</span>' +
        '<input type="datetime-local" name="dt" value="' +
          dtLocalVal(sp.cf || sp.closeAt) + '"></label>' +
      '<p class="hint">默认是最后一条记录的时刻。如果当时是补记的，这里填真实抽完的时间。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  function savePackCfForm(form) {
    const id = form.dataset.id || '';
    const el = form.querySelector('[name="dt"]');
    const v = el ? el.value : '';
    const d = v ? new Date(v) : null;
    if (!d || isNaN(d.getTime())) { notify('warn', '请选一个抽完时间'); return; }
    const pack = (LB.state.packs || []).find(function (x) { return x.id === id; });
    if (!pack) return;
    pack.cf = Math.round(d.getTime() / 1000);
    save();
    render();
    closeModal();
    notify('ok', '已记下抽完时间');
  }

  function dayTipQuitHtml(h, ds) {
    const dt = parseD(ds);
    const start = quitStartDay(h);
    const evs = dayCravings(h.id, ds);
    const ns = evs.filter(function (e) { return e.k === 's'; }).length;
    const nr = evs.length - ns;
    const packs = (Array.isArray(LB.state.packs) ? LB.state.packs : [])
      .filter(function (p) { return p && tsDay(p.at) === ds; })
      .sort(function (a, b) { return Number(a.at) - Number(b.at); });
    let badge = '', rows = [], times = '';

    if (ds > todayStr()) {
      badge = '<em class="wait">还没到</em>';
      rows.push(['说明', '这一天还没到']);
    } else if (ds < start) {
      /* 起点之前不该有记录；有的话也不认，避免把上一轮的数算进这一轮 */
      badge = '<em class="wait">还没开始</em>';
      rows.push(['说明', '这天还没开始戒烟']);
    } else if (!ns && !nr && !packs.length) {
      /* 「没记」和「没抽」是两件事，别写成 0 支 */
      badge = '<em class="wait">没记录</em>';
      rows.push(['记录', '这天没有记录']);
    } else {
      badge = ns > 0 ? '<em>抽了 ' + ns + ' 支</em>' : '<em class="ok">忍住了</em>';
      rows.push(['抽烟', ns + ' 支', ns > 0 ? 'bad' : '']);
      rows.push(['忍住', nr + ' 次', nr > 0 ? 'good' : '']);
      if (packs.length) {
        const p0 = packs[0];
        rows.push(['买烟', String(p0.name || '') + ' · ' + (Number(p0.size) || 20) + ' 支 · ¥' +
          Number(p0.price || 0), '']);
        const chips = [tsHHMM(p0.at) + ' 买'];
        for (let i = 1; i < packs.length; i++) {
          chips.push('另一笔 ¥' + Number(packs[i].price || 0) + ' · ' + tsHHMM(packs[i].at));
        }
        times = '<div class="dt-times">' + chips.map(function (t) {
          return '<i>' + t + '</i>';
        }).join('') + '</div>';
      } else {
        rows.push(['买烟', '无', '']);
      }
    }

    const head = '<div class="dt-h"><b>' + ds.slice(5) + '</b><span>' +
      (ds === todayStr() ? '今天 · ' : '') + DT_WD[dt.getDay()] + '</span>' + badge + '</div>';
    /* 买烟那行和上面两项之间加一条细线，三段信息别糊在一起 */
    const body = rows.map(function (r, i) {
      const sep = (i === 2 && r[0] === '买烟') ? '<div class="dt-sep"></div>' : '';
      return sep + '<div class="dt-r"><span>' + esc(r[0]) + '</span><b class="' + (r[2] || '') + '">' +
        esc(r[1]) + '</b></div>';
    }).join('') + times;
    return head + body;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.quit = {
    init: init,
    isQuit: isQuit,
    quitRange: quitRange,
    craveHours: craveHours,
    craveTriggers: craveTriggers,
    spanOf: spanOf,
    currentPack: currentPack,
    packUsed: packUsed,
    backfillSlots: backfillSlots,
    packSpan: packSpan,
    craveTagModal: craveTagModal,
    quitPanelBody: quitPanelBody,
    quitHabit: quitHabit,
    quitPageHead: quitPageHead,
    viewQuit: viewQuit,
    quitCalPanel: quitCalPanel,
    quitTrendPanel: quitTrendPanel,
    quitTrendSvg: quitTrendSvg,
    quitDailySmoke: quitDailySmoke,
    quitStartAvg: quitStartAvg,
    quitNowAvg: quitNowAvg,
    quitWeekAvgs: quitWeekAvgs,
    quitSumCardsHtml: quitSumCardsHtml,
    quitSumPanel: quitSumPanel,
    quitAchieve: quitAchieve,
    quitStatRange: quitStatRange,
    quitCompare: quitCompare,
    quitCmpTag: quitCmpTag,
    quitPeriodPanel: quitPeriodPanel,
    quitAchievePanel: quitAchievePanel,
    quitHealthTimeline: quitHealthTimeline,
    quitBaselineModal: quitBaselineModal,
    saveQuitBaseline: saveQuitBaseline,
    quitHoursStrip: quitHoursStrip,
    craveClearModal: craveClearModal,
    packStatWindow: packStatWindow,
    packStatOf: packStatOf,
    quitPackStatHtml: quitPackStatHtml,
    quitPacksPanel: quitPacksPanel,
    packModal: packModal,
    savePackForm: savePackForm,
    backfillModal: backfillModal,
    saveBackfillForm: saveBackfillForm,
    packCfModal: packCfModal,
    savePackCfForm: savePackCfForm,
    dayTipQuitHtml: dayTipQuitHtml,
  };
})(window);
