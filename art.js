// Pixel art, all drawn in code, in the same hand as Pocket Fives. World units are art pixels.
const INK = '#22142b';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
const seeded = s => () => ((s = s * 16807 % 2147483647) / 2147483647);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', ' ': '00000', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74616', 6: '74757', 7: '71122', 8: '75757', 9: '75717' };
function tiny(x, str, px, py, col) {
  x.fillStyle = col;
  for (const ch of str) { [...FONT[ch]].forEach((d, r) => { for (let b = 0; b < 3; b++) if (d & (4 >> b)) x.fillRect(px + b, py + r, 1, 1); }); px += 4; }
}

const SHIRTS = ['#ff4d4d', '#fff4e0', '#2f6fe0', '#ffd02e', '#36c9d6', '#ff8a3c', '#8a3fc4', '#7fd069'];
const SKIN = ['#ffd3ac', '#e8ab7a', '#b9764a', '#7c4a2e', '#f3c091'], HAIR = ['#2a1c1a', '#6b3a1e', '#e0a93a', '#b5472a', '#d9d3cc'];
const SIGNS = [['HOT PIES', '#ff4d4d', '#fff8ea'], ['TURNIPS', '#fff8ea', '#2b1735'], ['TEA TENT', '#2f6fe0', '#fff8ea'], ['MIND THE DOG', '#ffd02e', '#2b1735'], ['OIL 2P', '#432650', '#fff8ea'], ['FRESH EGGS', '#fff8ea', '#ff4d4d']];

/* ---- paint blocks, get the plum outline free ---- */
function pix(w, h, draw, ink = INK) { // paint blocks, get the outline free
  const g = new Array(w * h).fill(null), at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && g[j * w + i];
  draw((x, y, ww, hh, col) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) g[j * w + i] = typeof col === 'function' ? col(i, j) : col; });
  const c = mk(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = g[j * w + i] || ((at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) ? ink : null); if (v) { x.fillStyle = v; x.fillRect(i, j, 1, 1); } }
  return c;
}
const disc = (x, a, b, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / (ry + .5)) ** 2)); x.fillRect(Math.round(a) - w, Math.round(b) + j, w * 2 + 1, 1); } };
let shadowOn = true;
const shadow = (x, a, b, rx, ry) => { if (!shadowOn) return; x.fillStyle = '#2b173538'; disc(x, a, b, rx, ry); };

