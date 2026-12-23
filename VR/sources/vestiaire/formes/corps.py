"""Corps d'homme de mannequin, tiré du corps libre de MakeHuman (CC0), en pose de vitrine. Repère : x vers la gauche du corps, y en haut, z devant, en mètres."""
import json,os,sys,numpy as np
MH=os.environ.get('MH','makehuman/data/')   # dossier data du dépôt MakeHuman (modèle CC0)
REGLAGES={'macrodetails/caucasian-male-young':1.,'macrodetails/universal-male-young-averagemuscle-averageweight':.5,'macrodetails/universal-male-young-maxmuscle-averageweight':.5,
 'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.45,'head/head-oval':.25,'chin/chin-jaw-drop-decr':.0}
def objet():
    V=[];F={};g=''
    for l in open(MH+'3dobjs/base.obj',encoding='utf-8'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '): F.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    return np.array(V),F
def cible(n):
    d=[l.split() for l in open(MH+'targets/'+n+'.target',encoding='utf-8') if l.strip() and not l.startswith('#')]; return np.array([int(x[0]) for x in d],int),np.array([[float(v) for v in x[1:4]] for x in d],float).reshape(-1,3)
def unit(v): return np.asarray(v,float)/np.linalg.norm(v)
def rot(axe,deg):
    a=np.radians(deg); x,y,z=unit(axe); K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def entre(a,b):
    """Plus petite rotation qui amène la direction a sur la direction b."""
    a,b=unit(a),unit(b); v=np.cross(a,b); s=np.linalg.norm(v); return np.eye(3) if s<1e-9 else rot(v,np.degrees(np.arctan2(s,a@b)))
class Squelette:
    def __init__(s,V):
        j=json.load(open(MH+'rigs/default.mhskel')); s.os=j['bones']; s.J={k:V[v].mean(0) for k,v in j['joints'].items()}; w=json.load(open(MH+'rigs/default_weights.mhw'))['weights']; s.noms=list(s.os); s.i={b:i for i,b in enumerate(s.noms)}
        s.W=np.zeros((len(V),len(s.noms)))
        for b,l in w.items(): l=np.array(l); np.add.at(s.W,(l[:,0].astype(int),s.i[b]),l[:,1])
        s.W[s.W.sum(1)==0,s.i['root']]=1; s.W/=s.W.sum(1,keepdims=True); s.tete=lambda b:s.J[s.os[b]['head']]; s.bout=lambda b:s.J[s.os[b]['tail']]
    def pose(s,V,R):
        """R : rotation propre de chaque os, dans le repère de la pose de départ, ajoutée à celle de son parent."""
        G={}
        def monde(b):
            if b in G: return G[b]
            p=s.os[b]['parent']; A,t=monde(p) if p else (np.eye(3),np.zeros(3)); r=R.get(b,np.eye(3)); h=s.tete(b); G[b]=(A@r,A@(h-r@h)+t); return G[b]
        M=np.array([monde(b)[0] for b in s.noms]); T=np.array([monde(b)[1] for b in s.noms]); s.G=G
        return np.einsum('vb,bij,vj->vi',s.W,M,V)+s.W@T
    def place(s,b,bout=False): A,t=s.G[b]; return A@(s.bout(b) if bout else s.tete(b))+t-s.d
def direction(s,b): return unit(s.bout(b)-s.tete(b))
def mannequin(reglages=REGLAGES,taille=1.765):
    V,F=objet()
    for n,k in reglages.items():
        if k: i,d=cible(n); V[i]+=k*d
    faces=F['body']+F['helper-l-eye']+F['helper-r-eye']; u=np.unique(np.concatenate([np.array(f) for f in F['body']])); V=V-[0,V[u][:,1].min(),0]; V*=taille/np.ptp(V[u][:,1])
    sk=Squelette(V); R={'neck01':rot([1,0,0],-5),'neck02':rot([1,0,0],-5),'neck03':rot([1,0,0],-3),'head':rot([1,0,0],12)}   # tête droite, au-dessus des épaules
    for c,sg in(('L',1),('R',-1)):
        # Bras le long du corps, à peine écartés ; coude légèrement plié vers l'avant ; mains souples.
        d=direction(sk,'upperarm01.'+c); but=unit([sg*np.tan(np.radians(11.5)),-1,-.03]); R['clavicle.'+c]=rot([0,0,1],-sg*3); R['shoulder01.'+c]=rot([0,0,1],-sg*5)
        tour=R['clavicle.'+c]@R['shoulder01.'+c]; R['upperarm01.'+c]=tour.T@entre(tour@d,but)@tour; A=tour@R['upperarm01.'+c]
        f=direction(sk,'lowerarm01.'+c); butf=unit([sg*.055,-1,.20]); r=entre(A@f,butf); R['lowerarm01.'+c]=A.T@r@A; A=A@R['lowerarm01.'+c]
        # La paume regarde la cuisse : on tourne l'avant-bras autour de son axe.
        w,m,e=sk.tete('wrist.'+c),sk.tete('finger3-1.'+c),None; p2,p5=sk.tete('finger2-1.'+c),sk.tete('finger5-1.'+c); tr=unit(A@(p5-p2)); ax=butf; tr=unit(tr-ax*(tr@ax)); cib=unit(np.array([-sg*.30,0,-1])-ax*(np.array([-sg*.30,0,-1])@ax)); an=np.degrees(np.arctan2(np.cross(tr,cib)@ax,tr@cib))
        for b,k in(('lowerarm01',.25),('lowerarm02',.45),('wrist',.30)):
            q=rot(A.T@ax,an*k); R[b+'.'+c]=(R[b+'.'+c]@q if b=='lowerarm01' else q); A=A@q
        h=unit(A@(m-w)); buth=unit([sg*.02,-1,.16]); r=entre(h,buth); R['wrist.'+c]=R['wrist.'+c]@(A.T@r@A); A=r@A
        # Doigts repliés autour de l'axe des jointures.
        axe=unit(p2-p5)
        for n in range(2,6):
            for ph,g in((1,12+3*(n-2)),(2,20+2*(n-2)),(3,12)): R[f'finger{n}-{ph}.{c}']=rot(axe,-sg*g if False else g*(1 if c=='L' else -1)*SENS)
        # Pouce ramené vers la main.
        t1,t3=sk.tete(f'finger1-1.{c}'),sk.bout(f'finger1-3.{c}'); pa=unit(m-w); R[f'finger1-1.{c}']=rot(np.cross(unit(t3-t1),pa),24); R[f'finger1-2.{c}']=rot(np.cross(unit(t3-t1),pa),6)
        # Jambes parallèles, pieds à plat, pointes à peine ouvertes.
        dj=direction(sk,'upperleg01.'+c); R['upperleg01.'+c]=entre(sk.bout('lowerleg02.'+c)-sk.tete('upperleg01.'+c),np.array([sg*PIED,sk.bout('lowerleg02.'+c)[1],sk.tete('upperleg01.'+c)[2]-.004])-sk.tete('upperleg01.'+c))
        fo=R['upperleg01.'+c]@(sk.bout('foot.'+c)-sk.tete('foot.'+c)); a=np.degrees(np.arctan2(fo[0]*sg,fo[2])); R['foot.'+c]=R['upperleg01.'+c].T@rot([0,1,0],-sg*(a-3))
    P=sk.pose(V,R); sk.d=np.array([0,P[u][:,1].min(),RECUL]); P-=sk.d
    return P,faces,sk,F
SENS=1
PIED,RECUL=.0845,.035   # écart des chevilles et recul du corps : les équipements sont faits pour un corps centré sur son axe
if __name__=='__main__':
    np.set_printoptions(precision=3,suppress=True); P,f,sk,F=mannequin(); u=np.unique(np.concatenate([np.array(q) for q in F['body']])); print('taille',np.ptp(P[u],axis=0))
    for b in('upperarm01','lowerarm01','wrist','finger3-1','upperleg01','lowerleg01','foot'): print(b,sk.place(b+'.L'))
    print('tête',sk.place('head'),sk.place('head',True)); np.savez(os.path.dirname(os.path.abspath(__file__))+'/corps.npz',P=P,F=np.array(f),oeil=len(F['body']),W=sk.W,noms=np.array(sk.noms),JH=np.array([sk.place(b) for b in sk.noms]),JB=np.array([sk.place(b,True) for b in sk.noms]))
