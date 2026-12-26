// The picture: ground painted in tiles, then everything that stands up, sorted front to back.
// PX is art pixels per unit of road. The camera turns with the road, so forward is always up the screen.
const PX = .8, FLAT = '#4fae4a';
const cv = document.getElementById('cv'), cx = cv.getContext('2d', { alpha: false }), low = mk(8, 8), lx = low.getContext('2d', { alpha: false });
let S = 1, VW = 1, VH = 1, FOOT = .7;
function fit() {
  const d = devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  S = Math.max(1, Math.min(Math.round(h / 370), Math.floor(w / 262))); cv.width = w; cv.height = h; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  VW = w / S; VH = h / S; FOOT = VH > VW * 1.2 ? .66 : .72; low.width = Math.ceil(VW); low.height = Math.ceil(VH); cx.imageSmoothingEnabled = false; lx.imageSmoothingEnabled = false;
}
const snap = v => Math.round(v * S) / S;

/* ---- what stands where ---- */
const PROPS = [], CROWD = [], DOGS = [], ARCHES = [], EDGE = TRACK.half + TRACK.verge;
const BENDS = []; for (let i = 0; i < LINE.length; i++) if (Math.abs(LINE[i].k) > 1 / 1500) { const s0 = i, side = Math.sign(LINE[i].k); while (i < LINE.length && Math.abs(LINE[i].k) > 1 / 1500 && Math.sign(LINE[i].k) === side) i++; if (i - s0 > 12) BENDS.push({ a: s0 * STEP, b: i * STEP, side }); }
{
  const R = seeded(4711), r = (a, b) => a + R() * (b - a), stone = s => LINE[clamp(s / STEP | 0, 0, LINE.length - 1)].floor === 'stone';
  const add = (im, s, d, foot, wide, o) => { const p = spot(s, d); PROPS.push({ im, s, d, x: p.x, y: p.y, foot, wide, ...o }); };
  const folk = (s, d) => { const p = spot(s, d); CROWD.push({ s, x: p.x, y: p.y, v: R() * 16 | 0, ph: R() * 6.28, back: d > 0 ? 0 : 0 }); };
  const taken = [], free = (s, d, m) => taken.every(t => Math.abs(t[0] - s) > m + t[2] || Math.abs(t[1] - d) > m + t[2]), hold = (s, d, m) => taken.push([s, d, m]);
  // crowds: thick at the start, in the village and at the finish, a knot at every bend
  const rows = (a, b, side, deep, full) => { for (let s = a; s < b; s += 17) for (let n = 0; n < deep; n++) if (R() < full) folk(s + r(-4, 4), side * (EDGE + 14 + n * 17 + r(-2, 2))); hold((a + b) / 2, side * (EDGE + 20), Math.max((b - a) / 2, 20)); };
  for (const side of [-1, 1]) { rows(420, 1250, side, 3, .8); rows(GOAL - 700, GOAL + 330, side, 4, .88); }
  const stones = LINE.findIndex(p => p.floor === 'stone') * STEP, stoneEnd = LINE.findLastIndex(p => p.floor === 'stone') * STEP;
  for (let s = stones + 150; s < stoneEnd - 200; s += 420) for (const side of [-1, 1]) if (R() < .8) rows(s, s + r(120, 300), side, 2, .7);
  for (const b of BENDS) {
    const out = -b.side, mid = (b.a + b.b) / 2, len = b.b - b.a; if (b.a < 1400 || b.b > GOAL - 700) continue;
    if (Math.abs(LINE[mid / STEP | 0].k) > .0012) { for (const u of [.36, .5, .64]) { add(CHEVRON[b.side > 0 ? 1 : 0], b.a + len * u, out * (EDGE + 20), 26, 13); hold(b.a + len * u, out * (EDGE + 20), 22); } if (!stone(mid)) for (let s = b.a + len * .2; s < b.a + len * .82; s += 27) add(BALE, s, out * (EDGE + 2), 15, 11); }
    if (!stone(mid)) rows(b.a - 120, b.a + 60, out, 2, .75); if (R() < .6 && !stone(mid)) rows(b.b, b.b + 120, -out, 2, .6);
  }
  for (const [s, side] of [[1500, 1], [6500, -1], [11200, 1], [stones - 500, -1], [stoneEnd + 1500, 1], [GOAL - 1500, -1]]) { DOGS.push({ s, side, d: side * 330, run: 0, bark: 0, face: -side, seen: false }); hold(s, side * 260, 90); }
  // the village
  let n = 0; for (let s = stones + 60; s < stoneEnd; s += 104) for (const side of [-1, 1]) { const at = s + side * 20; if (bend(at) * side > .0012) continue; add(n === 5 ? PUB : COTTAGES[n % 4], at, side * r(262, 285), 68, 36); hold(at, side * 270, 46); if (n % 3 === 0) add(LAMP, at + 52, side * (EDGE + 52), 40, 4); n++; }
  // landmarks, then hoardings, then groves and hedgerows to fill the rest
  for (const [s, d] of [[2900, 330], [9300, -340], [stoneEnd + 2600, 350]]) { add(MILLBODY, s, d, 66, 26, { mill: true }); hold(s, d, 90); }
  for (const [s, d] of [[1850, -340], [7600, 350], [stoneEnd + 900, -340], [GOAL - 2600, 340]]) { add(BARN, s, d, 66, 48); hold(s, d, 95); }
  for (const [s, d] of [[2150, -300], [8000, 290], [12500, -300], [stoneEnd + 4200, 300]]) { add(TRACTOR, s, d, 29, 20); hold(s, d, 50); }
  for (const s of [180, 300, 560, 760, 980, 1180, GOAL - 640, GOAL - 440, GOAL - 200, GOAL + 60, GOAL + 260]) for (const side of [-1, 1]) { const at = s + side * 40; add(TENTS[(s / 20 | 0) % 3], at, side * 300, 46, 28); hold(at, side * 300, 48); }
  let b = 0; for (let s = 1400; s < LENGTH - 100; s += 330) { const side = b % 2 ? 1 : -1, d = side * (EDGE + 42); if (stone(s) || !free(s, d, 34)) { b++; continue; } add(boards[b % boards.length], s, d, 23, 22); hold(s, d, 34); b++; }
  for (let s = 1500; s < GOAL - 700; s += 640) for (const side of [-1, 1]) if (!stone(s) && R() < .4) for (let k = 0; k < 4; k++) { const a = s + r(-70, 70), d = side * r(230, 420); if (free(a, d, 24)) { add(SHEEP, a, d, 13, 7); hold(a, d, 16); } }
  for (let s = -200; s < LENGTH; s += 58) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const a = s + r(0, 58), d = side * r(EDGE + 45, 680), red = R() < .18 ? 3 : 0; if (R() < .28 || a < 60 || a > LENGTH - 40 || !free(a, d, 24) || d * bend(a) > .55) continue;
    if (R() < .3) add(BUSH[red ? 1 : 0], a, d, 39, 14, { ox: 1 }); else add(TREES[red + (R() * 3 | 0)], a, d, 51, 16); hold(a, d, R() < .5 ? 6 : 20);
  }
  for (const s of [700, 1000, stones + 260, stones + 1500, stones + 2700, stones + 3900, GOAL - 520, GOAL - 260]) ARCHES.push({ s, kind: 'flags' });
  ARCHES.push({ s: GOAL, kind: 'finish' }, { s: 840, kind: 'start' });
  PROPS.sort((a, b) => a.s - b.s); CROWD.sort((a, b) => a.s - b.s);
}
const from = (list, s) => { let a = 0, b = list.length; while (a < b) { const m = a + b >> 1; if (list[m].s < s) a = m + 1; else b = m; } return a; };

