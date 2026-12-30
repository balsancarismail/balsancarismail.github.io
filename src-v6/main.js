import { THREE, K, smooth, clamp, mix, NOISE, LITE } from './util.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { makeTree, treeR, TREE_H, TS, TZ } from './tree.js';
import { makeWorld, makeEnv } from './world.js';
import { makeProps, GIFT } from './props.js';
import { makeHeroes, makeFlake, HERO } from './hero.js';
import { bakeCrystals } from './crystal.js';
import { makeInk, NOTE } from './ink.js';
import S from '../ayarlar.js?v=5';

const $ = id => document.getElementById(id), stage = $('stage'), ring = $('ring'), hit = $('hit'), yes = $('yes'), no = $('no'), ctrl = $('ctrl');
// Duraklar: kar tanesi → kapalı hediye → soru → son
const STOP = { flake: 0, gift: 13.2, ask: 20, end: 54 };

const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 160);
const v = x => ({ value: x }), C = h => new THREE.Color(h);
const U = { time: v(0), T: v(0), px: v(1000), reveal: v(0), green: v(0), lit: v(0), dawn: v(0), glow: v(0), grass: v(0), grassCol: v(C(0)), petal: v(0), petalCol: v(C(0)), snow: v(1), aurora: v(0), skyTop: v(C(0)), skyHor: v(C(0)),
  dt: v(0), hover: v(0), nudge: v(0), tilt: v(new THREE.Vector2()), ptr: v(new THREE.Vector3(0, -9, 0)), push: v(new THREE.Vector3()), ptrL: v(new THREE.Vector3(0, -9, 0)), pushL: v(new THREE.Vector3()), boxes: v([0, 1, 2, 3].map(() => new THREE.Vector4())), boxOn: v([0, 0, 0, 0]) };
scene.fog = new THREE.Fog(0, 14, 46);
const env = makeEnv(renderer); U.crystals = bakeCrystals(renderer);
const hemi = new THREE.HemisphereLight(0x8a9ad8, 0x20242e, 1), baseL = new THREE.PointLight(0xffa552, 0, 10, 1.5), giftL = new THREE.PointLight(0xffbf78, 0, 5, 1.8), key = new THREE.SpotLight(0xffe2c4, 0, 26, .46, .7, 1.2), spark = new THREE.PointLight(0xffc88c, 0, 4.5, 1.7), hero = new THREE.DirectionalLight(0xffffff, 0);
baseL.position.set(0, .8, TZ + 1); giftL.position.set(GIFT.x, .75, GIFT.z); key.position.set(-5, 8.6, 10.5); key.target.position.set(0, 2.1, 0); key.castShadow = true; key.shadow.mapSize.setScalar(LITE ? 1024 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 3; renderer.shadowMap.autoUpdate = false; key.shadow.camera.near = 2;
scene.add(hemi, baseL, giftL, key, key.target, spark, hero, hero.target);
const FLAKE = new THREE.Vector3(0, 1.96, 13);
const world = makeWorld(scene, U), tree = makeTree(U, env); scene.add(tree.group);
const props = makeProps(scene, U, env), heroes = makeHeroes(scene, U, env), flake = makeFlake(scene, U, FLAKE);
const ink = makeInk($('ink'));

// ——— kuyruklu yıldızlar
const TR = LITE ? 240 : 420, cg = new THREE.BufferGeometry(), cp = new Float32Array(TR * 2 * 3), ca = new Float32Array(TR * 2 * 2);
cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('aA', new THREE.BufferAttribute(ca, 2));
const comet = new THREE.Points(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: U.px },
  vertexShader: 'attribute vec2 aA;uniform float uPx;varying float vA;varying float vH;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;vA=aA.x;vH=step(.2,aA.y);gl_PointSize=aA.y*uPx/-m.z;}',
  fragmentShader: `varying float vA,vH;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(d>1.)discard;vec3 c=vec3(1.,.76,.44)*smoothstep(1.,0.,d)*vA;
    if(vH>.5)c=(vec3(1.,.9,.7)*smoothstep(.09,.03,d)*4.+vec3(1.,.62,.28)*pow(1.-d,3.)*.5)*vA;gl_FragColor=vec4(c,1.);}` }));
