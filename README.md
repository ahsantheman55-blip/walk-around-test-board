# Ultimate Pretty Chess: Walk Around the Test Board

Version 1 web prototype.

Live page: https://ahsantheman55-blip.github.io/walk-around-test-board/

## What it is

A screen reader friendly web prototype for Ultimate Pretty Chess. You step around the outside of a test board like a chess analyst or observer. Spatial stereo sound through ordinary earphones and haptic cues play together as you touch or step across squares, so the board can sit in your head while you explore where the pieces are going.

## Files

- `index.html`: page structure, landmarks, controls and the limits section.
- `styles.css`: plain styling with large focus outlines and a dimmed style for squares outside the current sector.
- `positions.js`: the four test positions, with FEN, piece lists, sector annotations, notes, key squares, a confirmatory traversal and a sample combination for the Swirl Simulator.
- `spatial-haptics.js`: the HRTF binaural spatial audio engine, the analyst vantage geometry, the haptic engine and the Swirl Simulator stages.
- `app.js`: controls, keyboard, pointer drag, speech, saved settings and the live status region.
- `.nojekyll`: lets GitHub Pages serve the files as they are.

## The four test positions

1. Kasparov vs Karpov, 1985 World Championship Game 16, after 16...Nd3, the octopus knight on d3.
2. Carlsen vs Anand, 2014 World Championship Game 11, after 27...Rb4, queenside tension against Carlsen's king blockade on e4.
3. Kasparov vs Karpov, 1984 World Championship Game 9, after 46.b4, the fixed-pawn knight blockade ending.
4. Knight on e5 eyeing f7 Tactical Test, a constructed teaching position for the Pretty Chess versus Ultimate Accurate mode example.

The three championship positions were replayed from the published game scores with python-chess, and every sample combination was checked move by move for legality.

## Walk Around the Test Board

- Eight analyst vantage points: White's Camp (South), White Queenside Corner, Queenside (West), Black Queenside Corner, Black's Camp (North), Black Kingside Corner, Kingside (East) and White Kingside Corner.
- Step Clockwise and Step Anticlockwise move around the board as seen from above.
- Cross Over the Centre jumps to the opposite vantage point, for example White's Camp to Black's Camp or Kingside to Queenside, and announces the new orientation.
- Part-of-Board Observer View keeps only the squares in your current sector active and dims the others. The sector follows your vantage point, or you can choose White's camp, Black's camp, Kingside, Queenside or Centre.
- Whole-Board-from-That-Part View presents all 64 squares from your observer's rotated perspective.
- The board is drawn as the analyst sees it for the four sides. Corner vantages look diagonally, so the drawn grid uses the neighbouring camp's square-on layout, while the sound and spoken directions keep the diagonal perspective.

## Sound and haptics

- Web Audio `PannerNode` with `panningModel = "HRTF"` places each square left or right and near or far relative to your vantage point.
- Far squares are quieter and lose brightness through a low-pass filter. A short stereo delay adds a light room reflection.
- Haptics use `navigator.vibrate`. Where vibration is missing, as on most desktop browsers, the cue is named in the status area instead.
- Cues: flow landing bump, departure identity for pawn, knight, bishop, rook, queen and king, capture, confirmatory or observer's haptic, opportunity and soft question mark in Pretty Chess Mode, accurate cue in Ultimate Accurate Mode, blockade hum and closing bracket, and a reorientation cue.

## Temporary Swirl Simulator

Temporary until Pixel Buds Pro head tracking arrives. It sweeps spatial stereo around the position's sample combination with a small orbiting swirl, in four escalating stages:

1. Stage 1: faint whisper, a hint of an idea.
2. Stage 2: muted, steadying confirmation hint.
3. Stage 3: bold commit nudge.
4. Stage 4: decisive breakthrough burst, bang, bang, bang.

## Keyboard

- Arrow keys: step square by square in the analyst's own directions.
- Enter or Space: hear the square's full details.
- D: departure identity. C: capture cue. B: blockade hum and closing bracket. Home: nearest left square.
- Square brackets: step anticlockwise or clockwise. X: cross over the centre. V: switch viewing mode. S: sweep current view. M: switch chess mode.

## Settings

Stereo Width, Rank Depth Roll-Off, Room Warmth, Master Volume, Haptic Intensity, Sweep Speed, Speech Rate and Tutor Voice (preferring English UK). They are saved in localStorage, and Reset Defaults restores them.

## Known limits

- Not yet tested on a physical Pixel 11 Pro, real earphones, TalkBack, Jieshuo or VoiceOver.
- Front and back depth is harder to judge than left and right without head tracking.
- Browser vibration support varies, and desktop browsers usually have none.
