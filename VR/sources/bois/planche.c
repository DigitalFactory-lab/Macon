// Bois massif calculé en volume : un tronc avec ses cernes, ses fibres et ses nœuds, dans lequel chaque planche est débitée.
// Les six faces d'une planche se répondent donc, bout compris. Sorties par pixel : couleur sRVB et hauteur en millimètres.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC planche.c -o planche.so -lm
#include <math.h>
#include <string.h>
#include <stdlib.h>
#define TAU 6.2831853f
static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static inline float sat(float x){return x<0?0:x>1?1:x;}
static inline float ss(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
static inline unsigned hh(int x,int y,int z,int s){unsigned h=(unsigned)x*374761393u+(unsigned)y*668265263u+(unsigned)z*2147483647u+(unsigned)s*1274126177u;h=(h^(h>>13))*1103515245u;h^=h>>16;h*=2654435761u;return h^(h>>15);}
static inline float hf(int x,int y,int z,int s){return (hh(x,y,z,s)&0xffffff)/16777216.f;}
// Bruit de gradient, environ -1 à 1.
static float gr(int x,int y,int z,int s,float a,float b,float c){unsigned h=hh(x,y,z,s);float u=((h&1023)/511.5f-1),v=(((h>>10)&1023)/511.5f-1),w=(((h>>20)&1023)/511.5f-1);return u*a+v*b+w*c;}
static float gn(float x,float y,float z,int s){
  float fx=floorf(x),fy=floorf(y),fz=floorf(z);int i=fx,j=fy,k=fz;float a=x-fx,b=y-fy,c=z-fz;
  float u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10),w=c*c*c*(c*(c*6-15)+10);
  float p=mixf(mixf(mixf(gr(i,j,k,s,a,b,c),gr(i+1,j,k,s,a-1,b,c),u),mixf(gr(i,j+1,k,s,a,b-1,c),gr(i+1,j+1,k,s,a-1,b-1,c),u),v),
               mixf(mixf(gr(i,j,k+1,s,a,b,c-1),gr(i+1,j,k+1,s,a-1,b,c-1),u),mixf(gr(i,j+1,k+1,s,a,b-1,c-1),gr(i+1,j+1,k+1,s,a-1,b-1,c-1),u),v),w);
  return p*1.35f;}
static float fb(float x,float y,float z,int s,int n){float a=0,g=1,t=0;for(int i=0;i<n;i++){a+=g*gn(x,y,z,s+i*17);t+=g;g*=.5f;x*=2.03f;y*=2.03f;z*=2.03f;}return a/t*1.3f;}

typedef struct{
  int graine,nn,nc,ncl;            // graine, nœuds, fentes, clous
  float L,W,H;                     // longueur, largeur, épaisseur (m)
  float py,pz,sy,sz,onde;          // cœur du tronc par rapport au centre, pente du fil, ondulation
  float cerne,ecart,tardif;        // largeur moyenne des cernes (m), irrégularité, force du bois d'été
  float clair[3],sombre[3],noeud[3]; // teintes sRVB 0-255
  float fibre,pores,maille;        // force des fibres, des pores, des maillures
  float gris,sale,boue,ciment;     // vieillissement, saleté, boue au bas, traces de ciment
  float scie,pas,arc,peluche;      // trait de scie : profondeur mm, pas m, rayon m (0 : droit), fibres soulevées mm
  float bord,usure;                // arrondi des arêtes (m), usure des arêtes
  float aubier;                    // rayon du bois de cœur (m)
  float vernis;                    // 0 brut, 1 verni : creux remplis
  float tete,zinc;                 // rayon des têtes (m) ; 0 clou rouillé enfoncé, 1 boulon zingué à tête bombée
  float N[16][6];                  // nœud : x, angle, rayon, mort (0-1), pente, noirceur
  float C[24][6];                  // fente : face, x, y, longueur, largeur, profondeur
  float K[16][3];                  // clou : x, y, rouille
} Planche;

static float rang(const Planche*b,float r,float*larg){ // numéro de cerne, largeurs irrégulières
  float m=b->cerne,x=r/m; int i=(int)floorf(x); float e=b->ecart;
  float a=i+e*(hf(i,3,7,b->graine)-.5f),c=i+1+e*(hf(i+1,3,7,b->graine)-.5f);
  if(x<a){c=a;i--;a=i+e*(hf(i,3,7,b->graine)-.5f);}else if(x>=c){a=c;i++;c=i+1+e*(hf(i+1,3,7,b->graine)-.5f);}
  *larg=(c-a)*m; return i+(x-a)/(c-a);}

