# ghép đầu hoạt hình (mức 0) lên thân thật (mức lv) tại vòng cổ → V,F(quad, -1 = tam giác), chỉ số từng phần
import numpy as np, sys
from vong import Z,canh,vongqua
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
V_CO=9320; V_DAU=211
def tach(F,V,L,tren):
    "giữ phần trên / dưới vòng L (gồm cả vòng)"
    E=canh(F); S=set(zip(L,L[1:]+L[:1]))|set(zip(L[1:]+L[:1],L)); r,c=[],[]
    for (a,b),f in E.items():
        if (a,b) not in S and len(f)==2: r.append(f[0]); c.append(f[1])
    n,lab=connected_components(sp.coo_matrix((np.ones(len(r)),(r,c)),(len(F),len(F))),False); fc=np.array([V[[x for x in f if x>=0]].mean(0)[2] for f in F]); m=[(lab==k).sum() for k in range(n)]; big=np.argsort(m)[-2:]
    z=[fc[lab==k].mean() for k in big]; k=big[int(np.argmax(z) if tren else np.argmin(z))]; return F[lab==k]
def thut(F,L):
    u=np.unique(F[F>=0]); m=np.full(F.max()+1,-1); m[u]=np.arange(len(u)); return np.where(F>=0,m[np.maximum(F,0)],-1),u,[int(m[x]) for x in L]
def vongL1(F0,V0,L0,F1,V1):
    "vòng mức 1 ứng với vòng mức 0: đi lại từ cùng đỉnh gốc"
    return vongqua(F1,V1,L0[0],V0[L0[1]]-V0[L0[0]])[0]
def mat_mui(V,e,sx):
    "chỉnh nét mặt cho thanh và thân thiện (đơn vị d = khoảng cách hai mắt, gốc = tâm mắt): mũi gọn, môi mỏng, khoé cười, tai nhỏ, hàm nam rõ / cằm nữ thon"
    d=2*abs(e[0]); V=V.copy(); nam=sx=='nam'; ez=e[2]/d; ey=e[1]/d; g=lambda *q:np.exp(-sum((a/b)**2 for a,b in q)); T=lambda:(V/d).T
    x,y,z=T(); ax=np.abs(x); truoc=1/(1+np.exp((y-(ey+.02))/.06))
    m=g((x,.44),(z-(ez-.40),.25))*truoc; V[:,0]*=1-(.74 if nam else .32)*m*np.clip(1.3-ax/.55,0,1)                                      # cánh mũi hẹp lại
    x,y,z=T(); y0=y[(np.abs(x)<.30)&(np.abs(z-(ez-.40))<.12)].min(); s=g((x,.24),(z-(ez-.42),.20))*truoc; V[:,1]+=(.075 if nam else .06)*d*s   # mũi bớt nhô
    V[:,2]+=(.035 if nam else .05)*d*g((x,.22),(z-(ez-.52),.13))*truoc                                                                      # đầu mũi hơi hếch
    mm=g((x,.60),(z-(ez-.92),.19))*truoc; V[:,2]-=(V[:,2]-(ez-.92)*d)*(.50 if nam else .20)*mm; V[:,1]+=(.165 if nam else .030)*d*mm; V[:,0]*=1-(.17 if nam else .06)*mm   # môi mỏng, bớt đưa ra
    x,y,z=T(); ax=np.abs(x); c=g((ax-(.45 if nam else .36),.15),(z-(ez-.92),.13))*truoc; V[:,2]+=(.255 if nam else .085)*d*c; V[:,0]+=np.sign(x)*(.030 if nam else .010)*d*c; V[:,2]-=.022*d*g((x,.20),(z-(ez-.94),.12))*truoc                          # khoé miệng cười
    V[:,2]+=.020*d*g((ax-.55,.20),(z-(ez-.62),.18))*truoc; V[:,1]-=.018*d*g((ax-.55,.20),(z-(ez-.58),.18))*truoc                             # gò má nhấc theo nụ cười
    if nam: V[:,1]+=(.105*g((x,.42),(z-(ez-1.10),.10))-.035*g((x,.34),(z-(ez-.80),.07)))*d*truoc; V[:,2]-=(V[:,2]-(ez-1.06)*d)*.30*g((x,.40),(z-(ez-1.10),.10))*truoc                                                                              # môi dưới lùi lại, nhìn nghiêng không trề
    if nam: k=g((ax-.62,.30),(z-(ez-1.22),.26)); V[:,0]+=np.sign(x)*.035*d*k; V[:,1]-=.055*d*g((x,.34),(z-(ez-1.56),.17))*truoc              # góc hàm, cằm rõ
    else: k=np.clip((ez-.75-z)/.75,0,1); V[:,0]*=1-.115*k*(ax<1.1); V[:,2]+=.02*d*g((x,.35),(z-(ez-1.45),.2))                               # mặt nữ thon về cằm
    x,y,z=T(); ax=np.abs(x); t=np.clip((ax-1.02)/.10,0,1)*(z<ez+.75)*(z>ez-.95); cx=1.02*d; V[:,0]-=np.sign(x)*(np.abs(V[:,0])-cx)*.42*t; V[:,2]-=(V[:,2]-(ez-.12)*d)*.16*t
    return V
