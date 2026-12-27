# Tô lại tranh AI (Codex, .cache/v) thành nhân vật 3D kiểu game, bằng máy vẽ chạy ở nhà (FLUX.2 klein, không tốn tiền). Giữ người, thế đứng, viền dáng; chỉ đổi cách tô khối.
# Chạy: $PY to-lai.py [mã,mã…] [hạt] [đuôi] → làm ảnh mẫu .cache/r/<mã>.png (nền xanh lá), in ra danh sách việc cho ~/bong-toon/tools/ve-anh/ve-may.py. Cách nối hai lệnh ở README, bước 3b.
import sys,os,json,cv2,numpy as np
from khop import em
C=os.path.dirname(os.path.abspath(__file__))+'/.cache'; os.makedirs(C+'/r',exist_ok=True)
DANG={'nam-gay':('young slim Vietnamese man','a very slim lean body, flat stomach, a soft hint of collarbones','soft shadow under the collarbones and along the ribs'),
'nam-skinnyfat':('young Vietnamese man','a slim untrained body with a soft slightly round lower belly, no visible abs','gentle shadow under the soft chest and under the soft lower belly'),
'nam-candoi':('young fit Vietnamese man','a lean naturally fit body, flat stomach with only a faint hint of abs','gentle shadow under the chest and a very light line down the middle of the stomach'),
'nam-vshape':('young athletic Vietnamese man','an athletic V-shaped body with clear chest and abdominal muscles','gentle shadow under the chest muscles, along the abdominal muscles and at the sides of the waist'),
'nam-docon':('young very muscular Vietnamese man','a huge powerful muscular body with big smooth full muscles and a thick neck','gentle shadow under the big chest muscles, between the arm muscles and along the soft-edged abs'),
'nam-thuong':('young Vietnamese man','an ordinary untrained body, soft flat stomach, no visible abs','gentle shadow under the soft chest and along the sides of the waist'),
'nam-thuacan':('overweight Vietnamese man','an overweight body with a soft round belly, soft chest and a rounder face, no abs','gentle shadow under the soft chest and under the round belly'),
'nam-beophi':('obese Vietnamese man','an obese body with a very large soft heavy belly, soft heavy chest, thick arms and a round full face','gentle shadow under the soft chest and under the big round belly'),
'nam-gia':('seventy-five-year-old Vietnamese grandfather with silver-white hair','an older slim body with a soft chest and a slightly rounded soft belly; kind wrinkles on the forehead, around the eyes and beside the mouth','gentle shadow under the soft chest and under the slightly rounded belly'),
'nam-giabeo':('seventy-two-year-old overweight Vietnamese grandfather with silver-white hair','an older overweight body with a big soft belly and a soft chest; a fuller face with kind wrinkles on the forehead and around the eyes','gentle shadow under the soft chest and under the big soft belly'),
'nu-gay':('young slim Vietnamese woman','a very slim body, narrow shoulders, slim arms and legs, flat stomach','gentle shadow under the chest and a soft hint of collarbones'),
'nu-skinnyfat':('young Vietnamese woman','a slim untrained body with a soft slightly round lower belly, no visible abs','gentle shadow under the chest and under the soft lower belly'),
'nu-candoi':('young Vietnamese woman','a healthy lightly toned body','gentle shadow under the chest and along the waist'),
'nu-sanchac':('young athletic Vietnamese woman','a fit toned athletic body with firm shoulders, a flat firm stomach with a gentle vertical abs line and strong toned legs','gentle shadow under the chest and along the abs line'),
'nu-dongho':('young Vietnamese woman','an hourglass body with fuller hips and thighs and a small waist','gentle shadow under the chest and along the small waist'),
'nu-thuong':('young Vietnamese woman','an ordinary soft body with a gently rounded stomach, no visible abs','gentle shadow under the chest and along the soft waist'),
'nu-thuacan':('overweight Vietnamese woman','an overweight body with a soft round belly, full soft arms, full hips and a rounder face','gentle shadow under the chest and under the soft belly'),
'nu-beophi':('obese Vietnamese woman','an obese body with a very large soft heavy belly, thick soft arms, wide hips and a round full face','gentle shadow under the chest and under the big soft belly'),
'nu-gia':('seventy-year-old Vietnamese grandmother with silver-grey hair','an older body with a slightly rounded soft belly; kind wrinkles on the forehead, around the eyes and beside the mouth','gentle shadow under the chest and along the soft waist'),
'nu-giabeo':('seventy-year-old overweight Vietnamese grandmother with silver-grey hair','an older overweight body with a big soft belly and full soft arms; a fuller face with kind wrinkles on the forehead and around the eyes','gentle shadow under the chest and under the big soft belly')}
GOC={'':('seen from the front','same face and same gentle closed-mouth smile, same hairstyle'),
'sau':('seen from behind','only the back of the head and the hair are visible, same hairstyle from behind'),
'ben':('seen exactly from the side, facing the left edge of the picture','same face in profile, same gentle closed mouth, same hairstyle'),
'cheo':('seen in three-quarter view, turned towards the left edge of the picture','same face looking to the left and same gentle closed-mouth smile, same hairstyle')}
DO={'nam':'navy shorts with a bright royal blue waistband{d}','nu':'navy sports tank top with wide straps and a royal blue hem band, fitted navy shorts with a smooth plain front and a royal blue waistband'}
GIAY=', bare ankles, white low-top sneakers worn with tiny no-show socks and with a thin royal blue line around the sole'
def viec(m,hat,duoi):
    q=m.rsplit('-',1)[1] if m.endswith(('-sau','-ben','-cheo')) else ''; i=m[:-len(q)-1] if q else m; s=i.split('-')[0]; ai,than,bong=DANG[i]; nhin,mat=GOC[q]; mat=mat.replace('same hairstyle from behind','hair gathered in one round bun high on the back of the head, every strand tucked in, bare nape, NO ponytail') if s=='nu' else mat; # nữ góc sau: máy hay vẽ thành đuôi ngựa
    tre=('Clean simplified shapes, soft gradual transitions' if '-gia' not in i else 'Clean simplified shapes, soft older skin, soft gradual transitions')
    if q=='sau': bong={'nam-vshape':'gentle shadow along the spine, under the shoulder blades and under the wide back muscles','nam-docon':'gentle shadow along the spine, under the shoulder blades and under the thick back muscles','nu-sanchac':'gentle shadow along the spine and under the shoulder blades'}.get(i,'one soft line along the spine and a very light shadow under the shoulder blades')
    do=(DO[s].format(d=' and white drawstring' if q in('','cheo') else '') if s=='nam' else DO[s])+GIAY
    p=(f"Edit image 1 into a polished stylised 3D character from a premium fitness video game: the same {ai} {nhin}, {mat}, same upright pose, same outline and body proportions, same {do}. "
       f"Give the body real three-dimensional volume with large soft diffused studio light from above and in front, equal on the left and right side: {bong}; soft contact shadows between the arms and the torso, under the hem of the shorts and on the inner legs. "
       f"Smooth matte warm healthy skin, soft gradual transitions, finely woven fabric on the clothes. No oily shine, no veins, no body hair, no wrinkled skin texture. Flat plain solid green studio background, evenly lit, no floor, no floor shadow.")
    if i.split('-')[1] in ('gia','giabeo','beophi','thuacan','thuong','skinnyfat','dongho'): p=p.replace('No oily shine',('A smooth soft back' if q=='sau' else 'A smooth soft belly')+' without any ribs or muscle lines. No oily shine')
    return dict(out=f'{m}{duoi}.png',refs=[f'{C}/r/{m}.png'],prompt=p,rong=640,cao=1392,mau=640,hat=hat)
