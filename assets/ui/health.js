/* 明序 · L4 业务域：健康（用药 / 体重 / 依从率）
   阶段 3 批 5（v324）自 index.html 跨 6 个区块逐函数搬出：32 个函数 + 4 个常量。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（仅代码标识符；字符串与注释原样保留）
     2) 4 个视图 let → V.xxx（medCardIdx 带 setter，其余三个只读）
   依赖：L0 assets/tools.js 直取（$ pad2 fmt parseD addDays todayStr esc uid）
        + 宿主注入 31 函数。未 init 就调用立刻抛错，不静默降级。
   本文件不引用月度回顾的跨域汇总函数：它留在 index.html（统筹 2026-12-11 裁定）。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { $, pad2, fmt, parseD, addDays, todayStr, esc, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.health.init 未调用：' + name + ' 尚未注入'); };
  }

  const FN_KEYS = ['bmiCategory', 'calcBmi', 'closeModal', 'cnCount', 'defaultSlots', 'doseAt', 'gtitleHtml', 'isPrn', 'mealTimingText', 'medActiveOn', 'medById', 'medCourseLabelOn', 'medDayText', 'medDoseSlots', 'medNextDose', 'medScheduledFor', 'medStockBase', 'medStockBaseLabel', 'medStockDays', 'medStockLabel', 'medStockRemain', 'medTakenCount', 'normalizeBodyProfile', 'notify', 'openModal', 'prnKeys', 'render', 'save', 'switchRowHtml', 'weightInRange', 'weightRecords'];
  const LIVE_KEYS = ['medCardIdx', 'weightRange', 'statsWeightRange', 'selectedDate'];
  const SETTER_KEYS = ['medCardIdx'];

  let bmiCategory = notReady('bmiCategory');
  let calcBmi = notReady('calcBmi');
  let closeModal = notReady('closeModal');
  let cnCount = notReady('cnCount');
  let defaultSlots = notReady('defaultSlots');
  let doseAt = notReady('doseAt');
  let gtitleHtml = notReady('gtitleHtml');
  let isPrn = notReady('isPrn');
  let mealTimingText = notReady('mealTimingText');
  let medActiveOn = notReady('medActiveOn');
  let medById = notReady('medById');
  let medCourseLabelOn = notReady('medCourseLabelOn');
  let medDayText = notReady('medDayText');
  let medDoseSlots = notReady('medDoseSlots');
  let medNextDose = notReady('medNextDose');
  let medScheduledFor = notReady('medScheduledFor');
  let medStockBase = notReady('medStockBase');
  let medStockBaseLabel = notReady('medStockBaseLabel');
  let medStockDays = notReady('medStockDays');
  let medStockLabel = notReady('medStockLabel');
  let medStockRemain = notReady('medStockRemain');
  let medTakenCount = notReady('medTakenCount');
  let normalizeBodyProfile = notReady('normalizeBodyProfile');
  let notify = notReady('notify');
  let openModal = notReady('openModal');
  let prnKeys = notReady('prnKeys');
  let render = notReady('render');
  let save = notReady('save');
  let switchRowHtml = notReady('switchRowHtml');
  let weightInRange = notReady('weightInRange');
  let weightRecords = notReady('weightRecords');

  /* 4 个视图 let 走 getter：init 快照会「翻药卡/切区间不生效」，不报错只算错。
     medCardIdx 额外带 setter——medCard 在 L4 内部写它（多药轮播越界回绕），只读会静默丢写。 */
  const V = {
    get medCardIdx() { throw new Error('LB.ui.health.init 未调用：medCardIdx 尚未注入'); },
    set medCardIdx(v) { throw new Error('LB.ui.health.init 未调用：medCardIdx 尚未注入'); },
    get weightRange() { throw new Error('LB.ui.health.init 未调用：weightRange 尚未注入'); },
    get statsWeightRange() { throw new Error('LB.ui.health.init 未调用：statsWeightRange 尚未注入'); },
    get selectedDate() { throw new Error('LB.ui.health.init 未调用：selectedDate 尚未注入'); }
  };

  /* 统计页体重档位（原 index.html:12511） */
  const STATS_WEIGHT_RANGES = [[7, '近 7 天'], [30, '近 30 天'], [90, '近 90 天'], [0, '全部']];

  /* 用药页面分组（原 index.html:12638） */
  const MED_PHASES = [
    { key: 'active',  label: '进行中', hint: '' },
    { key: 'future',  label: '未开始', hint: '还没到开始日期' },
    { key: 'paused',  label: '暂停中', hint: '恢复后会重新出现在今日页' },
    { key: 'stopped', label: '已停用', hint: '' }
  ];

  /* 板块内排序权重（原 index.html:12653） */
  const MED_MEAL_RANK = { before: 0, with: 1, empty: 2, after: 3 };

  /* 药名剂型后缀（原 index.html:12667） */
  const MED_FORM_TAIL = /(肠溶胶囊|软胶囊|缓释胶囊|胶囊|肠溶片|缓释片|分散片|咀嚼片|薄膜衣片|片|颗粒|口服液|糖浆|滴剂|喷雾剂|散剂|散|丸|注射剂|乳膏|软膏|凝胶|贴剂)$/;

  /* ============ 用药 · 视图 ============ */

  function medCard(h, d) {
    const sched = medScheduledFor(d);
    const total = sched.length;
    const taken = medTakenCount(d);
    const done = total > 0 && taken >= total;
    const next = medNextDose(d);
    const activeMeds = LB.alive.meds().filter(m => !isPrn(m) && medActiveOn(m, d));
    const prnMeds = LB.alive.meds().filter(m => m.status === 'active' && isPrn(m));
    const low = LB.alive.meds()
      .filter(m => m.status === 'active' && !isPrn(m))
      .map(m => ({ m: m, days: medStockDays(m) }))
      .filter(x => x.days !== null && x.days <= 3)
      .sort((a, b) => a.days - b.days)[0];

    let status, sub, actions;
    if (done) {
      status = d === todayStr() ? '今日已完成' : '当日已完成';
      sub = '全部 ' + total + ' 次已记录';
    } else if (total > 0) {
      status = taken + ' / ' + total + ' 次';
      if (next) {
        const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
        const nextMin = Number(next.slot.slice(0, 2)) * 60 + Number(next.slot.slice(3, 5));
        const late = d === todayStr() && nowMin > nextMin;
        sub = (d === todayStr() ? (late ? '该服 ' + next.slot + ' 的药了' : '下次 ' + next.slot) : '补记 ' + next.slot) + ' · ' + next.med.name;
      } else {
        sub = '还有 ' + (total - taken) + ' 次';
      }
    } else if (prnMeds.length) {
      status = '按需用药';
      sub = '需要时记录，不计入完成率';
    } else {
      status = '暂无用药';
      sub = '还没有正在服用的药';
    }

    /* 规格统一：用药 ≥2 种时主按钮让给「查看全部」，记录仍保留为次按钮（一键记下一顿不丢） */
    const medCount = new Set(sched.map(x => x.med.id)).size;
    if (medCount >= 2) {
      actions = '<button class="vital-btn primary" data-nav="meds">查看详细</button>' +
        (next ? '<button class="vital-btn ghost" data-act="med-next">记录 ' + next.slot + '</button>'
              : '<button class="vital-btn ghost" disabled>已完成</button>');
    } else if (total > 0 && next) {
      actions = '<button class="vital-btn primary" data-act="med-next">记录 ' + next.slot + '</button>' +
        '<button class="vital-btn ghost" data-act="med-open">全部</button>';
    } else if (done) {
      actions = '<button class="vital-btn primary" disabled>已完成</button>' +
        '<button class="vital-btn ghost" data-act="med-open">查看</button>';
    } else if (prnMeds.length) {
      actions = '<button class="vital-btn primary" data-act="med-open">打开用药</button>';
    } else {
      actions = '<button class="vital-btn new" data-act="med-new">添加用药</button>';
    }

    const progress = total ? Math.min(100, taken / total * 100) : 0;
    const titleSmall = total > 0
      ? (activeMeds.length + prnMeds.length) + ' 种药'
      : (prnMeds.length ? '按需用药' : '暂无用药');

    /* 今日用药清单：每种药 → 剂量 · 饭前/饭后+间隔 · 第几天 · 各时段打卡 */
    const groups = [];
    const gmap = {};
    sched.forEach(x => {
      if (!gmap[x.med.id]) {
        gmap[x.med.id] = { med: x.med, slots: [] };
        groups.push(gmap[x.med.id]);
      }
      gmap[x.med.id].slots.push(x.slot);
    });
    const curMin = new Date().getHours() * 60 + new Date().getMinutes();
    const isTd = d === todayStr();
    groups.sort((a, b) => medSortFn(a.med, b.med));

    /* 时段胶囊：单药可点打卡；轮播里只做展示（打卡走「记录」按钮或详情页） */
    const slotChips = (g, tappable) => g.slots.map(slot => {
      const entry = doseAt(d, g.med.id, slot);
      const slotMin = Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3, 5));
      const isNext = !entry && next && next.med.id === g.med.id && next.slot === slot;
      const late = !entry && isTd && curMin > slotMin;
      const cls = entry ? 'done' : ((isNext ? 'next ' : '') + (late ? 'late' : ''));
      if (!tappable) {
        return '<span class="med-mini is-static ' + cls + '">' + esc(slot) + (entry ? ' ✓' : '') + '</span>';
      }
      return '<button class="med-mini ' + cls + '" data-act="' + (entry ? 'med-undo' : 'med-take') +
        '" data-id="' + esc(g.med.id) + '" data-slot="' + esc(slot) +
        '" title="' + (entry ? '点击撤销 ' : '点击记录 ') + esc(slot) + '">' + esc(slot) + (entry ? ' ✓' : '') + '</button>';
    }).join('');

    const medMetaText = g => {
      const dose = Math.round((Number(g.med.doseAmount) || 1) * 100) / 100;
      const mealTxt = mealTimingText(g.med);
      return dose + ' ' + esc(g.med.doseUnit || '') + (mealTxt ? ' · ' + esc(mealTxt) : '');
    };

    let bodyHtml = '';
    if (groups.length >= 2) {
      /* 两种及以上：轮播卡——药名条 + 左右箭头，一次看一种，高度恒定 */
      if (V.medCardIdx >= groups.length) V.medCardIdx = 0;
      if (V.medCardIdx < 0) V.medCardIdx = groups.length - 1;
      const g = groups[V.medCardIdx];
      const dayTxt = medDayText(g.med, d);
      const tabs = groups.map((x, i) =>
        '<button type="button" class="med-tab' + (i === V.medCardIdx ? ' active' : '') +
          '" data-act="med-card-pick" data-idx="' + i + '">' + esc(medShortName(x.med.name)) + '</button>'
      ).join('');
      bodyHtml = '<div class="med-carousel">' +
        '<div class="med-tabs">' + tabs + '</div>' +
        '<div class="med-pane">' +
          '<button type="button" class="med-nav" data-act="med-card-prev" aria-label="上一种">‹</button>' +
          '<div class="med-pane-body">' +
            '<div class="med-pane-top"><b>' + esc(g.med.name) + '</b>' +
              '<i class="med-pane-pos">' + (V.medCardIdx + 1) + ' / ' + groups.length + '</i></div>' +
            '<div class="med-pane-meta">' + medMetaText(g) +
              (dayTxt ? ' · ' + esc(dayTxt) : '') + '</div>' +
            '<div class="med-line-slots">' + slotChips(g, false) + '</div>' +
          '</div>' +
          '<button type="button" class="med-nav" data-act="med-card-next" aria-label="下一种">›</button>' +
        '</div>' +
      '</div>';
    } else if (groups.length === 1) {
      /* 只有一种药：保持卡面直接打卡，不显示箭头和药名条 */
      const g = groups[0];
      const dayTxt = medDayText(g.med, d);
      bodyHtml = '<div class="med-today"><div class="med-line">' +
        '<div class="med-line-top">' +
          '<b>' + esc(g.med.name) + '</b>' +
          '<span>' + medMetaText(g) + '</span>' +
          (dayTxt ? '<i class="med-line-day">' + esc(dayTxt) + '</i>' : '') +
        '</div>' +
        '<div class="med-line-slots">' + slotChips(g, true) + '</div>' +
      '</div></div>';
    }
    const prnRow = prnMeds.length
      ? '<div class="med-prn-row">按需：' + prnMeds.map(m => esc(m.name)).join('、') + '</div>'
      : '';
    const listHtml = bodyHtml
      ? bodyHtml + prnRow
      : (prnRow ? '<div class="med-today">' + prnRow + '</div>' : '');

    return '<article class="vital-card med-card' + (done ? ' is-done' : '') + '" style="--hc:' + esc(h.color || '#2f6f5e') + '">' +
      '<div class="vital-top">' +
        '<span class="habit-icon">💊</span>' +
        '<div class="vital-title"><b>用药</b><small>' + esc(titleSmall) + '</small></div>' +
        '<span class="pin-tag">常驻</span>' +
      '</div>' +
      '<div class="vital-status">' + status + '</div>' +
      '<div class="vital-sub">' + esc(sub) + '</div>' +
      listHtml +
      (low ? '<div class="med-warn">' + esc(low.m.name) + (low.days <= 0 ? ' 已用完' : ' 仅够 ' + low.days + ' 天') + '</div>' : '') +
      '<div class="vital-progress"><i style="width:' + progress + '%"></i></div>' +
      '<div class="vital-actions">' + actions + '</div>' +
    '</article>';
  }

  function medSheetHtml(d) {
    const isToday = d === todayStr();
    const sched = medScheduledFor(d);
    const total = sched.length;
    const taken = medTakenCount(d);
    const next = isToday ? medNextDose(d) : null;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const dd = parseD(d);

    const groups = [];
    const map = {};
    sched.forEach(x => {
      if (!map[x.med.id]) {
        map[x.med.id] = { med: x.med, slots: [] };
        groups.push(map[x.med.id]);
      }
      map[x.med.id].slots.push(x.slot);
    });

    const groupHtml = groups.map(g => {
      const med = g.med;
      const dose = Math.round((Number(med.doseAmount) || 1) * 100) / 100;
      const stock = medStockLabel(med);
      const head = '<div class="med-item-head">' +
        '<span class="med-item-ico">💊</span>' +
        '<div class="med-item-title"><b>' + esc(med.name) + '</b><small>' +
          '每次 ' + dose + ' ' + esc(med.doseUnit || '') +
          (med.strength ? '（' + esc(med.strength) + '）' : '') +
          (med.purpose && med.purpose !== '其他' ? ' · ' + esc(med.purpose) : '') +
          (mealTimingText(med) ? ' · ' + esc(mealTimingText(med)) : '') +
          (med.manufacturer ? ' · ' + esc(med.manufacturer) : '') +
          ((med.medInfo || med.note) ? ' · ' + esc(med.medInfo || med.note) : '') +
          ' · ' + esc(medCourseLabelOn(med, d)) +
        '</small></div>' +
        (stock ? '<span class="med-item-stock">' + esc(stock) + '</span>' : '') +
      '</div>';
      const doses = g.slots.map(slot => {
        const entry = doseAt(d, med.id, slot);
        const isTaken = !!entry;
        const slotMin = Number(slot.slice(0, 2)) * 60 + Number(slot.slice(3, 5));
        const isNext = !!(next && next.med.id === med.id && next.slot === slot);
        const late = !isTaken && (!isToday || nowMin > slotMin);
        const cls = isTaken ? 'done' : ((isNext ? 'next ' : '') + (late ? 'late' : ''));
        return '<button class="med-dose ' + cls + '" data-act="' + (isTaken ? 'med-undo' : 'med-take') +
          '" data-id="' + esc(med.id) + '" data-slot="' + slot + '">' +
          slot + (isTaken ? ' ✓' : '') +
        '</button>';
      }).join('');
      return '<div class="med-item">' + head +
        '<div class="med-dose-row">' + doses + '</div>' +
      '</div>';
    }).join('');

    const prnMeds = LB.alive.meds().filter(m => m.status === 'active' && isPrn(m));
    const prnHtml = prnMeds.map(med => {
      const keys = prnKeys(d, med.id);
      const times = keys.map(k => {
        const e = LB.state.doses[d][med.id][k];
        const at = new Date(e.at);
        return isNaN(at.getTime()) ? '' : pad2(at.getHours()) + ':' + pad2(at.getMinutes());
      }).filter(Boolean);
      const dose = Math.round((Number(med.doseAmount) || 1) * 100) / 100;
      return '<div class="med-item med-prn">' +
        '<div class="med-item-head"><span class="med-item-ico">💊</span>' +
          '<div class="med-item-title"><b>' + esc(med.name) + '</b><small>按需 · 每次 ' + dose + ' ' + esc(med.doseUnit || '') +
            (med.note ? ' · ' + esc(med.note) : '') + '</small></div>' +
          (medStockLabel(med) ? '<span class="med-item-stock">' + esc(medStockLabel(med)) + '</span>' : '') +
        '</div>' +
        '<div class="med-prn-row">' +
          '<span class="med-prn-count">' + (isToday ? '今日' : '当日') + ' ' + keys.length + ' 次' +
            (times.length ? ' · ' + times.join(' / ') : '') + '</span>' +
          '<button class="med-dose next" data-act="med-prn" data-id="' + esc(med.id) + '">＋ 记一次</button>' +
          (keys.length ? '<button class="med-dose" data-act="med-prn-undo" data-id="' + esc(med.id) + '">撤销</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    const body = groupHtml + prnHtml;
    const headText = total > 0 ? taken + ' / ' + total + ' 次' : (prnMeds.length ? '按需用药' : '暂无计划');

    return '<div class="modal-card med-sheet" id="med-sheet">' +
      '<div class="med-sheet-head"><div><h3>' + (isToday ? '今日用药' : '当日用药') + '</h3>' +
        '<span class="muted-sm">' + dd.getFullYear() + ' 年 ' + (dd.getMonth() + 1) + ' 月 ' + dd.getDate() + ' 日 · ' + headText + '</span></div>' +
        '<button class="icon-btn" data-act="close-modal" title="关闭">✕</button>' +
      '</div>' +
      (body || '<div class="empty-box">这一天没有用药计划。可在设置 → 用药管理里添加。</div>') +
      '<div class="modal-actions"><span class="spacer"></span><button type="button" class="btn ghost" data-act="close-modal">关闭</button></div>' +
    '</div>';
  }

  function medRowHtml(med) {
    const t = todayStr();
    const slots = medDoseSlots(med);
    const prn = isPrn(med);
    const dose = Math.round((Number(med.doseAmount) || 1) * 100) / 100;
    const meal = mealTimingText(med);
    const phase = medPhaseOf(med);

    const head = [];
    if (prn) head.push('按需服用');
    else if (slots.length) head.push('每天' + cnCount(slots.length) + '次');
    head.push('每次 ' + dose + ' ' + (med.doseUnit || ''));
    const mainText = head.join('，') + (meal ? ' ' + meal : '');

    const sec = [];
    if (med.purpose && med.purpose !== '其他') sec.push(med.purpose);
    if (med.manufacturer) sec.push(med.manufacturer);
    if (med.strength) sec.push(med.strength);
    const course = medCourseLabelOn(med, t);
    if (course) sec.push(course);

    const canTap = phase === 'active';
    const slotHtml = slots.map(slot => {
      if (!canTap) return '<span class="med-slot is-static">' + esc(slot) + '</span>';
      const entry = doseAt(t, med.id, slot);
      return '<button type="button" class="med-slot' + (entry ? ' done' : '') + '"' +
        ' data-act="' + (entry ? 'med-undo' : 'med-take') + '" data-id="' + esc(med.id) + '" data-slot="' + esc(slot) + '"' +
        ' data-date="' + t + '"' +
        ' title="' + (entry ? '点击撤销 ' : '点击记录 ') + esc(slot) + '">' + esc(slot) + (entry ? ' ✓' : '') + '</button>';
    }).join('');

    /* 按需药：在行内直接给「＋ 记一次」，不再依赖用药弹层 */
    const prnKeysToday = prn ? prnKeys(t, med.id).sort() : [];
    const prnTimes = prnKeysToday.map(k => {
      const e = LB.state.doses[t][med.id][k];
      const at = new Date(e.at);
      return isNaN(at.getTime()) ? '' : pad2(at.getHours()) + ':' + pad2(at.getMinutes());
    }).filter(Boolean);
    const prnHtml = (prn && canTap)
      ? '<div class="med-row-prn">' +
          '<span class="med-row-prn-cnt">今日已记 <b>' + prnKeysToday.length + '</b> 次' +
            (prnTimes.length ? ' · ' + esc(prnTimes.join(' / ')) : '') + '</span>' +
          '<button type="button" class="med-prn-add" data-act="med-prn" data-id="' + esc(med.id) + '" data-date="' + t + '">＋ 记一次</button>' +
          (prnKeysToday.length ? '<button type="button" class="med-prn-undo" data-act="med-prn-undo" data-id="' + esc(med.id) + '" data-date="' + t + '">撤销</button>' : '') +
        '</div>'
      : '';

    const stock = medStockLabel(med);
    let info = med.medInfo || med.note || '';
    /* 备注若只是把用餐时机又写了一遍（旧数据常见），不再重复显示 */
    if (info && meal) {
      const norm = s => String(s || '').replace(/[\s·,，、]/g, '');
      const onlyTiming = /^(餐前|餐后|随餐|空腹|饭前|饭后)/.test(info) && norm(info).length <= 8;
      if (norm(info) === norm(meal) || onlyTiming) info = '';
    }

    return '<article class="med-row">' +
      '<span class="med-row-ico">' + esc(med.emoji || '💊') + '</span>' +
      '<div class="med-row-main">' +
        '<div class="med-row-title"><b>' + esc(med.name) + '</b></div>' +
        '<p class="med-row-dose"><b>' + esc(mainText) + '</b>' +
          (sec.length ? '<span>· ' + esc(sec.join(' · ')) + '</span>' : '') + '</p>' +
        (info ? '<p class="med-row-note">' + esc(info) + '</p>' : '') +
        (slotHtml ? '<div class="med-row-slots">' + slotHtml + '</div>' : '') +
        prnHtml +
      '</div>' +
      '<div class="med-row-side">' +
        (stock ? '<span class="med-row-stock">' + esc(stock) + '</span>' : '') +
        /* ✎ / ⏸ / ✕ 三个字形看不清，改中文文字按钮，与习惯页同一套 */
        '<div class="med-row-ops row-acts">' +
          '<button type="button" class="row-act" data-act="med-edit" data-id="' + esc(med.id) + '" title="编辑这个药">编辑</button>' +
          '<button type="button" class="row-act" data-act="med-toggle" data-id="' + esc(med.id) + '" title="' +
            (med.status === 'active' ? '暂停：暂时不出现在今日页' : '恢复：重新出现在今日页') + '">' +
            (med.status === 'active' ? '暂停' : '恢复') + '</button>' +
          '<button type="button" class="row-act danger" data-act="med-del" data-id="' + esc(med.id) + '" title="永久删除">删除</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function viewMeds() {
    const list = LB.alive.meds();
    const buckets = { active: [], future: [], paused: [], stopped: [] };
    list.forEach(m => { buckets[medPhaseOf(m)].push(m); });
    Object.keys(buckets).forEach(k => buckets[k].sort(medSortFn));

    const sched = medScheduledFor(todayStr());
    const taken = medTakenCount(todayStr());
    const prnCount = list.filter(m => m.status === 'active' && isPrn(m)).length;
    let sub = '记录医生给你的用药方案，按时服完。';
    if (sched.length) sub = '今天 ' + taken + ' / ' + sched.length + ' 次已记录' + (prnCount ? ' · 另有 ' + prnCount + ' 种按需药' : '');
    else if (prnCount) sub = '今天没有定时用药，有 ' + prnCount + ' 种按需药';
    else if (list.length) sub = '今天没有需要服的药';

    /* 「进行中」组内再按疗程切三段：长期 / 短期 / 按需。
       只有一个疗程时不加小标题，免得少量药品被切得太碎。 */
    const COURSE_PARTS = [
      { key: 'long',  label: '长期' },
      { key: 'short', label: '短期' },
      { key: 'prn',   label: '按需' }
    ];
    const courseOf = m => (isPrn(m) ? 'prn' : (m.courseType === 'short' ? 'short' : 'long'));
    const activeBoardHtml = arr => {
      const byCourse = { long: [], short: [], prn: [] };
      arr.forEach(m => byCourse[courseOf(m)].push(m));
      const used = COURSE_PARTS.filter(p => byCourse[p.key].length);
      if (used.length < 2) return '<div class="med-board">' + arr.map(medRowHtml).join('') + '</div>';
      return used.map(p =>
        '<div class="med-sub-head">' + p.label + '<i>' + byCourse[p.key].length + ' 种</i></div>' +
        '<div class="med-board">' + byCourse[p.key].map(medRowHtml).join('') + '</div>'
      ).join('');
    };

    const groups = MED_PHASES.map(ph => {
      const arr = buckets[ph.key];
      if (!arr.length) return '';
      return '<section class="med-group">' +
        '<div class="med-group-head"><h3>' + ph.label + '</h3><i>' + arr.length + ' 种</i>' +
          (ph.hint ? '<span class="med-group-hint">' + ph.hint + '</span>' : '') + '</div>' +
        (ph.key === 'active'
          ? activeBoardHtml(arr)
          : '<div class="med-board">' + arr.map(medRowHtml).join('') + '</div>') +
      '</section>';
    }).join('');

    const stockWarn = buckets.active.filter(m => {
      const d = medStockDays(m);
      return d !== null && d <= 7;
    }).length;
    const todayPct = sched.length ? Math.min(100, Math.round(taken / sched.length * 100)) : 0;
    const statsHtml = '<div class="med-stats">' +
      '<div class="ms-card"><small>药品总数</small><b>' + list.length + '<i>种</i></b></div>' +
      '<div class="ms-card"><small>进行中</small><b>' + buckets.active.length + '<i>种</i></b>' +
        (buckets.future.length ? '<span class="ms-sub">另有 ' + buckets.future.length + ' 种未开始</span>' : '') + '</div>' +
      '<div class="ms-card"><small>已暂停</small><b>' + buckets.paused.length + '<i>种</i></b></div>' +
      '<div class="ms-card"><small>已停用</small><b>' + buckets.stopped.length + '<i>种</i></b></div>' +
      '<div class="ms-card"><small>今日服药</small><b>' + taken + ' / ' + sched.length + '</b>' +
        '<span class="ms-bar"><i style="width:' + todayPct + '%"></i></span></div>' +
      '<div class="ms-card' + (stockWarn ? ' warn' : '') + '"><small>库存告急</small><b>' + stockWarn + '<i>种</i></b>' +
        '<span class="ms-sub">' + (stockWarn ? '7 天内会吃完' : '都在 7 天以上') + '</span></div>' +
      '</div>';

    return '' +
      '<div class="page-head"><div><h2>用药</h2><p>' + esc(sub) + '</p></div>' +
        '<div class="page-acts">' +
          '<button class="btn" data-act="stock-check">盘点库存</button>' +
          '<button class="btn new" data-act="med-new">＋ 添加用药</button>' +
        '</div></div>' +
      (list.length
        ? statsHtml + groups + '<p class="hint">点时间胶囊记录服药，再点一次撤销。进行中的药会出现在今日页的用药卡里。</p>'
        : '<div class="panel"><div class="empty-box">还没有用药记录。点右上角「添加用药」，添加后会在今日页出现「用药」卡。</div></div>' +
          '<p class="hint">只记录医生给你的方案；应用不提供剂量建议。支持长期、短期疗程和按需用药。</p>');
  }

  /* ============ 用药 · 依从率 ============ */

  function medAdherenceDay(d) {
    let sched = 0, taken = 0;
    LB.alive.meds().forEach(med => {
      if (isPrn(med)) return;
      const slots = medDoseSlots(med);
      if (!slots.length) return;
      if (!medActiveOn(med, d)) return;          /* 当天没排期的药不算分母 */
      slots.forEach(slot => {
        sched++;
        if (doseAt(d, med.id, slot)) taken++;
      });
    });
    return { sched, taken, pct: sched ? Math.round(taken / sched * 100) : null };
  }

  function medAdherenceRange(days) {
    let sched = 0, taken = 0;
    days.forEach(d => {
      const r = medAdherenceDay(d);
      sched += r.sched;
      taken += r.taken;
    });
    return { sched, taken, pct: sched ? Math.round(taken / sched * 100) : null };
  }

  function medAdherenceMoM() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const passed = now.getDate();
    const thisDays = [];
    for (let i = passed - 1; i >= 0; i--) thisDays.push(fmt(addDays(now, -i)));
    const prevLen = new Date(y, m, 0).getDate();
    const prevDays = [];
    for (let i = 1; i <= Math.min(passed, prevLen); i++) {
      prevDays.push(fmt(new Date(y, m - 1, i)));
    }
    const a = medAdherenceRange(thisDays);
    const b = medAdherenceRange(prevDays);
    return { thisPct: a.pct, prevPct: b.pct, days: passed };
  }

  function medTrendBody(range, rangeDays) {
    const cur = medAdherenceRange(rangeDays);
    const mom = medAdherenceMoM();

    let delta;
    if (cur.pct === null) {
      delta = '<span class="adh-note">这 ' + range + ' 天没有用药排期</span>';
    } else if (mom.prevPct === null) {
      delta = '<span class="adh-note">上月同期没有用药排期，无从比较</span>';
    } else {
      const diff = mom.thisPct - mom.prevPct;
      /* 头部只放结论。两个百分比的完整口径挪到下方说明里——
         全塞进头部后手机上会撑成三行，第一屏就看不见图了。 */
      const momTxt = '（' + mom.thisPct + '% / ' + mom.prevPct + '%）';
      delta = diff === 0
        ? '<span class="adh-delta">与上月同期持平' + momTxt + '</span>'
        : '<span class="adh-delta">' + (diff > 0 ? '↑ 比上月同期多 ' : '↓ 比上月同期少 ')
          + Math.abs(diff) + ' 个点' + momTxt + '</span>';
    }

    const labelStep = Math.max(1, Math.ceil(rangeDays.length / 10));
    const cols = rangeDays.map((ds, bi) => {
      const r = medAdherenceDay(ds);
      const has = r.sched > 0;
      const showLabel = (rangeDays.length - 1 - bi) % labelStep === 0;
      const label = showLabel ? String(parseD(ds).getDate()) : '';
      const h = has ? Math.max(4, r.pct) : 0;
      const cls = !has ? 'zero' : (r.pct >= 80 ? '' : 'low');
      return '<div class="bar-col' + (ds === todayStr() ? ' is-today' : '') + '" title="' + ds +
          (has ? ' 已服 ' + r.taken + '/' + r.sched + ' 次（' + r.pct + '%）' : ' 当天没有用药排期') + '">' +
        '<div class="bar-wrap"><i class="' + cls + '"' + (has ? ' style="height:' + h + '%"' : '') + '></i></div>' +
        '<span>' + label + '</span>' +
      '</div>';
    }).join('');

    return '<div>' +
      '<div class="adh-head">' +
        '<b class="adh-big">' + (cur.pct === null ? '—' : cur.pct + '<i>%</i>') + '</b>' +
        delta +
      '</div>' +
      '<div class="chart" style="gap:' + (range > 30 ? '1px' : (range > 14 ? '3px' : '8px')) + '">' + cols + '</div>' +
      '<p class="hint">每天一根柱，高度 = 当天已服次数 ÷ 应服次数（只算当天有排期的药）。' +
      '空柱表示那天没药；红框表示低于 80%。' +
      (cur.sched ? '这 ' + range + ' 天共应服 ' + cur.sched + ' 次，已服 ' + cur.taken + ' 次。' : '') +
      (mom.prevPct === null || cur.pct === null ? ''
        : '括号里的环比是<b>本月已过 ' + mom.days + ' 天</b>对上月同期：本月 ' +
          mom.thisPct + '%，上月同期 ' + mom.prevPct + '%。') +
      '</p>' +
    '</div>';
  }

  /* ============ 用药 · 排序与库存盘点 ============ */

  function medPhaseOf(med) {
    const t = todayStr();
    if (med.status === 'paused') return 'paused';
    if (med.status === 'stopped' || med.status === 'done') return 'stopped';
    if (!isPrn(med) && med.startDate && med.startDate > t) return 'future';
    if (!isPrn(med) && med.courseType === 'short' && med.endDate && med.endDate < t) return 'stopped';
    return 'active';
  }

  function medMealRank(m) {
    const k = (m && m.mealTiming) || '';
    return MED_MEAL_RANK[k] === undefined ? 4 : MED_MEAL_RANK[k];
  }

  function medSortFn(a, b) {
    const d = medMealRank(a) - medMealRank(b);
    if (d) return d;
    const ta = medDoseSlots(a)[0] || '\uffff';
    const tb = medDoseSlots(b)[0] || '\uffff';
    if (ta !== tb) return ta < tb ? -1 : 1;
    return String(a.name || '').localeCompare(String(b.name || ''), 'zh');
  }

  function medShortName(name) {
    let s = String(name || '').trim();
    const trimmed = s.replace(MED_FORM_TAIL, '');
    if (trimmed.length >= 2) s = trimmed;
    return s.length > 8 ? s.slice(0, 8) + '…' : s;
  }

  function openStockCheck() {
    const list = LB.alive.meds().filter(m => m.status === 'active' && medStockBase(m) !== null);
    if (!list.length) {
      notify('warn', '还没有可以盘点的药（需要有库存基线）');
      return;
    }
    const rows = list.map(m => {
      const remain = medStockRemain(m);
      const unit = m.doseUnit || m.form || '片';
      const since = medStockBaseLabel(m);
      const flag = m.stockReview ? '<span class="stock-flag"> · 待核对</span>' : '';
      return '<label class="stock-row">' +
        '<span class="stock-main">' +
          '<span class="stock-name">' + esc(m.name || '用药') + '</span>' +
          '<span class="stock-now">算出剩 ' + remain + ' ' + esc(unit) + flag +
            (since ? '<i> · ' + esc(since) + '</i>' : '') + '</span>' +
        '</span>' +
        '<input class="stock-input" type="number" min="0" step="0.5" inputmode="decimal" ' +
          'data-stock-for="' + esc(m.id) + '" placeholder="' + remain + '">' +
      '</label>';
    }).join('');
    openModal(
      '<div class="modal-card" data-keep-open="1">' +
        '<h3>盘点库存</h3>' +
        '<p class="muted-sm" style="margin:0 0 6px">把手里<b>实际还剩多少</b>填进来。' +
        '系统会以此为新的基线，之后的余量从这一刻重新推算。留空的不动。</p>' +
        '<div class="stock-list">' + rows + '</div>' +
        '<p class="stock-hint">为什么要定期盘一次：余量是按服药记录推算的，' +
        '如果你有几天没记录、或者多买了一盒，推算值就会慢慢偏离实际。' +
        '盘一次等于校准，比让它一直错下去强。</p>' +
        '<div class="btn-row">' +
          '<button class="btn primary" data-act="stock-check-save">保存盘点</button>' +
          '<button class="btn" data-act="close-modal">取消</button>' +
        '</div>' +
      '</div>'
    );
  }

  function saveStockCheck() {
    const inputs = document.querySelectorAll('[data-stock-for]');
    if (!inputs.length) return;
    const now = new Date().toISOString();
    let n = 0;
    inputs.forEach(el => {
      const raw = String(el.value || '').trim();
      if (raw === '') return;                       /* 留空表示这个药不动 */
      const v = Number(raw);
      if (!isFinite(v) || v < 0) return;
      const med = LB.alive.meds().find(m => m.id === el.dataset.stockFor);
      if (!med) return;
      med.stockBase = Math.round(Math.max(0, v) * 100) / 100;
      med.stockBaseAt = now;
      med.stockReview = false;                      /* 刚盘过，自然不再「待核对」 */
      n++;
    });
    if (!n) {
      notify('warn', '没有填任何数字');
      return;
    }
    closeModal();
    save();
    render();
    notify('ok', '已更新 ' + n + ' 种药的库存');
  }

  /* ============ 用药 · 表单 ============ */

  function medFormModal(med) {
    const isNew = !med;
    const m = med || {
      name: '', purpose: '其他', form: '片', strength: '', doseAmount: 1, doseUnit: '片',
      times: ['08:00'], courseType: 'long', startDate: todayStr(),
      endDate: fmt(addDays(new Date(), 6)), reviewDate: '', status: 'active', stock: '', note: ''
    };
    const purposeOpts = ['其他', '抗生素', '维生素', '中药', '西药', '消炎药']
      .map(p => '<option value="' + p + '"' + ((m.purpose || '其他') === p ? ' selected' : '') + '>' + p + '</option>').join('');
    const medForms = ['片', '粒', '胶囊', '口服液', '袋', '其他'];
    const formOpts = medForms
      .map(f => '<option value="' + f + '"' + ((m.form || '片') === f ? ' selected' : '') + '>' + f + '</option>').join('');
    const unitList = medForms.slice();
    const curUnit = m.doseUnit || '片';
    if (unitList.indexOf(curUnit) < 0) unitList.push(curUnit);
    const unitOpts = unitList
      .map(u => '<option value="' + u + '"' + (curUnit === u ? ' selected' : '') + '>' + u + '</option>').join('');
    const courseOpts = [['long', '长期'], ['short', '短期疗程'], ['prn', '按需']]
      .map(x => '<option value="' + x[0] + '"' + ((m.courseType || 'long') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('');
    const statusOpts = [['active', '进行中'], ['paused', '暂停'], ['stopped', '已停用'], ['done', '已完成']]
      .map(x => '<option value="' + x[0] + '"' + ((m.status || 'active') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('');
    /* 表单里填的是「现在手里有多少」，不是「剩余量」本身；
       余量由基线减记录算出来，这里只是把它显示出来便于核对 */
    const stockRemain = isNew ? null : medStockRemain(m);
    const stockVal = stockRemain === null ? '' : stockRemain;
    const curTimes = Array.isArray(m.times) ? m.times : [];
    const curCount = Math.max(1, Math.min(6, curTimes.length || 1));
    const countOpts = [1, 2, 3, 4, 5, 6]
      .map(n => '<option value="' + n + '"' + (curCount === n ? ' selected' : '') + '>' + n + ' 次</option>').join('');
    const mealOpts = [['', '不限'], ['before', '饭前'], ['after', '饭后'], ['with', '随餐'], ['empty', '空腹']]
      .map(x => '<option value="' + x[0] + '"' + ((m.mealTiming || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('');
    const OFFSET_LIST = [0, 10, 15, 20, 30, 45, 60, 90, 120];
    const rawOff = (m.mealOffset === '' || m.mealOffset === null || m.mealOffset === undefined) ? null : Number(m.mealOffset);
    const isCustomOff = rawOff !== null && isFinite(rawOff) && OFFSET_LIST.indexOf(rawOff) < 0;
    const offsetOpts =
      '<option value=""' + (rawOff === null ? ' selected' : '') + '>未设置</option>' +
      OFFSET_LIST.map(v => '<option value="' + v + '"' + (rawOff === v ? ' selected' : '') + '>' + (v === 0 ? '立即' : v + ' 分钟') + '</option>').join('') +
      '<option value="custom"' + (isCustomOff ? ' selected' : '') + '>自定义…</option>';
    const hasMeal = (m.mealTiming === 'before' || m.mealTiming === 'after');
    /* 短期疗程过了结束日期后，列表会把这条归到「已停用」，但 status 字段没变。
       不在这里说清楚，用户会看到「已停用」却在编辑里显示「进行中」而对不上。 */
    const courseExpired = !isNew && (m.courseType || 'long') === 'short'
      && !!m.endDate && m.endDate < todayStr();

    openModal('' +
      '<form class="modal-card med-form" id="med-form" data-id="' + esc(m.id || '') + '">' +
        '<h3>' + (isNew ? '添加用药' : '编辑用药') + '</h3>' +
        (courseExpired
          ? '<p class="hint hint-warn">这个短期疗程已在 ' + esc(m.endDate) + ' 结束，用药列表里会归到「已停用」。' +
            '如果医生让你继续吃，请把结束日期改到后面；如果确实停了，可以把状态改成「已完成」。</p>'
          : '') +
        '<div class="form-grid med-2a">' +
          gtitleHtml('基础', '') +
          '<div class="grid g4">' +
            '<label class="field"><span>药名</span><input name="name" required maxlength="30" value="' + esc(m.name) + '" placeholder="例如：阿莫西林"></label>' +
            '<label class="field"><span>用途</span><select name="purpose">' + purposeOpts + '</select></label>' +
            '<label class="field"><span>剂型</span><select name="form">' + formOpts + '</select></label>' +
            '<label class="field"><span>规格（可选）</span><input name="strength" maxlength="20" value="' + esc(m.strength || '') + '" placeholder="0.5g / 片"></label>' +
          '</div>' +
          '<div class="grid g4">' +
            '<label class="field"><span>每次剂量</span><div class="dose-pair">' +
              '<input name="doseAmount" type="number" min="0.1" step="0.1" value="' + (Number(m.doseAmount) || 1) + '">' +
              '<select name="doseUnit">' + unitOpts + '</select>' +
            '</div></label>' +
            '<label class="field" data-timing><span>每日用药次数</span><select name="doseTimes">' + countOpts + '</select></label>' +
            '<label class="field" data-timing><span>饭前 / 饭后</span><select name="mealTiming">' + mealOpts + '</select></label>' +
            '<label class="field" data-timing data-off style="display:' + (hasMeal ? '' : 'none') + '"><span>间隔时长</span><select name="mealOffset">' + offsetOpts + '</select></label>' +
          '</div>' +
          '<label class="field" data-timing data-off-custom style="display:' + (hasMeal && isCustomOff ? '' : 'none') + '"><span>自定义间隔（分钟）</span><input type="number" name="mealOffsetCustom" min="0" max="720" step="1" value="' + esc(isCustomOff ? String(rawOff) : '') + '" placeholder="例如 25"></label>' +
          '<div class="field wide" data-timing><span>每次时间</span><div class="time-slots" id="time-slots">' + timeSlotsHtml(curTimes, curCount) + '</div></div>' +
        '<div class="sep"></div>' +
          gtitleHtml('疗程与状态', '日期字段随疗程切换') +
          '<div class="grid g4">' +
            '<label class="field"><span>疗程</span><select name="courseType">' + courseOpts + '</select></label>' +
            '<label class="field"><span>状态</span><select name="status">' + statusOpts + '</select></label>' +
            '<label class="field"><span>开始日期</span><input type="date" name="startDate" value="' + esc(m.startDate || todayStr()) + '"></label>' +
            '<label class="field"><span>当前余量（可选）</span><input type="number" name="stock" min="0" step="0.1" value="' + esc(stockVal) + '" placeholder="现在手里实际剩几片"></label>' +
          '</div>' +
          '<div class="grid g2">' +
            '<label class="field" data-course="short"><span>结束日期</span><input type="date" name="endDate" value="' + esc(m.endDate || fmt(addDays(new Date(), 6))) + '"></label>' +
            '<label class="field" data-course="long"><span>复诊日期（可选）</span><input type="date" name="reviewDate" value="' + esc(m.reviewDate || '') + '"></label>' +
            /* 复诊日期当天会推送一条「今天复诊」（长期疗程），见 schedule.php med 段 */
          '</div>' +
          '<div class="grid g2">' +
            '<label class="field"><span>药品厂商</span><input name="manufacturer" maxlength="30" value="' + esc(m.manufacturer || '') + '" placeholder="例如：辉瑞 / 白云山"></label>' +
            '<label class="field"><span>药品信息备注</span><input name="medInfo" maxlength="60" value="' + esc(m.medInfo || '') + '" placeholder="例如：缓释胶囊 / 需避光 / 不可与牛奶同服"></label>' +
          '</div>' +
        '<div class="sep"></div>' +
        /* 2A 提醒组：长期/短期接入（总开关+渠道+备注，时间复用每次槽位）；按需不接入（联动静默） */
          gtitleHtml('提醒', '长期/短期接入 · 按需不接入') +
          '<div data-med-notify>' +
            switchRowHtml(m.notify !== false, '总开关 · 关掉后此药不产生任何推送') +
            '<div class="cols2">' +
              '<div class="field"><span>通知备注</span><input name="notifyNote" maxlength="60" value="' + esc(m.notifyNote || '') + '" placeholder="例如：饭后半小时服用"></div>' +
              '<div class="field"><span>通知渠道</span>' +
                '<div class="chan-row" id="notifyExtra">' +
                  [['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],
                   ['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']].map(function (c) {
                    const cur = (m.notifyPlan && Array.isArray(m.notifyPlan.channels)) ? m.notifyPlan.channels : [];
                    return '<label><input type="checkbox" data-channel="' + c[0] + '"' +
                      (cur.length ? (cur.indexOf(c[0]) >= 0 ? ' checked' : '')
                                  : (c[0] === 'wecom' || c[0] === 'browser' ? ' checked' : '')) + '> ' + c[1] + '</label>';
                  }).join('') +
                '</div>' +
                '<div class="hint">提醒时间＝上方「每次时间」槽位，到点各推一条；已记录的槽位当天不重复推。渠道与路由的 med 板块开关取交集。</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div data-med-prn-hint class="prtc" style="display:' + ((m.courseType || 'long') === 'prn' ? '' : 'none') + '">' +
            '<span class="ic">ℹ️</span><span><b>按需用药不接入通知系统</b>' +
            '<small>没有固定服药时间，无法定点推送；需要提醒请改用长期或短期疗程。</small></span></div>' +
        '</div>' +
        '<p class="hint">「当前余量」填你现在手里实际有多少（可数一遍）。之后每记录一次服药会自动往下扣，' +
          (stockRemain === null ? '所以这个数越准，剩余天数越可信。' : '上次登记：' + esc(medStockBaseLabel(m) || '—') + '。改这个数字等于重新登记一次基线。') +
          '留空则不跟踪库存。</p>' +
        '<p class="hint">只记录医生给你的方案；应用不提供剂量建议。剂量单位默认与剂型一致，可单独调整；选择「按需」时无需填次数与时间。</p>' +
        '<div class="modal-actions"><span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">保存</button>' +
        '</div>' +
      '</form>');
  }

  function bindMedForm() {
    const form = $('#med-form');
    if (!form) return;
    const course = form.querySelector('[name="courseType"]');
    const countSel = form.querySelector('[name="doseTimes"]');
    const slots = form.querySelector('#time-slots');
    const formSel = form.querySelector('[name="form"]');
    const unitSel = form.querySelector('[name="doseUnit"]');
    if (!course) return;
    const syncUnit = () => {
      if (!formSel || !unitSel) return;
      const v = formSel.value;
      if (Array.prototype.some.call(unitSel.options, o => o.value === v)) unitSel.value = v;
    };
    const readSlots = () => {
      if (!slots) return [];
      return Array.prototype.map.call(slots.querySelectorAll('input'), el => el.value);
    };
    const renderSlots = (n, keep) => {
      if (!slots) return;
      slots.innerHTML = timeSlotsHtml(keep ? readSlots() : [], n);
    };
    const mealSel = form.querySelector('[name="mealTiming"]');
    const offSel = form.querySelector('[name="mealOffset"]');
    const syncTiming = () => {
      const prn = course.value === 'prn';
      const hasMeal = !!mealSel && (mealSel.value === 'before' || mealSel.value === 'after');
      const custom = hasMeal && !!offSel && offSel.value === 'custom';
      form.querySelectorAll('[data-timing]').forEach(el => {
        let show = !prn;
        if (show && el.hasAttribute('data-off')) show = hasMeal;
        if (show && el.hasAttribute('data-off-custom')) show = custom;
        el.style.display = show ? '' : 'none';
      });
      /* 2A：按需疗程 → 提醒组隐藏、说明卡显示（按需不接入通知，陛下定） */
      form.querySelectorAll('[data-med-notify]').forEach(el => {
        el.style.display = prn ? 'none' : '';
      });
      form.querySelectorAll('[data-med-prn-hint]').forEach(el => {
        el.style.display = prn ? '' : 'none';
      });
    };
    const onMealChange = () => {
      syncTiming();
      const offCustom = form.querySelector('[data-off-custom]');
      if (offCustom && offCustom.style.display !== 'none' && offSel && offSel.value === 'custom') {
        const inp = offCustom.querySelector('input');
        if (inp && !inp.value) inp.focus();
      }
    };
    if (mealSel) mealSel.addEventListener('change', onMealChange);
    if (offSel) offSel.addEventListener('change', onMealChange);
    const sync = () => {
      const c = course.value;
      form.querySelectorAll('[data-course]').forEach(el => {
        el.style.display = el.dataset.course === c ? '' : 'none';
      });
      syncTiming();
    };
    course.addEventListener('change', sync);
    if (countSel) countSel.addEventListener('change', () => renderSlots(Number(countSel.value) || 1, true));
    if (formSel) formSel.addEventListener('change', syncUnit);
    syncUnit();
    sync();
  }

  function saveMedForm(form) {
    const id = form.dataset.id || '';
    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const name = get('name');
    if (!name) return;
    const courseType = get('courseType') === 'short' ? 'short' : get('courseType') === 'prn' ? 'prn' : 'long';
    let times = [];
    if (courseType !== 'prn') {
      const slotEls = form.querySelectorAll('#time-slots input');
      if (!slotEls.length) {
        alert('请设置每日用药次数');
        return;
      }
      const seen = {};
      for (let i = 0; i < slotEls.length; i++) {
        const v = (slotEls[i].value || '').trim();
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) {
          alert('请把第 ' + (i + 1) + ' 次的时间填完整');
          return;
        }
        seen[v] = true;
      }
      times = Object.keys(seen).sort();
      if (!times.length) {
        alert('请至少设置一个服药时间');
        return;
      }
    }
    const startDate = get('startDate') || todayStr();
    const endDate = courseType === 'short' ? get('endDate') : '';
    if (courseType === 'short') {
      if (!endDate) {
        alert('短期疗程请填写结束日期');
        return;
      }
      if (endDate < startDate) {
        alert('结束日期不能早于开始日期');
        return;
      }
    }
    const stockRaw = get('stock');
    const mealTiming = get('mealTiming');
    let mealOffset = '';
    if (mealTiming === 'before' || mealTiming === 'after') {
      const rawOff = get('mealOffset');
      if (rawOff === 'custom') {
        const cv = Number(get('mealOffsetCustom'));
        if (isFinite(cv) && cv >= 0) mealOffset = Math.min(720, Math.round(cv));
      } else if (rawOff !== '') {
        const nv = Number(rawOff);
        if (isFinite(nv) && nv >= 0) mealOffset = Math.min(720, Math.round(nv));
      }
    }
    /* 库存：输入框里是「现在手里有多少」。
       - 留空 → 不跟踪
       - 数字和当前余量相同 → 什么都没变，保留原基线（否则历史扣减会被“洗掉”）
       - 数字不同 → 视为一次重新登记，把此刻设为新基线 */
    const existingMed = id ? medById(id) : null;
    const shownRemain = existingMed ? medStockRemain(existingMed) : null;
    const inputStock = stockRaw === '' ? null : Math.max(0, Number(stockRaw) || 0);
    let stockBase = '';
    let stockBaseAt = '';
    if (inputStock !== null) {
      if (existingMed && shownRemain !== null && Math.abs(inputStock - shownRemain) < 0.001) {
        stockBase = existingMed.stockBase;
        stockBaseAt = existingMed.stockBaseAt;
      } else {
        stockBase = inputStock;
        stockBaseAt = new Date().toISOString();
      }
    }

    const payload = {
      name: name,
      purpose: get('purpose') || '其他',
      form: get('form') || '片',
      strength: get('strength'),
      doseAmount: Math.max(0.01, Number(get('doseAmount')) || 1),
      doseUnit: get('doseUnit') || '片',
      times: times,
      mealTiming: mealTiming,
      mealOffset: mealOffset,
      courseType: courseType,
      startDate: startDate,
      endDate: endDate,
      reviewDate: courseType === 'long' ? get('reviewDate') : '',
      status: get('status') || 'active',
      notify: (function () {
        const sw = document.querySelector('#med-form [data-role="notify-switch"]');
        return sw ? sw.classList.contains('on') : true;
      })(),
      notifyNote: get('notifyNote'),
      /* v261：空勾也写进去——空数组 = 「此条一个渠道都不走」（陛下定） */
      notifyPlan: (function () {
        const f = document.getElementById('med-form');
        const cs = f ? [...f.querySelectorAll('[data-channel]')].filter(c => c.checked).map(c => c.dataset.channel) : [];
        return { channels: cs };
      })(),
      stockBase: stockBase,
      stockBaseAt: stockBaseAt,
      stockReview: false,
      updatedAt: Date.now(),
      manufacturer: get('manufacturer'),
      medInfo: get('medInfo'),
      note: id ? ((medById(id) || {}).note || '') : ''
    };
    if (id) {
      const m = medById(id);
      if (m) Object.assign(m, payload);
    } else {
      payload.id = 'med_' + uid();
      payload.createdAt = new Date().toISOString();
      if (!Array.isArray(LB.state.meds)) LB.state.meds = [];
      LB.state.meds.push(payload);
    }
    save();
    closeModal();
    render();
    notify('ok', id ? '用药已更新' : '用药已添加');
  }

  function timeSlotsHtml(times, n) {
    const k = Math.max(1, Math.min(6, Number(n) || 1));
    const def = defaultSlots(k);
    const cur = Array.isArray(times) ? times : [];
    const used = {};
    const vals = [];
    for (let i = 0; i < k; i++) {
      let v = cur[i] || '';
      if (!v || used[v]) {
        // 补一个还没用过的默认时间，避免新增槽位与已有时间重复
        v = def.filter(x => !used[x])[0] || def[i] || '08:00';
      }
      used[v] = true;
      vals.push(v);
    }
    return vals.map((v, i) => '<input type="time" name="slot' + i + '" value="' + esc(v) + '">').join('');
  }

  function refreshMedSheet() {
    const sheet = $('#med-sheet');
    if (!sheet) return;
    /* 弹窗自身就是滚动容器，重建后要还原滚动位置，否则连点几个时段会一直跳回顶部 */
    const y = sheet.scrollTop;
    openModal(medSheetHtml(V.selectedDate));
    const after = $('#med-sheet');
    if (after) after.scrollTop = y;
  }

  /* ============ 体重 · 视图与图表 ============ */

  function viewWeight() {
    const list = weightRecords();
    const latest = list.length ? list[list.length - 1] : null;
    const previous = list.length > 1 ? list[list.length - 2] : null;
    const first = list.length ? list[0] : null;
    const profile = normalizeBodyProfile(LB.state.bodyProfile);
    const hasProfile = profile.age > 0 && profile.height > 0;
    const info = latest ? bmiCategory(latest.bmi) : bmiCategory(0);
    const diff = latest && previous ? Math.round((latest.weight - previous.weight) * 10) / 10 : null;
    const total = latest && first && list.length > 1 ? Math.round((latest.weight - first.weight) * 10) / 10 : null;
    const deltaText = v => v === null ? '首次记录' : (v === 0 ? '持平' : (v > 0 ? '↑ ' : '↓ ') + Math.abs(v) + ' kg');

    const profileHtml = '<section class="panel profile-card">' +
      '<div class="panel-head"><h3>身体档案</h3>' +
        '<button type="button" class="btn sm" data-act="profile-edit">' + (hasProfile ? '编辑档案' : '建立档案') + '</button></div>' +
      (hasProfile
        ? '<div class="profile-grid"><div><small>年龄</small><b>' + esc(profile.age) + ' <i>岁</i></b></div>' +
          '<div><small>身高</small><b>' + esc(profile.height) + ' <i>cm</i></b></div>' +
          '<div><small>' + (profile.goalWeight > 0 ? '目标体重' : 'BMI 参考') + '</small><b>' +
            (profile.goalWeight > 0
              ? esc(profile.goalWeight) + ' <i>kg</i>'
              : '18.5–23.9') + '</b></div>' +
          (profile.goalWeight > 0 && latest
            ? '<div><small>距目标</small><b>' + (Math.round((latest.weight - profile.goalWeight) * 10) / 10 > 0 ? '还差 ' : '已低于目标 ') +
                Math.abs(Math.round((latest.weight - profile.goalWeight) * 10) / 10) + ' <i>kg</i></b></div>'
            : '') +
          '</div>' +
          '<p class="hint">年龄和身高只需维护一次；之后记录体重只填日期和体重。' +
            (profile.goalWeight > 0 ? '目标体重可随时在档案里改或清空，清空后折线图不再画目标线。' : '') + '</p>'
        : '<div class="empty-box">还没有身体档案。先补全年龄和身高，之后记录体重只需要填体重。</div>') +
    '</section>';

    const rows = list.slice().reverse().map(w => {
      const wi = bmiCategory(w.bmi);
      return '<div class="weight-row">' +
        '<span class="weight-day">' + esc(w.date.slice(5).replace('-', '/')) + '</span>' +
        '<b class="weight-value">' + esc(w.weight) + ' <i>kg</i></b>' +
        '<span class="bmi-pill ' + wi.tone + '">BMI ' + esc(w.bmi) + ' · ' + esc(wi.label) + '</span>' +
        '<small>' + esc(w.age) + ' 岁 · ' + esc(w.height) + ' cm' +
          (Number(w.fat) > 0 ? ' · 体脂 ' + esc(w.fat) + '%' : '') + '</small>' +
        '<span class="weight-row-actions">' +
          '<button type="button" class="mini-btn" data-act="weight-edit" data-id="' + esc(w.id) + '">编辑</button>' +
          '<button type="button" class="mini-btn ghost" data-act="weight-del" data-id="' + esc(w.id) + '">删除</button>' +
        '</span>' +
      '</div>';
    }).join('');

    const empty = '<div class="panel"><div class="empty-box">还没有体重记录。记下第一次，之后就能看到体重和 BMI 趋势。</div>' +
      '<div class="btn-row" style="justify-content:center"><button class="btn new" data-act="weight-new">记录第一次</button></div></div>';

    const chartList = weightInRange(list, V.weightRange);
    const hero = latest ? '<section class="weight-hero panel">' +
      '<div class="weight-main">' +
        '<small>最新体重</small>' +
        '<div class="weight-big">' + esc(latest.weight) + '<i>kg</i></div>' +
        '<div class="weight-date">' + esc(latest.date) + ' · ' + esc(latest.age) + ' 岁 · ' + esc(latest.height) + ' cm</div>' +
      '</div>' +
      '<div class="weight-bmi ' + info.tone + '">' +
        '<b>' + esc(latest.bmi) + '</b>' +
        '<span>BMI · ' + esc(info.label) + '</span>' +
        '<small>' + (latest.age < 18 ? '未成年 BMI 仅参考' : esc(info.note)) + '</small>' +
      '</div>' +
      '<div class="weight-metrics">' +
        '<div><small>较上次</small><b>' + deltaText(diff) + '</b></div>' +
        '<div><small>累计变化</small><b>' + deltaText(total) + '</b></div>' +
        '<div><small>记录</small><b>' + list.length + ' 次</b></div>' +
      '</div>' +
    '</section>' : '';

    return '' +
      '<div class="page-head"><div><h2>体重</h2><p>维护身体档案，记录体重，自动计算 BMI。</p></div>' +
        '<button class="btn new" data-act="weight-new">＋ 记录体重</button></div>' +
      profileHtml +
      (latest ? hero : empty) +
      '<div class="weight-charts">' +
        '<section class="panel">' +
          '<div class="panel-head"><h3>历史体重折线图</h3>' + weightRangeSwitchHtml() + '</div>' +
          weightLineChart(chartList, profile) +
          '<p class="cal-hint">' + weightBandText(profile) + '</p>' +
        '</section>' +
        '<div class="weight-side">' +
          '<section class="panel">' +
            '<div class="panel-head"><h3>统计</h3><span class="muted-sm">' + (V.weightRange ? '近 ' + V.weightRange + ' 天' : '全部记录') + '</span></div>' +
            weightSummaryHtml(chartList) +
          '</section>' +
          weightFatPanel(chartList) +
        '</div>' +
      '</div>' +
      (latest ? '<div class="panel"><h3>记录明细</h3><div class="weight-list">' + rows + '</div></div>' : '');
  }

  function weightRangeSwitchHtml() {
    return '<div class="range-switch">' + [[7, '近 7 天'], [30, '近 30 天'], [90, '近 90 天'], [0, '全部']].map(p =>
      '<button type="button" class="' + (V.weightRange === p[0] ? 'active' : '') + '" data-act="set-weight-range" data-range="' + p[0] + '">' + p[1] + '</button>'
    ).join('') + '</div>';
  }

  function weightLineChart(list, profile, opts) {
    if (!list || !list.length) {
      return '<div class="ww-empty">这个区间还没有体重记录<br>记一笔之后，这里会画出曲线</div>';
    }
    /* v158：默认 H 从 340 降到 250 —— 体重页左栏宽屏下 600×340 会被等比放大到近 500px 高，
       一张趋势图占掉一屏。统计页显式传 {w:1200,h:280}，不受这里影响。 */
    const W = (opts && opts.w) || 600, H = (opts && opts.h) || 250, L = 38, R = 14, T = 16, B = 26;
    const pw = W - L - R, ph = H - T - B;
    const pts = list.map(w => ({ date: w.date, v: Number(w.weight), bmi: w.bmi })).filter(p => isFinite(p.v));
    if (!pts.length) return '<div class="ww-empty">这个区间还没有体重记录</div>';

    let lo = pts[0].v, hi = pts[0].v;
    pts.forEach(p => { if (p.v < lo) lo = p.v; if (p.v > hi) hi = p.v; });

    const height = Number(profile && profile.height) || 0;
    let bandLo = null, bandHi = null;
    if (height > 0) {
      const m2 = (height / 100) * (height / 100);
      bandLo = Math.round(18.5 * m2 * 10) / 10;
      bandHi = Math.round(23.9 * m2 * 10) / 10;
    }
    const pad = Math.max(0.6, (hi - lo) * 0.16);
    lo -= pad; hi += pad;
    /* 目标体重：纳入值域，保证虚线一定可见（否则目标在区间外时画不出来） */
    const goal = Number(profile && profile.goalWeight) || 0;
    if (goal > 0) {
      if (goal < lo) lo = goal - pad * 0.4;
      if (goal > hi) hi = goal + pad * 0.4;
    }
    const span = Math.max(0.5, hi - lo);
    const yy = v => T + (hi - v) / span * ph;
    const xx = i => pts.length === 1 ? L + pw / 2 : L + (i / (pts.length - 1)) * pw;

    let g = '';
    /* 图从 200 加高到 340 之后三条线太稀，改四等分 */
    [0, 1 / 3, 2 / 3, 1].forEach(t => {
      const v = hi - span * t;
      const y = T + ph * t;
      g += '<line class="ww-grid" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '"/>';
      g += '<text class="ww-lbl" x="' + (L - 6) + '" y="' + (y + 3.4).toFixed(1) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    });

    if (bandLo !== null) {
      const clampY = v => Math.max(T, Math.min(T + ph, v));
      const yTop = clampY(yy(bandHi)), yBot = clampY(yy(bandLo));
      if (yBot - yTop > 0.5) {
        g += '<rect class="ww-band" x="' + L + '" y="' + yTop.toFixed(1) + '" width="' + pw + '" height="' + (yBot - yTop).toFixed(1) + '"/>';
        if (yy(bandHi) >= T && yy(bandHi) <= T + ph) {
          g += '<line class="ww-band-line" x1="' + L + '" y1="' + yTop.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yTop.toFixed(1) + '"/>';
        }
        if (yy(bandLo) >= T && yy(bandLo) <= T + ph) {
          g += '<line class="ww-band-line" x1="' + L + '" y1="' + yBot.toFixed(1) + '" x2="' + (W - R) + '" y2="' + yBot.toFixed(1) + '"/>';
        }
      }
    }

    /* 目标体重虚线 + 右侧标签 */
    if (goal > 0) {
      const gy = Math.max(T, Math.min(T + ph, yy(goal)));
      g += '<line class="ww-goal" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '">' +
        '<title>目标 ' + goal.toFixed(1) + ' kg</title></line>' +
        '<text class="ww-goal-lbl" x="' + (W - R) + '" y="' + (gy - 4).toFixed(1) + '" text-anchor="end">目标 ' + goal.toFixed(1) + '</text>';
    }

    const d = pts.map((p, i) => (i ? 'L' : 'M') + xx(i).toFixed(1) + ',' + yy(p.v).toFixed(1)).join(' ');    g += '<path class="ww-line" d="' + d + '"/>';
    pts.forEach((p, i) => {
      const last = i === pts.length - 1;
      g += '<circle class="ww-dot' + (last ? ' last' : '') + '" cx="' + xx(i).toFixed(1) + '" cy="' + yy(p.v).toFixed(1) + '" r="' + (last ? 3.6 : 2.6) + '">' +
        '<title>' + p.date + ' · ' + p.v + ' kg</title></circle>';
    });

    const idx = pts.length === 1 ? [0] : [0, Math.floor((pts.length - 1) / 2), pts.length - 1];
    const used = [];
    idx.forEach(i => {
      const cx = Math.round(xx(i));
      if (used.indexOf(cx) >= 0) return;
      used.push(cx);
      g += '<text class="ww-lbl" x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle">' +
        (pts[i].date.slice(5).replace('-', '/')) + '</text>';
    });

    return '<svg class="ww-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="历史体重折线图">' + g + '</svg>';
  }

  function weightBandText(profile) {
    const h = Number(profile && profile.height) || 0;
    if (!h) return 'BMI = 体重(kg) ÷ 身高(m)²；成人参考范围 18.5–23.9，未成年人仅参考。';
    const m2 = (h / 100) * (h / 100);
    const lo = Math.round(18.5 * m2 * 10) / 10;
    const hi = Math.round(23.9 * m2 * 10) / 10;
    return '虚线区间是健康体重 ' + lo + '–' + hi + ' kg（BMI 18.5–23.9，按 ' + h + ' cm 换算）；未成年人仅参考。';
  }

  function weightSummaryHtml(list) {
    if (!list || !list.length) return '<div class="ww-empty">还没有数据</div>';
    const first = list[0], last = list[list.length - 1];
    let hi = Number(first.weight), lo = Number(first.weight), sum = 0;
    list.forEach(w => {
      const v = Number(w.weight);
      if (v > hi) hi = v;
      if (v < lo) lo = v;
      sum += v;
    });
    const avg = Math.round(sum / list.length * 10) / 10;
    const delta = Math.round((Number(last.weight) - Number(first.weight)) * 10) / 10;
    const deltaText = delta === 0 ? '持平' : (delta > 0 ? '↑ +' : '↓ ') + Math.abs(delta) + ' kg';
    const info = bmiCategory(last.bmi);
    const row = (label, value, unit) =>
      '<div class="wsum-row"><small>' + label + '</small><b>' + value + (unit ? '<i>' + unit + '</i>' : '') + '</b></div>';
    return '<div class="wsum-grid">' + row('起始 → 当前', first.weight + ' → ' + last.weight, ' kg') +
      row('区间变化', deltaText, '') +
      row('最高 / 最低', hi + ' / ' + lo, ' kg') +
      row('平均', avg, ' kg') +
      row('记录', list.length, ' 次') +
      row('当前 BMI', last.bmi + ' ' + info.label, '') +
      '</div>';
  }

  function weightFatPanel(list) {
    const pts = (list || []).filter(w => Number(w.fat) > 0);
    if (!pts.length) {
      return '<section class="panel weight-fat">' +
        '<div class="panel-head"><h3>体脂率</h3></div>' +
        '<div class="ww-empty">还没有体脂数据。<br>记录体重时顺手填一下，这里就会出现趋势。</div>' +
        '<p class="hint">只记录趋势，不给参考范围。</p>' +
      '</section>';
    }
    const last = pts[pts.length - 1];
    const prev = pts.length > 1 ? pts[pts.length - 2] : null;
    const first = pts[0];
    const delta = (a, b) => {
      if (b === null) return '首次记录';
      const v = Math.round((Number(a) - Number(b)) * 10) / 10;
      if (v === 0) return '持平';
      return (v > 0 ? '↑ ' : '↓ ') + Math.abs(v).toFixed(1) + '%';
    };
    let lo = Number(first.fat), hi = Number(first.fat);
    pts.forEach(p => {
      const v = Number(p.fat);
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    });
    return '<section class="panel weight-fat">' +
      '<div class="panel-head"><h3>体脂率</h3><span class="muted-sm">' + pts.length + ' 次有记录</span></div>' +
      '<div class="wfat-main"><b>' + esc(last.fat) + '<i>%</i></b>' +
        '<span>较上次 ' + delta(last.fat, prev ? prev.fat : null) + '</span></div>' +
      weightFatSpark(pts) +
      '<div class="wfat-grid">' +
        '<div><small>区间变化</small><b>' + (pts.length > 1 ? delta(last.fat, first.fat) : '—') + '</b></div>' +
        '<div><small>最低 / 最高</small><b>' + lo + ' / ' + hi + '%</b></div>' +
      '</div>' +
      '<p class="hint">只记录趋势，不给参考范围——不同体脂秤的算法差别很大。</p>' +
    '</section>';
  }

  function weightFatSpark(pts) {
    const W = 240, H = 58, P = 5;
    const vs = pts.map(p => Number(p.fat));
    let lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (hi - lo < 0.8) { lo -= 0.4; hi += 0.4; }
    const n = vs.length;
    const xx = i => n === 1 ? W / 2 : P + i / (n - 1) * (W - 2 * P);
    const yy = v => P + (1 - (v - lo) / (hi - lo)) * (H - 2 * P);
    const line = vs.map((v, i) => (i ? 'L' : 'M') + xx(i).toFixed(1) + ' ' + yy(v).toFixed(1)).join(' ');
    const area = line + ' L' + xx(n - 1).toFixed(1) + ' ' + (H - P) +
      ' L' + xx(0).toFixed(1) + ' ' + (H - P) + ' Z';
    return '<svg class="wfat-spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="体脂率趋势">' +
      '<path class="wfat-area" d="' + area + '"/>' +
      '<path class="wfat-line" d="' + line + '"/>' +
      pts.map((p, i) => '<circle class="wfat-dot" cx="' + xx(i).toFixed(1) + '" cy="' +
        yy(Number(p.fat)).toFixed(1) + '" r="2.2"><title>' + p.date + ' · ' + Number(p.fat) +
        '%</title></circle>').join('') +
    '</svg>';
  }

  function weightStatsPanel(days) {
    const all = !Number(days);
    const recs = weightRecords().filter(w => w.date <= todayStr());
    const count = all ? recs.length : Math.max(1, Number(days) || 30);
    const start = all
      ? (recs.length ? recs[0].date : fmt(addDays(new Date(), -29)))
      : fmt(addDays(new Date(), -(count - 1)));
    const list = recs.filter(w => w.date >= start);
    const chips = '<div class="stab">' + STATS_WEIGHT_RANGES.map(function (r) {
      return '<button type="button" class="' + (V.statsWeightRange === r[0] ? 'on' : '') +
        '" data-act="stats-weight-range" data-v="' + r[0] + '">' + r[1] + '</button>';
    }).join('') + '</div>';
    const rangeText = all ? '全部 ' + count + ' 次记录' : '最近 ' + count + ' 天';
    if (!list.length) {
      return '<div class="panel">' +
        '<div class="shead"><h3>体重与 BMI <span class="muted-sm">（' + rangeText + '）</span></h3>' + chips + '</div>' +
        '<div class="empty-box">' + (all ? '还没有体重记录' : '最近 ' + count + ' 天没有体重记录') +
          '，去「体重」页记录一次。</div></div>';
    }
    const latest = list[list.length - 1];
    const first = list[0];
    const info = bmiCategory(latest.bmi);
    const diff = Math.round((latest.weight - first.weight) * 10) / 10;
    const delta = diff === 0 ? '持平' : (diff > 0 ? '+' : '') + diff + ' kg';
    return '<div class="panel">' +
      '<div class="shead"><h3>体重与 BMI <span class="muted-sm">（' + rangeText + '）</span></h3>' + chips + '</div>' +
      '<div class="weight-stat-row">' +
        '<div><small>最新体重</small><b>' + esc(latest.weight) + ' <i>kg</i></b></div>' +
        '<div><small>BMI</small><b>' + esc(latest.bmi) + ' <i>' + esc(info.label) + '</i></b></div>' +
        '<div><small>较区间首次</small><b>' + delta + '</b></div>' +
      '</div>' +
      weightLineChart(list, normalizeBodyProfile(LB.state.bodyProfile), { w: 1200, h: 280 }) +
      '<p class="cal-hint">' + esc(latest.date) + ' 记录 · ' + esc(latest.age) + ' 岁 · ' + esc(latest.height) + ' cm' +
        (latest.age < 18 ? ' · 未成年 BMI 仅参考' : '') + '</p>' +
    '</div>';
  }

  /* ============ 体重 · 表单 ============ */

  function profileModal(after) {
    const p = normalizeBodyProfile(LB.state.bodyProfile);
    openModal('' +
      '<form class="modal-card" id="body-profile-form" data-after="' + esc(after || '') + '">' +
        '<h3>身体档案</h3>' +
        '<p class="hint" style="margin:0 0 16px">年龄和身高只需要维护一次；之后记录体重只填日期和体重。</p>' +
        '<div class="form-grid">' +
          '<label class="field"><span>年龄</span><input type="number" name="age" required min="1" max="120" step="1" value="' + esc(p.age || '') + '" placeholder="例如：32"></label>' +
          '<label class="field"><span>身高（cm）</span><input type="number" name="height" required min="50" max="250" step="0.1" value="' + esc(p.height || '') + '" placeholder="例如：175"></label>' +
          '<label class="field"><span>目标体重（kg，选填）</span><input type="number" name="goalWeight" min="20" max="300" step="0.1" value="' + esc(p.goalWeight || '') + '" placeholder="例如：65，留空则不画目标线"></label>' +
        '</div>' +
        '<p class="hint">BMI 按成人参考范围 18.5–23.9 显示；未成年人仅参考。</p>' +
        '<div class="form-error"></div>' +
        '<div class="modal-actions"><span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">保存档案</button>' +
        '</div>' +
      '</form>');
  }

  function saveBodyProfileForm(form) {
    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const age = parseInt(get('age'), 10);
    const height = Number(get('height'));
    const error = form.querySelector('.form-error');
    if (!isFinite(age) || age < 1 || age > 120) {
      if (error) error.textContent = '年龄请填 1–120。';
      return;
    }
    if (!isFinite(height) || height < 50 || height > 250) {
      if (error) error.textContent = '身高请填 50–250 cm。';
      return;
    }
    const goalRaw = get('goalWeight');
    const goal = goalRaw === '' ? 0 : Number(goalRaw);
    if (goalRaw !== '' && (!isFinite(goal) || goal < 20 || goal > 300)) {
      if (error) error.textContent = '目标体重请填 20–300 kg，或留空。';
      return;
    }
    LB.state.bodyProfile = {
      age: Math.round(age),
      height: Math.round(height * 10) / 10,
      goalWeight: goal ? Math.round(goal * 10) / 10 : 0
    };
    const after = form.dataset.after || '';
    save();
    closeModal();
    render();
    notify('ok', '身体档案已保存');
    if (after === 'weight') setTimeout(() => weightModal(null), 80);
  }

  function weightModal(rec) {
    const profile = normalizeBodyProfile(LB.state.bodyProfile);
    if ((!profile.age || !profile.height) && !rec) {
      profileModal('weight');
      return;
    }
    if ((!profile.age || !profile.height) && rec) {
      LB.state.bodyProfile = normalizeBodyProfile({ age: rec.age, height: rec.height });
    }
    const nowProfile = normalizeBodyProfile(LB.state.bodyProfile);
    const base = rec || { date: todayStr(), weight: '' };
    const bmi = calcBmi(base.weight, nowProfile.height);
    const info = bmiCategory(bmi);
    openModal('' +
      '<form class="modal-card" id="weight-form" data-id="' + esc(base.id || '') + '">' +
        '<h3>' + (rec ? '编辑体重' : '记录体重') + '</h3>' +
        '<p class="hint" style="margin:0 0 16px">当前档案：' + esc(nowProfile.age) + ' 岁 · ' + esc(nowProfile.height) + ' cm。只需要填日期和体重。</p>' +
        '<div class="form-grid">' +
          '<label class="field"><span>日期</span><input type="date" name="date" required max="' + todayStr() + '" value="' + esc(base.date || todayStr()) + '"></label>' +
          '<label class="field"><span>体重（kg）</span><input type="number" name="weight" required min="1" max="500" step="0.1" value="' + esc(base.weight || '') + '" placeholder="例如：68.5"></label>' +
          '<label class="field wide"><span>体脂率（%，可选）</span><input type="number" name="fat" min="1" max="70" step="0.1" value="' + (Number(base.fat) > 0 ? esc(base.fat) : '') + '" placeholder="有体脂秤就填，没有留空"></label>' +
        '</div>' +
        '<div class="bmi-preview ' + info.tone + '" id="weight-bmi-preview">' + (bmi ? esc(bmi) + ' · ' + esc(info.label) : '—') + '</div>' +
        '<p class="weight-tip">建议早上如厕后空腹称重，数据更准确；体脂率没有就不填，不影响 BMI。</p>' +
        '<p class="hint" id="weight-bmi-note">' + (nowProfile.age < 18 ? '未成年人 BMI 仅参考；成人参考范围 18.5–23.9。' : '成人 BMI 参考：18.5–23.9 正常；未成年人仅参考。') + '</p>' +
        '<div class="form-error"></div>' +
        '<div class="modal-actions">' +
          (rec ? '<button type="button" class="btn danger" data-act="weight-del" data-id="' + esc(rec.id) + '">删除</button>' : '') +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
          '<button type="submit" class="btn primary">保存</button>' +
        '</div>' +
      '</form>');
  }

  function bindWeightForm() {
    const form = $('#weight-form');
    if (!form) return;
    const weight = form.querySelector('[name="weight"]');
    const preview = $('#weight-bmi-preview');
    const note = $('#weight-bmi-note');
    if (!weight || !preview) return;
    const profile = normalizeBodyProfile(LB.state.bodyProfile);
    const sync = () => {
      const bmi = calcBmi(weight.value, profile.height);
      const info = bmiCategory(bmi);
      preview.textContent = bmi ? bmi + ' · ' + info.label : '—';
      preview.className = 'bmi-preview ' + info.tone;
      if (note) {
        note.textContent = profile.age > 0 && profile.age < 18
          ? '未成年人 BMI 仅参考；成人参考范围 18.5–23.9。'
          : '成人 BMI 参考：18.5–23.9 正常；未成年人仅参考。';
      }
    };
    weight.addEventListener('input', sync);
    weight.addEventListener('change', sync);
    sync();
  }

  function saveWeightForm(form) {
    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const error = form.querySelector('.form-error');
    const date = get('date');
    const weight = Number(get('weight'));
    const fatRaw = get('fat');
    const fat = Number(fatRaw);
    const profile = normalizeBodyProfile(LB.state.bodyProfile);
    const fail = msg => { if (error) error.textContent = msg; };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > todayStr()) return fail('请选择今天或之前的日期。');
    if (!profile.age || !profile.height) return fail('请先补充身体档案（年龄和身高）。');
    if (!isFinite(weight) || weight < 1 || weight > 500) return fail('体重请填 1–500 kg。');
    if (fatRaw !== '' && (!isFinite(fat) || fat < 1 || fat > 70)) return fail('体脂率请填 1–70%，没有就留空。');
    const bmi = calcBmi(weight, profile.height);
    const id = form.dataset.id || '';
    const list = Array.isArray(LB.state.weights) ? LB.state.weights : (LB.state.weights = []);
    let rec = id ? list.find(w => w.id === id) : null;
    let isUpdate = !!rec;
    if (!rec) {
      rec = list.find(w => w.date === date);
      isUpdate = !!rec;
    }
    if (!rec) {
      rec = { id: 'w_' + uid(), date: date, createdAt: new Date().toISOString() };
      list.push(rec);
    }
    rec.date = date;
    rec.age = profile.age;
    rec.height = profile.height;
    rec.weight = Math.round(weight * 10) / 10;
    rec.bmi = bmi;
    /* 留空 = 0，表示这次没有量体脂；不要写 null，normalize 里也要能兜住 */
    rec.fat = (fatRaw !== '' && isFinite(fat) && fat >= 1 && fat <= 70) ? Math.round(fat * 10) / 10 : 0;
    /* D-a/B2：体重记录原来全站没有 updatedAt，合并只能「云端为主」；
       新建与编辑共用这段，一次覆盖（老记录补上戳只影响之后的新改动）。 */
    rec.updatedAt = Date.now();
    save();
    closeModal();
    render();
    notify('ok', isUpdate ? '体重已更新' : '体重已记录');
  }

  /* 宿主依赖注入：L0 数据函数 + 共用组件（gtitleHtml/switchRowHtml/notify/openModal/save/render） */
  function init(host) {
    if (!host) throw new Error('LB.ui.health.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.health.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.health.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.health.init：' + k + ' 必须传 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, { get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true });
    }
    bmiCategory = host.bmiCategory;
    calcBmi = host.calcBmi;
    closeModal = host.closeModal;
    cnCount = host.cnCount;
    defaultSlots = host.defaultSlots;
    doseAt = host.doseAt;
    gtitleHtml = host.gtitleHtml;
    isPrn = host.isPrn;
    mealTimingText = host.mealTimingText;
    medActiveOn = host.medActiveOn;
    medById = host.medById;
    medCourseLabelOn = host.medCourseLabelOn;
    medDayText = host.medDayText;
    medDoseSlots = host.medDoseSlots;
    medNextDose = host.medNextDose;
    medScheduledFor = host.medScheduledFor;
    medStockBase = host.medStockBase;
    medStockBaseLabel = host.medStockBaseLabel;
    medStockDays = host.medStockDays;
    medStockLabel = host.medStockLabel;
    medStockRemain = host.medStockRemain;
    medTakenCount = host.medTakenCount;
    normalizeBodyProfile = host.normalizeBodyProfile;
    notify = host.notify;
    openModal = host.openModal;
    prnKeys = host.prnKeys;
    render = host.render;
    save = host.save;
    switchRowHtml = host.switchRowHtml;
    weightInRange = host.weightInRange;
    weightRecords = host.weightRecords;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.health = {
    init: init,
    medCard: medCard,
    medSheetHtml: medSheetHtml,
    medRowHtml: medRowHtml,
    viewMeds: viewMeds,
    medAdherenceDay: medAdherenceDay,
    medAdherenceRange: medAdherenceRange,
    medAdherenceMoM: medAdherenceMoM,
    medTrendBody: medTrendBody,
    medPhaseOf: medPhaseOf,
    medMealRank: medMealRank,
    medSortFn: medSortFn,
    medShortName: medShortName,
    openStockCheck: openStockCheck,
    saveStockCheck: saveStockCheck,
    medFormModal: medFormModal,
    bindMedForm: bindMedForm,
    saveMedForm: saveMedForm,
    timeSlotsHtml: timeSlotsHtml,
    refreshMedSheet: refreshMedSheet,
    viewWeight: viewWeight,
    weightRangeSwitchHtml: weightRangeSwitchHtml,
    weightLineChart: weightLineChart,
    weightBandText: weightBandText,
    weightSummaryHtml: weightSummaryHtml,
    weightFatPanel: weightFatPanel,
    weightFatSpark: weightFatSpark,
    weightStatsPanel: weightStatsPanel,
    profileModal: profileModal,
    saveBodyProfileForm: saveBodyProfileForm,
    weightModal: weightModal,
    bindWeightForm: bindWeightForm,
    saveWeightForm: saveWeightForm,
  };
})(window);
