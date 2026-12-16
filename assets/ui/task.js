/* 明序 · L4 业务域：任务看板（看板 / 任务卡 / 待办抽屉 / 评论 / 子任务 / 拖拽 / 归档 / 日期时间选择器）
   阶段 3 批 8（v327）自 index.html 逐函数搬出：79 个函数 / 1694 行 + 10 个声明（14,992 一行拆二）。
   函数体逐字节未改，仅两类授权改写：
     1) state 前缀 → LB.state 前缀（只改代码标识符，字符串与注释原样保留）
     2) 12 个宿主 let → V.xxx（5 只读 + 7 双向；双向的写点全在本文件内，宿主 setter 兜住）
   依赖：L0 assets/tools.js 直取（$ $$ addDays clamp esc fmt parseD todayStr uid）
        + 宿主注入 20 函数 + 6 常量 + 12 个 accessor（其中 7 个带 setter）= 38 键。
   留 L0 不搬：6 个任务数据层（liveTasks/archivedTasks/pendingTasks/taskRepeatLabel/dueText/dayTasks）、
        7 个通知域 notifyBoard*、10 个已建包装、通用弹窗与确认气泡基建（openModal/closeModal/openConfirmPop 等）。
   ⚠ dtpEl / dtpAnchor 必须留宿主：index.html 15,343–15,352 的页面级 scroll / mousedown 回调
     直接读它们（非函数体引用）。随搬会在滚动时抛 ReferenceError，并把同一回调里的
     确认气泡、日提示收起一起带挂 —— 这类错误首屏冒烟看不出来。 */
