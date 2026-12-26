const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), pick = a => a[Math.random() * a.length | 0];
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let G, mode = 'home', acc = 0, prev = 0, clock = 0, bigT = 0, stop = 0, count = 0, endT = 0, save = { level: 1, races: 0, wins: 0, point: false, ...store.get('bc-save', {}) };
const keep = () => store.set('bc-save', save);

/* ---- input: steer, and one button ---- */
const keys = new Set(), stickAt = { x: 0, y: 0 };
const MAP = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], fire: ['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyX', 'KeyZ', 'Enter'] };
const used = new Set(Object.values(MAP).flat()), on = k => MAP[k].some(c => keys.has(c)); let fire = false, padFire = false, padPause = false, lastWay = 0;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; initSound();
  if (!e.repeat) {
    if (e.code === 'KeyM') toggleMute(); if (e.code === 'KeyN') toggleTune();
    if (e.code === 'KeyR' && mode !== 'home') { startRace(); return; }
    if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) { pauseGame(mode === 'play'); return; }
  }
  if (mode !== 'play' || !used.has(e.code)) return; e.preventDefault();
  if (!e.repeat) { if (MAP.fire.includes(e.code)) fire = true; if (MAP.left.includes(e.code)) lastWay = -1; if (MAP.right.includes(e.code)) lastWay = 1; } keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pauseGame(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pauseGame(true); });
function readInput(c) {
  const l = on('left'), r = on('right'), h = l && r ? lastWay : r - l, v = on('down') - on('up'); let s = 0, ax = stickAt.x, ay = stickAt.y, pads = []; try { pads = navigator.getGamepads(); } catch {} // press both and the newest wins
  if (save.point) { ax += h; ay += v; } else s = h;
  for (const g of pads) if (g && g.buttons.length > 7) { const p = i => !!(g.buttons[i] && g.buttons[i].pressed), a = g.axes[0] || 0, b = g.axes[1] || 0; if (save.point) { if (Math.hypot(a, b) > .35) { ax += a; ay += b; } ax += p(15) - p(14); ay += p(13) - p(12); } else { if (Math.abs(a) > .15) s += Math.sign(a) * (Math.abs(a) - .15) / .7; s += p(15) - p(14); } const f = [0, 1, 2, 5, 7].some(p); if (f && !padFire) fire = true; padFire = f; if (p(9) && !padPause) pauseGame(true); padPause = p(9); }
  if (ax || ay) s = wrap(Math.atan2(ay, ax) - c.a) * 3.6 - c.spin * .1; // point where you want to go
  c.steer = clamp(s, -1, 1); if (fire) { if (c.tank < 1 && c.burn <= 0) SFX.down(); c.want = true; fire = false; }
}
let stickId = null, fireId = null, sx = 0, sy = 0; const stick = $('stick'), nub = stick.firstElementChild;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || mode !== 'play') return; cv.setPointerCapture(e.pointerId);
  if (e.clientX > innerWidth * .6) { fireId = e.pointerId; fire = true; $('tFire').classList.add('on'); }
  else if (stickId === null) { stickId = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.cssText = `left:${sx - 56}px;top:${sy - 56}px;bottom:auto`; }
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== stickId) return; const x = e.clientX - sx, y = e.clientY - sy, d = Math.hypot(x, y); if (d < 9) return; stickAt.x = x / d; stickAt.y = y / d; const m = Math.min(d, 40); nub.style.transform = `translate(${stickAt.x * m}px,${stickAt.y * m}px)`; if (d > 56) { sx += stickAt.x * (d - 56); sy += stickAt.y * (d - 56); } });
const drop = e => { if (e.pointerId === stickId) letGo(); if (e.pointerId === fireId) { fireId = null; $('tFire').classList.remove('on'); } };
function letGo() { stickId = null; stickAt.x = stickAt.y = 0; nub.style.transform = ''; stick.style.cssText = ''; }
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
const touchy = () => document.body.classList.contains('hasTouch');
addEventListener('pointerdown', e => { initSound(); if (e.pointerType === 'touch') { document.body.classList.add('hasTouch'); $('touch').hidden = mode !== 'play'; } }, true);
addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });

