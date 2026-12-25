'use strict';
/* Ultra arcane rain: behind the rain stand buildings of black stone slabs, one for every view. js/look.js calls male(t) for every frame of this look.
   Slabs        Every building is made of the same N slabs {place, half sizes, turn}. Change the view and each slab flies to its place in the next building. BAU[name] says where slab i stands at the time t,
                so most buildings also move by themselves: the hypercube turns through the fourth dimension, the dial shows the time, the field swings as a standing wave.
   Light        One light from the side, one in the heart of the building, fog. The brightness of a face becomes the size of its dots, as in a printed picture (raster()). Nothing is gray, black stays black.
                Faces are drawn from far to near, so what stands in front covers what is behind.
   Camera       Follows what you do, gently: the turn, tilt and zoom of the battlefield map and of the Mission Board, elsewhere the pointer and how far the page is scrolled.
   Answers      Slabs near the pointer light up. Every change of the plan sends a wave out from where you clicked, a finished step a strong one, undo sends it back inwards. The share of finished steps stands
                as light in the building. An area you highlight glows in its color, alarms glow red. The heart beats while a timer runs. Typing and open sheets calm everything down.
   Ultra.bau()  new size or new look      Ultra.male(t)  one frame, t in seconds      Ultra.ruhe()  one still picture, without motion      Ultra.rand  upper edge of the building, there signs of the rain break
   Ultra.welle(x,y,s,um)  a wave of the strength s from a place on the screen, um: inwards      Ultra.stand()  what is drawn, for tests */
