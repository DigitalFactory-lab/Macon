"""Déclic Chantier VR. À exécuter sur le fichier Blender V6.1 Jardin."""
import bpy as b, math, os, random
from mathutils import Vector, Matrix
from math import cos, sin, pi, atan2, hypot, ceil
s=b.context.scene
objects=b.data.objects
mats=b.data.materials
rng=random.Random(107)
assert 'Clôture' in objects, "Utiliser le modèle de départ V6.1 Jardin"
objects.remove(objects['Clôture'],do_unlink=True)
lot_boxes=[]
# Le maillage des maisons est déjà exprimé en coordonnées monde.
for i in range(9):
    o=objects['Lot %02d'%i]
    a,c=[v.co.copy() for v in o.data.vertices[:2]]
    angle=atan2(c.y-a.y,c.x-a.x)
    x,y,rot={0:(-15,-25.5,.025),1:(2,-25,.02),2:(-23,5,-1.34),
             6:(26,6,1.52),7:(18,-25,-.04)}.get(i,(a.x,a.y,angle))
    o.data.transform(Matrix.Translation((x,y,0)) @ Matrix.Rotation(rot-angle,4,'Z') @ Matrix.Translation((-a.x,-a.y,0)))
    lot_boxes.append((x,y,rot,10,8))
for n in ('Haie 1','Haie 2'):
    ob=objects[n];ob.scale.y=.920;ob.location.y=1.12
objects['Haie 0.001'].location.y=-42
objects['Haie 0.003'].scale.x=.775
objects['Haie 0.003'].location.y=2.06
# Conserver un horizon boisé en dehors de l'axe routier.
for v in objects['Fond boisé'].data.vertices:
    if -15.1<v.co.y<-5.4: v.co.z-=2
# Éviter les intersections des cimes et des trois plans en croix de la version Web.
def distance(x,y,rect):
    X,Y,a,w,h=rect
    u=(x-X)*cos(a)+(y-Y)*sin(a); v=-(x-X)*sin(a)+(y-Y)*cos(a)
    return hypot(max(-u,u-w,0),max(-v,v-h,0))
trees=[o for o in s.objects if o.name.startswith('Couronne végétale')]
radii={d:max(3.76,max(hypot(v.co.x,v.co.y) for v in d.vertices)) for d in {o.data for o in trees}}
def clear(x,y,r):
    return min(distance(x,y,t) for t in lot_boxes+[(0,0,0,11,9)])>r+.65 and distance(x,y,(-33,-14.95,0,66,9.5))>r and distance(x,y,(-5.4,-5.7,0,22.7,20.7))>r*.8
pending=[];used=[]
for o in trees:
    x,y,z=o.location
    if clear(x,y,radii[o.data]*o.scale.x):used.append((x,y))
    else: pending.append(o)
for o in pending:
    X,Y,z=o.location; r=radii[o.data]*o.scale.x
    trunk=objects[o.name.replace('Couronne végétale','Tronc')]
    assert (trunk.location-o.location).length<.001
    def positions():
        for d in range(1,120):
            for i in range(64):
                x=X+.55*d*cos(i*pi/32);y=Y+.55*d*sin(i*pi/32)
                if clear(x,y,r) and all(hypot(x-a,y-c)>2.6 for a,c in used):yield x,y
    x,y=next(positions());used.append((x,y));trunk.location=o.location=(x,y,z)
print('Arbres contrôlés, déplacés',len(trees),len(pending))
zone=b.data.collections.new("11 • Accès et voirie")
s.collection.children.link(zone)
def tint(name,rgb,base=None):
    if base:
        m=mats[base].copy();m.name=name
        m.node_tree.nodes.get('Mix (Legacy)').inputs[2].default_value=(*rgb,1)
    else:
        m=mats.new(name);m.use_nodes=True
        m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*rgb,1)
    m.diffuse_color=(*rgb,1)
    return m
