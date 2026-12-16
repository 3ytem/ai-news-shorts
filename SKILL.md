---
name: ai-news-shorts
description: Makes fact-checked vertical YouTube Shorts about current AI news, from finding the story to a finished 1080x1920 mp4, for the user's channel Sour Solution, in its own look (one character in one dark place, bold type, pixel art, ASCII, 3D props modelled in Forma/Sculta). Also covers the user's own AI experiments and research turned into videos, and weird true stories about AI. Use this whenever the user wants an AI news short, to test or research something about AI models for a video, a strange or creepy AI story, a video about a new model, lab, paper, AI law or AI controversy, a script or hook for the channel, today's story ideas, a "level 1 / scary", "intermediate" or "advanced" video, or changes to an existing episode, even if they only say "make today's video" or "do one on the new model".
---

# Sour Solution: AI News Shorts

One story, one physical metaphor, usually 40 to 80 seconds. The viewer should leave knowing one true thing they can repeat.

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

1. **Find the story.** Search the last few days. Roundup blogs are only for leads. **Then stop and ask.** Pitch 3 checked options (what happened, why it's creepy, how sure the source is) and say which you'd pick. Don't write, record or build anything until the user chooses one; they asked for this directly. Only skip it when their message already names the story, or says to go ahead without approval (that covers that batch, not later ones). Changes to an existing video don't need it.
2. **Read the primary source and photograph it.** `node engine/receipt.mjs <url> "<exact words>" episodes/<slug>/receipts/<name>.png` saves the real page with the sentence located, for showing on screen. It fails if the words aren't there, which is also a quote check.
   Read it properly (system card, paper, filing, company post). Find the surprising detail and also whatever cuts against it. If a number only exists in secondary coverage, don't use it.
   The user often brings a story as "I heard that...". Treat it as a lead: find what is really on record, make the video about that, and tell them plainly which part had no source. Say so in the description too when the rumour is popular.
3. **Pick the metaphor, and a world for it.** Turn the claim into something that can physically happen. "Makes things up rather than admit it doesn't know" became a quiz show where the I DON'T KNOW button has cobwebs. Look at the last few episodes first and pick a setting, palette balance and kind of action none of them used: the user wants videos to differ from each other. If the scene would still make sense with a different story's voiceover, it's the wrong metaphor.
4. **Write `story.json`** in `episodes/YYYY-MM-DD-slug/`. Copy the shape from `episodes/2026-12-15-permadeath/`, the one the user points to as good, plus `"style": "sour"`, `"look": "clean"` and, for detailed models, `"studio": true`. Start the `description` with two or three plain, punchy sentences and a question for the comments, then THE FULL STORY with the careful version and sources. Aim under 150 words, with room to breathe. Add `songs`: 3 or 4 suggestions that fit the mood. They go in the text file only; the video itself never has music. Then run `node engine/build.mjs episodes/<slug> --check`. It refuses numbers with no source, missing fairness, and stock phrases.
5. **Build props and action**: `props.sculta` and `scene.js`. Read `references/sour-style.md` first, especially "What the good one does", and photograph new models with `engine/models.mjs` before building scenes around them. (`signal-style.md` and `bench-style.md` are earlier looks the user moved on from.)
6. **Record the voice** (see Voice below), then `--words` prints when each word is said, for timing the scenes.
7. **Look at it.** `--sheet 48` renders 48 frames across the video; `--stills 2.9,3.1` renders exact moments. Read the resulting `work/sheet.jpg` and fix what's wrong before any full render. Check: can every number be read at phone size, is the subject's face visible, is anything cropped or behind the caption, does the action land on the word, is it too dark? The first sheet is nearly always framed too tight: the picture is only about 6 units wide at distance 15.
8. **Render** with `engine/finish.sh episodes/<slug>`. It renders, runs every check in the table below, transcribes the finished mix and saves a strip of the real video as `work/final.jpg`. Look at the strip. Check the transcription match the script, because that is the voice being transcribed again; fix mispronunciations by spelling the word out in `say` and putting the normal spelling in `show`.
9. **Hand over** with `node engine/deliver.mjs episodes/<slug> "<short name>"`: it copies the video to `~/Downloads/Sour Solution/`, numbers it, and writes the title, description, hashtags and song ideas into `Titles and descriptions.txt`. Tell the user the video path, title, description with sources and the `hashtags` on its last line (5 to 8: #AI, the company, then the topic; only ones the video is really about), and whether the altered-content label applies. Uploading is the user's call; never upload without being asked. Once a video is published, leave it, its title and its description alone; ask which ones are live before changing an old one.

## Checks

The user asked for every video to be checked for overlapping parts, wrong tone, stutters and pauses. Don't deliver until these are clean, or you have looked into the flag and know it's false (say which).

| The build prints | Meaning if it complains | Fix |
|---|---|---|
| `captions in sync` | words light up at the wrong time | usually another take |
| `voice is smooth` | a stutter or a stuck word | another take of that line |
| `tone is even` | one line is much higher, lower or faster than the rest | another take of that line |
| `layout is clean` | text overlaps or leaves the screen | move or shrink it |
| `voice is N dB above the effects` | under 9, the voice gets buried (the mixer aims for 11) | fewer sounds at that moment |
| `no strobing` | flashing, which can hurt people | slow the flicker down |

You can't hear the audio, only measure it. Say that to the user instead of claiming it sounds good.

## Voice

`models-cache/tts/bin/python engine/narrate.py episodes/<slug> --takes 5` records the whole script several times (`--from 6` adds more). Then `node engine/comp.mjs episodes/<slug>` picks the best reading of each line across the takes and joins them in the pauses, as a studio would. This fixes nearly all tone and stutter problems; a single take rarely passes. `engine/pick.mjs` is the simpler version that keeps one whole take. The user's own recording goes in `voice/full.m4a`. Everything re-times itself to the words. Say in the description when the voice is synthetic.

This skill runs on Claude, made by Anthropic, so any video that compares AI companies has a conflict of interest. Give Claude the same treatment (its bad numbers too), and say in the description that the video was made with Claude.

## Setup on a new machine

Apple silicon Mac with Chrome and Node 22+. `npm install`, `brew install whisper-cpp`, then download `ggml-base.en.bin` from huggingface.co/ggerganov/whisper.cpp into `models-cache/`. ffmpeg is bundled. For the narrator: `cd models-cache && uv venv --python 3.12 tts && uv pip install --python tts/bin/python mlx-audio soundfile`.

## Keep improving it

When the user gives feedback on a video, fix the episode and then write the general lesson into the matching file in `references/`, so the next video starts from there.
