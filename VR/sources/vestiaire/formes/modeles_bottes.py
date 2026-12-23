"""Les trois paires : securite, pluie, travail. python3 modeles_bottes.py [image]"""
from bottes import *
from teintes import CHAUSSURES as COULEURS
def securite(porte=False):
    lot=Lot(); P,T=fond([pied_plein('securite'),tige_pleine('securite')]); N=normales(P,T); G=cotes(FORMES['securite']['G']); xh=lambda z:G(np.clip(z,-.08,.228))[3]
    haut=lambda P:P[:,1]; P=bosses(P,N,[(lambda q:q[:,2]+.10*np.abs(q[:,0]+.006),.121,.0034,.0013,lambda q:L01(.070,.088,q[:,1])*L01(.14,.12,q[:,1])),(lambda q:q[:,2]+.16*np.abs(q[:,0]+.006),.108,.0032,.0011,lambda q:L01(.076,.094,q[:,1])*L01(.14,.12,q[:,1])),(lambda q:q[:,1]-.35*q[:,2],.118,.0055,.0016,lambda q:L01(.036,.046,np.abs(q[:,0]))*L01(.075,.045,q[:,2])*L01(-.05,-.03,q[:,2])),(lambda q:q[:,1]-.25*q[:,2],.136,.0050,.0012,lambda q:L01(.030,.044,np.abs(q[:,0]))*L01(.06,.04,q[:,2]))],.0006)
    haut_=lambda q:.176+.006*L01(.02,-.05,q[:,2])-q[:,1]; M=dict(P=P,P0=P.copy(),N=normales(P,T),T=T); M=fend(M,haut_(P)); M=garde(M,haut_(M['P'][M['T']].mean(1))>0); peau=Peau(M['P'],M['T']); S=FORMES['securite']['S']
    dl=lambda q:np.sqrt((q[:,0]-xh(np.maximum(q[:,2],0)))**2+.006**2)-.0025
    ch=dict(langue=lambda q:np.minimum.reduce([.0135-dl(q),.118-q[:,2],q[:,2]-.012,(q[:,1]-.085)]),
     oeillets=lambda q:np.minimum.reduce([.0315-.0035*L01(.14,.17,q[:,1])-dl(q),.1275-.22*dl(q)-q[:,2],q[:,2]-.010,(q[:,1]-.082)]),
     embout=lambda q:q[:,2]-(.152-14.*np.maximum(0,dl(q)-.004)**2),
     talon=lambda q:np.minimum(.112-.55*(q[:,2]+.075)-q[:,1],-.018-.10*(q[:,1]-.03)-q[:,2]),
     col=lambda q:q[:,1]-(.150+.012*L01(-.06,.03,q[:,2])),
     quartier=lambda q:.094-.55*np.maximum(0,q[:,1]-.045)-q[:,2])
    ordre=['langue','oeillets','embout','talon','col','quartier']; coul=dict(langue='textile',oeillets='ocre',embout='gomme',talon='gomme',col='textile',quartier='ocre',reste='ocre2'); rel=dict(langue=0,oeillets=.0042,embout=.0034,talon=.0036,col=.0036,quartier=.0026,reste=.0012)
    b=decoupe(M,ch,ordre,coul,rel,2400,lot); g=lambda a:a[:,1]>S+.006
    for nom,f in(('oeillets','fil'),('quartier','fil'),('talon','fil2'),('embout','fil2')):
        for a,n in b.get(nom,[]): piqure(lot,a,n,f,garde=g)
    semelle(lot,'securite','semelle','trait'); C=ouverture(lot,M,peau,.0085,'textile',.085); av=C[np.argmax(C[:,2])]
    ligne=[peau.tire((xh(z),.25,z),(0,-1,0))[0] for z in(.112,.096,.080,.066)]+[peau.tire((xh(.02),y,.25),(0,0,-1))[0] for y in(.128,.142,.156,.168)]; languette(lot,(xh(.02),.140,ligne[-1][2]-.007),(xh(.02),.206,ligne[-1][2]-.002),(0,.1,1),.054,.0085,'textile'); lacage(lot,peau,ligne,[.05,.215,.385,.555] if porte else [.05,.215,.385,.555,.74,.92],[.0215]*4+[.0205]*2,'lacet',crochets=0 if porte else 2,noeud=not porte,marge=.0042)
    # Tirant à l'arrière et repère orange.
    d=C[np.argmin(C[:,2])]; q=courbe([d+[0,-.030,-.0075],d+[0,-.006,-.0095],d+[0,.018,-.0125],d+[0,.024,-.0060],d+[0,.016,-.0010],d+[0,-.002,.002]],14); w=.0085; V=np.array([[p+[x,0,0] for x in(-w,w)] for p in q]).reshape(-1,3); lot.forme('orange',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(q)-1)],60); lot.forme('orange',V+[0,0,-.0012],[(2*i+1,2*i,2*i+2,2*i+3) for i in range(len(q)-1)],60); return lot
