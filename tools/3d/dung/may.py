# vùng áo của nữ, và độ thuộc về tay, chân, đầu của từng đỉnh (hệ trục Blender: z lên, -y trước)
import numpy as np,trimesh; from ghep import ghep; from khop_moc import tri; from khop import S,wt
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Than:
    def __init__(s,sx):
        s.sx=sx; G=ghep(sx); s.G=G; s.V=G['V']; s.T=tri(G['F']); s.H=1.684 if sx=='nam' else 1.641; s.m=trimesh.Trimesh(s.V,s.T,process=False); s.N=np.array(s.m.vertex_normals)
        K=np.load(S+f'bl/khop_{sx}.npz'); y=np.stack([s.V[:,0],s.V[:,2],-s.V[:,1]],1); m=trimesh.Trimesh(K['X'],K['F'],process=False); p,_,t=m.nearest.on_surface(y); b=np.clip(trimesh.triangles.points_to_barycentric(K['X'][K['F'][t]],p),0,1); b/=b.sum(1,keepdims=True); s.neo,s.b=K['F'][t],b
        nh={'tay':('upperarm','lowerarm','wrist','finger','metacarp'),'chan':('upperleg','lowerleg','foot','toe'),'dau':('head','jaw','neck')}; s.w={}
        for k,v in nh.items():
            a=np.zeros(len(wt) and 20000)
            for bn,L in wt.items():
                if bn.startswith(v): L=np.array(L); a[L[:,0].astype(int)]+=L[:,1]
            s.w[k]=(a[s.neo]*b).sum(1)
def ao_nu(B):
    "áo tập: thân áo + hai dây vai bản rộng nối liền qua vai, cổ chữ U trước, lưng chữ U; tính bằng khoảng cách tới đường tâm dây trên da"
    V,H=B.V,B.H; x,y,z=V.T; ax=np.abs(x); m=B.m; T_=.752*H
    # đường tâm dây: từ mép áo trước, qua đỉnh vai, xuống lưng
    k=np.linspace(0,1,60); g=np.pi*k; O=np.stack([.074-.004*np.sin(g)+0*k,0*k,np.full(60,.735*H)],1); d=np.stack([0*k,-np.cos(g),np.sin(g)],1); hit,ir,_=m.ray.intersects_location(O,d,multiple_hits=True); P=[]
    for i in range(60):
        q=hit[ir==i]; 
        if len(q): P.append(q[np.argmax(np.linalg.norm(q-O[i],axis=1)*(np.linalg.norm(q-O[i],axis=1)<.22))])
    P=np.array(P); W=np.abs(V)*[1,0,0]+V*[0,1,1]; from scipy.spatial import cKDTree; seg=np.vstack([P[:-1]*(1-t)+P[1:]*t for t in(0,.25,.5,.75)]); dd,_=cKDTree(seg).query(W); day_=.0205-dd
    wt_=B.w['tay']; nach=z[(wt_>.4)&(wt_<.6)&(ax>.08)].min()-.010; sm_=st(.084,.132,ax); tren_=np.where(y<0,.757*H+.42*np.maximum(ax-.028,0),.765*H+.10*ax); than=np.minimum(z-(.673*H+.004*st(.02,-.05,y)),tren_*(1-sm_)+nach*sm_-z) # nách áo võng xuống dưới hõm nách, không cắt vào cánh tay
    k_=.012; hop=np.logaddexp(than/k_,day_/k_)*k_-.0; duoi=z-(.673*H+.004*st(.02,-.05,y)); f=np.minimum(hop-.002,duoi); return np.where((B.w['tay']>.45)&(dd>.02),-.03,f)
