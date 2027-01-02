// Everything you see, built from lumps in code: cars, drivers, trees, houses, the lot.
const INK = '#2b1735', GLASS = '#7fd0ea', TYRE = '#35223f', CHROME = '#e8e2ee', CREAM = '#fff8ea';
const wheels = (m, w, r, zs, t = .42) => { for (const z of zs) for (const s of [-1, 1]) { m.tube(s * w - (s > 0 ? t : 0), r, z, r, r, t, TYRE, 8, 'x', 10); m.tube(s * w - (s > 0 ? .02 : .04), r, z, r * .5, r * .5, .06, CHROME, 8, 'x', 6); } };
const lamps = (m, w, y, back, front) => { for (const s of [-1, 1]) { m.box(s * w, y, back, .42, .3, .1, '#ff4d4d', MAT.brake); m.box(s * w, y, front, .4, .32, .1, '#fff3b8', MAT.glow); } };
const blinkers = (m, w, y, back) => { m.box(-w, y, back, .24, .22, .1, '#c98a2a', MAT.blinkL); return m; };
// the racers: little open roadsters with a big-headed driver
function roadster(helmet, scarf, shape = 0) {
  const m = new Mesh(), P = MAT.paint, W = '#ffffff';
  wheels(m, 1.02, .42, [-1.25, 1.2]);
  m.box(0, .32, 0, 1.72, .42, 3.7, W, P, [.04, .1, .1]);
  m.box(0, .72, 1.12, 1.34, .3, 1.5, W, P, [.16, .34, 0]);           // bonnet
  m.box(0, .72, -1.28, 1.5, shape === 1 ? .46 : .36, 1.06, W, P, [.18, 0, .34]);      // tail
  for (const s of [-1, 1]) { m.box(s * .84, .6, 1.2, .42, .34, 1.1, W, P, [.08, .25, .25]); m.box(s * .84, .6, -1.25, .42, .36, 1.16, W, P, [.08, .25, .25]); m.box(s * .74, .7, -.1, .16, .24, 1.3, '#d9d9d9', P); }
  m.box(0, .735, 1.1, .34, .32, 1.52, CREAM, 8, [0, .34, 0]); m.box(0, .735, -1.28, .34, shape === 1 ? .48 : .38, 1.08, CREAM, 8, [0, 0, .34]); // stripe
  m.box(0, .5, -.1, 1.2, .24, 1.1, '#5b3350');                          // seat
  m.box(0, 1.0, .5, 1.2, .4, .08, GLASS, 8, [.12, 0, 0]);
  m.box(0, .34, -1.9, 1.5, .16, .16, CHROME); m.box(0, .34, 1.9, 1.5, .16, .16, CHROME);
  for (const s of [-1, 1]) { m.tube(s * .62, .68, -1.84, .17, .17, .1, '#ff4d4d', MAT.brake, 'z', 8); m.tube(s * .55, .72, 1.84, .17, .17, .1, '#fff3b8', MAT.glow, 'z', 8); m.tube(s * .34, .3, -2.05, .1, .1, .3, '#9a8fa6', 8, 'z', 6); }
  if (shape === 0) { m.tube(0, .88, -1.98, .36, .36, .22, TYRE, 8, 'z', 10); m.tube(0, .88, -2.02, .17, .17, .06, CHROME, 8, 'z', 8); }   // spare wheel
  if (shape === 2) { m.box(-.55, .95, -1.5, .1, .35, .2, '#d9d9d9', P); m.box(.55, .95, -1.5, .1, .35, .2, '#d9d9d9', P); m.box(0, 1.26, -1.55, 1.7, .1, .42, W, P); }  // wing
  m.box(0, .8, -.25, .66, .5, .42, scarf, 8, [.1, 0, 0]); m.ball(0, 1.58, -.2, .42, helmet, 8, .95); m.box(0, 1.46, .1, .5, .2, .2, '#3a2746'); m.box(0, 1.2, -.24, .5, .14, .46, scarf);
  return m.done();
}
function scarfMesh(col) { const m = new Mesh(); m.box(0, -.07, -.3, .22, .14, .6, col); return m.done(); }
function hatch(kind) {
  const m = new Mesh(), P = MAT.paint, W = '#ffffff', taxi = kind === 'taxi', l = taxi ? 4.3 : 3.9; wheels(m, .98, .4, [-l * .31, l * .31], .36);
  m.box(0, .3, 0, 1.86, .62, l, W, P, [.05, .1, .05]); m.box(0, .92, taxi ? -.1 : -.35, 1.66, .62, taxi ? 2.3 : 2.5, GLASS, 8, [.2, .5, taxi ? .4 : .2]); m.box(0, 1.5, taxi ? -.1 : -.5, 1.3, .1, taxi ? 1.5 : 1.8, W, P);
  lamps(m, .68, .58, -l / 2, l / 2); blinkers(m, .36, .6, -l / 2 - .01); m.box(0, .3, -l / 2 - .03, 1.7, .18, .1, '#5a4565'); m.box(0, .5, -l / 2 - .02, .5, .18, .08, '#ffd02e');
  if (taxi) m.box(0, 1.6, -.1, .6, .24, .26, '#fff3b8', MAT.glow); return m.done();
}
function van() { const m = new Mesh(), P = MAT.paint, W = '#ffffff'; wheels(m, 1.06, .42, [-1.5, 1.55], .38); m.box(0, .36, -.45, 2.06, 1.75, 4, W, P, [.06, 0, 0]); m.box(0, .36, 2, 2, .7, .95, W, P, [.06, .2, 0]); m.box(0, 1.06, 1.85, 1.9, .8, .75, GLASS, 8, [.1, .5, 0]); for (const s of [-.5, .5]) m.box(s, 1.25, -2.46, .8, .55, .06, '#4a5f86'); m.box(0, .5, -2.47, .08, 1.5, .06, '#8d7a98'); lamps(m, .84, .62, -2.5, 2.48); blinkers(m, .5, .66, -2.5); m.box(0, .3, -2.52, 2, .18, .12, '#5a4565'); return m.done(); }
function pickup() { const m = new Mesh(), P = MAT.paint, W = '#ffffff'; wheels(m, 1.02, .46, [-1.45, 1.5], .4); m.box(0, .42, 0, 1.94, .6, 4.8, W, P, [.04, .1, 0]); m.box(0, 1.02, .55, 1.74, .68, 1.6, GLASS, 8, [.18, .45, .1]); m.box(0, 1.66, .42, 1.36, .1, 1.05, W, P); for (const s of [-1, 1]) m.box(s * .88, 1, -1.35, .14, .22, 2, W, P); m.box(0, 1.0, -1.2, 1.3, .5, 1.2, '#f2c14e'); m.box(0, 1.02, -1.25, 1.34, .1, .2, '#b07a2a'); lamps(m, .76, .64, -2.42, 2.42); blinkers(m, .44, .66, -2.43); return m.done(); }
function truck() { const m = new Mesh(), P = MAT.paint, W = '#ffffff'; wheels(m, 1.2, .5, [-3.3, -2.2, 3.2], .44); m.box(0, .5, 3.45, 2.3, 1.9, 1.9, W, P, [.1, .3, 0]); m.box(0, 1.5, 4.18, 2, .7, .3, GLASS, 8, [.1, .2, 0]); m.box(0, .55, -1, 2.5, 2.65, 7, CREAM); m.box(0, 1.5, -1, 2.56, .7, 7.02, W, P); m.box(0, .8, -4.52, 2.1, 2.1, .06, '#efe3cf'); m.box(0, 1.5, -4.54, 2.1, .7, .08, W, P); m.box(0, .8, -4.56, .08, 2.1, .06, '#8d7a98'); lamps(m, 1, .45, -4.55, 4.4); blinkers(m, .6, .47, -4.56); return m.done(); }
function bus() { const m = new Mesh(), P = MAT.paint, W = '#ffffff'; wheels(m, 1.2, .48, [-3, 3.2], .4); m.box(0, .4, 0, 2.5, 2.9, 10, W, P, [.1, .1, .1]); m.box(0, 1.5, 0, 2.54, .8, 9.2, '#ffe9a0', MAT.window); m.box(0, 1.6, -5.0, 1.9, .9, .1, '#ffe9a0', MAT.window); m.box(0, 1.35, 4.98, 2.1, 1.1, .1, GLASS); m.box(0, 2.62, -5, 1.3, .34, .12, '#ffd02e', MAT.glow); lamps(m, 1, .6, -5.03, 5.03); return m.done(); }
function tractor() { const m = new Mesh(), P = MAT.paint, W = '#ffffff'; for (const s of [-1, 1]) { m.tube(s * 1.1 - (s > 0 ? .5 : 0), .85, -1, .85, .85, .5, TYRE, 8, 'x', 12); m.tube(s * 1.1 - .04, .85, -1, .4, .4, .08, '#ffd02e', 8, 'x', 8); m.tube(s * .95 - (s > 0 ? .34 : 0), .5, 1.5, .5, .5, .34, TYRE, 8, 'x', 10); } m.box(0, .8, .9, 1, .8, 2.3, W, P, [.06, .1, 0]); m.box(0, .8, -1, 1.3, .6, 1.3, W, P); m.box(0, 1.4, -1, .5, .7, .4, '#4a7fd0', 8, [.06, 0, 0]); m.ball(0, 2.35, -1, .36, '#f6c79a'); m.tube(0, 2.5, -1, .62, .62, .08, '#f2c14e', 8, 'y', 10); m.tube(0, 2.58, -1, .36, .3, .24, '#f2c14e'); m.tube(.3, 1.6, 1.2, .08, .08, .8, '#5a4565', 8, 'y', 6); m.box(0, .7, -2, 1.9, .7, .8, '#f2c14e'); for (const s of [-1, 1]) m.box(s * .8, 1.1, -2.42, .3, .28, .08, '#ff4d4d', MAT.brake); m.box(0, .8, -2.43, .6, .5, .06, '#ff8a3c'); return m.done(); }
function dogMesh(open) { const m = new Mesh(), c = '#c98447'; m.box(0, .34, 0, .36, .36, .9, c); m.box(0, .58, .52, .36, .36, .4, c); m.box(0, .58, .76, .2, .18, .2, CREAM); m.box(0, .66, .88, .1, .08, .06, INK); for (const s of [-1, 1]) { m.box(s * .2, .66, .48, .08, .3, .2, '#8a5230'); m.box(s * .12, 0, .32 + s * open * .2, .12, .36, .12, c); m.box(s * .12, 0, -.34 - s * open * .2, .12, .36, .12, CREAM); } m.box(0, .62, -.52, .1, .34, .1, CREAM); m.box(0, .6, .36, .4, .08, .1, '#ff4d4d'); return m.done(); }
function shadowMesh() { const m = new Mesh(); m.quad([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], '#3a2c48', MAT.glow); return m.done(); }
const PAINTS = ['#ff4d4d', '#3f9bff', '#ffb52e', '#58c84a', '#ff86c8', '#9a6bff', '#26c4bd', '#ff7d2e', '#e9e3ee', '#a5d93a', '#4a62e0', '#c9416f'];
const HUES = ['#e8745a', '#6fa7dd', '#f0d9a0', '#8cc08a', '#b99ad8', '#e4e0e8'];
const MODELS = {};
function buildModels() {
  const S = ['#ffd02e', '#fff8ea', '#ff4d4d', '#3f9bff', '#58c84a', '#fff8ea', '#ffb52e', '#9a6bff', '#26c4bd', '#ff86c8', '#ffd02e', '#fff8ea'];
  MODELS.cars = PAINTS.map((_, i) => roadster(i ? S[i] : CREAM, i ? pickOf(['#fff8ea', '#ffd02e', '#ff86c8']) : '#ffd02e', i ? i % 3 : 0)); MODELS.scarf = scarfMesh('#ffd02e');
  Object.assign(MODELS, { hatch: hatch('hatch'), taxi: hatch('taxi'), van: van(), pickup: pickup(), truck: truck(), bus: bus(), tractor: tractor(), dog: [dogMesh(1), dogMesh(-1)], shadow: shadowMesh() });
}