/* ---- what just happened, and how it looks and sounds ---- */
const MOAN = ['OI', 'HEY', 'MY PAINT', 'WATCH IT', 'STEADY', 'COR'];
function events() {
  for (const { type, c, v, d } of G.events.splice(0)) {
    const live = mode === 'play', mine = c === G.me || d === G.me;
    if (type === 'boost') { burst('fire', c.x - Math.cos(c.a) * 15, c.y - Math.sin(c.a) * 15, 8, 70, 2.6); if (live && mine) SFX.boost(); }
    else if (type === 'tank' && live && mine) SFX.tank(c.tank | 0);
    else if (type === 'bale') { burst('straw', c.x, c.y, 4 + v / 14 | 0, 80, 1.6, .6); if (live && mine && v > 60) { SFX.crash(Math.min(1, v / 150)); shake = Math.min(4, v / 35); } }
    else if (type === 'hit') {
      if (v > 30) { burst('spark', (c.x + d.x) / 2, (c.y + d.y) / 2, 3 + v / 18 | 0, 90, 1.3, .3); if (v > 60) burst('dust', (c.x + d.x) / 2, (c.y + d.y) / 2, 4, 50, 4); }
      if (!live || !mine) continue; SFX.bump(Math.min(1, v / 110)); const o = c === G.me ? d : c;
      if (v > 75) { shake = Math.min(4, v / 34); stop = .035; if (Math.random() < .5) say(o, pick(MOAN)); }
    }
    else if (type === 'line' && live && G.cheer < .4) G.cheer = .5;
    else if (type === 'out') {
      burst('smoke', c.x, c.y, 16, 60, 6, .8); burst('spark', c.x, c.y, 8, 110, 1.6); c.satAt = clock + .5; G.cheer = 1;
      if (!live) continue;
      if (mine) { SFX.lost(); shake = 4; if (!G.over) endT = 1.3; big('Out!', c.gap < .35 ? 'By a nose' : '', 1.3); }
      else { if (!G.over) { SFX.out(); if (!G.me.out && G.left().length > 2) big('', c.name + ' is out', 1.1); if (G.order().at(-1) === G.me) setTimeout(() => mode === 'play' && SFX.safe(), 350); } }
    }
    else if (type === 'duel' && live && !G.me.out) { big('Last two', 'First over the line wins', 1.7, true); SFX.duel(); }
    else if (type === 'win') {
      G.cheer = 3; if (c === G.me || mode !== 'play') for (let i = 0; i < (still ? 20 : 110); i++) puff('conf', c.x + rand(-120, 120), c.y + rand(-60, 60), rand(-40, 40), rand(-30, 30), rand(1, 2.4), 1.7, rand(20, 90), rand(40, 120), 110);
      if (live) { endT = c === G.me ? 2.2 : 1.4; if (c === G.me) { big('You win!', '', 2.2, true); SFX.win(); } }
    }
  }
}
let wasPlace = 0, placeT = 0;
function places(dt) { // a soft blip when you gain or lose a place and it sticks
  const p = G.place(G.me), n = G.left().length; if (G.me.out) return; if (p === wasPlace) { placeT = 0; return; } placeT += dt;
  if (placeT > .3) { if (wasPlace && G.t > 1.5 && n === places.n) p < wasPlace ? SFX.up() : SFX.down(); wasPlace = p; places.n = n; placeT = 0; }
}

