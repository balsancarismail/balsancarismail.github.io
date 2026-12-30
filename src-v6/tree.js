import { THREE, NOISE, SWAY, swayUniforms, rng, mix, LITE } from './util.js';
export const TREE_H = 5, TS = 1.5, TZ = -1.2; // yerel boy, dünya ölçeği, derinlik
export const treeR = y => y > TREE_H ? 0 : 1.92 * Math.pow(Math.max(0, 1 - y / TREE_H), 1.0) + .012;
const Y = new THREE.Vector3(0, 1, 0);

export function makeTree(U, env) {
  const r = rng(7), group = new THREE.Group();
  // kısa iğneli ince sürgün: x/z iğne boyu, y sürgün boyu ile ölçeklenir
  const np = [], nn = [], na = [], NN = LITE ? 18 : 26;
  for (let i = 0; i < NN; i++) {
    const h = i / NN, a = (i % 2 ? Math.PI : 0) + (i % 2 ? -1 : 1) * (r() * 1.15 - .4), l = (1 - h * .4) * (.85 + r() * .35), w = LITE ? .13 : .1, c = Math.cos(a), s = Math.sin(a);
    np.push(-s * w, h, c * w, s * w, h, -c * w, c * l, h + .2, s * l);
    const nr = r(); for (let k = 0; k < 3; k++) { nn.push(c * .35, .3, .85 + s * .2); na.push(nr, k === 2 ? 1 : 0); }
  }
  const twig = new THREE.BufferGeometry();
  twig.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
  twig.setAttribute('aN', new THREE.Float32BufferAttribute(na, 2));
  twig.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));

  // katman katman dallar → yan dallar → sürgünler
  const M = [], mid = [], wood = [], tips = [], q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = new THREE.Vector3();
  const X = new THREE.Vector3(), Z = new THREE.Vector3(), bas = new THREE.Matrix4();
  const shoot = (p, d, len) => {
    X.crossVectors(d, Y); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, d); q.setFromRotationMatrix(bas.makeBasis(X, d, Z)); q.multiply(q2.setFromAxisAngle(Y, (r() - .5) * .9)); const w = .043 + r() * .014;
    M.push(new THREE.Matrix4().compose(p, q, sc.set(w, len, w))); mid.push(p.clone().addScaledVector(d, len * .5));
  };
  const LAY = 27;
  for (let k = 0; k < LAY; k++) {
    const f = k / (LAY - 1), y1 = .38 + Math.pow(f, 1.02) * 4.38, n = Math.round(mix(13, 7, f)), a0 = r() * 6.28;
    for (let b = 0; b < n; b++) {
      const y0 = y1 + (r() - .5) * .13, a = a0 + (b + (r() - .5) * .7) / n * 6.283, L = treeR(y0) * (.7 + r() * .4) * (k < 2 ? 1.1 : 1);
      const rise = mix(.0, .72, Math.pow(f, 2.1)) + (r() - .5) * .14, sag = mix(.3, .12, f), bend = (r() - .5) * .35;
      const at = s => { const A = a + bend * s * s; return new THREE.Vector3(Math.cos(A) * L * s, Math.max(.05, y0 + L * (rise * s - sag * s + sag * 1.05 * Math.pow(s, 2.6))), Math.sin(A) * L * s); };
      for (let i = 0; i < 6; i++) wood.push([at(i / 6), at((i + 1) / 6), .012 * (1 - i / 8) * (.5 + L * .5)]);
      const m = Math.round(5 + L * 11), bare = f < .08 ? .34 : .14;
      for (let i = 0; i <= m; i++) {
        const s = bare + (1 - bare) * i / m, p = at(s), d = at(Math.min(1, s + .04)).sub(at(s - .04)).normalize(), end = i === m;
        if (!end) shoot(p, d, .1 + (1 - bare) * L / m * .5);
        const side = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(i % 2 ? 1 : -1), l2 = end ? .15 : (.07 + L * .36 * Math.pow(1 - s, .75) * (s < .35 ? .75 : 1)) * (.7 + r() * .6);
        if (!end) d.multiplyScalar(.75).addScaledVector(side, .55 + r() * .4).addScaledVector(Y, r() * .36 - .16).normalize();
        const e = p.clone().addScaledVector(d, l2); e.y = Math.max(.04, e.y + l2 * .08);
        if (l2 > .12) wood.push([p, e, .0045]);
        if (s > .5) tips.push(e);
        // yan dalın ekseni ve üzerindeki küçük sürgünler
        const seg = Math.max(1, Math.round(l2 / .16)); for (let j = 0; j < seg; j++) shoot(p.clone().lerp(e, j / seg), d, l2 / seg * 1.12);
        const cn = Math.floor(l2 / .062);
        for (let j = 1; j < cn; j++) { const u = j / cn, sd = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(j % 2 ? 1 : -1), dd = d.clone().multiplyScalar(.8).addScaledVector(sd, .75).addScaledVector(Y, r() * .5 - .2).normalize(); shoot(p.clone().lerp(e, u), dd, (.045 + l2 * .3 * (1 - u)) * (.7 + r() * .6)); }
      }
    }
  }
  for (let i = 0; i < 34; i++) { const y = 4.5 + i / 34 * .48, a = i * 2.4, d = new THREE.Vector3(Math.cos(a), .9, Math.sin(a)).normalize(); shoot(new THREE.Vector3(0, y, 0), d, .17 * (1 - i / 42)); }

  // sürgünleri karıştır: telefonda yalnız bir bölümü çizilince seyrelme eşit dağılsın
  for (let i = M.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [M[i], M[j]] = [M[j], M[i]]; [mid[i], mid[j]] = [mid[j], mid[i]]; }
  // ampuller gerçek dal uçlarına asılır
  const lights = [], pick = (gap, max, ok, list) => { for (let t = 0; t < 9000 && list.length < max; t++) { const p = tips[(r() * tips.length) | 0]; if (ok(p) && !list.some(l => l.distanceToSquared(p) < gap * gap)) list.push(p.clone()); } return list; };
  pick(.18, 290, p => Math.hypot(p.x, p.z) > treeR(p.y) * .62, lights);
  const hang = pick(.62, 17, p => p.y > .62 && p.y < 4.2 && Math.hypot(p.x, p.z) > treeR(p.y) * .74, []);

  const glow = [], occ = [];
  for (const p of mid) {
    let g = 0; for (const l of lights) { const D = l.distanceToSquared(p); if (D < .22) g += .02 / (D + .02) * (1 - D / .22); }
    glow.push(Math.min(1.5, g)); occ.push(.06 + .94 * Math.min(1, Math.pow(Math.hypot(p.x, p.z) / (treeR(p.y) * .92 + .05), 2.2)));
  }
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uReveal: U.reveal, uGreen: U.green, uLit: U.lit }, swayUniforms(U));
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow,aOcc;attribute vec2 aN;varying vec2 vN2;varying vec4 vT;varying vec3 vW;uniform float uGreen;' + SWAY)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;vN2=aN;vT=vec4(aGlow,aOcc,position.y,fract(float(gl_InstanceID)*.618));')
      .replace('#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(sway((instanceMatrix*vec4(transformed,1.)).xyz),1.);gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vN2;varying vec4 vT;varying vec3 vW;uniform float uReveal,uGreen,uLit;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz=vn(vW*9.)*.5; if(vW.y+nz>uReveal) discard;
        float gr=smoothstep(.12,-.12,vW.y+nz*.6-uGreen);
        vec3 green=mix(vec3(.009,.025,.011),vec3(.030,.052,.018),vT.w*.5+vN2.x*.5)*(.45+.55*vT.z+.5*vN2.y)*(.55+.9*vN2.x*vN2.x);
        vec3 frost=vec3(.42,.48,.66)*(.5+.7*vT.z);
        diffuseColor.rgb=mix(frost,green,gr)*vT.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.3)*vT.x*3.6*(.35+1.1*vN2.x)*gr*uLit;
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.75,.85,1.2)*.42*(1.-gr);
        totalEmissiveRadiance+=vec3(1.,.6,.2)*smoothstep(.1,0.,abs(vW.y+nz*.6-uGreen))*.35*step(.05,uGreen)*step(uGreen,5.3);`);
  };
  twig.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(glow), 1));
  twig.setAttribute('aOcc', new THREE.InstancedBufferAttribute(new Float32Array(occ), 1));
  const twigs = new THREE.InstancedMesh(twig, mat, M.length); twigs.receiveShadow = true;
  M.forEach((m, i) => twigs.setMatrixAt(i, m)); twigs.frustumCulled = false; group.add(twigs);
  // gölge için sade vekil: iğneler yerine sürgün başına üç ince üçgen
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-.7, .1, 0, .1, 0, 0, -.5, .75, 0, .7, .1, 0, -.1, 0, 0, .5, .75, 0, -.35, .5, 0, .35, .5, 0, 0, 1.1, 0], 3));
  const proxy = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), M.length);
  proxy.instanceMatrix = twigs.instanceMatrix; if (LITE) twigs.count = proxy.count = M.length * .78 | 0; proxy.castShadow = true; proxy.frustumCulled = false; group.add(proxy);

  // gövde ve dal iskeleti
  const bark = new THREE.MeshLambertMaterial({ color: 0x1c1009 });
  bark.onBeforeCompile = s => { Object.assign(s.uniforms, swayUniforms(U)); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SWAY)
    .replace('#include <project_vertex>', `vec4 lp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        lp=instanceMatrix*lp;lp.xyz=sway(lp.xyz);
      #endif
      vec4 mvPosition=modelViewMatrix*lp;gl_Position=projectionMatrix*mvPosition;`); };
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.015, .13, TREE_H, 10), bark); trunk.position.y = TREE_H / 2;
  const br = new THREE.InstancedMesh(new THREE.CylinderGeometry(.8, 1, 1, LITE ? 3 : 5, 1, LITE), bark, wood.length), m4 = new THREE.Matrix4();
  wood.forEach(([p, e, w], i) => { const d = e.clone().sub(p), l = d.length(); q.setFromUnitVectors(Y, d.normalize()); br.setMatrixAt(i, m4.compose(p.clone().add(e).multiplyScalar(.5), q, sc.set(w, l * 1.04, w))); });
  br.frustumCulled = false; group.add(trunk, br);

  // ampuller
  const lg = new THREE.BufferGeometry().setFromPoints(lights.map(p => p.clone().multiply(new THREE.Vector3(1.025, 1, 1.025))));
  lg.setAttribute('aS', new THREE.Float32BufferAttribute(lights.map(() => r()), 1));
  const bulbs = new THREE.Points(lg, new THREE.ShaderMaterial({
    uniforms: { uGreen: U.green, uTime: U.time, uPx: U.px, uLit: U.lit, ...swayUniforms(U) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: SWAY + `attribute float aS;uniform float uGreen,uTime,uPx,uLit;varying float vA;
      void main(){vec4 m=modelViewMatrix*vec4(sway(position),1.);vec3 dp=position-uPtr;gl_Position=projectionMatrix*m;
      vA=smoothstep(0.,.3,uGreen-position.y)*(.72+.28*sin(uTime*(1.+aS*2.)+aS*40.))*uLit*(1.+1.3*exp(-dot(dp,dp)*3.));gl_PointSize=.56*uPx/-m.z;}`,
    fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
      float c=smoothstep(.085,.045,d),h=pow(1.-d,2.2);gl_FragColor=vec4((vec3(1.,.8,.48)*c*2.4+vec3(1.,.55,.2)*h*.125)*vA,1.);}`
  })); bulbs.frustumCulled = false; group.add(bulbs);

  // cam toplar
  const balls = new THREE.Group(), sph = new THREE.SphereGeometry(.1, 40, 28).translate(0, -.112, 0), cap = new THREE.CylinderGeometry(.015, .018, .026, 12);
  const gold = new THREE.MeshStandardMaterial({ color: 0xc9a060, metalness: 1, roughness: .3, envMap: env });
  hang.forEach((h, i) => {
    const kind = h.y < 1.5 && i % 2 ? 1 : i % 5 < 3 ? 0 : 2, S = .85 + r() * .4;
    const mt = new THREE.MeshPhysicalMaterial({ color: [0x14257a, 0x560812, 0x4a5270][kind], metalness: .35, roughness: .05, envMap: env, envMapIntensity: .75, transparent: true, opacity: [.82, .88, .5][kind] });
    const b = new THREE.Mesh(sph, mt); b.position.set(h.x * 1.02, h.y - .02, h.z * 1.02); b.userData = { y: h.y, S };
    const c = new THREE.Mesh(cap, gold); b.userData.p = [0, 0, 0, 0]; b.add(c); balls.add(b);
  });
  group.add(balls);

  // ağacı oluşturan kar taneleri
  const cnt = 15000, tg = new Float32Array(cnt * 3), rn = new Float32Array(cnt * 3), v = new THREE.Vector3();
  for (let i = 0; i < cnt; i++) { v.set(0, r(), 0).applyMatrix4(M[(r() * M.length) | 0]); v.toArray(tg, i * 3); rn[i * 3] = r(); rn[i * 3 + 1] = r(); rn[i * 3 + 2] = r(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(tg, 3)); pg.setAttribute('aR', new THREE.BufferAttribute(rn, 3));
  const fall = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: { uT: U.T, uPx: U.px, uGreen: U.green }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aR;uniform float uT,uPx,uGreen;varying float vA;
      void main(){float t0=1.+position.y*.62+aR.x*1.1,k=clamp((uT-t0)/2.,0.,1.);k=1.-pow(1.-k,2.);
      vec3 s=position*vec3(.7,1.,.7)+vec3((aR.y-.5)*2.6,3.6+aR.z*3.,(aR.x-.5)*2.6);
      vec3 p=mix(s,position,k);p.xz+=vec2(sin(uT*2.+aR.x*30.),cos(uT*1.7+aR.y*30.))*.18*(1.-k);
      vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
      vA=smoothstep(.4,1.6,uT)*smoothstep(.0,.25,position.y+.2-uGreen)*(.35+.65*aR.z)*(1.-.55*k);gl_PointSize=(.017+.022*aR.y)*uPx/-m.z;}`,
    fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.75,.82,1.)*smoothstep(1.,.2,d)*vA,1.);}`
  })); fall.frustumCulled = false; group.add(fall);

  group.scale.setScalar(TS); group.position.z = TZ;
  return { group, update(T) {
    proxy.visible = T > 8; twigs.visible = br.visible = trunk.visible = U.reveal.value > .1;
    fall.visible = T > .3 && T < 10; bulbs.visible = U.green.value > .2;
    for (const b of balls.children) { const k = Math.min(1, Math.max(0, (U.green.value - b.userData.y) * 2)); b.visible = k > 0; b.scale.setScalar(k * b.userData.S || .001); 
      // sarkaç: imleç geçince sallanır
      const p = b.userData.p, dt = U.dt.value, d2 = b.position.distanceToSquared(U.ptrL.value), f = Math.exp(-d2 * 3.5), q = U.pushL.value;
      p[2] += (-p[0] * 26 - p[2] * 1.5 + q.x * f * 260 + Math.sin(U.time.value + b.position.x * 9) * .25) * dt; p[3] += (-p[1] * 26 - p[3] * 1.5 + q.z * f * 260 + Math.cos(U.time.value * .8 + b.position.y * 9) * .25) * dt;
      p[0] = Math.max(-.9, Math.min(.9, p[0] + p[2] * dt)); p[1] = Math.max(-.9, Math.min(.9, p[1] + p[3] * dt)); b.rotation.set(-p[1], b.position.x * 7, p[0]); }
  } };
}
