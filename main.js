const $ = id => document.getElementById(id), cv = $('cv'), cx = cv.getContext('2d');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const mmss = t => (t / 60 | 0) + ':' + (t % 60).toFixed(2).padStart(5, '0'), clock = t => (t / 60 | 0) + ':' + (Math.floor(t % 60 * 10) / 10).toFixed(1).padStart(4, '0');

/* ---- view: whole art pixels at any window size ---- */
let VW, VH, S, booted = false;
const store2 = store.get('pl-era', { era: 2, tilt: true });
let eraN = clamp(store2.era | 0, 0, 3), tilted = !!store2.tilt;
const solid = () => eraN === 3 || eraN === 2 && tilted, leaning = () => eraN > 1 && tilted;
function fit() {
  const d = devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  gc.hidden = !solid(); S = Math.max(1, Math.floor(Math.sqrt(w * h / (600 * 340)) + .25), Math.ceil(w / TRACK.w), Math.ceil(h / TRACK.h));
  cv.width = w; cv.height = h; VW = w / S; VH = h / S; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; cx.imageSmoothingEnabled = false;
}
addEventListener('resize', fit);
const snap = v => Math.round(v * S) / S; // art stays chunky, positions land on real screen pixels

/* ---- camera: never turns, never zooms, looks a little way up the road ---- */
const cam = { x: 0, y: 0, vx: 0, vy: 0 };
const lim = (v, half, size) => half * 2 >= size ? size / 2 : clamp(v, half, size - half);
const aim = c => leaning() // a leaning camera sees far up the screen and little below, so it drops back when you drive towards it
  ? [lim(c.x + clamp(c.vx * .55, -VW * .2, VW * .2), VW * .52, TRACK.w), clamp(c.y - 14 + (c.vy > 0 ? clamp(c.vy * .62, 0, VH * .32) : clamp(c.vy * .3, -VH * .14, 0)), VH * .75, TRACK.h - VH * .36)]
  : [lim(c.x + clamp(c.vx * .55, -VW * .2, VW * .2), VW / 2, TRACK.w), lim(c.y + clamp(c.vy * .55, -VH * .27, VH * .27), VH / 2, TRACK.h)];
function camReset() { [cam.x, cam.y] = aim(G.car); cam.vx = cam.vy = 0; }
function camStep(dt) {
  const to = aim(G.car); if (dt <= 0) return;
  for (const [k, v, t] of [['x', 'vx', to[0]], ['y', 'vy', to[1]]]) { // critically damped spring
    const w = 2 / .34, q = w * dt, e = 1 / (1 + q + .48 * q * q + .235 * q * q * q), d = cam[k] - t, p = (cam[v] + w * d) * dt;
    cam[v] = (cam[v] - w * p) * e; cam[k] = t + (d + p) * e;
  }
}

/* ---- input: steer, and one button ---- */
const inp = blankInput(), keys = new Set(), tch = { on: false, a: 0, slide: false };
const MAP = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], slide: ['Space', 'ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyX', 'KeyZ'], rest: ['ArrowUp', 'KeyW'] };
const used = new Set(Object.values(MAP).flat()), on = k => MAP[k].some(c => keys.has(c));
let padPause = false;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; initSound();
  if (!e.repeat) {
    if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyN') toggleTune();
    if (/^Digit[1-4]$/.test(e.code)) { setEra(+e.code[5] - 1); return; } if (e.code === 'KeyC') { toggleView(); return; }
    if (e.code === 'KeyR' && mode !== 'home') { startRace(); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) { pauseGame(mode === 'play'); return; }
  }
  if (mode !== 'play' || !used.has(e.code)) return; e.preventDefault(); keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pauseGame(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pauseGame(true); });
