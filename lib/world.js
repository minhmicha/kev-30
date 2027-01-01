/* Winterküste: 3D-Welt hinter der ganzen Seite. Figuren aus Blender (GLB), Gimmicks, Kamera pro Kapitel. */
window.World=(()=>{
const T=window.THREE;if(!T||!T.GLTFLoader)return null;
const cv=document.getElementById("welt");if(!cv)return null;
const phone=Math.min(innerWidth,innerHeight)<620;
let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:!phone,alpha:false,powerPreference:"high-performance"})}catch(e){return null}
R.setPixelRatio(Math.min(phone?1.6:2,devicePixelRatio||1));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;
R.shadowMap.enabled=!phone;R.shadowMap.type=T.VSMShadowMap;
const S=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,400),clock=new T.Clock();
const lin=h=>new T.Color(h).convertSRGBToLinear();
function normalTex(size,hf,rep){const c=document.createElement("canvas");c.width=c.height=size;const x=c.getContext("2d"),id=x.createImageData(size,size),h=new Float32Array(size*size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++)h[j*size+i]=hf(i/size,j/size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){const l=h[j*size+(i-1+size)%size],r=h[j*size+(i+1)%size],u=h[((j-1+size)%size)*size+i],d=h[((j+1)%size)*size+i];let nx=(l-r)*2,ny=(u-d)*2,nz=1;const k=Math.hypot(nx,ny,nz);const o=(j*size+i)*4;id.data[o]=(nx/k*.5+.5)*255;id.data[o+1]=(ny/k*.5+.5)*255;id.data[o+2]=(nz/k*.5+.5)*255;id.data[o+3]=255}
 x.putImageData(id,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=4;return t}
const TAU=Math.PI*2,sn=(x,y,f,ph)=>Math.sin((x*f[0]+y*f[1])*TAU+ph);
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let sd=11;const sr=()=>((sd=Math.imul(sd,1664525)+1013904223|0)>>>0)/4294967296;
// Höhennebel: dichter am Boden, dünner nach oben, warm zur Sonne hin
T.ShaderChunk.fog_pars_vertex="#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogW;\n#endif";
T.ShaderChunk.fog_vertex="#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogW=(modelMatrix*vec4(position,1.)).xyz;\n#endif";
T.ShaderChunk.fog_pars_fragment="#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogW;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n#endif";
T.ShaderChunk.fog_fragment="#ifdef USE_FOG\nfloat fogF=smoothstep(fogNear,fogFar,vFogDepth);float hF=exp(-max(vFogW.y+.5,0.)*.16);fogF=clamp(fogF*(.45+.75*hF),0.,1.);vec3 vd=normalize(vFogW-cameraPosition);float sunS=pow(max(dot(vd,normalize(vec3(-42.,10.,-38.))),0.),6.);vec3 fc=fogColor+vec3(.22,.12,.02)*sunS;gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fogF);\n#endif";
const FOG=lin("#e6d3c0");S.fog=new T.Fog(FOG,40,170);S.background=FOG;

/* ---------- Licht ---------- */
const hemi=new T.HemisphereLight(lin("#d4e2ee"),lin("#a8927a"),1.0);S.add(hemi);
const sun=new T.DirectionalLight(lin("#ffd2a2"),2.7);sun.position.set(-42,10,-38);sun.castShadow=!phone;
Object.assign(sun.shadow.camera,{left:-22,right:22,top:16,bottom:-14,near:10,far:120});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=7;sun.shadow.blurSamples=16;S.add(sun);S.add(sun.target);

/* ---------- Himmel ---------- */
{const g=new T.SphereGeometry(300,32,16),m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{sunK:{value:1},fogc:{value:lin("#aebcc3")},fogK:{value:0},top:{value:lin("#5f8bad")},mid:{value:lin("#b8cbd8")},hor:{value:lin("#f3c9a2")},sunDir:{value:new T.Vector3(-42,10,-38).normalize()}},
 vertexShader:"varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:"uniform vec3 top,mid,hor,sunDir,fogc;uniform float sunK,fogK;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(hor,mid,smoothstep(-.02,.18,h));c=mix(c,top,smoothstep(.18,.7,h));float s=max(dot(vP,sunDir),0.);c+=(vec3(1.,.82,.6)*pow(s,300.)*1.6+vec3(1.,.75,.5)*pow(s,8.)*.25)*sunK;c=mix(c,fogc,fogK);gl_FragColor=vec4(c,1.);}"});
 var SKY=new T.Mesh(g,m);S.add(SKY)}

/* ---------- Umgebungslicht aus dem Himmel ---------- */
const pmrem=new T.PMREMGenerator(R);function bakeEnv(){const es=new T.Scene();const sk=SKY.clone();sk.material=SKY.material;es.add(sk);if(S.environment)S.environment.dispose();S.environment=pmrem.fromScene(es,.02).texture}
bakeEnv();
var HDRENV=null;try{if(window.ENV_HDR&&T.RGBELoader){const bin=atob(window.ENV_HDR),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const L=new T.RGBELoader();L.setDataType(T.HalfFloatType);const d=L.parse(u8.buffer);const tx=new T.DataTexture(d.data,d.width,d.height,d.format,T.HalfFloatType);tx.encoding=T.LinearEncoding;tx.minFilter=tx.magFilter=T.LinearFilter;tx.generateMipmaps=false;tx.flipY=true;tx.needsUpdate=true;if(d.format===T.RGBFormat)tx.format=T.RGBFormat;HDRENV=pmrem.fromEquirectangular(tx).texture;S.environment=HDRENV;tx.dispose()}}catch(e){console.warn("hdr",e)}
/* ---------- Kontaktschatten ---------- */
const blobTex=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(30,34,40,.55)");g.addColorStop(1,"rgba(30,34,40,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const blobG=new T.PlaneGeometry(1,1);blobG.rotateX(-Math.PI/2);const blobs=[];
function addBlob(ch,size){const m=new T.Mesh(blobG,new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}));m.renderOrder=1;m.scale.set(size,1,size);S.add(m);blobs.push({m,ch,size})}
/* ---------- Gelände: Strand, Dünen, Schnee ---------- */
const H=(x,z)=>{ // Höhe
 let h;
 if(z<-3)h=-.6+.1*(z+3)*.08; // Meeresgrund
 else if(z<3)h=(z+3)/6*.35;
 else{const d=cl((z-3)/7,0,1);h=.35+d*d*(2.6+1.3*Math.sin(x*.23+1.3)*Math.cos(z*.31))+.35*Math.sin(x*.9+z*.4)*d}
 if(z>12)h+=cl((z-12)/10,0,1)*1.2;
 return h+.05*Math.sin(x*3.1)*Math.cos(z*2.7);
};
const snowAt=(x,z,h)=>cl((h-.55)*1.6+.35*Math.sin(x*.7+z*.5),0,1);
{const g=new T.PlaneGeometry(220,120,200,110);g.rotateX(-Math.PI/2);g.translate(0,0,40);const p=g.attributes.position,col=new Float32Array(p.count*3),tint=new Float32Array(p.count*3),snw=new Float32Array(p.count),wetA=new Float32Array(p.count);
 const sand=lin("#d9c39b"),wet=lin("#a89572"),snow=lin("#e4ebf2"),grass=lin("#9a9b72"),c=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);
  c.copy(z<-1.2?wet:sand);const s=snowAt(x,z,h);if(z>4)c.lerp(grass,cl((h-.9)*.5,0,.55)*(1-s));c.lerp(snow,s);col.set([c.r,c.g,c.b],i*3);
  const w=z<-1.2?.62:1;tint[i*3]=1.32*w;tint[i*3+1]=1.2*w;tint[i*3+2]=1.02*w;if(z>4){const gk=cl((h-.9)*.5,0,.55)*(1-s);tint[i*3]*=1-gk*.3;tint[i*3+2]*=1-gk*.35}snw[i]=s;wetA[i]=cl((-z-.6)/1.6,0,1)*(1-s)}
 g.setAttribute("color",new T.BufferAttribute(col,3));g.setAttribute("tint",new T.BufferAttribute(tint,3));g.setAttribute("snw",new T.BufferAttribute(snw,1));g.setAttribute("wet",new T.BufferAttribute(wetA,1));g.computeVertexNormals();
 const gn=normalTex(256,(u,v)=>.6*sn(u,v,[3,7],0)+.35*sn(u,v,[9,2],1.3)+.25*sn(u,v,[-5,11],2.1)+.18*Math.sin(u*TAU*23+Math.sin(v*TAU*4)*2),70);const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,normalMap:gn,normalScale:new T.Vector2(.35,.35),envMapIntensity:.6}));m.receiveShadow=true;m.name="ground";S.add(m);World_ground=m;
 // echte PBR-Texturen (Poly Haven, CC0): Sand und Schnee, per Vertex-Gewicht gemischt
 try{const TL=new T.TextureLoader(),base=(window.__ASSET||"")+"tex/",rep=(t,n)=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n*1.83,n);t.anisotropy=R.capabilities.getMaxAnisotropy?Math.min(8,R.capabilities.getMaxAnisotropy()):1;return t};let left=6;const dm={};
  const done=()=>{if(--left)return;const mm=new T.MeshPhysicalMaterial({map:dm.sd,normalMap:dm.sn,normalScale:new T.Vector2(.9,.9),roughnessMap:dm.sr,roughness:1,envMapIntensity:.75,clearcoat:1,clearcoatRoughness:.08});
   mm.onBeforeCompile=sh=>{sh.uniforms.snowMap={value:dm.wd};sh.uniforms.snowNor={value:dm.wn};sh.uniforms.snowRough={value:dm.wr};
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 tint;attribute float snw,wet;varying vec3 vT,vWp;varying float vS,vW;").replace("#include <begin_vertex>","#include <begin_vertex>\nvT=tint;vS=snw;vW=wet;vWp=(modelMatrix*vec4(position,1.)).xyz;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2D snowMap,snowNor,snowRough;varying vec3 vT,vWp;varying float vS,vW;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}`)
     .replace("#include <color_fragment>",`float mac=fbm(vWp.xz*.045),mic=fbm(vWp.xz*.6);
vec3 sw=pow(texture2D(snowMap,vUv*2.6).rgb,vec3(2.2))*.9*(.92+.16*mic);float sk=smoothstep(.15,.85,vS+(sw.r-.6)*.6+(mac-.5)*.5);
vec3 sand=diffuseColor.rgb*vT*(.82+.36*mac)*mix(vec3(1.),vec3(1.06,.98,.9),mic);sand*=mix(1.,.55,vW);
diffuseColor.rgb=mix(sand,sw,sk);`)
     .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(.85+.3*mic),texture2D(snowRough,vUv*2.6).g*.9,sk);roughnessFactor=mix(roughnessFactor,.35,vW*(1.-sk));")
     .replace("#include <normal_fragment_maps>",`vec3 mapN=mix(texture2D(normalMap,vUv).xyz,texture2D(snowNor,vUv*2.6).xyz,sk)*2.-1.;mapN.xy*=normalScale*(1.-.5*vW);normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);`)
     .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.clearcoat*=vW*(1.-sk)*.9;")
     // Schnee-Glitzern
     .replace("#include <dithering_fragment>","#include <dithering_fragment>\nfloat gl=step(.9975,h2(floor(vWp.xz*90.)+floor(cameraPosition.xz*3.)))*sk;gl_FragColor.rgb+=gl*vec3(1.2);")};
   const old=m.material;m.material=mm;old.dispose()};
  const ld=(k,f,srgb)=>TL.load(base+f,t=>{rep(t,60);if(srgb)t.encoding=T.sRGBEncoding;dm[k]=t;done()},undefined,()=>{});
  ld("sd","sand_d.jpg",1);ld("sn","sand_n.jpg");ld("sr","sand_r.jpg");ld("wd","snow_d.jpg");ld("wn","snow_n.jpg");ld("wr","snow_r.jpg")}catch(e){console.warn(e)}}
