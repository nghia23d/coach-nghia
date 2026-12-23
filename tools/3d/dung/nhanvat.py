# Nhân vật Quaternius gắn lên không gian dáng người MHR. Dáng gốc (x = 0) là người trung bình khỏe ghi ở goc.json; đầu, tay, chân giữ nét của nhân vật
import json,os,numpy as np,torch; from scipy.spatial import cKDTree; from scipy.sparse.csgraph import dijkstra; from tuthe import chay,q,j,PN; from mohinh import XUONG,cat,vong,nenmp; from docq import nguoi; from luoi import npha,ke,han,dothi
GOC=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'goc.json')))
SX=['scale_spine_length','scale_neck_length','scale_shoulder_width','scale_uparms','scale_lowarms','scale_hip_width','scale_uplegs','scale_lowlegs']; ISX=[XUONG.index(k) for k in SX]; SGC=(('neck',3.2),('chest',7),('eothat',6),('waist',6.5),('hip',8),('thigh',7),('calf',6),('arm',6),('forearm',5))
CAO={'nam':dict(chest=.719,under=.690,eothat=.642,waist=.603,hip=.497,thigh=.449,midthigh=.375,lowthigh=.312,knee=.292,calf=.202,ankle=.078,uc=.815,c7=.858),'nu':dict(chest=.7265,under=.692,eothat=.649,waist=.602,hip=.489,thigh=.439,midthigh=.370,lowthigh=.310,knee=.290,calf=.194,ankle=.075,uc=.815,c7=.858)} # độ cao vòng đo / chiều cao, trên người mẫu của từng giới
CAP={'nam':.574,'nu':.588}; DOC=.21 # cạp quần (phần chiều cao); DOC: cạp hạ thấp phía trước để bụng nằm trên cạp
NOI=.8 # khối cơ lấy từ bản đồ nổi (noi.py): dáng gốc mang một nửa, trường net thêm hoặc bớt
THU={'nam':(.95,.965),'nu':(.925,.93)} # thu bàn tay, bàn chân về cỡ người thật (ANSUR II: tay dài ,110–,111 chiều cao, chân ,154 nam, ,151 nữ)
def vongco(V,F,nk): # vòng cổ: chỗ nhỏ nhất, mặt cắt nghiêng theo trục cổ
    n=np.array([0,np.cos(.38),np.sin(.38)]); r=[]
    for d in np.arange(5,12.6,.5): p=nk+np.array([0,d,0]); a,b,t=cat(V,F,p,n); r.append((float(vong(V[a]*(1-t)[:,None]+V[b]*t[:,None],nenmp(n))),d))
    return nk+np.array([0,min(r)[1],0]),tuple(n)
def gan(V,N,P,F,NP,k=14):
    "điểm gần nhất trên lưới (P,F) có pháp tuyến cùng hướng: chỉ số 3 đỉnh, trọng số"
    T=[[] for _ in range(len(P))]
    for t,f in enumerate(F.tolist()): [T[a].append(t) for a in f]
    d,i=cKDTree(P).query(V,k=k); A=np.zeros((len(V),3),int); W=np.zeros((len(V),3)); D=np.zeros(len(V))
    for v in range(len(V)):
        c=[a for a in i[v] if NP[a]@N[v]>.2] or [i[v][0]]; ts=np.array(sorted({t for a in c[:5] for t in T[a]})); f=F[ts]; a,b,e=P[f[:,0]],P[f[:,1]],P[f[:,2]]; p=V[v]
        # điểm gần nhất trên từng tam giác (Ericson)
        ab,ac,ap=b-a,e-a,p-a; d00=(ab*ab).sum(1);d01=(ab*ac).sum(1);d11=(ac*ac).sum(1);d20=(ap*ab).sum(1);d21=(ap*ac).sum(1);m=d00*d11-d01*d01+1e-12; y=(d11*d20-d01*d21)/m; z=(d00*d21-d01*d20)/m; w=np.stack([1-y-z,y,z],1); w=np.maximum(w,0); w/=w.sum(1,keepdims=True); r=w[:,:1]*a+w[:,1:2]*b+w[:,2:]*e; g=((r-p)**2).sum(1); o=g.argmin(); A[v]=f[o]; W[v]=w[o]; D[v]=g[o]**.5
    return A,W,D
def xoay(P,Q,F):
    "phép xoay mỗi đỉnh từ P sang Q theo cạnh quanh nó"
    n=len(P); E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); E=np.r_[E,E[:,::-1]]; C=np.zeros((n,3,3)); np.add.at(C,E[:,0],np.einsum('ij,ik->ijk',P[E[:,1]]-P[E[:,0]],Q[E[:,1]]-Q[E[:,0]])); A=ke(F,n)
    N1,N2=npha(P,F),npha(Q,F); C+=np.einsum('ij,ik->ijk',N1,N2)*np.trace(C,axis1=1,axis2=2)[:,None,None]*.5; c=C.reshape(n,9)
    for _ in range(3): c=.5*c+.5*(A@c)
    U,_,Vt=np.linalg.svd(c.reshape(n,3,3)); R=np.einsum('nji,nkj->nik',Vt,U); s=np.sign(np.linalg.det(R)); Vt[:,2]*=s[:,None]; return np.einsum('nji,nkj->nik',Vt,U)
def ghep(sx):
    M=np.load('mh15.npz'); K=np.load(f'khop_{sx}.npz'); P=K['V'].astype(float); F=M['F'].astype(int); p=torch.tensor(M['p']).clone(); s=torch.tensor(K['p']); p[0,136:]=s[0,136:]; b=torch.tensor(K['b'])[None]
    with torch.no_grad(): v,J=chay(p,b)
    S=v[0].numpy().astype(float); J=J[0].numpy()[:,:3]; y0=np.sort(S[:,1])[:40].mean(); S-=[0,y0,0]; J=J-[0,y0,0]; R=xoay(P,S,F); L,xg,_=nguoi(sx); T=L['than']; V=T['V']*100; Vw,Fw,noi=han(T['V'],T['F']); Vw=Vw*100; g=(Fw[:,0]!=Fw[:,1])&(Fw[:,1]!=Fw[:,2])&(Fw[:,0]!=Fw[:,2]); NP=npha(P,F); NV=npha(Vw,Fw[g]); NP*=np.sign(np.einsum('ij,ij->i',NP,P-P.mean(0)).sum()); NV*=np.sign(np.einsum('ij,ij->i',NV,Vw-Vw.mean(0)).sum())
    A,W,D=gan(Vw,NV,P,F,NP); X=sum(W[:,k:k+1]*(S[A[:,k]]+np.einsum('nij,nj->ni',R[A[:,k]],Vw-P[A[:,k]])) for k in range(3)) # vị trí đứng
    nen=sum(W[:,k:k+1]*S[A[:,k]] for k in range(3)); print(sx,'cách mặt MHR tb %.2f, p95 %.2f, max %.1f cm'%(D.mean(),np.percentile(D,95),D.max()))
    f=lambda B:sum(W[:,k][None,:,None]*B[:,A[:,k]] for k in range(3))
    dau=np.where(S[:,1]>J[j['c_head']][1]+4)[0]; C=(P[dau]-P[dau].mean(0)).T@(S[dau]-S[dau].mean(0)); U,_,Vt=np.linalg.svd(C); Rd=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T; cd=lambda Y:(Y*100-P[dau].mean(0))@Rd.T+S[dau].mean(0); kd=cKDTree(S[dau])
    def dinhdau(Y): d,i=kd.query(cd(Y),k=40); w=1/(d+.5)**2; w/=w.sum(1,keepdims=True); return cd(Y),dau[i],w
    return dict(X=X,F=Fw,noi=noi,uv=T['uv'],Fuv=T['F'],D=f(M['D']),E=f(M['E']),nen=nen,A=A,W=W,S=S,J=J,JE=M['JE'],b=K['b'],s=K['p'][0],L=L,dinhdau=dinhdau,Rd=Rd,MD=M['D'],ME=M['E'])
