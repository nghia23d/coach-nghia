# hàm lưới dùng chung: pháp tuyến, ma trận kề, đường biên, chia nhỏ, bóng khe kẽ
import numpy as np,scipy.sparse as sp
def npha(V,T): f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V); [np.add.at(N,T[:,k],f) for k in range(3)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def ke(F,n): # ma trận kề
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)).tocsr(); A=((A+A.T)>0).astype(float); return sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
def vien(F): # cạnh biên có hướng của một mảng mặt
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); k={(a,b) for a,b in E.tolist()}; return np.array([(a,b) for a,b in E.tolist() if (b,a) not in k],int).reshape(-1,2)
def dothi(f,Y): E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); d=np.linalg.norm(Y[E[:,0]]-Y[E[:,1]],axis=1); G=sp.coo_matrix((d,(E[:,0],E[:,1])),shape=(len(Y),len(Y))).tocsr(); return G.maximum(G.T)
def chekhuat(V,F,N,lech=.15,tia=192):
    "bóng khe kẽ mỗi đỉnh (V, N): phần bầu trời nhìn thấy. F: các mặt được tính là che; lech: điểm bắn tia cách mặt bao nhiêu cm"
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector; R=RayMeshIntersector(trimesh.Trimesh(V,F,process=False)); n=len(V); s=np.zeros(n)
    i=np.arange(tia)+.5; r=np.sqrt(i/tia); a=np.pi*(1+5**.5)*i; L=np.stack([r*np.cos(a),r*np.sin(a),np.sqrt(1-r*r)],1); u=np.where(abs(N[:,:1])<.9,[[1.,0,0]],[[0,1.,0]]); u-=N*(u*N).sum(1,keepdims=True); u/=np.linalg.norm(u,axis=1,keepdims=True); v=np.cross(N,u)
    for t in range(tia): d=u*L[t,0]+v*L[t,1]+N*L[t,2]; s+=~R.intersects_any(V+N*lech,d)
    return s/tia
def chia(V,F,N,phu,nguong=1.15,al=.75):
    "chia nhỏ các cạnh dài, trung điểm cong theo pháp tuyến (Phong tessellation); cạnh biên giữ nguyên để không hở. phu: các mảng đi kèm (nội suy)"
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); U,i,c=np.unique(E,axis=0,return_inverse=True,return_counts=True); i=i.ravel(); d=np.linalg.norm(V[U[:,0]]-V[U[:,1]],axis=1); tach=(d>nguong)&(c>1); so=np.full(len(U),-1); so[tach]=len(V)+np.arange(tach.sum()); a,b=U[tach].T; m=(V[a]+V[b])/2; g=lambda p,n:((m-p)*n).sum(1,keepdims=True)*n; m=m-al*.5*(g(V[a],N[a])+g(V[b],N[b])); nm=N[a]+N[b]; nm/=np.linalg.norm(nm,axis=1,keepdims=True)
    q=so[i].reshape(3,-1).T; R=[]
    for (x,y,z),(p,r,s) in zip(F.tolist(),q.tolist()): # p: xy, r: yz, s: zx
        k=(p>=0)+(r>=0)+(s>=0)
        if k==0: R.append((x,y,z)); continue
        if k==3: R+=[(x,p,s),(p,y,r),(s,r,z),(p,r,s)]; continue
        while not(p>=0 and(k==1 or r>=0)): x,y,z,p,r,s=y,z,x,r,s,p
        R+=[(x,p,z),(p,y,z)] if k==1 else [(p,y,r),(x,p,r),(x,r,z)]
    return np.r_[V,m],np.array(R),np.r_[N,nm],[np.concatenate([w,(w[a]+w[b])/2]) if w.dtype.kind=='f' else np.concatenate([w,w[a]]) for w in phu]
def han(V,F): # hàn các đỉnh trùng vị trí (đường nối uv)
    u,i=np.unique(np.round(V,5),axis=0,return_inverse=True); return u,i.ravel()[F],i.ravel()
