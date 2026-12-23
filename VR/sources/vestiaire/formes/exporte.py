"""Écrit VR/local/modeles.dat : mannequin et équipements façonnés dans Blender. python3 exporte.py [sortie]
En-tête JSON, puis pour chaque pièce : positions sur 16 bits, normales octaédriques sur 10 bits, rang de couleur, triangles."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,json,gzip,pickle,ctypes as ct
import meshoptimizer as mo
from teintes import CHAUSSURES
from pose import PIEDS
# nom : (couleur, matière du rendu)
MANNEQUIN=dict(peau=((190,186,176),'vitrine'),toile=((112,113,112),'drap'),panneau=((44,47,52),'renfort'),renfort=((64,68,74),'renfort'),ceinture=((32,29,27),'cuir'),metal=((150,152,150),'metal'),jaune=((226,184,60),'plastique'),bleu=((48,73,102),'drap'),marine=((29,45,66),'drap'),cotes=((26,36,50),'cotes'),dents=((120,124,128),'metal'),orange=((240,120,20),'sangle'),chaussette=((58,62,68),'cotes'),
 basket=(CHAUSSURES['basket'],'serge'),basket2=(CHAUSSURES['basket2'],'serge'),blanc=(CHAUSSURES['blanc'],'caoutchouc'),lacet2=(CHAUSSURES['lacet2'],'sangle'),fond=(CHAUSSURES['fond'],'marque'),fil2=(CHAUSSURES['fil2'],'sangle'),doublure=(CHAUSSURES['doublure'],'feutre'))
FIBRES=dict(ocre='cuir',ocre2='cuir',gomme='caoutchouc',semelle='caoutchouc',trait='caoutchouc',textile='sangle',doublure='feutre',lacet='sangle',metal='metal',fond='marque',fil='sangle',fil2='sangle',vert='botte',vert2='botte',creme='botte',brun='cuir',orange='sangle')
BOTTES={k:(CHAUSSURES[k],v) for k,v in FIBRES.items()}
coul=[]
def rang(c,f):
    h='%02x%02x%02x'%tuple(c); k=[h,f]
    if k not in coul: coul.append(k)
    return coul.index(k)
def oct_(n): n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-12); x,y=n[:,0],n[:,1]; s=lambda v:np.where(v>=0,1.,-1.); return np.where((n[:,2]<0)[:,None],np.stack([(1-np.abs(y))*s(x),(1-np.abs(x))*s(y)],1),n[:,:2])
def piece(L,table):
    """L : (couleur, coins, normales). Points partagés, ordre favorable au processeur graphique."""
    X=np.concatenate([x for _,x,_ in L]).astype(float); N=np.concatenate([n for *_,n in L]).astype(float); env=np.einsum('ij,ij->i',np.cross(X[:,1]-X[:,0],X[:,2]-X[:,0]),N.sum(1))<0; X[env]=X[env][:,::-1]; N[env]=N[env][:,::-1]      # le sens des triangles suit toujours les normales
    X,N=X.reshape(-1,3),N.reshape(-1,3); C=np.concatenate([np.full(len(x)*3,rang(*table[c])) for c,x,_ in L]); lo,hi=X.min(0),X.max(0); pas=max((hi-lo).max()/65535,2e-6); Q=np.rint((X-lo)/pas).astype(np.int64); O=np.rint((oct_(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9))*.5+.5)*1023).astype(np.int64)
    u,inv=np.unique(np.concatenate([Q,O,C[:,None]],1),axis=0,return_inverse=True); I=inv.ravel().reshape(-1,3); I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,2]!=I[:,0])]; f=I.astype(np.uint32).ravel(); g=np.zeros_like(f); mo.optimize_vertex_cache(g,f,len(f),len(u)); vu={}; ordre=[]
    for i in g:
        if i not in vu: vu[i]=len(ordre); ordre.append(i)
    I=np.array([vu[i] for i in g]); u=u[ordre]; return dict(q=u[:,:3],o=u[:,3:5],c=u[:,5],i=I,lo=lo,pas=pas)
def octets(a,bits=16):
    """Écarts d'un point au suivant, octets faibles puis octets forts : se comprime bien."""
    d=np.diff(a,prepend=0)%65536; return (d&255).astype(np.uint8).tobytes()+(d>>8).astype(np.uint8).tobytes()
