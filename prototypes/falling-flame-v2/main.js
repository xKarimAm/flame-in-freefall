// The flame stays at the centre of the world and the places change around it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeFlame, NOISE } from './js/flame.js';
import { makeDots, CX, CY } from './js/dots.js';
import { air } from './js/air.js';
import { baked, wear, light, glb, hdr, earth, stars, clampLight, scales } from './js/world.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio:9/10),(max-width:760px) and (max-aspect-ratio:13/10)'), small = tall.matches, // the same line as in index.html
  K = 4; // K: scene units per metre indoors
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), powerPreference: 'high-performance' }); }
catch { const w = document.getElementById('wait'); w.style.position = 'absolute'; w.textContent = 'This browser can’t draw the pictures. The words, the numbers and the map on the data page still work.'; air({ T: window.TESTS, near: { array: new Float32Array(window.TESTS.length) } }, true); throw new Error('No WebGL here: the words, numbers and sliders still work.'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020306);
const cam = new THREE.PerspectiveCamera(32, 1, .05, 2000);

/* ---------- state: one pose per place, and only the scroll timeline writes them ---------- */
const EARTH = 0, APOLLO = 1, ORBIT = 2, RACK = 3, GLOVE = 4, CYGNUS = 5, FIELD = 6, MOON = 7;
const S = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 17, lx: 0, ly: 0, lz: 0, fov: 32, side: 1, aim: 0, fs: 1, fg: 1, w0: 0, w1: 0, w2: 0, w3: 0, lid: 1, r0: 0, r1: 0, r3: 0, field: 0, chart: 0, live: 0, hull: 1, iss: 0, off: 0, ring: 1, sun: 0, dark: 0, last: 0 }));

/* ---------- flame, its light, tests ---------- */
const flame = makeFlame(small ? 64 : 84); scene.add(flame.mesh);
const lamp = new THREE.PointLight(0xffa050, 40, 0, 2); scene.add(lamp);
const dots = makeDots(window.TESTS); scene.add(dots.mesh);
const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xf0e24a).multiplyScalar(1.6), transparent: true, depthTest: false }), mark = new THREE.Group(); // the ring is the rule itself: 25 kPa wide, 5 oxygen points high
{ const o = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 6, 128), gold), q = new THREE.Mesh(new THREE.CircleGeometry(.06, 24), gold); o.name = 'reach'; mark.add(o, q); mark.children.forEach(m => { m.renderOrder = 7; }); } scene.add(mark);

/* ---------- places ---------- */
const sets = Array.from({ length: 8 }, () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; });
const sun = new THREE.DirectionalLight(0xfff4e6, 0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 }); sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const fill = new THREE.HemisphereLight(0x3f66b8, 0x86aee8, 0); scene.add(fill);
const sky = stars(); scene.add(sky);
const globe = earth(120); scene.add(globe.g);
const lids = [], anim = {};
const here = Array(8).fill(0); here[EARTH] = here[FIELD] = 1; const born = [...here]; // a place that loads late fades in, it never pops in
// One place after another, in story order, so a slow connection has the next scene before the last one.
let queue = Promise.resolve(); const arrived = {}, inTurn = (set, f) => { const q = arrived[set] = queue.then(f).catch(e => console.warn('not loaded:', set, e.message)); queue = q; return q; };
const place = (set, file, k, parts, env) => inTurn(set, () => Promise.all([glb(file), env ? hdr(env) : null, scales]).then(([g, e, sc]) => { wear(g, Object.fromEntries(Object.entries(parts).map(([n, o]) => [n, baked(n, sc[n], e, o)]))); g.scale.setScalar(k); sets[set].add(g); here[set] = 1; return g; }));
place(APOLLO, 'apollo.glb', 1, { capsule: { grain: 9 }, ground: { grain: 9 } }, 'probe_pad.hdr');
inTurn(ORBIT, () => glb('iss.glb').then(g => { const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), p = new THREE.Group(); g.position.sub(c); p.add(g); p.scale.setScalar(.21); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.onBeforeCompile = q => clampLight(q, .85, .75); } }); sets[ORBIT].add(p); anim.iss = p; here[ORBIT] = 1; }));
place(RACK, 'rack.glb', K, { main: {}, aisle: {}, lid: { moving: true } }, 'probe_rack.hdr').then(g => { const l = g?.getObjectByName('lid'); if (!l) return; const p = new THREE.Group(); p.position.set(-.33, 0, .20); l.parent.add(p); p.add(l); l.position.sub(p.position); anim.lid = p; });
place(GLOVE, 'glove.glb', K, { box: {}, aisle2: {} }, 'probe_glove.hdr');
place(CYGNUS, 'cygnus.glb', 1, { hull: { moving: true, cut: true, grain: 6 }, wing: { moving: true, grain: 6 }, bay: { grain: 8 } }, 'probe_space.hdr').then(g => g?.traverse(o => { o.castShadow = o.receiveShadow = true; }));
place(MOON, 'moon.glb', 1, { land: { grain: 5 }, far: { grain: .8 }, hab: { grain: 9 } }, null);
// the seat with nobody's flame in it
const ring = new THREE.Group(); for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(.62, .022, 8, 8, Math.PI / 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .82, .13).multiplyScalar(1.7), transparent: true })); d.rotation.z = i * Math.PI / 9; ring.add(d); } ring.position.set(0, 0, .5); sets[MOON].add(ring);

