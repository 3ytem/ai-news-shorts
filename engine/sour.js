// Sour Solution: photocopied punk zine meets 8-bit. Black, bone and one sour lime; red only for "it broke the rule".
// 3D comes from the Signal stage, then gets re-printed by the `ink` pass. Type, paint and paper are drawn on top.
// One scene turns into the next: see `turn`.
import * as THREE from 'three';
export * from './signal.js';
import { clamp, lerp, prog, ease, hash } from './signal.js';
export const W = 1080, H = 1920, LIME = '#d4ff1f', BONE = '#f1ece0', INK = '#0b0b0b', RED = '#ff2b2b';
export const TYPE = '"Archivo Black"', HAND = '"Sedgwick Ave Display"', PIXEL = 'Silkscreen';
export const sheet = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const boil = (t, fps = 8) => Math.floor(t * fps);

// ---------- ink: re-prints a 3D frame as a photocopy, ASCII, or pixels ----------
export function makeInk() {
  const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setSize(W, H, false);
  const GL = ' .:-=+*x#%@', gw = 32, gh = 52, at = sheet(gw * GL.length, gh), a = at.getContext('2d'); a.fillStyle = '#000'; a.fillRect(0, 0, at.width, gh); a.fillStyle = '#fff'; a.font = `700 ${gh * .9}px B612`; a.textAlign = 'center'; a.textBaseline = 'middle'; [...GL].forEach((c, i) => a.fillText(c, gw * (i + .5), gh * .54));
  const tex = new THREE.Texture(undefined); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; const glyphs = new THREE.CanvasTexture(at);
  const m = new THREE.ShaderMaterial({ uniforms: { src: { value: tex }, glyphs: { value: glyphs }, n: { value: GL.length }, mode: { value: 0 }, cell: { value: 18 }, t: { value: 0 }, gain: { value: 1 }, paper: { value: new THREE.Color(BONE).convertLinearToSRGB() }, inv: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D src,glyphs; uniform float n,mode,cell,t,gain,inv; uniform vec3 paper; const vec2 R=vec2(1080.,1920.);
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float lum(vec3 c){return dot(c,vec3(.35,.5,.15));}
    float bayer(vec2 p){ vec2 q=mod(floor(p),4.); float a=mod(q.x,2.),b=mod(q.y,2.),c=floor(q.x/2.),d=floor(q.y/2.); return (4.*(mod(a+b,2.)*2.+b)+mod(c+d,2.)*2.+d+.5)/16.; }
    vec4 cellAt(vec2 sz){ vec2 c=(floor(v*R/sz)+.5)*sz/R; return textureLod(src,c,log2(max(1.,sz.x*.8))); }
    void main(){ vec2 px=v*R; vec3 c; vec3 o; if(mode<.5){ c=texture2D(src,v).rgb*gain; float l=pow(lum(c),.78)*1.25; float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
          vec2 q=mat2(.7071,-.7071,.7071,.7071)*px/6.5; float dot_=.5+.25*(cos(q.x*6.2832)+cos(q.y*6.2832)); float k=smoothstep(dot_-.16,dot_+.16,l*1.05-.03+(h(px+floor(t*12.))-.5)*.16); k=mix(k,step(.5,l),.18); vec3 hue=c/max(.001,max(c.r,max(c.g,c.b))); o=mix(paper,hue,smoothstep(.22,.42,s))*k; }
      else if(mode<1.5){ vec2 sz=vec2(cell,cell*1.625); c=cellAt(sz).rgb*gain; float l=clamp(pow(lum(c),.62)*1.35,0.,.999); float i=floor(l*n); vec2 f=fract(px/sz); float g=texture2D(glyphs,vec2((i+f.x)/n,f.y)).r; float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); vec3 hue=c/max(.001,max(c.r,max(c.g,c.b))); o=mix(paper,hue,smoothstep(.16,.34,s))*g*(.45+.75*l); }
      else { c=cellAt(vec2(cell)).rgb*gain; float l=pow(lum(c),.7)*1.2; float k=floor(clamp(l,0.,.999)*3.+bayer(px/cell))/3.; float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); vec3 hue=c/max(.001,max(c.r,max(c.g,c.b))); o=mix(paper,hue,smoothstep(.2,.4,s))*clamp(k,0.,1.); }
      o=mix(o,paper-o,inv); gl_FragColor=vec4(o,1.); }` });
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return (source, t, { mode = 'photo', cell = 18, gain = 1, inv = 0 } = {}) => { if (tex.image !== source) tex.image = source; tex.needsUpdate = true; Object.assign(m.uniforms.mode, { value: { photo: 0, ascii: 1, pixel: 2 }[mode] }); m.uniforms.cell.value = cell; m.uniforms.t.value = t; m.uniforms.gain.value = gain; m.uniforms.inv.value = inv; r.render(scene, cam); return r.domElement; };
}

// ---------- paper, paint, type ----------
const cache = {};
function noiseSheet(kind) { // photocopier dirt: specks, streaks and a soft fold
  if (cache[kind]) return cache[kind]; const c = sheet(), g = c.getContext('2d'), dark = kind === 'black'; g.fillStyle = dark ? INK : kind === 'lime' ? LIME : BONE; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { const s = hash(i + 1) ** 6 * 7 + .7; g.fillStyle = `rgba(${dark ? '241,236,224' : '11,11,11'},${hash(i + 7) * (dark ? .17 : .26)})`; g.fillRect(hash(i * 3) * W, hash(i * 5 + 2) * H, s, s * (.5 + hash(i + 3))); }
  for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${dark ? '241,236,224' : '11,11,11'},.035)`; g.fillRect(hash(i + 60) * W, 0, 2 + hash(i) * 26, H); }
  return cache[kind] = c; }
