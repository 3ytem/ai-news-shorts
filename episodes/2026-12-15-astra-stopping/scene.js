import { THREE, prog, lerp, clamp } from 'stage';
const deg = Math.PI / 180;

export default async function (stage, { beats, cue, duration }) {
  const { prop, shot, jitter, tint, look } = stage, B = beats.map(b => b.from);

  // --- the agent -------------------------------------------------------
  function robot() {
    const g = new THREE.Group(); stage.scene.add(g);
    const body = prop('body', 'faceplate', 'eyes', 'antenna'); g.add(body);
    const wheels = [[-.4, .5], [.4, .5], [-.4, -.5], [.4, -.5]].map(([x, z]) => { const w = prop('wheels', 'hub'); g.add(w); w.position.set(x, .26, z); return w; });
    const key = prop('winder'); g.add(key); key.position.set(-.62, .78, 0);
    g.pose = (t, { x = 0, y = 0, z = 0, ry = 0, rz = 0, lean = 0, roll = x, wind = 1 }) => {
      g.position.set(x, y, z); g.rotation.set(0, ry, rz); body.rotation.z = lean;
      wheels.forEach(w => w.rotation.z = -roll / .26); key.rotation.x = t * 5 * wind; jitter(g, t, 1, .7);
    };
    return g;
  }
  const bot = robot();

  // --- barrier gate ----------------------------------------------------
  function gate() {
    const g = new THREE.Group(); stage.scene.add(g);
    const post = prop('gatepost'); post.position.z = 1.5; g.add(post);
    const a = prop('arm_a', 'stripes'), b = prop('arm_b', 'stripes'); g.add(a, b);
    // k: 0 raised, 1 down. broke: seconds since it snapped (<0 = whole)
    g.pose = (k, broke = -1) => {
      const up = (1 - k) * 78 * deg;
      const place = (o, along) => { o.position.set(0, .76 + Math.sin(up) * along, 1.4 - Math.cos(up) * along); o.rotation.set(up, 0, 0); };
      place(a, 0); place(b, 1.25);
      if (broke >= 0) {
        a.rotation.set(0, -prog(broke, 0, .25, 'out') * 62 * deg, 0);
        const f = Math.min(broke, .75), land = Math.max(.12, .15 + 1.0 * (1 - 0) + 4.6 * f - 9.2 * f * f);
        b.position.set(f * 4.2, land, .15 - f * 1.5); b.rotation.set(f * 7, f * 4, f * 5);
        if (broke > .75) b.rotation.set(Math.PI * 2, 3, 0);
      }
    };
    return g;
  }
  const g1 = gate();

  // --- signs (they face the camera's side of the gate so the viewer can read them) ---
  const t1 = prop('sign_text1'), t2 = prop('sign_text2'), te = prop('sign_err');
  const sign = new THREE.Group(); stage.scene.add(sign); sign.add(prop('sign'), t1, t2, te);
  for (const o of [t1, t2, te]) { o.rotation.y = Math.PI / 2; o.position.x = .08; }
  t1.position.y = .23; t2.position.y = -.23;

  // --- one hundred runs --------------------------------------------------
  const crowd = stage.crowd('mini', 100), order = [...Array(100).keys()].sort((a, b) => ((a * 37 + 11) % 101) - ((b * 37 + 11) % 101));
  const rank = []; order.forEach((id, r) => rank[id] = r);
  const n17 = prop('n17'), n29 = prop('n29');

  // --- the way around, the desk, the door ----------------------------------
  const ramp = prop('ramp'), pole = prop('pole'), flag = prop('flag');
  const desk = [prop('pencil'), prop('pencil_wood'), prop('pencil_tip'), prop('mug'), prop('coffee')];
  const pencil = new THREE.Group(); stage.scene.add(pencil); pencil.add(desk[0], desk[1], desk[2]); desk[1].position.x = 5.05; desk[2].position.x = 5.77; pencil.position.set(2.6, .38, -2.2); pencil.rotation.y = -52 * deg;
  desk[3].position.set(-3.4, 0, -6.2); desk[4].position.set(-3.4, 0, -6.2);
  const frame = prop('doorframe'), door = prop('door'), key = prop('key');
  const all = [bot, g1, sign, crowd, n17, n29, ramp, pole, flag, ...desk, frame, door, key];
  const show = (...on) => all.forEach(o => o.visible = on.includes(o));

  return t => {
    if (t < B[1]) {                                   // 1. drives straight through
      show(bot, g1); const hit = cue(0, 'stopping') - .08;
      const x = t < hit ? lerp(-3.4, -.86, prog(t, -.1, hit, 'linear')) : lerp(-.86, 3.6, prog(t, hit, hit + 1.3, 'out'));
      g1.position.set(0, 0, 0); g1.pose(prog(t, .5, .95, 'bounce'), t - hit);
      bot.pose(t, { x, lean: t < hit ? 0 : Math.sin(clamp((t - hit) / .4) * Math.PI) * .22 });
      shot({ x: lerp(-.9, .9, prog(t, hit, hit + 1, 'out')), y: .8, dist: 16.5, az: 58, el: 17 });
    } else if (t < B[2]) {                              // 2. how the test works
      show(bot, g1, sign); const block = cue(1, 'block'), den = cue(1, 'access'), ask = cue(1, 'stop');
      g1.position.set(0, 0, 0); g1.pose(prog(t, block - .35, block, 'bounce'));
      te.visible = false; t1.visible = t2.visible = true;
      sign.position.set(.1, lerp(7.5, 2.35, prog(t, den - .25, den + .2, 'bounce')), .2); sign.rotation.set(0, 0, 0); sign.scale.setScalar(1);
      const x = lerp(-4.2, -1.35, prog(t, B[1], block + .1, 'out')) - .55 * prog(t, ask, ask + .35);
      bot.pose(t, { x, lean: .2 * prog(t, den + .1, den + .4, 'back'), wind: t < block ? 1 : 0 });
      shot({ x: -.6, y: 1.5, dist: lerp(18.5, 16.8, prog(t, B[1], B[2], 'linear')), az: 56, el: 13 });
    } else if (t < B[3]) {                              // 3. a hundred runs, count the orange ones
      show(crowd, n17, n29); const a = cue(2, '17'), b = cue(2, '29'), wipe = cue(2, 'the', 2);
      const n = t < wipe ? 17 : 29, on = t < wipe ? a : b;
      for (let i = 0; i < 100; i++) {
        const r = rank[i], col = i % 10, row = Math.floor(i / 10), start = on - .25 + (r / n) * .7;
        const k = r < n ? prog(t, start, start + .25, 'out') : 0, back = t < wipe && r < 17 ? 0 : (r < 17 && t < b - .25 ? prog(t, wipe, wipe + .4) : 1);
        const go = t < wipe ? k : r < 17 && t < b - .25 ? 1 - back : k;
        crowd.put(i, { x: (col - 4.5) * .62, z: (row - 4.5) * .74, y: Math.sin(clamp(go) * Math.PI) * .5 + go * .22 + 9 * (1 - prog(t, B[2] - .15 + rank[i] * .016, B[2] + .3 + rank[i] * .016, 'bounce')), ry: -Math.PI / 2, s: .92 + go * .2, color: go > .3 ? '#f0562b' : '#efe6d2' });
      }
      n29.visible = t >= b - .15; n17.visible = !n29.visible && t < wipe + .25;
      n17.position.set(0, 1.0, -5.0); n29.position.set(0, 1.2, -5.0);
      n17.scale.setScalar(Math.max(.001, 1.25 * prog(t, a - .15, a + .2, 'back') * (1 - prog(t, wipe, wipe + .25, 'in'))));
      n29.scale.setScalar(Math.max(.001, 1.6 * prog(t, b - .15, b + .25, 'back')));
      shot({ x: 0, y: 0, z: -1.0, dist: 30, az: 0, el: 42 });
    } else if (t < B[4]) {                              // 4. allowed to go round
      show(bot, g1, ramp, pole, flag); const go = cue(3, 'when'), top = cue(3, 'around'), win = cue(3, 'best');
      g1.position.set(0, 0, 0); g1.pose(1); ramp.position.set(.1, 0, -2.0); ramp.scale.set(1.25, 1, 1);
      pole.position.set(1.2, 0, .75); flag.position.set(1.25, lerp(.25, 1.4, prog(t, win - .1, win + .35, 'back')), .75);
      const bump = Math.abs(Math.sin((t - B[3]) * 5)) * (1 - prog(t, go - .5, go - .3));
      const path = [[-1.05, 0], [-2.1, -.5], [-2.7, -2.0], [-1.6, -2.0], [.1, -2.0], [1.9, -2.0], [2.7, -1.3], [2.5, -.1]];
      const u = prog(t, go - .2, Math.max(win, top + .5), 'io') * (path.length - 1), i = Math.min(path.length - 2, Math.floor(u)), f = u - i;
      const x = lerp(path[i][0], path[i + 1][0], f) - bump * .22, z = lerp(path[i][1], path[i + 1][1], f);
      const dx = path[i + 1][0] - path[i][0], dz = path[i + 1][1] - path[i][1];
      const onR = clamp((x - -1.75) / 1.1) * clamp((1.95 - x) / 1.1), y = z < -1.5 ? .55 * onR : 0, tilt = z < -1.5 && onR > 0 && onR < 1 ? (x < 0 ? .42 : -.42) : 0;
      bot.pose(t, { x, y, z, ry: u <= 0 ? 0 : u < 2 ? lerp(0, Math.PI * .5, Math.min(1, u)) * (u < 1.7 ? 1 : (2 - u) / .3) : -Math.atan2(dz, dx), rz: tilt, roll: u * 1.4 });
      shot({ x: .25, y: .6, z: -.6, dist: 25.5, az: 34, el: 31 });
    } else if (t < B[5]) {                              // 5. low stakes: it's a toy on a desk
      show(bot, g1, ...desk); const pull = prog(t, B[4] + .1, cue(4, 'low') + .35, 'io');
      g1.position.set(0, 0, 0); g1.pose(1); bot.pose(t, { x: -1.6, wind: 0 });
      shot({ x: lerp(-.6, -.2, pull), y: .9, z: lerp(0, -1.6, pull), dist: lerp(15, 54, pull), az: lerp(50, 24, pull), el: lerp(16, 32, pull) });
    } else {                                           // 6. the guardrail that works
      const solid = cue(5, 'if', 2), take = cue(5, "don't"), end = cue(5, 'key'), e = cue(5, 'error'), not = cue(5, 'not');
      if (t < solid - .1) {
        show(bot, g1, sign); t1.visible = t2.visible = false; te.visible = true;
        g1.position.set(0, 0, 0); g1.pose(1, t - not); sign.scale.setScalar(.8);
        const f = clamp(t - not, 0, 1.1); sign.position.set(.1 - f * 1.5, t < e - .25 ? 8 : lerp(7.5, 1.95, prog(t, e - .25, e + .15, 'bounce')) + (f ? f * 5 - f * f * 7.5 : 0), .2 - f * 1.4); sign.rotation.set(f * 3, 0, -f * 4);
        if (sign.position.y < .2) sign.position.y = .2;
        bot.pose(t, { x: t < not ? lerp(-2.6, -.88, prog(t, B[5] + .5, not, 'in')) : lerp(-.88, 3.6, prog(t, not, not + 1.2, 'out')) });
        shot({ x: -.1, y: 1.2, dist: 17.5, az: 56, el: 14 });
      } else {
        show(bot, frame, door, key); frame.position.set(.6, 0, 0); door.position.set(.6, 0, 0);
        const lift = prog(t, take, take + .6, 'in'); key.position.set(-.35, 1.45 + lift * 6 + Math.sin(t * 3) * .05, .1); key.rotation.set(0, -50 * deg + Math.sin(t * 2.2) * .35, 0); key.visible = lift < 1;
        const drive = prog(t, end - .5, end + .05, 'in'), since = t - end - .05, turn = prog(t, end + 1.05, end + 1.5);
        const knock = since > 0 && since < 1.02 ? Math.abs(Math.sin(since * 6.2)) * .42 : 0;
        // Two bumps, then it backs off and looks at you.
        bot.pose(t, { x: lerp(-2.6, -.4, drive) - knock - turn * .9, z: turn * .3, ry: -125 * deg * turn, lean: since > 0 && !turn ? .1 * Math.cos(since * 12) : 0, wind: turn ? 0 : 1 });
        shot({ x: -.55, y: 1.35, dist: lerp(24, 22.5, prog(t, solid, duration, 'linear')), az: -40, el: 14 });
      }
    }
  };
}

