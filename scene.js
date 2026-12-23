/* three.js 장면. window.createScene(canvas, labels, callbacks, tints)
   가운데에 내 별과 가는 고리 둘, 둘레에 사람들이 떠 있는 물, 배경에 실제 밤하늘이 있다.
   같은 장면을 두 가지로 칠한다: 밤 = 달빛 밤물결, 낮 = 윤슬 낮물결. 셰이더마다 day(0 밤, 1 낮)로 나눈다. */
window.createScene=async function(canvas,labelBox,cb,TINT){
const T=await import('three');
T.ColorManagement.enabled=false;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2,RAD=Math.PI/180;
// 휴대폰·태블릿은 LOW: 해상도 상한과 별 가루 수, 행성 표면의 크기를 줄이고 쉬는 동안 30fps로 그린다
const LOW=matchMedia('(pointer:coarse)').matches||innerWidth<700;
const gl=new T.WebGLRenderer({canvas,antialias:!LOW,powerPreference:'high-performance'});
gl.outputColorSpace=T.LinearSRGBColorSpace;gl.setClearColor(0x0d1a20,1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.5,900);
const V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=k=>k<.5?4*k*k*k:1-(-2*k+2)**3/2;
const hash=str=>{let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296)(20240617);
const rgb=h=>new T.Color(h),KINDS=['ink','near','far','deco'];
const U={time:{value:0},res:{value:new T.Vector2()},day:{value:0},plate:{value:0},draw:{value:0},arm:{value:1},sky:{value:new T.Matrix3()},
 cA:{value:KINDS.map(k=>rgb(TINT[k][0]))},cB:{value:KINDS.map(k=>rgb(TINT[k][1]))}};
const BLEND={transparent:true,depthWrite:false,depthTest:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
const mat=(o)=>new T.ShaderMaterial({uniforms:U,...BLEND,...o});
const add=(geo,m,order)=>{const o=new T.Mesh(geo,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);return o};
// 진주 빛: 보는 각도에 따라 분홍, 옥색, 하늘색으로 옮겨 간다
const NACRE='vec3 nacre(float t){return vec3(.84,.89,.87)+vec3(.15,.09,.12)*cos(6.2832*(t+vec3(.0,.42,.60)));}';

/* ---------- 바탕 ---------- */
// 화면 전체를 덮는 바탕이라 색은 꼭짓점에서 구하고, 점마다는 띠가 지지 않게 흩뜨리기만 한다
add(new T.PlaneGeometry(2,2,14,14),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,vertexShader:`varying vec3 c;uniform float day;void main(){float d=length(position.xy-vec2(-.25,.45))*.62;
  c=mix(mix(vec3(.070,.128,.152),vec3(.028,.056,.072),smoothstep(0.,1.,d)),mix(vec3(.968,.962,.938),vec3(.850,.898,.894),smoothstep(0.,1.05,d)),day);gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.,1.);}`}),-20);

