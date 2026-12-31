// node shoot.mjs <w> <h> <outPrefix> [t,t,...]   t = section position 0..8
import { Browser, sleep } from 'file:///C:/Users/Admin/.claude/skills/taste-skill/scripts/lib/cdp.mjs';
const [w, h, out, ts = '0,1,2,3,4,5,6,7,8'] = process.argv.slice(2); const W = +w, H = +h;
const b = await Browser.launch({ width: W, height: H });
try { const p = await b.newPage({ width: W, height: H }); await p.goto('http://localhost:4199/', { settleMs: 2500 });
  for (const t of ts.split(',')) { await p.eval(`(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,${t}*innerHeight*1.8)})()`); await sleep(1700); await p.screenshot({ path: `${out}-${t}.jpg` }); }
  console.log(JSON.stringify(await p.eval('({calls:__p.renderer.info.render.calls,tris:__p.renderer.info.render.triangles,h:document.documentElement.scrollHeight})')));
} finally { await b.close(); }
