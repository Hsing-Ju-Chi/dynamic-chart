// 紙山脊：每一年（或每一組）一片厚紙剪影，像立體書一片片彈起來；球落在重點那一片，前面幾片讓開，球沿著它滾過去。
// rows:[[名稱,[一串值]]…]（舊→新）、focus＝重點那片的序號、peak:{row,label}＝標最高點、x_ends:[開頭,結尾]
CHART.ridge = A => {
  const rows = SPEC.rows, n = rows.length, hk = SPEC.focus, M = Math.max(...rows.map(r => r[1].length)), pk = SPEC.peak ? SPEC.peak.row : -1, ls = A.ls, R = A.R;
  const mx = Math.max(...rows.flatMap(r => r[1]).filter(v => v != null)), asp = clamp(A.w / A.h, .8, 1.5), W = 540 * Math.sqrt(asp), HZ = 318 / mx, GAP = clamp(640 / n, 56, 96), TH = 13, ROLL = [.42, 1.42], GP = 66;
  const part = t => ioC(prog(t, .18, .62)) * (hk < n - 1 ? GP : 0), y0 = (t, k) => (n - 1 - k) * GAP - (k > hk ? part(t) : 0), xs = i => -W / 2 + W * i / (M - 1);
  const pts = []; rows.forEach((r, k) => { const Y = y0(9, k); pts.push([-W / 2, Y, 0], [W / 2, Y, 0]); r[1].forEach((v, i) => v != null && pts.push([xs(i), Y, v * HZ])); });
  const nmW = Math.max(...rows.map(r => tw(String(r[0]), ls * .85, 'Bd'))), pillL = pillW(String(rows[hk][0]), ls), pad = l => ({ l, r: nmW + 26, t: ls * 1.5, b: SPEC.x_ends ? ls * 1.5 : 14 }), s0 = fitCam(pts, .29, .62, A, pad(pillL)).s, cam = fitCam(pts, .29, .62, A, pad(Math.max(6, pillL + 14 - (n - 1 - hk) * GAP * Math.sin(.29) * s0)));
  const V = t => cam(.25 + .05 * outQ(prog(t, 0, 2.4)), .62), s = cam.s;
  const up = (t, k) => { const t0 = -.02 + Math.abs(k - hk) * .045 + (k > hk ? .02 : 0); return 1.571 * (t < t0 ? .06 : lerp(.06, 1, 1 - Math.exp(-7.5 * (t - t0)) * Math.cos(11 * (t - t0)))); };
  // 中間缺值就把那一段斷開
  const sm = Math.max(1, Math.round(5 * 52 / M)), CV = rows.map(r => { const o = []; let q = null; for (let i = 0; i <= M; i++) { const v = i < r[1].length ? r[1][i] : null; if (v == null) { if (q && q.v.length > 1) o.push(smooth(q.x, q.v, Math.min(sm, 9))); q = null; } else { q = q || { x: [], v: [] }; q.x.push(xs(i)); q.v.push(v * HZ); } } return o; });
  const hv = rows[hk][1], i0 = hv.findIndex(v => v != null), i1 = hv.length - 1 - [...hv].reverse().findIndex(v => v != null), zAt = f => { const x = lerp(i0, i1, cl(f)), i = Math.min(i1 - 1, Math.floor(x)), a = hv[i], b = hv[i + 1]; return lerp(a == null ? (b || 0) : a, b == null ? (a || 0) : b, x - i) * HZ; };
  const onR = (t, f) => { const a = up(t, hk), h = zAt(f), p = V(t)(xs(lerp(i0, i1, f)), y0(t, hk) + h * Math.cos(a) + TH / 2, h * Math.sin(a)); return [p[0], p[1] - R]; };
  const rowH = GAP * s * Math.cos(.29) * Math.sin(.62), stp = Math.max(1, Math.ceil(ls * .85 * 1.12 / rowH));
  return {
    D: 2.2, numAt: .36, dur: 3.6,
    labels: t => { const v = V(t), o = []; rows.forEach((r, k) => { const p = v(W / 2, y0(t, k), 0); if (k === hk) { const q = v(-W / 2, y0(t, k), 0); o.push({ text: String(r[0]), cls: 'pill', ax: 1, ay: .5, x: q[0] - 14, y: q[1] - 12, a: prog(t, .1, .28) }); } else if (k === 0 || k === n - 1 || ((n - 1 - k) % stp === 0 && k >= stp && Math.abs(k - hk) * rowH > ls * .4)) o.push({ text: String(r[0]), cls: 'g', size: ls * .85, ax: 0, ay: .8, x: p[0] + 22, y: p[1] - 2, a: prog(t, .5, .8) }); });
      if (pk >= 0) { const vs = rows[pk][1], m = Math.max(...vs.filter(q => q != null)), i = vs.indexOf(m), p = v(xs(i), y0(t, pk), m * HZ), z = ls * .82, w = pillW(SPEC.peak.label, z), rt = p[0] + 14 + w < A.x1; o.push({ text: SPEC.peak.label, cls: 'chip', size: z, ax: rt ? 0 : 1, ay: 1, x: rt ? p[0] + 14 : p[0] - 14, y: p[1] - 8, a: prog(t, .7, .95) }); }
      if (SPEC.x_ends) { const a = v(-W / 2, y0(t, n - 1), 0), b = v(W / 2, y0(t, n - 1), 0); o.push({ text: SPEC.x_ends[0], cls: 'g', size: ls * .85, ax: 0, x: a[0], y: a[1] + 14 + tw(SPEC.x_ends[0], ls * .85, 'Bd') * .19, a: prog(t, .5, .8) }, { text: SPEC.x_ends[1], cls: 'g', size: ls * .85, ax: 1, x: b[0], y: b[1] + 18, a: prog(t, .5, .8) }); } return o; },
    draw(g, t) {
      const v = V(t), c = v(0, (n - 1) * GAP / 2 - 30, 0), dim = prog(t, .35, .75); g.lineJoin = 'round'; softShadow(g, c[0], c[1] + 30 * s, W * .72 * s, ((n - 1) * GAP * .36 + 110) * s, .15);
      for (let k = 0; k < n; k++) { const a = up(t, k), ca = Math.cos(a), sa = Math.sin(a), Y = y0(t, k), hi = k === hk, ln = hi ? INK : mix(INK, '#7E7E79', dim * .75);
        for (const C of CV[k]) { const F = C.map(([x, h]) => v(x, Y + h * ca, h * sa)), T = C.map(([x, h]) => v(x, Y + h * ca + TH * sa, h * sa + TH * ca)), e = F.length - 1, b0 = v(C[0][0], Y, 0), b1 = v(C[e][0], Y, 0);
          g.beginPath(); F.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); for (let i = e; i >= 0; i--) g.lineTo(T[i][0], T[i][1]); g.closePath(); g.fillStyle = hi ? K1.side : '#D2D2CC'; g.fill(); if (hi) { g.strokeStyle = ln; g.lineWidth = LW; g.stroke(); }
          poly(g, [b1, F[e], T[e], v(C[e][0], Y + TH, 0)], hi ? K1.side : '#C9C9C3', ln);
          g.beginPath(); g.moveTo(b0[0], b0[1]); F.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(b1[0], b1[1]); g.closePath();
          const yt = Math.min(...F.map(p => p[1])), yb = Math.max(b0[1], b1[1]), q = g.createLinearGradient(0, yt, 0, yb + .1); q.addColorStop(0, hi ? K1.top : '#FFFFFF'); q.addColorStop(1, hi ? K1.base : '#ECECE7'); g.fillStyle = q; g.fill(); g.strokeStyle = ln; g.lineWidth = LW; g.stroke(); } }
    },
    ball(t) { if (t < ROLL[0]) { const p = onR(t, .02), u = cl(t / ROLL[0]); return [p[0], p[1] - 88 * 4 * u * (1 - u), Math.max(0, 1 - t * 12)]; } const p = onR(t, lerp(.02, .985, ioQ(prog(t, ...ROLL)))); return [p[0], p[1], 0]; }
  };
};
