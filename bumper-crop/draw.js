// The picture: a painted field, the skid marks, then everything that moves.
const cv = document.getElementById('cv'), cx = cv.getContext('2d', { alpha: false });
const PX = 260, PY = 210, TOPROOM = 50;     // field painted past the world's edge, and headroom for the order strip
const rand = (a, b) => a + Math.random() * (b - a);

/* ---- how far every pixel is from the road ---- */
const BW = W + PX * 2, BH = H + PY * 2, DIST = new Float32Array(BW * BH).fill(999);
for (let i = 0; i < TRACK.N; i++) { const a = TRACK.x[i] + PX, b = TRACK.y[i] + PY; for (let y = Math.max(0, b - 90 | 0); y < Math.min(BH, b + 90); y++) for (let x = a - 90 | 0; x < a + 90; x++) { const d = (x - a) ** 2 + (y - b) ** 2, k = y * BW + x; if (d < DIST[k] * DIST[k]) DIST[k] = Math.sqrt(d); } }
const dist = (x, y) => { x = Math.round(x + PX); y = Math.round(y + PY); return x < 0 || y < 0 || x >= BW || y >= BH ? 0 : DIST[y * BW + x]; };
const clear = (x, y, w, h, m = 5) => { for (let j = y; j <= y + h; j += 4) for (let i = x; i <= x + w; i += 4) if (dist(i, j) < EDGE + m) return false; return true; };

