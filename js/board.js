'use strict';
/* Mission Board: all goals as a hologram. From the front a simple board, turned a little it opens into the depth of time with every stage and step behind it.
   This file holds the scene, the camera and everything you do with the pointer. The mathematics is in js/omens.js, the pens are in js/hologram.js, the words are in js/board-logos.js.
   What you see
     Plate       one mission. Seal from its name, star of its area, ring: chance of keeping the date, beads: steps done. Rods above it: its priority. The higher the priority, the larger.
     Signs       omens around a plate, at most three. Circle: watch, diamond: problem, spiked: breaks.
     Depth       behind every plate a strand runs to its target date: gates are stages, small shapes steps, rings the ends of the calculated runs.
     Months      large rings in the depth, their arc is the load of the month.
   Formations    kreis (closer to the middle: more important), saeulen (columns are categories, height is priority), strom (sideways is time, height is priority), frei (own places)
   Memory        order: field ord of the goals and mb/o. mb/n/<goal> {k group of your own, x, y place in frei from −1 to 1}, mb/c/<id> {t} group of your own, mb/v/<id> {t, z} saved trial
   Device        S.mbF formation, S.mbL Logos open, S.mbT the trial {z} */
{
const{h,set,$,$$,act,it,kids,save,rec,recs,later,keep,pl,fN,fD,fDk,AREA,S,today,addD,diffD}=P,O=P.mod.omen,V=()=>P.mod.vorhersage,St=()=>P.mod.strategie,{TAU,mix,weich,clamp}=Mathe,RAD=Holo.RAD,fP=O.fP,std=O.std;
const AREAS=Object.keys(AREA),FORMEN={kreis:'Circle',saeulen:'Pillars',strom:'Stream',frei:'Free'};
const FTIP={kreis:'The closer to the middle, the more important',saeulen:'Columns are categories, the highest is the most important',strom:'Sideways is time, the highest is the most important',frei:'Put everything where you want it'};
const form=()=>Object.hasOwn(FORMEN,S.mbF)?S.mbF:'kreis',probe=()=>!!(S.mbT&&typeof S.mbT==='object'),basis=()=>O.sauber(probe()?S.mbT.z:{}),ruhig=()=>document.documentElement.dataset.mv!=='an'||Look.spar;
let wahl=null,fokus=null,verlauf=[];

/* ==================== Changing something ====================
   Outside a trial a change is saved at once and counts everywhere. Inside a trial it only changes the arrangement that is being tried. */
function tue(teil,text,mehr=[]){const z=O.sauber({...basis(),...teil});if(probe()){if(JSON.stringify(z)===JSON.stringify(basis()))return false;verlauf.push(S.mbT.z);if(verlauf.length>60)verlauf.shift();S.mbT={z};keep();P.toast?.(text);later();return true}
 const o=O.ops(z,mehr);if(!o.length)return false;save(o,text);return true}
const setzProbe=(z,merken=true)=>{if(merken&&probe())verlauf.push(S.mbT.z);S.mbT={z:O.sauber(z)};keep();later()};
const zurueck=()=>{if(!verlauf.length)return;S.mbT={z:verlauf.pop()};keep();later()};
function probeAn(an){if(an===probe())return;verlauf=[];S.mbT=an?{z:O.sauber({})}:null;keep();funke(an?.5:.35);later()}
const ordnung=()=>O.folge(basis());
/* Mission to place j, 0 is the most important */
function rangZu(id,j,mehr){const l=ordnung(),i=l.indexOf(id);j=clamp(j,0,l.length-1);if(i<0||i===j&&!mehr?.length)return false;l.splice(j,0,...l.splice(i,1));return tue({rei:l},i===j?`“${it(id).t}” moved`:`“${it(id).t}” is now mission ${j+1} of ${l.length}`,mehr)}
const parke=id=>{const z=basis();return z.da.includes(id)?tue({da:z.da.filter(i=>i!==id)},`“${it(id).t}” stays parked`):tue({park:[...z.park,id]},`“${it(id).t}” parked`)};
const weiter=id=>{const z=basis();return z.park.includes(id)?tue({park:z.park.filter(i=>i!==id)},`“${it(id).t}” is back`):tue({da:[...z.da,id]},`“${it(id).t}” resumed`)};
const schiebe=(id,n,mehr)=>{const z=basis();if(it(id)?.fix){P.toast('This date is fixed. Unlock it in the entry first.');return false}return tue({ver:{...z.ver,[id]:(z.ver[id]||0)+n},...(mehr||{})},`“${it(id).t}” ${pl(Math.abs(n),'week','weeks')} ${n>0?'later':'earlier'}`)};
function warte(b,a){const z=basis(),f=St().dpFehler({...it(b),dp:[...St().dpl(it(b)),a].join(' ')})||((z.warte||[]).some(([x,y])=>x===a&&y===b)?'That would create a circle.':'');if(f){P.toast(f);return false}if(!P.on('abhaengig')){P.toast('“Predecessors” is switched off.');return false}return tue({warte:[...(z.warte||[]),[b,a]]},`“${it(b).t}” waits for “${it(a).t}”`)}
const gibAb=(id,g)=>{const z=basis(),um={...(z.um||{})};if(P.root(it(id)).id===g)delete um[id];else um[id]=g;return tue({um},`“${it(id).t}” now belongs to “${it(g).t}”`)};

/* ==================== Groups ==================== */
const eigene=()=>recs('mb/c/'),gruppeVon=x=>{const k=rec('mb/n/'+x.id)?.k;return k&&rec('mb/c/'+k)?k:'a:'+P.area(x)},gName=k=>k.startsWith('a:')?AREA[k.slice(2)]:rec('mb/c/'+k)?.t||'';
const merkeOrt=(id,t)=>{const{key,id:_,...r}=rec('mb/n/'+id)||{},n={...r,...t};for(const k in n)if(n[k]===undefined)delete n[k];return['mb/n/'+id,Object.keys(n).length?n:null]};

/* ==================== The scene ==================== */
const c=document.createElement('canvas');c.id='mbHolo';c.tabIndex=0;c.setAttribute('role','group');c.dataset.wisch='nein';
const g=c.getContext('2d'),K=Holo.kamera(),K0=Holo.kamera();let W=0,H=0,D=1,R=300,B=null,Z=null,M=new Map(),lauf=null,t0=0,tl=0,treffer=[],zug=null,zeiger=null,blick={g:0,n:0,z:1},tiefe=500,Dmax=365,akt=0,reiz=0,hell=null,stoss=[],SCHAU=null;
const st=Holo.stift(g,K),s0=Holo.stift(g,K0);
const eng=()=>W<620,platz=()=>{const p=$('.mb-logos'),lo=p&&!p.hidden,l=probe()&&!eng()?76:0;return eng()?{l:0,w:W,h:lo?Math.max(200,H-p.offsetHeight):H}:{l,w:W-l-(lo?p.offsetWidth:0),h:H}};
/* Depth of a day from today on. Near things get more room than far ones. Days in the past lie in front of the board. */
const zt=d=>(d<0?-Math.min(150,34*Math.pow(-d/7,.5)):132*Math.pow(d/30,.7))*R/330;
/* Points in the depth are drawn a little further out, exactly as much as the perspective pulls them in. So from the front they hide behind their plate and only open up when the board turns. */
const spreiz=z=>1+Math.max(-200,z)/Holo.WEIT;

function mass(){const r=c.getBoundingClientRect();if(!r.width||!r.height)return false;W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,Look.handy()?1.75:2);const w=Math.round(W*D),k=Math.round(H*D);if(c.width!==w||c.height!==k){c.width=w;c.height=k}
 const p=platz();K.ox=p.l+p.w/2;K.oy=p.h/2+(eng()?6:-4);R=Math.min(p.w*.5,p.h*.5)*(eng()?.98:.93);return true}
/* Distance from the middle for place i of n, as a share of R */
const rad=(i,n)=>n>1?.36+.38*i/(n-1):.36;
const breit=()=>Math.min(platz().w*.42,R*1.5);

/* Where each mission stands and how large it is */
function orte(ids,wo=form()){const n=ids.length,P0=new Map(),wx=breit(),r0=R*.148*Math.min(1,Math.sqrt(8/Math.max(1,n))),gr=i=>r0*(n>1?1.16-.34*i/(n-1):1.2),zeileY=(i,m=n)=>m>1?-R*.6+R*1.24*i/(m-1):0,hoehe=n>1?R*1.24/(n-1):R;
 if(wo==='kreis'){const nach=ids.map((id,i)=>({id,i,b:AREAS.indexOf(P.area(it(id)))})).sort((a,b)=>a.b-b.b||a.i-b.i);let w=0;const luft=.3,ges=n+luft*new Set(nach.map(q=>q.b)).size;nach.forEach((q,k)=>{if(k&&nach[k-1].b!==q.b)w+=luft;q.w=TAU*(w+.5)/ges-Math.PI*.62;w++;q.r=R*rad(q.i,n);q.g=gr(q.i)});
  for(let s=0;s<60;s++)for(const a of nach)for(const b of nach){if(a===b)continue;const dx=a.r*Math.cos(a.w)-b.r*Math.cos(b.w),dy=a.r*Math.sin(a.w)-b.r*Math.sin(b.w),l=Math.hypot(dx,dy),z=(a.g+b.g)*1.5;if(l<z){const v=Math.sign(Math.sin(a.w-b.w))||1,q=(z-l)/a.r*.12;a.w+=v*q;b.w-=v*q*a.r/b.r}}
  for(const q of nach)P0.set(q.id,{x:q.r*Math.cos(q.w),y:q.r*Math.sin(q.w),r:q.g});return P0}
 if(wo==='saeulen'){const sp=spalten(ids);const nah=Math.max(1,Math.ceil(R*.24/hoehe)),letzte=new Map();ids.forEach((id,i)=>{/* missions of one column whose rows are close to each other step aside */const k=gruppeVon(it(id)),v=letzte.get(k),n=v&&i-v.i<=nah?-(v.s||1):0;if(v&&n&&!v.s){v.s=-n;P0.get(v.id).x-=n*sp.b*.2}letzte.set(k,{i,s:n,id});P0.set(id,{x:sp.x(k)+n*sp.b*.2,y:zeileY(i),r:Math.min(gr(i),hoehe*.6,sp.b*.27)})});return P0}
 if(wo==='strom'){ids.forEach((id,i)=>{const m=B.von.get(id);P0.set(id,{x:m?.soll==null?wx:stromX(m.soll),y:zeileY(i),r:Math.min(gr(i),hoehe*.5)})});return P0}
 const k=orte(ids,'kreis');for(const id of ids){const r=rec('mb/n/'+id),o=k.get(id);P0.set(id,r&&Math.abs(r.x)<=1.2&&Math.abs(r.y)<=1.2?{x:r.x*wx,y:r.y*R*.72,r:o.r}:o)}return P0}
