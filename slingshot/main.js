const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), mmss = t => (t / 60 | 0) + ':' + (t % 60).toFixed(2).padStart(5, '0');
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let G, mode = 'home', acc = 0, prev = 0, bigT = 0, stop = 0, slow = 0, combo = 0, comboT = 0, save = { races: 0, best: 0, wins: 0, podiums: 0, time: 0, ...store.get('ss-save', {}) };

/* ---- input: steer, and one button ---- */
const inp = { steer: 0, fire: false }, keys = new Set(), tch = { steer: 0 };
const MAP = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], fire: ['Space', 'ArrowUp', 'KeyW', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyX', 'KeyZ'], rest: ['ArrowDown', 'KeyS'] };
const used = new Set(Object.values(MAP).flat()), on = k => MAP[k].some(c => keys.has(c)); let padFire = false, padPause = false, lastWay = 0;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; initSound();
  if (!e.repeat) {
    if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyN') toggleTune();
    if (e.code === 'KeyR' && mode !== 'home') { startRace(); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) { pauseGame(mode === 'play'); return; }
  }
  if (mode !== 'play' || !used.has(e.code)) return; e.preventDefault();
  if (!e.repeat) { if (MAP.fire.includes(e.code)) inp.fire = true; if (MAP.left.includes(e.code)) lastWay = -1; if (MAP.right.includes(e.code)) lastWay = 1; } keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pauseGame(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pauseGame(true); });
function readInput() {
  const l = on('left'), r = on('right'); let s = l && r ? lastWay : r - l, pads = []; try { pads = navigator.getGamepads(); } catch {} // press both and the newest wins
  for (const g of pads) if (g && g.buttons.length > 7) { const p = i => !!(g.buttons[i] && g.buttons[i].pressed), a = g.axes[0] || 0; if (Math.abs(a) > .15) s += Math.sign(a) * (Math.abs(a) - .15) / .7; s += p(15) - p(14); const f = [0, 1, 2, 5, 7].some(p); if (f && !padFire) inp.fire = true; padFire = f; if (p(9) && !padPause) pauseGame(true); padPause = p(9); }
  inp.steer = clamp(s + tch.steer, -1, 1);
}
let stickId = null, fireId = null, sx = 0; const stick = $('stick'), nub = stick.firstElementChild;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || mode !== 'play') return; cv.setPointerCapture(e.pointerId);
  if (e.clientX > innerWidth * .55) { fireId = e.pointerId; inp.fire = true; $('tFire').classList.add('on'); }
  else if (stickId === null) { stickId = e.pointerId; sx = e.clientX; stick.style.cssText = `left:${Math.max(4, sx - 58)}px;top:${e.clientY - 32}px;bottom:auto`; }
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== stickId) return; let x = e.clientX - sx; if (Math.abs(x) > 40) { sx = e.clientX - Math.sign(x) * 40; x = Math.sign(x) * 40; } tch.steer = Math.abs(x) < 5 ? 0 : clamp(x / 26, -1, 1); nub.style.transform = `translate(${x * .65}px)`; });
const drop = e => { if (e.pointerId === stickId) { stickId = null; tch.steer = 0; nub.style.transform = ''; stick.style.cssText = ''; } if (e.pointerId === fireId) { fireId = null; $('tFire').classList.remove('on'); } };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('pointerdown', e => { initSound(); if (e.pointerType === 'touch') { document.body.classList.add('hasTouch'); $('touch').hidden = mode !== 'play'; } }, true);
addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });

/* ---- what just happened, and how it looks and sounds ---- */
const GRUMBLE = ['OI', 'HEY', 'COR', 'BLAST', 'NOT FAIR', 'EH', 'DRAT'], CROW = ['TA TA', 'BYE', 'TOOT', 'HEE HEE', 'SORRY'], SHOVE = ['OI', 'MY PAINT', 'WATCH IT', 'STEADY'];
const burst = (c, kind, n, back, power) => { const p = spot(c.s - back, c.d); for (let i = 0; i < n; i++) puff(kind, p.x + rand(-6, 6), p.y + rand(-6, 6), rand(-power, power), rand(-power, power), rand(10, 50), rand(.25, .55), rand(2, 5), 60); };
function events() {
  for (const [n, a, b, c] of G.ev.splice(0)) {
    const you = G.you, live = mode === 'play' && !G.demo;
    if (n === 'shot') { burst(a, 'fire', a.me ? 16 : 7, 20, 70); if (live && a.me) { SFX.shot(a.size); cam.shake = 2 + a.size * 3; G.excite = Math.max(G.excite, .5); } continue; }
    if (n === 'wall') { burst(a, 'grass', 10, 0, 90); if (live && a.me) { SFX.wall(b); cam.shake = 6; stop = .04; } continue; }
    if (n === 'rub' || n === 'shunt') { const p = spot((a.s + b.s) / 2, (a.d + b.d) / 2); for (let i = 0; i < 5; i++) puff('spark', p.x, p.y, rand(-120, 120), rand(-120, 120), rand(20, 70), rand(.15, .35), 1.6, 120, 5);
      if (live && (a.me || b.me)) { SFX.rub(Math.min(1, .4 + c)); cam.shake = Math.max(cam.shake, 2 + c * 3); if (n === 'shunt') stop = .025; if (Math.random() < .35) cry(a.me ? b : a, pick(SHOVE)); } continue; }
    if (n === 'line' && a.done === 1) { G.excite = 1; const p = spot(GOAL, 0); if (!still) for (let i = 0; i < 90; i++) puff('conf', p.x + rand(-150, 150), p.y + rand(-90, 90), rand(-40, 40), rand(-40, 40), rand(50, 150), rand(1, 2.2), 2, 130, rand(20, 60)); }
    if (!live) continue;
    if (n === 'go') { big('Go!', '', .7); SFX.go(); G.excite = 1; }
    else if (n === 'full') { SFX.full(); }
    else if (n === 'empty') SFX.empty();
    else if (n === 'pass') { combo = comboT > 0 ? combo + 1 : 0; comboT = 1.4; SFX.pass(combo); flash('up'); G.excite = Math.min(1, G.excite + .3); if (Math.random() < .4) cry(a, pick(GRUMBLE)); if (combo === 2) big('Three at once', '', .8, true); if (combo === 4) big('Five at once!', '', .9, true); if (G.place === 1 && !G.led) { G.led = true; big('You lead!', 'Everyone behind you has a tow', 1.4, true); } }
    else if (n === 'passed') { SFX.passed(); flash('down'); if (Math.random() < .3) cry(a, pick(CROW)); }
    else if (n === 'last') { big('Last stretch', 'Save a full one for the line', 1.6); SFX.last(); }
    else if (n === 'finish') { slow = .9; big(a === 1 ? 'You won!' : nth(a), '', 1.7, a <= 3); a === 1 ? SFX.win() : SFX.finish(); G.excite = 1; G.shown = -1.9; }
  }
}
let flashT = 0; const flash = way => { $('place').className = way; flashT = .5; };

