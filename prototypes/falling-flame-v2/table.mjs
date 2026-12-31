// node table.mjs: filters, sorting, paging, the address, and what stays on screen while the table scrolls
import { readFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { pathToFileURL } from 'node:url';
const { Browser, sleep } = await import(pathToFileURL(homedir() + '/.claude/skills/taste-skill/scripts/lib/cdp.mjs')); // needs the taste-skill browser helper
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); }, U = (process.env.SITE ?? 'http://localhost:4200/') + 'data.html';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), num = n => n.toLocaleString('en-US');
const mapTop = `$('map').getBoundingClientRect().top+scrollY`; // page code, run inside run()

// What the page should show, worked out here from the data alone.
const w = {}; new Function('window', readFileSync(new URL('data.js', import.meta.url), 'utf8'))(w); const T = w.TESTS;
const dist = r => Math.hypot((r[1] - 56.5) / 25, (r[2] - 34) / 5), full = r => r[1] !== null && r[2] !== null;
const closest = [...T.filter(full).sort((a, b) => dist(a) - dist(b) || (a[3] < b[3] ? -1 : 1)), ...T.filter(r => !full(r))];
const names = { C12H26: 'Dodecane', C2H4: 'Ethylene', C3H8: 'Propane', '[.60]/[.40] C12H26/iso-dodecane': '60% dodecane, 40% isododecane', '[.75]/[.25] C12H26/iso-dodecane': '75% dodecane, 25% isododecane' };
const plain = f => { const s = (f ?? '').trim().replace(/\s+/g, ' ').replace(/(\d) %/, '$1%'), n = names[s] ?? s.replace(/\bpmma\b/i, 'acrylic (PMMA)'); return n && n[0].toUpperCase() + n.slice(1); };
const SAID = { 'self-extinguished': 'Went out by itself', extinction: 'Went out, fuel left', 'flow-terminated': 'Still burning when stopped', disruption: 'Droplet was disrupted', completion: 'Burned to the end', burned: 'Burned', 'no-ignition': 'No hot flame started', unclear: 'NASA’s row is unclear' };
const az = new Intl.Collator('en', { numeric: true }).compare, bare = n => n.replace(/^\d+(\.\d+)?\s*%\s*/, '');
const COL = { test: [r => r[3], az], fuel: [r => plain(r[4]) || null, (a, b) => az(bare(a), bare(b)) || az(a, b)], o2: [r => r[2], (a, b) => a - b, 11], kpa: [r => r[1], (a, b) => a - b, 12], out: [r => SAID[r[8]] ?? null, az], burn: [r => r[9], (a, b) => a - b, 13] };
const expect = (k, way) => { const [val, cmp, text] = COL[k], tier = r => val(r) !== null ? 0 : r[text] ? 1 : 2; return [...closest].sort((a, b) => tier(a) - tier(b) || (tier(a) ? 0 : way * cmp(val(a), val(b)))).map(r => r[3]); };

