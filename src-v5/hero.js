import { THREE, NOISE, rng, surface, smooth, K, clamp, dissolve } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { bowGeo, roseGeo, roseMat, GIFT } from './props.js';
export const HERO = new THREE.Vector3(0, 1.72, 3.2);
const V2 = (...a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i], a[i + 1])); return o; };
const lathe = (pts, n = 72, k = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(k), n);
const plain = g => { const o = g.index ? g.toNonIndexed() : g; const r = new THREE.BufferGeometry(); r.setAttribute('position', o.attributes.position); return r; };

/** Yüzeye toplanan / dağılan altın tozlar */
function dust(geos, d, U, n = 6000, size = .011) {
  const smp = new MeshSurfaceSampler(new THREE.Mesh(mergeGeometries(geos.map(plain)))).build(), p = new Float32Array(n * 3), a = new Float32Array(n * 3), v = new THREE.Vector3(), r = rng(n);
  for (let i = 0; i < n; i++) { smp.sample(v); v.toArray(p, i * 3); a.set([r(), r(), r()], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uD: d, uPx: U.px, uTime: U.time },
    vertexShader: NOISE + `attribute vec3 aR;uniform float uD,uPx,uTime;varying float vA;void main(){float k=clamp(uD*1.7-aR.x*.7,0.,1.),s=1.-k;s*=s;
      vec3 f=vec3(vn(position*2.+uTime*.3),vn(position*2.+9.+uTime*.3),vn(position*2.+19.-uTime*.3))-.5;float a=s*2.5*(aR.y+.3);
      vec3 q=position;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz*(1.+s*.45*aR.z);q+=f*s*1.1;q.y+=s*(aR.y-.35)*.9;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;
      vA=smoothstep(0.,.3,k)*(1.-smoothstep(.93,1.,uD))*(.4+.6*aR.z);gl_PointSize=${size}*(.6+aR.y)*uPx/-m.z;}`,
    fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.74,.42)*smoothstep(1.,.1,d)*vA*.8,1.);}` }));
  m.frustumCulled = false; return m;
}

export function makeHeroes(scene, U, env) {
  const grp = () => { const g = new THREE.Group(); g.position.copy(HERO); scene.add(g); return g; }, D = () => ({ value: 0 });
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, envMap: env, side: THREE.DoubleSide, ...o });
  // ——— kahve
  const cd = D(), coffee = grp();
  const cup = lathe(V2(.0, -.36, .2, -.37, .23, -.33, .34, -.22, .46, -.02, .53, .2, .56, .3, .545, .305, .51, .2, .44, -.02, .3, -.22, 0, -.28));
  const handle = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.5, .2, 0], [.68, .25, 0], [.8, .14, 0], [.74, -.04, 0], [.58, -.12, 0], [.4, -.1, 0]].map(p => new THREE.Vector3(...p))), 40, .036, 12).scale(1, 1, 1.35);
  const saucer = lathe(V2(0, -.4, .3, -.4, .36, -.38, .75, -.31, 1.02, -.24, 1.03, -.225, .75, -.285, .36, -.345, 0, -.35), 96);
  const rim = mergeGeometries([new THREE.TorusGeometry(.553, .008, 8, 90).rotateX(Math.PI / 2).translate(0, .304, 0), new THREE.TorusGeometry(1.034, .007, 8, 110).rotateX(Math.PI / 2).translate(0, -.232, 0)]);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  { const g = x.createRadialGradient(256, 256, 60, 256, 256, 256); g.addColorStop(0, '#8a4a20'); g.addColorStop(.8, '#6a3212'); g.addColorStop(1, '#3a1808'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    const heart = k => { x.beginPath(); x.moveTo(256, 256 + 130 * k); x.bezierCurveTo(256 - 210 * k, 256 + 20 * k, 256 - 150 * k, 256 - 150 * k, 256, 256 - 55 * k); x.bezierCurveTo(256 + 150 * k, 256 - 150 * k, 256 + 210 * k, 256 + 20 * k, 256, 256 + 130 * k); };
    for (const [k, c] of [[1.12, '#f3e0c2'], [1.02, '#7a3d18'], [.94, '#f3e0c2'], [.84, '#7a3d18'], [.76, '#fbeed8']]) { x.fillStyle = c; heart(k); x.fill(); } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const porcelain = dissolve(std(0xe6ddd0, { roughness: .22, envMapIntensity: .45 }), cd, 4);
  const cups = new THREE.Group(); cups.rotation.set(.3, .25, 0); coffee.add(cups);
  const liquid = new THREE.CircleGeometry(.515, 64).rotateX(-Math.PI / 2).translate(0, .215, 0);
  cups.add(new THREE.Mesh(cup, porcelain), new THREE.Mesh(handle, porcelain), new THREE.Mesh(saucer, porcelain), new THREE.Mesh(rim, dissolve(std(0xd0a050, { metalness: 1, roughness: .25 }), cd, 4)),
    new THREE.Mesh(liquid, dissolve(std(0xffffff, { map: tex, roughness: .4, envMapIntensity: .3 }), cd, 4)), dust([cup, handle, saucer], cd, U));
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35).translate(0, .88, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uA: D() },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `varying vec2 vU;uniform float uTime,uA;void main(){float y=vU.y,x=(vU.x-.5)*2.;x+=(fbm(vec3(y*2.2-uTime*.35,x*.6,uTime*.1))-.5)*1.5*y;
      float n=fbm(vec3(x*3.4,y*2.4-uTime*.45,uTime*.12));float f=pow(1.-abs(n-.48)*2.,9.);float m=exp(-x*x*(9.-6.*y))*smoothstep(0.,.12,y)*pow(1.-y,1.1);gl_FragColor=vec4(vec3(.95,.92,.9),f*m*uA*.85);}` })); steam.renderOrder = 3; coffee.add(steam);

  // ——— dağ
  const md = D(), mount = grp(), warm = D(), r = rng(9);
  const grid = Array.from({ length: 65536 }, () => r()), vn2 = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w), g = (p, q) => grid[((p & 255) + (q & 255) * 256)]; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t; };
  const ridge = (a, b) => { let s = 0, m = .5, f = 1, w = 1; for (let o = 0; o < 6; o++) { let n = 1 - Math.abs(vn2(a * f + o * 13, b * f + o * 7) * 2 - 1); n *= n * w; w = clamp(n * 1.7); s += n * m; m *= .5; f *= 2.05; } return s; };
  const peak = (a, b, c, d, h, w) => h * Math.max(0, 1 - Math.hypot(a - c, (b - d) * 1.1) / w);
  const mg = surface((u, v, o) => { const a = (u - .5) * 2.7, b = (v - .5) * 1.9, e = smooth(1.36, .75, Math.hypot(a, b * 1.35));
    const base = Math.max(peak(a, b, -.05, 0, 1.25, 1.05), peak(a, b, .72, .05, .85, .62), peak(a, b, -.72, .1, .5, .7)); o.set(a, (base * (.62 + .5 * ridge(a * 1.9 + 5, b * 1.9 + 3)) + ridge(a * 3, b * 3) * .16) * e - .52, b); }, 210, 150);
  const mm = dissolve(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), md, 4.5, `
    vec3 fn=normalize(cross(dFdx(vDP),dFdy(vDP)));float up=abs(fn.y);float sn=smoothstep(.36,.56,up+(vn(vDP*9.)-.5)*.34+(vDP.y+.1)*.16);
    diffuseColor.rgb=mix(vec3(.06,.05,.06)*(.6+vn(vDP*24.)),vec3(.86,.89,.97),sn);float ed=length(vDP.xz*vec2(1.,1.35))+(vn(vDP*7.)-.5)*.35;if(ed>1.12)discard;diffuseColor.rgb*=smoothstep(-.56,-.3,vDP.y);`);
  const mw = new THREE.Group(); mw.rotation.x = .12; mount.add(mw); mw.add(new THREE.Mesh(mg, mm), dust([mg], md, U, 7000));
  const clouds = []; for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uA: D(), uS: { value: i * 3.7 }, uW: warm },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + `varying vec2 vU;uniform float uTime,uA,uS,uW;void main(){vec2 p=(vU-.5)*2.;float n=fbm(vec3(p.x*2.2+uTime*.06,p.y*2.6,uS+uTime*.05));float a=smoothstep(.36,.72,n)*smoothstep(1.,.2,length(p));gl_FragColor=vec4(mix(vec3(.17,.2,.32),vec3(.5,.32,.2),uW),a*uA*.75);}` }));
    c.position.set((i / 6 - .5) * 2.4, -.5 + (i % 3) * .06, .45 + (i % 2) * .45); c.renderOrder = 3; clouds.push(c); mount.add(c); }

  // ——— kadehler
  const gd = D(), glasses = grp(), bowl = lathe(V2(.012, -.08, .1, -.06, .27, .04, .36, .2, .38, .36), 72), foot = lathe(V2(.02, -.08, .016, -.2, .014, -.45, .02, -.68, .07, -.73, .29, -.755), 64), gr = new THREE.TorusGeometry(.38, .005, 8, 80).rotateX(Math.PI / 2).translate(0, .36, 0);
  const wine = mergeGeometries([lathe(V2(0, -.06, .1, -.045, .26, .05, .335, .17, .352, .22), 64), new THREE.CircleGeometry(.352, 64).rotateX(-Math.PI / 2).translate(0, .22, 0)].map(g => g.index ? g : g));
  const glassMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uD: gd },
    vertexShader: 'varying vec3 vN,vV,vDP;void main(){vDP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: NOISE + `varying vec3 vN,vV,vDP;uniform float uD;void main(){float n=vn(vDP*5.)*.65+vn(vDP*13.)*.35,c=uD*1.2-.1;if(n>c)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float f=pow(1.-abs(dot(N,vV)),2.2);
      vec3 R=reflect(-vV,N);float hl=smoothstep(.93,.99,dot(R,normalize(vec3(-.55,.5,.65))))+.6*smoothstep(.95,.99,dot(R,normalize(vec3(.8,.25,.5))));
      vec3 col=vec3(.75,.8,.95)*f*.75+vec3(1.,.85,.6)*hl*.9+vec3(1.,.62,.24)*1.7*smoothstep(.045,0.,c-n)*step(uD,.995);gl_FragColor=vec4(col+.02,clamp(.07+f*.6+hl*.6,0.,1.));}` });
  const wineMat = dissolve(new THREE.MeshStandardMaterial({ color: 0xbfa040, emissive: 0x5a4408, emissiveIntensity: .45, roughness: .15, envMap: env, envMapIntensity: .5, transparent: true, opacity: .8, side: THREE.DoubleSide }), gd, 5);
  const pair = [-1, 1].map(s => { const g = new THREE.Group(); const rimM = new THREE.Mesh(gr, glassMat); g.add(new THREE.Mesh(wine, wineMat), new THREE.Mesh(foot, glassMat), new THREE.Mesh(bowl, glassMat), rimM, dust([bowl, foot, gr], gd, U, 3500, .009)); g.userData.s = s; glasses.add(g); return g; });

  // ——— patlamış mısır + kıvılcım çeşmesi
  const kern = mergeGeometries(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, y = 1 - 2 * (i + .5) / 9, c = Math.sqrt(1 - y * y), g = new THREE.SphereGeometry(.03 + r() * .013, 14, 10), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const k = 1 + .18 * Math.sin(p.getX(j) * 150 + i) * Math.cos(p.getY(j) * 140); p.setXYZ(j, p.getX(j) * k, p.getY(j) * k, p.getZ(j) * k); } return g.translate(Math.cos(a) * c * .038, y * .03, Math.sin(a) * c * .038); })); kern.computeVertexNormals();
  const pop = new THREE.InstancedMesh(kern, std(0xf4ead2, { roughness: .75, envMapIntensity: .5, emissive: 0x4a3010, emissiveIntensity: .5 }), 26); pop.frustumCulled = false; scene.add(pop);
  const ker = Array.from({ length: 26 }, (_, i) => ({ t: 37.7 + i * .1, vx: (r() - .5) * 1.5, vy: 3.1 + r() * 1.5, vz: (r() - .3) * .9, a: r() * 6, w: 2 + r() * 4 }));
  const fn = 620, fp = new Float32Array(fn * 6), fa = new Float32Array(fn * 8); for (let i = 0; i < fn; i++) { const a = [r(), r(), r()]; for (let e = 0; e < 2; e++) fa.set([...a, e], i * 8 + e * 4); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aR', new THREE.BufferAttribute(fa, 4));
  const fount = new THREE.LineSegments(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, uA: D() },
    vertexShader: `attribute vec4 aR;uniform float uTime,uA;varying float vA;void main(){float q=fract(uTime*.75+aR.x)*1.15,t=q-aR.w*.035;t=max(t,0.);float a=aR.y*6.283;vec2 d=vec2(cos(a),sin(a))*sqrt(aR.z);
      vec3 p=vec3(d.x*.14,.35,d.y*.14)+vec3(d.x*.75*t,(3.1+1.7*aR.y)*t-1.5*t*t,d.y*.6*t);vA=uA*(1.-q/1.15)*(1.-.85*aR.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying float vA;void main(){gl_FragColor=vec4(vec3(1.,.82,.52)*vA*1.7,1.);}' })); fount.position.copy(GIFT); fount.frustumCulled = false; scene.add(fount);

  // ——— buket
  const bd = D(), bouquet = grp(), wrap = [];
  for (let l = 0; l < 3; l++) wrap.push(surface((u, v, o) => { const a = u * Math.PI * 2 + l * .7, w = .5 + .5 * Math.cos(a * 5 + l), R = .07 + Math.pow(v, 1.15) * (.66 + l * .04) + v * v * v * w * .13, back = Math.sin(a) < 0 ? .16 * -Math.sin(a) : 0;
    o.set(Math.cos(a) * R, -.95 + v * (1.02 + w * .1 + back - l * .05) , Math.sin(a) * R * .85); }, 90, 24));
  wrap.push(surface((u, v, o) => { const a = u * Math.PI * 2, R = .07 + v * .13 * (1 + .3 * Math.sin(a * 6)); o.set(Math.cos(a) * R, -.95 - v * .24, Math.sin(a) * R); }, 48, 6));
  const wg = mergeGeometries(wrap), paper = dissolve(new THREE.MeshStandardMaterial({ color: 0xe0d8c8, emissive: 0xffb870, emissiveIntensity: .12, roughness: .8, side: THREE.DoubleSide }), bd, 3, 'diffuseColor.rgb*=.72+.5*fbm(vDP*vec3(7.,3.,7.));');
  const bw = new THREE.Mesh(bowGeo(.95).rotateX(Math.PI / 2 - .15).translate(0, -.93, .13), std(0xb3101a, { roughness: .4 })); bouquet.add(new THREE.Mesh(wg, paper), bw, dust([wg], bd, U, 7000));
  const RN = 31, heads = new THREE.InstancedMesh(roseGeo(), roseMat(), RN), pos = [];
  for (let i = 0; i < RN; i++) { const f = (i + .5) / RN, a = i * 2.39996, ph = Math.acos(1 - f * .86); pos.push({ d: new THREE.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a) * .88), s: 1.18 + r() * .28, t: r() }); }
  heads.frustumCulled = false; bouquet.add(heads);
  const el = [], one = surface((u, v, o) => { const a = u * 6.283; o.set(Math.cos(a) * .045 * v, .012 * v * v, Math.sin(a) * .045 * v + .045); }, 10, 2);
  for (let k = 0; k < 9; k++) { const a = k * .7 + .2, n = new THREE.Vector3(Math.cos(a), .55, Math.sin(a)).normalize(); for (let j = 0; j < 7; j++) el.push(one.clone().rotateZ(j % 2 ? .9 : -.9).rotateY(-a + j).translate(n.x * (.5 + j * .055), n.y * (.42 + j * .075) - .05, n.z * (.45 + j * .05))); }
  const euc = new THREE.Mesh(mergeGeometries(el), std(0x4e6a5c, { roughness: .7, envMapIntensity: .2 })); bouquet.add(euc);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q2 = new THREE.Quaternion();
  return { update(T, cam) {
    const t = U.time.value;
    cd.value = K(T, 21.2, 0, 23.2, 1, 25.4, 1, 26.7, 0); coffee.visible = cd.value > .001; cups.rotation.set(.3 + U.tilt.value.y * .14, .25 + (T - 24) * .09 + U.tilt.value.x * .3, 0); coffee.position.y = HERO.y + Math.sin(t * .8) * .02; steam.material.uniforms.uA.value = smooth(.7, 1, cd.value);
    md.value = K(T, 26.4, 0, 28.3, 1, 30.9, 1, 32.2, 0); mount.visible = md.value > .001; mw.rotation.set(.12 + U.tilt.value.y * .1, -.25 + (T - 27) * .07 + U.tilt.value.x * .28, 0); warm.value = smooth(28.8, 30.4, T);
    clouds.forEach((c, i) => { c.material.uniforms.uA.value = K(T, 26.6, 0, 28, 1, 31.2, 1, 32.4, 0); c.position.x = (i / 6 - .5) * 2.4 + Math.sin(t * .15 + i) * .15; });
    gd.value = K(T, 32, 0, 33.7, 1, 36.2, 1, 37.4, 0); glasses.visible = gd.value > .001;
    const cl = K(T, 33.4, 0, 34.6, 1, 34.9, .72, 36.4, .5), sh = T > 34.6 ? Math.exp(-(T - 34.6) * 4) * Math.sin((T - 34.6) * 40) * .02 : 0;
    pair.forEach(g => { const s = g.userData.s; g.position.set(s * (.68 - .22 * cl + sh), .15, 0); g.rotation.z = s * cl * .27; g.rotation.x = .16 + U.tilt.value.y * .1; g.rotation.y = U.tilt.value.x * .3; });
    fount.material.uniforms.uA.value = K(T, 37.4, 0, 38, 1, 39.6, 1, 41, 0); fount.visible = fount.material.uniforms.uA.value > .01;
    pop.visible = T > 37.6 && T < 45; if (pop.visible) { ker.forEach((k, i) => { const u = Math.max(0, T - k.t), y = .4 + k.vy * u - 1.7 * u * u, g = u > 0 && y > .06 ? 1 : 0, l = Math.min(u, (k.vy + Math.sqrt(k.vy * k.vy + 6.8 * .34)) / 3.4);
      m.compose(v.set(GIFT.x + k.vx * l, Math.max(y, .07), GIFT.z + k.vz * l + .1), q.setFromEuler(e.set(k.a + l * k.w, k.a * 2 + l * k.w, 0)), s3.setScalar(u > 0 ? Math.min(1, u * 6) * smooth(45, 43.6, T) + 1e-4 : 1e-4)); pop.setMatrixAt(i, m); }); pop.instanceMatrix.needsUpdate = true; }
    bd.value = K(T, 39.6, 0, 41.3, 1); bouquet.visible = bd.value > .001;
    const go = smooth(44.6, 47.2, T); bouquet.position.lerpVectors(HERO, v.set(GIFT.x, .93, GIFT.z), go); bouquet.position.y += Math.sin(go * Math.PI) * .3 + (1 - go) * Math.sin(t * .9) * .02; bouquet.scale.setScalar(1 - .47 * go); bouquet.rotation.set(.3 * (1 - go) + .12, Math.sin(T * .35) * .25 + U.tilt.value.x * .3, 0);
    bw.scale.setScalar(smooth(40.8, 41.4, T) || .001); bw.visible = go < .8; euc.scale.setScalar(smooth(41.6, 42.6, T) || .001);
    if (bouquet.visible) { pos.forEach((p, i) => { const k = smooth(41 + p.t * 1.1, 41.7 + p.t * 1.1, T); q.setFromUnitVectors(up, p.d); q.multiply(q2.setFromAxisAngle(up, i)); m.compose(v.copy(p.d).multiply(s3.set(.5, .4, .5)).multiplyScalar(.6 + .4 * k).add(s3.set(0, .03, 0)), q, s3.setScalar(k * p.s + 1e-4)); heads.setMatrixAt(i, m); }); heads.instanceMatrix.needsUpdate = true; }
  } };
}

