// Input, menus, saving, what each event looks and sounds like, and the loop.
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const nth = n => n + (n > 3 && n < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let G, mode = 'home', acc = 0, bigT = 0, count = 0, slow = 0, slowTo = 1, endT = 0, autopilot = false, save = { level: 1, open: 1, races: 0, best: {}, ...store.get('cc-save', {}) };
const keep = () => store.set('cc-save', save);

/* ---- input: steer, and one button ---- */
const keys = new Set(), MAP = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], fire: ['Space', 'ShiftLeft', 'ShiftRight', 'KeyW', 'ArrowUp', 'KeyJ', 'KeyK', 'KeyX', 'KeyZ'], brake: ['KeyS', 'ArrowDown'] };
const used = new Set(Object.values(MAP).flat()), on = k => MAP[k].some(c => keys.has(c)); let lastWay = 0, padPause = false;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; initSound();
  if (!e.repeat) {
    if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyN') toggleTune();
    if (e.code === 'KeyR' && mode !== 'home') { startRace(); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) { pauseGame(mode === 'play'); return; }
  }
  if (mode !== 'play' && e.repeat && e.code === 'Space') e.preventDefault(); // a boost still held at the finish must not press a button
  if (mode !== 'play' || !used.has(e.code)) return; e.preventDefault(); if (!e.repeat) { if (MAP.left.includes(e.code)) lastWay = -1; if (MAP.right.includes(e.code)) lastWay = 1; } keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pauseGame(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pauseGame(true); });
const touches = new Map();
function touchAt(e) { const x = e.clientX; touches.set(e.pointerId, x > innerWidth * .6 ? 'F' : x < 114 ? 'L' : 'R'); showTouch(); }
function showTouch() { const v = [...touches.values()]; for (const [id, k] of [['tL', 'L'], ['tR', 'R'], ['tFire', 'F']]) $(id).classList.toggle('on', v.includes(k)); }
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || mode !== 'play') return; cv.setPointerCapture(e.pointerId); touchAt(e); });
cv.addEventListener('pointermove', e => { if (touches.has(e.pointerId)) touchAt(e); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { touches.delete(e.pointerId); showTouch(); });
function readInput(c) {
  const T = [...touches.values()], l = on('left') || T.includes('L'), r = on('right') || T.includes('R'); let s = l && r ? lastWay : r - l, f = on('fire') || T.includes('F'), b = on('brake'), pads = []; try { pads = navigator.getGamepads(); } catch {} // press both and the newest wins
  for (const g of pads) if (g && g.buttons.length > 7) { const p = i => !!(g.buttons[i] && g.buttons[i].pressed), a = g.axes[0] || 0; if (Math.abs(a) > .12) s += Math.sign(a) * (Math.abs(a) - .12) / .75; s += p(15) - p(14); f = f || p(0) || p(7) || p(5); b = b || p(6) || p(1); if (p(9) && !padPause) pauseGame(true); padPause = p(9); }
  c.want = clamp(s, -1, 1); c.fire = f; c.brake = b;
}
const touchy = () => document.body.classList.contains('hasTouch');
addEventListener('pointerdown', e => { initSound(); if (e.pointerType === 'touch') { document.body.classList.add('hasTouch'); $('touch').hidden = mode !== 'play'; } }, true);
addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });

/* ---- what just happened ---- */
function pop(text, x, y, tight) { if (mode !== 'play') return; const old = $('pops').querySelector('[data-side="' + (x < innerWidth / 2) + '"]'); if (old) old.remove(); const e = el('div', text, 'pop' + (tight ? ' tight' : '')); e.dataset.side = x < innerWidth / 2; e.style.left = clamp(x, 110, innerWidth - 110) + 'px'; e.style.top = clamp(y, 120, innerHeight * .72) + 'px'; $('pops').append(e); setTimeout(() => e.remove(), 760); }
function events() {
  for (const { type, c, d, v, n, side, tight, full } of G.events.splice(0)) {
    const mine = c === G.me, live = mode === 'play', close = Math.abs(c.s - G.me.s) < 160;
    if (!close && type !== 'done') continue;
    if (type === 'near') { if (!mine) continue; const [x] = onScreen(c.ds + 2, c.dx, .8); pop((tight ? 'Whisker!' : 'Close!') + (n > 1 ? ' x' + n : ''), x + side * Math.min(230, innerWidth * .22), innerHeight * .5, tight); if (live) { SFX.near(side, tight, n); if (c.boost >= 1 && !full) SFX.full(); } G.seenNear = true; if (!still) shake = Math.max(shake, tight ? 2 : 1); }
    else if (type === 'boost') { burst('blue', c.s - 2.4, c.x, .4, 8, 3, .14, .35, c.v * .8, 0, 0, 2); if (mine) { if (live) SFX.boost(); cam.dipV -= 1.5; G.seenBoost = true; } }
    else if (type === 'empty') { if (mine && live) SFX.empty(); }
    else if (type === 'clip') { burst('spark', c.s, c.x + side, .7, 14, 5, .07, .4, c.v * .7, 0, 18, 5); if (mine) { shake = 5; if (live) SFX.clip(); } }
    else if (type === 'bump') { burst('spark', c.s, (c.x + d.x) / 2, .6, 8, 4, .06, .35, c.v * .8, 0, 18, 4); if (mine || d === G.me) { shake = Math.max(shake, 3); if (live) SFX.bump(clamp(v / 14, .3, 1)); } }
    else if (type === 'crash') { burst('fire', c.s, c.x, .6, 16, 7, .22, .5, c.v * .5, .4, 6, 7); burst('dark', c.s, c.x, .6, 16, 5, .22, .8, c.v * .6, .35, -1, 5); burst('spark', c.s, c.x, .8, 20, 11, .08, .7, c.v * .7, 0, 22, 10); if (mine) { shake = 9; slow = .5; slowTo = .25; if (live) SFX.crash(); } else if (live) SFX.bump(1); }
    else if (type === 'thud') { burst('dark', c.s, c.x, .1, 7, 3, .15, .45, c.v * .7, .4, 0, 2); burst('spark', c.s, c.x, .1, 8, 5, .07, .4, c.v * .8, 0, 18, 5); if (mine) { shake = Math.max(shake, 4); if (live) SFX.thud(); } }
    else if (type === 'smash' && mine) { big(d.name + ' is off!', '', 1.1, true); slow = .45; slowTo = .4; if (live) SFX.smash(); }
    else if (type === 'wall') { burst('spark', c.s, c.x + d, .6, 8, 4, .06, .35, c.v * .7, 0, 16, 4); if (mine) { shake = Math.max(shake, 3); if (live) SFX.wall(clamp(v / 12, .3, 1)); } }
    else if (type === 'land') { burst('dust', c.s, c.x, .05, 12, 4, .16, .4, c.v * .85, .5, 2, 2); if (mine) { cam.dipV -= 5 * Math.min(1, v * 1.6); if (live) SFX.land(clamp(v * 2, .4, 1)); } }
    else if (type === 'done') { if (!mine) continue; endT = 2.2; keys.clear(); const won = c.place <= 3; for (let i = 0; i < (still ? 20 : c.place <= 3 ? 170 : 50); i++) { const p = Road.pos(c.s + rnd(-4, 40), rnd(-9, 9), rnd(4, 10)); puff('conf', p, [rnd(-2, 2), rnd(-1, 3), rnd(-2, 2)], .13, rnd(1.5, 3), 0, 3); } if (live) { big(c.place === 1 ? 'You win!' : nth(c.place), won ? 'On the podium' : '', 2.2, won); won ? SFX.win() : SFX.done(); } }
  }
}
let wasPlace = 0, placeT = 0;
function hudTick(dt) {
  const me = G.me, p = placeOf(G, me); if (p !== wasPlace && !me.crash) { const e = $('place'); e.replaceChildren(String(p), el('small', nth(p).slice(String(p).length))); e.classList.remove('up', 'down'); void e.offsetWidth; if (wasPlace && G.go) { e.classList.add(p < wasPlace ? 'up' : 'down'); if (mode === 'play') p < wasPlace ? SFX.up() : SFX.down(); } placeT = .6; wasPlace = p; } else if (placeT > 0 && (placeT -= dt) <= 0) $('place').classList.remove('up', 'down');
  const t = $('tank'); t.firstElementChild.style.transform = `scaleX(${me.boost.toFixed(3)})`; t.className = me.burning ? 'burn' : me.boost >= 1 ? 'full' : me.boost < .08 ? 'low' : '';
  G.cars.forEach((c, i) => $('way').children[i].style.left = 2 + 96 * clamp(c.s / FINISH, 0, 1) + '%');
}
let hinted = null;
function hint() {
  const T = touchy(), c = G.me, h = save.races > 2 || c.done || !G.go && count > 0 && save.races ? '' : G.t < 4.5 ? 'The car drives itself. ' + (T ? 'Left thumb steers' : 'Left and right steer') : !G.seenBoost && c.boost > .3 && G.t < 15 ? (T ? 'Hold Boost to go faster' : 'Hold Space to boost') : !G.seenNear && G.t < 35 ? 'Pass close to a car to fill your boost' : G.seenBoost && c.misses > 1 && G.t < 40 && !(G.wrongSide > 2) ? 'Driving on the wrong side fills it too' : '';
  if (h !== hinted) $('hint').textContent = hinted = h;
}

