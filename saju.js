/* 사주 계산 엔진: 화면과 무관한 순수 함수만 둔다. window.Saju 로 공개.
   음력 자료: korean-lunar-calendar 0.4.0 (MIT, Jinil Lee)의 표에서 1899~2050년만 옮김. */
{
const LUNAR=[2194016949,2197849277,2193884334,2194016855,2197706061,3267628326,2194017685,2197898837,2193884522,3267758509,2197824861,2193884334,2197842523,3267627597,2193886501,2197839273,2194017109,3267626346,2197826266,2194016605,2197845179,3267626139,2193885771,2197838667,2193884841,3267627732,2197965749,2193883830,2194016603,3271566647,2193884311,2197710422,2193886794,3267759781,2197903017,2194015669,2193883830,3271637166,2193885486,2197912717,2193886357,3267628362,2197908874,2194017129,2194015597,3271639643,2193883741,2193885485,2197826859,3267627669,2197847381,2193886026,2194017109,3271644501,2194015451,2193883739,2197895255,3267626283,2197850779,2193884821,2193884842,3271584490,2194016949,2193884342,2197834414,3267758679,2193884455,2197698342,2194017685,3271587509,2193884522,2194016685,2197837021,3267626158,2193885774,2197835085,2193886501,3271593305,2193886036,2194017642,2197907802,3267758427,2193884315,2197834395,2193885771,3271600935,2193884837,2193884884,2197973877,3267625654,2194016603,2197836983,2193884311,3267626571,2197698378,2194017957,2197849817,3267757485,2193883830,2197838190,2193885486,3267628182,2197835413,2193886538,2194017701,3271567189,2193884524,2197977787,2193883741,3267627309,2197839019,2193885845,2193886026,3271637834,2194017109,2197853533,2193884346,3267758683,2197837143,2193884459,2193885845,3271576469,2193884842,2194016981,2197825205,3267626166,2197842542,2194016855,2193884455,3271448230,2194017683,2193884586,2197830506,3267758445,2197861551,2193884334,2193885773,3271650573,2193886501,2193886546,2197839316,3267758954,2194016621,2197824859,2193884315,3271588439,2193885771,2193885989,2197904165,3267626708,2194016986,2197895350];
// 한국 표준시 변천 [UTC 분, 그때부터의 시차(분)] : 8시간 30분 시기와 서머타임 포함
const TZ=[[-34187040,508],[-32479707,510],[-30506910,540],[-11353500,600],[-11203800,540],[-10912860,600],[-10681080,540],[-10390140,600],[-10156920,540],[-9814140,600],[-9632760,540],[-8302140,510],[-7711710,570],[-7528890,510],[-7163070,570],[-6971610,510],[-6659070,570],[-6457530,510],[-6134910,570],[-5933370,510],[-5610750,570],[-5409210,510],[-5086590,570],[-4885050,510],[-4415550,540],[9126300,600],[9348060,540],[9650460,600],[9872220,540]];
const mod=(a,n)=>((a%n)+n)%n, RAD=Math.PI/180;
const utcMin=(y,m,d,h=0,mi=0)=>Date.UTC(y,m-1,d,h,mi)/6e4;
const offsetAt=u=>{let o=508;for(const [t,v] of TZ)if(u>=t)o=v;return o};
const toUtc=local=>{let u=local-540;for(let i=0;i<3;i++)u=local-offsetAt(u);return u};

/* ---------- 태양 황경과 절기 ---------- */
const deltaT=y=>{const t=y-2000;let u;
  if(y<1920){u=y-1900;return -2.79+1.494119*u-.0598939*u*u+.0061966*u**3-.000197*u**4}
  if(y<1941){u=y-1920;return 21.2+.84493*u-.0761*u*u+.0020936*u**3}
  if(y<1961){u=y-1950;return 29.07+.407*u-u*u/233+u**3/2547}
  if(y<1986){u=y-1975;return 45.45+1.067*u-u*u/260-u**3/718}
  if(y<2005)return 63.86+.3345*t-.060374*t*t+.0017275*t**3+.000651814*t**4+.00002373599*t**5;
  return 62.92+.32217*t+.005589*t*t};
function sunLon(utc){
  const y=1970+utc/525949,jd=utc/1440+2440587.5+deltaT(y)/86400,T=(jd-2451545)/36525,U=(jd-2415020)/36525;
  const M=(357.52911+35999.05029*T-.0001537*T*T)*RAD,O=(125.04-1934.136*T)*RAD;
  return mod(280.46646+36000.76983*T+.0003032*T*T+(1.914602-.004817*T)*Math.sin(M)+(.019993-.000101*T)*Math.sin(2*M)+.000289*Math.sin(3*M)
    -.00569-.00478*Math.sin(O)
    // 금성·목성·달의 섭동 (Meeus)
    +.00134*Math.cos((153.23+22518.7541*U)*RAD)+.00154*Math.cos((216.57+45037.5082*U)*RAD)
    +.002*Math.cos((312.69+32964.3577*U)*RAD)+.00179*Math.sin((350.74+445267.1142*U)*RAD),360);
}
// 기준 시각 근처에서 황경이 target 이 되는 순간(UTC 분)
function solveLon(target,near){let u=near;for(let i=0;i<8;i++)u+=(mod(target-sunLon(u)+180,360)-180)/360*525949;return u}

/* ---------- 음력 → 양력 ---------- */
const EPOCH=Date.UTC(1899,1,10)/864e5; // 음력 1899-01-01
const leapMonth=y=>LUNAR[y-1899]>>12&15;
const monthLen=(y,m,leap)=>(leap?LUNAR[y-1899]>>16&1:LUNAR[y-1899]>>(12-m)&1)?30:29;
function lunarToSolar(y,m,d,leap){
  if(y<1900||y>2050||m<1||m>12||(leap&&leapMonth(y)!==m)||d<1||d>monthLen(y,m,leap))return null;
  let n=EPOCH;
  for(let i=1899;i<y;i++)n+=LUNAR[i-1899]>>17&511;
  for(let i=1;i<m;i++){n+=monthLen(y,i,false);if(leapMonth(y)===i)n+=monthLen(y,i,true)}
  if(leap)n+=monthLen(y,m,false);
  const t=new Date((n+d-1)*864e5);
  return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()};
}

