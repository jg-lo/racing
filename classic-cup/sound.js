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
  // the engine: three detuned voices an octave or so apart, roughened, then filtered by how open the throttle is
  const g = ac.createGain(), low = ac.createBiquadFilter(), peakF = ac.createBiquadFilter(), drive = ac.createWaveShaper(), mix = ac.createGain(), curve = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 2.6 + .25) - .24; } drive.curve = curve; low.type = 'lowpass'; low.Q.value = 1.2; peakF.type = 'peaking'; peakF.frequency.value = 520; peakF.Q.value = 1.1; peakF.gain.value = 7; g.gain.value = 0; mix.gain.value = .5;
  const voices = [[.5, 'sawtooth', .5], [1, 'sawtooth', .42], [1.503, 'triangle', .5], [3.01, 'sawtooth', .1]].map(([k, type, v]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; q.gain.value = v; o.connect(q).connect(mix); o.start(); return [o, k]; }), chop = ac.createOscillator(), depth = ac.createGain(); chop.type = 'triangle'; depth.gain.value = .2; chop.connect(depth).connect(mix.gain); chop.start(); mix.connect(drive).connect(peakF).connect(low).connect(g).connect(master);
  // echo off the stone when the road is closed in
  const ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; } const con = ac.createConvolver(); con.buffer = ir; hall = ac.createGain(); hall.gain.value = 0; g.connect(hall).connect(con).connect(master);
  eng = { voices, chop, low, g, depth };
}
function setMute(m) { muted = m; try { localStorage.setItem('ccup-mute', m ? '1' : '0'); } catch {} if (ac) master.gain.setTargetAtTime(m ? 0 : .7, ac.currentTime, .02); }
function setTune(off) { tuneOff = off; try { localStorage.setItem('ccup-music', off ? '0' : '1'); } catch {} }
const glide = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);
function crowdLevel(v) { if (ac) glide(crowdGain.gain, v, .15); }
let gasWas = 0, popT = 0;
function engine(on, c, gas, place) {
  if (!ac) return; const u = clamp(Math.abs(c.v) / TOP, 0, 1), cut = c.shift > 0 && c.up, f = 34 + c.rev * 128 + (gas && c.v < 3 ? 40 * gas : 0); for (const [o, k] of eng.voices) glide(o.frequency, f * k, .025); glide(eng.chop.frequency, f / 2, .025); glide(eng.depth.gain, .26 - c.rev * .16); glide(eng.low.frequency, 320 + c.rev * 1500 + (cut ? 0 : gas) * 1900, .04); glide(eng.g.gain, on ? (cut ? .05 : .085 + gas * .085 + c.rev * .03) : 0, cut ? .012 : .05);
  // lift off at high revs and it crackles
  if (on && gasWas > .5 && gas < .2 && c.rev > .55) popT = .5; gasWas = gas; if ((popT -= 1 / 60) > 0 && Math.random() < .16) hiss(rnd(500, 1100), .05, rnd(.15, .4));
  glide(hall.gain, place === 'gallery' ? .5 : place === 'town' ? .16 : 0, .12); glide(windGain.gain, on ? u * u * .2 : 0, .1); glide(windTone.frequency, 500 + u * 800); const slide = c.slide > .12 ? c.slide : 0; glide(slipGain.gain, on ? (c.grass ? .3 * Math.min(1, u * 3) : slide * .4 + (c.stop > .8 && c.v > 12 ? .07 : 0)) : 0, .05); glide(slipTone.frequency, c.grass ? 300 : 1250 + slide * 500, .06); glide(burnGain.gain, on ? (c.kerb ? .55 : place === 'town' ? .24 : .05) * Math.min(1, u * 2.5) : 0, .03);
}
// the nearest rival's engine, heard from its own side
let other, hall; function rival(on, c, dist, side) { if (!ac) return; if (!other) { const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 1100; g.gain.value = 0; o.connect(l).connect(g).connect(p).connect(master); o.start(); other = { o, g, p }; } glide(other.g.gain, on ? .085 * clamp(1 - dist / 30, 0, 1) ** 1.5 : 0, .06); glide(other.o.frequency, 36 + c.rev * 122, .03); glide(other.p.pan, clamp(side / 6, -.8, .8), .08); }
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
const chime = (notes, gap, vol = .1, when = 0) => notes.forEach((f, i) => { tone(f, f * .999, gap * 4, vol, 'sine', when + i * gap); tone(f * 2, f * 2, gap * 2, vol * .3, 'triangle', when + i * gap); });
const SFX = {
  ui() { tone(620, 600, .05, .09, 'triangle'); },
  light() { tone(440, 440, .2, .16, 'triangle'); },
  go() { tone(880, 880, .55, .2, 'triangle'); hiss(700, 1.2, .7); },
  hit(p) { tone(190, 60, .12, .6 * p, 'triangle'); hiss(1300, .12, 1.1 * p); hiss(2800, .05, .5 * p); },
  wall(p) { tone(130, 42, .2, .8 * p, 'triangle'); hiss(600, .22, 1.4 * p); hiss(2400, .14, .7 * p, .02); },
  up() { chime([523, 784], .07, .07); }, down() { chime([392, 330], .08, .05); },
  lap() { chime([784, 988], .1); }, best() { chime([784, 988, 1175, 1568], .09); }, last() { chime([659, 659, 988], .12, .12); hiss(700, 1.2, .5); },
  win() { chime([523, 659, 784, 988, 1175, 1568], .11, .12); hiss(700, 3, 1.2); }, done() { chime([523, 659, 784], .12, .1); hiss(700, 1.6, .7); },
};

