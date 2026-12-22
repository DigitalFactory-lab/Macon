"""Bois de l'appli : deux images, chacune avec sa hauteur. Chaque pièce y a sa propre découpe.
chantier/bois.webp : planches des tréteaux, palettes, patins, rondins, bouts, portes des voisins, manche de truelle.
local/bois.webp    : lattes du banc et plateau d'examen, vernis.
python3 fabriquer.py [chantier] [local]   (moins d'une minute sur deux cœurs)
Les découpes sont recopiées dans planches.js. Après un changement, augmenter le numéro des images dans planches.js."""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from commun_bois import *; from PIL import Image
OUT=os.environ.get('SORTIE_BOIS',VR); BRUT=os.environ.get('BRUT','/tmp/'); quoi=sys.argv[1:] or ['chantier','local']; M=4   # marge copiée autour de chaque découpe
class Feuille:
    def __init__(s,w,h,bas,haut): s.w,s.h=w,h; s.im=np.zeros((h,w,4),np.float32); s.plan={}; s.bas,s.haut=bas,haut; s.im[...,:3]=(150,120,86)
    def pose(s,nom,x,y,o):
        h,w=o.shape[:2]; assert x>=M and y>=M and x+w+M<=s.w and y+h+M<=s.h,(nom,x,y,w,h,s.w,s.h)
        s.im[y-M:y+h+M,x-M:x+w+M]=np.pad(o,((M,M),(M,M),(0,0)),mode='edge'); s.plan.setdefault(nom,[]).append([x,y,w,h]); return y+h+2*M
    def ecrit(s,nom,q=86,qh=80):
        c=np.rint(np.clip(s.im[...,:3],0,255)).astype(np.uint8); h=np.rint(np.clip((s.im[...,3]-s.bas)/(s.haut-s.bas),0,1)*255).astype(np.uint8); d=OUT+nom; os.makedirs(os.path.dirname(d),exist_ok=True)
        Image.fromarray(c).save(d+'.webp',quality=q,method=6); Image.fromarray(h).convert('RGB').save(d+'-h.webp',quality=qh,method=6); np.savez_compressed(BRUT+nom.replace('/','-')+'.npz',im=s.im.astype(np.float16))
        print(nom,s.w,s.h,'hauteurs',s.im[...,3].min().round(2),s.im[...,3].max().round(2),[os.path.getsize(d+e)//1024 for e in('.webp','-h.webp')],'ko')
rng=lambda g:np.random.default_rng(g)
if 'chantier' in quoi:
    F=Feuille(2048,2048,-2.4,.5); mm=1.5
    # Trois planches de coffrage de 1,88 m : dessus et chant.
    y=M
    for g,n,pz,gr in((11,5,-.075,.38),(12,4,-.12,.30),(17,6,-.06,.46)):
        r=rng(g); p=planche(1.88,.18,.043,g,EPICEA,noeuds(r,1.88,n,(.005,.016)),fentes=[(0,-.86,r.uniform(-.05,.05),r.uniform(.14,.26),.0016,1),(0,.88,r.uniform(-.06,.06),r.uniform(.12,.2),.0015,1),(0,r.uniform(-.4,.5),r.uniform(-.06,.06),.22,.0007,.6),(1,-.84,.004,.16,.0010,.8)],py=r.uniform(-.05,.05),pz=pz,gris=gr,sale=.42,ciment=.75,scie=.03,peluche=.07,bord=.0025,usure=.7)
        y=F.pose('P',M,y,face(p,0,1,1880,int(.18*1000*mm))); y=F.pose('Pc',M,y,face(p,1,1,1880,64))
        F.plan.setdefault('_P',[]).append(g)
        if g<17: o=np.rot90(face(p,2,1,270,64)); F.pose('Pb',1880+3*M+(g-11)*(64+2*M),4*(142+2*M)+M,o.copy())
    y0=y
    # Trois planches de palette de 1,20 m, clouées sur leurs patins.
    for g,n,gr,sa in((21,4,.62,.55),(22,3,.40,.42),(26,5,.80,.62)):
        r=rng(g); k=[(x+r.normal(0,.004),s*.028+r.normal(0,.003),r.uniform(.4,1.)) for x in(-.54,0,.54) for s in(-1,1)]
        p=planche(1.2,.11,.025,g,EPICEA,noeuds(r,1.2,n,(.004,.012)),fentes=[(0,s*(.60-.07),r.uniform(-.035,.035),r.uniform(.10,.2),.0014,1) for s in(-1,1)]+[(0,r.uniform(-.3,.3),r.uniform(-.03,.03),.18,.0007,.7)],clous=k,py=r.uniform(-.04,.04),gris=gr,sale=sa,ciment=.18,scie=.17,pas=.0042,peluche=.13,bord=.0015,usure=.9)
        y=F.pose('B',M,y,face(p,0,1,1200,int(.11*1000*mm))); y=F.pose('Bc',M,y,face(p,1,1,1200,38))
    # Rondin des tréteaux, déroulé : un douzième de tour en plus pour refermer la couture.
    r=rng(41); R=.028; t=2*np.pi*R; p=planche(1.2,2*R,2*R,41,PIN,noeuds(r,1.2,4,(.004,.009),haut=False),fentes=[(3,-.35,.02,.3,.0010,.9),(3,.3,-.05,.25,.0008,.8)],py=.035,pz=-.02,gris=.42,sale=.40,ciment=.25,peluche=.08,bord=.002,usure=.5)
    F.pose('S',M,y,face(p,3,1,1200,285,(-.6,.6,-t/2,t/2+t/12))); fin=y+285+2*M
    # Patins : dessous terreux, trait de scie circulaire.
    x=1200+3*M; y=y0
    for g,ar,bo in((31,.30,.75),(36,.34,.95)):
        r=rng(g); p=planche(.8,.12,.115,g,PIN,noeuds(r,.8,3,(.005,.014),haut=False)[:2]+[(r.uniform(-.3,.3),r.normal(0,.35),r.uniform(.007,.013),float(r.random()<.5),.1,.9)],fentes=[(1,-.33,r.uniform(-.03,.03),.16,.0013,1),(1,.3,r.uniform(-.03,.03),.22,.0011,1)],py=r.uniform(-.09,-.04),pz=r.uniform(-.03,.03),gris=.55,sale=.55,boue=bo,scie=.20,pas=.0052,arc=ar,peluche=.13,bord=.002,usure=.9)
        y=F.pose('R',x,y,face(p,1,1,820,172)); o=face(p,2,1,148,142); F.pose('E',1880+3*M,M+len(F.plan.get('E',[]))*(142+2*M),o)
    # Montants et traverses équarris : piquets, tréteaux, pieds de l'établi.
    for g,la,h_ in((43,.07,105),(44,.045,59)):
        r=rng(g); p=planche(.8,la,.05,g,EPICEA,noeuds(r,.8,2,(.003,.007)),fentes=[(0,.32,.004,.13,.0010,.9)],py=r.uniform(-.02,.02),pz=-.05,cerne=.0026,gris=.42,sale=.42,ciment=.25,scie=.05,pas=.0045,peluche=.09,bord=.0022,usure=.8); y=F.pose('M',x,y,face(p,0,1,820,h_))
    r=rng(32); p=planche(.8,.12,.115,32,PIN,py=-.05,pz=.02,gris=.55,sale=.55,boue=.3,scie=.20,pas=.0052,peluche=.13,bord=.002,usure=.9); F.pose('E',1880+3*M,M+2*(142+2*M),face(p,2,1,148,142))
    r=rng(38); p=planche(.8,.12,.115,38,EPICEA,py=.02,pz=.01,gris=.6,sale=.6,scie=.2,pas=.005,peluche=.1,bord=.002,fentes=[(2,.6,.004,.05,.0016,1),(2,2.9,.002,.045,.0012,1)]); F.pose('E',1880+3*M,M+3*(142+2*M),face(p,2,1,148,142))
    # Porte d'entrée des voisins : six lames verticales en bois exotique huilé.
    d=[]
    for i in range(6):
        r=rng(50+i); p=planche(2.1,.95/6,.045,50+i,EPICEA,clair=tuple(np.array((184,130,80))*r.uniform(.93,1.06)),sombre=(118,72,38),cerne=.0042,tardif=.75,fibre=.5,pores=.7,aubier=.0,py=r.uniform(-.06,.06),pz=-r.uniform(.05,.14),gris=.06,sale=.16,bord=.0055,usure=.0,peluche=.02,vernis=.6); d.append(face(p,0,1,828,72))
    y=F.pose('D',x,y,np.vstack(d))
    # Manche de truelle.
    r=rng(61); p=planche(.14,.028,.028,61,HETRE,py=.03,pz=.02,gris=.12,sale=.45,ciment=.5,bord=.004,usure=.2,vernis=.4); F.pose('H',1880+3*M,4*(142+2*M)+270+3*M,face(p,3,1,148,130,(-.07,.07,-np.pi*.014,np.pi*.014*(1+1/6))))
    F.plan.pop('_P'); F.ecrit('chantier/bois'); json.dump(dict(taille=[F.w,F.h],creux=[F.bas/1000,F.haut/1000],**F.plan),open(BRUT+'plan-chantier.json','w')); print('fin',fin,y)
if 'local' in quoi:
    F=Feuille(1536,1440,-3.,2.); mm=1.5; y=M; V=dict(EPICEA,clair=(224,180,120),sombre=(170,110,60),noeud=(150,88,44),tardif=.72,fibre=.26,pores=.25)
    # Lattes du banc : pin verni, un boulon à tête ronde par traverse, à 60 cm du milieu.
    for i,(g,n,pz) in enumerate(((71,2,-.085),(72,3,-.055),(76,2,-.11))):
        r=rng(g); p=planche(1.45,.088,.028,g,V,noeuds(r,1.45,n,(.003,.0065),mort=.15),clous=[(-.60,0,.0),(.60,0,.0)],py=(-.012,.02,.03)[i],pz=pz,gris=.0,sale=.10,scie=0,peluche=.015,bord=.0045,usure=.12,vernis=1,tete=.0075,zinc=1,sy=.004,sz=.014)
        y=F.pose('L',M,y,face(p,0,1,1450,132)); y=F.pose('Lc',M,y,face(p,1,1,1450,42)); F.pose('Lb',1320+4*M+107+M,570+M+i*140,np.rot90(face(p,2,1,132,42)).copy())
    # Plateau d'examen : lamelles de hêtre de 41 mm, aboutées, huilées.
    r=rng(5); k=1.3; L,W,H=1.015,.574,.082; n=14; w=W/n; px=lambda m:int(round(m*1000*k)); T_=np.zeros((px(W),px(L),4),np.float32); C_=np.zeros((px(H),px(L),4),np.float32); B_=np.zeros((px(H),px(W),4),np.float32); cote=[]
    for i in range(n):
        a,b=int(round(i*px(W)/n)),int(round((i+1)*px(W)/n)); x=-r.uniform(0,.5)
        while x<L:
            l=r.uniform(.32,.80); t=r.uniform(.93,1.05); ro=r.normal(0,.009); c=np.array((219,176,130))*t*(1+ro,1,1-ro*1.5); d=np.array((190,141,98))*t*(1+ro,1,1-ro*1.5)
            p=planche(l,w,H,int(r.integers(100,9999)),HETRE,clair=tuple(c),sombre=tuple(d),py=r.uniform(-.09,.09),pz=r.uniform(-.09,.09),sy=r.normal(0,.01),sz=r.normal(0,.02),onde=.003,gris=0,sale=.10,peluche=.02,bord=.0007,usure=0,vernis=.8)
            u0,u1=max(0,px(max(x,0))),min(px(L),px(min(x+l,L)))
            if u1-u0>1:
                cadre=lambda h:( -l/2+(u0/k/1000-x),-l/2+(u1/k/1000-x),-h/2,h/2); T_[a:b,u0:u1]=face(p,0,1,u1-u0,b-a,cadre(w))
                if i==n-1: C_[:,u0:u1]=face(p,1,1,u1-u0,px(H),cadre(H))
            if x<=0<x+l: cote.append((a,b,p))
            x+=l
    for a,b,p in cote: B_[:,a:b]=face(p,2,1,b-a,px(H))
    def arrondi(o,R=3.5):   # arêtes du plateau, d'un seul tenant
        h,w_=o.shape[:2]; X,Y=np.meshgrid((np.arange(w_)+.5)/k,(np.arange(h)+.5)/k); d=np.minimum(np.minimum(X,w_/k-X),np.minimum(Y,h/k-Y)); q=1-np.clip(d/R,0,1); o[...,3]-=R*(1-np.sqrt(1-q*q*.98)); o[...,:3]*=(1+.05*q-.10*q**6)[...,None]; return o
    y0=y; y=F.pose('T',M,y,arrondi(T_)); y=F.pose('Tc',M,y,arrondi(C_)); F.pose('Tb',px(L)+3*M,y0,np.rot90(arrondi(B_)).copy())
    F.ecrit('local/bois',q=88,qh=84); json.dump(dict(taille=[F.w,F.h],creux=[F.bas/1000,F.haut/1000],**F.plan),open(BRUT+'plan-local.json','w')); print('fin',y)
# Découpes, recopiées dans planches.js.
import re; js=open(VR+'planches.js',encoding='utf-8').read()
for nom in quoi:
    o=json.load(open(BRUT+f'plan-{nom}.json')); t='{\n'+',\n'.join('  '+k+':'+json.dumps(v,separators=(',',':')) for k,v in o.items())+'\n }'; js,n=re.subn(r'(?m)^ '+nom+r':\{\n.*?\n \}',lambda m:' '+nom+':'+t,js,flags=re.S); assert n==1,nom
open(VR+'planches.js','w',encoding='utf-8').write(js)