/* ---------- 간지의 성질 ---------- */
const S_EL=i=>i>>1, B_EL=[4,2,0,0,2,1,1,2,3,3,2,4];                 // 0목 1화 2토 3금 4수
const HIDDEN=[[[8,.3],[9,.7]],[[9,.3],[7,.1],[5,.6]],[[4,.2],[2,.2],[0,.6]],[[0,.3],[1,.7]],[[1,.3],[9,.1],[4,.6]],[[4,.2],[6,.2],[2,.6]],
  [[2,.3],[5,.3],[3,.4]],[[3,.3],[1,.1],[5,.6]],[[4,.2],[8,.2],[6,.6]],[[6,.3],[7,.7]],[[7,.3],[3,.1],[4,.6]],[[4,.2],[0,.2],[8,.6]]];
const MAIN=HIDDEN.map(h=>h[h.length-1][0]);
// 십성 0비견 1겁재 2식신 3상관 4편재 5정재 6편관 7정관 8편인 9정인
const tenGod=(me,s)=>mod(S_EL(s)-S_EL(me),5)*2+((me^s)&1);
const stemRel=(a,b)=>Math.abs(a-b)===5?'hap':Math.abs(a-b)===6?'chung':null;
const has=(a,b,list)=>list.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
function branchRel(a,b){
  if(a===b)return [4,6,9,11].includes(a)?'self':'same';
  if(Math.abs(a-b)===6)return 'chung';
  if(mod(a+b,12)===1)return 'yukhap';
  if(mod(a-b,4)===0)return 'samhap';
  if(has(a,b,[[0,7],[1,6],[2,9],[3,8],[4,11],[5,10]]))return 'wonjin';
  if(has(a,b,[[2,5],[1,10],[10,7],[0,3]]))return 'hyeong';
  if(has(a,b,[[3,4],[8,11],[9,10]]))return 'hae';
  return null;
}
const NOBLE=[[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[2,6],[5,3],[5,3]];
const MUNCHANG=[5,6,8,9,8,9,11,0,2,3], HONGYEOM=[6,6,2,7,4,4,10,9,0,8], YANGIN={0:3,2:6,4:6,6:9,8:0};
const trio=(b,t)=>t[b%4];                                             // 0신자진 1사유축 2인오술 3해묘미
const DOHWA=[9,6,3,0], YEOKMA=[2,11,8,5], HWAGAE=[4,1,10,7];

/* ---------- 사주 세우기 ---------- */
// input:{y,m,d,h,mi,unknown,cal:'solar'|'lunar'|'leap',lon:number|null,sex:'m'|'f',night:boolean}
function build(input){
  let {y,m,d}=input;
  if(input.cal!=='solar'){const s=lunarToSolar(y,m,d,input.cal==='leap');if(!s)return {error:input.cal==='leap'?'그 해에는 그 윤달 날짜가 없어요.':'그 음력 날짜는 없어요. 날짜를 확인해 주세요.'};({y,m,d}=s)}
  const chk=new Date(Date.UTC(y,m-1,d));
  if(y<1900||y>2050||chk.getUTCMonth()!==m-1||chk.getUTCDate()!==d)return {error:'1900년부터 2050년 사이의 실제 날짜를 넣어 주세요.'};
  const un=!!input.unknown,h=un?12:input.h,mi=un?0:input.mi;
  const wall=utcMin(y,m,d,h,mi),utc=toUtc(wall);
  const sol=un||input.lon==null?wall:utc+input.lon*4;                 // 태어난 곳의 태양시(분)
  const lon=sunLon(utc),mIdx=Math.floor(mod(lon-315,360)/30);         // 0=인월
  const sy=(m<=2&&mIdx>=10)?y-1:y;
  const yi=mod(sy-4,60),ys=yi%10,yb=yi%12,mb=(mIdx+2)%12,ms=mod((ys%5)*2+2+mIdx,10);
  let day=Math.floor(sol/1440);const min=mod(sol,1440),late=!un&&min>=1380;
  const pillarOf=n=>mod(n+17,60);                                     // 1970-01-01 = 신사(17)
  const di=pillarOf(late&&!input.night?day+1:day),ds=di%10,db=di%12;
  const hb=Math.floor((min+60)/120)%12,hs=mod(((late?pillarOf(day+1)%10:ds)%5)*2+hb,10);
  const P={year:[ys,yb],month:[ms,mb],day:[ds,db]};if(!un)P.hour=[hs,hb];
  const c={input,solar:{y,m,d},P,me:ds,unknown:un,solarMin:un?null:Math.round(min),shift:un?0:Math.round(sol-wall)};
  // 절기 경계에 아주 가까우면 월주(연주)가 바뀔 수 있다
  const into=mod(lon-315,30),near=Math.min(into,30-into)/360*525949;c.nearTerm=near<(un?1440:20);

  /* 오행 세기: 태어난 달을 가장 무겁게 본다 */
  const w=[0,0,0,0,0],cnt=[0,0,0,0,0],others=[0,0,0,0,0],BW={year:1,month:3,day:1.6,hour:1.2};
  for(const k in P){const [s,b]=P[k];w[S_EL(s)]+=1;cnt[S_EL(s)]++;cnt[B_EL[b]]++;if(k!=='day')others[S_EL(s)]+=1;
    for(const [x,v] of HIDDEN[b]){w[S_EL(x)]+=v*BW[k];others[S_EL(x)]+=v*BW[k]}}
  const sum=a=>a.reduce((p,q)=>p+q,0),tw=sum(w),to=sum(others),E=S_EL(ds);
  c.el=w.map(v=>v/tw);c.cnt=cnt;
  const sup=(others[E]+others[mod(E+4,5)])/to;c.support=sup;
  c.power=sup>=.5?'strong':sup<.36?'weak':'even';
  const fav=[0,0,0,0,0],g=r=>mod(E+r,5);
  if(c.power==='strong'){fav[E]-=.9;fav[g(4)]-=.7;fav[g(1)]+=.8;fav[g(2)]+=.8;fav[g(3)]+=.6}
  else if(c.power==='weak'){fav[g(4)]+=.9;fav[E]+=.8;fav[g(1)]-=.4;fav[g(2)]-=.6;fav[g(3)]-=.8}
  else c.el.forEach((v,i)=>fav[i]+=(.2-v)*2);
  if([11,0,1].includes(mb)){fav[1]+=.7;fav[4]-=.35} if([5,6,7].includes(mb)){fav[4]+=.7;fav[1]-=.35}
  c.el.forEach((v,i)=>{if(v<.05)fav[i]+=.25;if(v>.38)fav[i]-=.35});
  const mx=Math.max(...fav.map(Math.abs))||1;c.fav=fav.map(v=>v/mx);
  c.rank=[0,1,2,3,4].sort((a,b)=>c.fav[b]-c.fav[a]);

  /* 타고난 별(신살) */
  const ks=Object.keys(P),bs=ks.map(k=>P[k][1]),stars={};
  const add=(id,k)=>{(stars[id]??=[]).includes(k)||stars[id].push(k)};
  ks.forEach((k,i)=>{const b=bs[i];
    if(NOBLE[ds].includes(b))add('noble',k); if(MUNCHANG[ds]===b)add('scholar',k); if(HONGYEOM[ds]===b)add('allure',k); if(YANGIN[ds]===b)add('blade',k);
    for(const ref of ['year','day'])if(ref!==k){const r=P[ref][1];if(trio(r,DOHWA)===b)add('peach',k);if(trio(r,YEOKMA)===b)add('horse',k);if(trio(r,HWAGAE)===b)add('canopy',k)}
    if([[0,4],[1,7],[2,10],[3,1],[4,4],[8,10],[9,1]].some(([s,x])=>P[k][0]===s&&b===x))add('tiger',k)});
  if([[6,4],[6,10],[8,4],[8,10],[4,10]].some(([s,x])=>ds===s&&db===x))add('chief','day');
  const v0=mod(10-Math.floor(di/10)*2,12);ks.forEach((k,i)=>{if(k!=='day'&&(bs[i]===v0||bs[i]===(v0+1)%12))add('void',k)});
  c.stars=stars;

  /* 글자끼리의 관계 */
  c.inner=[];
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){
    const s=stemRel(P[ks[i]][0],P[ks[j]][0]),b=branchRel(bs[i],bs[j]);
    if(s)c.inner.push({a:[ks[i],0],b:[ks[j],0],rel:s==='hap'?'stemhap':'stemchung'});
    if(b&&b!=='same')c.inner.push({a:[ks[i],1],b:[ks[j],1],rel:b})}

  /* 대운: 10년마다 바뀌는 큰 흐름 */
  if(input.sex){
    const fwd=(ys%2===0)===(input.sex==='m');
    const base=Math.floor(mod(lon-315,360)/30)*30+315,edge=solveLon(mod(base+(fwd?30:0),360),utc+(fwd?(30-into):-into)/360*525949);
    const start=Math.abs(edge-utc)/1440/3,mi60=[...Array(60).keys()].find(i=>i%10===ms&&i%12===mb);
    c.luck=[...Array(10)].map((_,i)=>{const p=mod(mi60+(fwd?1:-1)*(i+1),60),a=start+i*10;return {s:p%10,b:p%12,age:Math.round(a),from:Math.round(y+(m-1)/12+a),i}});
    c.luck.forEach(l=>l.to=l.from+9);
  }
  return c;
}

