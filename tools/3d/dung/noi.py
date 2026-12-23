# Khối cơ của nhân vật nằm trong bản đồ pháp tuyến 2048 (tạc rất kỹ). Lọc bỏ nét mảnh (gân, thớ), giữ khối lớn rồi dùng ba cách: vân nổi mới, bóng khe giữa các khối, và độ cao thật (cm) cho từng đỉnh lưới
import cv2,numpy as np,scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; from scipy.sparse.linalg import spsolve; from docq import Q,nguoi
R=1024
def dao(uv,F): # số hiệu mảnh uv trên từng điểm ảnh, đã nới ra ngoài mép 6 điểm
    n=len(uv); g=cc(sp.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(n,n)),False)[1]; m=np.zeros((R,R),np.int32)
    for f in F: cv2.fillConvexPoly(m,np.round(uv[f]*R).astype(np.int32),int(g[f[0]])+1)
    return m
def ve(uv,F,w): # vẽ một đại lượng theo đỉnh lên ảnh da
    m=np.zeros((R,R),np.float32)
    for f,c in zip(F,w[F].mean(1)):
        if c>.01: cv2.fillConvexPoly(m,np.round(uv[f]*R).astype(np.int32),float(c))
    return cv2.GaussianBlur(m,(0,0),4)
def doc(sx,tay=5.,nguc=11.,bung=2.,lung=3.2,chan=8.):
    "độ dốc (sang phải, xuống dưới) đã lọc nét mảnh (số càng lớn càng mượt), bản gốc, số hiệu mảnh, lưới"
    a=cv2.resize(cv2.imread(Q+f"Base Characters/Godot - UE/T_Superhero_{'Male' if sx=='nam' else 'Female'}_Normal.png").astype(np.float32),(R,R),interpolation=cv2.INTER_AREA)/127.5-1; z=np.maximum(a[...,0],.25); S=np.stack([-a[...,2]/z,a[...,1]/z],2); T=nguoi(sx)[0]['than']; d=dao(T['uv'],T['F'])
    X,Y=np.meshgrid(np.arange(R),np.arange(R)); w=(np.exp(-((X-137)/112.)**8-((Y-618)/52.)**6)*(1-np.exp(-((X-137)/11.)**4)) if sx=='nam' else 0*X)[...,None] # ngực nam: bỏ các rãnh chéo trong lòng ngực, khối ngực dựng riêng (conguc)
    V=T['V']; h=V[:,1]/V[:,1].max(); u=lambda t:np.clip(t,0,1); than=u((h-.5)/.03)*u((.85-h)/.03)*u((.19-abs(V[:,0]))/.03); sau=u((.02-V[:,2])/.03); g=lambda q:ve(T['uv'],T['F'],q)[...,None]; l,b,c=g(than*sau),g(than*(1-sau)),g(u((.42-h)/.06)*u((h-.07)/.03)*(abs(V[:,0])<.3)); m=(1/(1+(abs(X-136)/43.)**10))[...,None] if sx=='nam' else 1.; l,b=l*(1-w),b*(1-w) # m: giữa bụng sắc nét, hai bên sườn mượt hơn
    return loc(S,d,tay)*(1-w-l-b-c)+loc(S,d,nguc)*w+loc(S,d,lung)*l*.82+(loc(S,d,bung)*m+loc(S,d,2.6*bung)*(1-m)*.8)*b+loc(S,d,chan)*c,S,d,T
def loc(S,d,s): # làm mờ riêng từng mảnh uv, không lấy lẫn mảnh bên cạnh
    O=np.zeros_like(S); G=lambda x:cv2.GaussianBlur(x,(0,0),s)
    for k in np.unique(d)[1:]: m=(d==k).astype(np.float32); O+=(G(S*m[...,None])/np.maximum(G(m),.02)[...,None])*m[...,None]
    return O
def cao(sx,O,T): # độ cao (cm) ở từng đỉnh: giải bình phương nhỏ nhất trên mặt da nên liền qua đường nối uv
    V,F,uv=T['V']*100,T['F'],T['uv']; _,noi=np.unique(np.round(T['V'],5),axis=0,return_inverse=True); noi=noi.ravel(); e1,e2=V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]; d1,d2=uv[F[:,1]]-uv[F[:,0]],uv[F[:,2]]-uv[F[:,0]]; D=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; ok=abs(D)>1e-12; D=np.where(ok,D,1); U=(e1*d2[:,1:]-e2*d1[:,1:])/D[:,None]; W=(e2*d1[:,:1]-e1*d2[:,:1])/D[:,None]; dv=lambda x:x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-9); N=np.cross(e1,e2); S=np.linalg.norm(N,axis=1)/2; ok&=S>1e-4
    g=0
    for w in((.6,.2,.2),(.2,.6,.2),(.2,.2,.6),(1/3,)*3): q=np.clip((sum(w[k]*uv[F[:,k]] for k in range(3))*R).astype(int),0,R-1); s=O[q[:,1],q[:,0]]; g=g+(dv(U)*s[:,:1]+dv(W)*s[:,1:])/4
    n=noi.max()+1; f=noi[F]; nn=dv(N); B=[np.cross(nn,V[F[:,(k+2)%3]]-V[F[:,(k+1)%3]])/(2*np.maximum(S,1e-4))[:,None] for k in range(3)] # đạo hàm hàm mũ trên tam giác
    ok&=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]); I=[];J=[];X=[];b=np.zeros(n)
    for i in range(3):
        np.add.at(b,f[ok,i],(S*(B[i]*g).sum(1))[ok])
        for j in range(3): I.append(f[ok,i]); J.append(f[ok,j]); X.append((S*(B[i]*B[j]).sum(1))[ok])
    L=sp.coo_matrix((np.concatenate(X),(np.concatenate(I),np.concatenate(J))),shape=(n,n)).tocsr(); dt=np.zeros(n); [np.add.at(dt,f[ok,i],S[ok]/3) for i in range(3)]; return spsolve((L+sp.diags(dt*.012+1e-6)).tocsc(),b),noi
if __name__=='__main__':
    for sx in('nam','nu'):
        O,S,d,T=doc(sx,tay=7.,bung=4.,lung=6.); h,noi=cao(sx,O,T); print(sx,'mảnh',len(np.unique(d))-1,'độ dốc',np.percentile(np.abs(O[d>0]),[50,90,99]).round(3),'cao cm',np.percentile(h,[1,10,50,90,99]).round(2)); np.savez(f'tex/cao-{sx}.npz',h=h)
