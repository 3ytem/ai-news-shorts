// Shared stagecraft for Sour Solution scenes, so each episode only writes what is new about it.
import { THREE, W, H, LIME, BONE, INK, RED, PIXEL, clamp, lerp, prog, hash, type, critter } from './sour.js';
export const deg = Math.PI / 180;
export function kit(stage) {
  const { scene } = stage, lights = scene.children.filter(o => o.isHemisphereLight || o.isDirectionalLight), base = lights.map(l => l.intensity);
  const spot = new THREE.SpotLight('#ffffff', 0, 60, .42, .55, 1.2); spot.position.set(0, 13, 0); scene.add(spot, spot.target);
  const all = [], k = {
    all, spot, dim: v => lights.forEach((l, i) => l.intensity = base[i] * v), keep: (...o) => { all.push(...o); return o[0]; },
    show(...on) { all.forEach(o => o.visible = on.includes(o)); k.dim(1); spot.intensity = 0; spot.position.set(0, 13, 0); spot.target.position.set(0, 0, 0); },
    // Dark room, one lamp. Keep power near 60 or the print pass turns it white.
    dark: (power = 60, amb = .08) => { k.dim(amb); spot.intensity = power; },
    glowBody(p, color, amount = .5) { p.mesh.material.emissive = new THREE.Color(color); p.mesh.material.emissiveIntensity = amount; return p; },
    prop: (n, o) => k.keep(stage.prop(n, o)), crowd: (n, c, o) => k.keep(stage.crowd(n, c, o)),
    group(...parts) { const g = new THREE.Group(); scene.add(g); if (parts.length) g.add(...parts); return k.keep(g); },
    // One AI, in 3D. eye(open 0..1, color)
    actor(color = LIME) { const g = new THREE.Group(), b = k.glowBody(stage.prop('critter', { fill: color, edge: '#ffffff', width: 2.5 }), color), e = stage.prop('critter_eye', { glow: true, fill: '#d8d2c4' }), p = stage.prop('critter_pupil', { glow: true, fill: INK }); scene.add(g); g.add(b, e, p); g.eye = (open = 1, c = '#d8d2c4') => { const shut = open < .3; e.mesh.material.color.set(shut ? color : c).multiplyScalar(shut ? .75 : 1); p.scale.set(1, shut ? .3 : 1, shut ? 2.6 : 1); p.position.y = shut ? .49 : 0; }; g.paintBody = c => { b.mesh.material.color.set(c); b.mesh.material.emissive.set(c); }; return k.keep(g); },
    // Point a +X-facing thing at a spot.
    look(g, x, y, z) { const d = new THREE.Vector3(x, y, z).sub(g.position); g.rotation.set(0, Math.atan2(-d.z, d.x), 0); g.rotateZ(Math.atan2(d.y, Math.hypot(d.x, d.z))); },
  }; return k; }
// Big word that lands at `at`.
export const slam = (g, text, x, y, size, t, at, o = {}) => { if (t < at - .03) return; const e = lerp(o.from || 1.9, 1, prog(t, at - .03, at + .1, 'out')); g.save(); g.translate(x, y); g.scale(e, e); type(g, text, 0, 0, size, { t, jit: 4, ...o }); g.restore(); };
export const sprite = (g, color, px, x, y, step = 0) => { const c = critter(color, px, step); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); g.imageSmoothingEnabled = true; };
// Text typed out between two moments, centred on its final width.
export const typed = (g, text, y, t, at, end, color, size = 58, box = null, x = W / 2) => { if (t < at) return; const k = clamp((t - at) / Math.max(.08, end - at)); g.font = `${size}px ${PIXEL}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(text).width, n = Math.ceil(text.length * k); if (box) { g.fillStyle = box; g.fillRect(x - w / 2 - 24, y - size * .72, w + 48, size * 1.4); } g.fillStyle = color; g.fillText(text.slice(0, n), x - w / 2, y); if (k < 1) g.fillRect(x - w / 2 + g.measureText(text.slice(0, n)).width + 8, y - size * .44, size * .5, size * .86); };
// Sound helpers: const { p, many, spray } = foley(list)
export const foley = s => { const pan = i => ((i * 37) % 13) / 6.5 - 1, p = (at, type, gain = .6, pn = 0) => s.push({ at, type, gain, pan: pn }), many = (n, at, gap, type, gain) => { for (let i = 0; i < n; i++) p(at + i * gap + (hash(i + at) - .5) * gap * .3, type, gain * (.7 + .3 * hash(i * 3 + 1)), pan(i)); }; return { pan, p, many, spray: (at, n = 1) => { p(at - .12, 'rattle', .22, .3); for (let i = 0; i < n; i++) p(at + i * .16, 'spray', .5, i % 2 ? .3 : -.3); } }; };
// The lemon and the name.
export function signoff(out, { paper, lemon, tag, ease }) { return { from: out, draw(g, t) { paper(g, 'black', t); const a = out + .12; if (t < a) return; const e = ease.back(clamp((t - a) / .2)); g.save(); g.translate(W / 2, 640); g.rotate(-.06); g.scale(e, e); lemon(g, -252, -260, 36); g.restore(); tag(g, 'Sour', 430, 1010, 330, prog(t, a + .06, a + .32, 'linear'), { seed: 41 }); tag(g, 'Solution', 545, 1220, 250, prog(t, a + .2, a + .5, 'linear'), { color: BONE, seed: 47 }); } }; }
export const badge = (out, lemon) => (g, t) => { if (t < out) { g.save(); g.fillStyle = INK; g.beginPath(); g.arc(84, 148, 46, 0, 7); g.fill(); lemon(g, 52, 119, 4.5); g.restore(); } };

// ---- the clean look (story.json: "look": "clean"). One font, no paint, no drips. ----
// A plain big word that settles into place. at = the moment it is said. until = when it leaves.
export const word = (g, text, y, size, t, at, o = {}) => { if (t < at) return; const i = prog(t, at, at + .22, 'out'), out = o.until ? 1 - prog(t, o.until - .2, o.until, 'in') : 1; if (out <= 0) return; g.save(); g.globalAlpha = i * out; g.translate(o.x ?? W / 2, y + (1 - i) * 26); let s = size; g.font = `${s}px "Archivo Black"`; s *= Math.min(1, 930 / g.measureText(text).width); type(g, text, 0, 0, s, { color: o.color || BONE, box: o.box || null, jit: 0 }); g.restore(); };
// The lemon and the name, set in the same font as everything else.
export function cleanSignoff(out, { paper, lemon, ease }) { return { from: out, draw(g, t) { paper(g, 'black', 0); const e = ease.out(clamp((t - out - .1) / .45)); if (e <= 0) return; g.save(); g.globalAlpha = e; lemon(g, W / 2 - 7 * 34, 520 + (1 - e) * 30, 34); g.restore(); word(g, 'Sour', 1130, 210, t, out + .22, { color: LIME }); word(g, 'Solution', 1320, 170, t, out + .34); } }; }
