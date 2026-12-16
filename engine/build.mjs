// node engine/build.mjs episodes/<name> [--check | --words | --stills 1.2,5,9 | --sheet | --audio]
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn, spawnSync, execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core'; import { speak, FFMPEG, SR } from './voice.mjs'; import { mix } from './sfx.mjs'; import { check } from './check.mjs'; import { letters, logos } from './letters.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), dir = path.resolve(process.argv[2] || ''), args = process.argv.slice(3), work = path.join(dir, 'work'), FPS = 30;
const story = JSON.parse(fs.readFileSync(path.join(dir, 'story.json'), 'utf8')); fs.mkdirSync(work, { recursive: true });
const { bad, warn } = check(story, dir); warn.forEach(w => console.log('note:', w));
if (bad.length) { console.error('Not building:\n - ' + bad.join('\n - ')); process.exit(1); }
if (args.includes('--words')) { const v = await speak(story, dir, work); console.log(v.heard, v.dur); for (const b of v.beats || []) console.log(b.words.map(w => `${w.w}@${w.at.toFixed(2)}`).join(' ')); process.exit(0); }
if (args.includes('--check')) { console.log('story checks out'); process.exit(0); }

fs.writeFileSync(path.join(work, 'all.sculta'), letters(story.letters) + logos(story.logos) + (['signal', 'sour'].includes(story.style) ? fs.readFileSync(path.join(ROOT, 'engine/signal-kit.sculta'), 'utf8') + '\n' : '') + (story.style === 'sour' ? fs.readFileSync(path.join(ROOT, 'engine/sour-kit.sculta'), 'utf8') + '\n' : '') + (story.studio ? fs.readFileSync(path.join(ROOT, 'engine/studio-kit.sculta'), 'utf8') + '\n' : '') + fs.readFileSync(path.join(dir, 'props.sculta'), 'utf8'));
execFileSync(path.join(ROOT, 'node_modules/.bin/sculta-3d'), ['eval', '--strict', '--scene', '--out', path.join(work, 'props.glb'), path.join(work, 'all.sculta')], { stdio: ['ignore', 'ignore', 'inherit'] });
const voice = await speak(story, dir, work);
let at = story.lead ?? 0.12;
const whole = !Array.isArray(voice) && voice, lead = at;
const beats = whole ? whole.beats.map(b => ({ from: b.from + lead, to: b.to + lead, words: b.words.map(w => ({ w: w.w, at: w.at + lead })) }))
  : voice.map((v, i) => { const from = at; v.from = from; at = from + v.dur + (story.beats[i].pause ?? 0.22); return { from, to: from + v.dur, words: v.words.map(w => ({ w: w.w, at: w.at + from })) }; });
if (whole) whole.from = lead;
const tracks = whole ? [whole] : voice;
const duration = +(beats.at(-1).to + (story.tail ?? 1.2)).toFixed(3);
fs.writeFileSync(path.join(work, 'timeline.json'), JSON.stringify({ level: story.level, hot: story.hot, alarm: story.alarm, beats, duration }, null, 1));
console.log(`${duration}s; heard back:\n  ` + tracks.map(v => v.heard).join('\n  '));

