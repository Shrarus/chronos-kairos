'use strict';
/* The forecast that learns: how likely is it that a step misses its deadline? One number for the battlefield, the Mission Board and the entry.
   Three things can make a step late, and each has its own calculation:
     pE  experience   logistic regression over all of your earlier deadlines (Mathe.logistisch), older ones count less
     pK  hours        the thousand-fold run of the plan (P.mod.strategie.jeSchritt): hours per day, pace, estimates, predecessors
     pV  predecessors a late predecessor hands its delay on, as far as the days in between do not absorb it
   Mathe.gemeinsam joins them: they tend to happen together, so they are neither added nor multiplied as if independent.
   Memory      fc/<step>  {n deadlines that had to be moved at the last moment or later, p forecast in % that was frozen two weeks before the deadline, e that deadline, d day of freezing}
   P.mod.vorhersage  {schritt(id, z), ziel(id, z), feinde(p), stufe(p), erfahrung(), pruefung(), blatt(id), rechenweg()}
   z are the levers of a trial (P.mod.strategie.LEER): the same calculation as if the plan already were like that.
   Nothing here changes a date, a status or an order. */
{
const{h,fn,on,opt,rec,recs,act,it,kids,memo,today,addD,diffD,fDk,fD,fN,pl,sum,AREA}=P,clamp=(v,a=0,b=1)=>P.clamp(v,a,b),St=()=>P.mod.strategie,G='strategie';
const fP=p=>Math.round(p*100)+'%';
/* RHO: how strongly the risks hang together. HALB: after so many days an experience counts half. ZAEH: average delay assumed before there is data, in days, worth three cases. */
const RHO=.5,HALB=300,ZAEH=10,FRUEH=14;

fn({id:'erfahrung',gr:G,name:'Forecast that learns',text:'Learns from every deadline you kept or missed how likely each open step is to be late. The battlefield shows it as enemies, the Mission Board as rings and signs.',from:'Logistic regression',std:true,opts:[
 {id:'ab',name:'Enemies appear from',type:'num',min:10,max:80,step:5,std:50,unit:'% chance of missing the deadline',text:'Below that a peak counts as held.'}]});

/* ==================== What is known about a step ====================
   Every feature is 0 for an ordinary step, so an unknown value never counts for or against anything. */
const NAMEN=['','Postponed before','Size of the step','No estimate','Waits for others','Over its estimate','Little enjoyment','Low confidence','High risk'],AREAS=Object.keys(AREA);
/* What is assumed before there is any data: mean and spread of each weight */
const VOR=[[-.85,.8],[.7,.4],[.35,.4],[.2,.4],[.15,.4],[.5,.4],[.3,.4],[.4,.4],[.3,.4]],ORT=.5;
const minuten=x=>+P.s.minuten(x.id)||0,schon=x=>(+x.vs||0)+(+rec('fc/'+x.id)?.n||0);
function merkmale(x,ziele,gz=P.root(x)){const m=minuten(x),q=x.h>0&&m?m/60/x.h:0,z=[1,Math.log2(1+schon(x)),x.h>0?clamp((Math.log2(1+x.h)-2)/2,-1,2):0,+!(x.h>0),+!!x.dp,q>1?Math.min(2,Math.log2(q)):0,+x.fr?(5.5-x.fr)/4.5:0,+x.si?clamp((70-x.si)/30,-1,2):0,+x.ri?(x.ri-5)/5:0];
 const b=P.area(gz),g=gz.id;for(const a of AREAS)z.push(+(a===b));for(const i of ziele)z.push(+(i===g));return z}
/* All deadlines whose outcome is known: completed steps, and open ones whose day has passed */
const faelle=()=>memo('fc-f',()=>{const T=today(),l=[];for(const x of P.steps()){if(!x.e)continue;const f=x.st==='fertig'&&x.d;if(!f&&x.e>=T)continue;l.push({x,y:+(!f||x.d>x.e),tage:f?Math.max(0,diffD(x.e,x.d)):diffD(x.e,T),fertig:!!f,am:f?x.d:x.e})}
 return l.sort((a,b)=>a.am<b.am?-1:a.am>b.am?1:0)});
function lerne(l,T=today()){const M=Mathe,ziele=[...new Set(l.map(z=>P.root(z.x).id))],n=AREAS.length+ziele.length,X=l.map(z=>merkmale(z.x,ziele)),w=l.map(z=>Math.pow(.5,Math.max(0,diffD(z.am,T))/HALB));
 return{ziele,m:M.logistisch(X,l.map(z=>z.y),w,[...VOR.map(v=>v[0]),...Array(n).fill(0)],[...VOR.map(v=>v[1]),...Array(n).fill(ORT)])}}
/* The learned model, and how long delays last (exponential distribution, mean from the late steps) */
const erfahrung=()=>memo('fc-m',()=>{const l=faelle(),zu=l.filter(z=>z.y&&z.fertig),r=lerne(l),n=l.length,k=sum(l,z=>z.y);return{...r,n,k,quote:n?k/n:null,verzug:(sum(zu,z=>z.tage)+ZAEH*3)/(zu.length+3)}});

/* ==================== The single step ==================== */
const tagStd=z=>Math.max(.2,(z?.std||St()?.woche?.()||P.cap)/7);
/* A trial: the goal a step then belongs to, whether it is parked then, its deadline then */
const zielIn=(x,z)=>{if(z?.um)for(const y of[x,...P.anc(x)])if(Object.hasOwn(z.um,y.id))return it(z.um[y.id])||P.root(x);return P.root(x)};
const ruht=(x,z)=>{if(!z||!z.park.length&&!z.da.length)return P.parked(x);const g=zielIn(x,z);return z.park.includes(g.id)||x.st==='geparkt'&&x.id!==g.id||P.anc(x).some(a=>a.p&&a.st==='geparkt')||g.st==='geparkt'&&!z.da.includes(g.id)};
const fristIn=(x,z)=>{const n=z&&x.e&&!x.fix&&z.ver[zielIn(x,z).id];return n?addD(x.e,n*7):x.e};
/* Predecessors that are still open. A goal or a stage stands for all of its open steps. */
const vorher=(x,z)=>!x.dp||!on('abhaengig')?[]:[...new Set(String(x.dp).split(/\s+/).map(it).filter(Boolean).flatMap(v=>kids(v.id).length?P.leaves(v):[v]))].filter(v=>v.id!==x.id&&v.st!=='fertig'&&!ruht(v,z));
/* How far you work in the order of the deadlines: all pairs of completed steps, how often the one due earlier was also done earlier (Kendall).
   The runs always take the step due first. The less you do that, the less their waiting time says about a single step. 0.6 is assumed before there is data, worth 40 pairs. */
const ordnung=()=>memo('fc-o',()=>{const l=faelle().filter(z=>z.fertig).slice(-60);let a=0,n=0;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const e=diffD(l[i].x.e,l[j].x.e),d=diffD(l[i].am,l[j].am);if(e&&d){n++;a+=Math.sign(e*d)}}return clamp((a+.6*40)/(n+40),0,.9)});
/* Chance that the hours are not enough although this step comes before all others: its own hours against those until the deadline, errors of estimates spread by half */
const alleine=(x,h,tage,z)=>{const r=Math.max(.1,(h>0?h:P.opt('termincheck.annahme')||2)-minuten(x)/60),da=tagStd(z)*St().tempo().f*Math.max(1,tage+1);return 1-Mathe.normal(Math.log(da/r)/.5)};
const FAECHER=()=>memo('fc-s',()=>new Map()),alle=z=>{const F=FAECHER(),k=z?JSON.stringify(z):'';if(!F.has(k)){if(F.size>24)for(const i of F.keys())if(i)F.delete(i);F.set(k,new Map())}return F.get(k)},LAUF=new Set();
/* {p, pE, u, o (80% range of the experience), pK, pV, vor [{x,p}], ueber: the deadline has passed, art 'offen'|'ueber'|'ohne'} */
function schritt(id,z=null){const C=alle(z);if(C.has(id))return C.get(id);const x=it(id);let r=null;
 if(x&&on('erfahrung')&&P.isLeaf(x)&&x.st!=='fertig'&&!ruht(x,z)&&!LAUF.has(id)){LAUF.add(id);try{r=rechne(x,{z})}finally{LAUF.delete(id)}}
 if(!LAUF.size||r)C.set(id,r);return r}
