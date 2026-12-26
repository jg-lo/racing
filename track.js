// The track: one closed line, and a distance map that everything else reads.
// World units are art pixels. The race runs right along the bottom, then anticlockwise.
const TRACK = {
  name: 'Mill Farm', laps: 3, w: 2000, h: 1300,
  road: 42, verge: 72,                      // half-width of the road, and where the fence stands
  // corners as [x, y, radius]; the road is straight in between
  line: [[1810, 1085, 150], [1790, 690, 90], [1600, 560, 80], [1800, 400, 80], [1815, 205, 76], [1465, 170, 84], [1475, 560, 120], [1290, 830, 78], [1050, 830, 110], [1050, 430, 150], [850, 200, 150], [285, 165, 100], [255, 565, 74], [650, 525, 104], [685, 800, 90], [285, 770, 74], [260, 1085, 100]],
};
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const turn = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }; // to -PI..PI

// Round off the corners, soften the joins, then take even steps along the line.
const GAP = 5;
function trace(pts) {
  const n = pts.length, fine = []; let last = null;
  const to = (x, y) => { if (last) { const d = hyp(x - last[0], y - last[1]), m = Math.ceil(d / 2.5); for (let k = 1; k <= m; k++) fine.push([last[0] + (x - last[0]) * k / m, last[1] + (y - last[1]) * k / m]); } last = [x, y]; };
  for (let i = 0; i <= n; i++) {
    const [a, b, c] = [n - 1, 0, 1].map(k => pts[(i + k) % n]), A = Math.atan2(b[1] - a[1], b[0] - a[0]), t = turn(Math.atan2(c[1] - b[1], c[0] - b[0]) - A), side = Math.sign(t), r = b[2], cut = r * Math.tan(Math.abs(t) / 2);
    const x = b[0] - Math.cos(A) * cut - Math.sin(A) * r * side, y = b[1] - Math.sin(A) * cut + Math.cos(A) * r * side;
    for (let k = i < n ? 0 : 99; k <= 40; k++) { const q = A + t * k / 40; to(x + Math.sin(q) * r * side, y - Math.cos(q) * r * side); }
    if (i === n) { const q = A; to(x + Math.sin(q) * r * side, y - Math.cos(q) * r * side); fine.pop(); }
  }
  for (let k = 0; k < 60; k++) fine.forEach((p, i) => { const a = fine[(i || fine.length) - 1], b = fine[(i + 1) % fine.length]; p[0] += ((a[0] + b[0]) / 2 - p[0]) * .5; p[1] += ((a[1] + b[1]) / 2 - p[1]) * .5; });
  let len = 0; fine.forEach((p, i) => { const q = fine[(i + 1) % fine.length]; len += hyp(q[0] - p[0], q[1] - p[1]); });
  const N = Math.round(len / GAP), step = len / N, out = []; let at = 0, next = 0;
  fine.forEach((p, i) => { const q = fine[(i + 1) % fine.length], d = hyp(q[0] - p[0], q[1] - p[1]); while (next < at + d && out.length < N) { const u = (next - at) / d; out.push({ x: p[0] + (q[0] - p[0]) * u, y: p[1] + (q[1] - p[1]) * u }); next += step; } at += d; });
  out.forEach((p, i) => { const a = out[(i - 2 + N) % N], b = out[(i + 2) % N]; p.a = Math.atan2(b.y - a.y, b.x - a.x); });
  out.forEach((p, i) => { p.bend = turn(out[(i + 6) % N].a - out[(i - 6 + N) % N].a) / (12 * step); });
  out.len = len; out.step = step;
  return out;
}
const PATH = trace(TRACK.line);

// Distance from the middle of the road every two pixels, and which bit of road is closest.
const FW = TRACK.w / 2 + 1, FH = TRACK.h / 2 + 1, FAR = 130, FIELD = new Float32Array(FW * FH).fill(FAR), WHERE = new Int16Array(FW * FH).fill(-1);
PATH.forEach((p, n) => {
  const q = PATH[(n + 1) % PATH.length], ex = q.x - p.x, ey = q.y - p.y, e2 = ex * ex + ey * ey;
  const x0 = Math.max(0, (p.x - FAR) / 2 | 0), x1 = Math.min(FW - 1, (p.x + FAR) / 2 | 0), y0 = Math.max(0, (p.y - FAR) / 2 | 0), y1 = Math.min(FH - 1, (p.y + FAR) / 2 | 0);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const ax = i * 2 - p.x, ay = j * 2 - p.y, u = clamp((ax * ex + ay * ey) / e2, 0, 1), dx = ax - ex * u, dy = ay - ey * u, d = dx * dx + dy * dy, k = j * FW + i;
    if (d < FIELD[k] * FIELD[k]) { FIELD[k] = Math.sqrt(d); WHERE[k] = n; }
  }
});
function away(x, y) { // distance from the middle of the road at any point
  x = clamp(x / 2, 0, FW - 1.01); y = clamp(y / 2, 0, FH - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * FW + i;
  return (FIELD[k] * (1 - u) + FIELD[k + 1] * u) * (1 - v) + (FIELD[k + FW] * (1 - u) + FIELD[k + FW + 1] * u) * v;
}
function nearest(x, y, from = -1) { // index on the line, searched close to where the car was
  let best = 0, m = 1e9; const N = PATH.length, look = from < 0 ? N : 41;
  for (let k = 0; k < look; k++) { const i = from < 0 ? k : (from + k - 20 + N) % N, p = PATH[i], d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < m) { m = d; best = i; } }
  return best;
}
