// 배경에 쓰는 실제 밤하늘(sky.js)을 만든다. 별 목록과 옛 동양 별자리는 d3-celestial(BSD-3-Clause)에서 가져온다.
// node tools/build-sky.cjs <d3-celestial 폴더>
const fs=require('fs'),path=require('path'),src=process.argv[2],root=path.join(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(src,'data',f),'utf8')).features;
const LIMIT=5.4,ra=v=>((v%360)+360)%360,u16=v=>Math.max(0,Math.min(65535,Math.round(v)));
const stars=read('stars.6.json').map(s=>({a:ra(s.geometry.coordinates[0]),d:s.geometry.coordinates[1],m:s.properties.mag,b:+s.properties.bv||0}));
const keep=new Set(stars.filter(s=>s.m<=LIMIT)),extra=new Map();
// 별자리 선의 끝은 가장 가까운 별에 붙인다. 가까운 별이 없으면 어두운 별을 하나 둔다
const snap=([x,d])=>{const a=ra(x),c=Math.cos(d*Math.PI/180);let best=null,bd=.35;for(const s of stars){const dd=Math.abs(s.d-d);if(dd>=bd)continue;const da=Math.abs(((s.a-a+540)%360)-180)*c,q=Math.hypot(da,dd);if(q<bd){bd=q;best=s}}
 if(best){keep.add(best);return best}const k=a.toFixed(2)+d.toFixed(2);if(!extra.has(k))extra.set(k,{a,d,m:5.6,b:.4});return extra.get(k)};
const seg=[];for(const f of read('constellations.lines.cn.json'))for(const line of f.geometry.coordinates)for(let i=1;i<line.length;i++){const p=snap(line[i-1]),q=snap(line[i]);if(p!==q)seg.push([p,q])}
const all=[...keep,...extra.values()].sort((p,q)=>p.m-q.m),S=Buffer.alloc(all.length*6),L=Buffer.alloc(seg.length*8);
const put=(b,o,s)=>{b.writeUInt16LE(u16(s.a/360*65535),o);b.writeUInt16LE(u16((s.d+90)/180*65535),o+2)};
all.forEach((s,i)=>{put(S,i*6,s);S[i*6+4]=Math.max(0,Math.min(255,Math.round((s.m+1.5)*30)));S[i*6+5]=Math.max(0,Math.min(255,Math.round((s.b+.4)*100)))});
seg.forEach(([p,q],i)=>{put(L,i*8,p);put(L,i*8+4,q)});
fs.writeFileSync(path.join(root,'sky.js'),`/* tools/build-sky.cjs 가 만든 파일. 실제 밤하늘: 맨눈에 보이는 별과 옛 동양 별자리의 선. 출처와 사용 조건은 lib/sky/LICENSE.txt\n   stars: 별마다 적경 u16, 적위 u16, (등급+1.5)*30, (색지수+.4)*100   lines: 선마다 양 끝의 적경 u16, 적위 u16 */\nwindow.Sky={stars:'${S.toString('base64')}',lines:'${L.toString('base64')}'};\n`);
fs.mkdirSync(path.join(root,'lib/sky'),{recursive:true});fs.writeFileSync(path.join(root,'lib/sky/LICENSE.txt'),'sky.js 의 별 목록과 별자리 선은 d3-celestial 에서 가져와 줄인 것이다. (https://github.com/ofrohn/d3-celestial)\n\n'+fs.readFileSync(path.join(src,'LICENSE'),'utf8'));
console.log('별',all.length,'선',seg.length,'덧댄 별',extra.size,'sky.js',fs.statSync(path.join(root,'sky.js')).size);
