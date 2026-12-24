// 立體跑道：每條跑道的長度＝現在是起點的幾倍；起跑時大家都在 1 倍那條線，球一落地，有人衝出去、有人退回來。
// rows:[[名稱,倍數]…]（第一條是主角，make_chart.py 會把 focus 排到第一條）、base＝1 倍那條線的說明
CHART.track = A => {
  const rows = SPEC.rows, n = rows.length, Lm = Math.max(1, ...rows.map(q => q[1])), LANE = clamp(640 / n, 98, 176), WD = LANE * .846, Z = 30, r = Math.min(25, WD * .29), RUN = [.10, 1.15], FS = Math.min(50, WD * .56), R = A.R;
  const vt = rows.map(q => SPEC.fmtx(q[1])), nW = Math.max(...rows.map(q => tw(String(q[0]), FS))), on = rows.every(q => tw(String(q[0]), FS) + 46 + r * 2 < 950 / Lm * Math.min(1, q[1])), LEN = on ? 950 : 950 - Math.min(260, nW * .7), U = LEN / Lm, PRE = on ? 0 : nW + 26, BG = 46, off = i => i ? r * 1.3 + 34 : r * 1.6 + 44, vy = i => Math.max(U * rows[i][1] + off(i), rows[i][1] < 1 || U * rows[i][1] + off(i) < U + BG ? U + BG : 0), BS = FS * .9, BX = -(Z * .8 + 30 + BS / 2), BY = U - 38, tip3 = i => vy(i) + tw(vt[i], FS);
  const pts = []; rows.forEach((_, i) => { for (const x of [i * LANE, i * LANE + WD]) pts.push([x, -PRE, 0], [x, U * rows[i][1], Z], [x, tip3(i), 0], [x, U, 0]); }); pts.push([BX - BS * .6, U, 0], [BX - BS * .5, BY - tw(SPEC.base, BS, 'Bd'), 0]);
  const cam = fitCam(pts, .71, .70, A, { t: R * 1.2, b: 24, l: 6, r: 6 }), V = t => cam(.66 + .05 * outQ(prog(t, 0, 2.4)), .70), s = cam.s, rs = r * s;
  const len = (t, i) => { const u = prog(t, RUN[0] + i * .02, RUN[1] + (i ? -.05 * i : 0)); return U * lerp(1, rows[i][1], i ? outB(u, .9) : ioQ(u)); }, tip = (t, i) => V(t)(i * LANE + WD / 2, len(t, i) - r * .7, Z);
  // 字躺在跑道的平面上，順著跑道走
  const lay = (g, v, x, y, z, str, size, o) => { const p = v(x, y, z), k = v.s; g.save(); g.transform(v.sin * k, -v.cos * v.sp * k, v.cos * k, v.sin * v.sp * k, p[0], p[1]); text(g, str, 0, size * MID, { size, ...o }); g.restore(); };
  return {
    D: 2.4, numAt: .7, dur: 3.4, ballK: Math.min(1, rs / 17),
    draw(g, t) {
      const v = V(t), c = v(n * LANE / 2, LEN * .5, 0); softShadow(g, c[0], c[1] + 40 * s, A.w * .55, A.w * .36, .12);
      const a0 = prog(t, -.2, .05), dash = [10, 9]; seg(g, v(BX - BS * .6, U, 0), v(n * LANE + 14, U, 0), INK, LW, dash); lay(g, v, BX, BY, 0, SPEC.base, BS, { w: 'Bd', color: G6, ax: 1 });
      const dim = prog(t, .9, 1.3);
      for (let i = 0; i < n; i++) { const L = len(t, i), hi = i === 0, o = hi ? prog(t, 0, .1) : 0, C = { front: mix('#FFFFFF', K1.base, o), side: mix('#D6D6D1', K1.side, o), top: mix('#FBFBF9', K1.base, o) }, ln = hi ? INK : mix(INK, '#7E7E79', dim * .7), x = i * LANE;
        poly(g, [v(x + 10, -4, 0), v(x + WD + 16, -4, 0), v(x + WD + 16, L + 4, 0), v(x + 10, L + 4, 0)].map(p => [p[0] + 4, p[1] + 12 * s]), 'rgba(20,20,20,.07)');
        box(g, v, x, 0, x + WD, L, 0, Z, C, ln, LW); if (L > U + 2) seg(g, v(x, U, Z), v(x + WD, U, Z), ln, LW, dash);
        lay(g, v, x + WD / 2, on ? 22 : -20, on ? Z : 0, String(rows[i][0]), FS, { ax: on ? 0 : 1, color: hi && on ? (o > .5 ? K1.on : INK) : INK });
        const e = prog(t, RUN[1] + .02 + i * .04, RUN[1] + .25 + i * .04); if (e > 0) lay(g, v, x + WD / 2, vy(i) + (1 - outC(e)) * 20, 0, vt[i], FS, { a: e });
        if (i) { const p = tip(t, i); softShadow(g, p[0] + 5, p[1] + 1, rs * 1.1, rs * .55, .4); bead(g, 'white', p[0], p[1] - rs * .9, rs); } }
      const p = tip(t, 0); if (t >= 0) softShadow(g, p[0] + 6, p[1] + 1, R * 1.1, R * .55, .45);
    },
    ball(t) { const p = tip(Math.max(0, t), 0), q = R * Math.min(1, rs / 17); return [p[0], p[1] - q * .9 - hopY(t - RUN[1], 30, 8, 4), Math.max(0, 1 - t * 10)]; }
  };
};
