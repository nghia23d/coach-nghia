# khớp lưới MakeHuman (dáng trung bình châu Á) lên nhân vật ghép (mức 0) từng giới → bl/khop_<gioi>.npz: P (MH đã xoay theo tư thế), X (MH đã ôm nhân vật), xoay từng đỉnh
import sys,json
import numpy as np,trimesh; from ghep import ghep; from khop_moc import tri,yup; from scipy.spatial import cKDTree; import scipy.sparse as sp, scipy.sparse.linalg as sl
from vong import S; C=S
t=open(C+'data__3dobjs__base.obj').read().split('\n'); V_=np.array([l.split()[1:4] for l in t if l.startswith('v ')],float); g=None; F=[]
for l in t:
    if l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f ') and g=='body': i=[int(x.split('/')[0])-1 for x in l.split()[1:]]; F+=[[i[0],i[k],i[k+1]] for k in range(1,len(i)-1)]
F=np.array(F); nb=13380
def tg(V,n,w):
    for l in open(C+n):
        if l[0]!='#' and l.strip(): a=l.split(); V[int(a[0])]+=w*np.array(a[1:4],float)
M='data__targets__macrodetails__'
sk=json.load(open(S+'mh/default.mhskel')); wt=json.load(open(S+'mh/default_weights.mhw'))['weights']; bones=sk['bones']
MOC={'nam':dict(hip=(.088,.862,.008),knee=(.138,.452,-.012),ankle=(.172,.088,-.052),sh=(.172,1.362,-.016),el=(.289,1.094,-.006),wr=(.372,.893,.058),neck=(0,1.412,-.026)),
     'nu':dict(hip=(.082,.842,.0),knee=(.112,.434,-.012),ankle=(.123,.084,-.028),sh=(.150,1.325,-.022),el=(.233,1.066,-.029),wr=(.341,.862,.026),neck=(0,1.378,-.03))}
