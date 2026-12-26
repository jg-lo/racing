// The driving. No drawing in here.
// The engine is always on. You steer, and one button brakes. Brake while turning and the car slides.
const CAR = {
  top: 220, pull: 1.15,                     // top speed, and how eagerly it gets there
  steer: 2.65, slideSteer: 3.8, answer: 15, // turning in radians a second, and how fast the wheel answers
  grip: 9, slideGrip: 4.6, regrip: 6,     // how fast sideways speed is caught
  keep: .8,                                 // share of caught sideways speed that turns into forward speed
  brake: 250, slideDrag: 60,
  charge: .42, kick: 62, kickTime: .75,     // seconds of real sliding for a kick, and what the kick is worth
  grass: .5, r: 10,
};
const START = nearest(820, 1085);
const rand = (a = 1, b = 0) => b + Math.random() * (a - b);
const blankInput = () => ({ steer: 0, slide: false });
let G = null;

function newCar(n = 0) {
  const p = PATH[(START - 8 - n * 8 + PATH.length) % PATH.length];
  return { x: p.x, y: p.y, vx: 0, vy: 0, a: p.a, w: 0, grip: CAR.grip, steer: 0, slip: 0, speed: 0, sliding: false, charge: 0, kick: 0, off: false, i: nearest(p.x, p.y), run: -8, hit: 0 };
}
function newRace(demo) {
  G = { demo, car: newCar(), state: demo ? 'race' : 'grid', st: demo ? 0 : .9, time: 0, lap: 0, lapAt: 0, laps: [], excite: 0, shake: 0, stop: 0, fx: [], ev: [], best: Infinity };
  return G;
}
const ev = (n, ...a) => { G.ev.push([n, ...a]); };

function drive(c, inp, dt) {
  const N = PATH.length;
  c.off = away(c.x, c.y) > TRACK.road + 3;
  let fx = Math.cos(c.a), fy = Math.sin(c.a), f = c.vx * fx + c.vy * fy, s = -c.vx * fy + c.vy * fx;
  const turning = Math.abs(inp.steer) > .15, was = c.sliding;
  c.sliding = inp.slide && f > 60 && (turning || Math.abs(s) > 22);
  if (c.sliding && !was) { c.charge = 0; ev('slide'); }
  // steering: less at a crawl, a lot less flat out unless it slides
  const roll = clamp(f / 70, -1, 1), rate = c.sliding ? CAR.slideSteer : CAR.steer;
  c.w += (inp.steer * rate * roll * (1 - (c.sliding ? .08 : .4) * clamp(f / CAR.top, 0, 1) ** 2) - c.w) * (1 - Math.exp(-CAR.answer * dt));
  c.a = turn(c.a + c.w * dt);
  // engine and brake
  const top = CAR.top * (c.off ? CAR.grass : 1) + (c.kick > 0 ? CAR.kick : 0);
  fx = Math.cos(c.a); fy = Math.sin(c.a); f = c.vx * fx + c.vy * fy; s = -c.vx * fy + c.vy * fx;
  if (inp.slide && !c.sliding) f = f > 0 ? Math.max(0, f - CAR.brake * dt) : Math.max(-45, f - 90 * dt); // held at a standstill, it backs up
  else {
    const k = f > top ? (c.off ? 3.4 : 1.3) : CAR.pull * (c.kick > 0 ? 3.2 : f < 90 ? 1.6 : 1);
    f += (top - f) * (1 - Math.exp(-k * dt));
    if (c.sliding) f -= CAR.slideDrag * dt;
  }
  // tyres: let go at once, bite back over a moment
  const want = c.sliding ? CAR.slideGrip : CAR.grip * (c.off ? .6 : 1);
  c.grip += (want - c.grip) * (1 - Math.exp(-(want < c.grip ? 18 : CAR.regrip) * dt));
  const s2 = s * Math.exp(-c.grip * dt), total = hyp(f, s);
  if (f > 0) f += (Math.sqrt(Math.max(0, total * total - s2 * s2)) - f) * CAR.keep;
  s = s2;
  c.slip = s; c.vx = fx * f - fy * s; c.vy = fy * f + fx * s; c.speed = hyp(c.vx, c.vy);
  // a good slide earns a kick when you let go
  if (c.sliding && !c.off && Math.abs(s) > 45) { const b = c.charge; c.charge = Math.min(1, b + dt / CAR.charge); if (b < 1 && c.charge === 1) ev('ready'); }
  if (!c.sliding && c.charge) { if (c.charge === 1 && !c.off) { c.kick = CAR.kickTime; ev('kick'); } c.charge = 0; }
  c.kick = Math.max(0, c.kick - dt);
  c.x += c.vx * dt; c.y += c.vy * dt;
  // the fence: scrape along it, never stick to it
  const d = away(c.x, c.y), lim = TRACK.verge - CAR.r; c.hit = Math.max(0, c.hit - dt);
  if (d > lim) {
    let nx = away(c.x + 3, c.y) - away(c.x - 3, c.y), ny = away(c.x, c.y + 3) - away(c.x, c.y - 3); const m = hyp(nx, ny) || 1; nx /= m; ny /= m;
    c.x -= nx * (d - lim); c.y -= ny * (d - lim);
    const into = c.vx * nx + c.vy * ny;
    if (into > 0) {
      c.vx -= nx * into * 1.35; c.vy -= ny * into * 1.35;
      const loss = 1 - clamp(into / 320, 0, .45); c.vx *= loss; c.vy *= loss;
      const along = Math.atan2(c.vy, c.vx), off = turn(along - c.a); if (Math.abs(off) < 2) c.a = turn(c.a + off * clamp(into / 160, 0, .55));
      if (into > 28 && c.hit <= 0) { c.hit = .25; c.charge = 0; c.kick = 0; ev('wall', clamp(into / 170, .15, 1), nx, ny); }
    }
  }
  // progress along the line, counted both ways so nobody gains by turning round
  const j = nearest(c.x, c.y, c.i); let q = j - c.i; if (q > N / 2) q -= N; if (q < -N / 2) q += N;
  c.i = j; c.run += q;
}

