/* 明序 · L1 纯领域（日期 / 金额 / ICS 基元）
   阶段 3 批 1（v320）自 index.html 逐函数搬出，函数体逐字节未改；起止行见 docs/CHANGE-MAP.md。
   依赖：只依赖 L0（assets/tools.js）。禁止出现 state / view / DOM —— 需要它们的不属这一层。 */
(function (w) {
  'use strict';
  const { pad2, fmt, parseD, addDays, todayStr, clamp } = w.LB.tools;

  function tsDay(ts) { return fmt(new Date(Number(ts) * 1000)); }

  function tsHHMM(ts) {
    const d = new Date(Number(ts) * 1000);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function dtLocalVal(ts) {
    const d = new Date(Number(ts) * 1000);
    return fmt(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function shiftDay(d, n) { return fmt(addDays(new Date(d + 'T00:00:00'), n)); }

  function weekStartOf(d) {
    const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return addDays(base, -((base.getDay() + 6) % 7));
  }

  function hhmmMin(v) {
    const s = String(v || '');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) return -1;
    return Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  }

  function taskHitsDay(t, ds) {
    if (!t || t.archivedAt || t.status === 'done' || t.status === 'cancelled') return false;
    const repeat = t.repeat === 'monthly' ? 'monthly' : 'none';
    if (repeat === 'none') return t.due === ds;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t.due || ''))) return false;
    if (ds < t.due) return false;
    const d = parseD(ds);
    const md = clamp(Number(t.repeatDay) || 1, 1, 31);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getDate() === Math.min(md, last);
  }

  /* 阶段 4 批 F2 · C3 单一谓词（五处对齐；PHP 镜像在 api/schedule.php / tools）：
     - taskIsOverdue：非归档 / 非 done / 非 cancelled、单次任务（repeat 归一 none）、有效 due < d
     - taskOverdueNotifyDay：逾期通知只在「进入逾期首日」due+1 当天成立一次
     - taskFirstHitOnOrAfter：ICS 月度重复首轮 DTSTART 对齐 repeatDay（单次仅 due 本身） */
  function taskIsOverdue(t, d) {
    if (!t || t.archivedAt) return false;
    if (t.status === 'done' || t.status === 'cancelled') return false;
    const repeat = t.repeat === 'monthly' ? 'monthly' : 'none';
    if (repeat !== 'none') return false;
    const due = String(t.due || '');
    return /^\d{4}-\d{2}-\d{2}$/.test(due) && due < String(d);
  }

  function taskOverdueNotifyDay(t, d) {
    if (!taskIsOverdue(t, d)) return false;
    const due = String(t.due || '');
    return fmt(addDays(new Date(due + 'T00:00:00'), 1)) === String(d);
  }

  function taskFirstHitOnOrAfter(t, from) {
    if (!t || t.archivedAt || t.status === 'done' || t.status === 'cancelled') return '';
    const fromD = /^\d{4}-\d{2}-\d{2}$/.test(String(from || '')) ? String(from) : todayStr();
    const repeat = t.repeat === 'monthly' ? 'monthly' : 'none';
    const due = String(t.due || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return '';
    if (repeat === 'none') return due >= fromD ? due : '';
    const floor = due > fromD ? due : fromD;
    const base = parseD(floor);
    const md = clamp(Number(t.repeatDay) || 1, 1, 31);
    for (let i = 0; i < 14; i++) {
      const ym = new Date(base.getFullYear(), base.getMonth() + i, 1);
      const last = new Date(ym.getFullYear(), ym.getMonth() + 1, 0).getDate();
      const cand = fmt(new Date(ym.getFullYear(), ym.getMonth(), Math.min(md, last)));
      if (cand >= floor && cand >= due) return cand;
    }
    return '';
  }

  function cdDiff(date) {
    const d = parseD(date);
    if (!d || isNaN(d.getTime())) return 0;
    return Math.round((d.getTime() - parseD(todayStr()).getTime()) / 86400000);
  }

  function cdProgress(c, cy) {
    let start = '';
    if (c.repeat === 'yearly') {
      const d = parseD(cy.target);
      const y = d.getFullYear() - 1;
      const dim = new Date(y, d.getMonth() + 1, 0).getDate();
      start = fmt(new Date(y, d.getMonth(), Math.min(d.getDate(), dim)));
    } else {
      start = String(c.start || '');
    }
    if (!start || start >= cy.target) return -1;
    const total = Math.round((parseD(cy.target).getTime() - parseD(start).getTime()) / 86400000);
    if (total <= 0) return -1;
    const done = Math.round((parseD(todayStr()).getTime() - parseD(start).getTime()) / 86400000);
    return Math.max(0, Math.min(1, done / total));
  }

  function cnDate(ds) {
    if (!ds) return '';
    /* parseD 只认 'YYYY-MM-DD'，把 ISO 串（createdAt / archivedAt 都是 ISO）
       塞进去会得到 NaN月NaN日。非纯日期的一律交给 Date 解析，按本地时区算。 */
    const raw = String(ds);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? parseD(raw) : new Date(raw);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function nextRepeatDate(date, repeat, weekday, day) {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? parseD(date) : parseD(todayStr());
    if (repeat === 'monthly') {
      const target = clamp(Number(day) || base.getDate(), 1, 31);
      const y = base.getFullYear();
      const m = base.getMonth() + 1;
      const last = new Date(y, m + 1, 0).getDate();
      return fmt(new Date(y, m, Math.min(target, last)));
    }
    return fmt(addDays(base, 1));
  }

  function moneyNum(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }

  function ymNow() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  function ymAdd(ym, n) {
    const y = Number(String(ym).slice(0, 4));
    const m = Number(String(ym).slice(5, 7)) - 1 + n;
    const d = new Date(y, m, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  function ymLabel(ym) {
    if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return '—';
    return Number(String(ym).slice(0, 4)) + ' 年 ' + Number(String(ym).slice(5, 7)) + ' 月';
  }

  function ymShort(ym) {
    if (!/^\d{4}-\d{2}$/.test(String(ym || ''))) return '—';
    return String(ym).replace('-', '.');
  }

  function moneyFmt(n) {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    if (Math.abs(v % 1) < 0.005) return String(Math.round(v));
    return v.toFixed(2);
  }

  function moneyRateWords(apr) {
    const m = apr / 12;
    if (!(m > 0)) return '0';
    return m >= 1 ? (Math.round(m * 10) / 10) + ' 分' : (Math.round(m * 100) / 100 * 10) + ' 厘';
  }

  const ICS_DOMAIN = 'wanfeng-todo';

  const ICS_TZ = 'Asia/Shanghai';

  const ICS_WEEK = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

  const ICS_VTIMEZONE = [
    'BEGIN:VTIMEZONE',
    'TZID:' + ICS_TZ,
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:CST',
    'END:STANDARD',
    'END:VTIMEZONE'
  ].join('\r\n');

  function icsEsc(v) {
    return String(v == null ? '' : v)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function icsFold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = [];
    let cur = '', curLen = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (curLen + n > 74) { out.push(cur); cur = ' ' + ch; curLen = 1 + n; }
      else { cur += ch; curLen += n; }
    }
    if (cur) out.push(cur);
    return out.join('\r\n');
  }

  function icsUtc(d) {
    return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) +
      'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + '00Z';
  }

  function icsLocal(d) {
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00';
  }

  function icsAddDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
  }

  function icsUtcCst(y, mo, day, hh, mm) {
    const t = new Date(Date.UTC(y, mo - 1, day, hh - 8, mm));
    return t.getUTCFullYear() + pad2(t.getUTCMonth() + 1) + pad2(t.getUTCDate()) +
      'T' + pad2(t.getUTCHours()) + pad2(t.getUTCMinutes()) + '00Z';
  }

  function icsEvent(uidStr, start, end, summary, desc, rrule) {
    const lines = [
      'BEGIN:VEVENT',
      'UID:' + uidStr + '@' + ICS_DOMAIN,
      'DTSTAMP:' + icsUtc(new Date()),
      'DTSTART;TZID=' + ICS_TZ + ':' + icsLocal(start),
      'DTEND;TZID=' + ICS_TZ + ':' + icsLocal(end),
      'SUMMARY:' + icsEsc(summary),
      'DESCRIPTION:' + icsEsc(desc || '来自 明序'),
      'TRANSP:TRANSPARENT'
    ];
    if (rrule) lines.push('RRULE:' + rrule);
    lines.push(
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + icsEsc(summary),
      'END:VALARM',
      'END:VEVENT'
    );
    return lines.map(icsFold).join('\r\n');
  }

  w.LB = w.LB || {};
  w.LB.domain = {
    tsDay: tsDay,
    tsHHMM: tsHHMM,
    dtLocalVal: dtLocalVal,
    shiftDay: shiftDay,
    weekStartOf: weekStartOf,
    hhmmMin: hhmmMin,
    taskHitsDay: taskHitsDay,
    taskIsOverdue: taskIsOverdue,
    taskOverdueNotifyDay: taskOverdueNotifyDay,
    taskFirstHitOnOrAfter: taskFirstHitOnOrAfter,
    cdDiff: cdDiff,
    cdProgress: cdProgress,
    cnDate: cnDate,
    nextRepeatDate: nextRepeatDate,
    moneyNum: moneyNum,
    ymNow: ymNow,
    ymAdd: ymAdd,
    ymLabel: ymLabel,
    ymShort: ymShort,
    moneyFmt: moneyFmt,
    moneyRateWords: moneyRateWords,
    ICS_DOMAIN: ICS_DOMAIN,
    ICS_TZ: ICS_TZ,
    ICS_WEEK: ICS_WEEK,
    ICS_VTIMEZONE: ICS_VTIMEZONE,
    icsEsc: icsEsc,
    icsFold: icsFold,
    icsUtc: icsUtc,
    icsLocal: icsLocal,
    icsAddDays: icsAddDays,
    icsUtcCst: icsUtcCst,
    icsEvent: icsEvent
  };
})(window);
