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
};
export function mix(total, voice, sounds) {
  const out = new Float32Array(Math.ceil(total * SR));
  const add = (pcm, at, g) => { const o = Math.round(at * SR); for (let i = 0; i < pcm.length; i++) if (o + i >= 0 && o + i < out.length) out[o + i] += pcm[i] * g; };
  for (const v of voice) add(v.pcm, v.from, 1);
  for (const s of sounds) { if (!SFX[s.type]) throw new Error(`no sound called "${s.type}"`); add(SFX[s.type](), s.at, s.gain ?? .25); }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]);
  return out;
}
