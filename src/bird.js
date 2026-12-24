// The creature: long wings of single feathers on a bending bone, lofted body, hooked beak, two tail streamers.
import * as THREE from '../vendor/three.module.js';
import { rng, lerp, smooth } from './noise.js';
import * as G from './glsl.js';
const { sin, cos, PI, hypot } = Math;
class B { constructor() { this.p = []; this.f = []; this.n = []; this.i = []; }
  v(p, f, n) { this.p.push(...p); this.f.push(...f); this.n.push(...n); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 4)); g.setAttribute('aN', new THREE.Float32BufferAttribute(this.n, 3)); g.setIndex(this.i); return g; }
  // one feather: attach s, offset, direction in the wing plane, length, half width
  feather(s, o, ang, len, w, tone, curl = 0) { const K = 7, d = [cos(ang), sin(ang)], q = [-sin(ang), cos(ang)]; let a; for (let k = 0; k <= K; k++) { const u = k / K, W = w * Math.min(1, (u + .05) * 5) ** .6 * (1 - u ** 3.2) ** .8 + .004, c = curl * u * u * len; for (const e of [-1, 0, 1]) { const i = this.v([o[0] + d[0] * u * len + q[0] * (e * W + c), o[1] + d[1] * u * len + q[1] * (e * W + c), o[2] + (e === 0 ? .035 * (1 - u) : 0) - u * .03], [e, u, tone, s], [q[0] * e * .3, q[1] * e * .3, 1]); if (e === -1) a = i; } if (k) for (const m of [0, 1]) this.i.push(a - 3 + m, a - 2 + m, a + m, a + m, a - 2 + m, a + 1 + m); } } }
function wing() { const b = new B(), r = rng(5), N = 13, M = 7;               // leading edge arm
  for (let i = 0; i <= N; i++) { const s = i / N, R = lerp(.36, .06, s ** .8); for (let k = 0; k <= M; k++) { const a = k / M * 2 * PI; b.v([0, cos(a) * R * 1.35 + R * .5, sin(a) * R * .55], [a, s * 2.2, 5.5, s], [0, cos(a) * .6, sin(a)]); if (i && k) { const c = b.p.length / 3 - 1; b.i.push(c - 1, c, c - M - 2, c, c - M - 1, c - M - 2); } } }
  for (let i = 0; i < 11; i++) { const u = i / 10, s = lerp(.60, 1, u); b.feather(s, [0, .08, .02 - i * .004], lerp(1.28, .20, u ** .9), lerp(2.0, 3.5, sin(u * 2.2)) + r() * .22, lerp(.24, .19, u), 1 + r() * .9, .05); }      // primaries
  for (let i = 0; i < 17; i++) { const u = i / 16; b.feather(lerp(.03, .62, u), [0, .16, .03 + (i % 2) * .012], lerp(1.72, 1.30, u) + (r() - .5) * .05, lerp(1.75, 2.1, sin(u * PI)) + r() * .28, .235, 2 + r() * .9, .03); }     // secondaries
  for (let i = 0; i < 24; i++) { const u = i / 23; b.feather(lerp(.02, .94, u), [0, .05, .10 + (i % 2) * .014 - u * .03], lerp(1.68, .85, u ** 1.6) + (r() - .5) * .07, lerp(1.0, .82, u) + r() * .16, .175, 3 + r() * .9, .03); }
  for (let i = 0; i < 26; i++) { const u = i / 25; b.feather(lerp(.01, .9, u), [0, -.12, .17 + (i % 2) * .012 - u * .08], lerp(1.66, .95, u ** 1.6) + (r() - .5) * .1, .55 + r() * .1, .13, 3.2 + r() * .9, .02); } return b.geo(); }
