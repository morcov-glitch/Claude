import { BUILTIN_SONGS, compileBuiltin } from './songs.js';
import { parseMidi } from './midi.js';
import { Synth, Listener, getCtx } from './audio.js';
import { keyboardRange, keyLayout, drawKeyboard, drawFalling, drawSheet, noteName, COLORS } from './render.js';

const $ = (id) => document.getElementById(id);
const synth = new Synth();
const listener = new Listener();

// ---------------------------------------------------------------- storage
const LS = {
  get(k, def) { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
let imported = LS.get('pn.songs', []);
let progress = LS.get('pn.progress', {});
const settings = Object.assign(
  { hands: 'B', view: 'fall', wait: true, accomp: false, names: true, tempo: 70, sens: 1 },
  LS.get('pn.settings', {}));
const saveSettings = () => LS.set('pn.settings', settings);
listener.sensitivity = settings.sens;

const allSongs = () => [...BUILTIN_SONGS.map(compileBuiltin), ...imported];

function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

function starsHtml(n) {
  return '<span class="stars">' + [1, 2, 3].map(i => i <= n ? '★' : '<span class="off">★</span>').join('') + '</span>';
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
}

// ---------------------------------------------------------------- library
let filter = 'all';
function renderLibrary() {
  const grid = $('songGrid');
  grid.innerHTML = '';
  const songs = allSongs().filter(s => filter === 'all' || s.source === filter);
  if (!songs.length) {
    grid.innerHTML = '<p class="muted">No songs here yet — tap <b>Import MIDI</b> to add your own.</p>';
  }
  for (const s of songs) {
    const p = progress[s.id] || {};
    const card = document.createElement('div');
    card.className = 'song-card';
    const dur = s.notes.length ? Math.round(Math.max(...s.notes.map(n => n.t + n.d))) : 0;
    card.innerHTML = `
      <h3></h3><div class="by"></div>
      <div class="meta">${starsHtml(p.stars || 0)}
        <span><span class="tag">${s.source === 'midi' ? 'MIDI' : 'built-in'}</span> ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}</span>
      </div>`;
    card.querySelector('h3').textContent = s.title;
    card.querySelector('.by').textContent = s.composer + (p.plays ? ` · played ${p.plays}×` : '');
    if (s.source === 'midi') {
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '✕'; del.title = 'Delete';
      del.onclick = (e) => {
        e.stopPropagation();
        if (!confirm(`Delete "${s.title}"?`)) return;
        imported = imported.filter(x => x.id !== s.id);
        LS.set('pn.songs', imported);
        renderLibrary();
      };
      card.appendChild(del);
    }
    card.onclick = () => openSong(s);
    grid.appendChild(card);
  }
}

$('filterBar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  filter = b.dataset.filter;
  $('filterBar').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderLibrary();
});

$('midiInput').addEventListener('change', async (e) => {
  let ok = 0;
  for (const file of e.target.files) {
    try {
      const title = file.name.replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim();
      const song = parseMidi(await file.arrayBuffer(), title);
      imported.push(song);
      ok++;
    } catch (err) {
      toast(`Could not import ${file.name}: ${err.message}`, 4000);
    }
  }
  if (ok) {
    if (!LS.set('pn.songs', imported)) toast('Storage is full — delete some imports.');
    else toast(`Imported ${ok} song${ok > 1 ? 's' : ''}`);
    filter = 'all';
    renderLibrary();
  }
  e.target.value = '';
});

// ---------------------------------------------------------------- practice state
const canvas = $('canvas');
const g = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
let song = null, layout = null, chords = [], noteState = new Map();
let kbRect = { y: 0, h: 0 };
const kbState = { target: new Map(), flash: new Map(), showNames: true };
const rt = {}; // runtime

function activeHands() {
  return settings.hands === 'B' ? new Set(['L', 'R']) : new Set([settings.hands]);
}

function buildChords() {
  const hands = activeHands();
  chords = [];
  song.notes.forEach((n, i) => {
    if (!hands.has(n.h)) return;
    const last = chords[chords.length - 1];
    if (last && n.t - last.t < 0.06) { last.idx.push(i); last.ms.add(n.m); last.hand.set(n.m, n.h); }
    else chords.push({ t: n.t, idx: [i], ms: new Set([n.m]), hand: new Map([[n.m, n.h]]) });
  });
  // Notes from either hand that are (or were just) sounding at each chord: their
  // harmonics are expected in the spectrum and must not count against the chord.
  for (const c of chords) {
    c.ctx = new Set(c.ms);
    for (const n of song.notes) {
      if (n.t > c.t + 0.06) break;
      if (n.t < c.t + 0.06 && n.t + n.d > c.t - 0.3) c.ctx.add(n.m);
    }
  }
}

function minGap() {
  const ts = [...new Set(song.notes.map(n => +n.t.toFixed(2)))].sort((a, b) => a - b);
  let mg = 1;
  for (let i = 1; i < ts.length; i++) mg = Math.min(mg, Math.max(0.08, ts[i] - ts[i - 1]));
  return mg;
}

function resetRun() {
  const tempo = settings.tempo / 100;
  Object.assign(rt, {
    playing: false, listen: false, songTime: -2.5 * tempo, lastFrame: 0,
    chordIdx: 0, chordOpenReal: 0, waiting: false, waitStart: 0,
    consumedOnset: -1, seenOnset: -1, seen: new Set(),
    hits: 0, misses: 0, clean: 0, streak: 0, bestStreak: 0,
    accIdx: 0, finished: false, started: false,
  });
  noteState = new Map();
  kbState.flash.clear();
  buildChords();
  updateHud();
  $('btnPlay').textContent = '▶ Play';
  $('btnListen').textContent = '🔊 Listen';
}

function openSong(s) {
  song = s;
  $('songTitle').textContent = s.title;
  $('songSub').textContent = s.composer;
  const [lo, hi] = keyboardRange(s.notes);
  layout = { lo, hi };
  rt.mg = 0;
  syncControls();
  showScreen('practice');
  resize();
  resetRun();
  rt.mg = minGap();
  loop.start();
}

function syncControls() {
  $('handSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.hand === settings.hands));
  $('viewSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.view === settings.view));
  $('optWait').checked = settings.wait;
  $('optAccomp').checked = settings.accomp;
  $('optNames').checked = settings.names;
  $('optTempo').value = settings.tempo;
  $('tempoVal').textContent = settings.tempo + '%';
  kbState.showNames = settings.names;
}

$('handSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  settings.hands = b.dataset.hand; saveSettings(); syncControls(); resetRun();
});
$('viewSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  settings.view = b.dataset.view; saveSettings(); syncControls(); resize();
});
$('optWait').onchange = (e) => { settings.wait = e.target.checked; saveSettings(); };
$('optAccomp').onchange = (e) => { settings.accomp = e.target.checked; saveSettings(); };
$('optNames').onchange = (e) => { settings.names = e.target.checked; kbState.showNames = settings.names; saveSettings(); };
$('optTempo').oninput = (e) => { settings.tempo = +e.target.value; $('tempoVal').textContent = settings.tempo + '%'; saveSettings(); };

$('btnBack').onclick = () => {
  stopPlayback();
  loop.stop();
  renderLibrary();
  showScreen('library');
};
$('btnRestart').onclick = () => { stopPlayback(); resetRun(); };

$('btnPlay').onclick = async () => {
  getCtx();
  if (rt.listen) stopPlayback();
  if (rt.finished) resetRun();
  if (rt.playing) { rt.playing = false; $('btnPlay').textContent = '▶ Play'; return; }
  await ensureMic();
  rt.playing = true;
  rt.started = true;
  rt.chordOpenReal = performance.now() / 1000;
  $('btnPlay').textContent = '❚❚ Pause';
};

$('btnListen').onclick = () => {
  getCtx();
  if (rt.listen) { stopPlayback(); return; }
  resetRun();
  rt.listen = true;
  rt.playing = true;
  $('btnListen').textContent = '■ Stop';
  $('btnPlay').textContent = '▶ Play';
};

function stopPlayback() {
  rt.playing = false;
  if (rt.listen) { rt.listen = false; resetRun(); }
  $('btnPlay').textContent = '▶ Play';
  $('btnListen').textContent = '🔊 Listen';
}

async function ensureMic() {
  if (listener.running) return true;
  try {
    await listener.start();
    $('micState').textContent = 'listening';
    $('micState').className = 'pill on';
    return true;
  } catch (err) {
    $('micState').textContent = 'no mic';
    $('micState').className = 'pill err';
    toast('Microphone not available — tap the on-screen keys instead, or allow mic access in Settings.', 4500);
    return false;
  }
}

// ---------------------------------------------------------------- on-screen keyboard taps
const virtual = { onset: -1, notes: new Map() };
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  if (y < kbRect.y - 4 || !layout.keys) return;
  let hitKey = null;
  for (const [m, k] of layout.keys) if (k.black && x >= k.x && x <= k.x + k.w && y <= kbRect.y + kbRect.h * 0.62) hitKey = m;
  if (hitKey == null) for (const [m, k] of layout.keys) if (!k.black && x >= k.x && x <= k.x + k.w) hitKey = m;
  if (hitKey == null) return;
  getCtx();
  synth.play(hitKey, 0.4);
  const now = performance.now() / 1000;
  virtual.onset = now;
  virtual.notes.set(hitKey, now + 0.35);
  if (!kbState.target.has(hitKey)) kbState.flash.set(hitKey, { color: '#8a93a8', until: now + 0.2 });
});

