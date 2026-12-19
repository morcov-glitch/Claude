# PianoNest

A home piano trainer for iPad: songs scroll by as falling notes or sheet music,
you play on your real piano, and the iPad microphone checks the notes you hit.
No subscription, no account, and it works offline once it's installed.

## Features
- **Falling notes** onto an on-screen keyboard, or a scrolling **grand staff** (sheet view).
- **Wait for me**: the song pauses until you play the right note or chord.
- **Left / Both / Right** hand practice, with optional **Play other hand** accompaniment.
- **Tempo** from 30% to 120%, plus a **Listen** button that plays the song for you.
- **Stars and progress** saved per song. The 3rd star needs both hands at 100% tempo.
- **Import MIDI**: add your own songs as `.mid` files. Hands are assigned per track, or split at middle C.
- **Mic test** screen with a sensitivity slider, for tuning to your piano and room.
- Tap the on-screen keys if no microphone is available.
- **Playful feedback**: Nesty the bird mascot reacts to your playing. There are particle bursts and
  pop-ups on every hit, streak milestones, glowing light beams over the next keys, a 3-2-1-Go countdown,
  and confetti with star animations at the end.
- **Cute sound effects** (all synthesized, no audio files), with an on/off button. While the mic is
  listening, effects play only above ~5.6 kHz, which the note detector ignores, so they can't
  register as piano notes.

## Install on the iPad
1. Host the folder over HTTPS (the microphone only works on HTTPS). With GitHub Pages:
   in the repo go to *Settings → Pages*, set *Source: Deploy from a branch*, pick the branch
   and `/ (root)`, and save. The app is then at `https://<user>.github.io/<repo>/piano-app/`.
2. On the iPad, open that URL in **Safari**, tap **Share → Add to Home Screen**.
3. Start it from the home screen icon and allow microphone access when asked.

## Tips for reliable note detection
- Put the iPad on the music stand, close to the piano's speakers. Moderate volume works best.
- Use **Mic test** first: single notes should show up reliably and silence should show nothing.
  Raise sensitivity if notes are missed; lower it if the app accepts notes you didn't play.
- Detection is strongest for melodies and simple chords. In big low-register chords the app
  can't always tell an octave from a harmonic, so it errs on the lenient side there.
- Keep "Play other hand" off when practising both hands; the app would hear its own playback.

## Adding songs
- **MIDI files**: "easy piano" arrangements with two tracks (right hand and left hand) work best.
- **Built-in songs** live in `js/songs.js` in a compact text notation (`E4/1`, `C3+E3+G3/2`, `r/1`).

## Files
`index.html`, `styles.css`, `js/app.js` (UI and practice logic), `js/audio.js` (synth and
microphone note detection), `js/render.js` (canvas drawing), `js/midi.js` (MIDI parser),
`js/songs.js` (built-in songs), `js/fx.js` (sound effects and particles), `sw.js` (offline cache: bump `VERSION` after changes),
`manifest.webmanifest`, `icons/`.