def ecrit(sortie,P,ENS):
    tete=[]; blocs=[]
    for nom,p in P.items():
        assert len(p['q'])<65536,nom; tete.append(dict(nom=nom,n=len(p['q']),t=len(p['i'])//3,lo=[round(float(v),6) for v in p['lo']],pas=float('%.9g'%p['pas']))); [blocs.append(octets(p['q'][:,k])) for k in range(3)]; [blocs.append(octets(p['o'][:,k])) for k in range(2)]; blocs.append(p['c'].astype(np.uint8).tobytes()); i=p['i']; m=np.maximum.accumulate(np.r_[-1,i])[:-1]+1; blocs.append(octets_bruts((m-i)))
    t=json.dumps(dict(couleurs=coul,pieces=tete,ensembles=ENS),separators=(',',':')).encode(); t+=b' '*(-len(t)%4); data=np.uint32(len(t)).tobytes()+t+b''.join(blocs)
    with gzip.GzipFile(sortie,'wb',compresslevel=9,mtime=0) as f: f.write(data)
    print(sortie,len(data)//1024,'ko →',os.path.getsize(sortie)//1024,'ko',{p['nom']:(p['n'],p['t']) for p in tete})
def octets_bruts(a): a=a.astype(np.int64)%65536; return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
def monte_gilet(P):
    from teintes import GILET; T={k:(v,dict(tissu='maille',bande='bande',biais='sangle',biais2='sangle',dents='metal',metal='metal',fenetre='plastique',effiloche='maille',trame='maille',fil='sangle',toile='drap',toile2='drap')[k]) for k,v in GILET.items()}; T['tissu']=((230,239,37),'maille'); T['bande']=((212,226,228),'bande')
    for k,L in pickle.load(open('gilet.pkl','rb')).items(): P['gilet/'+k]=piece([(c,X-[0,1.225,0],N) for c,X,N in L],T)
def monte_gants(P,ENS):
    from teintes import GANTS; F_=dict(nitrile='nitrile',paume='nitrile',ourlet='nitrile',grip='nitrile',lisere='feutre',doublure='feutre',marque='plastique',cuir='cuir',manche='drap',bout='caoutchouc',lien='cuir',argent='bande',use='nitrile',rape='nitrile',tranche='nitrile',coton='feutre',coton2='feutre',fibre='feutre',paume2='caoutchouc',use2='caoutchouc',rape2='caoutchouc'); T={k:(v,F_[k]) for k,v in GANTS.items()}; D=pickle.load(open('gants.pkl','rb'))
    for m in('alcalis','robustes'):
        k='gants/'+m; P[k]=piece(D[m],T); P[k+'/percee']=piece(D[m+'/perce'],T); P[k+'/porte']=piece(D[m+'/porteR']+D[m+'/porteL'],T); d,i=[k,1,0,.088,0],[k,-1,0,-.088,0]; ENS[k]=[d,i]; ENS[k+'/1']=[[k+'/percee',1,0,.088,0],i]; ENS[k+'/-1']=[d,[k+'/percee',-1,0,-.088,0]]
def tout():
    P={}; ENS={}; d=np.load('mannequin.npz'); par={}
    for k in d.files: _,nom,part,co=k.split('|'); A=d[k]; par.setdefault(part,[]).append((co,A[...,:3],A[...,3:]))
    for part in('tenue','gants','bottes','gilet','sous-gilet'): P['mannequin/'+part]=piece(par[part],MANNEQUIN)
    B=pickle.load(open('bottes.pkl','rb'))
    for m,cle in(('securite','bottes/securite'),('pluie','bottes/pluie'),('travail','bottes/travail'),('portee','bottes/securite/porte')): P[cle]=piece([(c,X-[0,0 if m=='portee' else .154,0],N) for c,X,N in B[m]],BOTTES); ENS[cle]=[[cle,1,PIEDS['L'][2],*PIEDS['L'][:2]],[cle,-1,-PIEDS['R'][2],*PIEDS['R'][:2]]] if m=='portee' else [[cle,1,4,.080,0],[cle,-1,-4,-.080,0]]
    monte_gilet(P); monte_gants(P,ENS); from teintes import CASQUE; F_=dict(coque='coque',aeration='marque',bordure='plastique',blanchi='plastique',pali='coque',interieur='plastique',tranche='plastique',bandeau='plastique',eponge='feutre',sangle='sangle',bande='bande',molette='caoutchouc'); T={k:(v,F_[k]) for k,v in CASQUE.items()}
    for k,L in pickle.load(open('casque.pkl','rb')).items(): P['casque/'+k]=piece(L,T)
    return P,ENS
if __name__=='__main__': ecrit(sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','local','modeles.dat'),*tout())