function rechne(x,{z:Z=null,e=fristIn(x,Z),h=x.h,ohneVor=false}={}){const M=Mathe,T=today(),E=erfahrung(),z=merkmale({...x,h},E.ziele,zielIn(x,Z)),q=M.logitWert(E.m,z),js=St().jeSchritt(Z||undefined).get(x.id),e0=fristIn(x,Z);
 if(!e)return{x,p:null,art:'ohne',pE:q.p,u:q.u,o:q.o,z};
 const ueber=e<T,reihe=js?js.ab(e0?diffD(e0,e):0)??0:0,w=ordnung(),pK=ueber?1:w*reihe+(1-w)*alleine(x,h,diffD(T,e),Z),frei=t=>Math.exp(-Math.max(0,t)/E.verzug),vor=ohneVor?[]:vorher(x,Z).map(v=>{const s=schritt(v.id,Z),ve=s&&s.e;if(!s)return null;const p=s.art==='ohne'?s.pE*.5:s.p*frei((ve<T?diffD(T,e):diffD(ve,e))-(h>0?h:2)/tagStd(Z));return{x:v,p,eigen:s.p}}).filter(Boolean).sort((a,b)=>b.p-a.p);
 const pV=M.gemeinsam(vor.map(v=>v.p),RHO);
 return{x,z,e,art:ueber?'ueber':'offen',ueber,pE:q.p,u:q.u,o:q.o,pK,pV,vor,p:ueber?1:M.gemeinsam([q.p,pK,pV],RHO)}}