/* ---------- 관계 점수 ---------- */
const TG_V=[1,-7,6,-2,4,7,-9,6,2,9], BR_V={yukhap:15,samhap:12,chung:-17,wonjin:-13,hyeong:-8,hae:-7,self:-4,same:3};
const clamp=v=>Math.max(4,Math.min(97,Math.round(v)));
const finish=(R,base=52)=>{R=R.filter(r=>Math.abs(r.v)>=1).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));const score=clamp(base+R.reduce((p,r)=>p+r.v,0));return {score,zone:score>=64?'near':score>=42?'mid':'far',reasons:R}};
function withStem(c,s){
  const R=[],rel=stemRel(c.me,s),tg=tenGod(c.me,s),e=S_EL(s);
  if(rel)R.push({k:rel==='hap'?'stemhap':'stemchung',v:rel==='hap'?15:-10});
  R.push({k:'tg',tg,v:TG_V[tg]},{k:'fav',e,v:c.fav[e]*17});
  return {...finish(R),tg,rel};
}
function withBranch(c,b){
  const R=[],d=branchRel(c.P.day[1],b),y=branchRel(c.P.year[1],b),e=B_EL[b];
  if(d)R.push({k:d,at:'day',v:BR_V[d]}); if(y)R.push({k:y,at:'year',v:BR_V[y]*.6});
  if(NOBLE[c.me].includes(b))R.push({k:'noble',v:10});
  R.push({k:'fav',e,v:c.fav[e]*12});
  return {...finish(R),tg:tenGod(c.me,MAIN[b]),d,y};
}
function withPerson(a,b){
  const R=[],rel=stemRel(a.me,b.me),tg=tenGod(a.me,b.me),back=tenGod(b.me,a.me);
  if(rel)R.push({k:rel==='hap'?'stemhap':'stemchung',v:rel==='hap'?14:-9});
  R.push({k:'tg',tg,v:TG_V[tg]*.7},{k:'tgback',tg:back,v:TG_V[back]*.5});
  const d=branchRel(a.P.day[1],b.P.day[1]),y=branchRel(a.P.year[1],b.P.year[1]),m=branchRel(a.P.month[1],b.P.month[1]);
  if(d)R.push({k:d,at:'day',v:BR_V[d]}); if(y)R.push({k:y,at:'year',v:BR_V[y]*.45}); if(m)R.push({k:m,at:'month',v:BR_V[m]*.35});
  if(NOBLE[a.me].includes(b.P.day[1])||NOBLE[a.me].includes(b.P.year[1]))R.push({k:'noble',v:8});
  if(NOBLE[b.me].includes(a.P.day[1])||NOBLE[b.me].includes(a.P.year[1]))R.push({k:'nobleback',v:6});
  const give=(p,q)=>p.fav.reduce((t,f,i)=>t+f*(q.el[i]-.2),0)*34,g1=give(a,b),g2=give(b,a);
  const top=(p,q,sg)=>[0,1,2,3,4].sort((i,j)=>sg*(p.fav[j]*(q.el[j]-.2)-p.fav[i]*(q.el[i]-.2)))[0];
  R.push({k:'give',v:g1,e:top(a,b,Math.sign(g1)||1)},{k:'giveback',v:g2*.7,e:top(b,a,Math.sign(g2)||1)});
  return {...finish(R,47),tg,back,rel,d};
}

