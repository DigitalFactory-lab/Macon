"""Les deux seaux du jardin : mortier, éclaboussures et truelle, refaits dans visite.dat et releve.dat.
Avant : la lame sortait à travers la paroi, le manche coupait le rebord, le mortier dépassait par le bas du seau.
La truelle est maintenant posée sur le mortier, la pointe enfoncée, le manche appuyé sur le rebord.
Les triangles sont remplacés un pour un : leur nombre et leur ordre ne changent pas, les fichiers de lumière restent alignés.
  python3 seaux.py                     formes, puis normales exactes dans out/seaux-*.npz
  python3 seaux.py -- lumiere visite 96  lumière de ces deux seaux seulement (même scène et mêmes réglages que cuire.py)
Repère du plan : x, y (vers le jardin), hauteur, en mètres."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import gzip,json,numpy as np
from scipy.spatial import Delaunay,cKDTree
COTES=40; ANG=np.arange(COTES)*2*np.pi/COTES                    # le seau de la maquette a 40 pans
dedans=lambda z:.1205+(z+.087)*(.0295/.216)                      # rayon de la paroi, côté mortier
dehors=lambda z:.1285+(z+.104)*(.0285/.219)
JONC,TUBE,HAUT=.158,.006,.127                                    # rebord : rayon, grosseur, hauteur du centre
SEAUX={'visite':[(10.47,9.29),(6.77,9.37)],'releve':[(12.32,9.29),(3.19,9.37)]}
# Triangles repris, les mêmes dans les deux maquettes : mortier et éclaboussures de chaque seau, puis la truelle du premier.
PLACES={'mortier':[(29616,30312),(28920,29616)],'manche':(76328,76448),'lame':(142260,142383),'col':(157689,157989)}
AUTRES=[[(141980,142260),(156609,157689),(157989,160829)],[(141700,141980),(155529,156609),(81552,84392)]]   # seau, rebord, anse, attaches
FRAIS,SEC,GOUTTE,ANSE=(176,177,175,18),(208,208,204,18),(172,170,164,18),(156,159,160,40)
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
doux=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))

def bruit(r,onde,n=9):
    """Bruit lisse d'écart type 1 : somme d'ondes de longueur voisine."""
    a=r.uniform(0,2*np.pi,n); k=2*np.pi/(onde*r.uniform(.75,1.4,n)); p=r.uniform(0,2*np.pi,n)
    return lambda x,y:sum(np.sin(q*(np.cos(b)*x+np.sin(b)*y)+c) for b,q,c in zip(a,k,p))*np.sqrt(2/n)
def anneau(r,n=5):
    a=r.normal(0,1,n)/np.arange(1,n+1)**.5; p=r.uniform(0,2*np.pi,n); return lambda t:sum(x*np.sin((i+1)*t+q) for i,(x,q) in enumerate(zip(a,p)))/np.sqrt((a**2).sum()/2)

# --- Truelle --------------------------------------------------------------------------------------
PENTE,ROULIS,CAP=np.radians(8.),np.radians(5.),np.radians(14.)  # inclinaison, léger roulis, direction du manche
AXE,POIGNE=.058,.0164                                            # hauteur du manche au-dessus de la lame, rayon à l'appui
POINTE=-.127                                                     # distance de la pointe au centre du seau
def repere():
    u,n=np.array([np.cos(PENTE),np.sin(PENTE)]),np.array([-np.sin(PENTE),np.cos(PENTE)]); c=np.array([JONC,HAUT])+(TUBE+POIGNE+.0004-AXE)*n
    a=(c[0]-POINTE)/u[0]; return c-a*u,u,n,a
ORIGINE,_u,_n,APPUI=repere()
def place(a,b,n,vecteur=False):
    """Du repère de la truelle (le long de la lame, en travers, au-dessus) à celui du seau."""
    a,b,n=np.broadcast_arrays(*(np.asarray(v,float) for v in(a,b,n))); m=n if vecteur else n-AXE
    b2=b*np.cos(ROULIS)-m*np.sin(ROULIS); m=b*np.sin(ROULIS)+m*np.cos(ROULIS); m=m if vecteur else m+AXE
    o=np.zeros(2) if vecteur else ORIGINE; s=o[0]+a*_u[0]+m*_n[0]; z=o[1]+a*_u[1]+m*_n[1]; c,d=np.cos(CAP),np.sin(CAP)
    return np.stack([s*c-b2*d,s*d+b2*c,z],-1)
CONTOUR=np.array([(0,0),(.0018,.0060),(.0075,.0108),(.030,.0192),(.090,.0388),(.150,.0565),(.176,.0630),(.190,.0632),(.200,.0578),(.2055,.0460)])
LONG=.2055
def largeur(a): return np.interp(a,CONTOUR[:,0],CONTOUR[:,1])
class Lot:
    def __init__(s): s.P=[];s.N=[];s.C=[]
    def tri(s,P,N,c):
        P,N=np.array(P,float),np.array(N,float)   # la face avant regarde du côté des normales
        if np.dot(np.cross(P[1]-P[0],P[2]-P[0]),N.sum(0))<0: P,N=P[::-1],N[::-1]
        s.P.append(P);s.N.append(N);s.C.append(c)
    def quad(s,P,N,c): s.tri([P[0],P[1],P[2]],[N[0],N[1],N[2]],c); s.tri([P[0],P[2],P[3]],[N[0],N[2],N[3]],c)
    def finir(s,n,ou):
        """Complète avec des triangles sans surface, invisibles."""
        k=n-len(s.P); assert k>=0,(n,len(s.P)); P=np.array(s.P,float); N=np.array(s.N,float); C=np.array(s.C,int)
        print('   ',ou,len(P),'triangles sur',n); vide=np.repeat(P[:1,:1],3,1)
        return np.concatenate([P,np.repeat(vide,k,0)]),np.concatenate([N,np.repeat(N[:1],k,0)]),np.concatenate([C,np.repeat(C[:1],k,0)])
def tube(l,chemin,rb,rn,cotes,couleur,bouts=(False,False)):
    """Tube balayé dans le plan (a, n) de la truelle, de section ovale."""
    chemin=np.asarray(chemin,float); t=unit(np.gradient(chemin,axis=0)); w=np.linspace(0,2*np.pi,cotes,endpoint=False); P=[];N=[]
    for (a,n),(ta,tn),x,y in zip(chemin,t,rb,rn):
        b,h=x*np.cos(w),y*np.sin(w); P.append(place(a-tn*h,b,n+ta*h)); vb,vh=np.cos(w)/x,np.sin(w)/y; k=np.hypot(vb,vh); N.append(place(-tn*vh/k,vb/k,ta*vh/k,True))
    for i in range(len(P)-1):
        for j in range(cotes): k=(j+1)%cotes; l.quad([P[i][j],P[i+1][j],P[i+1][k],P[i][k]],[N[i][j],N[i+1][j],N[i+1][k],N[i][k]],couleur)
    for e,sens in((0,-1),(-1,1)):
        if bouts[e]:
            c=place(chemin[e][0],0.,chemin[e][1]); m=place(sens*t[e][0],0.,sens*t[e][1],True)
            for j in range(cotes): l.tri([c,P[e][j],P[e][(j+1)%cotes]],[m,m,m],couleur)
def truelle(ancien):
    from scipy.interpolate import CubicSpline
    acier,forge=(208,196,178,35),(142,145,146,40); lame=Lot()
    # Lame : le dessus, puis un biseau tout autour qui descend de 1,5 mm.
    a,w=CONTOUR.T; h=place(0,0,1.,True); g,d=place(a,w,0.),place(a,-w,0.); lame.tri([g[0],d[1],g[1]],[h]*3,acier)
    for i in range(1,len(a)-1): lame.quad([g[i],d[i],d[i+1],g[i+1]],[h]*4,acier)
    tour=np.concatenate([np.column_stack([a,w]),np.column_stack([a,-w])[:0:-1]]); s=unit(np.roll(tour,-1,0)-tour); m=np.column_stack([-s[:,1],s[:,0]]); v=unit(m+np.roll(m,1,0))
    ext=tour+v*.0014; haut=place(tour[:,0],tour[:,1],0.); bas=place(ext[:,0],ext[:,1],-.0015); nb=unit(place(v[:,0],v[:,1],.9,True))
    for i in range(len(tour)): j=(i+1)%len(tour); lame.quad([haut[i],haut[j],bas[j],bas[i]],[nb[i],nb[j],nb[j],nb[i]],acier)
    tube(lame,[(.2425,AXE),(.2475,AXE),(.2635,AXE)],[.0082,.0121,.0124],[.0082,.0121,.0124],10,(222,224,224,35),(True,False))   # virole
    # Col de cygne : soudé à plat sur la lame, puis remonte jusqu'au manche.
    cle=np.array([(.126,.0006,.0042,.0010),(.138,.0020,.0070,.0028),(.164,.0032,.0072,.0040),(.187,.0040,.0068,.0046),(.201,.0076,.0062,.0050),(.211,.0148,.0058,.0053),(.218,.0248,.0056,.0055),(.2235,.0360,.0055,.0055),(.229,.0468,.0055,.0055),(.237,.0547,.0055,.0055),(.249,AXE,.0055,.0055)])
    x=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cle[:,:2],axis=0),axis=1))]; q=CubicSpline(x,cle)(np.interp(np.linspace(0,1,15),np.linspace(0,1,len(x)),x)); col=Lot(); tube(col,q[:,:2],q[:,2],q[:,3],10,forge,(True,False))
    # Manche en bois : mêmes triangles, dans le même ordre (planches.js y reconnaît un rondin), avec un profil galbé.
    c=np.array([10.54,9.29,.126]); r=ancien-c; k=np.array([0 if e<.0005 else 1 if e<.02 else 2 if e<.1395 else 3 for e in r[...,0].ravel()]).reshape(r.shape[:2]); centre=np.hypot(r[...,1],r[...,2])<.004
    an=np.radians(np.round((np.degrees(np.arctan2(r[...,2],-r[...,1]))-15)/30)*30+15); A=np.array([.2630,.2900,.3600,.3860])[k]; R=np.where(centre,0,np.array([.0122,.0163,.0167,.0130])[k]); b,n=R*np.cos(an),R*np.sin(an)
    P=place(A,b,AXE+n); disque=np.zeros(len(P),bool); disque[:24]=disque[96:]=True; N=place(np.array([-.35,-.08,.05,.45])[k],np.cos(an),np.sin(an),True)
    N[disque]=place(np.where(np.arange(len(P))<48,-1.,1.),0,0,True)[disque][:,None]
    f=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); mal=(f*N.mean(1)).sum(-1)<0; P[mal]=P[mal][:,::-1]; N[mal]=N[mal][:,::-1]
    return lame.finir(123,'lame et virole'),col.finir(300,'col'),(P,unit(N),np.tile((236,232,224,68),(120,1)))
def sous_la_lame(x,y):
    """Hauteur du dessus de la lame à la verticale d'un point, et distance à son contour (négative dedans)."""
    o,ea,eb,en=place(0,0,0.),place(1.,0,0,True),place(0,1.,0,True),place(0,0,1.,True); z=o[2]-(en[0]*(x-o[0])+en[1]*(y-o[1]))/en[2]; d=np.stack([x-o[0],y-o[1],z-o[2]],-1); return z,d@ea,d@eb