var World_ground;

/* ---------- Meer ---------- */
const sea=(()=>{const g=new T.PlaneGeometry(260,110,90,40);g.rotateX(-Math.PI/2);g.translate(0,-.12,-58);const wn=normalTex(256,(u,v)=>.5*sn(u,v,[4,1],0)+.4*sn(u,v,[-2,5],1)+.3*sn(u,v,[7,-3],2)+.2*sn(u,v,[1,9],.5)+.15*sn(u,v,[11,4],1.7),26);const m=new T.MeshPhysicalMaterial({color:lin("#35596a"),roughness:.07,metalness:0,clearcoat:.6,clearcoatRoughness:.15,normalMap:wn,normalScale:new T.Vector2(.55,.55),envMapIntensity:1.3});
 const o=new T.Mesh(g,m);S.add(o);const base=g.attributes.position.array.slice();let water=null;
 if(!phone&&T.Water){try{const wn2=new T.TextureLoader().load((window.__ASSET||"")+"tex/water_n.jpg");wn2.wrapS=wn2.wrapT=T.RepeatWrapping;
  water=new T.Water(new T.PlaneGeometry(260,110),{textureWidth:768,textureHeight:768,waterNormals:wn2,sunDirection:new T.Vector3(-42,10,-38).normalize(),sunColor:0xffd9b0,waterColor:0x16303a,distortionScale:1.4,fog:true,alpha:1});
  water.rotation.x=-Math.PI/2;water.position.set(0,-.1,-58);water.material.uniforms.size.value=1.2;S.add(water);o.visible=false}catch(e){console.warn("water",e);water=null}}
 const foamG=new T.PlaneGeometry(260,1.2,80,1);foamG.rotateX(-Math.PI/2);const foam=new T.Mesh(foamG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));foam.position.set(0,-.05,-3.2);S.add(foam);
 return{o,g,base,foam,tick(t){const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=base[i],z=base[i+2];a[i+1]=base[i+1]+Math.sin(x*.35+t*1.2+z*.2)*.08+Math.sin(z*.6-t*1.6)*.06}g.attributes.position.needsUpdate=true;g.computeVertexNormals();
  if(water)water.material.uniforms.time.value=t*.6;m.normalMap.offset.set(t*.012,t*.02);foam.position.z=-3.1+Math.sin(t*.8)*.45;foam.material.opacity=.45+.3*Math.sin(t*.8+1)}}})();

/* ---------- Windflüchter, Schilf, Pfähle ---------- */
const TXL=new T.TextureLoader(),TXB=(window.__ASSET||"")+"tex/";const tx=(f,rx,ry,srgb)=>{const t=TXL.load(TXB+f);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
const barkM=new T.MeshStandardMaterial({map:tx("bark_d.jpg",1,5,1),normalMap:tx("bark_n.jpg",1,5),normalScale:new T.Vector2(1.2,1.2),roughness:.95,color:lin("#d8cfc6")});
const woodM=new T.MeshStandardMaterial({map:tx("wood_d.jpg",.5,1.2,1),normalMap:tx("wood_n.jpg",.5,1.2),roughness:.9});
function leafGeo(r){const g=new T.IcosahedronGeometry(r,2),p=g.attributes.position,c=new Float32Array(p.count*3),v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.22*Math.sin(v.x*5.1+v.z*3.7)*Math.cos(v.y*4.3)+.12*Math.sin(v.x*11+v.y*9);v.multiplyScalar(n);p.setXYZ(i,v.x,v.y,v.z);const k=.75+.5*Math.random();c.set([.24*k,.36*k,.27*k],i*3)}g.setAttribute("color",new T.BufferAttribute(c,3));g.computeVertexNormals();return g}
const trees=new T.Group();S.add(trees);
function tree(x,z,s,lean){const G=new T.Group(),h=H(x,z);G.position.set(x,h-.05,z);G.scale.setScalar(s);
 const pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push(new T.Vector3(Math.sin(t*1.6)*lean*1.6*t,t*4.2,-lean*t*t*.8))}
 const trunk=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.16,10),barkM);trunk.castShadow=true;G.add(trunk);
 const fol=new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),sn=new T.MeshPhysicalMaterial({color:lin("#f4f7fb"),roughness:.55,sheen:new T.Color(.4,.45,.5)});
 const top=pts[6];for(let i=0;i<5;i++){const r=rnd(.9,1.5),b=new T.Mesh(leafGeo(r),fol);b.receiveShadow=true;b.scale.y=.55;b.position.set(top.x+rnd(-1.4,1.4)+lean*.9*i/4,top.y+rnd(-.6,.5),top.z+rnd(-.8,.8));b.castShadow=true;G.add(b);
  const c=new T.Mesh(leafGeo(r*.92),sn);c.scale.set(1,.28,1);c.position.copy(b.position);c.position.y+=r*.33;G.add(c)}
 trees.add(G);G.updateMatrixWorld(true);let tp=null;G.children.forEach(c=>{if(c.geometry&&c.geometry.type==="IcosahedronGeometry"&&c.material===fol){const v=c.position.clone();v.y+=c.geometry.parameters.radius*.5;v.applyMatrix4(G.matrixWorld);if(!tp||v.y>tp.y)tp=v}});G.userData.top=tp;return G}
for(let i=0;i<34;i++){const x=rnd(-60,60),z=rnd(13,34);if(Math.abs(x)<5&&z<18)continue;tree(x,z,rnd(.8,1.25),rnd(.6,1.2))}
[[-9,10.5],[8,11],[-14,12],[15,12.5]].forEach(([x,z])=>tree(x,z,1.1,1));const perchTree=tree(10.5,4.6,.75,.6);
const EAGLEPOST=(()=>{const x=-14,z=4.2,h=H(x,z);const g=new T.CylinderGeometry(.16,.3,3.4,14,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+Math.sin(y*1.3)*.08);}g.computeVertexNormals();const m=new T.Mesh(g,barkM);m.position.set(x,h+1.6,z);m.castShadow=true;m.receiveShadow=true;S.add(m);
 const br=new T.Mesh(new T.CylinderGeometry(.05,.09,1.2,8),barkM);br.position.set(x+.35,h+2.6,z);br.rotation.z=-1;S.add(br);return new T.Vector3(x,h+3.3,z)})();
{const reedM=new T.MeshStandardMaterial({color:lin("#b9a67a"),roughness:.9});const rg=new T.ConeGeometry(.03,1,4);rg.translate(0,.5,0);
 for(let i=0;i<260;i++){const x=rnd(-40,40),z=rnd(3.5,9),h=H(x,z);if(snowAt(x,z,h)>.7||(Math.abs(x)<7&&z<7.5))continue;const r=new T.Mesh(rg,reedM);r.position.set(x,h,z);r.scale.y=rnd(.5,1.2);r.rotation.set(rnd(-.25,.1),0,rnd(-.2,.2));S.add(r)}
 var POSTS=[];const postM=woodM;for(let i=0;i<9;i++){const x=-24+i*3.2,z=-1.4+Math.sin(i)*.3;const p=new T.Mesh(new T.CylinderGeometry(.12,.14,1.6,14),postM);p.position.set(x,H(x,z)+.3,z);p.receiveShadow=true;p.rotation.z=rnd(-.1,.1);p.castShadow=true;S.add(p);POSTS.push(new T.Vector3(x,H(x,z)+1.1,z))}}


