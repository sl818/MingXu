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
