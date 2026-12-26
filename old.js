// The two oldest eras. Both are plain 2D canvases with a handful of colours.
const vote = (fn, scale, a, steer) => (i, j, mid) => { // sample the car's shape coarsely, so it lands on big pixels
  const C = Math.cos(a), N = Math.sin(a), n = {}; let top = null, m = 0;
  for (const e of [-.36, -.12, .12, .36]) for (const f of [-.36, -.12, .12, .36]) { const x = (i - mid + e) * scale, y = (j - mid + f) * scale, p = fn(carAt(x * C + y * N, y * C - x * N, steer)) || 'none', q = n[p] = (n[p] || 0) + 1; if (q > m) { m = q; top = p; } }
  return top === 'none' ? null : top;
};
const isTyre = p => p === '#5d5470' || p === '#3d3650', isPale = p => p === '#fff8ea' || p === '#ffd02e';
const blit = new Map();
function oldCar(key, a, turns, size, scale, fn, ink) {
  const k = ((Math.round(a / TAU * turns) % turns) + turns) % turns, id = key + k; if (blit.has(id)) return blit.get(id);
  const at = vote(fn, scale, k / turns * TAU, 0), mid = (size - 1) / 2, c = mk(size, size), x = c.getContext('2d'), g = [];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) g.push(at(i, j, mid));
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const o = (u, v) => u >= 0 && v >= 0 && u < size && v < size && g[v * size + u]; const p = g[j * size + i] || (ink && (o(i - 1, j) || o(i + 1, j) || o(i, j - 1) || o(i, j + 1)) ? ink : null); if (p) { x.fillStyle = p; x.fillRect(i, j, 1, 1); } }
  blit.set(id, c); return c;
}

/* ---- 1980: the whole track on one screen, on a black tube ---- */
const Arcade = {
  w: 320, h: 208, k: 6.25, screen: null, glow: null, ground: null,
  build() {
    const { w, h, k } = this, c = this.ground = mk(w, h), x = c.getContext('2d'), R = (a, b, u, v, q) => { x.fillStyle = q; x.fillRect(Math.round(a), Math.round(b), u, v); };
    this.screen = mk(w, h); this.glow = mk(w >> 2, h >> 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = away((i + .5) * k, (j + .5) * k); R(i, j, 1, 1, d < 42 ? '#08080c' : d < 48 ? '#f4f4f4' : d < 70 ? '#0f6e3a' : d < 77 ? (((i + j) >> 2) % 2 ? '#e8384a' : '#f4f4f4') : '#1b2a9c'); }
    for (const p of PROPS) { const a = p.x / k, b = p.y / k; if (p.k === 'tree' && p.n % 2) { R(a - 2, b - 6, 5, 5, '#25b04a'); R(a, b - 1, 1, 2, '#25b04a'); } if (p.k === 'barn') { R(a - 6, b - 4, 13, 8, '#e8384a'); R(a - 4, b - 6, 9, 2, '#e8384a'); R(a - 1, b, 3, 4, '#08080c'); } if (p.k === 'pond') { R(a - 6, b - 3, 13, 7, '#3ac8f0'); R(a - 8, b - 1, 17, 3, '#3ac8f0'); } if (p.k === 'tent') { R(a - 1, b - 5, 2, 2, '#f8d030'); R(a - 3, b - 3, 6, 2, '#f8d030'); R(a - 4, b - 1, 8, 3, '#f8d030'); } if (p.k === 'mill') { R(a - 2, b - 5, 5, 8, '#f4f4f4'); } }
    const s = PATH[START]; for (let j = 0; j < 14; j++) for (let i = 0; i < 2; i++) if ((i + j) % 2) R(s.x / k + 2 + i, s.y / k - 7 + j, 1, 1, '#f4f4f4');
  },
  draw(time, x0, y0) {
    const { w, h, k, screen, glow } = this, x = screen.getContext('2d'), c = G.car, R = (a, b, u, v, q) => { x.fillStyle = q; x.fillRect(Math.round(a), Math.round(b), u, v); };
    x.drawImage(this.ground, 0, 0);
    const step = Math.floor(time * 6); // everything but the car moves in lazy steps
    CROWD.forEach((p, i) => { if (i % 3) return; const near = hyp(p.x - c.x, p.y - c.y) < 190 || G.excite > .4; R(p.x / k, p.y / k - (near && (step + i) % 2), 1, 2, ['#f8d030', '#f070c0', '#3ac8f0', '#f4f4f4'][i % 4]); });
    const s = step % 8 < 4; R(MILL.x / k - (s ? 5 : 0), MILL.y / k - 4 - (s ? 0 : 5), s ? 11 : 1, s ? 1 : 11, '#f8d030');
    R(dog.x / k - 2, dog.y / k - 1, 4, 1, '#f8d030'); R(dog.x / k + (dog.face > 0 ? 2 : -3), dog.y / k - 2, 1, 1, '#f8d030');
    for (const f of G.fx) if (f.high || f.l / f.m > .45 && hyp(f.x - x0, f.y - y0) > 26) R(f.x / k, (f.y - f.z) / k, 1, 1, f.kind === 'fire' ? '#f89030' : f.kind === 'gold' ? '#f8d030' : f.kind === 'conf' ? ['#f8d030', '#f070c0', '#3ac8f0'][f.x * 3 % 3 | 0] : '#8a8a94');
    const im = oldCar('a', c.a, 16, 15, 2.5, (p, u) => !p ? null : isTyre(p) ? '#f4f4f4' : p === '#fff8ea' || p === '#33303d' ? '#f8d030' : p === '#8b8496' ? null : '#ff3a4a'); x.drawImage(im, Math.round(x0 / k) - 7, Math.round(y0 / k) - 7);
    // onto the tube: hard pixels, a little bloom, faint scanlines
    const W = cv.width, H = cv.height, top = Math.round(60 * (devicePixelRatio || 1)), z = Math.max(1, Math.min(W / w, (H - top) / h)), q = z > 2 ? Math.floor(z * 2) / 2 : z, a = Math.round((W - w * q) / 2), b = Math.round(top + (H - top - h * q) / 2);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#050508'; cx.fillRect(0, 0, W, H); cx.imageSmoothingEnabled = false; cx.drawImage(screen, a, b, w * q, h * q);
    const g = glow.getContext('2d'); g.drawImage(screen, 0, 0, glow.width, glow.height); cx.imageSmoothingEnabled = true; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = .28; cx.drawImage(glow, a, b, w * q, h * q); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.imageSmoothingEnabled = false;
    if (q >= 3) { cx.fillStyle = '#00000038'; const n = Math.max(1, q / 3 | 0); for (let j = 0; j < h; j++) cx.fillRect(a, Math.round(b + (j + 1) * q) - n, w * q, n); }
  },
};

