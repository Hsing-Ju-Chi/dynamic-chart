#!/usr/bin/env python3
"""從 assets/fonts 的 LINE Seed TW 抽出圖上用到的字，變成可以塞進 HTML 的小字型。

為什麼要抽字：整套字型一個粗細就 6 MB 多，一張圖只用到幾十個字；抽出來只有幾十 KB，
而且讀者的電腦沒裝這個字型也看得到同樣的字。只用 Python 內建功能。

LINE Seed TW © LY Corporation，SIL Open Font License 1.1（見 assets/fonts/OFL.txt）。
抽出來的字型保留原本的 name 表（版權與授權文字都在裡面）。
"""
import base64
import gzip
import os
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(os.path.dirname(HERE), 'assets', 'fonts')
KEEP = ('OS/2', 'cmap', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post')


def _tables(data):
    n = struct.unpack('>H', data[4:6])[0]
    out = {}
    for i in range(n):
        tag, _, off, ln = struct.unpack('>4sLLL', data[12 + i * 16:28 + i * 16])
        out[tag.decode('latin1')] = data[off:off + ln]
    return out


def _cmap(tbl):
    """讀 format 4（基本平面）；回傳 {字碼: 字形編號}"""
    n = struct.unpack('>H', tbl[2:4])[0]
    best = None
    for i in range(n):
        pid, eid, off = struct.unpack('>HHL', tbl[4 + i * 8:12 + i * 8])
        if struct.unpack('>H', tbl[off:off + 2])[0] == 4 and (pid, eid) in ((3, 1), (0, 3), (0, 4)):
            best = off
    t = tbl[best:]
    seg = struct.unpack('>H', t[6:8])[0] // 2
    rd = lambda p: struct.unpack('>%dH' % seg, t[p:p + seg * 2])
    end, start, delta = rd(14), rd(16 + seg * 2), rd(16 + seg * 4)
    rp = 16 + seg * 6
    ro = rd(rp)
    m = {}
    for i in range(seg):
        for c in range(start[i], end[i] + 1):
            if c == 0xFFFF:
                continue
            if ro[i] == 0:
                g = (c + delta[i]) & 0xFFFF
            else:
                p = rp + i * 2 + ro[i] + (c - start[i]) * 2
                g = struct.unpack('>H', t[p:p + 2])[0]
                if g:
                    g = (g + delta[i]) & 0xFFFF
            if g:
                m[c] = g
    return m


def _parts(g):
    """複合字形用到的其他字形：[(位置, 字形編號)]"""
    if len(g) < 10 or struct.unpack('>h', g[:2])[0] >= 0:
        return []
    p, out = 10, []
    while True:
        fl, gi = struct.unpack('>HH', g[p:p + 4])
        out.append((p + 2, gi))
        p += 4 + (4 if fl & 1 else 2)
        p += 2 if fl & 8 else 4 if fl & 0x40 else 8 if fl & 0x80 else 0
        if not fl & 0x20:
            return out


def _checksum(b):
    b += b'\0' * (-len(b) % 4)
    return sum(struct.unpack('>%dL' % (len(b) // 4), b)) & 0xFFFFFFFF


def _cmap4(m):
    """寫一張最簡單的 format 4：連續的字碼＋連續的字形編號併成一段"""
    segs = []
    for c in sorted(m):
        if segs and segs[-1][1] == c - 1 and m[c] - c == segs[-1][2]:
            segs[-1][1] = c
        else:
            segs.append([c, c, m[c] - c])
    segs.append([0xFFFF, 0xFFFF, 1])
    n = len(segs)
    e = 0
    while 2 ** (e + 1) <= n:
        e += 1
    sr = 2 * 2 ** e
    body = b''.join([
        struct.pack('>HHHH', n * 2, sr, e, n * 2 - sr),
        b''.join(struct.pack('>H', s[1]) for s in segs), b'\0\0',
        b''.join(struct.pack('>H', s[0]) for s in segs),
        b''.join(struct.pack('>H', s[2] & 0xFFFF) for s in segs),
        b'\0\0' * n])
    sub = struct.pack('>HHH', 4, len(body) + 6, 0) + body
    return struct.pack('>HH', 0, 1) + struct.pack('>HHL', 3, 1, 12) + sub


def subset(path, text):
    """回傳 (小字型的位元組, 字型裡沒有的字)"""
    with gzip.open(path) as f:
        T = _tables(f.read())
    cm = _cmap(T['cmap'])
    long_loca = struct.unpack('>h', T['head'][50:52])[0]
    ng = struct.unpack('>H', T['maxp'][4:6])[0]
    loca = struct.unpack('>%dL' % (ng + 1), T['loca'][:4 * (ng + 1)]) if long_loca else [v * 2 for v in struct.unpack('>%dH' % (ng + 1), T['loca'][:2 * (ng + 1)])]
    glyph = lambda i: T['glyf'][loca[i]:loca[i + 1]]
    chars = sorted({ord(c) for c in text if c not in '\r\n\t'})
    missing = ''.join(chr(c) for c in chars if c not in cm)
    order, seen = [0], {0: 0}

    def add(g):
        if g not in seen:
            seen[g] = len(order)
            order.append(g)
            for _, k in _parts(glyph(g)):
                add(k)
    for c in chars:
        if c in cm:
            add(cm[c])
    nh = struct.unpack('>H', T['hhea'][34:36])[0]
    adv = lambda g: T['hmtx'][g * 4:g * 4 + 4] if g < nh else T['hmtx'][(nh - 1) * 4:(nh - 1) * 4 + 2] + T['hmtx'][nh * 4 + (g - nh) * 2:nh * 4 + (g - nh) * 2 + 2]
    glyf, off = b'', [0]
    for g in order:
        d = bytearray(glyph(g))
        for p, k in _parts(bytes(d)):
            d[p:p + 2] = struct.pack('>H', seen[k])
        d += b'\0' * (-len(d) % 4)
        glyf += bytes(d)
        off.append(len(glyf))
    n = len(order)
    out = {k: T[k] for k in KEEP if k in T}
    out['glyf'] = glyf
    out['loca'] = struct.pack('>%dL' % (n + 1), *off)
    out['hmtx'] = b''.join(adv(g) for g in order)
    out['head'] = T['head'][:8] + b'\0\0\0\0' + T['head'][12:50] + struct.pack('>h', 1) + T['head'][52:]
    out['hhea'] = T['hhea'][:34] + struct.pack('>H', n)
    out['maxp'] = T['maxp'][:4] + struct.pack('>H', n) + T['maxp'][6:]
    out['post'] = struct.pack('>L', 0x00030000) + T['post'][4:32]
    out['cmap'] = _cmap4({c: seen[cm[c]] for c in chars if c in cm})
    tags = sorted(out)
    e = 0
    while 2 ** (e + 1) <= len(tags):
        e += 1
    sr = 16 * 2 ** e
    head = struct.pack('>LHHHH', 0x00010000, len(tags), sr, e, len(tags) * 16 - sr)
    pos, rec, body = 12 + 16 * len(tags), b'', b''
    for t in tags:
        d = out[t]
        rec += struct.pack('>4sLLL', t.encode('latin1'), _checksum(d), pos + len(body), len(d))
        body += d + b'\0' * (-len(d) % 4)
    font = bytearray(head + rec + body)
    adj = (0xB1B0AFBA - _checksum(bytes(font))) & 0xFFFFFFFF
    hp = pos + sum(len(out[t]) + (-len(out[t]) % 4) for t in tags[:tags.index('head')])
    font[hp + 8:hp + 12] = struct.pack('>L', adj)
    return bytes(font), missing


def css(text):
    """圖上全部的字 → (兩個粗細的 @font-face, 字型裡沒有的字)"""
    rules, miss = [], ''
    for fam, name, wt in (('DCEb', 'LINESeedTW-Eb.ttf.gz', 800), ('DCBd', 'LINESeedTW-Bd.ttf.gz', 700)):
        path = os.path.join(FONTS, name)
        if not os.path.exists(path):
            return '', ''
        data, miss = subset(path, text)
        rules.append('@font-face{font-family:%s;font-weight:%d;src:url(data:font/ttf;base64,%s)}' % (fam, wt, base64.b64encode(data).decode()))
    return '\n'.join(rules), miss
