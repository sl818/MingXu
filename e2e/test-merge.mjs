// 从 index.html 提取真实的 mergeStates 与 isPlainObject，做单元测试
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

const isPlainObjectSrc = extractFunction(html, 'isPlainObject');
const mergeMoveSrc = extractFunction(html, 'mergeMoveModule');
const mergeByIdSrc = extractFunction(html, 'mergeById');
/* v304 站内通知中心起 mergeStates 会调 notifyLogMerge，而它又依赖
   notifyLogNorm / notifyLogLater —— 三个都得抠出来注入，否则 ReferenceError。 */
const notifyLogLaterSrc = extractFunction(html, 'notifyLogLater');
const notifyLogNormSrc = extractFunction(html, 'notifyLogNorm');
const notifyLogMergeSrc = extractFunction(html, 'notifyLogMerge');

const isPlainObject = new Function('return ' + isPlainObjectSrc)();
const mergeMoveModule = new Function('isPlainObject', 'return ' + mergeMoveSrc)(isPlainObject);
const mergeById = new Function('return ' + mergeByIdSrc)();
const notifyLogLater = new Function('return ' + notifyLogLaterSrc)();
const notifyLogNorm = new Function('return ' + notifyLogNormSrc)();
const notifyLogMerge = new Function('notifyLogNorm', 'notifyLogLater',
  'return ' + notifyLogMergeSrc)(notifyLogNorm, notifyLogLater);
/* mergeStates 里用到全局的 MODULE_KEYS —— 从 index.html 里原样抠出来，别写死 */
const mkMatch = html.match(/const\s+MODULE_KEYS\s*=\s*\[([^\]]*)\]/);
if (!mkMatch) throw new Error('MODULE_KEYS not found');
const MODULE_KEYS = eval('[' + mkMatch[1] + ']');
/* 阶段 2 批 2：mergeStates 已搬入 assets/core.js，不再从 index.html 抠函数。
   五个依赖仍从 index.html 抠（与线上同一份源码），装配后 LB.bind 注入再调用。 */
const coreSrc = fs.readFileSync('assets/core.js', 'utf8');
const win = {};
new Function('window', coreSrc)(win);          // 经典脚本，不是模块
win.LB.bind({
  isPlainObject: isPlainObject,
  mergeMoveModule: mergeMoveModule,
  MODULE_KEYS: MODULE_KEYS,
  notifyLogMerge: notifyLogMerge,
  mergeById: mergeById
});
const mergeStates = win.LB.mergeStates;

let pass = 0, fail = 0;
function eq(actual, expected, name) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a === b) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + '\n    expect ' + b + '\n    actual ' + a); }
}

