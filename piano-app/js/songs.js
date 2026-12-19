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
  // ------------------------------------------------------------ beginner
  {
    id: 'mary-lamb',
    title: 'Mary Had a Little Lamb',
    composer: 'Traditional',
    bpm: 110, beatsPerBar: 4, pickup: 0,
    rh: 'E4 D4 C4 D4 | E4 E4 E4/2 | D4 D4 D4/2 | E4 G4 G4/2 | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4/4',
    lh: 'C3/4 | C3/4 | G2/4 | C3/4 | C3/4 | C3/4 | G2/4 | C3/4',
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    composer: 'Traditional',
    bpm: 100, beatsPerBar: 4, pickup: 0,
    rh: 'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4/2 | E4 F4 G4/2 | ' +
        'G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 | G4/.5 A4/.5 G4/.5 F4/.5 E4 C4 | C4 G3 C4/2 | C4 G3 C4/2',
    lh: 'C3/4 | C3/4 | C3/4 | C3/4 | C3/2 G2/2 | C3/2 G2/2 | C3/4 | C3/4',
  },
  {
    id: 'row-boat',
    title: 'Row, Row, Row Your Boat',
    composer: 'Traditional',
    bpm: 200, beatsPerBar: 6, pickup: 0, // beat = eighth note (6/8)
    rh: 'C4/3 C4/3 | C4/2 D4 E4/3 | E4/2 D4 E4/2 F4 | G4/6 | C5 C5 C5 G4 G4 G4 | E4 E4 E4 C4 C4 C4 | G4/2 F4 E4/2 D4 | C4/6',
    lh: 'C3/6 | C3/6 | C3/6 | C3/6 | C3/6 | C3/6 | G2/6 | C3/6',
  },
  {
    id: 'london-bridge',
    title: 'London Bridge Is Falling Down',
    composer: 'Traditional',
    bpm: 110, beatsPerBar: 4, pickup: 0,
    rh: 'G4/1.5 A4/.5 G4 F4 | E4 F4 G4/2 | D4 E4 F4/2 | E4 F4 G4/2 | ' +
        'G4/1.5 A4/.5 G4 F4 | E4 F4 G4/2 | D4/2 G4/2 | E4 C4/3',
    lh: 'C3/4 | C3/4 | G2/4 | C3/4 | C3/4 | C3/4 | G2/4 | C3/4',
  },
  {
    id: 'happy-birthday',
    title: 'Happy Birthday',
    composer: 'M. & P. Hill',
    bpm: 100, beatsPerBar: 3, pickup: 1,
    rh: 'G4/.75 G4/.25 | A4 G4 C5 | B4/2 G4/.75 G4/.25 | A4 G4 D5 | C5/2 G4/.75 G4/.25 | ' +
        'G5 E5 C5 | B4 A4 F5/.75 F5/.25 | E5 C5 D5 | C5/3',
    lh: 'r/1 | C3/3 | G2/3 | G2/3 | C3/3 | C3/3 | F3/3 | C3/2 G2 | C3/3',
  },
  // ------------------------------------------------------------ holiday
  {
    id: 'silent-night',
    title: 'Silent Night',
    composer: 'F. X. Gruber',
    bpm: 160, beatsPerBar: 6, pickup: 0, // beat = eighth note (6/8)
    rh: 'G4/1.5 A4/.5 G4 E4/3 | G4/1.5 A4/.5 G4 E4/3 | D5/2 D5 B4/3 | C5/2 C5 G4/3 | ' +
        'A4/2 A4 C5/1.5 B4/.5 A4 | G4/1.5 A4/.5 G4 E4/3 | A4/2 A4 C5/1.5 B4/.5 A4 | G4/1.5 A4/.5 G4 E4/3 | ' +
        'D5/2 D5 F5/1.5 D5/.5 B4 | C5/3 E5/3 | C5/1.5 G4/.5 E4 G4/1.5 F4/.5 D4 | C4/6',
    lh: 'C3/6 | C3/6 | G2/6 | C3/6 | F3/6 | C3/6 | F3/6 | C3/6 | G2/6 | C3/6 | C3/3 G2/3 | C3/6',
  },
  {
    id: 'merry-christmas',
    title: 'We Wish You a Merry Christmas',
    composer: 'Traditional',
    bpm: 140, beatsPerBar: 3, pickup: 1,
    rh: 'G4 | C5 C5/.5 D5/.5 C5/.5 B4/.5 | A4 A4 A4 | D5 D5/.5 E5/.5 D5/.5 C5/.5 | B4 G4 G4 | ' +
        'E5 E5/.5 F5/.5 E5/.5 D5/.5 | C5 A4 G4/.5 G4/.5 | A4 D5 B4 | C5/3',
    lh: 'r/1 | C3/3 | F3/3 | D3/3 | G2/3 | C3/3 | F3/3 | G2/3 | C3/3',
  },
  // ------------------------------------------------------------ classical & folk
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    composer: 'Traditional',
    bpm: 90, beatsPerBar: 3, pickup: 1,
    rh: 'G3 | C4/2 E4/.5 C4/.5 | E4/2 D4 | C4/2 A3 | G3/2 G3 | C4/2 E4/.5 C4/.5 | E4/2 D4 | G4/2 E4 | ' +
        'G4/2 E4/.5 C4/.5 | E4/2 D4 | C4/2 A3 | G3/2 G3 | C4/2 E4/.5 C4/.5 | E4/2 D4 | C4/3',
    lh: 'r/1 | C3/3 | C3/3 | F3/3 | C3/3 | C3/3 | G2/3 | C3/3 | C3/3 | C3/3 | F3/3 | C3/3 | C3/3 | G2/3 | C3/3',
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    composer: 'Traditional',
    bpm: 110, beatsPerBar: 3, pickup: 1,
    rh: 'A4 | C5/2 D5 | E5/1.5 F5/.5 E5 | D5/2 B4 | G4/1.5 A4/.5 B4 | C5/2 A4 | A4/1.5 G#4/.5 A4 | B4/2 G#4 | E4/2 A4 | ' +
        'C5/2 D5 | E5/1.5 F5/.5 E5 | D5/2 B4 | G4/1.5 A4/.5 B4 | C5/1.5 B4/.5 A4 | G#4/1.5 F#4/.5 G#4 | A4/3',
    lh: 'r/1 | A2/3 | C3/3 | G2/3 | E2/3 | A2/3 | F2/3 | E2/3 | E2/3 | A2/3 | C3/3 | G2/3 | E2/3 | A2/3 | E2/3 | A2/3',
  },
  {
    id: 'canon-d',
    title: 'Canon in D (simplified)',
    composer: 'J. Pachelbel',
    bpm: 64, beatsPerBar: 4, pickup: 0,
    rh: 'F#5/2 E5/2 | D5/2 C#5/2 | B4/2 A4/2 | B4/2 C#5/2 | ' +
        'D5 C#5 B4 A4 | G4 F#4 G4 E4 | D4 F#4 A4 G4 | F#4 D4 F#4 E4 | D4+F#4+A4/4',
    lh: 'D3/2 A2/2 | B2/2 F#2/2 | G2/2 D2/2 | G2/2 A2/2 | D3/2 A2/2 | B2/2 F#2/2 | G2/2 D2/2 | G2/2 A2/2 | D2/4',
  },
  {
    id: 'mountain-king',
    title: 'In the Hall of the Mountain King',
    composer: 'E. Grieg',
    bpm: 112, beatsPerBar: 4, pickup: 0,
    rh: 'A3/.5 B3/.5 C4/.5 D4/.5 E4/.5 C4/.5 E4 | D#4/.5 B3/.5 D#4 D4/.5 Bb3/.5 D4 | ' +
        'A3/.5 B3/.5 C4/.5 D4/.5 E4/.5 C4/.5 E4/.5 A4/.5 | G4/.5 E4/.5 C4/.5 E4/.5 G4/2 | ' +
        'A4/.5 B4/.5 C5/.5 D5/.5 E5/.5 C5/.5 E5 | D#5/.5 B4/.5 D#5 D5/.5 Bb4/.5 D5 | ' +
        'A4/.5 B4/.5 C5/.5 D5/.5 E5/.5 C5/.5 E5/.5 A5/.5 | G5/.5 E5/.5 C5/.5 E5/.5 G5/2 | A4/4',
    lh: 'A2 E2 A2 E2 | B2 B2 B2 B2 | A2 E2 A2 E2 | E2 E2 E2 E2 | ' +
        'A2 E2 A2 E2 | B2 B2 B2 B2 | A2 E2 A2 E2 | E2 E2 E2 E2 | A2/4',
  },
  {
    id: 'bach-prelude',
    title: 'Prelude in C (opening)',
    composer: 'J. S. Bach',
    bpm: 60, beatsPerBar: 4, pickup: 0,
    // each half-bar: two low notes in the left hand, then a 6-note pattern in the right hand
    ...prelude([
      ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'], ['B3', 'D4', 'G4', 'D5', 'F5'],
      ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'],
      ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5'],
    ]),
  },
  {
    id: 'gymnopedie',
    title: 'Gymnopédie No. 1 (opening)',
    composer: 'E. Satie',
    bpm: 72, beatsPerBar: 3, pickup: 0,
    rh: 'r/3 | r/3 | r/3 | r/3 | r F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4/3 | F#4/3 | r/3',
    lh: 'G2 B3+D4+F#4/2 | D2 A3+C#4+F#4/2 | G2 B3+D4+F#4/2 | D2 A3+C#4+F#4/2 | G2 B3+D4+F#4/2 | ' +
        'D2 A3+C#4+F#4/2 | G2 B3+D4+F#4/2 | D2 A3+C#4+F#4/2 | G2 B3+D4+F#4/2 | D2 A3+C#4+F#4/2',
  },
];

