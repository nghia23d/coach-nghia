# phòng chụp ảo dùng chung: đọc người mẫu CC0, đèn xanh đêm, chụp nhanh bằng EEVEE
import bpy,sys,math,os,numpy as np; from mathutils import Vector
S=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../.cache')+'/'
B=S+'bl/hbm/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
def moi(): bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def lay(*names):
    with bpy.data.libraries.load(B) as (a,b): b.objects=[o for o in a.objects if o in names]
    for n in names:
        o=bpy.data.objects[n]; o.animation_data_clear(); o.parent=None; bpy.context.scene.collection.objects.link(o)
        for m in list(o.modifiers):
            if m.type!='MULTIRES': o.modifiers.remove(m)
    return [bpy.data.objects[n] for n in names]
def mat(n,c,r=.5,ss=0,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=r
    if ss: p.inputs['Subsurface Weight'].default_value=ss; p.inputs['Subsurface Radius'].default_value=(1,.35,.2); p.inputs['Subsurface Scale'].default_value=.02
    for a,b in k.items(): p.inputs[a.replace('_',' ')].default_value=b
    return m
def luoi(n,V,F,m,smooth=True):
    me=bpy.data.meshes.new(n); me.from_pydata(V.tolist() if hasattr(V,'tolist') else V,[],F.tolist() if hasattr(F,'tolist') else F); me.update(); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def co(o,ev=False):
    if ev: d=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(d).to_mesh()
    else: me=o.data
    V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); return V.reshape(-1,3).astype(float)
def den(t,loc,e,size,c=(1,1,1)):
    sc=bpy.context.scene; l=bpy.data.lights.new('d','AREA'); l.energy=e; l.size=size; l.color=c; o=bpy.data.objects.new('d',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler(); return o
def phong(x=0,k=1.):
    den((x,0,1),(x-2.3,-3.6,3.),300*k,1.8,(1,.94,.88)); den((x,0,1),(x+3.4,-2.6,1.6),70*k,3,(.62,.7,1)); den((x,0,1.2),(x+2.2,2.8,2.6),420*k,1.4,(.35,.5,1)); den((x,0,1.2),(x-2.6,2.6,2.2),260*k,1.4,(.5,.6,1))
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background'].inputs; b[0].default_value=(.012,.016,.05,1); b[1].default_value=1.2
def may(loc,t,mm,rx,ry,out,eng='EEVEE',spp=32):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=mm; sc.camera=o
    if eng=='EEVEE':
        sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=spp
        for a,b in(('use_raytracing',True),('use_shadows',True)):
            try: setattr(sc.eevee,a,b)
            except Exception: pass
    else:
        sc.render.engine='CYCLES'; P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices(); [setattr(d,'use',d.type=='METAL') for d in P.devices]; sc.cycles.device='GPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
    sc.render.resolution_x=rx; sc.render.resolution_y=ry; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.quality=90; sc.render.filepath=S+out; bpy.ops.render.render(write_still=True)