const Ultra=(()=>{
const M=Mathe,TAU=M.TAU,PI=Math.PI,{clamp,mix,weich}=M,{sin,cos,abs,sqrt,hypot,floor,min,max,exp,atan2}=Math,$=s=>document.querySelector(s);
const bild=$('#ultra'),g=bild.getContext('2d'),R=document.documentElement,jetzt=()=>performance.now()*.001;
const an=()=>R.dataset.mv==='an'&&!Look.spar,dabei=()=>!!Look.ultra;
let B=0,H=0,D=1,N=0,klein=false,zeit=0,letzt=null,dauer=0,fertig=false;

/* ==================== Slabs ====================
   Z where a slab belongs now, Q where it was when the building changed, P what is drawn. Ten numbers each: x y z, half sizes a b c, turn as a quaternion. */
const MAX=420,F32=n=>new Float32Array(n),Z=F32(MAX*10),Q=F32(MAX*10),Pn=F32(MAX*10),Ez=F32(MAX),El=F32(MAX),Eq=F32(MAX),Hz=F32(MAX),Sx=F32(MAX),Sy=F32(MAX),Sd=F32(MAX+480),Rang=F32(MAX),Zufall=F32(MAX*3),Gr=new Int8Array(MAX),Art=new Uint8Array(MAX);
{const r=M.rng(73);for(let i=0;i<MAX*3;i++)Zufall[i]=r()}
/* What a building uses to place slab number I */
let I=0;
const ort=(x,y,z,a,b,c)=>{const k=I*10;Z[k]=x;Z[k+1]=y;Z[k+2]=z;Z[k+3]=a;Z[k+4]=b;Z[k+5]=c},quat=(x,y,z,w)=>{const k=I*10+6;Z[k]=x;Z[k+1]=y;Z[k+2]=z;Z[k+3]=w};
/* Turn around y, then x, then z */
const dreh=(y,x=0,z=0)=>{const a=sin(y/2),b=cos(y/2),c=sin(x/2),d=cos(x/2),e=sin(z/2),f=cos(z/2),X=b*c,Y=a*d,U=-a*c,W=b*d;quat(X*f+Y*e,Y*f-X*e,U*f+W*e,W*f-U*e)};
/* The long axis (local y) along a direction, then turned around it by w */
const richt=(x,y,z,w=0)=>{const l=hypot(x,y,z)||1;x/=l;y/=l;z/=l;let a,b,c,d;if(y<-.9999){a=1;b=c=d=0}else{a=z;b=0;c=-x;d=1+y;const m=hypot(a,c,d);a/=m;c/=m;d/=m}const s=sin(w/2),t=cos(w/2);quat(a*t-c*s,d*s+b*t,c*t+a*s,d*t-b*s)};
/* Light of its own, group (one of six, for the areas), place in the order in which finished work fills the building, kind: 1 windows, 2 sign */
const sei=(e,gr,rang,art=0)=>{Ez[I]=e;Gr[I]=gr;Rang[I]=rang;Art[I]=art},zf=k=>Zufall[I*3+k];

/* ==================== Buildings ====================
   {kam: camera {yaw, pitch, d distance, x y z what it looks at, ox oy where that lies on the screen (0 to 1), f focal length}, herz: [x,y,z,strength] light in the heart, nebel: how far one can see,
    vor(t,n) before the slabs, platte(i,n,t) one slab, ringe: circles of light [x,y,z,radius,tilt x,tilt z,strength,ticks]} */
const uhr=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600};
const BAU={
/* Battlefield: a gate of two rings behind the eye and a city of six quarters, one for each area. The taller a quarter, the more hours are open there. */
tor:{kam:{yaw:0,pitch:.05,d:25,x:0,y:5.2,z:0,ox:.5,oy:.27,f:1},herz:[0,7,-3,1.75],nebel:40,mond:[0,7.5,30,9.5],
 vor(){const h=Feld.hoch;for(let k=0;k<6;k++)h[k]+=((Feld.soll[k]||.5)-h[k])*.04},
 platte(i,n,t){const a=floor(n*.2),b=floor(n*.13);
  if(i<a){const w=TAU*i/a+t*.012,l=i%6===0?1.5:i%2?.62:.95,r=10.6+l;ort(r*cos(w),8+r*sin(w),4,.32,l,.5+.25*(i%3));dreh(0,0,w-PI/2);sei(i%6===0?.12:0,i%6,.55+.45*i/a,i%6===0?2:0);return}
  if(i<a+b){const k=i-a,w=TAU*k/b-t*.03,r=14.4,x=r*cos(w),y=r*sin(w),ne=.42;ort(x,8+y*cos(ne),4+y*sin(ne),.2,.34+.3*(k%4===0),.2);dreh(0,ne,w-PI/2);sei(.04,k%6,.5);return}
  const k=i-a-b,m=n-a-b,v=k%6,j=floor(k/6),q=ceilDiv(m,6),h0=Feld.hoch[v],mitte=1-abs(zf(1)-.5)*1.5,w=(v-2.5)*.52+(v<3?-.14:.14)+(zf(1)-.5)*.56,r=12.5+13*zf(0),x=r*sin(w)*1.12,z=r*cos(w)-2.5,h=(1.1+6.6*zf(2)**2*mitte)*(.42+h0*1.15)*weich(((C?punkt(x,0,z)[2]:30)-10)/7);
  /* six quarters on a wide arc, so that every turn of the map brings another one to the front. A tower that would come too close to the eye sinks into the ground */ort(x,h-2.4,z,.42+.85*zf(0)*zf(2)+.2*zf(0),h,.5+.7*zf(1));dreh(w+(zf(2)-.5)*.4);sei(0,v,j/q*.5,h>2.2?zf(0)<.24?2:1:0)},
 ringe:[[0,8,4,9.9,0,0,.7,72],[0,8,4,13.1,0,0,.4,0],[0,8,4,14.4,.42,0,.5,24],[0,8,4,18.5,.5,.35,.3,36],[0,-2.4,6,16,PI/2,0,.35,48],[0,-2.4,6,24,PI/2,0,.25,0]]},
/* Mission Board: a hypercube. Its 32 edges are rows of slabs, its 16 corners cubes. Turn the board and it turns inside out through the fourth dimension. */
wuerfel:{kam:{yaw:.42,pitch:.2,d:21,x:0,y:0,z:0,ox:.5,oy:.5,f:1.05},herz:[0,0,0,1.35],nebel:30,
 vor(t){const a=t*.05+Kam.yaw*1.1,b=t*.031+Kam.pitch*1.3+.5,c=Zu.probe*.55,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);ECKEN.forEach((e,i)=>{let[x,y,z,w]=e;[x,w]=[x*ca-w*sa,x*sa+w*ca];[y,w]=[y*cb-w*sb,y*sb+w*cb];[z,w]=[z*cos(c)-w*sin(c),z*sin(c)+w*cos(c)];const s=11.5/(2.75-w);E3[i][0]=x*s;E3[i][1]=y*s;E3[i][2]=z*s;E3[i][3]=s})},
 platte(i,n,t){if(i<16){const e=E3[i],s=.09*e[3];ort(e[0],e[1],e[2],s,s,s);dreh(t*.1+i,t*.07);sei(.3,i%6,.9+i*.006,0);return}
  const r=floor((n-16)*.8),k=i-16;if(k<r){const m=max(1,r/32),j=floor(k/m)%32,u=((k-j*m)+.5)/m,[p,q]=KANTEN[j],a=E3[p],b=E3[q],s=mix(a[3],b[3],u),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hypot(dx,dy,dz),v=.09+.86*clamp(u);ort(a[0]+dx*v,a[1]+dy*v,a[2]+dz*v,.062*s,l/m*.36,.062*s);richt(dx,dy,dz,u*2+t*.05);sei(0,j%6,j/32,0);return}
  /* The rest circles around it, on two rings */const o=k-r,l=n-16-r,ring=o%2,w=TAU*o/l+t*(ring?-.035:.027),R0=ring?17:13.4,ne=ring?.3:-.5,x=R0*cos(w),z=R0*sin(w),h=o%8<2?1.15:.3+.35*zf(0);ort(x,z*sin(ne)*.6,z*cos(ne),.2+.2*zf(1),h,.16);dreh(-w+PI/2,0,ne*.5);sei(o%8<2?.08:0,o%6,.4+.5*o/l,o%8<2?2:0)},
 ringe:[[0,0,0,13.4,PI/2-.32,0,.55,60],[0,0,0,17,PI/2+.2,0,.45,0],[0,0,0,19.5,PI/2,.2,.35,90],[0,0,0,9.8,0,0,.3,0]]},
/* Today: a sundial. Twelve tall stones for the hours, sixty small ones for the minutes, the one of this second lights up. */
uhr:{kam:{yaw:.35,pitch:.5,d:22,x:0,y:.4,z:0,ox:.5,oy:.52,f:1},herz:[0,2.2,0,1.2],nebel:32,
 vor(){this.h=uhr()},
 platte(i,n,t){const h=this.h;if(i<12){const w=TAU*i/12-PI/2,nah=1-min(1,abs(((h%12)-i+18)%12-6));ort(8.2*cos(w),2.3+nah*.5,-8.2*sin(w),.75,2.9+nah*.5,.42);dreh(w-PI/2);sei(.05+.5*nah,i%6,i/12,2);return}
  if(i<72){const k=i-12,w=TAU*k/60-PI/2,s=(h*3600)%60,d=abs(((k-s)%60+90)%60-30),l=max(0,1-d/2.2),m=(h*60)%60;ort(10.7*cos(w),.1+l*.35,-10.7*sin(w),.18,k%5?.45:.8,.3);dreh(w-PI/2);sei(l*.8+(k<=m?.12:0),k%6,k/60,0);return}
  if(i===72){ort(0,1.5,0,.5,4.6,.5);dreh(-TAU*h/12,.5);sei(.35,0,.99,2);return}
  const k=i-73,m=n-73,s=k%4,j=floor(k/4),q=ceilDiv(m,4),w=TAU*(j+s*.5)/q+t*.006*(s%2?1:-1),r=[3.1,5.3,13.4,16.2][s],b=PI*r/q*.86;ort(r*cos(w),[-.6,-1,-1.6,-2.4-1.2*zf(0)][s],-r*sin(w),b,.36+.25*s,[.85,.8,1,.9][s]);dreh(w-PI/2);sei(0,j%6,.2+.6*j/q,s===3&&zf(1)<.2?2:0)},
 ringe:[[0,-.3,0,7,PI/2,0,.5,12],[0,-.3,0,9.7,PI/2,0,.4,60],[0,-.3,0,12.1,PI/2,0,.3,0],[0,2,0,14,PI/2-.41,0,.4,24]]},
/* Plan: two stairs around one axis, without beginning or end. Scrolling climbs them. */
treppe:{kam:{yaw:.2,pitch:.18,d:19,x:0,y:0,z:0,ox:.5,oy:.5,f:1},herz:[0,-3,0,1.25],nebel:27,
 platte(i,n,t){const s=i%2,j=floor(i/2),m=ceilDiv(n,2),p=((j+Kam.weg*26+t*.22)%m+m)%m,u=p/m-.5,w=j*.262+s*PI,y=u*m*.215,r=5.6+1.5*sin(u*5)**2;ort(r*cos(w),y,r*sin(w),2.35,.1,.62);dreh(-w);sei(j%8===0?.13:0,j%6,p/m,0);if(j%8===0){const k=I*10;Z[k+3]=.3;Z[k+4]=1.5;Z[k+5]=.46;Z[k]*=1.45;Z[k+2]*=1.45;Art[I]=2}},
 ringe:[[0,0,0,3.1,PI/2,0,.4,24],[0,5,0,8.6,PI/2+.08,0,.3,48],[0,-5,0,8.6,PI/2-.08,0,.3,48],[0,0,0,12,.2,.4,.3,0]]},
/* Min-Max: two pyramids, tip to tip. Slabs sink through the waist from the upper to the lower one. */
waage:{kam:{yaw:.5,pitch:.12,d:21,x:0,y:0,z:0,ox:.5,oy:.5,f:1},herz:[0,0,0,1.5],nebel:30,
 platte(i,n,t){const f=floor(n*.1);if(i<f){const u=(i/f+t*.05)%1,y=6.5-13*u,r=.25+abs(y)*.28,w=i*2.4+t*.4;ort(r*cos(w),y,r*sin(w),.16,.34,.16);dreh(w,t*.6+i);sei(.42,i%6,1,0);return}
  let k=i-f,m=n-f,oben=k%2,j=floor(k/2),q=ceilDiv(m,2),L=0,vor=0;const LA=8;/* layer L has 4·(L+1) slabs on its four sides */for(let s=0;s<LA;s++){const c=round(q*(s+1)/36);if(j<vor+c||s===LA-1){L=s;j-=vor;q=max(1,c);break}vor+=c}
  const r=.75+L*.82,y=(oben?1:-1)*(.7+L*.92),e=(j+.5)/q*4,s=floor(e)%4,v=(e-floor(e))*2-1,b=r*4/q,dre=(oben?1:-1)*t*.02+Kam.weg*.6,x0=v*r,z0=r,w=s*PI/2+dre;ort(x0*cos(w)+z0*sin(w),y,-x0*sin(w)+z0*cos(w),b*.92,.4,.3+.05*L);dreh(w);sei(0,(L+s)%6,oben?.5+L/16:.5-L/16,L>5&&j%5===2?2:0)},
 ringe:[[0,0,0,2.2,PI/2,0,.7,36],[0,0,0,5,PI/2,0,.4,0],[0,0,0,11,PI/2,.12,.35,72],[0,0,0,11,.3,0,.25,0]]},
/* Forecast: one gate, then five roads of gates that part further and further. */
faecher:{kam:{yaw:.1,pitch:.34,d:19,x:0,y:1,z:9,ox:.5,oy:.5,f:1.05},herz:[0,5,20,1.9],nebel:46,
 platte(i,n,t){const k=floor(i/3),teil=i%3,m=floor(n/3),bahn=k%5,j=floor(k/5),q=ceilDiv(m,5),u=((j+t*.05-Kam.weg*3)%q+q)%q/q,z=-4+u*44,sp=(bahn-2)*(.3+u*u*8+u*4.5),hx=(bahn-2)*(4.5+16*u)/44,w=atan2(hx,1)*.8,wl=.35*sin(t*.35+u*7+bahn*1.4)*u,br=1.1-.2*u,h=1.75+wl+(bahn===2?.5:0),cw=cos(w),sw=sin(w);
  if(teil<2){const s=teil?1:-1;ort(sp+s*br*cw,h-1.2,z-s*br*sw,.2,h,.2);dreh(w);sei(0,(bahn+j)%6,1-u,teil===0&&j%3===0?2:0)}else{ort(sp,h*2-1.05,z,br+.34,.17,.2);dreh(w);sei(.05,(bahn+j)%6,1-u,0)}if(k>=m){ort(sp,-1.3,z,.1,.1,.1)}},
 ringe:[[0,-1.2,-4,2.4,PI/2,0,.6,24],[0,-1.2,-4,14,PI/2,0,.4,72],[0,-1.2,-4,30,PI/2,0,.35,90],[0,-1.2,-4,46,PI/2,0,.3,0]]},
/* Measure: a field of pillars that swings like sand on a plate (standing waves with two whole numbers). */
klang:{kam:{yaw:.6,pitch:.52,d:23,x:0,y:-.4,z:0,ox:.5,oy:.52,f:1},herz:[0,3.5,0,1.15],nebel:33,
 vor(t){const p=t*.03,k=floor(p),f=weich((p-k-.6)/.4),L=[[1,3],[2,4],[3,5],[1,4],[2,5]],a=L[k%5],b=L[(k+1)%5];this.m=mix(a[0],b[0],f);this.n=mix(a[1],b[1],f)},
 platte(i,n,t){const s=floor(sqrt(n)),x=i%s,z=min(s,floor(i/s)),u=(x+.5)/s*2-1,v=(z+.5)/s*2-1,A=cos(this.n*PI*u/2)*cos(this.m*PI*v/2)-cos(this.m*PI*u/2)*cos(this.n*PI*v/2),h=A*cos(t*.8)*1.15+Kam.weg*.8*sin(u*3+v*2),b=9.4/s;ort(u*9.8,h-.2,v*9.8,b*.74,1.1,b*.74);dreh(0);sei(max(0,abs(A)-1.1)*.25*abs(cos(t*.8)),(x+z)%6,(x+z)/(2*s),(x*7+z*3)%23===0?2:0);if(z>=s)ort(u*9.8,-3,v*9.8,.01,.01,.01)},
 ringe:[[0,-2.6,0,14.4,PI/2,0,.4,72],[0,-2.6,0,17,PI/2,0,.25,0],[0,4.4,0,6,PI/2,.1,.35,24]]},
/* Review: a tower with a road that winds up around it. Its turns are the weeks behind you. */
turm:{kam:{yaw:.3,pitch:.2,d:23,x:0,y:1.2,z:0,ox:.5,oy:.54,f:1},herz:[0,8,0,1.4],nebel:32,
 platte(i,n,t){const u=i/n,w=u*TAU*7.5-t*.03-Kam.weg*1.4,r=7.6*(1-u)**.82+.9,y=-5.6+13.2*u,b=TAU*7.5*r/n*.62;ort(r*cos(w),y,r*sin(w),b,1.02-.3*u,.75-.3*u);dreh(-w+PI/2,0,-.03);sei(0,i%6,u,i%13===0?2:i%3===0?1:0)},
 ringe:[[0,8.6,0,1.7,PI/2,0,.7,12],[0,8.6,0,3.2,PI/2+.3,.2,.4,24],[0,-6.4,0,11,PI/2,0,.4,60],[0,-6.4,0,14.5,PI/2,0,.25,0]]},
/* AI: rods around a core. How long each one is follows a noise that never repeats. */
stern:{kam:{yaw:.2,pitch:.1,d:21,x:0,y:0,z:0,ox:.5,oy:.5,f:1},herz:[0,0,0,1.7],nebel:28,
 platte(i,n,t){const y=1-2*(i+.5)/n,r=sqrt(1-y*y),w=i*M.GOLD+t*.04,x=r*cos(w),z=r*sin(w),l=.5+1.9*M.rauschen(x*2.1+t*.13+9,y*2.1+z*1.7)**1.6*(1+.5*Zu.denkt),R0=4.3+l;ort(x*R0,y*R0,z*R0,.17,l,.17);richt(x,y,z);sei(.03+.12*(l>1.5),i%6,i/n,0);if(i%29===0){const v=TAU*i/n-t*.05;ort(10.2*cos(v),10.2*sin(v)*sin(.35),10.2*sin(v)*cos(.35),.75,.75,.14);dreh(-v+PI/2);Art[I]=2}},
 ringe:[[0,0,0,8.6,PI/2-.3,0,.6,60],[0,0,0,10.2,.4,.3,.4,0],[0,0,0,12.6,PI/2+.5,.2,.35,36],[0,0,0,3.9,0,0,.4,0]]},
/* Everything else: the nave of a cathedral. Scrolling walks along it. */
schiff:{kam:{yaw:0,pitch:.03,d:9,x:0,y:3,z:0,ox:.5,oy:.5,f:.85},herz:[0,5,26,1.7],nebel:34,
 platte(i,n,t){const m=14,j=floor(i/m),q=ceilDiv(n,m),u=((j-Kam.weg*4-t*.03)%q+q)%q,z=-5+u*3.6,k=i%m,s=k%2?1:-1,e=floor(k/2),b=4.4;
  if(e<2){ort(s*(b+e*2.6),1.1-e*.9,z+e*1.8,.42-.08*e,3.6-e*.9,.42);dreh(0);sei(0,(j+e)%6,1-u/q,e===0&&j%2===0?2:0);return}
  /* Pointed arch: each half is part of a circle around the foot of the other side */const v=(e-1.5)/5.5,w=v*1.02,R0=b*1.72,x=s*(b-R0+R0*cos(w)),y=4.6+R0*sin(w)*.82;ort(x,y,z,.3,.74,.3);dreh(0,0,s*w*.95);sei(.02,(j+e)%6,1-u/q,0)},
 ringe:[[0,6,30,3.2,0,0,.8,36],[0,6,30,4.6,0,0,.5,12],[0,6,30,6.4,0,0,.35,72]]}
};
const ceilDiv=(a,b)=>max(1,Math.ceil(a/b)),round=Math.round;
const ECKEN=Array.from({length:16},(_,i)=>[0,1,2,3].map(b=>i>>b&1?1:-1)),E3=ECKEN.map(()=>[0,0,0,1]),KANTEN=[];for(let i=0;i<16;i++)for(let b=0;b<4;b++)if(!(i>>b&1))KANTEN.push([i,i|1<<b]);
/* Which building belongs to which section, and to which lens */
const ZU={schlachtfeld:'tor',missionen:'wuerfel',heute:'uhr',plan:'treppe',minmax:'waage',strategie:'faecher',messen:'klang',rueck:'turm',ki:'stern'},LINSE={chronik:'turm',bruch:'waage',wasser:'klang',visier:'stern',gefuege:'wuerfel'};

