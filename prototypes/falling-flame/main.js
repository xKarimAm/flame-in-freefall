// THROWAWAY PROTOTYPE. Decides one thing: does "one flame falls through real places, then becomes 1,883" look good?
import * as THREE from 'three';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = window.TESTS, Y = [0, -56, -102, -150, -206, -262]; // Earth, rack, glovebox, Cygnus, sky, Moon: scrolling down is falling
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080c);
const cam = new THREE.PerspectiveCamera(32, 1, .1, 200);

// one state object, moved only by the scroll timeline
const s = { y: 0, round: 0, size: 1.5, alpha: 1, fx: 0, fz: 0, dist: 17, cx: 0, cy: 0, side: 1, r0: 0, r1: 0, r3: 0, field: 0, chart: 0, live: 0, room: .12, lamp: 1, sx: -6, sy: 9 };

/* ---------- flame ---------- */
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
const flameMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, round: { value: 0 }, alpha: { value: 1 } },
  vertexShader: `varying vec2 p;void main(){p=(uv-.5)*vec2(8.,10.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float t,round,alpha;varying vec2 p;${NOISE}
  void main(){
    float k=1.-round; vec2 q=p; q.y+=.55*k;
    float up=max(q.y,0.);
    q.x+=k*up*(n(vec2(t*1.1,q.y*.55-t*1.6))-.5)*.34;
    float hgt=mix(1.,2.55,k), v=clamp(up/hgt,0.,1.);
    float w=mix(1.,.78,k)*mix(1.,(1.-.55*v)*(1.+.25*v),k);
    float yy=q.y>0.?q.y/hgt:q.y/mix(1.,.82,k);
    float d=length(vec2(q.x/w,yy)); d+=k*.55*v*v*abs(q.x)/w;
    float in1=1.-smoothstep(.9,1.02,d);
    // Earth: soot glows white-gold, blue only at the root
    float body=1.-smoothstep(.25,1.,d); float root=smoothstep(-.75,.75,q.y);
    vec3 gold=mix(vec3(1.,.33,.06),vec3(1.,.86,.62),smoothstep(.05,.75,body))*(.35+1.1*body)*root*in1;
    gold+=vec3(.06,.2,.75)*(1.-root)*in1*.7*smoothstep(.2,.95,d);
    gold+=vec3(1.,.36,.1)*exp(-max(d-1.,0.)*mix(2.6,9.,v))*.16*(1.-in1);
    // freefall: thin blue shell, faint pink heart
    float a=d-.9; float shell=exp(-a*a*(a>0.?95.:55.));
    vec3 blue=vec3(.09,.36,1.)*shell*1.25+vec3(.45,.7,1.)*pow(shell,6.)*.35;
    blue+=mix(vec3(.05,.09,.5),vec3(.95,.45,.66),smoothstep(-.25,.8,q.y))*in1*.42*(1.-smoothstep(.3,.95,d)*.5);
    blue+=vec3(.06,.2,.9)*exp(-max(d-1.,0.)*2.2)*.22*(1.-in1);
    vec3 c=mix(gold,blue,smoothstep(.15,.85,round));
    c*=1.-smoothstep(3.,4.,length(p*vec2(1.,.8)));
    gl_FragColor=vec4(c*alpha,1.);
    #include <colorspace_fragment>
  }` });
const flame = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), flameMat); flame.renderOrder = 5; scene.add(flame);
const lamp = new THREE.PointLight(0xffa050, 60, 60, 1.6); scene.add(lamp);
const sun = new THREE.DirectionalLight(0xcfdcff, .12); sun.position.set(-6, 9, 8); scene.add(sun, sun.target);

