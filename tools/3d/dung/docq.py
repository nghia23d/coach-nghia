# đọc nhân vật Quaternius (gltf + bin): lưới, uv, xương ở tư thế gốc. Đơn vị m, y lên, z ra trước
import json,numpy as np,os
Q=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../.cache/quaternius/ubc/'); KT={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8}; SO={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def gltf(p):
    g=json.load(open(p)); b=[open(os.path.join(os.path.dirname(p),x['uri']),'rb').read() for x in g['buffers']]
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k=SO[a['type']]; t=KT[a['componentType']]; s=v.get('byteStride'); n=a['count']; d=np.dtype(t).itemsize*k
        return np.frombuffer(b[v['buffer']],t,n*k,o).reshape(n,k) if not s or s==d else np.stack([np.frombuffer(b[v['buffer']],t,k,o+j*s) for j in range(n)])
    return g,acc
def mt(n):
    M=np.eye(4)
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M[:3,:3]=R*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
def nguoi(sx):
    g,acc=gltf(Q+f"Base Characters/Godot - UE/Superhero_{'Male' if sx=='nam' else 'Female'}_FullBody.gltf"); N=g['nodes']; W={}
    def di(i,P): W[i]=P@mt(N[i]); [di(c,W[i]) for c in N[i].get('children',[])]
    for r in g['scenes'][0]['nodes']: di(r,np.eye(4))
    xg={N[i]['name']:W[i][:3,3] for i in g['skins'][0]['joints']}; L={}
    for i,n in enumerate(N):
        if 'mesh' not in n: continue
        m=g['meshes'][n['mesh']]; p=m['primitives'][0]; a=p['attributes']; ten=g['materials'][p['material']]['name']; k='than' if 'Superhero' in ten else 'mat' if 'Eye' in ten else 'may'
        J=acc(a['JOINTS_0']).astype(int); L[k]=dict(V=acc(a['POSITION']).astype(float),N=acc(a['NORMAL']).astype(float),uv=acc(a['TEXCOORD_0']).astype(float),F=acc(p['indices']).reshape(-1,3).astype(int),J=J,W=acc(a['WEIGHTS_0']).astype(float))
    return L,xg,[N[i]['name'] for i in g['skins'][0]['joints']]
def toc(ten): g,acc=gltf(Q+f'Hairstyles/Origin at 0/glTF (Godot)/{ten}.gltf'); p=g['meshes'][0]['primitives'][0]; a=p['attributes']; M=mt(g['nodes'][0]); V=acc(a['POSITION']).astype(float); return dict(V=V@M[:3,:3].T+M[:3,3],N=acc(a['NORMAL'])@np.linalg.inv(M[:3,:3]),uv=acc(a['TEXCOORD_0']).astype(float),F=acc(p['indices']).reshape(-1,3).astype(int))
