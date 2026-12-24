// Rock formations as signed distance fields, in metres. Local origin: centre of the footprint, y up.
// `gates` are holes worth flying through: centre, axis (0 = along x, 2 = along z), radius.
import { h1, vn3, cell2, smooth, clamp, rng } from './noise.js';
const { abs, max, min, hypot, sqrt, sin, cos, floor, PI } = Math;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const box = (x, y, z, a, b, c, r = 0) => { const X = abs(x) - a + r, Y = abs(y) - b + r, Z = abs(z) - c + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
const ell = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return k < 1e-3 ? -min(a, b, c) : k * (k - 1) / g; };
const caps = (x, y, z, A, B, r0, r1) => { const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], h = clamp(((x - A[0]) * bx + (y - A[1]) * by + (z - A[2]) * bz) / (bx * bx + by * by + bz * bz)); return hypot(x - A[0] - bx * h, y - A[1] - by * h, z - A[2] - bz * h) - (r0 + (r1 - r0) * h); };
const swept = (pts, k = 6) => { const B = pts.map((p, i) => i ? [min(p[0], pts[i - 1][0]), 0] : 0); return (x, y, z) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; d = smin(d, caps(x, y, z, a, b, a[3], b[3]), k); } return d; }; };
// blocks and fissures: columns of cells, each split at its own heights, each pushed in or out
const C = [0, 0, 0];
function rough(d, x, y, z, s, cell, amp, ledge = 1) {
  if (d > amp * 1.6 + 5 || d < -amp * 2.2 - 6) return d;
  const wx = (vn3(y * .012, x * .01, z * .01, s) - .5) * cell * .9, wz = (vn3(y * .012 + 9, x * .01, z * .01, s + 1) - .5) * cell * .9;
  cell2((x + wx) / cell, (z + wz) / cell, s, C); const e = C[0], a = C[1], b = C[2], H = cell * (1.6 + 2.2 * h1(a, b, s, 3)), k = floor(y / H + h1(a, b, s, 4)), fy = (y / H + h1(a, b, s, 4)) - k;
  let o = (h1(a, b, k, s) - .5) * 2 * amp; o -= (1 - smooth(0, .16, e)) * amp * .75; o -= (1 - smooth(0, .035, min(fy, 1 - fy))) * amp * .35;
  o += (vn3(x / cell * 1.7, y / cell * 1.1, z / cell * 1.7, s + 5) - .5) * amp * .9 + (vn3(x * .16, y * .13, z * .16, s + 6) - .5) * 1.6;
  const st = y / 13 + vn3(x * .02, y * .01, z * .02, s + 8) * 2; o += ((st - floor(st)) - .5) * 1.5 * ledge; return d - o;
}
const T = [];                                      // the catalogue
const add = (name, o) => T.push({ name, id: T.length, gates: [], flora: 14, bush: 10, moss: .35, ...o });

add('window', { size: [150, 440, 112], y0: -50, step: 2.35, kind: 'pillar', gates: [{ c: [3, 262, 0], ax: 2, r: 19 }], flora: 13,
  f(x, y, z) { const t = 1 - .13 * smooth(0, 390, y) + .34 * smooth(120, -50, y), lx = x + 5 * sin(y * .011); let d = smin(box((lx + 25) / t, y - 160, z / t, 29, 212, 25, 9), box((lx - 29) / t, y - 150, (z + 4) / t, 22, 236, 21, 8), 5);
    d = min(d, box(x + 38, y - 30, z - 6, 34, 78, 32, 10)); d = rough(d, x, y, z, 11, 25, 5); const hole = box(x - 3, y - 262, z, 22 + 3 * sin(y * .09), 38, 90, 17); return smax(d, -hole - (vn3(x * .08, y * .08, z * .05, 4) - .5) * 8, 5); } });