// ---------------------------------------------------------------- main loop
function resize() {
  const r = $('stage').getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = r.width; H = r.height;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (song) {
    const lay = keyLayout(layout.lo, layout.hi, 8, W - 16);
    Object.assign(layout, lay);
    const kbH = Math.min(settings.view === 'fall' ? H * 0.24 : H * 0.2, lay.ww * 5.5);
    kbRect = { y: H - kbH - 4, h: kbH };
  }
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 300));

const loop = {
  id: 0,
  start() { if (!this.id) this.id = requestAnimationFrame(frame); },
  stop() { cancelAnimationFrame(this.id); this.id = 0; },
};

function showFeedback(text, color) {
  const f = $('feedback');
  f.textContent = text; f.style.color = color;
  f.classList.add('show');
  clearTimeout(showFeedback._t);
  showFeedback._t = setTimeout(() => f.classList.remove('show'), 550);
}

function chordHit(now) {
  const c = chords[rt.chordIdx];
  for (const i of c.idx) noteState.set(i, 'hit');
  for (const m of c.ms) kbState.flash.set(m, { color: COLORS.hit, until: now + 0.25 });
  rt.hits++; rt.streak++; rt.bestStreak = Math.max(rt.bestStreak, rt.streak);
  const tempo = settings.tempo / 100;
  if (settings.wait) {
    const waited = rt.waiting ? now - rt.waitStart : 0;
    if (waited < 1.5) rt.clean++;
    if (rt.streak % 10 === 0) showFeedback(`${rt.streak} in a row!`, COLORS.hit);
  } else {
    const off = Math.abs(rt.songTime - c.t) / tempo;
    rt.clean++;
    showFeedback(off < 0.12 ? 'Perfect' : 'Good', off < 0.12 ? COLORS.hit : COLORS.R);
  }
  rt.consumedOnset = rt.seenOnset;
  rt.seen = new Set();
  rt.chordIdx++;
  rt.chordOpenReal = now;
  rt.waiting = false;
}

