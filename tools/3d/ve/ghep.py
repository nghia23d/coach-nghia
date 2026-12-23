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
def mayquan(c,a,k,vai,ma): # vải: phía trước quần phẳng, mép bớt viền xanh AI vẽ (nhìn như cắt dán). c: 0..1, BGR
    x,z,h=k[...,0],k[...,1],k[...,2]; W_=lambda s:np.maximum(mo(vai,s),1e-3)[...,None]; nen=mo(c*vai[...,None],15)/W_(15)
    t=(vai*np.exp(-(x/6.5)**2)*em(h,.415,.44)*(1-em(h,.50,.525))*(z>-4))[...,None]*(.8 if ma.startswith('nam') else .5); c=c*(1-t)+nen*t
    e=cv2.distanceTransform((a>.5).astype(np.uint8),cv2.DIST_L2,5); l=c@np.float32([.11,.59,.3]); ln=np.maximum(nen@np.float32([.11,.59,.3]),.01); t=(vai*np.clip((8-e)/4,0,1)*em(l/ln,1.1,1.5)*(ln<.3))[...,None]*.7
    return c*(1-t)+nen*np.clip(l/ln,.7,1.15)[...,None]*t
def ghep(ma,q,L):
    J,F,nhom,n2,ng,goc=L; duoi=J['khung']['duoi'][q]; im=anhve(ma+duoi); a=em(im[...,3]/255,.04,.96); c=loang(im[...,:3],a) # độ trong AI vẽ lấm tấm gần 0, gần 1: đưa về đúng 0, 1, file còn nhẹ hơn
    dy=J['khung']['y'][q]-Y0; dx=X0-J['khung']['x'] # tranh 1024 × 1536 (thêm DU hàng trên đầu) → khung ảnh W × H
    def dat(i): o=np.zeros((H,W)+i.shape[2:],np.float32); t=dy-DU; y0,y1=max(0,t),min(H,t+i.shape[0]); o[y0:y1]=i[y0-t:y1-t,dx:dx+W]; return o
    a=dat(a); c=dat(c)
    A=ng[:,6+q*4:10+q*4]; P=np.stack([A[:,0]*J['khung']['RONG']+J['khung']['X0']-dx,A[:,1]*J['khung']['H']+dy],1); s=n2[:,2+q*5:7+q*5]; cao0=n2[:,1]*.72
    k,vai=ve(P,F,A[:,2],np.c_[goc[:,0],goc[:,2],cao0,nhom==1],H,W); vai=vai*(k[...,3]>.98)*(c[...,0]>c[...,2]*1.05) # chỗ là vải, kèm toạ độ trên người (cm)
    g,m=ve(P,F,A[:,2],np.c_[s[:,:2],n2[:,:2]],H,W); g=loangmem(g,m); sang,vien,vr,cao=[g[...,k] for k in range(4)]; yy=np.arange(H)[:,None]
    sang=(sang+(np.maximum(sang,.6)-sang)*np.clip(4*vr*(1-vr),0,1)).clip(0,1) # cổ nằm dưới cằm nên lưới cho tối quá, nâng lên
    # Nét khối: chỗ sáng sáng thêm, chỗ tối tối thêm quanh mức trung bình của vùng 1 cm, để múi cơ rõ hơn một chút. Mặt và tóc giữ nguyên
    lum=np.float32([.11,.59,.3]); l=c@lum/255; x=np.log2((l+.03)/(mo(l*a,9.5)/np.maximum(mo(a,9.5),1e-3)+.03)); c=c/255*np.exp2(x*(.6 if duoi=='-sau' else .35)*np.exp(-7*x*x)*np.clip(vr,0,1))[...,None]
    c=mayquan(c,a,k,vai,ma); g=dy+1350; giay=em(yy.astype(np.float32),g-14,g)*(1-em(c[...,2]-c[...,0],.05,.14)); v=np.maximum(mo(vai,1.5),mo(giay.astype(np.float32),1.2))[...,None] # giày, tất trắng: vào bóng thì ngả xanh như vải, không ngả nâu như da
    x=(em(c[...,0]-c[...,2],.45,.7)*em(c[...,0],.55,.75))[...,None]; c=c*(1-x*.45)+(c@lum)[...,None]*x*.12+np.float32([.72,.36,.20])*x*.33 # xanh ở cạp quần, viền áo dịu bớt cho khỏi chói
    # Da vào bóng thì ngả nâu ấm (mặt nhẹ hơn thân), vải vào bóng thì ngả xanh; càng gần sàn càng tối
    tron=lambda p,r,t:np.float32(p[::-1])*(1-t[...,None])+np.float32(r[::-1])*t[...,None]; tran=tron((.88,.87,.90),(1,1,1),em(cao,0,.62)); den=lambda toi:toi*(1-sang[...,None])+np.float32([1.025,1.055,1.075])*sang[...,None]; w=np.clip(vr,0,1)[...,None]
    c=(c*(den(np.float32([.62,.48,.46]))*v+den(np.float32([.82,.81,.865])*(1-w)+np.float32([.70,.685,.775])*w)*(1-v))+np.float32([.42,.18,.10])*np.clip(vien,0,1)[...,None])*tran+np.float32([.03,.008,0])*(1-em(cao,0,.16))[...,None]
    # Hình soi trên mặt bục: cẳng chân lật ngược, tối và ngả xanh, mờ dần theo độ cao; bóng tối ngay dưới bàn chân
    Pm=s[:,2:4]; Fm=F[(ng[F,1].max(1)<.34)]; u,k=ve(Pm,Fm,s[:,4],np.c_[P,ng[:,1:2]],H,W); soi=cv2.remap(c,u[...,0]-.5,u[...,1]-.5,cv2.INTER_LINEAR); sa=mo(k*.40*(1-em(u[...,2],0,.3))*(1-em(yy,H-150,H-112)),1.2); soi=soi*.55+np.float32([.62,.24,.14])*.45
    d=(yy>H*.80)*a; day=np.nonzero(a.max(1)>.5)[0].max(); chan=d*em(yy.astype(np.float32),day-75,day-20); b=np.clip(mo(np.roll(chan,10,0),15)*1.15,0,1)*.62+cv2.GaussianBlur(np.roll(chan,8,0),(0,0),52,sigmaY=16)*.45
    na=1-(1-sa)*(1-b.clip(0,.9)); nen=(soi*sa[...,None]+np.float32([.12,.02,0])*(b.clip(0,.9)*(1-sa))[...,None])/np.maximum(na,1e-3)[...,None]
    ra=a+na*(1-a); o=(c*a[...,None]+nen*(na*(1-a))[...,None])/np.maximum(ra,1e-3)[...,None]; o=np.where(ra[...,None]<.004,mo(o*ra[...,None],3)/np.maximum(mo(ra,3),1e-3)[...,None],o)
    f=f'{RA}/{ma}{duoi}.webp'; cv2.imwrite(f,np.clip(np.dstack([o,ra])*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); return os.path.getsize(f)//1024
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