def travail(m='travail'):
    ba=m=='basket'; lot=Lot(); P,T=fond([pied_plein(m)]); N=normales(P,T); G=cotes(FORMES[m]['G']); xh=lambda z:G(np.clip(z,-.076,.222))[3]; dl=lambda q:np.sqrt((q[:,0]-xh(np.maximum(q[:,2],0)))**2+.006**2)-.0025; S=FORMES[m]['S']
    P=bosses(P,N,[(lambda q:q[:,2]+.12*np.abs(q[:,0]+.006),.128,.0032,.0013,lambda q:L01(.050,.066,q[:,1])),(lambda q:q[:,2]+.18*np.abs(q[:,0]+.006),.114,.0030,.0011,lambda q:L01(.055,.072,q[:,1]))],.0006); M=dict(P=P,P0=P.copy(),N=normales(P,T),T=T)
    trou=lambda q:np.maximum(q[:,1]-(.0735+.012*L01(-.03,-.07,q[:,2])+.016*L01(.015,.050,q[:,2])),0*q[:,1]-1)-np.maximum(0,q[:,2]-.050)*3; M=fend(M,trou(P)); M=garde(M,trou(M['P'][M['T']].mean(1))<0); peau=Peau(M['P'],M['T'])
    ch=dict(langue=lambda q:np.minimum.reduce([.0125-dl(q),.121-q[:,2],q[:,2]-.020,q[:,1]-.055]),oeillets=lambda q:np.minimum.reduce([.0300-dl(q),.131-.25*dl(q)-q[:,2],q[:,2]-.020,q[:,1]-.052]),talon=lambda q:np.minimum(.074-q[:,1],-.026-.25*(q[:,1]-.03)-q[:,2]),plastron=lambda q:q[:,2]-(.150-16.*np.maximum(0,dl(q)-.004)**2),quartier=lambda q:.092-.8*np.maximum(0,q[:,1]-.040)-q[:,2])
    ordre=['langue','oeillets','talon','plastron','quartier']; coul=dict(langue='brun',oeillets='ocre',talon='ocre2',plastron='ocre',quartier='ocre',reste='ocre2'); rel=dict(langue=0,oeillets=.0036,talon=.0036,plastron=.0024,quartier=.0024,reste=.0012)
    if ba: ch['plastron']=lambda q:q[:,2]-(.176-13.*(q[:,0]+.012)**2); ch['talon']=lambda q:np.minimum(.080-q[:,1],-.048-.10*(q[:,1]-.03)-q[:,2]); coul=dict(langue='basket2',oeillets='basket',talon='basket2',plastron='basket',quartier='basket',reste='basket2')
    b=decoupe(M,ch,ordre,coul,rel,1500 if ba else 2200,lot); g=lambda a:a[:,1]>S+.0075 if ba else a[:,1]>S+.005
    for nom in('oeillets','quartier','talon','plastron'):
        for a,n in b.get(nom,[]): piqure(lot,a,n,'fil2' if ba else 'fil',garde=g)
    semelle(lot,m,'blanc' if ba else 'semelle','fil2' if ba else 'trait',crans=not ba); C=ouverture(lot,M,peau,.0070,'basket2' if ba else 'textile',.045); ligne=[peau.tire((xh(z),.25,z),(0,-1,0))[0] for z in(.118,.102,.086,.070,.056)]; e=ligne[-1]; languette(lot,(xh(.05),e[1]-.012,e[2]+.004),(xh(.05),e[1]+.034,e[2]-.022),(0,.75,.65),.050,.0070,'basket2' if ba else 'brun'); lacage(lot,peau,ligne,[.04,.30,.60,.90],[.0195]*4,'lacet2' if ba else 'lacet',marge=.0036,noeud=not ba); return lot
