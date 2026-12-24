// 頁面：播放、換比例、嵌入、存成 PNG／GIF／MP4、下方說明。
SPEC.fmt = v => fmtN(v, SPEC.decimals);
SPEC.fmtv = v => (SPEC.signed && v > 0 ? '+' : '') + fmtN(v, SPEC.decimals) + (/^(%|％|倍|°C|℃|°)$/.test(SPEC.unit || '') ? SPEC.unit : '');
SPEC.fmtx = v => '×' + fmtN(v, v < 10 ? 2 : 1);
const $ = id => document.getElementById(id), cv = $('cv'), stage = $('stage'), QS = new URLSearchParams(location.search);
// 網址參數：?embed=1 只留圖；?end=1 直接看畫完的樣子；?t=1.5 停在第 1.5 秒；?ratio=9:16 指定比例；?loop=1 一直重播
const EMBED = QS.has('embed'), END = QS.has('end'), AT = QS.has('t') ? +QS.get('t') : null, LOOP = QS.has('loop'), ASK = RATIOS[QS.get('ratio')] ? QS.get('ratio') : null;
const fitRatio = () => { const a = innerWidth / Math.max(innerHeight, 1); return a > 1.3 ? '16:9' : a < .8 ? '9:16' : '1:1'; };
let ratio = ASK || (EMBED ? fitRatio() : SPEC.ratio), SC = null, T = 0, raf = 0, prev = 0, held = false, playing = false, busy = false;
if (EMBED) document.body.classList.add('embed');
// 畫面多大就畫多細：手機小框不用算滿 1920 寬，才跑得順
function size() { const b = cv.getBoundingClientRect(), k = clamp((b.width || SC.R.W) * Math.min(2, devicePixelRatio || 1) / SC.R.W, .25, 2), w = Math.round(SC.R.W * k), h = Math.round(SC.R.H * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function show(t) { T = t; const g = cv.getContext('2d'); g.setTransform(cv.width / SC.R.W, 0, 0, cv.height / SC.R.H, 0, 0); SC.draw(g, T); }
function stop() { cancelAnimationFrame(raf); playing = false; }
function step() {      // 用自己的時鐘：內嵌頁面剛載入時，瀏覽器傳進來的影格時間不準，圖會卡在開頭
  if (!playing) return; const now = performance.now(); T += clamp((now - prev) / 1000, 0, .1); prev = now;
  if (T < SC.total) show(T); else if (!LOOP) { show(SC.total); playing = false; if (EMBED && parent !== window) parent.postMessage('dynamic-chart:end', '*'); return; } else if (T > SC.total + 2.6) T = 0; else if (!held) { held = true; show(SC.total); T = SC.total + .01; }      // 重播模式：畫完停一下再從頭
  if (T < SC.total) held = false; raf = requestAnimationFrame(step);
}
function resume() { if (playing || busy) return; playing = true; prev = performance.now(); raf = requestAnimationFrame(step); }
function play() { stop(); if (busy) return; T = 0; resume(); }
function build() { stop(); SC = makeScene(ratio); stage.className = 'stage ' + ({ '16:9': 'r169', '9:16': 'r916', '1:1': 'r11' })[ratio]; cv.style.aspectRatio = `${SC.R.W}/${SC.R.H}`; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === ratio)); size(); show(AT != null ? AT : END ? SC.total : 0); }

// ---- 下載 GIF／影片：在瀏覽器裡逐格畫、自己編碼，不用網路、不用另外裝程式 ----
// GIF：960 寬（直式 720×1280）、每秒 15 格、會一直重播（Google 簡報、Notion、Email 用）
// 影片：MP4（H.264）、原尺寸、每秒 30 格、播一次停在畫完的樣子（PowerPoint、Keynote、Canva、IG 用）
const EXP = {gifHold: 3, mp4Hold: 2, gifFps: 15, mp4Fps: 30};
const GIF_SIZE = {'16:9': [960, 540], '9:16': [720, 1280], '1:1': [960, 960]};
const tick = () => new Promise(r => setTimeout(r, 0));