const b = await Browser.launch({ width: 1440, height: 900 }); const errs = [], pages = [];
// A page with its own helpers, so the layout sizes can run beside the rest and the whole file stays under a minute.
const open = async () => {
  const p = await b.newPage({ width: 1440, height: 900, reducedMotion: true }); pages.push(p);
  for (const m of ['Runtime.exceptionThrown', 'Log.entryAdded', 'Runtime.consoleAPICalled']) b.on(p.sessionId, m, e => { const l = e.entry?.level ?? e.type ?? 'error'; if (l === 'error' || l === 'warning') errs.push(e.entry?.text ?? e.exceptionDetails?.text ?? JSON.stringify(e.args)); }); await p.send('Log.enable'); await p.send('Runtime.enable');
  const go = async (q = '') => { await p.goto('about:blank', { settleMs: 0 }); await p.goto(U + q, { settleMs: 80 }); };
  const run = js => p.eval(`(()=>{const $=i=>document.getElementById(i),ids=()=>[...document.querySelectorAll('#rows a')].map(a=>a.textContent),count=()=>$('count').textContent,pick=(s,v)=>{$(s).value=v;$(s).dispatchEvent(new Event('change'))},type=v=>{$('find').value=v;$('find').dispatchEvent(new Event('input'))},head=k=>document.querySelector('[data-k='+k+']'),all=()=>{while(!$('more').hidden)$('more').click();return ids()},opt=s=>Object.fromEntries([...$(s).options].slice(1).filter(o=>o.text.endsWith(')')).map(o=>[o.value,+o.text.match(/\\(([\\d,]+)\\)$/)[1].replace(/,/g,'')]));${js}})()`);
  const size = async (width, height) => { await p.setViewport({ width, height, mobile: width < 500 }); await sleep(120); };
  return { p, go, run, size };
};
const layout = async () => {
  const { go, run, size } = await open(); let r;
  // choosing filters must not change how many rows the toolbar takes
  for (const width of [1200, 1240, 1280]) {
    await size(width, 800); await go(); const a = await run(`return $('stick').offsetHeight`); r = await run(`pick('kind','gas');pick('out','flow-terminated');pick('where','glovebox');pick('sort','-burn');return $('stick').offsetHeight`);
    ok(`${width}: filters do not add a toolbar row`, a === r, `${a} ${r}`);
  }
  // every column says it can be sorted, on one line
  for (const width of [761, 768, 1440]) {
    await size(width, 1000); await go(); const a = await run(`return document.querySelector('thead').offsetHeight`); r = await run(`pick('sort','-burn');return [document.querySelector('thead').offsetHeight,[...document.querySelectorAll('th button')].every(b=>getComputedStyle(b,'::after').content.length>2&&b.scrollWidth<=b.parentElement.clientWidth+1),document.documentElement.scrollWidth]`);
    ok(`${width}: every heading shows an arrow and stays on one line`, a === r[0] && r[1] && r[2] <= width, `${a} ${r.join(' ')}`);
  }

  for (const [width, height] of [[320, 640], [360, 740], [390, 844], [761, 900], [768, 1024], [1024, 768], [1440, 900]]) {
    await size(width, height); await go(); r = await run(`const s=()=>document.documentElement.scrollWidth;const a=s();if($('open').offsetParent)$('open').click();pick('out','flow-terminated');$('near').click();const n=document.querySelector('nav');return [a,s(),document.querySelector('header').offsetHeight,n.offsetHeight,n.getBoundingClientRect().right,[...n.querySelectorAll('a')].every(a=>!a.offsetParent||a.offsetHeight>=44)]`);
    ok(`${width}: no sideways scroll, one line of links`, r[0] <= width && r[1] <= width && r[2] === 56 && r[3] <= 56 && r[4] <= width && r[5], r.join(' '));
  }

  // in one column nothing above the map changes height with the air, so a finger dragging the ring stays on its oxygen
  for (const [width, height] of [[390, 844], [768, 1024]]) {
    await size(width, height); await go(); r = await run(`const tops=[],ns=[];let jet=false;for(const [p,o] of [[56.5,34],[101.5,21],[135.5,31.5],[101.5,60],[340,100],[20,10]]){$('kpa').value=p;$('o2').value=o;$('kpa').dispatchEvent(new Event('input'));tops.push(${mapTop});ns.push($('n').textContent);jet||=!!$('jet').textContent}return [[...new Set(tops)],ns.includes('0'),jet]`);
    ok(`${width}: the map stays put whatever the air`, r[0].length === 1 && r[1] && r[2], JSON.stringify(r));
  }
};
try {
  const { p, go, run, size } = await open(), beside = layout();
  const key = async (key, code, shift) => { for (const type of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0, ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) }); };
  const middle = () => run(`scrollTo(0,document.querySelector('#rows tr:nth-child(12)').getBoundingClientRect().top+scrollY-220)`).then(() => sleep(250));

  await go();
  let r = await run(`return [count(),ids().length,ids()[0],$('near').getAttribute('aria-pressed'),$('near').textContent,$('clear').hidden]`);
  ok('default: every test, closest first, near off', same(r, ['1,883 tests, closest to this air first, then 874 with no full air record', 25, closest[0][3], 'false', 'Near this air 42', true]), r.join(' | '));
  r = await run(`return [opt('kind'),opt('where'),opt('out')]`);
  ok('fuel kind counts', same(r[0], { gas: 1129, droplets: 369, solid: 263, smoke: 117, checks: 5 }), JSON.stringify(r[0]));
  ok('where counts', same(r[1], { rack: 1029, glovebox: 837, ship: 17 }), JSON.stringify(r[1]));
  ok('outcome counts', same(r[2], { 'self-extinguished': 183, extinction: 186, 'flow-terminated': 88, disruption: 61, completion: 27, burned: 7, 'no-ignition': 61, unclear: 1, unknown: 1269 }), JSON.stringify(r[2]));
  r = await run(`$('near').click();const a=[count(),opt('kind')];pick('kind','droplets');a.push(count(),ids().length,all().length);return a`);
  ok('near is 29 gas and 13 droplets', r[0] === '42 of 1,883 tests, closest to this air first' && same(r[1], { gas: 29, droplets: 13, solid: 0, smoke: 0, checks: 0 }), r[0]);
  ok('near and kind combine', r[2] === '13 of 1,883 tests, closest to this air first' && r[3] === 13 && r[4] === 13, r.slice(2).join(' | '));
  r = await run(`$('clear').click();const a=[];for(const k of ['droplets','solid']){pick('kind',k);a.push($('near').textContent)}return a`);
  ok('the near number follows the other filters', same(r, ['Near this air 13', 'Near this air 0']), r.join(' | '));
  const KEY = ['gas', 'droplets', 'solid', 'smoke', 'checks'], found = T.filter(x => `${x[3]} ${x[4] ?? ''} ${plain(x[4])} ${['Gas', 'Droplets', 'Cloth, plastic, wax', 'Smoke', 'Checks'][x[7]]}`.toLowerCase().includes('butane'));
  const tally = (keys, of) => Object.fromEntries(keys.map(k => [k, found.filter(x => of(x) === k).length]));
  r = await run(`$('clear').click();type('butane');return [opt('kind'),opt('out'),opt('where'),$('near').textContent]`);
  ok('each choice counts the search too', found.length > 0 && found.length < T.length && same(r, [tally(KEY, x => KEY[x[7]]), tally([...Object.keys(SAID), 'unknown'], x => x[8] ?? 'unknown'), tally(['rack', 'glovebox', 'ship'], x => ['rack', 'glovebox', 'glovebox', 'ship'][x[0]]), `Near this air ${found.filter(x => full(x) && dist(x) <= 1).length}`]), `${found.length} with butane, ${r[3]}`);
  r = await run(`$('clear').click();pick('out','self-extinguished');const t=$('out').selectedOptions[0].text,o=$('out').options[2].text;$('clear').click();return [t,o]`);
  ok('the chosen option shows no number, the others do', r[0] === 'Went out by itself' && /^Went out, fuel left \(186\)$/.test(r[1]), r.join(' | '));
  r = await run(`$('clear').click();document.querySelector('[data-p="101.5"]').click();return new Promise(f=>setTimeout(()=>f([$('near').textContent,$('n').textContent]),100))`);
  ok('station air has 265 near', same(r, ['Near this air 265', '265']), r.join(' '));

  // every row word for word, its link and its colour, and the two sentences under the big number
  const near42 = r => full(r) && dist(r) <= 1, none = 'Not listed', tint = ['--gas', '--gas', '--solid', '--soft', '--soft'];
  const line = r => [r[3], plain(r[4]) || none, r[11] || (r[2] === null ? none : r[2].toFixed(1) + '%' + (r[10] ? ' in the jet' : '')), r[12] || (r[1] === null ? none : r[1].toFixed(1) + ' kPa'), SAID[r[8]] ?? none, r[9] === null ? r[13] || none : r[9] + ' s', r[6], `var(${near42(r) ? '--moon' : tint[r[7]]})`].join('|');
  await go(); r = await run(`all();return [[...$('rows').rows].map(t=>[...[...t.cells].map(c=>c.textContent),t.querySelector('a').getAttribute('href'),t.style.getPropertyValue('--c')].join('|')),$('kinds').textContent,$('jet').textContent]`);
  const wrong = closest.map(line).filter((l, k) => l !== r[0][k]); ok('all 1,883 rows say what the data says', r[0].length === 1883 && !wrong.length, wrong[0] ?? '');
  ok('the lines under the number', r[1] === '29 gas, 13 droplets, 0 cloth, plastic or wax.' && r[2] === 'In 11 of them the oxygen came out of the burner, into fuel gas.', `${r[1]} ${r[2]}`);
  // each choice alone lists exactly its tests, and the status line counts them
  const ONE = { kind: ['gas', 'droplets', 'solid', 'smoke', 'checks'].map((v, k) => [v, r => r[7] === k]), out: [...Object.keys(SAID), 'unknown'].map(v => [v, r => r[8] === v]), where: [['rack', r => r[0] === 0], ['glovebox', r => r[0] === 1 || r[0] === 2], ['ship', r => r[0] === 3]] }, off = [];
  for (const [s, list] of Object.entries(ONE)) for (const [v, is] of list) {
    const want = closest.filter(is), gaps = want.filter(r => !full(r)).length, said = `${num(want.length)} of 1,883 tests` + (gaps === want.length ? '' : ', closest to this air first' + (gaps ? `, then ${num(gaps)} with no full air record` : ''));
    r = await run(`pick('${s}','${v}');const o=[all(),count()];pick('${s}','');return o`); if (!same(r, [want.map(x => x[3]), said])) off.push(`${v}: ${r[1]} / ${said}`);
  }
  ok('each choice alone lists exactly its tests', !off.length, off.join(' | '));
  await go();
  r = await run(`pick('where','rack');$('near').click();const out=[];for(const s of ['kind','out','where']){for(const [v,n] of Object.entries(opt(s))){const was=$(s).value;pick(s,v);const got=+count().split(' ')[0].replace(/,/g,'');if(got!==n)out.push(s+' '+v+' '+n+' '+got);pick(s,was)}}const near=$('near').textContent;$('near').click();$('near').click();return [out,near,count()]`);
  ok('each choice gives the number it promises', !r[0].length && r[2].startsWith(r[1].replace('Near this air ', '') + ' of'), r[0].join('; ') || `${r[1]} / ${r[2]}`);

  await go();
  for (const [k, first] of [['test', 1], ['fuel', 1], ['o2', -1], ['kpa', -1], ['out', 1], ['burn', -1]]) {
    // all three clicks in one step, so the long table is never painted in between
    const got = await run(`return [0,1,2].map(i=>{head('${k}').click();return [i<2?all():ids(),head('${k}').parentElement.getAttribute('aria-sort'),count(),location.search]})`);
    const dir = w => w > 0 ? 'ascending' : 'descending';
    ok(`sort ${k}: both ways, missing last, then closest first`, same(got[0][0], expect(k, first)) && same(got[1][0], expect(k, -first)) && same(got[2][0], closest.slice(0, 25).map(r => r[3])) && got[0][1] === dir(first) && got[1][1] === dir(-first) && got[2][1] === null && !got[2][3].includes('sort'), `${got[0][2]} / ${got[1][2]}`);
  }
  r = await run(`pick('sort','-burn');const a=[...document.querySelectorAll('#rows tr')].map(t=>t.cells[5].textContent);all();return [a[0],[...document.querySelectorAll('#rows tr')].filter(t=>/^[\\d.]+ s$/.test(t.cells[5].textContent)).length,count()]`);
  ok('longest burn is 900 s and 604 rows list seconds', same(r, ['900 s', 604, '1,883 tests, longest burn first']), r.join(' | '));

  r = await run(`$('clear').click();type('acrylic');const a=all(),n=count();type('PMMA');return [a.length,n,JSON.stringify(a)===JSON.stringify(all()),count()]`);
  const acrylic = T.filter(r => /pmma/i.test(r[4] ?? '')).length;
  ok('acrylic and pmma find the same tests', r[0] === acrylic && r[2] && r[1] === r[3], `${r[0]} of ${acrylic}`);
  r = await run(`pick('kind','solid');pick('sort','kpa');$('clear').click();return [count(),$('find').value,$('kind').value,$('sort').value,$('clear').hidden,location.search]`);
  ok('clear resets everything', r[0].startsWith('1,883 tests, closest') && same(r.slice(1), ['', '', '', true, '?kpa=56.5&o2=34']), r.join(' | '));
  r = await run(`$('near').click();pick('kind','solid');const td=()=>document.querySelector('#rows td'),a=[td().childNodes[0].textContent,td().querySelector('button').textContent,count()];td().querySelector('button').click();a.push(count(),$('kind').value,$('near').getAttribute('aria-pressed'));type('zzzz');a.push(td().childNodes[0].textContent,td().querySelector('button').textContent);td().querySelector('button').click();a.push(count());return a`);
  ok('empty states say why and offer the way out', same(r.slice(0, 8), ['No test near this air matches.', 'Look beyond this air', '0 of 1,883 tests', '263 of 1,883 tests', 'solid', 'false', 'No test matches.', 'Clear']) && r[8].startsWith('1,883 tests, closest'), r.join(' | '));
  r = await run(`const s=()=>[ids().length,$('next').hidden,$('less').hidden,$('more').hidden,$('more').textContent],a=[s()];$('next').click();a.push(s());scrollTo(0,9000);$('less').click();a.push(s(),Math.round($('tests').getBoundingClientRect().top));$('near').click();$('more').click();a.push(s());pick('kind','droplets');a.push(s().slice(0,4));return a`);
  ok('show more and show less', same([r[0], r[1], r[2], r[4], r[5]], [[25, false, true, false, 'Show 100 more'], [125, false, false, false, 'Show 100 more'], [25, false, true, false, 'Show 100 more'], [42, true, false, true, r[4][4]], [13, true, true, true]]) && r[3] === 56, JSON.stringify(r));
  r = await run(`$('clear').click();$('near').click();return [$('more').textContent]`); ok('the bottom button says how many it adds', r[0] === 'Show 17 more', r[0]);

  r = await run(`$('clear').click();pick('kind','gas');pick('out','self-extinguished');pick('where','rack');type('butane');head('burn').click();$('near').click();return [location.search,count(),ids()]`);
  await go(r[0]); let z = await run(`return [location.search,count(),ids(),$('kind').value,$('out').value,$('where').value,$('find').value,$('sort').value,$('near').getAttribute('aria-pressed')]`);
  ok('the address brings the same table back', same(r, z.slice(0, 3)) && same(z.slice(3), ['gas', 'self-extinguished', 'rack', 'butane', '-burn', 'true']), r[0]);
  await go('?kpa=abc&o2=&near=yes&kind=toString&out=<img src=x>&where=__proto__&sort=--burn');
  r = await run(`return [count(),$('n').textContent,$('kind').value+$('out').value+$('where').value+$('sort').value,document.querySelectorAll('main img').length,location.search]`);
  ok('junk in the address is ignored', r[0].startsWith('1,883 tests, closest') && same(r.slice(1), ['42', '', 0, '?kpa=56.5&o2=34']), r.join(' | '));
  await go('?kpa=56.5&o2=34'); ok('the link from the story still shows 42', await run(`return $('n').textContent`) === '42');

  // a dot in the column with no pressure, then the slider
  await go(); await run(`pick('sort','fuel');pick('kind','gas')`);
  const dot = await run(`const c=[...document.querySelectorAll('#map circle')].filter(c=>{const r=c.getBoundingClientRect();return c.textContent.includes('no pressure')&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===c}).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left)[0],r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,parseInt(c.textContent)]`);
  for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: dot[0], y: dot[1], button: 'left', clickCount: 1 });
  await sleep(400); r = await run(`return [count(),$('kind').value,$('sort').value,Math.round($('tests').getBoundingClientRect().top),$('clear').hidden]`);
  ok('a tapped dot lists its tests', r[0] === `${dot[2]} of 1,883 tests, by fuel, A to Z, from the dot you tapped` && same(r.slice(1), ['', 'fuel', 56, false]), r.join(' | '));
  r = await run(`pick('where','glovebox');$('kpa').value=60;$('kpa').dispatchEvent(new Event('input'));return new Promise(f=>setTimeout(()=>f([count(),$('where').value,$('sort').value]),300))`);
  ok('moving the air drops the dot, keeps filters and sort', same(r, ['837 of 1,883 tests, by fuel, A to Z', 'glovebox', 'fuel']), r.join(' | '));
  // dots overlap, so a click on any part of a dot that shows must list that dot's tests, not a neighbour's
  const cells = new Map; for (const x of T) if (x[1] === null && x[2] !== null) { const k = `${x[2]}|${x[7] === 2}`; cells.has(k) ? cells.get(k).push(x) : cells.set(k, [x]); }
  const tip = ([x, ...rest]) => `${rest.length + 1} ${rest.length ? 'tests' : 'test'}, ${x[11] || x[2] + '%'} oxygen, ${x[12] || 'no pressure listed'} var(${x[7] === 2 ? '--solid' : '--gas'})`, behind = new Map([...cells.values()].map(c => [tip(c), c.map(x => x[3]).sort()]));
  for (const [by, width, height, share] of [['click', 1440, 900, .9], ['tap', 390, 844, .7]]) {
    await size(width, height); await p.send('Emulation.setTouchEmulationEnabled', { enabled: by === 'tap' }); await go(); const spots = (await run(`scrollTo(0,0);return [...document.querySelectorAll('#map > circle')].flatMap(c=>{const k=c.textContent+' '+c.getAttribute('fill'),r=c.getBoundingClientRect();if(!/no pressure|, 0 oxygen/.test(k)&&r.left>document.querySelector('#map ellipse').getBoundingClientRect().left)return [];for(let y=Math.floor(r.bottom);y>r.top;y--)for(let x=Math.floor(r.right);x>r.left;x--)if(document.elementFromPoint(x,y)===c)return [[x,y,k]];return []})`)).filter(s => behind.has(s[2])), other = [];
    for (const [x, y, k] of spots) {
      await run(`scrollTo(0,0)`); if (by === 'tap') for (const type of ['touchStart', 'touchEnd']) await p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); else for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      if (by === 'tap') await sleep(30); if (!same((await run(`return all()`)).sort(), behind.get(k))) other.push(k.split(' var')[0]);
    }
    ok(`a ${by} on a dot with no pressure lists that dot`, spots.length > behind.size * share && !other.length, `${spots.length} of ${behind.size} dots, ${other.length} wrong ${other.slice(0, 3).join(' / ')}`);
  }
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: false }); await size(1440, 900);

  await go(); r = await run(`$('these').click();return new Promise(f=>setTimeout(()=>f([count(),$('these').textContent,Math.round($('tests').getBoundingClientRect().top)]),200))`);
  ok('"List these 42" lists them', same(r, ['42 of 1,883 tests, closest to this air first', 'List these 42', 56]), r.join(' | '));

  await go(); r = await run(`let n=0,i=0;const same=[];new MutationObserver(()=>n++).observe($('rows'),{childList:true});return new Promise(done=>{const step=()=>{$('o2').value=21;$('kpa').value=[200,150,120,110,101.5][i];$('kpa').dispatchEvent(new Event('input'));same.push($('near').textContent==='Near this air '+$('n').textContent);if(++i<5)setTimeout(step,30);else setTimeout(()=>done([n,same.every(Boolean),$('near').textContent,location.search]),350)};step()})`);
  ok('a moving slider rebuilds the rows once, when it rests', same(r, [1, true, 'Near this air 265', '?kpa=101.5&o2=21']), r.join(' | '));

  // Back after a header link
  await go(); await run(`document.querySelector('nav a[href="#tests"]').click()`); await sleep(150); await run(`pick('kind','solid');history.back()`); await sleep(300);
  r = await run(`return [location.search,$('kind').value,count()]`); ok('Back leaves the address and the table agreeing', same(r, ['?kpa=56.5&o2=34&kind=solid', 'solid', '263 of 1,883 tests']), r.join(' | '));

  // keyboard
  await go(); await run(`$('find').focus()`); let at = false;
  for (let i = 0; i < 8 && !at; i++) { await key('Tab', 9); at = await run(`return !!document.activeElement.dataset.k`); }
  await key('Enter', 13); r = await run(`const a=document.activeElement;return [a.dataset.k,a.parentElement.getAttribute('aria-sort')]`);
  ok('Tab reaches a column head and Enter sorts', at && same(r, ['test', 'ascending']), r.join(' '));

  // what stays on screen
  await go(); r = await run(`return [$('stick').getBoundingClientRect().bottom,$('every').getBoundingClientRect().top]`);
  ok('1440x900: the table head and controls show without scrolling', r[0] <= 900 && r[1] > 0, r.join(' '));
  await middle(); r = await run(`return [parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),document.querySelector('thead th').getBoundingClientRect().bottom]`);
  ok('scroll padding is as tall as what is stuck', Math.abs(r[0] - r[1]) < 2, r.join(' '));
  r = await run(`const q=s=>document.querySelector(s).getBoundingClientRect();return [q('header').top,q('#stick').top,q('#stick').bottom,q('thead th').top]`);
  ok('1440x900: header, controls and column heads stay', r[0] === 0 && r[1] === 56 && Math.abs(r[3] - r[2]) < 1.5, r.join(' '));
  r = await run(`const y=scrollY;for(const e of [$('near'),$('find'),head('o2'),document.querySelector('nav a')])e.focus();return [y,scrollY]`);
  ok('focusing what is stuck does not move the page', r[0] === r[1], r.join(' '));
  await middle(); const box = await run(`const r=$('find').getBoundingClientRect();return [r.left+20,r.top+r.height/2,scrollY]`);
  for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: box[0], y: box[1], button: 'left', clickCount: 1 });
  await sleep(200); r = await run(`return scrollY`); ok('tapping the stuck search box does not move the page', r === box[2], `${box[2]} -> ${r}`);
  await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'e', text: 'e' }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'e' }); await sleep(300);
  r = await run(`return [$('find').value,Math.round($('tests').getBoundingClientRect().top)]`); ok('typing there shows the results from the first one', same(r, ['e', 56]), r.join(' '));
  // a filter picked far down the list must not leave the reader past its end
  const inView = `const low=Math.max($('stick').getBoundingClientRect().bottom,56),q=document.querySelector('#rows tr').getBoundingClientRect(),s=$('stick').getBoundingClientRect();return [s.top,q.top>=low-1&&q.bottom<=innerHeight,count()]`;
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await size(width, height); await go(); await run(`$('next').click();document.querySelectorAll('#rows tr')[100].scrollIntoView();pick('where','ship')`); await sleep(200);
    r = await run(inView); ok(`${width}: a filter picked far down shows its first row`, r[0] >= 55 && r[1] && r[2].startsWith('17 of'), r.join(' '));
    await run(`pick('where','');document.querySelectorAll('#rows tr')[15].scrollIntoView();type('zzzz')`); await sleep(200);
    r = await run(inView); ok(`${width}: and the empty message`, r[0] >= 55 && r[1] && r[2].startsWith('0 of'), r.join(' '));
  }
  await size(1440, 900);
  for (const [width, height] of [[1366, 657], [1280, 585]]) {
    await size(width, height); await go(); await middle(); r = await run(`const low=document.querySelector('thead th').getBoundingClientRect().bottom;return [[...document.querySelectorAll('#rows tr')].filter(t=>{const r=t.getBoundingClientRect();return r.top>=low-1&&r.bottom<=innerHeight}).length,low,document.querySelector('header').getBoundingClientRect().top]`);
    ok(`${width}x${height}: at least 5 whole rows under what is stuck`, r[0] >= 5 && r[1] > 56 && r[2] === 0, `${r[0]} rows, stack ${Math.round(r[1])}px`);
  }
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
    await size(width, height); await go(); await run(`const a=document.querySelectorAll('#rows a')[20];a.scrollIntoView({block:'center'});a.focus()`);
    const lost = []; let seen = 0; for (let i = 0; i < 19; i++) { await key('Tab', 9, true); await sleep(10); r = await run(`const a=document.activeElement;if(!a.closest('#rows'))return null;const b=a.getBoundingClientRect();return [a.textContent,document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)===a]`); if (r) { seen++; if (!r[1]) lost.push(r[0]); } }
    ok(`${width}: Shift+Tab never hides a row link under what is stuck`, seen >= 15 && !lost.length, `${seen} links ${lost.join(' ')}`);
  }
  await size(390, 844); await go(); r = await run(`return [$('every').getBoundingClientRect().top,document.querySelector('#rows tr').offsetHeight,[...document.querySelectorAll('#tools>*,thead button')].filter(e=>e.getClientRects().length).length,$('open').getAttribute('aria-expanded')]`);
  ok('390: tests heading on the first screen, short rows, panel closed', r[0] < 844 && r[1] <= 110 && r[2] === 0 && r[3] === 'false', r.join(' '));
  const blank = T.filter(x => !plain(x[4])); r = await run(`$('clear').click();type('${blank[0]?.[3]}');const n=[...document.querySelectorAll('#rows .nil')];return [n.filter(e=>e.parentElement.cellIndex===1).length,n.length,n.filter(e=>getComputedStyle(e.parentElement,'::before').content==='none').length]`);
  ok('390: every "Not listed" says what is not listed, the fuel too', r[0] >= 1 && r[1] > 1 && r[2] === 0, r.join(' '));
  await go(); await run(`$('find').scrollIntoView();$('find').focus()`); const hidden = [];
  for (let i = 0; i < 6; i++) { await key('Tab', 9); r = await run(`const a=document.activeElement,b=a.getBoundingClientRect();return [a.tagName+'#'+a.id,b.width>1&&b.height>1&&getComputedStyle(a).visibility==='visible']`); if (!r[1]) hidden.push(r[0]); }
  ok('390: no hidden control takes focus', !hidden.length, hidden.join(' '));
  r = await run(`$('open').click();pick('sort','-o2');pick('kind','gas');return [$('open').textContent,$('open').getAttribute('aria-expanded'),[...$('tools').children].filter(e=>e.offsetParent).map(e=>e.id+':'+e.offsetHeight).join()]`);
  ok('390: the panel opens with 44px controls and counts what is on', r[0] === 'Filter and sort (2)' && r[1] === 'true' && r[2] === 'near:44,sort:44,kind:44,out:44,where:44,clear:44', r.join(' | '));
  // the panel is still open here
  await middle(); r = await run(`const q=e=>$(e).getBoundingClientRect();return [q('find').top,q('stick').height,q('tools').bottom,q('count').bottom]`);
  ok('390: only the search row stays, even with the panel open', r[0] >= 56 && r[0] < 80 && r[1] <= 64 && r[2] < 56 && r[3] < 0, r.map(Math.round).join(' '));
  const shownPanel = `const q=e=>$(e).getBoundingClientRect(),c=q('count'),f=document.querySelector('#rows tr').getBoundingClientRect();return [$('open').getAttribute('aria-expanded'),q('tools').top>=q('stick').bottom-1,document.elementFromPoint(c.left+5,c.top+c.height/2)===$('count'),f.top<innerHeight]`;
  await run(`$('open').click()`); await sleep(150); r = await run(shownPanel); ok('390: further down, the button brings the open panel back', same(r, ['true', true, true, true]), r.join(' '));
  await run(`$('open').click()`); await middle(); await run(`$('open').click()`); await sleep(150); r = await run(shownPanel); ok('390: opening it mid-list covers neither the count nor the first test', same(r, ['true', true, true, true]), r.join(' '));

  // two paging buttons beside the count would squeeze it into a thin column
  await size(320, 640); await go(); r = await run(`$('next').click();return [$('count').offsetHeight,$('next').offsetHeight,$('less').offsetHeight]`);
  ok('320: the count stays readable with both paging buttons', r[0] <= 80 && r[1] === 44 && r[2] === 44, r.join(' ')); await size(390, 844);

  // the end of the list on a phone
  await go(); await run(`$('near').click();$('more').focus()`); await key('Enter', 13); await sleep(200);
  r = await run(`const a=document.activeElement,q=a.getBoundingClientRect();return [[...document.querySelectorAll('#rows a')].indexOf(a),q.top>=56&&q.bottom<=innerHeight,!!$('less2').offsetParent]`);
  ok('390: the last "Show more" keeps focus on the first new row', same(r, [25, true, true]), r.join(' '));
  r = await run(`$('less2').click();return [ids().length,Math.round($('tests').getBoundingClientRect().top),$('less2').hidden]`); ok('390: "Show less" at the end of the list', same(r, [25, 56, true]), r.join(' '));

  await size(390, 844); await p.send('Emulation.setTouchEmulationEnabled', { enabled: true }); await go();
  const start = await run(`const c=[...document.querySelectorAll('#map > circle')].at(-1).getBoundingClientRect();return [c.left+c.width/2,c.top+c.height/2]`), seenAir = [];
  const finger = (type, x) => p.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: start[1] }] });
  await finger('touchStart', start[0]);
  for (const x of [...Array(14).keys()].map(i => start[0] + (i + 1) * (370 - start[0]) / 14).concat(start[0] + 20)) { await finger('touchMove', x); await sleep(30); seenAir.push(await run(`return [+$('o2').value,${mapTop},$('n').textContent]`)); }
  await finger('touchEnd'); await p.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  ok('390: a sideways drag keeps the oxygen and the map in place', seenAir.every(x => Math.abs(x[0] - 34) <= .5 && x[1] === seenAir[0][1]) && seenAir.some(x => x[2] === '0'), `o2 ${[...new Set(seenAir.map(x => x[0]))]}, top ${[...new Set(seenAir.map(x => Math.round(x[1])))]}`);

  // with motion on, a search typed far down the list must still end on its first result
  await size(1440, 900); await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }); await go('#tests'); await sleep(900);
  await run(`$('next').click();scrollBy({top:4000,behavior:'instant'})`); await sleep(300); const at2 = await run(`const r=$('find').getBoundingClientRect();return [r.left+20,r.top+r.height/2]`);
  for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: at2[0], y: at2[1], button: 'left', clickCount: 1 });
  for (const c of 'acrylic') { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: c, text: c }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); await sleep(80); }
  await sleep(1500); r = await run(`return [Math.round(document.querySelector('#rows tr').getBoundingClientRect().top),$('stick').getBoundingClientRect().bottom,count()]`);
  ok('motion on: a search typed far down shows its first result', r[0] >= r[1] - 1 && r[0] < 900 && r[2].startsWith(`${acrylic} of`), r.join(' '));
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  await size(1440, 900); await go('#sources'); await sleep(300); r = await run(`return [document.querySelector('#sources h2').getBoundingClientRect().top,document.querySelector('nav [aria-current]')?.textContent]`);
  ok('data.html#sources lands with the heading in view', r[0] >= 56 && r[0] < 900 && r[1] === 'Sources', r.join(' '));
  for (const id of ['read', 'tests', 'map-top']) { await run(`document.querySelector('nav a[href="#${id}"]').click()`); await sleep(250); r = await run(`const s=$('${id}'),h=s.querySelector('h1,h2');return [h.getBoundingClientRect().top,document.querySelector('nav [aria-current]')?.hash]`); ok('link to #' + id, r[0] >= 56 && r[0] < 300 && r[1] === '#' + id, r.join(' ')); }
  await beside; const all = [...errs, ...pages.flatMap(x => x.consoleErrors)];
  ok('no page errors', !all.length, all.join(' | ').slice(0, 300));
} finally { await b.close(); }
// The browser helper leaves each page load's 25 s timer running, so leave once the output is written.
process.stdout.write('', () => process.exit(bad ? 1 : 0));
