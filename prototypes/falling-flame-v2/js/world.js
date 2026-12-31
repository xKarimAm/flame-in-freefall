// Materials, Earth, stars and file loading.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { NOISE } from './flame.js';
const A = 'assets/', draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/draco/gltf/'), G = new GLTFLoader().setDRACOLoader(draco), TL = new THREE.TextureLoader();
export const tex = (f, srgb = true) => { const t = TL.load(A + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
export const glb = f => G.loadAsync(A + f).then(g => g.scene);
export const hdr = f => new HDRLoader().loadAsync(A + f).then(t => { t.mapping = THREE.EquirectangularReflectionMapping; return t; });
// The near side of the cargo ship's hull opens like a drawing cut away, with a bright edge where it is cut.
const CUT = 'if(vOb.z>.2){vec2 q=abs(vOb.xy-vec2(-.55,0.))-vec2(2.55,1.05)*uCut;float k=length(max(q,0.))+min(max(q.x,q.y),0.)-.35*uCut;if(k<0.)discard;edge=exp(-k*26.)*step(.01,uCut);}';
// Shared by every baked surface. The page sets these once per frame.
export const light = { station: { value: new THREE.Color(0, 0, 0) }, flame: { value: new THREE.Color(0, 0, 0) }, env: { value: 0 }, glow: { value: 0 }, cut: { value: 0 } };
export const scales = fetch(A + 'scales.json').then(r => r.json());
export function baked(name, scale, env, { moving = false, cut = false, grain = 38 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, roughness: 1, metalness: 1 }), map = tex('lm_' + name + '.webp', false); map.flipY = false; m.userData.map = map; m.customProgramCacheKey = () => 'baked-' + name; // without this three.js reuses the first mesh's program, and its numbers, for all of them
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLm: { value: map }, uSt: light.station, uFl: light.flame, uEnv: light.env, uGl: light.glow, uCut: light.cut });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPbr,aAtlas;varying vec2 vPbr,vAt;varying vec3 vOb,vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr=vec2(aPbr.x,1.-aPbr.y);vAt=aAtlas;vOb=position;vOn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nfloat edge=0.;varying vec2 vPbr,vAt;varying vec3 vOb,vOn;uniform sampler2D uLm;uniform vec3 uSt,uFl;uniform float uEnv,uGl,uCut;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${cut ? CUT : ''}float gr=n3(vOb*${grain.toFixed(1)})*.5+n3(vOb*${(grain * 3.7).toFixed(1)})*.3+n3(vOb*${(grain * 11).toFixed(1)})*.2; diffuseColor.rgb*=.86+.28*gr;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vPbr.x+(gr-.5)*.34,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(vPbr.y,0.,1.)*(vPbr.x>.3?.5:.82); // satin metal shows the baked light too, not only reflections\n')
      .replace('#include <emissivemap_fragment>', 'if(vPbr.y>1.5){totalEmissiveRadiance+=diffuseColor.rgb*uGl;diffuseColor.rgb*=.05;metalnessFactor=0.;}totalEmissiveRadiance+=vec3(.10,.42,1.)*edge*2.2;')
      .replace('#include <lights_fragment_end>', `vec3 lm=texture2D(uLm,vAt).rgb;lm.rg*=lm.rg*vec2(${(scale[0] * Math.PI).toFixed(4)},${(scale[1] * Math.PI).toFixed(4)});irradiance=uSt*lm.r+uFl*lm.g;radiance*=uEnv*(.15+.85*lm.b)*(.25+.75*smoothstep(0.,.5,lm.r));\n#include <lights_fragment_end>\n${moving ? '' : 'reflectedLight.directDiffuse*=0.;'}reflectedLight.directSpecular*=smoothstep(0.,.02,lm.g)*${moving ? '1.' : '.8'};`);
    clampLight(s);
  };
  return m;
}
// a glint on polished metal can be hundreds of times brighter than white; without a limit the glow pass floods the frame
export const clampLight = (s, top = 3, soft = 0) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight/=1.+${soft.toFixed(2)}*max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight=min(outgoingLight,vec3(${top.toFixed(2)}));\n#include <opaque_fragment>`); };
export function wear(root, mats) { root.traverse(o => { if (!o.isMesh) return; const g = o.geometry; g.setAttribute('aPbr', g.attributes.uv); g.setAttribute('aAtlas', g.attributes.uv1 ?? g.attributes.uv); g.deleteAttribute('uv'); g.deleteAttribute('uv1'); o.material = mats[o.name] ?? mats.main; }); return root; }

