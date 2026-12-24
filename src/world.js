// Endless world: one formation per grid cell, chosen by hash. Instanced by shape and level of detail.
import * as THREE from '../vendor/three.module.js';
import { SHAPES } from './shapes.js';
import { h1, vn2, clamp } from './noise.js';
import * as G from './glsl.js';
export const CELL = 290, VIEW = 2700; const R = Math.ceil(VIEW / CELL), SEED = 1971;
const ID = Object.fromEntries(SHAPES.map(s => [s.name, s.id]));
const bag = (...a) => a.flatMap(([n, w]) => Array(w).fill(ID[n]));
const TALL = bag(['window', 4], ['crowned', 4], ['stack', 4], ['needles', 4], ['mesa', 2], ['mushroom', 3], ['bridge', 2], ['helix', 2]), FLOAT = bag(['isle', 5], ['archisle', 4], ['curl', 3], ['ring', 2]);
// the opening view, arranged like the reference: [shape, x, y, z, scale, quarter turn]
const OPEN = [['window', -150, 0, -330, 1, 0], ['crowned', -30, -20, -640, 1.05, 1], ['stack', 120, -40, -900, .95, 0], ['mesa', 330, 0, -420, 1.15, 1], ['archisle', 40, 120, -250, 1, 0], ['shoal', 60, 6, -120, 1, 0], ['needles', -420, -10, -700, 1.1, 0], ['ring', -10, 170, -1080, 1.25, 0], ['isle', 250, 230, -760, 1, 2], ['mushroom', -330, 0, -190, .9, 0], ['bridge', -260, 0, -1130, 1.25, 1], ['curl', 420, 190, -1040, 1.2, 1], ['helix', 170, 0, -1330, 1.1, 0]];
const cache = new Map();
export function cell(i, j) {
  const k = i * 73856093 ^ j * 19349663, key = i + ',' + j; let c = cache.get(key); if (c !== undefined) return c; c = null;
  const x0 = (i + .5) * CELL, z0 = (j + .5) * CELL;
  if (!(Math.abs(x0) < 560 && z0 > -1480 && z0 < 330)) {
    const h = q => h1(i, j, q, SEED), dens = clamp((vn2(i * .27, j * .27, SEED) - .5) * 1.7 + .5), a = h(1), x = x0 + (h(2) - .5) * 130, z = z0 + (h(3) - .5) * 130, q = Math.floor(h(4) * 4);
    if (a < .16 + .42 * dens) { const s = TALL[Math.floor(h(5) * TALL.length)]; c = mk(s, x, -40 * h(7), z, .62 + h(6) ** 1.6 * (.75 + .5 * dens), q, h(8)); }
    else if (a < .42 + .34 * dens) { const s = FLOAT[Math.floor(h(5) * FLOAT.length)]; c = mk(s, x, 130 + 330 * h(7) ** 1.4, z, .6 + h(6) * .85, q, h(8)); }
    else if (a < .60 + .26 * dens) c = mk(ID.shoal, x, 4 + 9 * h(7), z, .55 + h(6) * .6, q, h(8));
  }
  if (cache.size > 6000) cache.clear(); cache.set(key, c); return c;
}
function mk(id, x, y, z, s, q, seed) { const S = SHAPES[id], a = q * Math.PI / 2; return { id, x, y, z, s, q, c: Math.round(Math.cos(a)), n: Math.round(Math.sin(a)), seed: Math.floor(seed * 64), key: x.toFixed(0) + z.toFixed(0), r: Math.hypot(...S.size) / 2 * s, my: y + (S.y0 + S.size[1] / 2) * s }; }
const FIXED = OPEN.map((o, i) => mk(ID[o[0]], o[1], o[2], o[3], o[4], o[5], i / 13));