/* ---- menu music: electric piano, upright bass and brushes, for a drive home at dusk ---- */
const CHORDS = [[45, 60, 64, 67, 71], [50, 60, 65, 69, 76], [43, 59, 65, 69, 76], [48, 59, 64, 67, 74], [41, 57, 64, 67, 72], [47, 57, 62, 65, 69], [40, 56, 62, 65, 71], [45, 60, 64, 67, 71]], AIRS = '76 0 0 74 0 71 0 0|0 0 72 0 76 0 77 0|76 0 74 0 0 71 0 69|0 0 71 0 0 0 0 0|72 0 0 76 0 79 0 0|77 0 76 0 74 0 72 0|71 0 0 74 0 68 0 0|69 0 0 0 0 0 0 0'.split('|').map(b => b.split(' ').map(Number));
let tuneAt = 0, tuneN = 0, tape; const hz = m => 440 * 2 ** ((m - 69) / 12);
function key(m, w, dur, vol) { const t = ac.currentTime + w, o = ac.createOscillator(), b = ac.createOscillator(), bg = ac.createGain(), g = ac.createGain(); o.frequency.value = hz(m); b.frequency.value = hz(m) * 2; bg.gain.setValueAtTime(hz(m) * 1.1, t); bg.gain.exponentialRampToValueAtTime(1, t + dur * .6); b.connect(bg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); if (!tape) { tape = ac.createGain(); const d = ac.createDelay(1), f = ac.createGain(), l = ac.createBiquadFilter(); d.delayTime.value = .435; f.gain.value = .32; l.type = 'lowpass'; l.frequency.value = 1700; tape.connect(master); tape.connect(d).connect(l).connect(f).connect(d); f.connect(master); } g.connect(tape); for (const q of [o, b]) { q.start(t); q.stop(t + dur); } }
function music(on) {
  if (!ac || ac.state !== 'running') return; if (!on || tuneOff || muted) { tuneAt = 0; return; }
  if (!tuneAt) { tuneAt = ac.currentTime + .1; tuneN = 0; }
  while (tuneAt < ac.currentTime + .2) {
    const bar = (tuneN >> 3) % 8, k = tuneN % 8, turn = tuneN >> 6, w = Math.max(0, tuneAt - ac.currentTime), c = CHORDS[bar], n = AIRS[bar][k];
    if (k === 0 || k === 3) c.slice(1).forEach((m, i) => key(m, w + i * .012, k ? 1 : 1.5, k ? .022 : .034)); if (k === 0 || k === 4 || k === 7) tone(hz(k === 4 ? c[0] + 7 : c[0]), hz(k === 4 ? c[0] + 7 : c[0]) * .995, .42, k === 7 ? .12 : .2, 'triangle', w);
    if (turn % 3 && n) key(n + (turn % 3 === 2 ? 0 : 0), w, 1.4, .05); if (turn > 0) { hiss(k % 2 ? 5200 : 6500, .05, k % 2 ? .16 : .1, w); if (k === 2 || k === 6) hiss(1900, .11, .2, w); if (k === 0 || k === 5) tone(92, 44, .13, .22, 'sine', w); }
    tuneAt += k % 2 ? .25 : .33; tuneN++;
  }
}