function readInput() {
  let s = on('right') - on('left'), b = on('slide') || tch.slide, pads = []; try { pads = navigator.getGamepads(); } catch {}
  for (const g of pads) if (g && g.buttons.length > 7) { const p = i => !!(g.buttons[i] && g.buttons[i].pressed), a = g.axes[0] || 0; if (Math.abs(a) > .15) s += Math.sign(a) * (Math.abs(a) - .15) / .8; s += p(15) - p(14); b = b || [0, 1, 2, 5, 6, 7].some(p); if (p(9) && !padPause) pauseGame(true); padPause = p(9); }
  if (tch.on) s += turn(tch.a - G.car.a) * 2.6; // on touch you point where you want to go
  inp.steer = clamp(s, -1, 1); inp.slide = !!b;
}
let stickId = null, slideId = null, sx = 0, sy = 0; const stick = $('stick'), nub = stick.firstElementChild;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || mode !== 'play') return; cv.setPointerCapture(e.pointerId);
  if (e.clientX > innerWidth * .58) { slideId = e.pointerId; tch.slide = true; $('tSlide').className = 'on'; }
  else if (stickId === null) { stickId = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.cssText = `left:${sx - 58}px;top:${sy - 58}px;bottom:auto`; }
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== stickId) return; let x = e.clientX - sx, y = e.clientY - sy; const m = hyp(x, y); if (m > 46) { x *= 46 / m; y *= 46 / m; } tch.on = m > 12; if (tch.on) tch.a = Math.atan2(y, x); nub.style.transform = `translate(${x}px,${y}px)`; });
const drop = e => { if (e.pointerId === stickId) { stickId = null; tch.on = false; nub.style.transform = ''; stick.style.cssText = ''; } if (e.pointerId === slideId) { slideId = null; tch.slide = false; $('tSlide').className = ''; } };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('pointerdown', e => { initSound(); if (e.pointerType === 'touch') { document.body.classList.add('hasTouch'); $('touch').hidden = mode !== 'play'; } }, true);
addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });

const skids = mk(TRACK.w, TRACK.h), sk = skids.getContext('2d'), SKIDS = [];
let ground = null;
const clearSkids = () => { sk.clearRect(0, 0, TRACK.w, TRACK.h); SKIDS.length = 0; };

/* ---- the dog: guards the fence by the straight, and never once catches the car ---- */
const dog = { x: 1500, y: 1006, face: 1, run: 0, bark: 0 };
function dogStep(dt) {
  const c = G.car, near = c.y > 990 && c.x > 1180 && c.x < 1840, to = near ? clamp(c.x + 30, 1330, 1620) : 1500, d = to - dog.x, v = near ? 172 : 60;
  dog.run = Math.abs(d) > 4; if (dog.run) { dog.x += clamp(d, -v * dt, v * dt); dog.face = Math.sign(d); }
  dog.bark -= dt; if (near && dog.bark <= 0 && Math.abs(c.x - dog.x) < 130) { dog.bark = 6; if (!G.demo) SFX.bark(); }
}

