/* 明序 · L4 业务域：统计 + 月度回顾
   阶段 3 批 6（v325）自 index.html 逐函数搬出：14 个函数 / 1,007 行。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（仅代码标识符；字符串与注释原样保留）
     2) 7 个视图 let → V.xxx（全部只读；写点都在宿主 ACTIONS 与 render）
   依赖：L0 assets/tools.js 直取（pad2 fmt parseD addDays todayStr esc）
        + 宿主注入 63 函数 + 2 常量 + 7 getter = 72 键。未 init 就调用立刻抛错，不静默降级。
   本文件不含 monthOverview / monthHabitsInfo / monthWeightSide —— 三者留 index.html（L0）：
   它们是「日历页底部三卡」与共用聚合件，calendar.js 直接消费，搬进来会形成 calendar→stats 横向依赖。
   monthHabitRowsHtml 内部照原样调用注入进来的 monthHabitsInfo（1 处）。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { pad2, fmt, parseD, addDays, todayStr, esc } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.stats.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 63 个宿主依赖：57 个 L0 函数（数据层 / 共用组件 / 未拆域）
     + 6 个已拆模块的一行包装（breathe breatheStatsBody、health medTrendBody/weightStatsPanel、water 3 个）。 */
  const FN_KEYS = ['assessmentHabits', 'breatheStatsBody', 'countOf', 'dayCravings', 'dayQualified', 'dayStats', 'doseAt', 'habitById', 'habitDayAcc', 'habitMonthOverview', 'habitStreak', 'habitTotalCount', 'hasRecords', 'isArchived', 'isModuleAnchor', 'isModuleOn', 'isPeriodic', 'isPrn', 'isQuitSemantics', 'isSmoke', 'medActiveOn', 'medById', 'medCourseLabel', 'medDoseSlots', 'medScheduledCount', 'medStockLabel', 'medTrendBody', 'met', 'metPeriod', 'moduleAsHabit', 'moduleHabits', 'monthHabitsInfo', 'moveIsRestOn', 'moveMet', 'moveRecords', 'moveSportDone', 'moveSports', 'moveStatAgg', 'moveStatBarsHtml', 'moveStatBuckets', 'moveStatKpiHtml', 'moveStatLineSvg', 'moveStatNum', 'openModal', 'overallStreak', 'prnKeys', 'quitHabit', 'quitPackStatHtml', 'quitPanelBody', 'quitRange', 'quitStreak', 'quitSumCardsHtml', 'quitTotal', 'quitWord', 'rateOver', 'streakOn', 'taskStatsPanel', 'waterGoalMl', 'waterHourBuckets', 'waterMlOf', 'weekDaysOf', 'weightRecords', 'weightStatsPanel'];
  /* 7 个视图 let：全部只读。statsWeightRange 由 health.js 与本文件各注入一个 getter，同一宿主变量，互不影响。 */
  const LIVE_KEYS = ['statsRange', 'statsWeightRange', 'statsHabitTab', 'statsMedTab', 'statsLogOpen', 'statsQuitOpen', 'quitPackStatDim'];
  /* 本批 L4 内零写：写点全在宿主 ACTIONS（20,636–21,388）与 render() 15,688 */
  const SETTER_KEYS = [];

  let assessmentHabits = notReady('assessmentHabits');
  let breatheStatsBody = notReady('breatheStatsBody');
  let countOf = notReady('countOf');
  let dayCravings = notReady('dayCravings');
  let dayQualified = notReady('dayQualified');
  let dayStats = notReady('dayStats');
  let doseAt = notReady('doseAt');
  let habitById = notReady('habitById');
  let habitDayAcc = notReady('habitDayAcc');
  let habitMonthOverview = notReady('habitMonthOverview');
  let habitStreak = notReady('habitStreak');
  let habitTotalCount = notReady('habitTotalCount');
  let hasRecords = notReady('hasRecords');
  let isArchived = notReady('isArchived');
  let isModuleAnchor = notReady('isModuleAnchor');
  let isModuleOn = notReady('isModuleOn');
  let isPeriodic = notReady('isPeriodic');
  let isPrn = notReady('isPrn');
  let isQuitSemantics = notReady('isQuitSemantics');
  let isSmoke = notReady('isSmoke');
  let medActiveOn = notReady('medActiveOn');
  let medById = notReady('medById');
  let medCourseLabel = notReady('medCourseLabel');
  let medDoseSlots = notReady('medDoseSlots');
  let medScheduledCount = notReady('medScheduledCount');
  let medStockLabel = notReady('medStockLabel');
  let medTrendBody = notReady('medTrendBody');
  let met = notReady('met');
  let metPeriod = notReady('metPeriod');
  let moduleAsHabit = notReady('moduleAsHabit');
  let moduleHabits = notReady('moduleHabits');
  let monthHabitsInfo = notReady('monthHabitsInfo');
  let moveIsRestOn = notReady('moveIsRestOn');
  let moveMet = notReady('moveMet');
  let moveRecords = notReady('moveRecords');
  let moveSportDone = notReady('moveSportDone');
  let moveSports = notReady('moveSports');
  let moveStatAgg = notReady('moveStatAgg');
  let moveStatBarsHtml = notReady('moveStatBarsHtml');
  let moveStatBuckets = notReady('moveStatBuckets');
  let moveStatKpiHtml = notReady('moveStatKpiHtml');
  let moveStatLineSvg = notReady('moveStatLineSvg');
  let moveStatNum = notReady('moveStatNum');
  let openModal = notReady('openModal');
  let overallStreak = notReady('overallStreak');
  let prnKeys = notReady('prnKeys');
  let quitHabit = notReady('quitHabit');
  let quitPackStatHtml = notReady('quitPackStatHtml');
  let quitPanelBody = notReady('quitPanelBody');
  let quitRange = notReady('quitRange');
  let quitStreak = notReady('quitStreak');
  let quitSumCardsHtml = notReady('quitSumCardsHtml');
  let quitTotal = notReady('quitTotal');
  let quitWord = notReady('quitWord');
  let rateOver = notReady('rateOver');
  let streakOn = notReady('streakOn');
  let taskStatsPanel = notReady('taskStatsPanel');
  let waterGoalMl = notReady('waterGoalMl');
  let waterHourBuckets = notReady('waterHourBuckets');
  let waterMlOf = notReady('waterMlOf');
  let weekDaysOf = notReady('weekDaysOf');
  let weightRecords = notReady('weightRecords');
  let weightStatsPanel = notReady('weightStatsPanel');
  /* 2 个常量表：整表注入（与 calendar.js 注入 CD_CAT 同类，视为不可变配置） */
  let MODULE_LABEL = null;
  let MOVE_TYPES = null;

  const V = {
    get statsRange() { throw new Error('LB.ui.stats.init 未调用：statsRange 尚未注入'); },
    get statsWeightRange() { throw new Error('LB.ui.stats.init 未调用：statsWeightRange 尚未注入'); },
    get statsHabitTab() { throw new Error('LB.ui.stats.init 未调用：statsHabitTab 尚未注入'); },
    get statsMedTab() { throw new Error('LB.ui.stats.init 未调用：statsMedTab 尚未注入'); },
    get statsLogOpen() { throw new Error('LB.ui.stats.init 未调用：statsLogOpen 尚未注入'); },
    get statsQuitOpen() { throw new Error('LB.ui.stats.init 未调用：statsQuitOpen 尚未注入'); },
    get quitPackStatDim() { throw new Error('LB.ui.stats.init 未调用：quitPackStatDim 尚未注入'); },
  };

  function statsRangeDays(R) {
    const now = new Date();
    const out = [];
    const n = Number(R) || 0;
    if (n > 0) {
      for (let i = n - 1; i >= 0; i--) out.push(fmt(addDays(now, -i)));
      return out;
    }
    const keys = Object.keys(LB.state.checks || {}).sort();
    const start = keys.length ? parseD(keys[0]) : now;
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let guard = 0;
    while (cur <= end && guard++ < 4000) {
      out.push(fmt(cur));
      cur.setDate(cur.getDate() + 1);
    }
    if (!out.length) out.push(fmt(now));
    return out;
  }

  function monthMedPanel(y, m) {
    const meds = Array.isArray(LB.alive.meds()) ? LB.alive.meds() : [];
    if (!meds.length) return '<div class="empty-box">还没有用药记录。</div>';
    const days = new Date(y, m + 1, 0).getDate();
    const now = todayStr();
    const rows = meds.map(med => {
      let scheduled = 0, taken = 0, prn = 0;
      const slots = medDoseSlots(med);
      for (let day = 1; day <= days; day++) {
        const ds = fmt(new Date(y, m, day));
        if (ds > now) break;
        if (isPrn(med)) {
          prn += prnKeys(ds, med.id).length;
          continue;
        }
        if (!medActiveOn(med, ds)) continue;
        slots.forEach(slot => {
          scheduled++;
          if (doseAt(ds, med.id, slot)) taken++;
        });
      }
      const rate = scheduled ? Math.round(taken / scheduled * 100) : 0;
      const paused = med.status !== 'active';
      const status = paused ? '已暂停' : (scheduled ? '' : '暂无排期');
      const count = isPrn(med)
        ? '按需 · ' + prn + ' 次'
        : (scheduled ? taken + ' / ' + scheduled + ' 次' : '—');
      const extra = medCourseLabel(med) +
        (medStockLabel(med) ? ' · ' + medStockLabel(med) : '') +
        (status ? ' · ' + status : '');
      /* 与习惯行同一套四列：点 / 名 / 进度 / 数值。原来是「名 + 满宽进度条」，
         31 种药在 0% 时只剩一排横贯整块的浅线。 */
      return '<div class="mh med-mh' + (isPrn(med) ? ' prn' : '') + '" style="--hc:#6f7f91">' +
        '<span class="mh-dot"></span>' +
        '<span class="mh-name"><b>' + esc(med.name) + '</b>' +
          (extra ? '<small title="' + esc(extra) + '">' + esc(extra) + '</small>' : '') +
        '</span>' +
        '<span class="mh-bar"><i style="width:' + (isPrn(med) ? 0 : rate) + '%"></i></span>' +
        '<span class="mh-val">' + esc(count) + '</span>' +
      '</div>';
    }).filter(Boolean).join('');
    return rows ? '<div class="mh-list">' + rows + '</div>' : '<div class="empty-box">本月还没有用药数据。</div>';
  }

  function monthHabitRowsHtml(y, m) {
    const rows = monthHabitsInfo(y, m).rows;
    const html = rows.map(r => {
      const pct = Math.round(r.rate * 100);
      const num = isQuitSemantics(r.h)
        ? '保持 <b>' + r.hit + '</b> / ' + r.total + ' 天'
        : '达标 <b>' + r.hit + '</b> / ' + r.total + ' 天';
      /* 四列：点 / 名 / 进度 / 数值。身份色只留在那个 7px 点上——
         原来是整条进度条上色，12 行就是 12 种颜色。 */
      return '<div class="mh" style="--hc:' + esc(r.h.color || '#2f6f5e') + '">' +
        '<span class="mh-dot"></span>' +
        '<span class="mh-name"><b>' + esc(r.h.name) + '</b>' +
          (isQuitSemantics(r.h) && r.lapse
            ? '<small class="warn">' + (isSmoke(r.h) ? '点了 ' : '破戒 ') + r.lapse + ' 次</small>'
            : '') +
        '</span>' +
        '<span class="mh-bar"><i style="width:' + pct + '%"></i></span>' +
        '<span class="mh-val">' + num + '</span>' +
      '</div>';
    }).join('');
    return html || '<div class="empty-box">本月还没有习惯数据。</div>';
  }

  function monthReviewData() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const today = todayStr();
    const elapsed = now.getDate();

    const days = [];
    for (let i = 1; i <= elapsed; i++) days.push(fmt(new Date(y, m, i)));

    let recorded = 0, qualified = 0, best = 0, run = 0;
    days.forEach(d => {
      if (hasRecords(d)) recorded++;
      if (dayQualified(d)) {
        qualified++;
        run++;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    });
    const rate = rateOver(days);

    const first = days[0];
    const ws = weightRecords().filter(w => w.date >= first && w.date <= today);
    const wDelta = ws.length >= 2
      ? Math.round((ws[ws.length - 1].weight - ws[0].weight) * 10) / 10
      : null;

    let sched = 0, taken = 0;
    (LB.alive.meds() || []).forEach(med => {
      if (isPrn(med)) return;
      const slots = medDoseSlots(med);
      if (!slots.length) return;
      days.forEach(d => {
        if (!medActiveOn(med, d)) return;
        slots.forEach(slot => {
          sched++;
          if (doseAt(d, med.id, slot)) taken++;
        });
      });
    });
    const adherence = sched ? Math.round(taken / sched * 100) : null;

    /* 与上月对比：上月可能一天都没达标（新用户），要单独措辞 */
    const prevLast = fmt(new Date(y, m, 0));
    let prevQualified = 0;
    for (let d = new Date(y, m - 1, 1); fmt(d) <= prevLast; d = addDays(d, 1)) {
      if (dayQualified(fmt(d))) prevQualified++;
    }
    let verdict;
    if (!prevQualified && !qualified) verdict = '这个月还没有达标记录，从今天记一笔开始。';
    else if (!prevQualified) verdict = '这个月已达标 ' + qualified + ' 天，上月没有达标记录。';
    else {
      const diff = qualified - prevQualified;
      verdict = diff > 0 ? '比上月多完成 ' + diff + ' 天。'
        : diff < 0 ? '比上月少完成 ' + Math.abs(diff) + ' 天。'
        : '与上月达标天数持平（' + qualified + ' 天）。';
    }

    return { elapsed, recorded, qualified, best, rate, wDelta, adherence, taken, sched, verdict, monthLabel: (m + 1) + ' 月' };
  }

  function monthReviewBody() {
    const r = monthReviewData();
    const cell = (label, value, unit, sub) =>
      '<div class="rv-cell"><small>' + esc(label) + '</small><b>' + value +
        (unit ? ' <i>' + esc(unit) + '</i>' : '') + '</b>' +
        (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    const pctOf = v => r.elapsed ? Math.round(v / r.elapsed * 100) : 0;
    return '<div class="sblock">' +
      '<div class="sblock-head"><b>本月回顾</b>' +
        '<span class="muted-sm">（' + esc(r.monthLabel) + '已过 ' + r.elapsed + ' 天）</span></div>' +
      '<div class="rv-grid">' +
        cell('达标天数', r.qualified, '天', '占已过天数 ' + pctOf(r.qualified) + '%') +
        cell('有记录', r.recorded, '天', '缺 ' + (r.elapsed - r.recorded) + ' 天') +
        cell('最长连续', r.best, '天', '完成率 ≥ 75% 记一天') +
        cell('平均完成率', Math.round(r.rate.rate * 100) + '%', '', '按有记录的 ' + r.rate.days + ' 天算') +
        cell('体重变化', r.wDelta === null ? '—' : (r.wDelta > 0 ? '+' : '') + r.wDelta, r.wDelta === null ? '' : 'kg',
          r.wDelta === null ? '本月记录不足 2 次' : (r.wDelta === 0 ? '持平' : (r.wDelta < 0 ? '在下降' : '在上升'))) +
        cell('用药依从', r.adherence === null ? '—' : r.adherence + '%', '',
          r.adherence === null ? '本月无排期' : '已服 ' + r.taken + ' / 应服 ' + r.sched + ' 次') +
      '</div>' +
      '<p class="rv-verdict">' + esc(r.verdict) + '</p>' +
      '<div class="btn-row"><button class="btn" data-act="month-summary">生成月度小结</button></div>' +
    '</div>';
  }

  function monthSummaryData() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const today = todayStr();
    const elapsed = now.getDate();
    const days = [];
    for (let i = 1; i <= elapsed; i++) days.push(fmt(new Date(y, m, i)));

    let recorded = 0, qualified = 0, best = 0, run = 0;
    days.forEach(d => {
      if (hasRecords(d)) recorded++;
      if (dayQualified(d)) {
        qualified++;
        run++;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    });

    const ws = weightRecords().filter(w => w.date >= days[0] && w.date <= today);
    const weight = ws.length ? {
      first: ws[0],
      last: ws[ws.length - 1],
      count: ws.length,
      delta: ws.length >= 2
        ? Math.round((ws[ws.length - 1].weight - ws[0].weight) * 10) / 10
        : null
    } : null;

    let sched = 0, taken = 0;
    const byMed = [];
    (LB.alive.meds() || []).forEach(med => {
      if (!med || isPrn(med)) return;
      const slots = medDoseSlots(med);
      if (!slots.length) return;
      let s2 = 0, t2 = 0;
      days.forEach(d => {
        if (!medActiveOn(med, d)) return;
        slots.forEach(slot => {
          s2++;
          if (doseAt(d, med.id, slot)) t2++;
        });
      });
      if (!s2) return;
      sched += s2;
      taken += t2;
      byMed.push({
        name: med.name || '用药',
        dose: (Number(med.doseAmount) || 1) + (med.doseUnit || med.form || '片'),
        times: slots.join(' / '),
        sched: s2, taken: t2,
        pct: Math.round(t2 / s2 * 100)
      });
    });
    byMed.sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name));

    /* 备用药不排期，只报「这个月吃了几次」 */
    const prn = [];
    (LB.alive.meds() || []).forEach(med => {
      if (!med || !isPrn(med)) return;
      let n = 0;
      days.forEach(d => { n += prnKeys(d, med.id).length; });
      if (n) prn.push({ name: med.name || '用药', count: n });
    });

    const habits = [];
    /* 习惯表 = 普通习惯 + 四个模块；冻结锚点与用药占位不进这张表 */
    const pushHabit = function (h, isMed) {
      let done = 0, n = 0, acc = 0;
      days.forEach(d => {
        if (isMed && medScheduledCount(d) === 0) return;   /* 那天没药，这个习惯不计分母 */
        n++;
        if (met(h, d)) done++;
        acc += habitDayAcc(h, d);
      });
      if (!n) return;
      /* pct = 完成度（按实际完成量折算）；done/n 还是「完全做到的天数」，两者都留着。
         以前 pct 就是 done/n，喝水每天 3 杯 / 目标 9 杯 会显示 0% ——
         跟一口没喝同分，而这份小结是要打印出来给医生看的，那个 0 会被读成「完全没做」。 */
      habits.push({
        name: h.name || '习惯',
        done, n,
        pct: Math.round(acc / n * 100),
        hit: Math.round(done / n * 100)
      });
    };
    LB.alive.habits().filter(h => !h.optional && !isArchived(h) && !isModuleAnchor(h))
      .forEach(h => pushHabit(h, h.med));
    moduleHabits().forEach(h => pushHabit(h, false));
    habits.sort((a, b) => a.pct - b.pct);

    /* 「有记录的日子里的平均完成度」。
       不用 rateOver()：它算的是 dayStats 的二元口径，「喝了一半」记 0，
       会跟上面那张表的百分比打架（表里 33%，这里却说整体 12%）。
       dayStats 本身不能改，日历热力和连续达标都挂在它上面。 */
    let accSum = 0, accN = 0;
    days.forEach(d => {
      if (!hasRecords(d)) return;
      const hs = assessmentHabits(d);
      if (!hs.length) return;
      let s2 = 0;
      hs.forEach(h => { s2 += habitDayAcc(h, d); });
      accSum += s2 / hs.length;
      accN++;
    });

    const t = new Date();
    return {
      label: y + ' 年 ' + (m + 1) + ' 月',
      span: days[0] + ' 至 ' + today + '（' + elapsed + ' 天）',
      elapsed, recorded, qualified, best,
      avgRate: { rate: accN ? accSum / accN : 0, days: accN },
      weight, med: { sched, taken, pct: sched ? Math.round(taken / sched * 100) : null, byMed, prn },
      habits,
      generatedAt: fmt(t) + ' ' + pad2(t.getHours()) + ':' + pad2(t.getMinutes())
    };
  }

  function openMonthSummary() {
    const r = monthSummaryData();
    const pctOf = v => Math.round(v / r.elapsed * 100);

    const medTable = r.med.byMed.length || r.med.prn.length
      ? '<table class="sum-table">' +
          '<tr><th>药品</th><th>剂量</th><th>时间</th><th class="num">应服</th>' +
            '<th class="num">已服</th><th class="num">依从</th></tr>' +
          r.med.byMed.map(x =>
            '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.dose) + '</td>' +
            '<td>' + esc(x.times) + '</td>' +
            '<td class="num">' + x.sched + '</td><td class="num">' + x.taken + '</td>' +
            '<td class="num">' + x.pct + '%</td></tr>').join('') +
          r.med.prn.map(x =>
            '<tr><td>' + esc(x.name) + '</td><td>—</td><td>按需</td>' +
            '<td class="num">—</td><td class="num">' + x.count + ' 次</td>' +
            '<td class="num">—</td></tr>').join('') +
        '</table>'
      : '<p class="sum-lead">本月没有用药排期。</p>';

    const habitTable = r.habits.length
      ? '<table class="sum-table">' +
          '<tr><th>习惯</th><th class="num">达标天数</th><th class="num">完成度</th></tr>' +
          r.habits.map(x =>
            '<tr><td>' + esc(x.name) + '</td>' +
            '<td class="num">' + x.done + ' / ' + x.n + '</td>' +
            '<td class="num">' + x.pct + '%</td></tr>').join('') +
        '</table>' +
        '<p class="sum-hint">达标天数 = 当天完全做到的天数；完成度 = 按实际完成量折算' +
          '（目标 9 杯、实际 3 杯记 33%）。</p>'
      : '<p class="sum-lead">本月没有需要打卡的习惯。</p>';

    let weightTxt;
    if (!r.weight) {
      weightTxt = '<p class="sum-lead">本月没有体重记录。</p>';
    } else if (r.weight.delta === null) {
      weightTxt = '<p class="sum-lead">本月只记录了 1 次体重（' + r.weight.last.weight + ' kg）。</p>';
    } else {
      const d = r.weight.delta;
      weightTxt = '<p class="sum-big">' + (d > 0 ? '+' : '') + d + '<small>kg</small></p>' +
        '<p class="sum-lead">' + r.weight.first.date + ' 的 ' + r.weight.first.weight + ' kg → ' +
        r.weight.last.date + ' 的 ' + r.weight.last.weight + ' kg，共 ' + r.weight.count + ' 次记录。</p>';
    }

    openModal(
      '<div class="modal-card summary-card">' +
        '<div class="sum-head"><h3>月度健康小结</h3><span>' + esc(r.label) + ' · ' + esc(r.span) + '</span></div>' +

        '<div class="sum-sec"><h4>用药依从</h4>' +
          (r.med.pct === null
            ? '<p class="sum-lead">本月没有定时用药。</p>'
            : '<p class="sum-big">' + r.med.pct + '<small>%</small></p>' +
              '<p class="sum-lead">应服 ' + r.med.sched + ' 次，已记录 ' + r.med.taken + ' 次。</p>') +
          medTable +
        '</div>' +

        '<div class="sum-sec"><h4>体重</h4>' + weightTxt + '</div>' +

        '<div class="sum-sec"><h4>习惯完成</h4>' + habitTable + '</div>' +

        '<div class="sum-sec"><h4>记录情况</h4>' +
          '<p class="sum-lead">' + esc(r.label) + '已过 ' + r.elapsed + ' 天：有记录 <b>' + r.recorded +
          '</b> 天（' + pctOf(r.recorded) + '%），达标 <b>' + r.qualified + '</b> 天，最长连续 <b>' +
          r.best + '</b> 天。' +
          (r.avgRate.days ? '有记录的日子平均完成度 ' +
            Math.round(r.avgRate.rate * 100) + '%。' : '') +
          '</p>' +
        '</div>' +

        '<div class="sum-foot">明序 · 生成于 ' + esc(r.generatedAt) +
          ' · 本页只反映记录内容，不构成医疗建议</div>' +

        '<div class="btn-row no-print" style="margin-top:14px">' +
          '<button class="btn primary" data-act="print-summary">打印 / 存为 PDF</button>' +
          '<button class="btn" data-act="close-modal">关闭</button>' +
        '</div>' +
      '</div>'
    );
  }

  function statsWaterPanel(h, range) {
    const d = todayStr();
    const ok = met(h, d);
    const goal = waterGoalMl(h) || 1;
    const todayMl = Math.round(waterMlOf(h, countOf(d, h.id)));
    const week = weekDaysOf(h).filter(function (x) { return x.done; }).length;
    const ym = d.slice(0, 7);
    let month = 0, totalMl = 0;
    Object.keys(LB.state.checks || {}).forEach(function (ds) {
      totalMl += waterMlOf(h, countOf(ds, h.id));
      if (ds.slice(0, 7) === ym && met(h, ds)) month++;
    });

    const R = [0, 7, 30, 90].indexOf(Number(range)) >= 0 ? Number(range) : 30;  /* v203：0 = 全部 */
    const rLab = R ? '近 ' + R + ' 天' : '全部';
    const days = statsRangeDays(R);
    const labels = [], mlByDay = [];
    let metN = 0;
    days.forEach(function (ds) {
      labels.push(ds.slice(5));
      const ml = Math.round(waterMlOf(h, countOf(ds, h.id)));
      mlByDay.push(ml);
      if (met(h, ds)) metN++;
    });
    const sum = mlByDay.reduce(function (a, b) { return a + b; }, 0);
    /* v203：全部档的分母用「有记录的天数」，与 478 页内「全部」同口径；近 N 天仍除以 N */
    const base = R ? days.length : (days.filter(hasRecords).length || 1);
    const avg = Math.round(sum / base);
    const rate = Math.round(metN / base * 100);
    const maxMl = Math.max.apply(null, mlByDay.concat([0]));
    const streak = streakOn(h, d);
    const WLAB = ['6–9 时', '9–12 时', '12–14 时', '14–17 时', '17–20 时', '20–23 时'];
    const buckets = waterHourBuckets(h, R);

    return '<div class="panel">' +
      '<div class="shead"><h3>喝水 <span class="muted-sm">（今日 · 计入完成率）</span></h3>' +
        '<button type="button" class="btn sm" data-act="water-goto">完整统计 →</button></div>' +
      '<div class="module-rows">' +
        '<div class="ms-row' + (ok ? ' ok' : '') + '">' +
          '<span class="ms-name"><span class="ms-ico" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '') + '</span>今日</span>' +
          '<span class="ms-val">' + todayMl + ' / ' + goal + ' ml</span>' +
        '</div>' +
      '</div>' +
      '<div class="module-sum" style="margin-top:12px">' +
        '<div class="ms-box"><b>' + week + '</b><span>本周达标天数</span></div>' +
        '<div class="ms-box"><b>' + month + '</b><span>本月达标天数</span></div>' +
        '<div class="ms-box"><b>' + Math.round(totalMl).toLocaleString() + '</b><span>累计毫升</span></div>' +
      '</div>' +
      '<div class="stt-kpis">' +
        moveStatKpiHtml(moveStatNum(sum), 'ml', rLab + '累计', '') +
        moveStatKpiHtml(moveStatNum(avg), 'ml', '日均', '') +
        moveStatKpiHtml(String(metN), '天', '达标天数', '') +
        moveStatKpiHtml(String(rate), '%', '达标率', '') +
        moveStatKpiHtml(moveStatNum(maxMl), 'ml', '单日最高', '') +
        moveStatKpiHtml(String(streak), '天', '连续达标', '') +
      '</div>' +
      '<div class="stt-grid2 stt-fill" style="margin-top:16px">' +
        '<div><h4 class="stt-sub">每日喝水 <span class="stt-sub-n">毫升 · ' + rLab + ' · 目标 ' + goal + ' ml</span></h4>' +
          moveStatLineSvg(mlByDay, labels, { labelStep: R <= 7 ? 1 : (R <= 30 ? 5 : 15) }) + '</div>' +
        '<div><h4 class="stt-sub">喝水时段 <span class="stt-sub-n">' + rLab + ' · 杯</span></h4>' +
          moveStatBarsHtml(buckets.map(function (v, i) { return { l: WLAB[i], v: v }; }), { fill: true }) + '</div>' +
      '</div>' +
      '<p class="stt-none" style="margin-top:10px">达标算法：当天喝水量 ≥ 目标总量（当前 ' + goal +
        ' ml）即达标；日均与达标率都按「' + rLab + '」整段算，没有记录的日子计 0。</p>' +
    '</div>';
  }

  function statsBreathePanel(h, range) {
    const d = todayStr();
    const ok = met(h, d);
    const target = Math.max(1, Number(h.target) || 1);
    const todayN = countOf(d, h.id);
    /* v203：统计页的 478 块与 478 页内**完全一致** —— 直接复用 breatheStatsBody()。
       只保留「今日」这一行（统计页各块统一的入口），其余指标/趋势/算法说明都由 body 产出。 */
    const R = [0, 7, 30, 90].indexOf(Number(range)) >= 0 ? Number(range) : 30;
    return '<div class="panel">' +
      '<div class="shead"><h3>478呼吸法 <span class="muted-sm">（今日 · 计入完成率）</span></h3>' +
        '<button type="button" class="btn sm" data-act="breathe-goto">去 478 页 →</button></div>' +
      '<div class="module-rows">' +
        '<div class="ms-row' + (ok ? ' ok' : '') + '">' +
          '<span class="ms-name"><span class="ms-ico" style="--hc:' + esc(h.color || '#5b8f8a') + '">' +
            esc(h.icon || '🌬️') + '</span>今日</span>' +
          '<span class="ms-val">' + todayN + ' / ' + target + ' 组</span>' +
        '</div>' +
      '</div>' +
      '<div style="margin-top:14px">' + breatheStatsBody(h, R) + '</div>' +
    '</div>';
  }

  function statsMovePanel(h, range) {
    const d = todayStr();
    const ok = met(h, d);
    const sports = moveSports();
    const doneN = sports.filter(function (s) { return moveSportDone(s, d); }).length;
    const allRest = sports.length > 0 && sports.every(function (s) { return moveIsRestOn(s, d); });
    const todayVal = doneN > 0 ? ('完成 ' + doneN + ' 项')
      : allRest ? '今日无需运动'
        : (moveMet(d) ? '已达标' : '还没运动');
    /* 坚持小结：沿用旧口径（计入完成率的那一套），别和下面按记录算的指标混为一谈 */
    const week = weekDaysOf(h).filter(function (x) { return x.done; }).length;
    const ym = d.slice(0, 7);
    const daySet = {};
    Object.keys(LB.state.checks || {}).forEach(function (ds) { daySet[ds] = 1; });
    moveRecords().forEach(function (r) { if (r && r.d) daySet[r.d] = 1; });
    let month = 0;
    Object.keys(daySet).forEach(function (ds) { if (ds.slice(0, 7) === ym && moveMet(ds)) month++; });
    const totalN = moveRecords().length;

    const R = [0, 7, 30, 90].indexOf(Number(range)) >= 0 ? Number(range) : 30;  /* v203：0 = 全部 */
    const rLab = R ? '近 ' + R + ' 天' : '全部';
    /* v203：全部档用「从最早记录到今天」的日期集合，不再按天数往回数 */
    const from = R ? fmt(addDays(new Date(), -(R - 1))) : statsRangeDays(0)[0];
    const list = moveRecords().filter(function (r) {
      return r && MOVE_TYPES[r.key] && r.d >= from && r.d <= d;
    });
    const A = moveStatAgg(list);

    let detail = '';
    if (!list.length) {
      detail = '<p class="stt-none">' + rLab + ' 还没有运动记录。' +
        '在运动页点「＋ 新建运动」开始记录，或点右上角「＋ 添加记录」补一条。</p>';
    } else {
      /* 按模式：次数 + 距离/时长 + 最近一次 */
      const modes = Object.keys(A.byMode).map(function (k) {
        const o = A.byMode[k];
        const last = list.filter(function (r) { return r.key === k; })
          .map(function (r) { return r.d; }).sort().pop() || '';
        const bits = [o.n + ' 次'];
        if (o.dist > 0) bits.push((Math.round(o.dist * 10) / 10) + ' 公里');
        if (o.dur > 0) bits.push(Math.round(o.dur) + ' 分钟');
        return { k: k, n: o.n, html: '<div class="stt-mrow">' +
          '<span class="ic">' + esc(MOVE_TYPES[k].icon) + '</span>' +
          '<span class="nm">' + esc(MOVE_TYPES[k].name) + '</span>' +
          '<span class="vv">' + esc(bits.join(' · ')) + '</span>' +
          '<span class="rt">' + (last ? '最近 ' + esc(last.slice(5)) : '') + '</span></div>' };
      }).sort(function (a, b) { return b.n - a.n; });

      /* 趋势：有详细时长的按时长画；只有步数时按步数画，避免画出一条全 0 的直线 */
      const metric = A.dur > 0 ? 'dur' : 'steps';
      const metricName = metric === 'dur' ? '运动时长（分钟）' : '步数';
      const bs = moveStatBuckets(list, from, d, metric);
      const lstep = R <= 7 ? 1 : (R <= 30 ? 5 : 15);

      detail =
        '<div class="stt-grid2" style="margin-top:16px">' +
          '<div><h4 class="stt-sub">按运动模式 <span class="stt-sub-n">' + rLab + '</span></h4>' +
            '<div class="stt-mrows">' + modes.map(function (m) { return m.html; }).join('') + '</div></div>' +
          '<div><h4 class="stt-sub">' + esc(metricName) + '趋势 <span class="stt-sub-n">' + bs.unit + '</span></h4>' +
            moveStatLineSvg(bs.values, bs.labels, { labelStep: lstep }) + '</div>' +
        '</div>';
    }

    return '<div class="panel">' +
      '<div class="shead"><h3>运动 <span class="muted-sm">（今日 · 计入完成率）</span></h3>' +
        '<button type="button" class="btn sm" data-act="move-goto">完整统计 →</button></div>' +
      '<div class="module-rows">' +
        '<div class="ms-row' + (ok ? ' ok' : '') + '">' +
          '<span class="ms-name"><span class="ms-ico" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '') + '</span>今日</span>' +
          '<span class="ms-val">' + todayVal + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="module-sum" style="margin-top:12px">' +
        '<div class="ms-box"><b>' + week + '</b><span>本周达标天数</span></div>' +
        '<div class="ms-box"><b>' + month + '</b><span>本月达标天数</span></div>' +
        '<div class="ms-box"><b>' + totalN + '</b><span>累计运动次数</span></div>' +
      '</div>' +
      (list.length
        ? '<div class="stt-kpis">' +
            moveStatKpiHtml(moveStatNum(A.n), '次', '记录次数', '') +
            moveStatKpiHtml(moveStatNum(A.dur), '分钟', '运动时长', '') +
            moveStatKpiHtml(moveStatNum(A.dist), '公里', '总距离', '') +
            moveStatKpiHtml(moveStatNum(A.kcal), '千卡', '热量消耗', '') +
            moveStatKpiHtml(moveStatNum(A.steps), '步', '累计步数', '') +
            moveStatKpiHtml(moveStatNum(A.days), '天', '有记录的天数', '') +
          '</div>'
        : '') +
      detail +
    '</div>';
  }

  function moduleStatPanel(key, range) {
    const h = moduleAsHabit(key);
    const d = todayStr();
    const label = MODULE_LABEL[key] || '模块';
    /* 喝水和运动各自成一块（内容比 478 多），各自走独立面板 */
    if (key === 'move') return statsMovePanel(h, range);
    if (key === 'water') return statsWaterPanel(h, range);
    if (key === 'breathe') return statsBreathePanel(h, range);
    const ok = met(h, d);
    let todayVal = countOf(d, h.id) + ' / ' + (Number(h.target) || 1) + ' ' + (h.unit || '次');
    const week = weekDaysOf(h).filter(function (x) { return x.done; }).length;
    const ym = d.slice(0, 7);
    let month = 0;
    Object.keys(LB.state.checks || {}).forEach(function (ds) {
      if (ds.slice(0, 7) === ym && met(h, ds)) month++;
    });
    const total = habitTotalCount(h);
    const totalLabel = '累计 ' + (h.unit || '次');
    return '<div class="panel">' +
      '<div class="shead"><h3>' + esc(label) + ' <span class="muted-sm">（今日 · 计入完成率）</span></h3></div>' +
      '<div class="module-rows">' +
        '<div class="ms-row' + (ok ? ' ok' : '') + '">' +
          '<span class="ms-name"><span class="ms-ico" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '') + '</span>今日</span>' +
          '<span class="ms-val">' + todayVal + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="module-sum" style="margin-top:12px">' +
        '<div class="ms-box"><b>' + week + '</b><span>本周达标天数</span></div>' +
        '<div class="ms-box"><b>' + month + '</b><span>本月达标天数</span></div>' +
        '<div class="ms-box"><b>' + total + '</b><span>' + totalLabel + '</span></div>' +
      '</div>' +
    '</div>';
  }

  function algoModal() {
    const tr = (a, b) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>';
    openModal(
      '<div class="modal-card algo-card">' +
        '<h3>考核算法</h3>' +
        '<p class="algo-lead">本站只看<b>当天做到了没有</b>，不累计分数、不扣分、不倒扣历史。' +
          '每个习惯先各自判定「今天算不算做到」，再把当天所有该做的习惯汇总成一个百分比。</p>' +

        '<h4 class="algo-h">一、单个习惯：今天算不算「做到」</h4>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>类型</th><th>判定</th></tr>' +
          tr('<b>计数类</b><br><span class="algo-ex">喝水、读书</span>',
             '当天次数 <b>≥ 目标次数</b>。目标 8 杯喝了 8 杯才算，7 杯不算') +
          tr('<b>单次类</b><br><span class="algo-ex">早睡、签到</span>',
             '目标 1 次，打个卡就算做到') +
          tr('<b>戒除类</b><br><span class="algo-ex">不喝奶茶</span>',
             '<b>11 月 27 日起</b>：当天<b>点过「完成」打卡</b>、且没有记失守才算守住；不打卡就不算。' +
             '此前历史仍按「没记失守即守住」口径') +
          tr('<b>戒烟</b>', '当天<b>没有「点一根」</b>就算做到；点了「忍一次」不影响') +
          tr('<b>用药</b><br><span class="algo-ex">站点自带的常驻卡</span>',
             '当天该吃的剂次<b>全部记录了</b>才算，少吃一次就是没做到') +
        '</table>' +

        '<h4 class="algo-h">二、当天的完成率</h4>' +
        '<p class="algo-p">先算「今天该做几个」。<b>应做</b> = 所有未归档、且没被标记成「非必做」的普通习惯，' +
          '再加四个<b>健康模块</b>（喝水、运动、478呼吸法、戒烟）。' +
          '用药习惯如果当天没有排期（比如这个疗程结束了），就不算进应做里。</p>' +
        '<p class="algo-formula">完成率 = 今天做到的习惯数 ÷ 今天应做的习惯数</p>' +
        '<p class="algo-p">例：今天应做 5 个，做到 3 个 → 60%。做 0 个就是 0%，不会因为「昨天做得好」而加分。</p>' +
        '<p class="algo-p"><b>运动按计划休息的日子不算未完成</b>：运动设成「每周 N 天」后，' +
          '没勾的那几天就是休息日，运动这一项直接视为「无需完成」——既不拉低当天完成率，' +
          '也不会把连续达标断掉。运动页上会明确显示<b>今日无需运动</b>。</p>' +

        '<h4 class="algo-h">三、「达标日」的门槛是 75%</h4>' +
        '<p class="algo-p">当天完成率 <b>≥ 75%</b>，这一天记为一个「达标日」。</p>' +
        '<p class="algo-p">为什么不是 100：一天里有一两件没做到很常见。用 100 分制，' +
          '一次疏漏就会把整段连续记录清零，那不是激励，是劝退。75% 允许你偶尔失手，' +
          '但不能长期放任——5 个习惯要做到 4 个。</p>' +

        '<h4 class="algo-h">四、日历上的颜色</h4>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>颜色深浅</th><th>含义</th></tr>' +
          tr('无填充', '当天没有记录，或者还没到的日子') +
          tr('1 档（最浅）', '完成率 1% – 39%') +
          tr('2 档', '完成率 40% – 74%') +
          tr('3 档', '完成率 75% – 99%（已达标记为「达标日」）') +
          tr('4 档（最深）', '完成率 100%，当天全部做到') +
        '</table>' +

        '<h4 class="algo-h">五、连续达标怎么数</h4>' +
        '<p class="algo-p">从今天往前一天天数，数到第一个不达标的日子为止。' +
          '<b>今天还没达标时，从昨天开始数</b> —— 当天还有时间，不该先判负。</p>' +
        '<p class="algo-p">单个习惯的「连续 N 天」用同一套逻辑，只是把「当天完成率 ≥ 75%」' +
          '换成「这个习惯当天做到了」。</p>' +

        '<h4 class="algo-h">六、为什么只统计「有记录」的日子</h4>' +
        '<p class="algo-p"><b>「有记录」= 这一天你至少打过一个卡，或者记过一次用药。</b>' +
          '没记录的日子不进分母，也不会被判成 0 分。</p>' +
        '<p class="algo-p">这样出差一周、换手机没同步、或者压根忘了记，都不会把平均值拖垮。' +
          '代价是：某天只记了一笔、其余空着，这天也算「有记录」，完成率会被算低——' +
          '这是宁可少算也不错算的取舍。</p>' +

        '<h4 class="algo-h">七、月度小结里的两个数字</h4>' +
        '<p class="algo-p">这两列<b>不是一回事</b>，别互相替代：</p>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>列</th><th>算法</th></tr>' +
          tr('<b>达标天数</b>', '那天<b>完全做到</b>才算 1 天，做一半不算') +
          tr('<b>完成度</b>', '按实际完成量折算：喝水目标 9 杯、每天 3 杯 → 33%') +
        '</table>' +
        '<p class="algo-p">同一行可能出现「达标 0 天，完成度 33%」——它不是矛盾：' +
          '一次都没完全做到，但也不是一口没喝。医生看的是完成度，你自己看的是达标天数。</p>' +

        '<h4 class="algo-h">八、用药、任务、戒烟的特殊口径</h4>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>模块</th><th>算法</th></tr>' +
          tr('<b>用药依从</b>', '按<b>剂次</b>算，不按天。一天两次的药吃了一次 = 50%') +
          tr('<b>任务完成度</b>', '按<b>创建时间</b>圈定一批任务，达成率 = 已完成 ÷ 新增。' +
             '取消的也算在分母里（没做成就是没做成）；归档只是从看板收起来，单独标注') +
          tr('<b>戒烟连续</b>', '从最后一次「点一根」的<b>第二天</b>算起；一次都没记过，' +
             '就从「开始日期」算') +
        '</table>' +

        '<h4 class="algo-h">九、不参与考核的</h4>' +
        '<p class="algo-p">体重、随笔、心情、日历上的待办——<b>只记录，不打分</b>。' +
          '体重看趋势，随笔和心情是自己回看的，不该变成考核指标。</p>' +

        '<div class="algo-foot">规则只为帮你看见趋势。连续天数断了不代表白做，' +
          '完成度低也不代表失败——真正有用的是「这个月比上个月好一点」。</div>' +

        '<div class="modal-actions"><span class="spacer"></span>' +
          '<button type="button" class="btn primary" data-act="close-modal">知道了</button></div>' +
      '</div>'
    );
  }

  function viewStats() {
    const now = new Date();
    /* v203：档位加「全部」（0）—— 与 478 页内的四档一致（陛下定的「两处完全一致」）。 */
    const range = [0, 7, 30, 90].indexOf(V.statsRange) >= 0 ? V.statsRange : 30;
    const rangeLabel = range ? '近 ' + range + ' 天' : '全部';
    const last7 = [];
    for (let i = 6; i >= 0; i--) last7.push(fmt(addDays(now, -i)));
    /* 全部档：从最早有记录那天铺到今天。
       rateOver() 本来就会跳过「没记录的日子」，所以分母仍然是**有记录的天数**
       —— 与 478 页内「全部」档完全同口径。 */
    const rangeDays = [];
    if (range) {
      for (let i = range - 1; i >= 0; i--) rangeDays.push(fmt(addDays(now, -i)));
    } else {
      const keys = Object.keys(LB.state.checks || {}).sort();
      const start = keys.length ? parseD(keys[0]) : now;
      let cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let guard = 0;
      while (cur <= end && guard++ < 4000) {
        rangeDays.push(fmt(cur));
        cur = addDays(cur, 1);
      }
      if (!rangeDays.length) rangeDays.push(fmt(now));
    }

    const week = rateOver(last7);
    const rangeStats = rateOver(rangeDays);
    const monthStart = fmt(new Date(now.getFullYear(), now.getMonth(), 1));
    const monthDays = [];
    for (let i = 0; i < 31; i++) {
      const ds = fmt(addDays(now, -i));
      if (ds < monthStart) break;
      monthDays.push(ds);
    }
    const month = rateOver(monthDays);

    const pct = v => v.days ? Math.round(v.rate * 100) + '%' : '—';

    /* v203：全部档的逐日柱子会有几百根（会挤成一条线）→ 改按月聚合，与 478 页内「全部」档同一做法 */
    let bars;
    if (range) {
      bars = rangeDays.map((ds, bi) => {
        const st = dayStats(ds);
        const rec = hasRecords(ds);
        const pctv = rec ? Math.round(st.ratio * 100) : 0;
        const h = rec ? Math.max(4, pctv) : 0;
        const barCls = !rec ? 'zero' : (st.ratio >= 0.75 ? '' : 'low');
        const labelStep = Math.max(1, Math.ceil(rangeDays.length / 10));
        const showLabel = (rangeDays.length - 1 - bi) % labelStep === 0;
        const label = showLabel ? String(parseD(ds).getDate()) : '';
        return '<div class="bar-col ' + (ds === todayStr() ? 'is-today' : '') + '" title="' + ds +
            (rec ? ' 完成 ' + st.done + '/' + st.total + '（' + pctv + '%）' : ' 无记录') + '">' +
          '<div class="bar-wrap"><i class="' + barCls + '"' + (rec ? ' style="height:' + h + '%"' : '') + '></i></div>' +
          '<span>' + label + '</span>' +
        '</div>';
      }).join('');
    } else {
      const byMonth = {};
      rangeDays.forEach(function (ds) {
        if (!hasRecords(ds)) return;
        const ym = ds.slice(0, 7);
        if (!byMonth[ym]) byMonth[ym] = { sum: 0, n: 0 };
        byMonth[ym].sum += dayStats(ds).ratio;
        byMonth[ym].n++;
      });
      const months = Object.keys(byMonth).sort();
      const step = Math.max(1, Math.ceil(months.length / 10));
      bars = months.length ? months.map(function (ym, bi) {
        const it = byMonth[ym];
        const ratio = it.n ? it.sum / it.n : 0;
        const pctv = Math.round(ratio * 100);
        const h = Math.max(4, pctv);
        const barCls = ratio >= 0.75 ? '' : 'low';
        const label = (bi % step === 0) ? String(Number(ym.slice(5, 7))) + ' 月' : '';
        return '<div class="bar-col" title="' + ym + ' · 有记录 ' + it.n + ' 天 · 平均完成 ' + pctv + '%">' +
          '<div class="bar-wrap"><i class="' + barCls + '" style="height:' + h + '%"></i></div>' +
          '<span>' + label + '</span>' +
        '</div>';
      }).join('') : '<p class="stt-none">还没有记录</p>';
    }

    const hstats = LB.alive.habits().filter(h => !h.optional && !isArchived(h) && !isModuleAnchor(h)).map(h => {
      const isQuitRow = isQuitSemantics(h);
      /* 戒烟的点阵按事件算：有「抽了」= miss，只有「忍住了」= ok，
         一条都没有 = 空（没记录 ≠ 成功，不能混为一谈）。 */
      /* v203：全部档的日子可能有几百天，逐日点阵会挤成一条线 → 不画点阵，给一句说明 */
      const dots = range ? rangeDays.map(ds => {
        let rec, ok, tip;
        if (isQuitRow) {
          const evs = dayCravings(h.id, ds);
          const ns = evs.filter(function (e) { return e.k === 's'; }).length;
          const nr = evs.length - ns;
          rec = evs.length > 0;
          ok = rec && ns === 0;
          tip = isSmoke(h)
            ? (ds + ' · ' + (rec ? ns + ' 抽 / ' + nr + ' 忍' : '无记录'))
            : (ds + ' · ' + (rec ? '未达标 ' + ns + ' 次' : '无记录'));
        } else {
          rec = hasRecords(ds);
          ok = rec && met(h, ds);
          tip = ds + ' · ' + countOf(ds, h.id) + ' ' + esc(h.unit || '次');
        }
        const cls = rec ? (ok ? 'ok' : 'miss') : '';
        return '<i class="' + cls + '" title="' + tip + '"></i>';
      }).join('') : '';

      let detail;
      if (isQuitRow) {
        detail = (isSmoke(h) ? '戒烟' : '戒除') + ' · 连续 ' + quitStreak(h) + ' 天'
          + (quitTotal(h) > quitStreak(h) ? ' · 累计 ' + quitTotal(h) + ' 天' : '');
      } else {
        detail = '每天 ' + (h.target || 1) + ' ' + (h.unit || '次');
      }

      let hitText = '';
      if (isQuitRow) {
        const q = quitRange(h, range);
        const w = quitWord(h);
        /* 戒除只有一个按钮，不点就是守住——没有「忍」这个事件，
           硬摆「守 0」会让人以为是数据丢了。 */
        hitText = isSmoke(h)
          ? (rangeLabel + ' ' + w.hero + ' <b>' + q.smoke + '</b> · ' + w.hold + ' <b>' + q.resist + '</b>'
             + (q.total ? ' · 抵御率 <b>' + Math.round(q.rate * 100) + '%</b>' : ''))
          : (rangeLabel + '未达标 <b>' + q.smoke + '</b> 次');
      } else {
        let hit = 0;
        rangeDays.forEach(ds => {
          if (hasRecords(ds) && met(h, ds)) hit++;
        });
        hitText = rangeLabel + '达标 <b>' + hit + '</b> 天';
      }

      return '<div class="hstat" style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
        '<div class="hstat-name">' +
          '<span class="habit-icon sm" style="--hc:' + esc(h.color || '#2f6f5e') + '">' + esc(h.icon || '✅') + '</span>' +
          '<div><b>' + esc(h.name) + '</b><small>' + esc(detail) + '</small></div>' +
        '</div>' +
        (range
          ? '<div class="hstat-dots" style="grid-template-columns:repeat(' + rangeDays.length + ',1fr);gap:' + (rangeDays.length > 30 ? '2px' : '4px') + ';max-width:' + (rangeDays.length > 30 ? '100%' : '240px') + '">' + dots + '</div>'
          : '<p class="stt-none" style="margin:0">全部档不画逐日点阵 —— 切「近 90 天」或看「本月」更清楚</p>') +
        '<div class="hstat-meta">' + hitText + '<span class="streak">🔥 连续 ' + habitStreak(h) + ' <i>天</i></span></div>' +
        '</div>';
    }).join('');

    const nowMin = now.getHours() * 60 + now.getMinutes();
    const medStats = (LB.alive.meds() || []).map(med => {
      if (isPrn(med)) {
        let prn = 0;
        rangeDays.forEach(ds => { prn += prnKeys(ds, med.id).length; });
        return '<div class="med-stat">' +
          '<div class="med-stat-head"><span>💊 ' + esc(med.name) + '</span><b>按需 · 记录 ' + prn + ' 次</b></div>' +
          '<div class="med-stat-sub">' + esc(medCourseLabel(med)) + (medStockLabel(med) ? ' · ' + esc(medStockLabel(med)) : '') +
            (med.status !== 'active' ? ' · 已暂停' : '') + '</div>' +
        '</div>';
      }
      let sched = 0, taken = 0;
      rangeDays.forEach(ds => {
        if (!medActiveOn(med, ds)) return;
        medDoseSlots(med).forEach(slot => {
          if (ds === todayStr()) {
            const slotMin = Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3, 5));
            if (slotMin > nowMin) return;
          }
          sched++;
          if (doseAt(ds, med.id, slot)) taken++;
        });
      });
      const rate = sched ? Math.round(taken / sched * 100) : 0;
      const status = med.status !== 'active' ? '已暂停' : (sched ? '' : '暂无排期');
      return '<div class="med-stat">' +
        '<div class="med-stat-head"><span>💊 ' + esc(med.name) + '</span><b>' +
          (sched ? taken + ' / ' + sched + ' 次 · ' + rate + '%' : '—') + '</b></div>' +
        '<div class="med-stat-bar"><i style="width:' + rate + '%"></i></div>' +
        '<div class="med-stat-sub">' + esc(medCourseLabel(med)) + (medStockLabel(med) ? ' · ' + esc(medStockLabel(med)) : '') +
          (status ? ' · ' + esc(status) : '') + '</div>' +
      '</div>';
    }).join('');

    /* 同一习惯同一分钟内的 +1 / -1 合并成净变化，来回撤销不再刷屏 */
    const rawLog = (Array.isArray(LB.state.events) ? LB.state.events : [])
      .filter(e => e && e.at && e.id && e.delta && !isNaN(new Date(e.at).getTime()))
      .slice(-80)
      .reverse();
    const logBuckets = new Map();
    rawLog.forEach(e => {
      const at = new Date(e.at);
      const minute = pad2(at.getHours()) + ':' + pad2(at.getMinutes());
      /* 用药带 slot（比如 08:00），把 slot 也放进键里，同一分钟两种药不会被并成一条 */
      const slot = e.slot || '';
      const key = e.id + '|' + slot + '|' + fmt(at) + '|' + minute;
      if (logBuckets.has(key)) {
        logBuckets.get(key).delta += Number(e.delta);
      } else {
        logBuckets.set(key, { id: e.id, slot: slot, kind: e.kind || '', delta: Number(e.delta), at: at, d: e.d, minute: minute });
      }
    });
    const logList = [...logBuckets.values()].filter(b => b.delta !== 0).slice(0, 24);
    const logShown = V.statsLogOpen ? logList : logList.slice(0, 5);
    const logHidden = logList.length - logShown.length;
    const todayS = todayStr();
    const logRows = logShown.map(e => {
      const h = habitById(e.id);
      const md = h ? null : medById(e.id);
      const at = e.at;
      const opDate = fmt(at);
      let rel;
      if (opDate === todayS) rel = '今天';
      else if (opDate === fmt(addDays(new Date(), -1))) rel = '昨天';
      else rel = (at.getMonth() + 1) + '/' + at.getDate();
      const backfill = e.d && e.d !== opDate ? '补记 ' + (Number(e.d.slice(5, 7)) + '/' + Number(e.d.slice(8, 10))) : '';
      const logName = md
        ? md.name + (e.slot ? ' · ' + e.slot : '')
        : (h ? h.name : '已删除的习惯');
      const logIco = md ? '💊' : ((h && h.icon) || '·');
      return '<div class="log-row" style="--hc:' + esc(md ? '#6f7f91' : ((h && h.color) || '#8a8f83')) + '">' +
        '<span class="log-time">' + e.minute + '</span>' +
        '<span class="log-ico">' + esc(logIco) + '</span>' +
        '<span class="log-name">' + esc(logName) + '</span>' +
        '<span class="log-delta' + (e.delta < 0 ? ' minus' : (!md && isQuitSemantics(h) ? ' bad' : '')) + '">' + (e.delta > 0 ? '+' : '') + e.delta + '</span>' +
        '<span class="log-date">' + rel + (backfill ? ' · ' + backfill : '') + '</span>' +
      '</div>';
    }).join('');
    const logToggle = logList.length > 5
      ? '<button type="button" class="log-more" data-act="stats-log-toggle">' +
          (V.statsLogOpen ? '收起' : '查看更多' + (logHidden > 0 ? ' · 还有 ' + logHidden + ' 条' : '')) +
        '</button>'
      : '';

    /* 没有戒烟习惯时两块都不渲染；有的话「汇总」在前、「分析」在后 */
    const qhSum = quitHabit();

    /* ---- v84 面板合并 ----
       以前 14 个独立面板，同一件事散在三四块（习惯 4 处、用药 4 处、戒烟 2 处），
       一路要滑 4 屏多。现在按主题并成 6 块，同主题用分段控件切。 */
    const hTab = ['month', 'range', 'log'].indexOf(V.statsHabitTab) >= 0 ? V.statsHabitTab : 'month';
    const mTab = ['month', 'range', 'trend'].indexOf(V.statsMedTab) >= 0 ? V.statsMedTab : 'month';
    const habitSub = hTab === 'month' ? '只看有记录的日子'
      : (hTab === 'range' ? (range ? '最近 ' + range + ' 天' : '全部') : '最近 ' + logList.length + ' 次操作，含服药');
    /* v115：把习惯页的「本月概览」同步进来（口径都是本月，与「本月」分段放一起）。
       没有可统计的习惯时 habitMonthOverview 返回空串，不影响月份网格。 */
    const habitBody = hTab === 'month'
      ? habitMonthOverview() +
        (monthHabitRowsHtml(now.getFullYear(), now.getMonth()) || '<div class="empty-box">本月还没有记录。</div>')
      : (hTab === 'range'
        ? (hstats || '<div class="empty-box">还没有习惯数据。</div>')
        : (logRows
          ? logRows + logToggle
          : '<div class="empty-box">还没有操作记录，去今日页点一下习惯试试。</div>'));
    const medSub = mTab === 'month' ? '本月 · 按应服次数'
      : (mTab === 'range' ? rangeLabel + ' · 按应服次数' : rangeLabel + ' · 每天一根柱');
    const medBody = mTab === 'month'
      ? (monthMedPanel(now.getFullYear(), now.getMonth()) || '<div class="empty-box">本月还没有用药数据。</div>')
      : (mTab === 'range'
        ? (medStats || '<div class="empty-box">还没有用药记录。</div>')
        : medTrendBody(range, rangeDays));

    return '' +
      '<div class="page-head"><div><h2>数据统计</h2><p>不追求完美，只看趋势。只统计有记录的日子：柱状图空白 = 无记录，红框 = 未达标，实心 = 达标（≥75%）。</p></div>' +
        '<div class="stats-acts">' +
          '<button type="button" class="btn sm" data-act="algo-open">考核算法</button>' +
          /* v203：档位加「全部」（0）—— 与 478 页内四档一致 */
          '<div class="range-switch">' + [[7, '近 7 天'], [30, '近 30 天'], [90, '近 90 天'], [0, '全部']].map(function (it) {
            return '<button type="button" class="' + (range === it[0] ? 'active' : '') +
              '" data-act="set-stats-range" data-range="' + it[0] + '">' + it[1] + '</button>';
          }).join('') + '</div>' +
        '</div></div>' +
      '<div class="panel"><h3>总览 <span class="muted-sm">（' + rangeLabel + ' · 只看有记录的日子）</span></h3>' +
        '<div class="stat-grid">' +
          '<div class="stat-card"><small>连续达标</small><b>' + overallStreak() + ' <i>天</i></b><span>完成率 ≥ 75% 记一天</span></div>' +
          (function () {
            /* 小习惯 2.0：周期型（每周 N 次）不进日完成率，在这里单独给进度 */
            const perList = (LB.alive.habits() || []).filter(h => !isArchived(h) && !h.optional && isPeriodic(h));
            if (!perList.length) return '';
            const perDone = perList.filter(h => metPeriod(h, todayStr()).met).length;
            return '<div class="stat-card"><small>本周节奏</small><b>' + perDone + ' <i>/ ' + perList.length + ' 项</i></b><span>每周 N 次型习惯</span></div>';
          })() +
          '<div class="stat-card"><small>' + rangeLabel + '完成率</small><b>' + pct(rangeStats) + '</b><span>' + rangeStats.days + ' 天有记录</span></div>' +
          '<div class="stat-card"><small>本月完成率</small><b>' + pct(month) + '</b><span>' + month.days + ' 天有记录</span></div>' +
        '</div>' +
        '<div class="sblock">' +
          '<div class="sblock-head"><b>' + rangeLabel + '完成率</b>' +
            '<span class="muted-sm">空白 = 无记录 · 红框 = 未达标 · 实心 = 达标（≥75%）</span></div>' +
          '<div class="chart" style="gap:' + (range > 30 ? '1px' : (range > 14 ? '3px' : '8px')) + '">' + bars + '</div>' +
        '</div>' +
        monthReviewBody() +
      '</div>' +

      /* v146：待办从「总览」里拆出来单独成块，内容直接复用待办页底部那块
         （同一套 taskStats + taskRange，两处切一处变两处） */
      taskStatsPanel('待办') +

      /* 习惯：本月网格 / 近 N 天明细 / 操作时间线，同一份数据的三种粒度 */
      '<div class="panel">' +
        '<div class="shead"><h3>习惯 <span class="muted-sm">（' + habitSub + '）</span></h3>' +
          statsSegHtml('stats-habit-tab', hTab, [['month', '本月'], ['range', rangeLabel], ['log', '时间线']]) +
        '</div>' +
        habitBody +
      '</div>' +

      /* 用药：本月 / 近 N 天 / 趋势，三处的百分比口径都写在标题的括号里。v209：停用后整块隐藏 */
      (isModuleOn('meds')
      ? '<div class="panel">' +
        '<div class="shead"><h3>用药 <span class="muted-sm">（' + medSub + '）</span></h3>' +
          statsSegHtml('stats-med-tab', mTab, [['month', '本月'], ['range', rangeLabel], ['trend', '趋势']]) +
        '</div>' +
        medBody +
      '</div>'
      : '') +

      /* 喝水 / 运动 / 478：各自独立成块（戒烟下方已有专属「戒烟」块） */
      ['water', 'move', 'breathe'].filter(function (k) { return isModuleOn(k); }).map(function (k) { return moduleStatPanel(k, range); }).join('') +

      /* 戒烟：8 张卡常显，分析（勋章 + 时段图）默认折起来。v209：停用后整块隐藏 */
      (isModuleOn('quit') && qhSum
        ? '<div class="panel">' +
            '<div class="shead"><h3>戒烟 <span class="muted-sm">（口径同戒烟页）</span></h3>' +
              (V.statsQuitOpen
                ? '<button type="button" class="btn sm" data-act="stats-quit-fold">收起分析</button>'
                : '<button type="button" class="btn sm" data-act="stats-quit-fold">展开分析</button>') +
            '</div>' +
            quitPackStatHtml(V.quitPackStatDim, true) +
            quitSumCardsHtml(qhSum, false) +
            (V.statsQuitOpen ? quitPanelBody(range) : '') +
          '</div>'
        : '') +

      weightStatsPanel(V.statsWeightRange) +
    '';
  }

  function statsSegHtml(act, cur, pairs) {
    return '<div class="stab">' + pairs.map(function (p) {
      return '<button type="button" class="' + (p[0] === cur ? 'on' : '') +
        '" data-act="' + act + '" data-tab="' + p[0] + '">' + p[1] + '</button>';
    }).join('') + '</div>';
  }

  /* 宿主依赖注入：L0 数据函数 + 共用组件（openModal）+ 2 个常量表 + 7 个 getter */
  function init(host) {
    if (!host) throw new Error('LB.ui.stats.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.stats.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of ['MODULE_LABEL', 'MOVE_TYPES']) {
      if (!host[k] || typeof host[k] !== 'object') {
        throw new Error('LB.ui.stats.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.stats.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.stats.init：' + k + ' 必须传 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, { get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true });
    }
    assessmentHabits = host.assessmentHabits;
    breatheStatsBody = host.breatheStatsBody;
    countOf = host.countOf;
    dayCravings = host.dayCravings;
    dayQualified = host.dayQualified;
    dayStats = host.dayStats;
    doseAt = host.doseAt;
    habitById = host.habitById;
    habitDayAcc = host.habitDayAcc;
    habitMonthOverview = host.habitMonthOverview;
    habitStreak = host.habitStreak;
    habitTotalCount = host.habitTotalCount;
    hasRecords = host.hasRecords;
    isArchived = host.isArchived;
    isModuleAnchor = host.isModuleAnchor;
    isModuleOn = host.isModuleOn;
    isPeriodic = host.isPeriodic;
    isPrn = host.isPrn;
    isQuitSemantics = host.isQuitSemantics;
    isSmoke = host.isSmoke;
    medActiveOn = host.medActiveOn;
    medById = host.medById;
    medCourseLabel = host.medCourseLabel;
    medDoseSlots = host.medDoseSlots;
    medScheduledCount = host.medScheduledCount;
    medStockLabel = host.medStockLabel;
    medTrendBody = host.medTrendBody;
    met = host.met;
    metPeriod = host.metPeriod;
    moduleAsHabit = host.moduleAsHabit;
    moduleHabits = host.moduleHabits;
    monthHabitsInfo = host.monthHabitsInfo;
    moveIsRestOn = host.moveIsRestOn;
    moveMet = host.moveMet;
    moveRecords = host.moveRecords;
    moveSportDone = host.moveSportDone;
    moveSports = host.moveSports;
    moveStatAgg = host.moveStatAgg;
    moveStatBarsHtml = host.moveStatBarsHtml;
    moveStatBuckets = host.moveStatBuckets;
    moveStatKpiHtml = host.moveStatKpiHtml;
    moveStatLineSvg = host.moveStatLineSvg;
    moveStatNum = host.moveStatNum;
    openModal = host.openModal;
    overallStreak = host.overallStreak;
    prnKeys = host.prnKeys;
    quitHabit = host.quitHabit;
    quitPackStatHtml = host.quitPackStatHtml;
    quitPanelBody = host.quitPanelBody;
    quitRange = host.quitRange;
    quitStreak = host.quitStreak;
    quitSumCardsHtml = host.quitSumCardsHtml;
    quitTotal = host.quitTotal;
    quitWord = host.quitWord;
    rateOver = host.rateOver;
    streakOn = host.streakOn;
    taskStatsPanel = host.taskStatsPanel;
    waterGoalMl = host.waterGoalMl;
    waterHourBuckets = host.waterHourBuckets;
    waterMlOf = host.waterMlOf;
    weekDaysOf = host.weekDaysOf;
    weightRecords = host.weightRecords;
    weightStatsPanel = host.weightStatsPanel;
    MODULE_LABEL = host.MODULE_LABEL;
    MOVE_TYPES = host.MOVE_TYPES;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.stats = {
    init: init,
    statsRangeDays: statsRangeDays,
    monthMedPanel: monthMedPanel,
    monthHabitRowsHtml: monthHabitRowsHtml,
    monthReviewData: monthReviewData,
    monthReviewBody: monthReviewBody,
    monthSummaryData: monthSummaryData,
    openMonthSummary: openMonthSummary,
    statsWaterPanel: statsWaterPanel,
    statsBreathePanel: statsBreathePanel,
    statsMovePanel: statsMovePanel,
    moduleStatPanel: moduleStatPanel,
    algoModal: algoModal,
    viewStats: viewStats,
    statsSegHtml: statsSegHtml,
  };
})(window);