/* ---- the field ---- */
const CROWD = [], BENCH = [312, 322];
const FIELDPIC = (() => {
  const c = mk(BW, BH), x = c.getContext('2d'), im = x.createImageData(BW, BH), d = new Uint32Array(im.data.buffer), R = seeded(77);
  const rgb = h => (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  const [g1, g2, v1, v2, lip, d1, d2, d3, ink] = ['#5abb50', '#53b14b', '#86d266', '#7ac95d', '#a56f3e', '#e9c083', '#e1b475', '#f0cc94', '#3c8c42'].map(rgb);
  for (let y = 0; y < BH; y++) for (let k = y * BW, a = 0; a < BW; a++, k++) {
    const q = DIST[k], wob = ((a * 7 ^ y * 13) & 7) / 7 - .5;
    d[k] = q < ROAD - 1 ? d1 : q < ROAD + .6 ? lip : q < EDGE - 1 ? ((a + y >> 2) % 5 === 0 && wob > .2 ? v2 : v1) : q < EDGE + 4 ? ink : ((a + PX) / 40 | 0) + ((y + 30) / 40 | 0) & 1 ? g1 : g2;
  }
  x.putImageData(im, 0, 0); x.translate(PX, PY);
  const dot = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); };
  // worn dirt: a pale groove where everyone drives, ruts and pebbles
  for (let n = 0; n < 2600; n++) { const i = R() * TRACK.N | 0, o = (R() * 2 - 1) * (ROAD - 5), [a, b] = spot(i * TRACK.gap, o), near = Math.abs(o - TRACK.line[i]) < 11; dot(a, b, 1 + R() * 4 | 0, 1, near ? '#f3d29c' : R() < .7 ? '#dfb172' : '#d3a162'); }
  for (let n = 0; n < 90; n++) { const [a, b] = spot(R() * TRACK.len, (R() < .5 ? -1 : 1) * (ROAD - 2 - R() * 5)); dot(a, b, 2, 2, '#c08d54'); dot(a, b, 1, 1, '#f7e0b8'); }
  // grass tufts and flowers
  for (let n = 0; n < 2400; n++) { const a = R() * BW - PX, b = R() * BH - PY; if (dist(a, b) < EDGE + 6) continue; if (R() < .84) { dot(a, b, 1, 2, '#3f9a45'); dot(a + 2, b + 1, 1, 1, '#79d065'); } else { const f = ['#fff8ea', '#ffd02e', '#ff8ac8', '#fff8ea'][R() * 4 | 0]; dot(a - 1, b, 3, 1, f); dot(a, b - 1, 1, 3, f); dot(a, b, 1, 1, '#e8932e'); } }
  // the line: a chequer across the dirt
  { const [, , i] = spot(START, 0); for (let o = -ROAD + 1; o < ROAD - 1; o += 5) for (let k = 0; k < 2; k++) { const [a, b] = spot(START + k * 5, o + 2.5); dot(a - 2.5, b - 2.5, 5, 5, (Math.round((o + ROAD) / 5) + k) % 2 ? '#fff8ea' : '#432650'); } }
  for (let s = 0; s < 8; s++) { const [a, b] = spot(START - 10 - (s >> 1) * 36 - (s % 2) * 14, s % 2 ? 14 : -14); dot(a, b - 9, 2, 18, '#fff8ea'); dot(a - 5, b - 9, 5, 2, '#fff8ea'); dot(a - 5, b + 7, 5, 2, '#fff8ea'); }
  // bales on the straights, painted tyres round the bends
  const wall = []; for (const side of [-1, 1]) { let px, py, n = 0; for (let s = 0; s < TRACK.len; s += 1) { const [a, b, i] = spot(s, side * (EDGE + 3)); if (dist(a, b) < EDGE + 1.2) continue; if (px !== undefined && Math.hypot(a - px, b - py) < 8.6) continue; px = a; py = b; n++; const out = TRACK.bend[i] * side < -1 / 150; wall.push([a, b, out ? ((n >> 2) % 2 ? '#ff4d4d' : '#fff4e0') : '#ffd468', out]); } }
  wall.sort((p, q) => p[1] - q[1]);
  for (const [a, b] of wall) { x.fillStyle = '#2b173540'; disc(x, a + 1, b + 5, 5, 3); }
  for (const [a, b, col, tyre] of wall) { x.fillStyle = INK; disc(x, a, b, 5, 5); disc(x, a, b + 2, 5, 5); x.fillStyle = shade(col, .7); disc(x, a, b + 2, 4, 4); x.fillStyle = col; disc(x, a, b, 4, 4); x.fillStyle = tyre ? '#39304d' : shade(col, .84); if (tyre) disc(x, a, b, 1, 1); else { x.fillRect(Math.round(a) - 2, Math.round(b) - 1, 4, 1); x.fillRect(Math.round(a) - 1, Math.round(b) + 1, 3, 1); } }
  // things that stand up, back to front
  const props = [], taken = [], put = (im, a, b, wide, m = 6) => { const w = im.width, h = im.height; if (!clear(a - w / 2 + 2, b - h + 3, w - 4, h - 2, m) || taken.some(([p, q, r]) => Math.abs(p - a) < (r + wide) && Math.abs(q - b) < (r + wide) * .6)) return false; props.push([im, a, b, wide]); taken.push([a, b, wide]); return true; };
  taken.push([BENCH[0] + 44, BENCH[1] - 4, 62]);
  put(BARN, 478, 318, 48); put(TENTS[0], 240, 316, 26); put(TENTS[1], 372, 74, 26); put(TENTS[2], 160, 190, 24, 3); put(TRACTOR, 545, 330, 20); put(boards[3], 498, 142, 22); put(boards[0], 520, 180, 20, 3); put(boards[4], 200, 232, 20, 3); put(TENTS[2], 372, 128, 24, 2);
  for (const [a, b, k] of [[-60, 90, 0], [-70, 250, 1], [870, 120, 2], [880, 300, 0], [200, -40, 1], [560, -40, 2], [240, 520, 2], [620, 520, 1], [60, 520, 0]]) put(TENTS[k], a, b, 28); put(BARN, -90, 400, 48); put(BARN, 900, 470, 48); put(BARN, 400, 560, 48); put(boards[1], 340, 480, 20); put(boards[2], 480, 482, 24);
  for (let n = 0, a = 0; a < 6; a++) for (let b = 0; b < 3; b++, n++) put(PUMPKIN[n % 3], 446 + a * 19 + b * 6, 268 + b * 15, 7, 3); // the crop
  // spectators ring the bales, thickest on the infield
  for (let n = 0; n < 5200 && CROWD.length < 190; n++) { const a = R() * (W + 150) - 75, b = R() * (H + 130) - 55, q = dist(a, b - 2); if (q < EDGE + 11 || q > EDGE + 32 || !clear(a - 5, b - 15, 10, 15, 6) || taken.some(([p, q, r]) => Math.abs(p - a) < r + 6 && b < q + 4 && b > q - r * 1.5) || CROWD.some(f => Math.abs(f.x - a) < 9 && Math.abs(f.y - b) < 7)) continue; let bi = 0, bd = 1e9; for (let i = 0; i < TRACK.N; i += 4) { const e = Math.hypot(TRACK.x[i] - a, TRACK.y[i] - b); if (e < bd) { bd = e; bi = i; } } CROWD.push({ x: a, y: b, v: R() * 16 | 0, ph: R() * 6.28, back: TRACK.y[bi] < b - 20 ? 1 : 0, up: 0 }); }
  for (const f of CROWD) taken.push([f.x, f.y, 5]);
  for (let n = 0; n < 1600; n++) { const a = R() * BW - PX, b = R() * BH - PY; if (R() < .7) put(TREES[R() * 6 | 0], a, b, 15); else if (R() < .7) put(BUSH[R() * 1.2 | 0], a, b + 8, 12); else put(SHEEP, a, b, 9); }
  props.sort((p, q) => p[2] - q[2]); for (const [im, a, b, w] of props) shadow(x, a, b - 2, w * .9 | 0, 4 + w / 8 | 0); for (const [im, a, b] of props) x.drawImage(im, Math.round(a - im.width / 2), Math.round(b - im.height + 1));
  CROWD.sort((p, q) => p.y - q.y); for (const f of CROWD) shadow(x, f.x, f.y - 1, 5, 2);
  // the bench where knocked-out drivers sit
  shadow(x, BENCH[0] + 44, BENCH[1] + 2, 52, 4); x.drawImage(pix(108, 14, p => { p(2, 3, 104, 5, '#c98a52'); p(2, 3, 104, 1, '#e8b070'); for (const a of [6, 50, 96]) p(a, 8, 4, 5, '#7a5038'); }), BENCH[0] - 9, BENCH[1] - 10);
  return c;
})();

