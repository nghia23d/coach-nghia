# Canh ảnh AI vẽ vào khung 3D rồi cất vào tranh/: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/khop.py [mã…]   (cần numpy, scipy, opencv-python; --xuat: khỏi canh lại, chỉ xuất)
# Đọc .cache/v/<mã>.png (ảnh vẽ, nền trong) và .cache/k/<mã>.png (khung), ra .cache/g/<mã>.png và tranh/<mã>.webp: nửa trái là màu (loang ra ngoài viền), nửa phải là độ trong.
# Mỗi điểm trên viền khung (viền người, mép vải, mép dải xanh) tìm viền cùng loại gần nhất trên ảnh vẽ theo pháp tuyến; độ dời là mặt mượt nhất đi qua các chỗ lệch đó, nên mặt, cơ, nếp vải không bị méo.
import sys,glob,os,json,numpy as np,cv2; from scipy import sparse; from scipy.sparse.linalg import splu; from scipy.ndimage import median_filter,gaussian_filter1d
X0,RONG,O=190,624,12 # X0, RONG: như KHUNG trong tools/3d/body-view.js; O: cỡ ô lưới dời (px)
D=os.path.dirname(os.path.abspath(__file__)); C=D+'/.cache'; RA=D+'/tranh'; os.makedirs(C+'/g',exist_ok=True)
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
def khop(K,V,neo=None,bo=None): # bo: vùng không dùng viền để canh
    h,w=K[0].shape; nh,nw,L=luoi(h,w); T=np.zeros((h,w,2),np.float32); Vm=[cv2.GaussianBlur(v,(0,0),1.2) for v in V]; P=[vien(k) for k in K]
    if bo is not None: z=cv2.dilate(bo.astype(np.uint8),np.ones((13,13),np.uint8))>0; P=[(p[k],n[k]) for p,n in P for k in [~z[p[:,1].astype(int),p[:,0].astype(int)]]]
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
def diu(c,a):
    # Bớt viền sáng xanh trắng AI vẽ quanh người: để nguyên thì nhìn như cắt dán, xoay đi lại thành vệt trên da, trên tóc. Da: đưa về màu da sát bên trong; tóc: bỏ ánh xanh; vải giữ nguyên
    h=a.shape[0]; y=np.arange(h)[:,None]; em=lambda t,p,q:(lambda s:s*s*(3-2*s))(np.clip((t-p)/(q-p),0,1)); L=(c@np.float32([.11,.59,.3])); b,r=c[...,0],np.maximum(c[...,2],1); xa=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5)
    sach=((xa>8)&(b/r<.74)&(r-b>30)).astype(np.float32); A=cv2.GaussianBlur(c*sach[...,None],(0,0),9); W=cv2.GaussianBlur(sach,(0,0),9); t=A/np.maximum(W,1e-3)[...,None]; tL=np.maximum(t@np.float32([.11,.59,.3]),1); s=L/tL; da=np.clip(W*12,0,1)*(r>95)*(b<r*1.35)
    mep=np.clip((9-xa)/3,0,1)*em(s,.95,1.1); xanh=em(b/r,.76,.92)*np.clip((60-xa)/20,0,1)*(y>215); w=(np.maximum(mep*.85,xanh*.9)*da)[...,None]; o=c+(t*np.clip(s,.5,1.1)[...,None]-c)*w
    toc=(y<215)*(1-da)*em(b-r,4,34)*.8; return o+(L[...,None]*np.float32([1.0,.97,.95])*.85-o)*toc[...,None]
