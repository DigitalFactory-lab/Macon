"""Fabrique le fond sonore du chantier : fond.mp3, oiseaux.mp3, outils.mp3 et table.json.

Placer les enregistrements listés dans ../../sons/SOURCES.md dans un dossier « bruts » à côté de ce script.
Les résultats arrivent dans « sons ». Les copier dans VR/sons et reporter les durées de table.json dans
VR/ambiance.js. Tout ce qui gronde sous le chant des oiseaux est filtré : ni route, ni moteur.
Il faut Python avec NumPy et SciPy, et ffmpeg.
"""
import json, subprocess, sys, numpy as np
from pathlib import Path
from scipy.signal import butter, sosfiltfilt, stft, istft, fftconvolve, bilinear_zpk, zpk2sos, sosfilt, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d, uniform_filter
R=48000; ICI=Path(__file__).resolve().parent; B=ICI/'bruts'; S=ICI/'sons'; S.mkdir(exist_ok=True); rng=np.random.default_rng(7)
def lit(f,voies=1):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(B/f),'-ac',str(voies),'-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
    return a if voies==1 else a.reshape(-1,voies)
def haut(x,f,n=4): return sosfiltfilt(butter(n//2,f,'high',fs=R,output='sos'),x,axis=0)
def bas(x,f,n=4): return sosfiltfilt(butter(n//2,f,'low',fs=R,output='sos'),x,axis=0)
def souffle(x,dB=12,glisse=None,k=2.0):
    """Abaisse le bruit de fond stationnaire (ou lentement variable si glisse, en s)."""
    fr,t,X=stft(x,R,nperseg=2048,noverlap=1536); A=uniform_filter(np.abs(X),(3,3))
    N=np.percentile(A,18,axis=1,keepdims=True) if glisse is None else uniform_filter1d(minimum_filter1d(uniform_filter1d(A,9,axis=1),int(glisse*R/512),axis=1),int(glisse*R/512),axis=1)*1.35
    g=np.clip((A-k*N)/np.maximum(A,1e-12),10**(-dB/20),1); g=uniform_filter(g,(3,5)); _,y=istft(X*g,R,nperseg=2048,noverlap=1536); y=y[:len(x)]; return np.pad(y,(0,len(x)-len(y)))
def fondu(x,a,b):
    x=x.copy(); n,m=int(a*R),int(b*R); w=lambda k:np.sin(np.linspace(0,np.pi/2,k))**2
    s=(slice(None),)+(None,)*(x.ndim-1); x[:n]*=w(n)[s]; x[len(x)-m:]*=w(m)[::-1][s]; return x
# Pondération K (UIT-R BS.1770) pour comparer les niveaux comme l'oreille.
def K(x):
    b1=np.array([1.53512485958697,-2.69169618940638,1.19839281085285]); a1=np.array([1,-1.69065929318241,.73248077421585]); b2=np.array([1,-2,1.]); a2=np.array([1,-1.99004745483398,.99007225036621])
    return sosfilt(np.array([np.r_[b1,a1],np.r_[b2,a2]]),x,axis=0)
def fort(x):
    """Niveau maximal sur 0,4 s, en LUFS."""
    p=K(x)**2; p=p if p.ndim==1 else p.sum(1); n=int(.4*R); p=np.convolve(np.pad(p,(0,max(0,n-len(p)))),np.ones(n)/n,'valid'); return -.691+10*np.log10(p.max()+1e-15)
def regle(x,cible): return x*10**((cible-fort(x))/20)
def salle(duree,rt,f0,f1,graine,taps=()):
    """Réponse d'un lotissement ouvert : échos des façades puis traîne diffuse."""
    r=np.random.default_rng(graine); n=int(duree*R); t=np.arange(n)/R; h=bas(haut(r.standard_normal(n),f0,2),f1,2)*10**(-3*t/rt)*np.minimum(1,t/.03); h/=np.sqrt((h**2).sum())
    for d,g in taps: h[int(d*R)]+=g*2.2
    return h
def loin(x,f,mouille,graine,rt=1.0,taps=((.071,.35),(.128,-.28),(.193,.22),(.266,.13))):
    """Un son entendu à distance : les aigus se perdent, les façades le renvoient."""
    y=bas(np.pad(x,(0,int(1.1*R))),f,2); w=fftconvolve(y,salle(1.3,rt,250,min(f*1.2,7000),graine,taps))[:len(y)]; w*=np.sqrt((y**2).sum()/max((w**2).sum(),1e-15)); return y*(1-mouille)+w*mouille
def morceau(x,a,b,fa=.05,fb=.12): return fondu(x[int(a*R):int(b*R)],fa,fb)
def hauteur(x,r):
    """Lecture un peu plus vite ou plus lentement, pour ne pas répéter le même coup."""
    n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x)

# --- Oiseaux proches : phrases séparées ---
grive=souffle(haut(lit('saw/song-thrush.flac'),1250),14); trog=souffle(haut(lit('saw/eurasian-wren.flac'),1900),12)
def kh(n,f,dB=12): return souffle(haut(lit(f'kh/{n}.m4a'),f),dB)
O={
 'merle':[fondu(kh('blackbird-1',1000,4),.03,.1),fondu(kh('blackbird-2',1000),.04,.12),fondu(kh('blackbird-3',1000),.04,.12),fondu(kh('blackbird-4',1000),.04,.12)],
 'grive':[morceau(grive,3.72,7.05),morceau(grive,9.02,11.6),morceau(grive,12.15,14.75),morceau(grive,16.72,20.9),morceau(grive,22.0,24.75)],
 'troglodyte':[morceau(trog,.15,7.05,.08,.2),morceau(trog,10.25,18.7,.08,.2)],
 'mesange':[fondu(kh('tit-1',2200),.03,.1),fondu(kh('tit-2',2200),.03,.1),fondu(kh('tit-3',2200),.03,.1)],
 'moineau':[fondu(kh('sparrow-7',1800,18),.06,.15)],
 'tourterelle':[fondu(kh('dove-coo-1',330,10),.05,.15),fondu(kh('dove-coo-2',330,10),.05,.15)],
 'coucou':[morceau(kh('cuckoo-1',420,8),.95,4.15,.05,.1)],
}
AIR={'merle':(8500,.16),'grive':(8000,.12),'troglodyte':(9500,.10),'mesange':(8500,.10),'moineau':(8000,.14),'tourterelle':(1500,.30),'coucou':(1900,.52)}
def pose(clips,nom):
    """Range les sons à la suite, avec un peu de silence autour, et note leur place."""
    out=[np.zeros(int(.3*R))]; t=.3; T={}
    for k,L in clips.items():
        T[k]=[]
        for c in L: T[k].append([round(t,3),round(len(c)/R,3)]); out+= [c,np.zeros(int(.3*R))]; t+=len(c)/R+.3
    x=np.concatenate(out); print(nom,round(len(x)/R,1),'s, crête',round(np.abs(x).max(),3)); return x,T
prets={k:[] for k in O}
for k,L in O.items():
    f,m=AIR[k]
    for i,c in enumerate(L):
        y=loin(c,f,m,31+7*i+len(prets[k]),.8); fin=len(c)+int(.75*R); prets[k].append(regle(fondu(y[:fin],.02,.6),-19))
oiseaux,TO=pose(prets,'oiseaux')

# --- Fond : l'aube au loin, sans le grondement, avec quelques chanteurs éloignés ---
L_,X_=37,3; aube=lit('saw/dawn-chorus-ashdown.flac',2); aube=np.stack([souffle(haut(haut(aube[:,i],1500,4),900,4),8,glisse=1.6,k=1.4) for i in(0,1)],1); aube=bas(aube,9000,2)
n,m=int(L_*R),int(X_*R); w=np.sin(np.linspace(0,np.pi/2,m))[:,None]; boucle=aube[:n].copy(); boucle[:m]=aube[:m]*w+aube[n:n+m]*w[::-1]; # Les passages les plus vifs sont adoucis : le fond reste derrière les oiseaux proches.
env=np.sqrt(uniform_filter1d((boucle**2).mean(1),int(1.2*R),mode='wrap'))[:,None]; boucle*=(np.median(env)/np.maximum(env,np.median(env)*.35))**.55; boucle=regle(boucle,-30)
moi=lit('cc/weather_sunny_spring.ogg'); moi=bas(souffle(haut(moi,1700),12),6500,2); q=int(29*R); moi=np.stack([np.resize(fondu(moi[:q],2,2),n),np.resize(np.roll(fondu(moi[:q],2,2),int(13.4*R)),n)],1); boucle+=regle(moi,-41)
def ajoute(x,t,pan,niv):
    x=regle(x,niv); a=(pan+1)*np.pi/4; i=(np.arange(len(x))+int(t*R))%n; boucle[i,0]+=x*np.cos(a); boucle[i,1]+=x*np.sin(a)
for t,k,j,p,v in((1.5,'merle',1,-.5,-37),(6.8,'merle',3,-.45,-38),(12.4,'grive',1,.6,-38),(17.2,'merle',2,-.5,-37),(21.5,'grive',4,.65,-39),(25.3,'tourterelle',0,.15,-41),(30.2,'merle',0,-.55,-38),(34.1,'mesange',1,.35,-39)): ajoute(loin(O[k][j],3400,.45,200+int(t*10),1.3),t,p,v)
print('fond',L_,'s, niveau',round(fort(boucle),1),'crête',round(np.abs(boucle).max(),3))

# --- Outils au loin : une main au travail, renvoyée par les façades ---
def coups(x,seuils): return [fondu(x[int(a*R):int(b*R)],.002,.05) for a,b in seuils]
bois=coups(lit('ws/workshop_-_wood_hammering8bit.wav'),((.0,.40),(.405,.84),(.85,1.29)))
def frappe(jeu,temps,ecart=.035,force=None):
    out=np.zeros(int((temps[-1]+1.0)*R))
    for i,t in enumerate(temps):
        c=hauteur(jeu[rng.integers(len(jeu))],1+rng.uniform(-ecart,ecart)); c=c/np.sqrt((c**2).sum())*(1+rng.uniform(-.22,.12))*(force[i] if force else 1); k=int((t+rng.uniform(-.012,.012)+.05)*R); out[k:k+len(c)]+=c[:len(out)-k]
    return out
suite=lambda debut,nb,pas:[debut+i*pas for i in range(nb)]
scie=haut(lit('scie/3-96606-A-49.wav'),500)
# Seulement des gestes qu'on reconnaît tout de suite, même de loin : un marteau, une scie.
A={
 'marteau':[loin(frappe(bois,suite(0,4,.56)+suite(3.5,5,.53)),3400,.28,401,.8),loin(frappe(bois,suite(0,3,.60)+suite(2.9,4,.55)+suite(6.3,3,.58)),3000,.30,402,.8),loin(frappe(bois,suite(0,5,.50)),3400,.28,403,.8)],
 'scie':[loin(fondu(scie[int(.15*R):int(4.42*R)],.25,.5),2900,.33,407,.8),loin(fondu(hauteur(scie[int(1.35*R):int(4.42*R)],.93),.2,.4),2900,.33,408,.8)],
}
A={k:[regle(fondu(haut(x,200,2),.01,.5),-19) for x in L] for k,L in A.items()}
outils,TA=pose(A,'outils')

# --- Enregistrement ---
def mp3(nom,x,debit):
    v=1 if x.ndim==1 else 2; p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac',str(v),'-i','-','-ar','32000','-c:a','libmp3lame','-b:a',debit]+(['-joint_stereo','1'] if v==2 else [])+['-map_metadata','-1',str(S/nom)],input=np.clip(x,-1,1).astype(np.float32).tobytes(),check=True); print(nom,(S/nom).stat().st_size//1024,'ko')
P=.4; p=int(P*R); boucle*=10**((-20-fort(boucle))/20); mp3('fond.mp3',np.concatenate([boucle[-p:],boucle,boucle[:p]]),'80k')
crete=max(np.abs(oiseaux).max(),np.abs(outils).max()); print('crête',round(crete,2)); mp3('oiseaux.mp3',oiseaux/max(1,crete/.97),'64k'); mp3('outils.mp3',outils/max(1,crete/.97),'56k')
json.dump({'fond':[P,P+L_],'oiseaux':TO,'outils':TA},open(S/'table.json','w')); print(json.dumps({'oiseaux':TO,'outils':TA}))