export const paper = (g, kind = 'black', t = 0) => { const b = boil(t, 8); g.save(); if (b % 2) { g.translate(W, 0); g.scale(-1, 1); } if (b % 4 > 1) { g.translate(0, H); g.scale(1, -1); } g.drawImage(noiseSheet(kind), 0, 0); g.restore(); };
export function fit(g, text, font, width, max = 900) { g.font = `100px ${font}`; return Math.min(max, 100 * width / g.measureText(text).width); }
// Big type. cut 0..1 slides it apart in horizontal scissor strips.
export function type(g, text, x, y, size, { color = BONE, font = TYPE, rot = 0, align = 'center', cut = 0, seed = 1, box = null, t = 0, jit = 0 } = {}) {
  const draw = () => { g.font = `${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; if (box) { const w = g.measureText(text).width; g.fillStyle = box; g.fillRect(align === 'center' ? -w / 2 - size * .14 : -size * .14, -size * .56, w + size * .28, size * 1.06); } g.fillStyle = color; g.fillText(text, 0, 0); };
  const b = boil(t); g.save(); g.translate(x + (hash(b + seed) - .5) * jit, y + (hash(b + seed + 4) - .5) * jit); g.rotate(rot + (hash(b + seed + 8) - .5) * jit * .002);
  if (cut <= .002) draw(); else { const n = 6, hh = size * 1.3; for (let i = 0; i < n; i++) { g.save(); g.beginPath(); g.rect(-3000, -hh / 2 + hh * i / n, 6000, hh / n + .6); g.clip(); g.translate((hash(i * 7 + seed) - .5) * 2 * cut * W * 1.1, 0); draw(); g.restore(); } } g.restore(); }
// A spray line through points, drawn on as k goes 0→1, with overspray and drips.
export function spray(g, pts, k, { color = LIME, width = 34, seed = 1, drips = 2 } = {}) {
  if (k <= 0) return; const P = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 0; j < 22; j++) { const u = j / 22, f = q => .5 * (2 * p1[q] + (p2[q] - p0[q]) * u + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * u * u + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * u ** 3); P.push([f(0), f(1)]); } } P.push(pts.at(-1));
  const n = Math.max(1, Math.floor(P.length * clamp(k))); g.save(); g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.lineWidth = width; g.globalAlpha = .96; g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < n; i++) g.lineTo(...P[i]); g.stroke();
  for (let i = 0; i < n; i += 1) for (let j = 0; j < 7; j++) { const a = hash(i * 13 + j + seed) * 6.283, r = width * (.42 + hash(i * 5 + j * 3 + seed) ** 2 * 1.1), s = 1 + hash(i + j * 9 + seed) * 4.2; g.globalAlpha = .75 - r / width * .38; g.fillRect(P[i][0] + Math.cos(a) * r, P[i][1] + Math.sin(a) * r, s, s); }
  g.globalAlpha = .96; for (let d = 0; d < drips; d++) { const i = Math.floor(P.length * (.2 + .65 * hash(d * 3 + seed))), q = clamp((k * P.length - i) / P.length * 2.2); if (q <= 0) continue; const L = width * (1.4 + hash(d + seed) * 3) * q; g.lineWidth = width * .17; g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0], P[i][1] + L); g.stroke(); g.beginPath(); g.arc(P[i][0], P[i][1] + L, width * .13, 0, 7); g.fill(); } g.restore(); }
// Graffiti lettering, written on from left to right.
export function tag(g, text, x, y, size, k, { color = LIME, rot = -.05, seed = 1, drips = 3, edge = null } = {}) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width, front = -w / 2 - size * .3 + (w + size * .6) * clamp(k);
  g.save(); g.beginPath(); g.rect(-w / 2 - size, -size * 1.5, front + w / 2 + size, size * 3); g.clip(); g.lineJoin = 'round'; if (edge) { g.strokeStyle = edge; g.lineWidth = size * .2; g.strokeText(text, 0, 0); } g.fillStyle = g.strokeStyle = color; g.lineWidth = size * .045; g.strokeText(text, 0, 0); g.fillText(text, 0, 0);
  for (let i = 0; i < w / 4; i++) { const px = (hash(i + seed) - .5) * w * 1.04, py = (hash(i * 3 + seed) - .5) * size * 1.15, s = 1 + hash(i * 7 + seed) * 4; g.globalAlpha = .7; g.fillRect(px, py, s, s); }
  g.globalAlpha = 1; for (let d = 0; d < drips; d++) { const px = (hash(d * 5 + seed) - .5) * w * .8, L = size * (.25 + hash(d + seed) * .6) * clamp((k - .5) * 2); g.fillRect(px, size * .18, size * .035, L); g.beginPath(); g.arc(px + size * .017, size * .18 + L, size * .032, 0, 7); g.fill(); } g.restore(); g.restore(); }
// Cut-out label, like a zine caption.
export function label(g, text, x, y, size, { bg = BONE, color = INK, rot = 0, font = TYPE, align = 'center', seed = 1 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px ${font}`; const w = g.measureText(text).width, p = size * .28, h = size * 1.28, x0 = align === 'center' ? -w / 2 - p : -p; g.fillStyle = bg; g.beginPath(); g.moveTo(x0 + hash(seed) * 6, -h / 2 - hash(seed + 1) * 5); g.lineTo(x0 + w + 2 * p - hash(seed + 2) * 6, -h / 2 + hash(seed + 3) * 6); g.lineTo(x0 + w + 2 * p + hash(seed + 4) * 6, h / 2 - hash(seed + 5) * 4); g.lineTo(x0 - hash(seed + 6) * 5, h / 2 + hash(seed + 7) * 5); g.fill(); g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x0 + p, size * .04); g.restore(); }