st_=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
MAT_NAM=.84 # mắt nam nhỏ hơn mắt nữ
def nam_hoa(V,e):
    "khuôn mặt nữ → nam: mặt dài hơn, hàm vuông, cằm rõ, má gọn, sống mũi cao, môi mỏng rộng, gờ mày, mắt nhỏ hơn (đơn vị d, gốc = giữa hai mắt)"
    d=2*abs(e[0]); V=(V-[0,e[1],e[2]])/d; g=lambda *q:np.exp(-sum((a/b)**2 for a,b in q)); truoc=st_(.35,-.05,V[:,1])
    for s in(-1,1): # mắt: co quanh tâm mắt, tắt dần ra ngoài
        c=np.array([s*.5,0,0]); r=np.linalg.norm((V-c)*[1,.8,1],axis=1); k=1-(1-MAT_NAM)*st_(.72,.42,r); V=c+(V-c)*k[:,None]
    x,y,z=V.T; ax=np.abs(x); V[:,2]-=.30*st_(-.40,-1.30,z)*st_(1.1,.2,y)                                                  # mặt dài ra phía cằm
    x,y,z=V.T; ax=np.abs(x); V[:,0]+=np.sign(x)*(.135*g((ax-.78,.30),(z+1.16,.32))*st_(.80,.40,y)+.115*g((ax-.30,.20),(z+1.58,.22))*truoc)                # góc hàm, cằm vuông
    x,y,z=V.T; ax=np.abs(x); V[:,1]-=.15*g((x,.40),(z+1.58,.24))*truoc; V[:,1]+=.10*g((ax-.62,.26),(z+.72,.30))*truoc; V[:,0]-=np.sign(x)*.05*g((ax-.88,.24),(z+.60,.28))*truoc # cằm đưa ra, má gọn
    x,y,z=V.T; ax=np.abs(x); V[:,1]-=.095*g((x,.13),(z+.10,.26))*truoc+.06*g((x,.16),(z+.44,.15))*truoc+.075*g((ax-.42,.40),(z-.40,.13))*truoc; V[:,2]-=.10*g((x,.24),(z+.50,.18))*truoc; V[:,0]*=1+.10*g((x,.30),(z+.55,.16))*truoc  # sống mũi, đầu mũi, gờ mày
    zm=-1.05; mm=g((V[:,0],.50),(V[:,2]-zm,.23))*truoc; V[:,1]+=.045*mm+.05*g((V[:,0],.34),(V[:,2]-zm+.17,.10))*truoc; V[:,2]-=(V[:,2]-zm)*.44*mm; V[:,0]*=1+.10*mm                                                       # môi mỏng, rộng
    return V*d+[0,e[1],e[2]]
