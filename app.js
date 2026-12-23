/* 화면: 입력 → 계산 → 장면과 패널 */
{
const S=window.Saju,X=window.Words,T=window.Daily,F=window.Self,W=window.Flow,M=window.Types,$=id=>document.getElementById(id),B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CITY=[['서울·경기',127],['인천',126.7],['강릉·속초',128.9],['춘천',127.7],['대전·세종',127.4],['청주',127.5],['전주',127.1],['광주',126.9],['목포',126.4],['대구',128.6],['부산',129.1],['울산',129.3],['창원',128.7],['제주',126.5],['평양',125.8],['보정하지 않음 (해외 출생)','']];
$('city').innerHTML=CITY.map(([n,v])=>`<option value="${v}">${n}</option>`).join('');
const KEY='saju-stars-v1';let store={};try{store=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({input:store.input,people:store.people,bk:store.bk,sky:store.sky,dpr:store.dpr}))}catch{}};
store.people=Array.isArray(store.people)?store.people:[];
const thisYear=new Date().getFullYear(),KIN=['연인','친구','가족','동료','상사','그 밖'];
// 저장은 KIN 의 말 그대로 하고, 화면에 이름표로 보일 때만 kinName 을 쓴다
const kinName=k=>k==='연인'?'연인(이성)':k;
// 3D 별과 선의 색. [밤, 낮]. 화면 글의 색은 style.css 의 같은 이름 변수가 맡는다
const TINT={ink:['#eceeea','#17264f'],near:['#7fd0b4','#1f7f68'],mid:['#c3c8c8','#66708a'],far:['#f08a6e','#c8452b'],deco:['#c4d3cf','#3c5fae'],e0:['#6fc493','#2a7d4f'],e1:['#f08a6e','#c8452b'],e2:['#d9b877','#946a12'],e3:['#cdd4de','#5f6b80'],e4:['#86b0f0','#2a5cc0']};
let C=null,scene=null,stage='seed',lens='all',sel=null,year=thisYear,G=null,types=[],dayOff=0,mon=null,blank=true,group='';

/* ---------- 입력 읽기 ---------- */
const digits=s=>s.replace(/\D/g,'');
const fmtDate=s=>{const d=digits(s).slice(0,8);return [d.slice(0,4),d.slice(4,6),d.slice(6)].filter(Boolean).join('.')};
const fmtTime=s=>{const d=digits(s).slice(0,4);return d.length>2?d.slice(0,2)+':'+d.slice(2):d};
const readDate=s=>{const d=digits(s);return d.length===8?{y:+d.slice(0,4),m:+d.slice(4,6),d:+d.slice(6)}:null};
const readTime=s=>{const d=digits(s);if(d.length!==4)return null;const h=+d.slice(0,2),mi=+d.slice(2);return h<24&&mi<60?{h,mi}:null};
const typing=(el,f)=>el.addEventListener('input',e=>{if(!e.inputType?.startsWith('delete'))el.value=f(el.value)});
typing($('birth'),fmtDate);typing($('time'),fmtTime);
const radio=(n,v)=>v===undefined?document.querySelector(`input[name=${n}]:checked`)?.value:(document.querySelector(`input[name=${n}][value=${v}]`).checked=true);
function readForm(){
 const d=readDate($('birth').value),un=!$('time').value.trim(),t=un?{h:12,mi:0}:readTime($('time').value);
 if(!d)return {error:'생년월일을 여덟 자리로 넣어 주세요. 예: 19950517'};
 if(!t)return {error:'시각을 네 자리로 넣어 주세요. 예: 1430. 모르면 비워 두세요.'};
 return {...d,...t,unknown:un,cal:radio('cal'),sex:radio('sex'),lon:$('city').value===''?null:+$('city').value,city:$('city').selectedIndex,night:$('night').checked}}
function fillForm(i){const p=n=>String(n).padStart(2,'0');$('birth').value=`${i.y}.${p(i.m)}.${p(i.d)}`;$('time').value=i.unknown?'':`${p(i.h)}:${p(i.mi)}`;radio('cal',i.cal);radio('sex',i.sex||'f');$('city').selectedIndex=i.city??0;$('night').checked=!!i.night}
const headline=c=>`${X.BR[c.P.month[1]].when}의 ${X.STEM[c.me].img}`;
// 타이틀에 맞는 그림. 사람은 태어난 달의 풍경으로, 유형은 지금 계절의 풍경으로 그린다
const art=(c,k)=>window.Art.pic(c.me,c.P.month[1],k),typeArt=(t,k)=>window.Art.pic(t.stem,(new Date().getMonth()+1)%12,k);

/* ---------- 그래프 만들기 ---------- */
const TAU=Math.PI*2,hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
const radius=s=>s>=64?27-(Math.min(s,95)-64)/31*8.5:s>=42?37-(s-42)/22*8.5:Math.min(46.8,38.8+(42-s)/26*8);
const posNodes={hour:[-10,0,0],month:[9.2,0,0],year:[15.8,0,0]};
function calcTypes(){types=[...X.STEM.map((t,i)=>({id:'s'+i,stem:i,...S.withStem(C,i),word:t.w,label:t.img+' 같은 사람',color:null})),...X.BR.map((t,i)=>({id:'b'+i,br:i,...S.withBranch(C,i),word:t.a,label:t.a+'띠'}))];
 // 유형 점수는 '나를 기준으로 한 상대 비교'로 펼쳐서 누구에게나 가까운 쪽과 먼 쪽이 보이게 한다
 for(const g of [types.slice(0,10),types.slice(10)]){const m=g.reduce((p,t)=>p+t.score,0)/g.length,sd=Math.sqrt(g.reduce((p,t)=>p+(t.score-m)**2,0)/g.length)||1;g.forEach(t=>{t.score=Math.max(6,Math.min(96,Math.round(53+(t.score-m)/sd*17)));t.zone=t.score>=64?'near':t.score>=42?'mid':'far'})}
 types.sort((a,b)=>b.score-a.score)}
// 조사 고르기: 받침이 있으면 앞, 없으면 뒤
const tail=w=>{const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172&&c%28>0},J=(w,a,b)=>w+(tail(w)?a:b)
let peopleKey='',peopleMemo=[],spotMemo=null;
const personInput=p=>({y:p.y,m:p.m,d:p.d,h:p.h??12,mi:p.mi??0,unknown:p.h==null,cal:p.cal,lon:127});
const people=()=>{const key=JSON.stringify([C.P,C.fav,store.people]);if(key!==peopleKey){peopleKey=key;spotMemo=null;peopleMemo=store.people.map(p=>{const c=S.build(personInput(p));return c.error?null:{...p,c,...S.withPerson(C,c),id:'p'+p.pid}}).filter(Boolean)}return peopleMemo};
// 지도에 놓을 사람들. 관계를 골랐으면 그 사람들끼리만 자리를 잡는다
const shown=()=>people().filter(p=>!group||p.kin===group);
function placePeople(){const P=shown();if(spotMemo?.group===group)return spotMemo;
 const size=Math.max(1.5,3.7-P.length*.04),gap=size*5.2,pts=[...P.map((t,i)=>({t,size,r:radius(t.score),a:2.6+i*2.39996})),...[21.5,32.6,43].map(r=>({r,a:Math.PI/2,fix:1}))];
 for(let n=0;n<160;n++)for(const p of pts){if(p.fix)continue;let f=0;for(const q of pts)if(p!==q){const da=Math.atan2(Math.sin(p.a-q.a),Math.cos(p.a-q.a)),d=Math.hypot(p.r-q.r,(p.r+q.r)/2*da);if(d<gap)f+=(da>=0?1:-1)*(gap-d)/p.r*.18}p.a+=f}
 // 서로의 자리는 그대로 두고 통째로 돌려서, 먼 사람이 좁은 화면의 옆으로 잘리지 않는 각도를 고른다
 const men=pts.filter(p=>!p.fix),names=pts.filter(p=>p.fix),cost=o=>men.reduce((s,p)=>{const x=Math.max(0,Math.abs(Math.cos(p.a+o)*p.r)+size-39);let v=x*x*4;for(const q of names){const da=Math.atan2(Math.sin(p.a+o-q.a),Math.cos(p.a+o-q.a)),d=Math.hypot(p.r-q.r,(p.r+q.r)/2*da),g=size+4;if(d<g)v+=(g-d)**2}return s+v},0);
 let turn=0,low=cost(0);for(let i=1;i<48;i++){const o=i/48*TAU,v=cost(o);if(v<low-1){low=v;turn=o}}for(const p of men)p.a+=turn;
 // 사람들끼리는 뚜렷한 사이만, 한 사람에 세 줄까지 잇는다
 const all=[],deg={};for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const s=(S.withPerson(P[i].c,P[j].c).score+S.withPerson(P[j].c,P[i].c).score)/2;if(s>=64||s<42)all.push([P[i].id,P[j].id,s])}
 const ties=all.sort((a,b)=>Math.abs(b[2]-53)-Math.abs(a[2]-53)).filter(([a,b])=>(deg[a]||0)<3&&(deg[b]||0)<3&&(deg[a]=(deg[a]||0)+1,deg[b]=(deg[b]||0)+1));
 return spotMemo={group,spots:pts.filter(p=>!p.fix),ties}}
function buildGraph(){
 if(group&&!store.people.some(p=>p.kin===group))group='';
 const N=[],L=[],c=C,el=i=>X.EL[i],seed=stage==='seed',link=(a,b,kind,tint,o,w,bend,sig)=>L.push({a,b,kind,tint,o,w,bend,sig});
 // 나와 여덟 글자
 const E=S.S_EL(c.me),plain=!seed&&lens!=='me',mine=headline(c);
 N.push({id:'me',kind:'me',word:'나',label:seed?blank?'':mine:plain?'나':mine,sub:seed?'':lens==='me'?`태어난 날의 글자 ${X.STEM[c.me].h}`:lens==='all'?mine:'',big:1,tint:'e'+E,look:c.me,core:1,size:4.6,home:[0,0,0],pr:200,lens:['all','today','me','time'],seed:1});
 for(const k in c.P)c.P[k].forEach((g,j)=>{if(k==='day'&&!j)return;const e=j?S.B_EL[g]:S.S_EL(g),w=j?X.BR[g]:X.STEM[g],p=k==='day'?[0,-8.6,0]:[posNodes[k][0],j?-4.5:4,posNodes[k][2]];
  N.push({id:`c-${k}-${j}`,kind:'char',word:w.h,serif:1,label:`${w.k} · ${j?w.a:w.img}`,sub:j?X.POS[k].q:'',tint:'e'+e,size:2.2,face:1,home:p,pr:70,lens:['me']});
  link('me',`c-${k}-${j}`,'plain','e'+e,.45,1,k==='year'?j?-.22:.22:.05)});
 for(const k in c.P)if(k!=='day')link(`c-${k}-0`,`c-${k}-1`,'plain','ink',.35,1,0);
 c.inner.forEach(r=>{const id=([k,j])=>k==='day'&&!j?'me':`c-${k}-${j}`,g=X.REL[r.rel].good>0;link(id(r.a),id(r.b),g?'good':'bad',g?'near':'far',.85,1.4,.3)});
 if(seed)return G={nodes:N,links:L};
 // 다섯 힘
 for(let i=0;i<5;i++){const x=i-2,ro=X.ROLE[S.mod(i-E,5)];N.push({id:'e'+i,kind:'el',word:el(i).n,label:ro.n,sub:`${el(i).n} ${Math.round(c.el[i]*100)}%`,tint:'e'+i,look:i*2,size:1.3+Math.sqrt(c.el[i])*3,face:1,home:[x*7.6,18-x*x*.8,0],pr:60,lens:['me'],ring:i===c.rank[0]?.8:0});
  link('e'+i,'e'+(i+1)%5,'good','e'+i,.45,1,.1);link('e'+i,'me','plain','e'+i,.12+c.el[i]*.9,1,.1)}
 // 타고난 별
 const st=Object.keys(c.stars);st.forEach((s,i)=>{const x=i-(st.length-1)/2;N.push({id:'x-'+s,kind:'star',word:X.STAR[s].w,label:X.STAR[s].n,tint:'deco',size:1.6,face:1,home:[x*Math.min(8,32/st.length),-17+x*x*.35,0],pr:40,lens:['me']});
  c.stars[s].forEach(k=>link('x-'+s,`c-${k}-1`,'plain','deco',.3,1,.12))});
 // 내 사람들: 반지름은 점수, 각도는 서로 겹치지 않게. 해를 바꿀 때마다 다시 계산하지 않도록 기억해 둔다
 const {spots,ties}=placePeople();
 // 고르지 않은 관계의 사람들은 목록에 남기되 어느 보기에서도 보이지 않게 한다(lens 가 비어 있음)
 const rest=people().filter(p=>group&&p.kin!==group).map((t,i)=>({t,r:radius(t.score),a:2.6+i*2.39996,size:2,out:1}));
 [...spots,...rest].forEach(({t,r,a,size,out})=>{
  N.push({id:t.id,kind:'person',word:[...t.name].slice(0,3).join(''),label:t.name,sub:`${kinName(t.kin)} · ${t.score}`,tint:t.zone,zone:t.zone,look:t.c.me,size:size*(.9+hash(t.id+'s')*.2),home:[Math.cos(a)*r,size+1.1+hash(t.id+'h')*2.2,Math.sin(a)*r],pr:120,lens:out?[]:['all'],out});
  link(t.id,'me',t.zone==='far'?'bad':t.zone==='near'?'good':'plain',t.zone,{near:.92,mid:.7,far:.8}[t.zone],1.5,.1,1)});
 ties.forEach(([a,b,s])=>link(a,b,s>=64?'good':'bad',s>=64?'near':'far',.3,1,.18));
 // 오늘부터 이레: 앞쪽으로 둥글게 늘어선 일곱 별
 for(let i=0;i<7;i++){const f=day(i),x=i-3,on=i===dayOff,z=zoneKey(f.score);
  N.push({id:'d-'+i,kind:'day',word:String(f.d),label:dayName(i),sub:String(f.score),tint:z,fill:on?1:0,size:on?2.3:1.7,home:[x*5.4,-2,13-x*x*.75],pr:on?90:60,lens:['today']});
  if(i)link('d-'+(i-1),'d-'+i,'chain','ink',.35,1,0);if(on)link('d-'+i,'me',f.score>=64?'good':f.score<42?'bad':'plain',z,.9,1.6,.1)}
 buddies().forEach((p,i)=>{N.push({id:'bud-'+p.id,kind:'buddy',word:[...p.name].slice(0,3).join(''),label:p.name,sub:'함께하면 좋은 사람',tint:'near',look:p.c.me,size:2.3,home:[i?-11:11,8.5,-3],pr:85,lens:['today']});link('bud-'+p.id,'d-'+dayOff,'good','near',.5,1.1,.12)});
 // 10년 흐름과 고른 해
 const f=S.yearFlow(c,year);let yh=[16,-20,0];
 c.luck?.forEach((l,i)=>{const a=.3+i*.72,r=15+i*.7,h=[Math.cos(a)*r,-12.5-i*2.3,Math.sin(a)*r],cur=f.luck===l;if(cur)yh=[Math.cos(a+.2)*(r+6.5),h[1]+2.5,Math.sin(a+.2)*(r+6.5)];
  N.push({id:'l'+i,kind:'luck',word:l.age+'세',label:`${l.from}–${l.to}`,tint:['near','mid','far'][luckLv(l)],fill:cur?1:0,size:cur?2.5:2.05,home:h,pr:cur?75:35,lens:['time']});
  i?link('l'+(i-1),'l'+i,'chain','ink',.6,1.2,0):link('c-month-1','l0','plain','ink',.3,1,0)});
 N.push({id:'year',kind:'year',word:String(year),label:year===thisYear?'올해':year+'년',sub:yearText(f).h,tint:zoneKey(f.score),fill:1,size:2.6,home:yh,pr:90,lens:['time']});
 link('year','me','good','ink',.5,1.2,.1);if(f.luck)link('year','l'+f.luck.i,'plain','ink',.6,1,0);
 f.links.forEach(r=>{const g=X.REL[r.rel].good>0,[k,j]=r.at;link('year',k==='day'&&!j?'me':`c-${k}-${j}`,g?'good':'bad',g?'near':'far',.75,1.4,.14)});
 return G={nodes:N,links:L}}
