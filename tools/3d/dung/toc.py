# tóc, chân mày, lông mi dựng bằng lọn 3D (không dùng ảnh): nam vuốt ngược hai bên ngắn, nữ buộc đuôi ngựa
import sys
import numpy as np, trimesh; from ghep import ghep,Z; from vong import S; from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter
rad=np.radians; R_=np.random.default_rng(7)
def huong(a,b): a,b=rad(np.asarray(a,float)),rad(np.asarray(b,float)); return np.stack([np.sin(a)*np.cos(b),-np.cos(a)*np.cos(b),np.sin(b)],-1)
def goc(d): d=d/np.linalg.norm(d,axis=-1,keepdims=True); return np.degrees(np.arctan2(d[...,0],-d[...,1])),np.degrees(np.arcsin(np.clip(d[...,2],-1,1)))
def cauhoa(p,q,t): # slerp
    w=np.arccos(np.clip(p@q,-1,1)); t=np.asarray(t)[:,None]; return (np.sin((1-t)*w)*p+np.sin(t*w)*q)/max(np.sin(w),1e-6)
class So: # hộp sọ: bán kính theo hướng nhìn từ tâm, bỏ tai
    def __init__(s,g,C,tai=None):
        F=g['F']; T=np.vstack([F[:,:3],F[F[:,3]>=0][:,[0,2,3]]]); m=trimesh.Trimesh(g['V'],T,process=False); s.C=np.array(C)
        A,B_=np.meshgrid(np.arange(-180,180,2),np.arange(-60,91,2)); d=huong(A,B_).reshape(-1,3); hit,ir,_=m.ray.intersects_location(np.repeat(s.C[None],len(d),0),d,multiple_hits=True); r=np.full(len(d),np.nan); D=np.linalg.norm(hit-s.C,axis=1)
        for i,x in zip(ir,D):
            if not x>.16: r[i]=np.nanmax([r[i],x]) if tai is None else np.nanmin([r[i],x])
        r=r.reshape(A.shape); a,b=A,B_; e=(np.abs(np.abs(a)-tai[0])<tai[1])&(b>tai[2])&(b<tai[3]) if tai else np.zeros_like(a,bool); r[e]=np.nan
        for _ in range(60): # lấp chỗ thiếu (tai) bằng trung bình quanh
            n=np.isnan(r); 
            if not n.any(): break
            q=np.pad(r,((1,1),(0,0)),'edge'); q=np.stack([q[:-2],q[2:],np.roll(r,1,1),np.roll(r,-1,1)]); r=np.where(n,np.nanmean(q,0),r)
        s.r=gaussian_filter(r,1.,mode=('nearest','wrap'))
    def __call__(s,d,nang=0.):
        a,b=goc(d); i=np.clip((b+60)/2,0,s.r.shape[0]-1.001); j=((a+180)/2)%180; i0,j0=i.astype(int),j.astype(int)%180; fi,fj=i-i0,j-j.astype(int); j1=(j0+1)%180
        r=(s.r[i0,j0]*(1-fj)+s.r[i0,j1]*fj)*(1-fi)+(s.r[i0+1,j0]*(1-fj)+s.r[i0+1,j1]*fj)*fi; d=d/np.linalg.norm(d,axis=-1,keepdims=True); return s.C+d*(r+nang)[...,None]
