# -*- coding: utf-8 -*-
"""小习惯 2.0 通知体系专项回归 · 运行器。

真正用例在 e2e/test-habit-notify.php（82 项 PHP 单测：习惯矩阵 / 渠道交集 /
med 复诊 / debt 三层闸 / move 多趟 / 倒数日三件套）。本脚本负责：
  1. 用本机 PHP（含 pdo_sqlite）执行该文件；
  2. 解析「通过 N 项，失败 M 项」并校验退出码；
  3. 顺带确认 php -l 语法检查（防 parse error 被误当 0 用例通过）。

运行：
  python e2e/verify-habit-notify.py
  python e2e/verify-habit-notify.py --php /tmp/php82/php.exe
"""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST = os.path.join(ROOT, 'e2e', 'test-habit-notify.php')

# 与 HANDOFF.md 验证段同一套解释器口径；环境不同用 --php 覆盖。
# Git Bash 的 /tmp 在 Windows 上映射到 %LOCALAPPDATA%\Temp，Python 要用真实路径。
PHP_CANDIDATES = [
    os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Temp', 'php82', 'php.exe'),
    'php',
]

EXTRA_ARGS = ['-d', 'extension_dir=/tmp/php82/ext', '-d', 'extension=pdo_sqlite']


def pick_php():
    for c in PHP_CANDIDATES:
        if c == 'php':
            try:
                subprocess.run(['php', '-v'], capture_output=True, timeout=15)
                return ['php']
            except Exception:
                continue
        if os.path.exists(c):
            return [c]
    raise SystemExit('找不到 PHP 解释器，用 --php 指定，例如 --php /tmp/php82/php.exe')


def main():
    php = ['--php', sys.argv[sys.argv.index('--php') + 1]] if '--php' in sys.argv else pick_php()
    bin_ = php[1] if '--php' in sys.argv else php[0]

    # 语法检查：parse error 会让下面的运行直接挂，这里先给出可读的定位
    lint = subprocess.run([bin_, '-l', TEST], capture_output=True, text=True)
    if lint.returncode != 0:
        print('✗ 语法检查失败：')
        print(lint.stdout or lint.stderr)
        sys.exit(1)
    print('  ✓ 语法检查通过')

    if '--php' in sys.argv:
        args = [bin_, TEST]
    else:
        ext = os.path.join(os.path.dirname(bin_), 'ext')
        args = [bin_, '-d', 'extension_dir=' + (ext if os.path.isdir(ext) else '/tmp/php82/ext'),
                '-d', 'extension=pdo_sqlite', TEST]
    run = subprocess.run(args, capture_output=True, text=True, encoding='utf-8', errors='replace')
    out = run.stdout or ''
    print(out.rstrip())

    m = re.search(r'通过\s*(\d+)\s*项，失败\s*(\d+)\s*项', out)
    if not m:
        print('✗ 未解析到结果行（脚本可能中途 Fatal）')
        print(run.stderr or '')
        sys.exit(1)
    passed, failed = int(m.group(1)), int(m.group(2))
    print('')
    print('verify-habit-notify：%d 通过 / %d 失败' % (passed, failed))
    if failed or run.returncode != 0:
        sys.exit(1)
    sys.exit(0)


main()
