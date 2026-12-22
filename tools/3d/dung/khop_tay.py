import sys; from khop_moc import *
def tay(sx,k='realistic',V=None,F=None):
    if V is None: V=yup(Z[f'{sx}_{k}_V']); F=tri(Z[f'{sx}_{k}_F'])
    m=trimesh.Trimesh(V,F,process=False); tip=V[np.argmax(V[:,0])]; H=V[:,1].max(); g=tip.copy(); d=np.array([.17*H/1.69,.80*H,0])-tip; d/=np.linalg.norm(d); R=[]; g=tip+d*.17
    for s in range(60):
        sec=m.section(plane_origin=g,plane_normal=d); P=[sec.vertices[e.points] for e in sec.entities]; P=[p for p in P if len(p)>5]; c=[p.mean(0) for p in P]; k_=int(np.argmin([np.linalg.norm(x-g) for x in c])); q=P[k_]; q=q[:-1] if np.allclose(q[0],q[-1]) else q; L=np.linalg.norm(np.diff(np.vstack([q,q[:1]]),axis=0),axis=1); mid=(q+np.roll(q,-1,0))/2; cen=(mid*L[:,None]).sum(0)/L.sum()
        if L.sum()>.6: break
        w=q-cen; s3=np.linalg.svd(w,full_matrices=False)[1]/np.sqrt(len(q))*1.414; R.append((*cen,L.sum()*100,s3[0]/max(s3[1],1e-6))); 
        if len(R)>4: dn=np.array(R[-1][:3])-np.array(R[-5][:3]); d=.7*d+.3*dn/np.linalg.norm(dn); d/=np.linalg.norm(d)
        g=cen+d*.012
    return np.array(R),tip
if __name__=='__main__':
    for sx in('nam','nu'):
        R,tip=tay(sx); print(sx,'tip',tip.round(3)); print('\n'.join(' '.join(f'{x:7.3f}' for x in r) for r in R[::2]))
