import { BUILTIN_SONGS, compileBuiltin } from './songs.js';
import { parseMidi } from './midi.js';
import { Synth, Listener, getCtx } from './audio.js';
import { keyboardRange, keyLayout, drawKeyboard, drawFalling, drawSheet, noteName, COLORS } from './render.js';
import { Sfx, Fx } from './fx.js';

const $ = (id) => document.getElementById(id);
const synth = new Synth();
const listener = new Listener();
const sfx = new Sfx();
const fx = new Fx(document.getElementById('fxOverlay'));

// ---------------------------------------------------------------- storage
const LS = {
  get(k, def) { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
let imported = LS.get('pn.songs', []);
let progress = LS.get('pn.progress', {});
const settings = Object.assign(
  { hands: 'B', view: 'fall', wait: true, accomp: false, names: true, tempo: 70, sens: 1, sfx: true },
  LS.get('pn.settings', {}));
const saveSettings = () => LS.set('pn.settings', settings);
listener.sensitivity = settings.sens;
sfx.enabled = settings.sfx;

// ---------------------------------------------------------------- fun helpers
const rand = (a) => a[Math.floor(Math.random() * a.length)];
function restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function mascot(id, mood, ms = 1200) {
  const el = $(id); if (!el) return;
  el.classList.remove('happy', 'cheer', 'sad', 'sing');
  void el.offsetWidth;
  if (mood) el.classList.add(mood);
  clearTimeout(el._t);
  if (mood && ms) el._t = setTimeout(() => el.classList.remove(mood), ms);
}
function say(id, text, ms = 1600) {
  const b = $(id); if (!b) return;
  b.textContent = text;
  b.classList.add('show');
  restartAnim(b, 'go');
  clearTimeout(b._t);
  if (ms) b._t = setTimeout(() => b.classList.remove('show'), ms);
}
function syncSfxButtons() {
  document.querySelectorAll('.sfx-toggle').forEach(b => { b.textContent = settings.sfx ? '🔊' : '🔇'; });
}
document.querySelectorAll('.sfx-toggle').forEach(b => b.addEventListener('click', (e) => {
  e.stopPropagation();
  settings.sfx = !settings.sfx; sfx.enabled = settings.sfx; saveSettings(); syncSfxButtons();
  if (settings.sfx) sfx.toggle(true);
}));
syncSfxButtons();
// every tap: a cute click, and some sparkles in the menus
document.addEventListener('pointerdown', (e) => {
  getCtx();
  const el = e.target.closest('button, .btn, .song-card, label.toggle, .seg');
  if (el && !el.classList.contains('sfx-toggle')) {
    if (el.matches('label.toggle')) sfx.toggle(!el.querySelector('input').checked);
    else if (el.classList.contains('song-card')) sfx.pop();
    else sfx.tap();
  }
  if ($('library').classList.contains('active') || e.target.closest('.modal')) {
    fx.burst(e.clientX, e.clientY, { color: rand(['#3fb4ff', '#ffa53f', '#ff6fa5', '#b48cff', '#46e08a']), count: 7, speed: 160, kinds: ['spark', 'star'] });
  }
}, true);

const BUILTINS = BUILTIN_SONGS.map(compileBuiltin).sort((a, b) => a.level - b.level);
const allSongs = () => [...BUILTINS, ...imported];

function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

function starsHtml(n) {
  return '<span class="stars">' + [1, 2, 3].map(i => i <= n ? '<span class="gold">★</span>' : '<span class="off">★</span>').join('') + '</span>';
}
const EMOJI = { 'scale-c': '🎹', 'ode-to-joy': '🎉', twinkle: '⭐', 'jingle-bells': '🔔', saints: '🎺', lullaby: '🌙', 'minuet-g': '💃', 'fur-elise': '🌸',
  'mary-lamb': '🐑', 'frere-jacques': '🔔', 'row-boat': '🚣', 'london-bridge': '🌉', 'happy-birthday': '🎂', 'silent-night': '🕯️',
  'merry-christmas': '🎄', 'amazing-grace': '🕊️', greensleeves: '🍀', 'canon-d': '💐', 'mountain-king': '👹', 'bach-prelude': '🎼', gymnopedie: '🌊' };
const LEVELS = ['', 'Easy', 'Medium', 'Harder'];
function levelHtml(n) {
  if (!n) return '<span class="tag">MIDI</span>';
  return `<span class="level l${n}">${'●'.repeat(n)}${'○'.repeat(3 - n)} ${LEVELS[n]}</span>`;
}
const ACCENTS = ['#3fb4ff', '#ffa53f', '#ff6fa5', '#b48cff', '#46e08a', '#ffd23f'];
const GREETINGS = ['Hi! Ready to play?', 'Pick a song! 🎶', "Let's make music!", 'Practice makes perfect ✨', 'I love this one!', 'Tweet tweet! 🐦'];

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
}

// ---------------------------------------------------------------- library
let filter = 'all';
function renderLibrary() {
  const grid = $('songGrid');
  grid.innerHTML = '';
  const songs = allSongs().filter(s => filter === 'all' || (filter === 'midi' ? s.source === 'midi' : s.cat === filter));
  if (!songs.length) {
    grid.innerHTML = '<p class="muted">No songs here yet — tap <b>Import MIDI</b> to add your own.</p>';
  }
  for (const s of songs) {
    const p = progress[s.id] || {};
    const card = document.createElement('div');
    card.className = 'song-card';
    const idx = grid.children.length;
    card.style.setProperty('--i', idx);
    card.style.setProperty('--accent-c', ACCENTS[idx % ACCENTS.length]);
    const dur = s.notes.length ? Math.round(Math.max(...s.notes.map(n => n.t + n.d))) : 0;
    card.innerHTML = `
      <span class="emoji">${EMOJI[s.id] || '🎵'}</span>
      <h3></h3><div class="by"></div>
      <div class="meta">${starsHtml(p.stars || 0)}
        <span>${levelHtml(s.level)} ${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')}</span>
      </div>`;
    card.querySelector('h3').textContent = s.title;
    card.querySelector('.by').textContent = s.composer + (p.plays ? ` · played ${p.plays}×` : '');
    if (s.source === 'midi') {
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '✕'; del.title = 'Delete';
      del.onclick = (e) => {
        e.stopPropagation();
        // two-tap confirm (browser confirm() dialogs are blocked in some embeds)
        if (!del.classList.contains('arm')) {
          del.classList.add('arm'); del.textContent = 'Delete?';
          setTimeout(() => { del.classList.remove('arm'); del.textContent = '✕'; }, 2500);
          return;
        }
        sfx.boop();
        imported = imported.filter(x => x.id !== s.id);
        LS.set('pn.songs', imported);
        renderLibrary();
      };
      card.appendChild(del);
    }
    card.onclick = () => openSong(s);
    grid.appendChild(card);
  }
  // hero: total stars + greeting
  const all = allSongs();
  const got = all.reduce((a, x) => a + ((progress[x.id] || {}).stars || 0), 0);
  $('totalStars').textContent = `★ ${got} / ${all.length * 3}`;
  const plays = Object.values(progress).reduce((a, x) => a + (x.plays || 0), 0);
  $('totalSub').textContent = plays ? `${plays} practice session${plays > 1 ? 's' : ''}` : 'Collect them all!';
  $('libBubble').textContent = rand(GREETINGS);
  restartAnim($('libBubble'), 'go');
}
$('libMascot').addEventListener('click', () => {
  sfx.hello(); mascot('libMascot', 'happy', 600);
  const r = $('libMascot').getBoundingClientRect();
  fx.hearts(r.left + r.width / 2, r.top + 10, 4);
  $('libBubble').textContent = rand(GREETINGS);
  restartAnim($('libBubble'), 'go');
});
// floating background notes
(() => {
  const box = document.querySelector('.bg-notes');
  for (let i = 0; i < 16; i++) {
    const sp = document.createElement('span');
    sp.textContent = rand(['♪', '♫', '♩', '♬', '★']);
    sp.style.left = (Math.random() * 100) + '%';
    sp.style.color = rand(ACCENTS);
    sp.style.fontSize = (18 + Math.random() * 26) + 'px';
    sp.style.animationDuration = (12 + Math.random() * 14) + 's';
    sp.style.animationDelay = (-Math.random() * 20) + 's';
    box.appendChild(sp);
  }
})();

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
      sfx.boop(); mascot('libMascot', 'sad', 1400);
    }
  }
  if (ok) {
    if (!LS.set('pn.songs', imported)) toast('Storage is full — delete some imports.');
    else {
      toast(`Imported ${ok} song${ok > 1 ? 's' : ''} 🎉`);
      sfx.success(); fx.confetti(60); mascot('libMascot', 'cheer', 1000);
    }
    filter = 'all';
    renderLibrary();
  }
  e.target.value = '';
});

