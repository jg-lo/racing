// Pixel art, all drawn in code, in the same hand as Pocket Fives.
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
const SIGNS = [['HOT PIES', '#ff4d4d', '#fff8ea'], ['TURNIPS', '#fff8ea', '#2b1735'], ['TEA TENT', '#2f6fe0', '#fff8ea'], ['MIND THE DOG', '#ffd02e', '#2b1735'], ['FRESH EGGS', '#fff8ea', '#c0302f']];

/* ---- paint blocks, get the plum outline free ---- */
function pix(w, h, draw, ink = INK) { // paint blocks, get the outline free
  const g = new Array(w * h).fill(null), at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && g[j * w + i];
  draw((x, y, ww, hh, col) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) g[j * w + i] = typeof col === 'function' ? col(i, j) : col; });
  const c = mk(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = g[j * w + i] || ((at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) ? ink : null); if (v) { x.fillStyle = v; x.fillRect(i, j, 1, 1); } }
  return c;
}
const disc = (x, a, b, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / (ry + .5)) ** 2)); x.fillRect(Math.round(a) - w, Math.round(b) + j, w * 2 + 1, 1); } };
const shadow = (x, a, b, rx, ry) => { x.fillStyle = '#2b173538'; disc(x, a, b, rx, ry); };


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


