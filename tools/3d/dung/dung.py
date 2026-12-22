# dựng nhân vật cho web: python dung.py <nam|nu> → public/assets/3d/nguoi-<gioi>.bin.gz (gzip: 4 byte độ dài + JSON mô tả + các mảng; đọc ở src/scripts/body-shape.js)
import sys,json,gzip,struct
import numpy as np,trimesh,scipy.sparse as sp,scipy.sparse.csgraph; from scipy.spatial import cKDTree; from dang import Nguoi,doc,VAO,vongthem; from khop import MOC,S,wt,sk; from khop_moc import tri,yup; from da import mau_da; from may import ao_nu,Than,st
sx=sys.argv[1]; nam=sx=='nam'; N=Nguoi(sx); K=N.K; G=N.G; V=N.V; nv=len(V); nb=G['nb']; T=N.T; X,A3,XF=K['X'],K['A3'],K['F']; H=1.684 if nam else 1.641; mx=trimesh.Trimesh(X,XF,process=False)
Zu=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1) # Blender z lên → y lên
Zd=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1)
def neo(P):
    p,_,t=mx.nearest.on_surface(P); b=np.clip(trimesh.triangles.points_to_barycentric(X[XF[t]],p),0,1); return XF[t],b/b.sum(1,keepdims=True)
# --- xương gọn: 0 gốc, 1 ngực, 2 cổ, 3 đầu, rồi mỗi bên đòn, cánh tay, cẳng tay, bàn tay
XG=['goc','nguc','co','dau']+[k+s for s in 'LR' for k in('don','tay','cang','ban')]+[k+s for s in 'LR' for k in('dui','ong','chan')]; CHA=[-1,0,1,2,1,4,5,6,1,8,9,10,0,12,13,0,15,16]; NX=len(XG) # chân: đùi, ống chân, bàn chân
def xuong(b):
    s=b[-1]; 
    if b.startswith(('clavicle','shoulder')): return 'don'+s
    if b.startswith('upperarm'): return 'tay'+s
    if b.startswith('lowerarm'): return 'cang'+s
    if b.startswith(('wrist','metacarp','finger')): return 'ban'+s
    if b.startswith('neck'): return 'co'
    if b.startswith(('spine01','spine02','breast')): return 'nguc'
    if b.startswith('upperleg'): return 'dui'+s
    if b.startswith('lowerleg'): return 'ong'+s
    if b.startswith(('foot','toe')): return 'chan'+s
    if b.startswith(('root','spine','pelvis')): return 'goc'
    return 'dau'
W0=np.zeros((20000,NX)); 
for b,L in wt.items(): L=np.array(L); np.add.at(W0[:,XG.index(xuong(b))],L[:,0].astype(int),L[:,1])
W0=W0[:len(X)]; W0/=np.maximum(W0.sum(1,keepdims=True),1e-9); mo=MOC[sx]
JO={'goc':[0,mo['hip'][1],0],'nguc':[0,.715*H,-.01],'co':[0,mo['neck'][1]-.01,-.03],'dau':[0,mo['neck'][1]+.075,-.012]}
for s,q in(('L',1),('R',-1)): f=lambda k:[mo[k][0]*q,mo[k][1],mo[k][2]]; JO['don'+s]=[.02*q,mo['sh'][1]-.01,.0]; JO['tay'+s]=f('sh'); JO['cang'+s]=f('el'); JO['ban'+s]=f('wr'); JO['dui'+s]=f('hip'); JO['ong'+s]=f('knee'); JO['chan'+s]=f('ankle')
J=np.array([JO[k] for k in XG],float)
def dinhda(P=None,nb_=None,dau=False): # trọng số da 12 xương → 4 mạnh nhất
    if dau: w=np.zeros((len(P),NX)); w[:,3]=1
    else: n_,b_=nb_; w=(W0[n_]*b_[...,None]).sum(1)
    i=np.argsort(-w,1)[:,:4]; w=np.take_along_axis(w,i,1); w/=w.sum(1,keepdims=True); q=np.round(w*255).astype(int); q[:,0]+=255-q.sum(1); return i.astype(np.uint8),q.astype(np.uint8)
