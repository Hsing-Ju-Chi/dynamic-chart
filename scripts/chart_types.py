"""九種圖各自的資料檢查：形狀對不對、筆數放不放得下、沒寫的補預設值、做下方的原始數字表。

make_chart.py 會呼叫 CHECK[type](spec)。資料不適合這種圖時丟 Bad，訊息裡直接說原因和建議改用哪一種。
errs＝一定要修的錯、warns＝可以產出但要看一下的提醒。
"""
import datetime as dt
import math
import re

NAMES = {'calendar': '方塊月曆', 'beads': '落珠成山', 'ridge': '紙山脊', 'swarm': '珠子開球', 'track': '立體跑道',
         'seesaw': '翹翹板', 'wheel': '日輪', 'bars': '立體長條', 'line': '立體折線'}
ALIAS = {v: k for k, v in NAMES.items()}
ALIAS.update({'長條圖': 'bars', '立體長條圖': 'bars', '長條': 'bars', '折線圖': 'line', '立體折線圖': 'line', '折線': 'line'})


class Bad(Exception):
    """資料不合這種圖：訊息直接印給人看"""


errs, warns = [], []


# ---------- 小工具 ----------
def num(v, where):
    if v is None or v == '':
        return None
    try:
        f = float(v)
    except (TypeError, ValueError):
        errs.append(f'{where} 不是數字：{v!r}')
        return None
    if not math.isfinite(f):
        errs.append(f'{where} 不是有限數字：{v!r}')
        return None
    return int(f) if f == int(f) and abs(f) < 1e15 else f


def nice(x):
    """大於等於 x 的好讀數字：1、2、5 乘上 10 的次方"""
    m = 10 ** math.floor(math.log10(x) + 1e-12)
    v = next(k * m for k in (1, 2, 5, 10) if k * m >= x * (1 - 1e-9))
    return int(round(v)) if v >= 1 else round(v, 10)


def show(v):
    return f'{v:,.10f}'.rstrip('0').rstrip('.') if v != int(v) else f'{int(v):,}'


def per_text(per, unit):
    """0.02 萬輛 → 200 輛"""
    big = {'億': 10 ** 8, '萬': 10 ** 4, '千': 1000}.get(unit[:1])
    return f'{show(round(per * big, 6))} {unit[1:]}' if big and per < 1 and unit[1:] else f'{show(per)} {unit}'.strip()


def pairs(spec, key='rows'):
    """[[名稱, 值], …] → 檢查過的清單"""
    out = []
    for i, r in enumerate(spec.get(key) or []):
        if not isinstance(r, (list, tuple)) or len(r) < 2:
            errs.append(f'{key}[{i}] 要寫成 ["名稱", 數值]')
            continue
        v = num(r[1], f'{key}[{i}]「{r[0]}」')
        if v is None:
            warns.append(f'{key}[{i}]「{r[0]}」沒有數值，略過')
            continue
        out.append([str(r[0]), v])
    if not out and not errs:
        errs.append(f'缺 {key}：[["名稱", 數值], …]')
    return out


def grid(spec, what):
    """[[名稱, [一串值]], …] → 檢查過、補到一樣長的清單"""
    rows = [[str(r[0]), [num(v, f'rows[{i}]「{r[0]}」第 {j + 1} {what}') for j, v in enumerate(r[1])]] for i, r in enumerate(spec.get('rows') or [])]
    m = max((len(r[1]) for r in rows), default=0)
    for r in rows:
        r[1] += [None] * (m - len(r[1]))
    return rows, m


def find(names, want, what, default):
    """focus 寫名稱，沒寫就用預設"""
    if want is None:
        return default
    if str(want) in names:
        return names.index(str(want))
    errs.append(f'focus「{want}」不在{what}裡（有：{"、".join(names[:12])}{"…" if len(names) > 12 else ""}）')
    return default


def argmax(vals):
    return max(range(len(vals)), key=lambda i: vals[i])


