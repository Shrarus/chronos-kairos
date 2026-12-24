'use strict';
/* Chronicle lens: the look back as a logarithmic spiral. Today is on the outside, the past on the inside, six tracks are the six areas.
   A logarithmic spiral is self-similar: turning and enlarging at the same time gives the same spiral. So every day gets the same angle,
   and the plus key travels back in time instead of just zooming in. Nothing here changes the plan. The example lives in memory only. */
{
const{h}=P,M_=Mathe,{TAU,clamp,mix,weich,rng,hash,fbm,wilson}=M_;
let beispiel=false;
const Z=1.64; /* Wilson range: 90% */
const ART={gut:'On time',spaet:'Done late',offen:'Open past deadline',schub:'Postponed repeatedly',park:'Parked'};
const FEHL=a=>a==='spaet'||a==='offen';
const pct=v=>Math.round(v*100)+'%',tage=n=>P.pl(n,'day','days'),kurz=(s,n)=>s.length>n?s.slice(0,n-1).trimEnd()+'…':s;

/* ==================== Result per step ==================== */
function ergebnis(s,heute){
 const e={s,id:s.id,i:s.i,titel:s.titel,h:s.h,frist:s.frist,e0:s.x?.e0||'',tag:'',d:0};
 if(s.fertig&&!s.erledigt){e.art='gut';e.ut=!s.frist||s.frist>=heute?1:2;return e} /* Day unknown: 1 on time for sure, 2 cannot be told */
 if(s.fertig){e.tag=s.erledigt;e.art=!s.frist||s.erledigt<=s.frist?'gut':'spaet';if(e.art==='spaet')e.d=P.diffD(s.frist,s.erledigt);return e}
 if(s.geparkt){e.art='park';return e}
 if(s.ueber){e.art='offen';e.tag=s.frist;e.d=P.diffD(s.frist,heute);return e}
 if(s.verschoben>=2){e.art='schub';return e}
 return null}

/* ==================== Example: invented steps, in memory only ==================== */
function erfunden(heute){
 const r=rng(20260707),W=['Write draft','Agree on a date','Sort documents','Check numbers','Get feedback','Hand in version','Shorten list','Do a trial run'],L=[];let n=0;
 const neu=(i,alter,art,hh,spaet=0)=>{n++;const id='beispiel-'+n,frist=P.addD(heute,-alter),fertig=art==='gut'||art==='spaet';let erl=fertig?P.addD(frist,art==='spaet'?spaet:-Math.floor(r()*4)):'';if(erl>heute)erl=heute;
  L.push({id,x:null,i,titel:'Example '+n+': '+W[Math.floor(r()*W.length)],ziel:'',etappe:'',h:hh,min:0,rest:0,frist:art==='schub'||art==='park'?'':frist,plan:'',datum:'',fertig,erledigt:erl,geparkt:art==='park',verschoben:art==='schub'?2+Math.floor(r()*4):0,ueber:art==='offen',verpasst:false,bald:false,mehr:false,vor:r()<.4?['beispiel-'+Math.max(1,n-1)]:[],wartet:[],kosten:0,muss:false})};
 const std=()=>r()<.15?0:Math.round((.5+r()*r()*13)*2)/2;
 for(let a=2;a<405;a+=1+Math.floor(r()*4.6)){const i=Math.floor(r()*6),hh=std(),fr=P.wtag(P.addD(heute,-a))===4;if((i===3||i===4)&&a>86&&a<116)continue;
  const q=r()<.09+(fr?.3:0)+(hh>8?.18:0);neu(i,a,!q?'gut':r()<.62&&a>12?'spaet':'offen',hh,1+Math.floor(r()*9))}
 for(const[i,a,s]of[[3,112,9],[3,109,14],[4,107,0],[3,104,11],[4,102,6],[3,99,0],[4,96,8],[3,93,12],[4,91,-1]])neu(i,a,s<0?'gut':s?'spaet':'offen',std(),s);
 for(let k=0;k<9;k++)neu(Math.floor(r()*6),0,k<5?'schub':'park',std());
 return L}

/* ==================== Clusters ==================== */
/* Distance between two steps: days in the unit u, a different area counts 1.1, every doubling of the size a quarter */
const SCHWELLE=1.25;
const abstand=(p,q,u)=>Math.hypot((p.t-q.t)/u,p.i===q.i?0:1.1,p.lg==null||q.lg==null?0:(p.lg-q.lg)*.25);
/* Probability of at least k hits in n tries with share p */
const binom=(k,n,p)=>{if(k<=0)return 1;if(p<=0)return 0;if(p>=1)return 1;let l=n*Math.log(1-p),s=0;for(let j=0;j<=n;j++){if(j>=k)s+=Math.exp(l);l+=Math.log((n-j)/(j+1))+Math.log(p/(1-p))}return Math.min(1,s)};
/* Field of a group: all steps of the same areas in the same time. L is sorted by t */
const feldzahl=(L,ist,maske,t0,t1)=>{let n=0,k=0;for(let j=0;j<L.length;j++)if(L[j].t>=t0&&L[j].t<=t1&&maske>>L[j].i&1){n++;k+=ist[j]}return[k,n]};
/* Groups of the marked steps: single linkage up to the threshold, equivalent to cutting long edges in the spanning tree but fast enough for the random check */
function schnell(L,ist,u){const I=[];for(let j=0;j<L.length;j++)if(ist[j])I.push(j);const U=M_.vereinigung(I.length),w=SCHWELLE*u;
 for(let a=1;a<I.length;a++)for(let b=a-1;b>=0&&Math.abs(L[I[a]].t-L[I[b]].t)<=w;b--)if(abstand(L[I[a]],L[I[b]],u)<=SCHWELLE)U.eins(a,b);
 const G=new Map();for(let a=0;a<I.length;a++){const k=U.find(a),g=G.get(k)||{n:0,m:0,t0:1/0,t1:-1/0};const p=L[I[a]];g.n++;g.m|=1<<p.i;g.t0=Math.min(g.t0,p.t);g.t1=Math.max(g.t1,p.t);G.set(k,g)}
 return[...G.values()].filter(g=>g.n>=3)}
function haeufungen(L,welche,ext,art){
 const ist=L.map(e=>welche(e)?1:0),I=[];ist.forEach((v,j)=>v&&I.push(j));const m=I.length,n=L.length;if(m<3||n<6)return[];
 const u=Math.max(.6,Math.min(1.2*ext/m,ext/20)),E=I.map(j=>L[j]),R=M_.haeufungen(m,(a,b)=>abstand(E[a],E[b],u),3,SCHWELLE),p0=m/n;
 const G=R.gruppen.map((g,k)=>{const l=g.map(j=>E[j]).sort((a,b)=>a.t-b.t),maske=l.reduce((s,e)=>s|1<<e.i,0),t0=l[0].t,t1=l[l.length-1].t,[kk,nn]=feldzahl(L,ist,maske,t0,t1),da=new Set(g);
  return{art,l,maske,t0,t1,k:kk,n:nn,p:binom(kk,nn,p0),kanten:R.baum.filter(e=>e.d<=SCHWELLE&&da.has(e.a)&&da.has(e.b)).map(e=>[E[e.a],E[e.b]])}});
 /* Random check: the same steps, results shuffled. Only what is rarely this strong among shuffled results is unusual. */
 if(G.length&&m<n){const r=rng(4711+m*31+n),runden=199,best=[],mix_=ist.slice();
  for(let z=0;z<runden;z++){for(let j=n-1;j>0;j--){const q=Math.floor(r()*(j+1)),x=mix_[j];mix_[j]=mix_[q];mix_[q]=x}let b=1;for(const g of schnell(L,mix_,u)){const[k,nn]=feldzahl(L,mix_,g.m,g.t0,g.t1);b=Math.min(b,binom(k,nn,p0))}best.push(b)}
  for(const g of G){g.probe=(1+best.filter(b=>b<=g.p+1e-12).length)/(runden+1);g.auf=g.probe<=.05}}
 return G.sort((a,b)=>(b.auf?1:0)-(a.auf?1:0)||b.l.length-a.l.length||b.t1-a.t1)}
/* Name after the strongest areas: two at most, and only if they make up at least two thirds of the group */
function ortname(g,K){const z=K.namen.map((n,i)=>[n,g.l.filter(e=>e.i===i).length]).filter(q=>q[1]).sort((a,b)=>b[1]-a[1]);if(z.length<3)return z.map(q=>q[0]).join(' and ');return z[0][1]+z[1][1]>=g.l.length*2/3?'mostly '+z[0][0]+' and '+z[1][0]:z.length+' areas'}
function zeitname(a,b){if(a===b)return P.fD(a);if(a.slice(0,7)===b.slice(0,7)){return P.diffD(a,b)>9?P.fMon(a):P.fDk(a)+' to '+P.fD(b)}
 return P.diffD(a,b)>45?P.fMon(a)+' to '+P.fMon(b):(a.slice(0,4)===b.slice(0,4)?P.fDk(a):P.fD(a))+' to '+P.fD(b)}

/* ==================== Where it gets stuck: shares per feature ==================== */
const GR=[['up to 1 h',1],['1 to 4 h',4],['4 to 8 h',8],['over 8 h',1/0]],groesse=x=>x>0?GR.findIndex(g=>x<=g[1]):-1;
function vergleiche(L,K,lang){
 const V=[{id:'bereich',name:'Area',f:e=>e.i,t:k=>K.namen[k]},{id:'groesse',name:'Step size',f:e=>groesse(e.h),t:k=>GR[k][0]},{id:'wochentag',name:'Weekday of the deadline',f:e=>P.wtag(e.frist),t:k=>P.WTL[k]},
  {id:'monat',name:'Month of the deadline',f:e=>lang?+e.frist.slice(5,7):+e.frist.slice(0,4)*12+ +e.frist.slice(5,7)-1,t:k=>lang?P.MON[k-1]:P.MON[k%12]+' '+Math.floor(k/12)},
  {id:'schaetzung',name:'With or without an estimate',f:e=>e.h>0?0:1,t:k=>['with an estimate','without an estimate'][k]},{id:'vorgaenger',name:'With or without predecessors',f:e=>e.s.vor.length?0:1,t:k=>['with predecessors','without predecessors'][k]}];
 const mitFrist=L.filter(e=>e.frist),G=mitFrist.length,g=mitFrist.filter(e=>e.art==='gut').length;
 return V.filter(v=>v.id!=='bereich'||K.reihe<0).map(v=>{const C=new Map();for(const e of mitFrist){const k=v.f(e);if(k<0)continue;const c=C.get(k)||{k:0,n:0,l:[]};c.n++;c.k+=e.art==='gut'?1:0;c.l.push(e.id);C.set(k,c)}
  const S=[...C.entries()].sort((a,b)=>a[0]-b[0]).map(([k,c])=>{const w=wilson(c.k,c.n,Z),n=G-c.n,rk=g-c.k,x=wilson(rk,n,Z);return{...c,name:v.t(k),w,sonst:x,rn:n,deutlich:c.n>=4&&n>=4&&(w.o<x.u||w.u>x.o),ab:n?w.p-x.p:0}});
  const D=S.filter(c=>c.deutlich).sort((a,b)=>a.ab-b.ab),erst=D.find(c=>c.ab<0)||D[0]||null;return{id:'wo:'+v.id,name:v.name,s:S,deutlich:D,erst,tief:(S.some(c=>c.n>=4)?S.filter(c=>c.n>=4):S).reduce((a,c)=>!a||c.w.p<a.w.p||c.w.p===a.w.p&&c.n>a.n?c:a,null)}}).filter(v=>v.s.length>1).sort((a,b)=>(b.erst?1:0)-(a.erst?1:0))}

/* ==================== Figures: whole or broken, distinguishable without color ==================== */
/* Corners = size of the step: 3 up to 1 h, 4 up to 4 h, 6 up to 8 h, 8 above that, circle without an estimate. Result in the unit circle: polylines and points */
const ECKEN=[3,4,6,8],ecken=e=>{const g=groesse(e.h);return g<0?0:ECKEN[g]};
const FORMEN=new Map();
function form(art,n,v=0){const k=art+n+'/'+v;if(FORMEN.has(k))return FORMEN.get(k);
 const L=[],Pk=[],c=(a,r)=>[r*Math.cos(a-Math.PI/2),r*Math.sin(a-Math.PI/2)],zug=(m,r,d=0)=>Array.from({length:m+1},(_,i)=>c(TAU*i/m+d,r)),m=n||28,r=rng(k);
 if(art==='gut'){L.push(zug(m,1));Pk.push([0,0]);if(!n)L.push(zug(20,.52));else if(n===3)L.push(zug(3,.5,Math.PI/3));else if(n===4)L.push(zug(4,.7,Math.PI/4));else if(n===6)L.push(zug(3,1),zug(3,1,Math.PI/3));else L.push(Array.from({length:9},(_,i)=>c(TAU*(i*3%8)/8,1)))}
 else if(art==='spaet')L.push(zug(m,1));
 else if(art==='offen'){const t=n||4;for(let i=0;i<t;i++){const a0=TAU*i/t,a1=TAU*(i+1)/t,s=.1+.26*r(),d=(r()-.5)*.6,mi=(a0+a1)/2,o=c(mi,s),q=n?[c(mix(a0,a1,.12),1),c(mix(a0,a1,.88),1)]:Array.from({length:6},(_,j)=>c(mix(a0,a1,.1+.16*j),1));
   if(n)for(const w of q){const l=Math.cos(Math.PI/t)/Math.cos(((Math.atan2(w[1],w[0])+Math.PI/2-a0+TAU*2)%(TAU/t))-Math.PI/t);w[0]*=l;w[1]*=l}
   const x=q.reduce((a,w)=>a+w[0],0)/q.length,y=q.reduce((a,w)=>a+w[1],0)/q.length;L.push(q.map(([a,b])=>[x+(a-x)*Math.cos(d)-(b-y)*Math.sin(d)+o[0],y+(a-x)*Math.sin(d)+(b-y)*Math.cos(d)+o[1]]))}}
 else if(art==='schub'){const t=Math.max(4,n||6),z=Math.round(t*1.6);L.push(Array.from({length:z+1},(_,i)=>c(TAU*i/t,1-.68*i/z)))}
 else for(let i=0;i<(n||6);i++)Pk.push(c(TAU*i/(n||6),1));
 const p=new Path2D();for(const l of L)l.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));const o={linien:L,punkte:Pk,pfad:p};FORMEN.set(k,o);return o}
