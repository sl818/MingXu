/* 明序 · L4 业务域：金钱（清债 / 预算 / 计划 / 工具）
   阶段 3 批 4（v323）自 index.html 11820–12973 逐函数搬出：34 个函数 + MONEY_TABLE_PREVIEW。
   函数体逐字节未改，仅两类授权改写：
     1) state. → LB.state.（仅代码标识符；字符串字面量里的 state.money 保持原样，见 moneyIntroModal）
     2) 4 个视图 let → V.xxx（moneySpendYM 带 setter，其余三个只读）
   依赖：L0 assets/tools.js 直取（esc todayStr uid）+ 宿主注入 22 函数 + 3 常量 + 4 视图状态 = 29 键。
   未 init 就调用立刻抛错，不静默降级。 */
(function (w) {
  'use strict';

  const LB = w.LB;
  const { esc, todayStr, uid } = w.LB.tools;

  function notReady(name) {
    return function () { throw new Error('LB.ui.money.init 未调用：' + name + ' 尚未注入'); };
  }

  const FN_KEYS = ['money', 'moneyList', 'moneyLive', 'moneyTotals', 'normalizeMoney', 'moneyOrder', 'moneySimulate', 'moneyTypeLabel', 'moneyStrategyLabel', 'moneyNum', 'moneyFmt', 'moneyRateWords', 'ymNow', 'ymAdd', 'ymLabel', 'ymShort', 'subTabOf', 'subTabsHtml', 'gtitleHtml', 'openModal', 'notify', 'save', 'render', 'closeModal'];
  const CONST_KEYS = ['MONEY_TYPES', 'MONEY_STRATEGIES', 'MONEY_TABS'];
  const LIVE_KEYS = ['moneyPlanOpen', 'moneySpendYM', 'moneyRateApr', 'moneyLoanTry'];
  const SETTER_KEYS = ['moneySpendYM'];

  let money = notReady('money');
  let moneyList = notReady('moneyList');
  let moneyLive = notReady('moneyLive');
  let moneyTotals = notReady('moneyTotals');
  let normalizeMoney = notReady('normalizeMoney');
  let moneyOrder = notReady('moneyOrder');
  let moneySimulate = notReady('moneySimulate');
  let moneyTypeLabel = notReady('moneyTypeLabel');
  let moneyStrategyLabel = notReady('moneyStrategyLabel');
  let moneyNum = notReady('moneyNum');
  let moneyFmt = notReady('moneyFmt');
  let moneyRateWords = notReady('moneyRateWords');
  let ymNow = notReady('ymNow');
  let ymAdd = notReady('ymAdd');
  let ymLabel = notReady('ymLabel');
  let ymShort = notReady('ymShort');
  let subTabOf = notReady('subTabOf');
  let subTabsHtml = notReady('subTabsHtml');
  let gtitleHtml = notReady('gtitleHtml');
  let openModal = notReady('openModal');
  let notify = notReady('notify');
  let save = notReady('save');
  let render = notReady('render');
  let closeModal = notReady('closeModal');

  let MONEY_TYPES;
  let MONEY_STRATEGIES;
  let MONEY_TABS;

  /* 4 个视图 let 走 getter：init 快照会「切月/展开/计算不生效」，不报错只算错。
     moneySpendYM 额外带 setter——saveMoneySpend(12412) 在 L4 内部写它，只读会静默丢写。 */
  const V = {
    get moneyPlanOpen() { throw new Error('LB.ui.money.init 未调用：moneyPlanOpen 尚未注入'); },
    get moneySpendYM() { throw new Error('LB.ui.money.init 未调用：moneySpendYM 尚未注入'); },
    set moneySpendYM(v) { throw new Error('LB.ui.money.init 未调用：moneySpendYM 尚未注入'); },
    get moneyRateApr() { throw new Error('LB.ui.money.init 未调用：moneyRateApr 尚未注入'); },
    get moneyLoanTry() { throw new Error('LB.ui.money.init 未调用：moneyLoanTry 尚未注入'); }
  };

  function init(host) {
    if (!host) throw new Error('LB.ui.money.init(host)：缺少宿主依赖对象');
    for (const k of FN_KEYS) {
      if (typeof host[k] !== 'function') {
        throw new Error('LB.ui.money.init 缺少依赖：' + k + '（应为函数）');
      }
    }
    for (const k of CONST_KEYS) {
      if (host[k] === undefined) {
        throw new Error('LB.ui.money.init 缺少常量：' + k);
      }
    }
    for (const k of LIVE_KEYS) {
      const d = Object.getOwnPropertyDescriptor(host, k);
      if (!d || typeof d.get !== 'function') {
        throw new Error('LB.ui.money.init：' + k + ' 必须传 getter（快照会静默算错）');
      }
      if (SETTER_KEYS.indexOf(k) >= 0 && typeof d.set !== 'function') {
        throw new Error('LB.ui.money.init：' + k + ' 必须传 setter（只读会静默丢写）');
      }
      Object.defineProperty(V, k, { get: d.get,
        set: typeof d.set === 'function' ? d.set : undefined,
        configurable: true, enumerable: true });
    }
    money = host.money;
    moneyList = host.moneyList;
    moneyLive = host.moneyLive;
    moneyTotals = host.moneyTotals;
    normalizeMoney = host.normalizeMoney;
    moneyOrder = host.moneyOrder;
    moneySimulate = host.moneySimulate;
    moneyTypeLabel = host.moneyTypeLabel;
    moneyStrategyLabel = host.moneyStrategyLabel;
    moneyNum = host.moneyNum;
    moneyFmt = host.moneyFmt;
    moneyRateWords = host.moneyRateWords;
    ymNow = host.ymNow;
    ymAdd = host.ymAdd;
    ymLabel = host.ymLabel;
    ymShort = host.ymShort;
    subTabOf = host.subTabOf;
    subTabsHtml = host.subTabsHtml;
    gtitleHtml = host.gtitleHtml;
    openModal = host.openModal;
    notify = host.notify;
    save = host.save;
    render = host.render;
    closeModal = host.closeModal;
    MONEY_TYPES = host.MONEY_TYPES;
    MONEY_STRATEGIES = host.MONEY_STRATEGIES;
    MONEY_TABS = host.MONEY_TABS;
  }

  /* ===== 以下为 index.html 11820–12973 逐函数搬出的实现（函数体逐字节未改） ===== */

  /* index.html:11820–11829 */
  function moneySubtitle() {
    const t = moneyTotals();
    if (!t.n) return '把每一笔债填进来，才能算出哪天还清。';
    const sim = moneySimulate(money().strategy);
    /* 不再用「X 万」：那是四舍五入的概览，跟 hero 里的精确数对不上。
       总欠款 hero 里已经有了，这里只说笔数 + 还清月份。 */
    if (!sim.done) return '共 ' + t.n + ' 笔 · 按当前计划 30 年也还不完';
    return '共 ' + t.n + ' 笔 · 按「' + moneyStrategyLabel(money().strategy) + '」' +
      ymLabel(sim.payoff) + '还清';
  }

  /* index.html:11835–11848 */
  function moneyCurveSvg(series) {
    const W = 640, H = 132, L = 6, R = 6, T = 10, B = 16;
    const n = series.length;
    const max = Math.max.apply(null, series.concat([1]));
    const px = function (i) { return L + (n <= 1 ? 0 : i / (n - 1) * (W - L - R)); };
    const py = function (v) { return T + (1 - v / max) * (H - T - B); };
    let d = '';
    series.forEach(function (v, i) { d += (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(v).toFixed(1) + ' '; });
    const area = d + 'L' + px(n - 1).toFixed(1) + ' ' + py(0).toFixed(1) +
      ' L' + px(0).toFixed(1) + ' ' + py(0).toFixed(1) + ' Z';
    return '<svg class="money-curve" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="剩余欠款曲线">' +
      '<path class="mc-area" d="' + area + '"/>' +
      '<path class="mc-line" d="' + d + '"/></svg>';
  }

  /* index.html:11850–11900 */
  function moneyOverviewView() {
    const t = moneyTotals();
    if (!t.n) {
      return '<div class="panel"><div class="empty-box">还没有债务。<br>' +
        '把每一笔填进来（剩多少、年化多少、每月最低还多少），才能算出还清日。<br><br>' +
        '<button type="button" class="btn new" data-act="money-debt-new">记第一笔债</button></div></div>';
    }
    const sim = moneySimulate(money().strategy);
    const pct = t.start ? Math.min(100, Math.round(t.paid / t.start * 100)) : 0;
    const hero = '<div class="panel money-hero">' +
      '<small>预计还清</small>' +
      '<b class="mh-big">' + (sim.done ? ymLabel(sim.payoff) : '30 年内还不完') + '</b>' +
      '<span class="mh-sub">' + (sim.done
        ? '还要 ' + sim.months + ' 个月 · 利息合计 ¥' + moneyFmt(sim.totalInt)
        : '最低还款比利息还少，欠款会越滚越大，先提高月供或协商降息') + '</span>' +
      '<div class="mhc-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="money-kpi">' +
        '<span>总欠款<b>¥' + moneyFmt(t.left) + '</b></span>' +
        '<span>已还<b>¥' + moneyFmt(t.paid) + '</b></span>' +
        '<span>每月还款<b>¥' + moneyFmt(sim.monthly) + '</b></span>' +
      '</div>' +
      /* v312：口径说明。这里「已还」= 初始总额 − 当前余额，跟「记录」页那 18 笔
         还款流水之和**不是同一个数**（流水只记你手动记的那些，余额差还可能来自
         直接编辑余额、或导入的历史数据）。不写清楚，两个「已还」会互相打架。 */
      '<p class="mh-note">「已还」= 初始总额 ¥' + moneyFmt(t.start) + ' − 当前欠款，' +
        '含直接改余额的部分；「记录」页的流水合计只统计手动记的还款。</p>' +
    '</div>';
    const curve = '<div class="panel"><h3>剩余欠款 <span class="muted-sm">（按当前计划，' +
      (sim.series.length - 1) + ' 个月归零）</span></h3>' +
      moneyCurveSvg(sim.series) +
      '<p class="hint">横轴是月份，纵轴是当月还款后还剩多少。加速钱和一次性多还会让曲线掉得更快。</p></div>';
    /* 按模拟出来的清账月份排——这才是「先还哪笔」，
       按金额排会跟标题打架（小额先清，列在前面） */
    const list = moneyLive().slice().sort(function (a, b) {
      return String(sim.clearAt[a.id] || '9999-99').localeCompare(String(sim.clearAt[b.id] || '9999-99'));
    }).map(function (d) {
      const clear = sim.clearAt[d.id];
      return '<div class="mrow">' +
        '<span class="mrow-name">' + esc(d.name || '未命名') + '</span>' +
        '<span class="mrow-num">¥' + moneyFmt(d.balance) + '</span>' +
        '<span class="mrow-at">' + (clear ? ymLabel(clear) : '30 年内') + '</span>' +
      '</div>';
    }).join('');
    const order = '<div class="panel"><h3>还款顺序 <span class="muted-sm">（' +
      moneyStrategyLabel(money().strategy) + '）</span></h3>' +
      '<div class="mlist">' + list + '</div>' +
      '<p class="hint">顺序在「计划」页切换。清掉一笔后，它原来的月供会自动加到下一笔上。</p></div>';
    /* 动线：先看结论（哪天还完）→ 再看先还哪笔（可执行）→ 最后看曲线（趋势参考）。
       曲线原来夹在中间，把「看结论 → 看行动」的视线打断了。 */
    return hero + order + curve;
  }

  /* index.html:11902–11945 */
  function moneyDebtsView() {
    const all = moneyList('debts');
    if (!all.length) {
      return '<div class="panel"><div class="empty-box">还没有债务。' +
        '<div class="btn-row" style="justify-content:center;margin-top:12px">' +
        '<button type="button" class="btn new" data-act="money-debt-new">记第一笔债</button></div></div></div>';
    }
    const live = all.filter(function (d) { return Number(d.balance) > 0.005; });
    const done = all.filter(function (d) { return Number(d.balance) <= 0.005; });
    const row = function (d, closed) {
      const st = Number(d.start) || Number(d.balance) || 0;
      const bal = Math.max(0, Number(d.balance) || 0);
      const paid = Math.max(0, st - bal);
      /* 已还清的直接给 100%：余额已归零，再按比例算会被浮点尾巴写成 99% */
      const pct = closed ? 100 : (st ? Math.min(100, Math.round(paid / st * 100)) : 0);
      return '<div class="mdebt' + (closed ? ' closed' : '') + '">' +
        '<div class="mdebt-top"><b>' + esc(d.name || '未命名') + '</b>' +
          '<span class="mdebt-tag">' + moneyTypeLabel(d.type) + '</span></div>' +
        /* 备注以前只在弹窗里看得到，列表里填了也看不见（v110） */
        (d.note ? '<div class="mdebt-note"><i>备注</i><span>' + esc(d.note) + '</span></div>' : '') +
        '<div class="mdebt-num"><b>¥' + moneyFmt(d.balance) + '</b>' +
          '<span>年化 ' + (Number(d.apr) || 0) + '% · 月还 ¥' + moneyFmt(d.min) +
          (Number(d.due) > 0 ? ' · 每月 ' + d.due + ' 日' : '') + '</span></div>' +
        '<div class="mdebt-bar-row">' +
          '<div class="mdebt-bar"><i style="width:' + pct + '%"></i></div>' +
          '<b class="mdebt-pct">' + (closed ? '已还清' : '已完成 ' + pct + '%') + '</b>' +
        '</div>' +
        '<div class="mdebt-paid"><span>当前已还 ¥' + moneyFmt(paid) + '</span>' +
          (closed ? '' : '<span>还剩 ¥' + moneyFmt(bal) + '</span>') + '</div>' +
        '<div class="mdebt-acts">' +
          '<button type="button" class="btn sm" data-act="money-debt-edit" data-id="' + esc(d.id) + '">编辑</button>' +
          '<button type="button" class="btn sm danger-red" data-act="money-debt-del" data-id="' + esc(d.id) + '">删除</button>' +
        '</div>' +
      '</div>';
    };
    return '<div class="panel"><h3>还在还 <span class="muted-sm">（' + live.length + ' 笔）</span></h3>' +
      '<div class="mdebt-list">' + (live.map(function (d) { return row(d, false); }).join('') ||
        '<div class="empty-box">全部还清了。</div>') + '</div></div>' +
      (done.length
        ? '<div class="panel"><h3>已还清 <span class="muted-sm">（' + done.length + ' 笔）</span></h3>' +
          '<div class="mdebt-list">' + done.map(function (d) { return row(d, true); }).join('') + '</div></div>'
        : '') +
      moneyDebtsSummaryHtml(live, done);
  }

  /* index.html:11949–11972 */
  function moneyDebtsSummaryHtml(live, done) {
    const t = moneyTotals();
    const pct = t.start ? Math.min(100, Math.round(t.paid / t.start * 100)) : 0;
    const minSum = live.reduce(function (a, d) { return a + Math.max(0, Number(d.min) || 0); }, 0);
    const balSum = live.reduce(function (a, d) { return a + Math.max(0, Number(d.balance) || 0); }, 0);
    const aprSum = live.reduce(function (a, d) {
      return a + Math.max(0, Number(d.apr) || 0) * Math.max(0, Number(d.balance) || 0);
    }, 0);
    const aprAvg = balSum > 0 ? Math.round(aprSum / balSum * 10) / 10 : 0;
    const cell = function (label, val) {
      return '<div><span>' + label + '</span><b>' + val + '</b></div>';
    };
    return '<div class="panel"><div class="mhead-row"><h3>汇总</h3>' +
        '<span class="muted-sm">总进度 ' + pct + '%</span></div>' +
      '<div class="mdebt-bar" style="margin-bottom:14px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="mdebt-sum">' +
        cell('当前总待还', '¥' + moneyFmt(t.left)) +
        cell('当前总已还', '¥' + moneyFmt(t.paid)) +
        cell('一共欠过', '¥' + moneyFmt(t.start)) +
        cell('每月最低合计', '¥' + moneyFmt(minSum)) +
        cell('平均年化', aprAvg + '%') +
        cell('在还 / 已还清', live.length + ' / ' + done.length + ' 笔') +
      '</div></div>';
  }

  /* index.html:11981–12029 */
  function moneyPlanView() {
    const live = moneyLive();
    if (!live.length) {
      return '<div class="panel"><div class="empty-box">还没有债务，先去「债务」记几笔。</div></div>';
    }
    const extra = Math.max(0, Number(money().extra) || 0);
    const sim = moneySimulate(money().strategy);
    const strat = '<div class="panel"><h3>还款策略</h3>' +
      '<div class="mstrat">' + MONEY_STRATEGIES.map(function (t) {
        const on = money().strategy === t.key;
        return '<button type="button" class="mstart' + (on ? ' on' : '') +
          '" data-act="money-strategy" data-key="' + t.key + '">' +
          '<b>' + t.label + '</b><span>' + t.desc + '</span></button>';
      }).join('') + '</div>' +
      (money().strategy === 'custom' ? moneyCustomOrderHtml() : '') +
      '<p class="hint">换策略只会改变「先还哪笔」，不会改变每月总额。</p></div>';

    /* 别叫 money：函数作用域里再声明同名 const，前面调用 money() 会直接 TDZ 报错 */
    const extraPanel = '<div class="panel"><h3>每月额度</h3>' +
      '<div class="mfield">' +
        '<span>加速钱</span>' +
        '<input type="number" id="money-extra" min="0" step="0.01" value="' + extra + '">' +
        '<span class="mfield-sub">元 / 月</span>' +
        '<button type="button" class="btn sm" data-act="money-extra-save">保存</button>' +
      '</div>' +
      '<p class="hint">最低还款之外每月还能多还的钱。填 0 就只按最低还款走。' +
        '现在是每月 <b>¥' + moneyFmt(sim.monthly) + '</b>（最低 ' + moneyFmt(sim.monthlyMin) +
        ' + 加速 ' + moneyFmt(extra) + '）。</p></div>';

    const snow = '<div class="panel"><h3>一次性多还 <span class="muted-sm">（年终奖、退税这类）</span></h3>' +
      /* 只渲染月份合法的记录：normalizeMoney 会把非法 ym 清洗成空串，
         但空串仍占一行、ymLabel('') 输出「—」，界面上就是一条「— ¥1500」的幽灵行。
         脏数据照样算进还清日模拟（那里按 ym === 当月 匹配，空串永远不匹配），
         所以这里只是一种显示噪声——过滤掉即可，不必动数据。 */
      '<div class="msnow-list">' + (moneyList('snowflakes').filter(function (x) {
        return /^\d{4}-\d{2}$/.test(String(x.ym || ''));
      }).sort(function (a, b) {
        return String(a.ym).localeCompare(String(b.ym));
      }).map(function (x) {
        return '<div class="msnow"><b>' + ymLabel(x.ym) + '</b>' +
          '<span>¥' + moneyFmt(x.amount) + (x.note ? ' · ' + esc(x.note) : '') + '</span>' +
          '<button type="button" class="icon-btn" data-act="money-snow-del" data-id="' + esc(x.id) + '" title="删除">✕</button>' +
        '</div>';
      }).join('') || '<div class="muted-sm">还没有。加一笔，看看能提前几个月还完。</div>') + '</div>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<button type="button" class="btn sm" data-act="money-snow-new">加一笔多还</button></div></div>';

    return extraPanel + strat + moneyCompareHtml() + moneyTableHtml() + snow;
  }

  /* index.html:12032–12045 */
  function moneyCustomOrderHtml() {
    const list = moneyOrder(moneyLive(), 'custom');
    const rows = list.map(function (d, i) {
      const btn = function (dir, off) {
        return '<button type="button" class="icon-btn"' + (off ? ' disabled' : '') +
          ' data-act="money-order-move" data-id="' + esc(d.id) + '" data-dir="' + dir + '">' +
          (dir < 0 ? '↑' : '↓') + '</button>';
      };
      return '<div class="msnow"><b>' + (i + 1) + '. ' + esc(d.name) + '</b>' +
        '<span>¥' + moneyFmt(d.balance) + '</span>' +
        '<span class="msnow-move">' + btn(-1, i === 0) + btn(1, i === list.length - 1) + '</span></div>';
    }).join('');
    return '<div class="msnow-list" style="margin-top:10px">' + rows + '</div>';
  }

  /* index.html:12048–12086 */
  function moneyCompareHtml() {
    const list = MONEY_STRATEGIES.map(function (t) {
      const sim = moneySimulate(t.key);
      const first = moneyLive().slice().sort(function (a, b) {
        return String(sim.clearAt[a.id] || '9999-99').localeCompare(String(sim.clearAt[b.id] || '9999-99'));
      })[0];
      return {
        key: t.key, label: t.label, done: sim.done, months: sim.months,
        payoff: sim.payoff, int: sim.totalInt,
        firstAt: first ? (sim.clearAt[first.id] || '') : ''
      };
    });
    const ok = list.filter(function (x) { return x.done; });
    const bestInt = ok.length ? Math.min.apply(null, ok.map(function (x) { return x.int; })) : null;
    const firsts = list.filter(function (x) { return x.firstAt; }).map(function (x) { return x.firstAt; }).sort();
    const firstBest = firsts.length ? firsts[0] : '';
    const row = function (x) {
      const tags = [];
      if (x.done && x.int === bestInt && ok.length > 1) tags.push('最省利息');
      if (x.firstAt && x.firstAt === firstBest && list.length > 1) tags.push('最快清掉第一笔');
      if (money().strategy === x.key) tags.push('当前');
      return '<div class="mcmp-row' + (money().strategy === x.key ? ' on' : '') + '">' +
        '<span class="mcmp-name">' + x.label + (tags.length
          ? '<i>' + tags.join(' · ') + '</i>' : '') + '</span>' +
        '<span class="mcmp-cell">' + (x.done ? ymShort(x.payoff) : '30 年内还不完') + '</span>' +
        '<span class="mcmp-cell">¥' + moneyFmt(x.int) + '</span>' +
        '<span class="mcmp-cell">' + (x.firstAt ? ymShort(x.firstAt) : '—') + '</span>' +
      '</div>';
    };
    return '<div class="panel"><h3>三种办法对比</h3>' +
      '<div class="mcmp">' +
        '<div class="mcmp-row head"><span class="mcmp-name">办法</span>' +
          '<span class="mcmp-cell">还清日</span><span class="mcmp-cell">总利息</span>' +
          '<span class="mcmp-cell">第一笔清掉</span></div>' +
        list.map(row).join('') +
      '</div>' +
      '<p class="hint">日期是「年.月」。同样的钱，雪崩法总利息最少；雪球法最早清掉一笔，看着有劲。' +
      '「自定义」按你自己排的顺序走。</p></div>';
  }

  /* index.html:12089–12116 */
  function moneyTableHtml() {
    const sim = moneySimulate(money().strategy, true);
    const rows = sim.rows || [];
    if (!rows.length) return '';
    const show = V.moneyPlanOpen ? rows : rows.slice(0, MONEY_TABLE_PREVIEW);
    const body = show.map(function (r) {
      const det = r.items.map(function (x) {
        return '<span class="mtag">' + esc(x.name) + ' ¥' + moneyFmt(x.pay) + '</span>';
      }).join('');
      return '<div class="mtr">' +
        '<span class="mtr-ym">' + r.ym.slice(2).replace('-', '/') + '</span>' +
        '<span class="mtr-det">' + det + '</span>' +
        '<span class="mtr-left">剩 ¥' + moneyFmt(r.left) + '</span>' +
      '</div>';
    }).join('');
    const toggle = rows.length > MONEY_TABLE_PREVIEW
      ? '<button type="button" class="btn sm" data-act="money-plan-toggle">' +
        (V.moneyPlanOpen ? '收起' : '展开 ' + rows.length + ' 个月') + '</button>'
      : '';
    return '<div class="panel">' +
      '<div class="mhead-row"><h3>逐月还款表 <span class="muted-sm">（共 ' +
        rows.length + ' 个月）</span></h3>' + toggle + '</div>' +
      '<div class="mtable">' + body + '</div>' +
      (toggle && !V.moneyPlanOpen
        ? '<p class="hint">只显示了前 ' + MONEY_TABLE_PREVIEW + ' 个月，点右上角展开全部。</p>'
        : '') +
      '</div>';
  }

  /* index.html:12125–12127 */
  function moneySpendMonth() {
    return /^\d{4}-\d{2}$/.test(String(V.moneySpendYM || '')) ? V.moneySpendYM : ymNow();
  }

  /* index.html:12128–12131 */
  function moneyCats(kind) {
    const list = moneyList('cats');
    return kind ? list.filter(function (c) { return c.kind === kind; }) : list;
  }

  /* index.html:12132–12136 */
  function moneySum(list, key) {
    return Math.round(list.reduce(function (a, x) {
      return a + (Number(x[key]) || 0);
    }, 0) * 100) / 100;
  }

  /* index.html:12137–12147 */
  function moneyBudgetSplit() {
    const income = moneySum(moneyList('incomes'), 'amount');
    const fixed = moneySum(moneyCats('fixed'), 'budget');
    const daily = moneySum(moneyCats('daily'), 'budget');
    const sim = moneySimulate(money().strategy, false);
    const debt = moneyLive().length ? (Number(sim.monthly) || 0) : 0;
    return {
      income: income, fixed: fixed, daily: daily, debt: debt,
      rest: Math.round((income - fixed - daily - debt) * 100) / 100
    };
  }

  /* index.html:12150–12158 */
  function moneyDailySpentThisMonth() {
    const ym = ymNow();
    const dailyIds = moneyCats('daily').map(function (c) { return c.id; });
    return Math.round(moneyList('spends').filter(function (x) {
      if (String(x.date).slice(0, 7) !== ym) return false;
      const c = moneyCats().filter(function (y) { return y.id === x.catId; })[0];
      return c ? c.kind === 'daily' : (dailyIds.indexOf(x.catId) >= 0 || !x.catId);
    }).reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0) * 100) / 100;
  }

  /* index.html:12159–12172 */
  function moneyDailyLeft() {
    const now = new Date();
    const y = now.getFullYear(), mo = now.getMonth();
    const days = new Date(y, mo + 1, 0).getDate();
    const restDays = Math.max(1, days - now.getDate() + 1);
    const budget = moneySum(moneyCats('daily'), 'budget');
    const spent = moneyDailySpentThisMonth();
    const left = Math.round((budget - spent) * 100) / 100;
    return {
      budget: budget, spent: spent, left: left, rest: restDays,
      perDay: Math.round(left / restDays * 100) / 100,
      pct: budget > 0 ? Math.min(100, Math.round(spent / budget * 100)) : 0
    };
  }

  /* index.html:12174–12290 */
  function moneyBudgetView() {
    const sp = moneyBudgetSplit();
    const dl = moneyDailyLeft();
    const total = Math.max(0.01, Math.max(sp.income, sp.fixed + sp.daily + sp.debt));
    const w = function (n) {
      return Math.max(0, Math.round(Math.max(0, n) / total * 1000) / 10);
    };

    const head = '<div class="panel"><h3>这个月怎么分 ' +
      '<span class="muted-sm">（按已填的收入与每月预算）</span></h3>' +
      (sp.income > 0 ? (
        '<div class="mbud-bar">' +
          '<i class="b1" style="width:' + w(sp.fixed) + '%"></i>' +
          '<i class="b2" style="width:' + w(sp.daily) + '%"></i>' +
          '<i class="b3" style="width:' + w(sp.debt) + '%"></i>' +
          '<i class="b4" style="width:' + w(sp.rest) + '%"></i>' +
        '</div>' +
        '<div class="mbud-legend">' +
          '<div class="mbud-li"><i class="mbud-dot d1"></i><span>固定开支</span><b>¥' +
            moneyFmt(sp.fixed) + '</b></div>' +
          '<div class="mbud-li"><i class="mbud-dot d2"></i><span>日常预算</span><b>¥' +
            moneyFmt(sp.daily) + '</b></div>' +
          '<div class="mbud-li"><i class="mbud-dot d3"></i><span>债务月供</span><b>¥' +
            moneyFmt(sp.debt) + '</b></div>' +
          '<div class="mbud-li"><i class="mbud-dot d4"></i><span>剩余可支配</span><b>¥' +
            moneyFmt(sp.rest) + '</b></div>' +
        '</div>' +
        '<div class="mbud-net">' +
          '<span>' + (sp.rest >= 0 ? '每月还能剩' : '每月还差') + '</span>' +
          '<b>¥' + moneyFmt(Math.abs(sp.rest)) + '</b>' +
          '<small>收入 ¥' + moneyFmt(sp.income) + ' − 固定 ¥' + moneyFmt(sp.fixed) +
            ' − 日常 ¥' + moneyFmt(sp.daily) + ' − 月供 ¥' + moneyFmt(sp.debt) + '</small>' +
        '</div>'
      ) : '<div class="empty-box">先填一下每月收入，才能算「钱怎么分」。' +
          '点右上角「添加收入」。</div>') +
      '</div>';

    const daily = '<div class="panel"><h3>今天还能花 ' +
      '<span class="muted-sm">（只算日常类，不含固定开支）</span></h3>' +
      (dl.budget > 0 ? (
        '<div class="mdaily"><b>¥' + moneyFmt(dl.perDay) + '</b>' +
          '<span>今天 / 之后每天</span></div>' +
        '<div class="mdaily-bar"><i style="width:' + dl.pct + '%"></i></div>' +
        '<div class="msum"><span>日常预算 <b>¥' + moneyFmt(dl.budget) + '</b></span>' +
          '<span>本月已花 <b>¥' + moneyFmt(dl.spent) + '</b></span>' +
          '<span>本月还剩 <b>' + dl.rest + '</b> 天</span>' +
          '<span>结余 <b>¥' + moneyFmt(dl.left) + '</b></span></div>'
      ) : '<div class="empty-box">还没有日常类预算。加一个「吃饭」「交通」这样的分类，' +
          '才会算每日可花。点右上角「添加分类预算」。</div>') +
      '</div>';

    const incs = moneyList('incomes');
    const income = '<div class="panel"><h3>收入 <span class="muted-sm">（每月，税后到手）</span></h3>' +
      (incs.length ? '<div class="mlist">' + incs.map(function (x) {
        return '<div class="minc">' +
          '<span class="mh-dot" style="--hc:var(--text)"></span>' +
          '<span class="minc-name">' + esc(x.name) + '</span>' +
          '<span class="minc-amt">¥' + moneyFmt(x.amount) + '</span>' +
          '<button type="button" class="btn sm" data-act="money-income-del" data-id="' +
            esc(x.id) + '">删除</button>' +
        '</div>';
      }).join('') + '</div>' : '<div class="empty-box">还没有填收入。</div>') +
      (incs.length ? '<div class="btn-row" style="margin-top:12px"><span class="spacer"></span>' +
        '<span class="muted-sm">合计 ¥' + moneyFmt(sp.income) + '</span></div>' : '') +
      '</div>';

    const cats = moneyCats();
    const catPanel = '<div class="panel"><h3>开支预算 ' +
      '<span class="muted-sm">（每月额度，不是本月实际）</span></h3>' +
      (cats.length ? '<div class="mlist">' + cats.map(function (c) {
        return '<div class="mcat">' +
          '<span class="mh-dot" style="--hc:var(--text)"></span>' +
          '<span class="mcat-name">' + esc(c.name) + '</span>' +
          '<span class="mdebt-tag">' + (c.kind === 'fixed' ? '固定' : '日常') + '</span>' +
          '<span class="mcat-bud">¥' + moneyFmt(c.budget) + '</span>' +
          '<button type="button" class="btn sm" data-act="money-cat-del" data-id="' +
            esc(c.id) + '">删除</button>' +
        '</div>';
      }).join('') + '</div>' : '<div class="empty-box">还没有分类预算。' +
        '固定＝房租水电这类雷打不动的；日常＝吃饭交通这类按天摊的。点右上角「添加分类预算」。</div>') +
      (cats.length ? '<div class="btn-row" style="margin-top:12px"><span class="spacer"></span>' +
        '<span class="muted-sm">固定 ¥' + moneyFmt(sp.fixed) + ' · 日常 ¥' +
        moneyFmt(sp.daily) + '</span></div>' : '') +
      '</div>';

    /* 流水按查看月份取；默认本月。只渲染当月，历史翻月看——
       spends 会一直长，全铺出来手机要滑很久。 */
    const ym = moneySpendMonth();
    const rows = moneyList('spends').filter(function (x) {
      return String(x.date).slice(0, 7) === ym;
    }).sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date)) || (Number(b.u) || 0) - (Number(a.u) || 0);
    });
    const spentSum = moneySum(rows, 'amount');
    const spendPanel = '<div class="panel"><h3>开销流水</h3>' +
      '<div class="mym">' +
        '<button type="button" class="btn sm" data-act="money-spend-ym" data-dir="-1">上月</button>' +
        '<b>' + ymShort(ym) + '</b>' +
        '<button type="button" class="btn sm" data-act="money-spend-ym" data-dir="1">下月</button>' +
        '<span class="spacer"></span>' +
      '</div>' +
      (rows.length ? '<div class="mlist">' + rows.map(function (x) {
        return '<div class="mspend">' +
          '<span class="mspend-date">' + esc(String(x.date).slice(5)) + '</span>' +
          '<span class="mspend-cat">' + esc(x.catName || '未分类') + '</span>' +
          '<span class="mspend-amt">¥' + moneyFmt(x.amount) + '</span>' +
          '<button type="button" class="btn sm" data-act="money-spend-del" data-id="' +
            esc(x.id) + '">删除</button>' +
        '</div>';
      }).join('') + '</div>' : '<div class="empty-box">这个月还没有记开销。' +
        '点右上角「记一笔开销」。</div>') +
      (rows.length ? '<div class="msum"><span>共 <b>' + rows.length + '</b> 笔</span>' +
        '<span>合计 <b>¥' + moneyFmt(spentSum) + '</b></span></div>' : '') +
      '</div>';

    return head + daily + income + catPanel + spendPanel;
  }

  /* index.html:12292–12306 */
  function moneyIncomeModal() {
    openModal('<form class="modal-card" id="money-income-form">' +
      '<h3>添加一笔收入</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>名称</span>' +
          '<input name="name" maxlength="20" placeholder="工资" value="工资"></label>' +
        '<label class="field"><span>每月到手（元）</span>' +
          '<input name="amount" type="number" min="0" step="0.01" placeholder="9000"></label>' +
      '</div>' +
      '<p class="hint">填税后到手的数，奖金这种不固定的不用算进来。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  /* index.html:12308–12323 */
  function saveMoneyIncome(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const name = get('name').slice(0, 20);
    const amount = moneyNum(get('amount'));
    if (!name) { notify('warn', '填个名称'); return; }
    if (!(amount > 0)) { notify('warn', '金额要大于 0'); return; }
    const m = normalizeMoney(money());
    m.incomes.push({ id: uid(), name: name, amount: amount, u: Date.now() });
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save(); render(); closeModal();
    notify('ok', '已加收入：' + name + ' ¥' + moneyFmt(amount));
  }

  /* index.html:12325–12347 */
  function moneyCatModal() {
    openModal('<form class="modal-card" id="money-cat-form">' +
      '<h3>加一个分类预算</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>分类名</span>' +
          '<input name="name" maxlength="20" placeholder="吃饭"></label>' +
        '<label class="field"><span>类型</span><select name="kind">' +
          '<option value="daily">日常（按天摊，算每日可花）</option>' +
          '<option value="fixed">固定（房租水电，不按天摊）</option>' +
        '</select></label>' +
        '<label class="field wide"><span>每月额度（元）</span>' +
          '<input name="budget" type="number" min="0" step="0.01" placeholder="1500"></label>' +
      '</div>' +
      '<p class="hint">只有「日常」类会参与每日可花的计算。</p>' +
      '<div class="mcat-tip">' +
        '<p><b>固定</b>：房租、房贷、车贷、水电费、话费和网费以及保险等</p>' +
        '<p><b>日常</b>：吃饭、交通、烟酒、网购、各平台的会员订阅等，日用杂项费用</p>' +
      '</div>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  /* index.html:12349–12367 */
  function saveMoneyCat(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const name = get('name').slice(0, 20);
    const budget = moneyNum(get('budget'));
    if (!name) { notify('warn', '填个分类名'); return; }
    if (!(budget > 0)) { notify('warn', '额度要大于 0'); return; }
    const m = normalizeMoney(money());
    m.cats.push({
      id: uid(), name: name, kind: get('kind') === 'fixed' ? 'fixed' : 'daily',
      budget: budget, u: Date.now()
    });
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save(); render(); closeModal();
    notify('ok', '已加分类：' + name + ' ¥' + moneyFmt(budget) + '/月');
  }

  /* index.html:12369–12392 */
  function moneySpendModal() {
    const cats = moneyCats();
    if (!cats.length) { notify('warn', '先加一个分类预算'); return; }
    openModal('<form class="modal-card" id="money-spend-form">' +
      '<h3>记一笔开销</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>分类</span><select name="catId">' +
          cats.map(function (c) {
            return '<option value="' + esc(c.id) + '">' + esc(c.name) +
              '（' + (c.kind === 'fixed' ? '固定' : '日常') + '）</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span>金额（元）</span>' +
          '<input name="amount" type="number" min="0" step="0.01" placeholder="38"></label>' +
        '<label class="field"><span>日期</span>' +
          '<input name="date" type="date" value="' + todayStr() + '"></label>' +
        '<label class="field wide"><span>备注（可选）</span>' +
          '<input name="note" maxlength="60" placeholder="午饭"></label>' +
      '</div>' +
      '<p class="hint">日常类的开销会当场扣掉「今天还能花」的额度。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">记下</button></div>' +
    '</form>');
  }

  /* index.html:12394–12415 */
  function saveMoneySpend(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const date = get('date');
    const amount = moneyNum(get('amount'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { notify('warn', '选个日期'); return; }
    if (!(amount > 0)) { notify('warn', '金额要大于 0'); return; }
    const m = normalizeMoney(money());
    const cat = m.cats.filter(function (c) { return c.id === get('catId'); })[0];
    m.spends.push({
      id: uid(), date: date, catId: cat ? cat.id : '', catName: cat ? cat.name : '',
      amount: amount, note: get('note').slice(0, 60), u: Date.now()
    });
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save(); render(); closeModal();
    V.moneySpendYM = date.slice(0, 7);   /* 记完跳到那个月，否则记上月的一笔看不见 */
    render();
    notify('ok', '已记：¥' + moneyFmt(amount));
  }

  /* index.html:12417–12446 */
  function moneyLogView() {
    const logs = moneyList('log').slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date)) || (Number(b.u) || 0) - (Number(a.u) || 0);
    });
    if (!logs.length) {
      return '<div class="panel"><div class="empty-box">还没有还款记录。<br>' +
        '每还一笔就记一下，欠款会自动减少。<br><br>' +
        '<button type="button" class="btn new" data-act="money-log-new">记一笔还款</button></div></div>';
    }
    const sum = logs.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
    /* v312：日期带年份。原来只显示 MM-DD，跨年时 2025-12-05 与 2026-12-05
       在同一列表里长得一模一样，根本分不清是哪一年的账。
       今年内仍显示 MM-DD（列表通常只看近期），跨年才补年份，避免每行都变长。 */
    const thisYear = String(new Date().getFullYear());
    const rows = logs.map(function (x) {
      const ds = String(x.date || '');
      const sameYear = ds.slice(0, 4) === thisYear;
      return '<div class="mlog' + (sameYear ? '' : ' is-old') + '">' +
        '<span class="mlog-date">' + esc(sameYear ? ds.slice(5) : ds.slice(2)) + '</span>' +
        '<span class="mlog-name">' + esc(x.debtName || '已删除的债') + '</span>' +
        '<span class="mlog-amt">¥' + moneyFmt(x.amount) + '</span>' +
        '<button type="button" class="btn sm" data-act="money-log-undo" data-id="' + esc(x.id) + '">撤销</button>' +
      '</div>' + (x.note ? '<div class="mlog-note">' + esc(x.note) + '</div>' : '');
    }).join('');
    return '<div class="panel"><h3>还款记录 <span class="muted-sm">（' + logs.length + ' 笔 · 合计 ¥' +
      moneyFmt(sum) + '）</span></h3>' +
      '<div class="mlog-list">' + rows + '</div>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<button type="button" class="btn sm" data-act="money-log-new">记一笔还款</button></div></div>';
  }

  /* index.html:12448–12464 */
  function moneySnowModal() {
    openModal('<form class="modal-card" id="money-snow-form">' +
      '<h3>加一笔一次性多还</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>哪个月还</span><input name="ym" type="month" value="' +
          ymAdd(ymNow(), 1) + '"></label>' +
        '<label class="field"><span>金额（元）</span>' +
          '<input name="amount" type="number" min="0" step="100" placeholder="5000"></label>' +
        '<label class="field wide"><span>备注（可选）</span>' +
          '<input name="note" maxlength="60" placeholder="年终奖"></label>' +
      '</div>' +
      '<p class="hint">这笔钱在那个月会全部砸向当时排在最前面的债，不改变每月额度。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  /* index.html:12466–12481 */
  function saveMoneySnow(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const ym = get('ym');
    const amount = moneyNum(get('amount'));
    if (!/^\d{4}-\d{2}$/.test(ym)) { notify('warn', '选一个月份'); return; }
    if (!(amount > 0)) { notify('warn', '金额要大于 0'); return; }
    const m = normalizeMoney(money());
    m.snowflakes.push({ id: uid(), ym: ym, amount: amount, note: get('note').slice(0, 60), u: Date.now() });
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save(); render(); closeModal();
    notify('ok', '已加：' + ymLabel(ym) + ' 多还 ¥' + moneyFmt(amount));
  }

  /* index.html:12483–12506 */
  function moneyLogModal() {
    const live = moneyLive();
    if (!live.length) { notify('warn', '先记一笔债'); return; }
    openModal('<form class="modal-card" id="money-log-form">' +
      '<h3>记一笔还款</h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>还哪笔</span><select name="debtId">' +
          live.map(function (d) {
            return '<option value="' + esc(d.id) + '">' + esc(d.name) + '（剩 ¥' +
              moneyFmt(d.balance) + '）</option>';
          }).join('') + '</select></label>' +
        '<label class="field"><span>金额（元）</span>' +
          '<input name="amount" type="number" min="0" step="0.01" placeholder="1900"></label>' +
        '<label class="field wide"><span>日期</span>' +
          '<input name="date" type="date" value="' + todayStr() + '"></label>' +
        '<label class="field wide"><span>备注（可选）</span>' +
          '<input name="note" maxlength="60"></label>' +
      '</div>' +
      '<p class="hint">记完这笔债的余额会直接减掉。记错了可以在「记录」里撤销。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">记下</button></div>' +
    '</form>');
  }

  /* index.html:12508–12535 */
  function saveMoneyLog(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const date = get('date');
    const debtId = get('debtId');
    const amount = moneyNum(get('amount'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { notify('warn', '选个日期'); return; }
    const m = normalizeMoney(money());
    const d = m.debts.filter(function (x) { return x.id === debtId; })[0];
    if (!d) { notify('warn', '选一笔债'); return; }
    if (!(amount > 0)) { notify('warn', '金额要大于 0'); return; }
    const before = Number(d.balance) || 0;
    const real = Math.min(amount, before);
    d.balance = Math.round((before - real) * 100) / 100;
    d.u = Date.now();
    m.log.push({
      id: uid(), date: date, debtId: d.id, debtName: d.name,
      amount: real, note: get('note').slice(0, 60), u: Date.now()
    });
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save(); render(); closeModal();
    notify('warn', real < amount
      ? '金额超过余额，已按 ¥' + moneyFmt(real) + ' 记'
      : '已记还款 ¥' + moneyFmt(real));
  }

  /* index.html:12549–12560 */
  function moneyAprOf(cash, pay, n) {
    if (!(cash > 0) || !(pay > 0) || !(n > 0)) return 0;
    if (pay * n <= cash) return 0;
    let lo = 0, hi = 1;
    for (let i = 0; i < 80; i++) {
      const mid = (lo + hi) / 2;
      let pv = 0;
      for (let k = 1; k <= n; k++) pv += pay / Math.pow(1 + mid, k);
      if (pv > cash) lo = mid; else hi = mid;
    }
    return Math.round((lo + hi) / 2 * 1200 * 10) / 10;
  }

  /* index.html:12562–12608 */
  function moneyRiskRows() {
    const rows = [];
    const live = moneyLive();
    const sp = moneyBudgetSplit();
    const sim = moneySimulate(money().strategy, false);
    const noExtra = moneySimulate(money().strategy, false, 0);

    const hi = live.filter(function (d) { return (Number(d.apr) || 0) >= 15; })
      .sort(function (a, b) { return (Number(b.apr) || 0) - (Number(a.apr) || 0); });
    if (hi.length) {
      rows.push({ warn: true, t: hi.length + ' 笔债年化超过 15%',
        d: '最高是「' + hi[0].name + '」' + (Number(hi[0].apr) || 0) + '%。' +
           '同样的钱先砸最高息那笔（雪崩法），总利息最少。' });
    } else if (live.length) {
      rows.push({ warn: false, t: '没有高息债',
        d: '所有债年化都在 15% 以下，先还哪笔差别不大，按雪球法图个痛快也行。' });
    }

    if (sp.debt > 0 && sp.income > 0) {
      const pct = Math.round(sp.debt / sp.income * 100);
      rows.push({ warn: pct > 40, t: '月供占收入 ' + pct + '%',
        d: pct > 40
          ? '超过 40% 了，日子会很紧。先看能不能把高息那笔换成低息的，' +
            '或者把加速钱压一压换口气——撑不住的时候，少还一点比断了强。'
          : '还在 40% 以内，属于能扛的范围。' });
    }

    if (live.length && (Number(money().extra) > 0) && noExtra.months > sim.months) {
      rows.push({ warn: false,
        t: '加速钱让你早 ' + (noExtra.months - sim.months) + ' 个月还完',
        d: '只还最低要 ' + noExtra.months + ' 个月，现在每月多还 ¥' +
           moneyFmt(money().extra) + '，' + sim.months + ' 个月就清了。' });
    } else if (live.length && !(Number(money().extra) > 0)) {
      rows.push({ warn: false, t: '还没设加速钱',
        d: '加速钱是每月在最低还款之外多还的部分。哪怕只填 200，还清日都会明显提前。' });
    }

    if (sp.income > 0 && sp.rest < 0) {
      rows.push({ warn: true, t: '每月缺口 ¥' + moneyFmt(Math.abs(sp.rest)),
        d: '固定开支 + 日常预算 + 月供已经超过收入。要么减预算，要么加收入，' +
           '不然迟早要借新钱——以贷养贷是滚起来最快的那种。' });
    } else if (sp.income > 0) {
      rows.push({ warn: false, t: '每月还能剩 ¥' + moneyFmt(sp.rest),
        d: '建议先留够 1 个月开销当应急金，剩下的再拿去加速还款。' });
    }
    return rows;
  }

  /* index.html:12610–12712 */
  function moneyToolsView() {
    const apr = V.moneyRateApr;
    const mMonth = apr / 12;
    const per10k = 10000 * mMonth / 100;
    const ratePanel = '<div class="panel"><h3>利率换算 ' +
      '<span class="muted-sm">（把「月息 1 分」「日息万五」换成同一种说法）</span></h3>' +
      '<div class="mfield">' +
        '<span>年化利率</span>' +
        '<input id="money-apr" type="number" min="0" step="0.1" value="' + apr + '">' +
        '<span>%</span>' +
        '<button type="button" class="btn sm" data-act="money-rate-calc">换算</button>' +
      '</div>' +
      '<div class="mrate-grid">' +
        '<div class="mrate-cell"><small>月息</small><b>' +
          (Math.round(mMonth * 100) / 100) + '%</b></div>' +
        '<div class="mrate-cell"><small>月息（几分利）</small><b>' +
          moneyRateWords(apr) + '</b></div>' +
        /* 日息「万分之几」：apr 是百分数，先除 100 变小数，再除 365，再乘 10000 —— 化简就是 apr/365*100。
       第一次写成 apr/365*10000，借 1 万一年 18% 会显示「日息万 493」，差了整整 100 倍。 */
        '<div class="mrate-cell"><small>日息</small><b>万 ' +
          (Math.round(apr / 365 * 100 * 10) / 10) + '</b></div>' +
        '<div class="mrate-cell"><small>借 1 万 · 每月利息</small><b>¥' +
          moneyFmt(per10k) + '</b></div>' +
      '</div>' +
      '<div class="mtbl">' +
        '<div class="mtbl-row head"><span>说法</span><span>折合年化</span><span>借 1 万每月</span></div>' +
        [['月息 5 厘', 6], ['月息 1 分', 12], ['月息 1.5 分', 18],
         ['月息 2 分', 24], ['日息万 5', 18.25]].map(function (x) {
          return '<div class="mtbl-row"><span>' + x[0] + '</span><span>' + x[1] + '%</span>' +
            '<span>¥' + moneyFmt(10000 * x[1] / 1200) + '</span></div>';
        }).join('') +
      '</div>' +
      '<p class="hint">同一笔钱，说法一换就看不出贵不贵了——' +
      '「日息万五」听着少，年化是 18.25%。</p></div>';

    const t = V.moneyLoanTry;
    const real = moneyAprOf(t.cash, t.pay, t.n);
    const totalPay = t.pay * t.n;
    const interest = Math.max(0, totalPay - t.cash);
    const loanPanel = '<div class="panel"><h3>这笔钱实际多贵 ' +
      '<span class="muted-sm">（按「到手多少、每月还多少」反算年化）</span></h3>' +
      '<div class="form-grid">' +
        '<label class="field"><span>到手金额（元）</span>' +
          '<input id="money-loan-cash" type="number" min="0" step="0.01" value="' + t.cash + '"></label>' +
        '<label class="field"><span>每月还（元）</span>' +
          '<input id="money-loan-pay" type="number" min="0" step="0.01" value="' + t.pay + '"></label>' +
        '<label class="field"><span>还几期</span>' +
          '<input id="money-loan-n" type="number" min="1" max="360" step="1" value="' + t.n + '"></label>' +
      '</div>' +
      /* 按钮不能塞进 .field：那个类里的控件是 width:100%，一进去就撑成整行宽 */
      '<div class="btn-row" style="margin-top:10px">' +
        '<button type="button" class="btn" data-act="money-loan-calc">算真实年化</button></div>' +
      '<div class="mapr"><b>' + (real > 0 ? real + '%' : '0%') + '</b>' +
        '<span>真实年化</span></div>' +
      '<div class="msum"><span>总还款 <b>¥' + moneyFmt(totalPay) + '</b></span>' +
        '<span>总利息 <b>¥' + moneyFmt(interest) + '</b></span>' +
        '<span>本金 <b>¥' + moneyFmt(t.cash) + '</b></span></div>' +
      '<p class="hint">' + (real >= 24
        ? '这个年化已经很高了——借 1 万一年要还 ' + Math.round(real) + '% 的利息，' +
          '能换低息的就换，换不了就优先砸它。'
        : (real > 0
          ? '这是「分期还款」的真实成本，比「利息 ÷ 本金」算出来的高，因为本金在逐月变少。'
          : '还款总额不高于到手金额，利息为 0 或数字不对，检查一下输入。')) + '</p></div>';

    const risks = moneyRiskRows();
    const riskPanel = '<div class="panel"><h3>风险体检 ' +
      '<span class="muted-sm">（按你填的债和预算现算，不上传）</span></h3>' +
      (risks.length ? risks.map(function (r) {
        return '<div class="mrisk"><i class="mrisk-dot' + (r.warn ? ' warn' : '') + '"></i>' +
          '<div class="mrisk-body"><b>' + esc(r.t) + '</b><span>' + esc(r.d) + '</span></div></div>';
      }).join('') : '<div class="empty-box">先记一笔债，才有得体检。</div>') +
      '<p class="hint">这只是帮你算账，不构成任何借贷或投资建议。</p></div>';

    const nt = (money().notify && typeof money().notify === 'object')
      ? money().notify : { on: false, before: [3, 1, 0], time: '09:00' };
    const before = Array.isArray(nt.before) ? nt.before : [3, 1, 0];
    const notifyPanel = '<div class="panel"><h3>还款提醒 ' +
      '<span class="muted-sm">（默认关闭；开了才会推企微、也才进日历订阅）</span></h3>' +
      '<div class="mfield"><span>状态</span>' +
        '<button type="button" class="btn sm' + (nt.on ? ' primary' : '') +
          '" data-act="money-notify-toggle">' + (nt.on ? '已开启' : '已关闭') + '</button>' +
        '<span class="mfield-sub">' + (nt.on ? '到点推企业微信' : '不会推送任何消息') + '</span>' +
      '</div>' +
      '<div class="mfield" style="margin-top:10px"><span>提前提醒</span>' +
        '<span class="stab">' + [3, 1, 0].map(function (d) {
          return '<button type="button" class="' + (before.indexOf(d) >= 0 ? 'on' : '') +
            '" data-act="money-notify-day" data-day="' + d + '">' +
            (d === 0 ? '当天' : '提前 ' + d + ' 天') + '</button>';
        }).join('') + '</span>' +
      '</div>' +
      '<div class="mfield" style="margin-top:10px"><span>推送时刻</span>' +
        '<input id="money-notify-time" type="time" value="' + esc(nt.time || '09:00') + '">' +
        '<button type="button" class="btn sm" data-act="money-notify-save">保存</button>' +
      '</div>' +
      '<p class="hint">还款日只会标在日历上，<b>不会变成待办</b>，所以不参与任何完成率计算。' +
      (nt.on ? '<br>推送走「配置 → 企业微信推送」里那个机器人，没配过先去配。' : '') +
      (moneyLive().length ? '' : '<br>目前还没有未还清的债，开了也不会响。') + '</p></div>';

    /* 不再有「清债备份」面板：清债数据本来就在整份 state 里，
       设置页的「导出备份 JSON」已经把它一起带上了。
       两套导出只会让人以为要分别备份两次。 */
    return ratePanel + loanPanel + riskPanel + notifyPanel;
  }

  /* index.html:12717–12833 */
  function moneyIntroModal() {
    const tr = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
    openModal(
      '<div class="modal-card algo-card">' +
        '<h3>清债是怎么算的</h3>' +
        '<p class="algo-lead">清债是从开源项目「还清日」搬进来重写的一页。' +
          '它只回答四件事：<b>欠了多少、哪天能还完、每个月的钱怎么分、先还哪笔最省</b>。' +
          '不做记账癖，数据跟着账号走。</p>' +

        '<h4 class="algo-h">一、六个子页各干什么</h4>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>子页</th><th>内容</th></tr>' +
          tr('<b>总览</b>', '还清日大字、总体进度、剩余欠款曲线、按清账顺序排的债') +
          tr('<b>债务</b>', '记债：名称（欠谁的）/ 类型 / 余额 / 年化 / 最低月还 / 还款日。' +
            '还款日可以留空，留空就不进日历也不提醒。可改可删，' +
             '余额改成 0 就自动进「已还清」') +
          tr('<b>预算</b>', '收入明细、分类预算（固定 / 日常）、今天还能花、开销流水（可翻月）') +
          tr('<b>计划</b>', '加速钱、三种策略切换、三办法对比、逐月还款表、一次性多还') +
          tr('<b>记录</b>', '记一笔还款（余额自动减）、历史、撤销') +
          tr('<b>工具</b>', '利率换算、真实年化、风险体检、还款提醒') +
        '</table>' +

        '<h4 class="algo-h">二、还清日是怎么算出来的</h4>' +
        '<p class="algo-p">从「起始月」开始，一个月一个月往后推，每个月做三件事：</p>' +
        '<p class="algo-p"><b>① 先计息</b>：每笔余额 × 年化 ÷ 12，四舍五入到分。' +
          '没有利息的债（亲友借款）这里就是 0。</p>' +
        '<p class="algo-p"><b>② 各还最低</b>：每笔还 <code>min(最低还款, 当前余额)</code>，' +
          '不会还成负数。</p>' +
        '<p class="algo-p"><b>③ 剩下的钱全砸第一笔</b>：按策略顺序，' +
          '把「本月总额 − 已还最低」剩下的部分一次性砸向排最前面的那笔。' +
          '砸清后<b>它原来的月供份额留在池子里</b>，继续砸下一笔。</p>' +
        '<p class="algo-formula">余额全部归零的那个月 = 还清日</p>' +
        '<p class="algo-p">最多算 360 个月（30 年）。算不完就写「30 年也还不完」，' +
          '这时候要么加加速钱，要么先处理高息那笔。</p>' +

        '<h4 class="algo-h">三、三种策略的差别只在「顺序」</h4>' +
        '<table class="sum-table algo-table">' +
          '<tr><th>策略</th><th>排序</th><th>适合</th></tr>' +
          tr('<b>雪球法</b>', '余额从小到大', '想早点看到「清掉一笔」，靠成就感撑下去') +
          tr('<b>雪崩法</b>', '年化从高到低', '只想少付利息，不在乎先后顺序') +
          tr('<b>自定义</b>', '你自己 ↑↓ 排', '有笔人情债想先还清') +
        '</table>' +
        '<p class="algo-p">三种策略<b>分钱的逻辑完全一样</b>，只有排序不同。' +
          '计划页那张对比表，就是把三种排序各跑一遍的结果放在一起。</p>' +

        '<h4 class="algo-h">四、月供为什么一开始就固定</h4>' +
        '<p class="algo-p">这是最容易看错的一处。<b>每月还款总额 = 各笔最低之和 + 加速钱</b>，' +
          '在计划开始时算一次就固定下来。</p>' +
        '<p class="algo-p">某笔清掉后它不再吃钱，那份钱自动滚给下一笔——' +
          '这才是「还完一笔，压力立刻转过去」的真实情况。</p>' +
        '<p class="algo-p">如果每月重新算一遍「各笔最低之和」，清掉一笔预算就少一块，' +
          '永远滚不起来，还清日会被算得比实际长很多。</p>' +

        '<h4 class="algo-h">五、「今天还能花」怎么来的</h4>' +
        '<p class="algo-formula">(日常预算合计 − 本月已花) ÷ 本月剩余天数</p>' +
        '<p class="algo-p"><b>只摊「日常」类</b>。房租水电属于固定开支，' +
          '摊进按天的钱里会让「今天能花」直接变成负数，那就失去意义了。' +
          '固定开支只参与「钱怎么分」那条堆叠条。</p>' +

        '<h4 class="algo-h">六、真实年化（工具页）</h4>' +
        '<p class="algo-p">填「到手多少、每月还多少、还几期」，用二分法反解 IRR：' +
          '找出让未来每期还款的现值正好等于到手金额的那个月利率，再乘 12。</p>' +
        '<p class="algo-p">例：到手 10000、每月还 1000、还 12 期 → <b>35.1%</b>。' +
          '不是「利息 2000 ÷ 本金 10000 = 20%」——本金在逐月变少，' +
          '利息是按还没还的部分算的，按总额算会把贵的东西算便宜一半。</p>' +

        '<h4 class="algo-h">七、提醒和日历</h4>' +
        '<p class="algo-p">还款日会标在日历上：月视图格子里一个「还款」小标签，' +
          '周视图在全天行放一条 <b>💳 债名</b>。<b>但不会生成待办</b>——' +
          '所以它不进任何完成率。</p>' +
        '<p class="algo-p">提醒<b>默认关</b>，在「工具 → 还款提醒」里自己开。' +
          '可设提前 3 天 / 1 天 / 当天，时刻也能改。' +
          '例：还款日 15 号、提前 3 天 → 12 号早上 9 点推一条企微。</p>' +
        '<p class="algo-p">还款日按「每月几号」重复，<b>小月按月末</b>：' +
          '31 号在 2 月就是 28/29 号。页面日历、企微提醒、日历订阅三处用同一口径。</p>' +
        '<p class="algo-p">亲友借款这种没约好日子的，还款日<b>留空或填 0</b>：' +
          '不进日历、不推提醒，只算欠款和还清计划。</p>' +

        '<h4 class="algo-h">八、不参与考核</h4>' +
        '<p class="algo-p">清债的数据全部放在独立的 <code>state.money</code> 里，' +
          '不写习惯、不写打卡、不写待办。所以完成率、连续达标、日历热力' +
          '<b>全都看不见它</b>——欠债不该让「今天做得怎么样」变难看。</p>' +

        '<h4 class="algo-h">九、建议这么用</h4>' +
        '<p class="algo-p"><b>1.</b> 先去「债务」把每笔填清楚。余额填<b>现在还剩多少</b>，' +
          '不是当初借多少；初始额自动等于余额。</p>' +
        '<p class="algo-p"><b>2.</b> 看「总览」的还清日。先接受那个日期，别急着调数字——' +
          '它反映的是现状，不是判决。</p>' +
        '<p class="algo-p"><b>3.</b> 去「计划」把加速钱往上试，看还清日提前几个月。' +
          '找到「咬咬牙能坚持」的那个数，而不是「理论上最快」的那个数。</p>' +
        '<p class="algo-p"><b>4.</b> 对比三种策略。省利息最多不等于你能坚持最久，' +
          '选那个让你有进度感的。</p>' +
        '<p class="algo-p"><b>5.</b> 每还完一笔就来「记录」记一下，余额自动减。' +
          '记错了能撤销。</p>' +
        '<p class="algo-p"><b>6.</b> 如果想知道「今天还能花多少」，就去「预算」把收入和' +
          '日常类预算填上，整页就活了。</p>' +

        '<div class="algo-foot">钱的问题说到底是现金流问题。' +
          '这个页不做道德评价——它只把「照现在这样还要多久」摊开给你看，' +
          '剩下的决定权在你。</div>' +

        '<div class="algo-src">' +
          '<b>来源</b>' +
          '<p>移植自开源项目「还清日」（MIT 许可），原作者 cyberdaddyleo。</p>' +
          '<p>文档：<a href="https://acnik117j8hl.feishu.cn/wiki/XFEFw7o8siqHbnkIBJicNq08nQd" ' +
            'target="_blank" rel="noopener noreferrer">acnik117j8hl.feishu.cn/wiki/XFEFw7o8siqHbnkIBJicNq08nQd</a></p>' +
          '<p>代码：<a href="https://github.com/cyberdaddyleo/huanqingri" ' +
            'target="_blank" rel="noopener noreferrer">github.com/cyberdaddyleo/huanqingri</a></p>' +
          '<p>原版是纯本地存储的单文件应用。搬进本站后页面结构、样式、数据模型都重写过，' +
            '数据跟着账号同步到云端；<b>计算口径保持一致</b>，差别只在提醒和日历这块是新加的。</p>' +
        '</div>' +

        '<div class="modal-actions"><span class="spacer"></span>' +
          '<button type="button" class="btn primary" data-act="close-modal">知道了</button></div>' +
      '</div>'
    );
  }

  /* index.html:12835–12858 */
  function viewMoney() {
    const ready = MONEY_TABS.filter(function (t) { return !t.v; });
    const cur = subTabOf('money', ready);
    const body = cur === 'debts' ? moneyDebtsView()
      : (cur === 'plan' ? moneyPlanView()
        : (cur === 'log' ? moneyLogView()
          : (cur === 'budget' ? moneyBudgetView()
            : (cur === 'tools' ? moneyToolsView() : moneyOverviewView()))));
    /* 需求五 c（v113 调整）：预算 / 计划 / 记录 / 工具四个子页常驻同一组四个按钮，
       三个动作统一 primary 色，只有「清债介绍」保持次级样式；
       总览和债务两页仍是「介绍 + 记一笔债」—— 那两页要留住加债的入口。 */
    const acts = ['budget', 'plan', 'log', 'tools'].indexOf(cur) >= 0
      ? '<button class="btn" data-act="money-intro">清债介绍</button>' +
        '<button class="btn new" data-act="money-income-new">添加收入</button>' +
        '<button class="btn new" data-act="money-cat-new">添加分类预算</button>' +
        '<button class="btn primary" data-act="money-spend-new">记一笔开销</button>'
      : '<button class="btn" data-act="money-intro">清债介绍</button>' +
        '<button class="btn new" data-act="money-debt-new">记一笔债</button>';
    return '<div class="page-head"><div><h2>清债</h2><p>' + moneySubtitle() + '</p></div>' +
        '<div class="head-actions">' + acts + '</div>' +
      '</div>' +
      '<div class="subbar">' + subTabsHtml('money', ready, cur) + '</div>' +
      body;
  }

  /* index.html:12860–12916 */
  function moneyDebtModal(d) {
    const isNew = !d;
    const v = d || { name: '', type: 'card', balance: '', apr: 18, min: '', due: '', note: '' };
    const debtDue = Number(v.due) > 0 ? Math.round(Number(v.due)) : 0;
    const debtChan = (v.notifyPlan && Array.isArray(v.notifyPlan.channels)) ? v.notifyPlan.channels : [];
    openModal('<form class="modal-card" id="money-form" data-id="' + esc(v.id || '') + '">' +
      '<h3>' + (isNew ? '记一笔债' : '编辑债务') + '</h3>' +
      '<div class="form-grid debt-2a">' +
        gtitleHtml('基础', '') +
        '<div class="grid g4">' +
          '<label class="field"><span>名称（欠谁的）</span>' +
            '<input name="name" maxlength="24" value="' + esc(v.name || '') + '" placeholder="例如：信用卡A"></label>' +
          '<label class="field"><span>类型</span><select name="type">' +
            MONEY_TYPES.map(function (t) {
              return '<option value="' + t.key + '"' + (t.key === v.type ? ' selected' : '') + '>' + t.label + '</option>';
            }).join('') + '</select></label>' +
          '<label class="field"><span>剩余欠款（元）</span>' +
            '<input name="balance" type="number" min="0" step="0.01" value="' + (Number(v.balance) || '') + '" placeholder="38000"></label>' +
          '<label class="field"><span>年化利率（%），没有利息填 0</span>' +
            '<input name="apr" type="number" min="0" max="200" step="0.01" value="' + (Number(v.apr) || 0) + '"></label>' +
        '</div>' +
        '<div class="grid g3">' +
          '<label class="field"><span>最低月还款（元）</span>' +
            '<input name="min" type="number" min="0" step="0.01" value="' + (Number(v.min) || '') + '" placeholder="1900"></label>' +
          '<label class="field"><span>每月还款日（填 0 或不填则没有具体还款日期）</span>' +
            '<input name="due" type="number" min="0" max="31" step="1" value="' + (debtDue || '') + '" placeholder="例如 5"></label>' +
          '<label class="field"><span>备注（可选）</span>' +
            '<input name="note" maxlength="60" value="' + esc(v.note || '') + '"></label>' +
        '</div>' +
      '<div class="sep"></div>' +
      gtitleHtml('提醒', '填了还款日才能开启') +
      '<details class="debt-fold">' +
        '<summary>🔔 提醒 <span class="muted-sm">总开关 · 渠道 · 通知备注（默认收起，点开编辑）</span></summary>' +
        '<div class="switch-row"><div><b>开启提醒</b><small data-due-sw-hint>每月还款日当天定点推送</small></div>' +
          '<div class="sw' + (debtDue > 0 && v.notify !== false ? ' on' : '') + (debtDue > 0 ? '' : ' locked') + '" data-role="debt-notify-switch" role="switch" aria-checked="' + (debtDue > 0 && v.notify !== false) + '" tabindex="0"></div></div>' +
        '<div class="cols2">' +
          '<div class="field"><span>通知渠道</span>' +
            '<div class="chan-row" id="notifyExtra">' +
              [['wecom', '企业微信'], ['mail', '邮件'], ['browser', '浏览器'],
               ['dingtalk', '钉钉'], ['feishu', '飞书'], ['scmax', 'Server酱']].map(function (c) {
                return '<label><input type="checkbox" data-channel="' + c[0] + '"' +
                  (debtChan.length ? (debtChan.indexOf(c[0]) >= 0 ? ' checked' : '')
                                    : (c[0] === 'wecom' || c[0] === 'browser' ? ' checked' : '')) + '> ' + c[1] + '</label>';
              }).join('') +
            '</div>' +
            '<div class="hint">三层都开才会发：债务级开关 → 清债页全局还款提醒设置 → 路由 debt 板块</div>' +
          '</div>' +
          '<div class="field"><span>通知备注</span><input name="notifyNote" maxlength="60" value="' + esc(v.notifyNote || '') + '" placeholder="例如：先还最低再考虑多还"></div>' +
        '</div>' +
        '<p class="hint" style="margin:10px 0 0">每月还款日当天按清债页全局「通知时间」推送（默认 09:00），带剩余欠款与最低月还款金额；还款日填 0 或不填则无法定点推送，开关保持关闭。</p>' +
      '</details>' +
      '<p class="hint">「剩余欠款」填现在的账单余额；「最低月还款」填账单上的最低还款额。' +
        '利息按 余额 × 年化 ÷ 12 估算，跟银行实际账单会有几分钱误差，以账单为准。</p>' +
      '<div class="modal-actions"><span class="spacer"></span>' +
        '<button type="button" class="btn ghost" data-act="close-modal">取消</button>' +
        '<button type="submit" class="btn primary">保存</button></div>' +
    '</form>');
  }

  /* index.html:12918–12973 */
  function saveMoneyDebt(form) {
    const get = function (n) {
      const el = form.querySelector('[name="' + n + '"]');
      return el ? el.value.trim() : '';
    };
    const name = get('name');
    const balance = moneyNum(get('balance'));
    if (!name) { notify('warn', '给它起个名字'); return; }
    if (!(balance > 0) && !form.dataset.id) { notify('warn', '剩余欠款要大于 0'); return; }
    const rec = {
      name: name.slice(0, 24),
      type: get('type') || 'card',
      balance: balance,
      apr: Math.min(200, Math.max(0, Number(get('apr')) || 0)),
      min: Math.max(0, Number(get('min')) || 0),
      /* 0 / 空 = 没有具体还款日 */
      due: (function (v) {
        const n = Math.round(Number(v));
        return isFinite(n) && n >= 1 && n <= 31 ? n : 0;
      })(get('due')),
      note: get('note').slice(0, 60),
      notify: (function () {
        const due = get('due');
        const hasDue = Math.round(Number(due)) >= 1 && Math.round(Number(due)) <= 31;
        const sw = form.querySelector('[data-role="debt-notify-switch"]');
        if (!hasDue) return false;   /* 没有还款日强制关闭 */
        return sw ? sw.classList.contains('on') : true;
      })(),
      /* v261：空勾也写进去——空数组 = 「此条一个渠道都不走」（陛下定） */
      notifyPlan: (function () {
        const cs = [...form.querySelectorAll('[data-channel]')].filter(c => c.checked).map(c => c.dataset.channel);
        return { channels: cs };
      })(),
      notifyNote: get('notifyNote').slice(0, 60),
      u: Date.now()
    };
    const m = normalizeMoney(money());
    const id = form.dataset.id || '';
    if (id) {
      const p = m.debts.filter(function (x) { return x.id === id; })[0];
      if (!p) { closeModal(); return; }
      /* 余额改动后初始额不动——进度条要的是「一共欠过多少」 */
      Object.assign(p, rec);
    } else {
      rec.id = uid();
      rec.start = balance;
      rec.clearedAt = '';
      m.debts.push(rec);
    }
    LB.state.money = m;
    LB.state.moneyAt = Date.now();
    save();
    render();
    closeModal();
    notify('ok', id ? '债务已更新' : '债务已记下');
  }

  /* index.html:11979–11979 */
  const MONEY_TABLE_PREVIEW = 6;

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.money = {
    init: init,
    moneySubtitle: moneySubtitle,
    moneyCurveSvg: moneyCurveSvg,
    moneyOverviewView: moneyOverviewView,
    moneyDebtsView: moneyDebtsView,
    moneyDebtsSummaryHtml: moneyDebtsSummaryHtml,
    moneyPlanView: moneyPlanView,
    moneyCustomOrderHtml: moneyCustomOrderHtml,
    moneyCompareHtml: moneyCompareHtml,
    moneyTableHtml: moneyTableHtml,
    moneySpendMonth: moneySpendMonth,
    moneyCats: moneyCats,
    moneySum: moneySum,
    moneyBudgetSplit: moneyBudgetSplit,
    moneyDailySpentThisMonth: moneyDailySpentThisMonth,
    moneyDailyLeft: moneyDailyLeft,
    moneyBudgetView: moneyBudgetView,
    moneyIncomeModal: moneyIncomeModal,
    saveMoneyIncome: saveMoneyIncome,
    moneyCatModal: moneyCatModal,
    saveMoneyCat: saveMoneyCat,
    moneySpendModal: moneySpendModal,
    saveMoneySpend: saveMoneySpend,
    moneyLogView: moneyLogView,
    moneySnowModal: moneySnowModal,
    saveMoneySnow: saveMoneySnow,
    moneyLogModal: moneyLogModal,
    saveMoneyLog: saveMoneyLog,
    moneyAprOf: moneyAprOf,
    moneyRiskRows: moneyRiskRows,
    moneyToolsView: moneyToolsView,
    moneyIntroModal: moneyIntroModal,
    viewMoney: viewMoney,
    moneyDebtModal: moneyDebtModal,
    saveMoneyDebt: saveMoneyDebt,
  };
})(window);
