// Seeded noise. Shared by the mesh workers and the game.
export const h1 = (a, b = 0, c = 0, d = 0) => { let h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 2147483647 + (d | 0) * 1274126177 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export function vn3(x, y, z, s = 0) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = lerp(lerp(h1(i, j, k, s), h1(i + 1, j, k, s), u), lerp(h1(i, j + 1, k, s), h1(i + 1, j + 1, k, s), u), v), b = lerp(lerp(h1(i, j, k + 1, s), h1(i + 1, j, k + 1, s), u), lerp(h1(i, j + 1, k + 1, s), h1(i + 1, j + 1, k + 1, s), u), v); return lerp(a, b, w); }
export function vn2(x, y, s = 0) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h1(i, j, s), h1(i + 1, j, s), u), lerp(h1(i, j + 1, s), h1(i + 1, j + 1, s), u), v); }
// 2D cellular: out[0] distance to the border, out[1], out[2] cell id
export function cell2(x, y, s, out) { const i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9, a = 0, b = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const X = i + p, Y = j + q, dx = X + .15 + .7 * h1(X, Y, s) - x, dy = Y + .15 + .7 * h1(X, Y, s + 7) - y, d = dx * dx + dy * dy; if (d < f1) { f2 = f1; f1 = d; a = X; b = Y; } else if (d < f2) f2 = d; }
  out[0] = Math.sqrt(f2) - Math.sqrt(f1); out[1] = a; out[2] = b; return out; }