/* ---------- 오늘 ---------- */
const WD='일월화수목금토',dateOf=i=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate()+i)};
const day=i=>{const t=dateOf(i);return S.dayFlow(C,t.getFullYear(),t.getMonth()+1,t.getDate())};
// 같은 기운의 날이 열흘마다 돌아와도 글은 스무 날 동안 겹치지 않게 두 벌을 번갈아 쓴다
const dayText=f=>Math.floor(f.no/10)%2?T.DAY2[f.tg]:X.DAY[f.tg],seedOf=()=>Math.floor(hash(JSON.stringify(C.P))*9973);
const dayName=i=>i===0?'오늘':i===1?'내일':WD[dateOf(i).getDay()]+'요일';
const buddies=()=>{const f=day(dayOff);return people().map(p=>({...p,v:S.dayWith(f,p.score,p.c.P.day[1])})).filter(p=>p.v>=36).sort((a,b)=>b.v-a.v).slice(0,2)};
// 10년 흐름의 세기. 별 색과 풀이가 같은 기준을 쓴다
const luckLv=l=>{const v=C.fav[S.S_EL(l.s)]+C.fav[S.B_EL[l.b]];return v>.5?0:v<-.5?2:1};
const zoneKey=s=>s>=64?'near':s>=42?'mid':'far',zoneOf=s=>X.ZONE[zoneKey(s)];
// 배경은 태어난 순간의 실제 하늘. 시각을 모르면 그날 밤 아홉 시로 본다
const push=()=>{buildGraph();if(scene){const {solar:o,input:i,unknown:u}=C;scene.setGraph(G);scene.birth(Date.UTC(o.y,o.m-1,o.d,(u?21:i.h)-9,u?0:i.mi)/864e5+2440587.5,i.lon??127)}};

/* ---------- 패널 조각 ---------- */
const nd=id=>G.nodes.find(n=>n.id===id),orb=(look,id,px)=>scene.portrait(look,id,px,store.sky==='day'?1:0);
const chip=id=>{const n=nd(id);return n?`<button type="button" data-go="${id}">${esc(n.label)}</button>`:''};
const row=(id,h,em,right,han)=>{const n=nd(id);return `<button type="button" class="row" data-go="${id}">${n.look!=null&&scene?`<img class="orb" src="${orb(n.look,id.replace('bud-',''),96)}" alt="">`:`<span class="dot${n.serif?' h':''}" style="color:var(--${n.tint})"><b>${esc(n.word)}</b></span>`}<span>${esc(h)}<em>${esc(em)}</em></span><strong>${esc(right??'')||ic('go')}</strong></button>`};
const foot='<p class="mute small foot">사주는 오래된 해석 전통이고, 점수는 그 규칙을 숫자로 옮긴 거예요. 사람을 재는 잣대보다 이야깃거리로 써 주세요.</p>';
// '나를·나와'로 시작하는 말은 '나에게'를 겹쳐 쓰지 않고, 상대 쪽에서 말할 때는 이름으로 바꾼다
const toMe=w=>/^나[를와] /.test(w)?w:'나에게는 '+w,toYou=(o,w)=>/^나[를와] /.test(w)?`나는 ${w[1]==='를'?J(o,'을','를'):J(o,'과','와')}${w.slice(2)}`:`${o}에게 나는 ${w}`;
function reason(r,name){const o=name?esc(name):'이 사람';let t,e='';
 if(r.k==='tg'){t=toMe(X.TG[r.tg].who);e=`${X.TG[r.tg].why} · ${X.TG[r.tg].k}`}
 else if(r.k==='tgback'){t=toYou(o,X.TG[r.tg].who);e=X.TG[r.tg].k}
 else if(r.k==='fav'){t=r.v>0?`나에게 필요한 ${X.EL[r.e].n} 기운`:`나에게 부담이 되는 ${X.EL[r.e].n} 기운`;e=X.EL[r.e].mean}
 else if(r.k==='give'||r.k==='giveback'){const me=r.k==='give';t=me?(r.v>0?'내 빈 곳을 채워 줘요':'내 치우친 곳을 더 키워요'):(r.v>0?`내가 ${o}의 빈 곳을 채워 줘요`:`내가 ${o}의 치우친 곳을 키워요`);e=`${X.EL[r.e].n} 기운 · ${X.EL[r.e].mean}`}
 else if(r.k==='nobleback'){t=`내가 ${o}의 도와주는 인연`;e='천을귀인'}
 else{const x=X.REL[r.k];t=x.n+(r.at?` · ${X.WHERE[r.at]}`:'');e=`${x.d} · ${x.k}`}
 const w=Math.min(50,Math.abs(r.v)*2.7),pt=Math.round(Math.abs(r.v)),up=r.v>0;
 return `<div class="why"><div>${t}<em>${e}</em></div><div class="bar" role="img" aria-label="${up?'더하기':'빼기'} ${pt}점"><b>${up?'+':'−'}${pt}</b><span><i class="${up?'up':'dn'}" style="width:${w}%"></i></span></div></div>`}
const ICON={go:'<path d="M8 5l5 5-5 5"/>',back:'<path d="M12 5l-5 5 5 5"/>',edit:'<path d="M4 16l1-4 8-8 3 3-8 8z"/>',plus:'<path d="M10 4v12M4 10h12"/>',down:'<path d="M10 4v11M5 10l5 5 5-5"/>'},ic=k=>`<svg class="ic" viewBox="0 0 20 20" aria-hidden="true">${ICON[k]}</svg>`;
// 점수 고리: 아래가 열린 270도 눈금. 42와 64에서 구역이 바뀐다
const ring=(v,c,unit='')=>{const r=42,L=2*Math.PI*r,A=.75*L,at=(p,q)=>{const a=(135+270*p/100)*Math.PI/180;return `${(50+q*Math.cos(a)).toFixed(2)} ${(50+q*Math.sin(a)).toFixed(2)}`},[ex,ey]=at(v,r).split(' ');
 return `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${v}${unit||'점'}"><g fill="none" stroke-linecap="round" stroke-width="5"><circle cx="50" cy="50" r="${r}" stroke="var(--track)" stroke-dasharray="${A} ${L}" transform="rotate(135 50 50)"/><circle class="arc" cx="50" cy="50" r="${r}" stroke="${c}" stroke-dasharray="${A*v/100} ${L}" transform="rotate(135 50 50)"/></g>${unit?'':[42,64].map(p=>`<path d="M${at(p,33)}L${at(p,36.5)}" stroke="var(--wire)" stroke-width="1.5"/>`).join('')}<circle cx="${ex}" cy="${ey}" r="5.5" fill="${c}" stroke="var(--pan)" stroke-width="2.5"/><text x="50" y="${unit?59:60}" text-anchor="middle" font-size="${unit?24:29}">${v}${unit}</text></svg>`};
// 그림을 두른 점수 고리. 숫자는 고리가 열린 아래쪽에 앉는다
const medal=(v,c,pic)=>{const r=46,L=2*Math.PI*r,A=.75*L,a=(135+2.7*v)*Math.PI/180,arc=(q,k,w)=>`<circle${k} cx="50" cy="50" r="${r}" stroke="${q}" stroke-dasharray="${w} ${L}" transform="rotate(135 50 50)"/>`;
 return `<div class="medal" role="img" aria-label="${v}점">${pic}<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="4">${arc('var(--track)','',A)}${arc(c,' class="arc"',A*v/100)}</g><circle cx="${(50+r*Math.cos(a)).toFixed(2)}" cy="${(50+r*Math.sin(a)).toFixed(2)}" r="4.6" fill="${c}" stroke="var(--pan)" stroke-width="2"/></svg><b>${v}</b></div>`};
const pill=(c,t)=>`<span class="pill"><i style="background:${c}"></i>${t}</span>`;
const hero=(v,c,h,top,tag,unit,pic,title)=>`<div class="hero${pic?' pic':''}">${pic?medal(v,c,pic):ring(v,c,unit)}<div>${top?`<span class="mute">${top}</span>`:''}<h2>${h}</h2>${title?`<strong class="ttl">${title}</strong>`:''}${tag?pill(c,tag):''}</div></div>`;
// 별자리 선 그래프: 칸마다 별 하나, 가장 높은 별과 고른 별에만 숫자를 붙인다
const chain=(A,cls='')=>{const n=A.length,y=v=>Math.max(4,Math.min(96,(v-8)/86*100)),hi=A.reduce((p,a,i)=>a.v>A[p].v?i:p,0),line=A.map((a,i)=>`${i?'L':'M'}${i*10+5} ${(100-y(a.v)).toFixed(1)}`).join('');
 return `<div class="chain ${cls}" style="--n:${n}"><svg viewBox="0 0 ${n*10} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${line}L${n*10-5} 100L5 100Z" fill="var(--ink)" opacity=".06"/><path d="${line}" fill="none" stroke="var(--wire)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>${A.map((a,i)=>`<button type="button" ${a.attr} aria-pressed="${!!a.on}" aria-label="${a.say} ${a.v}점"${i===hi?' class="hi"':''}><span>${a.top}</span><i><u style="bottom:${y(a.v)}%;background:${zoneOf(a.v).c}"></u><em style="bottom:${y(a.v)}%">${a.v}</em></i><b>${a.bot}</b></button>`).join('')}</div>`};
const key=`<div class="key">${[['near','순풍'],['mid','잔잔함'],['far','맞바람']].map(([z,t])=>`<span><i style="background:${X.ZONE[z].c}"></i>${t}</span>`).join('')}</div>`;
// 다섯 힘 오각형: 서로 낳아 주는 순서대로 놓는다
const penta=(o)=>{const m=Math.max(.4,Math.ceil(Math.max(...C.el,...(o?.c.el||[]))*10)/10),pt=(i,q)=>{const a=(-90+i*72)*Math.PI/180;return [150+q*Math.cos(a),128+q*Math.sin(a)]},P=q=>[0,1,2,3,4].map(i=>pt(i,q).map(n=>n.toFixed(1)).join(' ')).join('L'),R=88;
 return `<svg class="penta" viewBox="0 0 300 246" role="img" aria-label="${o?'나 ':''}${C.el.map((v,i)=>`${X.EL[i].n} ${Math.round(v*100)}%`).join(', ')}${o?`. ${esc(o.name)} ${o.c.el.map((v,i)=>`${X.EL[i].n} ${Math.round(v*100)}%`).join(', ')}`:''}"><g fill="none" stroke="var(--track)">${[1,.5].map(k=>`<path d="M${P(R*k)}Z"/>`).join('')}${[0,1,2,3,4].map(i=>`<path d="M150 128L${pt(i,R).join(' ')}"/>`).join('')}</g><path d="M${[0,1,2,3,4].map(i=>pt(i,Math.max(.02,C.el[i]/m)*R).map(n=>n.toFixed(1)).join(' ')).join('L')}Z" fill="var(--ink)" fill-opacity=".1" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>${o?`<path d="M${[0,1,2,3,4].map(i=>pt(i,Math.max(.02,o.c.el[i]/m)*R).map(n=>n.toFixed(1)).join(' ')).join('L')}Z" fill="var(--e4)" fill-opacity=".12" stroke="var(--e4)" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>`:''}${C.el.map((v,i)=>{const [x,y]=pt(i,Math.max(.02,v/m)*R),[a,b]=pt(i,R+22);return `${o?'':`<circle cx="${x}" cy="${y}" r="6" fill="${X.EL[i].c}" stroke="var(--pan)" stroke-width="2"/>`}<text x="${a}" y="${b+5}" text-anchor="middle">${X.EL[i].n}</text>`}).join('')}<text class="sm" x="154" y="${128-R+14}">${Math.round(m*100)}%</text></svg>`};
const linked=id=>{const s=new Set();G.links.forEach(l=>{if(l.a===id)s.add(l.b);if(l.b===id)s.add(l.a)});s.delete('me');return s.size?`<h3>이어진 것들</h3><div class="chips">${[...s].slice(0,12).map(chip).join('')}</div>`:''};
const fixes=R=>[...new Set(R.filter(r=>r.v<0&&X.FIX[r.k]).map(r=>X.FIX[r.k]))].slice(0,2);

