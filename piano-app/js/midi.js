// Minimal Standard MIDI File (.mid) parser -> app song model.

function readVarLen(view, pos) {
  let value = 0, b;
  do {
    b = view.getUint8(pos.i++);
    value = (value << 7) | (b & 0x7f);
  } while (b & 0x80);
  return value;
}

export function parseMidi(arrayBuffer, title = 'Imported song') {
  const view = new DataView(arrayBuffer);
  const str = (i, n) => String.fromCharCode(...new Uint8Array(arrayBuffer, i, n));
  if (str(0, 4) !== 'MThd') throw new Error('Not a MIDI file');
  const headerLen = view.getUint32(4);
  const ntracks = view.getUint16(10);
  const division = view.getUint16(12);
  if (division & 0x8000) throw new Error('SMPTE-timed MIDI files are not supported');
  const tpq = division;

  let p = 8 + headerLen;
  const tempos = []; // {tick, uspq}
  let timeSig = null;
  const rawNotes = []; // {tick, endTick, m, ch, track}

  for (let tr = 0; tr < ntracks && p < view.byteLength; tr++) {
    const id = str(p, 4);
    const len = view.getUint32(p + 4);
    const start = p + 8, end = start + len;
    p = end;
    if (id !== 'MTrk') continue;
    const pos = { i: start };
    let tick = 0, status = 0;
    const open = new Map(); // key ch*128+m -> [startTicks]
    while (pos.i < end) {
      tick += readVarLen(view, pos);
      let b = view.getUint8(pos.i);
      if (b & 0x80) { status = b; pos.i++; }
      else if (!status) throw new Error('Corrupt MIDI (running status)');
      const type = status & 0xf0, ch = status & 0x0f;
      if (status === 0xff) {
        const metaType = view.getUint8(pos.i++);
        const mlen = readVarLen(view, pos);
        if (metaType === 0x51 && mlen === 3) {
          const us = (view.getUint8(pos.i) << 16) | (view.getUint8(pos.i + 1) << 8) | view.getUint8(pos.i + 2);
          tempos.push({ tick, uspq: us });
        } else if (metaType === 0x58 && mlen >= 2 && !timeSig) {
          timeSig = { num: view.getUint8(pos.i), den: 2 ** view.getUint8(pos.i + 1) };
        }
        pos.i += mlen;
        status = 0; // meta events cancel running status
      } else if (status === 0xf0 || status === 0xf7) {
        const slen = readVarLen(view, pos);
        pos.i += slen;
        status = 0;
      } else if (type === 0x90 || type === 0x80) {
        const m = view.getUint8(pos.i++), vel = view.getUint8(pos.i++);
        const key = ch * 128 + m;
        if (type === 0x90 && vel > 0) {
          if (!open.has(key)) open.set(key, []);
          open.get(key).push(tick);
        } else {
          const st = open.get(key);
          if (st && st.length) rawNotes.push({ tick: st.shift(), endTick: tick, m, ch, track: tr });
        }
      } else if (type === 0xc0 || type === 0xd0) {
        pos.i += 1;
      } else {
        pos.i += 2; // 0xA0, 0xB0, 0xE0
      }
    }
    for (const [key, starts] of open) {
      for (const st of starts) rawNotes.push({ tick: st, endTick: st + tpq, m: key % 128, ch: Math.floor(key / 128), track: tr });
    }
  }

  // Tempo map: tick -> seconds
  tempos.sort((a, b) => a.tick - b.tick);
  if (!tempos.length || tempos[0].tick > 0) tempos.unshift({ tick: 0, uspq: 500000 });
  const segs = [];
  let sec = 0;
  for (let i = 0; i < tempos.length; i++) {
    if (i > 0) sec += (tempos[i].tick - tempos[i - 1].tick) * tempos[i - 1].uspq / 1e6 / tpq;
    segs.push({ tick: tempos[i].tick, sec, uspq: tempos[i].uspq });
  }
  const toSec = (tick) => {
    let s = segs[0];
    for (const g of segs) { if (g.tick <= tick) s = g; else break; }
    return s.sec + (tick - s.tick) * s.uspq / 1e6 / tpq;
  };

  const notes = rawNotes.filter(n => n.ch !== 9); // drop drums
  if (!notes.length) throw new Error('No piano notes found in this MIDI file');

  // Hand assignment: by track (or channel) if there are several parts, else split at middle C.
  const groupKey = (n) => n.track * 16 + n.ch;
  const groups = new Map();
  for (const n of notes) {
    const k = groupKey(n);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(n.m);
  }
  const handOf = new Map();
  if (groups.size >= 2) {
    const avgs = [...groups].map(([k, ms]) => [k, ms.reduce((a, b) => a + b, 0) / ms.length]);
    avgs.sort((a, b) => b[1] - a[1]);
    avgs.forEach(([k], i) => handOf.set(k, i === 0 ? 'R' : 'L'));
    if (groups.size > 2) for (const [k, avg] of avgs) handOf.set(k, avg >= 60 ? 'R' : 'L');
    if (![...handOf.values()].includes('R')) handOf.set(avgs[0][0], 'R');
  }

  const t0 = Math.min(...notes.map(n => toSec(n.tick)));
  const out = notes.map(n => {
    const t = toSec(n.tick) - t0;
    const d = Math.max(0.06, toSec(n.endTick) - toSec(n.tick));
    const h = handOf.size ? handOf.get(groupKey(n)) : (n.m >= 60 ? 'R' : 'L');
    return { m: n.m, t: +t.toFixed(4), d: +d.toFixed(4), h };
  }).sort((a, b) => a.t - b.t || a.m - b.m);

  // de-duplicate identical notes (same pitch, same start)
  const dedup = [];
  for (const n of out) {
    const prev = dedup[dedup.length - 1];
    if (prev && prev.m === n.m && Math.abs(prev.t - n.t) < 0.01) continue;
    dedup.push(n);
  }

  const firstTempoAtStart = segs.filter(g => g.tick <= 0).pop() || segs[0];
  const num = timeSig ? timeSig.num : 4;
  const den = timeSig ? timeSig.den : 4;
  const beatSec = firstTempoAtStart.uspq / 1e6 * (4 / den);
  const firstNoteTick = Math.min(...notes.map(n => n.tick));
  const ticksPerBar = tpq * num * (4 / den);
  const pickupTicks = (ticksPerBar - (firstNoteTick % ticksPerBar)) % ticksPerBar;

  return {
    id: 'midi-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title,
    composer: 'Imported MIDI',
    source: 'midi',
    beatSec,
    beatsPerBar: num,
    pickupSec: pickupTicks ? toSec(firstNoteTick + pickupTicks) - toSec(firstNoteTick) : 0,
    notes: dedup,
  };
}
