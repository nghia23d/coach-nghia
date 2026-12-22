# đóng gói người gốc cho web: python dung.py <nam|nu> → public/assets/3d/nguoi-<gioi>.bin.gz (gzip: 4 byte độ dài + JSON mô tả + các mảng; đọc ở src/scripts/body-shape.js)
import sys,json,gzip,struct
import numpy as np,trimesh,scipy.sparse as sp,scipy.sparse.csgraph; from scipy.ndimage import gaussian_filter1d; from dang import Nguoi,doc,VAO,vongthem; from khop import MOC,S,wt,sk; from khop_moc import tri,yup; from may import Than,ao_nu,st
sx=sys.argv[1]; nam=sx=='nam'; BUI=np.radians(60); N=Nguoi(sx); K=N.K; G=N.G; V=N.V; nv=len(V); nb=G['nb']; T=N.T; X,A3,XF=K['X'],K['A3'],K['F']; H=1.684 if nam else 1.641; mx=trimesh.Trimesh(X,XF,process=False)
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
# --- đồ mặc: không phải lưới riêng mà là vùng tô trên da. vx = khoảng cách có dấu tới mép vải (cm, dương = trong vải), vy = khoảng cách tới mép cạp (cm)
B=Than(sx); ax=np.abs(V[:,0]); mo_=lambda k,s:np.array(mo[k])*[s,1,1]
def gau(t): # gấu quần vuông góc với đùi, cách khớp hông t phần đùi
    s=np.where(V[:,0]>=0,1,-1); a,b=mo_('hip',1),mo_('knee',1); u=(a-b)/np.linalg.norm(a-b); p=a+(b-a)*t; return ((np.c_[ax,V[:,1:]]-p)*u).sum(1)
cap=(.566 if nam else .588)*H+.012*st(.02,-.10,V[:,2])-V[:,1]; quan=np.where(B.w['tay']>.35,-.05,np.minimum(cap,gau(.30 if nam else .20))); ao=np.full(nv,-.05) if nam else ao_nu(B); vx=np.maximum(quan,ao); chan_ao=V[:,1]-.673*H; vy=np.where(ao>quan,np.maximum(chan_ao,0),np.where(quan>-.02,cap,9.))
# bàn tay thả lỏng: gập các ngón về phía lòng bàn tay, khép bớt chỗ xoè (lưới gốc xoè tay)
def xoay(P,p,u,a): u=u/np.linalg.norm(u); v=P-p; return p+v*np.cos(a)+np.cross(u,v)*np.sin(a)+np.outer(v@u,u)*(1-np.cos(a))
def wb(b): a=np.zeros(20000); L=np.array(wt[b]); a[L[:,0].astype(int)]=L[:,1]; return (a[N.neo]*N.b).sum(1)
tam=lambda w:(V*w[:,None]).sum(0)/w.sum(); V=V.copy()
for s,q in(('L',1),('R',-1)):
    W={i:[wb(f'finger{i}-{j}.{s}') for j in(1,2,3)] for i in range(1,6)}; ban=(W0[N.neo]*N.b[...,None]).sum(1)[:,XG.index('ban'+s)]; P={}
    for i,(a,b,c) in W.items(): p3=tam(b*c); k=np.where(c>.8,np.linalg.norm(V-p3,axis=1),0).argmax(); P[i]=[tam(np.clip(ban-a-b-c,0,1)*a),tam(a*b),p3,V[k]]
    f=np.mean([P[i][0] for i in(2,3,4,5)],0)-np.array(JO['ban'+s]); n=np.cross(P[5][0]-P[2][0],f); n/=np.linalg.norm(n); n*=-np.sign(n[0])*q; huong=lambda i:(lambda d:d/np.linalg.norm(d))(P[i][3]-P[i][0]); d3=huong(3); D=np.zeros_like(V)
    for i,g in{2:(5,10,7),3:(7,13,8),4:(10,15,9),5:(12,15,9),1:(4,5,5)}.items():
        d=huong(i); u=np.cross(d,n); g=np.radians(g); xoe=0 if i==1 else -.55*np.arcsin(np.clip(np.cross(d3,d)@n,-1,1)); T1=lambda Q:xoay(xoay(Q,P[i][0],u,g[0]),P[i][0],n,xoe); T2=lambda Q:T1(xoay(Q,P[i][1],u,g[1])); T3=lambda Q:T2(xoay(Q,P[i][2],u,g[2])); D+=sum(w[:,None]*(T(V)-V) for w,T in zip(W[i],(T1,T2,T3)))
    V+=D
