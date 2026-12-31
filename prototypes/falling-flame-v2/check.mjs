// node check.mjs: page errors, real key presses on a slider, counts true at every scroll position
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
const b = await Browser.launch({ width: 1536, height: 864 }); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
try { const p = await b.newPage({ width: 1536, height: 864 });
  const errs = []; for (const m of ['Runtime.exceptionThrown', 'Log.entryAdded', 'Runtime.consoleAPICalled']) b.on(p.sessionId, m, e => { const l = e.entry?.level ?? e.type ?? 'error'; if (l === 'error' || l === 'warning') errs.push(e.entry?.text ?? e.exceptionDetails?.text ?? JSON.stringify(e.args)); }); await p.send('Log.enable');
  await p.goto((process.env.SITE ?? 'http://localhost:4200/'), { settleMs: 2000 });
  ok('scene is running', await p.eval('!!window.__p'));
  const seen = await p.eval(`(async()=>{const r=new Set;for(let y=0;y<document.body.scrollHeight;y+=innerHeight/3){scrollTo(0,y);await new Promise(requestAnimationFrame);r.add([...document.querySelectorAll('.count')].map(e=>e.textContent).join(' / '))}return [...r]})()`);
  ok('counts never show another number', seen.length === 1 && seen[0] === '1,883 / 100% / 1,029 / 250 / 17 / 1,009 / 42 / 0', seen.join(' | '));
  ok('no sideways scroll', await p.eval('document.documentElement.scrollWidth<=innerWidth'));
  ok('controls are labelled', await p.eval(`[...document.querySelectorAll('input')].every(i=>i.labels.length)`));
  ok('both data links open the new screen with the chosen air', await p.eval(`(()=>{const l=[...document.querySelectorAll('[data-data]')];return l.length>=2&&l.every(a=>a.getAttribute('href')==='data.html?kpa=56.5&o2=34')&&!document.body.innerHTML.includes('github.io')})()`));
  const a = await p.eval(`(()=>{const k=document.getElementById('kpa'),x=document.getElementById('answer').textContent;k.focus();k.value=200;k.dispatchEvent(new Event('input'));return [x,document.getElementById('answer').textContent,document.getElementById('kpaO').textContent]})()`);
  ok('slider changes the answer', a[0] !== a[1] && a[2] === '200.0 kPa', a[1].slice(0, 90));
  await p.eval(`scrollTo(0,9*innerHeight*1.8);document.getElementById('kpa').focus()`); const v0 = await p.eval(`document.getElementById('kpa').value`);
  for (let i = 0; i < 4; i++) for (const type of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  const v1 = await p.eval(`document.getElementById('kpa').value`); ok('arrow keys move the slider', +v1 === +v0 + 2, v0 + ' -> ' + v1);
  ok('no page errors or warnings', errs.length === 0, errs.slice(0, 3).join(' | ').slice(0, 300));
} finally { await b.close(); }
process.exitCode = bad ? 1 : 0;
