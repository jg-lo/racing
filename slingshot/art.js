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
const BARN = pix(100, 72, put => { put(4, 4, 92, 20, '#a8323c'); put(4, 24, 92, 12, '#8f2836'); for (let i = 0; i < 12; i++) put(8 + i * 8, 4, 1, 32, '#7a1f2b'); put(4, 4, 92, 2, '#ff7065'); put(8, 36, 84, 30, '#e8604c'); for (let i = 0; i < 14; i++) put(11 + i * 6, 36, 1, 30, '#c94a3c'); put(38, 42, 24, 24, '#fff8ea'); put(40, 44, 20, 22, '#8f2836'); for (let i = 0; i < 20; i++) { put(40 + i, 44 + i, 2, 2, '#fff8ea'); put(58 - i, 44 + i, 2, 2, '#fff8ea'); } put(16, 44, 12, 10, '#fff8ea'); put(18, 46, 8, 6, '#6fb8d8'); put(72, 44, 12, 10, '#fff8ea'); put(74, 46, 8, 6, '#6fb8d8'); });
const TRACTOR = pix(46, 34, put => { put(6, 14, 14, 14, '#33303d'); put(9, 17, 8, 8, '#ffd02e'); put(32, 20, 9, 9, '#33303d'); put(35, 23, 3, 3, '#ffd02e'); put(18, 12, 22, 9, '#3f8f40'); put(18, 12, 22, 2, '#7fd069'); put(10, 4, 14, 2, '#3f8f40'); put(11, 6, 2, 8, '#3f8f40'); put(21, 6, 2, 8, '#3f8f40'); put(34, 5, 2, 8, '#6b4a3a'); });
const MILLBODY = pix(48, 70, put => { for (let j = 0; j < 46; j++) { const w = 11 + j * .17 | 0; put(24 - w, 20 + j, w * 2, 1, i => i > 24 + w * .3 ? '#d9cfc0' : '#fff8ea'); } for (let j = 0; j < 14; j++) { const w = 3 + j * .75 | 0; put(24 - w, 7 + j, w * 2, 1, '#e8604c'); } put(19, 52, 9, 14, '#6b4a3a'); put(20, 32, 7, 7, '#6fb8d8'); });
const TENTS = ['#ff4d4d', '#2f6fe0', '#ffd02e'].map(c => { const p = { c }; return pix(60, 50, put => { for (let j = 0; j < 22; j++) { const w = 6 + j * 1.05 | 0; put(30 - w, 8 + j, w * 2, 1, i => (i - 30 + 60) / 6 % 2 < 1 ? p.c : '#fff8ea'); } put(5, 30, 50, 15, i => i / 6 % 2 < 1 ? shade(p.c, .82) : '#e2d6cc'); put(23, 33, 14, 12, '#432650'); put(29, 1, 1, 8, '#6b4a3a'); put(30, 1, 7, 4, '#ffd02e'); for (let i = 0; i < 9; i++) put(5 + i * 6, 30, 4, 2, '#fff8ea'); }); });
const COTTAGES = [['#fff8ea', '#c0503c', '#2f6fe0'], ['#ffd9a0', '#54506e', '#ff4d4d'], ['#bfe0e6', '#8a4a34', '#ffd02e'], ['#f7b8a8', '#4f7a5a', '#fff8ea']].map(([wall, roof, door], v) => pix(74, 72, put => {
  put(52, 3, 8, 16, '#a8705a'); put(51, 2, 10, 3, '#c98a70');
  for (let j = 0; j < 28; j++) { const w = 22 + j * .5 | 0; put(37 - w, 9 + j, w * 2, 1, j % 5 === 4 ? shade(roof, .78) : j < 2 ? shade(roof, 1.25) : roof); }
  put(6, 37, 62, 31, wall); put(6, 37, 62, 2, shade(wall, .8)); put(6, 64, 62, 4, shade(wall, .84));
  for (const a of [12, 50]) { put(a, 43, 13, 12, '#6b4a3a'); put(a + 1, 44, 11, 10, '#6fb8d8'); put(a + 1, 44, 11, 3, '#a8e4f2'); put(a + 6, 44, 1, 10, '#6b4a3a'); put(a - 1, 55, 15, 3, '#7a5038'); for (let k = 0; k < 4; k++) put(a + k * 4, 53, 2, 2, ['#ff4d4d', '#ffd02e', '#ff7ac0'][(k + v) % 3]); }
  put(31, 45, 13, 23, '#6b4a3a'); put(32, 46, 11, 22, door); put(32, 46, 2, 22, shade(door, .8)); put(40, 57, 2, 2, INK);
  if (v === 1) { put(28, 39, 19, 5, '#432650'); }
}));
const PUB = (() => { const c = mk(74, 72), x = c.getContext('2d'); x.drawImage(COTTAGES[1], 0, 0); x.fillStyle = '#432650'; x.fillRect(22, 36, 31, 9); tiny(x, 'THE PIG', 24, 38, '#ffd02e'); return c; })();
const LAMP = pix(12, 42, put => { put(5, 10, 2, 30, '#54506e'); put(3, 38, 6, 2, '#54506e'); put(3, 3, 6, 8, '#ffe88a'); put(2, 2, 8, 2, '#54506e'); put(4, 4, 2, 4, '#fff8ea'); });
const boards = SIGNS.map(([t, bg, fg]) => { const w = t.length * 4 + 9, c = mk(w + 2, 25), x = c.getContext('2d'); x.drawImage(pix(w + 2, 25, put => { put(5, 14, 2, 10, '#6b4a3a'); put(w - 6, 14, 2, 10, '#6b4a3a'); put(1, 1, w, 13, bg); put(1, 12, w, 2, shade(bg, .78)); }), 0, 0); tiny(x, t, 6, 4, fg); return c; });
const CHEVRON = [-1, 1].map(s => pix(34, 28, put => { put(6, 16, 3, 11, '#6b4a3a'); put(25, 16, 3, 11, '#6b4a3a'); put(1, 1, 32, 15, '#fff8ea'); for (const a of [4, 14, 24]) for (let j = 0; j < 11; j++) { const k = 5 - Math.abs(j - 5); put(s > 0 ? a + k - 1 : a + 5 - k, 3 + j, 4, 1, '#ff4d4d'); } put(1, 15, 32, 1, '#cdbfd6'); }));
const BLADES = Array.from({ length: 12 }, (_, f) => { // windmill sails, one quarter turn in twelve steps
  const g = new Set(), cloth = new Set(), a0 = f / 12 * Math.PI / 2;
  for (let k = 0; k < 4; k++) { const C = Math.cos(a0 + k * Math.PI / 2), N = Math.sin(a0 + k * Math.PI / 2); for (let r = 2; r < 33; r += .5) for (let v = 0; v < (r > 8 ? 7 : 1); v += .5) (v < 1 ? g : cloth).add((Math.round(36 + r * C - v * N)) + ',' + Math.round(36 + r * N + v * C)); }
  return pix(73, 73, put => { for (const s of cloth) { const [i, j] = s.split(',').map(Number); put(i, j, 1, 1, (i + j) % 6 ? '#fff8ea' : '#e2d6cc'); } for (const s of g) { const [i, j] = s.split(',').map(Number); put(i, j, 1, 1, '#8a5a34'); } put(34, 34, 5, 5, '#ffd02e'); });
});