/* ---- race flow ---- */
function big(t, small = '', hold = 1, good) { const e = $('big'); e.textContent = mode === 'play' ? t : ''; if (small) e.append(el('small', small)); e.classList.toggle('good', !!good); e.classList.remove('bang'); void e.offsetWidth; e.classList.add('bang'); bigT = hold; }
function setMode(m) { mode = m; $('menu').hidden = m === 'play'; $('hud').hidden = m === 'home'; $('pause').hidden = m !== 'play'; $('home').hidden = m !== 'home'; $('panel').hidden = m === 'home' || m === 'play'; $('touch').hidden = m !== 'play' || !touchy(); keys.clear(); touches.clear(); showTouch(); }
const sync = o => { o.ps = o.ds = o.s; o.px = o.dx = o.x; o.py = o.dy = o.y; o.yaw = 0; };
const PILOT = { nerve: .9, lift: 1, slop: .15, t: 0, err: 0, errT: 0, barge: .3 };
function begin(level, demo) {
  G = newRace(level); G.me.brain = demo ? { ...PILOT } : null; G.dog = { s: 9, x: -10.6, y: 0, turn: 0 }; for (const o of [...G.cars, ...G.traffic]) sync(o); fx.length = 0; acc = slow = endT = shake = 0; wasPlace = 0; $('pops').replaceChildren(); $('way').replaceChildren(...G.cars.map((c, i) => { const e = el('i', null, i ? '' : 'me'); e.style.setProperty('--c', PAINTS[i]); return e; })); camera(G.me, 0, true); hudTick(0);
}
function startRace() { begin(save.level); setMode('play'); if (document.activeElement) document.activeElement.blur(); count = .9; big('Ready', 'Race ' + save.level + ' of ' + LEVELS, .9); SFX.ready(); hinted = null; }
function ladder() { $('ladder').replaceChildren(...Array.from({ length: LEVELS }, (_, i) => { const n = i + 1, li = el('li'), b = el('button', n, n === save.level ? 'now' : save.best[n] <= 3 ? 'won' : ''); b.disabled = n > save.open; b.setAttribute('aria-label', 'Race ' + n); b.onclick = () => { SFX.ui(); save.level = n; keep(); $('play').textContent = 'Race ' + n; ladder(); }; li.append(b); return li; })); }
function goHome() { begin(3, true); G.go = true; bigT = .01; setMode('home'); $('play').textContent = 'Race ' + save.level; ladder(); $('play').focus(); }
function panel(title, text, acts) { $('pt').textContent = title; $('pp').textContent = text; bigT = .01; [1, 2, 3].forEach(i => { const b = $('p' + i), a = acts[i - 1]; b.hidden = !a; if (a) { b.textContent = a[0]; b.onclick = () => { SFX.ui(); a[1](); }; } }); }
function pauseGame(p) {
  if (p && mode === 'play' && !endT) { setMode('pause'); panel('Paused', '', [['Resume', () => pauseGame(false)], ['Restart', startRace], ['Menu', goHome]]); $('p1').focus(); }
  else if (!p && mode === 'pause') { setMode('play'); if (document.activeElement) document.activeElement.blur(); }
}
function result() {
  const c = G.me, p = c.place, was = G.level, o = G.order.find(q => q !== c && !(q.done && q.done < c.done)), gap = o ? (o.done || G.t + (FINISH - o.s) / 70) - c.done : 9, jump = p === 1 && gap > 4.5 ? 2 : 1; save.races++; const last = save.best[was]; save.best[was] = Math.min(p, last || 99); if (p <= 3) { save.open = Math.min(LEVELS, Math.max(save.open, was + jump)); save.level = Math.min(LEVELS, was + jump); } keep(); setMode('over');
  const facts = `${c.done.toFixed(1)} seconds, ${c.misses} close calls, best run ${c.best}.`, ahead = G.order[p - 2];
  if (p <= 3) panel(p === 1 ? 'You win!' : nth(p) + ' place', facts + (was === LEVELS ? ' That was the last race.' : jump > 1 && save.level > was + 1 ? ` Far too easy, so you skip to race ${save.level}.` : ` Race ${was + 1} has braver rivals and more traffic.`), [[was === LEVELS ? 'Race again' : 'Race ' + save.level, startRace], ...(p > 1 && was < LEVELS ? [['Again', () => { save.level = was; startRace(); }]] : []), ['Menu', goHome]]);
  else panel(nth(p) + ' of ' + FIELD, `${facts} ${(c.done - ahead.done).toFixed(1)} seconds behind ${ahead.name}. The top three go through.`, [['Again', startRace], ['Menu', goHome]]);
  setTimeout(() => { if (mode === 'over') $('p1').focus(); }, 400);
}