function spalten(ids){const l=[...new Set([...AREAS.filter(a=>ids.some(i=>gruppeVon(it(i))==='a:'+a)).map(a=>'a:'+a),...eigene().map(q=>q.id)])];if(!l.length)l.push('a:'+AREAS[0]);const wx=breit(),b=2*wx/l.length;return{l,b,x:k=>-wx+b*(Math.max(0,l.indexOf(k))+.5),bei:x=>l[clamp(Math.floor((x+wx)/b),0,l.length-1)]}}
const stromX=d=>-breit()+2*breit()*clamp(d/Dmax,-.05,1);

/* The moment something changed: positions and values glide there */
function baue(){if(!mass())return;B=O.bild(basis());Dmax=Math.max(60,...B.liste.map(m=>Math.max(m.soll??0,Math.min(m.p50??0,(m.soll??0)+200))))*1.04;const F=orte(B.ids),neu=new Map(),kr=form()==='kreis';
 for(const m of B.liste){const f=F.get(m.id),a=M.get(m.id);neu.set(m.id,{m,zu:{...f,h:m.p===null?-1:1-m.p},x:a?.x??f.x*.2,y:a?.y??f.y*.2,r:a?.r??f.r*.4,h:a?.h??0,a:a?.a??0,s:Mathe.siegel(m.t,5,9),tf:tiefen(m)})}
 M=neu;Z={kern:kr||form()==='frei'?{x:0,y:0,r:R*.105}:{x:0,y:-R*.86,r:R*.07},rand:kr?{z:0,r:R*.93,a:1}:{z:zt(Dmax)+60,r:R*1.12,a:.24}};if(!SCHAU)SCHAU={kern:{...Z.kern},rand:{...Z.rand}};tiefe=Math.max(240,zt(Dmax));if(fokus&&!M.has(fokus))fokus=null;if(wahl&&!M.has(wahl)&&!B.ruhend.some(x=>x.id===wahl))wahl=null;
 stoss=B.stoss||[];clearTimeout(baue.t);if(!B.stoss)baue.t=setTimeout(()=>{if(S.v!=='missionen'||!B)return;stoss=O.stoss(B);P.mod.boardLogos?.neu();an()},60);richte();c.setAttribute('aria-label',`Mission Board with ${pl(B.liste.length,'mission','missions')}. ${B.mit?`${B.sicher} of ${B.mit} will probably hold.`:''} Arrow keys turn it, plus and minus zoom, 0 shows the front.`)}
/* What lies behind a plate: stages as gates, steps around them, links between steps */
function tiefen(m){const T=today(),z=basis(),ver=m.ver*7,tag=x=>x.e?diffD(T,x.e)+(x.fix?0:ver):null,E=[],N=[],ix=new Map(),gast=Object.entries(z.um||{}).filter(([,q])=>q===m.id).map(([i])=>it(i)),weg=x=>Object.hasOwn(z.um||{},x.id)&&z.um[x.id]!==m.id;
 const dazu=(x,e,q,n)=>{const w=q*2.39996+(e?e.i*.9:0),d=tag(x)??(e?.d??null),f=x.st==='fertig',s=f?null:V()?.schritt(x.id,z),k={x,e,w,d,f,p:s?.p??null,los:d===null,spaet:!f&&d!==null&&d<0};if(f&&(d===null||d<-3))return;ix.set(x.id,k);N.push(k)};
 let q=0;for(const x of[...kids(m.id).filter(k=>k.st!=='geparkt'&&!weg(k)),...gast]){const l=P.leaves(x).filter(y=>y.id!==x.id&&!weg(y));if(kids(x.id).length){const ds=l.map(tag).filter(d=>d!==null),e={x,i:E.length,d:tag(x)??(ds.length?Math.max(...ds):m.soll),f:P.done(x),n:l.length};E.push(e);for(const y of l)dazu(y,e,q++)}else dazu(x,null,q++)}
 const L=[];for(const k of N)if(k.x.dp&&!k.f)for(const i of St().dpl(k.x))if(ix.has(i))L.push([ix.get(i),k]);return{E,N,L,ix}}

/* ==================== Camera ==================== */
/* Angle of the view in degrees. The pivot moves into the depth the further it turns, so the whole board stays in the frame. */
function richte(){const gi=blick.g*RAD,ni=blick.n*RAD,s=Math.abs(Math.sin(gi)),co=Math.abs(Math.cos(gi)),p=platz();let q=K.soll;q.gier=gi;q.nick=ni;
 if(fokus&&M.has(fokus)){const f=M.get(fokus),m=f.m,ze=zt(Math.max(m.soll??60,30));q.z=ze*.5*Math.min(1,s*1.2);const k=spreiz(q.z);q.x=f.zu.x*k;q.y=f.zu.y*k;const hx=Math.max(f.zu.r*2.4,ze*.5*s+f.zu.r*1.6*co);q.zoom=clamp(Math.min(p.w*.42/hx,p.h*.32/(f.zu.r*1.5)),.5,3.4)*blick.z}
 else{const b=form()==='kreis'?R:breit()*1.05,hx=b*co+tiefe*.55*s,hy=R*(1+tiefe/Holo.WEIT*s*.5)+tiefe*.35*Math.abs(Math.sin(ni));q.x=q.y=0;q.z=tiefe*.46*s*s;q.zoom=clamp(Math.min(1,p.w*.49/hx,p.h*.5/hy),.3,1)*blick.z}
 const r=$('#mbDreh');if(r&&document.activeElement!==r)r.value=Math.round(blick.g);an()}
const drehe=(g1,n1=blick.n)=>{blick.g=clamp(g1,-86,86);blick.n=clamp(n1,-62,62);richte()};
const front=()=>{fokus=null;blick={g:0,n:0,z:1};richte();leisteNeu()};
function tauche(id){fokus=id;wahl=id;blick={g:Math.abs(blick.g)>20?blick.g:46,n:blick.n||-12,z:1};richte();leisteNeu();P.mod.boardLogos?.neu()}
/* 0 from the front, 1 when the depth is open */
const offen=()=>{const w=Math.max(Math.abs(K.gier),Math.abs(K.nick)*1.15)/RAD;return weich((w-1.2)/11)};
const funke=(a=.4)=>{reiz=Math.max(reiz,a);an()};

/* ==================== Drawing ==================== */
const F=()=>Look.f,bF=m=>F().bereich[AREAS.indexOf(m.b)]||F().a;
const OFARBE=o=>o.ruhig?(o.k==='besser'?F().frei:o.k==='haelt'?F().gold:F().matt):o.s>=2?F().rot:F().hell;
/* One omen: its alchemical sign in a frame that tells how serious it is */
function omen(S0,o,x,y,z,r,a,t){const f=OFARBE(o);if(o.s>=3){S0.marke(x,y,z,r*1.62,3,-Math.PI/2+Math.sin(t*.9)*.06,f,a*.95,1.3);S0.marke(x,y,z,r*1.62,3,Math.PI/2+Math.sin(t*.9)*.06,f,a*.95,1.3)}else if(o.s===2)S0.marke(x,y,z,r*1.55,4,0,f,a*.95,1.4);else if(o.s===1&&!o.ruhig)S0.marke(x,y,z,r*1.45,22,0,f,a*.45,1);
 S0.zeichen(O.zeichen(o.k).d,x,y,z,r*(o.s>=2?.78:.84),f,a,Math.max(1.2,r*.13),1)}
/* The three places for omens beside a plate, on the side away from the middle */
const richtung=q=>form()!=='kreis'?0:S.mbL?q.x<0?Math.PI:0:Math.atan2(q.y,q.x);
function omenOrte(q){const w0=richtung(q),rr=q.r*1.62+6,st=Math.min(.95,Math.max(.62,(omenR(q)*3.3)/rr));return[0,1,-1].map(k=>[q.x+rr*Math.cos(w0+k*st),q.y+rr*Math.sin(w0+k*st)])}
const omenR=q=>clamp(q.r*.25,8,15)*Math.min(1,1.5/K.zoom);
/* Every kind once: the tip of a sign names all of them */
const zeige=m=>{const l=m.omen.filter((o,i)=>o.k!=='probe'&&m.omen.findIndex(z=>z.k===o.k)===i&&!(o.k==='haelt'&&m.omen.some(z=>!z.ruhig&&z.s>=1&&z.k!=='haelt')));return l};

function plane(S0,a,t){/* time planes */if(a<.02)return;const f=F(),l=B.monate.filter((m,i)=>m.a<=Dmax&&(i<13||i%3===0)),wx=form()==='kreis'?R*.93:breit()*1.08;let alt=null,wort=null;
 l.forEach((m,i)=>{const z=zt(Math.max(0,m.a)),k=spreiz(z),r=wx*k,al=a*(.5-.32*i/l.length),v=m.hat>.5?Math.min(1.6,m.h/m.hat):0;
  st.ring(0,0,z,r,f.kante,al*.8,.8,0,[2,7]);if(v>.01){const rot=m.voll;st.bogen(0,0,z,r,.5,.5+Math.min(1,v)*.5,rot?f.rot:f.a,al*(rot?1.6:1.25),rot?2:1.5,rot?1.3:.7);if(rot)st.bogen(0,0,z,r*1.022,.5,.5+Math.min(1,v-.0)*.5,f.rot,al*1.2,1,1,[3,5])}
  const zi=O.monat(m.v),w=-Math.PI*.23,x=r*Math.cos(w),y=r*Math.sin(w);if(zi)st.zeichen(zi.d,x,y,z,R*.036*k,m.voll?f.rot:f.hell,al*1.5,1.1,.6);if(a>.3){const q=K.p(x,y,z);treffer.push({art:'monat',m,x:q[0],y:q[1],r:14})}
  /* Ground line, the floor of the hologram */
  const yB=R*.99*k;st.strich([[-r,yB,z],[r,yB,z]],m.voll?f.rot:f.kante,al*.9,.8,0);if(alt)for(const u of[-1,-.5,0,.5,1])st.strich([[u*alt.r,alt.y,alt.z],[u*r,yB,z]],f.kante,al*.55,.7,0);alt={r,y:yB,z};
  if(a>.5)for(const q of M.values()){const s=q.m.mon[m.i];if(s>=.5){const kk=spreiz(z);st.ring(q.x*kk,q.y*kk,z,clamp(Math.sqrt(s)*R*.013,2,q.r*.9)*kk,bF(q.m),al*1.3*dimm(q.m.id),1.1,.7)}}
  if(S.mbL&&a>.5){const q=K.p(x,y,z);if(wort&&Math.hypot(q[0]-wort[0],(q[1]-wort[1])*3)<62)return;wort=q;g.globalAlpha=Math.min(1,a*(m.voll?1:.8));g.fillStyle=m.voll?f.rot:f.tinte;g.font='500 11px "Martian Mono",monospace';g.fillText(P.fMon?P.fMon(m.v).slice(0,3)+' '+m.v.slice(2,4):m.v.slice(0,7),q[0]+13,q[1]+4)}})}