// 긴 글에서 원하는 곳으로 바로 가는 단추. 글 위의 머리줄(#head)에 놓여 함께 따라온다
let NAV=[];const jump=A=>{NAV=A;return ''};
const VIEWS={
today(){const f=day(dayOff),D=dayText(f),n=f.no+seedOf(),at=(A,k=0,m=1)=>A[(n*m+k)%A.length],lv=v=>v>=64?0:v>=42?1:2,B2=buddies();
 const names=B2.map(p=>`<button type="button" data-go="${p.id}">${esc(p.name)}</button>`).join(''),w=dayOff?'이날':'오늘';
 // 그날 넘치는 기운은 빼고, 나에게 필요한 기운 가운데서 오늘의 열쇠를 고른다
 const se=S.S_EL(f.s),be=S.B_EL[f.b],ke=[0,1,2,3,4].map(e=>({e,v:C.fav[e]-(e===se)*.8-(e===be)*.8+(e===(se+1)%5)*.5})).sort((a,b)=>b.v-a.v)[0].e,K=T.KEY[ke],col=at(K.color),rel={};
 f.links.forEach(r=>(rel[r.rel]??=[]).includes(r.at[0])||rel[r.rel].push(r.at[0]));
 return `${dayHead(f,dateOf(dayOff))}<p>${D.d} ${at(T.MOOD[lv(f.score)])}</p><p>${D.more}</p><p>${T.UNDER[f.tgb][Math.floor(f.no/12)%2]}</p><h3>이레의 흐름</h3>
 ${chain([0,1,2,3,4,5,6].map(i=>{const g=day(i);return {v:g.score,top:i?WD[dateOf(i).getDay()]:'오늘',bot:g.d,attr:`data-day="${i}"`,on:i===dayOff,say:dayName(i)}}))}
 ${key}<h3>나누어 보면</h3><div class="doms">${X.DOM.map((o,i)=>{const v=f.dom[i],l=lv(v),A=[...o.t[l],...T.DOM[i][l][0]],B=[...T.DOM[i][l][1],o.a[l]];return `<div><b>${o.n}</b><div class="meter" role="img" aria-label="${v}점"><i style="width:${v}%;background:${zoneOf(v).c}"></i></div><strong>${v}</strong><p>${at(A,i)} ${at(B,i*2,3)}</p></div>`}).join('')}</div>
 <div class="who"><div class="near"><h3>하면 좋은 일</h3><p>${D.yes}</p></div><div class="far"><h3>아껴 둘 일</h3><p>${D.no}</p></div></div>
 <h3>하루를 이렇게 써 보세요</h3><dl>${['아침','낮','저녁'].map((h,i)=>{const v=f.parts[i],l=v>=2.5?0:v>-1.5?1:2;return `<dt class="part"><i style="background:${[X.ZONE.near,X.ZONE.mid,X.ZONE.far][l].c}"></i>${h}<em>${['힘이 실려요','무난해요','쉬어 가요'][l]}</em></dt><dd>${at(T.PLAN[i][l],i)}</dd>`}).join('')}<dt>가장 잘 풀리는 시간</dt><dd>${X.HOUR[f.best]}까지</dd><dt>잠시 쉬면 좋은 시간</dt><dd>${X.HOUR[f.worst]}까지</dd></dl>
 <h3>${w}의 열쇠</h3><div class="keys"><div><em>색</em><b><span class="sw" style="background:${col[1]}"></span>${col[0]}</b></div><div><em>숫자</em><b>${K.num}</b></div><div><em>방향</em><b>${K.dir}</b></div><div><em>먹을거리</em><b>${at(K.food)}</b></div></div>
 <h3>${w} 함께하면 좋은 사람</h3>${names?`<div class="chips">${names}</div>`:`<p>${pals(f).br.label}인 사람이나 ${J(pals(f).stem.label,'과','와')} 호흡이 잘 맞아요.${store.people.length?'':' 아는 사람을 추가하면 이름으로 알려 드려요.'}</p>`}
 <div class="note"><b>작은 실천</b><br>${at(T.DO)}</div>
 ${f.links.length?`<h3>왜 이런 날인가요</h3>${Object.entries(rel).slice(0,4).map(([k,P])=>`<div class="why" style="grid-template-columns:1fr"><div><span class="${X.REL[k].good>0?'t-near':'t-far'}">${X.REL[k].n}</span> · ${P.map(p=>X.POS[p].n).join(', ')} 자리<em>${at(T.REL[k])}</em></div></div>`).join('')}`:''}
 <p class="line">${at(T.LINE)}</p><p class="mute small">이날의 글자는 ${X.STEM[f.s].k}${X.BR[f.b].k}(${X.STEM[f.s].h}${X.BR[f.b].h})이고, 내 여덟 글자와 견주어 계산했어요.</p>`},
me(){const ks=['hour','day','month','year'],cell=(k,j)=>{if(!C.P[k])return '<div class="un">모름</div>';const g=C.P[k][j],w=j?X.BR[g]:X.STEM[g],e=X.EL[j?S.B_EL[g]:S.S_EL(g)];return `<button type="button" data-go="${k==='day'&&!j?'me':`c-${k}-${j}`}"><b style="color:${e.c}">${w.h}</b>${w.k}<br>${j?w.a:w.img}</button>`};
 const st=Object.keys(C.stars),pw={strong:'스스로 타오르는 편',weak:'채워 주면 빛나는 편',even:'균형이 잡힌 편'}[C.power],E=S.S_EL(C.me),P=C.P,tb=k=>S.tenGod(C.me,S.MAIN[P[k][1]]),i60=[...Array(60).keys()].find(i=>i%10===P.day[0]&&i%12===P.day[1]),mv=C.el[(E+2)%5],mi=mv>=.26?0:mv>=.12?1:2,db=X.BR[P.day[1]];
 const inn=[];C.inner.forEach(r=>{if(F.INNER[r.rel]&&inn.length<3&&!inn.some(x=>x.rel===r.rel))inn.push(r)});
 const s=X.STEM[C.me],up=X.EL[C.rank[0]];
 // 여덟 글자에서 가장 두드러진 역할
 const w10=Array(10).fill(0);for(const k in P)if(P[k]){if(k!=='day')w10[S.tenGod(C.me,P[k][0])]+=1;w10[tb(k)]+=k==='month'?1.6:1}
 const top=w10.indexOf(Math.max(...w10)),pl=['strong','even','weak'].indexOf(C.power),sd=seedOf(),season=Math.floor(S.mod(P.month[1]-2,12)/3),small=S.mod([0,1,2,3,4].sort((a,b)=>C.el[a]-C.el[b])[0]-E,5);
 return `<h2>${headline(C)}</h2>${art(C,'wide banner')}${jump([['j1','성격'],['j2','관계'],['j3','일과 돈'],['j4','기운'],['j5','시간']])}<p id="j1"><b>${s.t}.</b> ${s.d}</p><p><b>${X.STEM[P.day[0]].k}${db.k}날에 태어난 사람.</b> ${F.DAY60[i60]}</p><p>${F.CLIMATE[C.me][season]}</p><h3>여덟 글자</h3><div class="grid">${ks.map(k=>`<span>${X.POS[k].n}</span>`).join('')}${ks.map(k=>cell(k,0)).join('')}${ks.map(k=>cell(k,1)).join('')}</div>
 <p class="mute small">${C.solar.y}년 ${C.solar.m}월 ${C.solar.d}일 양력${C.unknown?', 시각 모름':C.input.lon!=null?`, 태어난 곳의 태양시 ${String(C.solarMin/60|0).padStart(2,'0')}:${String(C.solarMin%60).padStart(2,'0')} 기준`:''}</p>
 <p><b>강점</b> ${s.s}<br><b>그림자</b> ${s.sh}</p><div class="note"><b>${pw}</b><br>${F.POW[C.power][E]}</div>
 <h3>처음 만난 사람이 보는 나</h3><p>${F.FACE[S.tenGod(C.me,P.month[0])]} ${X.BR[P.month[1]].season}</p><dl><dt>작지만 확실한 행복</dt><dd>${F.JOY[P.day[1]]}</dd></dl>
 <h3 id="j2">사람들 사이에서</h3><p>${s.rel}</p><p><b>가까운 사람 앞에서는 ${db.t}</b>${tail(db.t)?'이에요':'예요'}. ${F.NEAR[P.day[1]]}</p><h3>사랑할 때</h3><p>${F.LOVE[tb('day')]}</p><h3>다툴 때</h3><p>${F.FIGHT[C.me]}</p>
 ${inn.length?`<h3>내 안에서 만나는 기운</h3>${inn.map(r=>`<p><b>${[...new Set([r.a[0],r.b[0]])].map(k=>X.POS[k].n).join('과 ').replace('뿌리과','뿌리와')} 사이, ${X.REL[r.rel].n}.</b> ${F.INNER[r.rel]}</p>`).join('')}`:''}
 <h3 id="j3">타고난 재능</h3><p>${F.TALENT[top]}</p><h3>일할 때</h3><p>${s.job}</p><p>${F.WORK[tb('month')]}</p><h3>배울 때</h3><p>${F.STUDY[C.me]}</p><h3>돈을 다룰 때</h3><p>${F.MONEY[C.power][mi]}</p>
 <h3 id="j4">다섯 가지 힘</h3>${penta()}<p><b>${up.n} 기운이 나를 살려요.</b> ${up.mean}이 더해지면 균형이 잡혀요. ${J(up.fill,'을','를')} 늘려 보세요. 어울리는 색은 ${J(up.color,'이에요','예요')}.</p>${(()=>{const o=[0,1,2,3,4].sort((a,b)=>C.el[b]-C.el[a]),r=e=>X.ROLE[S.mod(e-S.S_EL(C.me),5)];return `<p><b>가장 큰 힘은 ${r(o[0]).n}.</b> ${r(o[0]).hi}</p><p><b>가장 작은 힘은 ${r(o[4]).n}.</b> ${r(o[4]).lo}</p>`})()}${[0,1,2,3,4].map(r=>S.mod(S.S_EL(C.me)+r,5)).map((e,r)=>row('e'+e,X.ROLE[r].n,X.ROLE[r].q,Math.round(C.el[e]*100)+'%')).join('')}
 <div class="note"><b>키우면 좋은 힘, ${X.ROLE[small].n}</b><br>${F.GROW[small][pl]}</div><h3>나를 살리는 공간</h3><p>${F.PLACE[C.rank[0]][sd%3]}</p><h3>마음이 지칠 때</h3><p>${s.rest}</p>
 <h3>타고난 별</h3>${st.length?st.map(s=>row('x-'+s,X.STAR[s].n,`${X.STAR[s].k} · ${C.stars[s].map(k=>X.POS[k].n+' 자리').join(', ')}`)).join(''):'<p class="mute">두드러진 별이 없어요. 튀는 기운 없이 고른 사주라는 뜻이에요.</p>'}${C.nearTerm?'<p class="note small">태어난 때가 절기가 바뀌는 경계에 가까워요. 출생 기록의 시각이 조금만 달라도 달의 글자가 바뀔 수 있어요.</p>':''}
 <h3 id="j5">어린 시절과 바탕</h3><p><b>${X.BR[P.year[1]].a}띠로 태어난 바탕.</b> ${F.ZOD[P.year[1]]} ${F.ROOT[tb('year')]}</p>
 ${P.hour?`<h3>나이 들수록</h3><p><b>태어난 시간의 분위기.</b> ${F.HOUR[P.hour[1]]}</p><p>${F.LATE[tb('hour')]}</p>`:''}
 <p class="line">${F.MOTTO[C.me][pl]}</p><button type="button" class="plain" data-prof>내 프로필</button>${foot}`},
time(){return `<h2>해마다의 흐름</h2>${jump([['yv','한 해'],['j6','앞으로 10년'],...(C.luck?[['j7','큰 흐름']]:[])])}<p class="mute">그래프를 손가락으로 밀어 보세요. 작은 점은 한 해, 선은 앞뒤 해를 이은 흐름이에요.</p>${flow(168)}${key}<div id="yv">${yearView()}</div>
 <h3 id="j6">앞으로 10년</h3>${(()=>{const a=[...Array(10)].map((_,i)=>S.yearFlow(C,thisYear+i)).sort((p,q)=>q.score-p.score),b=(f,t)=>`<button type="button" class="row" data-yr="${f.yr}"><span class="dot" style="color:${zoneOf(f.score).c}"><b>${f.yr}</b></span><span>${yearText(f).h}<em>${t[f.tg]}</em></span><strong>${f.score}</strong></button>`;return `${chain([...Array(10)].map((_,i)=>{const f=S.yearFlow(C,thisYear+i);return {v:f.score,top:i?'':'올해',bot:String(f.yr).slice(2),attr:`data-yr="${f.yr}"`,on:f.yr===year,say:f.yr+'년'}}),'ten')}`+a.slice(0,3).map(f=>b(f,W.UP)).join('')+a.slice(-2).map(f=>b(f,W.DOWN)).join('')})()}
 ${C.luck?`<h3 id="j7">10년마다 바뀌는 큰 흐름</h3>${(()=>{const q=[[0,29],[30,54],[55,85]].map(([a,b])=>{let v=0;for(let i=a;i<=b;i++)v+=S.yearFlow(C,C.solar.y+i).score;return v/(b-a+1)}),hi=Math.max(...q),g=W.SHAPE[hi-Math.min(...q)<4?3:q.indexOf(hi)];return `<p><b>${g[0]}</b> ${g[1]}</p>`})()}${C.luck.map((l,i)=>row('l'+i,`${l.age}세부터 · ${l.from}–${l.to}`,X.TG[S.tenGod(C.me,l.s)].yr.replace(/해$/,'시기'))).join('')}`:''}`}
};
const dayHead=(f,t)=>hero(f.score,zoneOf(f.score).c,dayText(f).h,`${t.getMonth()+1}월 ${t.getDate()}일 ${WD[t.getDay()]}요일`,mood(f.score));
const mood=s=>s>=64?'순풍':s>=42?'잔잔함':'맞바람';
// 같은 기운의 해가 열 해마다 돌아와도 글은 스무 해 동안 겹치지 않게 두 벌을 번갈아 쓴다
const yearText=(f)=>{const t=X.TG[f.tg],o=Math.floor((f.yr-C.solar.y)/10)%2?W.YEAR2[f.tg]:{h:t.yr,d:`${t.yd} ${t.yd2}`};return f.yr<thisYear&&f.yr-C.solar.y<10?{h:o.h,d:W.KID[f.tg]}:o};
const lvOf=v=>v>=64?0:v>=42?1:2,ageBand=a=>a<10?0:a<20?1:a<35?2:a<50?3:a<65?4:5;
function yearView(){const f=S.yearFlow(C,year),col=zoneOf(f.score).c,Q=yearText(f),n=year+seedOf(),at=(A,k=0,m=1)=>A[(n*m+k)%A.length],l=lvOf(f.score),age=year-C.solar.y,past=year<thisYear,kid=age<10,grown=age>=20;
 // 나이대 이야기는 그 해의 기운으로 고르되, 앞선 세 해에 쓴 글은 건너뛴다
 const seen=[];for(let y=0;y<=age;y++){const e=S.yearFlow(C,C.solar.y+y).tg>>1;let k=0;while(seen.slice(-3).includes((e+k)%5))k++;seen.push((e+k)%5)}
 const ap=seen[age],rel={};
 f.links.forEach(r=>(rel[r.rel]??=[]).includes(r.at[0])||rel[r.rel].push(r.at[0]));
 const alt=Math.floor(age/10)%2,w1=W.WORD[f.tg][alt],w2=W.WORD[f.tgb][f.tgb===f.tg?1-alt:alt],words=`‘${w1}’${tail(w1)?'과':'와'} ‘${w2}’`;
 const ms=!past&&grown?S.months(C,year,f.score):[],mi=!ms.length?0:mon??(year===thisYear&&new Date().getMonth()>0?new Date().getMonth()-1:ms.reduce((p,x,i)=>x.score>ms[p].score?i:p,0)),mt=i=>W.MONTH[ms[i].tg][(year+(i>9?1:0))%3];
 const zod=types.filter(t=>t.br!=null&&t.zone!=='far').map(t=>({t,v:t.score*.5+({yukhap:22,samhap:16,chung:-20,wonjin:-14,hyeong:-8,hae:-8}[S.branchRel(f.b,t.br)]||0)})).sort((a,b)=>b.v-a.v);
 const doms=kid?[]:X.DOM.map((o,i)=>({o,i})).filter(({i})=>grown?!(i===1&&age>=65):i===0||i===3);
 return `<div class="yr"><strong>${year}</strong><span>만 ${age}세</span>${pill(col,`${mood(f.score)} ${f.score}`)}</div><p class="mute" style="margin:10px 0 0">이 해의 낱말은 ${words}</p><p style="margin-top:8px"><b>${Q.h}.</b> ${Q.d}</p><p>${kid?'':`${W.BRIDGE[f.tg][Math.floor((age)/10)%2]} `}${at((past?W.PAST:W.WIND)[l])}</p><p><b>${W.HUE[f.s>>1]} ${X.BR[f.b].a}의 해.</b> ${W.ANIMAL[f.b]}</p>${kid&&!past?'':`<p>${W.AGE[ageBand(age)][ap]}</p>`}
 ${doms.length?`<h3>${past?'그 무렵의 기운':'나누어 보면'}</h3><dl>${doms.map(({o,i})=>`<dt>${o.n}</dt><dd>${W.DOM[f.tg][i]}${past?'':' '+at(W.TIP[i][l],i)}</dd>`).join('')}</dl>`:''}
 ${!past&&grown?`<h3>계절 따라</h3><dl>${['봄','여름','가을','겨울'].map((h,i)=>{const v=S.seasons(C,year)[i],q=v>=.4?0:v>-.4?1:2;return `<dt class="part"><i style="background:${[X.ZONE.near,X.ZONE.mid,X.ZONE.far][q].c}"></i>${h}<em>${['힘이 실려요','무난해요','쉬어 가요'][q]}</em></dt><dd>${at(W.SEASON[i][q],i)}</dd>`}).join('')}</dl><p class="half">${W.HALF[f.tgb][Math.floor(year/12)%2]}</p><h3>다달이 보면</h3>${chain(ms.map((x,i)=>({v:x.score,top:'',bot:x.m,attr:`data-mo="${i}"`,on:i===mi,say:x.m+'월'})),'ten mon')}<p class="half"><b>${ms[mi].m}월.</b> ${mt(mi)}</p>
 <h3>이 해에 해 볼 만한 일</h3><ul class="do"><li>${W.TODO[f.tg][alt*2]}</li><li>${W.TODO[f.tg][alt*2+1]}</li><li>${W.TODO[f.tgb===f.tg?(f.tg+4)%10:f.tgb][(alt*2+2)%4]}</li></ul><dl><dt>이 해에 힘이 되는 띠</dt><dd>${zod[0].t.label}, ${zod[1].t.label}</dd><dt>스스로 물어보기</dt><dd>${at(W.QUESTION)}</dd></dl>`:''}
 ${f.links.length?`<h3>이 해에 움직이는 자리</h3>${Object.entries(rel).map(([k,P])=>`<div class="why" style="grid-template-columns:1fr"><div><span class="${X.REL[k].good>0?'t-near':'t-far'}">${X.REL[k].n}</span> · ${P.map(p=>X.POS[p].n).join(', ')} 자리${past?'':`<em>${at(W.REL[k])}</em>`}</div></div>`).join('')}`:''}
 ${past||year>thisYear&&grown?`<div class="note"><b>${past?'떠올려 보기':'미리 준비하기'}</b><br>${at(past?kid?W.LOOKKID:W.LOOK:W.READY)}</div>`:''}`}