// GIF：取四格的顏色做 255 色調色盤；每一格只寫跟上一格不一樣的範圍，沒變的像素設成透明
const Q6 = (r, g, b) => (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2);
function gifPalette(datas) {
  const M = 262144, cnt = new Uint32Array(M), sum = [0, 1, 2].map(() => new Float64Array(M));
  for (const d of datas) for (let i = 0; i < d.length; i += 4) { const k = Q6(d[i], d[i + 1], d[i + 2]); cnt[k]++; for (let c = 0; c < 3; c++) sum[c][k] += d[i + c]; }
  const all = []; for (let k = 0; k < M; k++) if (cnt[k]) all.push(k); all.sort((a, b) => cnt[b] - cnt[a]);
  const rgb = k => sum.map(q => q[k] / cnt[k]), dist = (a, b) => (a[0] - b[0]) ** 2 * 2 + (a[1] - b[1]) ** 2 * 4 + (a[2] - b[2]) ** 2 * 3, P = [], used = new Set();
  // 先挑彼此夠不一樣的顏色（少見的重點色才不會被擠掉），剩下的位置補最常見的
  for (const k of all.slice(0, 6000)) { if (P.length >= 170) break; const c = rgb(k); if (P.every(p => dist(p, c) > 420)) { P.push(c); used.add(k); } }
  for (const k of all) { if (P.length >= 255) break; if (!used.has(k)) P.push(rgb(k)); }
  const pal = new Uint8Array(768); P.forEach((c, j) => c.forEach((v, i) => { pal[j * 3 + i] = Math.round(v); }));
  // 用到才算：每一種顏色第一次出現時找最近的調色盤顏色
  const lut = new Int16Array(M).fill(-1), near = (r, g, b) => { let best = 0, bd = 1e9; for (let j = 0; j < P.length; j++) { const dr = r - pal[j * 3], dg = g - pal[j * 3 + 1], db = b - pal[j * 3 + 2], q = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (q < bd) { bd = q; best = j; } } return best; };
  return {pal, pick: (r, g, b) => { const k = Q6(r, g, b); return lut[k] < 0 ? (lut[k] = near((r & 252) + 2, (g & 252) + 2, (b & 252) + 2)) : lut[k]; }};
}
function gifLzw(ix) {
  let out = new Uint8Array(65536), p = 0;
  const put = b => { if (p === out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; } out[p++] = b; };
  let cur = 0, nb = 0, cs = 9, next = 258, dict = new Map();
  const w = c => { cur |= c << nb; nb += cs; while (nb >= 8) { put(cur & 255); cur >>>= 8; nb -= 8; } };
  w(256); let pre = ix[0];
  for (let i = 1; i < ix.length; i++) {
    const k = ix[i], key = pre * 256 + k, c = dict.get(key);
    if (c !== undefined) { pre = c; continue; }
    w(pre);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << cs) && cs < 12) cs++; }
    else { w(256); dict = new Map(); next = 258; cs = 9; }
    pre = k;
  }
  w(pre); w(257); if (nb > 0) put(cur & 255);
  return out.subarray(0, p);
}
async function makeGif(progress) {
  const [W, H] = GIF_SIZE[ratio], fps = EXP.gifFps, end = SC.total, k = W / SC.R.W;
  const N = Math.round((end + EXP.gifHold) * fps);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', {willReadFrequently: true});
  const grab = async s => { g.setTransform(k, 0, 0, k, 0, 0); SC.draw(g, s, {flat: true}); await tick(); return g.getImageData(0, 0, W, H).data; };
  const {pal, pick} = gifPalette([await grab(0), await grab(end * .4), await grab(end * .7), await grab(end)]);
  const parts = [], bytes = a => parts.push(Uint8Array.from(a)), u16 = v => [v & 255, (v >> 8) & 255];
  bytes([...'GIF89a'].map(c => c.charCodeAt(0)).concat(u16(W), u16(H), [0xF7, 0, 0])); parts.push(pal);
  bytes([0x21, 0xFF, 0x0B, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0]); // 一直重播
  let prev = null, pend = null;
  const flush = () => {
    if (!pend) return;
    bytes([0x21, 0xF9, 4, (1 << 2) | 1, ...u16(pend.delay), 255, 0]);
    bytes([0x2C, ...u16(pend.x0), ...u16(pend.y0), ...u16(pend.w), ...u16(pend.h), 0, 8]);
    const data = gifLzw(pend.sub);
    for (let i = 0; i < data.length; i += 255) { const k = Math.min(255, data.length - i); bytes([k]); parts.push(data.slice(i, i + k)); }
    bytes([0]); pend = null;
  };
  for (let f = 0; f < N; f++) {
    const d = await grab(f / fps), ix = new Uint8Array(W * H);
    for (let q = 0, i = 0; q < ix.length; q++, i += 4) ix[q] = pick(d[i], d[i + 1], d[i + 2]);
    const delay = Math.round((f + 1) * 100 / fps) - Math.round(f * 100 / fps);
    let x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
    if (prev) { x0 = W; y0 = H; x1 = -1; y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0, q = y * W; x < W; x++, q++) if (ix[q] !== prev[q]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { pend.delay += delay; }
    else {
      flush();
      const w = x1 - x0 + 1, h = y1 - y0 + 1, sub = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y0 + y) * W + x0 + x; sub[y * w + x] = prev && ix[q] === prev[q] ? 255 : ix[q]; }
      pend = {x0, y0, w, h, sub, delay}; prev = ix;
    }
    progress((f + 1) / N);
  }
  flush(); bytes([0x3B]);
  return {blob: new Blob(parts, {type: 'image/gif'}), ext: 'gif'};
}