export class World {
  constructor(scene, U) { this.scene = scene; this.U = U; this.g = []; this.near = []; this.list = []; this.ci = 1e9; this.stats = {}; }
  // meshes arrive from the workers
  add(d) {
    const S = SHAPES[d.id], mkGeo = (pos, idx, extra) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); for (const [n, a, s, norm] of extra) g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); if (idx) g.setIndex(new THREE.BufferAttribute(idx, 1)); return g; };
    const mat = (v, f, extra = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...this.U, ...extra }, ...o });
    this.mFlora ??= mat(G.FLORA_V, G.FLORA_F, {}, { side: THREE.DoubleSide }); this.mFall ??= mat(G.FALL_V, G.FALL_F, {}, { side: THREE.DoubleSide });
    const mRock = mat(G.ROCK_V, G.ROCK_F, { uMoss: { value: S.moss } }), put = (geo, m, cap) => { for (const n of ['iPos', 'iRot']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); } geo.instanceCount = 0; const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.matrixAutoUpdate = false; this.scene.add(o); return { geo, cap, n: 0, tris: geo.index.count / 3, obj: o }; };
    const e = { S, grid: d.grid, rock: d.lods.map((l, i) => put(mkGeo(l.pos, l.idx, [['nor', l.nor, 4, true], ['sh', l.sh, 4, true]]), mRock, [24, 60, 160][i])), flora: d.flora.map((l, i) => put(mkGeo(l.pos, l.idx, [['cor', l.cor, 4]]), this.mFlora, [30, 200][i])) };
    if (S.fall) { const p = [], uv = [], ix = []; for (const [x, y, z] of S.fall) for (let i = 0; i <= 14; i++) { const v = i / 14, b = p.length / 3, dx = z > 0 ? 1 : -1; for (const u of [0, 1]) { p.push(x + (u - .5) * (12 + 10 * v), y - 1 - v * 130 - v * v * 20, z + dx * (3 + 9 * Math.sqrt(v))); uv.push(u, v); } if (i) ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } const g = mkGeo(new Float32Array(p), new Uint16Array(ix), [['uv', new Float32Array(uv), 2]]); e.fall = put(g, this.mFall, 60); }
    this.g[d.id] = e;
  }
  update(cam, frustum, pos) {
    const ci = Math.floor(pos.x / CELL), cj = Math.floor(pos.z / CELL);
    if (ci !== this.ci || cj !== this.cj) { this.ci = ci; this.cj = cj; this.list = [...FIXED]; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R) { const c = cell(ci + i, cj + j); if (c) this.list.push(c); } }
    for (const e of this.g) if (e) { for (const b of [...e.rock, ...e.flora, e.fall]) if (b) b.n = 0; }
    const sp = this._s ??= new THREE.Sphere(); this.near.length = 0; let tris = 0, vis = 0;
    const L = this.vis ??= []; L.length = 0;
    for (const c of this.list) { const dx = c.x - pos.x, dz = c.z - pos.z; if (dx * dx + dz * dz < 200000) this.near.push(c); const d = Math.hypot(c.x - cam.x, c.my - cam.y, c.z - cam.z); if (d > VIEW + 100) continue; sp.center.set(c.x, c.my, c.z); sp.radius = c.r * 1.12; if (frustum && !frustum.intersectsSphere(sp)) continue; c.d = d; L.push(c); }
    L.sort((a, b) => a.d - b.d);
    for (const c of L) { const e = this.g[c.id]; if (!e) continue; const k = Math.max(c.d - c.r * .55, 0) / c.s; let l = k < 330 ? 0 : k < 1000 ? 1 : 2; while (l < 2 && e.rock[l].n >= e.rock[l].cap) l++; vis++;
      const grow = clamp((VIEW - c.d) / 260); const push = b => { if (b.n >= b.cap) return; const i = b.n++ * 4, A = b.geo.attributes.iPos.array, B = b.geo.attributes.iRot.array; A[i] = c.x; A[i + 1] = c.y - (1 - grow) * 90; A[i + 2] = c.z; A[i + 3] = c.s; B[i] = c.c; B[i + 1] = c.n; B[i + 2] = c.q; B[i + 3] = c.seed; tris += b.tris; };
      push(e.rock[l]); if (k < 1700) push(e.flora[k < 420 && e.flora[0].n < e.flora[0].cap ? 0 : 1]); if (e.fall && k < 1500) push(e.fall); }
    for (const e of this.g) if (e) for (const b of [...e.rock, ...e.flora, e.fall]) if (b) { b.geo.instanceCount = b.n; b.obj.visible = b.n > 0; if (b.n) for (const n of ['iPos', 'iRot']) { const a = b.geo.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, b.n * 4); a.needsUpdate = true; } }
    this.stats = { tris, vis };
  }
  // distance to the nearest rock in metres, from the baked grids
  sdf(x, y, z) {
    let m = 400;
    for (const c of this.near) { const dx = x - c.x, dz = z - c.z; const far = Math.hypot(dx, y - c.my, dz) - c.r; if (far > m) continue; const e = this.g[c.id]; if (!e) continue;
      const s = 1 / c.s, lx = (dx * c.c - dz * c.n) * s, lz = (dx * c.n + dz * c.c) * s, ly = (y - c.y) * s, F = e.grid, n = F.n, st = F.st;
      let a = (lx - F.o[0]) / st, b = (ly - F.o[1]) / st, d = (lz - F.o[2]) / st; const A = clamp(a, 0, n[0] - 1.001), B = clamp(b, 0, n[1] - 1.001), D = clamp(d, 0, n[2] - 1.001), out = Math.hypot(a - A, b - B, d - D) * st;
      const i = A | 0, j = B | 0, k = D | 0, u = A - i, v = B - j, w = D - k, g = F.g, p = (k * n[1] + j) * n[0] + i, q = p + n[0] * n[1], X = n[0];
      const e0 = g[p] + (g[p + 1] - g[p]) * u, e1 = g[p + X] + (g[p + X + 1] - g[p + X]) * u, e2 = g[q] + (g[q + 1] - g[q]) * u, e3 = g[q + X] + (g[q + X + 1] - g[q + X]) * u, f0 = e0 + (e1 - e0) * v, f1 = e2 + (e3 - e2) * v;
      m = Math.min(m, (f0 + (f1 - f0) * w + out) * c.s); }
    return m;
  }
  grad(p, out, e = 2.5) { return out.set(this.sdf(p.x + e, p.y, p.z) - this.sdf(p.x - e, p.y, p.z), this.sdf(p.x, p.y + e, p.z) - this.sdf(p.x, p.y - e, p.z), this.sdf(p.x, p.y, p.z + e) - this.sdf(p.x, p.y, p.z - e)).normalize(); }
  // arches: world centre, axis and radius, for everything near the player
  gates(f) { for (const c of this.near) for (const [i, g] of SHAPES[c.id].gates.entries()) { const [x, y, z] = g.c, ax = g.ax === 0 ? [1, 0] : [0, 1]; f(c.key + ':' + i, c.x + (x * c.c + z * c.n) * c.s, c.y + y * c.s, c.z + (-x * c.n + z * c.c) * c.s, ax[0] * c.c + ax[1] * c.n, -ax[0] * c.n + ax[1] * c.c, g.r * c.s, SHAPES[c.id].name); } }
}
