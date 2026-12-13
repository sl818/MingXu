import fs from 'node:fs';
import vm from 'node:vm';

// 用法：node _check_script.mjs [index.html]
// 1) 校验每一段内联 <script> 的语法（跳过带 src 的外链脚本）
// 2) 校验全部外链 JS 的语法（assets/ui/*.js + core.js + tools.js + domain/domain.js）
//    阶段 3 把函数拆进模块后，这些文件从未做过语法校验——一次 ui 语法错只能靠
//    跑 e2e 才发现，成本高一个数量级。它们都是纯脚本（顶层无 import/export），
//    所以 vm.Script 直接可用，不需要 ESM 分支。
// 3) 对照最后一段脚本里的 ACTIONS 键与「index.html ∪ 外链 JS」中的字面量 data-act，
//    报告缺漏。注意：动态拼接的 data-act（如 'med-' + id）不会出现在字面量统计中。

const file = process.argv[2] || 'index.html';
const html = fs.readFileSync(file, 'utf8');

// 外链 JS：ui 目录用 glob（新增模块自动进检查），另外三个核心文件按名字列出。
const EXTERNAL_JS = (() => {
  const out = ['assets/core.js', 'assets/tools.js', 'assets/domain/domain.js'];
  const dir = 'assets/ui';
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.endsWith('.js')) out.push(dir + '/' + f);
    }
  }
  return out;
})();

const blocks = [];
const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let m;
while ((m = re.exec(html)) !== null) {
  if (/\bsrc\s*=/i.test(m[1] || '')) continue;
  blocks.push({
    attrs: (m[1] || '').trim(),
    code: m[2],
    line: html.slice(0, m.index).split('\n').length
  });
}

if (!blocks.length) {
  console.log('NO INLINE SCRIPT');
  process.exit(1);
}

let ok = true;
blocks.forEach((b, i) => {
  const label = 'block #' + (i + 1) + ' @ line ' + b.line + ' (' + b.code.length + ' chars' +
    (b.attrs ? ', ' + b.attrs : '') + ')';
  try {
    new vm.Script(b.code, { filename: 'inline-' + (i + 1) + '.js' });
    console.log('SYNTAX: OK   ' + label);
  } catch (e) {
    ok = false;
    console.log('SYNTAX: FAIL ' + label);
    const stack = String((e && e.stack) || e).split('\n');
    console.log('  ' + stack.slice(0, 3).join('\n  '));
    if (e && e.lineNumber) console.log('  file line ~ ' + (b.line + e.lineNumber - 1));
  }
});

// 外链 JS 逐个校验。失败时给「文件:行:列」——vm.Script 的栈首行是 <filename>:<line>，
// 之后是出错源码行与 ^^^ 指示行，列号从 ^ 的位置反推。
function syntaxPos(e, name) {
  const stack = String((e && e.stack) || e).split('\n');
  let line = 0;
  let col = 0;
  const head = stack.find(l => l.startsWith(name + ':'));
  if (head) {
    const n = parseInt(head.slice(name.length + 1), 10);
    if (!Number.isNaN(n)) line = n;
  }
  for (const l of stack) {
    if (/^\s*\^+\s*$/.test(l)) {
      col = l.indexOf('^') + 1;
      break;
    }
  }
  return { line, col };
}

for (const f of EXTERNAL_JS) {
  if (!fs.existsSync(f)) {
    ok = false;
    console.log('SYNTAX: FAIL ' + f + ' （文件不存在）');
    continue;
  }
  const code = fs.readFileSync(f, 'utf8');
  try {
    new vm.Script(code, { filename: f });
    console.log('SYNTAX: OK   ' + f + ' (' + code.length + ' chars)');
  } catch (e) {
    ok = false;
    const pos = syntaxPos(e, f);
    // V8 只在「中途遇到非法 token」时给 ^ 指示行；大括号不配平/提前到文件末尾这类
    // 错误不带列号，此时打「文件:行（列未知）」而不是编一个假的列号出来。
    const at = pos.line
      ? f + ':' + pos.line + (pos.col ? ':' + pos.col : '（列未知：花括号不配平或提前到文件末尾）')
      : f;
    console.log('SYNTAX: FAIL ' + at + ' (' + code.length + ' chars)');
    console.log('  ' + String((e && e.message) || e).split('\n')[0]);
  }
}

if (!ok) process.exitCode = 1;

// 以最后一段内联脚本（应用主体）为准做覆盖率检查；
// data-act 同时也会出现在静态 HTML 里，阶段 3 之后大量 act 在 assets/ui/*.js 里拼装，
// 所以取源是「index.html ∪ 全部外链 JS」，口径仍是按动作名去重（Set），不是计次数。
const main = blocks[blocks.length - 1].code;
const ACT_RE = /\bdata-act="([a-z][a-z-]*)"/g;
const usedSet = new Set();
const fromHtml = new Set([...html.matchAll(ACT_RE)].map(x => x[1]));
for (const k of fromHtml) usedSet.add(k);
let fromJs = 0;
for (const f of EXTERNAL_JS) {
  if (!fs.existsSync(f)) continue;
  const src = fs.readFileSync(f, 'utf8');
  for (const x of src.matchAll(ACT_RE)) {
    if (!usedSet.has(x[1])) fromJs++;
    usedSet.add(x[1]);
  }
}
const used = [...usedSet].sort();
const defined = [...new Set(
  [...main.matchAll(/^\s*'([a-z][a-z-]*)'\s*:\s*(?:el\b|\(\)|function\b)/gm)].map(x => x[1])
)].sort();

console.log('\nacts used (literal): ' + used.length);
console.log('  取源：index.html ' + fromHtml.size + ' 个 + 外链 JS 新增 ' + fromJs + ' 个（按名去重）');
console.log('  ' + JSON.stringify(used));
console.log('actions defined: ' + defined.length);
console.log('  ' + JSON.stringify(defined));

const missing = used.filter(k => !defined.includes(k));
const extra = defined.filter(k => !used.includes(k));
console.log('\nmissing handlers: ' + (missing.length ? JSON.stringify(missing) : 'none'));
console.log('handlers without literal use (may be dynamic): ' + extra.length + ' 个' +
  (extra.length ? ' ' + JSON.stringify(extra) : ''));
if (missing.length) process.exitCode = 1;

// PHP 文件开头的 UTF-8 BOM 会让 declare(strict_types=1) 不再是第一条语句
const phpFiles = ['api.php', 'api/bootstrap.php', 'api/config.php', 'install/index.php', 'tools/create_user.php'];
const bomHits = [];
for (const f of phpFiles) {
  if (!fs.existsSync(f)) continue;
  const buf = fs.readFileSync(f);
  if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) bomHits.push(f);
}
console.log('\nPHP BOM: ' + (bomHits.length ? JSON.stringify(bomHits) : 'none'));
if (bomHits.length) {
  console.log('  Remove the BOM before the opening <?php, or PHP will fail on declare(strict_types=1).');
  process.exitCode = 1;
}
