// Turns one formation into: distance grid (collision), three meshes, baked shade, trees.
import { SHAPES, SUN } from './shapes.js';
import { rng, clamp, h1 } from './noise.js';
onmessage = ({ data: id }) => { const r = build(SHAPES[id]); const tr = []; const walk = o => { for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) tr.push(v.buffer); else if (v && typeof v === 'object') walk(v); }; walk(r); postMessage(r, tr); };

function build(S) {
  const st = S.step, n = S.size.map(s => Math.ceil(s / st / 4) * 4 + 1), [nx, ny, nz] = n, o = [-(nx - 1) * st / 2, S.y0, -(nz - 1) * st / 2], g = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++, i++) { let d = S.f(o[0] + a * st, o[1] + j * st, o[2] + k * st); if (a === 0 || k === 0 || a === nx - 1 || k === nz - 1 || j === ny - 1 || j === 0) d = Math.max(d, st * .5); g[i] = d; }
  const F = { g, n, o, st };
  const lods = [1, 2, 4].map(q => bake(nets(q === 1 ? F : thin(F, q)), F));
  const c = thin(F, 2), flora = trees(lods[0], S, F);
  return { id: S.id, grid: { g: c.g, n: c.n, o: c.o, st: c.st }, lods, flora: [flora.near, flora.far] };
}
function thin(F, q) { const n = F.n.map(v => (v - 1) / q + 1), g = new Float32Array(n[0] * n[1] * n[2]); let i = 0; for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let a = 0; a < n[0]; a++, i++) g[i] = F.g[(k * q * F.n[1] + j * q) * F.n[0] + a * q]; return { g, n, o: F.o, st: F.st * q }; }
export function samp(F, x, y, z) { const [nx, ny, nz] = F.n; let a = (x - F.o[0]) / F.st, b = (y - F.o[1]) / F.st, c = (z - F.o[2]) / F.st; a = clamp(a, 0, nx - 1.001); b = clamp(b, 0, ny - 1.001); c = clamp(c, 0, nz - 1.001); const i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, g = F.g, p = (k * ny + j) * nx + i, q = p + nx * ny;
  const A = g[p] + (g[p + 1] - g[p]) * u, B = g[p + nx] + (g[p + nx + 1] - g[p + nx]) * u, C = g[q] + (g[q + 1] - g[q]) * u, D = g[q + nx] + (g[q + nx + 1] - g[q + nx]) * u; const E = A + (B - A) * v; return E + (C + (D - C) * v - E) * w; }
