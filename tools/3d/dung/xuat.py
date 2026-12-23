# Đóng gói cho web: python xuat.py <thư mục ra> → nguoi-nam.bin.gz, nguoi-nu.bin.gz. Định dạng: 4 byte độ dài + JSON + các mảng (đọc ở src/scripts/body-shape.js)
import sys,json,gzip,struct,numpy as np,scipy.sparse as sp; from scipy.sparse.csgraph import reverse_cuthill_mckee as rcm; from scipy.spatial import cKDTree; from nhanvat import NhanVat,GOC,SX; from may import may,phapw; from luoi import chekhuat
M0=dict(np.load('mh15.npz')); EO=('waist','eothat') # nam: eo ngang rốn; nữ: chỗ nhỏ nhất
def xep(m):
    X=m['X'].astype(float); F=m['F']; u,dau,li=np.unique(m['noi'],return_index=True,return_inverse=True); li=li.ravel(); Xw=X[:,dau]; f=li[F]; n=len(u); A=sp.coo_matrix((np.ones(len(f)*6),(np.r_[f[:,0],f[:,1],f[:,2],f[:,1],f[:,2],f[:,0]],np.r_[f[:,1],f[:,2],f[:,0],f[:,0],f[:,1],f[:,2]])),shape=(n,n)).tocsr(); p=np.asarray(rcm(A,True)); hang=np.empty(n,int); hang[p]=np.arange(n)
    thu=np.lexsort((np.arange(len(li)),hang[li])); moi=np.empty(len(li),int); moi[thu]=np.arange(len(li)); F=moi[F]; r=F.argmin(1); F=np.stack([F[np.arange(len(F)),(r+k)%3] for k in range(3)],1); return Xw[:,p],hang[li][thu],F,thu
SAI=dict(neck=.15,chest=.2,waist=.1,hip=.2,thigh=.15,calf=.15,arm=.12,forearm=.8,cao=.1,eothat=.2,under=1.2,vai=.6)
def vongngoai(mo,m,k): # vòng đi qua quần áo: lấy trên lớp ngoài cùng đang hiện (vải, chỗ hở thì da) để số trên nhãn đúng bằng hình
    X=m['X']; F=m['F']; (o,n),r=mo.ring[k],mo.R[k]; F=F[(m['vung'][F[:,0]]<3)&(m['tay'][F].max(1)<.45)]; h=(X[0]-np.asarray(o,float))@np.asarray(n,float); E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); a,b=E[(h[E[:,0]]<0)!=(h[E[:,1]]<0)].T; t=(h[a]/(h[a]-h[b]))[:,None]; P=X[0][a]*(1-t)+X[0][b]*t
    g=(cKDTree(r['P']).query(P)[0]<2.5)&((P[:,0]>0)|(k!='thigh')); a,b,t,P=a[g],b[g],t[g],P[g]; q=(P-P.mean(0))@r['bas'].T; i=np.argsort(np.arctan2(q[:,1],q[:,0])); a,b,t=a[i],b[i],t[i]; return dict(P=P[i],B=X[1:][:,a]*(1-t)+X[1:][:,b]*t,bas=r['bas'])
