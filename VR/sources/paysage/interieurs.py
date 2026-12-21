"""Pièces et habillages de fenêtre pour les maisons voisines.
Chaque pièce (3,40 x 2,50 x 3,60 m) est vue depuis 3,60 m devant la façade : le shader retrouve
la profondeur à partir de cette projection. Les habillages (voilages, stores, plantes) sont vus de face."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
RW,RH,RD=3.4,2.5,3.6
def M(c,r=.8,e=0.,s=.3,nom='m'):
    m=matiere(nom,c,r,reflet=s)
    if e: p=m.node_tree.nodes['Principled BSDF']; p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=e
    return m
def bloc(x0,x1,y0,y1,z0,z1,m,b=.012):
    V=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]
    F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=maillage('b',V,F,m if not isinstance(m,tuple) else M(m)); 
    if b: k=o.modifiers.new('b','BEVEL'); k.width=min(b,.45*min(x1-x0,y1-y0,z1-z0)); k.segments=2
    return o
def cyl(x,y,z0,z1,r0,r1,m,n=20):
    a=np.arange(n)*2*np.pi/n; V=[(x+r0*np.cos(t),y+r0*np.sin(t),z0) for t in a]+[(x+r1*np.cos(t),y+r1*np.sin(t),z1) for t in a]
    F=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; o=maillage('c',V,F,m if not isinstance(m,tuple) else M(m),lisse=True)
    me=o.data; return o
def plante(x,y,z,h,rng,n=60,c=(.05,.13,.03)):
    P=np.column_stack([rng.normal(x,h*.22,n),rng.normal(y,h*.18,n),z+h*rng.uniform(.25,1.,n)]); N=np.column_stack([rng.normal(0,1,n),rng.normal(-.5,.6,n),rng.uniform(.2,1.,n)])
    V,F,T=feuillage(rng,P,N,h*.28,c); maillage('p',V,F,matiere('pl',attribut='teinte',rugosite=.5,translucide=.2),teinte=T)
def coque(murs,sol,plafond=(.72,.71,.68),fond=None):
    x=RW/2
    maillage('sol',[(-x,0,0),(x,0,0),(x,RD,0),(-x,RD,0)],[(0,1,2,3)],M(sol,.45)); maillage('plaf',[(-x,0,RH),(x,0,RH),(x,RD,RH),(-x,RD,RH)],[(0,1,2,3)],M(plafond))
    maillage('g',[(-x,0,0),(-x,RD,0),(-x,RD,RH),(-x,0,RH)],[(0,1,2,3)],M(murs)); maillage('d',[(x,0,0),(x,RD,0),(x,RD,RH),(x,0,RH)],[(0,1,2,3)],M(murs))
    maillage('f',[(-x,RD,0),(x,RD,0),(x,RD,RH),(-x,RD,RH)],[(0,1,2,3)],M(fond or murs))
    bloc(-x,x,RD-.02,RD,0,.09,(.7,.69,.66),0)
def lampe(x,y,z,w,couleur=(1.,.72,.42),r=.05):
    l=bpy.data.lights.new('l','POINT'); l.energy=w; l.color=couleur; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=(x,y,z); bpy.context.scene.collection.objects.link(o)
def cadre(x,z,w,h,c,bord=(.05,.04,.035),y=RD):
    bloc(x-w/2,x+w/2,y-.03,y-.001,z-h/2,z+h/2,bord,.004); bloc(x-w/2+.04,x+w/2-.04,y-.036,y-.02,z-h/2+.04,z+h/2-.04,(.75,.73,.68),0); bloc(x-w/2+.09,x+w/2-.09,y-.040,y-.02,z-h/2+.09,z+h/2-.09,c,0)
def piece(k,rng):
    chene=(.30,.19,.10); clair=(.62,.58,.51); blanc=(.72,.71,.68); anth=(.05,.052,.058)
    if k==0:
        coque(clair,chene); bloc(-1.15,1.0,2.6,3.5,.12,.44,(.16,.18,.20),.05); bloc(-1.15,1.0,3.28,3.52,.4,.88,(.16,.18,.20),.06); bloc(-1.35,-1.12,2.6,3.52,.12,.62,(.16,.18,.20),.05); bloc(.98,1.2,2.6,3.52,.12,.62,(.16,.18,.20),.05)
        bloc(-.95,-.5,3.05,3.25,.45,.82,(.45,.20,.07),.06); bloc(.4,.85,3.05,3.25,.45,.82,(.55,.50,.40),.06); cadre(-.55,1.62,.8,.6,(.12,.22,.28)); cadre(.42,1.62,.55,.75,(.45,.30,.14))
        cyl(1.45,3.25,0,1.45,.012,.012,anth); cyl(1.45,3.25,1.4,1.72,.20,.13,M((1.,.78,.5),.9,2.2)); lampe(1.45,3.25,1.55,5); bloc(-.8,.6,1.4,2.1,.33,.38,chene,.01); bloc(-1.3,1.1,1.1,2.9,.0,.012,(.42,.38,.31),0); plante(-1.42,2.9,.35,.9,rng); cyl(-1.42,2.9,0,.36,.13,.17,(.55,.53,.5))
    if k==1:
        coque((.66,.65,.60),(.36,.35,.33)); bloc(-1.0,1.7,3.0,3.6,.08,.86,(.13,.19,.17),.008); bloc(-1.0,1.7,2.97,3.6,.86,.90,(.40,.28,.16),.004)
        for i in range(5): bloc(-1.0+.54*i+.01,-1.0+.54*(i+1)-.01,2.985,3.02,.12,.84,(.13,.19,.17),.004)
        bloc(-1.0,.0,3.25,3.6,1.45,2.2,(.13,.19,.17),.008); bloc(.75,1.7,3.25,3.6,1.45,2.2,(.13,.19,.17),.008); bloc(.1,.65,3.2,3.6,1.6,1.72,(.35,.36,.37),.004); bloc(.28,.48,3.35,3.6,1.7,2.5,(.35,.36,.37),.004)
        bloc(-1.7,-1.05,2.95,3.6,0,1.95,(.66,.67,.68),.02); bloc(-.8,.8,1.2,2.0,.72,.76,chene,.01)
        for x in(-.72,.72):
            for y in(1.28,1.92): bloc(x-.025,x+.025,y-.025,y+.025,0,.72,chene,.004)
        for x in(-.4,.4): bloc(x-.2,x+.2,.95,1.35,.43,.47,anth,.01); bloc(x-.2,x+.2,.93,.96,.47,.88,anth,.01)
        cyl(0,1.6,1.55,1.75,.21,.06,M((.9,.55,.22),.5)); cyl(0,1.6,1.75,2.5,.005,.005,anth); lampe(0,1.6,1.5,6); cyl(-.3,1.55,.76,.9,.09,.13,(.65,.62,.55))
    if k==2:
        coque((.50,.54,.55),(.42,.38,.32),fond=(.27,.34,.36)); bloc(-1.0,.75,1.5,3.5,.12,.38,(.20,.13,.08),.02); bloc(-1.0,.75,1.5,3.5,.36,.58,(.74,.73,.70),.07); bloc(-1.02,.77,1.45,2.6,.42,.63,(.42,.24,.17),.06); bloc(-1.05,.8,3.48,3.58,.1,1.12,(.20,.13,.08),.02)
        for x in(-.62,.32): bloc(x-.32,x+.32,3.05,3.42,.58,.76,(.78,.77,.74),.07)
        bloc(.95,1.4,3.15,3.55,0,.5,(.20,.13,.08),.01); cyl(1.17,3.35,.5,.72,.03,.03,anth); cyl(1.17,3.35,.7,.93,.14,.09,M((1.,.75,.45),.9,2.0)); lampe(1.17,3.35,.82,3); cadre(-.12,1.72,1.0,.55,(.50,.42,.30)); bloc(-1.7,-1.15,.9,2.6,0,2.2,(.68,.66,.62),.01)
    if k==3:
        coque(blanc,(.34,.24,.14)); 
        for j in range(5): bloc(-1.35,.55,3.3,3.6,.35+.42*j,.375+.42*j,(.33,.22,.12),.003)
        for x in(-1.35,-.72,-.09,.54): bloc(x-.012,x+.012,3.3,3.6,0,2.06,(.33,.22,.12),.003)
        for j in range(4):
            x=-1.32
            while x<.5:
                w=rng.uniform(.02,.055); h=rng.uniform(.2,.33)
                if rng.uniform()<.86: bloc(x,x+w-.003,3.36,3.56,.375+.42*j,.375+.42*j+h,tuple(np.array([(.35,.08,.05),(.06,.12,.22),(.55,.48,.33),(.08,.16,.10),(.05,.05,.06),(.6,.58,.52)][rng.integers(6)])),0)
                x+=w
        bloc(.7,1.7,1.0,2.7,.72,.75,(.66,.64,.6),.005); bloc(1.45,1.5,1.4,2.05,.86,1.24,(.02,.02,.022),.005); bloc(1.44,1.452,1.43,2.02,.89,1.21,M((.25,.42,.62),.4,1.1),0); bloc(.35,.85,1.5,2.0,.42,.5,anth,.03); bloc(.33,.40,1.5,2.0,.55,1.1,anth,.03); plante(1.35,2.9,.75,.45,rng,40)
    if k==4:
        coque((.55,.50,.42),chene,fond=(.33,.27,.21)); bloc(-1.2,1.2,3.15,3.55,.12,.45,(.64,.62,.58),.01); bloc(-.72,.72,3.5,3.56,.72,1.56,(.012,.012,.014),.006); bloc(-.68,.68,3.492,3.5,.76,1.52,M((.16,.24,.34),.3,.7),0)
        bloc(1.25,1.65,3.1,3.58,0,1.9,(.24,.15,.085),.008); bloc(-1.4,-.55,1.5,2.35,.15,.45,(.48,.17,.06),.07); bloc(-1.45,-1.22,1.5,2.35,.4,.95,(.48,.17,.06),.07); cyl(-1.45,3.2,0,.4,.15,.19,(.6,.56,.5)); plante(-1.45,3.2,.4,1.1,rng); cadre(-1.2,1.75,.38,.5,(.42,.44,.40))
    if k==5:
        coque((.62,.60,.56),(.38,.26,.15),fond=(.17,.25,.22)); bloc(-.95,.95,1.3,2.3,.71,.75,(.26,.16,.09),.01)
        for x in(-.85,.85):
            for y in(1.4,2.2): bloc(x-.03,x+.03,y-.03,y+.03,0,.71,(.26,.16,.09),.004)
        for x in(-.5,.5):
            for y,s in((1.0,-1),(2.6,1)): bloc(x-.21,x+.21,y-.2,y+.2,.42,.47,(.62,.58,.5),.02); bloc(x-.21,x+.21,y+s*.2-.02,y+s*.2+.02,.47,.95,(.62,.58,.5),.02)
        bloc(-1.3,1.0,3.15,3.55,.1,.85,(.40,.26,.14),.01); cadre(-.15,1.68,1.1,.72,(.40,.44,.46),(.42,.32,.15)); cyl(-.9,3.3,.85,1.15,.07,.10,(.5,.52,.55)); plante(-.9,3.3,1.05,.45,rng,40)
        for x in(-.45,.45): cyl(x,1.8,1.5,1.68,.15,.05,M((.05,.05,.055),.4)); cyl(x,1.8,1.68,2.5,.004,.004,anth); lampe(x,1.8,1.48,3.5)
    if k==6:
        coque((.68,.60,.42),(.48,.42,.34),fond=(.24,.42,.50)); bloc(-1.7,-.75,1.5,3.5,.2,.42,(.7,.69,.66),.02); bloc(-1.7,-.75,1.5,3.5,.42,.58,(.55,.16,.12),.06); bloc(-1.7,-.75,1.5,3.5,1.4,1.55,(.7,.69,.66),.02)
        for x in(-1.68,-.78): bloc(x,x+.05,1.5,1.56,0,1.95,(.7,.69,.66),.004)
        bloc(.1,1.5,3.25,3.58,0,.8,(.72,.70,.66),.01); 
        for i in range(9): x=.18+.15*i; h=rng.uniform(.1,.24); bloc(x,x+.11,3.3,3.45,.8,.8+h,tuple(np.clip(np.array([(.7,.2,.1),(.15,.4,.6),(.75,.6,.12),(.2,.5,.25)][rng.integers(4)]),0,1)),.02)
        cadre(.75,1.65,.8,.6,(.62,.52,.18),(.7,.69,.66)); cyl(.6,2.0,2.05,2.3,.17,.17,M((1.,.86,.62),.9,1.2)); lampe(.6,2.0,2.1,3)
    if k==7:
        coque((.64,.61,.55),(.33,.31,.28)); 
        for i in range(12): bloc(-1.2+.24*i,-1.2+.24*(i+1)+.03,2.55,3.45,.19*i,.19*(i+1),(.42,.28,.16),.004); 
        for i in range(12): bloc(-1.09+.24*i,-1.07+.24*i,2.55,2.57,.19*(i+1),.19*(i+1)+.85,(.68,.67,.64),0)
        bloc(-1.7,-1.25,3.5,3.58,0,2.05,(.60,.58,.53),.01); cadre(.2,1.6,.0+.4,.52,(.3,.22,.16),y=RD); bloc(1.0,1.6,1.2,1.5,0,.8,(.28,.18,.10),.01); cyl(1.3,1.35,.8,1.05,.05,.08,(.12,.22,.30))
def rendre_pieces(cote,spp):
    for k in range(8):
        s=scene(cote,cote,spp,soleil=False,ciel=.02); rng=np.random.default_rng(40+k); piece(k,rng)
        # Le jour entre par la fenêtre.
        l=bpy.data.lights.new('jour','AREA'); l.shape='RECTANGLE'; l.size=1.5; l.size_y=1.3; l.energy=34; l.color=(.86,.94,1.); o=bpy.data.objects.new('jour',l); o.location=(0,.02,1.5); o.rotation_euler=(math.radians(90),0,0); bpy.context.scene.collection.objects.link(o); o.visible_camera=False
        c=bpy.data.cameras.new('C'); s.render.pixel_aspect_x=RW/RH; c.sensor_fit='VERTICAL'; c.sensor_height=24; c.lens=24*RD/RH; o=bpy.data.objects.new('C',c); o.location=(0,-RD,RH/2); o.rotation_euler=(math.radians(90),0,0); s.collection.objects.link(o); s.camera=o
        rendre(SORTIE+f'piece{k}.png')
W,H=1.5,1.3
def voile(x0,x1,z0,z1,n,amp,c,transp,rng,resserre=0.):
    u=np.linspace(0,1,n); z=np.linspace(0,1,14); f=rng.uniform(0,6.28,4); nb=(x1-x0)/.085
    U,Z=np.meshgrid(u,z); X=x0+(x1-x0)*U+.006*np.sin(9*Z+U*7+f[0]); Y=amp*(np.sin(2*np.pi*nb*U+f[1]+.5*np.sin(5*U))+.45*np.sin(2*np.pi*nb*2.3*U+f[2]))*(1+.35*(1-Z))
    if resserre: X=np.where(True,X+resserre*np.exp(-((Z-.36)/.12)**2)*(( .0 if x0<0 else 1.)-U)*(x1-x0),X)
    V=np.column_stack([X.ravel(),Y.ravel(),(z0+(z1-z0)*Z).ravel()]); F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(13) for i in range(n-1)]
    m=bpy.data.materials.new('v'); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=1.; p.inputs['Specular IOR Level'].default_value=0.
    if transp: t=nt.nodes.new('ShaderNodeBsdfTransparent'); x=nt.nodes.new('ShaderNodeMixShader'); x.inputs['Fac'].default_value=transp; nt.links.new(p.outputs[0],x.inputs[1]); nt.links.new(t.outputs[0],x.inputs[2]); nt.links.new(x.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
    maillage('voile',V,F,m,lisse=True)
def rendre_habillages(cote,spp):
    lin=(.72,.71,.67)
    for k in range(8):
        s=scene(cote,cote,spp,transparent=True,soleil=False); rng=np.random.default_rng(70+k); lumiere([.45,-.75,.62],.25,30); a,b=-W/2,W/2
        if k==0:   # bougeoir, vase et cadre sur l'appui
            cyl(-.42,0,0,.17,.035,.045,(.10,.18,.24)); cyl(-.30,.02,0,.11,.05,.03,(.62,.60,.55)); plante(-.42,0,.13,.26,rng,26,(.10,.19,.06)); bloc(.36,.52,.0,.02,0,.21,(.35,.24,.14),.004); bloc(.38,.50,-.004,.0,.02,.19,(.62,.60,.55),0)
        if k==1: voile(a,b,0,H,420,.016,lin,.30,rng)
        if k==2: voile(a+.05,b-.05,0,H,400,.014,lin,.42,rng); voile(a,a+.34,0,H,150,.030,(.36,.33,.29),0,rng); voile(b-.34,b,0,H,150,.030,(.36,.33,.29),0,rng)
        if k==3: voile(a,a+.36,0,H,160,.032,(.42,.24,.13),0,rng); voile(b-.36,b,0,H,160,.032,(.42,.24,.13),0,rng); cyl(.08,0,0,.13,.055,.075,(.62,.6,.56)); plante(.08,0,.10,.34,rng,34)
        if k==4: bloc(a,b,0,.004,.62,H,(.62,.58,.50),0); bloc(a,b,-.012,.012,.60,.63,(.55,.52,.46),.004)
        if k==5:
            for i in range(int(H/.045)): z=.02+i*.045; maillage('l',[(a,-.012,z-.010),(b,-.012,z-.010),(b,.012,z+.012),(a,.012,z+.012)],[(0,1,2,3)],M((.70,.69,.66)))
            for x in(-.45,.45): bloc(x-.004,x+.004,-.016,-.012,0,H,(.6,.59,.56),0)
        if k==6:   # orchidées
            for x,c in((-.38,(.62,.60,.56)),(-.08,(.10,.11,.12)),(.33,(.62,.60,.56))):
                cyl(x,0,0,.13,.055,.07,c); P=np.array([(x+rng.normal(0,.05),rng.normal(0,.03),.15+rng.uniform(0,.04)) for _ in range(9)]); V,F,T=feuillage(rng,P,np.array([(rng.normal(0,.5),-.4,1.) for _ in P]),.15,(.05,.13,.035)); maillage('f',V,F,matiere('f',attribut='teinte'),teinte=T)
                p=np.array([x,0,.14]); d=np.array([rng.normal(0,.12),0,1.]); 
                for j in range(16):
                    q=p+unit(d)*.028; cyl((p[0]+q[0])/2,0,p[2],q[2]+.004,.0035,.0035,(.10,.16,.05),6); p=q; d=d+[.06*np.sign(d[0] or 1),0,-.035]
                    if j>8: maillage('fl',*(lambda v,f:(v,f))(np.array([(p[0]+.030*np.cos(t)*(1 if i%2 else .55),-.01,p[2]+.030*np.sin(t)*(1 if i%2 else .55)) for i,t in enumerate(np.linspace(0,2*np.pi,10,endpoint=False))]),np.array([tuple(range(10))])),M([(.75,.72,.74),(.62,.18,.42)][int(x>0)]))
        if k==7: voile(a,b,0,.62,420,.013,lin,.22,rng); cyl(0,0,.615,.63,.0,.0,lin); bloc(a,b,-.006,.006,.615,.627,(.30,.22,.12),.002); cyl(.45,.03,0,.0+.2,.05,.06,(.2,.3,.35))
        ortho((0,-3,H/2),(0,0,H/2),W); s.render.pixel_aspect_x=W/H; s.camera.data.ortho_scale=max(W,H)
        rendre(SORTIE+f'habillage{k}.png')
if __name__=='__main__':
    q=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['p','h']
    t=time.time()
    if 'p' in q: rendre_pieces(256,96); print('pieces',round(time.time()-t),'s',flush=True)
    t=time.time()
    if 'h' in q: rendre_habillages(256,64); print('habillages',round(time.time()-t),'s',flush=True)
