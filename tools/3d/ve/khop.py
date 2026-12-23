# Canh ảnh AI vẽ vào khung 3D rồi xuất ảnh cho web: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/khop.py [mã…]   (cần numpy, scipy, opencv-python)
# Đọc .cache/v/<mã>.png (ảnh vẽ, nền trong) và .cache/k/<mã>.png (khung), ra public/assets/3d/ve/<mã>.webp: nửa trái là màu (loang ra ngoài viền), nửa phải là độ trong.
# Mỗi điểm trên viền khung (viền người, mép vải, mép dải xanh) tìm viền cùng loại gần nhất trên ảnh vẽ theo pháp tuyến; độ dời là mặt mượt nhất đi qua các chỗ lệch đó, nên mặt, cơ, nếp vải không bị méo.
import sys,glob,os,numpy as np,cv2; from scipy import sparse; from scipy.sparse.linalg import splu
X0,RONG,O=190,624,12 # X0, RONG: như KHUNG trong src/scripts/body-view.js; O: cỡ ô lưới dời (px)
D=os.path.dirname(os.path.abspath(__file__)); C=D+'/.cache'; RA=D+'/../../../public/assets/3d/ve'; os.makedirs(C+'/g',exist_ok=True)
def tai(f): i=cv2.imread(f,-1).astype(np.float32); return i[...,:3],i[...,3]/255
def nhan(c,a,sex):
    h=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); H,Sa,V=[h[...,k].astype(np.float32) for k in range(3)]; y=np.arange(c.shape[0])[:,None]
    xanh=(H>98)&(H<135)&(Sa>75)&(a>.5)&(y>(200 if sex=='nu' else 540)); dai=xanh&(V>165)&(Sa>150)
    m=lambda b,o,d: cv2.morphologyEx(cv2.morphologyEx(b.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((d,d),np.uint8)),cv2.MORPH_OPEN,np.ones((o,o),np.uint8)).astype(np.float32)
    dai=m(dai,1,3); dai=cv2.morphologyEx(dai,cv2.MORPH_OPEN,np.ones((5,41),np.uint8)) # chỉ giữ dải ngang, bỏ sọc bên hông
    return [a,m(xanh,5,7),dai]
