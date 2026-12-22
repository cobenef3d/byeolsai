/* three.js 장면: 노드·연결선·별자리판·별. window.createScene(canvas, labels, callbacks) */
window.createScene=async function(canvas,labelBox,cb){
const T=await import('three');
T.ColorManagement.enabled=false;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, TAU=Math.PI*2;
// 휴대폰·태블릿은 LOW: 해상도 상한, 별 수, 연결선 분할을 줄이고 쉬는 동안 30fps로 그린다
const LOW=matchMedia('(pointer:coarse)').matches||innerWidth<700;
const gl=new T.WebGLRenderer({canvas,antialias:!LOW,powerPreference:'high-performance'});
gl.outputColorSpace=T.LinearSRGBColorSpace;gl.setClearColor(0x111315,1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.5,900);
const U={time:{value:0},res:{value:new T.Vector2()},warp:{value:0},reveal:{value:0},zone:{value:0},disc:{value:1},noise:{value:bakeNoise()}};
// 구름무늬를 한 번만 구워 두고 텍스처로 읽는다 (픽셀마다 노이즈를 계산하지 않게)
function bakeNoise(){const n=256,d=new Uint8Array(n*n*4),g=[8,16,32].map(c=>({c,v:Float32Array.from({length:c*c},Math.random)})),w=[.55,.3,.15];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;g.forEach(({c,v},o)=>{const X=x/n*c,Y=y/n*c,i=X|0,j=Y|0;let a=X-i,b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const q=(p,r)=>v[(r%c)*c+p%c];s+=w[o]*((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)});const k=(y*n+x)*4;d[k]=d[k+1]=d[k+2]=s*255;d[k+3]=255}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296)(20240617);
const hash=str=>{let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
const V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ---------- 별 ---------- */
{const N=LOW?1300:5200,p=new Float32Array(N*3),c=new Float32Array(N*3),q=new Float32Array(N*2);
 const pal=['#5cc49a','#ff8468','#e2c48a','#f1ede3','#7fb0f2'].map(x=>new T.Color(x));
 for(let i=0;i<N;i++){const far=rnd()<.55;let r,a=rnd()*TAU,y;
  if(far){r=150+rnd()*200;const u=rnd()*2-1,s=Math.sqrt(1-u*u);p.set([r*s*Math.cos(a),r*u,r*s*Math.sin(a)],i*3)}
  else{r=56+Math.pow(rnd(),1.6)*120;a+=r*.02;y=(rnd()-.5)*(rnd()*16);p.set([r*Math.cos(a),y,r*Math.sin(a)],i*3)}
  const k=rnd()<.3?pal[i%5]:pal[3];c.set([k.r,k.g,k.b],i*3);q.set([.5+Math.pow(rnd(),6)*2.6,rnd()*TAU],i*2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('q',new T.BufferAttribute(q,2));
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
  vertexShader:`attribute vec2 q;varying vec3 vC;varying float vA;uniform float time,warp;uniform vec2 res;
  void main(){vec3 p=position;float r=length(p.xz),a=atan(p.z,p.x)+time*.6/(r*.35+20.)+warp*warp*90./(r+30.);
   float k=1.-warp*.55;p.xz=vec2(cos(a),sin(a))*r*k;p.y*=1.-warp*.5;
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vC=color;
   vA=(.45+.55*sin(time*.9+q.y))*.8+warp*.5;gl_PointSize=clamp(q.x*res.y*.0026*(120./-mv.z+.75),1.,14.)*(1.+warp*1.4);}`,
  fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float k=exp(-d*d*4.)-.02;if(k<=0.)discard;gl_FragColor=vec4(vC*k*vA,1.);}`});
 const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=-5;scene.add(pts);
 // 판 바깥을 두르는 별자리들
 const L=[];for(let i=0;i<30;i++){let a=i/30*TAU+rnd()*.1,r=57+rnd()*9,y=(rnd()-.5)*2;const n=3+Math.floor(rnd()*4);
  for(let j=0;j<n;j++){const na=a+(rnd()*.5+.25)*.11,nr=clamp(r+(rnd()-.5)*9,54,72);L.push(r*Math.cos(a),y,r*Math.sin(a),nr*Math.cos(na),y,nr*Math.sin(na));a=na;r=nr}}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(L,3));
 const lm=new T.LineBasicMaterial({color:0xece6d8,transparent:true,opacity:.16,depthWrite:false});const con=new T.LineSegments(lg,lm);con.renderOrder=-4;
 const dm=new T.PointsMaterial({color:0xece6d8,size:.75,transparent:true,opacity:.7,depthWrite:false,map:dotTex()});const dots=new T.Points(lg,dm);dots.renderOrder=-4;
 const grp=new T.Group();grp.add(con,dots);scene.add(grp);var asterism=grp;}
function dotTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}

/* ---------- 별자리판: 가까이 · 편하게 · 거리 두기 ---------- */
const RING=[15.5,27.5,37.8,48];
const disc=new T.Mesh(new T.PlaneGeometry(112,112),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,defines:LOW?{LOW:1}:{},
 vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vP;uniform float reveal,zone,time,disc;
 void main(){float r=length(vP),a=atan(vP.y,vP.x);float px=max(length(dFdx(vP)),length(dFdy(vP)))*.75+.0001;
  #define LN(d,w) (1.-smoothstep(w,w+px*1.3,abs(d)))*min(1.,(w*2.+px)/px*.8)
  float l=0.;l+=LN(r-15.5,.03)*.5;l+=LN(r-27.5,.05)*.9;l+=LN(r-37.8,.05)*.9;l+=LN(r-48.,.07);l+=LN(r-51.,.04)*.8;
  float in1=step(15.5,r)*step(r,48.);float k=28./6.2831853;float da=(fract(a*k+.5)-.5)/k*r;l+=LN(da,.02)*in1*.3;
  float k2=180./6.2831853;float db=(fract(a*k2+.5)-.5)/k2*r;l+=LN(db,.03)*step(48.,r)*step(r,mix(49.,49.8,step(.5,fract(a*k2*.2))))*.7;
  vec3 ink=vec3(.925,.9,.845);vec3 near=vec3(.36,.76,.62),far=vec3(1.,.42,.3);
  float n=smoothstep(27.5,18.,r)*step(15.5,r),f=smoothstep(37.8,48.,r)*step(r,48.);
  vec3 col=ink*l*.34;float z=.05+.13*zone;col+=near*n*z+far*f*z*.85;
  #ifndef LOW
  float sw=fract((a+3.14159)/6.2831853-time*.02);col+=near*pow(sw,14.)*in1*.07;
  #endif
  float on=smoothstep(0.,1.,(reveal*62.-r)/6.);float edge=exp(-abs(reveal*62.-r)*.5)*(1.-step(.999,reveal))*step(.001,reveal);
  col=col*on+near*edge*.5*step(r,51.);
  gl_FragColor=vec4(col*disc,1.);}`,blending:T.AdditiveBlending}));
disc.rotation.x=-Math.PI/2;disc.renderOrder=-3;scene.add(disc);

/* ---------- 연결선 ---------- */
const MAXL=260,SEG=LOW?14:26,links={list:[],geo:new T.InstancedBufferGeometry()};
{const t=[],s=[],ix=[];for(let i=0;i<=SEG;i++){t.push(i/SEG,i/SEG);s.push(-1,1);if(i<SEG){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=links.geo;g.setAttribute('t',new T.Float32BufferAttribute(t,1));g.setAttribute('side',new T.Float32BufferAttribute(s,1));g.setIndex(ix);
 for(const [n,k] of [['iA',3],['iB',3],['iC',3],['iCol',3],['iP',4]]){const a=new T.InstancedBufferAttribute(new Float32Array(MAXL*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a)}
 g.instanceCount=0;
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`attribute float t,side;attribute vec3 iA,iB,iC,iCol;attribute vec4 iP;uniform vec2 res;varying float vT,vS,vL;varying vec3 vC;varying vec4 vP;
 vec3 bz(float t){float u=1.-t;return u*u*iA+2.*u*t*iC+t*t*iB;}
 void main(){vec4 a=projectionMatrix*viewMatrix*vec4(bz(t),1.),b=projectionMatrix*viewMatrix*vec4(bz(t+.02),1.);
  vec2 d=(b.xy/b.w-a.xy/a.w)*res;d=normalize(d+1e-5);a.xy+=vec2(-d.y,d.x)*side*(iP.x+1.5)/res*a.w;gl_Position=a;
  vT=t;vS=side*(iP.x+1.5);vL=distance(iA,iB);vC=iCol;vP=iP;if(a.w<1.||iP.y<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`uniform float time;varying float vT,vS,vL;varying vec3 vC;varying vec4 vP;
 void main(){float k=1.-smoothstep(vP.x-.2,vP.x+1.5,abs(vS));float b=.5;
  if(vP.z>1.5&&vP.z<2.5){float f=fract(vT*vL*.55-time*.15);b=step(.42,f)*(.75+.25*sin(time*7.+vP.w*30.+floor(vT*vL*.55)*4.));}
  else if(vP.z>.5){float f=fract(vT*max(1.,vL*.05)-time*.22+vP.w);b=.42+1.5*pow(f,9.);}
  gl_FragColor=vec4(vC*k*b*vP.y,1.);}`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=-2;scene.add(mesh);}

/* ---------- 노드 ---------- */
const quad=new T.PlaneGeometry(2,2),nodes=new Map(),texes=new Map();
function glyph(word,serif){const key=(serif?'h':'k')+word;if(texes.has(key))return texes.get(key);
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
 const n=[...word].length,sz=serif?190:n===1?150:n===2?112:n===3?82:64;x.font=serif?`900 ${sz}px "Byeolsai Hanja","Noto Serif CJK KR",serif`:`700 ${sz}px "Byeolsai Serif","Byeolsai Sans",sans-serif`;
 const mt=x.measureText(word),dy=(mt.actualBoundingBoxAscent-mt.actualBoundingBoxDescent)/2;x.fillText(word,128,128+dy-(x.textBaseline==='middle'?0:0));
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;texes.set(key,t);return t}
const VS=`uniform float size,scale;varying vec2 p;void main(){p=position.xy*scale;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*size*scale;gl_Position=projectionMatrix*mv;}`;
const FS=`varying vec2 p;uniform sampler2D tex;uniform vec3 color,ink;uniform sampler2D noise;uniform float fill,glow,alpha,scale,time,ring;
 #ifdef CORE
 #define PAD .78
 #else
 #define PAD .86
 #endif
 float fb(vec2 v){return texture2D(noise,v*.125).r;}
 void main(){float r=length(p),aa=fwidth(r)*1.2;float body=1.-smoothstep(1.-aa,1.+aa*.2,r);
  vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float rim=pow(1.-n.z,2.4),li=max(dot(n,normalize(vec3(-.45,.7,.6))),0.);
  vec3 col=mix(vec3(.085,.09,.1),color,fill)*(.5+.62*li)+color*rim*(.55+.45*glow);
  #ifdef CORE
  {float f=fb(p*2.2+vec2(time*.12,-time*.18));float g=fb(p*4.+f*2.-time*.2);col=mix(color*.42,color*1.12,smoothstep(.2,.8,g+li*.25))+vec3(1.,.95,.85)*rim*rim*.5;}
  #endif
  float g=texture2D(tex,p*.5/PAD+.5,-1.).a*body;col=mix(col,ink,g);
  float e=max(r-1.,0.),halo=exp(-e*(PAD<.8?2.6:4.2))*smoothstep(scale,1.,r)*step(1.-aa,r)*(1.-body);
  #ifdef CORE
  {vec2 q=p/max(r,.001);float f=fb(q*2.4+vec2(time*.16,r*1.4-time*.35));halo*=.35+1.5*smoothstep(.3,.85,f);}
  #endif
  float rg=ring*(1.-smoothstep(.03,.03+aa*1.5,abs(r-1.28)));
  gl_FragColor=vec4((col*body+color*halo*(.16+.75*glow)+color*rg)*alpha,body*alpha);}`;
const white=new T.Color('#fbf7ee'),dark=new T.Color('#15171a');
function makeNode(d){
 const u={size:{value:d.size},scale:{value:d.core?3.4:2.4},tex:{value:null},color:{value:new T.Color()},ink:{value:new T.Color()},fill:{value:0},glow:{value:.4},alpha:{value:0},ring:{value:0},time:U.time,noise:U.noise};
 const m=new T.Mesh(quad,new T.ShaderMaterial({uniforms:u,defines:d.core?{CORE:1}:{},vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,depthTest:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
 m.frustumCulled=false;scene.add(m);
 const el=document.createElement('div');el.className='lb k-'+d.kind;labelBox.append(el);
 const s=hash(d.id+'x')*TAU,s2=hash(d.id+'y')*2-1,far=V(Math.cos(s)*150,s2*90,Math.sin(s)*150);
 return {id:d.id,m,u,el,pos:d.core?V(0,0,0):far.clone(),vel:V(0,0,0),home:V(0,0,0),goal:V(0,0,0),born:0,far,a:0,seed:hash(d.id)*TAU,k:1,show:0}}
function dress(n,d){n.d=d;n.u.color.value.set(d.color);n.u.fill.value=d.fill??.16;n.u.ink.value.copy(d.darkInk?dark:white);n.u.tex.value=glyph(d.word,d.serif);n.home.fromArray(d.home);
 const key=d.label+'|'+(d.sub||'');if(n.key!==key){n.key=key;n.el.replaceChildren(Object.assign(document.createElement('b'),{textContent:d.word===d.label?'':d.label}));if(d.sub)n.el.append(Object.assign(document.createElement('span'),{textContent:d.sub}));n.w=0}
 n.el.classList.toggle('big',!!d.big)}
let clock=0,stage='seed',lens='all',sel=null,hover=null,drag=null,adj=new Map();
function setGraph(g){
 const seen=new Set();
 for(const d of g.nodes){let n=nodes.get(d.id);seen.add(d.id);if(!n){n=makeNode(d);nodes.set(d.id,n);n.born=clock+(stage==='full'?.1:0);if(stage==='full')n.pos.copy(V(...d.home).multiplyScalar(1.6))}
  else if(n.d.label!==d.label&&stage==='seed')n.k=.55; dress(n,d)}
 for(const [id,n] of nodes)if(!seen.has(id)){scene.remove(n.m);n.m.material.dispose();n.el.remove();nodes.delete(id);if(sel===id)sel=null;if(hover===id)hover=null}
 const old=new Map(links.list.map(l=>[l.key,l.al]));adj=new Map();
 links.list=g.links.filter(l=>nodes.has(l.a)&&nodes.has(l.b)).slice(0,MAXL).map(l=>{const key=l.a+'>'+l.b+l.kind;for(const [x,y] of [[l.a,l.b],[l.b,l.a]]){if(!adj.has(x))adj.set(x,new Set());adj.get(x).add(y)}return {...l,key,al:old.get(key)??0,col:new T.Color(l.color),seed:hash(key)}});
 links.geo.instanceCount=links.list.length;
 const G=links.geo.attributes;links.list.forEach((l,i)=>{G.iCol.setXYZ(i,l.col.r,l.col.g,l.col.b)});G.iCol.needsUpdate=true;if(lens==='time'&&stage==='full'&&!sel)frame()}

/* ---------- 카메라 ---------- */
const now={th:.6,ph:1.12,r:150,x:0,y:0,z:0,ox:0,oy:0},want={th:.6,ph:1.12,r:60,x:0,y:0,z:0};
let ins={l:0,t:0,r:0,b:0},W=1,H=1,lastTouch=-99,userZoom=1,fast=2.2;
const VIEW={seed:{sx:10.5,sy:9.5,ph:1.2,y:-.6},all:{sx:54,sy:41,ph:.98,y:-3},me:{sx:19.5,sy:23.5,ph:1.36,y:1},today:{sx:22,sy:16.5,ph:1.05,y:-1.5},time:{sx:28,sy:24,ph:1.1,y:-17}};
const fitR=(sx,sy)=>{const fw=Math.max(120,W-ins.l-ins.r),fh=Math.max(120,H-ins.t-ins.b);return Math.max(sx*H/fw,sy*H/fh)/Math.tan(22.5*Math.PI/180)};
const turn=a=>{while(a-want.th>Math.PI)a-=TAU;while(a-want.th<-Math.PI)a+=TAU;want.th=a};
function frame(){const v=VIEW[stage==='seed'?'seed':lens]||VIEW.all,n=sel&&nodes.get(sel);
 if(n&&stage==='full'){want.x=n.d.home[0];want.y=n.d.home[1];want.z=n.d.home[2];const per=n.d.kind==='person',s=per?Math.hypot(want.x,want.z)*.5+9:15;want.r=fitR(s,s*.85);
  if(per){want.x*=.55;want.z*=.55}
  want.ph=per?.85:n.d.home[1]<-8?1.25:1.1;
  if(n.d.face){const h=n.d.home[0];want.x=h*Math.cos(want.th);want.z=-h*Math.sin(want.th)}
  else if(!n.d.core&&!per){turn(Math.atan2(n.d.home[0],n.d.home[2])+.35)}}
 else{want.x=0;want.z=0;want.y=v.y;want.ph=v.ph;const tall=(W-ins.l-ins.r)/(H-ins.t-ins.b)<1.25;if(tall&&lens==='all'&&stage==='full'){want.ph=.6;want.r=fitR(47,44)}else want.r=fitR(v.sx,v.sy);
  if(lens==='today'&&stage==='full')turn(0);
  // 흐름에서는 고른 해가 앞으로 오게 돈다
  const yr=lens==='time'&&stage==='full'&&nodes.get('year');if(yr){const h=yr.d.home;turn(Math.atan2(h[0],h[2])+.25);want.y=lerp(v.y,h[1]*.6,.6)}}
 want.r*=userZoom}
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;gl.setPixelRatio(dpr);gl.setSize(W,H,false);U.res.value.set(W*dpr,H*dpr);cam.aspect=W/H;composer?.setPixelRatio(dpr);composer?.setSize(W,H);frame()}
let dpr=Math.min(devicePixelRatio||1,LOW?1.5:2),composer=null;
if(innerWidth>820&&!calm&&!LOW)Promise.all(['EffectComposer','RenderPass','UnrealBloomPass'].map(n=>import('three/addons/postprocessing/'+n+'.js'))).then(([a,b,c])=>{
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});const k=new a.EffectComposer(gl,rt);k.addPass(new b.RenderPass(scene,cam));k.addPass(new c.UnrealBloomPass(new T.Vector2(256,256),.26,.6,.72));composer=k;resize()}).catch(()=>{});

/* ---------- 조작 ---------- */
const ptr=new Map();let moved=0,pinch=0;const tmp=V(0,0,0);
function pick(x,y,pad){let best=null,bd=1e9;for(const n of nodes.values()){if(n.show<.5||n.a<.3)continue;const d=Math.hypot(n.sx-x,n.sy-y),R=n.sr+pad;if(d<R&&d/R<bd){bd=d/R;best=n}}return best}
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.offsetX,e.offsetY]);moved=0;lastTouch=clock;
 if(ptr.size===1&&stage==='full'){const n=pick(e.offsetX,e.offsetY,e.pointerType==='touch'?14:5);if(n)drag={n,active:false}}else{drag=null;const [a,b]=[...ptr.values()];pinch=b?Math.hypot(a[0]-b[0],a[1]-b[1]):0}});
canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);
 if(!p){if(e.pointerType!=='touch'&&stage==='full'){const n=pick(e.offsetX,e.offsetY,4);if((n?.id||null)!==hover){hover=n?.id||null;canvas.style.cursor=hover?'pointer':'grab'}}return}
 const dx=e.offsetX-p[0],dy=e.offsetY-p[1];moved+=Math.abs(dx)+Math.abs(dy);p[0]=e.offsetX;p[1]=e.offsetY;lastTouch=clock;
 if(ptr.size===2){const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
 if(drag&&moved>6)drag.active=true;
 if(drag?.active){const n=drag.n;tmp.copy(n.pos).project(cam);tmp.x+=dx/W*2;tmp.y-=dy/H*2;tmp.unproject(cam);n.pos.copy(tmp);n.vel.set(0,0,0);return}
 if(!drag){want.th-=dx*.006;want.ph=clamp(want.ph-dy*.005,.08,2.6);now.th=lerp(now.th,want.th,.5);now.ph=lerp(now.ph,want.ph,.5)}});
const up=e=>{if(!ptr.delete(e.pointerId))return;if(moved<=8&&e.type==='pointerup'&&stage==='full')cb.pick(drag?drag.n.id:null);if(!ptr.size)drag=null;pinch=0};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>{hover=null});
const zoom=k=>{userZoom=clamp(userZoom*k,.35,2.2);want.r=clamp(want.r*k,14,420);lastTouch=clock};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0018))},{passive:false});

/* ---------- 매 프레임 ---------- */
let last=performance.now(),tick=0,slow=.016,running=true,loop=0;
const settled=()=>Math.abs(now.r-want.r)<want.r*.01&&Math.abs(now.th-want.th)<.06&&Math.abs(now.ph-want.ph)<.01&&Math.abs(now.x-want.x)+Math.abs(now.y-want.y)+Math.abs(now.z-want.z)<.3;
function step(t){
 if(!running)return;loop=requestAnimationFrame(step);
 const rest=!ptr.size&&!drag&&clock-lastTouch>1.5&&U.warp.value===0&&settled();
 if(LOW&&rest&&t-last<30)return;
 const raw=(t-last)/1000;last=t;const dt=Math.min(raw,.05);clock+=dt;U.time.value=calm?8:clock;tick++;
 if(raw<.25&&clock>1.5&&!(LOW&&rest)&&!frozen){slow=lerp(slow,raw,.05);if(slow>.024&&tick%40===0){if(composer){composer=null;slow=.016}else if(dpr>.8){dpr=Math.max(.8,dpr*.82);slow=.016;resize()}}}
 const on=stage==='full',idle=on&&!sel&&clock-lastTouch>5&&!calm&&lens!=='time'&&lens!=='today';if(idle||stage==='seed'&&!calm)want.th+=dt*(on?.035:.16);
 const f=calm?1:1-Math.exp(-dt*fast);for(const k of ['th','ph','r','x','y','z'])now[k]=lerp(now[k],want[k],f);
 now.ox=lerp(now.ox,(ins.r-ins.l)/2,f);now.oy=lerp(now.oy,(ins.b-ins.t)/2,f);
 U.zone.value=lerp(U.zone.value,on&&lens==='all'?.7:0,.05);U.disc.value=lerp(U.disc.value,on&&lens!=='all'?.3:1,.05);
 cam.position.set(now.x+now.r*Math.sin(now.ph)*Math.sin(now.th),now.y+now.r*Math.cos(now.ph),now.z+now.r*Math.sin(now.ph)*Math.cos(now.th));cam.lookAt(now.x,now.y,now.z);
 cam.setViewOffset(W,H,now.ox,now.oy,W,H);cam.updateMatrixWorld();
 asterism.rotation.y=U.time.value*.006;
 const act=hover||sel,near=act?adj.get(act):null;
 for(const n of nodes.values()){
  const d=n.d,born=clock>=n.born;n.show=born&&(on?d.lens.includes(lens)||n.id===sel:d.seed)?1:0;
  if(born&&d.face)n.goal.set(d.home[0]*Math.cos(now.th),d.home[1],-d.home[0]*Math.sin(now.th));else n.goal.copy(born||stage==='seed'?n.home:n.far);
  if(drag?.active&&n!==drag.n&&adj.get(drag.n.id)?.has(n.id)&&!d.core)n.goal.addScaledVector(tmp.copy(drag.n.pos).sub(drag.n.home),.22);
  if(!calm&&!d.core)n.goal.y+=Math.sin(clock*.7+n.seed)*.22;
  if(calm)n.pos.copy(drag?.n===n&&drag.active?n.pos:n.goal);
  else if(!(drag?.active&&drag.n===n)&&dt>0){n.vel.addScaledVector(tmp.copy(n.goal).sub(n.pos),dt*(born?16:2)).multiplyScalar(Math.exp(-dt*5.2));n.pos.addScaledVector(n.vel,dt*2.1)}
  n.m.position.copy(n.pos);
  const lit=!act||n.id===act||near?.has(n.id)||n.id===sel,ta=n.show*(lit?1:.2);n.a=lerp(n.a,ta,calm?1:.09);n.u.alpha.value=n.a;n.m.visible=n.a>.01;
  const pop=(n.id===act?1.14:1)*(W<600&&on&&lens==='all'?d.kind==='person'?1.45:1.15:1)*(d.core&&on&&lens==='all'?1.25:1);n.k=lerp(n.k,pop*(n.show?1:.4),calm?1:.12);n.u.size.value=d.size*n.k*(d.core&&!calm?1+Math.sin(clock*1.6)*.018:1);
  n.u.glow.value=lerp(n.u.glow.value,(d.glow??.4)+(n.id===act?.7:0),.1);n.u.ring.value=lerp(n.u.ring.value,n.id===sel?.9:d.ring||0,.15);
  tmp.copy(n.pos).project(cam);n.sx=(tmp.x+1)/2*W;n.sy=(1-tmp.y)/2*H;n.dep=n.pos.distanceTo(cam.position);n.sr=n.u.size.value*H/2/Math.tan(22.5*Math.PI/180)/n.dep;n.lr=n.sr*(d.ring||n.id===sel?1.32:1);n.back=tmp.z>1;n.m.renderOrder=1000-n.dep}
 const G=links.geo.attributes,mid=V(0,0,0);
 links.list.forEach((l,i)=>{const a=nodes.get(l.a),b=nodes.get(l.b),hot=act&&(l.a===act||l.b===act);
  const t=(a.show&&b.show?1:0)*(act?(hot?Math.max(.9,l.al0??l.o):l.o*.12):l.o)*Math.min(a.a/.9,b.a/.9,1)**(hot?1:.5);l.al=lerp(l.al,t,calm?1:.09);
  mid.copy(a.pos).add(b.pos).multiplyScalar(.5);const len=a.pos.distanceTo(b.pos);mid.y+=len*(l.bend??.12);
  G.iA.setXYZ(i,a.pos.x,a.pos.y,a.pos.z);G.iB.setXYZ(i,b.pos.x,b.pos.y,b.pos.z);G.iC.setXYZ(i,mid.x,mid.y,mid.z);
  G.iP.setXYZW(i,(l.w||.8)*dpr*(hot?1.5:1),l.al,l.kind==='good'?1:l.kind==='bad'?2:l.kind==='chain'?1:0,l.seed)});
 for(const k of ['iA','iB','iC','iP']){const g=G[k];g.clearUpdateRanges();g.addUpdateRange(0,links.list.length*g.itemSize);g.needsUpdate=links.list.length>0}
 if(tick%5===0)placeLabels(act,near);for(const n of nodes.values())if(n.on&&(Math.abs(n.sx-n.lx)>.3||Math.abs(n.sy+n.lr-n.ly)>.3||n.lx===undefined)){n.lx=n.sx;n.ly=n.sy+n.lr;n.el.style.transform=`translate3d(${n.sx.toFixed(1)}px,${(n.ly+5).toFixed(1)}px,0) translate(-50%,0)`}
 for(const r of ringEls){const s=on&&lens==='all'&&(!sel||nodes.get(sel)?.d.kind==='person')&&U.reveal.value>.98;r.el.classList.toggle('on',s);if(s){if(tick%20===0||r.off===undefined){const gap=o=>{tmp.set(Math.sin(now.th+o)*r.r,0,Math.cos(now.th+o)*r.r).project(cam);const x=(tmp.x+1)/2*W,y=(1-tmp.y)/2*H;if(x<44||x>W-44)return -99;let g=20;for(const n of nodes.values())if(n.show&&n.d.kind==='person')g=Math.min(g,Math.max(Math.abs(n.sx-x)-n.lr-36,n.sy-n.lr-12-y,y-n.sy-n.lr-32));return g};let bg=-1e3,bo=0;for(const o of [r.to??0,0,.25,-.25,.5,-.5,.75,-.75,1,-1,1.3,-1.3]){const g=gap(o);if(g>bg+.5){bg=g;bo=o}if(g>=4)break}r.to=bo}r.off=lerp(r.off??r.to,r.to,.12);const a=now.th+r.off;tmp.set(Math.sin(a)*r.r,0,Math.cos(a)*r.r).project(cam);r.x=(tmp.x+1)/2*W;r.y=(1-tmp.y)/2*H;r.el.style.transform=`translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px) translate(-50%,-50%)`}r.on=s}
 composer?composer.render(dt):gl.render(scene,cam)}
function placeLabels(act,near){const boxes=[],L=[...nodes.values()];
 for(const n of L)n.p=(n.id===act?1e4:0)+(n.id===sel?9e3:0)+(near?.has(n.id)?2e3:0)+n.d.pr*10-n.dep*.02;
 L.sort((a,b)=>b.p-a.p);
 for(const r of ringEls)if(r.on)boxes.push({x0:r.x-40,x1:r.x+40,y0:r.y-13,y1:r.y+13,id:''});
 for(const n of L)if(n.show&&n.a>.3&&n.sr>6)boxes.push({x0:n.sx-n.sr*.8,x1:n.sx+n.sr*.8,y0:n.sy-n.sr*.8,y1:n.sy+n.sr*.8,id:n.id});
 for(const n of L){let ok=!(n.d.kind==='luck'&&n.id!==act)&&n.show>.5&&n.a>.45&&!n.back&&!(act&&n.id!==act&&n.id!==sel&&!near?.has(n.id));
  if(ok){if(!n.w){n.w=n.el.offsetWidth;n.hh=n.el.offsetHeight}const b={x0:n.sx-n.w/2-2,x1:n.sx+n.w/2+2,y0:n.sy+n.lr+4,y1:n.sy+n.lr+4+n.hh};
   if(b.x1<ins.l||b.x0>W-ins.r||b.y0>H-ins.b||b.y1<ins.t)ok=false;
   else if(n.id!==act&&boxes.some(q=>q.id!==n.id&&q.x0<b.x1&&q.x1>b.x0&&q.y0<b.y1&&q.y1>b.y0))ok=false;else boxes.push({...b,id:n.id+'L'})}
  if(ok!==n.on){n.on=ok;n.el.classList.toggle('on',ok)}}}
const ringEls=[['가까이',21.5,'near'],['편하게',32.6,'mid'],['거리 두기',43,'far']].map(([t,r,c])=>{const el=document.createElement('div');el.className='rg '+c;el.textContent=t;labelBox.append(el);return {el,r:r+.01}});
let frozen=false;labelBox.dataset.lens='all';new ResizeObserver(resize).observe(canvas);resize();loop=requestAnimationFrame(step);
const wait=s=>new Promise(r=>setTimeout(r,s*1000));let skip=false;
const tween=(s,fn)=>new Promise(done=>{const t0=performance.now();(function go(){const k=skip||calm?1:Math.min(1,(performance.now()-t0)/s/1000);fn(k);k<1?requestAnimationFrame(go):done()})()});
return {
 setGraph,RING,glyphReset(){texes.forEach(t=>t.dispose());texes.clear();for(const n of nodes.values())n.u.tex.value=glyph(n.d.word,n.d.serif);for(const n of nodes.values())n.w=0},
 insets(i){ins={...ins,...i};frame()},
 lens(l){lens=l;labelBox.dataset.lens=l;sel=null;hover=null;userZoom=1;fast=2.6;frame();lastTouch=clock},
 focus(id){sel=id&&nodes.has(id)?id:null;hover=null;if(sel)userZoom=1;frame();lastTouch=clock},
 zoom,has:id=>nodes.has(id),
 // 다른 창이 지도를 덮는 동안은 그리지 않는다
 pause(p){if(p===!running)return;running=!p;cancelAnimationFrame(loop);if(running){last=performance.now();loop=requestAnimationFrame(step)}},
 skip(){skip=true;for(const n of nodes.values())n.born=Math.min(n.born,clock)},
 seed(){stage='seed';lens='all';sel=null;U.reveal.value=0;userZoom=1;for(const n of nodes.values())n.born=clock;frame()},
 // 별이 소용돌이치고 → 판이 펼쳐지고 → 노드들이 제자리로 날아온다
 async reveal(){skip=false;stage='full';lens='all';sel=null;const g=[...nodes.values()].filter(n=>!n.d.seed);g.forEach(n=>{n.born=1e9;n.pos.copy(n.far)});
  fast=1.1;want.r=fitR(9,9);want.ph=1.35;want.th+=1.4;
  await tween(1.7,k=>{U.warp.value=k*k});const t0=clock,ORD={day:.2,buddy:.4,el:.2,star:.5,luck:.8,year:1,person:1.1};
  g.forEach(n=>n.born=calm||skip?clock:t0+(ORD[n.d.kind]??1)+hash(n.id)*.7);userZoom=1;frame();want.th+=1.1;
  await Promise.all([tween(2,k=>{U.warp.value=(1-k)**2}),tween(2.6,k=>{U.reveal.value=1-(1-k)**3})]);if(!skip&&!calm)await wait(.7);lastTouch=clock},
 instant(){stage='full';U.reveal.value=1;for(const n of nodes.values())n.born=clock;frame()},
 bench(n,d){frozen=true;if(d){dpr=d;resize()}const c=gl.getContext(),b=new Uint8Array(4);let t=performance.now();for(let i=0;i<=n;i++){if(i===1)t=performance.now();clock+=.016;U.time.value=clock;gl.render(scene,cam);c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,b)}frozen=false;return {ms:(performance.now()-t)/n,dpr}},
 debug:()=>({dpr,nodes:[...nodes.values()].map(n=>({id:n.id,x:n.sx,y:n.sy,r:n.sr,a:n.a,on:n.on})),slow,bloom:!!composer,links:links.list.length})
};
};
