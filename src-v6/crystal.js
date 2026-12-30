import { THREE, NOISE } from './util.js';
/** Kar kristali biçimleri: altı kat simetrik uzaklık alanı. x: kenara uzaklık, y: kolun eksenine uzaklık */
const SHAPE = NOISE + `
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 pad(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);float l=length(q-e*h);return vec2(l-mix(r1,r2,h*h*(3.-2.*h)),l);}
vec2 leaf(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);float l=length(q-e*h);return vec2(l-r*pow(max(0.,4.*h*(1.-h)),.62)-.004,l);}
vec2 dirv(float a){return vec2(sin(a),cos(a));}
vec2 crystal(vec2 p,int v){
  float rough=(vn(vec3(p*34.,1.))-.5)*.012+(vn(vec3(p*85.,4.))-.5)*.009;if(v==0)rough*=.55;
  float a=atan(p.x,p.y),s=1.0471976;a=mod(a+s*.5,s)-s*.5;float r=length(p);vec2 q=vec2(abs(sin(a))*r,cos(a)*r),d;
  if(v==0){ // yıldız dendrit
    d=pad(q,vec2(0.),vec2(0.,.96),.021,.013);
    for(int i=0;i<4;i++){float f=float(i);vec2 o=vec2(0.,.075+f*.045);d=un(d,pad(q,o,o+dirv(.95)*(.03+f*.011),.008,.006));}
    for(int i=0;i<4;i++){float f=float(i);vec2 o=vec2(0.,.215+f*.084);float l=.112+.05*sin(f*1.0+.45);d=un(d,pad(q,o,o+dirv(.9)*l,.0055,.0235-.0015*f));vec2 k=o+vec2(0.,.043);d=un(d,pad(q,k,k+dirv(.95)*.05,.005,.0065));}
    d=un(d,leaf(q,vec2(.004,.6),vec2(.004,.6)+dirv(.84)*.25,.04));
    d=un(d,leaf(q,vec2(0.,.55),vec2(0.,.7),.03));d=un(d,leaf(q,vec2(0.,.665),vec2(0.,.82),.046));d=un(d,leaf(q,vec2(0.,.8),vec2(0.,.915),.037));d=un(d,leaf(q,vec2(0.,.9),vec2(0.,1.0),.024));
    d=un(d,pad(q,vec2(0.,.79),vec2(0.,.79)+dirv(.8)*.085,.007,.014));d=un(d,pad(q,vec2(0.,.885),vec2(0.,.885)+dirv(.75)*.06,.006,.011));
  }else if(v==1){ // eğrelti
    d=pad(q,vec2(0.),vec2(0.,.97),.02,.01);
    for(int i=0;i<9;i++){float f=float(i);vec2 o=vec2(0.,.16+f*.085);float l=.34*sin((f+1.4)/10.4*3.1416)*(.8+.2*sin(f*2.));vec2 e=o+dirv(1.047)*l;d=un(d,pad(q,o,e,.013,.008));
      vec2 m=mix(o,e,.55);d=un(d,pad(q,m,m+vec2(0.,l*.36),.008,.006));d=un(d,pad(q,m,m+dirv(2.094)*l*.26,.008,.006));}
  }else if(v==2){ // geniş kollu plaka
    float hx=cos(a)*r-.27;d=vec2(hx,abs(hx+.1));d=un(d,pad(q,vec2(0.,.2),vec2(0.,.8),.04,.055));
    vec2 t=vec2(q.x,q.y-.82);float hd=max(t.x*.866+abs(t.y)*.5,abs(t.y))-.13;d=un(d,vec2(hd,abs(hd+.05)));
    d=un(d,pad(q,vec2(0.,.45),vec2(0.,.45)+dirv(1.047)*.2,.02,.034));d=un(d,pad(q,vec2(0.,.6),vec2(0.,.6)+dirv(1.047)*.11,.018,.024));
  }else{ // sade yıldız
    d=pad(q,vec2(0.),vec2(0.,.96),.036,.014);
    for(int i=0;i<3;i++){float f=float(i);vec2 o=vec2(0.,.34+f*.19);d=un(d,pad(q,o,o+dirv(1.047)*(.3-f*.075),.021,.012));}
    float hx=cos(a)*r-.14;d=un(d,vec2(hx,abs(hx+.05)));
  }
  d.x+=rough;return d;}
`;
const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function bakeCrystals(renderer) {
  const cam = new THREE.Camera(), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const bake = (size, type, fragmentShader) => {
    const rt = new THREE.WebGLRenderTarget(size, size, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    rt.texture.anisotropy = 8; quad.material = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, depthTest: false }); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); quad.material.dispose(); return rt.texture;
  };
  // büyük kristal: uzaklık + eksen; küçükler: 2×2 atlas (parlaklık, saydamlık)
  const hero = bake(1536, THREE.HalfFloatType, SHAPE + 'varying vec2 vU;void main(){vec2 d=crystal((vU-.5)*2.16,0);gl_FragColor=vec4(d,0.,1.);}');
  const atlas = bake(1024, THREE.UnsignedByteType, SHAPE + `varying vec2 vU;void main(){vec2 g=floor(vU*2.),p=(fract(vU*2.)-.5)*2.2;vec2 d=crystal(p,int(g.x+g.y*2.));
    float a=smoothstep(.012,-.006,d.x),rim=exp(-abs(d.x+.008)/.012),ax=exp(-d.y/.007);gl_FragColor=vec4(clamp(.42+rim*.6+ax*.3,0.,1.),a*clamp(.62+rim*.4+ax*.2,0.,1.),0.,1.);}`);
  quad.geometry.dispose(); return { hero, atlas };
}
