# dáng theo số đo trên nhân vật mới (bản thử bằng Python, sau chuyển sang JS): đo vòng kiểu thước dây (bao lồi lát cắt)
import sys,json
import numpy as np,trimesh; from ghep import ghep; from khop import tg,V_,M as MK,C,MOC,S,wt; from khop_moc import tri,yup; import scipy.sparse as sp; from scipy.spatial import ConvexHull
clamp=lambda v,a,b:min(b,max(a,v)); TV=['waist','hips','bust','neck','upperarm','thigh','calf']; VAO=[('hips','hip'),('waist','waist'),('bust','chest'),('neck','neck'),('upperarm','arm'),('thigh','thigh'),('calf','calf')]
def phan(*dau): "tổng trọng số của các xương có tên bắt đầu bằng …, từng đỉnh MakeHuman"; w=np.zeros(len(V_)); [np.add.at(w,[int(i) for i,_ in L],[v for _,v in L]) for b,L in wt.items() if b.startswith(dau)]; return w[:13380]
def doc(sx):
    g='male' if sx=='nam' else 'female'; n=[MK+f'universal-{g}-young-{m}muscle-{w}weight' for m in('min','average','max') for w in('min','average','max')]; n+=[f'data__targets__measure__measure-{k}-circ-{x}' for k in TV for x in('decr','incr')]; n+=['data__targets__measure__measure-shoulder-dist-decr','data__targets__measure__measure-shoulder-dist-incr']
    n+=['data__targets__stomach__stomach-pregnant-incr','data__targets__neck__neck-double-incr','data__targets__head__head-fat-incr','data__targets__cheek__l-cheek-volume-incr','data__targets__cheek__r-cheek-volume-incr','data__targets__buttocks__buttocks-volume-incr','data__targets__torso__torso-muscle-pectoral-incr','data__targets__torso__torso-muscle-dorsi-incr','data__targets__torso__torso-vshape-incr']+[f'data__targets__armslegs__{c}-{k}-incr' for c in 'lr' for k in('upperarm-shoulder-muscle','upperarm-muscle','upperleg-muscle')]
    R={}
    y=(V_[:13380,1]-V_[:13380,1].min())/np.ptp(V_[:13380,1]); hong=1-np.interp(y,[.40,.47,.60,.68],[0,1,1,0])*np.clip(phan('spine','root','pelvis','upperleg'),0,1) # dáng gầy của MakeHuman xô lệch khoanh hông lên xuống 4 cm: bỏ, để cạp quần nằm ngang
    for x in n: V=np.zeros_like(V_); tg(V,x+'.target',1.); k=x.split('__')[-1].replace(f'universal-{g}-young-',''); R[k]=V[:13380]*.1; R[k][:,1]*=hong if k.endswith('minweight') else 1
    return R
def phong(X,mo,a,b,g,rong,ngoai=0.):
    "mục tiêu tự làm (MakeHuman không có): phồng 30% quanh trục khớp a→khớp b, độ mạnh g(t) dọc trục"
    D=np.zeros_like(X)
    for s in(1,-1):
        h,k=[np.array(mo[n])*[s,1,1] for n in(a,b)]; u=k-h; L=np.linalg.norm(u); u=u/L; y=(X-h)@u; r=X-h-y[:,None]*u; q=np.clip(g(y/L),0,1); D+=.3*r*(q*q*(3-2*q)*(X[:,0]*s>ngoai)*(np.linalg.norm(r,axis=1)<rong))[:,None]
    return D
def than(X,duoi,tren):
    "phồng khoanh thân giữa hai vòng đo (ở đúng hai vòng đó thì không đổi gì), không đụng tay và đùi"
    t=np.clip((X[:,1]-duoi)/(tren-duoi),0,1)
    return .3*(X-[0,0,.03])*[1,0,1]*(np.sin(np.pi*t)**2*np.clip(phan('spine','root','pelvis','breast'),0,1))[:,None]