/* ---- race flow ---- */
function big(t, small = '', hold = 1, good) { const e = $('big'); e.textContent = t; if (small) e.append(el('small', small)); e.classList.toggle('good', !!good); e.classList.toggle('only', !t); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); bigT = hold; }
function setMode(m) { mode = m; $('menu').hidden = m === 'play'; $('hud').hidden = m === 'home'; $('pause').hidden = m !== 'play'; $('home').hidden = m !== 'home'; $('panel').hidden = m === 'home' || m === 'play'; $('touch').hidden = m !== 'play' || !touchy(); keys.clear(); fire = false; letGo(); }
function begin(level, demo) {
  G = newRace(level); G.cheer = 0; G.me.brain = demo ? { barge: .5, block: .4, slide: .7, skill: .6, wait: 0, slop: 0, lane: G.me.off, itch: 0 } : null;
  for (const c of G.cars) { c.px = c.dx = c.x; c.py = c.dy = c.y; c.pa = c.da = c.a; } fx.length = words.length = 0; sx2.clearRect(0, 0, W, H); acc = stop = endT = shake = 0; wasPlace = 0; places.n = FIELD; camera(G.me, 0); strip(true);
}
function startRace() { begin(save.level); setMode('play'); if (document.activeElement) document.activeElement.blur(); count = 1.5; big('Ready', 'Race ' + save.level + ' of ' + LEVELS, 1.5); SFX.ready(); }
function goHome() { begin(4, true); G.go = true; bigT = .01; setMode('home'); $('play').textContent = 'Race ' + save.level; $('ladder').replaceChildren(...Array.from({ length: LEVELS }, (_, i) => el('li', i + 1, i < save.wins ? 'won' : i === save.level - 1 ? 'now' : ''))); $('play').focus(); }
function panel(title, text, acts) { $('pt').textContent = title; $('pp').textContent = text; bigT = .01; [1, 2, 3].forEach(i => { const b = $('p' + i), a = acts[i - 1]; b.hidden = !a; if (a) { b.textContent = a[0]; b.onclick = () => { SFX.ui(); a[1](); }; } }); }
function pauseGame(p) {
  if (p && mode === 'play' && !endT) { setMode('pause'); panel('Paused', '', [['Resume', () => pauseGame(false)], ['Restart', startRace], ['Menu', goHome]]); $('p1').focus(); }
  else if (!p && mode === 'pause') { setMode('play'); if (document.activeElement) document.activeElement.blur(); }
}
function result() {
  const p = G.me.out || 1, easy = p === 1 && G.bench.at(-1).gap > 3.5, lap = FIELD + 1 - p, was = save.level; save.races++;
  if (p === 1) { save.level = Math.min(LEVELS, save.level + (easy ? 2 : 1)); save.wins = Math.max(save.wins, was, save.level - 1); } keep(); setMode('over');
  if (p === 1) panel(was === LEVELS ? 'Champion!' : 'You win!', was === LEVELS ? 'All eight races won. Nobody left to beat.' : easy && save.level > was + 1 ? `That was too easy, so you skip straight to race ${save.level}.` : `Race ${save.level} has sharper rivals.`, [[was === LEVELS ? 'Race again' : 'Race ' + save.level, startRace], ['Menu', goHome]]);
  else { const g = G.me.gap, by = G.saved; panel(nth(p) + ' of ' + FIELD, `${p === 2 ? 'Beaten to the win' : 'Out on lap ' + lap}${by ? `, ${g < .06 ? 'a whisker' : g.toFixed(1) + ' seconds'} behind ${by}` : ''}.`, [['Again', startRace], ['Menu', goHome]]); }
  setTimeout(() => { if (mode === 'over') $('p1').focus(); }, 400); // so a late boost can't skip the result
}

