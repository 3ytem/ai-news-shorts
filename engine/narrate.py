"""Narrator takes for an episode: the whole script in one breath, so it flows like talking.
models-cache/tts/bin/python engine/narrate.py episodes/<slug> [--takes 3]
Writes voice/take1.wav...; listen, then rename the best one to voice/full.wav."""
import sys, json, pathlib, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
VOICE = "A young American man, early twenties, gritty punk attitude, energetic and urgent, talking fast to a friend about something crazy he just found out. Expressive, natural, emphasises key words, not an announcer."
ep = pathlib.Path(sys.argv[1]); n = int(sys.argv[sys.argv.index("--takes") + 1]) if "--takes" in sys.argv else 3
story = json.loads((ep / "story.json").read_text()); (ep / "voice").mkdir(exist_ok=True)
model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit")  # Apache 2.0
for i in range(1, n + 1):
    mx.random.seed(i)
    parts = list(model.generate(text=" ".join(b["say"] for b in story["beats"]), instruct=story.get("voice", {}).get("describe", VOICE), lang_code="english", verbose=False))
    a = np.concatenate([np.array(p.audio) for p in parts]); sf.write(ep / f"voice/take{i}.wav", a, parts[0].sample_rate); print(f"take{i}: {len(a) / parts[0].sample_rate:.1f}s")
