// The live control: the distance rule in contracts/DISTANCE.md.
export function nearest(T, p, o, n = 10) { return T.map((r, i) => ({ i, r })).filter(({ r }) => r[1] !== null && r[2] !== null).map(x => ({ ...x, d: Math.hypot((x.r[1] - p) / 25, (x.r[2] - o) / 5) })).sort((a, b) => a.d - b.d || (a.r[3] < b.r[3] ? -1 : 1)).slice(0, n); }
export function air(dots, still) {
  const $ = i => document.getElementById(i), kpa = $('kpa'), o2 = $('o2'), T = dots.T;
  const pick = () => { const p = +kpa.value, o = +o2.value; $('kpaO').textContent = p.toFixed(1) + ' kPa'; $('o2O').textContent = o.toFixed(1) + '%'; const all = nearest(T, p, o, T.length), top = all.filter(x => x.d <= 1); dots.near.array.fill(0); top.forEach(x => { dots.near.array[x.i] = 1; }); dots.near.needsUpdate = true;
    const k = c => top.filter(x => x.r[7] === c).length || 'no', n = $('near'), v = top.length.toLocaleString('en-US'); if (n.textContent !== v) n.textContent = v;
    const a = document.createElement('a'); a.href = all[0].r[6]; a.textContent = all[0].r[3]; $('answer').replaceChildren(top.length ? `${k(0)} gas tests, ${k(1)} fuel drops, no cloth or plastic. ` : 'No test lists air like this. ', 'The nearest is ', a, '.');
    document.querySelectorAll('[data-data]').forEach(l => { l.href = `data.html?kpa=${p}&o2=${o}`; }); };
  kpa.oninput = o2.oninput = pick; document.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const v = { p: +kpa.value, o: +o2.value }; gsap.to(v, { p: +b.dataset.p, o: +b.dataset.o, duration: still ? 0 : .7, ease: 'power2.out', onUpdate() { kpa.value = v.p; o2.value = v.o; pick(); } }); }; }); pick();
}