def xuat(i,c,a,q=88):
    a=a.copy(); a[:10]*=np.linspace(0,1,10,dtype=np.float32)[:,None]; c=diu(c,a) # búi tóc chạm mép trên ảnh thì vuốt mờ, không thì mép ảnh kéo thành vệt
    M=np.repeat((a*255)[...,None],3,2); cv2.imwrite(f'{RA}/{i}.webp',np.clip(np.hstack([loang(c,a)[:,X0:X0+RONG],M[:,X0:X0+RONG]])+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def don(a):
    d=cv2.distanceTransform((a<.9).astype(np.uint8),cv2.DIST_L2,5); y=np.arange(a.shape[0])[:,None]; xa=np.where(y<215,16.,5.); return (a*np.clip((xa*1.6-d)/(xa*.6),0,1)).astype(np.float32)
def canhchung(c,a,ak):
    # AI hay vẽ lệch cả người vài chục px: dời cả ảnh về chỗ chồng khít khung nhất trước đã
    m=60; r=cv2.matchTemplate(cv2.copyMakeBorder(ak,m,m,m,m,cv2.BORDER_CONSTANT,value=0),a,cv2.TM_CCORR_NORMED); y,x=np.unravel_index(r.argmax(),r.shape); M=np.float32([[1,0,x-m],[0,1,y-m]]); h,w=a.shape
    p=cv2.warpAffine(np.dstack([c*a[...,None],a]),M,(w,h)); return np.clip(p[...,:3]/np.maximum(p[...,3:],1e-3),0,255),p[...,3],(x-m,y-m)
def to(q,h,w,thu): # vẽ số thứ tự tam giác (theo thứ tự `thu`, sau đè trước)
    im=np.full((h,w),-1,np.int32); z=np.round(q*16-8).astype(np.int32)
    for t in thu: cv2.fillConvexPoly(im,z[t],int(t),cv2.LINE_8,4)
    return im
def tayxa(i,h,w): # chỗ thấy cánh tay bên kia (tay trái, bị thân che gần hết) trên khung chếch phải
    sex=i.split('-')[0]; N=C+'/n/'+sex; J=json.load(open(N+'.json')); F=np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int); goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3); tay=np.fromfile(N+'-tay.f32','<f4'); q=J['khung']['duoi'].index('-cheophai'); A=np.fromfile(f"{C}/n/{i[:-9]}.f32",'<f4').reshape(len(goc),-1)[:,6+q*4:10+q*4]
    T=to(np.stack([A[:,0]*RONG+X0,A[:,1]*h],1)[F],h,w,np.argsort(-A[F,2].mean(1))); k=(tay[F].mean(1)>.6)&(goc[F,0].mean(1)>0); return (T>=0)&k[np.maximum(T,0)]
def taygan(i,h,w,xa=False): # chỗ thấy cánh tay phía gần (đè lên thân) trên khung ngang; xa: cánh tay bên kia ló ra
    ma,d=i.rsplit('-',1); sex=i.split('-')[0]; N=C+'/n/'+sex; J=json.load(open(N+'.json')); F=np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int); goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3); tay=np.fromfile(N+'-tay.f32','<f4'); q=J['khung']['duoi'].index('-'+d); A=np.fromfile(f"{C}/n/{ma}.f32",'<f4').reshape(len(goc),-1)[:,6+q*4:10+q*4]
    T=to(np.stack([A[:,0]*RONG+X0,A[:,1]*h],1)[F],h,w,np.argsort(-A[F,2].mean(1))); k=(tay[F].mean(1)>.5)&(goc[F,0].mean(1)*(1 if (d=='ben')!=xa else -1)>0); return (T>=0)&k[np.maximum(T,0)]
def doan(r,gap=9): # các đoạn liền trên một hàng điểm ảnh
    x=np.nonzero(r)[0]; return [(s[0],s[-1]) for s in np.split(x,np.nonzero(np.diff(x)>gap)[0]+1) if len(s) and s[-1]-s[0]>5]
