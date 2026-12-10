/* 明序 · L0 基础工具与常量
   阶段 3 批 1（v320）自 index.html 124–146 整块搬出，逐字节未改。
   依赖：无。必须在一切 JS 之前加载；index.html 用解构取回同名绑定。 */
(function (w) {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const pad2 = n => String(n).padStart(2, '0');
  const fmt = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const parseD = s => {
    const p = String(s).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  };
  const addDays = (d, n) => {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + n);
    return x;
  };
  const todayStr = () => fmt(new Date());
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* v200：478 每天最多 5 组（陛下定的上限，一刀切）。
     放在工具常量区，是因为 ensureBreathingHabit（迁移路径，靠前）也要用它；
     所有跟「每天几组」有关的上下限都走这个常量，别再散落魔法数。 */
  const BREATHE_MAX_GROUPS = 5;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);

  w.LB = w.LB || {};
  w.LB.tools = {
    $: $, $$: $$, pad2: pad2, fmt: fmt, parseD: parseD, addDays: addDays,
    todayStr: todayStr, clamp: clamp, BREATHE_MAX_GROUPS: BREATHE_MAX_GROUPS,
    esc: esc, uid: uid
  };
})(window);