export function earth(r) {
  const U = { day: { value: tex('earth_day.jpg') }, night: { value: tex('earth_night.jpg') }, brc: { value: tex('earth_brc.jpg', false) }, sun: { value: new THREE.Vector3(1, 0, 0) }, L: { value: 1 }, t: { value: 0 } }, g = new THREE.Group();
  const v = `varying vec2 u;varying vec3 n,w,o;void main(){u=uv;o=normalize(position);n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 192, 128), new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: `varying vec2 u;varying vec3 n,w,o;uniform sampler2D day,night,brc;uniform vec3 sun;uniform float L,t;${NOISE}
    void main(){ vec3 N=normalize(n),V=normalize(cameraPosition-w); vec2 c=u+vec2(t*.0006,0.); vec3 b=texture2D(brc,u).rgb; float hx=dFdx(b.r),hy=dFdy(b.r); vec3 px=dFdx(w),py=dFdy(w); N=normalize(N-(cross(py,N)*hx+cross(N,px)*hy)/max(abs(dot(px,cross(py,N))),1e-6)*${(r * .004).toFixed(3)});
      float cl=texture2D(brc,c).b; float det=n3(o*420.)*.5+n3(o*1100.)*.3+n3(o*2600.)*.2; cl=smoothstep(.18,1.,cl*(.72+.62*det)); float sh=texture2D(brc,c+sun.xy*.0016).b; float d=dot(normalize(n),sun), lit=smoothstep(-.06,.28,d)*max(d,.0)+smoothstep(-.12,.1,d)*.02; float ld=max(dot(N,sun),0.);
      vec3 alb=texture2D(day,u).rgb; float sea=1.-smoothstep(.35,.7,b.g); alb*=.88+.24*det; vec3 H=normalize(sun+V); float sp=pow(max(dot(normalize(n),H),0.),90.)*sea*(1.-cl)*2.2;
      vec3 k=alb*ld*1.25*(1.-.55*smoothstep(.2,.8,sh)); k=mix(k,vec3(1.)*lit*1.45*(.75+.5*det),cl*.92); k+=vec3(1.,.82,.6)*sp*smoothstep(0.,.2,d); vec3 tw=vec3(1.,.38,.12)*exp(-pow((d-.02)/.07,2.)); k+=tw*.10*(.4+cl);
      vec3 nt=texture2D(night,u).rgb; k+=pow(nt,vec3(1.6))*vec3(1.,.66,.32)*3.4*(1.-smoothstep(-.16,.03,d))*(1.-cl*.75);
      float f=pow(1.-max(dot(normalize(n),V),0.),3.); k=mix(k,vec3(.16,.42,1.)*(.05+1.15*smoothstep(-.18,.4,d)),f*.78); gl_FragColor=vec4(k*L,1.); }` })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.022, 160, 96), new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: `varying vec3 n,w;uniform vec3 sun;uniform float L;void main(){vec3 V=normalize(cameraPosition-w);float c=dot(normalize(-n),V),f=pow(smoothstep(0.,.21,c),2.4)*1.5,d=dot(normalize(n),sun);gl_FragColor=vec4((vec3(.12,.38,1.)*smoothstep(-.2,.35,d)+vec3(1.,.36,.1)*exp(-pow((d+.03)/.09,2.))*.5)*f*L,1.);}` })));
  return { g, U };
}
export function stars(n = 5200, r = 900) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n); let q = 5; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const band = R() < .45, z = band ? (R() + R() + R() - 1.5) * .28 : R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - z * z); const v = new THREE.Vector3(k * Math.cos(a), z, k * Math.sin(a)).applyAxisAngle(new THREE.Vector3(1, 0, .4).normalize(), .9); v.multiplyScalar(r).toArray(p, i * 3); const b = .12 + Math.pow(R(), 9) * 3.4, w = R(); c.set([b * (.8 + .3 * w), b * .92, b * (1.15 - .3 * w)], i * 3); s[i] = 1.1 + b * .8; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { L: { value: 1 }, pr: { value: Math.min(devicePixelRatio, 2) } }, vertexShader: `attribute vec3 color;attribute float s;varying vec3 c;uniform float pr;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*pr;}`, fragmentShader: `varying vec3 c;uniform float L;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*L*smoothstep(.5,.1,d),1.);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
