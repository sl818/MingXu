# -*- coding: utf-8 -*-
"""生成 Todo-update.zip。

为什么要有这个脚本（v118 的教训）：
    当时是手写文件清单打包，清单里没有 api/mailer.php 和 api/secret_box.php，
    但 api.php 第 42–43 行 require_once 了这两个文件。结果线上除了 status
    （它在 require 之前就返回）以外，**所有接口 500**。
    所以这里改成：固定清单 + 自动收集 + 依赖核对，缺文件直接拒绝打包。

用法（v248 事故后，2026-11-30）：
    python tools/make_release.py [输出路径] [--worktree] [--allow-dirty]

    默认从已提交的 HEAD 打包——工作区可能有并行会话的半成品，不保证是
    「能上线的完整版本」（2026-11-30 事故：从工作区打包抓到并行会话中间态，
    且 Windows 下 zipfile 会把权限位写成 0600，Linux root 解压后 www 读不了
    api/ → 除 status 外全部接口 500）。--head 保留为无操作别名。

    --worktree       改从工作区打包。工作区不干净（git status 非空）时拒绝，
                     需再加 --allow-dirty 强行打包——确认改动就是要上线的才用。
    --allow-dirty    仅与 --worktree 连用有效。

所有文件在包内一律 644 权限位（显式写入，Linux 解压无需先修权限；
上线后仍建议 chown -R www:www 站点目录，见 DEPLOY.md）。
"""
import fnmatch
import glob
import hashlib
import io
import os
import re
import subprocess
import sys
import time
import zipfile

_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)

# 「页面引用推导」的唯一实现放在 check_shell.py（SW ASSETS 自检与出包自检共用一份），
# 这里只 import，不再保留第二份正则——两份推导迟早分叉。
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)
from check_shell import html_asset_refs  # noqa: E402  （必须放在 sys.path 之后）

# 前端与静态资源：必须逐项列出（打包安全，避免把备份/隐私文件带出去）
FIXED = [
    'index.html',
    'service-worker.js',
    'assets/app.css',
    # 阶段 4 批 H1：task 模块样式从 app.css 搬出，必须在清单里，否则出包后 404 → 任务页无样式
    'assets/ui/task.css',
    # 阶段 4 批 E2：今日页布局 / 编辑态 / 天气卡样式
    'assets/ui/today.css',
    # 阶段 4 批 F2：通知抽屉 / 12 入口 / 凭证卡 / 矩阵容器
    'assets/ui/notify.css',
    'assets/theme-v2.css',
    # 阶段 3（v320–v331）把函数拆进模块后，这些 js 是页面运行的必要文件；
    # 旧清单只列了两个 css，按它出包 = 线上 404 → 白屏（v331 部署前查出的缺陷）。
    'assets/tools.js',
    'assets/core.js',
    'assets/domain/domain.js',
    'assets/ui/essay.js',
    'assets/ui/breathe.js',
    'assets/ui/water.js',
    'assets/ui/calendar.js',
    'assets/ui/money.js',
    'assets/ui/health.js',
    'assets/ui/stats.js',
    'assets/ui/quit.js',
    'assets/ui/task.js',
    'assets/ui/habit.js',
    'assets/ui/move.js',
    'assets/ui/notify.js',
    # 阶段 4 批 E2：今日页布局编辑 + 天气卡子系统
    'assets/ui/today.js',
    # 阶段 4 批 G1/G2（v333）：迁移机制随包——schema.sql 是基线（migrate.php 算基线校验和 / 空库初始化都要读它；
    # 不含它线上 `--baseline` 会报「无法读取基线文件」）。migrations/README.md 是写法规范；
    # 历史 10 个 .sql 由 AUTO 的 db/migrations/*.sql 收集。
    'db/schema.sql',
    'db/migrations/README.md',
    'manifest.json',
    # 批 C（2026-12-13）：官网与 iOS 图标原先漏在清单外——SW ASSETS 里有 home.html
    # 却没有它，换机恢复会丢官网；apple-touch-icon-180.png 被 home.html 引用、磁盘上
    # 也存在，却没进清单，出包后官网在 iOS 上是无图标。两项由 check_shell 断言 C 兜底。
    'home.html',
    'icons/apple-touch-icon-180.png',
    'themes/README.md',
    'icons/logo.svg',
    'icons/logo-compact.svg',
    'icons/favicon-32.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'images/landing/today.jpg',
    'images/landing/stats.jpg',
]