/* ---------- 나누어 보는 궁합 ---------- */
// 대화 마음 속도 일 약속 화해. 같은 관계라도 갈래마다 무게가 다르다. 십성(나에게 상대가, 상대에게 내가)과 지지 관계, 전체 점수로 잰다
const AR=[// b 바탕, t 십성 열 가지의 무게, 태어난 날끼리, 해끼리, 달끼리, 천간합, 천간충, 귀인
 {b:52,t:[8,-4,16,9,3,1,-15,-3,5,12],d:.5,y:.3,m:.5,hap:9,chung:-13,no:2},
 {b:46,t:[1,-5,8,6,13,15,-3,9,0,8],d:.9,y:.4,m:.1,hap:19,chung:-4,no:4},
 {b:58,t:[3,-5,6,-4,-6,8,-7,3,-1,7],d:1.7,y:.2,m:.6,hap:3,chung:-3,no:1},
 {b:53,t:[2,-9,7,-3,12,13,-3,12,-4,3],d:.2,y:.3,m:1.7,hap:4,chung:-9,no:3},
 {b:56,t:[-3,-18,8,-11,-2,17,-4,15,-7,7],d:.4,y:1,m:.6,hap:4,chung:-3,no:4},
 {b:52,t:[-6,-10,10,-3,5,4,-10,1,2,12],d:1.3,y:.7,m:.3,hap:11,chung:-11,no:9}];