function chordMiss(now) {
  const c = chords[rt.chordIdx];
  for (const i of c.idx) noteState.set(i, 'miss');
  rt.misses++; rt.streak = 0;
  showFeedback('Miss', COLORS.miss);
  rt.chordIdx++;
  rt.chordOpenReal = now;
  rt.seen = new Set();
}

function detect(now, c) {
  // latest attack from mic or on-screen keys
  const onset = Math.max(listener.running ? listener.lastOnset : -1, virtual.onset);
  if (onset > rt.consumedOnset && onset >= rt.chordOpenReal - 0.15 && onset !== rt.seenOnset) {
    rt.seenOnset = onset;
    rt.seen = new Set();
    rt.hold = new Map();
  }
  if (rt.seenOnset <= rt.consumedOnset || now - rt.seenOnset > 0.6) return false;
  rt.hold = rt.hold || new Map(); // consecutive frames each note was heard
  for (const m of c.ms) {
    if (rt.seen.has(m)) continue;
    const v = virtual.notes.get(m);
    if (v && v > now) { rt.seen.add(m); continue; }
    if (listener.running && listener.isPresent(m, c.ctx)) {
      const k = (rt.hold.get(m) || 0) + 1;
      rt.hold.set(m, k);
      if (k >= 2) rt.seen.add(m);
    } else rt.hold.set(m, 0);
  }
  for (const m of c.ms) if (!rt.seen.has(m)) return false;
  return true;
}

