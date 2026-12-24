// 日輪：一天一根齒，一整年繞成一圈；球停在輪子頂端，輪子轉過一年，重點那天轉上來，球就掉進缺口（或被那天頂高）。
// 靠近頂端的日子會被放大，所以看得到每週的起伏。days:[[日期,值]…]、focus＝重點那天的序號
CHART.wheel = A => {
  const D0 = SPEC.days, n = D0.length, mx = Math.max(...D0.map(d => d[1])), hk = SPEC.focus, ls = A.ls, R = A.R, RO = 412, S = Math.min(A.w / (RO * 2 + 24), A.h / (RO * 2 + 4)), C = [A.x0 + A.w / 2 - 6, A.y0 + A.h / 2 + 12 * S], R0 = 150 * S, LEN = 200 * S, EX = [30 * S, -23 * S], SPIN = [0, 1.12];
  const rad = D0.map(d => R0 + LEN * Math.max(0, d[1]) / mx), dt = D0.map(d => /^\d{4}-\d{2}-\d{2}$/.test(d[0]) ? new Date(d[0] + 'T00:00:00Z') : null), wk = dt.map(d => d && d.getUTCDay() % 6 === 0);
  const TK = 46 * cl((n - 24) / 90), TW = 3.3, BS = (180 - TK) / (n / 2), FX = x => (BS * x + TK * Math.tanh(x / TW)) * Math.PI / 180;       // 離頂端 x 天 → 角度
  const ease = u => { const a = .78; return u < a ? (u / a) * .985 * (2 - u / a) : .985 + .015 * outQ((u - a) / (1 - a)); };
  const phase = t => { const u = prog(t, ...SPIN), s = t - SPIN[1] - .16; return (t < 0 ? 0 : hk * (u >= 1 ? 1 : ease(u))) + (s > 0 ? .82 * ring(s, 2.6, 6) : 0); }, wrapD = d => ((d + n / 2) % n + n) % n - n / 2;
  const surf = t => { const p = phase(t), i = Math.round(p); let m = 0, W = 0; for (let k = -1; k <= 1; k++) { const w = Math.max(0, 1 - Math.abs(p - (i + k)) / 1.05); m += rad[((i + k) % n + n) % n] * w; W += w; } return m / W; };
  const DROP = SPIN[1], base = C[1] - rad[hk] - R * .94, before = t => C[1] - surf(Math.min(t, DROP - .02)) - R * .94, name = i => dt[i] ? `${dt[i].getUTCMonth() + 1}/${dt[i].getUTCDate()}` : String(D0[i][0]);
  const hub = (R0 - 16 * S) * 1.62, HS = (() => { let z = 78 * S; const w = Math.max(...D0.map((_, i) => name(i).length)), s = D0.map((_, i) => name(i)).find(q => q.length === w); while (z > 20 && tw(s, z) > hub) z -= 1; return z; })();
  // 月份標在輪子外圈，跟著輪子轉
  const mon = []; dt.forEach((d, i) => { if (d && d.getUTCDate() === 15) mon.push([i, d.getUTCMonth() + 1 + ' 月']); }); const MS = ls * .8, p92 = [...rad].sort((a, b) => a - b)[Math.floor(n * .92)], MR = p92 + 40 * S + MS * .8;
  return {
    D: 2.2, numAt: 1.12, dur: 4,
    labels: t => { const p = phase(t), a = prog(t, SPIN[1] + .05, SPIN[1] + .4), i = clamp(Math.round(p), 0, n - 1); return [{ text: name(t > SPIN[1] ? hk : i), cls: 'e', size: HS, halo: 0, x: C[0], y: C[1], ay: .5 }, ...mon.filter(q => Math.abs(wrapD(q[0] - p)) > 7).map(([j, s]) => { const th = FX(wrapD(j - p)) - Math.PI / 2; return { text: s, cls: 'g', size: MS, x: C[0] + EX[0] * .7 + MR * Math.cos(th), y: C[1] + EX[1] * .5 + MR * Math.sin(th), ay: .5, a }; })]; },
    draw(g, t) {
      const p = phase(t); g.lineJoin = 'round'; softShadow(g, C[0] + 20 * S, C[1] + p92 * .97, p92 * .95, 60 * S, .22);
      const ord = D0.map((_, i) => [wrapD(i - p), i]).sort((a, b) => a[0] - b[0]), pts = ord.map(([x, i]) => { const a0 = FX(Math.max(-n / 2, x - .5)) - Math.PI / 2, a1 = FX(Math.min(n / 2, x + .5)) - Math.PI / 2, r = rad[i]; return [C[0] + r * Math.cos(a0), C[1] + r * Math.sin(a0), C[0] + r * Math.cos(a1), C[1] + r * Math.sin(a1), a0, a1, i]; });
      const path = new Path2D(); pts.forEach((q, j) => { j ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1]); path.lineTo(q[2], q[3]); }); path.closePath();
      // 輪廓：放大的那幾天用正常墨線，擠在一起的日子線變細變淡（不然會糊成一圈黑鋸齒）
      const deg = q => (q[5] - q[4]) * 180 / Math.PI, zm = q => cl((deg(q) - .9) / 4), P = (r, a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];
      const contour = () => { for (let j = 0; j < pts.length; j++) { const q = pts[j], o = pts[(j + pts.length - 1) % pts.length], z = Math.max(zm(q), zm(o)); g.beginPath(); g.moveTo(o[2], o[3]); g.lineTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.strokeStyle = mix('#8E8E89', INK, z); g.lineWidth = lerp(1.3, LW, z); g.stroke(); } };
      const Nn = 15; for (let k = Nn; k > 0; k--) { g.save(); g.translate(EX[0] * k / Nn, EX[1] * k / Nn); if (k === Nn) contour(); g.fillStyle = k === Nn ? '#BFBFB9' : '#CFCFC9'; g.fill(path); g.restore(); }      // 厚度：沿同一個斜角一層層疊過去
      g.fillStyle = '#FFFFFF'; g.fill(path);
      for (const q of pts) { const i = q[6], hi = i === hk, z = cl((deg(q) - 1.1) / 4); if (wk[i] || hi) { poly(g, [P(R0, q[4]), [q[0], q[1]], [q[2], q[3]], P(R0, q[5])], hi ? K1.base : '#DDDDD8'); } if (z > 0) seg(g, P(R0, q[5]), [q[2], q[3]], `rgba(20,20,20,${z})`, LW); }
      contour(); g.beginPath(); g.arc(C[0], C[1], R0, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = INK; g.lineWidth = LW; g.stroke();
      g.beginPath(); g.arc(C[0], C[1], R0 - 16 * S, 0, 7); const q = g.createRadialGradient(C[0] - 40 * S, C[1] - 50 * S, 10 * S, C[0], C[1], R0); q.addColorStop(0, '#FFFFFF'); q.addColorStop(1, '#ECECE7'); g.fillStyle = q; g.fill();
    },
    ball(t) {
      if (t < DROP) { const y = before(Math.max(0, t)); return [C[0], y - (t < .3 && t > 0 ? 60 * up4(t / .3) : 0), Math.max(0, 1 - t * 12)]; }
      const s = t - DROP, y0 = before(DROP - .02), h = base - y0, T1 = .17; if (s < T1) return [C[0], y0 + h * (h > 0 ? (s / T1) ** 2 : outC(s / T1)), 0];
      const b = s - T1; return [C[0], base - hopY(b, h > 0 ? 70 : 46, 9, 4.6), b < .1 ? .9 * (1 - b * 10) : 0];
    }
  };
};
