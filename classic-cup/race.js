// The race: one car model for everybody, seven rivals who drive it with the same pedals as you, and contact.
const CAR = {
  pull: 15, brake: 25, coast: 2.2,     // engine, brakes and engine braking, in m/s²
  turn: 2.3, bite: 9,                  // how fast the nose comes round when slow, and how firmly the tyres pull the car into line
  grass: 9, grassDrag: 9,              // grip and drag off the road
  tow: .055,                           // how much of the air a car in front takes off you
  self: 1.5,                           // how strongly the car straightens itself when you let go of the wheel
  wide: .95,
};
const STEP = 1 / 120, LAPS = 2, FIELD = 8;
const NAMES = ['You', 'Dot', 'Basil', 'Mo', 'Olga', 'Rex', 'Tilly', 'Gus'];
const CLASS = { easy: [.4, .66], normal: [.58, .8], hard: [.74, .94] }; // how much of the grip the slowest and fastest rival dare to use
const rnd = (a, b) => a + Math.random() * (b - a);
function newCar(i, slot) {
  const k = Track.at(-5 - slot * 4), side = slot % 2 ? -2.5 : 2.5;
  return { id: i, name: NAMES[i], x: Track.x[k] + Track.RX[k] * side, z: Track.z[k] + Track.RZ[k] * side, h: Track.H[k], vx: 0, vz: 0, w: 0, v: 0, vl: 0, steer: 0, want: 0, gas: 0, stop: 0, i: k, prog: k - Track.n, lap: 0, off: side, lapStart: 0, laps: [], done: 0, slide: 0, grass: false, tow: 0, place: slot + 1, hit: 0, wrong: 0, stuck: 0, brain: null, gear: 1, rev: 0, shift: 0, sec: 0, splits: [], lost: 0, fade: 0 };
}
function newRace(cls = 'normal', slot = FIELD - 1) {
  const mix = [...Array(FIELD - 1).keys()].sort(() => Math.random() - .5); // the quick ones are spread about the grid
  const cars = [], [lo, hi] = CLASS[cls]; let s = 0; for (let i = 0; i < FIELD; i++) { let q; if (i === 0) q = slot; else { q = s === slot ? ++s : s; s++; } const c = newCar(i, q); cars.push(c); if (i) { const u = mix[i - 1] / (FIELD - 2); c.brain = pilot(lerp(lo, hi, u)); } }
  return { cls, cars, me: cars[0], t: 0, go: false, events: [], order: [...cars].sort((a, b) => b.prog - a.prog) };
}
const plans = {};
function pilot(nerve) { const key = nerve.toFixed(2); return { nerve, plan: plans[key] ||= Track.speeds(GRIP * .93 * nerve, 19 * Math.min(1, nerve)), lane: 0, t: Math.random() * .2, wob: rnd(0, 9), slip: rnd(4, 14), late: 0 }; }