# 后端：自动收集，不手写（这次就是手写漏了两个文件）
AUTO = ['api.php', 'api/*.php', 'tools/*.php', 'db/migrations/*.sql']
# 这些是环境相关或非运行时代码，不能进包
AUTO_EXCLUDE = {'api/config.php', 'api/config.example.php'}

# 安装包 = 更新包 + 下面这些（2026-12-24：首次开放 GitHub Release 安装包时补）。
# 更新包不带 install/：老站覆盖更新后不应多出一份安装目录；安装包则必须带 install/index.php，
# 否则新用户拿到包打开 /install/index.php 是 404（本次发版前实测发现）。
INSTALL_FIXED = [
    'install/index.php',
    'README.md',
    'LICENSE',
    'docs/DEPLOY.md',
    'docs/SMTP.md',
]


def rel(p):
    return os.path.relpath(p, ROOT).replace('\\', '/')


def read_source(rel_path, from_head):
    """读文件内容：默认从已提交的 HEAD 读（打包来源一律 HEAD，防并行会话的
    工作区中间态混进包——2026-11-30 事故）；--worktree 才从工作区读。
    返回 bytes 或 None（不存在）。"""
    if from_head:
        r = subprocess.run(['git', 'show', 'HEAD:' + rel_path], cwd=ROOT,
                           capture_output=True)
        return r.stdout if r.returncode == 0 else None
    try:
        with io.open(os.path.join(ROOT, rel_path), 'rb') as fh:
            return fh.read()
    except OSError:
        return None


def zip_entries(zpath):
    with zipfile.ZipFile(zpath) as z:
        return [(i.filename, z.read(i.filename)) for i in z.infolist()]


def worktree_dirty():
    r = subprocess.run(['git', 'status', '--porcelain'], cwd=ROOT,
                       capture_output=True)
    return r.returncode == 0 and r.stdout.strip() != b''


