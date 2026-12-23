# Trải da cho gói lưới của web: ~/pt-coach/tools/3d/.cache/mhr/venv/bin/python tools/3d/ve/trai.py   (cần numpy, xatlas)
# Đọc goc/nguoi-*.bin.gz (gói đầy đủ do tools/3d/dung/xuat.py đóng), trải lại da, vải, mắt, tóc thành một tấm không chỗ nào chồng nhau, bỏ dữ liệu vật liệu cũ, ghi public/assets/3d/nguoi-*.bin.gz. Chạy lại thì mọi ảnh *-da.webp phải nướng lại (nuong.py)
# goc/toc-bo-<giới>.json: những mặt tóc nằm đè lên chỗ ảnh vẽ là da (tóc mái của lưới, trong khi người trong ảnh chải ra sau), bỏ đi cho khỏi thấy lọn tóc màu da lúc xoay; tìm bằng toc.py
import json,gzip,struct,os,numpy as np,xatlas
D=os.path.dirname(os.path.abspath(__file__)); RA=D+'/../../../public/assets/3d'
def doc(f):
    b=np.frombuffer(gzip.open(f).read(),np.uint8); n=struct.unpack('<I',b[:4].tobytes())[0]; meta=json.loads(b[4:4+n].tobytes()); o0=4+n; M={}
    for ten,(o,kieu,ds,r,c) in meta['mang'].items():
        w=kieu!='u8'; k=r*c; z=b[o0+o:o0+o+k].astype(np.int64)
        if w: z=z|(b[o0+o+k:o0+o+2*k].astype(np.int64)<<8)
        M[ten]=(np.cumsum(z.reshape(c,r),1)&(0xffff if w else 0xff)).T
        if ds: M[ten]=((M[ten]+32768)%65536-32768)
    return meta,M
def ghi(f,meta,M,kieu):
    buf=bytearray(); mang={}
    for ten,a in M.items():
        k,ds=kieu[ten]; d=np.diff(a,axis=0,prepend=0).T.ravel(); o=len(buf); w=k!='u8'; u=(d&(0xffff if w else 0xff)).astype(np.uint16); buf.extend((u&255).astype(np.uint8).tobytes()); w and buf.extend((u>>8).astype(np.uint8).tobytes()); mang[ten]=[o,k,ds,*a.shape]
    js=json.dumps({**meta,'mang':mang},ensure_ascii=False,separators=(',',':')).encode(); gz=gzip.compress(struct.pack('<I',len(js))+js+bytes(buf),9,mtime=0); open(f,'wb').write(gz); return len(gz)
for s in ('nam','nu'):
    meta,M=doc(f'{D}/goc/nguoi-{s}.bin.gz'); kieu={k:(v[1],v[2]) for k,v in meta['mang'].items()}; P=(M['v.goc'][M['d.han'][:,0]]/meta['mang']['v.goc'][2]).astype(np.float32); F=M['f']; bo=f'{D}/goc/toc-bo-{s}.json'; giu=np.ones(len(F),bool); giu[json.load(open(bo)) if os.path.exists(bo) else []]=False; stt=[np.arange(a//3,(a+l)//3) if k!=3 else np.arange(0) for k,(a,l) in enumerate(meta['nhom'])]; stt=[i[giu[i]] for i in stt]; G=[F[i] for i in stt]; f=np.vstack(G) # bỏ lưới chân mày, lông mi: đã có trong ảnh vẽ
    y=P[:,1]; y0=.885*y.max(); c0=np.array([0,y0,P[y>y0,2].mean()],np.float32); t=np.clip((y-y0)/6,0,1); Q=c0+(P-c0)*(1+.5*t*t*(3-2*t))[:,None] # đầu, tóc được nhiều điểm ảnh gấp rưỡi
    A=xatlas.Atlas(); A.add_mesh(Q.astype(np.float32),f.astype(np.uint32)); c=xatlas.ChartOptions(); c.max_iterations=4; c.max_cost=6.; c.normal_deviation_weight=1.2; c.roundness_weight=.02; c.normal_seam_weight=1.; p=xatlas.PackOptions(); p.texels_per_unit=7.6; p.padding=6; p.bruteForce=False; A.generate(c,p); x,i,uv=A[0]
    thu=np.argsort(x,kind='stable'); moi=np.empty(len(x),int); moi[thu]=np.arange(len(x)); x=x[thu]; uv=uv[thu]; i=moi[i.astype(int)]; r=i.argmin(1); i=np.stack([i[np.arange(len(i)),(r+k)%3] for k in range(3)],1)
    n=0; nhom=[]
    for k,g in enumerate(G): h=i[n:n+len(g)]; j=np.argsort(h[:,0],kind='stable'); i[n:n+len(g)]=h[j]; stt[k]=stt[k][j]; nhom.append([n*3,len(g)*3]); n+=len(g)
    canh=max(A.width,A.height); uv=uv*[A.width/canh,A.height/canh]; W={k:v for k,v in M.items() if k[0] in 'vr'}; W['d.han']=M['d.han'][x]; W['d.uv']=np.round(uv*16000).astype(np.int64); W['d.tay']=M['d.tay'][x]; W['f']=i
    os.makedirs(D+'/.cache/n',exist_ok=True); json.dump({'toc':[[int(v) for v in t] for t in stt[4:]]},open(f'{D}/.cache/n/{s}-stt.json','w')); (M['d.e'][x]/meta['mang']['d.e'][2]).astype('<f4').tofile(f'{D}/.cache/n/{s}-e0.f32') # cách mép vải, cách cạp quần / gấu áo (cm): nuong.py cần, web thì không
    print(s,'mảnh',A.chart_count,'cạnh',canh,'phủ %.2f'%A.utilization,'đỉnh',len(P),'→',len(x),'|',ghi(f'{RA}/nguoi-{s}.bin.gz',{**meta,'nhom':nhom},W,kieu)//1024,'KB')
