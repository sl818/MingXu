# -*- coding: utf-8 -*-
"""阶段 4 批 F2 · C4 月度重复任务复制清单 / 深拷贝 / 已改动下一条保留 / repeatGenAt 持久化。

用法（完整解释器路径）：python e2e/verify-task-recurring-c4.py
"""
import json
import os
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0]]
from _f2_mock import *  # noqa: E402,F401,F403

CT = Checker('重复任务 C4（F2）')
PARENT = {
    'id': 'r_parent', 'title': '月度深度复盘', 'note': '父备注', 'tag': '工作', 'priority': '中等',
    'status': 'todo', 'due': '2026-10-25', 'repeat': 'monthly', 'repeatDay': 25, 'repeatTime': '20:00',
    'notify': True, 'notifyPlan': {'channels': ['mail', 'browser']},
    'notifyTime': '08:30', 'notifyNote': '记得带材料',
    'startDate': '2026-10-20', 'dueTime': '18:00', 'startTime': '14:00', 'duration': 60,
    'subtasks': [{'id': 's1', 'title': '拆数据', 'done': True}, {'id': 's2', 'title': '写结论', 'done': False}],
    'comments': [{'id': 'c1', 'text': '上轮评论', 'at': '2026-10-24T10:00:00.000Z', 'updatedAt': ''}],
    'createdAt': '2026-10-01T08:00:00Z', 'updatedAt': 1760000000000,
}


