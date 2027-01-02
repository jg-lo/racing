// A small WebGL2 renderer: flat bright faces, dark plum outlines, drawn small and scaled up so the pixels show.
const cv = document.getElementById('cv'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const FLOATS = 11; // position 3, normal 3, outline direction 3, packed colour, bounce phase
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 o; layout(location=3) in vec4 c; layout(location=4) in float b;
uniform mat4 uM, uVP; uniform float uOut, uT, uCheer; uniform vec2 uRes; out vec3 vN, vW; flat out vec4 vC;
void main() { vec4 w = uM * vec4(p, 1.); if (b > 0.) w.y += abs(sin(uT * (5. + fract(b * 7.3) * 3.) + b * 9.)) * .35 * uCheer; gl_Position = uVP * w; vN = mat3(uM) * n; vW = w.xyz; vC = c;
  if (uOut > 0.) { vec4 d = uVP * vec4(mat3(uM) * o, 0.); vec2 e = d.xy * uRes; float l = length(e); if (l > .0001) gl_Position.xy += e / l * uOut * 2. / uRes * gl_Position.w; gl_Position.z += .0006 * gl_Position.w; } }`;
const FS = `#version 300 es
precision highp float; in vec3 vN, vW; flat in vec4 vC; out vec4 f;
uniform vec3 uSun, uSunC, uAmb, uFog, uEye, uPaint, uCar, uFwd; uniform float uNight, uOut, uFar, uBrake, uBlink, uFlash; uniform vec4 uGhost;
void main() { if (uGhost.a < 1. && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < .5) discard;
  vec3 v = vW - uEye; float d = length(v), fog = clamp((d - uFar * .28) / (uFar * .72), 0., 1.); fog = fog * fog * (3. - 2. * fog); vec3 c = vC.rgb;
  if (uOut > 0.) { f = vec4(mix(vec3(.17, .09, .21), uFog, fog), 1.); return; }
  float a = vC.a * 8.; bool lit = true;
  if (a < .5) lit = false; else if (a < 1.5) c = uPaint * (c.r * 1.0); else if (a < 2.5) { if (uNight > .35) lit = false; else c *= vec3(.42, .5, .62); } else if (a < 3.5) { c = mix(c * .62, vec3(1., .25, .2), uBrake); if (uBrake > .5 || uNight > .3) lit = false; } else if (a < 4.5) { lit = uBlink < .5; c = uBlink > .5 ? vec3(1., .75, .1) : c * .7; }
  if (lit) { vec3 n = normalize(vN); float s = max(0., dot(n, uSun)); s = floor(s * 4. + .5) / 4.; vec3 L = uAmb * (.86 + .14 * n.y) + uSunC * s;
    if (uNight > 0.) { vec3 h = vW - uCar; float q = dot(h, uFwd), r = length(h - uFwd * q); if (q > 0.) L += vec3(1., .85, .6) * uNight * .75 * floor(4. * smoothstep(1.5 + q * .2, q * .08, r) * smoothstep(3., 14., q) * smoothstep(75., 20., q)) / 4.; }
    c *= L; }
  c = mix(c, uFog, fog); f = vec4(mix(c, vec3(1.), uFlash), 1.); }`;
const SKYV = `#version 300 es
out vec2 u; void main() { u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(u, .99999, 1.); }`;
const SKYF = `#version 300 es
precision highp float; in vec2 u; out vec4 f; uniform vec3 uTop, uHor, uGround, uSun, uHills, uDisc; uniform mat3 uCam; uniform vec2 uTan; uniform float uNight, uT;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5); } float ns(float x) { float i = floor(x), t = fract(x); t = t * t * (3. - 2. * t); return mix(h1(i), h1(i + 1.), t); }
void main() { vec3 d = normalize(uCam * vec3(u * uTan, 1.)); float a = atan(d.x, d.z), e = d.y / length(d.xz);
  float g = floor(clamp(e * 2.1, 0., 1.) * 14.) / 14.; vec3 c = mix(uHor, uTop, pow(g, .75)); float sd = dot(d, uSun);
  c = mix(c, uDisc, step(.9965, sd)); c = mix(c, uDisc, .28 * step(.988, sd)); 
  if (uNight > .3) { vec2 q = floor(vec2(a * 160., e * 160.)); float r = h1(q.x + q.y * 57.); if (r > .993 && e > .08) c = mix(c, vec3(1., .95, .8), uNight * (.6 + .4 * sin(uT * 3. + r * 900.))); }
  float cl = ns(a * 7. + 4.) * .6 + ns(a * 19.) * .4, band = .2 + .1 * ns(a * 3.); if (e > band && e < band + (cl - .52) * .24) c = mix(c, vec3(1.), .8 - uNight * .72); 
  cl = ns(a * 9. + 40.) * .6 + ns(a * 23. + 9.) * .4; band = .36 + .1 * ns(a * 4.); if (e > band && e < band + (cl - .5) * .26) c = mix(c, vec3(1.), .7 - uNight * .66);
  float m = .025 + .075 * ns(a * 5. + 2.) + .02 * ns(a * 17.); if (e < m) c = mix(uHor, uHills, .45); m = .005 + .045 * ns(a * 8. + 20.) + .012 * ns(a * 31.); if (e < m) c = mix(uHor, uHills, .8);
  if (e < 0.) c = mix(uHor, uGround, clamp(-e * 9., 0., 1.)); f = vec4(c, 1.); }`;
function program(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }

// ---- mesh building: everything is made of small convex lumps ----
const MAT = { glow: 0, paint: 1, window: 2, brake: 3, blinkL: 4, lit: 8 };
const packBuf = new ArrayBuffer(4), packF = new Float32Array(packBuf), packU = new Uint8Array(packBuf);
function pack(hex, mat = 8, shade = 1) { const n = parseInt(hex.slice(1), 16); packU[0] = Math.min(255, (n >> 16) * shade); packU[1] = Math.min(255, (n >> 8 & 255) * shade); packU[2] = Math.min(255, (n & 255) * shade); packU[3] = Math.round(mat / 8 * 254); return packF[0]; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
class Mesh {
  constructor() { this.v = []; this.xf = null; this.phase = 0; }
  // a convex lump from points and faces. Faces are turned outward for you
  lump(P, faces, col, mat = 8) {
    if (this.xf) P = P.map(this.xf); const mid = [0, 1, 2].map(i => P.reduce((t, p) => t + p[i], 0) / P.length), sm = P.map(() => [0, 0, 0]), tris = [];
    for (const f of faces) { let n = [0, 0, 0], F = f.i || f; for (let i = 1; i + 1 < F.length && !(dot(n, n) > 1e-12); i++) n = cross(sub(P[F[i]], P[F[0]]), sub(P[F[i + 1]], P[F[0]])); n = unit(n); const c = [0, 1, 2].map(i => F.reduce((t, j) => t + P[j][i], 0) / F.length); let g = F; if (dot(n, sub(c, mid)) < 0) { n = n.map(x => -x); g = [...F].reverse(); } for (const j of g) sm[j] = [0, 1, 2].map(i => sm[j][i] + n[i]); tris.push([g, n, f.c || col, f.m ?? mat]); }
    for (const [g, n, c, m] of tris) { const C = pack(c, m); for (let i = 1; i + 1 < g.length; i++) for (const j of [g[0], g[i], g[i + 1]]) { const s = unit(sm[j]); this.v.push(P[j][0], P[j][1], P[j][2], n[0], n[1], n[2], s[0], s[1], s[2], C, this.phase); } }
    return this;
  }
  // a box, optionally tapered at the top: [x inset, front inset, back inset]
  box(x, y, z, w, h, l, col, mat = 8, tap = [0, 0, 0]) { const a = w / 2, b = l / 2, [i, f, k] = tap; return this.lump([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - a + i, y + h, z - b + k], [x + a - i, y + h, z - b + k], [x + a - i, y + h, z + b - f], [x - a + i, y + h, z + b - f]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], col, mat); }
  // a round lump between two rings along an axis
  tube(x, y, z, r0, r1, len, col, mat = 8, axis = 'y', n = 8) { const P = [], F = []; for (let e = 0; e < 2; e++) for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, r = e ? r1 : r0, u = Math.cos(a) * r, v = Math.sin(a) * r, t = e * len; P.push(axis === 'y' ? [x + u, y + t, z + v] : axis === 'x' ? [x + t, y + u, z + v] : [x + u, y + v, z + t]); } F.push([...Array(n).keys()], [...Array(n).keys()].map(i => i + n)); for (let i = 0; i < n; i++) F.push([i, (i + 1) % n, (i + 1) % n + n, i + n]); return this.lump(P, F, col, mat); }
  ball(x, y, z, r, col, mat = 8, sy = 1, n = 8) { const P = [], F = [], R = [.5, 1, 1, .5], Y = [-.87, -.38, .38, .87]; R.forEach((q, j) => { for (let i = 0; i < n; i++) { const a = (i + j % 2 * .0) / n * Math.PI * 2; P.push([x + Math.cos(a) * r * q, y + Y[j] * r * sy, z + Math.sin(a) * r * q]); } }); F.push([...Array(n).keys()], [...Array(n).keys()].map(i => i + 3 * n)); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) F.push([j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]); return this.lump(P, F, col, mat); }
  quad(a, b, c, d, col, mat = 8, shade = 1, up = true) { let n = unit(cross(sub(b, a), sub(c, a))), q = [a, b, c, d]; if (up && n[1] < 0) { n = n.map(x => -x); q = [a, d, c, b]; } const C = pack(col, mat, shade); for (const i of [0, 1, 2, 0, 2, 3]) this.v.push(...q[i], ...n, 0, 1, 0, C, 0); return this; }
  // a lit window, seen from either side
  pane(a, w, h, col) { if (this.xf) { const b = this.xf([a[0] + w[0], a[1], a[2] + w[2]]); a = this.xf(a); w = sub(b, a); } const C = pack(col, MAT.glow), q = [a, [a[0] + w[0], a[1], a[2] + w[2]], [a[0] + w[0], a[1] + h, a[2] + w[2]], [a[0], a[1] + h, a[2]]]; for (const i of [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) this.v.push(...q[i], 0, 1, 0, 0, 1, 0, C, 0); }
  done() { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW); layout(); const n = this.v.length / FLOATS; this.v = null; return { vao, n }; }
}
function layout() { [[3, 0], [3, 12], [3, 24]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); }); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 44, 36); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 44, 40); }
const MAIN = program(VS, FS), SKY = program(SKYV, SKYF);
// a place in the world: heading, pitch (nose up), roll (right side down), and size
function place(p, h, pitch = 0, roll = 0, sc = 1, out = new Float32Array(16)) { const ch = Math.cos(h), sh = Math.sin(h), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), f = [sh * cp, sp, ch * cp], r0 = [ch, 0, -sh], u0 = [-sh * sp, cp, -ch * sp]; for (let i = 0; i < 3; i++) { out[i] = (r0[i] * cr - u0[i] * sr) * sc; out[4 + i] = (u0[i] * cr + r0[i] * sr) * sc; out[8 + i] = f[i] * sc; out[12 + i] = p[i]; } out[15] = 1; return out; }
function viewProj(M, tx, ty, near, far) { const o = new Float32Array(16), e = [M[12], M[13], M[14]], R = [M[0], M[1], M[2]], U = [M[4], M[5], M[6]], F = [M[8], M[9], M[10]], A = (far + near) / (far - near), B = -2 * far * near / (far - near); for (let i = 0; i < 3; i++) { o[i * 4] = R[i] / tx; o[i * 4 + 1] = U[i] / ty; o[i * 4 + 2] = F[i] * A; o[i * 4 + 3] = F[i]; } o[12] = -dot(R, e) / tx; o[13] = -dot(U, e) / ty; o[14] = -dot(F, e) * A + B; o[15] = -dot(F, e); return o; }
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