/* ---------- spacecraft: drawings, not to scale ---------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .62, metalness: .25, side: THREE.DoubleSide, ...o });
const pale = M(0xd9dde4), mid = M(0x7d8694), dark = M(0x2a2f3a), foil = M(0xc9b48a, { roughness: .4, metalness: .6 }), blueP = M(0x24407c);
const glass = M(0x9fc4ff, { transparent: true, opacity: .1, depthWrite: false, roughness: .1 });
const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), tube = (r, l, o = true, n = 64, a = 0, b = Math.PI * 2) => new THREE.CylinderGeometry(r, r, l, n, 1, o, a, b), ring = (r, k) => new THREE.TorusGeometry(r, k, 14, 72);
const place = i => { const g = new THREE.Group(); g.position.y = Y[i]; scene.add(g); return g; };
const H = Math.PI / 2;

{ // Apollo command module, closed; the flame passes behind it
  const g = place(0); g.position.set(0, -18, 0); g.rotation.y = -.35;
  const pts = [[0, -2.75], [2.6, -2.62], [3.0, -2.35], [3.02, -2.1], [1.02, 1.75], [.8, 2.05], [.72, 2.7], [0, 2.75]].map(p => new THREE.Vector2(...p));
  add(g, new THREE.LatheGeometry(pts, 96), M(0x8a919e, { roughness: .5, metalness: .55 }));
  add(g, new THREE.CylinderGeometry(3.06, 3.02, .16, 96), dark, 0, -2.2);
  const tilt = -.478, on = (y, a, z = 0) => { const R = 3.02 - (y + 2.1) / 3.85 * 2 + z; return [Math.sin(a) * R, y, Math.cos(a) * R]; };
  const door = new THREE.Group(); door.position.set(...on(-.55, .35, .02)); door.rotation.order = 'YXZ'; door.rotation.set(tilt, .35, 0); g.add(door);
  add(door, box(1.15, 1.35, .09), mid); add(door, box(.98, 1.18, .12), M(0x9aa1ae, { metalness: .5 })); add(door, new THREE.CylinderGeometry(.17, .17, .16, 32), dark, 0, .2, 0, H);
  for (const [y, a] of [[-.35, -.55], [-.35, 1.2], [.35, -.15], [.35, .85]]) { const w = new THREE.Group(); w.position.set(...on(y, a, .02)); w.rotation.order = 'YXZ'; w.rotation.set(tilt, a, 0); g.add(w); add(w, box(.42, .34, .08), dark); }
}
{ // Combustion Integrated Rack
  const g = place(1);
  for (const x of [-2.35, 2.35]) add(g, box(.22, 9, 3.2), pale, x, 0, -.6);
  add(g, box(4.9, .22, 3.2), pale, 0, 4.4, -.6); add(g, box(4.9, .22, 3.2), pale, 0, -4.4, -.6); add(g, box(4.7, 8.8, .2), dark, 0, 0, -2.1);
  add(g, tube(1.72, 2.9), mid, 0, .35, -.55, H); add(g, tube(1.6, 2.9), dark, 0, .35, -.55, H); add(g, new THREE.CircleGeometry(1.6, 64), dark, 0, .35, -1.95);
  add(g, ring(1.72, .17), pale, 0, .35, .95); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(g, tube(.075, .2, false, 10), mid, Math.cos(a) * 1.98, .35 + Math.sin(a) * 1.98, .82, H); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .39; add(g, tube(.3, .3, false, 24), pale, Math.cos(a) * 1.5, .35 + Math.sin(a) * 1.5, -.3, 0, 0, a + H); }
  for (const sx of [-1, 1]) add(g, new THREE.CylinderGeometry(.035, .05, 1.1, 12), foil, sx * .95, .35, -.5, 0, 0, H);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { add(g, box(2.05, .82, .5), mid, -1.12 + c * 2.24, -2.55 - r * .98, .7); add(g, box(.9, .08, .1), pale, -1.12 + c * 2.24, -2.4 - r * .98, 1.0); }
  add(g, box(4.3, 1.1, .5), mid, 0, 3.3, .7); for (let i = 0; i < 3; i++) add(g, new THREE.CapsuleGeometry(.2, .55, 8, 20), foil, -1.5 + i * .62, 3.3, 1.05);
  add(g, box(1.5, .6, .06), blueP, 1.15, 3.3, 1.0);
  add(g, box(2.3, 8.6, .16), pale, -3.2, 0, 1.75, 0, 1.15); add(g, box(2.3, 8.6, .16), pale, 3.2, 0, 1.75, 0, -1.15);
}
{ // Microgravity Science Glovebox with a flow duct inside
  const g = place(2);
  add(g, box(6.4, .24, 3.4), pale, 0, 2.2, -.5); add(g, box(6.4, .24, 3.8), pale, 0, -2.0, -.3); add(g, box(6.2, 4.2, .2), M(0xb9c0cb), 0, .1, -2.1);
  for (const x of [-3.1, 3.1]) { add(g, new THREE.RingGeometry(.78, 2.1, 48, 1), pale, x, .1, -.5, 0, H); add(g, ring(.8, .14), mid, x, .1, -.5, 0, H); }
  add(g, box(6.4, .3, .3), mid, 0, 2.2, 1.25); add(g, box(6.4, .3, .3), mid, 0, -2.0, 1.6);
  for (const x of [-1.9, 1.9]) { const a = add(g, new THREE.CapsuleGeometry(.36, 1.7, 8, 24), M(0x4a5261, { roughness: .9 }), x, -1.25, .9, -.95, 0, -x * .22); a.scale.set(1, 1, .9); add(g, ring(.5, .12), mid, x * 1.12, -1.75, 1.75, .5); }
  add(g, box(4.2, 1.7, 1.5), glass, 0, .25, -.5); for (const y of [-.62, 1.12]) for (const z of [-1.25, .25]) add(g, box(4.3, .08, .08), foil, 0, y, z);
  for (const x of [-2.15, 2.15]) for (const z of [-1.25, .25]) add(g, box(.08, 1.8, .08), foil, x, .25, z);
  add(g, new THREE.CylinderGeometry(.09, .09, 1.5, 16), pale, -.55, .25, -.5, 0, 0, H); add(g, tube(.7, .3, false, 32), mid, -2.45, .25, -.5, 0, 0, H);
  add(g, box(6.4, 1.6, 3), mid, 0, 3.2, -.6); add(g, box(2.2, .9, .1), blueP, -1.6, 3.2, .95); for (let i = 0; i < 5; i++) add(g, tube(.12, .16, false, 16), pale, .4 + i * .48, 3.2, .95, H);
  add(g, box(6.4, 1.9, 3), dark, 0, -3.1, -.5);
}
{ // Cygnus, pressurised module cut open, round solar arrays
  const g = place(3); g.rotation.z = -.07;
  add(g, tube(2.9, 7.4, true, 96, .95, Math.PI * 2 - 1.9), pale, .9, 0, 0, 0, 0, H); add(g, tube(2.76, 7.3, true, 96, .95, Math.PI * 2 - 1.9), M(0x596273), .9, 0, 0, 0, 0, H);
  add(g, new THREE.CircleGeometry(2.8, 64), mid, 4.55, 0, 0, 0, H); add(g, new THREE.CylinderGeometry(1.3, 2.85, .9, 48), pale, 5.05, 0, 0, 0, 0, -H);
  add(g, new THREE.CircleGeometry(2.8, 64), mid, -2.8, 0, 0, 0, H); add(g, tube(2.2, 2.6, false, 48), foil, -4.2, 0, 0, 0, 0, H); add(g, new THREE.CylinderGeometry(.35, .85, 1, 32), dark, -5.9, 0, 0, 0, 0, -H);
  for (const y of [1, -1]) { add(g, box(.14, 1.7, .14), pale, -4.2, y * 2.9, 0); add(g, new THREE.CircleGeometry(2.35, 10), M(0x8a6f35, { roughness: .45, metalness: .55 }), -4.2, y * 5.9, 0, 0, .35); add(g, new THREE.RingGeometry(2.3, 2.45, 10), foil, -4.2, y * 5.9, .02, 0, .35); }
  add(g, box(4.4, 2.3, 1.7), glass, .9, 0, -.5); for (const y of [-1.2, 1.2]) for (const z of [-1.35, .35]) add(g, box(4.5, .1, .1), mid, .9, y, z);
  add(g, box(3.2, .05, 1.2), M(0xe6e2d6, { roughness: .95 }), 1.3, 0, -.5); 
  for (const [x, y] of [[3.8, 1.2], [3.8, -.2], [3.8, -1.5], [-2, 1.2], [-2, -.2], [-2, -1.5]]) add(g, new THREE.CapsuleGeometry(.52, .35, 6, 16), M(0xb8b2a2, { roughness: .95 }), x, y, -.9, 0, 0, H);
}
let moonMark, earth;
{ // Moon: habitat cut open, nothing lit
  const g = place(5); const geo = new THREE.PlaneGeometry(150, 90, 180, 110); geo.rotateX(-H);
  const P = geo.attributes.position, cr = Array.from({ length: 46 }, (_, i) => [((i * 47.3) % 130) - 65, ((i * 29.7) % 70) - 42, .7 + (i * 7 % 10) / 3.2]);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); let y = Math.sin(x * .21 + z * .13) * .35 + Math.sin(x * .07 - z * .19) * .7 + Math.max(0, -z - 16) * .09;
    for (const [a, b, r] of cr) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.5 && Math.hypot(a, b) > 8) y += d < 1 ? (d * d - .8) * r * .28 : (1.5 - d) * r * .11; } P.setY(i, y * Math.min(1, Math.hypot(x, z) / 9)); }
  geo.computeVertexNormals(); add(g, geo, M(0x8e8f92, { roughness: 1, metalness: 0 }), 0, -3.1);
  add(g, new THREE.SphereGeometry(4.6, 72, 36, H + .85, Math.PI * 2 - 1.7, 0, H), pale, 0, -3); add(g, new THREE.SphereGeometry(4.4, 72, 36, H + .85, Math.PI * 2 - 1.7, 0, H), dark, 0, -3);
  add(g, new THREE.CylinderGeometry(4.6, 4.8, .35, 72), mid, 0, -3.05); add(g, tube(1.05, 3.2, false, 40), pale, 5.3, -2.1, 0, 0, 0, H); add(g, ring(1.05, .14), mid, 6.9, -2.1, 0, 0, H);
  add(g, new THREE.CylinderGeometry(.55, .7, 1.1, 32), mid, 0, -2.3); add(g, new THREE.CylinderGeometry(.05, .05, .7, 12), pale, 0, -1.45);
  earth = add(g, new THREE.SphereGeometry(1.5, 48, 32), M(0x4f7fc4, { roughness: .9, metalness: 0 }), 5.6, 8.2, -14);
  moonMark = new THREE.Group(); moonMark.position.set(0, -.45, .1); g.add(moonMark);
  for (let i = 0; i < 14; i++) add(moonMark, new THREE.TorusGeometry(.78, .028, 8, 10, .27), new THREE.MeshBasicMaterial({ color: 0xf0e24a, transparent: true }), 0, 0, 0, 0, 0, i / 14 * Math.PI * 2);
}

/* ---------- 1,883 tests, one instance each ---------- */
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const N = T.length, A = { aPlace: 3, aHome: 3, aField: 3, aChart: 3, aInfo: 4 }, arr = {}; for (const k in A) arr[k] = new Float32Array(N * A[k]);
const per = [0, 0, 0, 0], tot = [1029, 720, 117, 17], HOME = [Y[1], Y[2], Y[2], Y[3]];
const CX = v => (v - 170) / 320 * 2, CY = v => (v - 53) / 90 * 2; // chart units, -1..1, scaled in the shader
T.forEach((r, i) => {
  const k = r[0], o = per[k]++ / tot[k], a = rnd() * Math.PI * 2, big = k === 3, R = big ? 4.3 + rnd() * 1.2 : 4.4 + rnd() * 5.2;
  arr.aHome.set([k === 3 ? .9 : 0, HOME[k] + (k === 0 ? .35 : 0), 0], i * 3);
  arr.aPlace.set(big ? [-2.6 + o * 9.6, HOME[k] + 3.6 + rnd() * 1.7, rnd() * 1.5] : [Math.cos(a) * R, HOME[k] + (rnd() - .5) * 12, Math.sin(a) * R * .75 - 1.5], i * 3);
  arr.aField.set([(rnd() - .5) * 34, Y[4] + (rnd() - .5) * 17, (rnd() - .5) * 15 - 2], i * 3);
  { const j = i * 3, P = arr.aPlace, dy = P[j + 1] - HOME[k]; if (!big && P[j + 2] > 0 && Math.abs(P[j]) < 2.6 && Math.abs(dy) < 2.7) P[j + 1] = HOME[k] + (dy < 0 ? -1 : 1) * (2.7 + rnd() * 3.3); }
  const both = r[1] !== null && r[2] !== null, ox = r[1] === null && r[2] !== null;
  arr.aChart.set(both ? [CX(r[1]), CY(r[2]), 0] : ox ? [CX(4), CY(r[2]), 0] : [rnd() * 1.95 - .97, CY(-4) - rnd() * .07, 0], i * 3);
  arr.aInfo.set([o, k, rnd(), both ? 1 : ox ? .5 : .16], i * 4);
});
const cell = {}; T.forEach(r => { const q = r[1] + '|' + r[2]; cell[q] = (cell[q] || 0) + 1; });
const same = new THREE.InstancedBufferAttribute(Float32Array.from(T, r => r[1] === null || r[2] === null ? 1 : Math.sqrt(1 + Math.log2(cell[r[1] + '|' + r[2]]))), 1);
const ig = new THREE.InstancedBufferGeometry(); ig.index = flame.geometry.index; ig.setAttribute('position', new THREE.PlaneGeometry(1, 1).attributes.position); ig.setAttribute('uv', flame.geometry.attributes.uv);
for (const k in A) ig.setAttribute(k, new THREE.InstancedBufferAttribute(arr[k], A[k]));
ig.setAttribute('aGrey', new THREE.InstancedBufferAttribute(Float32Array.from(T, r => r[0] === 2 || /^Pre-test/.test(r[4] ?? '') ? 1 : 0), 1));
const near = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); ig.setAttribute('aNear', near); ig.setAttribute('aSame', same); ig.instanceCount = N;
const U = { t: { value: 0 }, reveal: { value: new THREE.Vector4() }, field: { value: 0 }, chart: { value: 0 }, live: { value: 0 }, sc: { value: new THREE.Vector2(6, 4) }, cy: { value: Y[4] }, k: { value: 1 }, ph: { value: 0 } };
const dots = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: U,
  vertexShader: `attribute vec3 aPlace,aHome,aField,aChart;attribute vec4 aInfo;attribute float aNear,aSame,aGrey;uniform float t,field,chart,live,cy,k,ph;uniform vec4 reveal;uniform vec2 sc;varying vec2 q;varying float b,sm,nr;
  float st(float v,float o){return smoothstep(0.,1.,clamp(v*1.6-o*.6,0.,1.));}
  void main(){ q=(uv-.5)*3.2; int c=int(aInfo.y+.5); float r=c==0?reveal.x:c==1?reveal.y:c==2?reveal.z:reveal.w;
    float on=smoothstep(0.,.12,r*1.12-aInfo.x), f=st(field,aInfo.z), h=st(chart,fract(aInfo.z*7.));
    vec3 p=mix(aHome,aPlace,on); p+=.16*vec3(sin(t*.5+aInfo.z*40.),cos(t*.43+aInfo.z*70.),0.)*(1.-h);
    p=mix(p,aField,f); p=mix(p,vec3(aChart.xy*sc+vec2(0.,cy),aChart.z),h);
    sm=aGrey; nr=aNear*live; b=on*mix(1.,aInfo.w,h)*mix(1.,.7,live*(1.-aNear));
    float size=mix(c==3?.62:.2+.12*aInfo.z,.24+.2*aInfo.z,f); size=mix(size,.15*aSame,h)*(1.+nr*.9)*on*k;
    vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*size*1.6; gl_Position=projectionMatrix*m; vec2 nd=gl_Position.xy/gl_Position.w; float tx=ph>.5?smoothstep(.02,-.14,nd.y):smoothstep(-.08,-.3,nd.x)*smoothstep(.42,.12,nd.y); b*=1.-max(tx*mix(1.,0.,h*(1.-ph)),smoothstep(.86,.92,nd.y)); }`,
  fragmentShader: `varying vec2 q;varying float b,sm,nr;void main(){ float d=length(q); float a=d-.72; float shell=exp(-a*a*22.),core=1.-smoothstep(.1,.8,d);
    vec3 c=vec3(.1,.38,1.)*shell+vec3(.5,.45,.9)*core*.42; c=mix(c,vec3(.42,.43,.47)*exp(-d*d*1.8),sm); c=mix(c,vec3(1.,.9,.3)*(shell+core*.7),nr); gl_FragColor=vec4(c*b*(1.-smoothstep(1.2,1.6,d)),1.);
    #include <colorspace_fragment>
  }` }));
