# mô phỏng vải quần short bằng Blender (cloth), thân là vật cản → bl/quan_nam1.npz
import sys
from lib import *; import time
sc=moi(); D=np.load(S+'bl/quan_nam0.npz'); m=mat('x',(.1,.2,.6)); t0=time.time()
b=luoi('than',D['BV'],D['BT'],m); b.modifiers.new('c','COLLISION'); b.collision.thickness_outer=.004; b.collision.thickness_inner=.02; b.collision.cloth_friction=8
q=luoi('quan',D['Y'],D['T'],m); s=q.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1; 
vg=q.vertex_groups.new(name='ghim'); z=D['Y'][:,2]; top=z.max()
for i,w in enumerate(np.clip((z-(top-.055))/.03,0,1)):
    if w>0: vg.add([i],float(w),'REPLACE')
c=q.modifiers.new('v','CLOTH'); k=c.settings; k.quality=8; k.mass=.18; k.tension_stiffness=k.compression_stiffness=18; k.shear_stiffness=6; k.bending_stiffness=2.2; k.air_damping=2; k.vertex_group_mass='ghim'; k.pin_stiffness=1; k.shrink_min=-.018
c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.003; c.collision_settings.use_self_collision=True; c.collision_settings.self_distance_min=.003; c.point_cache.frame_end=70
for f in range(1,int(sys.argv[1]) if len(sys.argv)>1 else 60): sc.frame_set(f)
d=bpy.context.evaluated_depsgraph_get(); e=q.evaluated_get(d).to_mesh(); V=np.empty(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',V); V=V.reshape(-1,3); F=[list(p.vertices) for p in e.polygons]; print('vải',V.shape,len(F),len(F[0]),'dời tối đa',np.abs(V[:len(D['Y'])]-D['Y']).max().round(3),round(time.time()-t0,1),'giây'); np.savez(S+'bl/quan_nam1.npz',V=V,F=np.array(F))