function frame() {
  loop.id = requestAnimationFrame(frame);
  const now = performance.now() / 1000;
  const dt = rt.lastFrame ? Math.min(0.1, now - rt.lastFrame) : 0;
  rt.lastFrame = now;
  const tempo = settings.tempo / 100;
  if (listener.running && !rt.listen) listener.update(now);
  $('micLevel').style.width = (listener.running ? listener.level * 100 : 0) + '%';

  const songEnd = song.notes.length ? Math.max(...song.notes.map(n => n.t + n.d)) : 0;

  if (rt.playing) {
    let adv = dt * tempo;
    const c = chords[rt.chordIdx];
    if (!rt.listen && settings.wait && c && rt.songTime + adv >= c.t) {
      if (!rt.waiting) { rt.waiting = true; rt.waitStart = now; }
      rt.songTime = Math.max(rt.songTime, c.t);
    } else {
      rt.songTime += adv;
    }

    // auto-play: everything in Listen mode, other hand if accompaniment is on
    const hands = activeHands();
    while (rt.accIdx < song.notes.length && song.notes[rt.accIdx].t <= rt.songTime) {
      const n = song.notes[rt.accIdx];
      if (rt.listen || (settings.accomp && !hands.has(n.h))) synth.play(n.m, n.d / tempo, 0, rt.listen ? 0.8 : 0.55);
      if (rt.listen) kbState.flash.set(n.m, { color: COLORS[n.h], until: now + Math.min(0.5, n.d / tempo) });
      rt.accIdx++;
    }

    if (!rt.listen && c) {
      const earlyWindow = 0.35 * tempo; // song-seconds
      if (rt.songTime >= c.t - earlyWindow) {
        if (detect(now, c)) chordHit(now);
        else if (!settings.wait && rt.songTime > c.t + 0.35 * tempo) chordMiss(now);
      }
    }

    if (rt.songTime > songEnd + 0.8 && (rt.listen || rt.chordIdx >= chords.length)) finish();
  }

  // keyboard targets
  kbState.target.clear();
  const c = chords[rt.chordIdx];
  if (c && !rt.listen && c.t - rt.songTime < 1.2 * tempo + 0.3) for (const m of c.ms) kbState.target.set(m, c.hand.get(m));
  for (const [m, v] of virtual.notes) if (v < now) virtual.notes.delete(m);

  // countdown
  const cd = $('countdown');
  if (rt.playing && rt.songTime < 0 && !rt.listen) cd.textContent = Math.ceil(-rt.songTime / tempo);
  else cd.textContent = '';

  draw(now);
  updateHud();
}

function draw(now) {
  if (!layout.keys) return;
  const view = {
    songTime: rt.songTime, song, noteState, activeHands: activeHands(), showNames: settings.names,
  };
  if (settings.view === 'fall') {
    const hitY = kbRect.y - 6;
    view.hitY = hitY;
    view.pxPerSec = Math.max(hitY / 5, Math.min(hitY / 2, 34 / (rt.mg || 0.5)));
    drawFalling(g, W, H, layout, view);
  } else {
    g.save();
    view.sheetPxPerSec = Math.max(W * 0.13, Math.min(W * 0.5, 52 / (rt.mg || 0.5)));
    g.beginPath(); g.rect(0, 0, W, kbRect.y - 8); g.clip();
    drawSheet(g, W, kbRect.y - 8, view);
    g.restore();
    g.fillStyle = COLORS.bg;
    g.fillRect(0, kbRect.y - 8, W, H - kbRect.y + 8);
  }
  drawKeyboard(g, layout, kbRect.y, kbRect.h, kbState, now);
}