def main():
    argv = sys.argv[1:]
    # v248 事故（2026-11-30）后的默认口径：来源一律 HEAD。
    # 想从工作区打包必须显式 --worktree；工作区不干净（有并行会话在改）一律拒绝，
    # 除非 --allow-dirty。--head 保留为无操作别名，旧命令行不受影响。
    from_head = '--worktree' not in argv
    allow_dirty = '--allow-dirty' in argv
    out_arg = [a for a in argv if not a.startswith('--')]
    files = list(FIXED)

    if from_head:
        # HEAD 模式：清单用 git ls-tree + 与工作区相同的 pattern 匹配
        # （避免把未提交的新文件带进包，也避免误收子目录文件）
        r = subprocess.run(['git', 'ls-tree', '-r', '--name-only', 'HEAD'],
                           cwd=ROOT, capture_output=True)
        head_files = r.stdout.decode('utf-8').splitlines()
        for pat in AUTO:
            for hf in head_files:
                if fnmatch.fnmatch(hf, pat) and hf not in AUTO_EXCLUDE and hf not in files:
                    files.append(hf)
    else:
        if worktree_dirty() and not allow_dirty:
            print('拒绝打包：工作区有未提交改动（可能有并行会话在改同一批文件）。')
            print('  按铁律应从 HEAD 打包：python tools/make_release.py')
            print('  确认这些改动就是要上线的，可加 --allow-dirty 强行从工作区打包。')
            return 1
        for pat in AUTO:
            for p in glob.glob(os.path.join(ROOT, pat)):
                if os.path.isfile(p):
                    r = rel(p)
                    if r not in AUTO_EXCLUDE and r not in files:
                        files.append(r)

    # 依赖核对：api.php 里 require 的每个文件都必须在包里
    api_src = read_source('api.php', from_head).decode('utf-8')
    required = set(re.findall(r"require(?:_once)?\s+__DIR__\s*\.\s*'/([^']+)'", api_src))
    missing = [r for r in required if r not in files]

    # 版本一致性：index.html 的 ?v= 必须与 service-worker.js 的 VER / CACHE 对齐。
    # 这三处不同步的话，样式会在某些浏览器上「发版了但没生效」——v127 踩过一次。
    html = read_source('index.html', from_head).decode('utf-8')
    sw = read_source('service-worker.js', from_head).decode('utf-8')
    # v323 起 SW 的 VER 改成纯数字（'331'），CACHE 由 VER 派生（'lifeboard-shell-v' + VER）。
    # 旧正则只认 'v331' 字面量，v323–v331 期间一直无法出包（本次部署前才发现）。
    m_ver = re.search(r"VER = '(v?\d+)'", sw)
    m_cache_lit = re.search(r"CACHE = 'lifeboard-shell-(v\d+)'", sw)
    m_cache_derived = re.search(r"CACHE = 'lifeboard-shell-v' \+ VER", sw)
    html_vers = set(re.findall(r'\?v=(\d+)', html))
    if not m_ver:
        print('service-worker.js 里找不到 VER，拒绝打包')
        return 1
    ver_digits = m_ver.group(1).lstrip('v')
    if m_cache_lit:
        if m_cache_lit.group(1).lstrip('v') != ver_digits:
            print('版本不一致：CACHE = %s，VER = %s' % (m_cache_lit.group(1), m_ver.group(1)))
            return 1
    elif not m_cache_derived:
        print('service-worker.js 里 CACHE 既不是字面量也不是 VER 派生，拒绝打包')
        return 1
    want = ver_digits
    if html_vers != {want}:
        print('index.html 的样式版本串与 SW 不一致：HTML 是 %s，SW 是 v%s'
              % (sorted(html_vers) or '（没有）', want))
        print('  把 index.html 里所有 ?v=NNN 改成 ?v=%s' % want)
        return 1

    if missing:
        print('api.php 要求加载但清单里没有（会被线上 500）：')
        for f in missing:
            print('  -', f)
        return 1

    out = out_arg[0] if out_arg else os.path.join(ROOT, 'Todo-update.zip')
    release = '--release' in argv

    refs = html_asset_refs(html)
    if release:
        dist = os.path.join(ROOT, 'dist')
        os.makedirs(dist, exist_ok=True)
        install_files = files + [f for f in INSTALL_FIXED if f not in files]
        builds = [
            (files, os.path.join(dist, 'mingxu-v%s-update.zip' % ver_digits), '更新包'),
            (install_files, os.path.join(dist, 'mingxu-v%s-install.zip' % ver_digits), '安装包'),
        ]
    else:
        builds = [(files, out, '更新包')]

    for pkg_files, pkg_out, kind in builds:
        if make_zip(pkg_files, pkg_out, kind, from_head, html, required, refs) != 0:
            return 1
    if release:
        print('  GitHub Release 用法：把 dist/ 下两个 zip 作为 Assets 上传（安装包给新用户，更新包给已有站点）')
    else:
        print('  出包后请跑冒烟：python tools/smoke_test.py')
    return 0