dots.frustumCulled = false; dots.renderOrder = 4; scene.add(dots);
const mark = new THREE.Mesh(new THREE.RingGeometry(.3, .37, 48), new THREE.MeshBasicMaterial({ color: 0xf0e24a, transparent: true, depthTest: false })); mark.renderOrder = 6; scene.add(mark);

/* ---------- the fall ---------- */
gsap.registerPlugin(ScrollTrigger);
const secs = [...document.querySelectorAll('section')];
const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: .62 }, scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: still ? true : .7 } });
tl.to(s, { y: -17.6, size: 2, fz: -5, cy: -.3, dist: 17, room: .16, lamp: 5 }, .36)
  .to(s, { y: -34, size: 1.35, fz: 0, cy: 0, dist: 17, room: .1, lamp: 1, duration: .5 }, 1.36).to(s, { round: 1, duration: .36 }, 1.62)
  .to(s, { y: Y[1] + .35, size: .8, dist: 21, room: .42, lamp: .3, duration: .5 }, 2.36).to(s, { r0: 1, duration: .32, ease: 'none' }, 2.6)
  .to(s, { y: Y[2] + .25, size: .55, dist: 21, room: .42, lamp: .1, duration: .5 }, 3.36).to(s, { r1: 1, duration: .32, ease: 'none' }, 3.6)
  .to(s, { y: Y[3], size: .62, fx: .9, cy: .2, dist: 31, room: .75, lamp: .5, duration: .5 }, 4.36).to(s, { r3: 1, duration: .3, ease: 'none' }, 4.6)
  .to(s, { y: Y[4], size: .25, fx: 0, cy: 0, alpha: 0, dist: 21, room: 0, side: .12, lamp: 0 }, 5.36).to(s, { field: 1, duration: .72 }, 5.26)
  .to(s, { chart: 1, side: 1, duration: .55 }, 6.36).to(s, { live: 1, duration: .15 }, 6.84)
  .to(s, { live: 0, duration: .1 }, 7.36).to(s, { y: Y[5], dist: 23, room: 1.15, cy: .5, sx: -16, sy: 3.2, duration: .6 }, 7.38);
