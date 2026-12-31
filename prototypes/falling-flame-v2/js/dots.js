// 1,883 tests, one small flame each, drawn in one call.
import * as THREE from 'three';
export const CX = v => (v - 170) / 320 * 2, CY = v => (v - 53) / 90 * 2; // chart units, -1..1
export function makeDots(T) {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, N = T.length, A = { aPlace: 3, aField: 3, aChart: 3, aInfo: 4 }, arr = {}; for (const k in A) arr[k] = new Float32Array(N * A[k]);
  const tot = [0, 0, 0, 0], per = [0, 0, 0, 0]; T.forEach(r => tot[r[0]]++); const cell = {}; T.forEach(r => { const q = r[1] + '|' + r[2]; cell[q] = (cell[q] || 0) + 1; });
  T.forEach((r, i) => {
    const k = r[0], o = per[k]++ / tot[k];
    if (k === 3) arr.aPlace.set([-4.9 + o * 10.4, 2.9 + Math.sin(o * 9) * .5 + rnd() * .5, 2.6 + rnd()], i * 3);
    else { // fill the aisle, but keep the line of sight to the big flame open
      let x, y, z; do { z = -.2 + Math.pow(rnd(), .8) * 6.4; x = (rnd() - .5) * 7; y = (rnd() - .5) * 6.6; } while (Math.hypot(x, y) < 1.15 + Math.max(0, .25 * z) && rnd() > .03); arr.aPlace.set([x, y, z], i * 3); }
    const u = rnd() * 2 - 1, a = rnd() * 6.2832, R = 4.7 + Math.pow(rnd(), 2) * 2.4 - (rnd() < .3 ? rnd() * 3 : 0), c = Math.sqrt(1 - u * u); arr.aField.set([Math.cos(a) * c * R, u * R * .92, Math.sin(a) * c * R], i * 3);
    const both = r[1] !== null && r[2] !== null; arr.aChart.set(both ? [CX(r[1]), CY(r[2]), 0] : arr.aField.subarray(i * 3, i * 3 + 3), i * 3); arr.aInfo.set([o, k, rnd(), both ? 1 : 0], i * 4);
  });
  const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr[k], A[k]));
  g.setAttribute('aGrey', new THREE.InstancedBufferAttribute(Float32Array.from(T, r => +(r[0] === 2 || /^Pre-test/.test(r[4] ?? ''))), 1)); g.setAttribute('aSame', new THREE.InstancedBufferAttribute(Float32Array.from(T, r => r[1] === null || r[2] === null ? 1 : Math.sqrt(1 + Math.log2(cell[r[1] + '|' + r[2]]))), 1));
  // cloth, plastic and wax burn amber here, gas and droplets blue; the colour is the only legend
  g.setAttribute('aSolid', new THREE.InstancedBufferAttribute(Float32Array.from(T, r => +(r[7] === 2)), 1));
  const near = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('aNear', near); g.instanceCount = N;
  const U = { t: { value: 0 }, set: { value: 0 }, reveal: { value: new THREE.Vector4() }, field: { value: 0 }, chart: { value: 0 }, live: { value: 0 }, dark: { value: 0 }, last: { value: 0 }, sc: { value: new THREE.Vector2(6, 4) }, k: { value: 1 }, ph: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: U,
    vertexShader: `attribute vec3 aPlace,aField,aChart;attribute vec4 aInfo;attribute float aNear,aSame,aGrey,aSolid;uniform float dark,last,t,set,field,chart,live,k,ph;uniform vec4 reveal;uniform vec2 sc;varying vec2 q;varying float b,sm,nr,ho,wm;
    float st(float v,float o){return smoothstep(0.,1.,clamp(v*1.6-o*.6,0.,1.));}
    void main(){ q=(uv-.5)*3.2; float c=aInfo.y,z=aInfo.z; float r=c<.5?reveal.x:c<1.5?reveal.y:c<2.5?reveal.z:reveal.w; float mine=c<.5?3.:c<2.5?4.:5.;
      float f=st(field,z), h=st(chart,fract(z*7.)); float here=set>5.5?1.:mix(step(abs(set-mine),.1),1.,smoothstep(0.,.3,field)); if(set>3.5&&set<4.5&&c<2.5&&aSolid<.5)here*=smoothstep(0.,.3,field); float on=smoothstep(0.,.16,r*1.16-aInfo.x)*here;
      float e=on*on*(3.-2.*on), a=(1.-e)*(3.+z*4.); vec3 pl=aPlace; pl.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*pl.xy; vec3 p=pl*e; p+=.10*vec3(sin(t*.5+z*40.),cos(t*.43+z*70.),sin(t*.37+z*90.))*(1.-h)*e;
      float w=t*.05+z*.0; vec3 fl=aField; float s1=w*(1.+.35*sin(z*30.)); fl.xz=mat2(cos(s1),-sin(s1),sin(s1),cos(s1))*fl.xz; p=mix(p,fl,f); p=mix(p,vec3(aChart.xy*sc,aChart.z),h);
      sm=aGrey; nr=aNear*live; wm=aSolid; float die=max(aInfo.w>.9?0.:dark,last*(1.-aNear)), g0=z*.72, out1=smoothstep(g0,g0+.28,die); b=on*(1.-out1)*(1.+2.2*sin(3.1416*out1)*(1.-h))*mix(1.,.5,live*(1.-aNear)); ho=(1.-h);
      float size=mix(c>2.5?.42:.095+.075*z,.13+.13*z,f); size=mix(size,.135*aSame,h)*(1.+nr*.9)*on*k; vec4 m=viewMatrix*vec4(p,1.); b*=smoothstep(.6,2.4,-m.z); m.xy+=position.xy*size*1.7; gl_Position=projectionMatrix*m; vec2 nd=gl_Position.xy/gl_Position.w; float tx=ph>.5?smoothstep(.02,-.14,nd.y):smoothstep(-.02,-.3,nd.x)*smoothstep(.5,.15,nd.y); b*=1.-max(tx*mix(.94,0.,h*(1.-ph)),smoothstep(.86,.92,nd.y)); }`,
    fragmentShader: `varying vec2 q;varying float b,sm,nr,ho,wm;void main(){ float d=length(q),a=(d-.72)/(d>.72?.17:.23),shell=exp(-a*a),core=exp(-d*d*mix(16.,7.,wm)),in1=1.-smoothstep(.2,.8,d); vec3 c=vec3(.04,.27,1.)*shell*1.5+vec3(.12,.12,.4)*in1*.7+vec3(1.,.5,.24)*core*1.5*ho+vec3(.3,.5,1.)*core*(1.-ho)*1.1; c=mix(c,vec3(1.,.36,.05)*shell*1.25+vec3(.5,.16,.03)*in1*.8+vec3(1.,.72,.36)*core*2.,wm); c=mix(c,vec3(.40,.42,.47)*exp(-d*d*1.8)*.8,sm); c=mix(c,vec3(1.,.82,.13)*(shell*1.5+core*2.2),nr); gl_FragColor=vec4(c*b*(1.-smoothstep(1.2,1.6,d)),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return { mesh: m, U, near, T };
}
