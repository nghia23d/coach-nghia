# Canh ảnh AI vẽ vào khung 3D rồi cất vào tranh/: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/khop.py [mã…]   (cần numpy, scipy, opencv-python; --xuat: khỏi canh lại, chỉ xuất)
# Đọc .cache/v/<mã>.png (ảnh vẽ, nền trong) và .cache/k/<mã>.png (khung), ra .cache/g/<mã>.png và tranh/<mã>.webp: nửa trái là màu (loang ra ngoài viền), nửa phải là độ trong; -ben, -cheo lật lại thành -phai, -cheophai.
# Mỗi điểm trên viền khung (viền người, mép vải, mép dải xanh) tìm viền cùng loại gần nhất trên ảnh vẽ theo pháp tuyến; độ dời là mặt mượt nhất đi qua các chỗ lệch đó.
# Chỉ khớp chặt ở chỗ quấn thước dây, bàn chân và đầu (chat()); vai, khuỷu, gối, eo giữ nguyên nét AI vẽ. Ép cả viền theo lưới là vai dẹt, khuỷu gãy góc, nhìn thấy méo ngay.
import sys,glob,os,json,numpy as np,cv2; from scipy import sparse; from scipy.sparse.linalg import splu
X0,RONG,O,DU=190,624,12,40 # X0, RONG: như KHUNG trong tools/3d/body-view.js; O: cỡ ô lưới dời (px); DU: số hàng chừa thêm trên đầu ảnh đã canh, vì búi tóc AI vẽ hay cao hơn khung
D=os.path.dirname(os.path.abspath(__file__)); C=D+'/.cache'; RA=D+'/tranh'; os.makedirs(C+'/g',exist_ok=True)
em=lambda t,a,b:(lambda s:s*s*(3-2*s))(np.clip((t-a)/(b-a),0,1))
def tai(f): i=cv2.imread(f,-1).astype(np.float32); return i[...,:3],i[...,3]/255
def nhan(c,a,sex):
    h=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); H,Sa,V=[h[...,k].astype(np.float32) for k in range(3)]; y=np.arange(c.shape[0])[:,None]
    xanh=(H>98)&(H<135)&(Sa>75)&(a>.5)&(y>(200 if sex=='nu' else 540))&(y<1200); dai=xanh&(V>165)&(Sa>150)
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
def chat(i,h): # hàng nào trên khung thì khớp chặt (1), hàng nào thả theo nét vẽ (0): quanh từng vòng đo, từ gối cổ lên đầu, bàn chân
    A,cao,_,_=noinao(i); J=json.load(open(f"{C}/n/{i.split('-')[0]}.json"))['khung']; q=max((k for k in range(len(J['duoi'])) if i.endswith(J['duoi'][k])),key=lambda k:len(J['duoi'][k])); B=json.load(open(f"{D}/../../../public/assets/nguoi/{i[:len(i)-len(J['duoi'][q])]}.json"))[q]['v']
    y=np.arange(h).astype(np.float32); w=np.zeros(h,np.float32)
    for v in B.values(): m=np.mean(np.concatenate([d[1::2] for d in v[1:]]))-(J['y'][q]-14); w=np.maximum(w,np.exp(-((y-m)/16)**2/2)) # 14: Y0 của ghep.py
    san,co=A[cao<.02,1].mean()*h,A[(cao>.85)&(cao<.87),1].mean()*h; return np.maximum(w,np.maximum(em(y,san-90,san-50),1-em(y,co-20,co+10)))
