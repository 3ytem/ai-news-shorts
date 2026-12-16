# ai-news-shorts

A Claude skill that turns a current AI story into a fact-checked vertical Short, acted out in a night city modelled in [Forma](https://github.com/wrong-nebula/forma).

Sample: [`episodes/2026-12-15-astra-stopping-v2/short.mp4`](episodes/2026-12-15-astra-stopping-v2/short.mp4) (the first version, in an older toy style, is next to it)

Install: clone, run `npm install`, and link the folder into `~/.claude/skills/ai-news-shorts`. Then ask Claude for "today's AI short". Full setup is in [SKILL.md](SKILL.md).

```
node engine/build.mjs episodes/<slug> --check    # facts and script only
node engine/build.mjs episodes/<slug> --sheet    # 18 preview frames
node engine/build.mjs episodes/<slug>            # the video
```
