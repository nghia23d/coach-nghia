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
def diu(c,a):
    # Bớt viền sáng xanh trắng AI vẽ quanh người: để nguyên thì nhìn như cắt dán, xoay đi lại thành vệt trên da, trên tóc. Da: đưa về màu da sát bên trong; tóc: bỏ ánh xanh; vải giữ nguyên
    y=np.arange(len(a))[:,None]-DU; L=(c@np.float32([.11,.59,.3])); b,r=c[...,0],np.maximum(c[...,2],1); xa=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5)
    sach=((xa>8)&(b/r<.74)&(r-b>30)).astype(np.float32); A=cv2.GaussianBlur(c*sach[...,None],(0,0),9); W=cv2.GaussianBlur(sach,(0,0),9); t=A/np.maximum(W,1e-3)[...,None]; tL=np.maximum(t@np.float32([.11,.59,.3]),1); s=L/tL; da=np.clip(W*12,0,1)*(r>95)*(b<r*1.35)
    mep=np.clip((9-xa)/3,0,1)*em(s,.95,1.1); xanh=em(b/r,.76,.92)*np.clip((60-xa)/20,0,1)*(y>215); w=(np.maximum(mep*.85,xanh*.9)*da*(1-em(y,1335,1355)))[...,None]; o=c+(t*np.clip(s,.5,1.1)[...,None]-c)*w
    toc=(y<215)*(1-da)*em(b-r,4,34)*.8; return o+(L[...,None]*np.float32([1.0,.97,.95])*.85-o)*toc[...,None]
DA={'nam':(73.,17.5,25.),'nu':(75.5,16.,24.)} # màu da chung của cả bộ (Lab)
def tongda(i,c,a):
    # Mỗi lần vẽ AI ra một tông da (hay ngả cam): đo màu da trên thân rồi dời cả da về màu chung, xoay góc nào, đổi dáng nào cũng cùng một người
    y=np.arange(len(a))[:,None]-DU; sang=lambda c:cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2Lab); L=sang(c); la=cv2.erode(((a>.98)&(c[...,0]<c[...,2]*.92)&(y>300)&(y<1400)).astype(np.uint8),np.ones((7,7),np.uint8))>0
    L+=(np.float32(DA[i.split('-')[0]])-np.median(L[la],0))*em(c[...,2]-c[...,0],14,44)[...,None]
    if i.startswith('nam'): # đầu ngực AI vẽ sậm quá: pha một nửa với da quanh đó
        n0,n1=360+DU,620+DU; K=L[n0:n1].copy(); w=(la[n0:n1]).astype(np.float32); tb=lambda v,m,s:cv2.GaussianBlur(v*(m[...,None] if v.ndim>2 else m),(0,0),s)/np.maximum(cv2.GaussianBlur(m,(0,0),s),1e-3)[...,None][(...,) if v.ndim>2 else (...,0)]
        d=(K[...,1]-tb(K[...,1],w,22)>3.2)&(w>0); k,nh,tk,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(d.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))); tot=[j for j in range(1,k) if 60<tk[j,4]<1500 and max(tk[j,2],tk[j,3])<48 and tk[j,4]>.45*tk[j,2]*tk[j,3]]
        if tot: m=cv2.dilate(np.isin(nh,tot).astype(np.uint8),np.ones((7,7),np.uint8)).astype(np.float32); L[n0:n1]=K+(tb(K,w*(1-m)+1e-4,9)-K)*(cv2.GaussianBlur(m,(0,0),2.)*.5)[...,None]
    return np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR),0,1)*255
def xuat(i,c,a,q=88):
    c=tongda(i,diu(c,a),a); M=np.repeat((a*255)[...,None],3,2); cv2.imwrite(f'{RA}/{i}.webp',np.clip(np.hstack([loang(c,a)[:,X0:X0+RONG],M[:,X0:X0+RONG]])+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
def don(a):
    d=cv2.distanceTransform((a<.9).astype(np.uint8),cv2.DIST_L2,5); y=np.arange(a.shape[0])[:,None]; xa=np.where(y<215,16.,5.); return (a*np.clip((xa*1.6-d)/(xa*.6),0,1)).astype(np.float32)
def canhchung(c,a,ak):
    # AI hay vẽ lệch cả người vài chục px: dời cả ảnh về chỗ chồng khít khung nhất trước đã
    m=60; r=cv2.matchTemplate(cv2.copyMakeBorder(ak,m,m,m,m,cv2.BORDER_CONSTANT,value=0),a,cv2.TM_CCORR_NORMED); y,x=np.unravel_index(r.argmax(),r.shape); M=np.float32([[1,0,x-m],[0,1,y-m]]); h,w=a.shape
    p=cv2.warpAffine(np.dstack([c*a[...,None],a]),M,(w,h)); return np.clip(p[...,:3]/np.maximum(p[...,3:],1e-3),0,255),p[...,3],(int(x-m),int(y-m))
def to(q,h,w,thu): # vẽ số thứ tự tam giác (theo thứ tự `thu`, sau đè trước)
    im=np.full((h,w),-1,np.int32); z=np.round(q*16-8).astype(np.int32)
    for t in thu: cv2.fillConvexPoly(im,z[t],int(t),cv2.LINE_8,4)
    return im
def trong_tam(q,t,x,y): # toạ độ trọng tâm của điểm (x, y) trong tam giác t
    a,b,c=q[t,0],q[t,1],q[t,2]; d=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]); d=np.where(np.abs(d)<1e-9,1e-9,d); u=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/d; v=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/d; return np.stack([u,v,1-u-v],1).astype(np.float32)
