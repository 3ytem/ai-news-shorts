# The Bench: the look

Stop-motion toys on one sheet of coloured paper. Props move 12 times a second while the voice and captions run smoothly; that stepping, the hard light and the paper grain are the signature, and the engine does them for you. It should look like someone built it on a desk.

Each level has its own paper colour (`LOOKS` in `engine/stage.js`): red, bone, dark green. Prop colours: bone, ink, orange, teal, yellow. Orange always means "the thing to look at", so use it sparingly.

## Rules that keep it good

- **Numbers are things.** 29% is 29 robots out of 100 jumping forward, all of them visible and countable. No chart overlays.
- **Every beat has an event that lands on a word.** Get the time with `cue(beat, 'word', nth)`; never hard-code seconds, because a new voice changes them.
- **Nothing sits still for more than a second and a half.** If the voice is setting something up, let the props arrive during it.
- **Each episode gets its own action.** Reusing the wind-up robot as a recurring character is good, and so are the mug and pencil. Reusing a whole scene is the template problem.
- **Faces toward camera.** Cheat signs so the viewer can read them, even if the character logically couldn't.
- **Never use neon, glowing brains, circuit boards, Matrix code, stock clips or logos.** That is what slop looks like.
- **No music by default**, just physical sounds (`tick clunk thud snap pop scrape whirr`).

## Framing

Portrait is narrow: at `dist: 17` about 3.5 units either side of centre horizontally. Make characters travel toward the camera (`az` 50 to 60 for something facing +X), not across it. Keep action in the top two thirds; captions sit at 73% height and the Shorts buttons cover the bottom and right edge.

## Forma notes

- Each named part in `props.sculta` is available as `stage.prop('name')`. Parts starting with `_` are helpers.
- Forma is Z-up, the scene is Y-up: Forma `(x, y, z)` arrives as `(x, z, -y)`.
- Text goes in `story.json` under `letters`, not `text3d`: the built-in pixel font has no % and its 9 reads as a 3.
- `torus` takes `segs` only in 0.4.6. A bevel on a thin frame can fail; skip it.
- `stage.crowd(part, n)` draws many copies; `.put(i, {x, y, z, ry, s, color})` poses one.
