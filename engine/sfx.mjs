// Small physical noises, synthesised so there is nothing to license. No music.
import { SR } from './voice.mjs';
const make = (sec, f) => { const a = new Float32Array(Math.floor(sec * SR)); for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i); return a; };
const tone = (t, hz, d) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t * d);
let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const lp = (k) => { let y = 0; return x => y += k * (x - y); };
export const SFX = {
  tick:  () => make(.06, t => noise() * Math.exp(-t * 160) * .5 + tone(t, 2100, 110) * .4),
  clunk: () => { const f = lp(.22); return make(.25, t => f(noise()) * Math.exp(-t * 45) * 1.1 + tone(t, 170, 26) * .7 + tone(t, 410, 50) * .3); },
  thud:  () => { const f = lp(.07); return make(.45, t => f(noise()) * Math.exp(-t * 22) * 1.6 + tone(t, 72, 13)); },
  snap:  () => { const f = lp(.6); return make(.3, t => f(noise()) * (Math.exp(-t * 90) + .5 * Math.exp(-Math.max(0, t - .035) * 120) * (t > .035)) + tone(t, 900, 70) * .3); },
  pop:   () => make(.12, t => Math.sin(2 * Math.PI * (420 * t + 1500 * t * t)) * Math.exp(-t * 38) * .7),
  scrape:() => { const f = lp(.3); return make(.5, t => f(noise()) * Math.sin(Math.PI * t / .5) * (.5 + .5 * Math.sin(t * 190)) * .5); },
  whirr: () => { const f = lp(.35); return make(1, (t) => ((t * 24) % 1 < .12 ? f(noise()) * .8 : f(0)) * Math.min(1, t * 12, (1 - t) * 12)); }, // clockwork
  // --- signal style: machines, alarms, interference ---
  glitch:() => { let h = 0; return make(.32, (t, i) => { if (i % 900 === 0) h = noise(); return ((Math.sin(2 * Math.PI * (300 + 900 * Math.abs(h)) * t) > 0 ? .35 : -.35) * (h > -.2) + noise() * .25 * (h < 0)) * Math.exp(-t * 7); }); },
  sub:   () => make(1.3, t => Math.sin(2 * Math.PI * (38 * t + 5.5 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 3.4) * 1.1),
  impact:() => { const f = lp(.12), g = lp(.5); return make(1.1, t => f(noise()) * Math.exp(-t * 11) * 1.5 + Math.sin(2 * Math.PI * (46 * t + 6 * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 4) + g(noise()) * Math.exp(-t * 60) * .6); },
  beep:  () => make(.09, t => Math.sin(2 * Math.PI * 1480 * t) * Math.min(1, t * 400, (.09 - t) * 200) * .4),
  type:  () => make(.035, t => (noise() * .5 + Math.sin(2 * Math.PI * 2600 * t) * .3) * Math.exp(-t * 190)),
  alarm: () => { const f = lp(.18); return make(.62, t => f(Math.sin(2 * Math.PI * ((t % .31) < .155 ? 620 : 466) * t) > 0 ? .5 : -.5) * Math.min(1, t * 60, (.62 - t) * 20)); },
  whoosh:() => { let y = 0; return make(.6, t => { const k = .04 + .4 * Math.sin(Math.PI * t / .6) ** 2; y += k * (noise() - y); return y * Math.sin(Math.PI * t / .6) ** 2; }); },
  rise:  () => { let p = 0; return make(1, t => { p += (140 + 900 * t * t) / SR; return (Math.sin(2 * Math.PI * p) * .4 + noise() * .15) * t * t; }); },
  lock:  () => { const f = lp(.4); return make(.5, t => f(noise()) * Math.exp(-t * 70) + (tone(t, 523, 9) + tone(t, 787, 12) + tone(t, 1310, 16)) * .22); },
  rotor: () => { const f = lp(.25); return make(1.2, t => (f(noise()) * .5 + Math.sin(2 * Math.PI * 118 * t) * .25 + Math.sin(2 * Math.PI * 236 * t) * .12) * (.65 + .35 * Math.sin(2 * Math.PI * 29 * t)) * Math.sin(Math.PI * t / 1.2)); },
};
// A low, uneasy hum with a slow pulse. Generated, so nothing to license and it never takes a share of the revenue.
function hum(total) { const f = lp(.015); return make(total, t => (Math.sin(2 * Math.PI * 55 * t) * .5 + Math.sin(2 * Math.PI * 55.6 * t) * .5 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * .7)) * .3 + f(noise()) * 3) * (.75 + .25 * Math.sin(t * .9)) + tone(t % .6, 62, 16) * .9 * (Math.floor(t / .6) % 4 !== 3)); }
// Voice always wins: everything else drops while someone is speaking and comes back in the gaps.
export function mix(total, voice, sounds, bed = 0) {
  const n = Math.ceil(total * SR), say = new Float32Array(n), rest = new Float32Array(n);
  const add = (to, pcm, at, g) => { const o = Math.round(at * SR); for (let i = 0; i < pcm.length; i++) if (o + i >= 0 && o + i < n) to[o + i] += pcm[i] * g; };
  if (bed) { const b = hum(total); for (let i = 0; i < n; i++) rest[i] += b[i] * bed * Math.min(1, i / SR * 3, (n - i) / SR * 1.5); }
  for (const v of voice) add(say, v.pcm, v.from, 1);
  for (const s of sounds) { if (!SFX[s.type]) throw new Error(`no sound called "${s.type}"`); if (!isFinite(s.at)) throw new Error(`sound "${s.type}" has no time`); add(rest, SFX[s.type](), s.at, s.gain ?? .25); }
  let env = 0; const up = 1 - Math.exp(-1 / (.012 * SR)), down = 1 - Math.exp(-1 / (.22 * SR)), out = new Float32Array(n); let sv = 0, sr = 0;
  for (let i = 0; i < n; i++) { const x = Math.abs(say[i]); env += (x > env ? up : down) * (x - env); rest[i] *= 1 / (1 + 40 * env); if (env > .02) { sv += say[i] ** 2; sr += rest[i] ** 2; } out[i] = Math.tanh(say[i] + rest[i]); }
  out.margin = 10 * Math.log10(sv / (sr || 1e-9)); return out;
}