/* ---- drivers ---- */
const HEADS = { // hat, its colour, hair, skin, and the odd extra
  You: ['helmet', '#fff8ea', '#6b3a1e', 0, '#36c9d6'], Bruno: ['bald', '', '#2a1c1a', 4, '#fff8ea'], Mags: ['curls', '', '#d9502a', 0, '#2f9e4f'], Otto: ['cap', '#a88058', '#d9d3cc', 0, '#ff4d4d'],
  Pia: ['bun', '', '#2a1c1a', 2, '#ffd02e'], Sid: ['mohawk', '', '#7fd069', 0, '#33303d'], Wren: ['brim', '#ffe08a', '#6b3a1e', 3, '#ff4d4d'], Gus: ['cap', '#5a7a5a', '#d9d3cc', 4, '#6b4a3a'],
  Lola: ['tails', '', '#ffd86a', 0, '#fff8ea'], Finn: ['helmet', '#ff8a3c', '#b5472a', 0, '#2f6fe0'], Dot: ['bun', '', '#efe9f4', 1, '#ff7ac0'], Hank: ['brim', '#8a5a34', '#2a1c1a', 1, '#ff4d4d'],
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

/* ---- the cars, seen from above and a little behind ---- */
// Each car is a small solid shape. u runs tail to nose, v left to right, z up. It is repainted for every heading so the outline stays clean.
const LEAN = .8, TALL = .72; // how much the ground is squashed, and how much height shows
function headAt(u, v, z, hat) {
  const a = u + 4.5, h = z - 12, r = hyp(a, v, h);
  if (hat === 'brim') { if (z >= 13 && z < 14 && hyp(a, v) < 7) return 'hat'; if (z >= 14 && z < 17.4 && hyp(a, v) < 4) return z < 15 ? 'band' : 'hat'; }
  if (hat === 'bun' && hyp(a + 1.5, v, z - 17) < 2.8) return 'hair';
  if (hat === 'tails' && hyp(a, Math.abs(v) - 5.6, z - 10.5) < 2.7) return 'hair';
  if (hat === 'mohawk' && Math.abs(v) < 1.3 && a > -4.5 && a < 4 && z > 14 && z < 19) return 'hair';
  if (hat === 'curls' && hyp(a + .8, v, h - .6) < 5.9 && a < 2.5) return 'hair';
  if (r < 4.9) { if (hat === 'helmet') return z > 10.6 ? (Math.abs(z - 12.4) < .8 ? 'strap' : 'hat') : 'skin'; if (hat === 'cap' && z > 13) return 'hat'; if (hat === 'bald' || hat === 'mohawk') return 'skin'; return a < 2.4 || z > 13.5 ? 'hair' : 'skin'; }
  if (hat === 'cap' && z >= 13 && z < 14 && a > 2 && a < 7 && Math.abs(v) < 3.4) return 'hat';
}
function solidAt(u, v, z, s, hat) {
  const w = Math.abs(v);
  if (z > 6) { const h = headAt(u, v, z, hat); if (h) return h; }
  if (z >= 6 && z < 9.5 && hyp((u + 4.5) / .8, v / 1.15) < 4.6) return z > 8.2 && hyp(u + 4.5, v) > 2.4 ? 'scarf' : 'shirt';
  for (const [a, t] of [[9.5, s * .4], [-9, 0]]) { const e = u - a, f = w - 8.9, g = v < 0 ? -1 : 1, p = e * Math.cos(t) + f * g * Math.sin(t), q = f * Math.cos(t) - e * g * Math.sin(t), r = a < 0 ? 5 : 4.4; if (Math.abs(q) < (a < 0 ? 2.3 : 1.9) && hyp(p, z - r + .4) < r) return hyp(p, z - r + .4) < 1.8 && q > 1 ? 'brass' : 'tyre'; }
  if (z >= 2 && z < 7.5 && u > 12.6 && u < 14.8 && w < 3.8) return 'brass';
  if (z >= 2 && u > -14.5 && u <= 12.6) {
    const hw = u > 2 ? 5.4 - (u - 2) * .13 : u < -9 ? 6.4 - (-9 - u) * .45 : 6.4, top = u > 1 ? 7 : u > -8.5 ? 8 : 8 - (-8.5 - u) * .5;
    if (w < hw && z < top) { if (u > -8 && u < .4 && w < 4.6 && z > 5.5) return 'seat'; return z > top - 1.6 && w < 1.4 ? 'stripe' : 'body'; }
  }
  if (z >= 3 && z < 5 && w < 8 && (Math.abs(u - 9.5) < .9 || Math.abs(u + 9) < .9)) return 'axle';
  if (v > 6 && v < 7.6 && z >= 3 && z < 4.8 && u > -13 && u < 3) return 'pipe';
}
const SHAPES = new Map(), CARS = new Map(), CW = 51, MID = 25, TURNS = 96;
function shape(k, s, hat) { // which part shows at each pixel, and whether it faces up, the camera, or the light
  const key = hat + k + ',' + s; let g = SHAPES.get(key); if (g) return g; g = new Array(CW * CW).fill(null);
  const a = k / TURNS * TAU, C = Math.cos(a), N = Math.sin(a);
  for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) for (let z = 19; z >= 0; z -= 1) {
    const x = i - MID, y = (j - MID - 4 + z * TALL) / LEAN, u = x * C + y * N, v = y * C - x * N; if (Math.abs(u) > 18 || Math.abs(v) > 14) continue;
    const p = solidAt(u, v, z + .5, s, hat); if (!p) continue;
    const x2 = x - 1.4, lit = !solidAt(x2 * C + y * N, y * C - x2 * N, z + .5, s, hat);
    g[j * CW + i] = [p, solidAt(u, v, z + 1.6, s, hat) ? 0 : lit ? 2 : 1]; break;
  }
  SHAPES.set(key, g); return g;
}
function carSprite(who, a, steer) {
  const k = ((Math.round(a / TAU * TURNS) % TURNS) + TURNS) % TURNS, s = Math.round(steer), key = who.name + k + ',' + s; let c = CARS.get(key); if (c) return c;
  const [hat, hc, hair, sk, scarf] = HEADS[who.name], g = shape(k, s, hat), pale = who.color === '#fff8ea';
  const P = { body: who.color, stripe: who.me ? '#fff8ea' : pale ? '#ff4d4d' : who.color === '#ffd02e' ? '#432650' : '#fff8ea', tyre: '#4a4260', brass: '#ffd02e', seat: '#5a2a3a', axle: '#8b8496', pipe: '#c9b8d4', hat: hc, band: '#ff4d4d', strap: '#4a4260', hair, skin: SKIN[sk], shirt: '#5a4a72', scarf };
  const T = {}; for (const n in P) if (P[n]) T[n] = [shade(P[n], .74), P[n], shade(P[n], n === 'tyre' ? 1.35 : 1.18)];
  c = pix(CW, CW, put => { for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) { const p = g[j * CW + i]; if (p) put(i, j, 1, 1, T[p[0]][p[1]]); } });
  CARS.set(key, c); return c;
}
const flatCopy = new Map();
function silhouette(im, col) { const key = col; let m = flatCopy.get(im); if (!m) flatCopy.set(im, m = {}); if (m[key]) return m[key]; const c = mk(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return m[key] = c; }

const PUFFS = {};
function puffSprite(col, r) { const k = col + r; if (PUFFS[k]) return PUFFS[k]; const c = mk(13, 13), x = c.getContext('2d'); x.fillStyle = col; disc(x, 6, 6, r, r); return PUFFS[k] = c; }
