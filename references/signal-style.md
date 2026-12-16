# Signal: the look

A night city seen through a security system. Dark Forma solids with lit edges, tracking brackets, laser gates, glitches on the cut, real source pages. The user asked for "Watch Dogs, that cybersecurity feel". Take the mood, never that game's logos, characters or interface art.

Colour carries meaning: the level's key colour (cyan for intermediate, amber for everyone, lime for advanced) is normal, red is always "this broke a rule", amber is "what should happen". Everything else is black, grey and cold white.

## What the user wants from it

- **Show what is being said, as it is said.** Name a company and its logo appears; name a model and its name card lands; cite a test and the real page is on screen with the sentence lit up. Aim for a new image or event every 1 to 2 seconds.
- **No lecture at the end.** Finish on the sting.

## Rules

- **Never glitch, tilt or cover a number.** A torn 29 reads as 28. Face numbers flat to the camera, keep `fx.glitch` at 0 while they are up, and check them at phone size.
- **On-screen text is a claim too.** No invented logs, IP addresses, coordinates or fake terminal output. Labels say what is true of the story or what the drone is doing.
- **Logos identify, they don't decorate.** Don't alter a mark into an insult or imply the company made the video. The description says it isn't affiliated. Never put a logo beside something the company didn't do.
- **Glitch is punctuation.** 0.1 to 0.5 s on cuts and impacts, otherwise it becomes noise. Keep full-screen red flashes to single hits, never strobing: that can trigger seizures.
- **The voice wins.** The build prints how far it sits above the effects; keep it over 9 dB.
- The drone is the recurring character for "an AI agent". Give each story a new situation, not a re-skin of the gate scene.

## Using it

`story.json`: `"style": "signal"`, `"bed": 0.05` (the low hum), `letters` (3D words and numbers), `logos` (`{"logo_big": {"icon": "openai", "height": 5, "depth": 0.7}}`; names are the files in `node_modules/@lobehub/icons-static-svg/icons`), `hot` (caption words on the key colour), `alarm` (on red).

`scene.js` returns `t => { pose things; return ui => { draw overlays } }`. Shared parts are in `engine/signal-kit.sculta`; story-specific props go in the episode's `props.sculta`.

- `stage.drone(logo).pose(t, {x, y, z, ry, pitch, bank, eye})`, faces +X
- `stage.city({keep, tall, seed})` (leave the avenue and the camera's path empty or the camera ends up inside a tower), `stage.ground()`, `stage.route(points)`, `stage.crowd(part, n)`
- `stage.fx.glitch | flash | dim`, set every frame
- `ui.track(stage.frameOf(obj), {label, sub, color, k})`, `ui.tag(...)`, `ui.icon(...)`, `ui.receipt(...)`
- Sounds: `glitch sub impact beep type alarm whoosh rise lock rotor`

Framing: shoot down the avenue (`az` 75 to 95, or -70 to -90) because it is the only long clear view. Overlays live between y 190 and 1300; captions sit at 1400.
