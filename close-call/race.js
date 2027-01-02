// The race: driving, traffic, near misses, boost, crashes and rivals. Every racer, you included, runs on these numbers.
const CAR = {
  top: 62, boost: 86,         // metres a second, flat out and boosting
  pull: 27, kick: 34, drag: 9, // acceleration, boosting acceleration, and how fast extra speed bleeds off
  side: 13.5, bite: 11,       // sideways speed at full lock, and how quickly the tyres get there
  hold: 14, push: .17,        // what the tyres take in a bend for free, and how hard the rest throws you wide
  grass: 36, gravity: 30,
  burn: .3,                   // share of the bar used per second
  near: .15, closer: .24, wrong: .1, smash: .6, // boost for a near miss, a whisker, a second on the wrong side, taking a rival out
  long: 3.9, wide: 1.9,
};
const FIELD = 12, LEVELS = 8, STEP = 1 / 120;
const NAMES = ['You', 'Dot', 'Basil', 'Mo', 'Pip', 'Olga', 'Rex', 'Tilly', 'Gus', 'Ines', 'Kit', 'Ada'];
const KINDS = { // length, width, height
  hatch: [3.9, 1.9], van: [5, 2.1], truck: [9, 2.5], bus: [10, 2.5], tractor: [4.4, 2.2], taxi: [4.3, 1.9], pickup: [4.8, 2] };
const thrown = (k, v) => { const g = k * v * v; return -Math.sign(g) * Math.max(0, Math.abs(g) - CAR.hold) * CAR.push; }; // sideways drift in a bend: small flat out, big on boost
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0];

function newRacer(name, s, x) { return { name, s, x, y: 0, vy: 0, v: 0, vx: 0, steer: 0, want: 0, fire: false, brake: false, boost: .5, burning: false, chain: 0, chainT: 0, crash: 0, ghost: 0, shoved: 0, by: null, air: false, airT: 0, spin: [0, 0, 0], rot: [0, 0, 0], done: 0, misses: 0, best: 0, crashes: 0, smashes: 0, wrongT: 0, L: CAR.long, W: CAR.wide, racer: true, pace: 1, tx: x, hp: 0, yaw: 0 }; }

// Traffic is laid out once, before the start, by where you will roughly meet it. It never reacts to who is winning.
function layTraffic(level) {
  const T = [], rate = 1.3 + level * .11, V = 68; let e = 150;
  const put = (at, lane, kind) => {
    const inner = Math.abs(lane) < 3, u = lane > 0 ? (inner ? 27 : 22) : (inner ? -25 : -20); if (!kind) { const z = zoneAt(at); kind = inner ? pickOf(['hatch', 'hatch', 'pickup', z === 'city' ? 'taxi' : 'van']) : pickOf(['hatch', 'van', 'truck', z === 'city' ? 'bus' : z === 'farm' ? 'tractor' : 'pickup', z === 'city' ? 'taxi' : 'hatch']); }
    const [L, W] = KINDS[kind], s = at * (1 - u / V); if (T.some(o => o.lane === lane && Math.abs(o.s - s) < (o.L + L) / 2 + 9)) return;
    T.push({ kind, L, W, s, x: lane, lane, u, v: u, vx: 0, y: 0, hue: Math.random() * 6 | 0, hit: 0, rot: [0, 0, 0], spin: [0, 0, 0], vy: 0, seen: new Set(), blink: 0, turn: Math.random() < .1 + level * .02 && u > 0 && L < 6 ? rnd(4, 80) : 0, honk: 0 });
  };
  while (e < FINISH + 700) {
    const r = Math.random(), easy = e < 500;
    if (easy || r < .5) put(e, pickOf(Math.random() < .55 ? [1.8, 5.4] : [-1.8, -5.4]));
    else if (r < .66) { put(e, 1.8); put(e + rnd(-6, 6), 5.4); }                      // two abreast: go round on the wrong side, or squeeze by
    else if (r < .8) { put(e, 1.8); put(e + 45, 5.4); put(e + 90, 1.8); e += 70; }    // a slalom
    else if (r < .92) { put(e, 5.4); put(e + rnd(0, 12), -1.8); }                     // one each way, a slot between
    else { for (let i = 0; i < 3; i++) put(e + i * 24, -1.8); put(e + 20, 5.4); e += 30; } // a convoy coming at you
    e += (easy ? 85 : V / rate) * rnd(.65, 1.35);
  }
  return T;
}
function newRace(level) {
  const me = newRacer('You', 0, 1.8), cars = [me]; level = clamp(level, 1, LEVELS);
  for (let i = 1; i < FIELD; i++) {
    const q = (i - 1) / (FIELD - 2), c = newRacer(NAMES[i], 14 + i * 27, LANES[2 + i % 2]), sk = clamp(.02 + q * .45 + (i === FIELD - 1 ? .12 : 0) + (level - 1) * .068, 0, 1);
    c.brain = { nerve: sk, lift: lerp(.89, 1, clamp(sk * 1.3, 0, 1)), slop: lerp(.75, .12, sk), t: Math.random() * .2, err: 0, errT: 0, barge: rnd(.2, 1) * sk }; cars.push(c);
  }
  return { level, me, cars, traffic: layTraffic(level), t: 0, go: false, events: [], over: 0, order: [...cars].reverse() };
}
const say = (G, type, c, more) => G.events.push({ type, c, ...more });