// ---------- pixel art ----------
export function eye(open, color, px = 4) { // open 0..1; one 19x13 sprite per state, cached
  const lv = Math.round(clamp(open) * 6), key = `e${lv}${color}${px}`; if (cache[key]) return cache[key]; const c = sheet(19 * px, 13 * px), g = c.getContext('2d'), o = lv / 6; const p = (x, y, f) => { g.fillStyle = f; g.fillRect(x * px, y * px, px, px); };
  for (let x = 0; x < 19; x++) { const u = (x - 9) / 9, hh = 5.6 * o * Math.sqrt(Math.max(0, 1 - u * u * 1.02)); for (let y = 0; y < 13; y++) { const d = y - 6, ad = Math.abs(d); if (o < .12) { if (d === 0 + (Math.abs(u) < .6 ? 1 : 0)) p(x, y, color); else if (d === 2 && (x % 4 === 1) && Math.abs(u) < .85) p(x, y, color); continue; } if (ad > hh + 1) continue; if (ad > hh - .35) { p(x, y, color); continue; } const r = Math.hypot(x - 9, d * 1.02); p(x, y, r < 1.6 ? INK : r < 4.4 ? ((x === 10 || x === 11) && (d === -2) ? '#fff' : color) : BONE); } } return cache[key] = c; }