// Matière au point (x le long du fil, y largeur, z épaisseur), en mètres depuis le centre de la planche.
static void matiere(const Planche*b,float x,float y,float z,int bout,float*rvb,float*h){
  int s=b->graine; float px=.0f,noir=0,dans=0,nq=9,mort=0,nx=0,nr=0,nphi=0; int kn=-1;
  float cy=b->py+b->sy*x+b->onde*gn(x*1.7f,.3f,.7f,s+1),cz=b->pz+b->sz*x+b->onde*gn(x*1.4f,5.3f,.2f,s+2);
  float Y=y,Z=z,gonfle=0;
  for(int k=0;k<b->nn;k++){const float*n=b->N[k];
    float oy=b->py+b->sy*n[0],oz=b->pz+b->sz*n[0],dy=cosf(n[1]),dz=sinf(n[1]),dx=n[4],l=1/sqrtf(1+dx*dx); dy*=l;dz*=l;dx*=l;
    float vx=x-n[0],vy=y-oy,vz=z-oz,t=vx*dx+vy*dy+vz*dz; if(t<.004f)continue;
    float wx=vx-t*dx,wy=vy-t*dy,wz=vz-t*dz,ey=-sinf(n[1]),ez=cosf(n[1]),wt=wy*ey+wz*ez;
    float rk=n[2]*powf(fminf(1.f,t/.09f),.75f); if(rk<.0006f)continue;
    float ang=atan2f(wt,wx); float irr=1+.10f*gn(cosf(ang)*1.3f+n[0]*31,sinf(ang)*1.3f,k*3.1f,s+40);
    float q=sqrtf(wx*wx+wt*wt)/(rk*irr),Q=sqrtf(wx*wx*.16f+wt*wt)/rk;
    if(q<nq){nq=q;mort=n[3];nx=ang;nr=rk;kn=k;noir=n[5];}
    if(Q>.55f){float f=Q<1?1:1/(Q*Q)*expf(-(Q-1)*.42f); Y-=ey*wt*f*.92f; Z-=ez*wt*f*.92f;}
    gonfle+=rk*.50f*expf(-(Q*Q)*.55f);
  }
  float ry=Y-cy,rz=Z-cz,r=sqrtf(ry*ry+rz*rz)+1e-5f,ca=ry/r,sa=rz/r;
  r*=1+.055f*gn(ca*1.6f,sa*1.6f,x*.9f,s+3)+.018f*gn(ca*5,sa*5,x*2.6f,s+4);
  r+=.00045f*gn(x*16,ca*r*160,sa*r*160,s+5)+.00016f*gn(x*60,Y*900,Z*900,s+6); r-=gonfle;
  float larg,t=rang(b,fabsf(r),&larg); int i=(int)floorf(t); float f=t-i;
  float force=b->tardif*(.55f+.75f*hf(i,9,1,s)),deb=.40f+.28f*hf(i,2,5,s);
  float flouc=sat(.0009f/larg); // cernes trop serrés pour être dessinés : adoucis
  float ete=ss(deb,.90f,f)*(1-ss(.965f-.05f*flouc,1.f,f))*force;
  // Fibres : traînées très allongées, de plus en plus fines.
  float a1=gn(x*4.2f,Y*210,Z*210,s+7),a2=gn(x*11,Y*620,Z*620,s+8),a3=gn(x*24,Y*1500,Z*1500,s+9),fib;
  if(bout)fib=.35f*gn(x,y*1300,z*1300,s+8)+.35f*gn(x,y*2600,z*2600,s+9); else fib=.40f*a1+.40f*a2+.34f*a3;
  float ton=ete+b->fibre*fib*.55f+.10f*gn(x*1.3f,Y*26,Z*26,s+10);
  // Canaux de résine et pores : petits traits sombres le long du fil.
  float po=bout?gn(x,y*2100,z*2100,s+12):gn(x*(b->maille>0?260:62),Y*(b->maille>0?1250:1700),Z*(b->maille>0?1250:1700),s+12);
  po=ss(b->maille>0?.44f:.50f,.74f,po)*b->pores;
  float coeur=1-ss(b->aubier*.92f,b->aubier*1.08f,r);
  float c[3]; for(int d=0;d<3;d++){float v=mixf(b->clair[d],b->sombre[d],sat(ton)); v*=1+(d==0?-.03f:d==1?-.075f:-.14f)*coeur; v*=1-po*(.34f+.05f*d); c[d]=v;}
  float H=-.055f*(1-ete)+.05f*fib-.10f*po;   // le bois de printemps, plus tendre, est un peu en creux
  // Nœud : fil concentrique, cœur sombre, écorce autour d'un nœud mort, petites fentes en étoile.
  if(kn>=0&&nq<1.6f){
    float in=1-ss(.90f,1.02f,nq),rg=.5f+.5f*sinf(TAU*(nq*nr/.0016f+.5f*gn(cosf(nx)*2,sinf(nx)*2,kn,s+41)));
    float et=0; for(int m=0;m<3;m++){float a=hf(kn,m,11,s)*TAU,e=fabsf(sinf(nx-a))*nq*nr; et=fmaxf(et,(1-ss(.0001f,.00055f,e))*(1-ss(.35f,.8f,nq))*(cosf(nx-a)>-.3f));}
    float an=ss(.80f,.98f,nq)*(1-ss(1.0f,1.10f+.12f*mort,nq))*(.35f+.65f*mort);
    float halo=(1-ss(.95f,1.6f,nq))*.35f;
    for(int d=0;d<3;d++){float k0=b->noeud[d]*(1.10f-.30f*rg*.6f-.38f*(1-ss(0.f,.62f,nq))*noir)*(1+.05f*fib); c[d]*=1-halo*(d==0?.16f:d==1?.26f:.36f); c[d]=mixf(c[d],k0,in*.94f); c[d]*=1-an*(.52f+.08f*d); c[d]*=1-.72f*et;}
    H=mixf(H,.16f+.03f*rg,in)-.35f*an-.9f*et; }
  if(bout){for(int d=0;d<3;d++)c[d]*=.86f-.045f*d; }
  for(int d=0;d<3;d++)rvb[d]=c[d]; *h=H; (void)px;(void)dans;
}