def pluie():
    lot=Lot(); P,T=fond([pied_plein('pluie'),tige_pleine('pluie')],.0026,18); N=normales(P,T); avant=lambda q:L01(-.02,.03,q[:,2]); S=FORMES['pluie']['S']
    P=bosses(P,N,[(lambda q:q[:,1]-.55*q[:,2],.100,.0075,.0030,lambda q:avant(q)*L01(.085,.10,q[:,1])),(lambda q:q[:,1]-.40*q[:,2],.137,.0080,.0026,lambda q:avant(q)),(lambda q:q[:,1]+.35*q[:,2],.150,.0090,.0022,lambda q:1-avant(q)),(lambda q:q[:,2]+.1*np.abs(q[:,0]),.118,.0045,.0011,lambda q:L01(.062,.08,q[:,1])*L01(.13,.11,q[:,1]))],.0009); M=dict(P=P,P0=P.copy(),N=normales(P,T),T=T); h=lambda q:.338-q[:,1]; M=fend(M,h(P)); M=garde(M,h(M['P'][M['T']].mean(1))>0); peau=Peau(M['P'],M['T'])
    ch=dict(bord=lambda q:q[:,1]-.316,filet=lambda q:np.minimum(q[:,1]-.296,.303-q[:,1]),embout=lambda q:q[:,2]-(.160-13.*(q[:,0]+.010)**2),eperon=lambda q:np.minimum(np.minimum(.074-q[:,1],q[:,1]-.062),-.055-q[:,2]),bande=lambda q:(S+.018+.004*L01(.12,.20,q[:,2])+releve(q[:,2],'pluie'))-q[:,1])
    decoupe(M,ch,['bord','filet','embout','eperon','bande'],dict(bord='vert2',filet='creme',embout='vert2',eperon='vert2',bande='vert2',reste='vert'),dict(bord=.0026,filet=.0012,embout=.0022,eperon=.0050,bande=.0024,reste=0),2100,lot); semelle(lot,'pluie','semelle','trait'); ouverture(lot,M,peau,.0036,'vert2',.235,rentre=.0050); return lot
FABRIQUE=dict(securite=securite,travail=travail,pluie=pluie,portee=lambda:securite(True),basket=lambda:travail('basket'))
def tout(noms=FABRIQUE):
    out={}
    for n in noms: l=FABRIQUE[n]().L; out[n]=l; print(n,sum(len(x[1]) for x in l),'triangles par pied')
    return out
if __name__=='__main__':
    import pickle; bpy.ops.wm.read_factory_settings(use_empty=True); D=tout(); pickle.dump(D,open('bottes.pkl','wb')); from visu import *; R=dict(gomme=.55,semelle=.7,metal=.3,vert=.28,vert2=.3,creme=.35,ocre=.62,ocre2=.62)
    s=scene(640,560,24); MM={k:mat(k,c,R.get(k,.8),.4) for k,c in COULEURS.items()}
    for i,(n,l) in enumerate(list(D.items())[:3]):
        for sg,dx in((1,.075),(-1,-.075)):
            for c,X,N in l: Q=X*[sg,1,1]+[i*3+dx,0,0]; NN=N*[sg,1,1]; Q,NN=(Q[:,::-1],NN[:,::-1]) if sg<0 else (Q,NN); o=maille(n,Q.reshape(-1,3),np.arange(len(Q)*3).reshape(-1,3),MM[c]); o.data.normals_split_custom_set([(x,-z,y) for x,y,z in NN.reshape(-1,3)])
    maille('sol',[(-3,0,-3),(12,0,-3),(12,0,3),(-3,0,3)],[(3,2,1,0)],mat('sol',(205,202,194),.95)); planche(s,'bottes.png',[((i*3-.42,.46,.86),(i*3,(.10,.05,.165)[i],.05),(24,20,30)[i]) if False else ((i*3-.55,.42,.80),(i*3,(.10,.05,.165)[i],.05),(24,20,30)[i]) for i in range(3)],640,560)