function areas(a,b,r){const f=(k,at)=>BR_V[branchRel(a.P[k][1],b.P[k][1])]||0,has=k=>r.reasons.some(x=>x.k===k);
  return AR.map(w=>clamp(w.b+(r.score-50)*.38+w.t[r.tg]*.95+w.t[r.back]*.65+f('day')*w.d*.8+f('year')*w.y*.8+f('month')*w.m*.8+(r.rel==='hap'?w.hap:r.rel?w.chung:0)+(has('noble')?w.no:0)+(has('nobleback')?w.no*.7:0)))}
// 두 사람의 하루: 그날 각자의 흐름에, 그날 글자가 서로의 속마음 자리와 맺는 관계를 더한다
function pairDay(a,b,score,y,m,d){const f=dayFlow(a,y,m,d),g=dayFlow(b,y,m,d),R=c=>BR_V[branchRel(f.b,c.P.day[1])]||0;return {...f,score:clamp(50+(score-50)*.22+(f.score-50)*.42+(g.score-50)*.42+(R(a)+R(b))*.45)}}
// 두 사람의 해
function pairYear(a,b,score,yr){const f=yearFlow(a,yr),g=yearFlow(b,yr);return {yr,me:f.score,you:g.score,score:clamp(50+(score-50)*.2+(f.score-50)*.5+(g.score-50)*.5)}}

