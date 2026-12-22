# tìm khớp trên thân mẫu Blender bằng lát cắt dọc chi: in vòng theo từng lát
import numpy as np, trimesh, sys; from vong import Z
def tri(F): return np.vstack([F[:,:3],F[F[:,3]>=0][:,[0,2,3]]])
def yup(V): return np.stack([V[:,0],V[:,2],-V[:,1]],1)
if __name__=='__main__':
    for sx in('nam','nu'):
        V=yup(Z[sx+'_realistic_V']); F=tri(Z[sx+'_realistic_F']); m=trimesh.Trimesh(V,F,process=False); H=V[:,1].max()
        def lat(o,n,gan):
            s=m.section(plane_origin=o,plane_normal=n)
            if s is None: return None
            P=[s.vertices[e.points] for e in s.entities]; P=[p for p in P if len(p)>5]; c=[p.mean(0) for p in P]; k=int(np.argmin([np.linalg.norm(x-gan) for x in c])); p=P[k]; q=p[:-1] if np.allclose(p[0],p[-1]) else p; L=np.linalg.norm(np.diff(np.vstack([q,q[:1]]),axis=0),axis=1); mid=(q+np.roll(q,-1,0))/2; return (mid*L[:,None]).sum(0)/L.sum(),L.sum()
        # tay: đi từ vai theo trục tới đầu ngón giữa
        tip=V[np.argmax(V[:,0])]; sh=np.array([.155*H/1.69,.815*H,.0]); ax=(tip-sh); D=np.linalg.norm(ax); ax/=D; g=sh; print(sx,'H',H.round(3),'đầu ngón',tip.round(3))
        out=[]
        for t in np.arange(.10,.80,.03):
            r=lat(sh+ax*D*t,ax,g+ax*D*.03)
            if r: g=r[0]; out.append((round(t,2),*r[0].round(3),round(r[1]*100,1)))
        print('tay',out)
        g=np.array([.09,.45*H,0]); out=[]
        for y in np.arange(.47,.03,-.025): r=lat([0,y*H,0],[0,1,0],np.array([g[0],y*H,g[2]])); g=r[0]; out.append((round(y,3),*r[0].round(3),round(r[1]*100,1)))
        print('chân',out)
        for y in np.arange(.50,.86,.03): r=lat([0,y*H,0],[0,1,0],np.array([0,y*H,0])); print('  thân %.2f'%y,r[0].round(3),round(r[1]*100,1),end=';')
        print()