const ton=(art,i,F)=>art==='gut'?F.bereich[i]||F.a:art==='offen'?F.rot:art==='park'?F.matt:F.gold;
function figur(g,e,x,y,s,dreh,col,a,breit=1.3){const n=ecken(e),o=form(e.art,n,e.art==='offen'?hash(e.id)%4:0);g.save();g.translate(x,y);g.rotate(dreh);g.scale(s,s);g.globalAlpha=a;g.strokeStyle=g.fillStyle=col;g.lineWidth=breit/s;g.lineJoin='round';g.lineCap='butt';
 if(e.art==='gut'&&s<5.5){const p=form('spaet',n).pfad;g.fill(p)}else g.stroke(o.pfad);
 for(const[u,v]of o.punkte){const r=(e.art==='park'?Math.max(1.1,s*.16):Math.max(1,s*.15))/s;g.beginPath();g.arc(u,v,r,0,TAU);g.fill()}g.restore()}
/* The same figure as a small image for the panel */
const bildchen=art=>{const o=form(art,6,1),k=9;return h`<svg class="ch-i ch-${art}" viewBox="-13 -13 26 26" aria-hidden="true">${o.linien.map(l=>h`<polyline points="${l.map(q=>(q[0]*k).toFixed(1)+','+(q[1]*k).toFixed(1)).join(' ')}"/>`)}${o.punkte.map(q=>h`<circle cx="${(q[0]*k).toFixed(1)}" cy="${(q[1]*k).toFixed(1)}" r="1.5"/>`)}</svg>`};

