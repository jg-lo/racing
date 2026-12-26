// The race: track, cars, bumps, rivals and the knockout. No drawing in here.
// World units are art pixels, time is in seconds.
const CAR = {
  top: 182, pull: 235,             // top speed, how hard it pulls from rest
  turn: 3.9, quick: 15,            // most turn per second, how fast the wheel answers
  grip: 430, slip: 40,             // sideways hold, and the sideways speed where the tail lets go
  lean: 1,                         // the furthest the tail comes round, in radians
  loose: 260, bite: 16,            // hold while sliding, and where the tyres bite again
  keep: .72, keepLoose: .5,        // share of scrubbed speed carried round the corner
  verge: .62,                      // top speed on the grass, as a share
  tow: 1.08,                      // top speed right behind another car
  boost: 1.42, shove: 430, burn: .75, // one boost: top speed, push, how long it lasts
  weight: 2,                       // how heavy a boosting car hits
  fill: 1.3, tanks: 3,             // boosts earned per second of full slide, most you can hold
  r: 7.5, arm: 6.5,                // two circles make the body: radius, and distance from the middle
};
const ROAD = 35, EDGE = 48;        // half width of the dirt, and of everything inside the bales
const STEP = 1 / 120, FIELD = 8;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/* ---- the track: a closed curve through these points, sampled every few pixels ---- */
const W = 800, H = 450;
const POINTS = [[300, 392], [420, 376], [545, 392], [680, 393], [735, 372], [747, 330], [727, 292], [680, 278], [622, 274], [583, 245], [580, 203], [612, 172], [676, 164], [732, 146], [748, 106], [726, 68], [670, 54], [560, 54], [482, 76], [448, 138], [426, 206], [366, 236], [306, 206], [284, 138], [246, 76], [176, 54], [100, 76], [58, 140], [74, 206], [122, 254], [142, 300], [156, 352], [212, 386]];
const TRACK = (() => {
  const P = POINTS, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    for (let k = 0; k < 40; k++) { const t = k / 40, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); raw.push([f(0), f(1)]); }
  }
  for (let r = 0; r < 260; r++) { const o = raw.map(p => [...p]), m = raw.length; for (let i = 0; i < m; i++) for (const q of [0, 1]) raw[i][q] = (o[(i + m - 1) % m][q] + o[i][q] * 2 + o[(i + 1) % m][q]) / 4; }
  const at = [0]; raw.forEach((p, i) => { const q = raw[(i + 1) % raw.length]; at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const len = at[raw.length], N = Math.round(len / 4), gap = len / N, x = [], y = [], tx = [], ty = [], bend = [];
  for (let i = 0, j = 0; i < N; i++) { const s = i * gap; while (at[j + 1] < s) j++; const t = (s - at[j]) / (at[j + 1] - at[j]), p = raw[j], q = raw[(j + 1) % raw.length]; x.push(p[0] + (q[0] - p[0]) * t); y.push(p[1] + (q[1] - p[1]) * t); }
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = x[b] - x[a], dy = y[b] - y[a], l = Math.hypot(dx, dy); tx.push(dx / l); ty.push(dy / l); }
  for (let i = 0; i < N; i++) { const a = (i + N - 4) % N, b = (i + 4) % N; bend.push(Math.asin(clamp(tx[a] * ty[b] - ty[a] * tx[b], -1, 1)) / (8 * gap)); }
  // the quick way round: pull a band tight inside the road
  const line = new Array(N).fill(0), lim = ROAD - 10;
  for (let r = 0; r < 3000; r++) for (let i = r % 2; i < N; i += 2) {
    const a = (i + N - 6) % N, b = (i + 6) % N, mx = (x[a] - ty[a] * line[a] + x[b] - ty[b] * line[b]) / 2 - x[i], my = (y[a] + tx[a] * line[a] + y[b] + tx[b] * line[b]) / 2 - y[i];
    line[i] = clamp(line[i] * .5 + (mx * -ty[i] + my * tx[i]) * .5, -lim, lim);
  }
  for (let r = 0; r < 40; r++) { const o = [...line]; for (let i = 0; i < N; i++) line[i] = (o[(i + N - 1) % N] + o[i] * 2 + o[(i + 1) % N]) / 4; }
  return { x, y, tx, ty, bend, line, N, gap, len };
})();
const spot = (s, off) => { const T = TRACK, f = ((s / T.gap) % T.N + T.N) % T.N, i = f | 0, j = (i + 1) % T.N, t = f - i, x = T.x[i] + (T.x[j] - T.x[i]) * t, y = T.y[i] + (T.y[j] - T.y[i]) * t; return [x - T.ty[i] * off, y + T.tx[i] * off, i]; };
const START = 40; // the line sits this far past the first point

