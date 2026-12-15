// The Bench: one fixed look (paper backdrop, painted props, hard light, stop-motion steps).
// Episodes bring their own props and their own action; nothing here is a scene template.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { THREE };
export const W = 1080, H = 1920, STEP = 12; // props move 12 times a second, like film shot on twos

export const LOOKS = {
  everyone:     { paper: '#d9452c', floor: '#d9452c', ink: '#1b2424', tape: '#f3ecdc', tapeText: '#1b2424', accent: '#ffc94d' },
  intermediate: { paper: '#e6dcc6', floor: '#e6dcc6', ink: '#1b2424', tape: '#1b2424', tapeText: '#f6efdf', accent: '#ff7a45' },
  advanced:     { paper: '#17403b', floor: '#17403b', ink: '#0f1c1b', tape: '#f2b632', tapeText: '#15201f', accent: '#b3261e' },
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
// 0→1 progress of t between a and b, with an easing.
export const ease = {
  linear: k => k, in: k => k * k * k, out: k => 1 - (1 - k) ** 3, io: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2,
  back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2,
  bounce: k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; },
};
export const prog = (t, a, b, e = 'io') => ease[e](clamp((t - a) / (b - a)));
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export async function createStage(level, glbUrl) {
  const look = LOOKS[level];
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(look.paper);
  const camera = new THREE.PerspectiveCamera(24, W / H, 1, 400);
  camera.setViewOffset(W, H, 0, 150, W, H); // action sits above the captions and the Shorts buttons
  const sun = new THREE.DirectionalLight('#fff1d8', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const hemi = new THREE.HemisphereLight('#ffffff', look.paper, 1.35);
  scene.add(sun, sun.target, hemi);
  // Shadow-only floor: floor and backdrop are one seamless sheet of paper.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: look.ink, opacity: 0.34 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const gltf = await new GLTFLoader().loadAsync(glbUrl);
  const parts = {};
  for (const o of [...gltf.scene.children]) {
    o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    parts[o.name] = o;
  }
  const stage = {
    THREE, scene, camera, renderer, look, parts, floor,
    // A copy of a Forma part, inside its own group so it can be posed freely.
    prop(...names) {
      const g = new THREE.Group();
      for (const n of names) { if (!parts[n]) throw new Error(`props.sculta has no part "${n}"`); g.add(parts[n].clone(true)); }
      scene.add(g); return g;
    },
    tint(g, color) { g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(color); } }); return g; },
    // Many copies of one part. set(i, {x,y,z,ry,s,color})
    crowd(name, count) {
      let src; parts[name].traverse(m => { if (m.isMesh) src = m; });
      const geo = src.geometry.clone(); src.updateWorldMatrix(true, false); geo.applyMatrix4(src.matrixWorld);
      const im = new THREE.InstancedMesh(geo, src.material.clone(), count); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
      const d = new THREE.Object3D(), c = new THREE.Color();
      im.put = (i, p) => { d.position.set(p.x || 0, p.y || 0, p.z || 0); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.setScalar(p.s ?? 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(p.color || '#fff')); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; };
      return im;
    },
    // Aim the camera: target point, distance, angle round (deg), angle up (deg).
    shot({ x = 0, y = 1, z = 0, dist = 24, az = 30, el = 20 }) {
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      camera.position.set(x + dist * Math.sin(a) * Math.cos(e), y + dist * Math.sin(e), z + dist * Math.cos(a) * Math.cos(e));
      camera.lookAt(x, y, z);
      const l = a - 42 * Math.PI / 180; // key light always comes over the camera's left shoulder
      sun.position.set(x + dist * .62 * Math.sin(l), y + dist * .8, z + dist * .62 * Math.cos(l)); sun.target.position.set(x, y, z);
      const r = dist * .42; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .1, far: dist * 3 }); sun.shadow.camera.updateProjectionMatrix();
    },
    // Tiny imperfections of a hand-moved prop; changes once per step.
    jitter(g, t, seed = 0, amt = 1) { const s = Math.floor(t * STEP) + seed * 97; g.rotation.y += (hash(s) - .5) * .018 * amt; g.position.x += (hash(s + 5) - .5) * .018 * amt; },
    flicker(t) { sun.intensity = 2.5 * (1 + (hash(Math.floor(t * STEP) * 3.3) - .5) * .035); },
  };
  return stage;
}

// Captions: strips of label-maker tape, pressed on a few words at a time.
export function tapeChunks(beats) {
  const out = [];
  for (const b of beats) {
    let cur = [];
    const flush = () => { if (cur.length) out.push({ from: cur[0].at, words: cur }); cur = []; };
    for (const w of b.words) {
      const len = cur.reduce((s, c) => s + c.w.length + 1, 0) + w.w.length;
      if (cur.length && (len > 19 || cur.length >= 4)) flush();
      cur.push(w); if (/[.?!,:;]$/.test(w.w)) flush();
    }
    flush();
  }
  out.forEach((c, i) => c.to = Math.min(out[i + 1]?.from ?? 1e9, c.words.at(-1).at + 1.4));
  return out;
}
export function drawTape(g, chunks, t, look, hot = []) {
  const i = chunks.findIndex(c => t >= c.from && t < c.to); if (i < 0) return;
  const c = chunks[i], text = c.words.map(w => w.w).join(' '), k = clamp((t - c.from) / .1);
  let size = 84; g.font = `700 ${size}px Barlow`; g.letterSpacing = '1px';
  while (g.measureText(text).width > 820) g.font = `700 ${--size}px Barlow`;
  const tw = g.measureText(text).width, w = tw + 76, h = size + 50;
  g.save(); g.translate(W / 2 - 24, 1400); g.rotate((hash(i + 3) - .5) * .035); g.scale(lerp(1.09, 1, k), lerp(1.09, 1, k));
  g.fillStyle = 'rgba(15,20,20,.25)'; g.fillRect(-w / 2 + 7, -h / 2 + 10, w, h);
  g.fillStyle = look.tape; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2);
  for (let y = 0; y < 6; y++) g.lineTo(w / 2 + (y % 2 ? 0 : 9), -h / 2 + h * (y + .5) / 6); // torn end
  g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); g.fill();
  g.textBaseline = 'middle'; g.textAlign = 'left';
  let x = -tw / 2; const bare = s => s.toLowerCase().replace(/[^a-z0-9.%]/g, '').replace(/\.$/, '');
  for (const wd of c.words) { g.fillStyle = hot.includes(bare(wd.w)) ? look.accent : look.tapeText; g.fillText(wd.w, x, 4); x += g.measureText(wd.w + ' ').width; }
  g.restore();
}

// Paper grain, reshuffled on every step like real frames of film.
let tile; export function drawGrain(g, t) {
  if (!tile) { tile = document.createElement('canvas'); tile.width = tile.height = 512; const c = tile.getContext('2d'), d = c.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = hash(i * .37) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }
  const s = Math.floor(t * STEP); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .075; g.translate(-hash(s) * 512, -hash(s + 9) * 512); g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W + 512, H + 512); g.restore();
  g.save(); const v = g.createRadialGradient(W / 2, H * .42, H * .25, W / 2, H * .42, H * .75); v.addColorStop(0, 'rgba(20,20,10,0)'); v.addColorStop(1, 'rgba(20,20,10,.16)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore();
}