/* ---------- 실제 밤하늘: 별, 은하수, 옛 별자리 ---------- */
const dirOf=(ra,de)=>[Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de)];
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new DataView(u.buffer)};
{const D=bytes(window.Sky.stars),n=D.byteLength/6,dust=LOW?2200:8000,p=new Float32Array((n+dust)*3),c=new Float32Array((n+dust)*3),q=new Float32Array((n+dust)*3);
 for(let i=0;i<n;i++){p.set(dirOf(D.getUint16(i*6,true)/65535*TAU,(D.getUint16(i*6+2,true)/65535*180-90)*RAD),i*3);
  const m=D.getUint8(i*6+4)/30-1.5,b=D.getUint8(i*6+5)/100-.4,t=clamp((b+.2)/1.7,0,1);c.set([lerp(.76,1,Math.min(1,t*1.7)),lerp(.86,.80,t),lerp(1,.62,t)],i*3);q.set([1.45+Math.pow(Math.max(0,5.6-m)/5,1.6)*4.2,clamp(1.15-m*.13,.42,1),rnd()*TAU],i*3)}
 // 은하수는 은하면을 따라 뿌린 가루다. 은하 좌표를 적도 좌표로 돌린다
 const G=[[-.0548756,.4941094,-.8676661],[-.8734371,-.4448296,-.1980764],[-.4838350,.7469822,.4559838]];
 for(let i=n;i<n+dust;i++){const l=(rnd()<.45?(rnd()+rnd()+rnd()-1.5)*1.5:rnd()*TAU),w=.07+.09*Math.exp(-l*l*.6),b=(rnd()+rnd()+rnd()-1.5)*w*1.7,x=dirOf(l,b);
  p.set([0,1,2].map(k=>G[0][k]*x[0]+G[1][k]*x[1]+G[2][k]*x[2]),i*3);const h=rnd();c.set([.8+.2*Math.cos(TAU*h),.86+.1*Math.cos(TAU*(h+.36)),.88+.12*Math.cos(TAU*(h+.62))],i*3);q.set([.9+rnd()*.8,.16+Math.pow(rnd(),3)*.5,rnd()*TAU],i*3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('q',new T.BufferAttribute(q,3));
 const pts=new T.Points(g,mat({vertexColors:true,defines:{TW:calm?0:1},
  vertexShader:`attribute vec3 q;varying vec4 vC;varying float vR;uniform float time,day;uniform vec2 res;uniform mat3 sky;
  void main(){vec4 v=vec4(mat3(viewMatrix)*(sky*position)*300.*vec3(.6,.6,1.),1.);gl_Position=projectionMatrix*v;float s=q.x*(res.y/1000.*.55+.62)*mix(1.,.92,day);vR=max(s,1.5);gl_PointSize=vR+1.5;
   float a=q.y*min(1.,s*s/2.25+.25);if(TW==1)a*=1.-.22*(1.-day)*(.5+.5*sin(time*1.3+q.z*7.));vC=vec4(mix(color,vec3(.20,.38,.44),day),a*mix(1.,.62,day));}`,
  fragmentShader:`varying vec4 vC;varying float vR;void main(){float d=length(gl_PointCoord-.5)*(vR+1.5);float k=1.-smoothstep(vR*.5-.75,vR*.5+.5,d);gl_FragColor=vec4(vC.rgb,1.)*vC.a*k;}`}));
 pts.frustumCulled=false;pts.renderOrder=-15;scene.add(pts)}

/* ---------- 화면에서 굵기가 일정한 선 ---------- */
// 선 하나 = [ax,ay,az, bx,by,bz, 굵기, 진하기 a, 진하기 b, 색 번호(KINDS), 그려지는 차례 0~1]
function lines(max,order,o={}){const g=new T.InstancedBufferGeometry();g.setAttribute('c',new T.Float32BufferAttribute([0,-1,0,1,1,-1,1,1],2));g.setIndex([0,1,2,1,3,2]);
 const S=[['iA',3],['iB',3],['iP',4],['iQ',1]].map(([n,k])=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a});g.instanceCount=0;
 const u={...U,mul:{value:1}};
 add(g,mat({uniforms:u,side:T.DoubleSide,defines:o.sky?{SKY:1}:{},vertexShader:`attribute vec2 c;attribute vec3 iA,iB;attribute vec4 iP;attribute float iQ;uniform vec2 res;uniform mat3 sky;uniform float draw,mul,day;uniform vec3 cA[4],cB[4];varying vec4 vC;varying float vS,vW;
  void main(){
  #ifdef SKY
   vec4 a=projectionMatrix*vec4(mat3(viewMatrix)*(sky*iA)*300.*vec3(.6,.6,1.),1.),b=projectionMatrix*vec4(mat3(viewMatrix)*(sky*iB)*300.*vec3(.6,.6,1.),1.);
  #else
   vec4 a=projectionMatrix*viewMatrix*vec4(iA,1.),b=projectionMatrix*viewMatrix*vec4(iB,1.);
  #endif
   int k=int(iP.w+.5);float w=iP.x*mix(1.,1.08,day);vW=w;vS=c.y*(w*.5+1.);vec4 p=mix(a,b,c.x);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*res+1e-5);p.xy+=vec2(-d.y,d.x)*vS*2./res*p.w;gl_Position=p;
   float al=mix(iP.y,iP.z,c.x)*mul*smoothstep(iQ,iQ+.12,draw*1.12);vC=vec4(mix(cA[k],cB[k],day),al);if(a.w<.6||b.w<.6||al<.003)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec4 vC;varying float vS,vW;void main(){float k=(1.-smoothstep(vW*.5-.5,vW*.5+.5,abs(vS)))*min(1.,vW);gl_FragColor=vec4(vC.rgb,1.)*vC.a*k;}`}),order);
 return {u,set(L){const n=Math.min(L.length,max);for(let i=0;i<n;i++){const l=L[i];S[0].setXYZ(i,l[0],l[1],l[2]);S[1].setXYZ(i,l[3],l[4],l[5]);S[2].setXYZW(i,l[6]*dpr,l[7],l[8],l[9]);S[3].setX(i,l[10]||0)}g.instanceCount=n;for(const a of S){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=n>0}}}}
const DPR=Math.min(devicePixelRatio||1,LOW?1.5:2);let dpr=Math.min(DPR,Math.max(.8,(cb.dpr||DPR)*1.12));
const skyLines=(()=>{const D=bytes(window.Sky.lines),n=D.byteLength/8,at=o=>dirOf(D.getUint16(o,true)/65535*TAU,(D.getUint16(o+2,true)/65535*180-90)*RAD),L=[];for(let i=0;i<n;i++)L.push([...at(i*8),...at(i*8+4),.8,.12,.12,3,-1]);return {l:lines(n,-16,{sky:1}),L}})();
// 태어난 순간 머리 위에 있던 하늘이 판 너머로 보이게 돌린다. turn 은 되감는 각도
const skyAt={lst:4.2,lat:37.5*RAD,turn:0};
function aim(){const a=skyAt.lst+skyAt.turn,f=skyAt.lat,z=dirOf(a,f),n=dirOf(a+Math.PI,Math.PI/2-f),e=[n[1]*z[2]-n[2]*z[1],n[2]*z[0]-n[0]*z[2],n[0]*z[1]-n[1]*z[0]];
 // 하늘의 (동, 북, 위) → 장면의 (-x, -z, -y)
 U.sky.value.set(-e[0],-e[1],-e[2],-z[0],-z[1],-z[2],-n[0],-n[1],-n[2])}
aim();

/* ---------- 물: 가까이 · 편하게 · 거리 두기 ---------- */
// 달빛 아래 물에 물결이 번진다. 가까이의 끝(27.5)은 따뜻한 물결, 편하게의 끝(37.8)은 서늘한 물결이다.
// 눈금이나 칸을 새기지 않는다. 멀리(보는 쪽의 반대편) 있는 물결일수록 빛을 받는다
const RING=[15.5,27.5,37.8,48];
add(new T.PlaneGeometry(108,108).rotateX(-Math.PI/2),mat({side:T.DoubleSide,
 vertexShader:'varying vec2 vP;varying vec2 vE;void main(){vP=position.xz;vE=normalize(cameraPosition.xz+1e-4);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vP,vE;uniform float draw,plate,day;uniform vec3 cA[4],cB[4];
 void main(){float r=length(vP);if(r>53.||plate<.004)discard;float a=atan(vP.y,vP.x);vec4 c=vec4(0.);
  #define OV(col,k) {float q=clamp(k,0.,1.);c=c*(1.-q)+vec4(col,1.)*q;}
  vec3 nr=mix(cA[1],cB[1],day),fr=mix(cA[2],cB[2],day);
  // 물결은 반듯한 원이 아니라 조금씩 일렁인다
  float w=r+.55*sin(a*3.+1.)+.35*sin(a*5.-r*.12),fade=1.-smoothstep(35.,50.,r);
  vec2 e=vec2(vE.x*.94+vE.y*.34,vE.y*.94-vE.x*.34);float lit=.5-.5*dot(vP/max(r,.001),e),s=sin(w*1.28),id=floor(w*1.28/6.2831853+.25);
  // 마루의 빛은 고르지 않고 군데군데 끊긴다 (윤슬)
  float gl=.62+.38*sin(a*7.+id*2.4)*sin(a*11.-id*1.7+1.),h1=.5+.5*s,h2=1.-h1,up=h1*h1*h1*h1*h1*smoothstep(13.,20.,r),dn=h2*h2*h2*h2*h2,b1=(w-27.5)/.62,b2=(w-37.8)/.62;
  OV(mix(vec3(.10,.20,.235),vec3(.80,.885,.885),day),.60*fade)
  OV(mix(vec3(.62,.80,.82),vec3(1.),day),up*fade*gl*(.06+.30*lit)*mix(1.35,2.7,day))
  OV(mix(vec3(.03,.08,.10),vec3(.42,.60,.63),day),dn*fade*(.30-.18*lit)*mix(.7,1.05,day))
  OV(nr,(1.-smoothstep(15.,29.,r))*.13)
  OV(mix(vec3(1.,.90,.78),nr,day*.75),exp(-b1*b1)*(.24+.60*lit)*(.8+.2*gl))
  OV(mix(vec3(.80,.90,1.),fr,day*.7),exp(-b2*b2)*(.13+.42*lit)*(.8+.2*gl))
  // 처음에는 가운데에서 바깥으로 번져 나간다
  float f=draw*62.,on=1.-smoothstep(f-9.,f,r);if(draw<.999){float b3=(r-f+7.)/2.2;OV(mix(vec3(.80,.92,.94),vec3(1.),day),exp(-b3*b3)*.42)}
  gl_FragColor=c*on*plate;}`}),-6);

/* ---------- 고리: 내 별을 두르는 가는 고리 둘 ---------- */
// 굵기는 화면에서 늘 같다. 내 별 뒤쪽 절반을 먼저, 앞쪽 절반을 나중에 그려서 별을 정말로 감싸게 한다
const arms=[11.7,10.4].map(R=>{const n=LOW?96:180,P=[],I=[];for(let i=0;i<=n;i++){P.push(i/n*TAU,-1,R,i/n*TAU,1,R);if(i<n){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry(),grp=new T.Group();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);
 for(const half of [-1,1]){const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,hf:{value:half},px:{value:dpr}},...BLEND,side:T.DoubleSide,
  vertexShader:`uniform vec2 res;uniform float px;varying float vS,vD,vT,vW;void main(){vec4 m=modelViewMatrix*vec4(cos(position.x)*position.z,0.,sin(position.x)*position.z,1.),a=projectionMatrix*m,b=projectionMatrix*modelViewMatrix*vec4(cos(position.x+.02)*position.z,0.,sin(position.x+.02)*position.z,1.);
   vD=m.z-(viewMatrix*vec4(0.,0.,0.,1.)).z;vT=position.x;vW=1.25*px;vec2 d=normalize((b.xy/b.w-a.xy/a.w)*res+1e-5);vS=position.y*(vW*.5+1.);a.xy+=vec2(-d.y,d.x)*vS*2./res*a.w;gl_Position=a;}`,
  fragmentShader:`uniform float day,hf,arm;uniform vec3 cA[4],cB[4];varying float vS,vD,vT,vW;void main(){if(arm<.01||hf*vD<0.)discard;float g=pow(.5+.5*sin(vT*2.+.6),2.);
   gl_FragColor=vec4(mix(cA[3],cB[3],day),1.)*arm*mix(.40+.5*g,.38+.42*g,day)*(1.-smoothstep(vW*.5-.5,vW*.5+.5,abs(vS)));}`}));m.frustumCulled=false;m.userData.half=half;grp.add(m)}
 scene.add(grp);return grp});
const armSpin={v:1,a:0};let armK=1;
function turnArms(dt){armSpin.a+=dt*armSpin.v*.16;const a=armSpin.a;arms[0].rotation.set(.10,a*.4,0);arms[1].rotation.set(1.12,a*.5+.6,0,'YXZ')}

/* ---------- 행성 표면 굽기 ---------- */
// 기질(천간)마다 하나씩, 필요할 때 한 번만 GPU로 그려 정육면체 무늬로 둔다. 바위가 아니라 곱게 간 구슬이다
const LOOK=[ // gloss 반짝임, glow 스스로 내는 빛, air 가장자리 빛, ring 고리
 {gloss:.5,glow:0,air:'#bfe3cf'},{gloss:.4,glow:0,air:'#f3d9d6'},{gloss:.3,glow:1,air:'#ffc98a'},{gloss:.35,glow:1,air:'#ffab8c'},{gloss:.45,glow:0,air:'#f0dcc4'},
 {gloss:.4,glow:0,air:'#f2e2b8'},{gloss:.7,glow:0,air:'#dfe6ee'},{gloss:1,glow:0,air:'#e6dcf6'},{gloss:.8,glow:0,air:'#a9d2f0'},{gloss:.6,glow:0,air:'#d9edf5',ring:1}];
const NOISE=`uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
 vec3 h3(ivec3 p){return vec3(pcg(uvec3(p+4096)))/4294967295.;}
 float vn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  #define C(a,b,c) h3(i+ivec3(a,b,c)).x
  return mix(mix(mix(C(0,0,0),C(1,0,0),f.x),mix(C(0,1,0),C(1,1,0),f.x),f.y),mix(mix(C(0,0,1),C(1,0,1),f.x),mix(C(0,1,1),C(1,1,1),f.x),f.y),f.z);}
 float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
 float ridge(vec3 p){float s=0.,a=.5,w=1.;for(int i=0;i<6;i++){float n=1.-abs(vn(p)*2.-1.);n*=n*w;s+=a*n;w=clamp(n*1.6,0.,1.);p=p*2.1+3.3;a*=.5;}return s;}
 vec3 warp(vec3 p,float k){return p+k*(vec3(fbm(p+1.7),fbm(p+9.2),fbm(p+5.1))-.5);}
 // 가까운 점까지의 거리 둘과 칸 번호
 vec4 cell(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);float a=9.,b=9.;vec3 id=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ivec3 g=ivec3(x,y,z);vec3 h=h3(i+g);float d=length(vec3(g)+h-f);if(d<a){b=a;a=d;id=h;}else if(d<b)b=d;}return vec4(a,b,id.xy);}`;
const bakeMat=new T.ShaderMaterial({uniforms:{face:{value:0},kind:{value:0}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 p;uniform int face,kind;${NOISE}
 #define X(a,b,t) mix(vec3 a/255.,vec3 b/255.,clamp(t,0.,1.))
 // 대리석처럼 흐르는 결. s 휘는 정도, k 겹의 수
 float sf(vec3 p){return vn(p)*.62+vn(p*2.1+7.1)*.28+vn(p*4.3+3.3)*.10;}
 float mar(vec3 p,float s,float k){vec3 q=p+s*(vec3(sf(p+1.7),sf(p+9.2),sf(p+5.1))-.5);return .5+.5*sin(k*(q.x*.5+q.y+q.z*.3)+3.4*sf(q*1.1));}
 vec3 look(vec3 d){vec3 c;
  // 비취
  if(kind==0){c=X((70,148,121),(196,230,211),mar(d*1.2,1.8,4.6)*.9+.06);c=mix(c,vec3(.95,.99,.96),smoothstep(.60,.88,ridge(warp(d*1.1,.9)*1.3))*.6);}
  // 풀빛 위에 번진 꽃잎
  else if(kind==1){vec4 k=cell(warp(d*2.,.8)*1.15);c=X((152,190,132),(220,232,194),sf(d*2.6)*1.5-.25);c=mix(c,mix(vec3(.975,.745,.79),vec3(1.,.925,.92),k.z),smoothstep(.86,.20,k.x));}
  // 햇살
  else if(kind==2){c=X((241,150,78),(255,236,186),mar(d*1.4,2.2,5.));}
  // 불꽃
  else if(kind==3){c=X((228,112,98),(255,214,186),mar(vec3(d.x*1.4,d.y*.8,d.z*1.4),2.2,4.));}
  // 능선이 겹친 꿀빛
  else if(kind==4){c=X((200,150,120),(249,232,215),mar(d*1.1,1.5,5.)*.9+.08);c=mix(c,vec3(1.,.975,.945),smoothstep(.62,.9,ridge(warp(d*1.3,.7)*1.2+3.))*.55);}
  // 이삭 물결
  else if(kind==5){vec4 k=cell(warp(d*2.,.5)*1.1);float a=k.z*6.28;vec3 g=normalize(vec3(cos(a),sin(a)*.7,sin(a*1.7)));c=X((211,172,96),(250,239,206),.30+.36*k.w+.09*sin(dot(d,g)*24.)*smoothstep(0.,.25,k.y-k.x)+.35*fbm(d*3.)-.1);}
  // 달돌
  else if(kind==6){c=X((148,161,180),(246,248,251),mar(d*1.1,1.6,3.6)*.8+.18);for(int i=0;i<2;i++){float s=1.6+1.7*float(i);vec4 k=cell(d*s+float(i)*7.);float t=k.x/(.26+.2*k.z);if(k.w>.45)c*=1.-.13*smoothstep(1.05,.6,t);}}
  // 단백석
  else if(kind==7){vec4 k=cell(warp(d*2.1+5.,.7));vec3 q=k.z<.28?vec3(.80,.73,.93):k.z<.52?vec3(.97,.82,.88):k.z<.76?vec3(.76,.90,.89):vec3(.93,.88,.98);c=mix(vec3(.985,.97,.99),q,smoothstep(0.,.34,k.y-k.x)*.88+.08);}
  // 바다
  else if(kind==8){c=X((44,92,172),(150,206,236),mar(d*1.35,2.4,5.));c=mix(c,vec3(.95,.98,1.),smoothstep(.54,.76,fbm(warp(vec3(d.x,d.y*1.8,d.z)*1.8+3.,2.4)*1.5))*.8);}
  // 이슬비
  else {float n=fbm(vec3(d.x*1.2,d.y*3.,d.z*1.2)*1.6),y=d.y+(n-.5)*.22;c=X((146,194,216),(243,249,252),.5+.5*sin(y*11.+2.*sin(y*4.))*.9+(n-.5)*.5);c=mix(c,vec3(.985,.93,.935),smoothstep(.55,.95,.5+.5*sin(y*6.+1.))*.4);}
  return c;}
 void main(){vec3 d=face==0?vec3(1.,-p.y,-p.x):face==1?vec3(-1.,-p.y,p.x):face==2?vec3(p.x,1.,p.y):face==3?vec3(p.x,-1.,-p.y):face==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.);gl_FragColor=vec4(look(normalize(d)),1.);}`});