def anhve(i): # ảnh đã canh; máy không còn .cache/g thì lấy lại từ tranh/
    if os.path.exists(f:=f'{C}/g/{i}.png'): im=cv2.imread(f,-1).astype(np.float32); a=im[...,3]/255; im[...,:3]=tongda(i,diu(im[...,:3],a),a); return im
    w=cv2.imread(f'{RA}/{i}.webp').astype(np.float32); im=np.zeros((w.shape[0],1024,4),np.float32); im[:,X0:X0+RONG,:3]=w[:,:RONG]; im[:,X0:X0+RONG,3]=w[:,RONG:,1]; return im
def noinao(i): # lưới của dáng i: chỗ từng đỉnh trên ảnh (x, y theo 0–1, độ sâu), cao tới đâu (0 là sàn, 1 là đỉnh đầu), mặt lưới, dáng gốc
    N=C+'/n/'+i.split('-')[0]; J=json.load(open(N+'.json')); D=J['khung']['duoi']; q=max((k for k in range(len(D)) if i.endswith(D[k])),key=lambda k:len(D[k])); goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3)
    A=np.fromfile(f"{C}/n/{i[:len(i)-len(D[q])]}.f32",'<f4').reshape(len(goc),-1); return A[:,6+q*4:9+q*4],A[:,1]/A[np.fromfile(N+'-nhom.u8',np.uint8)==0,1].max(),np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int),goc
def daunguyen(T,i,a): # đầu chỉ được xoay, dời và phóng đều cả khối nên mặt y như tranh; ép theo viền lưới thì mũi nhọn ra, sọ dẹt đi. Từ cằm xuống gốc cổ thì chuyển dần sang độ dời thường
    A,cao,_,_=noinao(i); h,w=a.shape; cam=A[(cao>.868)&(cao<.95),1].max()*h; y,x=np.nonzero(a[:int(cam)]>.5); p=x+1j*y; q=p+T[y,x,0]+1j*T[y,x,1]; m,n=p.mean(),q.mean(); k=(np.conj(p-m)*(q-n)).sum()/(np.abs(p-m)**2).sum()
    y,x=np.mgrid[0:h,0:w].astype(np.float32); t=n+k*(x+1j*y-m)-x-1j*y; u=em(y,cam-5,cam+75)[...,None]; print('  đầu phóng %.3f, xoay %.1f độ'%(abs(k),np.degrees(np.angle(k)))); return (T*u+np.dstack([t.real,t.imag])*(1-u)).astype(np.float32)
def taygan(i,h,w,xa=False): # chỗ thấy cánh tay phía gần (đè lên thân) trên khung ngang; xa: cánh tay bên kia ló ra
    A,_,F,goc=noinao(i); tay=np.fromfile(f"{C}/n/{i.split('-')[0]}-tay.f32",'<f4'); T=to(np.stack([A[:,0]*RONG+X0,A[:,1]*h],1)[F],h,w,np.argsort(-A[F,2].mean(1))); k=(tay[F].mean(1)>.5)&(goc[F,0].mean(1)*(-1 if xa else 1)>0); return (T>=0)&k[np.maximum(T,0)]