/* ---- props: each is a picture, where its feet are, and how wide a shadow it throws ---- */
const LEAF = [['#2f7f45', '#48a04f', '#79c95c'], ['#c0602c', '#ec8f38', '#ffc255']];
const blob = (put, lobes, tones, dy = 0) => { // round lumps, lit from the top left in three flat tones
  for (let j = 0; j < 50; j++) for (let i = 0; i < 50; i++) { let z = -1, l = 0; for (const [a, b, r] of lobes) { const dx = i - a, dy = j - b, q = r * r - dx * dx - dy * dy; if (q > 0) { const h = Math.sqrt(q); if (h > z) { z = h; l = (-dx * .55 - dy * .75 + h * .45) / r; } } } if (z > 0) put(i, j + dy, 1, 1, tones[l > .74 ? 2 : l > -.02 ? 1 : 0]); }
};
const TREES = [0, 1, 2, 3, 4, 5].map(v => pix(50, 58, put => { const s = [[25, 16, 13], [14, 25, 11], [35, 26, 12], [25, 30, 12]].map(([a, b, r], i) => [a + (v * 7 + i * 5) % 3 - 1, b + (v * 5 + i * 3) % 3 - 1, r - v % 3 * .8]); put(23, 36, 5, 15, '#7a5038'); put(26, 36, 2, 15, '#5a3828'); put(21, 49, 9, 2, '#5a3828'); blob(put, s, LEAF[v > 2 ? 1 : 0]); if (v === 1) for (const [a, b] of [[15, 22], [24, 12], [33, 22], [22, 30], [37, 29], [29, 35]]) { put(a, b, 3, 3, '#ff4d4d'); put(a, b, 1, 1, '#ffb0a0'); } }));
const BUSH = [0, 1].map(v => pix(50, 50, put => { blob(put, [[17, 32, 8], [27, 28, 9], [36, 33, 7]], LEAF[v]); if (!v) for (const [a, b] of [[16, 29], [26, 24], [34, 31], [25, 33]]) put(a, b, 2, 2, '#fff8ea'); }));
const BALE = pix(24, 20, put => { put(1, 2, 22, 9, '#ffdc84'); put(1, 11, 22, 7, '#dda548'); put(1, 2, 22, 1, '#fff0b8'); for (const a of [6, 16]) { put(a, 2, 2, 9, '#e8604c'); put(a, 11, 2, 7, '#b8403a'); } for (const [a, b] of [[3, 5], [10, 7], [12, 4], [19, 6]]) put(a, b, 3, 1, '#f0c260'); for (const [a, b] of [[3, 14], [10, 13], [20, 15]]) put(a, b, 2, 1, '#b98234'); });
const SHEEP = pix(20, 16, put => { put(4, 11, 2, 3, INK); put(11, 11, 2, 3, INK); put(3, 3, 11, 9, '#fff8ea'); put(2, 5, 13, 5, '#fff8ea'); put(3, 10, 11, 2, '#d9cfe0'); put(13, 4, 5, 5, '#4a3a55'); put(16, 5, 1, 1, '#fff'); put(5, 4, 2, 1, '#d9cfe0'); put(9, 6, 2, 1, '#d9cfe0'); });
const PUMPKIN = [0, 1, 2].map(v => pix(16, 14, put => { put(2, 5, 12, 6, '#ff8a3c'); put(3, 4, 10, 8, '#ff8a3c'); put(3, 10, 10, 2, '#d9632a'); for (const a of [5, 10]) put(a, 5, 1, 6, '#d9632a'); put(3, 5, 2, 2, '#ffc255'); put(7, 1, 2, 3, '#3f8f40'); put(v ? 9 : 4, 2, 3, 2, '#5abb50'); }));
const BARN = pix(100, 72, put => { put(4, 4, 92, 20, '#a8323c'); put(4, 24, 92, 12, '#8f2836'); for (let i = 0; i < 12; i++) put(8 + i * 8, 4, 1, 32, '#7a1f2b'); put(4, 4, 92, 2, '#ff7065'); put(8, 36, 84, 30, '#e8604c'); for (let i = 0; i < 14; i++) put(11 + i * 6, 36, 1, 30, '#c94a3c'); put(38, 42, 24, 24, '#fff8ea'); put(40, 44, 20, 22, '#8f2836'); for (let i = 0; i < 20; i++) { put(40 + i, 44 + i, 2, 2, '#fff8ea'); put(58 - i, 44 + i, 2, 2, '#fff8ea'); } put(16, 44, 12, 10, '#fff8ea'); put(18, 46, 8, 6, '#6fb8d8'); put(72, 44, 12, 10, '#fff8ea'); put(74, 46, 8, 6, '#6fb8d8'); });
const TRACTOR = pix(46, 34, put => { put(6, 14, 14, 14, '#33303d'); put(9, 17, 8, 8, '#ffd02e'); put(32, 20, 9, 9, '#33303d'); put(35, 23, 3, 3, '#ffd02e'); put(18, 12, 22, 9, '#3f8f40'); put(18, 12, 22, 2, '#7fd069'); put(10, 4, 14, 2, '#3f8f40'); put(11, 6, 2, 8, '#3f8f40'); put(21, 6, 2, 8, '#3f8f40'); put(34, 5, 2, 8, '#6b4a3a'); });
const TENTS = ['#ff4d4d', '#2f6fe0', '#ffd02e'].map(c => { const p = { c }; return pix(60, 50, put => { for (let j = 0; j < 22; j++) { const w = 6 + j * 1.05 | 0; put(30 - w, 8 + j, w * 2, 1, i => (i - 30 + 60) / 6 % 2 < 1 ? p.c : '#fff8ea'); } put(5, 30, 50, 15, i => i / 6 % 2 < 1 ? shade(p.c, .82) : '#e2d6cc'); put(23, 33, 14, 12, '#432650'); put(29, 1, 1, 8, '#6b4a3a'); put(30, 1, 7, 4, '#ffd02e'); for (let i = 0; i < 9; i++) put(5 + i * 6, 30, 4, 2, '#fff8ea'); }); });
const boards = SIGNS.map(([t, bg, fg]) => { const w = t.length * 4 + 9, c = mk(w + 2, 25), x = c.getContext('2d'); x.drawImage(pix(w + 2, 25, put => { put(5, 14, 2, 10, '#6b4a3a'); put(w - 6, 14, 2, 10, '#6b4a3a'); put(1, 1, w, 13, bg); put(1, 12, w, 2, shade(bg, .78)); }), 0, 0); tiny(x, t, 6, 4, fg); return c; });
/* ---- drivers ---- */
const HEADS = { // hat, its colour, hair, skin, and the odd extra
  You: ['helmet', '#fff8ea', '#6b3a1e', 0, '#36c9d6'], Bruno: ['bald', '', '#2a1c1a', 4, '#fff8ea'], Mags: ['curls', '', '#d9502a', 0, '#2f9e4f'], Otto: ['cap', '#a88058', '#d9d3cc', 0, '#ff4d4d'],
  Pia: ['bun', '', '#2a1c1a', 2, '#ffd02e'], Sid: ['mohawk', '', '#7fd069', 0, '#33303d'], Gus: ['cap', '#5a7a5a', '#d9d3cc', 4, '#6b4a3a'],
  Lola: ['tails', '', '#ffd86a', 0, '#fff8ea'], Dot: ['bun', '', '#efe9f4', 1, '#ff7ac0'],
};
const FACE = {};
for (const [name, [hat, hc, hair, sk, scarf]] of Object.entries(HEADS)) FACE[name] = pix(20, 20, put => {
  const skin = SKIN[sk]; put(5, 15, 10, 4, scarf); put(4, 17, 12, 2, scarf); put(5, 5, 10, 10, skin); put(4, 7, 12, 6, skin); put(5, 14, 10, 1, shade(skin, .82));
  if (hat !== 'bald' && hat !== 'mohawk') { put(4, 4, 12, 4, hair); put(4, 6, 2, 5, hair); put(14, 6, 2, 5, hair); put(6, 3, 8, 2, hair); }
  if (hat === 'helmet') { put(5, 2, 10, 5, hc); put(4, 4, 12, 4, hc); put(4, 6, 1, 6, hc); put(15, 6, 1, 6, hc); put(6, 2, 4, 1, '#ffffff'); put(4, 7, 12, 1, '#33303d'); }
  if (hat === 'cap') { put(4, 3, 12, 3, hc); put(5, 2, 10, 2, hc); put(3, 6, 14, 1, shade(hc, .7)); put(6, 2, 4, 1, shade(hc, 1.25)); }
  if (hat === 'brim') { put(6, 1, 8, 4, hc); put(6, 4, 8, 1, '#ff4d4d'); put(2, 5, 16, 2, hc); put(2, 6, 16, 1, shade(hc, .75)); }
  if (hat === 'bun') { put(8, 1, 4, 3, hair); put(9, 1, 2, 1, shade(hair, 1.3)); }
  if (hat === 'curls') { put(3, 3, 14, 5, hair); put(2, 6, 4, 8, hair); put(14, 6, 4, 8, hair); put(6, 2, 8, 2, hair); for (const [a, b] of [[5, 3], [9, 2], [13, 4], [3, 8], [16, 9]]) put(a, b, 2, 1, shade(hair, 1.3)); }
  if (hat === 'tails') { put(2, 7, 3, 7, hair); put(15, 7, 3, 7, hair); put(3, 6, 2, 1, '#ff4d4d'); put(15, 6, 2, 1, '#ff4d4d'); }
  if (hat === 'mohawk') { put(8, 1, 4, 5, hair); put(9, 1, 1, 4, shade(hair, 1.25)); }
  put(7, 9, 2, 3, INK); put(12, 9, 2, 3, INK); put(7, 9, 1, 1, '#fff'); put(12, 9, 1, 1, '#fff'); put(9, 13, 3, 1, '#8a3a3a');
  if (name === 'Bruno') { put(6, 12, 9, 2, '#2a1c1a'); put(7, 7, 2, 1, INK); put(12, 7, 2, 1, INK); } if (name === 'Dot') { put(6, 8, 4, 1, '#ff4d4d'); put(11, 8, 4, 1, '#ff4d4d'); put(10, 9, 1, 1, '#ff4d4d'); } if (name === 'Gus') put(6, 12, 8, 3, '#d9d3cc');
});