/* ==================== The whole goal ====================
   The chance of the target date from the runs, and next to it the habits: every open step may be late, and its delay may last until the target date */
const ziel=(id,z=null)=>{const C=alle(z),k='z:'+id;if(!C.has(k))C.set(k,ziel0(id,z));return C.get(k)};
const blaetter=(x,z)=>!z?.um?P.leaves(x):P.items().filter(k=>P.isLeaf(k)&&zielIn(k,z).id===x.id);
const ziel0=(id,z)=>{const x=it(id);if(!x||!on('erfahrung')||P.done(x)||(z?.park.includes(id)||P.parked(x)&&!z?.da.includes(id)))return null;const r=St().rechne(z||undefined).von.get(id);if(!r||r.soll===null)return null;
 const T=today(),E=erfahrung(),l=blaetter(x,z).filter(k=>k.st!=='fertig'&&!ruht(k,z)).map(k=>schritt(k.id,z)).filter(s=>s&&s.p!==null),soll=addD(T,r.soll);if(soll<T)return{x,p:1,ueber:true,soll,pK:1,pE:1,l:l.sort((a,b)=>b.p-a.p)};
 const last=l.map(s=>({s,p:(s.ueber?1:s.p)*Math.exp(-Math.max(0,diffD(s.ueber?T:s.e,soll))/E.verzug)})),pE=Mathe.gemeinsam(last.map(z=>z.p),RHO),pK=1-(r.ch??100)/100;
 return{x,soll,aus:r.aus,pK,pE,p:Mathe.gemeinsam([pE,pK],RHO),l:last.sort((a,b)=>b.p-a.p).map(z=>z.s)}};

/* ==================== In words ==================== */
const AB=()=>opt('erfahrung.ab')/100;
/* Number of enemies (chess pieces, js/pieces.js): none below the threshold, seven when the deadline has passed */
const feinde=p=>p===null||p===undefined||p<AB()?0:1+Math.floor(clamp((p-AB())/(1-AB()))*6.999);
const STUFEN=[['held','Held'],['kampf','Contested'],['druck','Under attack'],['fall','Likely to be missed'],['weg','Deadline missed']];
const stufe=(p,ueber)=>{const k=(p-AB())/(1-AB()),[id,name]=STUFEN[ueber?4:k<0?0:k<1/3?1:k<2/3?2:3];return{id,name:k<0&&!ueber&&p>AB()*.7?'Barely held':name}};
/* Reasons, the strongest first: [{t, g weight}] */
function gruende(s){if(!s)return[];const E=erfahrung(),x=s.x,l=[],b=E.m.b,z=s.z,g=i=>b[i]*z[i],n=schon(x),m=minuten(x),a=AREAS.indexOf(P.area(x)),zi=E.ziele.indexOf(P.root(x).id);
 const da=(w,t)=>{if(w>.12)l.push({g:w,t})};
 if(s.ueber)l.push({g:9,t:`The deadline was ${fD(x.e)}`});
 da(g(1),`Postponed ${n===1?'once':n+' times'}`);da(g(2),`${fN(x.h)} h is a lot for one step`);da(g(3),'No estimate');da(g(5),`Already took ${Math.round(m/60/x.h*100)}% of its estimate`);da(g(6),'You entered little enjoyment');da(g(7),`You are only ${x.si}% sure of it`);da(g(8),'You entered a high risk');
 if(a>=0)da(b[9+a],`${AREA[AREAS[a]]} steps were late more often than others`);if(zi>=0)da(b[9+AREAS.length+zi],'Earlier steps of this goal were late');
 if(!s.ueber){if(s.pK>.12)l.push({g:s.pK*3,t:`${fP(s.pK)} chance that the hours are not enough by then`});const v=s.vor?.[0];if(v&&v.p>.12)l.push({g:v.p*2.5,t:`Waits for “${v.x.t}”${v.eigen===1?', which is overdue':v.eigen?`, itself late with ${fP(v.eigen)}`:', which has no date'}`})}
 return l.sort((a,b)=>b.g-a.g)}
