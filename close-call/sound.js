// Every sound is synthesised. Nothing plays until the first click or key.
let ac, master, crowdGain, slipGain, slipTone, windGain, windTone, burnGain, eng, noiseBuf, muted = false, tuneOff = false;
try { muted = localStorage.getItem('cc-mute') === '1'; tuneOff = localStorage.getItem('cc-music') === '0'; } catch {}
function initSound() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { b = b * .93 + (Math.random() * 2 - 1) * .25; d[i] = b + (Math.random() * 2 - 1) * .12; }
  const bed = (freq, q) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; n.connect(f).connect(g).connect(master); n.start(); return [g, f]; };
  [crowdGain] = bed(620, .5); [slipGain, slipTone] = bed(1500, .7); [windGain, windTone] = bed(900, .4); [burnGain] = bed(240, .6);
  // the engine: a saw and a low square, chopped by a slow wave so it putters
  const a = ac.createOscillator(), c = ac.createOscillator(), chop = ac.createOscillator(), depth = ac.createGain(), body = ac.createGain(), low = ac.createBiquadFilter(), g = ac.createGain();
  a.type = 'sawtooth'; c.type = 'square'; chop.type = 'square'; low.type = 'lowpass'; low.Q.value = 2; g.gain.value = 0; body.gain.value = .6; depth.gain.value = .4;
  a.connect(body); c.connect(body); chop.connect(depth).connect(body.gain); body.connect(low).connect(g).connect(master); a.start(); c.start(); chop.start();
  eng = { a, c, chop, low, g, depth };
}
function setMute(m) { muted = m; try { localStorage.setItem('cc-mute', m ? '1' : '0'); } catch {} if (ac) master.gain.setTargetAtTime(m ? 0 : .7, ac.currentTime, .02); }
function setTune(off) { tuneOff = off; try { localStorage.setItem('cc-music', off ? '0' : '1'); } catch {} }
const glide = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
function crowdLevel(v) { if (ac) glide(crowdGain.gain, v, .15); }
// The engine climbs through four gears, the wind rises with it, and boosting roars over the top.
function engine(on, v, slide, verge, burning, air) {
  if (!ac) return; const u = v / CAR.boost, gear = u < .25 ? 0 : u < .45 ? 1 : u < .66 ? 2 : 3, lo = [0, .18, .36, .5][gear], hi = [.28, .5, .74, 1.08][gear], rev = clamp((u - lo) / (hi - lo), 0, 1.2) * .7 + .3 + (air ? .18 : 0), f = 42 + rev * 74 + (burning ? 20 : 0);
  glide(eng.a.frequency, f); glide(eng.c.frequency, f / 2); glide(eng.chop.frequency, f / 4); glide(eng.depth.gain, clamp(.45 - u * .3, .08, .45)); glide(eng.low.frequency, 280 + rev * 520 + (burning ? 800 : 0)); glide(eng.g.gain, on ? .085 : 0, .06);
  glide(windGain.gain, on ? u * u * .34 : 0, .1); glide(windTone.frequency, 500 + u * 900); glide(burnGain.gain, on && burning ? 1.1 : 0, .07);
  glide(slipGain.gain, on ? (verge ? .36 : slide * .22) : 0, .05); glide(slipTone.frequency, verge ? 420 : 1500 + slide * 700, .06);
}
function pan(p) { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(master); return n; }
// a car going by your ear: a falling rush of air on that side
function whoosh(side, tight) { if (!ac || muted) return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(tight ? 2600 : 1900, t); f.frequency.exponentialRampToValueAtTime(300, t + .34); g.gain.setValueAtTime(.05, t); g.gain.linearRampToValueAtTime(tight ? 2.2 : 1.5, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .38); n.connect(f).connect(g).connect(pan(side * .75)); n.start(t, Math.random()); n.stop(t + .4); }
// a horn that drops in pitch as it goes past
function horn(side, big) { if (!ac || muted) return; const t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(big ? .11 : .07, t + .05); g.gain.setValueAtTime(big ? .13 : .08, t + .55); g.gain.exponentialRampToValueAtTime(.001, t + .85); g.connect(pan(side * .6)); for (const r of [1, 1.26]) { const o = ac.createOscillator(); o.type = 'sawtooth'; const f = (big ? 155 : 370) * r; o.frequency.setValueAtTime(f * 1.12, t); o.frequency.setValueAtTime(f * 1.12, t + .4); o.frequency.exponentialRampToValueAtTime(f * .86, t + .62); o.connect(g); o.start(t); o.stop(t + .9); } }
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
  near(side, tight, n) { whoosh(side, tight); const f = 440 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n - 1, 10)] / 12); tone(f, f, .07, .08, 'square', .03); if (tight) tone(f * 1.5, f * 1.5, .12, .08, 'square', .09); },
  full() { run([784, 988, 1319], .05, .08); },
  boost() { tone(140, 45, .26, .6, 'triangle'); hiss(380, .3, 1); hiss(2600, .5, .5); tone(180, 620, .3, .06, 'sawtooth'); },
  empty() { tone(300, 120, .16, .08, 'sawtooth'); },
  up() { tone(523, 784, .08, .09); },
  down() { tone(330, 220, .1, .06); },
  bump(p) { tone(210, 60, .1, .5 * p, 'triangle'); tone(1400, 700, .04, .05 * p); hiss(1300, .09, .8 * p); },
  clip() { tone(900, 300, .07, .1); hiss(2600, .16, 1); tone(160, 60, .12, .5, 'triangle'); },
  crash() { tone(170, 30, .5, .9, 'triangle'); hiss(600, .55, 2); hiss(2800, .22, 1, .02); hiss(1500, .3, .9, .28); tone(1200, 200, .1, .09, 'square', .12); },
  thud() { tone(110, 40, .14, .5, 'triangle'); hiss(600, .14, .8); },
  smash() { run([392, 523, 659, 1047], .06, .13); hiss(700, 1, 1); },
  wall(p) { tone(140, 45, .14, .5 * p, 'triangle'); hiss(2200, .16, .9 * p); },
  land(p) { tone(120, 42, .14, .6 * p, 'triangle'); hiss(900, .1, .7 * p); },
  win() { run([523, 523, 523, 698, 880, 1047], .1, .14); hiss(700, 3, 1.8); },
  done() { run([523, 659, 784], .1, .12); hiss(700, 1.6, 1); },
};

