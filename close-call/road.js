// The road: one drive from a village fete to a floodlit city, as a centre line with bends and hills.
// Positions are (s, x): metres along the road, metres right of its middle. No drawing in here.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
const SEG = 4, FINISH = 5700, LEAD = 120, TAIL = 900;
const LANES = [-5.4, -1.8, 1.8, 5.4], EDGE = 8.6, WALL = 12.4;
const ZONES = [['village', -LEAD], ['farm', 430], ['forest', 1650], ['tunnel', 2480], ['coast', 2790], ['bridge', 3980], ['city', 4340]];
const zoneAt = s => { let z = 'village'; for (const [n, a] of ZONES) if (s >= a) z = n; return z; };
// [metres, bend as a radius (right is plus, 0 is straight), metres climbed]
const PLAN = [
  [LEAD, 0, 0], [230, 0, 0], [110, 260, 1], [110, -240, 0],
  // farm: open sweepers, long views
  [140, 0, 3], [190, 230, 7], [90, 0, -3], [210, -190, -6], [90, 0, 2], [150, 170, 4], [140, -170, 2], [120, 0, -5], [90, 320, 0],
  // forest: blind crests and quick flicks
  [90, 0, 9], [70, 0, -8], [110, 170, 2], [90, -160, 7], [70, 0, -9], [110, -210, 0], [80, 0, 10], [80, 0, -9], [130, 165, 0],
  // tunnel
  [120, 0, -3], [190, -260, -5],
  // coast: round the headlands
  [110, 0, -4], [190, 165, 0], [170, -150, 4], [80, 0, 4], [180, 180, 2], [90, 0, -5], [170, -165, -4], [130, 150, 0], [70, 0, 3],
  // bridge
  [180, 0, 10], [180, 0, -10],
  // city: wide boulevard, then a last set of bends
  [150, 200, 0], [110, 0, 0], [150, -170, 0], [110, 0, 5], [100, 0, -5], [160, 165, 0], [170, -165, 0], [90, 0, 0], [120, 220, 0], [200, 0, 0],
];
const Road = (() => {
  const n = (LEAD + FINISH + TAIL) / SEG | 0; let k = new Float64Array(n), g = new Float64Array(n), i = 0;
  for (const [len, r, up] of PLAN) for (let m = Math.round(len / SEG), j = 0; j < m && i < n; j++, i++) { k[i] = r ? 1 / r : 0; g[i] = up / len * 1.0; }
  const blur = (a, w) => { const o = new Float64Array(n); let t = 0; for (let j = -w; j < n; j++) { t += a[clamp(j + w, 0, n - 1)]; if (j - w - 1 >= -w) t -= a[clamp(j - w - 1, 0, n - 1)]; if (j >= 0) { let q = 0; for (let m = -w; m <= w; m++) q += a[clamp(j + m, 0, n - 1)]; o[j] = q / (2 * w + 1); } } return o; };
  k = blur(blur(k, 4), 4); g = blur(blur(g, 4), 3);
  const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), H = new Float64Array(n); let h = 0;
  for (let j = 1; j < n; j++) { h += k[j] * SEG; H[j] = h; const m = h - k[j] * SEG / 2; X[j] = X[j - 1] + Math.sin(m) * SEG; Z[j] = Z[j - 1] + Math.cos(m) * SEG; Y[j] = Y[j - 1] + g[j] * SEG; }
  const at = (a, s) => { const u = clamp((s + LEAD) / SEG, 0, n - 1.001), j = u | 0; return a[j] + (a[j + 1] - a[j]) * (u - j); };
  return { n, k, g, X, Y, Z, H, bend: s => at(k, s), grade: s => at(g, s), y: s => at(Y, s), h: s => at(H, s),
    pos(s, x, y = 0) { const a = at(H, s); return [at(X, s) + Math.cos(a) * x, at(Y, s) + y, at(Z, s) - Math.sin(a) * x]; } };
})();