// five gears: where each one tops out, as a share of top speed
const GEARS = [0, .2, .37, .55, .76, 1.06];
function gearbox(c, dt) { const u = clamp(Math.abs(c.v) / TOP, 0, 1.05); let g = c.gear || 1; if (c.shift > 0) c.shift -= dt; else { if (g < 5 && u > GEARS[g] * .97) { g++; c.shift = .13; c.up = true; } else if (g > 1 && u < GEARS[g - 1] * .8) { g--; c.shift = .1; c.up = false; } } c.gear = g; const lo = GEARS[g - 1] * .5, r = clamp((u - lo) / (GEARS[g] - lo), 0, 1); c.rev += ((c.shift > 0 && c.up ? r * .8 : r) - c.rev) * Math.min(1, 14 * dt); }
const COBBLES = i => Track.zone[i] === 'town';
function drive(c, dt, G) {
  const k = c.i, s = Math.sin(c.h), q = Math.cos(c.h); let vf = c.vx * s + c.vz * q, vl = -c.vx * q + c.vz * s; // forward, and sideways to the right
  gearbox(c, dt); c.grass = Math.abs(c.off) > HALF + KERB; c.kerb = !c.grass && Math.abs(c.off) > HALF - .1; const sp = Math.abs(vf), air = TOP * (1 + c.tow * CAR.tow);
  // tyres share their grip between stopping and turning, and give a little less once they let go
  const use = Math.max(c.stop * .5, c.gas * .3 * (1 - sp / air)), grip = (c.grass ? CAR.grass : GRIP * (COBBLES(k) ? .93 : 1)) * Math.sqrt(1 - use * use) * 1.06 * (c.slide > .3 ? .93 : 1);
  // pedals
  let a = 0; if (c.gas > 0) a += CAR.pull * c.gas * (vf < 0 ? 2 : (1 - (vf / air) ** 2) * (.86 + .24 * Math.sin(c.rev * 2.6))) * (c.shift > 0 && c.up ? .3 : 1) * (c.grass ? .62 : 1);
  if (c.stop > 0) a -= vf > .5 ? CAR.brake * c.stop * (c.grass ? .45 : 1) : vf > -9 ? 7 * c.stop : 0; if (!c.gas && !c.stop) a -= Math.sign(vf) * Math.min(sp / dt, CAR.coast + (c.gear < 4 ? 1 : 0)); if (c.grass) a -= Math.sign(vf) * Math.min(sp / dt, CAR.grassDrag * clamp(sp / 30, 0, 1.4)); a -= Track.G[k] * 6 * Math.cos(c.h - Track.H[k]);
  // steering: the faster you go the less the nose will turn. Braking into a bend helps it round
  const r = c.want - c.steer, rate = (c.want * c.steer < 0 || !c.want ? 9 : lerp(7, 4, clamp(c.v / 45, 0, 1))) * dt; c.steer += clamp(r, -rate, rate);
  const most = Math.min(CAR.turn * clamp(sp / 9, 0, 1), GRIP * (c.grass ? .45 : 1) * (1.34 + c.stop * .18) / Math.max(sp, 1)), slip = Math.atan2(vl, Math.max(4, sp));
  // in a slide, gas holds the tail out and lifting brings it back into line
  const hold = c.grass ? 1.2 : c.slide > .15 ? lerp(2.9, 1.7, c.gas) : 2.2, aim = -c.steer * most * (vf < -.5 ? -1 : 1) - slip * hold;
  const road = wrap(Track.H[Track.at(k + 3)] - c.h), help = vf > 8 && !c.grass && Math.abs(road) < .5 ? CAR.self * (1 - Math.abs(c.steer)) * road : 0; // hands off, the wheel settles back toward the road
  c.w += (aim + help - c.w) * Math.min(1, lerp(11, 7.5, clamp(sp / 50, 0, 1)) * dt); c.h = wrap(c.h + c.w * dt);
  const pull = clamp(-vl * CAR.bite, -grip, grip); vl += pull * dt; c.slide = clamp((Math.abs(vl) - 1.5) / 5, 0, 1); a -= Math.sign(vf) * Math.min(7, Math.abs(vl) * .5);
  vf += a * dt; const s2 = Math.sin(c.h), q2 = Math.cos(c.h); // the velocity stays put while the nose turns, which is where slides come from
  c.vx = vf * s - vl * q; c.vz = vf * q + vl * s; c.v = c.vx * s2 + c.vz * q2; c.vl = -c.vx * q2 + c.vz * s2; c.acc = a; c.side = pull; c.x += c.vx * dt; c.z += c.vz * dt;
  // where are we now
  const was = c.i; c.i = Track.find(c.x, c.z, c.i); let d = c.i - was; if (d > Track.n / 2) d -= Track.n; if (d < -Track.n / 2) d += Track.n; c.prog += d; c.off = Track.off(c.x, c.z, c.i); c.s = c.prog + clamp(Track.ahead(c.x, c.z, c.i) / Track.step, -1, 1);
  const wl = WALLS.left[c.i], wr = WALLS.right[c.i], lim = CAR.wide + .25; let over = 0, side = 0; if (c.off > wr - lim) { over = c.off - wr + lim; side = 1; } else if (c.off < -wl + lim) { over = -wl + lim - c.off; side = -1; }
  c.rub = Math.max(0, (c.rub || 0) - dt); if (over > 0) { const nx = -Track.RX[c.i] * side, nz = -Track.RZ[c.i] * side, into = -(c.vx * nx + c.vz * nz); c.x += nx * over; c.z += nz * over; if (into > 0) { c.vx += nx * into * 1.25; c.vz += nz * into * 1.25; const f = 1 - clamp(into * .017, 0, .32); c.vx *= f; c.vz *= f; const al = wrap(Track.H[c.i] - c.h); if (Math.abs(al) < 1.3) c.w += al * Math.min(3.4, into * .4); if (into > 2) G.events.push({ type: 'wall', c, v: into, side }); c.rub = .12; } }
  const along = Math.cos(c.h - Track.H[c.i]); c.wrong = along < -.3 && c.v > 4 ? c.wrong + dt : 0;
  // facing the wrong way or going nowhere for a while: you are put back on the road
  c.lost = G.t > 4 && !c.done && (along < .2 || Math.abs(c.v) < 3 && (c.gas || c.stop)) ? (c.lost || 0) + dt : 0; if (c.lost > (c.brain ? 3.5 : 4.5)) putBack(c, G);
  const sec = ((c.prog % Track.n) + Track.n) % Track.n / Track.n * 3 | 0; if (c.lap > 0 && !c.done && sec !== c.sec) { if (sec === (c.sec + 1) % 3 && sec) { c.splits[sec - 1] = G.t - c.lapStart; G.events.push({ type: 'split', c, n: sec - 1, t: c.splits[sec - 1] }); } c.sec = sec; }
  const lap = Math.floor(c.prog / Track.n); if (lap > c.lap - 1 && lap >= 0 && !c.done) { while (c.lap <= lap) { if (c.lap > 0) { const t = G.t - c.lapStart; c.laps.push(t); G.events.push({ type: 'lap', c, t, n: c.lap, splits: [...c.splits] }); } c.lapStart = G.t; c.splits = []; c.sec = 0; c.lap++; } if (c.lap > LAPS) { c.done = G.t; c.lap = LAPS; G.events.push({ type: 'done', c }); } }
}
function putBack(c, G) { const i = c.i; c.x = Track.x[i] + Track.RX[i] * Track.line[i]; c.z = Track.z[i] + Track.RZ[i] * Track.line[i]; c.h = Track.H[i]; c.vx = Math.sin(c.h) * 8; c.vz = Math.cos(c.h) * 8; c.v = 8; c.w = c.vl = c.lost = c.steer = 0; c.fade = 1.5; G.events.push({ type: 'back', c }); }
// A rival reads the road ahead and works the same pedals. It knows nothing about who is winning.
function think(G, c, dt) {
  const b = c.brain; b.t -= dt; const n = Track.n, here = c.s;
  if (b.t <= 0) { // ten times a second, look at the cars in front and choose which side to go
    b.t = .1; let lane = 0, block = 99; for (const o of G.cars) { if (o === c) continue; const d = (o.s - here) * Track.step; if (d > -3.5 && d < 7 + Math.max(0, c.v - o.v) * 1.5 && d < 34) { const gap = o.off - c.off; if (d > 3.6 && Math.abs(o.off - (Track.line[Track.at(c.i + 6)] + b.lane)) < 2.5 && d < block) { block = d; const left = o.off - 2.7, right = o.off + 2.7, can = x => Math.abs(x) < HALF - .7; lane = !can(right) || can(left) && Math.abs(left - c.off) < Math.abs(right - c.off) ? left : right; lane -= Track.line[Track.at(c.i + 6)]; b.slow = c.v > o.v && d < 7 && Math.abs(gap) < 1.9 ? o.v : 0; } else if (d <= 3.6 && Math.abs(gap) < 3.1 && block > 20) { lane = clamp(c.off - Math.sign(gap || 1) * .9, -HALF + .8, HALF - .8) - Track.line[Track.at(c.i + 6)]; } } } if (block > 90) b.slow = 0; b.goal = lane;
  }
  b.lane += clamp((b.goal || 0) - b.lane, -4.5 * dt, 4.5 * dt); const look = Math.round((5 + Math.max(0, c.v) * .3) / Track.step), j = Track.at(c.i + look), x = clamp(Track.line[j] + b.lane + Math.sin(G.t * .7 + b.wob) * .3, -HALF + .6, HALF - .6), tx = Track.x[j] + Track.RX[j] * x - c.x, tz = Track.z[j] + Track.RZ[j] * x - c.z;
  const e = wrap(Math.atan2(tx, tz) - Math.atan2(c.vx + Math.sin(c.h) * 3, c.vz + Math.cos(c.h) * 3)), need = 2 * Math.sin(e) * Math.max(c.v, 5) / Math.hypot(tx, tz); const most = Math.min(CAR.turn * clamp(c.v / 9, .15, 1), GRIP * 1.34 / Math.max(c.v, 1)); c.want = clamp(-need / most * 1.05, -1, 1);
  // now and then one brakes too late and has to gather it up. The slower ones do it more
  if ((b.slip -= dt) < 0) { b.slip = rnd(9, 26) * (.6 + b.nerve); b.late = rnd(.4, .9); } b.late = Math.max(0, b.late - dt);
  let v = (b.late ? 1.1 : 1) * b.plan[Track.at(c.i + Math.round(c.v * .06 / Track.step) + 1)] * (Math.abs(b.lane) > 1.5 ? .97 : 1); if (b.slow) v = Math.min(v, b.slow + 1); const d = v - c.v; c.gas = d > 0 ? clamp(d * .6 + .25, 0, 1) : 0; c.stop = d < -.6 ? clamp(-d * .35, .15, 1) : 0;
  if (c.v < 2 && G.t > 3) { c.stuck += dt; if (c.stuck > 1.2) { c.back = .9; c.stuck = 0; } } else c.stuck = 0; if (c.back > 0) { c.back -= dt; c.gas = 0; c.stop = 1; c.want = -c.want; }
}
// Two round bumpers on each car, and honest momentum
function contact(G) {
  const N = G.cars; for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) { const A = N[a], B = N[b]; if (A.fade > 0 || B.fade > 0 || Math.abs(A.x - B.x) > 5 || Math.abs(A.z - B.z) > 5) continue;
    for (const p of [1, -1]) for (const q of [1, -1]) { const ax = Math.sin(A.h) * p * 1.1, az = Math.cos(A.h) * p * 1.1, bx = Math.sin(B.h) * q * 1.1, bz = Math.cos(B.h) * q * 1.1; let dx = B.x + bx - A.x - ax, dz = B.z + bz - A.z - az; const d = Math.hypot(dx, dz) || .01, over = 2.02 - d; if (over <= 0) continue; dx /= d; dz /= d; A.x -= dx * over / 2; A.z -= dz * over / 2; B.x += dx * over / 2; B.z += dz * over / 2; const into = (A.vx - B.vx) * dx + (A.vz - B.vz) * dz; if (into <= 0) continue; const j = into * .62; A.vx -= dx * j; A.vz -= dz * j; B.vx += dx * j; B.vz += dz * j; A.w += clamp((az * dx - ax * dz) * -j * .06, -.5, .5); B.w += clamp((bz * dx - bx * dz) * j * .06, -.5, .5); if (into > 1.2) G.events.push({ type: 'hit', c: A, d: B, v: into }); } }
}
function step(G, dt = STEP) {
  if (!G.go) return; G.t += dt;
  for (const c of G.cars) { c.tow = 0; if (c.v > 30) for (const o of G.cars) { if (o === c) continue; const d = (o.s - c.s) * Track.step; if (d > 4 && d < 32 && Math.abs(o.off - c.off) < 1.8) c.tow = Math.max(c.tow, 1 - (d - 4) / 28); } if (c.brain) think(G, c, dt); drive(c, dt, G); }
  for (const c of G.cars) c.fade = Math.max(0, c.fade - dt);
  contact(G); G.order = [...G.cars].sort((a, b) => a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.s - a.s); G.order.forEach((c, i) => { c.place = i + 1; });
}