# bàn tay: đi cứng theo cổ tay của tư thế đứng, ngón cong tự nhiên bằng xương riêng của nhân vật
def quay(a,t): a=a/np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
CONG=dict(thumb=(2,5,8),index=(9,16,9),middle=(11,19,10),ring=(13,21,11),pinky=(15,22,12)) # độ gập từng khớp ngón, tay buông lỏng
def bantay(sx,X,P,S,cong=1.,khep=48.,thu=1.):
    "X: vị trí đứng (đỉnh chưa hàn, cm). P,S: lưới MHR lúc khớp và lúc đứng (cm)"
    L,xg,ten=nguoi(sx); T=L['than']; V=T['V']*100; id={n:i for i,n in enumerate(ten)}; W=np.zeros((len(V),len(ten))); [np.add.at(W,(np.arange(len(V)),T['J'][:,k]),T['W'][:,k]) for k in range(4)]; X=X.copy()
    for s,d in(('l',1),('r',-1)):
        co=xg[f'hand_{s}']*100; kh=xg[f'lowerarm_{s}']*100; u=(co-kh)/np.linalg.norm(co-kh); ra=[n for n in ten if n.endswith('_'+s) and any(f in n for f in('hand','thumb','index','middle','ring','pinky'))]
        # phép dời cứng của cổ tay: các đỉnh MHR quanh cổ tay (từ 5 cm trước tới 5 cm sau)
        t=(P-co)@u; r=np.linalg.norm(P-co-t[:,None]*u,axis=1); m=(t>-5)&(t<5)&(r<6)&(P[:,0]*d>0); A=P[m]-P[m].mean(0); C=S[m]-S[m].mean(0); U,_,Vt=np.linalg.svd(A.T@C); R=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T; dc=S[m].mean(0)-R@P[m].mean(0)
        Y=V.copy(); G={}; n_long=None; a=xg[f'index_01_{s}']-co/100; b=xg[f'pinky_01_{s}']-co/100; tr=np.cross(a,b); tr/=np.linalg.norm(tr)
        Z=np.zeros_like(V); tw=np.zeros(len(V))
        # ngón cái khép: xoay cả ngón quanh gốc cho nằm dọc theo ngón trỏ
        dai=xg[f'middle_01_{s}']*100-co; dai/=np.linalg.norm(dai); quayR=a*100-(a*100@dai)*dai; quayR/=np.linalg.norm(quayR); long=np.cross(dai,quayR); g0=xg[f'thumb_01_{s}']*100; hd=xg[f'thumb_03_{s}']*100-g0; hd/=np.linalg.norm(hd); long*=np.sign(long@hd); dich=.92*dai+.33*quayR+.16*long; dich/=np.linalg.norm(dich); goc=np.arccos(np.clip(hd@dich,-1,1)); Kc=np.eye(4); Kc[:3,:3]=quay(np.cross(hd,dich),min(goc,np.radians(khep))); Kc[:3,3]=g0-Kc[:3,:3]@g0
        for f,g in CONG.items():
            M=Kc.copy() if f=='thumb' else np.eye(4)
            if f!='thumb': x0=xg[f'{f}_01_{s}']*100; e=xg[f'{f}_03_{s}']*100-x0; e-=(e@tr)*tr; g0_=np.cross(e,dai-(dai@tr)*tr)@tr; M[:3,:3]=quay(tr,.92*np.arcsin(np.clip(g0_/np.linalg.norm(e)/np.linalg.norm(dai-(dai@tr)*tr),-1,1))); M[:3,3]=x0-M[:3,:3]@x0 # các ngón khép về phía ngón giữa
            for k in(1,2,3):
                x0=xg[f'{f}_0{k}_{s}']*100; x1=xg.get(f'{f}_0{k+1}_{s}'); x1=x1*100 if x1 is not None else xg.get(f'{f}_04_leaf_{s}',xg[f'{f}_0{k}_{s}']+(xg[f'{f}_0{k}_{s}']-xg[f'{f}_0{k-1}_{s}']))*100; e=(x1-x0)/np.linalg.norm(x1-x0); ax=np.cross(e,tr); Q=quay(ax,-d*np.radians(g[k-1]*cong)); N=np.eye(4); N[:3,:3]=Q; N[:3,3]=x0-Q@x0; M=M@N; w=W[:,id[f'{f}_0{k}_{s}']]+(W[:,id[f'{f}_04_leaf_{s}']] if k==3 else 0); Z+=w[:,None]*(V@M[:3,:3].T+M[:3,3]); tw+=w
        lw=np.clip(1-tw,0,1); Y=(Z+lw[:,None]*V); Y=Y@R.T+dc; ct=R@co+dc; dn=R@dai; Y=(Y-ct)*thu*.92+((Y-ct)@dn)[:,None]*dn*thu*.08+ct; tay=W[:,[id[n] for n in ra]].sum(1); t=(V-co)@u; g=np.clip((t+1)/4,0,1); g=g*g*(3-2*g)*(tay>.02); X=X*(1-g[:,None])+Y*g[:,None]
    return X,W
tron=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
def giongdang(d,V,w): # thay độ dời d trong vùng w bằng phép phóng đều + dời gần nhất
    m=w>.6; c=V[m].mean(0); q=V[m]-c; e=d[m]; k=(q*(e-e.mean(0))).sum()/(q*q).sum(); return d*(1-w[:,None])+w[:,None]*((V-c)*k+e.mean(0))
def affin(B,V,w): # làm phẳng trường trong vùng w thành hàm bậc nhất theo vị trí (ngón tay bám nhầm chỗ thì không bị xé)
    m=w>.6; P=np.c_[V,np.ones(len(V))]; C=np.linalg.lstsq(P[m],B[:,m].transpose(1,0,2).reshape(m.sum(),-1),rcond=None)[0]; Y=(P@C).reshape(len(V),len(B),3).transpose(1,0,2); return B*(1-w[None,:,None])+Y*w[None,:,None]