class Luoi:
    def __init__(s): s.V,s.F,s.t,s.n=[],[],[],0
    def lon(s,P,N,w,h,k=10,ranh=3,sau=.12,pha=0.,lech=0.):
        "một lọn tóc: ống dẹt quét theo đường P, pháp tuyến N, bề rộng w(t), dày h(t); ranh = số rãnh sợi"
        n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; N=N-(N*T).sum(1,keepdims=True)*T; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; S=np.cross(T,N); th=np.linspace(0,2*np.pi,k,endpoint=False)
        c,q=np.cos(th),np.sin(th); g=1+sau*np.cos(ranh*2*th+pha)*(q>-.2); x=np.sign(c)*np.abs(c)**.9*g; y=np.where(q>0,q**.8,-.45*np.abs(q))*g
        V=P[:,None]+S[:,None]*(x[None,:,None]*w[:,None,None]/2)+N[:,None]*((y[None,:]*h[:,None]+lech*x[None,:]*h[:,None])[...,None]); i=np.arange(n-1)[:,None]*k+np.arange(k); j=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k
        F=np.stack([i,j,j+k,i+k],-1).reshape(-1,4)+s.n; V=V.reshape(-1,3); s.V.append(V); s.F.append(F); s.t.append(np.repeat(np.linspace(0,1,n),k)); s.n+=len(V)
        a=len(V); s.V.append(np.stack([P[0],P[-1]])); s.t.append(np.array([0,1.])); b=s.n; o=s.n-a; s.n+=2
        s.F.append(np.stack([np.full(k,b),o+(np.arange(k)+1)%k,o+np.arange(k),np.full(k,-1)],-1)); e=o+(n-1)*k; s.F.append(np.stack([np.full(k,b+1),e+np.arange(k),e+(np.arange(k)+1)%k,np.full(k,-1)],-1))
    def luoi(s,G,dong=True): # lưới chữ nhật G[i,j,3], vòng kín theo j
        n,k=G.shape[:2]; i=np.arange(n-1)[:,None]*k+np.arange(k); j=np.arange(n-1)[:,None]*k+(np.arange(k)+1)%k; s.F.append(np.stack([i,j,j+k,i+k],-1).reshape(-1,4)+s.n); s.V.append(G.reshape(-1,3)); s.t.append(np.repeat(np.linspace(0,1,n),k)); s.n+=n*k
    def xong(s): return np.vstack(s.V),np.vstack(s.F),np.concatenate(s.t)
def muot(t): t=np.clip(t,0,1); return t*t*(3-2*t)
VIEN={'nam':([0,18,36,50,62,71,78,86,94,104,116,132,150,180],[36,37,40,38,26,6,-12,-17,-9,-7,-9,-20,-32,-36]),
      'nu':([0,20,40,56,68,78,90,104,118,134,155,180],[38,38,35,28,16,4,6,10,0,-18,-30,-32])}
def vien(sx):
    a,b=VIEN[sx]; f=PchipInterpolator(a,b); return lambda x:f(np.abs((np.asarray(x,float)+180)%360-180))
def toc_nam(so):
    L=Luoi(); h=vien('nam'); al=np.arange(0,360,3.); nb=16
    # mũ tóc ngắn ôm đầu
    G=[]
    for i in range(nb):
        t=i/(nb-1); b=h(al)+(89.5-h(al))*t; day=.0006+.0042*muot((b-h(al))/14)+.006*muot((b-34)/25); day=day*(1+.10*np.sin(rad(al)*46+i*1.7)*(b<50)); G.append(so(huong(al,b),day))
    L.luoi(np.array(G)[:,::-1]); G=[]
    # lọn vuốt ngược: hàng trước nhô cao, ngả dần về đỉnh; lệch nhẹ sang phải
    def diem(u,v): # u ngang (độ), v từ chân tóc trước ra sau (độ)
        b0=33+v; x=np.sin(rad(u)); y=-np.cos(rad(u))*np.cos(rad(b0)); z=np.cos(rad(u))*np.sin(rad(b0)); return np.stack([x,y,z],-1)
    hang=[(96,10,28,.007,.002,14),(86,12,32,.009,.003,14),(76,13,34,.011,.003,15),(66,14,36,.012,.004,15),(56,15,36,.014,.005,15),(46,16,38,.017,.006,15),(37,16,38,.020,.008,15),(28,16,40,.023,.011,14),(19,16,42,.026,.014,14),(11,15,42,.029,.017,13),(7,15,44,.031,.020,13),(4,14,42,.032,.022,13),(2,12,36,.027,.020,12)]
    for v0,n,dai,cao,dau,rong in hang:
        U=np.linspace(-47,47,n)+R_.normal(0,2.4,n)
        for u in U:
            e=np.cos(rad(u*1.35)); d=dai*R_.uniform(.85,1.15); t=np.linspace(0,1,14); drift=R_.normal(25,7)+u*.06; vv=v0+R_.normal(0,3. if v0<12 else 2.4)+d*t**1.05+(np.abs(u)/46)**2*6; uu=u+drift*t**1.4; D=diem(uu,vv)
            c=cao*(.35+.65*e)*R_.uniform(.84,1.16)*(1-.20*np.sin(rad(u*1.4))); dd=dau*(.5+.5*e); l=-.0030+.0050*np.minimum(t*7,1)+c*np.sin(np.pi*np.clip(t*.98,0,1)**.62)*.9+dd*t; P=so(D,l); N=D
            w=rong*1e-3*R_.uniform(.85,1.2)*np.interp(t,[0,.10,.5,.8,1],[.22,.72,1,.60,.04]); hh=.0066*np.interp(t,[0,.2,.6,1],[.06,1,.9,.06]); L.lon(P,N,w,hh,k=10,ranh=2,sau=.10,pha=R_.uniform(0,6),lech=R_.normal(0,.25))
    return L.xong()
