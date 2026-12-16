/* 明序 · L4 业务域：习惯（习惯卡 v1/v2 / 七日条 / 管理页 / 月度概览 / 习惯弹窗 / 打卡节奏编辑器）
   阶段 3 批 9（v328）自 index.html 逐函数搬出：27 个函数 / 1,226 行 + 3 个常量。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（只改代码标识符，字符串与注释原样保留）
     2) 2 个宿主 let → V.xxx（habitSort 只读 getter；schedDraft 双向，写点在 initSchedForm 内）
   依赖：L0 assets/tools.js 直取（$ fmt parseD todayStr clamp esc uid）
        + 宿主注入 45 函数 + 2 常量 + 2 accessor（其中 1 个带 setter）+ LB.state = 49 键。
   留 L0 不搬：habitById / activeHabits / assessmentHabits / habitStreak / habitWeek / habitDayAcc /
        habitDueOn / habitTotalCount / habitDayMark / weekMonday / schedOf / intervalDone / schedDueRaw /
        metPeriod / isPeriodic / isSkipped / weekDone / schedDaysText / logHabit / findHabitByName /
        monthHabitsInfo（共用件）/ monthHabitRowsHtml 与 quitHabit（已建包装）/ 2 个迁移 /
        moduleAsHabit 与 moduleHabits（模块转换）/ canAnimate 与 buzz（通用动效原子，注入）。
   ⚠ schedDraft 必须留宿主：index.html 14,392–14,545 的 5 处页面级 document 委托监听
     直接读改它的字段（非函数体引用）。随搬会 ReferenceError，且首次点击才暴露。
   ⚠ habitPulse 是 known-red P2：选择器没跟上习惯卡 2.0（.hc-btn.yes.on / .hw-cell.is-today），
     打卡少一个 260ms 动效。本批只搬不改——修缺陷属阶段 3 收尾后的独立批次。 */
