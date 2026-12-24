# Tách người khỏi tranh máy nhà tô lại (nền xanh lá, .cache/m) → .cache/s/<mã>.png, 1024 × 1536 có độ trong, cùng khổ với tranh Codex để khop.py canh. Tách theo độ xanh lá nên bóng dưới giày cũng đi theo nền.
# Chạy: $PY tach.py [mã…]
import sys,os,glob,numpy as np,cv2
g_=lambda x,s: cv2.GaussianBlur(x.astype(np.float32),(0,0),s); o=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k))
def lan(x,m,ss): # màu trung bình quanh đó, chỉ lấy ở chỗ m; vùng gần không có thì nới ra
    r=None
    for s in ss:
        w=g_(m,s); y=g_(x*m[...,None],s)/(w[...,None]+1e-4); t=np.clip(w*12,0,1)[...,None]
        if r is None: r=y*0; con=np.ones_like(t)
        r+=y*t*con; con=con*(1-t)
    return r+y*con
def tach(B):
    h,w=B.shape[:2]; c=B.astype(np.float32); m_=g_(c,.7); K=(m_[...,1]-np.maximum(m_[...,0],m_[...,2]))/np.maximum(m_[...,1],14); mep=np.zeros((h,w),bool); mep[:,:int(w*.04)]=mep[:,-int(w*.04):]=True; K0=np.median(K[mep]); kn=K/K0; G0=np.median(m_[mep,1])
    s=(kn<.45).astype(np.uint8); s=cv2.morphologyEx(s,cv2.MORPH_OPEN,o(3)); n,l,st,_=cv2.connectedComponentsWithStats(s); s=(l==1+np.argmax(st[1:,4])).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(1-s) # lỗ li ti trong người (vệt xanh hắt) thì lấp, khoảng hở thật (đủ to và xanh hẳn) thì giữ
    for i in range(1,n):
        if st[i,4]<40 or np.percentile(kn[l==i],80)<.75 or m_[l==i,1].mean()<.45*G0: s[l==i]=1
    nen=(cv2.erode(1-s,o(5))>0)&(kn>.8); bg=lan(c,nen.astype(np.float32),(3,8,25,90)); chac=cv2.erode(s,o(7)).astype(np.float32); f_=lan(c,chac,(2.5,6,14,40))
    v=f_-bg; al=((c-bg)*v).sum(-1)/((v*v).sum(-1)+1e-3); band=(cv2.dilate(s,o(7))-cv2.erode(s,o(7)))>0; al=np.where(band,np.clip((al-.06)/.88,0,1),s)
    fg=np.where((al>.35)[...,None],(c-(1-al)[...,None]*bg)/np.maximum(al,.35)[...,None],f_); t=np.clip((al-.5)/.45,0,1)[...,None]; fg=fg*t+f_*(1-t); fg=np.where((cv2.erode(s,o(7))>0)[...,None],c,fg)
    xl=lambda x: x[...,1]-(x[...,0]+x[...,2])/2 # khử xanh lá hắt lên mép: không xanh hơn phần bên trong
    gan=np.clip(1-cv2.distanceTransform(s,cv2.DIST_L2,5)/14,0,1); thua=np.maximum(0,xl(fg)-np.maximum(xl(f_),-60)-3)*gan; fg[...,1]-=thua; fg[...,1]=np.minimum(fg[...,1],np.maximum(fg[...,0],fg[...,2]))
    W2=round(w*1536/h); pm=cv2.resize(np.dstack([fg*al[...,None],al]).astype(np.float32),(W2,1536),interpolation=cv2.INTER_CUBIC); a2=np.clip(pm[...,3],0,1); col=np.where((a2>.02)[...,None],pm[...,:3]/np.maximum(a2,.02)[...,None],cv2.resize(f_,(W2,1536))); ra=np.zeros((1536,1024,4),np.uint8); x0=(1024-W2)//2; k=np.clip(np.dstack([col,a2*255]),0,255); ra[:,max(0,x0):x0+W2]=k[:,max(0,-x0):max(0,-x0)+1024]; return ra
if __name__=='__main__':
    C=os.path.dirname(os.path.abspath(__file__))+'/.cache'; os.makedirs(C+'/s',exist_ok=True)
    for i in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(C+'/m/n*.png')): cv2.imwrite(f'{C}/s/{i}.png',tach(cv2.imread(f'{C}/m/{i}.png'))); print(i)
