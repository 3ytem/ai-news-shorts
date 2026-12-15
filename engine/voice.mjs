// Turns each beat's `say` text into a wav, then finds when every word is spoken.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
import ff from '@ffmpeg-installer/ffmpeg';
export const FFMPEG = ff.path; // bundled, so a broken system ffmpeg can't stop a build
const ROOT = path.resolve(import.meta.dirname, '..');
const WHISPER = path.join(ROOT, 'models-cache/ggml-base.en.bin');
export const SR = 48000;

export function readPcm(file) {
  const raw = execFileSync(FFMPEG, ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
}
// Cut silence off both ends so beats can be spaced on purpose.
function trim(pcm) {
  const n = 480, rms = i => { let s = 0; for (let k = i; k < i + n && k < pcm.length; k++) s += pcm[k] ** 2; return Math.sqrt(s / n); };
  let a = 0, b = pcm.length;
  while (a < b - n && rms(a) < 0.008) a += n;
  while (b > a + n && rms(b - n) < 0.006) b -= n;
  return pcm.slice(Math.max(0, a - n * 2), Math.min(pcm.length, b + n * 4));
}
const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '');

// Word times: whisper gives rough anchors, the script text stays the authority.
function wordTimes(wav, text, dur) {
  const words = text.split(/\s+/).filter(w => norm(w));
  const weight = w => norm(w).length + (/[.,?!:;]$/.test(w) ? 3 : 0) + (/\d/.test(w) ? 5 : 0) + 1;
  const total = words.reduce((s, w) => s + weight(w), 0); let acc = 0;
  const times = words.map(w => { const at = acc / total * dur; acc += weight(w); return { w, at, hit: false }; });
  let heard = '';
  if (fs.existsSync(WHISPER)) {
    const base = wav.replace(/\.wav$/, '.asr');
    execFileSync('whisper-cli', ['-m', WHISPER, '-f', wav, '-ml', '1', '-sow', '-oj', '-of', base, '-np'], { stdio: 'ignore' });
    const seg = JSON.parse(fs.readFileSync(base + '.json')).transcription.filter(s => norm(s.text));
    heard = seg.map(s => s.text.trim()).join(' ');
    let j = 0;
    for (const t of times) for (let k = j; k < Math.min(seg.length, j + 5); k++)
      if (norm(seg[k].text) === norm(t.w)) { t.at = seg[k].offsets.from / 1000; t.hit = true; j = k + 1; break; }
    // Spread unmatched words evenly between matched neighbours.
    for (let i = 0; i < times.length; i++) if (!times[i].hit) {
      let e = i; while (e < times.length && !times[e].hit) e++;
      const from = i ? times[i - 1].at : 0, to = e < times.length ? times[e].at : dur, span = e - i + (i ? 1 : 0);
      for (let k = i; k < e; k++) times[k].at = from + (to - from) * ((k - i + (i ? 1 : 0)) / Math.max(1, span));
      i = e;
    }
  }
  return { words: times.map(({ w, at }) => ({ w, at: +at.toFixed(3) })), heard };
}

export async function speak(story, dir, work) {
  const todo = [], plan = story.beats.map((b, i) => {
    const wav = path.join(work, `beat${i}.wav`), stamp = wav + '.txt', raw = wav + '.raw.wav';
    const own = ['wav', 'm4a', 'mp3'].map(e => path.join(dir, 'voice', `${i + 1}.${e}`)).find(f => fs.existsSync(f));
    const key = own ? `${own}:${fs.statSync(own).mtimeMs}` : JSON.stringify([b.say, story.voice]);
    const fresh = fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === key;
    if (!fresh && !own) { fs.rmSync(raw, { force: true }); todo.push({ text: b.say, voice: story.voice?.name || 'af_heart', speed: story.voice?.speed || 1.08, out: raw }); }
    return { b, wav, stamp, raw, own, key, fresh };
  });
  if (todo.length) {
    const list = path.join(work, 'voice-jobs.json'); fs.writeFileSync(list, JSON.stringify(todo));
    const r = spawnSync(process.execPath, [path.join(ROOT, 'engine/voice-gen.mjs'), list], { encoding: 'utf8' });
    if (todo.some(j => !fs.existsSync(j.out))) throw new Error('voice failed: ' + r.stderr.slice(-600));
  }
  return plan.map(({ b, wav, stamp, raw, own, key, fresh }) => {
    if (!fresh) {
      const pcm = trim(readPcm(own || raw));
      fs.writeFileSync(wav + '.f32', Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength));
      execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', wav + '.f32', '-ar', '16000', wav]);
      fs.writeFileSync(stamp, key);
    }
    const buf = fs.readFileSync(wav + '.f32'), pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    const dur = pcm.length / SR; return { pcm, dur, own: !!own, ...wordTimes(wav, b.show || b.say, dur) };
  });
}