/* ---- drawing ---- */
let cheer = 0, dirtyCv = true; const wheelAt = [null, null];
function marks(c) { // tyre marks stay on the track until the next race
  const show = (Math.abs(c.slip) > 48 || (inp.slide && !G.demo && !c.sliding && c.speed > 40)) && !c.off;
  [-8, 8].forEach((v, i) => {
    const x = c.x - Math.cos(c.a) * 8 - Math.sin(c.a) * v, y = c.y - Math.sin(c.a) * 8 + Math.cos(c.a) * v, o = wheelAt[i];
    if (show && o && hyp(x - o[0], y - o[1]) < 30) { if (SKIDS.length < 2600) SKIDS.push([o[0], o[1], x, y]); sk.fillStyle = SKID; const n = Math.ceil(hyp(x - o[0], y - o[1])); for (let k = 0; k <= n; k++) sk.fillRect(Math.round(o[0] + (x - o[0]) * k / (n || 1)) - 1, Math.round(o[1] + (y - o[1]) * k / (n || 1)) - 1, 2, 2); }
    wheelAt[i] = show ? [x, y] : null;
  });
}
const cheering = (p, time) => { const c = G.car; return Math.sin(time * 9 + p.ph) < G.excite * 1.5 - .8 + (hyp(p.x - c.x, p.y - c.y) < 120 ? .55 + (Math.abs(c.slip) > 60 ? .5 : 0) : 0) ? 1 : 0; };
let lean = .84;
function draw(time) {
  const c = G.car, u = acc / STEP, x = c.ox === undefined ? c.x : c.ox + (c.x - c.ox) * u, y = c.oy === undefined ? c.y : c.oy + (c.y - c.oy) * u;
  const sh = still ? 0 : G.shake * .5, ox = snap(clamp(cam.x - VW / 2 + Math.sin(time * 71) * sh, 0, Math.max(0, TRACK.w - VW))), oy = snap(clamp(cam.y - VH / 2 + Math.sin(time * 59) * sh, 0, Math.max(0, TRACK.h - VH)));
  let near = 0; for (const p of CROWD) if (hyp(p.x - c.x, p.y - c.y) < 150) near++; cheer += (Math.min(1, near / 26) - cheer) * .08;
  if (solid()) { if (dirtyCv) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); dirtyCv = false; } lean += ((tilted ? .84 : .12) - lean) * .12; Solid.draw(eraN === 3, eraN === 2 ? .84 : lean, time, x, y); return; }
  dirtyCv = true; if (eraN === 0) { Arcade.draw(time, x, y); return; } if (eraN === 1) { Handheld.draw(time, x, y, ox, oy); return; }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#4fae4a'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(S, 0, 0, S, Math.round(-ox * S), Math.round(-oy * S)); cx.drawImage(ground, 0, 0, TRACK.w, TRACK.h);
  cx.globalAlpha = .5; cx.drawImage(skids, ox, oy, VW, VH, ox, oy, VW, VH); cx.globalAlpha = 1;
  const at = (a, b, f) => { cx.save(); cx.translate(snap(a), snap(b)); f(); cx.restore(); }, seen = (a, b, m) => a > ox - m && a < ox + VW + m && b > oy - m && b < oy + VH + m;
  for (const p of CROWD) if (seen(p.x, p.y, 16)) { const up = cheering(p, time); cx.drawImage(FOLK[p.v * 4 + p.back * 2 + up], p.x - 6, p.y - 16 - up * 2); }
  if (seen(dog.x, dog.y, 20)) at(dog.x, dog.y, () => { if (dog.face < 0) cx.scale(-1, 1); cx.drawImage(DOG[dog.run ? 1 + (time * 11 | 0) % 2 : 0], -10, -12); });
  if (seen(MILL.x, MILL.y, 80)) sails(cx, time);
  const bits = high => { for (const f of G.fx) { if (!!f.high !== high) continue; const cs = FX[f.kind], col = cs[(f.m * 997 | 0) % cs.length], q = f.l / f.m; if (high) { cx.fillStyle = col; cx.fillRect(snap(f.x), snap(f.y - f.z), 2, Math.sin(f.l * 14) > 0 ? 1 : 2); } else cx.drawImage(puffSprite(col, Math.max(0, Math.round(f.r * (q > .8 ? .7 : q * 1.15) - .4))), snap(f.x) - 4, snap(f.y - f.z) - 4); } };
  bits(false); at(x, y, () => drawCar(cx, c, time)); bits(true);
}
function confetti() { if (still) return; const c = G.car; for (let i = 0; i < 70; i++) { G.fx.push({ kind: 'conf', high: true, x: c.x + rand(150, -110), y: c.y + rand(80, -80), vx: rand(40, -40), vy: rand(30, -30), z: rand(30), vz: rand(150, 60), g: 170, l: rand(1.7, .9), m: rand(2, 1.7), r: 2 }); } }