# ---------- 九種圖 ----------
def calendar(s):
    rows, m = grid(s, '格')
    cols = [str(c) for c in (s.get('cols') or ([f'{i} 月' for i in range(1, 13)] if m == 12 else []))]
    if not rows or not m:
        raise Bad('方塊月曆要有 rows：[["2015", [1 月的值, 2 月的值, …]], …]')
    if len(cols) != m:
        raise Bad(f'cols 有 {len(cols)} 個名稱，但每列有 {m} 格，要一樣多')
    vals = [v for r in rows for v in r[1] if v is not None]
    if errs:
        return vals
    if min(vals) < 0:
        raise Bad('方塊月曆的值不能是負的；有增有減請用 bars（立體長條，會往下掛）')
    if len(rows) < 3:
        raise Bad(f'方塊月曆至少要 3 列，現在 {len(rows)} 列；只有一兩年請用 line（立體折線）或 bars（立體長條）')
    if len(rows) > 20 or not 4 <= m <= 31:
        raise Bad(f'方塊月曆放得下 3～20 列 × 4～31 欄，現在是 {len(rows)} × {m}；太多請只留最近 20 年，或改用 line（立體折線）')
    if max(vals) < min([v for v in vals if v > 0] or [1]) * 1.35:
        warns.append('最高和最低差不到 1.35 倍，方塊看起來會幾乎一樣高；想看小變化請改用 line（立體折線）')
    f, names = s.get('focus'), [r[0] for r in rows]
    f = f if isinstance(f, dict) else {'row': f} if f is not None and str(f) in names and str(f) not in cols else {'col': f}
    if f.get('row') is not None:
        s['focus'] = {'row': find(names, f['row'], '列名', 0)}
    else:
        col = lambda j: [r[1][j] for r in rows if r[1][j] is not None] or [0]
        s['focus'] = {'col': find(cols, f.get('col'), '欄名', argmax([sum(col(j)) / len(col(j)) for j in range(m)]))}
    s['rows'], s['cols'] = rows, cols
    s['table'] = {'head': [s.get('x_name') or ''] + cols, 'rows': [[r[0]] + r[1] for r in rows]}
    return vals


def beads(s):
    rows = pairs(s)
    vals = [r[1] for r in rows]
    if errs:
        return vals
    if min(vals) < 0:
        raise Bad('落珠成山一顆珠子代表一個數量，不能有負的值；有增有減請用 bars（立體長條）')
    if not 3 <= len(rows) <= 14:
        raise Bad(f'落珠成山放得下 3～14 座，現在 {len(rows)} 座；' + ('兩個比大小請用 seesaw（翹翹板）' if len(rows) < 3 else '太多請併成大類、只留最近幾年，或改用 line（立體折線）'))
    mx, tot, whole = max(vals), sum(vals), all(v == int(v) for v in vals)
    if not mx:
        raise Bad('全部都是 0，沒有東西可以畫')
    per = s.get('per') or (1 if whole and mx <= 1400 and tot <= 4600 else nice(max(mx / 1400, tot / 4600)))
    if mx / per < 60:
        raise Bad(f'最高那座只有 {mx / per:.0f} 顆珠子，堆不成山（至少要 60 顆）；數量少請用 bars（立體長條）')
    if mx / per > 2000 or tot / per > 7000:
        raise Bad(f'per＝{per} 會有 {tot / per:,.0f} 顆珠子，跑不動；不填 per 讓程式自己算')
    s['rows'], s['per'] = rows, per
    s['focus'] = find([r[0] for r in rows], s.get('focus'), '名稱', argmax(vals))
    s['legend'] = f'一顆珠子＝{per_text(per, s.get("unit") or "個")}'
    s['table'] = {'head': [s.get('x_name') or '名稱', s.get('unit') or '數量'], 'rows': rows}
    return vals