const FX=18,flow=h=>`<div class="flow"><svg id="flow" data-h="${h}" style="height:${h}px" aria-hidden="true"></svg><input type="range" id="yr" min="${C.solar.y}" max="${C.solar.y+90}" value="${year}" aria-label="연도"></div>`;
function drawFlow(){const v=$('flow');if(!v)return;const w=v.clientWidth,h=+v.dataset.h,bt=h-24,y0=C.solar.y,n=91,x=i=>FX+i/(n-1)*(w-2*FX),p=[...Array(n)].map((_,i)=>S.yearFlow(C,y0+i).score);
 const sm=p.map((_,i)=>{let s=0,k=0;for(let j=-2;j<=2;j++)if(p[i+j]!=null){const q=3-Math.abs(j);s+=p[i+j]*q;k+=q}return s/k}),Y=s=>bt-4-(Math.max(4,Math.min(98,s))-4)/94*(bt-24),line=sm.map((s,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${Y(s).toFixed(1)}`).join(''),ci=year-y0,ti=thisYear-y0,cx=x(ci),px=Math.max(24,Math.min(w-24,cx)),cur=(C.luck||[]).find(l=>year>=l.from&&year<l.from+10),X2=l=>x(Math.min(n-1,l.from-y0+10)),near=(a,b)=>Math.abs(a-b)<46;
 const stops=[[0,'var(--near)'],[.33,'var(--near)'],[.42,'var(--mid)'],[.52,'var(--mid)'],[.62,'var(--far)'],[1,'var(--far)']].map(([o,c])=>`<stop offset="${o}" stop-color="${c}"/>`).join('');
 v.innerHTML=`<defs><linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${Y(100)}" y2="${Y(0)}">${stops}</linearGradient></defs>
 ${cur?`<rect x="${x(cur.from-y0)}" y="4" width="${Math.max(0,X2(cur)-x(cur.from-y0))}" height="${bt-4}" rx="6" fill="var(--ink)" opacity=".07"/>`:''}
 <g stroke="var(--track)"><path d="M${FX} ${Y(64)}H${w-FX}M${FX} ${Y(42)}H${w-FX}"/><path d="M${FX} ${bt}H${w-FX}" stroke="var(--wire)"/></g>
 <path d="${line}L${x(n-1)} ${bt}L${x(0)} ${bt}Z" fill="var(--ink)" opacity=".05"/>${p.map((s,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${Y(s).toFixed(1)}" r="1.3" fill="var(--wire)"/>`).join('')}<path d="${line}" fill="none" stroke="url(#fg)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
 ${[10,30,50,70,90].filter(a=>!near(x(a),px)).map(a=>`<text x="${x(a)}" y="${h-7}" text-anchor="middle">${a}세</text>`).join('')}
 ${ti>=0&&ti<n&&ti!==ci?`<circle cx="${x(ti)}" cy="${Y(p[ti])}" r="4" fill="var(--pan)" stroke="var(--wire)" stroke-width="2"/>${near(x(ti),cx)?'':`<text x="${x(ti)}" y="11" text-anchor="middle">올해</text>`}`:''}
 <path d="M${cx} 4V${bt}" stroke="var(--ink)"/><circle cx="${cx}" cy="${Y(p[ci])}" r="6.5" fill="${zoneOf(p[ci]).c}" stroke="var(--pan)" stroke-width="2.5"/>
 <rect x="${px-24}" y="${h-23}" width="48" height="23" rx="11.5" fill="var(--ink)"/><text class="on" x="${px}" y="${h-7}" text-anchor="middle">${year}</text>`}

/* ---------- 노드 상세 ---------- */
function detail(id){const n=nd(id);if(!n)return '';const k=n.kind;
 if(k==='me'){const s=X.STEM[C.me];return `<h2>${headline(C)}</h2>${art(C,'wide banner')}<p><b>${s.t}.</b> ${s.d}</p><p>${F.DAY60[[...Array(60).keys()].find(i=>i%10===C.P.day[0]&&i%12===C.P.day[1])]}</p><dl><dt>강점</dt><dd>${s.s}</dd><dt>그림자</dt><dd>${s.sh}</dd><dt>남들이 보는 나</dt><dd>${s.spot}</dd></dl><p class="mute small" style="margin-top:14px">태어난 날의 글자 ${s.k}(${s.h})${tail(s.k)?'이':'가'} 사주에서 ‘나’를 뜻해요.</p>${linked(id)}`}
 if(k==='char'){const [,p,j]=id.split('-'),g=C.P[p][j],w=+j?X.BR[g]:X.STEM[g],e=X.EL[+j?S.B_EL[g]:S.S_EL(g)],tg=X.TG[S.tenGod(C.me,+j?S.MAIN[g]:g)],pos=X.POS[p];
  const R=C.inner.filter(r=>[r.a,r.b].some(([a,b])=>a===p&&b===+j));
  return `<h2>${pos.n} 자리의 ${+j?w.a:w.img}</h2><p class="mute">${pos.q}의 글자 ${w.k}(${w.h}) · ${e.n} 기운</p><p>이 자리는 ${J(pos.d,'을','를')} 보여 줘요. ${pos.more}</p>${+j?`<p>${w.d}</p>`:''}<div class="note">여기에 <b>‘${tg.yr.replace(/ 해$/,'')}’</b> 기운(${tg.k})이 놓였어요. ${+j?w.t+'의 결이 묻어나요.':w.t+'의 모습이 드러나요.'}</div>
  ${R.length?`<h3>다른 글자와의 사이</h3>${R.map(r=>{const o=r.a[0]===p&&r.a[1]===+j?r.b:r.a,x=X.REL[r.rel];return `<div class="why" style="grid-template-columns:1fr"><div><span class="${x.good>0?'t-near':'t-far'}">${x.n}</span> · ${X.POS[o[0]].n} 자리와<em>${x.d} · ${x.k}</em></div></div>`}).join('')}`:''}${linked(id)}`}
 if(k==='el'){const i=+id[1],e=X.EL[i],v=C.el[i],ro=X.ROLE[S.mod(i-S.S_EL(C.me),5)],lv=v>=.28?'hi':v>=.12?'mid':'lo',f=C.fav[i];
  return `${hero(Math.round(v*100),e.c,`${e.n} · ${ro.n}`,`여덟 글자 중 ${C.cnt[i]}개`,'','%')}<p class="mute">${e.k}(${e.h}) · ${ro.k} · ${e.mean}</p><p>나에게 ${e.n} 기운은 ${J(ro.q,'을','를')} 맡아요. ${ro[lv]}</p><p>${ro.more}</p>
  <div class="note"><b>${f>.3?'더 채우면 좋은 기운':f<-.3?'더 늘리지 않아도 되는 기운':'지금 그대로 좋은 기운'}</b><br>${f>.3?`${e.fill}. 색은 ${e.color}, 장소는 ${J(e.place,'이','가')} 잘 맞아요.`:f<-.3?e.over:`${J(e.more,'이','가')} 알맞게 흐르고 있어요.`}</div>${linked(id)}`}
 if(k==='star'){const s=id.slice(2),t=X.STAR[s];return `<h2>${t.n}</h2><p class="mute">${t.k} · ${C.stars[s].map(p=>X.POS[p].n+' 자리').join(', ')}</p><p>${t.d}</p><p>${t.more}</p><div class="note"><b>이렇게 써 보세요</b><br>${t.tip}</div>${linked(id)}`}
 if(k==='luck'){const i=+id.slice(1),l=C.luck[i],a=S.tenGod(C.me,l.s),b=S.tenGod(C.me,S.MAIN[l.b]),q=luckLv(l),nth=C.luck.slice(0,i).filter(x=>luckLv(x)===q).length;
  const ys=[];for(let y=l.from;y<=l.to;y++)ys.push(S.yearFlow(C,y));const o=[...ys].sort((p,r)=>r.score-p.score),hi=o[0],lo=o.at(-1),one=l.age<10?W.KID[a]:l.age<20?W.AGE[1][a>>1]:W.LUCK1[a],two=l.age<10?W.AGE[1][b>>1]:W.LUCK2[b];
  return `<h2>${l.age}세부터 10년</h2><p class="mute">${l.from}–${l.to} · ${X.STEM[l.s].k}${X.BR[l.b].k}(${X.STEM[l.s].h}${X.BR[l.b].h}) 대운</p>${chain(ys.map(f=>({v:f.score,top:f.yr===thisYear?'올해':'',bot:String(f.yr).slice(2),attr:`data-yr="${f.yr}"`,on:f.yr===year,say:f.yr+'년'})),'ten')}${key}${i&&l.age>=15?`<p>${W.LUCKTURN[a]}</p>`:''}<p><b>앞 5년.</b> ${one}</p><p><b>뒤 5년.</b> ${two}</p><div class="note">${W.LUCKNOTE[q][nth%4]}</div>${l.age>=15&&l.to>=thisYear?`<h3>이 시기에 해 두면 좋은 일</h3><ul class="do">${W.LUCKDO[a].map(t=>`<li>${t}</li>`).join('')}</ul><h3>살펴볼 점</h3><p>${W.LUCKCARE[b]}</p>`:''}
  <h3>눈여겨볼 해</h3>${[[hi,'가장 순한 해'],[lo,'가장 천천히 갈 해']].map(([f,t])=>`<button type="button" class="row" data-yr="${f.yr}"><span class="dot" style="color:${zoneOf(f.score).c}"><b>${f.yr}</b></span><span>${t}<em>${yearText(f).h}</em></span><strong>${f.score}</strong></button>`).join('')}${linked(id)}`}
 if(k==='person')return personDetail(id);
 return ''}
// 띠와 기질 유형은 지도가 아니라 별도 창에서 본다
// 띠가 맡는 자리: 같은 갈래의 띠가 둘이면(용과 개, 소와 양) 서로 다른 벌을 쓴다
const roleOf=t=>{if(t.stem!=null)return [X.TG[t.tg].who,X.TG[t.tg].more];const v=t.br===10||t.br===7?1:t.br===4||t.br===1?0:Math.floor(seedOf())%2;return M.ROLE[t.tg][v]};
function typeDetail(id){const t=types.find(t=>t.id===id),st=t.stem!=null?X.STEM[t.stem]:null,b=st?null:X.BR[t.br],me=C.P.year[1],o=st?M.STEM[t.stem]:M.BR[t.br],v=k=>[o,...o.alt][Math.floor(hash(id+k+seedOf())*3)][k],role=roleOf(t),own=st&&t.stem===C.me,ys=b?[...Array(100)].map((_,i)=>1940+i).filter(y=>S.mod(y-4,12)===t.br&&y<=thisYear-8):[];
  const z=['near','mid','far'].indexOf(t.zone),nth=types.filter(q=>q.zone===t.zone).indexOf(t),far=M.ZONE[z][(nth+seedOf())%M.ZONE[z].length],pair=st?M.NATURE[C.me][t.stem]:M.PAIR[Math.min(me,t.br)][Math.abs(me-t.br)];
  return `${hero(t.score,X.ZONE[t.zone].c,t.label,'',X.ZONE[t.zone].long,'',st&&typeArt(t))}<p><b>${st?st.t:b.t}.</b> ${st?own?'나와 같은 기질이에요. 자세한 풀이는 ‘나’에서 볼 수 있어요.':st.d:o.d}</p>
  <div class="note"><b>오늘은</b><br>${dayType(day(0),t)}</div>
  <h3>${st?own?'같은 기질끼리 만나면':`${J(X.STEM[C.me].img,'과','와')} ${J(st.img,'이','가')} 만나면`:me===t.br?`${b.a}띠끼리 만나면`:`${X.BR[me].a}띠인 나와 만나면`}</h3><p>${pair}</p>
  <h3>나에게는 ${role[0].replace(/^나[와를] |^나에게 /,'')}</h3><p>${role[1]}</p>
  <dl><dt>${st?'이렇게 알아봐요':'태어난 해'}</dt><dd>${st?seedOf()%2?st.spot:o.see:ys.join(', ')+'년생'}</dd><dt>잘 맞는 자리</dt><dd>${v('date')}</dd><dt>마음을 여는 말</dt><dd>“${v('open')}”</dd>${o.avoid?`<dt>피하면 좋은 말</dt><dd>“${o.avoid}”</dd>`:''}<dt>조심할 점</dt><dd>${v('care')}</dd><dt>편하게 지내는 법</dt><dd>${v('tip')}</dd></dl>
  <div class="note"><b>${['더 가까워지려면','알맞은 거리','거리를 두고 지내려면'][z]}</b><br>${far}</div>
  ${(()=>{const at=st?0:t.br===10||t.br===7?4:2,q=[...M.SIT].sort((a,b)=>b.w[t.tg]-a.w[t.tg]).slice(at,at+2),mm=mine(t);return `${q.length?`<h3>이럴 때 떠올려 보세요</h3><dl>${q.map(x=>`<dt>${x.n}</dt><dd>${x.t[t.tg]}</dd>`).join('')}</dl>`:''}${mm.length?`<h3>내 사람들 가운데</h3>${mineChips(mm)}`:''}`})()}
  <h3>왜 이 점수인가요</h3>${t.reasons.map(r=>reason(r)).join('')}${st?'':'<p class="mute small">띠 이야기는 태어난 해끼리의 그림이고, 점수는 내 속마음 자리와 필요한 기운까지 함께 본 값이라 분위기가 다를 수 있어요. 생일을 알면 사람으로 올려서 정확히 보세요. 1월과 2월 초 출생은 앞 해의 띠일 수 있어요.</p>'}`}
const near=(kind)=>types.filter(t=>kind==='stem'?t.stem!=null:t.br!=null);
// 그날 잘 맞는 유형: 나와의 점수에 그날 글자와의 어울림을 더한다
const DAYV=[2,-3,7,1,4,5,-5,3,2,8],roleToday=(f,t)=>S.tenGod(t.stem??S.MAIN[t.br],f.s);
const rankDay=(f,kind)=>near(kind).map(t=>({t,v:kind==='stem'?t.score*.4+30+DAYV[roleToday(f,t)]*2.4+({hap:14,chung:-12}[S.stemRel(f.s,t.stem)]||0):S.dayWith(f,t.score,t.br)})).sort((a,b)=>b.v-a.v).map(o=>o.t);
// 오늘의 짝: 최근 나흘 안에 나온 유형은 쉬게 해서 날마다 바뀐다. 어느 날에 열어도 같은 답이 나오도록 정해 둔 날부터 차례로 센다
let palKey='',palMemo={};
function pals(f){const k=JSON.stringify([C.P,C.fav]);if(k!==palKey){palKey=k;palMemo={}}const from=Math.floor(f.no/60)*60;
 if(!palMemo[from]){const O=palMemo[from]={},last={stem:[],br:[]};for(let n=from-24;n<from+60;n++){const d=new Date(n*864e5),g=S.dayFlow(C,d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()),o={};
  for(const kind of ['stem','br']){const R=rankDay(g,kind),t=R.find(t=>t.zone!=='far'&&!last[kind].includes(t.id))||R.find(t=>!last[kind].includes(t.id));o[kind]=t.id;last[kind]=[...last[kind],t.id].slice(-4)}O[n]=o}}
 const o=palMemo[from][f.no],get=id=>types.find(t=>t.id===id);return {stem:get(o.stem),br:get(o.br)}}
const dayType=(f,t)=>M.DAY[roleToday(f,t)][(f.no+(t.stem!=null?0:t.br===10||t.br===7?2:1))%3];
// 이 유형인 내 사람들
const mine=t=>people().filter(p=>t.stem!=null?p.c.me===t.stem:p.c.P.year[1]===t.br);
const mineChips=(A)=>A.length?`<div class="chips">${A.map(p=>`<button type="button" data-go="${p.id}">${esc(p.name)}</button>`).join('')}</div>`:'';
// 상황마다 다른 유형이 나오도록, 이미 뽑힌 유형은 뒤로 미룬다
function sitPicks(){const used={},one=(s,kind)=>{const t=near(kind).filter(t=>t.zone!=='far').map(t=>({t,v:s.w[t.tg]*6+t.score*.35-(used[t.id]||0)*45})).sort((a,b)=>b.v-a.v)[0].t;used[t.id]=(used[t.id]||0)+1;return t};return M.SIT.map(s=>({s,a:one(s,'stem'),b:one(s,'br')}))}
const short=t=>t.label.replace(' 같은 사람','');
const TK=[['day','오늘'],['sit','상황'],['stem','기질'],['br','띠']];
function typeList(kind){const L=near(kind),li=(z,h,a)=>a.length?`<div class="${z}"><h3>${h}</h3>${a.map(t=>`<button type="button" data-type="${t.id}">${t.stem!=null?typeArt(t,'thumb'):''}<span>${short(t)}<em>${roleOf(t)[0]}</em></span><i>${t.score}</i></button>`).join('')}</div>`:'';
 const top=(h,p)=>`<h2>${h}</h2><p class="mute">${p}</p><div class="pickseg">${TK.map(([k,t])=>`<button type="button" data-kind="${k}" aria-pressed="${kind===k}">${t}</button>`).join('')}</div>`;
 if(kind==='day'){const f=day(typeDay),a=rankDay(f,'stem'),b=rankDay(f,'br'),{stem:pa,br:pb}=pals(f),lo=[a.at(-1),b.at(-1)].sort((p,q)=>p.score-q.score)[0],n=f.no+seedOf(),mates=[...new Set([...mine(pa),...mine(pb)])],card=t=>`<button type="button" class="pal" data-type="${t.id}">${t.stem!=null?typeArt(t):''}<b>${t.label}</b><span>${dayType(f,t)}</span></button>`;
  return `${top(typeDay?`${dayName(typeDay)}의 짝`:'오늘의 짝','그날의 기운과 가장 잘 어울리는 유형이에요. 날마다 바뀌요.')}
  <div class="week">${[0,1,2,3,4,5,6].map(i=>{const g=day(i);return `<button type="button" data-td="${i}" aria-pressed="${i===typeDay}"><span>${i?WD[dateOf(i).getDay()]:'오늘'}</span><b>${X.BR[pals(g).br.br].a}</b></button>`}).join('')}</div>
  <div class="pals">${card(pb)}${card(pa)}</div>
  <div class="note"><b>함께 해 볼 일</b><br>${M.MEET[n%31]}</div>
  ${mates.length?`<h3>내 사람들 가운데</h3>${mineChips(mates)}`:''}
  <h3>천천히 대하면 좋은 유형</h3><button type="button" class="pal slow" data-type="${lo.id}"><b>${lo.label}</b><span>${M.SLOW[n%13]}</span></button>`}
 if(kind==='sit')return `${top('이럴 때 떠올릴 유형','하고 싶은 일에 따라 어울리는 사람이 달라져요.')}<div class="sits">${sitPicks().map(({s,a,b})=>`<button type="button" data-type="${a.id}"><em>${s.n}</em><b>${short(a)}</b><span>${s.t[a.tg]}</span></button><button type="button" class="also" data-type="${b.id}">띠로는 <b>${b.label}</b></button>`).join('')}</div>`;
 return `${top('나와 맞는 유형',`${kind==='stem'?'기질은 그 사람이 태어난 날로 정해져요. 말투와 행동으로도 짐작할 수 있어요.':'띠는 태어난 해로 정해지는 큰 분위기예요.'} 점수는 나를 기준으로 유형끼리 견준 값이에요.`)}
 <div class="who">${li('near','가까이할 사람',L.filter(t=>t.zone==='near'))}${li('far','거리를 둘 사람',L.filter(t=>t.zone==='far').reverse())}</div>${li('who one','편하게 지내기 좋은 사람',L.filter(t=>t.zone==='mid'))}`}
// 궁합 글감 고르기: 사람을 올린 차례대로 꺼내서, 같은 갈래라도 내 사람들끼리는 다른 글이 가게 한다
const Y=window.Pairs,Z=window.Bond,YR=Object.fromEntries(Object.keys(Y.YEAR).map(k=>[k,[...Y.YEAR[k],...Z.YEAR[k]]]));let pairKey='',pairMemo={};
function pairOf(p){if(pairKey!==peopleKey){pairKey=peopleKey;pairMemo={};const used={},el5=[0,1,2,3,4];
  const take=(id,A,seed,n=1)=>{const k=used[id]??=Math.floor(hash(id+seed)*A.length),r=[...Array(n)].map((_,i)=>A[(k+i)%A.length]);used[id]=k+n;return n===1?r[0]:r};
  // 할 일 셋: 두 사람에게 맞는 기운에서 고르되, 다른 사람에게 덜 준 것부터
  const seen={},todo=(es,seed)=>{const out=[];for(const e of es){const A=Y.DATE[e],o=Math.floor(hash(seed+e)*A.length),t=A.map((_,i)=>A[(i+o)%A.length]).filter(t=>!out.includes(t)).sort((a,b)=>(seen[a]||0)-(seen[b]||0))[0];seen[t]=(seen[t]||0)+1;out.push(t)}return out};
  // 장면 셋: 상대가 맡는 역할(r)에 맞는 글 가운데, 같은 제목과 같은 글을 덜 쓴 것부터
  const scenes=(A,r,seed)=>Object.keys(A).map(k=>({k,t:A[k][r],v:(used['sc'+k+r]||0)*9+(used['sc'+k]||0)+hash(seed+k)})).sort((a,b)=>a.v-b.v).slice(0,3).map(o=>{used['sc'+o.k+r]=(used['sc'+o.k+r]||0)+1;used['sc'+o.k]=(used['sc'+o.k]||0)+1;return [o.k,o.t]});
  const zw=s=>s>=64?0:s>=42?1:2,yearKind=(a,b)=>zw(a)===zw(b)?['both','calm','hard'][zw(a)]:zw(a)<zw(b)?'me':'you',rel=k=>(a,b)=>S.branchRel(a.P[k][1],b.P[k][1])||'none';
  for(const p of peopleMemo){const c=p.c,z=p.zone,me=JSON.stringify(C.P),need=c.rank[0],s=X.STEM[c.me],te=el5.slice().sort((a,b)=>c.el[b]-c.el[a])[0],both=el5.slice().sort((a,b)=>C.fav[b]+c.fav[b]-C.fav[a]-c.fav[a])[0];
   const ry=rel('year')(C,c),rm=rel('month')(C,c),rd=rel('day')(C,c),gap=c.solar.y-C.solar.y,age=gap<-18?'elder':gap<-2?'older':gap<=2?'same':gap<=18?'younger':'kid';
   const kin=Y.KIN[p.kin]?p.kin:'그 밖',zi={near:0,mid:1,far:2}[z],work=p.kin==='상사'||p.kin==='동료',old=age==='elder',polite=old||work||p.kin==='그 밖',ar=S.areas(C,c,p),mix=el5.map(e=>C.el[e]+c.el[e]),mo=el5.slice().sort((a,b)=>mix[b]-mix[a]),[lo,hi]=[C.me,c.me].sort((a,b)=>a-b),br=p.back>>1;
   pairMemo[p.id]={te,both,casual:!work,sum:take('sum'+z,Y.SUM[z],me),self:take('self'+c.me,[s.d+' '+s.rel,s.rel+' '+s.spot,s.spot+' '+s.d],''),mood:Y.MOOD[c.power][S.S_EL(c.me)],first:take('first'+ry,Y.FIRST[ry],me),
    tg:take('tg'+p.tg,[X.TG[p.tg].more,Y.TG[p.tg]],''),back:take('back'+p.back,[X.TG[p.back].back,Y.BACK[p.back]],''),beat:rd==='none'?take('beat',[X.BEAT.none,...Y.BEAT2],me):X.BEAT[rd],work:take('work'+rm,[...Y.WORK[rm],...Z.WORK[rm]],me),
    mine:(j=>take('mine'+need+j,Y.MINE[need][j],me))(C.el[need]>=.2?0:1),give:(j=>take('give'+te+j,Y.GIVE[te][j],me))(C.fav[te]>=0?0:1),star:Object.fromEntries(Object.keys(c.stars).filter(k=>Y.STAR[k]).sort((a,b)=>(used['star'+a+'n']||0)-(used['star'+b+'n']||0)).slice(0,2).map(k=>{used['star'+k+'n']=(used['star'+k+'n']||0)+1;return [k,take('star'+k,Y.STAR[k][1],'')]})),date:work?take('datew',Y.DATEW,me,3):old?take('datee',Y.DATEE,me,3):todo([both,need,S.B_EL[c.P.day[1]]],me),ask:polite?take('askp',Y.ASKP,me,2):take('ask',Y.ASK,me,2),say:polite?take('sayp'+need,Y.SAYP[need],me):take('say'+need,Y.SAY[need],me),gift:work?take('giftw',Y.GIFTW,me,2):take('gift'+need,Y.GIFT[need],me,2),
    fight:take('fight'+c.me,[s.fight,Y.FIGHT[c.me]],''),area:ar.map((v,i)=>({v,t:i===1&&kin==='연인'?take('love'+zw(v),Z.LOVE[zw(v)],me):take('area'+i+zw(v),Z.AREA[i].t[zw(v)],me)})),view:Z.VIEW[lo][hi-lo].split('|'),contact:Z.CONTACT[c.P.month[1]],trust:take('trust'+c.me,Z.TRUST[c.me],me),long:take('long'+br,Z.LONG[br],me),more:[mo[0],take('more'+mo[0],Z.MIX.more[mo[0]],me)],less:[mo[4],take('less'+mo[4],Z.MIX.less[mo[4]],me)],
    scene:scenes(work||p.kin==='그 밖'?Z.SCENEP:Z.SCENE,p.tg>>1,p.id),sorry:polite?Z.SORRYP[c.me]:take('sorry'+c.me,Z.SORRY[c.me],me),kinview:take('kv'+kin+br,Z.KINVIEW[kin][br],me),
    // 여섯 해: 같은 갈래의 해가 이어져도 글은 겹치지 않는다
    years:(n=>[...Array(6)].map((_,i)=>{const f=S.pairYear(C,c,p.score,thisYear+i),k=yearKind(f.me,f.you);n[k]??=take('year'+k,YR[k].map((_,j)=>j),me);return {...f,t:YR[k][n[k]++%YR[k].length]}}))({}),kin:take('kin'+kin+zi,[...Y.KIN[kin][zi],...Z.KIN[kin][zi]],me),age:take('age'+age,Y.AGE[age],me)}}}
 return pairMemo[p.id]}
// 앞으로 30일 가운데 두 사람 모두에게 바람이 좋은 사흘
const meetDays=(p,weekday)=>[...Array(30)].map((_,i)=>{const t=dateOf(i+1),a=[t.getFullYear(),t.getMonth()+1,t.getDate()],f=S.dayFlow(C,...a),g=S.dayFlow(p.c,...a);return {t,v:Math.min(f.score,g.score)+f.dom[0]*.3+g.dom[0]*.3}}).filter(({t})=>!weekday||t.getDay()%6).sort((a,b)=>b.v-a.v).slice(0,3).sort((a,b)=>a.t-b.t).map(({t})=>`${t.getMonth()+1}월 ${t.getDate()}일(${WD[t.getDay()]})`).join(', ');
// 두 사람의 이레와 여섯 해. 고른 날과 해만 다시 그린다
let duoDay=0,duoYear=0;
const duoWeek=p=>{const D=[0,1,2,3,4,5,6].map(i=>{const t=dateOf(i);return {t,...S.pairDay(C,p.c,p.score,t.getFullYear(),t.getMonth()+1,t.getDate())}}),o=[...D].sort((a,b)=>b.score-a.score),nm=t=>t===D[0]?'오늘':t===D[1]?'내일':WD[t.t.getDay()]+'요일',f=D[duoDay],l=lvOf(f.score),n=people().indexOf(people().find(q=>q.id===p.id));
 return `${chain(D.map((g,i)=>({v:g.score,top:i?WD[g.t.getDay()]:'오늘',bot:g.t.getDate(),attr:`data-dd="${i}"`,on:i===duoDay,say:nm(g)})))}<p class="half"><b>${nm(f)}.</b> ${Z.WEEK[l][(f.no*3+n*7)%10]}</p><p>이레 가운데 가장 잘 맞는 날은 <b>${nm(o[0])}</b>, 한 박자 쉬어 갈 날은 <b>${nm(o[6])}</b>이에요.</p>`};
const duoYears=p=>{const A=pairOf(p).years,f=A[duoYear],N=esc(p.name);return `${chain(A.map((g,i)=>({v:g.score,top:i?'':'올해',bot:String(g.yr).slice(2),attr:`data-dy="${i}"`,on:i===duoYear,say:g.yr+'년'})))}<p class="half"><b>${f.yr}년.</b> 나는 ${mood(f.me)} ${f.me}, ${J(N,'은','는')} ${mood(f.you)} ${f.you}. ${f.t}</p>`};
function personDetail(id){const n=nd(id);
 {const p=people().find(p=>p.id===id),g=X.TG[p.tg],s=X.STEM[p.c.me];
  const c=p.c,nm=esc(p.name),q=pairOf(p),br=X.BR[c.P.day[1]],best=p.reasons.find(r=>r.v>0),worst=p.reasons.find(r=>r.v<0),plain=r=>reason(r,p.name).match(/<div><?(.*?)<em>/)[1].replace(/ · .*|^나에게는 /g,''),N=J(nm,'은','는'),
   st=Object.keys(q.star),days=meetDays(p,!q.casual),kin=p.kin==='그 밖'?'':p.kin,ch=(i,t)=>`<h3 id="${i}">${t}</h3>`,O=q.area.map((a,i)=>({...a,n:Z.AREA[i].n})).sort((a,b)=>b.v-a.v),
   all=[...people()].sort((a,b)=>b.score-a.score),at=all.findIndex(x=>x.id===id),nx=all.length>1?all[(at+1)%all.length]:null;
  return `${jump([['p1','궁합'],['p2','사람'],['p3','우리'],['p4','함께'],['p5','화해'],['p6','흐름'],['p7','점수']])}${hero(p.score,X.ZONE[p.zone].c,nm,esc(kinName(p.kin)),X.ZONE[p.zone].long,'',art(c),headline(c))}<p>${q.sum}</p>
  <div class="note view"><span>${J(X.STEM[C.me].img,'과','와')} ${J(s.img,'이','가')} 만나면</span><b>${q.view[0]}</b>${q.view[1]}</div>
  ${ch('p1','나누어 보는 궁합')}<p>${best?`두 사람에게 가장 힘이 되는 점은 <b>‘${plain(best)}’</b>`:''}${best&&worst?'이고, ':best?'이에요. ':''}${worst?`${best?'':'두 사람이 '}가장 살펴야 할 점은 <b>‘${plain(worst)}’</b>이에요. `:''}갈래로 나누면 <b>${O[0].n}</b>${tail(O[0].n)?'이':'가'} 가장 수월하고, 정성이 가장 필요한 곳은 <b>${O[5].n}</b>${tail(O[5].n)?'이에요':'예요'}.</p>
  <div class="doms">${q.area.map((a,i)=>`<div><b>${Z.AREA[i].n}</b><div class="meter" role="img" aria-label="${Z.AREA[i].q} ${a.v}점"><i style="width:${a.v}%;background:${zoneOf(a.v).c}"></i></div><strong>${a.v}</strong><p>${a.t}</p></div>`).join('')}</div>
  ${ch('p2',`${N} 어떤 사람인가요`)}<p><b>${s.t}.</b> ${q.self}</p><p>${q.mood}</p><p>${X.BR[c.P.month[1]].season}</p><p><b>가까워지면 ${br.t}</b>${tail(br.t)?'이에요':'예요'}. ${br.d}</p>
  ${st.length?`<h4>타고난 별</h4>${st.map(k=>`<p><b>${Y.STAR[k][0]}.</b> ${q.star[k]}</p>`).join('')}`:''}
  <h4>연락하는 습관</h4><p>${q.contact}</p><h4>믿음이 쌓이는 길</h4><p>${q.trust}</p>
  ${ch('p3','우리 사이')}<h4>첫인상</h4><p>${q.first}</p><h4>나에게는 이런 사람</h4><p><b>${g.who}.</b> ${q.tg}</p><h4>${J(nm,'이','가')} 보는 나</h4><p>${q.back}</p>
  <h4>${kin?`${J(kin,'으로','로')} 보면`:'인연으로 보면'}</h4><p>${q.kinview}</p><h4>오래 볼수록</h4><p>${q.long}</p>
  <h4>두 사람의 기운</h4>${penta(p)}<div class="key duo"><span><i style="background:var(--ink)"></i>나</span><span><i style="background:var(--e4)"></i>${nm}</span></div><p><b>둘이 모이면 ${X.EL[q.more[0]].n} 기운이 넉넉해요.</b> ${q.more[1]}</p><p><b>모자란 것은 ${X.EL[q.less[0]].n} 기운이에요.</b> ${q.less[1]}</p>
  <p>${N} <b>${X.EL[q.te].n} 기운</b>이 가장 세요. ${q.give}</p><p>${q.mine}</p>
  ${ch('p4','함께 지내기')}<p><b>${q.beat[0]}.</b> ${q.beat[1]}</p><h4>이럴 때 우리는</h4><dl>${q.scene.map(([k,t])=>`<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl>
  <h4>함께 일하거나 계획할 때</h4><p>${q.work}</p>
  <h4>함께하면 좋은 것</h4><ol class="todo">${q.date.map(t=>{const [a,b]=t.split('|');return `<li><b>${a}</b><span>${/[요다]$/.test(b)?b+'.':b}</span></li>`}).join('')}</ol>${q.casual?`<dl><dt>좋아할 만한 자리</dt><dd>${Y.PLACE[c.P.day[1]]}.</dd></dl>`:''}
  <h4>마음을 여는 말</h4><dl><dt>이런 걸 물어보세요</dt><dd>${q.ask.map(t=>`“${t}”`).join('<br>')}</dd><dt>힘이 되는 한마디</dt><dd>“${q.say}”</dd><dt>작은 선물</dt><dd>${q.gift.join(', ')}</dd></dl>
  ${ch('p5','다툼과 화해')}<p>${q.fight}</p><dl><dt>화해의 첫마디</dt><dd>“${q.sorry}”</dd><dt>조심할 점</dt><dd>${g.care}</dd><dt>편하게 지내는 법</dt><dd>${[g.tip,...fixes(p.reasons)].join(' ')}</dd></dl>
  <h4>${kin?`${kin} 사이를 지키는 법`:'이 사이를 지키는 법'}</h4><p>${q.kin} ${q.age}</p>
  ${ch('p6','두 사람의 흐름')}<h4>앞으로 이레</h4><div id="duow">${duoWeek(p)}</div><h4>앞으로 여섯 해</h4><div id="duoy">${duoYears(p)}</div><dl><dt>둘에게 좋은 계절과 시간</dt><dd>${Y.WHEN[q.both]}</dd><dt>한 달 안에 ${q.casual?'만나기':'이야기 나누기'} 좋은 날</dt><dd>${days}</dd></dl>
  ${ch('p7','왜 이 점수인가요')}${p.reasons.slice(0,8).map(r=>reason(r,p.name)).join('')}${p.c.unknown?'<p class="mute small">태어난 시각 없이 여섯 글자로 본 결과예요.</p>':''}${linked(id).replace(/h3/g,'h4')}<p style="margin-top:24px"><button type="button" class="plain" data-edit="${esc(p.pid)}">${ic('edit')}고치기</button> <button type="button" class="plain" data-del="${esc(p.pid)}">${ic('down')}지도에서 내리기</button></p>${foot}
  ${nx?`<h3>다음 사람</h3>${row(nx.id,nx.name,`${kinName(nx.kin)} · ${headline(nx.c)}`,String(nx.score)).replace('data-go','data-next')}`:''}`}}

/* ---------- 화면 전환 ---------- */
// 휴대폰: 지도 위에는 작은 카드만 띄우고, '자세히'를 누르면 전체 화면으로 읽는다. 넓은 화면: 오른쪽 패널.
const V=$('view'),small=()=>innerWidth<=860;let full=false,quiet=false,busyIntro=false,editing=null;
const more='<button type="button" class="plain wide" data-full>자세히 보기'+ic('go')+'</button>';
const yearCard=()=>{const f=S.yearFlow(C,year);return `<div class="yr"><strong>${year}</strong><span>만 ${year-C.solar.y}세</span>${pill(zoneOf(f.score).c,`${mood(f.score)} ${f.score}`)}</div><p class="clamp">${yearText(f).h}. ${yearText(f).d}</p>`};
function card(){
 if(!sel&&lens==='time')return `<div id="yc">${yearCard()}</div>${flow(96)}${more}`;
 if(!sel&&lens==='today'){const f=day(dayOff);return `${dayHead(f,dateOf(dayOff))}<p class="clamp">${dayText(f).d}</p>${more}`}
 if(!sel)return `<div class="hero pic"><div class="medal bare">${art(C)}</div><div><span class="mute">나</span><h2>${headline(C)}</h2></div></div><p class="clamp">${X.STEM[C.me].t}. ${X.STEM[C.me].d}</p>${more}`;
 const t=document.createElement('template');t.innerHTML=detail(sel);const q=s=>t.content.querySelector(s)?.outerHTML||'';
 return `${q('.hero')||q('h2')}<div class="clamp">${t.content.querySelector('p:not(.mute)')?.innerHTML||''}</div>${more}`}
function show(){if(stage==='seed')return;const on=!!sel||(lens!=='all'&&!quiet);if(!on)full=false;const isCard=small()&&!full;
 B.classList.toggle('open',on);B.classList.toggle('full',on&&small()&&!isCard);
 if(on){NAV=[];V.innerHTML=isCard?card():sel?detail(sel):VIEWS[lens]();$('body').scrollTop=0;drawFlow();headRow(isCard)}
 document.querySelectorAll('#tabs button').forEach((b,i)=>{b.setAttribute('aria-current',b.dataset.l===lens);if(b.dataset.l===lens)$('tabs').style.setProperty('--i',i)});
 $('add').hidden=on||lens!=='all';$('read').hidden=on||lens==='all';$('readt').textContent={today:'운세 읽기',me:'내 풀이 읽기',time:'흐름 읽기'}[lens]||'';$('hint').hidden=on||lens!=='all'||store.people.length>0;$('find').hidden=store.people.length<2;
 kinRow(on);insets();rest()}
// 머리줄: 닫기 단추와 글이 겹치지 않게 따로 둔다. 갈 곳이 여럿인 글은 바로 가기를, 아니면 스크롤한 뒤 제목을 보여 준다
function headRow(isCard){$('head').hidden=isCard;if(isCard)return;$('nav').innerHTML=NAV.length?NAV.map(([i,t])=>`<button type="button" data-jump="${i}">${t}</button>`).join(''):`<b>${esc(V.querySelector('h2,.yr strong')?.textContent||'')}</b>`;$('nav').scrollLeft=0;spy()}
let spyT=0;function spy(){spyT=0;if($('head').hidden)return;const y=$('body').scrollTop,top=$('body').getBoundingClientRect().top;$('head').classList.toggle('on',y>6);$('head').classList.toggle('far',y>70);if(!NAV.length)return;
 const end=y+$('body').clientHeight>=$('body').scrollHeight-4,k=end?NAV.length-1:Math.max(0,NAV.findLastIndex(([i])=>($(i)?.getBoundingClientRect().top??1e9)-top<90));
 $('nav').querySelectorAll('button').forEach((b,i)=>{const was=b.getAttribute('aria-current')==='true';b.setAttribute('aria-current',i===k);if(i===k&&!was)$('nav').scrollTo({left:b.offsetLeft-$('nav').clientWidth/2+b.offsetWidth/2,behavior:'smooth'})})}
$('body').addEventListener('scroll',()=>{spyT||=requestAnimationFrame(spy)},{passive:true});
$('nav').onclick=e=>{const t=$(e.target.closest('button')?.dataset.jump);if(t)$('body').scrollTo({top:$('body').scrollTop+t.getBoundingClientRect().top-$('body').getBoundingClientRect().top+parseFloat(getComputedStyle(t).paddingTop)-16,behavior:'smooth'})};
// 관계로 골라 보기: 관계가 두 가지 이상일 때만, 지도를 볼 때만 보인다
function kinRow(on){const el=$('kins'),ks=KIN.filter(k=>store.people.some(p=>p.kin===k)),key=ks.join();el.hidden=on||lens!=='all'||ks.length<2;
 if(el.dataset.k!==key){el.dataset.k=key;el.innerHTML=['',...ks].map(k=>`<button type="button" data-kin="${k}">${k?kinName(k):'모두'}</button>`).join('')}
 el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kin===group))}
$('kins').onclick=e=>{const b=e.target.closest('button');if(!b)return;group=b.dataset.kin;push();show();b.scrollIntoView({inline:'nearest',block:'nearest'})};
const rest=()=>scene?.pause(B.classList.contains('full')||$('types').open||$('profile').open&&small());
const PW=428; // 넓은 화면에서 오른쪽 패널의 너비 (style.css 의 --pw)
function insets(){if(!scene)return;const p=$('panel');
 if(B.classList.contains('picking'))return scene.insets(innerWidth<innerHeight?{l:0,r:0,t:70,b:70}:{l:0,r:0,t:innerHeight*.24,b:innerHeight*.16});
 if(B.classList.contains('away'))return scene.insets({l:0,r:0,t:0,b:0});
 if(stage==='seed')return scene.insets(small()?{l:0,r:0,t:104,b:p.offsetHeight+16}:{l:0,r:PW,t:110,b:60});
 const open=B.classList.contains('open'),d=$('hint').hidden?0:34,k=$('kins').hidden?0:40;
 scene.insets(small()?{l:0,r:0,t:58+k,b:open&&!full?p.offsetHeight+$('tabs').offsetHeight:$('tabs').offsetHeight+84+d}:{l:0,r:open?PW:0,t:64+k,b:open?30:112+d*2.2})}
function goLens(l){lens=l;sel=null;full=false;quiet=false;push();scene?.lens(l);show()}
function go(id,keep){if(stage==='seed'||busyIntro)return;if(id==='year')return goLens('time');if(id?.startsWith('d-'))return setDay(+id.slice(2));if(id==='me'&&lens==='me')return goLens('me');if(id?.startsWith('bud-'))id=id.slice(4);
 // 지금 고른 관계가 아닌 사람을 열면 모두 보기로 돌아간다
 if(id&&nd(id)?.out){group='';push()}
 sel=id&&nd(id)?id:null;full=!!keep&&full;quiet=!sel;duoDay=duoYear=0;if(sel&&!nd(sel).lens.includes(lens)){lens=nd(sel).lens[0]||'all';push();scene?.lens(lens)}
 scene?.focus(sel);show()}
const setDay=i=>{dayOff=i;if(lens!=='today'||sel){const f=full;goLens('today');full=f}else{quiet=false;push()}const y=$('body').scrollTop;show();$('body').scrollTop=y};
// 닫기: 고른 보기는 그대로 두고 설명만 치워 별을 보여 준다
const close=()=>go(null);
let raf=0;const setYear=y=>{year=y;mon=null;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{push();drawFlow();if($('yv'))$('yv').innerHTML=yearView();if($('yc'))$('yc').innerHTML=yearCard();if($('yr'))$('yr').value=year})};
/* ---------- 우주 스타일: 밤(자개)과 낮(백자) ---------- */
const SKY={night:['자개 밤하늘','어두운 화면'],day:['백자 낮하늘','밝은 화면']},H=document.documentElement;
// 화면 글과 상자의 색을 바꾼다. 3D는 scene.paint 가 맡는다
function dressUp(k){H.dataset.sky=k;document.querySelector('meta[name=theme-color]').content=k==='day'?'#eef2f3':'#0a0c0f';badge()}
const badge=async()=>{if(!scene||!C||stage!=='full')return;const me=C.me,k=store.sky,src=await scene.face(me,'me',144,k==='day'?1:0);if(C.me===me&&store.sky===k)$('profi').src=src};
const setSky=k=>{store.sky=k;save();const p=scene?.paint(k==='day'?1:0,true);dressUp(k);return p};
// 처음 한 번, 화면을 반으로 갈라 두 우주를 나란히 보여 주고 고르게 한다
async function chooseSky(){const P=$('pick');B.classList.add('away','picking');insets();P.hidden=false;await scene.halve(true);P.classList.add('on');P.querySelector('button').focus({preventScroll:true});
 const k=await new Promise(done=>{P.onclick=e=>{const b=e.target.closest('button');if(b)done(b.dataset.sky)};P.onpointerover=e=>{const b=e.target.closest('button');if(b&&e.pointerType==='mouse')scene.lean(b.dataset.sky==='day'?.42:.58)}});
 P.onclick=P.onpointerover=null;P.classList.remove('on');await setSky(k);P.hidden=true;B.classList.remove('picking')}
const splitAt=(at,tall)=>{const P=$('pick');P.style.setProperty('--at',(at*100).toFixed(2)+'%');P.classList.toggle('tall',tall)};
const say=(a,b,pic='')=>{$('caption').innerHTML=pic+esc(a)+(b?`<small>${esc(b)}</small>`:'');$('caption').classList.toggle('on',!!a)};
const pause=s=>new Promise(r=>setTimeout(r,s*1000));
async function open(fast){
 store.input=C.input;save();calcTypes();lens='all';sel=null;full=false;$('form').hidden=true;V.hidden=false;B.classList.remove('seed','open','full');$('panel').scrollTop=0;
 if(scene&&!store.sky){busyIntro=true;push();await chooseSky();fast=false}
 stage='full';
 if(scene&&!fast){busyIntro=true;B.classList.add('away');insets();push();let done=false;const cut=()=>{done=true;scene.skip()};addEventListener('pointerdown',cut,{once:true});addEventListener('keydown',cut,{once:true});
  const r=scene.reveal(),o=C.solar;await pause(.6);if(!done)say(headline(C),`${o.y}년 ${o.m}월 ${o.d}일의 하늘 아래에서 태어났어요`,art(C));await r;$('caption').classList.remove('on');removeEventListener('pointerdown',cut);removeEventListener('keydown',cut);B.classList.remove('away');busyIntro=false}
 else{push();scene?.instant()}
 badge();show()}
function live(){const i=readForm(),c=i.error?i:S.build(i);if(c.error){if(C&&!blank){blank=true;$('live').textContent='';push()}return c}C=c;blank=false;year=Math.min(Math.max(year,C.solar.y),C.solar.y+90);$('live').textContent=headline(c);push();return c}
$('form').addEventListener('input',()=>{$('err').textContent='';live()});
$('form').addEventListener('submit',e=>{e.preventDefault();const c=live(),er=c.error||(!radio('sex')&&'성별을 골라 주세요. 10년 흐름을 계산할 때만 써요.');if(er){$('err').textContent=er;return}document.activeElement?.blur();open()});
// 입력 화면으로 돌아간다. 내 정보를 고칠 때는 그만둘 수 있고, 탈퇴한 뒤에는 빈 칸으로 시작한다
function reseed(){const has=!!store.input;stage='seed';lens='all';sel=null;full=false;if(has)fillForm(store.input);else{$('form').reset();$('city').selectedIndex=0;$('err').textContent=''}
 $('fh').textContent=has?'내 정보 고치기':'언제 태어나셨나요?';$('sgo').textContent=has?'저장하기':'내 별 띄우기';$('cancel').hidden=!has;$('haveb').hidden=$('fnote').hidden=has;$('form').hidden=false;V.hidden=true;B.classList.remove('open','full');B.classList.add('seed');$('body').scrollTop=0;
 live();rest();scene?.lens('all');scene?.seed();insets()}
$('cancel').onclick=()=>{fillForm(store.input);live();open(true)};
$('tabs').onclick=e=>{const l=e.target.closest('button')?.dataset.l;if(l)goLens(l)};
$('close').onclick=close;$('read').onclick=()=>{quiet=false;show()};
// 자정을 넘겨 다시 열면 오늘을 새로 고친다
let stamp=new Date().toDateString();document.addEventListener('visibilitychange',()=>{const t=new Date().toDateString();if(!document.hidden&&t!==stamp){stamp=t;dayOff=0;if(stage==='full'){push();if(lens==='today'&&!sel)show()}}});
V.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('go' in d)go(d.go||null);else if('full' in d){full=true;show()}else if(d.next)go(d.next,true);else if(d.dd||d.dy){const p=people().find(p=>p.id===sel);if(d.dd){duoDay=+d.dd;$('duow').innerHTML=duoWeek(p)}else{duoYear=+d.dy;$('duoy').innerHTML=duoYears(p)}}else if(d.mo){mon=+d.mo;$('yv').innerHTML=yearView()}else if(d.day)setDay(+d.day);
 else if(d.yr){if(lens!=='time'||sel)goLens('time');setYear(+d.yr);$('body').scrollTop=0}
 else if(d.edit)openAdder(store.people.find(p=>String(p.pid)===d.edit));
 else if('prof' in d)openProfile();else if(d.del)drop(d.del,()=>{sel=null;goLens('all')})});
// 지도에서 내리기. 되돌릴 수 있다
function drop(pid,after){const was=store.people,p=was.find(p=>String(p.pid)===pid);if(!p)return;store.people=was.filter(q=>q!==p);save();push();after();toast(`${p.name} 별을 내렸어요.`,()=>{store.people=[...store.people,p];save();push();$('profile').open?profile():show()})}
V.addEventListener('input',e=>{if(e.target.id==='yr')setYear(+e.target.value)});
// 흐름 그래프는 어디를 잡고 밀어도 해가 바뀐다
{const pick=(el,e)=>{const r=el.getBoundingClientRect();setYear(C.solar.y+Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-FX)/(r.width-2*FX)))*90))};let on=null;
V.addEventListener('pointerdown',e=>{on=e.target.closest('.flow');if(on){on.setPointerCapture?.(e.pointerId);pick(on,e)}});V.addEventListener('pointermove',e=>{if(on)pick(on,e)});for(const k of ['pointerup','pointercancel'])V.addEventListener(k,()=>on=null)}
let toastT=0;function toast(t,undo,label='되돌리기'){const el=$('toast');([...document.querySelectorAll('dialog[open]')].at(-1)||B).append(el);el.firstElementChild.textContent=t;el.lastElementChild.textContent=label;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,6000);el.lastElementChild.onclick=()=>{el.hidden=true;undo()}}
/* 사람 추가와 고치기 */
$('pk').innerHTML=KIN.map(k=>`<option value="${k}">${kinName(k)}</option>`).join('');typing($('pb'),fmtDate);typing($('pt'),fmtTime);
function openAdder(p){editing=p||null;const n=v=>String(v).padStart(2,'0');$('at').textContent=p?'정보 고치기':'누구를 추가할까요?';$('pgo').textContent=p?'저장하기':'추가하기';$('pmore').hidden=!!p;$('pe').textContent='';
 if(p||!$('pn').value){$('pn').value=p?.name||'';$('pb').value=p?`${p.y}.${n(p.m)}.${n(p.d)}`:'';$('pt').value=p&&p.h!=null?`${n(p.h)}:${n(p.mi)}`:'';if(p)$('pk').value=p.kin;$('pc').value=p?.cal||'solar'}$('adder').showModal()}