(function (w) {
  'use strict';
  const LB = w.LB;
  const { $, $$, addDays, clamp, esc, fmt, parseD, todayStr, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.task.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 20 个宿主函数依赖（留 L0 的本域数据层 + 通用组件 + 已拆模块包装） */
  const FN_KEYS = ['archivedTasks', 'closeConfirmPop', 'closeModal', 'cloudApi', 'cnDate', 'confettiDone', 'confirmPopOpen', 'dueText', 'gtitleHtml', 'liveTasks', 'mdInlineAll', 'mdRender', 'mdToolbarHtml', 'nextRepeatDate', 'notify', 'openModal', 'render', 'sanitizeNotifyPlan', 'save', 'switchRowHtml', 'taskRepeatLabel'];
  /* 6 个常量：整表注入（不可变配置，与 quit.js 注入 CRAVE_TRIGGERS 同类） */
  const CONST_KEYS = ['MONTH_CN', 'PRIO', 'STATUS', 'STATUS_ORDER', 'TAGS', 'WEEK_CN'];
  /* 12 个宿主 accessor：5 只读 + 7 双向 */
  const LIVE_KEYS = ['taskRange', 'boardFilterDay', 'boardQuick', 'boardTag', 'cloud', 'detailTaskId', 'taskSnap', 'taskSigNoChan', 'taskSnapNoChan', 'dragId', 'dtpEl', 'dtpAnchor'];
  const SETTER_KEYS = ['detailTaskId', 'taskSnap', 'taskSigNoChan', 'taskSnapNoChan', 'dragId', 'dtpEl', 'dtpAnchor'];
  let archivedTasks = notReady('archivedTasks');
  let closeConfirmPop = notReady('closeConfirmPop');
  let closeModal = notReady('closeModal');
  let cloudApi = notReady('cloudApi');
  let cnDate = notReady('cnDate');
  let confettiDone = notReady('confettiDone');
  let confirmPopOpen = notReady('confirmPopOpen');
  let dueText = notReady('dueText');
  let gtitleHtml = notReady('gtitleHtml');
  let liveTasks = notReady('liveTasks');
  let mdInlineAll = notReady('mdInlineAll');
  let mdRender = notReady('mdRender');
  let mdToolbarHtml = notReady('mdToolbarHtml');
  let nextRepeatDate = notReady('nextRepeatDate');
  let notify = notReady('notify');
  let openModal = notReady('openModal');
  let render = notReady('render');
  let save = notReady('save');
  let sanitizeNotifyPlan = notReady('sanitizeNotifyPlan');
  let switchRowHtml = notReady('switchRowHtml');
  let taskRepeatLabel = notReady('taskRepeatLabel');
  let MONTH_CN = null;
  let PRIO = null;
  let STATUS = null;
  let STATUS_ORDER = null;
  let TAGS = null;
  let WEEK_CN = null;

  /* 宿主 let 的唯一通道：只读给 getter，双向给 getter + setter（init 里强制校验 setter） */
  const V = {
    get taskRange() { throw new Error('LB.ui.task.init 未调用：taskRange 尚未注入'); },
    get boardFilterDay() { throw new Error('LB.ui.task.init 未调用：boardFilterDay 尚未注入'); },
    get boardQuick() { throw new Error('LB.ui.task.init 未调用：boardQuick 尚未注入'); },
    get boardTag() { throw new Error('LB.ui.task.init 未调用：boardTag 尚未注入'); },
    get cloud() { throw new Error('LB.ui.task.init 未调用：cloud 尚未注入'); },
    get detailTaskId() { throw new Error('LB.ui.task.init 未调用：detailTaskId 尚未注入'); },
    set detailTaskId(v) { throw new Error('LB.ui.task.init 未调用：detailTaskId 尚未注入（写）'); },
    get taskSnap() { throw new Error('LB.ui.task.init 未调用：taskSnap 尚未注入'); },
    set taskSnap(v) { throw new Error('LB.ui.task.init 未调用：taskSnap 尚未注入（写）'); },
    get taskSigNoChan() { throw new Error('LB.ui.task.init 未调用：taskSigNoChan 尚未注入'); },
    set taskSigNoChan(v) { throw new Error('LB.ui.task.init 未调用：taskSigNoChan 尚未注入（写）'); },
    get taskSnapNoChan() { throw new Error('LB.ui.task.init 未调用：taskSnapNoChan 尚未注入'); },
    set taskSnapNoChan(v) { throw new Error('LB.ui.task.init 未调用：taskSnapNoChan 尚未注入（写）'); },
    get dragId() { throw new Error('LB.ui.task.init 未调用：dragId 尚未注入'); },
    set dragId(v) { throw new Error('LB.ui.task.init 未调用：dragId 尚未注入（写）'); },
    get dtpEl() { throw new Error('LB.ui.task.init 未调用：dtpEl 尚未注入'); },
    set dtpEl(v) { throw new Error('LB.ui.task.init 未调用：dtpEl 尚未注入（写）'); },
    get dtpAnchor() { throw new Error('LB.ui.task.init 未调用：dtpAnchor 尚未注入'); },
    set dtpAnchor(v) { throw new Error('LB.ui.task.init 未调用：dtpAnchor 尚未注入（写）'); },
  };

  /* ============================================================
     以下为自 index.html 原样搬入的 79 个函数（顺序与原文一致）
     ============================================================ */
  /* ---- 随函数块搬入的声明（index.html 里零外部引用，实测 2–5 处全在本文件内）---- */
  /* 双击展开的任务 id：视图状态，不进 state */
  const openTaskIds = new Set();
  /* 统计口径：按创建时间归档，几个数字才能加起来等于「新增」；归档不是状态，只做小字标注。 */
  const TASK_RANGES = [[7, '近 7 天'], [30, '近 1 月'], [90, '近 3 月'], [0, '全部']];
  /* v308 过渡时长（划线 350 / 变灰 400 / 完成后停留 300） */
  const FX_STRIKE = 350, FX_GRAY = 400, FX_HOLD = 300;
  /* 拖到归档区后的 500ms 去抖：松手那一下不要立刻再开归档弹窗 */
  let archDropAt = 0;
  /* 详情抽屉异步日志缓存：task_id -> [{type, from, to, at}]（独立表 task_logs，不进快照） */
  const taskLogCache = {};
  /* 日期时间选择器（dtp）自身状态。dtpEl / dtpAnchor 不在此处：叫法被 index.html 页面级监听直接引用，
     只能留宿主，由 V.dtpEl / V.dtpAnchor 转发（双向）。 */
  const DTP_MONTH_CN = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  let dtpCb = null, dtpTlOpen = false;
  let dtpState = { y: 0, m: 0, start: '', end: '', ts: '', te: '', tgt: 'start', mode: 'range', hover: '' };

  function fxReduced() {
    try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  function taskFxRun(el, cls, apply) {
    const host = (el && el.closest) ? el.closest('.task, .task-row, .tk-sub, .dw') : null;
    if (!host || fxReduced()) { apply(); return; }
    if (el.disabled !== undefined) el.disabled = true;
    host.classList.add(cls);
    const wait = Math.max(FX_STRIKE, FX_GRAY) + (cls === 'is-completing' ? FX_HOLD : 60);
    setTimeout(function () {
      try { apply(); } catch (e) { /* 落库失败也不能把界面卡在过渡态 */ }
      /* 必须解除禁用：子任务在编辑态不会重建 DOM（apply 只切类名），
         不解除的话那个勾选框会永久禁用；任务卡片虽被 render 重建，这里也照解一次无副作用 */
      try { if (el.disabled !== undefined) el.disabled = false; } catch (e2) {}
    }, wait);
  }

  function taskRow(t, d) {
    const overdue = LB.domain.taskIsOverdue(t, d);
    const tagColor = TAGS[t.tag] || TAGS['其他'];
    const repeat = taskRepeatLabel(t);
    return '<div class="task-row ' + (t.status === 'done' ? 'done' : '') + '">' +
      '<button class="check" data-act="task-toggle" data-id="' + esc(t.id) + '" data-date="' + d + '" aria-label="切换完成">✓</button>' +
      '<div class="task-row-main">' +
        '<div class="task-row-title">' + esc(t.title) + '</div>' +
        '<div class="task-row-meta">' +
          '<span class="tag" style="--tag:' + tagColor + '">' + esc(t.tag || '其他') + '</span>' +
          (repeat ? '<span class="repeat-badge">' + esc(repeat) + '</span>' : '') +
          '<span class="due ' + (overdue ? 'overdue' : '') + '">' + dueText(t) + '</span>' +
        '</div>' +
      '</div>' +
      '<button class="icon-btn" data-act="task-edit" data-id="' + esc(t.id) + '" aria-label="编辑任务">✎</button>' +
      '</div>';
  }

  function boardDayLabel(ds) {
    const today = todayStr();
    if (ds === today) return '今天';
    if (ds === fmt(addDays(new Date(), 1))) return '明天';
    if (ds === fmt(addDays(new Date(), -1))) return '昨天';
    return Number(ds.slice(5, 7)) + ' 月 ' + Number(ds.slice(8, 10)) + ' 日';
  }

  function boardMdText(ds) {
    return Number(ds.slice(5, 7)) + '/' + Number(ds.slice(8, 10));
  }

  function boardMiniCalHtml() {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    /* 周一起始：getDay() 0=周日，(x+6)%7 让周一=0 */
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const total = new Date(y, m + 1, 0).getDate();
    const today = todayStr();
    const marks = {};
    liveTasks().forEach(t => {
      if (!t.due || t.status === 'done' || t.status === 'cancelled') return;
      marks[t.due] = (marks[t.due] || 0) + 1;
    });
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="bcal-d is-blank"></span>';
    for (let d = 1; d <= total; d++) {
      const ds = fmt(new Date(y, m, d));
      const cls = ['bcal-d'];
      if (marks[ds]) cls.push('has');
      if (ds === today) cls.push('is-today');
      if (ds === V.boardFilterDay) cls.push('on');
      cells += '<button class="' + cls.join(' ') + '" data-act="board-filter-day" data-day="' + ds + '"' +
        ' title="' + (marks[ds] || 0) + ' 条待处理">' + d + '</button>';
    }
    return '<div class="rail-card">' +
      '<div class="rail-head"><h3>' + (m + 1) + ' 月</h3><span>点日期筛选</span></div>' +
      '<div class="bcal">' +
        MONTH_CN.map(w => '<span class="bcal-wd">' + w + '</span>').join('') +
        cells +
      '</div>' +
    '</div>';
  }

  function boardUpcomingHtml() {
    const today = todayStr();
    const live = liveTasks().filter(t => (t.status === 'todo' || t.status === 'doing') && t.due);
    const over = live.filter(t => t.due < today).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    const days = [];
    for (let i = 0; i < 7; i++) {
      const ds = fmt(addDays(new Date(), i));
      const list = live.filter(t => t.due === ds);
      if (list.length) days.push({ ds, i, list });
    }
    const totalCount = over.length + days.reduce((s, g) => s + g.list.length, 0);
    const item = (t, withDate) => {
      const prio = PRIO[t.priority] || PRIO['中等'];
      return '<button class="bup-i' + (t.due < today ? ' is-over' : '') + '" data-act="board-focus"' +
        ' data-id="' + esc(t.id) + '" title="' + esc(t.title) + '">' +
        '<i class="bd" style="--prio:' + prio + '"></i>' +
        '<span class="bt">' + (withDate ? '<span class="bmd">' + boardMdText(t.due) + '</span>' : '') + esc(t.title) + '</span>' +
      '</button>';
    };
    if (!totalCount) {
      return '<div class="rail-card">' +
        '<div class="rail-head"><h3>接下来 7 天</h3></div>' +
        '<div class="rail-empty">近 7 天没有到期的任务，可以先松一口气。</div>' +
      '</div>';
    }
    let html = '';
    if (over.length) {
      html += '<div class="bup-g"><b>已逾期</b><em>' + over.length + ' 条</em><i></i></div>' +
        over.map(t => item(t, true)).join('');
    }
    days.forEach(g => {
      const label = g.i === 0 ? '今天' : g.i === 1 ? '明天' : '周' + WEEK_CN[parseD(g.ds).getDay()];
      html += '<div class="bup-g"><b>' + label + '</b><em>' + g.list.length + ' 条</em><i></i></div>' +
        g.list.map(t => item(t, false)).join('');
    });
    return '<div class="rail-card">' +
      '<div class="rail-head"><h3>接下来 7 天</h3><span>' + totalCount + ' 条待办</span></div>' +
      '<div class="bup">' + html + '</div>' +
    '</div>';
  }

  function taskDetailHtml(t) {
    const parts = [];
    if (t.note) parts.push('<div class="td-note">' + esc(t.note) + '</div>');
    const meta = [];
    if (t.due) {
      meta.push('截止 ' + t.due + (t.status === 'done' || t.status === 'cancelled' ? '' : '（' + dueText(t) + '）'));
    } else {
      meta.push('无期限');
    }
    meta.push('优先级 ' + (t.priority || '中等'));
    const rep = taskRepeatLabel(t);
    if (rep) meta.push('重复 ' + rep);
    if (t.createdAt) meta.push('创建 ' + String(t.createdAt).slice(0, 10));
    if (t.status === 'done' && t.doneAt) meta.push('完成 ' + t.doneAt);
    parts.push('<div class="td-meta">' + meta.map(m => '<span>' + esc(m) + '</span>').join('') + '</div>');
    if (!t.archivedAt) {
      parts.push('<div class="td-acts">' +
        '<button type="button" class="td-btn" data-act="task-archive" data-id="' + esc(t.id) + '">归档</button>' +
      '</div>');
    }
    return parts.join('');
  }

  function taskSubsBar(t) {
    const subs = taskSubs(t);
    if (!subs.length) return '';
    const done = subs.filter(function (x) { return x.done; }).length;
    const pct = Math.round(done / subs.length * 100);
    return '<div class="task-subs"><span>' + done + '/' + subs.length + '</span>' +
      '<i><b style="width:' + pct + '%"></b></i></div>';
  }

  function taskStub(t) {
    const d = t.due && /^\d{4}-\d{2}-\d{2}$/.test(String(t.due)) ? parseD(t.due) : null;
    if (!d) return '<div class="task-stub none">无期限</div>';
    const today = todayStr();
    let label = '', cls = '';
    if (t.due === today) { label = '今天'; cls = 'today'; }
    else if (t.due === fmt(addDays(new Date(), 1))) { label = '明天'; }
    else if (LB.domain.taskIsOverdue(t, today)) {
      const diff = Math.round((parseD(today) - d) / 86400000);
      label = '逾期 ' + diff + ' 天'; cls = 'over';
    } else {
      label = '周' + WEEK_CN[d.getDay()];
    }
    return '<div class="task-stub' + (cls ? ' ' + cls : '') + '"><b>' + d.getDate() + '</b>' +
      '<span>' + (d.getMonth() + 1) + '月</span><em>' + label + '</em></div>';
  }

  function taskCard(t) {
    const overdue = LB.domain.taskIsOverdue(t, todayStr());
    const tagColor = TAGS[t.tag] || TAGS['其他'];
    const prio = PRIO[t.priority] || PRIO['中等'];
    const cancelled = t.status === 'cancelled';
    const repeat = taskRepeatLabel(t);
    return '<article class="task ' + (t.status === 'done' ? 'done' : '') + (cancelled ? ' cancelled' : '') +
        (openTaskIds.has(t.id) ? ' is-open' : '') + '" draggable="true" data-id="' + esc(t.id) +
        '" title="拖动移动，点击编辑" style="--prio:' + prio + '">' +
      '<div class="task-rail">' +
        '<button class="task-check' + (t.status === 'done' ? ' on' : '') + '" data-act="' + (cancelled ? 'task-restore' : 'task-toggle') + '" data-id="' + esc(t.id) + '" aria-label="' + (cancelled ? '恢复为待办' : '标记完成') + '"></button>' +
        taskStub(t) +
      '</div>' +
      '<div class="task-main">' +
        '<div class="task-top">' +
          '<span class="tag" style="--tag:' + tagColor + '">' + esc(t.tag || '其他') + '</span>' +
          (repeat ? '<span class="repeat-badge">' + esc(repeat) + '</span>' : '') +
          '<span class="prio" style="--prio:' + prio + '">' + esc(t.priority || '中等') + '</span>' +
        '</div>' +
        '<h4>' + esc(t.title) + '</h4>' +
        taskSubsBar(t) +
        (t.note ? '<p>' + mdInlineAll(t.note) + '</p>' : '') +
        '<div class="task-foot">' +
          '<span class="due ' + (overdue ? 'overdue' : '') + '">' + dueText(t) + '</span>' +
          '<div class="task-btns">' +
            (!cancelled && t.status !== 'todo' ? '<button class="icon-btn" data-act="task-move" data-id="' + esc(t.id) + '" data-dir="-1" title="移到上一列">←</button>' : '') +
            (!cancelled && t.status !== 'done' ? '<button class="icon-btn" data-act="task-move" data-id="' + esc(t.id) + '" data-dir="1" title="移到下一列">→</button>' : '') +
            (cancelled ? '<button class="icon-btn" data-act="task-restore" data-id="' + esc(t.id) + '" title="恢复为待办">↩</button>' : '') +
            /* 垃圾桶删除（v246）：与抽屉删除共用 task-del → 气泡确认 + 撤销 */
            '<button class="icon-btn del" data-act="task-del" data-id="' + esc(t.id) + '" aria-label="删除任务" title="删除任务">' +
              '<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>' +
              '<path d="M6.5 7l1 12.2a1.6 1.6 0 0 0 1.6 1.5h5.8a1.6 1.6 0 0 0 1.6-1.5l1-12.2"/>' +
              '<path d="M10 11v6M14 11v6"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="task-detail">' + taskDetailHtml(t) + '</div>' +
      '</article>';
  }

  function taskPool(range) {
    const all = LB.alive.tasks();
    if (!range) return all;
    const from = fmt(addDays(new Date(), -(range - 1)));
    return all.filter(function (t) {
      const c = String(t.createdAt || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(c)) return c >= from;
      /* createdAt 缺失的老任务（早期导入的数据）：退回 due，再没有就只进「全部」。
         所以「近 1 月」的数字可能比直觉小一点，这是数据本身的问题，不是算错。 */
      return !!t.due && t.due >= from;
    });
  }

  function taskStats(range) {
    const pool = taskPool(range);
    const st = { n: pool.length, todo: 0, doing: 0, done: 0, cancelled: 0, arch: 0 };
    pool.forEach(function (t) {
      if (Object.prototype.hasOwnProperty.call(st, t.status)) st[t.status]++;
      if (t.archivedAt) st.arch++;
    });
    /* 达成率 = 完成 ÷ 新增。取消也算在分母里 —— 取消了也是「没做成」，
       只按完成+取消算会让数字虚高。 */
    st.rate = st.n ? st.done / st.n : 0;
    return st;
  }

  function taskStatsPanel(title) {
    const head = title || '任务完成度';
    const st = taskStats(V.taskRange);
    const pct = Math.round(st.rate * 100);
    const cells = [
      ['新增', st.n, ''],
      ['未开始', st.todo, ''],
      ['进行中', st.doing, ''],
      ['已完成', st.done, 'ok'],
      ['已取消', st.cancelled, '']
    ].map(function (c) {
      return '<div class="ts-cell' + (c[2] ? ' ' + c[2] : '') + '">' +
        '<b>' + c[1] + '</b><span>' + c[0] + '</span></div>';
    }).join('');
    const chips = TASK_RANGES.map(function (r) {
      return '<button type="button" class="ts-chip' + (V.taskRange === r[0] ? ' on' : '') +
        '" data-act="task-range" data-v="' + r[0] + '">' + r[1] + '</button>';
    }).join('');
    const note = st.n
      ? st.done + ' / ' + st.n + ' 条已完成' + (st.arch ? ' · 其中 ' + st.arch + ' 条已归档' : '')
      : '这个范围里还没有新建任务。';
    return '<section class="panel task-stat">' +
      '<div class="ts-head"><h3>' + head + '</h3><div class="ts-range">' + chips + '</div></div>' +
      '<div class="ts-grid">' + cells + '</div>' +
      '<div class="ts-rate">' +
        '<div class="ts-bar"><i style="width:' + pct + '%"></i></div>' +
        '<span>达成率 <b>' + pct + '%</b></span>' +
      '</div>' +
      '<div class="ts-note">' + note + '</div>' +
    '</section>';
  }

  function viewBoard() {
    const cols = [
      { key: 'todo', label: '未开始', color: '#8a8f83', hint: '想到的事先放这里，拖动卡片可推进' },
      { key: 'doing', label: '进行中', color: '#b8893b', hint: '一次只推进一件事' },
      { key: 'done', label: '已完成', color: '#2f7d5c', hint: '完成的任务会收在这里' },
      { key: 'cancelled', label: '已取消', color: '#9c5a5a', hint: '把卡片拖到这一列即可取消，可随时恢复' }
    ];
    const doneCount = liveTasks().filter(t => t.status === 'done').length;
    const archCount = archivedTasks().length;
    const filt = V.boardFilterDay;

    /* 日期快捷 + 标签双重筛选。与右栏选日互斥：选了快捷就清掉选日，反之亦然。 */
    const nowStr = todayStr();
    const thisMonday = addDays(parseD(nowStr), -((parseD(nowStr).getDay() + 6) % 7));
    const weekStartStr = fmt(thisMonday);
    const weekEndStr = fmt(addDays(thisMonday, 6));
    const quickMatch = t => {
      if (V.boardQuick === 'today') return t.due === nowStr;
      if (V.boardQuick === 'overdue') return !!t.due && t.due < nowStr && t.status !== 'done' && t.status !== 'cancelled';
      if (V.boardQuick === 'week') return !!t.due && t.due >= weekStartStr && t.due <= weekEndStr;
      return true;
    };
    const tagMatch = t => !V.boardTag || (t.tag || '其他') === V.boardTag;
    const pass = t => (!filt || t.due === filt) && quickMatch(t) && tagMatch(t);

    const QUICKS = [['all', '全部'], ['today', '今天'], ['overdue', '逾期'], ['week', '本周']];
    const toolsHtml = '<div class="board-tools">' +
      QUICKS.map(q => '<button type="button" class="tag-chip' + (V.boardQuick === q[0] ? ' active' : '') +
        '" data-act="board-quick" data-quick="' + q[0] + '">' + q[1] + '</button>').join('') +
      '<span class="bt-sep"></span>' +
      '<button type="button" class="tag-chip' + (!V.boardTag ? ' active' : '') +
        '" data-act="board-tag" data-tag="">全部标签</button>' +
      Object.keys(TAGS).map(tag =>
        '<button type="button" class="tag-chip' + (V.boardTag === tag ? ' active' : '') +
          '" data-act="board-tag" data-tag="' + esc(tag) + '">' +
          '<i class="bt-dot" style="background:' + TAGS[tag] + '"></i>' + esc(tag) +
        '</button>').join('') +
    '</div>';
    const board = '<div class="board">' +
      cols.map(c => {
        const list = liveTasks().filter(t => t.status === c.key && pass(t));
        return '<section class="col" data-status="' + c.key + '">' +
          '<header class="col-head">' +
            '<span class="dot" style="background:' + c.color + '"></span>' +
            '<b>' + c.label + '</b>' +
            '<span class="col-count">' + list.length + '</span>' +
            '<button class="icon-btn add" data-act="task-new" data-status="' + c.key + '" title="在此列新建">＋</button>' +
          '</header>' +
          '<div class="col-body" data-status="' + c.key + '">' +
            list.map(taskCard).join('') +
            (list.length ? '' : '<button class="col-empty" data-act="task-new" data-status="' + c.key + '">' +
              '<span class="ce-plus">＋</span>' +
              '<span class="ce-main">' + (filt ? '这天没有' + c.label + '的任务' : '往这列加一条') + '</span>' +
              '<span class="ce-sub">' + (filt ? '换个日期看看，或直接新建' : esc(c.hint)) + '</span>' +
            '</button>') +
          '</div>' +
        '</section>';
      }).join('') +
    '</div>';
    return '' +
      '<div class="page-head">' +
        '<div><h2>待办</h2><p>拖动卡片切换状态，拖到看板下方的「归档」区即收进历史；双击卡片展开详情；右键可在列内新建或在卡片上编辑。</p></div>' +
        '<div class="head-actions">' +
          (doneCount ? '<button class="btn ghost" data-act="clear-done">清理已完成</button>' : '') +
          '<button class="btn ghost" data-act="archive-open">归档' + (archCount ? ' ' + archCount : '') + '</button>' +
          '<button class="btn new" data-act="task-new" data-status="todo">＋ 新建任务</button>' +
        '</div>' +
      '</div>' +
      '<div class="board-shell">' +
        '<div class="board-col-wrap">' +
          toolsHtml +
          (filt
            ? '<div class="board-filter">正在看 <b>' + boardDayLabel(filt) + '</b> 到期的任务' +
              '<button class="bf-clear" data-act="board-filter-clear" title="显示全部任务">✕</button></div>'
            : '') +
          board +
        '</div>' +
        '<aside class="board-rail">' + boardMiniCalHtml() + boardUpcomingHtml() + '</aside>' +
      '</div>' +
      /* v108：归档槽从右栏挪到看板下方，撑满整条通栏。
         右栏那个小方块只有 300px 宽、还得瞄准，拖拽时容易甩进下方的倒数日里。 */
      '<div class="arch-zone" data-arch="1" role="button" tabindex="0" aria-label="拖到这里归档，点击查看已归档">' +
        '<span class="az-ico">↓</span>' +
        '<span class="az-txt">' +
          '<b class="az-idle">拖到这里归档</b>' +
          '<b class="az-hot">松手归档</b>' +
          '<small>收进历史，随时可以找回 · 点这里查看已归档</small>' +
        '</span>' +
      '</div>' +
      /* 看板下面跨全宽：不做成右上角的小卡，那里已经有「清理已完成 / 归档 / 新建」三颗按钮了 */
      taskStatsPanel();
  }

  function bindBoardContext() {
    $$('.col').forEach(col => {
      col.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (col.dataset.status === 'cancelled') return;
        const card = e.target.closest('.task');
        if (card) {
          const t = LB.state.tasks.find(x => x.id === card.dataset.id);
          if (t) taskModal(t);
          return;
        }
        taskModal(null, col.dataset.status);
      });
    });
  }

  function clearDropMarks() {
    $$('.task.drop-before, .task.drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
  }

  function archiveTask(id) {
    const t = LB.state.tasks.find(x => x.id === id);
    if (!t || t.archivedAt) return;
    t.archivedAt = new Date().toISOString();
    t.updatedAt = Date.now();          /* D-a/B2：归档也算一次编辑 */
    save();
    render();
    taskLogAdd(id, 'archive');
    notify('ok', '已归档 · 可在「归档」里找回');
  }

  function unarchiveTask(id) {
    const t = LB.state.tasks.find(x => x.id === id);
    if (!t || !t.archivedAt) return;
    t.archivedAt = '';
    t.updatedAt = Date.now();          /* D-a/B2：恢复归档同样是一次编辑 */
    save();
    render();
    taskLogAdd(id, 'unarchive');
    if ($('#modal-root') && $('#modal-root').innerHTML.trim()) archiveModal();
    notify('ok', '已恢复到看板');
  }

  function archiveModal() {
    const list = archivedTasks();
    const rows = list.map(t => {
      const bits = [];
      if (t.doneAt) bits.push('完成于 ' + cnDate(t.doneAt));
      bits.push('优先级 ' + (t.priority || '中等'));
      if (t.tag) bits.push(t.tag);
      if (t.due) bits.push('截止 ' + cnDate(t.due));
      return '<div class="arch-row">' +
        '<div class="ar-main"><b title="' + esc(t.title) + '">' + esc(t.title) + '</b>' +
          '<small>' + esc(bits.join(' · ')) + '</small></div>' +
        '<div class="ar-btns">' +
          /* 归档行里其它字段都挤在那一行小字里，只有备注看不到——「查看」补的就是这个 */
          '<button type="button" class="ar-btn" data-act="task-arch-view" data-id="' + esc(t.id) + '">查看</button>' +
          '<button type="button" class="ar-btn" data-act="task-unarchive" data-id="' + esc(t.id) + '">恢复</button>' +
          '<button type="button" class="ar-btn del" data-act="task-archive-del" data-id="' + esc(t.id) + '">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');
    openModal('' +
      '<div class="modal-card arch-modal">' +
        '<h3>归档任务 <span class="muted-sm">' + list.length + ' 条</span></h3>' +
        '<p class="hint" style="margin:0 0 10px">归档只是把卡片从看板收进历史，任务本身和记录都还在，可以随时恢复。</p>' +
        (rows
          ? '<div class="arch-list">' + rows + '</div>'
          : '<div class="empty-box">还没有归档的任务。把看板上的卡片拖到看板下方的「拖到这里归档」，就会收进来。</div>') +
        '<div class="modal-actions">' +
          (list.length ? '<button type="button" class="btn ghost" data-act="archive-clear">清空归档</button>' : '') +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn primary" data-act="close-modal">关闭</button>' +
        '</div>' +
      '</div>');
  }

  function taskArchViewModal(id) {
    const t = (LB.state.tasks || []).find(function (x) { return x && x.id === id; });
    if (!t) return;
    const note = String(t.note || '').trim();
    const rows = [];
    const push = function (k, v) { if (v) rows.push([k, v]); };
    push('优先级', t.priority || '中等');
    push('标签', t.tag || '');
    push('截止日期', t.due ? cnDate(t.due) : '');
    push('完成时间', t.doneAt ? cnDate(t.doneAt) : '');
    push('创建时间', t.createdAt ? cnDate(t.createdAt) : '');
    push('归档时间', t.archivedAt ? cnDate(t.archivedAt) : '');
    if (t.repeat === 'monthly') {
      push('重复', '每月 · ' + clamp(Number(t.repeatDay) || 1, 1, 31) + ' 日');
    }
    if (t.startTime) push('时间块', t.startTime + (t.duration ? ' · ' + t.duration + ' 分钟' : ''));
    push('提醒', t.notify === false ? '已关闭' : (t.notifyTime || '09:00'));
    openModal('' +
      '<div class="modal-card task-view">' +
        '<h3>任务详情 <span class="muted-sm">已归档</span></h3>' +
        '<div class="tv-title">' + esc(t.title || '(未命名任务)') + '</div>' +
        '<div class="tv-note' + (note ? ' md' : ' empty') + '">' +
          (note ? mdRender(note) : '没有备注') +
        '</div>' +
        (rows.length
          ? '<dl class="tv-meta">' + rows.map(function (r) {
              return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>';
            }).join('') + '</dl>'
          : '') +
        '<div class="modal-actions"><span class="spacer"></span>' +
          '<button type="button" class="btn ghost" data-act="close-modal">关闭</button>' +
        '</div>' +
      '</div>');
  }

  function dragAutoScroll(e) {
    if (!V.dragId) return;
    const body = e.target && e.target.closest ? e.target.closest('.col-body') : null;
    if (!body) return;
    if (body.scrollHeight <= body.clientHeight + 2) return; /* 没溢出就别碰 */
    const r = body.getBoundingClientRect(), EDGE = 44;
    if (e.clientY < r.top + EDGE) {
      body.scrollTop -= Math.ceil((r.top + EDGE - e.clientY) / 3);
    } else if (e.clientY > r.bottom - EDGE) {
      body.scrollTop += Math.ceil((e.clientY - (r.bottom - EDGE)) / 3);
    }
  }

  function bindBoard() {
    $$('.task').forEach(card => {
      card.addEventListener('dragstart', e => {
        V.dragId = card.dataset.id;
        card.classList.add('dragging');
        document.body.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', V.dragId); } catch (err) {}
        }
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        V.dragId = null;
        document.body.classList.remove('is-dragging');
        const z = $('.arch-zone');
        if (z) z.classList.remove('is-over');
        clearDropMarks();
      });
      /* v127：单击直接开编辑弹窗。原来要双击展开内联详情、再点铅笔编辑，两步；
         备注、子任务、时间都已经在弹窗里，内联详情没有独占内容了。 */
      card.addEventListener('click', e => {
        if (e.target.closest('button')) return;
        if (V.dragId) return;
        const id = card.dataset.id;
        const item = LB.state.tasks.find(x => x.id === id);
        if (item) taskModal(item);
      });
      card.addEventListener('dragover', e => {
        if (!V.dragId) return;
        e.preventDefault();
        e.stopPropagation();
        dragAutoScroll(e);
        clearDropMarks();
        const rect = card.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        card.classList.add(after ? 'drop-after' : 'drop-before');
      });
      card.addEventListener('drop', e => {
        e.preventDefault();
        e.stopPropagation();
        const id = V.dragId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
        if (!id) return;
        const after = card.classList.contains('drop-after');
        clearDropMarks();
        reorderTask(id, card.closest('.col').dataset.status, card.dataset.id, after);
      });
    });

    const zone = $('.arch-zone');
    if (zone) {
      zone.addEventListener('dragover', e => {
        if (!V.dragId) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        zone.classList.add('is-over');
      });
      zone.addEventListener('dragleave', e => {
        if (e.relatedTarget && zone.contains(e.relatedTarget)) return;
        zone.classList.remove('is-over');
      });
      zone.addEventListener('drop', e => {
        e.preventDefault();
        e.stopPropagation();
        zone.classList.remove('is-over');
        const id = V.dragId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
        if (id) {
          archDropAt = Date.now();
          archiveTask(id);
        }
      });
      zone.addEventListener('click', () => {
        if (Date.now() - archDropAt < 500) return;
        archiveModal();
      });
    }

    $$('.col-body').forEach(body => {
      body.addEventListener('dragover', e => {
        if (!V.dragId) return;
        e.preventDefault();
        dragAutoScroll(e);
      });
      body.addEventListener('drop', e => {
        if (!V.dragId) return;
        e.preventDefault();
        const status = body.closest('.col').dataset.status;
        clearDropMarks();
        reorderTask(V.dragId, status, null, false);
      });
    });
  }

  function reorderTask(id, status, beforeId, after) {
    if (!id || id === beforeId) return;
    const idx = LB.state.tasks.findIndex(t => t.id === id);
    if (idx < 0) return;
    const task = LB.state.tasks[idx];
    const oldStatus = task.status;
    const changed = task.status !== status;
    const wasDone = task.status === 'done';
    LB.state.tasks.splice(idx, 1);
    if (changed) task.prevStatus = task.status;
    task.status = status;
    if (status === 'done') {
      if (!task.doneAt || changed) task.doneAt = todayStr();
      if (changed && !wasDone) completeRecurringTask(task, task.doneAt);
    } else {
      task.doneAt = null;
      if (changed && wasDone) uncompleteRecurringTask(task);
    }
    let insertAt = LB.state.tasks.length;
    if (beforeId) {
      const ti = LB.state.tasks.findIndex(t => t.id === beforeId);
      if (ti >= 0) insertAt = after ? ti + 1 : ti;
    }
    LB.state.tasks.splice(insertAt, 0, task);
    /* D-a/B2：拖拽换列也是一次编辑（排序位置变了也算），必须重打时间戳，
       否则另一端会把这次改动当成「与云端平手」而丢掉。 */
    task.updatedAt = Date.now();
    save();
    render();
    if (changed) taskLogAdd(task.id, 'status', { from: oldStatus, to: status });
    if (changed && status === 'done') notify('ok', '完成 ✓');
  }

  function bindTaskForm() {
    const form = $('#task-form');
    if (!form) return;
    const repeat = form.querySelector('[name="repeat"]');
    if (!repeat) return;
    const sync = () => {
      form.querySelectorAll('[data-repeat-field]').forEach(field => {
        const kind = field.dataset.repeatFor || '';
        field.style.display = (kind === repeat.value) ? '' : 'none';
      });
    };
    repeat.addEventListener('change', sync);
    sync();
    /* 填了「开始时间」但没手动动过通知时间时，通知时间自动跟着走：
       下午的事不会在早上 9 点响，同时保留了手动提前提醒的余地
       （一旦手动改过通知时间，就不再自动同步）。 */
    const stEl = form.querySelector('[name="startTime"]');
    const ntEl = form.querySelector('[name="notifyTime"]');
    if (stEl && ntEl) {
      let touched = false;
      ntEl.addEventListener('input', () => { touched = true; });
      stEl.addEventListener('input', () => {
        if (touched || !stEl.value) return;
        ntEl.value = stEl.value;
      });
    }
  }

  function taskSubs(t) {
    const arr = t && Array.isArray(t.subtasks) ? t.subtasks : [];
    return arr.filter(function (x) { return x && typeof x === 'object'; });
  }

  function taskSubsHtml(t) {
    return taskSubs(t).map(function (x) {
      return '<div class="tk-sub' + (x.done ? ' done' : '') + '" data-sid="' + esc(x.id || '') + '">' +
        '<input type="checkbox"' + (x.done ? ' checked' : '') + '>' +
        '<span>' + esc(x.title || '') + '</span>' +
        '<button type="button" class="tk-sub-del" aria-label="删除子任务">✕</button>' +
        '</div>';
    }).join('');
  }

  function taskFoldOpen(t) {
    if (!t) return false;
    if (t.notify === false || (t.notifyNote || '') !== '') return true;
    return false;
  }

  function taskSubCount(form) {
    const box = form.querySelector('[data-sub-count]');
    if (!box) return;
    const rows = form.querySelectorAll('.tk-sub');
    let done = 0;
    rows.forEach(function (r) {
      const cb = r.querySelector('input');
      if (cb && cb.checked) done++;
    });
    box.textContent = done + '/' + rows.length;
  }

  function bindTaskSubs(form) {
    if (!form) return;
    const list = form.querySelector('[data-sub-list]');
    const input = form.querySelector('[data-sub-input]');
    if (!list || !input) return;
    const refresh = function () {
      list.querySelectorAll('.tk-sub').forEach(function (row) {
        const cb = row.querySelector('input');
        if (cb) {
          cb.onchange = function () {
            const on = cb.checked;
            if (on) confettiDone(cb);            /* v307：勾上才喷，取消勾不喷 */
            taskSubCount(form);                  /* 计数立即跟勾选走 */
            /* v308：过渡播完才给行加/去 .done（子任务在编辑态，落库等保存） */
            taskFxRun(cb, on ? 'is-completing' : 'is-uncompleting', function () {
              row.classList.toggle('done', on);
            });
          };
        }
        const del = row.querySelector('.tk-sub-del');
        if (del) {
          del.onclick = function () {
            row.remove();
            taskSubCount(form);
          };
        }
      });
      taskSubCount(form);
    };
    input.onkeydown = function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      const div = document.createElement('div');
      div.className = 'tk-sub';
      div.setAttribute('data-sid', '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      const sp = document.createElement('span');
      sp.textContent = v;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'tk-sub-del';
      del.setAttribute('aria-label', '删除子任务');
      del.textContent = '✕';
      div.appendChild(cb);
      div.appendChild(sp);
      div.appendChild(del);
      list.appendChild(div);
      input.value = '';
      refresh();
    };
    refresh();
  }

  function taskModal(task, presetStatus) {
    if (!task) renderTaskEdit(null, presetStatus);
    else if (presetStatus === 'edit') renderTaskEdit(task);
    else renderTaskDetail(task);
  }

  function prioBadgeCls(v) {
    return { '普通': 'p-normal', '中等': 'p-medium', '紧急': 'p-urgent', '非常紧急': 'p-critical' }[v] || 'p-medium';
  }

  function taskDateLabel(dateStr, timeStr) {
    if (!dateStr) return '未设置';
    const d = parseD(dateStr);
    if (isNaN(d)) return esc(dateStr);
    return esc((d.getMonth() + 1) + '月' + d.getDate() + '日 周' + WEEK_CN[d.getDay()]) + (timeStr ? ' ' + esc(timeStr) : '');
  }

  function taskLogAtMs(x) {
    if (typeof x === 'number') return x;
    const ms = Date.parse(String(x || ''));
    return isNaN(ms) ? 0 : ms;
  }

  function taskLogTimeLabel(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    return ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) +
      ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function taskLogText(l) {
    if (l.type === 'create') return '创建了任务';
    if (l.type === 'update') return '修改了任务';
    if (l.type === 'status') {
      if (l.to === 'done') return '完成了任务';
      return '从「' + (STATUS[l.from] || l.from || '') + '」进入「' + (STATUS[l.to] || l.to || '') + '」';
    }
    if (l.type === 'subtask') return l.to === 'done' ? '完成了子任务' : '取消了子任务完成';
    if (l.type === 'archive') return '归档了任务';
    if (l.type === 'unarchive') return '取消归档';
    return '更新了任务';
  }

  function taskLogItemHtml(l) {
    return '<div class="tk-tl-row tk-tl-log"><span class="tk-tl-dot"></span>' +
      '<div class="tk-tl-body"><span class="tk-tl-time">' + esc(taskLogTimeLabel(taskLogAtMs(l.at))) + '</span>' +
      '<span class="tk-tl-txt">' + esc(taskLogText(l)) + '</span></div></div>';
  }

  function taskCommentHtml(c) {
    const edited = c.updatedAt && c.updatedAt !== c.at;
    return '<div class="tk-tl-row tk-tl-cm" data-cid="' + esc(c.id) + '">' +
      '<span class="tk-tl-dot"></span>' +
      '<div class="tk-tl-body">' +
        '<div class="tk-cm-head"><span class="tk-tl-time">' + esc(taskLogTimeLabel(taskLogAtMs(c.at))) +
          (edited ? ' · 已编辑' : '') + '</span>' +
          '<span class="tk-cm-acts">' +
            '<button type="button" data-cm-edit="' + esc(c.id) + '">编辑</button>' +
            '<button type="button" data-cm-del="' + esc(c.id) + '">删除</button>' +
          '</span></div>' +
        '<div class="tk-cm-text">' + esc(c.text) + '</div>' +
      '</div></div>';
  }

  function taskTimelineHtml(t) {
    const items = [];
    (Array.isArray(t.comments) ? t.comments : []).forEach(c => {
      items.push({ kind: 'cm', ms: taskLogAtMs(c.at), c: c });
    });
    (taskLogCache[t.id] || []).forEach(l => {
      items.push({ kind: 'log', ms: taskLogAtMs(l.at), l: l });
    });
    items.sort((a, b) => a.ms - b.ms);
    if (!items.length) return '<div class="tk-tl-empty">还没有评论与动态，写下第一条吧</div>';
    return items.map(it => it.kind === 'log' ? taskLogItemHtml(it.l) : taskCommentHtml(it.c)).join('');
  }

  function taskTimelineCount(t) {
    return (Array.isArray(t.comments) ? t.comments.length : 0) + (taskLogCache[t.id] || []).length;
  }

  function refreshTaskTimeline(t, toBottom) {
    const box = document.getElementById('task-tl');
    if (!box) return;
    const prev = box.scrollTop;
    box.innerHTML = taskTimelineHtml(t);
    const cnt = document.getElementById('task-tl-count');
    if (cnt) cnt.textContent = taskTimelineCount(t) + ' 条';
    bindTaskTimeline(t);
    /* 时间线是内部滚动区：新内容滚到底，编辑/删除保持原位置 */
    box.scrollTop = toBottom ? box.scrollHeight : prev;
  }

  function addTaskComment(t, input) {
    if (!input) return;
    const v = input.value.trim();
    if (!v) { input.focus(); return; }
    t.comments = Array.isArray(t.comments) ? t.comments : [];
    t.comments.push({
      id: 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      text: v.slice(0, 2000),
      at: new Date().toISOString(),
      updatedAt: ''
    });
    t.updatedAt = Date.now();     /* F2 · C4：评论新增也算任务编辑（uncomplete 改动判定） */
    save();
    render();
    input.value = '';
    refreshTaskTimeline(t, true);
    input.focus();
  }

  function bindTaskTimeline(t) {
    const body = document.querySelector('#task-drawer .dw-body');
    if (!body) return;
    const input = document.getElementById('task-cm-input');
    const send = document.getElementById('task-cm-send');
    if (send && !send._bound) { send._bound = true; send.addEventListener('click', () => addTaskComment(t, input)); }
    if (input && !input._bound) {
      input._bound = true;
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addTaskComment(t, input); }
      });
    }
    body.querySelectorAll('[data-cm-del]').forEach(b => {
      b.addEventListener('click', () => {
        const cid = b.dataset.cmDel;
        t.comments = (t.comments || []).filter(c => c.id !== cid);
        t.updatedAt = Date.now();     /* F2 · C4：评论删除也算任务编辑 */
        save();
        render();
        refreshTaskTimeline(t);
      });
    });
    body.querySelectorAll('[data-cm-edit]').forEach(b => {
      b.addEventListener('click', () => {
        const cid = b.dataset.cmEdit;
        const row = body.querySelector('.tk-tl-cm[data-cid="' + cid + '"]');
        if (!row) return;
        const c = (t.comments || []).find(x => x.id === cid);
        if (!c) return;
        const box = row.querySelector('.tk-cm-text');
        const acts = row.querySelector('.tk-cm-acts');
        if (!box || !acts) return;
        const ta = document.createElement('textarea');
        ta.className = 'tk-cm-edit';
        ta.value = c.text;
        box.replaceWith(ta);
        ta.focus();
        acts.innerHTML = '<button type="button" data-cm-save>保存</button>' +
          '<button type="button" data-cm-cancel>取消</button>';
        acts.querySelector('[data-cm-cancel]').addEventListener('click', () => refreshTaskTimeline(t));
        acts.querySelector('[data-cm-save]').addEventListener('click', () => {
          const nv = ta.value.trim();
          if (nv) { c.text = nv; c.updatedAt = new Date().toISOString(); t.updatedAt = Date.now(); save(); render(); }
          refreshTaskTimeline(t);
        });
      });
    });
  }

  function taskLogAdd(taskId, type, extra) {
    if (!V.cloud.user || !taskId) return;
    const from = (extra && extra.from) || '';
    const to = (extra && extra.to) || '';
    cloudApi('task_log_add', { task_id: taskId, type: type, from: from, to: to }).then(() => {
      taskLogLoad(taskId);   /* 写成功后回读一次，服务器为唯一真源（避免本地/服务器时间不一致导致重复） */
    }).catch(() => { /* 静默：日志不是关键路径 */ });
  }

  function taskLogLoad(taskId) {
    if (!V.cloud.user || !taskId) return;
    cloudApi('task_log_list', null, { task_id: taskId }).then(res => {
      taskLogCache[taskId] = Array.isArray(res.logs) ? res.logs : [];
      if (V.detailTaskId === taskId && document.getElementById('task-tl')) {
        const cur = LB.state.tasks.find(x => x.id === taskId);
        if (cur) refreshTaskTimeline(cur, true);
      }
    }).catch(() => { taskLogCache[taskId] = taskLogCache[taskId] || []; });
  }

  function renderTaskDetail(task) {
    const t = task;
    V.detailTaskId = t.id;
    const stCls = t.status === 'done' ? ' done' : (t.status === 'cancelled' ? ' off' : (t.status === 'doing' ? ' doing' : ''));
    const overdue = t.status !== 'done' && t.status !== 'cancelled' && t.due && t.due < todayStr();
    const subs = taskSubs(t);
    const subsDone = subs.filter(s => s.done).length;
    const chans = (t.notifyPlan && Array.isArray(t.notifyPlan.channels)) ? t.notifyPlan.channels : [];
    const chNames = chans.length
      ? chans.map(c => ({ wecom: '企业微信', mail: '邮件', browser: '浏览器',
          dingtalk: '钉钉', feishu: '飞书', scmax: 'Server酱' }[c] || c)).join('、')
      : '跟随板块默认';

    openModal('' +
      '<div class="dw" id="task-drawer">' +
        '<div class="dw-hd"><div class="t"><b>' + esc(t.title || '(未命名任务)') + '</b>' +
          '<span class="sub">' + esc(STATUS[t.status] || '') + ' · ' + esc(t.tag || '其他') +
          (t.due ? ' · ' + esc(dueText(t)) : '') + '</span></div>' +
          '<button type="button" class="dw-x" data-act="close-modal" aria-label="关闭">✕</button></div>' +
        '<div class="dw-body">' +
          '<div class="dw-cols">' +
            '<div class="dw-col">' +
              (t.note ? '<div class="desc-sec"><div class="sec-t">任务描述</div>' +
                '<div class="note-box md">' + mdRender(t.note) + '</div></div>' : '') +
              '<div class="meta-list">' +
                '<div><span class="k">状态</span><div class="v"><span class="pill-st' + stCls + '">' + esc(STATUS[t.status] || '') + '</span></div></div>' +
                '<div class="two">' +
                  '<div><span class="k">优先级</span><div class="v"><span class="prio-badge ' + prioBadgeCls(t.priority) + '">' + esc(t.priority || '中等') + '</span></div></div>' +
                  '<div><span class="k">分类</span><div class="v">' + esc(t.tag || '其他') + '</div></div>' +
                '</div>' +
                '<div class="row3"><span class="k">开始与截止</span><div class="v">' +
                  '<em>开始</em><span>' + taskDateLabel(t.startDate, t.startTime) + '</span>' +
                  '<span class="sep-dot">·</span>' +
                  '<em>截止</em><span>' + taskDateLabel(t.due, t.dueTime) + '</span>' +
                  (overdue ? '<span style="color:var(--bad);font-weight:600">逾期 ' +
                    Math.max(1, Math.round((new Date(todayStr()) - parseD(t.due)) / 86400000)) + ' 天</span>' : '') +
                '</div></div>' +
                '<div class="row3"><span class="k">类型与时长</span><div class="v">' +
                  '<em>类型</em><span>' + esc(t.repeat === 'monthly' ? taskRepeatLabel(t) : '单次任务') + '</span>' +
                  '<span class="sep-dot">·</span>' +
                  '<em>时长</em><span>' + esc(Number(t.duration) > 0 ? Number(t.duration) + ' 分钟' : '不设时长') + '</span>' +
                '</div></div>' +
              '</div>' +
              '<div class="sec-t">子任务 <em>' + subsDone + '/' + subs.length + '</em></div>' +
              (subs.length
                ? '<div class="sub-list">' + subs.map((s, i) =>
                    '<div class="sub-it' + (s.done ? ' done' : '') + '">' +
                    '<span class="bx" data-sub-toggle="' + i + '">✓</span>' +
                    '<div class="sub-main"><span class="st-t">' + esc(s.title || '') + '</span></div></div>').join('') + '</div>'
                : '<div class="note-box" style="color:var(--muted)">没有子任务</div>') +
            '</div>' +
            '<div class="dw-col dw-col-side">' +
              '<div class="sec-t">提醒设置</div>' +
              '<div class="rem">' +
                (t.notify === false
                  ? '<div class="r off"><i>开关</i><b>已关闭 —— 此待办不产生任何推送</b></div>'
                  : '<div class="r"><i>开关</i><b>已开启 · 通知时间 ' + esc(t.notifyTime || '09:00') + '</b></div>' +
                    '<div class="r"><i>渠道</i><b>' + esc(chNames) + '</b></div>') +
                (t.notifyNote ? '<div class="r"><i>通知备注</i><b>' + esc(t.notifyNote) + '</b></div>' : '') +
              '</div>' +
              '<hr class="dw-sep">' +
              '<div class="sec-t">评论与动态 <em id="task-tl-count">' + taskTimelineCount(t) + ' 条</em></div>' +
              '<div class="tk-tl" id="task-tl">' + taskTimelineHtml(t) + '</div>' +
              '<div class="tk-cm-box">' +
                '<textarea id="task-cm-input" rows="2" placeholder="记一笔：这次做了什么…（Ctrl+Enter 发送）"></textarea>' +
                '<button type="button" class="btn new" id="task-cm-send">发送</button>' +
              '</div>' +
              '<div class="ts">创建于 ' + esc(cnDate(String(t.createdAt || '').slice(0, 10)) || '') +
                (t.doneAt ? ' · 完成于 ' + esc(cnDate(t.doneAt)) : '') +
                (t.archivedAt ? ' · 已归档' : '') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="dw-ft">' +
          '<button type="button" class="btn" data-act="task-edit" data-id="' + esc(t.id) + '">编辑</button>' +
          '<button type="button" class="btn new" data-act="task-done-toggle" data-id="' + esc(t.id) + '">' +
            (t.status === 'done' ? '改回未开始' : '标为完成') + '</button>' +
          '<span class="spacer"></span>' +
          '<button type="button" class="btn danger-red" data-act="task-del" data-id="' + esc(t.id) + '">删除任务</button>' +
          '<button type="button" class="btn ghost" data-act="close-modal">关闭</button>' +
        '</div>' +
      '</div>');
    bindTaskDetail(t);
  }

  function bindTaskDetail(t) {
    const body = document.querySelector('#task-drawer .dw-body');
    if (!body) return;
    body.querySelectorAll('[data-sub-toggle]').forEach(bx => {
      bx.addEventListener('click', () => {
        const i = Number(bx.dataset.subToggle);
        const arr = taskSubs(t);
        if (!arr[i]) return;
        const wasDone = arr[i].done;
        arr[i].done = !arr[i].done;
        t.updatedAt = Date.now();     /* D-a/B2：勾子任务也算任务被编辑 */
        save();
        render();
        /* v279：子任务勾选也记一条日志（完成 / 取消完成） */
        taskLogAdd(t.id, 'subtask', { from: wasDone ? 'done' : 'undone', to: arr[i].done ? 'done' : 'undone' });
        /* 就地刷新抽屉：只切本行样式 + 更新计数，不重建 DOM——
           重建会重放 dwIn 滑入动画（「来回展开」根因，v275） */
        const row = bx.closest('.sub-it');
        if (row) row.classList.toggle('done', arr[i].done);
        const cnt = body.querySelector('.sec-t em');
        if (cnt) {
          const done = arr.filter(s => s.done).length;
          cnt.textContent = done + '/' + arr.length;
        }
      });
    });
    bindTaskTimeline(t);
    const tl = document.getElementById('task-tl');
    if (tl) tl.scrollTop = tl.scrollHeight;   /* 打开时滚到最新 */
    taskLogLoad(t.id);
  }

  function taskFormSig() {
    const form = document.getElementById('task-form');
    if (!form) return '';
    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value : '';
    };
    const sw = form.querySelector('[data-role="notify-switch"]');
    const chans = Array.from(form.querySelectorAll('[data-channel]'))
      .filter(c => c.checked).map(c => c.dataset.channel).join(',');
    const subs = Array.from(form.querySelectorAll('.tk-sub')).map(r => {
      const cb = r.querySelector('input');
      const sp = r.querySelector('span');
      return (cb && cb.checked ? '1' : '0') + '|' + (sp ? sp.textContent : '');
    }).join('\n');
    const arr = [get('title'), get('status'), get('tag'), get('priority'),
      get('startDate'), get('startTime'), get('due'), get('dueTime'), get('note'),
      get('duration'), get('repeat'), get('repeatTime'), get('repeatWeekday'), get('repeatDay'),
      get('notifyTime'), get('notifyNote'), sw ? sw.classList.contains('on') : true, chans, subs];
    /* v266：渠道那一项单独拎出来——门检自动取消勾选后，只有它变了，
       不该当成「用户改了东西」去拦关闭。其余任何一项变了照旧拦。 */
    V.taskSigNoChan = JSON.stringify(arr.slice(0, 17).concat(['']).concat(arr.slice(18)));
    return JSON.stringify(arr);
  }

  function isTaskDirty() {
    const form = document.getElementById('task-form');
    if (!form) return false;
    const sig = taskFormSig();
    if (sig === V.taskSnap) return false;
    /* 只有渠道变了 = 门检自动取消勾选造成的，不算未保存改动 */
    if (V.taskSnapNoChan && V.taskSigNoChan === V.taskSnapNoChan) {
      V.taskSnap = sig;
      V.taskSnapNoChan = V.taskSigNoChan;
      return false;
    }
    return true;
  }

  function tryTaskClose() {
    if (!$('#task-form')) { closeModal(); return true; }
    if (confirmPopOpen()) { closeConfirmPop(); return false; }
    const form = document.getElementById('task-form');
    /* v280：改「有改动才拦」——新建态空表单点遮罩/ESC 可直接关；
       填了内容（或编辑态有改动）才提示不关。 */
    if (isTaskDirty()) {
      notify('warn', form.dataset.isNew === '1' ? '新任务还没保存' : '有未保存的修改',
        '点「保存」落定，或点「取消」丢弃');
      return false;
    }
    closeConfirmPop();
    closeModal();
    return true;
  }

  function dtpRangeLabel(s, st, d, dt) {
    const one = ds => {
      const x = parseD(ds);
      return (x.getMonth() + 1) + '月' + x.getDate() + '日 周' + WEEK_CN[x.getDay()];
    };
    if (!s && !d) return '选择日期与时间';
    if (s && d) {
      if (s === d) {
        let t = one(s) + (st ? ' ' + st : '');
        if (dt && dt !== st) t += '–' + dt;
        return t;
      }
      return one(s) + (st ? ' ' + st : '') + ' → ' + one(d) + (dt ? ' ' + dt : '');
    }
    if (s) return '起 ' + one(s) + (st ? ' ' + st : '');
    return '止 ' + one(d) + (dt ? ' ' + dt : '');
  }

  function dtpRangeFieldHtml(startDate, startTime, due, dueTime) {
    const empty = !startDate && !due;
    return '<button type="button" class="dtp-field' + (empty ? ' empty' : '') + '" data-dtp="range">' +
      '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/>' +
      '<path d="M8 3v4M16 3v4M3 10h18"/></svg>' +
      '<span class="v">' + dtpRangeLabel(startDate, startTime, due, dueTime) + '</span></button>';
  }

  function dtpRangeRefresh(form) {
    const g = n => { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value : ''; };
    const btn = form.querySelector('[data-dtp="range"]');
    if (!btn) return;
    const s = g('startDate'), st = g('startTime'), d = g('due'), dt = g('dueTime');
    btn.querySelector('.v').textContent = dtpRangeLabel(s, st, d, dt);
    btn.classList.toggle('empty', !s && !d);
  }

  function renderTaskEdit(task, presetStatus) {
    const isNew = !task;
    const today = todayStr();
    const t = task || {
      title: '', note: '', tag: '健康', priority: '普通',
      status: presetStatus || 'todo', startDate: today, due: today, dueTime: '',
      repeat: 'none', repeatTime: '20:00',
      repeatWeekday: parseD(today).getDay(), repeatDay: parseD(today).getDate(),
      startTime: '', duration: 0
    };
    const tagOpts = Object.keys(TAGS).map(k =>
      '<option value="' + k + '"' + (t.tag === k ? ' selected' : '') + '>' + k + '</option>').join('');
    const prioOpts = Object.keys(PRIO).map(k =>
      '<option value="' + k + '"' + ((t.priority || '普通') === k ? ' selected' : '') + '>' + k + '</option>').join('');
    const statusOpts = STATUS_ORDER.map(k =>
      '<option value="' + k + '"' + (t.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>').join('');
    const repeat = t.repeat === 'monthly' ? 'monthly' : 'none';
    const dueD = t.due && /^\d{4}-\d{2}-\d{2}$/.test(String(t.due)) ? parseD(t.due) : new Date();
    const repeatDay = Number.isFinite(Number(t.repeatDay)) ? clamp(Number(t.repeatDay), 1, 31) : dueD.getDate();

    openModal('' +
      '<div class="dw dw-task-edit" id="task-drawer">' +
        '<div class="dw-hd"><div class="t"><b>' + (isNew ? '新建任务' : '编辑任务') + '</b>' +
          '<span class="sub">' + esc(STATUS[t.status] || '') + ' · ' + esc(t.tag || '其他') + '</span></div>' +
          '<button type="button" class="dw-x" data-act="close-modal" aria-label="关闭">✕</button></div>' +
        '<div class="dw-body">' +
          '<form class="task-sheet" id="task-form" data-keep-open="1" data-id="' + esc(t.id || '') + '" data-is-new="' + (isNew ? '1' : '0') + '">' +
            '<input class="tk-title" name="title" required maxlength="80" value="' + esc(t.title) + '" placeholder="要做什么？">' +
            '<div class="sec-t">任务描述 <em><button type="button" class="md-toggle" data-act="task-md-toggle">预览</button></em></div>' +
            mdToolbarHtml() +
            '<label class="field dw-note"><textarea class="tk-note" name="note" rows="3" maxlength="300" placeholder="可选，写清背景、范围或验收标准">' + esc(t.note || '') + '</textarea></label>' +
            '<div class="md-preview" id="task-md-preview" hidden></div>' +
            '<div class="tk-props2">' +
              '<label class="field full"><span>状态</span><select name="status">' + statusOpts + '</select></label>' +
              '<label class="field"><span>优先级</span><select name="priority">' + prioOpts + '</select></label>' +
              '<label class="field"><span>分类</span><select name="tag">' + tagOpts + '</select></label>' +
              '<label class="field full"><span>时间范围</span>' +
                dtpRangeFieldHtml(t.startDate, t.startTime, t.due, t.dueTime) +
                '<input type="hidden" name="startDate" value="' + esc(t.startDate || '') + '">' +
                '<input type="hidden" name="startTime" value="' + esc(t.startTime || '') + '">' +
                '<input type="hidden" name="due" value="' + esc(t.due || '') + '">' +
                '<input type="hidden" name="dueTime" value="' + esc(t.dueTime || '') + '">' +
              '</label>' +
              '<label class="field"><span>任务类型</span><select name="repeat" id="task-repeat">' +
                '<option value="none"' + (repeat === 'none' ? ' selected' : '') + '>单次任务</option>' +
                '<option value="monthly"' + (repeat === 'monthly' ? ' selected' : '') + '>每月重复</option>' +
              '</select></label>' +
              '<label class="field"><span>时长</span><select name="duration">' +
                [[0, '不设时长'], [30, '30 分钟'], [60, '1 小时'], [90, '1.5 小时'], [120, '2 小时'], [180, '3 小时']]
                  .map(pair => '<option value="' + pair[0] + '"' +
                    ((Number(t.duration) || 0) === pair[0] ? ' selected' : '') + '>' + pair[1] + '</option>').join('') +
              '</select></label>' +
              '<label class="field full" data-repeat-field data-repeat-for="monthly"><span>每月几号</span><input type="number" name="repeatDay" min="1" max="31" value="' + repeatDay + '"></label>' +
            '</div>' +
            '<div class="tk-quick"><span class="muted-sm">快选截止：</span>' +
              '<button type="button" class="chip" data-due-quick="tomorrow">明日</button>' +
              '<button type="button" class="chip" data-due-quick="3">三日</button>' +
              '<button type="button" class="chip" data-due-quick="week">一周</button></div>' +
            '<div class="tk-sec">' +
              '<div class="tk-sec-head"><b>子任务</b><em data-sub-count>0/0</em><span class="line"></span></div>' +
              '<div class="tk-subs" data-sub-list>' + taskSubsHtml(t) + '</div>' +
              '<div class="tk-sub-add"><span>+</span><input type="text" maxlength="80" placeholder="添加子任务，回车确认" data-sub-input></div>' +
            '</div>' +
            '<hr class="dw-sep">' +
            '<details class="tk-fold"' + (taskFoldOpen(t) ? ' open' : '') + '>' +
              '<summary>🔔 提醒 <span class="muted-sm">总开关 · 渠道 · 时间 · 备注（默认收起，点开编辑）</span></summary>' +
              switchRowHtml(t.notify !== false, '总开关 · 关掉后此待办不产生任何推送') +
              gtitleHtml('渠道与备注', '') +
              '<div class="field"><span>通知渠道 <span class="newtag">新</span></span>' +
                '<div class="chan-row">' +
                  [['wecom','企业微信'],['mail','邮件'],['browser','浏览器'],
                   ['dingtalk','钉钉'],['feishu','飞书'],['scmax','Server酱']].map(function (c) {
                    const cur = (t.notifyPlan && Array.isArray(t.notifyPlan.channels)) ? t.notifyPlan.channels : [];
                    return '<label><input type="checkbox" data-channel="' + c[0] + '"' +
                      (cur.length ? (cur.indexOf(c[0]) >= 0 ? ' checked' : '')
                                  : (c[0] === 'wecom' || c[0] === 'browser' ? ' checked' : '')) + '> ' + c[1] + '</label>';
                  }).join('') +
                '</div>' +
                '<div class="hint">与通知路由的板块开关取交集——两边都开才会发；不勾任何渠道时回落板块默认（即现状）</div>' +
              '</div>' +
              '<label class="field"><span>通知时间</span><input type="time" name="notifyTime" value="' + esc(t.notifyTime || '09:00') + '"></label>' +
              '<label class="field"><span>通知备注</span><input name="notifyNote" maxlength="60" value="' + esc(t.notifyNote || '') + '" placeholder="可选，随通知一起发送"></label>' +
              '<p class="hint" style="margin:10px 0 0">重复任务完成后会自动生成下一次待办；通知在「通知时间」发送，仅当天到期才提醒。每月遇到小月时取当月最后一天。</p>' +
            '</details>' +
            '<div class="modal-actions">' +
              (isNew ? '' : '<button type="button" class="btn danger-red" data-act="task-del" data-id="' + esc(t.id) + '">删除任务</button>') +
              '<span class="spacer"></span>' +
              '<button type="button" class="btn ghost" data-act="task-cancel">取消</button>' +
              '<button type="submit" class="btn new">保存</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>');

    bindTaskSubs(document.getElementById('task-form'));
    bindTaskDrawer();
    V.taskSnap = taskFormSig();
    V.taskSnapNoChan = V.taskSigNoChan;
  }

  function bindTaskDrawer() {
    const form = document.getElementById('task-form');
    if (!form) return;
    /* 抽屉的遮罩点击走 tryTaskClose（openModal 对 data-keep-open 弹窗不注册遮罩关闭） */
    const bd = document.querySelector('#modal-root .modal-backdrop');
    if (bd) bd.addEventListener('mousedown', e => { if (e.target === bd) tryTaskClose(); });
    /* 时间范围：一个面板同时改开始与截止（v287） */
    const rangeBtn = form.querySelector('[data-dtp="range"]');
    if (rangeBtn) {
      rangeBtn.addEventListener('click', () => {
        const g = n => form.querySelector('[name="' + n + '"]').value;
        openTaskDtp(rangeBtn, g('startDate'), g('startTime'), g('due'), g('dueTime'), function (v) {
          form.querySelector('[name="startDate"]').value = v.start || '';
          form.querySelector('[name="startTime"]').value = v.startTime || '';
          form.querySelector('[name="due"]').value = v.due || '';
          form.querySelector('[name="dueTime"]').value = v.dueTime || '';
          dtpRangeRefresh(form);
          /* 开始时间走了隐藏 input：手动派发 input，让「通知时间自动跟随」照常工作 */
          if (v.startTime) {
            const st = form.querySelector('[name="startTime"]');
            if (st) st.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
      });
    }
    /* 快选只改了隐藏 due：按钮标签跟着刷新 */
    form.querySelectorAll('[data-due-quick]').forEach(chip => {
      chip.addEventListener('click', () => setTimeout(() => dtpRangeRefresh(form), 0));
    });
    /* 任务描述「预览」切换走 ACTIONS 的 task-md-toggle（与 md-ins 同一批委托） */
  }

  function dtpSlots(dateStr) {
    const out = [], step = 15, endMin = 23 * 60 + 45;
    let startMin = 0;
    if (dateStr === todayStr()) {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      startMin = Math.ceil((nowMin + 1) / 30) * 30;   /* 严格晚于此刻的整半点 */
      if (startMin > endMin) startMin = endMin;
    }
    for (let tm = startMin; tm <= endMin; tm += step) {
      out.push(('0' + Math.floor(tm / 60)).slice(-2) + ':' + ('0' + tm % 60).slice(-2));
    }
    if (!out.length) out.push('23:45');
    return out;
  }

  function dtpNextHalf() {
    const now = new Date();
    let s = Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30;
    const endMin = 23 * 60 + 45;
    if (s > endMin) s = endMin;
    return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2);
  }

  function dtpOneDay(ds) {
    const d = parseD(ds);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + WEEK_CN[d.getDay()];
  }

  function dtpPanelDateText() {
    const S = dtpState;
    if (S.mode === 'single') {
      const one = S.tgt === 'start' ? S.start : S.end;
      return one ? dtpOneDay(one) : '选择日期';
    }
    if (!S.start) return S.end ? '选择开始日 → ' + dtpOneDay(S.end) : '选择日期';
    if (!S.end) return dtpOneDay(S.start) + ' → 选择截止日';
    if (S.start === S.end) return dtpOneDay(S.start) + ' · 当天';
    return dtpOneDay(S.start) + ' → ' + dtpOneDay(S.end);
  }

  function dtpTimeVal() { return dtpState.tgt === 'start' ? dtpState.ts : dtpState.te; }

  function dtpSetTimeVal(v) { if (dtpState.tgt === 'start') dtpState.ts = v; else dtpState.te = v; }

  function dtpIsCross() { const S = dtpState; return !!(S.start && S.end && S.start !== S.end); }

  function dtpSyncEndTime() {
    const S = dtpState;
    if (dtpIsCross() && S.ts && !S.te) S.te = S.ts;
  }

  function ensureDtpEl() {
    if (V.dtpEl) return V.dtpEl;
    V.dtpEl = document.createElement('div');
    V.dtpEl.className = 'dtp rng';
    V.dtpEl.innerHTML =
      '<div class="dtp-range-top">' +
        '<div class="dtp-date-box" data-dtp-datebox>' +
          '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/>' +
          '<path d="M8 3v4M16 3v4M3 10h18"/></svg>' +
          '<span class="v"></span>' +
        '</div>' +
        '<div class="dtp-time-box" data-dtp-timebox>' +
          '<button type="button" class="dtp-time-tag" data-dtp-tag title="切换开始 / 截止时刻">起</button>' +
          '<input class="dtp-time-in" data-dtp-time maxlength="5" inputmode="numeric" autocomplete="off" placeholder="--:--">' +
          '<div class="dtp-tl" data-dtp-tl></div>' +
        '</div>' +
      '</div>' +
      '<div class="dtp-mh"><button type="button" data-dtp-nav="-1">‹</button>' +
        '<span class="m"></span><button type="button" data-dtp-nav="1">›</button></div>' +
      '<div class="dtp-grid rng" data-dtp-grid></div>' +
      '<div class="dtp-ft">' +
        '<button type="button" class="dtp-mode-btn" data-dtp-mode>切换为单日</button>' +
        '<button type="button" class="btn ghost" data-dtp-clear>清除</button>' +
        '<button type="button" class="btn new" data-dtp-ok>确定</button>' +
      '</div>';
    document.body.appendChild(V.dtpEl);
    bindDtpEl();
    return V.dtpEl;
  }

  function bindDtpEl() {
    const el = V.dtpEl;
    const tin = el.querySelector('[data-dtp-time]');

    el.addEventListener('click', e => {
      const nav = e.target.closest('[data-dtp-nav]');
      if (nav) {
        dtpState.m += Number(nav.dataset.dtpNav);
        if (dtpState.m < 0) { dtpState.m = 11; dtpState.y--; }
        if (dtpState.m > 11) { dtpState.m = 0; dtpState.y++; }
        renderTaskDtp(); return;
      }
      const day = e.target.closest('[data-day]');
      if (day) { dtpPickDay(day.dataset.day); renderTaskDtp(); return; }
      if (e.target.closest('[data-dtp-tag]')) {
        dtpState.tgt = dtpState.tgt === 'start' ? 'end' : 'start';
        if (dtpState.tgt === 'end') dtpSyncEndTime();
        renderTaskDtp(); openDtpTl(); tin.focus(); return;
      }
      if (e.target.closest('[data-dtp-mode]')) {
        dtpState.mode = dtpState.mode === 'range' ? 'single' : 'range';
        dtpState.hover = '';
        closeDtpTl(); renderTaskDtp(); return;
      }
      const slot = e.target.closest('[data-t]');
      if (slot) {
        dtpSetTimeVal(slot.dataset.t);
        renderTaskDtp(); closeDtpTl(); return;
      }
      if (e.target.closest('[data-dtp-ok]')) { dtpConfirm(); return; }
      if (e.target.closest('[data-dtp-clear]')) {
        /* 清除是明确动作：直接清空四个字段并关闭（与原 dtp 的清除一致） */
        if (dtpCb) dtpCb({ start: '', startTime: '', due: '', dueTime: '' });
        closeTaskDtp();
        return;
      }
    });

    el.addEventListener('mouseover', e => {
      const S = dtpState;
      if (S.mode !== 'range' || S.end || !S.start) return;
      const day = e.target.closest('[data-day]');
      if (!day) return;
      if (S.hover !== day.dataset.day) { S.hover = day.dataset.day; renderTaskDtp(); }
    });
    el.addEventListener('mouseleave', () => {
      if (dtpState.hover) { dtpState.hover = ''; renderTaskDtp(); }
    });

    tin.addEventListener('focus', openDtpTl);
    tin.addEventListener('click', openDtpTl);
    tin.addEventListener('input', () => { openDtpTl(); renderDtpTimeList(true); });
    tin.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); dtpApplyTimeInput(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); dtpStepTime(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); dtpStepTime(-1); }
      else if (e.key === 'Escape') { closeDtpTl(); tin.blur(); }
    });
    tin.addEventListener('blur', () => {
      setTimeout(() => { if (!dtpTlOpen) tin.value = dtpTimeVal() || ''; }, 120);
    });

    /* 点面板外收起时间下拉（面板本身不关，等用户点确定/关闭） */
    document.addEventListener('click', e => {
      if (!e.target.closest('.dtp-time-box')) closeDtpTl();
    });
  }

  function dtpPickDay(ds) {
    const S = dtpState;
    if (S.mode === 'single') {
      if (S.tgt === 'start') { S.start = ds; S.end = ''; }
      else { S.end = ds; S.start = ''; }
      S.hover = '';
      return;
    }
    if (!S.start || (S.start && S.end)) { S.start = ds; S.end = ''; S.hover = ''; return; }
    if (ds < S.start) {
      /* 逆序：不允许成区间，但也不能把人卡死——转成新的开始日，等用户选截止 */
      notify('warn', '截止日不能早于开始日', '已把 ' + dtpOneDay(ds) + ' 设为新的开始日');
      S.start = ds;
      S.end = '';
      S.hover = '';
      return;
    }
    S.end = ds;
    S.hover = '';
    if (S.start !== S.end) dtpSyncEndTime();
  }

  function dtpConfirm() {
    const S = dtpState;
    if (S.start && S.end && S.start > S.end) {
      notify('warn', '开始日不能晚于截止日', '请重新选择截止日');
      return;
    }
    if (dtpCb) {
      dtpCb({
        start: S.start || '',
        startTime: S.start ? (S.ts || '') : '',
        due: S.end || '',
        dueTime: S.end ? (S.te || '') : ''
      });
    }
    closeTaskDtp();
  }

  function renderDtpTimeList(useFilter) {
    const el = ensureDtpEl();
    const box = el.querySelector('[data-dtp-tl]');
    const tin = el.querySelector('[data-dtp-time]');
    const raw = useFilter ? tin.value.replace(/[^\d:]/g, '') : '';
    const all = dtpSlots(dtpState.start || dtpState.end || todayStr());
    const cur = dtpTimeVal();
    let list = all;
    if (raw) {
      const key = raw.replace(':', '');
      list = all.filter(t => t.replace(':', '').indexOf(key) === 0 || t.indexOf(raw) === 0);
    }
    if (!list.length) {
      box.innerHTML = '<div class="dtp-tl-empty">没有匹配的时刻</div>';
      return;
    }
    box.innerHTML = list.map(t =>
      '<button type="button" data-t="' + t + '"' + (t === cur ? ' class="sel"' : '') + '>' + t + '</button>').join('');
    const sel = box.querySelector('button.sel');
    if (sel) {
      const top = sel.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      box.scrollTop = Math.max(0, top - box.clientHeight / 2 + sel.offsetHeight / 2);
    } else {
      box.scrollTop = 0;
    }
  }

  function openDtpTl() {
    if (!V.dtpEl) return;
    dtpTlOpen = true;
    V.dtpEl.querySelector('[data-dtp-tl]').classList.add('on');
    V.dtpEl.querySelector('[data-dtp-timebox]').classList.add('on');
    renderDtpTimeList(false);
  }

  function closeDtpTl() {
    dtpTlOpen = false;
    if (!V.dtpEl) return;
    V.dtpEl.querySelector('[data-dtp-tl]').classList.remove('on');
    V.dtpEl.querySelector('[data-dtp-timebox]').classList.remove('on');
  }

  function dtpApplyTimeInput() {
    const tin = V.dtpEl.querySelector('[data-dtp-time]');
    let v = tin.value.trim().replace(/[^\d:]/g, '');
    if (!v) { dtpSetTimeVal(''); renderTaskDtp(); closeDtpTl(); return; }
    if (v.indexOf(':') < 0 && v.length === 4) v = v.slice(0, 2) + ':' + v.slice(2);
    if (/^\d:\d{2}$/.test(v)) v = '0' + v;
    if (/^\d{2}:\d$/.test(v)) v = v + '0';
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(v)) {
      notify('warn', '时间格式是 HH:MM', '例如 18:30');
      tin.value = dtpTimeVal() || '';
      return;
    }
    dtpSetTimeVal(v);
    tin.value = v;
    renderTaskDtp();
    closeDtpTl();
  }

  function dtpStepTime(dir) {
    const all = dtpSlots(dtpState.start || dtpState.end || todayStr());
    let i = all.indexOf(dtpTimeVal());
    if (i < 0) i = dir > 0 ? -1 : all.length;
    const n = Math.min(all.length - 1, Math.max(0, i + dir));
    dtpSetTimeVal(all[n]);
    renderTaskDtp();
    openDtpTl();
  }

  function renderTaskDtp() {
    const el = ensureDtpEl();
    const S = dtpState;

    el.querySelector('.dtp-date-box .v').textContent = dtpPanelDateText();
    el.querySelector('.dtp-date-box').classList.toggle('empty', !(S.start || S.end));
    el.querySelector('[data-dtp-mode]').textContent = S.mode === 'single' ? '切换为范围' : '切换为单日';
    el.querySelector('[data-dtp-tag]').textContent = S.tgt === 'start' ? '起' : '止';
    const tin = el.querySelector('[data-dtp-time]');
    if (document.activeElement !== tin) tin.value = dtpTimeVal() || '';

    el.querySelector('.dtp-mh .m').textContent = DTP_MONTH_CN[S.m] + ' ' + S.y;

    let lo = '', hi = '', preview = false;
    if (S.mode === 'range') {
      if (S.start && S.end) {
        lo = S.start < S.end ? S.start : S.end;
        hi = S.start < S.end ? S.end : S.start;
      } else if (S.start && S.hover) {
        preview = true;
        lo = S.start < S.hover ? S.start : S.hover;
        hi = S.start < S.hover ? S.hover : S.start;
      }
    }
    const oneDay = S.mode === 'single' ? (S.tgt === 'start' ? S.start : S.end) : '';

    const first = new Date(S.y, S.m, 1);
    const offset = (first.getDay() + 6) % 7;               /* 周一为一周起点 */
    const start = new Date(S.y, S.m, 1 - offset);
    let html = ['一', '二', '三', '四', '五', '六', '日'].map(w => '<div class="wd">' + w + '</div>').join('');
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const ds = fmt(d);
      let cls = 'd';
      if (d.getMonth() !== S.m) cls += ' out';
      if (ds === todayStr()) cls += ' today';
      if (i % 7 === 0) cls += ' wk-s';   /* 行首（周一） */
      if (i % 7 === 6) cls += ' wk-e';   /* 行末（周日） */
      if (S.mode === 'single') {
        if (ds === oneDay) cls += ' rng-one';
      } else {
        if (ds === S.start) cls += ' rng-s';
        if (S.end && ds === S.end) cls += ' rng-e';
        if (lo && hi && ds > lo && ds < hi) cls += ' rng-in';
        if (preview && (ds === lo || ds === hi) && ds !== S.start) cls += ' rng-he';
      }
      html += '<button type="button" class="' + cls + '" data-day="' + ds + '">' + d.getDate() + '</button>';
    }
    el.querySelector('[data-dtp-grid]').innerHTML = html;
    if (dtpTlOpen) renderDtpTimeList(false);
  }

  function openTaskDtp(anchor, s, st, d, dt, cb) {
    const el = ensureDtpEl();
    V.dtpAnchor = anchor;
    dtpCb = cb;
    const S = dtpState;
    S.start = s || '';
    S.end = d || '';
    S.ts = st || '';
    S.te = dt || '';
    /* 两端都有 → 范围；只有一端 → 单日；都没有 → 默认范围（点两下选区间） */
    S.mode = (S.start && S.end) ? 'range' : ((S.start || S.end) ? 'single' : 'range');
    S.tgt = S.start ? 'start' : (S.end ? 'end' : 'start');
    S.hover = '';
    if (!S.ts) S.ts = dtpNextHalf();                 /* 自动填充 */
    if (S.mode === 'range' && S.start !== S.end) dtpSyncEndTime();
    const base = parseD(S.start || S.end || todayStr()) || new Date();
    S.y = base.getFullYear();
    S.m = base.getMonth();
    closeDtpTl();
    renderTaskDtp();
    el.classList.add('on');
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth || 356;
    const h = el.offsetHeight || 420;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  function closeTaskDtp() {
    if (V.dtpEl) V.dtpEl.classList.remove('on');
    closeDtpTl();
  }

  /* D-a/B1：任务墓碑的最小实现。index.html 的 softDel / softRestore 在 L0，
     没有跨文件注入，这里按同一口径重写一份（deletedAt / updatedAt 都是毫秒数字）。 */
  function taskTomb(id, on) {
    const i = LB.state.tasks.findIndex(x => x.id === id);
    if (i < 0) return false;
    const rec = Object.assign({}, LB.state.tasks[i], { updatedAt: Date.now() });
    if (on) rec.deletedAt = rec.updatedAt;
    else delete rec.deletedAt;
    LB.state.tasks[i] = rec;
    return true;
  }

  function deleteTaskWithUndo(id) {
    const idx = LB.state.tasks.findIndex(x => x.id === id);
    if (idx < 0) return;
    const t = LB.state.tasks[idx];
    /* D-a/B1：打墓碑不真删——一端删掉、另一端还持旧副本时，纯按 id 并集的
       合并会把任务复活。撤销只需清墓碑（记录本体一直在，位置也不会跳）。 */
    taskTomb(id, true);
    save();
    if ($('#task-drawer')) closeModal();   /* 详情态 / 编辑态都要关抽屉 */
    render();
    notify('ok', '任务已删除', '「' + (t.title || '') + '」已移出看板', {
      life: 5000,
      act: {
        label: '撤销',
        fn: function () {
          const j = LB.state.tasks.findIndex(x => x.id === id);
          if (j < 0 || !LB.state.tasks[j].deletedAt) return;   /* 已恢复过就不再动 */
          taskTomb(id, false);
          save();
          render();
          notify('info', '已恢复', '「' + (t.title || '') + '」已回到「' + STATUS[t.status] + '」列');
        }
      }
    });
  }

  function saveTaskForm(form) {
    const id = form.dataset.id || '';
    const get = n => {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const title = get('title');
    if (!title) return;
    /* v287：开始日不能晚于截止日——面板已拦，这里兜底（防手改隐藏字段/导入数据） */
    const sdRaw = get('startDate'), dueRawChk = get('due');
    if (/^\d{4}-\d{2}-\d{2}$/.test(sdRaw) && /^\d{4}-\d{2}-\d{2}$/.test(dueRawChk) && sdRaw > dueRawChk) {
      notify('warn', '开始日不能晚于截止日', '请调整时间范围后再保存');
      return;
    }
    const repeatTimeRaw = get('repeatTime');
    const repeatTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(repeatTimeRaw) ? repeatTimeRaw : '20:00';
    const notifyTimeRaw = get('notifyTime');
    const notifyTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(notifyTimeRaw) ? notifyTimeRaw : '09:00';
    const startTimeRaw = get('startTime');
    const startTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(startTimeRaw) ? startTimeRaw : '';
    const durRaw = parseInt(get('duration'), 10);
    const duration = (Number.isFinite(durRaw) && durRaw >= 15 && durRaw <= 720)
      ? Math.round(durRaw / 15) * 15 : 0;
    const repeatRaw = get('repeat');
    const repeat = repeatRaw === 'monthly' ? 'monthly' : 'none';
    const due = get('due') || (repeat !== 'none' ? todayStr() : '');
    const dueD = due && /^\d{4}-\d{2}-\d{2}$/.test(due) ? parseD(due) : new Date();
    const wdVal = parseInt(get('repeatWeekday'), 10);
    const rdVal = parseInt(get('repeatDay'), 10);
    const repeatWeekday = Number.isFinite(wdVal) ? clamp(wdVal, 0, 6) : dueD.getDay();
    const repeatDay = Number.isFinite(rdVal) ? clamp(rdVal, 1, 31) : dueD.getDate();
    /* 子任务从 DOM 收：新增的行没有 id，这里补一个；保存时整组替换 */
    const subRows = Array.from(form.querySelectorAll('.tk-sub')).map(function (row, i) {
      const cb = row.querySelector('input');
      const sp = row.querySelector('span');
      return {
        id: row.getAttribute('data-sid') || ('sub_' + Date.now().toString(36) + '_' + i),
        title: (sp ? sp.textContent : '').trim(),
        done: !!(cb && cb.checked)
      };
    }).filter(function (x) { return x.title !== ''; });

    const payload = {
      title: title,
      note: get('note'),
      subtasks: subRows,
      status: get('status') || 'todo',
      tag: get('tag') || '其他',
      priority: get('priority') || '普通',
      /* v286：允许「只设截止」——空串表示明确不设开始，不再兜底成创建日 */
      startDate: (function () {
        const v = get('startDate');
        return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
      })(),
      dueTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(get('dueTime')) ? get('dueTime') : '',
      due: due,
      repeat: repeat,
      repeatTime: repeatTime,
      repeatWeekday: repeatWeekday,
      repeatDay: repeatDay,
      notify: (function () {
        const sw = document.querySelector('#task-form [data-role="notify-switch"]');
        return sw ? sw.classList.contains('on') : true;
      })(),
      /* v261：空勾也写进去——空数组 = 「此条一个渠道都不走」（陛下定） */
      notifyPlan: (function () {
        const form = document.getElementById('task-form');
        const cs = form ? [...form.querySelectorAll('[data-channel]')].filter(c => c.checked).map(c => c.dataset.channel) : [];
        return { channels: cs };
      })(),
      notifyTime: notifyTime,
      notifyNote: get('notifyNote'),
      startTime: startTime,
      duration: duration,
      /* D-a/B2：任务级 updatedAt（全站原来没有这个戳，合并只能永远「云端为主」）。
         新建与编辑共用这份 payload，两条路径一次覆盖。 */
      updatedAt: Date.now()
    };
    if (id) {
      const t = LB.state.tasks.find(x => x.id === id);
      if (t) {
        const oldStatus = t.status;
        const wasDone = t.status === 'done';
        if (!wasDone && payload.status === 'done') t.prevStatus = t.status;
        Object.assign(t, payload);
        if (payload.status === 'done' && !wasDone) {
          t.doneAt = todayStr();
          completeRecurringTask(t, t.doneAt);
        }
        if (payload.status !== 'done' && wasDone) {
          t.doneAt = null;
          uncompleteRecurringTask(t);
        }
        if (payload.status !== 'done') t.doneAt = null;
        /* v276：日志——状态变了记 status，否则记「修改过」（不记字段明细） */
        if (payload.status !== oldStatus) taskLogAdd(t.id, 'status', { from: oldStatus, to: payload.status });
        else taskLogAdd(t.id, 'update');
      }
    } else {
      const t = Object.assign({ id: uid(), createdAt: new Date().toISOString(), doneAt: null, repeatNextId: '', repeatFrom: '' }, payload);
      if (t.status === 'done') {
        t.doneAt = todayStr();
        completeRecurringTask(t, t.doneAt);
      }
      LB.state.tasks.unshift(t);
      taskLogAdd(t.id, 'create');
    }
    save();
    render();
    /* 预览定稿：保存后回详情视图，不直接关抽屉（关闭交给底栏「关闭」/✕/ESC）。
       新建任务 unshift 在 tasks[0]，编辑任务按 id 找回。 */
    const saved = id ? LB.state.tasks.find(x => x.id === id) : (LB.alive.tasks()[0] || null);
    notify('ok', id ? '已保存' : '任务已创建', id ? '' : '「' + title + '」已加入看板');
    if (saved) taskModal(saved); else closeModal();
  }

  function completeRecurringTask(t, date) {
    if (!t || t.repeat !== 'monthly') return null;
    if (t.repeatNextId) {
      const existing = LB.state.tasks.find(x => x.id === t.repeatNextId);
      if (existing) {
        /* D-a/B1：上一条被删成墓碑时不复用那条「死的」，先清墓碑再返回 */
        if (existing.deletedAt) taskTomb(existing.id, false);
        return existing;
      }
    }
    const base = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? date : (t.doneAt || todayStr());
    const dueBase = t.due && t.due > base ? t.due : base;
    const dueDate = parseD(dueBase);
    const repeatWeekday = Number.isFinite(Number(t.repeatWeekday)) ? clamp(Number(t.repeatWeekday), 0, 6) : dueDate.getDay();
    const repeatDay = Number.isFinite(Number(t.repeatDay)) ? clamp(Number(t.repeatDay), 1, 31) : dueDate.getDate();
    const nextDue = nextRepeatDate(dueBase, t.repeat, repeatWeekday, repeatDay);
    const nowMs = Date.now();
    /* F2 · C4 裁定 G：复制清单（深拷贝；subtasks 新 id + done=false；comments 新 id 保内容/顺序） */
    const copySubs = (Array.isArray(t.subtasks) ? t.subtasks : [])
      .filter(x => x && typeof x === 'object' && String(x.title || '').trim() !== '')
      .map(x => ({ id: uid(), title: String(x.title).slice(0, 80), done: false }));
    const copyComments = (Array.isArray(t.comments) ? t.comments : [])
      .filter(x => x && typeof x === 'object' && String(x.text || '').trim() !== '')
      .map(x => ({
        id: uid(),
        text: String(x.text).slice(0, 2000),
        at: String(x.at || ''),
        updatedAt: String(x.updatedAt || '')
      }));
    let copyPlan = null;
    if (t.notifyPlan && typeof t.notifyPlan === 'object') {
      const np = sanitizeNotifyPlan(t.notifyPlan);
      if (np && Array.isArray(np.channels)) copyPlan = { channels: np.channels.slice() };
    }
    const next = {
      id: uid(),
      title: t.title,
      note: t.note || '',
      subtasks: copySubs,
      comments: copyComments,
      tag: t.tag || '其他',
      priority: t.priority || '中等',
      status: 'todo',
      due: nextDue,
      startDate: nextDue,
      dueTime: t.dueTime || '',
      startTime: t.startTime || '',
      duration: Number.isFinite(Number(t.duration)) ? Number(t.duration) : 0,
      repeat: t.repeat,
      repeatTime: t.repeatTime || '20:00',
      repeatWeekday: repeatWeekday,
      repeatDay: repeatDay,
      repeatFrom: t.id,
      repeatNextId: '',
      notify: t.notify !== false,
      notifyTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.notifyTime || '')) ? String(t.notifyTime) : '09:00',
      notifyNote: String(t.notifyNote || ''),
      createdAt: new Date().toISOString(),
      updatedAt: nowMs,
      repeatGenAt: nowMs,
      doneAt: null,
      prevStatus: ''
    };
    if (copyPlan) next.notifyPlan = copyPlan;
    t.repeatNextId = next.id;
    LB.state.tasks.unshift(next);
    return next;
  }

  function uncompleteRecurringTask(t) {
    if (!t) return;
    let nextId = t.repeatNextId;
    if (!nextId) {
      const generated = LB.state.tasks.find(x => x.repeatFrom === t.id && !x.deletedAt);
      nextId = generated ? generated.id : '';
    }
    if (!nextId) return;
    const next = LB.state.tasks.find(x => x.id === nextId);
    if (!next) { t.repeatNextId = ''; return; }
    /* F2 · C4 裁定 G：下一条若已被用户改动过（status !== 'todo' 或 updatedAt > repeatGenAt）→ 保留，
       只解除与父任务的联动（清 next.repeatFrom / t.repeatNextId），不再打墓碑 */
    const edited = next.status !== 'todo'
      || (!!next.repeatGenAt && Number(next.updatedAt) > Number(next.repeatGenAt));
    if (edited) {
      next.repeatFrom = '';
      t.repeatNextId = '';
      return;
    }
    /* D-a/B1：取消完成时把「自动生成的下一条」打成墓碑，不再真删
       （真删的话另一端的旧副本会把它复活成一张凭空多出来的待办） */
    taskTomb(next.id, true);
    t.repeatNextId = '';
  }

  /* ============================================================
     宿主注入
     ------------------------------------------------------------
     7 个双向 accessor 的 setter 必须真给：缺 setter 时 `V.x = v` 会静默落到空处，
     表现为「打开抽屉日志不回填 / 改了字段不提示未保存 / 拖动卡片乱飞」——都不报错。
     ============================================================ */
  function init(host) {
    if (!host) throw new Error('LB.ui.task.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.task.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] == null) {
        throw new Error('LB.ui.task.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.task.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.task.init：' + k + ' 缺 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, {
        get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true
      });
    }
    archivedTasks = host.archivedTasks;
    closeConfirmPop = host.closeConfirmPop;
    closeModal = host.closeModal;
    cloudApi = host.cloudApi;
    cnDate = host.cnDate;
    confettiDone = host.confettiDone;
    confirmPopOpen = host.confirmPopOpen;
    dueText = host.dueText;
    gtitleHtml = host.gtitleHtml;
    liveTasks = host.liveTasks;
    mdInlineAll = host.mdInlineAll;
    mdRender = host.mdRender;
    mdToolbarHtml = host.mdToolbarHtml;
    nextRepeatDate = host.nextRepeatDate;
    notify = host.notify;
    openModal = host.openModal;
    render = host.render;
    sanitizeNotifyPlan = host.sanitizeNotifyPlan;
    save = host.save;
    switchRowHtml = host.switchRowHtml;
    taskRepeatLabel = host.taskRepeatLabel;
    MONTH_CN = host.MONTH_CN;
    PRIO = host.PRIO;
    STATUS = host.STATUS;
    STATUS_ORDER = host.STATUS_ORDER;
    TAGS = host.TAGS;
    WEEK_CN = host.WEEK_CN;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.task = {
    init: init,
    fxReduced: fxReduced,
    taskFxRun: taskFxRun,
    taskRow: taskRow,
    boardDayLabel: boardDayLabel,
    boardMdText: boardMdText,
    boardMiniCalHtml: boardMiniCalHtml,
    boardUpcomingHtml: boardUpcomingHtml,
    taskDetailHtml: taskDetailHtml,
    taskSubsBar: taskSubsBar,
    taskStub: taskStub,
    taskCard: taskCard,
    taskPool: taskPool,
    taskStats: taskStats,
    taskStatsPanel: taskStatsPanel,
    viewBoard: viewBoard,
    bindBoardContext: bindBoardContext,
    clearDropMarks: clearDropMarks,
    archiveTask: archiveTask,
    unarchiveTask: unarchiveTask,
    archiveModal: archiveModal,
    taskArchViewModal: taskArchViewModal,
    dragAutoScroll: dragAutoScroll,
    bindBoard: bindBoard,
    reorderTask: reorderTask,
    bindTaskForm: bindTaskForm,
    taskSubs: taskSubs,
    taskSubsHtml: taskSubsHtml,
    taskFoldOpen: taskFoldOpen,
    taskSubCount: taskSubCount,
    bindTaskSubs: bindTaskSubs,
    taskModal: taskModal,
    prioBadgeCls: prioBadgeCls,
    taskDateLabel: taskDateLabel,
    taskLogAtMs: taskLogAtMs,
    taskLogTimeLabel: taskLogTimeLabel,
    taskLogText: taskLogText,
    taskLogItemHtml: taskLogItemHtml,
    taskCommentHtml: taskCommentHtml,
    taskTimelineHtml: taskTimelineHtml,
    taskTimelineCount: taskTimelineCount,
    refreshTaskTimeline: refreshTaskTimeline,
    addTaskComment: addTaskComment,
    bindTaskTimeline: bindTaskTimeline,
    taskLogAdd: taskLogAdd,
    taskLogLoad: taskLogLoad,
    renderTaskDetail: renderTaskDetail,
    bindTaskDetail: bindTaskDetail,
    taskFormSig: taskFormSig,
    isTaskDirty: isTaskDirty,
    tryTaskClose: tryTaskClose,
    dtpRangeLabel: dtpRangeLabel,
    dtpRangeFieldHtml: dtpRangeFieldHtml,
    dtpRangeRefresh: dtpRangeRefresh,
    renderTaskEdit: renderTaskEdit,
    bindTaskDrawer: bindTaskDrawer,
    dtpSlots: dtpSlots,
    dtpNextHalf: dtpNextHalf,
    dtpOneDay: dtpOneDay,
    dtpPanelDateText: dtpPanelDateText,
    dtpTimeVal: dtpTimeVal,
    dtpSetTimeVal: dtpSetTimeVal,
    dtpIsCross: dtpIsCross,
    dtpSyncEndTime: dtpSyncEndTime,
    ensureDtpEl: ensureDtpEl,
    bindDtpEl: bindDtpEl,
    dtpPickDay: dtpPickDay,
    dtpConfirm: dtpConfirm,
    renderDtpTimeList: renderDtpTimeList,
    openDtpTl: openDtpTl,
    closeDtpTl: closeDtpTl,
    dtpApplyTimeInput: dtpApplyTimeInput,
    dtpStepTime: dtpStepTime,
    renderTaskDtp: renderTaskDtp,
    openTaskDtp: openTaskDtp,
    closeTaskDtp: closeTaskDtp,
    deleteTaskWithUndo: deleteTaskWithUndo,
    saveTaskForm: saveTaskForm,
    completeRecurringTask: completeRecurringTask,
    uncompleteRecurringTask: uncompleteRecurringTask,
  };
})(window);
