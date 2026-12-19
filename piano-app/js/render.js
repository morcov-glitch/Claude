// Canvas rendering: keyboard, falling notes, scrolling grand staff.

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const IS_BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
export const isBlack = (m) => IS_BLACK[((m % 12) + 12) % 12] === 1;
export const noteName = (m, withOct = false) =>
  NAMES[((m % 12) + 12) % 12] + (withOct ? (Math.floor(m / 12) - 1) : '');

export const COLORS = {
  bg: '#12141c',
  R: '#3fb4ff',
  L: '#ffa53f',
  hit: '#46e08a',
  miss: '#ff5a6e',
  grid: 'rgba(255,255,255,0.06)',
  bar: 'rgba(255,255,255,0.14)',
  text: '#e8ecf4',
  dim: '#8a93a8',
};

// ---------------------------------------------------------------- keyboard geometry
export function keyboardRange(notes) {
  let lo = 60, hi = 71;
  if (notes.length) {
    lo = Math.min(...notes.map(n => n.m));
    hi = Math.max(...notes.map(n => n.m));
  }
  lo = Math.floor(lo / 12) * 12;        // down to C
  hi = Math.ceil((hi + 1) / 12) * 12 - 1; // up to B
  while (hi - lo < 35) { if (lo > 24) lo -= 12; if (hi - lo < 35) hi += 12; }
  return [Math.max(21, lo), Math.min(108, hi)];
}

export function keyLayout(lo, hi, x0, width) {
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const ww = width / whites.length;
  const keys = new Map();
  whites.forEach((m, i) => keys.set(m, { x: x0 + i * ww, w: ww, black: false }));
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const left = keys.get(m - 1);
    if (!left) continue;
    const bw = ww * 0.6;
    keys.set(m, { x: left.x + ww - bw / 2, w: bw, black: true });
  }
  return { keys, ww, lo, hi };
}

function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// state: { target: Map(m -> hand), flash: Map(m -> {color, until}), showNames }
// opts: { beams: height of light beams above target keys (falling view) }
export function drawKeyboard(g, layout, y, h, state, now, opts = {}) {
  const { keys } = layout;
  const pulse = 0.55 + 0.45 * Math.sin(now * 7);
  const pressedOf = (m) => { const f = state.flash.get(m); return f && f.until > now ? f : null; };

  // light beams rising from keys you should press next
  if (opts.beams) {
    for (const [m, hand] of state.target) {
      const k = keys.get(m); if (!k) continue;
      const grd = g.createLinearGradient(0, y, 0, y - opts.beams);
      const c = COLORS[hand];
      grd.addColorStop(0, hexA(c, 0.32 + 0.18 * pulse)); grd.addColorStop(1, hexA(c, 0));
      g.fillStyle = grd;
      g.fillRect(k.x + 2, y - opts.beams, k.w - 4, opts.beams);
    }
  }
  // key bed
  g.fillStyle = '#0b0d12';
  g.fillRect(keys.get(layout.lo).x - 2, y - 6, layout.ww * [...keys.values()].filter(k => !k.black).length + 4, h + 8);

  // whites
  for (const [m, k] of keys) {
    if (k.black) continue;
    const pr = pressedOf(m), tgt = state.target.get(m);
    const dy = pr ? 3 : 0;
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, pr ? '#d9dce6' : '#e7e9f0');
    g.fillStyle = grd;
    roundRect(g, k.x + 1, y + dy, k.w - 2, h - dy, 6);
    g.fill();
    if (tgt || pr) {
      g.globalAlpha = pr ? 0.95 : 0.55 + 0.4 * pulse;
      g.fillStyle = pr ? pr.color : COLORS[tgt];
      roundRect(g, k.x + 1, y + dy, k.w - 2, h - dy, 6);
      g.fill();
      g.globalAlpha = 1;
    }
    // bottom lip
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(k.x + 2, y + h - 5, k.w - 4, 5);
    if (state.showNames || m % 12 === 0) {
      g.fillStyle = (tgt || pr) ? '#0b0d12' : '#9aa1b2';
      g.font = `${(tgt || pr) ? '700 ' : ''}${Math.max(9, Math.min(14, k.w * 0.38))}px -apple-system, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText(state.showNames ? noteName(m) + (m % 12 === 0 ? Math.floor(m / 12) - 1 : '') : 'C' + (Math.floor(m / 12) - 1),
        k.x + k.w / 2, y + h - 10 + dy);
    }
  }
  // blacks
  for (const [m, k] of keys) {
    if (!k.black) continue;
    const pr = pressedOf(m), tgt = state.target.get(m);
    const dy = pr ? 2 : 0, bh = h * 0.62;
    const grd = g.createLinearGradient(0, y, 0, y + bh);
    grd.addColorStop(0, '#2a2e3a'); grd.addColorStop(1, '#14161d');
    g.fillStyle = grd;
    roundRect(g, k.x, y - 2 + dy, k.w, bh, 4);
    g.fill();
    if (tgt || pr) {
      g.globalAlpha = pr ? 0.95 : 0.6 + 0.4 * pulse;
      g.fillStyle = pr ? pr.color : COLORS[tgt];
      roundRect(g, k.x, y - 2 + dy, k.w, bh, 4);
      g.fill();
      g.globalAlpha = 1;
    } else {
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(k.x + 3, y + 2, k.w - 6, 3);
    }
    if ((tgt || pr) && state.showNames) {
      g.fillStyle = '#0b0d12';
      g.font = `700 ${Math.max(8, k.w * 0.45)}px -apple-system, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText(noteName(m), k.x + k.w / 2, y + bh - 8 + dy);
    }
  }
  // glowing felt strip
  const x0 = keys.get(layout.lo).x, wAll = layout.ww * [...keys.values()].filter(k => !k.black).length;
  const strip = g.createLinearGradient(x0, 0, x0 + wAll, 0);
  strip.addColorStop(0, '#ff6fa5'); strip.addColorStop(0.5, '#b48cff'); strip.addColorStop(1, '#3fb4ff');
  g.fillStyle = strip;
  g.fillRect(x0, y - 5, wAll, 3);
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v + (255 - v) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// twinkling background stars (fixed positions, generated once)
const STARS = Array.from({ length: 70 }, (_, i) => ({
  x: (Math.sin(i * 12.9898) * 43758.5453) % 1, y: (Math.sin(i * 78.233) * 12345.678) % 1,
  r: 0.6 + ((i * 7) % 5) * 0.35, ph: i * 1.7, sp: 0.6 + (i % 4) * 0.35,
})).map(s => ({ ...s, x: Math.abs(s.x), y: Math.abs(s.y) }));

