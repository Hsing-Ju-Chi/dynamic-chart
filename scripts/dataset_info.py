#!/usr/bin/env python3
"""查政府資料開放平臺（data.gov.tw）資料集的內容與下載網址。

用法：
    python3 dataset_info.py 14233            # 資料集編號（網址 data.gov.tw/dataset/14233 最後那串數字）
    python3 dataset_info.py 14233 6477 128641
    python3 dataset_info.py https://data.gov.tw/dataset/14233
    python3 dataset_info.py 128641 --save 資料     # 另存完整詮釋資料 JSON（檔案很多時，用它在程式裡批次下載）

印出：標題、說明、更新頻率、最後更新、備註（常放 API 網址和參數說明）、每個檔案的格式／下載網址／欄位。
用的是平臺公開的 v2 API：GET https://data.gov.tw/api/v2/rest/dataset/{編號}
（不印聯絡人姓名、電話、email。）

怎麼找到編號：用網路搜尋「site:data.gov.tw 關鍵字」，結果網址裡的數字就是編號。
只用 Python 內建功能。
"""
import json
import re
import sys
import urllib.request

API = 'https://data.gov.tw/api/v2/rest/dataset/{}'
UA = 'Mozilla/5.0 (dynamic-chart skill)'


def freq(u):
    if not isinstance(u, dict):
        return str(u or '')
    if str(u.get('regularupdate')) == '1':
        return f"每 {u.get('Frequency', '?')} {u.get('unittime', '')}"
    return '不定期更新'


def show(ds_id, save=None):
    url = API.format(ds_id)
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            d = json.load(r)
    except Exception as e:  # noqa: BLE001
        print(f'✗ {ds_id} 讀不到：{e}')
        return
    res = {k: v for k, v in (d.get('result') or {}).items() if not k.startswith('publisherContact')}
    if isinstance(res.get('en'), dict):
        res['en'] = {k: v for k, v in res['en'].items() if not k.startswith('publisherContact')}
    if save and res:
        import os
        os.makedirs(save, exist_ok=True)
        p = os.path.join(save, f'dataset_{ds_id}.json')
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
        print(f'  （完整詮釋資料已存：{p}）')
    if not res:
        print(f'✗ {ds_id} 沒有資料（可能已下架）')
        return
    print('=' * 70)
    print(f"[{ds_id}] {res.get('title')}")
    print(f"  網頁：https://data.gov.tw/dataset/{ds_id}")
    print(f"  說明：{(res.get('description') or '').strip()[:400]}")
    print(f"  更新頻率：{freq(res.get('updateFrequency'))}｜最後更新：{res.get('modifiedDate')}｜類型：{res.get('type')}")
    if res.get('notes'):
        print(f"  備註：{str(res.get('notes')).strip()[:500]}")
    if res.get('apiDocUrl'):
        print(f"  API 說明：{res.get('apiDocUrl')}")
    dist = res.get('distribution') or []
    show_idx = list(range(len(dist)))
    if len(dist) > 10:
        show_idx = [0, 1, 2] + list(range(len(dist) - 5, len(dist)))
        print(f'  共 {len(dist)} 個檔案，下面只列前 3 個和最後 5 個；完整清單用 --save 存下來看')
    for k in show_idx:
        r = dist[k]
        fields = [f.get('name') for f in (r.get('resourceField') or []) if f.get('name')]
        print(f"  檔案 {k + 1}：{r.get('resourceDescription')}｜{r.get('resourceFormat')}｜編碼 {r.get('resourceCharacterEncoding') or '?'}")
        print(f"    下載網址：{r.get('resourceDownloadUrl')}")
        if r.get('resourceModifiedDate'):
            print(f"    檔案更新：{r.get('resourceModifiedDate')}")
        if fields:
            more = f'…共 {len(fields)} 欄' if len(fields) > 25 else ''
            print(f"    欄位：{'、'.join(fields[:25])}{more}")


if __name__ == '__main__':
    args = sys.argv[1:]
    save = None
    if '--save' in args:
        k = args.index('--save')
        save = args[k + 1] if k + 1 < len(args) else '資料'
        args = args[:k] + args[k + 2:]
    if not args:
        sys.exit(__doc__)
    for a in args:
        m = re.search(r'(\d{3,7})', a)
        if m:
            show(m.group(1), save)
