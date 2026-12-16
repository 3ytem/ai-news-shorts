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
    const seg = [], raw16 = fs.readFileSync(wav).subarray(44), pcm16 = new Int16Array(raw16.buffer.slice(raw16.byteOffset, raw16.byteOffset + (raw16.length & ~1)));
    const loudAt = t => { let s = 0; const i = Math.round(t * 16000); for (let k = i; k < i + 320 && k < pcm16.length; k++) s += (pcm16[k] / 32768) ** 2; return Math.sqrt(s / 320); };
    // The recogniser works in 30 s windows and its word times drift after the first one, so feed it short pieces cut inside pauses.
    const cuts = [0]; while (dur - cuts.at(-1) > 24) { let best = null; for (let t = cuts.at(-1) + 22; t > cuts.at(-1) + 9; t -= .02) { let q = 0; while (q < .5 && loudAt(t - q) < .012) q += .02; if (q >= .16 && (!best || q > best.q + .1)) best = { t: t - q / 2, q }; } cuts.push(best ? best.t : cuts.at(-1) + 22); }
    for (const [i, from] of cuts.entries()) {
      const to = cuts[i + 1] ?? dur, base = wav.replace(/\.wav$/, `.asr${i}`), piece = base + '.wav';
      execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', wav, '-af', `atrim=${from.toFixed(3)}:${to.toFixed(3)},asetpts=PTS-STARTPTS,apad=pad_dur=0.3`, '-ar', '16000', '-ac', '1', piece]);
      execFileSync('whisper-cli', ['-m', WHISPER, '-f', piece, '-dtw', 'base.en', '-ojf', '-of', base, '-np', '-nfa'], { stdio: 'ignore' });
      let fresh = true; for (const t of JSON.parse(fs.readFileSync(base + '.json')).transcription.flatMap(x => x.tokens).filter(t => !t.text.startsWith('[_') && t.t_dtw >= 0)) { const mid = from + t.t_dtw / 100; if (t.text.includes('%')) seg.push({ text: 'percent', mid }); else if (/^\s/.test(t.text) || fresh) seg.push({ text: t.text, mid }); else seg.at(-1).text += t.text; fresh = false; }
    }
    heard = seg.map(s => s.text.trim()).join(' ');
    // The model marks the middle of a word. Its start is the last quiet moment before that, or halfway back to the previous word.
    const level = loudAt;
    seg.forEach((w, i) => { const prev = i ? seg[i - 1].mid : -.3; let at = null; for (let t = w.mid - .02; t > Math.max(0, prev + .04); t -= .01) if (level(t) < .012) { at = t + .02; break; } w.at = Math.max(0, at ?? w.mid - Math.min(.13, (w.mid - prev) * .5)); });
    let j = 0;
    for (const t of times) for (let k = j; k < Math.min(seg.length, j + 5); k++)
      if (norm(seg[k].text) === norm(t.w)) { t.at = seg[k].at; t.hit = true; j = k + 1; break; }
    if (times.filter(t => t.hit).length < times.length * .7) throw new Error('could not line the voice up with the script; heard: ' + heard);
    // Spread unmatched words evenly between matched neighbours.
    for (let i = 0; i < times.length; i++) if (!times[i].hit) {
      let e = i; while (e < times.length && !times[e].hit) e++;
      const from = i ? times[i - 1].at : 0, to = e < times.length ? times[e].at : dur, span = e - i + (i ? 1 : 0);
      for (let k = i; k < e; k++) times[k].at = from + (to - from) * ((k - i + (i ? 1 : 0)) / Math.max(1, span));
      i = e;
    }
  }
  return { words: times.map(({ w, at, hit }) => ({ w, at: +at.toFixed(3), hit })), heard };
}

