"""Géométrie des maisons voisines, des haies et des touffes. Repère du plan : x, y, z en mètres."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from modele import *
from collections import defaultdict
X,C,nom,trees,brut=charge()
M=X.mean(1)
dehors=(M[:,0]<-5.4)|(M[:,0]>17.3)|(M[:,1]<-15.0)|(M[:,1]>14.9)
def u2(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
# --- Maisons : prismes d'origine ---------------------------------------------------------------
def prismes():
    R=[]
    for code in(0x23150f,0x43170b,0xc7c1b0):
        T=X[(nom=='mat')&(C==code)&dehors]
        for g in morceaux(T):
            P=np.unique(np.round(T[g].reshape(-1,3),2),axis=0)
            if np.ptp(P,axis=0).max()<5: continue
            bas=[p[:2] for p in P if abs(p[2]+.25)<.01]; he=sorted(set(P[:,2]))[1]; hr=P[:,2].max(); fa=P[P[:,2]==hr][:,:2]
            if len(bas)==3: # la maison du nord-est dépasse la limite d'export : quatrième angle reconstruit
                b=np.array(bas); d=[np.dot(b[(i+1)%3]-b[i],b[(i+2)%3]-b[i]) for i in range(3)]; i=int(np.argmin(np.abs(d))); bas.append(b[(i+1)%3]+b[(i+2)%3]-b[i])
            b=np.array(bas); c=b.mean(0); a=np.arctan2(b[:,1]-c[1],b[:,0]-c[0]); b=b[np.argsort(a)]
            if np.linalg.norm(b[1]-b[0])<np.linalg.norm(b[2]-b[1]): b=np.roll(b,-1,axis=0)
            R.append(dict(code=code,p=b,he=he,hr=hr))
    return R
H=prismes()
H.sort(key=lambda h:(round(h['p'].mean(0)[1]),h['p'].mean(0)[0]))
def murs(h):
    for i in range(4):
        O=h['p'][i]; E=h['p'][(i+1)%4]; L=np.linalg.norm(E-O); r=(E-O)/L; yield i,O,r,np.array([r[1],-r[0]]),round(L,2)
# --- Fenêtres : centres des vitrages d'origine ---------------------------------------------------
V=X[(nom=='mat')&(C==0x0f171d)]; idv=np.flatnonzero((nom=='mat')&(C==0x0f171d)); FEN=[]; PORTES=[]
for g in morceaux(V):
    P=V[g].reshape(-1,3); c=(P.max(0)+P.min(0))/2; h=np.ptp(P[:,2]); large=np.sqrt(np.ptp(P[:,0])**2+np.ptp(P[:,1])**2)
    best=None
    for k,m in enumerate(H):
        for i,O,r,n,L in murs(m):
            s=np.dot(c[:2]-O,r); d=np.dot(c[:2]-O,n)
            if abs(d)<.45 and .1<s<L-.1 and (best is None or abs(d)<abs(best[4])): best=(k,i,s,c[2],d,large,h)
    if large<.4: PORTES.append((c,best,g)); continue
    assert best,(c,large); FEN.append(best)
print('maisons',len(H),'fenêtres',len(FEN),'portes vitrées',len(PORTES))
# --- Quadrilatères accumulés par matière ----------------------------------------------------------
class Lot:
    def __init__(s): s.P=[];s.UV=[];s.C=[];s.K=[]
    def quad(s,p,uv,c=(1,1,1),carte=None):
        """p : 4 points dans le sens direct vus de l'extérieur ; carte : (id, 4 couples en mètres)."""
        s.P.append(p); s.UV.append(uv); s.C.append(c if np.ndim(c)==2 else [c]*4); s.K.append(carte)
ROUGE,BLANCHE,TUILE,TRIM=Lot(),Lot(),Lot(),Lot()
PLATS=[]    # garnitures dans le plan du mur : sans effet sur les ombres
VITRE=dict(P=[],loc=[],g=[],n=[],ouv=[]) 
CARTES=[]   # largeur, hauteur, densité
def carte(w,h,d): CARTES.append((w,h,d)); return len(CARTES)-1
# Atlas des garnitures (1024 x 1024) : rouleaux, pierre bleue, zone blanche.
def at(x0,y0,x1,y1): return [(x0/1024,1-y1/1024),(x1/1024,1-y1/1024),(x1/1024,1-y0/1024),(x0/1024,1-y0/1024)]
UNI=[(.75,.70)]*4
STYLES={ # teinte de brique, châssis, soubassement cimenté, linteau
 0:dict(t=(.80,.80,.84),ch=(.052,.056,.062)),1:dict(t=(1.,1.,1.),ch=(.70,.70,.67)),2:dict(t=(.88,.84,.84),ch=(.052,.056,.062)),3:dict(t=(1.05,.98,.92),ch=(.66,.66,.63)),
 4:dict(t=(1.18,.98,.86),ch=(.23,.13,.07)),5:dict(t=(.90,.90,.92),ch=(.052,.056,.062)),6:dict(t=(1.,1.,1.),ch=(.12,.15,.14)),7:dict(t=(1.,.99,.96),ch=(.052,.056,.062)),8:dict(t=(1.,1.,1.),ch=(.70,.70,.67))}