def lay(im,p): return cv2.remap(im,p[:,0].astype(np.float32)[None],p[:,1].astype(np.float32)[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)[0]
def vien(m,buoc=3):
    g=cv2.GaussianBlur(m,(0,0),1.2); gx,gy=cv2.Sobel(cv2.GaussianBlur(m,(0,0),2.5),cv2.CV_32F,1,0),cv2.Sobel(cv2.GaussianBlur(m,(0,0),2.5),cv2.CV_32F,0,1); P=[]
    for c in cv2.findContours((g>.5).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)[0]:
        if len(c)>40: P.append(c[::buoc,0].astype(np.float64))
    if not P: return np.zeros((0,2)),np.zeros((0,2))
    p=np.vstack(P); n=-np.stack([lay(gx,p),lay(gy,p)],1); l=np.hypot(*n.T); k=l>.3; return p[k],(n[k].T/l[k]).T
def luoi(h,w):
    nh,nw=h//O+2,w//O+2; I=np.arange(nh*nw).reshape(nh,nw); D=[]
    for a,b,c in ((I[:,:-2],I[:,1:-1],I[:,2:]),(I[:-2],I[1:-1],I[2:])): D.append((a.ravel(),b.ravel(),c.ravel()))
    R=[]; 
    for a,b,c in D: k=len(a); r=np.arange(k); R.append(sparse.csr_matrix((np.r_[np.ones(k),-2*np.ones(k),np.ones(k)],(np.r_[r,r,r],np.r_[a,b,c])),shape=(k,nh*nw)))
    B=sparse.vstack(R); return nh,nw,(B.T@B)
def noi(p,nh,nw):
    x,y=p[:,0]/O,p[:,1]/O; i,j=np.clip(np.floor(x).astype(int),0,nw-2),np.clip(np.floor(y).astype(int),0,nh-2); u,v=x-i,y-j; k=len(p); r=np.arange(k)
    return sparse.csr_matrix((np.r_[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v],(np.r_[r,r,r,r],np.r_[j*nw+i,j*nw+i+1,(j+1)*nw+i,(j+1)*nw+i+1])),shape=(k,nh*nw))
def truong(G,h,w): 
    y,x=np.mgrid[0:h,0:w].astype(np.float32); return np.dstack([cv2.remap(G[...,k].astype(np.float32),x/O,y/O,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE) for k in (0,1)])
def khop(K,V,neo=None):
    h,w=K[0].shape; nh,nw,L=luoi(h,w); T=np.zeros((h,w,2),np.float32); Vm=[cv2.GaussianBlur(v,(0,0),1.2) for v in V]; P=[vien(k) for k in K]
    for tam,cung in ((22,60.),(12,14.),(7,5.),(5,3.)):
        A,b,wt=[],[],[]
        for (p,n),v,he in zip(P,Vm,(1.,.8,.5)):
            if not len(p): continue
            q=p+np.stack([lay(T[...,0],p),lay(T[...,1],p)],1); S=np.arange(-tam,tam+.25,.5); X=(q[:,None]+n[:,None]*S[None,:,None]).reshape(-1,2); m=np.concatenate([lay(v,c) for c in np.array_split(X,len(X)//30000+1)]).reshape(len(p),-1) # cv2.remap giới hạn 32767 cột
            ngang=(m[:,:-1]>=.5)&(m[:,1:]<.5); g=np.where(ngang,np.abs(S[:-1]+.25),1e9); k=g.argmin(1); d=S[k]+.25; ok=g[np.arange(len(p)),k]<1e8
            i=np.where(ok)[0]; q2=(q+n*d[:,None])[i]; gx=lay(cv2.Sobel(cv2.GaussianBlur(v,(0,0),2),cv2.CV_32F,1,0),q2); gy=lay(cv2.Sobel(cv2.GaussianBlur(v,(0,0),2),cv2.CV_32F,0,1),q2); c=-(gx*n[i,0]+gy*n[i,1])/np.maximum(np.hypot(gx,gy),1e-6); i=i[c>.75]
            toc=(p[i,1]<205)&(he==1.); t0=(q[i]-p[i]); s=(t0*n[i]).sum(1)+d[i]; M=noi(p[i],nh,nw); A.append((M,n[i])); b.append(s); wt.append(he*np.where(toc,.35,1.)*np.minimum(1,8/(np.abs(d[i])+4)))
        nn=nh*nw; H=sparse.block_diag([L,L]).tocsc()*cung+sparse.identity(2*nn,format='csc')*1e-3; r=np.zeros(2*nn)
        for (M,n),s,q in zip(A,b,wt): J=sparse.hstack([sparse.diags(n[:,0])@M,sparse.diags(n[:,1])@M]).tocsr(); W=sparse.diags(q); H=H+(J.T@W@J).tocsc(); r+=J.T@(q*s)
        if neo is not None:
            p,t,q=neo; M=noi(p,nh,nw); W=sparse.diags(q); Z=(M.T@W@M).tocsc(); H=H+sparse.block_diag([Z,Z]).tocsc(); r+=np.r_[M.T@(q*t[:,0]),M.T@(q*t[:,1])]
        x=splu(H.tocsc()).solve(r); T=truong(np.dstack([x[:nn].reshape(nh,nw),x[nn:].reshape(nh,nw)]),h,w)
    return T
def nan(c,a,T):
    h,w=a.shape; y,x=np.mgrid[0:h,0:w].astype(np.float32); r=cv2.remap(np.dstack([c*a[...,None],a*255]),x+T[...,0],y+T[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); a=np.clip(r[...,3]/255,0,1); return np.clip(r[...,:3]/np.maximum(a,1e-3)[...,None],0,255),a
def lech(a,b):
    A,B=[(m>.5).astype(np.uint8)*255 for m in (a,b)]; e=cv2.Canny(B,50,150); d=cv2.distanceTransform(255-e,cv2.DIST_L2,5)[cv2.Canny(A,50,150)>0]; return d.mean(),np.percentile(d,90),d.max()
def loang(c,a):
    # màu ngoài viền lấy theo màu trong viền (bỏ 2 px mép đã pha nền) để xoay nhẹ không lòi nền
    trong=(a>.97).astype(np.float32); o=c*trong[...,None]; kq=c.copy(); co=trong>0
    for s in (1.5,3,6,12,24,48,96): A=cv2.GaussianBlur(o,(0,0),s); W=cv2.GaussianBlur(trong,(0,0),s); m=(~co)&(W>.02); kq[m]=A[m]/W[m][:,None]; co|=m
    kq[~co]=c[trong>0].mean(0); return kq
def xuat(i,c,a,q=88):
    M=np.repeat((a*255)[...,None],3,2); cv2.imwrite(f'{RA}/{i}.webp',np.clip(np.hstack([loang(c,a)[:,X0:X0+RONG],M[:,X0:X0+RONG]])+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def don(a):
    d=cv2.distanceTransform((a<.9).astype(np.uint8),cv2.DIST_L2,5); y=np.arange(a.shape[0])[:,None]; xa=np.where(y<215,16.,5.); return (a*np.clip((xa*1.6-d)/(xa*.6),0,1)).astype(np.float32)
def canhchung(c,a,ak):
    # AI hay vẽ lệch cả người vài chục px: dời cả ảnh về chỗ chồng khít khung nhất trước đã
    m=60; r=cv2.matchTemplate(cv2.copyMakeBorder(ak,m,m,m,m,cv2.BORDER_CONSTANT,value=0),a,cv2.TM_CCORR_NORMED); y,x=np.unravel_index(r.argmax(),r.shape); M=np.float32([[1,0,x-m],[0,1,y-m]]); h,w=a.shape
    p=cv2.warpAffine(np.dstack([c*a[...,None],a]),M,(w,h)); return np.clip(p[...,:3]/np.maximum(p[...,3:],1e-3),0,255),p[...,3],(x-m,y-m)
def lam(i,neo=None):
    sex=i.split('-')[0]; ck,ak=tai(f'{C}/k/{i}.png'); c,a=tai(f'{C}/v/{i}.png'); a=don(a); a0=a; c,a,dc=canhchung(c,a,ak); T=khop(nhan(ck,ak,sex),nhan(c,a,sex),neo); c2,a2=nan(c,a,T); d=np.hypot(T[...,0],T[...,1])[a2>.5]
    print(f'{i}: viền lệch tb/90/max  %.1f/%.1f/%.1f  →  %.1f/%.1f/%.1f px, dời chung %d,%d, dời riêng tối đa %.0f'%(*lech(a0,ak),*lech(a2,ak),*dc,d.max())); cv2.imwrite(f'{C}/g/{i}.png',np.dstack([c2,a2*255]).astype(np.uint8)); xuat(i,c2,a2)
if __name__=='__main__':
    for i in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(C+'/v/n*.png')): lam(i)