/* ---- the running order: eight faces, last one in the red ---- */
const FACES = {};
let stripKey = '';
function strip(fresh) {
  if (fresh) { stripKey = ''; $('strip').replaceChildren(...G.cars.map(c => { const li = el('li', null, c === G.me ? 'me' : ''), f = mk(20, 20); f.getContext('2d').drawImage(FACE[c.name], 0, 0); li.append(f); li.style.setProperty('--c', PAINT[c.name][0]); li.setAttribute('aria-label', c.name); return FACES[c.name] = li; })); }
  const o = G.go ? G.order() : G.left(), key = o.map(c => c.name).join() + G.go; if (key === stripKey) return; stripKey = key;
  o.forEach((c, i) => { const e = FACES[c.name]; e.style.setProperty('--i', i); e.classList.toggle('last', G.go && i === o.length - 1 && o.length > 1); });
  G.bench.forEach(c => { const e = FACES[c.name]; e.style.setProperty('--i', c.out - 1); e.classList.remove('last'); e.classList.add('gone'); });
}
let hinted = null;
function hint() {
  const T = touchy(), c = G.me, h = save.races > 2 || G.over || c.out ? '' : G.t < 5 ? (T ? 'The car drives itself. Point the way with your left thumb' : save.point ? 'The car drives itself. Hold the way you want to go' : 'The car drives itself. Left and right steer') : c.boosts > 2 ? '' : c.tank >= 1 && G.t > 6 ? (T ? 'You have a boost. Tap Boost' : 'You have a boost. Press Space') : c.tank < 1 && G.t < 14 ? 'Steer hard to slide. Sliding earns boosts' : '';
  if (h !== hinted) $('hint').textContent = hinted = h;
}

/* ---- the loop ---- */
let dustT = 0;
function trails(dt) {
  dustT += dt; if (dustT < .03) return; dustT = 0; skids(G);
  for (const c of G.left()) { const v = Math.hypot(c.vx, c.vy); if (v < 50) continue; const C = Math.cos(c.a), N = Math.sin(c.a), w = pick([-7, 7]), x = c.x - C * 11 - N * w, y = c.y - N * 11 + C * w;
    if (c.verge) puff('grass', x, y, rand(-25, 25), rand(-25, 25), rand(.2, .45), rand(1.4, 2.4), 1, rand(20, 60), 170);
    if (c.sliding && Math.abs(c.slip) > 30 || Math.random() < .14) puff('dust', x, y, c.vx * .15 + rand(-14, 14), c.vy * .15 + rand(-14, 14), rand(.25, .55), c.sliding ? rand(3, 5.5) : rand(1.5, 2.5)); }
}
function tick(dt) {
  if (stop > 0) { stop -= dt; return; }
  if (count > 0) { if (mode === 'play') readInput(G.me); G.me.want = false; if ((count -= dt) <= 0) { G.go = true; if (mode === 'play') { big('Go!', '', .7); SFX.go(); G.cheer = 1; } } }
  acc += dt; while (acc >= STEP) {
    acc -= STEP; for (const c of G.cars) { c.px = c.x; c.py = c.y; c.pa = c.a; }
    if (mode === 'play' && !G.me.out && !G.over && G.go) { const n = G.me.burn; readInput(G.me); step(G); if (G.me.burn > n) G.me.boosts = (G.me.boosts || 0) + 1; }
    else { if (G.over) for (const c of G.left()) { if (!c.brain) c.brain = { barge: 0, block: 0, slide: .5, skill: .6, wait: 0, slop: 0, lane: c.off, itch: 0 }; think(c, G, STEP); c.want = false; c.gas = .6; drive(c, STEP, G); } else step(G); }
    if (G.me.out && !G.saved) { const o = G.order(); G.saved = (o.filter(c => c.laps >= G.lap - 1).at(-1) || o[0]).name; }
    if (G.events.length) events(); if (stop > 0) break;
  }
  const u = clamp(acc / STEP, 0, 1); for (const c of G.cars) { c.dx = c.px + (c.x - c.px) * u; c.dy = c.py + (c.y - c.py) * u; c.da = c.pa + wrap(c.a - c.pa) * u; }
  G.cheer = Math.max(0, G.cheer - dt * .8); shake = Math.max(0, shake - dt * 14); trails(dt); fxStep(dt); dogStep(G, dt); camera(G.me.out ? G.order()[0] : G.me, dt); strip();
  if (mode === 'play') { hint(); if (G.go) places(dt); }
  if (endT > 0 && (endT -= dt) <= 0 && mode === 'play') result();
  if (mode === 'home' && G.over && (G.rest = (G.rest || 0) + dt) > 4) { begin(4, true); G.go = true; }
}
function frame(ms) {
  requestAnimationFrame(frame); const now = ms / 1000, dt = Math.min(.05, now - prev || 0); prev = now;
  if (mode !== 'pause') { clock += dt; tick(dt); }
  const live = mode === 'play', c = G.me; crowdLevel(live ? .1 + Math.min(1, G.cheer) * .4 : 0);
  engine(live && !c.out && !G.over, G.go ? Math.hypot(c.vx, c.vy) : 40, c.sliding ? clamp(Math.abs(c.slip) / 90, .15, 1) : 0, c.verge, c.burn > 0); music(!live);
  if (bigT > 0 && (bigT -= dt) <= 0) $('big').textContent = '';
  draw(G, clock, live || mode === 'pause');
}