/* ---------- Nebel: Geheimnis bis zur Enthüllung ---------- */
const CLEAR=FOG.clone(),MIST=lin("#aab7bd");let fogLv=0,fogGoal=0;
var GRADE=null,MB=null,prevVP=null,AOP=null,perf={n:0,sum:0,lvl:0};function applyFog(l){if(GRADE)GRADE.uniforms.exposure.value=.92-l*.05;S.fog.near=40-38*l;S.fog.far=170-(170-24)*Math.pow(l,.7);S.fog.color.copy(CLEAR).lerp(MIST,l);S.background=S.fog.color;SKY.material.uniforms.fogK.value=Math.min(1,l*1.1);SKY.material.uniforms.sunK.value=1-l;sun.intensity=2.4*(1-l*.7);hemi.intensity=1.15+l*.25;R.toneMappingExposure=1.08-l*.08}
applyFog(0);
/* ---------- Schnee ---------- */
const snow=(()=>{const n=phone?700:1500,g=new T.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=rnd(-30,30);a[i*3+1]=rnd(0,18);a[i*3+2]=rnd(-10,25)}g.setAttribute("position",new T.BufferAttribute(a,3));
 const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d"),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(0,0,32,32);
 const p=new T.Points(g,new T.PointsMaterial({size:.12,map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.9}));S.add(p);
 return{p,tick(dt,t){for(let i=0;i<n;i++){a[i*3+1]-=dt*(.6+(i%7)*.08);a[i*3]+=Math.sin(t*.7+i)*dt*.25;if(a[i*3+1]<-.5){a[i*3+1]=18;a[i*3]=cam.position.x+rnd(-30,30);a[i*3+2]=cam.position.z+rnd(-30,8)}}g.attributes.position.needsUpdate=true}}})();

/* ---------- Figuren ---------- */
const L=new T.GLTFLoader(),GLB={},want=["kevin","kevinrun","micha","eisvogel","moewe","seeadler","singschwan","eisente","schneeammer","zwergsaeger","seidenschwanz","eisvogel_r","seeadler_r"];
const chars=[];
function make(name){const g=GLB[name];if(!g)return null;const o=T.SkeletonUtils.clone(g.scene);o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;const om=m.material;if(om.map){const pm=new T.MeshPhysicalMaterial({color:name.startsWith("seeadler")?0xd6cfc4:0xffffff,map:om.map,normalMap:om.normalMap||null,roughness:.62,metalness:0,sheen:new T.Color(.25,.24,.22),envMapIntensity:1});pm.skinning=true;m.material=pm;om.dispose&&om.dispose();return}const nm=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.58,metalness:0,sheen:new T.Color(.18,.18,.2),envMapIntensity:.9,clearcoat:.08,clearcoatRoughness:.5});nm.skinning=true;m.material=nm;om.dispose&&om.dispose()}});
 const mix=new T.AnimationMixer(o),A={};g.animations.forEach(c=>A[c.name]=mix.clipAction(c));let cur=null;
 const ch={o,mix,A,name,play(n,f=.25,once=false){const a=A[n];if(!a)return;if(cur===a&&!once)return;a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=once;a.enabled=true;a.setEffectiveWeight(1);a.play();if(cur&&cur!==a)cur.crossFadeTo(a,f,false);cur=a;ch.cur=n},
  once(n,back="idle"){ch.play(n,.15,true);const d=(A[n]?A[n].getClip().duration:1)*1000;clearTimeout(ch._t);ch._t=setTimeout(()=>ch.play(back,.2),d-120)}};
 S.add(o);chars.push(ch);return ch}
const ready=Promise.all(want.map(n=>new Promise(res=>L.load("m/"+n+".glb",g=>{GLB[n]=g;res()},undefined,()=>res())))).then(setup);
const W={};
function place(ch,x,z,ry=0,s=1){const y=H(x,z);ch.o.position.set(x,y,z);ch.o.rotation.y=ry;ch.o.scale.setScalar(s);return ch}
function setup(){
 W.kevin=place(make("kevin"),1.6,7.6,Math.PI+.15,1);W.kevin.play("idle");W.kevin.o.userData.tap="kevin";
 W.gulls=[];[[-3,.4],[-1.8,1.2],[2.6,.2],[4,1.3],[-5.4,1.6]].forEach(([x,z],i)=>{const g=place(make("moewe"),x,z,rnd(-1,1),.85);g.home=new T.Vector3(g.o.position.x,g.o.position.y,g.o.position.z);g.state="idle";g.play(i%2?"idle":"peck");g.o.userData.tap="gull";W.gulls.push(g)});
 addBlob(W.kevin,.9);W.gulls.forEach(g=>addBlob(g,.7));
 W.helper=make("eisvogel");W.helper.o.scale.setScalar(.34);W.helper.play("idle");W.helper.o.userData.tap="helper";
 W.flock=[];for(let i=0;i<7;i++){const b=make(i%3?"moewe":"seeadler");b.o.scale.setScalar(i%3?.7:.8);b.play(i%2?"glide":"fly");b.f={r:rnd(10,22),h:rnd(7,12),sp:rnd(.06,.12)*(i%2?1:-1),ph:rnd(0,6),cz:rnd(-14,-4)};W.flock.push(b)}
 W.species={};["seeadler","singschwan","eisente","schneeammer","zwergsaeger","seidenschwanz","eisvogel"].forEach(n=>{const b=make(GLB[n+"_r"]?n+"_r":n);b.o.visible=false;b.play("idle");W.species[n]=b});
 W.micha=make("micha");W.micha.o.visible=false;W.eagle=make("seeadler");W.eagle.o.visible=false;
 W.runner=make("kevinrun");W.runner.o.visible=false;
 buildDJ();buildRace();buildFD();
 api.loaded=true;api.emit("ready");
}


