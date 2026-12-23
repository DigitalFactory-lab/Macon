"""Le pantalon de chantier : ceinture, poches flottantes, poche cuisse à rabat, poche mètre, passant marteau, poches genouillères."""
import numpy as np
from tissu import *
class Jambe:
    """Repère d'une jambe dans la pose de coupe : hauteur y et angle phi, 0 devant, 90 vers l'extérieur."""
    def __init__(s,d,c): s.c=c; s.sg=1 if c=='L' else -1; s.h,s.k,s.a=d[f'J_upperleg01_{c}'],d[f'J_lowerleg01_{c}'],d[f'J_foot_{c}']
    def axe(s,y):
        if y>=s.h[1]: return np.array([s.h[0],y,s.h[2]+.004])
        a,b=(s.k,s.h) if y>=s.k[1] else (s.a,s.k); w=(y-a[1])/(b[1]-a[1]); p=a+(b-a)*w; p=np.array([p[0],y,p[2]]); return p
    def rayon(s,phi,y): f=np.radians(phi); return s.axe(y),np.array([s.sg*np.sin(f),0,np.cos(f)])
    def cadre(s,phi,y0,y1,L,r=.108,pente=0,coins=0,bas=0):
        """Rectangle de largeur L centré sur phi, de y0 en bas à y1 en haut. pente : le bord extérieur plus haut ; coins : angles du bas coupés."""
        H=y1-y0
        def place(u,v):
            x=(u-.5)*L; y=y0+v*H+pente*(u-.5)*v; q=min(u,1-u)*L; w=(1-v)*H
            if coins and q<coins and w<coins: y+=max(0,coins-q-w)*.5; x+=(1 if u<.5 else -1)*max(0,coins-q-w)*.5
            if bas: y+=bas*(2*u-1)**2*(1-v)
            return s.rayon(phi+np.degrees(x/r),y)
        return place
def anneau(t,y,z0,n,ep):
    """Contour drapé du haut du pantalon à la hauteur y."""
    f=np.linspace(0,2*np.pi,n,endpoint=False); P=np.array([t.vers((0,y,z0),(np.sin(a),0,np.cos(a))) for a in f]); return P
def ceinture(t,n):
    """Sangle bien ronde ; la toile qui se trouve derrière est serrée dessous."""
    hs=[.9535,.9550,.9720,.9890,.9905]; e=[-.0035,.0036,.0042,.0036,-.0035]; R=np.array([anneau(t,y,0.,n,0) for y in hs]); cen=R.mean((0,1)); m=R.mean(0); N=m-cen; N[:,1]=0; r=np.linalg.norm(N,axis=1); N/=r[:,None]; r=np.max(np.linalg.norm((R-cen)*[1,0,1],axis=-1),0); r=np.maximum(gaussian_filter(r,2.,mode='wrap'),gaussian_filter(np.maximum.reduce([np.roll(r,k) for k in(-1,0,1)]),1.5,mode='wrap')-.002); haut=R[...,1].mean(1); B=np.stack([np.stack([cen[0]+N[:,0]*(r+x),np.full(n,h),cen[2]+N[:,2]*(r+x)],1) for x,h in zip(e,haut)])
    y0=t.P0[:,1]; k=np.clip((y0-.942)/.010,0,1); a=np.arctan2(t.P1[:,0]-cen[0],t.P1[:,2]-cen[2]); th=np.arctan2(N[:,0],N[:,2]); o=np.argsort(th); rb=np.interp(a,th[o],r[o],period=2*np.pi)-.0005; q=t.P1-cen; rr=np.hypot(q[:,0],q[:,2]); f=np.where(rr>rb,rb/np.maximum(rr,1e-6),1); f=1+(f-1)*k; t.P1[:,0]=cen[0]+q[:,0]*f; t.P1[:,2]=cen[2]+q[:,2]*f; t.refait(); return B
