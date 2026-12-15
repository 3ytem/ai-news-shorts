// Runs apart from the build because the speech runtime crashes on exit after it has done its work.
import fs from 'node:fs'; import { KokoroTTS } from 'kokoro-js';
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
for (const j of jobs) { await (await tts.generate(j.text, { voice: j.voice, speed: j.speed })).save(j.out + '.part'); fs.renameSync(j.out + '.part', j.out); }