/* What would drive the enemies away: the same calculation with one thing changed. Nothing is applied. */
function hebel(s){const x=s.x,l=[];if(s.p===null)return l;const T=today(),neu=(t,o)=>{const p=rechne({...x},o).p;if(p<s.p-.03)l.push({t,p})};
 if(s.ueber)neu(`A new deadline in two weeks, ${fDk(addD(T,14))}`,{e:addD(T,14)});else neu(`Two more weeks, until ${fDk(addD(x.e,14))}`,{e:addD(x.e,14)});
 if(!s.ueber&&x.h>=4)neu(`Split into two steps of ${fN(x.h/2)} h`,{h:x.h/2});if(!s.ueber&&s.vor.length)neu(`The predecessor${s.vor.length>1?'s':''} done on time`,{ohneVor:true});return l.sort((a,b)=>a.p-b.p)}

/* ==================== Memory and check ====================
   Two weeks before its deadline each step gets its forecast frozen, once. So the forecast can be held against what really happened, and nobody can polish it afterwards.
   This rides along with your own next change: nothing is saved just because a page was opened. */
P.hook('ops','erfahrung',ops=>{const T=today(),bis=addD(T,FRUEH),mehr=[],dabei=new Set(ops.map(([k])=>k));let n=0;
 for(const[k,x]of ops){if(k.includes('/'))continue;const v=it(k);if(!x){if(rec('fc/'+k))mehr.push(['fc/'+k,null]);continue}
  /* Moved to a later day on the last day or after it: this deadline was missed. If the counter for postponing is on, it already knows. */
  if(v&&v.e&&x.e&&x.e>v.e&&v.e<=T&&v.st!=='fertig'&&P.isLeaf(v)&&(+x.vs||0)<=(+v.vs||0)&&!on('verschoben'))mehr.push(['fc/'+k,{...(rec('fc/'+k)||{}),n:(+rec('fc/'+k)?.n||0)+1}])}
 if(ops.some(([k])=>!k.includes('/')))for(const x of P.open()){if(n>=40)break;if(!x.e||x.e<T||x.e>bis||dabei.has(x.id))continue;const r=rec('fc/'+x.id);if(r?.e)continue;const s=schritt(x.id);if(s&&s.p!==null){n++;mehr.push(['fc/'+x.id,{...(r||{}),p:Math.round(s.p*100)||.1,e:x.e,d:T}])}}
 return mehr});
/* Frozen forecasts whose day has come, and a look back: learned only from the older 70% of your steps, tested on the rest */
const pruefung=()=>memo('fc-p',()=>{const T=today(),L=[];for(const r of recs('fc/')){const x=it(r.id);if(!x||!r.e)continue;const f=x.st==='fertig'&&x.d;if(!f&&r.e>=T)continue;L.push({p:r.p/100,y:+(!f||x.d>r.e)})}
 const l=faelle(),n=Math.floor(l.length*.7),t=l.slice(n);let rueck=null;
 if(n>=8&&t.length>=4){const m=lerne(l.slice(0,n),l[n-1].am),q=(sum(l.slice(0,n),z=>z.y)+1)/(n+2),fehl=f=>sum(t,z=>(f(z)-z.y)**2)/t.length;rueck={n:t.length,aus:n,fehler:fehl(z=>Mathe.logitWert(m.m,merkmale(z.x,m.ziele)).p),stumpf:fehl(()=>q)}}
 return{eis:{n:L.length,p:L.length?sum(L,z=>z.p)/L.length:0,y:L.length?sum(L,z=>z.y)/L.length:0,wartet:recs('fc/').filter(r=>r.e&&r.e>=T).length},rueck}});