function tick(dt, inp) {
  const c = G.car; G.st -= dt;
  G.shake = Math.max(0, G.shake - 22 * dt); G.excite = Math.max(0, G.excite - .45 * dt);
  if (G.state === 'grid') { c.steer = inp.steer; if (G.st <= 0) { G.state = 'race'; ev('go'); } }
  else if (G.stop > 0) G.stop -= dt;
  else {
    if (G.state === 'race') G.time += dt;
    const use = G.demo || G.state === 'done' ? autopilot(c) : inp;
    c.steer += (use.steer - c.steer) * (1 - Math.exp(-18 * dt));
    drive(c, use, dt);
    if (G.state === 'race' && c.run >= PATH.length * (G.lap + 1)) {
      const t = G.time - G.lapAt; G.lapAt = G.time; G.lap++; G.laps.push(t); G.excite = 1;
      if (G.demo) { G.laps.length = 0; } else if (G.lap >= TRACK.laps) { G.state = 'done'; G.st = 1.2; ev('finish'); } else ev('lap', t);
    }
    if (G.state === 'done' && G.st <= 0 && !G.shown) { G.shown = true; ev('result'); }
    dust(c, dt);
  }
  for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 3 * dt; f.vy *= 1 - 3 * dt; f.z += f.vz * dt; f.vz -= (f.g || 0) * dt; if (f.z < 0) { f.z = 0; f.vz = 0; } f.l -= dt; }
  G.fx = G.fx.filter(f => f.l > 0);
}

// Particles say what the car is doing. art.js picks the colours.
const puff = (kind, x, y, vx, vy, z = 1, vz = 14, l = .5, r = 2, g = 0) => { if (G.fx.length < 220) G.fx.push({ kind, x, y, vx, vy, z, vz, l, m: l, r, g }); };
let puffT = 0;
function dust(c, dt) {
  const amount = Math.abs(c.slip) / 55 + (c.off ? c.speed / 120 : 0) + c.speed / 900 + (c.kick > .35 ? 1.2 : 0);
  puffT += amount * dt * 58;
  while (puffT > 1) {
    puffT -= 1; const s = Math.random() < .5 ? -7 : 7, bx = c.x - Math.cos(c.a) * 12 - Math.sin(c.a) * s, by = c.y - Math.sin(c.a) * 12 + Math.cos(c.a) * s;
    puff(c.kick > .35 ? 'fire' : c.charge === 1 ? 'gold' : c.off ? 'grass' : 'dust', bx + rand(2, -2), by + rand(2, -2), c.vx * .12 + rand(14, -14), c.vy * .12 + rand(14, -14), 1, rand(20, 8), rand(.6, .3), rand(3.6, 1.8));
  }
}

/* ---- a driver for the menu's backdrop ---- */
// It has the same car and the same two controls as you.
function autopilot(c, skill = 1) {
  const N = PATH.length, v = Math.max(60, c.speed), ahead = PATH[(c.i + Math.round((26 + v * .3) / PATH.step)) % N];
  const want = turn(Math.atan2(ahead.y - c.y, ahead.x - c.x) - c.a), drift = c.speed > 40 ? turn(Math.atan2(c.vy, c.vx) - c.a) : 0;
  let sharp = 0; for (let k = 4; k < 24; k++) { const b = PATH[(c.i + k) % N].bend; if (Math.abs(b) > Math.abs(sharp)) sharp = b; }
  const slide = skill > .5 && v > 130 && Math.abs(sharp) > 1 / 98 && Math.abs(want) > .3 && Math.sign(want) === Math.sign(sharp) || (c.sliding && Math.abs(want) > .16 && c.charge < 1);
  return { steer: clamp(want * 3.2 + drift * .25, -1, 1), slide };
}
