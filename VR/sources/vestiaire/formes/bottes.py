"""Chaussures du vestiaire, façonnées sur une forme de pied : bottes de sécurité, bottes de pluie, chaussures de travail basses.
Repère du pied gauche : x vers l'extérieur, y en haut depuis le sol, z vers les orteils, cheville en x=z=0. Mètres."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from scipy.interpolate import PchipInterpolator as Pch, CubicSpline
from tissu import *
import assemble as A
L01=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# z, bord intérieur, bord extérieur, hauteur du dessus, x du dessus : la forme du pied chaussé
FORMES={
 'securite':dict(S=.030,G=np.array([[-.083,-.006,.007,.050,.001],[-.080,-.018,.019,.085,.001],[-.072,-.028,.030,.105,.001],[-.055,-.036,.039,.118,.002],[-.030,-.0405,.0435,.125,.002],[.000,-.042,.0465,.128,.001],[.030,-.042,.050,.128,-.002],[.055,-.043,.0535,.120,-.004],[.080,-.048,.058,.108,-.007],[.105,-.053,.0600,.096,-.009],[.130,-.0555,.0600,.0885,-.011],[.153,-.0555,.0575,.0845,-.013],[.174,-.0530,.0515,.0805,-.014],[.192,-.0475,.0425,.0745,-.015],[.206,-.0390,.0305,.0660,-.015],[.2165,-.0275,.0150,.0540,-.013],[.2215,-.0165,-.004,.0430,-.011]])),
 'travail':dict(S=.026,G=np.array([[-.079,-.005,.006,.040,.001],[-.077,-.015,.016,.066,.001],[-.070,-.0255,.0275,.082,.001],[-.055,-.033,.036,.089,.002],[-.030,-.037,.040,.092,.002],[.000,-.0385,.0435,.094,.001],[.030,-.0385,.047,.097,-.002],[.055,-.040,.0505,.096,-.004],[.080,-.045,.055,.089,-.007],[.105,-.0495,.0570,.0790,-.010],[.130,-.0525,.0570,.0720,-.012],[.153,-.0525,.0540,.0665,-.014],[.174,-.0495,.0475,.0610,-.015],[.192,-.0430,.0380,.0555,-.016],[.206,-.0345,.0255,.0485,-.015],[.2150,-.0245,.0110,.0405,-.013],[.2195,-.0145,-.004,.0340,-.011]])),
 'pluie':dict(S=.028,G=np.array([[-.085,-.007,.008,.050,.001],[-.082,-.019,.020,.085,.001],[-.074,-.030,.032,.105,.001],[-.055,-.0385,.0415,.118,.002],[-.030,-.0435,.0465,.125,.002],[.000,-.045,.049,.128,.001],[.030,-.045,.0525,.127,-.002],[.055,-.046,.056,.117,-.004],[.080,-.0505,.060,.103,-.007],[.105,-.055,.0620,.0910,-.009],[.130,-.0575,.0625,.0830,-.011],[.155,-.0580,.0605,.0775,-.013],[.177,-.0555,.0550,.0725,-.014],[.196,-.0495,.0455,.0665,-.014],[.211,-.0400,.0320,.0580,-.014],[.2215,-.0275,.0155,.0480,-.012],[.2265,-.0160,-.003,.0385,-.010]]))}
# anneaux de la tige : y, x centre, z centre, demi-largeur, demi-profondeur devant, derrière
TIGES={
 'securite':[(.090,.002,-.006,.040,.060,.071),(.115,.002,-.007,.040,.056,.071),(.140,.002,-.008,.0415,.053,.066),(.165,.002,-.009,.0445,.053,.063),(.190,.002,-.010,.047,.054,.063),(.205,.002,-.010,.047,.054,.063)],
 'pluie':[(.090,.002,-.006,.045,.062,.074),(.115,.002,-.007,.0445,.059,.073),(.140,.002,-.008,.0455,.058,.070),(.180,.002,-.010,.051,.063,.068),(.230,.002,-.014,.057,.068,.070),(.280,.002,-.018,.061,.071,.073),(.325,.002,-.020,.062,.072,.074),(.350,.002,-.020,.062,.072,.074)]}
FORMES['basket']=dict(S=.026,G=FORMES['travail']['G']*[1,.985,.985,1,1])
def cotes(G): f=[Pch(G[:,0],G[:,k]) for k in range(1,5)]; return lambda z:[g(z) for g in f]
def releve(z,m): return {'travail':.008,'basket':.009}.get(m,.010)*np.clip((z-.135)/.095,0,1)**2
def pied_plein(m,nz=70,nv=36):
    """Volume fermé du pied chaussé, posé sur la semelle."""
    F=FORMES[m]; G,S=F['G'],F['S']; c=cotes(G); t=np.linspace(0,1,nz); z=np.interp(t,[0,.05,.14,.82,.94,1],[G[0,0],G[1,0]+.001,G[3,0],G[-6,0],G[-3,0],G[-1,0]]); P=[]
    for zz in z:
        i,o,h,xh=c(zz); y0=S-.006+releve(zz,m); H=max(h-y0,.004); a=np.linspace(0,np.pi,nv); co,s=np.cos(a),np.sin(a); mou=np.interp(zz,[-.08,-.03,.04,.09,.15,.225],[.62,.50,.58,.74,.62,.80]); k=np.sign(co)*np.abs(co)**mou; b=np.where(co>0,o-xh,xh-i); x=xh+k*b; y=y0+H*np.abs(s)**np.interp(zz,[-.08,.02,.09,.16,.225],[.62,.72,.85,.60,.72]); P.append(np.stack([x,y,np.full(nv,zz)],1))
    P=np.array(P); Fq=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nz-1) for j in range(nv-1)]+[(i*nv+nv-1,i*nv,(i+1)*nv,(i+1)*nv+nv-1) for i in range(nz-1)]+[tuple(range(nv)),tuple(range((nz-1)*nv+nv-1,(nz-1)*nv-1,-1))]; return P.reshape(-1,3),Fq
def tige_pleine(m,n=48):
    R=[]; T=np.array(TIGES[m]); y=np.linspace(T[0,0],T[-1,0],26); I=CubicSpline(T[:,0],T[:,1:]); a=np.linspace(0,2*np.pi,n,endpoint=False)
    for h in y: cx,cz,w,dv,dr=I(h); s,c=np.sin(a),np.cos(a); q=.86; X=cx+w*np.sign(s)*np.abs(s)**q; Z=cz+np.where(c>0,dv,dr)*np.sign(c)*np.abs(c)**q; R.append(np.stack([X,np.full(n,h),Z],1))
    R=np.array(R); r=len(R); return R.reshape(-1,3),[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(r-1) for j in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range((r-1)*n,r*n))]
def fond(vols,voxel=.0022,tours=14):
    """Réunit les volumes en une seule peau lisse."""
    obs=[]
    for P,F in vols: me=bpy.data.meshes.new('v'); me.from_pydata(P.tolist(),[],F); o=bpy.data.objects.new('v',me); bpy.context.scene.collection.objects.link(o); obs.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]
    if len(obs)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m=o.modifiers.new('R','REMESH'); m.mode='VOXEL'; m.voxel_size=voxel; m.use_smooth_shade=True; s=o.modifiers.new('L','SMOOTH'); s.factor=.5; s.iterations=tours; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P=np.empty(len(e.vertices)*3); e.vertices.foreach_get('co',P); F=[list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); P=P.reshape(-1,3); T=tri(F); return P,T
def garde(M,k):
    """Ne conserve que les triangles choisis."""
    T=M['T'][k]; u=np.unique(T); r=np.full(len(M['P']),-1); r[u]=np.arange(len(u)); return {**{c:v[u] for c,v in M.items() if c!='T'},'T':r[T]}
def tube(C,r,n=6,ferme=False,aplat=1.):
    """Lacet ou bourrelet le long d'une courbe."""
    C=np.asarray(C,float); m=len(C); T=np.roll(C,-1,0)-np.roll(C,1,0) if ferme else np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; u=np.cross(T[0],[0,1,0]); u=unit(u if np.linalg.norm(u)>.1 else np.cross(T[0],[1,0,0])); U=[]
    for t in T: u=unit(u-t*(u@t)); U.append(u)
    U=np.array(U); W=np.cross(T,U); a=np.linspace(0,2*np.pi,n,endpoint=False); r=np.broadcast_to(np.asarray(r,float),(m,)); V=C[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*U[:,None]+aplat*np.sin(a)[None,:,None]*W[:,None]); F=[(i*n+j,i*n+(j+1)%n,((i+1)%m)*n+(j+1)%n,((i+1)%m)*n+j) for i in range(m if ferme else m-1) for j in range(n)]; F+=[] if ferme else [tuple(range(n-1,-1,-1)),tuple(range((m-1)*n,m*n))]; return V.reshape(-1,3),F