/* ==================== Sheets ==================== */
const balken=(name,p,t,tip)=>h`<div class="fc-b"${tip?h` data-tip="${tip}"`:''}><span>${name}</span><i style="--v:${Math.round(p*100)}%"></i><b>${fP(p)}</b><small>${t}</small></div>`;
const basis=()=>{const E=erfahrung();return E.n?`${pl(E.n,'earlier deadline','earlier deadlines')}, ${E.k} of them missed`:'no earlier deadlines yet, so it starts from general assumptions'};
/* One figure for the state of a step: shield or enemy marks, the same shapes as on the battlefield */
const marken=(p,ueber)=>{const n=feinde(p);return n?h`<span class="fc-m" aria-hidden="true">${Figuren.HEER[n].map(Figuren.svg)}</span>`:h`<span class="fc-m gut" aria-hidden="true"><i></i></span>`};
function blattHtml(id){const s=schritt(id),x=it(id);if(!x)return h`<p>This entry no longer exists.</p>`;if(!s)return h`<p>${x.st==='fertig'?'This step is done.':'There is no forecast for this entry.'}</p>`;
 if(s.p===null)return h`<p>Without a deadline there is nothing to miss, so there is no forecast. From experience a step like this would be late with ${fP(s.pE)} once it has one.</p><div class="row mt"><button type="button" class="b" data-ed="${x.id}">Set a deadline</button></div>`;
 const g=gruende(s),L=hebel(s),q=stufe(s.p,s.ueber);
 return h`<p class="fc-kopf ${q.id}">${marken(s.p,s.ueber)}<b>${q.name}</b>${s.ueber?'':h`<span>${fP(s.p)} chance of missing ${fD(x.e)}</span>`}${feinde(s.p)?h`<span class="fc-l">Threat level ${Figuren.stufe(feinde(s.p))} of 6: ${Figuren.ART[Figuren.stufe(feinde(s.p))-1].name.toLowerCase()}</span>`:''}</p>
 ${g.length?h`<h3>Why</h3><ul class="fc-g">${g.slice(0,6).map(z=>h`<li>${z.t}</li>`)}</ul>`:h`<p class="mut">Nothing speaks against this deadline.</p>`}
 ${s.ueber?'':h`<h3>What it is made of</h3>${balken('Experience',s.pE,`between ${fP(s.u)} and ${fP(s.o)}`,'Learned from your earlier deadlines')}${balken('Hours',s.pK,'the time is not enough','Your plan, played through with your hours and your pace')}${balken('Predecessors',s.pV,s.vor.length?pl(s.vor.length,'step before it','steps before it'):'none','Delay that steps before it hand on')}`}
 ${L.length?h`<h3>What would drive the enemies back</h3>${L.map(z=>balken(z.t,z.p,'chance of missing it then'))}`:''}
 <p class="mut mt">Based on ${basis()}. It is an estimate from your own data, not a judgment.</p>
 <div class="row mt"><button type="button" class="b pri" data-ed="${x.id}">Open entry</button><button type="button" class="b" data-act="fc.weg">How this is calculated</button></div>`}
