// The data screen: one air, the tests near it, and every test behind it.
import { nearest, keepOnSwipe } from './js/air.js';
const $ = i => document.getElementById(i), T = window.TESTS, kpa = $('kpa'), o2 = $('o2'), q = new URLSearchParams(location.search), num = n => n.toLocaleString('en-US');
const KIND = [['Gas', '--gas'], ['Droplets', '--gas'], ['Cloth, plastic, wax', '--solid'], ['Smoke', '--soft'], ['Checks', '--soft']];
const SAID = { 'self-extinguished': 'Went out by itself', extinction: 'Went out, fuel left', 'flow-terminated': 'Still burning when stopped', disruption: 'Droplet was disrupted', completion: 'Burned to the end', burned: 'Burned', 'no-ignition': 'No hot flame started', unclear: 'NASA’s row is unclear' };
for (const [k, el] of [['kpa', kpa], ['o2', o2]]) { const v = parseFloat(q.get(k)); if (Number.isFinite(v)) el.value = Math.min(+el.max, Math.max(+el.min, v)); }
// Plain names for the codes NASA's tables use. The search finds both.
const PLAIN = [[/^\[\.60\]\/\[\.40\] C12H26\/iso-dodecane$/, '60% dodecane, 40% isododecane'], [/^\[\.75\]\/\[\.25\] C12H26\/iso-dodecane$/, '75% dodecane, 25% isododecane'], [/^C12H26$/, 'Dodecane'], [/^C2H4$/, 'Ethylene'], [/^C3H8$/, 'Propane'], [/\bpmma\b/i, 'acrylic (PMMA)']];
const plain = f => { const n = PLAIN.reduce((s, [a, b]) => s.replace(a, b), (f ?? '').trim().replace(/\s+/g, ' ').replace(/(\d) %/, '$1%')); return n && n[0].toUpperCase() + n.slice(1); };
// The table: what is filtered and how it is sorted. The address keeps the same words.
const KEY = ['gas', 'droplets', 'solid', 'smoke', 'checks'], ROOM = { rack: ['Combustion rack', [0]], glovebox: ['Glovebox', [1, 2]], ship: ['Cargo ship', [3]] };
const SORT = { test: ['by test number', 'by test number, last first'], fuel: ['by fuel, A to Z', 'by fuel, Z to A'], o2: ['least oxygen first', 'most oxygen first'], kpa: ['lowest pressure first', 'highest pressure first'], out: ['by outcome, A to Z', 'by outcome, Z to A'], burn: ['shortest burn first', 'longest burn first'] }; // [up, down]
const words = s => SORT[s.replace('-', '')][+(s[0] === '-')];
const one = (k, ok) => ok(q.get(k)) ? q.get(k) : '';
const S = { near: q.get('near') === '1', kind: one('kind', v => KEY.includes(v)), out: one('out', v => v === 'unknown' || Object.hasOwn(SAID, v)), where: one('where', v => Object.hasOwn(ROOM, v)), sort: one('sort', v => /^-?(test|fuel|o2|kpa|out|burn)$/.test(v)) };
let only = null, near = new Set, order = [], shown = 25, later = 0;
$('find').value = q.get('q') ?? '';

