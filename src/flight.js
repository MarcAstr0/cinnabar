// Gliding: height is speed. Steering sets a bank, bank turns. Pull all the way for a loop; Q and E roll.
import * as THREE from '../vendor/three.module.js';
import { clamp, smooth, lerp } from './noise.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), g = V(), Y = V(0, 1, 0), q = new THREE.Quaternion();
export class Flight {
  constructor(world) { this.world = world; this.reset(); }
  reset(x = 20, y = 205, z = 90, yaw = .02, sp = 34) { this.p = V(x, y, z); this.q = new THREE.Quaternion().setFromAxisAngle(Y, yaw); this.v = sp; this.f = V(0, 0, -1).applyQuaternion(this.q); this.u = V(0, 1, 0); this.r = V(1, 0, 0); this.w = V(); this.d = 99; this.beat = 0; this.spin = 0; this.spinLeft = 0; this.hit = 0; this.hitCool = 0; this.steer = V(); this.tuck = 0; this.g = 1; this.axes(); }
  axes() { this.f.set(0, 0, -1).applyQuaternion(this.q); this.u.set(0, 1, 0).applyQuaternion(this.q); this.r.set(1, 0, 0).applyQuaternion(this.q); }
  // i: {x, y: -1..1 (y up), flap, tuck, roll: -1|0|1}
  step(dt, i) {
    const k = 1 - Math.exp(-dt * 7), s = this.steer; s.x += (i.x - s.x) * k; s.y += (i.y - s.y) * k; this.tuck += ((i.tuck ? 1 : 0) - this.tuck) * (1 - Math.exp(-dt * 5)); this.axes();
    const { f, u, r, w } = this, bank = Math.atan2(r.y, u.y), lev = Math.sqrt(Math.max(0, 1 - f.y * f.y)), loop = smooth(.35, .8, Math.abs(s.y)) * (u.y < .25 || Math.abs(f.y) > .62 ? 1 : 0);
    // barrel roll: tap for one turn, hold for more
    if (i.roll && !this.spin) { this.spin = i.roll; this.spinLeft = Math.PI * 2; }
    let rr; if (this.spin) { const sp = 5.4 * smooth(0, .8, this.spinLeft) + .9; rr = -this.spin * sp; this.spinLeft -= sp * dt; if (this.spinLeft <= .25) { if (i.roll === this.spin) this.spinLeft += Math.PI * 2; else this.spin = 0; } }
    else { const want = -s.x * 1.22; let e = want - bank; e = Math.atan2(Math.sin(e), Math.cos(e)); rr = clamp(e * 3.4, -2.9, 2.9) * lev * (1 - loop) - s.x * 1.9 * (1 - lev * (1 - loop)); }
    const auth = smooth(6, 24, this.v) * lerp(1, .72, smooth(50, 100, this.v)); let pr = s.y * 1.42 * auth; if (this.v < 17) pr -= (1 - this.v / 17) * 1.3 * u.y;
    if (Math.abs(s.y) < .08 && !this.spin) pr += clamp(-f.y * .30, -.22, .22) * u.y * (1 - this.tuck);         // eases back to level
    if (this.tuck > .3 && f.y > -.86) pr -= .85 * this.tuck * Math.max(u.y, 0) * (1 - Math.abs(s.y) * (s.y > 0 ? 1 : 0));
    w.x += (pr - w.x) * (1 - Math.exp(-dt * 6)); w.z += (rr - w.z) * (1 - Math.exp(-dt * 8));
    const turn = this.spin ? 0 : -Math.sin(clamp(bank, -1.35, 1.35) * -1) * 0.98 * lev * (u.y > -.2 ? 1 : 0) * auth;
    // soft bounds: the mist lifts you, thin air lets you down
    const low = smooth(26, 4, this.p.y), high = smooth(820, 980, this.p.y); if (low && f.y < .15) w.x += low * 5 * dt * Math.sign(u.y || 1); if (high && f.y > -.1) w.x -= high * 3 * dt * Math.sign(u.y || 1);
    this.q.premultiply(q.setFromAxisAngle(Y, turn * dt)); this.q.multiply(q.setFromAxisAngle(a.set(1, 0, 0), w.x * dt)); this.q.multiply(q.setFromAxisAngle(a.set(0, 0, 1), w.z * dt)); this.q.normalize(); this.axes();
    // speed
    const T = this.tuck; let ac = -f.y * lerp(13, 21, T); const ex = this.v - 32; ac -= ex > 0 ? ex * lerp(.105, .035, T) : ex * .32 * (1 - T); if (i.flap) ac += 15 * smooth(74, 40, this.v); this.flapping = i.flap || (this.v < 27 && T < .3); if (this.d < 13) ac += 6 * (1 - this.d / 13);
    this.v = clamp(this.v + ac * dt, 7, 112); this.g = lerp(this.g, 1 + Math.abs(w.x) * this.v * .03, k);
    // move in small steps and slide along rock
    const n = Math.ceil(this.v * dt / 1.5), R = 2.1; this.hit = 0; this.hitCool -= dt;
    for (let j = 0; j < n; j++) { this.p.addScaledVector(f, this.v * dt / n); const d = this.world.sdf(this.p.x, this.p.y, this.p.z); if (d < R) { this.world.grad(this.p, g); if (!isFinite(g.x) || g.lengthSq() < .5) g.set(0, 1, 0); this.p.addScaledVector(g, R - d + .05); const into = -f.dot(g); if (into > 0) { b.copy(f).addScaledVector(g, into * 1.25).normalize(); q.setFromUnitVectors(f, b); this.q.premultiply(q).normalize(); this.axes(); this.hit = Math.max(this.hit, into); this.v *= 1 - into * .5; } } }
    if (this.p.y < 5) this.p.y = 5; this.d = this.world.sdf(this.p.x, this.p.y, this.p.z);
  }
}
// Follows the flight, stays outside the rock, lets the world turn over in a loop but not in a roll.
export class Chase {
  constructor(cam, world) { this.cam = cam; this.world = world; this.f = V(0, 0, -1); this.u = V(0, 1, 0); this.dist = 15; this.fov = 62; this.sh = 0; this.off = V(); }
  snap(F) { this.f.copy(F.f); this.u.copy(Y); this.step(1e-3, F); }
  step(dt, F) {
    const o = a.copy(this.f); this.f.lerp(F.f, 1 - Math.exp(-dt * 4.6)).normalize(); q.setFromUnitVectors(o, this.f); this.u.applyQuaternion(q);
    const lev = 1 - this.f.y * this.f.y; b.copy(this.u.y > -.15 ? Y : F.u); if (!F.spin && this.u.y > 0) b.addScaledVector(F.u, .42 * Math.max(F.u.y, 0)); b.addScaledVector(this.f, -b.dot(this.f)); if (b.lengthSq() > .02) this.u.lerp(b.normalize(), 1 - Math.exp(-dt * 3.2 * (.15 + lev))); this.u.addScaledVector(this.f, -this.u.dot(this.f)).normalize();
    const sp = smooth(28, 105, F.v); let D = 14.5 - sp * 2.5; const c = this.cam.position; let t = D, ok = D; for (t = 3; t < D; t += 1.2) { b.copy(F.p).addScaledVector(this.f, -t).addScaledVector(this.u, t * .27); if (this.world.sdf(b.x, b.y, b.z) < 1.6) { ok = Math.max(t - 1.5, 3.2); break; } }
    this.dist = ok < this.dist ? lerp(this.dist, ok, 1 - Math.exp(-dt * 14)) : lerp(this.dist, ok, 1 - Math.exp(-dt * 1.8)); this.sh = Math.max(0, this.sh - dt * 2.2);
    c.copy(F.p).addScaledVector(this.f, -this.dist).addScaledVector(this.u, this.dist * .27); if (c.y < 7) c.y = 7; this.cam.up.copy(this.u); b.copy(F.p).addScaledVector(this.f, 26).addScaledVector(this.u, 4.6); this.cam.lookAt(b);
    if (this.sh > 0) { this.cam.rotateZ(Math.sin(this.sh * 41) * this.sh * .02); this.cam.rotateX(Math.sin(this.sh * 33) * this.sh * .014); } this.fov = lerp(this.fov, 60 + 27 * sp, 1 - Math.exp(-dt * 3)); this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
  }
}