rng=np.random.default_rng(2)
def fenetre(k,i,O,r,n,s0,s1,z0,z1,cid,etage):
    """Tableau, appui en pierre bleue, dormant, ouvrants et vitrage en retrait."""
    st=STYLES[k]; Lq=lambda s,z,d=0.: np.array([*(O+r*s-n*d),z]); w=s1-s0; h=z1-z0; ret=.11
    lm=lambda a,b,c,d:(cid,[(a,b+.25),(c,b+.25),(c,d+.25),(a,d+.25)])
    lot=BLANCHE if H[k]['code']==0xc7c1b0 else ROUGE
    # Tableaux : la brique tourne dans l'ouverture. Ombres propres au retrait, par sommet.
    f=lambda v:[tuple(np.array(st['t'])*x) for x in v]
    for q,uv,c in(
      ([Lq(s0,z0),Lq(s0,z0,ret),Lq(s0,z1,ret),Lq(s0,z1)],[(s0/2.4,(z0+.25)/2.4),((s0+ret)/2.4,(z0+.25)/2.4),((s0+ret)/2.4,(z1+.25)/2.4),(s0/2.4,(z1+.25)/2.4)],f([.80,.62,.45,.62])),
      ([Lq(s1,z0,ret),Lq(s1,z0),Lq(s1,z1),Lq(s1,z1,ret)],[((s1-ret)/2.4,(z0+.25)/2.4),(s1/2.4,(z0+.25)/2.4),(s1/2.4,(z1+.25)/2.4),((s1-ret)/2.4,(z1+.25)/2.4)],f([.62,.80,.62,.45]))):
        lot.quad(q,uv,c,(cid,[(s0-.05 if q[0][0]==Lq(s0,z0)[0] else s1+.05,(z0+z1)/2+.25)]*4))
    TRIM.quad([Lq(s0,z1,ret),Lq(s1,z1,ret),Lq(s1,z1),Lq(s0,z1)][::-1],UNI,[(.16,.15,.14)]*4,(cid,[((s0+s1)/2,z1+.32)]*4))
    # Appui : nez arrondi simplifié, débord de 5 cm.
    a0,a1,zb,zt,nez=s0-.05,s1+.05,z0-.075,z0,-.055; pb=(.23,.245,.26)
    e=(a1-a0); bl=lambda hh:at(0,184,min(512,e/1.2*512*.66),184+hh)
    TRIM.quad([Lq(a0,zb,nez),Lq(a1,zb,nez),Lq(a1,zt-.004,nez),Lq(a0,zt-.004,nez)],bl(40),[tuple(np.array(pb)*x) for x in(.80,.80,1.12,1.12)],lm(a0,zb,a1,zt))
    TRIM.quad([Lq(a0,zt-.004,nez),Lq(a1,zt-.004,nez),Lq(a1,zt+.012,ret),Lq(a0,zt+.012,ret)],at(0,230,512,290),[tuple(np.array(pb)*x) for x in(1.7,1.7,1.0,1.0)],(cid,[(a0,z0+.0),(a1,z0+.0),(a1,z0+.05),(a0,z0+.05)]))
    TRIM.quad([Lq(a0,zb,0),Lq(a0,zb,nez),Lq(a0,zt,nez),Lq(a0,zt,0)],UNI,[tuple(np.array(pb)*.75)]*4,(cid,[(a0,z0)]*4)); TRIM.quad([Lq(a1,zb,nez),Lq(a1,zb,0),Lq(a1,zt,0),Lq(a1,zt,nez)],UNI,[tuple(np.array(pb)*.75)]*4,(cid,[(a1,z0)]*4))
    # Menuiserie : dormant de 5 cm, ouvrants de 5,5 cm un peu en retrait.
    ch=np.array(st['ch']); milieu=(cid,[((s0+s1)/2,(z0+z1)/2+.25)]*4)
    def anneau(a,b,c,d,e_,prof,fond,cl,om):
        for q in([(a,c),(b,c),(b-e_,c+e_),(a+e_,c+e_)],[(b,c),(b,d),(b-e_,d-e_),(b-e_,c+e_)],[(b,d),(a,d),(a+e_,d-e_),(b-e_,d-e_)],[(a,d),(a,c),(a+e_,c+e_),(a+e_,d-e_)]):
            TRIM.quad([Lq(x,y,prof) for x,y in q],UNI,[tuple(ch*cl)]*4,milieu)
        a+=e_;b-=e_;c+=e_;d-=e_
        for q,o in(([(a,c,prof),(b,c,prof),(b,c,fond),(a,c,fond)],1.25),([(b,c,prof),(b,d,prof),(b,d,fond),(b,c,fond)],.7),([(b,d,prof),(a,d,prof),(a,d,fond),(b,d,fond)],.35),([(a,d,prof),(a,c,prof),(a,c,fond),(a,d,fond)],.7)):
            TRIM.quad([Lq(*p) for p in q],UNI,[tuple(ch*o*om)]*4,milieu)
        return a,b,c,d
    a,b,c,d=anneau(s0,s1,z0+.012,z1,.045,ret-.02,ret+.0,.92,1.)
    vant=[(a,b)] if w<1.4 else [(a,(a+b)/2),((a+b)/2,b)]
    piece=int(rng.choice([0,1,4,5,7] if etage==0 else [2,3,6,2,3])); hab=int(rng.choice([0,1,2,3,4,5,6,7,8],p=[.13,.13,.15,.13,.11,.08,.10,.09,.08] if etage==0 else [.08,.17,.20,.16,.17,.09,.04,.03,.06]))
    dec=rng.uniform(-.55,.55); lum=rng.uniform(.75,1.3)
    for j,(p,q) in enumerate(vant):
        x0,x1,y0,y1=anneau(p,q,c,d,.055,ret+.0,ret+.028,1.04,1.)
        VITRE['P'].append([Lq(x0,y0,ret+.028),Lq(x1,y0,ret+.028),Lq(x1,y1,ret+.028),Lq(x0,y1,ret+.028)])
        sm=(s0+s1)/2; VITRE['loc'].append([(x0-sm,y0-z0),(x1-sm,y0-z0),(x1-sm,y1-z0),(x0-sm,y1-z0)])
        VITRE['g'].append((piece,hab,dec,lum)); VITRE['n'].append(n); VITRE['ouv'].append((w,h,cid,(s0+s1)/2,(z0+z1)/2+.25,j))