def toc_nu(so,g):
    L=Luoi(); h=vien('nu'); al=np.arange(0,360,3.); G=[]; nb=16
    for i in range(nb): t=i/(nb-1); b=h(al)+(89.5-h(al))*t; G.append(so(huong(al,b),.0006+.005*muot((b-h(al))/12)))
    L.luoi(np.array(G)[:,::-1]); T=huong(180,34.); buoc=so(T,.016)
    A=np.arange(-180,180,6.5)
    for lop,(db,na) in enumerate(((0,0),(13,.0025))):
        for a in A+lop*3.2+R_.normal(0,.8,len(A)):
            b=float(h(a))+db; p=huong(a,b); 
            if p@T>.96: continue
            t=np.linspace(0,1,18); D=cauhoa(p,T,t); ang=np.degrees(np.arccos(np.clip(p@T,-1,1))); vom=.004+.0085*np.sin(np.pi*t**.8)*(.5+.5*min(1,ang/90)); l=.0012+na+vom*(muot(t/.12))+.006*t**6; P=so(D,l); N=D.copy()
            w=np.interp(t,[0,.1,.45,.85,1],[.010,.0155,.0175,.010,.006])*R_.uniform(.92,1.15); L.lon(P,N,w,.0062*np.interp(t,[0,.12,.8,1],[.25,1,1,.8]),k=12,ranh=3,sau=.12,pha=R_.uniform(0,6),lech=R_.normal(0,.12))
    # đuôi ngựa
    y=np.array([0,1.,0]); 
    for i in range(34):
        r=np.sqrt((i+.5)/34); f=i*2.39996; ox,oz=r*np.cos(f),r*np.sin(f); t=np.linspace(0,1,22); dai=.30*R_.uniform(.82,1.08)*(1-.12*r)
        y_=.052*np.sin(np.minimum(t*1.9,1)*np.pi/2)-.018*t**2+.012*np.sin(t*6.); z_=.016*np.sin(np.minimum(t*4,1)*np.pi)-dai*np.maximum(t-.08,0)**1.12*1.08; bung=np.interp(t,[0,.1,.3,.6,1],[.0065,.014,.026,.024,.010])
        P=buoc+np.stack([ox*bung*1.05+.006*np.sin(t*5+f)*t,y_+oz*bung*.8,z_+oz*bung*.35],-1); C=buoc+np.stack([0*t,y_,z_],-1); N=P-C+1e-4*np.array([0,1,0]); N/=np.linalg.norm(N,axis=1,keepdims=True)
        L.lon(P,N,.0145*np.interp(t,[0,.1,.5,.85,1],[.45,.8,1,.6,.05])*R_.uniform(.85,1.2),.008*np.interp(t,[0,.1,.6,1],[.6,1,.9,.08]),k=10,ranh=3,sau=.12,pha=R_.uniform(0,6))
    # tóc mai hai bên mặt
    for s in(-1,1):
        for j,(a0,a1,b1,ra) in enumerate(((16,63,-34,.012),(22,68,-22,.010),(12,56,-10,.013))):
            t=np.linspace(0,1,20); a=a0+(a1-a0)*muot(t**.8); b=float(h(a0))+4+(b1-float(h(a0))-4)*t**1.25; D=huong(s*a,b); P=so(D,.004+ra*np.sin(np.pi*t**.7)**.8+.004*t); L.lon(P,D,.011*np.interp(t,[0,.15,.6,1],[.5,1,.8,.05]),.0055*np.interp(t,[0,.2,.7,1],[.6,1,.8,.08]),k=10,ranh=3,sau=.1)
    V,F,tt=L.xong(); th=np.linspace(0,2*np.pi,28,endpoint=False); ph=np.linspace(0,2*np.pi,10,endpoint=False); ax=T/np.linalg.norm(T); s1=np.array([1.,0,0]); s2=np.cross(ax,s1); C=so(T,.013)
    D=(np.cos(th)[:,None]*s1+np.sin(th)[:,None]*s2); V2=(C+D[:,None]*(.0115+.0045*np.cos(ph))[None,:,None]+ax*(.0045*np.sin(ph))[None,:,None]).reshape(-1,3); i=np.arange(28)[:,None]*10+np.arange(10); j=((np.arange(28)+1)%28)[:,None]*10+np.arange(10); i2=np.arange(28)[:,None]*10+(np.arange(10)+1)%10; j2=((np.arange(28)+1)%28)[:,None]*10+(np.arange(10)+1)%10; day=(V2,np.stack([i,j,j2,i2],-1).reshape(-1,4))
    return (V,F,tt),day