NGUOIGIA={'nam-gia':(385,668,1.),'nam-gia-sau':(300,640,.7),'nam-giabeo':(385,650,.8),'nam-giabeo-sau':(300,640,.6),'nu-gia':(500,665,.7),'nu-gia-sau':(500,665,.6),'nu-giabeo':(500,665,.6)} # thân người già: làm mịn từ hàng nào tới hàng nào, mạnh cỡ nào
def min_than(i,c,a): # xương sườn, nếp nhăn ở bụng mà để nguyên thì máy tô thành vạch: lọc song phương trên độ sáng, giữ các mép rõ (nách, nếp ngực, tay) và rốn
    m=NGUOIGIA.get(i) or NGUOIGIA.get(i.rsplit('-',1)[0] if i.endswith(('-ben','-cheo')) else '')
    if not m: return c
    h,w=a.shape; y,x=np.mgrid[0:h,0:w].astype(np.float32); cap=(c[...,0]>150)&(c[...,0]>c[...,2]*1.8)&(a>.9)&(y>560)&(y<760); X=np.nonzero(cap.any(0))[0]; x0,x1=X[0]-4,X[-1]+4 # bề ngang cạp quần: hai tay ở ngoài thì để yên
    r=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); q=(y>540)&(y<665)&(x>x0+30)&(x<x1-20)&(c[...,2]>c[...,0]*1.1)&(a>.99); b=cv2.GaussianBlur(r,(0,0),12)-cv2.GaussianBlur(r,(0,0),2); b[~q]=-9; ry,rx=np.unravel_index(b.argmax(),b.shape) # rốn
    da=((c[...,2]>c[...,0]+14)&(a>.9)).astype(np.float32); L=cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2Lab); l=L[...,0].copy(); u=l*da+cv2.GaussianBlur(l*da,(0,0),20)/np.maximum(cv2.GaussianBlur(da,(0,0),20),1e-3)*(1-da)
    for _ in range(3): u=cv2.bilateralFilter(u.astype(np.float32),0,5.5,16)
    t=em(y,m[0],m[0]+40)*(1-em(y,m[1]-14,m[1]))*cv2.GaussianBlur(cv2.erode(da.astype(np.uint8),np.ones((5,5),np.uint8)).astype(np.float32),(0,0),2.5)*m[2]*em(x,x0-6,x0+16)*(1-em(x,x1-16,x1+6))
    if not i.endswith('-sau'): t=t*em(np.hypot(x-rx,(y-ry)*1.2),16,34)
    L[...,0]=l+(u-cv2.GaussianBlur(l,(0,0),2.2))*t; return np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR),0,1)*255
def mau(i): # ảnh mẫu 704 × 1536 trên nền xanh lá: nền xanh thì tách sạch được cả giày trắng
    v=cv2.imread(f'{C}/v/{i}.png',-1).astype(np.float32); c,a=v[...,:3],v[...,3]/255
    c=min_than(i,c,a)
    cv2.imwrite(f'{C}/r/{i}.png',np.clip(c*a[...,None]+np.float32([98,160,74])*(1-a[...,None]),0,255).astype(np.uint8)[:,160:864])
if __name__=='__main__':
    ds=sys.argv[1].split(',') if len(sys.argv)>1 else [f'{i}{g}' for g in ('','-cheo','-sau','-ben') for i in DANG]; hat=int(sys.argv[2]) if len(sys.argv)>2 else 21; duoi=sys.argv[3] if len(sys.argv)>3 else ''
    for m in ds: mau(m); print(json.dumps(viec(m,hat,duoi)))
