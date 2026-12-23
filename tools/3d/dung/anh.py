# python anh.py <thư mục ra>: ảnh da, vân, mắt, tóc cho web: vá chỗ quần áo vẽ sẵn, thu về 1024, đổi sang webp
import cv2,numpy as np,os,sys; from docq import Q,nguoi; from noi import doc; from nhanvat import NhanVat,tron; Q+='Base Characters/'; os.makedirs('tex',exist_ok=True); RA=sys.argv[1]; O=lambda n,a,q:(cv2.imwrite(f'{RA}/{n}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q]),print(n,a.shape,os.path.getsize(f'{RA}/{n}.webp')//1024,'KB'))
def cho(sx,*k): # vùng trên ảnh da (0–1) của các đỉnh gắn với xương có tên trong k
    L,_,ten=nguoi(sx); T=L['than']; w=np.zeros(len(T['V'])); [np.add.at(w,np.arange(len(w)),T['W'][:,c]*np.isin(T['J'][:,c],[i for i,t in enumerate(ten) if any(q in t for q in k)])) for c in range(4)]; m=np.zeros((1024,1024),np.uint8)
    for f in T['F'][(w[T['F']]>.5).all(1)]: cv2.fillConvexPoly(m,np.round(T['uv'][f]*1024).astype(np.int32),255)
    return m
RON={'nam':(131,479),'nu':(151,416)}
X,Y=np.meshgrid(np.arange(1024),np.arange(1024))
def mem(a,n): # nam: bờ ngoài múi bụng vẽ quá gắt, đèn chiếu chéo nhìn như vết bầm; lòng ngực có nét cọ chéo nhìn như vết xước (chừa núm vú)
    if n!='nam': return a
    w=.85*sum(np.exp(-.5*(((X-x)/12)**4+((Y-516)/42)**4)) for x in(88,185)); v=np.exp(-((X-137)/112.)**8-((Y-612)/60.)**6)*(1-sum(np.exp(-(((X-x)**2+(Y-y)**2)/110.)**2) for x,y in((81,592),(192,586)))); w=np.maximum(w,v)[...,None]; return a*(1-w)+cv2.GaussianBlur(a,(0,0),9)*w
def suada(a,n): # bàn tay, bàn chân cùng tông với cẳng tay, bắp chân; rốn rõ hơn; mảng râu nam nhạt bớt; môi nữ hồng hơn
    a=a.astype(np.float32); tb=lambda m:np.median(a[m>0],0)
    for x,y in((('hand','thumb','index','middle','ring','pinky'),('lowerarm',)),(('foot','ball'),('calf',))): m=cho(n,*x); g=(m>0).astype(np.float32); mo=lambda z:cv2.GaussianBlur(z,(0,0),13); thap=mo(a*g[...,None])/np.maximum(mo(g),.02)[...,None]; k=tb(cho(n,*y))/np.maximum(thap,20)*[.91,.935,.96]; w=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9))),(0,0),4)[...,None]/255.; a*=1+(k-1)*w*.75
    a=mem(a,n); x,y=RON[n]; e=lambda dx,dy,p,q:np.exp(-.5*(((X-x-dx)/p)**2+((Y-y-dy)/q)**2)); a*=(1-np.clip(.58*e(0,0,1.25,3.3)+.3*e(0,-3.2,2.8,1.)+.1*e(0,-1,5.5,5.5),0,.8)[...,None]*[1.1,1,.8])*(1+.12*e(0,6.2,3.2,1.6))[...,None]
    L=lambda z:z@np.array([.11,.59,.3],np.float32); o=lambda x,y,p,q:np.exp(-((X-x)/p)**4-((Y-y)/q)**4)
    def ve(a,w,ma,k,giu=.45): w=cv2.GaussianBlur(w.astype(np.float32),(0,0),5)[...,None]*k; return a*(1-w)+w*ma*(L(cv2.GaussianBlur(a,(0,0),2))/L(ma))[...,None]**giu # kéo vùng w về màu da ma, giữ lại một phần sáng tối
    if n=='nam': ma=np.median(a[222:240,110:130].reshape(-1,3),0); a=ve(a,np.exp(-((X-190)/112.)**6-((Y-300)/52.)**6)*(1-o(187,273,40.,12.)),ma,.62); a=ve(a,o(190,235,36.,17.),ma,.5); a=ve(a,o(190,172,40.,14.),ma,.6); a=ve(a,(o(138,164,34.,15.)+o(240,164,34.,15.)).clip(0,1)*(1-o(138,183,21.,14.)-o(240,183,21.,14.)).clip(0,1),ma,.7) # râu, mũi đỏ, hốc mắt trong, mí trên
    else: ma=np.median(a[196:212,95:120].reshape(-1,3),0); a=ve(a,o(188,182,34.,34.),ma,.6); a=ve(a,(o(135,178,54.,32.)+o(241,178,54.,32.)).clip(0,1)*(1-o(135,181,26.,13.)-o(241,181,26.,13.)).clip(0,1),ma,.92,.12); a=ve(a,o(188,226,34.,12.),ma,.45); a*=1+np.exp(-.5*(((X-189)/21)**4+((Y-270)/8.5)**4))[...,None]*(np.array([.92,.88,1.05])-1); a*=1+(np.exp(-.5*(((X-189)/18)**4+((Y-263)/4.5)**4))*.28)[...,None]; w=o(189,273,30.,9.)[...,None]; a=a*(1-w)+cv2.GaussianBlur(a,(0,0),sigmaX=7,sigmaY=1.2)*w*.9; a=ve(a,(o(147,270,11.,9.)+o(231,270,11.,9.)).clip(0,1),np.median(a[262:276,120:134].reshape(-1,3),0),.8); w=np.exp(-((X-189)/30.)**4-((Y-258)/7.)**4)[...,None]; a=a*(1-w)+np.minimum(a,cv2.GaussianBlur(a,(0,0),2.6))*w; a*=1+np.exp(-((X-189)/27.)**4-((Y-277)/7.5)**4)[...,None]*(np.array([.86,.84,.95])-1) # viền sáng trên môi trên và môi dưới quá sáng: nhìn xa thành trề môi; hai vệt tối dọc sống mũi, quầng mắt; môi hồng hơn, bỏ vạch bóng son (nhìn xa như răng), bỏ vệt sậm ở khóe
    return np.clip(a,0,255).astype(np.uint8)