def may_(g,sx,so):
    "chân mày (lọn dẹt trên gờ mày) và viền mi trên (chạy theo mép mí thật, nữ có đuôi mi)"
    from scipy.ndimage import gaussian_filter1d as gf
    F=g['F']; T=np.vstack([F[:,:3],F[F[:,3]>=0][:,[0,2,3]]]); m=trimesh.Trimesh(g['V'],T,process=False); L=Luoi(); e=g['mat'][0].mean(0); r=np.ptp(g['mat'][0][:,0])/2; nam=sx=='nam'
    for s in(-1,1):
        t=np.linspace(0,1,16); x=(abs(e[0])-(.86 if nam else .66)*r)+t*((2.05 if nam else 1.66)*r); z=e[2]+(1.13*r+.19*r*np.sin(np.pi*np.minimum(t*.82,1)**1.1)-.16*r*t if nam else 1.16*r+.24*r*np.sin(np.pi*np.minimum(t*.80,1)**1.15)-.24*r*t); O=np.stack([s*x,np.full(16,-.4),z],-1); hit,i,ti=m.ray.intersects_location(O,np.repeat([[0,1.,0]],16,0),multiple_hits=False); P=np.zeros((16,3)); N=np.zeros((16,3)); P[i]=hit; N[i]=m.face_normals[ti]
        P[:,1]=gf(P[:,1],1.2); N=gf(N,1.5,axis=0); w=(.0118 if nam else .0058)*np.interp(t,[0,.1,.45,.8,1],[.6,.95,1,.6,.08]); L.lon(P+N*.0004,N,w,(.0024 if nam else .0017)*np.interp(t,[0,.12,.7,1],[.5,1,.8,.1]),k=10,ranh=3,sau=.08)
    nmay=L.n
    for q in g['mat']:
        c=q.mean(0); R=np.ptp(q,0)[2]/2; s=np.sign(c[0]); X=np.linspace(-.99,.99,56)*R; Zz=np.linspace(-.95,.95,120)*R; A,B_=np.meshgrid(X,Zz); O=np.stack([c[0]+A.ravel(),np.full(A.size,-.4),c[2]+B_.ravel()],-1); hit,i,_=m.ray.intersects_location(O,np.repeat([[0,1.,0]],len(O),0),multiple_hits=False); yh=np.full(A.size,9.); yh[i]=hit[:,1]; yh=yh.reshape(A.shape)
        eF=g['eF']; me=trimesh.Trimesh(q,np.vstack([eF[:,:3],eF[eF[:,3]>=0][:,[0,2,3]]]),process=False); h2,i2,_=me.ray.intersects_location(O,np.repeat([[0,1.,0]],len(O),0),multiple_hits=False); ye=np.full(A.size,9.); ye[i2]=h2[:,1]; ye=ye.reshape(A.shape); hien=(ye<yh)&(ye<8); P=[]
        for j in range(len(X)):
            k=np.where(hien[30:90,j])[0]+30 # mí trên = chỗ đầu tiên bị che khi đi từ giữa mắt lên
            if len(k)<3: continue
            k=int(k[0]); k+=int(np.argmin(np.r_[hien[k:,j],False]))
            if k<len(Zz) and yh[k,j]<8: P.append([c[0]+X[j],yh[k,j],c[2]+Zz[k]])
        P=np.array(P); P=P[np.argsort(P[:,0]*s)]; P=np.stack([gf(P[:,k],2.) for k in range(3)],1); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,1,22); P=np.stack([np.interp(t*d[-1],d,P[:,k]) for k in range(3)],1)
        if not nam: # đuôi mi: kéo dài ra ngoài, hơi hất lên
            v=P[-1]-P[-4]; v/=np.linalg.norm(v); ex=[P[-1]+(v*[1,1,.25]+np.array([0,.15,.42]))*.0052*k for k in(.5,1.)]; P=np.vstack([P,ex]); 
        n=len(P); t=np.linspace(0,1,n); N=np.repeat([[0,-1.,.35]],n,0); w=(.0021 if nam else .0034)*np.interp(t,[0,.2,.7,.92,1],[.35,.8,1,.8,.1]); L.lon(P+[0,-.0007,.0003],N,w,(.0011 if nam else .0017)*np.interp(t,[0,.2,.9,1],[.5,1,.9,.2]),k=8,ranh=1,sau=0)
        if not nam:
            for f_,dai in((.62,.0046),(.76,.0058),(.88,.0066)): # ba sợi mi cong ở nửa ngoài
                k=int(f_*(n-3)); q0=P[k]; u=np.linspace(0,1,7)[:,None]; h=np.array([s*.55,-.75,.45]); h/=np.linalg.norm(h); Q=q0+h*dai*u+np.array([0,.0,.0028])*u**2; L.lon(Q,np.repeat([[0,.3,1.]],7,0),.0016*np.linspace(1,.12,7),.0009*np.linspace(1,.15,7),k=6,ranh=1,sau=0)
    return (*L.xong(),nmay)
if __name__=='__main__':
    for sx in('nam','nu'):
        g=ghep(sx,s=.86 if sx=='nam' else .9); C=(0,-.038,1.626) if sx=='nam' else (0,-.038,1.560); so=So(g,C,tai=(98,24,-40,22)); O={}
        if sx=='nam': O['V'],O['F'],O['t']=toc_nam(so)
        else: (O['V'],O['F'],O['t']),(O['dV'],O['dF'])=toc_nu(so,g)
        O['mV'],O['mF'],_,O['nmay']=may_(g,sx,so); np.savez(S+f'bl/toc_{sx}.npz',**O); print(sx,'tóc',O['V'].shape,O['F'].shape,'mày',O['mV'].shape)