/* ---------- map ---------- */
const NS = 'http://www.w3.org/2000/svg', map = $('map'), el = (n, a, p = map, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; p.append(e); return e; };
const cells = new Map; for (const [i, r] of T.entries()) if (r[2] !== null) { const k = r[1] + '|' + r[2] + '|' + (r[7] === 2); cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]); }
const tapped = q.get('dot') && [...cells.values()].find(ids => ids.some(i => T[i][3] === q.get('dot'))); if (tapped) only = new Set(tapped);
let X, Y, X0, dots = [], ring, cross, tag;
function draw() {
  map.replaceChildren(); const w = map.clientWidth, h = map.clientHeight, m = { l: 44, r: 14, t: 26, b: 62 }, strip = w < 600 ? 46 : 92, x0 = X0 = m.l + strip + 26;
  X = v => x0 + v / 345 * (w - x0 - m.r); Y = v => h - m.b - (v - 8) / 94 * (h - m.b - m.t); map.setAttribute('viewBox', `0 0 ${w} ${h}`);
  for (const v of [21, 40, 60, 80, 100]) { el('line', { class: 'grid', x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v) }); el('text', { x: m.l - 8, y: Y(v) + 5, 'text-anchor': 'end' }, map, v + '%'); }
  for (const v of w < 300 ? [100, 300] : [100, 200, 300]) el('text', { x: X(v), y: h - 36, 'text-anchor': 'middle' }, map, v + ' kPa');
  el('text', { x: m.l + strip / 2, y: h - 36, 'text-anchor': 'middle' }, map, 'Not listed'); el('text', { class: 'big', x: m.l, y: 14 }, map, 'Oxygen'); el('text', { class: 'big', x: w - m.r, y: h - 10, 'text-anchor': 'end' }, map, 'Pressure');
  dots = []; const pile = {};
  for (const ids of [...cells.values()].sort((a, b) => b.length - a.length)) { const r = T[ids[0]], solid = r[7] === 2; let x, rad = 2.6 * Math.sqrt(1 + Math.log2(ids.length));
    if (r[1] === null) { const row = Math.round(r[2] * 2.5); pile[row] = (pile[row] ?? -1) + 1; const k = pile[row]; x = m.l + strip / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9; } else x = X(r[1]);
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
let from = null, began, up, held = false; map.onpointerdown = e => { from = began = e.clientX; held = e.pointerType === 'mouse'; map.setPointerCapture(e.pointerId); if (held) drag(e); };
map.onpointermove = e => { if (from !== null && (held ||= Math.abs(e.clientX - from) > 8)) drag(e); }; map.onpointerup = e => { from = null; up = e; }; map.onpointercancel = () => { from = null; }; map.onclick = e => {
  e = up ?? e; // a click's own position is rounded, and a tap's can be a few pixels off
  const b = map.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (x >= X0) { drag(e); return; }
  if (began - b.left >= X0) return; // the end of a drag that left the plot is not a tap on a dot
  // the dot under the pointer, as dots overlap; otherwise the nearest
  const hit = document.elementFromPoint(e.clientX, e.clientY), col = dots.filter(d => d.x < X0), d = col.find(d => d.c === hit) ?? col.sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0]; if (Math.hypot(d.x - x, d.y - y) < 24) jump(d.ids); // no pressure, so no ring: list what is there
};

/* ---------- the chosen air ---------- */
function pick() {
  const p = +kpa.value, o = +o2.value; $('kpaO').textContent = p.toFixed(1) + ' kPa'; $('o2O').textContent = o.toFixed(1) + '%';
  const all = nearest(T, p, o, T.length), top = all.filter(x => x.d <= 1), n = top.length; near = new Set(top.map(x => x.i)); order = all.map(x => x.i); order.push(...[...T.keys()].filter(i => T[i][1] === null || T[i][2] === null));
  $('n').textContent = num(n); $('nw').textContent = `${n === 1 ? 'test' : 'tests'} near this air`; const jet = top.filter(x => x.r[10]).length; $('jet').textContent = jet ? `In ${n === 1 ? 'this test' : `${jet} of them`} the oxygen came out of the burner, into fuel gas.` : '';
  const [gas, drop, solid] = [0, 1, 2].map(k => top.filter(x => x.r[7] === k).length); $('kinds').textContent = `${gas} gas, ${drop} ${drop === 1 ? 'droplet' : 'droplets'}, ${solid} cloth, plastic or wax.`;
  $('these').hidden = !n; $('these').textContent = n === 1 ? 'List this test' : `List these ${num(n)}`;
  map.setAttribute('aria-label', `Oxygen against pressure for 1,009 tests. ${n} ${n === 1 ? 'is' : 'are'} near ${p} kilopascals and ${o} percent oxygen. NASA's tables list no pressure for tests of cloth, plastic and wax; their highest starting oxygen is 22.2 percent.`);
  document.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === p && +b.dataset.o === o));
  nearCount();
  if (ring) paint();
}
// A dragged slider fires faster than a slow device can rebuild the rows, so they follow once it rests. The number and map stay live.
const pickAir = () => { only = null; shown = 25; pick(); clearTimeout(later); later = setTimeout(list, 120); };
kpa.oninput = o2.oninput = pickAir; keepOnSwipe(kpa, pickAir); keepOnSwipe(o2, pickAir); document.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { kpa.value = b.dataset.p; o2.value = b.dataset.o; pickAir(); list(); }; });

