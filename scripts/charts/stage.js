// 舞台：方格紙、標題、大數字、來源、重點球，以及「第 T 秒畫什麼」的播放器。
// 三種比例各自排版（不是縮小），文字和圖都畫在同一張 canvas 上。
// 9:16 避開短影音 App 的介面：上下留白，圖的右邊只畫到 ax1（右側是按讚、留言按鈕）
const RATIOS = {
  '16:9': { W: 1920, H: 1080, L: 112, R: 112, ti: 54, nu: 184, no: 36, ft: 27, ls: 38, lw: 3, ball: 26, grid: 120 },
  '9:16': { W: 1080, H: 1920, L: 104, R: 96, ti: 48, nu: 156, no: 35, ft: 28, ls: 38, lw: 3, ball: 25, grid: 120, top: 250, bot: 1530, ax1: 940 },
  '1:1': { W: 1080, H: 1080, L: 76, R: 76, ti: 43, nu: 128, no: 31, ft: 26, ls: 35, lw: 3, ball: 22, grid: 108 },
};
// ---------- 大數字：小數點和千分位是球踩過留下的圓點 ----------
function numRuns(s) { let pk = null; const o = []; for (const c of String(s)) { if (c === ' ') { continue; } const k = c === '.' || c === ',' ? 'dot' : isCJK(c) ? 'z' : 'l'; o.push({ c, k, gap: pk && k !== 'dot' && pk !== 'dot' && pk !== k ? .055 : 0 }); pk = k; } return o; }
function numW(s, z) { let x = 0; for (const r of numRuns(s)) { if (r.k === 'dot') { x += z * .27; continue; } MC.font = font('Eb', r.k === 'z' ? z * CJ : z); x += r.gap * z + MC.measureText(r.c).width - z * .013; } return x; }
function commaPath(g, x, y, r) { const a = -10 * Math.PI / 180, b = 95 * Math.PI / 180, k = r / 25, P = (px, py) => [x + px * k, y + py * k], A = [x + r * Math.cos(a), y + r * Math.sin(a)], B = [x + r * Math.cos(b), y + r * Math.sin(b)];
  g.beginPath(); g.moveTo(...A); g.bezierCurveTo(...P(28, 18), ...P(15, 44), ...P(-15, 56)); g.bezierCurveTo(...P(-3, 45), ...P(3, 35), ...B); g.arc(x, y, r, b, a + 2 * Math.PI); g.closePath(); }
