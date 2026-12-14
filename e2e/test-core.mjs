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
    normalizeNavOrder: arr,
    /* 阶段 4 批 E1：新增顶层字段的归一键。repairBackup / normalizeState 的 deps
       解构都要它，漏了会在调用时抛 TypeError（本批首轮 --full 就是这么红的）。 */
    normalizeTodayLayout: raw => (raw && typeof raw === 'object' && !Array.isArray(raw))
      ? { hidden: Array.isArray(raw.hidden) ? raw.hidden.slice() : [],
          size: (raw.size && typeof raw.size === 'object') ? Object.assign({}, raw.size) : {} }
      : { hidden: [], size: {} }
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

/* 阶段 2 批 4：repairBackup 的 26 个依赖。其中 19 个复用 normDeps()，
   新增的 7 个在这里按「够用」实现——fmt 必须与 parseD 互逆，
   否则 dateStr() 会把合法日期判成非法并清空，用例就测不出真实行为。 */
function backupDeps() {
  const pad = n => String(n).padStart(2, '0');
  let seq = 0;
  return Object.assign(fullDeps(), {
    fmt: d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    TAGS: { '健康': '#2f7d5c', '生活': '#8a6524', '工作': '#9a5a2f', '学习': '#6b5b8e', '其他': '#6f7468' },
    STATUS: { todo: '未开始', doing: '进行中', done: '已完成', cancelled: '已取消' },
    PINNED_IDS: ['h_med', 'h_water'],
    normalizeModules: raw => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}),
    SCHEMA_VERSION: 6,
    uid: () => 'bk' + (++seq)
  });
}

test('repairBackup 正常还原：导出备份形状 → 带 version / schemaVersion，habits 每条都有 id', () => {
  const fake8 = {};
  new Function('window', src)(fake8);
  fake8.LB.bind(backupDeps());
  const data = {
    habits: [{ id: 'h1', name: '喝水', type: 'build', target: 8, unit: '杯', icon: '💧' }],
    tasks: [{ id: 't1', title: '写周报', status: 'todo', tag: '工作', priority: '普通', due: '2026-12-10' }],
    checks: { '2026-12-09': { h1: 1 } },
    money: { debts: [], log: [] }
  };
  const r = fake8.LB.repairBackup(data);
  assert.strictEqual(r.version, 2, '还原结果必须带 version=2');
  assert.strictEqual(r.schemaVersion, 6, 'schemaVersion 应取 SCHEMA_VERSION');
  assert.strictEqual(r.habits.length, 1, '名称非空的习惯应保留');
  assert.ok(r.habits.every(h => typeof h.id === 'string' && h.id), '每条 habits 都必须有 id');
  assert.strictEqual(r.habits[0].id, 'h1', '合法 id 应原样保留');
  assert.deepStrictEqual(r.checks, data.checks, 'checks 应经 normalizeChecks 原样带过');
  assert.strictEqual(r.money, data.money, 'money 应经 normalizeMoney 原样带过');
});

test('repairBackup 旧备份缺字段：其余顶层键补成空结构，未知键原样带过', () => {
  const fake9 = {};
  new Function('window', src)(fake9);
  fake9.LB.bind(backupDeps());
  let r;
  assert.doesNotThrow(() => {
    r = fake9.LB.repairBackup({ habits: [], tasks: [], customKey: { keep: 1 } });
  }, '缺字段的旧备份不应抛错');
  assert.deepStrictEqual(r.checks, {}, 'checks 缺省应为空对象');
  assert.deepStrictEqual(r.moods, {}, 'moods 缺省应为空对象');
  assert.deepStrictEqual(r.doses, {}, 'doses 缺省应为空对象');
  assert.deepStrictEqual(r.modules, {}, 'modules 缺省应为空对象');
  assert.deepStrictEqual(r.money, {}, 'money 缺省应为空对象');
  assert.deepStrictEqual(r.notifyLog, { items: [] }, 'notifyLog 缺省应走规范化并补空流水');
  assert.deepStrictEqual(r.cravings, [], 'cravings 缺省应为空数组');
  assert.deepStrictEqual(r.countdowns, [], 'countdowns 缺省应为空数组');
  assert.deepStrictEqual(r.customKey, { keep: 1 },
    '不认识的顶层键必须原样带过（兜底：以后再加顶层字段也不会被吃掉）');
});

test('repairBackup 空对象：返回骨架对象且不抛错', () => {
  const fake10 = {};
  new Function('window', src)(fake10);
  fake10.LB.bind(backupDeps());
  let r;
  assert.doesNotThrow(() => { r = fake10.LB.repairBackup({}); }, '空对象不应抛错');
  assert.strictEqual(r.version, 2, '骨架也必须带 version=2');
  assert.strictEqual(r.view, 'today', 'view 必须重置为 today');
  assert.deepStrictEqual(r.habits, [], 'habits 应为空数组');
  assert.deepStrictEqual(r.tasks, [], 'tasks 应为空数组');
  assert.deepStrictEqual(r.meds, [], 'meds 应为空数组');
  assert.deepStrictEqual(r.weights, [], 'weights 应为空数组');
  assert.deepStrictEqual(r.essays, [], 'essays 应为空数组');
});

/* ============================================================
   阶段 3 批 1：可写绑定的三条机制用例（10 → 13）
   ------------------------------------------------------------
   判据一律落在**宿主变量**上，不断言 D 自己的属性：
   Object.assign 把 accessor 拍平成数据属性之后，D 上照样能读到那个值、
   写 D 也「看起来成功」，断言 D 的用例在坏实现下永远是绿的。
   ============================================================ */

test('可写绑定：setter 回写到宿主（不是写进 D）', () => {
  const fake = {};
  new Function('window', src)(fake);
  const host = { view: 'today' };
  fake.LB.bind({
    get view() { return host.view; },
    set view(v) { host.view = v; }
  });
  fake.LB.view = 'essay';
  assert.strictEqual(host.view, 'essay', '写 LB.view 必须回写宿主变量，而不是只在 D/LB 上留一个影子值');
});

test('可写绑定：只给 getter 时不回写宿主（判别力）', () => {
  const fake = {};
  new Function('window', src)(fake);
  const host = { view: 'today' };
  fake.LB.bind({ get view() { return host.view; } });
  const desc = Object.getOwnPropertyDescriptor(fake.LB, 'view');
  assert.ok(desc && typeof desc.get === 'function', 'LB.view 应是 bind 逐字复制的 getter');
  assert.strictEqual(desc.set, undefined, '没注入 setter 时不许凭空造一个 setter');
  assert.throws(() => { fake.LB.view = 'essay'; }, TypeError,
    '严格模式下写「只有 getter」的 accessor 必须抛 TypeError，不许静默吞掉');
  assert.strictEqual(host.view, 'today', '没有 setter 时宿主不许被改');
});

test('可写绑定：二次 bind 累积，前 35 键仍在且可读', () => {
  const fake = {};
  new Function('window', src)(fake);
  fake.LB.bind(backupDeps());   /* 35 键：含 SCHEMA_VERSION = 6 */
  fake.LB.bind(stubDeps());     /* 只 5 键，且与前一组的键部分重叠 */
  const r = fake.LB.repairBackup({});
  assert.strictEqual(r.schemaVersion, 6,
    '二次 bind 后 SCHEMA_VERSION 仍应可读：D 是同一个对象，逐键覆盖、其余保留');
});