/* ==================== What is going on ==================== */
const Feld={hoch:F32(6).fill(.5),soll:[]},Zu={name:'',alt:'',seit:-9,kam:null,anteil:0,teil:0,ruhe:0,puls:0,laeuft:false,probe:0,denkt:0,rot:0,flaeche:-1,glut:0,tipp:-99};
let Wellen=[],Ze={x:.5,y:.5,da:0,px:-999,py:-999},Kl={x:-1,y:-1,t:-9};
const offen=()=>typeof Linsen!=='undefined'&&Linsen.offen?.id,welche=()=>{const v=P.S.v;if(document.body.classList.contains('atWar'))return LINSE[offen()]||'tor';return ZU[P.VIEW[v]?.gr]||ZU[v]||'schiff'};
/* About four times a second, and whenever something changes */
let gelesen=-9,revL=-1;
function lies(){gelesen=zeit;const n=welche();if(n!==Zu.name)wechsle(n);
 if(revL!==P.rev&&P.loaded){revL=P.rev;const L=P.steps();Zu.teil=L.length?L.filter(x=>x.st==='fertig').length/L.length:0;const o=P.open?.()||[],s=P.BEREICHE.slice(0,6).map(b=>o.reduce((a,x)=>P.area(x)===b?a+(+x.h||1):a,0)),m=max(1,...s);Feld.soll=s.map(v=>.12+.88*sqrt(v/m))}
 Zu.laeuft=!!P.rec?.('o/lauf')?.l||!!P.rec?.('o/lauf')?.id;Zu.offen=document.querySelectorAll('dialog[open]').length>0;
 const th=typeof Regen!=='undefined'?Regen.marke?.th:null,x=th&&P.it(th.id),b=th?x?P.area(x):P.BEREICHE.includes(th.id)?th.id:null:null;let fl=b?P.BEREICHE.indexOf(b)%6:-1;
 if(fl<0&&n==='tor'&&typeof Karte!=='undefined'&&Karte.zustand){const r=Karte.zustand().reihe;if(r>=0)fl=r%6}Zu.flaeche=fl;
 Zu.alarm=n==='tor'&&typeof Karte!=='undefined'&&/enemy|danger/.test(Karte.zustand?.().modus||'')?1:0;Zu.warKI=!!$('.ki-ein.laeuft');
 /* The middle of the eye or of the hologram is the middle of the building */const e=offen()?$('#linse'):n==='tor'?$('#orbit'):P.S.v==='missionen'?$('#mbHolo'):null,q=e?.getBoundingClientRect(),k=P.mod.board?.kamera;Zu.anker=q?.width>100?n==='tor'?[q.x+q.width/2,q.y+q.height*.52+scrollY]:[q.x+(k?.ox||q.width/2),q.y+(k?.oy||q.height/2)+scrollY]:null}