/* ---------- picture finish: glow, tone, grain ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .42, .72, .9);
const finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, ph: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,ph;
  void main(){ vec2 d=u-.5; float r=dot(d,d); vec3 c=vec3(texture2D(tDiffuse,u+d*r*.006).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*r*.006).b); c*=1.-r*.62; float tx=mix(smoothstep(.62,.12,u.x)*smoothstep(.95,.35,u.y),smoothstep(.62,.30,u.y),ph); c*=1.-.62*tx-.45*smoothstep(.88,1.,u.y)*(1.-tx); float g=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*.022*(1.-c*.6); gl_FragColor=vec4(c,1.); }` });
// Between two places both are drawn, and the new one spreads outward from the flame. Nothing goes black.
class Places extends Pass {
  constructor() { super(); this.needsSwap = false; const o = { type: THREE.HalfFloatType, samples: 4 }; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: this.a.texture }, b: { value: this.b.texture }, m: { value: 0 }, c: { value: new THREE.Vector2() }, r: { value: 1 }, glow: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D a,b;uniform float m,r;uniform vec2 c;uniform vec3 glow;${NOISE}
      void main(){ vec2 d=(u-c)*vec2(r,1.); float l=length(d)/max(1.,r*.72), n=n3(vec3(d*2.6,m*1.5))*.5+n3(vec3(d*6.,m*2.))*.2; float k=smoothstep(0.,1.,(m*2.15-l*.85-n*.3)/1.15); vec3 x=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k); x+=glow*k*(1.-k)*exp(-l*2.2)*.35; gl_FragColor=vec4(x,1.); }` })); }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); }
  render(r, w, out) { const [from, to, m] = now; if (m <= 0 || m >= 1) { pose(m >= 1 ? to : from); r.setRenderTarget(out); r.clear(); r.render(scene, cam); return; }
    const u = this.q.material.uniforms; pose(from); r.setRenderTarget(this.a); r.clear(); r.render(scene, cam); const c = heart.clone(); pose(to); r.setRenderTarget(this.b); r.clear(); r.render(scene, cam); c.lerp(heart, .5); u.c.value.set(c.x, c.y); u.m.value = m; u.r.value = W / H; u.glow.value.copy(col); r.setRenderTarget(out); this.q.render(r); }
}
const places = new Places(); composer.addPass(places); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(finish);

/* ---------- the fall. Whole numbers are the sections. Leaving a place means moving into its flame; arriving means backing out of the same flame, same size, same spot ---------- */
gsap.registerPlugin(ScrollTrigger);
const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: still ? true : 1.1 } });
const LAST = document.querySelectorAll('main>section').length - 1, spans = []; let now = [EARTH, EARTH, 0]; // [from, to, how far]
const stay = (k, first, final, from, to, len = .56) => { Object.assign(S[k], from); spans.push({ k, end: final + .5 }); if (to) tl.to(S[k], { ...to, duration: len }, first - .42); };
const go = (k, v, at, duration, ease) => tl.to(S[k], ease ? { ...v, duration, ease } : { ...v, duration }, at), leave = (k, final, v) => go(k, { x: 0, y: 0, ly: 0, ...v }, final + .28, .42);
stay(EARTH, 0, 1, { y: .75, ly: .75, z: 17, fs: 1.32, w0: 1, sun: .3 }); go(EARTH, { z: 20, y: .4, ly: .4 }, .4, .6); go(EARTH, { r0: 1, r1: 1, r3: 1 }, .5, .6, 'none'); leave(EARTH, 1, { z: 27.5, r0: 0, r1: 0, r3: 0 });
stay(APOLLO, 2, 2, { z: 13, fs: .62, fg: 1.1, w0: 1 }, { x: 2.6, y: .4, z: 21, ly: -.3 }); leave(APOLLO, 2, { z: 11 });
stay(ORBIT, 3, 4, { z: 18, fs: 1, w0: 1, sun: 3.2 }, { y: .5, z: 15, fs: 1.45 }); go(ORBIT, { w0: 0, w1: 1 }, 2.68, .27); go(ORBIT, { iss: 1 }, 2.5, 1.15, 'none'); go(ORBIT, { off: 1, y: 0, z: 12.5, sun: 1.6 }, 3.4, .56); leave(ORBIT, 4, { z: 14.5 });
stay(RACK, 5, 5, { z: 3.9, fs: .39, w1: 1 }, { x: .5, y: .35, z: 9 }); go(RACK, { r0: 1 }, 4.94, .46, 'none'); leave(RACK, 5, { z: 5 });
stay(GLOVE, 6, 6, { z: 5.4, fs: .42, w1: 1, lid: 0 }, { x: .5, y: .35, z: 7.2 }); go(GLOVE, { w1: 0, w2: 1 }, 5.68, .27); go(GLOVE, { r1: 1 }, 5.92, .42, 'none'); leave(GLOVE, 6, { z: 4.6 });
stay(CYGNUS, 7, 7, { z: 7.2, fs: .66, w2: 1, sun: 2.6, r0: 1, r1: 1 }, { x: 5.5, y: 1.8, z: 23 }); go(CYGNUS, { w2: 0, w3: 1 }, 6.68, .27); go(CYGNUS, { r3: 1 }, 7, .32, 'none');
stay(FIELD, 8, 9, { x: 5.5, y: 1.8, z: 23, fg: 0, r0: 1, r1: 1, r3: 1 }); for (const k of [CYGNUS, FIELD]) { go(k, { x: 0, y: 2.6, z: 21, side: .62 }, 7.36, .62); go(k, { field: 1 }, 7.36, .66); }
// the lights go out: first every test without a full air record, then all but the ones near Moon-base air
go(FIELD, { dark: 1 }, 7.98, .3, 'none'); go(FIELD, { chart: 1, side: 1, x: 0, y: 0, z: 21 }, 8.42, .5); go(FIELD, { live: 1 }, 8.84, .16); go(FIELD, { last: 1 }, 9.4, .14, 'none'); go(FIELD, { aim: 1, z: 7 }, 9.44, .4); // only once the sliders have left
stay(MOON, 10, 10, { z: 5.5 }, { x: -3.5, y: 1.3, z: 17, ly: .9, side: .9 }, .42); tl.to({}, { duration: .001 }, LAST - .001);
const where = t => { let i = 0; while (i < spans.length - 1 && t >= spans[i].end + .36) i++; const a = spans[i], b = spans[Math.min(i + 1, spans.length - 1)]; return [a.k, b.k, a === b ? 0 : Math.min(1, Math.max(0, (t - a.end) / .36))]; };

