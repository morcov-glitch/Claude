// Audio: a small piano-like synth + microphone note detection.

export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

let ctx = null;
export function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// ---------------------------------------------------------------- Synth
export class Synth {
  constructor() {
    this.volume = 0.5;
    this.master = null;
  }
  _ensure() {
    const c = getCtx();
    if (!this.master) {
      this.master = c.createGain();
      this.master.gain.value = this.volume;
      const comp = c.createDynamicsCompressor();
      this.master.connect(comp).connect(c.destination);
    }
    return c;
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  play(m, dur = 0.5, when = 0, vel = 0.8) {
    const c = this._ensure();
    const t = Math.max(c.currentTime, when || c.currentTime);
    const f = midiToFreq(m);
    const out = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(12000, f * 8), t);
    lp.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 3), t + 0.6);
    out.connect(lp).connect(this.master);
    const partials = [[1, 1, 'triangle'], [2, 0.35, 'sine'], [3, 0.12, 'sine'], [4, 0.06, 'sine']];
    const decay = Math.max(0.5, 2.6 - (m - 40) * 0.03);
    const release = t + Math.max(0.15, dur);
    for (const [mult, amp, type] of partials) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = f * mult * (1 + (mult - 1) * 0.0008);
      const g = c.createGain();
      const a = amp * vel * 0.3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + 0.005);
      g.gain.exponentialRampToValueAtTime(a * 0.25, t + decay * 0.5 / mult);
      g.gain.setTargetAtTime(0.0001, release, 0.12);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(release + 0.8);
    }
  }
  click(when, accent = false) {
    const c = this._ensure();
    const t = Math.max(c.currentTime, when);
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1800 : 1200;
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.06);
  }
}

// ---------------------------------------------------------------- Listener
// Detects (a) note onsets (attacks) and (b) whether given pitches are sounding.
// Pitch presence is checked with a harmonic-sum "salience" against the spectral
// noise floor, which works for chords when we know which notes to expect.
export class Listener {
  constructor() {
    this.running = false;
    this.sensitivity = 1.0;   // >1 = more sensitive
    this.onsetTimes = [];      // performance.now()/1000 timestamps
    this.level = 0;            // 0..1 input level for the meter
    this.lastOnset = -1;
  }

  async start() {
    if (this.running) return;
    const c = getCtx();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.src = c.createMediaStreamSource(this.stream);
    this.pitchAn = c.createAnalyser();
    this.pitchAn.fftSize = 8192;
    this.pitchAn.smoothingTimeConstant = 0;
    this.onsetAn = c.createAnalyser();
    this.onsetAn.fftSize = 2048;
    this.onsetAn.smoothingTimeConstant = 0;
    this.src.connect(this.pitchAn);
    this.src.connect(this.onsetAn);
    this.sr = c.sampleRate;
    this.binHz = this.sr / this.pitchAn.fftSize;
    this.specDb = new Float32Array(this.pitchAn.frequencyBinCount);
        this.oDb = new Float32Array(this.onsetAn.frequencyBinCount);
    this.oPrev = new Float32Array(this.onsetAn.frequencyBinCount).fill(-140);
    this.time = new Float32Array(this.onsetAn.fftSize);
    this.fluxMean = 0; this.fluxVar = 1; this.rmsSlow = 0;
    this.lastOnset = -1;
    this.running = true;
  }

  stop() {
    if (!this.running) return;
    this.stream.getTracks().forEach(t => t.stop());
    this.src.disconnect();
    this.running = false;
  }

