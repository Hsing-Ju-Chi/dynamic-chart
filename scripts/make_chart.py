#!/usr/bin/env python3
"""把 chart.json 變成一頁會動的立體圖表 HTML（單一檔案、離線可開）。

用法：
    python3 make_chart.py chart.json            # 輸出到 chart.json 同資料夾；檔名用 chart.json 的 file，沒有就用標題
    python3 make_chart.py chart.json 輸出.html

圖的種類寫在 chart.json 的 type：
    calendar 方塊月曆   beads 落珠成山   ridge 紙山脊   swarm 珠子開球   track 立體跑道
    seesaw 翹翹板       wheel 日輪       bars 立體長條  line 立體折線
怎麼挑見 references/pick-chart.md，欄位見 references/chart-spec.md。

這支程式會先檢查：
  - 資料的形狀和筆數，這種圖畫不畫得好看；畫不好就說原因、建議改用哪一種（chart_types.py）
  - 至少一個資料來源，而且每個來源都要有網址和下載時間
有缺就停下來、印出原因，不會產出沒有來源的圖。只用 Python 內建功能，不用另外安裝套件。
"""
import datetime as dt
import html as htmllib
import json
import os
import re
import sys

import font_subset
from chart_types import ALIAS, CHECK, NAMES, Bad, errs, warns

HERE = os.path.dirname(os.path.abspath(__file__))
RATIOS = ('16:9', '9:16', '1:1')
# 程式自己會寫到圖上的字（數值、刻度、日期）
JS_TEXT = '0123456789.,%+−-×/：｜（）　 倍月日年＝' + "'" + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'


def read(*path):
    with open(os.path.join(HERE, *path), encoding='utf-8') as f:
        return f.read()