/* ---- the ground, painted a tile at a time ---- */
const TILE = 384, TILES = new Map(), WIDE = 146;
const rgb = h => (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
const GR = { dirt: ['#dfab6c', '#d39f60', '#e6b678', '#96603a'], stone: ['#a99fba', '#9d92b0', '#b4abc4', '#665a7c'] };
for (const k in GR) GR[k] = GR[k].map(rgb);
const [LIP, V1, V2, T1, T2, WHITE, DARK, REDC, CREAMC] = ['#5aa84c', '#7ccb66', '#70bf5c', '#4fae4a', '#5abb50', '#fff8ea', '#3c8c42', '#ff4d4d', '#fff8ea'].map(rgb), INKC = rgb(INK);
const NEAR = (() => { const m = new Map(); LINE.forEach((p, i) => { const x0 = Math.floor((p.x * PX - WIDE) / TILE), x1 = Math.floor((p.x * PX + WIDE) / TILE), y0 = Math.floor((p.y * PX - WIDE) / TILE), y1 = Math.floor((p.y * PX + WIDE) / TILE); for (let a = x0 - 0; a <= x1; a++) for (let b = y0; b <= y1; b++) { const k = a + ',' + b; if (!m.has(k)) m.set(k, []); m.get(k).push(i); } }); return m; })();
const BITE = (() => { const r = seeded(99); return Array.from({ length: 4096 }, () => [0, 0, 1, 1, 2, -1][r() * 6 | 0]); })();
function tile(a, b) {
  const key = a + ',' + b; let t = TILES.get(key); if (t) return t;
  const W = TILE + 2, c = mk(W, W), x = c.getContext('2d'), im = x.createImageData(W, W), px = new Uint32Array(im.data.buffer), D = new Float32Array(W * W).fill(1e9), Q = new Float32Array(W * W), L = new Float32Array(W * W), X0 = a * TILE - 1, Y0 = b * TILE - 1;
  for (const n of NEAR.get(key) || []) {
    const p = LINE[n], ax = p.x * PX - X0, ay = p.y * PX - Y0, C = Math.cos(p.a), N = Math.sin(p.a);
    const x0 = Math.max(0, ax - WIDE | 0), x1 = Math.min(W - 1, ax + WIDE | 0), y0 = Math.max(0, ay - WIDE | 0), y1 = Math.min(W - 1, ay + WIDE | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i - ax, dy = j - ay, u = dx * C + dy * N; if (u > 11 || u < -11) continue; const m = u < 0 ? -u : u, k = j * W + i; if (m < D[k]) { const v = dy * C - dx * N; if (v > WIDE || v < -WIDE) continue; D[k] = m; Q[k] = v; L[k] = n * STEP * PX + u; } }
  }
  const half = TRACK.half * PX, edge = EDGE * PX, goal = GOAL * PX, startAt = 790 * PX;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, wx = X0 + i, wy = Y0 + j, band = Math.floor(wy / 56) & 1; let v = band ? T1 : T2;
    if (D[k] < 1e8) {
      const d = Math.abs(Q[k]), s = L[k], q = clamp(s / (STEP * PX) | 0, 0, LINE.length - 1), f = GR[LINE[q].floor], bt = BITE[(s >> 1) + (Q[k] > 0 ? 2048 : 0) & 4095], st = LINE[q].floor === 'stone';
      if (d < half + (st ? 0 : bt)) {
        if (st) { const row = Math.floor(s / 7), col = Math.floor((Q[k] + (row & 1) * 6) / 12); v = ((s % 7) + 7) % 7 < 1 || ((Q[k] + (row & 1) * 6) % 12 + 12) % 12 < 1 ? f[1] : (row * 7 + col * 13) % 11 === 0 ? f[2] : f[0]; if (d > half - 3) v = WHITE; }
        else { v = f[0]; for (const l of [-62, -22, 22, 62]) if (Math.abs(Q[k] - l) < 4 + BITE[(s >> 2) + 700 & 4095]) v = f[1]; if (Math.abs(Q[k]) < 5 || Math.abs(d - 42) < 5) v = f[2]; }
        if (s > goal && s < goal + 24) v = (Math.floor(s - goal >> 3) + Math.floor((Q[k] + 400) / 8)) & 1 ? INKC : WHITE;
        if (s > startAt && s < startAt + 5) v = WHITE;
      } else if (d < half + 3 + bt) v = f[3]; else if (d < half + 6 + bt) v = LIP; else if (d < edge) v = Math.floor(s / 40) & 1 ? V1 : V2; else if (d < edge + 6) v = DARK;
    }
    px[k] = v;
  }
  x.putImageData(im, 0, 0);
  const rnd = seeded(Math.abs(a * 7919 + b * 104729) % 90001 + 7), P = (i, j, w, h, col) => { x.fillStyle = col; x.fillRect(i, j, w, h); };
  for (let n = 0; n < 420; n++) { const i = 4 + rnd() * (W - 12) | 0, j = 4 + rnd() * (W - 12) | 0, k = j * W + i, q = rnd(), on = D[k] < 1e8, d = Math.abs(Q[k]);
    if (on && d < half - 6) { if (px[k] !== GR.stone[0] && LINE[clamp(L[k] / 16 | 0, 0, LINE.length - 1)].floor === 'dirt') { if (q < .5) P(i, j, 3, 1, '#c48c50'); else if (q < .56) { P(i, j, 3, 2, '#b98a5c'); P(i, j, 2, 1, '#f5d8a8'); } } }
    else if (!on || d > edge + 8) { const c = '#3f9640'; if (q < .7) { P(i, j, 1, 2, c); P(i + 2, j, 1, 2, c); P(i + 1, j + 1, 1, 1, c); } else if (q < .86) { const h = ['#fff8ea', '#ffd02e', '#ff9ad0'][n % 3]; for (let m = 0; m < 4; m++) { const u = i + rnd() * 14 | 0, w = j + rnd() * 10 | 0; P(u, w, 3, 1, h); P(u + 1, w - 1, 1, 3, h); P(u + 1, w, 1, 1, '#ff8a3c'); } } }
    else if (d > half + 10 && d < edge - 4 && q < .5) { P(i, j, 1, 2, '#5aa84c'); P(i + 2, j, 1, 2, '#5aa84c'); } }
  TILES.set(key, c); return c;
}
// paint the road ahead while there's time to spare, a tile per frame
let paintAt = 0; const paintList = [...NEAR].sort((a, b) => a[1][0] - b[1][0]).map(e => e[0].split(',').map(Number));
const paintSome = () => { if (paintAt < paintList.length) { tile(...paintList[paintAt++]); return true; } };

