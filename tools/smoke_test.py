# -*- coding: utf-8 -*-
"""发布冒烟三连：status / me / 首页版本一致性。任一不过 exit 1。

背景（v248 事故，2026-11-30）：status 是唯一不加载 api/ 文件的接口，它 200
不代表服务正常——当时连库接口全 500，站点实际是瘫的。所以发布后必须三条全绿：
  1. status      出 200 且 ok:true          —— PHP 文件层活着
  2. me          出 200 且 ok:true          —— api/ 可加载 + 数据库连得上
  3. 首页版本    = 线上 SW 的 VER（可选 --expect 再对本地期望值）—— 版本发对了

用法：
    python tools/smoke_test.py                          # 对 https://todo.csl88.top
    python tools/smoke_test.py https://其他域名          # 对别的部署
    python tools/smoke_test.py --expect v248            # 额外断言线上版本
"""
import json
import re
import sys
import time
import urllib.request

DEFAULT_BASE = 'https://todo.csl88.top'


def fetch(url):
    req = urllib.request.Request(url + ('&_' if '?' in url else '?_') + 'smoke%d' % time.time(),
                                 headers={'Cache-Control': 'no-store'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.status, r.read()


def main():
    argv = sys.argv[1:]
    expect = None
    expect_at = argv.index('--expect') if '--expect' in argv else -1
    if expect_at >= 0 and expect_at + 1 < len(argv):
        expect = argv[expect_at + 1]
    # 站点地址 = 第一个不以 -- 开头、且不是 --expect 值的参数
    base = DEFAULT_BASE
    for j, a in enumerate(argv):
        if not a.startswith('--') and j != expect_at + 1:
            base = a.rstrip('/')
            break
    base_api = base + '/api.php'
    ok = [0, 0]

    def rec(name, cond, note=''):
        if cond:
            ok[0] += 1
            print('  ✓', name, '|', str(note)[:70])
        else:
            ok[1] += 1
            print('  ✗', name, '|', str(note)[:70])

    print('冒烟目标：%s' % base)

    # 1. status：不加载 api/ 文件，只证明 PHP 入口活着
    try:
        code, body = fetch(base_api + '?action=status')
        j = json.loads(body)
        rec('status 200 且 ok:true', code == 200 and j.get('ok') is True,
            'HTTP %d' % code)
    except Exception as e:
        rec('status 200 且 ok:true', False, str(e)[:70])

    # 2. me：加载全部 api/ 文件 + 连数据库。未登录返回 user:null 也算通——
    #    它证明的是「文件可读 + DB 连接正常」，与登录无关。
    try:
        code, body = fetch(base_api + '?action=me')
        j = json.loads(body)
        rec('me 200 且 ok:true（api/ 可加载 + DB 可连）',
            code == 200 and j.get('ok') is True, 'HTTP %d' % code)
    except Exception as e:
        rec('me 200 且 ok:true（api/ 可加载 + DB 可连）', False, str(e)[:70])

    # 3. 首页 APP_VERSION 与线上 SW 的 VER 一致；可选 --expect 对本地期望
    ver_online = ver_page = None
    try:
        code, body = fetch(base + '/index.html')
        m = re.search(r"APP_VERSION = '(v\d+)'", body.decode('utf-8'))
        ver_page = m.group(1) if m else None
        rec('首页可读且带 APP_VERSION', ver_page is not None, str(ver_page))
    except Exception as e:
        rec('首页可读且带 APP_VERSION', False, str(e)[:70])
    try:
        code, body = fetch(base + '/service-worker.js')
        # SW 里写的是 const VER = '333'（数字串，不带 v 前缀）；首页是 'v333'。
        # 这里兼容两种写法并统一归一化成 vNNN 再比，避免把「无 v 前缀」误判成缺失。
        m = re.search(r"VER = 'v?(\d+)'", body.decode('utf-8'))
        ver_online = ('v' + m.group(1)) if m else None
        rec('线上 SW 可读且带 VER', ver_online is not None, str(ver_online))
    except Exception as e:
        rec('线上 SW 可读且带 VER', False, str(e)[:70])
    rec('首页 APP_VERSION = 线上 SW VER', bool(ver_page) and ver_page == ver_online,
        '%s vs %s' % (ver_page, ver_online))
    if expect:
        rec('线上版本 = 期望版本（--expect）', ver_page == expect,
            '%s vs %s' % (ver_page, expect))

    print('=' * 46)
    print('冒烟结果：%d 通过 / %d 失败%s' % (ok[0], ok[1],
          ' —— 不要上传/回查部署' if ok[1] else '，发布有效'))
    return 1 if ok[1] else 0


if __name__ == '__main__':
    raise SystemExit(main())