add('crowned', { size: [128, 400, 120], y0: -50, step: 2.3, kind: 'pillar', flora: 18,
  f(x, y, z) { const t = 1 - .16 * smooth(60, 300, y) + .35 * smooth(90, -50, y); let d = box(x / t, y - 125, z / t, 38, 178, 34, 12); d = min(d, box(x - 36, y - 40, z + 8, 20, 98, 24, 8)); d = rough(d, x, y, z, 23, 23, 5.5);
    d = smin(d, caps(x, y, z, [-19, 296, 4], [-21, 326, 5], 5, 8), 3); d = smin(d, caps(x, y, z, [-3, 296, -5], [-2, 338, -5], 4, 5), 3); return smin(d, caps(x, y, z, [16, 296, 3], [17, 328, 2], 8, 9.5), 3); } });
{ const r = rng(77), B = []; let y = -40, cx = 0, cz = 0; for (let i = 0; i < 9; i++) { const h = 24 + r() * 15, w = (i % 2 ? 15 : 25) * (1.25 - i * .05) + r() * 6; B.push([cx, y + h, cz, w, h + 4, w * (.8 + r() * .35)]); y += h * 2; cx += (r() - .5) * 17; cz += (r() - .5) * 13; }
  add('stack', { size: [120, 660, 112], y0: -50, step: 2.6, kind: 'pillar', flora: 14, f(x, y, z) { let d = 1e9; for (const b of B) if (abs(y - b[1]) < b[4] + 30) d = min(d, box(x - b[0], y - b[1], z - b[2], b[3], b[4], b[5], 9)); else d = min(d, abs(y - b[1]) - b[4]); return rough(d, x, y, z, 31, 17, 4.2); } }); }
add('mesa', { size: [224, 330, 200], y0: -50, step: 3, kind: 'pillar', gates: [{ c: [0, 96, 0], ax: 0, r: 25 }], flora: 30, bush: 26,
  f(x, y, z) { const t = 1 + .16 * smooth(110, 215, y) + .2 * smooth(60, -50, y); let d = box(x / t, y - 85, z / t, 66, 142, 56, 16); d = min(d, box(x + 30, y - 210, z - 10, 26, 46, 24, 9)); d = rough(d, x, y, z, 47, 30, 7); const tz = z - 12 * sin(x * .025); return smax(d, -(ell(1e-3, (y - 96) * .82, tz, 1, 28, 28) + (vn3(x * .06, y * .06, z * .06, 9) - .5) * 9), 6); } });
{ const N = [[0, 0, 13, 350], [30, 16, 10, 255], [-30, 10, 11, 285], [10, -32, 9, 215], [-20, -30, 8, 170], [44, -18, 8, 150]];
  add('needles', { size: [150, 430, 140], y0: -50, step: 2.35, kind: 'pillar', flora: 18, f(x, y, z) { let d = 1e9; for (const [a, b, r, h] of N) { const k = 1.45 - .6 * smooth(-50, h, y); const q = max(hypot(x - a - 5 * sin(y * .013 + a), z - b) - r * k, y - h); d = smin(d, q, 6); } return rough(d, x, y, z, 53, 14, 3.4); } }); }
add('mushroom', { size: [168, 330, 160], y0: -50, step: 2.6, kind: 'pillar', flora: 18, bush: 26, moss: .8,
  f(x, y, z) { const st = 17 - 6 * smooth(0, 190, y) + 20 * smooth(50, -50, y) + 14 * smooth(180, 226, y), X = x + 9 * sin(y * .016); let d = max(hypot(X, z) - st, y - 232); d = rough(d, x, y, z, 61, 15, 3.2); let c = ell(x - 2, y - 238, z, 66, 21, 60); c = smax(c, -(y - 226), 8); c = smin(c, ell(x + 18, y - 250, z - 8, 34, 14, 30), 8); return smin(d, rough(c, x, y, z, 62, 19, 2.6, .5), 7); } });