for k,h in enumerate(H):
    st=STYLES[k]; blanc=h['code']==0xc7c1b0; lot=BLANCHE if blanc else ROUGE
    for i,O,r,n,L in murs(h):
        pignon=i%2==1; ht=(h['hr'] if pignon else h['he'])+.25; cid=carte(L,ht,24); dec=.1 if pignon else 0.  # appareil continu aux angles
        ouv=[]
        for (kk,ii,s,z,d,large,hh) in FEN:
            if(kk,ii)!=(k,i): continue
            w=1.6 if large>1.3 else 1.2; s0=round((s-w/2)/.1)*.1; etage=int(z>2.5)
            z0=(3.225 if etage else .75) if w>1.4 else (3.3 if etage else .975); hv=1.425 if w>1.4 else 1.2
            ouv.append((round(s0,3),round(s0+w,3),z0,round(z0+hv,4),etage))
        S=sorted({0.,L,*[x for o in ouv for x in(round(o[0]-.1,3),o[0],o[1],round(o[1]+.1,3))]}); Z=sorted({0.,.30,h['he']+.25,*[x for o in ouv for x in(o[2],o[3],round(o[3]+.225,4))]})
        Lq=lambda s,z:np.array([*(O+r*s),z-.25])
        for a,b in zip(S,S[1:]):
            for c,d in zip(Z,Z[1:]):
                m=((a+b)/2,(c+d)/2)
                if any(o[0]<m[0]<o[1] and o[2]<m[1]<o[3] for o in ouv): continue
                q=[Lq(a,c),Lq(b,c),Lq(b,d),Lq(a,d)]; lm=(cid,[(a,c),(b,c),(b,d),(a,d)])
                li=[o for o in ouv if o[0]-.1<m[0]<o[1]+.1 and o[3]<m[1]<o[3]+.225]
                if li:
                    o=li[0]; y=0 if not blanc else 90; f=lambda s:(s-o[0]+.1)/2.4; TRIM.quad(q,[(f(a),1-(y+84.5)/1024),(f(b),1-(y+84.5)/1024),(f(b),1-(y+.5)/1024),(f(a),1-(y+.5)/1024)],st['t'],lm); PLATS.append(len(TRIM.P)-1); continue
                if d<=.301 and k in(0,2,4,6,7): TRIM.quad(q,UNI,(.17,.17,.165) if not blanc else (.20,.20,.195),lm); PLATS.append(len(TRIM.P)-1); continue
                lot.quad(q,[((s+dec)/2.4,z/2.4) for s,z in((a,c),(b,c),(b,d),(a,d))],st['t'],lm)
        if pignon:
            e=h['he']+.25; q=[Lq(0,e),Lq(L,e),Lq(L/2,ht),Lq(L/2,ht)]; lot.quad(q,[((s+dec)/2.4,z/2.4) for s,z in((0,e),(L,e),(L/2,ht),(L/2,ht))],st['t'],(cid,[(0,e),(L,e),(L/2,ht),(L/2,ht)]))
        for o in ouv: fenetre(k,i,O,r,n,o[0],o[1],o[2]-.25,o[3]-.25,cid,o[4])
    # Toit : deux pans débordants, 12 cm d'épaisseur, rives et sous-faces peintes.
    p=h['p']; ax=u2(p[1]-p[0]); la=np.linalg.norm(p[1]-p[0]); lb=np.linalg.norm(p[2]-p[1]); c0=(p[0]+p[3])/2; pente=(h['hr']-h['he'])/(lb/2); db,dr,ep=.33,.30,.11
    for sg in(-1,1):
        nb=np.array([ax[1],-ax[0]])*sg; pt=lambda a,b,dz=0.:np.array([*(c0+ax*a+nb*b),h['hr']-b*pente+dz]); lr=(lb/2+dr); hyp=lr*np.hypot(1,pente); cid=carte(la+2*db,hyp,9)
        g,d_=(-db,la+db) if sg>0 else (la+db,-db); u0,u1=0,(la+2*db)
        TUILE.quad([pt(g,lr,ep),pt(d_,lr,ep),pt(d_,0,ep),pt(g,0,ep)],[(u0/2.4,0),(u1/2.4,0),(u1/2.4,hyp/2.56),(u0/2.4,hyp/2.56)],[(1,1,1)]*4,(cid,[(0,0),(u1,0),(u1,hyp),(0,hyp)]))
        bl=(.60,.60,.575); W=(cid,[(u1/2,hyp*.4)]*4)
        TRIM.quad([pt(g,lr,-.02),pt(d_,lr,-.02),pt(d_,lr,ep),pt(g,lr,ep)],UNI,(.045,.048,.052),W)                      # rive basse
        TRIM.quad([pt(d_,lr,-.02),pt(g,lr,-.02),pt(g,lb/2-.02,-.02),pt(d_,lb/2-.02,-.02)],UNI,tuple(np.array(bl)*.34),W)    # sous-face
        for a,s_ in((g,1),(d_,-1)):
            q=[pt(a,0,-.06),pt(a,lr,-.06),pt(a,lr,ep+.01),pt(a,0,ep+.01)]; TRIM.quad(q if s_*sg>0 or True else q[::-1],UNI,bl if (k%2) else (.11,.115,.12),W)
            m=0. if a<la/2 else la; TRIM.quad([pt(a,lr,-.06),pt(a,0,-.06),pt(m,0,-.06),pt(m,lr,-.06)],UNI,tuple(np.array(bl)*.30),W)
    # Faîtières.
    n_=6; R_=.13; zc=h['hr']+ep-.035
    pf=lambda a,t,R=R_:np.array([*(c0+ax*a+np.array([ax[1],-ax[0]])*R*np.cos(t)),zc+R*np.sin(t)])
    nseg=round((la+2*db)/.42); pas=(la+2*db)/nseg
    for j in range(nseg):
        a0=-db+j*pas; a1=a0+pas+.02
        for q in range(n_):
            t0,t1=np.pi*q/n_,np.pi*(q+1)/n_; s=.05*(1.0+.9*np.sin((t0+t1)/2)+.8*np.cos((t0+t1)/2)*.0)*(1+.12*np.sin(j*2.7)); TRIM.quad([pf(a0,t0,R_+.012),pf(a0,t1,R_+.012),pf(a1,t1,R_),pf(a1,t0,R_)],UNI,[(s*.7,s*.7,s*.74)]*2+[(s*1.1,s*1.1,s*1.16)]*2,(cid,[((la+2*db)/2,hyp-.6)]*4))