/* ---- camera ---- */
const cam = { s: 0, d: 0, a: -Math.PI / 2, lag: 0, x: 0, y: 0, C: 1, N: 0, shake: 0 };
const heading = s => { let t = 0; for (const [o, w] of [[40, .3], [130, .35], [230, .35]]) t += roadAt(s + o).a * w; return t; };
function camReset(c) { cam.a = heading(c.s); cam.lag = 0; cam.d = c.d * .4; }
function camStep(c, dt) {
  cam.a += (heading(c.s) - cam.a) * ease(5, dt); cam.d += (c.d * .4 - cam.d) * ease(8, dt);
  cam.lag += ((c.v - CAR.cruise) * .2 - cam.lag) * ease(3, dt); cam.shake = Math.max(0, cam.shake - 16 * dt);
}
const see = (x, y) => { const a = x - cam.x, b = y - cam.y; return [VW / 2 + (a * cam.C + b * cam.N) * PX + cam.jx, VH * FOOT + (b * cam.C - a * cam.N) * PX * LEAN + cam.jy]; };
const seeRoad = (s, d) => { const p = spot(s, d); return see(p.x, p.y); };

/* ---- one frame ---- */
const fx = [], cries = [];
const puff = (kind, x, y, vx, vy, vz, l, r, g = 0, z = 2) => { if (fx.length < 260) fx.push({ kind, x, y, vx, vy, z, vz, l, m: l, r, g }); };
const TINT = { dust: ['#f2d3a0', '#e4bd86', '#c9955c'], grass: ['#a4e08a', '#3f9640', '#7a5a3a'], fire: ['#ffd02e', '#ff4d4d', '#fff8ea'], spark: ['#fff8ea', '#ffd02e'], grey: ['#d6cfe0', '#b4abc4'], conf: SHIRTS };
function fxStep(dt) {
  for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 3 * dt; f.vy *= 1 - 3 * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) f.z = f.vz = 0; f.l -= dt; }
  for (let i = fx.length; i--;) if (fx[i].l <= 0) fx.splice(i, 1);
  for (let i = cries.length; i--;) if ((cries[i].l -= dt) <= 0) cries.splice(i, 1);
}
const cry = (who, text) => { if (cries.length < 3 && !cries.some(q => q.who === who)) cries.push({ who, text, l: 1.1 }); };