const LEMON = ['..........GGG.', '........GGGG..', '.....YYYGG....', '...YYYYYYYY...', '..YYYYYYYYYY..', '.YKYKYYYYKYKY.', 'YYYKYYYYYYKYYY', 'YYKYKYYYYKYKYY', '.YYYYYYYYYYYY.', '.YYYYKKKKYYYY.', '..YYKYYYYKYY..', '...YYYYYYYY...', '.....YYYY.....'];
export function lemon(g, x, y, px) { const col = { G: BONE, Y: LIME, K: INK }; LEMON.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = col[c]; g.fillRect(Math.round(x + i * px), Math.round(y + j * px), Math.ceil(px), Math.ceil(px)); } })); }

// ---------- the real source, photocopied and stuck up ----------
export function copy(r) { if (r.copy) return r.copy; const c = sheet(r.img.width, r.img.height), g = c.getContext('2d'); g.filter = 'invert(1) contrast(1.25)'; g.drawImage(r.img, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.drawImage(noiseSheet('bone'), 0, 0, c.width, c.height); return r.copy = c; }
export function clipping(g, r, t, { x = W / 2, y = 800, rot = -.05, zoom = 1, show = 760, mark = 0, host = '' }) {
  const p = copy(r), my = r.lines.reduce((s, l) => s + l.y + l.h / 2, 0) / r.lines.length, top = my - show / 2, w = p.width; g.save(); g.translate(x, y); g.rotate(rot); g.scale(zoom, zoom); g.translate(-w / 2, -show / 2);
  const path = () => { g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 40; i++) g.lineTo(w * i / 40, (hash(i + 3) - .5) * 16); for (let i = 0; i <= 40; i++) g.lineTo(w * (1 - i / 40), show + (hash(i + 90) - .5) * 26); g.closePath(); };
  g.save(); g.translate(16, 22); g.fillStyle = 'rgba(0,0,0,.55)'; path(); g.fill(); g.restore(); g.save(); path(); g.clip(); g.drawImage(p, 0, top, w, show, 0, 0, w, show); g.globalCompositeOperation = 'multiply'; g.fillStyle = LIME;
  let left = clamp(mark) * r.lines.reduce((s, l) => s + l.w, 0); for (const l of r.lines) { const q = Math.min(left, l.w); left -= q; if (q > 0) { g.beginPath(); g.moveTo(l.x - 10, l.y - top - 6); g.lineTo(l.x + q + 8, l.y - top - 11); g.lineTo(l.x + q + 12, l.y - top + l.h + 8); g.lineTo(l.x - 6, l.y - top + l.h + 12); g.fill(); } } g.restore();
  if (host) label(g, host, 40, -34, 34, { align: 'left', bg: INK, color: BONE, font: 'B612', rot: .012 }); g.restore(); }