/* ---- race flow ---- */
let mode = 'home', acc = 0, prev = 0, bigT = 0, best = store.get('pl-best', { race: 0, lap: 0, runs: 0 }), tut = store.get('pl-tut', 0);
function big(t, small = '', hold = 1, good) { const e = $('big'); e.textContent = t; if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } e.classList.toggle('good', !!good); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = hold; }
function setMode(m) { mode = m; $('menu').hidden = m === 'play'; $('hud').hidden = m === 'home'; $('pause').hidden = m !== 'play'; $('home').hidden = m !== 'home'; $('panel').hidden = m === 'home' || m === 'play'; $('touch').hidden = m !== 'play' || !document.body.classList.contains('hasTouch'); if (m !== 'play') { keys.clear(); tch.slide = tch.on = false; } }
function startRace() { newRace(false); clearSkids(); wheelAt.fill(null); acc = 0; camReset(); setMode('play'); if (document.activeElement) document.activeElement.blur(); big('Ready', '', .85); SFX.ready(); hud(true); }
function goHome() { newRace(true); clearSkids(); G.car.vx = 120; camReset(); acc = 0; bigT = .01; setMode('home'); record(); }
function record() { const e = $('record'); e.replaceChildren(); if (!best.race) { e.textContent = 'No time set yet.'; return; } const b = t => { const q = document.createElement('b'); q.textContent = mmss(t); return q; }; e.append('Best race ', b(best.race), '  Best lap ', b(best.lap)); }
function panel(title, text, rows, acts) {
  $('pt').textContent = title; $('pp').textContent = text; bigT = .01;
  $('laps').replaceChildren(...rows.map(([a, b, top]) => { const li = document.createElement('li'); if (top) li.className = 'top'; li.append(...[a, b].map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); return li; }));
  [1, 2, 3].forEach(i => { const b = $('p' + i), a = acts[i - 1]; b.hidden = !a; if (a) { b.textContent = a[0]; b.onclick = () => { SFX.ui(); a[1](); }; } });
}
function pauseGame(p) {
  if (p && mode === 'play' && G.state !== 'done') { setMode('pause'); panel('Paused', '', [], [['Resume', () => pauseGame(false)], ['Restart', startRace], ['Menu', goHome]]); $('p1').focus(); }
  else if (!p && mode === 'pause') { setMode('play'); if (document.activeElement) document.activeElement.blur(); }
}
function result() {
  const t = G.time, was = best.race, top = Math.min(...G.laps), record1 = !was || t < was, lapRec = best.lap && top < best.lap;
  best = { race: was ? Math.min(was, t) : t, lap: best.lap ? Math.min(best.lap, top) : top, runs: (best.runs || 0) + 1 }; store.set('pl-best', best);
  setMode('over'); panel(mmss(t), !was ? 'That is the time to beat.' : record1 ? `New best race, ${(was - t).toFixed(2)} faster.` : `${(t - was).toFixed(2)} off your best race.` + (lapRec ? ' But that was your fastest lap ever.' : ''), G.laps.map((l, i) => ['Lap ' + (i + 1), l.toFixed(2), l === top]), [['Again', startRace], ['Menu', goHome]]);
  if (record1 && was) SFX.best(); setTimeout(() => { if (mode === 'over') $('p1').focus(); }, 600); // so a held slide key can't skip the result
}
function events() {
  const list = G.ev.splice(0);
  for (const [n, a, b, c] of list) {
    if (n === 'wall') { if (!still) G.shake = Math.max(G.shake, a * 7); if (a > .6) G.stop = .045; for (let i = 0; i < 4 + a * 12; i++) puff('dust', G.car.x + b * 8, G.car.y + c * 8, rand(60, -60) - b * 40, rand(60, -60) - c * 40, 3, rand(40), rand(.5, .25), rand(4, 2), 90); }
    if (n === 'kick') { for (let i = 0; i < 12; i++) puff('fire', G.car.x - Math.cos(G.car.a) * 15, G.car.y - Math.sin(G.car.a) * 15, rand(50, -50) - Math.cos(G.car.a) * 60, rand(50, -50) - Math.sin(G.car.a) * 60, 3, rand(20), rand(.35, .15), rand(5, 2.5)); }
    if (G.demo) continue;
    if (n === 'go') { big('Go!', '', .6); SFX.go(); }
    else if (n === 'wall') SFX.wall(a);
    else if (n === 'ready') SFX.gold();
    else if (n === 'kick') { SFX.kick(); if (!tut) { tut = 1; store.set('pl-tut', 1); } }
    else if (n === 'lap') { const d = best.lap ? a - best.lap : 0, note = a.toFixed(2) + (d ? d < 0 ? `, ${(-d).toFixed(2)} faster than your best` : `, ${d.toFixed(2)} off your best` : ''); big(G.lap === TRACK.laps - 1 ? 'Last lap' : 'Lap ' + (G.lap + 1), note, 1.5, d < 0); if (d < 0) SFX.best(); else SFX.lap(); }
    else if (n === 'finish') { big('Finish!', mmss(G.time), 1.2); SFX.finish(); confetti(); }
    else if (n === 'result') { result(); return; }
  }
}
let hc = '', hl = '', hh = null;
function hud(fresh) {
  if (fresh) $('best').textContent = best.race ? 'Best ' + mmss(best.race) : 'No best yet';
  const c = clock(G.time), l = 'Lap ' + Math.min(TRACK.laps, G.lap + 1) + '/' + TRACK.laps; if (c !== hc) $('clock').textContent = hc = c; if (l !== hl) $('lap').textContent = hl = l;
  const T = document.body.classList.contains('hasTouch'), h = tut || G.state === 'done' ? '' : G.car.charge === 1 ? 'Gold dust! Let go now.' : G.time < 5 && !G.lap ? (T ? 'The engine looks after itself. Point with your left thumb.' : 'The engine looks after itself. Steer with left and right.') : T ? 'Tight corner? Hold Slide and steer.' : 'Tight corner? Hold Space and steer.'; if (h !== hh) $('hint').textContent = hh = h;
}
const STEP = 1 / 120;
function step(dt, now) { // one frame's worth of game
  if (mode === 'play') readInput();
  acc += dt;
  while (acc >= STEP) { acc -= STEP; const c = G.car; c.ox = c.x; c.oy = c.y; tick(STEP, inp); if (G.ev.length) { const g = G, m = mode; events(); if (g !== G || m !== mode) { acc = 0; break; } } }
  marks(G.car); dogStep(dt); camStep(dt); if (mode === 'play') hud();
}
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, dt = Math.min(.05, now - prev || 0); prev = now;
  if (mode !== 'pause') step(dt, now);
  const live = mode === 'play', c = G.car;
  crowdLevel(live ? .03 + cheer * .22 + G.excite * .35 : 0); engine(live && G.state !== 'done', G.state === 'grid' ? 18 + 40 * inp.slide : c.speed, c.slip, c.off, c.kick > 0); music(!live);
  if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
  draw(now);
}

