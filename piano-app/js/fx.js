// Cute sound effects (synthesised, no audio files) and a particle overlay.
import { getCtx } from './audio.js';

// ---------------------------------------------------------------- sound effects
// Two output buses:
//  - "full": normal range, used in menus / results when the mic isn't scoring.
//  - "safe": steep high-pass above ~5.5 kHz, used while the mic is listening, so the
//    note detector (which only looks below 5 kHz) never hears the app's own effects.
export class Sfx {
  constructor() {
    this.enabled = true;
    this.volume = 0.6;
    this.safeMode = false;
    this._buses = null;
  }
  _init() {
    const c = getCtx();
    if (!this._buses) {
      const master = c.createGain();
      master.gain.value = this.volume;
      master.connect(c.destination);
      const full = c.createGain();
      full.connect(master);
      const safe = c.createGain();
      safe.gain.value = 1.6;
      let node = safe;
      for (let i = 0; i < 3; i++) {
        const hp = c.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 5600; hp.Q.value = 0.7;
        node.connect(hp); node = hp;
      }
      node.connect(master);
      this._buses = { master, full, safe };
    }
    return c;
  }
  _bus(forceSafe) { return (forceSafe || this.safeMode) ? this._buses.safe : this._buses.full; }

  // one enveloped oscillator
  _tone({ f, f2, type = 'sine', t = 0, dur = 0.15, gain = 0.3, attack = 0.004, safe = false }) {
    if (!this.enabled) return;
    const c = this._init();
    const t0 = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this._bus(safe));
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // little bell: fundamental + inharmonic partial
  _bell(f, t = 0, gain = 0.22, dur = 0.7) {
    this._tone({ f, t, dur, gain });
    this._tone({ f: f * 2.76, t, dur: dur * 0.5, gain: gain * 0.35 });
    this._tone({ f: f * 5.4, t, dur: dur * 0.25, gain: gain * 0.12 });
  }
  _noise({ t = 0, dur = 0.3, from = 400, to = 4000, gain = 0.2, q = 1.2 }) {
    if (!this.enabled) return;
    const c = this._init();
    const t0 = c.currentTime + t;
    const len = Math.ceil(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(from, t0);
    bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp).connect(g).connect(this._bus(false));
    src.start(t0); src.stop(t0 + dur);
  }

  // ---- menu sounds (full range)
  pop()    { if (this.safeMode) return this.tick(); this._tone({ f: 520, f2: 1250, dur: 0.09, gain: 0.25 }); }
  tap()    { if (this.safeMode) return this.tick(); this._tone({ f: 1500, f2: 900, dur: 0.05, gain: 0.12, type: 'triangle' }); }
  toggle(on) {
    if (this.safeMode) return this.tick();
    this._tone({ f: on ? 700 : 900, f2: on ? 1100 : 600, dur: 0.08, gain: 0.18 });
  }
  whoosh() { if (!this.safeMode) this._noise({ dur: 0.28, from: 500, to: 5000, gain: 0.12 }); }
  open()   { if (this.safeMode) return; this._bell(880, 0, 0.14, 0.4); this._bell(1318.5, 0.07, 0.14, 0.5); }
  success() { [1046.5, 1318.5, 1568].forEach((f, i) => this._bell(f, i * 0.08, 0.16, 0.6)); }
  boop()   { this._tone({ f: 420, f2: 180, dur: 0.22, gain: 0.25, type: 'triangle' }); }
  star(i)  { this._bell([1046.5, 1318.5, 1568][i] || 2093, 0, 0.24, 0.9); this.sparkle(0.05, 6); }
  fanfare(stars) {
    const seq = stars >= 3 ? [523, 659, 784, 1046.5, 784, 1046.5, 1318.5] :
                stars >= 1 ? [523, 659, 784, 1046.5] : [523, 494, 466];
    seq.forEach((f, i) => this._bell(f, i * 0.11, 0.18, i === seq.length - 1 ? 1.2 : 0.4));
    if (stars >= 3) this._noise({ t: 0.6, dur: 0.6, from: 3000, to: 9000, gain: 0.06, q: 0.6 });
  }
  hello() { [784, 988, 1175].forEach((f, i) => this._tone({ f, f2: f * 1.06, t: i * 0.09, dur: 0.12, gain: 0.12 })); }

  // ---- in-play sounds (always high band, safe for the microphone)
  tick()   { this._tone({ f: 7000, f2: 6200, dur: 0.04, gain: 0.25, safe: true }); }
  sparkle(t = 0, n = 4, base = 6200) {
    for (let i = 0; i < n; i++) {
      const f = base * Math.pow(2, (Math.random() * 10) / 12);
      this._tone({ f, t: t + i * 0.035, dur: 0.09, gain: 0.22, safe: true });
    }
  }
  hit(streak = 0) {
    // rising chime as the streak grows (pentatonic steps, all above 5.6 kHz)
    const steps = [0, 2, 4, 7, 9, 12, 14, 16];
    const f = 5900 * Math.pow(2, steps[Math.min(streak, steps.length - 1)] / 12);
    this._tone({ f, dur: 0.16, gain: 0.3, safe: true });
    this._tone({ f: f * 1.5, t: 0.04, dur: 0.12, gain: 0.16, safe: true });
  }
  miss() {
    this._tone({ f: 7600, f2: 5900, dur: 0.18, gain: 0.28, type: 'triangle', safe: true });
    this._tone({ f: 6900, f2: 5800, t: 0.1, dur: 0.18, gain: 0.2, type: 'triangle', safe: true });
  }
  combo(level) {
    const notes = [6000, 6735, 7550, 8990, 10090].slice(0, 3 + Math.min(level, 2));
    notes.forEach((f, i) => this._tone({ f, t: i * 0.06, dur: 0.14, gain: 0.26, safe: true }));
  }
  count(go = false) { this._tone({ f: go ? 8400 : 6300, dur: go ? 0.25 : 0.1, gain: 0.3, safe: true }); }
}