/* ---------- DJ-Pult ---------- */
const DJ={g:new T.Group(),lights:[],beams:[],plates:[],hype:0,on:false};
function buildDJ(){const g=DJ.g,x=0,z=1.2,y=H(x,z);g.position.set(x,y,z);g.visible=false;S.add(g);
 const dark=new T.MeshStandardMaterial({color:lin("#151b19"),roughness:.5,metalness:.3}),lime=new T.MeshStandardMaterial({color:lin("#c6f08a"),emissive:lin("#c6f08a"),emissiveIntensity:1.6}),vinyl=new T.MeshStandardMaterial({color:lin("#0b0b0b"),roughness:.25,metalness:.2}),lab=new T.MeshStandardMaterial({color:lin("#ef6a4f")});
 const desk=new T.Mesh(new T.BoxGeometry(2.4,.9,.8),dark);desk.position.y=.45;desk.castShadow=true;g.add(desk);
 const strip=new T.Mesh(new T.BoxGeometry(2.42,.05,.02),lime);strip.position.set(0,.72,.41);g.add(strip);DJ.strip=strip;
 const front=new T.Mesh(new T.PlaneGeometry(1.6,.34),new T.MeshBasicMaterial({map:textTex("DJ DUCT TAPE","#c6f08a","#151b19"),transparent:false}));front.position.set(0,.42,.405);g.add(front);
 for(const sx of[-.6,.6]){const pl=new T.Group();pl.position.set(sx,.92,0);const d=new T.Mesh(new T.CylinderGeometry(.34,.34,.03,40),vinyl);pl.add(d);const l=new T.Mesh(new T.CylinderGeometry(.11,.11,.035,24),lab);pl.add(l);g.add(pl);DJ.plates.push(pl)}
 for(const sx of[-1.75,1.75]){const sp=new T.Mesh(new T.BoxGeometry(.7,1.5,.6),dark);sp.position.set(sx,.75,0);sp.castShadow=true;g.add(sp);for(const yy of[.45,1.1]){const cone=new T.Mesh(new T.CircleGeometry(yy>1?.17:.25,28),new T.MeshStandardMaterial({color:lin("#2b3431"),roughness:.6}));cone.position.set(sx,yy,.305);g.add(cone);DJ.lights.push(cone)}}
 const cols=["#c6f08a","#8fd6e8","#ef6a4f","#c6f08a"];cols.forEach((c,i)=>{const L=new T.PointLight(lin(c),0,9,2);L.position.set(-2.4+i*1.6,2.4,1.2);g.add(L);DJ.lights.push(L);
  const bm=new T.Mesh(new T.ConeGeometry(.5,6,20,1,true),new T.MeshBasicMaterial({color:lin(c),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));bm.geometry.translate(0,-3,0);bm.position.set(-2.4+i*1.6,6,-1);bm.rotation.z=(i-1.5)*.18;g.add(bm);DJ.beams.push(bm)});
 DJ.kevin=make("kevin");DJ.kevin.o.visible=false;DJ.kevin.o.position.set(0,y,z-.75);DJ.kevin.o.rotation.y=0;
 DJ.dancers=[];[["moewe",-2.5,3.2],["singschwan",-1.2,4],["eisente",1.3,4],["moewe",2.6,3.2],["zwergsaeger",-3.5,2.1],["schneeammer",3.6,2.1],["eisvogel",-4.4,3.1]].forEach(([n,dx,dz])=>{const b=make(n);if(!b)return;const bx=dx,bz=z+dz-1.2;b.o.position.set(bx,H(bx,bz),bz);b.o.rotation.y=Math.atan2(x-bx,z-bz);b.o.scale.setScalar(n==="singschwan"?.75:n==="moewe"?.9:1.1);b.o.visible=false;b.play("idle");DJ.dancers.push(b)})}
function textTex(txt,fg,bg){const c=document.createElement("canvas");c.width=512;c.height=110;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,512,110);x.fillStyle=fg;x.font='700 62px "Space Grotesk",Inter,sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText(txt,256,58);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
api_dj={start(){DJ.on=true;DJ.g.visible=true;DJ.kevin.o.visible=true;DJ.dancers.forEach(b=>b.o.visible=true);W.kevin.o.visible=false;W.helper.o.visible=false;api.mode="dj";shot("dj",1.6);DJ.kevin.play("idle")},
 stop(){DJ.on=false;DJ.g.visible=false;DJ.kevin.o.visible=false;DJ.dancers.forEach(b=>b.o.visible=false);W.kevin.o.visible=true;W.helper.o.visible=true;api.mode="free"},
 beat(q){DJ.pulse=1;if(q>0){DJ.hype=Math.min(1,DJ.hype+.25);const d=DJ.dancers[Math.floor(Math.random()*DJ.dancers.length)];if(d)burst(d.o.position.clone().add(new T.Vector3(0,.8,0)),["#c6f08a","#8fd6e8","#ef6a4f"][Math.floor(Math.random()*3)],8,2.5);DJ.kevin.play("dance",.15);DJ.dancers.forEach((b,i)=>b.play(DJ.hype>.2?"dance":"idle",.2))}else{DJ.hype=Math.max(0,DJ.hype-.4);if(DJ.hype<.2){DJ.dancers.forEach(b=>b.play("idle",.3));DJ.kevin.play("idle",.3)}const g=DJ.dancers[Math.floor(Math.random()*DJ.dancers.length)];g&&g.once("squawk",DJ.hype>.2?"dance":"idle")}},
 pulse(){DJ.pulse=1},
 tick(dt,t){if(!DJ.on)return;DJ.pulse=Math.max(0,(DJ.pulse||0)-dt*3.2);DJ.plates.forEach((p,i)=>p.rotation.y+=dt*(3+DJ.hype*4)*(i?1:-1));
  DJ.g.children.forEach(c=>{if(c.isPointLight)c.intensity=(1.2+DJ.pulse*5)*(.3+DJ.hype)});DJ.beams.forEach((b,i)=>{b.material.opacity=(.05+DJ.pulse*.22)*(.3+DJ.hype);b.rotation.z=(i-1.5)*.18+Math.sin(t*1.3+i)*.35*DJ.hype});DJ.strip.material.emissiveIntensity=.8+DJ.pulse*3}};
var api_dj;
/* ---------- Marathon ---------- */
const RC={on:false,g:new T.Group(),len:118,start:-58};
function buildRace(){const g=RC.g;g.visible=false;S.add(g);
 const postM=new T.MeshStandardMaterial({color:lin("#e8efe9")}),ban=new T.Mesh(new T.PlaneGeometry(4,.7),new T.MeshBasicMaterial({map:textTex("ZIEL 42,2 KM","#0b1210","#c6f08a"),side:T.DoubleSide}));
 const fx=RC.start+RC.len,fz=.7;for(const dz of[-1.6,2.2]){const p=new T.Mesh(new T.CylinderGeometry(.07,.07,3,8),postM);p.position.set(fx,H(fx,fz+dz)+1.5,fz+dz);g.add(p)}ban.position.set(fx,H(fx,fz)+2.8,fz+.3);ban.rotation.y=Math.PI/2;g.add(ban);
 for(let k=5;k<42;k+=5){const x=RC.start+RC.len*k/42.195,z=2.6;const s=new T.Mesh(new T.PlaneGeometry(.8,.4),new T.MeshBasicMaterial({map:textTex(k+" KM","#e8efe9","#1c2a25")}));s.position.set(x,H(x,z)+.9,z);g.add(s);const pp=new T.Mesh(new T.CylinderGeometry(.03,.03,.8,6),postM);pp.position.set(x,H(x,z)+.4,z);g.add(pp)}
 const shotM=new T.MeshPhysicalMaterial({color:lin("#c6f08a"),emissive:lin("#6f9a2f"),emissiveIntensity:.7,roughness:.2,clearcoat:1}),capM=new T.MeshStandardMaterial({color:lin("#e8efe9"),roughness:.4}),
  gelM=new T.MeshPhysicalMaterial({color:lin("#4fb3e8"),emissive:lin("#1f6f99"),emissiveIntensity:.6,roughness:.25,clearcoat:1}),padM=new T.MeshPhysicalMaterial({color:lin("#5d7f90"),roughness:.04,metalness:.1,clearcoat:1,transparent:true,opacity:.82});
 RC.pool={shot:[],gel:[],puddle:[],gull:[]};
 for(let i=0;i<6;i++){const gg=new T.Group();const b=new T.Mesh(new T.CylinderGeometry(.08,.08,.22,14),shotM);gg.add(b);const c=new T.Mesh(new T.CylinderGeometry(.05,.05,.06,12),capM);c.position.y=.14;gg.add(c);gg.visible=false;g.add(gg);RC.pool.shot.push({o:gg})}
 for(let i=0;i<6;i++){const gg=new T.Group();const b=new T.Mesh(new T.BoxGeometry(.16,.24,.05),gelM);gg.add(b);const c=new T.Mesh(new T.CylinderGeometry(.03,.03,.06,10),capM);c.position.y=.15;gg.add(c);gg.visible=false;g.add(gg);RC.pool.gel.push({o:gg})}
 for(let i=0;i<7;i++){const m=new T.Mesh(new T.CircleGeometry(.62,28),padM);m.rotation.x=-Math.PI/2;m.scale.set(1,.72,1);m.visible=false;m.receiveShadow=true;g.add(m);RC.pool.puddle.push({o:m})}
 for(let i=0;i<6;i++){const b=make("moewe");b.o.visible=false;b.o.scale.setScalar(.8);RC.pool.gull.push({o:b.o,b})}
 RC.rivals=[["moewe",-1.8,1.5,3.05,.85],["singschwan",-2.9,2.1,2.85,.6],["eisente",-2.3,1.1,2.7,.9],["eisvogel",-1.3,1.3,3.12,.9]].map(([n,z,y,v,sc])=>{const b=make(n);b.o.visible=false;b.o.scale.setScalar(sc);b.lane={z,y,v,sc};return b});
}
const LZ=[-.15,.95,2.05];
function rcPlan(){const P=[];let x=RC.start+9;const end=RC.start+RC.len-5;let k=0;
 while(x<end){const r=Math.random(),lanes=[0,1,2].sort(()=>Math.random()-.5);
  if(k%5===4){P.push({x,lane:lanes[0],t:Math.random()<.55?"shot":"gel"})}
  else if(r<.42){P.push({x,lane:lanes[0],t:"gull"});if(x>RC.start+35&&Math.random()<.45)P.push({x,lane:lanes[1],t:"gull"});else if(Math.random()<.5)P.push({x,lane:lanes[1],t:Math.random()<.5?"gel":"shot"})}
  else if(r<.78){P.push({x,lane:lanes[0],t:"puddle"});if(Math.random()<.5)P.push({x,lane:lanes[1],t:"puddle"});if(Math.random()<.35)P.push({x:x+.1,lane:lanes[2],t:"gel"})}
  else{P.push({x,lane:lanes[0],t:"gull"});P.push({x:x+2.6,lane:lanes[1],t:"puddle"})}
  x+=rnd(4.2,6.2)-Math.min(1.2,(x-RC.start)/RC.len*1.4);k++}
 return P}
api_race={start(){RC.on=true;RC.g.visible=true;RC.t=0;RC.done=false;RC.running=false;RC.x=RC.start;RC.v=0;RC.egg=false;RC.finish=[];RC.boost=0;RC.stam=1;RC.stun=0;RC.lane=1;RC.z=LZ[1];RC.jy=0;RC.vy=0;RC.hits=0;RC.items=0;
  Object.values(RC.pool).forEach(a=>a.forEach(e=>{e.o.visible=false;e.e=null}));RC.plan=rcPlan();api.mode="race";W.kevin.o.visible=false;W.helper.o.visible=false;W.gulls.forEach(g=>g.o.visible=false);
  const r=W.runner;r.o.visible=true;r.o.position.set(RC.start,H(RC.start,RC.z),RC.z);r.o.rotation.set(0,Math.PI/2,0);r.play("idle");
  RC.rivals.forEach(b=>{b.x=RC.start-.5;b.finished=0;b.snacked=0;b.o.visible=true;b.stopAt=b.name==="moewe"?RC.start+RC.len*.62:null;b.paused=0;b.o.position.set(b.x,H(b.x,b.lane.z)+b.lane.y,b.lane.z);b.o.rotation.y=Math.PI/2;b.play("fly")});
  W.eagle.o.visible=false;W.micha.o.visible=false;
  api.camOverride=()=>{const port=innerWidth<innerHeight,rx=W.runner.o.position.x,gy=H(rx,RC.z);return{p:new T.Vector3(rx-(port?5.4:4.4),gy+(port?2.9:2.2),RC.z*.55+.45),l:new T.Vector3(rx+(port?5:6),gy+.7,RC.z*.75+.2)}};const o=api.camOverride();camP.copy(o.p);look.copy(o.l);camT=1},
 go(){RC.running=true;W.runner.play("run",.1)},
 lane(d){if(!RC.running||RC.done)return;RC.lane=Math.max(0,Math.min(2,RC.lane+d))},
 jump(){if(!RC.running||RC.done||RC.jy>0)return;RC.vy=5.4;RC.jy=.001;api.emit("rcjump")},
 tap(){},
 rank(){return 1+RC.rivals.filter(b=>b.x>RC.x).length},
 stop(){RC.on=false;RC.running=false;RC.g.visible=false;api.camOverride=null;W.runner.o.visible=false;RC.rivals.forEach(b=>b.o.visible=false);W.eagle.o.visible=false;W.micha.o.visible=false;W.kevin.o.visible=true;W.helper.o.visible=true;W.gulls.forEach(g=>g.o.visible=true);api.mode="free";shot("deck",1.2)},
 tick(dt,t){if(!RC.on)return;const fx=RC.start+RC.len,r=W.runner;
  // Pool-Objekte den Plan-Einträgen vor dem Läufer zuweisen
  RC.plan.forEach(e=>{if(!e.obj&&!e.gone&&e.x>RC.x-2&&e.x<RC.x+30){const f=RC.pool[e.t].find(q=>!q.e);if(f){f.e=e;e.obj=f;f.o.visible=true;if(e.t==="gull"){f.b.play(Math.random()<.5?"peck":"idle");f.o.rotation.y=-Math.PI/2+rnd(-.5,.5);e.fly=0}}}
   if(e.obj&&(e.x<RC.x-3||(e.gone&&!e.fly))){e.obj.o.visible=false;e.obj.e=null;e.obj=null}
   if(e.obj){const o=e.obj.o,z=LZ[e.lane],gy=H(e.x,z);if(e.t==="puddle")o.position.set(e.x,gy+.03,z);else if(e.t==="gull"){if(e.fly){e.fly+=dt;o.position.set(e.x+e.fly*3,gy+e.fly*e.fly*3+e.fly*1.5,z-e.fly*4);if(e.fly>1.6){e.fly=0;e.gone=1}}else o.position.set(e.x,gy,z)}else{o.position.set(e.x,gy+.55+Math.sin(t*4+e.x)*.08,z);o.rotation.y+=dt*2.6}}});
  if(!RC.running){r.o.position.set(RC.x,H(RC.x,RC.z),RC.z);return}
  RC.t+=dt;
  // Tempo: Basis, Ausdauer, Boost, Stolpern
  RC.stam=Math.max(0,RC.stam-dt*(RC.boost>0?.01:.024));RC.stun=Math.max(0,RC.stun-dt);
  let tv=3.25*(.62+.38*Math.min(1,RC.stam/.35));if(RC.boost>0){RC.boost-=dt;tv*=1.6}if(RC.stun>0)tv*=.4;
  RC.v+=(tv-RC.v)*Math.min(1,dt*(RC.stun>0?8:2.4));
  if(!RC.done){RC.x+=RC.v*dt;r.mix.timeScale=.55+RC.v*.22}
  RC.z+=(LZ[RC.lane]-RC.z)*Math.min(1,dt*11);if(RC.jy>0){RC.vy-=dt*15;RC.jy=Math.max(0,RC.jy+RC.vy*dt)}
  r.o.position.set(RC.x,H(RC.x,RC.z)+RC.jy,RC.z);r.o.rotation.z=(LZ[RC.lane]-RC.z)*-.25;
  // Kollisionen
  if(!RC.done)RC.plan.forEach(e=>{if(e.done||e.gone||Math.abs(e.x-RC.x)>.42||Math.abs(LZ[e.lane]-RC.z)>.45)return;const p=new T.Vector3(e.x,H(e.x,LZ[e.lane])+.5,LZ[e.lane]);
   if(e.t==="shot"){e.done=e.gone=1;RC.boost=2.4;RC.items++;burst(p,"#c6f08a",16,3.5);api.emit("boost")}
   else if(e.t==="gel"){e.done=e.gone=1;RC.stam=Math.min(1,RC.stam+.42);RC.items++;burst(p,"#4fb3e8",14,3);api.emit("gel")}
   else if(e.t==="puddle"){e.done=1;if(RC.jy>.22){api.emit("rcclear","puddle")}else{RC.stun=Math.max(RC.stun,.45);RC.hits++;burst(p.setY(p.y-.4),"#8fd6e8",18,3);api.emit("rchit","puddle")}}
   else if(e.t==="gull"){e.done=1;e.fly=.01;e.obj&&e.obj.b.play("fly",.05);if(RC.boost>0){burst(p,"#ffffff",14,3.5);api.emit("rcclear","gull")}else if(RC.jy>.55){api.emit("rcclear","gull")}else{RC.stun=.85;RC.v*=.4;RC.stam=Math.max(0,RC.stam-.12);RC.hits++;shakeA=.3;burst(p,"#ffffff",16,3.5);api.emit("rchit","gull")}}});
  api.emit("stam",{stam:RC.stam,boost:RC.boost>0,v:RC.v});
  const km=Math.min(42.195,(RC.x-RC.start)/RC.len*42.195);api.time=RC.t;api.emit("km",km);
  RC.rivals.forEach(b=>{if(b.finished)return;let v=b.lane.v*(1+.1*Math.sin(t*.7+b.lane.z*3));if(b.stopAt&&b.x>b.stopAt&&!b.snacked){b.snacked=1;b.paused=3.2;b.play("peck",.1);api.emit("gullsnack")}if(b.paused>0){b.paused-=dt;v=0;if(b.paused<=0)b.play("fly",.1)}
   b.x+=v*dt;const gy=b.paused>0?0:b.lane.y+Math.sin(t*2+b.lane.z)*.12;b.o.position.set(b.x,H(b.x,b.lane.z)+gy,b.lane.z);if(b.x>=fx){b.finished=1;RC.finish.push(b.name)}});
  if(!RC.egg&&km>26){RC.egg=1;RC.eggT=0;W.eagle.o.visible=true;W.micha.o.visible=true;W.eagle.play("glide");W.micha.play("ride");api.emit("egg")}
  if(RC.egg&&RC.eggT<9){RC.eggT+=dt;const ex=RC.x-6+RC.eggT*5,ey=3.4+Math.sin(RC.eggT*1.5)*.4,ez=-1.2;W.eagle.o.position.set(ex,ey,ez);W.eagle.o.rotation.y=Math.PI/2;W.eagle.o.scale.setScalar(1);
   if(RC.eggT%1.2<dt)W.eagle.play(Math.random()<.5?"fly":"glide",.3);W.eagle.o.updateMatrixWorld(true);const bb=W.eagle.o.getObjectByName("body");const wp=new T.Vector3();(bb||W.eagle.o).getWorldPosition(wp);W.micha.o.position.set(wp.x-.05,wp.y+.05,wp.z);W.micha.o.rotation.y=Math.PI/2;W.micha.o.scale.setScalar(.42)}
  else if(RC.egg){W.eagle.o.visible=false;W.micha.o.visible=false}
  if(!RC.done&&RC.x>=fx){RC.done=true;RC.finish.push("kevin");r.play("cheer",.2);const rank=RC.finish.indexOf("kevin")+1;setTimeout(()=>api.emit("finish",{rank,time:RC.t,hits:RC.hits,items:RC.items}),900)}}};
var api_race;


/* ---------- Pommes-Verteidigung ---------- */
const FD={on:false,g:new T.Group(),pool:[],fries:10,shoo:0,t:0};
function buildFD(){FD.g.visible=false;S.add(FD.g);const x=0,z=2.2,y=H(x,z);
 FD.kevin=make("kevin");FD.kevin.o.visible=false;FD.kevin.o.position.set(x,y,z);FD.kevin.o.rotation.y=0;
 const box=new T.Group();const cone=new T.Mesh(new T.CylinderGeometry(.16,.09,.26,14,1,true),new T.MeshStandardMaterial({color:lin("#ef6a4f"),side:T.DoubleSide}));box.add(cone);
 FD.sticks=[];for(let i=0;i<10;i++){const f=new T.Mesh(new T.BoxGeometry(.035,.26,.035),new T.MeshStandardMaterial({color:lin("#f2c14e")}));f.position.set(Math.cos(i*2.4)*.07,.12+Math.random()*.05,Math.sin(i*2.4)*.07);f.rotation.set(Math.random()*.3-.15,0,Math.random()*.3-.15);box.add(f);FD.sticks.push(f)}
 box.position.set(x+.32,y+.78,z+.28);FD.box=box;FD.g.add(box);
 for(let i=0;i<9;i++){const b=make("moewe");b.o.visible=false;b.o.scale.setScalar(.85);b.o.userData.tap="fdgull";b.st="off";FD.pool.push(b)}
 FD.boss=make("moewe");FD.boss.o.visible=false;FD.boss.st="off";FD.bonus=make("eisvogel");FD.bonus.o.visible=false;FD.bonus.st="off"}
const FDW=[{t:0,n:1,label:"Welle 1: Späher",iv:1.55},{t:10,n:2,label:"Welle 2: Von allen Seiten",iv:1.15},{t:20,n:3,label:"Welle 3: Goldrausch",iv:.9},{t:31,n:4,label:"Der Boss kommt",iv:1.2}];
function fdTint(b,c){b.o.traverse(m=>{if(m.isMesh)m.material.color.set(c)})}
function fdSpawn(kind){const b=FD.pool.find(b=>b.st==="off");if(!b)return;const w=FD.wave;const tgt=FD.box.position;
 let a;if(w.n===1)a=Math.random()<.5?rnd(-.5,.5):Math.PI+rnd(-.5,.5);else a=rnd(0,Math.PI*2);
 const walk=w.n>=2&&Math.random()<.3;b.gold=w.n>=3&&Math.random()<.18;fdTint(b,b.gold?0xffd45a:0xffffff);b.o.visible=true;b.u=0;
 const r=walk?rnd(6,8):rnd(6.5,9.5);let fz=Math.sin(a)*r*.6;fz=Math.max(-6,Math.min(5,fz));b.from=new T.Vector3(tgt.x+Math.cos(a)*r,walk?0:rnd(4,6.5),tgt.z+fz);if(walk)b.from.y=H(b.from.x,b.from.z);
 b.st=walk?"walk":"dive";b.sp=(walk?.13:.24+FD.t*.004)*rnd(.85,1.2)*(b.gold?1.4:1);b.o.position.copy(b.from);b.play(walk?"peck":"fly",.1);if(walk)b.o.scale.setScalar(.8)}
function fdHit(b,x,y){const pos=b.o.position.clone().add(new T.Vector3(0,.3,0));
 if(b===FD.boss){b.hp--;b.u=Math.max(0,b.u-.3);b.once("squawk","fly");shakeA=.2;burst(pos,"#ffffff",10,3);if(b.hp>0){api.emit("fd",{fries:FD.fries,score:FD.score,shoo:FD.shoo,boss:b.hp,x,y,hit:0});return}
  b.st="flee";b.fleeFrom=b.o.position.clone();b.u=0;FD.score+=15;FD.shoo++;burst(pos,"#ffd45a",30,5);api.emit("fd",{fries:FD.fries,shoo:FD.shoo,score:FD.score,combo:FD.combo,pts:15,hit:1,boss:0,bossDown:1,x,y});return}
 if(b===FD.bonus){b.st="gone";b.o.visible=false;FD.score+=10;FD.slow=3;burst(pos,"#8fd6e8",26,4.5);api.emit("fd",{fries:FD.fries,shoo:FD.shoo,score:FD.score,combo:FD.combo,pts:10,hit:1,bonus:1,x,y});return}
 b.st="flee";b.u=0;b.fleeFrom=b.o.position.clone();b.once("squawk","fly");FD.shoo++;FD.combo=(FD.t-FD.lastHit<1.4)?FD.combo+1:1;FD.lastHit=FD.t;const pts=(b.gold?5:1)*Math.min(4,FD.combo);FD.score+=pts;
 burst(pos,b.gold?"#ffd45a":"#ffffff",b.gold?22:12,b.gold?4.5:3);if(FD.combo>=3||b.gold)FD.kevin.once("cheer","idle");api.emit("fd",{fries:FD.fries,shoo:FD.shoo,score:FD.score,combo:FD.combo,gold:b.gold,pts,hit:1,x,y})}
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let u=l?((px-ax)*dx+(py-ay)*dy)/l:0;u=Math.max(0,Math.min(1,u));return Math.hypot(px-(ax+u*dx),py-(ay+u*dy))}
function fdEnd(){FD.run=false;const win=FD.fries>=4;api.emit("fdEnd",{fries:FD.fries,shoo:FD.shoo,score:FD.score+FD.fries*3,win})}
api_fd={start(){FD.on=true;FD.run=false;FD.score=0;FD.combo=0;FD.lastHit=-9;FD.wave=FDW[0];FD.wi=0;FD.slow=0;FD.g.visible=true;FD.kevin.o.visible=true;FD.kevin.play("idle");FD.fries=10;FD.shoo=0;FD.t=0;FD.next=1;FD.sticks.forEach(f=>f.visible=true);
  FD.pool.forEach(b=>{b.o.visible=false;b.st="off"});[FD.boss,FD.bonus].forEach(b=>{b.o.visible=false;b.st="off"});FD.bonusAt=[24,28.5];W.kevin.o.visible=false;W.helper.o.visible=false;W.gulls.forEach(g=>g.o.visible=false);api.mode="fd";shot("fd",1.4)},
 go(){FD.run=true;api.emit("fdwave",FD.wave)},
 stop(){FD.on=false;FD.run=false;FD.g.visible=false;FD.kevin.o.visible=false;FD.pool.forEach(b=>{b.o.visible=false;b.st="off"});[FD.boss,FD.bonus].forEach(b=>{b.o.visible=false;b.st="off"});W.kevin.o.visible=true;W.helper.o.visible=true;W.gulls.forEach(g=>g.o.visible=true);api.mode="free"},
 swipe(ax,ay,bx,by){if(!FD.run)return 0;const R=Math.max(48,innerWidth*.075);let n=0;
  [...FD.pool,FD.boss,FD.bonus].forEach(b=>{if(!["dive","walk","boss","bonus"].includes(b.st)||b._cd>FD.t)return;const p=api.project(b.o.position.clone().add(new T.Vector3(0,b===FD.boss?.6:.3,0)));if(p.z>1)return;const rr=b===FD.boss?R*1.6:R;if(segD(p.x,p.y,ax,ay,bx,by)<rr){b._cd=FD.t+(b===FD.boss?.22:0);fdHit(b,p.x,p.y);n++}});
  return n},
 tap(x,y){const n=api_fd.swipe(x,y,x,y);if(!n&&FD.run)api.emit("fdmiss",{x,y});return n>0},
 tick(dt,t){if(!FD.on)return;const sl=FD.slow>0?.35:1;FD.slow=Math.max(0,FD.slow-dt);
  if(FD.run){FD.t+=dt;const nw=FDW.filter(w=>w.t<=FD.t).pop();if(nw!==FD.wave){FD.wave=nw;api.emit("fdwave",nw);if(nw.n===4){const b=FD.boss;b.st="boss";b.hp=5;b.u=0;b.o.visible=true;b.o.scale.setScalar(1.6);b.from=FD.box.position.clone().add(new T.Vector3(-9,6,-4));b.o.position.copy(b.from);b.sp=.055;b.play("fly",.1)}}
   FD.next-=dt*sl;if(FD.next<=0){fdSpawn();if(FD.wave.n>=2&&Math.random()<.3)setTimeout(()=>FD.run&&fdSpawn(),220);FD.next=FD.wave.iv*rnd(.7,1.2)}
   if(FD.bonusAt.length&&FD.t>=FD.bonusAt[0]){FD.bonusAt.shift();const b=FD.bonus;b.st="bonus";b.u=0;b.o.visible=true;b.o.scale.setScalar(1.3);b.play("fly",.1);api.emit("fdbonus")}}
  const tgt=FD.box.position;
  const steal=(b,n=1)=>{for(let i=0;i<n&&FD.fries>0;i++){FD.fries--;FD.sticks[FD.fries].visible=false}FD.combo=0;shakeA=.25;burst(tgt.clone(),"#f2c14e",6,2);api.emit("fd",{fries:FD.fries,shoo:FD.shoo,score:FD.score,combo:0,stolen:1});if(FD.fries<=0&&FD.run)fdEnd()};
  FD.pool.forEach(b=>{const p=b.o.position;
   if(b.st==="dive"){b.u=Math.min(1,b.u+dt*b.sp*sl);p.lerpVectors(b.from,tgt,b.u);p.y+=Math.sin(b.u*Math.PI)*1.2;const d=tgt.clone().sub(b.from);b.o.rotation.y=Math.atan2(d.x,d.z);
    if(b.u>=1){b.st="flee";b.u=0;b.fleeFrom=p.clone();b.once("squawk","fly");steal(b)}}
   else if(b.st==="walk"){b.u=Math.min(1,b.u+dt*b.sp*sl);const gx=tgt.x,gz=tgt.z+.35;p.set(b.from.x+(gx-b.from.x)*b.u,0,b.from.z+(gz-b.from.z)*b.u);p.y=H(p.x,p.z)+Math.abs(Math.sin(b.u*60))*.06;b.o.rotation.y=Math.atan2(gx-b.from.x,gz-b.from.z);
    if(b.u>=1){b.st="flee";b.u=0;b.fleeFrom=p.clone();b.once("squawk","fly");steal(b)}}
   else if(b.st==="flee"){b.u+=dt*.7;p.set(b.fleeFrom.x+Math.sign(b.fleeFrom.x-tgt.x||1)*b.u*7,b.fleeFrom.y+b.u*b.u*6+b.u*2,b.fleeFrom.z-b.u*6);if(b.u>1.4){b.st="off";b.o.visible=false;b.o.scale.setScalar(.85)}}});
  const B=FD.boss;if(B.st==="boss"){B.u=Math.min(1,B.u+dt*B.sp*sl);B.o.position.lerpVectors(B.from,tgt,B.u);B.o.position.y+=Math.sin(B.u*Math.PI)*1.5+Math.sin(t*3)*.15;const d=tgt.clone().sub(B.from);B.o.rotation.y=Math.atan2(d.x,d.z);
   if(B.u>=1){B.st="flee";B.u=0;B.fleeFrom=B.o.position.clone();B.once("squawk","fly");steal(B,3)}}
  else if(B.st==="flee"){B.u+=dt*.6;B.o.position.set(B.fleeFrom.x-B.u*8,B.fleeFrom.y+B.u*B.u*7+B.u*2,B.fleeFrom.z-B.u*6);if(B.u>1.5){B.st="off";B.o.visible=false}}
  const K=FD.bonus;if(K.st==="bonus"){K.u+=dt*.36;const x=-7+K.u*14;K.o.position.set(x,tgt.y+1.4+Math.sin(K.u*Math.PI)*1.4,tgt.z-1.5);K.o.rotation.y=Math.PI/2;if(K.u>1){K.st="off";K.o.visible=false}}
  api.fdLeft=Math.max(0,45-FD.t);if(FD.run&&FD.t>=45)fdEnd()}};
