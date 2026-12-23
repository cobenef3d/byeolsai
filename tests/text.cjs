// 글이 비거나 되풀이되지 않는지 잰다. node tests/text.cjs [day|me|flow|types|people] , SHOW=1 이면 글을 그대로 보여 준다.
// 다른 판과 견주려면 ROOT=<그 폴더> 를 준다. app.js 를 화면 없이 불러와 안쪽 함수를 직접 부른다.
const fs=require('fs'),path=require('path'),ROOT=process.env.ROOT||path.join(__dirname,'..');
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='length'?0:k==='style'?{setProperty(){}}:k==='classList'?{toggle(){},contains(){return false},add(){},remove(){}}:el(),set:()=>true,apply:()=>el()});
Object.assign(global,{window:{createScene:async()=>{throw 0}},document:{getElementById:el,body:el(),querySelector:el,querySelectorAll:()=>[],addEventListener(){},createElement:el,fonts:{load:async()=>{}}},addEventListener(){},localStorage:{getItem:()=>null,setItem(){}},innerWidth:390,innerHeight:800});
for(const f of ['saju','words','pairs','bond','self','daily','flow','types','art'])require(path.join(ROOT,f+'.js'));
const app=new Function(fs.readFileSync(path.join(ROOT,'app.js'),'utf8').replace(/window\.claude\?\.hot\?\.ready\?[^\n]*/,'').replace(/\}\s*$/,`
 stage='full';return {S,set(i){C=S.build(i);store.people=[];calcTypes();buildGraph()},day(i){dayOff=i;return VIEWS.today()},me:()=>VIEWS.me(),year(y){year=y;return yearView()},time:()=>VIEWS.time(),
  born:()=>C.solar.y,luck:()=>(C.luck||[]).map((_,i)=>detail('l'+i)),types:()=>types.map(t=>typeDetail(t.id)),lists:()=>['stem','br'].map(k=>typeList(k)),pals:n=>[...Array(n)].map((_,i)=>pals(day(i))),
  people(P){store.people=P;calcTypes();buildGraph();return people().map(p=>personDetail(p.id))}}}`))();
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),who=(a=1955,b=2010)=>({y:rnd(a,b),m:rnd(1,12),d:rnd(1,28),h:rnd(0,23),mi:0,cal:'solar',sex:rnd(0,1)?'f':'m',lon:127,unknown:Math.random()<.15});
const ME={y:1995,m:5,d:17,h:14,mi:30,cal:'solar',sex:'f',lon:127};let bad=0;
// 화면에 보이는 문장만 남긴다: 제목, 버튼, 그래프, 점수 이유, 시간대, 끝의 안내문은 뺀다
const plain=h=>h.replace(/<svg.*?<\/svg>/gs,''),lines=h=>new Set(plain(h).replace(/<h3[^>]*>왜 이 .*$/s,'').replace(/<h[34].*?<\/h[34]>|<dt.*?<\/dt>|<button.*?<\/button>|<div class="key">.*?<\/div>|<dd>[^<]*반까지<\/dd>|아는 사람을 추가하면[^<]*|<span class="pill">.*?<\/span>|<div class="note"><b>.*?<\/b>|<p class="mute small.*$/gs,'').replace(/<[^>]+>/g,'\n').split(/[.\n]/).map(x=>x.trim()).filter(x=>x.length>9));
const check=h=>{const t=plain(h).replace(/<[^>]+>/g,' '),m=t.match(/.{0,30}(undefined|NaN|\[object).{0,20}/);if(m&&++bad<5)console.log('  빈 글:',m[0]);return h};
const share=A=>{let k=0,n=0;const Q=A.map(h=>lines(check(h)));Q.forEach((a,i)=>Q.forEach((b,j)=>{if(i===j||!a.size)return;let c=0;a.forEach(x=>b.has(x)&&c++);k+=c/a.size;n++}));return n?k/n*100:0};
const avg=(n,f)=>{let s=0;for(let i=0;i<n;i++)s+=f();return s/n},seq=(n,f)=>[...Array(n)].map((_,i)=>f(i)),p=x=>x.toFixed(1)+'%',size=h=>plain(h).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').length;
const show=(...A)=>process.env.SHOW&&A.forEach(h=>console.log('\n#####',plain(h).replace(/<\/(h2|h3|p|dt|dd|div|b|li)>/g,'\n').replace(/<[^>]+>/g,'').replace(/\n\s*\n/g,'\n')));
let fail=0;const limit=(name,v,max)=>{const no=v>max;if(no)fail++;console.log(`${no?'✗':'✓'} ${name} ${p(v)} (${max}% 이하)`)};
const T={
 day(){limit('오늘: 이웃한 이레 사이 겹침',avg(25,()=>{app.set(who());return share(seq(7,app.day))}),4);limit('오늘: 한 달 사이 겹침',avg(10,()=>{app.set(who());return share(seq(30,app.day))}),9);app.set(ME);show(app.day(0),app.day(1))},
 me(){const A=seq(200,()=>{app.set(who());return app.me()});limit('나: 서로 다른 사람 사이 겹침',share(A),9);console.log('  글자 수',size(A[0]));app.set(ME);show(app.me())},
 flow(){limit('흐름: 이웃한 다섯 해 겹침',avg(25,()=>{app.set(who(1955,2004));return share(seq(5,i=>app.year(2027+i)))}),6);limit('흐름: 큰 흐름끼리 겹침',avg(25,()=>{app.set(who(1955,2004));return share(app.luck())}),5);
  for(let r=0;r<10;r++){app.set(who(1955,2004));for(let y=0;y<=90;y++)check(app.year(app.born()+y));check(app.time())}app.set(ME);show(app.year(1999),app.year(2026),app.luck()[3])},
 types(){limit('유형: 한 사람이 보는 스물두 유형 겹침',avg(25,()=>{app.set(who());app.lists().forEach(check);return share(app.types())}),2);
  let least=99,sum=0,far=0;for(let r=0;r<25;r++){app.set(who());const q=app.pals(30);far+=q.filter(x=>x.br.zone==='far'||x.stem.zone==='far').length;for(const k of ['br','stem'])for(let i=0;i<24;i++){const n=new Set(q.slice(i,i+7).map(x=>x[k].id)).size;least=Math.min(least,n);sum+=n/24/50}}
  console.log(`  오늘의 짝: 이레에 평균 ${sum.toFixed(1)}가지, 가장 적을 때 ${least}가지, 먼 유형이 나온 날 ${far}`);if(least<4)fail++;app.set(ME);show(app.types()[0],app.types()[21])},
 people(){app.set(ME);const K=['연인','친구','가족','동료','상사','그 밖'],make=(n,k)=>app.people(seq(n,i=>({pid:'q'+i,name:'하늘',kin:k||K[i%6],cal:'solar',y:rnd(1955,2010),m:rnd(1,12),d:rnd(1,28),h:rnd(0,23),mi:0})));
  const all=seq(10,()=>make(60,'친구')).flat().map(h=>check(h).replace(/data-\w+="[^"]*"/g,''));console.log('  풀이',all.length,'가운데 서로 다른 풀이',new Set(all).size);limit('사람: 한 지도에 올린 친구 열두 명 겹침',avg(15,()=>share(make(12,'친구'))),11);show(make(1,'친구')[0])}};
T.three=()=>{// 줄여 담은 3D 도구에 scene.js 가 쓰는 것이 모두 들어 있는지
 const lib=fs.readFileSync(path.join(ROOT,'lib/three/three.js'),'utf8'),has=new Set((lib.match(/export\{([^}]*)\}/g)||[]).join().match(/\w+(?=[,}])/g)),need=[...new Set(fs.readFileSync(path.join(ROOT,'scene.js'),'utf8').match(/\bT\.[A-Z]\w*/g))].map(n=>n.slice(2)),miss=need.filter(n=>!has.has(n));
 console.log(miss.length?`✗ lib/three 에 없는 것 ${miss} (npm run three)`:`✓ 3D 도구 ${need.length}가지 모두 있음`);if(miss.length)fail++};
const only=process.argv[2];for(const k in T)if(!only||k===only)T[k]();
console.log(bad?`✗ 빈 글 ${bad}`:'✓ 빈 글 없음');process.exitCode=fail||bad?1:0;