def limite(b): return .089+.0032*np.sin(b/.016+1.2)+.0008*np.sin(b/.007)-2.5*b*b   # jusqu'où le mortier recouvre la lame

# --- Mortier --------------------------------------------------------------------------------------
def mortier(graine,avec):
    r=np.random.default_rng(graine); g,f=bruit(r,.085),bruit(r,.040); bord,film=anneau(r),anneau(r,9); c,s=np.cos(CAP),np.sin(CAP); creux=r.uniform(0,2*np.pi)
    def haut(x,y):
        u,l=x*c+y*s,-x*s+y*c; z=.0555+.0024*g(x,y)+.0013*f(x,y)+.0045*doux((np.hypot(x,y)-.108)/.030)*(1+.45*bord(np.arctan2(y,x)))
        if avec: z=z+.0125*np.exp(-((u+.088)**2/.040**2+l**2/.052**2))-.0050*np.exp(-((u-.055)**2+l**2)/.055**2)   # tas devant la lame, creux derrière
        else: a=np.arctan2(y,x)-creux; z=z-.0085*np.exp(-((x-.045*np.cos(creux))**2+(y-.045*np.sin(creux))**2)/.045**2)+.0060*np.exp(-((x+.06*np.cos(creux))**2+(y+.06*np.sin(creux))**2)/.05**2)
        if avec:   # autour de la lame, le mortier est réglé sur elle : au-dessus devant la limite, en dessous derrière
            zl,a,b=sous_la_lame(x,y); e=limite(b)-a; k=doux((largeur(np.clip(a,0,LONG))-np.abs(b)+.015)/.013)*doux((a+.02)/.02)*doux((LONG+.018-a)/.018)*doux((.115-e)/.05); z=z+k*(zl+np.clip(.36*e,-.0075,.011)-z)
        return z
    l=Lot(); zb=haut(.137*np.cos(ANG),.137*np.sin(ANG)); rb=dedans(zb)-.0025; B=np.column_stack([rb*np.cos(ANG),rb*np.sin(ANG)]); fixes=[B]
    if avec:   # des points suivent le bord de la lame, pour que son ombre y soit nette
        for e,pas in((.0028,.014),(-.0065,.019)):
            for cote in(1,-1):
                for a in np.arange(.098,LONG+.001,pas): q=place(a,cote*max(largeur(a)+e,.002),0.); fixes.append(q[None,:2])
            for b in np.arange(-.036,.037,.018): fixes.append(place(LONG+e,b,0.)[None,:2])
        for d in(-.0075,0.,.0075):
            for b in np.linspace(-.043,.043,12): fixes.append(place(limite(b)+d,b,0.)[None,:2])
    F=np.concatenate(fixes); n=241-len(F); t=r.uniform(0,2*np.pi,n); q=np.sqrt(r.uniform(0,1,n))*.128; Q=np.column_stack([q*np.cos(t),q*np.sin(t)])
    t=r.uniform(0,2*np.pi,60000); q=np.sqrt(r.uniform(0,1,60000))*.137; E=np.column_stack([q*np.cos(t),q*np.sin(t)])
    if avec: z,a,b=sous_la_lame(E[:,0],E[:,1]); E=E[~((a>.11)&(a<LONG-.012)&(np.abs(b)<largeur(a)-.012)&(r.uniform(0,1,len(E))<.93))]   # rien à détailler sous la lame
    for _ in range(40):   # répartition régulière
        _,i=cKDTree(np.concatenate([F,Q])).query(E); i-=len(F); m=i>=0; k=np.bincount(i[m],minlength=n); C=np.column_stack([np.bincount(i[m],E[m,j],minlength=n) for j in(0,1)]); Q=np.where(k[:,None]>0,C/np.maximum(k,1)[:,None],Q)
    V=np.concatenate([F,Q]); T=Delaunay(V).simplices; e1,e2=V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]; aire=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; T=T[np.abs(aire)>2e-7]; aire=aire[np.abs(aire)>2e-7]; T=np.where((aire<0)[:,None],T[:,::-1],T)
    h=.0015; x,y=V.T; z=haut(x,y); z[:COTES]=zb; N=unit(np.column_stack([-(haut(x+h,y)-haut(x-h,y))/(2*h),-(haut(x,y+h)-haut(x,y-h))/(2*h),np.ones(len(V))])); P=np.column_stack([x,y,z])
    for t in T: l.tri(P[t],N[t],FRAIS)
    disque=len(T)
    # Croûte sèche sur la paroi, au-dessus du mortier.
    zt=np.minimum(zb+.009+.0125*np.abs(film(ANG))**1.2,.112); bas=np.column_stack([(dedans(zb-.003)-.0026)*np.cos(ANG),(dedans(zb-.003)-.0026)*np.sin(ANG),zb-.003]); ht=np.column_stack([(dedans(zt)-.0021)*np.cos(ANG),(dedans(zt)-.0021)*np.sin(ANG),zt]); nn=unit(np.column_stack([-np.cos(ANG),-np.sin(ANG),np.full(COTES,.13)]))
    for i in range(COTES): j=(i+1)%COTES; l.quad([bas[j],bas[i],ht[i],ht[j]],[nn[j],nn[i],nn[i],nn[j]],SEC)
    # Éclaboussures aplaties : sur le rebord, dehors et dedans.
    w=np.arange(8)*np.pi/4
    def tache(centre,contour,normale,rond,couleur=GOUTTE):
        for i in range(8): j=(i+1)%8; l.tri([centre,contour[i],contour[j]],[normale,rond[i],rond[j]],couleur)
    def sur_jonc(al,be,gros): q=TUBE+gros; return np.stack([(JONC+q*np.cos(be))*np.cos(al),(JONC+q*np.cos(be))*np.sin(al),HAUT+q*np.sin(be)],-1)
    libre=lambda al:not avec or abs((al-CAP+np.pi)%(2*np.pi)-np.pi)>.28
    pose=0
    while pose<8:
        al=r.uniform(0,2*np.pi)
        if not libre(al): continue
        be=r.uniform(.9,2.4); da,db=r.uniform(.07,.17)*r.uniform(.75,1.25,8),r.uniform(.7,1.15)*r.uniform(.8,1.15,8); q=lambda g,k=1.:sur_jonc(al+k*da*np.cos(w),be+k*db*np.sin(w),g)
        o=sur_jonc(np.array(al),np.array(be),0.); n0=unit(sur_jonc(np.array(al),np.array(be),.01)-o); tache(sur_jonc(np.array(al),np.array(be),r.uniform(.0016,.0026)),q(-.0010),n0,unit(q(.01)-q(0.)+.004*unit(q(0.)-o))); pose+=1
    def sur_paroi(al,z,ep,sens): q=(dehors(z)+ep if sens>0 else dedans(z)-ep); return np.stack([q*np.cos(al),q*np.sin(al),z],-1)
    for sens,k in((1,5),(-1,3)):
        for _ in range(k):
            al,z=r.uniform(0,2*np.pi),r.uniform(-.045,.060) if sens>0 else r.uniform(.085,.105); la=r.uniform(.0060,.0115)/.145*r.uniform(.75,1.25,8); lz=(r.uniform(.012,.032) if sens>0 else r.uniform(.006,.010))*r.uniform(.75,1.25,8)
            A,Z=al+la*np.cos(w),z+lz*np.sin(w); n0=np.array([np.cos(al)*sens,np.sin(al)*sens,0.]); c0=sur_paroi(np.array(al),np.array(z),.0030 if sens>0 else .0046,sens); q=sur_paroi(A,Z,-.0018 if sens>0 else -.0003,sens); tache(c0,q,n0,unit(n0+.55*unit(q-c0+n0*.0048)))
    P,N,C=l.finir(696,'mortier'); return P,unit(N),C,disque

