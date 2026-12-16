# Sour Solution: the look

The channel is **Sour Solution**. Photocopied punk zine meets 8-bit: black, bone white and one sour lime. Red only means "it broke the rule". Spray paint, real pages photocopied and stuck up, pixel art, ASCII, 3D Forma props printed as halftone.

> **Current rules (16 December 2026, afternoon). They override anything older below.**
> The user called the graffiti "terrible... all mismatched", the paint streaks "bad", and the painted-wall video "terrible". They pointed at `episodes/2026-12-15-permadeath` (the AI told to sacrifice itself) as the good one, "aside from the transitions". So every new video uses `"look": "clean"`, and the build refuses graffiti, streaks and the old quick cuts.

## What the good one does (copy this, not its story)

Watch it first: `node engine/build.mjs episodes/2026-12-15-permadeath --sheet 54`, then read `work/sheet.jpg`.

1. **One main character, and it acts.** A small lime critter with one eye. We see it wait, stall, get pushed, fall. The viewer follows somebody, not a topic. Give every story one character and one thing that happens to it.
2. **One place.** A dark room, one lamp, a circle on the floor, a crowd watching from the edge. We keep coming back to it, so the viewer always knows where they are. Two or three other plain sets at most.
3. **One story in order.** Asked, stalled, pushed, gave in, and why that is strange. No side facts. If a line needs a new subject, cut it.
4. **Plain plates between the 3D.** Flat black, lime or bone with ONE simple drawing on it: a clock, a counter, a window, a paper. Nothing in the background competing.
5. **One font** (Archivo Black, plus Silkscreen for computer text). Black, bone, lime, and red for the bad moment. Words sit straight, in the same place at the top. No drips, sprays, tilted tags, stickers or texture.
6. **Simple solid shapes** with strong light, easy to read in half a second.

**Transitions** were its weak part: too quick, too many kinds. Now: mostly stay in the place and move the camera; when the scene must change, use one calm passage of about a second that goes through a matching shape (`into`, `outof`, `melt` from `engine/flow.js`), or a plain soft cut on a word. At most two kinds per video.

Helpers: `word`, `cleanSignoff`, `kit`, `actor`, `typed`, `foley` in `engine/set.js`; `paper`, `type`, `label`, `eye`, `dialog`, `clipping` in `engine/sour.js`; detailed models in `engine/studio-kit.sculta`.

## Every video gets its own world

The user's words: "make sure they differ", "visuals need more work, its kinda falling off". What stays the same is the lemon, the fonts, lime and red, the print texture and the captions. Everything else should be new. Used so far: city and drones (stopping), server room (agents), hospital-dark room (permadeath), reading thoughts (gaberil), Watch Dogs-like surveillance city (watched), alarm box at night (alarm), chess board and coins (chess), toy car and crayon drawings (carpool), TV quiz show with red curtains (quiz), cursed VHS tape and a wall of old TVs (tape), you in a hamster wheel that stamps out data, in bright flat-colour sets (data), one night walk along painted walls with ASCII people (data-v2). Add yours to this list.

A prop floating in a black void looks unfinished. Give it the story's own backdrop (the quiz show puts its curtains behind every object). Best of all is **acting**: the little pixel critter creeping toward the right button and then leaping back on the wrong one says more than any label.

## The painted night walk (tried 16 December, the user disliked it: keep only the passages, never the painted walls)

The user's words: "more punk, and watchdogs", graffiti, "make the people and car simpler and maybe ascii", "zoom into that flock camera and come out the humans eye, make it smooth, and like layered like in watchdogs where the city became a voiceline... just not random sped up cuts". `episodes/2026-12-16-data-v2/` is the model to follow, built with `engine/flow.js`:

