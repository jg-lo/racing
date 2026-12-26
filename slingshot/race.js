// The race. No drawing in here.
// Your car is as fast as any of them; the weaker rivals' cars are up to 1.6% slower, all race, whatever you do.
// Behind another car you get a tow, and the tow fills your slingshot.
// Pull out, spend it, get past. Then you're the one giving somebody else a tow.
const hyp = Math.hypot, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const ease = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

const CAR = {
  len: 38, wide: 26,
  cruise: 305, pull: 1.6,          // the speed every car settles at, and how eagerly
  towLen: 230, towWide: 25,        // how far back the tow reaches, and how far off centre you still feel it
  tow: 38, fill: 1.3, spill: 8,    // extra speed in a close tow, seconds to fill the slingshot, seconds to lose it in clean air
  pack: 12, packLen: 1100,         // a bunch ahead pulls you along a little, so a mistake costs places and not the race
  shot: 118, shotTime: 1.35, least: .3, bite: 4, // a full slingshot. Half a one is worth much less than half
  side: 235, answer: 12,           // sideways speed, and how fast the wheel answers
  grip: 185, wash: 1,              // how hard a corner can pull before the car runs wide
  inside: .4,                      // how much of the inside line's shortcut you get
  grass: .66, muddle: 9, worn: .02, // how badly the weaker rivals read the road, and how much slower their cars are
};
const TRACK = {
  name: 'Turnip Lane', half: 118, verge: 40, runIn: 2400,
  // [length, turn in degrees, surface]. Right is positive.
  road: [
    [2100, 0, 'dirt'], [1000, 60, 'dirt'], [800, 0, 'dirt'], [780, -76, 'dirt'], [600, 0, 'dirt'], [1000, -52, 'dirt'], [1200, 0, 'dirt'],
    [900, 98, 'dirt'], [700, 0, 'dirt'], [760, -72, 'dirt'], [1100, 0, 'dirt'], [1200, 70, 'dirt'], [900, 0, 'stone'],
    [640, -70, 'stone'], [500, 0, 'stone'], [640, 72, 'stone'], [1300, 0, 'stone'], [700, -64, 'stone'], [900, 0, 'stone'],
    [1100, 72, 'dirt'], [900, 0, 'dirt'], [1000, -82, 'dirt'], [600, 0, 'dirt'], [560, 60, 'dirt'], [560, -60, 'dirt'], [900, 0, 'dirt'], [1000, 66, 'dirt'], [900, 0, 'dirt'], [1100, -60, 'dirt'],
    [2600, 0, 'dirt'], [2500, 0, 'dirt'],
  ],
};
const STEP = 20, LINE = [];
{
  let x = 0, y = 0, a = -Math.PI / 2;
  for (const [len, deg, floor] of TRACK.road) { const n = Math.round(len / STEP), k = deg * Math.PI / 180 / (n * STEP); for (let i = 0; i < n; i++) LINE.push({ k, floor }); }
  for (let r = 0; r < 14; r++) { const was = LINE.map(p => p.k); for (let i = 1; i < LINE.length - 1; i++) LINE[i].k = (was[i - 1] + 2 * was[i] + was[i + 1]) / 4; }
  for (const p of LINE) { p.x = x; p.y = y; p.a = a; x += Math.cos(a) * STEP; y += Math.sin(a) * STEP; a += p.k * STEP; }
}
const LENGTH = LINE.length * STEP, GOAL = LENGTH - TRACK.runIn;
function roadAt(s) { const f = clamp(s / STEP, 0, LINE.length - 1.001), i = f | 0, u = f - i, p = LINE[i], q = LINE[i + 1]; return { x: mix(p.x, q.x, u), y: mix(p.y, q.y, u), a: p.a + (q.a - p.a) * u, k: mix(p.k, q.k, u) }; }
function spot(s, d) { const p = roadAt(s); return { x: p.x - Math.sin(p.a) * d, y: p.y + Math.cos(p.a) * d, a: p.a }; }
const bend = s => LINE[clamp(s / STEP | 0, 0, LINE.length - 1)].k;

// Rivals differ in judgement only: how full a slingshot they wait for, how often they shut the door, how small a gap they take,
// and wit: how often they look up, and how well they read what they see.
const RIVALS = [
  { name: 'Bruno', color: '#2f6fe0', wait: .9, block: .8, nerve: .3, wit: 0.6 }, { name: 'Mags', color: '#ffd02e', wait: .5, block: .1, nerve: .9, wit: 0.5 },
  { name: 'Otto', color: '#2f9e4f', wait: .98, block: .3, nerve: .4, wit: 0.9 }, { name: 'Pia', color: '#8a3fc4', wait: .8, block: .2, nerve: .8, wit: 0.8 },
  { name: 'Sid', color: '#ff8a3c', wait: .45, block: .6, nerve: 1, wit: 0.4 }, { name: 'Wren', color: '#36c9d6', wait: .97, block: .1, nerve: .6, wit: 1 },
  { name: 'Gus', color: '#7a5038', wait: .75, block: .9, nerve: .2, wit: 0.3 }, { name: 'Lola', color: '#ff7ac0', wait: .65, block: .3, nerve: .7, wit: 0.6 },
  { name: 'Finn', color: '#a4e04a', wait: .85, block: .5, nerve: .5, wit: 0.8 }, { name: 'Dot', color: '#fff8ea', wait: .97, block: .2, nerve: .8, wit: 1 },
  { name: 'Hank', color: '#54506e', wait: .6, block: .7, nerve: .4, wit: 0.2 },
];