def keotay(i,a,xk,xv):
    # AI vẽ cánh tay gần lệch khung quá 8 px thì bước canh viền bắt nhầm mép: đo chỗ tay đè lên quần ở từng hàng rồi kéo cả cánh tay về, từ khuỷu xuống kéo đủ, lên vai thì hết dần. Trả độ dời (px) của từng điểm ảnh, không lệch thì None
    h,w=a.shape; X=taygan(i,h,w); da=(a>.5)&~(cv2.dilate((xv>.5).astype(np.uint8),np.ones((3,3),np.uint8))>0); Y,D=[],[]
    for y in range(640,h):
        k=doan(X[y])
        if not k or (xk[y]>.5).sum()<30 or not (xv[y]>.5).any(): continue
        l,r=k[0][0],k[-1][1]; e=[(p+q)/2-(l+r)/2 for p,q in doan(da[y]) if .35*(r-l)<q-p<2.2*(r-l)+10]
        if e: Y.append(y); D.append(min(e,key=abs))
    if len(Y)<40 or abs(np.median(D))<8: return None
    d=gaussian_filter1d(np.interp(np.arange(h),Y,median_filter(np.array(D),41)),15)*(lambda s:s*s*(3-2*s))(np.clip((np.arange(h)-330)/270,0,1)); g=np.clip(1-cv2.distanceTransform((~X).astype(np.uint8),cv2.DIST_L2,5)/55,0,1); T=np.zeros((h,w,2),np.float32); T[...,0]=cv2.GaussianBlur((d[:,None]*g).astype(np.float32),(0,0),6); return T
def xoasoc(i,c,a):
    # AI vẽ sọc xanh dọc hông mỗi góc một chỗ, xoay người là thấy hai sọc: bỏ sọc, trám bằng màu vải quanh đó. Chỗ của cạp quần và của sọc lấy từ lưới
    h,w=a.shape; sex=i.split('-')[0]; N=C+'/n/'+sex; J=json.load(open(N+'.json')); D=J['khung']['duoi']; q=max(range(len(D)),key=lambda k:len(D[k])*i.endswith(D[k])); ma=i[:len(i)-len(D[q])]; F=np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int); goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3); n=np.fromfile(N+'-nhom.u8',np.uint8); e=np.fromfile(N+'-e.f32','<f4').reshape(-1,2)[:,1]
    A=np.fromfile(f"{C}/n/{ma}.f32",'<f4').reshape(len(goc),-1)[:,6+q*4:10+q*4]; P=np.stack([A[:,0]*RONG+X0,A[:,1]*h],1); quan=(n==1)&(goc[:,1]<.62*goc[:,1].max()); f=quan[F[:,0]]&(A[F,3].mean(1)>-.1)
    v=(quan&(np.abs(goc[:,0])>5)&(np.abs(goc[:,2]+4.5)<3)&(A[:,3]>-.1)); z=np.zeros((h,w),np.uint8); x,y=np.round(P[v]).astype(int).T; z[y.clip(0,h-1),x.clip(0,w-1)]=1; z=cv2.dilate(z,np.ones((25,141 if D[q] in('-ben','-phai') else 61),np.uint8))>0
    I=to(P[F],h,w,[t for t in np.argsort(-A[F,2].mean(1)) if f[t]]); cap=(I>=0)&(e[F].mean(1)<2.4)[np.maximum(I,0)]; yy=np.arange(h)[:,None]
    hs=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); H,S,V=[hs[...,k].astype(int) for k in range(3)]; s=(H>98)&(H<125)&(S>120)&(V>95)&(c[...,0]>c[...,2]*1.9)&(a>.5)
    co=np.nonzero(cap.any(0))[0]; b0=gaussian_filter1d(median_filter((h-1-cap[::-1][:,co].argmax(0)).astype(float),31,mode='nearest'),8,mode='nearest'); b1=np.round(b0).astype(int); d=np.array([(lambda r: (r.argmin() if not r.all() else 99)-14)(s[y0-14:y0+14,x]) for x,y0 in zip(co,b1)],float); d[(np.abs(d)>9)|~s[b1-10,co]]=np.nan
    ok=~np.isnan(d); d=median_filter(np.interp(co,co[ok],d[ok]),121,mode='nearest') if ok.sum()>20 else 0*b0; d=gaussian_filter1d(np.asarray(d,float),12,mode='nearest'); day=np.interp(np.arange(w),co,b0+d)
    vien=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5); da=(c[...,2]>c[...,0]*1.05)&(c[...,2]>70); duoi=(yy>day+.5)&(yy<day+420)
    s=s&z&duoi&(vien>(14 if D[q] in('-ben','-phai') else 6)); s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,2),np.uint8)); m=(cv2.dilate(s,np.ones((13,15),np.uint8))>0)&duoi&~da&(vien>4)
    if not m.any(): return c
    x,y,W_,H_=cv2.boundingRect(m.astype(np.uint8)); o=slice(max(0,y-40),y+H_+40),slice(max(0,x-40),x+W_+40); m_=m[o]; g=c[o].astype(np.float32); vai=((g[...,0]>g[...,2]*1.05)&(g.max(2)<125)&(vien[o]>6)&~m_&(yy[o[0]]>day[o[1]]+2)); co_=vai.astype(np.float32); u=g*co_[...,None]
    for k in range(900): # lan màu vải ở mép vào trong chỗ trám
        W=cv2.blur(co_,(3,3)); r=cv2.blur(u,(3,3))/np.maximum(W,1e-6)[...,None]; dd=m_&(W>0); u[dd]=r[dd]; co_[dd]=1
    r=c.copy(); mm=cv2.GaussianBlur((m_&(co_>0)).astype(np.float32),(0,0),.8)[...,None]*(~da[o]&duoi[o])[...,None]; r[o]=g*(1-mm)+u*mm; return r
