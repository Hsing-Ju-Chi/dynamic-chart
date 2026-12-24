#!/usr/bin/env python3
"""讀 Excel（.xlsx），只用 Python 內建功能。

命令列（先看裡面長怎樣）：python3 read_xlsx.py 檔案.xlsx
在 計算.py 裡用：把下面的 read_xlsx 整段貼過去，read_xlsx('資料/檔案.xlsx') → {工作表名稱: [[第一列…], [第二列…]]}

日期格式的儲存格會變成 '2026-03-01' 這種文字；空格是 None；公式取它存檔當下算好的結果。
舊的 .xls 讀不了，請使用者另存成 .xlsx 或 .csv。
"""
import sys


def read_xlsx(path):
    import datetime as dt
    import re
    import zipfile
    import xml.etree.ElementTree as ET
    z = zipfile.ZipFile(path)
    tag = lambda e: e.tag.rsplit('}', 1)[-1]
    xml = lambda n: ET.fromstring(z.read(n)) if n in z.namelist() else None
    text = lambda e: ''.join(t.text or '' for t in e.iter() if tag(t) == 't')
    root = xml('xl/sharedStrings.xml')
    shared = [text(si) for si in root] if root is not None else []
    # 哪些格式是日期：內建 14～22，或自訂格式裡有 y、m、d
    dates, st = set(), xml('xl/styles.xml')
    if st is not None:
        fmts = {e.get('numFmtId'): e.get('formatCode', '') for e in st.iter() if tag(e) == 'numFmt'}
        for xfs in (e for e in st if tag(e) == 'cellXfs'):
            for i, xf in enumerate(xfs):
                n = xf.get('numFmtId', '0')
                if 14 <= int(n) <= 22 or re.search(r'[yd]|m+[^:]*$', re.sub(r'"[^"]*"|\[[^\]]*\]', '', fmts.get(n, '')), re.I):
                    dates.add(str(i))
    base = dt.datetime(1899, 12, 30)
    links = {e.get('Id'): e.get('Target') for e in xml('xl/_rels/workbook.xml.rels')}
    out = {}
    for s in (e for e in xml('xl/workbook.xml').iter() if tag(e) == 'sheet'):
        rid = next(v for k, v in s.attrib.items() if k.endswith('}id'))
        name = links[rid].lstrip('/')
        sheet, rows = xml(name if name.startswith('xl/') else 'xl/' + name), []
        for r in (e for e in sheet.iter() if tag(e) == 'row'):
            row = []
            for c in (e for e in r if tag(e) == 'c'):
                col = 0
                for ch in re.match(r'[A-Z]*', c.get('r', '')).group():
                    col = col * 26 + ord(ch) - 64
                row += [None] * (max(col, len(row) + 1) - 1 - len(row))
                v, t = next((e.text for e in c if tag(e) == 'v'), None), c.get('t')
                if t == 'inlineStr':
                    v = text(c)
                elif t == 's':
                    v = shared[int(v)]
                elif v is not None and t in (None, 'n'):
                    v = float(v)
                    if c.get('s') in dates:
                        d = base + dt.timedelta(days=v)
                        v = d.strftime('%Y-%m-%d' if v == int(v) else '%Y-%m-%d %H:%M')
                    elif v == int(v):
                        v = int(v)
                row.append(v)
            k = int(r.get('r') or len(rows) + 1)
            rows += [[] for _ in range(k - 1 - len(rows))] + [row]
        out[s.get('name')] = rows
    return out


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    for name, rows in read_xlsx(sys.argv[1]).items():
        print(f'[{name}] {len(rows)} 列')
        for r in rows[:8]:
            print('  ', r)