tl.to({}, { duration: .001 }, 8 - .001);

/* ---------- live: the distance rule in contracts/DISTANCE.md ---------- */
const $ = i => document.getElementById(i), kpa = $('kpa'), o2 = $('o2');
const placed = T.map((r, i) => ({ i, p: r[1], o: r[2], id: r[3] })).filter(r => r.p !== null && r.o !== null);
function pick() {
  const p = +kpa.value, o = +o2.value; $('kpaO').textContent = p.toFixed(1) + ' kPa'; $('o2O').textContent = o.toFixed(1) + ' %';
  const top = placed.map(r => [Math.hypot((r.p - p) / 25, (r.o - o) / 5), r]).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)).slice(0, 10);
  near.array.fill(0); top.forEach(([, r]) => near.array[r.i] = 1); near.needsUpdate = true;
  const r = T[top[0][1].i], a = document.createElement('a'); a.href = r[6]; a.textContent = r[3];
  $('answer').replaceChildren(`The nearest recorded test burned ${r[4] ?? 'an unnamed fuel'} at ${(+r[2]).toFixed(1)}% oxygen and ${(+r[1]).toFixed(1)} kPa. NASA's row: `, a, `. The ten nearest are lit yellow. This is a comparison, not a prediction.`);
}
kpa.oninput = o2.oninput = pick;
document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => gsap.to({ p: +kpa.value, o: +o2.value }, { p: +b.dataset.p, o: +b.dataset.o, duration: still ? 0 : .7, ease: 'power2.out', onUpdate() { const v = this.targets()[0]; kpa.value = v.p; o2.value = v.o; pick(); } }));

