// Photograph a real source page with the quoted sentence marked, so the video can show its evidence.
// node engine/receipt.mjs <url> "<exact words on the page>" <out.png>
import puppeteer from 'puppeteer-core';
const [url, words, out] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const p = await b.newPage(); await p.setViewport({ width: 540, height: 960, deviceScaleFactor: 2 });
  const r = await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); console.log('status', r.status(), await p.title());
  const box = await p.evaluate(async words => {
    const flat = s => s.replace(/\s+/g, ' ');
    const el = [...document.querySelectorAll('p,li,td,h1,h2,h3,figcaption,pre,code,blockquote,div,span')].filter(e => flat(e.textContent).includes(words)).sort((a, b) => a.textContent.length - b.textContent.length)[0];
    if (!el) return null;
    // Find the words across text nodes and report their line boxes.
    const nodes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) nodes.push(w.currentNode);
    let s = ''; const map = []; for (const n of nodes) for (let i = 0; i < n.length; i++) { const c = /\s/.test(n.data[i]) ? ' ' : n.data[i]; if (c === ' ' && s.endsWith(' ')) continue; s += c; map.push([n, i]); }
    const a = s.indexOf(words); if (a < 0) return null;
    const range = document.createRange(); range.setStart(...map[a]); const [n, i] = map[a + words.length - 1]; range.setEnd(n, i + 1);
    for (let i = 0; i < 3; i++) { el.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 700)); } // slow pages move things while loading
    for (const e of document.querySelectorAll('*')) { const c = getComputedStyle(e); if (c.position === 'fixed' || c.position === 'sticky') e.style.visibility = 'hidden'; }
    return [...range.getClientRects()].map(r => ({ x: r.x * 2, y: r.y * 2, w: r.width * 2, h: r.height * 2 }));
  }, words);
  if (!box) { console.error('those words are not on the page'); process.exitCode = 1; }
  else { await new Promise(r => setTimeout(r, 400)); await p.screenshot({ path: out }); (await import('node:fs')).writeFileSync(out.replace(/\.\w+$/, '.json'), JSON.stringify({ url, words, taken: new Date().toISOString(), lines: box })); console.log('saved', out, box.length, 'lines'); }
} finally { await b.close(); }
