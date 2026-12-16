# Sour Solution: the look

The channel is **Sour Solution**. Photocopied punk zine meets 8-bit: black, bone white and one sour lime. Red only means "it broke the rule". Spray paint, real pages photocopied and stuck up, pixel art, ASCII, 3D Forma props printed as halftone.

The user's brief: "pretty punk... ascii pixel art etc the whole nine yards, graffiti, **don't make it all that though**". So each shot gets ONE loud idea (a spray tag, or ASCII, or pixels, or giant type), on a plain sheet. If two are fighting, remove one.

## Pace

The user wants it to hold people with short attention spans. A new shot about every 1.5 s or faster, something new landing on nearly every stressed word inside it, and no shot that only holds. 25 to 30 seconds in total.

## One scene turns into the next

The reference was the way Watch Dogs' ctOS film morphs between scenes. Take the idea, never its art, layouts or logos. Choose the transition for what it means, and don't use the same one twice in a row:

| `turn.` | What happens | Good for |
|---|---|---|
| `hole` | fly through a hole in the picture (a logo's centre, a pupil, a smashed wall) | going inside something, cause to effect |
| `shatter` | picture breaks into pieces that land as the next one | impact, a claim turning into evidence |
| `tear` | page ripped down the middle | contradiction, leaving a document |
| `flood` | spray paint fills the screen, next scene is under it | proof, a reveal |
| `line` | squeezed to one line that opens again | braking, switching off, a change of mood |
| `mosaic` | pixels swallow the picture | old version to new version |
| `blades` | propeller sweeps it away | movement, a new route |
| `strips` | scissor-cut strips slide apart | quick jump to big type |

Use it in a shot as `via: [turn.hole, seconds, options, lead]`. Inventing a new one for a story is better than reusing these.

## What to talk about

The user wants **scary and true**, and says what could go wrong, not what's useful about it. So: find the worst thing that really happened or was really measured, show what it could mean for a normal person, and keep one honest beat near the end that gives its real size ("most of these were low stakes", "their safety limits were turned down"). They like that beat. Then end on the sting.

Real quotes from the AI or the investigators beat any line we could write. Look for them in the primary source, quote them word for word, and show where they came from.

**Say how strange it is.** The user wants viewers reminded that this is artificial intelligence, a computer program, and that it's weird for one to think like this. Say it plainly once or twice ("why is a machine checking its emotions?"), right next to the quote, without claiming it feels anything.

## Pacing

Set `"pace": {"comma": 0.1, "stop": 0.2}` in every `story.json`. Speech models pause at random (0.3 to 0.7 s), which the user noticed as "weird pacing"; this resets every silence. Then choose the few long ones yourself with `pause` on a beat: about 0.3 normally, 0.5 to 0.7 only just before or after the line that should land. Keep shot lengths even too: nothing over about 2 seconds unless it's the quiet moment.

## Rules

- Numbers are counted things (100 pixel eyes, 29 open), flat to camera, never torn or covered.
- Show the real page (`engine/receipt.mjs`, then `clipping`), with the sentence highlighted.
- Company named → its logo. Don't deface a logo.
- End on the sting, then under a second of the lemon and the name. No lecture.
- No strobing: the build counts light/dark flips and warns above 3 a second. A single blackout is scarier than a flicker anyway.
- Spray lettering is Rubik Wet Paint. The user found the earlier graffiti font hard to read, so anything sprayed must be readable in half a second.
- In dark 3D rooms, keep the spotlight low (about 60) or the print pass turns it all white, and give faces some `emissive` so they show.
- Spray over anything light needs `edge: INK` or it can't be read.

## Voice and sound

- **Narrator:** one fixed voice, `assets/narrator.wav` (synthetic): a calm, low man, like a late-night true crime host. The user called the first, high and hyped one annoying. `models-cache/tts/bin/python engine/narrate.py episodes/<slug>` makes takes of the whole script in that voice. Pick the one that reads the script exactly, with pitch near 105 Hz, and save it as `voice/full.wav`. `"voice": {"tempo": 1.05}` in `story.json` tightens it. The user's own recording as `voice/full.m4a` works the same way.
- A beat with `"fx": "strange"` gets an inhuman double voice. Use it for words the AI itself made up or wrote, once per video at most.
- **Lots of sound effects.** The user asked for more, twice. Every transition makes its own noise automatically; on top of that give each slam, spray, object and camera move a sound, and layer two or three on the big hits. For creepy parts: `heart breath whisper murmur creak hinge sting static fall drip`, plus `"bed": {"dread": 0.12}` for dark air with no beat or tune. Then leave one moment nearly silent so it lands.
- **No music.** The user had the song removed. Sound effects only, and real silence around the line that matters most. (`engine/music.mjs` still exists if they ever ask.)
- The user's sound library goes in `sounds/` (see its README) and overrides the generated effects.
- Keep the voice over 9 dB above the rest; the build prints it. `--audio` redoes sound only, in seconds.

## Building blocks

`engine/sour.js`: `paper`, `type`, `spray`, `tag`, `label`, `eye`, `critter` (one AI agent), `dialog` and `pointer` (8-bit windows), `lemon`, `clipping`, `turn`. `print(g, t, {mode: 'photo'|'ascii'|'pixel', cell, gain, inv})` prints the 3D scene. 3D helpers (`drone`, `city`, `prop`, `crowd`, `shot`) are in `references/signal-style.md`. Props: `engine/sour-kit.sculta`. `cue(beat, 'word', nth)` gives the moment a word is said.
