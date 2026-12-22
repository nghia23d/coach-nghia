# xuất lưới gốc: thân thật (mức 0..3), thân hoạt hình, mắt (toạ độ thế giới đúng) → bl/goc.npz
import sys
from lib import *
sc=moi(); R={}
def F(me): return np.array([list(p.vertices)+[-1]*(4-len(p.vertices)) for p in me.polygons],np.int32)
for sx,g in(('nam','male'),('nu','female')):
    for k in('realistic','stylized'):
        n=f'GEO-body_{g}_{k}'; ns=[n,n+'.eye.L',n+'.eye.R']
        with bpy.data.libraries.load(B) as (a,b): b.objects=[x for x in a.objects if x in ns]
        for x in ns: sc.collection.objects.link(bpy.data.objects[x])
        bpy.context.view_layer.update(); o=bpy.data.objects[n]; W=np.array(o.matrix_world); t=W[:3,3]
        for e in ns[1:]:
            q=bpy.data.objects[e]; M=np.array(q.matrix_world); v=co(q); R[f'{sx}_{k}_{e[-1]}']=v@M[:3,:3].T+M[:3,3]-t; R[f'{sx}_{k}_eF']=F(q.data)
            if 'sculpt' in str([a.name for a in q.data.attributes]): fs=np.empty(len(q.data.polygons),np.int32); q.data.attributes['.sculpt_face_set'].data.foreach_get('value',fs); R[f'{sx}_{k}_eFS']=fs
        me=o.data; R[f'{sx}_{k}_V']=co(o); R[f'{sx}_{k}_F']=F(me); fs=np.empty(len(me.polygons),np.int32)
        if '.sculpt_face_set' in me.attributes: me.attributes['.sculpt_face_set'].data.foreach_get('value',fs); R[f'{sx}_{k}_FS']=fs
        if me.uv_layers: u=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',u); R[f'{sx}_{k}_UV']=u.reshape(-1,2)
        print(n,o.scale[:],len(me.vertices),[l.name for l in me.uv_layers])
        for m in o.modifiers:
            if m.type=='MULTIRES':
                for lv in(1,2,3):
                    m.levels=lv; bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get(); em=o.evaluated_get(d).to_mesh(); v=np.empty(len(em.vertices)*3,np.float32); em.vertices.foreach_get('co',v); R[f'{sx}_V{lv}']=v.reshape(-1,3)
                    R[f'{sx}_F{lv}']=F(em)
                    print(lv,len(em.vertices))
np.savez(S+'bl/goc.npz',**R)
a,b=R['nam_realistic_F'],R['nu_realistic_F']; print('cùng lưới thật?',a.shape,b.shape,a.shape==b.shape and (a==b).mean()); a,b=R['nam_stylized_F'],R['nu_stylized_F']; print('cùng lưới hoạt hình?',a.shape,b.shape,a.shape==b.shape and (a==b).mean())
v0,v1=R['nam_realistic_V'],R['nam_V1']; print('mức 1 giữ thứ tự đỉnh gốc?',np.abs(v1[:len(v0)]-v0).max(0),v1.shape)
