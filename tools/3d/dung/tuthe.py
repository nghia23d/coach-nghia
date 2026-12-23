# tư thế đứng thả lỏng của lưới MHR: tối ưu tham số xoay khớp theo vị trí khuỷu, cổ tay, cổ chân, hướng bàn tay, bàn chân
import torch,numpy as np; from mhr import MHR
torch.set_num_threads(4); m=MHR.from_files(device=torch.device('cpu'),lod=1); r=np.load('assets/rig.npz'); JN=[str(x) for x in r['joint_names']]; PN=[str(x) for x in r['parameter_names']][:204]; j={n:i for i,n in enumerate(JN)}; q={n:i for i,n in enumerate(PN)}; F=np.load('assets/lod1.npz')['faces']
lo,hi={},{}
for i,a,b in zip(r['limit_parameter_index'],r['limit_min'],r['limit_max']): lo[int(i)]=float(a);hi[int(i)]=float(b)
def chay(p,b=None): return m(torch.zeros(1,45) if b is None else b,p,torch.zeros(1,72))
def cuon(p0,v): # ngón tay cong dần, ngón út cong hơn
    for s in 'lr':
        for n,k in (('index',.75),('middle',.95),('ring',1.1),('pinky',1.2)):
            for i,a in ((1,.30),(2,.42),(3,.28)): p0[0,q[f'{s}_{n}{i}_rz']]=v*k*a
    return p0
def giai(dang=12.,khuyu=14.,chan=11.0,mui=9.,cui=0.,vai=0.,cong=1.,buoc=260,hong=0.,b=None,tay_sau=-2.,long=(.97,.04,.16)):
    "dang: góc tay so với thân (độ), khuyu: gập khuỷu, chan: nửa khoảng cách hai cổ chân (cm), mui: mũi chân xoè"
    R=np.radians; p0=cuon(torch.zeros(1,204),cong); p0[0,q['spine_bend1']]=R(cui)
    for s in 'lr':
        p0[0,q[f'{s}_thumb1_rz']]=.12; p0[0,q[f'{s}_thumb2_rz']]=.18; p0[0,q[f'{s}_thumb3_rz']]=.22
    ten=[f'{s}_{n}' for s in 'lr' for n in('clavicle_ry','clavicle_rz','uparm_twist','uparm_ry','uparm_rz','elbow_bend','lowarm_twist','wrist_ry','wrist_rz','upleg_twist','upleg_ry','upleg_rz','knee_bend','lowleg_twist','foot_bend','foot_lean0')]+['root_ty','root_tz']
    I=torch.tensor([q[t] for t in ten]); x=torch.zeros(len(ten),requires_grad=True); bb=torch.zeros(1,45) if b is None else b
    with torch.no_grad(): _,s0=chay(p0); s0=s0[0]
    A,Bf=R(dang),R(dang-5); up,lo_=25.7,27.0; opt=torch.optim.Adam([x],lr=.04); mt=torch.ones(len(ten)); 
    def dv(v): return v/torch.linalg.norm(v)
    for it in range(buoc):
        for g in opt.param_groups: g['lr']=.05*(1-it/buoc)+.002
        p=p0.clone(); p=p.index_put((torch.zeros(len(I),dtype=torch.long),I),x); _,s=chay(p,bb); s=s[0]; L=0
        for c,k in(('l',1.),('r',-1.)):
            P=lambda n:s[j[f'{c}_{n}'],:3]*torch.tensor([k,1.,1.]); sh=P('uparm').detach()
            el=sh+up*torch.tensor([np.sin(A),-np.cos(A),np.sin(R(tay_sau))],dtype=torch.float32); wr=el+lo_*dv(torch.tensor([np.sin(Bf),-np.cos(R(khuyu)),np.sin(R(khuyu+tay_sau))],dtype=torch.float32))
            L=L+((P('lowarm')-el)**2).sum()+((P('wrist')-wr)**2).sum(); h=dv(P('middle1')-P('wrist')); L=L+60*((h-dv(torch.tensor([.02,-1.,.17])))**2).sum()
            n=dv(torch.linalg.cross(P('index1')-P('wrist'),P('pinky1')-P('wrist'))); L=L+60*((n-dv(torch.tensor(long)))**2).sum()*1.
            L=L+(P('uparm')[1]-(s0[j['l_uparm'],1]+vai))**2*2
            L=L+3*((P('foot')-torch.tensor([chan,7.4,-5.2]))**2).sum(); t=P('ball')-P('foot'); L=L+80*((dv(t)-dv(torch.tensor([np.sin(R(mui))*.9,-.36,np.cos(R(mui))*.9],dtype=torch.float32)))**2).sum(); lt=P('ball'); L=L+3*(lt[1]-2.1)**2; kn=P('lowleg'); L=L+1.*(kn[0]-(8.2*.45+chan*.55))**2
        L=L+.6*(x**2).sum()+4*(x[[ten.index('l_clavicle_ry'),ten.index('r_clavicle_ry'),ten.index('l_clavicle_rz'),ten.index('r_clavicle_rz')]]**2).sum()+30*(torch.relu(-x[[ten.index('l_knee_bend'),ten.index('r_knee_bend')]]+.03)**2).sum()
        opt.zero_grad(); L.backward(); opt.step()
    p=p0.clone(); p[0,I]=x.detach(); return p,{t:round(float(v),2) for t,v in zip(ten,x)},float(L)
def nen(v): v=v.copy(); v[:,1]-=np.sort(v[:,1])[:40].mean(); return v*.01
