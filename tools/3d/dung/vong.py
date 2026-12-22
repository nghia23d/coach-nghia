# đọc lưới gốc của Blender Studio (bl/goc.npz do xuat.py tạo), tìm cạnh và vòng cạnh trên lưới
import os
import numpy as np
from collections import defaultdict
S=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../.cache')+'/' # dữ liệu tải về và file trung gian
Z=np.load(S+'bl/goc.npz')
def canh(F):
    E=defaultdict(list)
    for i,f in enumerate(F):
        f=[x for x in f if x>=0]
        for a,b in zip(f,f[1:]+f[:1]): E[(min(a,b),max(a,b))].append(i)
    return E
def vongqua(F,V,v0,huong):
    "đi theo vòng cạnh ngang bắt đầu ở đỉnh v0 theo hướng huong"
    E=canh(F); nb=defaultdict(list)
    for a,b in E: nb[a].append(b); nb[b].append(a)
    k=lambda a,b:(min(a,b),max(a,b)); d=[(V[b]-V[v0])@huong/np.linalg.norm(V[b]-V[v0]) for b in nb[v0]]; b=nb[v0][int(np.argmax(d))]; L=[v0,b]
    while L[-1]!=v0 and len(L)<400:
        a,c=L[-2],L[-1]; fs=set(E[k(a,c)]); q=[x for x in nb[c] if x!=a and not(fs&set(E[k(c,x)]))]
        if len(q)!=1: return L,'cụt %d (%d)'%(len(L),len(nb[c]))
        L.append(q[0])
    return L[:-1],'kín'
if __name__=='__main__':
    a,b=np.sort(Z['nam_realistic_F'],1),np.sort(Z['nu_realistic_F'],1); sa={tuple(x) for x in a.tolist()}; sb={tuple(x) for x in b.tolist()}; print('mặt chung nam/nữ thật',len(sa&sb),len(sa))
    for n in('nam_realistic','nu_realistic','nam_stylized','nu_stylized'):
        V,F=Z[n+'_V'],Z[n+'_F']; H=V[:,2].max(); fr=np.where((np.abs(V[:,0])<.004)&(V[:,1]<0)&(V[:,2]>.78*H)&(V[:,2]<.9*H))[0]; seen=set()
        for v in fr[np.argsort(V[fr,2])]:
            L,s=vongqua(F,V,v,np.array([1.,0,0]))
            if s=='kín' and v not in seen:
                P=V[L]; w=np.ptp(P,0); seen|=set(L)
                if w[0]<.25: print(n,'đỉnh',v,'n',len(L),'z %.3f..%.3f (%.3f H)'%(P[:,2].min(),P[:,2].max(),P[:,2].mean()/H),'rộng %.3f sâu %.3f'%(w[0],w[1]))