/* ---- window and camera: the whole track if it fits, otherwise a slow follow ---- */
let S = 1, VW = 1, VH = 1, camX = 0, camY = 0, follow = false, back = mk(8, 8), backS = 0;
const skid = mk(W * 2, H * 2), sx2 = skid.getContext('2d'); sx2.scale(2, 2);
function fit() {
  const d = Math.min(devicePixelRatio || 1, 2.5), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), whole = Math.min(w / (W + 4), h / (H + TOPROOM)), least = 1.12 * d;
  S = Math.max(whole, least); follow = whole < least; cv.width = w; cv.height = h; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; VW = w / S; VH = h / S;
  const up = Math.max(1, Math.ceil(S)); if (backS !== up) { backS = up; const b = mk(BW * Math.min(up, 3), BH * Math.min(up, 3)), x = b.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(FIELDPIC, 0, 0, b.width, b.height); back = b; }
}
function camera(c, dt) {
  const slide = (want, now) => dt ? now + (want - now) * Math.min(1, dt * 3.2) : want, room = Math.min(TOPROOM, VH * .16);
  const tx = VW >= W ? (W - VW) / 2 : clamp(c.x + c.vx * .35 - VW / 2, -6, W + 6 - VW), wide = H + room;
  const ty = VH >= wide ? (follow ? -room - (VH - wide) * .25 : -room - (VH - wide) / 2) : clamp(c.y + c.vy * .35 - (VH + room) / 2, -room, H + 4 - VH);
  camX = slide(tx, camX); camY = slide(ty, camY);
}

