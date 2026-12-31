// node smooth.mjs: scrolls the story at a steady reading speed and reports every hitch and every dark gap
import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
const b = await Browser.launch({ width: 1440, height: 900 });
try { const p = await b.newPage({ width: 1440, height: 900 }); await p.goto((process.env.SITE ?? 'http://localhost:4200/'), { settleMs: 1500 });
  for (let i = 0; i < 80 && !await p.eval('!!window.__p?.loaded'); i++) await sleep(250); await sleep(1500);
  await p.eval(`(()=>{const cv=document.getElementById('c'),q=document.createElement('canvas');q.width=32;q.height=20;const g=q.getContext('2d',{willReadFrequently:true}),max=document.documentElement.scrollHeight-innerHeight,sec=innerHeight*1.8,T=max/sec*2600,R=window.__run={f:[],done:0};let t0=0,last=0,n=0;
    const step=ms=>{if(!t0){t0=last=ms}const k=(ms-t0)/T;scrollTo(0,Math.min(1,k)*max);let lum=null;if(n++%6===0){g.drawImage(cv,0,0,32,20);const d=g.getImageData(0,0,32,20).data;lum=0;for(let i=0;i<d.length;i+=4)lum+=d[i]*.21+d[i+1]*.72+d[i+2]*.07;lum/=640}R.f.push([k*max/sec,ms-last,lum]);last=ms;k<1.03?requestAnimationFrame(step):R.done=1};requestAnimationFrame(step)})()`);
  for (let i = 0; i < 200 && !await p.eval('__run.done'); i++) await sleep(300);
  const f = await p.eval('__run.f'), d = f.map(x => x[1]).sort((a, c) => a - c);
  console.log('frames', f.length, 'median', d[d.length >> 1].toFixed(1), 'p99', d[Math.floor(d.length * .99)].toFixed(1), 'worst', d.at(-1).toFixed(0));
  console.log('hitches over 40 ms:', f.filter(x => x[1] > 40).map(x => `${x[0].toFixed(2)}:${x[1].toFixed(0)}ms`).join('  ') || 'none');
  console.log('light along the way:', f.filter(x => x[2] !== null).map(x => `${x[0].toFixed(2)}=${x[2].toFixed(1)}`).join(' '));
} finally { await b.close(); }
