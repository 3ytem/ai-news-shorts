# Sour Solution

A Claude skill that turns a current AI story into a fact-checked vertical Short, told like a punk zine, with 3D props modelled in [Forma](https://github.com/wrong-nebula/forma).

Sample: [`episodes/2026-12-15-astra-stopping-v3/short.mp4`](episodes/2026-12-15-astra-stopping-v3/short.mp4) (earlier looks are in the folders next to it)

Install: clone, run `npm install`, and link the folder into `~/.claude/skills/ai-news-shorts`. Then ask Claude for "today's AI short". Full setup is in [SKILL.md](SKILL.md).

```
node engine/build.mjs episodes/<slug> --check    # facts and script only
node engine/build.mjs episodes/<slug> --sheet    # 18 preview frames
node engine/build.mjs episodes/<slug>            # the video
```