function newRace(demo) {
  const N = RIVALS.length + 1, order = RIVALS.slice(), cars = [], ev = [];
  for (const o of order) o.luck = o.wit + rand(-.3, .3); order.sort((a, b) => b.luck - a.luck); // the sharp ones tend to qualify well
  for (let i = 0; i < N; i++) { // two by two, and you start at the back
    const me = i === N - 1, who = me ? { name: 'You', color: '#ff4d4d', wait: .85, block: .2, nerve: .7, wit: 1 } : order[i], d = (i % 2 ? 1 : -1) * 42;
    cars.push({ ...who, n: me ? -1 : RIVALS.indexOf(who), me, s: 760 - i * 48, d, v: 0, dv: 0, steer: 0, charge: 0, shot: 0, size: 0, tow: 0, ahead: null, think: Math.random() * .2, want: d, room: 0, hit: 0, shut: 0, done: 0, at: 0, off: false, wide: 0, place: i + 1 });
  }
  const you = cars[N - 1], g = { cars, you, ev, demo, t: 0, wait: demo ? 0 : 1.3, state: demo ? 'race' : 'grid', place: N, passes: 0, shots: 0, best: N, fin: 0 };
  let ranks = null;

  function fire(c) {
    if (c.shot > 0 || c.charge < CAR.least || c.done) return false;
    c.size = c.charge ** CAR.bite; c.shot = CAR.shotTime * (.25 + .75 * c.charge); c.charge = 0; c.full = false; if (c.me) g.shots++; ev.push(['shot', c]); return true;
  }

  // One car, one rulebook: you and the rivals both come through here.
  function drive(c, steer, dt) {
    c.steer += (steer - c.steer) * ease(18, dt);
    const k = bend(c.s); let tow = 0; c.ahead = null;
    for (const o of cars) if (o !== c) {
      const gap = o.s - c.s - CAR.len, dd = Math.abs(o.d - c.d); if (gap < -6 || gap > CAR.towLen || dd > CAR.towWide) continue;
      const t = (1 - .7 * Math.max(0, gap) / CAR.towLen) * clamp((CAR.towWide - dd) / 11, 0, 1); if (t > tow) { tow = t; c.ahead = o; }
    }
    c.tow = tow; let pack = 0; for (const o of cars) if (o.s > c.s + 60 && o.s < c.s + CAR.packLen) pack++; // a bunch of cars drags a lot of air along
    c.charge = clamp(c.charge + (tow > .1 ? tow / CAR.fill : c.shot > 0 ? 0 : -1 / CAR.spill) * dt, 0, 1);
    if (c.charge === 1) { if (!c.full && c.me) ev.push(['full', c]); c.full = true; } else if (c.charge < .9) c.full = false;
    c.off = Math.abs(c.d) > TRACK.half;
    let top = CAR.cruise * (c.me ? 1 : 1 - CAR.worn * (1 - c.wit)) + Math.max(tow * CAR.tow, Math.min(pack, 4) / 4 * CAR.pack) + (c.shot > 0 ? CAR.shot * (.2 + .8 * c.size) : 0); if (c.off) top *= CAR.grass; if (c.done) top *= .55;
    c.v += (top - c.v) * ease(c.v > top ? (c.off ? 3 : 1.2) : c.shot > 0 ? 5 : CAR.pull, dt);
    c.shot = Math.max(0, c.shot - dt); c.hit = Math.max(0, c.hit - dt);
    // Past the grip limit a corner carries you outwards. A slingshot in a bend does exactly that.
    const pull = c.v * c.v * Math.abs(k) - CAR.grip, out = Math.max(0, pull) * CAR.wash;
    c.wide = out; c.dv += (c.steer * CAR.side * clamp(c.v / 160, 0, 1) - Math.sign(k) * out - c.dv) * ease(CAR.answer, dt);
    c.d += c.dv * dt; c.s += c.v * (1 + k * c.d * CAR.inside) * dt;
    const lim = TRACK.half + TRACK.verge - CAR.wide / 2;
    if (Math.abs(c.d) > lim) { const m = Math.abs(c.dv); c.d = Math.sign(c.d) * lim; c.dv *= -.35; if (c.hit <= 0 && m > 60) { c.hit = .5; c.v *= .9; ev.push(['wall', c, m / 235]); } }
  }

  function touch(a, b) {
    const ds = b.s - a.s, dd = b.d - a.d, os = CAR.len - Math.abs(ds), od = CAR.wide - Math.abs(dd); if (os <= 0 || od <= 0) return;
    if (od < os * .85) { // door to door: a shove, and both keep going
      const n = Math.sign(dd) || 1, m = (a.dv - b.dv) * n; a.d -= n * od / 2; b.d += n * od / 2;
      if (m > 0) { a.dv -= n * m * .8; b.dv += n * m * .8; if (m > 80) { a.v *= .985; b.v *= .985; ev.push(['rub', a, b, m / 300]); } }
    } else { // nose to tail: you're held to their pace, and they get a nudge
      const [r, f] = ds > 0 ? [a, b] : [b, a], m = r.v - f.v; r.s -= os / 2; f.s += os / 2;
      if (m > 0) { r.v -= m * .75; f.v += m * .35; if (m > 45) { r.shot *= .4; ev.push(['shunt', r, f, m / 120]); } }
    }
  }

  // A few times a second a rival looks at the road and picks a place to be. It sees cars, never your keys.
  function choose(c) {
    let best = -1e9, to = c.want, chaser = null; const k = bend(c.s + 150), now = bend(c.s), hot = c.charge >= c.wait, last = GOAL - c.s < 1100 && c.charge > .45;
    for (const o of cars) if (o !== c && c.s - o.s > 20 && c.s - o.s < 140 && Math.abs(o.d - c.d) < 70 && (!chaser || o.s > chaser.s)) chaser = o;
    for (let d = -100; d <= 100; d += 20) {
      let score = -Math.abs(d - c.d) * .09 - Math.abs(d - c.want) * .06 + (Math.abs(k) > .0004 ? d * Math.sign(k) * .06 : 0) - Math.max(0, Math.abs(d) - 80) * .2 + (1 - c.wit) * rand(-CAR.muddle, CAR.muddle), room = 420;
      for (const o of cars) if (o !== c) {
        const gap = o.s - c.s, dd = Math.abs(o.d - d);
        if (gap > 0 && gap < 460 && dd < CAR.wide + 3) room = Math.min(room, gap - CAR.len);
        const cross = (o.d - c.d) * (d - c.d) > 0 && Math.abs(o.d - c.d) < Math.abs(d - c.d) + CAR.wide;
        if (Math.abs(gap) < CAR.len + 12 - c.nerve * 8 && (dd < CAR.wide + 4 || cross)) score -= 26 - c.nerve * 8;
      }
      if (hot || last || c.shot > 0) score += Math.min(room, 260) * .11; else if (room < CAR.towLen) score += 15 - Math.max(0, room - 10) * .045;
      if (chaser && c.shut > 0 && Math.abs(d - chaser.d) < 12) score += 14;
      if (score > best) { best = score; to = d; c.room = room; }
    }
    c.want = to;
    if ((hot || last) && c.room > 170 - c.nerve * 60 && Math.abs(c.d - to) < 14 && c.v * c.v * Math.max(Math.abs(k), Math.abs(now)) < CAR.grip * .8) fire(c);
    if (c.shut <= 0 && Math.random() < c.block * .12) c.shut = .9;
  }
  function rival(c, dt) {
    c.shut -= dt; if ((c.think -= dt) <= 0) { c.think = rand(.16, .32) * (2 - c.wit); choose(c); }
    const k = bend(c.s); return clamp((c.want - c.d) / 18 + Math.sign(k) * c.wide / CAR.side, -1, 1);
  }

  const order2 = () => cars.slice().sort((a, b) => (a.done || 99) - (b.done || 99) || b.s - a.s);
  g.order = order2;
  g.tick = function (dt, inp) {
    if (g.state === 'grid') { you.steer += (inp.steer - you.steer) * ease(18, dt); if ((g.wait -= dt) <= 0) { g.state = 'race'; ev.push(['go']); } return; }
    g.t += dt;
    if (inp.fire && !demo && !fire(you) && !you.done && you.shot <= 0) ev.push(['empty']);
    for (const c of cars) drive(c, c.me && !demo && !c.done ? inp.steer : rival(c, dt), dt);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) touch(cars[i], cars[j]);
    for (const c of cars) if (!c.done && c.s >= GOAL) { c.done = ++g.fin; c.at = g.t - (c.s - GOAL) / c.v; ev.push(['line', c]); }
    // places, with a little slack so side by side doesn't flicker
    const now = order2(); now.forEach((c, i) => { c.place = i + 1; });
    if (!you.done) {
      const front = new Set(cars.filter(o => o !== you && (o.done || o.s > you.s + (ranks && ranks.has(o) ? -8 : 8))));
      if (ranks && g.t > 1) { for (const o of ranks) if (!front.has(o)) { g.passes++; ev.push(['pass', o]); } for (const o of front) if (!ranks.has(o)) ev.push(['passed', o]); }
      ranks = front; g.place = front.size + 1;
    } else { g.place = you.done; if (g.state === 'race') { g.state = 'done'; ev.push(['finish', you.done]); } }
    if (!g.last && GOAL - you.s < 2300) { g.last = true; ev.push(['last']); }
  };
  return g;
}
