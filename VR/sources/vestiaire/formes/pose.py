"""Pose de vitrine : debout, détendu, une jambe d'appui. Et la pose de coupe, bras tendus écartés, où naissent les vêtements."""
import numpy as np
from corps import MH,REGLAGES,objet,cible,unit,rot,entre,Squelette,direction
TAILLE=1.765; SEMELLE=.022
RECUL=.035
# cheville (x, z), ouverture du pied, par côté ; L = gauche du corps, jambe d'appui
PIEDS={'L':(.090,-.046,11.),'R':(-.098,.004,15.)}
BRAS={'L':(12.5,.055,.23,.02),'R':(11.0,.045,.17,.03)}   # écart (degrés), avant-bras vers l'extérieur, vers l'avant, bras vers l'arrière
BASSIN=2.0; TETE=-6.
def base():
    V,F=objet()
    for n,k in REGLAGES.items():
        if k: i,d=cible(n); V[i]+=k*d
    u=np.unique(np.concatenate([np.array(f) for f in F['body']])); V=V-[0,V[u][:,1].min(),0]; V*=TAILLE/np.ptp(V[u][:,1]); return V,F,u,Squelette(V)
def repere(axe,avant):
    y=unit(axe); z=unit(np.asarray(avant)-y*(np.asarray(avant)@y)); return np.stack([np.cross(y,z),y,z],1)
def bras(sk,R):
    for c,sg in(('L',1),('R',-1)):
        ec,ex,av,ar=BRAS[c]
        d=direction(sk,'upperarm01.'+c); but=unit([sg*np.tan(np.radians(ec)),-1,-ar]); R['clavicle.'+c]=rot([0,0,1],-sg*3); R['shoulder01.'+c]=rot([0,0,1],-sg*5)
        tour=R['clavicle.'+c]@R['shoulder01.'+c]; R['upperarm01.'+c]=tour.T@entre(tour@d,but)@tour; A=tour@R['upperarm01.'+c]
        f=direction(sk,'lowerarm01.'+c); butf=unit([sg*ex,-1,av]); r=entre(A@f,butf); R['lowerarm01.'+c]=A.T@r@A; A=A@R['lowerarm01.'+c]
        w,m=sk.tete('wrist.'+c),sk.tete('finger3-1.'+c); p2,p5=sk.tete('finger2-1.'+c),sk.tete('finger5-1.'+c); tr=unit(A@(p5-p2)); ax=butf; tr=unit(tr-ax*(tr@ax)); v=np.array([-sg*.30,0,-1]); cib=unit(v-ax*(v@ax)); an=np.degrees(np.arctan2(np.cross(tr,cib)@ax,tr@cib))
        for b,k in(('lowerarm01',.25),('lowerarm02',.45),('wrist',.30)):
            q=rot(A.T@ax,an*k); R[b+'.'+c]=(R[b+'.'+c]@q if b=='lowerarm01' else q); A=A@q
        h=unit(A@(m-w)); buth=unit([sg*.02,-1,av*.75]); r=entre(h,buth); R['wrist.'+c]=R['wrist.'+c]@(A.T@r@A); A=r@A
        axe=unit(p2-p5)
        for n in range(2,6):
            for ph,g in((1,12+3*(n-2)),(2,20+2*(n-2)),(3,12)): R[f'finger{n}-{ph}.{c}']=rot(axe,g*(1 if c=='L' else -1))
        t1,t3=sk.tete(f'finger1-1.{c}'),sk.bout(f'finger1-3.{c}'); pa=unit(m-w); R[f'finger1-1.{c}']=rot(np.cross(unit(t3-t1),pa),24); R[f'finger1-2.{c}']=rot(np.cross(unit(t3-t1),pa),6)
