// 方塊月曆：列 × 欄的方格（例如 年 × 月），球一落下，方塊像漣漪一圈圈長高；
// 球再沿著重點那一排滾過去，滾過的變成重點色。
// rows:[[列名,[每欄的值]]…]（舊→新）、cols:[欄名…]、focus:{col:欄的序號} 或 {row:列的序號}
CHART.calendar = A => {
  const { rows, cols } = SPEC, N = rows.length, M = cols.length, byCol = SPEC.focus.col != null, hm = byCol ? SPEC.focus.col : -1, hr = byCol ? -1 : SPEC.focus.row;
  const mx = Math.max(...rows.flatMap(r => r[1]).filter(v => v != null)), HM = Math.max(.475 * Math.sqrt(M * N), .3 * Math.max(M, N) * .9), HZ = HM / mx, TH = .55 * Math.min(1.2, Math.max(M, N) / 12), E = .22;
  const hit = byCol ? [Math.min(M - 1, Math.floor(M / 3)), Math.floor(N / 2)] : [Math.floor(M / 2), Math.floor(N / 3)], path = byCol ? rows.map((_, k) => [hm, k]) : cols.map((_, m) => [m, hr]), Q = path.length, ROLL = [.62, 1.62];
  const cy = k => N - 1 - k + .5, ls = A.ls;                      // 舊的排在後面
  const show = (list, on) => { const o = new Set([0, list.length - 1]); if (on >= 0) o.delete(on); return o; }, sc = show(cols, hm), sr = show(rows, hr), W = s => tw(s, ls * .9, 'Bd');
  const far = [], hz = (m, k) => rows[k][1][m] == null ? .1 : .12 + rows[k][1][m] * HZ;
  for (const x of [-E, M + E]) for (const y of [-E, N + E]) far.push([x, y, -TH], [x, y, 0]);
  rows.forEach((r, k) => r[1].forEach((v, m) => far.push([m + .5, cy(k), hz(m, k)])));
  const cam = fitCam(far, .75, .60, A, { l: sc.has(0) ? W(cols[0]) * .8 : 20, r: sr.has(0) ? W(String(rows[0][0])) * .8 : 20, t: A.R * 1.4, b: ls * 1.5 });
  LW = clamp(cam.s * .068, 1.3, LW); const R = A.R;
  const V = t => { const u = ioC(prog(t, -.25, .95)), dr = .05 * outQ(prog(t, .9, 3)); return cam(lerp(.16, .70, u) + dr, lerp(1.12, .60, u), lerp(.92, 1, u)); };
  const dmax = Math.hypot(Math.max(hit[0], M - hit[0]), Math.max(hit[1], N - hit[1])), at = i => ROLL[0] + (ROLL[1] - ROLL[0]) * i / Math.max(1, Q - 1), onIdx = (m, k) => byCol ? (m === hm ? k : -1) : (k === hr ? m : -1);
  const zAt = (t, m, k) => { const v = rows[k][1][m]; if (v == null) return .1; const d = Math.hypot(m - hit[0], k - hit[1]), t0 = .03 + d * .42 / Math.max(8, dmax), i = onIdx(m, k); return .12 + v * HZ * outB(prog(t, t0, t0 + .55), 1.9) - (i >= 0 ? .5 * Math.min(1, HM / 5) * ring(t - at(i), 4, 11) : 0) - .1 * (d < .5 ? Math.max(0, ring(t, 5, 12)) : 0); };
  const top = (t, m, k) => { const p = V(t)(m + .5, cy(k), Math.max(0, zAt(t, m, k))); return [p[0], p[1] - R * .92]; };
  return {
    D: 2.7, numAt: .78, dur: 3.9,
    labels: t => { const v = V(t), a = prog(t, .75, 1), o = [], z = ls * .9;
      cols.forEach((s, m) => { const on = m === hm; if (!on && !sc.has(m)) return; if (!on && hm >= 0 && Math.abs(m - hm) * cam.s * .7 < ls * 2.2) return; const p = v(m + .5, -E, -TH); o.push({ text: s, cls: on ? 'pill' : 'g', size: on ? ls : z, ax: 1, x: p[0] + (on ? 4 : 0), y: p[1] + (on ? 14 : 16), a }); });
      rows.forEach((r, k) => { const on = k === hr; if (!on && !sr.has(k)) return; if (!on && hr >= 0 && Math.abs(k - hr) * cam.s * .7 < ls * 2.2) return; const p = v(M + E, cy(k), -TH); o.push({ text: String(r[0]), cls: on ? 'pill' : 'g', size: on ? ls : z, ax: 0, x: p[0] + 6, y: p[1] + 14, a }); }); return o; },
    draw(g, t) {
      const v = V(t), c = v(M / 2, N / 2, -TH), sx = cam.s * (M + N) * .44; softShadow(g, c[0] + 10, c[1] + cam.s * .9, sx, sx * .62, .16);
      box(g, v, -E, -E, M + E, N + E, -TH, 0, { front: '#FFFFFF', side: FACE.side, top: '#EFEFEA' }, INK, 3);
      const ln = mix(INK, '#8F8F8A', prog(t, .7, 1.1) * .8), G = .06;
      for (let k = 0; k < N; k++) for (let m = 0; m < M; m++) { const i = onIdx(m, k), q = i >= 0 ? at(i) : 0, on = i >= 0 ? prog(t, q - .03, q + .09) : 0, y = cy(k);
        box(g, v, m + G, y - .5 + G, m + 1 - G, y + .5 - G, 0, Math.max(0, zAt(t, m, k)), { front: mix('#FFFFFF', K1.base, on), top: mix('#FBFBF9', K1.top, on), side: mix('#D3D3CD', K1.side, on) }, on ? INK : ln, LW); }
    },
    ball(t) {
      if (t < .001) return [...top(0, ...hit), 1]; const P = path;
      if (t < ROLL[0]) { const p = arc(top(0, ...hit), top(ROLL[0], ...P[0]), Math.min(210, A.h * .28), t / ROLL[0]); return [p[0], p[1], Math.max(0, 1 - t * 14)]; }
      const q = cl((t - ROLL[0]) / (ROLL[1] - ROLL[0])) * (Q - 1), k = Math.min(Q - 2, Math.floor(q)), f = q - k;
      if (Q > 1 && q < Q - 1) { const a = top(t, ...P[k]), b = top(t, ...P[k + 1]); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - R * Math.sin(Math.PI * f), 0]; }
      const e = top(t, ...P[Q - 1]); return [e[0], e[1] - hopY(t - ROLL[1], 40, 7.5, 3.4), 0];
    }
  };
};