const dimm=id=>fokus?id===fokus?1:.12:wahl?id===wahl||nahe(wahl,id)?1:.42:1;
const nahe=(a,b)=>stoss.some(s=>s.von===a&&s.nach===b||s.von===b&&s.nach===a)||B.baender.some(s=>s.von===a&&s.nach===b||s.von===b&&s.nach===a);

/* What lies behind one plate */
function strang(q,a,t){const f=F(),m=q.m,fb=bF(m),da=dimm(m.id)*q.a,al=a*da;if(al<.02)return;const ze=m.soll===null?zt(60):zt(Math.max(0,m.soll)),pos=(z,w=0,r=0)=>{const k=spreiz(z);return[(q.x+r*Math.cos(w))*k,(q.y+r*Math.sin(w))*k,z]};
 /* Two strands wind to the target date, the axis runs between them */
 st.strich([pos(0),pos(ze)],fb,al*.35,1,.5);const n=Math.max(12,Math.round(ze/11));for(const v of[0,Math.PI]){const L=[];for(let i=0;i<=n;i++){const z=ze*i/n;L.push(pos(z,v+z*.021+t*.25,q.r*.2))}st.strich(L,fb,al*(v?.5:.85),v?1:1.6,.95)}
 /* The gate at the end: the target date */
 if(m.soll!==null){const p=pos(ze),k=spreiz(ze),fz=m.ueber||m.p!==null&&V().feinde(m.p)?f.rot:f.gold;st.stern(p[0],p[1],ze,q.r*.86*k,Holo.STERN[AREAS.indexOf(m.b)],-t*.1,fz,al*.8,1.3,1);st.ring(p[0],p[1],ze,q.r*.98*k,fz,al*.9,1.7,1.2);const s=K.p(p[0],p[1],ze);if(a>.35&&da>.3)treffer.push({art:'ziel',m,x:s[0],y:s[1],r:Math.max(10,q.r*.5*s[2])});
  st.strich([[p[0],p[1]+q.r*k,ze],[p[0],R*.99*k,ze]],fz,al*.3,.8,0,[2,5])}
 /* The ends of the calculated runs, from the earliest to the latest: rings are dense where it probably ends */
 if(m.e&&m.e.length&&m.p50!==null){const L=m.e.length;for(let i=1;i<12;i++){const d=m.e[Math.floor(L*i/12)];if(d>Dmax*1.5)continue;const z=zt(d),p=pos(z),nach=m.soll!==null&&d>Math.max(6,m.soll);st.ring(p[0],p[1],z,q.r*(.34+.05*Math.sin(i))*spreiz(z),nach?f.rot:f.hell,al*(i===6?.95:.34),i===6?1.8:1,i===6?1:.4)}if(m.spaet&&m.p50<Dmax*1.5)st.strich([pos(ze),pos(zt(m.p50))],f.rot,al*.9,1.6,1.2,[5,4])}
 /* Stages and steps */
 for(const e of q.tf.E){if(e.d===null)continue;const z=zt(Math.max(-30,e.d)),p=pos(z),k=spreiz(z),r=q.r*.7*k;st.ring(p[0],p[1],z,r,e.f?f.matt:fb,al*(e.f?.35:.8),e.f?.8:1.4,.8);for(let i=0;i<4;i++)st.bogen(p[0],p[1],z,r*1.12,(i/4+t*.02*(e.i%2?1:-1)+9)%1,(i/4+t*.02*(e.i%2?1:-1)+9)%1+.09,fb,al*.7,2,.5);
  if(a>.3&&da>.3){const s=K.p(p[0]+r*.72,p[1]-r*.72,z);treffer.push({art:'etappe',m,e,x:s[0],y:s[1],r:11,zieh:!e.f&&e.x});st.marke(p[0]+r*.72,p[1]-r*.72,z,4.4,6,t*.3,e.f?f.matt:fb,al,1.4,e.f?.5:.15)}}
 const ort=k=>{const z=k.los?ze+26:zt(Math.max(-60,k.d)),r=q.r*(.62+.14*Math.sin(k.w*3))+(k.los?6:0);return pos(z,k.w+(k.los?t*.3:0),r)};
 for(const[u,v]of q.tf.L)st.strich([ort(u),ort(v)],f.hell,al*.35,.9,.4);
 for(const k of q.tf.N){const p=ort(k),gross=clamp(2.4+Math.sqrt(k.x.h||2)*.85,3,8.5),gef=k.p!==null&&V().feinde(k.p)>0&&!k.f,fz=k.f?f.matt:k.spaet||gef?f.rot:fb,sicht=k.spaet?Math.max(al,.55*da):al;if(k.e&&k.e.d!==null&&!k.f){const zz=zt(Math.max(-30,k.e.d)),e=pos(zz,k.w,q.r*.7);st.strich([p,e],fb,al*.24,.7,0)}
  if(k.spaet)st.marke(p[0],p[1],p[2],gross*1.2,3,-Math.PI/2,f.rot,sicht,1.5,.35);else if(k.f)st.punkt(p[0],p[1],p[2],1.8,f.matt,al*.7);else{st.marke(p[0],p[1],p[2],gross,4,0,fz,al,1.4,k.x.st==='laeuft'?.85:.14);if(gef)st.marke(p[0],p[1],p[2],gross*1.75,3,-Math.PI/2+t*.5,f.rot,al*.75,1)}
  if((a>.3||k.spaet)&&da>.3){const s=K.p(p[0],p[1],p[2]);treffer.push({art:'schritt',m,k,x:s[0],y:s[1],r:Math.max(8,gross*s[2]+3),zieh:!k.f&&k.x})}}}

/* One plate on the board */
function platte(q,i,t,zu){const f=F(),m=q.m,fb=bF(m),a=dimm(m.id)*q.a,z=q.z||0,x=q.x,y=q.y,r=q.r,an0=S.mbA?1:1,o=weich((zu-i*.09)/.75);if(a<.02||o<=0)return;const gef=m.p!==null&&V().feinde(m.p)>0,sel=wahl===m.id,puls=.5+.5*Math.sin(t*2.1+i);
 /* Seal, its square and the star of the area */
 st.stern(x,y,z,r*.99,Holo.STERN[AREAS.indexOf(m.b)],t*.05*(i%2?1:-1)+(1-o)*2,fb,a*.42*o,1,.7);const L=q.s;g.globalAlpha=a*.4*o;g.fillStyle=fb;for(let u=0;u<5;u++)for(let v=0;v<5;v++){const p=K.p(x+(u/2-1)*r*.5,y+(v/2-1)*r*.5,z);g.fillRect(p[0]-.8,p[1]-.8,1.6,1.6)}
 st.siegel(L,x,y,z,r*.5,f.hell,a,clamp(r*.045,1.5,2.8),1.25,o);
 /* Chance of keeping the date: the arc holds, the rest is broken */
 const rr=r*1.06,hl=clamp(q.h);st.ring(x,y,z,r*.93,fb,a*.5*o,.9,0);if(q.h>=0){st.bogen(x,y,z,rr,0,hl*o,fb,a,clamp(r*.075,2.4,4.6),1.3);if(hl<.995&&o>=1)st.bogen(x,y,z,rr,Math.min(1,hl+.012),.992,f.rot,a*(gef?.95:.6),gef?2.2:1.2,gef?1.2:.4,gef?[3,4]:[1.5,6])}else st.ring(x,y,z,rr,f.matt,a*.8,1.2,.4,[2,6]);
 /* Beads: steps, done ones filled */
 const n=m.ges;if(n&&n<=36)for(let k=0;k<n;k++){const w=TAU*(k+.5)/n-Math.PI/2,p=K.p(x+r*1.24*Math.cos(w),y+r*1.24*Math.sin(w),z);g.globalAlpha=a*(k<m.d?.95:.42)*o;g.fillStyle=k<m.d?f.hell:fb;const s=(k<m.d?1.7:1.1)*Math.max(.7,p[2]);g.beginPath();g.arc(p[0],p[1],s,0,TAU);g.fill()}else if(n)st.bogen(x,y,z,r*1.24,0,m.d/n,f.hell,a*.8*o,1.6,.5);
 if(sel){for(let k=0;k<3;k++)st.bogen(x,y,z,r*1.42,(k/3+t*.05)%1,(k/3+t*.05)%1+.2,f.hell,a*(.6+.3*puls),1.6,1.2)}
 /* Priority as rods */
 const nu=Holo.maya(m.rang+1),e=clamp(r*.095,3.2,6),yy=y-r*1.4-e*.4;for(const[u,v]of nu.p)st.punkt(x+u*e*1.5,yy+v*e*1.5,z,e*.4,f.hell,a*o);if(nu.b.length)st.viele(nu.b.map(([u,v,w])=>[[x+u*e*1.3,yy+w*e*1.5,z],[x+v*e*1.3,yy+w*e*1.5,z]]),f.hell,a*o,Math.max(1.6,e*.36),.6);
 const p=K.p(x,y,z);treffer.push({art:'mission',m,id:m.id,x:p[0],y:p[1],r:Math.max(20,r*1.15*p[2]),zieh:it(m.id)});
 /* Omens, and the threat as a small chess piece */
 if(o<1)return;const l=zeige(m),mal=M.size>10?2:3,or=omenR(q),wo=omenOrte(q);l.slice(0,mal).forEach((om,k)=>{const[ox,oy]=wo[k],b=om.s>=3?.72+.28*puls:1;omen(st,om,ox,oy,z,or,a*b,t);const s=K.p(ox,oy,z);treffer.push({art:'omen',m,o:om,x:s[0],y:s[1],r:Math.max(Look.handy()?16:12,or*1.5*s[2])})});
 if(l.length>mal){const w0=richtung(q),rd=r*1.62+6+or*2.1;for(let k=0;k<Math.min(5,l.length-mal);k++)st.punkt(x+rd*Math.cos(w0+(k-(Math.min(5,l.length-mal)-1)/2)*.09),y+rd*Math.sin(w0+(k-(Math.min(5,l.length-mal)-1)/2)*.09),z,1.2,l[k+mal].s>=2?f.rot:f.hell,a*.8)}
 /* Better or worse than a moment ago */
 if(q.d&&t-q.dt<1.6){const u=(t-q.dt)/1.6;st.ring(x,y,z,r*(1.2+u*1.3),q.d>0?f.frei:f.rot,(1-u)*.9*a,2.4*(1-u)+.4,1.5)}}