const flat=new T.OrthographicCamera(-1,1,1,-1,0,1),bakeScene=new T.Scene();{const m=new T.Mesh(new T.PlaneGeometry(2,2),bakeMat);m.frustumCulled=false;bakeScene.add(m)}
const skins=[],bakes=[];
const bakeFace=j=>{bakeMat.uniforms.kind.value=j.k;bakeMat.uniforms.face.value=j.f;const m=j.rt.texture;m.generateMipmaps=j.f===5;gl.setRenderTarget(j.rt,j.f);gl.render(bakeScene,flat);gl.setRenderTarget(null);if(++j.f>5){j.rt.done=true;bakes.splice(bakes.indexOf(j),1)}};
function skin(k,now){if(skins[k]){if(now&&!skins[k].done){const j=bakes.find(b=>b.k===k);while(!j.rt.done)bakeFace(j)}return skins[k].texture}const n=LOW?192:320,rt=new T.WebGLCubeRenderTarget(n,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:false});rt.texture.colorSpace=T.NoColorSpace;
 skins[k]=rt;bakes.push({k,rt,f:0});if(now)skin(k,true);return rt.texture}

/* ---------- 별: 행성과 글자패 ---------- */
const quad=new T.PlaneGeometry(2,2),nodes=new Map(),texes=new Map();
function glyph(word,serif){const key=(serif?'h':'k')+word;if(texes.has(key))return texes.get(key);
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
 const n=[...word].length,sz=serif?168:n===1?138:n===2?104:n===3?78:62;x.font=serif?`900 ${sz}px "Byeolsai Hanja","Noto Serif CJK KR",serif`:`700 ${sz}px "Byeolsai Serif","Byeolsai Sans",sans-serif`;
 const mt=x.measureText(word),dy=(mt.actualBoundingBoxAscent-mt.actualBoundingBoxDescent)/2;x.fillText(word,128,128+dy);
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;texes.set(key,t);return t}
const VS=`uniform float size,scale;varying vec2 p;void main(){p=position.xy*scale;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xyz+=vec3(position.xy*size*scale,0.);gl_Position=projectionMatrix*mv;}`;
// 사각형 위에서 공을 셈한다. 가장자리가 매끈하고, 멀리 있는 작은 별도 또렷하다
const PLANET=`varying vec2 p;uniform samplerCube map;uniform mat3 rot;uniform vec3 air;uniform float day,alpha,sel,gloss,glow;uniform vec3 mark;uniform vec2 vary;${NACRE}
 vec3 hue(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),o=cos(a);return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o);}
 void main(){float r=length(p),aa=fwidth(r),body=1.-smoothstep(1.-aa,1.,r);vec3 n=vec3(p,sqrt(max(0.,1.-r*r))),L=normalize(vec3(-.62,.60,.50)),H=normalize(L+vec3(0.,0.,1.));
  vec4 o=vec4(0.);
  if(r<1.02){vec3 a=max(hue(textureCube(map,rot*n).rgb,vary.x)*vary.y,0.);float nl=dot(n,L),li=smoothstep(-.55,.95,nl),fr=pow(1.-n.z,3.),h=max(dot(n,H),0.),s1=pow(h,90.)*gloss,s2=pow(h,12.);
   // 가장자리에 진주 같은 빛이 돈다. 그늘은 검게 죽지 않고 제 빛깔로 가라앉는다
   vec3 sh=nacre(n.z*.9+a.g*.35)*fr,nc=a*(.24+.90*li)+sh*.40*(.35+.65*li)+vec3(1.,.97,.93)*(s1*.60+s2*.09),dc=mix(a*vec3(.78,.77,.85),a*1.03+.05,li)+sh*.14+vec3(1.)*(s1*.65+s2*.10);
   vec3 c=mix(nc,dc,day);c=mix(c,a*(1.12-.28*fr)+.04,glow*.55);o=vec4(c,1.)*body;}
  // 밝은 쪽 가장자리의 얇은 대기
  float e=max(r-1.,0.),hz=exp(-e*(glow>.5?5.5:15.))*(1.-body)*step(r,1.7)*smoothstep(1.7,1.2,r)*(glow>.5?.36:.30*smoothstep(-.3,.8,dot(normalize(p+1e-4),L.xy)));o+=vec4(air,mix(0.,1.,day))*hz*mix(1.,.35,day)*(1.-o.a);
  #ifdef RINGED
  {vec3 q=normalize(vec3(.34,.90,.30));float z=-(q.x*p.x+q.y*p.y)/q.z,R=length(vec3(p,z));float w=fwidth(R);float k=smoothstep(1.32-w,1.32+w,R)*(1.-smoothstep(1.92-w,1.92+w,R));k*=.35+.65*smoothstep(.2,.8,.5+.5*sin(R*42.))*(1.-.75*smoothstep(.03,.0,abs(R-1.66)));
   float hid=step(z,0.)*body;vec3 P=vec3(p,z);float al=dot(P,L),sh=al<0.?smoothstep(.95,1.08,length(P-L*al)):1.;vec3 c=mix(vec3(.86,.92,.96),vec3(.50,.66,.74),day)*mix(.14+.86*sh,.70+.30*sh,day);k*=.8*(1.-hid);o=vec4(c,1.)*k+o*(1.-k);}
  #endif
  float rg=sel*(1.-smoothstep(.0,aa*1.6,abs(r-1.30)-aa*.4));o=o*(1.-rg)+vec4(mark,1.)*rg;gl_FragColor=o*alpha;}`;
