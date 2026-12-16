---
name: ai-news-shorts
description: Makes fact-checked vertical YouTube Shorts about current AI news, from finding the story to a finished 1080x1920 mp4, for the user's channel Sour Solution, in its own punk zine look (spray paint, photocopies, pixel art, ASCII, 3D props modelled in Forma/Sculta). Also covers the user's own AI experiments and research turned into videos, and weird true stories about AI. Use this whenever the user wants an AI news short, to test or research something about AI models for a video, a strange or creepy AI story, a video about a new model, lab, paper, AI law or AI controversy, a script or hook for the channel, today's story ideas, a "level 1 / scary", "intermediate" or "advanced" video, or changes to an existing episode, even if they only say "make today's video" or "do one on the new model".
---

# Sour Solution: AI News Shorts

One story, one physical metaphor, 25 to 45 seconds. The viewer should leave knowing one true thing they can repeat.

What makes this channel not slop is work a template cannot do: reading the primary source, finding the detail the roundups missed, and building a scene that only fits this story. YouTube removes monetization from channels whose videos look mass-produced, so this is also what keeps the channel paid. See `references/youtube-rules.md` before answering anything about money, labels or policy.

## Kinds

`news` (default), `experiment` (the user's own research) and `weird` (strange true stories). Read `references/formats.md` for the last two; they change how steps 1 and 2 below work.

## Levels

Read `references/levels.md` before writing. Default to **intermediate** when the user doesn't say.

| `level` | Who it's for | Feel |
|---|---|---|
| `everyone` | People who don't follow AI | High tension, plain words, true scary fact, honest answer to "should I worry?" |
| `intermediate` | People who use or work with AI (most videos) | "Here's what changed and what to do about it" |
| `advanced` | People who read system cards | The method, the caveat, the number nobody quoted |

## Making an episode

1. **Find the story.** Search the last few days. Roundup blogs are only for leads. **Then stop and ask.** Pitch 3 checked options (what happened, why it's creepy, how sure the source is) and say which you'd pick. Don't write, record or build anything until the user chooses one; they asked for this directly. Only skip it when their message already names the story. Changes to an existing video don't need it.
2. **Read the primary source and photograph it.** `node engine/receipt.mjs <url> "<exact words>" episodes/<slug>/receipts/<name>.png` saves the real page with the sentence located, for showing on screen. It fails if the words aren't there, which is also a quote check.
   Read it properly (system card, paper, filing, company post). Find the surprising detail and also whatever cuts against it. If a number only exists in secondary coverage, don't use it.
3. **Pick the metaphor.** Turn the claim into something that can physically happen in the city. "Ignores warnings" became a drone flying through a laser gate. If the scene would still make sense with a different story's voiceover, it's the wrong metaphor.
4. **Write `story.json`** in `episodes/YYYY-MM-DD-slug/`. Copy the shape from `episodes/2026-12-15-agents-broke-out/`, including `"style": "sour"`. Then run `node engine/build.mjs episodes/<slug> --check`. It refuses numbers with no source, missing fairness, and stock phrases.
5. **Build props and action**: `props.sculta` and `scene.js`. Read `references/sour-style.md` first. (`signal-style.md` and `bench-style.md` are earlier looks the user moved on from.)
6. **Look at it.** `--sheet` renders 18 frames across the video; `--stills 2.9,3.1` renders exact moments. Read the resulting `work/sheet.jpg` and fix what's wrong before any full render. Check: can every number be read at phone size, is the subject's face visible, is anything cropped or behind the caption, does the action land on the word?
7. **Render** with no flag. Output: `short.mp4`, `cover.jpg`. Check the "heard back" lines match the script, because that is the voice being transcribed again; fix mispronunciations by spelling the word out in `say` and putting the normal spelling in `show`.
8. **Hand over** the video path, title, description with sources and the `hashtags` on its last line (5 to 8: #AI, the company, then the topic; only ones the video is really about), and whether the altered-content label applies. Uploading is the user's call; never upload without being asked.

## Voice

One take of the whole script, as `voice/full.wav` (or the user's own recording, `voice/full.m4a`). Everything re-times itself to the words. `references/sour-style.md` says how to make takes. Say in the description when the voice is synthetic.

## Setup on a new machine

Apple silicon Mac with Chrome and Node 22+. `npm install`, `brew install whisper-cpp`, then download `ggml-base.en.bin` from huggingface.co/ggerganov/whisper.cpp into `models-cache/`. ffmpeg is bundled. For the narrator: `cd models-cache && uv venv --python 3.12 tts && uv pip install --python tts/bin/python mlx-audio soundfile`.

## Keep improving it

When the user gives feedback on a video, fix the episode and then write the general lesson into the matching file in `references/`, so the next video starts from there.