// ---------------------------------------------------------------- falling notes
// view: { songTime, pxPerSec, hitY, activeHands:Set, noteState, hitAt: Map(idx -> time), now, showNames, song }
export function drawFalling(g, W, H, layout, view) {
  const { songTime, pxPerSec, hitY, song } = view;
  const now = view.now || 0;
  const bg = g.createLinearGradient(0, 0, 0, hitY);
  bg.addColorStop(0, '#0d0f1a'); bg.addColorStop(0.6, '#161a2e'); bg.addColorStop(1, '#221d3a');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // stars drift slowly downward with the music
  for (const s of STARS) {
    const y = ((s.y * hitY + songTime * 12 * s.sp) % hitY + hitY) % hitY;
    g.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(now * 2 * s.sp + s.ph));
    g.fillStyle = '#cfd8ff';
    g.beginPath(); g.arc(s.x * W, y, s.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // octave guide lines
  for (const [m, k] of layout.keys) {
    if (m % 12 === 0 || m % 12 === 5) {
      g.fillStyle = m % 12 === 0 ? 'rgba(255,255,255,0.08)' : COLORS.grid;
      g.fillRect(k.x, 0, 1, hitY);
    }
  }
  // bar lines
  if (song.beatSec) {
    const barSec = song.beatSec * song.beatsPerBar;
    const startBar = Math.floor((songTime - song.pickupSec) / barSec) - 1;
    for (let b = startBar; ; b++) {
      const t = song.pickupSec + b * barSec;
      const y = hitY - (t - songTime) * pxPerSec;
      if (y < 0) break;
      if (y > hitY || t < 0) continue;
      g.fillStyle = COLORS.bar;
      g.fillRect(0, y, W, 1);
    }
  }
  // notes
  const horizon = hitY / pxPerSec;
  g.save();
  g.beginPath(); g.rect(0, 0, W, hitY + 2); g.clip();
  song.notes.forEach((n, i) => {
    if (n.t > songTime + horizon + 0.2 || n.t + n.d < songTime - 0.5) return;
    const k = layout.keys.get(n.m);
    if (!k) return;
    let y1 = hitY - (n.t - songTime) * pxPerSec;
    const y0 = hitY - (n.t + n.d - songTime) * pxPerSec;
    const active = view.activeHands.has(n.h);
    const st = view.noteState.get(i);
    let color = COLORS[n.h];
    if (st === 'hit') color = COLORS.hit;
    else if (st === 'miss') color = COLORS.miss;
    const pad = k.black ? 1 : 3;
    let x = k.x + pad, w = k.w - pad * 2;
    // hit notes "pop": swell briefly
    const at = view.hitAt && view.hitAt.get(i);
    if (at) { const e = Math.exp(-(now - at) * 9); x -= e * 5; w += e * 10; }
    // a miss wobbles
    if (st === 'miss') x += Math.sin(now * 40) * 2 * Math.max(0, 1 - (songTime - n.t));
    const hgt = Math.max(10, y1 - y0);
    g.globalAlpha = active ? 1 : 0.25;
    const near = active && y1 > hitY - 60 && y0 < hitY;
    if (near || at) { g.shadowColor = color; g.shadowBlur = 18; }
    const grd = g.createLinearGradient(0, y0, 0, y0 + hgt);
    grd.addColorStop(0, lighten(color, 0.35)); grd.addColorStop(1, color);
    g.fillStyle = grd;
    roundRect(g, x, y0, w, hgt, Math.min(9, w / 2));
    g.fill();
    g.shadowBlur = 0;
    // glossy highlight
    g.fillStyle = 'rgba(255,255,255,0.28)';
    roundRect(g, x + 3, y0 + 3, Math.max(2, w * 0.22), Math.max(4, hgt - 6), 3);
    g.fill();
    if (active && view.showNames && hgt > 18) {
      g.fillStyle = '#0b0d12';
      g.font = `800 ${Math.max(9, Math.min(15, k.w * 0.5))}px -apple-system, system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText(noteName(n.m), k.x + k.w / 2, y0 + hgt - 7);
    }
    g.globalAlpha = 1;
  });
  g.restore();
  // glowing hit line
  const glow = g.createLinearGradient(0, hitY - 14, 0, hitY + 2);
  glow.addColorStop(0, 'rgba(180,140,255,0)'); glow.addColorStop(1, `rgba(180,140,255,${0.35 + 0.15 * Math.sin(now * 3)})`);
  g.fillStyle = glow;
  g.fillRect(0, hitY - 14, W, 16);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(0, hitY - 1, W, 2);
}

// ---------------------------------------------------------------- sheet music
const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // diatonic step for each pitch class (sharps)
const diatonic = (m) => (Math.floor(m / 12) - 1) * 7 + STEP[((m % 12) + 12) % 12];
const TREBLE_BOTTOM = diatonic(64); // E4
const BASS_BOTTOM = diatonic(43);   // G2

export function drawSheet(g, W, H, view) {
  const { songTime, song } = view;
  const paper = g.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, '#fffdf7'); paper.addColorStop(1, '#f3eee2');
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  const sp = Math.min(20, H / 17);   // staff line spacing
  const half = sp / 2;
  const trebleBottomY = H / 2 - 1.75 * sp; // centres the grand staff vertically
  const bassTopY = trebleBottomY + sp * 3.5;
  const bassBottomY = bassTopY + sp * 4;
  const x0 = 70;
  const playX = Math.max(180, W * 0.28);
  const pxPerSec = view.sheetPxPerSec;

  const yFor = (m) => {
    const d = diatonic(m);
    return m >= 60 ? trebleBottomY - (d - TREBLE_BOTTOM) * half : bassBottomY - (d - BASS_BOTTOM) * half;
  };

  // staff lines
  g.strokeStyle = '#2a2a2a';
  g.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    for (const base of [trebleBottomY, bassBottomY]) {
      g.beginPath(); g.moveTo(10, base - i * sp); g.lineTo(W - 10, base - i * sp); g.stroke();
    }
  }
  g.beginPath(); g.moveTo(10, trebleBottomY - 4 * sp); g.lineTo(10, bassBottomY); g.stroke();
  // clefs
  g.fillStyle = '#1a1a1a';
  g.textAlign = 'left';
  g.font = `${sp * 6.2}px "Apple Symbols","Noto Music","Segoe UI Symbol",serif`;
  g.fillText('𝄞', 14, trebleBottomY + sp * 1.1);
  g.font = `${sp * 3.4}px "Apple Symbols","Noto Music","Segoe UI Symbol",serif`;
  g.fillText('𝄢', 16, bassBottomY - sp * 0.9);

  g.save();
  g.beginPath(); g.rect(x0, 0, W - x0, H); g.clip();

  // bar lines
  if (song.beatSec) {
    const barSec = song.beatSec * song.beatsPerBar;
    const startBar = Math.floor((songTime - song.pickupSec - (playX - x0) / pxPerSec) / barSec);
    for (let b = startBar; ; b++) {
      const t = song.pickupSec + b * barSec;
      const x = playX + (t - songTime) * pxPerSec - 12;
      if (x > W) break;
      if (t < 0 || x < x0) continue;
      g.strokeStyle = '#555';
      g.beginPath(); g.moveTo(x, trebleBottomY - 4 * sp); g.lineTo(x, bassBottomY); g.stroke();
    }
  }

  // playhead
  const ph = 0.16 + 0.06 * Math.sin((view.now || 0) * 4);
  const phg = g.createLinearGradient(playX - 16, 0, playX + 16, 0);
  phg.addColorStop(0, 'rgba(180,140,255,0)'); phg.addColorStop(0.5, `rgba(120,150,255,${ph * 2})`); phg.addColorStop(1, 'rgba(180,140,255,0)');
  g.fillStyle = phg;
  g.fillRect(playX - 16, trebleBottomY - 7 * sp, 32, bassBottomY - trebleBottomY + 10 * sp);

  song.notes.forEach((n, i) => {
    const x = playX + (n.t - songTime) * pxPerSec;
    const len = n.d * pxPerSec;
    if (x + len < x0 - 20 || x > W + 20) return;
    const y = yFor(n.m);
    const active = view.activeHands.has(n.h);
    const st = view.noteState.get(i);
    let color = n.h === 'R' ? '#1673b8' : '#c46a0a';
    if (st === 'hit') color = '#1f9d55';
    else if (st === 'miss') color = '#d0243c';
    g.globalAlpha = active ? 1 : 0.3;
    // ledger lines
    const d = diatonic(n.m);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.2;
    const ledgers = [];
    if (n.m >= 60) {
      for (let k = TREBLE_BOTTOM - 2; k >= d; k -= 2) ledgers.push(k);
      for (let k = TREBLE_BOTTOM + 10; k <= d; k += 2) ledgers.push(k);
    } else {
      for (let k = BASS_BOTTOM - 2; k >= d; k -= 2) ledgers.push(k);
      for (let k = BASS_BOTTOM + 10; k <= d; k += 2) ledgers.push(k);
    }
    for (const k of ledgers) {
      const ly = n.m >= 60 ? trebleBottomY - (k - TREBLE_BOTTOM) * half : bassBottomY - (k - BASS_BOTTOM) * half;
      g.beginPath(); g.moveTo(x - half * 1.9, ly); g.lineTo(x + half * 1.9, ly); g.stroke();
    }
    // duration tail
    g.fillStyle = color;
    g.globalAlpha *= 0.25;
    g.fillRect(x, y - half * 0.45, Math.max(0, len - half), half * 0.9);
    g.globalAlpha = active ? 1 : 0.3;
    // note head (pops when hit)
    const at = view.hitAt && view.hitAt.get(i);
    const pop = at ? 1 + 0.7 * Math.exp(-((view.now || 0) - at) * 8) : 1;
    if (at && pop > 1.05) {
      g.save(); g.globalAlpha = (pop - 1) / 0.7 * 0.5; g.fillStyle = '#46e08a';
      g.beginPath(); g.arc(x, y, half * 2.6 * pop, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.beginPath();
    g.ellipse(x, y, half * 1.25 * pop, half * 0.88 * pop, -0.35, 0, Math.PI * 2);
    g.fill();
    if (isBlack(n.m)) {
      g.font = `${sp * 1.5}px serif`;
      g.textAlign = 'right';
      g.fillText('♯', x - half * 1.5, y + half * 0.9);
    }
    if (view.showNames && active) {
      g.font = `bold ${sp * 0.9}px -apple-system, system-ui, sans-serif`;
      g.textAlign = 'center';
      const above = n.m >= 60 ? y - sp * 1.2 : y + sp * 1.7;
      g.fillText(noteName(n.m), x, above);
    }
    g.globalAlpha = 1;
  });
  g.restore();
  return { playX, yFor };
}
