// 珠子開球：一顆珠子＝一個項目，球像撞球開球把它們撞散，再照數值排成一群（黑＝中線左邊、白＝右邊）；重點球就是重點項目。
// items:[[名稱,值,大小?]…]（不含重點項目）、ball:{name,value}、scale:'ratio'（倍數，中線＝1 倍）或 'diff'（增減、百分比，中線＝center）
CHART.swarm = A => {
  const ratio = SPEC.scale === 'ratio', L = v => ratio ? Math.log2(v) : v - SPEC.center, ls = A.ls, R = A.R, it0 = SPEC.items.map(q => ({ v: L(q[1]), z: q[2] || 0 })), bl = L(SPEC.ball.value);
  const lo = Math.min(bl, 0, ...it0.map(q => q.v)), hi = Math.max(bl, 0, ...it0.map(q => q.v)), XL = A.x0 + 34, XR = A.x1 - 40, sx = v => XL + (XR - XL) * (v - lo) / (hi - lo || 1), Z0 = sx(0), FOOT = ls * 3.5, CY = A.y0 + ls * .4 + (A.h - FOOT - ls * .4) / 2, HH = (A.h - FOOT - ls * .4) / 2, mz = Math.max(...it0.map(q => q.z)), base = it0.map(q => mz ? .34 + Math.sqrt(q.z / mz) * 1.36 : .62).sort((a, b) => b - a), n = it0.length;
  it0.sort((a, b) => b.z - a.z); it0.forEach((o, i) => { o.b = mz ? .34 + Math.sqrt(o.z / mz) * 1.36 : .62; });
  // 橫的位置＝真實數值；為了疊得緊，最多左右挪一點點，黑白不會越過中線
  function pack(k) { const P = [], G = 1.1; let far = 0;
    for (const o of it0) { const r = o.b * k, X0 = sx(o.v), d = Math.min(14, r * 1.8); let best = null;
      for (const f of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) { let x = X0 + f * d; if (o.v < 0) x = Math.min(x, Z0 - r - 2); else if (o.v > 0) x = Math.max(x, Z0 + r + 2);
        const near = P.filter(p => Math.abs(p.x - x) < p.r + r + G), ys = [0]; for (const p of near) { const s = p.r + r + G, h = Math.sqrt(Math.max(0, s * s - (p.x - x) ** 2)); ys.push(p.y + h + .01, p.y - h - .01); } ys.sort((a, b) => Math.abs(a) - Math.abs(b));
        for (const y of ys) { const c = Math.abs(y) + Math.abs(x - X0) * 2; if (best && c >= best.c) break; if (near.every(p => (p.x - x) ** 2 + (p.y - y) ** 2 >= (p.r + r + G) ** 2 - .05)) { best = { x, y, c }; break; } } }
      P.push({ x: best.x, y: best.y, v: o.v, r }); far = Math.max(far, Math.abs(best.y) + r); if (far > HH * 1.25) return { P, far }; }
    return { P, far }; }
  const sum = base.reduce((a, b) => a + b * b, 0); let k = Math.min(mz ? 24 : 36, Math.sqrt((XR - XL) * HH * .62 / (Math.PI * sum))), res = pack(k); for (let i = 0; i < 9 && res.far > HH; i++) { k *= Math.max(.72, Math.min(.96, Math.sqrt(HH / res.far))); res = pack(k); }
  const LH = Math.min(HH, Math.max(res.far + 46, HH * .45)), P = res.P, rand = rng(21), sq = P.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [sq[i], sq[j]] = [sq[j], sq[i]]; }
  // 開球前：整盤珠子排成一塊
  const cols = Math.max(6, Math.round(Math.sqrt(n * 1.12))), RD = Math.min(A.w * .5 / cols, HH * 1.5 / (n / cols * .87), 34), R0 = RD * .455, rn = Math.ceil(n / cols), topY = CY - rn * RD * .87 / 2, MX = (A.x0 + A.x1) / 2, hitP = [MX + 20, topY - R - 4], ex = [sx(bl), CY], f0 = A.w / 780;
  P.forEach((p, i) => { const s = sq[i], c = s % cols, q = Math.floor(s / cols); p.sx = MX + (c - (cols - 1) / 2 + (q & 1) / 2 - .25) * RD; p.sy = topY + q * RD * .87; const dx = p.sx - hitP[0], dy = p.sy - hitP[1] + 10, d = Math.hypot(dx, dy); p.del = d / 2600; p.ux = dx / d; p.uy = dy / d; p.A = (110 + rand() * 250) * Math.exp(-d / 420) * f0; p.dur = .62 + rand() * .38; p.y += CY; });
  const less = P.filter(p => p.v < 0).length + (bl < 0), more = P.filter(p => p.v > 0).length + (bl > 0), TB = CY + HH + 6, w1 = SPEC.words[0] + ' ' + less.toLocaleString('en-US') + ' ' + SPEC.unit, w2 = SPEC.words[1] + ' ' + more.toLocaleString('en-US') + ' ' + SPEC.unit;
  // 刻度：倍數用 2 的次方，增減用好讀的整數
  const tk = []; if (ratio) for (let e = -6; e <= 8; e++) { if (e >= lo - .02 && e <= hi + .02) tk.push([e, e < 0 ? '1/' + 2 ** -e : String(2 ** e)]); } else { const sp = hi - lo, m = 10 ** Math.floor(Math.log10(sp / 4)), st = [1, 2, 2.5, 5, 10].map(q => q * m).find(q => sp / q <= 6); for (let q = Math.ceil(lo / st); q * st <= hi + 1e-9; q++) tk.push([q * st, fmtN(q * st + SPEC.center)]); }
  const TS = ls * .82, gapOK = (arr => { let last = -1e9; return arr.filter(([v, s]) => { const w = tw(s, TS, 'Bd'), x = sx(v); if (x - w / 2 < last + 18) return v === 0; last = x + w / 2; return true; }); })(tk);
  return {
    D: 2.4, numAt: .62, dur: 3.6,
    labels: t => { const a = prog(t, .8, 1.05), o = gapOK.map(([v, s]) => ({ text: s + (v === 0 && ratio ? ' 倍' : v === 0 && !ratio && SPEC.tick_unit ? SPEC.tick_unit : ''), cls: 'g', size: TS, x: sx(v), y: TB + 16, a }));
      const z = ls * .92, y = TB + ls * 2.05; o.push({ text: w1, cls: 'e', size: z, ax: 0, x: A.x0 + 14 + z * 1.1, y, a, halo: 0 }, { text: w2, cls: 'e', size: z, ax: 1, x: A.x1 - 14, y, a, halo: 0 });
      if (SPEC.ball.name) { const w = pillW(SPEC.ball.name, ls), s = t - .78; o.push({ text: SPEC.ball.name, cls: 'pill', ax: clamp((ex[0] - A.x0) / A.w, .02, .98) > .5 ? clamp((ex[0] + w / 2 - A.x1) / w + .5, .5, 1) : clamp(.5 - (A.x0 - ex[0] + w / 2) / w, 0, .5), ay: 1, x: ex[0], y: CY - R - 46, a: prog(s, .3, .5) }); } return o; },
    draw(g, t) {
      const ax = prog(t, .5, .85); if (ax > 0) { const h = outC(ax); seg(g, [Z0, CY - LH * h], [Z0, CY + (HH + 6) * h], INK, LW, [10, 9]); }
      const a = prog(t, .8, 1.05); if (a > 0) { g.save(); g.globalAlpha *= a; seg(g, [A.x0 + 14, TB], [A.x1 - 14, TB], '#A9A9A4', 2); gapOK.forEach(([v]) => seg(g, [sx(v), TB], [sx(v), TB + 9], '#8E8E89', 2)); const z = ls * .92, y = TB + ls * 2.05 + z * .41; bead(g, 'black', A.x0 + 14 + z * .4, y, z * .36); bead(g, 'white', A.x1 - 14 - tw(w2, z) - z * .72, y, z * .36); g.restore(); }
      if (t < .3) softShadow(g, MX, topY + rn * RD * .87 + 14, cols * RD * .6, 40, .2 * (1 - prog(t, 0, .3)));
      for (const p of P) { const s = t - p.del, u = cl(s / p.dur), e = ioQ(u), b = s <= 0 ? 0 : Math.sin(Math.PI * Math.pow(u, .55)) * p.A * (1 - u * .3), w = u >= 1 ? 1.1 * Math.sin(t * 2.2 + p.sx) : 0; bead(g, p.v < 0 ? 'black' : p.v > 0 ? 'white' : 'gray', lerp(p.sx, p.x, e) + p.ux * b, lerp(p.sy, p.y, e) + p.uy * b + w, lerp(R0, p.r, e) * (1 + .25 * Math.sin(Math.PI * u) * (s > 0 ? 1 : 0))); }
    },
    ball(t) { if (t < .78) { const p = arc(hitP, ex, 120, cl(t / .78)); return [p[0], p[1], Math.max(0, 1 - t * 12)]; } const s = t - .78; return [ex[0], ex[1] - hopY(s, 46, 8, 3.6), s < .1 ? .8 * (1 - s * 10) : 0]; }
  };
};