// Bach-style broken chords: per half bar LH plays n1 n2, RH plays n3 n4 n5 n3 n4 n5 (16ths).
function prelude(bars) {
  const lh = [], rh = [];
  for (const [a, b, c, d, e] of bars) {
    for (let half = 0; half < 2; half++) {
      lh.push(`${a}/.25 ${b}/.25 r/1.5`);
      rh.push(`r/.5 ${c}/.25 ${d}/.25 ${e}/.25 ${c}/.25 ${d}/.25 ${e}/.25`);
    }
  }
  return { lh: lh.join(' | '), rh: rh.join(' | ') };
}


// difficulty (1 easy .. 3 harder) and category for the library filters
export const SONG_META = {
  'scale-c': [1, 'beginner'], 'mary-lamb': [1, 'beginner'], 'twinkle': [1, 'beginner'], 'frere-jacques': [1, 'beginner'],
  'london-bridge': [1, 'beginner'], 'row-boat': [1, 'beginner'], 'ode-to-joy': [1, 'classical'],
  'happy-birthday': [2, 'beginner'], 'jingle-bells': [2, 'holiday'], 'saints': [2, 'beginner'],
  'merry-christmas': [2, 'holiday'], 'silent-night': [2, 'holiday'], 'amazing-grace': [2, 'classical'],
  'lullaby': [2, 'classical'], 'canon-d': [2, 'classical'], 'gymnopedie': [2, 'classical'],
  'greensleeves': [3, 'classical'], 'minuet-g': [3, 'classical'], 'mountain-king': [3, 'classical'],
  'fur-elise': [3, 'classical'], 'bach-prelude': [3, 'classical'],
};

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
    level: (SONG_META[s.id] || [2])[0], cat: (SONG_META[s.id] || [2, 'classical'])[1],
    beatSec: spb, beatsPerBar: s.beatsPerBar, pickupSec: (s.pickup || 0) * spb,
    notes,
  };
}