console.log('场景 A：本地新增待办（旧云端无此任务）→ 补入');
{
  const remote = { habits: [], tasks: [{ id: 't1', title: '收被单被子' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [], tasks: [{ id: 't1', title: '收被单被子' }, { id: 't2', title: '【测试】阅读' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.tasks.map(t => t.id).sort(), ['t1', 't2'], '本地新增 t2 被保留');
}

console.log('场景 B：云端新增（本地无）→ 保留');
{
  const remote = { habits: [], tasks: [{ id: 't1' }, { id: 't3', title: '云端新' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [], tasks: [{ id: 't1' }, { id: 't2' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.tasks.map(t => t.id).sort(), ['t1', 't2', 't3'], '云端 t3 + 本地 t2 都保留');
}

console.log('场景 C：两边同 id → 云端为主');
{
  const remote = { habits: [{ id: 'h1', name: '喝水', target: 8, archivedAt: '' }], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [{ id: 'h1', name: '喝水', target: 5, archivedAt: '' }], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.habits[0].target, 8, 'target 以云端 8 为准');
}

console.log('场景 D：打卡计数 → 取较大值');
{
  const remote = { habits: [], tasks: [], checks: { '2026-10-24': { h_water: 3 } }, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [], tasks: [], checks: { '2026-10-24': { h_water: 5 } }, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.checks['2026-10-24'].h_water, 5, '喝水计数取 5');
}

console.log('场景 E：软删除 archivedAt → 非空优先');
{
  const remote = { habits: [{ id: 'h1', archivedAt: '' }], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [{ id: 'h1', archivedAt: '2026-10-24T00:00:00Z' }], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.habits[0].archivedAt, '2026-10-24T00:00:00Z', '本地归档被保留（删除不复活）');
}

console.log('场景 F：心情按日期合并，本地优先');
{
  const remote = { habits: [], tasks: [], checks: {}, moods: { '2026-10-23': 'happy' }, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const local = { habits: [], tasks: [], checks: {}, moods: { '2026-10-24': 'ok' }, doses: {}, notes: {}, events: [], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(Object.keys(m.moods).sort(), ['2026-10-23', '2026-10-24'], '两天心情都在');
}

console.log('场景 G：events 去重并集');
{
  const remote = { habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [{ at: 'a', id: 'h1', delta: 1 }], bodyProfile: {} };
  const local = { habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [{ at: 'a', id: 'h1', delta: 1 }, { at: 'b', id: 'h2', delta: 1 }], bodyProfile: {} };
  const m = mergeStates(remote, local);
  eq(m.events.length, 2, '去重后 2 条（a重复去掉，b保留）');
}

console.log('场景 H：未完成标记 skips → 按天逐键并集');
{
  const remote = { habits: [], tasks: [], checks: {}, skips: { '2026-11-18': { a: 1 } }, moods: {}, doses: {}, notes: {}, events: [] };
  const local = { habits: [], tasks: [], checks: {}, skips: { '2026-11-18': { b: 1 }, '2026-11-20': { a: 1 } }, moods: {}, doses: {}, notes: {}, events: [] };
  const m = mergeStates(remote, local);
  eq(m.skips['2026-11-18'], { a: 1, b: 1 }, '同一天两边各标一个，都保留');
  eq(m.skips['2026-11-20'], { a: 1 }, '本地新增的那天被保留');
}

console.log('场景 J：运动模块按 id 逐条合并（v198）—— 不再整块取新');
{
  const T1 = '2026-10-24T09:00:00.000Z', T2 = '2026-10-24T18:00:00.000Z';
  const sport = (id) => ({ id, key: 'run', name: '跑步', tVal: 5, updatedAt: T1 });
  const rec = (id, extra) => Object.assign({ id, sportId: 'sp1', key: 'run', d: '2026-10-24', at: T1, dur: 30, updatedAt: T1 }, extra || {});
  const mod = (sports, records, updatedAt) => ({
    on: true, name: '运动', updatedAt: updatedAt || T2, sports: sports, records: records
  });
  // 云端：A 端（远端）删了 r2、带墓碑；本地：B 端改了配置、还有 r2 的旧数据
  const remote = {
    modules: { move: mod([sport('sp1')], [rec('r1'), rec('r2', { deletedAt: T2, updatedAt: T2 })], T2) },
    checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {}, habits: [], tasks: []
  };
  // 本地：B 端新增了 r3，r2 还是没删的旧版本，配置改过（updatedAt 更新）
  const local = {
    modules: { move: mod([sport('sp1')], [rec('r1'), rec('r2'), rec('r3')], T2) },
    checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {}, habits: [], tasks: []
  };
  const m = mergeStates(remote, local);
  const ids = m.modules.move.records.map(r => r.id).sort();
  eq(ids, ['r1', 'r2', 'r3'], '记录一条没丢（新增的 r3 保住了）');
  const r2 = m.modules.move.records.find(r => r.id === 'r2');
  eq(!!r2.deletedAt, true, '云端删掉的 r2 没被本地旧数据复活（墓碑优先）');
  // 配置以较新的一侧为准，集合另行合并
  eq(m.modules.move.sports.length, 1, '运动实例没有重复');
}

console.log('场景 K：同一条记录两边都改 → updatedAt 新的胜出');
{
  const T1 = '2026-10-24T09:00:00.000Z', T2 = '2026-10-24T20:00:00.000Z';
  const base = { id: 'r1', sportId: 'sp1', key: 'run', d: '2026-10-24', at: T1 };
  const remote = { modules: { move: { on: true, updatedAt: T2, sports: [], records: [Object.assign({}, base, { dur: 30, updatedAt: T1 })] } },
    checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {}, habits: [], tasks: [] };
  const local = { modules: { move: { on: true, updatedAt: T2, sports: [], records: [Object.assign({}, base, { dur: 45, updatedAt: T2 })] } },
    checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {}, habits: [], tasks: [] };
  const m = mergeStates(remote, local);
  eq(m.modules.move.records.length, 1, '只有一条记录（没有变两条）');
  eq(m.modules.move.records[0].dur, 45, '本地改的 45 分钟胜出（updatedAt 更新）');
}

console.log('场景 I：一侧没有 skips 字段 → 不报错');
{
  const remote = { habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [] };
  const local = { habits: [], tasks: [], checks: {}, skips: { '2026-11-18': { a: 1 } }, moods: {}, doses: {}, notes: {}, events: [] };
  const m = mergeStates(remote, local);
  eq(m.skips['2026-11-18'], { a: 1 }, '旧客户端没有这个字段也能合并');
}

console.log('场景 L：清债按 id 合并（mergeById）—— 同 id 取 u 更大的，单边新增保留');
{
  const remote = {
    habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {},
    money: { debts: [{ id: 'd1', name: '信用卡', balance: 5000, u: 1 }, { id: 'd2', name: '房贷', balance: 90000, u: 3 }] },
    moneyAt: 1
  };
  const local = {
    habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {},
    money: { debts: [{ id: 'd1', name: '信用卡', balance: 4200, u: 5 }, { id: 'd3', name: '车贷', balance: 70000, u: 2 }] },
    moneyAt: 1
  };
  const m = mergeStates(remote, local);
  eq(m.money.debts.map(d => [d.id, d.balance]).sort(),
    [['d1', 4200], ['d2', 90000], ['d3', 70000]],
    '同 id 取 u 更大的本地份（4200），单边新增 d2/d3 都保留');
}

/* ============================================================
   阶段 4 批 D-a（B1 / B2）：9 类实体墓碑 + updatedAt 判新旧
   墓碑口径：deletedAt / updatedAt 一律毫秒数字（与 habits/meds/countdowns
   现有的 Number(updatedAt) 口径一致；运动模块那套是 ISO 字符串，走
   mergeMoveModule，不要混用）。
   ============================================================ */
const T1 = 1760000000000, T2 = 1760003600000, T3 = 1760007200000;
const base = () => ({ habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [], bodyProfile: {} });

console.log('场景 M：B1 删除不复活 —— 9 类实体（云端有墓碑、本地是无墓碑旧副本）');
{
  const tombKeys = ['habits', 'tasks', 'meds', 'weights', 'essays', 'countdowns', 'cravings', 'packs', 'notices'];
  tombKeys.forEach(function (key) {
    const rec = function (extra) {
      if (key === 'countdowns') return Object.assign({ id: 'x1', title: '倒数', date: '2026-05-01' }, extra || {});
      if (key === 'cravings') return Object.assign({ id: 'x1', t: T1, k: 's', h: 'h1' }, extra || {});
      if (key === 'packs') return Object.assign({ id: 'x1', at: T1, name: '烟' }, extra || {});
      if (key === 'notices') return Object.assign({ id: 'x1', text: '通知', time: '20:00', mode: 'daily' }, extra || {});
      return Object.assign({ id: 'x1', name: '甲' }, extra || {});
    };
    const remote = Object.assign(base(), { [key]: [rec({ deletedAt: T2, updatedAt: T2 })] });
    const local = Object.assign(base(), { [key]: [rec({})] });
    const m = mergeStates(remote, local);
    eq(!!(m[key][0] && m[key][0].deletedAt), true, key + '：云端墓碑没被本地旧副本覆盖（不复活）');
  });
}

console.log('场景 N：墓碑只增不减（任一侧删除都不得被清除，取较晚的那个）');
{
  const remote = Object.assign(base(), { tasks: [{ id: 't1', title: '甲', deletedAt: T1, updatedAt: T1 }] });
  const local = Object.assign(base(), { tasks: [{ id: 't1', title: '乙', deletedAt: T3, updatedAt: T3 }] });
  eq(mergeStates(remote, local).tasks[0].deletedAt, T3, '两侧都有墓碑 → 取较晚的 T3');

  const remote2 = Object.assign(base(), { notes: {}, tasks: [{ id: 't1', title: '甲', deletedAt: T2, updatedAt: T2 }] });
  const local2 = Object.assign(base(), { tasks: [{ id: 't1', title: '乙' }] });
  eq(mergeStates(remote2, local2).tasks[0].deletedAt, T2, '本地无墓碑 → 云端墓碑保留');

  const remote3 = Object.assign(base(), { tasks: [{ id: 't1', title: '甲' }] });
  const local3 = Object.assign(base(), { tasks: [{ id: 't1', title: '乙', deletedAt: T2, updatedAt: T2 }] });
  eq(mergeStates(remote3, local3).tasks[0].deletedAt, T2, '本地删了 → 云端旧副本不得把它复活');
}

console.log('场景 O：B2 本地编辑胜出（tasks / weights / essays 比 updatedAt）');
{
  const remote = Object.assign(base(), {
    tasks: [{ id: 't1', title: '云端标题', status: 'todo', updatedAt: T1, comments: [{ id: 'c1', text: '云端评论', at: '2026-01-01' }] }],
    weights: [{ id: 'w1', date: '2026-01-01', weight: 70, updatedAt: T1 }],
    essays: [{ id: 'e1', text: '云端正文', title: '云端', date: '2026-01-01', updatedAt: T1 }]
  });
  const local = Object.assign(base(), {
    tasks: [{ id: 't1', title: '本地标题', status: 'doing', updatedAt: T2, comments: [{ id: 'c2', text: '本地评论', at: '2026-01-02' }] }],
    weights: [{ id: 'w1', date: '2026-01-01', weight: 66, updatedAt: T2 }],
    essays: [{ id: 'e1', text: '本地正文', title: '本地', date: '2026-01-01', updatedAt: T2 }]
  });
  const m = mergeStates(remote, local);
  eq(m.tasks[0].title, '本地标题', 'tasks：本地改的标题胜出');
  eq(m.tasks[0].status, 'doing', 'tasks：本地改的状态胜出');
  eq(m.tasks[0].comments.map(c => c.id).sort(), ['c1', 'c2'], 'tasks：评论仍是两边并集');
  eq(m.weights[0].weight, 66, 'weights：本地改的体重胜出');
  eq(m.essays[0].text, '本地正文', 'essays：本地改的正文胜出');
}

console.log('场景 P：两边都无 updatedAt（老数据）→ 维持云端为主');
{
  const remote = Object.assign(base(), {
    tasks: [{ id: 't1', title: '云端标题' }],
    weights: [{ id: 'w1', date: '2026-01-01', weight: 70 }],
    essays: [{ id: 'e1', text: '云端正文', date: '2026-01-01' }]
  });
  const local = Object.assign(base(), {
    tasks: [{ id: 't1', title: '本地标题' }],
    weights: [{ id: 'w1', date: '2026-01-01', weight: 66 }],
    essays: [{ id: 'e1', text: '本地正文', date: '2026-01-01' }]
  });
  const m = mergeStates(remote, local);
  eq(m.tasks[0].title, '云端标题', 'tasks 老数据：云端为主（不因改规则翻动历史）');
  eq(m.weights[0].weight, 70, 'weights 老数据：云端为主');
  eq(m.essays[0].text, '云端正文', 'essays 老数据：云端为主');
}

console.log('场景 Q：updatedAt 平手 → 云端为主（确定性）');
{
  const remote = Object.assign(base(), { tasks: [{ id: 't1', title: '云端', updatedAt: T2 }] });
  const local = Object.assign(base(), { tasks: [{ id: 't1', title: '本地', updatedAt: T2 }] });
  eq(mergeStates(remote, local).tasks[0].title, '云端', '相等时取云端，同输入同输出');
}

console.log('场景 R：packs 的 cf 回填不得把墓碑 / 新增字段丢掉');
{
  const remote = Object.assign(base(), { packs: [{ id: 'p1', at: T1, name: '烟', price: 20, size: 20, cf: 0 }] });
  const local = Object.assign(base(), { packs: [{ id: 'p1', at: T1, name: '烟', price: 20, size: 20, cf: 999, deletedAt: T2, updatedAt: T2 }] });
  const m = mergeStates(remote, local);
  eq(m.packs[0].cf, 999, 'cf 补回');
  eq(m.packs[0].deletedAt, T2, 'cf 回填保留墓碑');
}

console.log('场景 S：老数据合并结果与改动前逐字节相同（判据 3）');
{
  const fixture = JSON.parse(fs.readFileSync('e2e/fixtures/legacy-merge-2026-12-13.json', 'utf8'));
  const out = mergeStates(fixture.remote, fixture.local);
  eq(JSON.stringify(out) === JSON.stringify(fixture.expected), true,
    '老数据（无 updatedAt / deletedAt）的合并结果与 v332 基线完全一致');
}

console.log('场景 T：ISO 墓碑与数字墓碑混存 → 仍然不复活');
{
  /* move.js:2455 的墓碑是 toISOString()（ISO 字符串），9 类实体新写的是毫秒数字。
     旧备份 / 旧客户端可能把 ISO 塞进这些数组，Number(ISO) = NaN → 0，
     只认 Number 的实现会把它读成「没墓碑」而复活。 */
  const ISO = new Date(T2).toISOString();
  const remoteA = Object.assign(base(), { tasks: [{ id: 't1', title: '甲', deletedAt: ISO, updatedAt: ISO }] });
  const localA = Object.assign(base(), { tasks: [{ id: 't1', title: '乙' }] });
  const mA = mergeStates(remoteA, localA);
  eq(typeof mA.tasks[0].deletedAt, 'number', 'ISO 墓碑被归一成数字');
  eq(mA.tasks[0].deletedAt, T2, 'ISO 墓碑识别成功（没被读成 0），日期也对得上');

  const remoteB = Object.assign(base(), { tasks: [{ id: 't1', title: '甲' }] });
  const localB = Object.assign(base(), { tasks: [{ id: 't1', title: '乙', deletedAt: ISO, updatedAt: ISO }] });
  eq(mergeStates(remoteB, localB).tasks[0].deletedAt, T2, '本地是 ISO 墓碑 → 云端旧副本不得复活它');

  const remoteC = Object.assign(base(), { tasks: [{ id: 't1', title: '甲', deletedAt: new Date(T1).toISOString(), updatedAt: new Date(T1).toISOString() }] });
  const localC = Object.assign(base(), { tasks: [{ id: 't1', title: '乙', deletedAt: ISO, updatedAt: ISO }] });
  eq(mergeStates(remoteC, localC).tasks[0].deletedAt, T2, '两端都是 ISO → 取较晚的 T2');

  const remoteD = Object.assign(base(), { tasks: [{ id: 't1', title: '甲', deletedAt: new Date(T1).toISOString(), updatedAt: new Date(T1).toISOString() }] });
  const localD = Object.assign(base(), { tasks: [{ id: 't1', title: '乙', deletedAt: T2, updatedAt: T2 }] });
  eq(mergeStates(remoteD, localD).tasks[0].deletedAt, T2, 'ISO（早）+ 数字（晚）混存 → 取较晚的');
}

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);