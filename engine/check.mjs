// Refuses to build a video whose claims are not backed by a primary source.
const numbers = s => (s.match(/\d[\d,.]*\d|\d/g) || []);
import fs from 'node:fs'; import path from 'node:path';
export function check(story, dir) {
  const bad = [], warn = [];
  if (!['everyone', 'intermediate', 'advanced'].includes(story.level)) bad.push('level must be everyone, intermediate or advanced');
  for (const k of ['title', 'metaphor', 'takeaway', 'description']) if (!story[k]) bad.push(`missing "${k}"`);
  if (!story.claims?.length) bad.push('no claims listed');
  (story.claims || []).forEach((c, i) => { for (const k of ['says', 'source', 'quote']) if (!c[k]) bad.push(`claim ${i + 1} has no ${k}`); });
  if (!(story.claims || []).some(c => c.primary)) bad.push('no claim cites a primary source (company post, paper, filing, system card)');
  if (story.style === 'sour' && !(story.hashtags?.length >= 3)) warn.push('no hashtags yet: add 5 to 8, starting with the three that matter most');
  if (!story.fairness) bad.push('missing "fairness": which beat gives the context that cuts against the hook');
  const kind = story.kind || 'news';
  if (!['news', 'experiment', 'weird'].includes(kind)) bad.push('kind must be news, experiment or weird');
  for (const c of story.claims || []) if (c.source && !/^https?:/.test(c.source) && !fs.existsSync(path.join(dir, c.source))) bad.push(`source file not found: ${c.source}`);
  if (kind === 'experiment') {
    for (const k of ['question', 'models', 'runs', 'date']) if (!story.method?.[k]) bad.push(`experiment is missing method.${k}`);
    if (!(story.claims || []).some(c => /^research\//.test(c.source || ''))) bad.push('an experiment must cite its own data in research/');
    if (story.method?.runs < 30) warn.push(`only ${story.method.runs} runs; say so in the video`);
  }
  if (kind === 'weird' && !story.known) bad.push('missing "known": what is confirmed, what is only claimed, what nobody knows');
  const backed = (story.claims || []).map(c => c.says + ' ' + c.quote).join(' ');
  story.beats.forEach((b, i) => { for (const n of numbers(b.show || b.say)) if (!numbers(backed).includes(n) && !(story.names || []).some(x => x.includes(n))) bad.push(`beat ${i + 1} says "${n}" but no claim backs it`); });
  const words = story.beats.map(b => b.say).join(' ').split(/\s+/).length;
  if (words > 170) warn.push(`${words} words is about ${Math.round(words / 2.5)}s; aim under 150`);
  if (story.beats[0].say.split(/\s+/).length > 14) warn.push('the hook is over 14 words');
  const slop = /\b(game.?changer|insane|mind.?blow\w*|buckle up|let that sink in|everyone'?s cooked|you won't believe|in today's|fast.?paced|unleash|revolutioni[sz]\w*|but here's the kicker|delve|remember this|don'?t forget|the lesson (here )?is|the takeaway)\b/i;
  story.beats.forEach((b, i) => { const m = b.say.match(slop); if (m) bad.push(`beat ${i + 1} uses a stock phrase: "${m[0]}"`); });
  if (story.look === 'clean' && fs.existsSync(path.join(dir, 'scene.js'))) { const code = fs.readFileSync(path.join(dir, 'scene.js'), 'utf8'); for (const [re, why] of [[/\btag\(/, 'tag(): graffiti lettering'], [/\bspray\(/, 'spray(): paint streaks'], [/\boldPaint\(|\bwall\(st|\btallies\(/, 'painted walls'], [/\bturn\./, 'turn.*: the jumpy quick cuts'], [/\bsignoff\(/, 'signoff(): use cleanSignoff()']]) if (re.test(code)) bad.push(`scene.js uses ${why}. The user asked for this to stop; use word(), label(), into/outof/melt instead`); } else if (story.style === 'sour' && !story.look) warn.push('no "look": new videos need "look": "clean"');
  return { bad, warn };
}