// The words are shifted while they fade, so the browser thinks a focused link is already in view. Bring its scene to the reader instead.
document.addEventListener('focusin', e => { const s = e.target.closest('main>section'); if (s && e.target.matches(':focus-visible') && +e.target.closest('.copy').style.opacity < .9) scrollTo(0, s.offsetTop); });

/* ---------- live control and labels ---------- */
const kpa = document.getElementById('kpa'), o2 = document.getElementById('o2'); air(dots, still);
const axes = document.getElementById('axes'), labels = [...[100, 200, 300].map(v => [v + ' kPa', v, 1, 5]), ...[21, 40, 60, 80, 100].map(v => [v + '%', -14, v])].map(([t, x, y, py]) => { const e = document.createElement('span'); e.textContent = t; axes.append(e); return { e, x, y, wy: y, py }; }); for (const [t, x, y, py] of [['Oxygen', -14, 108, 117], ['Pressure', 312, -5, -8]]) { const e = document.createElement('b'); e.textContent = t; axes.append(e); labels.push({ e, x, y, wy: y, py }); }
const v3 = new THREE.Vector3(), copies = [...document.querySelectorAll('.copy')], ptr = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } });
let W, H, phone, clock = 0; const heart = new THREE.Vector2(.5, .5), h3 = new THREE.Vector3();
// The page is 19 small screens tall, so page.offsetHeight / 19 is the height the words are laid out in, also while a phone's address bar is hidden.
function size() { W = innerWidth; H = innerHeight; phone = tall.matches; for (const l of labels) if (l.py) l.y = phone ? l.py : l.wy; renderer.setSize(W, H, false); composer.setSize(W, H); cam.aspect = W / H; dots.U.sc.value.set(phone ? 3.2 : Math.min(5.2, 3.1 * W / H), phone ? (page.offsetHeight / 19 < 741 ? 1.75 : 2.35) : 4.1); dots.U.k.value = phone ? .8 : 1; dots.U.ph.value = finish.uniforms.ph.value = +phone; mark.children[0].scale.set(25 / 160 * dots.U.sc.value.x, 5 / 45 * dots.U.sc.value.y, 1); }
// Turning a phone or resizing a window keeps the reader in the same scene. The page is measured in screens, so remember the share of it, not the pixels.
const page = document.querySelector('main'); let tallness = page.offsetHeight, share = 0; addEventListener('scroll', () => { if (page.offsetHeight === tallness) share = scrollY / tallness; }, { passive: true });
addEventListener('resize', () => { size(); const h = page.offsetHeight; if (h !== tallness) { const at = share; tallness = h; ScrollTrigger.refresh(); share = at; scrollTo(0, at * h); } }); size();

