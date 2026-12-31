// node shoot.mjs <w> <h> <outPrefix> [t,t,...]   t = section position 0..8. Also prints page errors and draw figures.
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
const [w, h, out, ts = '0,1,2,3,4,5,6,7,8'] = process.argv.slice(2), W = +w, H = +h;
const b = await Browser.launch({ width: W, height: H });
try {
  const p = await b.newPage({ width: W, height: H }); await p.goto((process.env.SITE ?? 'http://localhost:4200/') + 'shot.html', { settleMs: 500 });
  for (let i = 0; i < 40 && !await p.eval('!!window.__p?.loaded'); i++) await sleep(250);
  await p.eval(`scrollTo(0,${ts.split(',')[0]}*innerHeight*1.8)`); await sleep(2200);
  for (const t of ts.split(',')) { await p.eval(`(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,${t}*innerHeight*1.8)})()`); await sleep(1500); await p.screenshot({ path: `${out}-${t}.jpg` }); }
  console.log(JSON.stringify(await p.eval('({errors:window.__err,loaded:!!window.__p?.loaded,calls:window.__p?.renderer.info.render.calls,tris:window.__p?.renderer.info.render.triangles})')));
} finally { await b.close(); }
