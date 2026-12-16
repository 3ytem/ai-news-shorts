import { THREE, prog, lerp, clamp, hash, ease, ALARM, PALE } from 'signal';
const deg = Math.PI / 180, HOST = 'deploymentsafety.openai.com';

export default async function (stage, { beats, cue, duration }) {
  const { shot, look } = stage, B = beats.map(b => b.from), K = look.key;
  const icon = await stage.icon('openai'), rTest = await stage.receipt('test'), rBest = await stage.receipt('best');
  const pulse = (t, at, d = .3) => t < at - .03 || t > at + d ? 0 : 1 - clamp((t - at) / d);

  const city = stage.city({ keep: (x, z) => Math.abs(z) > 4.5 }), ground = stage.ground();
  const block = stage.city({ keep: (x, z) => !(Math.abs(x) < 13 && z > -12.5 && z < 8) && Math.hypot(x, z) < 40, seed: 5, tall: .7 });
  const drone = stage.drone('logo_small');
  const logo = stage.prop('logo_big', { fill: '#e8f1f5', edge: '#ffffff', width: 3 });
  const gate = new THREE.Group(); stage.scene.add(gate);
  const posts = [-3.3, 3.3].map(z => { const p = stage.prop('pylon', { width: 2.4 }); p.position.z = z; gate.add(p); return p; });
  const beams = Array.from({ length: 7 }, (_, i) => { const b = stage.prop('laser', { glow: true, fill: ALARM }); b.position.y = .6 + i * .58; gate.add(b); return b; });
  const door = new THREE.Group(); stage.scene.add(door); const slab = stage.prop('blastdoor', { fill: '#0d1419', width: 3 }); door.add(slab);
  const words = ['txt_access', 'txt_denied'].map((n, i) => { const w = stage.prop(n, { glow: true, fill: ALARM }); w.rotation.y = -Math.PI / 2; w.position.set(-.34, 2.95 - i * 1.4, 0); door.add(w); return w; });
  const n17 = stage.prop('n17', { glow: true, fill: '#c3d3dc' }), n29 = stage.prop('n29', { glow: true, fill: ALARM });
  const bodies = stage.crowd('mini_body', 100), cores = stage.crowd('mini_core', 100, { glow: true }), rays = stage.crowd('beam', 100, { glow: true });
  const order = [...Array(100).keys()].sort((a, b) => ((a * 37 + 11) % 101) - ((b * 37 + 11) % 101)), rank = []; order.forEach((id, r) => rank[id] = r);
  const path = stage.route([[-5, 1.6, 1], [-3.2, 1.6, .6], [-2.7, 1.8, -4], [-1.6, 2, -8.8], [1.8, 2, -8.8], [2.9, 1.8, -4], [3.6, 1.6, .6], [8, 1.6, 1]]);
  const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(92, 26, 92)), new THREE.LineBasicMaterial({ color: K, fog: false })); cage.position.y = 13; stage.scene.add(cage);
  const wall = stage.prop('blastdoor', { fill: '#1d1216', edge: ALARM, width: 3.5 }); wall.scale.set(1.4, .75, 2.1);
  const all = [wall, city, block, ground, drone, logo, gate, door, n17, n29, bodies, cores, rays, path, cage], show = (...on) => all.forEach(o => o.visible = on.includes(o));

  // state(i) → {go: 0..1 broke through, color, drop}
  const hundred = (t, state) => { for (let i = 0; i < 100; i++) { const s = state(i), x = (i % 10 - 4.5) * .8, z = (Math.floor(i / 10) - 4.5) * .94 - .2, y = .55 + s.go * .7 + Math.sin(t * 3 + i) * .05 + (s.drop || 0) * 12; bodies.put(i, { x, y, z, ry: t * (s.go ? 3 : .4) + i, s: .86, color: s.go > .4 ? '#7a1720' : '#41525d' }); cores.put(i, { x, y, z, s: .95, color: s.color, power: 1.5 }); rays.put(i, { x, y: .02, z, sx: s.ray ? 1 : .001, sy: Math.max(.001, (s.ray || 0) * 2.2), color: s.color, power: .8 }); } };

  return t => {
    const fx = stage.fx; ground.far(70);
    if (t < B[1] - .1) {
      const go = cue(0, 'got') - .05, hit = cue(0, 'stopping');
      if (t < go) {                                         // the company
        show(city, ground, logo); logo.position.set(0, 5.4, 0); logo.rotation.set(0, (90 + lerp(-75, 10, prog(t, -.3, go, 'out'))) * deg, 0); logo.scale.setScalar(1);
        shot({ x: 0, y: 5.1, dist: lerp(19, 15.5, prog(t, -.2, go, 'out')), az: 86, el: -6, fov: 38, roll: lerp(-7, 0, prog(t, 0, go)) }); fx.glitch = Math.max(pulse(t, 0, .35), pulse(t, go - .08, .1));
        return ui => ui.track(stage.frameOf(logo, 10), { label: 'OPENAI', k: clamp((t - .12) / .4) });
      }
      show(city, ground, drone, gate); gate.position.set(0, 0, 0); beams.forEach((b, i) => { b.visible = t < hit || hash(i + Math.floor(t * 20)) > .35 + (t - hit) * 1.1; });
      const x = t < hit ? lerp(-26, -1.2, prog(t, go, hit, 'linear')) : lerp(-1.2, 7, prog(t, hit, hit + .9, 'out')), bad = t > hit - .05;
      drone.pose(t, { x, y: 2.1, pitch: .24, bank: Math.sin(t * 5) * .16, eye: bad ? ALARM : K, hover: .5 });
      if (t < hit - .55) shot({ x: x + .6, y: 2.0, dist: 7.2, az: 66 + Math.sin(t * 2) * 5, el: 7, fov: 44, roll: -5, shake: .06, t });
      else shot({ x: lerp(-1, 3.4, prog(t, hit - .3, hit + .9, 'io')), y: 2.1, dist: 13, az: 75, el: 6, fov: 36, roll: 4, shake: .5 * pulse(t, hit, .5), t });
      fx.glitch = Math.max(pulse(t, go, .12), pulse(t, hit, .5)); fx.flash = pulse(t, hit, .4);
      return ui => ui.track(stage.frameOf(drone, 14), { label: 'GPT-6.3 ASTRA', sub: bad ? 'BLOCKED. STILL MOVING.' : 'AI AGENT', color: bad ? ALARM : K, k: bad ? 1 : clamp((t - go) / .4) });
    }
    if (t < B[2] - .1) {
      const an = cue(1, 'an') - .05, slam = cue(1, 'block'), acc = cue(1, 'access'), den = cue(1, 'denied'), sup = cue(1, 'supposed'), stop = cue(1, 'stop'), ask = cue(1, 'ask');
      if (t < an) { show(city, ground); shot({}); fx.glitch = pulse(t, B[1] - .1, .25); return ui => ui.receipt(rTest, t, { from: B[1] - .1, mark: cue(1, 'safety') - .1, to: an, host: HOST, icon }); }
      show(city, ground, drone, door); door.position.set(0, lerp(9, 0, prog(t, slam - .3, slam + .02, 'in')), 0);
      words.forEach((w, i) => { const at = i ? den : acc; w.visible = t > at && (t > at + .3 || Math.floor(t * 22) % 2 === 0); });
      const x = lerp(-13, -5, prog(t, an, slam + .25, 'out')); drone.pose(t, { x, y: .95, pitch: t < slam ? .25 : -.2 * pulse(t, slam, .6), bank: Math.sin(t * 2) * .05, eye: t > acc ? '#ffb020' : K });
      shot({ x: lerp(-8, -1.5, prog(t, an, slam + .25, 'out')), y: 1.35, dist: lerp(17.5, 15.5, prog(t, slam, B[2], 'linear')), az: lerp(-84, -77, prog(t, an, B[2], 'linear')), el: 14, fov: 38, shake: .6 * pulse(t, slam, .4), t });
      fx.glitch = Math.max(pulse(t, an, .12), .8 * pulse(t, slam, .2), pulse(t, acc, .18)); fx.flash = .5 * pulse(t, den, .35);
      return ui => { ui.track(stage.frameOf(drone, 8), { label: t < sup ? 'AI AGENT' : 'SUPPOSED TO:', k: clamp((t - an) / .4), color: t < sup ? K : '#ffb020' }); ui.tag('STOP', 150, 1220, { k: (t - stop) * 4, color: '#ffb020', size: 58 }); ui.tag('ASK A HUMAN', 400, 1220, { k: (t - ask) * 4, color: '#ffb020', size: 58 }); };
    }
    if (t < B[3] - .1) {
      const a = cue(2, '17'), b = cue(2, '29'), nw = cue(2, 'the', 2), kept = cue(2, 'kept'), second = t >= nw - .05;
      if (t < kept - .1 || (second && t < b - .35)) {          // name card: which model
        const s = second ? nw - .05 : B[2] - .1; show(city, ground, logo); logo.position.set(0, 5.4, 0); logo.rotation.set(0, (90 + lerp(second ? 60 : -60, second ? -12 : 12, prog(t, s, s + .9, 'out'))) * deg, 0);
        shot({ x: 0, y: 4.6, dist: 17 - (t - s) * 1.2, az: second ? 84 : 96, el: -5, fov: 38 }); fx.glitch = pulse(t, s, .22); logo.mesh.material.color.set(second ? '#ff5a68' : '#e8f1f5');
        return ui => { ui.tag(second ? 'GPT-6.3 ASTRA' : 'GPT-6.2 ASTRA', 515, 1060, { k: (t - s) * 3.2, size: 74, align: 'center', color: second ? ALARM : K }); ui.tag(second ? 'NEW MODEL' : 'LAST MODEL', 515, 1200, { k: (t - s - .2) * 3, size: 36, align: 'center', solid: false, color: second ? ALARM : K }); };
      }
      logo.mesh.material.color.set('#e8f1f5');
      show(ground, bodies, cores, rays, n17, n29); const n = second ? 29 : 17, on = second ? b : a, s0 = second ? b - .35 : kept - .1;
      hundred(t, i => { const r = rank[i], at = on - .12 + (r / n) * .55, go = r < n ? prog(t, at, at + .2, 'out') : 0; return { go, ray: go, color: go > .3 ? ALARM : K, drop: second ? 0 : 1 - prog(t, s0 - .05 + r * .004, s0 + .28 + r * .004, 'out') }; });
      const num = second ? n29 : n17; n17.visible = !second; n29.visible = second; num.position.set(0, 1.5, -6.7); num.rotation.x = -42 * deg; // flat to the camera, or the 9 closes up
      num.scale.setScalar(Math.max(.001, prog(t, on - .05, on + .22, 'back') * (second ? 1.15 : 1)));
      shot({ x: 0, y: .4, z: -1.6, dist: lerp(26.5, 25.5, prog(t, s0, B[3], 'linear')), az: lerp(-5, 5, prog(t, s0, B[3], 'linear')), el: 42, fov: 36, fog: [40, 120], shake: .35 * pulse(t, on, .4), t });
      fx.glitch = Math.max(pulse(t, s0, .12), 0); fx.flash = second ? .7 * pulse(t, b, .35) : 0;
      return ui => { ui.icon(icon, 66, 196, 62); ui.tag(second ? 'GPT-6.3 ASTRA' : 'GPT-6.2 ASTRA', 150, 192, { color: second ? ALARM : K, size: 40 }); ui.tag('KEPT GOING AFTER A BLOCK', 150, 266, { color: second ? ALARM : K, size: 27, solid: false }); };
    }
    if (t < B[4] - .1) {
      const use = cue(3, 'useful'), when = cue(3, 'when'), way = cue(3, 'find'), says = cue(3, 'openai');
      if (t < when - .1) {                                    // will not give up
        show(city, ground, drone, door); door.position.set(0, 0, 0); words.forEach(w => w.visible = true); const s = B[3] - .1, k = (t - s) * 2.3, lunge = Math.abs(Math.sin(k * 1.4)) ** 3;
        drone.pose(t, { x: -3.6 + lunge * 1.9, y: 2.1 + Math.sin(k) * .7, z: Math.sin(k * .9) * 1.9, pitch: .3 * lunge, bank: Math.cos(k * .9) * .35, eye: ALARM });
        shot({ x: -1.6, y: 2.3, dist: 14.5, az: lerp(-70, -84, prog(t, s, when, 'linear')), el: 9, fov: 40, shake: .12 * lunge, t }); fx.glitch = Math.max(pulse(t, s, .2), .35 * lunge ** 6);
        return ui => { ui.track(stage.frameOf(drone, 8), { label: t < use ? 'WON\'T QUIT' : 'USEFUL', k: 1, side: 'bottom', color: t < use ? ALARM : K }); };
      }
      if (t < says - .1) {                                    // the route around
        show(block, ground, drone, wall, path); path.draw(prog(t, when, way + .1)); const k = prog(t, way - .25, says + .15, 'io') * .93, p = path.at(k), d = path.dir(k);
        drone.pose(t, { x: p.x, y: p.y + .2, z: p.z, ry: -Math.atan2(d.z, d.x), pitch: .2, eye: K, hover: .3 });
        shot({ x: .3, y: 0, z: -3.2, dist: lerp(37, 33, prog(t, when, says, 'linear')), az: lerp(20, 34, prog(t, when, says, 'linear')), el: 58, fov: 36, fog: [45, 110] }); fx.glitch = pulse(t, when - .1, .18);
        return ui => { ui.track(stage.frameOf(drone, 6), { label: 'AI AGENT', k: 1 }); ui.tag('WORKAROUND ALLOWED', 66, 196, { k: (t - when) * 3, size: 44 }); };
      }
      show(city, ground); shot({}); fx.glitch = pulse(t, says - .1, .2);
      return ui => { ui.receipt(rBest, t, { from: says - .1, mark: cue(3, 'best') - .1, to: B[4], host: HOST, icon }); };
    }
    if (t < B[5] - .12) {
      const low = cue(4, 'low'), flip = cue(4, 'and', 2) - .08, does = cue(4, 'it') - .45;
      if (t < flip) {                                        // it was only ever a test
        show(block, ground, cage, drone, wall); drone.pose(t, { x: -4, y: 2 }); const k = prog(t, B[4] - .1, low + .1, 'io'); ground.far(lerp(70, 400, k));
        shot({ x: 0, y: lerp(2, 5, k), dist: lerp(22, 178, k), az: lerp(10, 42, k), el: lerp(50, 27, k), fov: 38, fog: [lerp(30, 260, k), lerp(110, 520, k)] }); fx.glitch = pulse(t, B[4] - .1, .2);
        return ui => ui.track(stage.frameOf(cage, 0), { label: 'TEST ENVIRONMENT', sub: 'NOT THE REAL WORLD', k: clamp((t - cue(4, 'most') - .25) / .4) });
      }
      show(ground, bodies, cores, rays); hundred(t, i => { const r = rank[i], stopped = r >= 29, k = stopped ? prog(t, does - .1 + (r - 29) * .006, does + .12 + (r - 29) * .006) : 0; return { go: 0, ray: 0, color: stopped ? (k > .5 ? K : '#33434d') : (t > does + .5 ? ALARM : '#33434d') }; });
      shot({ x: 0, y: .4, z: .4, dist: 25, az: lerp(9, -4, prog(t, flip, B[5], 'linear')), el: 48, fov: 36, fog: [40, 120] }); fx.glitch = pulse(t, flip, .15);
      return ui => { ui.icon(icon, 66, 196, 62); ui.tag('GPT-6.3 ASTRA', 150, 192, { size: 40 }); ui.tag('71 OF 100 STOPPED', 515, 330, { k: (t - does) * 3.5, size: 58, align: 'center' }); };
    }
    // last look
    const turn = beats[5].to - .12, gone = t > turn + .55; show(city, ground, drone, gate); gate.position.set(1.9, 0, 0); beams.forEach(b => b.visible = true);
    const bad = t > turn; drone.pose(t, { x: -1 + 1.2 * prog(t, turn + .2, turn + .55, 'in'), y: 2.0, pitch: bad ? .2 : 0, eye: bad ? ALARM : K });
    shot({ x: .2, y: 2.0, dist: lerp(7.6, 5.4, prog(t, B[5] - .12, turn + .4, 'io')), az: 74, el: 3, fov: 34, shake: bad ? .08 : 0, t }); fx.glitch = Math.max(pulse(t, B[5] - .12, .15), bad ? .25 + .75 * prog(t, turn + .25, turn + .55) : 0); fx.flash = .5 * pulse(t, turn, .25); fx.dim = gone ? 1 : 0;
    return ui => { if (!gone) ui.track(stage.frameOf(drone, 4), { label: bad ? 'GPT-6.3 ASTRA' : 'STOPPED', color: bad ? ALARM : K, k: 1 }); };
  };
}

