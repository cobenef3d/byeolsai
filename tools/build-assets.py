"""앱 안에 넣을 글꼴과 3D 도구를 만든다. 앱 글을 많이 고친 뒤에 다시 실행하면 된다.
쓰는 법: python3 tools/build-assets.py <글꼴 원본 폴더> <three npm 폴더>   (pip install fonttools brotli)
core = 앱 글에 실제로 나오는 글자(처음에 받음), more = 사람 이름에 쓰일 나머지 한글 2350자(필요할 때만 받음)"""
import sys,os,re,glob,shutil
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from concurrent.futures import ProcessPoolExecutor
src,three=sys.argv[1:3];root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text=''.join(open(f,encoding='utf8').read() for f in glob.glob(root+'/*.*'))
hanja={c for c in text if '\u4e00'<=c<='\u9fff'}
core={c for c in text if ord(c)>31}-hanja|{chr(i) for i in range(32,127)}
ks=set()
for a in range(0xB0,0xC9):
    for b in range(0xA1,0xFF):
        try: ks.add(bytes([a,b]).decode('euc-kr'))
        except UnicodeDecodeError: pass
jamo={chr(i) for i in range(0x3131,0x3164)}
more=(ks|jamo)-core
def rng(cs):
    o=sorted(map(ord,cs));r=[];i=0
    while i<len(o):
        j=i
        while j+1<len(o) and o[j+1]==o[j]+1:j+=1
        r.append(f'U+{o[i]:x}'+(f'-{o[j]:x}' if j>i else ''));i=j+1
    return ','.join(r)
def make(job):
    file,out,chars,fam,wght=job
    f=TTFont(f'{src}/{file}')
    op=subset.Options();op.flavor='woff2';op.layout_features=['kern','liga','ccmp','locl','mark','mkmk','calt'];op.name_IDs=['*'];op.hinting=False
    s=subset.Subsetter(op);s.populate(unicodes=[ord(c) for c in chars]);s.subset(f)
    if wght: f=instancer.instantiateVariableFont(f,{'wght':wght})  # 글자를 먼저 줄여야 빠르다
    # 고친 글꼴에는 원래 이름을 쓰지 않는다(OFL 예약 이름 규칙)
    for n in f['name'].names:
        if n.nameID in (1,3,4,6,16,18,21,25): n.string=fam.replace(' ','') if n.nameID in (6,25) else fam
    f.flavor='woff2';f.save(f'{root}/fonts/{out}.woff2')
    return out,os.path.getsize(f'{root}/fonts/{out}.woff2'),rng(set(map(chr,f.getBestCmap()))&set(chars))
SANS,SERIF,HAN='Byeolsai Sans','Byeolsai Serif','Byeolsai Hanja'
base=[('IBMPlexSansKR-Regular.ttf','sans-400',SANS,'400',None),('IBMPlexSansKR-Medium.ttf','sans-500',SANS,'500',None),('IBMPlexSansKR-Bold.ttf','sans-700',SANS,'700',None),('Hahmlet-VF.ttf','serif',SERIF,'500 700',(500,700))]
jobs=[(f,f'{o}-{k}',c,fam,w) for f,o,fam,_,w in base for k,c in (('core',core),('more',more))]+[('NotoSerifKR-VF.ttf','hanja',hanja,HAN,900)]
meta=[(fam,css) for _,_,fam,css,_ in base for _ in 'ab']+[(HAN,'900')]
if __name__=='__main__':
    os.makedirs(root+'/fonts',exist_ok=True)
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(make,jobs))
    css='/* tools/build-assets.py 가 만든 파일. 글꼴 사용 조건은 LICENSE.txt */\n'
    for (o,n,r),(fam,w) in zip(R,meta):
        css+=f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url({o}.woff2) format("woff2");unicode-range:{r}}}\n';print(o,n)
    open(root+'/fonts/fonts.css','w',encoding='utf8').write(css)
    lic='Byeolsai Sans / Serif / Hanja are subsets of the fonts below, renamed as the SIL Open Font License asks.\n\n'
    for t,n in (('ibmplexsanskr','Byeolsai Sans, from IBM Plex Sans KR'),('hahmlet','Byeolsai Serif, from Hahmlet'),('notoserifkr','Byeolsai Hanja, from Noto Serif KR')): lic+=f'==== {n} ====\n'+open(f'{src}/OFL-{t}.txt',encoding='utf8').read()+'\n\n'
    open(root+'/fonts/LICENSE.txt','w',encoding='utf8').write(lic)
    # three.js: 쓰는 파일과 그 파일이 부르는 파일만
    todo=['build/three.module.min.js']+['examples/jsm/postprocessing/%s.js'%n for n in ('EffectComposer','RenderPass','UnrealBloomPass')];seen=set()
    while todo:
        p=todo.pop()
        if p in seen: continue
        seen.add(p);d=f'{root}/lib/three/{p}';os.makedirs(os.path.dirname(d),exist_ok=True);shutil.copy(f'{three}/{p}',d)
        for m in re.findall(r"from\s*['\"](\.[^'\"]+)['\"]",open(d,encoding='utf8').read()): todo.append(os.path.normpath(os.path.join(os.path.dirname(p),m)))
    if os.path.exists(three+'/LICENSE'): shutil.copy(three+'/LICENSE',root+'/lib/three/LICENSE.txt')
    print(len(core),len(more),len(hanja),'three files',len(seen))