def courbe(P,n):
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CubicSpline(d,P)(np.linspace(0,d[-1],n))
class Lot:
    """Morceaux d'une chaussure : (couleur, coins, normales)."""
    def __init__(s): s.L=[]
    def brut(s,c,X,N): s.L.append((c,X,N))
    def forme(s,c,V,F,angle=48): X,N,_=A.lisse_normales(np.asarray(V),F,angle); s.brut(c,X,N)
def pose_zones(lot,M,zone,noms,couleur,relief,n):
    """Un cuir par zone : chaque pièce garde son épaisseur et une tranche nette."""
    I,z=A.simplifie(M['P'],M['N'],M['T'],zone,n,.30); P,N=M['P'],M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); bord={}
    for k,nom in enumerate(noms):
        q=I[z==k]
        if not len(q): continue
        e=relief[nom]; Q=P+N*e; lot.brut(couleur[nom],Q[q],N[q])
        if e<=0: continue
        for b in A.bords(q):
            a,c=Q[b],P[b]-N[b]*.0004; m=len(b)
            if m<4: continue
            nx=np.cross(np.roll(a,-1,0)-a,N[b]); V=np.concatenate([a,c]); lot.forme(couleur[nom],V,[(j,m+j,m+(j+1)%m,(j+1)%m) for j in range(m)],50); bord.setdefault(nom,[]).append((a,N[b]))
    return bord
