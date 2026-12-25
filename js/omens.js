'use strict';
/* Omens: what an arrangement of the missions leads to. The mathematics behind the Mission Board, without any drawing.
   An arrangement is a set of levers (P.mod.strategie.LEER and its additions): order, hours per week, parked and resumed missions, weeks to move, stages moved to another mission, new links.
   Nothing in here changes the plan. ops(z) only says which changes would make an arrangement real.

   Priority    The order of the missions is their field ord. As soon as it was changed once on the board (record mb/o), it counts in the whole app through the service reihe:
               in the forecast and with it on the battlefield, in "Up next", in the value of a step and with it in Today, Auto-schedule and Best next step.
   P.mod.omen  {ART kinds of omens, bild(z) everything about an arrangement, stoss(b) collisions, sauber, leer, ops, aenderungen, wege, suche, ziele, ids, gilt, baender} */
{
const{it,kids,rec,today,addD,diffD,fD,fDk,fN,pl,sum,on,opt,memo,clamp}=P,St=()=>P.mod.strategie,V=()=>P.mod.vorhersage;
const std=n=>fN(Math.abs(n)>=20?Math.round(n):Math.round(n*10)/10)+'\u00a0h',fP=p=>Math.round(p*100)+'%',tag=n=>addD(today(),n),name=i=>it(i)?.t||'';
P.fn({id:'missionen',gr:'ansicht',name:'Mission Board',text:'All goals on a holographic board that you turn, rearrange and try out. The order you give them there counts in the whole planner.',from:'Jira Plans, Linear, TheBrain, Microsoft Project',std:true,view:'missionen',opts:[
 {id:'gewicht',name:'What one place in the order is worth',type:'wahl',options:{leicht:'A little: 3 days of deadline',klar:'Clearly: 10 days of deadline',streng:'Strictly: the upper mission always goes first'},std:'klar',text:'Counts from your first change on the Mission Board on. Before that only deadlines decide.'}]});

/* ==================== Priority in the whole app ==================== */
const TAGE={leicht:3,klar:10,streng:0},dabei=x=>!P.done(x)&&x.st!=='geparkt',alle=()=>kids('').filter(x=>!P.done(x)),ziele=()=>alle().filter(dabei),ids=()=>ziele().map(x=>x.id),tage=()=>TAGE[opt('missionen.gewicht')]??10,gilt=()=>!!rec('mb/o')?.an;
P.provide('reihe','missionen',()=>gilt()?memo('mb-reihe',()=>({ids:ids(),tage:tage()})):null);

/* ==================== Arrangements ==================== */
const LEER=()=>St().LEER,leer=z=>!z||JSON.stringify(z)===JSON.stringify(LEER());
/* An arrangement in its shortest form: only what really differs from the plan, always in the same order. Unknown or finished goals drop out. */
function sauber(r){r=r&&typeof r==='object'?r:{};const G=new Map(alle().map(x=>[x.id,x])),feld=a=>Array.isArray(a)?a:[],ob=o=>o&&typeof o==='object'?Object.entries(o):[],z={...LEER()};
 const w=St().woche(),s=clamp(Math.round((+r.std||0)*2)/2,0,80);if(s&&Math.abs(s-w)>=.05)z.std=s;
 z.park=[...new Set(feld(r.park))].filter(i=>G.has(i)&&G.get(i).st!=='geparkt').sort();z.da=[...new Set(feld(r.da))].filter(i=>G.get(i)?.st==='geparkt').sort();
 z.ver=Object.fromEntries(ob(r.ver).filter(([i,n])=>G.has(i)&&!G.get(i).fix&&Math.trunc(n)).map(([i,n])=>[i,clamp(Math.trunc(n),-52,260)]).sort());
 const da=alle().filter(x=>z.da.includes(x.id)||dabei(x)&&!z.park.includes(x.id)).map(x=>x.id),rei=[...new Set(feld(r.rei))].filter(i=>da.includes(i));
 if(rei.length){/* missions that the order does not know yet join behind the one they follow in the plan */for(const[i,x]of da.entries())if(!rei.includes(x))rei.splice(i?rei.indexOf(da[i-1])+1:0,0,x);if(rei.join()!==da.join()){z.rei=rei;z.gew=tage()}}
 const um=ob(r.um).filter(([i,g])=>{const x=it(i);return x&&x.p&&!P.done(x)&&G.has(g)&&P.root(x).id!==g}).sort();if(um.length)z.um=Object.fromEntries(um);
 const wa=feld(r.warte).filter(p=>Array.isArray(p)&&p[0]!==p[1]&&G.has(p[0])&&G.has(p[1])&&!St().dpl(G.get(p[0])).includes(p[1])).map(p=>[p[0],p[1]]);if(wa.length&&on('abhaengig'))z.warte=wa;
 const te=ob(r.teil).filter(([i,n])=>G.has(i)&&n>0&&n<100).sort();if(te.length)z.teil=Object.fromEntries(te);return z}
/* The missions of an arrangement from the most important to the least */
const folge=z=>{const l=alle().filter(x=>z.da.includes(x.id)||dabei(x)&&!z.park.includes(x.id)).map(x=>x.id);return z.rei.length?[...z.rei.filter(i=>l.includes(i)),...l.filter(i=>!z.rei.includes(i))]:l};

/* ==================== The kinds of omens ====================
   Each one has a real alchemical sign (js/signs.js). What the sign meant is only the reason for the choice, the meaning here is the one written beside it. */
const ART={
 verfehlt:['caput mortuum','Likely to be missed'],spaet:['lead, Saturn','Runs late'],eng:['retort','Little room'],stunden:['hour','Too few hours'],kollision:['aqua fortis','Collision'],
 wartet:['lodestone','Waits for another mission'],kreis:['ouroboros','Goes in a circle'],ruht:['putrefaction','Lies idle'],offen:['quicksilver, Mercury','Not structured yet'],ungeplant:['day and night','No days set aside'],
 ueberfaellig:['ashes','Overdue steps'],gewohnheit:['multiplication, Aquarius','Your habits speak against it'],langsam:['digestion, Leo','Behind its own plan'],voll:['fermentation, Capricorn','Month too full'],
 fronten:['separation, Scorpio','Too many fronts'],geld:['silver, Moon','Money needed'],brocken:['calcination, Aries','Step too large'],zweifel:['air','Weak ground'],fest:['fixation, Gemini','Date cannot move'],
 schlechter:['precipitate','Worse than before'],besser:['sublimation, Libra','Better than before'],haelt:['gold, Sun','Holds'],ruhend:['night','Parked'],probe:['crucible','Changed in this trial']};
const ORDNUNG=Object.keys(ART),zeichen=k=>Zeichen.LISTE.find(z=>z.n===ART[k][0]);
const STUFE=['','Watch','Problem','Breaks'];

/* ==================== One arrangement, calculated through ==================== */
/* The plan once without chance, at your real pace. teil(i,a,b): hours of step i between the days a and b, spread over the hours that are free there. */
function ablauf(z,sofort){const S=St(),k=S.kern,A=S.aufgaben(z,sofort),f=S.tempo().f,kap=Float64Array.from(S.kapSz(z),x=>Math.min(24,x*f)),fo=S.folgeVon(z),v=k.ruest(A.l,kap,fo.art,fo.tage),r=k.lauf(v),kum=new Float64Array(k.LANG+1),L=S.lage();
 for(let d=0;d<k.LANG;d++)kum[d+1]=kum[d]+kap[d];
 const teil=(i,a,b)=>{const s=r.S[i],e=r.E[i],h=A.l[i].h;if(s>=k.LANG)return 0;const e1=Math.min(e,k.LANG-1),g=kum[e1+1]-kum[s],x=Math.max(a,s),y=Math.min(b,e1);return y<x?0:g>1e-9?h*(kum[y+1]-kum[x])/g:h};
 return{A,r,v,kum,teil,goal:i=>L.ziele[A.grp[i]]?.id,n:A.y.length}}
/* Links between missions: b waits for a. From steps, stages and goals, and from the trial. */
function baender(z){const M=new Map(),da=new Set(folge(z)),ruht=i=>!da.has(i),S=St(),W=(x)=>V()?V().zielIn(x,z).id:P.root(x).id;
 const dazu=(b,a,n,probe)=>{const k=b+'>'+a,o=M.get(k)||{von:a,nach:b,n:0,probe:false,ruht:ruht(a)};o.n+=n;o.probe=o.probe||probe;M.set(k,o)};
 if(on('abhaengig'))for(const x of P.items()){if(!x.dp||P.done(x))continue;const b=W(x);if(ruht(b))continue;for(const i of S.dpl(x)){const v=it(i);if(!v||P.done(v))continue;const a=W(v);if(a!==b)dazu(b,a,1,false)}}
 for(const[b,a]of z.warte||[])if(da.has(b)&&it(a))dazu(b,a,1,true);return[...M.values()]}

const C=()=>memo('om-c',()=>new Map());
function bild(z0){const z=z0||LEER(),c=C(),key=JSON.stringify(z);if(c.has(key))return c.get(key);if(c.size>60)c.clear();const b=rechne(z);c.set(key,b);return b}
function rechne(z){const S=St(),k=S.kern,L=S.lage(),r=S.rechne(z),l=folge(z),A=ablauf(z,false),F=ablauf(z,true),T=today(),an=opt('termincheck.annahme'),Z=S.zeitraeume('m',36),ist=leer(z)?null:bild(LEER()),wochenStd=z.std||S.woche(),geplantDa=P.open().some(x=>x.pd&&x.pd>=addD(T,-14));
 const B=baender(z),M=new Map(),i4=27;
 /* Hours per mission from the two schedules */
 const je=new Map(l.map(i=>[i,{fehl:0,fehlF:0,mon:new Float64Array(Z.length),w4:0,erst:Infinity,start:Infinity}]));
 for(let i=0;i<A.n;i++){const g=A.goal(i),j=je.get(g),t=r.von.get(g);if(!j)continue;Z.forEach((m,q)=>{j.mon[q]+=A.teil(i,m.a,m.b)});j.w4+=A.teil(i,0,i4);if(t?.soll!=null){const so=Math.max(6,t.soll);j.fehl+=A.r.S[i]>=k.LANG?A.A.l[i].h:A.teil(i,so+1,k.LANG)}}
 for(let i=0;i<F.n;i++){const g=F.goal(i),j=je.get(g),t=r.von.get(g);if(!j)continue;j.erst=Math.min(j.erst,F.r.S[i]);j.start=Math.min(j.start,F.A.l[i].fr);if(t?.soll!=null)j.fehlF+=F.r.S[i]>=k.LANG?F.A.l[i].h:F.teil(i,Math.max(6,t.soll)+1,k.LANG)}
 const kreis=new Set();for(const[i,j]of A.v.kreis)for(const q of[i,j]){const id=A.A.l[q].id,x=it(id.replace(/^§+/,''));if(x)kreis.add(P.root(x).id)}
 const voll=new Map(r.voll.map(m=>[m.v,m])),kost=new Map();if(on('kosten')){let s=0;const da=opt('kosten.da');for(const p of S.posten()){if(p.f||!p.d)continue;const g=V()?V().zielIn(p.x,z).id:P.root(p.x).id;if(!je.has(g))continue;s+=p.c;const o=kost.get(g)||{c:0,fehlt:0,d:''};o.c+=p.c;const f=Math.min(p.c,Math.max(0,s-da));if(f>0){o.fehlt+=f;if(!o.d||p.d<o.d)o.d=addD(p.d,p.x.fix?0:(z.ver[g]||0)*7)}kost.set(g,o)}}
 const aktiv=l.filter(i=>je.get(i).w4>=.5);
 l.forEach((id,rang)=>{const x=it(id),t=r.von.get(id)||null,j=je.get(id),v=V()?.ziel(id,z)||null,bl=V()?P.items().filter(y=>P.isLeaf(y)&&y.id!==id&&V().zielIn(y,z).id===id):P.leaves(x).filter(y=>y.id!==id),off=bl.filter(y=>y.st!=='fertig'&&!(V()?V().ruht(y,z):P.parked(y))),O=[],dazu=(k,s,t,mehr)=>O.push({k,s,t,...mehr});
  const m={id,x,t:x.t,b:P.area(x),rang,n:off.length,ges:bl.filter(y=>y.st==='fertig'||off.includes(y)).length,h:t?t.h:0,soll:t?.soll??null,ver:z.ver[id]||0,p50:t?.p50??null,p85:t?.p85??null,ch:t?.ch??null,dif:t?.dif??null,e:t?.e||null,spaet:!!t?.spaet,p:v?v.p:null,pK:v?.pK??null,pE:v?.pE??null,ueber:!!v?.ueber,risiko:v?.l||[],fehl:j.fehl,erst:j.erst,w4:j.w4,mon:j.mon,omen:O,warten:B.filter(q=>q.nach===id),off};
  m.d=m.ges-m.n;const AB=V()?V().ab():.5,dat=m.soll===null?'':fD(tag(m.soll));
  /* Chance */
  if(m.p!==null){if(m.ueber)dazu('verfehlt',3,`Its date was ${dat}. It needs a new one.`,{name:'Date missed'});else if(V().feinde(m.p)){const f=V().feinde(m.p);dazu('verfehlt',f>4?3:f>2?2:1,`${fP(m.p)} chance of missing ${dat}.`,{name:V().stufe(m.p).name})}
   if(!m.ueber&&m.p>=AB&&m.pE>=AB&&m.pK<.25)dazu('gewohnheit',1,`The hours are enough in ${Math.round(m.ch)}% of the runs. What speaks against it are your earlier deadlines: they make it ${fP(m.pE)} likely that late steps carry the date away.`)}
  /* Time */
  if(t&&m.soll!==null&&!m.ueber){if(t.spaet)dazu('spaet',m.dif>45?3:m.dif>14?2:1,m.p50>=k.LANG?'At this rate it would take more than ten years.':`In half of the runs it is done only after ${fD(tag(m.p50))}, ${S.dau(m.dif)} after its date.`);
   else if(m.p85>Math.max(6,m.soll))dazu('eng',1,`Usually on time, but in the slowest 15% of the runs ${m.p85>=k.LANG?'it does not end':`it is at least ${S.dau(m.p85-m.soll)} late`}.`);
   if(j.fehl>=.5){const w=Math.max(1,(Math.max(6,m.soll)+1)/7);dazu('stunden',j.fehlF>=.5?3:j.fehl/m.h>.25?2:1,`${std(j.fehl)} of its ${std(m.h)} land after ${dat}. ${j.fehlF>=.5?`Even if you start today, ${std(j.fehlF)} are too much. `:''}It is short of about ${std(j.fehl/w)} a week until then.`)}}
  if(j.erst<Infinity&&j.erst>=28&&j.start<j.erst-14){const w=l.slice().sort((a,b)=>je.get(b).w4-je.get(a).w4).filter(i=>i!==id&&je.get(i).w4>=1).slice(0,2);dazu('ruht',j.erst>=84?2:1,`Even if you started everything as early as possible, its first hour would come in ${S.dau(j.erst)}. ${w.length?w.map(i=>`“${name(i)}”`).join(' and ')+(w.length>1?' go':' goes')+' first.':''}`)}
  /* Structure */
  if(!m.ges)dazu('offen',2,'It has no steps yet, so nothing about it can be calculated.');else{const o=off.filter(y=>!(y.h>0)).length,a=[];if(m.soll===null)a.push('It has no date, so there is nothing to hold it against.');if(o&&o/Math.max(1,m.n)>=.5)a.push(`${o===m.n?(o===1?'Its only step has':`All ${o} open steps have`):`${o} of ${m.n} open steps have`} no estimate. ${fN(an)} h each are assumed.`);if(a.length)dazu('offen',1,a.join(' '))}
  if(geplantDa&&j.w4>=3){const bis=addD(T,i4),g=sum(off.filter(y=>y.pd>=T&&y.pd<=bis),y=>+y.ph||+y.h||an);if(g<j.w4*.5)dazu('ungeplant',g?1:j.w4>=8?2:1,`It needs about ${std(j.w4)} in the next four weeks, ${g?`only ${std(g)} of that have`:'none of that has'} a planned day.`)}
  const ue=off.filter(y=>y.e&&y.e<T).sort((a,b)=>a.e<b.e?-1:1);if(ue.length)dazu('ueberfaellig',ue.length>5?3:ue.length>2||diffD(ue[0].e,T)>30?2:1,`${pl(ue.length,'step is','steps are')} overdue, the oldest since ${fD(ue[0].e)}.`,{zu:ue[0].id});
  if(on('burnup')){const s=S.stand(id,'s',false);if(s.q!==null&&s.q<85&&!s.fertig)dazu('langsam',s.q<50?2:1,`By today ${pl(s.sH,'step was','steps were')} planned, ${s.iH} ${s.iH===1?'is':'are'} done.`)}
  const gr=off.filter(y=>y.h>wochenStd*1.5&&y.h>=12).sort((a,b)=>b.h-a.h)[0];if(gr)dazu('brocken',1,`“${gr.t}” takes ${std(gr.h)}. That is ${fN(gr.h/Math.max(.5,wochenStd),1)} weeks with all of your hours. Split it.`,{zu:gr.id});
  const zw=off.filter(y=>+y.si&&y.si<50).sort((a,b)=>a.si-b.si)[0];if(zw)dazu('zweifel',1,`You are only ${zw.si}% sure of “${zw.t}”.`,{zu:zw.id});
  /* Links */
  if(kreis.has(id))dazu('kreis',3,'It waits for something that waits for it. One of the links has to go.');
  for(const q of m.warten){const a=l.indexOf(q.von),n=name(q.von),f=r.von.get(q.von);if(q.ruht)dazu('wartet',3,`It waits for “${n}”, which is parked.`,{bei:q.von});else{const o=(z.rei.length||P.s.reihe())&&a>rang,s=f&&m.soll!==null&&f.p50>m.soll;dazu('wartet',s?3:o?2:1,`It waits for “${n}”.${s?` That one is probably done only after ${fD(tag(f.p50))}, too late for ${dat}.`:o?` But “${n}” stands below it, so the order works against the link.`:''}`,{bei:q.von})}}
  /* Resources */
  Z.forEach((mo,q)=>{const vm=voll.get(mo.v);if(vm&&(m.vollBei===undefined)&&j.mon[q]>=1){const hat=r.la.kum[mo.b+1]-r.la.kum[mo.a],soll=S.imZr(r.la.ges,mo);if(j.mon[q]>=soll*.2){m.vollBei=q;dazu('voll',soll>hat*1.4?2:1,`${mo.t}: ${std(soll)} planned in total, ${std(hat)} available. About ${std(j.mon[q])} of it are for this mission.`)}}});
  const g=kost.get(id);if(g?.fehlt>0){const mo=Math.max(1,Math.ceil((diffD(T,g.d)+1)/30.44));dazu('geld',diffD(T,g.d)<=60?2:1,`${g.fehlt>=g.c?`It still costs €${fN(g.c)} and nothing is saved for it yet`:`€${fN(g.fehlt)} of its €${fN(g.c)} are not saved yet`}, the first of it is due on ${fD(g.d)}. That is about €${fN(Math.ceil(g.fehlt/mo))} a month.`)}
  if(x.fix)dazu('fest',1,'Its date is fixed. Only hours, order or less to do can help here.',{ruhig:true});
  /* The trial */
  if(ist){const a=ist.von.get(id);m.vor=a||null;if(a&&a.p!==null&&m.p!==null){const d=(m.p-a.p)*100;if(Math.abs(d)>=2)dazu(d>0?'schlechter':'besser',d>=15?2:1,`${fP(1-m.p)} chance of keeping the date instead of ${fP(1-a.p)}.`,{ruhig:d<0})}
   const w=[];if(m.ver)w.push(`moved by ${m.ver>0?'+':'−'}${pl(Math.abs(m.ver),'week','weeks')}`);if(z.da.includes(id))w.push('resumed');if(z.rei.length&&a&&a.rang!==rang)w.push(`priority ${rang+1} instead of ${a.rang+1}`);const n=Object.entries(z.um||{}),ein=n.filter(([,g])=>g===id).length,aus=n.filter(([i])=>P.root(it(i)).id===id).length;if(ein)w.push(`took over ${pl(ein,'part','parts')}`);if(aus)w.push(`gave away ${pl(aus,'part','parts')}`);if((z.warte||[]).some(q=>q[0]===id))w.push('waits for another mission');if(w.length){const s=w.join(', ');dazu('probe',1,s[0].toUpperCase()+s.slice(1)+'.',{ruhig:true})}}
  if(m.p!==null&&!V().feinde(m.p)&&!m.ueber)dazu('haelt',0,`${fP(1-m.p)} chance of keeping ${dat}.${m.soll-m.p50>=7?` In half of the runs ${S.dau(m.soll-m.p50)} are left over.`:''}`,{ruhig:true,...(m.p>AB*.7?{name:'Barely holds'}:{})});
  M.set(id,m)});
 /* Everything together */
 const mit=r.ziele.filter(g=>g.soll!==null&&M.has(g.id)),R=r.R;let alleHalten=0;for(let q=0;q<R;q++)if(mit.every(g=>r.m.ende[g.i][q]<=Math.max(6,g.soll)&&g.soll>=0))alleHalten++;
 const L2=[...M.values()],mp=L2.filter(m=>m.p!==null),kern=[],k0=(k,s,t)=>kern.push({k,s,t});
 const halten=mp.length?sum(mp,m=>1-m.p)/mp.length:null,sicher=mp.filter(m=>!V().feinde(m.p)&&!m.ueber).length;
 if(r.voll.length){const m=r.voll[0],hat=r.la.kum[m.b+1]-r.la.kum[m.a];k0('voll',r.voll.length>2?2:1,`${pl(r.voll.length,'month has','months have')} more in it than you have hours. The first is ${m.t}: ${std(S.imZr(r.la.ges,m))} planned, ${std(hat)} available.`)}
 if(aktiv.length>=4&&wochenStd/aktiv.length<2.5)k0('fronten',wochenStd/aktiv.length<1.5?2:1,`${aktiv.length} missions share ${std(wochenStd)} a week in the next four weeks, ${std(wochenStd/aktiv.length)} each. Switching between them costs time that this calculation does not know.`);
 const b={z,r,ids:l,von:M,liste:L2,ruhend:alle().filter(x=>!l.includes(x.id)),baender:B,monate:Z.map((m,q)=>({...m,h:S.imZr(r.la.ges,m),hat:r.la.kum[m.b+1]-r.la.kum[m.a],voll:voll.has(m.v)})),halten,sicher,mit:mp.length,alle:mit.length?alleHalten/R:null,R,kern,std:wochenStd,tempo:S.tempo(),offenH:sum(L2,m=>m.h),ist};
 for(const m of L2)sortiere(m);return b}
/* The most serious first */
const sortiere=m=>m.omen.sort((a,b)=>b.s-a.s||(a.ruhig?1:0)-(b.ruhig?1:0)||ORDNUNG.indexOf(a.k)-ORDNUNG.indexOf(b.k));

/* ==================== Collisions ====================
   For every mission whose hours are not safe: the same runs once more without each of the others. The one whose absence helps most is in its way. */
function stoss(b){if(b.stoss)return b.stoss;const S=St(),R=300,l=b.ids,not=b.liste.filter(m=>m.ch!==null&&m.ch<97&&!m.ueber),r=[];if(not.length&&l.length>1){const g=S.rechne(b.z,R).von,kand=l.slice().sort((x,y)=>b.von.get(y).h-b.von.get(x).h).slice(0,14);
  for(const j of kand){const o=S.rechne({...b.z,park:[...b.z.park,j].sort(),da:b.z.da.filter(i=>i!==j)},R).von;for(const m of not){if(m.id===j)continue;const v=g.get(m.id)?.ch,n=o.get(m.id)?.ch;if(v!=null&&n!=null&&n-v>=8)r.push({von:j,nach:m.id,d:n-v,ohne:n,mit:v})}}}
 r.sort((x,y)=>y.d-x.d);const je=new Map();for(const s of r){const n=je.get(s.nach)||0;if(n>=2)continue;je.set(s.nach,n+1);const m=b.von.get(s.nach);/* the big calculation has the better number for now, the small one the difference */s.mit=m.ch;s.ohne=Math.min(100,m.ch+s.d);const a=b.von.get(s.von),mo=b.monate.map((z,q)=>[z,Math.min(m.mon[q],a.mon[q])]).filter(z=>z[1]>=1).sort((p,q)=>q[1]-p[1])[0];
  m.omen.push({k:'kollision',s:s.d>=40?3:s.d>=20?2:1,bei:s.von,t:`It fights “${name(s.von)}” for the same hours${mo?`, most of all in ${mo[0].t}`:''}. Without that one its hours would be enough in ${Math.round(s.ohne)}% of the runs instead of ${Math.round(s.mit)}%.`})}
 for(const i of je.keys())sortiere(b.von.get(i));return b.stoss=r.filter((s,i)=>r.findIndex(q=>q.nach===s.nach&&q.von===s.von)===i)}

/* ==================== Making an arrangement real ==================== */
/* The changes for save, together one undo step. Fields of the same entry are merged. “mehr” are further changes of the same kind: a new area, a group. */
const stdNeu=n=>St().stdOps(n)||St().stdSkal(n);
function ops(z,mehr=[]){const S=St(),a=mehr.filter(([k])=>!k.includes('/')),add=(i,p)=>a.push([i,p]),mb=mehr.filter(([k])=>k.includes('/')),um=z.um||{};
 for(const i of z.park)add(i,{st:'geparkt'});for(const i of z.da)add(i,{st:'offen'});
 for(const[i,g]of Object.entries(um)){const l=kids(g);add(i,{p:g,ord:(l.length?l[l.length-1].ord:0)+1})}
 for(const[g,n]of Object.entries(z.ver)){const x=it(g),weg=y=>[y,...P.anc(y)].some(q=>Object.hasOwn(um,q.id)&&um[q.id]!==g),dazu=Object.entries(um).filter(([,q])=>q===g).flatMap(([i])=>[it(i),...P.desc(it(i))]);a.push(...S.verOps(S.verschiebbar(x,[...P.desc(x).filter(y=>!weg(y)),...dazu]),n))}
 for(const[b,v]of z.warte||[])add(b,{dp:[...new Set([...S.dpl({dp:a.filter(([i,p])=>i===b&&p.dp!==undefined).pop()?.[1].dp??it(b).dp}),v])].join(' ')});
 if(z.rei.length){reihen(folge(z)).forEach(o=>a.push(o));mb.push(['mb/o',{an:1,d:today()}])}
 if(z.std)mb.push(...(stdNeu(z.std)||[]));
 return[...S.opsVon(a),...mb]}
/* New values of ord so that the goals stand in this order. The places in use are only handed out differently, so nothing else moves. */
function reihen(l){const o=l.map(i=>it(i).ord).sort((a,b)=>a-b);for(let k=1;k<o.length;k++)if(o[k]<=o[k-1])o[k]=o[k-1]+1;return l.flatMap((i,k)=>it(i).ord===o[k]?[]:[[i,{ord:o[k]}]])}
/* What an arrangement changes, in words */
function aenderungen(z){const l=[],S=St(),v=ids();if(z.std)l.push({k:'std',t:`${fN(z.std)} h a week instead of ${fN(S.woche())}`,nicht:!stdNeu(z.std)});
 if(z.rei.length){const n=folge(z),w=n.map((i,k)=>[i,k,v.indexOf(i)]).filter(q=>q[2]>=0&&q[1]!==q[2]).sort((a,b)=>Math.abs(b[1]-b[2])-Math.abs(a[1]-a[2]));l.push({k:'rei',t:`New order: ${w.slice(0,3).map(([i,k,a])=>`“${name(i)}” ${k<a?'up':'down'} to ${k+1}`).join(', ')}${w.length>3?` and ${w.length-3} more`:''}`})}
 for(const i of z.park)l.push({k:'park',i,t:`“${name(i)}” parked`});for(const i of z.da)l.push({k:'da',i,t:`“${name(i)}” resumed`});
 for(const[i,n]of Object.entries(z.ver))l.push({k:'ver',i,t:`“${name(i)}” ${pl(Math.abs(n),'week','weeks')} ${n>0?'later':'earlier'}`});
 for(const[i,g]of Object.entries(z.um||{}))l.push({k:'um',i,t:`“${name(i)}” belongs to “${name(g)}”`});
 for(const[b,a]of z.warte||[])l.push({k:'warte',i:b,a,t:`“${name(b)}” waits for “${name(a)}”`});
 for(const[i,n]of Object.entries(z.teil||{}))l.push({k:'teil',i,t:`“${name(i)}” cut to ${n}% of its hours`,nicht:true});return l}

/* ==================== Ways out ====================
   How could this be possible: for one mission the smallest change of every kind with which its hours are enough in ZIEL % of the runs. Each kind is tried alone. */
const ZIEL=80;
/* Enough hours, but experience speaks against it: then what counts is the whole chance of keeping the date */
function gewohnt(z,id,v){const S=St(),p=y=>V()?.ziel(id,y)?.p??null,p0=p(z),r=[];if(p0===null||!V().feinde(p0))return{jetzt:v,l:r,p0};const l=folge(z),i=l.indexOf(id),dazu=(k,t,y,q)=>{if(q!==null&&p0-q>=.03)r.push({k,t,z:sauber(y),p:q,neben:[],knapp:!!V().feinde(q)})};
 if(!it(id).fix){let b=null;for(const n of[1,2,3,4,6,8,12]){const y={...z,ver:{...z.ver,[id]:(z.ver[id]||0)+n}},q=p(y);if(q===null)break;if(!b||q<b.q-.02)b={n,y,q};if(q<.42)break}if(b)dazu('ver',`Move it ${pl(b.n,'week','weeks')} later`,b.y,b.q)}
 if(i>0){const o=l.slice();o.unshift(...o.splice(i,1));const y={...z,rei:o,gew:tage()};dazu('rei','Give it priority 1',y,p(y))}
 {const w=z.std||S.woche(),n=Math.min(S.stdMax(),Math.ceil(w*1.25*2)/2),y={...z,std:n};if(n>w)dazu('std',`${fN(n)} hours a week instead of ${fN(w)}`,y,p(y))}
 return{jetzt:v,l:r,p0}}
function wege(z,id){const S=St(),R=300,ch=y=>S.rechne(y,R).von.get(id)?.ch??null,v=ch(z),l=folge(z),r=[];if(v===null)return{jetzt:null,l:r};if(v>=ZIEL)return gewohnt(z,id,v);
 const klein=(a,b,f)=>{if(!(ch(f(b))>=ZIEL))return null;while(a<b){const m=a+b>>1;if(ch(f(m))>=ZIEL)b=m;else a=m+1}return b},neben=y=>{const a=S.rechne(z,R).von,b=S.rechne(y,R).von;return l.filter(i=>i!==id&&b.has(i)&&a.has(i)&&a.get(i).ch!==null).map(i=>({id:i,d:b.get(i).ch-a.get(i).ch})).filter(q=>q.d<=-5).sort((p,q)=>p.d-q.d)},dazu=(k,t,y,mehr)=>r.push({k,t,z:y&&sauber(y),ch:ch(y||mehr.y),neben:neben(y||mehr.y),...mehr});
 const rang=l.indexOf(id),auf=n=>{const o=l.slice();o.splice(rang-n,0,...o.splice(rang,1));return{...z,rei:o,gew:tage()}};if(rang>0){const n=klein(1,rang,auf);if(n)dazu('rei',`Move it up to priority ${rang-n+1}`,auf(n))}
 const w=z.std||S.woche(),h0=Math.floor(w*2)+1,h1=Math.min(160,Math.max(h0,Math.ceil(w*2*2.5)),S.stdMax()*2),st=n=>({...z,std:n/2}),s=klein(h0,h1,st);if(s)dazu('std',`${fN(s/2)} hours a week instead of ${fN(w)}`,st(s));
 if(!it(id).fix){const a=z.ver[id]||0,ve=n=>({...z,ver:{...z.ver,[id]:a+n}}),n=klein(1,52,ve);if(n)dazu('ver',`Move it ${pl(n,'week','weeks')} later`,ve(n))}
 let best=null;for(const j of l){if(j===id)continue;const y={...z,park:[...z.park,j].sort(),da:z.da.filter(i=>i!==j)},c=ch(y);if(c!==null&&(!best||c>best.c))best={j,y,c}}if(best&&best.c>=v+8)dazu('park',`Park “${name(best.j)}”`,best.y,{knapp:best.c<ZIEL});
 {const te=n=>({...z,teil:{...(z.teil||{}),[id]:100-n*5}}),n=klein(1,18,te);if(n){const h=S.rechne(z,R).von.get(id).h*n*.05;dazu('teil',`Cut ${std(h)} from it, ${n*5}% of what is open`,null,{y:te(n),z:null})}}
 return{jetzt:v,l:r}}

/* ==================== Finding an order ====================
   Local search: take one mission after the other out of the order and put it back wherever the sum of all chances grows most, until nothing helps any more.
   Every place away from the start costs a little, so small gains do not turn everything around. Runs in slices so that the board keeps moving. */
function suche(z,{fort,fertig}){const S=St(),R=200,g=tage(),wert=o=>{const r=S.rechne({...z,rei:o,gew:g},R);return sum(r.ziele,q=>q.ch??0)},start=folge(z),w0=start.map(i=>i),weg=o=>sum(o,(i,k)=>Math.abs(k-w0.indexOf(i)))*.35;
 let o=start,b=wert(o),b0=b,n=0,halt=false,zug=null;const max=Math.min(900,start.length*start.length*5);
 function*lauf(){for(;;){let best=null;for(let i=0;i<o.length;i++)for(let j=0;j<o.length;j++){if(j===i||j===i-1)continue;const p=o.slice();p.splice(j,0,...p.splice(i,1));const w=wert(p)-weg(p);n++;if(w>(best?best.w:b-weg(o)+.75))best={w,p};if(n>=max)break;yield}if(!best)return;o=best.p;b=wert(o);zug=o;if(n>=max)return}}
 const it0=lauf(),schritt=()=>{if(halt)return;const t=performance.now();let e;do e=it0.next();while(!e.done&&performance.now()-t<14);if(e.done){fertig({rei:zug,vor:b0/Math.max(1,start.length),nach:b/Math.max(1,start.length),n,z:zug?sauber({...z,rei:zug}):null})}else{fort?.(n/max,o);setTimeout(schritt,0)}};setTimeout(schritt,0);return()=>{halt=true}}

/* The months as the twelve hexagrams of the firing times in the Chinese book of the Three: fu, the return of the light, stands for the month of the winter solstice, kun for the one before. */
const HEX=['lin','tai','dazhuang','guai','qian','gou','dun','pi','guan','bo','kun','fu'],monat=v=>Zeichen.LISTE.find(z=>new RegExp('^fire phase \\d+, '+HEX[+v.slice(5,7)-1]+'$').test(z.n));
/* The next ninety days: hours planned and hours there are */
const neunzig=b=>b.neunzig||(b.neunzig=Array.from({length:90},(_,d)=>({d:addD(today(),d),h:b.r.la.ges[d],hat:b.r.la.kum[d+1]-b.r.la.kum[d]})));

P.hook('ops','',ops=>{const mehr=[];for(const[k,n]of ops)if(!n&&!k.includes('/')&&rec('mb/n/'+k))mehr.push(['mb/n/'+k,null]);return mehr});
P.mod.omen={monat,neunzig,ART,STUFE,zeichen,bild,stoss,sauber,leer,folge,ops,reihen,aenderungen,wege,suche,ziele,ids,gilt,tage,baender,ZIEL,std,fP};
}
