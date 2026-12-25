'use strict';
/* Mission Board: the ritual pop-up. Every word about a sign appears here and nowhere on the board, beside a turning circle that says the same in shapes.
   Small   while the pointer rests on something, next to it. Never under the pointer, never over the sign.
   Large   for the selected mission, on the side of the board where its plate is not. On the phone a sheet at the bottom that takes both.
   What the large circle shows, from the outside in: the weeks until the target date with the date and the probable end, an inscription (the name written in alchemical signs) with the omens set into it,
   one mark per step, the chance of keeping the date as a thick arc, the star of the area, the seal of the name.
   Type: one family, two sizes, wide lines. Nothing here shrinks to fit, the window grows instead.
   P.mod.boardRitual  zeig(z,x,y) small one for a hit of the board, zieh(x,y) while dragging, weg(), gross() brings the large one up to date */
{
const{h,set,$,act,it,pl,fD,AREA,S,today,addD}=P,O=P.mod.omen,V=()=>P.mod.vorhersage,{TAU,clamp,weich,mix}=Mathe,fP=O.fP,std=O.std,H0=-Math.PI/2,b=P.mod.board,C=b.C;
const tagD=n=>fD(addD(today(),n)),aufschub=m=>m.ueber||m.p!==null&&V()?.feinde(m.p)>0;

/* ==================== Words ==================== */
/* {t title, u line below, r [[name, value, red]], s [sentences], tu what you can do, kind: a sign with its own name comes first} */
const datum=m=>m.p===null?['Target date',m.soll===null?'not set':tagD(m.soll)]:['Target date',tagD(m.soll),m.ueber];
const chance=m=>m.p===null?null:['Chance of keeping it',m.ueber?'the date has passed':fP(1-m.p),aufschub(m)];
const missionR=m=>[datum(m),chance(m),m.p50!==null&&m.p50<3650&&!m.ueber&&m.soll!==null?['Probably done',tagD(m.p50),m.spaet]:null,['Steps done',`${m.d} of ${m.ges}`],['Work left',std(m.h)]].filter(Boolean);
function wort(z){const m=z.m,B=C.B;switch(z.art){
 case'mission':return{t:m.t,b:m.b,u:`${AREA[m.b]}, priority ${m.rang+1} of ${B.liste.length}`,r:missionR(m),tu:P.grob?'Tap to select, hold and drag to move':'Click to select, drag to move, double-click to dive in'};
 case'omen':case'kernomen':{const l=m?m.omen.filter(o=>o.k===z.o.k).map(o=>o.t):[z.o.t];return{t:z.o.name||O.ART[z.o.k][1],u:m?m.t:'The whole board',s:l,rot:!z.o.ruhig&&z.o.s>=2}}
 case'figur':{const n=Figuren.stufe(z.n);return{t:`Threat level ${n} of 6`,u:m.t,r:[['Piece',Figuren.ART[n-1].name.toLowerCase()],['Chance of missing the date',m.ueber?'the date has passed':fP(m.p),true]],rot:true}}
 case'kern':return{t:'The whole board',r:[['Will probably hold',B.mit?`${B.sicher} of ${B.mit}`:'no dates yet'],B.alle!==null?['Hours are enough for all at once',Math.round(B.alle*100)+'% of the runs']:null,['Open work',std(B.offenH)],['Your time',std(B.std)+' a week']].filter(Boolean)};
 case'schritt':{const k=z.k,s=k.x;return{t:s.t,u:m.t,r:[k.f?['State','done']:s.e?[k.spaet?'Overdue since':'Due',fD(s.e),k.spaet]:['Deadline','none of its own'],['Estimate',s.h?std(s.h):'missing'],k.p!==null&&!k.spaet?['Chance of missing it',fP(k.p),V()?.feinde(k.p)>0]:null].filter(Boolean),tu:k.f?'':'Drag it to another mission to move it there',rot:k.spaet}}
 case'etappe':return{t:z.e.x.t,u:`Stage of ${m.t}`,r:[['Steps',String(z.e.n)],z.e.f?['State','done']:z.e.x.e?['Until',fD(z.e.x.e)]:null].filter(Boolean)};
 case'ziel':return{t:tagD(m.soll),u:`Target date of ${m.t}`,r:m.p50!==null&&m.p50<3650?[['Half of the runs are done by',tagD(m.p50),m.spaet]]:[]};
 case'monat':return{t:z.m.t,r:[['Planned',std(z.m.h),z.m.voll],['Available',std(z.m.hat)]],s:z.m.voll?['More than you have.']:[],rot:z.m.voll};
 case'band':return{t:it(z.s.nach).t,u:`waits for ${it(z.s.von).t}`,s:z.om?[z.om.t]:[],rot:z.om?.s>=2};
 case'stoss':return{t:it(z.s.nach).t,u:`fights ${it(z.s.von).t} for the same hours`,r:[['Enough hours together',Math.round(z.s.mit)+'% of the runs',true],['Without the other',Math.round(z.s.ohne)+'%']],rot:true};
 case'spalte':return{t:b.gName(z.k),b:z.k.startsWith('a:')?z.k.slice(2):'',u:z.k.startsWith('a:')?'Area of the planner':'Your own group',tu:'Drop a mission here to move it'};
 case'ruhend':return{t:z.x0.t,u:'Parked',tu:'Drag it onto the board to resume it'};case'dock':return{t:'Parked missions',tu:'Drop a mission here to park it'};
 case'rand':return z.tag?{t:P.fDw(z.tag.d),r:[['Planned',std(z.tag.h),z.tag.h>z.tag.hat+.01],['Available',std(z.tag.hat)]]}:null}return null}
/* What the change being dragged would do */
function wortZug(zug){const x=it(zug.id),w={t:x.t,r:[],s:[]},f=b.form();if(zug.art==='schritt')w.u=zug.auf?`Move to “${it(zug.auf).t}”`:'Drop it on another mission';else if(zug.dock)w.u='Drop here to park it';else if(zug.auf)w.u=`Drop on “${it(zug.auf).t}” to link them`;
 else{const l=[];if(f!=='frei'&&zug.n)l.push(`Priority ${zug.j+1} of ${zug.n}`);if(zug.spalte&&zug.spalte!==b.gruppeVon(x))l.push(b.probe()?'categories stay as they are in a trial':'to '+b.gName(zug.spalte));if(zug.wo)l.push(`${pl(Math.abs(zug.wo),'week','weeks')} ${zug.wo>0?'later':'earlier'}`);w.u=l.join(', ')}
 if(zug.vor&&zug.bild&&zug.bild!==zug.vor){const d=zug.bild.liste.map(q=>[q,zug.vor.von.get(q.id)]).filter(([q,a])=>a&&a.p!==null&&q.p!==null).map(([q,a])=>[q,a,(a.p-q.p)*100]).filter(q=>Math.abs(q[2])>=1.5).sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).slice(0,4);for(const[q,a,e]of d)w.r.push([q.t,`${fP(1-a.p)} to ${fP(1-q.p)}`,e<0]);if(!d.length)w.s.push('Changes no chance by more than one point.')}return w}