# vải ôm sát: chỗ có vải thì mượt đi (vải căng qua chỗ lõm), thân trước nam phẳng, kín đáo; nhô ra 1,5 mm
A_=N.A; w=st(-.002,.022,vx)
for _ in range(16): V+=(.5*w)[:,None]*(A_@V-V)
if nam:
    k=np.exp(-(V[:,0]/.066)**2-((V[:,1]-.480*H)/.062)**2)*(V[:,2]>0)*w
    for _ in range(70): V+=(.55*k)[:,None]*(A_@V-V)
# tóc: vt = độ đậm (0 = chân tóc, 1 = đậm hẳn; nam nhạt dần ở hai bên và gáy), tóc có độ dày thật, nữ búi sau đầu. Đo từ tâm giữa hai mắt, góc 0 = trước mặt, 180 = gáy
mt=np.array([Zu(v).mean(0) for v in G['mat']]).mean(0); dau=np.arange(nv)>=nb; q=V-mt; ax=np.abs(q[:,0]); goc=np.degrees(np.arctan2(ax,q[:,2]+.100)); tai=dau&(ax>.0795)&(q[:,1]<.011)&(goc<97)
bang=gaussian_filter1d(np.interp(np.arange(181),[0,20,36,48,58,67,75,92,98,106,118,135,180],[.066,.064,.057,.044,.020,-.004,.006,.008,-.008,-.032,-.048,-.056,-.058] if nam else [.063,.062,.055,.043,.028,.006,.010,.012,.000,-.026,-.040,-.046,-.046]),5,mode='nearest'); chan=q[:,1]-np.interp(goc,np.arange(181),bang); g_=goc*np.sign(q[:,0]); chan+=(.0016*np.sin(g_*.71+.8)+.0012*np.sin(g_*1.63+2.1)+.0008*np.sin(g_*2.9))*st(120,70,goc); chan=np.where(dau&~tai,chan,-.05); nhoe=np.interp(goc,[0,44,60,76,180],[.007,.007,.014,.020,.026] if nam else [.008,.008,.009,.010,.012])
u=np.clip((ax-.013)/.040,0,1); may=(.0043 if nam else .0032)*np.interp(u,[0,.22,.6,1],[.5,1,.95,.6])-np.abs(q[:,1]-(.0205+.0052*np.sin(np.pi*np.minimum(u*.72,1)))); vt=np.maximum(chan/nhoe,np.where(dau&(ax>.011)&(ax<.056)&(q[:,2]>-.045),(may+.0010)/.0026,-6))
for m_ in G['mat']: # viền mi trên
    c_=Zu(m_); R_=np.ptp(c_,0)[1]/2; c_=c_.mean(0); e=(V-c_)/R_; x=e[:,0]*np.sign(c_[0]); r_=np.linalg.norm(e,axis=1); k=(r_<1.23)&(e[:,2]>.2)&(e[:,1]>-.02); xs=np.linspace(-.9,.95,14); y_=np.interp(x,xs,[e[k&(np.abs(x-a)<.09),1].min() for a in xs]); vt=np.maximum(vt,np.where(dau&(r_<1.6)&(e[:,2]>0)&(x>-.95)&(x<1.1),(.055 if nam else .085)-np.abs(e[:,1]-y_-.045),-1)/.05)
