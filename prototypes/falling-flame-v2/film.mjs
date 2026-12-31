// node film.mjs <folder>: one picture per tenth of a section, for the README film
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs'));
const b = await Browser.launch({ width: 1280, height: 720 });
try { const p = await b.newPage({ width: 1280, height: 720 }); await p.goto((process.env.SITE ?? 'http://localhost:4200/'), { settleMs: 1500 }); for (let i = 0; i < 60 && !await p.eval('!!window.__p?.loaded'); i++) await sleep(250); await sleep(800);
  let n = 0; for (let t = 0; t <= 10.001; t += .11) { await p.eval(`scrollTo(0,${t}*innerHeight*1.8)`); await sleep(170); await p.screenshot({ path: `${process.argv[2]}/${String(n++).padStart(3, '0')}.jpg` }); } await sleep(1200); await p.screenshot({ path: `${process.argv[2]}/${String(n).padStart(3, '0')}.jpg` }); console.log(n + 1, 'frames'); } finally { await b.close(); }