function kern(t,zu){const f=F(),q=SCHAU.kern,o=weich(zu/.8),h=B.alle??B.halten??0;st.koerper(q.x,q.y,0,q.r*o,ruhig()?.7:t*.22,h,f.hell,f.rot,.85*(fokus?.2:1),1.3);st.ring(q.x,q.y,0,q.r*1.32,f.kante,.8*(fokus?.2:1),1,0);if(B.halten!==null)st.bogen(q.x,q.y,0,q.r*1.32,0,B.halten*o,f.a,.95*(fokus?.2:1),2.6,1.2);
 const p=K.p(q.x,q.y,0);treffer.push({art:'kern',x:p[0],y:p[1],r:q.r*1.3*p[2]});B.kern.forEach((k,i)=>{const w=Math.PI*(.5+(i-(B.kern.length-1)/2)*.42),r=q.r*1.32+13;omen(st,k,q.x+r*Math.cos(w),q.y+r*Math.sin(w),0,9,fokus?.15:.95,t);const s=K.p(q.x+r*Math.cos(w),q.y+r*Math.sin(w),0);treffer.push({art:'kernomen',o:k,x:s[0],y:s[1],r:14})})}
/* The rim: two circles, the signs of the work between them, and as marks the next ninety days with their hours */
function rand(t,zu){const f=F(),q=SCHAU.rand,o=weich(zu/1.1),a=q.a*o*(fokus?.25:1),z=q.z,k=spreiz(z),r=q.r*k;if(a<.02)return;st.ring(0,0,z,r,f.a,a*.55,1.1,.6);st.ring(0,0,z,r*1.085,f.a,a*.4,1,.4);st.ring(0,0,z,r*1.1,f.kante,a*.7,.8,0);
 const n=28,dr=ruhig()?0:t*.012,l=RAND();for(let i=0;i<n;i++){const w=TAU*i/n+dr;st.zeichen(l[i%l.length].d,r*1.042*Math.cos(w),r*1.042*Math.sin(w),z,r*.024,f.a,a*.62,1,0,true,w+Math.PI/2)}
 if(form()==='kreis'){st.stern(0,0,z,r,[12,5],-dr*.7,f.kante,a*.33,.8,0);st.stern(0,0,z,r*.62,[7,2],dr*1.3,f.kante,a*.3,.8,0)}
 const T=O.neunzig(B),gut=[],zuviel=[];T.forEach((d,i)=>{const w=TAU*(i+.5)/T.length-Math.PI/2,la=Math.min(1.6,d.h/3),r1=r*.985,r2=r1-r*(.012+.034*la),p=[[r1*Math.cos(w),r1*Math.sin(w),z],[r2*Math.cos(w),r2*Math.sin(w),z]];(d.h>d.hat+.01?zuviel:gut).push(p)});st.viele(gut,f.hell,a*.5,1,0);st.viele(zuviel,f.rot,a*.95,1.4,.6);if(z<1)treffer.unshift({art:'rand',x:K.p(0,0,z)[0],y:K.p(0,0,z)[1],ring:r*.965*K.p(0,0,z)[2],r:0})}
const RAND=()=>P.memo('mb-rand',()=>['calcination, Aries','congelation, Taurus','fixation, Gemini','solution, Cancer','digestion, Leo','distillation, Virgo','sublimation, Libra','separation, Scorpio','ceration, Sagittarius','fermentation, Capricorn','multiplication, Aquarius','projection, Pisces','gold, Sun','silver, Moon','quicksilver, Mercury','copper, Venus','iron, Mars','tin, Jupiter','lead, Saturn','sulfur','salt','antimony','vitriol','sal ammoniac','caput mortuum','aqua fortis','lodestone','ouroboros'].map(n=>Zeichen.LISTE.find(z=>z.n===n)).filter(Boolean));

/* Thread through all missions in the order of their priority, links and collisions */
function verbinde(t,zu){const f=F(),l=B.ids.map(i=>M.get(i)).filter(Boolean),o=weich((zu-.5)/.8);if(o<=0)return;const fa=fokus?.15:1;
 const Q=[[SCHAU.kern.x,SCHAU.kern.y,0],...l.map(q=>[q.x,q.y,0])];for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i],r1=i===1?SCHAU.kern.r*1.35:l[i-2].r*1.28,r2=l[i-1].r*1.28,d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<r1+r2+4)continue;const u=[(b[0]-a[0])/d,(b[1]-a[1])/d],p=[a[0]+u[0]*r1,a[1]+u[1]*r1,0],e=[b[0]-u[0]*r2,b[1]-u[1]*r2,0];st.strich([p,e],f.a,.42*o*fa*(wahl?.5:1),1.1,.7,[1.5,6]);if(!ruhig()){const k=(t*.35-i*.22)%1.6;if(k>0&&k<1)st.punkt(mix(p[0],e[0],k),mix(p[1],e[1],k),0,2,f.hell,.9*o*fa)}}
 for(const s of B.baender){const a=M.get(s.von),b=M.get(s.nach);if(!a||!b)continue;const om=b.m.omen.find(z=>z.k==='wartet'&&z.bei===s.von),rot=om&&om.s>=2,al=Math.min(dimm(s.von),dimm(s.nach)),L=[],mx=(a.x+b.x)/2-(b.y-a.y)*.2,my=(a.y+b.y)/2+(b.x-a.x)*.2;for(let i=0;i<=20;i++){const k=i/20,u=1-k;L.push([u*u*a.x+2*u*k*mx+k*k*b.x,u*u*a.y+2*u*k*my+k*k*b.y,-70*4*k*u])}
  st.strich(L.slice(2,-2),rot?f.rot:s.probe?f.frei:f.gold,al*.85*o,1.5,1,s.probe?[5,5]:null);const k=ruhig()?.62:(t*.3)%1,p=L[Math.floor(2+k*16)];st.marke(p[0],p[1],p[2],5,3,Math.atan2(b.y-a.y,b.x-a.x),rot?f.rot:f.gold,al*o,1.4,.7);const q=L[10];st.zeichen(O.zeichen('wartet').d,q[0],q[1],q[2],8,rot?f.rot:f.gold,al*o,1.4,1);const w=K.p(q[0],q[1],q[2]);treffer.push({art:'band',s,om,x:w[0],y:w[1],r:14})}
 for(const s of stoss.slice(0,6)){const a=M.get(s.von),b=M.get(s.nach);if(!a||!b||zug?.art==='mission'&&zug.an)continue;const al=Math.min(dimm(s.von),dimm(s.nach))*clamp(.35+s.d/60,.4,1),d=Math.hypot(b.x-a.x,b.y-a.y)||1,u=[(b.x-a.x)/d,(b.y-a.y)/d],saat=s.von+s.nach+(ruhig()?1:Math.floor(t*7)),p=[a.x+u[0]*a.r*1.15,a.y+u[1]*a.r*1.15,-8],e=[b.x-u[0]*b.r*1.15,b.y-u[1]*b.r*1.15,-8],hz=ruhig()?1:Math.sin(t*1.7+s.d)>.1?1:.4;
  const mi=st.blitz(p,e,saat,f.rot,Math.min(1,al*1.15)*hz*o,s.d>=20?2:1.4,.14);const mx=(p[0]+e[0])/2,my=(p[1]+e[1])/2;omen(st,{k:'kollision',s:s.d>=40?3:s.d>=20?2:1},mx,my,-8,9,al*o,t);const w=K.p(mx,my,-8);treffer.push({art:'stoss',s,x:w[0],y:w[1],r:15})}}

/* In a trial: where every mission really stands */
function geister(t){if(!probe()||O.leer(basis()))return;const f=F(),l=O.ids(),O0=orte(l.filter(i=>B.von.has(i)||it(i)));for(const[id,o]of O0){const q=M.get(id);st.ring(o.x,o.y,0,o.r*1.06,f.frei,.4,1.1,.4,[3,6]);if(q&&Math.hypot(q.x-o.x,q.y-o.y)>8)st.strich([[o.x,o.y,0],[(o.x+q.x)/2,(o.y+q.y)/2,-40],[q.x,q.y,0]],f.frei,.45,1.1,.6,[2,6])}}
/* Columns, rows and time marks of the formations */
function geruest(t,zu){const f=F(),o=weich((zu-.2)/.8)*(fokus?.2:1),wx=breit(),wo=form();if(wo==='saeulen'){const sp=spalten(B.ids);sp.l.forEach((k,i)=>{const x=-wx+sp.b*i,a=k.startsWith('a:')?AREAS.indexOf(k.slice(2)):-1,fb=a<0?f.hell:f.bereich[a],mx=x+sp.b/2,wahlS=zug?.an&&zug.art==='mission'&&zug.spalte===k;st.viele([[[x+6,-R*.72,0],[x+6,R*.74,0]],[[x+sp.b-6,-R*.72,0],[x+sp.b-6,R*.74,0]]],fb,(wahlS?.9:.22)*o,wahlS?1.8:1,.5);
   if(a>=0)st.stern(mx,R*.86,0,R*.045,Holo.STERN[a],t*.1,fb,.9*o,1.5,1);else{st.marke(mx,R*.86,0,R*.04,4,0,fb,.9*o,1.5,.1);st.marke(mx,R*.86,0,R*.022,4,0,fb,.9*o,1.2)}st.ring(mx,R*.86,0,R*.062,fb,.5*o,1,0);const p=K.p(mx,R*.86,0);treffer.push({art:'spalte',k,x:p[0],y:p[1],r:18})})}
 if(wo==='strom'){st.strich([[-wx,R*.8,0],[wx,R*.8,0]],f.a,.6*o,1.2,.7);for(const m of B.monate){if(m.a>Dmax)break;const x=stromX(m.a);st.strich([[x,-R*.72,0],[x,R*.8,0]],m.voll?f.rot:f.kante,(m.voll?.55:.35)*o,1,0,m.voll?null:[2,6]);const zi=O.monat(m.v);if(zi&&(Dmax<460||m.i%3===0))st.zeichen(zi.d,x,R*.86,0,R*.022,m.voll?f.rot:f.a,.9*o,1.1,.5);const p=K.p(x,R*.86,0);treffer.push({art:'monat',m,x:p[0],y:p[1],r:12})}
  for(const q of M.values())if(q.m.p50!==null&&q.m.soll!==null){const x=stromX(Math.min(q.m.p50,Dmax*1.02)),sp=q.m.spaet;st.strich([[q.x,q.y,0],[x,q.y,0]],sp?f.rot:f.frei,.55*o*dimm(q.m.id),1.3,.6,[4,4]);st.marke(x,q.y,0,5,4,0,sp?f.rot:f.frei,.9*o*dimm(q.m.id),1.4,.4)}}
 if((wo==='saeulen'||wo==='strom')&&M.size>1)for(const id of B.ids){const q=M.get(id);if(q)st.strich([[-wx-4,q.zu.y,0],[-wx+6,q.zu.y,0]],f.hell,.7*o,1.4,.3)}}