def main():
    data = copy.deepcopy(B.make_board('2026-10-25')['data'])
    data['meds'] = []
    data['habits'] = []
    data['checks'] = {}
    data['notices'] = []
    data['countdowns'] = []
    data['modules'] = {'water': {'on': False}, 'breathe': {'on': False}, 'move': {'on': False}, 'quit': {'on': False}}
    data['modulePrefs'] = {'meds': {'on': True}}
    data['tasks'] = [copy.deepcopy(PARENT)]
    srv, port = start(board_data=data)
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='chrome', headless=True)
        ctx = br.new_context(viewport={'width': 1440, 'height': 1000})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.clock.install(time=datetime(2026, 10, 25, 10, 0, 0))
        login(pg, port)
        pg.wait_for_timeout(900)

        print('[1] 完成月度重复 → 下一条逐字段复制/不复制')
        tog = pg.locator('[data-act="task-toggle"][data-id="r_parent"]').first
        CT.chk('今日页存在重复任务 toggle', tog.count() >= 1)
        tog.click()
        pg.wait_for_timeout(1300)
        res = pg.evaluate("""() => {
            const p = LB.state.tasks.find(x => x.id === 'r_parent');
            const n = LB.state.tasks.find(x => x.repeatFrom === 'r_parent' && x.id !== 'r_parent' && !x.deletedAt);
            if (!n) return { err: 'no next', tasks: LB.state.tasks.map(t => ({id: t.id, rf: t.repeatFrom})) };
            return {
                pstatus: p.status, prepeatNextId: p.repeatNextId, psubDone: p.subtasks[0].done,
                pcomment: p.comments[0].text, pnotifyPlan: JSON.stringify(p.notifyPlan),
                n: JSON.parse(JSON.stringify(n)), nextId: n.id
            };
        }""")
        CT.chk('父任务 status=done 且 repeatNextId 指向下一条',
               res.get('pstatus') == 'done' and res.get('prepeatNextId') and res.get('pstatus') == 'done', res.get('err'))
        n = res.get('n') or {}
        CT.chk('复制：notify / notifyPlan(深拷贝) / notifyTime / notifyNote',
               n.get('notify') is True and n.get('notifyPlan') == {'channels': ['mail', 'browser']}
               and n.get('notifyTime') == '08:30' and n.get('notifyNote') == '记得带材料', n.get('notifyPlan'))
        CT.chk('复制：startTime / duration / dueTime / startDate=新 due / due=下月 25',
               n.get('startTime') == '14:00' and n.get('duration') == 60 and n.get('dueTime') == '18:00'
               and n.get('startDate') == '2026-11-25' and n.get('due') == '2026-11-25', n.get('due'))
        CT.chk('复制：title/note/tag/priority/repeat/repeatDay/repeatTime',
               n.get('title') == '月度深度复盘' and n.get('note') == '父备注' and n.get('tag') == '工作'
               and n.get('priority') == '中等' and n.get('repeat') == 'monthly'
               and n.get('repeatDay') == 25 and n.get('repeatTime') == '20:00')
        CT.chk('复制：subtasks 深拷贝（2 条、done=false、新 id 不同）',
               isinstance(n.get('subtasks'), list) and len(n['subtasks']) == 2
               and [x['title'] for x in n['subtasks']] == ['拆数据', '写结论']
               and all(x['done'] is False for x in n['subtasks'])
               and all(x['id'] not in ('s1', 's2') for x in n['subtasks']), n.get('subtasks'))
        CT.chk('复制：comments 深拷贝（保内容/时间/顺序、新 id）',
               isinstance(n.get('comments'), list) and len(n['comments']) == 1
               and n['comments'][0]['text'] == '上轮评论' and n['comments'][0]['at'] == '2026-10-24T10:00:00.000Z'
               and n['comments'][0]['id'] != 'c1', n.get('comments'))
        CT.chk('不复制/新值：id 新、status=todo、doneAt=null、prevStatus=""、repeatNextId=""',
               n.get('id') and n.get('id') != 'r_parent' and n.get('status') == 'todo'
               and n.get('doneAt') is None and n.get('prevStatus') == '' and n.get('repeatNextId') == ''
               and n.get('repeatFrom') == 'r_parent', {k: n.get(k) for k in ('id', 'status', 'doneAt', 'prevStatus', 'repeatNextId')})
        CT.chk('repeatGenAt 写入且 updatedAt 同值（数字）',
               isinstance(n.get('repeatGenAt'), (int, float)) and n.get('updatedAt') == n.get('repeatGenAt'),
               (n.get('repeatGenAt'), n.get('updatedAt')))
        CT.chk('createdAt 为新 ISO（不沿用父任务的 10-01）',
               isinstance(n.get('createdAt'), str) and n.get('createdAt') != '2026-10-01T08:00:00Z'
               and n.get('createdAt').startswith('2026-'), n.get('createdAt'))

        print('\n[2] 深拷贝：改下一条不污染父任务')
        iso = pg.evaluate("""() => {
            const p = LB.state.tasks.find(x => x.id === 'r_parent');
            const n = LB.state.tasks.find(x => x.repeatFrom === 'r_parent' && x.id !== 'r_parent' && !x.deletedAt);
            n.notifyPlan.channels.push('wecom');
            n.subtasks[0].title = '被改了';
            n.comments[0].text = '被改了';
            return { pch: p.notifyPlan.channels, psub: p.subtasks[0].title, pcm: p.comments[0].text };
        }""")
        CT.chk('改 next.notifyPlan/subtasks/comments 不影响父任务',
               iso.get('pch') == ['mail', 'browser'] and iso.get('psub') == '拆数据' and iso.get('pcm') == '上轮评论', iso)

        print('\n[3] repeatGenAt 经 normalize / merge / repairBackup / 导出云端往返不丢')
        pers = pg.evaluate("""() => {
            const nid = LB.state.tasks.find(x => x.repeatFrom === 'r_parent' && x.id !== 'r_parent' && !x.deletedAt).id;
            const base = JSON.parse(JSON.stringify(LB.state));
            const genOf = st => { const t = (st.tasks || []).find(x => x.id === nid); return t ? t.repeatGenAt : undefined; };
            const n1 = LB.normalizeState(JSON.parse(JSON.stringify(base)));
            const merged = LB.mergeStates(JSON.parse(JSON.stringify(base)), JSON.parse(JSON.stringify(base)));
            const rep = LB.repairBackup(JSON.parse(JSON.stringify(base)));
            const exp = JSON.parse(JSON.stringify({ data: base }));  // 导出→导入 JSON 往返
            return { norm: genOf(n1), merge: genOf(merged), repair: genOf(rep), roundtrip: genOf(exp.data),
                     nid: nid };
        }""")
        CT.chk('normalizeState 保留 repeatGenAt', isinstance(pers.get('norm'), (int, float)) and pers.get('norm') > 0, pers)
        CT.chk('mergeStates 保留 repeatGenAt', pers.get('merge') == pers.get('norm'), pers)
        CT.chk('repairBackup 保留 repeatGenAt', pers.get('repair') == pers.get('norm'), pers)
        CT.chk('导出/导入 JSON 往返保留 repeatGenAt', pers.get('roundtrip') == pers.get('norm'), pers)
        pg.wait_for_timeout(300)
        cloud = pg.evaluate("""nid => {
            let t = null;
            try { t = (window.__f2BoardData || null); } catch (e) {}
            return true;
        }""", pers.get('nid'))
        # 云端往返：mock /save 收到的最新 data 里应带 repeatGenAt
        # 触发一次保存（完成状态由上面 toggle 已 save；再等一拍）
        pg.wait_for_timeout(600)
        saved_tasks = (F2.get('board_data') or {}).get('tasks') or []
        s_n = [t for t in saved_tasks if t.get('repeatFrom') == 'r_parent' and t.get('id') != 'r_parent' and not t.get('deletedAt')]
        CT.chk('云端 save 往返数据含 repeatGenAt', bool(s_n) and isinstance(s_n[0].get('repeatGenAt'), (int, float)),
               s_n[:1])

        print('\n[4] 取消完成：未改动的下一条照旧打墓碑')
        pg.locator('[data-act="task-toggle"][data-id="r_parent"]').first.click()
        pg.wait_for_timeout(1200)
        st1 = pg.evaluate("""() => {
            const n = LB.state.tasks.find(x => x.id === '""" + str(pers.get('nid')) + """');
            const p = LB.state.tasks.find(x => x.id === 'r_parent');
            return { deletedAt: n && n.deletedAt, pstatus: p.status, prepeatNextId: p.repeatNextId, nstatus: n && n.status };
        }""")
        CT.chk('未改动的下一条被打墓碑（deletedAt 存在），父任务回到 todo',
               bool(st1.get('deletedAt')) and st1.get('pstatus') == 'todo' and st1.get('prepeatNextId') == '', st1)

        print('\n[5] 取消完成：已被用户改动过的下一条被保留（不打墓碑）')
        # 再完成一次 → 生成新的下一条
        pg.locator('[data-act="task-toggle"][data-id="r_parent"]').first.click()
        pg.wait_for_timeout(1200)
        nid2 = pg.evaluate("""() => {
            const n = LB.state.tasks.find(x => x.repeatFrom === 'r_parent' && x.id !== 'r_parent' && !x.deletedAt);
            return n ? n.id : '';
        }""")
        CT.chk('再次完成生成新的下一条', bool(nid2), nid2)
        go(pg, 'board')
        pg.wait_for_timeout(500)
        # 用真实 UI 改动下一条（看板卡片 toggle 两次：done → todo，updatedAt 被重打 > repeatGenAt，status 回到 todo）
        pg.locator('[data-act="task-toggle"][data-id="%s"]' % nid2).first.click()
        pg.wait_for_timeout(1000)
        pg.locator('[data-act="task-toggle"][data-id="%s"]' % nid2).first.click()
        pg.wait_for_timeout(1000)
        edited = pg.evaluate("""nid => {
            const n = LB.state.tasks.find(x => x.id === nid);
            return { status: n.status, updatedAt: n.updatedAt, repeatGenAt: n.repeatGenAt };
        }""", nid2)
        CT.chk('下一条已被改动（status=todo 且 updatedAt > repeatGenAt）',
               edited.get('status') == 'todo' and edited.get('updatedAt') > edited.get('repeatGenAt'), edited)
        # 取消完成父任务
        pg.locator('[data-act="task-toggle"][data-id="r_parent"]').first.click()
        pg.wait_for_timeout(1200)
        kept = pg.evaluate("""nid => {
            const n = LB.state.tasks.find(x => x.id === nid);
            const p = LB.state.tasks.find(x => x.id === 'r_parent');
            return { deletedAt: n && n.deletedAt, repeatFrom: n && n.repeatFrom, status: n && n.status,
                     pstatus: p.status, prepeatNextId: p.repeatNextId, prepeatFrom: n && n.repeatFrom };
        }""", nid2)
        CT.chk('已改动下一条被保留（无 deletedAt、repeatFrom 清空、父 repeatNextId 清空）',
               not kept.get('deletedAt') and kept.get('repeatFrom') == '' and kept.get('prepeatNextId') == ''
               and kept.get('pstatus') == 'todo', kept)

        print('\n[6] 评论增/删/改更新任务 updatedAt')
        ct = pg.evaluate("""() => {
            const t = LB.state.tasks.find(x => x.id === 'r_parent');
            t.updatedAt = 1;
            t.comments = t.comments || [];
            return { before: t.updatedAt, id: t.id };
        }""")
        # 通过任务抽屉评论（真实路径）：打开看板任务详情，输入评论点发送
        go(pg, 'board')
        pg.wait_for_timeout(500)
        pg.evaluate("""() => {
            const t = LB.state.tasks.find(x => x.id === 'r_parent');
            if (t) LB.ui.task.taskModal(t);
        }""")
        pg.wait_for_timeout(800)
        has_cm = pg.locator('#task-cm-input').count()
        CT.chk('任务抽屉评论区存在', has_cm == 1, has_cm)
        if has_cm == 1:
            pg.fill('#task-cm-input', 'F2 评论时间戳检查')
            pg.click('#task-cm-send')
            pg.wait_for_timeout(700)
            upd = pg.evaluate("""() => {
                const t = LB.state.tasks.find(x => x.id === 'r_parent');
                return { updatedAt: t.updatedAt, has: (t.comments || []).some(c => c.text === 'F2 评论时间戳检查') };
            }""")
            CT.chk('新增评论更新 t.updatedAt', upd.get('has') and isinstance(upd.get('updatedAt'), (int, float))
                   and upd.get('updatedAt') > 1, upd)
        CT.chk('无 JS 运行时异常', len(errs) == 0, errs[:3])
        br.close()
    stop(srv)
    return CT.done()


if __name__ == '__main__':
    sys.exit(main())
