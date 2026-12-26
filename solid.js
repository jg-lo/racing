// The two eras with depth, drawn with WebGL. The camera leans back, and never turns.
// 16-bit: a painted floor, standing sprites and a pre-rendered car. 32-bit: polygons, few and proud.
const gc = document.getElementById('gl'), Solid = { gl: null, tilt: .84, ready: {} };
const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 o; layout(location=2) in vec2 uv; layout(location=3) in vec4 c;
uniform mat4 m; uniform vec2 snap; out vec2 t; out vec4 k;
void main(){ vec4 b=m*vec4(p,1.); gl_Position=m*vec4(p+o,1.); if(o!=vec3(0.)) gl_Position.z=b.z/b.w*gl_Position.w; if(snap.x>0.) gl_Position.xy=(floor(gl_Position.xy/gl_Position.w*snap+.5)/snap)*gl_Position.w; t=uv; k=c; }`;
const FRAG = `#version 300 es
precision highp float; in vec2 t; in vec4 k; uniform sampler2D s; uniform int mode; out vec4 f;
void main(){
  if(mode==2){ // the car, with a one pixel outline
    ivec2 z=textureSize(s,0), i=ivec2(floor(t*vec2(z))); vec4 a=texelFetch(s,i,0);
    if(a.a<.5){ float n=max(max(texelFetch(s,i+ivec2(1,0),0).a,texelFetch(s,i-ivec2(1,0),0).a),max(texelFetch(s,i+ivec2(0,1),0).a,texelFetch(s,i-ivec2(0,1),0).a)); if(n<.5) discard; a=vec4(.133,.078,.169,1.); }
    f=a; return; }
  if(mode==3){ // the last step of 1997: fewer colours, scattered to hide it
    const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    vec2 z=vec2(textureSize(s,0)); ivec2 i=ivec2(floor(t*z)); vec3 a=texelFetch(s,i,0).rgb; ivec2 q=i%4; f=vec4(floor(a*31.+d[q.y*4+q.x]/16.)/31.,1.); return; }
  if(k.a>1.5){ f=vec4(k.rgb,1.); return; }
  vec2 dx=dFdx(t), dy=dFdy(t), u=t;
  if(mode==1){ vec2 z=vec2(textureSize(s,0)), p=t*z, w=max(fwidth(p),1e-4), r=fract(p); u=(floor(p)+clamp(r/w,0.,.5)+clamp((r-1.)/w+.5,0.,.5))/z; }
  vec4 a=textureGrad(s,u,dx,dy); if(a.a<.45) discard; f=vec4(a.rgb/a.a*k.rgb,1.);
}`;

/* ---- building blocks. Every shape is a list of triangles, twelve numbers to a corner ---- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), SUN = [-.5, .12, .86]; // x east, y south, z up
class Mesh {
  constructor() { this.d = []; }
  v(p, o, uv, c, a = 1) { this.d.push(p[0], p[1], p[2], o[0], o[1], o[2], uv[0], uv[1], c[0], c[1], c[2], a); }
  tri(a, b, c, col, lit = true, tone) { // flat shaded; a normal always faces up or towards the camera
    let f = 1; if (lit) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const m = hyp(...n) || 1; n = n.map(v => v / m); if (n[2] < -.01 || (Math.abs(n[2]) <= .01 && n[1] < 0)) n = n.map(v => -v); f = .68 + .42 * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]); if (tone) f = tone(f); }
    const k = col.map(v => Math.min(1, v * f)); for (const p of [a, b, c]) this.v(p, [0, 0, 0], [0, 0], k, 2);
  }
  quad(a, b, c, d, col, lit, tone) { this.tri(a, b, c, col, lit, tone); this.tri(a, c, d, col, lit, tone); }
  box(x, y, z, w, d, h, col, top, a = 0) { // centred on x and y, standing on z
    const C = Math.cos(a) / 2, N = Math.sin(a) / 2, q = (s, t) => [x + s * w * C - t * d * N, y + s * w * N + t * d * C], c = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)];
    for (let i = 0; i < 4; i++) { const [p, r] = [c[i], c[(i + 1) % 4]]; this.quad([...p, z], [...r, z], [...r, z + h], [...p, z + h], col); } this.quad(...c.map(p => [...p, z + h]), top || col);
  }
  cone(x, y, z, r, h, n, col, r2 = 0, col2, turn = 0) { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map(k => k / n * TAU + turn), k = col2 && i % 2 ? col2 : col, p = (q, R, Z) => [x + Math.cos(q) * R, y + Math.sin(q) * R, z + Z]; if (r2) this.quad(p(a, r, 0), p(b, r, 0), p(b, r2, h), p(a, r2, h), k); else this.tri(p(a, r, 0), p(b, r, 0), [x, y, z + h], k); } }
  ball(x, y, z, r, col, n = 6, m = 4, sq = 1) { const p = (i, j) => { const a = (i + j % 2 * .5) / n * TAU, b = j / m * Math.PI; return [x + Math.cos(a) * Math.sin(b) * r, y + Math.sin(a) * Math.sin(b) * r, z + Math.cos(b) * r * sq]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { this.tri(p(i, j), p(i + 1, j), p(i, j + 1), col); this.tri(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col); } }
  card(x, y, z, cell, up, flip, push = 0, hop = 0, tint = [1, 1, 1]) { // a picture that always faces the camera
    const { u, v, w, h, ax, ay } = cell, L = flip ? ax - w : -ax, T = ay + hop, B = ay - h + hop, us = flip ? [u + w, u] : [u, u + w], o = (a, b) => [a, up[1] * b, up[2] * b], base = [x, y + push * .5, z + push * .5], A = Solid.size;
    const c = [[o(L, T), [us[0] / A, v / A]], [o(L + w, T), [us[1] / A, v / A]], [o(L + w, B), [us[1] / A, (v + h) / A]], [o(L, B), [us[0] / A, (v + h) / A]]]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(base, c[i][0], c[i][1], tint);
  }
  sheet(a, b, c, d, u0, v0, u1, v1, col = [1, 1, 1]) { const q = [[a, [u0, v0]], [b, [u1, v0]], [c, [u1, v1]], [d, [u0, v1]]]; for (const i of [0, 1, 2, 0, 2, 3]) this.v(q[i][0], [0, 0, 0], q[i][1], col); }
}

/* ---- the car, once, as a small model ---- */
const BODY = [[-17, 1.6, 4.5, 6.5], [-13, 4.2, 3, 8.5], [-7, 5.8, 2.4, 9], [2, 5.8, 2.4, 8.6], [9, 4.8, 2.6, 7.8], [14, 3.4, 3.2, 6.8]].map(([u, w, lo, hi]) => { const m = (lo + hi) / 2; return [[u, -w * .62, hi], [u, w * .62, hi], [u, w, m + .5], [u, w * .7, lo], [u, -w * .7, lo], [u, -w, m + .5]]; });
function carModel(M, x, y, z, a, steer, roll, spin, tone, time, speed) {
  const C = Math.cos(a), N = Math.sin(a), at = ([u, v, h]) => { const q = h + v * roll; return [x + u * C - v * N, y + u * N + v * C, z + q]; };
  const Q = (p, col, lit = true) => { const q = p.map(at); for (let i = 1; i < q.length - 1; i++) M.tri(q[0], q[i], q[i + 1], rgb(col), lit, tone); };
  for (const [ax, t] of [[9.5, steer * .4], [-9.5, 0]]) {
    Q([[ax - .9, -8, 4.4], [ax + .9, -8, 4.4], [ax + .9, 8, 4.4], [ax - .9, 8, 4.4]], '#a49db0');
    for (const s of [-1, 1]) { const c = Math.cos(t), n = Math.sin(t), P = (q, v) => { const u = Math.cos(q) * 4.5, h = Math.sin(q) * 4.5 + 4.5; return [ax + u * c - v * n, s * 8.6 + u * n + v * c, h]; }; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + spin, r = q + TAU / 8; Q([P(q, -2.3), P(r, -2.3), P(r, 2.3), P(q, 2.3)], i % 2 ? '#4a4358' : '#5d5470'); } for (const v of [-2.3, 2.3]) { Q([0, 1, 2, 3, 4, 5, 6, 7].map(i => P(i / 8 * TAU + spin, v)), '#3a3446'); Q([0, 1, 2, 3].map(i => { const p = P(i / 4 * TAU + spin, v * 1.04); const m = P(0, v * 1.04), o = P(Math.PI, v * 1.04), k = [(m[0] + o[0]) / 2, (m[1] + o[1]) / 2, (m[2] + o[2]) / 2]; return p.map((e, j) => k[j] + (e - k[j]) * .45); }), '#ffd02e'); } }
  }
  for (let i = 0; i < BODY.length - 1; i++) for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; Q([BODY[i][j], BODY[i + 1][j], BODY[i + 1][k], BODY[i][k]], '#ff4d4d'); }
  Q(BODY[5], '#ffd02e'); Q(BODY[0], '#ff4d4d');
  Q([[3, -1.5, 8.75], [13.6, -1.2, 7.1], [13.6, 1.2, 7.1], [3, 1.5, 8.75]], '#fff8ea'); Q([[-14, -1.2, 8.4], [-8.4, -1.5, 9.2], [-8.4, 1.5, 9.2], [-14, 1.2, 8.4]], '#fff8ea');
  Q([[-8, -3.4, 9.15], [2, -3.4, 8.85], [2, 3.4, 8.85], [-8, 3.4, 9.15]], '#5a1626');
  const top = [], n = 8, R = 4.1, hx = -3.4, hz = 11.8, P = (i, j) => { const q = i / n * TAU, b = j / 4 * Math.PI; return [hx + Math.cos(q) * Math.sin(b) * R, Math.sin(q) * Math.sin(b) * R, hz + Math.cos(b) * R]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) Q([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], j === 1 && (i === 0 || i === 7) ? '#33303d' : '#fff8ea');
  const f = Math.min(1, speed / 130); for (let i = 0; i < 4; i++) { const w = q => still ? 0 : Math.sin(time * 19 - q * 1.2) * f * q * .8, u = q => -7 - q * (1.6 + 1.6 * f); Q([[u(i), w(i) - 1.3, 11.4 - i * .4], [u(i + 1), w(i + 1) - 1.3, 11 - i * .4], [u(i + 1), w(i + 1) + 1.3, 11 - i * .4], [u(i), w(i) + 1.3, 11.4 - i * .4]], i === 3 ? '#fff8ea' : '#36c9d6'); }
}

/* ---- pictures for standing things, packed on one sheet ---- */
function sheetOf() {
  const c = mk(1024, 1024), x = c.getContext('2d'), cells = {}; let px = 2, py = 2, row = 0; Solid.size = 1024;
  const put = (name, w, h, ax, ay, fn) => { if (px + w > 1022) { px = 2; py += row + 3; row = 0; } x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.translate(px, py); fn(x); x.restore(); cells[name] = { u: px, v: py, w, h, ax, ay }; px += w + 3; row = Math.max(row, h); };
  FOLK.forEach((im, i) => put('f' + i, 12, 18, 6, 16, x => x.drawImage(im, 0, 0))); DOG.forEach((im, i) => put('d' + i, 20, 16, 10, 12, x => x.drawImage(im, 0, 0)));
  TREES.forEach((im, i) => put('tree' + i, 50, 58, 25, 50, x => x.drawImage(im, 0, 0))); BUSH.forEach((im, i) => put('bush' + i, 50, 50, 26, 38, x => x.drawImage(im, 0, 0))); put('bale', 24, 20, 12, 13, x => x.drawImage(BALE, 0, 0));
  const flat = () => {}, sh = shadowOn; shadowOn = false; for (const [k, w, h, ax, ay] of [['sheep', 26, 24, 11, 13], ['barn', 104, 78, 52, 44], ['tractor', 52, 40, 26, 24], ['mill', 54, 76, 27, 54]]) put(k, w, h, ax, k === 'barn' ? 72 : k === 'mill' ? 72 : k === 'tractor' ? 32 : 17, x => PROP[k](x, { x: ax, y: ay })); for (const q of ['#ff4d4d', '#2f6fe0']) put('tent' + q, 64, 56, 32, 48, x => PROP.tent(x, { x: 32, y: 34, c: q })); shadowOn = sh;
  put('dot', 9, 9, 4.5, 4.5, x => { x.fillStyle = '#fff'; disc(x, 4, 4, 4, 4); });
  let w = 0; const W = STAND.x1 - STAND.x0; put('signs', W, 13, 0, 13, x => SIGNS.forEach(([t, bg, fg], i) => { const e = Math.round(W * (i + 1) / SIGNS.length), m = e - w; x.fillStyle = INK; x.fillRect(w, 0, m, 13); x.fillStyle = bg; x.fillRect(w + 1, 1, m - 1, 11); x.fillStyle = shade(bg, .8); x.fillRect(w + 1, 10, m - 1, 2); tiny(x, t, w + (m - t.length * 4 >> 1), 3, fg); w = e; }));
  put('flags', W, 14, 0, 14, x => { for (let a = 0; a < W; a++) { const v = Math.round(1 + Math.sin(a % (W / 7) / (W / 7) * Math.PI) * 5); x.fillStyle = INK; x.fillRect(a, v, 1, 1); if (a % 9 === 4) { x.fillRect(a - 3, v + 1, 7, 2); x.fillRect(a - 2, v + 3, 5, 3); x.fillRect(a - 1, v + 6, 3, 1); x.fillStyle = ['#ff4d4d', '#ffd02e', '#fff8ea', '#36c9d6'][(a / 9 | 0) % 4]; x.fillRect(a - 2, v + 1, 5, 2); x.fillRect(a - 1, v + 3, 3, 2); x.fillRect(a, v + 5, 1, 1); } } });
  return [c, cells];
}
// 1997's floor: duller, noisier, with the shadows baked in
function ground97() {
  const w = 1000, h = 650, c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, rnd = seeded(8), N = Float32Array.from({ length: 128 * 128 }, () => rnd()), n = (a, b) => { const i = a | 0, j = b | 0, u = a - i, v = b - j, g = (p, q) => N[(q & 127) * 128 + (p & 127)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1)), [mud, groove, dry, lawn, meadow, straw] = [[186, 134, 88], [148, 100, 68], [212, 166, 116], [126, 164, 82], [92, 138, 66], [150, 160, 84]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const e = away(i * 2, j * 2) + (n(i * .4, j * .4) - .5) * 9, a = n(i * .07, j * .07), b = n(i * .35, j * .35), g = N[(j & 127) * 128 + (i & 127)];
    let q = e < 41 ? mix(mix(mud, dry, a * 1.3 - .3), groove, Math.max(0, 1 - Math.abs(e - 13) / 7) * .75 + (e > 33 ? (e - 33) / 14 : 0)) : e < 72 ? mix(lawn, straw, a * 1.2 - .4 + (47 - e) / 10) : mix(meadow, lawn, a * 1.1 - .2);
    if (e > 72 && e < 84) q = mix(q, [50, 70, 60], (84 - e) / 20); const f = .9 + b * .13 + g * .07, k = (j * w + i) * 4; d[k] = q[0] * f; d[k + 1] = q[1] * f; d[k + 2] = q[2] * f; d[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); x.scale(.5, .5);
  const S2 = (a, b, r, s) => { x.fillStyle = '#1d2a3c55'; x.beginPath(); x.ellipse(a, b, r, s, .5, 0, TAU); x.fill(); };
  for (const p of PROPS) { if (p.k === 'tree') S2(p.x + 14, p.y + 9, 22, 12); if (p.k === 'bush') S2(p.x + 6, p.y + 3, 15, 8); if (p.k === 'bale') S2(p.x + 5, p.y + 4, 15, 9); if (p.k === 'mill') S2(p.x + 26, p.y + 16, 40, 13); if (p.k === 'tent') S2(p.x + 12, p.y + 14, 32, 18); if (p.k === 'barn') S2(p.x + 22, p.y + 22, 62, 28); if (p.k === 'sheep') S2(p.x + 3, p.y + 2, 9, 5); if (p.k === 'tractor') S2(p.x + 6, p.y + 6, 20, 10); if (p.k === 'field') { x.fillStyle = '#6d4c36'; x.fillRect(p.x, p.y, p.w, p.h); for (let j = 3; j < p.h; j += 10) { x.fillStyle = '#543a2c'; x.fillRect(p.x, p.y + j + 4, p.w, 3); for (let i = 4; i < p.w; i += 9) { x.fillStyle = i % 2 ? '#6f9a48' : '#87b055'; x.fillRect(p.x + i, p.y + j - 1, 5, 5); } } } if (p.k === 'pond') { x.fillStyle = '#7a6a4c'; x.beginPath(); x.ellipse(p.x, p.y, 51, 31, 0, 0, TAU); x.fill(); x.fillStyle = '#3f7f9c'; x.beginPath(); x.ellipse(p.x, p.y, 46, 26, 0, 0, TAU); x.fill(); x.fillStyle = '#6fb0c4'; x.beginPath(); x.ellipse(p.x - 8, p.y - 6, 26, 9, 0, 0, TAU); x.fill(); } }
  const p = PATH[START]; for (let j = 0; j < 14; j++) for (let i = 0; i < 2; i++) { x.fillStyle = (i + j) % 2 ? '#2b2530' : '#efe6d6'; x.fillRect(p.x + 14 + i * 6, p.y - 42 + j * 6, 6, 6); }
  return c;
}

/* ---- things that stand still ---- */
function world(cells, poly) {
  const M = new Mesh(), hot = i => { let b = 0; for (const o of [-6, 0, 6]) b = b || Math.abs(PATH[(i + o + PATH.length) % PATH.length].bend) > 1 / 260; return b; }, tint = (r, a, b) => rgb(r ? a : b), N = PATH.length;
  // the fence follows both sides of the road
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
    const p = PATH[i], q = PATH[(i + 1) % N], a = beside(p, 73, s), b = beside(q, 73, s), c = beside(p, 77, s), d = beside(q, 77, s); if (away(...a) < 72 || away(...b) < 72 || away(...a) > 76) continue;
    const red = hot(i) && (i / 4 | 0) % 2, col = tint(red, '#ff4d4d', !hot(i) && i % 9 === 0 ? '#b9a8c4' : '#fff8ea'), h = 7, side = tint(red, '#c8303c', '#d8cce0'), z = (v, t) => [...v, t];
    const near = a[1] > c[1] ? [a, b] : [c, d], cx0 = [a, b, d, c];
    if (poly) { M.quad(...cx0.map(v => z(v, h)), col); M.quad(z(a, 0), z(b, 0), z(b, h), z(a, h), side); M.quad(z(c, 0), z(d, 0), z(d, h), z(c, h), side); }
    else { M.quad(...cx0.map(v => z(v, h)), col, false); for (const [u, v] of [[a, b], [c, d]]) { const o = u === near[0]; M.quad(z(u, 0), z(v, 0), z(v, 1.4), z(u, 1.4), rgb(INK), false); M.quad(z(u, 1.4), z(v, 1.4), z(v, h), z(u, h), o ? side : side.map(k => k * .8), false); } const e = beside(p, 72, s), f = beside(q, 72, s), g = beside(p, 78, s), k = beside(q, 78, s); M.quad(z(e, h), z(f, h), z(b, h), z(a, h), rgb(INK), false); M.quad(z(g, h), z(k, h), z(d, h), z(c, h), rgb(INK), false); }
  }
  const up = [0, -Math.cos(Solid.tilt), Math.sin(Solid.tilt)], s = STAND, W = s.x1 - s.x0, mx = (s.x0 + s.x1) / 2, A = Solid.size, uv = (k, f) => { const c = cells[k]; return [c.u / A, c.v / A, (c.u + c.w) / A, (c.v + c.h) / A]; };
  // stands: three steps, rising away from the track
  for (const [y0, dir] of [[994, -1], [1186, 1]]) for (let r = 0; r < s.rows; r++) M.box(mx, y0 + dir * r * 12, 0, W, 12, 4 + r * 7, rgb(poly ? '#8a6242' : '#7a5236'), rgb(poly ? '#b98a58' : '#b5854f'));
  if (!poly) for (const [y0, dir] of [[994, -1], [1186, 1]]) for (let r = 0; r < s.rows; r++) { const y = y0 + dir * r * 12 + 6, z = 4 + r * 7; M.quad([s.x0, y, z + .1], [s.x1, y, z + .1], [s.x1, y - 1, z + .1], [s.x0, y - 1, z + .1], rgb('#5a3828'), false); }
  M.sheet([s.x0, 1003, 13], [s.x1, 1003, 13], [s.x1, 1003, 0], [s.x0, 1003, 0], ...uv('signs')); M.box(mx, 1001, 0, W, 3, 12.6, rgb('#432650'));
  M.sheet([s.x0, 963, 52], [s.x1, 963, 52], [s.x1, 963, 38], [s.x0, 963, 38], ...uv('flags')); for (let i = 0; i <= 7; i++) M.box(s.x0 + W * i / 7, 963, 0, 2, 2, 53, rgb(INK));
  for (const p of PROPS) {
    const { x, y } = p; if (p.k === 'pond') { for (const [a, b] of [[-6, 0], [14, 12]]) { if (poly) { M.ball(x + a, y + b, 2, 4, rgb('#fff8ea'), 5, 3, .7); M.ball(x + a + 4, y + b, 6, 2.2, rgb('#fff8ea'), 5, 3); M.box(x + a + 7, y + b, 5.4, 2.4, 1.6, 1, rgb('#ff8a3c')); } } continue; }
    if (!poly) { const k = p.k === 'tree' ? 'tree' + p.v : p.k === 'bush' ? 'bush' + (p.v > 2 ? 1 : 0) : p.k === 'tent' ? 'tent' + p.c : p.k; if (p.k === 'bale') { M.box(x, y, 0, 22, 13, 10, rgb('#e2a94a'), rgb('#ffdc84')); for (const a of [-5, 5]) { M.box(x + a, y, 0, 2, 13.4, 10.2, rgb('#c8483c'), rgb('#e8604c')); } } else if (cells[k]) M.card(x, y + (p.k === 'barn' ? 26 : p.k === 'mill' ? 16 : p.k === 'tent' ? 13 : p.k === 'tractor' ? 7 : 0), 0, cells[k], up); continue; }
    if (p.k === 'tree') { const g = p.v > 2 ? ['#c8722e', '#e09440'] : ['#3f7f42', '#5a9c4a'], q = p.n % 3; M.cone(x, y, 0, 3.4, 15, 5, rgb('#6b4a34'), 2.2); if (q === 2) { M.cone(x, y, 10, 15, 20, 7, rgb(g[0])); M.cone(x, y, 21, 11, 19, 7, rgb(g[1])); } else { M.ball(x, y, 25, 14, rgb(g[0]), 7, 4, .95); M.ball(x - 5, y + 4, 34, 9, rgb(g[1]), 6, 4); } }
    if (p.k === 'bush') { const g = p.v > 2 ? '#d08038' : '#4d8c46'; M.ball(x - 5, y, 4, 8, rgb(g), 6, 4, .8); M.ball(x + 6, y + 1, 3, 7, rgb(g), 6, 4, .8); }
    if (p.k === 'bale') { M.box(x, y, 0, 21, 13, 11, rgb('#d8a850'), rgb('#f0ca78'), (p.n * 37 % 7 - 3) * .05); }
    if (p.k === 'sheep') { M.ball(x, y, 7, 6.5, rgb('#f4eee2'), 6, 4, .8); M.ball(x + 8, y, 9, 3, rgb('#4a3a48'), 5, 4); for (const a of [-3, 4]) M.box(x + a, y, 0, 1.6, 4, 4, rgb('#3a2e3a')); }
    if (p.k === 'tent') { M.cone(x, y, 0, 25, 13, 8, rgb('#f4eee2'), 25, rgb(p.c)); M.cone(x, y, 13, 29, 22, 8, rgb(p.c), 0, rgb('#f4eee2')); M.box(x, y, 34, 1, 1, 8, rgb('#4a3a30')); M.quad([x, y, 42], [x + 9, y, 40], [x + 9, y, 38], [x, y, 37], rgb('#ffd02e'), false); }
    if (p.k === 'barn') { M.box(x, y + 6, 0, 84, 44, 24, rgb('#c8483c')); const f = y + 28.2; M.quad([x - 12, f, 0], [x + 12, f, 0], [x + 12, f, 19], [x - 12, f, 19], rgb('#f4eee2'), false); M.quad([x - 10, f + .2, 0], [x + 10, f + .2, 0], [x + 10, f + .2, 17], [x - 10, f + .2, 17], rgb('#7a2830'), false); for (const a of [-28, 28]) { M.quad([x + a - 6, f, 8], [x + a + 6, f, 8], [x + a + 6, f, 17], [x + a - 6, f, 17], rgb('#f4eee2'), false); M.quad([x + a - 4, f + .2, 10], [x + a + 4, f + .2, 10], [x + a + 4, f + .2, 15], [x + a - 4, f + .2, 15], rgb('#6fb0c4'), false); } const e = 46, t = [[x - e, y + 6, 46], [x + e, y + 6, 46]]; M.quad([x - e, y + 31, 22], [x + e, y + 31, 22], t[1], t[0], rgb('#8f3038')); M.quad([x - e, y - 19, 22], [x + e, y - 19, 22], t[1], t[0], rgb('#8f3038')); for (const a of [-42, 42]) M.tri([x + a, y + 28, 24], [x + a, y - 16, 24], [x + a, y + 6, 44], rgb('#c8483c')); }
    if (p.k === 'tractor') { M.box(x + 4, y, 5, 26, 10, 8, rgb('#3f8f40')); M.box(x - 8, y, 8, 12, 13, 15, rgb('#3f8f40')); M.box(x - 8, y, 13, 12.4, 10, 6, rgb('#9cc8d4')); for (const [a, r] of [[-9, 8], [12, 5]]) for (const b of [-8, 8]) M.box(x + a, y + b, 0, r * 1.8, 4, r * 1.8, rgb('#3a3446')); M.box(x + 12, y, 13, 2, 2, 8, rgb('#4a3a30')); }
    if (p.k === 'mill') { M.cone(x, y, 0, 17, 46, 8, rgb('#f0e8da'), 11); M.cone(x, y, 46, 13, 14, 8, rgb('#c8483c')); M.quad([x - 4, y + 17.5, 0], [x + 4, y + 17.5, 0], [x + 4, y + 15.6, 13], [x - 4, y + 15.6, 13], rgb('#5a3828'), false); }
  }
  return M;
}

/* ---- one frame ---- */
Object.assign(Solid, {
  build(poly) {
    const t0 = this.gl; if (!t0) {
      const gl = this.gl = gc.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return false;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, p = this.prog = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
      this.u = {}; for (const k of ['m', 'snap', 'mode']) this.u[k] = gl.getUniformLocation(p, k); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const [c, cells] = sheetOf(); this.cells = cells; this.sheet = this.tex(c, true); this.live = this.buf(); this.floor = this.buf(new Mesh()); this.small = this.target(64, 64); this.low = null;
    }
    this.ready[poly] = { ground: this.tex(poly ? ground97() : buildGround(true), !poly), mesh: this.buf(world(this.cells, poly)) }; return true;
  },
  tex(c, smooth) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e && smooth) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; },
  buf(M) { const gl = this.gl, b = { a: gl.createVertexArray(), b: gl.createBuffer(), n: 0 }; gl.bindVertexArray(b.a); gl.bindBuffer(gl.ARRAY_BUFFER, b.b); [3, 3, 2, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, [0, 12, 24, 32][i]); }); if (M) this.fill(b, M, gl.STATIC_DRAW); return b; },
  fill(b, M, how) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(M.d), how || gl.DYNAMIC_DRAW); b.n = M.d.length / 12; },
  target(w, h) { const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(), d = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, d, w, h }; },
  // the camera sits south of its target, leaning back by the tilt
  lens(tx, ty, tilt, D, asp) { const F = 1 / Math.tan(.31), s = Math.sin(tilt), c = Math.cos(tilt), eye = [tx, ty + D * s, D * c], n = D * .3, f = D * 4, A = (f + n) / (f - n), B = -2 * f * n / (f - n), R = [F / asp, 0, 0], U = [0, -c * F, s * F], V = [0, -s, -c], dot = v => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]); return new Float32Array([R[0], U[0], V[0] * A, V[0], R[1], U[1], V[1] * A, V[1], R[2], U[2], V[2] * A, V[2], dot(R), dot(U), dot(V) * A + B, dot(V)]); },
  flat(tilt, x, y, r) { const s = Math.sin(tilt), c = Math.cos(tilt); return new Float32Array([1 / r, 0, 0, 0, 0, -c / r, -s / 200, 0, 0, s / r, -c / 200, 0, -x / r, c * y / r - s * 5 / r, s * y / 200, 1]); },
  show(b, mode, tex, m, from = 0, n = b.n) { const gl = this.gl; gl.uniform1i(this.u.mode, mode); if (tex) gl.bindTexture(gl.TEXTURE_2D, tex); if (m) gl.uniformMatrix4fv(this.u.m, false, m); gl.bindVertexArray(b.a); gl.drawArrays(gl.TRIANGLES, from, n); },
  draw(poly, tilt, time, x, y) {
    const gl = this.gl, R = this.ready[poly], c = G.car, W = cv.width, H = cv.height, asp = W / H; if (gc.width !== W || gc.height !== H) { gc.width = W; gc.height = H; gc.style.width = cv.style.width; gc.style.height = cv.style.height; }
    const D = VH / 2 / Math.tan(.31) * (poly ? 1.02 : 1), sh = still ? 0 : G.shake * .5, tx = cam.x + Math.sin(time * 71) * sh, ty = cam.y + Math.sin(time * 59) * sh, m = this.lens(tx, ty, tilt, D, asp), up = [0, -Math.cos(tilt), Math.sin(tilt)];
    if (this.up !== tilt) { this.up = tilt; } const far = VH * (.6 + tilt), wide = VW * (.6 + tilt * .5), seen = (a, b, k = 30) => Math.abs(a - tx) < wide + k && b > ty - far - k && b < ty + VH * .7 + k;
    // 16-bit cars were pictures taken from every side, so take the picture first
    const M = new Mesh(), rattle = !still && Math.sin(time * (c.off ? 60 : 38)) > (c.off ? .2 : c.speed > 150 ? .95 : .6) ? .8 : 0, roll = clamp(c.w * c.speed / 9000, -.12, .12), spin = -G.time * c.speed / 5;
    gl.activeTexture(gl.TEXTURE0); gl.uniform2f(this.u.snap, 0, 0);
    if (!poly) { const q = Math.round(c.a / TAU * 48) / 48 * TAU; carModel(M, 0, 0, 0, q, Math.round(c.steer * 2) / 2, 0, 0, f => f > .98 ? 1.12 : f > .72 ? .98 : .7, time, c.speed); this.fill(this.live, M); gl.bindFramebuffer(gl.FRAMEBUFFER, this.small.f); gl.viewport(0, 0, 64, 64); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.show(this.live, 0, this.sheet, this.flat(tilt, 0, 0, 32)); M.d.length = 0; }
    let w = W, h = H; if (poly) { h = Math.min(H, Math.max(240, Math.round(H / Math.max(1, Math.round(H / 330))))); w = Math.round(h * asp); if (!this.low || this.low.w !== w || this.low.h !== h) { if (this.low) { gl.deleteTexture(this.low.t); gl.deleteFramebuffer(this.low.f); gl.deleteRenderbuffer(this.low.d); } this.low = this.target(w, h); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, poly ? this.low.f : null); gl.viewport(0, 0, w, h); const sky = poly ? [.36, .54, .26] : rgb('#4fae4a'); gl.clearColor(...sky, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (poly) gl.uniform2f(this.u.snap, w, h);
    // floor, tyre marks, shadows
    { const w = TRACK.w, h = TRACK.h; M.sheet([-w / 2, -h / 2, 0], [w * 1.5, -h / 2, 0], [w * 1.5, h * 1.5, 0], [-w / 2, h * 1.5, 0], -.5, -.5, 1.5, 1.5); } this.fill(this.floor, M); this.show(this.floor, poly ? 0 : 1, R.ground, m); M.d.length = 0;
    const mark = rgb(poly ? '#8a5e3e' : '#b87c48'), dark = rgb(poly ? '#6d5a40' : '#a97a50'); for (const s of SKIDS) if (seen(s[0], s[1])) { const dx = s[2] - s[0], dy = s[3] - s[1], l = hyp(dx, dy) || 1, a = -dy / l * 1.5, b = dx / l * 1.5; M.quad([s[0] + a, s[1] + b, .2], [s[2] + a, s[3] + b, .2], [s[2] - a, s[3] - b, .2], [s[0] - a, s[1] - b, .2], mark, false); }
    { const C = Math.cos(c.a), N = Math.sin(c.a), pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, u = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .6 * 17, v = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6 * 11; pts.push([x + u * C - v * N + 3, y + u * N + v * C + 2, .4]); } const sc = c.off ? rgb(poly ? '#4d6b38' : '#4c9448') : dark; for (let i = 1; i < 9; i++) M.tri(pts[0], pts[i], pts[i + 1], sc, false); }
    if (poly) carModel(M, x, y, rattle, c.a, c.steer, roll, spin, null, time, c.speed);
    // sails, on the south face of the mill
    { const Z = poly ? 48 : 52, Y = MILL.y + (poly ? 14 : 14); for (let k = 0; k < 4; k++) { const a = (still ? .4 : time * .7) + k * Math.PI / 2, C = Math.cos(a), N = Math.sin(a), P = (r, v, e = 0) => [MILL.x + r * C - v * N, Y + e, Z + r * N + v * C]; M.quad(P(0, -.9, .3), P(36, -.9, .3), P(36, .9, .3), P(0, .9, .3), rgb('#6b4a3a'), false); if (!poly) M.quad(P(8, 0), P(37, 0), P(37, 9), P(8, 9), rgb(INK), false); M.quad(P(9, 1, .15), P(36, 1, .15), P(36, 8, .15), P(9, 8, .15), rgb('#fff8ea'), false); } }
    for (const p of CROWD) if (seen(p.x, p.y, 10)) { const q = cheering(p, time), n = p.y > 965 && p.y < 1000 && p.x < STAND.x1 && p.x > STAND.x0 ? (994 - p.y) / 12 : p.back && p.y > 1180 && p.x < STAND.x1 && p.x > STAND.x0 ? (p.y - 1186) / 12 : -1; M.card(p.x, p.y + (n >= 0 ? 2 : 0), n >= 0 ? 4 + Math.round(n) * 7 : 0, this.cells['f' + (p.v * 4 + p.back * 2 + q)], up, false, 2, q * 2); }
    if (seen(dog.x, dog.y)) M.card(dog.x, dog.y - 4, 0, this.cells['d' + (dog.run ? 1 + (time * 11 | 0) % 2 : 0)], up, dog.face < 0, 2);
    if (!poly) { const z = { u: 0, v: 0, w: 64, h: 64, ax: 32, ay: 32 }; this.carAt = M.d.length / 12; const s = Solid.size; Solid.size = 64; const lift = 5; M.card(x, y, lift, z, up, false, 14, rattle); for (let i = this.carAt * 12 + 7; i < M.d.length; i += 12) M.d[i] = 1 - M.d[i]; for (let i = this.carAt * 12; i < M.d.length; i += 12) { M.d[i + 1] = y + 7; M.d[i + 2] = lift + 7; M.d[i + 4] -= 7; M.d[i + 5] -= 7; } Solid.size = s; } const carEnd = M.d.length / 12;
    for (const f of G.fx) { const cs = FX[f.kind], q = f.l / f.m, r = f.high ? 1.3 : f.r * (.55 + .7 * Math.min(1, q * 1.4)) * (q > .8 ? .8 : q + .2), k = rgb(cs[(f.m * 997 | 0) % cs.length]), a = this.cells.dot; M.card(f.x, f.y, f.z + 1, { ...a, u: a.u, v: a.v, w: 9, h: 9, ax: 4.5, ay: 4.5 }, [0, up[1], up[2]], false, 3, 0, k); const n = M.d.length - 72; for (let i = n; i < M.d.length; i += 12) { M.d[i + 3] *= r / 4.5; M.d[i + 4] *= r / 4.5; M.d[i + 5] *= r / 4.5; } }
    this.fill(this.live, M); this.show(R.mesh, poly ? 0 : 1, this.sheet);
    if (poly) this.show(this.live, 0, this.sheet); else { this.show(this.live, 1, this.sheet, null, 0, this.carAt); this.show(this.live, 2, this.small.t, null, this.carAt, carEnd - this.carAt); this.show(this.live, 1, this.sheet, null, carEnd, this.live.n - carEnd); }
    if (poly) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.uniform2f(this.u.snap, 0, 0); gl.disable(gl.DEPTH_TEST); M.d.length = 0; M.sheet([-1, 1, 0], [1, 1, 0], [1, -1, 0], [-1, -1, 0], 0, 1, 1, 0); this.fill(this.live, M); this.show(this.live, 3, this.low.t, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])); gl.enable(gl.DEPTH_TEST); }
  },
});