/* ---- 1989: four shades of green in your hand ---- */
const LCD = ['#1f3022', '#4b6e3c', '#93b352', '#d3e08f'], [G0, G1, G2, G3] = LCD;
const lcdSprite = (rows, flip) => { const c = mk(rows[0].length, rows.length), x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((v, i) => { if (v !== '.') { x.fillStyle = LCD[v]; x.fillRect(flip ? r.length - 1 - i : i, j, 1, 1); } })); return c; };
const LCDART = {
  tree: ['.....0000.....', '...0022220....', '..022322220...', '.02332222110..', '.02322222110..', '0222222211110.', '0223222221110.', '0222222211110.', '.02221111110..', '.00211111100..', '...00000000...', '.....0110.....', '.....0110.....', '....001100....'],
  bush: ['...0000...', '.00222200.', '0223221110', '0222211110', '.00000000.'],
  bale: ['0000000000', '0333033330', '0333033330', '0000000000', '0222022220', '0000000000'],
  folk0: ['..000..', '.00000.', '.03330.', '.03030.', '0033300', '0122210', '.02220.', '..0.0..'], folk1: ['0.000.0', '0000000', '.03330.', '.03030.', '.03330.', '.02220.', '.02220.', '..0.0..'],
  back0: ['..000..', '.00000.', '.00000.', '.01110.', '0022200', '0122210', '.02220.', '..0.0..'], back1: ['0.000.0', '0000000', '.00000.', '.01110.', '.02220.', '.02220.', '.02220.', '..0.0..'],
  sheep: ['.00000...', '03333300.', '033333000', '033333000', '.00000...', '.0..0....'], dog0: ['......00.', '0....0330', '.0000330.', '.033330..', '.0.00.0..'], dog1: ['......00.', '0....0330', '.0000330.', '.033330..', '0..00..0.'],
  tent: ['.......00........', '......0330.......', '.....033230......', '....03323320.....', '...0332332330....', '..033223322330...', '.03332233223330..', '000000000000000..', '.0323230032323...', '.0323230032323...', '.0000000000000...'],
  mill: ['....0000....', '...011110...', '..01111110..', '..00000000..', '..03333220..', '..03033220..', '..03033220..', '.0333332220.', '.0333332220.', '.0333002220.', '.0333002220.', '000000000000'],
};
const Handheld = {
  k: 2, ground: null, screen: null,
  build() {
    const w = TRACK.w / 2, h = TRACK.h / 2, c = this.ground = mk(w, h), x = c.getContext('2d'), rnd = seeded(31), R = (a, b, u, v, q) => { x.fillStyle = q; x.fillRect(a | 0, b | 0, u, v); };
    for (const k in LCDART) this[k] = lcdSprite(LCDART[k]); this.dogs = [0, 1].map(i => [lcdSprite(LCDART['dog' + i]), lcdSprite(LCDART['dog' + i], true)]);
    const im = x.createImageData(w, h), px = new Uint32Array(im.data.buffer), col = LCD.map(q => (0xff000000 | parseInt(q.slice(5), 16) << 16 | parseInt(q.slice(3, 5), 16) << 8 | parseInt(q.slice(1, 3), 16)) >>> 0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const d = away(i * 2 + 1, j * 2 + 1), n = WHERE[j * FW + i], e = n < 0 ? 0 : (n * 7919 >> 3) % 3 ? 0 : 1.6, tuft = (i % 16 === (j >> 3) % 2 * 8 + 3 && j % 8 === 3) || (i % 16 === (j >> 3) % 2 * 8 + 5 && j % 8 === 3) || (i % 16 === (j >> 3) % 2 * 8 + 4 && j % 8 === 4);
      px[j * w + i] = col[d < 40 + e ? 3 : d < 43 + e ? 0 : d < 71 ? (d < 47 && (i + j) % 2 ? 1 : 2) : d < 73 ? 0 : d < 77 ? (n >> 2) % 2 ? 0 : 3 : d < 79 ? 0 : tuft ? 1 : 2];
    }
    x.putImageData(im, 0, 0);
    PATH.forEach((p, i) => { if (i % 9 > 3) return; for (const s of [-1, 1]) { const [a, b] = beside(p, 15, s); R(a / 2, b / 2, 1, 1, G2); } });
    for (let i = 0; i < 700; i++) { const a = rnd() * w | 0, b = rnd() * h | 0; if (away(a * 2, b * 2) < 34) R(a, b, 2, 1, G2); }
    const s = STAND, bench = y => { R(s.x0 / 2 - 1, y / 2 - 3, (s.x1 - s.x0) / 2 + 2, 20, G0); for (let r = 0; r < 3; r++) R(s.x0 / 2, y / 2 - 2 + r * 6, (s.x1 - s.x0) / 2, 5, G1); }; bench(966); bench(1182);
    R(s.x0 / 2 - 1, 498, (s.x1 - s.x0) / 2 + 2, 9, G0); let a0 = s.x0 / 2; SIGNS.forEach(([t], i) => { const e = s.x0 / 2 + (s.x1 - s.x0) / 2 * (i + 1) / SIGNS.length | 0, m = e - a0 - 1, dark = i % 2; R(a0, 499, m, 7, dark ? G1 : G3); tiny(x, t, a0 + (m - t.length * 4 >> 1), 500, dark ? G3 : G0); a0 = e; });
    const p = PATH[START]; for (let j = 0; j < 14; j++) for (let i = 0; i < 2; i++) R(p.x / 2 + 7 + i * 3, p.y / 2 - 20.5 + j * 3, 3, 3, (i + j) % 2 ? G0 : G3);
    for (const q of PROPS) {
      const a = q.x / 2 | 0, b = q.y / 2 | 0;
      if (q.k === 'field') { for (let j = 0; j < q.h / 2; j++) R(a, b + j, q.w / 2, 1, j % 6 < 2 ? G0 : G1); for (let j = 0; j < 5; j++) for (let i = 3; i < q.w / 2; i += 6) R(a + i, b + 3 + j * 6, 2, 2, G3); }
      else if (q.k === 'pond') { for (let j = -13; j <= 13; j++) { const m = Math.sqrt(1 - (j / 13.5) ** 2) * 23 | 0; R(a - m - 1, b + j, m * 2 + 2, 1, G0); R(a - m, b + j, m * 2, 1, j % 5 ? G3 : G2); } R(a - 5, b - 2, 5, 3, G0); R(a - 1, b - 4, 3, 3, G0); }
      else if (q.k === 'barn') { R(a - 24, b - 17, 48, 32, G0); R(a - 23, b - 16, 46, 14, G1); for (let i = 0; i < 11; i++) R(a - 21 + i * 4, b - 16, 1, 14, G0); R(a - 21, b - 1, 42, 15, G3); R(a - 6, b + 2, 12, 12, G0); R(a - 5, b + 3, 10, 11, G2); R(a - 17, b + 3, 6, 5, G0); R(a + 11, b + 3, 6, 5, G0); }
      else if (q.k === 'tractor') { R(a - 9, b - 8, 8, 9, G0); R(a - 8, b - 7, 6, 4, G3); R(a - 2, b - 4, 11, 6, G0); R(a - 1, b - 3, 9, 3, G2); R(a - 9, b - 1, 7, 7, G0); R(a - 7, b + 1, 3, 3, G3); R(a + 4, b + 1, 5, 5, G0); R(a + 6, b + 3, 1, 1, G3); }
      else { const im = this[q.k]; if (im) x.drawImage(im, a - (im.width >> 1), b - im.height + (q.k === 'bale' ? 4 : 1)); }
    }
  },
  draw(time, x0, y0, ox, oy) {
    const w = Math.ceil(VW / 2) + 1, h = Math.ceil(VH / 2) + 1, c = G.car; if (!this.screen || this.screen.width !== w || this.screen.height !== h) this.screen = mk(w, h);
    const x = this.screen.getContext('2d'), a = Math.round(ox / 2), b = Math.round(oy / 2), R = (u, v, m, n, q) => { x.fillStyle = q; x.fillRect(Math.round(u) - a, Math.round(v) - b, m, n); };
    x.fillStyle = G2; x.fillRect(0, 0, w, h); x.drawImage(this.ground, -a, -b);
    for (const s of SKIDS) R(s[2] / 2, s[3] / 2, 1, 1, G1);
    for (const p of CROWD) { const u = (p.x / 2 | 0) - a, v = (p.y / 2 | 0) - b; if (u < -8 || v < -4 || u > w + 8 || v > h + 12) continue; const up = cheering(p, time); x.drawImage(this[(p.back ? 'back' : 'folk') + up], u - 3, v - 8 - up); }
    x.drawImage(this.dogs[dog.run ? time * 9 % 2 | 0 : 0][dog.face > 0 ? 0 : 1], (dog.x / 2 | 0) - 4 - a, (dog.y / 2 | 0) - 5 - b);
    const s = time * 3 % 2 | 0; for (let r = 2; r < 15; r++) for (const [m, n] of s ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = s ? r * .72 : r; R(MILL.x / 2 + m * q, MILL.y / 2 - 9 + n * q, r > 4 ? 2 : 1, r > 4 ? 2 : 1, G0); if (r > 4) R(MILL.x / 2 + m * q, MILL.y / 2 - 9 + n * q, 1, 1, G3); }
    const dust = high => { for (const f of G.fx) if (!!f.high === high) { const q = f.l / f.m, r = high ? 1 : q > .6 ? 3 : q > .3 ? 2 : 1; R(f.x / 2 - 1, (f.y - f.z) / 2 - 1, r, r, f.kind === 'gold' || f.kind === 'fire' ? ((time * 14 | 0) % 2 ? G0 : G3) : f.kind === 'grass' ? G1 : f.kind === 'conf' ? LCD[(f.m * 997 | 0) % 2 * 3] : G2); } }; dust(false);
    const im = oldCar('h', c.a, 32, 23, 1.75, p => !p || p === '#8b8496' ? null : isTyre(p) || p === '#33303d' ? G0 : isPale(p) ? G3 : G2, G0), u = Math.round(x0 / 2) - a - 11, v = Math.round(y0 / 2) - b - 11; x.drawImage(im, u, v); dust(true);
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = false; const z = S * 2; cx.drawImage(this.screen, 0, 0, w * z, h * z);
    if (z >= 4) { if (!this.grid || this.gridZ !== z) { const g = mk(z, z), y = g.getContext('2d'); y.fillStyle = '#d3e08f30'; y.fillRect(0, z - 1, z, 1); y.fillRect(z - 1, 0, 1, z); this.grid = cx.createPattern(g, 'repeat'); this.gridZ = z; } cx.fillStyle = this.grid; cx.fillRect(0, 0, cv.width, cv.height); }
  },
};
