// Signal: a night city watched through a security system. Dark Forma solids with lit edges,
// tracking overlays, real source pages, glitches on the cut.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, prog, ease } from './stage.js';
export { THREE, clamp, lerp, prog, ease };
export const W = 1080, H = 1920;
export const LOOKS = { everyone: { key: '#ffb020' }, intermediate: { key: '#3fe0ff' }, advanced: { key: '#b8ff5a' }, sour: { key: '#d4ff1f' } };
export const ALARM = '#ff2d3f', PALE = '#dfe9ee';
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const geoOf = o => { const list = []; o.updateWorldMatrix(true, true); o.traverse(m => { if (m.isMesh) { let g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); list.push(g); } }); return list.length > 1 ? mergeGeometries(list) : list[0]; };

export async function createStage(level, glbUrl) {
  const look = LOOKS[level], key = new THREE.Color(look.key);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H, false);
  const scene = new THREE.Scene(), bg = new THREE.Color('#05080b'); scene.background = bg; scene.fog = new THREE.Fog(bg, 18, 75);
  const camera = new THREE.PerspectiveCamera(34, W / H, .1, 500);
  scene.add(new THREE.HemisphereLight('#9fc3d6', '#0a0f14', .9)); const sun = new THREE.DirectionalLight('#cfe6f2', 1.5); scene.add(sun, sun.target);
  const gltf = await new GLTFLoader().loadAsync(glbUrl), geo = {}, edgeGeo = {};
  const nodes = [...gltf.scene.children]; for (const o of nodes) geo[o.name] = geoOf(o);
  const need = n => { if (!geo[n]) throw new Error(`no Forma part "${n}"`); return geo[n]; };
  const edges = n => edgeGeo[n] ??= new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(need(n), 28));
  const line = (color, width, opacity = 1) => { const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity, fog: true }); m.resolution.set(W, H); return m; };

  const clock = { value: 0 };
  const stage = {
    THREE, scene, camera, renderer, look, geo, nodes, fx: { glitch: 0, flash: 0, dim: 0 }, ui: [],
    // A dark solid with lit edges. opts: fill, edge, width, glow (solid light)
    prop(name, { fill = '#10181e', edge = PALE, width = 2, glow = false, edgeOpacity = .9 } = {}) {
      const g = new THREE.Group(), mesh = new THREE.Mesh(need(name), glow ? new THREE.MeshBasicMaterial({ color: fill, fog: false }) : new THREE.MeshStandardMaterial({ color: fill, roughness: .55, metalness: .2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      g.add(mesh); g.mesh = mesh;
      if (!glow) { g.edge = new LineSegments2(edges(name), line(edge, width, edgeOpacity)); g.add(g.edge); }
      g.paint = (f, e) => { if (f) mesh.material.color.set(f); if (e && g.edge) g.edge.material.color.set(e); return g; };
      scene.add(g); return g;
    },
    crowd(name, count, { glow = false } = {}) {
      const im = new THREE.InstancedMesh(need(name), glow ? new THREE.MeshBasicMaterial({ fog: false }) : new THREE.MeshStandardMaterial({ roughness: .5 }), count); im.frustumCulled = false; scene.add(im);
      const d = new THREE.Object3D(), c = new THREE.Color();
      im.put = (i, p) => { d.position.set(p.x || 0, p.y || 0, p.z || 0); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.set(p.sx ?? p.s ?? 1, p.sy ?? p.s ?? 1, p.sx ?? p.s ?? 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(p.color || '#fff').multiplyScalar(p.power ?? 1)); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; };
      return im;
    },
    drone(logo) {
      const g = new THREE.Group(); scene.add(g);
      const hull = this.prop('drone_hull', { fill: '#3a4c58', edge: '#ffffff', width: 3 }), rings = this.prop('drone_rings', { fill: '#4a5f6c', edge: '#b4c8d2', width: 1.8 }), socket = this.prop('drone_socket', { fill: '#04070a', edge: '#8fa4b0' }), eye = this.prop('drone_eye', { glow: true, fill: look.key });
      const blades = [[.98, .98], [-.98, .98], [.98, -.98], [-.98, -.98]].map(([x, z]) => { const b = this.prop('drone_blade', { fill: '#8fa4b0', width: 1, edgeOpacity: .4 }); b.position.set(x, .1, z); g.add(b); return b; });
      g.add(hull, rings, socket, eye);
      const lamp = new THREE.PointLight(look.key, 14, 9); lamp.position.set(1.5, -.1, 0); g.add(lamp); const rim = new THREE.PointLight('#e6f4ff', 12, 9); rim.position.set(-1.2, 3, 0); g.add(rim);
      if (logo) { const l = this.prop(logo, { glow: true, fill: '#c9d6dd' }); l.scale.set(1.15, 1.15, 1); l.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); l.position.set(-.12, .27, 0); g.add(l); }
      g.rotation.order = 'YXZ';
      g.pose = (t, { x = 0, y = 2, z = 0, ry = 0, pitch = 0, bank = 0, eye: c = look.key, hover = 1 }) => {
        g.position.set(x, y + Math.sin(t * 2.6) * .09 * hover, z + Math.sin(t * 1.9) * .05 * hover); g.rotation.set(bank, ry, -pitch + Math.sin(t * 2.1) * .03 * hover);
        blades.forEach((b, i) => b.rotation.y = t * 41 * (i % 3 ? 1 : -1)); eye.mesh.material.color.set(c).multiplyScalar(1.6); lamp.color.set(c);
      };
      return g;
    },
    // City around a clear avenue along X. keep(x, z) → false leaves a lot empty.
    city({ size = 15, gap = 3.6, keep = () => true, seed = 1, tall = 1 } = {}) {
      const g = new THREE.Group(), solids = [], lines = [], types = ['tower_a', 'tower_b', 'tower_c', 'tower_d', 'tower_e'], m = new THREE.Matrix4(), q = new THREE.Quaternion(), tops = [];
      const eg = {}; types.forEach(n => eg[n] = new THREE.EdgesGeometry(need(n), 28));
      for (let i = -size; i <= size; i++) for (let j = -size; j <= size; j++) {
        const x = i * gap, z = j * gap, h = hash(i * 31 + j * 17 + seed); if (!keep(x, z) || h < .06) continue;
        const n = types[Math.floor(hash(i * 7 + j * 53 + seed) * 5)], sy = (.45 + hash(i * 3 + j * 71 + seed) * 1.15) * tall; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.floor(h * 8) * Math.PI / 2);
        m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, sy, 1)); solids.push(geo[n].clone().applyMatrix4(m)); lines.push(eg[n].clone().applyMatrix4(m)); tops.push(new THREE.Vector3(x, sy * 7, z));
      }
      const mat = new THREE.MeshStandardMaterial({ color: '#0c1318', roughness: .8, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      mat.onBeforeCompile = s => { // lit windows
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xyz; vN2 = normal;');
        s.uniforms.uT = clock; s.uniforms.uKey = { value: key };
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN2; uniform float uT; uniform vec3 uKey; float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (abs(vN2.y) < .5) { float u = abs(vN2.x) > .5 ? vW.z : vW.x; vec3 c = vec3(floor(u / .3), floor(vW.y / .42), floor(dot(vW, vN2) * 2.)); vec2 f = vec2(fract(u / .3), fract(vW.y / .42));
            float r = hh(c), on = step(.83, r) * step(.2, f.x) * step(f.x, .8) * step(.3, f.y) * step(f.y, .75); if (r > .985) on *= step(.5, fract(uT * 1.5 + r * 99.));
            totalEmissiveRadiance += on * mix(vec3(.75,.85,.9), uKey, step(.955, r)) * .75; }`); };
      g.add(new THREE.Mesh(mergeGeometries(solids), mat)); g.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(mergeGeometries(lines)), line('#5d7683', 1.2, .55)));
      // Rooftop network
      const net = []; for (let i = 0; i < tops.length; i += 5) { const a = tops[i], b = tops[(i + 7 + Math.floor(hash(i) * 22)) % tops.length]; if (a.distanceTo(b) < 22) net.push(a.x, a.y + 1.2, a.z, b.x, b.y + 1.2, b.z); }
      const nl = new LineSegments2(new LineSegmentsGeometry().setPositions(net), line(look.key, 1.3, .38)); g.add(nl); scene.add(g); return g;
    },
    // Streets with data running along them.
    ground({ cell = 3.6, half = 400 } = {}) {
      const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: clock, key: { value: key }, cell: { value: cell }, far: { value: 70 }, eye: { value: camera.position } }, vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader: `varying vec3 p; uniform float t, cell, far; uniform vec3 key, eye; float h(float n){return fract(sin(n*91.7)*4375.5);} 
        float road(float across, float along){ float id=floor(across/cell), d=abs(fract(across/cell)-.5)*cell, w=fwidth(across); float l=1.-smoothstep(.02,.02+w*1.5,d); float s=fract(along*.045*(h(id)>.5?1.:-1.)+t*(.25+h(id+3.)*.35)+h(id)*7.); return l*(.13+1.5*pow(s,18.)); }
        void main(){ float a=road(p.x,p.z)+road(p.z,p.x); float f=1.-smoothstep(far*.25,far,distance(p,eye)); gl_FragColor=vec4(mix(vec3(.5,.62,.7),key,.75)*a*f,1.); }`, blending: THREE.AdditiveBlending, depthWrite: false });
      m.uniforms.eye.value = camera.position; const f = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), m); f.rotation.x = -Math.PI / 2; f.position.y = .01; f.far = v => m.uniforms.far.value = v; scene.add(f); return f;
    },
    // A glowing route drawn through points; call .draw(0..1)
    route(points, { color = look.key, width = 6 } = {}) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .15), n = 160, pos = []; for (let i = 0; i < n; i++) { const a = curve.getPointAt(i / n), b = curve.getPointAt((i + 1) / n); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); }
      const l = new LineSegments2(new LineSegmentsGeometry().setPositions(pos), line(color, width)); l.frustumCulled = false; l.draw = k => { l.geometry.instanceCount = Math.round(clamp(k) * n); }; l.at = k => curve.getPointAt(clamp(k)); l.dir = k => curve.getTangentAt(clamp(k)); scene.add(l); return l;
    },
    shot({ x = 0, y = 2, z = 0, dist = 14, az = 30, el = 15, fov = 34, roll = 0, shake = 0, t = 0, fog = [18, 75] }) {
      const a = az * Math.PI / 180, e = el * Math.PI / 180; const sx = (hash(Math.floor(t * 30)) - .5) * shake, sy = (hash(Math.floor(t * 30) + 9) - .5) * shake;
      camera.position.set(x + dist * Math.sin(a) * Math.cos(e) + sx, y + dist * Math.sin(e) + sy, z + dist * Math.cos(a) * Math.cos(e)); camera.up.set(0, 1, 0); camera.lookAt(x + sx, y + sy, z); camera.rotateZ(roll * Math.PI / 180);
      camera.fov = fov; camera.near = Math.min(.1, dist * .12); camera.setViewOffset(W, H, 0, 110, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.fog.near = fog[0]; scene.fog.far = fog[1];
      const l = a - .8; sun.position.set(x + 20 * Math.sin(l), y + 18, z + 20 * Math.cos(l)); sun.target.position.set(x, y, z);
    },
    project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; },
frameOf(o, pad = 18) { // tight box from the real vertices, not the loose 3D bounds
      o.updateWorldMatrix(true, true); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const v = new THREE.Vector3();
      o.traverse(m => { const q = !m.isLineSegments2 && (m.isMesh || m.isLine) && m.geometry.attributes.position; if (!q) return; for (let i = 0; i < q.count; i += q.count > 900 ? 5 : 1) { v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).project(camera); if (v.z > 1) continue; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
      return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 }; },
  };
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType })); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H),   .5, .5, .8)); composer.addPass(new OutputPass());
  const last = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, g: { value: 0 }, flash: { value: 0 }, dim: { value: 0 }, alarm: { value: new THREE.Color(ALARM) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float t,g,flash,dim; uniform vec3 alarm; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){ vec2 u=v; float s=floor(t*24.); float band=floor(u.y*(14.+h(vec2(s,2.))*40.)); float j=step(1.-g*.75,h(vec2(band,s))); u.x+=j*(h(vec2(band,s+5.))-.5)*.28*g; vec2 bl=floor(u*vec2(9.,16.)); if(h(bl+s)<g*.14) u+=vec2(h(bl+s+1.)-.5,h(bl+s+2.)-.5)*.2;
      vec2 d=(u-.5); float ca=.0016+.014*g; vec3 c=vec3(texture2D(tDiffuse,u+d*ca*2.+vec2(.006*g,0.)).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*ca*2.-vec2(.006*g,0.)).b);
      c*=.93+.07*sin(v.y*1920.*1.5708); c+=(h(v*vec2(1080.,1920.)+t)-.5)*.045; c*=1.-.55*smoothstep(.35,.85,length(d*vec2(.85,1.)));
      c=mix(c,alarm*(.35+dot(c,vec3(.4))),flash*.55); c*=1.-dim; gl_FragColor=vec4(c,1.); }` });
  composer.addPass(last); stage.composer = composer;
  stage.render = t => { clock.value = t; const u = last.uniforms; u.t.value = t; u.g.value = clamp(stage.fx.glitch); u.flash.value = clamp(stage.fx.flash); u.dim.value = clamp(stage.fx.dim); composer.render(); };
  return stage;
}

// ---------- overlay drawn on top of the picture ----------
export function overlay(g, look) {
  const mono = (s, w = 400) => { g.font = `${w} ${s}px B612`; g.letterSpacing = '0px'; }, K = look.key;
  const typed = (s, k) => s.slice(0, Math.round(s.length * clamp(k)));
  const o = {
    // Corner brackets locked on something, with a name card. k animates it in.
    track(f, { label, sub, color = K, k = 1, side = 'top' }) {
      if (k <= 0) return; const e = lerp(1.6, 1, ease.out(clamp(k * 1.6))), cx = f.x + f.w / 2, cy = f.y + f.h / 2, w = f.w * e, h = f.h * e, x = cx - w / 2, y = cy - h / 2, c = Math.min(46, w * .22);
      g.save(); g.globalAlpha = clamp(k * 3); g.strokeStyle = color; g.lineWidth = 5; g.beginPath();
      for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.moveTo(px + sx * c, py); g.lineTo(px, py); g.lineTo(px, py + sy * c); } g.stroke();
      if (label) { mono(38, 700); const t = typed(label, k * 2 - .5), tw = Math.max(g.measureText(label).width, sub ? (mono(27), g.measureText(sub).width) : 0) + 40, th = sub ? 106 : 66; let bx = clamp(x, 50, 985 - tw), by = side === 'top' ? y - th - 18 : y + h + 18;
        by = Math.max(190, by); g.fillStyle = color; g.fillRect(bx, by, tw, 66); g.fillStyle = '#05080b'; mono(38, 700); g.textBaseline = 'middle'; g.fillText(t, bx + 20, by + 35); if (sub) { g.fillStyle = 'rgba(5,8,11,.88)'; g.fillRect(bx, by + 66, tw, 46); g.fillStyle = color; mono(27); g.fillText(typed(sub, k * 2 - .8), bx + 20, by + 90); } }
      g.restore();
    },
    // Free-standing status line. A solid block of colour with dark type.
    tag(text, x, y, { color = K, k = 1, size = 40, solid = true, align = 'left' } = {}) { if (k <= 0) return; g.save(); mono(size, 700); const tw = g.measureText(text).width + size; if (align === 'center') x -= tw / 2; if (align === 'right') x -= tw; const w = tw * ease.out(clamp(k * 2)); g.beginPath(); g.rect(x, y, w, size * 1.7); g.clip(); g.fillStyle = solid ? color : 'rgba(5,8,11,.85)'; g.fillRect(x, y, w, size * 1.7); g.fillStyle = solid ? '#05080b' : color; g.textBaseline = 'middle'; g.fillText(text, x + size / 2, y + size * .9); g.restore(); },
    icon(img, x, y, s, k = 1) { if (k <= 0 || !img) return; g.save(); g.globalAlpha = clamp(k * 2); g.drawImage(img, x, y, s, s); g.restore(); },
    // The real source page, zoomed to the sentence, with the sentence lit up.
    receipt(r, t, { from, mark, to, host, icon, zoom = .97 }) {
      const k = prog(t, from, from + .25, 'out'), q = clamp((t - from) / (to - from)), my = r.lines.reduce((s, l) => s + l.y + l.h / 2, 0) / r.lines.length, z = lerp(zoom * .96, zoom, q);
      g.save(); g.fillStyle = '#030506'; g.globalAlpha = k; g.fillRect(0, 0, W, H); g.translate(lerp(40, 0, k), 0);
      const ox = (1 - z) * W / 2, oy = 800 - my * z + lerp(70, -20, q); const put = src => g.drawImage(src, ox, oy, W * z, H * z); g.globalAlpha = k * lerp(1, .38, prog(t, mark, mark + .25)); put(r.img);
      r.neg ??= (() => { const c = document.createElement('canvas'); c.width = r.img.width; c.height = r.img.height; const q = c.getContext('2d'); q.filter = 'invert(1)'; q.drawImage(r.img, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'multiply'; q.fillStyle = K; q.fillRect(0, 0, c.width, c.height); return c; })();
      g.globalAlpha = 1; const total = r.lines.reduce((s, l) => s + l.w, 0); let left = prog(t, mark, mark + .45, 'out') * total;
      for (const l of r.lines) { const w = Math.min(left, l.w); left -= w; if (w > 0) g.drawImage(r.neg, l.x - 8, l.y - 8, w + 16, l.h + 16, ox + (l.x - 8) * z, oy + (l.y - 8) * z, (w + 16) * z, (l.h + 16) * z); }
      g.restore(); g.save(); g.globalAlpha = k; g.fillStyle = '#030506'; g.fillRect(0, 0, W, 300); const gr = g.createLinearGradient(0, 300, 0, 400); gr.addColorStop(0, '#030506'); gr.addColorStop(1, 'rgba(3,5,6,0)'); g.fillStyle = gr; g.fillRect(0, 300, W, 100); const g2 = g.createLinearGradient(0, 1180, 0, 1330); g2.addColorStop(0, 'rgba(3,5,6,0)'); g2.addColorStop(1, '#030506'); g.fillStyle = g2; g.fillRect(0, 1180, W, 150); g.fillStyle = '#030506'; g.fillRect(0, 1330, W, H);
      g.fillStyle = '#10181e'; g.beginPath(); g.roundRect(50, 196, 930, 84, 42); g.fill(); if (icon) g.drawImage(icon, 78, 214, 48, 48); g.fillStyle = PALE; mono(32); g.textBaseline = 'middle'; g.fillText(host, 148, 240); g.restore();
    },
    // Camera frame furniture: just enough to feel watched. No invented data.
    feed(t) { g.save(); g.strokeStyle = 'rgba(223,233,238,.35)'; g.lineWidth = 3; g.beginPath(); for (const [x, y, sx, sy] of [[34, 120, 1, 1], [W - 34, 120, -1, 1], [34, H - 120, 1, -1], [W - 34, H - 120, -1, -1]]) { g.moveTo(x + sx * 60, y); g.lineTo(x, y); g.lineTo(x, y + sy * 60); } g.stroke(); g.restore(); },
  };
  return o;
}
// Captions: heavy white type; the key word gets a block of colour; a short tear as each one lands.
export function caption(g, chunks, t, look, hot, alarm) {
  const i = chunks.findIndex(c => t >= c.from && t < c.to); if (i < 0) return; const c = chunks[i], up = s => s.toUpperCase(), bare = s => s.toLowerCase().replace(/[^a-z0-9.%']/g, '').replace(/\.$/, '');
  const text = c.words.map(w => up(w.w)).join(' '); let size = 104; const font = () => { g.font = `700 ${size}px Barlow`; g.letterSpacing = '0px'; }; font(); while (g.measureText(text).width > 850) { size -= 2; font(); }
  const tw = g.measureText(text).width, age = t - c.from, draw = (dx, tint) => { let x = W / 2 - 20 - tw / 2 + dx; for (const w of c.words) { const s = up(w.w), ww = g.measureText(s).width, h = hot.includes(bare(w.w)), red = alarm.includes(bare(w.w)); if ((h || red) && !tint) { g.fillStyle = red ? ALARM : look.key; g.fillRect(x - 14, 1400 - size * .58, ww + 28, size * 1.12); g.shadowBlur = 0; g.fillStyle = red ? '#fff' : '#05080b'; } else { g.shadowBlur = 26; g.fillStyle = tint || '#fff'; } g.fillText(s, x, 1404); x += ww + g.measureText(' ').width; } };
  g.save(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 26;
  if (age < .1) { g.globalAlpha = .8; draw(-14, look.key); draw(14, ALARM); g.globalAlpha = 1; } draw(age < .05 ? 10 : 0); g.restore();
}