const island = (x, y, z, R, D, s, lump) => { const r = hypot(x * (1 + .12 * sin(s)), z), a = Math.atan2(z, x), w = R * (1 + .13 * sin(a * 3 + s) + .08 * sin(a * 5 + s * 2)), u = clamp(-y / D); const low = r - w * (1 - u ** .62) * (1 + .10 * sin(y * .11)), top = y - 5 * smooth(w, w * .3, r) - lump * vn3(x * .035, 0, z * .035, s) * smooth(w, w * .55, r); return smax(low * .75, top, 7); };
add('isle', { size: [226, 214, 212], y0: -142, step: 2.8, kind: 'isle', flora: 30, bush: 40, moss: 1, fall: [[70, 2, 34], [-62, 2, -44]],
  f(x, y, z) { let d = island(x, y, z, 86, 128, 1.7, 17); d = smin(d, box(x + 30, y - 22, z + 18, 14, 30, 13, 7), 7); d = smin(d, caps(x, y, z, [24, -30, 10], [31, -122, 14], 17, 3), 10); d = smin(d, caps(x, y, z, [-34, -26, -14], [-39, -92, -18], 14, 2.5), 10); return rough(d, x, y, z, 71, 21, 4.2, .7); } });
{ const arc = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; arc.push([-cos(a) * 37, sin(a) * 54 - 2, sin(a) * 5, 9.5 - 3 * sin(a)]); } const sw = swept(arc, 4);
  add('archisle', { size: [190, 184, 168], y0: -112, step: 2.4, kind: 'isle', gates: [{ c: [0, 25, 2], ax: 2, r: 23 }], flora: 16, bush: 26, moss: 1, fall: [[56, 0, 20]], f(x, y, z) { const d = island(x, y, z, 68, 98, 4.1, 5); return rough(smin(d, sw(x, y, z), 6), x, y, z, 83, 15, 3, .7); } }); }
{ const P = []; for (let i = 0; i <= 30; i++) { const u = i / 30, a = -.5 + u * 5.6, R = 62 * (1 - u * .66); P.push([cos(a) * R + 10, sin(a) * R + 4, (u - .5) * 34, 19 * (1 - u) ** .8 + 1.8]); } const sw = swept(P, 7);
  add('curl', { size: [186, 176, 98], y0: -86, step: 2.3, kind: 'isle', gates: [{ c: [12, 6, 0], ax: 2, r: 17 }], flora: 12, bush: 14, moss: .8, f: (x, y, z) => rough(sw(x, y, z), x, y, z, 91, 14, 2.7, .4) }); }
{ const P = []; for (let i = 0; i <= 18; i++) { const u = i / 18, a = PI * u; P.push([-cos(a) * 122, sin(a) ** .8 * 235 - 50, 14 * sin(a * 2), 28 - 12 * sin(a)]); } const sw = swept(P, 9);
  add('bridge', { size: [324, 280, 112], y0: -50, step: 3.2, kind: 'pillar', gates: [{ c: [0, 92, 0], ax: 2, r: 66 }], flora: 18, bush: 18, f: (x, y, z) => rough(sw(x, y, z), x, y, z, 97, 21, 4.8) }); }
add('ring', { size: [150, 150, 62], y0: -75, step: 2.1, kind: 'isle', gates: [{ c: [0, 0, 0], ax: 2, r: 33 }], flora: 9, bush: 9, moss: .7, f(x, y, z) { const a = Math.atan2(y, x), q = hypot(hypot(x, y) - 50, z * 1.05) - 13 - 4 * sin(a * 2 + 1); return rough(q, x, y, z, 101, 15, 3, .5); } });
add('shoal', { size: [264, 74, 224], y0: -18, step: 2.8, kind: 'low', flora: 13, bush: 46, moss: 1.2, f(x, y, z) { let d = ell(x, y + 6, z, 108, 15, 72); d = smin(d, ell(x - 52, y - 2, z + 34, 50, 13, 34), 8); d = smin(d, box(x + 34, y - 12, z - 6, 13, 26, 11, 5), 5); d = smin(d, caps(x, y, z, [18, 0, 24], [22, 33, 26], 9, 3), 6); d = smin(d, caps(x, y, z, [-66, 0, -20], [-72, 24, -24], 8, 3), 6); return rough(d, x, y, z, 107, 17, 2.6, 1.4); } });
{ const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * PI * 5.2, R = 46 - 26 * u; P.push([cos(a) * R, -45 + u * 300, sin(a) * R, 14 - 8.5 * u]); } const sw = swept(P, 5);
  add('helix', { size: [150, 340, 150], y0: -50, step: 2.35, kind: 'pillar', flora: 20, bush: 16, moss: .6, f(x, y, z) { const d = smin(hypot(x, z) - (15 - 7 * smooth(-50, 260, y)), 1e9, 1); return rough(smin(max(d, y - 268), sw(x, y, z), 6), x, y, z, 113, 12, 2.6, .4); } }); }
export const SHAPES = T;
export const SUN = (() => { const v = [-.84, .47, .10], l = hypot(...v); return v.map(a => a / l); })();