def check_common(spec):
    """每一種圖都要有的：標題、大數字、來源、比例、顏色"""
    spec['title'] = str(spec.get('title') or '').strip()
    if not spec['title']:
        errs.append('缺 title（大數字上面那句話，跟大數字連起來是一句結論，例如「高麗菜 9 月批發價，是全年平均的」）')
    hl = spec.get('highlight')
    hl = hl[0] if isinstance(hl, list) and hl else hl
    spec['number'] = str(spec.get('number') or (hl if hl and re.search(r'\d', str(hl)) else '')).strip()
    if not spec['number']:
        errs.append('缺 number（畫面上最大的那個數字，例如「1.75倍」「1,330件」），要跟計算.py 算出來的一樣')
    if len(spec['number']) > 9:
        warns.append(f'number「{spec["number"]}」有 {len(spec["number"])} 個字，會縮得很小；7 個字以內最好看（大數字用萬、億）')
    sources = spec.get('sources') or []
    if not sources:
        errs.append('缺 sources：每張圖至少要有一個資料來源（name、url、downloaded）')
    for k, src in enumerate(sources):
        if not str(src.get('name') or '').strip():
            errs.append(f'sources[{k}] 缺 name（資料集或機關名稱）')
        if not src.get('own') and not re.match(r'^https?://', str(src.get('url') or '')):
            errs.append(f'sources[{k}] 缺 url 或不是網址（使用者自己給的檔案沒有網址，改寫 "own": true）')
        if not re.match(r'^\d{4}-\d{2}-\d{2}', str(src.get('downloaded') or '')):
            errs.append(f'sources[{k}] 缺 downloaded（下載時間，格式 2026-12-02 16:40，照 資料/下載紀錄.json 抄；使用者自己給的檔案就寫收到的時間）')
    if spec.setdefault('ratio', '16:9') not in RATIOS:
        errs.append(f'ratio 只能是 {", ".join(RATIOS)}')
    spec['color'], spec['color2'] = spec.get('color') or '#54B9A5', spec.get('color2') or '#F19D39'
    for k in ('color', 'color2'):
        if not re.match(r'^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', str(spec[k])):
            errs.append(f'{k} 要寫成色碼，例如 "#54B9A5"')
    return sources


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    spec_path = os.path.abspath(sys.argv[1])
    with open(spec_path, encoding='utf-8') as f:
        spec = json.loads(f.read().replace('・', '‧'))  # 字型裡沒有「・」，換成長得一樣的「‧」

    kind = str(spec.get('type') or ('line' if spec.get('series') else '')).strip()
    kind = ALIAS.get(kind, kind)
    if kind not in NAMES:
        sys.exit('✗ 沒有產出：type 要是下面其中一種\n' + '\n'.join(f'  {k}  {v}' for k, v in NAMES.items()) + '\n怎麼挑見 references/pick-chart.md')
    spec['type'], vals = kind, []
    sources = check_common(spec)
    try:
        vals = CHECK[kind](spec)
    except Bad as e:
        errs.append(str(e))
    except (TypeError, KeyError, IndexError, AttributeError) as e:
        errs.append(f'{NAMES[kind]}的資料格式不對（{e.__class__.__name__}: {e}），照 references/chart-spec.md 的範例寫')
    if errs:
        print('✗ 沒有產出，請先修正 chart.json：')
        for e in errs:
            print('  -', e)
        sys.exit(1)

    if spec.get('decimals') is None:
        spec['decimals'] = 0 if all(v == int(v) for v in vals) or max(abs(v) for v in vals) >= 1000 else 1
    # 一顆珠子代表多少、單位是什麼：一定要寫在圖上，沒寫就自動補在說明後面
    sub, unit = str(spec.get('subtitle') or '').strip().rstrip('。'), str(spec.get('unit') or '')
    if spec.get('legend') and not re.search(r'一(顆|個人|箱)', sub):
        sub = (sub + '。' if sub else '') + spec['legend']
    if kind in ('bars', 'calendar', 'ridge') and unit and unit not in sub + spec['number'] + spec['title'] + str(spec.get('base_label') or ''):
        sub = f'{sub}（單位：{unit}）' if sub else f'單位：{unit}'
    spec['subtitle'] = sub
    for key in ('caveats', 'facts', 'method', 'notes', 'dots'):
        spec[key] = [spec[key]] if isinstance(spec.get(key), str) else spec.get(key) or []
    if not spec['caveats']:
        warns.append('沒有 caveats（解讀時要注意）：口徑、未過完的期間、不能推論的事，至少寫一條')

    now = dt.datetime.now().astimezone()
    z = now.strftime('%z')
    spec['generated'] = now.strftime('%Y-%m-%d %H:%M') + f'（UTC{z[:3]}:{z[3:]}）'
    for src in sources:  # 下載紀錄裡的時間帶秒數和時區，圖上只留到分鐘
        if isinstance(src.get('files'), str):
            src['files'] = [src['files']]
        src['downloaded'] = str(src['downloaded'])[:16].replace('T', ' ')
    dates = sorted(x['downloaded'][:10] for x in sources)
    shown = [x for x in sources if not x.get('check')] or sources  # 只拿來核對的來源不印在圖上，列在下方說明
    orgs = {}
    for x in shown:  # 同一個機關只印一次：台灣電力公司 供需資訊、備轉容量率
        org, _, data = str(x['name']).partition(' ')
        orgs.setdefault(org, []).append(data)
    names = '、'.join(dict.fromkeys((org + ' ' + '、'.join(dict.fromkeys(d for d in ds if d))).strip() for org, ds in orgs.items()))
    spec['footer'] = spec.get('footer') or f'資料：{names}｜{"整理" if all(x.get("own") for x in sources) else "下載"} {dates[0] if dates[0] == dates[-1] else dates[0] + "～" + dates[-1]}'
    # 檔名：chart.json 有 file 就用它；沒有就用標題，把 %、逗號這類在網址和指令裡麻煩的符號換成底線
    stem = re.sub(r'[\\/:*?"<>|%#&,，、。：；！？（）()\[\]{}\'“”‘’\s]+', '_', spec['title'] + spec['number']).strip('_')[:40] or 'chart'
    if spec.get('file'):
        stem = os.path.splitext(os.path.basename(str(spec['file'])))[0]
    spec['file_stem'] = stem

    # 圖上會出現的字 → 抽成小字型塞進 HTML（下方說明用系統字型，不用抽）
    skip = ('caveats', 'facts', 'method', 'sources', 'table', 'items', 'days', 'generated', 'file', 'file_stem')
    drawn = json.dumps({k: v for k, v in spec.items() if k not in skip}, ensure_ascii=False)
    fonts, miss = font_subset.css(drawn + JS_TEXT + ''.join(d[0] for d in spec.get('days') or []))
    spec['font_missing'] = miss.strip()
    if spec['font_missing']:
        warns.append(f'字型裡沒有這幾個字，會用電腦內建的字型代替：{spec["font_missing"]}')

    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(spec_path), stem + '.html')
    page = read('chart_template.html').replace('__PAGE_TITLE__', htmllib.escape(f'{spec["title"]} {spec["number"]}', quote=True)).replace('/*__COLOR__*/', spec['color'])
    js = '\n'.join(read('charts', name + '.js') for name in ('engine', 'stage', kind, 'player'))
    payload = json.dumps(spec, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    page = page.replace('/*__FONTS__*/', fonts).replace('/*__JS__*/', js).replace('/*__SPEC__*/null', payload)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    for w in warns:
        print('⚠️', w)
    print('✓ 已產出', os.path.abspath(out))
    print(f'  {NAMES[kind]}（{kind}）；圖上連起來讀：「{spec["title"]} {spec["number"]}」；來源 {len(sources)} 個；{len(page.encode()) // 1024} KB')


if __name__ == '__main__':
    main()