n_=np.array([0,np.sin(BUI),-np.cos(BUI)]); e=V-mt-[0,.022,-.092]; chai=np.arctan2(np.abs(e[:,0]),e@np.array([0,np.cos(BUI),np.sin(BUI)])); vy=np.where(vt>-1,chai/100,vy) # hướng chải: góc quanh xoáy tóc (nữ: quanh búi), shader dựa vào đó vẽ vân sợi
sau=st(-.055,.055,q[:,2]+.075); tren=st(.020,.062,q[:,1])*st(.076,.052,ax) # nam: sau = 0 ở gáy, 1 ở trước trán; tren = phần tóc dài trên đỉnh, hai bên cắt sát
lon=np.sin(q[:,0]*330+2.2*np.sin(q[:,2]*42+.6)+1.1*np.sin(q[:,1]*60)); lon2=np.sin(q[:,0]*160-1.3*np.sin(q[:,2]*30)+1.9) # lọn tóc chạy từ trước ra sau
day=(.0035*st(-.002,.020,chan)+tren*st(.0,.016,chan)*(.009+.017*sau**2+.0022*lon+.0030*lon2*sau)) if nam else .004*st(-.001,.012,chan)+st(.004,.050,chan)*(.012*st(-.03,.05,q[:,1])+.0013*np.sin(chai*26+.7)+.0010*np.sin(chai*43*np.sign(q[:,0]+1e-9)+2))
ml_=-.0713 if nam else -.0684; tr=dau*(q[:,2]>-.03); V+=np.c_[np.sign(q[:,0])*.0010,np.full(nv,.0034),np.full(nv,-.0004)]*(np.exp(-((ax-.025)/.0085)**2-((q[:,1]-ml_-.002)/.0105)**2)*tr)[:,None]; V+=np.c_[np.zeros(nv),np.full(nv,.0008),np.full(nv,.0016)]*(np.exp(-((ax-.038)/.014)**2-((q[:,1]-ml_-.028)/.013)**2)*tr)[:,None] # hơi mỉm: khoé môi nhích lên, má nhô nhẹ
i1=int(np.argmax(V[:,1])); dinh=V[i1].copy() # chiều cao đo ở đỉnh đầu, không tính tóc
Nv=phap(V,T); Nv*=np.sign(trimesh.Trimesh(V,T,process=False).volume); F0=T if trimesh.Trimesh(V,T,process=False).volume>0 else T[:,::-1]; huong=Nv+([[0,1.5,.35]]*(tren*sau)[:,None] if nam else 0); huong/=np.linalg.norm(huong,axis=1,keepdims=True); V+=Nv*(.0015*st(-.001,.006,vx))[:,None]+huong*day[:,None]; print('đỉnh có tóc',(vt>0).sum())
if not nam: # búi tóc: vùng da đầu quanh điểm o phồng thành quả cầu bán kính r, chân búi thắt lại
    c_=mt+[0,.022,-.092]; e=V-c_; k=np.where(dau,(e@n_)/np.linalg.norm(e,axis=1),-1).argmax(); o=V[k]*[0,1,1]; r,h,R0=.037,.024,.046; e=V-o; d=np.linalg.norm(e,axis=1); e-=(e@n_)[:,None]*n_; e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9; tm=np.arccos(-h/r); g=np.minimum(d/R0,1)*tm; cau=o+n_*h+r*(np.cos(g)[:,None]*n_+np.sin(g)[:,None]*e); w=np.where(dau,1-st(R0,1.6*R0,d),0)[:,None]; print('đỉnh trong búi',(d<R0).sum()); V=V*(1-w)+cau*w
