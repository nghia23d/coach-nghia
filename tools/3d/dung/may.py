# may đồ trên nhân vật ghép (hệ trục Blender: z lên, -y trước): cắt vùng vải theo hàm mượt, nới, làm phẳng; giày lofting; ra bl/do_<gioi>.npz
import sys,json
import numpy as np,trimesh,scipy.sparse as sp; from ghep import ghep; from khop_moc import tri; from khop import MOC,S,wt; from collections import defaultdict
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def cat(V,T,f,giu=True,nhan=None):
    "cắt lưới tam giác theo f=0 (nội suy trên cạnh) → V mới, T (f>0), T2 (f<0)"
    s=f>0; E={}; NV=[]; n=len(V); A,B=[],[]
    def e(a,b):
        k=(min(a,b),max(a,b))
        if k not in E: t=f[k[0]]/(f[k[0]]-f[k[1]]); E[k]=n+len(NV); NV.append((k[0],k[1],t))
        return E[k]
    for i,t in enumerate(T):
        q=s[t]; m=q.sum()
        if m==3: A.append((*t,i)); continue
        if m==0: B.append((*t,i)); continue
        k=int(np.argmax(q)) if m==1 else int(np.argmin(q)); a,b,c=t[k],t[(k+1)%3],t[(k+2)%3]; ab,ac=e(a,b),e(a,c); x=[(a,ab,ac,i)]; y=[(ab,b,c,i),(ab,c,ac,i)]
        (A if m==1 else B).extend(x); (B if m==1 else A).extend(y)
    N=np.array(NV) if NV else np.zeros((0,3)); mix=lambda X:np.vstack([X,X[N[:,0].astype(int)]*(1-N[:,2:])+X[N[:,1].astype(int)]*N[:,2:]]) if len(N) else X
    return mix,np.array(A).reshape(-1,4),np.array(B).reshape(-1,4)
def gon(T,*X): u,i=np.unique(T,return_inverse=True); return (i.reshape(T.shape),u,*[x[u] for x in X])
def ke(T,n): e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A.data[:]=1; return A
def bien(T):
    e=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); k=np.sort(e,1); u,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True); i=i.ravel(); b=e[c[i]==1]; nx=dict((a,b_) for a,b_ in b); L=[]
    while nx:
        a=next(iter(nx)); l=[a]; x=nx.pop(a)
        while x!=a: l.append(x); x=nx.pop(x,a)
        L.append(l)
    return L
def phap(V,T): m=trimesh.Trimesh(V,T,process=False); return np.array(m.vertex_normals)
def chia(V,T,W=None): # chia nhỏ 1->4
    e=np.sort(np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); u,i=np.unique(e,axis=0,return_inverse=True); i=i.ravel()+len(V); m=len(T); ab,bc,ca=i[:m],i[m:2*m],i[2*m:]; a,b,c=T.T; T2=np.vstack([np.c_[a,ab,ca],np.c_[ab,b,bc],np.c_[ca,bc,c],np.c_[ab,bc,ca]]); f=lambda X:np.concatenate([X,(X[u[:,0]]+X[u[:,1]])/2]); return f(V),T2,f
def muot(V,T,k,giu=None,lam=.5): # làm mượt Taubin nhẹ, giữ biên theo giu (0..1 = độ được phép dời)
    A=ke(T,len(V)); D=sp.diags(1/np.asarray(A.sum(1)).ravel())@A; g=np.ones(len(V)) if giu is None else giu
    for _ in range(k): V=V+(lam*g)[:,None]*(D@V-V)
    return V