def _rot(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def axis(u,th): u=u/np.linalg.norm(u); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+np.sin(th)*K+(1-np.cos(th))*K@K
def vn(X): a,b,c=X[F[:,0]],X[F[:,1]],X[F[:,2]]; f=np.cross(b-a,c-a); N=np.zeros_like(X); [np.add.at(N,F[:,k],f) for k in range(3)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def coso(sx):
    V=V_.copy(); g='male' if sx=='nam' else 'female'; tg(V,M+f'asian-{g}-young.target',1)
    for n,w in ((('maxmuscle-averageweight',.45),('maxmuscle-minweight',.2),('averagemuscle-averageweight',.35)) if sx=='nam' else (('averagemuscle-averageweight',.6),('averagemuscle-minweight',.4))): tg(V,M+f'universal-{g}-young-{n}.target',w)
    return V*.1
def ngoncai(P,w): "hướng ngón cái so với trục bàn tay"; d=P-w; tip=P[np.argmax(np.linalg.norm(d,axis=1))]; a=(tip-w)/np.linalg.norm(tip-w); q=d-(d@a)[:,None]*a; near=(d@a)<.75*np.linalg.norm(tip-w); q=np.where(near[:,None],q,0); return q[np.argmax(np.linalg.norm(q,axis=1))],a
def lam(sx):
    G=ghep(sx,lv=1,s=.86 if sx=='nam' else .9); SV=yup(G['V']); ST=tri(G['F']); m=trimesh.Trimesh(SV,ST,process=False); SN=m.vertex_normals*np.sign(m.volume); nB=G['nb']
    V=coso(sx); J={k:V[v].mean(0) for k,v in sk['joints'].items()}; jb=lambda b,e='head':J[f'{b}____{e}']; H=SV[:,1].max(); mo=MOC[sx]; Z={}
    for s,q in (('L',1),('R',-1)):
        for k in('hip','knee','ankle','sh','el','wr'): a=np.array(mo[k],float); a[0]*=q; Z[k+s]=a
        Z['cl'+s]=np.array([.02*q,mo['sh'][1]+.01,.03]); Z['toe'+s]=Z['ankle'+s]+np.array([.03*q,-.065,.115])
    Z['neck']=np.array(mo['neck']); hd=SV[nB:]; Z['top']=np.array([0,hd[:,1].max(),0.]); vh=V[:nb]; g0=1.66/np.ptp(vh[:,1])
    def seg(a,b,A,B,tw=0,k=1): u=b-a; U=B-A; e=u/np.linalg.norm(u); R=axis(U,tw)@_rot(u,U); s=np.linalg.norm(U)/np.linalg.norm(u); Q=g0*k*np.eye(3)+(s-g0*k)*np.outer(e,e); X=R@Q; return X,A-X@a,R
    hand={}
    for b,Lw in wt.items():
        if any(k in b for k in('finger','metacarp','wrist')):
            for i,w in Lw:
                if w>.5 and i<nb: hand.setdefault(b[-1],set()).add(int(i))
    T={}
    for s,q in(('L',1),('R',-1)):
        sh,el,wr=jb(f'upperarm01.{s}'),jb(f'lowerarm01.{s}'),jb(f'wrist.{s}'); hp,kn,an=jb(f'upperleg01.{s}'),jb(f'lowerleg01.{s}'),jb(f'foot.{s}')
        hv=V[sorted(hand[s])]; th1,a1=ngoncai(hv,wr); sv=SV[:nB]; hs=sv[(np.linalg.norm(sv-Z['wr'+s],axis=1)<.21)&((sv-Z['wr'+s])@(Z['wr'+s]-Z['el'+s])>.0)&(sv[:,0]*q>.25)]; th2,a2=ngoncai(hs,Z['wr'+s])
        R0=_rot(a1,a2); x=R0@th1; x-=a2*(x@a2); y=th2-a2*(th2@a2); tw=np.arctan2(np.cross(x,y)@a2,x@y); print(sx,s,'xoắn bàn tay',np.degrees(tw).round(1),'ngón cái',th2.round(3))
        T[f'upperarm01.{s}']=T[f'upperarm02.{s}']=seg(sh,el,Z['sh'+s],Z['el'+s]); T[f'lowerarm01.{s}']=seg(el,wr,Z['el'+s],Z['wr'+s],tw*.33); T[f'lowerarm02.{s}']=seg(el,wr,Z['el'+s],Z['wr'+s],tw*.75)
        R=axis(a2,tw)@R0; X=R*g0; T[f'wrist.{s}']=(X,Z['wr'+s]-X@wr,R)
        T[f'upperleg01.{s}']=T[f'upperleg02.{s}']=seg(hp,kn,Z['hip'+s],Z['knee'+s]); T[f'lowerleg01.{s}']=T[f'lowerleg02.{s}']=seg(kn,an,Z['knee'+s],Z['ankle'+s]); T[f'foot.{s}']=seg(an,jb(f'toe3-1.{s}'),Z['ankle'+s],Z['toe'+s])
        c=jb(f'clavicle.{s}'); T[f'clavicle.{s}']=T[f'shoulder01.{s}']=seg(c,sh,Z['cl'+s],Z['sh'+s])
    hM=(jb('upperleg01.L')+jb('upperleg01.R'))/2; hZ=(Z['hipL']+Z['hipR'])/2; nk=jb('neck01'); T['spine']=seg(hM,nk,hZ,Z['neck'])
    hi=np.array([i for i in range(nb) if V[i,1]>jb('head')[1]+.02]); hs=1.24 if sx=='nam' else 1.2; kx=np.ptp(hd[:,0])/np.ptp(V[hi][:,0])*.94; print('đầu phóng',hs,kx.round(3)); X=np.diag([kx,hs,hs]); top=V[hi][np.argmax(V[hi][:,1])]; T['head']=(X,hd[np.argmax(hd[:,1])]*[0,1,1]-X@(top*[0,1,1])+[0,0,0],np.eye(3))
    aT=T['head'][0]@jb('head')+T['head'][1]; T['neck']=seg(nk,jb('head'),Z['neck'],aT)
    def tf(b):
        while b:
            if b in T: return T[b]
            if b.startswith('neck'): return T['neck']
            if b.startswith(('spine','root','pelvis','breast')): return T['spine']
            b=bones[b]['parent']
    W=np.zeros(len(V)); P=np.zeros_like(V); A3=np.zeros((len(V),3,3)); hw=np.zeros(nb); hh=np.zeros(nb)
    for b,L in wt.items():
        X,tt,R=tf(b); L=np.array(L); i=L[:,0].astype(int); w=L[:,1]; P[i]+=w[:,None]*(V[i]@X.T+tt); W[i]+=w; A3[i]+=w[:,None,None]*X
        q=i<nb
        if any(k in b for k in('finger','metacarp','wrist','toe')): hw[i[q]]+=w[q]
        if T.get('head') is not None and tf(b) is T['head']: hh[i[q]]+=w[q]
    P=P[:nb]/W[:nb,None]; A3=A3[:nb]/W[:nb,None,None]
    # ICP mềm dần (kể cả đầu: chỉ cần đổi mượt)
    tr=cKDTree(SV); E=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(nb,nb)).tocsr(); dg=np.asarray(A.sum(1)).ravel(); D=sp.diags(dg); L=sp.diags(1/dg)@(D-A); LL=(L.T@L).tocsc(); L1=(D-A).tocsc(); I=sp.eye(nb)
    base=P.copy(); X=P.copy(); vf=np.sign(trimesh.Trimesh(P,F,process=False).volume)
    for it in range(48):
        al=np.interp(it,[0,12,28,47],[60,8,1.2,.15]); mx=np.interp(it,[0,24,47],[.09,.045,.022]); N=vn(X)*vf; d,j=tr.query(X,k=6); dot=(SN[j]*N[:,None]).sum(2); b=(d+.05*(1-dot)).argmin(1); a=np.arange(nb); j,d,dt=j[a,b],d[a,b],dot[a,b]
        w=((d<mx)&(dt>.4)).astype(float)*np.clip(dt,0,1)*(1-np.clip(hw,0,1)*.9)*(1-np.clip(hh,0,1)*.6)
        c=X-SN[j]*((X-SV[j])*SN[j]).sum(1)[:,None] if it>16 else SV[j]; K=(al*LL*4+al*.02*L1+1e-6*I).tocsc(); X=sl.splu((sp.diags(w)+K).tocsc()).solve(w[:,None]*c+K@base)
        if it%8==7 and it<36: base=X.copy()
    bd=np.where((hh<.2)&(hw<.2))[0]; _,dd,_=trimesh.proximity.closest_point_naive(m,X[bd[::9]]) if False else m.nearest.on_surface(X[bd[::3]]); print(sx,'lệch thân mm: tb',(dd.mean()*1e3).round(2),'p95',(np.percentile(dd,95)*1e3).round(2),'khớp %.2f'%((w>0).mean()))
    np.savez(S+f'bl/khop_{sx}.npz',P=P,X=X,A3=A3,F=F,V=V[:nb],SV=SV,ST=ST,nB=nB,hh=hh,hw=hw,J=json.dumps({k:v.tolist() for k,v in Z.items()})); return P,X,SV,ST
if __name__=='__main__': lam(sys.argv[1])