/* Parked missions rest at the edge of the picture, they do not turn */
function ruhe(t){const f=F(),l=B.ruhend.slice(0,8),r=eng()?13:16,x=eng()?26:34,y0=platz().h-(eng()?70:46),zu=zug?.an&&zug.art==='mission';if(!l.length&&!zu)return;s0.ring(x,y0,0,r,zu&&zug.dock?f.hell:f.matt,zu?1:.6,zu&&zug.dock?2.4:1.2,zu?1.2:.3);s0.zeichen(O.zeichen('ruhend').d,x,y0,0,r*.62,zu&&zug.dock?f.hell:f.matt,.9,1.5,.6);treffer.push({art:'dock',x,y:y0,r:r+8});
 l.forEach((x0,i)=>{const y=y0-(i+1)*(r*2.5),b=P.area(x0),fb=f.bereich[AREAS.indexOf(b)];if(zug?.an&&zug.id===x0.id)return;s0.stern(x,y,0,r*.95,Holo.STERN[AREAS.indexOf(b)],0,fb,.4,1,0);s0.siegel(Mathe.siegel(x0.t,5,9),x,y,0,r*.5,f.matt,.9,1.3,.4);s0.ring(x,y,0,r,fb,wahl===x0.id?.95:.4,1,wahl===x0.id?1:0,[3,4]);treffer.push({art:'ruhend',x0,id:x0.id,x,y,r:r+5,zieh:x0})})}

/* A plate or a part that is being dragged */
function gezogen(t){if(!zug?.an||!zug.p)return;const f=F(),[x,y]=zug.p;if(zug.art==='schritt'){st.marke(x,y,0,9,4,t,f.hell,1,1.8,.4);if(zug.q)st.strich([[zug.q.x,zug.q.y,0],[x,y,0]],f.hell,.7,1.2,1,[3,5])}
 if(zug.auf&&M.has(zug.auf)){const q=M.get(zug.auf);st.ring(q.x,q.y,0,q.r*1.5,f.gold,.95,2.4,1.6);st.ring(q.x,q.y,0,q.r*1.62,f.gold,.6,1,1,[4,5]);if(zug.art==='mission')st.zeichen(O.zeichen('wartet').d,q.x,q.y-q.r*1.9,0,11,f.gold,1,1.7,1.3)}
 if(zug.art==='mission'&&form()==='kreis'&&zug.j!==undefined&&!zug.auf&&!zug.dock){const n=B.ids.length+(zug.neu?1:0),r=R*rad(zug.j,n);st.ring(0,0,0,r,f.hell,.6,1.3,1,[2,5])}}

let leer0=true;
function male(jetzt){lauf=null;if(S.v!=='missionen'||!c.isConnected||!B)return;frisch();const ru=ruhig(),dt=Math.min(80,jetzt-(tl||jetzt));tl=jetzt;const t=ru?9.4:jetzt*.001,zu=ru?9:(jetzt-t0)*.001;treffer=[];
 let regt=K.geh(dt,ru);for(const q of M.values()){const f=ru?1:1-Math.exp(-dt/(zug?.an?90:170));if(zug?.an&&zug.id===q.m.id&&zug.p&&zug.art==='mission'){q.x=zug.p[0];q.y=zug.p[1];q.z=-26}else{q.x+=(q.zu.x-q.x)*f;q.y+=(q.zu.y-q.y)*f;q.z=(q.z||0)*(1-f)}q.r+=(q.zu.r-q.r)*f;q.h+=(q.zu.h-q.h)*f;q.a+=(1-q.a)*f}
 for(const k of['kern','rand'])for(const e in Z[k]){const v=Z[k][e]-SCHAU[k][e];SCHAU[k][e]+=v*(ru?1:1-Math.exp(-dt/220))}reiz*=Math.exp(-dt/260);
 /* A slight sway and the pointer hint at the depth without anyone turning it */
 const g0=K.gier,n0=K.nick;if(!ru&&!zug){K.gier+=(Math.sin(t*.31)*.9+(zeiger&&!Look.handy()?(zeiger[0]/W-.5)*4.2:0))*RAD*(fokus?.6:1);K.nick+=(Math.cos(t*.23)*.5-(zeiger&&!Look.handy()?(zeiger[1]/H-.5)*2.6:0))*RAD}K.stell();
 g.setTransform(D,0,0,D,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);const f=F(),a=offen();
 {const p=platz(),v=g.createRadialGradient(K.ox,K.oy,0,K.ox,K.oy,Math.max(p.w,p.h)*.62);v.addColorStop(0,f.dunkel+'e6');v.addColorStop(.62,f.dunkel+'c4');v.addColorStop(1,f.dunkel+'66');g.fillStyle=v;g.fillRect(0,0,W,H)}
 /* Ground under the plates, so that nothing shines through from behind */
 st.kern=s0.kern=f.hell;st.schein=s0.schein=f.a;g.globalCompositeOperation='lighter';g.lineJoin='round';rand(t,zu);const tie=Math.max(a,form()==='kreis'?.16:.07);plane(st,tie*weich((zu-.4)/.8),t);for(const id of B.ids){const q=M.get(id);if(q)strang(q,tie*weich((zu-.6)/.8),t)}
 g.globalCompositeOperation='source-over';for(const q of M.values()){const p=K.p(q.x,q.y,q.z||0);g.globalAlpha=.62*q.a*dimm(q.m.id)*(1-.55*a);g.fillStyle=f.dunkel;g.beginPath();g.ellipse(p[0],p[1],Math.max(1,q.r*p[2]*Math.abs(Math.cos(K.gier))),Math.max(1,q.r*p[2]*Math.abs(Math.cos(K.nick))),0,0,TAU);g.fill()}
 g.globalCompositeOperation='lighter';geruest(t,zu);geister(t);kern(t,zu);verbinde(t,zu);B.ids.forEach((id,i)=>{const q=M.get(id);if(q)platte(q,i,t,zu)});gezogen(t);ruhe(t);
 /* Threat as a chess piece, small and at the foot of the plate */
 g.globalCompositeOperation='source-over';if(V())for(const q of M.values()){const n=q.m.p===null?0:V().feinde(q.m.p);if(!n||zu<1.4)continue;const w=form()==='kreis'?Math.atan2(q.y,q.x)+(q.x<0?-1:1)*Math.PI*.56:Math.PI,p=K.p(q.x+q.r*1.46*Math.cos(w),q.y+q.r*1.46*Math.sin(w)+q.r*.2,q.z||0),s=clamp(q.r*.085,2.6,4.6)*p[2],art=Figuren.HEER[n][0];g.globalAlpha=1;Figuren.male(g,art,p[0],p[1],s,f,.9*q.a*dimm(q.m.id));treffer.push({art:'figur',m:q.m,n,x:p[0],y:p[1]-s*2,r:13})}
 if(reiz>.02&&!ru){g.globalCompositeOperation='lighter';const r=Mathe.rng(Math.floor(jetzt/50));for(let i=0;i<7;i++){const y=r()*H,h1=1+r()*9*reiz;g.globalAlpha=reiz*.5*r();g.fillStyle=r()<.5?f.rot:f.a;g.fillRect(0,y,W,h1)}}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';K.gier=g0;K.nick=n0;
 if(!zug)for(const q of M.values()){q.sx=0}tasten();if(typeof MutationObserver!=='undefined')c.dataset.fertig=1;
 if(!ru)lauf=Look.spaeter(male,regt||zug||zu<2.6||reiz>.05||jetzt-akt<900?0:40);else if(regt)an();male.ms=performance.now()-jetzt}
/* Starts the picture if it stands still */
function an(){akt=performance.now();if(lauf){if(ruhig())return;Look.halt(lauf);lauf=null}lauf=Look.spaeter(male,0)}

/* ==================== Buttons under the light ====================
   For keyboard and screen readers every mission is a real button. With Logos they show their names. */
function tasten(){for(const b of $$('.mb-t')){const q=M.get(b.dataset.id);if(!q)continue;const p=K.p(q.x,q.y,q.z||0),r=q.r*1.3*p[2];b.style.transform=`translate(${(p[0]-r).toFixed(1)}px,${(p[1]-r).toFixed(1)}px)`;b.style.width=b.style.height=(2*r).toFixed(1)+'px'}}
const satzM=m=>`Mission ${m.rang+1}: ${m.t}. ${AREA[m.b]}. ${m.p===null?'No forecast.':m.ueber?'Its date has passed.':fP(1-m.p)+' chance of keeping '+fD(addD(today(),m.soll))+'.'} ${m.omen.filter(o=>!o.ruhig).slice(0,3).map(o=>o.name||O.ART[o.k][1]).join(', ')}`;