def dichtay(c,a,ak,X):
    # AI hay vẽ cánh tay bên kia thò ra khỏi thân nhiều hơn khung: trượt tay vào sau lưng thân cho vừa chỗ của khung, từng hàng một
    h,w=a.shape; ys=np.nonzero(X.any(1))[0]; than=cv2.dilate(((ak>.5)&~X).astype(np.uint8),np.ones((3,3),np.uint8))>0; le=(a>.5)&~than; le[:,:int(np.median(np.nonzero(X)[1]))-40]=0; n,l,st,_=cv2.connectedComponentsWithStats((le|X).astype(np.uint8)); giu=np.isin(l,np.unique(l[X])); le&=giu; yl=np.nonzero(le.sum(1)>3)[0]
    if len(yl)<40: return c,a,0
    dy=float(yl.max()-ys.max()); d=np.full(h,np.nan)
    for y in ys:
        y2=int(np.clip(round(y+dy*np.clip((y-ys.min())/(ys.max()-ys.min()),0,1)**2),0,h-1)); r=np.nonzero(le[y2])[0]
        if len(r) and y<ys.max()-12: d[y]=r.max()-np.nonzero(X[y])[0].max()
    co=np.nonzero(~np.isnan(d))[0]; d=np.interp(np.arange(h),co,d[co]); d=gaussian_filter1d(median_filter(d,9),12).astype(np.float32)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); sy=(yy+dy*np.clip((yy-ys.min())/(ys.max()-ys.min()),0,1)**2).astype(np.float32); p=cv2.remap(np.dstack([c*a[...,None],a,le.astype(np.float32)]).astype(np.float32),xx+d[:,None],sy,cv2.INTER_LINEAR); pc=p[...,:3]/np.maximum(p[...,3:4],1e-3)
    da=(p[...,3]>.9)&(p[...,4]>.5)&(pc[...,2]>85)&(pc[...,2]>pc[...,0]*1.2); pc=loang(pc,da.astype(np.float32)) # chỗ tay vẽ không phủ tới thì lấy màu da sát bên, viền theo đúng khung
    m=cv2.GaussianBlur((cv2.dilate(X.astype(np.uint8),np.ones((7,7),np.uint8))>0).astype(np.float32)*(~than|X),(0,0),.8)[...,None]; ngoai=1-cv2.GaussianBlur(cv2.dilate((ak>.5).astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32),(0,0),.7)
    ngoai[:,:int(np.median(np.nonzero(X)[1]))-40]=0; ngoai*=np.clip((yy-300)/60,0,1)*np.clip((1180-yy)/60,0,1) # mọi thứ thò ra ngoài khung ở phía cánh tay đó, từ vai tới gối
    a=np.clip(a*(1-m[...,0])*(1-ngoai)+ak*m[...,0],0,1); c=loang(c*(1-m)+pc*m,a); xr=w-1-np.argmax(ak[:,::-1]>.5,1); z=np.clip((xx-xr[:,None]+20)/10,0,1)*np.clip((yy-300)/60,0,1)*np.clip((1180-yy)/60,0,1) # mép phía đó theo đúng khung cho khỏi răng cưa
    return c,a*(1-z)+ak*z,float(np.abs(d[ys]).max())