# --- Cheminées -----------------------------------------------------------------------------------------
for code in(0x23150f,0x43170b,0xc7c1b0):
    T=X[(nom=='mat')&(C==code)&dehors]
    for g in morceaux(T):
        P=np.unique(np.round(T[g].reshape(-1,3),2),axis=0)
        if not(.5<np.ptp(P[:,0])<1.1 and 1.4<np.ptp(P[:,2])<1.9): continue
        b=P[np.abs(P[:,2]-P[:,2].min())<.01][:,:2]; c=b.mean(0); a=np.arctan2(b[:,1]-c[1],b[:,0]-c[0]); b=b[np.argsort(a)]; z0,z1=P[:,2].min()-.4,P[:,2].max()+.1
        k=int(np.argmin([np.linalg.norm(h['p'].mean(0)-c) for h in H])); st=STYLES[k]; lot=BLANCHE if code==0xc7c1b0 else ROUGE; ref=None
        for i in range(4):
            A,B=b[i],b[(i+1)%4]; r=u2(B-A); L=np.linalg.norm(B-A); n=np.array([r[1],-r[0]]); cid=carte(L,z1-z0,16); lot.quad([np.array([*A,z0]),np.array([*B,z0]),np.array([*B,z1]),np.array([*A,z1])],[((i%2)*.1/2.4,0),(((i%2)*.1+L)/2.4,0),(((i%2)*.1+L)/2.4,(z1-z0)/2.4),((i%2)*.1/2.4,(z1-z0)/2.4)],st['t'],(cid,[(0,0),(L,0),(L,z1-z0),(0,z1-z0)])); ref=cid
            A2,B2=c+(A-c)*1.16,c+(B-c)*1.16; W=(cid,[(L/2,(z1-z0)*.9)]*4)
            TRIM.quad([np.array([*A2,z1]),np.array([*B2,z1]),np.array([*B2,z1+.07]),np.array([*A2,z1+.07])],UNI,(.36,.355,.34),W); TRIM.quad([np.array([*A2,z1+.07]),np.array([*B2,z1+.07]),np.array([*c,z1+.10]),np.array([*c,z1+.10])],UNI,(.62,.61,.58),W)
        d=u2(b[1]-b[0]); m=12
        for e in(-.14,.14):
            q=c+d*e
            for j in range(m):
                t0,t1=2*np.pi*j/m,2*np.pi*(j+1)/m; f=lambda t,R,z:np.array([q[0]+R*np.cos(t),q[1]+R*np.sin(t),z]); s=.75+.4*np.cos(t0-.67)
                TRIM.quad([f(t0,.10,z1+.07),f(t1,.10,z1+.07),f(t1,.085,z1+.42),f(t0,.085,z1+.42)],UNI,[(.34*s,.15*s,.085*s)]*4,(ref,[(.3,(z1-z0)*.9)]*4)); TRIM.quad([f(t0,.085,z1+.42),f(t1,.085,z1+.42),f(t1,.06,z1+.30),f(t0,.06,z1+.30)],UNI,[(.05,.03,.02)]*4,(ref,[(.3,(z1-z0)*.9)]*4))