/* ---------- 해마다의 흐름 ---------- */
function yearFlow(c,yr){
  const i=mod(yr-4,60),s=i%10,b=i%12,links=[];let v=50+c.fav[S_EL(s)]*13+c.fav[B_EL[b]]*17;
  for(const k in c.P){const r=branchRel(c.P[k][1],b),t=stemRel(c.P[k][0],s);
    if(r&&r!=='same'){links.push({at:[k,1],rel:r});v+=BR_V[r]*(k==='day'?.55:.25)}
    if(t){links.push({at:[k,0],rel:t==='hap'?'stemhap':'stemchung'});v+=(t==='hap'?4:-4)*(k==='day'?1.4:.6)}}
  if(NOBLE[c.me].includes(b)){links.push({at:['day',0],rel:'noble'});v+=8}
  const l=c.luck?.find(l=>yr>=l.from&&yr<=l.to);if(l)v+=c.fav[S_EL(l.s)]*6+c.fav[B_EL[l.b]]*8;
  return {yr,s,b,tg:tenGod(c.me,s),tgb:tenGod(c.me,MAIN[b]),score:clamp(v),links,luck:l||null};
}

/* ---------- 하루의 흐름 ---------- */
// 분야별 가감: [사람, 일, 돈, 마음] · 비겁 식상 재성 관성 인성 순
const DOM_V=[[8,0,-10,2],[4,4,4,8],[2,4,14,-2],[-2,12,2,-9],[2,4,-5,10]];
function dayFlow(c,y,m,d){
  const n=mod(Date.UTC(y,m-1,d)/864e5+17,60),s=n%10,b=n%12,links=[];let v=52+c.fav[S_EL(s)]*13+c.fav[B_EL[b]]*15;
  for(const k in c.P){const r=branchRel(c.P[k][1],b),t=stemRel(c.P[k][0],s);
    if(r&&r!=='same'){links.push({at:[k,1],rel:r});v+=BR_V[r]*(k==='day'?.6:.22)}
    if(t){links.push({at:[k,0],rel:t==='hap'?'stemhap':'stemchung'});v+=(t==='hap'?4:-4)*(k==='day'?1.5:.5)}}
  if(NOBLE[c.me].includes(b)){links.push({at:['day',0],rel:'noble'});v+=9}
  const tg=tenGod(c.me,s),tgb=tenGod(c.me,MAIN[b]),rv=k=>{const r=c.P[k]&&branchRel(c.P[k][1],b);return r?BR_V[r]:0};
  const extra=[rv('day')*.6,rv('month')*.6,0,rv('day')*.3],dom=[0,1,2,3].map(i=>clamp(v+DOM_V[tg>>1][i]+DOM_V[tgb>>1][i]*.5+extra[i]));
  // 깨어 있는 시간 가운데 나와 가장 잘 맞는 두 시간
  const hours=[3,4,5,6,7,8,9,10,11].map(h=>({h,v:c.fav[B_EL[h]]*9+(BR_V[branchRel(c.P.day[1],h)]||0)*.6+(BR_V[branchRel(b,h)]||0)*.35+(NOBLE[c.me].includes(h)?7:0)})).sort((p,q)=>q.v-p.v);
  return {y,m,d,n,s,b,tg,tgb,score:clamp(v),links,dom,no:Math.round(Date.UTC(y,m-1,d)/864e5),parts:[[3,4,5],[6,7,8],[9,10,11]].map(A=>hours.reduce((p,q)=>p+(A.includes(q.h)?q.v/3:0),0)),best:hours[0].h,worst:hours[hours.length-1].h};
}
// 그날 그 사람과의 호흡: 원래 궁합에 그날 글자와의 관계를 더한다
const dayWith=(f,score,branch)=>score*.6+(BR_V[branchRel(f.b,branch)]||0)*1.4;
// 한 해를 네 계절로: 그 해 달마다의 글자가 나에게 필요한 기운인지 본다. 인월(양력 2월 무렵)부터 센다
function seasons(c,yr){const y=mod(yr-4,10);return [0,1,2,3].map(q=>{let v=0;for(let i=0;i<3;i++){const m=q*3+i;v+=c.fav[S_EL(mod((y%5)*2+2+m,10))]+c.fav[B_EL[(m+2)%12]]*1.3}return v/3})}
// 한 해의 열두 달(절기 기준 2월부터 다음 해 1월까지)
function months(c,yr,ys){const y=mod(yr-4,10);return [...Array(12)].map((_,i)=>{const s=mod((y%5)*2+2+i,10),b=(i+2)%12;let v=50+(ys-50)*.3+c.fav[S_EL(s)]*11+c.fav[B_EL[b]]*14;for(const k of ['day','year']){const r=branchRel(c.P[k][1],b);if(r)v+=BR_V[r]*(k==='day'?.55:.25)}if(NOBLE[c.me].includes(b))v+=4;return {m:i===11?1:i+2,s,b,tg:tenGod(c.me,s),score:clamp(v)}})}
window.Saju={areas,pairDay,pairYear,months,seasons,dayFlow,dayWith,build,withStem,withBranch,withPerson,yearFlow,tenGod,stemRel,branchRel,S_EL,B_EL,MAIN,NOBLE,mod,sunLon,solveLon,lunarToSolar};
}