/* ---- the cars: flat from above, with a big head sitting up in the seat ---- */
// Repainted for every heading, so the outline stays clean. u runs tail to nose, v left to right.
const PAINT = { You: ['#ff4d4d', '#fff8ea'], Bruno: ['#2f6fe0', '#ffd02e'], Mags: ['#3fae4e', '#fff8ea'], Otto: ['#fff4e0', '#2f6fe0'], Pia: ['#8a3fc4', '#ffd02e'], Sid: ['#4a4260', '#7fd069'], Lola: ['#ff8ac8', '#fff8ea'], Gus: ['#36c9d6', '#2b1735'], Dot: ['#ffd02e', '#ff4d4d'] };
const TURNS = 72, CS = 44, MID = 22, SKINS = new Map();
function partAt(u, v) {
  const w = Math.abs(v);
  if ((Math.abs(u - 7.5) < 3.4 || Math.abs(u + 7.5) < 3.8) && w > 6 && w < 9.4) return 'tyre';
  if (u > 11.2 && u < 14 && w < 7.2 || u < -11.4 && u > -14 && w < 6.6) return 'bumper';
  if (u >= -11.4 && u <= 11.2 && w < (u > 6 ? 7.2 - (u - 6) * .28 : u < -8 ? 7.2 - (-8 - u) * .3 : 7.2)) {
    if (u > -7 && u < 1.4 && w < 4.8) return 'seat';
    if (u >= 1.4 && u < 3.2 && w < 5.6) return 'glass';
    return w < 1.7 ? 'stripe' : 'body';
  }
}
function carSprite(name, a) {
  const k = ((Math.round(a / Math.PI / 2 * TURNS) % TURNS) + TURNS) % TURNS, key = name + k; let c = SKINS.get(key); if (c) return c;
  const t = k / TURNS * Math.PI * 2, C = Math.cos(t), N = Math.sin(t), [body, stripe] = PAINT[name], P = { tyre: '#39304d', bumper: '#e9dcf0', seat: '#432650', glass: '#a8e4f2', stripe, body };
  const small = pix(CS, CS, put => { for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) {
    const at = (x, y) => partAt(x * C + y * N, y * C - x * N), x = i - MID + .5, y = j - MID + .5, p = at(x, y);
    if (p) { const lit = p === 'body' && at(x - 1.6, y - 1.6) !== p && at(x - 2.6, y - 2.6) !== 'seat'; put(i, j, 1, 1, lit ? shade(P[p], 1.22) : P[p]); continue; }
    for (const h of [1, 2]) { const q = at(x, y - h); if (q) { put(i, j, 1, 1, shade(P[q], .62)); break; } }
  } });
  const x = small.getContext('2d'), hx = Math.round(MID - 2.6 * C - 7), hy = Math.round(MID - 2.6 * N - 10.5);
  x.drawImage(headSprite(name, N > .55 ? 'd' : N < -.55 ? 'u' : C > 0 ? 'r' : 'l'), hx, hy);
  c = big3(small); SKINS.set(key, c); return c;
}
const big3 = im => { const c = mk(im.width * 3, im.height * 3), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height); return c; }; // blown up once, so odd window sizes stay even
const NODS = {};
function headSprite(name, way) {
  if (NODS[name + way]) return NODS[name + way]; const [hat, hc, hair, sk, scarf] = HEADS[name], skin = SKIN[sk], flip = way === 'l', back = way === 'u', side = way === 'l' || way === 'r';
  const im = pix(14, 15, put => {
    put(4, 11, 6, 2, scarf); put(3, 4, 8, 7, skin); put(3, 10, 8, 1, shade(skin, .84));
    const h = (col, d) => { put(3, 2, 8, 3, col); if (back) put(3, 2, 8, d, col); else if (side) put(3, 2, 3, d, col); else { put(3, 3, 1, 4, col); put(10, 3, 1, 4, col); } put(4, 2, 3, 1, shade(col, 1.25)); };
    if (hat !== 'bald' && hat !== 'mohawk') h(hair, 7);
    if (hat === 'helmet') { h(hc, 8); put(4, 1, 6, 1, hc); put(4, 2, 3, 1, '#fff'); if (!back) put(3, 5, 8, 1, '#4a4260'); }
    if (hat === 'cap') { put(3, 1, 8, 3, hc); put(4, 1, 3, 1, shade(hc, 1.25)); if (!back) put(side ? 8 : 2, 4, side ? 5 : 10, 1, shade(hc, .7)); }
    if (hat === 'bun') { put(5, 0, 4, 3, hair); put(6, 0, 1, 1, shade(hair, 1.3)); }
    if (hat === 'curls') { put(2, 2, 10, 3, hair); put(2, 4, 2, 6, hair); if (!side) put(10, 4, 2, 6, hair); put(5, 1, 4, 1, hair); for (const [a, b] of [[4, 2], [8, 3], [2, 6]]) put(a, b, 1, 1, shade(hair, 1.35)); }
    if (hat === 'tails') { put(1, 5, 2, 5, hair); if (!side) put(11, 5, 2, 5, hair); }
    if (hat === 'mohawk') { if (side) put(3, 1, 8, 2, hair); else put(6, 0, 2, 5, hair); }
    if (!back) { if (side) put(9, 6, 1, 2, INK); else { put(5, 6, 1, 2, INK); put(8, 6, 1, 2, INK); } }
    if (name === 'Bruno' && !back) put(side ? 7 : 5, 9, 4, 1, '#2a1c1a'); if (name === 'Gus' && !back) put(side ? 7 : 4, 9, side ? 4 : 6, 2, '#d9d3cc');
  });
  if (!flip) return NODS[name + way] = im; const c = mk(14, 15), x = c.getContext('2d'); x.translate(14, 0); x.scale(-1, 1); x.drawImage(im, 0, 0); return NODS[name + way] = c;
}
