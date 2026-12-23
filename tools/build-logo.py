"""로고 그림(tools/logo.webp)에서 남색 배경만 걷어내 투명한 PNG를 만든다. 그림의 모양과 색은 건드리지 않는다.
쓰는 법: python3 tools/build-logo.py   (pip install pillow numpy scipy)
만드는 것: icon-mark.png(앱 왼쪽 위), tools/logo-clear.png(크게 쓸 때)
배경은 테두리로 갈수록 서서히 밝아지다가 테두리에서 확 뛴다. 그래서 밝기가 아니라 가장 가파른 선을 경계로 삼는다."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rgb=np.asarray(Image.open(root+'/tools/logo.webp').convert('RGB')).astype(float);v=rgb.max(2)
lab,_=nd.label(v<96);out=lab==lab[0,0]                      # 확실한 배경: 바깥과 이어진 어두운 곳
body=nd.binary_erosion(nd.binary_opening(~out,iterations=3),iterations=26)   # 확실한 그림: 안쪽 깊은 곳
core=body|nd.binary_opening(nd.binary_fill_holes(v>236)&~out,iterations=1)   # 뾰족한 끝도 밝은 테두리로 잡는다
steep=np.maximum.reduce([nd.gaussian_gradient_magnitude(rgb[...,k],1) for k in range(3)])
m=np.zeros(v.shape,'int16');m[out]=1;m[core]=2
keep=nd.watershed_ift(np.clip(steep*4,0,65535).astype('uint16'),m,structure=np.ones((3,3),int))==2
keep=nd.binary_opening(nd.binary_fill_holes(keep&~out),iterations=1)|(keep&core)
# 별 꼭짓점 옆 좁은 틈: 번진 빛이 남으니, 테두리의 끊긴 곳을 메운 뒤 바깥에서 한 번 더 채워 비운다 (밝기, 메우는 폭)
y,x=np.mgrid[-6:7,-6:7]
for t,r in ((176,6),(165,2),(150,0)):
    lab,_=nd.label(~nd.binary_closing(v>=t,structure=y*y+x*x<=r*r));keep&=lab!=lab[0,0]
keep=nd.binary_opening(keep,iterations=1);keep=(nd.gaussian_filter(keep.astype(float),1.6)>.5)|(keep&(v>236))
lab,n=nd.label(keep);size=nd.sum(keep,lab,range(1,n+1));keep=np.isin(lab,1+np.flatnonzero(size>2000))
soft=np.clip(nd.gaussian_filter(keep.astype(float),1.2)*1.7-.55,0,1)   # 가장자리를 부드럽게
# 가장자리에 섞인 남색이 비치지 않게, 바로 안쪽 테두리 색을 바깥으로 이어 붙인다
deep=nd.binary_erosion(keep,iterations=2);i=nd.distance_transform_edt(~deep,return_distances=False,return_indices=True)
col=np.where(deep[...,None],rgb,rgb[i[0],i[1]])
im=Image.fromarray(np.dstack([col,soft*255]).round().astype('uint8'),'RGBA')
ys,xs=np.nonzero(soft>.02);cy,cx=(ys.min()+ys.max())/2,(xs.min()+xs.max())/2;h=int(max(np.ptp(ys),np.ptp(xs))/2*1.02)+1
im=im.crop((int(cx)-h,int(cy)-h,int(cx)+h,int(cy)+h));im.save(root+'/tools/logo-clear.png',optimize=True)
im.resize((144,144),Image.LANCZOS).save(root+'/icon-mark.png',optimize=True)
print('조각',int((size>2000).sum()),'크기',im.size,os.path.getsize(root+'/icon-mark.png'),os.path.getsize(root+'/tools/logo-clear.png'))