def trondoc(P,r,Q): # ma trận làm mượt: nhân với giá trị ở các điểm P ra giá trị mượt ở các điểm Q (hồi quy tuyến tính quanh mỗi điểm: không phụ thuộc lưới dày hay thưa, không xô lưới)
    D=P[None]-Q[:,None]; K=np.exp(-.5*(D**2).sum(2)/r**2)/np.exp(-.5*((P[None]-P[:,None])**2).sum(2)/1.44).sum(1); X=np.concatenate([np.ones(D.shape[:2]+(1,)),D],2); c=np.linalg.solve(np.einsum('nm,nmi,nmj->nij',K,X,X)+1e-6*np.eye(3),np.eye(3)[None,:,:1])[...,0]; return K*np.einsum('ni,nmi->nm',c,X)
def khugon(A,F,Y,w): # khử gợn nhỏ hơn hai hàng lưới theo hướng pháp tuyến, không co dáng: người béo, người già lộ lớp nền này nên nó phải thật mượt
    def m(Z,n):
        for _ in range(n): Z=.5*Z+.5*(A@Z)
        return Z
    for _ in range(4): N=npha(Y,F); N=m(N,5); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; d=((Y-m(Y,4))*N).sum(1); Y=Y-(w*(d-m(d,6)))[:,None]*N
    return Y
