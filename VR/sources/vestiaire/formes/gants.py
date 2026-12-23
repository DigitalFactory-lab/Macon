"""Gants façonnés sur la main du mannequin : étanches à manchette longue, et gants de manutention en cuir. À plat pour le rayon, à la pose de la main pour le port.
Repère du rayon : doigts vers le haut (+y), dos vers le regard (+z), paume vers -z, main droite ; la gauche est son reflet."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
from tissu import *; from pose import *; import coupe as cp, simule as si
from assemble import normales,simplifie,bords,lisse_normales
from gilet import Lot,distance_signee
L01=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def corps_mains():
    V,F,u,sk=base(); R1,d1=finale(sk,V); sk.pose(V[:1],R1); porte={b:(A.copy(),q-d1+[0,SEMELLE,0]) for b,(A,q) in sk.G.items()}
    # Main à plat : poignet droit, doigts presque tendus et à peine écartés.
    R={}; c='R'; w,m=sk.tete('wrist.R'),sk.tete('finger3-1.R'); p2,p5=sk.tete('finger2-1.R'),sk.tete('finger5-1.R'); axe=unit(p2-p5); f=unit(w-sk.tete('lowerarm01.R')); R['wrist.R']=entre(unit(m-w),f)
    for n in range(2,6):
        d=unit(sk.bout(f'finger{n}-1.R')-sk.tete(f'finger{n}-1.R')); 
        for ph,g in((1,9),(2,-10),(3,-6)): R[f'finger{n}-{ph}.R']=rot(axe,-g*1.)
    sk.pose(V[:1],R); plat={b:(A.copy(),q.copy()) for b,(A,q) in sk.G.items()}; return V,F,sk,plat,porte
def repere_main(sk,G):
    p=lambda b:G[b][0]@sk.tete(b)+G[b][1]; w,m,i,a=p('wrist.R'),p('finger3-1.R'),p('finger2-1.R'),p('finger5-1.R'); y=unit(m-w); x=unit((a-i)-y*((a-i)@y)); z=np.cross(x,y); o=w+(m-w)*.62; return o,np.stack([x,y,z],1)      # pouce côté -x, vu du dos
def main_nue(V,F,sk,G):
    """Peau de la main et de l'avant-bras droits, avec ses poids."""
    d=[b for b in sk.noms if b.endswith('.R') and any(k in b for k in('wrist','finger','metacarpal','lowerarm'))]; W=sk.W; k=W[:,[sk.noms.index(b) for b in d]].sum(1)>.5; f=[q for q in F['body'] if all(k[i] for i in q)]; u=np.unique(np.concatenate([np.array(q) for q in f])); r=np.full(len(V),-1); r[u]=np.arange(len(u)); return u,[[int(r[i]) for i in q] for q in f]
MODELES=dict(alcalis=dict(ep=.0020,fin=-.190,manche=[(-.052,.0325,.0245),(-.072,.034,.026),(-.100,.041,.033),(-.140,.050,.041),(-.190,.057,.047)]),robustes=dict(ep=.0034,fin=-.142,manche=[(-.052,.036,.029),(-.070,.039,.032),(-.092,.048,.040),(-.118,.054,.045),(-.142,.057,.048)]))
def construit(m,porte):
    V,F,sk,plat,port=corps_mains(); D=MODELES[m]; u,f=main_nue(V,F,sk,plat); P=si.peau(sk,V[u],sk.W[u],plat); o,B=repere_main(sk,plat); P=(P-o)@B; M=cp.voisins(len(P),f)
    # Le latex et le cuir gomment les ongles et les plis de peau.
    for _ in range(3): P=.55*P+.45*(M@P)
    N=cp.lisse_n(cp.normales(P,f),M,2); doigt=L01(.035,.06,P[:,1]); P=P+N*(D['ep']+.0012+.0008*doigt)[:,None]; P=.75*P+.25*(M@P)
    # Manchette évasée.
    T=np.array(D['manche']); y=P[:,1]; k=L01(T[0,0]+.022,T[0,0]-.012,y); c=P[(y<-.045)&(y>-.075)].mean(0); a=np.arctan2(P[:,0]-c[0],P[:,2]-c[2]); w=np.interp(-y,-T[:,0],T[:,1]); e=np.interp(-y,-T[:,0],T[:,2]); X=np.stack([c[0]+w*np.sin(a),y,c[2]+e*np.cos(a)],1); r0=np.hypot(P[:,0]-c[0],P[:,2]-c[2]); P=P*(1-k)[:,None]+X*k[:,None]; P=.7*P+.3*(M@P)
    Q,G_=cp_sub(P,f); W_=cp.poids_peau(Q@B.T+o,si.peau(sk,V,sk.W,plat),F['body'],sk.W); 
    if porte:
        L_=si.inverse(sk,Q@B.T+o,W_,plat)
        if porte=='L': ech=[sk.noms.index(b[:-1]+('L' if b.endswith('.R') else 'R')) if b[-2:] in('.L','.R') else i for i,b in enumerate(sk.noms)]; L_=L_*[-1,1,1]; W_=W_[:,ech]; G_=[g[::-1] for g in G_]
        P1=si.peau(sk,L_,W_,port); P1=ecarte(Q,P1,G_)
    else: P1=Q
    t=Tissu(Q,P1,G_); return t,Q,P1,tri(G_)