/* ---- the car: seen flat from above, repainted for each heading so its outline stays clean ---- */
// u runs from tail to nose, v from left to right. The first part that covers a pixel wins.
const hull = u => u > 9 ? 5 - (u - 9) * .3 - Math.max(0, u - 13) * .8 : u < -7 ? 6 - (-7 - u) * .36 - Math.max(0, -13 - u) * .8 : 6 - Math.max(0, u - 2) * .14;
const tyre = (u, v, s) => { for (const [a, t] of [[9.5, s * .38], [-9.5, 0]]) for (const m of [-1, 1]) { const e = u - a, f = v - m * 8.6, p = e * Math.cos(t) + f * Math.sin(t), q = f * Math.cos(t) - e * Math.sin(t); if (Math.abs(p) < 4.6 && Math.abs(q) < 2.6) return q < 0 ? '#5d5470' : '#3d3650'; } };
function carAt(u, v, s) {
  const w = Math.abs(v), head = hyp(u + 3.5, v);
  if (head < 4.3) return u > -2 && u < .2 ? '#33303d' : '#fff8ea';                      // a big round helmet, goggles down
  if (hyp((u + 2.6) / 1.25, v) < 5) return '#5a1626';                                     // the seat
  if (u > 13.2 && w < 3) return u < 15.6 ? '#ffd02e' : null;                              // brass radiator
  if (u > -16 && u < 14 && w < hull(u)) return u > 3 && w < 1.5 || u < -8.4 && w < 1.5 ? '#fff8ea' : 'body';
  return tyre(u, v, s) || (w < 8 && Math.abs(Math.abs(u) - 9.5) < 1.2 ? '#8b8496' : null);
}
const CARS = new Map(), TURNS = 48, CW = 47, MID = 23;
function carSprite(a, steer) {
  const k = ((Math.round(a / TAU * TURNS) % TURNS) + TURNS) % TURNS, s = Math.round(steer * 2) / 2, key = k * 5 + s * 2 + 2;
  let c = CARS.get(key); if (c) return c;
  const q = k / TURNS * TAU, C = Math.cos(q), N = Math.sin(q), at = (i, j) => { // nine looks at every pixel, and the majority wins
    const votes = {}; let top = null, m = 0;
    for (const e of [-.33, 0, .33]) for (const f of [-.33, 0, .33]) { const x = i - MID + e, y = j - MID + f, p = carAt(x * C + y * N, y * C - x * N, s) || 'none', n = votes[p] = (votes[p] || 0) + (e || f ? 1 : 1.5); if (n > m) { m = n; top = p; } }
    return top === 'none' ? null : top;
  };
  const g = []; for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) g.push(at(i, j));
  const body = (i, j) => { const p = g[j * CW + i]; return p && p !== '#5d5470' && p !== '#3d3650' && p !== '#8b8496'; };
  c = pix(CW, CW, put => { for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) { const p = g[j * CW + i]; if (p) put(i, j, 1, 1, p !== 'body' ? p : !body(i, j + 1) || !body(i + 1, j) ? '#b8283a' : !body(i, j - 1) || !body(i - 1, j) ? '#ff8a7a' : '#ff4d4d'); } }); // the sun is always top left
  CARS.set(key, c); return c;
}
const CARSHADE = new Map();
function drawCar(x, c, time) {
  const im = carSprite(c.a, c.steer); let sh = CARSHADE.get(im);
  if (!sh) { sh = mk(CW, CW); const g = sh.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2b1735'; g.fillRect(0, 0, CW, CW); CARSHADE.set(im, sh); }
  x.globalAlpha = .3; x.drawImage(sh, -MID + 2, -MID + 3); x.globalAlpha = 1;
  // it rattles: a lot at a crawl, less at speed, plenty on grass
  const b = !still && Math.sin(time * (c.off ? 60 : 38)) > (c.off ? .2 : c.speed > 150 ? .95 : .6) ? 1 : 0; x.drawImage(im, -MID, -MID - b);
  // a scarf, blown back from the driver's neck
  const f = Math.min(1, c.speed / 130), C = Math.cos(c.a), N = Math.sin(c.a);
  for (const pass of [0, 1]) for (let i = 0; i < 4; i++) { const w = still ? 0 : Math.sin(time * 19 - i * 1.2) * f * i * .7, l = -8.5 - i * (1 + f), a = Math.round(C * l - N * w) - 1, d = Math.round(N * l + C * w) - 1 - b; x.fillStyle = pass ? i === 3 ? '#fff8ea' : '#36c9d6' : INK; if (pass) x.fillRect(a, d, 2, 2); else x.fillRect(a - 1, d - 1, 4, 4); }
}

/* ---- people, front and back, sitting still or up on their feet ---- */
const FOLK = [];
for (let n = 0; n < 16; n++) for (const back of [0, 1]) for (const up of [0, 1]) {
  const r = seeded(n * 91 + 5), shirt = SHIRTS[(n * 3) % 8], skin = SKIN[r() * 5 | 0], hair = HAIR[r() * 5 | 0], hat = n % 4, legs = ['#3b4a8a', '#5a3a2e', '#33303d'][n % 3];
  FOLK.push(pix(12, 18, put => {
    put(4, 13, 2, 3, legs); put(7, 13, 2, 3, legs); put(3, 8, 7, 5, shirt); put(8, 8, 2, 5, shade(shirt, .82));
    if (up) { put(1, 3, 2, 6, skin); put(10, 3, 2, 6, skin); } else { put(2, 9, 1, 3, skin); put(10, 9, 1, 3, skin); }
    put(3, 2, 7, 6, back ? hair : skin); if (!back) { put(5, 5, 1, 2, INK); put(8, 5, 1, 2, INK); } else put(4, 7, 5, 1, skin);
    put(3, 1, 7, 2, hair); put(3, 2, 1, 3, hair); put(9, 2, 1, 3, hair); put(4, 1, 3, 1, shade(hair, 1.3));
    if (hat === 1) { put(3, 1, 7, 2, '#a88058'); put(3, 3, 7, 1, '#6b4a3a'); }
    if (hat === 2) { put(2, 3, 9, 1, '#f3d9a6'); put(4, 1, 5, 2, '#ffe9bd'); put(4, 2, 5, 1, '#ff4d4d'); }
    if (hat === 3 && n > 7) { put(3, 1, 7, back ? 6 : 3, '#ff7ac0'); put(3, 3, 1, 4, '#ff7ac0'); put(9, 3, 1, 4, '#ff7ac0'); }
  }));
}
const DOG = ['sit', 'run0', 'run1'].map(p => pix(20, 16, put => {
  const a = '#fff4e0', b = '#8a5a34';
  if (p === 'sit') { put(6, 7, 6, 7, a); put(5, 10, 4, 4, b); put(11, 11, 2, 3, a); put(3, 12, 3, 1, b); put(9, 2, 6, 6, a); put(14, 5, 3, 2, a); put(16, 5, 1, 1, INK); put(9, 2, 3, 5, b); put(13, 4, 1, 1, INK); put(9, 8, 4, 1, '#ff4d4d'); }
  else { const f = p === 'run0'; put(4, 6, 9, 4, a); put(5, 6, 4, 3, b); put(1, f ? 4 : 6, 3, 2, b); put(12, 2, 5, 6, a); put(16, 5, 3, 2, a); put(18, 5, 1, 1, INK); put(11, 2, 3, 4, b); put(15, 4, 1, 1, INK); put(11, 7, 2, 2, '#ff4d4d'); if (f) { put(3, 10, 2, 3, a); put(13, 10, 3, 2, a); } else { put(6, 10, 2, 4, a); put(10, 10, 2, 4, a); } }
}));

/* ---- what stands where ---- */
const MILL = { x: 1262, y: 330 }, PROPS = [], CROWD = [], STAND = { x0: 676, x1: 1292, rows: 3 };
const beside = (p, off, s) => [p.x - Math.sin(p.a) * off * s, p.y + Math.cos(p.a) * off * s];
{
  const rnd = seeded(77), add = (k, x, y, o) => PROPS.push({ k, x: Math.round(x), y: Math.round(y), n: PROPS.length, ...o });
  const folk = (x, y, back) => CROWD.push({ x: Math.round(x), y: Math.round(y), v: rnd() * 16 | 0, ph: rnd() * 6.28, back: back ? 1 : 0 });
  add('mill', MILL.x, MILL.y); add('pond', 1230, 520); add('barn', 560, 396); add('tractor', 706, 424); add('field', 374, 286, { w: 396, h: 62 });
  add('tent', 1400, 962, { c: '#ff4d4d' }); add('tent', 1500, 956, { c: '#2f6fe0' });
  for (const [x, y] of [[1182, 172], [1206, 184], [1330, 150], [1282, 610], [880, 600], [902, 612], [500, 990]]) add('sheep', x, y);
  // tidy rows on wooden benches either side of the start
  for (let r = 0; r < STAND.rows; r++) for (let x = STAND.x0 + 10 + r % 2 * 5; x < STAND.x1 - 6; x += 11) { if (rnd() < .82) folk(x, 994 - (STAND.rows - 1 - r) * 12); if (rnd() < .82) folk(x, 1186 + r * 12, true); }
  // each tight corner gets a wall of bales on the outside and a knot of people at each end of it
  const tight = i => Math.abs(PATH[i].bend) > 1 / 170, N = PATH.length;
  for (let i = 0; i < N; i++) if (tight(i) && !tight((i - 1 + N) % N)) {
    let n = 0; while (tight((i + n) % N)) n++; if (n < 8) continue; const s = -Math.sign(PATH[(i + (n >> 1)) % N].bend); let last = null;
    for (let k = -2; k < n + 2; k++) {
      const p = PATH[(i + k + N) % N], [x, y] = beside(p, 87, s); if (away(x, y) < 85 || (last && hyp(x - last[0], y - last[1]) < 21)) continue;
      if (Math.abs(k - n / 2) < n * .36) { add('bale', x, y); last = [x, y]; }
    }
    for (const k of [-6, n + 5]) { const p = PATH[(i + k + N) % N], [x, y] = beside(p, 98, s); if (away(x, y) < 96 || y > 1140 || y > 930 && x > 620 && x < 1660) continue; for (const [a, b] of [[-9, 0], [3, -5], [12, 3]].slice(0, 2 + (k > 0))) if (away(x + a, y + b) > 88) folk(x + a, y + b, away(x, y - 10) < away(x, y + 10)); }
  }
  const room = { mill: 54, barn: 60, pond: 60, tent: 44, tractor: 34, tree: 21, bush: 16, bale: 26, sheep: 18 };
  const clear = (x, y, r) => away(x, y) > 101 + r * .4 && !(x > 640 && x < 1660 && y > 900) && CROWD.every(q => hyp(q.x - x, q.y - y) > 26) && PROPS.every(q => q.k === 'field' ? x < q.x - 18 || x > q.x + q.w + 18 || y < q.y - 14 || y > q.y + q.h + 40 : hyp(q.x - x, q.y - y) > room[q.k]);
  // trees grow in groves, with a bush or two at their feet
  for (let t = 0, n = 0; t < 900 && n < 46; t++) {
    const gx = 20 + rnd() * (TRACK.w - 40), gy = 44 + rnd() * (TRACK.h - 60), kind = rnd() < .22 ? 1 : 0; if (!clear(gx, gy, 20)) continue; n++;
    for (let k = 0, m = 2 + rnd() * 3 | 0; k < m; k++) { const x = gx + (k ? rnd() * 64 - 32 : 0), y = gy + (k ? rnd() * 36 - 18 : 0); if (y > 34 && clear(x, y, 20)) add(k === m - 1 ? 'bush' : 'tree', x, y, { v: kind * 3 + rnd() * 3 | 0 }); }
  }
  for (let x = 20; x < TRACK.w; x += 34 + rnd() * 26) if (x < 620 || x > 1340) add('tree', x, 1286 + rnd() * 10, { v: rnd() * 3.6 | 0 }); else add('bush', x, 1262 + rnd() * 26, { v: rnd() * 3.6 | 0 });
  PROPS.sort((a, b) => a.y - b.y); CROWD.sort((a, b) => a.y - b.y);
}

/* ---- props ---- */
const LEAF = [['#2f7f45', '#48a04f', '#79c95c'], ['#c0602c', '#ec8f38', '#ffc255']];
const blob = (put, lobes, tones, dy = 0) => { // round lumps, lit from the top left in three flat tones
  for (let j = 0; j < 50; j++) for (let i = 0; i < 50; i++) { let z = -1, l = 0; for (const [a, b, r] of lobes) { const dx = i - a, dy = j - b, q = r * r - dx * dx - dy * dy; if (q > 0) { const h = Math.sqrt(q); if (h > z) { z = h; l = (-dx * .55 - dy * .75 + h * .45) / r; } } } if (z > 0) put(i, j + dy, 1, 1, tones[l > .74 ? 2 : l > -.02 ? 1 : 0]); }
};
const TREES = [0, 1, 2, 3, 4, 5].map(v => pix(50, 58, put => { const s = [[25, 16, 13], [14, 25, 11], [35, 26, 12], [25, 30, 12]].map(([a, b, r], i) => [a + (v * 7 + i * 5) % 3 - 1, b + (v * 5 + i * 3) % 3 - 1, r - v % 3 * .8]); put(23, 36, 5, 15, '#7a5038'); put(26, 36, 2, 15, '#5a3828'); put(21, 49, 9, 2, '#5a3828'); blob(put, s, LEAF[v > 2 ? 1 : 0]); if (v === 1) for (const [a, b] of [[15, 22], [24, 12], [33, 22], [22, 30], [37, 29], [29, 35]]) { put(a, b, 3, 3, '#ff4d4d'); put(a, b, 1, 1, '#ffb0a0'); } }));
const BUSH = [0, 1].map(v => pix(50, 50, put => { blob(put, [[17, 32, 8], [27, 28, 9], [36, 33, 7]], LEAF[v]); if (!v) for (const [a, b] of [[16, 29], [26, 24], [34, 31], [25, 33]]) put(a, b, 2, 2, '#fff8ea'); }));
const BALE = pix(24, 20, put => { put(1, 2, 22, 9, '#ffdc84'); put(1, 11, 22, 7, '#dda548'); put(1, 2, 22, 1, '#fff0b8'); for (const a of [6, 16]) { put(a, 2, 2, 9, '#e8604c'); put(a, 11, 2, 7, '#b8403a'); } for (const [a, b] of [[3, 5], [10, 7], [12, 4], [19, 6]]) put(a, b, 3, 1, '#f0c260'); for (const [a, b] of [[3, 14], [10, 13], [20, 15]]) put(a, b, 2, 1, '#b98234'); });
const PROP = {
  tree(x, p) { shadow(x, p.x + 5, p.y, 15, 5); x.drawImage(TREES[p.v], p.x - 25, p.y - 50); },
  bush(x, p) { shadow(x, p.x + 3, p.y, 15, 4); x.drawImage(BUSH[p.v > 2 ? 1 : 0], p.x - 26, p.y - 38); },
  bale(x, p) { shadow(x, p.x + 3, p.y + 8, 13, 4); x.drawImage(BALE, p.x - 12, p.y - 9); },
  sheep(x, p) { shadow(x, p.x + 0, p.y + 3, 7, 3); x.drawImage(pix(20, 16, put => { put(4, 11, 2, 3, INK); put(11, 11, 2, 3, INK); put(3, 3, 11, 9, '#fff8ea'); put(2, 5, 13, 5, '#fff8ea'); put(3, 10, 11, 2, '#d9cfe0'); put(13, 4, 5, 5, '#4a3a55'); put(16, 5, 1, 1, '#fff'); put(5, 4, 2, 1, '#d9cfe0'); put(9, 6, 2, 1, '#d9cfe0'); }), p.x - 9, p.y - 10); },
  tent(x, p) { shadow(x, p.x + 3, p.y + 11, 29, 6); x.drawImage(pix(60, 50, put => { for (let j = 0; j < 22; j++) { const w = 6 + j * 1.05 | 0; put(30 - w, 8 + j, w * 2, 1, i => (i - 30 + 60) / 6 % 2 < 1 ? p.c : '#fff8ea'); } put(5, 30, 50, 15, i => i / 6 % 2 < 1 ? shade(p.c, .82) : '#e2d6cc'); put(23, 33, 14, 12, '#432650'); put(29, 1, 1, 8, '#6b4a3a'); put(30, 1, 7, 4, '#ffd02e'); for (let i = 0; i < 9; i++) put(5 + i * 6, 30, 4, 2, '#fff8ea'); }), p.x - 30, p.y - 30); },
  barn(x, p) { shadow(x, p.x + 8, p.y + 27, 48, 8); x.drawImage(pix(100, 72, put => { put(4, 4, 92, 20, '#a8323c'); put(4, 24, 92, 12, '#8f2836'); for (let i = 0; i < 12; i++) put(8 + i * 8, 4, 1, 32, '#7a1f2b'); put(4, 4, 92, 2, '#ff7065'); put(8, 36, 84, 30, '#e8604c'); for (let i = 0; i < 14; i++) put(11 + i * 6, 36, 1, 30, '#c94a3c'); put(38, 42, 24, 24, '#fff8ea'); put(40, 44, 20, 22, '#8f2836'); for (let i = 0; i < 20; i++) { put(40 + i, 44 + i, 2, 2, '#fff8ea'); put(58 - i, 44 + i, 2, 2, '#fff8ea'); } put(16, 44, 12, 10, '#fff8ea'); put(18, 46, 8, 6, '#6fb8d8'); put(72, 44, 12, 10, '#fff8ea'); put(74, 46, 8, 6, '#6fb8d8'); }), p.x - 50, p.y - 38); },
  tractor(x, p) { shadow(x, p.x + 3, p.y + 9, 21, 4); x.drawImage(pix(46, 34, put => { put(6, 14, 14, 14, '#33303d'); put(9, 17, 8, 8, '#ffd02e'); put(32, 20, 9, 9, '#33303d'); put(35, 23, 3, 3, '#ffd02e'); put(18, 12, 22, 9, '#3f8f40'); put(18, 12, 22, 2, '#7fd069'); put(10, 4, 14, 2, '#3f8f40'); put(11, 6, 2, 8, '#3f8f40'); put(21, 6, 2, 8, '#3f8f40'); put(34, 5, 2, 8, '#6b4a3a'); }), p.x - 23, p.y - 20); },
  pond(x, p) { for (let j = -26; j <= 26; j++) { const w = Math.sqrt(1 - (j / 26.5) ** 2) * (44 + Math.sin(j * .4) * 3) | 0; x.fillStyle = INK; x.fillRect(p.x - w - 2, p.y + j, w * 2 + 4, 1); x.fillStyle = j < -20 ? '#3a8fc0' : '#59b7dc'; x.fillRect(p.x - w, p.y + j, w * 2, 1); } x.fillStyle = '#a8e4f2'; for (const [a, b, w] of [[-24, -8, 14], [6, 4, 18], [-14, 13, 10], [14, -14, 9]]) x.fillRect(p.x + a, p.y + b, w, 1); for (const [a, b] of [[-8, -4], [12, 10]]) x.drawImage(pix(12, 10, put => { put(2, 4, 7, 4, '#fff8ea'); put(6, 1, 4, 4, '#fff8ea'); put(10, 3, 2, 1, '#ff8a3c'); put(8, 2, 1, 1, INK); }), p.x + a, p.y + b); },
  field(x, p) { x.fillStyle = '#8a6a48'; x.fillRect(p.x, p.y, p.w, p.h); for (let j = 4; j < p.h - 4; j += 10) { x.fillStyle = '#6b4a3a'; x.fillRect(p.x, p.y + j + 5, p.w, 2); for (let i = 4; i < p.w - 6; i += 9) { x.fillStyle = '#7fd069'; x.fillRect(p.x + i, p.y + j, 5, 3); x.fillStyle = '#3a8a45'; x.fillRect(p.x + i + 1, p.y + j + 3, 3, 1); if ((i * 7 + j) % 5 === 0) { x.fillStyle = '#ff8a3c'; x.fillRect(p.x + i + 1, p.y + j + 3, 3, 2); } } } },
  mill(x, p) { shadow(x, p.x + 12, p.y + 19, 28, 6); x.drawImage(pix(48, 70, put => { for (let j = 0; j < 46; j++) { const w = 11 + j * .17 | 0; put(24 - w, 20 + j, w * 2, 1, i => i > 24 + w * .3 ? '#d9cfc0' : '#fff8ea'); } for (let j = 0; j < 14; j++) { const w = 3 + j * .75 | 0; put(24 - w, 7 + j, w * 2, 1, '#e8604c'); } put(19, 52, 9, 14, '#6b4a3a'); put(20, 32, 7, 7, '#6fb8d8'); }), p.x - 24, p.y - 50); },
};

/* ---- the ground, painted once ---- */
function buildGround(bare) { // bare leaves out everything that stands up, for the angled camera
  const W = TRACK.w, H = TRACK.h, c = mk(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), px = new Uint32Array(im.data.buffer), rnd = seeded(4242);
  const col = h => (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  const [dirt, rut, crown, rim, lip, verge, verge2, turf, turf2, ink, dark] = ['#dfab6c', '#cf985b', '#e8b97c', '#96603a', '#5aa84c', '#7ccb66', '#73c25f', '#4fae4a', '#5abb50', INK, '#3c8c42'].map(col);
  // hand-cut edges: the grass bites into the dirt in small steps
  const bite = Array.from({ length: 4096 }, () => [0, 0, 1, 1, 2, -1][rnd() * 6 | 0]), D = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
    const d = D[y * W + i] = away(i, y), k = WHERE[(y >> 1) * FW + (i >> 1)], side = k < 0 ? 0 : (i - PATH[k].x) * Math.sin(PATH[k].a) - (y - PATH[k].y) * Math.cos(PATH[k].a) > 0 ? 1 : 0;
    const e = k < 0 ? 0 : bite[(k + side * 2048) % 4096], r = k < 0 ? 0 : bite[((k >> 2) + 900) % 4096], band = (i / 56 | 0) % 2;
    px[y * W + i] = d < 40 + e ? (Math.abs(d - 13) < 2 + (r > 0) ? rut : d < 5 ? crown : dirt) : d < 42 + e ? rim : d < 44 + e ? lip : d < 73 ? (band ? verge : verge2) : band ? turf : turf2;
  }
  // the fence: flat on top, a front face where it turns towards you, outlined all round
  const F = new Uint8Array(W * H), rail = i => { const k = WHERE[(i / W >> 1) * FW + (i % W >> 1)], p = PATH[k], n = k / 4 | 0; let hot = 0; for (const o of [-6, 0, 6]) hot = hot || Math.abs(PATH[(k + o + PATH.length) % PATH.length].bend) > 1 / 260; return hot ? n % 2 ? 1 : 2 : k % 9 === 0 ? 3 : 2; };
  if (!bare) for (let i = W * 6; i < W * (H - 6); i++) if (D[i] >= 73 && D[i] < 77) F[i] = rail(i);
  if (bare) for (let i = 0; i < W * H; i++) if (D[i] >= 73 && D[i] < 80) px[i] = dark;
  const tops = ['', '#ff4d4d', '#fff8ea', '#c9b8d4'].map(h => h && col(h)), face = ['', '#b8283a', '#cdbfd6', '#9a86aa'].map(h => h && col(h)), T = 4;
  for (let i = W * 6; i < W * (H - 6); i++) { if (F[i]) { px[i] = tops[F[i]]; continue; } let up = 0; for (let k = 1; k <= T && !up; k++) up = F[i - W * k]; if (up) { px[i] = face[up]; continue; } if (F[i - 1] || F[i + 1] || F[i + W] || F[i - W * (T + 1)] || F[i - W * 2 - 1] || F[i - W * 2 + 1] || F[i - W * T - 1] || F[i - W * T + 1]) px[i] = ink; else if (F[i - W * (T + 2)] || F[i - W * (T + 3)] || F[i - W * (T + 2) - 2]) px[i] = dark; }
  x.putImageData(im, 0, 0);
  const R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a | 0, b | 0, w, h); };
  // pebbles, tufts and patches of flowers, kept sparse so the cars read first
  for (let k = 0; k < 5200; k++) {
    const a = rnd() * W | 0, b = rnd() * H | 0, d = D[b * W + a], q = rnd();
    if (d < 36) { if (q < .5) R(a, b, 3, 1, d < 18 ? '#c48c50' : '#d39d60'); else if (q < .56) { R(a, b, 3, 2, '#b98a5c'); R(a, b, 2, 1, '#f5d8a8'); } }
    else if (d > 48 && d < 69) { if (q < .5) { R(a, b, 1, 2, '#5aa84c'); R(a + 2, b, 1, 2, '#5aa84c'); R(a + 1, b + 1, 1, 1, '#5aa84c'); } }
    else if (d > 84 && q < .6) { R(a, b, 1, 2, '#3f9640'); R(a + 2, b, 1, 2, '#3f9640'); R(a + 1, b + 1, 1, 1, '#3f9640'); }
  }
  for (let k = 0; k < 130; k++) { const a = rnd() * W | 0, b = rnd() * H | 0, h = ['#fff8ea', '#ffd02e', '#ff9ad0'][k % 3]; if (away(a, b) < 92) continue; for (let n = 0; n < 5; n++) { const u = a + rnd() * 22 | 0, v = b + rnd() * 14 | 0; if (away(u, v) < 86) continue; R(u, v + 2, 1, 2, '#2f7f45'); R(u - 1, v, 3, 1, h); R(u, v - 1, 1, 3, h); R(u, v, 1, 1, h === '#ffd02e' ? '#ff8a3c' : '#ffd02e'); } }
  const p = PATH[START], lx = Math.round(p.x) + 14, ly = Math.round(p.y) - 41; for (let j = 0; j < 14; j++) for (let i = 0; i < 2; i++) R(lx + i * 6, ly + j * 6, 6, 6, (i + j) % 2 ? INK : '#fff8ea');
  if (bare) { for (const q of PROPS) if (q.k === 'pond' || q.k === 'field') PROP[q.k](x, q); return c; }
  // benches, and the boards along the front
  const s = STAND, w = s.x1 - s.x0;
  const bench = (y, front) => { R(s.x0 + 3, y - 2, w + 4, s.rows * 12 + 1, '#2b173538'); R(s.x0 - 1, y - 7, w + 2, s.rows * 12 + 3, INK); for (let r = 0; r < s.rows; r++) { R(s.x0, y - 6 + r * 12, w, 8, '#a87848'); R(s.x0, y - 6 + r * 12, w, 1, '#c9995f'); R(s.x0, y + 2 + r * 12, w, 4, '#6b4a3a'); } for (let a = s.x0 + 50; a < s.x1; a += 56) R(a, y - 6, 1, s.rows * 12, '#5a3828'); };
  bench(966); bench(1182);
  let a0 = s.x0; SIGNS.forEach(([t, bg, fg], i) => { const e = Math.round(s.x0 + w * (i + 1) / SIGNS.length), m = e - a0; R(a0 - 1, 998, m + 2, 14, INK); R(a0, 999, m, 12, bg); R(a0, 1009, m, 2, shade(bg, .8)); tiny(x, t, a0 + (m - t.length * 4 >> 1), 1001, fg); a0 = e; });
  for (const q of PROPS) PROP[q.k](x, q);
  // bunting over the benches
  for (const y of [950]) { for (let a = s.x0; a <= s.x1; a += w / 7) R(a - 1, y - 4, 3, 24, INK); for (let a = 0; a < w; a++) { const q = a % (w / 7) / (w / 7), v = Math.round(y - 3 + Math.sin(q * Math.PI) * 6); R(s.x0 + a, v, 1, 1, INK); if (a % 9 === 4) { const h = ['#ff4d4d', '#ffd02e', '#fff8ea', '#36c9d6'][(a / 9 | 0) % 4]; R(s.x0 + a - 3, v + 1, 7, 2, INK); R(s.x0 + a - 2, v + 3, 5, 3, INK); R(s.x0 + a - 1, v + 6, 3, 1, INK); R(s.x0 + a - 2, v + 1, 5, 2, h); R(s.x0 + a - 1, v + 3, 3, 2, h); R(s.x0 + a, v + 5, 1, 1, h); } } }
  return c;
}
const SKID = '#a8703f', FX = { dust: ['#f2d3a0', '#e4bd86', '#c9955c'], grass: ['#a4e08a', '#3f9640', '#7a5a3a'], gold: ['#ffd02e', '#fff8ea', '#ffe88a'], fire: ['#ffd02e', '#ff4d4d', '#fff8ea'], conf: SHIRTS };
const PUFF = {}; // round puffs, one to four pixels across the middle
function puffSprite(col, r) { const k = col + r; if (PUFF[k]) return PUFF[k]; const c = mk(9, 9), x = c.getContext('2d'); x.fillStyle = col; disc(x, 4, 4, r, r); return PUFF[k] = c; }

/* ---- windmill sails, drawn live ---- */
function sails(x, time) {
  const c1 = '#fff8ea', c2 = '#6b4a3a', len = 34, y = 26;
  x.save(); x.translate(MILL.x, MILL.y - y);
  for (let k = 0; k < 4; k++) { const a = Math.round(((still ? .4 : time * .7) + k * Math.PI / 2) / TAU * 48) / 48 * TAU;
    const C = Math.cos(a), N = Math.sin(a); for (const [w, c] of [[1, INK], [0, 1]]) for (let r = 2; r < len; r += .5) for (let v = r > 7 ? -1 : 0; v < (r > 7 ? 6 : 1); v++) { x.fillStyle = c === INK ? INK : v === 0 ? c2 : c1; const q = w && (v < 0 || v > 4 || r > len - 1.5) ? 1 : 0; x.fillRect(Math.round(r * C - v * N) - w * q, Math.round(r * N + v * C) - w * q, 1 + 2 * w * q, 1 + 2 * w * q); }
  }
  x.restore();
}