# --- Vitrages dépolis des portes d'entrée, avec leur parclose ------------------------------------------
for c,best,g in PORTES:
    k,i=best[0],best[1]; _,O,r,n,L=list(murs(H[k]))[i]; P=V[g].reshape(-1,3); s=(P[:,:2]-O)@r; d=((P[:,:2]-O)@n).max()+.003; s0,s1,z0,z1=s.min(),s.max(),P[:,2].min(),P[:,2].max()
    cid=sum(1 for _ in range(0)) ; cid=[j for j,(w_,h_,d_) in enumerate(CARTES) if d_==24][k*4+i]; sm=(s0+s1)/2; cote=[(sm-.85,1.1),(sm+.85,1.1),(sm-.85,1.9),(sm+.85,1.9)]
    Lq=lambda a,b,e=0.:np.array([*(O+r*a+n*(d+e)),b])
    VITRE['P'].append([Lq(s0,z0),Lq(s1,z0),Lq(s1,z1),Lq(s0,z1)]); VITRE['loc'].append([(s0-sm,0),(s1-sm,0),(s1-sm,z1-z0),(s0-sm,z1-z0)]); VITRE['g'].append((9,8,0.,1.)); VITRE['n'].append(n); VITRE['ouv'].append((s1-s0,z1-z0,cid,sm,(z0+z1)/2+.25,0,cote))
    e=.022; ch=np.array([.055,.058,.064])
    for q,o in(([(s0-e,z0-e),(s1+e,z0-e),(s1+e,z0),(s0-e,z0)],1.25),([(s1,z0),(s1+e,z0),(s1+e,z1),(s1,z1)],1.),([(s0-e,z1),(s1+e,z1),(s1+e,z1+e),(s0-e,z1+e)],.8),([(s0-e,z0),(s0,z0),(s0,z1),(s0-e,z1)],1.)): TRIM.quad([Lq(*p,.006) for p in q],UNI,[tuple(ch*o)]*4,(cid,[cote[0]]*4))