def vongthem(X,mo): return {'underbust':than(X,mo['eo'],mo['nguc']),'highhip':than(X,mo['mong'],mo['eo']),'midthigh':phong(X,mo,'hip','knee',lambda t:np.minimum((t-.20)/.35,(.97-t)/.42),.17),'forearm':phong(X,mo,'el','wr',lambda t:np.minimum((t+.16)/.36,(.92-t)/.66),.085,.17)}
class Nguoi:
    def __init__(s,sx):
        s.sx=sx; K=np.load(S+f'bl/khop_{sx}.npz'); s.K=K; G=ghep(sx); s.G=G; s.V=yup(G['V']); s.F=G['F']; s.T=tri(s.F); X,F,A3=K['X'],K['F'],K['A3']; m=trimesh.Trimesh(X,F,process=False); p,d,t=m.nearest.on_surface(s.V); b=trimesh.triangles.points_to_barycentric(X[F[t]],p); b=np.clip(b,0,1); b/=b.sum(1,keepdims=True); s.neo=F[t]; s.b=b; print(sx,'neo xa nhất mm',(d.max()*1e3).round(1),'tb',(d.mean()*1e3).round(2))
        n=len(s.V); f=s.F; e=np.vstack([f[:,[0,1]],f[:,[1,2]],np.where(f[:,[3]]>=0,f[:,[2,3]],f[:,[2,0]]),np.where(f[:,[3]]>=0,f[:,[3,0]],f[:,[2,0]])]); A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); A.data[:]=1; s.A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
        s.D={k:s.chuyen(np.einsum('nij,nj->ni',A3,v)) for k,v in doc(sx).items()}; [s.D.update({f'measure-{k}-circ-incr':s.chuyen(d),f'measure-{k}-circ-decr':s.chuyen(-d)}) for k,d in vongthem(X,MOC[sx]).items()]; H=1.684 if sx=='nam' else 1.641; mo=MOC[sx]; sh,el=np.array(mo['sh']),np.array(mo['el']); hp,kn,an=(np.array(mo[k]) for k in('hip','knee','ankle'))
        nam=sx=='nam'; ca=el+(sh-el)*.40; th=hp+(kn-hp)*(.245 if nam else .25); cv=kn+(an-kn)*(.33 if nam else .30)
        s.moc={'neck':([0,1.425,-.015] if nam else [0,1.395,-.02],[0,1,.70]),'bust':([0,mo['nguc'],0],[0,1,0]),'waist':([0,mo['eo'],0],[0,1,0]),'underbust':([0,(mo['eo']+mo['nguc'])/2,0],[0,1,0]),'highhip':([0,(mo['eo']+mo['mong'])/2,0],[0,1,0]),'hips':([0,mo['mong'],0],[0,1,0]),'upperarm':(ca,sh-el),'thigh':(th,(hp-kn)*[.4,1,1]),'midthigh':(hp+(kn-hp)*.55,hp-kn),'forearm':(el+(np.array(mo['wr'])-el)*.24,el-np.array(mo['wr'])),'calf':(cv,kn-an)}
        s.V0=s.V; s.vong={k:s.cat(np.array(o,float),np.array(u,float)) for k,(o,u) in s.moc.items()}; s.vong['neck']=s.vongco(); s.ref=dict(nu=int(not nam),cm=0,FFMI=21. if nam else 15.6,FMI=3. if nam else 5.,bf=13 if nam else 24)
        s.w0=s.trong(s.ref)
    def chuyen(s,D):
        d=(D[s.neo]*s.b[...,None]).sum(1)
        for _ in range(3): d=.5*d+.5*(s.A@d)
        return d
    def vongco(s):
        "vòng cổ: vòng cạnh có sẵn ngay dưới yết hầu (đỉnh 8048 của lưới gốc)"
        from ghep import vongqua,vongL1,Z; V0,F0=Z[s.sx+'_realistic_V'],Z[s.sx+'_realistic_F']; L=vongqua(F0,V0,8048,np.array([1.,0,0]))[0]; L=vongL1(F0,V0,L,Z[s.sx+'_F1'],Z[s.sx+'_V1'].astype(float)); m={int(u):i for i,u in enumerate(s.G['ub'])}; a=np.array([m[x] for x in L]); return a,a,np.zeros(len(a)),np.array([0,1.,.7])
    def cat(s,o,u):
        "lát cắt phẳng → danh sách (a,b,t): điểm = lerp(V[a],V[b],t), chỉ lấy vòng gần gốc o nhất"
        u=u/np.linalg.norm(u); V=s.V; h=(V-o)@u; T=s.T; seg=[]; P={}
        for t in T[(h[T].min(1)<0)&(h[T].max(1)>=0)]:
            q=[]
            for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):
                if (h[a]<0)!=(h[b]<0): k=(min(a,b),max(a,b)); P[k]=h[k[0]]/(h[k[0]]-h[k[1]]); q.append(k)
            if len(q)==2: seg.append(q)
        nb={}; [nb.setdefault(a,[]).append(b) or nb.setdefault(b,[]).append(a) for a,b in seg]; con=set(nb); best=None
        while con:
            c=con.pop(); L=[c]; tr=None; x=c
            while True:
                y=[z for z in nb[x] if z in con]
                if not y: break
                x=y[0]; con.discard(x); L.append(x)
            p=np.array([V[a]*(1-P[(a,b)])+V[b]*P[(a,b)] for a,b in L]); dd=np.linalg.norm(p.mean(0)-o)
            if len(L)>12 and(best is None or dd<best[0]): best=(dd,L)
        L=best[1]; return np.array([a for a,b in L]),np.array([b for a,b in L]),np.array([P[k] for k in L]),u
    def do(s,P,k):
        a,b,t,u=s.vong[k]; q=P[a]*(1-t[:,None])+P[b]*t[:,None]; c=q-q.mean(0); U,_,W=np.linalg.svd(c,full_matrices=False); z=c@W[:2].T; return ConvexHull(z).area # 2D: area = chu vi
    def trong(s,M):
        nu=M['nu']; W={}; ff=min(19.5 if nu else 22.5+3,M['FFMI']-.8*max(0,M['FMI']-(6 if nu else 4))); three=lambda v:dict(min=1-v/.5,average=v/.5,max=0) if v<.5 else dict(min=0,average=1-(v-.5)/.5,max=(v-.5)/.5)
        mu=three(clamp((ff-12.5)/6.5,0,1) if nu else clamp((ff-15)/8,0,1)); we=three(clamp((M['FMI']-3.5)/10.5,0,1) if nu else clamp((M['FMI']-2)/9,0,1))
        for m in mu:
            for w in we: W[f'{m}muscle-{w}weight']=mu[m]*we[w]
        if not nu: W['stomach-pregnant-incr']=clamp((M['FMI']-7)/10,0,.6)
        mw=clamp((ff-(14.5 if nu else 17.2))/3.4,0,1)*(.45 if nu else 1)
        if not nu: mw+=clamp((ff-21)/4,0,.8)
        for k,f in(('torso-muscle-pectoral',.4 if nu else 1),('torso-muscle-dorsi',.45),('torso-vshape',.6)): W[k+'-incr']=mw*f
        for c in 'lr':
            for k in('upperarm-shoulder-muscle','upperarm-muscle','upperleg-muscle'): W[f'{c}-{k}-incr']=mw
        fo=M['FMI']-(8 if nu else 5.5); W['neck-double-incr']=clamp(fo/7,0,1); W['head-fat-incr']=clamp(fo/9,0,.9)
        for c in 'lr': W[f'{c}-cheek-volume-incr']=clamp(fo/9,0,.8)
        if nu: W['buttocks-volume-incr']=clamp((M['FMI']-7)/10,0,.6)
        return W
    def dang(s,M,vong=6):
        P=s.V.copy(); W=s.trong(M)
        for k,w in W.items():
            d=w-s.w0.get(k,0)
            if abs(d)>1e-6: P+=d*s.D[k]
        for lan in range(vong):
            f=M['cm']/(np.ptp(P[:,1])*100)
            for k,m in VAO:
                want=M[m]/f/100; c0=s.do(P,k)
                if abs(want-c0)*f*100<.1: continue
                n=f"measure-{k}-circ-{'incr' if want>c0 else 'decr'}"; c1=s.do(P+s.D[n],k)
                if abs(c1-c0)>1e-4: P+=clamp((want-c0)/(c1-c0),0,1.5)*s.D[n]
        f=M['cm']/(np.ptp(P[:,1])*100); s.sai={m:round((s.do(P,k)*f*100-M[m]),1) for k,m in VAO}; return P*f
if __name__=='__main__':
    MM=json.load(open(S+'bl/dangM.json')); O={}
    for sx in('nam','nu'):
        N=Nguoi(sx); print({k:round(N.do(N.V,k)*100,1) for k in N.vong}); L=[m for m in MM if m['nu']==(sx=='nu')]
        for i,m in enumerate(L): O[f'{sx}{i}']=N.dang(m); T=trimesh.Trimesh(O[f'{sx}{i}'],N.T,process=False); print(sx,m['ten'],'sai cm',{a:float(b) for a,b in N.sai.items() if abs(b)>.1},'nặng tính từ thể tích %.0f kg / nhập %.0f'%(abs(T.volume)*1000/(m['bf']/90+(100-m['bf'])/110)*1. if 0 else abs(T.volume)*1000*1.05,m['kg']))
        O[sx+'V']=N.V; O[sx+'F']=N.F; O[sx+'nb']=N.G['nb']
    np.savez(S+'bl/dang.npz',**O)