// ---------- transitions: A becomes B ----------
const pieces = (c, nx, ny, f) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f(i, j, W * i / nx, H * j / ny, W / nx, H / ny); };
export const turn = {
  // A breaks into tiles that fly off and land as B.
  shatter(g, A, B, k, { nx = 12, ny = 21, cx = W / 2, cy = 800 } = {}) { g.fillStyle = INK; g.fillRect(0, 0, W, H); const src = k < .5 ? A : B, q = k < .5 ? ease.out(k * 2) : 1 - ease.out(k * 2 - 1) ** .8; pieces(g, nx, ny, (i, j, x, y, w, h) => { const s = i * 31 + j * 17, dx = x + w / 2 - cx, dy = y + h / 2 - cy, r = 1 + hash(s) * 1.6; g.save(); g.translate(x + w / 2 + dx * q * r * 1.1 + (hash(s + 2) - .5) * 420 * q, y + h / 2 + dy * q * r * .9 + (hash(s + 3) - .5) * 420 * q); g.rotate((hash(s + 4) - .5) * 5 * q); const z = lerp(1, .3 + hash(s + 5) * 1.1, q); g.scale(z, z); g.drawImage(src, x, y, w, h, -w / 2, -h / 2, w + 1, h + 1); g.restore(); }); },
  // Fly through a hole in A at (x, y); B is what was behind it.
  hole(g, A, B, k, { x = W / 2, y = 810, r = 120, sides = 0, rot = 0 } = {}) { const z = Math.exp(Math.log(26) * ease.in(clamp(k))), bz = lerp(.5, 1, ease.out(k)); g.fillStyle = INK; g.fillRect(0, 0, W, H); const cx = lerp(x, W / 2, k), cy = lerp(y, H / 2, k); g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-x, -y); g.drawImage(A, 0, 0); g.restore(); g.save(); g.beginPath(); const R = r * z; if (sides) for (let i = 0; i < sides; i++) g.lineTo(cx + R * Math.cos(rot + i * 6.2832 / sides), cy + R * Math.sin(rot + i * 6.2832 / sides)); else g.arc(cx, cy, R, 0, 7); g.clip(); g.translate(W / 2, H / 2); g.scale(bz, bz); g.translate(-W / 2, -H / 2); if (bz < 1) { g.fillStyle = INK; g.fillRect(-W, -H, W * 3, H * 3); } g.drawImage(B, 0, 0); g.restore(); },
  // Pixels grow until they swallow the picture, then shrink into the next one.
  mosaic(g, A, B, k, { max = 270 } = {}) { const src = k < .5 ? A : B, q = k < .5 ? k * 2 : 2 - k * 2, s = Math.max(1, Math.pow(max, ease.io(q))); const w = Math.max(2, Math.round(W / s)), h = Math.max(3, Math.round(H / s)); const c = cache.mos ??= sheet(); const m = c.getContext('2d'); m.imageSmoothingEnabled = true; m.drawImage(src, 0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, w, h, 0, 0, W, H); g.imageSmoothingEnabled = true; },
  // A is a poster. Rip it down.
  tear(g, A, B, k, { dir = 1 } = {}) { g.drawImage(B, 0, 0); const q = ease.io(k), edge = y => W * (.5 + .16 * Math.sin(y / 260) + (hash(Math.floor(y / 26)) - .5) * .05); for (const s of [-1, 1]) { const off = q * 1.15 * W * s * (s === dir ? 1 : .86), rot = q * .22 * s; const path = e => { g.beginPath(); g.moveTo(s < 0 ? -80 : W + 80, -80); for (let y = -80; y <= H + 80; y += 26) g.lineTo(edge(y) + e * -s, y); g.lineTo(s < 0 ? -80 : W + 80, H + 80); g.closePath(); }; g.save(); g.translate(off, q * q * 240); g.rotate(rot); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 40; path(s === dir ? 26 + 12 * Math.sin(k * 9) : 4); g.fillStyle = BONE; g.fill(); g.shadowBlur = 0; path(0); g.clip(); g.drawImage(A, 0, 0); g.restore(); } },
  // Spray paint floods the frame; B is under the paint.
  flood(g, A, B, k, { color = LIME } = {}) { const zig = [[-120, 180], [W + 140, 330], [-140, 620], [W + 140, 860], [-140, 1150], [W + 140, 1420], [-140, 1680], [W + 160, 1860]]; g.drawImage(A, 0, 0); spray(g, zig, clamp(k * 1.9), { color, width: 400, drips: 0 }); if (k > .42) { const c = cache.fl ??= sheet(), m = c.getContext('2d'); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); spray(m, zig, clamp((k - .42) * 1.9), { color: '#000', width: 400, drips: 0 }); m.globalCompositeOperation = 'source-in'; m.drawImage(B, 0, 0); g.drawImage(c, 0, 0); if (k > .93) { g.globalAlpha = (k - .93) / .07; g.drawImage(B, 0, 0); g.globalAlpha = 1; } } },
  // A is squeezed flat into one bright line; B opens out of the line.
  line(g, A, B, k, { y = 800, color = LIME } = {}) { g.fillStyle = INK; g.fillRect(0, 0, W, H); const a = k < .5, q = a ? 1 - ease.in(k * 2) : ease.out(k * 2 - 1), h = Math.max(7, H * q); g.drawImage(a ? A : B, 0, 0, W, H, 0, lerp(y, 0, q) - 0, W, h); if (q < .12) { g.fillStyle = color; for (let x = 0; x < W; x += 12) { const e = Math.exp(-(((x - W / 2) / 330) ** 2)), v = (14 + 240 * e * hash(x + boil(k * 10, 6))) * (1 - q * 8); g.fillRect(x, lerp(y, 0, q) - v / 2, 7, v); } } },
  // Propeller blades sweep the old picture away.
  blades(g, A, B, k, { x = W / 2, y = 800, n = 4 } = {}) { g.drawImage(A, 0, 0); g.save(); g.beginPath(); const spin = k * 4.2, w = ease.io(k) * 6.2832 / n + .002; for (let i = 0; i < n; i++) { const a = spin + i * 6.2832 / n; g.moveTo(x, y); g.arc(x, y, 2300, a, a + w); } g.clip(); g.drawImage(B, 0, 0); g.restore(); g.strokeStyle = LIME; g.lineWidth = 16 * (1 - k); g.beginPath(); for (let i = 0; i < n; i++) { const a = spin + i * 6.2832 / n + w; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 2300, y + Math.sin(a) * 2300); } g.stroke(); },
  // Scissors: strips of A slide out, strips of B slide in.
  strips(g, A, B, k, { n = 9 } = {}) { g.drawImage(B, 0, 0); for (let i = 0; i < n; i++) { const q = ease.in(clamp(k * 1.7 - hash(i * 3) * .7)), s = i % 2 ? 1 : -1; g.drawImage(A, 0, H * i / n, W, H / n + 1, q * W * 1.1 * s, H * i / n, W, H / n + 1); } },
};