$('add').onclick=()=>{if(group)$('pk').value=group;openAdder()};
$('pf').addEventListener('submit',e=>{e.preventDefault();
 const name=$('pn').value.trim(),d=readDate($('pb').value),tv=$('pt').value.trim(),t=tv?readTime(tv):{};
 const er=!name?'이름이나 별명을 넣어 주세요.':!d?'생년월일을 여덟 자리로 넣어 주세요. 예: 19930821':!t?'시각은 네 자리로 넣거나 비워 두세요.':!editing&&store.people.length>=60?'예순 명까지 추가할 수 있어요.':'';
 if(er){$('pe').textContent=er;return}
 const p={pid:editing?.pid||Date.now().toString(36),name,kin:$('pk').value,cal:$('pc').value,...d,...t},c=S.build(personInput(p));if(c.error){$('pe').textContent=c.error;return}
 store.people=editing?store.people.map(q=>q.pid===editing.pid?p:q):[...store.people,p];save();for(const i of ['pn','pb','pt'])$(i).value='';push();fonts(name);
 if(e.submitter===$('pmore')){$('pn').focus();toast(`${name} 별을 띄웠어요.`,()=>{store.people=store.people.filter(q=>q.pid!==p.pid);save();push();show();if($('profile').open)profile()});show();if($('profile').open)profile();return}
 $('adder').close();if($('profile').open)profile();else go('p'+p.pid);
 // 백업하지 않은 사람이 셋 이상 늘면 한 번만 알려 준다
 if(!editing&&!store.bk?.told&&store.people.length-(store.bk?.n||0)>=3){store.bk={...store.bk,told:1};save();toast(store.bk.n?'새로 더한 사람들도 백업해 둘까요?':'사람들을 백업해 둘까요?',()=>openVault('out'),'백업하기')}});
