// Every sound is synthesised. Nothing plays until the first click or key.
let ac, master, crowdGain, slipGain, slipTone, windGain, windTone, burnGain, eng, noiseBuf, muted = false, tuneOff = false;
try { muted = localStorage.getItem('ccup-mute') === '1'; tuneOff = localStorage.getItem('ccup-music') === '0'; } catch {}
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
function setMute(m) { muted = m; try { localStorage.setItem('ccup-mute', m ? '1' : '0'); } catch {} if (ac) master.gain.setTargetAtTime(m ? 0 : .7, ac.currentTime, .02); }
function setTune(off) { tuneOff = off; try { localStorage.setItem('ccup-music', off ? '0' : '1'); } catch {} }
const glide = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
function crowdLevel(v) { if (ac) glide(crowdGain.gain, v, .15); }
// Five gears: the note climbs, drops and climbs again. Lifting off the gas takes the edge away.
const GEARS = [0, .2, .36, .53, .72, 1.02]; let gearWas = 1;
function gearOf(v) { const u = clamp(v / TOP, 0, 1.01); let g = gearWas; while (g < 5 && u > GEARS[g]) g++; while (g > 1 && u < GEARS[g - 1] - .035) g--; gearWas = g; return [g, clamp((u - GEARS[g - 1] * .55) / (GEARS[g] - GEARS[g - 1] * .55), .12, 1.05)]; }
function engine(on, v, gas, slide, grass) {
  const [g, rev] = gearOf(v); if (!ac) return g; const f = 38 + rev * 92; glide(eng.a.frequency, f, .03); glide(eng.c.frequency, f * .5, .03); glide(eng.chop.frequency, f * .25, .03); glide(eng.depth.gain, .42 - rev * .25); glide(eng.low.frequency, 320 + rev * 900 + gas * 900); glide(eng.g.gain, on ? .05 + gas * .05 : 0, .06);
  const u = v / TOP; glide(windGain.gain, on ? u * u * .22 : 0, .1); glide(windTone.frequency, 500 + u * 800); glide(slipGain.gain, on ? (grass ? .3 * Math.min(1, u * 3) : slide * .42) : 0, .05); glide(slipTone.frequency, grass ? 300 : 1250 + slide * 500, .06); return g;
}
// the nearest rival's engine, heard from its own side
let other; function rival(on, v, dist, side) { if (!ac) return; if (!other) { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 900; g.gain.value = 0; o.connect(l).connect(g).connect(p).connect(master); o.start(); other = { o, g, p }; } glide(other.g.gain, on ? .075 * clamp(1 - dist / 28, 0, 1) ** 1.5 : 0, .06); glide(other.o.frequency, 44 + (v / TOP * 3.1 % 1) * 30 + v, .04); glide(other.p.pan, clamp(side / 6, -.8, .8), .08); }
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
  light() { tone(392, 392, .22, .16); },
  go() { tone(784, 784, .6, .18); tone(1176, 1176, .6, .06); hiss(700, 1.2, .9); },
  hit(p) { tone(190, 60, .12, .6 * p, 'triangle'); hiss(1300, .12, 1.1 * p); hiss(2800, .05, .5 * p); },
  wall(p) { tone(130, 42, .2, .8 * p, 'triangle'); hiss(600, .22, 1.4 * p); hiss(2400, .14, .7 * p, .02); },
  up() { tone(523, 784, .08, .08); },
  down() { tone(330, 220, .1, .06); },
  lap() { run([784, 988], .09, .1); },
  best() { run([784, 988, 1319, 1568], .08, .11); },
  last() { run([659, 659, 988], .1, .13); hiss(700, 1.2, .8); },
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