var api_fd;

/* ---------- Partikel und Wackler ---------- */
const PART=[],partG=new T.PlaneGeometry(.09,.045);let shakeA=0;
function burst(pos,color,n=12,spd=3){for(let i=0;i<n;i++){const m=new T.Mesh(partG,new T.MeshBasicMaterial({color:lin(color),transparent:true,side:T.DoubleSide,depthWrite:false}));m.position.copy(pos);const v=new T.Vector3(rnd(-1,1),rnd(.2,1.4),rnd(-1,1)).normalize().multiplyScalar(spd*rnd(.5,1.2));S.add(m);PART.push({m,v,life:rnd(.7,1.3),rot:new T.Vector3(rnd(-8,8),rnd(-8,8),rnd(-8,8))})}}
function partTick(dt){for(let i=PART.length-1;i>=0;i--){const p=PART[i];p.life-=dt;p.v.y-=dt*4.5;p.v.multiplyScalar(1-dt*1.2);p.m.position.addScaledVector(p.v,dt);p.m.rotation.x+=p.rot.x*dt;p.m.rotation.y+=p.rot.y*dt;p.m.material.opacity=Math.min(1,p.life*1.5);if(p.life<=0){S.remove(p.m);p.m.material.dispose();PART.splice(i,1)}}}
/* ---------- Kamera ---------- */
const SHOT={
 prolog:{p:[5,3.4,15.5],l:[0,1.6,3]},
 spot:{p:[1.6,2.9,8.6],l:[0,2.2,-10]},
 deck:{p:[-5.5,1.5,6.2],l:[-1,.7,0]},
 pack:{p:[0,2.2,9],l:[0,1.6,0]},
 dj:{p:[0,2.6,9.2],l:[0,.9,1.4]},
 race:{p:[0,2.4,7],l:[0,.9,0]},
 fd:{p:[0,2.5,8.4],l:[0,1.5,1.8]},
 routes:{p:[0,26,30],l:[0,0,-2]},
 detail:{p:[-10,8,16],l:[0,1,0]},
 dates:{p:[8,2.6,10],l:[0,1.4,0]},
 final:{p:[-3,2.2,11],l:[0,2.4,-20]},
 reveal:{p:[0,19,30],l:[0,0,-18]},
};
let camFrom=null,camTo=SHOT.prolog,camT=1,look=new T.Vector3(...SHOT.prolog.l),camP=new T.Vector3(...SHOT.prolog.p),par={x:0,y:0},drag={yaw:0,pitch:0};
cam.position.copy(camP);cam.lookAt(look);
function shot(n,dur=1.8){const s=SHOT[n];if(!s)return;camFrom={p:cam.position.clone(),l:look.clone()};camTo=s;camT=0;camDur=dur;api.shotName=n;drag.yaw=drag.pitch=0}
let camDur=1.8;
addEventListener("pointermove",e=>{par.x=(e.clientX/innerWidth-.5);par.y=(e.clientY/innerHeight-.5)},{passive:true});

