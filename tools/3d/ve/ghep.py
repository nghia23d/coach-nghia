# Ảnh nhân vật 2D cho web: tranh AI đã canh (khop.py) + ánh sáng, bóng, hình soi trên sàn (xuat.mjs) → public/assets/nguoi/<mã>.webp. Chạy: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/ghep.py [mã…]
# Viền người lấy nguyên từ tranh; lưới chỉ dùng để biết chỗ nào sáng, chỗ nào tối nên lệch vài điểm ảnh cũng không thấy.
import sys,os,json,numpy as np,cv2
from khop import to,loang,mo,trong_tam,em,anhve,DU
D=os.path.dirname(os.path.abspath(__file__)); C=D+'/.cache'; RA=D+'/../../../public/assets/nguoi'; X0,Y0,W,H=242,14,680,1696 # như ANH trong src/scripts/body-figure.js
def ve(P,F,z,gt,h,w): # tô các giá trị gt của đỉnh lên ảnh h × w, gần che xa → giá trị, chỗ có người
    T=P[F]; I=to(T,h,w,np.argsort(-z[F].mean(1))); y,x=np.nonzero(I>=0); t=I[y,x]; b=trong_tam(T,t,x+.5,y+.5).clip(-.2,1.2); b/=b.sum(1,keepdims=True); o=np.zeros((h,w,gt.shape[1]),np.float32); o[y,x]=np.einsum('ij,ijk->ik',b,gt[F[t]]); return o,(I>=0).astype(np.float32)
def loangmem(o,m): # ra ngoài chỗ có người thì lấy theo chỗ gần nhất, nhoè nhẹ cho khỏi thấy cạnh của lưới
    r=mo(o,60)/np.maximum(mo(m,60),1e-4)[...,None]
    for s in (24,9,4): k=np.clip(mo(m,s)*4,0,1)[...,None]; r=r*(1-k)+k*mo(o,s)/np.maximum(mo(m,s),1e-4)[...,None]
    return r
def mayquan(c,k,vai,ma): # phía trước quần phẳng. c: 0..1, BGR
    x,z,h=k[...,0],k[...,1],k[...,2]; nen=mo(c*vai[...,None],15)/np.maximum(mo(vai,15),1e-3)[...,None]
    t=mo((vai*np.exp(-(x/6.5)**2)*em(h,.41,.445)*(1-em(h,.50,.525))*(z>-4)).astype(np.float32),2)[...,None]*.75; return c*(1-t)+nen*t