function wechsle(n){for(let i=0;i<N*10;i++)Q[i]=Pn[i];for(let i=0;i<N;i++)Eq[i]=El[i];Zu.kamAlt=Zu.name?{...Kam.g}:null;Zu.alt=Zu.name||'·';Zu.name=n;Zu.seit=zeit}
const welle=(x,y,s=.5,um=false)=>{if(!dabei())return;Wellen.push({x,y,s,um,t:zeit});if(Wellen.length>6)Wellen.shift()};

/* ==================== Camera ==================== */
const Kam={yaw:0,pitch:0,zoom:1,sx:0,sy:0,weg:0,g:null};
function kamera(dt){const b=BAU[Zu.name].kam,u=Zu.alt?weich((zeit-Zu.seit)/1.9):1,a=Zu.kamAlt;let yaw=0,pitch=0,zoom=1,sx=0,sy=0,schnell=2.6;
 if(Zu.name==='wuerfel'&&P.S.v==='missionen'){const k=P.mod.board?.kamera;if(k){yaw=-k.gier*.8;pitch=k.nick*.7;zoom=k.zoom**.45;schnell=7}}
 else if(document.body.classList.contains('atWar')&&Karte.mass){const m=Karte.mass;yaw=-(m.yaw-m.y0)*.62;pitch=(m.pitch-m.p0)*.34;zoom=m.zoom**.6;sx=(Karte.k?.x||0)*.5;sy=(Karte.k?.y||0)*.35;schnell=7}
 else{const h=max(1,document.documentElement.scrollHeight-H);Kam.wegSoll=scrollY/max(900,h)*min(3,h/900)}
 if(!document.body.classList.contains('atWar')&&P.S.v!=='missionen'||Ze.da){yaw+=(Ze.x-.5)*.17;pitch+=(Ze.y-.5)*.085}
 const f=dt?1-exp(-dt*schnell):1;Kam.yaw+=(yaw-Kam.yaw)*f;Kam.pitch+=(pitch-Kam.pitch)*f;Kam.zoom+=(zoom-Kam.zoom)*f;Kam.sx+=(sx-Kam.sx)*f;Kam.sy+=(sy-Kam.sy)*f;Kam.weg+=((Kam.wegSoll||0)-Kam.weg)*(dt?1-exp(-dt*4):1);
 const G=Kam.g={};for(const k in b)G[k]=a&&u<1?mix(a[k]??b[k],b[k],u):b[k];return G}

