// 3D 도구(three.js)에서 scene.js 가 실제로 쓰는 것만 골라 lib/three/three.js 로 묶는다. scene.js 에서 새 T.무엇 을 쓰면 다시 실행한다
// 쓰는 법: npm install 뒤에 npm run three   (three 가 다른 곳에 있으면 그 폴더를 덧붙인다)
import {build} from 'esbuild';
import {readFileSync,copyFileSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
const root=join(import.meta.dirname,'..'),pkg=resolve(process.argv[2]||join(root,'node_modules/three'));
const used=[...new Set(readFileSync(join(root,'scene.js'),'utf8').match(/\bT\.[A-Z]\w*/g))].map(n=>n.slice(2)).sort();
await build({stdin:{contents:`export {${used}} from ${JSON.stringify(join(pkg,'build/three.module.js'))}`,resolveDir:root},bundle:true,minify:true,format:'esm',legalComments:'inline',outfile:join(root,'lib/three/three.js')});
copyFileSync(join(pkg,'LICENSE'),join(root,'lib/three/LICENSE.txt'));
console.log(`${used.length}가지, ${Math.round(statSync(join(root,'lib/three/three.js')).size/1024)}KB`);
