"""Main gauche et avant-bras d'un homme, tirés du corps libre de MakeHuman (CC0) : formes, articulations et poids.
Préparer ici : git clone --depth 1 https://github.com/makehumancommunity/makehuman mh"""
import json, numpy as np, os
ICI=os.path.dirname(os.path.abspath(__file__)); MH=os.path.join(ICI,'mh','makehuman','data','')
def objet(p):
    V=[];F=[];g=''
    for l in open(p,encoding='utf-8'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f ') and g=='body': F.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    return np.array(V),F
def cible(n):
    d=[l.split() for l in open(MH+'targets/'+n+'.target',encoding='utf-8') if l.strip() and not l.startswith('#')]; return np.array([int(x[0]) for x in d],int),np.array([[float(v) for v in x[1:4]] for x in d],float).reshape(-1,3)
def corps(reglages):
    V,F=objet(MH+'3dobjs/base.obj')
    for n,k in reglages.items(): i,d=cible(n); V[i]+=k*d
    return V*.1,F   # décimètres → mètres
def squelette(V):
    j=json.load(open(MH+'rigs/default.mhskel')); J={k:V[v].mean(0) for k,v in j['joints'].items()}; w=json.load(open(MH+'rigs/default_weights.mhw'))['weights']; return j,J,w
HOMME={'macrodetails/caucasian-male-young':1.,'macrodetails/universal-male-young-maxmuscle-averageweight':.7}
if __name__=='__main__':
    np.set_printoptions(precision=3,suppress=True)
    for nom,r in(('neutre',{}),('homme',HOMME),('costaud',{**HOMME,'armslegs/l-hand-fingers-diameter-incr':1.,'armslegs/l-hand-scale-incr':.3,'armslegs/l-hand-fingers-distance-incr':.5}),('femme',{'macrodetails/caucasian-female-young':1.})):
        V,F=corps(r); j,J,w=squelette(V); t=lambda b,q='head':J[b+'.L____'+q]; L=lambda a,b:np.linalg.norm(a-b)*1000
        print(nom,'taille',np.ptp(V[np.unique(np.concatenate(F))][:,1]).round(3),'main (poignet→bout majeur)',L(t('wrist'),t('finger3-3','tail')).round(0),'paume',L(t('wrist'),t('finger3-1')).round(0),'largeur aux jointures',L(t('finger2-1'),t('finger5-1')).round(0))
        for d in range(1,6): print('  doigt',d,[float(L(t(f'finger{d}-{k}'),t(f'finger{d}-{k}','tail')).round(1)) for k in(1,2,3)],end='')
        print()
    print('poids',[ (k,len(v)) for k,v in w.items() if k.endswith('.L') and any(x in k for x in('finger','wrist','metac','lowerarm'))])