function drawNum(g, s, x, y, z, t) {
  numRuns(s).forEach((r, i) => {
    if (r.k === 'dot') { const u = prog(t, .2, .5), q = z * .113 * (u > 0 ? Math.max(0, outB(u, 2.6)) : 0), cx = x + z * .135, cy = y - z * .012; if (q > .3) { g.lineJoin = 'round'; if (r.c === ',') commaPath(g, cx, cy, q); else { g.beginPath(); g.arc(cx, cy, q, 0, 7); } g.fillStyle = ACC; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(2.4, z * .019); g.stroke(); } x += z * .27; return; }
    x += r.gap * z; const fs = r.k === 'z' ? z * CJ : z, u = outC(prog(t, i * .035, i * .035 + .3)); g.font = font('Eb', fs); const w = g.measureText(r.c).width;
    if (u > 0) { g.save(); if (u < 1) { g.beginPath(); g.rect(x - z * .06, y - z * .93, w + z * .12, z * 1.08); g.clip(); } g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(r.c, x, y - (r.k === 'z' ? z * .03 : 0) + (1 - u) * z * 1.1); if (MISS.has(r.c)) { g.strokeStyle = INK; g.lineWidth = fs * .03; g.strokeText(r.c, x, y - z * .03 + (1 - u) * z * 1.1); } g.restore(); }
    x += w - z * .013; });
}
// ---------- 版面：算出標題、大數字、說明、圖、來源各在哪裡 ----------
function layout(ratio) {
  const R = RATIOS[ratio], wideOnly = ratio === '16:9' && (SPEC.wide || false), split = ratio === '16:9' && !wideOnly, tx = R.L, tW = split ? 700 : R.W - R.L - R.R, O = { R, ratio, split, T: [] };
  const fit = (z, lines, str, w, W, min) => { while (z > min && wrap(str, z, w, W).length > lines) z -= 1; return z; };
  const zt = fit(R.ti, split ? 3 : 2, SPEC.title, 'Eb', tW, R.ti * .72), TL = wrap(SPEC.title, zt, 'Eb', tW);
  let zn = R.nu; if (wideOnly) zn = 150; while (zn > 60 && numW(SPEC.number, zn) > (wideOnly ? 900 : tW)) zn -= 2;
  const side = wideOnly ? numW(SPEC.number, zn) + 72 : 0, sW = tW - side;      // 寬版面：說明和收尾句放在大數字右邊，圖才有高度
  const zs = SPEC.subtitle ? fit(R.no, split ? 3 : 2, SPEC.subtitle, 'Bd', sW, R.no * .8) : 0, SL = SPEC.subtitle ? wrap(SPEC.subtitle, zs, 'Bd', sW) : [];
  const FL = wrap(SPEC.footer, R.ft, 'Bd', R.W - R.L - R.R), ec = SPEC.endcap ? wrap(SPEC.endcap, R.no * 1.04, 'Eb', sW - R.no * 1.8) : [];
  const hT = TL.length * zt * 1.22, hN = zn * (1.06 + (/[,gjpqy]/.test(SPEC.number) ? .13 : 0)) + zt * .12, hS = SL.length ? SL.length * zs * 1.36 + zs * .5 : 0, ze = R.no * 1.04, hE = ec.length ? ec.length * ze * 1.34 + ze * 1.5 : 0;
  // 來源那行：最底下
  const fb = R.bot || R.H - (ratio === '16:9' ? 52 : 44), fy = fb - (FL.length - 1) * R.ft * 1.4; O.foot = FL.map((s, i) => [s, tx, fy + i * R.ft * 1.4, R.ft]); const fTop = fy - R.ft * 1.1;
  let y = R.top || (ratio === '1:1' ? 60 : 84); if (split) y = clamp((fTop - (hT + hN + hS + hE)) * .42, 90, 400);
  O.title = TL.map((s, i) => [s, tx, y + zt * .9 + i * zt * 1.22, zt]); y += hT;
  O.num = [SPEC.number, tx - zn * .03, y + zn * .9 + zt * .12, zn]; y += hN;
  if (side) { const hb = SL.length * zs * 1.36 + (ec.length ? ec.length * ze * 1.34 + 18 : 0), x = tx + side, y0 = O.num[2] - zn * .36 - hb / 2; O.sub = SL.map((s, i) => [s, x, y0 + zs * .95 + i * zs * 1.36, zs]); O.end = ec.map((s, i) => [s, x, y0 + SL.length * zs * 1.36 + 18 + ze * .9 + i * ze * 1.34, ze]); y += zn * .1; }
  else { O.sub = SL.map((s, i) => [s, tx, y + zs * 1.3 + i * zs * 1.36, zs]); y += hS; }
  // 收尾句：左右分開的版面放說明下面；上下排的放圖和來源中間
  if (!side) { const ey = split ? y + ze * 1.2 : fTop - hE + ze * .7; O.end = ec.map((s, i) => [s, tx, ey + ze * .9 + i * ze * 1.34, ze]); }
  const A = split ? { x0: 880, x1: R.W - 84, y0: 70, y1: fTop - 34 } : { x0: ratio === '16:9' ? R.L : R.L - 14, x1: R.ax1 || R.W - (ratio === '16:9' ? R.R : R.R - 14), y0: y + R.ls * 1.0, y1: fTop - (side ? 0 : hE) - R.ls * .55 };
  A.ls = R.ls; A.R = R.ball; A.w = A.x1 - A.x0; A.h = A.y1 - A.y0; A.ratio = ratio; O.A = A; return O;
}
// ---------- 方格紙 ----------
function paper(g, R, flat) {
  if (flat) { g.fillStyle = '#F7F7F5'; g.fillRect(0, 0, R.W, R.H); }
  else { g.save(); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#FFFFFF'); q.addColorStop(.58, '#F6F6F4'); q.addColorStop(1, '#ECECE8'); g.fillStyle = '#ECECE8'; g.fillRect(0, 0, R.W, R.H); g.translate(R.W / 2, R.H * .4); g.scale(R.W * .85, R.H * .72); g.fillStyle = q; g.fillRect(-1, -1, 2, 2.2); g.restore(); }
  const s = R.grid, x0 = (R.W / 2) % s, y0 = (R.H / 2 - s / 2) % s;
  for (const [k, w, a] of [[1, 2, .05], [5, 3, .09]]) { g.beginPath(); for (let i = 0, x = x0; x < R.W; x += s, i++) if (i % k === (k > 1 ? 1 : 0)) { g.moveTo(x, 0); g.lineTo(x, R.H); } for (let i = 0, y = y0; y < R.H; y += s, i++) if (i % k === (k > 1 ? 1 : 0)) { g.moveTo(0, y); g.lineTo(R.W, y); } g.strokeStyle = `rgba(20,20,20,${a})`; g.lineWidth = w; g.stroke(); }
}
// ---------- 播放器 ----------
const HIT = .72, SETTLE = .95;                                    // 球第幾秒撞上去；動作做完後再等彈跳停下來
function makeScene(ratio) {
  const O = layout(ratio), R = O.R, A = O.A; LW = R.lw; const M = CHART[SPEC.type](A), lwM = LW;
  const D = M.D, dur = Math.max(1, SPEC.duration || M.dur || D * 1.35), sc = D / dur, total = HIT + dur + SETTLE;
  const loc = T => (T - HIT) * (T < HIT ? 1 : sc), b0 = M.ball(0), first = M.from || [b0[0] - Math.min(300, R.W * .2), Math.min(-60, b0[1] - 700)];
  const ballAt = T => T >= HIT ? M.ball(loc(T)) : arc(first, b0, 24, Math.max(0, T) / HIT);
  function draw(g, T, o = {}) {
    T = clamp(T, 0, total); const t = loc(T); LW = lwM; g.globalAlpha = 1; g.setLineDash([]); g.lineCap = 'butt'; g.lineJoin = 'round';
    paper(g, R, o.flat);
    O.foot.forEach(q => text(g, q[0], q[1], q[2], { size: q[3], w: 'Bd', color: G6 }));
    // 圖：球撞上去的同時，畫面很慢地推近一點點
    g.save(); const z = o.flat ? 1 : lerp(.972, 1, ioQ(prog(T, HIT - .3, HIT + dur))), cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2; g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
    M.draw(g, t); const labs = M.labels ? M.labels(t) : []; if (!M.labelsOver) labs.forEach(L => label(g, L, A.ls));
    drawBall(g, T, ballAt, A.R * (M.ballK || 1), HIT, b0); if (M.over) M.over(g, t); if (M.labelsOver) labs.forEach(L => label(g, L, A.ls)); g.restore();
    O.title.forEach(q => text(g, q[0], q[1], q[2], { size: q[3] }));
    drawNum(g, O.num[0], O.num[1], O.num[2], O.num[3], t / sc - (M.numAt || .4) / sc);
    O.sub.forEach(q => text(g, q[0], q[1], q[2], { size: q[3], w: 'Bd', color: G6 }));
    const e = prog(T, HIT + dur * .9, HIT + dur * .9 + .35), E = O.end[0];      // 收尾句：前面一顆小球，跟大數字的小數點同一套
    if (e && E) { const u = outB(e, 2.4), r = E[3] * .27; g.save(); g.globalAlpha = Math.min(1, e * 3); g.beginPath(); g.arc(E[1] + r + 2, E[2] - E[3] * MID, r * u, 0, 7); g.fillStyle = ACC; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); g.restore(); O.end.forEach(q => text(g, q[0], q[1] + q[3] * .92, q[2], { size: q[3], a: e })); }
  }
  return { R, A, O, M, draw, total, hit: HIT, dur };
}
// 重點球：虛線軌跡、殘影圈、落地漣漪、球（速度快會拉長、落地會壓扁）
function drawBall(g, T, at, rz, hit, b0) {
  if (T <= .01) return; const P = at(T), tr = []; for (let i = 0; i <= 34; i++) tr.push(at(Math.max(0, T - i * .022))); g.save();
  g.lineCap = 'round'; g.setLineDash([.1, 13]); g.lineWidth = 4 * rz / 25; g.strokeStyle = 'rgba(154,154,150,.75)'; g.beginPath(); tr.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
  for (let i = 6; i > 0; i--) { const p = at(Math.max(0, T - i * .03)), d = Math.hypot(p[0] - P[0], p[1] - P[1]); if (d < rz * .5) continue; g.beginPath(); g.arc(p[0], p[1], rz * (1 - i * .035), 0, 7); g.strokeStyle = `rgba(20,20,20,${.42 * (1 - i / 7)})`; g.lineWidth = 2 * rz / 25; g.stroke(); }
  const u = (T - hit) / .5; if (u > 0 && u < 1) { g.beginPath(); g.ellipse(b0[0], b0[1] + rz * .6, rz * (1 + 3.4 * outC(u)), rz * (1 + 3.4 * outC(u)) * .55, 0, 0, 7); g.strokeStyle = `rgba(20,20,20,${.55 * (1 - u)})`; g.lineWidth = 3 * rz / 25; g.stroke(); }
  const Q = at(Math.max(0, T - .016)), vx = P[0] - Q[0], vy = P[1] - Q[1], v = Math.hypot(vx, vy) / .016, sq = P[2] || 0, st = sq ? 0 : clamp(v / 5200, 0, .34);
  g.save(); g.translate(P[0], P[1] + rz * sq * .3); if (sq) g.scale(1 + sq * .32, 1 - sq * .34); else { g.rotate(Math.atan2(vy, vx)); g.scale(1 + st, 1 - st * .7); }
  g.beginPath(); g.arc(0, 0, rz, 0, 7); g.fillStyle = ACC; g.fill(); g.restore(); g.lineWidth = LW * rz / 25; g.strokeStyle = INK; g.stroke(); g.restore();
}
