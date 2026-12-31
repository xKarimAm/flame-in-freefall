// The data screen: one air, the tests near it, and every test behind it.
import { nearest, keepOnSwipe } from './js/air.js';
const $ = i => document.getElementById(i), T = window.TESTS, kpa = $('kpa'), o2 = $('o2'), q = new URLSearchParams(location.search);
const KIND = [['Gas', '--gas'], ['Droplets', '--gas'], ['Cloth, plastic, wax', '--solid'], ['Smoke', '--soft'], ['Checks', '--soft']];
const SAID = { 'self-extinguished': 'Went out by itself', extinction: 'Went out, fuel left', 'flow-terminated': 'Still burning when stopped', disruption: 'Droplet was disrupted', completion: 'Burned to the end', burned: 'Burned', 'no-ignition': 'No hot flame started', unclear: 'NASA’s row is unclear' };
for (const [k, el] of [['kpa', kpa], ['o2', o2]]) { const v = parseFloat(q.get(k)); if (Number.isFinite(v)) el.value = Math.min(+el.max, Math.max(+el.min, v)); }
// Plain names for the codes NASA's tables use. The search finds both.
const PLAIN = [[/^\[\.60\]\/\[\.40\] C12H26\/iso-dodecane$/, '60% dodecane, 40% isododecane'], [/^\[\.75\]\/\[\.25\] C12H26\/iso-dodecane$/, '75% dodecane, 25% isododecane'], [/^C12H26$/, 'Dodecane'], [/^C2H4$/, 'Ethylene'], [/^C3H8$/, 'Propane'], [/\bpmma\b/i, 'acrylic (PMMA)']];
const plain = f => { const n = PLAIN.reduce((s, [a, b]) => s.replace(a, b), (f ?? '').trim().replace(/\s+/g, ' ').replace(/(\d) %/, '$1%')); return n && n[0].toUpperCase() + n.slice(1); };
let only = null, near = new Set, order = [], kind = null, onlyNear = true, shown = 10;

/* ---------- map ---------- */
const NS = 'http://www.w3.org/2000/svg', map = $('map'), el = (n, a, p = map, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; p.append(e); return e; };
const cells = new Map; for (const [i, r] of T.entries()) if (r[2] !== null) { const k = r[1] + '|' + r[2] + '|' + (r[7] === 2); cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]); }
let X, Y, X0, dots = [], ring, cross, tag;
function draw() {
  map.replaceChildren(); const w = map.clientWidth, h = map.clientHeight, m = { l: 44, r: 14, t: 26, b: 62 }, strip = w < 600 ? 46 : 92, x0 = X0 = m.l + strip + 26;
  X = v => x0 + v / 345 * (w - x0 - m.r); Y = v => h - m.b - (v - 8) / 94 * (h - m.b - m.t); map.setAttribute('viewBox', `0 0 ${w} ${h}`);
  for (const v of [21, 40, 60, 80, 100]) { el('line', { class: 'grid', x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v) }); el('text', { x: m.l - 8, y: Y(v) + 5, 'text-anchor': 'end' }, map, v + '%'); }
  for (const v of [100, 200, 300]) el('text', { x: X(v), y: h - 36, 'text-anchor': 'middle' }, map, v + ' kPa');
  el('text', { x: m.l + strip / 2, y: h - 36, 'text-anchor': 'middle' }, map, 'Not listed'); el('text', { class: 'big', x: m.l, y: 14 }, map, 'Oxygen'); el('text', { class: 'big', x: w - m.r, y: h - 10, 'text-anchor': 'end' }, map, 'Pressure');
  dots = []; const pile = {};
  for (const ids of [...cells.values()].sort((a, b) => b.length - a.length)) { const r = T[ids[0]], solid = r[7] === 2; let x, rad = 2.6 * Math.sqrt(1 + Math.log2(ids.length));
    if (r[1] === null) { const row = Math.round(r[2] * 2.5); pile[row] = (pile[row] ?? -1) + 1; const k = pile[row], step = strip > 60 ? 9 : 6; x = m.l + strip / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step; } else x = X(r[1]);
    const c = el('circle', { cx: x, cy: Y(r[2]), r: rad, fill: `var(${solid ? '--solid' : '--gas'})`, 'fill-opacity': .82 }); el('title', {}, c, `${ids.length} ${ids.length === 1 ? 'test' : 'tests'}, ${r[11] || r[2] + '%'} oxygen, ${r[1] === null ? r[12] || 'no pressure listed' : r[1].toFixed(1) + ' kPa'}`); dots.push({ c, ids, solid, x, y: Y(r[2]) }); }
  for (const [n, p, o] of window.PAPER.points) el('title', {}, el('circle', { cx: X(p), cy: Y(o), r: 5, fill: 'none', stroke: 'var(--solid)', 'stroke-width': 2 }), `${n}, ${o}% oxygen, ${p} kPa, from a paper`);
  ring = el('ellipse', { fill: 'none', stroke: 'var(--moon)', 'stroke-width': 2.5 }); cross = el('circle', { r: 4, fill: 'var(--moon)' }); paint();
}
function paint() {
  const p = +kpa.value, o = +o2.value; for (const [k, v] of Object.entries({ cx: X(p), cy: Y(o), rx: X(25) - X(0), ry: Y(0) - Y(5) })) ring.setAttribute(k, v); cross.setAttribute('cx', X(p)); cross.setAttribute('cy', Y(o));
  for (const d of dots) d.c.setAttribute('fill', near.has(d.ids[0]) ? 'var(--moon)' : `var(${d.solid ? '--solid' : '--gas'})`);
}
const drag = e => { const b = map.getBoundingClientRect(), p = (e.clientX - b.left - X0) / (X(345) - X0) * 345, o = 8 + (Y(8) - (e.clientY - b.top)) / (Y(8) - Y(102)) * 94; if (p < 0) return; kpa.value = p; o2.value = o; pickAir(); };
// A mouse drags at once. A finger must tap or move sideways, because moving up or down scrolls the page.
let from = null, held = false; map.onpointerdown = e => { from = e.clientX; held = e.pointerType === 'mouse'; map.setPointerCapture(e.pointerId); if (held) drag(e); };
map.onpointermove = e => { if (from !== null && (held ||= Math.abs(e.clientX - from) > 8)) drag(e); }; map.onpointerup = map.onpointercancel = () => { from = null; }; map.onclick = e => {
  const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (x >= X0) { drag(e); return; }
  const d = dots.filter(d => d.x < X0).sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0]; if (Math.hypot(d.x - x, d.y - y) < 24) { $('find').value = ''; show({ kind: null, near: false }, d.ids); document.querySelector('.tests').scrollIntoView(); } // no pressure, so no ring: list what is there
};