def ecarte(P0,P,G):
    """La manchette passe par-dessus la manche du blouson, plis compris."""
    m_=np.load('mannequin.npz'); X=np.concatenate([m_[k][...,:3] for k in m_.files if k.split('|')[1]=='blouson']); X=X[(np.abs(X[...,0]).min(1)>.18)&(X[...,1].max(1)<1.25)]; Y=X.reshape(-1,3); b=Tissu(Y,Y,np.arange(len(Y)).reshape(-1,3)); M=cp.voisins(len(P),G); T=tri(G)
    for _ in range(6):
        N=cp.lisse_n(normales(P,T),M,3); ici=P0[:,1]<-.035; h=np.where(ici,b.hauteur(P,N,h=.030)+.0045,0); k=np.clip(h,0,.03)
        if k.max()<3e-4: break
        g=k.copy()
        for _ in range(8): g=np.maximum(k,.92*(M@g))
        g*=L01(-.030,-.055,P0[:,1]); P=P+N*(g*.85)[:,None]
    print('manchette, reste',k.max().round(4)); return P
def cp_sub(P,f):
    o=cp.objet_bl('m',P,f); cp.subdivise(o,1); Q,G=cp.lire(o); bpy.data.objects.remove(o); return Q,G
def os_doigts():
    V,F,sk,plat,_=corps_mains(); o,B=repere_main(sk,plat); p=lambda b,bt=False:(plat[b][0]@(sk.bout(b) if bt else sk.tete(b))+plat[b][1]-o)@B; return {n:[p(f'finger{n}-1.R'),p(f'finger{n}-2.R'),p(f'finger{n}-3.R'),p(f'finger{n}-3.R',True)] for n in range(1,6)}
_os=None
def champs(m,P):
    """Zones : positives dedans. Longueur le long de chaque doigt pour les bouts renforcés."""
    global _os
    _os=_os or os_doigts(); D=MODELES[m]; y=P[:,1]; f=dict(manche=-(y+.058),ourlet=(D['fin']+.010)-y,paume=np.minimum(.0265-((np.abs(P[:,0]-.001)*.74)**3.2+(np.abs(P[:,1]+.002)*.70)**3.2)**(1/3.2),-.006-P[:,2]) if m=='robustes' else np.minimum(P[:,1]+.047-.35*np.abs(P[:,0]),-.0035-P[:,2])); b=np.full(len(P),-1.)
    for n,(a,c,d,e) in _os.items(): v=unit(e-d); s=(P-d)@v; r=np.linalg.norm((P-d)-np.outer(s,v),axis=1); b=np.maximum(b,np.minimum(s-(.004 if n>1 else .002),.0165-r))
    f['bouts']=b; f['doigts']=np.minimum(y-.040,-.0035-P[:,2]); return f
TROU=(-.004,.002,.0145,.0105)
def contour_trou(graine=4):
    r=np.random.default_rng(graine); a=np.linspace(0,2*np.pi,34,endpoint=False); rr=1+.16*np.sin(2*a+.6)+.12*np.sin(3*a+2.)+.09*r.normal(0,1,34); return np.stack([TROU[0]+TROU[2]*rr*np.cos(a),TROU[1]+TROU[3]*rr*np.sin(a)],1)
