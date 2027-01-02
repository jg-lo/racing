// The road: a closed loop from a lakeside town up through the vines, over a viaduct and home. Also the racing line. No drawing in here.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u)), wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const HALF = 5.8, KERB = .9, GRIP = 21, TOP = 64;  // half the road's width, grip in m/s², and top speed in m/s
// corner points: east, north, height above the lake, and the name of the stretch that begins there. Start line at the first one, heading east
const PTS = [[0, 0, 2.2, 'promenade'], [130, 0, 2.2], [250, -10, 2.6, 'lake'], [352, 12, 4], [448, 74, 7], [524, 62, 9], [604, 22, 11, 'gallery'], [692, 34, 13], [762, 98, 15, 'climb'], [778, 186, 20], [728, 258, 26], [640, 250, 31], [560, 216, 35], [492, 234, 39], [482, 292, 43], [544, 322, 47], [632, 326, 52], [712, 352, 56], [744, 412, 60, 'meadow'], [694, 464, 63], [600, 458, 65, 'viaduct'], [500, 440, 66], [412, 430, 65, 'meadow'], [306, 456, 63], [214, 438, 59], [154, 372, 52, 'avenue'], [130, 288, 43], [84, 222, 35], [6, 204, 28], [-74, 222, 22], [-142, 188, 16, 'town'], [-156, 120, 11], [-112, 74, 7], [-138, 26, 4], [-92, 0, 2.6], [-46, 0, 2.2, 'promenade']].map(p => [p[0] * .86, p[1] * .86, p[2], p[3]]);
const Track = (() => {
  const P = [], tags = [], m = PTS.length, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < m; i++) { const q = [-1, 0, 1, 2].map(k => PTS[(i + k + m) % m]); if (PTS[i][3]) tags.push([P.length, PTS[i][3]]); for (let j = 0; j < 40; j++) P.push([0, 1, 2].map(k => cr(q[0][k], q[1][k], q[2][k], q[3][k], j / 40))); }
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
  const zone = new Array(n); { let k = 0; for (let i = 0; i < n; i++) { const d = i * step; while (k + 1 < tags.length && L[tags[k + 1][0]] <= d) k++; zone[i] = tags[k][1]; } }
  return { n, len, zone, step, x, y, z, H, K, RX, RZ, G, line, lk, at, speeds,
    // nearest place on the track, searching from where you were
    find(px, pz, i) { let best = 1e9, b = i; for (let k = -12; k <= 12; k++) { const j = at(i + k), d = (px - x[j]) ** 2 + (pz - z[j]) ** 2; if (d < best) { best = d; b = j; } } return b; },
    off(px, pz, i) { return (px - x[i]) * RX[i] + (pz - z[i]) * RZ[i]; },
    ahead(px, pz, i) { return (px - x[i]) * Math.sin(H[i]) + (pz - z[i]) * Math.cos(H[i]); },
    nearest(px, pz) { let best = 1e9, b = 0; for (let j = 0; j < n; j += 2) { const d = (px - x[j]) ** 2 + (pz - z[j]) ** 2; if (d < best) { best = d; b = j; } } return [b, Math.sqrt(best)]; } };
})();
// where the walls stand, left and right. Close in the town and over the viaduct, further back outside the bends
const ROOM = { promenade: [3.2, 3.2], lake: [3, 2.4], gallery: [1.7, 1.7], climb: [2.8, 3], meadow: [4.2, 4.2], viaduct: [1.3, 1.3], avenue: [4, 4], town: [2, 2] };
const WALLS = (() => { const o = [-1, 1].map((s, e) => Track.K.map((k, i) => { let m = 0; for (let d = -12; d <= 12; d++) m = Math.max(m, Track.K[Track.at(i + d)] * s); const z = Track.zone[i], r = ROOM[z]; return HALF + r[e] + (z === 'viaduct' || z === 'gallery' ? 0 : clamp(m * 200, 0, z === 'town' ? 1.5 : 3.2)); })); for (const A of o) for (let p = 0; p < 2; p++) { const c = [...A]; for (let i = 0; i < Track.n; i++) { let t = 0; for (let k = -5; k <= 5; k++) t += c[Track.at(i + k)]; A[i] = t / 11; } } return { left: o[0], right: o[1] }; })();
