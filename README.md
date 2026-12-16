# Sour Solution

A Claude Code skill that turns a true AI story into a finished vertical Short (1080x1920): it finds the story, checks every claim against the primary source, writes the script, records the narrator, builds the scenes and renders the video.

The look is a photocopied punk zine with spray paint, pixel art and ASCII. 3D props are modelled in [Forma](https://github.com/wrong-nebula/forma) and everything is animated in code.

## Use it

In [Claude Code](https://claude.com/claude-code), from any folder, just ask:

```
/ai-news-shorts find me three scary true AI stories from this week
/ai-news-shorts make one about <link or topic>, advanced level
/ai-news-shorts in the last video, make the intro faster
```

Levels: `everyone`, `intermediate`, `advanced`. Kinds: `news`, `experiment` (your own AI research), `weird` (strange true stories).

## Install

Needs an Apple silicon Mac, Chrome, Node 22+, [uv](https://docs.astral.sh/uv/) and Homebrew.

```bash
git clone https://github.com/3ytem/ai-news-shorts ~/Documents/ai-news-shorts
cd ~/Documents/ai-news-shorts
npm install
brew install whisper-cpp
mkdir -p models-cache && curl -L -o models-cache/ggml-base.en.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin
cd models-cache && uv venv --python 3.12 tts && uv pip install --python tts/bin/python mlx-audio soundfile && cd ..
ln -s "$PWD" ~/.claude/skills/ai-news-shorts
```

## By hand

```bash
models-cache/tts/bin/python engine/narrate.py episodes/<slug> --takes 5   # record the narrator
node engine/comp.mjs episodes/<slug>                            # join the best reading of every line
engine/finish.sh episodes/<slug>                                # render, check everything, preview strip
node engine/deliver.mjs episodes/<slug> "<short name>"          # copy to Downloads with title, hashtags, song ideas
node engine/build.mjs episodes/<slug> --check                   # facts and script only
node engine/build.mjs episodes/<slug> --sheet                   # 18 preview frames
node engine/build.mjs episodes/<slug>                           # the video
node engine/build.mjs episodes/<slug> --audio                   # new sound on the same picture
```

To use your own voice, record the whole script in one go as `voice/full.m4a`. To use your own sound effects, see [sounds/](sounds/README.md).

Company names and logos belong to their owners and are shown only to say who a story is about. Pages shown on screen are quoted from the sources listed in each `story.json`.