// MP4：瀏覽器內建的 H.264 編碼器（WebCodecs）＋自己寫標準 MP4 檔頭（不分段、固定 30 格、檔頭放前面）
function mp4File(samples, avcC, W, H, fps) {
  const u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], u16 = v => [v >> 8 & 255, v & 255];
  const str = s => [...s].map(c => c.charCodeAt(0)), zeros = k => new Array(k).fill(0);
  const box = (type, ...p) => { const b = []; p.forEach(x => { for (let i = 0; i < x.length; i++) b.push(x[i]); }); return [...u32(b.length + 8), ...str(type), ...b]; };
  const full = (type, flags, ...p) => box(type, [0, 0, 0, flags], ...p);
  const matrix = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];
  const N = samples.length, TS = fps * 1000, ms = Math.round(N * 1000 / fps);
  const keys = []; samples.forEach((s, i) => { if (s.key) keys.push(i + 1); });
  const moov = off => box('moov',
    full('mvhd', 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), matrix, zeros(24), u32(2)),
    box('trak',
      full('tkhd', 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), matrix, u32(W * 65536), u32(H * 65536)),
      box('mdia',
        full('mdhd', 0, u32(0), u32(0), u32(TS), u32(N * 1000), u16(0x55C4), u16(0)),
        full('hdlr', 0, u32(0), str('vide'), zeros(12), str('VideoHandler'), [0]),
        box('minf',
          full('vmhd', 1, zeros(8)),
          box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), box('avc1', zeros(6), u16(1), zeros(16), u16(W), u16(H), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(0x18), u16(0xFFFF),
              box('avcC', avcC), box('pasp', u32(1), u32(1)))),
            full('stts', 0, u32(1), u32(N), u32(1000)),
            full('stss', 0, u32(keys.length), ...keys.map(u32)),
            full('stsc', 0, u32(1), u32(1), u32(N), u32(1)),
            full('stsz', 0, u32(0), u32(N), ...samples.map(s => u32(s.data.length))),
            full('stco', 0, u32(1), u32(off)))))));
  const ftyp = box('ftyp', str('isom'), u32(0x200), str('isomiso2avc1mp41'));
  const head = ftyp.length + moov(0).length + 8;
  const total = samples.reduce((a, s) => a + s.data.length, 0);
  return new Blob([Uint8Array.from(ftyp), Uint8Array.from(moov(head)), Uint8Array.from([...u32(total + 8), ...str('mdat')]), ...samples.map(s => s.data)], {type: 'video/mp4'});
}
async function makeMp4(progress) {
  const {W, H} = SC.R, fps = EXP.mp4Fps;
  const N = Math.round((SC.total + EXP.mp4Hold) * fps);
  let cfg = null;
  if (window.VideoEncoder && window.VideoFrame) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
    const c = {codec, width: W, height: H, bitrate: 1e7, framerate: fps, avc: {format: 'avc'}};
    try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch (e) {}
  }
  if (!cfg) return recordVideo(progress, N);
  const samples = []; let avcC = null, err = null;
  const enc = new VideoEncoder({
    output: (ch, meta) => { const data = new Uint8Array(ch.byteLength); ch.copyTo(data); samples.push({data, key: ch.type === 'key', ts: ch.timestamp});
      const d = meta && meta.decoderConfig && meta.decoderConfig.description;
      if (d && !avcC) avcC = d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); },
    error: e => { err = e; }});
  enc.configure(cfg);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  for (let i = 0; i < N; i++) {
    if (err) throw err;
    SC.draw(g, i / fps);
    const vf = new VideoFrame(cv, {timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps)});
    enc.encode(vf, {keyFrame: i % (fps * 2) === 0}); vf.close();
    // 等編碼器消化（用編碼器自己的通知；分頁在背景時計時器可能被暫停）
    while (enc.encodeQueueSize > 3) await new Promise(r => { enc.addEventListener('dequeue', r, {once: true}); setTimeout(r, 500); });
    progress((i + 1) / N);
  }
  await enc.flush(); enc.close();
  if (err) throw err;
  // 只接受「一格進一格出」的結果；順序不對就改用錄影的方式
  if (!avcC || samples.length !== N || !samples[0].key || samples.some((s, i) => Math.round(s.ts * fps / 1e6) !== i)) return recordVideo(progress, N);
  return {blob: mp4File(samples, avcC, W, H, fps), ext: 'mp4'};
}
// 備用：瀏覽器沒有 H.264 編碼器時，改用即時錄影（要等跟影片一樣長的時間）
async function recordVideo(progress, N) {
  const R = SC.R, fps = EXP.mp4Fps;
  const type = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error('這個瀏覽器不能存影片，請改用電腦版的 Chrome 或 Edge 打開');
  const show = document.createElement('canvas'); show.width = R.W; show.height = R.H; const g = show.getContext('2d');
  const stream = show.captureStream(0), track = stream.getVideoTracks()[0];
  const rec = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 8e6}), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  SC.draw(g, 0); rec.start(); track.requestFrame();
  const t0 = performance.now();
  for (let i = 1; i < N; i++) {
        const wait = t0 + i * 1000 / fps - performance.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    SC.draw(g, i / fps); track.requestFrame(); progress((i + 1) / N);
  }
  await new Promise(r => setTimeout(r, 1000 / fps)); rec.stop(); await done;
  return {blob: new Blob(parts, {type: type.split(';')[0]}), ext: type.includes('webm') ? 'webm' : 'mp4'};
}

