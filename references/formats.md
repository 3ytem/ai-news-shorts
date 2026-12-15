# The three kinds of video

Set `kind` in `story.json`. Any kind can be made at any level.

## news (default)
Something happened in the last few days. Follow the steps in SKILL.md.

## experiment: the user's own research
Nobody else has this, so it is the strongest material the channel can have.

1. **One question a viewer could bet on.** "If you ask the same question 100 times, how often does it change its answer?" Write down the guess before running anything; a wrong guess is often the best hook.
2. **Design it small and fair.** Same prompt for every model, change one thing at a time, at least 30 runs per condition (100 also looks great on the Bench). Agree the plan, the cost and which models with the user before spending money on API calls. Local models are free.
3. **Keep everything** in the episode's `research/` folder: the exact prompts, model names and versions, date, settings, every raw answer, and the script that scored them. `story.json` needs `method` (`question`, `models`, `runs`, `date`), and claims cite the file, such as `"source": "research/results.csv"`.
4. **Read raw answers by hand** before believing the score. Scoring bugs are the usual reason for an exciting result.
5. **Say only what was measured.** "In 100 runs of my test, it...", not "AI always...". If the gap is small enough to be luck, that's the finding. Put prompts and the limits in the description.

Report a boring result as boring, or pick another question. Never rerun until it looks good.

## weird: strange true stories about AI
Told like a campfire story, but it happened. The weirdness has to survive fact-checking.

1. Trace it to the original: the paper, the lab's post, the court filing, the person it happened to. Famous AI stories are often exaggerated retellings, and "the real version is different" can itself be the video.
2. `story.json` needs `known`: what is confirmed, what is only claimed, and what nobody knows. The video must keep those apart out loud.
3. Shape: drop into the strangest moment → back up and explain how we got there → the turn → the real explanation, or an honest "nobody knows".
4. Don't give a model feelings or motives as fact. "It wrote that it was afraid", not "it was afraid".
5. Leave private people out, and don't make entertainment from someone being hurt.

Leads to research first (from memory, unverified): the Claude that ran an office shop and said it would deliver in person wearing a blazer; "SolidGoldMagikarp", a word that made GPT models glitch; the week Claude was made obsessed with the Golden Gate Bridge; the Facebook bots that "invented a secret language", which is mostly a myth.