// Rend une face. axe : 0 dessus (x,y), 1 chant (x,z), 2 bout (y,z), 3 tour d'un rondin de diamètre W (x, longueur d'arc). u0..u1, v0..v1 en mètres depuis le centre. sens : +1 ou -1, côté de la face.
void face(const Planche*b,int axe,float sens,int w,int h_,const float*cadre,float*out){
  int s=b->graine+axe*101+(sens<0?57:0); float DU=(cadre[1]-cadre[0])/w,DV=(cadre[3]-cadre[2])/h_; const int M=2; // quatre points par pixel
  float hu=(axe==2?b->W:b->L)*.5f,hv=axe==3?9.f:(axe==0?b->W:b->H)*.5f;
  #pragma omp parallel for schedule(dynamic,8)
  for(int j=0;j<h_;j++)for(int i=0;i<w;i++){ float A[4]={0,0,0,0};
   for(int e=0;e<M*M;e++){
    float u=cadre[0]+(i+(e%M+.5f)/M)*DU,v=cadre[2]+(j+(e/M+.5f)/M)*DV,x,y,z;
    // Arêtes arrondies et usées : la surface descend, donc on lit le bois un peu plus bas.
    float us=b->usure*sat(.35f+1.1f*gn(u*9,v*9,3.7f,s+20)),re=b->bord*(1+2.2f*us)+.0002f,d1=hu-fabsf(u),d2=hv-fabsf(v),d=0,m;
    m=re*(axe==2?1.f:1.f); if(d1<m){float q=1-sat(d1/m);d+=m*(1-sqrtf(1-q*q*.98f));} if(d2<re){float q=1-sat(d2/re);d+=re*(1-sqrtf(1-q*q*.98f));}
    float eclat=0; if(us>.45f&&d2<.006f){float q=gn(u*28,v*300,1.3f,s+21); eclat=ss(.18f,.5f,q)*(1-ss(.001f,.006f,d2))*(us-.45f)*1.6f; d+=.0016f*eclat;}
    float zz=sens*((axe==0?b->H:axe==1?b->W:b->L)*.5f-d);
    if(axe==3){float R=b->W*.5f-d,a=v/(b->W*.5f);x=u;y=R*cosf(a);z=R*sinf(a);}else if(axe==0){x=u;y=v;z=zz;}else if(axe==1){x=u;z=v;y=zz;}else{x=zz;y=u;z=v;}
    float c[3],H; matiere(b,x,y,z,axe==2,c,&H); H-=d*1000;
    float lum=.3f*c[0]+.59f*c[1]+.11f*c[2];
    // Trait de scie, droit ou en arcs, plus ou moins marqué selon l'endroit.
    float sc=0; if(b->scie>0){
      float tr=(axe==2)?v:u,la=(axe==2)?u:v,q=b->arc>0?sqrtf(tr*tr*0+(tr+b->arc)*(tr+b->arc)+(la-.02f)*(la-.02f))-b->arc:tr+.045f*la;
      float ph=q/b->pas+.9f*fb(q*9,la*2,.4f,s+22,2),w1=sinf(TAU*ph),w2=sinf(TAU*ph*2.63f+1.7f),fo=sat(.55f+.9f*gn(u*5,v*7,.9f,s+23)); int kk=(int)floorf(ph);
      sc=(w1*.55f+w2*.25f)*(.45f+1.0f*hf(kk,4,4,s))*fo; if(axe==3)sc=0; H+=b->scie*sc*.5f; }
    if(b->peluche>0&&axe!=2){float q=gn(u*22,v*760,2.2f,s+24)*.6f+gn(u*55,v*1500,8.2f,s+25)*.5f; H+=b->peluche*q;}
    // Fentes de séchage.
    float fe=0; for(int k=0;k<b->nc;k++){const float*C=b->C[k]; if((int)C[0]!=axe)continue; float q=(u-C[1])/(C[3]*.5f); if(fabsf(q)>=1&&axe!=2)continue;
      if(axe==2){ // rayon partant du cœur
        float ry=u-b->py,rz=v-b->pz,rr=sqrtf(ry*ry+rz*rz),da=atan2f(rz,ry)-C[1]; da-=TAU*floorf(da/TAU+.5f); float e2=fabsf(sinf(da)*rr+.0009f*gn(rr*120,C[1],1,s+26)),ou=ss(C[2],C[2]+.012f,rr)*(1-ss(C[2]+C[3]*.6f,C[2]+C[3],rr))*(cosf(da)>0); fe=fmaxf(fe,(1-ss(C[4]*.35f,C[4]*.75f,e2))*ou*C[5]);
      }else{ float yc=C[2]+.0022f*gn(u*14,k*3.3f,.5f,s+27)+.0006f*gn(u*70,k*3.3f,.5f,s+28),wd=C[4]*sqrtf(1-q*q)*(.7f+.5f*gn(u*40,k*1.1f,.1f,s+29)); fe=fmaxf(fe,(1-ss(wd*.35f,wd*.5f+.0004f,fabsf(v-yc)))*C[5]);}
    }
    if(b->vernis>0)H=-d*1000+(H+d*1000)*mixf(1.f,.42f,b->vernis);
    H-=2.2f*fe;
    // Vieillissement : le bois grise par plaques, la saleté reste dans les creux, les arêtes s'éclaircissent.
    float g1=fb(u*3.1f,v*9,.3f,s+30,3),g2=fb(u*14,v*60,4.4f,s+31,2),gr_=sat(b->gris*(.85f+.75f*g1+.35f*g2)); float gl=lum*.86f+14;
    const float gt[3]={1.02f,1.f,.955f}; for(int d_=0;d_<3;d_++)c[d_]=mixf(c[d_],gl*gt[d_],gr_*.82f);
    float cr=sat(.42f-H*1.15f+.20f*gn(u*30,v*120,7.7f,s+32)),sa=b->sale*(.35f+.65f*cr)*sat(.62f+.9f*fb(u*6,v*22,9.1f,s+33,3));
    const float st[3]={.36f,.42f,.50f}; for(int d_=0;d_<3;d_++)c[d_]*=1-sa*st[d_];
    for(int d_=0;d_<3;d_++)c[d_]*=1+b->scie*.10f*sc;
    float ar=fminf(d1,d2),cl=(1-ss(.0006f,.0045f,ar))*us; const float cc[3]={226,196,152}; for(int d_=0;d_<3;d_++)c[d_]=mixf(c[d_],mixf(c[d_]*1.10f,cc[d_],.45f)*(1-.1f*b->gris),cl*.55f*(1-b->vernis)+eclat*.6f);
    // Pied des patins : terre séchée. Ciment : voile clair et quelques éclaboussures.
    if(b->boue>0&&axe!=0){float q=(v+hv)/(2*hv),bo=b->boue*sat(1.15f-q*2.1f+.7f*fb(u*11,v*24,2.2f,s+34,3))*sat(.75f+.6f*g2); const float bt[3]={128,104,78}; for(int d_=0;d_<3;d_++)c[d_]=mixf(c[d_],bt[d_]*(1+.10f*g2+.08f*gn(u*300,v*300,1,s+35)),bo*.86f); H=mixf(H,H*.4f+.12f,bo*.7f);}
    if(b->ciment>0){float q=fb(u*5.2f,v*8,6.1f,s+36,3)+.35f*fb(u*40,v*52,1.1f,s+37,2),vo=ss(.10f,.62f,q)*b->ciment*.62f; float sp=0; for(int o_=0;o_<2;o_++){ float ec=o_?46.f:150.f,qx=u*ec+3*o_,qy=v*ec; int gx=(int)floorf(qx),gy=(int)floorf(qy); float zone=sat(.25f+1.5f*gn(u*4.3f,v*7,3.3f+o_,s+43)); for(int a=-1;a<2;a++)for(int o=-1;o<2;o++){float hz=hf(gx+a,gy+o,5+o_,s+38); if(hz>b->ciment*(o_?.07f:.20f)*zone)continue; float ox=gx+a+hf(gx+a,gy+o,6,s+38),oy=gy+o+hf(gx+a,gy+o,7,s+38),rr=.05f+(o_?.30f:.26f)*powf(hf(gx+a,gy+o,8+o_,s+38),2.2f),ax=qx-ox,ay=qy-oy,an_=atan2f(ay,ax),dd=sqrtf(ax*ax*.72f+ay*ay)*(1+.28f*gn(cosf(an_)*1.6f+gx,sinf(an_)*1.6f+gy,o_,s+44)); sp=fmaxf(sp,(1-ss(rr*.7f,rr,dd))*(.55f+.45f*hf(gx+a,gy+o,9,s+38)));} }
      float to=fmaxf(vo,sp*.88f); const float ct[3]={186,181,170}; for(int d_=0;d_<3;d_++)c[d_]=mixf(c[d_],ct[d_]*(1+.05f*g2),to); H+=.10f*sp+.05f*vo; }
    for(int d_=0;d_<3;d_++)c[d_]*=1-.80f*fe;
    // Clous : tête ronde un peu enfoncée, coulure de rouille dans le sens du fil.
    if(axe==0)for(int k=0;k<b->ncl;k++){const float*K=b->K[k]; float dx=u-K[0],dy=v-K[1],dd=sqrtf(dx*dx+dy*dy); if(fabsf(dx)>.07f||fabsf(dy)>.03f)continue; float ro=expf(-(dx*dx/(.016f*.016f)+dy*dy/(.0042f*.0042f))*(1.f+.5f*gn(u*60,v*400,k,s+39)))*K[2]; const float rt[3]={.20f,.42f,.58f}; for(int d_=0;d_<3;d_++)c[d_]*=1-ro*rt[d_];
      float R=b->tete,te=1-ss(R*.95f,R*1.08f,dd),bo=(1-ss(R*1.04f,R*1.5f,dd))*(1-te); const float n0[3]={112,96,84},n1[3]={176,180,182}; float q=gn(u*900,v*900,k,s+42); for(int d_=0;d_<3;d_++)c[d_]=mixf(c[d_]*(1-.55f*bo),mixf(n0[d_]*(1+.22f*q)*(1-.25f*K[2]*(d_==2)),n1[d_]*(1+.05f*q),b->zinc),te);
      float cl0=-.30f-.12f*(dd/.004f)*(dd/.004f)+.05f*q,cl1=.35f+1.5f*sqrtf(fmaxf(0,1-(dd/R)*(dd/R)))+.02f*q; H=mixf(H-.55f*bo*(1-b->zinc),mixf(cl0,cl1,b->zinc),te); }
    A[0]+=c[0];A[1]+=c[1];A[2]+=c[2];A[3]+=H; }
   float*o=out+4*((size_t)j*w+i); for(int d=0;d<4;d++)o[d]=A[d]/(M*M); }
}
