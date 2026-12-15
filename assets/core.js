(function (w) {
  'use strict';
  /* 阶段 2：数据函数抽取。批 2 搬入 mergeStates，批 3 搬入 normalizeState，批 4 搬入 repairBackup。
     依赖由 index.html 通过 bind 注入；D 是累积容器，三个实现共用一份。 */

  let mergeStatesImpl = null;
  let normalizeStateImpl = null;
  let repairBackupImpl = null;

  function makeMergeStates(deps) {
    const { isPlainObject, mergeMoveModule, MODULE_KEYS, notifyLogMerge, mergeById } = deps;
    return function mergeStates(remote, local) {
      /* ↓↓↓ 原 index.html:2331–2595 的函数体，逐字照搬 ↓↓↓ */
    if (!remote || typeof remote !== 'object') return local;
    if (!local || typeof local !== 'object') return remote;
    const out = Object.assign({}, remote);

    /* ===== 墓碑与时间戳口径（阶段 4 批 D-a · B1/B2） =====
       9 类可删实体一律用**毫秒数字**记 deletedAt / updatedAt：
       与 habits / meds / countdowns 既有的 Number(updatedAt) 口径一致。
       运动模块那套是 ISO 字符串、走 mergeMoveModule，两套别混用。
       墓碑保留 30–90 天（沿用 move 模块「30 天后清理」的约定），
       清理逻辑不在本批，字段与口径先落在这里。 */
    /* 时间戳归一：9 类实体统一存**毫秒数字**，但导入的备份、以及运动模块
       （move.js 用 toISOString()）的旧数据可能是 ISO 字符串。
       Number('2026-10-24T…') = NaN，若只认 Number 就会把「有墓碑」读成
       「没墓碑」→ 删除被另一端的旧副本复活。所以 Number 失败后回落 Date.parse。 */
    const numTs = function (v) {
      const n = Number(v);
      if (isFinite(n) && n > 0) return Math.round(n);
      const p = Date.parse(String(v || ''));
      return isFinite(p) && p > 0 ? p : 0;
    };
    /* 墓碑优先：任一端带 deletedAt 就取墓碑较晚的那份整条，deletedAt 只增不减。
       平手取云端，与「老数据云端为主」同一条确定性规则。
       返回 null 表示两边都没墓碑，交给各实体自己的策略。 */
    function tombPick(r, l) {
      const rd = numTs(r && r.deletedAt), ld = numTs(l && l.deletedAt);
      if (!rd && !ld) return null;
      const win = ld > rd ? l : r;
      const dt = Math.max(rd, ld);
      const picked = Object.assign({}, win, { deletedAt: dt });
      picked.updatedAt = Math.max(numTs(win.updatedAt), dt);
      return picked;
    }

    // 数组类：按 id 并集合并（本地新增补入；软删除墓碑优先，其余按各实体策略）
    ['habits', 'tasks', 'meds', 'weights', 'essays'].forEach(function (key) {
      const r = Array.isArray(remote[key]) ? remote[key] : [];
      const l = Array.isArray(local[key]) ? local[key] : [];
      const map = {};
      r.forEach(function (item) { if (item && item.id && !map[item.id]) map[item.id] = item; });
      l.forEach(function (item) {
        if (!item || !item.id) return;
        if (!map[item.id]) {
          map[item.id] = item;
          return;
        }
        const cur = map[item.id];
        /* 归档标记只增不减（口径不变，但不再在原地改远端对象） */
        const arch = (!cur.archivedAt && item.archivedAt) ? item.archivedAt : (cur.archivedAt || '');
        /* B1：墓碑优先，且只增不减 */
        const tomb = tombPick(cur, item);
        if (tomb) {
          if (arch && !tomb.archivedAt) tomb.archivedAt = arch;
          map[item.id] = tomb;
          return;
        }
        if (key === 'habits') {
          /* 小习惯 2.0：习惯也按 updatedAt 判新旧。老数据两边都是 0 时
             仍走「云端为主」，不因改规则而翻动历史。 */
          const hlu = numTs(item.updatedAt);
          const hru = numTs(cur.updatedAt);
          const merged = (hlu > hru) ? Object.assign({}, cur, item) : Object.assign({}, cur);
          if (arch) merged.archivedAt = arch;
          map[item.id] = merged;
          return;
        }
        if (key === 'meds') {
          /* 以前这里是「整条以云端为准」，结果本地刚改的名字、刚登记的库存都会被丢弃。
             现在按 updatedAt 判断谁更新：新的一侧整体胜出，归档标记只增不减，
             库存基线额外比一次登记时间（它可能来自另一个更晚的显式登记）。 */
          const lu = numTs(item.updatedAt);
          const ru = numTs(cur.updatedAt);
          const pickLocal = lu > ru;
          const newer = pickLocal ? item : cur;
          const older = pickLocal ? cur : item;
          const out2 = Object.assign({}, newer);
          if (!out2.archivedAt && older.archivedAt) out2.archivedAt = older.archivedAt;
          const nt = Date.parse(out2.stockBaseAt || '') || 0;
          const ot = Date.parse(older.stockBaseAt || '') || 0;
          if (older.stockBase !== undefined && ot > nt) {
            out2.stockBase = older.stockBase;
            out2.stockBaseAt = older.stockBaseAt;
            out2.stockReview = older.stockReview;
          }
          map[item.id] = out2;
          return;
        }
        if (key === 'tasks') {
          /* v276：任务评论按 id 并集（评论是追加型用户内容，云端为主 + 本地补入，去重后按 at 排序）。
             D-a/B2：任务其余字段从「硬编码云端为主」改为按 updatedAt 判新旧
             （本地更晚 → 本地整条胜出；两边都是 0 → 仍云端为主；平手 → 云端为主）。 */
          const rc = Array.isArray(cur.comments) ? cur.comments : [];
          const lc = Array.isArray(item.comments) ? item.comments : [];
          const seen = {};
          const mergedCm = [];
          rc.forEach(function (c) { if (c && c.id && !seen[c.id]) { seen[c.id] = 1; mergedCm.push(c); } });
          lc.forEach(function (c) { if (c && c.id && !seen[c.id]) { seen[c.id] = 1; mergedCm.push(c); } });
          mergedCm.sort(function (a, b) {
            return String(a.at || '').localeCompare(String(b.at || '')) || String(a.id || '').localeCompare(String(b.id || ''));
          });
          const winner = numTs(item.updatedAt) > numTs(cur.updatedAt) ? item : cur;
          const mergedT = Object.assign({}, winner, { comments: mergedCm });
          if (arch) mergedT.archivedAt = arch;
          map[item.id] = mergedT;
          return;
        }
        /* weights / essays：D-a/B2 新增分支。以前没有分支 = 整条云端为主，
           本地刚改的体重 / 正文会被另一端的旧快照盖回去。 */
        const wWinner = numTs(item.updatedAt) > numTs(cur.updatedAt) ? item : cur;
        const mergedW = Object.assign({}, wWinner);
        if (arch) mergedW.archivedAt = arch;
        map[item.id] = mergedW;
      });
      out[key] = Object.keys(map).map(function (k) { return map[k]; });
    });


    /* 打卡/用药：按天合并，但两者层级不同，必须分开处理——
       checks 是 {日期: {习惯id: 次数}}，次数取较大值；
       doses  是 {日期: {药品id: {时段: 记录}}}，要多走一层按时段并集。
       以前两者用同一段代码，doses 里 Number({}) 得到 NaN → 0，
       合并一次就会把当天整瓶药的服药记录压成 0（这是「用药数据突然没了」的元凶）。 */
    function mergeByDay(remoteMap, localMap) {
      const r = isPlainObject(remoteMap) ? remoteMap : {};
      const l = isPlainObject(localMap) ? localMap : {};
      const merged = Object.assign({}, r);
      Object.keys(l).forEach(function (day) {
        if (!isPlainObject(merged[day]) || !isPlainObject(l[day])) {
          if (!merged[day]) merged[day] = l[day];
          return;
        }
        const m = Object.assign({}, merged[day]);
        Object.keys(l[day]).forEach(function (k) {
          const lv = l[day][k];
          const rv = m[k];
          if (isPlainObject(lv)) {
            /* 时段级并集（doses）：两边都有的时段取本地那份，其余保留云端 */
            m[k] = Object.assign({}, isPlainObject(rv) ? rv : {}, lv);
          } else {
            /* 次数（checks）：只增不减 */
            m[k] = Math.max(Number(rv) || 0, Number(lv) || 0);
          }
        });
        merged[day] = m;
      });
      return merged;
    }
    out.checks = mergeByDay(remote.checks, local.checks);
    out.doses = mergeByDay(remote.doses, local.doses);
    /* 未完成标记是 0/1，逐键取大与 checks 同构，直接复用同一段 */
    out.skips = mergeByDay(remote.skips, local.skips);

    // 心情：按日期合并，本地优先（最后心情）
    out.moods = Object.assign({}, isPlainObject(remote.moods) ? remote.moods : {}, isPlainObject(local.moods) ? local.moods : {});

    // 随记
    out.notes = Object.assign({}, isPlainObject(remote.notes) ? remote.notes : {}, isPlainObject(local.notes) ? local.notes : {});

    /* 戒烟事件：按 id 去重并集。
       单独一段，不并进上面的 events——events 按 at|id|delta 判重，
       事件流没有 delta，套那个键会让同一秒的两条互相顶掉。
       D-a/B1：改成「按 id 建 map + 墓碑优先」——原来纯 concat 时，
       本地删掉（带墓碑）的那条会被云端的旧副本顶回来。 */
    const rCr = Array.isArray(remote.cravings) ? remote.cravings : [];
    const lCr = Array.isArray(local.cravings) ? local.cravings : [];
    const crMap = {};
    rCr.forEach(function (e) { if (e && e.id && !crMap[e.id]) crMap[e.id] = e; });
    lCr.forEach(function (e) {
      if (!e || !e.id) return;
      const cur = crMap[e.id];
      if (!cur) { crMap[e.id] = e; return; }
      const tomb = tombPick(cur, e);
      if (tomb) crMap[e.id] = tomb;
    });
    out.cravings = Object.keys(crMap).map(function (k) { return crMap[k]; });
    out.cravings.sort(function (a, b) { return Number(a.t) - Number(b.t); });

    /* 买烟记录：按 id 去重并集。跟 cravings 一样单独一段——
       它有自己的时间轴（at），套 events 的判重键会互相顶掉。 */
    const rPk = Array.isArray(remote.packs) ? remote.packs : [];
    const lPk = Array.isArray(local.packs) ? local.packs : [];
    const pkMap = {};
    rPk.forEach(function (p) { if (p && p.id && !pkMap[p.id]) pkMap[p.id] = p; });
    lPk.forEach(function (p) {
      if (!p || !p.id) return;
      const cur = pkMap[p.id];
      if (!cur) { pkMap[p.id] = p; return; }
      /* D-a/B1：墓碑优先（原来纯 concat，本地删掉的那包会被云端旧副本复活） */
      const tomb = tombPick(cur, p);
      if (tomb) { pkMap[p.id] = tomb; return; }
      /* cf（末支确认）是「设一次就不再变」的字段，云端那条可能是确认之前存的。
         所以只要本地有值、云端没有，就补回去——不然确认一次白确认。
         D-a/R3：改成克隆补字段，**不再整条重建**：原来那版白名单式重建
         会把 deletedAt / updatedAt 这类新增字段一起丢掉。 */
      if (Number(p.cf) && !Number(cur.cf)) {
        pkMap[p.id] = Object.assign({}, cur, { cf: p.cf });
      }
    });
    out.packs = Object.keys(pkMap).map(function (k) { return pkMap[k]; });
    /* at 主键 + id 次键：同一分钟买两包时，两端算出来的顺序必须完全一致，
       否则「哪包在抽」会两台设备各说各话。 */
    out.packs.sort(function (a, b) {
      return (Number(a.at) - Number(b.at)) || String(a.id).localeCompare(String(b.id));
    });

    /* 自定义通知：按 id 去重并集。跟 packs 一样的做法——
       注释里原来承认「只在一端删掉」会被另一端合并回来；D-a/B1 起
       删除改为写墓碑，这里墓碑优先，删掉的不再被合回来。 */
    const rNo = Array.isArray(remote.notices) ? remote.notices : [];
    const lNo = Array.isArray(local.notices) ? local.notices : [];
    const noMap = {};
    rNo.forEach(function (n) { if (n && n.id && !noMap[n.id]) noMap[n.id] = n; });
    lNo.forEach(function (n) {
      if (!n || !n.id) return;
      const cur = noMap[n.id];
      if (!cur) { noMap[n.id] = n; return; }
      const tomb = tombPick(cur, n);
      if (tomb) noMap[n.id] = tomb;
    });
    out.notices = Object.keys(noMap).map(function (k) { return noMap[k]; });

    /* 倒数日：按 id 去重并集。v313 起条目带 updatedAt —— 两端都有这条时取较新的整条，
       否则本端刚改的颜色 / 分类 / 置顶会被另一端的旧快照盖回去。
       老条目没有 updatedAt（= 0）时仍是「云端为主」，不因改规则翻动历史。
       D-a/B1：墓碑优先（原来只比 updatedAt，删掉的条目会被旧副本带回来）。 */
    const rCd = Array.isArray(remote.countdowns) ? remote.countdowns : [];
    const lCd = Array.isArray(local.countdowns) ? local.countdowns : [];
    const cdMap = {};
    rCd.forEach(function (n) { if (n && n.id) cdMap[n.id] = n; });
    lCd.forEach(function (n) {
      if (!n || !n.id) return;
      const cur = cdMap[n.id];
      if (!cur) { cdMap[n.id] = n; return; }
      const tomb = tombPick(cur, n);
      if (tomb) { cdMap[n.id] = tomb; return; }
      if (numTs(n.updatedAt) > numTs(cur.updatedAt)) cdMap[n.id] = n;
    });
    out.countdowns = Object.keys(cdMap).map(function (k) { return cdMap[k]; });
    out.countdowns.sort(function (a, b) {
      return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
    });



    // 打卡日志：去重并集
    const rEv = Array.isArray(remote.events) ? remote.events : [];
    const lEv = Array.isArray(local.events) ? local.events : [];
    const seen = {};
    rEv.forEach(function (ev) { seen[String(ev.at) + '|' + String(ev.id) + '|' + String(ev.delta)] = true; });
    const extra = lEv.filter(function (ev) { return !seen[String(ev.at) + '|' + String(ev.id) + '|' + String(ev.delta)]; });
    out.events = rEv.concat(extra);

    /* 常驻卡顺序是「一整份偏好」，不能按 id 并集合并——两端各排一次，
       并集会拼出一个两边交错的顺序，谁看都不对。只比 cardOrderAt，
       新的那份整体覆盖；两边都是 0 就保持远端（即默认顺序）。 */
    const lOAt = Number(local.cardOrderAt) || 0;
    const rOAt = Number(remote.cardOrderAt) || 0;
    if (lOAt > rOAt) {
      out.cardOrder = Array.isArray(local.cardOrder) ? local.cardOrder.slice() : [];
      out.cardOrderAt = lOAt;
    }
    /* 清债：集合按 id 并集（同 packs / cravings），单值字段比 moneyAt 取新的。
       代价和别处一样：只在一端删掉的记录会被另一端合回来。 */
    const lM = local.money && typeof local.money === 'object' ? local.money : null;
    const rM = remote.money && typeof remote.money === 'object' ? remote.money : null;
    if (lM || rM) {
      const lm = lM || {}, rm = rM || {};
      const merged = Object.assign({}, rm, lm);
      ['debts', 'log', 'snowflakes', 'incomes', 'cats', 'spends'].forEach(function (k) {
        merged[k] = mergeById(Array.isArray(rm[k]) ? rm[k] : [], Array.isArray(lm[k]) ? lm[k] : []);
      });
      const lK = Number(local.moneyAt) || 0;
      const rK = Number(remote.moneyAt) || 0;
      /* 单值设置（加速钱 / 策略 / 起始月 / 提醒）只认更新的那一端 */
      if (rK > lK) {
        ['extra', 'strategy', 'customOrder', 'startYM', 'notify'].forEach(function (k) {
          if (rm[k] !== undefined) merged[k] = rm[k];
        });
      }
      out.money = merged;
      out.moneyAt = Math.max(lK, rK);
    }
    /* 常驻模块：**逐个模块**比 updatedAt 取新，不做整块覆盖。
       整块取新会让「A 端改喝水、B 端改运动」互相吃掉对方的改动。 */
    const lMods = (local.modules && typeof local.modules === 'object') ? local.modules : null;
    const rMods = (remote.modules && typeof remote.modules === 'object') ? remote.modules : null;
    if (lMods || rMods) {
      const lm2 = lMods || {}, rm2 = rMods || {};
      const mergedMods = {};
      /* v313：倒数日开关也走「按 updatedAt 取较新」——不加进来它会被下面的
         「未知识原样带过」按远端优先处理，本端关掉之后同步又被改回开启。 */
      MODULE_KEYS.concat(['countdown']).forEach(function (k) {
        const a = rm2[k], b = lm2[k];
        if (!isPlainObject(a) && !isPlainObject(b)) return;
        if (!isPlainObject(a)) { mergedMods[k] = b; return; }
        if (!isPlainObject(b)) { mergedMods[k] = a; return; }
        /* v198：运动模块按 id 逐条合并（记录有墓碑，整块取新会丢数据） */
        if (k === 'move') { mergedMods[k] = mergeMoveModule(a, b); return; }
        const at = Date.parse(String(a.updatedAt || '')) || 0;
        const bt = Date.parse(String(b.updatedAt || '')) || 0;
        mergedMods[k] = bt > at ? b : a;
      });
      /* 不认识的模块键原样带过（与 repairBackup 的兜底思路一致） */
      [rm2, lm2].forEach(function (src) {
        Object.keys(src).forEach(function (k) {
          if (typeof mergedMods[k] === 'undefined') mergedMods[k] = src[k];
        });
      });
      out.modules = mergedMods;
      out.modulesAt = Math.max(Number(local.modulesAt) || 0, Number(remote.modulesAt) || 0);
      /* v209：modulePrefs（用药停用）—— 单值按 at 取较新的那份状态 */
      const lMp = isPlainObject(local.modulePrefs) ? local.modulePrefs.meds : null;
      const rMp = isPlainObject(remote.modulePrefs) ? remote.modulePrefs.meds : null;
      const lAt = lMp ? Number(lMp.at) || 0 : -1;
      const rAt = rMp ? Number(rMp.at) || 0 : -1;
      out.modulePrefs = { meds: (lAt >= rAt ? lMp : rMp) || { on: true, at: 0 } };
    }
    /* 导航顺序同理：整份覆盖，绝不按 key 并集（并集会拼出两端交错的顺序） */
    const lNAt = Number(local.navOrderAt) || 0;
    const rNAt = Number(remote.navOrderAt) || 0;
    if (lNAt > rNAt) {
      out.navOrder = Array.isArray(local.navOrder) ? local.navOrder.slice() : [];
      out.navOrderAt = lNAt;
    }
    /* 今日页版式偏好：同 cardOrder，**整份覆盖 + At 比较，绝不按 id 并集**
       （hidden 是「一份完整的隐藏清单」，并集会拼出两端交错的偏好）。
       **必须深拷贝**：navOrder 能用 .slice() 是因为它是数组；todayLayout 是对象，
       直接赋引用会让 out 与 local 共享 hidden/size，后续任何 mutate 都污染源对象。 */
    const lTLAt = Number(local.todayLayoutAt) || 0;
    const rTLAt = Number(remote.todayLayoutAt) || 0;
    if (lTLAt > rTLAt) {
      const src = (local.todayLayout && typeof local.todayLayout === 'object')
        ? local.todayLayout : { hidden: [], order: [], size: {}, span: {} };
      out.todayLayout = JSON.parse(JSON.stringify(src));
      out.todayLayoutAt = lTLAt;
    }

    // 身体档案
    out.bodyProfile = Object.assign({}, remote.bodyProfile || {}, local.bodyProfile || {});

    /* v304：站内通知流水（新顶层字段，三处同步之三）。
       条目按 id 并集，readAt / doneAt 取较晚（Q6-B）——已读状态同步云端后，
       两端各读一部分也不会互相把对方的「已读」抹掉。 */
    out.notifyLog = notifyLogMerge(remote.notifyLog, local.notifyLog);

    return out;
      /* ↑↑↑ 到此为止 ↑↑↑ */
    };
  }

  function mergeStates(remote, local) {
    if (!mergeStatesImpl) throw new Error('LB.bind 未调用：mergeStates 的依赖尚未注入');
    return mergeStatesImpl(remote, local);
  }

  function makeNormalizeState(deps) {
    const { parseD, uid, PRIO, PRIO_MIGRATE, seedState, normalizeBodyProfile,
            normalizeWeightRecord, normalizeEssayRecord, isPlainObject, ensureModules,
            normalizeChecks, normalizeSkips, normalizeCravings, normalizePacks,
            normalizeMoods, normalizeNotices, normalizeCountdowns, migrateState,
            notifyLogNorm, normalizeCardOrder, normalizeMoney, schedOf,
            sanitizeNotifyPlan, normalizeNavOrder, normalizeTodayLayout } = deps;
    return function normalizeState(data) {
      /* ↓↓↓ 原 index.html:1542–1664 的函数体，逐字照搬 ↓↓↓ */
    if (!data || typeof data !== 'object' || !Array.isArray(data.habits) || !Array.isArray(data.tasks)) return null;
    data.habits = data.habits.filter(h => h && typeof h === 'object');
    data.habits.forEach(h => {
      h.archivedAt = h.archivedAt ? String(h.archivedAt) : (h.archived === true ? new Date().toISOString() : '');
      h.notify = h.notify !== false;
      h.notifyFreq = ['daily', 'weekly', 'monthly'].indexOf(h.notifyFreq) >= 0 ? h.notifyFreq : 'daily';
      const nwd = Number(h.notifyWeekday);
      h.notifyWeekday = (nwd >= 0 && nwd <= 6) ? Math.round(nwd) : 1;
      const nmd = Number(h.notifyMonthday);
      h.notifyMonthday = (nmd >= 1 && nmd <= 31) ? Math.round(nmd) : 1;
      h.notifyNote = String(h.notifyNote || '');
      /* 截止时刻只对「保持 × 单次目标」有意义，其他类型/多目标一律清空 */
      const dl = String(h.deadline || '');
      h.deadline = (h.type === 'build' && !h.med && (Number(h.target) || 1) <= 1
        && /^([01]\d|2[0-3]):[0-5]\d$/.test(dl)) ? dl : '';
      /* 小习惯 2.0：节奏字段。老数据没有这个键就不写，
         schedOf() 缺省会按 daily 处理，因此不需要迁移。 */
      if (h.sched && typeof h.sched === 'object') h.sched = schedOf(h);
      /* 通知计划：结构校验，无此键不写（老数据零迁移，三处同步之二） */
      if (h.notifyPlan && typeof h.notifyPlan === 'object') {
        const npS = sanitizeNotifyPlan(h.notifyPlan);
        if (npS) h.notifyPlan = npS; else delete h.notifyPlan;
      }
      const hu = Number(h.updatedAt);
      h.updatedAt = (isFinite(hu) && hu > 0) ? hu : 0;
      /* D-a/B1：墓碑用毫秒数字（与 updatedAt 同口径）；老数据没有就不写 */
      if (h.deletedAt !== undefined) {
        const hd = Number(h.deletedAt);
        h.deletedAt = (isFinite(hd) && hd > 0) ? hd : 0;
      }
    });
    data.tasks = data.tasks.filter(t => t && typeof t === 'object');
    data.tasks.forEach(t => {
      t.repeat = t.repeat === 'monthly' ? 'monthly' : 'none';
      t.repeatTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.repeatTime || '')) ? t.repeatTime : '20:00';
      /* 任务级渠道：复用 notifyPlan 清洗（v230），无此键不写 */
      if (t.notifyPlan && typeof t.notifyPlan === 'object') {
        const npT = sanitizeNotifyPlan(t.notifyPlan);
        if (npT && npT.channels) t.notifyPlan = { channels: npT.channels }; else delete t.notifyPlan;
      }
      const due = t.due && /^\d{4}-\d{2}-\d{2}$/.test(String(t.due)) ? parseD(t.due) : null;
      const wd = Number(t.repeatWeekday);
      const rd = Number(t.repeatDay);
      t.repeatWeekday = (wd >= 0 && wd <= 6) ? Math.round(wd) : (due ? due.getDay() : 0);
      t.repeatDay = (rd >= 1 && rd <= 31) ? Math.round(rd) : (due ? due.getDate() : 1);
      t.repeatNextId = String(t.repeatNextId || '');
      t.repeatFrom = String(t.repeatFrom || '');
      t.archivedAt = t.archivedAt ? String(t.archivedAt) : '';
      t.notify = t.notify !== false;
      t.notifyTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.notifyTime || '')) ? t.notifyTime : '09:00';
      t.notifyNote = String(t.notifyNote || '');
      /* v127 子任务：只留「有标题的对象」，顺便补 id 和布尔 done。
         老数据没有这个字段，补成空数组，界面上不显示进度条。 */
      if (!Array.isArray(t.subtasks)) t.subtasks = [];
      t.subtasks = t.subtasks.filter(function (x) {
        return x && typeof x === 'object' && String(x.title || '').trim() !== '';
      }).map(function (x) {
        return {
          id: String(x.id || uid()),
          title: String(x.title).slice(0, 80),
          done: !!x.done
        };
      });
      /* v276 任务评论：用户手写的过程记录，追加型；空文本丢弃，正文上限 2000 */
      if (!Array.isArray(t.comments)) t.comments = [];
      t.comments = t.comments.filter(function (x) {
        return x && typeof x === 'object' && String(x.text || '').trim() !== '';
      }).map(function (x) {
        return {
          id: String(x.id || uid()),
          text: String(x.text).slice(0, 2000),
          at: String(x.at || ''),
          updatedAt: String(x.updatedAt || '')
        };
      });
      /* 时间块：填了才在周视图里画真实色块，没填的落在「全天」行。
         时长按 15 分钟对齐，范围 15 分钟–12 小时；0 表示没设。 */
      t.startTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.startTime || '')) ? t.startTime : '';
      const tDur = Number(t.duration);
      t.duration = (isFinite(tDur) && tDur >= 15 && tDur <= 720) ? Math.round(tDur / 15) * 15 : 0;
      /* v246 抽屉：优先级 3→4 档迁移（低→普通、中→中等、高→非常紧急），未知值归「普通」 */
      if (!PRIO[t.priority] && PRIO_MIGRATE[t.priority]) t.priority = PRIO_MIGRATE[t.priority];
      if (!PRIO[t.priority]) t.priority = '普通';
      /* 开始日期：老数据缺省取创建日的日期部分，再退截止日；v287 起空串＝明确不设开始 */
      if (t.startDate === undefined || t.startDate === null) {
        const cd = String(t.createdAt || '').slice(0, 10);
        t.startDate = /^\d{4}-\d{2}-\d{2}$/.test(cd) ? cd
          : (/^\d{4}-\d{2}-\d{2}$/.test(String(t.due || '')) ? String(t.due) : '');
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t.startDate))) {
        t.startDate = '';
      }
      t.dueTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.dueTime || '')) ? String(t.dueTime) : '';
      /* D-a/B2/B1：任务级时间戳与墓碑（原地赋值，不重建，未知字段本来就会留下）。
         老数据没有这两个键就不写，保持原形状；B2 的写入点见 assets/ui/task.js。 */
      if (t.updatedAt !== undefined) {
        const tu = Number(t.updatedAt);
        t.updatedAt = (isFinite(tu) && tu > 0) ? tu : 0;
      }
      if (t.deletedAt !== undefined) {
        const td = Number(t.deletedAt);
        t.deletedAt = (isFinite(td) && td > 0) ? td : 0;
      }
    });
    if (Array.isArray(data.meds)) data.meds = data.meds.filter(m => m && typeof m === 'object');
    data.weights = Array.isArray(data.weights) ? data.weights.map(normalizeWeightRecord).filter(Boolean) : [];
    data.essays = Array.isArray(data.essays) ? data.essays.map(normalizeEssayRecord).filter(Boolean) : [];
    data.bodyProfile = normalizeBodyProfile(data.bodyProfile);
    if ((!data.bodyProfile.age || !data.bodyProfile.height) && data.weights.length) {
      const latestWeight = data.weights.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
      if (latestWeight && latestWeight.age && latestWeight.height) {
        data.bodyProfile = normalizeBodyProfile({ age: latestWeight.age, height: latestWeight.height });
      }
    }
    data.checks = normalizeChecks(data.checks, data.events);
    data.notes = isPlainObject(data.notes) ? data.notes : {};
    data.moods = normalizeMoods(data.moods);
    data.events = Array.isArray(data.events) ? data.events : [];
    data.cravings = normalizeCravings(data.cravings);
    data.skips = normalizeSkips(data.skips);
    data.packs = normalizePacks(data.packs);
    data.notices = normalizeNotices(data.notices);
    data.cardOrder = normalizeCardOrder(data.cardOrder);
    data.cardOrderAt = Math.max(0, Math.round(Number(data.cardOrderAt) || 0));
    data.money = normalizeMoney(data.money);
    data.moneyAt = Math.max(0, Math.round(Number(data.moneyAt) || 0));
    data.navOrder = normalizeNavOrder(data.navOrder);
    data.navOrderAt = Math.max(0, Math.round(Number(data.navOrderAt) || 0));
    /* v-E1：今日页版式偏好（新顶层字段，五处同步之二）。脏值必须在这里归一，
       否则 size 里的非法档位会被 E2 当成有效值读走。 */
    data.todayLayout = normalizeTodayLayout(data.todayLayout);
    data.todayLayoutAt = Math.max(0, Math.round(Number(data.todayLayoutAt) || 0));
    data.countdowns = normalizeCountdowns(data.countdowns);
    data.doses = isPlainObject(data.doses) ? data.doses : {};
    /* v304：站内通知流水（新顶层字段，三处同步之一）。老数据没有这个键 → 规范化成空流水 */
    data.notifyLog = notifyLogNorm(data.notifyLog);
    migrateState(data);
    /* 四个常驻模块（v170）：放在 migrateState 之后、Object.assign(seedState) 之前，
       这样「老数据只有 habits」时能从锚点提取，而 seedState 的默认值不会覆盖用户的配置。 */
    ensureModules(data);
    return Object.assign(seedState(), data);
      /* ↑↑↑ 到此为止 ↑↑↑ */
    };
  }

  function normalizeState(data) {
    if (!normalizeStateImpl) throw new Error('LB.bind 未调用：normalizeState 的依赖尚未注入');
    return normalizeStateImpl(data);
  }

  function makeRepairBackup(deps) {
    const { fmt, parseD, clamp, uid, TAGS, PRIO, PRIO_MIGRATE, STATUS, PINNED_IDS,
            normalizeBodyProfile, normalizeWeightRecord, normalizeEssayRecord, normalizeModules,
            normalizeChecks, normalizeCravings, normalizePacks, normalizeMoods, normalizeNotices,
            normalizeCountdowns, SCHEMA_VERSION, notifyLogNorm, normalizeCardOrder, normalizeMoney,
            schedOf, sanitizeNotifyPlan, normalizeNavOrder, normalizeTodayLayout } = deps;
    return function repairBackup(data) {
      /* ↓↓↓ 原 index.html:24012–24183 的函数体，逐字照搬 ↓↓↓ */
    const usedIds = new Set();
    const fixId = (prefix, raw) => {
      let id = String(raw == null ? '' : raw);
      if (!id || usedIds.has(id)) id = prefix + uid();
      usedIds.add(id);
      return id;
    };
    const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    const list = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object');
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const dateStr = v => {
      const s = String(v || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
      return fmt(parseD(s)) === s ? s : '';
    };

    const habits = list(data.habits)
      .filter(h => String(h.name || '').trim())
      .map(h => {
        const id = fixId('h_', h.id);
        return Object.assign({}, h, {
          id: id,
          name: String(h.name).trim().slice(0, 20),
          icon: String(h.icon || '✅').slice(0, 4),
          type: (h.type === 'quit' || h.type === 'smoke') ? h.type : 'build',
          target: clamp(parseInt(h.target, 10) || 1, 1, 99),
          unit: String(h.unit || '次').slice(0, 4),
          color: /^#[0-9a-f]{6}$/i.test(String(h.color || '')) ? String(h.color) : '#2f6f5e',
          note: String(h.note || '').slice(0, 40),
          pinned: PINNED_IDS.indexOf(id) >= 0,
          med: id === 'h_med',
          deadline: (String(h.type || 'build') === 'build' && (Number(h.target) || 1) <= 1
            && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h.deadline || ''))) ? String(h.deadline) : '',
          archivedAt: h.archivedAt ? String(h.archivedAt) : (h.archived === true ? new Date().toISOString() : ''),
          /* 小习惯 2.0：节奏只做结构校验，非法值归一成 daily 而不是抛错 */
          sched: (h.sched && typeof h.sched === 'object') ? schedOf(h) : undefined,
          notifyPlan: (h.notifyPlan && typeof h.notifyPlan === 'object')
            ? (sanitizeNotifyPlan(h.notifyPlan) || undefined) : undefined,
          updatedAt: (Number(h.updatedAt) > 0) ? Number(h.updatedAt) : 0
        });
      });

    const tasks = list(data.tasks)
      .filter(t => String(t.title || '').trim())
      .map(t => Object.assign({}, t, {
        id: fixId('t_', t.id),
        title: String(t.title).trim().slice(0, 80),
        note: String(t.note || '').slice(0, 300),
        status: has(STATUS, t.status) ? t.status : 'todo',
        tag: has(TAGS, t.tag) ? t.tag : '其他',
        priority: has(PRIO, t.priority) ? t.priority
          : (PRIO_MIGRATE[t.priority] || '普通'),
        startDate: (function (v) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return String(v);
          const cd = String(t.createdAt || '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(cd)) return cd;
          return dateStr(t.due);
        })(t.startDate),
        dueTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.dueTime || '')) ? String(t.dueTime) : '',
        due: dateStr(t.due),
        doneAt: dateStr(t.doneAt) || null,
        prevStatus: has(STATUS, t.prevStatus) ? t.prevStatus : '',
        repeat: t.repeat === 'monthly' ? 'monthly' : 'none',
        repeatTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t.repeatTime || '')) ? t.repeatTime : '20:00',
        repeatWeekday: (Number(t.repeatWeekday) >= 0 && Number(t.repeatWeekday) <= 6)
          ? Math.round(Number(t.repeatWeekday))
          : (dateStr(t.due) ? parseD(dateStr(t.due)).getDay() : 0),
        repeatDay: (Number(t.repeatDay) >= 1 && Number(t.repeatDay) <= 31)
          ? Math.round(Number(t.repeatDay))
          : (dateStr(t.due) ? parseD(dateStr(t.due)).getDate() : 1),
        repeatNextId: String(t.repeatNextId || ''),
        repeatFrom: String(t.repeatFrom || ''),
        comments: (Array.isArray(t.comments) ? t.comments : [])
          .filter(c => c && typeof c === 'object' && String(c.text || '').trim() !== '')
          .map(c => ({ id: String(c.id || uid()), text: String(c.text).slice(0, 2000),
                       at: String(c.at || ''), updatedAt: String(c.updatedAt || '') }))
      }));

    const meds = list(data.meds)
      .filter(m => String(m.name || '').trim())
      .map(m => Object.assign({}, m, {
        id: fixId('med_', m.id),
        name: String(m.name).trim().slice(0, 30)
      }));

    const weights = list(data.weights)
      .map(w => normalizeWeightRecord(w))
      .filter(Boolean)
      .map(w => Object.assign(w, { id: fixId('w_', w.id) }));

    const essays = list(data.essays)
      .map(e => normalizeEssayRecord(e))
      .filter(Boolean)
      .map(e => Object.assign(e, { id: fixId('e_', e.id) }));

    let bodyProfile = normalizeBodyProfile(data.bodyProfile);
    if ((!bodyProfile.age || !bodyProfile.height) && weights.length) {
      const latestWeight = weights.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
      if (latestWeight && latestWeight.age && latestWeight.height) {
        bodyProfile = normalizeBodyProfile({ age: latestWeight.age, height: latestWeight.height });
      }
    }

    const cleanChecks = normalizeChecks(data.checks, list(data.events));

    const cleanDoses = {};
    Object.keys(obj(data.doses)).forEach(d => {
      const day = data.doses[d];
      if (!dateStr(d) || !day || typeof day !== 'object' || Array.isArray(day)) return;
      const outDay = {};
      Object.keys(day).forEach(mid => {
        const slots = day[mid];
        if (!slots || typeof slots !== 'object' || Array.isArray(slots)) return;
        const outSlots = {};
        Object.keys(slots).forEach(slot => {
          const entry = slots[slot];
          if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot) && slot.indexOf('prn_') !== 0) return;
          if (entry && typeof entry === 'object' && !Array.isArray(entry)) outSlots[slot] = entry;
        });
        if (Object.keys(outSlots).length) outDay[mid] = outSlots;
      });
      if (Object.keys(outDay).length) cleanDoses[d] = outDay;
    });

    const cleanMoods = normalizeMoods(data.moods);

    /* v78 前这里是「白名单」：只列上面这 14 个字段，其余一概丢弃。
       v68 加进来的 cravings / packs、v71 的 notices、v75 的 cardOrder、v76 的 countdowns
       全都没同步进来——导入那一刻它们被静默丢掉，紧接着 save() 又把这份残缺的 state
       推上云端，等于把用户数据直接抹掉（导出是全量、导入是白名单，两边从来就不对称）。
       现在改成：已知的新字段显式 normalize，**其余不认识的顶层键原样带过**。
       多带一个无害字段的代价是零，漏记一次的代价是用户的数据。 */
    const out = {
      version: 2,
      schemaVersion: SCHEMA_VERSION,
      view: 'today',
      habits: habits,
      /* 模块配置：导入旧备份时 habits 里还有四条锚点，normalizeModules 会从它们提取 */
      modules: normalizeModules(data.modules, habits),
      modulesAt: Math.max(0, Math.round(Number(data.modulesAt) || 0)),
      checks: cleanChecks,
      notes: obj(data.notes),
      moods: cleanMoods,
      events: list(data.events),
      meds: meds,
      doses: cleanDoses,
      tasks: tasks,
      bodyProfile: bodyProfile,
      weights: weights,
      essays: essays,
      cravings: normalizeCravings(data.cravings),
      packs: normalizePacks(data.packs),
      notices: normalizeNotices(data.notices),
      /* v304：站内通知流水（新顶层字段，三处同步之二——漏这里导入备份会丢已读状态） */
      notifyLog: notifyLogNorm(data.notifyLog),
      countdowns: normalizeCountdowns(data.countdowns),
      cardOrder: normalizeCardOrder(data.cardOrder),
      cardOrderAt: Math.max(0, Math.round(Number(data.cardOrderAt) || 0)),
      money: normalizeMoney(data.money),
      moneyAt: Math.max(0, Math.round(Number(data.moneyAt) || 0)),
      navOrder: normalizeNavOrder(data.navOrder),
      navOrderAt: Math.max(0, Math.round(Number(data.navOrderAt) || 0)),
      /* v-E1：今日页版式偏好（五处同步之四）。显式列出优于只靠下面的兜底 ——
         兜底只保证「不被删」，不保证被规范化。 */
      todayLayout: normalizeTodayLayout(data.todayLayout),
      todayLayoutAt: Math.max(0, Math.round(Number(data.todayLayoutAt) || 0))
    };

    /* 兜底：以后再加顶层字段也不会被这张表吃掉 */
    Object.keys(data).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(out, k)) return;
      out[k] = data[k];
    });
    return out;
      /* ↑↑↑ 到此为止 ↑↑↑ */
    };
  }

  function repairBackup(data) {
    if (!repairBackupImpl) throw new Error('LB.bind 未调用：repairBackup 的依赖尚未注入');
    return repairBackupImpl(data);
  }

  const D = {};

  function bind(deps) {
    /* 累积：批 2 的 5 + 批 3 的 23 + 批 4 的 7 = 35 个键（DI-35）。
       不用 Object.assign：它会把源对象上的 accessor 立即求值成普通数据属性，
       后果是「读」冻结在 bind 那一刻、「写」只落在 D 自己身上、不回写宿主，且两条都不报错。
       defineProperty 逐键写回 D，天然是「覆盖单键、保留其余」，累积语义不变。 */
    for (const k of Object.keys(deps)) {
      const desc = Object.getOwnPropertyDescriptor(deps, k);
      Object.defineProperty(D, k, desc);
      /* 可写绑定（阶段 3）额外挂到 LB：L4 文件用 LB.state / LB.view 直接读写宿主，
         不必各自再 bind 一次。只挂 accessor——普通函数与常量仍留在 D 里，
         免得把内部符号摊到公共面上；LB 已有的同名键（bind / mergeStates …）不覆盖。 */
      if ((desc.get || desc.set) && !Object.prototype.hasOwnProperty.call(w.LB, k)) {
        Object.defineProperty(w.LB, k, desc);
      }
    }
    mergeStatesImpl = makeMergeStates(D);
    normalizeStateImpl = makeNormalizeState(D);
    repairBackupImpl = makeRepairBackup(D);
  }

  w.LB = w.LB || {};
  w.LB.bind = bind;
  w.LB.mergeStates = mergeStates;
  w.LB.normalizeState = normalizeState;
  w.LB.repairBackup = repairBackup;
})(typeof window !== 'undefined' ? window : globalThis);