/* ---- race flow ---- */
function big(t, small = '', hold = 1, good) { const e = $('big'); e.textContent = t; if (small) e.append(el('small', small)); e.classList.toggle('good', !!good); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = hold; }
function setMode(m) { mode = m; $('menu').hidden = m === 'play'; $('hud').hidden = m === 'home' || m === 'over'; $('pause').hidden = m !== 'play'; $('home').hidden = m !== 'home'; $('panel').hidden = m === 'home' || m === 'play'; $('touch').hidden = m !== 'play' || !document.body.classList.contains('hasTouch'); keys.clear(); inp.fire = false; tch.steer = 0; }
function begin(demo) { G = newRace(demo); G.excite = .4; for (const c of G.cars) { c.rs = c.ps = c.s; c.rd = c.pd = c.d; } fx.length = cries.length = 0; acc = stop = slow = combo = comboT = 0; for (const o of DOGS) { o.seen = false; o.d = o.side * 330; o.bark = 0; } camReset(G.you); }
function startRace() { begin(false); setMode('play'); if (document.activeElement) document.activeElement.blur(); big('Ready', '', 1.25); SFX.ready(); hud(true); }
function goHome() { begin(true); G.you = G.cars[5]; for (const c of G.cars) c.v = 250; camReset(G.you); bigT = .01; setMode('home'); record(); }
function record() { const e = $('record'); e.replaceChildren(); if (!save.races) return; const b = t => el('b', t); if (save.wins) e.append(b(save.wins + (save.wins === 1 ? ' win' : ' wins')), ` in ${save.races} ${save.races === 1 ? 'race' : 'races'}. Best time `, b(mmss(save.time))); else e.append('Best finish ', b(nth(save.best)), ` in ${save.races} ${save.races === 1 ? 'race' : 'races'}`); }
function panel(title, text, acts) { $('pt').textContent = title; $('pp').textContent = text; $('table').replaceChildren(); bigT = .01; [1, 2, 3].forEach(i => { const b = $('p' + i), a = acts[i - 1]; b.hidden = !a; if (a) { b.textContent = a[0]; b.onclick = () => { SFX.ui(); a[1](); }; } }); }
function pauseGame(p) {
  if (p && mode === 'play' && G.state !== 'done') { setMode('pause'); panel('Paused', '', [['Resume', () => pauseGame(false)], ['Restart', startRace], ['Menu', goHome]]); $('p1').focus(); }
  else if (!p && mode === 'pause') { setMode('play'); if (document.activeElement) document.activeElement.blur(); }
}
function result() {
  const p = G.you.done, t = G.you.at, first = !save.races, was = save.best; save.races++; save.best = was ? Math.min(was, p) : p; if (p === 1) save.wins++; if (p <= 3) save.podiums++; save.time = save.time ? Math.min(save.time, t) : t; store.set('ss-save', save);
  const cars = G.order(), win = cars[0], gap = c => c.done ? c.at - win.at : (GOAL - c.s) / Math.max(200, c.v) + G.t - win.at, i = cars.indexOf(G.you), show = [...new Set([0, 1, 2, i - 1, i])].filter(k => k >= 0).sort((a, b) => a - b).slice(0, 5);
  const ahead = cars[i - 1], d = ahead ? gap(G.you) - gap(ahead) : 0;
  setMode('over'); panel(p === 1 ? 'You won!' : nth(p) + ' of ' + cars.length, p === 1 ? `Last to first, with ${(gap(cars[1])).toFixed(2)} seconds to spare over ${cars[1].name}.` : (was && p < was ? 'Your best finish yet. ' : '') + `${ahead.name} beat you by ${d < .05 ? 'a whisker' : d.toFixed(2) + ' seconds'}.`, [['Again', startRace], ['Menu', goHome]]);
  $('table').replaceChildren(...show.map(k => { const c = cars[k], li = el('li', null, c.me ? 'me' : ''), f = mk(20, 20); f.getContext('2d').drawImage(FACE[c.name], 0, 0); li.append(el('span', nth(k + 1)), f, el('span', c.name), el('span', k ? '+' + gap(c).toFixed(2) : mmss(win.at))); return li; }));
  setTimeout(() => { if (mode === 'over') $('p1').focus(); }, 500); // so a late tap on fire can't skip the result
}
let hp = 0, hh = null;
function hud(fresh) {
  if (fresh) { hh = null; $('place').className = ''; } if (fresh || hp !== G.place) $('pos').textContent = nth(hp = G.place);
  const T = document.body.classList.contains('hasTouch'), y = G.you, learn = save.races < 3; $('tFire').classList.toggle('full', !!y.full);
  const h = !learn || G.state === 'done' ? '' : G.state === 'grid' || G.t < 4 ? (T ? 'The car drives itself forward. Slide your left thumb to change lane' : 'The car drives itself forward. Left and right change lane') : G.shots >= 3 ? '' : y.full ? (y.ahead && y.ahead.s - y.s < 120 ? 'Full! Pull out into a gap' : T ? 'Gap ahead? Tap Sling' : 'Gap ahead? Press Space') : y.shot > 0 ? '' : y.tow > .1 ? 'Good. Stay in the tow and let it fill' : 'Tuck in right behind a car';
  if (h !== hh) $('hint').textContent = hh = h;
}

