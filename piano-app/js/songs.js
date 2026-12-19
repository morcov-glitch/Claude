// Built-in songs (public-domain melodies, simplified arrangements).
// Notation: tokens separated by spaces. "E4/1" = note E4 lasting 1 beat (default 1).
// "C3+E3+G3/2" = chord. "r/1" = rest. "|" is a bar separator (ignored, for readability).

export const BUILTIN_SONGS = [
  {
    id: 'scale-c',
    title: 'C Major Scale',
    composer: 'Warm-up',
    bpm: 90, beatsPerBar: 4, pickup: 0,
    rh: 'C4 D4 E4 F4 | G4 A4 B4 C5 | B4 A4 G4 F4 | E4 D4 C4/2',
    lh: 'r/4 | r/4 | r/4 | r/4 | C3 D3 E3 F3 | G3 A3 B3 C4 | B3 A3 G3 F3 | E3 D3 C3/2',
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    composer: 'L. v. Beethoven',
    bpm: 100, beatsPerBar: 4, pickup: 0,
    rh: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4/1.5 D4/.5 D4/2 | ' +
        'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/1.5 C4/.5 C4/2',
    lh: 'C3/4 | G2/4 | C3/4 | G2/4 | C3/4 | G2/4 | C3/4 | G2/2 C3/2',
  },
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    composer: 'Traditional',
    bpm: 100, beatsPerBar: 4, pickup: 0,
    rh: 'C4 C4 G4 G4 | A4 A4 G4/2 | F4 F4 E4 E4 | D4 D4 C4/2 | ' +
        'G4 G4 F4 F4 | E4 E4 D4/2 | G4 G4 F4 F4 | E4 E4 D4/2 | ' +
        'C4 C4 G4 G4 | A4 A4 G4/2 | F4 F4 E4 E4 | D4 D4 C4/2',
    lh: 'C3/4 | F3/2 C3/2 | F3/2 C3/2 | G2/2 C3/2 | ' +
        'C3/2 G2/2 | C3/2 G2/2 | C3/2 G2/2 | C3/2 G2/2 | ' +
        'C3/4 | F3/2 C3/2 | F3/2 C3/2 | G2/2 C3/2',
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells (chorus)',
    composer: 'J. Pierpont',
    bpm: 120, beatsPerBar: 4, pickup: 0,
    rh: 'E4 E4 E4/2 | E4 E4 E4/2 | E4 G4 C4/1.5 D4/.5 | E4/4 | ' +
        'F4 F4 F4/1.5 F4/.5 | F4 E4 E4 E4/.5 E4/.5 | E4 D4 D4 E4 | D4/2 G4/2 | ' +
        'E4 E4 E4/2 | E4 E4 E4/2 | E4 G4 C4/1.5 D4/.5 | E4/4 | ' +
        'F4 F4 F4/1.5 F4/.5 | F4 E4 E4 E4/.5 E4/.5 | G4 G4 F4 D4 | C4/4',
    lh: 'C3/4 | C3/4 | C3/4 | C3/4 | F3/4 | C3/4 | D3/4 | G2/4 | ' +
        'C3/4 | C3/4 | C3/4 | C3/4 | F3/4 | C3/4 | G2/4 | C3/4',
  },
  {
    id: 'saints',
    title: 'When the Saints Go Marching In',
    composer: 'Traditional',
    bpm: 110, beatsPerBar: 4, pickup: 0,
    rh: 'r C4 E4 F4 | G4/4 | r C4 E4 F4 | G4/4 | r C4 E4 F4 | G4/2 E4/2 | C4/2 E4/2 | D4/4 | ' +
        'r E4 E4 D4 | C4/3 C4 | E4/2 G4/2 | G4 F4/3 | r/2 E4 F4 | G4/2 E4/2 | C4/2 D4/2 | C4/4',
    lh: 'r/4 | C3/4 | r/4 | C3/4 | r/4 | C3/4 | C3/4 | G2/4 | ' +
        'G2/4 | C3/4 | C3/4 | F3/4 | C3/4 | C3/4 | G2/4 | C3/4',
  },
  {
    id: 'lullaby',
    title: 'Lullaby',
    composer: 'J. Brahms',
    bpm: 80, beatsPerBar: 3, pickup: 1,
    rh: 'E4/.5 E4/.5 | G4/2 E4/.5 E4/.5 | G4/2 E4/.5 G4/.5 | C5 B4/1.5 A4/.5 | A4 G4 D4/.5 E4/.5 | ' +
        'F4 D4 D4/.5 E4/.5 | F4/2 D4/.5 F4/.5 | B4/.5 A4/.5 G4 B4 | C5/3',
    lh: 'r/1 | C3/3 | C3/3 | F3/3 | C3/3 | G2/3 | G2/3 | G2/3 | C3/3',
  },
  {
    id: 'minuet-g',
    title: 'Minuet in G (simplified)',
    composer: 'C. Petzold',
    bpm: 110, beatsPerBar: 3, pickup: 0,
    rh: 'D5 G4/.5 A4/.5 B4/.5 C5/.5 | D5 G4 G4 | E5 C5/.5 D5/.5 E5/.5 F#5/.5 | G5 G4 G4 | ' +
        'C5 D5/.5 C5/.5 B4/.5 A4/.5 | B4 C5/.5 B4/.5 A4/.5 G4/.5 | F#4 G4/.5 A4/.5 B4/.5 G4/.5 | A4/3',
    lh: 'G3/2 A3 | B3/3 | C4/3 | B3/3 | A3/3 | G3/3 | D4 B3 G3 | D3/3',
  },
  {
    id: 'fur-elise',
    title: 'Für Elise (opening)',
    composer: 'L. v. Beethoven',
    bpm: 140, beatsPerBar: 3, pickup: 1, // beat = eighth note
    rh: 'E5/.5 D#5/.5 | E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 | A4 r/.5 C4/.5 E4/.5 A4/.5 | ' +
        'B4 r/.5 E4/.5 G#4/.5 B4/.5 | C5 r/.5 E4/.5 E5/.5 D#5/.5 | ' +
        'E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 | A4 r/.5 C4/.5 E4/.5 A4/.5 | ' +
        'B4 r/.5 E4/.5 C5/.5 B4/.5 | A4/3',
    lh: 'r/1 | r/3 | A2/.5 E3/.5 A3/.5 r/1.5 | E2/.5 E3/.5 G#3/.5 r/1.5 | A2/.5 E3/.5 A3/.5 r/1.5 | ' +
        'r/3 | A2/.5 E3/.5 A3/.5 r/1.5 | E2/.5 E3/.5 G#3/.5 r/1.5 | A2/.5 E3/.5 A3/2',
  },
];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function nameToMidi(name) {
  const m = /^([A-Ga-g])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error('Bad note name: ' + name);
  let pc = PC[m[1].toUpperCase()];
  if (m[2] === '#') pc += 1;
  if (m[2] === 'b') pc -= 1;
  return (parseInt(m[3], 10) + 1) * 12 + pc;
}

function parseHand(str, hand, secPerBeat) {
  const notes = [];
  let beat = 0;
  for (const tok of str.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [pitchPart, durPart] = tok.split('/');
    const dur = durPart ? parseFloat(durPart) : 1;
    if (pitchPart !== 'r') {
      for (const p of pitchPart.split('+')) {
        notes.push({ m: nameToMidi(p), t: beat * secPerBeat, d: dur * secPerBeat * 0.95, h: hand });
      }
    }
    beat += dur;
  }
  return notes;
}

// Convert to the common song model used by the app (times in seconds at 100% tempo).
export function compileBuiltin(s) {
  const spb = 60 / s.bpm;
  const notes = [...parseHand(s.rh, 'R', spb), ...parseHand(s.lh, 'L', spb)]
    .sort((a, b) => a.t - b.t || a.m - b.m);
  return {
    id: s.id, title: s.title, composer: s.composer, source: 'builtin',
    beatSec: spb, beatsPerBar: s.beatsPerBar, pickupSec: (s.pickup || 0) * spb,
    notes,
  };
}