/* ---------- Tippen: Pommes, Kevin, Helfer ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2();const fries=[];let friesLost=0;
const fryM=new T.MeshStandardMaterial({color:lin("#f2c14e"),roughness:.6}),fryG=new T.BoxGeometry(.05,.05,.34);
function pick(x,y){ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(ndc,cam);
 const hits=ray.intersectObjects(chars.filter(c=>c.o.visible).map(c=>c.o),true);
 if(hits.length){let o=hits[0].object;while(o&&!o.userData.tap)o=o.parent;if(o)return{kind:o.userData.tap,obj:o}}
 const g=ray.intersectObject(World_ground);if(g.length)return{kind:"ground",point:g[0].point};return null}
function throwFry(pt){const m=new T.Mesh(fryG,fryM);const from=cam.position.clone().add(new T.Vector3(0,-.6,0));m.position.copy(from);m.castShadow=true;S.add(m);
 const f={m,from,to:pt.clone().add(new T.Vector3(0,.05,0)),t:0,landed:false};fries.push(f);
 // nächste freie Möwe
 const g=W.gulls.filter(g=>g.state==="idle").sort((a,b)=>a.o.position.distanceTo(pt)-b.o.position.distanceTo(pt))[0];
 if(g){g.state="go";g.target=f;g.t0=clock.elapsedTime;g.play("fly",.15)}
 api.emit("fry")}
api_tap=(x,y)=>{if(!api.loaded||api.mode!=="free")return false;const h=pick(x,y);if(!h)return false;
 if(h.kind==="kevin"){W.kevin.once(Math.random()<.5?"cheer":"wave",W.kevin.cur==="spot"?"spot":"idle");api.emit("kevin");return true}
 if(h.kind==="helper"){helperLoop();return true}
 if(h.kind==="gull"){const g=W.gulls.find(g=>g.o===h.obj);if(g&&g.state==="idle")g.once("squawk",Math.random()<.5?"idle":"peck");api.emit("gull");return true}
 if(h.kind==="ground"&&h.point.z<8){throwFry(h.point);return true}return false};
var api_tap;

/* ---------- Eisvogel-Helfer (folgt der Kamera) ---------- */
const HP={x:.62,y:-.34,d:3.2};let helperFly=0,helperSpin=0;
function helperLoop(){helperFly=1;helperSpin=0;W.helper.play("fly",.1);api.emit("helper")}
function helperPos(t){const v=new T.Vector3(HP.x*(cam.aspect>1?1.35:.55),HP.y,-HP.d).applyMatrix4(cam.matrixWorld);return v}

