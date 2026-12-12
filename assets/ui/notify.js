/* 明序 · L4 业务域：通知（通知中心 / 站内流水 / 渠道与浏览器通知 / 板块渠道门禁）
   阶段 3 批 11a（v330）自 index.html 逐函数搬出：38 个函数 / 537 行 + 2 个模块内声明。
   函数体逐字节未改，仅两类授权改写：
     1) state. -> LB.state.（只改代码标识符，字符串与注释原样）
     2) 8 个宿主 let -> V.xxx（notifyCenterShown 双向；notifyRoute / notifyPlan /
        pushCfg / mailCfg / mode / view / cloud 只读）
   依赖：L0 assets/tools.js 直取（$ esc fmt pad2 parseD todayStr）
        + 宿主注入 18 函数 + 12 常量 + 8 accessor（其中 1 个带 setter）= 38 键。
   留 L0 不搬：notify（181 调用行的总闸）、notifyUndoable、heroNotifyEntryRefresh（e2e 静态断言
        按「调用 3 次」计点，留 L0 免改断言）、notifyLogLater / notifyLogNorm /
        notifyLogMerge（core.js mergeStates 与 normalizeState 直调，e2e/test-merge 取源装配）、4 个常量族（11b 用）、
        notice* 提醒 6 个（公告发布，独立功能）、sanitizeNotifyPlan / notifyPlanOf（数据协议与排程）。
   跨批：notifyBoardName / notifyRouteLoad / notifyRowChannels 属 11b，本批以宿主函数注入；
        11b 落地后 index.html 同名包装仍是 function 声明（提升），init 引用自动指向新包装。
   ⚠ 原 index.html:8967 的顶层裸调用 notifyWatchChannelGuards() 已移到 init(host) 之后
     （注入完成→NOTIFY_BOARDS 可用），仍早于首次 render()；只装一个挂在 documentElement 的观察器。
   下面每个函数前的 index.html:a–b 是搬迁时的行号快照；原位现已换成同名包装。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { $, esc, fmt, pad2, parseD, todayStr } = w.LB.tools;

  /* 宿主注入的函数：init 前调用抛明确错误，不许 undefined 静默算错 */
  function notReady(name) {
    return function () { throw new Error('LB.ui.notify.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 18 个宿主函数依赖（留 L0 的通用组件 / 数据层 / 11b 待搬函数） */
  const FN_KEYS = [
    'cloudApi',
    'goView',
    'heroNotifyEntryRefresh',
    'icon',
    'isModuleOn',
    'mailLoad',
    'notify',
    'notifyBoardName',
    'notifyRouteLoad',
    'notifyRowChannels',
    'openModal',
    'pushLoad',
    'remindDismissedOn',
    'remindItems',
    'remindKind',
    'render',
    'save',
    'todayTodoItems',
    'updateShell'];
  /* 12 个常量：整表注入（L0 的 todayTodoItems / viewConfig / ACTIONS 仍在消费） */
  const CONST_KEYS = [
    'NOTIFY_LOG_KEEP_DAYS',
    'NOTIFY_LOG_KEEP_MAX',
    'NOTIFY_CENTER_PAGE',
    'NOTIFY_KIND_BY_VIEW',
    'NOTIFY_KIND_ICON',
    'NOTIFY_VIEW_LABEL',
    'NOTIFY_MODULE_OF_VIEW',
    'NOTIFY_ON_KEY',
    'NOTIFY_SENT_KEY',
    'NOTIFY_BOARD_FALLBACK',
    'NOTIFY_CHAN_CN',
    'NOTIFY_BOARDS'];
  /* 8 个宿主 accessor：7 只读 + 1 双向（notifyCenterShown 的 ACTIONS 15,135 也写） */
  const LIVE_KEYS = ['notifyRoute', 'notifyPlan', 'pushCfg', 'mailCfg', 'notifyCenterShown', 'mode', 'view', 'cloud'];
  const SETTER_KEYS = ['notifyCenterShown'];

  let cloudApi = notReady('cloudApi');
  let goView = notReady('goView');
  let heroNotifyEntryRefresh = notReady('heroNotifyEntryRefresh');
  let icon = notReady('icon');
  let isModuleOn = notReady('isModuleOn');
  let mailLoad = notReady('mailLoad');
  let notify = notReady('notify');
  let notifyBoardName = notReady('notifyBoardName');
  let notifyRouteLoad = notReady('notifyRouteLoad');
  let notifyRowChannels = notReady('notifyRowChannels');
  let openModal = notReady('openModal');
  let pushLoad = notReady('pushLoad');
  let remindDismissedOn = notReady('remindDismissedOn');
  let remindItems = notReady('remindItems');
  let remindKind = notReady('remindKind');
  let render = notReady('render');
  let save = notReady('save');
  let todayTodoItems = notReady('todayTodoItems');
  let updateShell = notReady('updateShell');
  let NOTIFY_LOG_KEEP_DAYS = null;
  let NOTIFY_LOG_KEEP_MAX = null;
  let NOTIFY_CENTER_PAGE = null;
  let NOTIFY_KIND_BY_VIEW = null;
  let NOTIFY_KIND_ICON = null;
  let NOTIFY_VIEW_LABEL = null;
  let NOTIFY_MODULE_OF_VIEW = null;
  let NOTIFY_ON_KEY = null;
  let NOTIFY_SENT_KEY = null;
  let NOTIFY_BOARD_FALLBACK = null;
  let NOTIFY_CHAN_CN = null;
  let NOTIFY_BOARDS = null;

  /* 宿主 let 的唯一通道：只读给 getter，双向给 getter + setter（init 强制校验） */
  const V = {
    get notifyRoute() { throw new Error('LB.ui.notify.init 未调用：notifyRoute 尚未注入'); },
    get notifyPlan() { throw new Error('LB.ui.notify.init 未调用：notifyPlan 尚未注入'); },
    get pushCfg() { throw new Error('LB.ui.notify.init 未调用：pushCfg 尚未注入'); },
    get mailCfg() { throw new Error('LB.ui.notify.init 未调用：mailCfg 尚未注入'); },
    get notifyCenterShown() { throw new Error('LB.ui.notify.init 未调用：notifyCenterShown 尚未注入'); },
    get mode() { throw new Error('LB.ui.notify.init 未调用：mode 尚未注入'); },
    get view() { throw new Error('LB.ui.notify.init 未调用：view 尚未注入'); },
    get cloud() { throw new Error('LB.ui.notify.init 未调用：cloud 尚未注入'); },
    set notifyCenterShown(v) { throw new Error('LB.ui.notify.init 未调用：notifyCenterShown 尚未注入（写）'); },
  };

  function init(host) {
    if (!host) throw new Error('LB.ui.notify.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.notify.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] == null) {
        throw new Error('LB.ui.notify.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.notify.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.notify.init：' + k + ' 缺 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, {
        get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true
      });
    }
    cloudApi = host.cloudApi;
    goView = host.goView;
    heroNotifyEntryRefresh = host.heroNotifyEntryRefresh;
    icon = host.icon;
    isModuleOn = host.isModuleOn;
    mailLoad = host.mailLoad;
    notify = host.notify;
    notifyBoardName = host.notifyBoardName;
    notifyRouteLoad = host.notifyRouteLoad;
    notifyRowChannels = host.notifyRowChannels;
    openModal = host.openModal;
    pushLoad = host.pushLoad;
    remindDismissedOn = host.remindDismissedOn;
    remindItems = host.remindItems;
    remindKind = host.remindKind;
    render = host.render;
    save = host.save;
    todayTodoItems = host.todayTodoItems;
    updateShell = host.updateShell;
    NOTIFY_LOG_KEEP_DAYS = host.NOTIFY_LOG_KEEP_DAYS;
    NOTIFY_LOG_KEEP_MAX = host.NOTIFY_LOG_KEEP_MAX;
    NOTIFY_CENTER_PAGE = host.NOTIFY_CENTER_PAGE;
    NOTIFY_KIND_BY_VIEW = host.NOTIFY_KIND_BY_VIEW;
    NOTIFY_KIND_ICON = host.NOTIFY_KIND_ICON;
    NOTIFY_VIEW_LABEL = host.NOTIFY_VIEW_LABEL;
    NOTIFY_MODULE_OF_VIEW = host.NOTIFY_MODULE_OF_VIEW;
    NOTIFY_ON_KEY = host.NOTIFY_ON_KEY;
    NOTIFY_SENT_KEY = host.NOTIFY_SENT_KEY;
    NOTIFY_BOARD_FALLBACK = host.NOTIFY_BOARD_FALLBACK;
    NOTIFY_CHAN_CN = host.NOTIFY_CHAN_CN;
    NOTIFY_BOARDS = host.NOTIFY_BOARDS;
  }

  /* 模块内声明：原 index.html 顶层，两个消费者都在本批函数里 */
  let notifyGuardObserver = null;
  const notifyGuardedEls = new WeakSet();


  /* index.html:5079–5082 */
  function notifyLogNow() {
    const d = new Date();
    return fmt(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* index.html:5135–5140 */
  function notifyLog() {
    if (!LB.state.notifyLog || !Array.isArray(LB.state.notifyLog.items)) {
      LB.state.notifyLog = { items: [], updatedAt: '' };
    }
    return LB.state.notifyLog;
  }

  /* index.html:5141–5145 */
  function notifyLogUnreadCount() {
    try {
      return notifyLog().items.filter(function (x) { return !x.readAt; }).length;
    } catch (e) { return 0; }
  }

  /* index.html:5149–5154 */
  function notifyLogAtFor(d, time) {
    const now = new Date();
    const hm = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    const t = String(time || '');
    return (/^\d{2}:\d{2}$/.test(t) && t <= hm) ? (d + 'T' + t) : notifyLogNow();
  }

  /* index.html:5158–5169 */
  function notifyLogPrune(items) {
    const list = Array.isArray(items) ? items.slice() : [];
    const cutoff = fmt(new Date(Date.now() - (NOTIFY_LOG_KEEP_DAYS - 1) * 86400000));
    const kept = list.filter(function (x) {
      const day = String((x && x.at) || '').slice(0, 10);
      return !day || day >= cutoff;       /* 没有 at 的条目不裁（老数据兜底） */
    });
    kept.sort(function (a, b) {
      return String((b && b.at) || '').localeCompare(String((a && a.at) || ''));
    });
    return kept.length > NOTIFY_LOG_KEEP_MAX ? kept.slice(0, NOTIFY_LOG_KEEP_MAX) : kept;
  }

  /* index.html:5173–5235 */
  function notifyLogSync() {
    if (V.mode === 'landing' || !V.cloud.user || !V.cloud.ready) return;
    let live = [];
    try { live = todayTodoItems(); } catch (e) { return; }
    const log = notifyLog();
    const d = todayStr();
    const suffix = '|' + d;
    let changed = false;

    const liveByKey = {};
    live.forEach(function (x) { liveByKey[x.key] = x; });
    const have = {};
    log.items.forEach(function (x) {
      if (String(x.id || '').slice(-suffix.length) === suffix) have[x.key] = x;
    });

    /* 1) 新出现的事项 → 追加；已有的只同步标题（口径会变：「已过点」→「待服」），不动 at / readAt / doneAt */
    live.forEach(function (x) {
      const cur = have[x.key];
      if (cur) {
        const title = String(x.text || '');
        if (cur.title !== title) { cur.title = title; changed = true; }
        if (cur.view !== x.view) { cur.view = x.view; changed = true; }
        return;
      }
      const kind = NOTIFY_KIND_BY_VIEW[x.view] || 'habit';
      log.items.push({
        id: x.key + suffix,
        key: x.key,
        kind: kind,
        view: x.view,
        title: String(x.text || ''),
        body: NOTIFY_VIEW_LABEL[x.view] || '',
        at: notifyLogAtFor(d, x.time),
        readAt: '',
        doneAt: ''
      });
      changed = true;
    });

    /* 2) 完成推断（Q10-A）：**只推断当天**（跨天消失是换天不是完成），
       且模块关闭（整块断源）不算完成 */
    log.items.forEach(function (it) {
      if (String(it.id || '').slice(-suffix.length) !== suffix) return;
      if (it.doneAt) return;
      if (liveByKey[it.key]) return;
      const mod = NOTIFY_MODULE_OF_VIEW[it.view];
      if (mod && !isModuleOn(mod)) return;
      it.doneAt = notifyLogNow();
      changed = true;
    });

    /* 3) 裁剪（Q4）：最近 30 天 + 最多 200 条 */
    const before = log.items.length;
    log.items = notifyLogPrune(log.items);
    if (log.items.length !== before) changed = true;

    if (!changed) return;
    log.updatedAt = notifyLogNow();
    save();
    updateShell();
    heroNotifyEntryRefresh();
  }

  /* index.html:5237–5250 */
  function notifyLogMarkRead(id) {
    const log = notifyLog();
    let hit = null;
    log.items.forEach(function (x) {
      if (x.id === id && !x.readAt) { x.readAt = notifyLogNow(); hit = x; }
    });
    if (hit) {
      log.updatedAt = notifyLogNow();
      save();
      updateShell();
      heroNotifyEntryRefresh();
    }
    return hit;
  }

  /* index.html:5253–5265 */
  function notifyLogReadAll() {
    const log = notifyLog();
    const now = notifyLogNow();
    let n = 0;
    log.items.forEach(function (x) { if (!x.readAt) { x.readAt = now; n++; } });
    if (n) {
      log.updatedAt = now;
      save();
      updateShell();
      heroNotifyEntryRefresh();
    }
    return n;
  }

  /* index.html:5267–5284 */
  function notifyLogRelTime(iso) {
    const s = String(iso || '');
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return '';
    const t = parseD(s.slice(0, 10));
    if (!t || isNaN(t.getTime())) return '';
    t.setHours(Number(s.slice(11, 13)), Number(s.slice(14, 16)), 0, 0);
    const now = new Date();
    const diff = Math.round((now - t) / 60000);
    if (diff < 1) return '刚刚';
    if (diff < 60) return diff + ' 分钟前';
    if (diff < 1440) return Math.round(diff / 60) + ' 小时前';
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dd = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const days = Math.round((d0 - dd) / 86400000);
    if (days === 1) return '昨天 ' + s.slice(11, 16);
    if (days > 1 && days < 7) return days + ' 天前';
    return (t.getMonth() + 1) + '月' + t.getDate() + '日';
  }

  /* index.html:5285–5296 */
  function notifyLogDayLabel(iso) {
    const day = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '更早';
    const t = parseD(day);
    const now = new Date();
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dd = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const days = Math.round((d0 - dd) / 86400000);
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    return (t.getMonth() + 1) + '月' + t.getDate() + '日 ' + ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][t.getDay()];
  }

  /* index.html:5426–5437 */
  function heroNotifyEntryHtml() {
    if (V.mode === 'landing' || !V.cloud.user) return '';
    const n = notifyLogUnreadCount();
    const num = n > 99 ? '99+' : String(n);
    return '<div class="hero-nc-slot">' +
      '<button type="button" class="hero-nc-btn" data-act="shell-remind"' +
        (n ? ' aria-label="通知中心，' + num + ' 条未读"' : ' aria-label="通知中心"') + '>' +
        '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>' +
        (n ? '<span class="hero-nc-badge">' + num + '</span>' : '') +
      '</button>' +
    '</div>';
  }

  /* index.html:5458–5474 */
  function notifyCenterItemHtml(x) {
    const cls = ['nc-item'];
    if (!x.readAt) cls.push('is-unread');
    if (x.doneAt) cls.push('is-done');
    if (!x.doneAt && /已过点|已逾期/.test(String(x.title || ''))) cls.push('is-over');
    const tag = x.doneAt ? '<em class="nc-tag done">已完成</em>'
      : (/已过点/.test(String(x.title || '')) ? '<em class="nc-tag over">已过点</em>'
        : (/已逾期/.test(String(x.title || '')) ? '<em class="nc-tag over">已逾期</em>' : ''));
    return '<button type="button" class="' + cls.join(' ') + '" data-act="notify-item" data-id="' + esc(x.id) + '">' +
      '<span class="nc-ico">' + icon(NOTIFY_KIND_ICON[x.kind] || 'today') + '</span>' +
      '<span class="nc-main">' +
        '<span class="nc-title"><span>' + esc(x.title) + '</span>' + tag + '</span>' +
        '<span class="nc-body">' + esc(x.body || NOTIFY_VIEW_LABEL[x.view] || '') + '</span>' +
      '</span>' +
      '<span class="nc-side"><time class="nc-time">' + esc(notifyLogRelTime(x.at)) + '</time><i class="nc-dot"></i></span>' +
    '</button>';
  }

  /* index.html:5476–5530 */
  function notifyCenterHtml() {
    const log = notifyLog();
    const d = todayStr();
    const suffix = '|' + d;
    let live = [];
    try { live = todayTodoItems(); } catch (e) { live = []; }
    const liveOrder = {};
    live.forEach(function (x, i) { liveOrder[x.key] = i; });

    const all = log.items.slice();
    const today = all.filter(function (x) { return String(x.id || '').slice(-suffix.length) === suffix; })
      .sort(function (a, b) {
        const da = !!a.doneAt, db = !!b.doneAt;
        if (da !== db) return da ? 1 : -1;                 /* 未完成在前，已完成留档在后 */
        const ia = liveOrder[a.key], ib = liveOrder[b.key];
        if (ia !== undefined && ib !== undefined) return ia - ib;   /* 都未完成：按 todayTodoItems 的优先级 */
        return String(b.at || '').localeCompare(String(a.at || ''));
      });
    const olderAll = all.filter(function (x) { return String(x.id || '').slice(-suffix.length) !== suffix; })
      .sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    const olderShown = olderAll.slice(0, V.notifyCenterShown);
    const rest = olderAll.length - olderShown.length;

    let body = '';
    if (today.length) body += '<div class="nc-group">今天</div>' + today.map(notifyCenterItemHtml).join('');
    const buckets = [];
    olderShown.forEach(function (x) {
      const day = String(x.at || '').slice(0, 10);
      let b = buckets[buckets.length - 1];
      if (!b || b.day !== day) { b = { day: day, list: [] }; buckets.push(b); }
      b.list.push(x);
    });
    buckets.forEach(function (b) {
      body += '<div class="nc-group">' + esc(notifyLogDayLabel(b.list[0].at)) + '</div>' +
        b.list.map(notifyCenterItemHtml).join('');
    });
    if (!body) {
      body = '<div class="nc-empty"><b>还没有通知</b>今天该做的都做完了，有新的待处理事项会出现在这里。</div>';
    } else {
      body += '<div class="nc-note">流水保留最近 ' + NOTIFY_LOG_KEEP_DAYS + ' 天 · 最多 ' + NOTIFY_LOG_KEEP_MAX + ' 条</div>';
    }

    const unread = notifyLogUnreadCount();
    return '<div class="nc-head">' +
        '<h3>通知中心</h3>' +
        '<span class="nc-count">' + live.length + ' 项未完成 · ' + unread + ' 条未读</span>' +
        '<span class="nc-sp"></span>' +
        '<button type="button" class="nc-readall" data-act="notify-readall"' + (unread ? '' : ' disabled') + '>全部已读</button>' +
        '<button type="button" class="nc-x" data-act="close-modal" aria-label="关闭">' +
          '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</div>' +
      '<div class="nc-list">' + body + '</div>' +
      '<div class="nc-foot"><button type="button" class="nc-more" data-act="notify-more"' + (rest ? '' : ' disabled') + '>' +
        (rest ? '加载更早（还有 ' + rest + ' 条）' : '没有更早的了') + '</button></div>';
  }

  /* index.html:5533–5537 */
  function notifyCenterRefresh() {
    const card = document.querySelector('#modal-root .nc-card');
    if (!card) return;
    card.innerHTML = notifyCenterHtml();
  }

  /* index.html:5539–5547 */
  function notifyCenterModal() {
    if (V.mode === 'landing' || !V.cloud.user) { notify('info', '登录后可用'); return; }
    notifyLogSync();                        /* 先补一次，保证面板是最新的 */
    V.notifyCenterShown = NOTIFY_CENTER_PAGE;
    openModal('<div class="modal-card nc-card" role="dialog" aria-label="通知中心">' + notifyCenterHtml() + '</div>');
    /* 窄屏贴底成 bottom sheet 要改遮罩的摆放方式（CSS 无 :has 依赖，直接打类） */
    const bd = document.querySelector('#modal-root .modal-backdrop');
    if (bd) bd.classList.add('nc-backdrop');
  }

  /* index.html:5596–5601 */
  function notifySupported() {
    return typeof Notification !== 'undefined'
      && 'serviceWorker' in navigator
      && typeof ServiceWorkerRegistration !== 'undefined'
      && 'showNotification' in ServiceWorkerRegistration.prototype;
  }

  /* index.html:5603–5605 */
  function notifyWanted() {
    try { return localStorage.getItem(NOTIFY_ON_KEY) === '1'; } catch (e) { return false; }
  }

  /* index.html:5608–5612 */
  function notifyState() {
    if (!notifySupported()) return 'unsupported';
    if (!notifyWanted()) return 'off';
    return Notification.permission;
  }

  /* index.html:5614–5619 */
  function notifySentKeys() {
    try {
      const raw = JSON.parse(localStorage.getItem(NOTIFY_SENT_KEY) || '{}');
      return (raw && raw.d === todayStr() && Array.isArray(raw.keys)) ? raw.keys : [];
    } catch (e) { return []; }
  }

  /* index.html:5621–5627 */
  function notifyMarkSent(keys) {
    const all = notifySentKeys().concat(keys)
      .filter((k, i, arr) => arr.indexOf(k) === i).slice(-40);
    try {
      localStorage.setItem(NOTIFY_SENT_KEY, JSON.stringify({ d: todayStr(), keys: all }));
    } catch (e) {}
  }

  /* index.html:5629–5649 */
  async function notifyEnable() {
    if (!notifySupported()) { notify('warn', '这个浏览器不支持系统通知'); return; }
    if (location.protocol !== 'https:' && !/^localhost$|^127\.0\.0\.1$/.test(location.hostname)) {
      notify('warn', '系统通知需要 HTTPS 才能开启');
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    }
    if (perm !== 'granted') {
      try { localStorage.removeItem(NOTIFY_ON_KEY); } catch (e) {}
      render();
      notify('warn', perm === 'denied' ? '浏览器拦下了通知，去站点设置里允许后再试' : '没有开启通知');
      return;
    }
    try { localStorage.setItem(NOTIFY_ON_KEY, '1'); } catch (e) {}
    render();
    if (remindItems().length) await notifyPing(true);
    notify('ok', '已开启 · 切到别的应用也会提醒');
  }

  /* index.html:5651–5655 */
  function notifyDisable() {
    try { localStorage.removeItem(NOTIFY_ON_KEY); } catch (e) {}
    render();
    notify('ok', '已关闭系统通知');
  }

  /* index.html:5672–5676 */
  function notifyBrowserChannelOn(kind) {
    const b = (V.notifyRoute && V.notifyRoute.boards) ? V.notifyRoute.boards[kind] : null;
    if (!b || !b.channels) return true;
    return b.channels.browser !== false;
  }

  /* index.html:5678–5706 */
  function notifyBrowserTpl(it) {
    const kind = remindKind(it);
    const t = V.notifyRoute && V.notifyRoute.templates;
    const scene = (t && t.scenes) ? t.scenes[kind] : null;
    if (!scene) return { title: '明序', body: String(it.text || '') };
    const vars = {
      '{标题}': '明序',
      '{正文}': String(it.text || ''),
      '{时间}': '',
      '{类目}': (V.notifyRoute.kinds && V.notifyRoute.kinds[kind]) || '',
      '{场景}': notifyBoardName(kind),
      '{来源}': kind,
      '{功能}': notifyBoardName(kind),
      '{优先级}': '',
      '{浏览器文案}': String(it.text || ''),
      '{服药方式}': String(it.mealText || ''),
      /* v258：浏览器本地通知是按类目聚合的（「N 次用药待服」），拿不到单味药名，留空 */
      '{药品名称}': ''
    };
    const apply = function (s) {
      return String(s || '').replace(/\{[^{}]+\}/g, function (m) {
        return vars[m] !== undefined ? vars[m] : m;
      });
    };
    return {
      title: apply(scene.title) || '明序',
      body: apply(scene.browser || scene.body || '') || String(it.text || '')
    };
  }

  /* index.html:5708–5740 */
  async function notifyPing(force) {
    if (!notifySupported() || !notifyWanted() || Notification.permission !== 'granted') return;
    if (V.mode === 'landing' || !V.cloud.user || remindDismissedOn()) return;
    if (V.notifyRoute === undefined) {
      await notifyRouteLoad();   /* 通知可能先于打开通知路由页，先静默取一次板块配置 */
    }
    const sent = notifySentKeys();
    const items = remindItems().filter(function (i) {
      if (!force && sent.indexOf(i.key) >= 0) return false;
      /* force = 授权后的验证推送，不受渠道开关限制；日常通知按板块浏览器渠道过滤 */
      return force || notifyBrowserChannelOn(remindKind(i));
    });
    if (!items.length) return;
    let reg = null;
    try { reg = await navigator.serviceWorker.ready; } catch (e) { return; }
    if (!reg || typeof reg.showNotification !== 'function') return;
    items.slice(0, 3).forEach(it => {
      try {
        const nt = notifyBrowserTpl(it);
        const p = reg.showNotification(nt.title, {
          body: nt.body,
          tag: it.key,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          data: { view: it.view }
        });
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) { /* 被系统限制时静默跳过，不影响页面本身 */ }
    });
    /* 标记全部而不是只标记发出去的 3 条：否则 60 秒后的下一次检查
       会把剩下几条当成新的补发一遍，连着弹两轮 */
    notifyMarkSent(items.map(i => i.key));
  }

  /* index.html:8727–8732 */
  function notifyBoardChannels(bid) {
    const b = (V.notifyRoute && V.notifyRoute.boards && V.notifyRoute.boards[bid]) || null;
    const def = NOTIFY_BOARD_FALLBACK[bid] || { wecom: true, mail: false, browser: true };
    if (!b || !b.channels) return { ch: def, synced: false };
    return { ch: b.channels, synced: true };
  }

  /* index.html:8736–8743 */
  async function saveModuleNotifyChannels(bid, ch) {
    if (V.notifyRoute === undefined) await notifyRouteLoad();
    const payload = { boards: {} };
    payload.boards[bid] = { channels: ch };
    const r = await cloudApi('notify_prefs_save', payload);
    if (r && r.boards && V.notifyRoute) V.notifyRoute.boards = r.boards;
    return true;
  }

  /* index.html:8746–8750 */
  function notifyMoveInstance(sportId) {
    const inst = (V.notifyRoute && V.notifyRoute.boards && V.notifyRoute.boards.move &&
      V.notifyRoute.boards.move.instances && V.notifyRoute.boards.move.instances[sportId]) || null;
    return inst && typeof inst === 'object' ? inst : null;
  }

  /* index.html:8777–8800 */
  function notifyChannelState(ch) {
    if (ch === 'browser') {
      if (typeof Notification === 'undefined') {
        return { ok: false, reason: '这个浏览器不支持系统通知，换 Chrome / Edge 试试' };
      }
      const p = Notification.permission;
      if (p === 'granted') return { ok: true };
      if (p === 'denied') {
        return { ok: false, denied: true, reason: '浏览器通知已被系统拦截，请到浏览器设置里允许本站通知' };
      }
      return { ok: false, reason: '还没开启浏览器通知，请到「配置」页的通知设置里开启' };
    }
    if (ch === 'wecom') {
      if (!V.pushCfg) return { ok: false, pending: true, reason: '企业微信配置还没读出来，请稍后再试' };
      if (V.pushCfg.enabled && V.pushCfg.webhook) return { ok: true };
      return { ok: false, reason: '还没配置企业微信机器人地址，请到「配置」页的通知设置里填写' };
    }
    if (ch === 'mail') {
      if (!V.mailCfg) return { ok: false, pending: true, reason: '邮箱配置还没读出来，请稍后再试' };
      if (V.mailCfg.enabled && V.mailCfg.host && V.mailCfg.user && V.mailCfg.hasSecret) return { ok: true };
      return { ok: false, reason: '还没配置邮箱与授权码，请到「配置」页的通知设置里填写' };
    }
    return { ok: true };
  }

  /* index.html:8803–8807 */
  async function notifyChannelReady(ch) {
    if (ch === 'wecom' && V.pushCfg === undefined) await pushLoad();
    if (ch === 'mail' && V.mailCfg === undefined) await mailLoad();
    return notifyChannelState(ch);
  }

  /* index.html:8810–8828 */
  function notifyBoardGate(bid, ch) {
    const def = NOTIFY_BOARDS.filter(function (b) { return b.id === bid; })[0];
    const name = def ? def.name : '该功能';
    const row = (V.notifyRoute && V.notifyRoute.boards && V.notifyRoute.boards[bid]) || null;
    /* 模块类板块（用药/喝水/运动/478/戒烟）的「启用」派生自功能模块开关 */
    if (def && def.module) {
      if (!isModuleOn(def.module)) {
        return { ok: false, target: 'notifyroute', reason: name + '功能未开启通知，请前往通知路由开启通知' };
      }
    } else if (row && row.on === false) {
      return { ok: false, target: 'notifyroute', reason: name + '功能未开启通知，请前往通知路由开启通知' };
    }
    const bch = (row && row.channels) || null;
    if (bch && bch[ch] === false) {
      return { ok: false, target: 'notifyroute',
        reason: '该通知渠道（' + (NOTIFY_CHAN_CN[ch] || ch) + '）未启用，请前往通知路由开启此通知渠道' };
    }
    return { ok: true };
  }

  /* index.html:8831–8834 */
  function notifyGateToast(reason, target) {
    if (!target) { notify('warn', reason, '', { life: 6500 }); return; }
    notify('warn', reason, '', { life: 6500, act: { label: '去开启', fn: function () { goView(target); } } });
  }

  /* index.html:8837–8848 */
  function notifyChannelBoardOf(el) {
    if (!el || !el.closest) return '';
    const host = el.closest('#med-form,#task-form,#habit-form,#cd-form,#money-form,' +
      '#water-notify-form,#breathe-notify-form,#move-sport-body');
    const id = host ? (host.id || '') : '';
    const map = {
      'med-form': 'med', 'task-form': 'task', 'habit-form': 'habit',
      'cd-form': 'countdown', 'money-form': 'debt',
      'water-notify-form': 'water', 'breathe-notify-form': 'breathe', 'move-sport-body': 'move'
    };
    return map[id] || '';
  }

  /* index.html:8852–8855 */
  function notifyUncheck(el) {
    el.checked = false;
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
  }

  /* index.html:8890–8907 */
  function notifyChanWarnNote(el, item) {
    const box = el.closest ? (el.closest('.chan-row') || el.parentElement) : null;
    if (!box || !box.parentElement) return;
    let note = box.parentElement.querySelector('.chan-warn');
    if (!note) {
      note = document.createElement('div');
      note.className = 'chan-warn';
      box.parentElement.appendChild(note);
    }
    let items = [];
    try { items = JSON.parse(note.dataset.items || '[]'); } catch (e) { items = []; }
    const key = item.ch;
    if (!items.some(function (x) { return x.ch === key; })) items.push(item);
    note.dataset.items = JSON.stringify(items);
    note.textContent = '⚠ ' + items.map(function (x) {
      return (NOTIFY_CHAN_CN[x.ch] || x.ch) + '：' + x.reason;
    }).join('；') + '（已取消勾选）';
  }

  /* index.html:8909–8947 */
  function notifyGuardChannelsIn(root) {
    if (!root || !root.querySelectorAll) return;
    const all = root.querySelectorAll('input[type="checkbox"][data-channel]');
    const fresh = [];
    all.forEach(function (el) {
      if (notifyGuardedEls.has(el)) return;
      notifyGuardedEls.add(el);
      fresh.push(el);
    });
    if (!fresh.length) return;
    /* 先做同步的两道（板块 + 已加载的配置），不等网络 */
    fresh.forEach(function (el) {
      const ch = String(el.dataset.channel || '');
      const bid = notifyChannelBoardOf(el);
      const g = notifyBoardGate(bid, ch);
      if (!g.ok) {
        notifyUncheck(el);
        notifyChanWarnNote(el, { ch: ch, reason: g.reason });
        return;
      }
      const st = notifyChannelState(ch);
      if (!st.ok && !st.pending) {
        notifyUncheck(el);
        notifyChanWarnNote(el, { ch: ch, reason: st.reason });
      }
    });
    /* 配置检测可能要拉接口，异步补一次（用户自己点过的不动，避免和点击打架） */
    fresh.forEach(function (el) {
      const ch = String(el.dataset.channel || '');
      if (!el.checked) return;
      notifyChannelReady(ch).then(function (st) {
        if (st.ok) return;
        if (el.dataset.notifyTouched === '1') return;
        if (!el.isConnected) return;
        notifyUncheck(el);
        notifyChanWarnNote(el, { ch: ch, reason: st.reason });
      });
    });
  }

  /* index.html:8951–8966 */
  function notifyWatchChannelGuards() {
    if (notifyGuardObserver || !document.documentElement) return;
    notifyGuardObserver = new MutationObserver(function (list) {
      list.forEach(function (m) {
        (m.addedNodes || []).forEach(function (n) {
          if (!n || n.nodeType !== 1) return;
          if (n.matches && n.matches('[data-channel]')) {
            notifyGuardChannelsIn(n.parentElement || n);
          } else if (n.querySelectorAll) {
            if (n.querySelectorAll('[data-channel]').length) notifyGuardChannelsIn(n);
          }
        });
      });
    });
    notifyGuardObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  /* index.html:8970–8982 */
  function notifyItemsUsingChannel(ch) {
    let n = 0;
    (V.notifyPlan || []).forEach(function (it) {
      const r = {
        board: String(it.source || it.kind || ''),
        sport: String(it.sport || ''),
        channels: Array.isArray(it.channels) ? it.channels : null
      };
      const eff = notifyRowChannels(r);
      if (eff.ch && eff.ch[ch]) n++;
    });
    return n;
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.notify = {
    init: init,
    notifyLogNow: notifyLogNow,
    notifyLog: notifyLog,
    notifyLogUnreadCount: notifyLogUnreadCount,
    notifyLogAtFor: notifyLogAtFor,
    notifyLogPrune: notifyLogPrune,
    notifyLogSync: notifyLogSync,
    notifyLogMarkRead: notifyLogMarkRead,
    notifyLogReadAll: notifyLogReadAll,
    notifyLogRelTime: notifyLogRelTime,
    notifyLogDayLabel: notifyLogDayLabel,
    heroNotifyEntryHtml: heroNotifyEntryHtml,
    notifyCenterItemHtml: notifyCenterItemHtml,
    notifyCenterHtml: notifyCenterHtml,
    notifyCenterRefresh: notifyCenterRefresh,
    notifyCenterModal: notifyCenterModal,
    notifySupported: notifySupported,
    notifyWanted: notifyWanted,
    notifyState: notifyState,
    notifySentKeys: notifySentKeys,
    notifyMarkSent: notifyMarkSent,
    notifyEnable: notifyEnable,
    notifyDisable: notifyDisable,
    notifyBrowserChannelOn: notifyBrowserChannelOn,
    notifyBrowserTpl: notifyBrowserTpl,
    notifyPing: notifyPing,
    notifyBoardChannels: notifyBoardChannels,
    saveModuleNotifyChannels: saveModuleNotifyChannels,
    notifyMoveInstance: notifyMoveInstance,
    notifyChannelState: notifyChannelState,
    notifyChannelReady: notifyChannelReady,
    notifyBoardGate: notifyBoardGate,
    notifyGateToast: notifyGateToast,
    notifyChannelBoardOf: notifyChannelBoardOf,
    notifyUncheck: notifyUncheck,
    notifyChanWarnNote: notifyChanWarnNote,
    notifyGuardChannelsIn: notifyGuardChannelsIn,
    notifyWatchChannelGuards: notifyWatchChannelGuards,
    notifyItemsUsingChannel: notifyItemsUsingChannel
  };
})(window);