class Than:
    def __init__(s,sx):
        s.sx=sx; G=ghep(sx,s=.86 if sx=='nam' else .9); s.G=G; s.V=G['V']; s.T=tri(G['F']); s.H=1.684 if sx=='nam' else 1.641; s.m=trimesh.Trimesh(s.V,s.T,process=False); s.N=np.array(s.m.vertex_normals)
        K=np.load(S+f'bl/khop_{sx}.npz'); y=np.stack([s.V[:,0],s.V[:,2],-s.V[:,1]],1); m=trimesh.Trimesh(K['X'],K['F'],process=False); p,_,t=m.nearest.on_surface(y); b=np.clip(trimesh.triangles.points_to_barycentric(K['X'][K['F'][t]],p),0,1); b/=b.sum(1,keepdims=True); s.neo,s.b=K['F'][t],b
        nh={'tay':('upperarm','lowerarm','wrist','finger','metacarp'),'chan':('upperleg','lowerleg','foot','toe'),'dau':('head','jaw','neck')}; s.w={}
        for k,v in nh.items():
            a=np.zeros(len(wt) and 20000)
            for bn,L in wt.items():
                if bn.startswith(v): L=np.array(L); a[L[:,0].astype(int)]+=L[:,1]
            s.w[k]=(a[s.neo]*b).sum(1)
def quan_nam(B):
    V,T,H=B.V,B.T,B.H; x,y,z=V.T; tren=(.583+.006*st(-.02,.10,y))*H-z; hem=.352*H; gau=z-(hem+.012*H*st(.05,.17,np.abs(x))); f=np.minimum(tren,gau); f=np.where(B.w['tay']>.35,-.05,f); mix,A,_=cat(V,T,f); X=mix(V); N=mix(B.N); Tq=A[:,:3]
    Tq,u,X,N=gon(Tq,X,N); N/=np.linalg.norm(N,axis=1,keepdims=True); h=X[:,2]/H; lo=st(.575,.50,h); no=.0045+.0135*lo+.0085*st(.46,.36,h); Y=X+N*no[:,None]
    bd=np.zeros(len(X)); [bd.__setitem__(l,1) for l in bien(Tq)]; Y=muot(Y,Tq,26,giu=np.where(bd>0,.0,1.)*(.25+.75*lo)); return X,Y,Tq
def ao_nu(B):
    "áo tập: thân áo + hai dây vai bản rộng nối liền qua vai, cổ chữ U trước, lưng chữ U; tính bằng khoảng cách tới đường tâm dây trên da"
    V,H=B.V,B.H; x,y,z=V.T; ax=np.abs(x); m=B.m; T_=.752*H
    # đường tâm dây: từ mép áo trước, qua đỉnh vai, xuống lưng
    k=np.linspace(0,1,60); g=np.pi*k; O=np.stack([.074-.004*np.sin(g)+0*k,0*k,np.full(60,.735*H)],1); d=np.stack([0*k,-np.cos(g),np.sin(g)],1); hit,ir,_=m.ray.intersects_location(O,d,multiple_hits=True); P=[]
    for i in range(60):
        q=hit[ir==i]; 
        if len(q): P.append(q[np.argmax(np.linalg.norm(q-O[i],axis=1)*(np.linalg.norm(q-O[i],axis=1)<.22))])
    P=np.array(P); W=np.abs(V)*[1,0,0]+V*[0,1,1]; from scipy.spatial import cKDTree; seg=np.vstack([P[:-1]*(1-t)+P[1:]*t for t in(0,.25,.5,.75)]); dd,_=cKDTree(seg).query(W); day_=.0205-dd
    wt_=B.w['tay']; nach=z[(wt_>.4)&(wt_<.6)&(ax>.08)].min()-.010; sm_=st(.084,.132,ax); tren_=np.where(y<0,.757*H+.42*np.maximum(ax-.028,0),.765*H+.10*ax); than=np.minimum(z-(.673*H+.004*st(.02,-.05,y)),tren_*(1-sm_)+nach*sm_-z) # nách áo võng xuống dưới hõm nách, không cắt vào cánh tay
    k_=.012; hop=np.logaddexp(than/k_,day_/k_)*k_-.0; duoi=z-(.673*H+.004*st(.02,-.05,y)); f=np.minimum(hop-.002,duoi); return np.where((B.w['tay']>.45)&(dd>.02),-.03,f)
