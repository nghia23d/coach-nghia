# May đồ cho nhân vật Quaternius: da giữ uv (đỉnh tách theo đường nối), vải là lớp riêng; mọi đỉnh tuyến tính theo tham số
import numpy as np,scipy.sparse as sp; from scipy.sparse.csgraph import dijkstra,connected_components; from scipy.spatial import cKDTree; from nhanvat import ISX,CAO,CAP,DOC,tron; from luoi import npha,ke,vien,dothi; from docq import toc
def xe(X,F,noi,f):
    "cắt lưới dọc f=0, giữ hai bên đường nối uv khớp nhau. noi: số hiệu đỉnh đã hàn"
    h=f(X); E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); nw=noi.max()+1; ho=np.zeros(nw); ho[noi]=h; h=ho[noi]
    c=E[(h[E[:,0]]*h[E[:,1]])<0]; t=h[c[:,0]]/(h[c[:,0]]-h[c[:,1]]); ho[noi[c[t<.12,0]]]=0; ho[noi[c[t>.88,1]]]=0; h=ho[noi]
    c=E[(h[E[:,0]]*h[E[:,1]])<0]; dao=noi[c[:,0]]>noi[c[:,1]]; c[dao]=c[dao][:,::-1]; t=h[c[:,0]]/(h[c[:,0]]-h[c[:,1]]); n=X.shape[1]; moi={(int(min(a,b)),int(max(a,b))):n+i for i,(a,b) in enumerate(c)}; X=np.concatenate([X,X[:,c[:,0]]*(1-t)[None,:,None]+X[:,c[:,1]]*t[None,:,None]],1)
    _,i=np.unique(noi[c[:,0]].astype(np.int64)*nw+noi[c[:,1]],return_inverse=True); noi=np.r_[noi,nw+i.ravel()]; h=np.r_[h,np.zeros(len(c))]; g=lambda a,b:moi[(min(a,b),max(a,b))]; s=np.sign(h[F]); qua=(s.min(1)<0)&(s.max(1)>0); them=[]
    for a,b,d in F[qua].tolist():
        for _ in range(3):
            if h[a]*h[b]<0 and h[a]*h[d]<0: p,q=g(a,b),g(a,d); them+=[(a,p,q),(p,b,d),(p,d,q)]; break
            if h[a]==0 and h[b]*h[d]<0: p=g(b,d); them+=[(a,b,p),(a,p,d)]; break
            a,b,d=b,d,a
    F=np.concatenate([F[~qua],np.array(them,int).reshape(-1,3)]); m=h[F]; return X,F,noi,np.where(m.max(1)>0,1,-1)
KT={k:dict(cap=CAP[k],ong=o) for k,o in(('nam',.393),('nu',.408))} # cạp quần, gấu quần (phần chiều cao)
VAI={1:dict(la=40,day=.24,mep=.12),2:dict(la=24,day=.24,mep=.12)}
MAY={'nam':1.7049,'nu':1.666} # trong mảng chân mày: đỉnh cao hơn mức này là chân mày, thấp hơn là viền mi
RON={'nam':.624,'nu':.619} # độ cao rốn trong ảnh da; đầu gối và rốn luôn giữ chút nét vẽ
def nghieng(do,day,mi,tren): # mi: viền mi dài tới đâu (cm từ giữa mặt). tren: đỉnh thuộc chân mày; còn lại là viền mi, phải nằm yên trên mí mắt. chân mày: đầu trong nâng lên một chút cho nét mặt hiền (nâng nhiều thì thành buồn); day: độ dày, thon dần về hai đầu
    def f(Y):
        Y=Y.copy()
        for d in(1,-1): m=(Y[:,0]*d>0)&tren; c=Y[m].mean(0); a=np.radians(-do)*d; x,y=Y[m,0]-c[0],Y[m,1]-c[1]; u=x*d/abs(x).max(); tb=np.polyval(np.polyfit(x,y,2),x); y=tb*.85+(y-tb)*day*(1-.5*tron((-u-.3)/.7)-.45*tron((u-.35)/.65)); Y[m,0]=c[0]+x*np.cos(a)-y*np.sin(a); Y[m,1]=c[1]+x*np.sin(a)+y*np.cos(a)
        for d in(1,-1): m=(Y[:,0]*d>0)&~tren; x=Y[m,0]*d; Y[m,0]=d*np.where(x>mi,mi+(x-mi)*.35,x); # đuôi mắt kẻ dài quá thì nhìn dữ
        n=Y-Y.mean(0)+[0,0,7]; return Y+tren[:,None]*[0,.28,0]+(.14-.18*tren*(do>1)*np.exp(-((abs(Y[:,0])-2.7)/1.7)**4))[:,None]*n/np.linalg.norm(n,axis=1,keepdims=True) # nhích khỏi da, kẻo người béo thì đuôi mày chìm vào thái dương; giữa chân mày nam vốn dày 4 mm, ấn lại sát da kẻo nhìn nghiêng thấy vểnh ra
    return f
