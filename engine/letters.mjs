// Real type as Forma solids. Forma's built-in text3d is a pixel font where 9 can read as 3.
// story.letters: { partName: { text, height, depth, color:[r,g,b] } } → parts that stand up, centred, facing the camera.
import fs from 'node:fs'; import path from 'node:path'; import opentype from 'opentype.js';
const file = path.resolve(import.meta.dirname, '../node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff');
export function letters(defs = {}) {
  if (!Object.keys(defs).length) return '';
  const b = fs.readFileSync(file), font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
  const inside = ([x, y], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const pts = p => '[' + p.map(([x, y]) => `(${x.toFixed(4)},${y.toFixed(4)})`).join(',') + ']';
  return Object.entries(defs).map(([name, d]) => {
    const cap = font.charToGlyph('H').getBoundingBox().y2 / font.unitsPerEm, size = d.height / cap, loops = []; let cur;
    for (const c of font.getPath(d.text, 0, 0, size).commands) {
      if (c.type === 'M') loops.push(cur = [[c.x, -c.y]]);
      else if (c.type === 'L') cur.push([c.x, -c.y]);
      else if (c.type !== 'Z') { const [x0, y0] = cur.at(-1), n = 7; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; cur.push(c.type === 'Q' ? [u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, -(u * u * -y0 + 2 * u * t * c.y1 + t * t * c.y)] : [u ** 3 * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, -(u ** 3 * -y0 + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y)]); } }
    }
    const clean = loops.map(p => p.filter(([x, y], i) => { const [a, b] = p[(i + p.length - 1) % p.length]; return Math.hypot(x - a, y - b) > 1e-4; })).filter(p => p.length > 2);
    const xs = clean.flat().map(p => p[0]), ys = clean.flat().map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const all = clean.map(p => p.map(([x, y]) => [x - cx, y - cy]));
    const depthOf = p => all.filter(q => q !== p && inside(p[0], q)).length;
    const outer = all.filter(p => depthOf(p) % 2 === 0), holes = all.filter(p => depthOf(p) % 2 === 1);
    const solids = outer.map(o => { const h = holes.filter(q => inside(q[0], o)); const ccw = area(o) > 0 ? o : [...o].reverse(); return `extrude2d(${pts(ccw)}, z0=${-d.depth / 2}, z1=${d.depth / 2}${h.length ? `, holes=[${h.map(pts).join(',')}]` : ''})`; });
    return `${name} = ${solids[0]}${solids.slice(1).map(s => `\n  | add(${s})`).join('')}\n  | rot(90, 0, 0)\n  | mat("${name}", color=(${(d.color || [1, 1, 1]).join(', ')}), roughness=0.7)`;
  }).join('\n') + '\n';
}
