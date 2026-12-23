# Nướng da: ghép các ảnh vẽ quanh người (KHUNG.duoi) của mỗi dáng thành một tấm da liền, để xoay góc nào cũng sạch: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/nuong.py [mã…]   (vd. nam-gay; cần numpy, scipy, opencv-python)
# Đọc .cache/g/<mã>.png (ảnh đã canh, khop.py), .cache/n/ (lưới, luoi.mjs) → tranh/<mã>-da.webp
# Các ảnh có hướng sáng hơi khác nhau nên tách hai lớp: màu nền (mờ) hòa rộng dần quanh người, chi tiết (nét) lấy từ ảnh nhìn thẳng vào chỗ đó nhất và không bị phần khác che. Chỗ không ảnh nào thấy (hông sau bàn tay, nách, bẹn) chỉ có màu nền.
import sys,os,json,numpy as np,cv2; from scipy import sparse; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt
from khop import to,diu
D=os.path.dirname(os.path.abspath(__file__)); C=D+'/.cache'; RA=D+'/tranh'; CO=1536
def trong_tam(q,t,x,y): # toạ độ trọng tâm của điểm (x, y) trong tam giác t
    a,b,c=q[t,0],q[t,1],q[t,2]; d=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]); d=np.where(np.abs(d)<1e-9,1e-9,d); u=((b[:,1]-c[:,1])*(x-c[:,0])+(c[:,0]-b[:,0])*(y-c[:,1]))/d; v=((c[:,1]-a[:,1])*(x-c[:,0])+(a[:,0]-c[:,0])*(y-c[:,1]))/d; return np.stack([u,v,1-u-v],1).astype(np.float32)
def lay(im,x,y): # x, y: chỉ số điểm ảnh; cv2.remap giới hạn 32767 cột nên gấp thành bảng
    n=len(x); w=2048; h=-(-n//w); X=np.zeros(h*w,np.float32); Y=X.copy(); X[:n]=x; Y[:n]=y; r=cv2.remap(im,X.reshape(h,w),Y.reshape(h,w),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); return r.reshape(h*w,-1)[:n]
def anhve(ma,X0,R): # ảnh đã canh; máy không còn .cache/g thì lấy lại từ tranh/
    if os.path.exists(f:=f'{C}/g/{ma}.png'): im=cv2.imread(f,-1).astype(np.float32); im[...,:3]=diu(im[...,:3],im[...,3]/255); return im
    w=cv2.imread(f'{RA}/{ma}.webp').astype(np.float32); im=np.zeros((w.shape[0],1024,4),np.float32); im[:,X0:X0+R,:3]=w[:,:R]; im[:,X0:X0+R,3]=w[:,R:,1]; return im
em=lambda t,a,b:(lambda s:s*s*(3-2*s))(np.clip((t-a)/(b-a),0,1)); mo=lambda a,k:cv2.erode(a.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))>0; no=lambda a,k:cv2.dilate(a.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))>0
class Gioi:
    def __init__(s,sex):
        N=C+'/n/'+sex; s.J=json.load(open(N+'.json')); s.F=np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int); s.goc=np.fromfile(N+'-goc.f32','<f4').reshape(-1,3); s.uv=np.fromfile(N+'-uv.f32','<f4').reshape(-1,2); s.nhom=np.fromfile(N+'-nhom.u8',np.uint8); s.e=np.fromfile(N+'-e.f32','<f4').reshape(-1,2); s.sex=sex; s.qua=s.J['khung']['duoi']
        q=s.uv[s.F]*CO; s.id=to(q,CO,CO,range(len(s.F))); y,x=np.nonzero(s.id>=0); s.o=(y,x); s.t=s.id[y,x]; s.b=trong_tam(q,s.t,x+.5,y+.5).clip(-.3,1.3); s.b/=s.b.sum(1,keepdims=True); s.g=s.nhom[s.F[s.t,0]]; s.p=s.noi(s.goc); s.cap=(s.g==1)*(1-em(s.noi(s.e)[:,1],2.3,2.5)) # cap: dải xanh ở cạp quần, gấu áo
        # Lưới hàn (bỏ chỗ cắt của tấm da) để hòa màu nền dọc theo mặt da: mỗi lượt lấy trung bình với các đỉnh kề
        k=np.c_[np.round(s.goc*200),s.nhom]; _,s.dau,s.han=np.unique(k,axis=0,return_index=True,return_inverse=True); s.han=s.han.ravel(); f=s.han[s.F]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); n=len(s.dau); A=sparse.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; A=A+sparse.identity(n)*2; s.A=(sparse.diags(1/np.asarray(A.sum(1)).ravel())@A).astype(np.float32); s.gh=s.nhom[s.dau]; s.caph=(s.gh==1)&(s.e[s.dau,1]<2.4)
        s.ganh={g:s.noi(cKDTree(s.goc[s.nhom==g]).query(s.goc)[0][:,None])[:,0] for g in (4,5) if (s.nhom==g).any()} # cách tóc bao xa (cm). Nam có hai lưới tóc: 4 trẻ, 5 lớn tuổi
    def noi(s,A): return np.einsum('ij,ijk->ik',s.b,A[s.F[s.t]].reshape(len(s.t),3,-1))
    def lan(s,x,k):
        for _ in range(k): x=s.A@x
        return x
