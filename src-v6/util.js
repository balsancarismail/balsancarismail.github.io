import * as THREE from 'three';
export { THREE };
/** Telefon/tablet: aynı sahnenin hafif hâli. Bilgisayarda denemek için adrese ?hafif ekle. */
export const LITE = matchMedia('(pointer: coarse)').matches || /[?&]hafif/.test(location.search);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
/** Zaman çizelgesi: K(T, t0,v0, t1,v1, ...) anahtar kareler arasında yumuşak geçer. */
export function K(T, ...k) {
  if (T <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (T < k[i]) return mix(k[i - 1], k[i + 1], smooth(k[i - 2], k[i], T));
  return k[k.length - 1];
}
export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.2)*.08;}
`;
/** Bir malzemeye, kenarları altın gibi yanan çözülme efekti ekler. d.value: 0 yok, 1 tam. */
export function dissolve(mat, d, freq = 5, extra = '') {
  mat.onBeforeCompile = s => {
    s.uniforms.uD = d; s.uniforms.uF = { value: freq };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;uniform float uD,uF;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dn=vn(vDP*uF)*.65+vn(vDP*uF*2.7)*.35, dc=uD*1.2-.1; if(dn>dc) discard;\n` + extra)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.62,.24)*1.7*smoothstep(.045,0.,dc-dn)*step(uD,.995);`);
  };
  mat.customProgramCacheKey = () => 'dis' + extra;
  return mat;
}
/** (u,v) → nokta fonksiyonundan yüzey üretir. */
export function surface(fn, nu, nv) {
  const p = [], uv = [], ix = [], v = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, v); p.push(v.x, v.y, v.z); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals(); return g;
}

/** Dalları rüzgârla ve imlecin itişiyle oynatan ortak GLSL (ağaç-yerel koordinat) */
export const SWAY = `
uniform vec3 uPtr,uPush;uniform float uWT;
vec3 sway(vec3 p){float R=length(p.xz);vec3 d=p-uPtr;float f=exp(-dot(d,d)*2.4);
 vec3 o=vec3(sin(uWT*.9+p.y*2.+p.x*1.3),sin(uWT*1.3+p.x*2.+p.z*2.)*.7,cos(uWT*.8+p.y*1.7+p.z))*.008*R;
 return p+o+(uPush*f+normalize(d+1e-4)*f*.045)*min(R,1.);}
`;
export const swayUniforms = U => ({ uPtr: U.ptrL, uPush: U.pushL, uWT: U.time });