def formes():
    ancien=None; m1=mortier(11,True); m2=mortier(5,False)
    for asset,(c1,c2) in SEAUX.items():
        brut=open(VR+asset+'.dat','rb').read(); serre=brut[:2]==b'\x1f\x8b'; d=np.frombuffer(gzip.decompress(brut) if serre else brut,'u1').reshape(-1,22).copy(); ids=[];nor=[];ronds=[]
        if ancien is None: ancien=manche_origine(); t=truelle(ancien)
        def ecrit(a,b,P,N,C,c):
            assert b-a==len(P),(a,b,len(P)); q=np.rint((P+[c[0],c[1],0])*1000); d[a:b,:18]=q.astype('<i2').reshape(-1,9).view('u1').reshape(-1,18); d[a:b,18:22]=C; ids.append(np.arange(a,b)); nor.append(N)
        for (a,b),m,c in zip(PLACES['mortier'],(m1,m2),(c1,c2)): ecrit(a,b,*m[:3],c); ronds.append(np.arange(a,a+m[3]))
        for nom,p in zip(('lame','col','manche'),t): ecrit(*PLACES[nom],*p,c1)
        for l in AUTRES: a,b=l[1]; assert b-a==1080; d[a:b,18:22]=ANSE   # anses en acier, plus en fil blanc
        with open(VR+asset+'.dat','wb') as f:
            b=d.tobytes()
            if serre:
                with gzip.GzipFile(fileobj=f,mode='wb',compresslevel=9,mtime=0,filename='') as g: g.write(b)
            else: f.write(b)
        np.savez(SORTIE+f'seaux-{asset}.npz',ids=np.concatenate(ids),N=np.concatenate(nor),disques=np.concatenate(ronds)); print(asset,'triangles refaits',sum(map(len,ids)))
    controle(m1,t)