// ---------------------------------------------------------------- practice state
const canvas = $('canvas');
const g = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
let song = null, layout = null, chords = [], noteState = new Map(), hitAt = new Map();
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
    accIdx: 0, finished: false, started: false, lastCount: null, goUntil: 0, hinted: -1,
  });
  noteState = new Map();
  hitAt = new Map();
  $('playMascot').classList.remove('sing');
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
  sfx.whoosh(); sfx.open();
  setTimeout(() => { mascot('playMascot', 'happy', 600); say('playBubble', rand(["Let's go!", 'You got this!', 'Ready? 🎵', 'Ooh, I like this one!']), 1800); }, 350);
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
  sfx.safeMode = false;
  sfx.whoosh();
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
  mascot('playMascot', 'happy', 600);
};

$('btnListen').onclick = () => {
  getCtx();
  if (rt.listen) { stopPlayback(); return; }
  resetRun();
  rt.listen = true;
  rt.playing = true;
  $('playMascot').classList.add('sing');
  say('playBubble', 'La la la~ ♪', 1500);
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
    if (window.self !== window.top) {
      // embedded preview (e.g. a Claude artifact) can't use the mic: point to the full app
      $('micState').innerHTML = '<a href="https://morcov-glitch.github.io/Claude/" target="_blank" rel="noopener" style="color:inherit">open full app for mic ↗</a>';
      toast('This preview can\'t use the microphone — open the full app (link at top right), or tap the on-screen keys.', 6000);
    } else {
      toast('Microphone not available — tap the on-screen keys instead, or allow mic access in Settings.', 4500);
    }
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
  if (!kbState.target.has(hitKey)) kbState.flash.set(hitKey, { color: '#b48cff', until: now + 0.2 });
  const kk = layout.keys.get(hitKey);
  fx.burst(r.left + kk.x + kk.w / 2, r.top + kbRect.y, { color: '#b48cff', count: 6, speed: 140 });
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
  restartAnim(f, 'show');
}

