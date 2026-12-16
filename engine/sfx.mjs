// Small physical noises, synthesised so there is nothing to license. No music.
import fs from 'node:fs'; import path from 'node:path'; import { SR, readPcm } from './voice.mjs'; import { music } from './music.mjs';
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
  // --- things you can touch: close to the mic, no room ---
  key:   () => { const v = .8 + Math.abs(noise()) * .5, f = lp(.45); return make(.11, t => (f(noise()) * Math.exp(-t * 210) * 1.3 + Math.sin(2 * Math.PI * 1850 * v * t) * Math.exp(-t * 170) * .25 + (t > .052) * (f(noise()) * Math.exp(-(t - .052) * 260) * .55)) * v); },
  flip:  () => { const f = lp(.3), v = .85 + Math.abs(noise()) * .3; return make(.17, t => f(noise()) * Math.sin(Math.PI * Math.min(1, t / .09)) * .55 + (t > .085) * (f(noise()) * Math.exp(-(t - .085) * 130) * 1.4 + tone(Math.max(0, t - .085), 240 * v, 70) * .6)); },
  toggle:() => { const f = lp(.5); return make(.16, t => f(noise()) * Math.exp(-t * 240) + tone(t, 1300, 130) * .4 + (t > .06) * (f(noise()) * Math.exp(-(t - .06) * 170) * 1.3 + tone(Math.max(0, t - .06), 760, 75) * .6)); },
  latch: () => { const f = lp(.35); return make(.34, t => f(noise()) * Math.exp(-t * 130) * 1.2 + (t > .1) * (f(noise()) * Math.exp(-(t - .1) * 75) * 1.5 + tone(Math.max(0, t - .1), 310, 22) * .5 + tone(Math.max(0, t - .1), 655, 28) * .25)); },
  shutter:() => { const f = lp(.55); return make(.15, t => [0, .03, .078].reduce((s, o, i) => s + (t > o) * f(noise()) * Math.exp(-(t - o) * [260, 190, 150][i]) * [1, .7, 1.2][i], 0) + tone(t, 2400, 190) * .2); },
  slide: () => { let a = 0, b = 0; return make(.3, t => { a += .4 * (noise() - a); b += .1 * (a - b); return (a - b) * Math.sin(Math.PI * t / .3) ** .7 * (.75 + .25 * Math.sin(t * 330)) * .9; }); },
  crumple:() => { const f = lp(.5); let e = 0; return make(.6, (t, i) => { if (i % 210 === 0 && Math.abs(noise()) > .45) e = .5 + Math.abs(noise()) * .7; e *= .991; return f(noise()) * e * Math.sin(Math.PI * Math.min(1, t / .6)) ** .5; }); },
  tape:  () => { const f = lp(.6); let g = 0; return make(.42, (t, i) => { if (i % Math.floor(330 - t * 420) === 0) g = 1; g *= .985; return f(noise()) * g * (.6 + t) * Math.min(1, (.42 - t) * 22); }); },
  rubber:() => { let p = 0; return make(.2, t => { p += (170 + 210 * Math.exp(-t * 22)) / SR; return (Math.sin(2 * Math.PI * p) * .8 + noise() * Math.exp(-t * 320) * .5) * Math.exp(-t * 19); }); },
  coin:  () => make(.6, t => [2637, 3951, 5310, 6890].reduce((s, h, i) => s + Math.sin(2 * Math.PI * h * t + i) * Math.exp(-t * (9 + i * 5)), 0) * .17 + noise() * Math.exp(-t * 500) * .5),
  glass: () => make(.5, t => [1720, 2890, 4410, 6120].reduce((s, h, i) => s + Math.sin(2 * Math.PI * h * t) * Math.exp(-t * (12 + i * 7)), 0) * .18 + noise() * Math.exp(-t * 420) * .35),
  wood:  () => { const f = lp(.28); return make(.2, t => f(noise()) * Math.exp(-t * 150) * 1.4 + tone(t, 420, 48) * .7 + tone(t, 985, 80) * .3); },
  servo: () => { let p = 0; return make(.42, t => { p += (190 + 120 * Math.sin(Math.PI * t / .42)) / SR; return ((p % 1) - .5) * .22 * Math.min(1, t * 40, (.42 - t) * 30) + noise() * .05 * Math.sin(Math.PI * t / .42); }); },
  scan:  () => { let p = 0; return make(.3, t => { p += (900 + 2600 * t / .3) / SR; return Math.sin(2 * Math.PI * p) * .22 * Math.sin(Math.PI * t / .3) + noise() * .05; }); },
  // --- cuts ---
  suck:  () => { let y = 0; return make(.5, t => { const q = t / .5; y += (.02 + .5 * q * q) * (noise() - y); return y * q * q * 1.3 + Math.sin(2 * Math.PI * (60 * t + 160 * t * t)) * q * q * .35; }); },
  boom:  () => { const f = lp(.05); return make(1.5, t => Math.tanh(Math.sin(2 * Math.PI * (33 * t + 9 * (1 - Math.exp(-t * 11)))) * Math.exp(-t * 3) * 1.6 + f(noise()) * Math.exp(-t * 7) * 2)); },
  debris:() => { const f = lp(.5); let e = 0; return make(.9, (t, i) => { if (i % 480 === 0 && Math.abs(noise()) > .55 + t * .4) e = 1; e *= .9965; return f(noise()) * e * (1 - t / .9) * .8; }); },
  flutter:() => { const f = lp(.35); return make(.5, t => f(noise()) * Math.max(0, Math.sin(t * 95 * (1 - t * .7))) * Math.exp(-t * 6)); },
  zap:   () => make(.3, t => (Math.sin(2 * Math.PI * (90 * t + 1200 * t * t)) > 0 ? .3 : -.3) * Math.exp(-t * 9) + noise() * .2 * Math.exp(-t * 30)),
  bits:  () => { let h = 0; return make(.34, (t, i) => { if (i % 1400 === 0) h = 200 + Math.abs(noise()) * 1500; return (Math.sin(2 * Math.PI * h * t) > 0 ? .25 : -.25) * Math.sin(Math.PI * t / .34); }); },
  snip:  () => { const f = lp(.7); return make(.16, t => (noise() - f(noise()) * .5) * (Math.exp(-t * 120) + .8 * Math.exp(-Math.max(0, t - .07) * 140) * (t > .07)) * .8 + tone(Math.max(0, t - .07), 4200, 60) * (t > .07) * .2); },
  // --- dread: for the quiet, creepy parts ---
  heart: () => make(.55, t => Math.tanh((Math.sin(2 * Math.PI * (46 * t + 2.2 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 17) + .75 * (t > .2) * Math.sin(2 * Math.PI * 41 * (t - .2)) * Math.exp(-(t - .2) * 19)) * 2.2)),
  breath:() => { let a = 0, b = 0; return make(1.5, t => { const q = Math.sin(Math.PI * t / 1.5) ** 2, n = noise(); a += (.12 + .16 * q) * (n - a); b += .03 * (a - b); return (a - b) * q * 1.5; }); },
  whisper:() => { let a = 0, b = 0, g = 0, want = 0; return make(1.3, (t, i) => { if (i % 4300 === 0) want = Math.abs(noise()) > .3 ? 1 : .05; g += .0016 * (want - g); const n = noise(); a += .62 * (n - a); b += .2 * (a - b); return (a - b) * g * Math.sin(Math.PI * t / 1.3) * .8; }); },
  creak: () => { let p = 0; return make(1.1, t => { p += (34 + 26 * Math.sin(t * 5.3) + 60 * t) / SR; const k = p % 1; return (Math.exp(-k * 16) * Math.sin(2 * Math.PI * 640 * k / 40) * 1.2 + Math.exp(-k * 30) * noise() * .35) * Math.sin(Math.PI * t / 1.1) * .8; }); },
  hinge: () => { const f = lp(.2); return make(.8, t => f(noise()) * Math.exp(-t * 18) * 1.6 + [211, 347, 533, 812].reduce((s, h, i) => s + Math.sin(2 * Math.PI * h * t + i) * Math.exp(-t * (6 + i * 2)), 0) * .2); },
  sting: () => make(1.6, t => [311, 329.6, 466, 493.9].reduce((s, h, i) => s + Math.sin(2 * Math.PI * h * (1 + .004 * Math.sin(t * (21 + i))) * t) + .4 * Math.sin(4 * Math.PI * h * t), 0) * .13 * Math.min(1, t * 30) * Math.exp(-t * 2.3)),
  static:() => { const f = lp(.8); let g = 0; return make(.6, (t, i) => { if (i % 260 === 0) g = Math.abs(noise()) ** 2; return f(noise()) * (.12 + g * .6) * Math.min(1, (.6 - t) * 8); }); },
  fall:  () => { let p = 0, y = 0; return make(1.4, t => { p += (520 * Math.exp(-t * 1.9) + 40) / SR; y += .1 * (noise() - y); return (Math.sin(2 * Math.PI * p) * .4 + y * .6) * Math.min(1, t * 9) * Math.exp(-t * 1.7); }); },
  drip:  () => make(.35, t => Math.sin(2 * Math.PI * (900 * t + 1500 * t * t)) * Math.exp(-t * 26) * .6 + (t > .09) * Math.sin(2 * Math.PI * 1500 * t) * Math.exp(-(t - .09) * 40) * .25),
  step:  () => { const f = lp(.18); return make(.2, t => f(noise()) * Math.exp(-t * 42) * 1.4 + tone(t, 96, 32) * .6); },
  click: () => make(.05, t => (tone(t, 2900, 200) + noise() * Math.exp(-t * 300)) * .6),
  murmur:() => { let a = 0, b = 0; return make(2.2, t => { a += .07 * (noise() - a); b += .012 * (a - b); const v = [3.1, 4.7, 5.9].reduce((s, r, i) => s + Math.max(0, Math.sin(t * r * 2 + i * 2)), 0) / 2; return (a - b) * v * Math.sin(Math.PI * t / 2.2) * 2.4; }); },
  // --- sour style: street and print-shop noises ---
  spray: () => { let a = 0, b = 0; return make(.55, t => { const x = noise(); a += .55 * (x - a); b += .12 * (a - b); return (a - b) * Math.min(1, t * 40, (.55 - t) * 9) * (.85 + .15 * Math.sin(t * 60)); }); },
  rattle:() => { const f = lp(.5); return make(.5, t => { const k = t % .115; return (f(noise()) * Math.exp(-k * 120) + tone(k, 3100, 70) * .5 + tone(k, 4700, 90) * .3) * (.6 + .4 * Math.cos(t * 9)); }); },
  tear:  () => { const f = lp(.6); let h = 1; return make(.42, (t, i) => { if (i % 150 === 0) h = Math.abs(noise()); return (noise() - f(noise()) * .4) * h * Math.sin(Math.PI * Math.min(1, t / .42)) * .9; }); },
  rip:   () => { const f = lp(.4); return make(.2, t => f(noise()) * (Math.sin(t * 900 + 4000 * t * t) > 0 ? 1 : .2) * Math.exp(-t * 9)); },
  shatter:() => { const fs = [1900, 2750, 3600, 4400, 5900, 7200]; return make(.9, t => (noise() * Math.exp(-t * 40) + fs.reduce((s, f, i) => s + Math.sin(2 * Math.PI * f * t + i) * Math.exp(-Math.max(0, t - i * .035) * (14 + i * 3)) * (t > i * .035), 0) * .13)); },
  bricks:() => { const f = lp(.16); return make(.9, t => { let s = 0; for (const [o, g] of [[0, 1], [.07, .6], [.15, .5], [.27, .35], [.41, .25]]) if (t > o) s += g * Math.exp(-(t - o) * 26); return f(noise()) * s * 1.7 + Math.sin(2 * Math.PI * 58 * t) * Math.exp(-t * 9) * .8; }); },
  stamp: () => { const f = lp(.3); return make(.22, t => f(noise()) * Math.exp(-t * 55) * 1.3 + tone(t, 110, 24) * .9); },
  blip:  () => make(.11, t => (Math.sin(2 * Math.PI * (t < .05 ? 660 : 990) * t) > 0 ? .22 : -.22) * Math.min(1, (.11 - t) * 60)), // 8-bit
  shutdown:() => { let p = 0; return make(.35, t => { p += 520 * Math.exp(-t * 9) / SR; return Math.sin(2 * Math.PI * p) * Math.min(1, (.35 - t) * 14) * .5; }); },
  rotor: () => { const f = lp(.25); return make(1.2, t => (f(noise()) * .5 + Math.sin(2 * Math.PI * 118 * t) * .25 + Math.sin(2 * Math.PI * 236 * t) * .12) * (.65 + .35 * Math.sin(2 * Math.PI * 29 * t)) * Math.sin(Math.PI * t / 1.2)); },
};
// A low, uneasy hum with a slow pulse. Generated, so nothing to license and it never takes a share of the revenue.
// Dark air: no beat and no tune, just a room you don't want to be in.
function dread(total) { let a = 0, b = 0; return make(total, t => { a += .02 * (noise() - a); b += .004 * (a - b); return (a - b) * (2.2 + 1.4 * Math.sin(t * .53)) + (Math.sin(2 * Math.PI * 41 * t) + Math.sin(2 * Math.PI * 43.3 * t)) * .22 * (.6 + .4 * Math.sin(t * .37)); }); }
function hum(total) { const f = lp(.015); return make(total, t => (Math.sin(2 * Math.PI * 55 * t) * .5 + Math.sin(2 * Math.PI * 55.6 * t) * .5 + Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * .7)) * .3 + f(noise()) * 3) * (.75 + .25 * Math.sin(t * .9)) + tone(t % .6, 62, 16) * .9 * (Math.floor(t / .6) % 4 !== 3)); }
// A real sound beats a generated one: sounds/<name>.wav|mp3|aif|flac|ogg replaces the built-in of that name, or adds a new one.
const LIB = path.resolve(import.meta.dirname, '../sounds');
const load = type => { const f = ['wav', 'mp3', 'aif', 'aiff', 'flac', 'ogg', 'm4a'].map(e => path.join(LIB, `${type}.${e}`)).find(f => fs.existsSync(f)); return f ? readPcm(f) : SFX[type]?.(); };
// Short room, so nothing sounds like it was made in a vacuum.
function room(L, R, wet = .16) { for (const [ch, taps] of [[L, [1557, 1777, 2137]], [R, [1617, 1867, 2053]]]) { const out = new Float32Array(ch.length); for (const d of taps) { const len = d * 1.4 | 0, buf = new Float32Array(len); let p = 0, lpv = 0; for (let i = 0; i < ch.length; i++) { const y = buf[p]; lpv += .38 * (y - lpv); buf[p] = ch[i] + lpv * .74; p = (p + 1) % len; out[i] += y; } } for (let i = 0; i < ch.length; i++) ch[i] += out[i] * wet / 3; } }
// Voice always wins: everything else drops while someone is speaking and comes back in the gaps. Stereo, interleaved.
export function mix(total, voice, sounds, bed = 0, score = null) {
  const n = Math.ceil(total * SR), say = new Float32Array(n), L = new Float32Array(n), R = new Float32Array(n);
  for (const v of voice) { const o = Math.round(v.from * SR); for (let i = 0; i < v.pcm.length && o + i < n; i++) say[o + i] += v.pcm[i]; }
  for (const s of sounds) { const pcm = load(s.type); if (!pcm) throw new Error(`no sound called "${s.type}"`); if (!isFinite(s.at)) throw new Error(`sound "${s.type}" has no time`);
    const o = Math.round(s.at * SR), g = s.gain ?? .25, pan = s.pan ?? 0, l = g * Math.min(1, 1 - pan), r = g * Math.min(1, 1 + pan); for (let i = 0; i < pcm.length; i++) if (o + i >= 0 && o + i < n) { L[o + i] += pcm[i] * l; R[o + i] += pcm[i] * r; } }
  room(L, R); if (bed) { const dark = typeof bed === 'object', b = dark ? dread(total) : hum(total); if (dark) bed = bed.dread; for (let i = 0; i < n; i++) { const x = b[i] * bed * Math.min(1, i / SR * 3, (n - i) / SR * 1.5); L[i] += x; R[i] += x; } }
  const m = score && music(total, score), depth = score?.duck ?? 12;
  // Pass 1 measures how far the voice sits above everything else; pass 2 sets the effects so it lands near 11 dB: clearly under the voice, but still felt.
  const up = 1 - Math.exp(-1 / (.012 * SR)), down = 1 - Math.exp(-1 / (.2 * SR)), out = new Float32Array(n * 2);
  const pass = (k, write) => { let env = 0, sv = 0, sr = 0; for (let i = 0; i < n; i++) { const x = Math.abs(say[i]); env += (x > env ? up : down) * (x - env); const gf = k / (1 + 40 * env), gm = 1 / (1 + depth * env), l = L[i] * gf + (m ? m[0][i] * gm : 0), r = R[i] * gf + (m ? m[1][i] * gm : 0); if (env > .03) { sv += say[i] ** 2; sr += (l * l + r * r) / 2; } if (write) { out[i * 2] = Math.tanh(say[i] + l); out[i * 2 + 1] = Math.tanh(say[i] + r); } } return 10 * Math.log10(sv / (sr || 1e-9)); };
  const k = Math.min(1.9, Math.max(.4, 10 ** ((pass(1, false) - 11) / 20))); out.margin = pass(k, true); return out;
}