/* ---- dust, sparks, straw, confetti ---- */
const fx = [], words = [];
const KIND = { dust: ['#f7e3bd', '#ecc98f'], grass: ['#86d266', '#3f9a45'], spark: ['#fff8ea', '#ffd02e'], straw: ['#ffe39a', '#e0a83c'], fire: ['#fff8ea', '#ffd02e', '#ff8a3c', '#ff4d4d'], smoke: ['#e9dcf0', '#a99fba'], conf: ['#ff4d4d', '#ffd02e', '#36c9d6', '#fff8ea', '#ff8ac8'] };
function puff(kind, x, y, vx, vy, life, size, z = 0, vz = 0, g = 0) { if (fx.length < 420) fx.push({ kind, x, y, vx, vy, life, max: life, size, z, vz, g, col: KIND[kind][Math.random() * KIND[kind].length | 0] }); }
const burst = (kind, x, y, n, p, size = 2, life = .45) => { if (still && n > 8) n = 8; for (let i = 0; i < n; i++) puff(kind, x + rand(-4, 4), y + rand(-4, 4), rand(-p, p), rand(-p, p), rand(life * .5, life), rand(size * .6, size), 2, rand(20, 70), kind === 'smoke' ? 0 : 170); };
function fxStep(dt) { for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; if ((p.life -= dt) <= 0) { fx[i] = fx[fx.length - 1]; fx.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vx *= 1 - 2.4 * dt; p.vy *= 1 - 2.4 * dt; } for (let i = words.length - 1; i >= 0; i--) if ((words[i].life -= dt) <= 0) words.splice(i, 1); }
const say = (c, text, col = '#fff8ea', life = .9) => { for (let i = words.length - 1; i >= 0; i--) if (words[i].c === c) words.splice(i, 1); words.push({ c, text, col, life }); };
function skids(race) { for (const c of race.left()) { const C = Math.cos(c.a), N = Math.sin(c.a), on = c.sliding && Math.abs(c.slip) > 34 && !c.verge; for (const [k, w] of [[0, -7], [1, 7]]) { const x = c.x - C * 8 - N * w, y = c.y - N * 8 + C * w; if (on && c.trail) { sx2.strokeStyle = '#8a5a3a30'; sx2.lineWidth = 3; sx2.beginPath(); sx2.moveTo(c.trail[k * 2], c.trail[k * 2 + 1]); sx2.lineTo(x, y); sx2.stroke(); } c.next = c.next || []; c.next[k * 2] = x; c.next[k * 2 + 1] = y; } c.trail = on ? [...c.next] : null; if (on && !c.trail) c.trail = [...c.next]; } }

/* ---- the dog: chases the pack from inside the fence ---- */
const dog = { x: 430, face: 1, run: 0, y: 330 };
function dogStep(race, dt) { const c = race.order()[0]; const to = clamp(c ? c.x : 400, 418, 575), d = to - dog.x; dog.run = Math.abs(d) > 6 && c && c.y > 250; if (dog.run) { dog.x += clamp(d, -95 * dt, 95 * dt); dog.face = Math.sign(d); } }