const GOLD = new THREE.Color(1, .47, .15), BLUE = new THREE.Color(.16, .42, 1), col = new THREE.Color(), SUN = { [EARTH]: [-6, 9, 8], [APOLLO]: [-10, 7, -4], [ORBIT]: [-.62, .30, .42], [CYGNUS]: [-.62, .48, .62], [FIELD]: [1, .1, -.5], [MOON]: [-20, 5, 4] };
// A slow graphics card gets fewer pixels instead of fewer frames. Checked every two seconds, never sharpened again.
let ratio = renderer.getPixelRatio(), since = 0, count = 0; document.addEventListener('visibilitychange', () => { since = 0; });
function ease(ms) { if (!since) { since = ms; count = 0; return; } count++; if (ms - since < 2000) return; const avg = (ms - since) / count; since = 0; if (avg > 28 && ratio > .5) { ratio = Math.max(.5, ratio * .75); renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); } }
function frame(ms) {
  ease(ms); clock = ms; now = where(tl.time()); ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05; here.forEach((h, i) => { born[i] += (h - born[i]) * (still ? 1 : .06); });
  const f = S[FIELD], shown = now[2] >= .5 ? now[1] === FIELD : now[0] === FIELD; const at = now[+(now[2] >= .5)]; wait.hidden = !!here[at]; axes.style.opacity = shown ? f.live * (1 - f.aim) : 0;
  // the words fade and drift a little; they do not ride the scroll
  for (const c of copies) { const q = c.parentElement.getBoundingClientRect(), y = q.top > 0 ? q.top : Math.min(0, q.bottom - H), o = y > 0 ? (.46 * H - y) / (.34 * H) : 1 + y / (.2 * H), k = Math.min(1, Math.max(0, o)); c.style.opacity = k * k * (3 - 2 * k); c.style.transform = still ? '' : `translateY(${(-y * .84).toFixed(1)}px)`; c.style.pointerEvents = k > .5 ? '' : 'none'; }
  finish.uniforms.t.value = on * (ms % 1000) / 1000; composer.render();
}
const on = +!still, wait = document.getElementById('wait');
// puts the camera, the lights and everything that moves where place k wants them
function pose(k) {
  const s = S[k], L = born[k], t = still ? 2 : clock / 1000, f = flame.U, blue = s.w1 + s.w2 + s.w3, space = k === ORBIT || k === CYGNUS || k === FIELD;
  sets.forEach((g, i) => { g.visible = i === k; });
  f.t.value = dots.U.t.value = t; f.w.value.set(s.w0, s.w1, s.w2, s.w3); const flick = 1 + on * s.w0 * (.10 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .06 * Math.sin(t * 23)); f.gain.value = s.fg * flick;
  const bob = Math.sin(t * .8) * .035 * blue * on; flame.mesh.position.set(0, bob, 0); flame.mesh.scale.setScalar(s.fs); flame.mesh.material.side = k === APOLLO || k === RACK ? THREE.BackSide : THREE.FrontSide; flame.mesh.visible = s.fg > .01 && k !== FIELD && k !== MOON;
  col.copy(GOLD).lerp(BLUE, Math.min(1, blue)); lamp.color.copy(col); lamp.position.set(0, .45 * s.fs * s.w0, 0); lamp.intensity = flame.mesh.visible ? s.fg * flick * (k === EARTH ? 14 : 5) : 0;
  light.flame.value.copy(col).multiplyScalar(k === MOON ? 1 : s.fg * flick * ({ [RACK]: 1.5, [GLOVE]: 1.6, [CYGNUS]: 1.2, [APOLLO]: 1 }[k] ?? 1)); if (k === MOON) light.flame.value.setRGB(1, .84, .62).multiplyScalar(L);
  const st = { [APOLLO]: .8, [RACK]: .5, [GLOVE]: .55, [CYGNUS]: .5, [MOON]: 1.9 }[k] ?? 0; light.station.value.setRGB(.93, .96, 1).multiplyScalar(st * L); light.env.value = ({ [APOLLO]: .8, [RACK]: .7, [GLOVE]: .6, [CYGNUS]: 1 }[k] ?? 0) * L; light.glow.value = 2.2 * L;
  const sp = SUN[k] ?? [1, 1, 1]; v3.set(...sp); if (space) v3.normalize().multiplyScalar(50); sun.position.copy(v3); sun.intensity = s.sun * L; fill.intensity = space ? .34 * L : 0;
  globe.g.visible = space || (k === MOON && !phone); globe.U.L.value = L * (k === FIELD ? .5 : 1); globe.U.t.value = t; sky.visible = space || k === MOON; sky.material.uniforms.L.value = L * (k === MOON ? .55 : 1);
  if (k === MOON) { globe.g.scale.setScalar(.055); globe.g.position.set(34, 27, -120); globe.g.rotation.set(.3, 1.9, .2); globe.U.sun.value.set(-1, .12, .35).normalize(); }
  else { globe.g.scale.setScalar(1); globe.g.rotation.set(.62, (k === CYGNUS ? 2.6 : k === FIELD ? 4.4 : 1.15) + t * .004, .2); globe.g.position.set(k === FIELD ? -10 : 20, (k === FIELD ? -139 : -131) - s.off * 7, -46); globe.U.sun.value.set(...(k === CYGNUS ? [-.86, .02, -.5] : k === FIELD ? [.5, -.25, -.83] : [-.55, .42, .35])).normalize(); }
  if (anim.lid) anim.lid.rotation.y = -s.lid * 1.65;
  if (anim.iss) { anim.iss.position.set(9 - 5 * s.iss + s.off * 5, 5.4 - 2.2 * s.iss + s.off * 13, -34 + 14 * s.iss); anim.iss.rotation.set(.5, -.7 + s.iss * .5 + t * .01, .16); }
  light.cut.value = s.hull; ring.children.forEach(d => { d.material.opacity = s.ring; }); ring.rotation.z = -t * .06;
  dots.U.reveal.value.set(s.r0, s.r1, s.r1, s.r3); dots.U.set.value = k === EARTH ? FIELD : k; dots.U.field.value = k === EARTH ? 1 : s.field; dots.U.chart.value = s.chart; dots.U.live.value = s.live; dots.U.dark.value = s.dark; dots.U.last.value = s.last; dots.mesh.visible = k === EARTH ? s.r0 > .001 : k >= RACK && k !== MOON;
  const mx = CX(+kpa.value) * dots.U.sc.value.x, my = CY(+o2.value) * dots.U.sc.value.y; mark.position.set(mx, my, .9); gold.opacity = s.live; mark.visible = k === FIELD && s.live > .01;
  const far = phone ? 1.42 : 1, sw = on * (space ? 1 : .5), calm = 1 - s.chart * .9, ax = s.aim * mx, ay = s.aim * my; cam.fov = s.fov; cam.position.set(ax + s.x + (Math.sin(t * .17) * .3 * sw + ptr.sx * 1.1 * on) * calm, ay + s.y + (Math.cos(t * .13) * .16 * sw - ptr.sy * .7 * on) * calm, s.z * far); cam.lookAt(ax + s.lx, ay + s.ly, s.lz);
  cam.setViewOffset(W, H, phone ? 0 : -W * .19 * s.side, phone ? H * .2 : 0, W, H); cam.updateMatrixWorld(); sky.position.copy(cam.position);
  h3.set(ax, ay, 0).project(cam); heart.set(h3.x * .5 + .5, h3.y * .5 + .5);
  if (k === FIELD && s.live > .01) for (const l of labels) { v3.set(CX(l.x) * dots.U.sc.value.x, CY(l.y) * dots.U.sc.value.y, 0).project(cam); l.e.style.left = Math.max(26, (v3.x + 1) / 2 * W) + 'px'; l.e.style.top = (1 - v3.y) / 2 * H + 'px'; }
}
// Draw every place once, unseen, as soon as it has loaded. Without this the first visit to each place froze the page for up to 0.85 s.
const rest = () => new Promise(r => setTimeout(r, 30));
async function warm() {
  const tiny = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
  for (const k of [APOLLO, ORBIT, RACK, GLOVE, CYGNUS, FIELD, MOON]) { await arrived[k]; const maps = new Set; sets[k].traverse(o => { for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) maps.add(v); if (m.userData.map) maps.add(m.userData.map); } }); if (k === ORBIT) for (const n of ['day', 'night', 'brc']) maps.add(globe.U[n].value);
    for (const m of maps) { await m.image?.decode?.().catch(() => {}); if (m.image) renderer.initTexture(m); await rest(); }
    pose(k); renderer.setRenderTarget(tiny); await renderer.compileAsync(scene, cam).catch(() => {}); await rest(); pose(k); renderer.setRenderTarget(tiny); renderer.render(scene, cam); renderer.setRenderTarget(null); await rest(); }
  tiny.dispose(); window.__p.loaded = true;
}
renderer.setAnimationLoop(frame);
window.__p = { S, tl, renderer, cam, anim, light, where, THREE }; warm();
