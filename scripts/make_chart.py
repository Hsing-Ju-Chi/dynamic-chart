#!/usr/bin/env python3
"""把 chart.json 變成一頁「會自己畫線」的折線動畫 HTML（單一檔案、離線可開）。

用法：
    python3 make_chart.py chart.json            # 輸出到 chart.json 同資料夾；檔名用 chart.json 的 file，沒有就用標題
    python3 make_chart.py chart.json 輸出.html

chart.json 的欄位見 references/chart-spec.md。這支程式會先檢查：
  - 每條線的數值筆數要跟 x 一樣多
  - 至少一個資料來源，而且每個來源都要有網址和下載時間
有缺就停下來、印出原因，不會產出沒有來源的圖。
只用 Python 內建功能，不用另外安裝套件。
"""
import datetime as dt
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(HERE, 'chart_template.html')
RATIOS = ('16:9', '9:16', '1:1')


def nice_ticks(lo, hi, count=5):
    span = hi - lo
    if span <= 0:
        span = abs(hi) or 1.0
        lo, hi = lo - span / 2, hi + span / 2
        span = hi - lo
    raw = span / count
    mag = 10 ** math.floor(math.log10(raw))
    step = mag * 10
    for m in (1, 2, 2.5, 5, 10):
        if span / (m * mag) <= count:
            step = m * mag
            break
    t0 = math.floor(lo / step + 1e-9) * step
    t1 = math.ceil(hi / step - 1e-9) * step
    ticks, v = [], t0
    while v <= t1 + step * 1e-6:
        ticks.append(round(v, 10))
        v += step
    return t0, t1, ticks, step


def decimals_of(step):
    s = f'{step:.10f}'.rstrip('0').rstrip('.')
    return len(s.split('.')[1]) if '.' in s else 0