// 글자패: 글자를 읽는 별(여덟 글자, 날짜, 나이)은 납작한 패로 그린다
const COIN=`varying vec2 p;uniform sampler2D tex;uniform vec3 colA,colB;uniform float fill,alpha,sel,day;uniform vec3 mark;
 void main(){float r=length(p),aa=fwidth(r),body=1.-smoothstep(1.-aa,1.,r);vec3 c=mix(colA,colB,day);float g=texture2D(tex,p*.5/.92+.5,-1.).a*step(r,1.);
  vec3 base=mix(vec3(.078,.137,.165)+(.03*(p.y+.3)),vec3(.992,.988,.973)-.03*max(0.,-p.y),day);float line=1.-smoothstep(aa*.8,aa*1.9,abs(r-1.+aa*1.6)),in2=1.-smoothstep(aa*.4,aa*1.4,abs(r-.86));
  vec3 q=mix(base,c,fill);q=mix(q,mix(c,base,fill),line*.9);q=mix(q,mix(c,base,fill),in2*.28);q=mix(q,mix(mix(mix(vec3(.95,.955,.945),c,.18),mix(c,vec3(.10,.22,.27),.35),day),mix(vec3(.05,.06,.07),vec3(1.),day),fill),g);
  float sh=day*exp(-max(length(p-vec2(.05,-.12))-1.,0.)*7.)*.20*(1.-body);vec4 o=vec4(q,1.)*body+vec4(vec3(.14,.28,.32)*sh,sh);
  float rg=sel*(1.-smoothstep(.0,aa*1.6,abs(r-1.24)-aa*.4));o=o*(1.-rg)+vec4(mark,1.)*rg;gl_FragColor=o*alpha;}`;
const ID=new T.Matrix4(),qA=new T.Quaternion(),qB=new T.Quaternion(),m4=new T.Matrix4(),m3=new T.Matrix3(),AX=V(.22,.97,.08).normalize();
function planetMat(look,id){const k=LOOK[look],h=hash(id+'v'),h2=hash(id+'w'),one=id==='me';return new T.ShaderMaterial({...BLEND,uniforms:{day:U.day,size:{value:1},scale:{value:k.ring?2.05:1.75},map:{value:skin(look)},rot:{value:new T.Matrix3()},air:{value:rgb(k.air)},mark:{value:new T.Color()},alpha:{value:0},sel:{value:0},gloss:{value:k.gloss},glow:{value:k.glow},vary:{value:new T.Vector2(one?0:(h-.5)*(look===2?.16:.34),one?1:.94+h2*.12)}},
 defines:k.ring?{RINGED:1}:{},vertexShader:VS,fragmentShader:PLANET})}
const coinMat=()=>new T.ShaderMaterial({...BLEND,uniforms:{day:U.day,size:{value:1},scale:{value:1.5},tex:{value:null},colA:{value:new T.Color()},colB:{value:new T.Color()},mark:{value:new T.Color()},fill:{value:0},alpha:{value:0},sel:{value:0}},vertexShader:VS,fragmentShader:COIN});
function makeNode(d){const m=new T.Mesh(quad,d.look!=null?planetMat(d.look,d.id.replace('bud-','')):coinMat());m.frustumCulled=false;scene.add(m);
 const el=document.createElement('div');el.className='lb k-'+d.kind;labelBox.append(el);
 const s=hash(d.id+'x')*TAU,s2=hash(d.id+'y')*2-1,far=V(Math.cos(s)*150,s2*90,Math.sin(s)*150);
 return {id:d.id,m,look:d.look,el,pos:d.core?V(0,0,0):far.clone(),vel:V(0,0,0),home:V(0,0,0),goal:V(0,0,0),born:0,far,a:0,seed:hash(d.id)*TAU,k:1,show:0,side:0}}
function dress(n,d){n.d=d;const u=n.m.material.uniforms;if(n.look!==d.look){n.m.material.dispose();n.m.material=planetMat(d.look,d.id);n.look=d.look;n.k=.8}
 if(d.look==null){u.colA.value.set(TINT[d.tint][0]);u.colB.value.set(TINT[d.tint][1]);u.fill.value=d.fill||0;u.tex.value=glyph(d.word,d.serif)}n.home.fromArray(d.home);
 const key=d.label+'|'+(d.sub||'');if(n.key!==key){n.key=key;n.el.replaceChildren(Object.assign(document.createElement('b'),{textContent:d.word===d.label&&d.look==null?'':d.label}));if(d.sub)n.el.append(Object.assign(document.createElement('span'),{textContent:d.sub}));n.w=0}
 n.el.dataset.z=d.zone||'';n.el.classList.toggle('big',!!d.big)}