// page coordinates where a note "lands" (for particles)
function notePoint(m) {
  const r = canvas.getBoundingClientRect();
  const k = layout.keys.get(m);
  if (settings.view === 'sheet' && rt.sheetGeom) return { x: r.left + rt.sheetGeom.playX, y: r.top + rt.sheetGeom.yFor(m) };
  return { x: r.left + (k ? k.x + k.w / 2 : W / 2), y: r.top + kbRect.y - 8 };
}
const MILESTONES = { 5: 'Nice streak!', 10: 'On fire! 🔥', 15: 'Amazing!', 20: 'Superstar! ⭐', 30: 'Unstoppable!', 50: 'LEGEND! 👑' };
const CHEERS = ['Nice!', 'Yay!', 'Great!', 'Sweet!', 'Cool!', 'Wow!'];

function hitEffects(c, now, label) {
  let top = null;
  for (const m of c.ms) {
    const p = notePoint(m);
    fx.burst(p.x, p.y, { color: COLORS.hit, count: 10 + Math.min(rt.streak, 20), speed: 220 + Math.min(rt.streak, 30) * 6,
      kinds: rt.streak >= 5 ? ['spark', 'star', 'note'] : ['spark', 'star'], up: 120 });
    fx.ring(p.x, p.y, COLORS.hit, 34);
    if (!top || p.y < top.y) top = p;
  }
  if (label) fx.text(top.x, top.y - 40, label, label === 'Perfect!' ? COLORS.hit : '#ffffff', 26);
  sfx.hit(rt.streak - 1);
  const ms = MILESTONES[rt.streak];
  if (ms) {
    showFeedback(`${rt.streak} in a row!`, '#ffd23f');
    sfx.combo(Math.floor(rt.streak / 10));
    mascot('playMascot', 'cheer', 1000);
    say('playBubble', ms, 1600);
    const mr = $('playMascot').getBoundingClientRect();
    fx.hearts(mr.left + mr.width / 2, mr.top + 10, 6);
    fx.burst(top.x, top.y, { color: '#ffd23f', count: 30, speed: 420, kinds: ['star', 'spark', 'note'], up: 200 });
  } else if (rt.streak % 3 === 0) mascot('playMascot', 'happy', 550);
  restartAnim($('scoreText'), 'bump');
  if (rt.streak >= 3) restartAnim($('streakText'), 'bump');
}