def manche_origine():
    """Découpe du rondin d'origine : 24 triangles par disque, par chanfrein et pour le tour, douze pans."""
    r=lambda k,i:(np.cos(np.radians(15+30*i))*.017*(1 if k in(1,2) else .97),np.sin(np.radians(15+30*i))*.017*(1 if k in(1,2) else .97)); X=(0,.001,.139,.140); p=lambda k,i:(10.54+X[k],9.29-r(k,i)[0],.126+r(k,i)[1]); T=[]
    for i in range(12): T+=[[(10.54,9.29,.126)]*2+[p(0,i)],[(10.54,9.29,.126),p(0,i),p(0,i+1)]]
    for k in range(3):
        for i in range(12): T+=[[p(k,i),p(k+1,i),p(k+1,i+1)],[p(k,i),p(k+1,i+1),p(k,i+1)]]
    for i in range(12): T+=[[(10.68,9.29,.126)]*2+[p(3,i)],[(10.68,9.29,.126),p(3,i),p(3,i+1)]]
    return np.array(T)
def controle(m,t):
    """La truelle ne traverse plus rien : croisements comptés entre la truelle et le seau."""
    import bpy; from mathutils.bvhtree import BVHTree
    from modele import charge
    X=charge('visite')[0]-[*SEAUX['visite'][0],0]; arbre=lambda T:BVHTree.FromPolygons(T.reshape(-1,3).tolist(),np.arange(len(T)*3).reshape(-1,3).tolist(),all_triangles=True)
    seau=arbre(np.concatenate([X[a:b] for a,b in AUTRES[0]]))
    for nom,p in zip(('lame','col','manche'),t):
        plein=np.linalg.norm(np.cross(p[0][:,1]-p[0][:,0],p[0][:,2]-p[0][:,0]),axis=1)>1e-9; print('  ',nom,'croise le seau :',len(arbre(p[0][plein]).overlap(seau)),'fois ; rayon le plus grand sous le rebord',round(float(np.hypot(*p[0][plein].reshape(-1,3)[p[0][plein].reshape(-1,3)[:,2]<HAUT-TUBE][:,:2].T).max(initial=0)),4))
    P=m[0][:m[3]].reshape(-1,3); print('   mortier : écart le plus petit à la paroi',round(float((dedans(P[:,2])-np.hypot(P[:,0],P[:,1])).min())*1000,1),'mm ; hauteur',P[:,2].min().round(4),P[:,2].max().round(4))