def ridge(s):
    rows, m = grid(s, '點')
    if not rows:
        raise Bad('紙山脊要有 rows：[["2016", [第 1 週, 第 2 週, …]], …]')
    vals = [v for r in rows for v in r[1] if v is not None]
    if errs:
        return vals
    if min(vals) < 0:
        raise Bad('紙山脊的值不能是負的；請改用 line（立體折線）')
    if not 3 <= len(rows) <= 12:
        raise Bad(f'紙山脊放得下 3～12 片，現在 {len(rows)} 片；' + ('一兩條曲線請用 line（立體折線）' if len(rows) < 3 else '請只留最近 12 年，或改用 calendar（方塊月曆）'))
    if not 8 <= m <= 120:
        raise Bad(f'紙山脊每片要 8～120 個點，現在 {m} 個；' + ('點太少請用 calendar（方塊月曆）' if m < 8 else '每天的資料請先算成每週'))
    for r in rows:
        if sum(v is not None for v in r[1]) < 2:
            raise Bad(f'「{r[0]}」不到 2 個數值，畫不成一片，請拿掉這一列')
    names, tops = [r[0] for r in rows], [max(v for v in r[1] if v is not None) for r in rows]
    s['focus'] = find(names, s.get('focus'), '名稱', argmax(tops))
    pk = s.get('peak')
    if pk is False:
        s['peak'] = None
    else:
        pk = pk if isinstance(pk, dict) else {}
        k = find(names, pk.get('row'), '名稱', argmax(tops))
        s['peak'] = {'row': k, 'label': str(pk.get('label') or f'{names[k]} 最高 {show(round(tops[k], 1))}')}
    if not s.get('x_ends') and m == 12:
        s['x_ends'] = ['1 月', '12 月']
    s['rows'] = rows
    pt = s.get('x') or [f'第 {j + 1} 週' if m in (52, 53) else f'{j + 1} 月' if m == 12 else str(j + 1) for j in range(m)]
    s['table'] = {'head': [''] + names, 'rows': [[str(pt[j])] + [r[1][j] for r in rows] for j in range(m)]}
    return vals


def swarm(s):
    scale = s.setdefault('scale', 'ratio')
    if scale not in ('ratio', 'diff'):
        raise Bad('scale 只能是 "ratio"（變成幾倍，中線＝1 倍）或 "diff"（增減、百分比，中線＝center，預設 0）')
    items = []
    for i, r in enumerate(s.get('items') or []):
        v, z = num(r[1], f'items[{i}]「{r[0]}」'), num(r[2], f'items[{i}]「{r[0]}」的大小') if len(r) > 2 else None
        if v is not None:
            items.append([str(r[0]), v] + ([z] if z is not None else []))
    vals = [r[1] for r in items]
    if errs:
        return vals
    if not 40 <= len(items) <= 1200:
        raise Bad(f'珠子開球要 40～1,200 個項目才成一群，現在 {len(items)} 個；' + ('項目少請用 bars（立體長條）或 track（立體跑道）' if len(items) < 40 else '請先併成大類'))
    if scale == 'ratio' and min(vals) <= 0:
        raise Bad('scale 是 ratio 時，每個值都要大於 0（現在是幾倍）；從 0 變有、或歸零的項目要先拿掉並寫進 caveats')
    s['center'] = float(s.get('center') or 0)
    k = find([r[0] for r in items], s.get('focus'), '項目', argmax([abs(math.log2(v)) if scale == 'ratio' else abs(v - s['center']) for v in vals]))
    big = all(len(r) > 2 for r in items)
    s['ball'], s['unit'], s['words'] = {'name': items[k][0], 'value': vals[k]}, s.get('unit') or '個', s.get('words') or ['變少', '變多']
    s['items'] = [['', *(r[1:] if big else r[1:2])] for i, r in enumerate(items) if i != k]      # 圖上不印每顆的名字；名字在下方的表
    s['legend'] = f'一顆珠子＝一{s["unit"]}' + (f'，{s["size_note"]}' if big and s.get('size_note') else '')
    if big and not s.get('size_note'):
        warns.append('珠子有大小，但沒說大小代表什麼；加 "size_note": "越大家數越多"')
    s['table'] = {'head': [s.get('x_name') or '項目', '倍數' if scale == 'ratio' else '數值'] + ([s.get('size_name') or '大小'] if big else []), 'rows': sorted(items, key=lambda r: -r[1])}
    return vals


