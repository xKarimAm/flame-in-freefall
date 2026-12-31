// THROWAWAY PROTOTYPE, draft 2. The flame stays at the centre of the world and the places change around it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeFlame } from './js/flame.js';
import { makeDots, CX, CY } from './js/dots.js';
import { air } from './js/air.js';
import { baked, wear, light, glb, hdr, earth, stars, clampLight, scales } from './js/world.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 761, K = 4; // K: scene units per metre indoors
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), powerPreference: 'high-performance' }); }
catch { air({ T: window.TESTS, near: { array: new Float32Array(window.TESTS.length) } }, true); throw new Error('No WebGL here: the words, numbers and sliders still work.'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020306);
const cam = new THREE.PerspectiveCamera(32, 1, .05, 2000);

/* ---------- state: only the scroll timeline writes it ---------- */
const EARTH = 0, APOLLO = 1, ORBIT = 2, RACK = 3, GLOVE = 4, CYGNUS = 5, FIELD = 6, MOON = 7;
const s = { set: EARTH, L: 1, x: 0, y: .75, z: 17, lx: 0, ly: .75, lz: 0, fov: 32, side: 1, fs: 1.32, fg: 1, fx: 0, fy: 0, fz: 0, w0: 1, w1: 0, w2: 0, w3: 0, lid: 0, r0: 0, r1: 0, r3: 0, field: 0, chart: 0, live: 0, hull: 0, iss: 0, ring: 0, sun: .3, dark: 0, last: 0 };

/* ---------- flame, its light, tests ---------- */
const flame = makeFlame(small ? 44 : 84); scene.add(flame.mesh);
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
const ready = [];
const place = (set, file, k, parts, env) => { const q = Promise.all([glb(file), env ? hdr(env) : null, scales]).then(([g, e, sc]) => { wear(g, Object.fromEntries(Object.entries(parts).map(([n, o]) => [n, baked(n, sc[n], e, o)]))); g.scale.setScalar(k); sets[set].add(g); return g; }).catch(e => console.warn('not built yet:', file, e.message)); ready.push(q); return q; };
place(APOLLO, 'apollo.glb', 1, { capsule: { grain: 9 }, ground: { grain: 9 } }, 'probe_pad.hdr');
place(RACK, 'rack.glb', K, { main: {}, aisle: {}, lid: { moving: true } }, 'probe_rack.hdr').then(g => { const l = g?.getObjectByName('lid'); if (!l) return; const p = new THREE.Group(); p.position.set(-.33, 0, .20); l.parent.add(p); p.add(l); l.position.sub(p.position); anim.lid = p; });
place(GLOVE, 'glove.glb', K, { box: {}, aisle2: {} }, 'probe_glove.hdr');
place(CYGNUS, 'cygnus.glb', 1, { hull: { moving: true, cut: true, grain: 6 }, wing: { moving: true, grain: 6 }, bay: { grain: 8 } }, 'probe_space.hdr').then(g => g?.traverse(o => { o.castShadow = o.receiveShadow = true; }));
place(MOON, 'moon.glb', 1, { land: { grain: 5 }, far: { grain: .8 }, hab: { grain: 9 } }, null);
// the seat with nobody's flame in it
const ring = new THREE.Group(); for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(.62, .022, 8, 8, Math.PI / 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .82, .13).multiplyScalar(1.7), transparent: true })); d.rotation.z = i * Math.PI / 9; ring.add(d); } ring.position.set(0, 0, .5); sets[MOON].add(ring);
ready.push(glb('iss.glb').then(g => { const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), p = new THREE.Group(); g.position.sub(c); p.add(g); p.scale.setScalar(.21); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.onBeforeCompile = q => clampLight(q, .85, .75); } }); sets[ORBIT].add(p); anim.iss = p; }));