(function (w) {
  'use strict';
  const LB = w.LB;
  const { $, fmt, parseD, todayStr, clamp, esc, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.habit.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 45 个宿主函数依赖（留 L0 的数据层 / 派生层 / 通用组件 / 已拆模块包装） */
  const FN_KEYS = ['buzz', 'canAnimate', 'closeModal', 'countOf', 'craveCn', 'cravingsOf', 'dayCravings', 'gtitleHtml', 'habitById', 'habitDayMark', 'habitDueOn', 'habitStreak', 'icon', 'intervalDone', 'isArchived', 'isModuleAnchor', 'isMultiSlip', 'isPeriodic', 'isPinned', 'isQuitSemantics', 'isSkipped', 'isSmoke', 'met', 'metPeriod', 'notify', 'notifyUndoable', 'openConfirmPop', 'openModal', 'packBlocked', 'quitNeedsCheckin', 'quitSlips', 'quitStartDay', 'quitStreak', 'quitWord', 'render', 'save', 'schedDaysText', 'schedDueRaw', 'schedOf', 'shiftDay', 'streakOn', 'switchRowHtml', 'tsDay', 'tsHHMM', 'weekMonday'];
  /* 2 个常量：整表注入（TIME_RE 被 schedOf/notifyPlanOf 共用，WEEK_CN 全局共用） */
  const CONST_KEYS = ['TIME_RE', 'WEEK_CN'];
  /* 2 个宿主 accessor：habitSort 只读；schedDraft 双向 */
  const LIVE_KEYS = ['habitSort', 'schedDraft'];
  const SETTER_KEYS = ['schedDraft'];

  let buzz = notReady('buzz');
  let canAnimate = notReady('canAnimate');
  let closeModal = notReady('closeModal');
  let countOf = notReady('countOf');
  let craveCn = notReady('craveCn');
  let cravingsOf = notReady('cravingsOf');
  let dayCravings = notReady('dayCravings');
  let gtitleHtml = notReady('gtitleHtml');
  let habitById = notReady('habitById');
  let habitDayMark = notReady('habitDayMark');
  let habitDueOn = notReady('habitDueOn');
  let habitStreak = notReady('habitStreak');
  let icon = notReady('icon');
  let intervalDone = notReady('intervalDone');
  let isArchived = notReady('isArchived');
  let isModuleAnchor = notReady('isModuleAnchor');
  let isMultiSlip = notReady('isMultiSlip');
  let isPeriodic = notReady('isPeriodic');
  let isPinned = notReady('isPinned');
  let isQuitSemantics = notReady('isQuitSemantics');
  let isSkipped = notReady('isSkipped');
  let isSmoke = notReady('isSmoke');
  let met = notReady('met');
  let metPeriod = notReady('metPeriod');
  let notify = notReady('notify');
  let notifyUndoable = notReady('notifyUndoable');
  let openConfirmPop = notReady('openConfirmPop');
  let openModal = notReady('openModal');
  let packBlocked = notReady('packBlocked');
  let quitNeedsCheckin = notReady('quitNeedsCheckin');
  let quitSlips = notReady('quitSlips');
  let quitStartDay = notReady('quitStartDay');
  let quitStreak = notReady('quitStreak');
  let quitWord = notReady('quitWord');
  let render = notReady('render');
  let save = notReady('save');
  let schedDaysText = notReady('schedDaysText');
  let schedDueRaw = notReady('schedDueRaw');
  let schedOf = notReady('schedOf');
  let shiftDay = notReady('shiftDay');
  let streakOn = notReady('streakOn');
  let switchRowHtml = notReady('switchRowHtml');
  let tsDay = notReady('tsDay');
  let tsHHMM = notReady('tsHHMM');
  let weekMonday = notReady('weekMonday');
  let TIME_RE = null;
  let WEEK_CN = null;

  /* 宿主 let 的唯一通道：只读给 getter，双向给 getter + setter（init 里强制校验 setter） */
  const V = {
    get habitSort() { throw new Error('LB.ui.habit.init 未调用：habitSort 尚未注入'); },
    get schedDraft() { throw new Error('LB.ui.habit.init 未调用：schedDraft 尚未注入'); },
    set schedDraft(v) { throw new Error('LB.ui.habit.init 未调用：schedDraft 尚未注入（写）'); },
  };

  /* ============================================================
     以下为自 index.html 原样搬入的 27 个函数（顺序与原文一致）
     ============================================================ */
  const HC_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  const HC_CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function habitWeekLabelled(h, d) {
    const target = Math.max(1, Number(h.target) || 1);
    const q = isQuitSemantics(h);
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    const mon = weekMonday(d);
    const out = [];
    for (let i = 0; i < 7; i++) {
      const ds = shiftDay(mon, i);
      const dt = parseD(ds);
      /* v257：未来只由「今天」判定，不能拿选中日判定——切到 11-25 看这一周时，
         11-26 之后的格子明明是过去（有记录），却被画成「还没到」，记录等于被藏了。 */
      const st = habitDayMark(h, ds, todayStr());
      const c = countOf(ds, h.id);
      /* v257：多次模式的失守日补一个次数角标。
         单次模式一天最多 1 次，标「1」是噪音；养成型没有次数概念，都不加。 */
      const slips = (st === 'fail' && q) ? quitSlips(h, ds) : 0;
      const badge = (slips >= 2 && isMultiSlip(h)) ? '<span class="hw-n">' + slips + '</span>' : '';
      let tip = ds.slice(5) + ' · ';
      if (st === 'future') tip += '还没到';
      else if (st === 'off') tip += '今天不需要做';
      else if (st === 'fail') tip += (q ? ('失守' + (slips > 1 ? ' ' + slips + ' 次' : '')) : '记为未完成');
      else if (st === 'done') tip += (q ? '守住了' : '完成 ' + c + '/' + target);
      else if (st === 'part') tip += '完成 ' + c + '/' + target;
      else tip += (q ? '没打卡' : '没记录');
      /* v257：格子可点开日结气泡。原 title 撤掉——原生提示延迟 1 秒出现，
         会和自绘气泡叠成两层；无障碍信息改挂 aria-label。 */
      out.push('<div class="hw-cell is-' + st + (ds === d ? ' is-today' : '') +
        (st === 'future' ? ' is-future' : '') + '" role="button" tabindex="0"' +
        ' data-act="day-tip" data-hid="' + esc(h.id) + '" data-ds="' + ds + '"' +
        ' aria-label="' + esc(tip) + '">' +
        '<b>' + WD[dt.getDay()] + '</b>' +
        '<i>' + (st === 'done' ? HC_TICK : (st === 'fail' ? HC_CROSS : '')) + badge + '</i></div>');
    }
    return out.join('');
  }
  function habitWeekDone(h, d) {
    const mon = weekMonday(d);
    let n = 0;
    for (let i = 0; i < 7; i++) {
      if (habitDayMark(h, shiftDay(mon, i), todayStr()) === 'done') n++;
    }
    return n;
  }
  function isDeadlineHabit(h) {
    return !!h && h.type === 'build' && !h.med && !!h.deadline &&
      Math.max(1, Number(h.target) || 1) <= 1;
  }
  function checkTimeOf(h, d) {
    if (!isDeadlineHabit(h) || d !== todayStr()) return '';
    const evs = (Array.isArray(LB.state.events) ? LB.state.events : []).filter(function (e) {
      return e && e.id === h.id && e.d === d && Number(e.delta) > 0;
    });
    if (!evs.length) return '';
    const dt = new Date(evs[evs.length - 1].at);
    if (isNaN(dt.getTime())) return '';
    return ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2);
  }
  function deadlineDiff(h, d) {
    if (!isDeadlineHabit(h) || d !== todayStr()) return 0;
    const t = checkTimeOf(h, d);
    if (!t) return 0;
    const toMin = s => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
    const T = toMin(t), D = toMin(h.deadline);
    let diff = T - D;
    if (D <= 240 && T > D + 720) diff -= 1440;
    else if (D > 240 && T < D - 720) diff += 1440;
    return diff;
  }
  function habitBest(h, d) {
    if (!h || h.med) return 0;
    if (isSmoke(h)) {
      const slips = [];
      cravingsOf(h.id).forEach(function (e) {
        if (e.k === 's') {
          const day = tsDay(e.t);
          if (day <= d) slips.push(day);
        }
      });
      if (!slips.length) return streakOn(h, d);
      slips.sort();
      let best = 0, prev = quitStartDay(h);
      slips.forEach(function (day) {
        best = Math.max(best, Math.round((parseD(day) - parseD(prev)) / 86400000));
        prev = day;
      });
      return Math.max(best, Math.round((parseD(d) - parseD(prev)) / 86400000));
    }
    if (h.type === 'quit') {
      /* v204：生效日起戒除类按打卡算最长连续；之前的历史仍按破戒间隔算 */
      if (quitNeedsCheckin(h, d)) {
        const born = quitStartDay(h);
        let best = 0, run = 0, cur = d;
        const span = Math.max(1, Math.round((parseD(d) - parseD(born)) / 86400000) + 1);
        for (let i = 0; i < span; i++) {
          if (met(h, cur)) { run++; if (run > best) best = run; } else run = 0;
          cur = shiftDay(cur, -1);
        }
        return best;
      }
      const slips = [];
      cravingsOf(h.id).forEach(function (e) {
        if (e.k === 's') {
          const day = tsDay(e.t);
          if (day <= d) slips.push(day);
        }
      });
      if (!slips.length) return streakOn(h, d);
      slips.sort();
      let best = 0, prev = quitStartDay(h);
      slips.forEach(function (day) {
        best = Math.max(best, Math.round((parseD(day) - parseD(prev)) / 86400000));
        prev = day;
      });
      return Math.max(best, Math.round((parseD(d) - parseD(prev)) / 86400000));
    }
    const target = Math.max(1, Number(h.target) || 1);
    const ok = ds => countOf(ds, h.id) >= target;
    let earliest = d;
    Object.keys(LB.state.checks || {}).forEach(function (k) { if (k < earliest) earliest = k; });
    const span = Math.max(1, Math.round((parseD(d) - parseD(earliest)) / 86400000) + 1);
    let best = 0, run = 0, cur = d;
    for (let i = 0; i < span; i++) {
      if (ok(cur)) { run++; if (run > best) best = run; } else run = 0;
      cur = shiftDay(cur, -1);
    }
    return best;
  }
  function habitPulse(id, kind) {
    if (kind !== 'on' && kind !== 'slip') return;
    buzz(kind === 'slip' ? [12, 36, 12] : 12);
    if (!canAnimate()) return;
    requestAnimationFrame(function () {
      const card = document.querySelector('.habit-card[data-hid="' + id + '"]');
      if (!card) return;
      /* 只放大「刚点的那颗」和「今天那一格」：撤销不给动效，
         否则点了撤销也像一次奖励。 */
      const pairs = [];
      /* 习惯卡 2.0（v2）的按钮是 .hc-btn.yes.on、「今天」那格是 .hw-cell.is-today；
         v1 的选择器保留在后，老卡与常驻窄卡仍走它们。
         （坑：卡片改版时这类「靠选择器找元素」的辅助逻辑最容易漏，改版后要回搜一次。编号待台账定稿后再补。） */
      const ctrl = card.querySelector('.hc-btn.yes.on, .habit-done, .quit-add, .habit-pips-row .pip.on, .pips .pip.on');
      if (ctrl) pairs.push([ctrl, 1.06]);
      const dot = card.querySelector('.hw-cell.is-today, .hd-dot.today');
      if (dot) pairs.push([dot, 1.5]);
      pairs.forEach(function (t) {
        try {
          t[0].animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(' + t[1] + ')' }, { transform: 'scale(1)' }],
            { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }
          );
        } catch (e) { /* 老浏览器没有 animate 就跳过 */ }
      });
    });
  }
  function habitStateText(h, d) {
    if (h.med) return met(h, d) ? '已完成' : '待打卡';
    /* v103：状态位与按钮用同一组词，不再一个「守住」一个「守住了」 */
    if (isQuitSemantics(h)) {
      const slip = dayCravings(h.id, d).some(function (e) { return e.k === 's'; });
      return slip ? '今天失守了' : '今天守住了';
    }
    /* 截止型：状态位直接写「几点完成的」，比「已完成」信息量大 */
    if (isDeadlineHabit(h)) {
      if (!met(h, d)) return '待打卡';
      return checkTimeOf(h, d) || '已完成';
    }
    const c = countOf(d, h.id), target = Math.max(1, Number(h.target) || 1);
    if (c >= target) return '已完成';
    if (target > 1 && c > 0) return '进行中';
    return '待打卡';
  }  /* 未归档的任务：看板、今日、右栏、日历一律只看这一批 */
  function habitCardV2(h, d) {
    const target = Math.max(1, Number(h.target) || 1);
    const isQ = isQuitSemantics(h);
    const c = countOf(d, h.id);
    const done = met(h, d);
    const skip = isSkipped(d, h.id);
    const slips = isQ ? quitSlips(h, d) : 0;
    const broken = slips > 0;
    const streak = streakOn(h, d);
    const best = habitBest(h, d);

    /* 右上状态：三种文案，两种底色。红只给「还没做完」。
       v204：戒除生效日起没打卡就是「今日待打卡」（走 badge 初值），
       与周条空圈、连续天数断掉保持一致；戒烟与历史仍按「没记失守即守住」。 */
    let badge = '今日待打卡', badgeCls = 'wait';
    /* v262：切到历史日期时前缀换「当日」——11-30 那天说「今日待打卡」是错的。
       养成型下面另有更硬的判定（未完成 / 无需打卡），这里先给戒除、用药和默认态用。 */
    const pastDay = d < todayStr();
    const pre = pastDay ? '当日' : '今日';
    badge = pre + '待打卡';
    if (skip || broken) { badge = pre + '未完成'; badgeCls = 'bad'; }
    else if (done) { badge = pre + '已完成'; badgeCls = 'ok'; }
    else if (schedOf(h).kind === 'interval' && intervalDone(h, d) && !met(h, d)) {
      badge = '未到打卡时间'; badgeCls = 'wait';
    }
    /* v261：切到历史日期时，养成型（每天 / 每周几）按「这一天过完了没有」判——
       没做满就是未完成（0 条也算），不该再挂「待打卡」；
       这一天本来就不需要做的（周一三五型看周二）写「无需打卡」。
       周期型（weekly / interval / monthly）不在此列，见 dayIsOverdue 的注释。
       v264：今日页改成全部列出后，今天不需要做的日子同样要写「今日无需打卡」，
       否则一张没安排的卡挂着「今日待打卡」，比不显示还误导。 */
    const buildLike = !isQuitSemantics(h) && !isSmoke(h) && !h.med;
    const hk = schedOf(h).kind;
    if (buildLike && hk === 'weekdays' && !schedDueRaw(h, d)) {
      badge = pre + '无需打卡'; badgeCls = 'wait';
    } else if (pastDay && buildLike && (hk === 'daily' || hk === 'weekdays')) {
      badge = done ? '已完成' : '未完成';
      badgeCls = done ? 'ok' : 'bad';
    }

    /* 节奏：一句话说清「多久做一次、做到多少」 */
    const sc = schedOf(h);
    let pace = '每天';
    if (isSmoke(h)) pace = '每天保持 0 次';
    else if (isQ) pace = quitNeedsCheckin(h, d) ? '每天打卡守住' : '每天保持 0 次';
    else if (sc.kind === 'weekdays') pace = schedDaysText(sc.days);
    else if (sc.kind === 'weekly') pace = '每周 ' + sc.perWeek + ' 次';
    else if (sc.kind === 'interval') pace = '每 ' + sc.intervalDays + ' 天';
    else if (sc.kind === 'monthly') pace = '每月 ' + sc.day + ' 日';
    else if (isDeadlineHabit(h)) pace = '每天 · ' + h.deadline + ' 前';
    else if (target > 1) pace = '每天 · 目标 ' + target + ' ' + (h.unit || '次');

    /* 计数位的分母跟着节奏走：周型用选中天数，周配额用 perWeek，其余仍是 7 */
    let weekText = '本周 ' + habitWeekDone(h, d) + '/7';
    if (sc.kind === 'weekdays') {
      weekText = '本周 ' + habitWeekDone(h, d) + '/' + sc.days.length;
    } else if (sc.kind === 'weekly') {
      const mp = metPeriod(h, d);
      weekText = mp.left > 0
        ? ('本周 ' + mp.done + '/' + mp.target + ' · 还差 ' + mp.left)
        : ('本周 ' + mp.done + '/' + mp.target + ' · 已达成');
    } else if (sc.kind === 'interval') {
      weekText = '每 ' + sc.intervalDays + ' 天';
    }

    const meta = '<span class="habit-kind ' + (isQ ? 'quit' : 'build') + '">' +
        (isQ ? '戒除' : '养成') + '</span>' +
      '<span class="hc-pace">' + esc(pace) + '</span>' +
      '<span class="hc-sep">·</span>' +
      '<span class="hc-weekn">' + esc(weekText) + '</span>';

    /* 副行：多目标给点阵，戒除给今日得失，右侧永远是连续天数 */
    let sub = '';
    if (isQ) {
      if (broken) {
        const cap = Math.min(slips, 5);
        let dots = '';
        for (let i = 0; i < cap; i++) dots += '<i></i>';
        /* v257：切到历史日期时副行跟着说那一天，不能一律写「今日」 */
        const lead = d === todayStr() ? '今日' : d.slice(5) + ' ';
        sub += '<span class="hc-tally bad">' + lead + '失守<b>' + slips + '</b>次' +
          '<span class="hc-dots">' + dots +
          (slips > 5 ? '<em>+' + (slips - 5) + '</em>' : '') + '</span></span>';
      }
      /* 守住时整行不写：右上角已经说「今日已完成」，再补一句是重复。 */
    } else if (target > 1 && target <= 6) {
      let pips = '';
      for (let i = 1; i <= target; i++) {
        const on = i <= c;
        const val = i === c ? i - 1 : i;
        pips += '<button type="button" class="pip' + (on ? ' on' : '') + '"' +
          ' data-act="habit-set" data-id="' + esc(h.id) + '" data-val="' + val + '"' +
          ' title="第 ' + i + ' ' + esc(h.unit || '次') + '"></button>';
      }
      sub += '<div class="hc-pips"><div class="pips">' + pips + '</div>' +
        '<span class="hc-pipn"><b>' + c + '</b>/' + target + '</span></div>';
    } else if (target > 6) {
      sub += '<div class="stepper">' +
        '<button type="button" data-act="habit-dec" data-id="' + esc(h.id) + '"' +
          (c <= 0 ? ' disabled' : '') + '>−</button>' +
        '<div class="habit-count">' + c + '<span> / ' + target + ' ' + esc(h.unit || '次') + '</span></div>' +
        '<button type="button" data-act="habit-inc" data-id="' + esc(h.id) + '">＋</button></div>';
    }
    sub += '<span class="hc-streak">连续 <b>' + streak + '</b> 天<i>·</i>最长 ' + best + ' 天</span>';

    /* 未完成在左、完成在右；都已完成的卡再点一次是撤销。
       interval 本轮已完成（且今天自己没打卡）→ 两个按钮禁用，显示「未到打卡时间」（BUG-② 的用户语义）。
       做的那天当天 met 为真，不进这条分支，仍可撤销。
       v264：今日页会列出「今天不需要做」的周几型卡，按钮同样置灰——记了也画不出勾，
       反而让人以为没生效，不如明确不让点。 */
    const offDay = hk === 'weekdays' && !schedDueRaw(h, d);
    const notDueYet = (hk === 'interval' && intervalDone(h, d) && !met(h, d)) || offDay;
    const dis = notDueYet ? ' disabled title="' +
      (offDay ? '今天不需要做 · 不在这个节奏里' : '未到打卡时间 · 下一轮开始前不用打卡') + '"' : '';
    const yesText = offDay ? '无需打卡' : (notDueYet ? '未到打卡时间' : (done ? '已完成' : '完成'));
    const acts = '<div class="hc-acts">' +
      '<button type="button" class="hc-btn no' + ((skip || broken) ? ' on' : '') + '"' + dis +
        ' data-act="habit-no" data-id="' + esc(h.id) + '"' +
        ' title="记为今天未完成 · 再点一次撤销">' + HC_CROSS + '<span>未完成</span></button>' +
      '<button type="button" class="hc-btn yes' + (done ? ' on' : '') + '"' + dis +
        ' data-act="habit-ok" data-id="' + esc(h.id) + '"' +
        ' title="' + (notDueYet ? (offDay ? '今天不需要做' : '未到打卡时间')
                         : (isQ ? (broken ? '点一下撤销 1 次失守（点几次撤几次）' : '今天已经守住了')
                         : (done ? '点一下撤销今天的打卡' : '记为今天已完成'))) + '">' +
        HC_TICK + '<span>' + yesText + '</span></button>' +
      '</div>';

    return '<article class="habit-card hcard-v2' + (done ? ' is-done' : '') + '"' +
      ' data-hid="' + esc(h.id) + '"' +
      ' style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
      '<div class="habit-head">' +
        '<span class="hc-dot"></span>' +
        '<div class="habit-title"><b>' + esc(h.name) + '</b><small>' + meta + '</small></div>' +
        '<span class="habit-state ' + badgeCls + '">' + badge + '</span>' +
      '</div>' +
      '<div class="habit-week">' + habitWeekLabelled(h, d) + '</div>' +
      '<div class="habit-sub">' + sub + '</div>' +
      acts +
      (h.note ? '<div class="habit-note">' + esc(h.note) + '</div>' : '') +
      '</article>';
  }
  function habitCard(h, d, compact) {
    /* 非常驻习惯一律走 v2 版式；常驻五项（含用药）继续走下面的旧骨架 */
    if (!compact && !isSmoke(h) && !h.med) return habitCardV2(h, d);
    const c = countOf(d, h.id);
    const done = met(h, d);
    /* compact = 常驻区窄卡（vitalCard 里的戒除卡）继续用旧骨架，"小习惯"重构不波及它 */
    const streak = streakOn(h, d);
    const target = Math.max(1, Number(h.target) || 1);
    /* 截止型：今天晚于截止时刻多少分钟（0 = 没超时 / 不适用） */
    const late = deadlineDiff(h, d);
    const pct = isQuitSemantics(h) ? (done ? 100 : 0) : clamp(c / target, 0, 1) * 100;

    /* 三类卡片的区别只在「换掉哪一块」：
       build 保持：点圆点 = 今天达标
       quit  戒除：点右上角圆圈 = 今天没守住（不点 = 一直守着），骨架和保持完全一样
       smoke 戒烟：双按钮「点一根 / 忍一次」+ 烟盒，是站点自带的特殊卡 */
    const w = quitWord(h);
    const isQ = isQuitSemantics(h);
    const isSmokeH = isSmoke(h);
    const slips = isQ ? quitSlips(h, d) : 0;
    const broken = slips > 0;
    const isToday = d === todayStr();
    let control = '';
    if (isSmokeH) {
      const evs = dayCravings(h.id, d);
      const ns = evs.filter(function (e) { return e.k === 's'; }).length;
      const nr = evs.length - ns;
      const rate = evs.length ? Math.round(nr / evs.length * 100) : null;
      /* 今日页这张窄卡也走同一个闸门：这里还点得动，就又能记出第 21 支 */
      const full = packBlocked(h);
      const smokeAttr = (!isToday || full)
        ? ' disabled title="' + (isToday ? '这包已经抽完了 · 记一笔买烟后才能继续记' : '只能记今天，不能补记历史') + '"'
        : '';
      control = '<div class="crave-pair">' +
          '<button class="crave-btn smoke" data-act="crave-smoke" data-id="' + esc(h.id) + '"' +
            smokeAttr + '>' + w.s + '</button>' +
          '<button class="crave-btn resist" data-act="crave-resist" data-id="' + esc(h.id) + '"' +
            (isToday ? '' : ' disabled title="只能记今天，不能补记历史"') + '>' + w.r + '</button>' +
        '</div>' +
        '<div class="crave-meta">' +
          '<span>' + (isToday ? '今日' : (Number(d.slice(5, 7)) + '/' + Number(d.slice(8, 10)))) + '</span>' +
          '<span>' + w.hero + ' <b>' + ns + '</b></span>' +
          '<span>' + w.hold + ' <b>' + nr + '</b></span>' +
          (rate === null ? '<span class="crave-none">还没有记录</span>'
                         : '<span>抵御率 <b>' + rate + '%</b></span>') +
        '</div>' +
        (evs.length
          ? '<div class="crave-log">' +
              evs.slice(-6).map(function (e) {
                return '<button class="cl-item ' + e.k + '" data-act="crave-tag" data-eid="' + e.id +
                  '" title="点一下补记诱因">' +
                  tsHHMM(e.t) + ' ' + craveCn(e.k, h) + '</button>';
              }).join('') +
              (evs.length > 6 ? '<span class="cl-more">+' + (evs.length - 6) + '</span>' : '') +
              (isToday ? '<button class="cl-item undo" data-act="crave-undo" data-id="' + esc(h.id) + '">撤销</button>' : '') +
            '</div>'
          : '');
    } else if (isQ) {
      /* 戒除跟保持长得完全一样：中间一条可点的横条。
         区别只在填充方向——保持「点了才满」，戒除「守住才满，点一下取消」。
         v103：**不再数失败次数**。单次模式整行删掉（横条空心就是失守，
         一周点阵和「连续守住」已经说清历史）；多次模式保留数字，
         因为一天记几次正是这个习惯本身，但改成事实口径「今天 N 次」，
         不再是「N 次未达标」那种评判。 */
      if (isMultiSlip(h)) {
        /* 多次模式（v79）：主按钮永远可点、点一次加一条，撤销单独放在数字右边。
           **不能沿用 toggle** —— 再点一下就删掉整天记录的话，第二次根本记不进去。
           撤销只退最后一条，不是整天清零。 */
        control = '<button type="button" class="quit-add' + (broken ? ' broken' : '') + '"' +
            ' data-act="quit-add" data-id="' + esc(h.id) + '"' +
            (isToday ? '' : ' disabled title="只能记今天，不能补记历史"') + '>' +
            '<i>' + (broken ? '!' : '✓') + '</i>' +
            '<span>' + (broken ? '又失守一次' : '今天守住了') + '</span>' +
          '</button>' +
          /* 没失守时「今天 0 次」是废话（按钮已经写「今天守住了」），整行不渲染；
             一旦有记录才出现数字和撤销，卡片高度也只在真出事那天变高。 */
          (broken
            ? '<div class="habit-count quit-count"><span>今天 </span>' + slips + '<span> 次</span>' +
                (isToday
                  ? '<button type="button" class="quit-undo" data-act="quit-dec" data-id="' + esc(h.id) + '">撤销</button>'
                  : '') +
              '</div>'
            : '');
      } else {
        control = '<div class="pips"><button type="button" class="pip' + (broken ? '' : ' on') + '"' +
            ' data-act="quit-mark" data-id="' + esc(h.id) + '"' +
            (isToday ? '' : ' disabled') +
            ' aria-label="' + (broken ? '撤销今天的记录' : '标记今天没守住') + '"' +
            ' title="' + (broken ? '点一下撤销今天的记录' : '今天没守住？点一下') + '"></button></div>';
      }
    } else if (target <= 1) {
      /* 目标 1 次：一个通栏按钮，点了就完成，再点就撤销。
         不做「已完成 / 未完成」两个并列按钮：没打卡的时候「未完成」没有语义
         （本来就是未完成），只会常年白占一半宽度。滴答清单的「完成全部」、
         Loop / Streaks 的 toggle 也都是单一主动作 + 二次撤销。
         data-val 直接给 1 / 0，复用 habit-set，不新增 action。 */
      control = '<button type="button" class="habit-done' + (done ? ' on' : '') + '"' +
        ' data-act="habit-set" data-id="' + esc(h.id) + '" data-val="' + (done ? 0 : 1) + '"' +
        ' title="' + (done ? '点一下撤销今天的打卡' : '点一下记为今天已完成') + '">' +
        '<i class="hd-mark">✓</i><span>' + (done ? '已完成 · 点一下撤销' : '今天完成') + '</span>' +
        '</button>';
    } else if (target <= 6) {
      let pips = '';
      for (let i = 1; i <= target; i++) {
        const on = i <= c;
        const val = i === c ? i - 1 : i;
        pips += '<button class="pip ' + (on ? 'on' : '') + '" data-act="habit-set" data-id="' + esc(h.id) +
          '" data-val="' + val + '" title="第 ' + i + ' ' + esc(h.unit || '次') + '"></button>';
      }
      /* v102：一行同时给「点到第几格」和「几 / 几」，不再上下两行 */
      control = '<div class="habit-pips-row"><div class="pips">' + pips + '</div>' +
        '<div class="habit-count">' + c + '<span> / ' + target + ' ' + esc(h.unit || '次') + '</span></div></div>';
    } else {
      control = '<div class="stepper">' +
        '<button data-act="habit-dec" data-id="' + esc(h.id) + '"' + (c <= 0 ? ' disabled' : '') + '>−</button>' +
        '<div class="habit-count">' + c + '<span> / ' + target + ' ' + esc(h.unit || '次') + '</span></div>' +
        '<button data-act="habit-inc" data-id="' + esc(h.id) + '">＋</button>' +
        '</div>';
    }

    /* v100：连续天数不再挤在标题小字里（它是全卡最该被看到的信息），
       标题下只留「目标 N 次」这种真正必要的约束；单次目标连目标值也不写。
       compact（常驻窄卡）保持旧文案，避免动到常驻区。 */
    const sub = compact
      ? (isQ
          ? (isSmokeH
              ? ('连续 ' + streak + ' 天' + w.keep + (streak === 0 ? ' · 今天已记一次' : ''))
              : (broken
                  ? '连续从今天重新数'
                  : ('连续 ' + streak + ' 天' + w.keep)))
          : (h.target > 0 ? '目标 ' + target + ' ' + esc(h.unit || '次') + (streak ? ' · 连续 ' + streak + ' 天' : '') : ''))
      : (isSmokeH
          ? ('连续 ' + streak + ' 天' + w.keep + (streak === 0 ? ' · 今天已记一次' : ''))
          : (!isQ && target > 1
              ? '目标 ' + target + ' ' + esc(h.unit || '次')
              : (isDeadlineHabit(h) ? esc(h.deadline) + ' 前' : '')));
    /* 证据层：连续多少天 + 最近七天的格子。用药靠排期不看 checks，戒烟卡自带
       hero/meta，两者都不叠这一层。 */
    /* 最长纪录只在「比当前长」时出现，否则一句话里两个数字容易看混 */
    const best = (compact || isSmokeH || h.med) ? 0 : habitBest(h, d);
    const proof = (compact || isSmokeH || h.med) ? '' :
      '<div class="habit-weekrow">' +
        '<div class="habit-week">' + habitWeekLabelled(h, d) + '</div>' +
        '<div class="habit-streak">' +
          '<b>' + streak + '</b><i>天</i>' +
        '</div>' +
      '</div>' +
      '<div class="habit-subnote">' +
        (streak > 0 ? (isQ ? '连续守住' : '连续达标')
                    : (isQ && broken ? '从今天重新数' : '今天开始')) +
        (best > streak ? ' · 最长 ' + best + ' 天' : '') +
      '</div>';

    return '<article class="habit-card ' + (done ? 'is-done' : '') + '" data-hid="' + esc(h.id) + '"' +
      ' style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
      '<div class="habit-head">' +
        '<span class="habit-icon">' + esc(h.icon || '✅') + '</span>' +
        '<div class="habit-title"><b>' + esc(h.name) + '</b><small>' +
          (compact ? '' : '<span class="habit-kind ' + (isQ ? 'quit' : 'build') + '">' + (isQ ? '戒除' : '养成') + '</span>') +
          esc(sub) + '</small></div>' +
        /* v100：右上角从「看不懂的圆圈」换成文字状态；戒烟卡状态由 hero/meta 表达，
           这里不再叠一个。compact（常驻窄卡）保留原来的状态灯。 */
        (compact
          ? ((isQ && !isSmokeH)
              ? '<span class="habit-check quit-dot' + (broken ? ' broken' : '') + '">' +
                  (broken ? '!' : '') + '</span>'
              : '<span class="habit-check">✓</span>')
          : (isSmokeH
              ? ''
              : '<span class="habit-state' + (done ? ' on' : '')
                  + ((isQ && broken) || late > 0 ? ' bad' : '') + '"'
                  + (late > 0 ? ' title="比 ' + esc(h.deadline) + ' 晚 ' + late + ' 分"' : '') + '>' +
                  habitStateText(h, d) + '</span>')) +
      '</div>' +
      control +
      proof +
      /* 备注只显示用户自己填的，没填就整块不渲染（虚线也不出现）。
         不要给默认文案——那是替用户说话，还占掉他写自己规则的位置。 */
      (h.note ? '<div class="habit-note">' + esc(h.note) + '</div>' : '') +
      /* 小习惯卡不再画底部进度条：按钮说今天、点阵说历史、多目标还有 n/m 计数，
         三条信息已经够了。compact（常驻窄卡）与戒烟卡保持原样。 */
      (compact || isSmokeH
        ? '<div class="habit-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>'
        : '') +
      '</article>';
  }
  const HABIT_SORTS = [['created', '按创建'], ['progress', '今日进度'], ['streak', '连续天数']];
  function habitSortHtml() {
    return '<div class="habit-sort">' +
      HABIT_SORTS.map(s =>
        '<button type="button" class="tag-chip' + (V.habitSort === s[0] ? ' active' : '') +
        '" data-act="habit-sort" data-sort="' + s[0] + '" title="按' + s[1] + '排序">' + s[1] + '</button>'
      ).join('') +
    '</div>';
  }
  function habitManageRows() {
    const base = LB.alive.habits().filter(h => !h.med && !isArchived(h) && !isModuleAnchor(h));
    const d = todayStr();
    const ratioOf = h => {
      /* 戒烟不写 checks，countOf 恒为 0，只能看 met（当天有没有「点一根」） */
      if (isQuitSemantics(h)) return met(h, d) ? 1 : 0;
      const c = countOf(d, h.id);
      const t = Number(h.target) || 1;
      return Math.min(1, c / t);
    };
    const order = new Map(base.map((h, i) => [h.id, i]));
    const list = base.slice();
    if (V.habitSort === 'progress') {
      list.sort((a, b) => ratioOf(b) - ratioOf(a) || order.get(a.id) - order.get(b.id));
    } else if (V.habitSort === 'streak') {
      list.sort((a, b) => habitStreak(b) - habitStreak(a) || order.get(a.id) - order.get(b.id));
    }
    /* 今日状态：管理页一眼看出今天还剩几个没打。
       保持看次数（0/3 也要说清楚），戒除看有没有破（不点就是守住）。
       v149：符号（✓ / —）要靠猜，改成和习惯卡 v2 同词的三态文字。
       ok = 今日已完成 / wait = 今日待打卡（今天一条都没记）/ bad = 今日未完成。 */
    const todayMark = h => {
      if (isQuitSemantics(h)) {
        return met(h, d)
          ? { k: 'ok', label: '今日已完成', tip: '今日守住了' }
          : { k: 'bad', label: '今日未完成', tip: '今日未达标（记了 ' + quitSlips(h, d) + ' 次）' };
      }
      const c = countOf(d, h.id);
      const t = Math.max(1, Number(h.target) || 1);
      if (c >= t) return { k: 'ok', label: '今日已完成', tip: '今日达标（' + c + '/' + t + '）' };
      if (c > 0) return { k: 'bad', label: '今日未完成', tip: '今日 ' + c + '/' + t + ' ' + (h.unit || '次') };
      return { k: 'wait', label: '今日待打卡', tip: '今天还没有记录（目标 ' + t + ' ' + (h.unit || '次') + '）' };
    };
    return list.map(h => {
      const pin = isPinned(h);
      const tm = todayMark(h);
      /* v202：这里原来还有一条 `h.id === 'h_breathe'` 的「每天一组 · N 次循环 · 建议 15:00」——
         但上面的 base 已经用 !isModuleAnchor(h) 过滤掉了 h_breathe，那条分支永远不执行（死代码），
         而且文案是单点语义（多组多提醒之后「每天一组 / 建议 15:00」都不准），一并删掉。 */
      const detail = isQuitSemantics(h)
        ? (isSmoke(h) ? '戒烟' : '戒除') + ' · 连续 ' + quitStreak(h) + ' 天达标'
        : '养成 · 每天 ' + (h.target || 1) + ' ' + esc(h.unit || '次');
      return '<div class="habit-row" style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
        '<span class="habit-icon sm" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '✅') + '</span>' +
        '<div class="habit-row-info"><b>' + esc(h.name) + '</b><small>' + detail + (h.note ? ' · ' + esc(h.note) : '') + '</small></div>' +
        /* 管理页也要能「看趋势」，不只是改了名字：本周七日条与卡片同一套 habitDayMark */
        '<span class="hr-week habit-week">' + habitWeekLabelled(h, d) + '</span>' +
        '<span class="habit-today ' + tm.k + '" title="' + esc(tm.tip) + '">' + tm.label + '</span>' +
        (pin ? '<span class="pin-tag">常驻</span>' : '') +
        /* 原来是 ✎ / 🗄 / ✕ 三个 emoji 字形，规范禁止用 emoji 当图标，改中文文字按钮 */
        '<span class="row-acts">' +
          '<button type="button" class="row-act" data-act="habit-edit" data-id="' + esc(h.id) + '" title="编辑这个习惯">编辑</button>' +
          (pin ? ''
            : '<button type="button" class="row-act" data-act="habit-archive" data-id="' + esc(h.id) + '" title="归档：不再计入今日与统计，历史保留">归档</button>' +
              '<button type="button" class="row-act danger" data-act="habit-del" data-id="' + esc(h.id) + '" title="永久删除">删除</button>') +
        '</span>' +
        '</div>';
    }).join('');
  }
  function archivedHabitRows() {
    return LB.alive.habits().filter(h => !h.med && isArchived(h) && !isModuleAnchor(h)).map(h => {
      return '<div class="habit-row archived" style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
        '<span class="habit-icon sm" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '✅') + '</span>' +
        '<div class="habit-row-info"><b>' + esc(h.name) + '</b><small>已归档 · 历史打卡保留，不计入今日和统计</small></div>' +
        '<span class="row-acts">' +
          '<button type="button" class="row-act" data-act="habit-restore" data-id="' + esc(h.id) + '" title="恢复到今日与统计">恢复</button>' +
          '<button type="button" class="row-act danger" data-act="habit-del" data-id="' + esc(h.id) + '" title="永久删除">删除</button>' +
        '</span>' +
        '</div>';
    }).join('');
  }
  function schedWdOrder(days) {
    return (Array.isArray(days) ? days : []).slice()
      .sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
  }
  function schedWdSame(a, b) {
    const x = Array.isArray(a) ? a : [], y = Array.isArray(b) ? b : [];
    return x.length === y.length && x.every(function (v, i) { return v === y[i]; });
  }
  function schedWdTagRefresh(day) {
    if (!V.schedDraft) return;
    const host = document.querySelector('#notifyExtra [data-wd-tag="' + day + '"]');
    if (!host) return;
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    const order = schedWdOrder(V.schedDraft.days);
    const first = order[0];
    if (Number(day) === first) {
      host.innerHTML = '<span style="color:var(--muted)">基准</span>';
      return;
    }
    const map = V.schedDraft.timesWd || {};
    const same = schedWdSame(map[String(day)] || [], map[String(first)] || ['07:00']);
    host.innerHTML = same
      ? '<span style="color:var(--muted)">跟随 周' + WD[first] + '</span>'
      : '<a href="#" data-follow="' + day + '" style="color:var(--action)">恢复跟随 周' + WD[first] + '</a>';
  }
  function schedSyncBarHtml() {
    if (!V.schedDraft) return '';
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    const order = schedWdOrder(V.schedDraft.days);
    const first = order[0];
    if (order.length < 2 || first === undefined) return '';
    const map = V.schedDraft.timesWd || {};
    const base = map[String(first)] || ['07:00'];
    const pend = order.filter(function (d) {
      return d !== first && !schedWdSame(map[String(d)] || [], base);
    }).length;
    return '<div data-follow-bar style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px">' + (pend
      ? '<button type="button" class="btn new" data-follow-all="1" style="font-size:12px;padding:3px 10px">' +
        '全部跟随 周' + WD[first] + '</button>' +
        '<span style="font-size:11px;color:var(--muted)">还有 ' + pend + ' 天是单独设置</span>'
      : '<span style="font-size:12px;color:var(--muted)">所有天都已跟随 周' + WD[first] + '</span>') + '</div>';
  }
  function schedSyncBarRefresh() {
    const host = document.querySelector('#notifyExtra [data-follow-bar]');
    const html = schedSyncBarHtml();
    if (!host) return;
    if (!html) { host.remove(); return; }
    const box = document.createElement('div');
    box.innerHTML = html;
    if (box.firstElementChild) host.replaceWith(box.firstElementChild);
  }
  function habitMonthRow(h, y, m, upto) {
    let hit = 0, due = 0;
    for (let i = 1; i <= upto; i++) {
      const d = fmt(new Date(y, m, i));
      if (!habitDueOn(h, d)) continue;
      due++;
      if (met(h, d)) hit++;
    }
    return { id: h.id, name: String(h.name || '未命名'), med: !!h.med,
             hit: hit, due: due, rate: due ? hit / due : 0 };
  }
  function habitMonthOverview() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const upto = now.getDate();
    const list = (LB.alive.habits() || [])
      .filter(h => h && !isArchived(h) && !h.optional && !isModuleAnchor(h) && !isPeriodic(h))
      .map(h => habitMonthRow(h, y, m, upto))
      .filter(r => r.due > 0);
    if (!list.length) return '';

    /* 排名按达标率，但**只让本月应打卡 ≥5 次的参与**：
       比天数的话，「每周一次」的习惯永远垫底（最多 4 天）；
       比率的活，「做满 4 次 = 100%」又会压过「23 天 92%」。
       把低频的排除掉，剩下的频率相近，率才有可比性。 */
    const MIN_DUE = 5;
    const ranked = list.filter(r => r.due >= MIN_DUE).sort(function (a, b) {
      return (b.rate - a.rate) || (b.hit - a.hit) || a.name.localeCompare(b.name);
    });
    const top = ranked.length ? ranked[0] : null;
    const never = list.filter(r => r.hit === 0);
    /* 最低只在「至少达标过一天」里挑：0 天的那批已经归到「从未完成」，
       否则同一个人会同时出现在两栏里。全都 0 天时 low 为空。 */
    const scored = ranked.filter(r => r.hit > 0);
    const low = scored.length ? scored[scored.length - 1] : null;

    let hitSum = 0, dueSum = 0;
    list.forEach(function (r) { hitSum += r.hit; dueSum += r.due; });
    const rateAll = dueSum ? Math.round(hitSum / dueSum * 100) : 0;

    /* 上月同期：只取到「上月的今天号」，不然月初就跟整月比，永远显示下降 */
    const pmY = m === 0 ? y - 1 : y;
    const pmM = m === 0 ? 11 : m - 1;
    const pmLast = new Date(pmY, pmM + 1, 0).getDate();
    const pmUpto = Math.min(upto, pmLast);
    let pmHit = 0;
    (LB.alive.habits() || []).filter(h => h && !isArchived(h) && !h.optional && !isModuleAnchor(h))
      .forEach(function (h) { pmHit += habitMonthRow(h, pmY, pmM, pmUpto).hit; });
    const delta = hitSum - pmHit;
    const deltaText = delta === 0 ? '持平' : (delta > 0 ? '↑ ' + delta + ' 天' : '↓ ' + (-delta) + ' 天');
    const deltaSub = '上月同期 ' + pmHit + ' 天';

    const fmtRow = function (r, sub) {
      return '<b>' + esc(r.name) + '</b><span>' + sub + '</span>';
    };
    const pct = function (r) { return Math.round(r.rate * 100) + '%'; };
    const neverText = never.length
      ? esc(never.slice(0, 2).map(r => r.name).join('、')) + (never.length > 2 ? ' 等 ' + never.length + ' 个' : '')
      : '';

    return '<section class="panel hsum">' +
      '<div class="panel-head"><h3>本月概览</h3>' +
        '<span class="hsum-range">' + (m + 1) + '月1日 – ' + (m + 1) + '月' + upto + '日 · ' +
          list.length + ' 项' + (list.some(r => r.med) ? '（含用药）' : '') + '</span></div>' +
      '<div class="hsum-kpi">' +
        '<div class="hs-k"><small>达标总天数</small><b>' + hitSum + ' <i>天</i></b>' +
          '<span class="hs-long">应打卡 ' + dueSum + ' 天</span>' +
          '<span class="hs-short">应打卡 ' + dueSum + '</span></div>' +
        '<div class="hs-k"><small>平均达标率</small><b>' + rateAll + ' <i>%</i></b>' +
          '<span class="hs-long">达标天数 ÷ 应打卡天数</span>' +
          '<span class="hs-short">达标 ÷ 应打卡</span></div>' +
        '<div class="hs-k"><small>比上月同期</small><b>' + deltaText + '</b>' +
          '<span class="hs-long">' + deltaSub + '</span>' +
          '<span class="hs-short">上月 ' + pmHit + ' 天</span></div>' +
      '</div>' +
      '<div class="hsum-list">' +
        '<div class="hs-l"><small>达标最高</small>' +
          (top ? fmtRow(top, top.hit + ' 天 / ' + pct(top))
               : '<b class="hs-none">—</b><span>本月还没有应打卡满 ' + MIN_DUE + ' 次的习惯</span>') + '</div>' +
        '<div class="hs-l"><small>达标最低</small>' +
          (low ? fmtRow(low, low.hit + ' 天 / ' + pct(low))
               : '<b class="hs-none">—</b><span>本月还没有习惯达标</span>') + '</div>' +
        '<div class="hs-l"><small>从未完成</small>' +
          (never.length
            ? '<b>' + neverText + '</b><span>本月 0 天达标</span>'
            : '<b class="hs-none">没有</b><span>每个习惯本月都至少达标 1 天</span>') + '</div>' +
      '</div>' +
    '</section>';
  }
  function viewHabits() {
    const rows = habitManageRows();
    const archivedRows = archivedHabitRows();
    return '' +
      '<div class="page-head"><div><h2>习惯</h2><p>管理每日习惯。喝水、运动、478呼吸法、戒烟已移到左侧独立页面，用药在「用药」页单独管理。</p></div>' +
        '<button class="btn new" data-act="habit-new">＋ 添加习惯</button></div>' +
      habitMonthOverview() +
      /* 有归档才分两栏：平时归档为空时左栏占满，不留一块常年空着的板 */
      '<div class="habits-wrap' + (archivedRows ? ' has-arch' : '') + '">' +
      '<div class="panel habits-main"><div class="panel-head"><h3>我的习惯</h3>' + habitSortHtml() + '</div>' +
        (rows || '<div class="empty-box">还没有习惯，点右上角添加一个。</div>') +
        '<p class="hint">归档后不计入今日、日历和统计，但历史打卡保留。</p>' +
      '</div>' +
      (archivedRows ? '<div class="panel habits-arch"><h3>已归档</h3>' + archivedRows +
        '<p class="hint">恢复后会重新出现在今日、日历和统计里；永久删除才会移除历史打卡。</p></div>' : '') +
      '</div>';
  }
  function bindHabitForm() {
    const form = $('#habit-form');
    if (!form) return;
    const type = form.querySelector('[name="type"]');
    const target = form.querySelector('[name="target"]');
    if (!type || !target) return;
    const sync = () => {
      const tv = type.value;
      const isQuitT = tv === 'quit' || tv === 'smoke';
      const isSmokeType = tv === 'smoke';
      if (isQuitT) {
        target.disabled = true;
        target.value = '1';
      } else {
        target.disabled = false;
        if (!target.value || Number(target.value) < 1) target.value = '1';
      }
      /* 戒除专属区（开始日期 + 烟字段）只在「戒除 / 戒烟」时出现 */
      form.querySelectorAll('[data-quit-only]').forEach(el => { el.hidden = !isQuitT; });
      /* 烟专属字段（每天几支 / 烟价 / 一包几支）只在戒烟时出现。
         「不熬夜」出现「一包多少钱」会让人莫名其妙。 */
      form.querySelectorAll('[data-smoke-only]').forEach(el => { el.hidden = !isSmokeType; });
      /* 「打卡方式」只给通用戒除：戒烟走双按钮，不适用单次/多次 */
      form.querySelectorAll('[data-quit-plain]').forEach(el => { el.hidden = tv !== 'quit'; });
      /* 提示文案按「戒烟 / 单次戒除 / 多次戒除」三选一，切下拉时要跟着变 */
      const slipSel = form.querySelector('[name="slipMode"]');
      const isMulti = tv === 'quit' && !!slipSel && slipSel.value === 'multi';
      form.querySelectorAll('[data-quit-hint]').forEach(el => {
        const kind = el.dataset.quitHint;
        if (kind === 'smoke') { el.hidden = !isSmokeType; return; }
        if (tv !== 'quit') { el.hidden = true; return; }
        el.hidden = (el.dataset.slip || 'once') !== (isMulti ? 'multi' : 'once');
      });
      /* 「目标次数 / 单位」对戒除没意义，disabled 留着只会让人以为坏了 */
      ['target', 'unit'].forEach(function (nm) {
        const el = form.querySelector('[name="' + nm + '"]');
        const f = el && el.closest('.field');
        if (f) f.hidden = isQuitT;
      });
    };
    type.addEventListener('change', sync);
    /* 只改「打卡方式」不改类型时，提示文案也要跟着换 */
    const slipPicker = form.querySelector('[name="slipMode"]');
    if (slipPicker) slipPicker.addEventListener('change', sync);
    sync();
    /* 通知频率联动：weekly 显示「每周几」，monthly 显示「每月几号」 */
    const freq = form.querySelector('[name="notifyFreq"]');
    if (freq) {
      const syncFreq = () => {
        form.querySelectorAll('[data-habit-freq]').forEach(field => {
          const kind = field.dataset.habitFor || '';
          field.style.display = kind === freq.value ? '' : 'none';
        });
      };
      freq.addEventListener('change', syncFreq);
      syncFreq();
    }
  }
  function schedRender() {
    /* 从 daily 切到别的节奏时，参数字段还不存在——在这里补齐默认值，
       否则 schedDraft.days.indexOf 会直接报错 */
    if (V.schedDraft) {
      if (V.schedDraft.kind === 'weekdays') {
        if (!Array.isArray(V.schedDraft.days)) V.schedDraft.days = [1, 3, 5];
        /* 全取消时界面不能全空——回落周一三五，保存时 schedOf 也会归一化 */
        if (!V.schedDraft.days.length) V.schedDraft.days = [1, 3, 5];
      }
      if (V.schedDraft.kind === 'weekly' && !V.schedDraft.perWeek) V.schedDraft.perWeek = 3;
      if (V.schedDraft.kind === 'interval' && !V.schedDraft.intervalDays) V.schedDraft.intervalDays = 3;
    }
    const root = document.getElementById('schedKind');
    if (!root || !V.schedDraft) return;
    root.querySelectorAll('[data-sched]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.sched === V.schedDraft.kind);
    });
    /* 批 5：戒除类禁选 weekly/interval（置灰）；目标次数决定每日时间行数 */
    const tSel = document.querySelector('#habit-form [name="type"]');
    const isQuitType = tSel && tSel.value === 'quit';
    root.querySelectorAll('[data-sched]').forEach(function (b) {
      const banned = isQuitType && (b.dataset.sched === 'weekly' || b.dataset.sched === 'interval');
      b.disabled = banned;
      b.style.opacity = banned ? '.45' : '';
      if (banned) b.classList.remove('on');
    });
    const tgtEl = document.querySelector('#habit-form [name="target"]');
    const tgt = Math.max(1, Number(tgtEl && tgtEl.value) || 1);
    /* 时间行工具：arr 与 target 对齐（不足补 07:00，超出裁掉） */
    const alignTimes = function (arr) {
      const a = (Array.isArray(arr) && arr.length ? arr : ['07:00']).slice(0, tgt);
      while (a.length < tgt) a.push('07:00');
      return a;
    };
    /* v288：多次目标的时间行加「第一次提醒…」序号——否则几个时间框长得一样，
       用户分不清哪个是第几次。单行时不加标签，避免废话。
       weekday 的时间行还要带 data-wd（天），因为是「按天 × 按次」两级矩阵。 */
    const timeRows = function (arr, attr, dayKey) {
      const list = alignTimes(arr);
      const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
      return list.map(function (t, i) {
        const lab = list.length > 1
          ? '<span style="font-size:12px;color:var(--muted);min-width:74px">第' + (CN[i] || (i + 1)) + '次提醒</span>'
          : '';
        const dk = (dayKey === undefined || dayKey === null) ? '' : ' data-wd="' + dayKey + '"';
        return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' + lab +
          '<input type="time" value="' + t + '" data-' + attr + '="' + i + '"' + dk + ' style="flex:1"></div>';
      }).join('');
    };
    /* v294：改用全站统一的 `.chan-row`（任务/用药/债务/倒数日同款）。
       原来这里是手写 inline-flex + 无 nowrap，中文可在任意字间断行，
       于是「企业微信」被压成两行、「浏览器」压成三行（陛下截图）。 */
    const chRows = function () {
      const cur = (Array.isArray(V.schedDraft.channels) && V.schedDraft.channels.length)
        ? V.schedDraft.channels : ['wecom', 'browser'];
      return '<div class="chan-row">' +
        [['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],
         ['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']].map(function (c) {
          return '<label><input type="checkbox" data-channel="' + c[0] + '"' +
            (cur.indexOf(c[0]) >= 0 ? ' checked' : '') + '> ' + c[1] + '</label>';
        }).join('') + '</div>' +
      '<p style="font-size:11px;color:var(--muted);margin:4px 0 0">与通知路由的板块开关取交集——两边都开才会发</p>';
    };
    /* 2A 拆分：参数 → schedExtra（内嵌块）；渠道 + 时间 → notifyExtra（提醒区） */
    const ex = document.getElementById('schedExtra');
    const nx = document.getElementById('notifyExtra');
    if (!ex || !nx) return;
    let param = '';
    if (V.schedDraft.kind === 'weekdays') {
      param += '<div class="field" style="margin-bottom:0"><span>哪几天（可多选）</span><div class="sched-days">' +
        ['一', '二', '三', '四', '五', '六', '日'].map(function (w, i) {
          const real = (i + 1) % 7;
          return '<button type="button" data-day="' + real + '" class="' +
            (V.schedDraft.days.indexOf(real) >= 0 ? 'on' : '') + '">周' + w + '</button>';
        }).join('') + '</div></div>';
    } else if (V.schedDraft.kind === 'weekly') {
      param += '<div class="field" style="margin-bottom:0;max-width:220px"><span>每周几次</span><div class="sched-num">' +
        '<input type="number" min="1" max="7" data-sw="perWeek" value="' + V.schedDraft.perWeek + '"> 次 / 周</div></div>';
    } else if (V.schedDraft.kind === 'interval') {
      param += '<div class="field" style="margin-bottom:0;max-width:220px"><span>间隔天数</span><div class="sched-num">每 ' +
        '<input type="number" min="2" max="60" data-sw="intervalDays" value="' + V.schedDraft.intervalDays + '"> 天一次</div></div>';
    }
    ex.innerHTML = param;
    ex.style.display = param ? '' : 'none';   /* daily 无参数，隐藏空盒子 */
    /* 提醒区：渠道 + 时间矩阵（按节奏适配） */
    let body = '<div class="field"><span>通知渠道</span>' + chRows() + '</div>';
    if (V.schedDraft.kind === 'weekdays') {
      /* 每个选中日各配各的时间（口径已锁：选中日 × 当日次数）
         v288：按展示序（周一 → 周日）排，周日放最后。
         v289：展示序第一个选中日 = 基准日；没单独设置过的天（与基准日时间一致）
               标「跟随 周X」，保存时不写该天的键，改基准日它就自动跟着变；
               改过任一行 → 自动变「单独设置」，并给「恢复跟随」入口。 */
      const WD = ['日', '一', '二', '三', '四', '五', '六'];
      const order = schedWdOrder(V.schedDraft.days);
      if (!V.schedDraft.timesWd) V.schedDraft.timesWd = {};
      const first = order[0];
      if (first !== undefined && !Array.isArray(V.schedDraft.timesWd[String(first)])) {
        V.schedDraft.timesWd[String(first)] = ['07:00'];
      }
      const baseRaw = (first !== undefined && Array.isArray(V.schedDraft.timesWd[String(first)]))
        ? V.schedDraft.timesWd[String(first)] : ['07:00'];
      const firstArr = first === undefined ? ['07:00'] : alignTimes(baseRaw);
      /* v289：对齐后的数组要写回草稿。不写回的话基准日还是「没补齐」的短数组，
         与其它天的长度不一致，改基准日时的「谁在跟随」判定会全部失败（线上实测）。
         只补不截：目标次数输入框清空时会临时按 1 行对齐，若顺手截掉多余时间，
         用户把次数改回来时已填的时段就没了——超出部分原样留在草稿里。 */
      if (first !== undefined) V.schedDraft.timesWd[String(first)] = firstArr.concat(baseRaw.slice(firstArr.length));
      /* 先把每天的「对齐后数组 + 是否跟随」算出来，再决定要不要出「一键全部跟随」 */
      const dayInfo = order.map(function (d) {
        const k = String(d);
        const raw = Array.isArray(V.schedDraft.timesWd[k]) ? V.schedDraft.timesWd[k] : firstArr.slice();
        const arr = alignTimes(raw);
        V.schedDraft.timesWd[k] = arr.concat(raw.slice(arr.length));
        return { d: d, arr: arr, follow: d !== first && schedWdSame(arr, firstArr) };
      });
      /* v293：存量习惯（旧版本把每天存成了独立值）逐天点太麻烦，给一个一键入口。
         只在「还有单独设置的天」时出现，全部跟随了就换成一行说明，不留死按钮。 */
      const syncBar = schedSyncBarHtml();
      const wdParts = dayInfo.map(function (x) {
        const d = x.d;
        const tag = d === first
          ? '<span style="color:var(--muted)">基准</span>'
          : x.follow
            ? '<span style="color:var(--muted)">跟随 周' + WD[first] + '</span>'
            : '<a href="#" data-follow="' + d + '" style="color:var(--action)">恢复跟随 周' + WD[first] + '</a>';
        return '<div class="field"><div style="display:flex;align-items:baseline;gap:8px">' +
          '<span>周' + WD[d] + ' · ' + tgt + ' 次提醒</span>' +
          '<span data-wd-tag="' + d + '" style="font-size:11px">' + tag + '</span></div>' +
          timeRows(V.schedDraft.timesWd[String(d)], 'wtime', d) + '</div>';
      }).join('');
      body += syncBar + wdParts;
    } else if (V.schedDraft.kind === 'weekly') {
      /* v288：每周 N 次改成每天定点推送一次，内容带本周进度；
         本周凑够 N 次后当天起停推，下周一自动恢复（服务端按「本周一至今累计」判）。
         v289：时间框与「每 N 天」同一尺寸（整行宽），不再窄半截。 */
      if (!TIME_RE.test(String(V.schedDraft.weeklyTime || ''))) V.schedDraft.weeklyTime = '20:00';
      body += '<div class="field"><span>每天推送时间</span>' +
        '<div style="display:flex;align-items:center;gap:8px">' +
        '<input type="time" data-wktime="1" value="' + V.schedDraft.weeklyTime + '" style="flex:1"></div>' +
        '<p style="font-size:11px;color:var(--muted);margin:6px 0 0">每天在这个时间推送一次，内容带本周进度；' +
        '本周完成 ' + V.schedDraft.perWeek + ' 次后停推，下周一恢复。</p></div>';
    } else if (V.schedDraft.kind === 'interval') {
      body += '<div class="field"><span>本轮要求日的提醒时间</span>' +
        timeRows([V.schedDraft.timesInterval || '09:00'], 'itime') + '</div>';
    } else {
      const n = Math.max(1, tgt);
      if (!Array.isArray(V.schedDraft.timesDaily) || !V.schedDraft.timesDaily.length) V.schedDraft.timesDaily = ['07:00'];
      body += '<div class="field"><span>提醒时间（每天 ' + n + ' 次）</span>' +
        timeRows(V.schedDraft.timesDaily, 'dtime') + '</div>';
    }
    nx.innerHTML = body;
  }
  function initSchedForm(h) {
    V.schedDraft = schedOf(h);
    /* 回填通知计划：编辑时显示已保存的时间/渠道。
       没有这段，渲染按默认 07:00 显示、保存再把默认写回——配置被静默覆盖。 */
    const np = (h && h.notifyPlan && typeof h.notifyPlan === 'object') ? h.notifyPlan : null;
    if (np) {
      if (Array.isArray(np.daily)) V.schedDraft.timesDaily = np.daily.slice();
      if (np.wd && typeof np.wd === 'object') V.schedDraft.timesWd = JSON.parse(JSON.stringify(np.wd));
      if (np.intervalTime) V.schedDraft.timesInterval = String(np.intervalTime);
      if (np.weeklyTime) V.schedDraft.weeklyTime = String(np.weeklyTime);
      if (Array.isArray(np.channels)) V.schedDraft.channels = np.channels.slice();
    }
    /* v288：老习惯（只有 suggestTime/notifyFreq，没有 notifyPlan）首次用新版弹窗编辑时，
       以前只读 notifyPlan，回填不到就按默认 07:00 显示，一保存就把原时间覆盖掉。
       这里用旧的 suggestTime 补空缺——只在「确实没配过」时补，不覆盖已有值。
       v289：weekdays 先补基准日，其余缺键的天跟随基准日（不能各自补成 suggestTime，
       否则「跟随」在重开后就变成一堆独立值）。 */
    const legacyT = TIME_RE.test(String((h && h.suggestTime) || '')) ? String(h.suggestTime) : '';
    if (V.schedDraft.kind === 'weekdays') {
      const order = schedWdOrder(V.schedDraft.days);
      const firstK = String(order[0]);
      V.schedDraft.timesWd = V.schedDraft.timesWd || {};
      if (!Array.isArray(V.schedDraft.timesWd[firstK]) || !V.schedDraft.timesWd[firstK].length) {
        V.schedDraft.timesWd[firstK] = [legacyT || '07:00'];
      }
      order.forEach(function (d) {
        const k = String(d);
        if (!Array.isArray(V.schedDraft.timesWd[k]) || !V.schedDraft.timesWd[k].length) {
          V.schedDraft.timesWd[k] = V.schedDraft.timesWd[firstK].slice();
        }
      });
    } else if (legacyT) {
      if (V.schedDraft.kind === 'daily') {
        if (!Array.isArray(V.schedDraft.timesDaily) || !V.schedDraft.timesDaily.length) V.schedDraft.timesDaily = [legacyT];
      } else if (V.schedDraft.kind === 'interval') {
        if (!V.schedDraft.timesInterval) V.schedDraft.timesInterval = legacyT;
      } else if (V.schedDraft.kind === 'weekly') {
        if (!V.schedDraft.weeklyTime) V.schedDraft.weeklyTime = legacyT;
      }
    }
    if (V.schedDraft.kind === 'weekly' && !TIME_RE.test(String(V.schedDraft.weeklyTime || ''))) {
      V.schedDraft.weeklyTime = '20:00';
    }
    schedRender();
  }
  function habitModal(habit) {
    const isNew = !habit;
    const h = habit || { name: '', icon: '✅', type: 'build', target: 1, unit: '次', color: '#2f6f5e', note: '' };
    setTimeout(function () { initSchedForm(h); }, 30);
    const hWeek = Number.isFinite(Number(h.notifyWeekday)) ? clamp(Number(h.notifyWeekday), 0, 6) : 1;
    const weekOpts = WEEK_CN.map((label, i) =>
      '<option value="' + i + '"' + (hWeek === i ? ' selected' : '') + '>周' + label + '</option>').join('');
    openModal('' +
      '<form class="modal-card" id="habit-form" data-id="' + esc(h.id || '') + '"' +
        (isNew ? ' data-new="1"' : '') + '>' +
        '<h3>' + (isNew ? '添加习惯' : '编辑习惯') + '</h3>' +
        '<div class="form-grid habit-2a">' +
          gtitleHtml('基础', '') +
          '<div class="grid g2">' +
            '<label class="field"><span>图标（emoji）<a class="field-link" href="https://www.emojiall.com/zh-hans" target="_blank" rel="noopener">更多图标</a></span><input name="icon" maxlength="4" value="' + esc(h.icon) + '" placeholder="💊"></label>' +
            '<label class="field"><span>名称</span><input name="name" required maxlength="20" value="' + esc(h.name) + '" placeholder="例如：早睡"></label>' +
          '</div>' +
          '<div class="grid g3">' +
            '<label class="field"><span>类型</span><select name="type">' +
              (h.type === 'smoke'
                ? '<option value="smoke" selected>戒烟 · 站点自带的常驻卡（类型固定）</option>'
                : '') +
              '<option value="build"' + (h.type === 'build' ? ' selected' : '') + '>保持 · 点一下算今天达标</option>' +
              '<option value="quit"' + (h.type === 'quit' ? ' selected' : '') + '>戒除 · 每天点「完成」打卡才算守住，点了「未完成」记一次失守</option>' +
            '</select></label>' +
            '<label class="field"><span>颜色</span><input name="color" type="color" value="' + esc(h.color || '#2f6f5e') + '"></label>' +
            '<label class="field"><span>备注</span><input name="note" maxlength="40" value="' + esc(h.note || '') + '" placeholder="可选"></label>' +
          '</div>' +
        '<div class="form-grid quit-fields wide" data-quit-only hidden>' +
          '<label class="field" data-qf-start><span>开始日期</span><input type="date" name="quitStart" value="' + esc(quitStartDay(h)) + '"></label>' +
          /* 只给通用戒除：戒烟（smoke）有自己的一对按钮，选单次/多次没有意义 */
          '<label class="field" data-quit-plain><span>打卡方式</span><select name="slipMode">' +
            '<option value="multi"' + (h.slipMode === 'multi' ? ' selected' : '') + '>每日多次 · 一天能记好几次</option>' +
            '<option value="once"' + ((h.slipMode || 'once') === 'once' ? ' selected' : '') + '>每日多次 · 只记一次（时间仍可配多条提醒）</option>' +
          '</select></label>' +
          '<label class="field" data-smoke-only><span>原来每天几支</span><input name="quitPerDay" type="number" min="1" max="100" value="' + (Number(h.quitPerDay) || '') + '" placeholder="留空则不折算省钱"></label>' +
          '<label class="field" data-smoke-only><span>一包多少钱（元）</span><input name="quitPackPrice" type="number" min="0" step="0.5" value="' + (Number(h.quitPackPrice) || '') + '" placeholder="例如 25"></label>' +
          '<label class="field" data-smoke-only><span>一包几支</span><input name="quitPackSize" type="number" min="1" max="50" value="' + (Number(h.quitPackSize) || 20) + '"></label>' +
        '</div>' +
        '<div class="sep"></div>' +
          /* 小习惯 2.0 2A：「多久一次」由 sched 决定；参数内嵌在选中卡下方（sched-embed）。 */
          gtitleHtml('节奏 · 多久一次', '参数随选中项变化') +
          '<div class="field wide" data-sched-block>' +
            '<div class="sched-rc" id="schedKind">' +
              '<button type="button" data-sched="daily"><b>每天</b><small>每天都要求</small></button>' +
              '<button type="button" data-sched="weekdays"><b>每周固定几天</b><small>如周一三五</small></button>' +
              '<button type="button" data-sched="weekly"><b>每周 N 次</b><small>哪天做都行</small></button>' +
              '<button type="button" data-sched="interval"><b>每 N 天</b><small>隔几天做一次</small></button>' +
            '</div>' +
          '</div>' +
          '<div id="schedExtra" class="sched-embed"></div>' +
        '<div class="sep"></div>' +
          gtitleHtml('目标与记录', '') +
          '<div class="grid g3">' +
            '<label class="field"><span>目标次数 / 天</span><input name="target" type="number" min="1" max="' + (isModuleAnchor(h) ? 99 : 9) + '" value="' + (Number(h.target) || 1) + '"></label>' +
            '<label class="field"><span>单位</span><input name="unit" maxlength="4" value="' + esc(h.unit || '次') + '"></label>' +
            '<label class="field"><span>截止时刻（可选，仅单次目标）</span><input type="time" name="deadline" value="' + esc(h.deadline || '') + '"></label>' +
          '</div>' +
          (h.id === 'h_breathe'
            ? '<label class="field wide"><span>每组循环数</span><input name="breatheCycles" type="number" min="1" max="8" value="' + (Number(h.breatheCycles) || 4) + '"></label>'
            : '') +
        '<div class="sep"></div>' +
        '<div class="sep" style="margin-top:0"></div>' +
          /* 2A 提醒组：旧通知五字段（通知提醒下拉/通知时间/提醒频率/每周几/每月几号）已删——
             判定链只认 notifyPlan；notify 总开关以「开启提醒」开关保留在这里。 */
          gtitleHtml('提醒', '总开关 · 渠道 · 时间矩阵 · 备注') +
          switchRowHtml(h.notify !== false, '总开关 · 关掉后这个习惯不产生任何推送') +
          '<div class="cols2">' +
            '<div class="field"><span>通知备注</span><input name="notifyNote" maxlength="60" value="' + esc(h.notifyNote || '') + '" placeholder="可选，随通知一起发送"></div>' +
            '<div></div>' +
          '</div>' +
          '<div id="notifyExtra"></div>' +
        '</div>' +
        '<p class="hint" data-quit-hint="quit" data-slip="once" hidden>「戒除」<b>每天要点一次「完成」打卡</b>才算守住，不点就不算；' +
          '守不住点「未完成」记一次失守，连续天数从那天重新数。点错了各自再点一次即可撤销。</p>' +
        '<p class="hint" data-quit-hint="quit" data-slip="multi" hidden>「戒除」<b>每天要点一次「完成」打卡</b>才算守住；' +
          '守不住点「未完成」记一次，一天可以记好几次（比如奶茶喝了两杯）。点错了用旁边的「撤销」退掉最后一次，不会把整天清空。</p>' +
        '<p class="hint" data-quit-hint="smoke" hidden>「戒烟」是站点自带的常驻卡：想抽时点「点一根」，忍住了点「忍一次」，两个都记。' +
          '想把连续天数从今天重新算，把开始日期改成今天即可，历史记录不会丢。</p>' +
        (isPinned(h) ? '<p class="hint">常驻习惯不能删除，可以在这里修改名称、目标和颜色。</p>' : '') +
        '<div class="modal-actions">' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">保存</button>' +
        '</div>' +
      '</form>');
  }
  function currentHabit(id) {
    return habitById(id);
  }
  function saveHabitForm(form) {
    const id = form.dataset.id || '';    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const rawType = get('type');
    const type = (rawType === 'quit' || rawType === 'smoke') ? rawType : 'build';
    const payload = {
      name: get('name'),
      icon: get('icon') || '✅',
      type: type,
      /* 批 5：戒除类 target 不再强制 1——它只决定通知时间行数（每日多次戒除需要 N 行），
         met 的戒除语义（有无失守）不读 target，行为不受影响（BUG-① 复现测试护航）
         v288：上限收到 9（陛下定：个位数极限，没有两位数使用场景）；
         模块锚点卡（喝水杯数等）仍按旧上限，它们的目标由模块配置派生。 */
      target: clamp(parseInt(get('target'), 10) || 1, 1, isModuleAnchor({ id: id }) ? 99 : 9),
      unit: get('unit') || '次',
      /* 截止时刻：类型不是保持、或目标 >1 时一律存空，避免出现无意义的组合 */
      deadline: '',
      color: get('color') || '#2f6f5e',
      note: get('note'),
      /* 2A：总开关读「开启提醒」开关（旧下拉已删）；无开关（异常态）回落 true */
      notify: form.querySelector('[data-role="notify-switch"]')
        ? form.querySelector('[data-role="notify-switch"]').classList.contains('on') : true,
      notifyNote: get('notifyNote')
    };
    /* 小习惯 2.0：写回节奏草稿 + 更新时间戳（多端合并按它判新旧） */
    if (document.getElementById('schedKind')) {
      /* v288：只写 sched 自己的字段。以前把整个 schedDraft 塞进去，
         timesDaily/timesWd/intervalTime/channels 这些展示用键也被写进 sched（脏数据，不丢但脏）。 */
      const sd = V.schedDraft || { kind: 'daily' };
      if (sd.kind === 'weekdays') {
        const ord = function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); };
        payload.sched = { kind: 'weekdays', days: (sd.days || []).slice().sort(ord) };
      } else if (sd.kind === 'weekly') {
        payload.sched = { kind: 'weekly', perWeek: clamp(Math.round(Number(sd.perWeek) || 3), 1, 7) };
      } else if (sd.kind === 'interval') {
        payload.sched = {
          kind: 'interval',
          intervalDays: clamp(Math.round(Number(sd.intervalDays) || 3), 2, 60),
          anchor: /^\d{4}-\d{2}-\d{2}$/.test(String(sd.anchor || '')) ? String(sd.anchor) : ''
        };
      } else {
        payload.sched = { kind: 'daily' };
      }
      /* 批 5：通知计划——按节奏取对应时间矩阵，行数与目标次数对齐 */
      if (V.schedDraft) {
        const tEl = document.querySelector('#habit-form [name="target"]');
        const tgt = Math.max(1, Number(tEl && tEl.value) || 1);
        const align = function (a) {
          const x = (Array.isArray(a) && a.length ? a : ['07:00'])
            .slice(0, tgt).filter(t => /^\d{2}:\d{2}$/.test(String(t)));
          while (x.length < tgt) x.push('07:00');
          return x;
        };
        /* v261：不再偷偷补默认渠道。空数组 = 「此条一个渠道都不走」；
           没勾任何渠道还想收到提醒，只能去通知路由把板块开着。 */
        const np = { channels: Array.isArray(V.schedDraft.channels) ? V.schedDraft.channels.slice() : [] };
        if (V.schedDraft.kind === 'daily') np.daily = align(V.schedDraft.timesDaily);
        if (V.schedDraft.kind === 'weekdays') {
          /* v289：与基准日（展示序第一天的）时间完全一致的天 = 跟随，不写键，
             以后改基准日它自动跟着变；单独设置过的天才落键。 */
          const wd = {};
          const order = schedWdOrder(V.schedDraft.days);
          const first = order[0];
          const firstArr = align((V.schedDraft.timesWd || {})[String(first)]);
          order.forEach(function (d, i) {
            const arr = align((V.schedDraft.timesWd || {})[String(d)]);
            if (i > 0 && schedWdSame(arr, firstArr)) return;
            wd[String(d)] = arr;
          });
          np.wd = wd;
        }
        if (V.schedDraft.kind === 'interval') {
          np.intervalTime = /^\d{2}:\d{2}$/.test(String(V.schedDraft.timesInterval || ''))
            ? V.schedDraft.timesInterval : '09:00';
        }
        if (V.schedDraft.kind === 'weekly') {
          /* v288：每周 N 次的每日推送时间（单值），默认 20:00 */
          np.weeklyTime = TIME_RE.test(String(V.schedDraft.weeklyTime || ''))
            ? String(V.schedDraft.weeklyTime) : '20:00';
        }
        payload.notifyPlan = np;
      }
      payload.updatedAt = Date.now();
    }
    if (type === 'quit' || type === 'smoke') {
      const qs = get('quitStart');
      payload.quitStart = /^\d{4}-\d{2}-\d{2}$/.test(qs) ? qs : '';
      /* 打卡方式只对通用戒除有意义；戒烟是两个按钮 + 烟盒，没有「单次/多次」之分。
         缺省写 'once' 而不是留空，避免 mergeStates 并集时一端有值一端没有、
         合并后变成 undefined（那就退回单次了）。 */
      payload.slipMode = (type === 'quit' && get('slipMode') === 'multi') ? 'multi' : 'once';
      if (type === 'smoke') {
        payload.quitPerDay = clamp(parseInt(get('quitPerDay'), 10) || 0, 0, 100);
        payload.quitPackPrice = Math.max(0, Math.min(9999, Number(get('quitPackPrice')) || 0));
        payload.quitPackSize = clamp(parseInt(get('quitPackSize'), 10) || 20, 1, 50);
      } else {
        /* 通用戒除不抽烟，把烟字段清零——留着会让省钱折算去算一个不存在的烟 */
        payload.quitPerDay = 0;
        payload.quitPackPrice = 0;
        payload.quitPackSize = 0;
      }
    }
    const dl = get('deadline');
    payload.deadline = (type === 'build' && payload.target <= 1
      && /^([01]\d|2[0-3]):[0-5]\d$/.test(dl)) ? dl : '';
    const st = get('suggestTime');
    payload.suggestTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(st) ? st : '15:00';
    if (form.querySelector('[name="breatheCycles"]')) {
      payload.breatheCycles = clamp(parseInt(get('breatheCycles'), 10) || 4, 1, 8);
    }
    if (!payload.name) return;
    if (id) {
      const h = currentHabit(id);
      /* 小习惯 2.0：节奏变了要先说一声——历史不回算（Q4 拍板） */
      const schedChanged = h && document.getElementById('schedKind') && V.schedDraft &&
          schedOf(h).kind !== V.schedDraft.kind;
      const hBefore = h ? JSON.parse(JSON.stringify(h)) : null;
      const commit = function () {
        if (h) Object.assign(h, payload);
        save();
        closeModal();
        render();
        notify('ok', id ? '习惯已更新' : '习惯已添加');
        if (h && hBefore) {
          /* 节奏变更确认过的：撤销 = 整个习惯快照回写（Q4 拍板：历史不回算，撤销同理只改配置） */
          notifyUndoable('节奏已修改', '「' + (h.name || '') + '」只影响本周及以后', function () {
            Object.assign(h, hBefore);
            save();
            render();
          }, '「' + (h.name || '') + '」的修改已撤销');
        }
      };
      if (schedChanged) {
        /* v252：节奏变更先说一声（Q4 拍板），气泡确认 */
        openConfirmPop(form.querySelector('button[type="submit"]') || form, function () { commit(); },
          { title: '修改节奏？', desc: '只影响本周及以后，历史打卡按原规则保留。', yes: '确定' });
        return;
      }
      commit();
    } else {
      payload.id = 'h_' + uid();
      payload.createdAt = new Date().toISOString();
      /* 写路径必须落回原数组：alive.habits() 返回的是过滤后的新数组，push 进去会丢 */
      LB.state.habits.push(payload);
      save();
      closeModal();
      render();
      notify('ok', '习惯已添加');
    }
  }

  function init(host) {
    if (!host) throw new Error('LB.ui.habit.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.habit.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] == null) {
        throw new Error('LB.ui.habit.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.habit.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.habit.init：' + k + ' 缺 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, {
        get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true
      });
    }
    buzz = host.buzz;
    canAnimate = host.canAnimate;
    closeModal = host.closeModal;
    countOf = host.countOf;
    craveCn = host.craveCn;
    cravingsOf = host.cravingsOf;
    dayCravings = host.dayCravings;
    gtitleHtml = host.gtitleHtml;
    habitById = host.habitById;
    habitDayMark = host.habitDayMark;
    habitDueOn = host.habitDueOn;
    habitStreak = host.habitStreak;
    icon = host.icon;
    intervalDone = host.intervalDone;
    isArchived = host.isArchived;
    isModuleAnchor = host.isModuleAnchor;
    isMultiSlip = host.isMultiSlip;
    isPeriodic = host.isPeriodic;
    isPinned = host.isPinned;
    isQuitSemantics = host.isQuitSemantics;
    isSkipped = host.isSkipped;
    isSmoke = host.isSmoke;
    met = host.met;
    metPeriod = host.metPeriod;
    notify = host.notify;
    notifyUndoable = host.notifyUndoable;
    openConfirmPop = host.openConfirmPop;
    openModal = host.openModal;
    packBlocked = host.packBlocked;
    quitNeedsCheckin = host.quitNeedsCheckin;
    quitSlips = host.quitSlips;
    quitStartDay = host.quitStartDay;
    quitStreak = host.quitStreak;
    quitWord = host.quitWord;
    render = host.render;
    save = host.save;
    schedDaysText = host.schedDaysText;
    schedDueRaw = host.schedDueRaw;
    schedOf = host.schedOf;
    shiftDay = host.shiftDay;
    streakOn = host.streakOn;
    switchRowHtml = host.switchRowHtml;
    tsDay = host.tsDay;
    tsHHMM = host.tsHHMM;
    weekMonday = host.weekMonday;
    TIME_RE = host.TIME_RE;
    WEEK_CN = host.WEEK_CN;
  }

  w.LB.ui.habit = {
    init: init,
    habitWeekLabelled: habitWeekLabelled,
    habitWeekDone: habitWeekDone,
    isDeadlineHabit: isDeadlineHabit,
    checkTimeOf: checkTimeOf,
    deadlineDiff: deadlineDiff,
    habitBest: habitBest,
    habitPulse: habitPulse,
    habitStateText: habitStateText,
    habitCardV2: habitCardV2,
    habitCard: habitCard,
    habitSortHtml: habitSortHtml,
    habitManageRows: habitManageRows,
    archivedHabitRows: archivedHabitRows,
    schedWdOrder: schedWdOrder,
    schedWdSame: schedWdSame,
    schedWdTagRefresh: schedWdTagRefresh,
    schedSyncBarHtml: schedSyncBarHtml,
    schedSyncBarRefresh: schedSyncBarRefresh,
    habitMonthRow: habitMonthRow,
    habitMonthOverview: habitMonthOverview,
    viewHabits: viewHabits,
    bindHabitForm: bindHabitForm,
    schedRender: schedRender,
    initSchedForm: initSchedForm,
    habitModal: habitModal,
    currentHabit: currentHabit,
    saveHabitForm: saveHabitForm,
  };
})(window);
