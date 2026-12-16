/* 明序 · L4 业务域：运动（运动卡 / 运动页 2.0 / 数据统计 / 记录弹窗 / 打卡与提醒）
   阶段 3 批 10（v329）自 index.html 逐函数搬出：71 个函数 / 2,376 行 + 4 个声明（14 行）。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（只改代码标识符，字符串与注释原样保留）
     2) 6 个宿主 let → V.xxx（moveStatRange / moveStatMode / moveStatMetric 双向；
        mode / cloud / notifyRoute 只读）
   依赖：L0 assets/tools.js 直取（$ esc fmt parseD todayStr addDays pad2 clamp uid）
        + 宿主注入 21 函数 + 5 常量 + 6 accessor（其中 3 个带 setter）= 32 键。
   留 L0 不搬：moveMet（met 3,967 / weekDaysOf 6,187 / 统计宿主 9,032 三处 L3 侧调用，
        搬走即 L3→L4 反向依赖）、weekDaysOf（通用卡助手，breathingCard 也在用）、
        3 个迁移（normalizeMoveSport / normalizeMoveRecord / mergeMoveModule）、
        statsMovePanel（批 6 包装）、
        MOVE_TYPES / MOVE_PICKABLE / MOVE_WEEK / MOVE_FREQ / MOVE_CHANS（跨域常量，整表注入）；
        normalizeMoveSport / notifyMoveInstance / saveMoveInstance 是 L0 侧被依赖，注入使用。
   ⚠ moveMet 必须双向可用：moveCardHtml 6,273 与 moveMonthCount 6,200 反向调它，
     所以它同时是 index.html 的 L0 函数和本文件的注入依赖（FN_KEYS 之一）。
   ⚠ 3 个双向 let 的写点全在 index.html 的 ACTIONS（move-stat-range / -mode / -metric），
     本文件只读；init 里对 setter 强制校验——只读会静默丢写。
   ⚠ 记录写入沿用原文的「moveModule() 取引用 → 原地改 → 回写 state.modules.move」，
     原样保留，未做 copy-on-write 改造。 */