/* ---- menu ---- */
const optRows = [...document.querySelectorAll('.opts')].map(box => ['way', 'mute', 'tune'].map(k => { const b = el('button'); b.onclick = () => { if (k === 'way') { save.point = !save.point; keep(); labels(); } else k === 'mute' ? toggleMute() : toggleTune(); SFX.ui(); }; b.className = k; box.append(b); return b; }));
function labels() { optRows.forEach(([w, a, b]) => { w.textContent = save.point ? 'Steer: point the way' : 'Steer: left and right'; a.textContent = muted ? 'Sound off' : 'Sound on'; b.textContent = tuneOff ? 'Music off' : 'Music on'; }); const k = $('keys'); k.replaceChildren(); for (const t of save.point ? ['Arrows'] : ['Left', 'Right']) k.append(el('kbd', t), ' '); k.append(save.point ? 'point the way ' : 'steer ', el('kbd', 'Space'), ' boost'); }
function toggleMute() { setMute(!muted); labels(); } function toggleTune() { setTune(!tuneOff); labels(); } labels();
$('play').onclick = () => { initSound(); startRace(); }; $('pause').onclick = () => pauseGame(true);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('hasTouch');
[...document.querySelectorAll('#how canvas')].forEach((c, i) => { // three little pictures of the whole idea
  c.width = 288; c.height = 156; const x = c.getContext('2d'); x.scale(3, 3); x.imageSmoothingEnabled = false; const R = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h); }, car = (who, a, b, t) => { shadow(x, a + 1, b + 5, 13, 8); x.drawImage(carSprite(who, t), a - MID, b - MID, CS, CS); }, dot = (a, b, r, k) => { x.fillStyle = k; disc(x, a, b, r, r); };
  R(0, 0, 96, 52, '#e9c083'); for (let k = 0; k < 26; k++) R(k * 37 % 96, 6 + k * 23 % 42, 3, 1, k % 2 ? '#dfb172' : '#f3d29c'); R(0, 0, 96, 5, '#86d266'); R(0, 5, 96, 1, '#a56f3e');
  if (i === 0) { for (let k = 0; k < 26; k++) { R(8 + k * 1.6, 41 - k * k * .021, 3, 2, '#b98558'); R(16 + k * 1.5, 48 - k * k * .021, 3, 2, '#b98558'); } for (const [a, b, r] of [[16, 40, 6], [27, 42, 5], [36, 36, 4]]) dot(a, b, r, '#f7e3bd'); car('You', 60, 28, -.75); }
  if (i === 1) { for (const [a, b, r, k] of [[14, 30, 3, '#ff4d4d'], [21, 28, 4, '#ff8a3c'], [30, 30, 5, '#ffd02e'], [36, 29, 3, '#fff8ea']]) dot(a, b, r, k); car('You', 54, 30, 0); for (let k = 0; k < 3; k++) { R(41 + k * 9, 8, 9, 7, INK); R(42 + k * 9, 9, 7, 5, k < 2 ? '#ffd02e' : '#5a4a72'); } }
  if (i === 2) { car('Otto', 65, 22, -.7); car('You', 40, 32, -.1); for (const [a, b] of [[53, 20], [57, 38], [50, 14], [62, 42], [55, 28]]) { R(a - 1, b, 4, 2, '#fff8ea'); R(a, b - 1, 2, 4, '#ffd02e'); } }
});
addEventListener('resize', () => { fit(); if (G) camera(G.me, 0); }); fit(); goHome(); requestAnimationFrame(frame);