function nets({ g, n, o, st }) {
  const [nx, ny, nz] = n, V = [], I = [], id = new Int32Array(nx * ny * nz).fill(-1), at = (a, j, k) => (k * ny + j) * nx + a;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let a = 0; a < nx - 1; a++) {
    const p = at(a, j, k), c = [g[p], g[p + 1], g[p + nx], g[p + nx + 1], g[p + nx * ny], g[p + nx * ny + 1], g[p + nx * ny + nx], g[p + nx * ny + nx + 1]]; let m = 0; for (let q = 0; q < 8; q++) if (c[q] < 0) m |= 1 << q; if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, e = 0; const ed = (p, q, x0, y0, z0, ax) => { if ((c[p] < 0) === (c[q] < 0)) return; const t = c[p] / (c[p] - c[q]); X += x0 + (ax === 0 ? t : 0); Y += y0 + (ax === 1 ? t : 0); Z += z0 + (ax === 2 ? t : 0); e++; };
    ed(0, 1, 0, 0, 0, 0); ed(2, 3, 0, 1, 0, 0); ed(4, 5, 0, 0, 1, 0); ed(6, 7, 0, 1, 1, 0); ed(0, 2, 0, 0, 0, 1); ed(1, 3, 1, 0, 0, 1); ed(4, 6, 0, 0, 1, 1); ed(5, 7, 1, 0, 1, 1); ed(0, 4, 0, 0, 0, 2); ed(1, 5, 1, 0, 0, 2); ed(2, 6, 0, 1, 0, 2); ed(3, 7, 1, 1, 0, 2);
    id[p] = V.length / 3; V.push(o[0] + (a + X / e) * st, o[1] + (j + Y / e) * st, o[2] + (k + Z / e) * st);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let a = 1; a < nx - 1; a++) { const p = at(a, j, k), s = g[p] < 0;
    if (s !== g[p + 1] < 0) quad(id[p - nx - nx * ny], id[p - nx * ny], id[p], id[p - nx], s);
    if (s !== g[p + nx] < 0) quad(id[p - 1 - nx * ny], id[p - 1], id[p], id[p - nx * ny], s);
    if (s !== g[p + nx * ny] < 0) quad(id[p - 1 - nx], id[p - nx], id[p], id[p - 1], s); }
  return { V, I };
}
function bake({ V, I }, F) {
  const N = V.length / 3, pos = new Float32Array(V), nor = new Int8Array(N * 4), sh = new Uint8Array(N * 4), e = F.st;
  const L = [0, 1, 2, 3].map(q => { const a = q * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [SUN[0] * c - SUN[2] * s, SUN[1], SUN[0] * s + SUN[2] * c]; });
  for (let i = 0; i < N; i++) { const x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2]; let a = samp(F, x + e, y, z) - samp(F, x - e, y, z), b = samp(F, x, y + e, z) - samp(F, x, y - e, z), c = samp(F, x, y, z + e) - samp(F, x, y, z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    let ao = 0, w = 1, W = 0; for (const h of [3, 6, 11, 19, 32]) { ao += w * clamp((h - samp(F, x + a * h, y + b * h, z + c * h)) / h); W += w; w *= .72; } ao = clamp(1 - ao / W * 1.25);
    nor[i * 4] = a * 127; nor[i * 4 + 1] = b * 127; nor[i * 4 + 2] = c * 127; nor[i * 4 + 3] = ao * 127;
    for (let q = 0; q < 4; q++) { const l = L[q]; let s = 1, t = 3.5; for (let k = 0; k < 26 && t < 130; k++) { const d = samp(F, x + a * 2 + l[0] * t, y + b * 2 + l[1] * t, z + c * 2 + l[2] * t); s = Math.min(s, .5 + 5 * d / t); if (s <= 0) break; t += Math.max(2.5, d * .8); } sh[i * 4 + q] = clamp(s) * 255; } }
  return { pos, nor, sh, idx: new Uint32Array(I) };
}
// Pines: bent trunks with flat pads of foliage. A leaf quad is a point plus a corner, turned to the lens in the shader.
function trees(M, S, F) {
  const r = rng(S.id * 991 + 5), n = M.pos.length / 3, near = mk(), far = mk(), placed = [];
  const spot = (lo, hi, ymin, gap) => { for (let t = 0; t < 400; t++) { const i = Math.floor(r() * n), ny = M.nor[i * 4 + 1] / 127, y = M.pos[i * 3 + 1]; if (ny < lo || ny > hi || y < ymin) continue; const p = [M.pos[i * 3], y, M.pos[i * 3 + 2]]; if (placed.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < gap)) continue; placed.push(p); return [p, [M.nor[i * 4] / 127, ny, M.nor[i * 4 + 2] / 127]]; } };
  const ymin = S.kind === 'pillar' ? 45 : S.kind === 'low' ? 1 : -30;
  for (let i = 0; i < S.flora; i++) { const side = S.kind === 'pillar' && i % 5 > 2, s = side ? spot(-.1, .45, 60, 13) : spot(.72, 1, ymin, 10); if (s) tree(...s, (side ? .55 : .8) + r() * r() * .95, side); }
  for (let i = 0; i < S.bush; i++) { const s = spot(.55, 1, ymin - 10, 5); if (!s) continue; const [p] = s, k = 2.2 + r() * 3.2, c = h1(i, S.id); for (let q = 0; q < 3; q++) leaf(near, p[0] + (r() - .5) * k, p[1] + k * .25 + r() * k * .25, p[2] + (r() - .5) * k, k * (.8 + r() * .5), r(), .25 + c * .7); if (i % 2) leaf(far, p[0], p[1] + k * .35, p[2], k * 1.5, r(), .25 + c * .7); }
  function tree(p, nn, s, side) {
    const H = (13 + r() * 11) * s, az = side ? Math.atan2(nn[2], nn[0]) : r() * 6.28, out = side ? .9 : .25 + r() * .5, pts = [], K = 6; let x = p[0] - nn[0], y = p[1] - 1.4, z = p[2] - nn[2];
    for (let i = 0; i <= K; i++) { const u = i / K; pts.push([x, y, z, (1.05 - .7 * u) * s]); const h = side ? 1.25 - u : .5 + .7 * Math.sin(u * 3.1 + s * 9); x += Math.cos(az) * out * h * H / K + (r() - .5) * 1.1 * s; z += Math.sin(az) * out * h * H / K + (r() - .5) * 1.1 * s; y += H / K * (side ? .35 + u : 1); }
    tube(near, pts, 5); tube(far, [pts[0], pts[3], pts[K]], 3); const pads = [[pts[K], 1]], nb = 2 + Math.floor(r() * 3);
    for (let b = 0; b < nb; b++) { const q = pts[3 + b % 3], a = r() * 6.28, l = (4.5 + r() * 6) * s, e = [q[0] + Math.cos(a) * l, q[1] + (1 + r() * 3) * s, q[2] + Math.sin(a) * l, .22 * s]; tube(near, [[q[0], q[1], q[2], .5 * s], [q[0] + Math.cos(a) * l * .55, q[1] + .5 * s, q[2] + Math.sin(a) * l * .55, .38 * s], e], 3); pads.push([e, .72]); }
    for (const [c, k] of pads) { const R = (4.6 + r() * 2.6) * s * k, m = Math.round(9 * k); for (let i = 0; i < m; i++) { const a = i / m * 6.28 + r(), q = i ? R * (.45 + .55 * Math.sqrt(r())) : 0; leaf(near, c[0] + Math.cos(a) * q, c[1] + (1 - (q / R) ** 2) * 1.8 * s + r() * .6, c[2] + Math.sin(a) * q, (2.5 + r() * 1.5) * s * (.7 + .3 * k) * 1.25, r(), r() * .22); } for (let i = 0; i < 2; i++) leaf(far, c[0] + (i - .5) * R, c[1] + .8 * s, c[2] + (r() - .5) * R, R * .95, r(), r() * .22); }
  }
  return { near: pack(near), far: pack(far) };
}
const mk = () => ({ p: [], c: [], i: [] });
// c = corner x, corner y (metres), seed, tint. Bark has tint = -1 and carries its normal's xz in the corner
function leaf(m, x, y, z, s, seed, tint) { const b = m.p.length / 3; for (const [u, v] of [[-1, -.55], [1, -.55], [1, 1.15], [-1, 1.15]]) { m.p.push(x, y, z); m.c.push(u * s, v * s, seed + (u > 0 ? 2 : 0) + (v > 0 ? 4 : 0), tint); } m.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
function tube(m, pts, k) { const b = m.p.length / 3; pts.forEach(p => { for (let q = 0; q < k; q++) { const a = q / k * 6.2832; m.p.push(p[0] + Math.cos(a) * p[3], p[1], p[2] + Math.sin(a) * p[3]); m.c.push(Math.cos(a), Math.sin(a), 0, -1); } }); for (let i = 0; i < pts.length - 1; i++) for (let q = 0; q < k; q++) { const a = b + i * k + q, c = b + i * k + (q + 1) % k; m.i.push(a, a + k, c, c, a + k, c + k); } }
const pack = m => ({ pos: new Float32Array(m.p), cor: new Float32Array(m.c), idx: new Uint32Array(m.i) });
export { build };