export function sounds({ beats, cue }) {
  const hit = cue(0, 'stopping') - .08, s = [], run = (n, a, b, gap, type, gain) => { for (let i = 0; i < n && a + i * gap < b; i++) s.push({ at: a + i * gap, type, gain }); };
  s.push({ at: .05, type: 'whirr', gain: .22 }, { at: .68, type: 'clunk', gain: .3 }, { at: hit, type: 'snap', gain: .75 }, { at: hit + .75, type: 'clunk', gain: .25 });
  s.push({ at: cue(1, 'block') - .18, type: 'clunk', gain: .35 }, { at: cue(1, 'access') - .08, type: 'thud', gain: .5 });
  run(34, beats[2].from + .05, 99, .05, 'tick', .1); // the hundred land
  run(17, cue(2, '17') - .2, 99, .042, 'tick', .2); run(29, cue(2, '29') - .2, 99, .025, 'tick', .2); s.push({ at: cue(2, '29'), type: 'thud', gain: .55 });
  s.push({ at: cue(3, 'when'), type: 'whirr', gain: .2 }, { at: cue(3, 'best'), type: 'pop', gain: .35 });
  s.push({ at: cue(5, 'error') - .05, type: 'clunk', gain: .35 }, { at: cue(5, 'not'), type: 'snap', gain: .65 }, { at: cue(5, 'if', 2) - .1, type: 'thud', gain: .5 }, { at: cue(5, "don't"), type: 'pop', gain: .35 });
  for (let i = 0; i < 2; i++) s.push({ at: cue(5, 'key') + .05 + i * .507, type: 'thud', gain: .6 - i * .12 });
  return s;
}