def pliant(t,j):
    """Un mètre pliant dépasse de sa poche."""
    a=t.vers(*j.rayon(104,.700)); b=t.vers(*j.rayon(104,.745)); n=t.N[t.T[t.b1.find_nearest(Vector(b))[2]]].mean(0); up=unit(b-a); n=unit(n-up*(n@up)); lat=np.cross(up,n); c=b+n*.0125; p=Piece('metre-pliant','jaune'); xs=[-.0165,.0165]; k=5
    for i in range(k):      # branches empilées
        z=(i-(k-1)/2)*.0031; h=.052-.0012*(i%2); w=.0165; e=.0014; pr=[(-w,-.03),(w,-.03),(w,h-.007),(w-.004,h-.002),(w-.009,h),(-w+.009,h),(-w+.004,h-.002),(-w,h-.007)]; F_=[c+lat*x+up*y+n*(z+e) for x,y in pr]; B_=[c+lat*x+up*y+n*(z-e) for x,y in pr]; m=len(pr); p.ajoute(np.array(F_+B_),[tuple(range(m))]+[(m+q,m+(q+1)%m,(q+1)%m,q) for q in range(m)]+[tuple(range(2*m-1,m-1,-1))])
    q=[c+n*.0082+up*.040+lat*.0055*np.cos(x)+up*.0055*np.sin(x) for x in np.linspace(0,2*np.pi,9)[:-1]]; p.ajoute(np.array(q),[tuple(range(8))],'metal'); return p
def monte(d,t):
    L=[]; J={c:Jambe(d,c) for c in 'LR'}; z0=.0
    # --- Ceinture : sangle, passants, boucle -----------------------------------------------------
    n=56; B=ceinture(t,n)
    cen=B.mean((0,1)); p=Piece('ceinture','ceinture'); p.ajoute(B,grille(len(B),n,True)); L.append(p); milieu=B[2]; T=np.roll(milieu,-1,0)-np.roll(milieu,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.stack([T[:,2]*0,T[:,0]*0,T[:,0]*0],1); N=np.cross(T,[0,1,0]); N*=np.sign((N*(milieu-cen)).sum(1))[:,None]
    def barre(p,c,ex,ey,ez,a,b,h,c_=None):      # petit bloc aux arêtes adoucies
        q=np.array([[x*(a-.0012*(z>0)),y*(b-.0012*(z>0)),z] for z in(0,.7*h,h) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]); q[4:8]=[[x*a,y*b,.7*h] for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; V=c+q[:,:1]*ex+q[:,1:2]*ey+q[:,2:]*ez; F=[(i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j) for i in range(2) for j in range(4)]+[(8,9,10,11)]; p.ajoute(V,F,c_)
    pas=Piece('passants','toile')
    for a in(28,68,112,155,205,248,292,332):
        i=int(round(a/360*n))%n; barre(pas,milieu[i]+N[i]*.0005,T[i],np.array([0,1.,0]),N[i],.0068,.0262,.0040)
    L.append(pas); bo=Piece('boucle','metal'); c0=milieu[0]+N[0]*.003; ex,ez=T[0],N[0]; ey=np.cross(ez,ex); ey*=np.sign(ey[1])
    for s in(-1,1): barre(bo,c0+ey*s*.0205,ex,ey,ez,.0285,.0030,.0045); barre(bo,c0+ex*s*.0262,ex,ey,ez,.0026,.0200,.0045)
    barre(bo,c0+ex*.002,ex,ey,ez,.0250,.0022,.0052); L.append(bo)
    # --- Braguette : une simple surépaisseur piquée --------------------------------------------
    L.append(poche(t,'braguette',lambda u,v:(np.array([.004+.038*(u-.0)-.012*(1-v)**2*u,.862+.088*v+.010*(1-v)*u,.0]),np.array([0,0,1.])),.036,.088,3,5,ep=.0022,bord=.0014,raide=1.2,soufflet=.004,couleur='toile'))
    for c in 'LR':
        j=J[c]; g=c=='L'
        # --- Entrée de poche en biais --------------------------------------------------------
        tt=np.linspace(0,1,12); pts=np.array([t.vers(*j.rayon(56+44*x**1.1,.950-.135*x)) for x in tt]); nn=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in pts]); L.append(ruban(t,'biais',(pts,nn),.014,.0024,'panneau',raide=.8))
        # --- Poche flottante, accrochée sous la ceinture --------------------------------------
        fl=poche(t,'flottante',j.cadre(13,.745,.940,.138,pente=-.022,coins=.030),.138,.195,7,8,ep=.0105,bord=.0040,raide=4.,soufflet=.018,couleur='panneau',haut=.0135); L.append(fl)
        L.append(poche(t,'rebord',j.cadre(13,.912,.941,.141,pente=-.004),.141,.029,7,1,ep=.0030,bord=.0022,raide=4.,soufflet=.006,couleur='toile',piqure=.005,rebord=.004,rond=.004,gondole=0,sur=[fl]))
        # --- Poche genouillère ----------------------------------------------------------------
        ge=poche(t,'genou',j.cadre(4,.374,.626,.170,r=.094,coins=.024),.170,.252,8,11,ep=.0068,bord=.0020,raide=2.2,soufflet=.022,couleur='panneau',piqure=.009); L.append(ge)
        L.append(poche(t,'genou-rabat',j.cadre(4,.590,.632,.174,r=.094),.174,.042,8,2,ep=.0032,bord=.0022,raide=2.4,soufflet=.008,couleur='renfort',piqure=.006,rebord=.003,rond=.005,gondole=.0004,sur=[ge]))
        if g:
            # --- Grande poche cuisse à soufflet, poche téléphone et rabat ----------------------
            cu=poche(t,'cuisse',j.cadre(105,.540,.735,.165,r=.106,coins=.030),.165,.195,7,8,ep=.0165,bord=.0030,raide=3.5,soufflet=.013,couleur='toile',piqure=.008); L.append(cu)
            te=poche(t,'telephone',j.cadre(92,.566,.690,.072,r=.115,coins=.010),.072,.124,3,5,ep=.0050,bord=.0022,raide=3.5,soufflet=.008,couleur='panneau',piqure=.005,rebord=.004,rond=.006,gondole=.0005,sur=[cu]); L.append(te)
            L.append(poche(t,'cuisse-rabat',j.cadre(105,.690,.756,.173,r=.108,coins=.016),.173,.066,8,3,ep=.0032,bord=.0022,raide=3.5,soufflet=.010,couleur='panneau',piqure=.006,rebord=.0035,rond=.006,sur=[cu,te]))
        else:
            # --- Poche à mètre et poche à outils -----------------------------------------------
            L.append(poche(t,'metre',j.cadre(104,.515,.752,.070,r=.106,coins=.012),.070,.237,3,9,ep=.0140,bord=.0030,raide=3.,soufflet=.014,couleur='panneau',piqure=.006,haut=.018,rond=.006)); L.append(pliant(t,j))
            L.append(poche(t,'outils',j.cadre(66,.638,.748,.078,r=.108,coins=.014),.078,.110,4,5,ep=.0085,bord=.0026,raide=3.,soufflet=.010,couleur='panneau',piqure=.006,haut=.011,rond=.006))
        # --- Passant pour le marteau, au-dessus de la poche --------------------------------------
        a=np.linspace(0,1,11); y=(.862-.080*a) if g else (.870-.070*a); pts=np.array([t.vers(*j.rayon(104,h)) for h in y]); nn=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in pts]); nn=np.stack([gaussian_filter(nn[:,k],4,mode='nearest') for k in range(3)],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); L.append(ruban(t,'marteau',(pts+nn*(.016*np.sin(np.pi*a)**.7)[:,None],nn),.024,.003,'panneau',raide=0))
    return L