def khop(K,V,hang):
    h,w=K[0].shape; nh,nw,L=luoi(h,w); T=np.zeros((h,w,2),np.float32); Vm=[cv2.GaussianBlur(v,(0,0),1.2) for v in V]; P=[vien(k) for k in K]
    for tam,cung in ((26,4000.),(16,1500.),(11,800.),(9,500.)):
        A,b,wt=[],[],[]
        for (p,n),v,he in zip(P,Vm,(1.,.8,.5)):
            if not len(p): continue
            q=p+np.stack([lay(T[...,0],p),lay(T[...,1],p)],1); S=np.arange(-tam,tam+.25,.5); X=(q[:,None]+n[:,None]*S[None,:,None]).reshape(-1,2); m=np.concatenate([lay(v,c) for c in np.array_split(X,len(X)//30000+1)]).reshape(len(p),-1) # cv2.remap giới hạn 32767 cột
            ngang=(m[:,:-1]>=.5)&(m[:,1:]<.5); g=np.where(ngang,np.abs(S[:-1]+.25),1e9); k=g.argmin(1); d=S[k]+.25; ok=g[np.arange(len(p)),k]<1e8
            i=np.where(ok)[0]
            if not len(i): continue # bụng che hết cạp quần thì ảnh vẽ không có dải nào để dò
            q2=(q+n*d[:,None])[i]; gx=lay(cv2.Sobel(cv2.GaussianBlur(v,(0,0),2),cv2.CV_32F,1,0),q2); gy=lay(cv2.Sobel(cv2.GaussianBlur(v,(0,0),2),cv2.CV_32F,0,1),q2); c=-(gx*n[i,0]+gy*n[i,1])/np.maximum(np.hypot(gx,gy),1e-6); i=i[c>.75]
            toc=(p[i,1]<205)&(he==1.); t0=(q[i]-p[i]); s=(t0*n[i]).sum(1)+d[i]; M=noi(p[i],nh,nw); A.append((M,n[i])); b.append(s); wt.append(he*np.where(toc,.35,1.)*np.minimum(1,8/(np.abs(d[i])+4))*hang[np.clip(p[i,1].astype(int),0,h-1)])
        nn=nh*nw; H=sparse.block_diag([L,L]).tocsc()*cung+sparse.identity(2*nn,format='csc')*1e-3; r=np.zeros(2*nn)
        for (M,n),s,q in zip(A,b,wt): J=sparse.hstack([sparse.diags(n[:,0])@M,sparse.diags(n[:,1])@M]).tocsr(); W=sparse.diags(q); H=H+(J.T@W@J).tocsc(); r+=J.T@(q*s)
        x=splu(H.tocsc()).solve(r); T=truong(np.dstack([x[:nn].reshape(nh,nw),x[nn:].reshape(nh,nw)]),h,w)
    return T
def nan(c,a,T,dc,du): # nắn ảnh theo độ dời T; dc: cả ảnh đã dời bao nhiêu; du: chừa thêm bấy nhiêu hàng phía trên
    T=cv2.copyMakeBorder(T,du,0,0,0,cv2.BORDER_REPLICATE); h,w=T.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); r=cv2.remap(np.dstack([c*a[...,None],a*255]),x+T[...,0]-dc[0],y-du+T[...,1]-dc[1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); a=np.clip(r[...,3]/255,0,1); return np.clip(r[...,:3]/np.maximum(a,1e-3)[...,None],0,255),a
def lech(a,b):
    A,B=[(m>.5).astype(np.uint8)*255 for m in (a,b)]; e=cv2.Canny(B,50,150); d=cv2.distanceTransform(255-e,cv2.DIST_L2,5)[cv2.Canny(A,50,150)>0]; return d.mean(),np.percentile(d,90),d.max()
mo=lambda a,s:cv2.GaussianBlur(a,(0,0),s) if s<12 else cv2.resize(cv2.GaussianBlur(cv2.resize(a,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),s/4),a.shape[1::-1],interpolation=cv2.INTER_LINEAR) # mờ rộng thì làm trên ảnh nhỏ cho nhanh
def loang(c,a):
    # màu ngoài viền lấy theo màu trong viền (bỏ 2 px mép đã pha nền) để kéo giãn không lòi nền; sợi tóc mai mảnh (màu xám, đen) thì giữ màu của chính nó, không thì thành màu da
    mai=(a>.3)&(np.abs(c[...,0]-c[...,2])<40)&(np.arange(len(a))[:,None]<300+DU); trong=((a>.97)|mai).astype(np.float32); o=c*trong[...,None]; kq=c.copy(); co=trong>0
    for s in (1.5,3,6,12,24,48,96): A=mo(o,s); W=mo(trong,s); m=(~co)&(W>.02); kq[m]=A[m]/W[m][:,None]; co|=m
    kq[~co]=c[trong>0].mean(0); return kq
MOC,DA_A,DA_B=np.float32([20,32,44,56,68,80]),np.float32([22,21,19.5,18.5,17,14]),np.float32([25.5,28,29,28.5,26,20.5]) # màu da chung cả bộ: ở mỗi độ sáng L thì đỏ (a), vàng (b) bao nhiêu. Chỗ tối ngả nâu đỏ, chỗ sáng nhạt đi, nhìn mới ra da thật chứ không ra nhựa
DA_L,VAI,CAP=69.5,(18.5,6.,-21.),(37.5,25.,-63.) # độ sáng giữa của da; màu giữa của vải xanh đậm; của cạp quần
TOI,TOI_A,TOI_B=(0,14,26,40,56,80),(0,9,16,19.5,18.5,14),(0,10,19,27,29,20.5) # màu da từ bóng tối tới sáng
def mau(c,a):
    # Mỗi lần vẽ AI ra một tông: đo màu của da ở từng độ sáng rồi dời về màu chung. Khối sáng tối, má hồng, môi giữ nguyên
    b,g,r=[c[...,k] for k in range(3)]; y=np.arange(len(a))[:,None]; L=cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2Lab); da=(em(r-b,12,34)*em(r/np.maximum(b,1),1.08,1.22)).astype(np.float32); vai=(em(b/np.maximum(r,1),1.08,1.3)*(1-em(b-np.maximum(r,g),45,75)*em(b,95,125))).astype(np.float32)
    lay=lambda w,o,k=7:cv2.erode(((a>.98)&(w>.98)&o).astype(np.uint8),np.ones((k,k),np.uint8))>0; d=lay(da,(y>300+DU)&(y<1400+DU))
    if d.sum()>800:
        k=np.clip(DA_L/np.median(L[...,0][d]),.9,1.14); D=L[d]; T=[np.median(D[np.abs(D[:,0]-m)<7],0)[1:] if (np.abs(D[:,0]-m)<7).sum()>300 else (np.nan,)*2 for m in MOC]; T=np.float32(T); co=~np.isnan(T[:,0]); l0=L[...,0]
        for q,ref in ((1,DA_A),(2,DA_B)): L[...,q]+=(np.interp(l0*k,MOC,ref)-np.interp(l0,MOC[co],T[co,q-1]))*da
        L[...,0]=l0*(1+(k-1)*da)
        L[...,1]+=np.maximum(0,np.interp(L[...,0],TOI,TOI_A)-5-L[...,1])*da # đầu ngón tay, mép dưới bị nền hắt xanh rêu
    # Chỗ da đỏ, cam gắt quá so với màu chung (vành tai, má, mép trong tay chân) hay ngả tím quá (viền hắt sáng) thì ghìm lại; môi (đỏ, sáng vừa) để yên
    mat=1-em(y,255+DU,290+DU); L0=L[...,0]; GIM=lambda d,n,k:np.where(d>n,n+k*np.tanh((d-n)/k),d)
    for q,ref,n,k in ((1,TOI_A,3.,3.),(2,TOI_B,4.,4.)):
        r0=np.interp(L0,TOI,ref); d=L[...,q]-r0; nm=np.interp(L0,(35,45,56,66),(4,10,10,4.5)); d=GIM(d,n+(nm-n)*mat,k+(5-k)*mat); d=-GIM(-d,6.,5.); L[...,q]+=(r0+d-L[...,q])*da
    v=lay(vai,(y>300+DU)&(y<1100+DU))
    if v.sum()>800: L+=(np.float32(VAI)-np.median(L[v],0))*vai[...,None]
    vx=(em(b-np.maximum(r,g),45,75)*em(b,95,125)*(y<1150+DU)).astype(np.float32); v=lay(vx,(y>300+DU),5) # cạp quần, viền áo: cùng một xanh dương
    if v.sum()>300: L+=(np.float32(CAP)-np.median(L[v],0))*vx[...,None]
    gan=lambda k:cv2.blur((da*a).astype(np.float32),(k,k))/np.maximum(cv2.blur(a.astype(np.float32),(k,k)),1e-3) # quanh đây da chiếm mấy phần
    xam=(1-da)*(1-em(b/np.maximum(r,1),1.,1.07))*em(gan(35),.12,.3)*em(y,250+DU,290+DU)*(1-em(y,1200+DU,1240+DU))*(1-em(L[...,0],45,60)) # bóng tối ở nách, khuỷu bị xám: trả về nâu của da
    xam=np.maximum(xam,da*(1-em(L[...,0],14,24))) # chỗ thật tối cũng vậy, đừng để thành đỏ bầm
    for q,ref in ((1,TOI_A),(2,TOI_B)): L[...,q]+=(np.interp(L[...,0],TOI,ref)-L[...,q])*xam
    c=np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR),0,1)*255; c[...,1]-=np.maximum(0,c[...,1]-(c[...,0]+c[...,2])/2)*(1-np.maximum(np.maximum(da,vai),xam)) # chỗ trắng, tóc bạc: bỏ ánh xanh lá
    e=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5); w=((e>7)*a*da).astype(np.float32); nen=cv2.GaussianBlur(c*w[...,None],(0,0),9)/np.maximum(cv2.GaussianBlur(w,(0,0),9),1e-3)[...,None]; l,ln=[v@np.float32([.11,.59,.3]) for v in (c,nen)] # viền trắng AI vẽ quanh người (nhìn như cắt dán): dịu đi, ngả xanh theo quầng sáng sau lưng
    t=(np.clip((8-e)/5,0,1)*em(l/np.maximum(ln,1),1.02,1.22)*em(y,230+DU,270+DU)*(1-em(y,1270+DU,1300+DU))*em(gan(31),.25,.55)*(1-np.maximum(vai,vx))*.85)[...,None]; return c*(1-t)+np.clip(nen*np.float32([1.2,1.03,.98]),0,255)*t
