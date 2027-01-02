// The circuit: a closed loop, the racing line round it, and how fast each bit can be taken. No drawing in here.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u)), wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const HALF = 6.5, KERB = 1.1, GRIP = 21, TOP = 64;  // half the road's width, grip in m/s², and top speed in m/s
// corner points: east, north, height. Start line is at the first one, heading east
const PTS = [[0, 0, 0], [110, 0, 0], [215, 2, 0], [300, 22, 1], [338, 84, 3], [310, 146, 6], [240, 160, 8], [178, 178, 9], [128, 222, 10], [62, 226, 9], [18, 186, 7], [-34, 172, 7], [-92, 206, 9], [-150, 204, 11], [-172, 156, 10], [-136, 118, 7], [-70, 112, 4], [0, 110, 3], [44, 88, 2], [26, 58, 1], [-36, 56, 1], [-106, 60, 1], [-166, 50, 0], [-184, 18, 0], [-150, -2, 0], [-76, 0, 0]];
const Track = (() => {
  const P = [], m = PTS.length, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < m; i++) { const q = [-1, 0, 1, 2].map(k => PTS[(i + k + m) % m]); for (let j = 0; j < 40; j++) P.push([0, 1, 2].map(k => cr(q[0][k], q[1][k], q[2][k], q[3][k], j / 40))); }
  const L = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const len = L.at(-1), n = Math.round(len / 2), step = len / n, X = [], Z = [], Y = []; for (let i = 0, j = 0; i < n; i++) { const d = i * step; while (L[j + 1] < d) j++; const u = (d - L[j]) / (L[j + 1] - L[j]), a = P[j], b = P[(j + 1) % P.length]; X.push(lerp(a[0], b[0], u)); Z.push(-lerp(a[1], b[1], u)); Y.push(lerp(a[2], b[2], u)); }
  const at = i => (i % n + n) % n, blur = (A, w) => A.map((_, i) => { let t = 0; for (let k = -w; k <= w; k++) t += A[at(i + k)]; return t / (2 * w + 1); });
  let x = blur(blur(X, 3), 3), z = blur(blur(Z, 3), 3), y = blur(blur(Y, 8), 8);
  // heading: 0 faces +z, growing toward +x. Right of the road is (-cos, sin) seen from above
  const H = x.map((_, i) => Math.atan2(x[at(i + 1)] - x[at(i - 1)], z[at(i + 1)] - z[at(i - 1)])), K = blur(H.map((_, i) => wrap(H[at(i + 1)] - H[at(i - 1)]) / (2 * step)), 2), RX = H.map(h => -Math.cos(h)), RZ = H.map(h => Math.sin(h)), G = y.map((_, i) => (y[at(i + 1)] - y[at(i - 1)]) / (2 * step));
  // racing line: pull a string tight between the edges
  const o = new Array(n).fill(0), lim = HALF - 1.5; for (let it = 0; it < 1500; it++) for (const w of [it % 7 + 1]) for (let i = 0; i < n; i++) { const a = at(i - w), b = at(i + w), mx = (x[a] + RX[a] * o[a] + x[b] + RX[b] * o[b]) / 2 - x[i], mz = (z[a] + RZ[a] * o[a] + z[b] + RZ[b] * o[b]) / 2 - z[i]; o[i] = clamp(lerp(o[i], mx * RX[i] + mz * RZ[i], .6), -lim, lim); }
  // then let it straighten out like a bent ruler, which swings it wide into and out of bends
  const at2 = (i, s) => [x[at(i)] + RX[at(i)] * o[at(i)], z[at(i)] + RZ[at(i)] * o[at(i)]][s];
  for (const w of [20, 14, 10, 7, 5, 3, 2, 14, 7, 4, 2]) for (let it = 0; it < 90; it++) for (let i = 0; i < n; i++) { const g = s => (4 * (at2(i - w, s) + at2(i + w, s)) - at2(i - 2 * w, s) - at2(i + 2 * w, s)) / 6, mx = g(0) - x[i], mz = g(1) - z[i]; o[i] = clamp(lerp(o[i], mx * RX[i] + mz * RZ[i], .35), -lim, lim); }
  const line = blur(o, 3), lx = x.map((v, i) => v + RX[i] * line[i]), lz = z.map((v, i) => v + RZ[i] * line[i]), W = 4;
  const lk = blur(lx.map((_, i) => { const a = at(i - W), b = at(i + W), h1 = Math.atan2(lx[i] - lx[a], lz[i] - lz[a]), h2 = Math.atan2(lx[b] - lx[i], lz[b] - lz[i]); return wrap(h2 - h1) / (W * step); }), 2);
  const speeds = (g, brake) => { const v = lk.map(k => Math.min(TOP, Math.sqrt(g / Math.max(1e-4, Math.abs(k))))); for (let p = 0; p < 2; p++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[at(i + 1)] ** 2 + 2 * brake * step)); return v; };
  return { n, len, step, x, y, z, H, K, RX, RZ, G, line, lk, at, speeds,
    // nearest place on the track, searching from where you were
    find(px, pz, i) { let best = 1e9, b = i; for (let k = -12; k <= 12; k++) { const j = at(i + k), d = (px - x[j]) ** 2 + (pz - z[j]) ** 2; if (d < best) { best = d; b = j; } } return b; },
    off(px, pz, i) { return (px - x[i]) * RX[i] + (pz - z[i]) * RZ[i]; },
    ahead(px, pz, i) { return (px - x[i]) * Math.sin(H[i]) + (pz - z[i]) * Math.cos(H[i]); },
    nearest(px, pz) { let best = 1e9, b = 0; for (let j = 0; j < n; j += 2) { const d = (px - x[j]) ** 2 + (pz - z[j]) ** 2; if (d < best) { best = d; b = j; } } return [b, Math.sqrt(best)]; } };
})();
// where the barriers stand: close on the straights, further back outside the bends
const WALLS = (() => { const o = [-1, 1].map(s => Track.K.map((k, i) => { let m = 0; for (let d = -14; d <= 14; d++) { const q = Track.K[Track.at(i + d)] * s; m = Math.max(m, q); } return HALF + 4.2 + clamp(m * 420, 0, 6.5); })); for (const A of o) for (let p = 0; p < 3; p++) { const c = [...A]; for (let i = 0; i < Track.n; i++) { let t = 0; for (let k = -6; k <= 6; k++) t += c[Track.at(i + k)]; A[i] = t / 13; } } return { left: o[0], right: o[1] }; })();