/* 백업: 내 정보와 사람들을 글자 한 덩어리로 바꾼다. 서버를 거치지 않고, 풀이와 점수는 불러온 뒤 다시 계산한다 */
const CAL=['solar','lunar','leap'],P2=v=>String(v).padStart(2,'0'),sumOf=s=>Math.floor(hash(s)*46656).toString(36).padStart(3,'0');
const ymd=o=>`${o.y}`.padStart(4,'0')+P2(o.m)+P2(o.d),hm=o=>o.h==null||o.unknown?'':P2(o.h)+P2(o.mi);
function packAll(){const i=store.input,o=[[ymd(i),hm(i),CAL.indexOf(i.cal),i.sex,i.city??0,i.night?1:0],store.people.map(p=>[p.name,KIN.indexOf(p.kin),ymd(p),hm(p),CAL.indexOf(p.cal)])];
 const b=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return `BS1.${b}.${sumOf(b)}`}
// 붙여 넣은 글은 믿지 않고 하나하나 다시 확인한다
function unpack(text){const t=text.replace(/\s+/g,''),m=t.match(/BS1\.([\w-]+)\.([0-9a-z]{3})/);
 if(!m)return {error:t.includes('BS1.')?'코드가 중간에 잘린 것 같아요. 처음부터 끝까지 다시 복사해 주세요.':'백업 코드를 찾지 못했어요. 복사해 둔 글을 통째로 붙여 넣어 주세요.'};
 if(sumOf(m[1])!==m[2])return {error:'코드가 잘리거나 바뀐 것 같아요. 처음부터 끝까지 다시 복사해 주세요.'};
 try{const [i,ps]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  const when=(d,t)=>{const a=readDate(String(d)),b=t?readTime(String(t)):{};return a&&b&&{...a,...b}},w=when(i[0],i[1]),city=CITY[i[4]]?i[4]:0;
  const input=w&&{...w,h:w.h??12,mi:w.mi??0,unknown:w.h==null,cal:CAL[i[2]]||'solar',sex:i[3]==='m'?'m':'f',lon:CITY[city][1]===''?null:CITY[city][1],city,night:!!i[5]};
  const people=ps.slice(0,60).map(([n,k,d,t,c])=>{const w=when(d,t),name=String(n).trim().slice(0,12);return w&&name&&{name,kin:KIN[k]||'그 밖',cal:CAL[c]||'solar',...w}}).filter(p=>p&&!S.build(personInput(p)).error);
  if(!input||S.build(input).error)throw 0;return {input,people}}catch{return {error:'이 코드는 읽을 수 없어요. 다른 백업이 있으면 그걸로 해 보세요.'}}}