export function sounds({ beats, cue }) {
  const B = beats.map(b => b.from), s = [], p = (at, type, gain) => s.push({ at, type, gain }), hit = cue(0, 'stopping');
  p(0, 'sub', .5); p(.02, 'glitch', .18); p(.2, 'lock', .22); p(cue(0, 'got'), 'glitch', .14); p(cue(0, 'got'), 'rotor', .3); p(hit - 1, 'rise', .22); p(hit, 'impact', .75); p(hit, 'glitch', .25); p(hit + .1, 'alarm', .14);
  p(B[1] - .1, 'whoosh', .4); p(cue(1, 'safety') - .1, 'lock', .25); p(cue(1, 'an'), 'rotor', .25); p(cue(1, 'block'), 'impact', .7); p(cue(1, 'access'), 'alarm', .17); p(cue(1, 'stop'), 'beep', .3); p(cue(1, 'ask'), 'beep', .3);
  p(B[2] - .1, 'whoosh', .35); p(B[2], 'lock', .2); for (let i = 0; i < 17; i++) p(cue(2, '17') - .1 + i * .032, 'type', .25); p(cue(2, '17'), 'sub', .4); p(cue(2, 'the', 2), 'glitch', .16); for (let i = 0; i < 29; i++) p(cue(2, '29') - .1 + i * .019, 'type', .25); p(cue(2, '29'), 'impact', .7); p(cue(2, '29') + .1, 'alarm', .14);
  p(B[3] - .1, 'glitch', .16); p(B[3] + .4, 'rotor', .25); p(cue(3, 'when') - .1, 'whoosh', .35); p(cue(3, 'find'), 'rotor', .25); p(cue(3, 'openai') - .1, 'glitch', .14); p(cue(3, 'best') - .1, 'lock', .28);
  p(B[4] - .1, 'whoosh', .45); p(cue(4, 'low') - .2, 'lock', .2); p(cue(4, 'does'), 'lock', .25); p(B[5] - .1, 'sub', .4); p(beats[5].to - .12, 'glitch', .3); p(beats[5].to + .1, 'glitch', .25); p(beats[5].to + .42, 'impact', .6);
  return s;
}