// ---------------------------------------------------------------- particles
const TAU = Math.PI * 2;
export class Fx {
  constructor(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.ps = [];
    this.running = false;
    this.reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize);
  }
  _add(p) {
    if (this.reduced && p.kind !== 'text') return;
    if (this.ps.length > 600) this.ps.shift();
    this.ps.push(p);
    if (!this.running) { this.running = true; this._last = performance.now(); requestAnimationFrame(() => this._frame()); }
  }
  burst(x, y, { color = '#fff', count = 16, speed = 260, kinds = ['spark', 'star'], up = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65);
      const kind = kinds[i % kinds.length];
      this._add({
        kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g: kind === 'note' ? -60 : 420,
        life: 0, max: 0.5 + Math.random() * 0.5, size: kind === 'note' ? 16 + Math.random() * 10 : 3 + Math.random() * 4,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, color,
        glyph: ['♪', '♫', '♩', '♬'][i % 4],
      });
    }
  }
  ring(x, y, color = '#fff', r = 40) {
    this._add({ kind: 'ring', x, y, life: 0, max: 0.45, size: r, color });
  }
  text(x, y, str, color = '#fff', size = 30) {
    this._add({ kind: 'text', x, y, vy: -70, life: 0, max: 0.9, size, color, str });
  }
  hearts(x, y, n = 5) {
    for (let i = 0; i < n; i++) {
      this._add({ kind: 'heart', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 60, vy: -90 - Math.random() * 60, g: -10,
        life: 0, max: 1 + Math.random() * 0.5, size: 12 + Math.random() * 8, rot: 0, vr: 0, color: '#ff6fa5' });
    }
  }
  confetti(n = 120) {
    const cols = ['#3fb4ff', '#ffa53f', '#46e08a', '#ff6fa5', '#ffd23f', '#b48cff'];
    for (let i = 0; i < n; i++) {
      this._add({ kind: 'confetti', x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5,
        vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 120, g: 60, life: 0, max: 3.5 + Math.random() * 1.5,
        size: 6 + Math.random() * 6, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12,
        color: cols[i % cols.length], wob: Math.random() * TAU });
    }
  }
  _frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    const g = this.g;
    g.clearRect(0, 0, innerWidth, innerHeight);
    this.ps = this.ps.filter(p => (p.life += dt) < p.max);
    for (const p of this.ps) {
      const k = p.life / p.max, alpha = 1 - k * k;
      if (p.vx !== undefined) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      else if (p.vy) p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      g.globalAlpha = Math.max(0, alpha);
      g.fillStyle = p.color; g.strokeStyle = p.color;
      switch (p.kind) {
        case 'spark': {
          const r = p.size * (1 - k * 0.6);
          const grd = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
          grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.25, p.color); grd.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, r * 3, 0, TAU); g.fill();
          break;
        }
        case 'star': {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          const r = p.size * 1.6 * (1 - k * 0.5);
          g.beginPath();
          for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = i * Math.PI / 5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          g.closePath(); g.fill(); g.restore();
          break;
        }
        case 'note': case 'heart': {
          g.save(); g.translate(p.x, p.y); g.rotate(p.kind === 'note' ? Math.sin(p.life * 6) * 0.3 : 0);
          g.font = `${p.size}px -apple-system, "Apple Color Emoji", system-ui, sans-serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(p.kind === 'heart' ? '♥' : p.glyph, 0, 0); g.restore();
          break;
        }
        case 'ring': {
          g.lineWidth = 4 * (1 - k);
          g.beginPath(); g.arc(p.x, p.y, p.size * (0.3 + k * 1.2), 0, TAU); g.stroke();
          break;
        }
        case 'confetti': {
          p.wob += dt * 6; p.x += Math.sin(p.wob) * 0.8;
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.scale(1, Math.abs(Math.cos(p.wob)) * 0.8 + 0.2);
          g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore();
          break;
        }
        case 'text': {
          const s = k < 0.15 ? 0.4 + (k / 0.15) * 0.8 : k < 0.25 ? 1.2 - (k - 0.15) * 2 : 1;
          g.save(); g.translate(p.x, p.y); g.scale(s, s);
          g.font = `900 ${p.size}px -apple-system, system-ui, sans-serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineWidth = 6; g.strokeStyle = 'rgba(10,12,20,0.75)'; g.strokeText(p.str, 0, 0);
          g.fillText(p.str, 0, 0); g.restore();
          break;
        }
      }
    }
    g.globalAlpha = 1;
    if (this.ps.length) requestAnimationFrame(() => this._frame());
    else this.running = false;
  }
}
