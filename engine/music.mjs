// A three-piece punk band made of maths, so there is nothing to license or split revenue with.
// score: { bpm, drop, duck, level, sections: [{ from, to, play: 'feedback'|'full'|'chug'|'half'|'hit' }] }. Gaps between sections are dead silence.
import { SR } from './voice.mjs';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
// Karplus-Strong: a burst of noise going round a delay line is a plucked string.
function pluck(out, at, hz, sec, damp, gain) { const len = SR / hz, n = Math.floor(len), frac = len - n, buf = new Float32Array(n + 1); for (let i = 0; i <= n; i++) buf[i] = rnd(); let p = 0, prev = 0; const o = Math.round(at * SR), m = Math.min(out.length - o, Math.floor(sec * SR)); for (let i = 0; i < m; i++) { const a = buf[p], b = buf[(p + 1) % (n + 1)], y = a + (b - a) * (1 - frac); const v = (y * .5 + prev * .5) * damp; prev = y; buf[p] = v; p = (p + 1) % (n + 1); if (o + i >= 0) out[o + i] += y * gain * Math.min(1, (m - i) / 300); } }
const biquad = (type, f, q, db = 0) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40); let b0, b1, b2, a0, a1, a2; if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
const hit = (out, at, sec, f, g = 1) => { const o = Math.round(at * SR); for (let i = 0; i < sec * SR && o + i < out.length; i++) if (o + i >= 0) out[o + i] += f(i / SR) * g; };
const drums = { kick: (o, t, g = 1) => hit(o, t, .28, s => Math.tanh(Math.sin(2 * Math.PI * (48 * s + 7 * (1 - Math.exp(-s * 38)))) * Math.exp(-s * 13) * 2 + rnd() * Math.exp(-s * 400) * .5), g),
  snare: (o, t, g = 1) => { const h = biquad('hp', 900, .7); hit(o, t, .24, s => Math.tanh(h(rnd()) * Math.exp(-s * 19) * 1.5 + Math.sin(2 * Math.PI * (185 * s + 2 * (1 - Math.exp(-s * 60)))) * Math.exp(-s * 24) * 1.1), g); },
  hat: (o, t, g = 1, open = false) => { const h = biquad('hp', 7200, .8); hit(o, t, open ? .3 : .06, s => h(rnd()) * Math.exp(-s * (open ? 11 : 75)), g); },
  crash: (o, t, g = 1) => { const h = biquad('hp', 3800, .6); hit(o, t, 1.6, s => h(rnd()) * Math.exp(-s * 3.1) * .9, g); } };
const RIFF = [82.41, 82.41, 98, 110, 82.41, 82.41, 123.47, 110]; // two beats each: E E G A E E B A

export function music(total, { bpm = 172, drop = 0, level = .3, sections }) {
  const n = Math.ceil(total * SR), gl = new Float32Array(n), gr = new Float32Array(n), bass = new Float32Array(n), kit = new Float32Array(n), cym = new Float32Array(n), beat = 60 / bpm;
  for (const { from, to, play } of sections) {
    const b0 = Math.ceil((from - drop) / beat - .05), b1 = Math.floor((to - drop) / beat - .01);
    if (play === 'hit') { for (const [o, s] of [[gl, .996], [gr, 1.004]]) for (const r of [1, 1.5, 2]) pluck(o, from, 82.41 * r * s, to - from, .9985, .5); pluck(bass, from, 41.2, to - from, .998, .9); drums.kick(kit, from); drums.snare(kit, from, .8); drums.crash(cym, from, .9); continue; }
    if (play === 'feedback') { for (const [o, d] of [[gl, 0], [gr, .4]]) { let p = 0; hit(o, from, to - from, s => { const k = s / (to - from); p += (330 + 330 * k * k + 4 * Math.sin(s * 34 + d)) / SR; return (Math.sin(2 * Math.PI * p) * .05 + rnd() * .012) * (.15 + k * k * 1.2); }); } for (let i = 0; i < 4; i++) drums.snare(kit, to - beat * (2 - i * .5), .35 + i * .15); continue; }
    for (let b = b0; b <= b1; b++) {
      const t = drop + b * beat, i = ((b % 16) + 16) % 16, root = RIFF[i >> 1], half = play === 'half', first = b === b0;
      if (first) drums.crash(cym, t, .8);
      for (const e of [0, .5]) { const at = t + e * beat; if (at >= to - .03) continue; const open = play === 'full' || (half && e === 0 && i % 4 === 0), ring = half ? beat * 3.6 : beat * .5;
        if (half && !(e === 0 && i % 4 === 0)) continue;
        for (const [o, s] of [[gl, .9965], [gr, 1.0035]]) for (const r of [1, 1.5, 2]) pluck(o, at + (o === gr ? .006 : 0), root * r * s, Math.min(ring, to - at), open ? .9975 : .93, open ? .42 : .55);
        pluck(bass, at, root / 2, Math.min(half ? beat * 3 : beat * .48, to - at), .996, .9); }
      const k = ((b % 4) + 4) % 4; if (half) { if (k === 0) drums.kick(kit, t); if (k === 2) drums.snare(kit, t); drums.hat(cym, t, .3); }
      else { if (k % 2 === 0) { drums.kick(kit, t); if (k === 2) drums.kick(kit, t + beat / 2, .8); } else drums.snare(kit, t); drums.hat(cym, t, .34, play === 'full'); drums.hat(cym, t + beat / 2, .26); }
    }
  }
  // amp, speaker, and a scoop where the voice lives
  const amp = () => { const pre = biquad('hp', 110, .7), cab = biquad('lp', 4600, .8), cab2 = biquad('lp', 5600, .7), scoop = biquad('peak', 1900, .7, -7), low = biquad('peak', 130, 1, 3); return x => low(scoop(cab2(cab(Math.tanh(pre(x) * 9) * .7 + Math.tanh(pre(x) * 2) * .1)))); };
  const al = amp(), ar = amp(), bl = biquad('lp', 900, .8), out = [new Float32Array(n), new Float32Array(n)]; let gate = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, on = sections.some(s => t >= s.from - .01 && t < s.to) ? 1 : 0; gate += (on - gate) * (on ? .02 : .006); const a = al(gl[i]), b = ar(gr[i]), m = Math.tanh(bl(bass[i]) * 2.2) * .5 + kit[i] * .62;
    out[0][i] = (a * .62 + b * .12 + m + cym[i] * .32) * gate * level; out[1][i] = (b * .62 + a * .12 + m + cym[i] * .26) * gate * level; }
  return out;
}