/* ---------- axis labels, projected from the 3D chart ---------- */
const axes = $('axes'), labels = [...(innerWidth < 761 ? [100, 200, 300] : [50, 100, 200, 300]).map(v => [v + ' kPa', v, innerWidth < 761 ? 5 : 1]), ...[21, 40, 60, 80, 100].map(v => [v + '%', -14, v]), ['Oxygen in the air', -26, 110], ['733 tests with no oxygen recorded', 170, -12], ...(innerWidth < 761 ? [] : [['164 with no pressure', 4, 5]]), ['Your air', null, null]].map(([t, x, y]) => { const e = document.createElement('span'); e.textContent = t; e.className = x === null ? 'mk' : t.startsWith('Oxygen') ? 'lf' : ''; axes.append(e); return { e, x, y }; });
const v3 = new THREE.Vector3(), copies = [...document.querySelectorAll('.copy')];

let W, HH, phone;
function size() { W = innerWidth; HH = innerHeight; phone = W < 761; renderer.setSize(W, HH, false); cam.aspect = W / HH; U.sc.value.set(phone ? 3.2 : Math.min(5.2, 3.1 * W / HH), phone ? 2.35 : 4.1); U.k.value = phone ? .8 : 1; U.ph.value = +phone; mark.scale.setScalar(phone ? .7 : 1); earth.visible = !phone; }
addEventListener('resize', size); size(); pick();