/* ---- one car ---- */
const newCar = (name, slot) => {
  const [x, y, i] = spot(START - 26 - (slot >> 1) * 36 - (slot % 2) * 14, slot % 2 ? 14 : -14), a = Math.atan2(TRACK.ty[i], TRACK.tx[i]);
  return { name, x, y, a, vx: 0, vy: 0, wheel: 0, spin: 0, i, laps: -1, s: 0, off: 0, tank: 1, burn: 0, sliding: false, slip: 0, towed: 0, verge: false, out: false, steer: 0, gas: 1, want: false, bump: 0, hitBy: null };
};
function drive(c, dt, race) {
  const T = TRACK; let fx = Math.cos(c.a), fy = Math.sin(c.a), f = c.vx * fx + c.vy * fy;
  if (c.want && c.tank >= 1 && c.burn <= 0) { c.tank--; c.burn = CAR.burn; c.vx += fx * 34; c.vy += fy * 34; f += 34; race.say('boost', c); }
  c.want = false; c.burn = Math.max(0, c.burn - dt); c.bump = Math.max(0, c.bump - dt);
  // steering: needs a little speed, and a knock takes the wheel out of your hands for a moment
  c.wheel += (c.steer - c.wheel) * Math.min(1, CAR.quick * dt);
  const speed = Math.hypot(c.vx, c.vy);
  // the further the tail is out, the less more wheel does, so a held slide settles at an angle instead of spinning
  const out = Math.atan2(-c.vx * fy + c.vy * fx, Math.max(20, f)), deeper = c.wheel * out < 0 ? Math.max(.12, 1 - Math.abs(out) / CAR.lean) : 1;
  c.a = wrap(c.a + (c.wheel * deeper * CAR.turn * clamp(speed / 70, .25, 1) * (speed > CAR.top ? CAR.top / speed : 1) + c.spin) * dt);
  c.spin *= Math.exp(-4.5 * dt);
  fx = Math.cos(c.a); fy = Math.sin(c.a); f = c.vx * fx + c.vy * fy; let sd = -c.vx * fy + c.vy * fx;
  // tyres: they hold, then let go, then bite again
  if (Math.abs(sd) > CAR.slip) c.sliding = true; else if (Math.abs(sd) < CAR.bite) c.sliding = false;
  const hold = (c.sliding ? CAR.loose : CAR.grip) * (c.verge ? .7 : 1), was = Math.hypot(f, sd);
  sd -= clamp(sd, -hold * dt, hold * dt);
  const now = Math.hypot(f, sd); if (now > 1 && f > 0) f += (was - now) * (c.sliding ? CAR.keepLoose : CAR.keep);
  // engine
  const top = CAR.top * (c.verge && c.burn <= 0 ? CAR.verge : 1) * (1 + (CAR.tow - 1) * c.towed) * (c.burn > 0 ? CAR.boost : 1), push = c.burn > 0 ? CAR.shove : CAR.pull;
  f += f < top * c.gas ? push * (1 - Math.max(0, f) / top) * dt : (c.gas < 1 ? -90 : -(f - top) * (c.verge ? 3.2 : 1.7)) * dt;
  c.vx = fx * f - fy * sd; c.vy = fy * f + fx * sd; c.slip = sd;
  if (c.sliding && f > 60 && !c.verge) { const b = c.tank | 0; c.tank = Math.min(CAR.tanks, c.tank + CAR.fill * clamp(Math.abs(sd) / 90, 0, 1) * dt); if ((c.tank | 0) > b) race.say('tank', c); }
  c.x += c.vx * dt; c.y += c.vy * dt;
  // where on the lap
  let best = 1e9, bi = c.i; for (let k = -9; k <= 9; k++) { const j = (c.i + k + T.N) % T.N, d = (c.x - T.x[j]) ** 2 + (c.y - T.y[j]) ** 2; if (d < best) { best = d; bi = j; } }
  const s0 = c.s; c.i = bi; const dx = c.x - T.x[bi], dy = c.y - T.y[bi]; c.off = -dx * T.ty[bi] + dy * T.tx[bi];
  c.s = ((bi * T.gap + dx * T.tx[bi] + dy * T.ty[bi] - START) % T.len + T.len) % T.len;
  if (c.s < s0 - T.len / 2) c.laps++; else if (c.s > s0 + T.len / 2) c.laps--;
  c.verge = Math.abs(c.off) > ROAD;
  // the bales
  const lim = EDGE - CAR.r; if (Math.abs(c.off) > lim) {
    const g = Math.sign(c.off), nx = -T.ty[bi] * g, ny = T.tx[bi] * g, v = c.vx * nx + c.vy * ny, o = Math.abs(c.off) - lim; c.x -= nx * o; c.y -= ny * o;
    if (v > 0) { c.vx -= nx * v * 1.45; c.vy -= ny * v * 1.45; const m = 1 - Math.min(.22, v / 700); c.vx *= m; c.vy *= m; if (v > 45) race.say('bale', c, v); }
    c.a += clamp(wrap(Math.atan2(T.ty[bi], T.tx[bi]) - c.a), -1, 1) * 5 * dt; // the bales turn the nose back along the road
  }
}
function collide(p, q, race) {
  if (Math.abs(p.x - q.x) > 30 || Math.abs(p.y - q.y) > 30) return;
  const pc = Math.cos(p.a) * CAR.arm, ps = Math.sin(p.a) * CAR.arm, qc = Math.cos(q.a) * CAR.arm, qs = Math.sin(q.a) * CAR.arm; let deep = 0, hit;
  for (const u of [-1, 1]) for (const w of [-1, 1]) { const dx = q.x + qc * w - p.x - pc * u, dy = q.y + qs * w - p.y - ps * u, d = Math.hypot(dx, dy) || .01, o = CAR.r * 2 - d; if (o > deep) { deep = o; hit = [dx / d, dy / d, u, w]; } }
  if (!hit) return;
  const [nx, ny, u, w] = hit, mp = p.burn > 0 ? CAR.weight : 1, mq = q.burn > 0 ? CAR.weight : 1, ip = 1 / mp, iq = 1 / mq, sum = ip + iq;
  p.x -= nx * deep * ip / sum; p.y -= ny * deep * ip / sum; q.x += nx * deep * iq / sum; q.y += ny * deep * iq / sum;
  const v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; if (v <= 0) return;
  const j = v * 1.55 / sum; p.vx -= nx * j * ip; p.vy -= ny * j * ip; q.vx += nx * j * iq; q.vy += ny * j * iq;
  // a hit away from the middle turns the car
  p.spin = clamp(p.spin - (pc * u * ny - ps * u * nx) * j * ip * .0075, -7, 7); q.spin = clamp(q.spin + (qc * w * ny - qs * w * nx) * j * iq * .0075, -7, 7);
  if (v > 22) { race.say('hit', p, v, q); p.bump = q.bump = .3; if (v > 40) { p.hitBy = [q, race.t]; q.hitBy = [p, race.t]; } }
}

