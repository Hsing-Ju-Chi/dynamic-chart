// 共用引擎：緩動、平行投影、立體方塊、珠子、柔影、文字。
// 每一張圖都是「第 t 秒長什麼樣」的純函式，可以指定任何一秒（匯出影片就是一格一格問它）。
// t＝重點球撞到這張圖之後的秒數，負的＝還沒撞到。
const INK = '#141414', G6 = '#5F5F5F', G9 = '#8E8E89';
const cl = x => Math.min(1, Math.max(0, x)), lerp = (a, b, x) => a + (b - a) * x, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => cl((t - a) / Math.max(1e-4, b - a));
const ioQ = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, ioC = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const outC = x => 1 - Math.pow(1 - x, 3), outQ = x => 1 - (1 - x) * (1 - x);
const outB = (x, c1 = 1.6) => 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
const up4 = u => Math.max(0, 4 * u * (1 - u));                    // 0→1→0 的一次跳
const ring = (t, f = 3, d = 7) => t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(2 * Math.PI * f * t);
const hopY = (s, h, f, d) => s <= 0 ? 0 : h * Math.abs(Math.sin(s * f)) * Math.exp(-s * d);      // 落地後的小彈跳
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = s => { s = s.replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
function mix(a, b, x) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], cl(x))).toString(16).padStart(2, '0')).join(''); }
const lum = c => { const [r, g, b] = hex(c); return (r * .299 + g * .587 + b * .114) / 255; };
// 重點色：chart.json 的 color（預設綠）。亮面、側面、球的陰影都從它推出來
const ACC = SPEC.color, ACC2 = SPEC.color2, tones = c => ({ base: c, top: mix(c, '#FFFFFF', .22), side: mix(c, INK, .09), deep: mix(c, INK, .2), on: lum(c) > .52 ? INK : '#FFFFFF' });
const K1 = tones(ACC), K2 = tones(ACC2);
const FACE = { front: '#FFFFFF', top: '#F6F6F2', side: '#D6D6D1' };
const fmtN = (v, d) => { const s = Math.abs(v).toLocaleString('en-US', d == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d }); return (v < 0 && /[1-9]/.test(s) ? '−' : '') + s; };
let LW = 3;                                                       // 同一張圖的線一樣粗

