# người gốc của Blender Studio, giữ nguyên hình: chỉ xếp lại đỉnh cho phần thân đứng trước, phần đầu (trên vòng cổ) đứng sau → V,F(quad), nb = số đỉnh thân, mat = hai mắt
import numpy as np
from vong import Z,canh,vongqua
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
V_CO=9320
def duoi(F,V,L):
    "đỉnh nằm dưới vòng cạnh L (gồm cả vòng)"
    S=set(zip(L,L[1:]+L[:1]))|set(zip(L[1:]+L[:1],L)); r,c=[],[]
    for (a,b),f in canh(F).items():
        if (a,b) not in S and len(f)==2: r.append(f[0]); c.append(f[1])
    n,lab=connected_components(sp.coo_matrix((np.ones(len(r)),(r,c)),(len(F),len(F))),False); to=np.argsort(np.bincount(lab))[-2:]; z=[V[F[lab==k]].reshape(-1,3)[:,2].mean() for k in to]; return np.isin(np.arange(len(V)),F[lab==to[int(np.argmin(z))]])
def vongL1(F0,V0,L0,F1,V1): return vongqua(F1,V1,L0[0],V0[L0[1]]-V0[L0[0]])[0] # vòng mức 1 ứng với vòng mức 0: đi lại từ cùng đỉnh gốc
def ghep(sx):
    V0,F0=Z[sx+'_realistic_V'],Z[sx+'_realistic_F']; V,F=Z[sx+'_V1'].astype(float),Z[sx+'_F1']; L=vongL1(F0,V0,vongqua(F0,V0,V_CO,np.array([1.,0,0]))[0],F,V); th=duoi(F,V,L); ub,uh=np.where(th)[0],np.where(~th)[0]; u=np.r_[ub,uh]; m=np.empty(len(V),int); m[u]=np.arange(len(u))
    return dict(V=V[u],F=m[F],nb=len(ub),ub=ub,uh=uh,mat=[Z[f'{sx}_realistic_{k}'].astype(float) for k in 'LR'],eF=Z[f'{sx}_realistic_eF'])
