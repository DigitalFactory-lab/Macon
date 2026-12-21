"""Parements des maisons : brique rouge nuancée, brique peinte, tuiles, linteaux et pierre bleue.
Module belge 200 x 75 mm (brique M65, joint de 10 mm), appareil à la demi-brique. Dalle répétable de 2,40 m."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from commun import *
import time
L=2.4
def bruit(nt,echelle,detail=6,rug=.6,vec=None):
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=echelle; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rug
    if vec: nt.links.new(vec,n.inputs['Vector'])
    return n.outputs['Fac']
def mat_brique(peinte=False,nom='Brique'):
    m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']; p.inputs['Roughness'].default_value=.9; p.inputs['Specular IOR Level'].default_value=.15
    # Coordonnées propres à chaque brique : la matière ne se prolonge pas d'une brique à l'autre.
    uv=nt.nodes.new('ShaderNodeAttribute'); uv.attribute_name='lieu'; v=uv.outputs['Vector']
    t=nt.nodes.new('ShaderNodeAttribute'); t.attribute_name='teinte'
    grain=bruit(nt,95,8,.72,v); tache=bruit(nt,9,4,.55,v); plis=bruit(nt,26,3,.5,v)
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.72; r.inputs['To Min'].default_value=.93 if peinte else .62; r.inputs['To Max'].default_value=1.05 if peinte else 1.36; nt.links.new(tache,r.inputs['Value'])
    g=nt.nodes.new('ShaderNodeMapRange'); g.inputs['From Min'].default_value=.3; g.inputs['From Max'].default_value=.7; g.inputs['To Min'].default_value=.95 if peinte else .74; g.inputs['To Max'].default_value=1.04 if peinte else 1.24; nt.links.new(grain,g.inputs['Value'])
    mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; nt.links.new(r.outputs[0],mu.inputs[0]); nt.links.new(g.outputs[0],mu.inputs[1])
    x=nt.nodes.new('ShaderNodeVectorMath'); x.operation='SCALE'; nt.links.new(t.outputs['Color'],x.inputs[0]); nt.links.new(mu.outputs[0],x.inputs['Scale']); nt.links.new(x.outputs[0],p.inputs['Base Color'])
    a=nt.nodes.new('ShaderNodeMath'); a.operation='ADD'; nt.links.new(grain,a.inputs[0]); 
    k=nt.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=1.6; nt.links.new(plis,k.inputs[0]); nt.links.new(k.outputs[0],a.inputs[1])
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35 if peinte else .55; b.inputs['Distance'].default_value=.004; nt.links.new(a.outputs[0],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    return m
def mat_joint(couleur,nom='Joint'):
    m=bpy.data.materials.new(nom); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']; p.inputs['Roughness'].default_value=1.; p.inputs['Specular IOR Level'].default_value=.05
    c=nt.nodes.new('ShaderNodeTexCoord'); n=bruit(nt,160,6,.8,c.outputs['Object']); r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.72; r.inputs['To Max'].default_value=1.25; nt.links.new(n,r.inputs['Value'])
    x=nt.nodes.new('ShaderNodeVectorMath'); x.operation='SCALE'; x.inputs[0].default_value=couleur; nt.links.new(r.outputs[0],x.inputs['Scale']); nt.links.new(x.outputs[0],p.inputs['Base Color'])
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.003; nt.links.new(n,b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal']); return m
def pave(cx,cz,l,h,e,rng,ar=.004,n=(12,5)):
    """Face avant bombée d'une brique, aux arêtes adoucies et légèrement irrégulières (y = saillie)."""
    u=np.linspace(-.5,.5,n[0]+1); w=np.linspace(-.5,.5,n[1]+1)
    # resserrer les mailles vers les bords
    u=np.sign(u)*(.5-(.5-np.abs(u))**1.35/.5**.35); w=np.sign(w)*(.5-(.5-np.abs(w))**1.35/.5**.35)
    U,W=np.meshgrid(u,w); dx=(.5-np.abs(U))*l; dz=(.5-np.abs(W))*h
    arr=lambda d: -np.maximum(0,ar-d)**2/ar
    y=arr(dx)*1.1+arr(dz)*1.1+e
    bord=(np.minimum(dx,dz)<1e-6); y=np.where(bord,-.012,y)
    a1,a2,a3=rng.uniform(0,6.28,3); X=U*l+cx+.0012*np.sin(9*W+a1); Z=W*h+cz+.0011*np.sin(5*U+a2)+rng.normal(0,.0006)+U*l*rng.normal(0,.004)
    V=np.column_stack([X.ravel(),y.ravel()+ (U*rng.normal(0,.0012)+W*rng.normal(0,.0008)).ravel(),Z.ravel()]); lieu=np.column_stack([(U*l).ravel(),np.zeros(U.size),(W*h).ravel()])+rng.uniform(0,40,3)
    F=[(j*(n[0]+1)+i,j*(n[0]+1)+i+1,(j+1)*(n[0]+1)+i+1,(j+1)*(n[0]+1)+i) for j in range(n[1]) for i in range(n[0])]
    return V,np.array(F),lieu
