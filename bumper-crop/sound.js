// Every sound is synthesised. Nothing plays until the first click or key.
let ac, master, crowdGain, slipGain, slipTone, eng, noiseBuf, muted = false, tuneOff = false;
try { muted = localStorage.getItem('bc-mute') === '1'; tuneOff = localStorage.getItem('bc-music') === '0'; } catch {}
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
  eng = { a, c, chop, low, g, depth };
}
function setMute(m) { muted = m; try { localStorage.setItem('bc-mute', m ? '1' : '0'); } catch {} if (ac) master.gain.setTargetAtTime(m ? 0 : .7, ac.currentTime, .02); }
function setTune(off) { tuneOff = off; try { localStorage.setItem('bc-music', off ? '0' : '1'); } catch {} }
const glide = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
function crowdLevel(v) { if (ac) glide(crowdGain.gain, v, .15); }
// The engine climbs through three gears. The hiss is your tyres letting go.
function engine(on, speed, slide, verge, burning) {
  if (!ac) return; const u = speed / 240, gear = u < .36 ? 0 : u < .66 ? 1 : 2, lo = [0, .24, .46][gear], hi = [.4, .72, 1.05][gear], rev = clamp((u - lo) / (hi - lo), 0, 1.35) * .75 + .25, f = 36 + rev * 60 + (burning ? 22 : 0) + (slide ? 8 : 0);
  glide(eng.a.frequency, f); glide(eng.c.frequency, f / 2); glide(eng.chop.frequency, f / 4); glide(eng.depth.gain, clamp(.5 - u * .3, .1, .5)); glide(eng.low.frequency, 260 + rev * 460 + (burning ? 700 : 0)); glide(eng.g.gain, on ? .1 : 0, .06);
  glide(slipGain.gain, on ? (verge ? .32 : slide * .5) : 0, .05); glide(slipTone.frequency, verge ? 480 : 1100 + slide * 900, .06);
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
  tank(n) { const f = [660, 784, 988][n - 1] || 988; tone(f, f, .07, .1); tone(f * 1.5, f * 1.5, .1, .08, 'square', .06); },
  boost() { tone(150, 40, .22, .6, 'triangle'); hiss(420, .2, .8); hiss(2600, .5, .45); tone(240, 760, .26, .06, 'sawtooth'); },
  up() { tone(523, 784, .07, .07); },
  down() { tone(330, 220, .1, .06); },
  bump(p) { tone(210, 60, .1, .5 * p, 'triangle'); tone(1400, 700, .04, .05 * p); hiss(1300, .09, .8 * p); },
  crash(p) { tone(150, 36, .22, .7 * p, 'triangle'); hiss(700, .25, 1.1 * p); hiss(3000, .12, .5 * p, .02); },
  out() { run([392, 330, 262], .08, .1); hiss(700, .8, .7); },
  lost() { run([392, 370, 349, 262], .15, .13); hiss(500, 1.2, .8); },
  safe() { tone(784, 784, .07, .1); tone(1047, 1047, .14, .1, 'square', .07); },
  wall(p) { tone(140, 45, .14, .5 * p, 'triangle'); hiss(500, .16, .9 * p); hiss(2600, .05, .4 * p, .02); },
  duel() { run([659, 659, 988], .1, .12); hiss(700, 1.4, .8); },
  win() { run([523, 523, 523, 698, 880, 1047], .1, .14); hiss(700, 3, 1.8); },
  bark() { for (const t of [0, .16]) { tone(520, 260, .08, .1, 'sawtooth', t); hiss(1100, .06, .2, t); } },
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
    if (n) tone(hz(n), hz(n), .17, .045, 'square', w);
    if (k % 4 === 0) tone(hz(k ? r + 7 - (r > 47 ? 12 : 0) : r), hz(r) * .99, .2, .16, 'triangle', w);
    if (k % 4 === 2) { tone(hz(a), hz(a), .07, .03, 'square', w); tone(hz(b), hz(b), .07, .03, 'square', w); }
    tuneAt += k % 2 ? .19 : .24; tuneN++; // a gentle swing
  }
}
