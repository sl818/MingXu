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