def gant(m,porte=False,perce=False):
    lot=Lot(); t,P0,P1,T=construit(m,porte); M=dict(P=P1,P0=P0,N=normales(P1,T),T=T); D=MODELES[m]; M=fend(M,M['P0'][:,1]-D['fin']); ok=M['P0'][M['T']][...,1].mean(1)>D['fin']; M['T']=M['T'][ok]; cu=m=='robustes'
    ch=['manche','paume','bouts'] if cu else ['ourlet','paume']
    for c in ch: M=fend(M,champs(m,M['P0'])[c])
    x0,x1,y0,y1=(TROU[0]-.026,TROU[0]+.026,TROU[1]-.021,TROU[1]+.021)
    if perce:
        for k in range(4): q=M['P0']; M=fend(M,np.where(q[:,2]<-.004,[q[:,0]-x0,x1-q[:,0],q[:,1]-y0,y1-q[:,1]][k],-1.))
        q=M['P0'][M['T']].mean(1); M['T']=M['T'][~((q[:,0]>x0)&(q[:,0]<x1)&(q[:,1]>y0)&(q[:,1]<y1)&(q[:,2]<-.004))]
    f=champs(m,M['P0']); zs=[]
    for i in M['T']: v={c:f[c][i].mean() for c in ch}; zs.append(('manche' if v['manche']>0 else 'bout' if v['bouts']>0 else 'paume2' if v['paume']>0 else 'cuir') if cu else ('ourlet' if v['ourlet']>0 else 'paume' if v['paume']>0 else 'nitrile'))
    noms=list(dict.fromkeys(zs)); z=np.array([noms.index(c) for c in zs]); I,z=simplifie(M['P'],M['N'],M['T'],z,3300 if not porte else 2900,.22); N=M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); P=M['P']; rel=dict(manche=.0010,bout=.0011,paume2=.0016,paume=.0004,cuir=0,ourlet=.0012,nitrile=0)
    for k,c in enumerate(noms):
        q=I[z==k]; e=rel[c]; Q=P+N*e; lot.ajoute(c,Q[q],N[q])
        if e:
            for b in bords(q):
                a,d=Q[b],P[b]-N[b]*.0003; n=len(b)
                if n>3: lot.forme(c,np.concatenate([a,d]),[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)],50)
    # Bord de manchette et doublure visible par l'ouverture.
    for b in bords(I):
        q=M['P0'][b]
        if q[:,1].mean()>D['fin']+.01: continue
        A_=P[b]; n_=N[b]; c0=A_.mean(0); up=unit(P1[(P0[:,1]>-.09)&(P0[:,1]<-.07)].mean(0)-c0); m_=len(b); r=.0024 if cu else .0019; lot.forme('lisere',*_tube(A_,r,n_),70); R=[A_-n_*(.0012)]
        for s_ in(.018,.045,.075): q=np.interp(-(D['fin']+s_),-np.array(D['manche'])[:,0],np.array(D['manche'])[:,1])/D['manche'][-1][1]; pl=A_-c0-np.outer((A_-c0)@up,up); R.append(c0+up*s_+pl*(q*.93-.03))
        R=np.array(R); lot.forme('doublure',R.reshape(-1,3),[q_[::-1] for q_ in grille(4,m_,True)]+[tuple(3*m_+j for j in range(m_))],70)
    if cu:       # bande de cuir et repères du dos, passant de serrage
        t2=t; hs=np.linspace(-.026,.026,9); pts=np.array([t.vers((x,-.079,.0),(0,0,1.)) for x in hs]); nn=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in pts]); lot.piece(ruban(t,'serrage',(pts,nn),.018,.0028,'lien',raide=.6)); lot.piece(ruban(t,'repere',(pts[2:7],nn[2:7]),.0055,.0036,'argent',raide=.4))
        J=np.array([[x,.030-.35*abs(x-.003),0] for x in np.linspace(-.031,.034,11)]); pts=np.array([t.vers((x,y,-.002),(0,0,1.)) for x,y,_ in J]); nn=np.array([t.N[t.T[t.b1.find_nearest(Vector(p))[2]]].mean(0) for p in pts]); lot.piece(ruban(t,'jointures',(pts,nn),.017,.0032,'bout',raide=.8))
    else:        # bourrelets souples au poignet, marquage gris
        for h in(-.050,-.056,-.062): pass
        lot.piece(poche(t,'marque',lambda u,v:(np.array([(u-.5)*.040,-.112+v*.016,0.]),np.array([0,0,1.])),.040,.016,3,1,ep=.0007,bord=.0006,raide=1.5,soufflet=.004,couleur='marque',piqure=.002,rebord=.0008,rond=.003,gondole=0,coutures=False))
    if perce: percer(lot,t,cu)
    return lot.L
