// Proper 3D models: every Forma part keeps its own material, with real shadows, contact shading and reflections.
// const st = studio(stage); st.model('car') gathers every part named car_*; print(g, t, { mode: 'studio' }) prints it without losing the detail.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
export function studio(stage) {
  const { scene, renderer, camera, nodes } = stage, W = 1080, H = 1920;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .03).texture;
  const mats = new Map(), tune = m => { if (mats.has(m.uuid)) return mats.get(m.uuid); const c = m.clone(); c.envMap = env; c.envMapIntensity = .55; mats.set(m.uuid, c); return c; };
  const key = new THREE.DirectionalLight('#fff4e0', 0), rim = new THREE.DirectionalLight('#d4ff1f', 0), fill = new THREE.HemisphereLight('#dfe6ea', '#2a2620', 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 4; scene.add(key, key.target, rim, rim.target, fill);
  const old = scene.children.filter(o => (o.isHemisphereLight || o.isDirectionalLight) && ![key, rim, fill].includes(o));
  const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: .5, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12 }); ao.blendIntensity = 1; ao.enabled = false;
  // The contact shading must ignore line art, which is not solid.
  const hide = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { hide(); scene.traverse(o => { if (o.isLineSegments2 || o.userData.noAO || o.material?.transparent) o.visible = false; }); };
  stage.composer.insertPass(ao, 1); const bloom = stage.composer.passes.find(p => p.threshold !== undefined && p.strength !== undefined), glow = [bloom.strength, bloom.threshold];
  const cast = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); return o; };
  const pick = p => { const l = nodes.filter(n => n.name === p || n.name.startsWith(p + '_')); if (!l.length) throw new Error(`no Forma part "${p}"`); return l; };
  const api = { key, rim, fill, ao, env, bloom,
    // Light the set. Every shot that uses studio models calls this once. size = half the width that gets crisp shadows.
    light({ x = 0, y = 0, z = 0, az = 40, el = 50, power = 2.1, rimPower = .8, rimColor = '#d4ff1f', rimAz = az + 170, amb = .5, size = 7, ao: useAO = true } = {}) {
      old.forEach(l => l.intensity = 0); const at = (l, a, e, d) => { a *= Math.PI / 180; e *= Math.PI / 180; l.position.set(x + d * Math.sin(a) * Math.cos(e), y + d * Math.sin(e), z + d * Math.cos(a) * Math.cos(e)); l.target.position.set(x, y, z); l.target.updateMatrixWorld(); };
      at(key, az, el, 30); at(rim, rimAz, 25, 30); key.intensity = power; rim.intensity = rimPower; rim.color.set(rimColor); fill.intensity = amb;
      Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 70 }); key.shadow.camera.updateProjectionMatrix(); ao.enabled = useAO; bloom.strength = .22; bloom.threshold = 1.15; },
    off() { key.intensity = rim.intensity = fill.intensity = 0; ao.enabled = false; [bloom.strength, bloom.threshold] = glow; },
    // All parts named prefix_* as one group; .part.door is the node car_door. skip: parts you want to place yourself.
    model(prefix, { skip = [] } = {}) { const g = new THREE.Group(); g.part = {}; for (const n of pick(prefix)) { const s = n.name.slice(prefix.length + 1) || prefix; if (skip.includes(s)) continue; const c = n.clone(); c.traverse(m => { if (m.isMesh) m.material = tune(m.material); }); g.part[s] = c; g.add(c); } scene.add(cast(g)); return g; },
    // Many copies of a whole multi-part model. put(i, {x,y,z,rx,ry,rz,s})
    many(prefix, count) { const g = new THREE.Group(), list = []; for (const n of pick(prefix)) { n.updateMatrixWorld(true); n.traverse(m => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, tune(m.material), count); im.base = m.matrixWorld.clone(); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; list.push(im); g.add(im); }); }
      const d = new THREE.Object3D(), mm = new THREE.Matrix4(); g.put = (i, p) => { d.position.set(p.x || 0, p.y || 0, p.z || 0); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.setScalar(p.s ?? 1); d.updateMatrix(); for (const im of list) { im.setMatrixAt(i, mm.multiplyMatrices(d.matrix, im.base)); im.instanceMatrix.needsUpdate = true; } }; for (let i = 0; i < count; i++) g.put(i, { s: .0001 }); scene.add(g); return g; },
    // The jointed person. pose({ x, y, z, ry, lean, hips, chest, head:[turn,nod], arms:[[swing, out, elbow],[..]], legs:[[swing, knee, foot, out],[..]] }) in degrees; left side first (+Y in Forma). Feet on 0 when standing straight.
    figure() { const g = new THREE.Group(), all = api.model('you'), P = all.part, D = Math.PI / 180, J = (parent, x, y, z, ...parts) => { const j = new THREE.Group(); j.position.set(x, y, z); parts.forEach(n => j.add(P[n].clone())); parent.add(j); return j; };
      const hips = J(g, 0, .92, 0, 'hips'), waist = J(hips, 0, .1, 0, 'waist'), chest = J(waist, 0, .0, 0, 'chest', 'tagplate', 'bars'), neck = J(chest, 0, .44, 0, 'neck'), head = J(neck, 0, .04, 0, 'head', 'eyes'), arms = [], legs = [];
      for (const s of [-1, 1]) { const u = J(chest, 0, .35, .2 * s, 'uball', 'uarm'), f = J(u, 0, -.265, 0, 'fball', 'farm'), h = J(f, 0, -.245, 0, 'hball', 'hand'); if (s > 0) h.scale.z = -1; arms.push({ u, f, h }); const t = J(hips, 0, -.06, .085 * s, 'tball', 'thigh'), k = J(t, 0, -.4, 0, 'sball', 'shin'), a = J(k, 0, -.375, 0, 'aball', 'foot'); legs.push({ t, k, a }); }
      scene.remove(all); scene.add(cast(g)); Object.assign(g, { head, chest, hips, arms, legs });
      g.pose = ({ x = 0, y = 0, z = 0, ry = 0, lean = 0, drop = 0, bend = 0, twist = 0, side = 0, head: H = [0, 0], arms: A = [[0, 6, 12], [0, 6, 12]], legs: L = [[0, 0, 0], [0, 0, 0]] } = {}) => { g.position.set(x, y, z); g.rotation.set(side * D, ry * D, -lean * D, 'YXZ'); hips.position.y = .92 - drop; waist.rotation.set(0, twist * D, -bend * D); neck.rotation.set(0, H[0] * D, 0); head.rotation.set(0, 0, -H[1] * D);
        [-1, 1].forEach((s, i) => { const [sw, out, el, tw = 0] = A[i], [ls, kn, ft = 0, lo = 2] = L[i]; arms[i].u.rotation.set(-s * out * D, 0, sw * D, 'ZXY'); arms[i].f.rotation.set(0, tw * D, el * D, 'YXZ'); legs[i].t.rotation.set(-s * lo * D, 0, ls * D, 'ZXY'); legs[i].k.rotation.z = -kn * D; legs[i].a.rotation.z = ft * D; }); return g; };
      // One step cycle per unit of phase; power 1 is a walk, 2 a run.
      g.stride = (ph, power = 1, o = {}) => { const a = ph * Math.PI * 2, leg = q => { const s = Math.sin(q), c = Math.cos(q); return [28 * power * .8 * s, Math.max(4, (18 + 34 * power) * Math.max(0, c) + 6), 6 * s]; }, sw = 26 * power * .85; return g.pose({ lean: 5 * power, drop: .03 * power + .03 * power * Math.cos(a * 2), twist: 9 * Math.sin(a), arms: [[-sw * Math.sin(a), 8, 20 + 34 * (power - .6)], [sw * Math.sin(a), 8, 20 + 34 * (power - .6)]], legs: [leg(a), leg(a + Math.PI)], ...o }); };
      return g; },
    // A car with wheels that turn; drive(x) keeps them honest.
    car() { const g = api.model('car'); g.wheels = [[1.36, -.8], [1.36, .8], [-1.34, -.8], [-1.34, .8]].map(([x, z]) => { const h = new THREE.Group(), w = api.model('whl'); h.position.set(x, .36, z); if (z < 0) h.rotation.y = Math.PI; h.add(w); h.w = w; g.add(h); return h; }); g.roll = d => g.wheels.forEach(h => { h.w.rotation.z = (h.position.z < 0 ? 1 : -1) * d / .36; }); return g; },
    // A floor or wall that catches shadows.
    plane(color = '#8d897e', { w = 200, h = 200, rough = .95 } = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color, roughness: rough, envMap: env, envMapIntensity: .25 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m; },
    // Catches shadows on a flat colour, so the set is one clean sheet of paint.
    sheet(dark = .42) { const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: dark })); m.rotation.x = -Math.PI / 2; m.receiveShadow = m.isShadowPlane = true; scene.add(m); return m; },
    // A flat picture inside the 3D world (phone screen, payslip). draw(g2d, w, h)
    card(w, h, pw, ph, { glow = true } = {}) { const c = document.createElement('canvas'); c.width = pw; c.height = ph; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: tx, side: 2, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tx, side: 2, roughness: .9 })); m.castShadow = m.receiveShadow = !glow; m.draw = f => { const g = c.getContext('2d'); g.save(); f(g, pw, ph); g.restore(); tx.needsUpdate = true; }; scene.add(m); return m; },
  };
  return api;
}