DA={'nam':(.780,.600,.500),'nu':(.835,.665,.575)}[sx]; C=np.tile(DA,(nv,1)) # môi, má, mũi, tai, khớp ửng hồng nhẹ cho da có sức sống
def ung(w,m): global C; C=C*(1+np.clip(w,0,1)[:,None]*(np.array(m)-1))
u=np.clip(ax/.026,0,1); q=V-mt; ax=np.abs(q[:,0]); ml_=ml_+.0030*np.exp(-((ax-.025)/.0085)**2); moi=np.minimum(ml_+.0100*(1-u**1.7)-.0014*np.exp(-(ax/.0035)**2)-q[:,1],q[:,1]-ml_+.0112*(1-u**2.2)); ung(np.where(dau&(q[:,2]>-.01),st(-.0006,.0014,moi),0),(.90,.70,.70) if nam else (.93,.58,.60))
cum=lambda p,r:np.exp(-((np.c_[ax,q[:,1:]]-p)**2).sum(1)/r**2)*dau; ung(cum([0,-.034,.040],.014)*.9+cum([.043,-.036,.002],.022)*(.8 if nam else 1)+tai*.9,(1.02,.90,.88))
khop_=lambda k,r,o:np.exp(-((np.c_[np.abs(V[:,0]),V[:,1:]]-np.array(JO[k+'L'])-o)**2).sum(1)/r**2); ung(khop_('ong',.055,[0,.01,.05])+khop_('cang',.040,[0,0,-.03])+.8*st(.3,1,(W0[N.neo]*N.b[...,None]).sum(1)[:,[XG.index('banL'),XG.index('banR')]].sum(1)),(1.01,.92,.90))
# --- độ nét cơ: chi tiết tầm trung của tượng (dời theo pháp tuyến) + sáu múi vẽ tay theo toạ độ MakeHuman
from khop import V_ ; mhV=V_[:len(X)]*.1; q=(mhV[N.neo]*N.b[...,None]).sum(1)*10 # dm trên lưới gốc
Vm=V.copy()
for _ in range(22): Vm=.4*Vm+.6*(N.A@Vm)
dt=((V-Vm)*Nv).sum(1); than=1-np.clip((W0[N.neo]*N.b[...,None]).sum(1)[:,[2,3,7,11]].sum(1)*1.6,0,1); than*=st(.30*H,.36*H,V[:,1])*1.; than=N.A@(N.A@than); dt=np.clip(dt,-.008,.008)*than; hv=1-st(-.004,.004,vx); dt*=hv # dưới vải không nổi nét cơ
y0,y1=mhV[:,1].min()*10,mhV[:,1].max()*10; px=q[:,0]; py=(q[:,1]-y0)/(y1-y0)*14.94; sm=lambda a,b,v:st(a,b,v); a_=np.abs(px)
stg=.035*px/(a_+.08); t_=sm(8.45,10.55,py); outer=.48+.28*t_+.045*np.sin((py-8.6)*2.5); edge=1-sm(outer-.12,outer+.12,a_); xc=.27+.12*t_; dx=(a_-xc)/(.30+.07*t_); cu=.12*(a_-.3)**2; g=lambda o,w:np.exp(-2*(dx*dx+((py-o)/w)**2)); rec=edge*(1-sm(10.48,10.85,py))*sm(8.70,9.25,py)*(.07*g(10.29+cu+stg,.38)+.062*g(9.73+cu-.6*stg,.36)+.035*g(9.19+cu+.5*stg,.38)); gr=.014*np.exp(-a_*a_/.012)*sm(8.90,9.55,py)*(1-sm(10.45,10.85,py)); obl=.018*np.exp(-2*(((a_-.78)/.38)**2+((py-(8.65+.2*(a_-.78)))/.48)**2)); mk=(1-sm(1.05,1.25,a_))*sm(7.95,8.25,py)*(1-sm(10.85,11.15,py)); mui=(rec-gr+obl)*mk*sm(.2,.6,Nv[:,2])*.1*hv
# --- mắt: uv = vị trí quanh trục nhìn (bán kính nhãn cầu = 1, mặt sau = 9)
MV,MF,MU=[],[],[]; n0=0; eF=tri(G['eF'])
for v,lat in zip(G['mat'],(True,False)):
    c=v.mean(0); R_=np.ptp(v,0)[2]/2; o_=v[v[:,1].argmin()]; P=Zu(v); F_=eF if trimesh.Trimesh(P,eF,process=False).volume>0 else eF[:,::-1]; MV.append(P); MF.append(F_+n0); n0+=len(P); MU.append(np.where((v[:,1]<c[1])[:,None],np.stack([(v[:,0]-o_[0])/R_,(v[:,2]-o_[2])/R_],1),9.))