/* ==================== The spiral ==================== */
/* Radius r = R·e^(−bθ), θ runs from today (0) into the past up to SPANNE. Across it lie six tracks, each .14 of the distance between turns wide. */
const WIND=1.75,SPANNE=TAU*WIND,B_=.476/TAU,BE=.476,BAHN=.14,BREIT=BAHN*6,VOR=.62,LAM=BAHN*BE;
const ort=(L,w,v)=>{const q=w-L.v,r=L.R*Math.exp(-B_*q-BE*v),a=-Math.PI/2-q;return[L.x+r*Math.cos(a),L.y+r*Math.sin(a),r,a]};
const mitteBahn=i=>(i+.5)*BAHN;
function einpassen(B,rand){let x0=0,x1=0,y0=0,y1=0;for(let q=-VOR;q<TAU;q+=.02){const r=Math.exp(-B_*q),a=-Math.PI/2-q,x=r*Math.cos(a),y=r*Math.sin(a);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const R=Math.min((B.w-2*rand)/(x1-x0),(B.h-2*rand)/(y1-y0));return{R,x:B.x+B.w/2-R*(x0+x1)/2,y:B.y+B.h/2-R*(y0+y1)/2,v:0,ziel:0}}

function rechne(K){
 const roh=beispiel?erfunden(K.heute):K.alle,a=K.rvon,b=K.rbis,jetzt=b>=K.heute,alle=roh.map(s=>ergebnis(s,K.heute)).filter(Boolean);
 const ut=alle.filter(e=>e.ut),mitTag=alle.filter(e=>e.tag),drin=mitTag.filter(e=>e.tag>=a&&e.tag<=b),stand=jetzt?alle.filter(e=>e.art==='schub'||e.art==='park'):[];
 const da=e=>K.reihe<0||e.i===K.reihe,ganz=jetzt&&!mitTag.some(e=>e.tag<a),ohne=ganz?ut.filter(e=>e.ut===1):[],erst=drin.reduce((m,e)=>e.tag<m?e.tag:m,b),span=P.diffD(a,b)+1,alt=P.diffD(erst,b)+1,ext=drin.length?clamp(Math.ceil(alt*1.05),Math.min(7,span),span):span;
 for(const e of drin){e.alter=P.diffD(e.tag,b);e.t=-e.alter;e.lg=e.h>0?Math.log2(e.h):null}
 const L=drin.filter(da).sort((p,q)=>p.t-q.t||(p.id<q.id?-1:1)),zahl=x=>L.filter(e=>e.art===x).length,U=ohne.filter(da),gut=zahl('gut')+U.length,spaet=zahl('spaet'),offen=zahl('offen'),n=L.length+U.length;
 const H=[...haeufungen(L,e=>FEHL(e.art),ext,'fehl'),...haeufungen(L,e=>e.art==='gut',ext,'gut')];
 H.forEach(g=>{g.id='hauf:'+g.art+':'+g.l[0].id;g.a=P.addD(b,g.t0);g.b=P.addD(b,g.t1);g.name=ortname(g,K).replace(/^mostly/,'Mostly')+', '+zeitname(g.a,g.b)});
 const S=stand.filter(da);
 return{K,punkte:[],alle,drin,stand,ohne,L,U,S,n,gut,spaet,offen,schub:S.filter(e=>e.art==='schub').length,park:S.filter(e=>e.art==='park').length,w:wilson(gut,n,Z),ohneFrist:[...L,...U].filter(e=>e.art==='gut'&&!e.frist).length,verlegt:L.filter(e=>e.e0&&e.e0!==e.frist).length,
  H,V:vergleiche(L,K,ext>366),ext,a,b,jetzt,start:P.addD(b,1-ext),draussen:mitTag.filter(da).length-L.length,ohneTag:ut.filter(da).length-U.length,beispiel,da}}

/* Positions in spiral coordinates (angle w, across v). Because figures shrink at the same rate as the spiral, the minimum distance is the same angle everywhere. */
function baue(M,B,K){
 const N=M.drin.length+M.ohne.length,mob=B.mobil,L=einpassen(B,mob?18:30);if(M.sp){L.v=L.ziel=M.sp.ziel}M.sp=L;
 M.sig=LAM*(N<=12?.74:N<=40?.56:.43)*(mob?1.12:1);const d0=M.sig*2.15,SP=M.SP=SPANNE-(M.ohne.length?1.05:0),tagW=SP/M.ext;M.tagW=tagW; /* room at the very inside for completed steps without a day */
 const setze=(l,a,b)=>{if(!l.length)return;const d=Math.min(d0,(b-a)/l.length);for(let z=0;z<60;z++){let ruhe=true;for(let j=1;j<l.length;j++){const f=d-(l[j].w-l[j-1].w);if(f>1e-4){l[j].w+=f/2;l[j-1].w-=f/2;ruhe=false}}l[0].w=Math.max(a,l[0].w);l[l.length-1].w=Math.min(b,l[l.length-1].w);if(ruhe)break}};
 for(let i=0;i<6;i++){const l=M.drin.filter(e=>e.i===i).sort((p,q)=>p.alter-q.alter||(p.id<q.id?-1:1));for(const e of l){e.w=(e.alter+.5)*tagW;e.v=mitteBahn(i)}setze(l,d0*.5,SP);
  const s=M.stand.filter(e=>e.i===i).sort((p,q)=>q.s.verschoben-p.s.verschoben||(p.id<q.id?-1:1));s.forEach((e,j)=>{e.v=mitteBahn(i);e.w=-VOR+.05+(VOR-.13)*(j+.5)/s.length;e.sig=Math.min(M.sig,LAM*.5,(VOR-.13)/s.length/2.2)});
  const u=M.ohne.filter(e=>e.i===i),x=Math.min(d0,.85/Math.max(1,u.length));u.forEach((e,j)=>{e.v=mitteBahn(i);e.w=SP+.5+x*(j+.5-u.length/2);e.sig=Math.min(M.sig,x/2.1)})}
 for(const g of M.H){umriss(g,M.sig);g.t1w=Math.max(...g.l.map(e=>e.w))}
 M.karte=new Map();M.punkte=[...M.drin,...M.ohne,...M.stand].map(e=>{const p={id:e.id,i:e.i,titel:e.titel,tip:tipp(e,K),e};M.karte.set(e.id,p);return p});
 striche(M,K);lege(M);M.grund=null;malGrund(M,B,K.f)}
const satzE=e=>e.ut?'Done, day unknown'+(e.frist?', due '+P.fD(e.frist):', no deadline'):e.art==='gut'?'Done on '+P.fD(e.tag)+(e.frist?', due '+P.fD(e.frist):', no deadline'):e.art==='spaet'?'Done on '+P.fD(e.tag)+', '+tage(e.d)+' after the deadline':e.art==='offen'?'Deadline '+P.fD(e.frist)+' passed '+(e.d===1?'one day':P.fN(e.d)+' days')+' ago':e.art==='schub'?'Postponed '+(e.s.verschoben===2?'twice':e.s.verschoben+' times')+', still open':'Parked';
const tipp=(e,K)=>e.titel+'\n'+K.namen[e.i]+'\n'+satzE(e)+(e.e0&&e.e0!==e.frist?'\nOriginal deadline '+P.fD(e.e0):'');
/* Image points from spiral coordinates, new after every journey */
function lege(M){const L=M.sp;for(const p of M.punkte){const e=p.e,[x,y,r,a]=ort(L,e.w,e.v);p.x=x;p.y=y;p.a=a+Math.PI/2;p.s=Math.max(L.R<230?2.7:3,(e.sig||M.sig)*r);p.r=Math.max(8,p.s);p.weg=e.w-L.v<-VOR;p.stumm=p.weg||!M.da(e);p.farbe=ton(e.art,e.i,M.K.f)}}
/* Outline of a cluster: edge points of all circles around the spanning tree that lie in no other circle. In spiral coordinates, so valid for every journey. */
const sehne=(p,q,d=.03)=>{const n=Math.max(1,Math.ceil(Math.hypot(p.w-q.w,(p.v-q.v)*BE)/d));return Array.from({length:n+1},(_,i)=>[mix(p.w,q.w,i/n),mix(p.v,q.v,i/n)])};
function umriss(g,sig){const S=[],w=Math.max(LAM*.62,sig*1.5);g.linien=g.kanten.map(([p,q])=>sehne(p,q));for(const l of g.linien)S.push(...l);const R=[],netz=new Set(),F=B_;g.saum=w;g.proben=S;
 for(const[a,v]of S)for(let k=0;k<26;k++){const t=TAU*k/26,x=a+w*Math.cos(t),y=v*BE+w*Math.sin(t);let frei=true;for(const[c,u]of S){const dx=x-c,dy=y-u*BE+F*dx;if(dx*dx+dy*dy<w*w*.97){frei=false;break}}if(!frei)continue;const key=Math.round(x/.011)+','+Math.round(y/.011);if(netz.has(key))continue;netz.add(key);R.push([x,y/BE])}
 g.rand=R}

/* Time marks: days, weeks, months, quarters or years, depending on how much time the spiral holds */
function striche(M,K){const e=M.ext,R=[],b=P.addD(M.b,1),von=M.start,w=d=>P.diffD(d,b)*M.tagW;const dazu=(d,t,gross,vor=0)=>{const x=w(d);if(x>.02&&x<=M.SP+.001)R.push({w:x,t,gross,m:x-vor*M.tagW})};
 if(e<=16)for(let d=b;d>=von;d=P.addD(d,-1))dazu(d,P.fDw(d),true,.5);
 else if(e<=100)for(let d=P.montag(b);d>=von;d=P.addD(d,-7))dazu(d,P.fDk(d),true);
 else{let y=+b.slice(0,4),m=+b.slice(5,7);const schritt=e<=800?1:3;for(;;){const d=y+'-'+P.p2(m)+'-01';if(d<von)break;if((m-1)%schritt===0)dazu(d,e<=800?P.MON[m-1].slice(0,3)+(m===1?' '+y:''):m===1?String(y):'',m===1||e<=420);if(--m<1){m=12;y--}}}
 M.striche=R}

/* ==================== Ground: dot patterns of the areas, placed conformally into the spiral ==================== */
/* The map z → e^z is conformal: every tile of an area pattern stays square and only gets smaller toward the inside.
   The pattern is bright where something happened. Around clusters that did not go as planned, fractional noise (fbm) shifts the dots: the order is visibly disturbed. */
function malGrund(M,B,F){
 const L=M.sp,c=M.grund?.c||document.createElement('canvas');if(c.width!==Math.round(B.W*B.D)||c.height!==Math.round(B.H*B.D)){c.width=Math.round(B.W*B.D);c.height=Math.round(B.H*B.D)}
 const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(B.D,0,0,B.D,0,0);
 const bins=240,wb=(SPANNE+VOR)/bins,Q=Array.from({length:6},()=>new Float32Array(bins+1));
 for(const e of[...M.drin,...M.ohne,...M.stand])for(let k=-6;k<=6;k++){const j=Math.round((e.w+VOR)/wb)+k;if(j>=0&&j<=bins)Q[e.i][j]+=Math.exp(-.5*k*k/5)*.55}
 const Sx=M.H.filter(q=>q.art==='fehl').map(q=>({l:q.l.map(e=>[e.w,e.v*BE]),w0:Math.min(...q.l.map(e=>e.w))-.5,w1:Math.max(...q.l.map(e=>e.w))+.5,st:q.auf?1.05:.42})),stand=M.stand.length>0,T=LAM/Math.hypot(1,B_),k0=Math.floor((L.v-VOR)/T),k1=Math.ceil(SPANNE*1.06/T);
 const grundlicht=.17+.13*clamp(1-(M.drin.length+M.ohne.length)/50),eimer=new Map(),lege_=(col,a,x,y,s)=>{const k=col+'|'+Math.round(clamp(a)*14);if(!eimer.has(k))eimer.set(k,[]);eimer.get(k).push(x,y,s)};
 for(let i=0;i<6;i++){const muster=Muster.FORM[i](),col=F.bereich[i]||F.a,an=M.da({i})?1:.32;
  for(let k=k0;k<=k1;k++){const lp=L.R*Math.exp(-B_*(k*T-L.v)-BE*mitteBahn(i))*LAM,schritt=lp<8.5?4:lp<14?2:1;if(lp<3)break;
   for(let j=((k*7)%schritt+schritt)%schritt;j<muster.length;j+=schritt){const q=muster[j];let w=(k+q.x)*T,v=(i+.06+q.y*.88)*BAHN;const rel=w-L.v;if(rel<-VOR||w<0&&(!stand&&L.v<=0)||w<-VOR)continue;
    let hell=grundlicht+Math.min(.6,Q[i][clamp(Math.round((w+VOR)/wb),0,bins)]);if(w>SPANNE)hell*=clamp(1-(w-SPANNE)/(SPANNE*.06));if(w<0)hell*=.72;if(rel<-VOR+.12)hell*=(rel+VOR)/.12;
    let c2=col,gr=1;for(const s of Sx){if(w<s.w0||w>s.w1)continue;let m=0;for(const[a,y]of s.l){const dx=w-a,dy=v*BE-y;m=Math.max(m,Math.exp(-(dx*dx+dy*dy)/(LAM*LAM*2.6)))}if(m<.04)continue;const st=m*s.st*LAM;w+=st*fbm(w*22,v*40+i,4,.4)*2.1;v+=st/BE*fbm(w*22+31,v*40+i*7,4,.4)*2.1;if((j*7+k*3)%10<m*(s.st>1?8:3.4)){c2=F.rot;gr=1.2;hell=Math.max(hell,.3+.5*m)}}
    const[x,y,r]=ort(L,w,v);if(x<-4||y<-4||x>B.W+4||y>B.H+4)continue;lege_(c2,hell*an,x,y,Math.max(.85,q.r*2.1*r*LAM*gr))}}}
 for(const[k,p]of eimer){const[col,a]=k.split('|');g.fillStyle=col;g.globalAlpha=+a/14;for(let j=0;j<p.length;j+=3){const s=p[j+2];if(s<1.7)g.fillRect(p[j]-s/2,p[j+1]-s/2,s,s);else{g.beginPath();g.arc(p[j],p[j+1],s/2,0,TAU);g.fill()}}}
 M.grund={c,v:L.v}}

/* ==================== Heart: Julia set ==================== */
/* c = a − a² with a = f/2·e^(iw) lies in the main cardioid for f<1 (the set is connected) and outside at the golden angle w for f>1 (dust). f follows the share on time, limit two thirds. */
const GOLDW=TAU*.3819660113,faktor=p=>p>=2/3?mix(.99,.87,(p-2/3)*3):mix(1.3,1.012,p*1.5);
/* Backward iteration z → ±√(z−c): looks for the border of the set. A branch ends as soon as the derivative shows that its points would lie closer than one pixel. */
function rand(cr,ci,grenze,max){const S=[],R=[],p=Math.hypot(1-4*cr,4*ci),w=Math.sqrt((p+1-4*cr)/2),u=(ci>0?-1:1)*Math.sqrt(Math.max(0,(p-1+4*cr)/2));S.push((1+w)/2,u/2,1,0);
 while(S.length&&R.length<max*2){const k=S.pop(),d=S.pop(),y=S.pop(),x=S.pop();if(k>7)R.push(x,y);const a=x-cr,b=y-ci,m=Math.hypot(a,b),s=Math.sqrt((m+a)/2),t=(b<0?-1:1)*Math.sqrt(Math.max(0,(m-a)/2)),n=d*2*Math.sqrt(m);if(k<9||n<grenze&&k<300)S.push(s,t,n,k+1,-s,-t,n,k+1)}
 return R}
/* Grid of sunflower points. Outside, what counts is how long a point resists escaping. Inside, every point runs into the fixed point;
   its Koenigs coordinate φ = (z−z*)/λ^k assigns it to one of six spiral arms. Calculated in slices: an eighth of the points per step. */
const RASTER=M_.phyllotaxis(5200,1.8),SCHEIBEN=8;
function raster(J,cr,ci,fk,w,teil){const zx=Math.cos(w)*fk/2,zy=Math.sin(w)*fk/2,lf=Math.log(fk);for(let n=teil<0?0:teil;n<RASTER.length;n+=teil<0?1:SCHEIBEN){const q=RASTER[n];let x=q.x,y=q.y,k=0,a=x*x,b=y*y,innen=false;while(k<110&&a+b<12){y=2*x*y+ci;x=a-b+cr;a=x*x;b=y*y;k++;if(fk<1&&(x-zx)*(x-zx)+(y-zy)*(y-zy)<.0009){innen=true;break}}
  if(innen||k>=110){if(fk>=1){J[n]=1.5;continue}const dx=x-zx,dy=y-zy,ph=Math.atan2(dy,dx)-k*w,lr=Math.log(Math.hypot(dx,dy)+1e-9)-k*lf,m=.5+.5*Math.cos(6*ph+5*lr);J[n]=-(.3+1.9*m*m*m)}else J[n]=k<3?0:(k<7?.32+.07*k:Math.min(2.6,.62+k*.032))*clamp((1.8-q.r)*2.2,.12,1)}}
/* Drawn onto a small canvas of its own and only renewed every third frame: the set breathes slowly */
function herz(g,M,B,t,f){const L=M.sp,F=f.f,r=L.R*.232*Math.exp(B_*L.v),[x0,y0]=herzOrt(L),h=Math.ceil(r*1.86),Z_=M.hz||(M.hz={c:document.createElement('canvas'),n:0,v:null});
 if(Z_.v!==L.v||Z_.f!==F||!f.ruhig&&Z_.n++%3===0){Z_.v=L.v;Z_.f=F;const c=Z_.c,D=B.D,n=Math.round(2*h*D);if(c.width!==n)c.width=c.height=n;const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,n,n);q.setTransform(D,0,0,D,h*D,h*D);
  const fk=1+(faktor(M.gut/M.n)-1)*(1+.08*Math.sin(t*.23)),w=GOLDW+.03*Math.sin(t*.11),[cr,ci]=M_.kardioide(w,fk),co=Math.cos(L.v+.5)*r,si=Math.sin(L.v+.5)*r;
  if(!M.J){M.J=new Float32Array(RASTER.length);raster(M.J,cr,ci,fk,w,-1);M.jt=0}else if(!f.ruhig)raster(M.J,cr,ci,fk,w,M.jt=(M.jt+1)%SCHEIBEN);
  const gr=clamp(r/95,.75,2);for(const innen of[false,true]){q.fillStyle=innen?F.hell:F.a;q.globalAlpha=innen?.62:.8;for(let k=0;k<RASTER.length;k++){const v=M.J[k];if(!v||v<0!==innen)continue;const s=Math.abs(v)*gr,x=RASTER[k].x,y=RASTER[k].y;q.fillRect(x*co-y*si-s/2,x*si+y*co-s/2,s,s)}}
  const R=rand(cr,ci,clamp(r*5,200,900),9000),s=clamp(r/80,.9,1.5);q.fillStyle=F.a;q.globalAlpha=.9;for(let j=0;j<R.length;j+=2)q.fillRect(R[j]*co-R[j+1]*si,R[j]*si+R[j+1]*co,s,s)}
 g.globalAlpha*=f.wahl?.5:1;g.drawImage(Z_.c,x0-h,y0-h,2*h,2*h)}
