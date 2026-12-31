# 驗收正式版的一段：.venv 的 python tools/lofi6/accept.py <正式版資料夾> A2 <輸出資料夾>
# 抽 20 格拼圖（A2_sheet.png）、把 pops.py 列出的「單獨跳一下」前後四格拼起來（A2_pops.png）、量跟 A1 的兩個接點
import subprocess,sys,re,numpy as np
from PIL import Image
D=sys.argv[1].rstrip('/')+'/'; p=sys.argv[2]; S=sys.argv[3].rstrip('/')+'/'; V=D+p+'.mp4'
def grab(v,fs,w=1920,h=1080):
    fs=sorted(set(fs)); e='+'.join(f'eq(n,{f})' for f in fs)
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-vf',f"select='{e}',scale={w}:{h}",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,'u1').reshape(-1,h,w,3); return dict(zip(fs,x))
g=grab(V,range(40,1920,96),640,360)
fs=sorted(g); o=Image.new('RGB',(2000,281*5))
for i,f in enumerate(fs): o.paste(Image.fromarray(g[f]).resize((500,281)),((i%4)*500,(i//4)*281))
o.save(S+p+'_sheet.png')
ev=[]
for l in open(D+p+'.跳動.txt'):
    m=re.match(r'畫面位置 x=(\d+)~\d+ y=(\d+)~\d+：(\d+) 格 \[(.*?)\] 最大 ([\d.]+)',l)
    if m and int(m[3])<=6: ev+= [(int(f),int(m[1]),int(m[2]),float(m[5])) for f in m[4].split(',')[:2]]
ev=sorted(ev,key=lambda t:-t[3]); pick=[]
for t in ev:
    if all(abs(t[0]-q[0])>2 or abs(t[1]-q[1])>200 for q in pick): pick.append(t)
pick=pick[:10]; F=grab(V,[max(0,min(1919,f+k)) for f,*_ in pick for k in range(-1,3)]) if pick else {}
o=Image.new('RGB',(1940,240*5),'white')
for i,(f,x,y,_) in enumerate(pick):
    X=min(max(x-120,0),1600); Y=min(max(y-120,0),760)
    for k in range(4): o.paste(Image.fromarray(F[max(0,min(1919,f-1+k))][Y:Y+320,X:X+320]).resize((240,240)),((i%2)*980+k*240,(i//2)*240))
o.save(S+p+'_pops.png'); print(p,'單獨跳動',[(f,x,y,q) for f,x,y,q in pick])
a=grab(D+'A1.mp4',[0,1919]); b=grab(V,[0,1919]); d=lambda x,y:round(float(np.abs(x.astype(int)-y).mean()),2)
print('接點差 A1→'+p,d(a[1919],b[0]),p+'→A1',d(b[1919],a[0]),'A1 自己',d(a[1919],a[0]),'亮度差',d(b[0].mean((0,1)),a[0].mean((0,1))))