def lumiere(asset,spp):
    """Relance le calcul de cuire.py sur les triangles de ces deux seaux, puis les remet à leur place dans lumiere-*.dat."""
    global bpy
    source=open(ICI+'cuire.py').read().split('# --- Surfaces à cuire')[0]; sys.argv=['cuire.py','--',asset,str(spp)]; e={'__file__':ICI+'cuire.py','__name__':'cuire'}; exec(compile(source,'cuire.py','exec'),e)
    import bpy; import geo; from exporter_chantier import ajuste,remonte,oct_,DIRECT,PORTEE
    g,s,maillage,matiere=e['g'],e['s'],e['maillage'],e['matiere']; z=np.load(SORTIE+f'seaux-{asset}.npz'); neufs=z['ids']; tous=np.unique(np.concatenate([neufs]+[np.arange(a,b) for l in AUTRES for a,b in l]))
    place_=np.full(len(g['X']),-1); place_[g['sommets']]=np.arange(len(g['sommets'])); S=tous[place_[tous]>=0]; N=g['N'][place_[S]].copy(); q=np.full(len(g['X']),-1); q[neufs]=np.arange(len(neufs)); k=q[S]>=0; N[k]=z['N'][q[S[k]]]
    rond=np.isin(S,z['disques']); R=S[~rond]; petit=dict(sommets=R,X=g['X'],n=g['n'],N=N[~rond]); _,_,P,M=geo.mesures(g['X'][R],g['n'][R],N[~rond]); nb=len(P)
    # Mortier : la lumière est mesurée aux sommets, en cinq points voisins. Entre deux triangles, l'ombre de la lame baverait.
    cle,coin=np.unique(np.round(g['X'][S[rond]].reshape(-1,3)*1000).astype(int),axis=0,return_inverse=True); coin=coin.ravel(); V=cle/1000.; NV=unit(np.stack([np.bincount(coin,N[rond].reshape(-1,3)[:,j],minlength=len(V)) for j in range(3)],-1))
    centre=np.array([[*c,0] for c in SEAUX[asset]]); pres=centre[np.linalg.norm(V[:,None,:2]-centre[None,:,:2],axis=-1).argmin(1)]; vers=V-pres; vers[:,2]=0; ray=np.linalg.norm(vers,axis=1); c0=V-unit(vers)*np.maximum(ray-.1335,0)[:,None]+NV*.0022
    PV=np.concatenate([c0+np.array(o)*.0032 for o in((0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0))]); P=np.concatenate([P,PV]); M=np.concatenate([M,np.tile(NV,(5,1))])
    a=np.where(np.abs(M[:,2:3])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(a,M); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(M,u); t=np.array([0,2*np.pi/3,4*np.pi/3]); V3=P[:,None]+.0007*(np.cos(t)[None,:,None]*u[:,None]+np.sin(t)[None,:,None]*w[:,None])
    som=maillage('Sommets',V3.reshape(-1,3),np.arange(len(P)*3).reshape(-1,3),matiere('Sommets',(.5,.5,.5),1.,reflet=0))
    for c in('camera','diffuse','glossy','transmission','volume_scatter','shadow'): setattr(som,'visible_'+c,False)
    print('scène prête',len(S),'triangles',len(P),'points',flush=True)
    def cuit(passes):
        c=som.data.color_attributes.get('lum') or som.data.color_attributes.new('lum','FLOAT_COLOR','CORNER'); som.data.color_attributes.active_color=c; bpy.ops.object.select_all(action='DESELECT'); som.select_set(True); bpy.context.view_layer.objects.active=som
        b=s.render.bake; b.margin=2; b.use_clear=True; b.target='VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes); a=np.empty(len(c.data)*4,np.float32); c.data.foreach_get('color',a); return a.reshape(-1,3,4)[...,:3]
    ciel=s.world.node_tree.nodes['Background']; s.cycles.samples=spp; A=cuit({'DIRECT','INDIRECT'}); ciel.inputs['Strength'].default_value=0; s.cycles.samples=max(16,spp//4); B=cuit({'DIRECT'}); mes=np.concatenate([A,(B/np.array(DIRECT)).mean(-1,keepdims=True)],-1).mean(1)
    l1,v1=ajuste(petit,mes[:nb]); q5=mes[nb:].reshape(5,len(V),4); bon=q5[...,:3].sum(-1)>.004; moy=(q5*bon[...,None]).sum(0)/np.maximum(bon.sum(0),1)[:,None]
    lum=np.zeros((len(S),3,4)); vis=np.zeros(len(S),bool); lum[~rond]=l1; vis[~rond]=v1; lum[rond]=moy[coin].reshape(-1,3,4); vis[rond]=bon.any(0)[coin].reshape(-1,3).any(1)
    c_,s_=lum[...,:3],lum[...,3]; L2=remonte(c_,np.maximum(c_-s_[...,None]*DIRECT,0)); v=np.rint(np.concatenate([np.clip(L2/PORTEE,0,1)**.5,np.clip(s_,0,1)[...,None]],-1)*255).astype('u1'); no=np.rint(oct_(N[...,[0,2,1]]*[1,1,-1])*127).astype('i1')
    # Lecture du fichier complet, remplacement, écriture.
    p=VR+f'chantier/lumiere-{asset}.dat'; b=gzip.decompress(open(p,'rb').read()); T=int(np.frombuffer(b[:4],'<u4')[0]); ge=np.frombuffer(b,'u1',T,4).copy(); na,nb=int((ge==1).sum()),int((ge==2).sum()); o=4+T
    U=np.frombuffer(b,'u1',na*12,o); L=np.zeros((T,12),'u1'); NN=np.zeros((T,6),'i1'); m=ge==2; L[m]=np.frombuffer(b,'u1',nb*12,o+na*12).reshape(12,nb).T; NN[m]=np.frombuffer(b,'i1',nb*6,o+na*12+nb*12).reshape(6,nb).T
    assert not (ge[neufs]==1).any(); ge[neufs]=0; ge[S[vis&k]]=2; garde=ge[S]==2; j=S[garde&vis]; L[j]=v[garde&vis].reshape(-1,12); NN[j]=no[garde&vis].reshape(-1,6); m=ge==2
    with gzip.GzipFile(p,'wb',compresslevel=9,mtime=0) as f: f.write(b''.join([np.uint32(T).tobytes(),ge.tobytes(),U.tobytes(),L[m].T.copy().tobytes(),NN[m].T.copy().tobytes()]))
    # Ancien éclairage, pour ?qualite=normale : une seule clarté par triangle, dans les trois derniers octets.
    p=VR+{'visite':'eclairage-visite','releve':'lumiere'}[asset]+'.dat'; r=np.frombuffer(gzip.decompress(open(p,'rb').read()),'u1').reshape(-1,15).copy(); assert len(r)==T
    clair=np.rint(((v/255.)**2)[...,:3].mean(1)*255).astype('u1'); r[neufs,12:]=0; j=S[vis&k]; r[j,12:]=clair[vis&k]
    with gzip.GzipFile(p,'wb',compresslevel=9,mtime=0) as f: f.write(r.tobytes())
    print(asset,'lumière refaite sur',int((garde&vis).sum()),'triangles, dont neufs',int((vis&k).sum()),'; cachés',int((~vis).sum()),flush=True)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if a and a[0]=='lumiere': lumiere(a[1],int(a[2]) if len(a)>2 else 96)
    else: formes()