MV,MF,MU=np.vstack(MV),np.vstack(MF),np.vstack(MU)
# --- độ lệch mục tiêu ở mức MakeHuman, chỉ giữ đỉnh được neo tới
giu=np.unique(N.neo); ml=np.full(len(X),-1); ml[giu]=np.arange(len(giu)); DM={k:np.einsum('nij,nj->ni',A3[giu],v[giu]) for k,v in doc(sx).items()}; [DM.update({f'measure-{k}-circ-decr':-d[giu],f'measure-{k}-circ-incr':d[giu]}) for k,d in vongthem(X,MOC[sx]).items()]
i0=int(np.argmin(V[:,1]))
# --- bóng khuất (AO) ở tư thế tay thả 13°
def lbs(P,wi,ww,go): # go: {xương: (trục, góc rad)}
    R_=[np.eye(4) for _ in XG]
    for i,k in enumerate(XG):
        L=np.eye(4); 
        if k in go: u,a=go[k]; L[:3,:3]=trimesh.transformations.rotation_matrix(a,u)[:3,:3]
        T1=np.eye(4); T1[:3,3]=J[i]; T2=np.eye(4); T2[:3,3]=-J[i]; m_=T1@L@T2; R_[i]=(R_[CHA[i]]@m_) if CHA[i]>=0 else m_
    R_=np.array(R_); p=np.c_[P,np.ones(len(P))]; return sum((ww[:,k]/255.)[:,None]*np.einsum('nij,nj->ni',R_[wi[:,k]],p) for k in range(4))[:,:3]
GO={'tayL':([0,0,1],-np.radians(13)),'tayR':([0,0,1],np.radians(13)),'cangL':([1,0,0],-np.radians(7)),'cangR':([1,0,0],-np.radians(7))}
wi,ww=dinhda(V,(N.neo,N.b)); PV=np.vstack([lbs(V,wi,ww,GO),MV]); PT=np.vstack([F0,MF+nv]); from trimesh.ray.ray_pyembree import RayMeshIntersector; ri=RayMeshIntersector(trimesh.Trimesh(PV,PT,process=False)); nn=phap(PV,PT); rng=np.random.default_rng(3); ns=64; u1,u2=rng.random((2,ns)); rr=np.sqrt(u1); dl=np.stack([rr*np.cos(2*np.pi*u2),rr*np.sin(2*np.pi*u2),np.sqrt(1-u1)],1)
t1=np.cross(nn,np.where(np.abs(nn[:,[0]])<.9,[[1.,0,0]],[[0,1.,0]])); t1/=np.linalg.norm(t1,axis=1,keepdims=True)+1e-9; t2=np.cross(nn,t1); khuat=np.zeros(len(PV))
for d_ in dl: khuat+=ri.intersects_first(PV+nn*.0022,t1*d_[0]+t2*d_[1]+nn*d_[2])<0
khuat/=ns; aod=khuat[:nv]
for _ in range(2): aod=.4*aod+.6*(N.A@aod)
print('AO tb',aod.mean().round(3))
# --- đóng gói
buf=bytearray(); meta=dict(gioi=sx,H=H,xuong=XG,cha=CHA,khop=np.round(J,4).tolist(),w0=N.w0,ref=N.ref,mang={})
def ghi(ten,a,kieu,ds=0,dang=None): # kieu: 'i16' (chia ds), 'u16', 'u8'; delta theo hàng để nén tốt; tách byte thấp/cao
    a=np.asarray(a); sh=a.shape; a=a.reshape(sh[0],-1)
    q=np.round(a*ds).astype(np.int64) if ds else a.astype(np.int64); d=np.diff(q,axis=0,prepend=0); d=d.T.ravel(); o=len(buf); w=2 if kieu!='u8' else 1; u=(d&(0xffff if w==2 else 0xff)).astype(np.uint16 if w==2 else np.uint8)
    buf.extend(np.r_[(u&255).astype(np.uint8),(u>>8).astype(np.uint8)].tobytes() if w==2 else u.tobytes()); meta['mang'][ten]=[o,kieu,ds,sh[0],a.shape[1]]