/* ---- eras: the same track and the same car, seen through the machines of the day ---- */
const ERAS = [
  { year: 1980, id: 'arcade', name: 'Arcade', say: 'One screen, six colours' },
  { year: 1989, id: 'hand', name: 'Handheld', say: 'Four shades of green' },
  { year: 1992, id: 'bit16', name: '16-bit', say: 'Colour, crowds and a leaning camera' },
  { year: 1997, id: 'bit32', name: '32-bit', say: 'Polygons, and lots of them' },
], built = {};
function setEra(n, quiet) {
  const key = n + (n === 2 && tilted ? 's' : ''); eraN = n;
  if (!built[key]) { if (n === 0) Arcade.build(); if (n === 1) Handheld.build(); if (n === 2 && !tilted) ground = buildGround(); if (solid() && !Solid.build(n === 3)) { tilted = false; if (n === 3) eraN = 2; return setEra(2, quiet); } built[key] = true; } // no 3D here: stay flat
  document.body.dataset.era = ERAS[eraN].id; eraSound(eraN); store.set('pl-era', { era: eraN, tilt: tilted }); fit(); if (G) camReset(); dirtyCv = true;
  [...$('eras').children].forEach((b, i) => { b.setAttribute('aria-checked', i === eraN); b.tabIndex = i === eraN ? 0 : -1; }); viewLabel();
  if (!quiet && mode === 'play' && G.state === 'race') big(String(ERAS[eraN].year), ERAS[eraN].name, .9);
}
function toggleView() { if (eraN < 2) return; tilted = !tilted; setEra(eraN, true); }
const viewLabel = () => document.querySelectorAll('.view').forEach(b => { b.textContent = eraN === 0 ? 'Fixed screen' : eraN === 1 ? 'Top-down' : tilted ? 'Angled' : 'Top-down'; b.disabled = eraN < 2; });
ERAS.forEach((e, i) => { const b = document.createElement('button'), im = document.createElement('img'), t = document.createElement('b'); b.setAttribute('role', 'radio'); im.src = `eras/${e.id}.png`; im.alt = ''; t.textContent = e.year; b.append(im, t, e.name); b.title = e.say; b.onclick = () => { setEra(i); SFX.ui(); }; $('eras').append(b); });
$('eras').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = $('eras').children[(eraN + d + 4) % 4]; b.click(); b.focus(); });

/* ---- menu ---- */
const optRows = [...document.querySelectorAll('.opts')].map(box => ['mute', 'tune'].map(k => { const b = document.createElement('button'); b.onclick = () => { k === 'mute' ? toggleMute() : toggleTune(); SFX.ui(); }; box.append(b); return b; }));
const labels = () => optRows.forEach(([a, b]) => { a.textContent = muted ? 'Sound off' : 'Sound on'; b.textContent = tuneOff ? 'Music off' : 'Music on'; });
function toggleMute() { setMute(!muted); labels(); } function toggleTune() { setTune(!tuneOff); labels(); } labels();
$('play').onclick = () => { initSound(); startRace(); }; $('pause').onclick = () => pauseGame(true);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('hasTouch');
document.querySelectorAll('.view').forEach(b => b.onclick = () => { toggleView(); SFX.ui(); });
newRace(true); G.car.vx = 120; setEra(eraN, true); goHome(); $('play').focus(); requestAnimationFrame(frame);
