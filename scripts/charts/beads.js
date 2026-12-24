// 落珠成山：一顆珠子代表固定的數量（per），照類別堆成一座座山；球先踩過前面幾座，最後坐在重點那座上面，被一路頂上去。
// rows:[[名稱,數量]…]、focus＝重點那座的序號、per＝一顆珠子代表多少（make_chart.py 算好）
CHART.beads = A => {
  const rows = SPEC.rows, n = rows.length, hk = SPEC.focus, cnt = rows.map(r => Math.round((r[1] || 0) / SPEC.per)), mxc = Math.max(...cnt, 1), ls = A.ls, R = A.R, YAW = .25, PIT = .40, c0 = Math.cos(YAW);
  const pitch = Math.min((A.w - 40) / (n + .3) / c0, A.h * .42), valH = SPEC.fmt(rows[hk][1]), top1 = String(SPEC.number).includes(valH) ? 0 : ls * 1.1, H = (A.h - ls * 2.3 - R * 2 - 30 - top1 - pitch * n * .09) / Math.cos(PIT), PK = 1.6, SP = 1.24, AV = .63;
  let Rb = Math.min(pitch * .60, H * .17), r = Math.cbrt(H * AV * Rb * Rb / (PK * SP * SP * mxc)); if (r > 14) { r = 14; Rb = Math.max(r * 2.6, Math.sqrt(PK * r * SP * SP * r * r * mxc / (AV * H))); }
  const BASE = Math.max(4, (Rb / (SP * r)) ** 2), TAPER = .74, AVG = BASE * (1 - TAPER / 2), LH = r * PK, END = 1.22, FALL = .36, DEP = Rb + 14;
  const rand = rng(7), B = [], tops = [], X = k => (k - (n - 1) / 2) * pitch, EX = Math.min(pitch * .5 + 18, Rb + 26);
  rows.forEach((_, k) => {
    const Nn = cnt[k], L = Math.max(1, Nn / AVG), nl = Math.ceil(L), tl = [], t0 = FALL + .02 * Math.min(k, 14), t1 = END - (k === hk ? 0 : .05 * Math.min(9, Math.abs(hk - k))); let left = Nn, idx = 0;
    for (let i = 0; left > 0; i++) { const want = i >= nl - 1 && left < BASE ? left : Math.min(left, Math.max(Math.min(5, BASE), Math.round(BASE * (1 - TAPER * Math.min(1, (i + .5) / L))))), a = rand() * 6.28;
      for (let q = 0; q < want; q++) { const w = r * SP * Math.sqrt(q + .4), th = a + q * 2.39996, tau = t0 + (t1 - t0) * Math.pow((idx + 1) / Nn, .82); B.push({ k, x: X(k) + w * Math.cos(th), y: w * Math.sin(th), z: r + i * LH + (rand() - .5) * r * .3, tau, j: (rand() - .5) * 60, v: .85 + rand() * .3 }); idx++; }
      left -= want; tl.push(r + i * LH + r); }
    tops.push({ t0, t1, N: Nn, zmax: tl[tl.length - 1] || 0 });
  });
  const zm = Math.max(...tops.map(o => o.zmax)), P0 = [[X(0) - EX, -DEP, -20], [X(n - 1) + EX, -DEP, -20], [X(0) - EX, DEP, 0], [X(n - 1) + EX, DEP, 0], ...tops.map((o, k) => [X(k), 0, o.zmax])];
  const cam = fitCam(P0, YAW, PIT, A, { b: ls * 1.9, t: R * 2 + 30 + top1 }, 1), V = t => cam(YAW - .05 + .05 * outQ(prog(t, 0, 2.4)), PIT), s = cam.s, V1 = V(1.5); B.forEach(b => { b.d = V1(b.x, b.y, b.z)[2]; }); B.sort((a, b) => b.d - a.d);
  const landed = (t, k) => { const o = tops[k]; return t <= o.t0 ? 0 : Math.min(o.N, o.N * Math.pow(cl((t - o.t0) / (o.t1 - o.t0)), 1 / .82)); }, topZ = (t, k) => { const o = tops[k]; return o.N ? landed(t, k) / o.N * o.zmax : 0; };
  const at = (t, k) => { const p = V(t)(X(k), 0, topZ(t, k)); return [p[0], p[1] - R]; };
  const stops = [0, Math.round((n - 1) * .33), Math.round((n - 1) * .67)].filter((k, i, a) => k !== hk && a.indexOf(k) === i), HOP = [...stops.map((k, i) => [i * .55 / Math.max(1, stops.length), k]), [.55, hk]];
  // 名稱：放得下就全標，放不下就隔幾個標一個（頭、尾、重點一定標）
  const nw = Math.max(...rows.map(q => tw(String(q[0]), ls * .9, 'Bd'))), step = Math.max(1, Math.ceil((nw + 22) / (pitch * s * c0))), vals = rows.map(q => SPEC.fmt(q[1])), allV = Math.max(...vals.map(v => tw(v, ls * .85))) + 14 < pitch * s * c0;
  return {
    D: 2.1, numAt: .3, dur: 3.4,
    labels: t => { const v = V(t), o = []; rows.forEach((q, k) => { const on = k === hk, p = v(X(k), -DEP, -20); if (on) o.push({ text: String(q[0]), cls: 'pill', x: p[0], y: p[1] + 16, a: prog(t, .55, .75) }); else if ((k % step === 0 || k === n - 1) && Math.abs(k - hk) * pitch * s * c0 > (nw + pillW(String(rows[hk][0]), ls)) / 2 + 10 && !(k !== n - 1 && k + step > n - 1 && (n - 1 - k) * pitch * s * c0 < nw + 16)) o.push({ text: String(q[0]), cls: 'g', size: ls * .9, x: p[0], y: p[1] + 26, a: 1 });
        if (!on && (allV || k === 0)) { const w = v(X(k), 0, topZ(t, k)), bk = v(X(k) - Rb, DEP, 0); w[1] = Math.min(w[1], bk[1] - 4); o.push({ text: k === 0 && !allV ? vals[k] + SPEC.unit : vals[k], cls: 'e', size: ls * .85, x: Math.max(w[0], A.x0 + tw(vals[k] + SPEC.unit, ls * .85) / 2), y: w[1] - 14 - r * s, ay: 1, a: prog(t, 1.25, 1.5) }); } }); if (top1) { const w = v(X(hk), 0, topZ(t, hk)); o.push({ text: valH, cls: 'e', size: ls, x: w[0], y: w[1] - R * 2 - 12, ay: 1, a: prog(t, 1.45, 1.7) }); } return o; },
    draw(g, t) {
      const v = V(t), a = v(0, 0, 0); softShadow(g, a[0], a[1] + 34 * s, (X(n - 1) + EX) * 1.12, 90 * s, .22);
      box(g, v, X(0) - EX, -DEP, X(n - 1) + EX, DEP, -20, 0, { front: '#FFFFFF', side: FACE.side, top: '#F1F1EC' }, INK, LW);
      const dim = prog(t, 1.2, 1.6), top = A.y0 - 20, FH = A.h * 1.25 / s;
      for (const b of B) { const q = t - b.tau; if (q < -FALL) continue; let z = b.z, x = b.x;
        if (q < 0) { const u = -q / FALL, w = 1 - (1 - u) * (1 - u); z += w * FH * b.v; x += b.j * w; } else if (q < .22) z += r * 1.3 * Math.abs(Math.sin(q * 14)) * (1 - q / .22);
        const p = v(x, b.y, z), kd = b.k === hk ? 'black' : dim > .6 ? 'pale' : 'white'; if (q < 0 && p[1] < top + 70) { if (p[1] < top) continue; g.save(); g.globalAlpha *= cl((p[1] - top) / 70); bead(g, kd, p[0], p[1], r * s); g.restore(); } else bead(g, kd, p[0], p[1], r * s); }
    },
    ball(t) {
      for (let i = 0; i < HOP.length - 1; i++) { const [a, ka] = HOP[i], [b, kb] = HOP[i + 1]; if (t < b) { const u = cl((t - a) / (b - a)), p = arc(at(a, ka), at(b, kb), Math.min(130, A.h * .2) - i * 14, u); return [p[0], p[1], Math.max(0, 1 - u * 5)]; } }
      const p = at(t, hk); return [p[0], p[1] - hopY(t - END, 34, 8, 4), Math.max(0, .7 - (t - .55) * 6)];
    }
  };
};