/* ---- menu tune: a little stride piano for a village fair ---- */
const TUNE = '76 0 79 76 0 72 74 76|79 0 0 76 72 0 67 0|81 0 77 81 0 84 81 77|79 0 76 72 0 67 72 76|77 0 74 77 0 71 74 77|76 0 72 76 0 79 76 72|74 0 78 81 0 78 74 78|79 0 0 78 79 0 67 71|76 0 79 76 0 72 74 76|79 0 82 79 0 76 70 72|81 0 77 81 0 84 81 77|80 0 77 80 0 84 80 77|79 0 84 79 0 76 72 76|73 0 76 79 0 76 73 69|74 78 81 74 71 74 77 71|72 0 67 0 72 0 0 0'.split('|').map(b => b.split(' ').map(Number));
const BASS = [[48, 55, 64], [48, 55, 64], [41, 57, 65], [48, 55, 64], [43, 59, 65], [48, 55, 64], [50, 57, 66], [43, 59, 65], [48, 55, 64], [48, 58, 64], [41, 57, 65], [41, 56, 65], [48, 55, 64], [45, 55, 61], [50, 57, 66], [48, 55, 64]];
let tuneAt = 0, tuneN = 0; const hz = m => 440 * 2 ** ((m - 69) / 12);
function music(on) {
  if (!ac || ac.state !== 'running') return; if (!on || tuneOff || muted) { tuneAt = 0; return; }
  if (!tuneAt) { tuneAt = ac.currentTime + .1; tuneN = 0; }
  while (tuneAt < ac.currentTime + .15) {
    const bar = (tuneN >> 3) % 16, k = tuneN % 8, w = Math.max(0, tuneAt - ac.currentTime), n = TUNE[bar][k], [r, a, b] = BASS[bar];
    if (n) tone(hz(n), hz(n), .17, .045, 'square', w);
    if (k % 4 === 0) tone(hz(k ? r + 7 - (r > 47 ? 12 : 0) : r), hz(r) * .99, .2, .16, 'triangle', w);
    if (k % 4 === 2) { tone(hz(a), hz(a), .07, .03, 'square', w); tone(hz(b), hz(b), .07, .03, 'square', w); }
    tuneAt += k % 2 ? .19 : .24; tuneN++; // a gentle swing
  }
}