// ---------- captions: words cut out and stuck down as they are said ----------
export function zine(g, chunks, t, alarm = []) { const i = chunks.findIndex(c => t >= c.from && t < c.to); if (i < 0) return; const c = chunks[i], size = 70; g.font = `${size}px ${TYPE}`; const pad = 18, gap = 8, ws = c.words.map(w => g.measureText(w.w).width + pad * 2), total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), z = Math.min(1, 930 / total); g.save(); g.translate(W / 2 - 22, 1440); g.scale(z, z); let x = -total / 2;
  c.words.forEach((w, j) => { const age = t - w.at, next = c.words[j + 1]?.at ?? c.to, now = t < next, s = i * 9 + j, bare = w.w.toLowerCase().replace(/[^a-z0-9]/g, ''); if (age >= 0) { const q = 1 + .22 * (1 - clamp(age / .09)), red = alarm.includes(bare); g.save(); g.translate(x + ws[j] / 2, (hash(s + 2) - .5) * 9); g.rotate((hash(s) - .5) * .06); g.scale(q, q); if (now && !red) { g.fillStyle = LIME; g.fillRect(-ws[j] / 2 - 5, -size * .62 - 5, ws[j] + 10, size * 1.22 + 10); } g.fillStyle = red ? RED : now ? INK : BONE; g.fillRect(-ws[j] / 2, -size * .62, ws[j], size * 1.22); g.fillStyle = red ? '#fff' : now ? LIME : INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${TYPE}`; g.fillText(w.w, 0, 3); g.restore(); } x += ws[j] + gap; }); g.restore(); }