def ghep(sx,lv=1,s=.86,dz=.014,dy=0.,xoay=0.):
    V0,F0=Z[sx+'_realistic_V'],Z[sx+'_realistic_F']; L=vongqua(F0,V0,V_CO,np.array([1.,0,0]))[0]
    Vb,Fb=(V0,F0) if lv==0 else (Z[f'{sx}_V{lv}'].astype(float),Z[f'{sx}_F{lv}'])
    if lv: L=vongL1(F0,V0,L,Fb,Vb)
    Fb=tach(Fb,Vb,L,False); Fb,ub,Lb=thut(Fb,L); Vb=Vb[ub]
    hs='nu'; s,dz=(.805,.034) if sx=='nam' else (.835,.022); # đầu nhỏ lại cho ra dáng người lớn
    Vh,Fh=Z[hs+'_stylized_V'],Z[hs+'_stylized_F']; Lh=vongqua(Fh,Vh,V_DAU,np.array([1.,0,0]))[0]; Fh=tach(Fh,Vh,Lh,True); Fh,uh,Lh=thut(Fh,Lh); Vh=Vh[uh]; c0=Vh[Lh].mean(0); cb=Vb[Lb].mean(0)
    dat=lambda P:((P-c0)*s)+cb+[0,dy,dz]
    eR=Z[f'{hs}_stylized_R']; Vh=mat_mui(Vh,eR.mean(0),'nu')
    if sx=='nam': Vh=nam_hoa(Vh,eR.mean(0)); eR=eR.mean(0)+(eR-eR.mean(0))*MAT_NAM
    Vh=dat(Vh); mat=[dat(eR*[-1,1,1]),dat(eR)]
    # nối hai vòng: đi theo góc quanh trục cổ
    n=len(Vb); V=np.vstack([Vb,Vh]); goc=lambda P,c:np.arctan2(P[:,1]-c[1],P[:,0]-c[0]); A=np.array(Lb); Bv=np.array(Lh)+n
    def xep(I): g=goc(V[I],V[I].mean(0)); o=np.argsort(g); I,g=I[o],g[o]; return I,g
    A,ga=xep(A); Bv,gb=xep(Bv); T=[]; i=j=0; na,nb=len(A),len(Bv); ga=np.append(ga,ga[0]+2*np.pi); gb=np.append(gb,gb[0]+2*np.pi)
    while i<na or j<nb:
        if j>=nb or(i<na and ga[i+1]<=gb[j+1]): T.append([A[i%na],A[(i+1)%na],Bv[j%nb],-1]); i+=1
        else: T.append([A[i%na],Bv[(j+1)%nb],Bv[j%nb],-1]); j+=1
    F=np.vstack([Fb,np.where(Fh>=0,Fh+n,-1),np.array(T)])
    # làm mượt chỗ nối
    E=np.array(list(canh(F))); N=len(V); G=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N)).tocsr(); deg=np.asarray(G.sum(1)).ravel(); w=np.zeros(N); w[A]=w[Bv]=1
    vong=[w.copy()]; 
    for k in range(4 if lv<2 else 7): w=np.maximum(w,(G@(w>0))>0)*1.; vong.append(w.copy())
    m=sum(vong)/len(vong)
    for k in range(14 if lv<2 else 60): V=V+(.5*m)[:,None]*(G@V/deg[:,None]-V)
    return dict(V=V,F=F,nb=n,ub=ub,uh=uh,mat=mat,eF=Z[hs+'_stylized_eF'],ld=None if False else [True,False],eFS=Z[hs+'_stylized_eFS'],noi=m)
if __name__=='__main__':
    import trimesh
    for sx in('nam','nu'):
        g=ghep(sx); F=g['F']; T=np.vstack([F[:,:3],F[F[:,3]>=0][:,[0,2,3]]]); m=trimesh.Trimesh(g['V'],T,process=False); print(sx,g['V'].shape,F.shape,'thân',g['nb'],'cao',np.ptp(g['V'][:,2]),'hướng mặt đều?',m.is_winding_consistent,'thể tích',m.volume)