function rail(side, s0, s1) { // the fence, plotted pixel by pixel so it stays crisp at any angle
  const pts = []; for (let s = Math.max(0, s0 - s0 % STEP); s <= Math.min(LENGTH - STEP, s1); s += STEP) { const q = LINE[s / STEP], e = side * (EDGE + 3), [x, y] = see(q.x - Math.sin(q.a) * e, q.y + Math.cos(q.a) * e); pts.push([x, y, s / STEP, Math.abs(q.k) > .0009]); }
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0, n, hot] = pts[i], [x1, y1] = pts[i + 1]; if (Math.max(y0, y1) < -8 || Math.min(y0, y1) > VH + 8 || Math.max(x0, x1) < -6 || Math.min(x0, x1) > VW + 6) continue;
    const m = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))), red = hot && n % 2;
    lx.fillStyle = pass === 0 ? INK : pass === 1 ? (red ? '#b8283a' : hot ? '#cdbfd6' : '#a88058') : red ? '#ff4d4d' : hot ? '#fff8ea' : '#e0b888';
    for (let k = 0; k <= m; k++) { const x = Math.round(mix(x0, x1, k / m)), y = Math.round(mix(y0, y1, k / m)); if (pass === 0) lx.fillRect(x - 2, y - 7, 5, 9); else if (pass === 1) lx.fillRect(x - 1, y - 5, 3, 6); else lx.fillRect(x - 1, y - 6, 3, 3); }
  }
}
function arch(a, time) {
  const [x0, y0] = seeRoad(a.s, -EDGE - 8), [x1, y1] = seeRoad(a.s, EDGE + 8); if (Math.max(y0, y1) < -10 || Math.min(y0, y1) > VH + 90) return;
  const big = a.kind !== 'flags', H = big ? 62 : 48, R = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(snap(x), snap(y), w, h); };
  for (const [x, y] of [[x0, y0], [x1, y1]]) { R(x - 3, y - H - 3, 7, H + 4, INK); R(x - 2, y - H - 2, 5, H + 2, big ? '#ff4d4d' : '#a87848'); if (big) for (let k = 0; k < H; k += 16) R(x - 2, y - H + k, 5, 8, '#fff8ea'); }
  if (big) { // a cloth banner, stepped so it stays pixel-sharp when the road leans
    const text = a.kind === 'finish' ? 'FINISH' : TRACK.name.toUpperCase(), n = Math.round(x1 - x0), z = 2, tw = text.length * 4 * z; for (const pass of [0, 1]) for (let k = 0; k < n; k += 8) { const y = mix(y0, y1, k / n) - H + 3; if (!pass) R(x0 + k - 1, y - 1, 10, 22, INK); else if (a.kind === 'finish') for (let q = 0; q < 5; q++) R(x0 + k, y + q * 4, 4, 4, (k / 8 + q) % 2 ? INK : '#fff8ea'), R(x0 + k + 4, y + q * 4, 4, 4, (k / 8 + q) % 2 ? '#fff8ea' : INK); else R(x0 + k, y, 8, 20, k % 32 < 16 ? '#432650' : '#4d2c5b'); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - H + 3; R(mx - tw / 2 - 8, my - 1, tw + 14, 22, INK); R(mx - tw / 2 - 7, my, tw + 12, 20, a.kind === 'finish' ? '#ff4d4d' : '#432650'); cx.save(); cx.translate(snap(mx - tw / 2), snap(my + 5)); cx.scale(z, z); tiny(cx, text, 0, 0, a.kind === 'finish' ? '#fff8ea' : '#ffd02e'); cx.restore();
  } else { const n = Math.abs(x1 - x0); for (let k = 0; k < n; k += 3) { const u = k / n, y = mix(y0, y1, u) - H + Math.sin(u * Math.PI) * 13; R(x0 + k, y, 3, 1, INK); if (k % 18 === 9) { const f = still ? 0 : Math.round(Math.sin(time * 5 + k)); const c = ['#ff4d4d', '#ffd02e', '#fff8ea', '#36c9d6'][(k / 18 | 0) % 4]; R(x0 + k - 4, y + 1, 9, 4, INK); R(x0 + k - 3 + f, y + 4, 7, 4, INK); R(x0 + k - 3, y + 1, 7, 3, c); R(x0 + k - 2 + f, y + 4, 5, 3, c); } } }
}