/* ---- the loop ---- */
let puffT = 0, lineT = 0;
function trails(dt) {
  puffT += dt; if (puffT > .025) { puffT = 0; for (const c of G.cars) { if (Math.abs(c.s - G.me.s) > 130 || !G.go && Math.random() < .6) continue; const h = Road.h(c.s), f = [Math.sin(h), Math.cos(h)];
    if (c.crash) { const p = Road.pos(c.ds, c.dx, c.dy + .8); puff('dark', p, [f[0] * c.v * .5, 1.5, f[1] * c.v * .5], .17, .55, .35, -1); continue; }
    for (const e of [-1, 1]) {
      if (c.burning) puff('blue', Road.pos(c.ds - 2.3, c.dx + e * .34 - c.yaw * 2, c.dy + .35), [f[0] * c.v * .86, rnd(-.3, .6), f[1] * c.v * .86], .2, .14, -.4);
      if (!c.air && c.v > 15) { const at = () => Road.pos(c.ds - 1.3, c.dx + e * .9, .1), off = Math.abs(c.x) > EDGE; if (off) puff('grass', at(), [f[0] * c.v * .5 + rnd(-2, 2), rnd(2, 5), f[1] * c.v * .5 + rnd(-2, 2)], .16, .5, .2, 14); else if (c.slip > .25 || c.shoved > .7 || G.t < 1 && c.v < 40) puff('smoke', at(), [f[0] * c.v * .84, rnd(.3, 1), f[1] * c.v * .84], .12, .26, .8); }
    } } }
  const me = G.me; if (!still && me.v > 68 && !me.crash) { lineT += dt * (me.v - 64) * 2; while (lineT > 1) { lineT--; puff('line', Road.pos(cam.s + rnd(30, 70), cam.x + pickOf([-1, 1]) * rnd(4, 11), rnd(.3, 3.4)), [0, 0, 0], rnd(1, 2.4), .9); } }
}
function horns() { const me = G.me; for (const t of G.traffic) if (t.v < 0 && !t.honk && !t.hit && Math.abs(t.x - me.x) < 1.7) { const d = t.s - me.s; if (d > 20 && d < 95) { t.honk = 1; horn(Math.sign(t.x - me.x) * .5, t.L > 6); break; } } }
function dogStep(dt) { const d = G.dog, me = G.me; if (!d || !G.go) return; if (d.s < 190) { d.s += clamp(17 - d.s * .04, 5, 17) * dt * Math.min(1, G.t); d.y = Math.abs(Math.sin(clock * 13)) * .35; d.turn = 0; } else { d.sit = true; d.y = 0; } if (me.s > 3000 && d.s < 3000) { d.s = FINISH + 16; d.x = 9.6; d.turn = Math.PI; d.sit = true; } if (d.sit && me.done) d.y = Math.abs(Math.sin(clock * 8)) * .6; }
function tick(dt) {
  clock += dt; if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
  const live = mode === 'play' || mode === 'home' || mode === 'over'; let g = dt; if (!live) g = 0; if (slow > 0) { slow -= dt; g *= slowTo; }
  if (count > 0 && mode === 'play' && (count -= dt) <= 0) { G.go = true; big('Go!', '', .6); SFX.go(); }
  acc += g; while (acc >= STEP) { acc -= STEP; for (const c of G.cars) { c.ls = c.s; c.px = c.x; c.py = c.y; } if (mode === 'play' && !G.me.done && !autopilot) readInput(G.me); else if (!G.me.brain) G.me.brain = { ...PILOT }; step(G); if (G.me.x < 0) G.wrongSide = (G.wrongSide || 0) + STEP; }
  const u = acc / STEP; for (const c of G.cars) { c.ds = c.s - c.ls > 20 || c.ls === undefined ? c.s : lerp(c.ls, c.s, u); c.dx = Math.abs(c.x - c.px) > 1 ? c.x : lerp(c.px, c.x, u); c.dy = lerp(c.py, c.y, u); c.braking = c.brake || c.v > 64 && !c.burning && !c.racer ? 1 : 0; }
  for (const t of G.traffic) { t.ds = lerp(t.ps ?? t.s, t.s, u); t.dx += (t.x - t.dx) * Math.min(1, g * 14); t.dy = t.y; }
  if (G.events.length) events(); shake = Math.max(0, shake - dt * 16);
  trails(g); fxStep(g); dogStep(g); camera(G.me, g); if (mode !== 'home') hudTick(dt); if (mode === 'play') { hint(); if (G.go) horns(); }
  engine(mode === 'play' && !G.me.crash, G.me.v || 8, G.me.slip || 0, Math.abs(G.me.x) > EDGE && !G.me.air, G.me.burning, G.me.air); const s = G.me.s, fin = Math.abs(s - FINISH + 30); crowdLevel(mode === 'play' ? .9 * Math.max(1 - s / 90, 1 - fin / 130, 0) : 0); music(mode === 'home' || mode === 'over');
  if (endT > 0 && mode === 'play' && (endT -= dt) <= 0) { endT = 0; result(); } if (mode === 'home' && G.me.done && G.t > G.me.done + 5) goHome();
}
let prev = 0; function frame(t) { const dt = Math.min(.05, (t - prev) / 1000 || 0); prev = t; if (!window.HOLD) { tick(dt); render(); } requestAnimationFrame(frame); }
function toggleMute() { setMute(!muted); opts(); } function toggleTune() { setTune(!tuneOff); opts(); }
function opts() { for (const o of document.querySelectorAll('.opts')) { const a = el('button', 'Sound ' + (muted ? 'off' : 'on')), b = el('button', 'Music ' + (tuneOff ? 'off' : 'on')); a.onclick = toggleMute; b.onclick = toggleTune; o.replaceChildren(a, b); } }
$('play').onclick = () => startRace(); $('pause').onclick = () => pauseGame(true); addEventListener('resize', resize);
resize(); buildModels(); buildWorld(); opts(); goHome(); requestAnimationFrame(frame);