/* ---- rivals: same car, same rules. They see where cars are, never which keys you press ---- */
const RIVALS = { // love of: barging, blocking, sliding, and how neat they are
  Bruno: [.9, .3, .5, .35], Mags: [.4, .3, .9, .55], Otto: [.2, .8, .3, .5], Pia: [.3, .4, .5, .8], Sid: [.8, .5, .8, .4], Lola: [.4, .6, .5, .65], Gus: [.5, .9, .3, .45], Dot: [.6, .2, .6, .75],
};
const RATE = { nerves: .4, first: 0, last: .68 }; // how much a weak driver lifts, and how good the first and last fields are
function think(c, race, dt) {
  const T = TRACK, b = c.brain, speed = Math.hypot(c.vx, c.vy); b.wait -= dt;
  if (b.wait <= 0) {
    b.wait = .1 + (1 - b.skill) * .12; b.slop += (race.rnd() * 2 - 1) * (1 - b.skill) * 9 - b.slop * .16;
    let best = 1e9; const near = race.cars.filter(o => o !== c && !o.out).map(o => { let g = o.s - c.s; if (g > T.len / 2) g -= T.len; if (g < -T.len / 2) g += T.len; return [o, g]; }).filter(([, g]) => g > -45 && g < 95);
    const base = spot(START + c.s + 48, 0)[2], line = T.line[base] * (.55 + b.skill * .45);
    for (const d of [0, -14, 14, -28, 28, -44, 44]) {
      const o = clamp(line + d, -ROAD + 7, ROAD - 7); let cost = Math.abs(o - line) * .5 + Math.abs(o - c.off) * .16 + Math.abs(o - b.lane) * .12;
      for (const [r, g] of near) {
        const side = Math.abs(r.off - o), close = speed - Math.hypot(r.vx, r.vy);
        if (g > 6 && side < 17) cost += (17 - side) * (1 - g / 100) * (close > -12 ? 2.4 : .8) * (1 - b.barge * .55);
        if (Math.abs(g) <= 24 && Math.sign(r.off - c.off) === Math.sign(o - c.off) && Math.abs(r.off - c.off) < Math.abs(o - c.off) + 15) cost += 13 * (1 - b.barge);
        if (g < -10 && close < 10) cost += side * .22 * b.block;
      }
      if (cost < best) { best = cost; b.lane = o; }
    }
    // when to spend a boost: a straight bit, someone to pass, someone to hit, or nearly out
    if (c.tank >= 1 && c.burn <= 0 && !c.verge) {
      let turn = 0; for (let k = 4; k < 34; k += 3) turn += Math.abs(T.bend[(c.i + k) % T.N]) / 10; const face = Math.abs(wrap(Math.atan2(T.ty[(c.i + 8) % T.N], T.tx[(c.i + 8) % T.N]) - c.a));
      const ahead = near.some(([r, g]) => g > 12 && g < 60), prey = near.some(([r, g]) => g > 8 && g < 46 && Math.abs(Math.atan2(r.y - c.y, r.x - c.x) - c.a) < .22), last = race.place(c) === race.left().length && T.len - c.s < 420;
      const good = turn < .0062 && face < .4; b.itch = good ? .25 + b.skill * .3 + (ahead ? .25 : 0) + (c.tank > 2 ? .3 : 0) + (last ? .4 : 0) : (prey ? b.barge * .22 : 0) + (last && turn < .012 ? .3 : 0) + (1 - b.skill) * .02;
      if (race.rnd() < b.itch * .5) c.want = true;
    }
  }
  const look = 26 + speed * .2, [x, y] = spot(START + c.s + look, clamp(b.lane + b.slop, -ROAD, ROAD)), e = wrap(Math.atan2(y - c.y, x - c.x) - c.a);
  let hard = 0; for (let k = 2; k < 24; k += 3) hard = Math.max(hard, Math.abs(T.bend[(c.i + k) % T.N])); // nervous drivers lift off for bends
  c.gas = c.burn > 0 ? 1 : 1 - (1 - b.skill) * RATE.nerves * clamp(hard * 50, 0, 1);
  c.steer = clamp(e * (3.2 + b.slide * 1.2) - c.spin * .12, -1, 1);
}

