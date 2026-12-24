#!/usr/bin/env python3
"""把圖表 HTML 截成三張「畫完的樣子」（16:9、9:16、1:1），讓 AI 自己打開來檢查版面。

用電腦上已經裝好的 Chrome 或 Edge，在背景（無頭模式）開頁面截圖，不會跳出視窗，也不用連網。
用法：python3 preview.py 圖表.html [輸出資料夾]
沒指定輸出資料夾就放在暫存資料夾；成功會印出三張 PNG 的完整路徑。
找不到 Chrome／Edge 或截圖失敗時，會說明原因並結束（請使用者自己用瀏覽器打開檢查）。
"""
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

SIZES = {'16x9': (960, 540), '9x16': (540, 960), '1x1': (720, 720)}
PATHS = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    os.path.expanduser('~/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
]
NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'msedge', 'chrome']


def find_browser():
    for p in PATHS:
        if os.path.isfile(p):
            return p
    for n in NAMES:
        p = shutil.which(n)
        if p:
            return p
    return None


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    html = pathlib.Path(sys.argv[1]).expanduser().resolve()
    if not html.is_file():
        print('找不到檔案：', html)
        return 2
    out = pathlib.Path(sys.argv[2]).expanduser() if len(sys.argv) > 2 else pathlib.Path(tempfile.mkdtemp(prefix='chart_preview_'))
    out.mkdir(parents=True, exist_ok=True)
    browser = find_browser()
    if not browser:
        print('找不到 Chrome 或 Edge，沒辦法自動截圖。請使用者用瀏覽器打開 HTML，在網址後面加 ?end=1，切換 16:9、9:16、1:1 檢查。')
        return 1
    url = html.as_uri() + '?embed=1&end=1'
    profile = tempfile.mkdtemp(prefix='chart_preview_profile_')
    ok = 0
    try:
        for name, (w, h) in SIZES.items():
            png = out / f'預覽_{name}.png'
            if png.exists():
                png.unlink()
            cmd = [browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
                   '--no-default-browser-check', f'--user-data-dir={profile}', f'--window-size={w},{h}',
                   '--virtual-time-budget=3000', f'--screenshot={png}', url]
            try:
                subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
            except (OSError, subprocess.TimeoutExpired) as e:
                print('✗', name, '截圖失敗：', e)
                continue
            if png.exists() and png.stat().st_size > 0:
                ok += 1
                print('✓', png)
            else:
                print('✗', name, '沒有產生截圖')
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    if ok < len(SIZES):
        print('有截圖沒成功。可能是這個環境不讓程式開瀏覽器：請使用者允許，或請他自己用瀏覽器打開這三個網址檢查：')
        for r in ('16:9', '9:16', '1:1'):
            print('  ', html.as_uri() + '?end=1&ratio=' + r)
        return 1
    print('三張都截好了，請打開來看：重點有塗上顏色、標題和大數字連起來唸得通、字沒有疊在一起或貼到邊、名稱沒有小到看不清楚。')
    return 0


if __name__ == '__main__':
    sys.exit(main())