if __name__=='__main__':
    import sys; from visu import *
    c=np.load('coupes.npz'); d=np.load('drape-pantalon.npz'); t=Tissu(c['pantalon_P'],d['P'],d['F']); L=monte(c,t); s=scene(700,900,int(sys.argv[2]) if len(sys.argv)>2 else 16); F=lambda f:[list(dict.fromkeys(q)) for q in f.tolist()]
    M={'toile':mat('toile',(112,114,114),.85,.2),'panneau':mat('panneau',(45,48,52),.8,.25),'ceinture':mat('ceinture',(28,26,25),.5),'metal':mat('metal',(150,152,150),.3),'jaune':mat('jaune',(226,184,60),.5)}
    maille('corps',d['C'],F(d['FC']),mat('peau',(214,212,205),.4)); maille('pantalon',d['P'],F(d['F']),M['toile'],sub=0); n=0
    for p in L:
        V,G,C=p.sort(); o=maille(p.nom,V,G,M[p.couleur],lisse=False); n+=sum(len(q)-2 for q in G)
    print(len(L),'pièces',n,'triangles'); maille('sol',[(-3,0,-3),(3,0,-3),(3,0,3),(-3,0,3)],[(3,2,1,0)],mat('sol',(150,150,150),.9))
    planche(s,sys.argv[1] if len(sys.argv)>1 else 'pantalon.png',[((0,1.0,3.2),(0,.55,0),21),((2.5,.95,2.0),(0,.55,0),21),((-2.5,.95,2.0),(0,.55,0),21)],700,900)