def ke(F_,n): e=np.vstack([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A.data[:]=1; return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
def phap(P,F_): return np.array(trimesh.Trimesh(P,F_,process=False).vertex_normals)
def bien(T_):
    e=np.vstack([T_[:,[0,1]],T_[:,[1,2]],T_[:,[2,0]]]); u,i,c=np.unique(np.sort(e,1),axis=0,return_inverse=True,return_counts=True); b=e[c[i.ravel()]==1]; nx=dict((a,b_) for a,b_ in b); L=[]
    while nx:
        a=next(iter(nx)); l=[a]; x=nx.pop(a)
        while x!=a and x in nx: l.append(x); x=nx.pop(x)
        L.append(l)
    return L
# --- các mảnh: ten, V, T, màu sRGB, nhóm (0 da, 1 tóc, 2 vải, 3 giày tất, 4 mắt), cách theo dáng: 'da' (neo + số lượt mượt) | 'dau' | 'chanL/R'
M=[]
def thuan(P,F_): # mặt nào cũng quay ra ngoài: xét dấu thể tích của từng mảnh rời quanh tâm mảnh (mảnh đối xứng gương hay bị lộn)
    F_=np.asarray(F_,int).copy(); P=np.asarray(P,float); e=np.vstack([F_[:,[0,1]],F_[:,[1,2]]]); lb=sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),len(P))),directed=False)[1]; n_=np.bincount(lb); c=np.stack([np.bincount(lb,P[:,i])/n_ for i in range(3)],1); l=lb[F_[:,0]]; a,b,d=(P[F_[:,i]]-c[l] for i in range(3)); v=np.bincount(l,(np.cross(a,b)*d).sum(1),len(n_)); f=v[l]<0; F_[f]=F_[f][:,::-1]; print('  lật',int((v<0).sum()),'/',len(np.unique(l)),'mảnh'); return F_
def them(ten,P,F_,mau,nhom,kieu,muot=0,uv=None,N_=None):
    F_=thuan(P,F_); M.append(dict(ten=ten,V=np.asarray(P,float),T=np.asarray(F_,int),C=np.broadcast_to(np.asarray(mau,float),(len(P),3)).copy(),nhom=nhom,kieu=kieu,muot=muot,uv=np.zeros((len(P),2)) if uv is None else uv))
