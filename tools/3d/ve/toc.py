# Tìm những mặt tóc của lưới nằm trên chỗ ảnh vẽ là da (tóc mái, tóc mai) → goc/toc-bo-<giới>.json. Chạy sau khi có ảnh canh (khop.py) và lưới (luoi.mjs); xong chạy lại trai.py, luoi.mjs, nuong.py
import json,os,numpy as np,cv2; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; import nuong as N
for sex in ('nam','nu'):
    G=N.Gioi(sex); stt=json.load(open(f'{N.C}/n/{sex}-stt.json'))['toc']; X0,R=G.J['khung']['X0'],G.J['khung']['RONG']; F=[G.F[a//3:(a+l)//3] for a,l in G.J['nhom'][4:]]; f=np.vstack([x for x in F if len(x)]); so=np.concatenate([np.array(x,int) for x in stt if len(x)]); da=np.zeros(len(f)); thay=np.zeros(len(f)); w3=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]],float); w3/=w3.sum(1,keepdims=True)
    for ma in sorted(x[:-9] for x in os.listdir(N.C+'/g') if x.startswith(sex) and x.endswith('-phai.png') and '-gia' not in x):
        V=np.fromfile(f'{N.C}/n/{ma}.f32','<f4').reshape(len(G.goc),-1)
        for q in range(len(G.qua)):
            if G.qua[q]=='-sau': continue
            im=cv2.imread(f'{N.C}/g/{ma}{G.qua[q]}.png',-1).astype(np.float32); A=V[:,6+q*4:10+q*4]; P=np.einsum('ij,njk->nik',w3,A[f]); k=(P[...,3]>.25).all(1); x,y=P[...,0].ravel()*R+X0-.5,P[...,1].ravel()*im.shape[0]-.5; c=N.lay(im,x,y).reshape(len(f),4,4); c=np.where((c[...,3]>200)&(c[...,2]>105)&(c[...,2]-c[...,0]>32),1.,0.).mean(1); da+=c*k; thay+=k
    # Xét từng mặt, lọc bớt răng cưa bằng cách hỏi các mặt kề, rồi xét từng lọn
    ti=da/np.maximum(thay,1); han=G.han[f]; n=len(G.dau); A=coo_matrix((np.ones(len(f)*3),(np.r_[han[:,0],han[:,1],han[:,2]],np.r_[han[:,1],han[:,2],han[:,0]])),shape=(n,n)); lon=connected_components(A,directed=False)[1][han[:,0]]; bo=ti>.5
    B=coo_matrix((np.ones(len(f)*3),(np.repeat(np.arange(len(f)),3),han.ravel())),shape=(len(f),n)).tocsr(); K=B@B.T; dem=np.asarray(K.sum(1)).ravel()
    for _ in range(4): bo=np.asarray(K@bo.astype(float)).ravel()/dem>.5
    for l in np.unique(lon):
        k=lon==l; co=k&(thay>0)
        P=G.goc[f[k]]; mai=P[...,2].min()>2; bo[k]|=mai|(ti[k]>.35)|((P[...,1].mean(1)<152.5)&(ti[co].mean()>.3)) # cả lọn nằm trước trán là tóc mái; đuôi tóc mai nhọn cạnh tai cũng bỏ
        P=P.reshape(-1,3); print('  lọn',l,k.sum(),'mặt, màu da %.2f'%(ti[co].mean() if co.any() else 0),'bỏ',bo[k].sum(),'| x',P[:,0].min().round(1),P[:,0].max().round(1),'y',P[:,1].min().round(1),P[:,1].max().round(1),'z',P[:,2].min().round(1),P[:,2].max().round(1))
    bo=np.sort(so[bo]); json.dump([int(v) for v in bo],open(f'{N.D}/goc/toc-bo-{sex}.json','w')); print(sex,'mặt tóc',len(f),'bỏ',len(bo))
