// 立體折線：球從左滾到右，滾過的地方長出一片厚紙，頂邊留下重點色的軌跡；兩條線以上改畫成有厚度的紙帶。
// x:[時間…]、series:[{name,values}…]、dots、notes（球滾到那裡才出現）、y:{min,max,ticks}
CHART.line = A => {
  const S = SPEC.series, n = SPEC.x.length, multi = S.length > 1, yA = SPEC.y, ls = A.ls, R = A.R, slab = !multi && yA.min === 0, den = lerp(.5, 1, cl((A.w / n - 2) / 5)), DX = 17 * den, DY = -13 * den, TH = (multi ? 11 : 12) * den, D = 4.2;
  const tz = ls * .84, tf = v => fmtN(v, yA.tick_decimals), tkW = Math.max(...yA.ticks.map(v => tw(tf(v), tz, 'Bd'))), last = s => { for (let i = n - 1; i >= 0; i--) if (s.values[i] != null) return i; return 0; }, eT = s => (multi ? s.name + ' ' : '') + SPEC.fmt(s.values[last(s)]) + (SPEC.head_suffix || ''), eW = Math.max(...S.map(s => tw(eT(s), ls)));
  const X0 = A.x0 + tkW + 20, X1 = A.x1 - DX * .5 - eW - R - 18, Y1 = A.y0 + ls * 1.25 + R * 2, Y0 = A.y1 - tz * 1.7, X = i => X0 + (X1 - X0) * i / (n - 1), Yv = v => Y0 - (Y0 - Y1) * (v - yA.min) / (yA.max - yA.min);
  const pxs = (X1 - X0) / (n - 1), fine = Math.max(1, Math.round(pxs / 9)), CO = j => ({ top: [K1.base, '#62625D', '#FFFFFF', K2.base][j % 4], side: [mix(ACC, INK, .15), '#1C1C1C', '#D0D0CA', K2.deep][j % 4] });
  // 每條線切成沒有缺值的幾段；點是 [畫面x, 畫面y]
  const CV = S.map(s => { const o = []; let q = null; for (let i = 0; i <= n; i++) { const v = i < n ? s.values[i] : null; if (v == null) { if (q) o.push(SPEC.step ? q.x.flatMap((x, k) => k ? [[x, q.v[k - 1]], [x, q.v[k]]] : [[x, q.v[k]]]) : smooth(q.x, q.v, fine)); q = null; } else { q = q || { x: [], v: [] }; q.x.push(X(i)); q.v.push(Yv(v)); } } return o; });
  const cut = (C, hx) => { const o = []; for (let i = 0; i < C.length; i++) { if (C[i][0] <= hx + 1e-6) { o.push(C[i]); continue; } if (i && C[i - 1][0] < hx) { const a = C[i - 1], b = C[i]; o.push([hx, lerp(a[1], b[1], (hx - a[0]) / (b[0] - a[0]))]); } break; } return o; };
  const ez = u => u < .1 ? u * u / .18 : u > .9 ? 1 - (1 - u) ** 2 / .18 : (u - .05) / .9, hEnd = X(last(S[0])), headX = t => Math.min(hEnd, X0 + (X1 - X0) * ez(prog(t, .12, D - .1)));      // 起步、收尾稍微慢一點
  // 球是真的滾在地形上：半徑範圍內最高的那一點把它頂住
  const flat0 = CV[0].flat(), ballY = x => { let y = 1e9, b = flat0[0]; for (const p of flat0) { const d = Math.abs(p[0] - x); if (p[0] <= x) b = p; if (d < R && p[0] <= x + R * .35) y = Math.min(y, p[1] - Math.sqrt(R * R - d * d)); } return y > 1e8 ? b[1] - R : y; };
  const ribbon = (g, P, w, K) => { const tr = (dx, dy, c, lw) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }, N = 7;
    g.lineJoin = 'round'; g.lineCap = 'round'; tr(DX, DY, INK, w + LW * 2); for (let k = N; k > 0; k--) tr(DX * k / N, DY * k / N, K.side, w); tr(0, 0, INK, w + LW * 2); tr(0, 0, K.top, w); };
  const xt = (() => { if (SPEC.xticks) return SPEC.xticks; const ys = SPEC.x.map(s => (/^(\d{4})/.exec(s) || [])[1]);
    if (n > 12 && ys.every(Boolean) && new Set(ys).size >= 3) { let ix = []; ys.forEach((y, i) => { if (!i || y !== ys[i - 1]) ix.push(i); }); if (ix.length > 2 && ix[1] - ix[0] < (ix[2] - ix[1]) * .5) ix = ix.slice(1); const k = Math.ceil(ix.length / Math.max(2, Math.floor((X1 - X0) / 130))); return ix.filter((_, j) => j % k === 0).map(i => ({ i, label: ys[i] })); }
    const w = Math.max(...SPEC.x.map(s => tw(s, tz, 'Bd'))) + 24, m = Math.max(2, Math.min(n, Math.floor((X1 - X0) / w) + 1)), st = Math.ceil((n - 1) / (m - 1)), o = []; for (let i = 0; i < n; i += st) o.push({ i, label: SPEC.x[i] }); return o; })();
  // 註記的位置先排好：不壓到線，會撞在一起就往上推
  const surf = (a, b) => { let y = 1e9; for (const p of CV.flat(2)) if (p[0] + DX >= a && p[0] <= b) y = Math.min(y, p[1] + DY); return y; };
  const NT = SPEC.notes.map(q => { const x = X(q.i), y = Yv(S[q.series].values[q.i]), z = ls, sz = ls * .8, w = Math.max(tw(q.label, z), q.sub ? tw(q.sub, sz, 'Bd') : 0), h = z * 1.05 + (q.sub ? sz * 1.2 : 0), below = q.pos === 'below', tx = clamp(x + DX * .5, X0 + w / 2 + 16, A.x1 - w / 2 - 6); return { q, x, y, w, h, z, sz, tx, below, ty: below ? Math.min(y + 44, Y0 - h - 8) : Math.min(y - 44 + DY - h, surf(tx - w / 2 - 4, tx + w / 2 + 4) - TH / 2 - 18 - h) }; }).sort((a, b) => a.x - b.x);
  NT.forEach((o, i) => { for (let r = 0; r < 3; r++) for (let k = 0; k < i; k++) { const p = NT[k]; if (p.below === o.below && Math.abs(p.tx - o.tx) < (p.w + o.w) / 2 + 16 && o.ty < p.ty + p.h + 10 && o.ty + o.h > p.ty - 10) o.ty = o.below ? p.ty + p.h + 12 : p.ty - o.h - 12; } o.ty = Math.max(o.ty, A.y0 - ls * .2); });
  const ends = S.map((s, j) => ({ j, x: X(last(s)) + DX * .5 + (j ? R * .72 : R) + 16, y: j ? Yv(s.values[last(s)]) - TH / 2 : ballY(hEnd) + DY * .5 - TH / 2, t: eT(s) })); [...ends].sort((a, b) => a.y - b.y).forEach((o, i, all) => { if (i && o.y - all[i - 1].y < ls * 1.15) o.y = all[i - 1].y + ls * 1.15; });
  return {
    D, numAt: D - .35, dur: 5.6, labelsOver: true,
    labels: t => { const o = [], x = headX(t), e = prog(t, D - .1, D + .15), run = prog(t, 0, .15) * (1 - prog(t, D - .3, D - .1)), i = clamp(Math.floor((x - X0) / pxs + 1e-6), 0, n - 1);
      if (SPEC.unit) o.push({ text: SPEC.unit, cls: 'g', size: tz, ax: 0, x: A.x0, y: Yv(yA.ticks[yA.ticks.length - 1]) - tz * 1.95 });
      yA.ticks.forEach(v => o.push({ text: tf(v), cls: 'g', size: tz, ax: 1, ay: .5, x: X0 - 16, y: Yv(v) }));
      xt.forEach(q => { const w = tw(q.label, tz, 'Bd'); o.push({ text: q.label, cls: 'g', size: tz, x: clamp(X(q.i), A.x0 + w / 2, A.x1 - w / 2), y: Y0 + 20 }); });
      const v = S[0].values[i], hs = SPEC.x[i] + '　' + (v == null ? '' : SPEC.fmt(v) + (SPEC.head_suffix || '')), hw = pillW(hs, ls);
      NT.forEach(q => { const near = run > 0 && Math.abs(q.tx - x) < (q.w + hw) / 2 + 20, a = prog(x, q.x, q.x + 30) * (near ? 1 - run : 1); o.push({ text: q.q.label, cls: 'e', size: q.z, x: q.tx, y: q.ty, a }); if (q.q.sub) o.push({ text: q.q.sub, cls: 'g', size: q.sz, x: q.tx, y: q.ty + q.z * 1.08, a }); });
      if (run > 0 && v != null) o.push({ text: hs, cls: 'pill', x: clamp(x + DX * .5, X0 + hw / 2 + 6, A.x1 - hw / 2), y: ballY(x) + DY * .5 - R - TH / 2 - 16, ay: 1, a: run });
      ends.forEach(q => o.push({ text: q.t, cls: 'e', size: ls, ax: 0, ay: .5, x: q.x, y: q.y, a: e })); return o; },
    draw(g, t) {
      const x = headX(t); yA.ticks.forEach(v => seg(g, [X0, Yv(v)], [X1 + DX, Yv(v)], 'rgba(20,20,20,.13)', 2)); xt.forEach(q => seg(g, [X(q.i), Y0], [X(q.i), Y0 + 10], G9, 2));
      if (slab) { softShadow(g, (X0 + x) / 2 + 20, Y0 + 6, (x - X0) * .56 + 40, 34, .2);
        for (const C of CV[0]) { const P = cut(C, x); if (P.length < 2) continue; const e = P[P.length - 1], b = P[0]; poly(g, [[e[0], Y0], e, [e[0] + DX, e[1] + DY], [e[0] + DX, Y0 + DY]], '#D6D6D1', INK);
          g.beginPath(); g.moveTo(b[0], Y0); P.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(e[0], Y0); g.closePath(); const q = g.createLinearGradient(0, Y1, 0, Y0); q.addColorStop(0, '#FFFFFF'); q.addColorStop(1, '#ECECE7'); g.fillStyle = q; g.fill(); g.strokeStyle = INK; g.lineWidth = LW; g.stroke(); } }
      for (let j = S.length - 1; j >= 0; j--) for (const C of CV[j]) { const P = cut(C, x); if (P.length < 2) continue;
        if (!slab) { g.save(); g.translate(8, 26); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = 'rgba(20,20,20,.07)'; g.lineWidth = TH + 6; g.lineJoin = 'round'; g.stroke(); g.restore(); }
        ribbon(g, P, TH, CO(j)); }
      g.lineCap = 'round'; seg(g, [X0 - 6, Y0], [X1 + DX, Y0], INK, LW * 1.1);
      SPEC.dots.forEach(d => { const a = prog(x, X(d.i), X(d.i) + 14); if (a > 0) bead(g, slab || d.series ? 'black' : 'white', X(d.i) + DX * .5, Yv(S[d.series].values[d.i]) + DY * .5 - TH / 2 - 6, 11 * outB(a, 2)); });
      NT.forEach(q => { const a = prog(x, q.x, q.x + 30), X2 = clamp(q.x + DX * .5, q.tx - q.w / 2 + 10, q.tx + q.w / 2 - 10), y0 = q.below ? q.y + 14 : q.y + DY * .5 - TH / 2 - 4, y1 = q.below ? q.ty - 8 : q.ty + q.h + 8; if (a <= 0 || Math.abs(y1 - y0) < 12) return; g.save(); g.globalAlpha *= a; seg(g, [q.x + DX * .5, y0], [X2, y1], INK, 2.4); g.restore(); });
      for (let j = 1; j < S.length; j++) { const P = cut(CV[j].flat(), x); if (P.length) { const e = P[P.length - 1]; bead(g, ['accent', 'black', 'white', 'second'][j % 4], e[0] + DX * .5, e[1] + DY * .5 - TH / 2 - R * .6, R * .72); } }
    },
    ball(t) { const x = headX(t); return [x + DX * .5, ballY(x) + DY * .5 - TH / 2, t > 0 && t < .12 ? 1 - t / .12 : 0]; }
  };
};