comet.frustumCulled = false; comet.renderOrder = 5; scene.add(comet);
const star = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: v(0), uTime: U.time },
  vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vU;uniform float uA,uTime;void main(){vec2 p=vU;float d=length(p),k=.9+.1*sin(uTime*1.7);float c=.006/(d*d+.0022),r=.0022/(abs(p.x)+.004)*exp(-abs(p.y)*4.5)+.0016/(abs(p.y)+.004)*exp(-abs(p.x)*6.);
    gl_FragColor=vec4(vec3(1.,.84,.58)*(c+r*.9)*k*uA*smoothstep(1.,.5,d),1.);}` }));
star.position.set(0, (TREE_H + .06) * TS, TZ); star.scale.setScalar(1.75); star.renderOrder = 6; scene.add(star);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function unproject(sx, sy, z, o) { o.set(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(cam).sub(cam.position); return o.multiplyScalar((z - cam.position.z) / o.z).add(cam.position); }
const spiral = (T, ph, o) => { const p = clamp((T - 4.4) / 4.8), y = .15 + p * 4.95, a = p * 22 + ph, r = treeR(y) + .2; return o.set(Math.cos(a) * r * TS, y * TS, Math.sin(a) * r * TS + TZ); };
function path(T, i, o) {
  if (i === 0) {
    o.set(FLAKE.x + Math.cos(T * 2.2 + 2.6) * .14, FLAKE.y - .06 + Math.sin(T * 2.2 + 2.6) * .1, FLAKE.z - .16);
    let k = smooth(.5, 2, T); if (k > 0) o.lerp(_b.set(Math.cos(T * 1.9) * 2.5, 2.4 + Math.sin(T * 2.3) * .9, 4.6 + Math.sin(T * 1.9) * 1.6), k);
    k = smooth(3.6, 4.8, T); if (k > 0) o.lerp(spiral(T, 2.2, _b), k);
    k = smooth(9.1, 10.4, T); if (k > 0) o.lerp(_b.set(GIFT.x, .3, GIFT.z), k);
    k = smooth(13.8, 15.4, T); if (k > 0) o.lerp(_b.set(Math.sin(T * 4.2) * .85, 1.5 + (T - 13.8) * .3, 2.9 + Math.cos(T * 4.2) * .5), smooth(13.8, 14.4, T));
    if (T > 15.1 && T < 21.6) { const p = ink.pen(T); unproject(p[0], p[1], 3.3, _b); o.lerp(_b, smooth(15.1, 15.7, T)); }
    k = smooth(18.5, 19.4, T); if (k > 0) o.lerp(_b.set(-.42 + Math.sin(T) * .06, 1.9, 3.3), k);
  } else o.copy(HERO);
  let k = smooth(20.4, 21.8, T);
  if (k > 0) { const a = T * 1.55 + i * Math.PI, w = 1.15 + .18 * Math.sin(T * .9); o.lerp(_b.set(HERO.x + Math.cos(a) * w, HERO.y + .1 + Math.sin(T * 1.3 + i * 2.4) * .5, HERO.z + Math.sin(a) * .85), k); }
  k = smooth(44.4, 45.6, T);
  if (k > 0) { const p = clamp((T - 44.8) / 5), y = .6 + p * (TREE_H - .52), a = p * 14 + i * Math.PI, r = (treeR(y) + .3) * (1 - smooth(.86, 1, p)); o.lerp(_b.set(Math.cos(a) * r * TS, y * TS, Math.sin(a) * r * TS + TZ), k); }
  return o;
}
const hash = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
function updateComet(T, dir) {
  const A0 = K(T, 0, 0, .8, .9, 10, .9, 10.5, 0, 13.7, 0, 14, 1, 49, 1, 50.2, 0), A1 = K(T, 21, 0, 21.8, 1, 49, 1, 50.2, 0);
  for (let i = 0; i < 2; i++) for (let j = 0; j < TR; j++) {
    const n = i * TR + j, A = i ? A1 : A0; if (A <= 0) { ca[n * 2] = 0; continue; }
    if (j === 0) { path(T, i, _a); ca[n * 2] = A * (T < 1 ? .55 : 1); ca[n * 2 + 1] = .62; }
    else { const f = j / TR, dust = j % 3 !== 0, age = dust ? f * 1.25 : f * .5, h = hash(j), t0 = Math.max(0, T - age); path(t0, i, _a);
      if (dust) { const s = age * .34; _a.x += (h - .5) * s; _a.y += (hash(j + 500) - .5) * s - age * age * .16; _a.z += (hash(j + 900) - .5) * s; }
      ca[n * 2] = A * (dust ? .8 * (1 - f) * (.4 + .6 * hash(j + (U.time.value * 9 | 0))) : .55 * Math.pow(1 - f, 2)) * smooth(.4, 1.2, T); ca[n * 2 + 1] = dust ? .012 + h * .014 : .034 * (1 - f * .8); }
    _a.toArray(cp, n * 3);
  }
  cg.attributes.position.needsUpdate = cg.attributes.aA.needsUpdate = true;
}

// ——— son geçiş: cam balon, hap düğmeler, VHS, vinyet
const glassPass = new ShaderPass({ uniforms: { tDiffuse: v(null), uR: v(new THREE.Vector2()), uB: v(new THREE.Vector4()), uP0: v(new THREE.Vector4()), uP1: v(new THREE.Vector4()), uBA: v(0), uPA: v(0), uM: v(0), uHv: v(new THREE.Vector2()), uV: v(0), uTime: U.time },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: NOISE + `varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 uR,uHv;uniform vec4 uB,uP0,uP1;uniform float uBA,uPA,uM,uV,uTime;
  float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
  float bub(vec2 p){p-=uB.xy;vec2 b=uB.zw;float w=b.x;
    p+=uM*w*.07*vec2(sin(p.y/w*4.+uTime*2.),cos(p.x/w*4.+uTime*1.6));float grow=1.+uM*.12;b=mix(b,vec2(w*.98),uM)*grow;float d=rb(p,b,mix(w*.36,w*.86,uM));
    vec2 a=vec2(-.3*w,b.y-.06*w),t=vec2(-.34*w,b.y+.27*w);vec2 pa=p-a,ba=t-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);float tl=length(pa-ba*h+vec2(.05*w*h*(1.-h)*4.,0.))-mix(.12*w,.006*w,pow(h,.7));
    return mix(smin(d,tl,.09*w),d,smoothstep(0.,.4,uM));}
  vec3 tex(vec2 u){return texture2D(tDiffuse,clamp(u,0.,1.)).rgb;}
  vec3 lens(vec2 uv,vec2 g,float d,float s,float R,float dark){float e=smoothstep(-R,0.,d);float k=e*e*e*s;vec2 o=g*vec2(1.,-1.)*k/uR;
    vec3 c=vec3(tex(uv-o*.86).r,tex(uv-o).g,tex(uv-o*1.14).b);return c*mix(dark,1.15,e*e);}
  void main(){vec2 uv=vUv;
    if(uV>0.){float l=floor(uv.y*240.);uv.x+=uV*(.007*sin(uv.y*22.+uTime*17.)+.006*(h31(vec3(l,floor(uTime*24.),1.))-.5));float bar=smoothstep(.06,0.,abs(fract(uv.y+uTime*.55)-.5));uv.x+=uV*bar*.035*(h31(vec3(l,floor(uTime*30.),4.))-.3);}
    vec3 c=tex(uv);if(uV>0.){float s=.0045*uV;c=vec3(tex(uv+vec2(s,0.)).r,c.g,tex(uv-vec2(s,0.)).b);}
    vec2 p=vec2(vUv.x,1.-vUv.y)*uR;vec2 E=vec2(1.,0.);
    if(uBA>0.){float d=bub(p);vec2 g=vec2(bub(p+E.xy)-d,bub(p+E.yx)-d);float R=uB.z*.42;
      if(d<0.){vec3 q=lens(vUv,g,d,uB.z*.75,R,.16);q+=vec3(.7,.75,1.)*pow(smoothstep(-R*.45,0.,d),2.)*(.1+.16*max(0.,dot(g,normalize(vec2(-.5,-1.)))));c=mix(c,q,uBA);}
      float ri=exp(-abs(d)/1.1)*.75+exp(-abs(d)/8.)*.2;c+=vec3(1.,.93,.84)*ri*uBA*(.55+.45*abs(dot(g,normalize(vec2(-.4,-1.)))));}
    if(uPA>0.)for(int i=0;i<2;i++){vec4 P=i==0?uP0:uP1;float hv=i==0?uHv.x:uHv.y;vec2 z=p-P.xy,b=P.zw*(1.+hv*.035);float d=rb(z,b,b.y);
      if(d<b.y){vec2 g=vec2(rb(z+E.xy,b,b.y)-d,rb(z+E.yx,b,b.y)-d);if(d<0.){vec3 q=lens(vUv,g,d,b.y*.9,b.y*.8,.62);q+=vec3(1.,.86,.68)*(.05+.09*hv+.08*smoothstep(-b.y*.5,0.,d));c=mix(c,q,uPA);}
      c+=vec3(1.,.92,.8)*(exp(-abs(d)/1.1)*.6+exp(-abs(d)/7.)*(.16+.2*hv))*uPA;}}
    c=mix(c,c*c*(3.-2.*c),.35);vec2 w=vUv-.5;c*=1.-dot(w,w)*.75;float gr=h31(vec3(gl_FragCoord.xy,floor(uTime*24.)))-.5;c+=gr*(.018+uV*.1);
    if(uV>0.){c*=1.-uV*.13*step(.5,fract(p.y/3.));c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.1,1.,.86),uV*.22)*(1.+uV*.15);}
    gl_FragColor=vec4(c,1.);}` });
const TOP = Math.min(devicePixelRatio || 1, LITE ? 2 : 1.75), LOW = Math.min(TOP, LITE ? 1.3 : 1); let W = 1, H = 1, scale = TOP, fast = 0, ups = 0;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .5, .9);
if (LITE) { const full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(w / 2, h / 2); }
composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(glassPass);
function resize() {
  W = innerWidth; H = innerHeight; cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.setPixelRatio(scale); renderer.setSize(W, H, false); composer.setPixelRatio(scale); composer.setSize(W, H);
  U.px.value = H * scale / (2 * Math.tan(cam.fov * Math.PI / 360)); ink.resize(W, H, Math.min(devicePixelRatio || 1, LITE ? 3 : 2));
  const g = glassPass.uniforms, L = ink.L; g.uR.value.set(W, H); g.uB.value.set(...L.bub); g.uP0.value.set(...L.pills[0]); g.uP1.value.set(...L.pills[1]);
  [yes, no].forEach((b, i) => { const [x, y, w, h] = L.pills[i]; b.style.cssText = `transform:translate(${x - w}px,${y - h}px);width:${w * 2}px;height:${h * 2}px`; });
}
addEventListener('resize', resize);

// ——— kamera ve mevsimler
const SHOTS = [[0, 0, 1.95, 17, 0, 2.1, 0], [3, 0, 1.95, 16.6, 0, 3.0, 0], [8.6, 0, 2.0, 14, 0, 3.1, 0], [12.4, .15, 1.62, 7.7, 0, 1.0, 2.4], [14.2, .15, 1.62, 7.7, 0, 1.05, 2.4], [16.4, .12, 2.0, 10.4, 0, 1.55, 2.2], [20.2, .05, 2.0, 10.4, 0, 1.55, 2.2], [24, -.4, 1.95, 10.2, 0, 1.6, 3], [28, .6, 1.9, 9.8, .15, 1.62, 3], [34, .6, 1.85, 9.9, .15, 1.62, 3], [40, 0, 2.05, 10.2, 0, 1.5, 3], [44.6, 0, 2.05, 10.2, 0, 1.5, 3], [49.5, 0, 2.1, 18.8, 0, 3.6, 0]];
const AX = [1, 2, 3, 4, 5, 6].map(i => SHOTS.flatMap(q => [q[0], q[i]]));
const camAt = (T, p, l) => { p.set(K(T, ...AX[0]), K(T, ...AX[1]), K(T, ...AX[2])); l.set(K(T, ...AX[3]), K(T, ...AX[4]), K(T, ...AX[5])); };
const cA = C(0), cB = C(0);
const kc = (T, out, ...k) => { let i = 0; while (i + 2 < k.length && T > k[i + 2]) i += 2; cA.set(k[i + 1]); if (i + 2 < k.length) cA.lerp(cB.set(k[i + 3]), smooth(k[i], k[i + 2], T)); out.copy(cA); };
const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: 0, live: false };
// imleç sahnede gerçek bir ışık: ışını ağaca, zemine ya da öndeki nesneye kadar izle
const ray = new THREE.Vector3(), prev = new THREE.Vector3(), pv = new THREE.Vector3(), want = new THREE.Vector3(), Yax = new THREE.Vector3(0, 1, 0);
let near = false;
function aim(T) {
  const dt = U.dt.value, P = U.ptr.value, Q = U.push.value; ray.set(ptr.x, -ptr.y, .5).unproject(cam).sub(cam.position).normalize(); let t = 1.2;
  if (ptr.live) for (; t < 26; t += .15) { want.copy(cam.position).addScaledVector(ray, t); if ((near = (T > 20.8 && T < 46 && want.z < HERO.z + .75 && Math.abs(want.x) < 1.3 && Math.abs(want.y - HERO.y) < 1) || (T > 9.5 && want.z < GIFT.z + .65 && Math.abs(want.x) < .6 && want.y < .9)) || want.y < .32 || want.z < -4 || (T < 2 && want.z < FLAKE.z + .3) || (T > 2 && Math.hypot(want.x, want.z - TZ) < treeR(want.y / TS) * TS + .12)) break; }
  else want.set(0, -9, 0);
  if (P.y < -5 || !ptr.live) { P.copy(want); prev.copy(P); }
  P.lerp(want, Math.min(1, dt * 14));
  if (dt > 0) { pv.copy(P).sub(prev).divideScalar(dt).clampLength(0, 9); prev.copy(P); Q.lerp(pv.multiplyScalar(.035), Math.min(1, dt * 9)); }
  ptr.on += ((ptr.live ? 1 : 0) - ptr.on) * Math.min(1, dt * 4); spark.position.copy(P); spark.position.z += .3; spark.position.y += .06; spark.intensity = ptr.on * (T < 2 ? .5 : near ? .5 : 1.9) * (1 + .12 * Math.sin(U.time.value * 11));
  tree.group.worldToLocal(U.ptrL.value.copy(P)); U.pushL.value.copy(Q).applyAxisAngle(Yax, -tree.group.rotation.y).divideScalar(TS); U.tilt.value.set(ptr.sx, ptr.sy);
}
// imlecin ardında kalan altın tozu
const DN = 180, dg = new THREE.BufferGeometry(), dp = new Float32Array(DN * 3), da = new Float32Array(DN * 2), ds = Array.from({ length: DN }, () => ({ l: 0, v: new THREE.Vector3(), s: 0 })); let di = 0, dacc = 0;
dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aA', new THREE.BufferAttribute(da, 2));
const trail = new THREE.Points(dg, comet.material); trail.frustumCulled = false; trail.renderOrder = 6; scene.add(trail);
// ağaca dokununca dallardan dökülen kar
const PN = 420, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN * 3), pa = new Float32Array(PN), ps = Array.from({ length: PN }, () => ({ l: 0, v: new THREE.Vector3() })); let pi = 0, shake = 0;
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aA', new THREE.BufferAttribute(pa, 1));
const puff = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: U.px }, vertexShader: 'attribute float aA;uniform float uPx;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;vA=aA;gl_PointSize=(.03+.05*(1.-aA))*uPx/-m.z;}', fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.86,.9,1.),smoothstep(1.,.1,d)*vA*.8);}' }));
puff.frustumCulled = false; scene.add(puff);
function updatePuff(dt) {
  const P = U.ptr.value;
  const due = shake > 0 && (shake -= dt) <= 0;
  if (due && Math.hypot(P.x, P.z - TZ) < treeR(P.y / TS) * TS + .4) { U.push.value.y -= .5; for (let i = 0; i < 130; i++) { const k = pi++ % PN, d = ps[k]; d.l = .7 + Math.random() * .3; d.v.set((Math.random() - .5) * 1.3, Math.random() * .5, Math.random() * .9); pp.set([P.x + (Math.random() - .5) * .9, P.y + (Math.random() - .5) * .5, P.z + Math.random() * .3], k * 3); } }
  ps.forEach((d, i) => { if (d.l > 0) { d.l -= dt * .42; d.v.y -= dt * 1.5; d.v.multiplyScalar(1 - dt * 1.1); pp[i * 3] += d.v.x * dt; pp[i * 3 + 1] = Math.max(.02, pp[i * 3 + 1] + d.v.y * dt); pp[i * 3 + 2] += d.v.z * dt; } pa[i] = Math.max(0, d.l); });
  pg.attributes.position.needsUpdate = pg.attributes.aA.needsUpdate = true;
}
function updateTrail(dt) {
  const P = U.ptr.value; dacc += Math.min(4, U.push.value.length() * 26) * dt * 45;
  for (; dacc >= 1; dacc--) { const i = di++ % DN, d = ds[i]; d.l = 1; d.s = (.012 + Math.random() * .02) * Math.min(1, cam.position.distanceTo(P) / 10); d.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(.5).addScaledVector(U.push.value, 1.5); dp.set([P.x + (Math.random() - .5) * .05, P.y + (Math.random() - .5) * .05, P.z + .1], i * 3); }
  ds.forEach((d, i) => { if (d.l > 0) { d.l -= dt * .9; d.v.y -= dt * .45; d.v.multiplyScalar(1 - dt * 1.4); dp[i * 3] += d.v.x * dt; dp[i * 3 + 1] += d.v.y * dt; dp[i * 3 + 2] += d.v.z * dt; } da[i * 2] = Math.max(0, d.l) * 1.3; da[i * 2 + 1] = d.s; });
  dg.attributes.position.needsUpdate = dg.attributes.aA.needsUpdate = true;
}
function apply(T, dir) {
  U.T.value = T; U.dawn.value = K(T, 0, .16, 2.4, 1);
  U.reveal.value = K(T, 1.8, 0, 6.2, 5.9); U.green.value = T < 4.4 ? -.5 : clamp((T - 4.4) / 4.8) * 5.8 - .1; U.lit.value = smooth(4.6, 9, T) * K(T, 21, 1, 23, .8, 26, .55, 36, .6, 39, .9, 46, 1);
  U.grass.value = K(T, 25.8, 0, 28, 1, 37, 1, 39, 0); U.snow.value = K(T, 0, .12, 1.6, 1, 22, 1, 24, .25, 27, 0, 37.4, 0, 39, 1); U.petal.value = K(T, 26.2, 0, 27.6, 1, 30.8, 1, 31.8, 0, 32.4, 1, 36.6, 1, 37.6, 0, 40, 1);
  kc(T, U.petalCol.value, 26, 0xf4b8b4, 31.8, 0xf4b8b4, 31.9, 0xb0531a, 37.6, 0xb0531a, 37.7, 0xb00c12); kc(T, U.grassCol.value, 26, 0x2f6a2a, 31, 0x35662a, 33.4, 0x8a4c1c);
  kc(T, U.skyTop.value, 0, 0x020308, 3, 0x05070f, 9, 0x06060a, 21, 0x06060a, 24, 0x0d0a0c, 27.4, 0x070c14, 30.5, 0x0c0b12, 34, 0x130b0c, 38.5, 0x050509, 45.5, 0x050509, 50.5, 0x03060e); kc(T, U.skyHor.value, 0, 0x201d2a, 3, 0x1a1c30, 9, 0x3a281c, 21, 0x3a281c, 24, 0x55351f, 27.4, 0x1a2c2c, 30.5, 0x33261f, 34, 0x6a3719, 38.5, 0x38261b, 45.5, 0x38261b, 50.5, 0x14282e);
  scene.fog.color.copy(U.skyHor.value).multiplyScalar(.55);
  hemi.intensity = K(T, 0, .45, 2.4, .6, 9, .36, 21, .34, 27, .4, 38, .34, 48, .4);
  const au = U.aurora.value = K(T, 46, 0, 51, 1); hemi.intensity += au * .28; hemi.color.setHex(0x8a9ad8).lerp(cB.setHex(0x58d8b0), au * .6); baseL.intensity = U.lit.value * 9; key.intensity = K(T, LITE ? 11.7 : 9, 0, LITE ? 13.2 : 12, 34, 20, 30, 23, 22, 27, 9, 37, 11, 40, 30, 46, 30, 50, 34);
  giftL.intensity = U.glow.value * 2.4 * (1 - .6 * smooth(46, 49, T)); hero.intensity = K(T, 21, 0, 22.4, 2.1, 25.6, 2.1, 27, 1.7, 29, 1.7, 30.2, 3, 32, 1.2, 37, .8, 40, .8, 44, .8, 48, .35);
  kc(T, hero.color, 21, 0xfff0de, 25.6, 0xfff0de, 27, 0x90a8ff, 28.8, 0x90a8ff, 30.2, 0xffa866, 33, 0xffc890); hero.position.set(K(T, 26, -3, 28, 3.5, 32, -4), 4, 6.5); hero.target.position.copy(HERO);
  camAt(T, cam.position, _c); const kA = Math.max(1, .8 / cam.aspect) ** .72; _a.copy(cam.position).sub(_c);
  const fz = smooth(0, 3, T); cam.position.copy(_c).addScaledVector(_a, mix(1, kA, T < 20 ? fz * (T < 11 ? 1 : mix(1, .6, smooth(9, 12, T) * (1 - smooth(14, 16, T)))) : 1));
  if (T < 1) cam.position.z = 17 + (kA - 1) * 3 * (1 - fz) + (cam.position.z - 17) * fz;
  const t = U.time.value; cam.position.x += Math.sin(t * .27) * .07 * (.3 + .7 * fz) + ptr.sx * .42 * Math.max(.5, cam.position.z / 11) * (.25 + .75 * fz); cam.position.y += Math.sin(t * .21) * .035 - ptr.sy * .2; cam.lookAt(_c); if (window.__film?.look) { const l = window.__film.look; cam.position.set(l[0], l[1], l[2]); cam.lookAt(l[3], l[4], l[5]); } cam.updateMatrixWorld();
  tree.group.rotation.y = K(T, 0, 0, 13, .5, 54, 1.3); tree.group.updateMatrixWorld(); aim(T);
  world.update(); tree.update(T); props.update(T); heroes.update(T, cam); updateComet(T, dir); path(T, 0, _a); flake.update(T, _a);
  star.material.uniforms.uA.value = smooth(49.4, 50.6, T); star.visible = T > 49.4; star.quaternion.copy(cam.quaternion);
  const g = glassPass.uniforms; g.uBA.value = smooth(15, 15.8, T) * (1 - smooth(21.3, 22.1, T)); g.uM.value = smooth(20.2, 21.4, T); g.uPA.value = smooth(18.7, 19.5, T) * (1 - smooth(20, 20.6, T));
}

// ——— durum makinesi: her şey tek bir T saatinin fonksiyonu, bu yüzden geri sarma bedava
yes.textContent = S.evet; no.textContent = S.hayir;
// telefonda gölge her karede değil, sahne yerleştikçe bir kez hesaplanır
const MARKS = [11.7, 12.6, 14.9, 21, 27, 33, 38, 44, 47.4];
let hold = 0; const hint = { i: 0, a: 0 };
let shT = -1, noN = -1, fc = 0, T = 0, goal = 0, rew = null, noT = -1, last = 0, vhs = 0, idle = 9, slow = 0; const hov = [0, 0], hovT = [0, 0];
const at = n => !rew && goal === STOP[n] && T >= STOP[n];
const go = n => { goal = STOP[n]; };
function rewind(say) { if (rew || T <= 0) return; rew = { from: T, t: 0, d: say ? 3.4 : 2.6 }; noT = say ? 0 : -1; if (say) noN++; if (say) $('live').textContent = S.hayirCevaplari[noN % S.hayirCevaplari.length]; }
// Kutu yere iner inmez dokunulabilir; erken dokunuş da sayılır, film durmadan devam eder
const giftReady = () => !rew && goal === STOP.gift && T > 10.3;
const press = (b, f) => { b.onpointerdown = f; b.onclick = f; }; // iPhone hareketli düğmede ilk 'click'i yutabiliyor
press(hit, () => { if (at('flake')) { go('gift'); } else if (giftReady()) { go('ask'); $('live').textContent = S.soru.join(' '); } });
press(yes, () => { if (at('ask')) { go('end'); $('live').textContent = `${S.final}. ${NOTE}`; } }); press(no, () => at('ask') && rewind(true));
$('replay').onclick = () => rewind(false);
[yes, no].forEach((b, i) => { b.onpointerenter = b.onfocus = () => hovT[i] = 1; b.onpointerleave = b.onblur = () => hovT[i] = 0; });
addEventListener('pointerleave', () => ptr.live = false); document.documentElement.addEventListener('mouseleave', () => ptr.live = false);
hit.onpointerenter = () => U.hover.value = 1; hit.onpointerleave = () => U.hover.value = 0;
addEventListener('pointermove', e => { ptr.live = true; ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; $('cur').style.transform = `translate(${e.clientX}px,${e.clientY}px)`; $('cur').style.visibility = 'visible'; idle = 0; });
addEventListener('pointerdown', e => { idle = 0; ptr.live = true; ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; U.push.value.add(_c.set((Math.random() - .5) * .3, .12, -.3)); });
addEventListener('pointerdown', e => { if (T > 9 && !rew && !e.target.closest?.('.pill,#ctrl,#hit.on')) shake = .22; });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') ptr.live = false; });

function ui() {
  const f = at('flake') && noT < 0, g = giftReady(), a = at('ask'), on = f || g; ring.className = f ? 'on big' : g && T > 11.8 ? 'on gift' : ''; hit.className = on ? 'on' : ''; hit.setAttribute('aria-label', f ? 'başla' : 'hediyeyi aç');
  if (on) { _a.copy(f ? FLAKE : _b.set(GIFT.x, .4, GIFT.z)).project(cam); const s = `translate(${(_a.x + 1) / 2 * W}px,${(1 - _a.y) / 2 * H}px)`; ring.style.transform = hit.style.transform = s; }
  for (const b of [yes, no]) { b.classList.toggle('on', a); b.disabled = !a; } ctrl.className = T > .5 && !rew && idle < 2.5 ? 'on' : '';
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .1); U.time.value += dt; U.dt.value = dt; idle += dt; fc++; if (LITE) { let m = 0; while (MARKS[m] <= T) m++; if (m !== shT) { shT = m; renderer.shadowMap.needsUpdate = true; } } else if (fc % 3 === 0) renderer.shadowMap.needsUpdate = true; updateTrail(dt); updatePuff(dt);
  ptr.sx += (ptr.x - ptr.sx) * dt * 3; ptr.sy += (ptr.y - ptr.sy) * dt * 3;
  if (rew) { rew.t += dt; const p = clamp(rew.t / rew.d); T = rew.from * (1 - (p * p * (3 - 2 * p))); if (p >= 1) { rew = null; T = goal = 0; } }
  else if (T < goal) { T = Math.min(goal, T + dt); }
  if (noT >= 0) { noT += dt; if (noT > 5.6) noT = -1; }
  vhs += ((rew ? 1 : 0) - vhs) * Math.min(1, dt * 9); glassPass.uniforms.uV.value = vhs < .01 ? 0 : vhs; hov.forEach((h, i) => hov[i] += (hovT[i] - h) * Math.min(1, dt * 10)); glassPass.uniforms.uHv.value.set(...hov);
  // ipucu: bekleme uzadıkça yazı belirir, kutu ara ara zıplar
  const f = at('flake') && noT < 0, g = at('gift'); const rt = Math.min(raw, 1); hold = f || g ? hold + rt : 0; if (f || g) hint.i = g ? 1 : 0;
  hint.a = clamp(hint.a + (hold > (g ? .25 : 1.6) ? rt * 1.6 : -rt * 4)); const ph = hold % 2.1; U.nudge.value = g && hold > .3 && ph < .8 ? Math.sin(ph / .8 * Math.PI) : 0;
  // yavaş makinede çözünürlüğü kademeli düşür
  if (raw < .2 && U.time.value > 3) {
    slow = slow * .97 + (raw > (LITE ? .036 : .03) ? .03 : 0); fast = raw < .021 ? fast + raw : 0;
    if (slow > .8 && scale > LOW && (!LITE || (T === goal && !rew))) { scale = Math.max(LOW, scale - .25); slow = fast = 0; resize(); }
    else if (fast > 4 && scale < TOP && ups < (LITE ? 0 : 4)) { scale = Math.min(TOP, scale + .25); ups++; fast = 0; resize(); }
  }
  render();
}
function render() { apply(T, 1); composer.render(); ink.draw(T, clamp(noT / 2), noT < 0 ? 0 : 1 - smooth(4.6, 5.6, noT), Math.max(0, noN), hint.i, hint.a); ui(); }
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__film = { look: null, seek(t) { rew = null; noT = -1; T = t; goal = Object.values(STOP).find(s => s >= t - 1e-6) ?? STOP.end; render(); }, freeze(t) { this.seek(t); goal = t; }, get T() { return T; }, info: () => ({ hold, hint: { ...hint }, noT, LITE, tris: renderer.info.render.triangles, T, goal, scale, slow, calls: renderer.info.render.calls }) };
renderer.info.autoReset = false;

await Promise.all([document.fonts.load('italic 40px Instrument', 'sözleşme'), document.fonts.load('italic 40px Instrument', 'şıü')]).catch(() => {});
// Isınma: her sahneyi bir kez küçükçe çiz; gölgelendiriciler ve dokular animasyon sırasında değil şimdi hazırlansın
resize(); { const s = scale; scale = .25; resize();
  for (const t of [0, 1, 6, 9.6, 13, 17, 23, 27.5, 30, 33, 38.5, 43, 52]) { T = t; renderer.shadowMap.needsUpdate = true; apply(t, 1); composer.render(); await new Promise(r => setTimeout(r)); }
  scale = s; resize();
  // telefonda uygun çözünürlüğü film başlamadan seç
  if (LITE) { const gl = renderer.getContext(), px = new Uint8Array(4), cost = () => { let b = 0; for (const t of [13.2, 54]) { apply(t, 1); composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const a = performance.now(); for (let i = 0; i < 6; i++) composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); b = Math.max(b, (performance.now() - a) / 6); } return b; };
    const floor = Math.min(TOP, 1.6); while (scale > floor && cost() > 13) { scale = Math.max(floor, scale - .2); resize(); await new Promise(r => setTimeout(r)); } }
  T = 0; renderer.shadowMap.needsUpdate = true; }
ink.warm(); render(); document.body.className = 'up'; last = performance.now(); requestAnimationFrame(frame);