const satz=w=>[w.t,w.u,...(w.r||[]).map(r=>r[0]+': '+r[1]),...(w.s||[])].filter(Boolean).join('. ');
/* Sign of the area in front of its name */
const bz=w=>w.b?h`<i class="mr-b" style="${P.col(w.b)}">${P.bzeichen(w.b,18)}</i>`:'';
const zeilen=w=>h`${w.r?.length?h`<dl>${w.r.map(([k,v,rot])=>h`<div><dt>${k}</dt><dd class="${rot?'late':''}">${v}</dd></div>`)}</dl>`:''}${(w.s||[]).map(s=>h`<p>${s}</p>`)}`;

/* ==================== The circle ==================== */
const pinsel=c=>{const g=c.getContext('2d'),K=Holo.kamera();return{c,g,K,st:Holo.stift(g,K)}};
/* The name in signs: the same letter is always the same sign */
const schrift=t=>{const l=C.zeichen();return[...String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')].map(q=>l[(parseInt(q,36)*7+3)%l.length])};
/* A circle that is tilted in space by phi around an axis in the picture plane */
const reif=(r,phi,ax,n=56)=>Array.from({length:n+1},(_,i)=>{const a=TAU*i/n,u=r*Math.cos(a),v=r*Math.sin(a),y=v*Math.cos(phi),z=v*Math.sin(phi),c=Math.cos(ax),s=Math.sin(ax);return[u*c-y*s,u*s+y*c,z]});
function grund(P0,gr,t){const{c,g,K,st}=P0,D=Math.min(devicePixelRatio||1,2),f=Look.f,px=Math.round(gr*D);if(c.width!==px){c.width=c.height=px;c.style.width=c.style.height=gr+'px'}K.ox=K.oy=gr/2;K.gier=.3*Math.sin(t*.47);K.nick=.24*Math.cos(t*.36);K.stell();g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,gr,gr);
 g.globalCompositeOperation='lighter';g.lineJoin='round';st.kern=f.hell;st.schein=f.a;return f}
function inschrift(st,l,r,gr,n,dreh,f,a,frei=[]){for(let i=0;i<n;i++){const w=TAU*i/n+dreh,W=((w-H0)%TAU+TAU)%TAU;if(frei.some(q=>{const d=Math.abs(q-W);return Math.min(d,TAU-d)<q.b||Math.min(d,TAU-d)<.26}))continue;st.zeichen(l[i%l.length].d,r*Math.cos(w),r*Math.sin(w),0,gr,f.a,a,1.15,.4,true,w+Math.PI/2)}}
function omenRund(st,g,f,o,x,y,r,puls){const q=C.OFARBE(o),d=st.K.p(x,y,6);g.save();g.globalCompositeOperation='source-over';g.globalAlpha=.94;g.fillStyle=f.dunkel;g.beginPath();g.arc(d[0],d[1],r*1.5*d[2],0,TAU);g.fill();g.restore();if(o.s>=2&&!o.ruhig)st.marke(x,y,6,r*1.6,4,0,q,.95*puls,1.4);else st.marke(x,y,6,r*1.35,22,0,q,.6,1);st.zeichen(O.zeichen(o.k).d,x,y,6,r*.8,q,1,1.5,1)}
/* Large circle of a mission. u: seconds since it opened */
function gross(P0,gr,m,t,u){const f=grund(P0,gr,t),{st,g}=P0,R=gr/2-7,fb=C.bF(m),q=C.M.get(m.id),o=weich(clamp(u/.9)),rot=aufschub(m),zeit=weich(clamp((u-.15)/1));
 /* Weeks until the date: up to a year, each a tick */
 const W=m.soll===null?52:clamp(Math.ceil(Math.max(m.soll,m.p50!==null&&m.p50<3650?m.p50:0)/7*1.12),8,104),win=d=>H0+TAU*clamp(d/7/W),L=[],Z=[];for(let i=0;i<W;i++){const w=H0+TAU*i/W,da=m.soll!==null&&i*7<=m.soll;(da?L:Z).push([[R*.985*Math.cos(w),R*.985*Math.sin(w),0],[R*(i%4?.955:.93)*Math.cos(w),R*(i%4?.955:.93)*Math.sin(w),0]])}
 st.ring(0,0,0,R,f.a,.85*o,1.2,.7);st.ring(0,0,0,R*.905,f.kante,.9*o,.9,0);st.viele(L.slice(0,Math.ceil(L.length*zeit)),f.hell,.85*o,1.1,.3);st.viele(Z,f.matt,.4*o,.9,0);
 if(m.soll!==null&&m.soll>=0){const w=win(m.soll);st.marke(R*.95*Math.cos(w),R*.95*Math.sin(w),4,5.4,4,0,f.gold,o,1.5,.9)}if(m.p50!==null&&m.p50<3650){const w=win(m.p50);st.marke(R*.95*Math.cos(w),R*.95*Math.sin(w),4,5,3,w,m.spaet?f.rot:f.hell,o,1.4,.35)}
 /* Two hoops turn around it like an armillary sphere */
 for(const[r3,p3,ax,fa,al]of[[.9,t*.42,.5,fb,.7],[.86,-t*.31+1.2,2.1,f.a,.55],[.82,t*.23+2.4,1.2,f.hell,.3]]){const L3=reif(R*r3,p3,ax),L4=reif(R*(r3-.035),p3,ax);st.strich(L3,fa,al*o,1.1,.6);st.viele(L3.filter((_,i)=>i%4===0).map((q,i)=>[q,L4[i*4]]),fa,al*.8*o,.9,0)}
 /* Inscription with the omens set into it */
 const om=b.zeige(m).slice(0,4),wo=om.map((_,i)=>TAU*(i+.5)/Math.max(4,om.length)*1+.0),r1=R*.795,n=26;st.ring(0,0,0,R*.69,f.kante,.9*o,.9,0);inschrift(st,schrift(m.t),r1,R*.062,n,H0+t*.055,f,.8*o,wo);
 /* Large star of the area with a small circle and a sign at each point, degrees that turn the other way */
 const S1=C.STERN(m.b),n1=S1[0]*S1[1]>40?7:Math.max(5,S1[0]),dg=[],w1=-t*.075;for(let i=0;i<72;i++){const w=TAU*i/72+w1,e=i%6?.72:.735;dg.push([[R*.7*Math.cos(w),R*.7*Math.sin(w),-6],[R*e*Math.cos(w),R*e*Math.sin(w),-6]])}st.viele(dg,f.a,.6*o,.9,0);st.stern(0,0,-10,R*.69,S1,t*.055,f.a,.42*o,1,.4);
 for(let i=0;i<n1;i++){const w=H0+TAU*i/n1+t*.055,x=R*.69*Math.cos(w),y=R*.69*Math.sin(w);st.ring(x,y,-10,R*.05,fb,.8*o,1.1,.4);st.punkt(x,y,-10,1.3,f.hell,.9*o)}
 /* Steps */
 const l=[...(q?.tf.F||[]),...(q?.tf.N||[])].slice(0,60),k=l.length,G=[],r2=R*.625;for(let i=0;i<k;i++){const w=H0+TAU*i/k-t*.045,x=r2*Math.cos(w),y=r2*Math.sin(w),s=l[i],fertig=s.tot||s.f;if(fertig)st.punkt(x,y,10,2.3,f.hell,.95*o);else if(s.spaet)st.marke(x,y,10,4.2,3,H0,f.rot,o,1.3,.4);else{st.marke(x,y,10,3.2,4,0,s.p!==null&&V()?.feinde(s.p)>0?f.rot:fb,o,1.2,s.x.st==='laeuft'?.9:.1)}G.push([x,y,10])}if(k>2)st.strich([...G,G[0]],fb,.28*o,.9,0);
 /* Chance: does not turn, so that it can be read like a clock */
 const h1=m.p===null?-1:1-m.p;if(h1>=0){st.bogen(0,0,18,R*.52,0,h1*zeit,fb,o,4,1.1);if(h1<.995)st.bogen(0,0,18,R*.52,Math.min(1,h1+.01),.995,f.rot,(rot?.95:.55)*o,rot?2:1.2,.5,rot?[3,4]:[1.5,6])}else st.ring(0,0,18,R*.52,f.matt,.7*o,1.2,.2,[2,6]);
 const s0=C.STERN(m.b);st.stern(0,0,24,R*.475,s0,t*.1,fb,.6*o,1.1,.7);st.stern(0,0,34,R*.4,s0,-t*.14+.3,f.a,.4*o,1,.4);st.ring(0,0,30,R*.3,f.kante,.9*o,.9,0);
 if(q)st.siegel(q.s,0,0,40,R*.23,f.hell,o,2.2,1.1,clamp((u-.2)/.9));om.forEach((x,i)=>{const w=H0+wo[i];omenRund(st,g,f,x,r1*Math.cos(w),r1*Math.sin(w),R*.085,x.s>=3?.7+.3*Math.sin(t*3):1)})}
/* Small circle: in its middle the sign itself */
function klein(P0,gr,z,t,u,w){const f=grund(P0,gr,t),{st,g}=P0,R=gr/2-5,m=z.m,o=weich(clamp(u/.35)),far=w.rot?f.rot:z.o?C.OFARBE(z.o):m&&m.b?C.bF(m):f.a;st.ring(0,0,0,R,far,.85*o,1.1,.6);st.ring(0,0,0,R*.71,f.kante,o,.9,0);inschrift(st,schrift(w.t),R*.855,R*.095,14,H0+t*.12,f,.85*o);st.strich(reif(R*.8,t*.7,.6),far,.4*o,1,.4);
 const mitte=(d,q=R*.4)=>st.zeichen(d,0,0,22,q,far===f.a?f.hell:far,o,1.7,1.1),q=m&&C.M.get(m.id);
 if(w.rot&&z.art!=='monat'){st.stern(0,0,8,R*.68,[3,1],t*.22,far,.6*o,1.1,.6);st.stern(0,0,12,R*.68,[3,1],-t*.22+Math.PI,far,.6*o,1.1,.6)}else st.stern(0,0,8,R*.68,m?.b?C.STERN(m.b):[8,3],t*.16,far,.5*o,1,.5);
 switch(z.art){case'omen':case'kernomen':mitte(O.zeichen(z.o.k).d);break;case'band':mitte(O.zeichen('wartet').d);break;case'stoss':mitte(O.zeichen('kollision').d);break;case'ruhend':case'dock':mitte(O.zeichen('ruhend').d);break;
  case'monat':case'rand':{const h=z.m?z.m.h:z.tag.h,hat=z.m?z.m.hat:z.tag.hat,v=hat>.1?h/hat:h>0?1.2:0;st.bogen(0,0,16,R*.57,0,clamp(v),v>1.001?f.rot:f.hell,o,3,1);st.ring(0,0,16,R*.57,f.matt,.5*o,.9,0,[2,4]);const zi=O.monat(z.m?z.m.v:z.tag.d.slice(0,7));if(zi)mitte(zi.d,R*.34);break}
  case'kern':st.koerper(0,0,10,R*.44,t*.5,C.B.alle??1,f.hell,f.rot,o,1.1);break;
  case'schritt':{const k=z.k;st.marke(0,0,16,R*.27,k.spaet?3:k.x.h?22:4,k.spaet?H0:0,k.f?f.matt:far,o,1.8,k.x.st==='laeuft'?.8:.14);if(k.p!==null&&!k.f)st.bogen(0,0,16,R*.5,0,1-k.p,far,o,3,.9);break}
  case'etappe':st.marke(0,0,16,R*.25,6,t*.3,far,o,1.8,.2);for(let i=0;i<Math.min(24,z.e.n);i++){const a=TAU*i/Math.min(24,z.e.n)-t*.1;st.punkt(R*.5*Math.cos(a),R*.5*Math.sin(a),16,1.5,f.hell,o)}break;
  case'ziel':st.stern(0,0,16,R*.42,C.STERN(m.b),-t*.2,f.gold,o,1.5,1);st.ring(0,0,16,R*.5,f.gold,o,1.3,.6);break;
  case'zug':{const zug=z.zug;if(zug.auf&&zug.art==='mission')mitte(O.zeichen('wartet').d);else if(zug.dock)mitte(O.zeichen('ruhend').d);else if(zug.n&&zug.j!==undefined){const e=R*.15,M0=Holo.maya(zug.j+1),dy=M0.h*e*.8;for(const[x,y]of M0.p)st.punkt(x*e*1.5,y*e*1.6+dy,16,e*.42,f.hell,o);st.viele(M0.b.map(([a,c,y])=>[[a*e*1.3,y*e*1.6+dy,16],[c*e*1.3,y*e*1.6+dy,16]]),f.hell,o,e*.5,.8)}else st.marke(0,0,16,R*.25,4,t,f.hell,o,1.8,.3);break}
  default:if(q)st.siegel(q.s,0,0,22,R*.34,f.hell,o,1.8,1,clamp(u/.5));else if(z.art==='spalte'){const d=w.b&&P.bereich(w.b)?.zeichen;d?mitte(d):st.marke(0,0,16,R*.25,4,0,f.hell,o,1.8,.2)}}
 if(z.art==='figur'){g.globalCompositeOperation='source-over';Figuren.male(g,Figuren.HEER[z.n]?.[0]??z.n,gr/2,gr/2+R*.3,R*.105,f,o)}}

/* ==================== The windows ==================== */
const k0=document.createElement('div');k0.className='mr mr-k';k0.hidden=true;k0.setAttribute('role','status');const kc=document.createElement('canvas'),kw=document.createElement('div');kw.className='mr-w';kc.setAttribute('aria-hidden','true');k0.append(kc,kw);
const g0=document.createElement('section');g0.className='mr mr-g';g0.hidden=true;const gc=document.createElement('canvas'),gw=document.createElement('div');gw.className='mr-w';gc.setAttribute('aria-hidden','true');g0.append(gc,gw);
const pk=pinsel(kc),pg=pinsel(gc);let kz=null,kk='',kt=0,gz=null,gk='',gt=0,lauf=null,warten=null;
const GK=()=>eng()?72:108,eng=()=>C.W<620,GG=()=>eng()?112:clamp(Math.round(C.H*.29),148,252);
function takt(){lauf=null;const ru=C.ruhig(),j=performance.now(),t=ru?9.4:j*.001;if(kz&&k0.isConnected)klein(pk,GK(),kz,t,ru?9:(j-kt)*.001,kz.w);if(gz&&!g0.hidden&&g0.isConnected){const m=C.B?.von.get(gz.m?.id);if(gz.art==='mission'&&m)gross(pg,GG(),m,t,ru?9:(j-gt)*.001);else if(gz.art!=='mission')klein(pg,GG(),gz,t,ru?9:(j-gt)*.001,gz.w)}if(!ru&&(kz||gz)&&(k0.isConnected||g0.isConnected))lauf=Look.spaeter(takt,33)}
const los=()=>{if(!lauf)lauf=Look.spaeter(takt,0)};
const rein=()=>{const e=C.leinwand.closest('.mbrett');if(e&&k0.parentNode!==e)e.append(g0,k0);return e};
/* Small one: beside the sign, on the side with more room */
function setzKlein(z,w,x,y,frei){if(!rein())return;const key=satz(w);if(key!==kk){kk=key;set(kw,h`<b>${w.t}</b>${w.u?h`<span>${bz(w)}${w.u}</span>`:''}${zeilen(w)}${w.tu?h`<small>${w.tu}</small>`:''}`);if(!kz||z.art!=='zug')kt=performance.now()}kz={...z,w};k0.classList.toggle('rot',!!w.rot);k0.hidden=false;const W=C.W,H=C.H,b0=k0.offsetWidth,h0=k0.offsetHeight,re=x+frei+b0+8<W||x<W/2,X=re?Math.min(x+frei,W-b0-8):Math.max(8,x-frei-b0),Y=clamp(y-h0/2,8,Math.max(8,H-h0-8));k0.style.translate=`${Math.round(X)}px ${Math.round(Y)}px`;los()}
function weg(){clearTimeout(warten);warten=null;if(!kz)return;kz=null;kk='';k0.hidden=true}
function zeig(z,x,y){if(!z||z.art==='rand'&&!z.tag){weg();return}const w=wort(z);if(!w){weg();return}
 if(eng()&&P.grob){blatt(z,w);return}
 /* The large one already says it */if(z.art==='mission'&&gz?.m?.id===z.m.id&&!g0.hidden){weg();return}
 const zu=()=>{warten=null;const an=z.art==='rand'?[x,y,16]:[z.x,z.y,(z.r||12)+12];setzKlein(z,w,an[0],an[1],an[2])};clearTimeout(warten);if(kz)zu();else warten=setTimeout(zu,70)}
function ziehen(zug,x,y){const w=wortZug(zug),q=C.M.get(zug.id);if(eng()&&P.grob){setzKlein({art:'zug',zug,m:q?.m},w,C.W/2-1e3,y<C.H/2?C.H:0,0);return}setzKlein({art:'zug',zug,m:q?.m},w,x,y,(q?q.r:20)+26)}
/* Large one */
const reihe=m=>{const l=b.zeige(m);return l.length?h`<ul>${l.slice(0,3).map(o=>h`<li class="${!o.ruhig&&o.s>=2?'late':''}">${b.bildZ(o.k,24)}<div><b>${o.name||O.ART[o.k][1]}</b><p>${o.t}</p></div></li>`)}</ul>${l.length>3?h`<button type="button" class="b klein" data-act="mb.logos">${l.length-3} more in Logos</button>`:''}`:''};
const inhalt=(w,m)=>h`<div class="mr-kopf"><h3>${w.t}</h3><button type="button" class="mr-x" data-act="mr.zu" data-k="mrzu" aria-label="Close"></button></div>${w.u?h`<p class="mr-u">${bz(w)}${w.u}</p>`:''}${zeilen(w)}${m?reihe(m):''}`;
function oeffne(z,w,m){if(!rein())return;const key=z.art+satz(w)+(m?m.omen.map(o=>o.k+o.t).join():'');if(key!==gk){gk=key;if(!gz||gz.m?.id!==z.m?.id||gz.art!==z.art)gt=performance.now();set(gw,inhalt(w,m))}gz={...z,w};g0.classList.toggle('rot',!!w.rot);g0.setAttribute('aria-label',w.t);if(m)g0.style.setProperty('--c',C.bF(m));const war=g0.hidden;g0.hidden=false;platz();if(eng()&&(war||oeffne.h!==g0.offsetHeight)){oeffne.h=g0.offsetHeight;b.rechne()}los()}
function blatt(z,w){z.art==='mission'?oeffne(z,w,z.m):oeffne(z,w,null)}
/* The side of the board where the plate is not. In a trial and above parked missions it steps aside. */
function platz(){if(g0.hidden||eng())return;const q=C.M.get(gz?.m?.id),p=C.platz(),li=q?C.K.p(q.zu.x,q.zu.y,0)[0]>p.l+p.w/2:false,rand=b.probe()?p.l+10:C.B.ruhend.length?62:18;g0.classList.toggle('li',li);g0.style.left=li?rand+'px':'auto';g0.style.right=li?'auto':C.W-p.l-p.w+18+'px'}
function neu(){rein();const id=b.wahl,m=id&&C.B?.von.get(id);/* with Logos open the panel beside the board already has all of it */if(!m||C.zug?.an||S.mbL){if(!g0.hidden)schliess();return}if(neu.zu===id)return;if(eng()&&P.grob&&gz&&gz.art!=='mission'&&gz.m?.id===id&&!g0.hidden)return;const z={art:'mission',m};oeffne(z,wort(z),m)}
const schliess=()=>{g0.hidden=true;gz=null;gk='';if(eng()&&!C.zug?.an)b.rechne()};
act('mr.zu',()=>{neu.zu=b.wahl;schliess();C.leinwand.focus({preventScroll:true});b.an()});
/* Thin line from the plate to the large circle, drawn by the board */
function faden(st,t){if(!gz||g0.hidden||eng()||gz.art!=='mission')return;const q=C.M.get(gz.m.id);if(!q)return;const li=g0.classList.contains('li'),G=GG(),x=li?g0.offsetLeft+g0.offsetWidth/2+G/2-4:g0.offsetLeft+g0.offsetWidth/2-G/2+4,y=g0.offsetTop+gc.offsetTop+G/2,p=C.K.zurueck(x,y,0);if(!p)return;const s=li?-1:1,r=q.r*1.52,a=[q.x+s*r,q.y,0],L=[a,[mix(a[0],p[0],.5),a[1],0],[mix(a[0],p[0],.72),p[1],0],[p[0],p[1],0]];st.strich(L,Look.f.hell,.34,1,.5);if(!C.ruhig()){const u=(t*.3)%1.4;if(u<1){const i=Math.min(2,Math.floor(u*3)),k=u*3-i;st.punkt(mix(L[i][0],L[i+1][0],k),mix(L[i][1],L[i+1][1],k),0,2,Look.f.hell,.9)}}}
P.mod.boardRitual={zeig,ziehen,weg,neu,platz,faden,wort,offen:()=>!g0.hidden,hoehe:()=>g0.hidden||!eng()||!g0.isConnected?0:g0.offsetHeight+56,/* 1 when the board should move to the right, −1 to the left */seite:()=>g0.hidden||eng()||!g0.isConnected?0:g0.classList.contains('li')?1:-1,vergiss(){neu.zu=null}};
Look.neu(()=>{if(kz||gz)los()});
}