/** Açılıştaki buz kristali */
export function makeFlake(scene, U, at) {
  const shapes = [], el = (cx, cy, rx, ry, a) => { const s = new THREE.Shape(); const n = 26; for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, w = 1 + .05 * Math.sin(i * 5.1), x = Math.cos(t) * rx * w, y = Math.sin(t) * ry * w * (1 - .25 * Math.sin(t) * 0), X = cx + x * Math.cos(a) - y * Math.sin(a), Y = cy + x * Math.sin(a) + y * Math.cos(a); i ? s.lineTo(X, Y) : s.moveTo(X, Y); } shapes.push(s); };
  el(0, .33, .021, .34, 0);
  for (let i = 0; i < 8; i++) { const y = .1 + i * .058, l = [.02, .034, .05, .064, .078, .066, .04, .025][i]; for (const s of [-1, 1]) el(s * l * .75, y + l * .75, i > 1 && i < 6 && i % 2 ? .014 : .006, l, -s * .8); }
  for (const s of [-1, 1]) { el(s * .1, .71, .034, .1, -s * .75); el(s * .04, .86, .012, .038, -s * .7); el(s * .035, .94, .01, .032, -s * .7); }
  el(0, .73, .03, .06, 0); el(0, .83, .033, .05, 0); el(0, .92, .026, .05, 0); el(0, .98, .015, .04, 0);
  const arm = new THREE.ExtrudeGeometry(shapes, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .016, bevelSegments: 3 }).translate(0, 0, -.006);
  const g = mergeGeometries(Array.from({ length: 6 }, (_, i) => arm.clone().rotateZ(i * Math.PI / 3))), d = { value: 1 }, grp = new THREE.Group(); grp.position.copy(at); scene.add(grp);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 2.16), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uD: d, uL: { value: new THREE.Vector3() }, uTime: U.time, uMap: { value: U.crystals.hero }, uCur: U.ptr },
    vertexShader: 'varying vec2 vU;varying vec3 vW,vT,vB,vN;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;mat3 m=mat3(modelMatrix);vT=normalize(m[0]);vB=normalize(m[1]);vN=normalize(m[2]);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: NOISE + `varying vec2 vU;varying vec3 vW,vT,vB,vN;uniform float uD,uTime;uniform vec3 uL,uCur;uniform sampler2D uMap;
      float ice(vec2 u){vec2 d=texture2D(uMap,u).xy;float t=clamp(-d.x/.026,0.,1.);return sqrt(t*(2.-t))*.017-exp(-d.y/.0045)*.0045*step(d.x,0.);}
      void main(){vec3 V=normalize(cameraPosition-vW);vec3 vt=vec3(dot(V,vT),dot(V,vB),dot(V,vN));vec2 px=vt.xy/max(abs(vt.z),.3)/2.16;
        vec2 uf=vU-px*.012,ub=vU+px*.02;float dF=texture2D(uMap,uf).x,dB=texture2D(uMap,ub).x,aw=max(fwidth(dF),.0012);
        float aF=smoothstep(aw,-aw,dF),aB=smoothstep(aw,-aw,dB)*(1.-aF);if(aF+aB<.004)discard;
        vec2 p=(vU-.5)*2.16;float n=vn(vec3(p*9.,2.))*.6+vn(vec3(p*24.,5.))*.4,c=uD*1.2-.1;if(n>c)discard;
        vec2 e=vec2(.0011,0.);float h0=ice(uf);vec2 g=vec2(ice(uf+e.xy)-h0,ice(uf+e.yx)-h0)/(e.x*2.16);
        vec3 gr=vec3(vn(vec3(p*95.,1.)),vn(vec3(p*95.,8.)),0.)-.5;vec3 nt=normalize(vec3(-g*1.25+gr.xy*.75,1.));
        vec3 N=normalize(vT*nt.x+vB*nt.y+vN*nt.z*sign(vt.z));vec3 Lv=uL-vW;float dl=length(Lv);vec3 L=Lv/dl;vec3 C=uCur+vec3(0.,0.,.35)-vW;float dc=length(C);
        float edge=exp(-abs(dF+.006)/.0062),inner=smoothstep(-.012,-.03,dF),fr=pow(1.-abs(dot(N,V)),1.5);
        float frost=fbm(vec3(p*46.,3.)),glow=.115/(dl*dl*5.5+.035);
        vec3 cold=vec3(.62,.72,1.),warm=vec3(1.,.6,.27);
        vec3 col=vec3(.022,.028,.048)*(.4+1.2*frost*frost*2.)+cold*edge*(.1+.95*frost*frost)+cold*fr*.16+cold*pow(max(0.,dot(N,normalize(vec3(-.45,.75,.6)))),8.)*.4;
        col+=warm*glow*(.1+.5*frost+edge*.6+.6*pow(max(0.,dot(N,L)*.5+.5),3.));
        col+=warm*.03/(dc*dc+.03)*(.15+edge*.9+.6*max(0.,dot(N,C/dc)));
        vec2 cell=floor(p*170.);float sp=h31(vec3(cell,2.));col+=vec3(.9,.95,1.)*step(.985,sp)*pow(.5+.5*sin(uTime*2.2+sp*900.+dot(vt.xy,vec2(60.,40.))),6.)*1.3*(.35+edge);
        col=mix(cold*.13+warm*glow*.35,col,aF/(aF+aB));
        col+=vec3(1.,.62,.24)*2.4*smoothstep(.07,0.,c-n)*step(uD,.99);gl_FragColor=vec4(col,max(aF*mix(.97,.86,inner),aB*.7));}` }));
  grp.add(mesh, dust([g], d, U, 7000, .006)); grp.scale.setScalar(.56);
  // buzun ardındaki yumuşak sıcak ışık
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;uniform float uA;void main(){float d=length(vU),e=smoothstep(1.,.3,d);gl_FragColor=vec4((vec3(1.,.6,.27)*exp(-d*d*38.)*.2+vec3(1.,.45,.16)*exp(-d*4.2)*.035)*e*uA,1.);}' }));
  halo.renderOrder = -1; scene.add(halo);
  return { update(T, light) { d.value = 1 - smooth(.05, 1.5, T); halo.visible = T < 1.2; halo.position.copy(light); halo.material.uniforms.uA.value = (1 - smooth(.2, 1.2, T)) * (.92 + .08 * Math.sin(U.time.value * 1.6)); grp.visible = T < 1.5; grp.rotation.set(Math.sin(U.time.value * .4) * .14 + U.tilt.value.y * .4, Math.sin(U.time.value * .3) * .28 + U.tilt.value.x * .45, .18 + U.time.value * .05); mesh.material.uniforms.uL.value.copy(light); } };
}
