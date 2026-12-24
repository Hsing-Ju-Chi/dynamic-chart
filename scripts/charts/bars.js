// 立體長條：球一根一根踩過去，踩到哪根、哪根就長出來；最後跳回重點那根，把它撞成重點色。
// 有 base（基準線，例如平均）時，比基準多的往上長、比基準少的往下掛。
// rows:[[名稱,值]…]、focus＝重點那根的序號、base、base_label
CHART.bars = A => {
  const rows = SPEC.rows, n = rows.length, hk = SPEC.focus, b0 = SPEC.base == null ? 0 : SPEC.base, df = rows.map(r => r[1] - b0), ls = A.ls, R = A.R, up = Math.max(0, ...df), dn = Math.max(0, ...df.map(v => -v));
  // 柱寬：每根的數值都要標得下；標不下就把柱子變窄一點。數字要離隔壁的數字和比較高的隔壁柱子夠遠，高低錯開的不算
  const vals = rows.map(r => SPEC.fmtv(r[1])), pitch = Math.min((A.w - 44) / n, 236), VZ = Math.max(24, ls * .64), KE = A.h * .6 / Math.max(1e-9, up + dn);
  const roomK = (k, z, w, dx, solo) => { const W = tw(vals[k], z); return [k - 1, k + 1].every(j => { if (j < 0 || j >= n || (df[j] >= 0) !== (df[k] >= 0)) return true; const far = Math.abs(df[j] - df[k]) * KE > z * 1.2; return (solo || far || (W + tw(vals[j], z)) / 2 + 10 <= pitch) && (Math.abs(df[j]) <= Math.abs(df[k]) || W / 2 <= pitch - w / 2 - dx * .6 - 8); }) && W <= pitch * 1.25; }, roomy = (z, w, dx) => vals.every((_, k) => roomK(k, z, w, dx));
  const size = q => { const w = Math.min(pitch * q, 168); return { w, dx: Math.min(36, w * .3) }; }, { w, dx } = [.76, .72, .68, .64, .6].map(size).find(q => roomy(VZ, q.w, q.dx)) || size(.76), dy = -dx * .76, X0 = A.x0 + (A.w - pitch * n - dx) / 2 + (pitch - w) / 2, X = k => X0 + k * pitch;
  // 名稱：先縮字，再換行；年份排得太擠就寫成 '16
  const yr = rows.every(r => /^(19|20)\d\d$/.test(r[0])) && tw('2026', ls * .74) > pitch - 14, nameOf = r => yr ? "'" + String(r[0]).slice(2) : String(r[0]);
  // 名稱站在柱子的另一邊：隔壁那根如果剛好長在這一邊，就要讓開它
  const nm = rows.map((_, k) => Math.min(pitch - 14, ...[-1, 1].map(d => { const j = k + d; if (j < 0 || j >= n || (df[j] >= 0) === (df[k] >= 0)) return 1e9; const off = df[k] >= 0 ? 0 : dx * .4; return 2 * (pitch - w / 2 - 8 - (d > 0 ? off : dx - off)); }))), nameL = z => rows.map((r, k) => wrap(nameOf(r), z, 'Eb', nm[k])), tooWide = z => nameL(z).some((l, k) => l.length > 2 || (l.length > 1 && (l.some(s => s.length < 2) || !/[^\x00-\x7F]/.test(rows[k][0]))) || l.some(s => tw(s, z) > nm[k] + 1));
  let nz = ls * .92; while (nz > ls * .6 && tooWide(nz)) nz -= 1;
  const NL = nameL(nz), nl = Math.max(...NL.map(q => q.length)), pill = NL[hk].length === 1 && pillW(NL[hk][0], nz) / 2 + Math.max(...[hk - 1, hk + 1].filter(k => NL[k] && (df[k] >= 0) === (df[hk] >= 0)).flatMap(k => NL[k].map(s => tw(s, nz) / 2)), 0) + 12 < pitch, nh = nl * nz * 1.12 + (pill ? nz * .5 : 0);
  let vz = ls * .9; while (vz > VZ && !roomy(vz, w, dx)) vz = Math.max(VZ, vz - .5); const allV = roomy(vz, w, dx); if (!allV) { vz = ls * .9; while (vz > VZ && !roomK(hk, vz, w, dx, 1)) vz -= .5; }
  // 往上和往下用同一把尺；名稱站在柱子的另一邊，兩邊的空間可以共用
  const cap = SPEC.base_label ? ls * 1.5 : 0, focusUp = df[hk] >= 0, aT = up ? vz * 1.5 - dy + (focusUp ? R * 2 + 8 : 0) : 0, nT = dn ? nh + 16 - dy + (!focusUp ? R * 2 + 6 : 0) : 0, aB = dn ? vz * 1.6 : 0, nB = up ? nh + 26 : 0, H = A.h - cap;
  const above = s => Math.max(up * s + aT, nT, R * 2 + 26), tot = s => above(s) + Math.max(dn * s + aB, nB);
  let lo = 0, hi = H / Math.max(1e-9, up + dn); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (tot(m) <= H) lo = m; else hi = m; }
  const K = lo, BY = A.y0 + (H - tot(K)) / 2 + above(K), dt = Math.min(.3, 1.35 / n), TL = dt * (n - 1), TF = TL + (hk === n - 1 ? .5 : .46), x0 = X(0) - 20, x1 = X(n - 1) + w + dx + 16;
  const ht = (t, k) => df[k] * K * outB(prog(t, k * dt + .01, k * dt + .5), 1.4) - (k === hk && df[k] ? Math.sign(df[k]) * 10 * Math.max(0, ring(t - TF, 4, 9)) : 0), topY = (t, k) => BY - Math.max(0, ht(t, k)), cx = k => X(k) + w / 2 + dx / 2, at = (t, k) => [cx(k), topY(t, k) + dy * .55 - R], floor = k => [cx(k), BY + dy * .55 - R];
  return {
    D: TF + .55, numAt: TF - .05, dur: Math.max(3.4, (TF + .55) * 1.35),
    labels: t => { const o = []; rows.forEach((_, k) => { const a = prog(t, k * dt - .05, k * dt + .2), h = df[k] * K, pos = df[k] >= 0, on = k === hk, u = prog(t, TF, TF + .15), P = on && pill, ft = pos ? BY + 18 : BY + dy - 16 - (on ? R * 2 + 4 : 0) - NL[k].length * nz * 1.12 - (P ? nz * .5 : 0);
        if (P) o.push({ text: NL[k][0], cls: 'e', size: nz, x: X(k) + w / 2 + (pos ? 0 : dx * .4), y: ft + nz * .39, a: a * (1 - u) }, { text: NL[k][0], cls: 'pill', size: nz, x: X(k) + w / 2 + (pos ? 0 : dx * .4), y: ft, a: a * u });
        else NL[k].forEach((s, i) => o.push({ text: s, cls: on ? 'e' : 'g', size: nz, x: X(k) + w / 2 + (pos ? 0 : dx * .4), y: ft + (pill && pos ? nz * .39 : 0) + i * nz * 1.12, a }));
        if (allV || on) { const av = prog(t, k * dt + .35, k * dt + .55) * (on ? u : 1); o.push(pos ? { text: vals[k], cls: 'e', size: vz, x: X(k) + w / 2 + dx / 2, y: BY - h + dy - 12 - (on ? R * 2 - dy * .4 : 0), ay: 1, a: av } : { text: vals[k], cls: 'e', size: vz, x: X(k) + w / 2 + dx * .35, y: BY - h + 16, a: av }); } });
      if (cap) o.push({ text: SPEC.base_label, cls: 'g', size: ls * .85, ax: 0, x: A.x0 + 72, y: A.y1 - ls * .85, halo: 0 }); return o; },
    draw(g, t) {
      softShadow(g, (x0 + x1) / 2, up ? BY + 10 : BY + dn * K * .6, (x1 - x0) * .56, up ? 40 : dn * K * .55, up ? .16 : .08);
      const u = prog(t, TF, TF + .1), dim = prog(t, TF, TF + .4);
      for (let k = 0; k < n; k++) { const h = ht(t, k), on = k === hk, C = on ? { front: mix('#FFFFFF', K1.base, u), top: mix('#F4F4F0', K1.top, u), side: mix('#D6D6D1', K1.side, u) } : { front: '#FFFFFF', top: '#F4F4F0', side: '#D6D6D1' }, ln = on ? INK : mix(INK, '#6E6E69', dim * .7), x = X(k); if (Math.abs(h) < .6) continue;
        if (h > 0) { solid(g, [[x, BY - h], [x + w, BY - h], [x + w, BY], [x, BY]], dx, dy, C, ln, LW); continue; }
        const r = Math.min(w * .26, -h * .6, 30), P = [[x, BY], [x + w, BY]], round = (px, py, a) => { for (let i = 0; i <= 7; i++) { const b = a + i / 7 * Math.PI / 2; P.push([px + r * Math.cos(b), py + r * Math.sin(b)]); } }; round(x + w - r, BY - h - r, 0); round(x + r, BY - h - r, Math.PI / 2); solid(g, P, dx, dy, C, ln, LW); }
      g.lineCap = 'round'; seg(g, [x0, BY], [x1, BY], INK, LW * 1.15); if (cap) seg(g, [A.x0 + 14, A.y1 - ls * .5], [A.x0 + 58, A.y1 - ls * .5], INK, LW * 1.15);
    },
    ball(t) {
      if (t <= 0) return at(0, 0); const k = Math.min(n - 1, Math.floor(t / dt + 1e-6));
      if (t < TL && k < n - 1) { const u = (t - k * dt) / dt, p = arc(floor(k), floor(k + 1), Math.max(70, df[k] * K + 50), u); return [p[0], p[1], Math.max(0, 1 - u * 6)]; }
      if (t < TF) { const u = (t - TL) / (TF - TL), p = arc(floor(n - 1), at(9, hk), Math.max(80, (df[n - 1] - Math.max(0, df[hk])) * K + 60), u); return [p[0], p[1], Math.max(0, 1 - u * 7)]; }
      const p = at(t, hk), s = t - TF; return [p[0], p[1] - hopY(s, 34, 8, 4), s < .1 ? .9 * (1 - s * 10) : 0];
    }
  };
};
