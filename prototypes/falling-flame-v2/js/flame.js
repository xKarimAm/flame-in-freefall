// The flame as a real volume: every pixel walks through it and adds up the light. Four shapes, blended by weight.
import * as THREE from 'three';
export const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function makeFlame(steps) {
  const U = { t: { value: 0 }, w: { value: new THREE.Vector4(1, 0, 0, 0) }, gain: { value: 1 }, burst: { value: 0 } };
  const m = new THREE.Mesh(new THREE.BoxGeometry(5, 6.4, 5), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, defines: { STEPS: steps },
    vertexShader: `varying vec3 vp,vo;void main(){vp=position;vo=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vp,vo;uniform float t,gain,burst;uniform vec4 w;${NOISE}
    // Earth: hot air rises, soot glows gold, blue only at the root
    vec3 drop(vec3 p,out float d){
      float v=(p.y+.78)/3.05; vec3 q=p; float up=clamp(v,0.,1.);
      float a=n3(vec3(0.,p.y*.75-t*2.1,t*.35))-.5,b=n3(vec3(9.,p.y*.75-t*2.1,t*.35))-.5;
      q.xz+=vec2(a,b)*up*up*1.05; q.xz+=(vec2(n3(vec3(p.x*3.,p.y*2.6-t*5.2,p.z*3.)),n3(vec3(p.z*3.+7.,p.y*2.6-t*5.2,p.x*3.)))-.5)*.16*up;
      float r=length(q.xz), prof=1.06*pow(clamp(v,0.001,1.),.46)*pow(clamp(1.-v,0.001,1.),.86); float k=r/max(prof,.02); d=max((k-1.)*prof,max(-v,v-1.)*3.05)*.55;
      if(v<0.||v>1.)return vec3(0.);
      float body=smoothstep(1.02,.42,k), lum=smoothstep(.10,.42,v)*(1.-.35*v); float hollow=1.-.82*exp(-(r*r*7.+(v-.13)*(v-.13)*42.));
      vec3 c=mix(vec3(1.,.20,.018),vec3(1.,.62,.20),body)*body*lum*hollow*2.5; c+=vec3(1.,.80,.46)*pow(body,3.)*smoothstep(.2,.5,v)*(1.-smoothstep(.62,.95,v))*2.3*hollow;
      float sh=exp(-pow((k-.93)/.13,2.)); c+=vec3(.03,.13,1.)*sh*(1.-smoothstep(.04,.34,v))*2.1; c+=vec3(.9,.28,.05)*sh*smoothstep(.15,.4,v)*.3; return c; }
    // Freefall: a thin blue shell, faint violet inside, a warm heart at the droplet
    vec3 shell(float a,float r,vec3 warm,vec3 p){ float e=a/(a>0.?.085:.052); vec3 c=vec3(.035,.26,1.)*exp(-e*e)*1.75; c+=vec3(.2,.55,1.)*exp(-pow(a/.024,2.))*.8; c+=vec3(.05,.16,.8)*exp(-max(a,0.)*5.)*step(0.,a)*.1;
      if(a<0.){c+=mix(vec3(.17,.10,.34),vec3(.05,.10,.34),smoothstep(-.5,.7,p.y))*.17*smoothstep(0.,-.25,a);} vec3 h=p-warm; c+=vec3(1.,.42,.17)*exp(-dot(h,h)*11.)*1.15+vec3(1.,.8,.55)*exp(-dot(h,h)*60.)*3.; return c; }
    vec3 ball(vec3 p,out float d){ float r=length(p)+.02*(n3(p*2.2+t*.25)-.5); d=r-.95; return shell(d,r,vec3(0.),p); }
    vec3 rod(vec3 p,out float d){ vec3 q=p; float nose=q.x>0.?length(vec3(q.x/1.05,q.yz)):length(q.yz)*(1.+.02*q.x); d=(nose-.95); float cut=smoothstep(-1.75,-.55,q.x); vec3 c=shell(d,nose,vec3(.62,-.34,.12),p)*cut; return c; }
    vec3 front(vec3 p,out float d){ float y=p.y/1.9, wv=.18*(n3(vec3(p.y*1.4,t*.35,0.))-.5)+.05*(n3(vec3(p.y*6.,t*.9,4.))-.5); float x=p.x-wv+.35*y*y, z=abs(p.z)-.10-.16*smoothstep(.0,-.9,x); float a=length(vec2(max(x,0.)*1.2,max(z,0.)))-.04; if(x<0.)a=z; d=max(abs(a)-.02,abs(y)-1.); float e=smoothstep(1.02,.86,abs(y))*smoothstep(-1.5,-.05,x);
      vec3 c=vec3(.04,.27,1.)*exp(-pow(a/.075,2.))*2.7*e; c+=vec3(1.,.34,.07)*exp(-pow((x+.38)/.3,2.)-pow(p.z/.13,2.))*2.*e*(.5+n3(vec3(p.y*5.,t*1.4,2.))); c+=vec3(1.,.72,.4)*exp(-pow((x+.10)/.07,2.)-pow(p.z/.07,2.))*3.*e; return c; }
    void main(){ vec3 o=vo,dir=normalize(vp-vo),b=vec3(2.5,3.2,2.5),i=(-b-o)/dir,j=(b-o)/dir,mn=min(i,j),mx=max(i,j); float a=max(max(max(mn.x,mn.y),mn.z),0.),z=min(min(mx.x,mx.y),mx.z); if(z<=a)discard;
      float s=a+.06*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 c=vec3(0.);
      for(int k=0;k<STEPS;k++){ if(s>z)break; vec3 p=o+dir*s; float m=9.,d; vec3 e=vec3(0.); if(w.x>.003){e+=drop(p,d)*w.x;m=min(m,abs(d));} if(w.y>.003){e+=ball(p,d)*w.y;m=min(m,abs(d));} if(w.z>.003){e+=rod(p,d)*w.z;m=min(m,abs(d));} if(w.w>.003){e+=front(p,d)*w.w;m=min(m,abs(d));}
        float st=clamp(m*.62,.026,.30); c+=e*st; s+=st; }
      float fade=smoothstep(2.5,1.7,length(cross(dir,-o))*.8); gl_FragColor=vec4(c*gain*fade,1.); }` }));
  m.renderOrder = 5; return { mesh: m, U };
}
