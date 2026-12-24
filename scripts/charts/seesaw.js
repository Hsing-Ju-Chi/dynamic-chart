// 翹翹板：兩堆東西站在一塊厚木板上，球砸在多的那邊，整塊板子翹起來。
// left／right:{name,value,text}、per＝一個代表多少（make_chart.py 算好）、icon:'person'（人）、'box'（箱）、'ball'（珠）
CHART.seesaw = A => {
  const S = [SPEC.left, SPEC.right], hv = S[0].value >= S[1].value ? 0 : 1, F = hv ? -1 : 1, cnt = S.map(q => Math.max(1, Math.round(q.value / SPEC.per))), ic = SPEC.icon, PW = ic === 'person' ? 40 : 46, PH = ic === 'person' ? 78 : 46, OV = ic === 'person' ? 15 : 0, R = A.R, ls = A.ls;
  // 每層幾個（下→上）：排成一座下寬上窄的堆
  const stack = c => { let best = null; for (let L = 1; L <= 8; L++) { const b = Math.ceil((c + L * (L - 1) / 2) / L); if (b - L + 1 < 1 && L > 1) break; const o = []; let left = c; for (let j = 0; j < L && left > 0; j++) { const m = Math.min(left, b - j); o.push(m); left -= m; } const q = Math.abs(b * PW - 1.12 * L * (PH - OV)); if (!best || q < best.q) best = { o, q }; } return best.o; };
  const N = cnt.map(stack), GAPX = 62, W = (N[0][0] + N[1][0]) * PW + 28 + GAPX, H = 30, DX = 62, DY = -46, GH = 114, ratio = S[hv].value / Math.max(1e-9, S[1 - hv].value), TILT = Math.min(.235 * clamp(.3 + .7 * Math.log2(ratio), .16, 1), Math.asin(Math.min(.9, 88 / (W / 2))));
  const cxs = [-W / 2 + 14 + N[0][0] * PW / 2, W / 2 - 14 - N[1][0] * PW / 2], topH = j => -H - (N[j].length - 1) * (PH - OV) - PH, hopH = 118;
  // 先在自己的座標裡畫（支點頂＝0,0），再整張放大到版面
  const x0 = -W / 2 - 10, x1 = W / 2 + DX + 14, yT = Math.min(topH(hv) - R * 2 - 50, topH(1 - hv) - Math.sin(TILT) * W * .4 - 14), y1 = GH + 12, lab = ls * 3.3, k = Math.min((A.w - 10) / (x1 - x0), (A.h - lab) / (y1 - yT), 1.9), ox = A.x0 + A.w / 2 - k * (x0 + x1) / 2, oy = A.y0 + (A.h - lab - k * (y1 - yT)) / 2 - k * yT, T = p => [ox + p[0] * k, oy + p[1] * k];
  const ang = t => t <= 0 ? 0 : -F * TILT * (1 - Math.exp(-6.2 * t) * Math.cos(9.2 * t)), rot = (t, x, y) => { const a = ang(t), c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const men = N.flatMap((rows, side) => rows.flatMap((m, j) => [...Array(m)].map((_, i) => ({ x: cxs[side] + (i - (m - 1) / 2) * PW, y: -H - j * (PH - OV), j, light: side !== hv, s: (i * 7 + j * 3) % 5 })))).sort((a, b) => b.j - a.j);
  const hop = (t, m) => m.light ? hopH * (1 + m.j * .28) * Math.max(0, up4(cl((t - .07) / (.42 + m.j * .06)))) + 26 * Math.max(0, up4(cl((t - .55 - m.j * .06) / .22))) : -7 * m.j * Math.max(0, ring(t, 3.2, 9));
  const lw = LW / k, unit = (g, x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK;
    if (ic === 'person') { g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-13, -34, -6.5, -50); g.lineTo(6.5, -50); g.quadraticCurveTo(13, -34, 15, 0); g.quadraticCurveTo(0, 7, -15, 0); g.closePath(); const q = g.createLinearGradient(-15, 0, 15, 0); q.addColorStop(0, '#FFFFFF'); q.addColorStop(.5, '#FBFBF9'); q.addColorStop(1, '#C9C9C3'); g.fillStyle = q; g.fill(); g.stroke(); bead(g, 'white', 0, -60, 16.5); }
    else if (ic === 'box') solid(g, [[-19, -44], [15, -44], [15, -1], [-19, -1]], 9, -7, FACE, INK, lw); else bead(g, 'white', 0, -23, 22.5); g.restore(); };
  const half = [A.x0 + A.w / 2 - k * (x1 - x0) / 2, A.x0 + A.w / 2 + k * (x1 - x0) / 2], lx = side => clamp(T([cxs[side], 0])[0], half[0], half[1]);
  return {
    D: 1.8, numAt: .3, dur: 3,
    labels: t => { const a = prog(t, -.2, 0), y = T([0, GH])[1] + 20, o = [], ws = S.map((q, i) => Math.max(i === hv ? pillW(q.name, ls) : tw(q.name, ls), tw(q.text, ls))), c = [0, 1].map(lx); const over = c[0] + ws[0] / 2 + 24 - (c[1] - ws[1] / 2); if (over > 0) { c[0] -= over / 2; c[1] += over / 2; } c[0] = Math.max(c[0], A.x0 + ws[0] / 2); c[1] = Math.min(c[1], A.x1 - ws[1] / 2);
      S.forEach((q, i) => { o.push({ text: q.name, cls: i === hv ? 'pill' : 'e', x: c[i], y: y + (i === hv ? 0 : ls * .4), a }, { text: q.text, cls: 'e', x: c[i], y: y + ls * 2.05, a: prog(t, .3, .6) }); }); return o; },
    draw(g, t) {
      const a = ang(t); g.save(); g.translate(ox, oy); g.scale(k, k); g.lineJoin = 'round'; softShadow(g, 20, GH + 4, W * .62, 46, .25); seg(g, [-W / 2 - 10, GH], [W / 2 + DX + 10, GH], INK, lw);
      const Tp = [0, 4], P = [-74, GH], B = [74, GH], d = p => [p[0] + DX, p[1] + DY]; poly(g, [Tp, B, d(B), d(Tp)], FACE.side, INK, lw); poly(g, [Tp, B, P], '#FFFFFF', INK, lw);
      const q = (x, y) => rot(t, x, y), p0 = q(-W / 2, 0), p1 = q(W / 2, 0), p2 = q(W / 2, -H), p3 = q(-W / 2, -H); poly(g, [p3, p2, d(p2), d(p3)], '#F3F3EE', INK, lw); poly(g, [p1, p2, d(p2), d(p1)], FACE.side, INK, lw);
      for (const m of men) { const o = q(m.x, m.y - hop(t, m)); unit(g, o[0] + DX * .5, o[1] + DY * .5, a + (m.light ? .16 * Math.sin(m.s + 1) * prog(t, .05, .2) * (1 - prog(t, .5, .9)) : 0)); }
      poly(g, [p0, p1, p2, p3], '#FFFFFF', INK, lw); const e = outC(prog(t, 0, .12)); if (e > 0) { const s = -F * W / 2, m = s + F * W / 2 * e; poly(g, [q(s, 0), q(m, 0), q(m, -H), q(s, -H)], K1.base, INK, lw); } g.restore();
    },
    ball(t) { const u = Math.max(0, t), o = rot(u, cxs[hv], topH(hv) + 7 * (N[hv].length - 1) * Math.max(0, ring(u, 3.2, 9))), s = t - .28, p = T([o[0] + DX * .5, o[1] + DY * .5]); return [p[0], p[1] - R * .8 - hopY(s, 44, 6.4, 2.6), Math.max(0, 1 - t * 7)]; }
  };
};
