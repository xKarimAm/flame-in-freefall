// node shotdata.mjs <out prefix>: the data screen at three sizes, with its errors
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
const out = process.argv[2], b = await Browser.launch({ width: 1440, height: 900 });
try { for (const [w, h, u] of [[1440, 900, '?kpa=56.5&o2=34'], [390, 844, '?kpa=56.5&o2=34'], [1536, 864, '?kpa=101.5&o2=21']]) { const p = await b.newPage({ width: w, height: h, mobile: w < 700 }); await p.goto((process.env.SITE ?? 'http://localhost:4200/') + 'data.html' + u, { settleMs: 1200 }); await p.screenshot({ path: `${out}-${w}.jpg`, fullPage: w !== 1536, quality: 82 }); console.log(w, await p.eval('[document.getElementById("n").textContent,document.documentElement.scrollWidth<=innerWidth]'), p.consoleErrors); await p.close(); } } finally { await b.close(); }