/* ==================== Tips: what a sign means ==================== */
const zeileP=m=>m.p===null?'No date to hold yet':m.ueber?'Its date has passed':`${fP(1-m.p)} chance of keeping ${fD(addD(today(),m.soll))}`;
function tip(z){if(!z)return'';const m=z.m;switch(z.art){
 case'mission':return`${m.t}\nMission ${m.rang+1} of ${B.liste.length}, ${AREA[m.b]}\n${zeileP(m)}\n${m.d} of ${pl(m.ges,'step','steps')} done, ${std(m.h)} left${zug?'':`\n${P.grob?'Tap to select, hold and drag to move':'Click to select, drag to move, double-click to dive in'}`}`;
 case'omen':case'kernomen':return`${z.o.name||O.ART[z.o.k][1]}\n${m?m.t+'\n':''}${m?m.omen.filter(o=>o.k===z.o.k).map(o=>o.t).join('\n'):z.o.t}`;
 case'figur':return`Threat level ${Figuren.stufe(z.n)} of 6: ${Figuren.ART[Figuren.stufe(z.n)-1].name.toLowerCase()}\n${m.t}\n${m.ueber?'Its date has passed':fP(m.p)+' chance of missing its date'}`;
 case'kern':return`The whole board\n${B.mit?`${B.sicher} of ${pl(B.mit,'mission','missions')} will probably hold`:'No mission has a date yet'}${B.alle!==null?`\n${Math.round(B.alle*100)}% of the calculated runs have enough hours for all of them at once`:''}\n${std(B.offenH)} of work, ${std(B.std)} a week`;
 case'schritt':{const k=z.k,s=k.x;return`${s.t}\n${m.t}\n${k.f?'Done':s.e?(k.spaet?'Overdue since ':'Due on ')+fD(s.e):'No deadline of its own'}${s.h?`, ${std(s.h)}`:', no estimate'}${k.p!==null&&!k.spaet?`\n${fP(k.p)} chance of missing it`:''}${k.f?'':'\nDrag it to another mission to move it there'}`}
 case'etappe':return`${z.e.x.t}\nStage of ${m.t}\n${pl(z.e.n,'step','steps')}${z.e.f?', done':z.e.x.e?', until '+fD(z.e.x.e):''}`;
 case'ziel':return`${fD(addD(today(),m.soll))}\nTarget date of ${m.t}${m.p50!==null&&m.p50<3650?`\nIn half of the runs done by ${fD(addD(today(),m.p50))}`:''}`;
 case'monat':return`${z.m.t}\n${std(z.m.h)} planned, ${std(z.m.hat)} available${z.m.voll?'\nMore than you have':''}`;
 case'band':return`${it(z.s.nach).t}\nwaits for ${it(z.s.von).t}${z.om?'\n'+z.om.t:''}`;
 case'stoss':return`${it(z.s.nach).t}\nfights ${it(z.s.von).t} for the same hours\nEnough hours in ${Math.round(z.s.mit)}% of the runs, without the other in ${Math.round(z.s.ohne)}%`;
 case'spalte':return`${gName(z.k)}\n${z.k.startsWith('a:')?'Area of the planner':'Your own group'}. Drop a mission here to move it.`;
 case'ruhend':return`${z.x0.t}\nParked. Drag it onto the board to resume it.`;case'dock':return'Parked missions\nDrop a mission here to park it';
 case'rand':{const d=z.tag;return d?`${P.fDw(d.d)}\n${std(d.h)} planned, ${std(d.hat)} available`:''}}return''}
/* What the change being dragged would do */
function tipZug(){const m=zug.id&&(B.von.get(zug.id)||null),x=it(zug.id),l=[x.t];if(zug.art==='schritt'){l.push(zug.auf?`Move to “${it(zug.auf).t}”`:'Drop it on another mission')}
 else if(zug.dock)l.push('Drop here to park it');else if(zug.auf)l.push(`Drop on “${it(zug.auf).t}” to link them`);else{if(form()!=='frei'&&zug.n)l.push(`Priority ${zug.j+1} of ${zug.n}`);if(zug.spalte&&zug.spalte!==gruppeVon(x))l.push(probe()?'Categories stay as they are in a trial':'To '+gName(zug.spalte));if(zug.wo)l.push(`${pl(Math.abs(zug.wo),'week','weeks')} ${zug.wo>0?'later':'earlier'}`)}
 if(zug.vor&&zug.bild&&zug.bild!==zug.vor){const d=zug.bild.liste.map(q=>[q,zug.vor.von.get(q.id)]).filter(([q,a])=>a&&a.p!==null&&q.p!==null).map(([q,a])=>[q,a,(a.p-q.p)*100]).filter(q=>Math.abs(q[2])>=1.5).sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).slice(0,4);for(const[q,a]of d)l.push(`${q.t}: ${fP(1-a.p)} to ${fP(1-q.p)}`);if(!d.length)l.push('Changes no chance by more than one point')}return l.join('\n')}

/* ==================== Pointer ==================== */
const wo=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function unter(x,y,nurZieh,ohne){let b=null,bd=1e9;for(const z of treffer){if(nurZieh&&!z.zieh||ohne&&z.id===ohne)continue;if(z.ring){const d=Math.abs(Math.hypot(x-z.x,y-z.y)-z.ring);if(d<9&&!b){const T=O.neunzig(B),i=Math.floor(((Math.atan2(y-z.y,x-z.x)+Math.PI/2)/TAU+1)%1*T.length);b={...z,tag:T[i]};bd=1e8}continue}const d=Math.hypot(x-z.x,y-z.y);if(d>z.r)continue;const w=d/z.r+(z.art==='mission'?1:z.art==='kern'?1.2:0);if(w<bd){bd=w;b=z}}return b}
const finger=new Map();
const zeigTip=t=>{if(t)c.dataset.tip=t;else delete c.dataset.tip};
c.addEventListener('pointerdown',e=>{frisch();if(e.button>0&&e.button!==2&&e.button!==1)return;const[x,y]=wo(e);finger.set(e.pointerId,[x,y]);if(finger.size===2){if(zug?.an)abbruch();const[a,b]=[...finger.values()];zug={art:'zwei',d:Math.hypot(a[0]-b[0],a[1]-b[1]),z0:blick.z,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,g0:blick.g,n0:blick.n};return}
 const z=unter(x,y),zi=P.rw&&!e.button?unter(x,y,true):null;zug={art:'leer',dm:Dmax,pid:e.pointerId,sx:x,sy:y,g0:blick.g,n0:blick.n,z,zi,touch:e.pointerType==='touch',t:performance.now()};
 if(zi&&(!z||z.zieh||z.art==='mission'||z.art==='omen')){zug.kann=zi.art==='mission'||zi.art==='ruhend'?'mission':'schritt';zug.id=zi.zieh.id;zug.q=zi.m&&M.get(zi.m.id)}
 /* A finger turns the board. To move a mission it rests on it for a moment first. */
 if(zug.touch&&zug.kann){const k=zug.kann;zug.kann=null;zug.halt=setTimeout(()=>{if(zug&&!zug.an&&zug.art==='leer'){zug.kann=k;zug.gehalten=true;navigator.vibrate?.(12);funke(.25)}},260)}
 try{c.setPointerCapture(e.pointerId)}catch(_){}c.classList.add('fasst');an()});
c.addEventListener('pointermove',e=>{frisch();const[x,y]=wo(e);if(finger.has(e.pointerId))finger.set(e.pointerId,[x,y]);zeiger=e.pointerType==='touch'?null:[x,y];
 if(!zug){const z=unter(x,y);zeigTip(tip(z));c.style.cursor=z?.zieh?'grab':z?'pointer':'move';hell=z;return}
 if(zug.art==='zwei'){if(finger.size<2)return;const[a,b]=[...finger.values()];blick.z=clamp(zug.z0*Math.hypot(a[0]-b[0],a[1]-b[1])/(zug.d||1),.5,4);const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;drehe(zug.g0+(mx-zug.x)*.3,zug.n0-(my-zug.y)*.3);return}
 if(e.pointerId!==zug.pid)return;const dx=x-zug.sx,dy=y-zug.sy;if(!zug.an){if(Math.hypot(dx,dy)<(zug.touch&&!zug.gehalten?9:5))return;clearTimeout(zug.halt);zug.an=true;if(zug.kann){zug.art=zug.kann;zug.vor=B;zug.heim=[...M.values()].map(q=>({m:q.m,...q.zu}));zug.neu=zug.art==='mission'&&!B.ids.includes(zug.id);zug.offen=Math.abs(K.gier)>62*RAD||Math.abs(K.nick)>62*RAD;if(zug.offen&&zug.art==='mission'){zug.art='leer'}else if(zug.neu)M.set(zug.id,{m:{...(B.liste[0]||{}),id:zug.id,x:it(zug.id),t:it(zug.id).t,b:P.area(it(zug.id)),rang:B.ids.length,p:null,soll:null,omen:[],e:null,mon:[],n:0,ges:0,d:0,p50:null},zu:{x:0,y:0,r:R*.1,h:-1},x:0,y:0,r:R*.1,h:-1,a:1,s:Mathe.siegel(it(zug.id).t,5,9),tf:{E:[],N:[],L:[],ix:new Map()}})}}
 if(zug.art==='leer'){zeigTip('');drehe(zug.g0+dx*.28,zug.n0-dy*.22);return}
 zug.p=K.zurueck(x,y,0)||zug.p;if(!zug.p)return;const p=zug.p;
 /* The others make room while you drag. To meet one, what counts is the place it had, otherwise it would run away from the pointer. */
 const ziel=(zug.art==='mission'?zug.heim:[...M.values()]).filter(q=>q.m.id!==zug.id&&(zug.art==='mission'||q.m.id!==(zug.q?.m.id))).map(q=>{const s=K.p(q.x,q.y,0);return[q.m.id,Math.hypot(s[0]-x,s[1]-y),q.r*s[2]]}).filter(q=>q[1]<q[2]*(zug.art==='mission'?.72:1.4)).sort((a,b)=>a[1]-b[1])[0];zug.auf=ziel?ziel[0]:null;
 const do0=treffer.find(z=>z.art==='dock');zug.dock=zug.art==='mission'&&!!do0&&Math.hypot(x-do0.x,y-do0.y)<do0.r+16;
 if(zug.art==='mission'){const t=performance.now(),v=zug.l?Math.hypot(x-zug.l[0],y-zug.l[1])/Math.max(1,t-zug.l[2]):9;zug.l=[x,y,t];clearTimeout(zug.vt);zug.vt=0;/* nothing rearranges under a fast hand */if(v>1.1&&!zug.auf&&!zug.dock)zug.vt=setTimeout(()=>{if(zug?.an&&zug.art==='mission'){zug.vt=0;vorschau();zeigTip(tipZug());an()}},70);else vorschau()}zeigTip(tipZug());an()});
