import { THREE, NOISE, rng, LITE } from './util.js';
/** Yansımalar için küçük, sıcak ışıklı bir ortam. */
export function makeEnv(renderer) {
  const s = new THREE.Scene(), r = rng(3), add = (g, c, k, x, y, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(new THREE.SphereGeometry(30, 16, 12), 0x10131f, .6, 0, 0, 0);
  add(new THREE.CircleGeometry(12, 24), 0x8a6240, .5, 0, -9, 0);
  add(new THREE.PlaneGeometry(6, 9), 0xffe2c0, 3.2, -9, 7, 7);
  add(new THREE.PlaneGeometry(3, 8), 0xa8c0ff, 2, 10, 4, 2);
  const g = new THREE.SphereGeometry(.22, 8, 6);
  for (let i = 0; i < 110; i++) { const a = r() * 6.28, y = r() * 9 - 3; add(g, 0xffa850, 22, Math.cos(a) * 9, y, Math.sin(a) * 9); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .01).texture; p.dispose(); return t;
}
export function makeWorld(scene, U) {
  const r = rng(11);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTop: U.skyTop, uHor: U.skyHor, uTime: U.time, uAu: U.aurora },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `varying vec3 vP;uniform vec3 uTop,uHor;uniform float uTime,uAu;
      // kuzey ışıkları: kıvrılan perdeler; altı keskin ve yeşil, yukarı doğru mora solar
      vec3 aurora(vec3 p){float x=atan(p.x,-p.z),y=p.y;vec3 c=vec3(0.);
        for(int i=0;i<${LITE ? 2 : 4};i++){float f=float(i)${LITE ? '*1.5' : ''},t=uTime*(.045+.012*f)+f*17.;
          float w=(vn(vec3(x*2.1+f*5.,t,f))-.5)*.2+(vn(vec3(x*6.5-t*.8,t*1.4,f+3.))-.5)*.055;
          float b=.13+f*.062+w+x*(mod(f,2.)*.16-.08),h=y-b;
          float fold=x+w*1.7;float ray=vn(vec3(fold*30.+t*2.,t*1.6,f))*.6+vn(vec3(fold*85.-t*3.,t*2.3,f+6.))*.4;
          float len=.055+.13*vn(vec3(x*3.4-t,t*.9,f+9.));
          float a=smoothstep(-.012,.012,h)*exp(-max(h,0.)/len)*(.3+1.15*ray*ray);
          a*=smoothstep(.2,.62,vn(vec3(x*1.9+t*.7,t*.6,f+12.)))*(1.-.13*f);
          float k=clamp(h/(len*2.1),0.,1.);vec3 col=mix(vec3(.09,1.,.42),vec3(.06,.62,.72),smoothstep(0.,.4,k));col=mix(col,vec3(.52,.16,.85),smoothstep(.3,1.,k));
          c+=col*a+vec3(.05,.5,.3)*exp(-abs(h)*9.)*.045;}
        return c*smoothstep(.02,.12,y)*smoothstep(1.,.45,y);}
      void main(){vec3 p=normalize(vP);float y=max(p.y,0.);
      vec3 c=mix(uHor,uTop,smoothstep(0.,.42,y));float cl=fbm(vec3(p.xz/(y+.25)*2.5+uTime*.01,2.));c+=uHor*(cl-.45)*.7*exp(-y*4.);
      vec3 g=floor(p*150.);float h=h31(g);vec2 f=fract(p*150.).xy-.5;c+=vec3(.7,.8,1.)*step(.9965,h)*smoothstep(.3,0.,length(f))*.7*smoothstep(.08,.4,y);if(uAu>.001&&p.z<.4)c+=aurora(p)*uAu*.62;gl_FragColor=vec4(c,1.);}`
  })); sky.renderOrder = 10; /* en son: yalnız boş kalan pikseller boyansın */ scene.add(sky);

  // zemin
  const gg = new THREE.PlaneGeometry(90, 70, 160, 120); gg.rotateX(-Math.PI / 2);
  const P = gg.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = Math.hypot(x, z - 2); P.setY(i, (Math.sin(x * .35 + 1) * Math.cos(z * .3) * .5 + Math.sin(x * .13) * .7) * Math.min(1, Math.max(0, (d - 6) / 12)) - .01); }
  gg.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ roughness: .95 });
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uGrass: U.grass, uGC: U.grassCol, uWarm: U.lit, uTime: U.time, uDawn: U.dawn, uBx: U.boxes, uBa: U.boxOn });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uGrass,uWarm,uTime,uDawn;uniform vec3 uGC;uniform vec4 uBx[4];uniform float uBa[4];' + NOISE + `
      float gh(vec2 p){return vn(vec3(p*vec2(1.6,2.6),0.))*.55+vn(vec3(p*6.,3.))*.16+vn(vec3(p*17.,7.))*.03;}`)
      .replace('#include <normal_fragment_maps>', LITE ? 'float bk=smoothstep(26.,6.,-(viewMatrix*vec4(vW,1.)).z);' : `vec2 q0=vW.xz;float h0=gh(q0),bk=smoothstep(26.,6.,-(viewMatrix*vec4(vW,1.)).z);vec3 bn=normalize(vec3(-(gh(q0+vec2(.03,0.))-h0)/.03*.42*bk,1.,-(gh(q0+vec2(0.,.03))-h0)/.03*.42*bk));
       normal=normalize(normal*.35+normalize((viewMatrix*vec4(bn,0.)).xyz));`)
      .replace('#include <color_fragment>', `#include <color_fragment>
       float n1=fbm(vW*vec3(1.1,1.,1.7)),n2=vn(vW*60.);
       vec3 snow=vec3(.3,.325,.43)*(.84+.26*n1)*(.96+.07*n2);
       float gk=smoothstep(n1-.18,n1+.18,uGrass*1.4-.2);
       diffuseColor.rgb=mix(snow,uGC*.35*(.5+n2),gk);
       float ao=1.;for(int i=0;i<4;i++){vec2 b=vW.xz-uBx[i].xy;float c=cos(uBx[i].w),s=sin(uBx[i].w);b=mat2(c,s,-s,c)*b;vec2 q=abs(b)-uBx[i].z;float d=length(max(q,0.))+min(max(q.x,q.y),0.);ao*=1.-uBa[i]*(.55*exp(-max(d,0.)*9.)+.3*exp(-max(d,0.)*2.6));}
       ao*=1.-.5*exp(-dot(vW.xz-vec2(0.,-1.2),vW.xz-vec2(0.,-1.2))*7.);diffuseColor.rgb*=ao;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
       vec2 gp=(vW.xz-vec2(0.,-.9))*vec2(.8,1.);float gl=exp(-dot(gp,gp)*.13)*(.92+.18*n1);
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.24)*gl*2.1*uWarm*(1.-gk*.75);
       vec2 sc=floor(vW.xz*120.);float sp=h31(vec3(sc,3.));sp*=step(length(fract(vW.xz*120.)-.5),.32);totalEmissiveRadiance+=vec3(.8,.85,1.)*step(.992,sp)*max(0.,.4+.6*sin(uTime*2.+sp*9000.))*.55*bk*(1.-gk)*uDawn;`);
  };
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; scene.add(ground);

  // uzak orman silueti
  const pine = seed => { const q = rng(seed), s = new THREE.Shape(), n = 13, L = [], R = [];
    for (let i = 0; i < n; i++) { const y = i / n, w = .24 * (1 - y) ; L.push([w * (.85 + q() * .4), y], [w * .5, y + .035]); R.push([w * (.85 + q() * .4), y], [w * .5, y + .035]); }
    s.moveTo(.02, -.1); R.forEach(p => s.lineTo(p[0], p[1])); s.lineTo(0, 1.08); L.reverse().forEach(p => s.lineTo(-p[0], p[1])); s.lineTo(-.02, -.1); return new THREE.ShapeGeometry(s); };
  const mats = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }));
  for (let v = 0; v < 6; v++) { const im = new THREE.InstancedMesh(pine(v + 40), mats[v % 2], 26), m = new THREE.Matrix4();
    for (let i = 0; i < 26; i++) { const z = v % 2 ? -25 : -18, h = 2 + r() * 3.6, x = (r() - .5) * 62; m.makeScale(h, h, 1).setPosition(x, -.5, z - r() * 3); im.setMatrixAt(i, m); }
    im.frustumCulled = false; scene.add(im); }

  // çim
  const bn = LITE ? 10000 : 26000, base = new THREE.InstancedBufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute([-.012, 0, 0, .012, 0, 0, 0, 1, 0], 3));
  const o = new Float32Array(bn * 4); for (let i = 0; i < bn; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 8; o.set([Math.cos(a) * d, Math.sin(a) * d + 2, r(), r() * 6.28], i * 4); }
  base.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); base.instanceCount = bn;
  const grass = new THREE.Mesh(base, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uG: U.grass, uC: U.grassCol, uTime: U.time, uPtr: U.ptr, uPush: U.push },
    vertexShader: `attribute vec4 aO;uniform float uG,uTime;uniform vec3 uPtr,uPush;varying vec2 vC;varying float vG;varying float vP2;void main(){float h=(.09+.17*aO.z)*smoothstep(aO.z*.5,aO.z*.5+.5,uG);
      vec3 p=vec3(position.x*cos(aO.w),position.y*h,position.x*sin(aO.w));p.xz+=vec2(cos(aO.w*3.),sin(aO.w*3.))*position.y*position.y*h*.45;p.x+=sin(uTime*1.5+aO.x*2.)*.02*position.y;p.xz+=aO.xy;vec3 dp=p-uPtr;float pf=exp(-dot(dp,dp)*3.)*position.y;p.xz+=normalize(dp.xz+1e-4)*pf*.1+uPush.xz*pf*.8;
      vP2=dot(dp,dp);vC=vec2(position.y,aO.z);vG=exp(-dot(aO.xy-vec2(0.,1.4),aO.xy-vec2(0.,1.4))*.12);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vC;varying float vG;varying float vP2;uniform vec3 uC;void main(){gl_FragColor=vec4(uC*(.12+vC.x*.8)*(.6+.7*vC.y)*mix(vec3(.35,.4,.55),vec3(1.5,1.1,.7),vG)*(1.+2.*exp(-vP2*3.)),1.);}` }));
  grass.frustumCulled = false; scene.add(grass);

  // kar: uzaktakiler nokta, yakındakiler dönen altıgen kristaller
  const n = LITE ? 1900 : 4200, near = LITE ? 110 : 230, sp = new Float32Array(n * 3), sr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { sp.set([r(), r(), r()], i * 3); sr.set([r(), i < near ? 1 : 0, r()], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aR', new THREE.BufferAttribute(sr, 3));
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uPx: U.px, uA: U.snow, uPtr: U.ptr, uPush: U.push, uMap: { value: U.crystals.atlas } },
    vertexShader: `attribute vec3 aR;uniform float uTime,uPx;uniform vec3 uPtr,uPush;varying float vA,vB,vK,vW;varying vec3 vR;void main(){vec3 b=vec3(22.,12.,28.);vec3 p=position*b;
      p.y-=uTime*(.22+.3*aR.x);p.x+=sin(uTime*.5+aR.x*50.)*.35;p.z+=cos(uTime*.4+aR.x*30.)*.3;p=mod(p,b)+vec3(-11.,-.1,-9.);
      if(aR.y>.5){float z=1.7+position.z*6.,w=z*1.5+1.;p=vec3((position.x-.5)*w+sin(uTime*.45+aR.x*20.)*.18,cameraPosition.y-w*.5+mod(position.y*w-uTime*(.16+.16*aR.z),w),cameraPosition.z-z);}
      vec3 dp=p-uPtr;float pf=exp(-dot(dp,dp)*1.5);p+=normalize(dp+1e-4)*pf*.4+uPush*pf*1.6;
      vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;vB=aR.y;vW=pf;
      float t=uTime*(.35+.5*aR.x)*(aR.z>.5?1.:-1.)+aR.x*40.;vR=vec3(cos(t),sin(t),.35+.65*abs(cos(uTime*(.5+.5*aR.z)+aR.z*30.)));vK=floor(fract(aR.x*7.31)*4.);
      float s=(aR.y>.5?.05+.055*aR.z*aR.z:.014+.022*aR.x)*uPx/-m.z;gl_PointSize=max(s,1.5);
      vA=(aR.y>.5?.8:.4+.5*aR.x)*smoothstep(.8,2.2,-m.z);}`,
    fragmentShader: `varying float vA,vB,vK,vW;varying vec3 vR;uniform float uA;uniform sampler2D uMap;void main(){vec2 c=gl_PointCoord-.5;
      if(vB<.5){float d=length(c)*2.;gl_FragColor=vec4(vec3(.82,.85,.98),smoothstep(1.,.1,d)*vA*uA);return;}
      vec2 q=vec2(c.x*vR.x-c.y*vR.y,c.x*vR.y+c.y*vR.x);q.x/=vR.z;q*=1.02;float in_=step(max(abs(q.x),abs(q.y)),.5);vec2 g=vec2(mod(vK,2.),floor(vK/2.));
      vec4 t=texture2D(uMap,(g+clamp(q+.5,.004,.996))*.5);vec3 col=mix(vec3(.72,.8,1.),vec3(1.,.8,.52),clamp(vW*1.3,0.,1.))*t.r*(1.+vW*.8);gl_FragColor=vec4(col,t.g*in_*vA*uA);}` }));
  snow.frustumCulled = false; scene.add(snow);

  // taç yaprağı / kuru yaprak / konfeti
  const pg = new THREE.InstancedBufferGeometry(), src = new THREE.PlaneGeometry(1, 1, 4, 4), q = src.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i) + .5; const w = Math.sin(Math.pow(y, .75) * Math.PI) * .75 + .03; q.setXYZ(i, x * w, y - .5, (x * x * 1.6 + (y - .5) * (y - .5)) * .5); }
  pg.setAttribute('position', q); pg.setIndex(src.index); const pc = 240, pa = new Float32Array(pc * 4); for (let i = 0; i < pc * 4; i++) pa[i] = r();
  pg.setAttribute('aR', new THREE.InstancedBufferAttribute(pa, 4)); pg.instanceCount = pc;
  const petals = new THREE.Mesh(pg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.time, uA: U.petal, uC: U.petalCol, uPtr: U.ptr, uPush: U.push },
    vertexShader: `attribute vec4 aR;uniform float uTime,uA;uniform vec3 uPtr,uPush;varying float vS;mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
      void main(){vec3 b=vec3(12.,8.,13.);vec3 p=position*(.05+.07*aR.w)*smoothstep(aR.w*.6,aR.w*.6+.4,uA);float a=uTime*(.6+aR.x*1.4);p.xy*=R(a+aR.y*9.);p.yz*=R(a*.8+aR.z*9.);
      vec3 c=aR.xyz*b;c.y-=uTime*(.3+.3*aR.w);c.x+=uTime*.12+sin(uTime*.7+aR.w*20.)*.5;c=mod(c,b)+vec3(-6.,-.2,-2.);vec3 dp=c-uPtr;float pf=exp(-dot(dp,dp)*1.2);c+=normalize(dp+1e-4)*pf*.45+uPush*pf*2.;vS=.55+.45*sin(a*1.6+aR.y*9.)+.15*aR.w;gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);}`,
    fragmentShader: `varying float vS;uniform vec3 uC;void main(){gl_FragColor=vec4(uC*(.25+.75*vS),1.);}` }));
  petals.frustumCulled = false; scene.add(petals);

  return { update() {
    mats[0].color.copy(U.skyHor.value).multiplyScalar(.13); mats[1].color.copy(U.skyHor.value).multiplyScalar(.55);
    grass.visible = U.grass.value > .01; petals.visible = U.petal.value > .01; snow.visible = U.snow.value > .01;
  } };
}