function chordHit(now) {
  const c = chords[rt.chordIdx];
  for (const i of c.idx) { noteState.set(i, 'hit'); hitAt.set(i, now); }
  for (const m of c.ms) kbState.flash.set(m, { color: COLORS.hit, until: now + 0.25 });
  rt.hits++; rt.streak++; rt.bestStreak = Math.max(rt.bestStreak, rt.streak);
  const tempo = settings.tempo / 100;
  if (settings.wait) {
    const waited = rt.waiting ? now - rt.waitStart : 0;
    if (waited < 1.5) rt.clean++;
    hitEffects(c, now, waited < 1.5 && Math.random() < 0.35 ? rand(CHEERS) : null);
  } else {
    const off = Math.abs(rt.songTime - c.t) / tempo;
    rt.clean++;
    hitEffects(c, now, off < 0.12 ? 'Perfect!' : 'Good');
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
  const lost = rt.streak;
  rt.misses++; rt.streak = 0;
  for (const m of c.ms) { const p = notePoint(m); fx.ring(p.x, p.y, COLORS.miss, 30); fx.text(p.x, p.y - 36, 'Oops', COLORS.miss, 22); }
  sfx.miss();
  restartAnim($('stage'), 'shake');
  mascot('playMascot', 'sad', 1200);
  if (lost >= 5) say('playBubble', 'Aww, keep going!', 1500);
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
  sfx.safeMode = listener.running && rt.playing && !rt.listen;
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

    if (!rt.listen && c && rt.waiting && now - rt.waitStart > 5 && rt.hinted !== rt.chordIdx) {
      rt.hinted = rt.chordIdx;
      say('playBubble', `Try ${[...c.ms].map(m => noteName(m, true)).join(' + ')}! 👇`, 2600);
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
  let label = '';
  if (rt.playing && !rt.listen) {
    if (rt.songTime < 0) label = String(Math.ceil(-rt.songTime / tempo));
    else if (rt.lastCount && rt.lastCount !== 'Go!') { label = 'Go!'; rt.goUntil = now + 0.7; }
    else if (now < rt.goUntil) label = 'Go!';
  }
  if (label !== rt.lastCount) {
    cd.innerHTML = label ? `<span>${label}</span>` : '';
    if (label) sfx.count(label === 'Go!');
    rt.lastCount = label;
  }

  draw(now);
  updateHud();
}

function draw(now) {
  if (!layout.keys) return;
  const view = {
    songTime: rt.songTime, song, noteState, activeHands: activeHands(), showNames: settings.names, hitAt, now,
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
    rt.sheetGeom = drawSheet(g, W, kbRect.y - 8, view);
    g.restore();
    g.fillStyle = COLORS.bg;
    g.fillRect(0, kbRect.y - 8, W, H - kbRect.y + 8);
  }
  drawKeyboard(g, layout, kbRect.y, kbRect.h, kbState, now, { beams: settings.view === 'fall' ? Math.min(160, kbRect.y * 0.4) : 0 });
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
  sfx.safeMode = false;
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

  const starEls = [...$('resStars').children];
  starEls.forEach(el => el.classList.remove('earned'));
  $('resTitle').textContent = capped === 3 ? 'Brilliant!' : capped === 2 ? 'Great job!' : capped === 1 ? 'Nice work!' : 'Keep practising!';
  const parts = [`${Math.round(acc * 100)}% ${settings.wait ? 'played without hesitation' : 'on time'}`,
    `best streak ${rt.bestStreak}`];
  if (capped < stars) parts.push('play both hands at 100% tempo for the 3rd star');
  $('resDetail').textContent = parts.join(' · ');
  $('results').classList.add('show');
  restartAnim($('resTitle'), 'bounce');
  mascot('resMascot', capped >= 2 ? 'cheer' : capped === 1 ? 'happy' : 'sad', 1400);
  sfx.fanfare(capped);
  for (let i = 0; i < capped; i++) {
    setTimeout(() => {
      const el = starEls[i];
      el.classList.add('earned');
      sfx.star(i);
      const r = el.getBoundingClientRect();
      fx.burst(r.left + r.width / 2, r.top + r.height / 2, { color: '#ffd23f', count: 18, speed: 260, kinds: ['star', 'spark'] });
    }, 650 + i * 420);
  }
  if (capped >= 1) setTimeout(() => fx.confetti(capped === 3 ? 220 : capped === 2 ? 120 : 50), 600);
}

$('resAgain').onclick = () => { $('results').classList.remove('show'); resetRun(); };
$('resBack').onclick = () => { $('results').classList.remove('show'); $('btnBack').onclick(); };

// ---------------------------------------------------------------- mic test
const micCanvas = $('micKeys');
const mg2 = micCanvas.getContext('2d');
let micLoopId = 0;
const micHold = new Map(); // frames in a row each note was heard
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
    const raw = listener.detectAny(28, 100);
    micHold.forEach((v, m) => { if (!raw.includes(m)) micHold.set(m, 0); });
    raw.forEach(m => micHold.set(m, (micHold.get(m) || 0) + 1));
    const notes = raw.filter(m => micHold.get(m) >= 4);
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
window.__pn = { rt, get chords() { return chords; }, listener, settings, sfx, fx };