(function (w) {
  'use strict';
  const LB = w.LB;
  const { $, esc, fmt, parseD, todayStr, addDays, pad2, clamp, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.move.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 21 个宿主函数依赖（留 L0 的本域判定 / 数据层 + 通用组件 + 已拆模块包装） */
  const FN_KEYS = ['closeModal', 'cloudApi', 'countOf', 'habitStreak', 'icon', 'isPlainObject',
    'met', 'moduleDefaults', 'moveMet', 'normalizeMoveRecord', 'normalizeMoveSport', 'notify',
    'notifyMoveInstance', 'notifyRouteLoad', 'notifyUndoable', 'openConfirmPop', 'openModal',
    'render', 'save', 'saveMoveInstance', 'weekDaysOf'];
  /* 5 个常量：整表注入（不可变配置，与 task.js 注入 PRIO / STATUS 同类） */
  const CONST_KEYS = ['MOVE_CHANS', 'MOVE_FREQ', 'MOVE_PICKABLE', 'MOVE_TYPES', 'MOVE_WEEK'];
  /* 6 个宿主 accessor：3 只读 + 3 双向 */
  const LIVE_KEYS = ['moveStatRange', 'moveStatMode', 'moveStatMetric', 'mode', 'cloud', 'notifyRoute'];
  const SETTER_KEYS = ['moveStatRange', 'moveStatMode', 'moveStatMetric'];

  let closeModal = notReady('closeModal');
  let cloudApi = notReady('cloudApi');
  let countOf = notReady('countOf');
  let habitStreak = notReady('habitStreak');
  let icon = notReady('icon');
  let isPlainObject = notReady('isPlainObject');
  let met = notReady('met');
  let moduleDefaults = notReady('moduleDefaults');
  let moveMet = notReady('moveMet');
  let normalizeMoveRecord = notReady('normalizeMoveRecord');
  let normalizeMoveSport = notReady('normalizeMoveSport');
  let notify = notReady('notify');
  let notifyMoveInstance = notReady('notifyMoveInstance');
  let notifyRouteLoad = notReady('notifyRouteLoad');
  let notifyUndoable = notReady('notifyUndoable');
  let openConfirmPop = notReady('openConfirmPop');
  let openModal = notReady('openModal');
  let render = notReady('render');
  let save = notReady('save');
  let saveMoveInstance = notReady('saveMoveInstance');
  let weekDaysOf = notReady('weekDaysOf');
  let MOVE_CHANS = null;
  let MOVE_FREQ = null;
  let MOVE_PICKABLE = null;
  let MOVE_TYPES = null;
  let MOVE_WEEK = null;

  /* 宿主 let 的唯一通道：只读给 getter，双向给 getter + setter（init 里强制校验 setter） */
  const V = {
    get moveStatRange() { throw new Error('LB.ui.move.init 未调用：moveStatRange 尚未注入'); },
    set moveStatRange(v) { throw new Error('LB.ui.move.init 未调用：moveStatRange 尚未注入（写）'); },
    get moveStatMode() { throw new Error('LB.ui.move.init 未调用：moveStatMode 尚未注入'); },
    set moveStatMode(v) { throw new Error('LB.ui.move.init 未调用：moveStatMode 尚未注入（写）'); },
    get moveStatMetric() { throw new Error('LB.ui.move.init 未调用：moveStatMetric 尚未注入'); },
    set moveStatMetric(v) { throw new Error('LB.ui.move.init 未调用：moveStatMetric 尚未注入（写）'); },
    get mode() { throw new Error('LB.ui.move.init 未调用：mode 尚未注入'); },
    get cloud() { throw new Error('LB.ui.move.init 未调用：cloud 尚未注入'); },
    get notifyRoute() { throw new Error('LB.ui.move.init 未调用：notifyRoute 尚未注入'); },
  };

  /* ============================================================
     以下为随函数块搬入的声明（index.html 里零外部引用，实测全在本文件内）
     ============================================================ */
  const MOVE_STAT_RANGES = [
    ['today', '今日'], ['week', '本周'], ['month', '本月'], ['lastmonth', '上月'],
    ['30d', '近 30 天'], ['90d', '近 90 天'], ['all', '全部']
  ];
  const MOVE_STAT_HLAB = ['0-2', '2-4', '4-6', '6-8', '8-10', '10-12', '12-14', '14-16', '16-18', '18-20', '20-22', '22-24'];
  /* 专项标题里把字段键翻成中文，别把 dur / dist / pace 直接写给用户看 */
  const MOVE_FIELD_CN = {
    dur: '时长', dist: '距离', pace: '配速', cadence: '步频/踏频', heart: '心率', kcal: '热量',
    stride: '步幅', distM: '距离', count: '次数', ropeRate: '跳频', sets: '组数', reps: '重复次数',
    weight: '负重', rest: '组间休息', hrZone: '心率区间', heartAvg: '平均心率', speed: '平均速度'
  };
  let moveChanCfg = null;        // null = 还没拿到；{ push, mail, offline }
  let moveChanLoading = false;
  let moveChanTipRefresher = null;  // 弹窗打开时挂上「重算渠道提示」的函数，异步拿到配置后回刷
  const MOVE_CHAN_NAME = { browser: '浏览器通知', wecom: '企业微信群', mail: '邮件通知',
    dingtalk: '钉钉通知', feishu: '飞书通知', scmax: 'Server酱通知' };

  /* ============================================================
     以下为自 index.html 原样搬入的 71 个函数（顺序与原文一致）
     ============================================================ */
  function moveMonthCount(h) {
    const ym = todayStr().slice(0, 7);
    const days = {};
    Object.keys(LB.state.checks || {}).forEach(ds => { days[ds] = 1; });
    moveRecords().forEach(function (r) { if (r && r.d) days[r.d] = 1; });
    let n = 0;
    Object.keys(days).forEach(function (ds) {
      if (ds.slice(0, 7) === ym && moveMet(ds)) n++;
    });
    return n;
  }

  function moveLastText(h) {
    const today = todayStr();
    const days = Object.keys(LB.state.checks || {})
      .filter(ds => ds <= today && countOf(ds, h.id) > 0).sort();
    if (!days.length) return '';
    const ds = days[days.length - 1];
    if (ds === today) return '今天';
    const diff = Math.round((parseD(today) - parseD(ds)) / 86400000);
    if (diff === 1) return '昨天';
    if (diff === 2) return '前天';
    return Number(ds.slice(5, 7)) + '月' + Number(ds.slice(8, 10)) + '日';
  }

  function moveUsualTime(h) {
    const arr = (LB.state.events || [])
      .filter(e => e && e.id === h.id && Number(e.delta) > 0)
      .map(e => new Date(e.at))
      .filter(t => !isNaN(t.getTime()))
      .slice(-12);
    if (arr.length < 3) return '';
    let sum = 0;
    arr.forEach(t => { sum += t.getHours() * 60 + t.getMinutes(); });
    const avg = Math.round(sum / arr.length);
    return pad2(Math.floor(avg / 60) % 24) + ':' + pad2(avg % 60);
  }

  function moveLastWeekCount(h) {
    const now = parseD(todayStr());
    const dow = (now.getDay() + 6) % 7;
    const monday = addDays(now, -dow);
    let n = 0;
    for (let i = 1; i <= 7; i++) {
      if (countOf(fmt(addDays(monday, -i)), h.id) > 0) n++;
    }
    return n;
  }

  function moveRingHtml(h) {
    const week = weekDaysOf(h);
    const doneN = week.filter(w => w.done).length;
    const R = 52;
    const C = 2 * Math.PI * R;
    const seg = C / 7;
    const dash = seg - 12.7;
    const circles = week.map((w, i) => {
      const cls = w.future ? 'future' : (w.done ? 'done' : '');
      return '<circle class="' + cls + '" cx="66" cy="66" r="' + R + '"' +
        ' stroke-dasharray="' + dash.toFixed(2) + ' ' + (C - dash).toFixed(2) + '"' +
        ' stroke-dashoffset="' + (-i * seg).toFixed(2) + '"/>';
    }).join('');
    return '<div class="move-ring">' +
      '<svg viewBox="0 0 132 132" aria-hidden="true">' +
        '<g transform="rotate(-90 66 66)" fill="none" stroke-width="9" stroke-linecap="round">' + circles + '</g>' +
      '</svg>' +
      '<div class="move-ring-txt"><b>' + doneN + '/7</b><small>本 周</small></div>' +
    '</div>';
  }

  function moveCardHtml(h, d) {
    const today = d === todayStr();
    const color = esc(h.color || '#b5733f');
    /* 运动 2.0（v175）：达标看 moveMet（有实例看 records、无实例回退旧 checks），
       今日页常驻卡只读状态，打卡进运动页选模式。
       v176：当天全部按计划休息时显示「今日无需运动」，不说成「已完成」也不说成「还没开始」。 */
    const sports = moveSports();
    const doneToday = sports.filter(function (s) { return moveSportDone(s, d); }).length;
    const allRest = sports.length > 0 && sports.every(function (s) { return moveIsRestOn(s, d); });
    const done = sports.length ? doneToday > 0 : moveMet(d);
    const week = weekDaysOf(h);
    const doneN = week.filter(w => w.done).length;
    const streak = habitStreak(h);
    const monthN = moveMonthCount(h);
    const remainDays = week.filter(w => w.future).length;

    let status, sub, foot;
    if (done) {
      status = '<span class="mv-status ok">' + (today ? '今天已完成' : '这一天完成了') + '</span>';
      sub = (sports.length ? '完成了 ' + doneToday + ' 项运动' : '今天动过了') + (streak ? ' · 连续 ' + streak + ' 天' : '');
      foot = '本周已达 ' + doneN + ' / 7 天' + (remainDays ? ' · 还有 ' + remainDays + ' 天' : '');
    } else if (allRest) {
      status = '<span class="mv-status">今日无需运动</span>';
      sub = '今天按计划休息，不计入未达标';
      foot = remainDays ? ('距本周结束还有 ' + remainDays + ' 天') : '本周还剩今天';
    } else {
      status = '<span class="mv-status">还没开始</span>';
      sub = (sports.length ? '今天还没动，去运动页选一项动起来' : '还没有运动，去运动页添加一项吧');
      if (remainDays) {
        foot = '距本周结束还有 ' + remainDays + ' 天';
      } else {
        foot = '本周还剩今天';
      }
    }

    const lines = [];
    lines.push('<span><i' + (streak ? '' : ' class="dim"') + '></i>连续 ' + streak + ' 天 · 本月 ' + monthN + ' 天</span>');
    if (sports.length) lines.push('<span><i class="dim"></i>' + sports.length + ' 项运动</span>');

    return '<article class="vital-card move-card' + (done ? ' is-done' : '') + '" style="--hc:' + color + '">' +
      '<div class="vital-top">' +
        '<span class="habit-icon">' + esc(h.icon || '🏃') + '</span>' +
        '<div class="vital-title"><b>' + esc(h.name) + '</b><small>' + (sports.length ? sports.length + ' 项运动' : '添加你的运动') + '</small></div>' +
        '<span class="pin-tag">常驻</span>' +
      '</div>' +
      '<div class="move-body">' +
        '<div class="move-left">' +
          status +
          '<div class="vital-sub">' + sub + '</div>' +
          '<div class="move-lines">' + lines.join('') + '</div>' +
        '</div>' +
        moveRingHtml(h) +
      '</div>' +
      '<div class="move-foot">' + foot + '</div>' +
      '<div class="vital-actions">' +
        '<button class="vital-btn primary" data-act="move-goto">去运动</button>' +
      '</div>' +
    '</article>';
  }

  function moveModule() {
    return (LB.state.modules && LB.state.modules.move) ? LB.state.modules.move : moduleDefaults('move');
  }

  function moveSports() {
    const m = moveModule();
    return Array.isArray(m.sports) ? m.sports : [];
  }

  function moveRecords() {
    const m = moveModule();
    /* v198：软删除的记录（有墓碑的）在界面上当作已经删掉 */
    return Array.isArray(m.records)
      ? m.records.filter(function (r) { return r && !r.deletedAt; })
      : [];
  }

  function moveSportById(id) {
    return moveSports().find(function (s) { return s.id === id; }) || null;
  }

  function moveTargetOf(s) {
    const T = MOVE_TYPES[s.key] || MOVE_TYPES.steps;
    const i = Math.min(Math.max(0, Math.round(Number(s.tIdx)) || 0), T.targets.length - 1);
    return T.targets[i];
  }

  function moveRecsOfSport(s, d) {
    return moveRecords().filter(function (r) {
      if (!r || r.d !== d) return false;
      if (r.sportId) return r.sportId === s.id;
      return r.key === s.key;
    });
  }

  function moveProgress(s, d) {
    const recs = moveRecsOfSport(s, d);
    const tf = moveTargetOf(s);
    if (tf.k === 'steps') {
      const val = recs.reduce(function (a, r) { return a + (Number(r.steps) || 0); }, 0);
      return { val: val, target: Math.max(1, Number(s.tVal) || 1), unit: tf.unit, recs: recs, isSteps: true };
    }
    /* v178：非步数按「单日几次」判达标。原来写死 target=1，
       用户设了「每天 3 次」也只要打一次卡就算完成，形同虚设。 */
    const per = Math.max(1, Number(s.freqKind === 'weekly' ? s.perDay : s.freqN) || 1);
    return { val: recs.length, target: per, unit: '次', recs: recs, isSteps: false };
  }

  function moveSportDone(s, d) {
    if (!s) return false;
    const p = moveProgress(s, d);
    return p.val >= p.target;
  }

  function movePendingRec(s) {
    if (!s) return null;
    const recs = moveRecsOfSport(s, todayStr());
    for (let i = recs.length - 1; i >= 0; i--) {
      if (recs[i].pending) return recs[i];
    }
    return null;
  }

  function moveIsRestOn(s, ds) {
    if (!s || s.freqKind !== 'weekly') return false;
    const sel = Array.isArray(s.weekSel) ? s.weekSel : [];
    if (!sel.length) return false;
    const dt = parseD(ds);
    if (!dt) return false;
    return sel.indexOf(dt.getDay()) < 0;
  }

  function moveIsRest(s) {
    return moveIsRestOn(s, todayStr());
  }

  function moveFreqText(s) {
    const per = Math.max(1, Number(s.perDay) || 1);
    /* v184：每日步数没有「每天几次」的概念（每个执行日就是 1 次），别显示次数 */
    const isSteps = s.key === 'steps';
    if (s.freqKind === 'weekly') {
      const sel = Array.isArray(s.weekSel) ? s.weekSel : [];
      const days = MOVE_WEEK.filter(function (w) { return sel.indexOf(w[0]) >= 0; })
        .map(function (w) { return w[1]; }).join('、');
      return '每周 ' + sel.length + ' 天' + (!isSteps && per > 1 ? ' · 每天 ' + per + ' 次' : '') + '（' + days + '）';
    }
    return isSteps ? '每天' : ('每天 ' + (Number(s.freqN) || 1) + ' 次');
  }

  function moveHead(m) {
    const n = moveSports().length;
    return '<div class="page-head">' +
      '<div><h2>运动</h2><p>' + (n ? '我的运动 · 共 ' + n + ' 项' : '我的运动 · 记录每一次出汗') + '</p></div>' +
      '<div class="head-actions">' +
        '<button class="btn" data-act="move-add-rec">＋ 添加记录</button>' +
        '<button class="btn new" data-act="move-new">＋ 新建运动</button>' +
      '</div>' +
    '</div>';
  }

  function moveSportRingHtml(pct) {
    const R = 42, C = 2 * Math.PI * R;
    const dash = Math.max(0, Math.min(100, pct)) / 100 * C;
    return '<svg viewBox="0 0 96 96" aria-hidden="true">' +
      '<circle cx="48" cy="48" r="' + R + '" fill="none" stroke="var(--track)" stroke-width="8"/>' +
      '<circle cx="48" cy="48" r="' + R + '" fill="none" stroke="var(--sport, #b5733f)" stroke-width="8" stroke-linecap="round"' +
      ' stroke-dasharray="' + dash.toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 48 48)"/>' +
      '</svg>';
  }

  function moveSportCardHtml(s, m) {
    const T = MOVE_TYPES[s.key] || MOVE_TYPES.steps;
    const tf = moveTargetOf(s);
    const d = todayStr();
    const p = moveProgress(s, d);
    const done = p.val >= p.target;
    const rest = moveIsRest(s);
    let pct, ringVal, ringLbl;
    if (p.isSteps) {
      pct = Math.min(100, Math.round(p.val / p.target * 100));
      ringVal = pct + '%';
      ringLbl = '完成率';
    } else {
      /* v181：原来写死「0/1」，用户设了「每天 2 次」也看不出来；
         改成真实的 val/target，几次就写几次，待填数据的那一次也计入。 */
      pct = done ? 100 : Math.min(100, Math.round(p.val / p.target * 100));
      ringVal = done ? '✓' : (p.val + '/' + p.target);
      ringLbl = '完成';
    }
    /* 记录字段标签：目标 + 频率 + 记录方式 / 进阶字段 */
    /* v197：卡片上的「目标」要和实际判定一致。
       步数的判定就是累计步数（目标步数），照旧；
       非步数从 v178 起判定的是「每天几次」，目标档里的距离/时长只是参考值 ——
       以前卡片写「目标 5 公里」、实际要求「每天 2 次」，两回事。现在显示判定依据。 */
    let fhtml;
    const weekly = s.freqKind === 'weekly';
    const perGoal = Math.max(1, Number(weekly ? s.perDay : s.freqN) || 1);
    if (s.key === 'steps') {
      fhtml = '<span class="mv-ft"><b>目标</b>' + s.tVal + ' ' + esc(tf.unit) + '</span>' +
        '<span class="mv-ft"><b>频率</b>' + esc(moveFreqText(s)) + '</span>';
    } else if (weekly) {
      fhtml = '<span class="mv-ft"><b>目标</b>每个运动日 ' + perGoal + ' 次</span>' +
        '<span class="mv-ft"><b>频率</b>每周选日运动</span>';
    } else {
      fhtml = '<span class="mv-ft"><b>目标</b>每天 ' + perGoal + ' 次</span>';
    }
    if (s.key === 'steps') {
      fhtml += '<span class="mv-ft"><b>记录方式</b>' + (s.recMode === 'fixed' ? ('每次 +' + s.fixedSteps + ' 步') : '手动输入') + '</span>';
    } else if (s.fields.length) {
      /* v179：字段最多 7 项，全铺在卡上会挤成一团，这里只报项数，具体去「补数据」看 */
      /* v207：原来是「记录数据7 项」，读起来像「还有 7 项待填」，旁边还正好有个「记录数据」按钮，
         线上实测我自己都被骗了。改成「含 7 项数据」，语义是"这个运动配置了 7 个记录项"。 */
      fhtml += '<span class="mv-ft">含 <b>' + s.fields.length + '</b> 项数据</span>';
    }
    /* v184：运动开始时间（每日步数全天统计，没有这一项） */
    if (s.key !== 'steps' && s.startTime) {
      fhtml += '<span class="mv-ft"><b>开始时间</b>' + esc(s.startTime) + '</span>';
    }
    /* 状态行 */
    const pend = movePendingRec(s);
    /* v184：跳过了记录数据的那些次 —— 决定「补数据」按钮出不出现。
       v197：跨天的待填记录也算进去，否则那些记录没有任何入口能处理。 */
    const skips = moveSkippedRecs(s);
    const stalePend = moveStalePendings(s);
    const todoN = skips.length + stalePend.length;
    let st, note;
    if (done) {
      st = '<div class="mv-st ok">今天已完成</div>';
      note = p.isSteps
        ? ('今天已记 ' + p.val + ' / ' + p.target + ' ' + tf.unit + '，达标了')
        : ('今天已完成 ' + p.val + ' / ' + p.target + ' 次' +
          (skips.length ? '，有 ' + skips.length + ' 次跳过了记录数据，点右上角「待补 ' + skips.length + '」补上' : ''));
    } else if (rest) {
      st = '<div class="mv-st rest">今日无需运动</div>';
      note = '今天按计划休息 · ' + moveFreqText(s);
    } else if (p.val > 0) {
      /* v178：非步数也要显示「还差几次」（单日多次时 1 次不等于完成） */
      st = '<div class="mv-st">还没达标</div>';
      note = p.isSteps
        ? ('今日已记录 ' + p.val + ' / ' + p.target + ' ' + tf.unit + '，还差 ' + Math.max(0, p.target - p.val) + ' ' + tf.unit)
        : ('今天已记录 ' + p.val + ' / ' + p.target + ' 次，还差 ' + Math.max(0, p.target - p.val) + ' 次');
    } else {
      st = '<div class="mv-st">还没开始</div>';
      note = '动起来，' + T.desc;
    }
    /* v181：这一次打完卡还没填数据 —— 先让它显眼，并说清后果 */
    if (pend) {
      st = '<div class="mv-st pend">等记录这一次的数据</div>';
      note = done
        ? '今天的目标已经达成，但第 ' + p.val + ' 次的数据还没填：点「记录数据」填写，或进去选「跳过不记录」。'
        : '这一次已经算完成，填完数据（或跳过）才能开始第 ' + Math.min(p.val + 1, p.target) + ' 次。';
    }
    /* 主按钮：pending 优先级最高 —— 达成次数后也要先把这一次的数据处理掉 */
    let mainBtn;
    if (pend) {
      mainBtn = '<button class="mv-btn go" data-act="move-fill" data-id="' + esc(s.id) + '" data-rec="' + pend.id + '">记录数据</button>';
    } else if (done) {
      mainBtn = '<button class="mv-btn done" data-act="move-undo" data-id="' + esc(s.id) + '">已完成 · 点击撤销</button>';
    } else if (rest) {
      mainBtn = '<button class="mv-btn go" disabled>今日无需运动</button>';
    } else if (s.key === 'steps') {
      mainBtn = '<button class="mv-btn go" data-act="move-do" data-id="' + esc(s.id) + '">' +
        (s.recMode === 'fixed' ? ('记录 +' + s.fixedSteps + ' 步') : '记录步数') + '</button>';
    } else {
      mainBtn = '<button class="mv-btn go" data-act="move-do" data-id="' + esc(s.id) + '">去运动</button>';
    }
    return '<article class="mv-card' + (rest ? ' is-rest' : '') + '" data-id="' + esc(s.id) + '" style="--sport:' + esc(s.color || T.color) + '">' +
      '<div class="mv-top">' +
        '<span class="mv-ico">' + esc(T.icon) + '</span>' +
        '<div class="mv-title"><b>' + esc(s.name || T.name) + '</b><small>' + esc(moveFreqText(s)) +
          /* v197：非步数的达标依据是「每天几次」，moveFreqText 里已经写着，标题别再重复一遍；
             步数没有次数概念，单独把目标步数补上。 */
          (s.key === 'steps' ? ' · 目标 ' + s.tVal + ' ' + esc(tf.unit) : '') +
          '</small></div>' +
        /* v188：有跳过未记录的次数时，右上角用「待补 N」胶囊顶替「我的运动」标签 ——
           提示变成状态而不是按钮：不占按钮区、卡片高度与普通卡片一致，
           也不会被误认为「再打一次卡」。点它进补数据列表。 */
        (todoN
          ? '<button type="button" class="mv-pill" data-act="move-rec" data-id="' + esc(s.id) + '" ' +
            'title="有 ' + skips.length + ' 次跳过了记录数据' +
            (stalePend.length ? '、' + stalePend.length + ' 次还没填数据' : '') + '，点击处理">待补 <b>' + todoN + '</b></button>'
          : '<span class="mv-tag">我的运动</span>') +
      '</div>' +
      '<div class="mv-main">' +
        '<div class="mv-left">' +
          st +
          '<div class="mv-note">' + esc(note) + '</div>' +
          '<div class="mv-fields">' + fhtml + '</div>' +
        '</div>' +
        '<div class="mv-ring">' + moveSportRingHtml(pct) + '<div class="mv-rc"><b>' + ringVal + '</b><span>' + ringLbl + '</span></div></div>' +
      '</div>' +
      '<div class="mv-actions">' +
        mainBtn +
        /* v184：「补数据」只在跳过没记录时才出现 —— 填过数据的记录没得补。
           v188：入口已收到右上角胶囊，按钮区不再放长条红按钮。
           待填数据时给「撤销这一次」，避免用户以为还能再加一次。 */
        (pend
          ? '<button class="mv-btn ghost" data-act="move-undo" data-id="' + esc(s.id) + '">撤销这一次</button>'
          : '') +
        /* v184：卡片内的统一记录入口，替代原来页面底部那个混着补数据的总日志 */
        '<button class="mv-btn ghost" data-act="move-log" data-id="' + esc(s.id) + '">今日任务记录</button>' +
        '<button class="mv-btn ghost" data-act="move-edit" data-id="' + esc(s.id) + '">编辑</button>' +
        '<button class="mv-btn ghost danger" data-act="move-del" data-id="' + esc(s.id) + '">删除</button>' +
      '</div>' +
    '</article>';
  }

  function moveSportsHtml(m) {
    const sports = moveSports();
    if (!sports.length) {
      return '<section class="panel"><div class="mv-empty">' +
        '<span class="e-ico">🏃</span>' +
        '<b>还没有运动</b><p>点右上角「＋ 新建运动」，添加你想坚持的项目，比如每日步数、跑步、游泳…</p>' +
        '<button class="btn new" data-act="move-new">＋ 新建运动</button>' +
      '</div></section>';
    }
    return sports.map(function (s) { return moveSportCardHtml(s, m); }).join('');
  }

  function moveRecSummary(r) {
    const T = MOVE_TYPES[r.key];
    if (!T) return '—';
    /* v181：用户明确跳过记录的那一次 / 还没填的那一次 */
    if (r.skipped) return '未记录详细数据';
    if (r.pending) return '待填数据';
    if (r.key === 'steps') {
      let s = (Number(r.steps) || 0).toLocaleString() + ' 步 · ' + (r.recMode === 'fixed' ? '固定' : '手动');
      if (Number(r.distM)) s += ' · ' + r.distM + ' 米';
      return s;
    }
    /* v179：按该模式定义的数据项拼摘要，不再写死字段 */
    const p = [];
    (T.fields || []).forEach(function (f) {
      const v = r[f.k];
      if (v === undefined || v === null || v === '' || v === 0) return;
      if (f.type === 'text' || f.type === 'select') {
        p.push(f.k === 'pace' ? ('配速 ' + v) : f.k === 'hrZone' ? ('心率 ' + v) : String(v));
      } else {
        p.push(v + (f.unit ? ' ' + f.unit : ''));
      }
    });
    /* 兜底：字段已不在新定义里，但记录里还有值（老数据） */
    if (!p.length) {
      if (Number(r.dist)) p.push(r.dist + ' 公里');
      if (Number(r.dur)) p.push(r.dur + ' 分钟');
      if (Number(r.heart)) p.push(r.heart + ' bpm');
      if (r.pace) p.push('配速 ' + r.pace);
    }
    return p.join(' · ') || '一次记录';
  }

  function moveRecHM(r) {
    const t = new Date(r.at);
    if (isNaN(t.getTime())) return '';
    return pad2(t.getHours()) + ':' + pad2(t.getMinutes());
  }

  function moveRecLogFields(r) {
    if (!r || r.key !== 'steps') return '';
    if (r.pending) return '<div class="sp-recfield is-empty">· 待填数据</div>';
    const rows = [
      ['步数（步）', (Number(r.steps) || 0).toLocaleString() + ' 步'],
      ['记录方式', r.recMode === 'fixed' ? '每次记录固定步数' : '手动输入今日步数']
    ];
    return rows.map(function (x) {
      return '<div class="sp-recfield"><span class="k">· ' + esc(x[0]) + '</span><span class="v">' + esc(x[1]) + '</span></div>';
    }).join('');
  }

  function moveRecFieldLines(s, r, T) {
    if (r.skipped) return '<div class="sp-recfield is-empty">· 未记录运动后数据</div>';
    if (r.pending) return '<div class="sp-recfield is-empty">· 待填数据</div>';
    const keys = Array.isArray(s.fields) ? s.fields : (T.fields || []).map(function (f) { return f.k; });
    const rows = [];
    keys.forEach(function (k) {
      const f = (T.fields || []).find(function (x) { return x.k === k; });
      if (!f) return;
      const v = r[f.k];
      const label = f.n + (f.unit ? '（' + f.unit + '）' : '');
      if (f.type === 'text' || f.type === 'select') {
        const str = String(v == null ? '' : v).trim();
        if (!str) return;
        /* 配速、心率区间这类没有单位的字段：字段名 + 空格 + 值 */
        rows.push([label, str]);
      } else {
        const n = Number(v);
        if (!(n > 0)) return;
        /* 有单位的字段：值自带单位（3 公里 / 50 分钟） */
        rows.push([label, String(n) + (f.unit ? ' ' + f.unit : '')]);
      }
    });
    if (!rows.length) return '<div class="sp-recfield is-empty">· 未记录运动后数据</div>';
    return rows.map(function (x) {
      return '<div class="sp-recfield"><span class="k">· ' + esc(x[0]) + '</span><span class="v">' + esc(x[1]) + '</span></div>';
    }).join('');
  }

  function moveStatNum(n) {
    const v = Number(n) || 0;
    return v >= 1000 ? Math.round(v).toLocaleString() : (Math.round(v * 10) / 10).toString();
  }

  function moveStatBounds(k, modeKey) {
    const t = new Date();
    if (k === 'today') return [fmt(t), fmt(t)];
    if (k === 'week') { const wd = (t.getDay() + 6) % 7; return [fmt(addDays(t, -wd)), fmt(t)]; }
    if (k === 'month') return [fmt(new Date(t.getFullYear(), t.getMonth(), 1)), fmt(t)];
    if (k === 'lastmonth') {
      return [fmt(new Date(t.getFullYear(), t.getMonth() - 1, 1)), fmt(new Date(t.getFullYear(), t.getMonth(), 0))];
    }
    if (k === '30d') return [fmt(addDays(t, -29)), fmt(t)];
    if (k === '90d') return [fmt(addDays(t, -89)), fmt(t)];
    let old = '';
    moveRecords().forEach(function (r) {
      if (!r || !r.d) return;
      if (modeKey && r.key !== modeKey) return;
      if (!old || r.d < old) old = r.d;
    });
    return [old || fmt(addDays(t, -179)), fmt(t)];
  }

  function moveStatKm(r) {
    /* 游泳历史记录按米录入，折成公里；其余模式本来就是公里 */
    return r.key === 'swim' ? (Number(r.dist) || 0) / 1000 : (Number(r.dist) || 0);
  }

  function moveStatVolume(r) {
    return (Number(r.sets) || 0) * (Number(r.reps) || 0) * (Number(r.weight) || 0);
  }

  function moveStatMetricVal(r, metric) {
    if (metric === 'count') return 1;
    if (metric === 'dist') return moveStatKm(r);
    if (metric === 'volume') return moveStatVolume(r);
    return Number(r[metric]) || 0;
  }

  function moveStatDayScore(day) {
    if (!day) return 0;
    return day.score || 0;
  }

  function moveStatAgg(list) {
    const o = {
      n: list.length, skip: 0, pending: 0, realN: 0, dur: 0, dist: 0, kcal: 0, steps: 0, distM: 0,
      ropeCount: 0, sets: 0, volume: 0, heartSum: 0, heartN: 0, speedSum: 0, speedN: 0,
      cadSum: 0, cadN: 0, rateSum: 0, rateN: 0, paceSum: 0, paceN: 0,
      byDay: {}, byMode: {}, hours: [], wd: []
    };
    for (let i = 0; i < 12; i++) o.hours.push(0);
    for (let i = 0; i < 7; i++) o.wd.push(0);
    list.forEach(function (r) {
      if (!r || !MOVE_TYPES[r.key]) return;
      const mb = o.byMode[r.key] || (o.byMode[r.key] = { n: 0, skip: 0, dur: 0, dist: 0 });
      mb.n++;
      if (r.skipped) mb.skip++;
      /* v191：跳过的那些只计次数，不计时长/距离 —— byMode 自己也有 dur/dist，
         口径必须和总汇总一致，否则「按运动模式」的距离会比上面 KPI 多出跳过的部分 */
      if (!r.skipped) {
        mb.dur += Number(r.dur) || 0;
        mb.dist += moveStatKm(r);
      }
      o.hours[Math.min(11, Math.floor((Number(r.hour) || 0) / 2))]++;
      o.wd[(new Date(r.d + 'T00:00:00').getDay() + 6) % 7]++;
      const day = o.byDay[r.d] || (o.byDay[r.d] = { n: 0, dur: 0, steps: 0, dist: 0, score: 0, met: false });
      day.n++;
      day.dur += Number(r.dur) || 0;
      day.steps += Number(r.steps) || 0;
      day.dist += moveStatKm(r);
      /* v197：步数是「打卡时记的」，不是运动后数据 —— 跳过只丢运动后数据（时长/距离/心率…），
         步数照计。否则卡片说「今天已达标」、KPI 却说「还差 X 步」，两个数打架。 */
      o.steps += Number(r.steps) || 0;
      /* 当天运动量（分钟）：有时长按时长，纯步数按 100 步 ≈ 1 分钟折算。
         跳过的记录没有时长，只按步数折算 —— 这样「有记录的天数」和热力图颜色才对得上。 */
      day.score += r.skipped
        ? (Number(r.steps) || 0) / 100
        : (Number(r.dur) || 0) + ((Number(r.dur) || 0) ? 0 : (Number(r.steps) || 0) / 100);
      if (r.skipped) { o.skip++; return; }   /* 跳过的只计次数 */
      /* v197：pending（还没填运动后数据）不算「有详细数据」，单独列出来 */
      if (r.pending) { o.pending++; return; }
      o.realN++;
      o.dur += Number(r.dur) || 0;
      o.dist += moveStatKm(r);
      o.kcal += Number(r.kcal) || 0;
      o.distM += Number(r.distM) || 0;
      o.ropeCount += Number(r.count) || 0;
      o.sets += Number(r.sets) || 0;
      o.volume += moveStatVolume(r);
      const hr = Number(r.heart) || Number(r.heartAvg) || 0;
      if (hr) { o.heartSum += hr; o.heartN++; }
      if (Number(r.speed)) { o.speedSum += Number(r.speed); o.speedN++; }
      if (Number(r.cadence)) { o.cadSum += Number(r.cadence); o.cadN++; }
      if (Number(r.ropeRate)) { o.rateSum += Number(r.ropeRate); o.rateN++; }
      const pm = /^(\d+):([0-5]\d)$/.exec(String(r.pace || ''));
      if (pm) { o.paceSum += (+pm[1]) * 60 + (+pm[2]); o.paceN++; }
    });
    o.days = Object.keys(o.byDay).length;
    o.heartAvg = o.heartN ? Math.round(o.heartSum / o.heartN) : 0;
    o.speedAvg = o.speedN ? Math.round(o.speedSum / o.speedN * 10) / 10 : 0;
    o.cadAvg = o.cadN ? Math.round(o.cadSum / o.cadN) : 0;
    o.rateAvg = o.rateN ? Math.round(o.rateSum / o.rateN) : 0;
    if (o.paceN) {
      const s = Math.round(o.paceSum / o.paceN);
      o.pace = Math.floor(s / 60) + ':' + pad2(s % 60);
    } else {
      o.pace = '—';
    }
    return o;
  }

  function moveStatBuckets(list, from, to, metric) {
    const span = Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 86400000) + 1;
    if (from === to) {
      const arr = [];
      for (let i = 0; i < 12; i++) arr.push(0);
      list.forEach(function (r) { arr[Math.min(11, Math.floor((Number(r.hour) || 0) / 2))] += moveStatMetricVal(r, metric); });
      return { labels: MOVE_STAT_HLAB.slice(), values: arr, unit: '每 2 小时' };
    }
    if (span <= 31) {
      const vals = [], labs = [], at = {};
      for (let i = span - 1; i >= 0; i--) {
        const ds = fmt(addDays(new Date(to + 'T00:00:00'), -i));
        at[ds] = vals.length;
        vals.push(0);
        labs.push(ds.slice(5));
      }
      list.forEach(function (r) { if (at[r.d] !== undefined) vals[at[r.d]] += moveStatMetricVal(r, metric); });
      return { labels: labs, values: vals, unit: '每天' };
    }
    if (span <= 120) {
      const weeks = Math.ceil(span / 7), vals = [], labs = [];
      const start = new Date(from + 'T00:00:00');
      for (let i = 0; i < weeks; i++) { vals.push(0); labs.push('第' + (i + 1) + '周'); }
      list.forEach(function (r) {
        const w = Math.floor((new Date(r.d + 'T00:00:00') - start) / 86400000 / 7);
        vals[Math.max(0, Math.min(weeks - 1, w))] += moveStatMetricVal(r, metric);
      });
      return { labels: labs, values: vals, unit: '每周' };
    }
    const map = {};
    list.forEach(function (r) {
      const k = r.d.slice(0, 7);
      map[k] = (map[k] || 0) + moveStatMetricVal(r, metric);
    });
    const keys = Object.keys(map).sort();
    return { labels: keys.map(function (k) { return (+k.slice(5)) + ' 月'; }), values: keys.map(function (k) { return map[k]; }), unit: '每月' };
  }

  function moveStatLineSvg(vals, labels, opt) {
    const W = 1000, H = 300, P = { l: 54, r: 14, t: 16, b: 30 };
    const max = Math.max.apply(null, vals.concat([1]));
    const iw = W - P.l - P.r, ih = H - P.t - P.b, n = vals.length;
    const x = function (i) { return P.l + (n === 1 ? iw / 2 : i * iw / (n - 1)); };
    const y = function (v) { return P.t + ih - (v / max) * ih; };
    let g = '';
    for (let i = 0; i <= 3; i++) {
      const gy = P.t + ih * i / 3;
      g += '<line x1="' + P.l + '" y1="' + gy.toFixed(1) + '" x2="' + (W - P.r) + '" y2="' + gy.toFixed(1) + '" class="stt-grid" stroke-width="1"/>' +
        '<text x="' + (P.l - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" class="stt-ax">' + moveStatNum(max * (3 - i) / 3) + '</text>';
    }
    const pts = vals.map(function (v, i) { return x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
    const line = 'M' + pts.join(' L');
    const area = line + ' L' + x(n - 1).toFixed(1) + ' ' + (P.t + ih) + ' L' + x(0).toFixed(1) + ' ' + (P.t + ih) + ' Z';
    /* 半宽容器（统计页两栏）里按 1/10 分档会挤，调用方可传 labelStep */
    const step = (opt && opt.labelStep) || Math.max(1, Math.ceil(n / 10));
    let xl = '';
    labels.forEach(function (l, i) {
      if (i % step === 0 || i === n - 1) {
        xl += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="stt-ax">' + esc(l) + '</text>';
      }
    });
    const dots = n <= 40
      ? vals.map(function (v, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="2.4" fill="var(--accent)"/>'; }).join('')
      : '';
    return '<div class="stt-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="趋势图">' +
      g + '<path d="' + area + '" fill="rgba(220,38,38,.10)"/>' +
      '<path d="' + line + '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>' +
      dots + xl + '</svg></div>';
  }

  function moveStatMiniSvg(vals, color) {
    if (!vals.length) return '';
    const W = 200, H = 52, max = Math.max.apply(null, vals), min = Math.min.apply(null, vals);
    const rngv = Math.max(1, max - min);
    const pts = vals.map(function (v, i) {
      return ((i / Math.max(1, vals.length - 1)) * W).toFixed(1) + ' ' + (H - 4 - ((v - min) / rngv) * (H - 10)).toFixed(1);
    });
    return '<div class="stt-mini"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M' + pts.join(' L') + '" fill="none" stroke="' + color + '" stroke-width="1.8"/></svg></div>';
  }

  function moveStatBarsHtml(items, opt) {
    const o = opt || {};
    const max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));
    /* fill 模式：高度用百分比 —— 容器被拉多高，柱子就长多高，底部对齐不悬空。
       否则固定 px 的柱子在被拉高的栏里会「顶在上面 + 下方空一大片」。 */
    return '<div class="stt-bars' + (o.tight ? ' tight' : '') + (o.fill ? ' fill' : '') + '">' + items.map(function (x) {
      const hh = o.fill
        ? Math.max(2, Math.round(x.v / max * 100))
        : Math.max(2, Math.round(x.v / max * (o.h || 76)));
      return '<div class="stt-bar' + (x.hot ? ' hot' : '') + '">' +
        '<b>' + (x.v ? moveStatNum(x.v) : '') + '</b>' +
        '<i style="height:' + hh + (o.fill ? '%' : 'px') + ';' +
        (x.color ? 'background:' + x.color : '') + '"></i>' +
        '<span>' + esc(x.l) + '</span></div>';
    }).join('') + '</div>';
  }

  function moveStatRankHtml(items, unit) {
    const max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));
    return '<div class="stt-rank">' + items.map(function (x) {
      return '<div class="rk"><span class="nm">' + (x.icon ? x.icon + ' ' : '') + esc(x.l) + '</span>' +
        '<span class="tr"><span class="fl" style="width:' + Math.round(x.v / max * 100) + '%;background:' + (x.color || 'var(--text)') + '"></span></span>' +
        '<span class="vl">' + moveStatNum(x.v) + (unit || '') + (x.tag ? ' <i class="stt-tag">' + esc(x.tag) + '</i>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  function moveStatDistHtml(items, color) {
    const max = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));
    return '<div class="stt-dist">' + items.map(function (x) {
      return '<div class="dl"><span class="nm">' + esc(x.l) + '</span>' +
        '<span class="tr"><span class="fl" style="width:' + Math.round(x.v / max * 100) + '%;background:' + (x.color || color || 'var(--chart-2)') + '"></span></span>' +
        '<span class="vl">' + esc(x.t) + '</span></div>';
    }).join('') + '</div>';
  }

  function moveStatRingHtml(pct, color, lab) {
    const R = 32, C = 2 * Math.PI * R;
    return '<div class="stt-ring"><svg viewBox="0 0 78 78" aria-hidden="true">' +
      '<circle cx="39" cy="39" r="' + R + '" fill="none" stroke="var(--surface-3)" stroke-width="9"/>' +
      '<circle cx="39" cy="39" r="' + R + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="round" ' +
      'stroke-dasharray="' + (C * Math.max(0, Math.min(100, pct)) / 100).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 39 39)"/></svg>' +
      '<div class="rc"><b>' + Math.round(pct) + '%</b><span>' + esc(lab) + '</span></div></div>';
  }

  function moveStatKpiHtml(v, unit, label, delta) {
    return '<div class="stt-kpi"><b>' + v + (unit ? '<small>' + esc(unit) + '</small>' : '') + '</b>' +
      '<span>' + esc(label) + '</span>' + (delta || '') + '</div>';
  }

  function moveStatDeltaHtml(cur, prev, reverse) {
    if (V.moveStatRange === 'all' || !prev) return '';
    const p = (cur - prev) / prev * 100;
    if (!isFinite(p) || Math.abs(p) < 0.5 || Math.abs(p) > 300) return '';
    const up = p > 0;
    const good = reverse ? !up : up;
    return '<i class="stt-delta ' + (good ? 'up' : 'down') + '">' + (up ? '↑' : '↓') + Math.abs(p).toFixed(0) + '% 比上期</i>';
  }

  function moveStatMetrics(mode) {
    if (!mode) return [['count', '记录次数'], ['dur', '时长'], ['dist', '距离'], ['steps', '步数']];
    if (mode === 'steps') return [['steps', '步数'], ['distM', '补录距离'], ['count', '次数']];
    if (mode === 'rope') return [['count', '跳绳数'], ['dur', '时长']];
    if (mode === 'strength') return [['volume', '训练容量'], ['sets', '组数'], ['dur', '时长']];
    if (mode === 'ball') return [['dur', '时长'], ['kcal', '热量']];
    return [['dist', '距离'], ['dur', '时长'], ['kcal', '热量']];
  }

  function moveStatsHtml(m) {
    const all = moveRecords().filter(function (r) { return r && MOVE_TYPES[r.key]; });
    const sports = moveSports();
    const modeKey = (V.moveStatMode && MOVE_TYPES[V.moveStatMode]) ? V.moveStatMode : '';
    const T = modeKey ? MOVE_TYPES[modeKey] : null;
    const bd = moveStatBounds(V.moveStatRange, modeKey);
    const from = bd[0], to = bd[1];
    const base = modeKey ? all.filter(function (r) { return r.key === modeKey; }) : all;
    const list = base.filter(function (r) { return r.d >= from && r.d <= to; });
    const span = Math.round((new Date(to + 'T00:00:00') - new Date(from + 'T00:00:00')) / 86400000) + 1;
    const pTo = fmt(addDays(new Date(from + 'T00:00:00'), -1));
    const pFrom = fmt(addDays(new Date(from + 'T00:00:00'), -span));
    const prevList = base.filter(function (r) { return r.d >= pFrom && r.d <= pTo; });
    const A = moveStatAgg(list);
    const Pv = moveStatAgg(prevList);

    const metrics = moveStatMetrics(modeKey);
    let metric = V.moveStatMetric;
    if (metric === 'auto' || !metrics.some(function (x) { return x[0] === metric; })) metric = metrics[0][0];
    const metricName = (function () {
      const f = metrics.filter(function (x) { return x[0] === metric; })[0];
      return f ? f[1] : metrics[0][1];
    })();

    /* —— 工具条 —— */
    let h = '<section class="panel"><h3 class="mv-sec-title">数据统计</h3>' +
      '<p class="mv-sec-lead">先选运动模式，再看这个模式自己的指标、趋势和分布。卡片里改一条，这里立刻重算。</p>' +
      '<div class="stt-tool">' +
        '<div class="stt-chips">' +
          '<button type="button" class="stt-chip' + (modeKey ? '' : ' on') + '" data-act="move-stat-mode" data-v="">全部</button>' +
          Object.keys(MOVE_TYPES).map(function (k) {
            const t = MOVE_TYPES[k];
            /* 下线模式（游泳/瑜伽）只有存在历史记录时才占位置 */
            if (t.retired && !all.some(function (r) { return r.key === k; })) return '';
            /* v207：只列「用户真有的」模式 —— 之前列的是模式库全量：一个运动都没建也能看到
               7 个入口，点进去全是「这个周期还没有记录」（线上实测）。现在留两类：
               ① 已建的运动实例；② 有历史记录的模式（让老数据还能看）。 */
            if (!moveSports().some(function (sp) { return sp.key === k; }) &&
                !all.some(function (r) { return r.key === k; })) return '';
            return '<button type="button" class="stt-chip' + (modeKey === k ? ' on' : '') +
              '" data-act="move-stat-mode" data-v="' + k + '">' + esc(t.icon) + ' ' + esc(t.name) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="stt-chips">' +
          MOVE_STAT_RANGES.map(function (r) {
            return '<button type="button" class="stt-chip sm' + (V.moveStatRange === r[0] ? ' on' : '') +
              '" data-act="move-stat-range" data-v="' + r[0] + '">' + r[1] + '</button>';
          }).join('') +
        '</div>' +
        '<p class="stt-range">' + from + ' → ' + to +
          (A.skip ? ' · 其中 <b>' + A.skip + '</b> 次跳过了数据记录：只计次数，不计入时长、距离、心率等详细数据' : '') + '</p>' +
      '</div>';

    /* —— KPI —— */
    const stepSport = sports.filter(function (s) { return moveTargetOf(s).k === 'steps'; })[0];
    const stepBound = stepSport ? (Number(stepSport.tVal) || 10000) : 10000;
    const maxSteps = list.reduce(function (mx, r) { return Math.max(mx, Number(r.steps) || 0); }, 0);
    const days = A.days || 1;
    let kpis = '';
    if (!modeKey) {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '记录次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '运动时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(moveStatNum(A.dist), '公里', '总距离', moveStatDeltaHtml(A.dist, Pv.dist)) +
        moveStatKpiHtml(moveStatNum(A.kcal), '千卡', '热量消耗', moveStatDeltaHtml(A.kcal, Pv.kcal)) +
        moveStatKpiHtml(moveStatNum(A.steps), '步', '累计步数', moveStatDeltaHtml(A.steps, Pv.steps)) +
        moveStatKpiHtml(moveStatNum(A.days), '天', '有记录的天数', moveStatDeltaHtml(A.days, Pv.days));
    } else if (modeKey === 'steps') {
      kpis = moveStatKpiHtml(moveStatNum(A.steps), '步', '累计步数', moveStatDeltaHtml(A.steps, Pv.steps)) +
        (V.moveStatRange === 'today'
          ? (A.steps >= stepBound
              ? moveStatKpiHtml('已达标', '', '目标 ' + moveStatNum(stepBound) + ' 步', '')
              : moveStatKpiHtml(moveStatNum(stepBound - A.steps), '步', '距 ' + moveStatNum(stepBound) + ' 步还差', ''))
          : moveStatKpiHtml(moveStatNum(A.steps / days), '步', '日均步数', moveStatDeltaHtml(A.steps / days, Pv.steps / Math.max(1, Pv.days || 1)))) +
        moveStatKpiHtml(moveStatNum(A.days), '天', '有记录的天数', '') +
        moveStatKpiHtml((A.distM / 1000).toFixed(1), '公里', '补录距离合计', '') +
        moveStatKpiHtml(moveStatNum(maxSteps), '步', '单次最多', '') +
        moveStatKpiHtml(moveStatNum(A.realN), '次', '打卡次数', moveStatDeltaHtml(A.realN, Pv.realN));
    } else if (modeKey === 'run' || modeKey === 'walk') {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '记录次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.dist), '公里', '总距离', moveStatDeltaHtml(A.dist, Pv.dist)) +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '总时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(A.pace, '/公里', '平均配速', '') +
        moveStatKpiHtml(A.cadAvg || '—', '步/分', '平均步频', '') +
        moveStatKpiHtml(A.heartAvg || '—', 'bpm', '平均心率', '');
    } else if (modeKey === 'ride') {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '记录次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.dist), '公里', '总里程', moveStatDeltaHtml(A.dist, Pv.dist)) +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '总时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(A.speedAvg || '—', 'km/h', '平均速度', '') +
        moveStatKpiHtml(A.cadAvg || '—', 'rpm', '平均踏频', '') +
        moveStatKpiHtml(A.heartAvg || '—', 'bpm', '平均心率', '');
    } else if (modeKey === 'rope') {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '记录次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.ropeCount), '下', '累计跳绳数', moveStatDeltaHtml(A.ropeCount, Pv.ropeCount)) +
        moveStatKpiHtml(A.rateAvg || '—', '下/分', '平均跳频', '') +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '总时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(moveStatNum(list.reduce(function (mx, r) { return Math.max(mx, Number(r.count) || 0); }, 0)), '下', '单次最多', '') +
        moveStatKpiHtml(A.heartAvg || '—', 'bpm', '平均心率', '');
    } else if (modeKey === 'strength') {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '训练次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.sets), '组', '累计组数', moveStatDeltaHtml(A.sets, Pv.sets)) +
        moveStatKpiHtml(moveStatNum(A.volume), 'kg', '训练容量', moveStatDeltaHtml(A.volume, Pv.volume)) +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '总时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(A.heartAvg || '—', 'bpm', '平均心率', '') +
        moveStatKpiHtml(moveStatNum(A.kcal), '千卡', '热量消耗', moveStatDeltaHtml(A.kcal, Pv.kcal));
    } else {
      kpis = moveStatKpiHtml(moveStatNum(A.n), '次', '打球次数', moveStatDeltaHtml(A.n, Pv.n)) +
        moveStatKpiHtml(moveStatNum(A.dur), '分钟', '总时长', moveStatDeltaHtml(A.dur, Pv.dur)) +
        moveStatKpiHtml(A.heartAvg || '—', 'bpm', '平均心率', '') +
        moveStatKpiHtml(moveStatNum(A.kcal), '千卡', '热量消耗', moveStatDeltaHtml(A.kcal, Pv.kcal)) +
        moveStatKpiHtml(moveStatNum(A.n / Math.max(1, Math.ceil(days / 7))), '次', '周均次数', '') +
        moveStatKpiHtml(moveStatNum(A.realN), '次', '有详细数据', '');
    }
    h += '<div class="stt-kpis">' + kpis + '</div></section>';

    /* —— 趋势 —— */
    const bs = moveStatBuckets(list, from, to, metric);
    h += '<section class="panel">' +
      '<div class="stt-head"><div><h3 class="mv-sec-title">' +
        (modeKey ? esc(T.name) : '全部运动') + ' · ' + esc(metricName) + '趋势</h3>' +
        '<p class="mv-sec-lead">' + bs.unit + ' · 共 ' + bs.values.length + ' 个点' +
        (V.moveStatRange === 'today' ? '（今天的记录按 2 小时分段）' : '（≤31 天按日、≤120 天按周、更久按月）') + '</p></div>' +
        '<div class="stt-chips">' + metrics.map(function (x) {
          return '<button type="button" class="stt-chip sm' + (metric === x[0] ? ' on red' : '') +
            '" data-act="move-stat-metric" data-v="' + x[0] + '">' + x[1] + '</button>';
        }).join('') + '</div></div>' +
      (bs.values.some(function (v) { return v > 0; })
        ? moveStatLineSvg(bs.values, bs.labels)
        : '<p class="stt-none">这个周期还没有记录。</p>') +
    '</section>';

    /* —— 热力图 + 周内分布 —— */
    const heatDays = 126;   /* v195：18 周（陛下选的乙案） */
    const recentCut = fmt(addDays(new Date(), -(heatDays - 1)));
    const recentList = base.filter(function (r) { return r.d >= recentCut; });
    const recentAgg = moveStatAgg(recentList);
    const todayDs = fmt(new Date());
    let heatMax = 1;
    const heatVals = {};
    Object.keys(recentAgg.byDay).forEach(function (d) {
      const v = moveStatDayScore(recentAgg.byDay[d]);
      heatVals[d] = v;
      if (v > heatMax) heatMax = v;
    });
    const wdNames = ['一', '二', '三', '四', '五', '六', '日'];
    const tWd = (new Date().getDay() + 6) % 7;
    /* v195：格子展平成一串（CSS grid 用 grid-auto-flow:column 自动按列填 7 行），
       列宽随卡片宽度自适应 → 18 列正好排满右侧；原来每列一个 div + 固定 14px 格子会空一大块。 */
    let heatCells = '';
    const startHeat = addDays(new Date(), -(heatDays - 1));
    const startWd = (startHeat.getDay() + 6) % 7;
    const gridStart = addDays(startHeat, -startWd);
    for (let i = 0; i < heatDays + startWd; i++) {
      const d = addDays(gridStart, i), ds = fmt(d);
      const v = heatVals[ds] || 0;
      const t = v / heatMax;
      const bg = v <= 0 ? 'var(--surface-3)' : 'rgba(220,38,38,' + (0.12 + t * 0.72).toFixed(2) + ')';
      heatCells += '<i class="stt-cell' + (ds === todayDs ? ' m' : '') + '" style="background:' + bg +
        '" title="' + ds + ' · ' + (v ? moveStatNum(v) + ' 分钟' : '没有记录') + '"></i>';
    }
    /* 周内分布：近 8 周，每周一~周日「平均每天运动多少分钟」 */
    const wdSum = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 56; i++) {
      const d = addDays(new Date(), -i), ds = fmt(d);
      wdSum[(d.getDay() + 6) % 7] += moveStatDayScore(recentAgg.byDay[ds]);
    }
    const wdAvg = wdSum.map(function (s) { return s / 8; });
    h += '<div class="stt-grid2">' +
      '<section class="panel"><h3 class="mv-sec-title">月历热力图</h3>' +
        '<p class="mv-sec-lead">近 18 周 · 深色＝当天运动量大（分钟；纯步数的天按 100 步≈1 分钟折算）</p>' +
        '<div class="stt-heat"><div class="stt-wl">' +
          wdNames.map(function (x) { return '<span>' + x + '</span>'; }).join('') +
        '</div><div class="stt-hgrid">' + heatCells + '</div></div>' +
        '<p class="stt-legend">少' +
          ['rgba(220,38,38,.12)', 'rgba(220,38,38,.3)', 'rgba(220,38,38,.5)', 'rgba(220,38,38,.7)', 'rgba(220,38,38,.9)']
            .map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') +
          '多<span>描边那格是今天</span></p>' +
      '</section>' +
      '<section class="panel"><h3 class="mv-sec-title">周内分布</h3>' +
        '<p class="mv-sec-lead">近 8 周平均每天运动多少分钟 · 周' + wdNames[tWd] + ' 是今天</p>' +
        moveStatBarsHtml(wdAvg.map(function (v, i) {
          return { l: '周' + wdNames[i], v: Math.round(v * 10) / 10, hot: i === tWd };
        }), { h: 78 }) +
      '</section></div>';

    /* —— 时段 + 模式构成 / 本期对比 —— */
    h += '<div class="stt-grid2">' +
      '<section class="panel"><h3 class="mv-sec-title">时段分布</h3>' +
        '<p class="mv-sec-lead">按开始时间，每 2 小时一段</p>' +
        moveStatBarsHtml(A.hours.map(function (v, i) { return { l: MOVE_STAT_HLAB[i], v: v }; }), { h: 72, tight: true }) +
      '</section>';
    if (!modeKey) {
      const items = Object.keys(A.byMode).map(function (k) {
        return { l: MOVE_TYPES[k].name, icon: MOVE_TYPES[k].icon, v: A.byMode[k].n, color: MOVE_TYPES[k].color, tag: A.byMode[k].skip ? '跳 ' + A.byMode[k].skip : '' };
      }).sort(function (a, b) { return b.v - a.v; });
      h += '<section class="panel"><h3 class="mv-sec-title">模式构成</h3>' +
        '<p class="mv-sec-lead">按记录次数' + (A.skip ? ' · 「跳 N」表示该模式有 N 次跳过了数据记录' : '') + '</p>' +
        (items.length ? moveStatRankHtml(items, ' 次') : '<p class="stt-none">这个周期还没有记录。</p>') +
      '</section>';
    } else {
      const pickVal = function (o) {
        if (modeKey === 'steps') return o.steps;
        if (modeKey === 'strength') return o.volume;
        if (modeKey === 'rope') return o.ropeCount;
        return o.dur || o.n;
      };
      const a1 = pickVal(A), a2 = pickVal(Pv);
      const unit = modeKey === 'steps' ? ' 步' : (modeKey === 'strength' ? ' kg' : (modeKey === 'rope' ? ' 下' : ' 分钟'));
      const chg = a2 > 0 ? ((a1 - a2) / a2 * 100) : 0;
      h += '<section class="panel"><h3 class="mv-sec-title">本期 vs 上期</h3>' +
        '<p class="mv-sec-lead">' + esc(T.name) + ' · 与上一个同长度周期比（' + pFrom + ' → ' + pTo + '）</p>' +
        '<div class="stt-rank">' +
          '<div class="rk"><span class="nm">本期</span><span class="tr"><span class="fl" style="width:' +
            Math.round(a1 / Math.max(1, a1, a2) * 100) + '%;background:var(--accent)"></span></span>' +
            '<span class="vl">' + moveStatNum(a1) + unit + '</span></div>' +
          '<div class="rk"><span class="nm">上期</span><span class="tr"><span class="fl" style="width:' +
            Math.round(a2 / Math.max(1, a1, a2) * 100) + '%;background:var(--chart-3)"></span></span>' +
            '<span class="vl">' + moveStatNum(a2) + unit + '</span></div>' +
          '<div class="rk"><span class="nm">变化</span><span class="tr" style="background:transparent"></span>' +
            '<span class="vl">' + (a2 > 0 ? (chg >= 0 ? '+' : '') + chg.toFixed(0) + '%' : '—') + '</span></div>' +
        '</div></section>';
    }
    h += '</div>';

    /* —— 专项 —— */
    const cards = [];
    const realList = list.filter(function (r) { return !r.skipped; });
    /* 全部模式下只给「本周期真的有记录」的模式出专项卡，否则跳绳/球类这些没练的日子会挂一堆空卡 */
    const hasMode = function (k) { return list.some(function (r) { return r.key === k; }); };
    /* 近 14 天逐日步数（步数相关都用得到） */
    const last14 = [];
    for (let i = 13; i >= 0; i--) {
      const ds = fmt(addDays(new Date(), -i));
      last14.push({ d: ds, v: (A.byDay[ds] ? A.byDay[ds].steps : 0) });
    }
    if (modeKey === 'steps' || (!modeKey && hasMode('steps'))) {
      const stepsBase = modeKey === 'steps' ? base : all.filter(function (r) { return r.key === 'steps'; });
      const cut = fmt(addDays(new Date(), -13));
      const perDay = {};
      stepsBase.forEach(function (r) {
        if (r.d < cut) return;
        perDay[r.d] = (perDay[r.d] || 0) + (Number(r.steps) || 0);
      });
      const vals = Object.keys(perDay).map(function (k) { return perDay[k]; });
      const tiers = [
        { l: '<5 千', lo: 0, hi: 5000 }, { l: '5–8 千', lo: 5000, hi: 8000 },
        { l: '8–10 千', lo: 8000, hi: 10000 }, { l: '10–15 千', lo: 10000, hi: 15000 },
        { l: '>15 千', lo: 15000, hi: 1e9 }
      ].map(function (t) {
        const n = vals.filter(function (v) { return v > 0 && v >= t.lo && v < t.hi; }).length;
        return { l: t.l, v: n, t: n + ' 天' };
      });
      const metN = vals.filter(function (v) { return v >= stepBound; }).length;
      const hasN = vals.filter(function (v) { return v > 0; }).length;
      cards.push('<div class="stt-spec"><h4>👟 步数档位（近 14 天）</h4>' + moveStatDistHtml(tiers) + '</div>');
      cards.push('<div class="stt-spec"><h4>🎯 达标情况</h4><div class="stt-ringbox">' +
        moveStatRingHtml(hasN ? metN / hasN * 100 : 0, 'var(--accent)', '达标') +
        '<div><div class="kv"><span>达标天数</span><b>' + metN + ' / ' + (hasN || 0) + ' 天</b></div>' +
        '<div class="kv"><span>日均</span><b>' + moveStatNum(hasN ? vals.reduce(function (s, v) { return s + v; }, 0) / hasN : 0) + ' 步</b></div>' +
        '<div class="kv"><span>最高单日</span><b>' + moveStatNum(vals.length ? Math.max.apply(null, vals) : 0) + ' 步</b></div></div>' +
      '</div></div>');
      cards.push('<div class="stt-spec"><h4>📈 近 14 天步数</h4>' +
        moveStatMiniSvg(last14.map(function (x) { return x.v; }), 'var(--accent)') +
        '<div class="kv"><span>补录距离</span><b>' + (A.distM / 1000).toFixed(2) + ' 公里</b></div>' +
      '</div>');
    }
    if (modeKey === 'run' || modeKey === 'walk' || (!modeKey && (hasMode('run') || hasMode('walk')))) {
      const paces = realList.filter(function (r) { return /^\d+:[0-5]\d$/.test(String(r.pace || '')); });
      const secs = paces.map(function (r) {
        const p = String(r.pace).split(':');
        return (+p[0]) * 60 + (+p[1]);
      });
      const zones = [0, 0, 0, 0];
      realList.forEach(function (r) {
        const hre = Number(r.heart) || 0;
        if (!hre) return;
        if (hre < 130) zones[0]++; else if (hre < 145) zones[1]++; else if (hre < 158) zones[2]++; else zones[3]++;
      });
      cards.push('<div class="stt-spec"><h4>⏱️ 配速趋势（越往下越快）</h4>' +
        moveStatMiniSvg(secs.slice(-14).map(function (s) { return -s; }), 'var(--text)') +
        '<div class="kv"><span>平均配速</span><b>' + A.pace + ' /公里</b></div>' +
        '<div class="kv"><span>最快一次</span><b>' + (secs.length
          ? (function () { const s = Math.min.apply(null, secs); return Math.floor(s / 60) + ':' + pad2(s % 60); })()
          : '—') + '</b></div></div>');
      cards.push('<div class="stt-spec"><h4>❤️ 心率区间</h4>' + moveStatDistHtml([
        { l: '轻松 <130', v: zones[0], t: zones[0] + ' 次' },
        { l: '有氧 130–144', v: zones[1], t: zones[1] + ' 次' },
        { l: '阈值 145–157', v: zones[2], t: zones[2] + ' 次' },
        { l: '无氧 ≥158', v: zones[3], t: zones[3] + ' 次' }
      ]) + '</div>');
      if (!modeKey) {
        const strides = realList.filter(function (r) { return Number(r.stride); });
        cards.push('<div class="stt-spec"><h4>👟 步频 / 步幅</h4>' +
          '<div class="kv"><span>平均步频</span><b>' + (A.cadAvg || '—') + ' 步/分</b></div>' +
          '<div class="kv"><span>平均步幅</span><b>' + (strides.length
            ? Math.round(strides.reduce(function (s, r) { return s + Number(r.stride); }, 0) / strides.length)
            : '—') + ' 厘米</b></div></div>');
      }
    }
    if (modeKey === 'ride' || (!modeKey && hasMode('ride'))) {
      const sp = realList.filter(function (r) { return Number(r.speed); }).map(function (r) { return Number(r.speed); });
      const km = realList.map(function (r) { return moveStatKm(r); });
      cards.push('<div class="stt-spec"><h4>🚴 速度趋势（km/h）</h4>' + moveStatMiniSvg(sp.slice(-14), '#5b7fb3') +
        '<div class="kv"><span>平均速度</span><b>' + (A.speedAvg || '—') + ' km/h</b></div>' +
        '<div class="kv"><span>平均踏频</span><b>' + (A.cadAvg || '—') + ' rpm</b></div></div>');
      cards.push('<div class="stt-spec"><h4>📍 里程分布</h4>' + moveStatDistHtml([
        { l: '<10 km', v: km.filter(function (x) { return x < 10; }).length, t: km.filter(function (x) { return x < 10; }).length + ' 次' },
        { l: '10–20', v: km.filter(function (x) { return x >= 10 && x < 20; }).length, t: km.filter(function (x) { return x >= 10 && x < 20; }).length + ' 次' },
        { l: '20–30', v: km.filter(function (x) { return x >= 20 && x < 30; }).length, t: km.filter(function (x) { return x >= 20 && x < 30; }).length + ' 次' },
        { l: '≥30 km', v: km.filter(function (x) { return x >= 30; }).length, t: km.filter(function (x) { return x >= 30; }).length + ' 次' }
      ], '#5b7fb3') + '</div>');
    }
    if (modeKey === 'rope' || (!modeKey && hasMode('rope'))) {
      const rates = realList.filter(function (r) { return Number(r.ropeRate); }).map(function (r) { return Number(r.ropeRate); });
      const tiers = [
        { l: '<1 千', lo: 0, hi: 1000 }, { l: '1–2 千', lo: 1000, hi: 2000 },
        { l: '2–3 千', lo: 2000, hi: 3000 }, { l: '≥3 千', lo: 3000, hi: 1e9 }
      ].map(function (t) {
        const n = realList.filter(function (r) { return (Number(r.count) || 0) >= t.lo && (Number(r.count) || 0) < t.hi; }).length;
        return { l: t.l, v: n, t: n + ' 次' };
      });
      cards.push('<div class="stt-spec"><h4>🪢 跳频趋势（下/分）</h4>' + moveStatMiniSvg(rates.slice(-14), '#c07a3a') +
        '<div class="kv"><span>平均跳频</span><b>' + (A.rateAvg || '—') + ' 下/分</b></div>' +
        '<div class="kv"><span>累计跳绳</span><b>' + moveStatNum(A.ropeCount) + ' 下</b></div></div>');
      cards.push('<div class="stt-spec"><h4>🔢 单次数量分布</h4>' + moveStatDistHtml(tiers, '#c07a3a') + '</div>');
    }
    if (modeKey === 'strength' || (!modeKey && hasMode('strength'))) {
      const vol = realList.map(function (r) { return moveStatVolume(r); });
      const rests = realList.filter(function (r) { return Number(r.rest); }).map(function (r) { return Number(r.rest); });
      const wts = realList.filter(function (r) { return Number(r.weight); }).map(function (r) { return Number(r.weight); });
      cards.push('<div class="stt-spec"><h4>🏋️ 训练容量趋势（kg）</h4>' + moveStatMiniSvg(vol.slice(-14), '#8a6a3a') +
        '<div class="kv"><span>本期容量</span><b>' + moveStatNum(A.volume) + ' kg</b></div>' +
        '<div class="kv"><span>单次最大</span><b>' + moveStatNum(vol.length ? Math.max.apply(null, vol) : 0) + ' kg</b></div></div>');
      cards.push('<div class="stt-spec"><h4>⏸️ 组间休息 / 负重</h4>' +
        '<div class="kv"><span>平均组间休息</span><b>' + (rests.length ? Math.round(rests.reduce(function (s, v) { return s + v; }, 0) / rests.length) : '—') + ' 秒</b></div>' +
        '<div class="kv"><span>平均负重</span><b>' + (wts.length ? Math.round(wts.reduce(function (s, v) { return s + v; }, 0) / wts.length) : '—') + ' kg</b></div>' +
        '<div class="kv"><span>累计组数</span><b>' + moveStatNum(A.sets) + ' 组</b></div></div>');
    }
    if (modeKey === 'ball' || (!modeKey && hasMode('ball'))) {
      const zone = {};
      realList.forEach(function (r) { if (r.hrZone) zone[r.hrZone] = (zone[r.hrZone] || 0) + 1; });
      const zk = Object.keys(zone);
      const avgs = realList.filter(function (r) { return Number(r.heartAvg); }).map(function (r) { return Number(r.heartAvg); });
      cards.push('<div class="stt-spec"><h4>❤️ 心率区间构成</h4>' +
        (zk.length ? moveStatDistHtml(zk.map(function (k) { return { l: k, v: zone[k], t: zone[k] + ' 次' }; }), '#a35b7a')
          : '<p class="stt-none">还没有记录心率区间。</p>') +
        '<div class="kv"><span>平均心率</span><b>' + (A.heartAvg || '—') + ' bpm</b></div></div>');
      cards.push('<div class="stt-spec"><h4>📈 平均心率趋势</h4>' + moveStatMiniSvg(avgs.slice(-14), '#a35b7a') +
        '<div class="kv"><span>最高一次</span><b>' + (avgs.length ? Math.max.apply(null, avgs) : '—') + ' bpm</b></div></div>');
    }
    if (modeKey) {
      const durs = realList.map(function (r) { return Number(r.dur) || 0; });
      cards.push('<div class="stt-spec"><h4>📊 单次时长分布</h4>' + moveStatDistHtml([
        { l: '<30 分', v: durs.filter(function (v) { return v > 0 && v < 30; }).length, t: durs.filter(function (v) { return v > 0 && v < 30; }).length + ' 次' },
        { l: '30–60', v: durs.filter(function (v) { return v >= 30 && v < 60; }).length, t: durs.filter(function (v) { return v >= 30 && v < 60; }).length + ' 次' },
        { l: '60–90', v: durs.filter(function (v) { return v >= 60 && v < 90; }).length, t: durs.filter(function (v) { return v >= 60 && v < 90; }).length + ' 次' },
        { l: '≥90 分', v: durs.filter(function (v) { return v >= 90; }).length, t: durs.filter(function (v) { return v >= 90; }).length + ' 次' }
      ], T.color) + '</div>');
    }
    if (cards.length) {
      h += '<section class="panel"><h3 class="mv-sec-title">专项数据</h3>' +
        '<p class="mv-sec-lead">' + (modeKey
          ? esc(T.name) + ' 支持的字段：' + (T.fields || []).map(function (f) { return MOVE_FIELD_CN[f.k] || f.n; }).join(' / ')
          : '只显示本周期有记录的模式（步数 / 跑步 / 骑行 / 跳绳 / 力量 / 球类）') + '</p>' +
        '<div class="stt-specs">' + cards.join('') + '</div></section>';
    }

    /* —— 记录质量 + 最近记录 —— */
    let streak = 0;
    for (let i = 0; i < 200; i++) {
      const ds = fmt(addDays(new Date(), -i));
      const has = base.some(function (r) { return r.d === ds; });
      if (has) streak++;
      else if (i > 0 || !has) break;
    }
    const skipPct = A.n ? Math.round(A.skip / A.n * 100) : 0;
    const recent = list.slice().sort(function (x, y) {
      const kx = x.d + (x.at || ''), ky = y.d + (y.at || '');
      return kx < ky ? -1 : (kx > ky ? 1 : 0);
    }).slice(-8).reverse();
    h += '<div class="stt-grid2">' +
      '<section class="panel"><h3 class="mv-sec-title">记录质量</h3>' +
        '<p class="mv-sec-lead">有多少次跳过了记录</p>' +
        '<div class="stt-q">' +
          '<div class="q"><span>记录总数</span><b>' + A.n + ' 次</b></div>' +
          '<div class="q"><span>有详细数据</span><b>' + A.realN + ' 次</b></div>' +
          '<div class="q"><span>跳过未记录</span><b>' + A.skip + ' 次' +
            (skipPct ? ' <i class="stt-tag">' + skipPct + '%</i>' : '') + '</b></div>' +
          '<div class="q"><span>还没填数据</span><b>' + A.pending + ' 次</b></div>' +
          '<div class="q"><span>当前连续有记录</span><b>' + streak + ' 天</b></div>' +
          '<div class="q"><span>有记录的天数</span><b>' + A.days + ' 天</b></div>' +
        '</div></section>' +
      '<section class="panel"><h3 class="mv-sec-title">最近记录</h3>' +
        '<p class="mv-sec-lead">' + (modeKey ? esc(T.name) : '全部模式') + ' · 最近 8 条</p>' +
        (recent.length ? '<div class="stt-recs">' + recent.map(function (r) {
          const TT = MOVE_TYPES[r.key];
          const bits = [];
          if (Number(r.steps)) bits.push(moveStatNum(r.steps) + ' 步');
          if (Number(r.dur)) bits.push(r.dur + ' 分钟');
          if (Number(r.dist)) bits.push((Math.round(moveStatKm(r) * 10) / 10) + ' 公里');
          if (Number(r.count)) bits.push(moveStatNum(r.count) + ' 下');
          if (r.pace) bits.push(r.pace + ' /公里');
          if (Number(r.distM)) bits.push('距离 ' + moveStatNum(r.distM) + ' 米');
          return '<div class="rr"><span class="ic">' + esc(TT.icon) + '</span>' +
            '<span class="dd">' + esc(r.d.slice(5)) + ' ' + esc(moveRecHM(r)) + '</span>' +
            '<span class="vv">' + esc(r.skipped ? '跳过未记录' : (bits.join(' · ') || '无详细数据')) + '</span>' +
            '<span class="nm">' + esc(TT.name) + '</span></div>';
        }).join('') + '</div>' : '<p class="stt-none">这个周期还没有记录。</p>') +
      '</section></div>';

    if (sports.length === 0) {
      h += '<p class="mv-sec-lead" style="margin-top:12px">还没有运动实例，先点「＋ 新建运动」添加一项。</p>';
    }
    return h;
  }

  function moveNotifyHtml(m) {
    /* v216：实例通知设置的真源在板块矩阵——打开运动页就拉一次（弹窗初值要用） */
    if (m.notify !== false && V.notifyRoute === undefined) notifyRouteLoad();
    /* v177：渠道选择不再放这里（新建 / 编辑运动弹窗里已经选过，页面重复）。
       这里只留总开关与提醒场景；渠道到底能不能收到，取决于「配置」页里的真实配置，
       勾选时弹窗会当场检测并提示。 */
    return '<section class="panel"><h3 class="mv-sec-title">运动提醒</h3>' +
      '<p class="mv-sec-lead">提醒渠道在「新建 / 编辑运动」里选择，这里只设置提醒场景。</p>' +
      '<form id="move-notify-form">' +
        '<div class="mv-toggle-row"><div><b>开启运动提醒</b><small>关闭后不推送任何运动通知</small></div>' +
          '<label class="w-switch"><input type="checkbox" name="notify"' + (m.notify !== false ? ' checked' : '') + '><i></i></label></div>' +
        /* v216：撤掉三个「提醒场景」勾选框——后端从未实现（notifyScenes 全项目只有前端写入），
           留着就是假的承诺。到点提醒真实存在；周报等真做时再给入口。 */
        '<div id="move-notify-body"' + (m.notify !== false ? '' : ' class="w-notify-off"') + '>' +
          '<p class="w-freq-note">每个运动的开关与渠道在「新建 / 编辑运动」里设置；' +
            '渠道与「通知路由」页是同一份设置，两边改都生效。</p>' +
        '</div>' +
        '<div class="w-save"><button type="submit" class="btn primary">保存提醒设置</button></div>' +
      '</form>' +
    '</section>';
  }

  function viewMove() {
    const m = moveModule();
    return '<div class="move-page">' +
      moveHead(m) +
      moveSportsHtml(m) +
      moveStatsHtml(m) +
      moveNotifyHtml(m) +
    '</div>';
  }

  function bindMovePage() {
    const nf = $('#move-notify-form');
    if (nf) {
      const sw = nf.querySelector('[name="notify"]');
      if (sw) sw.addEventListener('change', function () {
        const body = $('#move-notify-body');
        if (body) body.classList.toggle('w-notify-off', !sw.checked);
      });
      nf.querySelectorAll('[name="channels"]').forEach(function (box) {
        box.addEventListener('change', function () { box.closest('.mv-chan').classList.toggle('on', box.checked); });
      });
    }
  }

  async function moveLoadChanCfg() {
    if (moveChanLoading || moveChanCfg) return;
    if (V.mode === 'landing' || !V.cloud.available || !V.cloud.user) {
      moveChanCfg = { push: null, mail: null, offline: true };
      return;
    }
    moveChanLoading = true;
    const out = { push: null, mail: null, offline: false };
    try {
      const r = await cloudApi('push_status');
      out.push = {
        enabled: !!(r && r.enabled),
        webhook: (r && typeof r.webhook === 'string') ? r.webhook : ''
      };
    } catch (e) { out.push = null; }
    try {
      const r = await cloudApi('mail_status');
      const c = (r && r.config && typeof r.config === 'object') ? r.config : {};
      out.mail = {
        enabled: !!c.enabled,
        host: String(c.host || ''),
        user: String(c.user || ''),
        hasSecret: !!c.hasSecret
      };
    } catch (e) { out.mail = null; }
    moveChanCfg = out;
    moveChanLoading = false;
    /* 配置拿到后，把弹窗里的渠道提示就地刷新一遍（用户可能已经看到「正在检测」） */
    if (moveChanTipRefresher) moveChanTipRefresher();
  }

  function moveChanState(key) {
    if (key === 'browser') {
      if (typeof Notification === 'undefined') {
        return { ok: false, reason: '这个浏览器不支持系统通知，换 Chrome / Edge 试试' };
      }
      const p = Notification.permission;
      if (p === 'granted') return { ok: true };
      if (p === 'denied') return { ok: false, reason: '被系统拦截了，请到浏览器设置里允许本站通知' };
      return { ok: false, reason: '还没开启，请到「配置」页的通知配置里开启' };
    }
    if (!moveChanCfg) return { ok: false, pending: true, reason: '正在检测配置…' };
    if (moveChanCfg.offline) return { ok: false, reason: '现在是本地模式，登录账号后才可用' };
    if (key === 'wecom') {
      const p = moveChanCfg.push;
      if (!p) return { ok: false, reason: '拿不到配置，请到「配置」页保存一次机器人地址' };
      if (p.enabled && p.webhook) return { ok: true };
      return { ok: false, reason: '还没配置机器人地址，请到「配置」页的通知配置里填写' };
    }
    if (key === 'mail') {
      const c = moveChanCfg.mail;
      if (!c) return { ok: false, reason: '拿不到配置，请到「配置」页保存一次邮箱设置' };
      if (c.enabled && c.host && c.user && c.hasSecret) return { ok: true };
      return { ok: false, reason: '还没配置邮箱与授权码，请到「配置」页的通知配置里填写' };
    }
    if (['dingtalk', 'feishu', 'scmax'].indexOf(key) >= 0) {
      /* F2：三新渠道复用通知域同一状态源（F1 notify_secret_status 只读布尔） */
      const fn = (LB.ui && LB.ui.notify && LB.ui.notify.notifyChannelState) ? LB.ui.notify.notifyChannelState : null;
      if (!fn) return { ok: false, pending: true, reason: '正在检测配置…' };
      const st = fn(key);
      if (st && st.pending) {
        const load = LB.ui.notify.nrdLoadSecretStatus;
        if (typeof load === 'function') {
          load().then(function () {
            if (moveChanTipRefresher) { try { moveChanTipRefresher(); } catch (e) {} }
          }).catch(function () {});
        }
      }
      if (st && st.pending) return { ok: false, pending: true, reason: st.reason || '正在检测配置…' };
      return st || { ok: false, reason: '凭证未配置' };
    }
    return { ok: true };
  }

  function moveSportModal(id) {
    /* 每次打开都重新探一次：用户可能刚在配置页开通过渠道 */
    moveChanCfg = null;
    moveLoadChanCfg();
    const editing = moveSportById(id);
    const key = editing ? editing.key : 'steps';
    /* v179：只列可用的 7 种模式。若在编辑一条已下线的历史运动（游泳/瑜伽），
       把它补进网格并标「已下线」，否则当前选中项会看不见。 */
    const pick = MOVE_PICKABLE.slice();
    if (editing && MOVE_TYPES[editing.key] && MOVE_TYPES[editing.key].retired && pick.indexOf(editing.key) < 0) {
      pick.push(editing.key);
    }
    const grid = pick.map(function (k) {
      const T = MOVE_TYPES[k];
      /* v183：编辑时类型锁定 —— 只有当前类型可选，其余灰掉 */
      const dis = editing && k !== key;
      return '<div class="sp-opt' + (key === k ? ' on' : '') + (dis ? ' dis' : '') + '" data-k="' + k + '"' +
        (dis ? ' aria-disabled="true" title="运动类型建好后不能改，需要别的运动请新建一个"' : '') + '>' +
        '<span class="ci">' + T.icon + '</span>' + esc(T.name) +
        (T.retired ? '<small class="sp-retired">已下线</small>' : '') + '</div>';
    }).join('');
    openModal(
      '<form class="modal-card" id="move-sport-form" data-id="' + esc(editing ? editing.id : '') + '">' +
        '<h3>' + (editing ? '编辑运动' : '新建运动') + '</h3>' +
        '<span class="f-label">' + (editing ? '运动类型 🔒' : '选择运动模式') + '</span>' +
        '<div class="sp-grid">' + grid + '</div>' +
        (editing ? '<p class="sp-hint sp-locked">🔒 运动类型建好后不能修改。如果需要其他运动，请新建一个运动。</p>' : '') +
        '<div id="move-sport-body"></div>' +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">' + (editing ? '保存修改' : '添加运动') + '</button>' +
        '</div>' +
      '</form>');
    bindMoveSportForm(editing);
  }

  function bindMoveSportForm(init) {
    const form = $('#move-sport-form');
    if (!form) return;
    const grid = form.querySelector('.sp-grid');
    let curKey = init ? init.key : 'steps';
    let tIdx = init ? (init.tIdx || 0) : 0;
    let tVal = init ? (init.tVal || MOVE_TYPES[curKey].targets[0].def) : MOVE_TYPES[curKey].targets[0].def;
    let freqKind = init ? init.freqKind : 'daily';
    let freqN = init ? (init.freqN || 1) : 1;
    let perDay = init ? (init.perDay || 1) : 1;
    let weekSel = init ? (init.weekSel || []).slice() : [new Date().getDay()];
    let recMode = init ? (init.recMode || 'manual') : 'manual';
    let fixedSteps = init ? (init.fixedSteps || 1000) : 1000;
    /* v238：提醒时间矩阵——times 数组（旧 startTime 单值回落）；每日步数不用 */
    let spTimes = init && Array.isArray(init.times)
      ? init.times.filter(function (t) { return /^\d{2}:\d{2}$/.test(String(t)); })
      : (init && init.startTime ? [String(init.startTime)] : []);
    /* v185：勾选状态改成严格判断 —— 先把该模式的全部字段置为「未勾」，
       再把存档里明确勾上的置回 true。
       原来只往 fieldOn 里塞 true、渲染时用「不等于 false 就算勾上」，
       编辑老运动时存档里没出现的字段（undefined）就被当成勾中了：
       表现为「全部取消 → 保存 → 重开又全勾上」。 */
    const fieldOn = {};
    MOVE_TYPES[curKey].fields.forEach(function (f) { fieldOn[f.k] = false; });
    if (init) {
      (Array.isArray(init.fields) ? init.fields : []).forEach(function (k) {
        if (k in fieldOn) fieldOn[k] = true;
      });
    } else {
      MOVE_TYPES[curKey].fields.forEach(function (f) { fieldOn[f.k] = true; });
    }
    let strokePick = (init && init.strokePick) || '自由泳';
    /* v178：通知开关与渠道都按「这个运动」自己存。
       编辑老运动（还没有 channels 字段）时，回落到模块级渠道。 */
    /* v216：实例通知设置的真源是板块矩阵 move.instances；没存过回落旧快照值（兼容） */
    const _inst = init ? notifyMoveInstance(init.id) : null;
    let notifyOn = _inst ? !!_inst.on : (init ? (init.notifyOn !== false) : true);
    let notifyNote = init ? String(init.notifyNote || '') : '';
    let chanSel = _inst && _inst.channels
      ? Object.keys(_inst.channels).filter(function (k) { return _inst.channels[k]; })
      : (init && Array.isArray(init.channels))
      ? init.channels.slice()
      : (moveModule().notifyChannels || ['browser']).slice();

    function renderBody() {
      const T = MOVE_TYPES[curKey];
      const TGT = T.targets;
      const isSteps = curKey === 'steps';
      if (!(tIdx >= 0 && tIdx < TGT.length)) tIdx = 0;
      const tf = TGT[tIdx];
      const box = $('#move-sport-body');
      let h = '';
      h += '<span class="f-label">运动说明</span>';
      h += '<div class="sp-desc">' + esc(T.icon) + ' ' + esc(T.desc) + '</div>';
      h += '<span class="f-label">目标</span>';
      if (TGT.length > 1) {
        h += '<div class="sp-trow"><select id="sp-target">' + TGT.map(function (t, i) {
          return '<option value="' + i + '"' + (i === tIdx ? ' selected' : '') + '>' + esc(t.label) + '</option>';
        }).join('') + '</select>' +
          '<input type="number" id="sp-tval" min="1" value="' + tVal + '"><span class="u">' + esc(tf.unit) + '</span></div>';
      } else {
        h += '<div class="sp-tlbl">' + esc(tf.label) + '</div>' +
          '<div class="sp-trow"><input type="number" id="sp-tval" min="1" value="' + tVal + '"><span class="u">' + esc(tf.unit) + '</span></div>';
      }
      h += '<span class="f-label">运动频率</span>';
      h += '<div class="sp-freq">' + MOVE_FREQ.map(function (f) {
        return '<div class="sp-freq-opt' + (freqKind === f[0] ? ' on' : '') + '" data-fk2="' + f[0] + '">' + f[1] + '</div>';
      }).join('') + '</div>';
      /* v184：每日步数是独立的运动类型，不设「每天做几次」——
         它的完成度只看累计步数 ÷ 目标步数，点几次都不影响判定。 */
      if (freqKind === 'daily') {
        if (!isSteps) {
          h += '<div class="sp-nrow"><span class="lbl">每天</span><input type="number" id="sp-freqn" min="1" max="99" value="' + freqN + '"><span class="u">次</span></div>';
        }
      } else {
        h += '<div class="sp-week" id="sp-week">' + MOVE_WEEK.map(function (w) {
          return '<button type="button" data-d="' + w[0] + '" class="' + (weekSel.indexOf(w[0]) >= 0 ? 'on' : '') + '">' + w[1] + '</button>';
        }).join('') + '</div>';
        if (!isSteps) {
          h += '<div class="sp-nrow"><span class="lbl">每个选中的日子做</span><input type="number" id="sp-perday" min="1" max="99" value="' + perDay + '"><span class="u">次</span></div>';
        }
        h += '<p class="sp-hint">' + (isSteps
          ? '勾选哪几天就只在这些天记步数；没勾的日子算按计划休息，不计入未达标。'
          : '勾选哪几天就是每周哪几天运动；再填每个执行日要做几次。没勾的日子算按计划休息，不计入未达标。') + '</p>';
      }
      /* v238：提醒时间矩阵（每日步数全天统计，不需要）——
         每天 N 次 = N 行；每周选天 × 每选中日 N 次 = 单组 N 行，所有选中日共用 */
      if (!isSteps) {
        const need = freqKind === 'daily' ? Math.max(1, freqN) : Math.max(1, perDay);
        while (spTimes.length < need) spTimes.push('');
        h += '<span class="f-label">提醒时间矩阵 <small style="color:var(--muted);font-weight:400">' +
          (freqKind === 'daily' ? '每天 ' + need + ' 次 = ' + need + ' 行' : '所有选中日共用这一组时间 · 共 ' + need + ' 趟') + '</small></span>';
        h += '<div class="time-slots" id="sp-times">' + spTimes.slice(0, need).map(function (t, i) {
          return '<div class="sp-trow"><span class="lbl" style="font-size:11.5px;color:var(--muted);min-width:52px">第 ' + (i + 1) + ' 趟</span>' +
            '<input type="time" data-sp-time="' + i + '" value="' + esc(t) + '" style="flex:1"></div>';
        }).join('') + '</div>';
        h += '<p class="sp-hint">填了到点会提醒你来运动；某一行留空＝那一趟不提醒只打卡。</p>';
      }
      if (T.recordMode) {
        /* v185：记录方式建好后锁定 —— 与 v183 的运动类型同款手法。
           编辑时把「另一种」置灰不可点，误点只给提示不切换；
           锁的是「选哪一种」，固定步数的数值仍可改。 */
        const lockMode = !!init;
        h += '<span class="f-label">记录方式' + (lockMode ? ' 🔒' : '') + '</span>';
        h += '<div class="sp-rec">' +
          '<div class="sp-rec-opt' + (recMode === 'manual' ? ' on' : '') + (lockMode && recMode !== 'manual' ? ' locked' : '') + '" data-rm="manual"' +
            (lockMode && recMode !== 'manual' ? ' aria-disabled="true"' : '') + '><div class="t"><span class="dot"></span>手动输入今日步数</div><div class="d">打卡时填今天走了多少步</div></div>' +
          '<div class="sp-rec-opt' + (recMode === 'fixed' ? ' on' : '') + (lockMode && recMode !== 'fixed' ? ' locked' : '') + '" data-rm="fixed"' +
            (lockMode && recMode !== 'fixed' ? ' aria-disabled="true"' : '') + '><div class="t"><span class="dot"></span>每次记录固定步数</div><div class="d">点一次按固定步数累加</div></div>' +
          '</div>';
        if (lockMode) {
          h += '<p class="sp-hint sp-locked">🔒 记录方式建好后不能修改。如果想换一种，请新建一个运动。</p>';
        }
        if (recMode === 'fixed') {
          h += '<div class="sp-fixed"><span class="lbl">每次记录</span><input type="number" id="sp-fixed" min="1" value="' + fixedSteps + '"><span class="u">步</span></div>';
        }
      }
      h += '<span class="f-label">运动数据记录</span>';
      if (T.fields.length) {
        h += '<p class="sp-hint">勾选这次运动要记录的数据。打勾的项目会出现在「运动后数据」表单里，不勾的不显示。</p>';
        T.fields.forEach(function (f) {
          const unitTxt = f.unit ? ('（' + f.unit + '）') : '';
          const sub = f.k === 'pace' ? '记录本次平均配速'
            : f.k === 'cadence' ? (curKey === 'ride' ? '记录平均踏频' : '记录平均步频')
              : f.k === 'heart' ? '记录平均心率'
                : f.k === 'hrZone' ? '记录运动时的心率区间'
                  : f.k === 'distM' ? '记录今天走了多少米'
                    : f.k === 'dur' ? '本次运动消耗的时长'
                      : '记录本次' + f.n;
          h += '<div class="sp-field-chk"><div><b>' + esc(f.n) + unitTxt + '</b><small>' + esc(sub) + '</small></div>' +
            '<span class="switch"><input type="checkbox" data-fld="' + f.k + '"' + (fieldOn[f.k] === true ? ' checked' : '') + '><i></i></span></div>';
          /* 泳姿这类带选项的字段，勾着的时候把选项也放出来（历史数据的游泳模式用） */
          if (f.type === 'select' && f.opts && fieldOn[f.k] === true) {
            h += '<div class="sp-stroke" id="sp-stroke">' + f.opts.map(function (o) {
              return '<button type="button" data-s="' + esc(o) + '" class="' + (strokePick === o ? 'on' : '') + '">' + esc(o) + '</button>';
            }).join('') + '</div>';
          }
        });
      } else {
        h += '<div class="sp-desc">该模式没有可记录的运动数据。</div>';
      }
      /* v178：先给一个总开关。关掉就不用管渠道，三个渠道也能全不选。 */
      h += '<span class="f-label">通知提醒</span>';
      h += '<div class="mv-toggle-row"><div><b>接收这个运动的提醒</b><small>' +
        (notifyOn ? '到点按下面选的渠道通知你' : '已关闭：不为这个运动发任何通知') +
        '</small></div>' +
        '<label class="w-switch"><input type="checkbox" id="sp-notify"' + (notifyOn ? ' checked' : '') + '><i></i></label></div>';
      if (notifyOn) {
        h += '<span class="f-label">提醒渠道（可单选，也可多选）</span>';
        h += '<p class="sp-hint">勾选时会当场检测这条渠道是否已配置：能收到会提示「服务正常」，没配置会告诉你先去「配置」页开通。三个都不选，就等同于不提醒。</p>';
        h += '<div class="sp-chan">' + MOVE_CHANS.map(function (c) {
          const on = chanSel.indexOf(c[0]) >= 0;
          return '<label class="sp-chan-opt' + (on ? ' on' : '') + '"><span class="ch-dot" data-k="' + c[0] + '"></span><span class="ci">' + ({ browser: '🔔', wecom: '💬', mail: '✉️', dingtalk: '📌', feishu: '🕊️', scmax: '📮' })[c[0]] + '</span>' + c[1] +
            '<input type="checkbox" value="' + c[0] + '"' + (on ? ' checked' : '') + '></label>';
        }).join('') + '</div>';
        h += '<p class="sp-chan-tip" id="sp-chan-tip"></p>';
        h += '<label class="field"><span>通知备注</span>' +
          '<input type="text" id="sp-notify-note" maxlength="60" value="' + esc(notifyNote) + '" placeholder="例如：先热身再上强度"></label>' +
          '<p class="sp-hint">随每次到点推送一起发送。</p>';
      }
      box.innerHTML = h;
      const nn = box.querySelector('#sp-notify-note');
      if (nn) nn.addEventListener('input', function () { notifyNote = nn.value; });
      box.querySelectorAll('[data-sp-time]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          spTimes[Number(inp.dataset.spTime)] = inp.value;
        });
      });
      bindBody();
      checkSelected();
    }

    /* v180：把已选渠道**逐条**列出来。
       之前只显示一条（第一个未配置的 / 刚点的那条），勾三个都没配时用户会以为另外两个是好的。
       同时给每张渠道卡片刷一个状态点：绿=已配置、黄=未配置、灰=检测中。 */
    function checkSelected() {
      const box = document.getElementById('sp-chan-tip');
      /* 卡片上的状态点 */
      document.querySelectorAll('#move-sport-body .ch-dot').forEach(function (d) {
        const st = moveChanState(d.dataset.k);
        d.className = 'ch-dot ' + (st.pending ? 'wait' : st.ok ? 'ok' : 'bad');
        d.title = st.ok ? '已配置' : (st.pending ? '正在检测' : '未配置');
      });
      if (!box) return;
      if (!chanSel.length) {
        box.className = 'sp-chan-tip';
        box.innerHTML = '<div class="sp-chan-line bad">⚠ 还没选任何渠道，保存后这个运动不会有提醒（要彻底关掉可以打开上面的总开关）</div>';
        return;
      }
      const lines = chanSel.map(function (k) {
        const st = moveChanState(k);
        const nm = esc(MOVE_CHAN_NAME[k] || k);
        if (st.pending) return '<div class="sp-chan-line wait">· ' + nm + '：正在检测配置…</div>';
        if (st.ok) return '<div class="sp-chan-line ok">✓ ' + nm + '：已配置，服务正常</div>';
        return '<div class="sp-chan-line bad">⚠ ' + nm + '：' + esc(st.reason || '未配置') + '</div>';
      });
      box.className = 'sp-chan-tip';
      box.innerHTML = lines.join('');
    }
    moveChanTipRefresher = checkSelected;

    function bindBody() {
      const sel = $('#sp-target');
      if (sel) sel.onchange = function () {
        tIdx = Number(sel.value) || 0;
        tVal = MOVE_TYPES[curKey].targets[tIdx].def;
        renderBody();
      };
      const tv = $('#sp-tval');
      if (tv) tv.oninput = function () { tVal = clamp(Math.round(Number(tv.value) || 1), 1, 999999); };
      document.querySelectorAll('#move-sport-body .sp-freq-opt').forEach(function (b) {
        b.onclick = function () { freqKind = b.dataset.fk2; renderBody(); };
      });
      const fn = $('#sp-freqn');
      if (fn) {
        fn.oninput = function () { freqN = clamp(Math.round(Number(fn.value) || 1), 1, 99); };
        /* v239：次数变化 → 时间矩阵行数联动（change 失焦触发，不打断输入） */
        fn.onchange = function () { renderBody(); };
      }
      /* v178：每周选日运动也能设「每个执行日几次」 */
      const pd = $('#sp-perday');
      if (pd) {
        pd.oninput = function () { perDay = clamp(Math.round(Number(pd.value) || 1), 1, 99); };
        pd.onchange = function () { renderBody(); };
      }
      /* v178：通知总开关，关掉就把渠道区收起来 */
      const nsw = $('#sp-notify');
      if (nsw) nsw.onchange = function () { notifyOn = nsw.checked; renderBody(); };
      const wk = $('#sp-week');
      if (wk) wk.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          const d = Number(b.dataset.d);
          const i = weekSel.indexOf(d);
          if (i >= 0) { if (weekSel.length > 1) weekSel.splice(i, 1); }
          else weekSel.push(d);
          renderBody();
        };
      });
      document.querySelectorAll('#move-sport-body .sp-rec-opt').forEach(function (o) {
        o.onclick = function () {
          /* v185：编辑时记录方式锁定 —— 点另一种只提示，不切换 */
          if (init && o.dataset.rm !== recMode) {
            notify('warn', '记录方式建好后不能修改。如果想换一种，请新建一个运动。');
            return;
          }
          recMode = o.dataset.rm; renderBody();
        };
      });
      const fx = $('#sp-fixed');
      if (fx) fx.oninput = function () { fixedSteps = clamp(Math.round(Number(fx.value) || 1), 1, 999999); };
      /* v184：运动开始时间 */
      const stm = $('#sp-starttime');
      if (stm) stm.oninput = function () { startTime = stm.value || ''; };
      document.querySelectorAll('#move-sport-body [data-fld]').forEach(function (cb) {
        cb.onchange = function () { fieldOn[cb.dataset.fld] = cb.checked; renderBody(); };
      });
      const st = $('#sp-stroke');
      if (st) st.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () { strokePick = b.dataset.s; renderBody(); };
      });
      document.querySelectorAll('#move-sport-body .sp-chan-opt').forEach(function (ch) {
        const cb = ch.querySelector('input');
        cb.onchange = function () {
          const v = cb.value;
          if (cb.checked) {
            if (chanSel.indexOf(v) < 0) chanSel.push(v);
          } else {
            chanSel = chanSel.filter(function (x) { return x !== v; });
          }
          /* v180：勾/取消都重列一遍「已选渠道」的状态，不再只报刚点的那一条 */
          ch.classList.toggle('on', cb.checked);
          checkSelected();
        };
      });
    }

    grid.querySelectorAll('.sp-opt').forEach(function (o) {
      o.onclick = function () {
        /* v183：编辑运动时类型锁定 —— 点别的类型只给提示，不切换。
           陛下定的规矩：类型建好后不能改，要别的运动就新建一个。 */
        if (init && o.dataset.k !== curKey) {
          notify('warn', '运动类型建好后不能改；需要别的运动，请新建一个运动');
          return;
        }
        if (curKey !== o.dataset.k) {
          curKey = o.dataset.k;
          tIdx = 0;
          tVal = MOVE_TYPES[curKey].targets[0].def;
          /* v185：换模式时按新模式的字段全集重建勾选状态（默认全勾，用户再自己取消） */
          Object.keys(fieldOn).forEach(function (k) { delete fieldOn[k]; });
          MOVE_TYPES[curKey].fields.forEach(function (f) { fieldOn[f.k] = true; });
          strokePick = '自由泳';
        }
        grid.querySelectorAll('.sp-opt').forEach(function (x) { x.classList.toggle('on', x === o); });
        renderBody();
      };
    });

    form._moveState = function () {
      return {
        key: curKey, tIdx: tIdx, tVal: tVal,
        freqKind: freqKind, freqN: freqN, perDay: perDay, weekSel: weekSel.slice(),
        recMode: recMode, fixedSteps: fixedSteps,
        times: spTimes.slice(),
        fields: Object.keys(fieldOn).filter(function (k) { return fieldOn[k]; }),
        strokePick: strokePick,
        notifyOn: notifyOn, notifyChannels: chanSel.slice(),
        notifyNote: notifyNote
      };
    };
    renderBody();
  }

  function saveMoveSportForm(form) {
    const id = form.dataset.id || '';
    const editing = id ? moveSportById(id) : null;
    const st = form._moveState ? form._moveState() : null;
    if (!st) return;
    const T = MOVE_TYPES[st.key] || MOVE_TYPES.steps;
    const now = new Date().toISOString();
    if (!LB.state.modules) LB.state.modules = {};
    const m = moveModule();
    const weekSel = st.freqKind === 'weekly' ? st.weekSel.slice() : [0, 1, 2, 3, 4, 5, 6];
    const base = {
      key: st.key, name: T.name, icon: T.icon, color: T.color,
      tIdx: st.tIdx, tVal: st.tVal,
      freqKind: st.freqKind,
      freqN: st.freqKind === 'weekly' ? weekSel.length : st.freqN,
      perDay: st.freqKind === 'weekly' ? st.perDay : st.freqN,
      weekSel: weekSel,
      recMode: st.key === 'steps' ? st.recMode : 'manual',
      fixedSteps: st.fixedSteps,
      times: st.key === 'steps' ? [] : (st.times || []),
      startTime: st.key === 'steps' ? '' : (st.times || [])[0] || '',   /* 旧字段回落：列表/历史显示取第一趟 */
      notifyNote: st.key === 'steps' ? '' : String(st.notifyNote || '').slice(0, 60),
      fields: st.fields,
      strokePick: st.strokePick,
      /* v216：实例通知设置（开关+渠道）的真源移到板块矩阵 move.instances，
         快照不再写 notifyOn/channels（旧数据保留但不再读取）。 */
      updatedAt: now
    };
    let moved = 0;
    if (editing) {
      const oldKey = editing.key;
      Object.keys(base).forEach(function (k) { editing[k] = base[k]; });
      /* 再过一遍白名单：切换模式后旧字段不会残留 */
      const clean = normalizeMoveSport(editing);
      m.sports = m.sports.map(function (x) { return x.id === clean.id ? clean : x; });
      /* 兜底：v183 起编辑时类型已锁定，正常路径走不到这里。
         万一 key 和运动对不上（老数据、导入的备份），把记录归位，
         免得卡片写一个模式、统计里那条记录挂另一个模式。 */
            if (oldKey && oldKey !== clean.key) {
        if (!Array.isArray(m.records)) m.records = [];
        const twin = m.sports.some(function (x) { return x.id !== clean.id && x.key === oldKey; });
        m.records = m.records.map(function (r) {
          if (!r) return r;
          const mine = r.sportId ? (r.sportId === clean.id) : (!twin && r.key === oldKey);
          if (!mine || r.key !== oldKey) return r;
          moved++;
          return Object.assign({}, r, { key: clean.key });
        });
      }
    } else {
      const sport = normalizeMoveSport(Object.assign({ createdAt: now }, base));
      if (!Array.isArray(m.sports)) m.sports = [];
      m.sports.push(sport);
    }
    /* 模块级渠道只增不减地兜底一次（兼容只看模块级的老逻辑），不再反向覆盖每个运动 */
    if (!Array.isArray(m.notifyChannels) || !m.notifyChannels.length) m.notifyChannels = ['browser'];
    m.updatedAt = now;
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    /* v216：实例通知设置提交板块矩阵（部分更新，只动这一个运动） */
    const sportId = editing ? editing.id : (m.sports.length ? m.sports[m.sports.length - 1].id : '');
    if (sportId) {
      const chOn = { wecom: false, mail: false, browser: false, dingtalk: false, feishu: false, scmax: false };
      (st.notifyOn ? st.notifyChannels : []).forEach(function (k) {
        if (chOn[k] !== undefined) chOn[k] = true;
      });
      saveMoveInstance(sportId, st.notifyOn, chOn)
        .then(function () { render(); })
        .catch(function (e) {
          notify('err', '运动已保存；通知设置保存失败：' + (e && e.message ? e.message : '网络错误'));
        });
    }
    closeModal();
    render();
    if (moved) {
      notify('ok', '已保存修改，' + moved + ' 条历史记录已按「' + T.name + '」重新归档');
    } else {
      notify('ok', editing ? '已保存修改' : '已添加 ' + T.name);
    }
  }

  function moveSkippedRecs(s) {
    if (!s) return [];
    const from = fmt(addDays(new Date(), -6));
    return moveRecords().filter(function (r) {
      if (!r || !r.skipped) return false;
      if (r.d < from) return false;
      if (r.sportId) return r.sportId === s.id;
      return r.key === s.key;
    });
  }

  function moveStalePendings(s) {
    if (!s) return [];
    const today = todayStr();
    return moveRecords().filter(function (r) {
      if (!r || !r.pending || r.skipped) return false;
      if (r.d === today) return false;
      if (r.sportId) return r.sportId === s.id;
      return r.key === s.key;
    });
  }

  function moveUnfinishedRecs(s) {
    if (!s) return [];
    const from = fmt(addDays(new Date(), -29));
    return moveRecords().filter(function (r) {
      if (!r || (!r.skipped && !r.pending)) return false;
      if (r.d < from) return false;
      if (r.sportId) return r.sportId === s.id;
      return r.key === s.key;
    });
  }

  function moveRecDayIndexOf(s, r) {
    const list = moveRecords().filter(function (x) {
      if (!x || x.d !== r.d) return false;
      return x.sportId ? x.sportId === s.id : x.key === s.key;
    });
    return { nth: list.findIndex(function (x) { return x.id === r.id; }) + 1, total: list.length };
  }

  function moveRecListModal(s, mode) {
    const T = MOVE_TYPES[s.key] || MOVE_TYPES.steps;
    /* v197：补数据列表 = 跳过的 + 待填的（pending），近 30 天。
       pending 的那条跨天后原本没有任何入口，只能烂在数据里。 */
    const recs = mode === 'fill'
      ? moveUnfinishedRecs(s)
      : moveRecsOfSport(s, todayStr());
    const head = mode === 'fill'
      ? '<h3>待处理 · ' + esc(T.name) + '</h3>' +
        '<p class="sp-hint">下面是当时跳过了记录数据、或还没填数据的几次。点「补填」把数据补上，补完这条就不在列表里了。</p>'
      : '<h3>今日任务记录 · ' + esc(T.name) + '</h3>' +
        '<p class="sp-hint">分成两块、默认收起：「运动日志」看每次打卡（步数 / 记录方式 / 时间）；「运动后数据」看达标之后补录的数据（比如距离）。</p>';
    /* v186：今日任务记录拆成**两个折叠区**（默认都收起）——
       「运动日志」只回答「今天做了几次、哪次还没记数据」；
       「运动后数据」只回答「每次填了什么」。
       两块分工明确，一天十几次也不会糊成一片。日志行沿用方案 C：浅底条 + 分隔线。 */
    const numbered = recs.length > 1;   /* 多条才编号；步数也一样，否则同时刻的十几条分不出先后 */
    /* v187：每日步数是**全天型**运动 —— 累计达标才算这一天结束。
       找出「达标那一刻」是哪一条：步数看累计步数第一次跨过目标，其余按次数。 */
    const isStepsSport = s.key === 'steps';
    const goalAt = (function () {
      if (isStepsSport) {
        let acc = 0;
        for (let i = 0; i < recs.length; i++) {
          acc += Number(recs[i].steps) || 0;
          if (acc >= (Number(s.tVal) || 1)) return i;
        }
        return -1;
      }
      const per = Math.max(1, Number(s.freqKind === 'weekly' ? s.perDay : s.freqN) || 1);
      return recs.length >= per ? per - 1 : -1;
    })();
    function logRowsHtml() {
      return '<div class="sp-loglist">' + recs.map(function (r, i) {
        const stTxt = r.pending ? '待填数据' : (r.skipped ? '未记录详细数据' : '已记录');
        /* 日志条目 = 头行（序号 / 状态 / 时间 / 操作）+ 打卡时填的数据（每日步数才有） */
        const logBody = moveRecLogFields(r);
        return '<div class="sp-logitem">' +
          '<div class="sp-recrow sp-logrow">' +
          '<span class="idx">' + (numbered ? ('第 ' + (i + 1) + ' 次') : '') + '</span>' +
          '<span class="st' + (r.skipped ? ' bad' : '') + '">' + stTxt + '</span>' +
          /* v187：让「运动是哪一次结束的」一眼可见 —— 达标那一刻标一个徽标 */
          (i === goalAt ? '<span class="oktag">达标</span>' : '') +
          /* 时间与操作包一个尾部容器：手机换行时整块右对齐落下去，不会甩到左边 */
          '<span class="rtail"><span class="tm">' + esc(String(r.d).slice(5)) + ' ' + esc(moveRecHM(r)) + '</span>' +
          '<span class="ra">' +
            (r.skipped ? '<button type="button" class="lnk" data-act="move-fill" data-rec="' + r.id + '">补填</button>' : '') +
            '<button type="button" class="lnk" data-rec-edit="' + r.id + '">修改</button>' +
            '<button type="button" class="lnk danger" data-rec-del="' + r.id + '">删除</button>' +
          '</span></span>' +
          '</div>' +
          (logBody ? '<div class="sp-logbody">' + logBody + '</div>' : '') +
        '</div>';
      }).join('') + '</div>';
    }
    function dataItemsHtml() {
      /* v187：每日步数的「运动后数据」是**一天一份**，不属于某一次打卡。
         前几次打卡时这一天还没结束，根本谈不上运动后数据 —— 所以不逐条列「未记录」。 */
      if (isStepsSport) {
        const p = moveProgress(s, todayStr());
        if (p.val < p.target) {
          return '<div class="sp-dataempty">今天还没达标（' + p.val.toLocaleString() + ' / ' +
            p.target.toLocaleString() + ' 步），达标之后才需要补运动后数据。' +
            '<b>这一天还没结束，不算漏记。</b></div>';
        }
        const withDist = recs.find(function (r) { return Number(r.distM) > 0; });
        if (!withDist) {
          return '<div class="sp-dataempty">达标时选择了「跳过不记录」。之后可以点卡片右上角的「待补」补一次；' +
            '<b>补过就锁定，不能再改。</b></div>';
        }
        return '<div class="sp-dataitem">' +
          '<div class="sp-dataitem-h"><b>今天</b><span>' + esc(moveRecHM(withDist)) + ' 达标</span></div>' +
          moveRecFieldLines(s, withDist, T) +
          '<div class="sp-datafoot">运动结束后补录，补过即锁定</div></div>';
      }
      return '<div class="sp-datalist">' + recs.map(function (r, i) {
        return '<div class="sp-dataitem">' +
          '<div class="sp-dataitem-h">' + (numbered ? ('<b>第 ' + (i + 1) + ' 次</b>') : '') +
            '<span>' + esc(String(r.d).slice(5)) + ' ' + esc(moveRecHM(r)) + '</span></div>' +
          moveRecFieldLines(s, r, T) + '</div>';
      }).join('') + '</div>';
    }
    const foldHtml = function (title, count, inner) {
      return '<details class="sp-fold">' +
        '<summary><span class="sp-fold-t">' + title + '</span>' +
        '<span class="sp-fold-n">' + count + '</span></summary>' +
        '<div class="sp-fold-b">' + inner + '</div></details>';
    };
    const body = recs.length
      ? (mode === 'fill'
        ? '<div class="sp-reclist">' + recs.map(function (r, i) {
          /* v187：补数据列表加「第 N 次」—— 同一天多次时，两条都写「未记录详细数据」分不出先后 */
          const di = moveRecDayIndexOf(s, r);
          const pre = di.total > 1 ? ('第 ' + di.nth + ' 次 · ') : '';
          return '<div class="sp-recrow"><span class="rt">' + esc(pre + (r.pending ? '还没填数据 · ' : '') + moveRecSummary(r)) + '</span>' +
            '<span class="rtime">' + esc(String(r.d).slice(5)) + ' ' + esc(moveRecHM(r)) + '</span>' +
            '<span class="ra"><button type="button" class="lnk" data-act="move-fill" data-rec="' + r.id + '">补填</button></span></div>';
        }).join('') + '</div>'
        : foldHtml('运动日志', recs.length + ' 次', logRowsHtml()) +
          foldHtml('运动后数据',
            isStepsSport ? (goalAt >= 0 ? '今天' : '未达标') : recs.length + ' 条',
            dataItemsHtml()))
      : '<p class="sp-desc">' + (mode === 'fill'
        ? '没有需要补录的记录 —— 之前填过的都填好了。'
        : '今天这项运动还没有记录。') + '</p>';
    openModal(
      '<div class="modal-card">' + head + body +
      '<div class="modal-actions"><span class="spacer"></span>' +
      '<button type="button" class="btn ghost" data-act="close-modal">关闭</button></div></div>');
    const box = $('#modal-root');
    box.querySelectorAll('[data-rec-edit]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); moveRecordModal({ recordId: b.dataset.recEdit }); };
    });
    box.querySelectorAll('[data-rec-del]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        const rid = b.dataset.recDel;
        /* v185：删完回到**这个列表**。原来 moveDelRecord(keepOpen=true) 会重开
           「补充运动数据」表单，用户在「今日任务记录」里点删除，却掉进一个新记录表单。 */
        moveDelRecord(rid, false, b);
        if (!moveRecords().some(function (r) { return r.id === rid; })) {
          moveRecListModal(s, mode);
        }
      };
    });
    /* v198：这里原来还给「补填」按钮绑了一次 onclick，与全局委托重名 ——
       点一下会开两次弹窗（内容一样，但白开一次）。现在只留全局委托：
       它按 data-rec 反查记录，所属运动从记录里拿，结果完全一致。 */
  }

  function moveRecordModal(opts) {
    opts = opts || {};
    const rec = opts.recordId ? moveRecords().find(function (r) { return r.id === opts.recordId; }) : null;
    const sportId = rec ? rec.sportId : (opts.sportId || '');
    const sport = sportId ? moveSportById(sportId) : null;
    const key = rec ? rec.key : (sport ? sport.key : 'steps');
    const editing = !!rec;
    const todayRecs = sport ? moveRecsOfSport(sport, todayStr()) : [];
    const dfltD = rec ? rec.d : todayStr();
    const dfltT = rec ? moveRecHM(rec) : (pad2(new Date().getHours()) + ':' + pad2(new Date().getMinutes()));

    function fieldsHtml(k, r, mode) {
      /* v184：只渲染这个运动**勾选**的数据项 —— 补数据不是把字段全搬上来。
         mode='after' 是「运动后数据」弹窗：步数已经记好了，这里只补运动后数据。 */
      const T = MOVE_TYPES[k] || MOVE_TYPES.steps;
      const after = mode === 'after';
      const lines = [];
      if (!after && k === 'steps') {
        lines.push('<div class="field"><span>步数（步）</span><input name="steps" type="number" min="1" value="' + (r ? (r.steps || '') : '') + '"></div>');
        /* v187：记录方式只读 —— 它在「新建 / 编辑运动」里定死（v185 已锁），打卡时不能再换。
           原来这里是个下拉，等于给锁定开了个后门（陛下实测抓到的）。 */
        const modeTxt = (sport ? sport.recMode : (r ? r.recMode : '')) === 'fixed'
          ? '每次记录固定步数' : '手动输入今日步数';
        lines.push('<div class="field"><span>记录方式</span>' +
          '<div class="f-ro">' + esc(modeTxt) + '</div>' +
          '<small class="f-sub">建运动时设定，这里不能改</small></div>');
        /* v187：这次已经补过运动后数据（距离）—— 补过即锁定，表单里不给改，
           但要说明一句，否则用户会以为距离丢了。 */
        if (r && Number(r.distM) > 0) {
          lines.push('<p class="sp-hint">这次已记录运动后数据：<b>距离 ' + Number(r.distM) +
            ' 米</b>。补过即锁定，不在这里修改。</p>');
        }
      }
      /* v197：当天已经补过距离 → 这一天的距离锁住了，不再给输入框。
         「补过即锁定」现在记在**那一天**上（运动实例的 distLocked），
         删掉那条记录也不会解锁，当天补不了第二次。 */
      const lockDay = r ? r.d : dfltD;
      const dayLocked = !!(sport && isPlainObject(sport.distLocked) && sport.distLocked[lockDay]);
      /* 只出勾选过的项。没勾的不显示 —— 补数据就只补这些。
         v185：每日步数的**打卡**表单只出步数与记录方式。距离属于「运动后数据」
         （达标之后才记），不该混在打卡弹窗里；达标后的 mode='after' 才渲染它。 */
      const chosen = (!after && k === 'steps') ? [] : T.fields.filter(function (f) {
        if (dayLocked && f.k === 'distM') return false;
        if (sport && Array.isArray(sport.fields)) return sport.fields.indexOf(f.k) >= 0;
        return true;
      });
      if (after && dayLocked && !chosen.length) {
        lines.push('<p class="sp-hint">这一天已经补过运动后数据了（距离补过即锁定），不能再补第二次。</p>');
      }
      chosen.forEach(function (f) {
        const raw = r ? r[f.k] : '';
        const val = (raw === 0 || raw) ? raw : '';
        /* v187：运动后数据补过就锁定（陛下定：达标即封板，不允许再更新）。
           目前只有每日步数的「距离（米）」属于这一类，所以直接按 distM 判。 */
        if (f.k === 'distM' && r && Number(r.distM) > 0) {
          lines.push('<div class="field"><span>' + esc(f.n) + (f.unit ? '（' + esc(f.unit) + '）' : '') + '</span>' +
            '<div class="f-ro">' + esc(String(r.distM)) + (f.unit ? ' ' + esc(f.unit) : '') + '</div>' +
            '<small class="f-sub">已记录 · 运动后数据补过就锁定，不能再改</small></div>');
          return;
        }
        const sub = f.k === 'pace' ? '记录本次平均配速'
          : f.k === 'cadence' ? (k === 'ride' ? '记录平均踏频' : '记录平均步频')
            : f.k === 'heart' ? '记录平均心率'
              : f.k === 'hrZone' ? '记录运动时的心率区间'
                : f.k === 'distM' ? '记录今天走了多少米'
                  : f.k === 'dur' ? '本次运动消耗的时长'
                    : '记录本次' + f.n;
        if (f.type === 'select') {
          const opts = (f.opts || []).slice();
          const cur = String(val || (sport && sport.strokePick) || opts[0] || '');
          lines.push('<div class="field"><span>' + esc(f.n) + '</span><select name="' + f.k + '">' +
            opts.map(function (o) { return '<option' + (cur === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
            '</select><small class="f-sub">' + esc(sub) + '</small></div>');
        } else if (f.type === 'text') {
          lines.push('<div class="field"><span>' + esc(f.n) + '</span><input name="' + f.k + '" placeholder="' + esc(f.ph || '') + '" value="' + esc(val) + '"><small class="f-sub">' + esc(sub) + '</small></div>');
        } else {
          lines.push('<div class="field"><span>' + esc(f.n) + (f.unit ? '（' + esc(f.unit) + '）' : '') + '</span>' +
            '<input name="' + f.k + '" type="number" min="0" step="' + (f.step || 1) + '" value="' + esc(val) + '"><small class="f-sub">' + esc(sub) + '</small></div>');
        }
      });
      if (!lines.length) {
        return '<p class="sp-desc">' + (after
          ? '这个运动没有勾选要记录的数据，可以直接「跳过不记录」。'
          : '这个运动没有勾选要记录的数据，可以直接保存。') + '</p>';
      }
      return '<div class="form-grid">' + lines.join('') + '</div>';
    }

    /* 今日已记录明细（只有从某个运动点「补数据」时才有意义） */
    let listHtml = '';
    if (!editing && todayRecs.length) {
      const sum = key === 'steps'
        ? '合计 <b>' + todayRecs.reduce(function (a, x) { return a + (Number(x.steps) || 0); }, 0).toLocaleString() + ' 步</b>'
        : '共 <b>' + todayRecs.length + ' 次</b>';
      listHtml = '<div class="sp-reclist"><div class="sp-reclist-h"><span>今日已记录 · ' + todayRecs.length + ' 条</span><span>' + sum + '</span></div>' +
        todayRecs.map(function (x) {
          return '<div class="sp-recrow"><span class="rt">' + esc(moveRecSummary(x)) + '</span>' +
            '<span class="rtime">' + esc(moveRecHM(x)) + '</span>' +
            '<span class="ra">' +
              '<button type="button" class="lnk" data-rec-edit="' + x.id + '">修改</button>' +
              '<button type="button" class="lnk danger" data-rec-del="' + x.id + '">删除</button>' +
            '</span></div>';
        }).join('') + '</div>';
    }

    /* v179：新建记录只列可用模式；编辑一条历史记录时，把它自己的模式补进来 */
    const typeKeys = MOVE_PICKABLE.slice();
    if (MOVE_TYPES[key] && MOVE_TYPES[key].retired && typeKeys.indexOf(key) < 0) typeKeys.push(key);
    const typeOpts = typeKeys.map(function (k) {
      return '<option value="' + k + '"' + (key === k ? ' selected' : '') + '>' + MOVE_TYPES[k].icon + ' ' + esc(MOVE_TYPES[k].name) +
        (MOVE_TYPES[k].retired ? '（已下线）' : '') + '</option>';
    }).join('');
    /* v184：mode='after' = 「运动后数据」弹窗（打卡后填、或补数据时填） */
    const mode = opts.mode || '';
    const isAfter = mode === 'after';
    const isPending = isAfter || !!(rec && rec.pending);
    const nth = (isPending && sport) ? moveRecsOfSport(sport, todayStr()).length : 0;
    const title = isAfter
      ? (key === 'steps'
        ? ('补充运动数据 · ' + MOVE_TYPES[key].name)
        : (rec && rec.pending
          ? ('记录第 ' + nth + ' 次运动数据 · ' + MOVE_TYPES[key].name)
          : ('补填运动数据 · ' + MOVE_TYPES[key].name)))
      : (editing ? '修改记录'
        : (key === 'steps' ? ('记录步数 · ' + MOVE_TYPES[key].name)
          : (sport ? ('补充运动数据 · ' + MOVE_TYPES[key].name) : '添加记录')));

    let head = '<h3>' + esc(title) + '</h3>';
    if (isAfter) {
      head += '<p class="sp-hint">' + (key === 'steps'
        ? '今天的步数已经达标。下面补一条这次运动的运动后数据；填完就收工，不填可以选「跳过不记录」，之后点卡片右上角的「待补」补上。'
        : (rec && rec.pending
          ? '这一次已经算完成。填完数据（或选择跳过）后，才能开始今天的下一次。跳过后可以点卡片右上角的「待补」补填。'
          : '这次当时跳过了记录数据。补上运动后数据就好；现在不想补可以点「取消」，它还留在「补数据」列表里。')) + '</p>';
    } else if (isPending) {
      head += '<p class="sp-hint">这一次已经算完成。填完数据（或选择跳过）后，才能开始今天的下一次。</p>';
    }
    if (sport || editing) {
      head += '<div class="form-grid">' +
        '<div class="field"><span>日期</span><input name="d" type="date" value="' + esc(dfltD) + '"' + (editing ? '' : '') + '></div>' +
        '</div>';
    } else {
      /* v197：＋添加记录时让用户选「属于哪个运动」。
         原来这类记录不写 sportId，只能按运动类型猜归属 ——
         同类型有两个实例（比如两个「跑步」）时归属不清，删掉实例还会变成没人管的孤儿。 */
      const sportOpts = opts.add ? moveSports().map(function (sp) {
        const TT = MOVE_TYPES[sp.key] || MOVE_TYPES.steps;
        return '<option value="' + esc(sp.id) + '" data-k="' + esc(sp.key) + '">' +
          esc(TT.icon) + ' ' + esc(sp.name) + '</option>';
      }).join('') : '';
      head += '<div class="form-grid">' +
        '<div class="field"><span>运动模式</span><select name="key">' + typeOpts + '</select></div>' +
        (sportOpts ? '<div class="field"><span>属于哪个运动</span><select name="sportId">' + sportOpts + '</select></div>' : '') +
        '<div class="field"><span>日期</span><input name="d" type="date" value="' + esc(dfltD) + '"></div>' +
        '</div>';
    }
    head += '<div class="field"><span>任务完成时间</span><input name="t" type="time" value="' + esc(dfltT) + '"><small class="f-sub">记录本次运动结束的时间</small></div>';

    /* v188：达标后自动弹的那条（记录处于「待填数据」）必须二选一 —— 跳过，或把数据填了。
       点「取消」只是关掉弹窗、数据一点没改，记录仍是待填，等于把用户卡在「弹窗关了、入口也没了」。
       从「待补 N」列表点「补填」进来的那条（已跳过）保留「取消」：随时可以退出去看别的。 */
    const mustSettle = !!(rec && rec.pending && !rec.skipped);
    openModal(
      '<form class="modal-card" id="move-record-form" data-sport="' + (sportId || '') + '" data-rec="' + (rec ? rec.id : '') + '" data-for="' + (sport ? 'sport' : '') + '" data-mode="' + esc(mode) + '"' + (mustSettle ? ' data-must-settle="1"' : '') + '>' +
        head +
        '<div id="move-record-body">' + fieldsHtml(key, rec, mode) + '</div>' +
        listHtml +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          (isPending ? '<button type="button" class="btn ghost" data-act="move-skip" data-rec="' + rec.id + '">跳过不记录</button>' : '') +
          (mustSettle ? '' : '<button type="button" class="btn ghost" data-act="close-modal">取消</button>') +
          '<button type="submit" class="btn primary">' + (editing ? '更新这条' : '保存') + '</button>' +
        '</div>' +
      '</form>');

    const f = $('#move-record-form');
    const ksel = f.querySelector('[name="key"]');
    if (ksel && !editing) {
      ksel.onchange = function () {
        $('#move-record-body').innerHTML = fieldsHtml(ksel.value, null, mode);
      };
    }
    /* v197：模式是主、实例从属 —— 换模式就换到对应类型的实例，换实例就换模式。
       两者对不上时（这个类型还没有实例）不硬挂实例，记录按类型归类即可。 */
    const ssel = f.querySelector('[name="sportId"]');
    if (ssel && ksel) {
      const fillSports = function () {
        const k = ksel.value;
        const list = moveSports().filter(function (sp) { return sp.key === k; });
        ssel.innerHTML = list.length
          ? list.map(function (sp) {
              const TT = MOVE_TYPES[sp.key] || MOVE_TYPES.steps;
              return '<option value="' + esc(sp.id) + '">' + esc(TT.icon) + ' ' + esc(sp.name) + '</option>';
            }).join('')
          : '<option value="">（这个模式还没有运动实例）</option>';
        ssel.disabled = !list.length;
      };
      ksel.onchange = function () {
        fillSports();
        $('#move-record-body').innerHTML = fieldsHtml(ksel.value, null, mode);
      };
      ssel.onchange = function () {
        const sp = moveSportById(ssel.value);
        if (sp) ksel.value = sp.key;
        $('#move-record-body').innerHTML = fieldsHtml(ksel.value, null, mode);
      };
      fillSports();
    }
    f.querySelectorAll('[data-rec-edit]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        moveRecordModal({ recordId: b.dataset.recEdit });
      };
    });
    f.querySelectorAll('[data-rec-del]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        moveDelRecord(b.dataset.recDel, true, b);
      };
    });
  }

  function moveDataFields(sport, key) {
    const T = MOVE_TYPES[key];
    if (!T) return [];
    if (sport && Array.isArray(sport.fields)) return sport.fields.slice();
    return T.fields.map(function (f) { return f.k; });
  }

  function moveFieldsFilled(rec, keys) {
    const T = MOVE_TYPES[rec.key];
    if (!T) return false;
    return keys.some(function (k) {
      const f = T.fields.find(function (x) { return x.k === k; });
      if (!f) return false;
      const v = rec[k];
      if (f.type === 'text' || f.type === 'select') return !!String(v == null ? '' : v).trim();
      return Number(v) > 0;
    });
  }

  function markMovePending(recId) {
    const m = moveModule();
    if (!Array.isArray(m.records)) return;
    m.records = m.records.map(function (r) {
      return r.id === recId ? Object.assign({}, r, { pending: true }) : r;
    });
    m.updatedAt = new Date().toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    /* v188：打完标记要重绘卡片 —— 否则卡片还停在「已完成 · 点击撤销」，
       用户看到的和存档里的「待填」状态不一致（v187 前取消掉弹窗就会卡住）。 */
    render();
  }

  function saveMoveRecordForm(form) {
    const get = function (n) { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    const isAfter = form.dataset.mode === 'after';
    const recId = form.dataset.rec || '';
    /* v184：补「运动后数据」时表单里没有步数/记录方式，
       要以原记录为基底，别把已有的步数冲成 0。 */
    const prev = recId ? (moveRecords().find(function (r) { return r.id === recId; }) || null) : null;
    /* v197：＋添加记录时实例来自表单里的「属于哪个运动」。
       实例只决定这条记录**归谁**（写 sportId），不决定能填哪些字段 ——
       手动补录不该受某个实例「勾了哪些数据项」的限制（比如「球类运动」没勾数据项，
       补一条时长也该能存进去）。所以 add 模式下字段与校验仍按类型默认。 */
    const isAddNew = !recId && !form.dataset.sport;
    const sportSel = get('sportId');
    const sport0 = sportSel ? moveSportById(sportSel) : null;
    const sportId = form.dataset.sport || (sport0 ? sport0.id : '');
    const sport = isAddNew ? null : (sportId ? moveSportById(sportId) : null);
    /* 编辑保留原记录的 key；否则用用户选的模式。
       注意用 prev（原记录）而不是 rec —— rec 在下面才声明，这里取会撞 const 暂时性死区。 */
    const key = prev ? prev.key : (get('key') || (sport ? sport.key : 'steps'));
    if (!MOVE_TYPES[key]) { notify('warn', '请选择运动模式'); return; }
    const num = function (v) { return isFinite(Number(v)) ? Math.max(0, Number(v)) : 0; };
    const d = /^\d{4}-\d{2}-\d{2}$/.test(get('d')) ? get('d') : todayStr();
    const t = /^([01]\d|2[0-3]):[0-5]\d$/.test(get('t')) ? get('t') : '18:00';
    const dt = new Date(d + 'T' + t + ':00');
    const at = isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
    const rec = {
      id: recId || uid(),
      sportId: sportId || '',
      key: key,
      d: d,
      at: at,
      hour: Number(t.slice(0, 2)),
      steps: key === 'steps'
        ? (isAfter ? (prev ? (Number(prev.steps) || 0) : 0) : num(get('steps')))
        : 0,
      recMode: key === 'steps'
        ? (isAfter
          ? (prev ? (prev.recMode || 'manual') : 'manual')
          /* v187：打卡表单里已经没有记录方式控件 —— 跟运动自己的设置走，
             别再回落到 manual（固定步数的运动点了「添加记录」也不会被改标签） */
          : (sport ? (sport.recMode === 'fixed' ? 'fixed' : 'manual')
            : (get('recMode') === 'fixed' ? 'fixed' : 'manual')))
        : ''
    };
    /* v179：这个模式定义了哪些数据项，就按类型读哪些，不再写死字段 */
    (MOVE_TYPES[key].fields || []).forEach(function (f) {
      const raw = get(f.k);
      /* 补数据时没填的项保留原值，别把已有数据抹掉。
         v187：锁定的运动后数据（distM）在编辑表单里是只读的、没有 input，
         这里也必须保留原值，否则一保存就把距离冲成 0。 */
      if (raw === '' && prev && prev[f.k] !== undefined && (isAfter || f.k === 'distM')) {
        rec[f.k] = prev[f.k];
        return;
      }
      if (f.type === 'text' || f.type === 'select') {
        if (raw) rec[f.k] = raw.slice(0, 16);
      } else if (raw !== '') {
        rec[f.k] = num(raw);
      }
    });
    if (key === 'steps' && !rec.steps && !isAfter) { notify('warn', '请填写步数'); return; }
    /* v184：空数据不许提交 —— 至少要有一项有效数据。
       运动后数据弹窗看的是「勾选的那些项」；步数本身已经有数了，
       不算作运动后数据，所以补距离时必须真的填一个数。 */
    if (isAfter) {
      const keys = moveDataFields(sport, key);
      if (!moveFieldsFilled(rec, keys)) {
        notify('warn', keys.length ? '至少填写一项有效数据' : '这个运动没有勾选要记录的数据，请点「跳过不记录」');
        return;
      }
    } else if (key !== 'steps') {
      const keys = moveDataFields(sport, key);
      if (!moveFieldsFilled(rec, keys)) { notify('warn', '至少填写一项有效数据'); return; }
    }
    /* v181：存了数据就说明这一次处理完了，清掉待填/跳过标记 */
    rec.pending = false;
    rec.skipped = false;
    /* v198：记录每次改动都盖一个时间戳 —— 并发合并时靠它判新旧 */
    rec.updatedAt = new Date().toISOString();
    /* v197：补了距离就把「这一天已经补过」记在运动实例上（distLocked）。
       这样删掉记录也不会解锁，当天补不了第二次。 */
    if (key === 'steps' && Number(rec.distM) > 0 && sport && sport.id) {
      const sp = (LB.state.modules && LB.state.modules.move && Array.isArray(LB.state.modules.move.sports))
        ? LB.state.modules.move.sports.find(function (x) { return x && x.id === sport.id; }) : null;
      if (sp) {
        if (!isPlainObject(sp.distLocked)) sp.distLocked = {};
        sp.distLocked[d] = true;
      }
    }
    if (!LB.state.modules) LB.state.modules = {};
    const m = moveModule();
    if (!Array.isArray(m.records)) m.records = [];
    if (recId) {
      m.records = m.records.map(function (r) { return r.id === recId ? normalizeMoveRecord(rec) : r; });
    } else {
      m.records.push(normalizeMoveRecord(rec));
    }
    m.updatedAt = new Date().toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    closeModal();
    render();
    /* v184：每日步数达标 → 紧接着弹「补充运动数据（距离）」。
       距离写在**同一条**步数记录上，不另开记录，免得统计里次数翻倍。 */
    if (key === 'steps' && !isAfter && sport) {
      const p = moveProgress(sport, d);
      if (p.val >= p.target) {
        const dkeys = moveDataFields(sport, key);
        /* v185：这个运动一个运动后数据都没勾选时，不弹空白补充弹窗
           （否则用户只能点「跳过不记录」，等于白弹一次） */
        if (!dkeys.length) {
          notify('ok', '步数达标了 · ' + p.val + ' / ' + p.target + ' 步');
          return;
        }
        /* 已经在「记录步数」里顺手填了运动后数据（比如距离），就不用再弹一次 */
        if (!moveFieldsFilled(rec, dkeys)) {
          markMovePending(rec.id);
          moveRecordModal({ sportId: sport.id, recordId: rec.id, mode: 'after' });
        }
        notify('ok', '步数达标了 · ' + p.val + ' / ' + p.target + ' 步');
        return;
      }
    }
    notify('ok', recId ? '已更新这条记录' : '已记录');
  }

  function saveMoveNotify(form) {
    if (!LB.state.modules) LB.state.modules = {};
    const m = moveModule();
    m.notify = !!form.querySelector('[name="notify"]').checked;
    /* v177：渠道改由「新建 / 编辑运动」弹窗管理，这里不再读写，免得把已选渠道冲成默认值 */
    if (!Array.isArray(m.notifyChannels) || !m.notifyChannels.length) m.notifyChannels = ['browser'];
    /* v216：notifyScenes 假开关已撤，不再写入（旧数据保留不删） */
    m.updatedAt = new Date().toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save(); render();
    notify('ok', '提醒设置已保存');
  }

  function movePushFixed(s) {
    const m = moveModule();
    if (!Array.isArray(m.records)) m.records = [];
    const now = new Date();
    m.records.push(normalizeMoveRecord({
      sportId: s.id, key: s.key, d: todayStr(), at: now.toISOString(), hour: now.getHours(),
      steps: s.fixedSteps, recMode: 'fixed', updatedAt: now.toISOString()
    }));
    m.updatedAt = now.toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    render();
    const p = moveProgress(s, todayStr());
    /* v184：固定步数也一样 —— 达标后紧接着补「运动后数据（距离）」 */
    if (p.val >= p.target && moveDataFields(s, s.key).length) {
      const last = m.records[m.records.length - 1];
      if (last) {
        markMovePending(last.id);
        moveRecordModal({ sportId: s.id, recordId: last.id, mode: 'after' });
        notify('ok', '步数达标了 · ' + p.val + ' / ' + p.target + ' 步');
        return;
      }
    }
    notify('ok', p.val >= p.target
      ? ('已记录 +' + s.fixedSteps + ' 步 · 今日达标 ' + p.val + ' / ' + p.target)
      : ('已记录 +' + s.fixedSteps + ' 步 · 累计 ' + p.val + ' / ' + p.target + ' 步'));
  }

  function moveDoSport(id) {
    const s = moveSportById(id);
    if (!s) return;
    if (moveIsRest(s)) { notify('warn', '今天是这项运动的休息日，按计划休息'); return; }
    /* v181：上一次还没记录数据时，「去运动」直接转成「记录数据」，绝不加次数 */
    const pend = movePendingRec(s);
    if (pend) { moveRecordModal({ sportId: id, recordId: pend.id }); return; }
    if (moveSportDone(s, todayStr())) { moveUndoSport(id); return; }
    if (s.key === 'steps') {
      if (s.recMode === 'fixed') { movePushFixed(s); return; }
      moveRecordModal({ sportId: id });
      return;
    }
    /* 非步数（v181）：先记一条「待填数据」的记录 —— 算这次运动已完成，
       然后立刻打开数据表单；填完或明确跳过，主按钮才回到「去运动」。 */
    const m = moveModule();
    if (!Array.isArray(m.records)) m.records = [];
    const now = new Date();
    const rec = normalizeMoveRecord({
      sportId: s.id, key: s.key, d: todayStr(), at: now.toISOString(),
      hour: now.getHours(), pending: true
    });
    m.records.push(rec);
    m.updatedAt = now.toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    render();
    moveRecordModal({ sportId: id, recordId: rec.id, mode: 'after' });
  }

  function moveSkipConfirm(recId) {
    openModal(
      '<div class="modal-card" style="max-width:440px">' +
        '<h3>跳过不记录这次的数据？</h3>' +
        '<p class="sp-hint" style="margin:12px 0 0;font-size:12.5px">' +
          '跳过之后，这一次运动仍然算完成；但<b>数据统计页不会显示它的详细数据</b>' +
          '（时长、距离、配速、心率等）。之后也可以点卡片右上角的「待补」补录。' +
        '</p>' +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">回去填写</button>' +
          '<button type="button" class="btn primary" data-act="move-skip-ok" data-rec="' + esc(recId) + '">确定跳过</button>' +
        '</div>' +
      '</div>');
  }

  function moveSkipRec(recId) {
    const m = moveModule();
    if (!Array.isArray(m.records)) return;
    let hit = false;
    m.records = m.records.map(function (r) {
      if (r.id !== recId) return r;
      hit = true;
      return Object.assign({}, r, { pending: false, skipped: true, updatedAt: new Date().toISOString() });
    });
    if (!hit) { closeModal(); render(); return; }
    m.updatedAt = new Date().toISOString();
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    closeModal();
    render();
    notify('warn', '已跳过：这次算完成，统计里没有它的详细数据');
  }

  function moveUndoSport(id) {
    const s = moveSportById(id);
    if (!s) return;
    const recs = moveRecsOfSport(s, todayStr());
    if (!recs.length) { notify('warn', '今天还没有记录'); return; }
    const last = recs[recs.length - 1];
    const m = moveModule();
    /* v198：撤销也走软删除（留墓碑，防止另一台设备同步回来把它复活） */
    const delAt = new Date().toISOString();
    m.records = (m.records || []).map(function (r) {
      if (!r || r.id !== last.id) return r;
      return Object.assign({}, r, { deletedAt: delAt, updatedAt: delAt });
    });
    m.updatedAt = delAt;
    LB.state.modules.move = m;
    LB.state.modulesAt = Date.now();
    save();
    render();
    notify('ok', '已撤销最后一条记录');
  }

  function moveDelSport(id, anchor) {
    const s = moveSportById(id);
    if (!s) return;
    const n = moveRecords().filter(function (r) { return r && r.sportId === id; }).length;
    openConfirmPop(anchor, function () {
      const m = moveModule();
      const sportIdx = (m.sports || []).findIndex(function (x) { return x.id === id; });
      const sportItem = sportIdx >= 0 ? m.sports[sportIdx] : s;
      const removedRecs = (m.records || []).filter(function (r) { return r && r.sportId === id; });
      m.sports = (m.sports || []).filter(function (x) { return x.id !== id; });
      m.records = (m.records || []).filter(function (r) { return !(r && r.sportId === id); });
      m.updatedAt = new Date().toISOString();
      LB.state.modules.move = m;
      LB.state.modulesAt = Date.now();
      save();
      render();
      /* 撤销：把运动实例与全部记录按原位置塞回去 */
      notifyUndoable('已删除「' + s.name + '」', '连带 ' + n + ' 条运动记录一起移除', function () {
        const m2 = moveModule();
        if (!m2.sports.some(function (x) { return x.id === id; })) {
          m2.sports.splice(Math.min(Math.max(sportIdx, 0), m2.sports.length), 0, sportItem);
        }
        removedRecs.forEach(function (r) {
          if (!m2.records.some(function (x) { return x && x.id === r.id; })) m2.records.push(r);
        });
        m2.updatedAt = new Date().toISOString();
        LB.state.modules.move = m2;
        LB.state.modulesAt = Date.now();
        save();
        render();
      }, '「' + s.name + '」及其记录已恢复');
    }, { title: '删除「' + s.name + '」？', desc: '它的 ' + n + ' 条运动记录会一起删除。' });
  }

  function moveEditRecord(rid) {
    if (!moveRecords().some(function (r) { return r.id === rid; })) return;
    moveRecordModal({ recordId: rid });
  }

  function moveDelRecord(rid, keepOpen, anchor) {
    const rec = moveRecords().find(function (r) { return r.id === rid; });
    if (!rec) return;
    /* v249：confirm → 气泡；撤销 = 清掉墓碑（记录本体一直在，恢复是安全的） */
    openConfirmPop(anchor, function () {
      const m = moveModule();
      const sportId = rec.sportId;
      /* v198：软删除 —— 记录不真删，留个墓碑（deletedAt）。
         界面上立刻消失（moveRecords 过滤墓碑），但另一台设备的旧数据同步回来时
         不会把这条「复活」；30 天后墓碑自动清理。 */
      const delAt = new Date().toISOString();
      m.records = (m.records || []).map(function (r) {
        if (!r || r.id !== rid) return r;
        return Object.assign({}, r, { deletedAt: delAt, updatedAt: delAt });
      });
      m.updatedAt = delAt;
      LB.state.modules.move = m;
      LB.state.modulesAt = Date.now();
      save();
      notifyUndoable('记录已删除', moveRecSummary(rec), function () {
        const m2 = moveModule();
        m2.records = (m2.records || []).map(function (r) {
          if (!r || r.id !== rid) return r;
          const back = Object.assign({}, r);
          delete back.deletedAt;
          back.updatedAt = new Date().toISOString();
          return back;
        });
        m2.updatedAt = new Date().toISOString();
        LB.state.modules.move = m2;
        LB.state.modulesAt = Date.now();
        save();
        render();
      }, '这条记录已恢复');
      if (keepOpen && sportId) {
        moveRecordModal({ sportId: sportId });
        render();
      } else {
        closeModal();
        render();
      }
    }, { title: '删除这条记录？', desc: moveRecSummary(rec) });
  }

  /* init 位置：index.html 的 habit.init 之后（所有宿主 let 已声明：mode 1,636 / cloud 1,720 /
     notifyRoute 9,792）。注入的是 getter，读取时点才取值，故对声明位置不敏感；
     宿主函数全是 function 声明，已提升，晚定义的也能取到。 */
  function init(host) {
    if (!host) throw new Error('LB.ui.move.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.move.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] == null) {
        throw new Error('LB.ui.move.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.move.init：' + k + ' 必须传 getter（视图状态会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.move.init：' + k + ' 缺 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, {
        get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true
      });
    }
    closeModal = host.closeModal;
    cloudApi = host.cloudApi;
    countOf = host.countOf;
    habitStreak = host.habitStreak;
    icon = host.icon;
    isPlainObject = host.isPlainObject;
    met = host.met;
    moduleDefaults = host.moduleDefaults;
    moveMet = host.moveMet;
    normalizeMoveRecord = host.normalizeMoveRecord;
    normalizeMoveSport = host.normalizeMoveSport;
    notify = host.notify;
    notifyMoveInstance = host.notifyMoveInstance;
    notifyRouteLoad = host.notifyRouteLoad;
    notifyUndoable = host.notifyUndoable;
    openConfirmPop = host.openConfirmPop;
    openModal = host.openModal;
    render = host.render;
    save = host.save;
    saveMoveInstance = host.saveMoveInstance;
    weekDaysOf = host.weekDaysOf;
    MOVE_CHANS = host.MOVE_CHANS;
    MOVE_FREQ = host.MOVE_FREQ;
    MOVE_PICKABLE = host.MOVE_PICKABLE;
    MOVE_TYPES = host.MOVE_TYPES;
    MOVE_WEEK = host.MOVE_WEEK;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.move = {
    init: init,
    moveMonthCount: moveMonthCount,
    moveLastText: moveLastText,
    moveUsualTime: moveUsualTime,
    moveLastWeekCount: moveLastWeekCount,
    moveRingHtml: moveRingHtml,
    moveCardHtml: moveCardHtml,
    moveModule: moveModule,
    moveSports: moveSports,
    moveRecords: moveRecords,
    moveSportById: moveSportById,
    moveTargetOf: moveTargetOf,
    moveRecsOfSport: moveRecsOfSport,
    moveProgress: moveProgress,
    moveSportDone: moveSportDone,
    movePendingRec: movePendingRec,
    moveIsRestOn: moveIsRestOn,
    moveIsRest: moveIsRest,
    moveFreqText: moveFreqText,
    moveHead: moveHead,
    moveSportRingHtml: moveSportRingHtml,
    moveSportCardHtml: moveSportCardHtml,
    moveSportsHtml: moveSportsHtml,
    moveRecSummary: moveRecSummary,
    moveRecHM: moveRecHM,
    moveRecLogFields: moveRecLogFields,
    moveRecFieldLines: moveRecFieldLines,
    moveStatNum: moveStatNum,
    moveStatBounds: moveStatBounds,
    moveStatKm: moveStatKm,
    moveStatVolume: moveStatVolume,
    moveStatMetricVal: moveStatMetricVal,
    moveStatDayScore: moveStatDayScore,
    moveStatAgg: moveStatAgg,
    moveStatBuckets: moveStatBuckets,
    moveStatLineSvg: moveStatLineSvg,
    moveStatMiniSvg: moveStatMiniSvg,
    moveStatBarsHtml: moveStatBarsHtml,
    moveStatRankHtml: moveStatRankHtml,
    moveStatDistHtml: moveStatDistHtml,
    moveStatRingHtml: moveStatRingHtml,
    moveStatKpiHtml: moveStatKpiHtml,
    moveStatDeltaHtml: moveStatDeltaHtml,
    moveStatMetrics: moveStatMetrics,
    moveStatsHtml: moveStatsHtml,
    moveNotifyHtml: moveNotifyHtml,
    viewMove: viewMove,
    bindMovePage: bindMovePage,
    moveLoadChanCfg: moveLoadChanCfg,
    moveChanState: moveChanState,
    moveSportModal: moveSportModal,
    bindMoveSportForm: bindMoveSportForm,
    saveMoveSportForm: saveMoveSportForm,
    moveSkippedRecs: moveSkippedRecs,
    moveStalePendings: moveStalePendings,
    moveUnfinishedRecs: moveUnfinishedRecs,
    moveRecDayIndexOf: moveRecDayIndexOf,
    moveRecListModal: moveRecListModal,
    moveRecordModal: moveRecordModal,
    moveDataFields: moveDataFields,
    moveFieldsFilled: moveFieldsFilled,
    markMovePending: markMovePending,
    saveMoveRecordForm: saveMoveRecordForm,
    saveMoveNotify: saveMoveNotify,
    movePushFixed: movePushFixed,
    moveDoSport: moveDoSport,
    moveSkipConfirm: moveSkipConfirm,
    moveSkipRec: moveSkipRec,
    moveUndoSport: moveUndoSport,
    moveDelSport: moveDelSport,
    moveEditRecord: moveEditRecord,
    moveDelRecord: moveDelRecord,
  };
})(window);