const blatt=id=>{const x=it(id);if(x)P.sheet({title:x.t,cls:'fc-blatt',html:()=>blattHtml(id)})};
act('fc.zeig',b=>blatt(b.dataset.id));
function wegHtml(){const E=erfahrung(),R=pruefung(),b=E.m.b,zeile=(n,v)=>h`<tr><th scope="row">${n}</th><td>${v>0?'+':v<0?'−':''}${fN(Math.abs(v),2)}</td><td>${Math.abs(v)<.05?'no effect':v>0?`${fN(Math.exp(v),1)} times the odds of being late`:`${fN(Math.exp(-v),1)} times the odds of being on time`}</td></tr>`;
 return h`<p>Every enemy on the battlefield and every percentage on the Mission Board comes from this one calculation. It uses ${basis()}.</p>
 <h3>What is connected</h3><ul class="fc-g">
 <li><b>Experience.</b> A logistic regression over your earlier deadlines. Each completed or missed step changes the weights below, and one from ten months ago counts half.</li>
 <li><b>Hours.</b> Your plan is played through ${fN(St().jeSchritt().values().next().value?.R||0)} times for the steps, up to a thousand times for the goals, with your hours per day, your pace and the usual errors in estimates. The runs take whatever is due first${P.s.reihe()?', shifted by your priorities':''}. You did that in about ${fP((1+ordnung())/2)} of the cases, so that is how far their waiting times count.</li>
 <li><b>Predecessors.</b> A late step hands on its delay. Delays last ${fN(E.verzug)} days on average with you, days in between absorb it.</li>
 <li><b>All three together.</b> They are joined with a one-factor copula and a correlation of ${RHO}: someone who runs out of hours is also more likely to postpone. The same formula joins the steps of a goal.</li>
 <li><b>Your order.</b> The missions on the Mission Board have a priority. ${P.s.reihe()?`In the runs one place further up counts ${P.s.reihe().tage?`like a deadline ${P.s.reihe().tage} days earlier`:'more than any deadline'}, so every change there moves all of these chances.`:'As soon as you change it there, the runs hand out your hours by it too.'} In a trial everything is calculated again for the order you are trying, without touching the plan.</li></ul>
 <h3>What is not connected, and why</h3><ul class="fc-g">
 <li><b>Metrics</b> such as running three times a week. There is no recorded link between a habit and the deadline of a certain step, so any formula would be invented.</li>
 <li><b>Costs and savings.</b> The plan knows what a step costs, but not whether missing money would stop it. The Mission Board warns you about it with a sign of its own, the percentages stay the same.</li>
 <li><b>Benefit.</b> It says how much a step is worth, not how likely it is. Mixing the two would make important steps look safer or more dangerous than they are.</li>
 <li><b>Journal and notes.</b> They are text. Reading a mood out of them would be a guess about you.</li>
 <li><b>Other people, illness, weather.</b> Nothing in the plan knows about them. They are only in here as far as they delayed you before.</li>
 <li><b>Your own groups on the Mission Board and the places in its free formation.</b> They mean what you want them to mean. Only the order counts.</li></ul>
 <h3>What it has learned</h3><div class="scroll"><table class="fc-t"><thead><tr><th scope="col">Sign</th><th scope="col">Weight</th><th scope="col">Meaning</th></tr></thead><tbody>${NAMEN.slice(1).map((n,i)=>zeile(n,b[i+1]))}${AREAS.map((a,i)=>[a,b[9+i]]).filter(([,v])=>Math.abs(v)>=.05).map(([a,v])=>zeile('Area '+AREA[a],v))}</tbody></table></div>
 <h3>Does it hold?</h3>${R.rueck?h`<p>Test on your own past: learned from the older ${R.rueck.aus} deadlines, tried on the ${R.rueck.n} after them. Its error (Brier score, 0 is perfect) was ${fN(R.rueck.fehler,2)}, always saying the same average would give ${fN(R.rueck.stumpf,2)}. ${R.rueck.fehler<R.rueck.stumpf-.005?'So it knows more than the average.':'So for now it is no better than the average. More completed steps will help.'}</p>`:h`<p>There are not enough earlier deadlines for a test yet. It needs twelve.</p>`}
 <p class="mt">${R.eis.n?`Of ${pl(R.eis.n,'forecast','forecasts')} frozen two weeks before the deadline, ${fP(R.eis.p)} were expected to be missed and ${fP(R.eis.y)} were.`:'Two weeks before its deadline each forecast is frozen, so that it can be compared with what really happened.'}${R.eis.wartet?` ${pl(R.eis.wartet,'forecast is','forecasts are')} waiting for their day.`:''}</p>`}
act('fc.weg',()=>P.sheet({title:'How the forecast works',cls:'fc-blatt',wide:true,html:wegHtml}));
P.cmd({fn:'erfahrung',name:'How the forecast works',run:()=>P.sheet({title:'How the forecast works',cls:'fc-blatt',wide:true,html:wegHtml})});
P.aktion({fn:'erfahrung',id:'fc-warum',name:'Chance of missing the deadline',test:x=>!!schritt(x.id),run:x=>blatt(x.id)});
P.column({fn:'erfahrung',id:'fc-p',name:'Chance of missing it',html:x=>{const s=schritt(x.id);return s&&s.p!==null?(s.ueber?'missed':fP(s.p)):''},sort:x=>schritt(x.id)?.p??-1});

P.mod.vorhersage={schritt,ziel,zielIn,ruht,fristIn,feinde,stufe,gruende,hebel,erfahrung,ordnung,pruefung,faelle,blatt,marken,basis,fP,ab:AB};
}
