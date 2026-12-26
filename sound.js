// Every sound is synthesised. Nothing plays until the first click or key.
let ac, master, crowdGain, slipGain, slipTone, eng, noiseBuf, muted = false, tuneOff = false;
try { muted = localStorage.getItem('pl-mute') === '1'; tuneOff = localStorage.getItem('pl-music') === '0'; } catch {}
function initSound() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { b = b * .93 + (Math.random() * 2 - 1) * .25; d[i] = b + (Math.random() * 2 - 1) * .12; }
  const bed = (freq, q) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(master); n.start(); return [g, f]; };
  [crowdGain] = bed(620, .5); [slipGain, slipTone] = bed(1500, .7);
  // the engine: a saw and a low square, chopped by a slow wave so it putters
  const a = ac.createOscillator(), c = ac.createOscillator(), chop = ac.createOscillator(), depth = ac.createGain(), body = ac.createGain(), low = ac.createBiquadFilter(), g = ac.createGain();
  a.type = 'sawtooth'; c.type = 'square'; chop.type = 'square'; low.type = 'lowpass'; low.Q.value = 2; g.gain.value = 0; body.gain.value = .6; depth.gain.value = .4;
  a.connect(body); c.connect(body); chop.connect(depth).connect(body.gain); body.connect(low).connect(g).connect(master); a.start(); c.start(); chop.start();
  eng = { a, c, chop, low, g, depth }; eraSound(age);
}
// older machines had fewer voices, so the engine and the tune get plainer as you go back
let age = 2;
function eraSound(n) { age = n; if (eng) { eng.a.type = ['square', 'square', 'sawtooth', 'sawtooth'][n]; eng.c.type = ['square', 'square', 'square', 'triangle'][n]; } }
function setMute(m) { muted = m; try { localStorage.setItem('pl-mute', m ? '1' : '0'); } catch {} if (ac) master.gain.setTargetAtTime(m ? 0 : .7, ac.currentTime, .02); }
function setTune(off) { tuneOff = off; try { localStorage.setItem('pl-music', off ? '0' : '1'); } catch {} }
const glide = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
function crowdLevel(v) { if (ac) glide(crowdGain.gain, v, .15); }
function engine(on, speed, slip, off, kick) { // three gears, so you hear it climb
  if (!ac) return; const u = speed / 220, gear = u < .36 ? 0 : u < .7 ? 1 : 2, lo = [0, .26, .52][gear], hi = [.4, .74, 1.05][gear], rev = clamp((u - lo) / (hi - lo), 0, 1.25) * .75 + .25, f = (34 + rev * 58 + (kick ? 14 : 0)) * [2, 2, 1, 1][age];
  glide(eng.a.frequency, f); glide(eng.c.frequency, f / 2); glide(eng.chop.frequency, f / 4); glide(eng.depth.gain, .5 - u * .3); glide(eng.low.frequency, ([1400, 1000, 260, 340][age] + rev * 520 + (kick ? 500 : 0))); glide(eng.g.gain, on ? [.05, .06, .13, .15][age] : 0, .06);
  glide(slipGain.gain, on ? clamp((Math.abs(slip) - 25) / 110, 0, 1) * .5 + (off ? clamp(speed / 200, 0, 1) * .3 : 0) : 0, .04); glide(slipTone.frequency, off ? 700 : 1500);
}
function tone(f0, f1, dur, vol, type = 'square', when = 0) {
  if (!ac || muted) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
function hiss(freq, dur, vol, when = 0) {
  if (!ac || muted) return; const t = ac.currentTime + when, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); n.connect(f).connect(g).connect(master); n.start(t, Math.random()); n.stop(t + dur);
}
const run = (notes, gap, vol = .13, when = 0) => notes.forEach((f, i) => tone(f, f, gap * 1.5, vol, 'square', when + i * gap));
const SFX = {
  ui() { tone(520, 780, .06, .12); },
  ready() { tone(330, 330, .12, .14); },
  go() { tone(660, 660, .3, .16); tone(990, 990, .3, .06); hiss(700, .7, .5); },
  gold() { tone(990, 1480, .08, .09); },
  kick() { tone(170, 40, .2, .6, 'triangle'); hiss(420, .16, 1); hiss(2400, .06, .5); tone(120, 50, .1, .4, 'triangle', .11); },
  wall(p) { tone(140, 45, .14, .5 * p, 'triangle'); hiss(500, .16, .9 * p); hiss(2600, .05, .4 * p, .02); },
  lap() { run([659, 880], .09); hiss(700, 1.2, .8); },
  best() { run([523, 659, 784, 1047], .08); hiss(700, 1.6, 1.2); },
  finish() { run([523, 523, 523, 698, 880], .1, .14); hiss(700, 2.4, 1.6); },
  bark() { for (const t of [0, .16]) { tone(520, 260, .08, .12, 'sawtooth', t); hiss(1100, .06, .25, t); } },
};

/* ---- menu tune: a little stride piano for a village fair ---- */
const LEAD = '76 0 79 76 0 72 74 76|79 0 0 76 72 0 67 0|81 0 77 81 0 84 81 77|79 0 76 72 0 67 72 76|77 0 74 77 0 71 74 77|76 0 72 76 0 79 76 72|74 0 78 81 0 78 74 78|79 0 0 78 79 0 67 71|76 0 79 76 0 72 74 76|79 0 82 79 0 76 70 72|81 0 77 81 0 84 81 77|80 0 77 80 0 84 80 77|79 0 84 79 0 76 72 76|73 0 76 79 0 76 73 69|74 78 81 74 71 74 77 71|72 0 67 0 72 0 0 0'.split('|').map(b => b.split(' ').map(Number));
const BASS = [[48, 55, 64], [48, 55, 64], [41, 57, 65], [48, 55, 64], [43, 59, 65], [48, 55, 64], [50, 57, 66], [43, 59, 65], [48, 55, 64], [48, 58, 64], [41, 57, 65], [41, 56, 65], [48, 55, 64], [45, 55, 61], [50, 57, 66], [48, 55, 64]];
let tuneAt = 0, tuneN = 0; const hz = m => 440 * 2 ** ((m - 69) / 12);
function music(on) {
  if (!ac || ac.state !== 'running') return; if (!on || tuneOff || muted) { tuneAt = 0; return; }
  if (!tuneAt) { tuneAt = ac.currentTime + .1; tuneN = 0; }
  while (tuneAt < ac.currentTime + .15) {
    const bar = (tuneN >> 3) % 16, k = tuneN % 8, w = Math.max(0, tuneAt - ac.currentTime), n = LEAD[bar][k], [r, a, b] = BASS[bar];
    if (n) tone(hz(n), hz(n), age === 3 ? .3 : .17, age === 3 ? .1 : .045, age === 3 ? 'triangle' : 'square', w); if (!age) { tuneAt += k % 2 ? .19 : .24; tuneN++; continue; } // one voice, like the old cabinets
    if (k % 4 === 0) tone(hz(k ? r + 7 - (r > 47 ? 12 : 0) : r), hz(r) * .99, .2, .16, 'triangle', w);
    if (k % 4 === 2) { tone(hz(a), hz(a), .07, .03, 'square', w); tone(hz(b), hz(b), .07, .03, 'square', w); }
    tuneAt += k % 2 ? .19 : .24; tuneN++; // a gentle swing
  }
}