/* ---- one frame ---- */
const PIPW = 6;
let shake = 0;
function draw(race, now, live) {
  const k = shake > .1 && !still ? shake : 0, ox = -camX + (k ? Math.sin(now * 71) * k : 0), oy = -camY + (k ? Math.cos(now * 57) * k * .7 : 0), X = v => (v + ox) * S, Y = v => (v + oy) * S;
  cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'medium';
  cx.fillStyle = '#5abb50'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(back, X(-PX), Y(-PY), BW * S, BH * S); cx.drawImage(skid, X(0), Y(0), W * S, H * S);
  const pic = (im, x, y, w = im.width, h = im.height) => cx.drawImage(im, Math.round(X(x)), Math.round(Y(y)), Math.round(w * S), Math.round(h * S));
  const box = (x, y, w, h, col) => { const a = Math.round(X(x)), b = Math.round(Y(y)); cx.fillStyle = col; cx.fillRect(a, b, Math.round(X(x + w)) - a, Math.round(Y(y + h)) - b); };
  const cars = race.left(), last = race.order()[cars.length - 1], leftToGo = last ? TRACK.len - last.s : 0;
  cx.imageSmoothingEnabled = false;
  // people: on their feet when somebody comes past
  for (const f of CROWD) { let near = race.cheer > .5; if (!near) for (const c of cars) if (Math.abs(c.x - f.x) < 62 && Math.abs(c.y - f.y) < 62) { near = true; break; } f.up += ((near && race.t > 0 ? 1 : 0) - f.up) * .12; const hop = f.up > .3 && !still ? Math.abs(Math.sin(now * 9 + f.ph)) * 3 * f.up : 0; pic(FOLK[f.v * 4 + f.back * 2 + (f.up > .5 ? 1 : 0)], f.x - 6, f.y - 17 - hop); }
  race.bench.filter(c => c.satAt < now).forEach((c, i) => { const im = FACE[c.name], b = Math.abs(Math.sin(Math.min(1, (now - c.satAt) * 4) * Math.PI)) * 8; pic(im, BENCH[0] - 6 + i * 13.5, BENCH[1] - 24 - b); });
  { const im = DOG[dog.run ? 1 + (now * 9 & 1) : 0]; cx.save(); cx.translate(Math.round(X(dog.x)), Math.round(Y(dog.y - 15))); cx.scale(dog.face, 1); cx.drawImage(im, -10 * S, 0, 20 * S, 16 * S); cx.restore(); }
  for (const p of fx) if (p.z < 1 && p.kind !== 'conf') pf(p);
  function pf(p) { const u = p.life / p.max, r = p.kind === 'conf' || p.kind === 'spark' || p.kind === 'straw' ? p.size : p.size * (.5 + u * .7); cx.globalAlpha = p.kind === 'dust' || p.kind === 'smoke' ? .35 + u * .5 : 1; box(p.x - r, p.y - p.z - r * .6, r * 2, r * 1.2, p.col); box(p.x - r * .6, p.y - p.z - r, r * 1.2, r * 2, p.col); cx.globalAlpha = 1; }
  // cars
  const danger = live && leftToGo < 900 && race.go && !race.over && cars.length > 1;
  const show = cars.slice().sort((a, b) => a.y - b.y);
  for (const c of show) { cx.fillStyle = '#2b173545'; cx.beginPath(); cx.ellipse(X(c.dx + 2), Y(c.dy + 5), 15 * S, 9 * S, c.da, 0, 7); cx.fill(); }
  if (live && !race.me.out) { const c = race.me; cx.strokeStyle = '#fff8ea'; cx.lineWidth = 2 * S; cx.globalAlpha = .75; cx.beginPath(); cx.ellipse(X(c.dx), Y(c.dy + 1), 19 * S, 17 * S, 0, 0, 7); cx.stroke(); cx.globalAlpha = 1; }
  cx.imageSmoothingEnabled = true;
  for (const c of show) {
    const hop = c.bump > 0 ? Math.sin((1 - c.bump / .3) * Math.PI) * 3 : 0, jig = c.verge && !still ? Math.sin(now * 60 + c.x) * .7 : 0, C = Math.cos(c.da), N = Math.sin(c.da);
    if (c.burn > 0) for (const w of [-3.5, 3.5]) { const l = 6 + (now * 40 + w & 3) * 2; for (const [r, col] of [[l, '#ff8a3c'], [l * .6, '#ffd02e'], [l * .3, '#fff8ea']]) box(c.dx - C * (14 + r * .7) - N * w - 2.4, c.dy - N * (14 + r * .7) + C * w - 2.4, 4.8, 4.8, col); }
    cx.drawImage(carSprite(c.name, c.da), X(c.dx - MID), Y(c.dy - MID - hop + jig), CS * S, CS * S);
  }
  for (const p of fx) if (p.z >= 1 || p.kind === 'conf') pf(p);
  // tags: your boosts, and who is about to go
  if (live) for (const c of show) {
    const top = c.dy - 26, me = c === race.me;
    if (c === last && danger) { const on = still || now * 5 % 2 < 1.4, w = 21; box(c.dx - w / 2 - 1, top - (me ? 11 : 3), w + 2, 11, INK); box(c.dx - w / 2, top - (me ? 10 : 2), w, 9, on ? '#ff4d4d' : '#a8323c'); type('LAST', c.dx - 7.5, top - (me ? 8 : 0), '#fff8ea'); }
    if (me) for (let i = 0; i < CAR.tanks; i++) { const x = c.dx - 12 + i * 8.5, v = clamp(c.tank - i, 0, 1); box(x - 1, top + 1, 9, 7, INK); box(x, top + 2, 7, 5, '#5a4a72'); if (v) box(x, top + 2, 7 * v, 5, v === 1 ? '#ffd02e' : '#b98a3a'); if (v === 1) box(x, top + 2, 7, 1.4, '#fff1a8'); }
  }
  for (const w of words) { const wd = w.text.length * 4 + 5, y = w.c.dy - 38 - Math.min(1, (.9 - w.life) * 5) * 4; box(w.c.dx - wd / 2 - 1, y - 1, wd + 1, 11, INK); box(w.c.dx - wd / 2, y, wd - 1, 9, w.col); type(w.text, w.c.dx - wd / 2 + 2, y + 2, '#2b1735'); }
  function type(str, px, py, col) { cx.fillStyle = col; const u = S; for (const ch of str) { const g = FONT[ch]; if (g) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (+g[r] & (4 >> b)) cx.fillRect(Math.round(X(px) + b * u), Math.round(Y(py) + r * u), Math.ceil(u), Math.ceil(u)); px += 4; } }
}