/* ---------- Modi ---------- */
const api={burst(p,c,n,s){burst(p,c,n,s)},shake(a){shakeA=Math.max(shakeA,a)},get fdApi(){return api_fd},get djApi(){return api_dj},get raceApi(){return api_race},loaded:false,mode:"free",ready,shot,S,cam,H,W,T,tap:(x,y)=>api_tap(x,y),ls:{},
 on(n,f){(this.ls[n]=this.ls[n]||[]).push(f)},emit(n,d){(this.ls[n]||[]).forEach(f=>f(d))},
 celebrate(){helperLoop();if(W.kevin)W.kevin.once("cheer",W.kevin.cur==="spot"?"spot":"idle")},
 setMode(m){this.mode=m;if(W.kevin)W.kevin.o.visible=m!=="spot";if(W.helper)W.helper.o.visible=m!=="spot"},
 get friesLost(){return friesLost},
 look(yaw,pitch){drag.yaw=yaw;drag.pitch=pitch},
 project(v){const p=v.clone().project(cam);return{x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight,z:p.z}},
 spotPlace(){SHOT.spot.p=[1.6,H(1.6,7.6)+1.3,7.3];SHOT.spot.l=[0,1.2,-12];const P={seeadler:{p:EAGLEPOST.clone().add(new T.Vector3(0,-.42,0)).toArray(),s:1},singschwan:{p:[6.5,-.3,-9],water:1,s:.9},eisente:{p:[-5,-.32,-15],water:1,s:1.3},zwergsaeger:{p:[-17,-.32,-5],water:1,s:1.3},
  eisvogel:{p:POSTS[4].clone().add(new T.Vector3(0,-.08,0)).toArray(),s:1},schneeammer:{p:[-7.5,0,2.2],ground:1,s:1.05},seidenschwanz:{p:perchTree.userData.top.toArray(),s:1.05}};
  Object.entries(P).forEach(([k,v])=>{const b=W.species[k];if(!b)return;const p=new T.Vector3(...v.p);if(v.ground)p.y=H(p.x,p.z);b.o.position.copy(p);b.base=p.clone();b.spot=v;b.o.scale.multiplyScalar(1);b.o.scale.setScalar(v.s);b.o.rotation.y=rnd(-2,2);b.o.visible=!this.found.has(k);b.play(v.fly?"glide":"idle")})},
 found:new Set(),
 speciesScreen(k){const b=W.species[k];if(!b||!b.o.visible)return null;const v=b.o.position.clone();v.y+=.25*b.o.scale.y;return this.project(v)},
 speciesAct(k){const b=W.species[k];if(!b||b.leaving)return;const A=b.A;const n=A.squawk?"squawk":A.peck?"peck":null;if(n)b.once(n,b.spot&&b.spot.fly?"glide":"idle");if(!(b.spot&&b.spot.fly))b.o.rotation.y+=rnd(-.9,.9)},
 flyAway(k){const b=W.species[k];if(!b)return;b.leaving=clock.elapsedTime;b.play("fly",.1)},
 zoom(f){fovTarget=f},
 fog(l,instant){fogGoal=l;if(instant){fogLv=l;applyFog(l)}const hide=l>.35;if(W.gulls)W.gulls.forEach(g=>g.o.visible=!hide&&this.mode==="free");if(W.flock)W.flock.forEach(b=>b.o.visible=!hide);sea.foam.visible=!hide},
 get fogLevel(){return fogLv},
 reveal(){fogGoal=0;fogSpeed=.28;shot("reveal",6);W.flock.forEach(b=>{b.o.visible=true;b.f.h=rnd(9,15)});setTimeout(()=>{if(W.gulls)W.gulls.forEach(g=>g.o.visible=true);sea.foam.visible=true},2500)},
 dj:null,race:null,camOverride:null,
 hooks:[],render:!document.getElementById("intro")};