/* ---------- every test ---------- */
const HEAD = [...document.querySelectorAll('th')].map(t => t.textContent), nil = () => { const s = document.createElement('span'); s.className = 'nil'; s.textContent = 'Not listed'; return s; };
const NAME = T.map(r => plain(r[4])), NAMED = T.map((r, i) => `${r[3]} ${r[4] ?? ''} ${NAME[i]}`.toLowerCase()), HAY = NAMED.map((n, i) => `${n} ${KIND[T[i][7]][0].toLowerCase()}`);
const F = { near: i => !S.near || near.has(i), kind: i => !S.kind || KEY[T[i][7]] === S.kind, out: i => !S.out || T[i][8] === S.out, where: i => !S.where || ROOM[S.where][1].includes(T[i][0]), q: (i, f, hay) => hay[i].includes(f) };
// The tests that pass every filter but `skip`, so each choice can say how many it would give.
// The group name ("Cloth, plastic, wax") is searched only when no test number or fuel name has the typed words, so "wax" means wax.
const passing = skip => { const f = $('find').value.trim().toLowerCase(), hay = NAMED.some(n => n.includes(f)) ? NAMED : HAY, t = Object.keys(F).filter(k => k !== skip); return order.filter(i => (!only || only.has(i)) && t.every(k => F[k](i, f, hay))); };
const nearCount = () => { $('near').textContent = `Near this air ${num(passing('near').filter(i => near.has(i)).length)}`; };
// Sorting: rows with a value, then rows with only words for it, then rows that list nothing, whichever way it runs.
const VAL = { test: i => T[i][3], fuel: i => RANK[i], o2: i => T[i][2], kpa: i => T[i][1], out: i => SAID[T[i][8]] ?? null, burn: i => T[i][9] }, TEXT = { o2: 11, kpa: 12, burn: 13 };
const az = new Intl.Collator('en', { numeric: true }).compare, bare = n => n.replace(/^\d+(\.\d+)?\s*%\s*/, '');
// Fuels are few and tests are many, so the fuels are put in order once. A leading amount does not count.
const FUELS = [...new Set(NAME.filter(Boolean))].sort((a, b) => az(bare(a), bare(b)) || az(a, b)), RANK = NAME.map(n => n ? FUELS.indexOf(n) : null);
function sorted(ids) {
  if (!S.sort) return ids;
  const k = S.sort.replace('-', ''), way = S.sort[0] === '-' ? -1 : 1, val = VAL[k], tier = i => val(i) !== null ? 0 : T[i][TEXT[k]] ? 1 : 2;
  return ids.sort((a, b) => { const t = tier(a); if (t !== tier(b) || t) return t - tier(b); const v = val(a), w = val(b); return way * (typeof v === 'number' ? v - w : az(v, w)); });
}
function row(i) {
  const r = T[i], tr = document.createElement('tr'), a = document.createElement('a'); tr.setAttribute('role', 'row'); tr.style.setProperty('--c', near.has(i) ? 'var(--moon)' : `var(${KIND[r[7]][1]})`); a.href = r[6]; a.textContent = r[3];
  for (const [j, [v, c]] of [[a], [NAME[i] || null], [r[11] ? r[11] : r[2] === null ? null : r[2].toFixed(1) + '%', 'r'], [r[12] ? r[12] : r[1] === null ? null : r[1].toFixed(1) + ' kPa', 'r'], [SAID[r[8]]], [r[9] === null ? r[13] || null : r[9] + ' s', 'r']].entries()) { const td = document.createElement('td'); td.setAttribute('role', 'cell'); td.dataset.l = j === 4 ? 'Outcome' : HEAD[j]; if (c) td.className = c; td.append(v ?? nil()); tr.append(td); }
  if (r[10] && !r[11] && r[2] !== null) { const s = document.createElement('span'); s.className = 'jet'; s.textContent = ' in the jet'; tr.cells[2].append(s); }
  return tr;
}
function empty() {
  const tr = document.createElement('tr'), td = document.createElement('td'), b = document.createElement('button'), was = S.near; td.colSpan = 6; b.textContent = was ? 'Look beyond this air' : 'Clear';
  b.onclick = () => { if (was) S.near = false; else reset(true); change(); $(narrow.matches ? 'open' : 'near').focus({ preventScroll: true }); }; td.append(was ? 'No test near this air matches.' : 'No test matches.', b); tr.append(td); return tr;
}
function list() {
  clearTimeout(later);
  const ids = sorted(passing()), n = ids.length, f = $('find').value.trim();
  $('rows').replaceChildren(...n ? ids.slice(0, shown).map(row) : [empty()]);
  // the line under the toolbar
  const unaired = ids.filter(i => T[i][1] === null || T[i][2] === null).length;
  const how = S.sort ? words(S.sort) : only || unaired === n ? '' : 'closest to this air first' + (unaired ? `, then ${num(unaired)} with no full air record` : '');
  $('count').textContent = [n === T.length ? `${num(n)} tests` : `${num(n)} of ${num(T.length)} tests`, how, only ? 'from the dot you tapped' : ''].filter(Boolean).join(', ');
  $('next').hidden = $('more').hidden = n <= shown; $('less').hidden = $('less2').hidden = shown <= 25 || n <= 25; if (n > shown) $('more').textContent = `Show ${num(Math.min(100, n - shown))} more`;
  // the controls, and how many each choice would give
  $('near').setAttribute('aria-pressed', S.near); nearCount();
  for (const [d, key] of [['kind', i => KEY[T[i][7]]], ['out', i => T[i][8]], ['where', i => Object.keys(ROOM).find(k => ROOM[k][1].includes(T[i][0]))]]) {
    const count = {}; for (const i of passing(d)) { const k = key(i); count[k] = (count[k] ?? 0) + 1; }
    for (const o of [...$(d).options].slice(1)) o.textContent = o.value === S[d] ? o.dataset.name : `${o.dataset.name} (${num(count[o.value] ?? 0)})`;
    $(d).value = S[d]; $(d).classList.toggle('on', !!S[d]);
  }
  $('sort').value = S.sort; $('sort').classList.toggle('on', !!S.sort);
  const active = [S.near, S.kind, S.out, S.where, S.sort, only].filter(Boolean).length;
  $('clear').hidden = !active && !f; $('open').textContent = active ? `Filter and sort (${active})` : 'Filter and sort';
  for (const b of document.querySelectorAll('[data-k]')) { const th = b.closest('th'); if (S.sort.replace('-', '') === b.dataset.k) th.setAttribute('aria-sort', S.sort[0] === '-' ? 'descending' : 'ascending'); else th.removeAttribute('aria-sort'); }
  const u = new URLSearchParams({ kpa: +kpa.value, o2: +o2.value }); for (const [k, v] of Object.entries({ ...S, near: S.near ? 1 : '', q: f, dot: only && T[only.values().next().value][3] })) if (v) u.set(k, v);
  try { if (`?${u}` !== location.search) history.replaceState(null, '', `?${u}${location.hash}`); } catch { /* some browsers limit how often a page may do this; the link catches up at the next step */ }
}
// If the first result is now hidden behind what is stuck, go back up to it.
const change = () => {
  shown = 25; list();
  if ($('rows').getBoundingClientRect().top < Math.max($('stick').getBoundingClientRect().bottom, document.querySelector('header').offsetHeight) + document.querySelector('thead').offsetHeight - 1) $('tests').scrollIntoView({ behavior: 'instant' }); // typing cuts a smooth scroll short
};
const reset = sortToo => { only = null; S.near = false; S.kind = S.out = S.where = ''; if (sortToo) S.sort = ''; $('find').value = ''; };
// From the map down to the table: the tests behind one dot, or the ones near the chosen air.
function jump(ids) { reset(); if (ids) only = new Set(ids); else S.near = true; change(); $('tests').scrollIntoView(); }