function body() { const b = new B(), M = 14; const loft = (P, tone) => { P.forEach(([z, y, rx, ry], i) => { for (let k = 0; k <= M; k++) { const a = k / M * 2 * PI; b.v([cos(a) * rx, y + sin(a) * ry, z], [a, z, tone, 99], [cos(a) * ry, sin(a) * rx, (P[Math.max(i - 1, 0)][2] - P[Math.min(i + 1, P.length - 1)][2]) * -.4 * rx].map((q, _, A) => q / (hypot(...A) || 1))); if (i && k) { const c = b.p.length / 3 - 1; b.i.push(c - 1, c, c - M - 2, c, c - M - 1, c - M - 2); } } }); };
  loft([[-2.62, .20, .02, .02], [-2.5, .22, .17, .19], [-2.25, .23, .27, .29], [-1.95, .20, .27, .28], [-1.6, .13, .24, .25], [-1.2, .07, .32, .32], [-.7, .03, .47, .44], [-.1, 0, .53, .48], [.6, 0, .43, .39], [1.3, .02, .27, .24], [1.9, .04, .13, .10], [2.2, .05, .02, .02]], 6);
  loft([[-3.52, -.10, .012, .02], [-3.42, -.02, .035, .07], [-3.2, .09, .065, .115], [-2.9, .16, .10, .15], [-2.55, .20, .15, .16], [-2.4, .20, .1, .1]], 7); loft([[-3.2, -.04, .012, .012], [-2.95, .02, .05, .04], [-2.5, .06, .10, .07], [-2.3, .08, .05, .05]], 7);
  for (const s of [-1, 1]) { const c = [s * .235, .31, -2.33], e = b.p.length / 3; b.v([c[0] + s * .035, c[1], c[2]], [0, 0, 9, 99], [s, .2, 0]); for (let k = 0; k <= 8; k++) { const a = k / 8 * 2 * PI; b.v([c[0], c[1] + sin(a) * .062, c[2] + cos(a) * .10], [0, 0, 9, 99], [s, .2, 0]); if (k) s > 0 ? b.i.push(e, e + k, e + k + 1) : b.i.push(e, e + k + 1, e + k); } }
  const tail = new B(), r = rng(9); for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; tail.feather(1.7, [u * .12, 1.55, .05 - Math.abs(u) * .04], PI / 2 - u * .30, 2.2 + Math.abs(u) * .7 + r() * .15, .19, 1 + r() * .9); } for (const s of [-1, 1]) tail.feather(1.7, [s * .16, 1.6, .02], PI / 2 - s * .17, 5.6, .15, 1.4, -s * .03);
  for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; tail.feather(1.4, [u * .16, .9, .16 - Math.abs(u) * .06], PI / 2 - u * .22, 1.35, .17, 3.4); }
  const o = b.p.length / 3; for (let k = 0; k < tail.p.length; k += 3) { b.p.push(tail.p[k], tail.p[k + 2] + .03, tail.p[k + 1]); b.n.push(tail.n[k], tail.n[k + 2], tail.n[k + 1]); } b.f.push(...tail.f); b.i.push(...tail.i.map(i => i + o)); return b.geo(); }

export class Bird {
  constructor(U) {
    this.root = new THREE.Group(); this.tail = new THREE.Vector4(0, 0, 0, 0); this.glow = { value: 0 }; this.ph = 0; this.amp = .3; this.tuck = 0; this.asym = 0; this.lag = 0; this.tip = [new THREE.Vector3(), new THREE.Vector3()];
    const m = (kind, side) => { const v = () => Array.from({ length: 12 }, () => new THREE.Vector3(1, 0, 0)); return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: G.BIRD_V, fragmentShader: G.BIRD_F, side: THREE.DoubleSide, uniforms: { ...U, uP: { value: v() }, uS: { value: v() }, uC: { value: v() }, uSide: { value: side }, uKind: { value: kind }, uLag: { value: 0 }, uTail: { value: this.tail }, uGlow: this.glow } }); };
    const add = (g, mt) => { const o = new THREE.Mesh(g, mt); o.frustumCulled = false; this.root.add(o); return o; }; add(body(), m(0, 1)); const w = wing(); this.w = [add(w, m(1, 1)), add(w, m(1, -1))]; this.root.scale.setScalar(1.15); this.pose(0);
  }
  // o: flap 0..1 effort, tuck 0..1, roll and pitch input, dt
  update(dt, o) { const k = 1 - Math.exp(-dt * 6); this.amp += (lerp(.05, .78, o.flap) - this.amp) * (1 - Math.exp(-dt * 4)); this.tuck += (o.tuck - this.tuck) * (1 - Math.exp(-dt * 5)); this.asym += (o.roll - this.asym) * k; this.ph += dt * lerp(2.2, 8.2, o.flap); this.tail.x += (-o.pitch * .5 - this.tail.x) * k; this.tail.y += (-o.roll * .55 - this.tail.y) * k * .6; this.tail.z = lerp(this.tail.z, Math.abs(o.pitch) * .35 - this.tuck * .22, k); this.pose(dt); }
  pose() {
    for (const side of [0, 1]) { const u = this.w[side].material.uniforms, sg = side ? -1 : 1, T = this.tuck, as = this.asym * sg, L = 5.3; let x = .30, y = .16, z = -.75; const v = cos(this.ph);
      for (let i = 0; i < 12; i++) { const s = i / 11, beat = sin(this.ph - s * 1.15) * this.amp, el = .20 - s * s * .34 + beat * (.55 + .75 * s) + T * (.30 - s * .55) - as * .22, sw = lerp(-.20, .30, smooth(.32, .62, s)) + smooth(.75, 1, s) * .16 + T * lerp(-.45, 1.12, smooth(.30, .55, s)) + Math.max(0, beat) * .22 * s, tw = -as * .28 * s + beat * .1 + v * this.amp * .22 * s;
        const S = u.uS.value[i].set(cos(el) * cos(sw), sin(el), cos(el) * sin(sw)), C = u.uC.value[i].set(-sin(sw), tw, cos(sw)); C.addScaledVector(S, -C.dot(S)).normalize(); u.uP.value[i].set(x, y, z); x += S.x * L / 11; y += S.y * L / 11; z += S.z * L / 11; }
      u.uLag.value = -cos(this.ph - .9) * this.amp * .55; const S = u.uS.value[11], C = u.uC.value[11]; this.tip[side].set((x + S.x * 2.9 + C.x * .7) * sg, y + S.y * 2.9, z + S.z * 2.9 + C.z * .7); }
  }
}