DS=16000 # 0,06 mm; cao 1,75 m vẫn vừa số 16 bit
ghi('da.v',V,'i16',DS); ghi('da.f',F0,'u16'); ghi('da.q',np.where(N.F>=0,N.F,65535),'u16'); ghi('da.n',ml[N.neo],'u16'); ghi('da.b',np.round(N.b[:,:2]*255),'u8'); ghi('da.wi',wi,'u8'); ghi('da.ww',ww,'u8'); ghi('da.c',np.round(np.clip(C,0,1)*255),'u8'); ghi('da.ao',np.round(aod*255),'u8'); ghi('da.net',np.clip(np.round(dt*15000),-127,127).astype(int)&255,'u8'); ghi('da.mui',np.clip(np.round(mui*15000),-127,127).astype(int)&255,'u8')
ghi('da.vai',np.clip(np.stack([vx*100,vy*100,vt],1),-6,9),'i16',3000) # mép vải, mép cạp (cm), độ đậm của tóc
ghi('mat.v',MV,'i16',DS); ghi('mat.f',MF,'u16'); ghi('mat.uv',MU,'i16',3000); ghi('mat.ao',np.round(khuat[nv:]*255),'u8')
meta['mt']={}; meta['nm']=len(giu)
for k,v in DM.items():
    a=np.linalg.norm(v,axis=1); c=np.where(a>6e-5)[0]
    if not len(c): continue
    if len(c)>.6*len(v): ghi('m.'+k,v,'i16',DS)
    else: ghi('i.'+k,c,'u16'); ghi('m.'+k,v[c],'i16',DS)
# vòng: điểm gốc + độ lệch theo từng mục tiêu ngay tại điểm vòng (để giải số đo nhanh mà đúng như trên lưới)
N.D.update(net=Nv*dt[:,None],mui=Nv*mui[:,None]); TEN=list(DM)+['net','mui']; meta['muc']=TEN; meta['vong']={}; g0=0; PR,DR=[],[]
for k,(a,b,t,u) in N.vong.items():
    t=t[:,None]; PR.append(V[a]*(1-t)+V[b]*t); DR.append(np.hstack([N.D[n][a]*(1-t)+N.D[n][b]*t for n in TEN])); meta['vong'][k]=[g0,len(a),np.round(u,4).tolist()]; g0+=len(a)
PR.append(np.stack([dinh,V[i0]])); DR.append(np.hstack([N.D[n][[i1,i0]] for n in TEN])); meta['vong']['cao']=[g0,2]; g0+=2
# hai mép vai (chỗ cơ delta rộng nhất khi tay đã hạ); lech: bề ngang khi đứng trừ bề ngang ở tư thế gốc
Pz=lbs(V,wi,ww,GO); q=(Pz[:,1]>.755*H)&(Pz[:,1]<.80*H)&(np.arange(nv)<nb); iL,iR=int(np.where(q,Pz[:,0],-9).argmax()),int(np.where(q,Pz[:,0],9).argmin()); PR.append(V[[iL,iR]]); DR.append(np.hstack([N.D[n][[iL,iR]] for n in TEN])); meta['vong']['shoulder']=[g0,2]; meta['lech']=float((Pz[iL,0]-Pz[iR,0])-(V[iL,0]-V[iR,0]))
ghi('v.p',np.vstack(PR),'i16',DS); ghi('v.d',np.vstack(DR),'i16',DS); tam=np.array([Zu(v).mean(0) for v in G['mat']]); ghi('nhom.mat',np.where(np.linalg.norm(V[:,None]-tam,axis=2).min(1)<.032)[0],'u16') # da quanh mắt: mắt đi theo
js=json.dumps(meta,ensure_ascii=False,separators=(',',':'),default=float).encode(); raw=struct.pack('<I',len(js))+js+bytes(buf); gz=gzip.compress(raw,9); open(S+f'../../../public/assets/3d/nguoi-{sx}.bin.gz','wb').write(gz); print(sx,nv,'đỉnh',len(F0),'tam giác, thô',len(raw)//1024,'KB, gzip',len(gz)//1024,'KB')