def xuat(i,c,a,q=90):
    c=mau(c,a); M=np.repeat((a*255)[...,None],3,2); cv2.imwrite(f'{RA}/{i}.webp',np.clip(np.hstack([loang(c,a)[:,X0:X0+RONG],M[:,X0:X0+RONG]])+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def don(a):
    d=cv2.distanceTransform((a<.9).astype(np.uint8),cv2.DIST_L2,5); y=np.arange(a.shape[0])[:,None]; xa=np.where(y<215,16.,5.); return (a*np.clip((xa*1.6-d)/(xa*.6),0,1)).astype(np.float32)
def canhchung(c,a,ak):
    # AI hay vẽ lệch cả người vài chục px: dời cả ảnh về chỗ chồng khít khung nhất trước đã
    m=60; r=cv2.matchTemplate(cv2.copyMakeBorder(ak,m,m,m,m,cv2.BORDER_CONSTANT,value=0),a,cv2.TM_CCORR_NORMED); y,x=np.unravel_index(r.argmax(),r.shape); M=np.float32([[1,0,x-m],[0,1,y-m]]); h,w=a.shape
    p=cv2.warpAffine(np.dstack([c*a[...,None],a]),M,(w,h)); return np.clip(p[...,:3]/np.maximum(p[...,3:],1e-3),0,255),p[...,3],(int(x-m),int(y-m))
def phong(c,a,ak): # AI hay vẽ người thấp hoặc cao hơn khung vài phần trăm: dò xem kéo dọc bao nhiêu thì từ vai xuống chân chồng khít khung nhất (chỉ dời thôi thì bàn chân hụt, búi tóc lòi khỏi mép trên)
    h,w=a.shape; f=8; K=cv2.resize(ak,(w//f,h//f),interpolation=cv2.INTER_AREA); hay=(-1,1.,0); c0=230/f
    day=lambda m:np.nonzero((m>.5).any(1))[0][-1]; dv,dk=day(a),day(ak)
    for k in np.arange(.94,1.101,.01):
        A0=cv2.resize(a,(w//f,h//f),interpolation=cv2.INTER_AREA)
        for d in np.arange(-10,10.1,1.): # hàng y của khung lấy từ hàng (y-d)/k của ảnh vẽ
            if abs((dv-h/2)*k+h/2+d*f-dk)>10: continue # đế giày phải rơi đúng sàn của khung; không chặn thì có tấm bị kéo quá, cắt mất bàn chân
            A=cv2.warpAffine(A0,np.float32([[1,0,0],[0,k,d+(1-k)*h/f/2]]),(w//f,h//f)); s=int(c0); t=np.minimum(A[s:],K[s:]).sum()/np.maximum(A[s:],K[s:]).sum()
            if t>hay[0]: hay=(t,k,d)
    k=hay[1]; Y=np.arange(h,dtype=np.float32); co=(np.nonzero((a>.5).any(1))[0][0]+235-h/2)*k+h/2; y=(Y-h/2)/k+h/2; m=(co-h/2)/k+h/2; tren=np.nonzero((a>.5).any(1))[0][0]; z=max(1,(m-tren)/(co-22)); y=np.where(Y<co,m-(co-Y)*z,y); X=np.repeat(np.arange(w,dtype=np.float32)[None],h,0); cx=np.nonzero((a[:int(co)-60]>.5).any(0))[0].mean(); X=(cx+(X-cx)*(1+(z-1)*em(co-Y,0,70))[:,None]).astype(np.float32); r=cv2.remap(np.dstack([c*a[...,None],a]),X,np.repeat(y[:,None],w,1).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); # đầu (235 hàng đầu) giữ nguyên cỡ, chỉ dời theo cổ; dời lên mà búi tóc chạm mép trên ảnh thì thu cả đầu lại cho vừa
    A=np.clip(r[...,3],0,1); print('  kéo dọc %.2f, khít %.3f, đỉnh ảnh vẽ ở hàng %d'%(k,hay[0],tren)); return np.clip(r[...,:3]/np.maximum(A,1e-3)[...,None],0,255),A.astype(np.float32)
def to(q,h,w,thu): # vẽ số thứ tự tam giác (theo thứ tự `thu`, sau đè trước)
    im=np.full((h,w),-1,np.int32); z=np.round(q*16-8).astype(np.int32)
    for t in thu: cv2.fillConvexPoly(im,z[t],int(t),cv2.LINE_8,4)
    return im
def trong_tam(q,t,x,y): # toạ độ trọng tâm của điểm (x, y) trong tam giác t
    a,b,c=q[t,0],q[t,1],q[t,2]; d=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]); d=np.where(np.abs(d)<1e-9,1e-9,d); u=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/d; v=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/d; return np.stack([u,v,1-u-v],1).astype(np.float32)
def anhve(i): # ảnh đã canh; máy không còn .cache/g thì lấy lại từ tranh/
    if os.path.exists(f:=f'{C}/g/{i}.png'): im=cv2.imread(f,-1).astype(np.float32); a=im[...,3]/255; im[...,:3]=mau(im[...,:3],a); return im
    w=cv2.imread(f'{RA}/{i}.webp').astype(np.float32); im=np.zeros((w.shape[0],1024,4),np.float32); im[:,X0:X0+RONG,:3]=w[:,:RONG]; im[:,X0:X0+RONG,3]=w[:,RONG:,1]; return im
def noinao(i): # lưới của dáng i: chỗ từng đỉnh trên ảnh (x, y theo 0–1, độ sâu), cao tới đâu (0 là sàn, 1 là đỉnh đầu), mặt lưới, dáng gốc
    N=C+'/n/'+i.split('-')[0]; J=json.load(open(N+'.json')); D=J['khung']['duoi']; q=max((k for k in range(len(D)) if i.endswith(D[k])),key=lambda k:len(D[k])); goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3)
    A=np.fromfile(f"{C}/n/{i[:len(i)-len(D[q])]}.f32",'<f4').reshape(len(goc),-1); return A[:,6+q*4:9+q*4],A[:,1]/A[np.fromfile(N+'-nhom.u8',np.uint8)==0,1].max(),np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int),goc
DAU={} # góc nào AI vẽ đầu to hơn mặt trước thì thu lại (vd 'nam-gia-cheo':.87), để lúc xoay đầu không phình ra
DINH={'nu':{'':24,'-cheo':34,'-ben':30,'-sau':14},'nam':{'':44,'-cheo':50,'-ben':50,'-sau':40}} # đỉnh đầu, búi tóc cao nhất tới hàng này của ảnh trên web; cao hơn thì thu cả đầu, cằm đứng yên
def daunguyen(T,i,a,dinh): # đầu chỉ được xoay, dời và phóng đều cả khối nên mặt y như tranh; ép theo viền lưới thì mũi nhọn ra, sọ dẹt đi. Từ cằm xuống gốc cổ thì chuyển dần sang độ dời thường
    A,cao,_,_=noinao(i); h,w=a.shape; cam=A[(cao>.868)&(cao<.95),1].max()*h; y,x=np.nonzero(a[:int(cam)]>.5); p=x+1j*y; q=p+T[y,x,0]+1j*T[y,x,1]; m,n=p.mean(),q.mean(); k=(np.conj(p-m)*(q-n)).sum()/(np.abs(p-m)**2).sum(); z=k/DAU.get(i,1); s=i.split('-'); g='' if len(s)<3 else '-'+s[2]; J=json.load(open(f'{C}/n/{s[0]}.json'))['khung']; dich=DINH[s[0]][g]-(J['y'][J['duoi'].index(g)]-14); z2=(dinh-n.imag-k.real*(cam-m.imag))/(dich-cam); z=z*min(1/.84,max(1,z2/abs(z))); n+=(k-z)*1j*(cam-m.imag); k=z # thu cả đầu, cằm đứng yên
    y,x=np.mgrid[0:h,0:w].astype(np.float32); t=n+k*(x+1j*y-m)-x-1j*y; u=em(y,cam-5,cam+75)[...,None]; print('  đầu phóng %.3f, xoay %.1f độ'%(abs(k),np.degrees(np.angle(k)))); return (T*u+np.dstack([t.real,t.imag])*(1-u)).astype(np.float32)
def taygan(i,h,w,xa=False): # chỗ thấy cánh tay phía gần (đè lên thân) trên khung ngang; xa: cánh tay bên kia ló ra
    A,_,F,goc=noinao(i); tay=np.fromfile(f"{C}/n/{i.split('-')[0]}-tay.f32",'<f4'); T=to(np.stack([A[:,0]*RONG+X0,A[:,1]*h],1)[F],h,w,np.argsort(-A[F,2].mean(1))); k=(tay[F].mean(1)>.5)&(goc[F,0].mean(1)*(-1 if xa else 1)>0); return (T>=0)&k[np.maximum(T,0)]
def doan(m,y): r=np.flatnonzero(np.diff(np.r_[0,(m[y]>.5).astype(int),0])); return [(r[k],r[k+1]) for k in range(0,len(r),2)] # các đoạn liền có người ở hàng y
def theohang(c,a,x): r=cv2.remap(np.dstack([c*a[...,None],a]),x.astype(np.float32),np.repeat(np.arange(len(a),dtype=np.float32)[:,None],a.shape[1],1),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT); a=np.clip(r[...,3],0,1); return np.clip(r[...,:3]/np.maximum(a,1e-3)[...,None],0,255),a # x: mỗi điểm lấy màu ở cột nào
def cang(c,a,ak,nu): # cẳng chân AI vẽ bắp phồng, cổ chân mảnh hơn người thật 10–20 %: kéo bề ngang từng chân về đúng khung, từ chỗ hai chân tách nhau trở xuống. Nữ kéo nhẹ hơn, bắp chân chỉ thu chứ không nới
    Y=np.arange(1070,1440); hai=lambda m,y:sorted(sorted(doan(m,y),key=lambda t:t[0]-t[1])[:2]); V,K=[[hai(m,y) for y in Y+d] for m,d in ((a,DU),(ak,0))]
    r=max([k+1 for k in range(len(Y)) if len(V[k])<2 or len(K[k])<2],default=0)
    if r>210: return c,a
    Y,V,K=Y[r:],np.float32(V[r:]),np.float32(K[r:]); tron=lambda v,q:cv2.GaussianBlur(np.pad(v,((60,60),(0,0)),'edge'),(1,121),.1,sigmaY=q)[60:-60]
    e=(em(Y,Y[0]+(20 if r==0 else 4),Y[0]+80)*(1-em(Y,1398,1432)))[:,None]; m=tron(V.mean(2),5); k=np.clip((K[...,1]-K[...,0])/(V[...,1]-V[...,0]),.84,1.25); k=1+(tron(np.where(Y[:,None]<1240,np.minimum(k,1),k) if nu else k,7)-1)*e*(.6 if nu else .9); m2=m+(tron(m,18)-m)*e
    x=np.repeat(np.arange(a.shape[1],dtype=np.float32)[None],len(a),0); X=x[Y+DU]; j=(X>=(V[:,0,1]+V[:,1,0])[:,None]/2).astype(int); g=lambda v:np.take_along_axis(v,j,1); giua=(V[:,0,1]+V[:,1,0])[:,None]/2; q=g(m)+(X-g(m2))/g(k); x[Y+DU]=np.where(j==0,np.minimum(q,giua),np.maximum(q,giua)); return theohang(c,a,x)
def gau(c,a): # gấu quần đùi xoè: phần ló ra ngoài mép đùi thu lại 40 %; bàn tay chạm quần thì để yên
    y=np.arange(len(a))[:,None]; v=((c[...,0]>c[...,2]*1.05)&(a>.5)&(y>690+DU)&(y<1060+DU)).astype(np.uint8); v=cv2.morphologyEx(v,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); _,n,t,_=cv2.connectedComponentsWithStats(v); v=(n==1+t[1:,4].argmax()); g=np.nonzero(v.any(1))[0]; day=g.max(); dui=doan(a,day+6); dui=sorted(sorted(dui,key=lambda t:t[0]-t[1])[:2]); x=np.repeat(np.arange(a.shape[1],dtype=np.float32)[None],len(a),0)
    for h,q in ((-1,dui[0][0]),(1,dui[-1][1])): # h: bên trái, bên phải; q: mép ngoài của đùi ngay dưới gấu
        R=[(r,np.nonzero(v[r])[0][[0,-1]][(h+1)//2]) for r in range(g.min(),day+1)]; R=[(r,m) for r,m in R if (m-q)*h>1]
        if any((a[r,m+4*h:m+9*h:h]>.3).any() for r,m in R): continue
        for r,m in R: X=np.arange(a.shape[1]); s=(X-q)*h; k=(s>0)&((X-m)*h<4); t=1-.4*em(r,g.min()+45,g.min()+190); x[r,k]=np.where(s[k]<(m-q)*h*t+3,q+h*s[k]/t,-9)
    return theohang(c,a,x)
def tayxa(c,a): # nhìn ngang: ngón của bàn tay bên kia ló ra trước quần thì xoá, từ dưới cạp tới gấu quần không để gì nằm trước mép quần
    y=np.arange(len(a))[:,None]; v=((c[...,0]>c[...,2]*1.05)&(a>.5)&(y>640+DU)&(y<1060+DU)).astype(np.uint8); v=cv2.morphologyEx(v,cv2.MORPH_OPEN,np.ones((7,7),np.uint8)); _,n,t,_=cv2.connectedComponentsWithStats(v); v=n==1+t[1:,4].argmax(); R=np.nonzero(v.any(1))[0]; r0,r1=R.min()+34,R.max()
    m=np.array([np.nonzero(v[r])[0][0] for r in range(r0,r1)],np.float32); m=np.minimum(cv2.medianBlur(m[:,None],5)[:,0],cv2.GaussianBlur(m[:,None],(1,41),0,sigmaY=9)[:,0]+3); x=np.arange(a.shape[1])[None]; w=np.clip((x-m[:,None]+2.2)/1.6,0,1); q=em(np.arange(r0,r1),r0,r0+10)[:,None]
    Z=((a[r0:r1]>.08)&(x<m[:,None]-.5)).astype(np.uint8); _,l=cv2.connectedComponents(Z); bung=[k for k in np.unique(l[:3]) if k]; Z=cv2.dilate((Z&~np.isin(l,bung)).astype(np.uint8),np.ones((3,5),np.uint8)) # mảng chạm hàng trên cùng là bụng xệ xuống trước quần: để yên
    a=a.copy(); a[r0:r1]=np.where(Z>0,np.minimum(a[r0:r1],1-(1-w)*q),a[r0:r1]); return a.astype(np.float32)
def khuyu(c,a): # khuỷu tay người già nhìn từ sau AI vẽ như khớp búp bê: xoá bớt nếp và mảng đỏ
    L=cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2Lab); h,w=a.shape; y,x=np.mgrid[0:h,0:w].astype(np.float32); t=np.zeros((h,w),np.float32); rong=min(b-a_ for a_,b in (lambda r:(r[0],r[-1]))(doan(a,660+DU)))
    for r in range(480+DU,640+DU):
        d=doan(a,r)
        if d: X=np.arange(w); t[r]=np.maximum(em(X,d[0][0]+4,d[0][0]+13)*(1-em(X,d[0][0]+rong-14,d[0][0]+rong-2)),em(X,d[-1][1]-rong+2,d[-1][1]-rong+14)*(1-em(X,d[-1][1]-13,d[-1][1]-4)))
    t=cv2.GaussianBlur(t*np.exp(-((y-555-DU)/30)**2/2),(0,0),4); da=((c[...,2]>c[...,0]+14)&(a>.9)).astype(np.float32); tb=lambda q:cv2.GaussianBlur(L*da[...,None],(0,0),q)/np.maximum(cv2.GaussianBlur(da,(0,0),q),1e-3)[...,None]; n=tb(24); n[...,0]=tb(8)[...,0]; return np.clip(cv2.cvtColor((L+(n-L)*(t*.75*da)[...,None]).astype(np.float32),cv2.COLOR_Lab2BGR),0,1)*255
def lam(i):
    sex=i.split('-')[0]; ck,ak=tai(f'{C}/k/{i}.png'); c0,a0=tai(f'{C}/v/{i}.png'); xa=cv2.dilate(taygan(i,*ak.shape,True).astype(np.uint8),np.ones((5,5),np.uint8)) if i.endswith('-ben') else 0*ak; ak=ak*(1-xa) # nhìn ngang thì bỏ bàn tay bên kia ló ra: để lại thì bàn tay gần bị kéo to cho vừa, nhìn như sáu ngón
    a0=don(a0); c0,a0=phong(c0,a0,ak); c,a,dc=canhchung(c0,a0,ak); T=daunguyen(khop(nhan(ck,ak,sex),nhan(c,a,sex),chat(i,ak.shape[0])),i,ak,np.nonzero((a0>.5).any(1))[0][0]+dc[1]); c,a=nan(c0,a0,T,dc,DU)
    if xa.any(): # AI vẽ ngón của bàn tay bên kia thì xoá: mảng da nhỏ nằm ở chỗ đó mà không dính bàn tay gần
        them=lambda m:cv2.copyMakeBorder(m.astype(np.uint8),DU,0,0,0,cv2.BORDER_CONSTANT,value=0)>0; _,l=cv2.connectedComponents(((a>.1)&(c[...,2]>c[...,0]+12)).astype(np.uint8)); gan=np.unique(l[them(taygan(i,*ak.shape))]); du=[k for k in np.unique(l[them(xa)]) if k and k not in gan and (l==k).sum()<3000]
        a=np.minimum(a,1-cv2.GaussianBlur(cv2.dilate(np.isin(l,du).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.6)); a[a<.12]=0
    if i.endswith('-ben'): a=tayxa(c,a)
    if not i.endswith('-ben'):
        c,a=cang(c,a,ak,sex=='nu')
        if sex=='nam' and not i.endswith('-cheo'): c,a=gau(c,a)
        if '-gia' in i and i.endswith('-sau'): c=khuyu(c,a)
    y=np.arange(len(a))[:,None]; t=em(y,300+DU,340+DU)*(1-em(y,1230+DU,1260+DU)); a=a.astype(np.float32); c=np.where(a[...,None]>.95,c,loang(c,a)); E=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)); a=a*(1-t)+cv2.morphologyEx(a,cv2.MORPH_OPEN,E(9))*t # bỏ gai nhọn vài điểm ảnh; đừng lấp khe nách, lấp là ra mảng nâu lem
    d=np.hypot(T[...,0],T[...,1])[a[DU:]>.5]
    print(f'{i}: viền lệch tb/90/max  %.1f/%.1f/%.1f  →  %.1f/%.1f/%.1f px, dời chung %d,%d, dời riêng tối đa %.0f'%(*lech(a0,ak),*lech(a[DU:],ak),*dc,d.max()))
    for ma,c,a in [(i,c,a)]+[(i[:-len(q)]+l,c[:,::-1],a[:,::-1]) for q,l in (('-ben','-phai'),('-cheo','-cheophai')) if i.endswith(q)]: cv2.imwrite(f'{C}/g/{ma}.png',np.dstack([c,a*255]).astype(np.uint8)); xuat(ma,c,a) # người cân hai bên nên góc quay sang phải là ảnh lật của góc quay sang trái
if __name__=='__main__':
    if sys.argv[1:2]==['--xuat']: # chỉ xuất lại tranh/ từ ảnh đã canh (.cache/g)
        for f in sorted(glob.glob(C+'/g/n*.png')): c,a=tai(f); xuat(os.path.basename(f)[:-4],c,a)
        sys.exit()
    for i in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(C+'/v/n*.png')): lam(i)