MIN={'nam-gia':(400,660,.8),'nam-gia-sau':(300,640,.6),'nam-giabeo':(400,640,.55),'nam-giabeo-sau':(300,640,.5),'nu-gia':(500,660,.6),'nu-gia-sau':(500,660,.5),'nu-giabeo':(500,660,.5)} # thân người già: từ hàng nào tới hàng nào, bớt bao nhiêu phần vệt sườn, nếp nhăn (góc ngang, chếch lấy như mặt trước)
def tia(i,c,a): # tỉa tranh trước khi canh, khỏi phải vẽ lại
    h,w=a.shape; y=np.arange(h,dtype=np.float32)[:,None]; x=np.arange(w,dtype=np.float32)[None]; da=((c[...,2]>c[...,0]+14)&(a>.9)).astype(np.float32); m=MIN.get(i) or (MIN.get(i.rsplit('-',1)[0]) if i.endswith(('-ben','-cheo')) else None)
    if m: # AI vẽ người già hay hằn xương sườn, nhìn gân guốc: lọc song phương trên độ sáng, giữ hạt da và các mép rõ (nách, nếp ngực, tay)
        L=cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2Lab); l=L[...,0].copy(); u=l*da+cv2.GaussianBlur(l*da,(0,0),20)/np.maximum(cv2.GaussianBlur(da,(0,0),20),1e-3)*(1-da)
        for _ in range(3): u=cv2.bilateralFilter(u.astype(np.float32),0,5.5,16)
        L[...,0]=l+(u+l-cv2.GaussianBlur(l,(0,0),2.2)-l)*em(y,m[0],m[0]+40)*(1-em(y,m[1]-14,m[1]))*cv2.GaussianBlur(cv2.erode(da.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32),(0,0),2.5)*m[2]; c=np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR),0,1)*255
    if i=='nam-beophi': # hàm vuông, phình ra hơn má nhìn như sưng: thu góc hàm, nới cổ cho liền
        t=np.nonzero(a[150]>.5)[0].mean(); k=1+.105*np.exp(-((y-207)/21)**2/2)-.05*np.exp(-((y-240)/9)**2/2); r=cv2.remap(np.dstack([c*a[...,None],a]),np.repeat(t+(x-t)*k,1,0).astype(np.float32),np.repeat(y,w,1),cv2.INTER_CUBIC); a=np.clip(r[...,3],0,1); c=np.clip(r[...,:3]/np.maximum(a,1e-3)[...,None],0,255)
    if i.startswith('nam') and not i.endswith(('-sau','-ben')): # dây rút trắng tinh nhìn như miếng dán: ngả xanh nhạt
        d=((c.min(2)>105)&(c.max(2)-c.min(2)<60)&(a>.5)&(y>600)&(y<800)).astype(np.uint8); v=cv2.GaussianBlur(cv2.dilate(d,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.8)[...,None]; c=c*(1-v)+(c@np.float32([.11,.59,.3]))[...,None]*np.float32([.96,.80,.70])*v
    return c,a
def lam(i):
    sex=i.split('-')[0]; ck,ak=tai(f'{C}/k/{i}.png'); c0,a0=tia(i,*tai(f'{C}/v/{i}.png')); xa=cv2.dilate(taygan(i,*ak.shape,True).astype(np.uint8),np.ones((5,5),np.uint8)) if i.endswith('-ben') else 0*ak; ak=ak*(1-xa) # nhìn ngang thì bỏ bàn tay bên kia ló ra: để lại thì bàn tay gần bị kéo to cho vừa, nhìn như sáu ngón
    a0=don(a0); c,a,dc=canhchung(c0,a0,ak); T=daunguyen(khop(nhan(ck,ak,sex),nhan(c,a,sex),chat(i,ak.shape[0])),i,ak); c,a=nan(c0,a0,T,dc,DU)
    if xa.any(): # AI vẽ ngón của bàn tay bên kia thì xoá: mảng da nhỏ nằm ở chỗ đó mà không dính bàn tay gần
        them=lambda m:cv2.copyMakeBorder(m.astype(np.uint8),DU,0,0,0,cv2.BORDER_CONSTANT,value=0)>0; _,l=cv2.connectedComponents(((a>.1)&(c[...,2]>c[...,0]+12)).astype(np.uint8)); gan=np.unique(l[them(taygan(i,*ak.shape))]); du=[k for k in np.unique(l[them(xa)]) if k and k not in gan and (l==k).sum()<3000]
        a=np.minimum(a,1-cv2.GaussianBlur(cv2.dilate(np.isin(l,du).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32),(0,0),.6)); a[a<.12]=0
    d=np.hypot(T[...,0],T[...,1])[a[DU:]>.5]
    print(f'{i}: viền lệch tb/90/max  %.1f/%.1f/%.1f  →  %.1f/%.1f/%.1f px, dời chung %d,%d, dời riêng tối đa %.0f'%(*lech(a0,ak),*lech(a[DU:],ak),*dc,d.max()))
    for ma,c,a in [(i,c,a)]+[(i[:-len(q)]+l,c[:,::-1],a[:,::-1]) for q,l in (('-ben','-phai'),('-cheo','-cheophai')) if i.endswith(q)]: cv2.imwrite(f'{C}/g/{ma}.png',np.dstack([c,a*255]).astype(np.uint8)); xuat(ma,c,a) # người cân hai bên nên góc quay sang phải là ảnh lật của góc quay sang trái
if __name__=='__main__':
    if sys.argv[1:2]==['--xuat']: # chỉ xuất lại tranh/ từ ảnh đã canh (.cache/g)
        for f in sorted(glob.glob(C+'/g/n*.png')): c,a=tai(f); xuat(os.path.basename(f)[:-4],c,a)
        sys.exit()
    for i in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(C+'/v/n*.png')): lam(i)
