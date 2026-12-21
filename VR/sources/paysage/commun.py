"""Outils communs : scène Blender éclairée comme le chantier (voir sources/lumiere.py)."""
import bpy, math, numpy as np
SUN=np.array([.78,.62,.92]); SUN=SUN/np.linalg.norm(SUN)
SKY=(.48,.555,.665); DIRECT=(1.62,1.43,1.22)
def unit(v):
    v=np.asarray(v,float); return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def scene(w,h,spp=64,transparent=False,soleil=True,ciel=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp
    s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02
    s.cycles.max_bounces=5; s.cycles.diffuse_bounces=3; s.cycles.transparent_max_bounces=8
    s.render.resolution_x,s.render.resolution_y=w,h; s.render.film_transparent=transparent
    s.view_settings.view_transform='Standard'; s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'
    s.render.threads_mode='AUTO'
    wd=bpy.data.worlds.new('Ciel'); s.world=wd; wd.use_nodes=True
    bg=wd.node_tree.nodes['Background']; bg.inputs['Color'].default_value=(*[c*ciel for c in SKY],1); bg.inputs['Strength'].default_value=1
    if soleil: lumiere(SUN)
    return s
def lumiere(direction,force=1.,angle=1.2):
    from mathutils import Vector
    l=bpy.data.lights.new('Soleil','SUN'); l.color=[c/max(DIRECT) for c in DIRECT]; l.energy=math.pi*max(DIRECT)*force; l.angle=math.radians(angle)
    o=bpy.data.objects.new('Soleil',l); bpy.context.scene.collection.objects.link(o)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(direction).to_track_quat('Z','Y'); return o
def ortho(pos,vise,largeur,haut=(0,0,1)):
    from mathutils import Matrix, Vector
    c=bpy.data.cameras.new('Cam'); c.type='ORTHO'; c.clip_end=200
    s=bpy.context.scene; r=s.render; c.ortho_scale=largeur if r.resolution_x>=r.resolution_y else largeur*r.resolution_y/r.resolution_x
    o=bpy.data.objects.new('Cam',c); s.collection.objects.link(o)
    z=unit(np.array(pos,float)-np.array(vise,float)); x=unit(np.cross(haut,z)); y=np.cross(z,x)
    o.matrix_world=Matrix(((x[0],y[0],z[0],pos[0]),(x[1],y[1],z[1],pos[1]),(x[2],y[2],z[2],pos[2]),(0,0,0,1)))
    s.camera=o; return o
def maillage(nom,V,F,mat=None,uv=None,teinte=None,lisse=False):
    """V (n,3), F (m,k) : k sommets par face."""
    V=np.asarray(V,np.float32); F=np.asarray(F,np.int32); m=bpy.data.meshes.new(nom)
    k=F.shape[1]; m.vertices.add(len(V)); m.vertices.foreach_set('co',V.ravel())
    m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel())
    m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype=np.int32)); 
    m.polygons.foreach_set('loop_total',np.full(len(F),k,np.int32))
    if uv is not None: m.uv_layers.new(name='UVMap').data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    if teinte is not None:
        a=m.attributes.new('teinte','FLOAT_COLOR','POINT'); t=np.ones((len(V),4),np.float32); t[:,:3]=teinte; a.data.foreach_set('color',t.ravel())
    if lisse: m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    m.update(calc_edges=True); m.validate()
    o=bpy.data.objects.new(nom,m); bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    return o
def matiere(nom,couleur=(.8,.8,.8),rugosite=.8,attribut=None,translucide=0.,reflet=.5):
    m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*couleur,1); p.inputs['Roughness'].default_value=rugosite; p.inputs['Specular IOR Level'].default_value=reflet
    src=None
    if attribut:
        a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name=attribut; src=a.outputs['Color']; nt.links.new(src,p.inputs['Base Color'])
    if translucide:
        t=nt.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs['Color'].default_value=(*couleur,1)
        if src: nt.links.new(src,t.inputs['Color'])
        x=nt.nodes.new('ShaderNodeMixShader'); x.inputs['Fac'].default_value=translucide
        nt.links.new(p.outputs['BSDF'],x.inputs[1]); nt.links.new(t.outputs['BSDF'],x.inputs[2]); nt.links.new(x.outputs['Shader'],nt.nodes['Material Output'].inputs['Surface'])
    return m
def rendre(chemin):
    s=bpy.context.scene; s.render.filepath=chemin; bpy.ops.render.render(write_still=True)
# Feuille de charme : limbe ovale plié sur la nervure, bord légèrement ondulé.
def feuille(n=6):
    t=np.linspace(0,1,n+1); larg=.5*.62*np.sin(np.pi*np.clip(t*.94+.03,0,1)**.86)**.9
    V=[];F=[];T=[]
    for i,(a,w) in enumerate(zip(t,larg)):
        creux=.10*w/.31; courbe=-.16*(a-.35)**2
        for x,z in((-w,creux),(0,0),(w,creux)):
            V.append((x,a,z+courbe)); T.append(1.0 if x else 1.28)
    for i in range(n):
        for k in (0,1): F.append((3*i+k,3*i+k+1,3*i+k+4,3*i+k+3))
    return np.array(V),np.array(F),np.array(T)
def feuillage(rng,P,N,taille,couleur,var=.28):
    """Pose une feuille en chaque point P, face tournée vers N, la pointe vers le bas et le dehors."""
    v,f,nerv=feuille(); n=len(P); N=unit(N)
    d=unit(np.column_stack([rng.normal(0,.8,n),rng.normal(0,.8,n),rng.normal(-.35,.7,n)])); d=unit(d-N*(d*N).sum(1,keepdims=True)); s=np.cross(d,N)
    L=taille*rng.uniform(.72,1.25,n)
    V=P[:,None]+(s[:,None]*v[None,:,:1]+d[:,None]*v[None,:,1:2]+N[:,None]*v[None,:,2:3])*L[:,None,None]
    F=f[None]+np.arange(n)[:,None,None]*len(v)
    c=np.array(couleur)*np.exp(rng.normal(0,var,(n,1)))*np.exp(rng.normal(0,.10,(n,3))*[1.3,.5,1.])
    T=c[:,None]*nerv[None,:,None]
    return V.reshape(-1,3),F.reshape(-1,4),T.reshape(-1,3)