def ghep(ma,q,L):
    J,F,nhom,n2,ng,goc=L; duoi=J['khung']['duoi'][q]; im=anhve(ma+duoi); a=em(im[...,3]/255,.04,.96); c=loang(im[...,:3],a) # độ trong AI vẽ lấm tấm gần 0, gần 1: đưa về đúng 0, 1, file còn nhẹ hơn
    dy=J['khung']['y'][q]-Y0; dx=X0-J['khung']['x'] # tranh 1024 × 1536 (thêm DU hàng trên đầu) → khung ảnh W × H
    def dat(i): o=np.zeros((H,W)+i.shape[2:],np.float32); t=dy-DU; y0,y1=max(0,t),min(H,t+i.shape[0]); o[y0:y1]=i[y0-t:y1-t,dx:dx+W]; return o
    a=dat(a); c=dat(c)
    A=ng[:,6+q*4:10+q*4]; P=np.stack([A[:,0]*J['khung']['RONG']+J['khung']['X0']-dx,A[:,1]*J['khung']['H']+dy],1); s=n2[:,2+q*5:7+q*5]; cao0=n2[:,1]*.72
    k,vai=ve(P,F,A[:,2],np.c_[goc[:,0],goc[:,2],cao0,nhom==1],H,W); vai=vai*(k[...,3]>.98)*(c[...,0]>c[...,2]*1.05) # chỗ là vải, kèm toạ độ trên người (cm)
    g,m=ve(P,F,A[:,2],np.c_[s[:,:2],n2[:,:2]],H,W); g=loangmem(g,m); sang,vien,vr,cao=[g[...,k] for k in range(4)]; yy=np.arange(H)[:,None]
    # Khối sáng tối đã có trong tranh. Ở đây đậm thêm nét khối quanh mức trung bình của vùng 1 cm, da vào bóng ngả đỏ ấm theo hướng đèn của lưới, thêm viền xanh của quầng sáng sau lưng và cho chân tối dần xuống sàn
    sang=(sang+(np.maximum(sang,.6)-sang)*np.clip(4*vr*(1-vr),0,1)).clip(0,1); lum=np.float32([.11,.59,.3]); w=np.clip(vr,0,1); l=c@lum/255; x=np.log2((l+.03)/(mo(l*a,9.5)/np.maximum(mo(a,9.5),1e-3)+.03)); c=c*np.exp2(x*.35*np.exp(-7*x*x)*w)[...,None]
    da=np.clip((c[...,2]-c[...,0])/40,0,1)*(1-vai)*w; t=((1-sang)*da)[...,None]*.45; mat=(np.clip((c[...,2]-c[...,0])/40,0,1)*(1-vai)*(1-w))[...,None]; c=c*(1-t+np.float32([.52,.50,.66])*t)*(1+(np.float32([1.0,1.02,1.055])-1)*da[...,None]+(np.float32([.99,.997,1.018])-1)*mat) # đèn .45: mạnh hơn thì thành người đất sét. Hai bộ số nhân: thân, mặt, để mặt với thân cùng một tông
    if ma.startswith('nam'): x,z,h=k[...,0],k[...,1],k[...,2]; o=(em(h,.69,.71)*(1-em(h,.775,.79))*em(np.abs(x),4,6)*(z>0)*(1-vai)*(a>.98)).astype(np.float32); n_=mo(c*a[...,None],13)/np.maximum(mo(a,13),1e-3)[...,None]; t=mo((em((n_[...,1]-c[...,1])/np.maximum(n_[...,1],1),.05,.13)*o).astype(np.float32),1.5)[...,None]*.5; c=c*(1-t)+n_*t # đầu ngực: AI vẽ đậm quá, làm nhạt đi một nửa
    c=mayquan(c/255,k,vai,ma); tron=lambda p,r,t:np.float32(p[::-1])*(1-t[...,None])+np.float32(r[::-1])*t[...,None]
    vien=vien*(1-(1-em(c.max(-1),.15,.5))*em(yy,300,330)*(1-em(yy,660,700))*(vai<.5)) # bóng tối ở nách không hắt xanh, kẻo thành vệt đen xanh như cắt dán; trên da thì hắt nhẹ thôi, nhiều là ám tím
    c=(c+np.float32([.55,.25,.14])*(.5-.28*np.clip((c[...,2]-c[...,0])*8,0,1)*em(yy,300,330))[...,None]*np.clip(vien,0,1)[...,None])*tron((.88,.87,.90),(1,1,1),em(cao,0,.62))
    # Hình soi trên mặt bục: lật từng cột ảnh quanh đế giày nên giày chạm đúng bóng của nó, tối và ngả xanh, càng xa đế càng nhoè và mờ; bóng tối ngay dưới bàn chân
    xx=np.arange(W,dtype=np.float32); co=a>.5; de=np.where(co.any(0),H-1-co[::-1].argmax(0),-1).astype(np.float32); cham=(de>np.nonzero(co.any(1))[0].max()-70).astype(np.float32); w_=np.maximum(cv2.GaussianBlur(cham[None],(0,0),5)[0],1e-3); de=cv2.GaussianBlur((de*cham)[None],(0,0),5)[0]/w_
    kc=yy-de[None]; soi=cv2.remap(c,np.repeat(xx[None],H,0),(2*de[None]-yy).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); sa=(cham[None]*(kc>-3)*(1-em(kc,0,78))).astype(np.float32); soi=soi*sa[...,None]; r=[np.dstack([mo(soi,q),mo(sa,q)]) for q in (1.5,5)]; r=r[0]+(r[1]-r[0])*em(kc,4,40)[...,None]; sa=r[...,3]*.34; soi=r[...,:3]/np.maximum(r[...,3:],1e-3)*.55+np.float32([.62,.24,.14])*.45
    d=(yy>H*.80)*a; day=np.nonzero(a.max(1)>.5)[0].max(); chan=d*em(yy.astype(np.float32),day-75,day-20); b=np.clip(mo(np.roll(chan,10,0),15)*1.15,0,1)*.62+cv2.GaussianBlur(np.roll(chan,8,0),(0,0),52,sigmaY=16)*.45
    na=1-(1-sa)*(1-b.clip(0,.9)); nen=(soi*sa[...,None]+np.float32([.12,.02,0])*(b.clip(0,.9)*(1-sa))[...,None])/np.maximum(na,1e-3)[...,None]
    ra=a+na*(1-a); o=(c*a[...,None]+nen*(na*(1-a))[...,None])/np.maximum(ra,1e-3)[...,None]; o=np.where(ra[...,None]<.004,mo(o*ra[...,None],3)/np.maximum(mo(ra,3),1e-3)[...,None],o)
    if duoi in ('-ben','-phai'): t,y0,y1=J['khung']['chan']; r=cv2.remap(np.dstack([o*ra[...,None],ra]),(xx[None]+(t if duoi=='-ben' else -t)*em(yy,y0,y1)).astype(np.float32),np.repeat(yy,W,1).astype(np.float32),cv2.INTER_LANCZOS4); ra=r[...,3].clip(0,1); o=r[...,:3]/np.maximum(ra,1e-3)[...,None] # cẳng chân ra dưới đùi cho đứng thẳng; mọi hàng dời ngang nguyên khối nên chân không bóp, không phình
    f=f'{RA}/{ma}{duoi}.webp'; cv2.imwrite(f,np.clip(np.dstack([o,ra])*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); return os.path.getsize(f)//1024
def buc(): # bục tròn có vành sáng, nhìn từ máy quay của KHUNG: mỗi điểm ảnh bắn một tia xuống mặt bục (đơn vị: chiều cao người)
    k=3; w,h,y0=1164,320,1425; X,Y=np.meshgrid((np.arange(w*k)+.5)/k-582,872.5-y0-(np.arange(h*k)+.5)/k); t=.17633/872.5; dx,dy,dz=X*t,.99967*Y*t-.02553,-.02553*Y*t-.99967
    def mat(cao): s=(cao-.55)/np.minimum(dy,-1e-4); return dx*s*1.72,(3.4454+dz*s)*1.72
    x,z=mat(0); r=np.hypot(x,z); trong=lambda r,a,m=.0016:1-em(r,a-m,a+m); top=np.float32([.17,.26,.58])*(1-em(r/.62,0,.95))[...,None]+np.float32([.05,.09,.27])*em(r/.62,0,.95)[...,None]+np.float32([.07,.10,.20])*np.exp(-((x*.8+z+.12)*3.2)**2)[...,None]
    than=np.zeros_like(r)
    for i in range(25): xx,zz=mat(-.0349*i/24); than=np.maximum(than,trong(np.hypot(xx,zz),.62+.04*i/24))
    c=np.float32([.04,.07,.22])*np.ones_like(top); a=trong(r,.62); c=c*(1-a[...,None])+top*a[...,None]; v=np.exp(-((r-.625)/.0042)**2); q=np.exp(-np.abs(r-.625)/.03)*.35*(r>.625)+np.exp(-np.abs(r-.625)/.05)*.22*(r<=.625); xanh=np.float32([.36,.55,1.])
    c=c*(1-v[...,None])+xanh*v[...,None]+xanh*(q*than*.5)[...,None]; al=np.maximum(than,v); sang=q*(1-al); o=np.dstack([(c*al[...,None]+xanh*sang[...,None]),al+sang]); o=cv2.resize(o.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA); o[-24:]*=np.linspace(1,0,24)[:,None,None]
    A=o[...,3:]; cv2.imwrite(RA+'/buc.webp',np.clip(np.dstack([(o[...,:3]/np.maximum(A,1e-3))[...,::-1],A])*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
if __name__=='__main__':
    if not sys.argv[1:]: buc()
    ds=sys.argv[1:] or sorted(f[:-5] for f in os.listdir(RA) if f.endswith('.json')); G={}
    for ma in ds:
        x=ma.split('-')[0]; N=f'{C}/n/{x}'
        if x not in G: G[x]=(json.load(open(N+'.json')),np.fromfile(N+'-f.u16','<u2').reshape(-1,3).astype(int),np.fromfile(N+'-nhom.u8',np.uint8),np.fromfile(N+'-goc.f32','<f4').reshape(-1,3))
        J,F,nhom=G[x][:3]; F=F[nhom[F[:,0]]!=((4 if '-gia' in ma else 5) if x=='nam' else 9)]; n=len(nhom); L=(J,F,nhom,np.fromfile(f'{C}/n/{ma}-2d.f32','<f4').reshape(n,-1),np.fromfile(f'{C}/n/{ma}.f32','<f4').reshape(n,-1),G[x][3])
        print(ma,*[ghep(ma,q,L) for q in range(len(J['khung']['goc']))],'KB')
