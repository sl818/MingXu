/* 明序 · L4 试点：随笔正文的轻量 Markdown 渲染 + 工具条
   阶段 3 批 1（v320）自 index.html 逐函数搬出，函数体逐字节未改；起止行见 docs/CHANGE-MAP.md。
   依赖：只依赖 L0（esc）。本块对 state / view 的裸写为 0，故不注入 getter/setter。 */
(function (w) {
  'use strict';
  /* esc 必须在加载时就取到：拿不到会立刻抛 TypeError，这是有意的快速失败。
     不许兜成 undefined —— 否则 esc() 会在运行期静默产出错误 HTML。 */
  const esc = w.LB.tools.esc;

  const MD_CODE_MARK = '\u0001mdc';

  const MD_ESC_MARK = '\u0001mde';

  function mdSafeUrl(u) {
    const s = String(u == null ? '' : u).trim().replace(/&amp;/g, '&');
    if (!/^(https?:\/\/|mailto:)/i.test(s)) return '';
    return s;
  }

  function mdInline(text) {
    const codes = [], escs = [];
    let s = String(text == null ? '' : text);
    s = s.replace(/\\([\\`*_{}\[\]()#+\-.!|~>])/g, function (_, c) {
      escs.push(c);
      return MD_ESC_MARK + (escs.length - 1) + '\u0003';
    });
    s = s.replace(/`([^`\n]+)`/g, function (_, c) {
      codes.push(c);
      return MD_CODE_MARK + (codes.length - 1) + '\u0002';
    });
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^\w*])\*([^*\n]+)\*(?![\w*])/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]\n]*)\]\(([^)\s]+)\)/g, function (_, t, u) {
      const url = mdSafeUrl(u);
      if (!url) return t;
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>';
    });
    s = s.replace(new RegExp(MD_CODE_MARK + '(\\d+)\\u0002', 'g'), function (_, i) {
      return '<code>' + codes[Number(i)] + '</code>';
    });
    s = s.replace(new RegExp(MD_ESC_MARK + '(\\d+)\\u0003', 'g'), function (_, i) {
      return escs[Number(i)];
    });
    return s;
  }

  function mdCells(line) {
    let t = line.trim();
    if (t.indexOf('|') === 0) t = t.slice(1);
    if (t.length && t.lastIndexOf('|') === t.length - 1) t = t.slice(0, -1);
    return t.split('|').map(x => x.trim());
  }

  function mdTableSep(line) {
    return /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(line);
  }

  function mdList(rows) {
    const groups = [];
    let cur = null;
    rows.forEach(function (r) {
      if (!cur || r.ordered !== cur.ordered) {
        cur = { ordered: r.ordered, items: [] };
        groups.push(cur);
        cur.items.push(r);
        return;
      }
      if (r.level > 0 && cur.items.length) {
        const parent = cur.items[cur.items.length - 1];
        if (!parent.children) parent.children = { ordered: r.ordered, items: [] };
        parent.children.items.push(r);
        return;
      }
      cur.items.push(r);
    });
    return groups.map(function (g) {
      const tag = g.ordered ? 'ol' : 'ul';
      return '<' + tag + '>' + g.items.map(function (it) {
        let inner = it.html;
        if (it.task !== null && it.task !== undefined) {
          inner = '<span class="md-task' + (it.task ? ' done' : '') + '"><span class="md-box"></span>' + inner + '</span>';
        }
        if (it.children) {
          const ctag = it.children.ordered ? 'ol' : 'ul';
          inner += '<' + ctag + '>' + it.children.items.map(c => '<li>' + c.html + '</li>').join('') + '</' + ctag + '>';
        }
        return '<li>' + inner + '</li>';
      }).join('') + '</' + tag + '>';
    }).join('');
  }

  function mdRender(src) {
    const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
    let html = '';
    let para = [], quote = [], rows = [];
    let inFence = false, fenceLang = '', fenceBuf = [];

    const flushPara = () => { if (para.length) { html += '<p>' + para.join('<br>') + '</p>'; para = []; } };
    const flushList = () => { if (rows.length) { html += mdList(rows); rows = []; } };
    const flushQuote = () => { if (quote.length) { html += '<blockquote>' + quote.join('<br>') + '</blockquote>'; quote = []; } };
    const flushAll = () => { flushPara(); flushList(); flushQuote(); };

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], t = raw.trim();

      /* 围栏代码块：``` 开始到下一个 ```，内容整段转义、不做任何行内解析 */
      if (t.indexOf('```') === 0) {
        if (!inFence) {
          flushAll();
          inFence = true;
          fenceLang = t.slice(3).trim();
          fenceBuf = [];
        } else {
          html += '<pre class="md-pre"' + (fenceLang ? ' data-lang="' + esc(fenceLang) + '"' : '') +
            '><code>' + esc(fenceBuf.join('\n')) + '</code></pre>';
          inFence = false;
          fenceLang = '';
          fenceBuf = [];
        }
        continue;
      }
      if (inFence) { fenceBuf.push(raw); continue; }

      if (!t) { flushAll(); continue; }

      /* 水平线：--- / *** / ___（至少三个） */
      if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(t)) {
        flushAll();
        html += '<hr class="md-hr">';
        continue;
      }

      /* 标题 */
      const h = /^(#{1,4})\s+(.*)$/.exec(t);
      if (h) {
        flushAll();
        const lv = h[1].length;
        html += '<h' + lv + '>' + mdInline(esc(h[2])) + '</h' + lv + '>';
        continue;
      }

      /* 表格：当前行含竖线且下一行是 |---|---| 分隔行 */
      if (t.indexOf('|') >= 0 && i + 1 < lines.length && mdTableSep(lines[i + 1])) {
        flushAll();
        const head = mdCells(t), body = [];
        i += 2;
        while (i < lines.length && lines[i].indexOf('|') >= 0 && lines[i].trim()) {
          body.push(mdCells(lines[i]));
          i++;
        }
        i--;
        html += '<table class="md-table"><thead><tr>' +
          head.map(c => '<th>' + mdInline(esc(c)) + '</th>').join('') + '</tr></thead><tbody>' +
          body.map(r => '<tr>' + head.map((_, k) =>
            '<td>' + mdInline(esc(r[k] == null ? '' : r[k])) + '</td>').join('') + '</tr>').join('') +
          '</tbody></table>';
        continue;
      }

      /* 列表：无序 - * +、有序 1. 1)、任务项 - [ ] / - [x]、缩进算子列表 */
      const li = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(raw);
      if (li) {
        flushPara(); flushQuote();
        let text = li[3], task = null;
        const tk = /^\[( |x|X)\]\s+(.*)$/.exec(text);
        if (tk) { task = tk[1].toLowerCase() === 'x'; text = tk[2]; }
        rows.push({
          level: li[1].replace(/\t/g, '    ').length >= 2 ? 1 : 0,
          ordered: /\d/.test(li[2]),
          html: mdInline(esc(text)),
          task: task
        });
        continue;
      }

      /* 引用：> 开头；空引用行算段内换行 */
      const q = /^>\s?(.*)$/.exec(t);
      if (q) {
        flushPara(); flushList();
        quote.push(q[1] ? mdInline(esc(q[1])) : '');
        continue;
      }

      flushList(); flushQuote();
      para.push(mdInline(esc(t)));
    }
    if (inFence) html += '<pre class="md-pre"><code>' + esc(fenceBuf.join('\n')) + '</code></pre>';
    flushAll();
    return html;
  }

  function mdInlineAll(src) {
    const lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let inFence = false, fenceBuf = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], t = raw.trim();
      if (t.indexOf('```') === 0 || inFence) {
        if (inFence && t.indexOf('```') === 0) {
          if (fenceBuf.length) out.push('<code class="md-code-flat">' + mdInline(esc(fenceBuf.join(' · '))) + '</code>');
          inFence = false; fenceBuf = [];
        } else { inFence = true; if (t.indexOf('```') !== 0) fenceBuf.push(t); }
        continue;
      }
      if (!t) continue;
      if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(t)) continue;
      if (t.indexOf('|') >= 0 && i + 1 < lines.length && mdTableSep(lines[i + 1])) {
        out.push('<span class="md-tbl">' + mdCells(t).map(c => mdInline(esc(c))).join(' · ') + '</span>');
        continue;
      }
      const h = /^(#{1,4})\s+(.*)$/.exec(t);
      if (h) { out.push('<strong class="md-h">' + mdInline(esc(h[2])) + '</strong>'); continue; }
      const li = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(raw);
      if (li) {
        let text = li[3];
        const tk = /^\[( |x|X)\]\s+(.*)$/.exec(text);
        if (tk) text = (tk[1].toLowerCase() === 'x' ? '☑ ' : '☐ ') + tk[2];
        out.push('<span class="md-li">' + mdInline(esc(text)) + '</span>');
        continue;
      }
      const q = /^>\s?(.*)$/.exec(t);
      if (q) { out.push('<span class="md-quote">' + mdInline(esc(q[1])) + '</span>'); continue; }
      out.push(mdInline(esc(t)));
    }
    if (inFence && fenceBuf.length) out.push('<code class="md-code-flat">' + mdInline(esc(fenceBuf.join(' · '))) + '</code>');
    return out.join('<br>');
  }

  function mdClip(text, max) {
    let s = String(text == null ? '' : text);
    if (s.length <= max) return { text: s, cut: false };
    s = s.slice(0, max);
    const br = s.lastIndexOf('\n');
    if (br > max * 0.55) s = s.slice(0, br);
    s = s.replace(/\[[^\]\n]*\]\([^)\n]*$/, '').replace(/\[[^\]\n]*$/, '');
    if ((s.match(/\*\*/g) || []).length % 2) s += '**';
    if ((s.match(/`/g) || []).length % 2) s += '`';
    if ((s.replace(/\*\*/g, '').match(/\*/g) || []).length % 2) s += '*';
    return { text: s, cut: true };
  }

  function essayPreviewHtml(text) {
    const c = mdClip(text, 180);
    return mdInlineAll(c.text) + (c.cut ? '…' : '');
  }

  function mdToolbarHtml() {
    const btns = [
      ['h1', 'H1', '一级标题'], ['h2', 'H2', '二级标题'],
      ['h3', 'H3', '三级标题'], ['h4', 'H4', '四级标题'],
      ['b', '粗体', '粗体 **文本**'], ['i', '斜体', '斜体 *文本*'],
      ['code', '代码', '行内代码 `文本`'], ['ul', '· 列表', '无序列表'],
      ['ol', '1. 列表', '有序列表'], ['quote', '引用', '引用 > 文本'],
      ['link', '链接', '链接 [文字](网址)']
    ];
    return '<div class="md-bar">' + btns.map(b =>
      '<button type="button" data-act="md-ins" data-md="' + b[0] + '" title="' + b[2] + '">' + b[1] + '</button>'
    ).join('') + '</div>';
  }

  function mdApply(ta, kind) {
    const v = ta.value, s0 = ta.selectionStart, e0 = ta.selectionEnd;
    const commit = (text, a, b) => { ta.value = text; ta.focus(); try { ta.setSelectionRange(a, b); } catch (err) {} };
    const LINE = {
      h1: { pre: '# ', re: /^#\s+/ }, h2: { pre: '## ', re: /^##\s+/ },
      h3: { pre: '### ', re: /^###\s+/ }, h4: { pre: '#### ', re: /^####\s+/ },
      ul: { pre: '- ', re: /^[-*]\s+/ }, ol: { pre: '1. ', re: /^\d+[.)]\s+/ },
      quote: { pre: '> ', re: /^>\s?/ }
    };
    if (LINE[kind]) {
      const cfg = LINE[kind];
      const ls = v.lastIndexOf('\n', s0 - 1) + 1;
      let le = v.indexOf('\n', e0);
      if (le < 0) le = v.length;
      const lines = v.slice(ls, le).split('\n');
      const stripRe = /^(#{1,4}\s+|[-*+]\s+|\d+[.)]\s+|>\s?)/;
      const hasAll = lines.every(l => cfg.re.test(l));
      const out = lines.map(l => (hasAll ? l.replace(stripRe, '') : cfg.pre + l.replace(stripRe, ''))).join('\n');
      commit(v.slice(0, ls) + out + v.slice(le), ls, ls + out.length);
      return;
    }
    const sel = v.slice(s0, e0);
    if (kind === 'b' || kind === 'i' || kind === 'code') {
      const m = { b: '**', i: '*', code: '`' }[kind];
      if (sel) commit(v.slice(0, s0) + m + sel + m + v.slice(e0), s0 + m.length, e0 + m.length);
      else commit(v.slice(0, s0) + m + m + v.slice(e0), s0 + m.length, s0 + m.length);
      return;
    }
    if (kind === 'link') {
      if (sel) {
        const at = s0 + sel.length + 3;
        commit(v.slice(0, s0) + '[' + sel + '](https://)' + v.slice(e0), at, at + 8);
      } else {
        commit(v.slice(0, s0) + '[文字](https://)' + v.slice(e0), s0 + 1, s0 + 3);
      }
    }
  }

  w.LB = w.LB || {};
  w.LB.ui = w.LB.ui || {};
  w.LB.ui.essay = {
    MD_CODE_MARK: MD_CODE_MARK,
    MD_ESC_MARK: MD_ESC_MARK,
    mdSafeUrl: mdSafeUrl,
    mdInline: mdInline,
    mdCells: mdCells,
    mdTableSep: mdTableSep,
    mdList: mdList,
    mdRender: mdRender,
    mdInlineAll: mdInlineAll,
    mdClip: mdClip,
    essayPreviewHtml: essayPreviewHtml,
    mdToolbarHtml: mdToolbarHtml,
    mdApply: mdApply
  };
})(window);
