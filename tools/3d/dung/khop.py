# khớp mô hình người MHR (tư thế + dáng + kích thước xương) lên nhân vật Quaternius: python khop.py nam|nu → khop_<giới>.npz (~2 phút)
import torch,numpy as np,sys,time; from tuthe import chay,j,F,PN; from docq import nguoi; from luoi import npha,han,chia; from scipy.spatial import cKDTree
torch.set_num_threads(3)
KH={'hip':'upleg','knee':'lowleg','ankle':'foot','sh':'uparm','el':'lowarm','wr':'wrist'}
FT=torch.tensor(F.astype(np.int64))
def phap(V):
    a,b,c=V[FT[:,0]],V[FT[:,1]],V[FT[:,2]]; f=torch.linalg.cross(b-a,c-a); N=torch.zeros_like(V); [N.index_add_(0,FT[:,k],f) for k in range(3)]; return N/(N.norm(dim=1,keepdim=True)+1e-9)
def khop(sx,buoc=460):
    L,x,_=nguoi(sx); V,ST,_=han(L['than']['V'],L['than']['F']); ST=ST[(ST[:,0]!=ST[:,1])&(ST[:,1]!=ST[:,2])&(ST[:,0]!=ST[:,2])]
    for _ in range(2): V,ST,*_=chia(V,ST,npha(V,ST),[],nguong=0)
    MOC={a:tuple(x[c]) for a,c in dict(hip='thigh_l',knee='calf_l',ankle='foot_l',sh='upperarm_l',el='lowerarm_l',wr='hand_l',neck='neck_01').items()}; SV=V*100; SN=npha(SV,ST); vol=np.einsum('ij,ij->i',np.cross(SV[ST[:,0]],SV[ST[:,1]]),SV[ST[:,2]]).sum(); SN*=np.sign(vol); tr=cKDTree(SV)
    pose=[i for i,n in enumerate(PN) if i<130 and 'flexible' not in n]; sc=[i for i,n in enumerate(PN) if i>=136 and 'eye' not in n and 'null' not in n]
    ip,isc=torch.tensor(pose),torch.tensor(sc); xp=torch.zeros(len(pose),requires_grad=True); xs=torch.zeros(len(sc),requires_grad=True); xb=torch.zeros(45,requires_grad=True); opt=torch.optim.Adam([{'params':[xp],'lr':.03},{'params':[xs],'lr':.02},{'params':[xb],'lr':.05}]); t0=time.time(); wp=torch.tensor([.02 if n<6 else .4 for n in pose])
    for it in range(buoc):
        p=torch.zeros(1,204); p=p.index_put((torch.zeros(len(ip),dtype=torch.long),ip),xp); p=p.index_put((torch.zeros(len(isc),dtype=torch.long),isc),xs); v,s=chay(p,xb[None]); v,s=v[0],s[0]; L=0; k=max(0,1-it/140)
        if k>0:
            for c,m in(('l',1),('r',-1)):
                for a,b in KH.items(): t=torch.tensor(MOC[a])*100*torch.tensor([m,1,1]); L=L+k*2*((s[j[f'{c}_{b}'],:3]-t)**2).sum()
            L=L+k*2*((s[j['c_neck'],:3]-torch.tensor(MOC['neck'])*100)**2).sum()
        if it>=60:
            N=phap(v)
            if it%4==0 or it==60:
                V,Nn=v.detach().numpy(),N.detach().numpy(); d,i=tr.query(V,k=5); dt=(SN[i]*Nn[:,None]).sum(2); e=(d+3*(1-dt)).argmin(1); a=np.arange(len(V)); i,d,dt=i[a,e],d[a,e],dt[a,e]; mx=np.interp(it,[60,200,buoc],[6,3,1.5]); w=torch.tensor(((d<mx)&(dt>.5))*1.,dtype=torch.float32); tP=torch.tensor(SV[i],dtype=torch.float32); tN=torch.tensor(SN[i],dtype=torch.float32)
            r=((v-tP)*tN).sum(1); L=L+400*(w*(r**2+.08*((v-tP)**2).sum(1))).sum()/len(v)
        L=L+(wp*xp**2).sum()*np.interp(it,[0,buoc],[3,.4])+4*(xs**2).sum()+.12*(xb**2).sum()
        opt.zero_grad(); L.backward(); opt.step()
        for g,l in zip(opt.param_groups,(.03,.02,.05)): g['lr']=l*np.interp(it,[0,250,buoc],[1,.6,.08])
    with torch.no_grad(): v,s=chay(p,xb[None])
    V=v[0].numpy(); d,_=tr.query(V); print(sx,'mất',round(time.time()-t0),'giây; khớp',round(float(w.mean()),2),'lệch |tới mặt| tb mm',round(float((r.abs()*w).sum()/w.sum())*10,2),'\n b',xb.detach().numpy()[:20].round(2).tolist(),'\n đầu',xb.detach().numpy()[20:40].round(2).tolist(),'\n xương',{PN[i]:round(float(x),2) for i,x in zip(sc,xs) if 'index' not in PN[i] and 'middle' not in PN[i] and 'ring' not in PN[i] and 'pinky' not in PN[i] and 'thumb' not in PN[i]})
    np.savez(f'khop_{sx}.npz',V=V,p=p.detach().numpy(),b=xb.detach().numpy(),s=s[0].numpy())
if __name__=='__main__': khop(sys.argv[1])