const vault=$('vault'),same=p=>[p.name,ymd(p),p.cal].join();
function openVault(v){const first=!store.input;$('vk').hidden=first;$('vt').textContent=first?'백업 불러오기':'백업';$('vout').hidden=v!=='out';$('vin').hidden=v!=='in';$('vk').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('vm').textContent=$('ve').textContent='';
 if(v==='out'){const n=store.people.length,t=new Date();$('vn').textContent=`${n?`내 정보와 ${n}명을`:'내 정보를'} 코드로 담았어요. 복사해서 메모장이나 나에게 보내는 메시지에 붙여 두세요.${store.bk?.t?` 마지막 백업은 ${store.bk.t}이에요.`:''}`;$('vc').value=`별사이 백업 ${t.getFullYear()}.${P2(t.getMonth()+1)}.${P2(t.getDate())}${n?` (${n}명)`:''}\n${packAll()}`;$('vcopy').textContent='코드 복사하기'}
 else $('vh').textContent=first?'복사해 둔 글을 통째로 붙여 넣으면 내 별과 사람들이 돌아와요.':'복사해 둔 글을 통째로 붙여 넣어 주세요. 지금 있는 사람들은 그대로 두고, 없는 사람만 더해요.';
 if(!vault.open)vault.showModal()}
const backedUp=()=>{const t=new Date();if($('profile').open)setTimeout(profile);store.bk={n:store.people.length,t:`${t.getMonth()+1}월 ${t.getDate()}일`};save();$('vm').textContent='';$('vcopy').textContent='복사했어요'};
$('haveb').onclick=()=>openVault('in');$('vk').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)openVault(v)};
$('vc').onfocus=()=>$('vc').select();$('vc').addEventListener('copy',()=>setTimeout(backedUp));
$('vcopy').onclick=async()=>{try{await navigator.clipboard.writeText($('vc').value);return backedUp()}catch{}
 $('vc').focus();$('vc').select();let ok=false;try{ok=document.execCommand('copy')}catch{}if(!ok)$('vm').textContent='자동으로 복사하지 못했어요. 위 글을 길게 눌러 직접 복사해 주세요.'};
