#!/usr/bin/env python3
"""下載一個網址存成檔案，並把「網址、存到哪、下載時間、大小」記進 下載紀錄.json。

命令列：
    python3 fetch.py <網址> <存成的檔案路徑> [--post 'a=1&b=2'] [--header 'Referer: https://...'] [--log 路徑]

在自己的 Python 程式裡批次下載：
    import sys; sys.path.insert(0, SKILL + '/scripts')   # SKILL＝skill 資料夾路徑，寫在程式開頭當變數
    from fetch import fetch, read_text
    fetch(url, '資料/xxx.csv')                 # 回傳存檔路徑；失敗會丟出例外
    text = read_text('資料/xxx.csv')           # 自動試 UTF-8／Big5，政府 CSV 常是 Big5

使用者自己給的檔案也走這支：網址的位置改放檔案路徑，會原樣複製進去並記下收到的時間
    python3 fetch.py ~/Downloads/銷售紀錄.xlsx 資料/銷售紀錄.xlsx

規則：
- 下載紀錄預設寫在路徑上最近的「資料」資料夾裡（資料/下載紀錄.json）；找不到就寫在檔案旁邊。
- 失敗會重試 3 次；遇到 429（太頻繁）會等久一點再試。
- 有 curl 就先用 curl（有些政府網站用 Python 內建連線會卡很久或憑證出錯），失敗再改用 Python 內建。
只用 Python 內建功能。
"""
import datetime as dt
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'


def _now():
    t = dt.datetime.now().astimezone()
    z = t.strftime('%z')
    return t.strftime('%Y-%m-%d %H:%M:%S') + f' (UTC{z[:3]}:{z[3:]})'


def _log_path(out):
    d = os.path.dirname(os.path.abspath(out))
    probe = d
    while True:
        if os.path.basename(probe) == '資料':
            return os.path.join(probe, '下載紀錄.json')
        parent = os.path.dirname(probe)
        if parent == probe:
            return os.path.join(d, '下載紀錄.json')
        probe = parent


def _record(log, entry):
    rows = []
    if os.path.exists(log):
        try:
            with open(log, encoding='utf-8') as f:
                rows = json.load(f)
        except Exception:
            rows = []
    rows = [r for r in rows if r.get('file') != entry['file']]
    rows.append(entry)
    with open(log, 'w', encoding='utf-8') as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)


def _urllib(url, data, headers, timeout):
    req = urllib.request.Request(url, data=data, headers=headers, method='POST' if data is not None else 'GET')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b''


def _curl(url, data, headers, timeout):
    cmd = ['curl', '-s', '-S', '-L', '--connect-timeout', '15', '-m', str(timeout), '-w', '\n%{http_code}']
    for k, v in headers.items():
        cmd += ['-H', f'{k}: {v}']
    if data is not None:
        cmd += ['--data-binary', data.decode('utf-8')]
    cmd.append(url)
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode('utf-8', 'replace').strip())
    body, _, code = r.stdout.rpartition(b'\n')
    return int(code or 0), body


def fetch(url, out, post=None, headers=None, log=None, timeout=90, min_bytes=1, tries=3):
    """下載 url 存到 out，記錄下載時間。post 可以是 dict、字串或 bytes（會用 POST）。

    有 curl 就先用 curl（實測有些政府網站用 Python 內建連線會卡很久，curl 很快），失敗再改用 Python 內建。
    """
    src = os.path.abspath(os.path.expanduser(str(url)))
    if not str(url).lower().startswith(('http://', 'https://')):  # 使用者自己的檔案
        if not os.path.isfile(src):
            raise RuntimeError(f'不是網址，也找不到這個檔案：{url}')
        os.makedirs(os.path.dirname(os.path.abspath(out)) or '.', exist_ok=True)
        if src != os.path.abspath(out):
            shutil.copyfile(src, out)
        with open(out, 'rb') as f:
            body = f.read()
        _record(log or _log_path(out), {'own': True, 'file': os.path.abspath(out), 'name': os.path.basename(out), 'bytes': len(body), 'sha256': hashlib.sha256(body).hexdigest()[:16], 'downloaded_at': _now(), 'via': 'copy'})
        return out
    hdr = {'User-Agent': UA, 'Accept': '*/*'}
    hdr.update(headers or {})
    data = None
    if post is not None:
        if isinstance(post, dict):
            data = urllib.parse.urlencode(post).encode('utf-8')
            hdr.setdefault('Content-Type', 'application/x-www-form-urlencoded')
        elif isinstance(post, str):
            data = post.encode('utf-8')
        else:
            data = post
    os.makedirs(os.path.dirname(os.path.abspath(out)) or '.', exist_ok=True)
    order = ['curl', 'python'] if shutil.which('curl') else ['python']
    last = None
    for attempt in range(tries):
        for how in order:
            try:
                status, body = (_curl if how == 'curl' else _urllib)(url, data, hdr, timeout if how == 'curl' else min(timeout, 40))
            except Exception as e:  # noqa: BLE001
                last = e
                continue
            if status == 429:
                last = 'HTTP 429（抓太快被擋）'
                time.sleep(15 * (attempt + 1))
                break
            if status >= 400:
                last = f'HTTP {status}'
                continue
            if len(body) < min_bytes:
                last = f'檔案太小（{len(body)} bytes）'
                continue
            with open(out, 'wb') as f:
                f.write(body)
            entry = {
                'url': url,
                'method': 'POST' if data is not None else 'GET',
                'file': os.path.abspath(out),
                'name': os.path.relpath(os.path.abspath(out), os.path.dirname(os.path.abspath(log or _log_path(out)))),
                'bytes': len(body),
                'sha256': hashlib.sha256(body).hexdigest()[:16],
                'downloaded_at': _now(),
                'via': how,
            }
            if data is not None:
                entry['post'] = data.decode('utf-8', 'replace')[:500]
            _record(log or _log_path(out), entry)
            return out
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f'下載失敗：{url}（{last}）')


def read_text(path):
    """讀文字檔，自動判斷 UTF-8／Big5（政府 CSV 常見）。"""
    raw = open(path, 'rb').read()
    for enc in ('utf-8-sig', 'big5', 'cp950', 'big5hkscs'):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            pass
    return raw.decode('utf-8', 'replace')


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser(description='下載並記錄下載時間')
    ap.add_argument('url')
    ap.add_argument('out')
    ap.add_argument('--post', help="POST 內容，例如 'year=2024&type=1' 或 JSON 字串")
    ap.add_argument('--header', action='append', default=[], help="額外標頭，例如 'Referer: https://...'")
    ap.add_argument('--log', help='下載紀錄檔路徑（預設：最近的 資料/下載紀錄.json）')
    a = ap.parse_args()
    hdrs = {}
    for h in a.header:
        k, _, v = h.partition(':')
        hdrs[k.strip()] = v.strip()
    p = fetch(a.url, a.out, post=a.post, headers=hdrs, log=a.log)
    print('✓', p, os.path.getsize(p), 'bytes')
