// 阶段 4 批 D-a（R5 断言）：渲染 / 统计层不许直读带墓碑的 9 类数组。
//
// 为什么要有这个测试：墓碑（deletedAt）只对「从入口取数据」的代码生效。
// 谁在渲染里直读 state.tasks，谁就会把删掉的记录画出来——而且不会报错，
// 只会在三个月后被人「顺手优化」时悄悄回来。
//
// 规则：
//   1. 读数据 → 必须走 aliveXxx()（index.html 里 9 个入口）或 LB.alive.xxx()（L4）；
//   2. 允许直读的只有三类，且必须能从行内看出来：
//      a) 写路径（push / splice / unshift / shift / pop / sort / reverse / 整体赋值）；
//      b) 按 id 找回某一条做删除 / 撤销（find / findIndex / some / 下标取回）；
//      c) 入口自己的实现（aliveList(state.x)）、数组长度用作插入位置；
//      存疑的写一条 `direct-read-ok: 理由` 注释，测试会把它单独列出来供审。
//   3. 违规 → 退出码 1，并在报告里给出文件:行号。
import fs from 'node:fs';

const KEYS = ['habits', 'tasks', 'meds', 'weights', 'essays', 'countdowns', 'cravings', 'packs', 'notices'];
const FILES = ['index.html'].concat(
  ['task', 'habit', 'health', 'stats', 'calendar', 'notice', 'notify', 'essay', 'money', 'move', 'quit', 'water', 'breathe']
    .map(n => 'assets/ui/' + n + '.js')
    .filter(f => fs.existsSync(f))
);

const KEY_RE = new RegExp('(?:LB\\.)?state\\.(' + KEYS.join('|') + ')\\b');
const ENTRANCE_RE = /aliveList\(state\./;              // 入口实现本身
const WRITE_RE = /\.(push|splice|unshift|shift|pop|sort|reverse)\(|(?:LB\.)?state\.\w+\s*=(?!=)|soft(?:Del|DelWhere|Restore)\(/;
const BYID_RE = /\.(find|findIndex|some)\(|\[\w+\]/;   // 按 id / 下标取回单条
const LEN_OK_RE = /insertAt|Math\.min\(/;              // 长度只用来算插入位置
const ANNOT_RE = /direct-read-ok:\s*\S/;

let violations = [];
let annotated = [];
let readSites = 0;

/* 反向陷阱：入口返回的是**新数组**，往里 push/splice 等于往空气里写。
   这类写必须落回原数组（state.x），否则「新建了但刷新就没了」。 */
const WRITE_THROUGH_ENTRANCE = /(?:LB\.alive\.\w+\(\)|alive(?:List|Habits|Tasks|Meds|Weights|Essays|Countdowns|Cravings|Packs|Notices)\([^)]*\))\s*\.(?:push|splice|unshift|shift|pop|sort|reverse)\(/;

FILES.forEach(function (file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach(function (line, i) {
    const tag = (file + ':' + (i + 1)).padEnd(34);
    if (WRITE_THROUGH_ENTRANCE.test(line)) {
      violations.push(tag + '往入口返回的新数组里写（写不进去）：' + line.trim().slice(0, 90));
      return;
    }
    if (!KEY_RE.test(line)) return;
    readSites++;
    if (ENTRANCE_RE.test(line)) return;
    if (WRITE_RE.test(line) || BYID_RE.test(line)) return;
    if (LEN_OK_RE.test(line) && /\.length/.test(line)) return;
    if (ANNOT_RE.test(line)) { annotated.push(tag + line.trim().slice(0, 90)); return; }
    violations.push(tag + line.trim().slice(0, 120));
  });
});

const entranceCount = KEYS.length;
console.log('入口：' + entranceCount + ' 个（aliveHabits / aliveTasks / aliveMeds / aliveWeights / aliveEssays /' +
  ' aliveCountdowns / aliveCravings / alivePacks / aliveNotices）+ L4 侧 LB.alive.*');
console.log('扫描：' + FILES.length + ' 个文件、涉及 9 类数组的行 ' + readSites + ' 处');
if (annotated.length) {
  console.log('\n带 direct-read-ok 注释的直读（需人工复核）：' + annotated.length + ' 处');
  annotated.forEach(function (s) { console.log('  ' + s); });
}
if (violations.length) {
  console.log('\n违规直读：' + violations.length + ' 处');
  violations.forEach(function (s) { console.log('  FAIL ' + s); });
  console.log('\n结果：渲染层仍直读带墓碑的数组，判红。');
  process.exit(1);
}
console.log('\n结果：渲染 / 统计层没有绕过入口的直读。');