async function runExport(btn, make) {
  if (busy) return; busy = true; stop();
  const label = btn.textContent, all = document.querySelectorAll('.bar button');
  all.forEach(b => { b.disabled = true; });
  btn.textContent = '製作中 0%'; await tick();
  try {
    const {blob, ext} = await make(p => { btn.textContent = `製作中 ${Math.floor(p * 100)}%`; });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${SPEC.file_stem}_${ratio.replace(':', 'x')}.${ext}`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch (e) { alert('沒有存成功：' + (e && e.message ? e.message : e)); }
  finally { btn.textContent = label; all.forEach(b => { b.disabled = false; }); busy = false; show(SC.total); }
}
async function makePng() { const c = document.createElement('canvas'), k = 2; c.width = SC.R.W * k; c.height = SC.R.H * k; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); SC.draw(g, SC.total); return {blob: await new Promise(r => c.toBlob(r, 'image/png')), ext: 'png'}; }
$('png').onclick = e => runExport(e.currentTarget, makePng);
$('gif').onclick = e => runExport(e.currentTarget, makeGif);
$('mp4').onclick = e => runExport(e.currentTarget, makeMp4);
window.chartExport = {png: makePng, gif: makeGif, video: makeMp4, show: t => show(t), scene: () => SC, ratio: r => { ratio = r; build(); }};      // 給自動測試用

// ---- 下方說明：重點數字、怎麼算、要注意、資料來源、原始數字 ----
function info() {
  const box = $('info'), mk = (t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; return e; };
  const sec = (title, node) => { const s = mk('section'); s.append(mk('h2', title), node); box.appendChild(s); }, list = arr => { const u = mk('ul'); arr.forEach(x => u.appendChild(mk('li', x))); return u; };
  if (SPEC.facts.length) sec('重點數字', list(SPEC.facts)); if (SPEC.method.length) sec('怎麼算的', list(SPEC.method)); if (SPEC.caveats.length) sec('解讀時要注意', list(SPEC.caveats));
  const u = mk('ul', null, 'src'); SPEC.sources.forEach(s => { const li = mk('li'), a = mk(s.url ? 'a' : 'span', s.name); if (s.url) { a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; } li.append(a, `｜${s.own ? '收到' : '下載'}時間 ${s.downloaded}` + (s.detail ? `｜${s.detail}` : '')); (s.files || []).forEach(f => li.appendChild(mk('div', '下載網址：' + f, 'mute'))); u.appendChild(li); }); sec('資料來源', u);
  const det = mk('details'), w = mk('div', null, 'tbl'), t = mk('table'), hr = t.insertRow(); SPEC.table.head.forEach(h => hr.appendChild(mk('th', h))); SPEC.table.rows.forEach(r => { const tr = t.insertRow(); r.forEach(c => { tr.insertCell().textContent = c == null ? '—' : typeof c === 'number' ? c.toLocaleString('en-US', {maximumFractionDigits: 4}) : c; }); }); w.appendChild(t); det.append(mk('summary', `原始數字（${SPEC.table.rows.length} 列）`), w); const s = mk('section'); s.appendChild(det); box.appendChild(s);
  $('foot').textContent = `由「動態圖表 Skill」產生｜產生時間 ${SPEC.generated}`;
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { ratio = b.dataset.r; build(); play(); });
$('replay').onclick = play; $('mini').onclick = e => { e.stopPropagation(); play(); };
$('full').onclick = async () => { try { await stage.requestFullscreen(); } catch (e) {} play(); };
try { info(); } catch (e) { console.error('下方說明沒有完整顯示：', e); }      // 說明出錯不能連圖一起不見
// 字型先載好再畫：canvas 上的字不會自己補畫
(document.fonts ? Promise.race([Promise.all(['800 40px DCEb', '700 40px DCBd'].map(f => document.fonts.load(f, '0圖').catch(() => 0))), new Promise(r => setTimeout(r, 3000))]) : Promise.resolve()).then(() => {
  WID.clear(); build(); document.body.dataset.ready = '1';
  addEventListener('resize', () => { const r = EMBED && !ASK ? fitRatio() : ratio; if (r !== ratio) { const t = T, on = playing; ratio = r; build(); show(Math.min(t, SC.total)); if (on) resume(); } else { size(); show(Math.min(T, SC.total)); } });
  document.addEventListener('fullscreenchange', () => { size(); show(Math.min(T, SC.total)); });
  if (AT != null || END || LOOP) $('mini').style.display = 'none';
  if (AT != null || END) return;
  if (EMBED) stage.onclick = play;
  // 捲到看得到才播，離開畫面就停，回來接著播
  let first = true; new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (first) { first = false; play(); } else if (T < SC.total || LOOP) resume(); } else if (!busy) stop(); }), {threshold: .35}).observe(stage);
});