def goi(s):
    sx=('nam','nu')[s]
    mo=NhanVat(M0,sx); m=may(mo); V=m['X'][0]; F=m['F']; N=phapw(V,F,m['noi']); g=np.sign(np.einsum('ij,ij->i',np.cross(V[F[:,0]],V[F[:,1]]),V[F[:,2]]).sum()); vF=m['vung'][F[:,0]]; tay=(m['ban'][F]>.3).any(1)|(vF==6)|(vF>7); da=m['vung']==0; lech=np.where(da&(cKDTree(V[(m['vung']==1)|(m['vung']==2)]).query(V)[0]<1.6),.7,.15)[:,None]; ao=np.where(m['ban']>.3,chekhuat(V,F,N*g),chekhuat(V,F[~tay],N*g,lech)); ao=np.where(m['vung']>7,chekhuat(V,F[(vF!=7)&(vF!=6)],N*g,lech),ao) if sx=='nam' else ao # tóc, râu cụ ông không tính bóng của mái tóc trẻ. bàn tay không in bóng lên đùi, chân mày không in bóng lên trán (trán lưới thưa, loang thành vết bẩn); da sát mép vải: bắn tia từ ngoài lớp vải, không thì hiện vạch đen
    if g<0: m['F']=F[:,[0,2,1]] # mặt quay ra ngoài
    Xw,noi,F,thu=xep(m); vung,E,uv,mau,canh,ao=(m[k][thu] if k!='ao' else ao[thu] for k in('vung','E','uv','mau','canh','ao')); lop=np.array([{0:0,1:1,2:1,11:1,12:1,5:2,6:3,7:4,8:5,9:6}[int(v)] for v in vung[F[:,0]]]); F=F[np.lexsort((F[:,0],lop))]; lop=np.sort(lop); assert abs(uv).max()<2,abs(uv).max()
    buf=bytearray(); n=len(mo.B); ps=np.full(n,1.); ps[24:32]=.08; ps[24+SX.index('scale_hip_width')]=ps[24+SX.index('scale_neck_length')]=.12; ps[32]=1e-3; ps[33:42]=.25; ps[42:]=1e-3
    meta=dict(gioi=sx,K=n,net=32,beo=42,bung=43,gu=44,gia=45,sau=GOC[sx]['sau'],ps=ps.tolist(),sai={**SAI,EO[1-s]:1.},xs=GOC[sx]['xs'],hs=GOC[sx]['hs'],H=round(float(mo.H),3),nhom=[[int((lop<k).sum()*3),int((lop==k).sum()*3)] for k in range(7)],vong={},mang={})
    def ghi(ten,a,kieu,ds=0): # hiệu số với dòng trước, số 16 bit tách byte thấp rồi byte cao
        a=np.asarray(a); a=a.reshape(a.shape[0],-1); z=np.round(a*ds).astype(np.int64) if ds else np.round(a).astype(np.int64); assert abs(z).max()<(32768 if ds else 65536),(ten,abs(z).max()); d=np.diff(z,axis=0,prepend=0).T.ravel(); o=len(buf); w=2 if kieu!='u8' else 1; u=(d&(0xffff if w==2 else 0xff)).astype(np.uint16 if w==2 else np.uint8); buf.extend(np.r_[(u&255).astype(np.uint8),(u>>8).astype(np.uint8)].tobytes() if w==2 else u.tobytes()); meta['mang'][ten]=[o,kieu,ds,a.shape[0],a.shape[1]]
    hang=lambda B:B.transpose(1,0,2).reshape(B.shape[1],-1); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
    ghi('v.goc',Xw[0],'i16',180); ghi('v.dang',hang(Xw[1:]),'i16',500); ghi('d.han',noi,'u16'); ghi('d.uv',uv,'i16',16000); ghi('d.ao',np.clip(ao,0,1)*255,'u8'); ghi('d.mau',srgb(mau)*255,'u8'); ghi('d.e',np.clip(E,-99,99),'i16',300); ghi('d.vung',vung,'u8'); ghi('d.tay',np.clip(canh,0,1)*255,'u8'); ghi('f',F,'u16')
    PR=[];BR=[];g0=0
    for k in('neck','chest','under','eothat','waist','hip','thigh','calf','arm','forearm'): r=vongngoai(mo,m,k) if k in('hip','thigh') or s and k in('chest','under') else mo.R[k]; PR.append(r['P']); BR.append(hang(r['B'])); meta['vong'][k]=[g0,len(r['P']),np.round(r['bas'],5).ravel().tolist()]; g0+=len(r['P'])
    dl=mo.delta[np.argsort(-mo.V0[mo.delta,0])[:40]]
    for k,i in(('vai',dl),('cao',np.array([mo.dinh,mo.san]))): PR.append(mo.V0[i]); BR.append(hang(mo.B[:,i])); meta['vong'][k]=[g0,len(i)]; g0+=len(i)
    ghi('r.goc',np.concatenate(PR),'i16',180); ghi('r.dang',np.concatenate(BR),'i16',500)
    js=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode(); raw=struct.pack('<I',len(js))+js+bytes(buf); gz=gzip.compress(raw,9,mtime=0); open(f'{sys.argv[1]}/nguoi-{sx}.bin.gz','wb').write(gz); print(sx,'đỉnh',len(noi),'hàn',Xw.shape[1],'mặt',len(F),'điểm vòng',g0,'| thô',len(raw)//1024,'KB, gzip',len(gz)//1024,'KB')
if __name__=='__main__': [goi(s) for s in(0,1)]