const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let code = 0;
try {
  const page = await browser.newPage(); let err = '';
  page.on('pageerror', e => err += e.message + '\n'); page.on('console', m => m.type() === 'error' && !/favicon/.test(m.location().url || '') && (err += m.text() + '\n'));
  await page.goto(`http://127.0.0.1:${server.address().port}/engine/${{ signal: 'signal', sour: 'sour' }[story.style] || 'page'}.html?ep=${encodeURIComponent(path.relative(ROOT, dir))}`);
  await page.waitForFunction('window.ready', { timeout: 60000 }).catch(() => { throw new Error('scene did not load:\n' + err); });
  const grab = async (t, q) => Buffer.from((await page.evaluate((t, q) => window.grab(t, q), t, q)).split(',')[1], 'base64');
  const pick = args.indexOf('--stills');
  const layout = story.style === 'sour' ? await page.evaluate(() => window.audit()) : []; console.log(layout.length ? 'LAYOUT: ' + layout.slice(0, 14).join(' | ') : 'layout is clean');
  if (pick >= 0 || args.includes('--sheet')) {
    const n = Number(args[args.indexOf("--sheet") + 1]) || 18, times = pick >= 0 ? args[pick + 1].split(',').map(Number) : Array.from({ length: n }, (_, i) => +(duration * (i + .5) / n).toFixed(2));
    const d = path.join(work, 'stills'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d);
    for (const [i, t] of times.entries()) fs.writeFileSync(path.join(d, String(i).padStart(3, '0') + '.jpg'), await grab(t, .9));
    const cols = Math.min(6, times.length);
    execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', path.join(d, '%03d.jpg'), '-vf', `scale=324:-1,tile=${cols}x${Math.ceil(times.length / cols)}:padding=6`, '-frames:v', '1', path.join(work, 'sheet.jpg')]);
    console.log(path.join(work, 'sheet.jpg'), times.join(' '));
  } else {
    const pcm = mix(duration, tracks, await page.evaluate(() => window.sounds), story.bed, await page.evaluate(() => window.music || null)); fs.writeFileSync(path.join(work, 'mix.f32'), Buffer.from(pcm.buffer));
    console.log(`voice is ${pcm.margin.toFixed(1)} dB above the effects${pcm.margin < 9 ? ' (TOO CLOSE: lower the sound gains)' : ''}`);
    const raw = ['-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', path.join(work, 'mix.f32')];
    const heard = spawnSync(FFMPEG, ['-hide_banner', ...raw, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, lufs = Number([...heard.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1] ?? -20);
    const out = path.join(dir, 'short.mp4'), part = path.join(work, 'part.mp4'), frames = Math.round(duration * FPS);
    if (args.includes('--audio')) { // new sound on the picture we already have
      execFileSync(FFMPEG, ['-y', '-v', 'error', '-i', out, ...raw.slice(0, 4), '-ac', '2', '-i', path.join(work, 'mix.f32'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${(-14 - lufs).toFixed(2)}dB,alimiter=limit=0.75:level=disabled`, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', part]); fs.renameSync(part, out); console.log(out, 'sound only'); await browser.close(); server.close(); process.exit(0); }
    const ff = spawn(FFMPEG, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', path.join(work, 'mix.f32'),
      '-af', `volume=${(-14 - lufs).toFixed(2)}dB,alimiter=limit=0.75:level=disabled`, '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-maxrate', '12M', '-bufsize', '24M', '-movflags', '+faststart', '-shortest', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.stdin.on('error', () => {}); const done = new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg failed')) : r()));
    for (let i = 0; i < frames; i++) { if (!ff.stdin.write(await grab(i / FPS))) await new Promise(r => ff.stdin.once('drain', r)); if (i % 300 === 0) console.log(`frame ${i}/${frames}`); }
    ff.stdin.end(); await done;
    const lum = execFileSync(FFMPEG, ['-v', 'error', '-i', part, '-vf', 'scale=1:1,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 }), flips = []; let last = lum[0], way = 0;
    for (let i = 0; i < lum.length; i++) { const d = lum[i] - last; if (Math.abs(d) >= 50 && Math.sign(d) !== way) { flips.push(i / FPS); way = Math.sign(d); last = lum[i]; } else if (Math.sign(d) === way) last = lum[i]; }
    const worst = flips.find((t, i) => flips[i + 3] !== undefined && flips[i + 3] - t < 1); console.log(worst === undefined ? 'no strobing' : `STROBING around ${worst.toFixed(1)}s: more than 3 light/dark flips in a second can trigger seizures. Fix it before posting.`);
    fs.renameSync(part, out);
    fs.writeFileSync(path.join(dir, 'cover.jpg'), await grab(story.cover ?? 1.5, .92));
    console.log(out);
  }
  if (err) { console.error('page errors:\n' + err); code = 1; }
} catch (e) { console.error(e.message); code = 1; } finally { await browser.close(); server.close(); }
process.exit(code);