/* ==================== Dots instead of gray ====================
   raster(k): fills of the color set k (0 the look, 1 to 6 the areas, 7 alarm, 8 the cold light from the side), from almost black to full. Dots on a grid turned by 45 degrees, their area is the brightness. */
const STUFEN=15,RA=new Map();let TON=null;
const hexZ=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),misch=(a,b,t)=>{const p=hexZ(a),q=hexZ(b);return'#'+p.map((v,i)=>round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function toene(k){const F=Look.f;if(k===0)return[misch(F.kante,'#000000',.35),F.kante,F.regen,F.a,F.hell];const c=k===8?F.frei:k===7?F.rot:F.bereich[k-1]||F.a,x=/^#[\da-f]{6}$/i.test(c)?c:F.a;return[misch(x,'#000000',.72),misch(x,'#000000',.5),misch(x,'#000000',.15),x,misch(x,'#ffffff',.6)]}
function raster(k){if(RA.has(k))return RA.get(k);const T=toene(k),p=max(3,round((klein?3.6:3.9)*D)),L=[null];for(let s=1;s<=STUFEN;s++){const c=document.createElement('canvas');c.width=c.height=p*2;const q=c.getContext('2d'),u=s/STUFEN,v=u*4-.001,i=min(3,floor(v)),r=p*(.16+.52*u**.8);q.fillStyle='#000';q.fillRect(0,0,p*2,p*2);q.fillStyle=misch(T[i],T[i+1],v-i);
  for(const[x,y]of[[0,0],[p*2,0],[0,p*2],[p*2,p*2],[p,p]]){q.beginPath();q.arc(x,y,r,0,TAU);q.fill()}L.push(g.createPattern(c,'repeat'))}
 RA.set(k,{L,T});return RA.get(k)}

/* ==================== One frame ==================== */
const FL=[[0,1,2],[1,2,0],[2,0,1]],Ord=[],A=F32(9),Bo=F32(9),Bg=[];let C=null,ecken=0,flaechen=0,rand=null,klein_=null;
function schritt(){const b=BAU[Zu.name],t=zeit,u0=t-Zu.seit;b.vor?.(t,N);for(I=0;I<N;I++)b.platte(I,N,t);
 /* From the old building to the new one: every slab at its own time, on a bent way */
 for(let i=0;i<N;i++){const k=i*10,u=Zu.alt?weich((u0-(.55*i/N+.35*zufall(i,0)))/1.15):1;El[i]=mix(Eq[i],Ez[i],u);if(u>=1){for(let j=0;j<10;j++)Pn[k+j]=Z[k+j];continue}
  let s=0;for(let j=6;j<10;j++)s+=Q[k+j]*Z[k+j];s=s<0?-1:1;const bo=sin(PI*u)*1.5;for(let j=0;j<6;j++)Pn[k+j]=mix(Q[k+j],Z[k+j],u);
  let l=0;for(let j=6;j<10;j++){const v=Pn[k+j]=mix(Q[k+j],Z[k+j]*s,u);l+=v*v}l=sqrt(l)||1;for(let j=6;j<10;j++)Pn[k+j]/=l;Pn[k]+=bo*(zufall(i,1)-.5)*3;Pn[k+1]+=bo*(zufall(i,2)-.2)*2}}
const zufall=(i,k)=>Zufall[i*3+k];
/* What stays the same for the whole frame: turn of the camera, place of its middle, lights */
function stelle(dt){const G=kamera(dt),t=zeit,yaw=G.yaw+Kam.yaw+sin(t*.061)*.03,pitch=clamp(G.pitch+Kam.pitch+sin(t*.043)*.012,-.5,1.35);
 C={G,b:BAU[Zu.name],cy:cos(yaw),sy:sin(yaw),cp:cos(pitch),sp:sin(pitch),d:G.d/Kam.zoom*(1+.14*Zu.ruhe)*(B<H?1.25:1),fo:G.f*(klein&&B<H?min(H*.8,B*1.3):min(H,(B-links)*.8))*D*1.05,ox:0,oy:0,neb:1/BAU[Zu.name].nebel,herz:null,hk:0};
 const mx=Zu.anker?Zu.anker[0]:links+(B-links)*G.ox,my=Zu.anker?Zu.anker[1]-scrollY:H*(klein&&B<H&&Zu.name==='tor'?.15:G.oy);C.ox=(mx+B*Kam.sx)*D;C.oy=(my+H*Kam.sy)*D;C.herz=punkt(...C.b.herz);C.hk=C.b.herz[3]*(1-.4*Zu.ruhe)*(1+.4*Zu.puls)}
/* A point of the building as the camera sees it: right, up, away */
function punkt(x,y,z){x-=C.G.x;y-=C.G.y;z-=C.G.z;const z1=x*C.sy+z*C.cy;return[x*C.cy-z*C.sy,y*C.cp+z1*C.sp,z1*C.cp-y*C.sp+C.d]}
const dunst=z=>{const v=z-C.d*.6;return v>0?exp(-v*C.neb*1.5):1};
/* A strip of a face, from e0 to e1 along U. Relative to the middle of the slab, so that the dots move with it */
function streifen(X,Y,Z0,u,v,e0,e1,ax,ay){g.beginPath();for(let n=0;n<4;n++){const e=n===0||n===3?e0:e1,f=n<2?-1:1,s=C.fo/(Z0+A[u+2]*e+A[v+2]*f),x=C.ox+(X+A[u]*e+A[v]*f)*s-ax,y=C.oy-(Y+A[u+1]*e+A[v+1]*f)*s-ay;n?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
function platte(i,dt){const k=i*10,mx=Sx[i],my=Sy[i],t=zeit,ruhig=Zu.ruhe;
 /* pointer and waves */
 const dx0=mx-Ze.px*D,dy0=my-Ze.py*D,hs=Ze.da?exp(-(dx0*dx0+dy0*dy0)/(2*(135*D)**2)):0;Hz[i]+=(hs-Hz[i])*(dt?.13:1);let we=0;for(const w of Wellen){const a=t-w.t,r=hypot(mx-w.x*D,my-w.y*D)/(H*D),f=w.um?1.5-a*1.1:a*.85,q=(r-f)/.13;if(q>-3&&q<3)we+=w.s*exp(-q*q)*(1-a/2.4)}
 const x=Pn[k]-C.G.x,y=Pn[k+1]-C.G.y+we*.3,z=Pn[k+2]-C.G.z,qx=Pn[k+6],qy=Pn[k+7],qz=Pn[k+8],qw=Pn[k+9],S=1+.1*Hz[i]+.1*we,la=[max(1e-4,Pn[k+3]*S),max(1e-4,Pn[k+4]*(1+.06*Hz[i]+.1*we)),max(1e-4,Pn[k+5]*S)],[a,b,c]=la;
 /* The three half axes as the camera sees them */
 A[0]=(1-2*(qy*qy+qz*qz))*a;A[1]=2*(qx*qy+qz*qw)*a;A[2]=2*(qx*qz-qy*qw)*a;A[3]=2*(qx*qy-qz*qw)*b;A[4]=(1-2*(qx*qx+qz*qz))*b;A[5]=2*(qy*qz+qx*qw)*b;A[6]=2*(qx*qz+qy*qw)*c;A[7]=2*(qy*qz-qx*qw)*c;A[8]=(1-2*(qx*qx+qy*qy))*c;
 for(let j=0;j<9;j+=3){const X=A[j],Y=A[j+1],W=A[j+2],z1=X*C.sy+W*C.cy;A[j]=X*C.cy-W*C.sy;A[j+1]=Y*C.cp+z1*C.sp;A[j+2]=z1*C.cp-Y*C.sp}
 const z1=x*C.sy+z*C.cy,cx=x*C.cy-z*C.sy,cu=y*C.cp+z1*C.sp,cz=z1*C.cp-y*C.sp+C.d,nah=cz-abs(A[2])-abs(A[5])-abs(A[8]);if(nah<.6)return;
 {const s=C.fo/nah,e=(hypot(A[0],A[1])+hypot(A[3],A[4])+hypot(A[6],A[7]))*s;if(mx+e<0||mx-e>B*D||my+e<0||my-e>H*D||e<.7*D)return}
 const ne=dunst(cz),fl=Zu.fl,gl=Zu.glut,drin=fl>=0&&gl>.02&&Gr[i]===fl,satz=drin?fl+1:Zu.rot>.3&&zufall(i,2)<.34*Zu.rot?7:0,{L,T}=raster(satz),kalt=satz?L:raster(8).L,voll=Rang[i]<=Zu.anteil,
  grund=(klein?.11:.03)+El[i]*(1+.8*Zu.puls)+(voll?.07:0)+Hz[i]*.3+we*.75+(drin?.24*gl:-.02*gl)+(satz===7?.12+.08*sin(t*2.1+zufall(i,0)*6):0),ax=round(mx),ay=round(my);g.setTransform(1,0,0,1,ax,ay);let hell=0,gr=0,gu=0,gv=0,gX=0,gY=0,gZ=0,da=false;
 for(let f=0;f<3;f++){const p=FL[f][0]*3,l=la[FL[f][0]],X0=A[p],Y0=A[p+1],W0=A[p+2],to=X0*cx+Y0*cu+W0*cz;if(abs(to)<=l*l)continue;const s=to>0?-1:1,X=cx+s*X0,Y=cu+s*Y0,W=cz+s*W0,nx=s*X0/l,ny=s*Y0/l,nz=s*W0/l;let u=FL[f][1],v=FL[f][2];if(la[v]>la[u])[u,v]=[v,u];const lu=la[u],lv=la[v];u*=3;v*=3;da=true;
  const sk=C.fo/W,pu=hypot(A[u],A[u+1])*2*sk,pv=hypot(A[v],A[v+1])*2*sk,n=clamp(round(pu/(30*D)),1,klein?4:7),seite=max(0,-.62*nx+.5*ny-.42*nz)*.36;let vor=-1,ab=0,h1=0,F0=L;
  for(let j=0;j<=n;j++){let st=-1;if(j<n){const e=(j+.5)/n*2-1,dx=C.herz[0]-X-A[u]*e,dy=C.herz[1]-Y-A[u+1]*e,dz=C.herz[2]-W-A[u+2]*e,dd=dx*dx+dy*dy+dz*dz,q=max(0,(nx*dx+ny*dy+nz*dz)/sqrt(dd+.01)),warm=C.hk*(q*.95+.05)/(1+dd*.022);st=clamp(floor((grund+seite+warm)*ne*(1-.25*ruhig)*STUFEN*1.15+.35),0,STUFEN);if(!j)F0=seite>warm*1.4+.05?kalt:L;if(st>h1)h1=st}
   if(st===vor)continue;if(vor>=0){streifen(X,Y,W,u,v,ab/n*2-1,j/n*2-1,ax,ay);g.fillStyle=vor?F0[vor]:'#000';g.fill();flaechen++}vor=st;ab=j}
  if(h1>hell)hell=h1;if(pu*pv>gr){gr=pu*pv;gu=u;gv=v;gX=X;gY=Y;gZ=W}
  streifen(X,Y,W,u,v,-1,1,ax,ay);g.globalAlpha=clamp(.2+h1/STUFEN*.9+we*.4)*(.3+.7*ne);g.strokeStyle=T[min(4,2+floor(h1/STUFEN*2.7))];g.lineWidth=(klein?.7:.8)*D;g.stroke();g.globalAlpha=1}
 if(!da)return;ecken++;
 if(rand&&cz<C.d*1.5){const s=C.fo/cz,w=(abs(A[0])+abs(A[3])+abs(A[6]))*s,o=(my-(abs(A[1])+abs(A[4])+abs(A[7]))*s)/D;for(let q=max(0,floor((mx-w)/D/8)),e=min(rand.length-1,floor((mx+w)/D/8));q<=e;q++)if(rand[q]<0||o<rand[q])rand[q]=o}
 if(gr<300*D*D||ne<.12)return;const ar=Art[i];if(ar===1&&!klein)fenster(i,gX,gY,gZ,gu,gv,la[gu/3],la[gv/3],T,ne,we,ax,ay);else if(ar===2)rune(i,gX,gY,gZ,gu,gv,la[gu/3],la[gv/3],T,ne,hell,we,voll,ax,ay)}
/* Windows: small lights in rows. Now and then one goes on or off */
function fenster(i,X,Y,W,u,v,lu,lv,T,ne,we,ax,ay){const m=clamp(round(lu*2/.4),2,26),n=clamp(round(lv*2/.32),1,7),s0=max(1,C.fo/W*.052);g.beginPath();for(let a=0;a<m;a++)for(let b=0;b<n;b++){const z=M.streu(i*131+a,b*17+floor(zeit*.11+zufall(i,1)*9+a*.37+b*.71));if(z>.27+we*.4)continue;const e=(a+.5)/m*2-1,f=(b+.5)/n*2-1,s=C.fo/(W+A[u+2]*e+A[v+2]*f);g.rect(C.ox+(X+A[u]*e+A[v]*f)*s-ax-s0/2,C.oy-(Y+A[u+1]*e+A[v+1]*f)*s-ay-s0/2,s0,s0*1.5)}
 g.globalAlpha=clamp(ne*1.1);g.fillStyle=T[4];g.fill();g.globalAlpha=1}
/* A sign of the rain, cut into the largest face. It stands upright and is never mirrored */
const Str=new Map();
function rune(i,X,Y,W,u,v,lu,lv,T,ne,hell,we,voll,ax,ay){const k=(i*37+Zu.name.length*11)%Zeichen.LISTE.length;if(!Str.has(k))Str.set(k,Zeichen.striche(Zeichen.LISTE[k].d));
 /* up is the axis that stands steeper */let o=abs(A[v+1])/lv>abs(A[u+1])/lu?v:u,q=o===u?v:u,lo=o===u?lu:lv,lq=o===u?lv:lu;const r=min(lo,lq)*.074,yo=A[o+1]<0?-1:1,xq=A[q]<0?-1:1,h=lo>lq*1.6?.42*lo:0;
 g.beginPath();g.lineJoin=g.lineCap='round';for(const l of Str.get(k)){for(let j=0;j<l.length;j++){const e=xq*l[j][0]*r/lq,f=yo*(-l[j][1]*r+h)/lo,s=C.fo/(W+A[q+2]*e+A[o+2]*f),x=C.ox+(X+A[q]*e+A[o]*f)*s-ax,y=C.oy-(Y+A[q+1]*e+A[o+1]*f)*s-ay;j?g.lineTo(x,y):g.moveTo(x,y);if(l.length===1)g.lineTo(x+.01,y)}}
 const a=clamp(.35+hell/STUFEN*.7+we+(voll?.15:0))*ne,w=clamp(C.fo/W*.035,.9*D,2.6*D);g.strokeStyle='#000';g.globalAlpha=1;g.lineWidth=w*3.4;g.stroke();g.strokeStyle=T[3];g.globalAlpha=a*.35;g.lineWidth=w*2.4;g.stroke();g.strokeStyle=T[4];g.globalAlpha=a;g.lineWidth=w;g.stroke();g.globalAlpha=1}
/* Circles of light, cut into pieces so that the slabs in front of them cover them */
const TEILE=12;
function kreise(){Bg.length=0;const b=C.b,u=Zu.alt?weich((zeit-Zu.seit-1)/1.2):1;if(u<=0)return;b.ringe.forEach(([x,y,z,r,tx,tz,s,tick],j)=>{const ca=cos(tx),sa=sin(tx),cb=cos(tz),sb=sin(tz),dr=zeit*(j%2?-.03:.022),auf=u*TEILE,P0=(w,r)=>{const p=r*cos(w),q=r*sin(w),y1=q*ca,z1=q*sa;return punkt(x+p*cb-y1*sb,y+p*sb+y1*cb,z+z1)};
  for(let n=0;n<TEILE&&n<auf;n++){const L=[],st=klein?4:7;let zm=0,nah=9;for(let i=0;i<=st;i++){const p=P0(TAU*(n+i/st)/TEILE+dr,r);zm+=p[2];nah=min(nah,p[2]);const s0=C.fo/p[2];L.push(C.ox+p[0]*s0,C.oy-p[1]*s0)}if(nah<.8)continue;zm/=st+1;const M_=[];if(tick){const m=tick/TEILE;for(let i=0;i<m;i++){const w=TAU*(n+i/m)/TEILE+dr,p=P0(w,r),q=P0(w,r*(i%3?1.025:1.055));if(p[2]<.8||q[2]<.8)continue;const s0=C.fo/p[2],s1=C.fo/q[2];M_.push(C.ox+p[0]*s0,C.oy-p[1]*s0,C.ox+q[0]*s1,C.oy-q[1]*s1)}}
   const id=Bg.length;Bg.push({L,M:M_,a:s*dunst(zm)*(1-.4*Zu.ruhe),j});Sd[MAX+id]=zm;Ord.push(MAX+id)}})}
function bogen({L,M:m,a,j}){const T=raster(Zu.rot>.5?7:0).T;g.setTransform(1,0,0,1,0,0);g.beginPath();for(let i=0;i<L.length;i+=2)i?g.lineTo(L[i],L[i+1]):g.moveTo(L[i],L[i+1]);for(let i=0;i<m.length;i+=4){g.moveTo(m[i],m[i+1]);g.lineTo(m[i+2],m[i+3])}g.strokeStyle=T[j?3:4];g.globalAlpha=a;g.lineWidth=(j?.8:1.2)*D;g.stroke();g.globalAlpha=1}
/* Dust in the air: points that stand still in the building, so that every turn is felt */
const STAUB=F32(3*170);{const r=M.rng(911);for(let i=0;i<STAUB.length;i++)STAUB[i]=(r()-.5)*(i%3===1?22:34)}
function staub(){const n=klein?60:170,T=raster(0).T;for(let k=0;k<3;k++){g.fillStyle=T[k+2];for(let i=k;i<n;i+=3){const p=punkt(STAUB[i*3]+C.G.x,((STAUB[i*3+1]+11+zeit*.12)%22+22)%22-11+C.G.y,STAUB[i*3+2]+C.G.z);if(p[2]<1.5)continue;const s=C.fo/p[2],r=clamp(s*.02,.6*D,2.2*D);g.globalAlpha=dunst(p[2])*.8;g.fillRect(C.ox+p[0]*s-r/2,C.oy-p[1]*s-r/2,r,r)}}g.globalAlpha=1}
function zeichne(dt){stelle(dt);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,bild.width,bild.height);g.imageSmoothingEnabled=false;/* the dots lie on whole pixels, so nothing has to be smoothed */if(!rand||rand.length!==Math.ceil(B/8)+1)rand=F32(Math.ceil(B/8)+1);rand.fill(-1);ecken=flaechen=0;
 const mo=C.b.mond;if(mo){const q=punkt(mo[0],mo[1],mo[2]),s=C.fo/q[2],x=C.ox+q[0]*s,y=C.oy-q[1]*s,{L}=raster(Zu.rot>.5?7:0),u=Zu.alt?weich((zeit-Zu.seit)/1.6):1;for(let i=0;i<8;i++){g.fillStyle=L[1+i];g.beginPath();g.arc(x,y,mo[3]*s*(1-i*.11)*u,0,TAU);g.fill()}}
 staub();Ord.length=0;for(let i=0;i<N;i++){const k=i*10,p=punkt(Pn[k],Pn[k+1],Pn[k+2]);Sd[i]=p[2];if(p[2]<.6||dunst(p[2])<.02)continue;const s=C.fo/p[2];Sx[i]=C.ox+p[0]*s;Sy[i]=C.oy-p[1]*s;Ord.push(i)}kreise();
 Ord.sort((p,q)=>Sd[q]-Sd[p]);for(const n of Ord)n<MAX?platte(n,dt):bogen(Bg[n-MAX]);g.setTransform(1,0,0,1,0,0);
 /* Glow: the picture small and soft on top of itself */
 if(!klein&&stufe<1){const c=klein_||(klein_=document.createElement('canvas')),b=max(1,bild.width>>3),h=max(1,bild.height>>3);if(c.width!==b||c.height!==h){c.width=b;c.height=h}const q=c.getContext('2d');q.globalCompositeOperation='copy';q.imageSmoothingQuality='medium';q.drawImage(bild,0,0,b,h);g.globalCompositeOperation='lighter';g.globalAlpha=.5;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,0,0,bild.width,bild.height);g.globalAlpha=1;g.globalCompositeOperation='source-over'}}

let links=0;
function bau(){if(!dabei()){fertig=false;bild.width=bild.height=1;return}klein=Look.handy()||innerWidth<=760;D=min(devicePixelRatio||1,klein?1:1.5);B=innerWidth;H=innerHeight;bild.width=round(B*D);bild.height=round(H*D);links=parseFloat(getComputedStyle(document.body).paddingLeft)||0;N=min(MAX,klein?150:372);RA.clear();
 if(!fertig){for(let i=0;i<MAX;i++){const w=TAU*zufall(i,0),r=30+20*zufall(i,1),k=i*10;Pn.set([r*cos(w),(zufall(i,2)-.5)*30,r*sin(w),.01,.01,.01,0,0,0,1],k)}Zu.name=''}fertig=true;letzt=null;gelesen=-9;if(!an())ruhe()}
/* One frame at the time t in seconds */
function male(t){if(!fertig||typeof P==='undefined'||!P.S?.v)return;const a=performance.now(),dt=letzt===null?.04:clamp(t-letzt,0,.1),j=jetzt();letzt=t;const zu=(k,z,v)=>{Zu[k]+=(z-Zu[k])*(1-exp(-dt*v))};
 zu('ruhe',Zu.offen?1:j-Zu.tipp<2.5?.7:0,3);zu('anteil',Zu.teil,1.2);zu('rot',Zu.alarm||0,2);zu('probe',P.S.mbT&&Zu.name==='wuerfel'?1:0,1.6);zu('denkt',Zu.warKI?1:0,2);if(Zu.flaeche>=0)Zu.fl=Zu.flaeche;zu('glut',Zu.flaeche>=0?1:0,5);
 if(Zu.laeuft){const p=t%1.5;Zu.puls=exp(-(((p-.12)/.07)**2))+.6*exp(-(((p-.42)/.09)**2))}else zu('puls',0,4);
 zeit+=dt*(1-.7*Zu.ruhe);if(j-gelesen>.24)lies();Wellen=Wellen.filter(w=>zeit-w.t<2.4);schritt();zeichne(dt);dauer+=(performance.now()-a-dauer)*.06;
 /* Too slow for this device, by its own time or because frames come late: first without the glow, then with fewer slabs */
 takt_+=(dt*1000-takt_)*.05;if((dauer>14||takt_>62)&&stufe<4){if(++zuviel>30){stufe++;if(stufe>1)N=max(140,round(N*.78));zuviel=0;dauer=8;takt_=40}}else zuviel=max(0,zuviel-1)}
let zuviel=0,stufe=0,takt_=40;
/* Without motion: one picture, drawn anew only when the view, the size or the look changes */
function ruhe(){if(!fertig||typeof P==='undefined'||!P.S?.v)return;zeit=44;letzt=null;lies();Zu.alt='';Zu.seit=-99;Zu.anteil=Zu.teil;Zu.rot=Zu.alarm||0;Zu.ruhe=Zu.puls=Zu.glut=0;Wellen=[];Hz.fill(0);Ze.da=0;schritt();zeichne(0);gemalt=[Zu.name,B,H].join()}
let gemalt='';
/* The classes of the page (battlefield, open lens) change after the view has been drawn, so they are watched too */
const still=()=>{if(!dabei())return;gelesen=-9;if(!an()){const n=welche();if([n,B,H].join()!==gemalt)ruhe()}};P.hook('draw','',still);new MutationObserver(still).observe(document.body,{attributes:true,attributeFilter:['class']});
/* The answers to what is done */
let rueck=0;
P.hook('saved','',ops=>{const um=P.undo.length<rueck,da=jetzt()-Kl.t<1.6,voll=!um&&ops.some(([,v])=>v?.st==='fertig'&&v.d===P.today());rueck=P.undo.length;gelesen=-9;if(dabei()&&an())welle(da?Kl.x:B/2,da?Kl.y:H/2,voll?1.15:.6,um)});
{const auf={passive:true,capture:true},on=(e,f)=>addEventListener(e,f,auf);
 on('pointermove',e=>{Ze.px=e.clientX;Ze.py=e.clientY;Ze.x=e.clientX/B||.5;Ze.y=e.clientY/H||.5;Ze.da=e.pointerType==='touch'?+(e.buttons>0):1});
 on('pointerdown',e=>{Kl={x:e.clientX,y:e.clientY,t:jetzt()};if(dabei()&&an()&&e.target.closest?.('button,a,summary,[role=button],canvas'))welle(e.clientX,e.clientY,.22)});
 on('pointerup',e=>{if(e.pointerType==='touch')Ze.da=0});R.addEventListener('pointerleave',()=>{Ze.da=0});
 on('keydown',e=>{if(e.target.matches?.('textarea,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=range])'))Zu.tipp=jetzt()});
 addEventListener('resize',()=>{if(dabei()&&(innerHeight!==H||innerWidth!==B)&&(!Look.handy()||innerWidth!==B))bau()})}
return{bau,male,ruhe,welle,BAU,get rand(){return rand},get dauer(){return dauer},stand:()=>({name:Zu.name,N,ecken,flaechen,yaw:Kam.yaw,pitch:Kam.pitch,zoom:Kam.zoom,weg:Kam.weg,wellen:Wellen.length,anteil:Zu.anteil,flaeche:Zu.flaeche,rot:Zu.rot,ruhe:Zu.ruhe,puls:Zu.puls,stufe,uebergang:Zu.alt?clamp((zeit-Zu.seit)/2.1):1,dauer})}})();