def rai(uv,F,A): # rải các đại lượng của đỉnh lên ảnh da, nội suy trong từng tam giác
    O=np.zeros((1024,1024,A.shape[1]),np.float32); co=np.zeros((1024,1024),bool); p=uv*1024-.5
    for f in F:
        a,b,c=p[f]; x0,y0=np.maximum(np.floor(p[f].min(0)).astype(int),0); x1,y1=np.minimum(np.ceil(p[f].max(0)).astype(int),1023); D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); v=((gx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(gy-a[1]))/D; w=((b[0]-a[0])*(gy-a[1])-(gx-a[0])*(b[1]-a[1]))/D; m=(v>-.02)&(w>-.02)&(v+w<1.02); y,x=gy[m],gx[m]; O[y,x]=(1-v[m]-w[m])[:,None]*A[f[0]]+v[m][:,None]*A[f[1]]+w[m][:,None]*A[f[2]]; co[y,x]=True
    return O,co
def them(n): # độ dốc của khối cơ thân nam (kèm vùng thay thế) và xương đòn, dựng riêng rồi tính trên từng điểm ảnh
    mo=NhanVat(dict(np.load('mh15.npz')),n); P,co=rai(mo.uv,mo.Fuv,np.c_[mo.V0,mo.tay][mo.noi]); x,y,z,tay=abs(P[...,0]),P[...,1]*169/mo.H,P[...,2],P[...,3]; G=lambda a,s:cv2.GaussianBlur(a,(0,0),s); m=cv2.erode(co.astype(np.uint8),np.ones((5,5))); g=lambda t,s:np.exp(-.5*(t/s)**2)
    def doc_(h,m,v,s): m=m.astype(np.float32); d=np.stack([np.gradient(h,axis=a)/np.maximum(np.linalg.norm(np.gradient(P[...,:3],axis=a),axis=2),.05) for a in(1,0)],2).astype(np.float32); lay=lambda q,s:G(q*(m if q.ndim<3 else m[...,None]),s)/np.maximum(G(m,s) if q.ndim<3 else G(m,s)[...,None],1e-3); rong=m[...,None]>0; return np.where(rong,lay(d,s),lay(d,4)),np.where(rong[...,0],G(v.astype(np.float32),2),lay(v.astype(np.float32),4))[...,None] # nới ra ngoài mép mảnh ảnh cho liền qua đường nối
    d=y-138-2.6*tron((x-2)/9); don=tron((x-1.2)/1.5)*tron((15.5-x)/4)*(.6*g(d,.65)-.35*g(d-1.9,1.)*tron((x-3)/2)); Q_=P[...,:3].reshape(-1,3); chi=np.maximum(np.clip((tay-.1)/.2,0,1),np.clip((84-y)/4,0,1)*(tay<.1)); return *doc_(np.reshape(mo.tac(Q_,tay.ravel())+np.where(tay.ravel()>.3,1.4 if n=='nam' else 1,1)*mo.tacchi(Q_,tay.ravel(),nhe=.7),x.shape),m,np.maximum(chi,(n=='nam')*np.clip((y-91)/3,0,1)*np.clip((145-y)/4,0,1)),2.),*doc_(don,m,(z>0)*np.clip((18.5-x)/2,0,1)*np.clip((y-134)/2,0,1)*np.clip((147-y)/2,0,1),1.5)
def van(n): # vân nổi: thân lấy khối cơ đã lọc nét mảnh, mặt, bàn tay, bàn chân giữ nguyên. Kênh thứ ba là bóng khe giữa các khối cơ (z tính lại được từ x, y)
    O,S,d,_=doc(n); w=cv2.GaussianBlur(cv2.dilate(cho(n,'Head','hand','thumb','index','middle','ring','pinky','foot','ball'),np.ones((7,7))),(0,0),5)[...,None]/255.; O*=1.5; O/=np.maximum(1,np.linalg.norm(O,axis=2,keepdims=True)/.55)**.7
    if n=='nam': S*=1-(.75*sum(np.exp(-((X-x)/11.)**4-((Y-276)/11.)**4) for x in(149,229))+.8*sum(np.exp(-((X-x)/10.)**4-((Y-238)/8.)**4) for x in(178,200)))[...,None]
    if n=='nu': S*=1-(.9*np.exp(-((X-187)/11.)**4-((Y-248)/12.)**4)+.85*sum(np.exp(-((X-x)/9.)**4-((Y-274)/8.)**4) for x in(151,227)))[...,None] # nét đứng dưới mũi, hai lỗ lõm ở khóe miệng
    S*=1-((.85 if n=='nu' else .55)*np.exp(-((X-189)/30.)**4-((Y-291-.012*(X-189)**2)/7.)**4))[...,None] # nếp cong úp dưới môi dưới: để nguyên thì nhìn xa thành miệng mếu
    N,k,D,kd=them(n); O=O*(1-k)+.75*N*k+D*kd
    G=O*(1-w)+S*w; m=(d>0).astype(np.float32); mo=lambda z,s:cv2.GaussianBlur(z*m,(0,0),s)/np.maximum(cv2.GaussianBlur(m,(0,0),s),.05); k=np.gradient(G[...,0],axis=1)+np.gradient(G[...,1],axis=0); k=np.maximum(mo(k,1.5)*4+mo(k,4)*5,0); N=np.stack([-G[...,0],G[...,1],np.ones(d.shape)],2); N/=np.linalg.norm(N,axis=2,keepdims=True)
    return np.stack([(1-.35*np.tanh(k*1.1))*255,(N[...,1]+1)*127.5,(N[...,0]+1)*127.5],2).round().clip(0,255).astype(np.uint8)
for n,p in(('nam','Textures/T_Superhero_Male_Ligh.png'),('nu','Textures/T_Superhero_Female_Light_BaseColor.png')):
    a=cv2.resize(cv2.imread(Q+p),(1024,1024),interpolation=cv2.INTER_AREA); f=a.astype(int); xam=(f.max(2)-f.min(2)<26)&(f.max(2)>90); xam=cv2.morphologyEx(xam.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5))); xam=cv2.dilate(xam,np.ones((9,9))); a=suada(cv2.inpaint(a,xam*255,3,cv2.INPAINT_TELEA),n); np.savez_compressed(f'tex/mau-{n}.npz',a=a[:,:,::-1],xam=xam>0); O('da-'+n,a,92)
    O('van-'+n,van(n),93)