def piqure(lot,a,N,couleur,ret=.0026,large=.0011,ferme=True,garde=None):
    """Fil de couture à quelques millimètres du bord d'une pièce."""
    a=np.array(a); m=len(a); t=np.roll(a,-1,0)-np.roll(a,1,0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12; i=np.cross(N,t); i/=np.linalg.norm(i,axis=1,keepdims=True)+1e-12; c=a+i*ret; ok=np.ones(m,bool) if garde is None else garde(a); 
    for j in range(m):
        k=(j+1)%m
        if not(ok[j] and ok[k]) or np.linalg.norm(c[k]-c[j])>3*np.linalg.norm(a[k]-a[j])+1e-3 or (c[k]-c[j])@(a[k]-a[j])<=0: continue
        q=[c[j]-i[j]*large/2+N[j]*.0003,c[j]+i[j]*large/2+N[j]*.0003,c[k]+i[k]*large/2+N[k]*.0003,c[k]-i[k]*large/2+N[k]*.0003]; X=np.array([[q[0],q[1],q[2]],[q[0],q[2],q[3]]]); nn=np.array([[N[j],N[j],N[k]],[N[j],N[k],N[k]]])
        if np.cross(X[0,1]-X[0,0],X[0,2]-X[0,0])@N[j]<0: X=X[:,::-1]; nn=nn[:,::-1]
        lot.brut(couleur,X,nn)
def contour(m,marge,n=48):
    G=FORMES[m]['G']; c=cotes(G); t=np.linspace(0,1,n//2+1); z=G[0,0]+(G[-1,0]-G[0,0])*(.5-.5*np.cos(np.pi*t)); i,o,_,_=c(z); Q=np.concatenate([np.stack([o,z],1),np.stack([i,z],1)[::-1]]); d=np.roll(Q,-1,0)-np.roll(Q,1,0); N=np.stack([d[:,1],-d[:,0]],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    for _ in range(3): N=N+.5*(np.roll(N,1,0)+np.roll(N,-1,0)); N/=np.linalg.norm(N,axis=1,keepdims=True)
    return Q+marge*N,N
def semelle(lot,m,couleur,trait,h_talon=.0,crans=True):
    """Semelle : trépointe, chant à crans, talon détaché de l'avant-pied, dessous à pavés."""
    S=FORMES[m]['S']; fin={'securite':.0075,'pluie':.007,'travail':.0055,'basket':.0012}[m]; prof=[(-.004,fin),(.0016,fin),(.0026,fin+.0015),(.0028,S*.52),(.0020,S*.56),(.0020,S*.62),(.0034,S*.66),(.0040,S-.003),(.0036,S-.0004),(.0016,S+.0014),(-.0030,S+.0022)]; prof=prof if crans else [(-.004,.0),(.0024,.0),(.0036,.0012),(.0044,S*.34),(.0036,S*.40),(.0036,S*.46),(.0046,S*.52),(.0052,S+.0005),(.0050,S+.0030),(.0040,S+.0042),(-.0010,S+.0046)]; A_=[]
    for g,y in prof: q,_=contour(m,g); A_.append(np.stack([q[:,0],y+releve(q[:,1],m),q[:,1]],1))
    A_=np.array(A_); r,n=A_.shape[:2]; F=grille(r,n,True); V=A_.reshape(-1,3); k=lambda a,b:[f for i in range(a,b) for f in F[i*n:(i+1)*n]]; lot.forme(couleur,V,[f[::-1] for f in k(0,3)+k(6,r-1)],38); lot.forme(trait,V,[f[::-1] for f in k(3,6)],38)
    # Dessous.
    b=A_[0]; h=n//2; F=[]
    for j in range(h): F.append((j,j+1,n-2-j,n-1-j)) if n-2-j>j+1 else None
    lot.forme(couleur,b,[f for f in F if f],30)
    if not crans: return
    # Crans : blocs du bord, puis pavés au milieu. Rien sous la cambrure.
    q,N=contour(m,.0022,132); z=q[:,1]; per=np.r_[0,np.cumsum(np.linalg.norm(np.roll(q,-1,0)-q,axis=1))][:-1]; tot=per[-1]; pas=.0145 if m=='securite' else .0165 if m=='pluie' else .013; nb=int(tot/pas)
    def bloc(c,u,v,a,b,h0,h1,e=.0009):
        pts=[c+u*x*a+v*y*b for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; bas=[c+u*x*(a-e)+v*y*(b-e) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; f=lambda p,y:np.array([p[0],y+(releve(p[1],m) if y>.0005 else releve(p[1],m)),p[1]]); V=[f(p,h1) for p in pts]+[f(p,h0+e) for p in pts]+[f(p,h0) for p in bas]; Q=[(i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4) for i in range(2) for j in range(4)]+[(8,11,10,9)]; s=u[0]*v[1]-u[1]*v[0]; lot.forme(couleur,np.array(V),[f_[::-1] for f_ in Q] if s>0 else Q,30)
    for i in range(nb):
        s=(i+.5)*pas*tot/(nb*pas); j=int(np.searchsorted(per,s)-1)%len(q); w=(s-per[j])/max(np.linalg.norm(q[(j+1)%len(q)]-q[j]),1e-9); p=q[j]*(1-w)+q[(j+1)%len(q)]*w; nn=unit(N[j]*(1-w)+N[(j+1)%len(q)]*w); tt=np.array([-nn[1],nn[0]]); 
        if -.012<p[1]<.036: continue      # cambrure
        bloc(p-nn*.0085,tt,nn,pas*.36,.0085,0,fin+.001)
    G=FORMES[m]['G']; c=cotes(G)
    for z0 in(-.055,-.034,.052,.073,.094,.115,.136,.157,.178):
        i_,o_,_,_=c(z0); xs=[-.012,.012] if o_-i_<.095 else [-.022,0,.022]
        for x in xs: bloc(np.array([(i_+o_)/2+x+(.0045 if int(round(z0*1000))%2 else -.0045),z0]),np.array([np.cos(.35*np.sign(x)),np.sin(.35*np.sign(x))]),np.array([-np.sin(.35*np.sign(x)),np.cos(.35*np.sign(x))]),.0085,.0046,.0006,fin+.001)
class Peau:
    """La peau d'une chaussure, avec de quoi y lancer des rayons."""
    def __init__(s,P,T): s.P,s.T=P,T; s.N=normales(P,T); s.b=BVHTree.FromPolygons(P.tolist(),T.tolist(),all_triangles=True)
    def tire(s,o,d,l=.3):
        q,n,k,_=s.b.ray_cast(Vector(o),Vector(d),l)
        if q is None: q,n,k,_=s.b.find_nearest(Vector(o))
        return np.array(q),s.N[s.T[k]].mean(0)
def bosses(P,N,plis,grain=.0005,graine=3):
    """Plis de marche et irrégularités de la matière."""
    r=np.random.default_rng(graine); d=np.zeros(len(P)); f=r.normal(0,1,(6,3)); f/=np.linalg.norm(f,axis=1,keepdims=True); f*=r.uniform(90,210,(6,1)); ph=r.uniform(0,6.3,6)
    for k,p in zip(f,ph): d+=grain*.55*np.sin(P@k+p)
    for champ,c,w,a,portee in plis: t=champ(P); d-=a*np.exp(-((t-c)/w)**2)*portee(P); d+=a*.55*np.exp(-((t-c-1.7*w)/(1.1*w))**2)*portee(P)
    return P+N*d[:,None]
def decoupe(M,champs,ordre,coul,relief,n,lot):
    for nom in champs: M=fend(M,champs[nom](M['P0']))
    C=M['P0'][M['T']].mean(1); z=np.full(len(C),len(ordre)); noms=[*ordre,'reste']
    for k in range(len(ordre)-1,-1,-1): z[champs[ordre[k]](C)>0]=k
    return pose_zones(lot,M,z,noms,coul,relief,n)
def oeillet(lot,c,n,t,r=.0046,crochet=False):
    n=unit(n); u=unit(t-n*(t@n)); v=np.cross(n,u); a=np.linspace(0,2*np.pi,11)[:-1]; R=lambda r_,h:[c+r_*(u*np.cos(x)+v*np.sin(x))+n*h for x in a]; m=len(a)
    if crochet:      # crochet de laçage : une patte repliée
        s=[(-.0045,.0006),(.0010,.0008),(.0048,.0030),(.0040,.0062),(-.0010,.0068),(-.0026,.0056)]; V=[c+v*x+u*y*w+n*h for x,h in s for y,w in((-1,.0038),(1,.0038))]; F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(s)-1)]; lot.forme('metal',np.array(V),F,30); return
    lot.forme('metal',np.array(R(r,.0001)+R(r*.92,.0012)+R(r*.52,.0011)+R(r*.46,-.0006)),[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(3) for j in range(m)],40); lot.forme('fond',np.array(R(r*.5,.0002)),[tuple(range(m))],30)
def lacage(lot,peau,ligne,rangs,ecart,couleur,crochets=0,noeud=True,r=.0019,marge=.004):
    """ligne : points du milieu du laçage, du bas vers le haut. Lacets croisés, œillets, et une boucle nouée."""
    L=courbe(ligne,60); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); trou=[]
    for k,q in enumerate(rangs):
        i=int(np.argmin(abs(s-q*s[-1]))); c,t=L[i],T[i]; n=unit(np.cross(t,[1,0,0])); n=n if n[1]+n[2]>0 else -n; l=unit(np.cross(t,n)); l=l if l[0]>0 else -l; pair=[]
        for sg in(-1,1): p,nn=peau.tire(c+l*sg*(ecart if np.isscalar(ecart) else ecart[k])+n*.02,-n,.06); pair.append((p+nn*marge,nn,t))
        trou.append((pair,c,n,t,l))
    for k,(pair,*_) in enumerate(trou):
        for p,nn,t in pair: oeillet(lot,p,nn,t,crochet=k>=len(trou)-crochets)
    haut=lambda k,sg:trou[k][0][(sg+1)//2][0]+trou[k][0][(sg+1)//2][1]*(.0018 if k<len(trou)-crochets else .0040)
    n0=trou[0][2]; lot.forme(couleur,*tube(courbe([haut(0,-1)-n0*.002,.5*(haut(0,-1)+haut(0,1))+n0*.0035,haut(0,1)-n0*.002],7),r,5),70)
    for k in range(len(trou)-1):
        for sg in(-1,1): a,b=haut(k,sg),haut(k+1,-sg); n=unit(trou[k][2]+trou[k+1][2]); e=.0034+(.0030 if sg*(-1)**k>0 else 0); lot.forme(couleur,*tube(courbe([a-n*.0025,a*.75+b*.25+n*e*.7,.5*(a+b)+n*e,a*.25+b*.75+n*e*.7,b-n*.0020],7),r,5),70)
    if not noeud: return
    pair,c,n,t,l=trou[-1]; c=.5*(haut(len(trou)-1,-1)+haut(len(trou)-1,1))+n*.0065; lot.forme(couleur,*tube(courbe([haut(len(trou)-1,-1),c-n*.002,haut(len(trou)-1,1)],7),r,5),70); g=np.array([0,-1.,0])
    b=np.array([[-.0035,-.0025],[.0035,-.0030],[.0045,.0025],[-.0025,.0035]]); lot.forme(couleur,*tube(courbe([c+l*x+t*y+n*.001 for x,y in b],8),r*1.25,5),70)
    for sg in(-1,1):         # deux boucles et deux bouts qui retombent
        q=[c,c+l*sg*.013+n*.007+t*.004,c+l*sg*.030+n*.006+g*.008,c+l*sg*.034+n*.003+g*.021,c+l*sg*.024+n*.004+g*.020,c+l*sg*.010+n*.004+g*.007,c+n*.001]; lot.forme(couleur,*tube(courbe(q,15),r*.95,5),70)
        q=[c,c+l*sg*.007+n*.005+g*.010,c+l*sg*.012+n*.004+g*.026,c+l*sg*.013+n*.003+g*.043]; lot.forme(couleur,*tube(courbe(q,8),r*.95,5),70)
def ouverture(lot,M,peau,bourre,couleur,fond_y,doublure='doublure',n=36,rentre=.0075):
    """Bord haut : bourrelet, puis doublure qui descend à l'intérieur."""
    b=max(A.bords(M['T']),key=lambda b:M['P'][b][:,1].mean()); E=M['P'][b]; c0=E.mean(0); a=np.arctan2(E[:,0]-c0[0],E[:,2]-c0[2]); o=np.argsort(a); th=np.linspace(-np.pi,np.pi,n,endpoint=False); C=np.stack([np.interp(th,a[o],E[o,k],period=2*np.pi) for k in range(3)],1); C=np.stack([gaussian_filter(C[:,k],1.3,mode='wrap') for k in range(3)],1); d=C-c0; d[:,1]=0; d/=np.linalg.norm(d,axis=1,keepdims=True)
    lot.forme(couleur,*tube(C-d*bourre*.55,bourre,7,True,1.),70); R=[C-d*(bourre*1.35)]; H=C[:,1]-fond_y
    for k,(w,q) in enumerate(((.35,rentre),(.7,rentre*1.1),(1.,rentre*1.6))): R.append(C-d*q-np.outer(H*w,[0,1,0]))
    R=np.array(R); m=len(R); V=np.concatenate([R.reshape(-1,3),[R[-1].mean(0)]]); lot.forme(doublure,V,[f[::-1] for f in grille(m,n,True)]+[((m-1)*n+(j+1)%n,(m-1)*n+j,m*n) for j in range(n)],70); return C
def languette(lot,bas,haut,avant,large,epais,couleur,n=9,m=9):
    """Languette matelassée. bas, haut : milieu ; avant : normale vers l'extérieur."""
    bas,haut=np.array(bas,float),np.array(haut,float); up=unit(haut-bas); L=np.linalg.norm(haut-bas); av=unit(np.array(avant)-up*(np.array(avant)@up)); lat=np.cross(up,av); G=[]
    for face in(1,-1):
        for v in np.linspace(0,1,n):
            for u in np.linspace(-1,1,m): w=large/2*(1-.40*max(0,(v-.70)/.30)**2.4); b=np.sqrt(max(0,1-u**4))*np.sqrt(max(0,1-max(0,(v-.86)/.14)**2)); G.append(bas+up*v*L+lat*u*w-av*(u*u)*large*.13+av*face*epais/2*(.35+.65*b)+av*.006*v**2)
    V=np.array(G); F=grille(n,m); k=n*m; Q=[f for f in F]+[tuple(k+i for i in f[::-1]) for f in F]; t=[(n-1)*m+j for j in range(m)]; g=[i*m for i in range(n)]; d=[i*m+m-1 for i in range(n)]
    for ch,sens in((t,1),(g,1),(d,-1)): Q+=[((a,b,k+b,k+a) if sens<0 else (b,a,k+a,k+b)) for a,b in zip(ch[:-1],ch[1:])]
    if np.cross(lat,up)@av<0: Q=[f[::-1] for f in Q]
    lot.forme(couleur,V,Q,60)