const option = (s, value, name) => { const o = new Option(name, value); o.dataset.name = name; $(s).add(o); };
KIND.forEach(([n], k) => option('kind', KEY[k], n)); for (const [k, n] of Object.entries({ ...SAID, unknown: 'Not listed' })) option('out', k, n); for (const [k, [n]] of Object.entries(ROOM)) option('where', k, n);
for (const k in SORT) for (const s of [k, '-' + k]) option('sort', s, words(s)[0].toUpperCase() + words(s).slice(1));
for (const d of ['kind', 'out', 'where', 'sort']) $(d).onchange = () => { S[d] = $(d).value; change(); };
$('near').onclick = () => { S.near = !S.near; change(); };
$('find').oninput = change;
$('clear').onclick = () => { reset(true); change(); $('near').focus(); };
$('these').onclick = () => jump();
// The panel sits where the table starts, so a reader further down is taken to it.
$('open').onclick = () => {
  const t = $('tools'), low = () => $('stick').getBoundingClientRect().bottom;
  if (!(t.classList.contains('open') && t.getBoundingClientRect().bottom < low())) $('open').setAttribute('aria-expanded', t.classList.toggle('open'));
  if (t.classList.contains('open') && t.getBoundingClientRect().top < low() - 1) $('tests').scrollIntoView();
};
// A column: first click A to Z, or highest first for numbers; then the other way; then closest first again.
for (const b of document.querySelectorAll('[data-k]')) b.onclick = () => { const k = b.dataset.k, first = ['o2', 'kpa', 'burn'].includes(k) ? '-' + k : k, other = first === k ? '-' + k : k; S.sort = S.sort === first ? other : S.sort === other ? '' : first; change(); };
$('next').onclick = () => { shown += 100; list(); if ($('next').hidden) $('less').focus({ preventScroll: true }); };
// At the end of the list the reader stays there, on the first row that was added.
$('more').onclick = () => { const was = shown; shown += 100; list(); if ($('more').hidden) $('rows').rows[was].querySelector('a').focus(); };
$('less').onclick = $('less2').onclick = () => { change(); $('next').focus({ preventScroll: true }); $('tests').scrollIntoView(); };
// Back and forward move between links on the page, so the address is brought up to the table again.
addEventListener('popstate', list);

