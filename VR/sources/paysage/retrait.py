"""Triangles de la maquette remplacés par le voisinage détaillé."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from chemins import *
from modele import *
def loin(P):
    """Distance au mur de maison le plus proche : au-delà de 60 cm, l'objet appartient à la rue."""
    import batir
    c=(P.min(0)+P.max(0))[:2]/2; best=9.
    for h in batir.H:
        for i,O,r,n,L in batir.murs(h):
            if -.6<np.dot(c-O,r)<L+.6: best=min(best,abs(np.dot(c-O,n)))
    return best>.6
def masque(asset='visite',bavard=False):
    X,C,nom,trees,brut=charge(asset); M=X.mean(1); m=np.zeros(len(X),bool)
    dehors=(M[:,0]<-5.4)|(M[:,0]>17.3)|(M[:,1]<-15.0)|(M[:,1]>14.9)
    m|=(nom=='mat')&np.isin(C,[0x23150f,0x43170b,0xc7c1b0])&dehors
    m|=(nom=='mat')&np.isin(C,[0x060b07,0x203909,0x192d09,0x0d1707,0x132108,0x091107,0x2a4a0a,0x30570b,0x3a680c])
    m|=(nom=='metal')&(C==0x424245)&dehors
    def trie(sel,garde):
        ids=np.flatnonzero(sel); T=X[ids]
        for g in morceaux(T):
            P=T[g].reshape(-1,3); t=np.ptp(P,axis=0)
            if garde(P,t,len(g)):
                if bavard: print('   garde',len(g),np.round(P.min(0),2),np.round(t,2))
            else: m[ids[g]]=True
    if bavard: print('vitres')
    m|=(nom=='mat')&(C==0x0f171d)
    m|=(nom=='joint')&(C==0x492c1e)&(M[:,1]<-15.)   # murets de jardin
    if bavard: print('metal clair')
    trie((nom=='metal')&(C==0xffffff)&dehors,lambda P,t,n:t.max()<.6 or loin(P))
    if bavard: print('châssis')
    # On garde gouttières et descentes (cylindres) ainsi que l'encadrement et l'auvent des portes.
    trie((nom=='metallic')&(C==0x0b0c0d)&dehors,lambda P,t,n:n>12 or t[2]>1.6 or loin(P) or (t[2]<.2 and np.hypot(t[0],t[1])>1.75 or (t[2]<.2 and 2.0<P[:,2].min()<2.3)))
    return m
if __name__=='__main__':
    for a in('visite','releve'):
        m=masque(a,a=='visite'); print(a,'retirés',m.sum(),'sur',len(m))
        d=np.flatnonzero(np.diff(np.r_[0,m.astype(int),0])); print('  plages',len(d)//2)