def motbui(t): # tóc nữ: gói có sẵn hai búi hai bên, bỏ một, xoay búi kia ra sau đầu thành búi cao cho lộ cổ, gáy, vai
    V,F=t['V']*100,t['F']; q=np.unique(np.round(V,3),axis=0,return_inverse=True)[1].ravel(); f=q[F]; g=connected_components(sp.coo_matrix((np.ones(2*len(f)),(f[:,[0,1]].ravel(),f[:,[1,2]].ravel())),shape=(len(V),)*2),False)[1][q]; c={k:V[g==k].mean(0) for k in np.unique(g)}; a,b=max(c,key=lambda k:c[k][0]),min(c,key=lambda k:c[k][0]); m=g==a; r=np.arctan2(c[a][0],-c[a][2]); x,y,z=((V[m]-c[a])*.86).T; V[m]=np.stack([x*np.cos(r)+z*np.sin(r),y,z*np.cos(r)-x*np.sin(r)],1)+[0,179.2,-8.6]; bo=[b]; dai=[k for k in c if 100<(g==k).sum()<600 and k not in(a,b) and V[g==k][:,1].min()<163]
    for k in dai: n=g==k; y=V[n,1]; m0,ne=(168.5,.5) if abs(V[n,0]).max()>8 else (171,.55); u=np.maximum(m0-y,0); V[n,1]=y+u*(1-ne); V[n,2]-=.12*u*(abs(V[n,0])>4)
    # hai lọn mai và lọn mái dài: rút ngắn, đẩy về phía tai cho lộ mắt
    return {**t,'V':V/100,'F':F[~np.isin(g[F[:,0]],bo)]}