function updateHud() {
  const total = chords.length;
  $('scoreText').textContent = `${rt.hits} / ${total}`;
  $('streakText').textContent = rt.streak >= 3 ? `🔥 ${rt.streak}` : '';
  const end = song && song.notes.length ? Math.max(...song.notes.map(n => n.t + n.d)) : 1;
  $('progressBar').style.width = Math.max(0, Math.min(100, (rt.songTime / end) * 100)) + '%';
}

function finish() {
  const wasListen = rt.listen;
  rt.playing = false;
  rt.finished = true;
  if (wasListen) { stopPlayback(); return; }
  $('btnPlay').textContent = '▶ Play';
  const total = chords.length || 1;
  const acc = rt.clean / total;
  const stars = acc >= 0.95 ? 3 : acc >= 0.8 ? 2 : acc >= 0.5 ? 1 : 0;
  const p = progress[song.id] || { stars: 0, best: 0, plays: 0 };
  p.plays = (p.plays || 0) + 1;
  p.lastPlayed = Date.now();
  // only full-tempo, both-hands runs can earn 3 stars
  const capped = (settings.hands !== 'B' || settings.tempo < 100) ? Math.min(stars, 2) : stars;
  p.stars = Math.max(p.stars || 0, capped);
  p.best = Math.max(p.best || 0, Math.round(acc * 100));
  progress[song.id] = p;
  LS.set('pn.progress', progress);

  $('resStars').innerHTML = [1, 2, 3].map(i => i <= capped ? '★' : '<span class="off">★</span>').join('');
  $('resTitle').textContent = capped === 3 ? 'Brilliant!' : capped === 2 ? 'Great job!' : capped === 1 ? 'Nice work!' : 'Keep practising!';
  const parts = [`${Math.round(acc * 100)}% ${settings.wait ? 'played without hesitation' : 'on time'}`,
    `best streak ${rt.bestStreak}`];
  if (capped < stars) parts.push('play both hands at 100% tempo for the 3rd star');
  $('resDetail').textContent = parts.join(' · ');
  $('results').classList.add('show');
}

$('resAgain').onclick = () => { $('results').classList.remove('show'); resetRun(); };
$('resBack').onclick = () => { $('results').classList.remove('show'); $('btnBack').onclick(); };

// ---------------------------------------------------------------- mic test
const micCanvas = $('micKeys');
const mg2 = micCanvas.getContext('2d');
let micLoopId = 0;
$('btnMicTest').onclick = async () => {
  getCtx();
  $('micModal').classList.add('show');
  $('optSens').value = settings.sens;
  $('sensVal').textContent = (+settings.sens).toFixed(1);
  if (!(await ensureMic())) { $('heard').textContent = 'No microphone'; return; }
  const tick = () => {
    micLoopId = requestAnimationFrame(tick);
    const now = performance.now() / 1000;
    listener.update(now);
    $('micLevel2').style.width = listener.level * 100 + '%';
    const notes = listener.detectAny(28, 100);
    $('heard').textContent = notes.length ? notes.map(m => noteName(m, true)).join('  ') : '–';
    $('onsetDot').classList.toggle('on', now - listener.lastOnset < 0.15);
    const r = micCanvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (micCanvas.width !== Math.round(r.width * dpr)) { micCanvas.width = Math.round(r.width * dpr); micCanvas.height = 90 * dpr; }
    mg2.setTransform(dpr, 0, 0, dpr, 0, 0);
    mg2.clearRect(0, 0, r.width, 90);
    const lay = keyLayout(36, 95, 0, r.width);
    const st = { target: new Map(notes.map(m => [m, 'R'])), flash: new Map(), showNames: false };
    drawKeyboard(mg2, lay, 6, 80, st, now);
  };
  tick();
};
$('micClose').onclick = () => { cancelAnimationFrame(micLoopId); $('micModal').classList.remove('show'); };
$('optSens').oninput = (e) => {
  settings.sens = +e.target.value; listener.sensitivity = settings.sens;
  $('sensVal').textContent = settings.sens.toFixed(1); saveSettings();
};

// ---------------------------------------------------------------- boot
renderLibrary();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && rt.playing && !rt.listen) { rt.playing = false; $('btnPlay').textContent = '▶ Play'; }
});

// test hook
window.__pn = { rt, get chords() { return chords; }, listener, settings };
