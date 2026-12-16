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

## Rules

- Numbers are counted things (100 pixel eyes, 29 open), flat to camera, never torn or covered.
- Show the real page (`engine/receipt.mjs`, then `clipping`), with the sentence highlighted.
- Company named → its logo. Don't deface a logo.
- End on the sting, then under a second of the lemon and the name. No lecture.
- No strobing: keep full-screen light/dark flips under 3 a second.
- Spray over anything light needs `edge: INK` or it can't be read.

## Voice and sound

- Narrator: `models-cache/tts/bin/python engine/narrate.py episodes/<slug>` makes takes of the whole script in one go. Pick the one that reads the script exactly and runs 25 to 30 s, save it as `voice/full.wav`. The chosen character is "wired": young, gritty, fast, telling a friend. The user's own recording as `voice/full.m4a` works the same way.
- Music is a generated punk band (`engine/music.mjs`), so no licence and no revenue split. It drops on the hook and **goes dead silent when the story stops**. Silence is the loudest effect we have.
- The user's sound library goes in `sounds/` (see its README) and overrides the generated effects.
- Keep the voice over 9 dB above the rest; the build prints it. `--audio` redoes sound only, in seconds.

## Building blocks

`engine/sour.js`: `paper`, `type`, `spray`, `tag`, `label`, `eye`, `lemon`, `clipping`, `turn`. `print(g, t, {mode: 'photo'|'ascii'|'pixel', cell, gain, inv})` prints the 3D scene. 3D helpers (`drone`, `city`, `prop`, `crowd`, `shot`) are in `references/signal-style.md`. Props: `engine/sour-kit.sculta`. `cue(beat, 'word', nth)` gives the moment a word is said.
