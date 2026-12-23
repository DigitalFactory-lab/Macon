"""Rendu d'ébauche. from visu import planche ; planche(sortie, [(V,F,couleur,rugosité,lisse)], vues)"""
import bpy,numpy as np,math
from mathutils import Matrix,Vector
def scene(w,h,spp=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.max_bounces=3; s.render.resolution_x,s.render.resolution_y=w,h; s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('C'); s.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs['Color'].default_value=(.55,.58,.62,1); wd.node_tree.nodes['Background'].inputs['Strength'].default_value=.62
    for p,e,t in(((1.6,2.6,2.6),62,1.4),((-2.4,1.6,1.4),20,1.6),((-.5,2.4,-2.2),34,1.2)):
        l=bpy.data.lights.new('L','AREA'); l.energy=e; l.size=t; o=bpy.data.objects.new('L',l); o.location=(p[0],-p[2],p[1]); o.rotation_euler=(Vector((0,0,1.0))-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    return s
def mat(nom,c,r=.6,sp=.5):
    m=bpy.data.materials.new(nom); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*[(x/255)**2.2 for x in c],1); p.inputs['Roughness'].default_value=r; p.inputs['Specular IOR Level'].default_value=sp; return m
def maille(nom,V,F,m=None,lisse=True,sub=0):
    V=np.asarray(V,float); me=bpy.data.meshes.new(nom); me.from_pydata([(x,-z,y) for x,y,z in V],[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if lisse: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if sub: x=o.modifiers.new('S','SUBSURF'); x.levels=x.render_levels=sub
    return o
def vue(s,pos,vise,fov=24):
    c=bpy.data.cameras.new('C'); c.angle=math.radians(fov); o=bpy.data.objects.new('C',c); o.location=(pos[0],-pos[2],pos[1]); o.rotation_euler=(Vector((vise[0],-vise[2],vise[1]))-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o); s.camera=o
def planche(s,sortie,vues,w,h):
    from PIL import Image
    im=[]
    for i,(p,v,f) in enumerate(vues): vue(s,p,v,f); s.render.filepath=f'/tmp/visu-{i}.png'; bpy.ops.render.render(write_still=True); im.append(Image.open(f'/tmp/visu-{i}.png').convert('RGB'))
    n=len(im); S=Image.new('RGB',(w*n,h))
    for i,m in enumerate(im): S.paste(m,(i*w,0))
    S.save(sortie); print(sortie,S.size)
