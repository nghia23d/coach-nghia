# Mô hình tuyến tính ở tư thế đứng: V = V0 + Σ b_i·D_i (20 thành phần thân) + Σ s_k·E_k (độ dài, bề rộng xương). Đơn vị cm. Kèm các vòng đo
import numpy as np,torch,os; from tuthe import chay,q,giai,F,nen
XUONG=['scale_spine_length','scale_neck_length','scale_shoulder_width','scale_uparms','scale_lowarms','scale_hip_width','scale_hip_height','scale_uplegs','scale_lowlegs']
def dung(dang=15.,**k):
    p,_,_=giai(dang=dang,**k); p=p.detach()
    with torch.no_grad():
        V0,s0=chay(p); V0=V0[0].numpy().astype(float); s0=s0[0].numpy(); D=[]; J=[s0[:,:3]]
        for i in range(45): b=torch.zeros(1,45); b[0,i]=1; D.append(chay(p,b)[0][0].numpy()-V0)
        E=[];JE=[]
        for n in XUONG:
            a=p.clone();a[0,q[n]]=.1; c=p.clone(); c[0,q[n]]=-.1; va,sa=chay(a); vc,sc=chay(c); E.append((va-vc)[0].numpy()/.2); JE.append((sa-sc)[0].numpy()[:,:3]/.2)
    return dict(p=p.numpy(),V0=V0,D=np.array(D),E=np.array(E),J0=s0[:,:3],JE=np.array(JE),F=F)
def cat(V,F,o,n,gan=None):
    "vòng cắt bởi mặt phẳng qua o, pháp tuyến n: (a,b,t), lấy vòng kín gần điểm gan (mặc định o) nhất"
    o=np.array(o,float); n=np.array(n,float); n/=np.linalg.norm(n); h=(V-o)@n; T=F[(h[F].min(1)<0)&(h[F].max(1)>=0)]; nb={}; P={}
    for t in T:
        z=[]
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):
            if (h[a]<0)!=(h[b]<0): k=(int(min(a,b)),int(max(a,b))); P[k]=h[k[0]]/(h[k[0]]-h[k[1]]); z.append(k)
        if len(z)==2: nb.setdefault(z[0],[]).append(z[1]); nb.setdefault(z[1],[]).append(z[0])
    con=set(nb); best=None; g=o if gan is None else np.array(gan,float)
    while con:
        x=con.pop(); L=[x]
        while True:
            y=[w for w in nb[x] if w in con]
            if not y: break
            x=y[0]; con.discard(x); L.append(x)
        pts=np.array([V[a]*(1-P[(a,b)])+V[b]*P[(a,b)] for a,b in L]); d=np.linalg.norm(pts.mean(0)-g)
        if len(L)>10 and(best is None or d<best[0]): best=(d,L)
    L=best[1]; return np.array([a for a,_ in L]),np.array([b for _,b in L]),np.array([P[k] for k in L])
K=72; GOC=np.arange(K)*2*np.pi/K; U=np.stack([np.cos(GOC),np.sin(GOC)],1)
def nenmp(n): n=np.array(n,float); n/=np.linalg.norm(n); u=np.array([1.,0,0]) if abs(n[0])<.9 else np.array([0,1.,0]); u-=n*(u@n); u/=np.linalg.norm(u); return np.stack([u,np.cross(n,u)])
def vong(P,B): "chu vi thước dây (bao lồi) theo công thức Cauchy: P (...,số điểm,3), B (2,3)"; q2=P@B.T; h=(q2@U.T).max(-2); return h.sum(-1)*2*np.pi/K*(1+(np.pi/K)**2/6*0)
if __name__=='__main__': np.savez('mh15.npz',**dung(dang=15.5,chan=8.6,mui=12.))