  // Call once per animation frame.
  update(nowSec) {
    if (!this.running) return;
    // ---- level / onset (short window)
    this.onsetAn.getFloatTimeDomainData(this.time);
    let sum = 0;
    for (let i = 0; i < this.time.length; i++) sum += this.time[i] * this.time[i];
    const rms = Math.sqrt(sum / this.time.length);
    this.level = Math.min(1, rms * 8);

    this.onsetAn.getFloatFrequencyData(this.oDb);
    for (let i = 0; i < this.oDb.length; i++) { const v = this.oDb[i]; if (!(v > -160)) this.oDb[i] = -160; }
    const oBin = this.sr / this.onsetAn.fftSize;
    const lo = Math.floor(50 / oBin), hi = Math.min(this.oDb.length - 1, Math.ceil(5000 / oBin));
    let flux = 0;
    for (let i = lo; i <= hi; i++) {
      const d = this.oDb[i] - this.oPrev[i];
      if (d > 0 && this.oDb[i] > -95) flux += d;
      this.oPrev[i] = Math.max(this.oDb[i], -140);
    }
    flux /= (hi - lo + 1);
    const std = Math.sqrt(this.fluxVar);
    const k = 3.2 / this.sensitivity;
    const minFlux = 2.0 / this.sensitivity;
    const minRms = 0.004 / this.sensitivity;
    // a real attack makes the signal louder: ignore spectral changes while the
    // level falls (e.g. a key-release click or a note being cut off)
    this.rmsHist = this.rmsHist || [];
    this.rmsHist.push(rms);
    if (this.rmsHist.length > 6) this.rmsHist.shift();
    const rising = rms > Math.min(...this.rmsHist) * 1.08;
    const isOnset = flux > this.fluxMean + k * std && flux > minFlux && rms > minRms && rising &&
                    nowSec - this.lastOnset > 0.07;
    if (isOnset) {
      this.lastOnset = nowSec;
      this.onsetTimes.push(nowSec);
      if (this.onsetTimes.length > 50) this.onsetTimes.shift();
    }
    // update running stats (don't let onsets inflate them too much)
    const a = 0.05, fClamped = Math.min(flux, this.fluxMean + 4 * std + 0.5);
    const diff = fClamped - this.fluxMean;
    this.fluxMean += a * diff;
    this.fluxVar = (1 - a) * (this.fluxVar + a * diff * diff);
    this.lastFlux = flux; this.lastRms = rms;

    // ---- spectrum for pitch salience (long window)
    this.pitchAn.getFloatFrequencyData(this.specDb);
    const n = this.specDb.length;
    // digital silence comes back as -Infinity: clamp so later maths never yields NaN
    for (let i = 0; i < n; i++) { const v = this.specDb[i]; if (!(v > -160)) this.specDb[i] = -160; }
    // noise floor = median dB in 50..5000 Hz; also the loudest peak
    const b0 = Math.floor(50 / this.binHz), b1 = Math.min(n - 1, Math.floor(5000 / this.binHz));
    const sample = [];
    let mx = -200;
    for (let i = b0; i <= b1; i++) {
      if (i % 2 === 0) sample.push(this.specDb[i]);
      if (this.specDb[i] > mx) mx = this.specDb[i];
    }
    sample.sort((x, y) => x - y);
    this.floorDb = Math.max(sample[sample.length >> 1], -160);
    this.maxDb = mx - this.floorDb;
    // Background profile: per-bin level of steady sounds in the room (hum, fans,
    // amplifier noise). It is captured when listening starts (before anyone plays),
    // falls quickly and rises only very slowly (~1 min), so a constant hum is
    // background but notes, even ones repeated many times, are not absorbed.
    if (!this.bg || this.bg.length !== n) this.bg = Float32Array.from(this.specDb);
    const bg = this.bg, now = this.specDb;
    for (let i = 0; i < n; i++) {
      const d = now[i] - bg[i];
      // a steady sound's level (wobbling within 10 dB) is averaged over ~0.5 s;
      // big jumps (a piano attack) are absorbed only over ~1 min
      bg[i] += d * (d > 10 ? 0.0003 : 0.04);
    }
    this.salCache = new Map();
  }