def track(s):
    rows, s['_raw'] = pairs(s), s.get('rows') or []
    vals = [r[1] for r in rows]
    if errs:
        return vals
    if not 2 <= len(rows) <= 7:
        raise Bad(f'立體跑道放得下 2～7 條，現在 {len(rows)} 條；' + ('請挑最重要的 7 條，或改用 bars（立體長條）' if len(rows) > 7 else '至少要有一條可以比'))
    if min(vals) <= 0:
        raise Bad('立體跑道的值是「現在是起點的幾倍」，要大於 0')
    if max(vals) > 8:
        raise Bad(f'最長那條是 {max(vals):.1f} 倍，其他條會短到看不見（上限 8 倍）；請改用 bars（立體長條）')
    if max(vals) < 1.12 and min(vals) > .9:
        warns.append('每條都差不多長（0.9～1.12 倍），跑道看不出差別；考慮改用 line（立體折線）')
    if not s.get('base'):
        raise Bad('立體跑道要有 base：1 倍那條線是什麼時候，例如 "2012 年"')
    k = find([r[0] for r in rows], s.get('focus'), '名稱', argmax(vals))
    s['rows'] = [rows[k]] + sorted((r for i, r in enumerate(rows) if i != k), key=lambda r: -r[1])
    s['base'] = str(s['base']) + ('' if '倍' in str(s['base']) else '＝1 倍')
    long_ = [r[0] for r in rows if len(r[0]) > 6]
    if long_:
        warns.append(f'名稱太長，字會變小（6 個字以內最好看）：{"、".join(long_)}')
    raw = {str(r[0]): list(r[2:]) for r in s.pop('_raw')}      # 第三欄起是原本的數字，只放在下方的表
    names = [str(n) for n in s.get('raw_names') or []]
    s['table'] = {'head': [s.get('x_name') or '名稱', '倍數'] + names, 'rows': [r + raw[r[0]][:len(names)] for r in s['rows']]}
    s['rows'] = [r[:2] for r in s['rows']]
    return vals


def seesaw(s):
    v = []
    for side in ('left', 'right'):
        q = s.get(side) or {}
        x = num(q.get('value'), f'{side}.value')
        if not q.get('name') or x is None:
            raise Bad(f'翹翹板要有 {side}：{{"name": "出國", "value": 1894, "text": "1,894 萬人次"}}')
        v.append(x)
    if min(v) <= 0:
        raise Bad('翹翹板兩邊都要大於 0')
    k = max(v) / min(v)
    if k > 30:
        raise Bad(f'兩邊差 {k:.0f} 倍，少的那邊會不到一個（上限 30 倍）；請改用 bars（立體長條）')
    if k < 1.04:
        warns.append('兩邊差不到 4%，板子幾乎是平的；確定要強調「差不多」再用這張')
    per = s.get('per') or next(p for e in range(-6, 13) for p in (round(q * 10.0 ** e, 10) for q in (1, 2, 5)) if max(v) / p <= 42)
    per = int(per) if per == int(per) else per
    if max(v) / per > 60:
        raise Bad(f'per＝{per} 會有 {max(v) / per:.0f} 個，擠不下；不填 per 讓程式自己算')
    s['per'], s['icon'], unit = per, s.get('icon') or 'person', s.get('unit') or ''
    if s['icon'] not in ('person', 'box', 'ball'):
        raise Bad('icon 只能是 person（人）、box（箱子，適合錢、貨、件數）、ball（珠子，什麼都可以）')
    for side, x in zip(('left', 'right'), v):
        s[side] = {'name': str(s[side]['name']), 'value': x, 'text': str(s[side].get('text') or f'{show(x)} {unit}'.strip())}
    s['legend'] = {'person': '一個人', 'box': '一箱', 'ball': '一顆珠子'}[s['icon']] + '＝' + per_text(per, unit)
    s['table'] = {'head': [s.get('x_name') or '名稱', unit or '數值'], 'rows': [[s[x]['name'], s[x]['value']] for x in ('left', 'right')]}
    return v