/* ---------- the chosen air ---------- */
function pick() {
  const p = +kpa.value, o = +o2.value; $('kpaO').textContent = p.toFixed(1) + ' kPa'; $('o2O').textContent = o.toFixed(1) + '%';
  const all = nearest(T, p, o, T.length), top = all.filter(x => x.d <= 1); near = new Set(top.map(x => x.i)); order = all.map(x => x.i); $('n').textContent = top.length; const jet = top.filter(x => x.r[10]).length; $('jet').textContent = jet ? `In ${jet} of them the oxygen came out of the burner, into fuel gas.` : '';
  $('kinds').replaceChildren(...KIND.slice(0, 3).map(([name, c], k) => { const n = top.filter(x => x.r[7] === k).length, d = document.createElement('div'), i = document.createElement('i'); d.className = 'kind'; d.style.setProperty('--c', `var(${c})`); d.append(`${n} ${k === 0 ? 'gas' : k === 1 ? (n === 1 ? 'droplet' : 'droplets') : 'cloth, plastic, wax'}`, i); const show = Math.min(n, 120); for (let j = 0; j < show; j++) { const b = document.createElement('b'); i.append(b); } return d; }));
  map.setAttribute('aria-label', `Oxygen against pressure for 1,009 tests. ${top.length} are near ${p} kilopascals and ${o} percent oxygen. NASA's tables list no pressure for tests of cloth, plastic and wax; their highest starting oxygen is 22.2 percent.`);
  document.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === p && +b.dataset.o === o));
  if (ring) paint(); shown = 10; list(); try { history.replaceState(null, '', `?kpa=${p}&o2=${o}${location.hash}`); } catch { /* some browsers limit how often a page may do this; the link catches up at the next step */ }
}
const pickAir = () => { if (only) show($('pick').children[0]); pick(); };
kpa.oninput = o2.oninput = pickAir; keepOnSwipe(kpa, pickAir); keepOnSwipe(o2, pickAir); document.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { kpa.value = b.dataset.p; o2.value = b.dataset.o; pickAir(); }; });

/* ---------- every test ---------- */
const HEAD = [...document.querySelectorAll('th')].map(t => t.textContent), nil = () => { const s = document.createElement('span'); s.className = 'nil'; s.textContent = 'Not listed'; return s; };
function list() {
  const f = $('find').value.trim().toLowerCase(), seen = new Set(order), ids = [...order, ...T.keys().filter(i => !seen.has(i))].filter(i => (!only || only.includes(i)) && (!onlyNear || near.has(i)) && (kind === null || T[i][7] === kind) && (!f || `${T[i][3]} ${T[i][4] ?? ''} ${plain(T[i][4])} ${KIND[T[i][7]][0]}`.toLowerCase().includes(f)));
  $('rows').replaceChildren(...ids.slice(0, shown).map(i => { const r = T[i], tr = document.createElement('tr'); tr.setAttribute('role', 'row'); tr.style.setProperty('--c', near.has(i) ? 'var(--moon)' : `var(${KIND[r[7]][1]})`); const a = document.createElement('a'); a.href = r[6]; a.textContent = r[3];
    for (const [j, [v, c]] of [[a], [plain(r[4]) || null], [r[11] ? r[11] : r[2] === null ? null : r[2].toFixed(1) + '%' + (r[10] ? ' in the jet' : ''), 'r'], [r[12] ? r[12] : r[1] === null ? null : r[1].toFixed(1) + ' kPa', 'r'], [SAID[r[8]]], [r[9] === null ? r[13] || null : r[9] + ' s', 'r']].entries()) { const td = document.createElement('td'); td.setAttribute('role', 'cell'); td.dataset.l = HEAD[j]; if (c) td.className = c; td.append(v ?? nil()); tr.append(td); } return tr; }));
  $('more').hidden = ids.length <= shown; if (!ids.length) { const tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = 6; td.textContent = f ? 'No test matches.' : 'No test lists air near this.'; tr.append(td); $('rows').append(tr); }
}
const show = (b, ids = null) => { only = ids; kind = b.kind; onlyNear = b.near; shown = 10; for (const x of $('pick').children) x.setAttribute('aria-pressed', x === b); list(); };
for (const [name, k, n] of [['Near this air, closest first', null, true], ['All', null, false], ...KIND.map(([n], k) => [n, k, false])]) { const b = document.createElement('button'); b.textContent = name; b.kind = k; b.near = n; b.setAttribute('aria-pressed', n); b.onclick = () => show(b); $('pick').append(b); }
$('find').oninput = () => show($('pick').children[1]); $('more').onclick = () => { shown += 200; list(); };
$('paper').href = window.PAPER.url; pick(); draw(); new ResizeObserver(draw).observe(map); window.__d = { T };
