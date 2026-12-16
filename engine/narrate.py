"""Takes of a whole script in the channel narrator's voice (assets/narrator.wav, itself a synthetic voice).
models-cache/tts/bin/python engine/narrate.py episodes/<slug> [--takes 3]
Writes voice/take1.wav...; pick one and save it as voice/full.wav."""
import sys, json, pathlib, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
root = pathlib.Path(__file__).resolve().parent.parent; ep = pathlib.Path(sys.argv[1]); n = int(sys.argv[sys.argv.index("--takes") + 1]) if "--takes" in sys.argv else 3
story = json.loads((ep / "story.json").read_text()); (ep / "voice").mkdir(exist_ok=True)
model = load_model("mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit")  # Apache 2.0
first = int(sys.argv[sys.argv.index("--from") + 1]) if "--from" in sys.argv else 1  # later seeds, to add takes
for i in range(first, first + n):
    mx.random.seed(i)
    parts = list(model.generate(text=" ".join(b["say"] for b in story["beats"]), ref_audio=str(root / "assets/narrator.wav"), ref_text=(root / "assets/narrator.txt").read_text().strip(), lang_code="english", verbose=False))
    a = np.concatenate([np.array(p.audio) for p in parts]); sr = parts[0].sample_rate; sf.write(ep / f"voice/take{i}.wav", a, sr)
    f = []
    for k in range(0, len(a) - sr // 15, sr // 15):
        w = a[k:k + sr // 15]; w = w - w.mean()
        if np.sqrt((w ** 2).mean()) < .02: continue
        c = np.correlate(w, w, "full")[len(w) - 1:]; lo, hi = sr // 350, min(sr // 65, len(c) - 1); j = lo + int(np.argmax(c[lo:hi]))
        if c[j] > .45 * c[0]: f.append(sr / j)
    print(f"take{i}: {len(a) / sr:.1f}s, pitch {np.median(f):.0f} Hz", flush=True)