def main():
    if len(sys.argv) < 2:
        sys.exit('用法：python3 make_chart.py chart.json [輸出.html]')
    spec_path = os.path.abspath(sys.argv[1])
    with open(spec_path, encoding='utf-8') as f:
        spec = json.load(f)
    errs, warns = [], []

    title = str(spec.get('title') or '').strip()
    if not title:
        errs.append('缺 title（標題要是一句結論，例如「高麗菜每年 9 月批發價，至少是全年最低點的 3 倍」）')
    x = spec.get('x') or []
    if not isinstance(x, list) or len(x) < 2:
        errs.append('x 至少要有 2 個時間點')
    x = [str(v) for v in x]
    n = len(x)

    series = spec.get('series') or []
    if not series:
        errs.append('缺 series（至少一條線）')
    allv = []
    for j, s in enumerate(series):
        vals = s.get('values') or []
        if len(vals) != n:
            errs.append(f'series[{j}]「{s.get("name", "")}」有 {len(vals)} 筆，但 x 有 {n} 筆')
            continue
        clean = []
        for i, v in enumerate(vals):
            if v is None:
                clean.append(None)
                continue
            try:
                fv = float(v)
            except (TypeError, ValueError):
                errs.append(f'series[{j}] 第 {i} 筆不是數字：{v!r}')
                fv = None
            if fv is not None and not math.isfinite(fv):
                errs.append(f'series[{j}] 第 {i} 筆不是有限數字：{v!r}')
                fv = None
            clean.append(fv)
        if all(v is None for v in clean):
            errs.append(f'series[{j}] 全部是空值')
        s['values'] = clean
        s['name'] = str(s.get('name') or f'第 {j + 1} 條線')
        allv += [v for v in clean if v is not None]

    sources = spec.get('sources') or []
    if not sources:
        errs.append('缺 sources：每張圖至少要有一個資料來源（name、url、downloaded）')
    for k, s in enumerate(sources):
        if not str(s.get('name') or '').strip():
            errs.append(f'sources[{k}] 缺 name（資料集或機關名稱）')
        if not re.match(r'^https?://', str(s.get('url') or '')):
            errs.append(f'sources[{k}] 缺 url 或不是網址')
        if not re.match(r'^\d{4}-\d{2}-\d{2}', str(s.get('downloaded') or '')):
            errs.append(f'sources[{k}] 缺 downloaded（下載時間，格式 2026-12-02 16:40，照 資料/下載紀錄.json 抄）')

    ratio = spec.get('ratio') or '16:9'
    if ratio not in RATIOS:
        errs.append(f'ratio 只能是 {", ".join(RATIOS)}')

    if errs:
        print('✗ 沒有產出，請先修正 chart.json：')
        for e in errs:
            print('  -', e)
        sys.exit(1)

    # 標記點（dots／notes）可以用 i（第幾筆，從 0 起算）或 at（x 的文字）指定
    def resolve(items, kind):
        out = []
        for it in items or []:
            it = dict(it)
            it['series'] = int(it.get('series', 0))
            if 'at' in it and 'i' not in it:
                if str(it['at']) not in x:
                    warns.append(f'{kind} 的 at「{it["at"]}」不在 x 裡，略過')
                    continue
                it['i'] = x.index(str(it['at']))
            i = it.get('i')
            if not isinstance(i, int) or not (0 <= i < n) or it['series'] >= len(series) or series[it['series']]['values'][i] is None:
                warns.append(f'{kind} {it} 位置不對或那一點沒有數值，略過')
                continue
            out.append(it)
        return out

    spec['dots'] = resolve(spec.get('dots'), 'dots')
    spec['notes'] = resolve(spec.get('notes'), 'notes')

    hl = spec.get('highlight') or []
    if isinstance(hl, str):
        hl = [hl]
    for h in hl:
        if h not in title:
            warns.append(f'highlight「{h}」不在標題裡，不會畫螢光筆')
    spec['highlight'] = [h for h in hl if h in title]

    # Y 軸範圍
    yc = spec.get('y') or {}
    vmin, vmax = min(allv), max(allv)
    zero = yc.get('zero')
    if zero is None:
        zero = vmin >= 0 and vmin <= 0.5 * vmax
    lo = yc.get('min')
    hi = yc.get('max')
    span = (vmax - vmin) or abs(vmax) or 1
    if lo is None:
        lo = 0 if zero and vmin >= 0 else vmin - 0.06 * span
    if hi is None:
        hi = vmax + 0.06 * span
    t0, t1, ticks, step = nice_ticks(float(lo), float(hi), int(yc.get('count', 5)))
    if yc.get('min') is not None:
        t0 = float(yc['min'])
    if yc.get('max') is not None:
        t1 = float(yc['max'])
    if yc.get('ticks'):
        ticks = [float(v) for v in yc['ticks']]
    else:
        ticks = [v for v in ticks if t0 - 1e-9 <= v <= t1 + 1e-9]
    spec['y'] = {'min': t0, 'max': t1, 'ticks': ticks, 'tick_decimals': int(yc.get('tick_decimals', decimals_of(step)))}

    if spec.get('decimals') is None:
        spec['decimals'] = 0 if all(abs(v - round(v)) < 1e-9 for v in allv) or vmax >= 1000 else 1
    spec.setdefault('table_decimals', spec['decimals'])
    spec['duration'] = float(spec.get('duration') or 6)
    spec['ratio'] = ratio
    spec['title'] = title
    for key in ('caveats', 'facts', 'method'):
        v = spec.get(key)
        if isinstance(v, str):
            spec[key] = [v]
    if not spec.get('caveats'):
        warns.append('沒有 caveats（解讀時要注意）：口徑、未過完的期間、不能推論的事，至少寫一條')

    now = dt.datetime.now().astimezone()
    spec['generated'] = now.strftime('%Y-%m-%d %H:%M') + f'（UTC{now.strftime("%z")[:3]}:{now.strftime("%z")[3:]}）'
    for src in sources:  # 下載紀錄裡的時間帶秒數和時區，圖上只留到分鐘
        src['downloaded'] = str(src['downloaded'])[:16]
    names = '、'.join(dict.fromkeys(str(s['name']) for s in sources))
    dates = sorted(str(s['downloaded'])[:10] for s in sources)
    when = dates[0] if dates[0] == dates[-1] else f'{dates[0]}～{dates[-1]}'
    spec['footer'] = spec.get('footer') or f'資料：{names}｜下載 {when}'
    # 檔名：chart.json 有 file 就用它；沒有就用標題，把 %、逗號這類在網址和指令裡麻煩的符號換成底線
    stem = re.sub(r'[\\/:*?"<>|%#&,，、。：；！？（）()\[\]{}\'“”‘’\s]+', '_', title).strip('_')[:40] or 'chart'
    if spec.get('file'):
        stem = os.path.splitext(os.path.basename(str(spec['file'])))[0]
    spec['file_stem'] = stem

    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(spec_path), stem + '.html')
    page_title = title.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    payload = json.dumps(spec, ensure_ascii=False).replace('</', '<\\/')
    with open(TEMPLATE, encoding='utf-8') as f:
        html = f.read()
    html = html.replace('__PAGE_TITLE__', page_title).replace('/*__SPEC__*/null', payload)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    for w in warns:
        print('⚠️', w)
    print('✓ 已產出', os.path.abspath(out))
    print(f'  {n} 個時間點、{len(series)} 條線；Y 軸 {t0:g}～{t1:g}；來源 {len(sources)} 個')


if __name__ == '__main__':
    main()