$('vin').addEventListener('submit',async e=>{e.preventDefault();const o=unpack($('vp').value);if(o.error){$('ve').textContent=o.error;return}
 const was=store.people,have=new Set(was.map(same)),add=o.people.filter(p=>!have.has(same(p))&&have.add(same(p))).slice(0,60-was.length).map((p,i)=>({pid:Date.now().toString(36)+'b'+i,...p}));
 const first=!store.input;store.people=[...was,...add];$('vp').value='';vault.close();fonts(add.map(p=>p.name).join(''));
 if(first){store.input=o.input;store.bk={n:add.length};fillForm(o.input);live();return open()}
 save();push();if($('profile').open)profile();else goLens('all');
 if(add.length)toast(`${add.length}명을 불러왔어요.`,()=>{const ids=new Set(add.map(p=>p.pid));store.people=store.people.filter(p=>!ids.has(p.pid));save();sel=null;push();$('profile').open?profile():goLens('all')});else toast('이미 모두 있는 사람들이에요.',()=>{},'확인')});
/* 내 프로필: 내 정보, 우주 스타일, 내 사람들, 저장에 대한 약속과 백업, 탈퇴 */
const pf=$('pfb');let pfAll=false,pfBye=false;
const calName={solar:'양력',lunar:'음력',leap:'음력 윤달'},clock=o=>o.unknown||o.h==null?'시각 모름':`${o.h<12?'오전':'오후'} ${o.h%12||12}시${o.mi?` ${o.mi}분`:''}`,face=(c,id)=>scene?`<img class="orb" src="${orb(c.me,id,id==='me'?216:96)}" alt="">`:`<span class="dot" style="color:var(--e${S.S_EL(c.me)})"><b>${X.STEM[c.me].w}</b></span>`;
function profile(){const i=store.input,P=people(),L=pfAll?P:P.slice(0,5),now=store.sky||'night',n=P.length;
 pf.innerHTML=`<div class="mecard">${art(C,'wide')}${face(C,'me')}<div><h2>${headline(C)}</h2><p>${i.y}년 ${i.m}월 ${i.d}일 ${calName[i.cal]}<br>${clock(i)} · ${CITY[i.city??0][0].split(' (')[0]} · ${i.sex==='m'?'남':'여'}</p></div></div><button type="button" class="plain wide2" data-p="edit">${ic('edit')}내 정보 고치기</button>
 <h3>우주 스타일</h3><div class="skies">${Object.entries(SKY).map(([k,[a,b]])=>`<button type="button" data-tone="${k}" aria-pressed="${k===now}"><i class="${k}"></i><b>${a}</b><span>${b}</span></button>`).join('')}</div>
 <h3>내 사람들${n?` <em>${n}명</em>`:''}</h3>${n?`<ul class="folk">${L.map(p=>{const o=store.people.find(q=>q.pid===p.pid);return `<li><button type="button" class="to" data-to="${p.id}">${art(p.c,'thumb')}<span>${esc(p.name)} <em class="ttl">${headline(p.c)}</em><em>${esc(kinName(p.kin))} · ${o.y}.${o.m}.${o.d} ${calName[o.cal]}</em></span></button><button type="button" class="sm" data-ed="${esc(p.pid)}" aria-label="${esc(p.name)} 정보 고치기">고치기</button><button type="button" class="sm" data-rm="${esc(p.pid)}" aria-label="${esc(p.name)} 지도에서 내리기">내리기</button></li>`}).join('')}</ul>${n>L.length?`<button type="button" class="plain wide2" data-p="all">나머지 ${n-L.length}명 보기</button>`:''}`:'<p class="mute">아직 더한 사람이 없어요.</p>'}<button type="button" class="plain wide2" data-p="add">${ic('plus')}사람 추가하기</button>
 <h3 class="vow">“당신의 인연은 당신만의 것입니다.”</h3><p class="mute">소중한 사람들의 생년월일과 관계 정보는 당신의 기기에만 저장됩니다.<br>별사이 운영자도 당신이 누구와의 궁합을 확인했는지 알 수 없습니다.</p>
 <button type="button" class="line-btn" data-p="out"><span>백업하기</span><em>${store.bk?.t?`마지막 ${store.bk.t}`:'아직 안 했어요'}</em>${ic('go')}</button><button type="button" class="line-btn" data-p="in"><span>백업 불러오기</span>${ic('go')}</button>
 ${pfBye?`<div class="bye" role="alertdialog" aria-labelledby="byeh"><h3 id="byeh">정말 탈퇴할까요?</h3><p>내 정보${n?`와 ${n}명의 별이`:'가'} 이 기기에서 모두 지워져요. 지운 뒤에는 되돌릴 수 없고, 백업해 둔 코드가 있을 때만 다시 불러올 수 있어요.</p><div><button type="button" class="plain" data-p="out">먼저 백업하기</button><button type="button" class="plain" data-p="stay">그만두기</button><button type="button" class="danger" data-p="leave">모두 지우고 탈퇴하기</button></div></div>`:`<button type="button" class="line-btn quiet" data-p="bye"><span>탈퇴하기</span>${ic('go')}</button>`}`}
function openProfile(){pfAll=pfBye=false;profile();$('profile').scrollTop=0;if(!$('profile').open)$('profile').showModal();rest()}
function leave(){try{localStorage.removeItem(KEY)}catch{}store={people:[]};dayOff=0;year=thisYear;mon=null;$('profile').close();for(const i of ['pn','pb','pt','vp'])$(i).value='';dressUp('night');scene?.paint(0);reseed();toast('모두 지웠어요.',()=>{},'확인')}
$('prof').onclick=openProfile;$('profile').addEventListener('close',rest);
pf.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;const k=d.p,D=$('profile');
 if(d.tone){if(d.tone!==(store.sky||'night')){setSky(d.tone);profile();pf.querySelector(`[data-tone=${d.tone}]`).focus()}}
 else if(d.to){D.close();go(d.to)}else if(d.ed)openAdder(store.people.find(p=>String(p.pid)===d.ed));else if(d.rm)drop(d.rm,()=>{if(sel==='p'+d.rm)sel=null;profile();show()});
 else if(k==='edit'){D.close();reseed()}else if(k==='add')openAdder();else if(k==='all'){pfAll=true;profile()}else if(k==='out'||k==='in')openVault(k);
 else if(k==='bye'||k==='stay'){pfBye=k==='bye';profile();if(pfBye)pf.querySelector('.bye').scrollIntoView({block:'end'})}else if(k==='leave')leave()});
/* 맞는 유형 창 */
let kind='day',typeDay=0;const tv=$('tv'),typesHome=()=>{tv.innerHTML=typeList(kind);$('types').scrollTop=0};
$('match').onclick=()=>{kind='day';typeDay=0;typesHome();$('types').showModal();rest()};
$('types').addEventListener('close',rest);
tv.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;if(d.kind){kind=d.kind;typesHome()}else if(d.td){const y=$('types').scrollTop;typeDay=+d.td;typesHome();$('types').scrollTop=y}else if(d.go){$('types').close();go(d.go)}else if(d.type){tv.innerHTML='<button type="button" class="back" data-home>'+ic('back')+'유형 목록</button>'+typeDetail(d.type);$('types').scrollTop=0}else if('home' in d)typesHome()});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.close()}));
// 찾기
const dlg=$('finder');function hits(){const q=$('q').value.trim();const one=p=>row(p.id,p.name,`${kinName(p.kin)} · ${X.ZONE[p.zone].long}`,String(p.score));if(!q){$('hits').innerHTML=[...people()].sort((a,b)=>b.score-a.score).map(one).join('');return}const T=G.nodes.filter(n=>n.kind!=='buddy').map(n=>({n,t:[n.label,n.word,n.sub,n.kind==='star'?X.STAR[n.id.slice(2)].k:''].join(' ')})).filter(o=>o.t.includes(q)).sort((a,b)=>(b.n.kind==='person')-(a.n.kind==='person')).slice(0,20);$('hits').innerHTML=T.map(o=>o.n.kind==='person'?one(people().find(p=>p.id===o.n.id)):row(o.n.id,o.n.label,o.n.sub||'','')).join('')||'<p class="mute">찾는 별이 없어요. 이름이나 별 이름으로 찾아보세요.</p>'}
$('find').onclick=()=>{$('q').value='';hits();dlg.showModal();dlg.scrollTop=0;if(!small())$('q').focus()};$('q').oninput=hits;$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('hits').querySelector('button')?.click()}};
dlg.onclick=e=>{const b=e.target.closest('[data-go]');if(b){dlg.close();go(b.dataset.go)}};
addEventListener('keydown',e=>{if(stage==='seed'||document.querySelector('dialog[open]'))return;const ty=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);if(e.key==='Escape'&&(sel||lens!=='all'))close();if(!ty&&e.key==='/'||(e.key==='k'&&(e.metaKey||e.ctrlKey))){e.preventDefault();$('find').click()}});
let wide=innerWidth>860;addEventListener('resize',()=>{const w=innerWidth>860;if(w!==wide){wide=w;show()}insets();drawFlow()});

/* ---------- 시작 ---------- */
const fonts=t=>document.fonts.load('700 60px "Byeolsai Serif"',t).then(()=>scene?.glyphReset()).catch(()=>{});
const FIELDS=['birth','time','city','night','cal-s','cal-l','cal-y','sex-f','sex-m','pn','pk','pb','pt','pc'];
const val=e=>/checkbox|radio/.test(e.type)?e.checked:e.value;
async function start(d){
 dressUp(store.sky==='day'?'day':'night');
 if(store.input)fillForm(store.input);
 const put=()=>d?.f?.forEach(([i,v])=>{const e=$(i);if(e)typeof v==='boolean'?e.checked=v:e.value=v});put();C=S.build({y:1995,m:5,d:17,h:14,mi:30,cal:'solar',sex:'f',lon:127});live();
 if(d?.year)year=Math.min(Math.max(d.year,C.solar.y),C.solar.y+90);dayOff=d?.dayOff||0;
 const boot=async()=>{scene=await window.createScene($('sky'),$('labels'),{pick:go,split:splitAt,dpr:store.dpr,tuned(v){store.dpr=+v.toFixed(2);if(store.input)save()}},TINT);scene.paint(store.sky==='day'?1:0);push();insets();
  const han=[...X.STEM,...X.BR].map(x=>x.h).join('');document.fonts.load('900 100px "Byeolsai Hanja"',han).then(()=>scene.glyphReset()).catch(()=>{});
  fonts([...X.STEM.map(x=>x.w),...X.BR.map(x=>x.a),...X.EL.map(x=>x.n),...Object.values(X.STAR).map(x=>x.w),...store.people.map(p=>p.name),'세0123456789'].join(''))};
 try{await boot()}catch(e){console.error(e);$('labels').innerHTML='<p style="position:absolute;left:28px;top:190px;max-width:20em">이 기기에서는 3D 지도를 그릴 수 없어요. 풀이는 그대로 읽을 수 있어요.</p>'}
 window.scene=scene;if(d?.stage==='full'||!d?.stage&&store.input&&!blank){await open(true);if(VIEWS[d?.lens])goLens(d.lens);if(d?.sel)go(d.sel);put()}}
window.claude?.hot?.snapshot?.(()=>({stage,lens,sel,year,dayOff,f:FIELDS.map($).filter(Boolean).map(e=>[e.id,val(e)])}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
