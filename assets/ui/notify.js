/* 明序 · L4 业务域：通知（通知中心 / 站内流水 / 渠道与浏览器通知 / 板块渠道门禁 /
   通知路由矩阵 / 模板 / 站点邮件模板）
   阶段 3 批 11a（v330）+ 11b（v331）自 index.html 逐函数搬出：
   11a 38 函数 / 544 行（中心 / 日志 / 渠道 / 门禁）；11b 45 函数 / 1,056 行（路由矩阵 / 模板 / 计划视图）。
   函数体逐字节未改，仅两类授权改写：
     1) state. -> LB.state.（只改代码标识符，字符串与注释原样）
     2) 21 个宿主 let -> V.xxx（10 个双向：notifyCenterShown / notifyRoute / notifyPlan /
        siteMailTpl / siteMailTplScenes / siteMailTplVars / notifyPlanStale / notifyRouteLoading /
        notifyHistory / notifyHistoryLoading；其余 11 个只读）
   依赖：L0 assets/tools.js 直取（$ esc fmt pad2 parseD todayStr）
        + 宿主注入 20 函数 + 12 常量 + 21 accessor（其中 10 个带 setter）= 53 键。
   本域私有数据：8 个常量（NOTIFY_CHANNELS / NOTIFY_TPL_SCENES / NOTIFY_HIST_STATUS / NOTIFY_HIST_CHIP /
        NOTIFY_SRC_CN / NOTIFY_KIND_CN / NOTIFY_PRI_RANK / SITE_TPL_FAKE）与 notifyLogoSvgSeq
        随 11b 一并搬入——全仓引用点都在本域内，宿主零消费者，故不注入（TDZ 随之消失）。
   留 L0 不搬：notify（181 调用行总闸）、notifyUndoable、heroNotifyEntryRefresh（e2e 静态断言计点）、
        notifyLogLater / notifyLogNorm / notifyLogMerge（core.js 直调，L3 数据层）、
        notifyPlanOf / sanitizeNotifyPlan / normalizeNotices（排程与归一化）、notice* 6 个（公告发布）。
   11b 提升：notifyBoardName / notifyRouteLoad / notifyRowChannels 由 11a 的「注入键」改为本模块函数
        （同名 let + function 会 SyntaxError，故 FN_KEYS 删除、host 对象删除、调用点不动）。
   下面每个函数前的 index.html:a–b 是搬迁时的行号快照；原位现已换成同名包装。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { $, esc, fmt, pad2, parseD, todayStr } = w.LB.tools;

  /* 宿主注入的函数：init 前调用抛明确错误，不许 undefined 静默算错 */
  function notReady(name) {
    return function () { throw new Error('LB.ui.notify.init 未调用：' + name + ' 尚未注入'); };
  }

  /* 20 个宿主函数依赖 */
  const FN_KEYS = [
    'cdCatName',
    'cdCycle',
    'cloudApi',
    'goView',
    'heroNotifyEntryRefresh',
    'icon',
    'isModuleOn',
    'mailLoad',
    'notify',
    'notifyUndoable',
    'openConfirmPop',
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

  /* 21 个宿主 accessor：11 只读 + 10 双向（写点见 SETTER_KEYS 注释） */
  const LIVE_KEYS = ['notifyRoute', 'notifyPlan', 'pushCfg', 'mailCfg', 'notifyCenterShown', 'mode', 'view', 'cloud', 'siteMailTpl', 'siteMailTplScenes', 'siteMailTplVars', 'siteMailTplScene', 'siteMailTplTab', 'notifyPlanStale', 'notifyRouteLoading', 'notifyTplScene', 'nrFilter', 'nrActiveItem', 'notifyHistory', 'notifyHistoryLoading', 'nrHistFilter'];
  const SETTER_KEYS = ['notifyRoute', 'notifyPlan', 'siteMailTpl', 'siteMailTplScenes', 'siteMailTplVars', 'notifyPlanStale', 'notifyRouteLoading', 'notifyHistory', 'notifyHistoryLoading', 'notifyCenterShown'];

  let cdCatName = notReady('cdCatName');
  let cdCycle = notReady('cdCycle');
  let cloudApi = notReady('cloudApi');
  let goView = notReady('goView');
  let heroNotifyEntryRefresh = notReady('heroNotifyEntryRefresh');
  let icon = notReady('icon');
  let isModuleOn = notReady('isModuleOn');
  let mailLoad = notReady('mailLoad');
  let notify = notReady('notify');
  let notifyUndoable = notReady('notifyUndoable');
  let openConfirmPop = notReady('openConfirmPop');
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
  /* 本域私有数据（11b 随迁，不注入）：logo 内联 SVG 的自增序号 */
  let notifyLogoSvgSeq = 0;
  /* 阶段 4 批 F2：通知抽屉 / 12 入口 / 三新渠道凭证卡（全部模块私有，不进 state） */
  const NTD_NEW_CH = ['dingtalk', 'feishu', 'scmax'];
  const NTD_VIEW_TO_BOARD = {
    meds: 'med', water: 'water', move: 'move', breathe: 'breathe', quit: 'quit',
    board: 'task', habits: 'habit', countdown: 'countdown', money: 'debt',
    config: 'notice', notifyroute: 'report', today: 'today'
  };
  let nrdOpen = false;
  let nrdBoard = '';
  let nrdTodayBoard = 'task';
  let nrdRouteBusy = false;
  let nrdSecretStatus = null;      /* {ready:boolean, channels:{dingtalk:{configured,usable},...}} 只存布尔 */
  let nrdSecretLoading = false;
  let nrdSecretError = '';
  let nrdCredMsg = {};             /* channel -> {ok:boolean|null, text:string} */
  let nrdCredBusy = {};            /* channel -> 'save'|'clear'|'test' */
  let nrdBoardMsg = { ok: null, text: '' };

  const V = {
    get notifyRoute() { throw new Error('LB.ui.notify.init 未调用：notifyRoute 尚未注入'); },
    get notifyPlan() { throw new Error('LB.ui.notify.init 未调用：notifyPlan 尚未注入'); },
    get pushCfg() { throw new Error('LB.ui.notify.init 未调用：pushCfg 尚未注入'); },
    get mailCfg() { throw new Error('LB.ui.notify.init 未调用：mailCfg 尚未注入'); },
    get notifyCenterShown() { throw new Error('LB.ui.notify.init 未调用：notifyCenterShown 尚未注入'); },
    get mode() { throw new Error('LB.ui.notify.init 未调用：mode 尚未注入'); },
    get view() { throw new Error('LB.ui.notify.init 未调用：view 尚未注入'); },
    get cloud() { throw new Error('LB.ui.notify.init 未调用：cloud 尚未注入'); },
    get siteMailTpl() { throw new Error('LB.ui.notify.init 未调用：siteMailTpl 尚未注入'); },
    get siteMailTplScenes() { throw new Error('LB.ui.notify.init 未调用：siteMailTplScenes 尚未注入'); },
    get siteMailTplVars() { throw new Error('LB.ui.notify.init 未调用：siteMailTplVars 尚未注入'); },
    get siteMailTplScene() { throw new Error('LB.ui.notify.init 未调用：siteMailTplScene 尚未注入'); },
    get siteMailTplTab() { throw new Error('LB.ui.notify.init 未调用：siteMailTplTab 尚未注入'); },
    get notifyPlanStale() { throw new Error('LB.ui.notify.init 未调用：notifyPlanStale 尚未注入'); },
    get notifyRouteLoading() { throw new Error('LB.ui.notify.init 未调用：notifyRouteLoading 尚未注入'); },
    get notifyTplScene() { throw new Error('LB.ui.notify.init 未调用：notifyTplScene 尚未注入'); },
    get nrFilter() { throw new Error('LB.ui.notify.init 未调用：nrFilter 尚未注入'); },
    get nrActiveItem() { throw new Error('LB.ui.notify.init 未调用：nrActiveItem 尚未注入'); },
    get notifyHistory() { throw new Error('LB.ui.notify.init 未调用：notifyHistory 尚未注入'); },
    get notifyHistoryLoading() { throw new Error('LB.ui.notify.init 未调用：notifyHistoryLoading 尚未注入'); },
    get nrHistFilter() { throw new Error('LB.ui.notify.init 未调用：nrHistFilter 尚未注入'); },
    set notifyRoute(v) { throw new Error('LB.ui.notify.init 未调用：notifyRoute 尚未注入（写）'); },
    set notifyPlan(v) { throw new Error('LB.ui.notify.init 未调用：notifyPlan 尚未注入（写）'); },
    set siteMailTpl(v) { throw new Error('LB.ui.notify.init 未调用：siteMailTpl 尚未注入（写）'); },
    set siteMailTplScenes(v) { throw new Error('LB.ui.notify.init 未调用：siteMailTplScenes 尚未注入（写）'); },
    set siteMailTplVars(v) { throw new Error('LB.ui.notify.init 未调用：siteMailTplVars 尚未注入（写）'); },
    set notifyPlanStale(v) { throw new Error('LB.ui.notify.init 未调用：notifyPlanStale 尚未注入（写）'); },
    set notifyRouteLoading(v) { throw new Error('LB.ui.notify.init 未调用：notifyRouteLoading 尚未注入（写）'); },
    set notifyHistory(v) { throw new Error('LB.ui.notify.init 未调用：notifyHistory 尚未注入（写）'); },
    set notifyHistoryLoading(v) { throw new Error('LB.ui.notify.init 未调用：notifyHistoryLoading 尚未注入（写）'); },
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
    cdCatName = host.cdCatName;
    cdCycle = host.cdCycle;
    cloudApi = host.cloudApi;
    goView = host.goView;
    heroNotifyEntryRefresh = host.heroNotifyEntryRefresh;
    icon = host.icon;
    isModuleOn = host.isModuleOn;
    mailLoad = host.mailLoad;
    notify = host.notify;
    notifyUndoable = host.notifyUndoable;
    openConfirmPop = host.openConfirmPop;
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

  /* 模块内声明：原 index.html 顶层，消费者都在本模块 */
  let notifyGuardObserver = null;
  const notifyGuardedEls = new WeakSet();

  const NOTIFY_CHANNELS = [
    ['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],
    ['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']
  ];

  const NOTIFY_TPL_SCENES = [
    ['med', '用药'], ['task', '待办'], ['habit', '习惯'], ['water', '喝水'], ['move', '运动'],
    ['breathe', '478'], ['report', '小结'], ['notice', '自定义'], ['countdown', '倒数日'],
    ['debt', '还款'], ['test', '测试消息']
  ];

  /* v224：历史记录按提醒聚合渲染——一张卡 = 一次提醒，组内逐渠道标成败 */
  const NOTIFY_HIST_STATUS = {
    ok: ['成功', 'ok'], part: ['部分成功', 'p2'], fail: ['失败', 'warn'], skip: ['未发送', 'quiet']
  };

  const NOTIFY_HIST_CHIP = {
    ok: ['✓ 已发送', 'chip-ok'], fail: ['✗ 失败', 'chip-bad']
  };

  const NOTIFY_SRC_CN = {
    med: '用药', task: '待办', habit: '习惯', water: '喝水', move: '运动',
    breathe: '478', quit: '戒除', report: '小结', notice: '自定义',
    countdown: '倒数日', debt: '还款', browser: '浏览器', test: '测试'
  };

  const NOTIFY_KIND_CN = {
    med: '用药提醒', task: '待办到点', habit: '习惯提醒',
    water: '习惯提醒', move: '习惯提醒', breathe: '习惯提醒', quit: '习惯提醒',
    notice: '自定义提醒', countdown: '倒数日', debt: '还款提醒', report: '每日小结'
  };

  const NOTIFY_PRI_RANK = { '紧急': 0, '当日': 1, '日常': 2 };

  const SITE_TPL_FAKE = {
    '{验证码}': '123456',
    '{重置链接}': 'https://todo.csl88.top/?reset=1&token=预览占位',
    '{有效期}': '10 分钟',
    '{站点名}': '明序',
    '{用户邮箱}': 'you@example.com'
  };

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
    const kind = String((it && it.board) || remindKind(it));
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

  /* 阶段 4 批 F2 · C2 五道门（镜像 api/push.php lb_notify_effective_row）：
     ① global===false → 全静默；② 免打扰命中 → 不弹；③ 板块 on（模块按 isModuleOn，其余 row.on!==false）；
     ④ move 实例 on；⑤ channels 交集（仅 item.channels 为数组时；[]=全关；新 3 键缺键=false；实例优先）。
     opts.skipChannel=true（force 验证推送）：仅跳过 ⑤ 渠道门，仍受 ①②③④ 约束。 */
  function notifyEffectiveFor(it, opts) {
    const item = (it && typeof it === 'object') ? it : {};
    const route = (opts && opts.route) ? opts.route : V.notifyRoute;
    if (route && route.global === false) return { ok: false, reason: 'global', board: '' };
    if (route && notifyInQuietNow(route.quiet, opts && opts.nowHm)) return { ok: false, reason: 'quiet', board: '' };
    const bid = String(item.board || remindKind(item) || '');
    const def = NOTIFY_BOARDS.filter(function (b) { return b.id === bid; })[0] || null;
    let boardOn = true;
    if (def && def.module) boardOn = isModuleOn(def.module);
    else {
      const row = (route && route.boards && route.boards[bid]) || null;
      boardOn = !row || row.on !== false;
    }
    if (!boardOn) return { ok: false, reason: 'board', board: bid };
    let inst = null;
    const rOverride = (opts && opts.route) ? opts.route : undefined;
    if (bid === 'move' && item.sport) {
      inst = notifyMoveInstance(item.sport, rOverride);
      if (inst && inst.on === false) return { ok: false, reason: 'instance', board: bid };
    }
    const effCh = {};
    const base = notifyBoardChannels(bid, rOverride).ch || {};
    NOTIFY_CHANNELS.forEach(function (c) { effCh[c[0]] = !!base[c[0]]; });
    if (inst && inst.channels && typeof inst.channels === 'object') {
      const ich = inst.channels;
      NOTIFY_CHANNELS.forEach(function (c) {
        const k = c[0];
        /* 服务端 effective_row：实例 channels 覆盖板块；旧 3 键缺键沿旧语义视为放行，新 3 键缺键 false */
        effCh[k] = Object.prototype.hasOwnProperty.call(ich, k)
          ? !!ich[k] : (NTD_NEW_CH.indexOf(k) < 0);
      });
    }
    if (Array.isArray(item.channels)) {
      const allow = item.channels.map(String);
      NOTIFY_CHANNELS.forEach(function (c) {
        effCh[c[0]] = !!effCh[c[0]] && allow.indexOf(c[0]) >= 0;
      });
    }
    if (!(opts && opts.skipChannel) && !effCh.browser) {
      return { ok: false, reason: 'channel', board: bid, channels: effCh };
    }
    return { ok: true, reason: '', board: bid, channels: effCh };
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
      /* force = 授权后的验证推送：只跳过去重与 ⑤ 渠道门，仍受 ①②③④ 约束 */
      return force ? notifyEffectiveFor(i, { skipChannel: true }).ok : notifyEffectiveFor(i).ok;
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
  function notifyBoardChannels(bid, route) {
    const R = route || V.notifyRoute;
    const b = (R && R.boards && R.boards[bid]) || null;
    const def = NOTIFY_BOARD_FALLBACK[bid] || { wecom: true, mail: false, browser: true, dingtalk: false, feishu: false, scmax: false };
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
  function notifyMoveInstance(sportId, route) {
    const R = route || V.notifyRoute;
    const inst = (R && R.boards && R.boards.move &&
      R.boards.move.instances && R.boards.move.instances[sportId]) || null;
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
    if (NTD_NEW_CH.indexOf(ch) >= 0) {
      const nm = nrdChanCn(ch);
      if (nrdSecretError === 'forbidden') {
        return { ok: false, reason: '凭证由管理员配置，请联系管理员在「通知设置」里填写' + nm + '凭证' };
      }
      if (nrdSecretError) {
        return { ok: false, reason: '凭证状态读取失败：' + nrdSecretError + '（请到「通知设置」重试）' };
      }
      if (!nrdSecretStatus) {
        if (!nrdSecretLoading) { try { nrdLoadSecretStatus(); } catch (e) {} }
        return { ok: false, pending: true, reason: '正在检测' + nm + '凭证配置…' };
      }
      if (nrdSecretStatus.ready === false) {
        return { ok: false, reason: '加密组件不可用，' + nm + '凭证暂不可用' };
      }
      const sec = nrdSecretOf(ch) || { configured: false, usable: false };
      if (sec.usable) return { ok: true };
      if (!sec.configured) return { ok: false, reason: '还没配置' + nm + '凭证，请到「通知设置」里填写' };
      return { ok: false, reason: nm + '凭证不可用，请到「通知设置」里检查' };
    }
    return { ok: true };
  }

  /* index.html:8803–8807 */
  async function notifyChannelReady(ch) {
    if (NTD_NEW_CH.indexOf(ch) >= 0) {
      if (!nrdSecretStatus) await nrdLoadSecretStatus();
      return notifyChannelState(ch);
    }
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
    const isNew = NTD_NEW_CH.indexOf(ch) >= 0;
    if (isNew) {
      /* F1 口径：新 3 键缺键 = false（不能沿用旧渠道「缺键放行」） */
      const eff = notifyBoardChannels(bid).ch || {};
      if (eff[ch] !== true || !bch || bch[ch] !== true) {
        return { ok: false, target: 'notifyroute',
          reason: '该通知渠道（' + (nrdChanCn(ch)) + '）未启用，请前往通知路由开启此通知渠道' };
      }
    } else if (bch && bch[ch] === false) {
      return { ok: false, target: 'notifyroute',
        reason: '该通知渠道（' + nrdChanCn(ch) + '）未启用，请前往通知路由开启此通知渠道' };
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
      /* F2：新三渠道默认 off（未勾选是正常态），只有被用户勾选时才过门，避免一进页面就刷告警 */
      if (NTD_NEW_CH.indexOf(ch) >= 0 && !el.checked) return;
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

  /* index.html:9026–9030 */
  function notifyBoardName(id) {
    if (id === 'browser') return '浏览器';
    const hit = NOTIFY_BOARDS.filter(function (b) { return b.id === id; })[0];
    return hit ? hit.name : (id || '其他');
  }

  /* index.html:9032–9070 */
  async function notifyRouteLoad() {
    if (V.notifyRouteLoading || V.notifyRoute !== undefined) return;
    if (V.mode === 'landing' || !V.cloud.user) return;
    V.notifyRouteLoading = true;
    try {
      const r = await cloudApi('notify_prefs');
      V.notifyRoute = {
        boards: (r && r.boards) || null,
        quiet: (r && r.quietCfg) || { on: false, start: '23:00', end: '07:00' },
        report: (r && r.report) || { morning: '08:20', noon: '12:30', evening: '20:00' },
        templates: (r && r.templates) || null,
        kinds: (r && r.kinds) || {},
        global: !(r && r.global === false)
      };
      try {
        const p = await cloudApi('push_preview');
        V.notifyPlan = (p && Array.isArray(p.items)) ? p.items : [];
      } catch (e) {
        V.notifyPlan = [];
      }
      /* v268：站点邮件模板只有管理员能拉（服务端接口还有 lb_admin 兜底） */
      if (V.cloud.user && V.cloud.user.is_admin) {
        try {
          const st = await cloudApi('site_mail_tpl');
          V.siteMailTpl = (st && st.tpl) ? st.tpl : null;
          V.siteMailTplScenes = (st && Array.isArray(st.scenes)) ? st.scenes : [];
          V.siteMailTplVars = (st && Array.isArray(st.vars)) ? st.vars : [];
        } catch (e) {
          V.siteMailTpl = null;
        }
      }
    } catch (e) {
      V.notifyRoute = null;
      V.notifyPlan = [];
    }
    V.notifyRouteLoading = false;
    notifyHistoryLoad();
    if (V.view === 'notifyroute' || V.view === 'water' || V.view === 'breathe' || V.view === 'move') render();
  }

  /* index.html:9072–9084 */
  async function notifyHistoryLoad() {
    if (V.notifyHistoryLoading || V.notifyHistory !== undefined) return;
    if (V.mode === 'landing' || !V.cloud.user) return;
    V.notifyHistoryLoading = true;
    try {
      const r = await cloudApi('push_history');
      V.notifyHistory = (r && Array.isArray(r.items)) ? r.items : [];
    } catch (e) {
      V.notifyHistory = null;
    }
    V.notifyHistoryLoading = false;
    if (V.view === 'notifyroute') render();
  }

  /* index.html:9087–9091 */
  function renderNotifyHistory() {
    const box = document.getElementById('nr-hist-list');
    if (!box) return;
    box.innerHTML = notifyHistoryRowsHtml();
  }

  /* index.html:9101–9158 */
  function notifyHistoryRowsHtml() {
    const all = Array.isArray(V.notifyHistory) ? V.notifyHistory : [];
    /* 筛「失败」= 组内任一渠道失败（部分成功的卡也要能翻出来） */
    const list = V.nrHistFilter ? all.filter(function (r) {
      if (V.nrHistFilter === 'fail') {
        return (r.rows || []).some(function (x) { return x.status === 'fail'; });
      }
      return r.status === V.nrHistFilter;
    }) : all;
    if (!all.length) {
      return '<p class="nr-empty">暂无发送记录（服务端每次实际尝试发送时才开始记）。</p>';
    }
    if (!list.length) {
      return '<p class="nr-empty">没有符合筛选条件的记录。</p>';
    }
    const chanName = function (c) {
      const map = { wecom: '企微', mail: '邮件', browser: '浏览器', dingtalk: '钉钉', feishu: '飞书', scmax: 'Server酱' };
      return map[c] || (NOTIFY_CHAN_CN && NOTIFY_CHAN_CN[c]) || c;
    };
    return list.map(function (g) {
      const st = NOTIFY_HIST_STATUS[g.status] || [g.status, 'quiet'];
      const board = (V.notifyRoute && V.notifyRoute.boards && V.notifyRoute.boards[g.board]) || null;
      const browserOn = !!(board && board.channels && board.channels.browser);
      /* 渠道行：服务端各渠道的成败 + 浏览器（勾了就标「本地」） */
      /* v267：同一条提醒同一渠道折叠成一行，失败重试过就标出次数 */
      let chips = g.rows.map(function (row) {
        const spec = NOTIFY_HIST_CHIP[row.status];
        if (!spec) return '';
        const tries = Number(row.tries) || 1;
        const retryTag = (tries > 1 && row.status === 'fail')
          ? ' · 已重试 ' + (tries - 1) + ' 次' : '';
        return '<span class="nr-chip ' + spec[1] + '">' + esc(chanName(row.channel)) + ' ' + spec[0] +
          retryTag + '</span>';
      }).join('');
      if (browserOn) {
        chips += '<span class="nr-chip off">浏览器 · 本地</span>';
      }
      /* 失败原因：每个失败渠道一行 */
      const errs = g.rows.filter(function (row) { return row.status === 'fail' && row.error; })
        .map(function (row) {
          const tries = Number(row.tries) || 1;
          const retryTag = tries > 1 ? '（已尝试 ' + tries + ' 次）' : '';
          return '<span class="nr-err">' + esc(chanName(row.channel) + '：' + row.error + retryTag) + '</span>';
        }).join('');
      const skipNote = (g.status === 'skip' && g.rows[0] && g.rows[0].error)
        ? '<span class="nr-err">' + esc(g.rows[0].error) + '</span>' : '';
      const off = g.status === 'skip';
      return '<div class="nr-card' + (off ? ' off' : '') + '" style="cursor:default">' +
        '<span class="nr-ctop">' +
          '<span class="nr-badge ' + st[1] + '">' + st[0] + '</span>' +
          '<span class="nr-badge quiet">' + esc(NOTIFY_SRC_CN[g.kind] || g.kind || '提醒') + '</span>' +
          '<span class="nr-ctime">' + esc(String(g.at || '').replace('T', ' ').slice(0, 16)) + '</span>' +
        '</span>' +
        '<span class="nr-ctitle">' + esc(String(g.content || '').split('\n')[0] || '（无文案）') + '</span>' +
        (chips ? '<span class="nr-cchan"><span class="nr-chiplabel">渠道</span>' + chips + '</span>' : '') +
        skipNote + errs +
      '</div>';
    }).join('');
  }

  /* index.html:9160–9186 */
  function notifyHistoryHtml() {
    const all = Array.isArray(V.notifyHistory) ? V.notifyHistory : [];
    const nPart = all.filter(function (r) { return r.status === 'part'; }).length;
    const nFail = all.filter(function (r) { return r.status === 'fail'; }).length;
    const nSkip = all.filter(function (r) { return r.status === 'skip'; }).length;
    const stat = all.length
      ? all.length + ' 次 · 部分成功 ' + nPart + ' · 失败 ' + nFail + ' · 未发送 ' + nSkip
      : '还没开始记录';
    const opt = function (v, label) {
      return '<option value="' + v + '"' + (V.nrHistFilter === v ? ' selected' : '') + '>' + label + '</option>';
    };
    return notifyRoutePanel('历史推送记录', stat,
      '<p class="nr-note">服务端每次实际尝试发送时记一条：成功、失败（含返回提示）、因板块/实例停用而未发送。' +
        '浏览器本地通知不在这里；记录保留 14 天。<br>' +
        '<b>发送失败会按分钟自动重试</b>：在提醒时间前后 3 分钟窗口内，每分钟试一次，最多试 3 次，' +
        '成功即停；同一渠道没配置时压根不会发出，也不会每分钟重复记一条。' +
        '因此同一条提醒同一渠道在下面只显示一条，并标出「已重试 N 次」。</p>' +
      '<div class="nr-toolbar">' +
        '<label>状态<select id="nr-h-st">' +
          opt('', '全部') + opt('ok', '成功') + opt('part', '部分成功') + opt('fail', '失败') + opt('skip', '未发送') +
        '</select></label>' +
        '<span class="nr-spacer"></span>' +
        '<span class="nr-stat" id="nr-hist-stat">' + stat + '</span>' +
        '<button type="button" class="btn ghost" data-act="notify-hist-refresh">刷新</button>' +
      '</div>' +
      '<div class="nr-grid" id="nr-hist-list">' + notifyHistoryRowsHtml() + '</div>');
  }

  /* index.html:9188–9191 */
  function notifyRoutePanel(title, sub, body) {
    return '<div class="panel nr-panel"><h3>' + esc(title) +
      (sub ? '<span class="nr-sub">' + esc(sub) + '</span>' : '') + '</h3>' + body + '</div>';
  }

  /* index.html:9193–9220 */
  function notifyRouteGlobalHtml() {
    const on = !(V.notifyRoute && V.notifyRoute.global === false);
    const pushOn = !!(V.pushCfg && V.pushCfg.enabled);
    const mailOn = !!(V.mailCfg && V.mailCfg.enabled && V.mailCfg.hasSecret);
    const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'default';
    const row = function (name, ok, okText, badText, act, actText) {
      return '<div class="nr-ch"><b>' + name + '</b><span class="nr-dot ' + (ok ? 'ok' : 'bad') + '"></span>' +
        '<span class="muted-sm">' + esc(ok ? okText : badText) + '</span>' +
        (act ? '<button type="button" class="nr-ch-act" data-act="' + act + '">' + esc(actText) + '</button>' : '') +
        '</div>';
    };
    return notifyRoutePanel('全局总控', '总闸门与渠道',
      '<div class="nr-master">' +
        '<span class="nr-gl">通知总开关</span>' +
        '<button type="button" class="nr-sw' + (on ? ' on' : '') + '" data-act="notify-global-toggle"></button>' +
        '<span class="nr-note-inline">' + (on ? '按下面的板块与渠道正常发送' : '已全部暂停，板块配置保持不变') + '</span>' +
      '</div>' +
      '<div class="nr-chs">' +
        row('企业微信', pushOn, '已配置，服务正常', '未配置：去「配置」页填机器人地址',
            pushOn ? 'nr-wecom-toggle' : '', pushOn ? '暂停' : '') +
        row('邮件', mailOn, '已配置，服务正常', '未配置：去「配置」页配 SMTP',
            'nr-mail-goto', mailOn ? '去调整' : '去配置') +
        row('浏览器', perm === 'granted', '已授权', perm === 'denied' ? '被系统拦截' : '未授权',
            perm === 'granted' ? '' : 'nr-browser-enable', perm === 'granted' ? '' : '开启通知') +
      '</div>' +
      '<p class="nr-note">浏览器是页面本地通知（关网页即失效）；企业微信与邮件由服务器到点发送。' +
      '未通过配置检测的渠道不会发送。</p>');
  }

  /* index.html:9222–9226 */
  function notifyBoardOn(def) {
    if (def.module) return isModuleOn(def.module);
    const row = V.notifyRoute && V.notifyRoute.boards ? V.notifyRoute.boards[def.id] : null;
    return !row || row.on !== false;
  }

  /* index.html:9229–9237 */
  function notifyChannelAllOn(ch) {
    if (!V.notifyRoute || !V.notifyRoute.boards) return false;
    let all = true;
    NOTIFY_BOARDS.forEach(function (def) {
      const eff = notifyBoardChannels(def.id).ch;
      if (!eff[ch]) all = false;
    });
    return all;
  }

  /* index.html:9239–9297 */
  function notifyRouteBoardsHtml() {
    const boards = (V.notifyRoute && V.notifyRoute.boards) || {};
    const rows = NOTIFY_BOARDS.map(function (def) {
      const on = notifyBoardOn(def);
      const ch = (boards[def.id] && boards[def.id].channels) || {};
      const cells = NOTIFY_CHANNELS.map(function (c) {
        const onCh = !!ch[c[0]];
        return '<td><button type="button" class="nr-chk' + (onCh && on ? ' on' : '') + '"' +
          (on ? '' : ' disabled') + ' data-act="notify-board-ch" data-b="' + def.id + '" data-ch="' + c[0] + '"' +
          ' title="' + esc(def.name + ' · ' + c[1] + (onCh ? '已勾选' : '未勾选')) + '">' +
          (onCh ? '✓' : '') + '</button></td>';
      }).join('');
      const entryTxt = def.entry === 'dual'
        ? '<small class="nr-entry">' + esc('✓ 与「' + (def.entryName || '模块页') + '」同一份设置') +
          (def.inst ? ' · 每个运动可单独开关' : '') + '</small>'
        : '';
      return '<tr class="' + (on ? '' : 'off') + '">' +
        '<td><span class="nr-name"><span class="nr-ico">' + def.icon + '</span><span><b>' + esc(def.name) + '</b>' +
          '<small>' + (def.module ? '跟随功能模块开关' : (on ? '已启用' : '已停用 · 数据保留')) + '</small>' +
          entryTxt + '</span></span></td>' +
        '<td><button type="button" class="nr-sw' + (on ? ' on' : '') + '" data-act="notify-board-toggle" data-b="' + def.id + '"' +
          ' title="' + (def.module ? '去「功能模块」页开关' : (on ? '停用' : '启用')) + '"></button></td>' +
        cells + '</tr>';
    }).join('');

    const q = (V.notifyRoute && V.notifyRoute.quiet) || { on: false, start: '23:00', end: '07:00' };
    const rep = (V.notifyRoute && V.notifyRoute.report) || { morning: '08:20', noon: '12:30', evening: '20:00' };
    return notifyRoutePanel('板块总控 · 模块启用 + 通知通道矩阵', '模块类板块的启用跟随「功能模块」，这里只配渠道',
      '<p class="nr-note">停用 = 导航入口隐藏 + 提醒停止 + 数据保留；渠道留空 = 功能照常用、只是不推送。' +
        '标「同一份设置」的板块，在模块页和这里改渠道都生效（v216 起）。</p>' +
      '<div class="nrd-matrix"><table class="nr-table"><thead><tr><th>板块</th><th>启用</th>' +
        NOTIFY_CHANNELS.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="nr-global">' +
        '<span class="nr-gl">免打扰时间段</span>' +
        '<button type="button" class="nr-sw' + (q.on ? ' on' : '') + '" data-act="notify-quiet-toggle"></button>' +
        '<label>从 <input type="time" id="nr-quiet-start" value="' + esc(q.start) + '"></label>' +
        '<label>到 <input type="time" id="nr-quiet-end" value="' + esc(q.end) + '"></label>' +
        '<span class="nr-note-inline">命中时段跳过、不补发；开始晚于结束即跨夜</span>' +
        '<span class="nr-master-wrap">' +
          '<span class="nr-gl">渠道一键开关</span>' +
          NOTIFY_CHANNELS.map(function (c) {
            const allOn = notifyChannelAllOn(c[0]);
            return '<span class="nr-master-ch"><b>' + c[1] + '</b>' +
              '<button type="button" class="nr-sw' + (allOn ? ' on' : '') +
                '" data-act="notify-channel-master" data-ch="' + c[0] + '"' +
                ' title="一键' + (allOn ? '关闭' : '打开') + '所有板块的' + c[1] + '渠道"></button></span>';
          }).join('') +
        '</span>' +
      '</div>' +
      '<div class="nr-global">' +
        '<span class="nr-gl">每日小结时刻</span>' +
        '<label>早报 <input type="time" id="nr-rep-morning" value="' + esc(rep.morning) + '"></label>' +
        '<label>午报 <input type="time" id="nr-rep-noon" value="' + esc(rep.noon) + '"></label>' +
        '<label>小结 <input type="time" id="nr-rep-evening" value="' + esc(rep.evening) + '"></label>' +
        '<span class="nr-note-inline">留空即不发那一条</span>' +
      '</div>' +
      '<p class="nr-note">所有改动（板块开关 / 渠道勾选 / 免打扰 / 小结时刻）都会<b>自动保存</b>，无需手动点保存。</p>');
  }

  /* index.html:9300–9389 */
  function notifyRouteTplUserBodyHtml() {

    const t = V.notifyRoute && V.notifyRoute.templates;
    if (!t || !t.scenes) {
      return notifyRoutePanel('文案模板', '', '<p class="muted-sm">正在加载…</p>');
    }
    const row = t.scenes[V.notifyTplScene] || { title: '', body: '', browser: '' };
    const mail = t.mail || { color: 'blue', footer: '', mode: 'html' };
    const chips = NOTIFY_TPL_SCENES.map(function (s) {
      return '<button type="button" class="nr-chip' + (s[0] === V.notifyTplScene ? ' on' : '') +
        '" data-act="notify-tpl-scene" data-s="' + s[0] + '">' + s[1] + '</button>';
    }).join('');
    /* v291：{药品名称} / {服药方式} 是用药专属变量，只在「用药」场景露出。
       v295：同一张表扩成「按场景白名单」——只过滤变量条与对照表两处，
       渲染层（notifyTplVars + 后端变量表）始终是全量键，历史模板里的
       跨场景占位符照旧能换成空串，不会被当未知变量原样露出。 */
    const VARS_BY_SCENE = {
      '{药品名称}': ['med'],
      '{服药方式}': ['med'],
      '{任务截止}': ['task'],
      '{任务优先级}': ['task'],
      '{标签}': ['task'],
      '{子任务进度}': ['task'],
      '{习惯进度}': ['habit', 'water', 'breathe'],
      '{习惯剩余}': ['habit', 'water', 'breathe'],
      '{习惯截止}': ['habit'],
      '{运动目标}': ['move'],
      '{运动模式}': ['move'],
      '{上次运动}': ['move'],
    /* v313：倒数日专属 —— 只在「倒数日」场景露出。
       v314：后端 api/push.php 的 $vars 已上线并跑过单测，变量放开。
       （v313 曾用 CD_TPL_VARS_READY=false 挡住：那时后端不认，露出会发出字面量） */
      '{倒数日名称}': ['countdown'],
      '{剩余天数}': ['countdown'],
      '{目标日期}': ['countdown'],
      '{每年第几次}': ['countdown'],
      '{倒数日分类}': ['countdown']
    };
    const CD_TPL_VARS_READY = true;
    const CD_TPL_VARS = ['{倒数日名称}', '{剩余天数}', '{目标日期}', '{每年第几次}', '{倒数日分类}'];
    const vars = ['{标题}', '{正文}', '{时间}', '{类目}', '{场景}', '{来源}', '{功能}', '{优先级}', '{浏览器文案}',
      '{日期}', '{星期}',
      '{任务截止}', '{任务优先级}', '{标签}', '{子任务进度}',
      '{习惯进度}', '{习惯剩余}', '{习惯截止}',
      '{运动目标}', '{运动模式}', '{上次运动}',
      '{倒数日名称}', '{剩余天数}', '{目标日期}', '{每年第几次}', '{倒数日分类}',
      '{药品名称}', '{服药方式}']
      .filter(function (v) {
        const only = VARS_BY_SCENE[v];
        return !only || only.indexOf(V.notifyTplScene) >= 0;
      })
      .filter(function (v) {
        return CD_TPL_VARS_READY || CD_TPL_VARS.indexOf(v) < 0;
      });
    const vv = notifyTplVars();
    const varRows = vars.map(function (v) {
      return '<div class="nr-varrow"><code>' + v + '</code><span>' +
        esc(String(vv[v] === undefined ? '' : vv[v])) + '</span></div>';
    }).join('');
    return       '<div class="nr-chips">' + chips + '</div>' +
      '<div class="nr-tpl-grid">' +
        '<div class="nr-tpl-form">' +
          '<label>标题<textarea id="nr-tpl-title" rows="2">' + esc(row.title) + '</textarea></label>' +
          '<label>正文<textarea id="nr-tpl-body" rows="4">' + esc(row.body) + '</textarea></label>' +
          '<label>浏览器文案<textarea id="nr-tpl-browser" rows="2">' + esc(row.browser) + '</textarea></label>' +
          '<div class="nr-varlabel">点变量插入光标处</div>' +
          '<div class="nr-vars">' + vars.map(function (v) {
            return '<button type="button" class="nr-var" data-act="notify-tpl-insert" data-v="' + v + '">' + v + '</button>';
          }).join('') + '</div>' +
          '<div class="nr-vartable">' + varRows + '</div>' +
          '<div class="nr-mailrow">' +
            '<span class="nr-gl">邮件样式</span>' +
            '<button type="button" class="nr-chip' + (mail.mode !== 'plain' ? ' on' : '') +
              '" data-act="notify-tpl-mailmode" data-m="html">HTML 卡片</button>' +
            '<button type="button" class="nr-chip' + (mail.mode === 'plain' ? ' on' : '') +
              '" data-act="notify-tpl-mailmode" data-m="plain">纯文本</button>' +
            '<label class="nr-colorpick">主题色 <input type="color" id="nr-tpl-color" value="' +
              notifyColorHex(mail.color) + '"></label>' +
            '<label class="nr-foot">页脚 <input type="text" id="nr-tpl-footer" maxlength="60" value="' +
              esc(mail.footer || '') + '"></label>' +
          '</div>' +
          '<div class="nr-actions">' +
            '<button type="button" class="btn primary" data-act="notify-tpl-save">保存模板</button>' +
            '<button type="button" class="btn ghost" data-act="notify-tpl-reset">恢复本场景</button>' +
            '<button type="button" class="btn ghost" data-act="notify-tpl-reset-all">恢复全部</button>' +
          '</div>' +
        '</div>' +
        '<div class="nr-tpl-preview" id="nr-tpl-preview"></div>' +
      '</div>';
  }

  /* index.html:9391–9417 */
  function notifyRouteTplHtml() {
    /* v268：管理员多一个「站点邮件」分类（注册验证码 / 找回密码链接）。
       普通用户整个分类都不渲染——这两封邮件是全站一份的。 */
    const isAdmin = !!(V.cloud.user && V.cloud.user.is_admin);
    if (!isAdmin) {
      const t = V.notifyRoute && V.notifyRoute.templates;
      if (!t || !t.scenes) {
        return notifyRoutePanel('文案模板', '', '<p class="muted-sm">正在加载…</p>');
      }
      return notifyRoutePanel('文案模板', '改完点保存；变量只读，值由真实数据填充',
        notifyRouteTplUserBodyHtml());
    }
    const tabBar = '<div class="nr-chips">' +
      '<button type="button" class="nr-chip' + (V.siteMailTplTab === 'user' ? ' on' : '') +
      '" data-act="notify-tpl-tab" data-t="user">提醒文案</button>' +
      '<button type="button" class="nr-chip' + (V.siteMailTplTab === 'site' ? ' on' : '') +
      '" data-act="notify-tpl-tab" data-t="site">站点邮件（管理员）</button></div>';
    if (V.siteMailTplTab === 'site') {
      return notifyRoutePanel('文案模板', '站点邮件 · 全站一份', tabBar + notifySiteTplHtml());
    }
    const t = V.notifyRoute && V.notifyRoute.templates;
    if (!t || !t.scenes) {
      return notifyRoutePanel('文案模板', '', tabBar + '<p class="muted-sm">正在加载…</p>');
    }
    return notifyRoutePanel('文案模板', '改完点保存；变量只读，值由真实数据填充',
      tabBar + notifyRouteTplUserBodyHtml());
  }

  /* index.html:9420–9494 */
  function notifyTplVars() {
    /* v214：优先用「数据列表」里点中的那一条，让模板预览能对照真实内容 */
    let sample = null;
    if (V.nrActiveItem) {
      sample = notifyPlanRows().filter(function (r) { return r.id === V.nrActiveItem; })[0] || null;
    }
    if (!sample) {
      sample = (V.notifyPlan || []).filter(function (it) {
        return (it.source || it.kind) === V.notifyTplScene;
      })[0] || null;
    }
    const kind = sample ? String(sample.kind || '') : V.notifyTplScene;
    const src = sample ? String(sample.source || sample.kind || '') : V.notifyTplScene;
    /* v295：新增变量的预览值 —— 口径必须与 api/push.php 的渲染函数逐字一致，
       否则「预览所见」与「实发」又会分叉（同一个坑 v291 刚踩过）。 */
    const sTarget = sample ? Number(sample.target || 0) : 0;
    const sCount = sample ? Number(sample.count || 0) : 0;
    const sUnit = sample ? String(sample.unit || '') : '';
    const sTotal = sample ? Number(sample.subtaskTotal || 0) : 0;
    const sDone = sample ? Number(sample.subtaskDone || 0) : 0;
    const sDate = sample && sample.date ? String(sample.date) : todayStr();
    const sDueTime = sample ? String(sample.dueTime || '') : '';
    const wk = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const dObj = new Date(sDate + 'T00:00:00');
    /* v313：倒数日场景的预览样本 —— 取「离今天最近」的那条 */
    const cdS = (V.notifyTplScene === 'countdown')
      ? (LB.alive.countdowns().map(function (c) { return { c: c, cy: cdCycle(c) }; })
          .sort(function (a, b) { return Math.abs(a.cy.days) - Math.abs(b.cy.days); })[0] || null)
      : null;
    return {
      '{标题}': sample ? String(sample.title || '') : '标题示例',
      '{正文}': sample ? String(sample.body || '') : '正文示例',
      /* v258：用药场景的纯药名（后端 medName）；别的场景没有这个字段，留空 */
      '{药品名称}': sample ? String(sample.medName || '') : '',
      '{时间}': sample && sample.time ? String(sample.time) : '08:00',
      '{类目}': NOTIFY_KIND_CN[kind] || ((V.notifyRoute && V.notifyRoute.kinds && V.notifyRoute.kinds[kind]) || '类目'),
      '{场景}': NOTIFY_KIND_CN[kind] || notifyBoardName(V.notifyTplScene),
      '{来源}': NOTIFY_SRC_CN[src] || notifyBoardName(V.notifyTplScene),
      '{功能}': NOTIFY_SRC_CN[src] || notifyBoardName(V.notifyTplScene),
      '{优先级}': sample ? String(sample.priority || '日常') : '日常',
      '{浏览器文案}': '浏览器文案示例',
      /* v295：待办 —— due 必然等于当天，所以只拼截止时刻（方案 A） */
      '{任务截止}': (sample && kind === 'task') ? (/^([01]\d|2[0-3]):[0-5]\d$/.test(sDueTime) ? '今天 ' + sDueTime : '今天') : '',
      '{任务优先级}': sample ? String(sample.taskPriority || '') : '',
      '{标签}': sample ? String(sample.tag || '') : '',
      '{子任务进度}': sTotal > 0 ? ((sTotal - sDone) > 0 ? '还剩 ' + (sTotal - sDone) + ' 项' : '已全部完成') : '',
      /* v295：习惯 / 喝水 / 478 —— 多次型才给数字，单次型留空 */
      '{习惯进度}': sTarget > 1 ? (sCount + '/' + sTarget + (sUnit || '次')) : '',
      '{习惯剩余}': sTarget > 1
        ? (Math.max(0, sTarget - sCount) > 0 ? '还差 ' + Math.max(0, sTarget - sCount) + (sUnit || '次') : '已达标')
        : '',
      '{习惯截止}': sample ? String(sample.deadline || '') : '',
      /* v296：运动三项 —— 目标与上次记录都带单位，空值给空串 */
      '{运动目标}': (sample && Number(sample.moveTarget || 0) > 0)
        ? (Number(sample.moveTarget) + (sample.moveUnit ? ' ' + sample.moveUnit : ''))
        : '',
      '{运动模式}': sample ? String(sample.moveName || '') : '',
      '{上次运动}': (sample && String(sample.moveLast || '') !== '')
        ? (String(sample.moveLast) + (sample.moveUnit ? ' ' + sample.moveUnit : ''))
        : '',
      '{日期}': sDate,
      '{星期}': isNaN(dObj.getTime()) ? '' : wk[dObj.getDay()],
      /* v313：倒数日五项 —— 排程样本里带了就用样本，没带就取「最近的一条」现算，
         保证在文案编辑器里选到倒数日场景时，对照表不是一片空白 */
      '{倒数日名称}': sample && sample.cdName ? String(sample.cdName) : (cdS ? String(cdS.c.title || '') : ''),
      '{剩余天数}': (sample && sample.cdLeft !== undefined && sample.cdLeft !== null && sample.cdLeft !== '')
        ? String(sample.cdLeft) : (cdS ? String(cdS.cy.days) : ''),
      '{目标日期}': sample && sample.cdDate ? String(sample.cdDate) : (cdS ? String(cdS.cy.target) : ''),
      '{每年第几次}': (sample && Number(sample.cdNth) > 0) ? String(sample.cdNth)
        : (cdS && cdS.c.repeat === 'yearly' ? String(cdS.cy.nth) : ''),
      '{倒数日分类}': sample && sample.cdCat ? cdCatName(sample.cdCat) : (cdS ? cdCatName(cdS.c.cat) : ''),
      /* v295：补上此前缺失的 {服药方式} 示例值（缺口 05） */
      '{服药方式}': sample ? String(sample.mealText || '') : ''
    };
  }

  /* index.html:9496–9500 */
  function notifyTplApply(s, vars) {
    return String(s || '').replace(/\{[^{}]+\}/g, function (m) {
      return vars[m] !== undefined ? vars[m] : m;
    });
  }

  /* index.html:9503–9507 */
  function notifyColorHex(color) {
    if (/^#[0-9a-fA-F]{6}$/.test(color || '')) return String(color).toLowerCase();
    const palette = { blue: '#2C68FF', green: '#0c6e42', amber: '#8a5808', red: '#b3261e' };
    return palette[color] || palette.blue;
  }

  /* index.html:9511–9523 */
  function notifyLogoHtml(size) {
    size = size || 30;
    const id = 'nlsg' + (++notifyLogoSvgSeq);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 1024 1024" style="display:block;border-radius:7px">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="283" x2="0" y2="737" gradientUnits="userSpaceOnUse">'
      + '<stop offset="0" stop-color="#4daaf0"/><stop offset="0.5" stop-color="#2863c8"/><stop offset="1" stop-color="#0b2e9b"/></linearGradient></defs>'
      + '<path fill="url(#' + id + ')" d="M370 283H654C707 283 747 325 747 378V640C747 693 707 737 654 737H370C317 737 277 693 277 640V378C277 325 317 283 370 283Z"/>'
      + '<g fill="#fff">'
      + '<path d="M371 504 399 425C404 411 414 404 426 404 435 404 441 408 448 416L515 490C523 499 533 501 542 491L620 412C627 405 635 403 643 404 657 405 667 415 667 429V584C667 599 657 609 643 609 628 609 617 599 617 584V496C617 488 614 485 608 490L544 558C533 569 520 568 510 557L444 484C439 479 435 479 432 485L427 500C426 504 425 505 421 505Z"/>'
      + '<path d="M357 527H425C432 527 437 532 437 538 437 545 432 550 425 550H357C350 550 345 545 345 538 345 532 350 527 357 527Z"/>'
      + '<path d="M356 584H438C445 584 450 589 450 595 450 602 445 607 438 607H356C349 607 344 602 344 595 344 589 349 584 356 584Z"/>'
      + '</g></svg>';
  }

  /* index.html:9526–9546 */
  function notifyMailCardHtml(title, body, footer, color, bodyIsHtml) {
    const c = notifyColorHex(color);
    const t = esc(title);
    const b = bodyIsHtml ? body : esc(body).replace(/\n/g, '<br>');
    const f = esc(footer || '');
    const foot = f !== ''
      ? '<div style="margin-top:18px;padding-top:12px;border-top:1px solid #e6e9ef;font-size:12px;color:#7a8494">' + f + '</div>'
      : '';
    /* v286：logo + 标题同行（标题即文案编辑部的 title），logo 常驻内联 SVG */
    const head = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr>' +
      '<td style="vertical-align:middle;width:30px">' + notifyLogoHtml(30) + '</td>' +
      '<td style="vertical-align:middle;padding-left:10px;font-size:17px;font-weight:700;color:#1c2430">' + t + '</td>' +
      '</tr></table>';
    return '<div style="padding:14px;background:#f4f6fa;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">' +
      '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e6e9ef">' +
      '<div style="height:4px;background:' + c + '"></div>' +
      '<div style="padding:20px 22px">' +
      head +
      '<div style="font-size:14px;line-height:1.7;color:#333b48">' + b + '</div>' + foot +
      '</div></div></div>';
  }

  /* index.html:9548–9582 */
  function notifyTplPreview() {
    const box = document.getElementById('nr-tpl-preview');
    if (!box) return;
    const t = V.notifyRoute && V.notifyRoute.templates;
    const scene = (t && t.scenes && t.scenes[V.notifyTplScene]) || {};
    const mail = (t && t.mail) || { color: 'blue', footer: '', mode: 'html' };
    const elTitle = document.getElementById('nr-tpl-title');
    const elBody = document.getElementById('nr-tpl-body');
    const elFoot = document.getElementById('nr-tpl-footer');
    const vars = notifyTplVars();
    const title = notifyTplApply(elTitle ? elTitle.value : (scene.title || ''), vars);
    const body = notifyTplApply(elBody ? elBody.value : (scene.body || ''), vars);
    const browserText = notifyTplApply(scene.browser || '{浏览器文案}', vars) || body;
    const footer = elFoot ? elFoot.value : (mail.footer || '');

    let mailHtml = '';
    if (mail.mode !== 'plain') {
      const cardHtml = notifyMailCardHtml(title, body, footer, mail.color);
      mailHtml = '<div class="nr-prev-label">邮件卡片</div>' +
        '<div class="nr-mailprev">' + cardHtml + '</div>' +
        '<details class="nr-src"><summary>查看 HTML 源码</summary><pre>' + esc(cardHtml) + '</pre></details>';
    } else {
      mailHtml = '<div class="nr-prev-label">邮件（纯文本）</div>' +
        '<div class="nr-prev-b">' + esc(title + '\n' + body).replace(/\n/g, '<br>') + '</div>';
    }

    box.innerHTML =
      '<div class="nr-prev-label">服务端通知</div>' +
      '<div class="nr-prev-t">' + esc(title) + '</div>' +
      '<div class="nr-prev-b">' + esc(body).replace(/\n/g, '<br>') + '</div>' +
      '<div class="nr-prev-label">浏览器本地通知</div>' +
      '<div class="nr-prev-t">明序</div>' +
      '<div class="nr-prev-b">' + esc(browserText).replace(/\n/g, '<br>') + '</div>' +
      mailHtml;
  }

  /* index.html:9584–9592 */
  function notifyInQuietNow(q, hmOverride) {
    if (!q || !q.on) return false;
    let hm = String(hmOverride || '');
    if (!/^\d{2}:\d{2}$/.test(hm)) {
      const d = new Date();
      hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    }
    const s = q.start || '23:00';
    const e = q.end || '07:00';
    if (s === e) return false;
    return s < e ? (hm >= s && hm < e) : (hm >= s || hm < e);
  }

  /* index.html:9599–9611 */
  function notifyRowChannels(r) {
    if (r.board === 'move' && r.sport) {
      const inst = notifyMoveInstance(r.sport);
      if (inst && inst.channels) return { ch: inst.channels, scope: 'instance', item: null };
    }
    const board = notifyBoardChannels(r.board).ch;
    if (!r.channels) return { ch: board, scope: 'board', item: null };
    const eff = {};
    ['wecom', 'mail', 'browser'].forEach(function (c) {
      eff[c] = !!board[c] && r.channels.indexOf(c) >= 0;
    });
    return { ch: eff, scope: 'item', item: r.channels };
  }

  /* index.html:9613–9637 */
  function notifyRowState(r) {
    if (V.notifyRoute && V.notifyRoute.global === false) return '总开关关闭';
    const row = (V.notifyRoute && V.notifyRoute.boards) ? V.notifyRoute.boards[r.board] : null;
    if (r.local) {
      const bch = (row && row.channels) || null;
      if (bch && bch.browser === false) return '渠道停用';
      return '本地';
    }
    /* v216：move 条目优先看实例开关（运动弹窗存的那个） */
    if (r.board === 'move' && r.sport) {
      const inst = notifyMoveInstance(r.sport);
      if (inst && inst.on === false) return '已关闭';
    }
    if (row && row.on === false) return '板块停用';
    /* v261：按「实际会走的渠道」判，而不是只看板块 */
    const eff = notifyRowChannels(r);
    const anyOn = !!(eff.ch.wecom || eff.ch.mail || eff.ch.browser);
    if (!anyOn) {
      if (eff.scope === 'item' && eff.item && eff.item.length === 0) return '条目未选渠道';
      if (eff.scope === 'item') return '渠道被板块拦下';
      return '渠道留空';
    }
    if (notifyInQuietNow(V.notifyRoute && V.notifyRoute.quiet)) return '免打扰';
    return '会发送';
  }

  /* index.html:9662–9672 */
  function notifyLocalKind(it) {
    const k = String((it && it.key) || '');
    const t = String((it && it.text) || '');
    if (k.indexOf('med') === 0) return 'med';
    if (k.indexOf('task') === 0) return 'task';
    if (k.indexOf('notice') === 0) return 'notice';
    if (t.indexOf('喝水') >= 0) return 'water';
    if (t.indexOf('478') >= 0) return 'breathe';
    if (t.indexOf('运动') >= 0) return 'move';
    return 'habit';
  }

  /* index.html:9674–9726 */
  function notifyPlanRows() {
    const rows = [];
    (V.notifyPlan || []).forEach(function (it) {
      const src = String(it.source || it.kind || '');
      /* v297：**先整条铺开再覆盖归一化字段**。原来是白名单拼行，v295/v296 新增的
         模板变量（标签 / 截止时刻 / 子任务 / 习惯进度 / 运动目标…）全被丢掉，
         表现就是「点一张卡片，变量对照表里这些行突然变空」。以后 push_preview
         再加字段，这里不用跟着改。 */
      rows.push(Object.assign({}, it, {
        id: String(it.id || '') || (String(it.kind || '') + '-' + String(it.time || '')),
        time: String(it.time || ''),
        kind: String(it.kind || ''),
        source: src,
        board: src,
        sport: String(it.sport || ''),
        priority: String(it.priority || '日常'),
        title: String(it.title || ''),
        body: String(it.body || ''),
        /* v261：条目级渠道原样带上来。null = 没设置（走板块）；[] = 一个都不走 */
        channels: Array.isArray(it.channels) ? it.channels : null,
        local: false
      }));
    });
    if (typeof remindItems === 'function') {
      let local = [];
      try { local = remindItems() || []; } catch (e) { local = []; }
      local.forEach(function (it) {
        const b = notifyLocalKind(it);
        /* 类目跟服务端口径一致：喝水/运动/478 都属于「习惯提醒」，细分放 source；
           自定义提醒（notice）单独成类 */
        const kind = b === 'notice' ? 'notice' : ((b === 'med' || b === 'task') ? b : 'habit');
        rows.push({
          id: 'local-' + String(it.key || ''),
          time: String(it.time || ''),
          kind: kind,
          source: b,
          board: b,
          priority: b === 'med' ? '紧急' : '日常',
          title: '浏览器本地提醒',
          body: String(it.text || ''),
          local: true
        });
      });
    }
    /* 有时刻的按时间升序；本地条目没有时刻，固定排最后 */
    rows.sort(function (a, b) {
      if (a.time === b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
    return rows;
  }

  /* index.html:9728–9749 */
  function notifyPlanFiltered(rows) {
    const out = rows.filter(function (r) {
      if (V.nrFilter.cat && r.kind !== V.nrFilter.cat) return false;
      if (V.nrFilter.pri && r.priority !== V.nrFilter.pri) return false;
      if (V.nrFilter.st && notifyRowState(r) !== V.nrFilter.st) return false;
      return true;
    });
    const rank = function (p) {
      return NOTIFY_PRI_RANK[p] === undefined ? 9 : NOTIFY_PRI_RANK[p];
    };
    out.sort(function (a, b) {
      const ta = a.time || '99:99';
      const tb = b.time || '99:99';
      if (V.nrFilter.sort === 'time') return ta.localeCompare(tb) || rank(a.priority) - rank(b.priority);
      if (V.nrFilter.sort === 'category') {
        return String(a.kind).localeCompare(String(b.kind)) ||
          rank(a.priority) - rank(b.priority) || ta.localeCompare(tb);
      }
      return rank(a.priority) - rank(b.priority) || ta.localeCompare(tb);
    });
    return out;
  }

  /* index.html:9751–9753 */
  function notifyPriClass(p) {
    return p === '紧急' ? 'p1' : (p === '当日' ? 'p2' : (p === '日常' ? 'p3' : ''));
  }

  /* index.html:9756–9775 */
  function notifyCardChanRow(r) {
    const closed = notifyRowState(r) === '已关闭';
    if (closed) {
      return '<span class="nr-cchan"><span class="nr-chiplabel">渠道</span>' +
        '<span class="nr-chipnote">这个运动的通知已关闭，不会走任何渠道</span></span>';
    }
    /* v261：画「实际会走的渠道」（条目 ∩ 板块），不是只画板块那三格 */
    const eff = notifyRowChannels(r);
    const ch = eff.ch;
    const mk = function (name, on) {
      return '<span class="nr-chip' + (on ? ' on' : ' off') + '">' + name + ' ' + (on ? '●' : '○') + '</span>';
    };
    const note = eff.scope === 'item'
      ? (eff.item && eff.item.length === 0
        ? '<span class="nr-chipnote">这条没选任何渠道，不会推送</span>'
        : '<span class="nr-chipnote">已按条目选的渠道取交集</span>')
      : '';
    return '<span class="nr-cchan"><span class="nr-chiplabel">渠道</span>' +
      mk('企微', !!ch.wecom) + mk('邮件', !!ch.mail) + mk('浏览器', !!ch.browser) + note + '</span>';
  }

  /* index.html:9777–9812 */
  function notifyPlanCardsHtml(list) {
    if (!list.length) {
      return '<p class="nr-empty">没有符合条件的数据项，请调整筛选条件。</p>';
    }
    let html = '';
    let lastGroup = null;
    list.forEach(function (r) {
      let group = null;
      if (V.nrFilter.sort === 'priority') group = r.priority || '其他';
      else if (V.nrFilter.sort === 'category') group = NOTIFY_KIND_CN[r.kind] || r.kind || '其他';
      if (group && group !== lastGroup) {
        html += '<div class="nr-group">' + esc(group) + '</div>';
        lastGroup = group;
      }
      const st = notifyRowState(r);
      const off = (st === '板块停用' || st === '免打扰' || st === '总开关关闭' ||
        st === '渠道留空' || st === '渠道停用' || st === '条目未选渠道' || st === '渠道被板块拦下');
      html += '<button type="button" class="nr-card' + (off ? ' off' : '') +
          (V.nrActiveItem && V.nrActiveItem === r.id ? ' on' : '') +
          '" data-act="notify-plan-item" data-id="' + esc(r.id) + '">' +
        '<span class="nr-ctop">' +
          '<span class="nr-badge ' + notifyPriClass(r.priority) + '">' + esc(r.priority || '日常') + '</span>' +
          '<span class="nr-badge quiet">' + esc(NOTIFY_KIND_CN[r.kind] || r.kind || '提醒') + '</span>' +
          '<span class="nr-ctime">' + esc(r.local ? (r.time || '手动') : (r.time || '—')) + '</span>' +
          '<span class="nr-badge' + (off ? ' warn' : ' quiet') + '">' + esc(st) + '</span>' +
        '</span>' +
        '<span class="nr-ctitle">' + esc(r.title || NOTIFY_SRC_CN[r.source] || '提醒') + '</span>' +
        '<span class="nr-cbody">' + esc(String(r.body || '').replace(/\n/g, ' · ')) + '</span>' +
        '<span class="nr-cmeta">功能：' + esc(NOTIFY_SRC_CN[r.source] || '—') +
          ' · 来源：' + esc(r.local ? '浏览器本地' : '服务端排程') +
          ' · ' + esc(r.id || '—') + '</span>' +
        notifyCardChanRow(r) +
      '</button>';
    });
    return html;
  }

  /* index.html:9815–9828 */
  function renderNotifyPlanList() {
    const box = document.getElementById('nr-grid');
    if (!box) return;
    const all = notifyPlanRows();
    const list = notifyPlanFiltered(all);
    box.innerHTML = notifyPlanCardsHtml(list);
    const stat = document.getElementById('nr-plan-stat');
    if (stat) {
      const cats = {};
      all.forEach(function (r) { cats[r.kind] = true; });
      stat.textContent = all.length + ' 条 · ' + Object.keys(cats).length +
        ' 个类目 · 当前显示 ' + list.length + ' 条';
    }
  }

  /* index.html:9873–9921 */
  function notifySiteTplHtml() {
    if (!V.siteMailTpl) {
      return '<p class="muted-sm">正在加载…</p>';
    }
    const scenes = V.siteMailTplScenes.length
      ? V.siteMailTplScenes
      : [['register_code', '注册验证码'], ['password_reset', '找回密码链接']];
    const row = (V.siteMailTpl.scenes && V.siteMailTpl.scenes[V.siteMailTplScene]) || { title: '', body: '' };
    const mail = V.siteMailTpl.mail || { color: 'blue', footer: '', mode: 'html' };
    const chips = scenes.map(function (sc) {
      const name = Array.isArray(sc) ? sc[1] : sc;
      const id = Array.isArray(sc) ? sc[0] : sc;
      return '<button type="button" class="nr-chip' + (id === V.siteMailTplScene ? ' on' : '') +
        '" data-act="notify-site-scene" data-s="' + id + '">' + esc(name) + '</button>';
    }).join('');
    const vars = V.siteMailTplVars.length ? V.siteMailTplVars : Object.keys(SITE_TPL_FAKE);
    return '<div class="nr-chips">' + chips + '</div>' +
      '<p class="nr-note">这两封邮件<b>全站一份</b>，普通用户看不到也改不了。' +
      '验证码正文必须含 <code>{验证码}</code>，重置链接正文必须含 <code>{重置链接}</code>，否则保存会被拦下。</p>' +
      '<div class="nr-tpl-grid">' +
        '<div class="nr-tpl-form">' +
          '<label>邮件主题<input type="text" id="nr-st-title" maxlength="120" value="' + esc(row.title || '') + '"></label>' +
          '<label>正文<textarea id="nr-st-body" rows="7">' + esc(row.body || '') + '</textarea></label>' +
          '<div class="nr-varlabel">点变量插入光标处</div>' +
          '<div class="nr-vars">' + vars.map(function (x) {
            return '<button type="button" class="nr-var" data-act="notify-site-var" data-v="' + x + '">' + x + '</button>';
          }).join('') + '</div>' +
          '<div class="nr-mailrow">' +
            '<span class="nr-gl">邮件样式</span>' +
            '<button type="button" class="nr-chip' + (mail.mode !== 'plain' ? ' on' : '') +
              '" data-act="notify-site-mailmode" data-m="html">HTML 卡片</button>' +
            '<button type="button" class="nr-chip' + (mail.mode === 'plain' ? ' on' : '') +
              '" data-act="notify-site-mailmode" data-m="plain">纯文本</button>' +
            '<label class="nr-colorpick">主题色 <input type="color" id="nr-st-color" value="' +
              notifyColorHex(mail.color) + '"></label>' +
            '<label class="nr-foot">页脚 <input type="text" id="nr-st-footer" maxlength="60" value="' +
              esc(mail.footer || '') + '"></label>' +
          '</div>' +
          '<div class="nr-actions">' +
            '<button type="button" class="btn primary" data-act="notify-site-save">保存站点邮件模板</button>' +
            '<button type="button" class="btn ghost" data-act="notify-site-test">试发一封到我的邮箱</button>' +
            '<button type="button" class="btn ghost" data-act="notify-site-reset">恢复默认</button>' +
          '</div>' +
        '</div>' +
        '<div class="nr-tpl-preview" id="nr-st-preview">' +
          notifySiteTplPreviewHtml(row.title, row.body) +
        '</div>' +
      '</div>';
  }

  /* index.html:9924–9936 */
  function notifySiteTplPreviewHtml(titleVal, bodyVal) {
    const v = siteTplVarsFor(V.siteMailTplScene);
    const mail = (V.siteMailTpl && V.siteMailTpl.mail) || { color: 'blue', footer: '', mode: 'html' };
    const title = String(titleVal || '').replace(/\{[^}]+\}/g, function (m) { return v[m] || m; });
    const body = String(bodyVal || '').replace(/\{[^}]+\}/g, function (m) { return v[m] || m; });
    const card = mail.mode !== 'plain'
      ? notifyMailCardHtml(title, siteTplHtmlBody(bodyVal || '', v), mail.footer || '', mail.color || 'blue', true)
      : '';
    return '<div class="nr-prev-label">主题</div><div class="nr-prev-t">' + esc(title) + '</div>' +
      '<div class="nr-prev-label">正文（预览用假值）</div>' +
      '<div class="nr-prev-b">' + esc(body).replace(/\n/g, '<br>') + '</div>' +
      (card ? '<div class="nr-prev-label">HTML 卡片</div><div class="nr-mailprev">' + card + '</div>' : '');
  }

  /* index.html:9939–9954 */
  function notifySiteTplSync() {
    const t = document.getElementById('nr-st-title');
    const b = document.getElementById('nr-st-body');
    if (!t && !b) return;
    if (V.siteMailTpl) {
      V.siteMailTpl.scenes = V.siteMailTpl.scenes || {};
      const row = V.siteMailTpl.scenes[V.siteMailTplScene] || {};
      if (t) row.title = t.value;
      if (b) row.body = b.value;
      V.siteMailTpl.scenes[V.siteMailTplScene] = row;
    }
    const box = document.getElementById('nr-st-preview');
    if (box) {
      box.innerHTML = notifySiteTplPreviewHtml(t ? t.value : '', b ? b.value : '');
    }
  }

  /* index.html:9956–9975 */
  async function notifySiteTplSave() {
    if (!V.siteMailTpl) return;
    const title = (document.getElementById('nr-st-title') || {}).value || '';
    const body = (document.getElementById('nr-st-body') || {}).value || '';
    const footer = (document.getElementById('nr-st-footer') || {}).value || '';
    const color = (document.getElementById('nr-st-color') || {}).value || '';
    V.siteMailTpl.scenes = V.siteMailTpl.scenes || {};
    V.siteMailTpl.scenes[V.siteMailTplScene] = { title: title, body: body };
    V.siteMailTpl.mail = V.siteMailTpl.mail || {};
    V.siteMailTpl.mail.footer = footer;
    if (color) V.siteMailTpl.mail.color = color;
    try {
      const r = await cloudApi('site_mail_tpl_save', { scenes: V.siteMailTpl.scenes, mail: V.siteMailTpl.mail });
      if (r && r.tpl) V.siteMailTpl = r.tpl;
      notify('ok', '站点邮件模板已保存（全站生效）');
      render();
    } catch (e) {
      notify('err', e && e.message ? e.message : '保存失败');
    }
  }

  /* index.html:9977–9986 */
  async function notifySiteTplReset() {
    try {
      const r = await cloudApi('site_mail_tpl_reset', {});
      if (r && r.tpl) V.siteMailTpl = r.tpl;
      notify('ok', '已恢复默认文案');
      render();
    } catch (e) {
      notify('err', e && e.message ? e.message : '恢复失败');
    }
  }

  /* index.html:9988–9999 */
  async function notifySiteTplTest() {
    try {
      /* v268：试发要按**当前场景**渲染（原来固定发验证码，切到重置链接也发验证码） */
      const r = await cloudApi('site_mail_tpl_test', { scene: V.siteMailTplScene });
      const sceneName = (V.siteMailTplScenes.filter(function (sc) {
        return (Array.isArray(sc) ? sc[0] : sc) === V.siteMailTplScene;
      })[0] || [])[1] || V.siteMailTplScene;
      notify('ok', '已把「' + sceneName + '」试发到 ' + ((r && r.to) || '你的邮箱'));
    } catch (e) {
      notify('err', e && e.message ? e.message : '试发失败');
    }
  }

  /* index.html:10001–10041 */
  function notifyRoutePlanHtml() {
    const all = notifyPlanRows();
    const cats = {};
    all.forEach(function (r) { cats[r.kind] = true; });
    const catOpt = '<option value="">全部</option>' + Object.keys(cats).map(function (k) {
      return '<option value="' + esc(k) + '"' + (V.nrFilter.cat === k ? ' selected' : '') + '>' +
        esc(NOTIFY_KIND_CN[k] || k) + '</option>';
    }).join('');
    const priOpt = ['', '紧急', '当日', '日常'].map(function (v) {
      return '<option value="' + v + '"' + (V.nrFilter.pri === v ? ' selected' : '') + '>' +
        (v || '全部') + '</option>';
    }).join('');
    const stOpt = ['', '会发送', '本地', '板块停用', '渠道留空', '条目未选渠道', '渠道被板块拦下',
      '免打扰', '总开关关闭', '渠道停用']
      .map(function (v) {
        return '<option value="' + v + '"' + (V.nrFilter.st === v ? ' selected' : '') + '>' +
          (v || '全部') + '</option>';
      }).join('');
    const sortOpt = [['priority', '按优先级'], ['time', '按触发时间'], ['category', '按通知类目']]
      .map(function (o) {
        return '<option value="' + o[0] + '"' + (V.nrFilter.sort === o[0] ? ' selected' : '') + '>' +
          o[1] + '</option>';
      }).join('');
    const list = notifyPlanFiltered(all);

    return notifyRoutePanel('用户通知数据列表', '今天真实排程 + 浏览器本地提醒',
      '<p class="nr-note">服务端排程与浏览器本地提醒合并展示；标「板块停用」「免打扰」的条目实际不会发。' +
        '点一张卡片，可以把它的真实内容套进上面的模板预览。</p>' +
      '<div class="nr-toolbar">' +
        '<label>通知类目<select id="nr-f-cat">' + catOpt + '</select></label>' +
        '<label>优先级<select id="nr-f-pri">' + priOpt + '</select></label>' +
        '<label>状态<select id="nr-f-st">' + stOpt + '</select></label>' +
        '<label>排序<select id="nr-f-sort">' + sortOpt + '</select></label>' +
        '<span class="nr-spacer"></span>' +
        '<span class="nr-stat" id="nr-plan-stat">' + all.length + ' 条 · ' +
          Object.keys(cats).length + ' 个类目 · 当前显示 ' + list.length + ' 条</span>' +
        '<button type="button" class="btn ghost" data-act="notify-plan-clear">清除数据项选择</button>' +
        '<button type="button" class="btn ghost" data-act="notify-plan-refresh">刷新</button>' +
      '</div>' +
      '<div class="nr-grid" id="nr-grid">' + notifyPlanCardsHtml(list) + '</div>');
  }

  /* index.html:10043–10069 */
  function viewNotifyRoute() {
    if (V.mode === 'landing' || !V.cloud.user) return '';
    if (V.pushCfg === undefined) pushLoad();
    if (V.mailCfg === undefined) mailLoad();
    notifyRouteLoad();
    /* v261：保存过（改了任务/用药/习惯的通知）就自动重拉一次今日排程，
       列表立刻反映新渠道，不用再手点「刷新」 */
    if (V.notifyPlanStale && V.notifyRoute !== undefined) notifyRouteRefreshPlan();
    if (V.notifyRoute === undefined) {
      return '<div class="config-wrap"><header class="page-head"><h2>通知路由</h2>' +
        '<p class="sub">板块开关、渠道矩阵、免打扰与文案模板。</p></header>' +
        '<div class="panel"><p class="muted-sm">正在加载…</p></div></div>';
    }
    if (V.notifyRoute === null) {
      return '<div class="config-wrap"><header class="page-head"><h2>通知路由</h2></header>' +
        '<div class="panel"><p class="muted-sm">读取失败，请稍后重试。</p></div></div>';
    }
    return '<div class="config-wrap">' +
      '<header class="page-head"><h2>通知路由</h2>' +
        '<p class="sub">板块开关、渠道矩阵、免打扰与文案模板；下方是今天真实会发 / 被拦的通知。</p></header>' +
      notifyRouteGlobalHtml() +
      notifyRouteBoardsHtml() +
      notifyRouteTplHtml() +
      notifyRoutePlanHtml() +
      notifyHistoryHtml() +
      '</div>';
  }

  /* index.html:10072–10100 */
  async function notifyRouteSaveCore(silent) {
    if (!V.notifyRoute || !V.notifyRoute.boards) return;
    const val = function (id) { const el = document.getElementById(id); return el ? el.value : ''; };
    V.notifyRoute.quiet = {
      on: !!(V.notifyRoute.quiet && V.notifyRoute.quiet.on),
      start: val('nr-quiet-start') || '23:00',
      end: val('nr-quiet-end') || '07:00'
    };
    V.notifyRoute.report = {
      morning: val('nr-rep-morning'),
      noon: val('nr-rep-noon'),
      evening: val('nr-rep-evening')
    };
    try {
      const r = await cloudApi('notify_prefs_save', {
        boards: V.notifyRoute.boards,
        quiet: V.notifyRoute.quiet,
        report: V.notifyRoute.report,
        global: V.notifyRoute.global !== false
      });
      if (r && r.boards) V.notifyRoute.boards = r.boards;
      if (r && r.quietCfg) V.notifyRoute.quiet = r.quietCfg;
      if (r && r.report) V.notifyRoute.report = r.report;
      if (r && typeof r.global === 'boolean') V.notifyRoute.global = r.global;
      if (!silent) notify('ok', '通知设置已保存');
    } catch (e) {
      notify('err', e && e.message ? e.message : '保存失败');
    }
  }

  /* index.html:10102–10105 */
  async function notifyRouteSave() {
    await notifyRouteSaveCore(false);
    render();
  }

  /* index.html:10107–10130 */
  async function notifyTplSave() {
    const t = V.notifyRoute && V.notifyRoute.templates;
    if (!t || !t.scenes) return;
    const val = function (id) { const el = document.getElementById(id); return el ? el.value : ''; };
    t.scenes[V.notifyTplScene] = {
      title: val('nr-tpl-title'),
      body: val('nr-tpl-body'),
      browser: val('nr-tpl-browser')
    };
    const colorEl = document.getElementById('nr-tpl-color');
    t.mail = {
      color: (colorEl && colorEl.value) || (t.mail && t.mail.color) || 'blue',
      footer: val('nr-tpl-footer'),
      mode: (t.mail && t.mail.mode) === 'plain' ? 'plain' : 'html'
    };
    try {
      const r = await cloudApi('notify_templates_save', { templates: t });
      if (r && r.templates) V.notifyRoute.templates = r.templates;
      notify('ok', '模板已保存');
      render();
    } catch (e) {
      notify('err', e && e.message ? e.message : '保存失败');
    }
  }

  /* index.html:10132–10144 */
  async function notifyTplReset() {
    const t = V.notifyRoute && V.notifyRoute.templates;
    if (!t || !t.scenes) return;
    t.scenes[V.notifyTplScene] = { title: '{标题}', body: '{正文}', browser: '{浏览器文案}' };
    try {
      const r = await cloudApi('notify_templates_save', { templates: t });
      if (r && r.templates) V.notifyRoute.templates = r.templates;
      notify('ok', '已恢复默认');
      render();
    } catch (e) {
      notify('err', e && e.message ? e.message : '恢复失败');
    }
  }

  /* index.html:10146–10174 */
  async function notifyTplResetAll(anchor) {
    const t = V.notifyRoute && V.notifyRoute.templates;
    if (!t || !t.scenes) return;
    const doReset = async function () {
      const prevScenes = JSON.parse(JSON.stringify(t.scenes));
      const scenes = {};
      NOTIFY_TPL_SCENES.forEach(function (s) {
        scenes[s[0]] = { title: '{标题}', body: '{正文}', browser: '{浏览器文案}' };
      });
      scenes.med.title = '该吃药了';
      scenes.task.title = '该做这件事了';
      t.scenes = scenes;
      try {
        const r = await cloudApi('notify_templates_save', { templates: t });
        if (r && r.templates) V.notifyRoute.templates = r.templates;
        render();
        /* 撤销 = 把旧文案原样写回（内存副本就是全部自定义内容） */
        notifyUndoable('已恢复全部默认', '全部自定义文案已被覆盖', async function () {
          t.scenes = prevScenes;
          await cloudApi('notify_templates_save', { templates: t });
          render();
        }, '自定义文案已找回');
      } catch (e) {
        notify('err', e && e.message ? e.message : '恢复失败');
      }
    };
    openConfirmPop(anchor, function () { doReset(); },
      { title: '把所有场景的文案恢复默认？', desc: '全部自定义文案会被覆盖，5 秒内可撤销。', yes: '恢复默认' });
  }

  /* index.html:10176–10186 */
  async function notifyRouteRefreshPlan() {
    V.notifyPlanStale = false;
    try {
      const p = await cloudApi('push_preview');
      V.notifyPlan = (p && Array.isArray(p.items)) ? p.items : [];
    } catch (e) {
      V.notifyPlan = [];
    }
    render();
    notify('info', '已刷新');
  }

  /* index.html:9841–9846 */
  function siteTplVarsFor(scene) {
    const v = {};
    Object.keys(SITE_TPL_FAKE).forEach(function (k) { v[k] = SITE_TPL_FAKE[k]; });
    if (scene === 'password_reset') v['{有效期}'] = '30 分钟';
    return v;
  }

  /* index.html:9849–9871 */
  function siteTplHtmlBody(bodyTpl, vars) {
    const parts = String(bodyTpl || '').split(/(\{[^{}]+\})/);
    let out = '';
    parts.forEach(function (p) {
      if (!p) return;
      if (p.charAt(0) === '{' && p.charAt(p.length - 1) === '}') {
        if (p === '{重置链接}') {
          const url = String(vars[p] || '');
          if (/^https?:\/\//i.test(url)) {
            const e = esc(url);
            out += '<a href="' + e + '" style="color:#2C68FF;text-decoration:underline;">' + e + '</a>';
          } else {
            out += esc(url);
          }
          return;
        }
        out += esc(String(vars[p] || '')).replace(/\n/g, '<br>');
        return;
      }
      out += esc(p).replace(/\n/g, '<br>');
    });
    return out;
  }

  /* ============================================================
     阶段 4 批 F2：统一通知抽屉 + 12 入口 + 凭证卡（模块私有，不进 state）
     - 入口统一由 notifyDrawerEntryHtml(board) 生成，data-act="notify-drawer-open" + data-board
     - 抽屉复用既有 .dw + openModal()（不新建第二套遮罩；ESC/遮罩/焦点返回走既有弹层）
     - 凭证输入 type=password autocomplete=off，任何时刻 value 为空（保存请求体由本域内存变量直传）
     ============================================================ */
  function nrdChanCn(ch) {
    const map = { wecom: '企业微信', mail: '邮件', browser: '浏览器', dingtalk: '钉钉', feishu: '飞书', scmax: 'Server酱' };
    return map[ch] || (NOTIFY_CHAN_CN && NOTIFY_CHAN_CN[ch]) || ch;
  }

  function nrdIsAdmin() {
    return !!(V.cloud && V.cloud.user && V.cloud.user.is_admin);
  }

  function nrdAllChannelsOn() {
    const out = {};
    NOTIFY_CHANNELS.forEach(function (c) { out[c[0]] = true; });
    NTD_NEW_CH.forEach(function (c) { out[c] = true; });
    return out;
  }

  function notifyDrawerEntryHtml(board) {
    if (V.mode === 'landing' || !V.cloud.user) return '';
    const b = String(board || '');
    if (!b) return '';
    return '<button type="button" class="nrd-entry" data-act="notify-drawer-open" data-board="' + esc(b) +
      '" aria-label="通知设置" title="通知设置">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>' +
      '<path d="M13.7 21a2 2 0 01-3.4 0"/></svg><span>通知设置</span></button>';
  }

  /* render() 写完 #main.innerHTML 后调用：11 页进 .page-head（quit 空态回退 #main 顶部），今日页进 .today-layout-bar 末尾 */
  function notifyDrawerMountEntry(currentView) {
    if (V.mode === 'landing' || !V.cloud.user) return;
    const v = String(currentView || V.view || '');
    const board = NTD_VIEW_TO_BOARD[v];
    if (!board) return;
    const main = document.getElementById('main');
    if (!main) return;
    const html = notifyDrawerEntryHtml(board);
    if (!html) return;
    if (v === 'today') {
      const bar = main.querySelector('.today-layout-bar');
      if (bar) { bar.insertAdjacentHTML('beforeend', html); return; }
      const col = main.querySelector('.today-col');
      if (col) { col.insertAdjacentHTML('afterbegin', '<div class="nrd-entry-row">' + html + '</div>'); return; }
      main.insertAdjacentHTML('afterbegin', '<div class="nrd-entry-row">' + html + '</div>');
      return;
    }
    const head = main.querySelector('.page-head');
    if (head) {
      const acts = head.querySelector('.head-actions, .page-acts');
      (acts || head).insertAdjacentHTML('beforeend', html);
      return;
    }
    /* 空态页（如戒烟无戒烟习惯时无 page-head）：回退到 #main 顶部，保证页面仍有入口 */
    main.insertAdjacentHTML('afterbegin', '<div class="nrd-entry-row">' + html + '</div>');
  }

  async function nrdLoadSecretStatus(force) {
    if (nrdSecretLoading) return;
    if (!force && nrdSecretStatus) return;
    if (V.mode === 'landing' || !V.cloud.user) return;
    nrdSecretLoading = true;
    nrdSecretError = '';
    try {
      const r = await cloudApi('notify_secret_status');
      const chs = (r && r.channels && typeof r.channels === 'object') ? r.channels : {};
      const norm = {};
      NTD_NEW_CH.forEach(function (ch) {
        const it = (chs[ch] && typeof chs[ch] === 'object') ? chs[ch] : {};
        norm[ch] = { configured: !!it.configured, usable: !!it.usable };
      });
      nrdSecretStatus = { ready: !!(r && r.ready), channels: norm };
    } catch (e) {
      nrdSecretStatus = null;
      nrdSecretError = (e && e.status === 403) ? 'forbidden'
        : (e && e.message ? String(e.message) : '凭证状态读取失败');
    }
    nrdSecretLoading = false;
  }

  function nrdSecretOf(ch) {
    if (!nrdSecretStatus || !nrdSecretStatus.channels) return null;
    const it = nrdSecretStatus.channels[ch];
    return it && typeof it === 'object' ? it : { configured: false, usable: false };
  }

  function nrdSecretStateText(ch) {
    if (nrdSecretLoading && !nrdSecretStatus) return { cls: 'wait', txt: '读取中…' };
    if (nrdSecretError === 'forbidden') {
      return { cls: 'bad', txt: '需管理员查看凭证状态（凭证由管理员配置）' };
    }
    if (nrdSecretError) return { cls: 'bad', txt: '读取失败：' + nrdSecretError };
    if (!nrdSecretStatus) return { cls: 'wait', txt: '读取中…' };
    const st = nrdSecretOf(ch);
    if (nrdSecretStatus.ready === false) {
      return { cls: 'bad', txt: st && st.configured ? '已保存 · 加密组件不可用' : '未配置 · 加密组件不可用' };
    }
    if (st && st.usable) return { cls: 'ok', txt: '已配置 · 可用' };
    if (st && st.configured) return { cls: 'bad', txt: '已配置 · 暂不可用' };
    return { cls: 'bad', txt: '未配置' };
  }

  function nrdBoardDef(bid) {
    return NOTIFY_BOARDS.filter(function (b) { return b.id === bid; })[0] || null;
  }

  function nrdBoardIsOn(bid) {
    const def = nrdBoardDef(bid);
    if (!def) return true;
    if (def.module) return isModuleOn(def.module);
    const row = V.notifyRoute && V.notifyRoute.boards ? V.notifyRoute.boards[bid] : null;
    return !row || row.on !== false;
  }

  function nrdAllChannels() {
    const list = NOTIFY_CHANNELS.map(function (c) { return c[0]; });
    NTD_NEW_CH.forEach(function (c) { if (list.indexOf(c) < 0) list.push(c); });
    return list;
  }

  function nrdChannelRowHtml(ch) {
    const globalOn = !(V.notifyRoute && V.notifyRoute.global === false);
    const pushOn = !!(V.pushCfg && V.pushCfg.enabled);
    const mailOn = !!(V.mailCfg && V.mailCfg.enabled && V.mailCfg.hasSecret);
    const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'default';
    let ok = false, okText = '', badText = '', act = '', actText = '';
    if (ch === 'wecom') {
      ok = pushOn; okText = '已配置，服务正常'; badText = '未配置：去「配置」页填机器人地址';
      act = pushOn ? 'nr-wecom-toggle' : 'nrd-goto'; actText = pushOn ? '暂停' : '去配置';
      if (!pushOn) return '<div class="nrd-chan-row" data-nrd-global-ch="wecom"><span class="nrd-dot bad"></span><b>企业微信</b>' +
        '<span class="nrd-state">未配置：去「配置」页填机器人地址</span>' +
        '<button type="button" class="btn sm" data-act="nrd-goto" data-view="config">去配置</button></div>';
    } else if (ch === 'mail') {
      ok = mailOn; okText = '已配置，服务正常'; badText = '未配置：去「配置」页配 SMTP';
      act = 'nr-mail-goto'; actText = mailOn ? '去调整' : '去配置';
    } else {
      ok = perm === 'granted'; okText = '已授权'; badText = perm === 'denied' ? '被系统拦截' : '未授权';
      act = perm === 'granted' ? '' : 'nr-browser-enable'; actText = perm === 'granted' ? '' : '开启通知';
    }
    return '<div class="nrd-chan-row" data-nrd-global-ch="' + ch + '">' +
      '<span class="nrd-dot ' + (ok ? 'ok' : 'bad') + '"></span><b>' + esc(nrdChanCn(ch)) + '</b>' +
      '<span class="nrd-state' + (ok ? '' : ' is-bad') + '">' + esc(ok ? okText : badText) + '</span>' +
      (act ? '<button type="button" class="btn sm" data-act="' + act + '"' + (act === 'nr-mail-goto' ? ' data-view="config"' : '') + '>' + esc(actText) + '</button>' : '') +
      '</div>';
  }

  function nrdCredCardHtml(ch) {
    const st = nrdSecretStateText(ch);
    const sec = nrdSecretOf(ch);
    const admin = nrdIsAdmin();
    const ready = !(nrdSecretStatus && nrdSecretStatus.ready === false);
    const busy = nrdCredBusy[ch] || '';
    const msg = nrdCredMsg[ch] || { ok: null, text: '' };
    const configured = !!(sec && sec.configured);
    const canEdit = admin && ready && !busy;
    const loading = !nrdSecretStatus && !nrdSecretError;
    let form = '';
    if (admin) {
      const disabled = (!canEdit) || loading;
      const ph = nrdSecretLoading && !nrdSecretStatus ? '正在检测凭证状态…'
        : (configured ? '已配置（留空保持不变，输入新值可覆盖）' : '未配置 · 粘贴' + nrdChanCn(ch) + '凭证');
      form = '<div class="nrd-cred-form">' +
        '<input class="nrd-cred-input" type="password" autocomplete="off" value=""' +
          ' data-nrd-input="' + ch + '" placeholder="' + esc(ph) + '" aria-label="' + esc(nrdChanCn(ch) + '凭证') + '"' +
          (disabled ? ' disabled' : '') + '>' +
        '<div class="nrd-cred-acts">' +
          '<button type="button" class="btn primary sm" data-act="nrd-cred-save" data-ch="' + ch + '"' +
            (disabled ? ' disabled' : '') + '>' + (busy === 'save' ? '保存中…' : '保存') + '</button>' +
          '<button type="button" class="btn sm" data-act="nrd-cred-clear" data-ch="' + ch + '"' +
            ((!canEdit || !configured) ? ' disabled' : '') + '>' + (busy === 'clear' ? '清除中…' : '清除') + '</button>' +
          '<button type="button" class="btn sm" data-act="nrd-cred-test" data-ch="' + ch + '"' +
            ((!canEdit || !configured) ? ' disabled' : '') + '>' + (busy === 'test' ? '发送中…' : '测试') + '</button>' +
        '</div>' +
        (msg.text ? '<p class="nrd-cred-msg' + (msg.ok === true ? ' is-ok' : (msg.ok === false ? ' is-bad' : '')) + '">' + esc(msg.text) + '</p>' : '') +
        (!ready ? '<p class="nrd-cred-ro">加密组件不可用：暂不能保存或测试凭证。</p>' : '') +
      '</div>';
    } else {
      form = '<p class="nrd-cred-ro">凭证由管理员配置；' + esc(nrdChanCn(ch)) + '当前 ' +
        (sec && sec.usable ? '可用' : '不可用') + '。</p>' +
        (msg.text ? '<p class="nrd-cred-msg' + (msg.ok === true ? ' is-ok' : (msg.ok === false ? ' is-bad' : '')) + '">' + esc(msg.text) + '</p>' : '');
    }
    return '<div class="nrd-cred-card" data-nrd-cred="' + ch + '">' +
      '<div class="nrd-cred-top"><span class="nrd-dot ' + st.cls + '"></span><b>' + esc(nrdChanCn(ch)) + '</b>' +
      '<span class="nrd-cred-state' + (st.cls === 'ok' ? ' is-ok' : (st.cls === 'bad' ? ' is-bad' : '')) + '">' + esc(st.txt) + '</span></div>' +
      form + '</div>';
  }

  function nrdSubscrHtml() {
    const isToday = nrdBoard === 'today';
    let actual = isToday ? nrdTodayBoard : nrdBoard;
    if (!nrdBoardDef(actual)) actual = 'task';
    let picker = '';
    if (isToday) {
      picker = '<div class="nrd-board-pick" role="tablist" aria-label="选择板块">' +
        NOTIFY_BOARDS.map(function (b) {
          const on = b.id === actual;
          return '<button type="button" class="nrd-chip' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') +
            '" data-act="nrd-board-pick" data-b="' + esc(b.id) + '">' + esc(b.name) + '</button>';
        }).join('') + '</div>';
    }
    const def = nrdBoardDef(actual);
    const on = nrdBoardIsOn(actual);
    const bc = notifyBoardChannels(actual).ch || {};
    const chans = nrdAllChannels();
    const grid = '<div class="nrd-chan-grid" role="group" aria-label="' + esc((def ? def.name : '板块') + '通知渠道') + '">' +
      chans.map(function (ch) {
        const isOn = !!bc[ch];
        return '<button type="button" class="nrd-ch' + (isOn ? ' is-on' : '') + '" role="checkbox" aria-checked="' + (isOn ? 'true' : 'false') +
          '" data-act="nrd-board-ch" data-board="' + esc(actual) + '" data-ch="' + ch + '"' +
          (!on ? ' disabled' : '') + '>' +
          '<span class="nrd-ch-dot" aria-hidden="true">' + (isOn ? '✓' : '') + '</span><span>' + esc(nrdChanCn(ch)) + '</span></button>';
      }).join('') + '</div>';
    const moveNote = actual === 'move'
      ? '<p class="nrd-move-note">这里改的是运动板块的默认渠道；每个运动可单独开关与渠道，请到「运动」页的运动弹窗里设置。' +
        '<button type="button" class="btn sm" data-act="nrd-goto" data-view="move">去运动页</button></p>' : '';
    return '<section class="nrd-sec" data-nrd-sec="subscr">' +
      '<div class="nrd-sec-h"><b>当前板块订阅</b>' +
        '<small>' + esc((def ? def.name : actual) + (on ? '' : ' · 板块已停用')) + '</small></div>' +
      picker +
      '<p class="nrd-board-title">' + (isToday
        ? '今日页是总览；选择一个板块查看并修改它的 6 渠道勾选。'
        : '勾选即刻生效并保存，与「通知路由」页矩阵是同一份数据。') + '</p>' +
      grid + moveNote +
      '<p class="nrd-board-msg' + (nrdBoardMsg.ok === false ? ' is-bad' : '') + '" data-nrd-board-msg>' + esc(nrdBoardMsg.text || '') + '</p>' +
    '</section>';
  }

  function notifyDrawerInnerHtml() {
    const head = '<div class="dw-hd"><div class="t"><b>通知设置</b>' +
      '<span class="nrd-sub" data-nrd-sub>' + esc(nrdBoard === 'today' ? '仪表盘 · 今日页' : ((nrdBoardDef(nrdBoard) || {}).name || nrdBoard || '全部')) +
      ' · ' + ((V.notifyRoute && V.notifyRoute.global === false) ? '全站静默' : '按渠道设置发送') + '</span></div>' +
      '<button type="button" class="dw-x" data-act="close-modal" aria-label="关闭">✕</button></div>';
    if (nrdRouteBusy || V.notifyRoute === undefined) {
      return head + '<div class="dw-body"><p class="nrd-empty">正在加载通知设置…</p></div>';
    }
    if (V.notifyRoute === null) {
      return head + '<div class="dw-body"><p class="nrd-empty">通知设置读取失败，请稍后重试。</p>' +
        '<div class="nrd-retry-row"><button type="button" class="btn" data-act="nrd-retry">重新读取</button></div></div>';
    }
    const route = V.notifyRoute || {};
    const globalOn = route.global !== false;
    const quiet = route.quiet || { on: false, start: '23:00', end: '07:00' };
    const quietNow = notifyInQuietNow(quiet);
    const globalHtml = '<section class="nrd-sec" data-nrd-sec="global">' +
      '<div class="nrd-sec-h"><b>全局总控与渠道</b>' + (globalOn ? '' : '<span class="nrd-silent" data-nrd-silent>全站静默</span>') + '</div>' +
      '<div class="nrd-row">' +
        '<span class="grow"><b class="nrd-state" style="">通知总开关</b></span>' +
        '<button type="button" class="nrd-switch' + (globalOn ? ' is-on' : '') + '" role="switch" aria-checked="' + (globalOn ? 'true' : 'false') +
          '" aria-label="通知总开关" data-act="nrd-global-toggle"><span class="nrd-track"></span></button>' +
      '</div>' +
      '<p class="nrd-note">' + (globalOn ? '按下面的板块与渠道正常发送。' : '已全部暂停，板块与渠道配置保持不变。') + '</p>' +
      '<div class="nrd-chan-rows" data-nrd-global-rows>' +
        nrdChannelRowHtml('wecom') + nrdChannelRowHtml('mail') + nrdChannelRowHtml('browser') +
      '</div>' +
      '<div class="nrd-cred-grid">' +
        NTD_NEW_CH.map(function (ch) { return nrdCredCardHtml(ch); }).join('') +
      '</div>' +
      '<p class="nrd-help">钉钉/飞书自定义关键词填 明序（正文末尾会自动附「—— 明序」）；不支持加签，建议关键词或 IP 白名单。Server酱 用 Max 版 SendKey（scx- 开头，在 max.ft07.com 的 Key 管理页获取）。</p>' +
      '</section>';
    const quietHtml = '<section class="nrd-sec" data-nrd-sec="quiet">' +
      '<div class="nrd-sec-h"><b>免打扰快捷</b><small>' + esc(quiet.on ? (quiet.start + ' – ' + quiet.end) : '未开启') + '</small></div>' +
      '<div class="nrd-quiet-row">' +
        '<span class="grow nrd-state">免打扰时段内不弹浏览器通知、服务端也跳过</span>' +
        '<span class="nrd-quiet-times">' + esc((quiet.start || '23:00') + ' – ' + (quiet.end || '07:00')) + '</span>' +
        '<button type="button" class="nrd-switch' + (quiet.on ? ' is-on' : '') + '" role="switch" aria-checked="' + (quiet.on ? 'true' : 'false') +
          '" aria-label="免打扰" data-act="nrd-quiet-toggle"><span class="nrd-track"></span></button>' +
      '</div>' +
      (quiet.on && quietNow ? '<p class="nrd-note">当前正处于免打扰时段：命中时段跳过、不补发。</p>' : '') +
      '</section>';
    const historyHtml = '<section class="nrd-sec nrd-history" data-nrd-history="slot" aria-label="历史通知">' +
      '<div class="nrd-sec-h"><b>历史通知</b><small>预留位</small></div>' +
      '<!-- 历史通知流水预留位：本批只留容器与说明，不接入 notifyLog 数据 -->' +
      '<div class="nrd-history-box">历史通知流水将在后续版本接入；本批次只保留分区，不读取站内流水。</div>' +
      '</section>';
    return head + '<div class="dw-body">' + globalHtml + nrdSubscrHtml() + quietHtml + historyHtml + '</div>';
  }

  function nrdRefresh() {
    if (!nrdOpen) return;
    const box = document.getElementById('notify-drawer');
    if (!box) { nrdOpen = false; return; }
    box.innerHTML = notifyDrawerInnerHtml();
  }

  async function notifyDrawerOpen(board) {
    if (V.mode === 'landing' || !V.cloud.user) { notify('info', '登录后可用'); return; }
    nrdBoard = String(board || '');
    nrdBoardMsg = { ok: null, text: '' };
    nrdCredMsg = {};
    nrdCredBusy = {};
    nrdOpen = true;
    nrdRouteBusy = V.notifyRoute === undefined;
    openModal('<div class="dw nr-drawer" id="notify-drawer" role="dialog" aria-modal="true" aria-label="通知设置">' +
      notifyDrawerInnerHtml() + '</div>');
    setTimeout(function () {
      const x = document.querySelector('#notify-drawer .dw-x');
      if (x && !x.disabled) { try { x.focus({ preventScroll: true }); } catch (e) {} }
    }, 45);
    const jobs = [];
    if (V.notifyRoute === undefined) jobs.push(notifyRouteLoad());
    if (V.pushCfg === undefined) jobs.push(pushLoad());
    if (V.mailCfg === undefined) jobs.push(mailLoad());
    if (jobs.length) {
      try { await Promise.all(jobs); } catch (e) {}
    }
    nrdRouteBusy = false;
    if (V.notifyRoute === undefined) V.notifyRoute = null;
    nrdRefresh();
    await nrdLoadSecretStatus(true);
    if (nrdOpen) nrdRefresh();
  }

  async function nrdRetry() {
    V.notifyRoute = undefined;
    nrdRouteBusy = true;
    nrdRefresh();
    await notifyRouteLoad();
    nrdRouteBusy = false;
    if (V.notifyRoute === undefined) V.notifyRoute = null;
    nrdRefresh();
    if (V.notifyRoute && V.notifyRoute !== null) {
      await nrdLoadSecretStatus(true);
      if (nrdOpen) nrdRefresh();
    }
  }

  function nrdBoardPick(bid) {
    let b = String(bid || '');
    if (!nrdBoardDef(b)) return;
    nrdTodayBoard = b;
    nrdBoardMsg = { ok: null, text: '' };
    nrdRefresh();
  }

  async function nrdBoardCh(el) {
    if (!el || el.disabled) return;
    const bid = String(el.dataset.board || '');
    const ch = String(el.dataset.ch || '');
    if (!nrdBoardDef(bid) || !ch) return;
    if (!notifyBoardChannels(bid).synced && V.notifyRoute === undefined) await notifyRouteLoad();
    const cur = {};
    const src = notifyBoardChannels(bid).ch || {};
    nrdAllChannels().forEach(function (c) { cur[c] = !!src[c]; });
    const turningOn = !cur[ch];
    nrdBoardMsg = { ok: null, text: '' };
    if (turningOn) {
      if (!nrdBoardIsOn(bid)) {
        nrdBoardMsg = { ok: false, text: (nrdBoardDef(bid) ? nrdBoardDef(bid).name : '板块') + '已停用，请先启用板块' };
        nrdRefresh();
        return;
      }
      const st = await notifyChannelReady(ch);
      if (!st.ok) {
        nrdBoardMsg = { ok: false, text: (nrdChanCn(ch)) + '渠道暂不可开启：' + (st.reason || '未配置') };
        nrdRefresh();
        try { notifyGateToast(st.reason || '渠道未配置', st.denied ? '' : 'config'); } catch (e) {}
        return;
      }
    }
    cur[ch] = turningOn;
    try {
      await saveModuleNotifyChannels(bid, cur);
      nrdBoardMsg = { ok: true, text: nrdChanCn(ch) + '渠道已' + (turningOn ? '开启' : '关闭') + '并保存' };
      nrdRefresh();
      try { render(); } catch (e) {}
      nrdRefresh();
    } catch (e) {
      nrdBoardMsg = { ok: false, text: '保存失败：' + (e && e.message ? e.message : '网络错误') };
      nrdRefresh();
    }
  }

  async function nrdGlobalToggle() {
    if (!V.notifyRoute) return;
    const next = V.notifyRoute.global === false;
    try {
      const r = await cloudApi('notify_prefs_save', { global: next });
      if (r && typeof r.global === 'boolean') V.notifyRoute.global = r.global;
      else V.notifyRoute.global = next;
      nrdRefresh();
      try { render(); } catch (e) {}
      nrdRefresh();
      notify('ok', V.notifyRoute.global === false ? '已开启全站静默' : '已恢复通知');
    } catch (e) {
      nrdBoardMsg = { ok: false, text: '保存失败：' + (e && e.message ? e.message : '网络错误') };
      nrdRefresh();
    }
  }

  async function nrdQuietToggle() {
    if (!V.notifyRoute) return;
    const q = V.notifyRoute.quiet || { on: false, start: '23:00', end: '07:00' };
    const next = { on: !q.on, start: q.start || '23:00', end: q.end || '07:00' };
    try {
      const r = await cloudApi('notify_prefs_save', { quiet: next });
      if (r && r.quietCfg) V.notifyRoute.quiet = r.quietCfg;
      else V.notifyRoute.quiet = next;
      nrdRefresh();
      try { render(); } catch (e) {}
      nrdRefresh();
      notify('ok', V.notifyRoute.quiet.on ? '免打扰已开启' : '免打扰已关闭');
    } catch (e) {
      nrdBoardMsg = { ok: false, text: '保存失败：' + (e && e.message ? e.message : '网络错误') };
      nrdRefresh();
    }
  }

  async function nrdCredSaveDo(ch) {
    const input = document.querySelector('#notify-drawer [data-nrd-input="' + ch + '"]');
    const val = input ? String(input.value || '') : '';
    if (!val) {
      nrdCredMsg[ch] = { ok: false, text: '请先填写' + nrdChanCn(ch) + '凭证' };
      nrdRefresh();
      return;
    }
    nrdCredBusy[ch] = 'save';
    nrdCredMsg[ch] = { ok: null, text: '' };
    nrdRefresh();
    try {
      const r = await cloudApi('notify_secret_save', { channel: ch, value: val });
      const chs = (r && r.channels && typeof r.channels === 'object') ? r.channels : {};
      const norm = {};
      NTD_NEW_CH.forEach(function (c) {
        const it = (chs[c] && typeof chs[c] === 'object') ? chs[c] : {};
        norm[c] = { configured: !!it.configured, usable: !!it.usable };
      });
      nrdSecretStatus = { ready: !!(r && r.ready), channels: norm };
      nrdCredMsg[ch] = { ok: true, text: nrdChanCn(ch) + '凭证已保存（不回显）' };
      nrdCredBusy[ch] = '';
      nrdRefresh();
      notify('ok', nrdChanCn(ch) + '凭证已保存');
    } catch (e) {
      nrdCredBusy[ch] = '';
      nrdCredMsg[ch] = { ok: false, text: e && e.status === 403 ? '仅管理员可保存凭证' : (e && e.message ? e.message : '保存失败') };
      nrdRefresh();
    }
  }

  async function nrdCredClearDo(ch) {
    nrdCredBusy[ch] = 'clear';
    nrdCredMsg[ch] = { ok: null, text: '' };
    nrdRefresh();
    try {
      const r = await cloudApi('notify_secret_save', { channel: ch, clear: true });
      const chs = (r && r.channels && typeof r.channels === 'object') ? r.channels : {};
      const norm = {};
      NTD_NEW_CH.forEach(function (c) {
        const it = (chs[c] && typeof chs[c] === 'object') ? chs[c] : {};
        norm[c] = { configured: !!it.configured, usable: !!it.usable };
      });
      nrdSecretStatus = { ready: !!(r && r.ready), channels: norm };
      nrdCredBusy[ch] = '';
      nrdCredMsg[ch] = { ok: true, text: nrdChanCn(ch) + '凭证已清除' };
      nrdRefresh();
      notify('ok', nrdChanCn(ch) + '凭证已清除');
    } catch (e) {
      nrdCredBusy[ch] = '';
      nrdCredMsg[ch] = { ok: false, text: e && e.status === 403 ? '仅管理员可清除凭证' : (e && e.message ? e.message : '清除失败') };
      nrdRefresh();
    }
  }

  function nrdCredClear(ch, el) {
    const nm = nrdChanCn(ch);
    openConfirmPop(el, function () { nrdCredClearDo(ch); },
      { title: '清除' + nm + '凭证？', desc: '清除后该渠道不再可用，需要时得重新填写。', yes: '清除' });
  }

  async function nrdCredTestDo(ch) {
    nrdCredBusy[ch] = 'test';
    nrdCredMsg[ch] = { ok: null, text: '正在发送测试消息…' };
    nrdRefresh();
    try {
      const r = await cloudApi('notify_secret_test', { channel: ch });
      nrdCredBusy[ch] = '';
      const target = r && r.target ? ('（目标 ' + r.target + '）') : '';
      nrdCredMsg[ch] = { ok: true, text: nrdChanCn(ch) + '测试消息已发出' + target };
      nrdRefresh();
      notify('ok', nrdChanCn(ch) + '测试消息已发出');
    } catch (e) {
      nrdCredBusy[ch] = '';
      nrdCredMsg[ch] = { ok: false, text: e && e.status === 403 ? '仅管理员可测试凭证' : (e && e.message ? e.message : '测试发送失败') };
      nrdRefresh();
    }
  }

  async function nrdCredSave(el) {
    if (el && el.disabled) return;
    await nrdCredSaveDo(String(el && el.dataset.ch || ''));
  }

  function nrdCredTest(el) {
    if (!el || el.disabled) return;
    nrdCredTestDo(String(el.dataset.ch || ''));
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
    notifyItemsUsingChannel: notifyItemsUsingChannel,
    notifyBoardName: notifyBoardName,
    notifyRouteLoad: notifyRouteLoad,
    notifyHistoryLoad: notifyHistoryLoad,
    renderNotifyHistory: renderNotifyHistory,
    notifyHistoryRowsHtml: notifyHistoryRowsHtml,
    notifyHistoryHtml: notifyHistoryHtml,
    notifyRoutePanel: notifyRoutePanel,
    notifyRouteGlobalHtml: notifyRouteGlobalHtml,
    notifyBoardOn: notifyBoardOn,
    notifyChannelAllOn: notifyChannelAllOn,
    notifyRouteBoardsHtml: notifyRouteBoardsHtml,
    notifyRouteTplUserBodyHtml: notifyRouteTplUserBodyHtml,
    notifyRouteTplHtml: notifyRouteTplHtml,
    notifyTplVars: notifyTplVars,
    notifyTplApply: notifyTplApply,
    notifyColorHex: notifyColorHex,
    notifyLogoHtml: notifyLogoHtml,
    notifyMailCardHtml: notifyMailCardHtml,
    notifyTplPreview: notifyTplPreview,
    notifyInQuietNow: notifyInQuietNow,
    notifyRowChannels: notifyRowChannels,
    notifyRowState: notifyRowState,
    notifyLocalKind: notifyLocalKind,
    notifyPlanRows: notifyPlanRows,
    notifyPlanFiltered: notifyPlanFiltered,
    notifyPriClass: notifyPriClass,
    notifyCardChanRow: notifyCardChanRow,
    notifyPlanCardsHtml: notifyPlanCardsHtml,
    renderNotifyPlanList: renderNotifyPlanList,
    notifySiteTplHtml: notifySiteTplHtml,
    notifySiteTplPreviewHtml: notifySiteTplPreviewHtml,
    notifySiteTplSync: notifySiteTplSync,
    notifySiteTplSave: notifySiteTplSave,
    notifySiteTplReset: notifySiteTplReset,
    notifySiteTplTest: notifySiteTplTest,
    notifyRoutePlanHtml: notifyRoutePlanHtml,
    viewNotifyRoute: viewNotifyRoute,
    notifyRouteSaveCore: notifyRouteSaveCore,
    notifyRouteSave: notifyRouteSave,
    notifyTplSave: notifyTplSave,
    notifyTplReset: notifyTplReset,
    notifyTplResetAll: notifyTplResetAll,
    notifyRouteRefreshPlan: notifyRouteRefreshPlan,
    siteTplVarsFor: siteTplVarsFor,
    siteTplHtmlBody: siteTplHtmlBody,
    /* 阶段 4 批 F2：抽屉 / 12 入口 / 凭证卡 */
    notifyDrawerEntryHtml: notifyDrawerEntryHtml,
    notifyDrawerMountEntry: notifyDrawerMountEntry,
    notifyDrawerOpen: notifyDrawerOpen,
    nrdBoardCh: nrdBoardCh,
    nrdBoardPick: nrdBoardPick,
    nrdGlobalToggle: nrdGlobalToggle,
    nrdQuietToggle: nrdQuietToggle,
    nrdCredSave: nrdCredSave,
    nrdCredClear: nrdCredClear,
    nrdCredTest: nrdCredTest,
    nrdRetry: nrdRetry,
    nrdLoadSecretStatus: nrdLoadSecretStatus,
    nrdSecretSnapshot: function () { return nrdSecretStatus ? JSON.parse(JSON.stringify(nrdSecretStatus)) : null; },
    notifyEffectiveFor: notifyEffectiveFor
  };
})(window);