def nuong(G,ma):
    V=np.fromfile(f'{C}/n/{ma}.f32','<f4').reshape(len(G.goc),-1); n=len(G.t); SO=len(G.qua); m=len(G.dau); X0,R=G.J['khung']['X0'],G.J['khung']['RONG']; cao=G.goc[:,1].max(); mt=G.goc[G.nhom==2,1].mean(); tg=5 if 5 in G.ganh and '-gia' in ma else 4; mat=lambda y,g:((g==0)|(g==2))*em(y,.86*cao,.885*cao)
    ct=np.zeros((SO,n,3),np.float32); wt=np.zeros((SO,n),np.float32); cd=np.zeros((SO,m,3),np.float32); wd=np.zeros((SO,m),np.float32)
    for q in range(SO): # 0 trước, 1 sau lưng, 2 3 ngang, 4 5 chếch
        im=anhve(ma+G.qua[q],X0,R); a=im[...,3]/255; mau=im[...,:3]; h,w=a.shape; ben=cv2.morphologyEx((a>.6).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); xa=cv2.distanceTransform(ben,cv2.DIST_L2,5); ben=ben>0; hs=cv2.cvtColor(mau.astype(np.uint8),cv2.COLOR_BGR2HSV); H,S=[hs[...,k].astype(int) for k in range(2)]
        vai=(H>98)&(H<135)&(S>70)&(a>.5)&(np.arange(h)[:,None]>(200 if G.sex=='nu' else 540))
        A=V[:,6+q*4:10+q*4]; T=np.stack([A[:,0]*R+X0,A[:,1]*h],1); f=T[G.F]; z=A[:,2][G.F]; I=to(f,h,w,np.argsort(-z.mean(1))); yy,xx=np.nonzero(I>=0); t=I[yy,xx]; S0=np.full((h,w),9,np.float32); S0[yy,xx]=(trong_tam(f,t,xx+.5,yy+.5).clip(-.5,1.5)*z[t]).sum(1); gay=cv2.dilate(S0,np.ones((3,3)))-cv2.erode(S0,np.ones((3,3)))>.03; xa=np.minimum(xa,cv2.distanceTransform((~gay).astype(np.uint8),cv2.DIST_L2,5)); S0=cv2.erode(S0,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))) # gay: chỗ gãy khúc giữa hai phần thân (cánh tay trước sườn), ảnh có viền sáng ở đó nên tránh
        xanh=(mau[...,0]>.82*mau[...,2])&(a>.02); nl,nh_,st,_=cv2.connectedComponentsWithStats(xanh[:230].astype(np.uint8)) if q==0 else (0,0,0,0)
        if q==0: xanh[:230]&=(st[:,3]>24)[nh_] # mắt cũng xanh trắng nhưng thấp, chỉ bỏ dải viền sáng dọc mép mặt
        lop={0:ben&~no(vai,3)&~no(xanh,5),1:mo(vai,3),2:ben}; anh={} # da: bỏ chỗ ánh xanh hắt vào mép tay, chân
        for g,k in lop.items(): k=k.astype(np.float32); b=cv2.GaussianBlur(np.dstack([mau*k[...,None],k]),(0,0),5); anh[g]=np.dstack([mau,k,b[...,:3]/np.maximum(b[...,3:],1e-3),xa])
        def xem(B,nh,y0): # màu nét, màu mờ, phần thấy được của từng điểm; mặt, tóc thì dễ dãi hơn: hốc mắt, cánh mũi, đỉnh đầu vẫn lấy ở ảnh
            x,y=B[:,0]*R+X0-.5,B[:,1]*h-.5; r=np.zeros((len(x),8),np.float32)
            for g in np.unique(nh): k=nh==g; r[k]=lay(anh[min(g,2)],x[k],y[k])
            cos=B[:,3].clip(0,1); ng=np.sqrt(1-cos**2)/np.maximum(cos,.2); return r,cos,em(.014+.012*ng+.03*np.maximum(mat(y0,nh),nh>3)-(B[:,2]-lay(S0,x,y)[:,0]),0,.006)*em(r[:,3],.6,1.)*np.where(nh>3,em(r[:,7],.5,4),em(r[:,7],3,13))
        r,cos,thay=xem(G.noi(A),G.g,G.p[:,1]); ct[q]=r[:,:3]; k=mat(G.p[:,1],G.g); mep=np.zeros((CO,CO),np.uint8); mep[G.o]=thay<.05; wt[q]=cos**8*thay*(em(cv2.distanceTransform(1-mep,cv2.DIST_L2,5)[G.o],0,24)+1e-3)*((1+7*k)*(1-k+k*em(cos,.6,.76)) if q==0 else 1) # mặt lấy ở ảnh trước, má, thái dương và tai lấy ở ảnh ngang (ảnh trước có viền sáng, tóc ở mép mặt)
        # mep: gần chỗ ảnh này hết thấy thì nhường dần cho ảnh khác, khỏi thành vệt nối
        r,cos,thay=xem(A[G.dau],G.gh,G.goc[G.dau,1]); cd[q]=r[:,4:7]; wd[q]=cos**2.5*thay
        if q==0: cos_t=G.noi(A)[:,3]; hy=G.p[:,1]/cao; goc=np.degrees(np.arctan2(abs(G.p[:,0]),G.p[:,2]+3)); truoc=(G.g==0)*np.maximum((G.sex=='nam')*em(hy,.635,.69)*(1-em(hy,.76,.815))*(1-em(goc,50,66)),em(hy,.53,.56)*(1-em(hy,.64,.69))*(1-em(goc,28,48)))
        if q==0: tran=(G.g==0)*em(G.p[:,1],mt-2.5,mt-1)*em(cos_t,.38,.5) # thái dương: đuôi chân mày ở ảnh ngang lệch với ảnh trước nên chỉ để màu nền
        if q>1: wt[q]*=(1-truoc)*(1-tran if q<4 else 1) # ngực nam, quanh rốn: nét chỉ lấy ở ảnh trước, không thì đầu ngực, rốn bị đôi
    # Màu nền từng ảnh lan ra khỏi chỗ nó thấy, rồi hòa các ảnh theo phần lan. Dải xanh cạp quần, gấu áo có màu nền riêng để chỗ khuất vẫn rõ mép
    def nenmau(lay_):
        nen=np.zeros((SO,m,3)); rong=np.zeros((SO,m))
        for q in range(SO): w=wd[q]*lay_; W=G.lan(np.c_[cd[q]*w[:,None],w].astype(np.float64),14); rong[q]=W[:,3]; nen[q]=W[:,:3]/np.maximum(W[:,3:],1e-12)
        hoa=(nen*rong[...,None]).sum(0); W=rong.sum(0); trong=W<1e-5
        for g in np.unique(G.gh): # chỗ khuất hẳn: màu nền của chỗ gần nhất cùng lớp
            co=np.nonzero(~trong&(G.gh==g))[0]; th=np.nonzero(trong&(G.gh==g))[0]
            if len(th) and len(co): P=G.goc[G.dau]*[1,2,1]; i=cKDTree(P[co]).query(P[th])[1]; hoa[th]=hoa[co[i]]/W[co[i],None]; W[th]=1
        hoa=G.lan(hoa/np.maximum(W,1e-12)[:,None],2); return [G.noi(a[G.han].astype(np.float32)) for a in (hoa,*[np.where(rong[q][:,None]>1e-6,nen[q],hoa) for q in range(SO)])]
    N0,N1=nenmau(~G.caph),nenmau(G.caph); k=G.cap[:,None]; N=[a*(1-k)+b*k for a,b in zip(N0,N1)]; s=wt.sum(0); c=N[0].copy()
    san=np.where(G.g>3,1e-7,np.where(G.p[:,1]<.86*cao,.03,2e-3)) # thân: chỗ ảnh nào cũng chỉ thấy xiên (bắp tay sau) thì bỏ nét, giữ màu nền cho êm
    for q in range(SO): c+=(ct[q]-N[1+q])*(wt[q]/np.maximum(s,san))[:,None]
    # Màu: thân bỏ ánh xanh của viền sáng (b/g, g/r không quá mức thường gặp của chính người đó); tóc một màu, chỉ giữ sáng tối; da sát chân tóc sẫm dần vào tóc
    lum=lambda x: x@np.float32([.11,.59,.3]); c=np.maximum(c,1); k=(G.g==0)&(G.p[:,1]<.86*cao); t=c[k]; r=np.percentile(t[:,1]/t[:,2],75); t[:,1]=np.minimum(t[:,1],t[:,2]*r); r=np.percentile(t[:,0]/t[:,1],75); t[:,0]=np.minimum(t[:,0],t[:,1]*r); c[k]=t
    k=(G.g==1)&(G.cap<.5); mv=np.median(c[k],0); khuat=np.zeros((CO,CO),np.uint8); khuat[G.o]=k&(s<2e-3); khuat=cv2.GaussianBlur(cv2.morphologyEx(khuat,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27))).astype(np.float32),(0,0),5)[G.o]*k # vải: chỗ khuất giữa hai đùi thì sẫm, vụn xanh sáng dưới cạp quần thì về màu vải, vệt sáng thì hạ xuống
    f=np.maximum(k*(G.cap<.02)*em(c[:,0]-c[:,2],70,105),khuat)[:,None]; c=c*(1-f)+mv*(1-.28*(khuat*(1-em(abs(G.p[:,0]),9,13)))[:,None])*f; l=lum(c); c=np.where(k[:,None],c*np.minimum(1,1.6*lum(mv)/l)[:,None],c)
    k=(G.g==0)&(G.p[:,1]>=.86*cao); t=c[k]; t[:,0]=np.minimum(t[:,0],t[:,1]*1.03+4); t[:,1]=np.minimum(t[:,1],t[:,2]*1.05+4); c[k]=t
    k=G.g==tg; t=c[k]; f=em(t[:,2]-t[:,0],38,62)[:,None]; mt_=np.median(t[f[:,0]<.1],0); k=G.g>3; t=c[k]; f=em(t[:,2]-t[:,0],38,62)[:,None]; c[k]=lum(t)[:,None]*mt_/lum(mt_)*(1-f)+mt_*f
    f=((G.g==0)*(G.p[:,1]>.86*cao)*np.maximum(1-em(G.ganh[tg],.5,1.3),(1-em(s,0,2e-3))*(1-em(G.ganh[tg],1.6,3)))); k=f>0; h=G.g==tg; f=f[k,None]; c[k]=c[k]*(1-f)+c[h][cKDTree(G.p[h]).query(G.p[k])[1]]*.88*f
    o=np.zeros((CO,CO,3),np.float32); o[G.o]=c; j=distance_transform_edt(G.id<0,return_distances=False,return_indices=True); o=o[j[0],j[1]]; cv2.imwrite(f'{RA}/{ma}-da.webp',np.clip(o+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
    print(ma,'thấy %.1f%%'%((s>2e-3).mean()*100),os.path.getsize(f'{RA}/{ma}-da.webp')//1024,'KB')
if __name__=='__main__':
    ds=sys.argv[1:] or sorted(f[:-10] for f in os.listdir(RA) if f.endswith('-phai.webp')); G={}
    for ma in ds: s=ma.split('-')[0]; G[s]=G.get(s) or Gioi(s); nuong(G[s],ma)