  // dB above the noise floor of the strongest *local maximum* near freq (0 if none).
  // Requiring a real peak stops spectral leakage from a neighbouring note counting.
  _peak(freq, tolCents = 35) {
    const ratio = Math.pow(2, tolCents / 1200);
    const sp = this.specDb, last = sp.length - 2;
    const lo = Math.max(1, Math.floor(freq / ratio / this.binHz) - 1);
    const hi = Math.min(last, Math.ceil(freq * ratio / this.binHz) + 1);
    let best = -Infinity, bestI = 0;
    for (let i = lo; i <= hi; i++) {
      const a = sp[i - 1], b = sp[i], c = sp[i + 1];
      if (!(b >= a && b >= c) || b <= best) continue;
      // parabolic interpolation gives the peak's true frequency between bins;
      // it must lie within the tolerance (bins are ~6 Hz wide, a semitone at
      // 110 Hz is only ~6.5 Hz, so a whole-bin test would confuse neighbours)
      const den = a - 2 * b + c;
      const off = den < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / den)) : 0;
      const f = (i + off) * this.binHz;
      if (Math.abs(1200 * Math.log2(f / freq)) <= tolCents) { best = b; bestI = i; }
    }
    if (best === -Infinity) return 0;
    const ref = Math.max(this.floorDb, this.bg ? this.bg[bestI] + 6 : -200);
    return Math.max(0, best - ref);
  }

  // Harmonic salience of a MIDI note: weighted mean of harmonic peak heights (dB).
  salience(m) {
    if (this.salCache.has(m)) return this.salCache.get(m);
    const f = midiToFreq(m);
    let s = 0, wsum = 0;
    for (let h = 1; h <= 6; h++) {
      const fh = f * h;
      if (fh > 5000) break;
      // be lenient with very low fundamentals (small speakers barely produce them)
      const w = (f < 110 && h === 1) ? 0.3 : 1 / h;
      s += w * Math.min(30, this._peak(fh, h === 1 ? 40 : 30));
      wsum += w;
    }
    const v = s / wsum;
    this.salCache.set(m, v);
    return v;
  }

  // Is MIDI note m audibly sounding right now? `expected` = the notes we expect
  // (so a chord's own notes don't count against each other).
  isPresent(m, expected = new Set()) {
    if (!this.running) return false;
    const sens = this.sensitivity;
    if (this.lastRms < 0.0025 / sens) return false; // too quiet to be a piano note
    const s = this.salience(m);
    if (s < 9 / sens) return false;
    const f = midiToFreq(m);
    const fund = this._peak(f, 40), h2 = this._peak(2 * f, 30), h3 = this._peak(3 * f, 30);
    // Odd harmonics must be there: otherwise it's probably the note an octave up.
    if (f >= 140) { if (fund < 12 / sens) return false; }
    // low notes: speakers barely reproduce the fundamental, so use overtones. The odd
    // 3rd is required (rules out the octave above); the 2nd or 4th may carry the rest,
    // so a room hum masking one of them doesn't hide the note.
    else if (h3 < 9 / sens || Math.max(h2, fund, this._peak(4 * f, 30)) < 12 / sens) return false;
    // must not be far quieter than the loudest thing we hear
    if (Math.max(fund, h2, h3) < this.maxDb - 25) return false;
    // must beat its semitone neighbours (unless they're also expected)
    for (const nb of [m - 1, m + 1]) {
      if (!expected.has(nb) && this.salience(nb) >= s) return false;
    }
    // octave below: m's harmonics are all harmonics of (m-12). If (m-12)'s own
    // fundamental / 3rd harmonic are strong, the player pressed the lower note.
    // (Ignore frequencies that another expected chord note already explains.)
    const explained = (fq) => {
      for (const e of expected) {
        if (e === m) continue;
        const k = fq / midiToFreq(e), r = Math.round(k);
        if (r >= 1 && r <= 8 && Math.abs(1200 * Math.log2(k / r)) < 30) return true;
      }
      return false;
    };
    if (!expected.has(m - 12)) {
      const lowerOdd = Math.max(
        f / 2 >= 60 && !explained(f / 2) ? this._peak(f / 2, 40) : 0,
        !explained(f * 1.5) ? this._peak(f * 1.5, 30) : 0);
      if (lowerOdd >= 12 / sens && lowerOdd > fund - 18) return false;
    }
    return true;
  }

  // Blind detection for the mic test screen.
  detectAny(lo = 36, hi = 96, max = 4) {
    if (!this.running) return [];
    const cands = [];
    for (let m = lo; m <= hi; m++) {
      const s = this.salience(m);
      if (s >= 9 / this.sensitivity && s >= this.salience(m - 1) && s >= this.salience(m + 1)) cands.push([m, s]);
    }
    cands.sort((a, b) => b[1] - a[1]);
    const strong = cands.filter(([m]) => this.isPresent(m)).slice(0, max + 3).map(([m]) => m).sort((a, b) => a - b);
    // in blind mode we can't tell an octave/twelfth from a harmonic: keep the lowest
    const picked = [];
    for (const m of strong) {
      if (picked.some(p => [12, 19, 24, 28, 31, 36].includes(m - p))) continue;
      picked.push({ m });
      if (picked.length >= max) break;
    }
    return picked.map(p => p.m).sort((a, b) => a - b);
  }
}