def bo(B,f,day,muotk=6,sau=0.): # đồ ôm: cắt theo f, nới đều "day", làm phẳng muotk lần
    mix,A,_=cat(B.V,B.T,f); T,u,X,N=gon(A[:,:3],mix(B.V),mix(B.N)); N/=np.linalg.norm(N,axis=1,keepdims=True); ls=bien(T); bd=np.zeros(len(X)); [bd.__setitem__(l,1) for l in ls]
    Y=muot(X,T,muotk,giu=1-bd); Y=np.where((((Y-X)*N).sum(1)<0)[:,None],X+(Y-X)-N*((Y-X)*N).sum(1)[:,None],Y); return X,Y+N*day,T,ls
def giay(B,ben):
    "giày chạy bộ: đế = các vòng theo viền bàn chân; thân = vòng nối từ mép đế lên cổ giày (Bezier) nên luôn kín; trả về các mảng (V,T,vùng) vùng 0 thân, 1 đế, 2 gót/viền, 3 dây, 4 tất"
    from scipy.ndimage import gaussian_filter1d as gf; from numpy import interp
    V=B.V; s=1 if ben=='L' else -1; P=V[(V[:,0]*s>.02)&(V[:,2]<.052*B.H)&(B.w['chan']>.6)]; c=P[:,:2].mean(0); U,_,W=np.linalg.svd(P[:,:2]-c,full_matrices=False); f=W[0]; f=f if f[1]<0 else -f; r=np.array([-f[1],f[0]])*1.; r=r if r[0]*s>0 else -r
    a=(P[:,:2]-c)@f; b=(P[:,:2]-c)@r; a0,a1=a.min()-.010,a.max()+.013; n=48; t=(1-np.cos(np.linspace(0,np.pi,n)))/2; A_=a0+(a1-a0)*t; lo,hi=[],[]
    for x in A_: q=np.abs(a-x)<.013; lo.append(b[q].min() if q.sum()>3 else np.nan); hi.append(b[q].max() if q.sum()>3 else np.nan)
    lap=lambda v:(lambda v,k:interp(A_,A_[k],v[k]))(np.array(v),~np.isnan(v)); lo,hi=lap(lo),lap(hi); m=gf((lo+hi)/2,4.); w=np.maximum(gf((hi-lo)/2,3.)+.0065,.030)*np.sqrt(np.clip(1-np.clip((t-.76)/.24,0,1)**2.1,0,1))*np.sqrt(np.clip(1-np.clip((.12-t)/.12,0,1)**2,0,1))
    # viền bàn chân: chia đều theo độ dài, làm mượt, điểm 0 ở gót, K/2 ở mũi
    K=88; X=np.r_[np.c_[A_,m+w],np.c_[A_,m-w][-2:0:-1]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[X,X[:1]],axis=0),axis=1))]; nua=d[n-1]; u=np.r_[np.linspace(0,nua,K//2,endpoint=False),np.linspace(nua,d[-1],K//2,endpoint=False)]; Y=np.stack([interp(u,d,np.r_[X[:,i],X[:1,i]]) for i in (0,1)],1); Y=gf(Y,1.6,axis=0,mode='wrap')
    tg=np.roll(Y,-1,0)-np.roll(Y,1,0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); no=np.c_[tg[:,1],-tg[:,0]]; no*=np.sign((no*(Y-Y.mean(0))).sum()); tt=(Y[:,0]-a0)/(a1-a0); HS=.031-.011*tt; veo=.011*np.clip((tt-.70)/.30,0,1)**2+.004*np.clip((.12-tt)/.12,0,1)**2
    w3=lambda q,z:np.c_[c+q[:,:1]*f+q[:,1:]*r,np.broadcast_to(z,(len(q),))]; parts=[]
    def luoi_(G,vung,kin=True):
        g=np.array(G); a_,b_=g.shape[:2]; i=np.arange(a_-1)[:,None]*b_+np.arange(b_ if kin else b_-1); j=np.arange(a_-1)[:,None]*b_+((np.arange(b_)+1)%b_ if kin else np.arange(1,b_)); parts.append((g.reshape(-1,3),np.vstack([np.c_[i.ravel(),j.ravel(),(j+b_).ravel()],np.c_[i.ravel(),(j+b_).ravel(),(i+b_).ravel()]]),vung))
    ong=lambda R,n1,n2,ra,rb,vung,kin:luoi_([R+n1*np.cos(q)*ra+n2*np.sin(q)*rb for q in np.linspace(0,2*np.pi,9)],vung,kin)
    # đế
    prof=[(0,-.011),(.0012,-.005),(.004,.0),(.010,.0032),(.018,.0038),(.025,.0028),(.0295,.0008),(.031,-.003)]; ES=[w3(Y+no*o,veo+h_/.030*HS) for h_,o in prof]; luoi_(ES,1); g0=ES[0]; parts.append((np.vstack([g0,g0.mean(0)]),np.array([[(k+1)%K,k,K] for k in range(K)]),1))
    # tất: ống ôm cổ chân, bắt đầu ngay dưới cổ giày
    an=np.array(MOC[B.sx]['ankle']); an=np.array([an[0]*s,-an[2],an[1]]); kn=np.array(MOC[B.sx]['knee']); kn=np.array([kn[0]*s,-kn[2],kn[1]]); D=(kn-an)/np.linalg.norm(kn-an); e1=np.array([*f,0.]); e1-=D*(e1@D); e1/=np.linalg.norm(e1); e2=np.array([*r,0.]); e2-=D*(e2@D)+e1*(e2@e1); e2/=np.linalg.norm(e2)
    zm=an[2]+.014
    def vong_(z,N): # vòng cắt ngang cổ chân ở cao độ z, tâm nằm giữa vòng (góc 0 = phía mũi chân); dưới mắt cá thì kéo thẳng vòng ở mắt cá xuống, gót không làm phình tất
        q=np.linspace(0,2*np.pi,N,endpoint=False); dr=np.cos(q)[:,None]*e1+np.sin(q)[:,None]*e2; o=an+D*((max(z,zm)-an[2])/D[2])
        for _ in range(3): hit,ir,_=B.m.ray.intersects_location(np.repeat(o[None],N,0),dr,multiple_hits=False); R=np.full(N,np.nan); R[ir]=np.linalg.norm(hit-o,axis=1); R=np.where(np.isnan(R),np.nanmedian(R),R); X_=o+dr*R[:,None]; o=o+(X_.mean(0)-o)
        R=np.linalg.norm(X_-o,axis=1); dr=(X_-o)/R[:,None]; return o+D*((min(z,zm)-zm)/D[2]),dr,R
    zc=an[2]+.004; F=[]
    luoi_([(lambda o,dr,R:o+dr*(R+.0034)[:,None])(*vong_(z,32)) for z in np.linspace(zc-.036,zc+.020,6)],5) # khúc dưới đi liền với giày, khúc trên co giãn theo cổ chân
    for z in np.linspace(zc+.010,an[2]+.074,9): o,dr,R=vong_(z,32); F.append(o+dr*(R+.0030)[:,None])
    F.append(F[-1]+D*.0026+(F[-1]-F[-1].mean(0))*.02); F.append(F[-1]+(F[-1].mean(0)-F[-1])*.06); luoi_(F,4)
    # cổ giày: gót cao, hai bên thấp, lưỡi gà cao; ôm ngoài tất 4 mm
    al=np.pi-2*np.pi*np.arange(K)/K; o,dr,R=vong_(zc,96); go=np.unwrap(np.arctan2(dr@e2,dr@e1)); ro=interp(al%(2*np.pi),np.r_[go,go[:1]+2*np.pi],np.r_[R,R[:1]],period=2*np.pi)+.0068; ben_=np.sign(Y[K//4,1]-Y[0,1])*s*0+np.sign(((Y[K//4]-Y[0])@[0,1])); CO=o+np.cos(al)[:,None]*e1*ro[:,None]+ben_*np.sin(al)[:,None]*e2*ro[:,None]; tr_,sau=np.clip(np.cos(al),0,1)**2,np.clip(-np.cos(al),0,1)**2; CO[:,2]=zc-.012+.030*tr_+.020*sau; CO+=e1*(.014*tr_)[:,None]*[1,1,0]
    # thân: từ mép đế, dựng gần đứng rồi lượn vào cổ giày
    A0=w3(Y-no*.0012,HS+veo-.003); cao=.036-.012*np.clip((tt-.55)/.45,0,1)+.016*np.clip((.3-tt)/.3,0,1); C1=A0+np.c_[np.zeros((K,2)),cao]; C1[:,:2]+=(no[:,:1]*f+no[:,1:]*r)*.0018; v=np.linspace(0,1,15)[:,None,None]; G=(1-v)**2*A0+2*v*(1-v)*C1+v*v*CO; luoi_(G,0)
    NN=np.cross(np.roll(G,-1,1)-np.roll(G,1,1),np.gradient(G,axis=0)); NN/=np.linalg.norm(NN,axis=2,keepdims=True)+1e-9; NN*=np.sign((NN*(G-G.mean((0,1)))).sum())
    up=np.array([0,0,1.]); ngang=CO-CO.mean(0); ngang[:,2]=0; ngang/=np.linalg.norm(ngang,axis=1,keepdims=True); ong(CO,ngang,up,.0040,.0052,2,True)
    # miếng gót xanh và bốn thanh dây vắt ngang mu
    k0=np.arange(-8,9)%K; iv=np.arange(3,14); luoi_(G[iv][:,k0]+NN[iv][:,k0]*(.0014*np.sqrt(np.clip(1-(np.linspace(-1,1,17))**6,0,1)))[None,:,None],2,False)
    for q in (.50,.62,.74,.86):
        i=q*14; i0=int(i); g=G[i0]*(1-i+i0)+G[i0+1]*(i-i0); nn=NN[i0]; kk=np.arange(K//2-14,K//2+15); L=g[kk]; dd=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; dd-=dd[14]; xs=np.linspace(-.021,.021,13); R=np.stack([interp(xs,dd,L[:,j]) for j in range(3)],1); N1=np.stack([interp(xs,dd,nn[kk][:,j]) for j in range(3)],1); N1/=np.linalg.norm(N1,axis=1,keepdims=True); ta=np.gradient(R,axis=0); ta/=np.linalg.norm(ta,axis=1,keepdims=True); N2=np.cross(ta,N1); ong(R+N1*(.0016-.0030*(np.abs(xs)/.021)**6)[:,None],N2,N1,.0040,.0023,3,False)
    return parts
if __name__=='__main__':
    for sx in sys.argv[1:] or ('nam','nu'):
        B=Than(sx); O={}
        if sx=='nam': X,Y,Tq=quan_nam(B); np.savez(S+'bl/quan_nam0.npz',X=X,Y=Y,T=Tq,BV=B.V,BT=B.T)
        else:
            f=ao_nu(B); X,Y,T,ls=bo(B,f,.0030,10); O.update(aoX=X,aoY=Y,aoT=T); print('áo',X.shape,[len(l) for l in ls])
            x,y,z=B.V.T; H=B.H; tren=(.612+.004*st(.02,-.05,y))*H-z; gau=z-(.385*H+.010*H*st(.05,.17,np.abs(x))); f=np.where(B.w['tay']>.35,-.05,np.minimum(tren,gau)); X,Y,T,ls=bo(B,f,.0026,8); O.update(quX=X,quY=Y,quT=T); print('quần nữ',X.shape,[len(l) for l in ls])
        k=0
        for ben in 'LR':
            for V,T,v in giay(B,ben): O[f'g{k}V'],O[f'g{k}T'],O[f'g{k}v']=V,T,v; k+=1
        O['ng']=k; np.savez(S+f'bl/do_{sx}.npz',**O); print(sx,'giày',k,'mảnh',sum(len(O[f'g{i}V']) for i in range(k)),'đỉnh')
