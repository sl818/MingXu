// 阶段 4 批 D-a（R1）：6 个「重建式」白名单必须保住 deletedAt / updatedAt。
//
// 为什么单独一个测试：`index.html:2142` 是 `normalizeState(mergeStates(remote.data, state))`
// —— 合并结果每次都要再穿一遍规范化才落库。只要这 6 个函数有一个漏字段，
// 墓碑就在同步那一刻被剥掉，「删除」等于没做（这是白堆 B1 的唯一原因）。
// 这里直接从 index.html 抠**真实函数体**跑，不是另写一份近似实现。
//
// 依赖用忠实的最小桩（日期/uid/clamp 这类），断言只落在墓碑与时间戳字段上。
import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');

function extractFunction(src, name) {
  const idx = src.indexOf('function ' + name);
  if (idx < 0) throw new Error('function not found: ' + name);
  const start = src.indexOf('{', idx);
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(idx, i + 1); }
  }
  throw new Error('unbalanced: ' + name);
}

/* ---- 忠实桩 ---- */
const pad2 = n => String(n).padStart(2, '0');
const fmt = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const parseD = s => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(NaN);
};
const todayStr = () => '2026-12-13';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => 'u1';
const calcBmi = (w, h) => Math.round((w / Math.pow(h / 100, 2)) * 10) / 10;
const normalizeEssayTags = v => (Array.isArray(v) ? v.slice(0, 5) : []);
const sanitizeNotifyPlan = () => null;
const cdCatOf = v => (['birth', 'anniv', 'fest', 'exam', 'other'].indexOf(v) >= 0 ? v : 'other');
const cdColorOk = v => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : '');

/* tsNum 也从 index.html 抠（ISO 墓碑归一的真实实现），六个白名单都依赖它 */
const tsNum = new Function('return ' + extractFunction(html, 'tsNum'))();

const normWeight = new Function('uid', 'clamp', 'fmt', 'parseD', 'todayStr', 'calcBmi', 'tsNum',
  'return ' + extractFunction(html, 'normalizeWeightRecord'))(uid, clamp, fmt, parseD, todayStr, calcBmi, tsNum);
const normEssay = new Function('uid', 'fmt', 'parseD', 'todayStr', 'normalizeEssayTags', 'tsNum',
  'return ' + extractFunction(html, 'normalizeEssayRecord'))(uid, fmt, parseD, todayStr, normalizeEssayTags, tsNum);
const normCravings = new Function('clamp', 'tsNum', 'return ' + extractFunction(html, 'normalizeCravings'))(clamp, tsNum);
const normPacks = new Function('clamp', 'tsNum', 'return ' + extractFunction(html, 'normalizePacks'))(clamp, tsNum);
const normNotices = new Function('clamp', 'tsNum', 'return ' + extractFunction(html, 'normalizeNotices'))(clamp, tsNum);
const normCountdowns = new Function('clamp', 'sanitizeNotifyPlan', 'cdCatOf', 'cdColorOk', 'tsNum',
  'return ' + extractFunction(html, 'normalizeCountdowns'))(clamp, sanitizeNotifyPlan, cdCatOf, cdColorOk, tsNum);

let pass = 0, fail = 0;
function eq(actual, expected, name) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a === b) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + '\n    expect ' + b + '\n    actual ' + a); }
}

const D = 1760003600000, U = 1760007200000;

console.log('白名单 1：normalizeWeightRecord 保住 updatedAt / deletedAt');
{
  const r = normWeight({ id: 'w1', date: '2026-12-01', weight: 70, height: 175, age: 30, updatedAt: U, deletedAt: D });
  eq([r.updatedAt, r.deletedAt], [U, D], '体重记录的墓碑与戳都在');
  eq(Object.prototype.hasOwnProperty.call(r, 'deletedAt'), true, 'deletedAt 没被白名单丢掉');
}

console.log('白名单 2：normalizeEssayRecord 保住 deletedAt，缺戳时写 0 而不是当下');
{
  const r = normEssay({ id: 'e1', date: '2026-12-01', text: '正文', deletedAt: D, updatedAt: U });
  eq([r.updatedAt, r.deletedAt], [U, D], '随笔的墓碑与戳都在');
  const legacy = normEssay({ id: 'e2', date: '2026-12-01', text: '老随笔' });
  eq(legacy.updatedAt, 0, '老随笔没有戳 → 0（不再被刷成 Date.now，判据 3 才成立）');
}

console.log('白名单 3：normalizeCravings 保住墓碑');
{
  const r = normCravings([{ id: 'c1', t: 1760000000, k: 's', h: 'h1', updatedAt: U, deletedAt: D }])[0];
  eq([r.updatedAt, r.deletedAt], [U, D], '戒烟事件的墓碑与戳都在');
}

console.log('白名单 4：normalizePacks 保住墓碑');
{
  const r = normPacks([{ id: 'p1', at: 1760000000, name: '烟', price: 20, size: 20, cf: 5, updatedAt: U, deletedAt: D }])[0];
  eq([r.updatedAt, r.deletedAt], [U, D], '买烟记录的墓碑与戳都在');
  eq(r.cf, 5, 'cf 没被顺手丢掉');
}

console.log('白名单 5：normalizeNotices 保住墓碑');
{
  const r = normNotices([{ id: 'n1', text: '提醒', time: '20:00', mode: 'daily', updatedAt: U, deletedAt: D }])[0];
  eq([r.updatedAt, r.deletedAt], [U, D], '通知的墓碑与戳都在');
}

console.log('白名单 6：normalizeCountdowns 保住墓碑');
{
  const r = normCountdowns([{ id: 'cd1', title: '生日', date: '2026-12-01', updatedAt: U, deletedAt: D }])[0];
  eq([r.updatedAt, r.deletedAt], [U, D], '倒数日的墓碑与戳都在');
}

console.log('老数据形状不翻动：没有墓碑的记录不会被凭空补键');
{
  const w = normWeight({ id: 'w9', date: '2026-12-01', weight: 70, height: 175, age: 30 });
  eq(Object.prototype.hasOwnProperty.call(w, 'deletedAt'), false, '老体重记录不新增 deletedAt 键');
  const c = normCravings([{ id: 'c9', t: 1760000000, k: 's', h: 'h1' }])[0];
  eq(Object.keys(c).sort(), ['g', 'h', 'id', 'k', 's', 't'], '老戒烟事件的字段集合未变');
}

console.log('ISO 墓碑进白名单：也要归一成数字，不能被丢掉');
{
  /* 导入的备份 / 旧客户端可能存 ISO（move.js 那套写法） */
  const ISO = new Date(D).toISOString();
  const r = normPacks([{ id: 'p2', at: 1760000000, name: '烟', price: 20, size: 20, cf: 0, deletedAt: ISO, updatedAt: ISO }])[0];
  eq(r.deletedAt, D, 'ISO 墓碑被归一成毫秒数字且没丢');
  const w = normWeight({ id: 'w2', date: '2026-12-01', weight: 70, height: 175, age: 30, deletedAt: ISO });
  eq(w.deletedAt, D, '体重记录的 ISO 墓碑同样归一');
}

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