/* ---------- Schleife ---------- */
let fovTarget=null,fogSpeed=.5;function baseFov(){return innerWidth<innerHeight?52:38}
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;if(fovTarget==null)cam.fov=baseFov();cam.updateProjectionMatrix()}size();addEventListener("resize",size);
let last=0;
function frame(){requestAnimationFrame(frame);if(document.hidden||!api.render)return;const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;
 // Kamera
 if(camT<1){camT=Math.min(1,camT+dt/camDur);const e=ease(camT);camP.lerpVectors(camFrom.p,new T.Vector3(...camTo.p),e);look.lerpVectors(camFrom.l,new T.Vector3(...camTo.l),e)}
 else if(api.camOverride){const o=api.camOverride(dt);camP.lerp(o.p,Math.min(1,dt*3));look.lerp(o.l,Math.min(1,dt*3))}
 else{camP.set(...camTo.p);look.set(...camTo.l)}
 cam.position.copy(camP).add(new T.Vector3(par.x*.5+(Math.random()-.5)*shakeA,-par.y*.25+(Math.random()-.5)*shakeA,0));shakeA=Math.max(0,shakeA-dt*1.8);
 const lk=look.clone();if(drag.yaw||drag.pitch){const d=lk.clone().sub(cam.position),r=d.length();const yaw=Math.atan2(d.x,-d.z)+drag.yaw,pit=Math.asin(cl(d.y/r,-1,1))+drag.pitch;lk.copy(cam.position).add(new T.Vector3(Math.sin(yaw)*Math.cos(pit),Math.sin(pit),-Math.cos(yaw)*Math.cos(pit)).multiplyScalar(r))}
 cam.lookAt(lk);cam.updateMatrixWorld();
 sea.tick(t);snow.tick(dt,t);
 if(api.loaded){
  chars.forEach(c=>{if(c.o.visible)c.mix.update(dt)});
  // Schwarm
  W.flock.forEach(b=>{const f=b.f,a=t*f.sp+f.ph;const x=Math.cos(a)*f.r,z=f.cz+Math.sin(a)*f.r*.35,y=f.h+Math.sin(t*.7+f.ph)*.8;const nx=Math.cos(a+.01*Math.sign(f.sp))*f.r,nz=f.cz+Math.sin(a+.01*Math.sign(f.sp))*f.r*.35;b.o.position.set(x,y,z);b.o.rotation.y=Math.atan2(nx-x,nz-z);b.o.rotation.z=-Math.sign(f.sp)*.25});
  // Pommes
  for(let i=fries.length-1;i>=0;i--){const f=fries[i];if(!f.landed){f.t=Math.min(1,f.t+dt*1.6);f.m.position.lerpVectors(f.from,f.to,f.t);f.m.position.y+=Math.sin(f.t*Math.PI)*2;f.m.rotation.x+=dt*12;f.m.rotation.y+=dt*7;if(f.t>=1){f.landed=true;f.m.rotation.set(0,rnd(0,3),0);f.m.position.y=f.to.y+.03}}}
  W.gulls.forEach(g=>{
   if(g.state==="go"&&g.target){const f=g.target,tg=f.m.position,p=g.o.position;const d=tg.clone().sub(p);d.y=0;const dist=d.length();
    g.o.rotation.y=Math.atan2(d.x,d.z);const sp=Math.min(dist,dt*5.5);p.add(d.normalize().multiplyScalar(sp));p.y=H(p.x,p.z)+(dist>.5?Math.min(1.2,dist*.4):0);
    if(dist<.35&&f.landed){S.remove(f.m);fries.splice(fries.indexOf(f),1);friesLost++;g.state="back";g.once("squawk","fly");api.emit("stolen",friesLost)}}
   else if(g.state==="back"){const p=g.o.position,d=g.home.clone().sub(p);d.y=0;const dist=d.length();if(dist<.2){g.state="idle";g.play(Math.random()<.5?"idle":"peck");p.y=H(p.x,p.z)}else{g.o.rotation.y=Math.atan2(d.x,d.z);p.add(d.normalize().multiplyScalar(Math.min(dist,dt*4)));p.y=H(p.x,p.z)+Math.min(1,dist*.35)}}
  });
  // Helfer
  const hp=helperPos(t);if(helperFly>0){helperSpin+=dt*5;helperFly-=dt*.55;const r=.55*Math.sin(Math.min(1,helperSpin/6.28)*Math.PI);hp.add(new T.Vector3(Math.cos(helperSpin)*r,Math.sin(helperSpin*2)*.15+r*.4,Math.sin(helperSpin)*r).applyQuaternion(cam.quaternion));if(helperFly<=0)W.helper.play("idle",.3)}
  W.helper.o.position.lerp(hp,camT<1?1:.25);const toCam=cam.position.clone().sub(W.helper.o.position);W.helper.o.rotation.set(0,Math.atan2(toCam.x,toCam.z)-.7,0);
  Object.values(W.species).forEach(b=>{if(!b.o.visible||!b.base)return;if(b.leaving!=null){const u=t-b.leaving;b.o.position.y=b.base.y+u*u*1.8+u*1.2;b.o.position.x=b.base.x+u*2;if(u>3){b.o.visible=false;b.leaving=null}return}
   if(b.spot.fly){const a=t*.35;b.o.position.set(b.base.x+Math.cos(a)*2.2,b.base.y+Math.sin(t*.8)*.4,b.base.z+Math.sin(a)*1.4);b.o.rotation.y=-a;b.o.rotation.z=.3}
   else if(b.spot.water){b.o.position.y=b.base.y+Math.sin(t*1.3+b.base.x)*.05;b.o.position.x=b.base.x+Math.sin(t*.15+b.base.z)*1.2;b.o.rotation.y=Math.cos(t*.15+b.base.z)>0?Math.PI/2:-Math.PI/2}});
  { const f=fovTarget==null?baseFov():fovTarget;if(Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()} }
  partTick(dt);api_dj.tick(dt,t);api_race.tick(dt,t);api_fd.tick(dt,t);
  if(Math.abs(fogLv-fogGoal)>.001){fogLv+=(fogGoal-fogLv)*Math.min(1,dt*fogSpeed*3);applyFog(fogLv)}
  blobs.forEach(b=>{const o=b.ch.o;b.m.visible=o.visible;if(!o.visible)return;const gy=H(o.position.x,o.position.z);const hgt=o.position.y-gy;b.m.position.set(o.position.x,gy+.02,o.position.z);const k=Math.max(.2,1-hgt*.35);b.m.scale.set(b.size*(1+hgt*.2),1,b.size*(1+hgt*.2));b.m.material.opacity=k});
  api.hooks.forEach(f=>f(dt,t));
 }
 // Adaptive Qualität: wenn das Gerät zu langsam ist, teure Effekte abschalten
 if(perf.lvl<2){perf.n++;perf.sum+=dt;if(perf.n>=150){const avg=perf.sum/perf.n;perf.n=0;perf.sum=0;if(avg>1/42){perf.lvl++;if(perf.lvl===1&&AOP){const i=COMP.passes.indexOf(AOP);if(i>=0)COMP.passes[i]=new T.RenderPass(S,cam);AOP=null}else{R.setPixelRatio(1);COMP&&COMP.setPixelRatio&&COMP.setPixelRatio(1);perf.lvl=2}}}}
 if(MB){const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),w=look.clone();const a=w.clone().applyMatrix4(vp);let v=new T.Vector2();if(prevVP){const b=w.clone().applyMatrix4(prevVP);v.set((a.x-b.x)*.5,(a.y-b.y)*.5);}prevVP=vp;const L=v.length(),mx=.012;if(L>mx)v.multiplyScalar(mx/L);if(L<.0006)v.set(0,0);MB.uniforms.vel.value.lerp(v.multiplyScalar(-.55),.5);MB.uniforms.rad.value=api.mode==="race"?Math.min(.05,Math.max(0,(RC.v-3)*.02)):0;MB.enabled=MB.uniforms.vel.value.length()>.0004||MB.uniforms.rad.value>.002}
 if(COMP){COMP.render()}else R.render(S,cam)}
let COMP=null;
try{if(T.EffectComposer&&T.UnrealBloomPass){R.toneMapping=T.NoToneMapping;R.outputEncoding=T.LinearEncoding;
 const rt=new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType});COMP=new T.EffectComposer(R,rt);
 let aoOk=false;if(!phone&&T.SSAOPass){try{const ao=new T.SSAOPass(S,cam,innerWidth,innerHeight);ao.kernelRadius=.45;ao.minDistance=.0008;ao.maxDistance=.05;ao.beautyRenderTarget.dispose();ao.beautyRenderTarget=new T.WebGLRenderTarget(innerWidth,innerHeight,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter});COMP.addPass(ao);aoOk=true;AOP=ao}catch(e){console.warn("ssao",e)}}
 if(!aoOk)COMP.addPass(new T.RenderPass(S,cam));
 if(!phone){const bl=new T.UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.22,.5,.93);COMP.addPass(bl)}
 const grade=new T.ShaderPass({uniforms:{tDiffuse:{value:null},exposure:{value:.92},vig:{value:.3},time:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform sampler2D tDiffuse;uniform float exposure,vig,time;varying vec2 vUv;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*exposure;c=aces(c);c=pow(c,vec3(1./2.2));vec2 d=vUv-.5;c*=1.-vig*dot(d,d)*1.6;c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.12);c=(c-.5)*1.06+.5;c+=(hash(vUv*vec2(1920.,1080.)+time)-.5)*.018;gl_FragColor=vec4(c,1.);}"});
 const mb=new T.ShaderPass({uniforms:{tDiffuse:{value:null},vel:{value:new T.Vector2()},rad:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform sampler2D tDiffuse;uniform vec2 vel;uniform float rad;varying vec2 vUv;void main(){vec2 d=vUv-.5;float m=smoothstep(.05,.5,length(d));vec2 v=vel*(.35+.65*m)+d*rad*m;vec4 c=vec4(0.);for(int i=0;i<10;i++){float t=float(i)/9.-.5;c+=texture2D(tDiffuse,vUv+v*t);}gl_FragColor=c/10.;}"});
 COMP.addPass(mb);MB=mb;
 COMP.addPass(grade);GRADE=grade;
 addEventListener("resize",()=>COMP.setSize(innerWidth,innerHeight));COMP.setPixelRatio&&COMP.setPixelRatio(R.getPixelRatio())}}catch(e){console.warn(e);COMP=null;R.toneMapping=T.ACESFilmicToneMapping;R.outputEncoding=T.sRGBEncoding}
frame();
return api;
})();