/* ---------- picture finish: glow, tone, grain ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .42, .72, .9);
const finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, ph: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,ph;
  void main(){ vec2 d=u-.5; float r=dot(d,d); vec3 c=vec3(texture2D(tDiffuse,u+d*r*.006).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*r*.006).b); c*=1.-r*.62; float tx=mix(smoothstep(.62,.12,u.x)*smoothstep(.95,.35,u.y),smoothstep(.62,.30,u.y),ph); c*=1.-.62*tx-.45*smoothstep(.88,1.,u.y)*(1.-tx); float g=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5; c+=g*.022*(1.-c*.6); gl_FragColor=vec4(c,1.); }` });
composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(finish);

/* ---------- the fall. Whole numbers are the sections; the cut between two places hides in the dark at .7 ---------- */
gsap.registerPlugin(ScrollTrigger);
const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: .6 }, scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: still ? true : .9 } });
const cut = (at, set, before, from, to, len = .62) => { tl.to(s, { L: 0, ...before, duration: .26, ease: 'power2.in' }, at - .28).set(s, { set, ...from }, at).to(s, { L: 1, duration: .4, ease: 'power2.out' }, at + .01).to(s, { ...to, duration: len, ease: 'power3.out' }, at + .005); };
// 0 -> 1 Apollo: pull back, the flame is inside the closed cabin
cut(.68, APOLLO, { z: 12 }, { x: 5, y: 1.2, z: 15, lx: 0, ly: -.3 }, { x: 2.6, y: .4, z: 21, fs: .62, fg: 1.1, sun: 0 });
// 1 -> 2 let go: the ground is gone, the flame turns round over the Earth
cut(1.62, ORBIT, { z: 13, x: .5 }, { x: -3, y: 2.2, z: 13, ly: 0, fg: 1, fs: 1.1 }, { x: 0, y: .5, z: 15, fs: 1.45, sun: 3.2 }, .5);
tl.to(s, { w0: 0, w1: 1, duration: .34 }, 1.74).to(s, { iss: 1, duration: 1.05, ease: 'none' }, 1.62);
// 2 -> 3 through the station to the rack
cut(2.68, RACK, { z: 6.5, fs: 1.3 }, { x: 1.4, y: .7, z: 15.5, fs: .3, fg: 1 }, { x: .5, y: .35, z: 9, fs: .39, sun: 0 }, .5);
tl.to(s, { lid: 1, duration: .26, ease: 'power2.inOut' }, 2.86).to(s, { r0: 1, duration: .42, ease: 'none' }, 3.02);
// 3 -> 4 glovebox
cut(3.7, GLOVE, { z: 3.4, x: 0, y: 0 }, { x: -2.4, y: 1, z: 11.5, fs: .3 }, { x: .5, y: .35, z: 7.2, fs: .42, w1: 0, w2: 1 }, .42);
tl.to(s, { r1: 1, duration: .4, ease: 'none' }, 3.92);
// 4 -> 5 cargo ship over the night side
cut(4.7, CYGNUS, { z: 3.4, x: 0, y: 0 }, { x: 13, y: 5, z: 33, fs: .7, w1: 0, w2: 0, w3: 1 }, { x: 5.5, y: 1.8, z: 23, fs: .66, w2: 0, w3: 1, sun: 2.6 }, .5);
tl.to(s, { hull: 1, duration: .3 }, 4.9).to(s, { r3: 1, duration: .3, ease: 'none' }, 5.04);
// 5 -> 6 every test at once
tl.to(s, { L: 0, z: 26, fg: 0, duration: .3, ease: 'power2.in' }, 5.36).set(s, { set: FIELD, w3: 0 }, 5.68).to(s, { L: 1, duration: .3 }, 5.69).to(s, { field: 1, duration: .62, ease: 'power2.inOut' }, 5.4).to(s, { x: 0, y: 2.6, z: 21, ly: 0, side: .62, sun: 0, duration: .6, ease: 'power2.out' }, 5.67);
// the lights go out: first every test without a full air record, then all but the ones near Moon-base air
tl.to(s, { dark: 1, duration: .3, ease: 'none' }, 5.98).to(s, { last: 1, duration: .24, ease: 'none' }, 7.16);
// 6 -> 7 the chart, 7 -> 8 the Moon
tl.to(s, { chart: 1, side: 1, x: 0, y: 0, z: 21, duration: .52 }, 6.42).to(s, { live: 1, duration: .14 }, 6.86).to(s, { live: 0, duration: .1 }, 7.5);
cut(7.66, MOON, { z: 24 }, { x: -9, y: .6, z: 14, ly: .6, side: .9 }, { x: -3.5, y: 1.3, z: 17, ly: .9, sun: 0 }, .34);
tl.to(s, { ring: 1, duration: .1 }, 7.86); tl.to({}, { duration: .001 }, 7.999);