- **Passages, not transitions.** The camera goes through something in the picture, and what is on the other side has the same shape: camera lens to human iris, peephole to an eye made of people, phone map to the real city, a poster that turns out to hold the last scene, your own pupil. Use `into` (go in), `outof` (come out) and `melt` (both pictures already line up). About 1 second each, always eased with `go`/`path`; the old `turn.*` quick cuts are retired.
- **Things become other things.** `bars()` is one row of boxes that can be a skyline, a barcode, street poles or a voice line, and glides between them. Make up a new one for each story, and choose it for its meaning: the city where you are tracked turns into the barcode you are sold with.
- **8 to 10 sets, not 30 shots.** Inside a set the camera travels (`path([[time, {x,y,z,dist,az,el}], ...])`). A dolly from far to near needs at least a second.
- **Night and paint.** `wall()` is a brick wall full of old tags, `decal()` is paint or paper on it, `poster()` a torn sheet, `tallies()` a count on a cell wall, `facade()` a building with real window holes. Big words are sprayed (`tag` with `edge: INK`), real source pages are pasted up. Keep the light low: the first try looked like daytime.
- **People and cars are ASCII,** the world around them is fine print. `layers(stage, st, print)` does both: give it `world` and `alive`. Cell 14 is right for a figure, 9 for a crowd. Simple shapes read best.
- **Layers like a tracking system:** thin lines from the cameras to the target (`wires`), brackets on it (`lock`), something close to the lens passing by.
- Painted canvases that are used twice must be wiped at the start of the first set, or the end of the video shows up on the cover.

## Models must not look lazy

The user called the earlier 3D "pretty lazy": one grey shape per object, no shadow, and a coarse dot print that hid what detail there was. The fix is `engine/studio.js` with `"studio": true` in `story.json`, and it is now the normal way to show objects:

- Build things from 5 to 15 named parts, each with its own material (bolts, seams, cables, vents, a lens with glass). Parts sharing a prefix are one model: `st.model('car')` gathers `car_*`. `engine/studio-kit.sculta` already has a car, street camera, camera mast, jointed person, phone, front door and wall, power meter, gavel, hand counter, rubber stamp, handcuffs, cardboard box, hamster wheel, and data blocks. Reuse and improve those before making new ones.
- **Look before you use it:** `node engine/models.mjs engine/studio-kit.sculta out.jpg "car,eyecam,YOU"` photographs each model from two sides. If you can't tell what it is in half a second, it isn't finished.
- `st.figure()` is a poseable person (`pose`, `stride`). Let it act: peeking over a payslip, climbing out of a window, ignoring a neighbour. It carries a story better than any label.
- Light every shot with `st.light(...)` and print with `{ mode: 'studio' }`. Put the set on one flat colour (`st.sheet` catches the shadow) and change that colour between shots. White things burn out easily: keep `power` under 2 for a white car on a dark road.
- Two surfaces at the same height flicker in squares. Keep them at least .05 apart.
- A `st.card` that belongs to a model (license plate) must not go through `k.keep`, or `show` hides it.
- This Forma version has no `%`, no `floor`, and won't take a list of shapes as one shape: use `at=[...]`, `array` and `radial`.

## Story

The user said a finished video "feels like it's all over the place". Carry one question from the first line to the last, and let each line be caused by the one before it. If a fact needs a new subject, it belongs in another video.

## Pace

The user wants it to hold people with short attention spans. Then they said it had become "a bit too fast, even just half a second longer", so viewers can take in what is going on. So: a new shot about every 2 to 2.5 s, something new landing on the stressed words inside it, one thing to read at a time, and a moment to read it after the voice stops. Length follows the story, 30 to 80 seconds.

## Older quick transitions (retired, kept for old episodes)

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

Set `"pace": {"comma": 0.28, "stop": 0.78}` in every `story.json` (it was 0.1 and 0.2 until the user asked for half a second more). Speech models pause at random (0.3 to 0.7 s), which the user noticed as "weird pacing"; this resets every silence. Then choose the few long ones yourself with `pause` on a beat: about 0.9 between beats, 1.1 just before or after the line that should land. Keep shot lengths even too: few over 3 seconds.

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
- Short words that flip the meaning ("isn't", "can't", "didn't") get swallowed: "America isn't China" came out as "America is in China" in four takes of six. Write "is not", and read the final transcription for exactly this kind of mistake.
- A sound effect on the first letter of a name can change it ("Flock" was heard as "Block"). Keep transitions and hits at least .3 s away from names.