# --- Murets de jardin en brique, sous leur couvertine d'origine ----------------------------------------
MURETS=0
T=X[(nom=='joint')&(C==0x492c1e)&(M[:,1]<-15.)]
for g in morceaux(T):
    P=T[g].reshape(-1,3); a,b=P.min(0),P.max(0); k=int(np.argmin([np.linalg.norm(h['p'].mean(0)-(a+b)[:2]/2) for h in H])); q=[(a[0],a[1]),(b[0],a[1]),(b[0],b[1]),(a[0],b[1])]; MURETS+=1
    for i in range(4):
        A,B=np.array(q[i]),np.array(q[(i+1)%4]); L=np.linalg.norm(B-A); z0,z1=a[2],b[2]; cid=carte(L,z1-z0,16); d=(i%2)*.1
        # Quadrilatères de 3 m au plus : la brique reste nette et la lumière suit.
        m_=max(1,int(np.ceil(L/3)))
        for j in range(m_):
            s0,s1=L*j/m_,L*(j+1)/m_; f=lambda s,z:np.array([*(A+(B-A)*s/L),z]); w=f(s0,z0); ROUGE.quad([f(s0,z0),f(s1,z0),f(s1,z1),f(s0,z1)],[((s0+d)/2.4%5-0+0,(z0+.25)/2.4),((s0+d)/2.4%5+(s1-s0)/2.4,(z0+.25)/2.4),((s0+d)/2.4%5+(s1-s0)/2.4,(z1+.25)/2.4),((s0+d)/2.4%5,(z1+.25)/2.4)],STYLES[k]['t'],(cid,[(s0,0),(s1,0),(s1,z1-z0),(s0,z1-z0)]))
print('murets',MURETS)
for n,l in(('rouge',ROUGE),('blanche',BLANCHE),('tuiles',TUILE),('garnitures',TRIM)): print(n,len(l.P),'quads')
print('vitrages',len(VITRE['P']),'cartes',len(CARTES))
# --- Rangement des cartes de lumière --------------------------------------------------------------------
LW,LH=2048,1024
def range_cartes(ech):
    ordre=sorted(range(len(CARTES)),key=lambda i:-CARTES[i][1]*CARTES[i][2]); x=y=haut=2; pos={}
    for i in ordre:
        w,h,d=CARTES[i]; a,b=int(np.ceil(w*d*ech))+5,int(np.ceil(h*d*ech))+5
        if x+a>LW-2: x=2; y+=haut; haut=0
        haut=max(haut,b)
        if y+b>LH-2: return None
        pos[i]=(x+2,y+2); x+=a
    return pos
ech=1.3
while(pos:=range_cartes(ech)) is None: ech-=.01
print('échelle des cartes',round(ech,2))
def uvl(k):
    cid,q=k; w,h,d=CARTES[cid]; x,y=pos[cid]; return [((x+.5+min(max(a,0),w)*d*ech)/LW,(y+.5+min(max(b,0),h)*d*ech)/LH) for a,b in q]
def fige(l):
    return dict(P=np.array(l.P,np.float32),UV=np.array(l.UV,np.float32),C=np.array(l.C,np.float32),L=np.array([uvl(k) for k in l.K],np.float32))
LOTS={n:fige(l) for n,l in(('rouge',ROUGE),('blanche',BLANCHE),('tuiles',TUILE),('garnitures',TRIM))}
VITRE['L']=[uvl((o[2],[(o[3]-o[0]/2-.12,o[4]),(o[3]+o[0]/2+.12,o[4]),(o[3],o[4]+o[1]/2+.35),(o[3],max(.05,o[4]-o[1]/2-.2))] if len(o)<7 else o[6])) for o in VITRE['ouv']]
