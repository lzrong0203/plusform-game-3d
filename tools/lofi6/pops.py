"""找影片裡「突然跳一下」的地方：.venv 的 python tools/lofi6/pops.py <mp4>。落地、起跳、眨眼會列出來是正常的，其他位置要逐格看（12/31 喇叭黑圈每拍消失就是逐格看才發現）"""
import subprocess,numpy as np,sys
V=sys.argv[1]; w,h=960,540
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',V,'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout,'u1').reshape(-1,h,w)
n=len(x); B=20
d=np.stack([np.abs(x[(i+1)%n].astype('f4')-x[i]).reshape(h//B,B,w//B,B).mean((1,3)) for i in range(n)])   # 每塊每格變多少
# 「跳一下」＝這一格的變化比前後兩格都大很多
pre=np.roll(d,1,0); nxt=np.roll(d,-1,0); s=d-np.maximum(pre,nxt); rel=s/(np.maximum(pre,nxt)+1.5)
hit=np.argwhere((s>5)&(rel>1.2))
from collections import defaultdict
g=defaultdict(list)
for f,r,c in hit: g[(r//2,c//2)].append((int(f),round(float(s[f,r,c]),1)))
for (r,c),v in sorted(g.items(),key=lambda t:-len(t[1]))[:25]: 
    fs=sorted({f for f,_ in v}); print(f'畫面位置 x={c*2*B*2}~{(c+1)*2*B*2} y={r*2*B*2}~{(r+1)*2*B*2}：{len(fs)} 格',fs[:14],'最大',max(q for _,q in v))
print('總共',len(g),'區')
