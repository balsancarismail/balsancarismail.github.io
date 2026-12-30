import { THREE, NOISE, rng, surface, smooth, mix, clamp, dissolve, LITE } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const rbox = (w, h, d, y) => new RoundedBoxGeometry(w, h, d, 3, .014).translate(0, y, 0);
/** Kâğıt dokusu: ince lif ve hafif leke */
const paperize = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=(.86+.2*fbm(vO*4.))*(.98+.04*vn(vO*150.))*mix(.72,1.,smoothstep(0.,.3,vO.y));'); }; return m; };
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const GIFT = new THREE.Vector3(0, 0, 2.7);

/** Kurdele fiyongu */
export function bowGeo(s = 1) {
  const parts = [], w = .135;
  for (const sg of [-1, 1]) for (const tilt of [0, .55]) parts.push(surface((u, v, o) => {
    const a = u * Math.PI * 2, r = (.27 - tilt * .1); const x = (1 - Math.cos(a)) * .5 * r * 1.15, y = Math.sin(a) * r * .36 + x * (.35 + tilt);
    const ww = w * (.35 + .65 * Math.sin(a / 2)); o.set(sg * x, y + .02, (v - .5) * ww * 1.8 + tilt * sg * .22 * x * 3);
  }, 28, 4));
  for (const sg of [-1, 1]) parts.push(surface((u, v, o) => o.set(sg * u * .34, .035 + Math.sin(u * 5) * .03 * (1 - u) - u * .02, (v - .5) * w * (.7 + u * .6) + u * .17 * sg + .06 * u), 14, 3));
  parts.push(new THREE.SphereGeometry(.045, 12, 8).scale(1.1, .85, 1.1).translate(0, .035, 0));
  parts.forEach(p => p.index || p); return mergeGeometries(parts).rotateX(.22).scale(s, s, s);
}
/** Gül başı: ortada sıkı tomurcuk, dışında üst üste binen, dudağı kıvrık kâse yapraklar */
export function roseGeo() {
  const parts = [], col = [], r = rng(5);
  // [yaprak sayısı, yarıçap, yükseklik, taban, yaprak genişliği (rad), dudak kıvrımı]
  const rings = [[3, .02, .128, .022, 2.5, 0], [4, .037, .132, .016, 2.0, .003], [5, .056, .13, .01, 1.7, .007], [5, .075, .127, .004, 1.65, .010], [6, .094, .12, -.003, 1.5, .015], [6, .111, .106, -.008, 1.5, .026], [7, .124, .082, -.014, 1.3, .044]];
  rings.forEach(([n, R, H, y0, W, lip], k) => {
    for (let i = 0; i < n; i++) {
      const a = (i + k * .47) / n * Math.PI * 2 + (r() - .5) * .22, h = H * (.93 + r() * .13), rr = R + (r() - .5) * .002, ph = r() * 6;
      const g = surface((u, v0, o) => {
        const v = 1 - Math.pow(1 - v0, 1.7), s = (u - .5) * 2, e = Math.abs(s), cv = v, c = Math.max(0, (cv - .72) / .28);
        const wide = 1.22 * (v < .58 ? .5 + .5 * Math.sqrt(v / .58) : Math.pow(Math.max(0, 1 - Math.pow((v - .58) / .425, 2.4)), .5)), rad = rr * (1 - Math.pow(1 - cv, 2.4)) + .008 + lip * c * c + .006 * e * e * (k / 6) + Math.sin(s * 3 + ph) * .001 * cv + s * .0048 * Math.min(1, cv * 2);
        const th = a + s * W * .5 * wide + (k < 2 ? cv * .5 : 0);
        o.set(Math.cos(th) * rad, y0 + h * (Math.pow(cv, 1.15) - c * c * lip * 1.3), Math.sin(th) * rad);
      }, LITE ? 7 : 10, LITE ? 7 : 9);
      const uv = g.attributes.uv;
      for (let q = 0; q < uv.count; q++) { const v = 1 - Math.pow(1 - uv.getY(q), 1.7), e = Math.abs(uv.getX(q) - .5) * 2, t = smooth(.6, 1, Math.max(v, e * v * .98)), c = .035 + .13 * k / 6 * v + (.3 + .42 * k / 6) * t * t + (uv.getX(q) * 14 % 1 < .5 ? .012 : 0) * v; col.push(c, c * .72, c * .75); }
      parts.push(g);
    }
  });
  const core = surface((u, v, o) => { const a = u * 6.2832, R = .098 * Math.sin(v * 1.5); o.set(Math.cos(a) * R, -.012 + .085 * v * v, Math.sin(a) * R); }, 18, 6); parts.push(core); for (let q = 0; q < core.attributes.position.count; q++) col.push(.05, .03, .03);
  const g = mergeGeometries(parts); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** Geniş, kemerli, tırtıklı gül yaprağı */
const leafGeo = (l, w) => surface((u, v, o) => { const s = (u - .5) * 2, t = clamp((v - .16) / .84), b = Math.pow(Math.sin(Math.pow(t, .72) * Math.PI), .8) * w * (1 + .05 * Math.sin(v * 46)) + .003; o.set(s * b, Math.sin(v * 2.2) * l * .3 - v * v * l * .28 + Math.abs(s) * b * .3, v * l); }, 6, 16);
export const roseMat = () => LITE ? new THREE.MeshLambertMaterial({ color: 0xc80812, vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ color: 0xc80812, vertexColors: true, roughness: .62, specularIntensity: .3, specularColor: 0xff5a50, side: THREE.DoubleSide });

export function makeProps(scene, U, env) {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, envMap: env, envMapIntensity: .25, ...o });
  const shadow = m => { m.castShadow = m.receiveShadow = true; return m; };
  const cream = paperize(M(0xc6c2b8, { side: THREE.DoubleSide, roughness: .75 })), red = M(0x9c0a14, { roughness: .52, envMapIntensity: .75, side: THREE.DoubleSide });
  const S = .74, H = .54, t = .02;
  const gift = new THREE.Group(); gift.position.copy(GIFT); gift.rotation.y = -.42; scene.add(gift);
  const wall = mergeGeometries([box(S, H, t, 0, H / 2, S / 2), box(S, H, t, 0, H / 2, -S / 2), box(t, H, S, S / 2, H / 2, 0), box(t, H, S, -S / 2, H / 2, 0), box(S, t, S, 0, t / 2, 0)]);
  const rib = mergeGeometries([box(.09, H, t, 0, H / 2, S / 2 + .004), box(.09, H, t, 0, H / 2, -S / 2 - .004), box(t, H, .09, S / 2 + .004, H / 2, 0), box(t, H, .09, -S / 2 - .004, H / 2, 0)]);
  gift.add(shadow(new THREE.Mesh(wall, cream)), shadow(new THREE.Mesh(rib, red)));
  const inner = new THREE.Mesh(new THREE.BoxGeometry(S - .05, H, S - .05).translate(0, H / 2 + .001, 0), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uG: U.glow },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 vP;uniform float uG;void main(){if(vP.y>.535)discard;gl_FragColor=vec4(vec3(1.,.72,.36)*(.12+.65*exp(-vP.y*2.2)*uG),1.);}' })); gift.add(inner);
  const lid = new THREE.Group(), LS = S + .07;
  lid.add(shadow(new THREE.Mesh(rbox(LS, .19, LS, .095), M(0xc6c2b8, { roughness: .72 }))), shadow(new THREE.Mesh(mergeGeometries([box(.092, .197, LS + .012, 0, .0985, 0), box(LS + .012, .197, .092, 0, .0985, 0)]), red)), shadow(new THREE.Mesh(bowGeo(.8).rotateY(.5).translate(0, .2, 0), red)));
  { const L = LS + .003, g = .005, q = LS - .1; lid.add(new THREE.Mesh(mergeGeometries([box(L, g, L, 0, .028, 0), ...[-1, 1].flatMap(k => [box(q, .002, g, 0, .1905, k * q / 2), box(g, .002, q, k * q / 2, .1905, 0)])]), M(0xb98a45, { metalness: .9, roughness: .35, envMapIntensity: 1 }))); }
  gift.add(lid);
  const seam = new THREE.Mesh(box(S + .03, .012, S + .03, 0, H - .072, 0), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gift.add(seam);
  const seamGlow = new THREE.Mesh(box(S + .036, .3, S + .036, 0, H - .22, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying float vY;void main(){vY=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vY;uniform float uA;void main(){gl_FragColor=vec4(vec3(1.,.66,.3)*pow(vY,4.)*uA,1.);}' })); gift.add(seamGlow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.42, .3, 3.2, 40, 1, true).translate(0, 2.1, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uTime: U.time },
    vertexShader: 'varying vec2 vU;varying float vN;void main(){vU=uv;vec3 n=normalize(normalMatrix*normal);vN=abs(n.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + 'varying vec2 vU;varying float vN;uniform float uA,uTime;void main(){float s=vn(vec3(vU.x*26.,vU.y*1.5-uTime*.3,uTime*.15));gl_FragColor=vec4(vec3(1.,.76,.45)*pow(1.-vU.y,1.5)*pow(vN,2.5)*(.35+.65*s)*uA*.3,1.);}' })); gift.add(beam);

  // yan hediyeler
  const goldR = M(0x9c7740, { roughness: .36, metalness: .55, envMapIntensity: 1, side: THREE.DoubleSide }), side = [];
  for (const [c, w, h, x, z, ry, rc] of [[0x4a060b, 1.35, 1.12, -2.05, .55, .16, goldR], [0x06281a, 1.0, 1.5, 2.0, .45, -.22, M(0xa89a80, { roughness: .35, metalness: .3, envMapIntensity: .9, side: THREE.DoubleSide })]]) {
    const g = new THREE.Group(); g.add(shadow(new THREE.Mesh(rbox(w, h, w, h / 2), M(c, { roughness: .5, envMapIntensity: .35 }))),
      shadow(new THREE.Mesh(mergeGeometries([box(.14, h + .02, w + .02, 0, h / 2, 0), box(w + .02, h + .02, .14, 0, h / 2, 0)]), rc)), shadow(new THREE.Mesh(bowGeo(.95).translate(0, h + .01, 0), rc)));
    g.position.set(x, 0, z); g.rotation.y = ry; side.push(g); scene.add(g);
  }

  // güller
  const r = rng(21), spots = [[-1.55, 2.5], [-1.2, 2.75], [-1.0, 2.3], [-1.75, 2.95], [-.78, 2.55], [-1.38, 2.05], [-1.95, 2.45], [1.12, 2.35], [1.38, 2.7], [1.0, 2.05], [1.62, 2.4], [1.3, 1.95], [1.85, 2.75], [2.1, 2.2], [-1.0, 3.75], [1.5, 1.75], [-2.2, 2.9], [-.85, 1.95]];
  const early = spots.length;
  for (let i = 0; spots.length < 62 && i < 3000; i++) { const x = (r() - .5) * 8.4, z = 1 + r() * 4, ax = Math.abs(x);
    if (ax < .95 || ax > 4.2 || (z < 1.7 && ax < 2.8) || (z > 3.6 && ax < 1.5) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < .3)) continue; spots.push([x, z]); }
  const hN = .44, leaf = new THREE.MeshStandardMaterial({ color: 0x14281a, roughness: .55, side: THREE.DoubleSide });
  const head = new THREE.InstancedMesh(roseGeo().translate(0, hN, 0), roseMat(), spots.length), stem = new THREE.InstancedMesh(mergeGeometries([
    surface((u, v, o) => o.set(Math.cos(u * 6.283) * .011, v * hN, Math.sin(u * 6.283) * .011), 6, 4),
    ...[[.33, .17, .3], [.27, .2, 2.5], [.2, .19, 4.5], [.14, .17, 1.4]].map(([y, l, a]) => leafGeo(l, .058).rotateY(a).translate(0, y, 0)),
    ...[0, 1, 2, 3, 4].map(k => leafGeo(.09, .02).rotateY(k * 1.256).translate(0, hN + .015, 0))]), leaf, spots.length);
  const inf = spots.map((p, i) => ({ p, a: r() * 6.28, b: [0, 0, 0, 0], s: .8 + r() * .42, tx: .16 + (r() - .5) * .3, tz: (r() - .5) * .3, d: r(), early: i < early }));
  head.frustumCulled = stem.frustumCulled = false; head.castShadow = stem.castShadow = true; scene.add(head, stem);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();

  const tilt = new THREE.Quaternion(), ax = new THREE.Vector3(); let hv = 0; const from = new THREE.Vector3(0, H - .07, 0), to = new THREE.Vector3(.98, 0.03, .42);
  return { gift, update(T) {
    const g = smooth(9.3, 10.2, T); gift.visible = g > 0; gift.position.y = (1 - g) * 3.2 + Math.abs(Math.sin(clamp((T - 10.1) / .5) * Math.PI)) * .07; gift.scale.setScalar(.6 + .4 * g);
    const w = T > 13.2 && T < 13.7 ? Math.sin((T - 13.2) * 45) * .02 : 0, o = smooth(13.6, 14.7, T);
    lid.position.lerpVectors(from, to, o); const nd = o < .01 ? U.nudge.value : 0; hv += ((o < .01 ? Math.max(U.hover.value, nd) : 0) - hv) * Math.min(1, U.dt.value * 7); lid.position.y += Math.sin(o * Math.PI) * 1.25 + w + hv * (.045 + .008 * Math.sin(U.time.value * 9)); gift.position.y += nd * .085; gift.rotation.z = hv * Math.sin(U.time.value * 7) * .006 + nd * Math.sin(U.time.value * 22) * .022; lid.rotation.set(o * .1 + Math.sin(o * Math.PI) * -1.2, o * .55, Math.sin(o * Math.PI) * -.7 - .05 * o);
    const pre = smooth(11, 12.6, T) * (1 - o); seam.visible = seamGlow.visible = pre > .01; seam.material.opacity = pre * (.75 + .25 * Math.sin(U.time.value * 2.4)); seamGlow.material.uniforms.uA.value = pre * (.45 + .15 * Math.sin(U.time.value * 2.4) + hv * .7);
    U.glow.value = o * (1 + 1.2 * (smooth(37, 37.8, T) - smooth(40.5, 42, T)));
    beam.material.uniforms.uA.value = o * (1 - .5 * smooth(16, 19, T)) * (1 - smooth(20.5, 22, T)) ; beam.visible = beam.material.uniforms.uA.value > .01;
    side.forEach((b, i) => { const k = smooth(8 + i * .5, 9.1 + i * .5, T); b.visible = k > 0; b.position.y = (1 - k) * 3; b.scale.setScalar(.5 + .5 * k); });
    inf.forEach((f, i) => { const t0 = f.early ? 9.4 + f.d * 1.5 : 37.5 + f.d * 5; const B = f.b, dt = U.dt.value, dx = f.p[0] - U.ptr.value.x, dz = f.p[1] - U.ptr.value.z, dy = .4 - U.ptr.value.y, D = dx * dx + dy * dy + dz * dz, F = Math.exp(-D * 5), P = U.push.value, dl = Math.hypot(dx, dz) + .05;
      B[2] += (-B[0] * 60 - B[2] * 4.5 + (dx / dl * 24 + P.x * 420) * F + Math.sin(U.time.value * 1.1 + f.p[0] * 3) * .8) * dt; B[3] += (-B[1] * 60 - B[3] * 4.5 + (dz / dl * 24 + P.z * 420) * F + Math.cos(U.time.value * .9 + f.p[1] * 3) * .8) * dt;
      B[0] = clamp(B[0] + B[2] * dt, -.6, .6); B[1] = clamp(B[1] + B[3] * dt, -.6, .6);
      const k = smooth(t0, t0 + 1.3, T) * f.s * (f.early ? 1.2 : .98);
      e.set(f.tx, f.a, f.tz); const bm = Math.hypot(B[0], B[1]); tilt.setFromAxisAngle(ax.set(B[1], 0, -B[0]).divideScalar(bm + 1e-5).normalize(), bm); m.compose(v.set(f.p[0], 0, f.p[1]), q.setFromEuler(e).premultiply(tilt), s3.setScalar(Math.max(k, 1e-4))); head.setMatrixAt(i, m); stem.setMatrixAt(i, m); });
    const X = U.boxes.value, O = U.boxOn.value; X[0].set(GIFT.x, GIFT.z, S / 2, gift.rotation.y); O[0] = smooth(10, 10.25, T); side.forEach((b, i) => { X[i + 1].set(b.position.x, b.position.z, i ? .5 : .67, b.rotation.y); O[i + 1] = smooth(8.8 + i * .5, 9.1 + i * .5, T); });
    v.copy(to).applyAxisAngle(ax.set(0, 1, 0), gift.rotation.y); X[3].set(GIFT.x + v.x, GIFT.z + v.z, LS / 2, gift.rotation.y + .55); O[3] = smooth(14.4, 14.7, T);
    head.visible = stem.visible = T > 9.3; head.instanceMatrix.needsUpdate = stem.instanceMatrix.needsUpdate = true;
  } };
}