/* Which arrangement would result if it were dropped here: calculated live, shown at once */
function vorschau(){const p=zug.p,l=ordnung().filter(i=>i!==zug.id),n=l.length+1,wf=form(),alt=zug.neu?l.length:ordnung().indexOf(zug.id);let j=alt;zug.n=n;
 if(wf==='kreis')j=n>1?clamp(Math.round((Math.hypot(p[0],p[1])/R-.36)/.38*(n-1)),0,n-1):0;else if(wf!=='frei')j=n>1?clamp(Math.round((p[1]/R+.6)/1.24*(n-1)),0,n-1):0;
 zug.spalte=wf==='saeulen'?spalten(B.ids).bei(p[0]):null;zug.wo=0;if(wf==='strom'&&!zug.neu&&!it(zug.id).fix){const m=zug.vor.von.get(zug.id);if(m?.soll!=null)zug.wo=Math.round(((p[0]+breit())/(2*breit())*zug.dm-m.soll)/7)||0}
 if(zug.auf||zug.dock){j=alt;zug.wo=0}zug.j=j;const key=[j,zug.wo,zug.dock].join();if(key===zug.key)return;zug.key=key;const z=basis(),t={...z};if(zug.dock&&!zug.neu)t.park=[...z.park,zug.id];else{const o=l.slice();o.splice(j,0,zug.id);t.rei=o;if(zug.neu)t.da=[...z.da,zug.id],t.park=z.park.filter(i=>i!==zug.id);if(zug.wo)t.ver={...z.ver,[zug.id]:(z.ver[zug.id]||0)+zug.wo}}
 const b=O.bild(O.sauber(t));zug.bild=b;const alt0=B;B=b;const F0=orte(b.ids),jetzt=performance.now()*.001;for(const m of b.liste){let q=M.get(m.id);if(!q)continue;const h1=m.p===null?-1:1-m.p,d=h1-q.zu.h;if(q.zu.h>=0&&h1>=0&&Math.abs(d)>.015){q.d=d;q.dt=jetzt}q.m=m;q.zu={...F0.get(m.id),h:h1}}for(const i of[...M.keys()])if(!b.von.has(i)&&i!==zug.id)M.delete(i);stoss=[];clearTimeout(vorschau.t);vorschau.t=setTimeout(()=>{if(B===b)stoss=O.stoss(b)},90);void alt0}
/* A goal can be gone while the picture still shows it: deleted a moment ago, or by a sync in the middle of dragging */
function frisch(){if(zug?.id&&!it(zug.id))abbruch();if(B?.ids.some(i=>!it(i)))baue()}
function abbruch(){const z=zug;zug=null;clearTimeout(z?.halt);clearTimeout(z?.vt);c.classList.remove('fasst');zeigTip('');if(z?.an&&z.art!=='leer'&&z.art!=='zwei')baue();an()}
function los(e){frisch();finger.delete(e.pointerId);const z=zug;if(!z)return;clearTimeout(z.halt);if(z.art==='zwei'){if(finger.size<2)zug=null;c.classList.remove('fasst');return}if(z.pid!==e.pointerId)return;if(z.vt){clearTimeout(z.vt);if(z.p)vorschau()}zug=null;c.classList.remove('fasst');zeigTip('');
 if(!z.an){tippe(z.z,z);return}if(z.art==='leer'){if(Math.abs(blick.g)<3&&Math.abs(blick.n)<3){blick.g=blick.n=0;richte()}return}
 let ja=false;if(z.art==='schritt'){if(z.auf&&z.auf!==z.q?.m.id)ja=gibAb(z.id,z.auf)}
 else if(z.dock)ja=z.neu?false:parke(z.id);else if(z.auf){baue();treffen(z.id,z.auf);return}
 else if(z.neu)ja=weiter(z.id);else if(form()==='frei'){const p=z.p||[0,0];ja=true;save([merkeOrt(z.id,{x:+clamp(p[0]/breit(),-1.15,1.15).toFixed(3),y:+clamp(p[1]/R/.72,-1.15,1.15).toFixed(3)})],`“${it(z.id).t}” moved`)}
 else{const mehr=[],x=it(z.id);if(z.spalte&&z.spalte!==gruppeVon(x)&&!probe()){if(z.spalte.startsWith('a:')){if(z.spalte.slice(2)!==P.area(x))mehr.push([z.id,{b:z.spalte.slice(2)}]);if(rec('mb/n/'+z.id)?.k)mehr.push(merkeOrt(z.id,{k:undefined}))}else mehr.push(merkeOrt(z.id,{k:z.spalte}))}
  if(z.wo){const l=ordnung(),i=l.indexOf(z.id);l.splice(z.j,0,...l.splice(i,1));ja=schiebe(z.id,z.wo,{rei:l})}else ja=rangZu(z.id,z.j,mehr)}
 if(ja)funke(.3);else baue();an()}
c.addEventListener('pointerup',los);c.addEventListener('pointercancel',e=>{finger.delete(e.pointerId);if(zug)abbruch()});c.addEventListener('pointerleave',()=>{zeiger=null;if(!zug)zeigTip('')});c.addEventListener('contextmenu',e=>e.preventDefault());
c.addEventListener('wheel',e=>{e.preventDefault();blick.z=clamp(blick.z*Math.exp(-e.deltaY*.0011),.5,4);richte()},{passive:false});
function tippe(z,zu){const id=z&&(z.m?.id||z.x0?.id);if(P.grob||zu.touch)zeigTip(tip(z));if(!z||z.art==='rand'){if(wahl||fokus){const f0=fokus;wahl=null;fokus=null;if(f0)richte();leisteNeu();P.mod.boardLogos?.neu()}an();return}
 if(id&&z.art!=='monat'){waehle(id);if(z.art==='schritt'&&fokus===id)P.openEd(z.k.x.id)}an()}
c.addEventListener('dblclick',e=>{const[x,y]=wo(e),z=unter(x,y);if(z?.m)fokus===z.m.id?front():tauche(z.m.id)});
c.addEventListener('keydown',e=>{const s={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];if(s)drehe(blick.g+s[0],blick.n+s[1]);else if(e.key==='+'||e.key==='-'){blick.z=clamp(blick.z*(e.key==='+'?1.2:1/1.2),.5,4);richte()}else if(e.key==='0'||e.key==='Escape'&&(fokus||blick.g||blick.n)){front()}else return;e.preventDefault();e.stopPropagation()});
function waehle(id){wahl=id;if(fokus&&fokus!==id){fokus=M.has(id)?id:null;richte()}leisteNeu();P.mod.boardLogos?.neu();funke(.12)}
/* Two missions meet: what should connect them */
function treffen(a,b){const x=it(a),y=it(b),z=P.sheet({title:'Two missions meet',cls:'mb-blatt',html:()=>h`<p>“${x.t}” lies on “${y.t}”. What should happen?</p><div class="mb-wege">
 <button type="button" class="mz" data-act="mb.treff" data-id="${a}" data-w="${b}" data-n="nach"><b>“${x.t}” waits</b><small>It starts only when “${y.t}” is done.</small></button>
 <button type="button" class="mz" data-act="mb.treff" data-id="${b}" data-w="${a}" data-n="nach"><b>“${y.t}” waits</b><small>It starts only when “${x.t}” is done.</small></button>
 <button type="button" class="mz" data-act="mb.treff" data-id="${a}" data-w="${b}" data-n="platz"><b>Take its place</b><small>“${x.t}” gets the priority of “${y.t}”.</small></button></div>`});return z}
act('mb.treff',b=>{const{id,w,n}=b.dataset;b.closest('dialog').close();n==='nach'?warte(id,w):rangZu(id,ordnung().indexOf(w))});

/* ==================== Controls around the board ==================== */
const bildZ=(k,gr=22)=>{const z=typeof k==='string'?O.zeichen(k):k;return h`<svg class="zs-b" width="${gr}" height="${gr}" viewBox="-11.5 -11.5 23 23" aria-hidden="true"><path d="${Zeichen.striche(z.d).map(L=>L.length>1?'M'+L.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L'):`M${L[0].join(' ')}h.01`).join('')}"/></svg>`};
const FB={kreis:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 11.5a.5.5 0 1 0 .01 0',saeulen:'M4 3v18M12 3v18M20 3v18M2 7h4M10 12h4M18 9h4',strom:'M2 6h9M6 12h11M11 18h11M2 21h20',frei:'M5 5l3 3M16 4l3 3M7 17l3 3M15 13l4 4M8 8l8-1M9 17l7-1'};
const leiste=()=>{const m=B?.von.get(wahl)||null,x=wahl&&it(wahl);if(!x)return'';const kn=(a,k,n,t,mehr='')=>h`<button type="button" class="mb-k" data-act="${a}" data-id="${wahl}" data-k="mbl${a}" aria-label="${n}" data-tip="${n}\n${t}"${mehr}>${bildZ(k)}<span>${n}</span></button>`;
 if(!m)return h`${kn('mb.weiter','besser','Resume','Its hours and dates count again')}${kn('mb.auf','offen','Open','Open the goal')}`;
 return h`${P.rw?h`${kn('mb.hoch','besser','More important','One place up, counts in the whole app',m.rang?'':h` disabled`)}${kn('mb.runter','schlechter','Less important','One place down, counts in the whole app',m.rang<B.ids.length-1?'':h` disabled`)}`:''}${kn('mb.tauch','ruht',fokus===wahl?'Surface':'Dive in',fokus===wahl?'Back to the whole board':'Fly to its stages and steps')}${kn('mb.wie','probe','Ways out','What would make this mission possible')}${P.rw?kn('mb.park','ruhend','Park','No hours and no dates count until you resume it'):''}${kn('mb.auf','offen','Open','Open the goal')}`};
const leisteNeu=()=>{const e=$('.mb-wahl');if(e){set(e,leiste());e.hidden=!wahl}for(const b of $$('.mb-t'))b.setAttribute('aria-pressed',b.dataset.id===wahl)};
act('mb.hoch',b=>rangZu(b.dataset.id,ordnung().indexOf(b.dataset.id)-1));act('mb.runter',b=>rangZu(b.dataset.id,ordnung().indexOf(b.dataset.id)+1));
act('mb.park',b=>parke(b.dataset.id));act('mb.weiter',b=>weiter(b.dataset.id));act('mb.auf',b=>P.openEd(b.dataset.id));act('mb.tauch',b=>fokus===b.dataset.id?front():tauche(b.dataset.id));
act('mb.wie',b=>{waehle(b.dataset.id);P.mod.boardLogos.zeig('wege')});
act('mb.form',b=>{S.mbF=b.dataset.w;keep();fokus=null;funke(.35);later()});act('mb.probe',()=>probeAn(!probe()));act('mb.front',()=>blick.g||blick.n||fokus||blick.z!==1?front():drehe(-38,-14));
act('mb.mission',b=>waehle(b.dataset.id));
act('mb.neu',async()=>{const w=await P.form({title:'New group',text:'A column of your own for missions that belong together, whatever their area. Drag missions into it.',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true,wide:true}],ok:'Create'});if(w?.t?.trim()){S.mbF='saeulen';keep();save([['mb/c/'+P.uid('g'),{t:w.t.trim()}]],'Group created')}});
act('mb.gruppen',()=>P.sheet({title:'Groups',cls:'mb-blatt',html:()=>h`<p class="mut">Areas are the same in the whole planner. Groups of your own exist only on the board.</p>${eigene().length?h`<ul class="fc-g">${eigene().map(q=>h`<li class="row"><b>${q.t}</b><button type="button" class="b klein" data-act="mb.gname" data-id="${q.id}">Rename or dissolve</button></li>`)}</ul>`:''}<div class="row mt"><button type="button" class="b" data-act="mb.neu">New group</button></div>`}));
act('mb.gname',async b=>{const k=b.dataset.id,q=rec('mb/c/'+k);if(!q)return;const w=await P.form({title:'Group',fields:[{id:'t',name:'Name',type:'text',max:40,wide:true},{id:'weg',name:'Dissolve this group',type:'bool',help:'Its missions go back to their areas. Nothing is deleted.'}],values:{t:q.t},ok:'Save'});if(!w)return;
 if(w.weg)save([['mb/c/'+k,null],...recs('mb/n/').filter(r=>r.k===k).map(r=>merkeOrt(r.id,{k:undefined}))],'Group dissolved');else if(w.t.trim())save([['mb/c/'+k,{...q,t:w.t.trim()}]],'Group renamed')});