// A mic chain: clear the mud, add presence, even out the level.
const MIC = 'highpass=f=80,equalizer=f=260:t=q:w=1:g=-2.5,equalizer=f=3300:t=q:w=1.1:g=3,treble=g=2.5:f=8500,acompressor=threshold=-22dB:ratio=3.5:attack=6:release=110:makeup=2';
// One continuous take of the whole script (voice/full.wav), cut into beats where the words fall.
export function fullTake(story, file, work) {
  const wav = path.join(work, 'full.wav'), clean = path.join(work, 'full48.wav');
  execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', file, '-ac', '1', '-af', file.includes('full.ready') ? 'anull' : MIC + (story.voice?.tempo ? `,atempo=${story.voice.tempo}` : ''), '-ar', String(SR), clean]);
  const pcm = trim(readPcm(clean)); let peak = 0; for (const x of pcm) peak = Math.max(peak, Math.abs(x)); for (let i = 0; i < pcm.length; i++) pcm[i] *= .85 / peak;
  fs.writeFileSync(wav + '.f32', Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)); execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', wav + '.f32', '-ar', '16000', wav]);
  const dur = pcm.length / SR, { words, heard } = wordTimes(wav, story.beats.map(b => b.show || b.say).join(' '), dur);
  let n = 0; const beats = story.beats.map(b => { const c = (b.show || b.say).split(/\s+/).filter(w => norm(w)).length, ws = words.slice(n, n += c); return { from: ws[0].at, words: ws }; });
  return pace(story, { pcm, dur, heard, beats: beats.map((b, i) => ({ ...b, to: beats[i + 1] ? beats[i + 1].from - .05 : dur })) });
}
// beat.fx "strange": the same words, with a lower copy underneath and a thin one trailing behind. For lines that shouldn't sound human.
function strange(pcm, a, b) {
  const n = Math.min(b, pcm.length) - a, dry = pcm.slice(a, a + n), shift = r => { const out = new Float32Array(n), g = 2400; for (let o = 0; o < n; o += g / 2) for (let i = 0; i < g && o + i < n; i++) { const p = o + i * r, k = p | 0, f = p - k; out[o + i] += ((dry[k] || 0) * (1 - f) + (dry[k + 1] || 0) * f) * .5 * (1 - Math.cos(2 * Math.PI * i / g)); } return out; };
  const low = shift(.72), high = shift(1.5), d = Math.round(.085 * SR); for (let i = 0; i < n; i++) { const e = Math.min(1, i / 600, (n - i) / 600); pcm[a + i] = dry[i] * (1 - e) + e * (dry[i] * .5 + low[i] * .75 + (i > d ? high[i - d] * .16 : 0)) * (.9 + .1 * Math.sin(i / SR * 2 * Math.PI * 31)); }
}
// Speech models pause at random. This resets every silence to a length chosen on purpose:
// story.pace { comma, stop } for inside a beat, beat.pause for the gap after a beat, beat.stop to slow one beat's sentences down.
function pace(story, v) {
  if (!story.pace) return v; const hop = 240, quiet = []; let run = 0; const N = Math.floor(v.pcm.length / hop);
  for (let i = 0; i <= N; i++) { let s = 0; if (i < N) for (let k = i * hop; k < (i + 1) * hop; k++) s += v.pcm[k] ** 2; if (i < N && Math.sqrt(s / hop) < .013) run++; else { if (run * hop / SR >= .07 && i < N && i - run > 0) quiet.push([(i - run) * hop, i * hop]); run = 0; } }
  const all = v.beats.flatMap((b, bi) => b.words.map((w, wi) => ({ ...w, bi, last: wi === b.words.length - 1 }))), keep = [], out = []; let cut = 0; const moves = [];
  for (const [a, b] of quiet) { const t = (a + b) / 2 / SR; let k = all.findLastIndex(w => w.at < t - .03); if (k < 0) continue; const w = all[k], beat = story.beats[w.bi], end = /[.?!:]["”]?$/.test(w.w), want = w.last ? beat.pause ?? .3 : end ? beat.stop ?? story.pace.stop ?? .22 : /[,;]$/.test(w.w) ? story.pace.comma ?? .12 : Math.min(.06, (b - a) / SR); keep.push({ a, b, want: Math.round(want * SR) }); }
  let pos = 0; for (const q of keep) { const half = Math.min(q.b - q.a, q.want) >> 1; out.push(v.pcm.slice(pos, q.a + half), new Float32Array(Math.max(0, q.want - half * 2))); pos = q.b - half; moves.push([q.b, (q.b - q.a) - q.want]); } out.push(v.pcm.slice(pos));
  const pcm = new Float32Array(out.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of out) { pcm.set(x, o); o += x.length; }
  const shift = at => at - moves.reduce((s, [b, d]) => s + (at * SR >= b - SR * .045 ? d : 0), 0) / SR, beats = v.beats.map(b => ({ words: b.words.map(w => ({ w: w.w, at: Math.max(0, +shift(w.at).toFixed(3)), hit: w.hit })) })), dur = pcm.length / SR;
  beats.forEach((b, i) => { b.from = b.words[0].at; b.to = i < beats.length - 1 ? Math.max(b.words.at(-1).at + .1, shift(v.beats[i + 1].from) - (story.beats[i].pause ?? .3)) : dur; });
  // Made-up words can't be recognised, so spread them over the beat by length.
  story.beats.forEach((b, i) => { if (!b.madeUp) return; const B = beats[i], len = w => norm(w.w).length + 1.5, sum = B.words.reduce((s, w) => s + len(w), 0); let t = B.from; for (const w of B.words) { w.at = +t.toFixed(3); t += len(w) / sum * (B.to - .05 - B.from); } });
  story.beats.forEach((b, i) => { if (b.fx === 'strange') strange(pcm, Math.round((beats[i].from - .03) * SR), Math.round((beats[i].to + .05) * SR)); });
  const voiced = t => { let m = 0; for (let q = 0; q < .16; q += .02) { let s = 0; const i = Math.round((t + q) * SR); for (let k = i; k < i + 960 && k < pcm.length; k++) s += pcm[k] ** 2; m = Math.max(m, Math.sqrt(s / 960)); } return m > .03; };
  const lost = beats.flatMap((b, i) => story.beats[i].madeUp ? [] : b.words.filter(w => !voiced(w.at)).map(w => `${w.w}@${w.at.toFixed(1)}`)); console.log(lost.length ? `OUT OF SYNC: ${lost.length} words start in silence: ${lost.slice(0, 8).join(' ')}` : 'captions in sync');
  // A small word that takes far too long is the narrator tripping over it.
  // Spelled-out names (GPT-6.3) get timed late, which drags out the word before. Pull them back to where that word normally ends.
  for (const b of beats) b.words.forEach((w, k) => { const p = b.words[k - 1]; if (p && /[A-Z]{2,}.*\d/.test(w.w) && !/[.,?!:;]["”]?$/.test(p.w)) w.at = Math.min(w.at, +(p.at + .22 + norm(p.w).length * .045).toFixed(3)); });
  const trips = beats.flatMap((b, i) => story.beats[i].madeUp ? [] : b.words.slice(0, -1).flatMap((w, k) => { const long = b.words[k + 1].at - w.at, n = norm(w.w).length, digits = /\d|^[A-Z]{2,}/.test(w.w); return !digits && !/[.,?!:;]["”]?$/.test(w.w) && long > .36 + n * .07 ? [`${i}|"${w.w} ${b.words[k + 1].w}" (${long.toFixed(2)}s)`] : []; })); console.log(trips.length ? `VOICE STUMBLES at ${trips.map(x => x.slice(x.indexOf('|') + 1)).join(', ')}: try another take` : 'voice is smooth');
  // Tone: a sentence that jumps in pitch, loudness or speed against the rest sounds like a different person walked in.
  const pitch = (a, b) => { const f = []; for (let i = a; i + 3200 < b; i += 2400) { let e = 0; for (let k = 0; k < 3200; k += 4) e += pcm[i + k] ** 2; if (e < 1.2) continue; let best = 0, at = 0, zero = 0; for (let k = 0; k < 2400; k += 4) zero += pcm[i + k] ** 2; for (let l = 192; l < 720; l += 3) { let c = 0; for (let k = 0; k < 2400; k += 4) c += pcm[i + k] * pcm[i + k + l]; if (c > best) { best = c; at = l; } } if (at && best > .45 * zero) f.push(SR / at); } f.sort((x, y) => x - y); return f.length > 3 ? f[f.length >> 1] : 0; };
  const lines = beats.flatMap((b, i) => { if (story.beats[i].fx || story.beats[i].madeUp) return []; const out = []; let cur = []; b.words.forEach((w, k) => { cur.push(w); if (/[.?!]["”]?$/.test(w.w) || k === b.words.length - 1) { const from = cur[0].at, to = b.words[k + 1]?.at ?? b.to, A = Math.round(from * SR), B = Math.min(pcm.length, Math.round(to * SR)); let e = 0, n = 0; for (let q = A; q < B; q += 5) if (Math.abs(pcm[q]) > .01) { e += pcm[q] ** 2; n++; } out.push({ beat: i, text: cur.map(x => x.w).join(' '), hz: pitch(A, B), db: 10 * Math.log10(e / Math.max(1, n) + 1e-9), rate: cur.reduce((s, x) => s + norm(x.w).length, 0) / Math.max(.2, to - from - .15), n: cur.length }); cur = []; } }); return out; });
  const mid = k => { const v = lines.map(l => l[k]).filter(Boolean).sort((a, b) => a - b); return v[v.length >> 1]; }, M = { hz: mid('hz'), db: mid('db'), rate: mid('rate') };
  const odd = lines.flatMap(l => { const why = []; if (l.hz && (l.hz > M.hz * 1.3 || l.hz < M.hz * .76)) why.push(`pitch ${l.hz.toFixed(0)} vs ${M.hz.toFixed(0)} Hz`); if (Math.abs(l.db - M.db) > 6) why.push(`${(l.db - M.db).toFixed(0)} dB`); if (l.n > 3 && l.rate > M.rate * 1.75) why.push('rushed'); return why.length ? [`"${l.text.slice(0, 34)}" (${why.join(', ')})`] : []; }); console.log(odd.length ? `TONE JUMPS: ${odd.join('; ')}` : `tone is even (${M.hz?.toFixed(0)} Hz)`);
  console.log(`pacing: ${v.dur.toFixed(1)}s → ${dur.toFixed(1)}s`); return { ...v, pcm, dur, beats, lines, trips };
}
export async function speak(story, dir, work) {
  const take = ['ready.wav', 'wav', 'm4a', 'mp3'].map(e => path.join(dir, 'voice', 'full.' + e)).find(f => fs.existsSync(f)); // ready = already cleaned and edited by comp.mjs
  if (take) return fullTake(story, take, work);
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