/* ---- the race: last over the line each lap is out ---- */
const LEVELS = 8;
function newRace(level = 1, seed = Math.random() * 1e9, me = 'You') {
  let r = seed % 2147483646 + 1 | 0; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
  const names = Object.keys(RIVALS), pick = []; while (pick.length < FIELD - 1) pick.push(names.splice(rnd() * names.length | 0, 1)[0]); const slot = Math.min(FIELD - 1, 3 + Math.floor((level - 1) * .6)); pick.splice(slot, 0, me); // each race you win starts you further back
  const race = {
    level, t: 0, go: false, lap: 1, over: false, events: [], cars: pick.map(newCar), rnd, bench: [],
    say(type, c, v, d) { race.events.push({ type, c, v, d, t: race.t }); },
    left: () => race.cars.filter(c => !c.out),
    order: () => race.left().sort((a, b) => b.laps + b.s / TRACK.len - a.laps - a.s / TRACK.len),
    place: c => c.out ? c.out : race.order().indexOf(c) + 1,
  };
  race.me = race.cars[slot]; const s0 = (level - 1) / (LEVELS - 1);
  for (const c of race.cars) { c.s = ((c.i * TRACK.gap - START) % TRACK.len + TRACK.len) % TRACK.len; if (c === race.me) continue; const [barge, block, slide, neat] = RIVALS[c.name]; c.brain = { barge, block, slide, skill: clamp(RATE.first + s0 * (RATE.last - RATE.first) + (neat - .55) * .5 + rnd() * .1, 0, 1), wait: rnd() * .1, slop: 0, lane: c.off, itch: 0 }; }
  return race;
}
function step(race, dt = STEP) {
  if (!race.go) return; race.t += dt; const on = race.left(), T = TRACK;
  for (const c of on) {
    if (c.brain) think(c, race, dt); let tow = 0;
    for (const o of on) if (o !== c) { const dx = o.x - c.x, dy = o.y - c.y, l = dx * Math.cos(c.a) + dy * Math.sin(c.a), w = Math.abs(dy * Math.cos(c.a) - dx * Math.sin(c.a)); if (l > 18 && l < 90 && w < 13) tow = Math.max(tow, 1 - Math.max(0, l - 50) / 40); }
    c.towed += (tow - c.towed) * dt * 4; drive(c, dt, race);
  }
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) collide(on[i], on[j], race);
  const home = on.filter(c => c.laps >= race.lap); 
  if (home.length && !race.first) { race.first = true; race.say('line', home[0]); }
  if (on.length > 1 && home.length >= on.length - 1) {
    const c = on.find(c => !home.includes(c)) || race.order()[on.length - 1]; c.out = on.length; c.gap = (T.len - c.s) / Math.max(60, Math.hypot(c.vx, c.vy)); race.bench.push(c); race.lap++; race.first = false; race.say('out', c);
    if (on.length === 2) { const w = race.left()[0]; race.over = true; race.winner = w; race.say('win', w); } else if (on.length === 3) race.say('duel', race.order()[0]);
  }
}
