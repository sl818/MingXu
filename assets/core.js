(function (w) {
  'use strict';
  /* 阶段 2：数据函数抽取。批 2 搬入 mergeStates；依赖由 index.html 通过 bind 注入。 */

  let mergeStatesImpl = null;

  function makeMergeStates(deps) {
    const { isPlainObject, mergeMoveModule, MODULE_KEYS, notifyLogMerge, mergeById } = deps;
    return function mergeStates(remote, local) {
      /* ↓↓↓ 原 index.html:2331–2595 的函数体，逐字照搬 ↓↓↓ */
    if (!remote || typeof remote !== 'object') return local;
    if (!local || typeof local !== 'object') return remote;
    const out = Object.assign({}, remote);

    // 数组类：按 id 并集合并（本地新增补入，云端为主；软删除字段取非空优先）
    ['habits', 'tasks', 'meds', 'weights', 'essays'].forEach(function (key) {
      const r = Array.isArray(remote[key]) ? remote[key] : [];
      const l = Array.isArray(local[key]) ? local[key] : [];
      const map = {};
      r.forEach(function (item) { if (item && item.id) map[item.id] = item; });
      l.forEach(function (item) {
        if (!item || !item.id) return;
        if (!map[item.id]) {
          map[item.id] = item;
          return;
        }
        const cur = map[item.id];
        if (!cur.archivedAt && item.archivedAt) cur.archivedAt = item.archivedAt;
        if (key === 'habits') {
          /* 小习惯 2.0：习惯也按 updatedAt 判新旧。老数据两边都是 0 时
             仍走「云端为主」，不因改规则而翻动历史。 */
          const hlu = Number(item.updatedAt) || 0;
          const hru = Number(cur.updatedAt) || 0;
          if (hlu > hru) {
            const keepArch = cur.archivedAt;
            Object.assign(cur, item);
            if (keepArch) cur.archivedAt = keepArch;
          }
          return;
        }
        if (key === 'meds') {
          /* 以前这里是「整条以云端为准」，结果本地刚改的名字、刚登记的库存都会被丢弃。
             现在按 updatedAt 判断谁更新：新的一侧整体胜出，归档标记只增不减，
             库存基线额外比一次登记时间（它可能来自另一个更晚的显式登记）。 */
          const lu = Number(item.updatedAt) || 0;
          const ru = Number(cur.updatedAt) || 0;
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
        }
        if (key === 'tasks') {
          /* v276：任务评论按 id 并集（评论是追加型用户内容，云端为主 + 本地补入，去重后按 at 排序）。
             任务其余字段仍维持「云端为主」，不整体 assign，避免翻动历史。 */
          const rc = Array.isArray(cur.comments) ? cur.comments : [];
          const lc = Array.isArray(item.comments) ? item.comments : [];
          const seen = {};
          const mergedCm = [];
          rc.forEach(function (c) { if (c && c.id && !seen[c.id]) { seen[c.id] = 1; mergedCm.push(c); } });
          lc.forEach(function (c) { if (c && c.id && !seen[c.id]) { seen[c.id] = 1; mergedCm.push(c); } });
          mergedCm.sort(function (a, b) {
            return String(a.at || '').localeCompare(String(b.at || '')) || String(a.id || '').localeCompare(String(b.id || ''));
          });
          cur.comments = mergedCm;
          return;
        }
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
       事件流没有 delta，套那个键会让同一秒的两条互相顶掉。 */
    const rCr = Array.isArray(remote.cravings) ? remote.cravings : [];
    const lCr = Array.isArray(local.cravings) ? local.cravings : [];
    const seenCr = {};
    rCr.forEach(function (e) { if (e && e.id) seenCr[e.id] = 1; });
    out.cravings = rCr.concat(lCr.filter(function (e) { return e && e.id && !seenCr[e.id]; }));
    out.cravings.sort(function (a, b) { return Number(a.t) - Number(b.t); });

    /* 买烟记录：按 id 去重并集。跟 cravings 一样单独一段——
       它有自己的时间轴（at），套 events 的判重键会互相顶掉。 */
    const rPk = Array.isArray(remote.packs) ? remote.packs : [];
    const lPk = Array.isArray(local.packs) ? local.packs : [];
    const seenPk = {};
    rPk.forEach(function (p) { if (p && p.id) seenPk[p.id] = 1; });
    out.packs = rPk.concat(lPk.filter(function (p) { return p && p.id && !seenPk[p.id]; }));
    /* cf（末支确认）是「设一次就不再变」的字段，远端那条可能是确认之前存的。
       所以只要本地有值、远端没有，就补回去——不然确认一次白确认。 */
    const lPkMap = {};
    lPk.forEach(function (p) { if (p && p.id) lPkMap[p.id] = p; });
    out.packs = out.packs.map(function (p) {
      const lp = lPkMap[p.id];
      if (lp && Number(lp.cf) && !Number(p.cf)) {
        return { id: p.id, at: p.at, name: p.name, price: p.price, size: p.size, cf: lp.cf };
      }
      return p;
    });
    /* at 主键 + id 次键：同一分钟买两包时，两端算出来的顺序必须完全一致，
       否则「哪包在抽」会两台设备各说各话。 */
    out.packs.sort(function (a, b) {
      return (Number(a.at) - Number(b.at)) || String(a.id).localeCompare(String(b.id));
    });

    /* 自定义通知：按 id 去重并集。跟 packs 一样的做法——
       代价是「只在一端删掉」会被另一端合并回来，所以删除走的是同一套规则，
       真要彻底删得在最后一台设备上删。 */
    const rNo = Array.isArray(remote.notices) ? remote.notices : [];
    const lNo = Array.isArray(local.notices) ? local.notices : [];
    const seenNo = {};
    rNo.forEach(function (n) { if (n && n.id) seenNo[n.id] = 1; });
    out.notices = rNo.concat(lNo.filter(function (n) { return n && n.id && !seenNo[n.id]; }));

    /* 倒数日：按 id 去重并集。v313 起条目带 updatedAt —— 两端都有这条时取较新的整条，
       否则本端刚改的颜色 / 分类 / 置顶会被另一端的旧快照盖回去。
       老条目没有 updatedAt（= 0）时仍是「云端为主」，不因改规则翻动历史。 */
    const rCd = Array.isArray(remote.countdowns) ? remote.countdowns : [];
    const lCd = Array.isArray(local.countdowns) ? local.countdowns : [];
    const cdMap = {};
    rCd.forEach(function (n) { if (n && n.id) cdMap[n.id] = n; });
    lCd.forEach(function (n) {
      if (!n || !n.id) return;
      const cur = cdMap[n.id];
      if (!cur) { cdMap[n.id] = n; return; }
      if ((Number(n.updatedAt) || 0) > (Number(cur.updatedAt) || 0)) cdMap[n.id] = n;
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

  function bind(deps) { mergeStatesImpl = makeMergeStates(deps); }

  w.LB = w.LB || {};
  w.LB.bind = bind;
  w.LB.mergeStates = mergeStates;
})(typeof window !== 'undefined' ? window : globalThis);