def appareil(rng,briques,mat,palette,poids,var):
    Vs=[];Fs=[];Ls=[];Ts=[];k=0; memo={}
    for cle,cx,cz,l,h in briques:
        if cle not in memo:
            c=np.array(palette[rng.choice(len(palette),p=poids)])*np.exp(rng.normal(0,var)); memo[cle]=(c,rng.integers(1<<30),rng.uniform(-.0015,.0025))
        c,g,e=memo[cle]; V,F,li=pave(cx,cz,l,h,e,np.random.default_rng(g)); Vs.append(V);Fs.append(F+k);Ls.append(li);Ts.append(np.repeat(c[None],len(V),0)); k+=len(V)
    o=maillage('Briques',np.concatenate(Vs),np.concatenate(Fs),mat,teinte=np.concatenate(Ts),lisse=True)
    a=o.data.attributes.new('lieu','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.concatenate(Ls).astype(np.float32).ravel()); return o
def panneresses():
    B=[]
    for r in range(-1,33):
        for c in range(-1,14):
            cle=(r%32,c%12); B.append((cle,(c+.5*(r%2)+.5)*.2,(r+.5)*.075,.19,.065))
    return B
def boutisses(z0=0.):  # rouleau : briques debout, alignées, 32 par dalle
    return [((c%32,),(c+.5)*.075,z0+.10,.065,.19) for c in range(-1,34)]
ROUGE=([(.235,.098,.058),(.175,.072,.046),(.285,.125,.070),(.125,.060,.044),(.22,.115,.075)],[.36,.26,.18,.10,.10])
BLANC=([(.66,.63,.565),(.60,.575,.51),(.70,.675,.61)],[.5,.25,.25])
def mur(peinte,briques,h,w,hh,spp=48,seed=5):
    s=scene(w,hh,spp,soleil=False,ciel=1.); rng=np.random.default_rng(seed)
    # Éclairage doux venant du haut : le joint creux se lit sans imposer une direction de soleil.
    lumiere([-.25,.80,.75],.34,25)
    pal=BLANC if peinte else ROUGE
    appareil(rng,briques,mat_brique(peinte),pal[0],pal[1],.035 if peinte else .10)
    maillage('Joint',[(-1,-.0062 if not peinte else -.0035,-1),(L+1,-.0062 if not peinte else -.0035,-1),(L+1,-.0062 if not peinte else -.0035,h+1),(-1,-.0062 if not peinte else -.0035,h+1)],[(0,1,2,3)],mat_joint((.55,.53,.47) if peinte else (.33,.305,.27)))
    ortho((L/2,3,h/2),(L/2,0,h/2),L); return s
def tuiles(w,h,spp=48):
    """Pannes noires à onde douce : 12 tuiles de 20 cm sur 8 rangs de 32 cm."""
    s=scene(w,h,spp,soleil=False); lumiere([-.75,.55,.45],.8,5); rng=np.random.default_rng(9); H=2.56
    m=mat_brique(False,'Tuile'); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.55; m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.35
    Vs=[];Fs=[];Ls=[];Ts=[];k=0; n=20; q=5; memo={}
    for r in range(-1,10):
        for c in range(-1,14):
            cle=(r%8,c%12)
            if cle not in memo: memo[cle]=(np.array((.060,.062,.068))*np.exp(rng.normal(0,.13))*np.exp(rng.normal(0,.03,3)),rng.uniform(0,40,3),rng.normal(0,.0016),rng.normal(0,.0016))
            t,o,d1,d2=memo[cle]; u=np.linspace(0,1,n+1); w_=np.linspace(-.02,1.,q+1); U,W=np.meshgrid(u,w_)
            onde=.019*np.cos(2*np.pi*(U-.28))+.007*np.cos(4*np.pi*(U-.28)); y=onde+.030*(1-W)+d1*U
            Z=(r+W)*.32+d2; X=(c+U*1.03)*.2
            V=np.column_stack([X.ravel(),y.ravel(),Z.ravel()])
            # chant inférieur de la tuile, visible depuis le bas
            b=np.column_stack([X[0],y[0]-.026,Z[0]+.001]); V=np.concatenate([V,b]); F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(q) for i in range(n)]+[((q+1)*(n+1)+i,(q+1)*(n+1)+i+1,i+1,i) for i in range(n)]
            Vs.append(V);Fs.append(np.array(F)+k);Ls.append(V*[1,1,1]+o);Ts.append(np.repeat(t[None],len(V),0));k+=len(V)
    ob=maillage('Tuiles',np.concatenate(Vs),np.concatenate(Fs),m,teinte=np.concatenate(Ts),lisse=True)
    a=ob.data.attributes.new('lieu','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.concatenate(Ls).astype(np.float32).ravel())
    maillage('Fond',[(-1,-.06,-1),(L+1,-.06,-1),(L+1,-.06,H+1),(-1,-.06,H+1)],[(0,1,2,3)],matiere('F',(.01,.01,.01)))
    ortho((L/2,3,H/2),(L/2,0,H/2),L); return s
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; px=int(a[0]); quoi=a[1:] or ['rouge','blanche','rouleau','tuiles']; O=SORTIE
    for q in quoi:
        t=time.time()
        if q=='rouge': mur(False,panneresses(),2.4,px,px); rendre(O+'brique-rouge.png')
        if q=='blanche': mur(True,panneresses(),2.4,px,px); rendre(O+'brique-blanche.png')
        if q=='rouleau':
            for p_,n_ in((False,'rouge'),(True,'blanche')): mur(p_,boutisses(),.2,px,round(px*.2/2.4),64); rendre(O+f'rouleau-{n_}.png')
        if q=='tuiles': tuiles(px,round(px*2.56/2.4)); rendre(O+'tuiles.png')
        print(q,round(time.time()-t),'s',flush=True)