function draw(g, time, look) {
  const you = g.you; cam.s = you.rs - cam.lag; const c0 = spot(cam.s, cam.d), a = cam.a + Math.PI / 2, sh = still ? 0 : cam.shake;
  cam.x = c0.x; cam.y = c0.y; cam.C = Math.cos(a); cam.N = Math.sin(a); cam.jx = Math.sin(time * 71) * sh; cam.jy = Math.sin(time * 59) * sh;
  // ground
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = FLAT; lx.fillRect(0, 0, low.width, low.height);
  lx.setTransform(cam.C, -cam.N * LEAN, cam.N, cam.C * LEAN, VW / 2 + cam.jx - (cam.x * cam.C + cam.y * cam.N) * PX, VH * FOOT + cam.jy - (cam.y * cam.C - cam.x * cam.N) * PX * LEAN);
  const up = VH * FOOT / LEAN + 12, down = VH * (1 - FOOT) / LEAN + 12, side = VW / 2 + 12, X = [], Y = [];
  for (const [p, q] of [[-side, -up], [side, -up], [-side, down], [side, down]]) { X.push(cam.x * PX + p * cam.C - q * cam.N); Y.push(cam.y * PX + p * cam.N + q * cam.C); }
  for (let i = Math.floor(Math.min(...X) / TILE); i <= Math.floor(Math.max(...X) / TILE); i++) for (let j = Math.floor(Math.min(...Y) / TILE); j <= Math.floor(Math.max(...Y) / TILE); j++) {
    const [mx, my] = see((i + .5) * TILE / PX, (j + .5) * TILE / PX), r = TILE * .75; if (mx < -r || mx > VW + r || my < -r || my > VH + r) continue; lx.drawImage(tile(i, j), i * TILE - 1, j * TILE - 1); }
  lx.setTransform(1, 0, 0, 1, 0, 0);
  const s0 = cam.s - 320, s1 = cam.s + VH * FOOT / LEAN / PX * 1.5 + 60; rail(-1, s0, s1); rail(1, s0, s1);
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(low, 0, 0, low.width * S, low.height * S); cx.setTransform(S, 0, 0, S, 0, 0);
  // the hole behind each car, streaming back. Yours to sit in when it turns gold
  for (const o of g.cars) if (o !== you && o.rs > you.s - 260 && o.rs < s1 && !o.done) {
    const on = you.ahead === o && you.tow > .1, L = [], M = [], tail = o.rs - CAR.len * .55; if (o.v < 120) continue;
    for (let i = 0; i <= 5; i++) { const q = tail - CAR.towLen * .92 * i / 5, w = CAR.towWide * (.62 + i * .06); L.push(seeRoad(q, o.rd - w)); M.unshift(seeRoad(q, o.rd + w)); }
    const e0 = seeRoad(tail, o.rd), e1 = seeRoad(tail - CAR.towLen * .92, o.rd), gr = cx.createLinearGradient(...e0, ...e1); gr.addColorStop(0, on ? '#ffe88a99' : '#fff8ea66'); gr.addColorStop(1, on ? '#ffe88a18' : '#fff8ea00');
    cx.beginPath(); L.concat(M).forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.fillStyle = gr; cx.fill();
    cx.fillStyle = on ? '#ffd02e' : '#fff8ea'; for (let n = 0; n < 9; n++) { const u = (n / 9 + time * (on ? 1.9 : 1.1) + o.n * .13) % 1, [x, y] = seeRoad(tail - u * CAR.towLen * .92, o.rd + [-13, 0, 13][n % 3]); cx.globalAlpha = (1 - u) * (on ? .95 : .5); cx.fillRect(snap(x) - 1, snap(y), 2, on ? 9 : 6); } cx.globalAlpha = 1;
  }
  // everything that stands on the ground, back to front
  const list = [], put = (y, f) => list.push([y, f]), shade0 = (x, y, w, h) => { cx.fillStyle = '#2b173540'; const k = Math.round(w), n = Math.round(h); for (let j = -n; j <= n; j++) { const q = Math.round(k * Math.sqrt(1 - (j / (n + .5)) ** 2)); cx.fillRect(snap(x) - q, snap(y) + j, q * 2 + 1, 1); } };
  for (let i = from(PROPS, cam.s - 420); i < PROPS.length && PROPS[i].s < s1 + 260; i++) { const p = PROPS[i], [x, y] = see(p.x, p.y), w = p.im.width; if (x < -w || x > VW + w || y < -8 || y > VH + p.im.height + 30) continue; put(y, () => { shade0(x + 3, y, p.wide, Math.max(3, p.wide * .22)); cx.drawImage(p.im, snap(x) - (w >> 1), snap(y) - p.foot); if (p.mill) { const f = still ? 4 : (time * 9 | 0) % 12; cx.drawImage(BLADES[f], snap(x) - 36, snap(y) - p.foot - 14); } }); }
  for (let i = from(CROWD, cam.s - 330); i < CROWD.length && CROWD[i].s < s1 + 60; i++) { const p = CROWD[i], [x, y] = see(p.x, p.y); if (x < -9 || x > VW + 9 || y < -4 || y > VH + 20) continue; const near = hyp(p.x - you.x, p.y - you.y) < 230, w = Math.sin(time * 10 + p.ph), up = w < g.excite * 1.7 - .95 + (near ? .6 : 0); put(y, () => cx.drawImage(FOLK[p.v * 4 + (up ? 1 : 0)], snap(x) - 6, snap(y) - 16 - (up ? Math.max(0, w * 2 + 2 | 0) : 0))); }
  for (const o of DOGS) { const [x, y] = seeRoad(o.s, o.d); if (x < -20 || x > VW + 20 || y < 0 || y > VH + 20) continue; put(y, () => { cx.save(); cx.translate(snap(x), snap(y)); shade0(0, 0, 7, 2); if (o.face < 0) cx.scale(-1, 1); cx.drawImage(DOG[o.run ? 1 + (time * 11 | 0) % 2 : 0], -10, -14); cx.restore(); if (o.bark > 0) { cx.fillStyle = INK; cx.fillRect(snap(x) - 9, snap(y) - 27, 19, 9); tiny(cx, 'WUF', snap(x) - 5, snap(y) - 25, '#fff8ea'); } }); }
  for (const o of g.cars) { const p = spot(o.rs, o.rd), [x, y] = see(p.x, p.y); o.x = p.x; o.y = p.y; o.sx = x; o.sy = y; if (y < -30 || y > VH + 40) continue;
    put(y + 8, () => {
      const im = carSprite(o, p.a - cam.a - Math.PI / 2 + clamp(o.dv / 620, -.42, .42), o.steer * .9), b = !still && o.v > 5 && Math.sin(time * 37 + o.n * 2) > (o.off ? 0 : .72) ? 1 : 0;
      cx.globalAlpha = .28; cx.drawImage(silhouette(im, '#2b1735'), snap(x) - MID + 3, snap(y) - MID + 2); cx.globalAlpha = 1;
      if (o.me) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cx.drawImage(silhouette(im, o.full && time * 8 % 2 < 1 ? '#ffd02e' : '#ffffff'), snap(x) - MID + i, snap(y) - MID + j - b);
      cx.drawImage(im, snap(x) - MID, snap(y) - MID - b);
    }); }
  for (const f of fx) { const [x, y] = see(f.x, f.y), cs = TINT[f.kind], col = cs[(f.m * 997 | 0) % cs.length], q = f.l / f.m; put(y + (f.kind === 'conf' ? 60 : 4), () => { if (f.kind === 'conf') { cx.fillStyle = col; cx.fillRect(snap(x), snap(y - f.z), 2, Math.sin(f.l * 14) > 0 ? 1 : 2); } else cx.drawImage(puffSprite(col, Math.max(0, Math.round(f.r * (q > .8 ? .7 : q * 1.15) - .4))), snap(x) - 6, snap(y - f.z) - 6); }); }
  for (const o of ARCHES) if (o.s > cam.s - 420 && o.s < s1 + 100) { const y = seeRoad(o.s, 0)[1]; put(y, () => arch(o, time)); }
  list.sort((p, q) => p[0] - q[0]); for (const l of list) l[1]();
  for (const q of cries) { const w = q.text.length * 4 + 5, x = snap(q.who.sx) - (w >> 1), y = snap(q.who.sy) - 40 + (q.l > 1 ? 2 : 0); if (y < 2 || y > VH) continue; cx.fillStyle = INK; cx.fillRect(x - 1, y, w + 2, 11); cx.fillRect(x, y - 1, w, 13); cx.fillRect(x + (w >> 1) - 2, y + 11, 5, 4); cx.fillStyle = '#fff8ea'; cx.fillRect(x, y, w, 11); cx.fillRect(x + (w >> 1) - 1, y + 11, 3, 2); tiny(cx, q.text, x + 3, y + 3, INK); }
  if (!look) return;
  // your slingshot, right under your car where you're already looking
  if (g.state !== 'done') { const w = 42, x = snap(you.sx) - 21, y = snap(you.sy) + 25, full = you.full, live = you.shot > 0, v = live ? you.shot / CAR.shotTime : you.charge; cx.fillStyle = INK; cx.fillRect(x - 1, y - 2, w + 2, 9); cx.fillRect(x - 2, y - 1, w + 4, 7); cx.fillStyle = '#5a3a6a'; cx.fillRect(x, y, w, 5); cx.fillStyle = live ? '#ff4d4d' : full ? (time * 8 % 2 < 1 ? '#ffffff' : '#ffd02e') : v >= CAR.least ? '#ffb03a' : '#c98a5a'; cx.fillRect(x, y, Math.round(w * v), 5); cx.fillStyle = '#ffffff66'; cx.fillRect(x, y, Math.round(w * v), 1); }
  // the whole race down the right-hand side
  const top = Math.round(VH * .2), end = Math.round(VH * .8), X1 = Math.round(VW) - 15; cx.fillStyle = INK; cx.fillRect(X1 - 2, top - 3, 5, end - top + 6); cx.fillStyle = '#fff8ea'; cx.fillRect(X1 - 1, top, 3, end - top); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { cx.fillStyle = (i + j) % 2 ? INK : '#fff8ea'; cx.fillRect(X1 - 5 + i * 3, top - 8 + j * 3, 3, 3); }
  for (const o of g.cars.slice().sort((p, q) => (p.me ? 1 : 0) - (q.me ? 1 : 0))) { const y = Math.round(mix(end, top, clamp(o.s / GOAL, 0, 1))), r = o.me ? 4 : 2; cx.fillStyle = INK; cx.fillRect(X1 - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3); cx.fillStyle = o.color; cx.fillRect(X1 - r, y - r, r * 2 + 1, r * 2 + 1); if (o.me) { cx.fillStyle = '#fff8ea'; cx.fillRect(X1 - 1, y - 1, 3, 3); } }
}
