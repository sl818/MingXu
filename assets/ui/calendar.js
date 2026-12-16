/* 明序 · L4 业务域：日历 / 周视图 / 倒数日
   阶段 3 批 3（v322）自 index.html 8473–9170 与 CD_REMIND(8731–8732) 逐函数搬出。
   16 个函数 + 1 个常量（CD_REMIND）；函数体逐字节未改，仅两类授权改写：
     1) state → LB.state（5 个函数 / 13 处；唯一可写通道）
     2) 4 个视图 let → V.xxx（9 处；getter 动态读，禁止 init 快照）
   依赖：L0 assets/tools.js 直取 8 个（pad2 fmt parseD addDays todayStr clamp esc uid）
         + 宿主注入 28 个函数 + 8 个常量 + 4 个 getter = 40 个键。
   5 行 domain 包装（8500/8502/8507/8605/8626）留在 index.html；本文件内无 LB.domain 直接转发，
   它们以注入函数的形态被调用（weekStartOf / hhmmMin / taskHitsDay / cdDiff / cdProgress）。
   未 init 就调用立刻抛错，不静默降级——与 core.js「LB.bind 未调用」同一形态。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { pad2, fmt, parseD, addDays, todayStr, clamp, esc, uid } = w.LB.tools;

  /* 宿主注入的函数：init 前调用抛明确错误，不许变成 undefined 后静默算错 */
  function notReady(name) {
    return function () { throw new Error('LB.ui.calendar.init 未调用：' + name + ' 尚未注入'); };
  }

  const FN_KEYS = ['isModuleOn', 'taskHitsDay', 'hhmmMin', 'medScheduledFor', 'doseAt', 'assessmentHabits', 'countOf', 'cdDiff', 'cdColorOk', 'cdCatOf', 'cdCatName', 'cdProgress', 'icon', 'openModal', 'switchRowHtml', 'notify', 'normalizeCountdowns', 'save', 'render', 'closeModal', 'weekStartOf', 'dayDebts', 'moneyFmt', 'monthOverview', 'weightRecords', 'dayStats', 'hasRecords', 'dayTasks'];
  const CONST_KEYS = ['CD_CAT', 'CD_CAT_COLOR', 'CD_PALETTE', 'WK_HOUR_H', 'WK_KIND_CN', 'WEEK_CN', 'MONTH_CN', 'MOOD_MAP'];
  const LIVE_KEYS = ['calMonth', 'calMode', 'calWeek', 'selectedDate'];

  let isModuleOn = notReady('isModuleOn');
  let taskHitsDay = notReady('taskHitsDay');
  let hhmmMin = notReady('hhmmMin');
  let medScheduledFor = notReady('medScheduledFor');
  let doseAt = notReady('doseAt');
  let assessmentHabits = notReady('assessmentHabits');
  let countOf = notReady('countOf');
  let cdDiff = notReady('cdDiff');
  let cdColorOk = notReady('cdColorOk');
  let cdCatOf = notReady('cdCatOf');
  let cdCatName = notReady('cdCatName');
  let cdProgress = notReady('cdProgress');
  let icon = notReady('icon');
  let openModal = notReady('openModal');
  let switchRowHtml = notReady('switchRowHtml');
  let notify = notReady('notify');
  let normalizeCountdowns = notReady('normalizeCountdowns');
  let save = notReady('save');
  let render = notReady('render');
  let closeModal = notReady('closeModal');
  let weekStartOf = notReady('weekStartOf');
  let dayDebts = notReady('dayDebts');
  let moneyFmt = notReady('moneyFmt');
  let monthOverview = notReady('monthOverview');
  let weightRecords = notReady('weightRecords');
  let dayStats = notReady('dayStats');
  let hasRecords = notReady('hasRecords');
  let dayTasks = notReady('dayTasks');

  let CD_CAT;
  let CD_CAT_COLOR;
  let CD_PALETTE;
  let WK_HOUR_H;
  let WK_KIND_CN;
  let WEEK_CN;
  let MONTH_CN;
  let MOOD_MAP;

  /* 4 个视图 let（index.html:1647/1653/1673/1674）走 getter：
     init 直接赋值只取一次快照，之后 ACTIONS 改了值这里读到的还是旧的——
     切月/切周不生效、不报错，比崩溃难查一个量级。 */
  const V = {
    get calMonth() { throw new Error('LB.ui.calendar.init 未调用：calMonth 尚未注入'); },
    get calMode() { throw new Error('LB.ui.calendar.init 未调用：calMode 尚未注入'); },
    get calWeek() { throw new Error('LB.ui.calendar.init 未调用：calWeek 尚未注入'); },
    get selectedDate() { throw new Error('LB.ui.calendar.init 未调用：selectedDate 尚未注入'); }
  };

  function init(host) {
    if (!host) throw new Error('LB.ui.calendar.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.calendar.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] === undefined) {
        throw new Error('LB.ui.calendar.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.calendar.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      Object.defineProperty(V, k, { get: d.get, configurable: true, enumerable: true });
    }
    isModuleOn = host.isModuleOn;
    taskHitsDay = host.taskHitsDay;
    hhmmMin = host.hhmmMin;
    medScheduledFor = host.medScheduledFor;
    doseAt = host.doseAt;
    assessmentHabits = host.assessmentHabits;
    countOf = host.countOf;
    cdDiff = host.cdDiff;
    cdColorOk = host.cdColorOk;
    cdCatOf = host.cdCatOf;
    cdCatName = host.cdCatName;
    cdProgress = host.cdProgress;
    icon = host.icon;
    openModal = host.openModal;
    switchRowHtml = host.switchRowHtml;
    notify = host.notify;
    normalizeCountdowns = host.normalizeCountdowns;
    save = host.save;
    render = host.render;
    closeModal = host.closeModal;
    weekStartOf = host.weekStartOf;
    dayDebts = host.dayDebts;
    moneyFmt = host.moneyFmt;
    monthOverview = host.monthOverview;
    weightRecords = host.weightRecords;
    dayStats = host.dayStats;
    hasRecords = host.hasRecords;
    dayTasks = host.dayTasks;
    CD_CAT = host.CD_CAT;
    CD_CAT_COLOR = host.CD_CAT_COLOR;
    CD_PALETTE = host.CD_PALETTE;
    WK_HOUR_H = host.WK_HOUR_H;
    WK_KIND_CN = host.WK_KIND_CN;
    WEEK_CN = host.WEEK_CN;
    MONTH_CN = host.MONTH_CN;
    MOOD_MAP = host.MOOD_MAP;
  }

  /* ===== 以下为 index.html 8473–9170 逐函数搬出的实现（函数体逐字节未改） ===== */

  /* index.html:8473–8476 */
  function calTaskTitle(v) {
    const txt = String(v || '').trim();
    return txt.length > 8 ? txt.slice(0, 8) + '…' : txt;
  }

  /* index.html:8483–8491 */
  function dayCountdowns(ds) {
    if (!isModuleOn('countdown')) return [];
    const out = [];
    LB.alive.countdowns().forEach(function (c) {
      if (!c) return;
      if (cdCycle(c).target === ds) out.push(c);
    });
    return out;
  }

  /* index.html:8510–8590 */
  function weekDayBlocks(ds) {
    const blocks = [];
    const allday = [];

    /* 待办：填了开始时间才画时间块，否则进「全天」行 */
    LB.alive.tasks().forEach(t => {
      if (!taskHitsDay(t, ds)) return;
      const st = String(t.startTime || '');
      const title = String(t.title || '待办');
      if (hhmmMin(st) < 0) {
        allday.push({ kind: 'task', title: title, items: [t] });
        return;
      }
      const dur = (Number(t.duration) >= 15 && Number(t.duration) <= 720) ? Number(t.duration) : 30;
      blocks.push({ startMin: hhmmMin(st), durMin: dur, kind: 'task', title: title, done: false });
    });

    /* 用药：每个服药时刻 15 分钟（和日历订阅的约定一致） */
    medScheduledFor(ds).forEach(it => {
      blocks.push({
        startMin: hhmmMin(it.slot), durMin: 15, kind: 'med',
        title: String(it.med.name || '药'), done: !!doseAt(ds, it.med.id, it.slot)
      });
    });

    /* 习惯：跳过用药占位卡；按通知频率决定这天要不要出现。
       v170 起用 assessmentHabits —— 四个模块也要在日历里能按天回看 */
    assessmentHabits(ds).forEach(h => {
      if (h.med) return;
      const st = String(h.suggestTime || '');
      if (hhmmMin(st) < 0) return;
      const freq = ['daily', 'weekly', 'monthly'].indexOf(h.notifyFreq) >= 0 ? h.notifyFreq : 'daily';
      const d = parseD(ds);
      if (freq === 'weekly' && d.getDay() !== clamp(Number(h.notifyWeekday) || 1, 0, 6)) return;
      if (freq === 'monthly') {
        const md = clamp(Number(h.notifyMonthday) || 1, 1, 31);
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        if (d.getDate() !== Math.min(md, last)) return;
      }
      blocks.push({
        startMin: hhmmMin(st), durMin: 30, kind: 'habit',
        title: String(h.name || '习惯'), done: countOf(ds, h.id) > 0
      });
    });

    /* 同一时刻 + 同一类型合并成一块：08:00 十一个药 → 「用药 ×11」 */
    const merged = {};
    blocks.forEach(b => {
      const key = b.startMin + '|' + b.kind;
      if (!merged[key]) {
        merged[key] = { startMin: b.startMin, durMin: b.durMin, kind: b.kind,
                        titles: [], count: 0, finished: 0 };
      }
      merged[key].titles.push(b.title);
      merged[key].count++;
      if (b.done) merged[key].finished++;
      if (b.durMin > merged[key].durMin) merged[key].durMin = b.durMin;
    });

    const list = Object.keys(merged).map(k => merged[k])
      .sort((a, b) => a.startMin - b.startMin || a.kind.localeCompare(b.kind));

    /* 碰撞就往下挪：块是绝对定位的，两个同起点的块叠在一起会互相遮住 */
    const placed = [];
    list.forEach(b => {
      let top = (b.startMin / 60) * WK_HOUR_H;
      const h = Math.max(18, (b.durMin / 60) * WK_HOUR_H);
      let guard = 0;
      while (guard < 60) {
        const hit = placed.find(p => top < p.bottom && top + h > p.top);
        if (!hit) break;
        top = hit.bottom + 1;
        guard++;
      }
      placed.push({ top: top, bottom: top + h });
      b.top = Math.round(top);
      b.height = Math.round(h);
    });

    return { blocks: list, allday: allday };
  }

  /* index.html:8594–8599 */
  function calTabsHtml() {
    return '<div class="cal-tabs">' +
      '<button class="cal-tab' + (V.calMode === 'month' ? ' active' : '') + '" data-act="cal-mode" data-mode="month">月</button>' +
      '<button class="cal-tab' + (V.calMode === 'week' ? ' active' : '') + '" data-act="cal-mode" data-mode="week">周</button>' +
    '</div>';
  }

  /* index.html:8609–8623 */
  function cdCycle(c) {
    const date = String(c.date || '');
    if (c.repeat !== 'yearly') return { target: date, days: cdDiff(date), nth: 0 };
    const base = parseD(date);
    if (!base || isNaN(base.getTime())) return { target: date, days: 0, nth: 0 };
    const today = todayStr();
    const at = function (y) {
      const dim = new Date(y, base.getMonth() + 1, 0).getDate();
      return fmt(new Date(y, base.getMonth(), Math.min(base.getDate(), dim)));
    };
    const year = parseD(today).getFullYear();
    let t = at(year);
    if (t < today) t = at(year + 1);
    return { target: t, days: cdDiff(t), nth: parseD(t).getFullYear() - base.getFullYear() + 1 };
  }

  /* index.html:8627–8631 */
  function cdWhenCn(target) {
    const d = parseD(target);
    if (!d || isNaN(d.getTime())) return String(target || '');
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · 周' + WEEK_CN[d.getDay()];
  }

  /* index.html:8632–8634 */
  function cdColorOf(c) {
    return cdColorOk(c.color) || CD_CAT_COLOR[cdCatOf(c.cat)] || CD_CAT_COLOR.other;
  }

  /* index.html:8638–8674 */
  function cdCard(c) {
    const cy = cdCycle(c);
    const neg = cy.days < 0;
    const today = cy.days === 0;
    const lead = today
      ? '<b>' + esc(c.title) + '</b>'
      : '距离 <b>' + esc(c.title) + '</b><span class="cd-flag">' + (neg ? '已经过去' : '还有') + '</span>';
    const tags = [];
    if (c.on === false) tags.push('<s>提醒已暂停</s>');
    else if (neg) tags.push('提醒已结束');
    if (c.repeat === 'yearly') tags.push('每年第 ' + cy.nth + ' 次');
    if (!neg && c.on !== false) tags.push(c.time + ' 提醒');
    const p = (neg || today) ? -1 : cdProgress(c, cy);
    return '<article class="cd-card cat-' + cdCatOf(c.cat) + (neg ? ' past' : '') +
        (c.pin ? ' is-pin' : '') + '" style="--cd:' + cdColorOf(c) + '" data-id="' + esc(c.id) + '">' +
      '<div class="cd-card-top"><span class="cd-cat">' + cdCatName(c.cat) + '</span></div>' +
      '<p class="cd-lead">' + lead + '</p>' +
      (today
        ? '<div class="cd-big today"><b>今天</b></div>'
        : '<div class="cd-big"><b>' + Math.abs(cy.days) + '</b><i>天</i></div>') +
      '<p class="cd-when">' + esc(cdWhenCn(cy.target)) + '</p>' +
      (c.note ? '<p class="cd-note">' + esc(c.note) + '</p>' : '') +
      (p < 0 ? '' : '<div class="cd-bar" title="从起始日到目标日已走 ' + Math.round(p * 100) + '%">' +
        '<i style="width:' + Math.max(2, Math.round(p * 100)) + '%"></i></div>') +
      '<div class="cd-card-foot">' +
        '<span class="cd-foot-tag">' + tags.join(' · ') + '</span>' +
        '<button type="button" class="icon-btn' + (c.pin ? ' on' : '') + '" data-act="cd-pin" data-id="' + esc(c.id) +
          '" title="' + (c.pin ? '取消置顶' : '置顶') + '">' + icon('pin') + '</button>' +
        '<button type="button" class="icon-btn" data-act="cd-toggle" data-id="' + esc(c.id) +
          '" title="' + (c.on ? '暂停提醒' : '开启提醒') + '">' + icon(c.on ? 'pause' : 'play') + '</button>' +
        '<button type="button" class="icon-btn" data-act="cd-edit" data-id="' + esc(c.id) +
          '" title="编辑">' + icon('pen') + '</button>' +
        '<button type="button" class="icon-btn danger" data-act="cd-del" data-id="' + esc(c.id) +
          '" title="删除">' + icon('trash') + '</button>' +
      '</div>' +
    '</article>';
  }

  /* index.html:8676–8680 */
  function cdSection(title, n, list) {
    if (!list.length) return '';
    return '<div class="cd-sec"><div class="cd-sec-t">' + title + ' <b>' + n + '</b></div>' +
      '<div class="cd-grid">' + list.map(cdCard).join('') + '</div></div>';
  }

  /* index.html:8684–8729 */
  function viewCountdown() {
    const list = LB.alive.countdowns();
    const items = list.map(function (c) { const cy = cdCycle(c); return { c: c, n: cy.days }; });
    const today = items.filter(function (x) { return x.n === 0; })
      .sort(function (a, b) {
        return (b.c.pin ? 1 : 0) - (a.c.pin ? 1 : 0) || String(a.c.title).localeCompare(b.c.title);
      });
    const future = items.filter(function (x) { return x.n > 0; })
      .sort(function (a, b) { return (b.c.pin ? 1 : 0) - (a.c.pin ? 1 : 0) || a.n - b.n; });
    const past = items.filter(function (x) { return x.n < 0; }).sort(function (a, b) { return b.n - a.n; });
    const pinCount = list.filter(function (c) { return c.pin && cdCycle(c).days >= 0; }).length;

    const next = future[0];
    const nextHtml = next
      ? '<b>' + next.n + '<i>天</i></b><span>' + esc(next.c.title) + ' · ' +
        (parseD(next.c.date).getMonth() + 1) + ' 月 ' + parseD(next.c.date).getDate() + ' 日</span>'
      : '<b>—</b><span>还没有未来的日子</span>';

    let body = '';
    if (items.length) {
      body = cdSection('今天', today.length, today.map(function (x) { return x.c; })) +
        cdSection('未来', future.length, future.map(function (x) { return x.c; })) +
        cdSection('已过去', past.length, past.map(function (x) { return x.c; }));
    } else {
      body = '<div class="panel" style="margin-top:14px"><div class="empty-box">' +
        '还没有倒数日。<br>设一个日子，它替你数着。<br><br>' +
        '<button class="btn new" data-act="cd-new">＋ 新增倒数日</button></div></div>';
    }

    return '' +
      '<div class="page-head">' +
        '<div><h2>倒数日</h2><p>重要的日子记在这里，它替你数着。今天到期的会进今日提醒，也可以在功能模块里整块关掉。</p></div>' +
        '<div class="page-acts"><button class="btn new" data-act="cd-new">＋ 新增倒数日</button></div>' +
      '</div>' +
      '<div class="stat-grid">' +
        '<div class="stat-card"><small>最近的一个</small>' + nextHtml + '</div>' +
        '<div class="stat-card"><small>今天</small><b>' + today.length + '<i>个</i></b><span>' +
          (today.length ? esc(today[0].c.title) : '今天没有日子') + '</span></div>' +
        '<div class="stat-card"><small>未来</small><b>' + future.length + '<i>个</i></b><span>置顶 ' +
          pinCount + ' 个排在最前</span></div>' +
        '<div class="stat-card"><small>已过去</small><b>' + past.length + '<i>个</i></b><span>' +
          (past.length ? '最近一次 ' + (-past[0].n) + ' 天前' : '还没有过去的日子') + '</span></div>' +
      '</div>' +
      body +
      '<p class="hint">置顶的日子排在所在分组最前，左侧一道蓝条。暂停提醒只是不发通知，天数照常数。</p>';
  }

  /* index.html:8731–8732 */
  /* 提醒档位：0 就是当天。默认「当天 + 提前 3 天 + 提前 1 天」，够用又不吵。 */
  const CD_REMIND = [0, 1, 3, 7, 30];

  /* index.html:8734–8819 */
  function countdownModal(c) {
    const isNew = !c;
    const cur = c || {
      title: '', date: fmt(new Date(Date.now() + 30 * 86400000)), cat: 'anniv', color: '',
      repeat: '', pin: false, note: '', time: '09:00', remindDays: [3, 1, 0], on: true
    };
    const chips = CD_REMIND.map(function (d) {
      const on = (cur.remindDays || []).indexOf(d) >= 0;
      return '<button type="button" class="cd-rd' + (on ? ' on' : '') + '" data-act="cd-rd"' +
        ' data-d="' + d + '">' + (d === 0 ? '当天' : '提前 ' + d + ' 天') + '</button>';
    }).join('');
    /* v313：分类 / 每条配色 / 每年重复 / 置顶。
       颜色是「6 个预设 + 第 7 个自定义」，自定义那格就是习惯表单用的原生 input[type=color]，
       只是做成圆形色块（点开仍是系统取色器）。 */
    const curColor = cdColorOf({ color: cur.color, cat: cur.cat });
    const catChips = CD_CAT.map(function (x) {
      return '<button type="button" class="cd-rd' + (cdCatOf(cur.cat) === x.k ? ' on' : '') +
        '" data-act="cd-cat" data-k="' + x.k + '">' + x.n + '</button>';
    }).join('');
    const repChips = [['', '一次性'], ['yearly', '每年重复']].map(function (r) {
      const on = (cur.repeat === 'yearly') === (r[0] === 'yearly');
      return '<button type="button" class="cd-rd' + (on ? ' on' : '') +
        '" data-act="cd-rep" data-v="' + r[0] + '">' + r[1] + '</button>';
    }).join('');
    const swatches = CD_PALETTE.map(function (col) {
      return '<button type="button" class="cd-sw' + (col === curColor ? ' on' : '') +
        '" data-act="cd-swatch" data-color="' + col + '" style="--sw:' + col + '" title="' + col + '"></button>';
    }).join('');
    /* v242：通知三件套（总开关 / 渠道 / 备注）——与 habit/task/med/debt 同构。
       未配置过渠道时默认勾企微+浏览器（与债务弹窗同口径）；
       渠道勾选是原生 checkbox（债务模式，保存时读取，不走 schedDraft 委托）。 */
    const cdChan = (cur.notifyPlan && Array.isArray(cur.notifyPlan.channels)) ? cur.notifyPlan.channels : [];
    const cdChanHtml = [['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],
      ['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']].map(function (c) {
      return '<label><input type="checkbox" data-channel="' + c[0] + '"' +
        (cdChan.length ? (cdChan.indexOf(c[0]) >= 0 ? ' checked' : '')
                          : (c[0] === 'wecom' || c[0] === 'browser' ? ' checked' : '')) + '> ' + c[1] + '</label>';
    }).join('');
    openModal('<form class="modal-card" id="cd-form" data-id="' + esc(isNew ? '' : c.id) + '">' +
      '<h3>' + (isNew ? '新增倒数日' : '编辑倒数日') + '</h3>' +
      '<label class="field"><span>名字</span>' +
        '<input type="text" name="title" maxlength="40" value="' + esc(cur.title) + '" placeholder="比如：考研、爸爸生日"></label>' +
      '<label class="field"><span>那一天</span>' +
        '<input type="date" name="date" value="' + esc(cur.date) + '"></label>' +
      '<div class="cd-inline"><span class="cd-remind-label">分类</span>' +
        '<div class="cd-rd-wrap" data-row="cat">' + catChips + '</div></div>' +
      '<div class="cd-inline"><span class="cd-remind-label">重复</span>' +
        '<div class="cd-rd-wrap" data-row="rep">' + repChips + '</div></div>' +
      '<div class="cd-inline"><span class="cd-remind-label">颜色</span>' +
        '<div class="cd-colors">' + swatches +
          '<label class="cd-sw custom" title="自定义颜色">' +
            '<input type="color" name="color" value="' + esc(curColor) + '"></label>' +
        '</div></div>' +
      '<p class="hint" style="margin:0 0 10px">分类只影响标签与默认配色；每年重复只取「月 / 日」，2 月 29 日按 2 月 28 日算。</p>' +
      '<div class="switch-row"><div><b>置顶</b><small>排在这一组的最前面，左侧一道蓝条</small></div>' +
        '<div class="sw' + (cur.pin ? ' on' : '') + '" data-role="pin-switch" role="switch" aria-checked="' +
        (cur.pin ? 'true' : 'false') + '" tabindex="0"></div></div>' +
      '<label class="field"><span>备注（会跟着通知一起发出去，可不填）</span>' +
        '<textarea name="note" rows="2" maxlength="200" placeholder="比如：记得带准考证">' + esc(cur.note) + '</textarea></label>' +
      '<div class="cd-remind">' +
        '<span class="cd-remind-label">提前提醒</span>' +
        '<div class="cd-rd-wrap" data-row="rd">' + chips + '</div>' +
      '</div>' +
      '<div class="cd-time"><label class="field"><span>每次提醒的时刻</span>' +
        '<input type="time" name="time" value="' + esc(cur.time) + '"></label></div>' +
      /* 折叠区标题自带「提醒」二字，上面不再叠一条 gtitle —— 900px 视口会被顶出半截按钮 */
      '<details class="cd-fold">' +
        '<summary>🔔 提醒 <span class="muted-sm">总开关 · 渠道 · 通知备注</span></summary>' +
        switchRowHtml(cur.notify !== false, '到提前提醒的档位那天，按上面的时刻推送') +
        '<div class="cols2">' +
          '<div class="field"><span>通知渠道</span>' +
            '<div class="chan-row">' + cdChanHtml + '</div>' +
            '<div class="hint">与路由「倒数日」板块的渠道取交集，两边都开才会发</div>' +
          '</div>' +
          '<div class="field"><span>通知备注</span>' +
            '<input name="notifyNote" maxlength="60" value="' + esc(cur.notifyNote || '') + '" placeholder="比如：记得带准考证"></div>' +
        '</div>' +
        '<p class="hint" style="margin:10px 0 0">只对未来提醒；日子过去之后它照常显示「已过去 N 天」，但不再发通知。' +
          '同一天别安排太多提醒——企业微信同一分钟超过 20 条会静默丢弃。</p>' +
      '</details>' +
      '<div class="modal-actions">' +
        (isNew ? '' : '<button type="button" class="btn danger" data-act="cd-del" data-id="' + esc(c.id) + '">删除</button>') +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  /* index.html:8821–8884 */
  function saveCountdownForm(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? String(el.value || '') : '';
    };
    const title = get('title').trim();
    const date = get('date');
    const time = get('time');
    if (!title) { notify('warn', '给它起个名字'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { notify('warn', '请选一个日期'); return; }
    if (!/^\d{2}:\d{2}$/.test(time)) { notify('warn', '请填提醒时刻'); return; }
    const remindDays = [].slice.call(form.querySelectorAll('[data-row="rd"] .cd-rd.on'))
      .map(function (b) { return Number(b.dataset.d) || 0; });
    const catEl = form.querySelector('[data-row="cat"] .cd-rd.on');
    const repEl = form.querySelector('[data-row="rep"] .cd-rd.on');
    const colorEl = form.querySelector('[name="color"]');
    const id = form.dataset.id || '';
    const old = id ? (LB.state.countdowns || []).find(function (x) { return x.id === id; }) : null;
    const payload = {
      title: title, date: date, note: get('note').trim(),
      time: time, remindDays: remindDays,
      /* v313：分类 / 配色 / 每年重复 / 置顶 / 进度条起点 / 合并用的 updatedAt */
      cat: catEl ? catEl.dataset.k : 'other',
      color: cdColorOk(colorEl ? colorEl.value : ''),
      repeat: (repEl && repEl.dataset.v === 'yearly') ? 'yearly' : '',
      pin: !!form.querySelector('[data-role="pin-switch"]').classList.contains('on'),
      start: old ? String(old.start || '') : todayStr(),
      updatedAt: Date.now(),
      /* 「暂停提醒」是提醒状态、不是表单字段：编辑时保持原状，新建默认开启
         （以前这里写死 on:true，改个名字就把暂停的日子重新打开了） */
      on: old ? old.on !== false : true,
      /* v242：通知三件套（与 debt/med 同构；渠道未勾则不写 notifyPlan，回落板块默认） */
      notify: (function () {
        const sw = form.querySelector('[data-role="notify-switch"]');
        return sw ? sw.classList.contains('on') : true;
      })(),
      /* v261：空勾也写进去——空数组 = 「此条一个渠道都不走」（陛下定），
         不写这个键会被当成「没设置」而回落板块默认，等于全渠道都发。 */
      notifyPlan: (function () {
        const cs = [].slice.call(form.querySelectorAll('[data-channel]'))
          .filter(function (c) { return c.checked; })
          .map(function (c) { return c.dataset.channel; });
        return { channels: cs };
      })(),
      notifyNote: get('notifyNote').trim().slice(0, 60)
    };
    if (!Array.isArray(LB.state.countdowns)) LB.state.countdowns = [];
    let added = null;
    if (id) {
      const c = LB.state.countdowns.find(function (x) { return x.id === id; });
      if (c) Object.assign(c, payload);
    } else {
      added = Object.assign({ id: uid() }, payload);
      LB.state.countdowns.push(added);
    }
    LB.state.countdowns = normalizeCountdowns(LB.state.countdowns);
    save();
    render();
    closeModal();
    if (!added) { notify('ok', '已保存'); return; }
    const cy = cdCycle(added);
    notify('ok', '记下了 · ' + (cy.days === 0 ? '就是今天'
      : (cy.days > 0 ? '还有 ' + cy.days + ' 天' : '已过去 ' + (-cy.days) + ' 天')));
  }

  /* index.html:8888–8900 */
  function cdSyncSwatches(form) {
    const inp = form && form.querySelector('[name="color"]');
    if (!inp) return;
    const v = String(inp.value || '').toLowerCase();
    let hit = false;
    [].slice.call(form.querySelectorAll('.cd-sw[data-color]')).forEach(function (b) {
      const on = String(b.dataset.color).toLowerCase() === v;
      b.classList.toggle('on', on);
      if (on) hit = true;
    });
    const custom = form.querySelector('.cd-sw.custom');
    if (custom) custom.classList.toggle('on', !hit);
  }

  /* index.html:8902–9025 */
  function viewWeek() {
    const ws = weekStartOf(V.calWeek);
    const today = todayStr();
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const days = [];
    let taskCount = 0, medCount = 0;

    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i);
      const ds = fmt(d);
      const data = weekDayBlocks(ds);
      data.blocks.forEach(b => {
        if (b.kind === 'task') taskCount += b.count;
        if (b.kind === 'med') medCount += b.count;
      });
      taskCount += data.allday.length;
      days.push({ date: ds, d: d, data: data });
    }

    const we = addDays(ws, 6);
    /* 同一个月就只写一次月份，手机上才不会折成两行 */
    const rangeText = (ws.getMonth() === we.getMonth())
      ? (ws.getMonth() + 1) + '月' + ws.getDate() + '–' + we.getDate() + '日'
      : (ws.getMonth() + 1) + '月' + ws.getDate() + '日 – '
        + (we.getMonth() + 1) + '月' + we.getDate() + '日';

    /* 顶部日期条 */
    let head = '<div class="wk-gutter wk-gutter-head"></div>';
    days.forEach(day => {
      const isToday = day.date === today;
      const isFuture = day.date > today;
      head += '<div class="wk-day' + (isToday ? ' is-today' : '') + (isFuture ? ' is-future' : '') + '">' +
        '<span class="wk-wd">周' + WEEK_CN[day.d.getDay()] + '</span>' +
        '<b class="wk-num">' + day.d.getDate() + '</b>' +
      '</div>';
    });

    /* 全天行 */
    let allday = '<div class="wk-gutter wk-gutter-ad">全天</div>';
    days.forEach(day => {
      const list = day.data.allday;
      const shown = list.slice(0, 2);
      const rest = list.length - shown.length;
      const db = dayDebts(day.date);
      allday += '<div class="wk-ad-cell">' +
        db.map(d => '<span class="wk-ad-debt" title="还款 · ' + esc(d.name) +
          ' · 剩 ¥' + moneyFmt(d.balance) + '">💳 ' +
          esc(String(d.name).slice(0, 5)) + '</span>').join('') +
        shown.map(t => '<button class="wk-ad-item" data-act="wk-open" data-date="' + day.date +
          '" data-kind="task" data-start="-1" title="' + esc(t.title) + '">' + esc(t.title) + '</button>').join('') +
        (rest > 0 ? '<span class="wk-ad-more">+' + rest + '</span>' : '') +
      '</div>';
    });

    /* 时间刻度 + 7 列 */
    let gutter = '';
    for (let h = 0; h < 24; h++) {
      gutter += '<div class="wk-hour">' + pad2(h) + ':00</div>';
    }

    let cols = '';
    days.forEach(day => {
      let slots = '';
      for (let h = 0; h < 24; h++) slots += '<div class="wk-slot"></div>';
      const evs = day.data.blocks.map(b => {
        const label = b.count > 1
          ? WK_KIND_CN[b.kind] + ' ×' + b.count
          : b.titles[0];
        const cls = 'wk-ev wk-ev-' + b.kind + (b.finished >= b.count ? ' is-done' : '');
        return '<button class="' + cls + '" style="top:' + b.top + 'px;height:' + b.height + 'px"' +
          ' data-act="wk-open" data-date="' + day.date + '" data-kind="' + b.kind + '"' +
          ' data-start="' + b.startMin + '" title="' + esc(b.titles.join('、')) + '">' +
          '<b>' + esc(label) + '</b>' +
        '</button>';
      }).join('');
      /* 今天那条红线，让人一眼看到现在几点了 */
      const nowLine = day.date === today
        ? '<span class="wk-now" style="top:' + Math.round((nowMin / 60) * WK_HOUR_H) + 'px"></span>'
        : '';
      cols += '<div class="wk-col' + (day.date === today ? ' is-today' : '') + '">' +
        slots + evs + nowLine +
      '</div>';
    });

    return {
      head: '<div class="page-head">' +
        '<div><h2>日历</h2><p>月视图看完成度与待办，周视图看每天几点有什么事。点任意一块可以看细节。</p></div>' +
        '<div class="page-acts"><button class="btn" data-nav="countdown">倒数日 →</button></div>' +
      '</div>',
      panel: '<div class="panel cal-wrap">' +
        '<div class="cal-top">' +
          '<div class="month-nav">' +
            calTabsHtml() +
            '<button class="arrow" data-act="week-shift" data-delta="-1" aria-label="上一周">‹</button>' +
            '<b>' + rangeText + '</b>' +
            '<button class="arrow" data-act="week-shift" data-delta="1" aria-label="下一周">›</button>' +
            '<button class="btn sm ghost" data-act="week-today">本周</button>' +
          '</div>' +
          '<div class="cal-summary">' +
            '<span>待办 <b>' + taskCount + '</b> 项</span>' +
            '<span>用药 <b>' + medCount + '</b> 次</span>' +
          '</div>' +
        '</div>' +
        '<div class="wk-scroll" id="wk-scroll">' +
          '<div class="wk-inner">' +
            '<div class="wk-head">' + head + '</div>' +
            '<div class="wk-allday">' + allday + '</div>' +
            '<div class="wk-body">' +
              '<div class="wk-gutter">' + gutter + '</div>' +
              '<div class="wk-cols">' + cols + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="wk-legend">' +
          '<span class="leg"><i class="wk-l-med"></i>用药</span>' +
          '<span class="leg"><i class="wk-l-task"></i>待办</span>' +
          '<span class="leg"><i class="wk-l-habit"></i>习惯</span>' +
          '<span class="leg-note">同一时刻同类型的条目会合并成一块（如「用药 ×11」），点开看全部</span>' +
          '<span class="leg-note wk-swipe-hint">左右滑动可看完整一周</span>' +
        '</div>' +
      '</div>'
    };
  }

  /* index.html:9029–9040 */
  function viewCalendar() {
    const v = V.calMode === 'week' ? viewWeek() : viewMonth();
    const y = V.calMonth.getFullYear(), m = V.calMonth.getMonth();
    /* v313：倒数日整块抽成独立页，这里只在页头留一个入口（两个 head 里都写死了按钮）。
       底部卡片行改成「几张卡就铺几列」（theme-v2 的 auto-fit），不再写死 4 列。 */
    return v.head +
      '<div class="cal-layout">' + v.panel +
        '<div class="cal-cards">' +
          monthOverview(y, m) +
        '</div>' +
      '</div>';
  }

  /* index.html:9042–9170 */
  function viewMonth() {
    const y = V.calMonth.getFullYear();
    const m = V.calMonth.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const now = todayStr();
    const ym = y + '-' + pad2(m + 1);
    const wmap = {};
    weightRecords().forEach(w => {
      if (String(w.date).indexOf(ym) === 0) wmap[w.date] = w;
    });

    let recorded = 0, sum = 0, qualified = 0;
    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<div class="cal-cell blank"></div>';

    for (let day = 1; day <= daysInMonth; day++) {
      const ds = fmt(new Date(y, m, day));
      const st = dayStats(ds);
      const rec = hasRecords(ds);
      const future = ds > now;
      if (rec) {
        recorded++;
        sum += st.ratio;
        if (st.ratio >= 0.75) qualified++;
      }
      const pct = Math.round(st.ratio * 100);
      const level = future || !rec ? 0
        : pct >= 100 ? 4
        : pct >= 75 ? 3
        : pct >= 40 ? 2
        : pct > 0 ? 1 : 0;
      const moodKey = (LB.state.moods && LB.state.moods[ds]) || '';
      const moodInfo = MOOD_MAP[moodKey];
      const wr = wmap[ds];
      /* 还款日：硬日子，排在待办上面。只展示，**不写进 tasks / checks** ——
         一旦变成待办就会混进完成率，而清债是不参与考核的。 */
      const db = dayDebts(ds);
      const dbHtml = db.length
        ? '<span class="cal-debts"><i class="cal-debt">还款' +
            (db.length > 1 ? '×' + db.length : '') + '</i></span>'
        : '';
      /* 待办：桌面显示最多 2 条标题，手机上 CSS 换成「N 项」。
         v313：倒数日排在待办前面（硬日子优先），只出目标日当天那一条。 */
      const cd = dayCountdowns(ds);
      const dt = dayTasks(ds);
      const entries = cd.map(function (c) {
        return '<i class="cal-task is-cd">' + esc(calTaskTitle(c.title)) + '</i>';
      }).concat(dt.map(function (x) {
        return '<i class="cal-task">' + esc(calTaskTitle(x.title)) + '</i>';
      }));
      const evShown = entries.slice(0, 2);
      const evRest = entries.length - evShown.length;
      const dtHtml = entries.length
        ? '<span class="cal-tasks">' +
            '<b class="cal-tasks-num">' + entries.length + ' 项</b>' +
            evShown.join('') +
            (evRest > 0 ? '<i class="cal-task-more">+' + evRest + '</i>' : '') +
          '</span>'
        : '';

      cells += '<button class="cal-cell ' + (rec ? 'has-data' : '') + (ds === now ? ' is-today' : '') +
        (ds === V.selectedDate ? ' is-sel' : '') + (future ? ' is-future' : '') + (wr ? ' has-weight' : '') +
        '" data-level="' + level + '" data-act="pick-day" data-date="' + ds + '"' + (future ? ' disabled' : '') +
        ' title="' + ds + ' · 完成 ' + st.done + '/' + st.total + (rec ? '' : '（无记录）') +
          (moodInfo ? ' · 心情：' + moodInfo.label : '') +
          (wr ? ' · 体重 ' + wr.weight + ' kg · BMI ' + wr.bmi : '') +
          (cd.length ? ' · 倒数日 ' + cd.length + ' 项：' + cd.map(x => esc(x.title)).join('、') : '') +
          (dt.length ? ' · 待办 ' + dt.length + ' 项：' + dt.map(x => esc(x.title)).join('、') : '') +
          (db.length ? ' · 还款：' + db.map(x => x.name + ' 剩 ¥' + moneyFmt(x.balance)).join('、') : '') +
          '">' +
        '<span class="cal-fill"></span>' +
        '<span class="cal-num">' + day + '</span>' +
        dbHtml +
        dtHtml +
        '<span class="cal-foot">' +
          (wr ? '<span class="cal-weight-dot" title="体重 ' + wr.weight + ' kg · BMI ' + wr.bmi + '"></span>' : '') +
          '<span class="cal-pct">' + (rec && !future ? pct + '%' : '') + '</span>' +
          (moodInfo ? '<span class="cal-mood" title="' + moodInfo.label + '">' + moodInfo.emoji + '</span>' : '') +
        '</span>' +
        '</button>';
    }

    /* 末尾补齐空格子：格子是画在一层格线底色上的，行数不满 7 格时，
       剩下的空轨道会露出底色，变成一块米色补丁（v145 实测）。 */
    const tailPad = (7 - (offset + daysInMonth) % 7) % 7;
    for (let i = 0; i < tailPad; i++) cells += '<div class="cal-cell blank"></div>';

    const avg = recorded ? Math.round(sum / recorded * 100) : 0;

    return {
      head: '<div class="page-head">' +
        '<div><h2>日历</h2><p>颜色越深，当天完成度越高；格子里是当天到期的待办，右下角是心情。点击任意一天可以补记。</p></div>' +
        '<div class="page-acts"><button class="btn" data-nav="countdown">倒数日 →</button></div>' +
      '</div>',
      panel: '<div class="panel cal-wrap">' +
        '<div class="cal-top">' +
          '<div class="month-nav">' +
            calTabsHtml() +
            '<button class="arrow" data-act="month-shift" data-delta="-1" aria-label="上个月">‹</button>' +
            '<b>' + y + ' 年 ' + (m + 1) + ' 月</b>' +
            '<button class="arrow" data-act="month-shift" data-delta="1" aria-label="下个月">›</button>' +
            '<button class="btn sm ghost" data-act="cal-today">本月</button>' +
          '</div>' +
          '<div class="cal-summary">' +
            '<span>记录 <b>' + recorded + '</b> 天</span>' +
            '<span>平均完成率 <b>' + (recorded ? avg + '%' : '—') + '</b></span>' +
            '<span>达标 <b>' + qualified + '</b> 天</span>' +
          '</div>' +
        '</div>' +
        '<div class="cal-wd-row">' +
          MONTH_CN.map(w => '<div class="cal-wd">' + w + '</div>').join('') +
        '</div>' +
        '<div class="cal-grid">' +
          cells +
        '</div>' +
        '<div class="cal-legend">' +
          '<span>完成度</span>' +
          '<span class="leg"><i class="l0"></i>0</span>' +
          '<span class="leg"><i class="l1"></i>1–39%</span>' +
          '<span class="leg"><i class="l2"></i>40–74%</span>' +
          '<span class="leg"><i class="l3"></i>75–99%</span>' +
          '<span class="leg"><i class="l4"></i>100%</span>' +
          '<span class="leg-note">≥ 75% 记为达标日；右下角小表情为当天心情</span>' +
        '</div>' +
      '</div>'
    };
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.calendar = {
    init: init,
    calTaskTitle: calTaskTitle,
    dayCountdowns: dayCountdowns,
    weekDayBlocks: weekDayBlocks,
    calTabsHtml: calTabsHtml,
    cdCycle: cdCycle,
    cdWhenCn: cdWhenCn,
    cdColorOf: cdColorOf,
    cdCard: cdCard,
    cdSection: cdSection,
    viewCountdown: viewCountdown,
    countdownModal: countdownModal,
    saveCountdownForm: saveCountdownForm,
    cdSyncSwatches: cdSyncSwatches,
    viewWeek: viewWeek,
    viewCalendar: viewCalendar,
    viewMonth: viewMonth,
  };
})(window);