def lam(i,neo=None):
    sex=i.split('-')[0]; ck,ak=tai(f'{C}/k/{i}.png'); c,a=tai(f'{C}/v/{i}.png'); xa=cv2.dilate(taygan(i,*ak.shape,True).astype(np.uint8),np.ones((5,5),np.uint8)) if i.endswith(('-ben','-phai')) else 0*ak; ak=ak*(1-xa) # nhìn ngang thì bỏ bàn tay bên kia ló ra: để lại thì bàn tay gần bị kéo to cho vừa, nhìn như sáu ngón
    a=don(a); a0=a; c,a,dc=canhchung(c,a,ak); X=tayxa(i,*a.shape) if i.endswith('-cheophai') else None; K,V=nhan(ck,ak,sex),nhan(c,a,sex); T0=keotay(i,a,K[1],V[1]) if i.endswith(('-ben','-phai')) else None
    T=khop(K,V if T0 is None else nhan(*nan(c,a,T0),sex),neo,X); dt=0
    if T0 is not None: y,x=np.mgrid[0:T.shape[0],0:T.shape[1]].astype(np.float32); T=T+cv2.remap(T0,x+T[...,0],y+T[...,1],cv2.INTER_LINEAR); print('  kéo tay tối đa %.0f px'%np.abs(T0).max())
    c2,a2=nan(c,a,T)
    if X is not None: c2,a2,dt=dichtay(c2,a2,ak,X)
    if xa.any(): # AI vẽ ngón của bàn tay bên kia thì xoá: mảng da nhỏ nằm ở chỗ đó mà không dính bàn tay gần
        _,l=cv2.connectedComponents(((a2>.1)&(c2[...,2]>c2[...,0]+12)).astype(np.uint8)); gan=np.unique(l[taygan(i,*a2.shape)]); du=[k for k in np.unique(l[xa>0]) if k and k not in gan and (l==k).sum()<3000]
        a2=np.minimum(a2,1-cv2.GaussianBlur(cv2.dilate(np.isin(l,du).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.6)); a2[a2<.12]=0
    c2=xoasoc(i,c2,a2)
    d=np.hypot(T[...,0],T[...,1])[a2>.5]
    print(f'{i}: viền lệch tb/90/max  %.1f/%.1f/%.1f  →  %.1f/%.1f/%.1f px, dời chung %d,%d, dời riêng tối đa %.0f, tay %.0f'%(*lech(a0,ak),*lech(a2,ak),*dc,d.max(),dt)); cv2.imwrite(f'{C}/g/{i}.png',np.dstack([c2,a2*255]).astype(np.uint8)); xuat(i,c2,a2)
if __name__=='__main__':
    if sys.argv[1:2]==['--xuat']: # chỉ xuất lại tranh/ từ ảnh đã canh (.cache/g)
        for f in sorted(glob.glob(C+'/g/n*.png')): c,a=tai(f); xuat(os.path.basename(f)[:-4],c,a)
        sys.exit()
    for i in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(C+'/v/n*.png')): lam(i)