def make_zip(files, out, kind, from_head, html, required, refs):
    """写一个包并做全部自检（权限位 644 / 页面引用齐全 / 依赖齐全）。返回 0 成功、1 失败。"""
    absent = [f for f in files if read_source(f, from_head) is None]
    if absent:
        print('缺文件，拒绝打包：')
        for f in absent:
            print('  -', f)
        return 1

    tmp = out + '.tmp'
    zo = zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED)
    for f in sorted(files):
        # 显式写 644 权限位。v248 事故（2026-11-30）：Windows 上 zo.write() 会把权限位
        # 存成 0600，Linux 上 root 解压后 www 读不了 → require 全 Permission denied →
        # 除 status 外所有接口 500。这里不用 zo.write()，改用 writestr + 明确 ZipInfo。
        zi = zipfile.ZipInfo(f, date_time=time.localtime()[:6])
        zi.external_attr = 0o100644 << 16   # 常规文件 rw-r--r--
        zo.writestr(zi, read_source(f, from_head))
    zo.close()

    # 自检回读：重新打开刚写的包，断言权限位全是 644。防未来有人改打包逻辑时
    # 把权限写入改坏（v248 事故就是包内 0600 引发的，见 docs/reports/打包事故复盘-2026-11-30.md）
    bad_perm = []
    zc = zipfile.ZipFile(tmp)
    for zi in zc.infolist():
        if ((zi.external_attr >> 16) & 0o777) != 0o644:
            bad_perm.append('%s -> %s' % (zi.filename, oct((zi.external_attr >> 16) & 0o777)))
    zc.close()
    if bad_perm:
        os.remove(tmp)
        print('自检失败：包内权限位不是 644，拒绝出包：')
        for b in bad_perm:
            print('  -', b)
        return 1

    # 出包自校验（v331 部署前新增）：index.html 引用的每个本地 js/css 必须在包内。
    # 清单是手写的，漏一个的表现是线上白屏且归因成本极高；这里用「页面引用」反查包兜底。
    with zipfile.ZipFile(tmp) as zc:
        names = set(zc.namelist())
    if kind == '安装包' and 'install/index.php' not in names:
        os.remove(tmp)
        print('自检失败：安装包缺少 install/index.php（新用户将无法安装），拒绝出包')
        return 1
    forbidden = sorted({'api/config.php', 'install.lock', 'install.token'} & names)
    if forbidden:
        os.remove(tmp)
        print('自检失败：包里混入了配置/安装状态文件，拒绝出包：')
        for b in forbidden:
            print('  -', b)
        return 1
    missing_ref = [r for r in refs if r not in names]
    if missing_ref:
        os.remove(tmp)
        print('自检失败：index.html 引用的资源不在包内，拒绝出包：')
        for r in missing_ref:
            print('  -', r)
        return 1

    os.replace(tmp, out)

    php = [f for f in files if f.endswith('.php')]
    auto_n = len([f for f in files if f not in FIXED])
    print('打包完成［%s］：%s' % (kind, out))
    print('  来源：%s' % ('HEAD 已提交内容（默认）' if from_head else '工作区（显式指定）'))
    # 清单构成单独打一行：批 C 给 FIXED 补了 home.html 与 iOS 图标后，
    # 「包内文件数」是否等于 FIXED + 自动收集，要能一眼核对（不许手算）。
    print('  清单构成：FIXED %d 项 + 自动收集/附带 %d 项 = %d 个文件，其中 PHP %d 个'
          % (len(FIXED), auto_n, len(files), len(php)))
    print('  依赖核对：api.php 要求 %d 个文件，全部在包内' % len(required))
    print('  权限自检：回读全部 %d 个文件，权限位均为 644' % len(files))
    print('  权限位：全部 644（Linux 解压后仍建议 chown -R www:www 站点目录）')
    entries = zip_entries(out)
    total = sum(len(b) for _, b in entries)
    print('  前端资源自检：index.html 引用 %d 个本地 js/css，全部在包内' % len(refs))
    print('  文件清单（%d 个，未压缩共 %s 字节）：' % (len(entries), format(total, ',')))
    for name, data in entries:
        print('    %-34s %9s  %s' % (name, format(len(data), ','),
                                     hashlib.sha256(data).hexdigest()[:16]))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
