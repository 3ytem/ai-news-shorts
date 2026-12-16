# Sour Solution: the look

The channel is **Sour Solution**. Photocopied punk zine meets 8-bit: black, bone white and one sour lime. Red only means "it broke the rule". Spray paint, real pages photocopied and stuck up, pixel art, ASCII, 3D Forma props printed as halftone.

The user's brief: "pretty punk... ascii pixel art etc the whole nine yards, graffiti, **don't make it all that though**". So each shot gets ONE loud idea (a spray tag, or ASCII, or pixels, or giant type), on a plain sheet. If two are fighting, remove one.

## Every video gets its own world

The user's words: "make sure they differ", "visuals need more work, its kinda falling off". What stays the same is the lemon, the fonts, lime and red, the print texture and the captions. Everything else should be new. Used so far: city and drones (stopping), server room (agents), hospital-dark room (permadeath), reading thoughts (gaberil), Watch Dogs-like surveillance city (watched), alarm box at night (alarm), chess board and coins (chess), toy car and crayon drawings (carpool), TV quiz show with red curtains (quiz), cursed VHS tape and a wall of old TVs (tape). Add yours to this list.

A prop floating in a black void looks unfinished. Give it the story's own backdrop (the quiz show puts its curtains behind every object). Best of all is **acting**: the little pixel critter creeping toward the right button and then leaping back on the wrong one says more than any label.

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

**Explain it.** The user said a video "doesn't really explain things very well". Someone who has never heard of the story should follow it with no background: name who did it, what it is in plain words, what happened, and why that matters to them, in that order. Read the script cold and cut or explain every word a parent wouldn't know.

**Hook.** Under 12 words, and it states the strangest true thing rather than teasing it: "The new GPT would rather make something up than say: I don't know." The last line should answer the first.

**When a video praises something,** give about a third of it to the downsides.

**Politics:** say who paid or said what, from filings and letters, for every side, and let the viewer judge. **Jokes about a public person** stay on what they publicly said or posted: never their family, looks or private life, and draw a stick figure, not their face. Surveillance and crime stories: no real victims' names.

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

- **Narrator:** one fixed voice, `assets/narrator.wav` (synthetic): a calm, low man, like a late-night true crime host. The user called the first, high and hyped one annoying. `models-cache/tts/bin/python engine/narrate.py episodes/<slug>` makes takes of the whole script in that voice. `engine/comp.mjs` then joins the best reading of every line. `"voice": {"tempo": 1.05}` in `story.json` tightens it. The user's own recording as `voice/full.m4a` works the same way.
- A beat with `"fx": "strange"` gets an inhuman double voice. Use it for words the AI itself made up or wrote, once per video at most.
- **Lots of sound effects.** The user asked for more, twice. Every transition makes its own noise automatically; on top of that give each slam, spray, object and camera move a sound, and layer two or three on the big hits. For creepy parts: `heart breath whisper murmur creak hinge sting static fall drip`, plus `"bed": {"dread": 0.12}` for dark air with no beat or tune. Then leave one moment nearly silent so it lands.
- **Tactile sounds.** The user wants to feel things being touched: `key flip toggle latch shutter slide crumple tape rubber coin glass wood servo scan click pop`. Match the material (plastic button = `rubber` + `toggle` + a little `glass`; falling coins = `coin`, one per coin you can see) and put one on every contact, not just on the cuts.
- **No music in the video.** The user had the song removed and later asked for suggestions instead: put them in `songs`. Sound effects only, and real silence around the line that matters most. (`engine/music.mjs` still exists if they ever ask.)
- The user's sound library goes in `sounds/` (see its README) and overrides the generated effects.
- Keep the voice over 9 dB above the rest; the mixer sets the effects to land near 11 dB and the build prints it. `--audio` redoes sound only, in seconds.

## Building blocks

`engine/sour.js`: `paper`, `type`, `spray`, `tag`, `label`, `eye`, `critter` (one AI agent), `dialog` and `pointer` (8-bit windows), `lemon`, `clipping`, `turn`. `print(g, t, {mode: 'photo'|'ascii'|'pixel', cell, gain, inv})` prints the 3D scene. 3D helpers (`drone`, `city`, `prop`, `crowd`, `shot`) are in `references/signal-style.md`. Props: `engine/sour-kit.sculta`.

`engine/set.js` (import from `'set'`) is the stage crew, so a scene file only holds what's new:
- `kit(stage)`: `show(...)` hides everything else, `dim`, `dark(power)` for one lamp, `prop`, `crowd`, `group`, `glowBody(prop, color, amount)`, `actor(color)` (a 3D critter with an `eye()`), `look`.
- `slam` (big word landing on a moment), `typed`, `sprite`, `signoff`, `badge`, and `foley(list)` for sounds (`p` one, `many` a run, `spray`).
- Models face +X and +Y is screen right. The camera at `az: 90` looks straight at their face. `letters` and `logos` from `story.json` face sideways: turn them `rotation.y = Math.PI / 2`.
- `stage.frameOf(object)` gives where a 3D thing is on screen, for pinning a label to it. A label that is meant to overlap takes `{loose: true}`.
- A critter's eye goes right through its head. When one faces away, hide the pupil and paint the eye its body colour (see `eyeOf` in the tape episode).
- The `strange` voice is easily buried: keep slams off those words and put the sting just after them. Then check the transcription still hears the line.
- A wrong sound name stops the render; the list is in `engine/sfx.mjs`.
 `cue(beat, 'word', nth)` gives the moment a word is said.