m=cv2.resize(cv2.imread(Q+'Godot - UE/T_Eye_Brown.png'),(256,256),interpolation=cv2.INTER_AREA).astype(np.float32); x,y=np.meshgrid(np.arange(256)-127.5,np.arange(256)-128.); r=np.hypot(x,y)/31.; h=lambda a,b:tron((a-r)/b)[...,None] # tròng mắt vẽ lại, to hơn 15%: ảnh gốc có đốm trắng ngay giữa, nhìn xa thì mắt bạc và đục
nau=np.array([16,34,66.])*(.75+.75*tron((y/31.+.6)/1.4))[...,None]; tr=nau*(1-.72*tron((r-.78)/.2))[...,None]; tr=tr*(1-h(.5,.14))+5*h(.5,.14); m=m*.9*(1-h(1.06,.12))+tr*h(1.06,.12); m+=(225-m)*.9*np.exp(-(((x+9)**2+(y+11)**2)/20.)**2)[...,None]; O('mat',m.clip(0,255).astype(np.uint8),90)
def toc(k): # tóc: thêm sợi chạy dọc theo lọn (lọn xếp đứng trong ảnh), khe giữa các lọn tối hơn theo bản đồ nổi; không có thì nhìn như nhựa
    P=Q+f'../Hairstyles/Origin at 0/glTF (Godot)/T_Hair_{k}_'; doc_=lambda t:cv2.resize(cv2.imread(P+t+'.png')[...,:3],(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32); a=doc_('BaseColor'); z=doc_('Normal')[...,:1]/127.5-1; r=np.random.default_rng(5)
    def h(x,y): n=cv2.GaussianBlur(r.standard_normal((1024,1024)).astype(np.float32),(0,0),sigmaX=x,sigmaY=y); return (n/n.std())[...,None]
    b=a*(.55+.45*np.clip(z,0,1)**2)*np.exp(.17*h(1.7,60)+.09*h(5,90)); return cv2.resize(np.clip(b*a.mean()/b.mean(),0,255),(512,512),interpolation=cv2.INTER_AREA).astype(np.uint8)
for k,n in((1,'nam'),(2,'nu')): O(f'toc-{n}',toc(k),84)

# nếp nhăn người lớn tuổi, dùng chung hai giới (hai ảnh da xếp mặt gần trùng nhau): nhân vào màu da, 128 = giữ nguyên. Tọa độ là điểm ảnh trên ảnh da 1024, vùng x 20–368, y 51–379
def nep():
    s=6; W,H=int(348.16*s/4)*4,int(327.68*s/4)*4; V=np.zeros((H,W),np.float32)
    def net(P,day,dam): # đường cong mượt qua các điểm, nhạt dần ở hai đầu
        P=np.array(P,float); t=np.linspace(0,1,len(P)); u=np.linspace(0,1,160); c=[np.polyfit(t,P[:,k],min(4,len(P)-1)) for k in(0,1)]; x,y=((np.polyval(c[0],u)-20.48)*s,(np.polyval(c[1],u)-51.2)*s); L=np.zeros_like(V)
        for i in range(159): cv2.line(L,(int(x[i]),int(y[i])),(int(x[i+1]),int(y[i+1])),float(np.sin(np.pi*min(1,max(0,(i+8)/175)))**.6),max(1,int(day*s*(.45+.55*np.sin(np.pi*i/159)))),cv2.LINE_AA)
        return cv2.GaussianBlur(L,(0,0),day*s*.8)*dam*1.9
    hai=lambda P:[P,[(380-x,y) for x,y in P]]
    for P,d,a in((([(118,104),(150,99),(190,102),(230,99),(262,104)],1.7,.50),([(112,120),(150,114),(190,118),(230,114),(268,120)],1.9,.62),([(122,136),(152,130),(190,134),(228,130),(258,136)],1.7,.50))): V+=net(P,d,a)
    for P,d,a in(([(181,139),(183,148),(182,158)],1.7,.5), # giữa hai chân mày
        ([(119,176),(108,170),(98,165)],1.3,.42),([(118,181),(106,180),(95,180)],1.3,.42),([(119,186),(108,190),(98,196)],1.3,.36), # đuôi mắt
        ([(163,190),(151,201),(136,201),(123,193)],1.8,.62),([(166,198),(152,211),(134,212),(118,203)],2.0,.34), # bọng mắt
        ([(165,231),(155,243),(147,258),(144,275)],3.0,.75),([(151,277),(147,288),(148,301)],2.2,.45)): # rãnh mũi má, khóe miệng
        for Q in hai(P): V+=net(Q,d,a)
    V+=net([(174,297),(190,293),(206,297)],2.2,.45); V=np.clip(V,0,1); sang=np.roll(cv2.GaussianBlur(V,(0,0),s*.9),int(2.6*s),0); M=1-.62*V+.16*np.clip(sang-V,0,1); return cv2.resize((M*128).clip(0,255).astype(np.uint8),(512,480),interpolation=cv2.INTER_AREA)
O('nep',nep(),86)