/* ---------- where things sit ---------- */
// On a phone only the search row stays at the top: the heading, the panel and the count line move out of the sticky block.
const narrow = matchMedia('(max-width:760px)'), place = () => {
  if (narrow.matches) { $('stick').before($('every')); $('open').before($('find')); $('stick').after($('tools'), $('status')); }
  else { $('bar').prepend($('every')); $('bar').append($('tools')); $('clear').before($('find')); $('stick').append($('status')); }
};
narrow.onchange = () => { const a = document.activeElement; place(); a.focus({ preventScroll: true }); }; place(); // a moved box loses focus
// The heights of what sticks, so the column heads and jumps land below it.
const heights = new ResizeObserver(() => { const s = document.documentElement.style; s.setProperty('--bar', $('stick').offsetHeight + 'px'); s.setProperty('--th', document.querySelector('thead').offsetHeight + 'px'); });
heights.observe($('stick')); heights.observe(document.querySelector('thead'));
// The link to the part in view.
const PARTS = ['map-top', 'tests', 'read', 'sources'].map($), here = () => {
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2, at = end ? PARTS.at(-1) : PARTS.findLast(s => s.getBoundingClientRect().top <= innerHeight / 3) ?? PARTS[0];
  for (const a of document.querySelectorAll('nav a[href^="#"]')) { if (a.hash === '#' + at.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
};
addEventListener('scroll', here, { passive: true });

$('paper').href = window.PAPER.url; pick(); list(); draw(); here(); new ResizeObserver(draw).observe(map); window.__d = { T };