function frame(ms) {
  const t = still ? 0 : ms / 1000, sway = still ? 0 : 1;
  flameMat.uniforms.t.value = U.t.value = t; flameMat.uniforms.round.value = s.round; flameMat.uniforms.alpha.value = s.alpha;
  const bob = Math.sin(t * .8) * .06 * s.round * sway;
  flame.position.set(s.fx, s.y + bob, s.fz); flame.scale.setScalar(s.size); flame.visible = s.alpha > .01;
  lamp.position.set(s.fx, s.y + bob + .2, s.fz + .5); lamp.color.setRGB(1, .56, .24).lerp(new THREE.Color(.36, .56, 1), s.round);
  lamp.intensity = s.lamp * (60 + (1 - s.round) * 14 * Math.sin(t * 9) * Math.sin(t * 5.3) * sway);
  sun.intensity = s.room * 2; sun.position.set(s.sx, s.y + s.sy, s.sx < -10 ? 3 : 8); sun.target.position.y = s.y;
  const far = phone ? 1.5 : 1;
  cam.position.set(s.cx + Math.sin(t * .17) * .7 * sway, s.y + s.cy + 1.2 + Math.cos(t * .13) * .25 * sway, s.dist * far); cam.lookAt(s.cx, s.y + s.cy, 0);
  cam.setViewOffset(W, HH, phone ? 0 : -W * .19 * s.side, phone ? HH * .2 : 0, W, HH);
  U.reveal.value.set(s.r0, s.r1, s.r1, s.r3); U.field.value = s.field; U.chart.value = s.chart; U.live.value = s.live;
  const mx = CX(+kpa.value) * U.sc.value.x, my = CY(+o2.value) * U.sc.value.y + Y[4]; mark.position.set(mx, my, .9); mark.material.opacity = s.live; mark.visible = s.live > .01;
  moonMark.rotation.z = t * .12;
  axes.style.opacity = s.live; if (s.live > .01) for (const l of labels) { v3.set(l.x === null ? mx : CX(l.x) * U.sc.value.x, l.y === null ? my : CY(l.y) * U.sc.value.y + Y[4], 0).project(cam); l.e.style.left = (v3.x + 1) / 2 * W + 'px'; l.e.style.top = (1 - v3.y) / 2 * HH + 'px'; }
  for (const c of copies) c.style.opacity = Math.max(0, 1 + c.getBoundingClientRect().top / (HH * .22));
  renderer.render(scene, cam);
}
renderer.setAnimationLoop(frame);
window.__p = { s, tl, renderer };