road=tint('Enrobé',(.185,.196,.209),'Mortier gris')
kerb=tint('Bordure',(.54,.56,.58),'Dalle brossée')
tiles=[tint('Trottoir %d'%i,(v,v*.97,v*.91),'Dalle brossée') for i,v in enumerate([.66,.58,.61,.63])]
gravel=tint('Concassé',(.88,.9,.93),'Mortier gris')
rut=tint('Sillons de passage',(.50,.47,.42),'Mortier gris')
tread=tint('Pneus, empreintes',(.33,.31,.29),'Mortier gris')
red=tint('Réfléchissant rouge',(.86,.033,.01))
white=tint('Peinture blanche',(.93,.93,.9))
navy=tint('Bleu chantier',(.012,.06,.114))
yellow=tint('Ambre',(.96,.43,.015))
dark=mats['Acier peint anthracite']; zinc=mats['Acier galvanisé']; iron=mats['Fonte grise']
wire=tint('Treillis',(.18,.2,.205))
glass=mats['Vitrage']
class Batch:
    def __init__(self,name):
        self.name=name;self.v=[];self.polys=[];self.ids=[];self.materials=[]
    def add(self,mat,points,faces):
        n=len(self.v); self.v.extend(points)
        if mat not in self.materials:self.materials.append(mat)
        self.polys.extend(tuple(n+i for i in f) for f in faces)
        self.ids.extend([self.materials.index(mat)]*len(faces))
    def box(self,m,x,y,z,w,d,h,a=0,tilt=0):
        c=cos(a);sn=sin(a);ct=cos(tilt);st=sin(tilt)
        pts=[]
        for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
            u=(w*i*ct-h*k*st)*.5;v=d*j*.5
            pts.append((x+c*u-sn*v,y+sn*u+c*v,z+(w*i*st+h*k*ct)*.5))
        self.add(m,pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    def disc(self,m,x,y,z,r,h,n=24):
        self.add(m,[(x+r*cos(2*pi*i/n),y+r*sin(2*pi*i/n),u) for u in (z-h,z) for i in range(n)],
                 [tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    def finish(self):
        g=b.data.meshes.new(self.name);g.from_pydata(self.v,[],self.polys);g.update()
        for m in self.materials:g.materials.append(m)
        uv=g.uv_layers.new(name='Surface métrique')
        for f,i in zip(g.polygons,self.ids):
            f.material_index=i
            scale=self.materials[i].get('size_m',1)
            if scale==1 and not self.materials[i].get('pattern'):continue
            u,v=[k for k in range(3) if k!=max(range(3),key=lambda j:abs(f.normal[j]))]
            for j in f.loop_indices:
                p=g.vertices[g.loops[j].vertex_index].co
                uv.data[j].uv=(p[u]/scale,p[v]/scale)
        ob=b.data.objects.new(self.name,g);zone.objects.link(ob)
        return ob
# Trottoirs et voie de desserte. Le seuil carrossable est surbaissé.
r=Batch('Voirie • enrobé, égouts et dalles')
r.box(road,0,-10.25,-.215,64,6,.1)
for edge,sign in [(-7.25,1),(-13.25,-1)]:
    r.box(iron,0,edge+sign*.85,-.173,64,1.72,.094)
    for k in range(-32,32):
        curb=-.144 if sign==1 and 5<=k<11 else -.092
        r.box(kerb,k+.5,edge+sign*.08,curb-.05,.992,.155,.10)
        for j in range(3):
            for i in range(2):
                r.box(rng.choice(tiles),k+.25+i*.5,edge+sign*(.42+.5*j),-.119,.494,.494,.058)
        if k%10==3:
            y=edge-sign*.22
            r.box(dark,k+.5,y,-.165,.68,.39,.014)
            for i in range(12):r.box(iron,k+.22+i*.05,y,-.156,.024,.35,.01)
for x in [-12,3,21]:
    r.disc(iron,x,-11.05,-.161,.355,.016)
    r.disc(dark,x,-11.05,-.158,.315,.006)
    for i in range(-5,6):
        w=math.sqrt(.30**2-(i*.053)**2)
        r.box(iron,x,-11.05+i*.053,-.156,w*2,.021,.005)
r.finish()
# Matérialiser l'empierrement et les deux bandes de roulement.
a=Batch('Entrée • empierrement et traces')
def ribbon(mat,pts):
    a.add(mat,pts,[(i,i+1,i+3,i+2) for i in range(0,len(pts)-2,2)])
def path(t):return 7.8+.46*t*t,-5.59+4.96*t
pts=[]
for i in range(61):
    t=i/60;x,y=path(t)
    for side in (-1,1):
        pts.append((x+side*(2.43-.45*t+rng.uniform(-.13,.13)),y+(rng.uniform(-.16,.16) if i==60 else 0),-.074))
ribbon(gravel,pts)
for side in (-1,1):
    pts=[]
    for i in range(50):
        t=i/49;x,y=path(t)
        for j in (-1,1):pts.append((x+side*1.01+j*rng.uniform(.15,.199),y,-.07))
    ribbon(rut,pts)
    for i in range(42):
        t=(.5+i)/42;x,y=path(t)
        for j in (-1,1):a.box(tread,x+side*1.01+j*.078,y,-.067,.14,.037,.003,.36*j-.18*t)
for i in range(240):
    t=rng.random();x,y=path(t)
    a.box(mats['Schiste %d'%rng.randrange(5)],x+rng.choice([-1,1])*(2.4-.45*t+rng.uniform(-.26,.15)),y,-.086,rng.uniform(.028,.08),.035,rng.uniform(.03,.057),rng.random()*pi)
a.finish()
for i,(x,y) in enumerate([(12.2,-2.62),(13.54,-2.62),(13.54,-1.62)]):
    o=objects['Palette.002'].copy();o.name='Livraison • palette %d'%(i+1)
    o.location=(x-12,y-3.99,0);zone.objects.link(o)
# Clôture de chantier modulable et portail à deux vantaux ouverts.
f=Batch('Portail • passage de 5,60 m')
def panel(x,y,length,angle,gate=False):
    c=cos(angle);sn=sin(angle)
    def bar(m,u,v,z,w,d,h,tilt=0):
        f.box(m,x+c*u-sn*v,y+sn*u+c*v,z,w,d,h,angle,tilt)
    gauge=.065 if gate else .04
    for z in (.055,1.83):bar(zinc,length*.5,0,z,length,.047,gauge)
    for u in (0,length):
        bar(zinc,u,0,.94,gauge,.054,1.85)
        if not gate:bar(iron,u,0,-.01,.22,.59,.16)
    # Fils à section plane, visibles des deux côtés dans le moteur Web.
    def strip(u1,u2,z1,z2,v):
        f.add(wire,[(x+c*u-sn*v,y+sn*u+c*v,z) for u,z in ((u1,z1),(u2,z1),(u2,z2),(u1,z2))],[(0,1,2,3)])
    for i in range(1,ceil(length/.095)):
        u=i*length/ceil(length/.095);strip(u-.002,u+.002,.065,1.82,0)
    for i in range(1,10):
        z=.055+i*.177;strip(0,length,z-.0025,z+.0025,.004)
    if gate:
        bar(zinc,length*.5,.014,.94,hypot(length,1.74),.039,.042,atan2(1.74,length))
        bar(dark,length*.5,0,.94,length,.062,.16)
        for v in [-.034,.034]:
            for i in range(12):
                bar(white if i%2 else red,length*(i+.5)/12,v,.94,length/12,.008,.127)
        bar(iron,length,0,-.019,.13,.06,.142)
        for z in (.25,1.57):bar(iron,-.03,0,z,.17,.12,.08)
        bar(dark,length-.055,.039,1.16,.19,.04,.055)
for start,end,n in [(-4.85,5,3),(10.6,16.58,2)]:
    w=(end-start)/n
    for i in range(n):panel(start+w*i+.03,-5.51,w-.06,0)
for x,side in [(5,-1),(10.6,1)]:
    f.box(iron,x,-5.51,.91,.128,.128,2.1)
    f.box(yellow,x,-5.51,1.95,.133,.133,.105)
    panel(x+side*.053,-5.42,2.74,pi/2-side*.20944,True)
def lettering(label,x,y,z,height,m,reverse=False):
    data=b.data.curves.new(label,'FONT');data.body=label;data.align_x='CENTER';data.align_y='CENTER';data.size=height;data.resolution_u=3
    data.materials.append(m)
    o=b.data.objects.new(label,data);zone.objects.link(o)
    o.location=(x,y,z);o.rotation_euler=(pi/2,0,pi if reverse else 0)
    b.context.view_layer.update()
    mesh=b.data.meshes.new_from_object(o.evaluated_get(b.context.evaluated_depsgraph_get()))
    obj=b.data.objects.new('Panneau • '+label,mesh);obj.matrix_world=o.matrix_world;zone.objects.link(obj)
    objects.remove(o,do_unlink=True)
for x,label in [(3.27,'ACCÈS CHANTIER'),(12.1,'LIVRAISONS')]:
    f.box(navy,x,-5.51,1.245,1.82,.094,.52)
    for side in (-1,1):
        f.box(yellow,x,-5.51+side*.049,1.465,1.82,.012,.074)
        lettering(label,x,-5.51+side*.055,1.218,.156 if x<5 else .19,white,side>0)
f.finish()
# Les chemins et les portes donnent sur la rue, y compris depuis le séjour.
n=Batch('Voisinage • seuils, allées et boîtes aux lettres')
for i in [0,1,7]:
    x,y,a0,_,_=lot_boxes[i]
    def front(mat,u,v,z,w,d,h):
        n.box(mat,x+u*cos(a0)-v*sin(a0),y+u*sin(a0)+v*cos(a0),z,w,d,h,a0)
    front(dark,3.31,8.05,.915,1.1,.14,2.22)
    front(mats['Sapin brut'],3.31,8.127,.89,.953,.03,2.10)
    front(glass,3.52,8.15,1.23,.25,.023,1.14)
    front(zinc,3,8.176,.87,.04,.05,.4)
    front(kerb,3.31,8.36,-.105,1.52,.72,.24)
    front(dark,3.31,8.45,2.13,1.61,.91,.095)
    X=x+3.31*cos(a0)-8.55*sin(a0);Y=y+3.31*sin(a0)+8.55*cos(a0)
    n.box(kerb,X,(Y-14.91)/2,-.164,1.25,-14.91-Y,.112)
    n.box(kerb,X-1.11,-15.34,.324,.52,.35,1.104)
    n.box(dark,X-1.11,-15.15,.69,.34,.05,.09)
    for left,right in [(x-1,X-.87),(X+.88,x+11)]:
        n.box(mats['Brique brune'],(left+right)/2,-15.36,.1,right-left,.28,.66)
        n.box(kerb,(left+right)/2,-15.36,.45,right-left+.056,.33,.06)
for x in [-10,16,29]:
    n.disc(zinc,x,-13.68,5.7,.063,5.91,12)
    n.disc(dark,x,-13.68,.78,.104,1,12)
    n.box(zinc,x,-13.22,5.66,.08,.91,.08)
    n.box(dark,x,-12.59,5.66,.33,.76,.14)
    n.box(white,x,-12.59,5.578,.26,.61,.039)
n.finish()
b.context.view_layer.update()
cam=b.data.cameras.new('Rue');cam.lens=25
o=b.data.objects.new('Rue • portail ouvert',cam);zone.objects.link(o)
o.location=(7.8,-14.36,1.56)
o.rotation_euler=(Vector((7.3,1,.62))-o.location).to_track_quat('-Z','Y').to_euler()
s.timeline_markers.new('Rue • portail ouvert',frame=80).camera=o;s.frame_end=max(s.frame_end,80);s.frame_set(80);s.camera=o
s.render.filepath='//rendu/'
b.context.view_layer.update()
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Declic-Chantier-V7.blend'),compress=True)