def may(mo,**kt):
    sx=mo.sx; H=mo.H; J=mo.J; j=mo.j; K={**KT[sx],**kt}; noi=mo.noi; F=mo.Fuv; F=F[(noi[F[:,0]]!=noi[F[:,1]])&(noi[F[:,1]]!=noi[F[:,2]])&(noi[F[:,0]]!=noi[F[:,2]])]
    X=np.concatenate([mo.V0[None],mo.B])[:,noi]; giu=mo.W[:,[i for i,t in enumerate(mo.ten_x) if any(z in t for z in('Head','hand','thumb','index','middle','ring','pinky','foot','ball'))]].sum(1); giu=tron((giu-.3)/.6); P=mo.V0; o=lambda c,r,a:a*np.exp(-.5*(((P-c)/r)**2).sum(1)); C=CAO[sx]; kn=mo.J[j['l_lowleg']] # giu: 1 = mặt, bàn tay, bàn chân giữ cả màu lẫn vân; tới 0,5 = gối, rốn, núm vú chỉ giữ màu (vân ở đó làm người béo lộ bờ cơ)
    for d in(1,-1): giu=np.maximum(giu,o([d*kn[0],C['knee']*H,0],[9,7,1e9],.3)*(1-mo.tay))
    giu=np.maximum(giu,o([0,RON[sx]*H,9],[2.6,2.6,6],.5)*(1-mo.tay))
    for d in(1,-1): giu=np.maximum(giu,o([d*12.3,.7377*H,7.6],[1.7,1.7,4],.5)*(sx=='nam')) # núm vú nam
    giu=np.minimum(giu,mo.catnoi()); phu=np.zeros((2,len(noi),3)); phu[0,:,0]=giu[noi]; phu[0,:,1]=mo.damvan((1-np.clip(1.6*mo.dau,0,1)*(1-giu))*np.maximum(mo.catnoi(4,-1),giu),giu)[noi]; phu[0,:,2]=mo.W[:,[i for i,t in enumerate(mo.ten_x) if any(z in t for z in('hand','thumb','index','middle','ring','pinky'))]].sum(1)[noi]; phu[1,:,0]=mo.tay[noi]; phu[1,:,1:]=mo.uv; X=np.concatenate([X,phu]); xa=99.; T=lambda X:X[-1,:,0]>.5; p=lambda X:X[0].T; vung=np.zeros(len(F),int)
    def xet(so,fs,het=.5):
        nonlocal X,F,noi,vung; m=vung==0; P=F[m]; FF=[F[~m]]; VV=[vung[~m]]
        for f in fs: X,P,noi,s=xe(X,P,noi,f); FF.append(P[s<0]); VV.append(np.zeros((s<0).sum(),int)); P=P[s>0]
        t=X[-1,:,0][P].mean(1)>het; FF+=[P[t],P[~t]]; VV+=[np.zeros(t.sum(),int),np.full((~t).sum(),so)]; F=np.concatenate(FF); vung=np.concatenate(VV)
    def cap(X): x,y,z=p(X); return np.where(T(X),-xa,K['cap']*H-DOC*z-y)
    def ong(X): x,y,z=p(X); return np.where(T(X),-xa,y-(K['ong']*H+.14*(abs(x)-9)))
    xet(1,[cap,ong])
    if sx=='nu':
        s=J[j['l_uparm']]; q=.6655*H; e=lambda X,c,r:(((abs(X[0,:,0])-c[0])/r[0])**2+((X[0,:,1]-c[1])/r[1])**2+((X[0,:,2]-c[2])/r[2])**2)**.5
        fa=[lambda X:np.where(X[0,:,1]>.86*H,-xa,X[0,:,1]-(q-.05*X[0,:,2])),lambda X:((((X[0,:,0]/9.2)**2+(np.minimum(X[0,:,1]-.86*H,0)/13.6)**2+((X[0,:,2]-1.5)/15)**2)**.5)-1)*9,lambda X:(e(X,(s[0]+1.8,s[1]-2.8,s[2]),(5.6,11.5,15))-1)*6]; xet(2,fa,.62)
    # mép cắt trượt về giữa hai đỉnh kề cho đường may mượt (làm trên đỉnh đã hàn)
    k=X.shape[0]; nw=noi.max()+1; dd=np.zeros(nw,int); dd[noi]=np.arange(len(noi)); XW=X[:,dd]
    for so in VAI:
        if not(vung==so).any(): continue
        b=vien(noi[F[vung==so]]); A=sp.coo_matrix((np.ones(2*len(b)),(np.r_[b[:,0],b[:,1]],np.r_[b[:,1],b[:,0]])),shape=(nw,nw)).tocsr(); m=np.unique(b); A=A[m]; A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
        for t in(.5,-.53)*4: # bước lùi giữ nguyên vòng: chỉ lấy trung bình thì mép vải bị siết nhỏ 6%, quần áo phồng phía trên mép
            for c in range(k-1): XW[c][m]+=t*(A@XW[c]-XW[c][m])
    X[:-1]=XW[:-1][:,noi]; huong=np.sign(np.einsum('ij,ij->i',np.cross(XW[0][noi[F[:,0]]],XW[0][noi[F[:,1]]]),XW[0][noi[F[:,2]]]).sum())
    XX=[];FF=[];VG=[];E=[];U=[];NO=[];CT=[]; n0=0; nn=0
    def them(Xm,Fm,so,e,uv=None,no=None,ct=None): # ct: phần theo cánh tay (0–1), để web khép tay sát người
        nonlocal n0,nn; n=Xm.shape[1]; XX.append(Xm); FF.append(Fm+n0); VG.append(np.full(n,so)); E.append(e); CT.append(np.zeros(n) if ct is None else ct); U.append(np.zeros((n,2)) if uv is None else uv); no=np.arange(n) if no is None else np.unique(no,return_inverse=True)[1].ravel(); NO.append(no+nn); nn+=no.max()+1; n0+=n
    gon=lambda Fm:(lambda u,i:(u,i.reshape(Fm.shape)))(*np.unique(Fm,return_inverse=True)); u,f=gon(F[vung==0]); u0,f0,uv0=u,f,X[-1,u,1:]; them(X[:-2][:,u],f,0,X[-2][u,:2],X[-1,u,1:],noi[u],X[-1,u,0])
    for so,O in VAI.items():
        if not(vung==so).any(): continue
        u,f=gon(noi[F[vung==so]]); Y=XW[:-2][:,u].copy(); G0=Y.copy(); n=len(u); b=vien(f); mep=np.zeros(n,bool); mep[b.ravel()]=True; A=ke(f,n); D=dijkstra(dothi(f,Y[0]),indices=np.where(mep)[0],min_only=True); S0=Y[0].copy(); w=np.clip(D/3,0,1)*.6; W=sp.diags(w); T_=sp.identity(n)-W+W@A
        def la(Z):
            for _ in range(O['la']): Z=T_@Z
            return Z
        Y[0]=la(S0) # chỉ là phẳng dáng gốc: là cả các trường thì người béo có vòng mông trên quần nhỏ hơn số đo
        for _ in range(2 if so==1 else 0): Y[0]+=la(S0-Y[0]) # trả lại dáng lớn (hông, đùi), chỉ bỏ nếp nhỏ
        yh=Y[0,:,1]-mo.V0[mo.hang][1]-(5.5 if sx=='nam' else 3.); ph=np.exp(-.5*((Y[0,:,0]/8)**2+(yh/np.where((yh>0)&(sx=='nu'),3.6,7.5))**2+((Y[0,:,2]-7)/8)**2))*tron((D-3)/6) if so==1 else .9*np.exp(-.5*((Y[0,:,0]/4.5)**2+((Y[0,:,1]/H-.717)*30)**2))*tron(Y[0,:,2]/4)*tron((D-1.5)/4); T_=sp.identity(n)-sp.diags(ph*.6)+sp.diags(ph*.6)@A # háng, giữa ngực: vải căng phẳng, không bó theo cơ thể; nữ thì dừng dưới bụng dưới, lan lên nữa là vải lún thành bậc dưới cạp quần
        for _ in range(180 if so==1 else 50): Y[0]=T_@Y[0]
        if so==1 and sx=='nu': # người béo: bụng dưới sệ trong quần rồi thụt gắt vào bẹn, nhìn nghiêng như độn đồ. Vải căng qua chỗ thụt: là phẳng phần béo thêm ở trước, dưới cạp
            hh=S0[:,1]/H; pb=tron((hh-.45)/.03)*tron((.556-hh)/.03)*np.exp(-.5*(S0[:,0]/9.)**2)*tron(S0[:,2]/3)*tron((D-1)/3); Tb=sp.identity(n)-sp.diags(pb*.6)+sp.diags(pb*.6)@A
            for _ in range(160): Y[1:]=np.stack([Tb@y for y in Y[1:]])
        if so==1: x,y,z=Y[0].T; Y[0,:,2]+=1.1*np.exp(-.5*(x/1.5)**2)*tron((.565-y/H)/.05)*tron((y/H-.468)/.03)*tron((-z-3)/4) # rãnh nhẹ giữa hai bên mông, không thì sau lưng quần phẳng như tấm ván
        t=tron(D/2.5)[:,None]; N=(npha(Y[0],f)*t+npha(S0,f)*(1-t))*huong; Lb=sp.coo_matrix((np.ones(2*len(b)),(np.r_[b[:,0],b[:,1]],np.r_[b[:,1],b[:,0]])),shape=(n,n)).tocsr(); Lb=sp.diags(1/np.maximum(1,np.asarray(Lb.sum(1)).ravel()))@Lb
        for _ in range(12): N[mep]=.4*N[mep]+.6*(Lb@N)[mep]
        N/=np.linalg.norm(N,axis=1,keepdims=True); sau=np.maximum(0,((S0-Y[0])*N).sum(1))*(1-ph)
        for _ in range(4): sau=np.maximum(sau,.5*sau+.5*(A@sau))
        t=tron(D/1.6); Y[0]+=N*(sau*np.clip(D/2,0,1)+O['mep']+(O['day']-O['mep'])*t)[:,None]
        x,y,z=Y[0].T; kc=(K['cap']*H-DOC*z-y) if so==1 else (y-(.6655*H-.05*z)) # cách cạp quần / cách gấu áo (cm), tính theo vị trí vải cuối cùng cho đường kẻ thẳng
        if so==1: dm=np.minimum(kc,y-(K['ong']*H+.14*(abs(x)-9)))
        else: YY=np.concatenate([Y[:1],np.zeros_like(Y[:1])]); dm=np.minimum(kc,fa[1](YY)) # nách áo không kẻ đường may: chỗ đó lưới thưa, nét bị gãy khúc
        mE=np.stack([dm,kc],1); ct=XW[-1][u,0]; them(Y,f,so,mE,ct=ct)
        m=np.unique(b); vt={int(v):i for i,v in enumerate(m)}; q=len(m); Xi=G0[:,m].copy(); Xi[0]-=N[m]*.12; bb=np.array([(vt[a],vt[c]) for a,c in b.tolist()]); them(np.concatenate([Y[:,m],Xi],1),np.concatenate([np.stack([bb[:,0],bb[:,0]+q,bb[:,1]],1),np.stack([bb[:,1],bb[:,0]+q,bb[:,1]+q],1)]),so+10,np.r_[mE[m],mE[m]],ct=np.r_[ct[m],ct[m]])
    than=len(np.concatenate(VG)) # tới đây là thân; sau đây là mắt, mày, tóc: đi theo đầu
    G=mo.G; dv0=mo.dv-(0,mo.y0,0); Bm=np.concatenate([G['MD'][:mo.nd],G['ME'][ISX]]); hs=mo.dau>.9; Pd=mo.X[hs]; ddv=dv0[hs]; kd=cKDTree(Pd); Bd=mo.B[:,hs]
    def gandau(V,Fm,so,uv,sua=None,nan=lambda Y:Y):
        tren=V[:,1]>MAY[sx] # cờ gửi web: chân mày .5, viền mi 1 (web tự tô màu), còn lại 0
        Y=G['dinhdau'](V)[0]; Y=Y if sua is None else sua(Y); d,i=kd.query(Y,k=40); w=1/(d+.6)**2; w/=w.sum(1,keepdims=True); c=Y.mean(0); B=(Bd[:,i]*w[None,:,:,None]).sum(2); b0=(ddv[i]*w[:,:,None]).sum(1); v,no=np.unique(np.round(V,5),axis=0,return_inverse=True); them(np.concatenate([nan(mo.phongdau(Y+b0))[None],B]),Fm,so,np.c_[np.where(tren,.5,1.)*(so==6),0*d[:,0]],uv,no.ravel())
    L=G['L']; gandau(L['mat']['V'],L['mat']['F'],5,L['mat']['uv']); gandau(L['may']['V'],L['may']['F'],6,L['may']['uv'],nan=mo.nanmat,sua=nghieng(*((3.4,.46,5.2,L['may']['V'][:,1]>MAY[sx]) if sx=='nam' else (.6,.5,5.2,L['may']['V'][:,1]>MAY[sx])))); t=toc('Hair_SimpleParted') if sx=='nam' else motbui(toc('Hair_Buns')); gandau(t['V'],t['F'],7,t['uv'])
    def ep(Y,k=.5): # ép tóc xuống sát đầu: chỉ giữ một phần khoảng cách từ da đầu ra, tính theo tia từ giữa mái tóc
        c=Y.mean(0); u=Y-c; r=np.linalg.norm(u,axis=1); u/=r[:,None]; U=Pd-c; R=np.linalg.norm(U,axis=1); d,i=cKDTree(U/R[:,None]).query(u,k=12); w=1/(d+.03)**2; s=(R[i]*w).sum(1)/w.sum(1); return c+u*np.where(r>s,s+(r-s)*k,r)[:,None]
    if sx=='nam': t=toc('Hair_SimpleParted'); gandau(t['V'],t['F'],8,t['uv'],sua=ep) # người lớn tuổi: cũng mái tóc đó, ép thấp xuống; web đổi theo tuổi
    # màu da nền: lấy từ ảnh da, bỏ chỗ quần áo vẽ sẵn, loang mượt trên mặt da (không lộ đường nối uv)
    zz=np.load(f'tex/mau-{sx}.npz'); a=zz['a']/255.; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); xam=zz['xam']; g=noi[u0]; q=np.clip((uv0*1024).astype(int),0,1023); cs=a[q[:,1],q[:,0]]; w0=1.-xam[q[:,1],q[:,0]]; lk,li=np.unique(g,return_inverse=True); li=li.ravel(); nl=len(lk); W0=np.bincount(li,w0,nl); C=np.stack([np.bincount(li,cs[:,c]*w0,nl) for c in range(3)],1); fl=li[f0]; Ak=ke(fl,nl); ok=W0>0; C[ok]/=W0[ok,None]; C[~ok]=C[ok].mean(0); w1=ok*1.
    for _ in range(80): C=.35*C+.65*(Ak@(C*w1[:,None]))/np.maximum(Ak@w1,1e-3)[:,None]; w1=np.maximum(w1,(Ak@w1>0)*1.)
    P=X[0,u0].copy(); P[:,0]=abs(P[:,0]); el,sh=J[j['l_lowarm']],J[j['l_uparm']]; o=lambda c,r:np.exp(-.5*(((P-c)/r)**2).sum(1)); do=.9*o([kn[0],.288*H,kn[2]+5],[4.5,4.5,6])+.8*o(el+[1.5,.5,-4],[4,4.5,4.5])+.45*o(sh+[2.5,4,0],[6,4.5,7])+.3*o([0,.79*H,8],[9,7,8]) # gối, khuỷu, vai, trên ngực ửng hồng hơn; nang: cẳng tay, cẳng chân rám hơn thân (bàn tay, bàn chân: suada() trong anh.py). Không có thì da một màu như nhựa
    mau=np.zeros((n0,3)); nang=np.maximum(tron((X[-1,u0,0]-.5)/.4)*tron((sh[1]-13-P[:,1])/11),tron((.31*H-P[:,1])/(.06*H))*(X[-1,u0,0]<.3)); mau[:len(u0)]=C[li]*(1-do[:,None]*[.0,.13,.17])*(1-nang[:,None]*[.04,.065,.09]); ban=np.zeros(n0); ban[:len(u0)]=X[-2,u0,2]; tay=np.zeros(n0); tay[:len(u0)]=X[-1,u0,0]
    return dict(mau=mau,ban=ban,tay=tay,canh=np.concatenate(CT),X=np.concatenate(XX,1),F=np.concatenate(FF),vung=np.concatenate(VG),E=np.concatenate(E),uv=np.concatenate(U),noi=np.concatenate(NO),than=than,H=H)
def phapw(V,F,noi): g=noi.max()+1; f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros((g,3)); [np.add.at(N,noi[F[:,k]],f) for k in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; return N[noi]