document.addEventListener('input',e=>{if(e.target.id==='mbDreh'){const w=+e.target.value;blick.g=w;if(!blick.n&&w)blick.n=-10;if(!w)blick.n=0;richte()}});
document.addEventListener('keydown',e=>{const b=e.target.closest?.('.mb-t');if(!b||S.v!=='missionen')return;const id=b.dataset.id,l=ordnung(),i=l.indexOf(id);if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(P.rw)rangZu(id,i+(e.key==='ArrowUp'?-1:1))}else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&form()==='strom'&&P.rw){e.preventDefault();schiebe(id,e.key==='ArrowRight'?1:-1)}});
addEventListener('keydown',e=>{if(S.v==='missionen'&&e.key==='Escape'&&!$('dialog[open]')&&(wahl||fokus)&&!e.defaultPrevented){const f0=fokus;fokus=null;if(!f0)wahl=null;richte();leisteNeu();P.mod.boardLogos?.neu()}});

/* ==================== The view ==================== */
P.view({id:'missionen',fn:'missionen',gr:'missionen',name:'Mission Board',html(){const l=O.ziele(),alle=kids('').filter(x=>!P.done(x));if(!alle.length)return h`<div class="kopf"><h2>Mission Board</h2></div><p class="leer mt">There are no open goals yet. Every goal you create appears here as a mission.</p>${P.rw?h`<div class="row mt"><button type="button" class="b pri" data-act="mb.ziel">New goal</button></div>`:''}`;
 B=O.bild(basis());const f=form(),pr=probe(),lo=!!S.mbL;return h`<div class="mb${pr?' probe':''}${lo?' logos':''}${B.liste.length>9?' viel':''}"><h2 class="vh">Mission Board</h2><div class="mb-platz"></div><i class="mb-raster" aria-hidden="true"></i>
 <div class="mb-tn" role="group" aria-label="Missions in the order of their priority">${B.liste.map(m=>h`<button type="button" class="mb-t" data-act="mb.mission" data-id="${m.id}" data-k="mbt${m.id}" aria-pressed="${wahl===m.id}" aria-label="${satzM(m)}" style="${P.col(m.x)}">${lo?h`<span><b>${m.rang+1}<em>. ${m.t}</em></b><small class="${m.p!==null&&V()?.feinde(m.p)?'late':''}">${m.p===null?'no date':m.ueber?h`<i>date </i>missed`:h`${fP(1-m.p)}<i> to hold</i>`}</small></span>`:''}</button>`)}</div>
 <div class="mb-ol" role="group" aria-label="Formation">${Object.entries(FORMEN).map(([k,n])=>h`<button type="button" class="mb-k" data-act="mb.form" data-w="${k}" data-k="mbf${k}" aria-pressed="${f===k}" aria-label="${n}. ${FTIP[k]}" data-tip="${n}\n${FTIP[k]}"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="${FB[k]}"/></svg><span>${n}</span></button>`)}${f==='saeulen'&&P.rw?h`<button type="button" class="mb-k" data-act="mb.gruppen" data-k="mbgr" aria-label="Groups of your own" data-tip="Groups\nColumns of your own beside the areas"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg><span>Groups</span></button>`:''}</div>
 <div class="mb-or"><button type="button" class="mb-k mb-pr" data-act="mb.probe" data-k="mbprobe" aria-pressed="${pr}" aria-label="Trial mode" data-tip="Trial mode\n${pr?'Everything you change is only tried. Click to leave it.':'Try changes without touching the plan'}">${bildZ('probe')}<span>Trial</span></button><button type="button" class="mb-lg" data-act="mb.logos" data-k="mblogos" aria-expanded="${lo}" data-tip="Logos\n${lo?'Hide the words and numbers again':'Everything on the board in words and numbers'}">Logos</button></div>
 <div class="mb-un"><button type="button" class="mb-k" data-act="mb.front" data-k="mbfront" aria-label="Turn the board or show its front" data-tip="Turn or face the front\nDrag the empty space to turn it freely"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9ZM12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg><span>Turn</span></button><input type="range" id="mbDreh" min="-86" max="86" step="1" value="${Math.round(blick.g)}" aria-label="Turn the board, in degrees" data-k="mbdreh"></div>
 <div class="mb-wahl" role="group" aria-label="Selected mission"${wahl?'':h` hidden`}>${leiste()}</div>
 <div class="mb-probeL"${pr?'':h` hidden`}>${pr?P.mod.boardLogos.probe():''}</div>
 <aside class="mb-logos" aria-label="Logos: the board in words and numbers"${lo?'':h` hidden`}>${lo?P.mod.boardLogos.html():''}</aside></div>`},
 after(box){const p=$('.mb-platz',box);breite(!!p);if(!p){B=null;return}p.replaceWith(c);hoehe();baue()}});
const breite=an0=>document.body.classList.toggle('atBoard',an0);
const hoehe=()=>{const e=$('.mb');if(e)e.style.setProperty('--mbo',Math.max(0,Math.round(e.getBoundingClientRect().top+scrollY))+'px')};addEventListener('resize',()=>{if(S.v==='missionen')hoehe()});
act('mb.ziel',()=>P.openEd(null));act('mb.logos',()=>{S.mbL=!S.mbL;keep();later()});
P.hook('draw','missionen',first=>{const da=S.v==='missionen';if(!da||!B){if(!da)breite(false);if(lauf){Look.halt(lauf);lauf=null}zug=null;male.war=false;return}
 if(!male.war){male.war=true;t0=performance.now();tl=0;for(const q of M.values()){q.a=0}if(!ruhig()&&!fokus){blick={g:0,n:0,z:1};K.gier=-34*RAD;K.nick=-13*RAD;K.zoom=.72;richte()}else front()}});
Look.neu(()=>{if(S.v==='missionen'&&B)an()});new ResizeObserver(()=>{if(S.v==='missionen'&&c.isConnected&&!zug?.an&&(Math.abs(c.clientWidth-W)>1||Math.abs(c.clientHeight-H)>1))baue()}).observe(c);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.v==='missionen'&&!lauf&&B)an()});
/* Phone: the board follows the hand */
/* A shake turns the board to the front and spells out the most serious sign. The next shake takes the next one. */
let gesagt=-1;const naechstesOmen=()=>{front();funke(.6);const l=B.liste.flatMap(m=>m.omen.map(o=>({m,o}))).sort((a,b)=>b.o.s-a.o.s||a.m.rang-b.m.rang);if(!l.length){P.mod.motion.ergebnis({titel:'No signs',satz:'There is nothing to say about these missions yet. Give them steps, hours and dates.'});return}
 gesagt=(gesagt+1)%l.length;const{m,o}=l[gesagt];waehle(m.id);P.mod.motion.ergebnis({titel:o.name||O.ART[o.k][1],satz:h`<b>${m.t}</b>: ${o.t}`,knoepfe:[{text:'Spell everything out',los(){S.mbL=true;keep();later()}}]})};
P.mod.motion?.dazu?.({ort:'view:missionen',name:'The next sign',text:'Shaking spells out the most serious sign on the board, then the next one. Tilting turns the hologram and opens its depth.',schuettel:naechstesOmen,neige:(x,y)=>{if(!zug&&S.v==='missionen'&&!document.querySelector('dialog[open]'))drehe(clamp(x*1.1,-60,60),clamp(-y*.8,-40,40))},gilt:()=>!!B?.liste.length});

P.cmd({fn:'missionen',name:'Mission Board: try a new order',run(){S.mbT=S.mbT||{z:O.sauber({})};keep();P.go('missionen')}});P.cmd({fn:'missionen',name:'Mission Board: Logos',run(){S.mbL=true;keep();P.go('missionen')}});
P.mod.board={tue,rangZu,parke,weiter,schiebe,warte,gibAb,basis,probe,probeAn,setzProbe,zurueck,verlauf:()=>verlauf.length,waehle,tauche,front,drehe,ordnung,bildZ,gruppeVon,gName,OFARBE,
 get wahl(){return wahl},get fokus(){return fokus},get bild(){return B},get blick(){return blick},treffer:()=>treffer,orte:()=>M,kamera:K,form,an,leinwand:c};
}