const herzOrt=L=>{const k=L.R*Math.exp(B_*L.v),d=L.v,x=.0,y=-.042;return[L.x+k*(x*Math.cos(d)-y*Math.sin(d)),L.y+k*(x*Math.sin(d)+y*Math.cos(d))]};

/* ==================== Image ==================== */
const schrift=(px,fett=500)=>fett+' '+px+'px "JetBrains Mono",Zeichen,monospace';
/* Text along the track, always the readable way round */
function bogen(g,L,w,v,text,px,col,a){const[x,y,,ph]=ort(L,w,v);let d=ph+Math.PI/2;d=((d+Math.PI)%TAU+TAU)%TAU-Math.PI;if(d>Math.PI/2)d-=Math.PI;else if(d<-Math.PI/2)d+=Math.PI;g.save();g.translate(x,y);g.rotate(d);g.font=schrift(px);g.textAlign='center';g.textBaseline='middle';g.globalAlpha=a;g.fillStyle=col;g.fillText(text,0,0);g.restore()}
/* Label with a pointer: looks around the anchor for the place that covers the fewest figures */
function schild(g,M,B,Z_,x,y,zeilen,col,F,weit=26,id=null){const px=B.mobil?10:11,zh=px+4;g.font=schrift(px,600);let bw=0;zeilen.forEach((z,i)=>{g.font=schrift(px,i?500:600);bw=Math.max(bw,g.measureText(z).width)});bw+=14;const bh=zeilen.length*zh+8;let best=null;
 for(const d of[weit,weit*1.9,weit*3,weit*4.4,weit*6])for(let k=0;k<16;k++){const a=TAU*k/16,ax=x+Math.cos(a)*(d+bw/2*Math.abs(Math.cos(a))),ay=y+Math.sin(a)*(d+bh/2),l=ax-bw/2,o=ay-bh/2;if(l<B.x+6||o<B.y+6||l+bw>B.x+B.w-6||o+bh>B.y+B.h-4)continue;if(Z_.some(q=>l<q[2]+5&&l+bw>q[0]-5&&o<q[3]+4&&o+bh>q[1]-4))continue;
  let s=d*.035;for(const p of M.punkte)if(!p.weg&&p.x>l-p.s&&p.x<l+bw+p.s&&p.y>o-p.s&&p.y<o+bh+p.s)s+=5;const hx=Math.hypot(ax-M.sp.x,ay-M.sp.y);if(hx<M.sp.R*.4)s+=14;if(!best||s<best.s)best={s,l,o}}
 if(!best)return false;const{l,o}=best;Z_.push([l,o,l+bw,o+bh]);if(id)M.schilder.push({id,b:[l,o,l+bw,o+bh]});const ex=clamp(x,l,l+bw),ey=clamp(y,o,o+bh);g.globalAlpha=.9;g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();g.globalAlpha=.88;g.fillStyle=F.dunkel;g.fillRect(l,o,bw,bh);g.globalAlpha=1;g.fillStyle=col;g.fillRect(l,o,2,bh);g.textAlign='left';g.textBaseline='middle';
 zeilen.forEach((z,i)=>{g.font=schrift(px,i?500:600);g.fillStyle=i?F.matt:F.tinte||F.hell;g.fillText(z,l+8,o+5+zh*(i+.5))});return true}