/* ---------- live control and labels ---------- */
const kpa = document.getElementById('kpa'), o2 = document.getElementById('o2'); air(dots, still);
const axes = document.getElementById('axes'), labels = [...(small ? [100, 200, 300] : [100, 200, 300]).map(v => [v + ' kPa', v, small ? 5 : 1]), ...[21, 40, 60, 80, 100].map(v => [v + '%', -14, v])].map(([t, x, y]) => { const e = document.createElement('span'); e.textContent = t; e.className = ''; axes.append(e); return { e, x, y }; });
const v3 = new THREE.Vector3(), copies = [...document.querySelectorAll('.copy')], ptr = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } });
let W, H, phone;
function size() { W = innerWidth; H = innerHeight; phone = W < 761; renderer.setSize(W, H, false); composer.setSize(W, H); cam.aspect = W / H; dots.U.sc.value.set(phone ? 3.2 : Math.min(5.2, 3.1 * W / H), phone ? 2.35 : 4.1); dots.U.k.value = phone ? .8 : 1; dots.U.ph.value = finish.uniforms.ph.value = +phone; mark.children[0].scale.set(25 / 160 * dots.U.sc.value.x, 5 / 45 * dots.U.sc.value.y, 1); }
addEventListener('resize', size); size();

const GOLD = new THREE.Color(1, .47, .15), BLUE = new THREE.Color(.16, .42, 1), col = new THREE.Color(), SUN = { [EARTH]: [-6, 9, 8], [APOLLO]: [-10, 7, -4], [ORBIT]: [-.62, .30, .42], [CYGNUS]: [-.62, .48, .62], [FIELD]: [1, .1, -.5], [MOON]: [-20, 5, 4] };
// A slow graphics card gets fewer pixels instead of fewer frames. Checked every two seconds, never sharpened again.
let ratio = renderer.getPixelRatio(), since = 0, count = 0; document.addEventListener('visibilitychange', () => { since = 0; });
function ease(ms) { if (!since) { since = ms; count = 0; return; } count++; if (ms - since < 2000) return; const avg = (ms - since) / count; since = 0; if (avg > 28 && ratio > .5) { ratio = Math.max(.5, ratio * .75); renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); } }
function frame(ms) {
  ease(ms);
  const t = still ? 2 : ms / 1000, on = +!still, f = flame.U, blue = s.w1 + s.w2 + s.w3, space = s.set === ORBIT || s.set === CYGNUS || s.set === FIELD;
  sets.forEach((g, i) => { g.visible = i === s.set; });
  f.t.value = dots.U.t.value = t; f.w.value.set(s.w0, s.w1, s.w2, s.w3); const flick = 1 + on * s.w0 * (.10 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .06 * Math.sin(t * 23)); f.gain.value = s.fg * flick;
  const bob = Math.sin(t * .8) * .035 * blue * on; flame.mesh.position.set(s.fx, s.fy + bob, s.fz); flame.mesh.scale.setScalar(s.fs); const seen = s.set === RACK ? Math.min(1, s.lid * 2.2) : 1; flame.mesh.material.side = s.set === APOLLO || s.set === RACK ? THREE.BackSide : THREE.FrontSide; f.gain.value *= seen; flame.mesh.visible = s.fg * seen > .01 && s.set !== FIELD && s.set !== MOON;
  col.copy(GOLD).lerp(BLUE, Math.min(1, blue)); lamp.color.copy(col); lamp.position.set(s.fx, s.fy + .45 * s.fs * s.w0, s.fz); lamp.intensity = flame.mesh.visible ? s.fg * flick * (s.set === EARTH ? 14 : 5) : 0;
  light.flame.value.copy(col).multiplyScalar(s.set === MOON ? 1 : s.fg * flick * seen * ({ [RACK]: 1.5, [GLOVE]: 1.6, [CYGNUS]: 1.2, [APOLLO]: 1 }[s.set] ?? 1)); if (s.set === MOON) light.flame.value.setRGB(1, .84, .62);
  const st = { [APOLLO]: .8, [RACK]: .5, [GLOVE]: .55, [CYGNUS]: .5, [MOON]: 1.9 }[s.set] ?? 0; light.station.value.setRGB(.93, .96, 1).multiplyScalar(st * s.L); light.env.value = ({ [APOLLO]: .8, [RACK]: .7, [GLOVE]: .6, [CYGNUS]: 1 }[s.set] ?? 0) * s.L; light.glow.value = 2.2 * s.L; if (s.set === MOON) light.flame.value.multiplyScalar(s.L);
  const sp = SUN[s.set] ?? [1, 1, 1]; v3.set(...sp); if (space) v3.normalize(); sun.position.copy(space ? v3.clone().multiplyScalar(50) : v3); sun.intensity = s.sun * s.L; fill.intensity = (space ? .34 : 0) * s.L;
  globe.g.visible = space || (s.set === MOON && !phone); globe.U.L.value = s.L * (s.set === FIELD ? .5 : 1); globe.U.t.value = t; sky.visible = space || s.set === MOON; sky.material.uniforms.L.value = s.L * (s.set === MOON ? .55 : 1);
  if (s.set === MOON) { globe.g.scale.setScalar(.055); globe.g.position.set(34, 27, -120); globe.g.rotation.set(.3, 1.9, .2); globe.U.sun.value.set(-1, .12, .35).normalize(); }
  else { globe.g.scale.setScalar(1); globe.g.rotation.set(.62, (s.set === CYGNUS ? 2.6 : s.set === FIELD ? 4.4 : 1.15) + t * .004, .2); globe.g.position.set(s.set === FIELD ? -10 : 20, s.set === FIELD ? -139 : -131, -46); globe.U.sun.value.set(...(s.set === CYGNUS ? [-.86, .02, -.5] : s.set === FIELD ? [.5, -.25, -.83] : [-.55, .42, .35])).normalize(); }
  if (anim.lid) anim.lid.rotation.y = -s.lid * 1.65;
  if (anim.iss) { anim.iss.position.set(9 - 5 * s.iss, 5.4 - 2.2 * s.iss, -34 + 14 * s.iss); anim.iss.rotation.set(.5, -.7 + s.iss * .5 + t * .01, .16); }
  light.cut.value = s.hull; ring.children.forEach((d, i) => { d.material.opacity = Math.min(1, Math.max(0, s.ring * 3 - i / 9)); }); ring.rotation.z = -t * .06;
  const far = phone ? 1.42 : 1, sw = on * (space ? 1 : .5); ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05;
  const calm = 1 - s.chart * .9; cam.fov = s.fov; cam.position.set((s.x + (Math.sin(t * .17) * .3 * sw + ptr.sx * 1.1 * on) * calm), s.y + (Math.cos(t * .13) * .16 * sw - ptr.sy * .7 * on) * calm, s.z * far); cam.lookAt(s.lx, s.ly, s.lz);
  cam.setViewOffset(W, H, phone ? 0 : -W * .19 * s.side, phone ? H * .2 : 0, W, H); sky.position.copy(cam.position);
  dots.U.reveal.value.set(s.r0, s.r1, s.r1, s.r3); dots.U.set.value = s.set; dots.U.field.value = s.field; dots.U.chart.value = s.chart; dots.U.live.value = s.live; dots.U.dark.value = s.dark; dots.U.last.value = s.last; dots.mesh.visible = s.set >= RACK && s.set !== MOON;
  const mx = CX(+kpa.value) * dots.U.sc.value.x, my = CY(+o2.value) * dots.U.sc.value.y; mark.position.set(mx, my, .9); gold.opacity = s.live; mark.visible = s.live > .01;
  axes.style.opacity = s.live; if (s.live > .01) for (const l of labels) { v3.set(l.x === null ? mx : CX(l.x) * dots.U.sc.value.x, l.y === null ? my : CY(l.y) * dots.U.sc.value.y, 0).project(cam); l.e.style.left = Math.max(26, (v3.x + 1) / 2 * W) + 'px'; l.e.style.top = (1 - v3.y) / 2 * H + 'px'; }
  for (const c of copies) c.style.opacity = Math.max(0, 1 + c.getBoundingClientRect().top / (H * .22));
  finish.uniforms.t.value = on * (ms % 1000) / 1000; composer.render();
}
renderer.setAnimationLoop(frame);
window.__p = { s, tl, renderer, cam, anim, light, ready: Promise.allSettled(ready), THREE };
window.__p.ready.then(() => { window.__p.loaded = true; });