// ---------- 平行投影：x 往右、y 往遠處、z 往上。yaw 水平轉、pitch 俯角（弧度） ----------
function view(yaw, pitch, s, ox, oy) {
  const c = Math.cos(yaw), n = Math.sin(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const f = (x, y, z = 0) => { const d = -x * n + y * c; return [ox + s * (x * c + y * n), oy - s * (d * sp + z * cp), d * cp - z * sp]; };
  f.sin = n; f.cos = c; f.sp = sp; f.cp = cp; f.s = s; return f;
}
// 把一組立體的點（畫完時的外框）放大到剛好塞滿 A，四周留 pad 給標籤；回傳「第幾度角都以同一點為中心」的鏡頭
function fitCam(pts, yaw, pitch, A, pad = {}, maxS = 1e9) {
  const f = view(yaw, pitch, 1, 0, 0); let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (const p of pts) { const q = f(...p); a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
  const l = pad.l || 0, r = pad.r || 0, t = pad.t || 0, o = pad.b || 0, w = A.x1 - A.x0 - l - r, h = A.y1 - A.y0 - t - o, s = Math.min(w / (b - a), h / (d - c), maxS);
  const C = [0, 1, 2].map(i => (Math.min(...pts.map(p => p[i])) + Math.max(...pts.map(p => p[i]))) / 2), q = f(...C);
  const cx = A.x0 + l + w / 2 + s * (q[0] - (a + b) / 2), cy = A.y0 + t + h / 2 + s * (q[1] - (c + d) / 2);
  const cam = (yw, pt, k = 1) => { const g = view(yw, pt, s * k, 0, 0), m = g(...C); return view(yw, pt, s * k, cx - m[0], cy - m[1]); };
  cam.s = s; cam.end = cam(yaw, pitch); return cam;
}
function poly(g, pts, fill, stroke, lw) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || LW; g.stroke(); } }
function seg(g, a, b, stroke, lw, dash) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = stroke; g.lineWidth = lw || LW; if (dash) g.setLineDash(dash); g.stroke(); if (dash) g.setLineDash([]); }
// 立體方塊：只畫看得到的面
function box(g, V, x0, y0, x1, y1, z0, z1, C, ln, lw) {
  g.lineJoin = 'round';
  if (z1 - z0 > .001) {
    if (V.cos > .001) poly(g, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], C.front, ln, lw);
    if (V.sin > .001) poly(g, [V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1)], C.side, ln, lw);
    if (V.sin < -.001) poly(g, [V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1)], C.side, ln, lw);
  }
  poly(g, [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], C.top, ln, lw);
}
// 把一個平面形狀（畫面上順時針的點）往 (dx,dy) 推出厚度：先畫看得到的側面，再畫正面
function solid(g, P, dx, dy, C, ln, lw) {
  const n = P.length, vis = [], tone = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l; vis.push(nx * dx + ny * dy > .01); tone.push(ny < -.35); }
  g.lineJoin = g.lineCap = 'round';
  for (let i = 0; i < n; i++) if (vis[i]) { const a = P[i], b = P[(i + 1) % n], q = [a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]], c = tone[i] ? C.top : C.side; poly(g, q, c, c, 1); }
  g.beginPath();
  for (let i = 0; i < n; i++) { const p = (i + n - 1) % n, a = P[i], b = P[(i + 1) % n];
    if (vis[i]) { g.moveTo(a[0] + dx, a[1] + dy); g.lineTo(b[0] + dx, b[1] + dy); }
    if (vis[i] !== vis[p] || (vis[i] && tone[i] !== tone[p])) { g.moveTo(a[0], a[1]); g.lineTo(a[0] + dx, a[1] + dy); } }
  g.strokeStyle = ln; g.lineWidth = lw || LW; g.stroke();
  poly(g, P, C.front, ln, lw);
}
// ---------- 珠子、柔影 ----------
const SPR = {};
function sprite(kind) {
  if (SPR[kind]) return SPR[kind]; const c = document.createElement('canvas'), n = 96; c.width = c.height = n; const g = c.getContext('2d'), r = 44;
  const K = { white: ['#FFFFFF', '#FBFBF8', '#CFCFC9', INK], gray: ['#F1F1EC', '#DEDED8', '#B4B4AD', INK], black: ['#6A6A66', '#2A2A29', '#0C0C0C', INK], accent: [mix(ACC, '#FFFFFF', .55), ACC, K1.deep, INK], second: [mix(ACC2, '#FFFFFF', .5), ACC2, K2.deep, INK], pale: ['#FFFFFF', '#F6F6F2', '#DCDCD7', '#8E8E89'] }[kind];
  const gr = g.createRadialGradient(36, 32, 3, 50, 50, 50); gr.addColorStop(0, K[0]); gr.addColorStop(.5, K[1]); gr.addColorStop(1, K[2]);
  g.beginPath(); g.arc(48, 48, r - 3, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = 7; g.strokeStyle = K[3]; g.stroke(); return SPR[kind] = c;
}
function bead(g, kind, x, y, r) { const q = r * 96 / 88; g.drawImage(sprite(kind), x - q, y - q, q * 2, q * 2); }
let SHD; function softShadow(g, x, y, rx, ry, a) { if (a <= .002) return; if (!SHD) { SHD = document.createElement('canvas'); SHD.width = SHD.height = 128; const q = SHD.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(20,20,20,1)'); r.addColorStop(.45, 'rgba(20,20,20,.55)'); r.addColorStop(1, 'rgba(20,20,20,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); } g.save(); g.globalAlpha *= a; g.drawImage(SHD, x - rx, y - ry, rx * 2, ry * 2); g.restore(); }
// 拋物線：從 a 到 b、最高點比兩端都高 h；u 0→1
function arc(a, b, h, u) { const top = Math.min(a[1], b[1]) - h, p = Math.sqrt(a[1] - top), q = Math.sqrt(b[1] - top), ta = p / (p + q), k = (u - ta) * (p + q); return [lerp(a[0], b[0], u), top + k * k]; }
// 單調曲線：經過每一個真實數字，中間不會多凸出去
function smooth(xs, q, m) {
  const c = q.length; if (c < 3 || m < 2) return q.map((v, i) => [xs[i], v]);
  const s = q.slice(1).map((v, i) => (v - q[i]) / (xs[i + 1] - xs[i])), tg = q.map((_, i) => i === 0 ? s[0] : i === c - 1 ? s[c - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i])), o = [];
  for (let i = 0; i < c - 1; i++) { const dx = xs[i + 1] - xs[i]; for (let j = 0; j < m; j++) { const u = j / m, u2 = u * u, u3 = u2 * u; o.push([xs[i] + dx * u, (2 * u3 - 3 * u2 + 1) * q[i] + (u3 - 2 * u2 + u) * dx * tg[i] + (3 * u2 - 2 * u3) * q[i + 1] + (u3 - u2) * dx * tg[i + 1]]); } }
  o.push([xs[c - 1], q[c - 1]]); return o;
}
// ---------- 文字：全部畫在 canvas 上，存成影片、GIF、圖片時都帶著走 ----------
const FALL = '"PingFang TC","Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC",sans-serif', FONTS = { Eb: `DCEb,${FALL}`, Bd: `DCBd,${FALL}` };
const MISS = new Set([...(SPEC.font_missing || '')]);
const isCJK = c => c.charCodeAt(0) > 0x2E7F, CJ = .88;            // 同字級的中文比數字高：縮到 .88 倍、往上提一點，才會等高
const font = (w, s) => `${w === 'Bd' ? 700 : 800} ${s}px ${FONTS[w]}`;
const MC = document.createElement('canvas').getContext('2d');
function runs(s) { const o = []; for (const c of String(s)) { const k = MISS.has(c) ? 'm' : isCJK(c) ? 'z' : 'l', q = o[o.length - 1]; if (q && q.k === k) q.s += c; else o.push({ k, s: c }); } return o; }
const WID = new Map();
function tw(s, size, w = 'Eb') {
  const key = w + size + '|' + s; if (WID.has(key)) return WID.get(key); let x = 0, pk = null;
  for (const r of runs(s)) { MC.font = font(w, r.k === 'l' ? size : size * CJ); if (pk && (pk === 'l') !== (r.k === 'l') && r.s[0] !== ' ') x += size * .06; x += MC.measureText(r.s).width; pk = r.s.endsWith(' ') ? null : r.k; }
  WID.set(key, x); return x;
}
// x 對齊：ax 0 靠左、.5 置中、1 靠右；y＝基線
function text(g, s, x, y, o = {}) {
  const { size = 36, w = 'Eb', color = INK, ax = 0, halo = 0, a = 1 } = o; if (a <= .003) return; s = String(s);
  g.save(); g.globalAlpha *= a; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round';
  const X0 = x - tw(s, size, w) * ax;
  for (const pass of halo ? [1, 0] : [0]) { let X = X0, pk = null;
    for (const r of runs(s)) { const z = r.k !== 'l', fs = z ? size * CJ : size, yy = y - (z ? size * .03 : 0); g.font = font(w, fs); if (pk && (pk === 'l') !== (r.k === 'l') && r.s[0] !== ' ') X += size * .06;
      if (pass) { g.strokeStyle = 'rgba(248,248,246,.94)'; g.lineWidth = halo; g.strokeText(r.s, X, yy); }
      else { g.fillStyle = color; g.fillText(r.s, X, yy); if (r.k === 'm') { g.strokeStyle = color; g.lineWidth = fs * .03; g.strokeText(r.s, X, yy); } }
      X += g.measureText(r.s).width; pk = r.s.endsWith(' ') ? null : r.k; } }
  g.restore();
}
const MID = .365;                                                 // 字的墨跡中心在基線上方幾倍字級（置中用）
const pillH = z => z * 1.62, pillW = (s, z) => tw(s, z) + z * 1.5;
// 標籤：pill＝重點色膠囊、chip＝白色小牌子、e＝粗黑字、g＝灰字。x,y＝標籤方塊的對齊點（ax,ay：0 左上、.5 中、1 右下）
function label(g, L, ls) {
  const z = L.size || ls, chip = L.cls === 'chip', pill = chip || L.cls === 'pill', wd = L.cls === 'g' ? 'Bd' : 'Eb', W = pill ? pillW(L.text, z) : tw(L.text, z, wd), H = pill ? pillH(z) : z * .82, a = L.a === undefined ? 1 : cl(L.a);
  const x = L.x - W * (L.ax === undefined ? .5 : L.ax), y = L.y - H * (L.ay || 0), r = [x, y, x + W, y + H]; if (a <= .003) return r;
  if (pill) { g.save(); g.globalAlpha *= a; g.beginPath(); g.roundRect(x, y, W, H, H / 2); g.fillStyle = chip ? '#FFFFFF' : ACC; g.fill(); g.strokeStyle = INK; g.lineWidth = chip ? 2.4 : 3; g.stroke(); g.restore(); text(g, L.text, x + W / 2, y + H / 2 + z * MID, { size: z, ax: .5, color: chip ? INK : K1.on, a }); }
  else text(g, L.text, x, y + H / 2 + z * MID, { size: z, w: wd, color: L.color || (L.cls === 'g' ? G6 : INK), a, halo: L.halo === undefined ? z * .22 : L.halo });
  return r;
}
// 斷行：中文照詞斷（舊瀏覽器逐字）、英數字連在一起、數字不跟後面的單位分開、標點不放行首；\n 手動換行
const WORDS = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
function words(s) {
  const o = []; for (const m of s.match(/[A-Za-z0-9.,%+\-−\/:×$#@&_~'’]+|\s+|[^A-Za-z0-9.,%+\-−\/:×$#@&_~'’\s]+/gu) || []) { if (WORDS && isCJK(m[0])) for (const w of WORDS.segment(m)) o.push(w.segment); else if (isCJK(m[0])) o.push(...m); else o.push(m); }
  const r = []; for (const w of o) { const p = r[r.length - 1], q = p && p.trimEnd(); if (p && ('，。、；：！？）」』》〉,.;:!?)%｜'.includes(w[0]) || '（「『《〈('.includes(q[q.length - 1]) || (/[0-9]$/.test(q) && w.length < 3 && isCJK(w[0])) || (/^\s+$/.test(w)) || (/[0-9]\s$/.test(p) && w.length < 3 && isCJK(w[0])))) r[r.length - 1] += w; else r.push(w); }
  // 括號裡的短句不拆開，例如（單位：萬人）
  for (let i = 0; i < r.length; i++) { const k = r.findIndex((w, j) => j >= i && w.includes('）')); if (r[i].includes('（') && !r[i].includes('）') && k > i && r.slice(i, k + 1).join('').length <= 14) r.splice(i, k - i + 1, r.slice(i, k + 1).join('')); }
  return r;
}
function breakLines(str, size, w, maxW) {
  const out = [];
  for (const para of String(str).split('\n')) { let cur = ''; for (const m of words(para)) { if (cur && tw((cur + m).trimEnd(), size, w) > maxW) { out.push(cur.trimEnd()); cur = m; } else cur += m; while (tw(cur.trimEnd(), size, w) > maxW && cur.length > 1) { let k = cur.length - 1; while (k > 1 && tw(cur.slice(0, k), size, w) > maxW) k--; out.push(cur.slice(0, k)); cur = cur.slice(k); } } out.push(cur.trimEnd()); }
  return out;
}
// 兩行以上：行數不變的前提下，挑「斷在標點、每行差不多長」的那一種
function wrap(str, size, w, maxW) {
  const first = breakLines(str, size, w, maxW), L = first.length; if (L < 2 || String(str).includes('\n')) return first;
  const W = words(String(str)), n = W.length, len = (i, j) => tw(W.slice(i, j).join('').trim(), size, w), avg = Math.min(maxW, len(0, n) / L), best = new Map([['0|0', [0, []]]]);
  for (let l = 0; l < L; l++) for (let i = 0; i < n; i++) { const p = best.get(l + '|' + i); if (!p) continue; for (let j = i + 1; j <= n; j++) { if (l === L - 1 && j < n) continue; const x = len(i, j); if (x > maxW) { if (l < L - 1) break; continue; }
    const c = p[0] + (j < n && !/[，。、；：！？）｜]\s*$/.test(W[j - 1]) ? .5 : 0) + ((x - avg) / maxW) ** 2 * 2, k = (l + 1) + '|' + j, q = best.get(k); if (!q || c < q[0]) best.set(k, [c, [...p[1], W.slice(i, j).join('').trim()]]); } }
  const r = best.get(L + '|' + n); return r ? r[1] : first;
}
const CHART = {};                                                 // charts/*.js 在這裡登記：CHART[type] = (版面 A) => ({ D, numAt, draw, ball, labels })