class NhanVat:
    def __init__(s,M,sx,m0=.5,vaigoc=1.):
        G=ghep(sx); T=G['L']['than']; noi=G['noi']; P=np.load(f'khop_{sx}.npz')['V'].astype(float); Xu,W=bantay(sx,G['X'][noi],P,G['S'],thu=THU[sx][0]); n=len(G['X']); X=np.zeros((n,3)); c=np.bincount(noi,minlength=n)[:,None]; np.add.at(X,noi,Xu); X/=c; Ww=np.zeros((n,W.shape[1])); np.add.at(Ww,noi,W); Ww/=c
        ten=nguoi(sx)[2]; tong=lambda *k:Ww[:,[i for i,t in enumerate(ten) if any(q in t for q in k)]].sum(1); dau=tong('Head'); ban=tong('hand','thumb','index','middle','ring','pinky'); chan=tong('foot','ball'); s.tay=np.clip(tong('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky'),0,1)
        F=s.F=G['F']; F=s.F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; A=s.A=ke(F,n); z=GOC[sx]; s.sx=sx; s.nd=24; s.G=G; s.noi=noi; s.uv=G['uv']; s.Fuv=G['Fuv']; s.W=Ww; s.ten_x=ten
        db=np.where(np.arange(45)<20,np.array(z['b'],np.float32)-G['b'],0); ds=np.array([np.float32(z['s'][i])-G['s'][PN.index(k)] for i,k in enumerate(XUONG)]); D=G['D']; E=G['E']; dv=np.tensordot(db,D,1)+np.tensordot(ds,E,1); hop=lambda w:tron((w-.15)/.7)
        s.sach=((s.tay>.3)&(ban<.02))|((X[:,1]<.42*X[:,1].max())&(chan<.02))|((sx=='nam')&(s.tay<.3)&(X[:,1]<.79*X[:,1].max())&(chan<.02)) # chỗ khối cơ tạc bằng công thức: vân liền qua đường nối ảnh da, không cần tắt
        for d in(1,-1): w=hop(chan*(X[:,0]*d>0)); c=X[(w>.2)&(w<.8)].mean(0); X=X+w[:,None]*(X-c)*(THU[sx][1]-1); e=(X-c)*[1,0,1]; u=np.linalg.eigh((e*w[:,None]).T@e)[1][:,-1]; u=np.array([u[2],0,-u[0]]); X=X+(w*(e@u)*(.94 if sx=='nam' else .88)-w*(e@u))[:,None]*u # bàn chân thon lại
        for w in(dau,ban*(X[:,0]>0),ban*(X[:,0]<0),chan*(X[:,0]>0),chan*(X[:,0]<0)): dv=giongdang(dv,X,hop(w))
        ct=X-khugon(A,F,G['nen'],(1-hop(dau))*(1-hop(ban))*(1-hop(chan))); than=(1-hop(dau))*(1-hop(ban))*(1-hop(chan)); l0=.2 if sx=='nam' else .85; lo=ct*than[:,None]
        for _ in range(25): lo=.4*lo+.6*(A@lo)
        hi=(ct-lo)*than[:,None]; s.lo=lo; s.hi=hi; V=X+dv-(1-m0)*hi-(1-l0)*lo
        B=np.concatenate([D[:s.nd],E[ISX]])
        for w in(ban*(X[:,0]>0),ban*(X[:,0]<0),chan*(X[:,0]>0),chan*(X[:,0]<0)): B=affin(B,X,hop(w))
        for _ in range(3): B=.5*B+.5*np.stack([A@b for b in B])
        y0=np.sort(V[:,1])[:30].mean(); s.V0=V=V-[0,y0,0]; s.B=B; s.JE=M['JE'][ISX]; s.j=j; xs=np.array(z['s'],np.float32)[ISX]; J=M['J0']+np.tensordot(xs,s.JE,1); Vb=M['V0']+np.tensordot(np.array(z['b'],np.float32),M['D'],1)+np.tensordot(xs,M['E'][ISX],1); s.J=J-[0,np.sort(Vb[:,1])[:40].mean(),0]; s.H=V[:,1].max(); s.net=hi+(.3 if sx=='nam' else 0)*lo*(1-hop(np.clip(1.5*tong('neck')+dau,0,1)))[:,None]; y=V[:,1]*169/s.H; co=V[(abs(y-121)<2)&(s.tay<.1)]; ct=np.array([0,0,(co[:,2].max()+co[:,2].min())/2]); er=(V-ct)*[1,0,1]; er/=np.linalg.norm(er,axis=1,keepdims=True)+1e-9; az=np.arctan2(er[:,0],er[:,2]); goc=np.degrees(abs(az)); nam=sx=='nam'; tr=tron((88-goc)/24); len_=tr*tron(((137 if nam else 114)-y)/6)+(1-tr)*tron(((124 if nam else 114)-y)/6); w=tron((y-92)/5)*len_*tron((.12-s.tay)/.12); ng=tron((y-93)/4)*tron((142-y)/6)*(1-s.tay)*nam; cao=np.load(f'tex/cao-{sx}.npz')['h']*(1-ng)*(1-tron((s.tay-.1)/.3))*(1-(1-s.tay)*tron((84-y)/6)); g=np.where((s.tay<.3)&(y>84)&(y<144))[0]; q=np.where(w>0)[0]; P=np.c_[az*14,y]; P=np.concatenate([P[g]+[k*28*np.pi,0] for k in(-1,0,1)]); m=abs(P[:,0])<14*np.pi+10
        g=np.tile(g,3)[m]; f=tron(((131 if nam else 114)-y)/8)[q]
        for M,ve in((trondoc(P[m],4.,np.c_[az[q]*14,y[q]]),((V,ct,1),(s.net,0,1))),(trondoc(P[m],6.,np.c_[az[q]*14,y[q]]),[(b,0,f) for b in B[:s.nd+len(ISX)]])): # cả thân trơn lại (bán kính quanh trục thân): xóa nếp, gờ có sẵn; nét cơ đặt lên sau bằng cao và tac. Trường béo gầy mượt hơn nữa, vì cân nặng lớn thì gợn nhỏ cũng nhân lên thành nếp
            for T,c,k in ve: r=((T-c)*er).sum(1); T[q]+=(w[q]*k*(M@r[g]-r[q]))[:,None]*er[q]
        Nv=npha(V,F); Nv*=np.sign(np.einsum('ij,ij->i',Nv,V-V.mean(0)).sum()); kh=((NOI*cao+s.tac(V,s.tay)+s.tacchi(V,s.tay))*than)[:,None]*Nv; h=V[:,1]/s.H; em=(tron((.45-h)/.05)*(1-s.tay)+tron((s.tay-.2)/.4))[:,None]*(1-hop(ban))[:,None]; goi=s.tacchi(V,s.tay,1)*than; mong=s.comong(V); s.V0=V=V+m0*kh-em*m0*hi+mong+(goi+s.xuong(V))[:,None]*Nv; s.net=s.net*(1-em)+kh+.4*mong; w=(tron((.6-h)/.05)*tron((h-.37)/.05)*(1-s.tay))[:,None]*.65
        for _ in range(24): s.net=s.net*(1-w)+w*(A@s.net) # dưới quần: khối cơ mượt, mông không nhọn
        if nam: s.net+=(.8*np.exp(-.5*((abs(V[:,0])-7.5)/4.5)**2-.5*(((h-.495)*170-6.)/3.2)**2)*tron((-V[:,2]-1)/6)*(1-s.tay))[:,None]*[0,0,-1] # người nhiều cơ: đầy phần trên mông, thiếu thì nhìn ngang mông thành hình tam giác
        w=(np.exp(-.5*(V[:,0]/3.4)**2)*tron((h-.68)/.04)*tron((-V[:,2]-4)/3)*(1-hop(dau)))[:,None]*.6
        for _ in range(40): s.net=s.net*(1-w)+w*(A@s.net) # rãnh giữa lưng trên và gáy: khối cơ gốc khoét sâu 4–5 cm ở người nhiều cơ, người thật 2–3 cm
        s.dv=dv; s.y0=y0; s.X=X; s.dau=dau; s.dui(); s.cangchan(); s.cuoi(); s.dinhdau=s.V0[np.argmax(s.V0[:,1])]*[0,1,1]; s.V0=s.phongdau(s.V0,hop(dau)); s.beo=s.matbeo()*.88
        s.vongdo()
    def phongdau(s,Y,w=np.ones(1)): return Y+w[:,None]*(Y-s.dinhdau)*(.045 if s.sx=='nam' else 0) # đầu nam to thêm, đỉnh đầu giữ nguyên nên cằm hạ xuống: gốc cằm cao hơn người thật 1,5 cm, cổ nhìn dài như ống
    def catnoi(s,xa=2.6,nguong=.045): # 0 ở đường nối uv của cổ, cổ tay, cổ chân; 1 khi cách xa hơn xa cm. Đường nối trong miệng, hốc mắt không tính: môi, viền mắt phải giữ màu vẽ
        F,Fu=s.noi[s.Fuv],s.Fuv; e={}
        for f,u in zip(F.tolist(),Fu.tolist()):
            for i in range(3): a,b,p,q=f[i],f[(i+1)%3],u[i],u[(i+1)%3]; e.setdefault((min(a,b),max(a,b)),set()).add((p,q) if a<b else (q,p))
        zz=np.load(f'tex/mau-{s.sx}.npz')['a']/255.; q=np.clip((s.uv*1024).astype(int),0,1023); c=zz[q[:,1],q[:,0]]; lo=np.full((len(s.V0),3),9.); hi=-lo; np.minimum.at(lo,s.noi,c); np.maximum.at(hi,s.noi,c); V=s.V0; m=np.unique(np.array([k for k,v in e.items() if len(v)>1])); m=m[((hi-lo).max(1)>nguong)[m]]; mat=s.noi[(abs(s.uv[:,0]-.186)<.1)&(abs(s.uv[:,1]-.225)<.08)]; m=np.setdiff1d(m,mat); m=m[~s.sach[m]] if nguong<0 else m; m=np.union1d(m,s.noi[(s.uv[:,0]>.7)&(s.uv[:,1]<.3)]); return tron(dijkstra(dothi(s.F,V),indices=m,min_only=True)/xa)
    def damvan(s,f,giu): # độ đậm của vân nổi: cân hai bên, nhạt ở chỗ ảnh bị kéo giãn (nách), chuyển dần. Để đổi gắt thì mép ngực, bắp tay có vệt nhăn như da rách
        V,F=s.V0,s.noi[s.Fuv]; a,b=V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]; p,q=s.uv[s.Fuv[:,1]]-s.uv[s.Fuv[:,0]],s.uv[s.Fuv[:,2]]-s.uv[s.Fuv[:,0]]; J=np.stack([a*q[:,1:]-b*p[:,1:],b*p[:,:1]-a*q[:,:1]],2); r=np.linalg.svd(J,compute_uv=False); g=np.zeros(len(V)); [np.maximum.at(g,F[:,k],r[:,0]/np.maximum(r[:,1],1e-9)) for k in range(3)]
        n=len(V); A=ke(F,n); g=1-tron((np.minimum(g,9)-1.8)/1.6)*(1-giu); f=np.minimum(f,g)*(1-.85*(1-giu)*(s.sx=='nam')*np.exp(-.5*(((abs(V[:,0])-14.5)/2.8)**2+((V[:,1]-.74*s.H)/3.)**2+((V[:,2]-3)/6)**2))); f=np.minimum(f,f[cKDTree(V).query(V*[-1,1,1])[1]]); f0=f
        for _ in range(16): f=.5*f+.5*(A@f)
        return np.maximum(np.minimum(f,f0*.4+f*.6),giu*f0)
    def tac(s,V,tay): # khối cơ thân nam (cm), tạc bằng công thức cho sạch và cân hai bên: ngực, sáu múi, lưng. anh.py tính lại trên từng điểm ảnh cho vân nổi
        if s.sx!='nam': return 0
        x,y,z=abs(V[:,0]),V[:,1]*169/s.H,V[:,2]; g=lambda t,a:np.exp(-.5*(t/a)**2); az=np.degrees(np.arctan2(x,z+2.7)); truoc=tron((92-az)/22); sau=tron((az-88)/24)
        nguc=1.95*tron((y-120.2-np.where(x<7,.03,.07)*(x-7)**2)/3.4)*tron((142.5-y)/13)*(1-(.6-.55*tron((y-126)/11))*(1-tron((x-.3)/3)))*tron((17.5-x)/6) # bờ dưới ngay dưới núm vú, vòng lên nách
        bung=.75*tron((x-.2)/1.8)*tron((6+1.6*tron((y-93)/15)-x)/2.4)*(1-.8*sum(g(y-t-.06*x,.95) for t in(105.8,112,118)))*tron((y-92)/3)*tron((121.5-y)/3)
        lung=-.48*g(x,1.9)*tron((y-96)/6)*tron((143-y)/10)+.55*g(x-3.8,2.)*tron((y-95)/4)*tron((121-y)/12)+1.*tron((y-98-.6*np.maximum(x-3,0))/17)*tron((131-y)/8)*tron((x-2.5)/4)+.8*g(x-9.5,4.)*g(y-127.5,4.5)-.4*g(x-6.2+.12*(y-127),1.1)*tron((y-119)/3)*tron((135-y)/3)+.45*tron((9-x)/5)*tron((y-122)/10)*tron((145-y)/6)
        xo=1.9*np.exp(-.5*((y-111.5)/np.where(y>111.5,4.5,5.5))**2)*tron((az-55)/30)*tron((150-az)/35) # cơ xô nhìn từ trước: thiếu thì dưới nách thắt gấp thành khấc
        return ((nguc+bung)*truoc+lung*sau+xo-.7*g(x-11,3.)*tron((y-139.5)/3)*tron((148-y)/3))*(1-tay) # số hạng cuối: dốc cơ thang võng nhẹ rồi mới tới vai, không thì thành đường xiên thẳng
    def xuong(s,V): # xương đòn và hõm trên ức (cm): cùng đường với nét trong anh.py. Ai gầy cũng thấy, mỡ nhiều thì chìm (trường bung), già thì rõ hơn (trường gia)
        x,y=abs(V[:,0]),V[:,1]*169/s.H; g=lambda t,a:np.exp(-.5*(t/a)**2); d=y-138-2.6*tron((x-2)/9)
        return (tron((x-1)/2)*tron((16-x)/5)*(.8*g(d,1.15)-.55*g(d-2.9,1.4)*tron((x-2.5)/3)-.3*g(d+2.8,1.5))-.7*g(x,1.4)*g(y-139,1.6))*tron((V[:,2]+4)/4)*(1-tron(s.tay/.5))
    def tacchi(s,V,tay,goi=0,nhe=0): # khối cơ tay chân (cm) theo trục xương. t: 0 đầu trên, 1 đầu dưới của đoạn; góc quanh trục: 0 trước, 90 ngoài, 180 sau, -90 trong. goi=1: phần ai cũng có (xương bánh chè, bắp chân nhẹ). nhe: bớt bờ sau của cơ vai (chỉ dùng cho vân nổi), để nguyên thì sau vai có vệt nâu
        J,j=s.J,s.j; P=np.c_[abs(V[:,0]),V[:,1:]]; g=lambda t,a:np.exp(-.5*(t/a)**2); w=lambda a,b:(a-b+180)%360-180; K=1. if s.sx=='nam' else .5
        def truc(a,b): a,b=J[j[a]],J[j[b]]; L=np.linalg.norm(b-a); u=(b-a)/L; q=P-a; t=q@u; q=q-t[:,None]*u; f=np.array([0,0,1.])-u[2]*u; f/=np.linalg.norm(f); l=np.cross(u,f); l*=np.sign(l[0]); return t/L,np.degrees(np.arctan2(q@l,q@f))
        t,o=truc('l_uparm','l_lowarm'); e,c=truc('l_lowarm','l_wrist'); h,d=truc('l_upleg','l_lowleg'); k,m=truc('l_lowleg','l_foot'); ta=tron((tay-.08)/.35); ch=(1-tay)*tron((.47-V[:,1]/s.H)/.04)
        if goi: return ch*(.55*g(w(m,-2),20)*g(k-.005,.055)+.45*g(w(m,-145),38)*g(k-.27,.13)+.4*g(w(m,150),34)*g(k-.24,.12)-.3*g(w(m,180),30)*g(k-.01,.05))
        el=lambda d,D,t,T:tron((1-np.hypot(d/D,t/T))/.75) # khối bầu dục, bờ rõ vừa phải
        vai=.95*tron((.5-.28*(w(o,90)/130)**2-t)/(.13+.1*nhe))*tron((t+.2)/.2)*tron((135-abs(w(o,90)))/35)*(1-nhe*tron((w(o,90)-35)/45)); tr=1.15*el(w(o,-8),56,t-.65,.32); sa=1.*el(w(o,138),48,t-.5,.32)+.8*el(w(o,212),44,t-.55,.32)
        ca=.55*el(w(c,48),62,e-.17,.46)+.4*el(w(c,128),48,e-.24,.4)+.5*el(w(c,-62),62,e-.22,.42)
        du=.5*g(w(d,62),34)*g(h-.62,.2)+.75*g(w(d,-48),27)*g(h-.83,.085)+.4*g(w(d,5),22)*g(h-.55,.2)-.3*g(w(d,5),20)*g(h-.91,.05)+.4*(g(w(d,155),24)+g(w(d,-155),24))*g(h-.6,.2)
        kx=lambda c,a,b:np.exp(-.5*((k-c)/np.where(k>c,b,a))**2); ba=.95*g(w(m,-140),32)*kx(.29,.2,.17)+.8*g(w(m,146),28)*kx(.25,.18,.15)+.35*g(w(m,32),18)*g(k-.27,.17)+.25*(g(w(m,112),18)+g(w(m,-112),18))*g(k-.48,.12)-.2*g(w(m,180),10)*g(k-.28,.12)
        return K*(ta*(vai+tr+sa+ca)+1.35*ch*(du+ba))
    def comong(s,V): # mông (cm): hai khối tròn, nếp dưới gọn, phần trên đầy (thiếu thì nhìn ngang mông nhọn như tam giác); không có thì nhìn từ sau quần phẳng như ống
        x,y,z=abs(V[:,0]),V[:,1]/s.H,V[:,2]; e=(y-.495)*170; nam=s.sx=='nam'; w=((1.05 if nam else 1.6)*np.exp(-.5*((x-7.6)/3.9)**2-.5*(e/np.where(e>0,7.5,3.8))**2)+(1.5 if nam else .4)*np.exp(-.5*((x-7.8)/5)**2-.5*((e-10.5)/4.8)**2))*tron((-z-1)/6)*(1-s.tay); return w[:,None]*[0,.15,-1]
    def cangchan(s): # gối và cổ chân rộng thêm theo cỡ người thật (ANSUR), cẳng chân thẳng dưới gối: không thì gối thắt, bắp chân phình, chân nhìn cong
        V,H,nam=s.V0,s.H,s.sx=='nam'; h=V[:,1]/H; k=(1-s.tay)*(h<.36); g=lambda a,b:np.exp(-.5*((h-a)/b)**2); hs=np.arange(.02,.37,.01); m=(s.tay<.1)&(V[:,0]>0); c=np.array([[(V[q,i].max()+V[q,i].min())/2 for i in(0,2)] for q in(m&(abs(h-t)<.017) for t in hs)]); c=np.stack([np.convolve(np.pad(c[:,i],2,'edge'),np.ones(5)/5,'valid') for i in(0,1)],1); d=np.sign(V[:,0]); x=abs(V[:,0]); cx,cz=np.interp(h,hs,c[:,0]),np.interp(h,hs,c[:,1])
        V[:,0]+=d*k*((x-cx)*((.11 if nam else .07)*g(.262,.03)+(.16 if nam else .10)*g(.082,.028)+(.13 if nam else .07)*g(.138,.03))-(.8*tron((h-.06)/.07) if nam else 1.)*tron((.345-h)/.09)); V[:,2]-=k*(V[:,2]-cz)*(.05*g(.088,.026)-.02*g(.268,.024)-(.13 if nam else .07)*g(.138,.03))
    def dui(s): # đùi nam: dày trước sau hơn bề ngang và khép lại một chút, không thì chỗ rộng nhất nằm ở giữa đùi thay vì ở hông
        if s.sx!='nam': return
        V,J,j=s.V0,s.J,s.j; hp,kn=J[j['l_upleg']],J[j['l_lowleg']]; h=V[:,1]/s.H; w=tron((h-.29)/.09)*tron((.535-h)/.08)*(1-tron((s.tay-.15)/.5)); t=np.clip((V[:,1]-kn[1])/(hp[1]-kn[1]),0,1.1); d=np.sign(V[:,0]); cx=kn[0]+(hp[0]+1.4-kn[0])*t; cz=kn[2]+(hp[2]-3-kn[2])*t; x=abs(V[:,0]); g=tron(x/2.5)
        V[:,0]=d*np.maximum(x+w*g*((x-cx)*-.09-1.),0); V[:,2]+=w*(V[:,2]-cz)*.07
    def cuoi(s): # nhếch nhẹ hai khóe miệng
        V=s.V0; c=(.152,.268) if s.sx=='nam' else (.153,.265); c=V[s.noi[np.argmin(((s.uv-c)**2).sum(1)+9*(s.dau[s.noi]<.5))]] # khóe trái; khóe phải lấy đối xứng để miệng không lệch
        for x in(1,-1): w=np.exp(-.5*((s.V0-c*[x,1,1])**2).sum(1)/1.25**2); V=V+w[:,None]*np.array([x*np.sign(c[0])*(.08 if s.sx=='nam' else .2),.7 if s.sx=='nam' else .8,-.05])
        if s.sx=='nu': # hàm và cằm nữ thon lại: gốc hàm vuông như nam
            m=s.dau>.5; mui=V[m][V[m][:,2].argmax()]; g=m&(abs(V[:,0])<1.2)&(V[:,1]<mui[1]-3); cam=V[g][V[g][:,2].argmax()]; t=(V[:,1]-cam[1])/(mui[1]-cam[1]); w=tron((1.25-t)/1.)*tron((t+1.3)/1.)*tron((s.dau-.05)/.5)*tron((V[:,2]-mui[2]+15)/6); V[:,0]*=1-.11*w; s.mui=mui; V=s.nanmat(V,tron((s.dau-.05)/.5))
        m=s.dau>.5; mui=V[m][V[m][:,2].argmax()]; X=abs(V[:,0]); xd=7. if s.sx=='nam' else 6.6; y,z=V[:,1]-mui[1]-1.,V[:,2]-mui[2]+13.5; w=tron((s.dau-.5)/.3)*tron((y+6.5)/1.5)*tron((6.2-y)/1.)*tron((z+6)/1.5)*tron((5-z)/1.5); r=np.maximum(X-xd,0); k=w*tron(r/.9) # tai nhỏ lại và nép vào đầu: gốc cao 9 cm, vểnh 2,3 cm, người thật cao hơn 6 cm. Nữ chỉ thu nhỏ chút: nép vào thì tai chìm nửa vời trong tóc
        tx,ty,tz=(.36,.2,.14) if s.sx=='nam' else (0,.1,.1); V=V+np.stack([-np.sign(V[:,0])*w*r*tx,-k*y*ty,-k*z*tz],1); s.V0=V
    def nanmat(s,Y,dau=1.): # mặt nữ (cm): đoạn từ môi dưới tới cằm ngắn lại 1 cm, cằm lùi và dốc dần về cổ, mí trên mở thêm, chóp mũi gọn, môi dưới mỏng và bớt trề (trề thì nhìn xa thành dỗi). Gốc cằm dài, mí sụp nên nhìn già và dữ. may.py nắn viền mi theo cùng hàm này
        if s.sx!='nu': return Y
        x,y,z=Y.T; y=y-s.mui[1]; z=z-s.mui[2]; d=y-3.2; g=lambda t,a:np.exp(-.5*(t/a)**2)
        c=tron((-4.6-y)/3.4)*tron((z+10)/6)*dau; mi=g(abs(x)-3.55,1.15)*tron((d+.1)/.4)*(1-tron((d-.55)/1.))*tron((z+8)/2)*dau; m=g(x,1.3)*g(y,1.1)*g(z,1.6)*dau
        khe=y+3.55-.045*abs(x)-.11*x*x; kh=np.where(khe>0,-.2,.27)*np.exp(-(khe/.75)**2)*tron((2.4-abs(x))/1.1)*tron((z+4.6)/.6)*dau # khép miệng: gốc hé 5 mm, lộ mặt trong môi dưới màu be, nhìn xa thành vệt ở khóe
        moi=g(x,1.5)*tron((z+4)/2)*dau; kho=g(abs(x)-2.5,1.1)*g(khe,1.2)*tron((z+7)/3)*dau # khóe miệng hạ xuống và rộng ra: cong quá, ngắn quá thì thành chu môi
        return Y+np.stack([-.12*m*x+.12*np.sign(x)*kho,1.05*c+.27*mi+.42*moi*g(y+4.75,.5)+kh-.15*kho,-.6*c-.07*mi-.35*m-.45*moi*g(y+4.2,.5)+.42*moi*g(y+5.3,.6)],1)
    def matbeo(s):
        V=s.V0; N=npha(V,s.F); N*=np.sign(np.einsum('ij,ij->i',np.cross(V[s.F[:,0]],V[s.F[:,1]]),V[s.F[:,2]]).sum()); m=s.dau>.5; mui=V[m][V[m][:,2].argmax()]; g=m&(abs(V[:,0])<1.2)&(V[:,1]<mui[1]-3); cam=V[g][V[g][:,2].argmax()] if s.sx=='nam' else mui-[0,3.07,1.1]; s.moc=dict(mui=mui,cam=cam); L=mui[1]-cam[1]; o=np.array([0,mui[1],mui[2]-11.]); d=V-o; az=np.degrees(np.arctan2(abs(d[:,0]),d[:,2])); t=(V[:,1]-cam[1])/L # 0 cằm, 1 chóp mũi
        nu=s.sx=='nu'; ma=np.exp(-.5*((az-43)/20)**2)*np.exp(-.5*((t-(.9 if nu else .7))/(.55 if nu else .62))**2); ham=np.exp(-.5*((t+.12)/.42)**2)*tron((az-14)/22)*tron((112-az)/40); thai=np.exp(-.5*((az-72)/18)**2)*np.exp(-.5*((t-2.3)/.7)**2); duoi=tron((-N[:,1]-.15)/.5)*tron((t+1.2)/.6)*tron((.25-t)/.5)*tron((75-az)/40); w=np.clip(1.*ma+(.2 if nu else .42)*ham+(1.2 if nu else 1.9)*duoi+.35*thai,0,1.3)*tron((s.dau+.25)/.5); mieng=tron((40-az)/22)*tron((t+.25)/.4)*tron((1.55-t)/.4)*(s.dau>.5)
        for _ in range(4): w=.5*w+.5*(s.A@w)
        N=N.copy()
        for _ in range(30): N=.5*N+.5*(s.A@N) # hướng phồng thật mượt, không thì khóe miệng người béo bị nhíu
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; return N*w[:,None]+np.stack([.08*V[:,0]*mieng,0*az,0*az],1) # má, cằm, thái dương đầy lên, miệng và cánh mũi nở theo
    def theotuoi(s):
        "ba trường cộng thêm (1 đơn vị): bung = bụng nhô 1 cm, trễ xuống đè lên cạp quần, bụng dưới đầy theo (không thì trước quần có bậc), mỡ eo hai bên tràn trên cạp, ngực nam xệ nhẹ, đùi trong nam khép lại; gu = lưng trên hơi còng, đầu đưa ra trước; gia = má chùng xuống, thái dương và má hóp, vai xuôi, ngực chùng có nếp, xương đòn lộ"
        V,H=s.V0,s.H; C=CAO[s.sx]; h=V[:,1]/H; ta=tron((s.tay-.1)/.6); than=(1-ta)*(1-tron((s.dau-.05)/.3)); co=V[(abs(h-C['waist'])<.012)&(ta<.1)]; cz=(co[:,2].max()+co[:,2].min())/2; az=np.degrees(np.arctan2(abs(V[:,0]),V[:,2]-cz)); g=lambda t,a,b:np.exp(-.5*(t/np.where(t>0,b,a))**2)
        w=g(h-(C['waist']+(.004 if s.sx=='nam' else -.006)),.036 if s.sx=='nam' else .05,.05 if s.sx=='nam' else .062)*np.exp(-.5*(az/50)**2)+(.2 if s.sx=='nam' else .6)*g(h-.527,.026,.03)*np.exp(-.5*(az/42)**2); e=.62*g(h-(C['waist']-.012),.045,.06)*np.exp(-.5*((az-100)/32)**2); tre=.3*g(h-(C['waist']-.028),.03,.026)*np.exp(-(az/76)**4); r=np.stack([V[:,0],0*az,V[:,2]-cz],1); r/=np.linalg.norm(r,axis=1,keepdims=True)+1e-9; u=V[:,1]-CAP[s.sx]*H+DOC*V[:,2]; tran=(.13 if s.sx=='nam' else .22)*g(u-4.2,2.2,3.4)*(np.exp(-.5*((az-100)/42)**2)+.45*np.exp(-.5*(az/40)**2))-.09*np.exp(-.5*((u+1.2)/1.7)**2) # mỡ tràn trên cạp, cạp thắt lại một chút
        ngan=-(.14*np.exp(-.5*((az-90)/36)**2)+.13*np.exp(-.5*(az/46)**2))*g(h-.682,.013,.019)*(s.sx=='nam') # ngấn dưới ngực nam béo, vòng ra hai sườn: thiếu thì ngực, bụng liền một khối như cái ống
        bung=(((tran+ngan)*than)[:,None]*r)+((w*than)[:,None]*(r*[.75,1,1]+[0,-.18,0])-(tre*than)[:,None]*[0,1,0]-(.38*(s.sx=='nam')*g(h-.425,.075,.02)*np.exp(-.5*((abs(V[:,0])-1.5-22*np.clip(.43-h,0,.2))/3.4)**2)*than*np.sign(V[:,0]))[:,None]*[1,0,0]+(e*than)[:,None]*r+(.42*(s.sx=='nam')*np.exp(-.5*((abs(V[:,0])-9.4)/5.)**2)*g(h-.715,.026,.043)*tron(V[:,2]/4)*than)[:,None]*[0,-.4,1])
        if s.sx=='nu': bung=bung-(.2*np.exp(-.5*(((abs(V[:,0])-11)/4)**2+((h-.722)/.032)**2))*tron(V[:,2]/4)*than*np.sign(V[:,0]))[:,None]*[1,0,0] # ngực người béo gọn vào trong, không tràn ra ngoài sườn
        y=V[:,1]; y0,yn=.70*H,.835*H; yv=.80*H; f=lambda y:np.where(y<y0,0,np.where(y<yn,(y-y0)**2/(2*(yn-y0)),(yn-y0)/2+(np.minimum(y,.885*H)-yn)*1.5)); goc=.12; dz=((1-ta)*f(y)+ta*f(np.maximum(np.minimum(y,yv),yv)))*goc; xu=tron((y-y0)/(yn-y0)); gu=np.stack([-.012*V[:,0]*(1-ta)*xu*(1-s.dau),-.55*np.where(ta>.5,1,xu),dz],1)
        for _ in range(12): gu=.5*gu+.5*(s.A@gu)
        mui,cam=s.moc['mui'],s.moc['cam']; L=mui[1]-cam[1]; d=V-[0,mui[1],mui[2]-11.]; a=np.degrees(np.arctan2(abs(d[:,0]),d[:,2])); t=(y-cam[1])/L; m=tron((s.dau+.25)/.5); x=np.sign(V[:,0]); xe=np.exp(-.5*((a-42)/13)**2)*g(t+.02,.45,.4)*m; hop_=np.exp(-.5*((a-52)/14)**2)*g(t-1.05,.35,.35)*m; td=np.exp(-.5*((a-62)/16)**2)*g(t-2.6,.35,.4)*m
        gia=xe[:,None]*np.stack([x*.16,0*x-.42,0*x+.1],1)-hop_[:,None]*np.stack([x*.30,0*x,0*x+.2],1)-td[:,None]*np.stack([x*.26,0*x,0*x],1)
        for _ in range(4): gia=.5*gia+.5*(s.A@gia)
        nam=s.sx=='nam'; X=np.sign(V[:,0]); xuoi=ta[:,None]*np.stack([-1.05*X,0*X-1.9,0*X+1.3],1); nx,ny,nr=(9.8,.712,.022) if nam else (8.6,.722,.024); xe=(np.exp(-.5*(((abs(V[:,0])-nx)/4.4)**2+((h-ny)/nr)**2))*tron(V[:,2]/4)*than)[:,None]*([0,-.8,-.15] if nam else [0,-1.5,-.5]) # tuổi già: vai xuôi xuống, ngực chùng
        for _ in range(14): xuoi=.5*xuoi+.5*(s.A@xuoi)
        co=((1-ta)*tron((y/H-.795)/.06))[:,None]*[0,-1.3,0]
        N=npha(V,s.F); N*=np.sign(np.einsum('ij,ij->i',N,V-V.mean(0)).sum()); x=abs(V[:,0]); y=h*169; q=lambda t,a:np.exp(-.5*(t/a)**2); xu=s.xuong(V); nep=((.55*q(y-122.5-.05*(x-8)**2,2.4)-.75*q(y-118.2-.05*(x-8)**2,1.5))*tron((x-2.5)/3)*tron((15-x)/4)*nam-(.4*q(y-109.5+.05*x**1.5,1.2)+.25*q(y-101+.04*x**1.5,1.3))*tron((9-x)/4))*tron(V[:,2]/4)*than # ngực chùng có nếp bên dưới, hai nếp da ngang bụng
        return np.stack([bung-.11*xu[:,None]*N,gu,gia+xuoi+xe+co+(.7*xu+nep)[:,None]*N])
    def lam(s,Y,r=1.,lan=30,vai=0.): # làm mượt chỗ lưới hay gập: khe nách, đũng, mỏm vai. r: bán kính vùng
        P=s.P0; nam=s.sx=='nam'; o=lambda x,y,z,a,b,c:np.exp(-.5*(((abs(P[:,0])-x)/a)**2+((P[:,1]/s.H-y)*170/b)**2+((P[:,2]-z)/c)**2)); w=np.maximum(np.maximum(o(16.8 if nam else 13.6,.75 if nam else .745,-2 if nam else -6,2.4*r,2.6*r,5*r),o(0,.452 if nam else .463,-4,2.5,4,10)),vai*o(20 if nam else 17.5,.822,-3,4,3,6))[:,None]*.6
        for _ in range(lan): Y=Y*(1-w)+w*(s.A@Y)
        return Y
    def tronvai(s,V): # đỉnh vai (mỏm vai sang cơ vai) và mông: lưới gốc gãy góc, viền nhìn như đa giác. Làm mượt không co (Taubin)
        P=s.P0; o=lambda x,y,z,a,b,c:np.exp(-.5*(((abs(P[:,0])-x)/a)**2+((P[:,1]/s.H-y)*170/b)**2+((P[:,2]-z)/c)**2)); w=np.maximum(o(18.5 if s.sx=='nam' else 16,.808,-3,5.5,6,7),.4*o(7.5,.515,-17,5,8,6)*(1-s.tay))[:,None]
        for t in(.6,-.5)*10: V=V+t*w*(s.A@V-V)
        return V
    def vongdo(s):
        s.P0=s.V0.copy(); s.V0=s.lam(s.V0,.85,8); s.V0=s.tronvai(s.V0); V,J,j,H=s.V0,s.J,s.j,s.H; C=CAO[s.sx]; sh,el,wr,hp,kn,an=(J[j[k]] for k in('l_uparm','l_lowarm','l_wrist','l_upleg','l_lowleg','l_foot')); nk=J[j['c_neck']]
        ngang=lambda k,x=0,z=-3:((x,C[k]*H,z),(0,1,0)); dx=lambda y:np.interp(y,[an[1],kn[1],hp[1]],[an[0],kn[0],hp[0]+1.2])
        s.ring={'neck':vongco(V,s.F,nk),**{k:ngang(k) for k in('chest','under','eothat','waist','hip')},**{k:ngang(k,dx(C[k]*H),-4) for k in('thigh','midthigh','lowthigh','knee','calf','ankle')},'arm':(el+(sh-el)*.5,sh-el),'forearm':(el+(wr-el)*.1,el-wr),'wrist':(wr+(el-wr)*.08,el-wr)}; s.R={}
        for k,(o,n) in s.ring.items(): a,b,t=cat(V,s.F,o,n); s.R[k]=dict(a=a,b=b,t=t,P=V[a]*(1-t)[:,None]+V[b]*t[:,None],bas=nenmp(n))
        s.chinh(); s.B=np.concatenate([s.B,s.beo[None],s.theotuoi()]); s.ten+=['beo','bung','gu','gia']; B=s.B=np.stack([s.lam(b,1.2,vai=.7) for b in s.B])
        for r in s.R.values(): r['B']=B[:,r['a'],:]*(1-r['t'])[:,None]+B[:,r['b'],:]*r['t'][:,None]
        s.dinh=int(np.argmax(V[:,1])); g=lambda m,y:int(np.where(m)[0][np.argmin(abs(V[m,1]-y))]); s.hang=int(np.where((abs(V[:,0])<1.2)&(V[:,1]>.35*H)&(V[:,1]<.55*H))[0][np.argmin(V[(abs(V[:,0])<1.2)&(V[:,1]>.35*H)&(V[:,1]<.55*H),1])]); s.uc=g((abs(V[:,0])<1.2)&(V[:,2]>-2),C['uc']*H); s.c7=g((abs(V[:,0])<1.2)&(V[:,2]<-6),C['c7']*H); s.delta=np.where((V[:,0]>14)&(V[:,1]>.765*H)&(V[:,1]<.84*H))[0]; s.san=int(np.argmin(V[:,1])); s.goc={k:round(float(vong(r['P'],r['bas'])),1) for k,r in s.R.items()}
    def chinh(s):
        "trường chỉnh vòng: phóng nhẹ quanh trục của đoạn thân, tắt dần theo Gauss. 1 đơn vị = 10%"
        V,J,j=s.V0,s.J,s.j; T=[]; tron=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1)); than=1-tron((s.tay-.15)/.5); tayw=tron((s.tay-.3)/.5); x=abs(V[:,0])
        for k,sg in SGC:
            o,n=s.ring[k]; o=np.asarray(o,float); n=np.asarray(n,float)/np.linalg.norm(n)
            if k in('chest','eothat','waist','hip'): c=s.R[k]['P'].mean(0); d=V-c; w=np.exp(-.5*(d[:,1]/sg)**2)*than; D=np.stack([V[:,0],0*x,d[:,2]],1)*w[:,None]
            elif k=='neck': c=s.R[k]['P'].mean(0); d=V-c; t=d@n; q=d-t[:,None]*n; w=np.exp(-.5*(t/sg)**2)*tron((11-np.linalg.norm(q,axis=1))/3); D=q*w[:,None]; D[:,0]=V[:,0]*w
            else:
                a,b=(J[j[q]] for q in{'thigh':('l_upleg','l_lowleg'),'calf':('l_lowleg','l_foot'),'arm':('l_uparm','l_lowarm'),'forearm':('l_lowarm','l_wrist')}[k]); P=np.stack([x,V[:,1],V[:,2]],1); L=np.linalg.norm(b-a); u=(b-a)/L; c=s.R[k]['P'].mean(0); c=np.array([abs(c[0]),c[1],c[2]]); d=P-c; q=d-(d@u)[:,None]*u; t=((P-a)@u)/L
                l0,l1,l2,l3={'thigh':(-.12,.16,.72,1.),'calf':(-.1,.12,.55,.95),'arm':(-.05,.28,.85,1.25),'forearm':(-.12,.1,.5,.97)}[k]; w=tron((t-l0)/(l1-l0))*tron((l3-t)/(l3-l2))*(tayw if 'arm' in k else than*tron(x/4)); D=q*w[:,None]; D[:,0]*=np.sign(V[:,0]) # phẳng cả đoạn, không thắt một chỗ
            T.append(D*.1)
        s.B=np.concatenate([s.B,s.net[None],np.array(T)]); s.ten=['b%d'%i for i in range(s.nd)]+SX+['net']+['v_'+k for k,_ in SGC]
