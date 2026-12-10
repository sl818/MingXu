/* 阶段 2 · 数据函数命名空间的最小契约测试。
   取源路径定死相对仓库根：run_e2e 的 Popen 用 cwd=ROOT，与 test-merge.mjs 的
   readFileSync('index.html') 同源。不要用 import.meta.url，否则单跑与 run_e2e 跑的
   cwd 假设不一致。 */
import fs from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert';

const src = fs.readFileSync('assets/core.js', 'utf8');

test('core.js 执行后在 window 上挂出 LB 命名空间', () => {
  const fake = {};
  new Function('window', src)(fake);
  assert.ok(fake.LB !== null && typeof fake.LB === 'object', 'fake.LB 应为非 null 对象');
});

test('重复执行复用同一命名空间（幂等）', () => {
  const fake2 = {};
  new Function('window', src)(fake2);
  const first = fake2.LB;
  new Function('window', src)(fake2);
  assert.strictEqual(fake2.LB, first, '重复执行应复用同一命名空间');
});

/* 阶段 2 批 2：mergeStates 的合并逻辑用桩依赖测，不依赖 index.html 的其它符号。
   每个用例必须用独立的 fake window —— 重复执行 core.js 会把内部 mergeStatesImpl
   重置为 null，共用会清掉前一次 bind。 */
function stubDeps() {
  return {
    isPlainObject: v => !!v && typeof v === 'object' && !Array.isArray(v),
    mergeMoveModule: (r, l) => r || l,
    MODULE_KEYS: ['water', 'move', 'breathe', 'quit'],
    notifyLogMerge: (r, l) => r || l,
    mergeById: (rm, lm) => rm.concat(lm)
  };
}

test('mergeStates 正常合并：云端 t1 + 本地 t1/t2 → 两条都在', () => {
  const fake3 = {};
  new Function('window', src)(fake3);
  fake3.LB.bind(stubDeps());
  const remote = { habits: [], tasks: [{ id: 't1' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [] };
  const local = { habits: [], tasks: [{ id: 't1' }, { id: 't2' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [] };
  const m = fake3.LB.mergeStates(remote, local);
  assert.deepStrictEqual(m.tasks.map(t => t.id).sort(), ['t1', 't2'], '本地新增 t2 应保留');
});

test('mergeStates 空值边界 + 未 bind 必须抛错', () => {
  const fake4 = {};
  new Function('window', src)(fake4);
  const remote = { habits: [], tasks: [], checks: {}, moods: {}, doses: {}, notes: {}, events: [] };
  assert.throws(() => fake4.LB.mergeStates(remote, {}), /LB\.bind 未调用/, '未 bind 就调用必须抛错，不许静默降级');
  fake4.LB.bind(stubDeps());
  const local = { habits: [], tasks: [{ id: 't9' }], checks: {}, moods: {}, doses: {}, notes: {}, events: [] };
  assert.strictEqual(fake4.LB.mergeStates(null, local), local, 'remote 为空应原样返回 local');
  assert.strictEqual(fake4.LB.mergeStates(remote, null), remote, 'local 为空应原样返回 remote');
});

/* 阶段 2 批 3：normalizeState 的 24 个依赖同样用桩，不依赖 index.html 的其它符号。
   桩只保证「形状对、类型对」，断言落在 normalizeState 自己的守卫 / 字段上，
   不复制任何业务归一规则 —— 规则等价由 e2e 全链路负责。 */
function normDeps() {
  const identity = v => v;
  const arr = () => [];
  return {
    parseD: s => new Date(s + 'T00:00:00'),
    uid: () => 'stub-id',
    PRIO: { '普通': '#2C68FF', '中等': '#2f7d5c', '紧急': '#96601F', '非常紧急': '#c0483c' },
    PRIO_MIGRATE: { '低': '普通', '中': '中等', '高': '非常紧急' },
    seedState: () => ({ view: 'today', schemaVersion: 0, habits: [], tasks: [], meds: [] }),
    normalizeBodyProfile: p => (p && typeof p === 'object' ? p : {}),
    normalizeWeightRecord: identity,
    normalizeEssayRecord: identity,
    ensureModules: () => {},
    normalizeChecks: (raw, events) => (raw && typeof raw === 'object' ? raw : {}),
    normalizeSkips: arr,
    normalizeCravings: arr,
    normalizePacks: arr,
    normalizeMoods: raw => (raw && typeof raw === 'object' ? raw : {}),
    normalizeNotices: arr,
    normalizeCountdowns: arr,
    migrateState: d => { d.schemaVersion = 6; return d; },
    notifyLogNorm: raw => (raw && typeof raw === 'object' ? raw : { items: [] }),
    normalizeCardOrder: arr,
    normalizeMoney: raw => (raw && typeof raw === 'object' ? raw : {}),
    schedOf: h => h,
    sanitizeNotifyPlan: np => np,
    normalizeNavOrder: arr
  };
}

function fullDeps() {
  return Object.assign(stubDeps(), normDeps());
}

test('normalizeState 正常归一：合法样本返回固定字段且不抛错', () => {
  const fake5 = {};
  new Function('window', src)(fake5);
  fake5.LB.bind(fullDeps());
  const money = { debts: [], log: [], extra: 0 };
  const notifyLog = { items: [{ id: 'n1' }] };
  let r;
  assert.doesNotThrow(() => {
    r = fake5.LB.normalizeState({ habits: [], tasks: [], money, notifyLog });
  }, '合法输入不应抛错');
  assert.ok(r !== null && typeof r === 'object', '合法输入必须返回对象，不许返回 null');
  assert.ok('schemaVersion' in r, '返回对象必须带 schemaVersion');
  assert.ok('view' in r, '返回对象必须带 view（来自 seedState）');
  assert.strictEqual(r.view, 'today', 'seedState 的默认 view 应保留');
  assert.ok(Array.isArray(r.habits) && Array.isArray(r.tasks), 'habits / tasks 必须是数组');
  assert.strictEqual(r.money, money, 'money 应原样带过桩函数的结果');
  assert.strictEqual(r.moneyAt, 0, 'moneyAt 缺省应归一为 0');
  assert.strictEqual(r.notifyLog, notifyLog, 'notifyLog 应走 notifyLogNorm 并保留条目');
  assert.deepStrictEqual(r.doses, {}, 'doses 缺省应归一为空对象');
});

test('normalizeState 空值边界：非对象 / 缺 habits 或 tasks 一律返回 null', () => {
  const fake6 = {};
  new Function('window', src)(fake6);
  fake6.LB.bind(fullDeps());
  assert.strictEqual(fake6.LB.normalizeState({}), null, '空对象必须返回 null，不许补齐');
  assert.strictEqual(fake6.LB.normalizeState(null), null, 'null 必须返回 null，不许抛错');
  assert.strictEqual(fake6.LB.normalizeState({ habits: [] }), null, '缺 tasks 必须返回 null');
  assert.strictEqual(fake6.LB.normalizeState({ habits: {}, tasks: [] }), null, 'habits 非数组必须返回 null');
  const min = fake6.LB.normalizeState({ habits: [], tasks: [] });
  assert.ok(min !== null && typeof min === 'object', '最小合法样本 { habits: [], tasks: [] } 必须返回对象');
});

test('normalizeState 未 bind 必须抛错且提示 LB.bind', () => {
  const fake7 = {};
  new Function('window', src)(fake7);
  assert.throws(() => fake7.LB.normalizeState({ habits: [], tasks: [] }), /LB\.bind 未调用/,
    '未 bind 就调用必须抛错，不许静默降级');
});