/* ---- the loop ---- */
const TICK = 1 / 120;
function dogs(dt) { for (const o of DOGS) { o.bark -= dt; const near = G.cars.some(c => Math.abs(c.s - o.s) < 330), to = o.side * (near ? EDGE + 18 : 330), d = to - o.d; o.run = Math.abs(d) > 4; if (o.run) { o.d += clamp(d, -190 * dt, 190 * dt); o.face = Math.sign(d); } if (near && !o.run && o.bark < -1) { o.bark = .5; if (mode === 'play' && Math.abs(G.you.s - o.s) < 330) SFX.bark(); } } }
let dustT = 0;
function trails(dt) {
  dustT += dt; if (dustT < .03) return; dustT = 0;
  for (const c of G.cars) { if (Math.abs(c.s - G.you.s) > 620 || c.v < 60) continue; const st = LINE[clamp(c.s / STEP | 0, 0, LINE.length - 1)].floor === 'stone';
    if (c.shot > 0) { const p = spot(c.s - 19, c.d + rand(-6, 6)); puff('fire', p.x, p.y, rand(-20, 20), rand(-20, 20), rand(4, 16), rand(.18, .4), rand(2, 4.5)); }
    if (c.off || c.wide > 30 || Math.random() < (st ? .06 : .3)) { const p = spot(c.s - 16, c.d + pick([-10, 10])); puff(c.off ? 'grass' : st ? 'grey' : 'dust', p.x, p.y, rand(-16, 16), rand(-16, 16), rand(6, 18), rand(.25, .5), c.off || c.wide > 30 ? rand(2.5, 4.5) : rand(1.4, 3)); } }
}
function step(dt) {
  if (mode === 'play') readInput(); if (stop > 0) { stop -= dt; camStep(G.you, dt); return; }
  if (slow > 0) { slow -= dt; dt *= .4; }
  acc += dt; while (acc >= TICK) { acc -= TICK; for (const c of G.cars) { c.ps = c.s; c.pd = c.d; } G.tick(TICK, inp); if (G.state !== 'grid') inp.fire = false; if (G.ev.length) events(); if (stop > 0) break; }
  const u = clamp(acc / TICK, 0, 1); for (const c of G.cars) { c.rs = mix(c.ps, c.s, u); c.rd = mix(c.pd, c.d, u); }
  G.excite = Math.max(0, G.excite - .4 * dt); comboT -= dt; trails(dt); fxStep(dt); dogs(dt); camStep(G.you, dt);
  if (G.shown < 0 && (G.shown += dt) >= 0 && mode === 'play') result();
  if (mode === 'home' && (G.you.s > GOAL + 420)) goHome();
  if (mode === 'play') hud();
}
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, dt = Math.min(.05, now - prev || 0); prev = now;
  if (mode !== 'pause') step(dt); paintSome();
  const live = mode === 'play', y = G.you; if (flashT > 0 && (flashT -= dt) <= 0) $('place').className = '';
  let near = 0; if (live) for (let i = from(CROWD, y.s - 260); i < CROWD.length && CROWD[i].s < y.s + 260; i++) near++;
  crowdLevel(live ? .02 + Math.min(1, near / 50) * .22 + G.excite * .28 : 0); engine(live && G.state !== 'done', G.state === 'grid' ? 60 : y.v, y.off, y.shot > 0, y.tow, y.charge); music(!live);
  if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
  draw(G, now, live || mode === 'pause');
}

/* ---- menu ---- */
const optRows = [...document.querySelectorAll('.opts')].map(box => ['mute', 'tune'].map(k => { const b = el('button'); b.onclick = () => { k === 'mute' ? toggleMute() : toggleTune(); SFX.ui(); }; box.append(b); return b; }));
const labels = () => optRows.forEach(([a, b]) => { a.textContent = muted ? 'Sound off' : 'Sound on'; b.textContent = tuneOff ? 'Music off' : 'Music on'; });
function toggleMute() { setMute(!muted); labels(); } function toggleTune() { setTune(!tuneOff); labels(); } labels();
$('play').onclick = () => { initSound(); startRace(); }; $('pause').onclick = () => pauseGame(true);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('hasTouch');
[...document.querySelectorAll('#how canvas')].forEach((c, i) => { // three little pictures of the whole idea
  const x = c.getContext('2d'), R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }, car = (who, a, b) => x.drawImage(carSprite(who, -Math.PI / 2, 0), a - MID, b - MID), me = { ...RIVALS[0], name: 'You', color: '#ff4d4d', me: true };
  c.width = 90; c.height = 74; R(0, 0, 90, 74, '#dfab6c'); for (const a of [12, 72]) R(a, 0, 6, 74, '#d39f60'); R(0, 0, 5, 74, '#7ccb66'); R(85, 0, 5, 74, '#7ccb66'); R(5, 0, 2, 74, '#96603a'); R(83, 0, 2, 74, '#96603a');
  const tow = (a, b, h) => { x.globalAlpha = .55; R(a - 9, b, 18, h, '#ffe88a'); x.globalAlpha = 1; for (const [p, q] of [[-7, 4], [0, 12], [6, 2]]) R(a + p, b + q, 2, 7, '#ffd02e'); };
  if (i === 0) { tow(45, 26, 24); car(RIVALS[0], 45, 18); car(me, 45, 52); } if (i === 1) { tow(32, 26, 30); car(RIVALS[0], 32, 18); car(me, 58, 48); } if (i === 2) { car(RIVALS[0], 30, 54); car(me, 58, 22); for (const [a, b, r, k] of [[58, 44, 5, '#ffd02e'], [55, 52, 4, '#ff4d4d'], [61, 58, 3, '#fff8ea'], [57, 65, 2, '#ffd02e']]) x.drawImage(puffSprite(k, r), a - 6, b - 6); }
});
addEventListener('resize', fit); fit(); goHome(); $('play').focus(); requestAnimationFrame(frame);