def _tube(C,r,N,n=6):
    m=len(C); T=np.roll(C,-1,0)-np.roll(C,1,0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; W=np.cross(T,N); a=np.linspace(0,2*np.pi,n,endpoint=False); V=C[:,None]-N[:,None]*.0006+r*(np.cos(a)[None,:,None]*N[:,None]+np.sin(a)[None,:,None]*W[:,None]); return V.reshape(-1,3),[(i*n+j,((i+1)%m)*n+j,((i+1)%m)*n+(j+1)%n,i*n+(j+1)%n) for i in range(m) for j in range(n)]
def percer(lot,t,cuir):
    """Paume usée jusqu'au trou : matière amincie, bord irrégulier, doublure à nu."""
    x0,x1,y0,y1=(TROU[0]-.026,TROU[0]+.026,TROU[1]-.021,TROU[1]+.021); m=.0025; pas=.0011; xs=np.arange(x0-m,x1+m+pas/2,pas); ys=np.arange(y0-m,y1+m+pas/2,pas); U=np.array([[x,y] for y in ys for x in xs]); QN=[t.versn((x,y,-.09),(0,0,1.)) for x,y in U]; Q=np.array([q for q,_ in QN]); N=np.array([n for _,n in QN]); F=np.array([(a,c,b) for q in grille(len(ys),len(xs)) for a,b,c in((q[0],q[1],q[2]),(q[0],q[2],q[3]))]); poly=contour_trou(4 if cuir else 9); r=np.random.default_rng(2)
    if not cuir:       # sur le nitrile, une fente s'ouvre à partir du trou
        c=np.array(TROU[:2]); poly=np.concatenate([poly[:4],[c+[.0175,.0085],c+[.0225,.0125],c+[.0165,.0105]],poly[4:]])
    M=dict(P=Q,N=N,U=U,T=F); f=lambda U_:distance_signee(U_,poly); g=f(U); M=fend(M,f(M['U'])); g=f(M['U']); ok=g[M['T']].mean(1)<0; T=M['T'][ok]; U=M['U']; n_=M['N']/np.linalg.norm(M['N'],axis=1,keepdims=True); bo=np.minimum(np.minimum(U[:,0]-(x0-m),(x1+m)-U[:,0]),np.minimum(U[:,1]-(y0-m),(y1+m)-U[:,1])); d=np.clip(-g,0,None); an=np.arctan2(U[:,1]-TROU[1],U[:,0]-TROU[0]); on=.6+.4*np.sin(5*an+1)
    pau=champs('robustes' if cuir else 'alcalis',np.concatenate([U,np.full((len(U),1),-.02)],1))['paume']; base=(.0016 if cuir else .0004)*L01(-.0006,.0006,pau); lev=(.0030 if cuir else .0036)*np.exp(-d/.0028)*on-(.0009*np.exp(-((d-.007)/.004)**2)); P=M['P']+n_*(base*(1-.7*np.exp(-d/.006))+lev*L01(0,.004,bo)+.0002-.0005*(1-L01(0,.0022,bo)))[:,None]; nm=normales(P,T); w=np.clip(np.exp(-d/.012)*1.4,0,1)[:,None]*L01(0,.004,bo)[:,None]; nm=n_*(1-w)+nm*w; nm/=np.linalg.norm(nm,axis=1,keepdims=True)
    usure=lambda M_:np.clip(-f(M_['U']),0,None)+.0014*np.sin(7*np.arctan2(M_['U'][:,1]-TROU[1],M_['U'][:,0]-TROU[0])+.7)+.0009*np.sin(13*np.arctan2(M_['U'][:,1]-TROU[1],M_['U'][:,0]-TROU[0])+2); M2=dict(P=P,N=nm,U=U,T=T)
    for seuil in(.0030,.0075): M2=fend(M2,usure(M2)-seuil)
    P,nm,U,T=M2['P'],M2['N']/np.linalg.norm(M2['N'],axis=1,keepdims=True),M2['U'],M2['T']; g=f(U); dt=usure(M2)[T].mean(1); pau=champs('robustes' if cuir else 'alcalis',np.concatenate([U,np.full((len(U),1),-.02)],1))['paume']; z=np.where(dt<.0030,0,np.where(dt<.0075,1,np.where(pau[T].mean(1)>0,2,3))); I,z=simplifie(P,nm,T,z,1500,.3); noms=['use2','rape2','paume2','cuir'] if cuir else ['use','rape','paume','nitrile']
    for k,c in enumerate(noms):
        q=I[z==k]
        if len(q): lot.ajoute(c,P[q],nm[q])
    # Tranche du trou, puis ce qu'on voit dedans.
    b=[k for k in bords(T) if (np.abs(g[k])<2e-4).mean()>.8]
    for k in b:
        a=P[k]; c0=a.mean(0); nn=nm[k]; e=a-nn*(.0022 if cuir else .0014)+(c0-a)*.05; n=len(k); lot.forme('tranche',np.concatenate([a,e]),[(j,n+j,n+(j+1)%n,(j+1)%n) for j in range(n)],60); nb=unit(nn.mean(0)); F2=a-nn*.0024-(a-c0)*(-.30); cc=c0-nb*(.0030 if cuir else .0021); V=np.concatenate([F2,(F2+cc)/2-nb*.0006,[cc-nb*.0008]]); I_=tri([(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]+[(n+j,n+(j+1)%n,2*n) for j in range(n)]); lot.ajoute('coton' if not cuir else 'coton2',V[I_],np.broadcast_to(nb,(len(I_),3,3)).copy())
        # Fibres du bord.
        L=np.linalg.norm(np.roll(a,-1,0)-a,axis=1)
        for j in range(n):
            if r.random()>(.62 if cuir else .30): continue
            v=unit(c0-a[j]); v=unit(v-nn[j]*(v@nn[j])); l=unit(np.cross(v,nn[j])); lg=r.uniform(.0014,.0050); u1=a[j]+v*lg*.5+l*r.normal(0,.0008)+nn[j]*r.uniform(-.0004,.0010); u2=a[j]+v*lg+l*r.normal(0,.0014)+nn[j]*r.uniform(-.0012,.0010); la=.00030; lot.forme('coton' if not cuir else 'fibre',np.array([a[j]-l*la,a[j]+l*la,u1-l*la,u1+l*la,u2-l*la*.4,u2+l*la*.4]),[(0,1,3,2),(2,3,5,4)],180)
if __name__=='__main__':
    import pickle; bpy.ops.wm.read_factory_settings(use_empty=True); D={}
    for m in('alcalis','robustes'): D[m]=gant(m); D[m+'/perce']=gant(m,perce=True); D[m+'/porteR']=gant(m,porte='R'); D[m+'/porteL']=gant(m,porte='L')
    pickle.dump(D,open('gants.pkl','wb')); [print(k,sum(len(x[1]) for x in l),'triangles') for k,l in D.items()]
    from visu import *; from teintes import GANTS; s=scene(520,640,20); MM={k:mat(k,c,.45 if k in('nitrile','grip','paume') else .8,.35) for k,c in GANTS.items()}
    for i,n in enumerate(('alcalis','robustes')):
        for dx,cle,an in((0,n,0),(.17,n+'/perce',1)):
            for c,X,N in D[cle]:
                Q,NN=(X*[-1,1,-1],N*[-1,1,-1]) if an else (X,N); o=maille(n,(Q+[i*3+dx,0,0]).reshape(-1,3),np.arange(len(Q)*3).reshape(-1,3),MM[c]); o.data.normals_split_custom_set([(x,-z,y) for x,y,z in NN.reshape(-1,3)])
    planche(s,'gants.png',[((.085,.06,1.15),(.085,-.02,0),19),((.17+.03,.05,.30),(.17+.004,.002,.0),17),((3.085,.06,1.15),(3.085,-.005,0),17),((3.17+.03,.05,.30),(3.17+.004,.002,.0),17)],520,640)
