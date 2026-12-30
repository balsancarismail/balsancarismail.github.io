import { THREE, rng } from './util.js';
const N = 9, M = 130, PER = 5.4, RISE = 1.15;
/** Finalde ağacın arkasında patlayan havai fişekler; konum ve renk her turda değişir */
export function makeFireworks(scene, U, onBoom) {
  const r = rng(77), a = new Float32Array(N * M * 8), p = new Float32Array(N * M * 6), e = new Float32Array(N * M * 2), time = { value: -1 }, amp = { value: 0 }, off = [];
  for (let b = 0; b < N; b++) { off.push(b / N * PER + r() * .35); for (let i = 0; i < M; i++) { const k = (b * M + i) * 2, y = 1 - 2 * (i + .5) / M, c = Math.sqrt(1 - y * y), t = i * 2.39996; const z = r(); for (const j of [0, 1]) { p.set([Math.cos(t) * c, y, Math.sin(t) * c], (k + j) * 3); a.set([b, off[b], z, i < 14 ? 1 : 0], (k + j) * 4); e[k + j] = j; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
  g.setAttribute('aE', new THREE.BufferAttribute(e, 1));
  const wide = { value: 1 }, mat = line => new THREE.ShaderMaterial({ defines: line ? { LINE: 1 } : {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time, uA: amp, uPx: U.px, uW: wide },
    vertexShader: `attribute vec4 aR;attribute float aE;uniform float uT,uA,uPx,uW;varying vec4 vC;float h(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){float q=uT-aR.y,c=floor(q/${PER.toFixed(2)}),t=q-c*${PER.toFixed(2)},s=aR.x*13.+c*7.;
        float sd=h(s+.7)<.5?-1.:1.;vec3 o=vec3(sd*uW*(2.4+4.6*h(s)),7.2+4.6*h(s+1.),-7.-5.*h(s+2.));float a=t-${RISE.toFixed(2)};vec3 w;float l;
        if(a<0.){float k=t/${RISE.toFixed(2)}-aR.z*.12;k=max(k,0.);w=mix(vec3(o.x*.8,0.,o.z),o,1.-pow(1.-k,2.))+position*.04;l=aR.w*.8*step(.01,k);}
        else{float R=1.7+1.5*h(s+3.);float a0=a;a=max(0.,a-aE*(.1+.12*a));w=o+position*R*(.75+.25*aR.z)*(1.-exp(-a*2.8))-vec3(0.,.32*a*a,0.);l=exp(-a*1.25)*smoothstep(3.6,1.6,a)*(a>.9?.45+.55*step(.45,fract(aR.z*31.+a*7.)):1.);}
        float hu=h(s+4.);vec3 C=hu<.38?vec3(1.,.72,.34):hu<.6?vec3(1.,.2,.2):hu<.8?vec3(.85,.9,1.):vec3(.35,.55,1.);
#ifdef LINE
l*=(1.-aE)*(1.-aR.w*step(a,0.))*1.1;
#else
l*=step(aE,.5)*(a<0.?1.:.55);
#endif
vC=vec4(mix(C,vec3(1.,.93,.8),exp(-max(a,0.)*5.)),l*uA*step(0.,q));
        vec4 v=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;gl_PointSize=(.11+.09*aR.z)*uPx/-v.z;}`,
    fragmentShader: 'varying vec4 vC;void main(){\n#ifdef LINE\ngl_FragColor=vec4(vC.rgb*vC.a*1.6,1.);return;\n#endif\nfloat d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(vC.rgb*(smoothstep(.4,.0,d)*2.+pow(1.-d,2.)*.6)*vC.a,1.);}' });
  const m = new THREE.Group(), parts = [new THREE.Points(g, mat(false)), new THREE.LineSegments(g, mat(true))]; parts.forEach(o => { o.frustumCulled = false; o.renderOrder = -5; m.add(o); });
  m.visible = false; scene.add(m); let flash = 0;
  return { update(T, dt, live) { wide.value = Math.min(1.7, Math.max(.45, innerWidth / innerHeight / .83));
    if (T > 50.4 && live) { const t0 = time.value; time.value = Math.max(0, t0) + dt; amp.value = Math.min(1, amp.value + dt);
      for (const o of off) { const f = t => Math.floor((t - o - RISE) / PER); if (time.value > o + RISE && f(time.value) > f(t0)) { flash = 1; onBoom(); } }
    } else { amp.value = Math.max(0, amp.value - dt * 2); if (!amp.value) time.value = -1; }
    flash *= Math.exp(-dt * 3); m.visible = amp.value > 0; return flash * amp.value;
  } };
}