def wheel(s):
    days = pairs(s, 'days')
    vals = [d[1] for d in days]
    if errs:
        return vals
    if not 60 <= len(days) <= 370:
        raise Bad(f'日輪要 60～370 天才繞得成一圈，現在 {len(days)} 天；' + ('天數少請用 bars（立體長條）或 line（立體折線）' if len(days) < 60 else '請只留最近一年，或改用 line（立體折線）'))
    if min(vals) < 0:
        raise Bad('日輪的值不能是負的；請改用 line（立體折線）')
    names, med = [d[0] for d in days], sorted(vals)[len(vals) // 2]
    k = s['focus'] = find(names, s.get('focus'), '日期', argmax([abs(v - med) for v in vals]))
    s['days'] = days
    if all(re.match(r'^\d{4}-\d{2}-\d{2}$', d) for d in names):
        ds = [dt.date.fromisoformat(d) for d in names]
        gap = [(a, b) for a, b in zip(ds, ds[1:]) if (b - a).days != 1]
        if gap:
            warns.append(f'日期沒有連續（例如 {gap[0][0]} 接 {gap[0][1]}），共 {len(gap)} 處；缺的日子要寫進 caveats')
    else:
        warns.append('日期不是 2026-07-11 這種格式：週末不會標深色、月份不會出現')
    if med and .75 < vals[k] / med < 1.25:
        warns.append(f'重點那天（{names[k]}）跟中位數只差 {abs(vals[k] / med - 1) * 100:.0f}%，輪子轉上來看不出缺口或凸起；換一個更特別的日子，或改用 swarm（珠子開球，一天一顆）')
    rank = sorted(vals, reverse=vals[k] >= med)
    if vals[k] == rank[0] and rank[0] and abs(rank[1] / rank[0] - 1) < .03:
        warns.append(f'重點那天是第一名，但跟第二名只差 {abs(rank[1] / rank[0] - 1) * 100:.1f}%；在 endcap 寫出來，不要讓人以為它遙遙領先')
    s['table'] = {'head': ['日期', s.get('unit') or '數值'], 'rows': days}
    return vals


def bars(s):
    rows = pairs(s)
    vals = [r[1] for r in rows]
    if errs:
        return vals
    if not 2 <= len(rows) <= 10:
        raise Bad(f'立體長條放得下 2～10 根，現在 {len(rows)} 根；時間序列請用 line（立體折線），項目很多請用 swarm（珠子開球）或只留前 10 名')
    b = num(s.get('base'), 'base')
    if b is not None and not s.get('base_label'):
        raise Bad('有 base 就要有 base_label：那條橫線是什麼，例如 "橫線＝一週平均 3,466 元"')
    if b is None and min(vals) > 0 and max(vals) < min(vals) * 1.12:
        warns.append('每根差不到 12%，看起來會一樣高；想看差多少請加 base（例如平均）和 base_label，柱子會改成往上長、往下掛')
    most = 3 if len(rows) > 6 and min(vals) < (b or 0) < max(vals) else 4 if len(rows) > 7 else 99
    if max(len(r[0]) for r in rows) > most and not all(re.match(r'^[\x00-\x7f]+$', r[0]) for r in rows):
        warns.append(f'根數多，名稱請縮到 {most} 個字以內，不然直式和方形的字會很小')
    s['base'], s['signed'], s['wide'], s['rows'] = b or 0, min(vals) < 0, len(rows) > 7, rows
    s['focus'] = find([r[0] for r in rows], s.get('focus'), '名稱', argmax([abs(v - s['base']) for v in vals]))
    s['table'] = {'head': [s.get('x_name') or '名稱', s.get('unit') or '數值'], 'rows': rows}
    return vals


def nice_ticks(lo, hi, count=5):
    span = hi - lo
    if span <= 0:
        span = abs(hi) or 1.0
        lo, hi = lo - span / 2, hi + span / 2
        span = hi - lo
    mag = 10 ** math.floor(math.log10(span / count))
    step = next((m * mag for m in (1, 2, 2.5, 5, 10) if span / (m * mag) <= count), mag * 10)
    t0, t1 = math.floor(lo / step + 1e-9) * step, math.ceil(hi / step - 1e-9) * step
    return t0, t1, [round(t0 + i * step, 10) for i in range(int(round((t1 - t0) / step)) + 1)], step


def line(s):
    x, series = [str(v) for v in (s.get('x') or [])], s.get('series') or []
    n, allv = len(x), []
    if n < 2 or not series:
        raise Bad('立體折線要有 x（時間）和 series：[{"name": "出生數", "values": […]}]')
    for j, q in enumerate(series):
        vals, q['name'] = q.get('values') or [], str(q.get('name') or f'第 {j + 1} 條線')
        if len(vals) != n:
            errs.append(f'series[{j}]「{q["name"]}」有 {len(vals)} 筆，但 x 有 {n} 筆')
            continue
        q['values'] = [num(v, f'series[{j}] 第 {i} 筆') for i, v in enumerate(vals)]
        got = [v for v in q['values'] if v is not None]
        if len(got) < 2:
            errs.append(f'series[{j}] 至少要有 2 個數值')
        allv += got
    if errs:
        return allv
    if n < 6:
        raise Bad(f'只有 {n} 個時間點，線會太短；請用 bars（立體長條）')
    if n > 400:
        raise Bad(f'{n} 個時間點太密，會變成細鋸齒（上限 400）；每天的資料請先算成每週或每月')
    if n > 240:
        warns.append(f'{n} 個時間點有點密；如果線看起來毛毛的，改算成每月會更好看')
    if len(series) > 4:
        raise Bad(f'{len(series)} 條線會纏在一起（上限 4 條）；每年一條請用 ridge（紙山脊），類別比較請用 track（立體跑道）')

    def resolve(kind):
        out = []
        for it in s.get(kind) or []:
            it = dict(it)
            it['series'] = int(it.get('series', 0))
            if 'at' in it and 'i' not in it:
                if str(it['at']) not in x:
                    warns.append(f'{kind} 的 at「{it["at"]}」不在 x 裡，略過')
                    continue
                it['i'] = x.index(str(it['at']))
            i = it.get('i')
            if not isinstance(i, int) or not 0 <= i < n or it['series'] >= len(series) or series[it['series']]['values'][i] is None:
                warns.append(f'{kind} {it} 位置不對或那一點沒有數值，略過')
                continue
            if 'label' in it:
                it['label'] = str(it['label'])
            out.append(it)
        return out
    s['dots'], s['notes'] = resolve('dots'), resolve('notes')
    yc, vmin, vmax = s.get('y') or {}, min(allv), max(allv)
    zero = yc.get('zero')
    if zero is None:
        zero = vmin >= 0 and vmin <= .6 * vmax
    span = (vmax - vmin) or abs(vmax) or 1
    lo = yc['min'] if yc.get('min') is not None else 0 if zero and vmin >= 0 else vmin - .06 * span
    hi = yc['max'] if yc.get('max') is not None else vmax + .02 * span
    t0, t1, ticks, step = nice_ticks(float(lo), float(hi), int(yc.get('count', 5)))
    t0 = float(yc['min']) if yc.get('min') is not None else t0
    t1 = float(yc['max']) if yc.get('max') is not None else t1
    ticks = [float(v) for v in yc['ticks']] if yc.get('ticks') else [v for v in ticks if t0 - 1e-9 <= v <= t1 + 1e-9]
    dec = f'{step:.10f}'.rstrip('0').rstrip('.')
    s['y'] = {'min': t0, 'max': t1, 'ticks': ticks, 'tick_decimals': int(yc.get('tick_decimals', len(dec.split('.')[1]) if '.' in dec else 0))}
    if t0 != 0:
        warns.append('Y 軸不是從 0 開始：在 caveats 寫一句，避免讀者把落差看得太大')
    s['x'], s['wide'], u = x, True, f'（{s["unit"]}）' if s.get('unit') else ''
    s['table'] = {'head': [s.get('x_name') or '時間'] + [q['name'] + u for q in series], 'rows': [[x[i]] + [q['values'][i] for q in series] for i in range(n)]}
    return allv


CHECK = {'calendar': calendar, 'beads': beads, 'ridge': ridge, 'swarm': swarm, 'track': track, 'seesaw': seesaw, 'wheel': wheel, 'bars': bars, 'line': line}
