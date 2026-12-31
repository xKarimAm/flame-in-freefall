// node drive.mjs <outPrefix>: uses the live control, checks its answer against an independent count, measures frame time
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
const out = process.argv[2], T = JSON.parse(readFileSync(new URL('./data.js', import.meta.url), 'utf8').trim().split('\n')[0].trim().slice(13, -1));
const b = await Browser.launch({ width: 1440, height: 900 });
try { const p = await b.newPage({ width: 1440, height: 900 }); await p.goto((process.env.SITE ?? 'http://localhost:4200/'), { settleMs: 2500 });
  await p.eval('scrollTo(0,9.05*innerHeight*1.8)'); await sleep(1800); await p.eval(`document.querySelector('[data-p="56.5"]').click()`); await sleep(1300);
  const said = await p.eval(`document.getElementById('answer').textContent`); await p.screenshot({ path: out + '-live.jpg' });
  const best = T.filter(r => r[1] !== null && r[2] !== null).map(r => [Math.hypot((r[1] - 56.5) / 25, (r[2] - 34) / 5), r]).sort((a, c) => a[0] - c[0] || (a[1][3] < c[1][3] ? -1 : 1))[0][1];
  const d = await b.newPage({ width: 1440, height: 900 }); await d.goto((process.env.SITE ?? 'http://localhost:4200/') + 'data.html?kpa=56.5&o2=34', { settleMs: 800 }); const first = await d.eval(`document.querySelector('#rows a').textContent`); await d.close(); await p.send('Page.bringToFront');
  console.log(said, '\nexpected', best[3], first === best[3] ? 'OK' : 'WRONG');
  console.log('ms/frame', await p.eval(`new Promise(r=>{let n=0,t0=performance.now();(function f(){n++;n<120?requestAnimationFrame(f):r(((performance.now()-t0)/120).toFixed(1))})()})`), await p.eval(`(()=>{const g=__p.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`));
} finally { await b.close(); }