B=Than(sx); x,y,z=G['V'].T; ax=np.abs(x) # hệ Blender
O=np.load(S+f'bl/do_{sx}.npz'); C=mau_da(G,sx); C=C+.16*(C@[.3,.59,.11])[:,None]*1.-.16*C; C=1-(1-C)*(.90 if nam else .92); XANH=(.16,.36,.93); XANH2=(.10,.24,.72); TRANG=(.95,.96,.98)
an=np.zeros(nv,bool); chan=B.w['chan']>.5; an|=chan&(z<.148) # bàn chân, cổ chân trong giày tất
def vien(ten,P,F_,Nn,r,mau,kieu,muot=0,chon=None,uv=None): # viền may: ống nhỏ chạy theo mép vải
    PP,TT=[],[]; n0=0
    for l in bien(F_):
        l=np.array(l)
        if len(l)<12 or(chon and not chon(P[l])): continue
        Q=P[l]; n=len(l); k=np.arange(n)
        for _ in range(3): Q=.5*Q+.25*(np.roll(Q,1,0)+np.roll(Q,-1,0))
        t=np.roll(Q,-1,0)-np.roll(Q,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; nn=Nn[l]; nn-=t*(nn*t).sum(1,keepdims=True); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; bb=np.cross(t,nn); m=6
        for j in range(m): a=2*np.pi*j/m; PP.append(Q+nn*np.cos(a)*r+bb*np.sin(a)*r*1.5)
        for j in range(m): a,b=n0+j*n+k,n0+((j+1)%m)*n+k; a2,b2=n0+j*n+(k+1)%n,n0+((j+1)%m)*n+(k+1)%n; TT+=[np.c_[a,b,b2],np.c_[a,b2,a2]]
        n0+=m*n
    if PP: P2=np.vstack(PP); T2=np.vstack(TT); them(ten,P2,T2,mau,2,kieu,muot)
def goctru(P,moc=None): # góc quanh trục thân (0 trước, ±1 sau) và độ cao tương đối, để tô kẻ sọc trong shader
    s=np.sign(P[:,0]); return None
if nam:
    Q=np.load(S+'bl/quan_nam1.npz'); P=Zu(Q['V']); F_=tri(np.c_[Q['F'],np.full((len(Q['F']),4-Q['F'].shape[1]),-1)] if Q['F'].shape[1]<4 else Q['F']); A=ke(F_,len(P)); bd=np.zeros(len(P),bool); L=bien(F_); [bd.__setitem__(l,True) for l in L]
    for _ in range(4): P=np.where(bd[:,None],P,.45*P+.55*(A@P))
    for l in L: # gấu và lưng: mượt dọc theo mép, giữ độ cao đều
        l=np.array(l)
        for _ in range(14): P[l]=.4*P[l]+.3*(P[np.roll(l,1)]+P[np.roll(l,-1)])
    for _ in range(3): P=np.where(bd[:,None],P,.5*P+.5*(A@P))
    dy=np.zeros(len(P)); 
    for l in L: # gấu và lưng thẳng hẳn: ép mép vải về mặt phẳng khớp nhất, vải trong 6 cm gần mép dời theo giảm dần
        l=np.array(l); q=P[l]; h=np.c_[q[:,[0,2]],np.ones(len(l))]; k=np.linalg.lstsq(h,q[:,1],rcond=None)[0]; d,i=cKDTree(q).query(P); dy+=((h@k-q[:,1])[i])*np.clip(1-d/.06,0,1)**1.5
    P[:,1]+=dy
    w=np.exp(-(P[:,0]/.062)**2-((P[:,1]-.478*H)/.060)**2)*(P[:,2]>.0)*~bd # thân trước phẳng, kín đáo
    for _ in range(90): P+=(.55*w)[:,None]*(A@P-P)
    hip=np.array(mo['hip']); s=np.sign(P[:,0]); th=np.arctan2(P[:,0],P[:,2]-0.); hc=np.array([[a*hip[0],0,hip[2]] for a in s]); th2=np.arctan2((P-hc)[:,0]*s,(P-hc)[:,2]); lo=st(.56*H,.47*H,P[:,1]); u=np.abs(th)*(1-lo)+np.abs(th2)*lo; uv=np.stack([u/np.pi,(P[:,1]-P[:,1].min())/np.ptp(P[:,1])],1)
    Nn=phap(P,F_); Nn*=np.sign((Nn*(P-[0,P[:,1].mean(),0])*[1,0,1]).sum(1).mean()); them('quan',P,F_,XANH,2,'da',12,uv); them('vienquan',*[(m['V'],m['T']) for m in []][0],XANH2,2,'da') if 0 else None; vien('vienquan',P,F_,Nn,.0016,XANH2,'da',12)
    an|=(z>.352*H+.050)&(z<.583*H-.016)&(B.w['tay']<.4)&(ax<.2)
else:
    f1=ao_nu(B); tren=(.612+.004*st(.02,-.05,y))*H-z; gau=z-(.385*H+.010*H*st(.05,.17,ax)); f2=np.where(B.w['tay']>.35,-.05,np.minimum(tren,gau)); an|=(f1>.011)|(f2>.011)
    for k,ten in(('ao','ao'),('qu','quan')):
        P=Zu(O[k+'Y']); F_=O[k+'T']; Nn=phap(P,F_); Nn*=np.sign(trimesh.Trimesh(P,F_,process=False).face_normals.mean(0)@[0,0,0] or 1)
        c=np.array([0,P[:,1].mean(),0]); sg=np.sign(((P-c)*Nn*[1,0,1]).sum(1).mean()); Nn=Nn*sg; F_=F_ if sg>0 else F_[:,::-1]
        th=np.arctan2(P[:,0],P[:,2]+.01); uv=np.stack([np.abs(th)/np.pi,(P[:,1]-P[:,1].min())/np.ptp(P[:,1])],1); them(ten,P,F_,XANH,2,'da',3,uv); vien('vien'+ten,P,F_,Nn,.0013,XANH2,'da',3)
MAUG={0:TRANG,1:(.98,.98,1.),2:XANH,3:XANH,4:(.93,.94,.97),5:(.93,.94,.97)}
for i in range(int(O['ng'])):
    v=int(O[f'g{i}v']); P=Zu(O[f'g{i}V']); F_=O[f'g{i}T']; ben='L' if P[:,0].mean()>0 else 'R'; them(f'giay{i}',P,F_,MAUG[v],3,'da' if v==4 else 'chan'+ben,3 if v==4 else 0)
TO=np.load(S+f'bl/toc_{sx}.npz'); q4=lambda F_:np.vstack([F_[:,:3],F_[F_[:,3]>=0][:,[0,2,3]]]); t=TO['t']; P=Zu(TO['V']); toc=np.array([.085,.065,.062])*(1+.55*t[:,None]**1.5)+np.array([.03,.016,.01])*t[:,None]
if nam: # hai bên cạo ngắn: mũ tóc (480 đỉnh đầu... 16 vòng × 120) chuyển dần sang màu da ở mép dưới
    n0=16*120; r=np.repeat(np.linspace(0,1,16),120)[::1]; k=TO['V'][:n0]; rìa=1-st(.0,.42,1-r); w=.62*rìa[:,None]**1.0; toc[:n0]=toc[:n0]*(1-w)+w*np.array([.42,.30,.25])
them('toc',P,q4(TO['F']),toc,1,'dau')
them('may',Zu(TO['mV']),q4(TO['mF']),(.075,.055,.05),1,'dau')
if 'dV' in TO: them('day',Zu(TO['dV']),q4(TO['dF']),XANH,2,'dau')
for i,(v,lat) in enumerate(zip(G['mat'],(True,False))): # mắt: tô theo bán kính quanh trục nhìn
    F_=G['eF']; c=v.mean(0); R=np.ptp(v,0)[2]/2; idx=np.unique([a for f,k in zip(F_,G['eFS']) if k in(52,53) for a in f if a>=0]); o_=v[idx].mean(0); P=Zu(v); T_=q4(F_); T_=T_ if lat else T_
    m_=trimesh.Trimesh(P,T_,process=False); T_=T_[:,::-1] if m_.volume<0 else T_; uv=np.stack([(v[:,0]-o_[0])/R,(v[:,2]-o_[2])/R],1); uv=np.where((v[:,1]<c[1])[:,None],uv,9.); them(f'mat{i}',P,T_,(.93,.93,.95),4,'dau',0,uv)
# --- da: bỏ phần nằm dưới đồ
F0=T[~an[T].all(1)]; Nv=phap(V,T); 
if trimesh.Trimesh(V,T,process=False).volume<0: Nv=-Nv; F0=F0[:,::-1]
dung=np.unique(F0); lai=np.full(nv,-1); lai[dung]=np.arange(len(dung)); print(sx,'da',nv,'→',len(dung),'đỉnh',len(F0),'tam giác')
# --- độ nét cơ: chi tiết tầm trung của tượng (dời theo pháp tuyến) + sáu múi vẽ tay theo toạ độ MakeHuman
from khop import V_ ; mhV=V_[:len(X)]*.1; q=(mhV[N.neo]*N.b[...,None]).sum(1)*10 # dm trên lưới gốc
Vm=V.copy()
for _ in range(22): Vm=.4*Vm+.6*(N.A@Vm)
dt=((V-Vm)*Nv).sum(1); than=1-np.clip((W0[N.neo]*N.b[...,None]).sum(1)[:,[2,3,7,11]].sum(1)*1.6,0,1); than*=st(.30*H,.36*H,V[:,1])*1.; than=N.A@(N.A@than); dt=np.clip(dt,-.008,.008)*than; xa=np.min([cKDTree(m['V']).query(V)[0] for m in M if m['nhom']==2 and m['kieu']=='da'],axis=0); hv=st(.010,.034,xa); dt*=hv # sát mép đồ thì không dời da, khỏi lòi qua vải
y0,y1=mhV[:,1].min()*10,mhV[:,1].max()*10; px=q[:,0]; py=(q[:,1]-y0)/(y1-y0)*14.94; sm=lambda a,b,v:st(a,b,v); a_=np.abs(px)
stg=.035*px/(a_+.08); t_=sm(8.45,10.55,py); outer=.48+.28*t_+.045*np.sin((py-8.6)*2.5); edge=1-sm(outer-.12,outer+.12,a_); xc=.27+.12*t_; dx=(a_-xc)/(.30+.07*t_); cu=.12*(a_-.3)**2; g=lambda o,w:np.exp(-2*(dx*dx+((py-o)/w)**2)); rec=edge*(1-sm(10.48,10.85,py))*sm(8.70,9.25,py)*(.07*g(10.29+cu+stg,.38)+.062*g(9.73+cu-.6*stg,.36)+.035*g(9.19+cu+.5*stg,.38)); gr=.014*np.exp(-a_*a_/.012)*sm(8.90,9.55,py)*(1-sm(10.45,10.85,py)); obl=.018*np.exp(-2*(((a_-.78)/.38)**2+((py-(8.65+.2*(a_-.78)))/.48)**2)); mk=(1-sm(1.05,1.25,a_))*sm(7.95,8.25,py)*(1-sm(10.85,11.15,py)); mui=(rec-gr+obl)*mk*sm(.2,.6,Nv[:,2])*.1*hv
# --- độ lệch mục tiêu ở mức MakeHuman, chỉ giữ đỉnh được neo tới
for m in M:
    if m['kieu']=='da': m['n'],m['b']=neo(m['V'])
giu=np.unique(np.concatenate([N.neo.ravel()]+[m['n'].ravel() for m in M if m['kieu']=='da'])); ml=np.full(len(X),-1); ml[giu]=np.arange(len(giu)); R=doc(sx); DM={k:np.einsum('nij,nj->ni',A3[giu],v[giu]) for k,v in R.items()}; [DM.update({f'measure-{k}-circ-decr':-d[giu],f'measure-{k}-circ-incr':d[giu]}) for k,d in vongthem(X,MOC[sx]).items()]
# --- vòng đo + hai điểm cao thấp
VG={}; 
for k,(a,b,t,u) in N.vong.items(): VG[k]=(a,b,t,u)
i1,i0=int(np.argmax(V[:,1])),int(np.argmin(V[:,1]))
# --- bóng khuất (AO) ở tư thế tay thả 13°, mặc đủ đồ
def lbs(P,wi,ww,go): # go: {xương: (trục, góc rad)}
    R_=[np.eye(4) for _ in XG]
    for i,k in enumerate(XG):
        L=np.eye(4); 
        if k in go: u,a=go[k]; L[:3,:3]=trimesh.transformations.rotation_matrix(a,u)[:3,:3]
        T1=np.eye(4); T1[:3,3]=J[i]; T2=np.eye(4); T2[:3,3]=-J[i]; m_=T1@L@T2; R_[i]=(R_[CHA[i]]@m_) if CHA[i]>=0 else m_
    R_=np.array(R_); p=np.c_[P,np.ones(len(P))]; return sum((ww[:,k]/255.)[:,None]*np.einsum('nij,nj->ni',R_[wi[:,k]],p) for k in range(4))[:,:3]
GO={'tayL':([0,0,1],-np.radians(13)),'tayR':([0,0,1],np.radians(13)),'cangL':([1,0,0],-np.radians(7)),'cangR':([1,0,0],-np.radians(7))}
wi,ww=dinhda(V,(N.neo,N.b)); TP=[(lbs(V,wi,ww,GO)[dung],lai[F0])]
for m in M: m['wi'],m['ww']=dinhda(m['V'],(m['n'],m['b'])) if m['kieu']=='da' else dinhda(m['V'],dau=True) if m['kieu']=='dau' else (np.tile(np.uint8([XG.index(m['kieu']),0,0,0]),(len(m['V']),1)),np.tile(np.uint8([255,0,0,0]),(len(m['V']),1))); TP.append((lbs(m['V'],m['wi'],m['ww'],GO),m['T']))
n0=0; PV,PT=[],[]
for P,F_ in TP: PV.append(P); PT.append(F_+n0); n0+=len(P)
PV,PT=np.vstack(PV),np.vstack(PT); scn=trimesh.Trimesh(PV,PT,process=False); nn=np.vstack([phap(P,F_) for P,F_ in TP]); nn[:len(dung)]*=np.sign((nn[:len(dung)]*Nv[dung]).sum()); rng=np.random.default_rng(3); ns=40; u1,u2=rng.random((2,ns)); rr=np.sqrt(u1); dl=np.stack([rr*np.cos(2*np.pi*u2),rr*np.sin(2*np.pi*u2),np.sqrt(1-u1)],1)
t1=np.cross(nn,np.where(np.abs(nn[:,[0]])<.9,[[1.,0,0]],[[0,1.,0]])); t1/=np.linalg.norm(t1,axis=1,keepdims=True)+1e-9; t2=np.cross(nn,t1); ao=np.zeros(len(PV)); from trimesh.ray.ray_pyembree import RayMeshIntersector; ri=RayMeshIntersector(scn)
for d_ in dl:
    D=t1*d_[0]+t2*d_[1]+nn*d_[2]; o=PV+nn*.0022; h=ri.intersects_first(o,D); ao+=(h<0)
ao/=ns; print('AO tb',ao.mean().round(3)); aod=ao[:len(dung)]; Ad=ke(lai[F0],len(dung)); aod=.5*aod+.5*(Ad@aod); i=len(dung)
for m in M: m['ao']=ao[i:i+len(m['V'])]; i+=len(m['V'])
# --- đóng gói
buf=bytearray(); meta=dict(gioi=sx,H=H,xuong=XG,cha=CHA,khop=np.round(J,4).tolist(),w0=N.w0,ref=N.ref,mang={})
def ghi(ten,a,kieu,ds=0,dang=None): # kieu: 'i16' (chia ds), 'u16', 'u8'; delta theo hàng để nén tốt; tách byte thấp/cao
    a=np.asarray(a); sh=a.shape; a=a.reshape(sh[0],-1)
    q=np.round(a*ds).astype(np.int64) if ds else a.astype(np.int64); d=np.diff(q,axis=0,prepend=0); d=d.T.ravel(); o=len(buf); w=2 if kieu!='u8' else 1; u=(d&(0xffff if w==2 else 0xff)).astype(np.uint16 if w==2 else np.uint8)
    buf.extend(np.r_[(u&255).astype(np.uint8),(u>>8).astype(np.uint8)].tobytes() if w==2 else u.tobytes()); meta['mang'][ten]=[o,kieu,ds,sh[0],a.shape[1]]
DS=16000 # 0,06 mm; cao 1,75 m vẫn vừa số 16 bit
ghi('da.v',V,'i16',DS); ghi('da.f',lai[F0],'u16'); ghi('da.chon',dung,'u16'); ghi('da.q',np.where(N.F>=0,N.F,65535),'u16'); ghi('da.n',ml[N.neo],'u16'); ghi('da.b',np.round(N.b[:,:2]*255),'u8'); ghi('da.wi',wi[dung],'u8'); ghi('da.ww',ww[dung],'u8'); ghi('da.c',np.round(np.clip(C[dung],0,1)*255),'u8'); ghi('da.ao',np.round(aod*255),'u8'); ghi('da.net',np.clip(np.round(dt[dung]*15000),-127,127).astype(int)&255,'u8'); ghi('da.mui',np.clip(np.round(mui[dung]*15000),-127,127).astype(int)&255,'u8')
MG=[]; 
for nh in(1,2,3,4):
    L=[m for m in M if m['nhom']==nh]; n0=0; P=[];TT=[];C_=[];wi_=[];ww_=[];ao_=[];uv_=[]; ds=[]
    for m in L: ds.append(dict(ten=m['ten'],n=len(m['V']),kieu=m['kieu'],muot=m['muot'])); P.append(m['V']);TT.append(m['T']+n0);C_.append(m['C']);wi_.append(m['wi']);ww_.append(m['ww']);ao_.append(m['ao']);uv_.append(m['uv']);n0+=len(m['V'])
    k={1:'toc',2:'vai',3:'giay',4:'mat'}[nh]; ghi(k+'.v',np.vstack(P),'i16',DS); ghi(k+'.f',np.vstack(TT),'u16'); ghi(k+'.c',np.round(np.clip(np.vstack(C_),0,1)*255),'u8'); ghi(k+'.ao',np.round(np.concatenate(ao_)*255),'u8')
    if nh in(2,3): ghi(k+'.wi',np.vstack(wi_),'u8'); ghi(k+'.ww',np.vstack(ww_),'u8'); nd=[m for m in L if m['kieu']=='da']; ghi(k+'.n',np.vstack([ml[m['n']] for m in nd]),'u16'); ghi(k+'.b',np.vstack([np.round(m['b'][:,:2]*255) for m in nd]),'u8')
    if nh in(2,4): ghi(k+'.uv',np.vstack(uv_),'i16',3000)
    meta[k]=ds; print(k,n0,'đỉnh',sum(len(t) for t in TT),'tam giác')
meta['mt']={}; meta['nm']=len(giu)
for k,v in DM.items():
    a=np.linalg.norm(v,axis=1); c=np.where(a>6e-5)[0]
    if not len(c): continue # mục tiêu không chạm phần thân còn giữ (vd má: đầu hoạt hình tự lo)
    if len(c)>.6*len(v): ghi('m.'+k,v,'i16',DS)
    else: ghi('i.'+k,c,'u16'); ghi('m.'+k,v[c],'i16',DS)
# vòng: điểm gốc + độ lệch theo từng mục tiêu ngay tại điểm vòng (để giải số đo nhanh mà đúng như trên lưới)
TEN=list(DM); meta['muc']=TEN+['net','mui']; Dn={'net':Nv*dt[:,None],'mui':Nv*mui[:,None]}; N.D.update(Dn); TEN=TEN+['net','mui']; meta['vong']={}; g0=0; PR,DR=[],[]
for k,(a,b,t,u) in VG.items():
    t=t[:,None]; PR.append(V[a]*(1-t)+V[b]*t); DR.append(np.hstack([N.D[n][a]*(1-t)+N.D[n][b]*t for n in TEN])); meta['vong'][k]=[g0,len(a),np.round(u,4).tolist()]; g0+=len(a)
PR.append(V[[i1,i0]]); DR.append(np.hstack([N.D[n][[i1,i0]] for n in TEN])); meta['vong']['cao']=[g0,2]; g0+=2
# hai mép vai (chỗ cơ delta rộng nhất khi tay đã hạ); lech: bề ngang khi đứng trừ bề ngang ở tư thế gốc
Pz=lbs(V,wi,ww,GO); q=(Pz[:,1]>.755*H)&(Pz[:,1]<.80*H)&(np.arange(nv)<nb); iL,iR=int(np.where(q,Pz[:,0],-9).argmax()),int(np.where(q,Pz[:,0],9).argmin()); PR.append(V[[iL,iR]]); DR.append(np.hstack([N.D[n][[iL,iR]] for n in TEN])); meta['vong']['shoulder']=[g0,2]; meta['lech']=float((Pz[iL,0]-Pz[iR,0])-(V[iL,0]-V[iR,0])); print('vai gốc',V[iL,0]-V[iR,0],'đứng',Pz[iL,0]-Pz[iR,0],'cao',Pz[iL,1]/H)
ghi('v.p',np.vstack(PR),'i16',DS); ghi('v.d',np.vstack(DR),'i16',DS)
ic=lambda q,c:np.where(c)[0]; ghi('nhom.dau',np.arange(nb,nv)[::3],'u16'); 
for s,q in(('L',1),('R',-1)): ghi('nhom.chan'+s,np.where((V[:,0]*q>.02)&(V[:,1]<.13)&(np.arange(nv)<nb))[0][::2],'u16')
js=json.dumps(meta,ensure_ascii=False,separators=(',',':'),default=float).encode(); raw=struct.pack('<I',len(js))+js+bytes(buf); gz=gzip.compress(raw,9); open(S+f'../../../public/assets/3d/nguoi-{sx}.bin.gz','wb').write(gz); print(sx,'thô',len(raw)//1024,'KB, gzip',len(gz)//1024,'KB')
