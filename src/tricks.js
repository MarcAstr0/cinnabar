// Style: chain different things for a bigger multiplier. Nothing kills you; touching rock ends the chain.
import { clamp } from './noise.js';
export class Tricks {
  constructor(on) { this.on = on; this.best = +(load('cinnabar.best') || 0); this.total = 0; this.arches = 0; this.clear(); this.loop = 0; this.air = 0; this.skim = 0; this.prev = new Map(); this.used = new Map(); this.t = 0; }
  clear() { this.pts = 0; this.kinds = new Set(); this.n = 0; this.left = 0; }
  get mult() { return Math.min(1 + (this.kinds.size - 1) * .5 + (this.n - 1) * .25, 12); }
  add(kind, name, pts) { this.pts += pts; this.kinds.add(kind); this.n++; this.left = 5; this.on('trick', { kind, name, pts: Math.round(pts), mult: this.mult }); }
  bank() { if (this.n) { const s = Math.round(this.pts * this.mult); this.total += s; const rec = s > this.best; if (rec) { this.best = s; save('cinnabar.best', s); } this.on('bank', { s, rec }); } this.clear(); }
  step(dt, F, world) {
    this.t += dt; if (F.hit > .22 && F.hitCool < 0) { F.hitCool = .8; this.on('hit', { hard: F.hit }); if (F.hit > .4) { if (this.n) this.on('lost', {}); this.clear(); } }
    // loop: pitch summed while pulling
    if (Math.abs(F.w.x) > .45 && !F.spin) { if (Math.sign(F.w.x) !== Math.sign(this.loop)) this.loop = 0; this.loop += F.w.x * dt; if (Math.abs(this.loop) > 5.9) { this.add('loop', this.loop > 0 ? 'Loop' : 'Outside loop', this.loop > 0 ? 400 : 700); this.loop = 0; } } else this.loop *= Math.exp(-dt * 2);
    if (F.spin) { this.roll = (this.roll || 0) + Math.abs(F.w.z) * dt; if (this.roll > 5) { this.roll -= 6.283; this.add('roll', F.d < 16 ? 'Roll along the rock' : 'Roll', F.d < 16 ? 350 : 150); } } else this.roll = 0;
    // skimming rock
    if (F.d < 9 && F.v > 20 && F.hitCool < 0) { this.skim += dt; this.skimPts = (this.skimPts || 0) + dt * (10 - F.d) * F.v * .55; this.left = Math.max(this.left, 2.5); } else if (this.skim > 0) { this.gap = (this.gap || 0) + dt; if (this.gap > .35 || F.hitCool > 0) { if (this.skim > .45 && F.hitCool < 0) this.add('skim', this.skim > 2 ? 'Long skim' : 'Skim', this.skimPts); this.skim = 0; this.skimPts = 0; this.gap = 0; } }
    if (F.p.y < 30 && F.v > 45) { this.mist = (this.mist || 0) + dt; if (this.mist > 1.6) { this.mist = -2; this.add('mist', 'Mist run', 300); } } else if (F.p.y > 40) this.mist = 0;
    if (F.f.y < -.45 && F.v > 55) { this.drop ??= F.p.y; if (!this.dived && this.drop - F.p.y > 130) { this.dived = 1; this.add('dive', 'Long dive', 350); } } else { this.drop = undefined; this.dived = 0; }
    // arches
    world.gates((k, x, y, z, ax, az, r, shape) => { const dx = F.p.x - x, dy = F.p.y - y, dz = F.p.z - z, s = dx * ax + dz * az, o = this.prev.get(k); this.prev.set(k, s); if (o === undefined || Math.sign(o) === Math.sign(s) || Math.abs(s) > 12) return; const off = Math.hypot(dx * az - dz * ax, dy) / r; if (off < 1.25 && !(this.t - this.used.get(k) < 4)) { this.used.set(k, this.t); this.arches++; this.add('arch', { window: 'Through the window', bridge: 'Under the bridge', mesa: 'Through the mountain', ring: 'Through the ring', curl: 'Through the curl', archisle: 'Under the arch' }[shape], 500 + 300 * clamp(1 - off)); } }); if (this.prev.size > 400) this.prev.clear();
    if (this.n) { this.left -= dt; if (this.left <= 0) this.bank(); }
  }
}
export function load(k) { try { return localStorage.getItem(k); } catch { return null; } }
export function save(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