def jambes(sk,R,V):
    """Pieds à plat aux places voulues ; le bassin descend jusqu'à ce que la jambe d'appui soit presque tendue."""
    sk.pose(V,R); A0=sk.G['root'][0]; info={}
    for c in 'LR':
        b=f'upperleg01.{c}'; Ap,tp=sk.G['pelvis.'+c]; h=Ap@sk.tete(b)+tp; H,K,C=sk.tete(b),sk.tete('lowerleg01.'+c),sk.tete('foot.'+c); info[c]=(Ap,h,H,K,C)
    Ap,h,H,K,C=info['L']; la,lb=np.linalg.norm(K-H),np.linalg.norm(C-K); L=np.sqrt(la*la+lb*lb+2*la*lb*np.cos(np.radians(4.)))   # genou d'appui à 4°
    x,z,_=PIEDS['L']; dx=0.; tz=RECUL; bas=C[1]; y=bas+np.sqrt(L*L-(x-(h[0]-dx))**2-(z-(h[2]-tz))**2); sk.d=np.array([0,h[1]-y,tz])
    for c in 'LR':
        Ap,h,H,K,C=info[c]; h=h-sk.d; x,z,ou=PIEDS[c]; sg=1 if c=='L' else -1; a=np.array([x,bas,z]); la,lb=np.linalg.norm(K-H),np.linalg.norm(C-K); D=a-h; l=np.linalg.norm(D); cosk=np.clip((la*la+l*l-lb*lb)/(2*la*l),-1,1); pf=np.radians(ou*.8); pole=np.array([sg*np.sin(pf),0,np.cos(pf)]); n=unit(D); q=unit(pole-n*(pole@n)); k=h+n*la*cosk+q*la*np.sqrt(1-cosk*cosk)
        pied=sk.bout('foot.'+c)-C; av=unit([pied[0],0,pied[2]]); Cu=repere(K-H,av); Cl=repere(C-K,av); Au=repere(k-h,pole)@Cu.T; Al=repere(a-k,pole)@Cl.T; Af=rot([0,1,0],sg*ou-np.degrees(np.arctan2(av[0],av[2])))
        R['upperleg01.'+c]=Ap.T@Au; R['lowerleg01.'+c]=Au.T@Al; R['foot.'+c]=Al.T@Af
        0 and print('jambe',c,'genou plié de',round(float(np.degrees(np.arccos(np.clip(unit(k-h)@unit(a-k),-1,1)))),1),'°')
def finale(sk,V):
    R={'root':rot([0,0,1],BASSIN),'spine05':rot([0,0,1],-BASSIN),'neck01':rot([1,0,0],-5)@rot([0,1,0],TETE*.2),'neck02':rot([1,0,0],-5)@rot([0,1,0],TETE*.25),'neck03':rot([1,0,0],-3)@rot([0,1,0],TETE*.25),'head':rot([1,0,0],12)@rot([0,1,0],TETE*.3)}
    bras(sk,R); jambes(sk,R,V); return R,sk.d.copy()
def coupe(sk,V):
    """Bras tendus à 45°, jambes de départ : la pose où le vêtement est coupé."""
    R={}
    for c in 'LR':
        e=sk.tete('lowerarm01.'+c); a=unit(e-sk.tete('upperarm01.'+c)); f=unit(sk.tete('wrist.'+c)-e); r=entre(f,a); ax=np.cross(f,a); an=np.degrees(np.arcsin(np.linalg.norm(ax))); R['lowerarm01.'+c]=rot(ax,an-6)
    P=sk.pose(V,R); return R,np.array([0,0.,0])
def melange(R0,R1,t):
    """Rotations intermédiaires, os par os."""
    out={}
    for b in set(R0)|set(R1):
        a,c=R0.get(b,np.eye(3)),R1.get(b,np.eye(3)); D=a.T@c; an=np.arccos(np.clip((np.trace(D)-1)/2,-1,1))
        if an<1e-7: out[b]=c; continue
        ax=np.array([D[2,1]-D[1,2],D[0,2]-D[2,0],D[1,0]-D[0,1]])/(2*np.sin(an)); out[b]=a@rot(ax,np.degrees(an)*t)
    return out
def etape(sk,V,R0,d0,R1,d1,t): P=sk.pose(V,melange(R0,R1,t)); sk.d=d0+(d1-d0)*t; return P-sk.d
if __name__=='__main__':
    np.set_printoptions(precision=3,suppress=True); V,F,u,sk=base(); R1,d1=finale(sk,V); P=sk.pose(V,R1)-d1; sk.d=d1; print('taille',P[u].min(0),P[u].max(0))
    for b in('upperarm01','lowerarm01','wrist','finger3-1','upperleg01','lowerleg01','foot'):
        for c in 'LR': print(b,c,sk.place(b+'.'+c))
    print('tête',sk.place('head'),sk.place('head',True)); f=F['body']+F['helper-l-eye']+F['helper-r-eye']
    np.savez('corps.npz',P=P,F=np.array(f),oeil=len(F['body']),W=sk.W,noms=np.array(sk.noms),JH=np.array([sk.place(b) for b in sk.noms]),JB=np.array([sk.place(b,True) for b in sk.noms]))
    R0,d0=coupe(sk,V); np.savez('coupe.npz',P=sk.pose(V,R0)-d0)
