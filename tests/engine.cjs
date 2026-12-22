// 만세력 계산을 공개 라이브러리 두 개와 견준다. node tests/engine.cjs (먼저 npm install)
const {Solar}=require('lunar-javascript');const K=require('korean-lunar-calendar');const KLC=K.default||K;
global.window={};require('vm').runInThisContext(require('fs').readFileSync(require('path').join(__dirname,'../saju.js'),'utf8'));const S=window.Saju;
// solar terms
const nm=['小寒','立春','惊蛰','清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪'];let mx=0;
for(let y=1900;y<=2050;y++)for(let k=0;k<12;k++){const t=Solar.fromYmd(y,k+1,15).getLunar().getJieQiTable();let q=Object.values(t).find(q=>q.getYear()==y&&q.getMonth()==k+1&&q.getDay()<12);const ref=Date.UTC(y,k,q.getDay(),q.getHour(),q.getMinute(),q.getSecond())/6e4-480;mx=Math.max(mx,Math.abs(S.solveLon((285+30*k)%360,Date.UTC(y,k,6)/6e4)-ref))}
console.log('절기 최대오차(분)',mx.toFixed(2));
// lunar
let bad=0,n=0;const kc=new KLC();for(let y=1900;y<=2049;y++)for(let m=1;m<=12;m++)for(const d of [1,15,29,30])for(const lp of [false,true]){const ok=kc.setLunarDate(y,m,d,lp);const r=S.lunarToSolar(y,m,d,lp);const q=kc.getSolarCalendar();const isLeap=ok&&kc.getLunarCalendar().intercalation;if(lp&&!isLeap){if(r)bad++;continue}n++;if(ok!==!!r||(r&&(r.y!=q.year||r.m!=q.month||r.d!=q.day)))bad++}
console.log('음력 비교',n,'불일치',bad);
// pillars vs lunar-javascript (feed it China time of the same instant for year/month; day/hour by wall clock)
let miss=0,c2=0;const G='甲乙丙丁戊己庚辛壬癸',Z='子丑寅卯辰巳午未申酉戌亥';const ex=[];
for(let i=0;i<20000;i++){const t=Date.UTC(1962,0,1)+Math.floor(Math.random()*(Date.UTC(2049,0,1)-Date.UTC(1962,0,1))/6e4)*6e4;const D=new Date(t);const a=[D.getUTCFullYear(),D.getUTCMonth()+1,D.getUTCDate(),D.getUTCHours(),D.getUTCMinutes()];if(a[0]==1987||a[0]==1988)continue;
const c=S.build({y:a[0],m:a[1],d:a[2],h:a[3],mi:a[4],cal:'solar',lon:null,sex:'m'});const cn=new Date(t-36e5);const e1=Solar.fromYmdHms(cn.getUTCFullYear(),cn.getUTCMonth()+1,cn.getUTCDate(),cn.getUTCHours(),cn.getUTCMinutes(),0).getLunar().getEightChar();const e2=Solar.fromYmdHms(...a,0).getLunar().getEightChar();e2.setSect(1);
const f=p=>G[p[0]]+Z[p[1]];const mine=[f(c.P.year),f(c.P.month),f(c.P.day),f(c.P.hour)].join(' ');const ref=[e1.getYear(),e1.getMonth(),e2.getDay(),e2.getTime()].join(' ');c2++;if(mine!==ref){miss++;ex.push(a.join('-')+' '+mine+' / '+ref+' near:'+c.nearTerm)}}
console.log('사주 비교',c2,'불일치',miss,ex.slice(0,5));
// luck vs lib
let lm=0,ld=0;for(let i=0;i<2000;i++){const y=1962+i%80,m=1+i%12,d=8+i%20;if(y==1987||y==1988)continue;for(const sx of ['m','f']){const c=S.build({y,m,d,h:10,mi:0,cal:'solar',lon:null,sex:sx});const yun=Solar.fromYmdHms(y,m,d,9,0,0).getLunar().getEightChar().getYun(sx=='m'?1:0,2);const q=yun.getDaYun();const g=c.luck.slice(0,5).map(l=>G[l.s]+Z[l.b]).join('');const r=q.slice(1,6).map(x=>x.getGanZhi()).join('');if(g!==r)lm++;const st=yun.getStartYear()+yun.getStartMonth()/12;ld=Math.max(ld,Math.abs(st-c.luck[0].age))}}
console.log('대운 불일치',lm,'시작나이 최대차(반올림 포함)',ld.toFixed(2));
// known: 1990-01-01 etc + distributions
const zone={near:0,mid:0,far:0},zp={near:0,mid:0,far:0};const pw={};const sc=[];let prev;const st={};const yf=[];
for(let i=0;i<3000;i++){const c=S.build({y:1950+i%65,m:1+(i*7)%12,d:1+(i*11)%28,h:(i*5)%24,mi:20,cal:'solar',lon:127,sex:'f'});pw[c.power]=(pw[c.power]||0)+1;for(let s=0;s<10;s++)zone[S.withStem(c,s).zone]++;for(let b=0;b<12;b++)zone[S.withBranch(c,b).zone]++;if(prev){const p=S.withPerson(c,prev);zp[p.zone]++;sc.push(p.score)}prev=c;for(const k in c.stars)st[k]=(st[k]||0)+1;yf.push(S.yearFlow(c,2026).score)}
// 점수가 한쪽으로 쏠리지 않는지 눈으로 본다
sc.sort((a,b)=>a-b);yf.sort((a,b)=>a-b);const q=a=>[0,.1,.25,.5,.75,.9,.999].map(p=>a[Math.floor(p*a.length)]);console.log(zone,zp,pw,'person',q(sc),'year',q(yf),st);
if(bad||lm){console.error('실패: 음력이나 대운이 기준과 다릅니다');process.exit(1)}