function male(g,M,B,t,f){
 const L=M.sp,F=f.f,K=M.K,mob=B.mobil,auf=f.auf;
 /* Journey through time */
 if(L.v!==L.ziel){L.v=f.ruhig||Math.abs(L.v-L.ziel)<.004?L.ziel:L.v+(L.ziel-L.v)*.24;lege(M)}
 if(M.grund.v!==L.v&&L.v===L.ziel)malGrund(M,B,F);
 const da=M.karte.get(f.wahl)?.e,gr=M.H.find(q=>q.id===f.wahl),vg=M.V.find(q=>q.id===f.wahl)?.erst,menge=da?new Set([da.id]):gr?new Set(gr.l.map(e=>e.id)):vg?new Set(vg.l):null;
 /* Ground, rotated and scaled during a journey instead of recalculated: the spiral is self-similar */
 g.save();g.globalAlpha=auf*(menge?.5:1);if(M.grund.v!==L.v){const d=L.v-M.grund.v,s=Math.exp(B_*d);g.translate(L.x,L.y);g.rotate(d);g.scale(s,s);g.translate(-L.x,-L.y)}g.drawImage(M.grund.c,0,0,B.W,B.H);g.restore();
 if(M.n){g.save();g.globalAlpha=auf;herz(g,M,B,t,f);g.restore()}
 g.save();
 /* Time marks */
 for(const s of M.striche){const q=s.w-L.v;if(q<-VOR+.1)continue;const[x0,y0]=ort(L,s.w,-.012),[x1,y1]=ort(L,s.w,BREIT+.01);g.globalAlpha=auf*(s.gross?.5:.28);g.strokeStyle=F.kante;g.lineWidth=1;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
 const px=mob?10:11;let zuletzt=-9;for(const s of M.striche){const q=s.m-L.v;if(!s.t||q<.16||q<-VOR+.2)continue;const r=L.R*Math.exp(-B_*q),platz=q<TAU*.96?99:r*(1-Math.exp(-BE*(1-BREIT)));if(platz<px+3)continue;g.font=schrift(px);const b=(g.measureText(s.t).width+14)/r;if(q-zuletzt<b)continue;zuletzt=q;bogen(g,L,s.m,q<TAU*.96?-(px*.85+3)/(r*BE):-(1-BREIT)/2,s.t,px,F.matt,auf*.95)}
 /* Today or end of the time range */
 if(L.v<=.3){const[x0,y0]=ort(L,0,-.03),[x1,y1]=ort(L,0,BREIT+.03);g.globalAlpha=auf;g.strokeStyle=F.hell;g.lineWidth=1.4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();bogen(g,L,.0,-(px*.85+4)/(L.R*Math.exp(B_*L.v)*BE),M.jetzt?'Today':P.fDk(M.b),px,F.hell,auf);
  if(M.stand.length&&!mob&&L.v<.1)bogen(g,L,-VOR*.55,-(px*.85+4)/(L.R*Math.exp(B_*L.v)*BE),'still open',px,F.matt,auf)}
 if(M.ohne.length&&M.drin.length+M.ohne.length>6&&L.v<.3&&!mob)bogen(g,L,M.SP+.5,BREIT+(px*.85+3)/(L.R*Math.exp(-B_*M.SP-BE*BREIT)*BE),'day unknown',px,F.matt,auf);
 /* On the way through time: the day that is now at the top */
 if(L.v>.3){const[x0,y0]=ort(L,L.v,-.03),[x1,y1]=ort(L,L.v,BREIT+.03);g.globalAlpha=auf*.7;g.strokeStyle=F.gold;g.lineWidth=1;g.setLineDash([2,5]);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([]);bogen(g,L,L.v,-(px*.85+4)/(L.R*BE),P.fD(P.addD(M.b,-Math.min(M.ext-1,Math.floor(L.v/M.tagW)))),px,F.gold,auf)}
 /* Names of the tracks at the mouth of the spiral */
 {const w0=M.stand.length||L.v>0?L.v-VOR:0,Y=[];for(let i=0;i<6;i++){const[x,y]=ort(L,w0,mitteBahn(i));Y.push([x,y])}const dy=Math.max(mob?11.5:14,(Y[5][1]-Y[0][1])/5),x=Math.max(...Y.map(q=>q[0]))+(mob?10:16),kn=['Career','Degrees','Visib.','Money','Projects','Life'],kz=mob||x>B.x+B.w-112,nb=mob?54:64,eng_=kz&&x>B.x+B.w-nb,xn=eng_?B.x+B.w-nb:x,y0=eng_?B.y+9:Math.max(B.y+8,(Y[0][1]+Y[5][1])/2-dy*2.5);g.font=schrift(px);g.textAlign='left';g.textBaseline='middle';
  for(let i=0;i<6;i++){const y=y0+dy*i,an=K.reihe<0||K.reihe===i;g.globalAlpha=auf*(an?.5:.2);g.strokeStyle=F.bereich[i];g.lineWidth=1;g.beginPath();g.moveTo(Y[i][0]+3,Y[i][1]);g.lineTo(xn-4,y);g.stroke();g.globalAlpha=auf*(an?.95:.35);g.fillStyle=an?F.tinte||F.hell:F.matt;const tx=kz?kn[i]:K.namen[i];g.fillText(tx,xn,y)}M.zNamen=[xn-6,y0-8,xn+(mob?56:110),y0+dy*5+8]}
 /* Clusters as constellations: spanning tree and seam */
 M.H.forEach(q=>{if(q.t1w-L.v<-VOR)return;const an=f.wahl===q.id,ho=f.hover===q.id,fe=q.art==='fehl',a=(menge&&!an?.16:1)*auf,c=fe?F.rot:F.hell;g.strokeStyle=c;g.lineWidth=an?1.6:1;g.globalAlpha=a*(an||ho?1:fe?.85:.42);g.beginPath();for(const l of q.linien){let neu=true;for(const[w,v]of l){if(w-L.v<-VOR){neu=true;continue}const[x,y]=ort(L,w,v);neu?g.moveTo(x,y):g.lineTo(x,y);neu=false}}g.stroke();
  g.fillStyle=c;g.globalAlpha=a*(an||ho?1:q.auf?.95:fe?.5:.22);const s=an||q.auf?1.7:1.2;for(const[w,v]of q.rand){const[x,y]=ort(L,w,v);if(w-L.v>-VOR)g.fillRect(x-s/2,y-s/2,s,s)}});
 /* Light of time: travels from the oldest point to today and lights up the figures one after the other */
 const lw=f.ruhig||menge?-9:SPANNE*(1.04-1.12*((t/36)%1));if(lw>L.v-VOR+.1&&lw>-.05){const[x0,y0]=ort(L,lw,0),[x1,y1]=ort(L,lw,BREIT);g.globalAlpha=auf*.55;g.fillStyle=F.hell;for(let k=0;k<=22;k++)g.fillRect(mix(x0,x1,k/22)-.6,mix(y0,y1,k/22)-.6,1.2,1.2)}
 /* Tail: from the deadline to completion, for open steps on request up to today */
 const schweif=(e,bis,a,c)=>{const w1=Math.min(M.SP,(P.diffD(e.frist,M.b)+.5)*M.tagW);if(w1-bis<M.sig)return;g.globalAlpha=a;g.fillStyle=c;const st=.018;for(let w=bis;w<w1;w+=st){const[x,y]=ort(L,w,e.v);if(w-L.v>-VOR)g.fillRect(x-.7,y-.7,1.4,1.4)}const[xa,ya]=ort(L,w1,e.v-.035),[xb,yb]=ort(L,w1,e.v+.035);g.strokeStyle=c;g.lineWidth=1;g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.stroke()};
 for(const p of M.punkte)if(!p.weg){const e=p.e,an=menge?menge.has(e.id):M.da(e);if(e.art==='spaet')schweif(e,e.w,auf*(an?.8:.15),F.gold);else if(e.art==='offen'&&(da===e||f.hover===e.id))schweif(e,0,auf*.8,F.rot)}
 /* Figures */
 for(const p of M.punkte){if(p.weg)continue;const e=p.e,ho=f.hover===p.id,w=da===e,an=menge?menge.has(e.id):M.da(e),licht=Math.exp(-Math.pow((e.w-lw)/.16,2)),s=p.s*(w?1.5:ho?1.25:1)*(1+.22*licht);
  g.globalAlpha=auf*(an?.9:.18);if(an&&e.art!=='park'){g.fillStyle=F.dunkel;g.beginPath();g.arc(p.x,p.y,s*(e.art==='offen'?1.25:1.12),0,TAU);g.fill()}
  figur(g,e,p.x,p.y,s,p.a,w||ho||licht>.55?F.hell:p.farbe,auf*(an?1:.24),(s>7?1.5:1.15)*(e.art==='offen'?1.35:1));
  if(w){g.globalAlpha=auf;g.strokeStyle=F.hell;g.lineWidth=1;g.setLineDash([2,4]);g.beginPath();g.arc(p.x,p.y,s*1.75+3,0,TAU);g.stroke();g.setLineDash([])}}
 g.restore();
 /* A few strong labels */
 M.schilder=[];if(auf>.6){g.save();const Zn=[M.zNamen.slice(),[L.x-(mob?20:34),L.y-L.R-(mob?20:26),L.x+(mob?20:34),L.y-L.R+2]];if(M.beispiel)Zn.push([B.x+10,B.y+10,B.x+(mob?170:218),B.y+36]);
  if(M.n){const tx=pct(M.w.p),gr_=mob?17:26,[x,y]=herzOrt(L);g.textAlign='center';g.textBaseline='middle';g.font=schrift(px);const b2=g.measureText('on time').width;g.font=schrift(gr_,600);const bw=Math.max(b2,g.measureText(tx).width)/2+7,o=y-gr_*.78;g.globalAlpha=.84;g.fillStyle=F.dunkel;g.beginPath();g.roundRect(x-bw,o-3,bw*2,gr_+px+11,9);g.fill();g.globalAlpha=1;g.fillStyle=F.hell;g.fillText(tx,x,o+gr_/2+2);g.font=schrift(px);g.fillStyle=F.tinte||F.hell;g.fillText('on time',x,o+gr_+px/2+4);Zn.push([x-bw,o-3,x+bw,o+gr_+px+8])}
  else{const[x,y]=herzOrt(L);g.globalAlpha=1;g.font=schrift(px);g.fillStyle=F.matt;g.textAlign='center';g.textBaseline='middle';g.fillText('no result yet',x,y)}
  if(da){const p=M.karte.get(da.id);if(!p.weg)schild(g,M,B,Zn,p.x,p.y,[kurz(da.titel,mob?26:38),kurz(satzE(da),mob?38:52)],F.hell,F,p.s*1.75+16)}
  else if(gr)schild(g,M,B,Zn,...anker(M,gr),[gr.name,gr.k+' of '+gr.n+(gr.art==='fehl'?' not as planned':' on time')+(gr.auf?', unusual':', may be chance')],gr.art==='fehl'?F.rot:F.hell,F,26,gr.id);
  else if(vg){const p=M.karte.get(vg.l[0]);schild(g,M,B,Zn,p.x,p.y,[vg.name,vg.k+' of '+vg.n+' on time'],F.hell,F)}
  else if(M.drin.length+M.ohne.length<=6)for(const p of M.punkte.filter(p=>M.da(p.e)&&(p.e.tag||p.e.ut||M.stand.length<=3)))schild(g,M,B,Zn,p.x,p.y,[kurz(p.titel,mob?20:30),ART[p.e.art]+(p.e.ut&&!mob?', day unknown':'')],p.farbe,F,p.s+14,p.id);
  else M.H.filter(q=>q.auf&&q.t1w-L.v>-VOR+.1).slice(0,mob?2:4).forEach(q=>schild(g,M,B,Zn,...anker(M,q),[q.name,q.k+' of '+q.n+(q.art==='fehl'?' not as planned':' on time')+', unusual'],q.art==='fehl'?F.rot:F.hell,F,26,q.id));
  if(M.beispiel){const tx='Example, not your plan',p=mob?11:13;g.globalAlpha=.92;g.fillStyle=F.dunkel;g.font=schrift(p,600);const bw=g.measureText(tx).width+18;g.fillRect(B.x+10,B.y+10,bw,p+13);g.globalAlpha=1;g.strokeStyle=F.gold;g.lineWidth=1;g.setLineDash([3,3]);g.strokeRect(B.x+10.5,B.y+10.5,bw,p+13);g.setLineDash([]);g.fillStyle=F.gold;g.textAlign='left';g.textBaseline='middle';g.fillText(tx,B.x+19,B.y+10+(p+13)/2+1)}
  g.restore()}}
const anker=(M,q)=>{const l=q.l.filter(e=>!M.karte.get(e.id).weg),p=M.karte.get((l[Math.floor(l.length/2)]||q.l[0]).id);return[p.x,p.y]};

/* ==================== Hits and journey ==================== */
const zone=z=>({id:z.id,titel:z.name,tip:z.name+'\n'+z.k+' of '+z.n+(z.art==='fehl'?' not as planned':' on time')+(z.auf?'\nunusual':'\nmay be chance')});
function treffer(M,x,y,grob){const t=(M.schilder||[]).find(q=>x>q.b[0]&&x<q.b[2]&&y>q.b[1]&&y<q.b[3]);if(t)return M.karte.get(t.id)||zone(M.H.find(q=>q.id===t.id));let b=null,d=1/0;for(const p of M.punkte){if(p.stumm)continue;const q=Math.hypot(p.x-x,p.y-y)-p.s;if(q<d){d=q;b=p}}if(b&&d<(grob?9:2.5))return b;
 const L=M.sp;let z=null,m=1/0;for(const q of M.H)for(const[w,v]of q.proben){const[a,c,r]=ort(L,w,v),e=Math.hypot(a-x,c-y)/r;if(e<q.saum*1.15&&e<m&&w-L.v>-VOR){m=e;z=q}}
 return z?zone(z):b&&d<(grob?20:9)?b:null}
const reise=(M,v)=>{M.sp.ziel=clamp(v,0,SPANNE)};

/* ==================== Panel ==================== */
const spanne=w=>pct(w.u).replace(/%/,'')+' to '+pct(w.o);
const zeile=(e,K,F)=>({id:e.id,titel:e.titel,info:K.namen[e.i]+', '+satzE(e).replace(/^./,c=>c.toLowerCase()),wert:e.art==='spaet'?'+'+e.d+'\u00a0d':e.art==='offen'?'open':e.art==='schub'?e.s.verschoben+'\u00a0×':e.art==='park'||e.ut?'':P.fDk(e.tag),farbe:ton(e.art,e.i,F),mehr:h`${e.e0&&e.e0!==e.frist?h`<p>The deadline was moved. It was originally ${P.fD(e.e0)}. The latest deadline counts.</p>`:''}${e.h?h`<p>Estimated ${P.fN(e.h)} h</p>`:h`<p>No estimate</p>`}`});
function antwort(M){const n=M.n,K=M.K,wo=K.reihe<0?'':K.namen[K.reihe]+': ';if(!n)return wo+'Between '+P.fD(M.a)+' and '+P.fD(M.b)+', nothing was completed and no deadline passed.'+(M.draussen>0?' Outside that time, '+(M.draussen===1?'there is 1 step':'there are '+P.fN(M.draussen)+' steps')+' with a result.':'');
 const s=wo+(n===1?(M.gut?'The only due or completed step was on time.':'The only due step was not as planned.'):M.gut===n?'All '+n+' due or completed steps were on time.':M.gut+' of '+n+' due or completed steps '+(M.gut===1?'was':'were')+' on time.'),A=M.H.filter(q=>q.auf&&q.art==='fehl'),V=M.V.find(v=>v.erst&&v.erst.ab<0);
 return s+(n<12?' That is still too few to show patterns.':A.length?' Unusual: '+A[0].name.replace(/^Mostly/,'mostly')+', '+A[0].k+' of '+A[0].n+' not as planned.':V?' “'+V.name+'” shows a clear difference: '+pct(V.erst.w.p)+' on time ('+V.erst.name+'), otherwise '+pct(V.erst.sonst.p)+'.':M.H.some(q=>q.art==='fehl')?' No cluster is larger than chance would produce.':' There is no cluster of delays.')}
const tabelle=v=>h`<table class="ch-t"><tbody>${v.s.map(c=>h`<tr${c.deutlich?h` class="an"`:''}><th scope="row">${c.name}</th><td>${c.k}/${c.n}</td><td><i class="ch-b" style="--u:${Math.round(c.w.u*100)}%;--o:${Math.round((1-c.w.o)*100)}%;--p:${Math.round(c.w.p*100)}%" title="${spanne(c.w)}"></i></td></tr>`)}</tbody></table>`;
function tafel(M,wahl,K){const F=K.f,neu=(a,b)=>b.tag.localeCompare(a.tag)||(a.id<b.id?-1:1),G=[],fe=M.H.filter(q=>q.art==='fehl'),gu=M.H.filter(q=>q.art==='gut');
 const hz=q=>({id:q.id,titel:q.name,wert:q.k+'/'+q.n,info:(q.auf?'Unusual':'May be chance')+', '+pct(q.art==='fehl'?1-M.w.p:M.w.p)+' is typical',farbe:q.art==='fehl'?F.rot:F.hell,mehr:h`<ul class="ch-l">${q.l.slice().reverse().map(e=>h`<li><button type="button" class="lnk" data-act="linse.wahl" data-w="${e.id}">${e.titel}</button></li>`)}</ul>`});
 if(fe.length)G.push({titel:'Clusters: not as planned',farbe:F.rot,max:4,zeilen:fe.map(hz)});
 if(gu.length)G.push({titel:'Clusters: went well',farbe:F.hell,max:3,zeilen:gu.map(hz)});
 if(M.n)G.push(M.V.length&&M.n>=8?{titel:'Where it gets stuck',farbe:F.gold,max:6,text:M.V.some(v=>v.erst)?'Only steps with a deadline. A difference counts as clear if the ranges do not overlap.':'Only steps with a deadline. No difference is clear and it may all be chance, because the ranges overlap.',
   zeilen:M.V.map(v=>({id:v.id,titel:v.name,wert:v.erst?'clear':'',info:v.erst?v.erst.name+': '+pct(v.erst.w.p)+' on time, otherwise '+pct(v.erst.sonst.p):v.tief.k===v.tief.n?'everything on time everywhere':'lowest: '+v.tief.name+', '+v.tief.k+' of '+v.tief.n+' on time',farbe:v.erst?F.gold:F.matt,mehr:h`${tabelle(v)}<p>Line: share on time. Bar: range with 90% confidence.${v.s.some(c=>c.n<8)?' Groups of fewer than 8 steps do not say much yet.':''}</p>`}))}
  :{titel:'Where it gets stuck',farbe:F.gold,text:'A comparison makes sense from 8 steps in the time range. So far there '+(M.n===1?'is 1.':'are '+M.n+'.'),zeilen:[]});
 const x=M.L.filter(e=>FEHL(e.art)).sort(neu),y=[...M.L.filter(e=>e.art==='gut').sort(neu),...M.U],z=M.S.slice().sort((a,b)=>(a.art<b.art?1:-1)||b.s.verschoben-a.s.verschoben);
 if(x.length)G.push({titel:'Not as planned',farbe:F.rot,max:5,zeilen:x.map(e=>zeile(e,K,F))});
 if(y.length)G.push({titel:'Went well',farbe:F.a,max:5,zeilen:y.map(e=>zeile(e,K,F))});
 if(z.length)G.push({titel:'Still open',text:'Postponed repeatedly or parked, as of today.',farbe:F.matt,max:5,zeilen:z.map(e=>zeile(e,K,F))});
 const wert=(a,n,t)=>[h`${bildchen(a)}${ART[a]}`,n,t];
 return{satz:antwort(M),
  werte:[wert('gut',M.gut,'Completed by the deadline or without a deadline'+(M.ohneFrist?'. Without a deadline: '+M.ohneFrist:'')),wert('spaet',M.spaet,'Completed after the deadline'),wert('offen',M.offen,'Deadline passed, step still open'),wert('schub',M.schub,'Postponed at least twice, still open, deadline not passed'),wert('park',M.park,'Parked steps, as of today'),
   ['Share on time',M.n?h`${pct(M.w.p)} <small class="ch-s">${spanne(M.w)}</small>`:'–','On time divided by everything completed or due in the time range. The small numbers show the range with 90% confidence.']],
  vor:h`${M.beispiel?h`<p class="ch-bsp">Example, not your plan. These steps are invented and are not saved anywhere.</p>`:''}<p class="ch-z">Counted from ${P.fD(M.a)} to ${P.fD(M.b)}${M.n&&M.draussen>0?h`. ${M.draussen===1?'1 step':P.fN(M.draussen)+' steps'} with a result ${M.draussen===1?'is':'are'} outside and ${M.draussen===1?'is':'are'} not counted`:''}${M.ohneTag?h`. ${P.pl(M.ohneTag,'completed step','completed steps')} without a completion day ${M.ohneTag===1?'is':'are'} not counted`:''}${M.U.length?h`. For ${P.pl(M.U.length,'completed step','completed steps')}, the day is unknown`:''}.</p>`,
  knoepfe:Store.inProbe?[]:[{text:M.beispiel?'End the example':'View the example',neu:true,los:()=>{beispiel=!beispiel}}],gruppen:G,
  leer:M.n||M.S.length?'':M.draussen>0?'Choose another time range or use the arrows to see the other results.':'As soon as a step is completed or a deadline passes, it appears here on the spiral. The example shows what the spiral looks like after a year.',
  rechnung:h`<p>Position: The outside is ${M.jetzt?'today':'the end of the time range'}, and further in lies the past. Every day gets the same angle on a logarithmic spiral. It starts ${M.drin.length&&M.ext<P.diffD(M.a,M.b)+1?'shortly before the oldest result':'at the start of the time range'}, on ${P.fD(M.start)}. Plus takes you further back in time, minus brings you forward again. Steps on the same day move apart a little. Completed steps without a day stand at the very inside. They only count if their deadline has not passed yet and the time range covers all results so far.</p>
<p>Figures: Whole with a star means on time. Whole and empty means done late, and the tail reaches back to the deadline. Broken means the deadline has passed, the open coil means postponed repeatedly, and single corner points mean parked. The number of corners follows the estimate: 3 up to 1 h, 4 up to 4 h, 6 up to 8 h, 8 above that, and a circle without an estimate.</p>
<p>Clusters: A minimum spanning tree connects the steps along the shortest path. Long edges are cut, which leaves groups of three or more steps. Close means few days apart, same area, similar size. What went well and what did not go as planned are searched separately.</p>
<p>Unusual: In busy weeks everything piles up. So the share of the group is compared with the usual share for its areas and time. Then the results are spread at random over the same steps 199 times. Only what turns out this strong in at most 5 of 100 cases is called unusual and strongly disturbs the dot pattern.</p>
<p>Ranges: Every share has a Wilson range with 90% confidence. It is wide when there are few steps. The deadline set last counts${M.verlegt?'. It was moved '+(M.verlegt===1?'for 1 step':'for '+M.verlegt+' steps'):''}.</p>
<p>Heart: The cloud of dots in the middle is a Julia set. It holds together when at least two thirds are on time. Below that it falls apart into dust.</p>`}}

Linsen.dazu({id:'chronik',name:'Chronicle',frage:'What went well, what did not?',koerper:'dodekaeder',farbe:'gold',rueck:true,eigenerZoom:true,takt:40,
 /* Symbol: a spiral that runs into the depth, with the point on the horizon */
 zeichen:'M20.5 12.5A8.5 8.5 0 1 1 11.6 4.1A6.3 6.3 0 0 1 17.9 10.6A4.6 4.6 0 0 1 13 15.2A3.3 3.3 0 0 1 9.9 11.8',zeichenFuellung:'M12.9 9.9a1.9 1.9 0 1 0 .01 0z',
 wert(K){let k=0,n=0,u=0,ganz=K.rbis>=K.heute;for(const s of K.alle){const e=ergebnis(s,K.heute),da=K.reihe<0||s.i===K.reihe;if(!e)continue;if(e.ut===1&&da)u++;if(!e.tag)continue;if(e.tag<K.rvon)ganz=false;if(!da||e.tag<K.rvon||e.tag>K.rbis)continue;n++;if(e.art==='gut')k++}if(ganz){k+=u;n+=u}return n?k+'/'+n:''},
 rechne,baue,male,tafel,treffer,
 gewaehlt(M,id){const e=M.karte?.get(id)?.e||M.H?.find(q=>q.id===id)?.l[0];if(e&&(e.w-M.sp.ziel<-VOR+.15))reise(M,Math.max(0,e.w-.4))},
 zoome(M,f){reise(M,M.sp.ziel+Math.log(f)/B_)},mitte(M){reise(M,0)},
 ziehe(M,B,z){const L=M.sp,a=Math.atan2(z.y-L.y,z.x-L.x),b=Math.atan2(z.y-z.dy-L.y,z.x-z.dx-L.x);let d=a-b;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;reise(M,L.ziel+d);return true},
 ende(){beispiel=false},
 regeln:'Today is on the outside, the past on the inside, and each of the six tracks is an area. Whole figures went well, broken ones did not. Lines connect clusters, and red means not as planned. The cloud of dots in the middle holds together as long as at least two thirds are on time.'});
}
