// All sound is synthesised: wind, wings, and a slow tape-choir and twelve-string figure in 7/8 that opens up with speed.
const CH = [[40, 47, 56, 59, 63, 66], [38, 45, 54, 57, 61, 64], [33, 45, 52, 56, 59, 64], [35, 47, 54, 57, 62, 64], [36, 43, 52, 55, 59, 66], [42, 49, 52, 57, 61, 64]], PAT = [0, 2, 4, 3, 5, 2, 4, 1, 3, 5, 4, 2, 5, 3], hz = m => 440 * 2 ** ((m - 69) / 12);
export class Sound {
  constructor() { this.on = true; this.ready = false; }
  start() {
    if (this.ready) { this.c.resume(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination); this.m = g(0, comp); this.m.gain.linearRampToValueAtTime(this.on ? 2 : 0, c.currentTime + 2.5);
    const nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb;
    const noise = (type, f, q, v) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = g(v, this.m); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(a); s.start(0, Math.random() * 3); return { b, a }; };
    this.wind = noise('bandpass', 400, .7, 0); this.hiss = noise('highpass', 3200, .3, 0); this.rock = noise('lowpass', 260, 1.2, 0);
    // space: a long synthetic tail
    const ir = c.createBuffer(2, c.sampleRate * 3.6, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * t); d[i] = lp * (1 - t) ** 2.4; } } const rv = c.createConvolver(); rv.buffer = ir; rv.connect(g(.55, this.m)); this.wet = rv;
    this.pf = c.createBiquadFilter(); this.pf.type = 'lowpass'; this.pf.frequency.value = 700; this.pf.Q.value = .8; const pg = g(.5, this.m); this.pf.connect(pg); this.pf.connect(g(.5, rv)); this.pl = g(.5, this.m); this.pl.connect(g(.8, rv));
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 4.7; lg.gain.value = 5; lfo.connect(lg); lfo.start(); this.vib = lg; this.next = c.currentTime + .3; this.st = 0; this.ready = true;
  }
  mute() { this.on = !this.on; if (this.ready) this.m.gain.setTargetAtTime(this.on ? 2 : 0, this.c.currentTime, .1); return this.on; }
  tone(f, t, len, v, type, out, a = .005) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); return o; }
  pad(ch, t, len) { const c = this.c; for (const [i, n] of ch.entries()) for (const d of [-7, 6]) { const o = c.createOscillator(), g = c.createGain(); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = hz(n); o.detune.value = d; this.vib.connect(o.detune); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .026 : .075, t + 1.6); g.gain.setValueAtTime(i ? .026 : .075, t + len - .4); g.gain.linearRampToValueAtTime(0, t + len + 1.8); o.connect(g).connect(this.pf); o.start(t); o.stop(t + len + 2); } }
  frame(F, flapped, e) {
    if (!this.ready) return; const c = this.c, t = c.currentTime, s = Math.min(1, Math.max(0, (F.v - 14) / 85)), set = (p, v) => p.setTargetAtTime(v, t, .12);
    set(this.wind.a.gain, .05 + .34 * s * s); set(this.wind.b.frequency, 260 + 1100 * s + 160 * Math.sin(t * .7)); set(this.hiss.a.gain, .05 * s * s); const n = Math.max(0, 1 - F.d / 22); set(this.rock.a.gain, n * n * (.25 + s) * .8); set(this.rock.b.frequency, 180 + 500 * s); set(this.pf.frequency, 520 + 1900 * s + 700 * e);
    if (flapped) { const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = this.nb; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(160, t + .28); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .34); b.connect(f).connect(g).connect(this.m); b.start(t, Math.random() * 3, .4); }
    const q = 60 / 104 / 2; if (this.next < t - .3) this.next = t + .05; while (this.next < t + .25) { const i = this.st, bar = Math.floor(i / 7), ch = CH[Math.floor(bar / 4) % CH.length]; if (i % 28 === 0) this.pad(ch, this.next, q * 28); const p = PAT[i % 14]; if (i % 7 !== 6 || bar % 2) { const f = hz(ch[p] + 12); this.tone(f, this.next, 1.5, .05 + (i % 7 === 0 ? .03 : 0), 'triangle', this.pl); this.tone(f * 2.003, this.next + .008, .7, .018, 'sawtooth', this.pl); } if (i % 7 === 0 || i % 7 === 4) this.tone(hz(ch[0] - 12), this.next, 1.1, .11, 'triangle', this.pl, .02); this.next += q; this.st++; }
  }
  notes(list, v = .09) { if (!this.ready) return; const t = this.c.currentTime, ch = CH[Math.floor(this.st / 28) % CH.length]; list.forEach((n, i) => this.tone(hz(ch[n % 6] + 24 + 12 * Math.floor(n / 6)), t + i * .075, 1.3, v, 'sine', this.pl)); }
  thud(h) { if (!this.ready) return; const t = this.c.currentTime, o = this.tone(95, t, .35, .3 * h + .1, 'sine', this.m); o.frequency.exponentialRampToValueAtTime(38, t + .3); }
}
