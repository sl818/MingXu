/* 明序 · L4 业务域：今日页卡片布局编辑（阶段 4 批 E2）
   ------------------------------------------------------------
   仅承载：
     1) 编辑面板 / 工具条 HTML（纯字符串，不碰 DOM 事件）
     2) todayLayout 的纯函数变换（排序 / 隐藏 / 版式 / 列宽 / 恢复默认）
   约定：
     - todayLayout = { hidden: [], order: [], size: {}, span: {} }，四键固定；
     - order 只管 TODAY_CARDS 的卡片顺序，与常驻习惯卡 cardOrder 完全无关；
     - span 只对 region:'main' 生效；rail 忽略（面板上对应按钮禁用）；
     - 所有写 state / bump todayLayoutAt / save() / render() 仍由宿主 ACTIONS 执行，
       本模块不直接读写 state，也不自己保存。
   依赖：LB.tools.esc（tools.js 已加载）。
   ------------------------------------------------------------ */
(function (w) {
  'use strict';

  const { esc } = w.LB.tools;

  let hostRender = function () {};
  let hostNotify = function () {};

  function init(host) {
    if (host && typeof host.render === 'function') hostRender = host.render;
    if (host && typeof host.notify === 'function') hostNotify = host.notify;
  }

  function cloneLayout(layout) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    const out = { hidden: [], order: [], size: {}, span: {} };
    if (Array.isArray(l.hidden)) l.hidden.forEach(function (id) {
      if (typeof id === 'string' && id && out.hidden.indexOf(id) < 0) out.hidden.push(id);
    });
    if (Array.isArray(l.order)) l.order.forEach(function (id) {
      if (typeof id === 'string' && id && out.order.indexOf(id) < 0) out.order.push(id);
    });
    if (l.size && typeof l.size === 'object' && !Array.isArray(l.size)) {
      Object.keys(l.size).forEach(function (id) {
        if (id && (l.size[id] === 'compact' || l.size[id] === 'wide')) out.size[id] = l.size[id];
      });
    }
    if (l.span && typeof l.span === 'object' && !Array.isArray(l.span)) {
      Object.keys(l.span).forEach(function (id) {
        const v = l.span[id];
        if (id && (v === 1 || v === 2 || v === 4)) out.span[id] = v;
      });
    }
    return out;
  }

  function cardById(cards, id) {
    for (let i = 0; i < cards.length; i++) {
      if (cards[i] && cards[i].id === id && cards[i].kind === 'card') return cards[i];
    }
    return null;
  }

  /* 某 region 内可编辑卡（kind:'card'）的当前顺序：
     按 order.indexOf(id) 稳定排序；未出现在 order 的卡按注册表原顺序追加到尾部。
     未知 id 忽略；hidden 不影响本函数（面板里已隐藏卡仍占一行、仍可排序）。 */
  function orderedIds(cards, layout, region) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    const order = Array.isArray(l.order) ? l.order : [];
    const list = [];
    cards.forEach(function (c, i) {
      if (!c || c.region !== region || c.kind !== 'card') return;
      list.push({ id: c.id, i: i, o: order.indexOf(c.id) });
    });
    list.sort(function (a, b) {
      if (a.o >= 0 && b.o >= 0) return a.o - b.o;
      if (a.o >= 0) return -1;
      if (b.o >= 0) return 1;
      return a.i - b.i;
    });
    return list.map(function (x) { return x.id; });
  }

  function hasCustomLayout(layout) {
    const l = (layout && typeof layout === 'object') ? layout : {};
    return !!((l.size && typeof l.size === 'object' && Object.keys(l.size).length > 0) ||
              (l.span && typeof l.span === 'object' && Object.keys(l.span).length > 0));
  }

  /* 同一 region 内移动一格；越界/非 card/无变化返回 null（调用方不写、不 bump）。
     写入的是「全部可编辑卡」的完整顺序（main 在前 rail 在后），
     符合 todayLayout 整份覆盖的合并口径，不存「相对移动」。 */
  function moveCard(layout, cards, id, dir) {
    const meta = cardById(cards, id);
    const d = Number(dir) || 0;
    if (!meta || !d) return null;
    const cur = cloneLayout(layout);
    const mainIds = orderedIds(cards, cur, 'main');
    const railIds = orderedIds(cards, cur, 'rail');
    const ids = meta.region === 'main' ? mainIds : railIds;
    const i = ids.indexOf(id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= ids.length) return null;
    const tmp = ids[i];
    ids[i] = ids[j];
    ids[j] = tmp;
    cur.order = mainIds.concat(railIds);
    return cur;
  }

  function setHidden(layout, cards, id, hidden) {
    const meta = cardById(cards, id);
    if (!meta) return null;
    const cur = cloneLayout(layout);
    const at = cur.hidden.indexOf(id);
    if (hidden) {
      if (at < 0) cur.hidden.push(id);
    } else if (at >= 0) {
      cur.hidden.splice(at, 1);
    }
    return cur;
  }

  function setSize(layout, cards, id, size) {
    const meta = cardById(cards, id);
    if (!meta) return null;
    const v = size === 'compact' || size === 'wide' ? size : '';
    const cur = cloneLayout(layout);
    if (!v) delete cur.size[id];
    else cur.size[id] = v;
    return cur;
  }

  function setSpan(layout, cards, id, span) {
    const meta = cardById(cards, id);
    if (!meta || meta.region !== 'main') return null;
    const n = Number(span);
    const v = (span === 1 || span === 2 || span === 4) || (n === 1 || n === 2 || n === 4) ? n : '';
    const cur = cloneLayout(layout);
    if (!v) delete cur.span[id];
    else cur.span[id] = v;
    return cur;
  }

  function resetLayout() {
    return { hidden: [], order: [], size: {}, span: {} };
  }

  function segBtn(act, dataAttr, value, text, current, ar1a, extra) {
    const on = current === value;
    return '<button type="button" class="tl-seg-btn' + (on ? ' is-on' : '') + '"' +
      ' data-act="' + act + '" data-id="' + esc(ar1a) + '" ' + dataAttr + '="' + esc(value) + '"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
      (extra || '') + '>' + esc(text) + '</button>';
  }

  /* 顶部工具条 + 编辑面板（仅 editing 时输出面板）。 */
  function layoutBarHtml(opts) {
    const o = opts || {};
    const editing = !!o.editing;
    const cards = Array.isArray(o.cards) ? o.cards : [];
    const layout = cloneLayout(o.layout);
    if (!editing) {
      return '<div class="today-layout-bar">' +
        '<button type="button" class="btn sm tl-edit-btn" data-act="today-edit"' +
          ' aria-label="编辑今日页卡片布局" title="编辑布局">编辑布局</button>' +
      '</div>';
    }
    const hidden = layout.hidden;
    const size = layout.size;
    const span = layout.span;
    const rows = [];
    let total = 0;
    ['main', 'rail'].forEach(function (region) {
      const ids = orderedIds(cards, layout, region);
      ids.forEach(function (id, idx) {
        const meta = cardById(cards, id) || { id: id, label: id, region: region };
        total++;
        const label = meta.label || id;
        const isHidden = hidden.indexOf(id) >= 0;
        const curSize = size[id] || '';
        const curSpan = region === 'main' && (span[id] === 1 || span[id] === 2 || span[id] === 4)
          ? String(span[id]) : '';
        const disUp = idx <= 0;
        const disDown = idx >= ids.length - 1;
        const spanDis = region !== 'main';
        const spanExtra = spanDis ? ' disabled title="右栏卡片不支持列宽"' : '';
        rows.push(
          '<div class="tl-row' + (isHidden ? ' is-hidden' : '') + '" data-tl-row="' + esc(id) +
            '" data-region="' + region + '">' +
            '<span class="tl-name">' + esc(label) + '</span>' +
            (isHidden ? '<span class="tl-badge">已隐藏</span>' : '') +
            '<span class="tl-ctl">' +
              '<button type="button" class="tl-btn" data-act="today-move" data-id="' + esc(id) +
                '" data-dir="-1" aria-label="上移 ' + esc(label) + '" title="上移"' +
                (disUp ? ' disabled' : '') + '>↑</button>' +
              '<button type="button" class="tl-btn" data-act="today-move" data-id="' + esc(id) +
                '" data-dir="1" aria-label="下移 ' + esc(label) + '" title="下移"' +
                (disDown ? ' disabled' : '') + '>↓</button>' +
              '<button type="button" class="tl-btn" data-act="today-' + (isHidden ? 'show' : 'hide') +
                '" data-id="' + esc(id) + '" aria-label="' + (isHidden ? '显示 ' : '隐藏 ') + esc(label) +
                '" title="' + (isHidden ? '显示' : '隐藏') + '">' + (isHidden ? '显示' : '隐藏') + '</button>' +
              '<span class="tl-group" role="group" aria-label="版式 ' + esc(label) + '">' +
                '<span class="tl-group-label">版式</span>' +
                segBtn('today-size', 'data-size', '', '默认', curSize, id, '') +
                segBtn('today-size', 'data-size', 'compact', '紧凑', curSize, id, '') +
                segBtn('today-size', 'data-size', 'wide', '宽', curSize, id, '') +
              '</span>' +
              '<span class="tl-group" role="group" aria-label="列宽 ' + esc(label) + '">' +
                '<span class="tl-group-label">列宽</span>' +
                segBtn('today-span', 'data-span', '', '默认', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '1', '1 列', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '2', '2 列', curSpan, id, spanExtra) +
                segBtn('today-span', 'data-span', '4', '4 列', curSpan, id, spanExtra) +
              '</span>' +
            '</span>' +
          '</div>'
        );
      });
    });
    return '<div class="today-layout-bar is-editing">' +
        '<span class="tl-hint">编辑布局：点 ↑ ↓ 调整顺序，可隐藏卡片或调整版式</span>' +
        '<span class="tl-bar-acts">' +
          '<button type="button" class="btn sm" data-act="today-reset"' +
            ' aria-label="恢复默认布局" title="恢复默认布局">恢复默认</button>' +
          '<button type="button" class="btn primary sm" data-act="today-edit"' +
            ' aria-label="完成编辑" title="完成编辑">完成</button>' +
        '</span>' +
      '</div>' +
      '<div class="tl-panel" role="region" aria-label="编辑今日页卡片">' +
        '<p class="tl-panel-head">共 ' + total + ' 张卡片（按当前顺序；已隐藏的卡片仍在列表里可恢复）</p>' +
        rows.join('') +
      '</div>';
  }

  w.LB.ui = w.LB.ui || {};
  w.LB.ui.today = {
    init: init,
    cloneLayout: cloneLayout,
    orderedIds: orderedIds,
    hasCustomLayout: hasCustomLayout,
    moveCard: moveCard,
    setHidden: setHidden,
    setSize: setSize,
    setSpan: setSpan,
    resetLayout: resetLayout,
    layoutBarHtml: layoutBarHtml
  };
})(window);