/* ---------- 이어진 선 ---------- */
const MAXL=260,SEG=LOW?16:28,links={list:[],geo:new T.InstancedBufferGeometry()},mid=V(0,0,0);
{const t=[],s=[],ix=[];for(let i=0;i<=SEG;i++){t.push(i/SEG,i/SEG);s.push(-1,1);if(i<SEG){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=links.geo;g.setAttribute('t',new T.Float32BufferAttribute(t,1));g.setAttribute('side',new T.Float32BufferAttribute(s,1));g.setIndex(ix);
 for(const [n,k] of [['iA',3],['iB',3],['iC',3],['iCa',3],['iCb',3],['iP',4]]){const a=new T.InstancedBufferAttribute(new Float32Array(MAXL*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a)}g.instanceCount=0;
 add(g,mat({side:T.DoubleSide,defines:{PULSE:calm?'0.':'1.'},vertexShader:`attribute float t,side;attribute vec3 iA,iB,iC,iCa,iCb;attribute vec4 iP;uniform vec2 res;uniform float day;varying float vT,vS,vL;varying vec3 vC;varying vec4 vP;
 vec3 bz(float t){float u=1.-t;return u*u*iA+2.*u*t*iC+t*t*iB;}
 void main(){vec4 a=projectionMatrix*viewMatrix*vec4(bz(t),1.),b=projectionMatrix*viewMatrix*vec4(bz(t+.02),1.);
  vec2 d=normalize((b.xy/b.w-a.xy/a.w)*res+1e-5);vS=side*(iP.x*.5+(iP.z>3.5?iP.x*2.6:1.));a.xy+=vec2(-d.y,d.x)*vS*2./res*a.w;gl_Position=a;
  vT=t;vL=distance(iA,iB);vC=mix(iCa,iCb,day);vP=iP;if(a.w<1.||iP.y<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`uniform float time;varying float vT,vS,vL;varying vec3 vC;varying vec4 vP;
 uniform float day;
 // 선을 따라 가는 빛: 앞은 또렷하고 뒤로 옅어진다. x 는 머리에서 뒤로 잰 거리
 float comet(float x){return x<0.?exp(-x*x*1.6):exp(-x*.24);}
 void main(){float k=(1.-smoothstep(vP.x*.5-.5,vP.x*.5+.5,abs(vS)))*min(1.,vP.x),b=.8;
  if(vP.z>3.5){float z=vP.z-4.,s=vT*vL,far=step(1.5,z),go=(vL+16.)/8.5,c=fract(time/(go*2.)+vP.w)*2.,h=fract(c)*(vL+16.);
   // 갈 때는 나에게서 그 사람으로, 올 때는 거꾸로. 먼 사람과는 빛이 닿기 전에 사위어 든다
   float x=c<1.?s-(vL-h):h-s,p=comet(x)*PULSE*mix(1.,smoothstep(.72,.30,h/vL),far);
   if(far>.5)k*=.75*(1.-.5*vT);
   float w2=vP.x*vP.x,r2=vS*vS,g=(exp(-r2/(w2*.42))+exp(-r2/(w2*2.6))*mix(.42,.30,day))*p,a=min(1.,k*mix(.72,.80,day)+g);vec3 q=mix(vC,mix(vec3(1.),vC*.55,day),.60*clamp(p,0.,1.)*exp(-r2/w2));gl_FragColor=vec4(q,1.)*a*vP.y;return;}
  if(vP.z>1.5&&vP.z<2.5){float f=fract(vT*vL*.7-time*.12),w=fwidth(vT*vL*.7);b=smoothstep(.5-w,.5+w,f)*(1.-smoothstep(1.-w,1.,f));}
  else if(vP.z>.5){float f=fract(vT*max(1.,vL*.05)-time*.16+vP.w);b=.62+.7*pow(f,12.);}
  gl_FragColor=vec4(vC,1.)*k*min(1.,b)*vP.y;}`}),-2)}

/* ---------- 별 아래의 그림자와 잔물결 ---------- */
const shadeGeo=new T.InstancedBufferGeometry();
{shadeGeo.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,-1,0,1,1,0,1],3));shadeGeo.setIndex([0,2,1,1,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(66*4),4);a.setUsage(T.DynamicDrawUsage);shadeGeo.setAttribute('iS',a);shadeGeo.instanceCount=0;
 add(shadeGeo,mat({side:T.DoubleSide,vertexShader:`attribute vec4 iS;varying vec2 p;varying float vA,vR;void main(){p=position.xz*2.;vA=iS.w;vR=iS.z;gl_Position=projectionMatrix*viewMatrix*vec4(iS.x+p.x*iS.z,.02,iS.y+p.y*iS.z,1.);}`,
 fragmentShader:`varying vec2 p;varying float vA,vR;uniform float day,plate,time;void main(){float r=length(p);if(r>1.9)discard;float s=max(exp(-r*r*2.6)-.0013,0.)*mix(.55,.30,day),q=.5+.5*sin(r*vR*2.3-time*1.1);
  float k=exp(-r*1.25)*q*q*q*q*(1.-smoothstep(1.2,1.9,r))*smoothstep(.15,.5,r)*.8;
  vec4 o=vec4(mix(vec3(0.),vec3(.16,.32,.37),day)*s,s);o=o*(1.-k)+vec4(mix(vec3(.80,.92,.92),vec3(1.),day),1.)*k;gl_FragColor=o*vA*plate;}`}),-3.5)}

let clock=0,stage='seed',lens='all',sel=null,hover=null,drag=null,adj=new Map();
function setGraph(g){
 const seen=new Set();
 for(const d of g.nodes){let n=nodes.get(d.id);seen.add(d.id);if(!n){n=makeNode(d);nodes.set(d.id,n);n.born=clock+(stage==='full'?.1:0);if(stage==='full')n.pos.copy(V(...d.home).multiplyScalar(1.6))}
  else if(n.d.label!==d.label&&stage==='seed')n.k=.8;dress(n,d)}
 for(const [id,n] of nodes)if(!seen.has(id)){scene.remove(n.m);n.m.material.dispose();n.el.remove();nodes.delete(id);if(sel===id)sel=null;if(hover===id)hover=null}
 const old=new Map(links.list.map(l=>[l.key,l.al]));adj=new Map();
 links.list=g.links.filter(l=>nodes.has(l.a)&&nodes.has(l.b)).slice(0,MAXL).map(l=>{const key=l.a+'>'+l.b+l.kind;for(const [x,y] of [[l.a,l.b],[l.b,l.a]]){if(!adj.has(x))adj.set(x,new Set());adj.get(x).add(y)}return {...l,key,al:old.get(key)??0,seed:hash(key),rgb:TINT[l.tint].map(rgb)}});
 if(lens==='time'&&stage==='full'&&!sel)frame()}

/* ---------- 카메라 ---------- */
const now={th:.6,ph:1.12,r:90,x:0,y:0,z:0,ox:0,oy:0},want={th:.6,ph:1.12,r:60,x:0,y:0,z:0};
let ins={l:0,t:0,r:0,b:0},W=1,H=1,lastTouch=-99,userZoom=1,fast=2.2;
const VIEW={seed:{sx:14.4,sy:14.6,ph:1.22,y:-1.4},all:{sx:56,sy:41,ph:.98,y:-2},me:{sx:19.5,sy:23.5,ph:1.36,y:1},today:{sx:22,sy:16.5,ph:1.05,y:-1.5},time:{sx:28,sy:24,ph:1.1,y:-17}};
const fitR=(sx,sy)=>{const fw=Math.max(120,W-ins.l-ins.r),fh=Math.max(120,H-ins.t-ins.b);return Math.max(sx*H/fw,sy*H/fh)/Math.tan(22.5*RAD)};
const turn=a=>{while(a-want.th>Math.PI)a-=TAU;while(a-want.th<-Math.PI)a+=TAU;want.th=a};
function frame(){const v=VIEW[stage==='seed'?'seed':lens]||VIEW.all,n=sel&&nodes.get(sel);
 if(n&&stage==='full'){want.x=n.d.home[0];want.y=n.d.home[1];want.z=n.d.home[2];const per=n.d.kind==='person',s=per?Math.hypot(want.x,want.z)*.42+8.5:15;want.r=fitR(s,s*.85);
  if(per){want.x*=.66;want.z*=.66;turn(Math.atan2(n.d.home[0],n.d.home[2])+.5)}
  want.ph=per?1.02:n.d.home[1]<-8?1.25:1.1;
  if(n.d.face){const h=n.d.home[0];want.x=h*Math.cos(want.th);want.z=-h*Math.sin(want.th)}
  else if(!n.d.core&&!per){turn(Math.atan2(n.d.home[0],n.d.home[2])+.35)}}
 else{want.x=0;want.z=0;want.y=v.y;want.ph=v.ph;const tall=(W-ins.l-ins.r)/(H-ins.t-ins.b)<1.25;if(tall&&lens==='all'&&stage==='full'){want.ph=.72;want.r=fitR(46,44)}else want.r=fitR(v.sx,v.sy);
  if(lens==='today'&&stage==='full')turn(0);
  // 흐름에서는 고른 해가 앞으로 오게 돈다
  const yr=lens==='time'&&stage==='full'&&nodes.get('year');if(yr){const h=yr.d.home;turn(Math.atan2(h[0],h[2])+.25);want.y=lerp(v.y,h[1]*.6,.6)}}
 want.r*=userZoom}
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;gl.setPixelRatio(dpr);gl.setSize(W,H,false);U.res.value.set(W*dpr,H*dpr);cam.aspect=W/H;skyLines.l.set(skyLines.L);frame()}

/* ---------- 밤과 낮 ---------- */
// split 이 있으면 화면을 둘로 나누어 한쪽은 밤, 한쪽은 낮으로 두 번 그린다. at 은 밤이 차지하는 비율
// 카메라가 멈추면 하늘과 물(1번 층)은 한 장으로 찍어 두고, 움직이는 별과 선만 그 위에 그린다
let still=null,stillKey='',same=0;scene.traverse(o=>{if(o.renderOrder<=-4)o.layers.set(1)});cam.layers.enable(1);
const blit=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:null}},depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform sampler2D t;void main(){gl_FragColor=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb,1.);}'}));blit.frustumCulled=false;blit.renderOrder=-30;blit.visible=false;scene.add(blit);
const viewKey=()=>{const p=cam.position,k=v=>v.toFixed(3);return [k(p.x),k(p.y),k(p.z),k(now.ox),k(now.oy),W,H,dpr,day,k(U.plate.value),k(U.draw.value),skyAt.lst,skyAt.turn].join()};
let day=0,split=null;const paint=()=>{if(!split){U.day.value=day;gl.setScissorTest(false);
  if(LOW){const k=viewKey();same=k===stillKey?same+1:0;stillKey=k;
   if(same===3){const w=Math.floor(W*dpr),h=Math.floor(H*dpr);if(!still||still.width!==w||still.height!==h){still?.dispose();still=new T.WebGLRenderTarget(w,h,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false});still.texture.colorSpace=T.NoColorSpace}
    cam.layers.set(1);gl.setRenderTarget(still);gl.render(scene,cam);gl.setRenderTarget(null);cam.layers.enable(0);blit.material.uniforms.t.value=still.texture}
   if(same>=3){cam.layers.set(0);blit.visible=true;gl.render(scene,cam);blit.visible=false;cam.layers.enable(1);return}}
  gl.render(scene,cam);return}
 same=0;
 const w=W*split.at,h=H*split.at,tall=W<H;gl.setScissorTest(true);
 if(split.at>.001){tall?gl.setScissor(0,H-h,W,h):gl.setScissor(0,0,w,H);U.day.value=0;gl.render(scene,cam)}
 if(split.at<.999){tall?gl.setScissor(0,0,W,H-h):gl.setScissor(w,0,W-w,H);U.day.value=1;gl.render(scene,cam)}
 gl.setScissorTest(false);cb.split?.(split.at,tall)};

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
 if(drag?.active&&!drag.n.d.core){const n=drag.n;tmp.copy(n.pos).project(cam);tmp.x+=dx/W*2;tmp.y-=dy/H*2;tmp.unproject(cam);n.pos.copy(tmp);n.vel.set(0,0,0);return}
 want.th-=dx*.006;want.ph=clamp(want.ph-dy*.005,.08,2.6);now.th=lerp(now.th,want.th,.5);now.ph=lerp(now.ph,want.ph,.5)});
const up=e=>{if(!ptr.delete(e.pointerId))return;if(moved<=8&&e.type==='pointerup'&&stage==='full')cb.pick(drag?drag.n.id:null);if(!ptr.size)drag=null;pinch=0};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>{hover=null});
const zoom=k=>{userZoom=clamp(userZoom*k,.35,2.2);want.r=clamp(want.r*k,14,420);lastTouch=clock};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0018))},{passive:false});

/* ---------- 매 프레임 ---------- */
let last=performance.now(),tick=0,hold=0,slow=.016,running=true,loop=0;
const settled=()=>Math.abs(now.r-want.r)<want.r*.01&&Math.abs(now.th-want.th)<.06&&Math.abs(now.ph-want.ph)<.01&&Math.abs(now.x-want.x)+Math.abs(now.y-want.y)+Math.abs(now.z-want.z)<.3;
// 이름표를 놓는 자리: 아래, 오른쪽, 왼쪽, 위
const SPOT=[[0,1],[1,0],[-1,0],[0,-1]],box=(n,s)=>{const [x,y]=SPOT[s],cx=n.sx+x*(n.lr+7+n.w/2),cy=n.sy+y*(n.lr+4+n.hh/2);return {x0:cx-n.w/2,x1:cx+n.w/2,y0:cy-n.hh/2,y1:cy+n.hh/2}};
// 거의 다 왔으면 딱 붙인다. 눈에 안 보이는 움직임 때문에 온 화면을 다시 그리지 않게
const GAP={th:4e-4,ph:4e-4,r:.012,x:.006,y:.006,z:.006},near0=(a,b,t,e)=>Math.abs(b-a)<e?b:lerp(a,b,t);
function step(t){
 if(!running)return;loop=requestAnimationFrame(step);
 const rest=!ptr.size&&!drag&&!busy&&!bakes.length&&clock-lastTouch>1.5&&settled();
 // 쉬는 동안은 30장, 움직일 때도 화면이 120번 깜빡이는 기기에서는 60장이면 넉넉하다
 if(LOW&&t-last<(rest?30:10))return;
 const raw=(t-last)/1000;last=t;const dt=Math.min(raw,.05);clock+=dt;U.time.value=calm?8:clock;tick++;
 // 처음 한 번, 그림 짜는 법을 뒤에서 엮어 두고(화면이 멈추지 않게) 다 되면 그리기 시작한다
 if(!ready){if(!warming&&nodes.size){warming=true;gl.compileAsync(bakeScene,flat).then(()=>gl.compileAsync(scene,cam)).catch(()=>{}).then(()=>{ready=true;last=performance.now();hold=tick})}return}
 if(raw<.25&&clock>1.5&&!(LOW&&rest)&&!frozen){slow=lerp(slow,raw,.08);if(slow>.023&&tick-hold>24&&dpr>.8){dpr=Math.max(.8,dpr*.84);slow=.016;hold=tick;resize();cb.tuned?.(dpr)}}
 if(bakes.length)bakeFace(bakes[0]);
 const on=stage==='full',idle=on&&!sel&&!LOW&&clock-lastTouch>5&&!calm&&lens!=='time'&&lens!=='today';if(idle||stage==='seed'&&!calm)want.th+=dt*(on?.03:.10);
 const f=calm?1:1-Math.exp(-dt*fast);for(const k in GAP)now[k]=near0(now[k],want[k],f,GAP[k]);
 now.ox=near0(now.ox,(ins.r-ins.l)/2,f,.1);now.oy=near0(now.oy,(ins.b-ins.t)/2,f,.1);
 const all=lens==='all',per=sel&&nodes.get(sel)?.d.kind==='person';U.plate.value=near0(U.plate.value,on?all?1:.16:0,.06,.003);U.arm.value=near0(U.arm.value,all&&!(on&&sel&&!per)?1:0,.08,.003);
 armK=lerp(armK,W<600&&on&&all?1.16:1,.12);for(const g of arms){g.visible=U.arm.value>.01;g.scale.setScalar(armK);for(const m of g.children)m.material.uniforms.px.value=dpr}if(!calm)turnArms(dt);
 cam.position.set(now.x+now.r*Math.sin(now.ph)*Math.sin(now.th),now.y+now.r*Math.cos(now.ph),now.z+now.r*Math.sin(now.ph)*Math.cos(now.th));cam.lookAt(now.x,now.y,now.z);
 cam.setViewOffset(W,H,now.ox,now.oy,W,H);cam.updateMatrixWorld();
 const act=hover||sel,near=act?adj.get(act):null,SH=shadeGeo.attributes;let sn=0;m3.setFromMatrix4(cam.matrixWorld);
 for(const n of nodes.values()){
  const d=n.d,u=n.m.material.uniforms,born=clock>=n.born;n.show=born&&(on?d.lens.includes(lens)||n.id===sel:d.seed)?1:0;
  // 안 보이는 별은 셈하지 않는다. 다시 나타날 때 제자리에서 시작한다
  if(!n.show&&n.a<.01){n.a=0;n.m.visible=false;n.off=true;continue}
  if(born&&d.face)n.goal.set(d.home[0]*Math.cos(now.th),d.home[1],-d.home[0]*Math.sin(now.th));else n.goal.copy(born||stage==='seed'?n.home:n.far);
  if(drag?.active&&n!==drag.n&&adj.get(drag.n.id)?.has(n.id)&&!d.core)n.goal.addScaledVector(tmp.copy(drag.n.pos).sub(drag.n.home),.22);
  if(!calm&&!d.core)n.goal.y+=Math.sin(clock*.7+n.seed)*.2;
  if(n.off){n.off=false;if(born&&n.seen){n.pos.copy(n.goal);n.vel.set(0,0,0)}}n.seen=true;
  if(calm)n.pos.copy(drag?.n===n&&drag.active&&!d.core?n.pos:n.goal);
  else if(!(drag?.active&&drag.n===n&&!d.core)&&dt>0){n.vel.addScaledVector(tmp.copy(n.goal).sub(n.pos),dt*(born?16:2)).multiplyScalar(Math.exp(-dt*5.2));n.pos.addScaledVector(n.vel,dt*2.1)}
  n.m.position.copy(n.pos);
  const lit=!act||n.id===act||near?.has(n.id)||n.id===sel,ta=n.show*(lit||d.look!=null?1:.25)*(d.look==null||skins[d.look]?.done?1:0);n.a=lerp(n.a,ta,calm?1:.09);u.alpha.value=n.a;n.m.visible=n.a>.01;
  const slim=W<600&&on&&all,pop=(n.id===act&&!d.core?1.12:1)*(d.core&&(on?all:1)?1.25:1)*(slim?d.core?1.16:1.32:1);n.k=lerp(n.k,pop*(n.show?1:.4),calm?1:.12);u.size.value=d.size*n.k;
  u.sel.value=lerp(u.sel.value,n.id===sel&&!d.core?1:d.ring||0,.15);{const c=TINT[d.ring&&n.id!==sel?d.tint:'ink'][day];if(n.mk!==c)u.mark.value.set(n.mk=c)}
  if(u.rot&&n.m.visible){qA.setFromAxisAngle(AX,-(U.time.value*(d.core?.07:.10+.05*Math.sin(n.seed))+n.seed));m4.makeRotationFromQuaternion(qA);u.rot.value.setFromMatrix4(m4).multiply(m3)}
  tmp.copy(n.pos).project(cam);n.sx=(tmp.x+1)/2*W;n.sy=(1-tmp.y)/2*H;n.dep=n.pos.distanceTo(cam.position);n.sr=u.size.value*H/2/Math.tan(22.5*RAD)/n.dep;n.lr=n.sr*(d.core&&U.arm.value>.5?1.92:d.look===9?1.35:u.sel.value>.5?1.3:1.02);n.back=tmp.z>1;n.m.renderOrder=1000-n.dep;
  if(d.core)for(const g of arms)for(const m of g.children)m.renderOrder=n.m.renderOrder+m.userData.half*6;
  if((d.kind==='person'||d.core)&&all&&n.a>.02&&sn<66)SH.iS.setXYZW(sn++,n.pos.x,n.pos.z,u.size.value*(d.core?1.7:1+Math.max(.5,n.pos.y)*.03),n.a*(d.core?.9:1))}
 shadeGeo.instanceCount=sn;SH.iS.needsUpdate=true;
 // 보이는 선만 앞에서부터 채워 그린다
 const G=links.geo.attributes;let ln=0;
 for(const l of links.list){const a=nodes.get(l.a),b=nodes.get(l.b),hot=act&&(l.a===act||l.b===act);
  const t=(a.show&&b.show?1:0)*(act?(hot?Math.max(.95,l.o):l.o*.16):l.o)*Math.min(a.a/.9,b.a/.9,1)**(hot?1:.5);l.al=near0(l.al,t,calm?1:.09,.002);if(l.al<.004)continue;
  mid.copy(a.pos).add(b.pos).multiplyScalar(.5);mid.y+=a.pos.distanceTo(b.pos)*(l.bend??.12);const [p,q]=l.rgb;
  G.iA.setXYZ(ln,a.pos.x,a.pos.y,a.pos.z);G.iB.setXYZ(ln,b.pos.x,b.pos.y,b.pos.z);G.iC.setXYZ(ln,mid.x,mid.y,mid.z);G.iCa.setXYZ(ln,p.r,p.g,p.b);G.iCb.setXYZ(ln,q.r,q.g,q.b);
  G.iP.setXYZW(ln,(l.w||.8)*dpr*(hot?1.4:1),l.al,(l.sig?4:0)+(l.kind==='good'||l.kind==='chain'?1:l.kind==='bad'?2:0),l.seed);ln++}
 links.geo.instanceCount=ln;for(const k of ['iA','iB','iC','iCa','iCb','iP']){const g=G[k];g.clearUpdateRanges();g.addUpdateRange(0,ln*g.itemSize);g.needsUpdate=ln>0}
 if(tick%5===0)placeLabels(act,near);
 for(const n of nodes.values())if(n.on){const [x,y]=SPOT[n.side],lx=n.sx+x*(n.lr+7+n.w/2),ly=n.sy+y*(n.lr+4+n.hh/2);if(n.lx===undefined||Math.abs(lx-n.lx)>.3||Math.abs(ly-n.ly)>.3){n.lx=lx;n.ly=ly;n.el.style.transform=`translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) translate(-50%,-50%)`}}
 for(const r of ringEls){const s=on&&all&&!busy&&!sel&&U.draw.value>.98;r.el.classList.toggle('on',s);if(s){if(tick%20===0||r.off===undefined){const gap=o=>{tmp.set(Math.sin(now.th+o)*r.r,0,Math.cos(now.th+o)*r.r).project(cam);const x=(tmp.x+1)/2*W,y=(1-tmp.y)/2*H;if(x<44||x>W-ins.r-44||y>H-ins.b+20)return -99;let g=20;for(const n of nodes.values())if(n.show&&n.d.kind==='person')g=Math.min(g,Math.max(Math.abs(n.sx-x)-n.lr-36,n.sy-n.lr-12-y,y-n.sy-n.lr-36));return g};let bg=-1e3,bo=0;for(const o of [r.to??0,0,.25,-.25,.5,-.5,.75,-.75,1,-1,1.3,-1.3]){const g=gap(o);if(g>bg+.5){bg=g;bo=o}if(g>=4)break}r.to=bo}r.off=lerp(r.off??r.to,r.to,.12);const a=now.th+r.off;tmp.set(Math.sin(a)*r.r,0,Math.cos(a)*r.r).project(cam);r.x=(tmp.x+1)/2*W;r.y=(1-tmp.y)/2*H;r.el.style.transform=`translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px) translate(-50%,-50%)`}r.on=s}
 paint()}
function placeLabels(act,near){const boxes=[],L=[];for(const n of nodes.values()){if(!n.off)L.push(n);else if(n.on){n.on=false;n.lx=undefined;n.el.classList.remove('on')}}
 for(const n of L)n.p=(n.id===act?1e4:0)+(n.id===sel?9e3:0)+(near?.has(n.id)?2e3:0)+n.d.pr*10-n.dep*.02;
 L.sort((a,b)=>b.p-a.p);
 for(const r of ringEls)if(r.on)boxes.push({x0:r.x-34,x1:r.x+34,y0:r.y-11,y1:r.y+11,id:''});
 for(const n of L)if(n.show&&n.a>.3&&n.sr>4)boxes.push({x0:n.sx-n.sr*.85,x1:n.sx+n.sr*.85,y0:n.sy-n.sr*.85,y1:n.sy+n.sr*.85,id:n.id});
 for(const n of L){let ok=!(n.d.kind==='luck'&&n.id!==act)&&!busy&&n.show>.5&&n.a>.4&&!n.back&&!(act&&n.id!==act&&n.id!==sel&&!near?.has(n.id)&&n.d.kind!=='person');
  if(ok){if(!n.w){n.w=n.el.offsetWidth;n.hh=n.el.offsetHeight}ok=false;const free=n.d.kind==='person'?[n.side,0,1,2,3]:n.d.core?[0,3]:[0];
   for(const s of free){const b=box(n,s);if(b.x0<ins.l+4||b.x1>W-ins.r-4||b.y1>H-ins.b+34||b.y0<ins.t-10){if(n.id!==act)continue}if(n.id!==act&&boxes.some(q=>q.id!==n.id&&q.x0<b.x1&&q.x1>b.x0&&q.y0<b.y1&&q.y1>b.y0))continue;ok=true;n.side=s;boxes.push({...b,id:n.id+'L'});break}}
  if(ok!==n.on){n.on=ok;n.lx=undefined;n.el.classList.toggle('on',ok)}}}
const ringEls=[['가까이',21.5,'near'],['편하게',32.6,'mid'],['거리 두기',43,'far']].map(([t,r,c])=>{const el=document.createElement('div');el.className='rg '+c;el.textContent=t;labelBox.append(el);return {el,r:r+.01}});
let ready=false,warming=false,frozen=false,busy=false;labelBox.dataset.lens='all';turnArms(0);new ResizeObserver(resize).observe(canvas);resize();loop=requestAnimationFrame(step);
let skip=false;const tween=(s,fn)=>new Promise(done=>{const t0=performance.now();(function go(){const k=skip||calm?1:Math.min(1,(performance.now()-t0)/s/1000);fn(k);k<1?requestAnimationFrame(go):done()})()});
// 내 별과 사람들의 작은 초상. 화면과 따로 한 장씩 그려 캔버스로 돌려준다
const faces=new Map(),faceKey=(...a)=>a.join();function pose(look,id,px,d){const s=new T.Scene(),m=planetMat(look,id),u=m.uniforms,rt=new T.WebGLRenderTarget(px,px,{samples:0,depthBuffer:false}),o=new T.Mesh(quad,m),keep=U.day.value;u.scale.value=LOOK[look].ring?1.96:1.06;u.size.value=1/u.scale.value;o.position.z=-.5;o.frustumCulled=false;s.add(o);u.alpha.value=1;
 qA.setFromAxisAngle(AX,-hash(id)*TAU);u.rot.value.setFromMatrix4(m4.makeRotationFromQuaternion(qA));U.day.value=d;gl.setRenderTarget(rt);gl.setClearColor(0,0);gl.clear();gl.render(s,flat);gl.setRenderTarget(null);gl.setClearColor(0x0d1a20,1);U.day.value=keep;m.dispose();return rt}
function develop(b,px){const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d'),im=x.createImageData(px,px);for(let y=0;y<px;y++)for(let i=0;i<px;i++){const k=(y*px+i)*4,j=((px-1-y)*px+i)*4,a=b[j+3];for(let q=0;q<3;q++)im.data[k+q]=a?Math.min(255,b[j+q]*255/a):0;im.data[k+3]=a}x.putImageData(im,0,0);return c.toDataURL()}
function portrait(look,id,px=144,d=day){const key=faceKey(look,id,px,d);if(!faces.has(key)){skin(look,true);const rt=pose(look,id,px,d),b=new Uint8Array(px*px*4);gl.readRenderTargetPixels(rt,0,0,px,px,b);rt.dispose();faces.set(key,develop(b,px))}return faces.get(key)}
// 같은 초상을 화면을 멈추지 않고 준비한다. 표면이 다 구워지기를 기다렸다가 그리고, 결과도 기다렸다가 받는다
async function face(look,id,px=144,d=day){const key=faceKey(look,id,px,d);skin(look);while(!ready||!skins[look].done){await new Promise(r=>setTimeout(r,40));if(ready&&!running&&bakes.length)bakeFace(bakes[0])}
 if(!faces.has(key)){const rt=pose(look,id,px,d),b=new Uint8Array(px*px*4);await gl.readRenderTargetPixelsAsync(rt,0,0,px,px,b);rt.dispose();faces.set(key,develop(b,px))}return faces.get(key)}
return {
 setGraph,RING,portrait,face,glyphReset(){texes.forEach(t=>t.dispose());texes.clear();for(const n of nodes.values()){const u=n.m.material.uniforms;if(u.tex)u.tex.value=glyph(n.d.word,n.d.serif);n.w=0}},
 // 태어난 순간의 하늘. jd 율리우스일, lon 경도
 birth(jd,lon=127){skyAt.lst=((280.46062+360.98564737*(jd-2451545)+lon)%360)*RAD;aim()},
 insets(i){ins={...ins,...i};frame()},
 lens(l){lens=l;labelBox.dataset.lens=l;sel=null;hover=null;userZoom=1;fast=2.6;frame();lastTouch=clock},
 focus(id){sel=id&&nodes.has(id)?id:null;hover=null;if(sel)userZoom=1;frame();lastTouch=clock},
 zoom,has:id=>nodes.has(id),
 // 다른 창이 지도를 덮는 동안은 그리지 않는다
 pause(p){if(p===!running)return;running=!p;cancelAnimationFrame(loop);if(running){last=performance.now();loop=requestAnimationFrame(step)}},
 skip(){skip=true;for(const n of nodes.values())n.born=Math.min(n.born,clock)},
 seed(){stage='seed';lens='all';sel=null;U.draw.value=0;userZoom=1;for(const n of nodes.values())n.born=clock;frame()},
 // 밤과 낮. 바로 바꾸거나(move 없음) 한쪽에서 밀려오듯 바꾼다
 async paint(d,move){if(!split&&(d===day||!move||calm||!running)){day=d;split=null;return}const s=split||={at:1-day},from=s.at,to=d?0:1;await tween(.95,k=>{s.at=lerp(from,to,ease(k))});day=d;if(split===s)split=null},
 // 우주를 고르는 동안 반으로 나누어 보여 준다
 halve(on){if(!on){split=null;return}split={at:1-day};const s=split,from=s.at;stage='seed';frame();return tween(.9,k=>{s.at=lerp(from,.5,ease(k))})},
 lean(at){if(!split)return;const s=split,from=s.at;s.go=at;tween(.35,k=>{if(s.go===at&&split===s)s.at=lerp(from,at,1-(1-k)**3)})},
 // 하늘이 태어난 날로 되감기고 → 물결이 가운데에서 번져 나가고 → 별들이 제자리로 날아온다
 async reveal(){skip=false;stage='full';lens='all';sel=null;const g=[...nodes.values()].filter(n=>!n.d.seed);g.forEach(n=>{n.born=1e9;n.pos.copy(n.far)});busy=true;const t0=clock;
  fast=1.0;userZoom=1;frame();want.th+=1.5;const goal=want.r;want.r=now.r*.8;
  const turnSky=tween(3.4,k=>{const e=1-(1-k)**3;skyAt.turn=calm?0:(1-e)*-TAU*1.35;armSpin.v=1+(1-e)*16;aim()});
  await tween(1.5,()=>{});want.r=goal;g.forEach(n=>n.born=calm||skip?clock:Math.max(clock,t0)+.9+hash(n.id)*.8);
  await Promise.all([turnSky,tween(2.4,k=>{U.draw.value=ease(k)})]);armSpin.v=1;skyAt.turn=0;aim();busy=false;lastTouch=clock},
 instant(){stage='full';U.draw.value=1;for(const n of nodes.values())n.born=clock;frame()},
 // 검사할 때 해상도를 붙잡아 둔다
 hold(d){frozen=true;dpr=d;resize()},
 // move 를 주면 카메라가 움직이는 중(찍어 둔 배경을 못 쓰는 때)의 비용을 잰다
 bench(n,d,move){frozen=true;if(d){dpr=d;resize()}const c=gl.getContext(),b=new Uint8Array(4);let t=performance.now();for(let i=0;i<=n;i++){if(i===1)t=performance.now();clock+=.016;U.time.value=clock;if(move)same=0,stillKey='';paint();c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,b)}frozen=false;return {ms:(performance.now()-t)/n,dpr}},
 debug:()=>({dpr,day,split:split?.at??null,plate:U.plate.value,arm:U.arm.value,draw:U.draw.value,nodes:[...nodes.values()].map(n=>({id:n.id,x:n.sx,y:n.sy,r:n.sr,a:n.a,on:n.on})),slow,links:links.list.length})
};
};