function crash(G, c, other, push) {
  if (c.crash > 0 || c.ghost > 0 || c.done) return;
  c.crash = 1.25; c.crashes++; c.chain = 0; c.burning = false; c.vy = 7 + rnd(3); c.air = true; c.y = Math.max(c.y, .2); c.vx = clamp(push * 6 + c.vx * .4, -9, 9); c.v *= .74;
  c.spin = [rnd(5, 9), rnd(-7, 7), (push < 0 ? 1 : -1) * rnd(4, 8)]; say(G, 'crash', c, { d: other });
  if (c.shoved > 0 && c.by && !c.by.crash) { const b = c.by; b.smashes++; b.boost = Math.min(1, b.boost + CAR.smash); say(G, 'smash', b, { d: c }); }
  c.shoved = 0;
}
function respawn(G, c) {
  let best = LANES[2], far = -1; for (const x of [1.8, 5.4, -1.8, -5.4]) { let gap = 200; for (const t of G.traffic) if (Math.abs(t.x - x) < 2.4 && t.s > c.s - 8) gap = Math.min(gap, (t.s - c.s) / (40 - t.v)*40); gap -= Math.abs(x - c.x) * 2 + (x < 0 ? 25 : 0); if (gap > far) { far = gap; best = x; } }
  Object.assign(c, { crash: 0, ghost: 1.5, x: best, tx: best, y: 0, vy: 0, vx: 0, v: 40, air: false, rot: [0, 0, 0], spin: [0, 0, 0], steer: 0, boost: Math.max(c.boost, .2) }); say(G, 'back', c);
}
function drive(G, c, dt) {
  const k = Road.bend(c.s);
  if (c.crash > 0) { // a tumble: brief, loud, then straight back in
    c.crash -= dt; c.v *= 1 - .55 * dt; c.vx *= 1 - 1.5 * dt; c.s += c.v * dt; c.x = clamp(c.x + c.vx * dt, -WALL, WALL); c.vy -= CAR.gravity * dt; c.y += c.vy * dt;
    for (let i = 0; i < 3; i++) c.rot[i] += c.spin[i] * dt;
    if (c.y < 0) { c.y = 0; if (c.vy < -3) say(G, 'thud', c); c.vy = Math.abs(c.vy) * .45; for (let i = 0; i < 3; i++) c.spin[i] *= .7; }
    if (c.crash <= 0) respawn(G, c); return;
  }
  c.ghost = Math.max(0, c.ghost - dt); c.shoved = Math.max(0, c.shoved - dt); if (c.chainT > 0 && (c.chainT -= dt) <= 0) { if (c.chain > 1) say(G, 'chain', c, { n: c.chain }); c.chain = 0; }
  const off = Math.abs(c.x) > EDGE && !c.air, live = G.go && !c.done;
  // boost: hold to burn. It stops when the bar is empty
  if (c.burning ? !c.fire || c.boost <= 0 || !live : false) c.burning = false; else if (!c.burning && c.fire && c.boost > .07 && live) { c.burning = true; say(G, 'boost', c); }
  if (c.burning) { c.boost = Math.max(0, c.boost - CAR.burn * dt); if (!c.boost) { c.fire = false; c.burning = false; say(G, 'empty', c); } }
  let top = (c.burning ? CAR.boost : CAR.top * c.pace) * (c.done ? .6 : 1); if (off) top = Math.min(top, CAR.grass + (c.burning ? 14 : 0));
  if (G.go) { const a = c.burning ? CAR.kick : CAR.pull; if (c.brake && !off) c.v = Math.max(18, c.v - 38 * dt); else if (c.v < top) c.v = Math.min(top, c.v + a * (1.25 - c.v / top) * dt); else c.v = Math.max(top, c.v - (off ? 34 : CAR.drag) * dt); }
  // steering: quick hands, then tyres that take a moment to answer
  const q = c.want - c.steer, rate = (c.want * c.steer < 0 || !c.want ? 11 : 7.5) * dt; c.steer += clamp(q, -rate, rate);
  const grip = clamp(c.v / 26, 0, 1) * (c.air ? .35 : 1) * (c.shoved > .5 ? .35 : 1), push = thrown(k, c.v);
  const goal = c.steer * CAR.side * clamp(c.v / 26, 0, 1) + push; c.vx += (goal - c.vx) * Math.min(1, CAR.bite * grip * dt); c.slip = Math.abs(push) > 2 && c.steer * push < 0 && !c.air ? clamp((Math.abs(push) - 2) / 4, 0, 1) : 0;
  c.x += c.vx * dt; c.s += c.v * dt / (1 - c.x * k); // the inside of a bend really is shorter
  if (Math.abs(c.x) > WALL - c.W / 2) { const d = Math.sign(c.x), hit = c.vx * d; c.x = d * (WALL - c.W / 2); if (c.shoved > 0 && hit > 9) crash(G, c, null, -d); else { if (hit > 3) { say(G, 'wall', c, { v: hit, d }); c.v *= 1 - clamp(hit * .012, 0, .2); } c.vx = -d * hit * .35; } if (c.crash) return; }
  // crests throw you
  const slope = Road.grade(c.s) * c.v; if (c.air) { c.vy -= CAR.gravity * dt; c.y += (c.vy - slope) * dt; c.airT += dt; if (c.y <= 0) { c.y = 0; c.air = false; if (c.airT > .22) say(G, 'land', c, { v: c.airT }); } }
  else { const fall = (slope - (c.ps ?? slope)) / dt; if (fall < -CAR.gravity && c.v > 45) { c.air = true; c.airT = 0; c.vy = c.ps; c.y = .001; } } c.ps = slope;
  if (live && c.x < -.9 && c.x > -7.4) { c.boost = Math.min(1, c.boost + CAR.wrong * dt); c.wrongT += dt; } else c.wrongT = 0;
  if (!c.done && c.s >= FINISH) { c.done = G.t; c.place = 1 + G.cars.filter(o => o !== c && o.done).length; say(G, 'done', c); }
}
function award(G, c, t, gap) {
  const tight = gap < .55; c.chain++; c.chainT = 2.6; c.misses++; c.best = Math.max(c.best, c.chain); const gain = (tight ? CAR.closer : CAR.near) * Math.min(2, .8 + c.chain * .2), full = c.boost >= 1; c.boost = Math.min(1, c.boost + gain); say(G, 'near', c, { d: t, tight, side: Math.sign(t.x - c.x), n: c.chain, full });
}
function touchTraffic(G, c, dt) {
  if (c.crash > 0 || c.done) return;
  for (const t of G.traffic) {
    const ds = t.s - c.s; if (ds > 20 || ds < -20 || t.hit) continue; const len = (t.L + c.L) / 2, wid = (t.W + c.W) / 2 - .12, dx = t.x - c.x, rel = c.v - t.v;
    if (c.y > 1.9) continue;
    if (Math.abs(ds) < len && Math.abs(dx) < wid) {
      if (c.ghost > 0) continue; const in_ = wid - Math.abs(dx), d = Math.sign(dx) || 1, was = Math.abs(ds + rel * dt) >= len;
      if (in_ < .5 || !was && in_ < .8) { // a clip: sparks and a shove, not a wreck
        c.x -= d * in_; c.vx = -d * Math.max(4.5, Math.abs(c.vx) * .5); if (!(t.clipT > G.t)) { c.v *= .9; t.clipT = G.t + .5; t.nudge = d * 1.1; say(G, 'clip', c, { d: t, side: d }); } t.seen.add(c);
      } else { t.hit = G.t; t.spin = [rnd(-2, 2), rnd(-5, 5), d * rnd(1, 4)]; t.vy = t.L > 6 ? 1 : 6; t.v = t.v * .5 + c.v * (t.L > 6 ? .1 : .35); t.vx = d * (t.L > 6 ? 1 : rnd(4, 8)); crash(G, c, t, -d); return; }
    }
    // a near miss counts as your nose-to-tail clears theirs
    if (ds < 0 && ds + rel * dt * 1.5 >= -.01 && rel > 15 && !t.seen.has(c)) { t.seen.add(c); const gap = Math.abs(dx) - wid; if (gap < 1.5 && !c.ghost && c.v > 40) award(G, c, t, gap); }
  }
}
function touchRacers(G) {
  for (let i = 0; i < G.cars.length; i++) for (let j = i + 1; j < G.cars.length; j++) {
    let a = G.cars[i], b = G.cars[j]; const ds = b.s - a.s, dx = b.x - a.x; if (Math.abs(ds) > CAR.long || Math.abs(dx) > CAR.wide || a.crash > 0 || b.crash > 0 || a.ghost > 0 || b.ghost > 0 || a.done || b.done || Math.abs(a.y - b.y) > 1.4) continue;
    const iw = CAR.wide - Math.abs(dx), il = CAR.long - Math.abs(ds);
    if (iw < il * .8 || il > 1.6) { // door to door: whoever leans in harder wins
      const d = Math.sign(dx) || 1, hit = (a.vx - b.vx) * d; a.x -= d * iw / 2; b.x += d * iw / 2;
      if (hit > .5) { const A = a.burning ? 1.35 : 1, B = b.burning ? 1.35 : 1, pa = Math.max(0, a.vx * d), pb = Math.max(0, -b.vx * d), base = 3.5; const ga = (base + pb * .9) * B / A * (pa > pb ? .35 : 1), gb = (base + pa * .9) * A / B * (pb > pa ? .35 : 1);
        a.vx = -d * ga; b.vx = d * gb; if (pa >= pb) { b.shoved = 1.5; b.by = a; } else { a.shoved = 1.5; a.by = b; } if (hit > 3) say(G, 'bump', a, { d: b, v: hit }); }
    } else { const back = ds > 0 ? a : b, front = ds > 0 ? b : a; if (back.v > front.v) { const v = back.v - front.v; back.v = front.v - 1; front.v += Math.min(6, v * .5); front.vx += (Math.sign(front.x - back.x) || 1) * Math.min(7, 1.5 + v * .35); front.shoved = 1.4; front.by = back; say(G, 'bump', back, { d: front, v: 3 + v * .4 }); } back.s -= il * .5; front.s += il * .5; }
  }
}
// A rival looks up the road, as you do, and picks a line. It never knows your keys, your boost or your place.
const LINES = [-7.4, -5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4, 7.5];
function think(G, c, dt) {
  const b = c.brain; b.t -= dt; if ((b.errT -= dt) <= 0) { b.errT = rnd(.6, 1.6); b.err = rnd(-1, 1) * b.slop; }
  if (b.t <= 0) {
    b.t = lerp(.26, .1, b.nerve); let best = 1e9, clear = 9; const k = Road.bend(c.s + c.v * .7);
    const shave = Math.random() < b.nerve * b.nerve, lines = shave ? [...LINES] : LINES; if (shave) for (const o of G.traffic) { const t = (o.s - c.s) / (c.v - o.v); if (t > .25 && t < 1.8) for (const e of [-1, 1]) { const x = o.x + e * ((o.W + c.W) / 2 + lerp(1.25, .7, b.nerve)); if (Math.abs(x) < 7.6) lines.push(x); } } // the brave ones aim to shave past
    for (const x of lines) {
      let cost = Math.abs(x - c.x) * .28 + Math.abs(x - c.tx) * .2 - x * k * 60 + (x < -1 ? lerp(5, .2, b.nerve) : 0) + (Math.abs(x) > 7 ? 2.2 : 0), soon = 9; const move = Math.abs(x - c.x) / (CAR.side * .8);
      for (const o of G.traffic) { const rel = c.v - o.v, t = (o.s - c.s - (o.L + c.L) / 2) / rel, out = (o.s - c.s + (o.L + c.L) / 2) / rel; if (out < 0 || t > 2.6) continue; const gap = Math.abs(o.x + (o.vx || 0) * t - x) - (o.W + c.W) / 2, lo = Math.min(x, c.x), hi = Math.max(x, c.x);
        if (gap < .25) { cost += 60 / (.25 + Math.max(0, t)); soon = Math.min(soon, t); } else if (gap < 1.3) cost += lerp(3, -2.2, b.nerve);
        if (t < move && o.x > lo - 1.9 && o.x < hi + 1.9) cost += 90; }
      for (const o of G.cars) if (o !== c && !o.crash) { const ds = o.s - c.s; if (ds > -4 && ds < 26 && Math.abs(o.x - x) < 2) cost += ds < 4 ? 8 * (1 - b.barge) + 1 : 3; }
      if (cost < best) { best = cost; c.tx = x; clear = soon; }
    }
    const twist = Math.abs(Road.bend(c.s + 50)) * 165; c.fire = c.boost > (c.fire ? .02 : lerp(.95, .4, b.nerve)) && clear > lerp(2.4, 1.1, b.nerve) && twist < lerp(.55, 1.1, b.nerve); c.brake = clear < .5 && b.nerve > .3; c.pace = b.lift - twist * (1 - b.nerve) * .05;
  }
  const k = Road.bend(c.s), need = (c.tx + b.err - c.x) * 2.6 - thrown(k, c.v); c.want = clamp(need / CAR.side, -1, 1);
}
function moveTraffic(G, dt) {
  for (const t of G.traffic) {
    if (t.hit) { t.vy -= CAR.gravity * dt; t.y = Math.max(0, t.y + t.vy * dt); if (!t.y) { t.vy = Math.abs(t.vy) * .3; for (let i = 0; i < 3; i++) t.spin[i] *= 1 - 3 * dt; } t.v *= 1 - 1.2 * dt; t.vx *= 1 - dt; for (let i = 0; i < 3; i++) t.rot[i] += t.spin[i] * dt; }
    else {
      if (t.nudge) { t.x += t.nudge * dt * 4; t.nudge *= 1 - 6 * dt; if (Math.abs(t.nudge) < .05) t.nudge = 0; } else if (!t.turn || G.t < t.turn) t.x += (t.lane - t.x) * 1.5 * dt;
      if (t.turn && G.t > t.turn - 1.3) { // it signals, then moves over
        if (!t.blink) { const to = t.lane > 3 ? 1.8 : 5.4; if (G.traffic.some(o => o !== t && Math.abs(o.lane - to) < 1 && Math.abs(o.s - t.s) < 24)) { t.turn += 3; continue; } t.blink = Math.sign(to - t.lane); t.to = to; }
        else if (G.t > t.turn) { const d = t.to - t.x; t.vx = clamp(d * 3, -3, 3); t.x += t.vx * dt; if (Math.abs(d) < .1) { t.lane = t.to; t.turn = t.blink = t.vx = 0; } }
      }
      let ahead = null, g = 30; for (const o of G.traffic) { const d = o.s - t.s; if (o !== t && o.v * t.v > 0 && Math.abs(o.x - t.x) < 1.5 && d * Math.sign(t.v) > 0 && Math.abs(d) < g) { g = Math.abs(d); ahead = o; } }
      const aim = ahead && g < 16 && Math.abs(ahead.v) < Math.abs(t.v) ? ahead.v : t.v; t.v += (aim - t.v) * 3 * dt;
    }
  }
}
let slowT = 0;
function step(G, dt = STEP) {
  if (G.go) G.t += dt; if ((slowT = (slowT + 1) % 4) === 0 || !G.go) moveTraffic(G, G.go ? dt * 4 : dt);
  for (const t of G.traffic) { t.s += t.v * dt; if (t.hit) t.x = clamp(t.x + t.vx * dt, -WALL + 1, WALL - 1); }
  for (const c of G.cars) { if (c.brain && !c.crash) think(G, c, dt); drive(G, c, dt); if (G.go) touchTraffic(G, c, dt); }
  touchRacers(G);
  G.order = [...G.cars].sort((a, b) => a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.s - a.s);
}
const placeOf = (G, c) => c.place || G.order.indexOf(c) + 1;
