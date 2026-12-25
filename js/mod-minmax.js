'use strict';
/* Min-Max: weight and rate sub-goals, get the most out of the hours, look for suggestions in the background.
   Entry fields  w weight (1 counts like an ordinary step), nu benefit, dr urgency, ri risk or opportunity (1 to 10 each),
                 si certainty in %, fr enjoyment, mu must-do. What is missing is inherited, derived or assumed, and shown as such.
   o/ig        {<suggestion>:'YYYY-MM-DD' or 'YYYY-MM-DD|level'}  hidden suggestions
   o/mm        {mi_<area>, ma_<area>}                             lowest and highest share of the hours in %
   du/<a>~<b>  {s:1|0|-1, d}                                      duel, a comes before b in the alphabet. 1: a matters more, 0: equally important
   e/<id>      {t, op, kr, pu, ord, d}                            decision. op ["option"], kr [["criterion",weight]], pu [[points]] as JSON text
   Workbench drafts stay on this device only (S.mmE) until they are applied or discarded. */
{
const{h,fn,on,opt,act,chg,inp,it,kids,par,anc,root,area,desc,isLeaf,parked,done,late,rec,recs,save,patch,put,memo,S,keep,later,sheet,today,okD,addD,addM,diffD,montag,fN,fP,fD,pl,sum,clamp,$,$$,AREA,FELD,MON,p2}=P;
const G='minmax';
fn({id:'optimierer',gr:G,name:'Optimizer',text:'Checks your plan in the background and suggests what would make it better. Nothing changes until you tap it.',from:'Motion, SkedPal',std:true,view:'optimierer',opts:[
 {id:'menge',name:'How much to show',type:'wahl',options:{viel:'Everything it finds',normal:'Only what is worth it',wenig:'Only the most important'},std:'normal'},
 {id:'je',name:'At most per kind',type:'num',min:1,max:20,step:1,std:3,text:'More of the same kind are behind a button.'}]});
fn({id:'plancheck',gr:G,name:'Plan check',text:'Watches for steps without a date or hours, overdue and oversized steps, goals without a next step, too much at once and duplicates. You set the limits.',from:'Amazing Marvin',std:true,needs:['optimierer'],opts:[
 {id:'datum',name:'Steps without a date, at most',type:'num',min:0,max:100,step:5,std:10,unit:'%'},
 {id:'stunden',name:'Steps without hours, at most',type:'num',min:0,max:100,step:5,std:20,unit:'%'},
 {id:'spaet',name:'Overdue steps, at most',type:'num',min:0,max:100,step:1,std:0},
 {id:'last',name:'Hours due, at most',type:'num',min:30,max:300,step:5,std:100,unit:'% of your time'},
 {id:'ziele',name:'Goals at the same time, at most',type:'num',min:1,max:40,step:1,std:6},
 {id:'gross',name:'Suggest splitting from',type:'num',min:2,max:200,step:1,std:8,unit:'hours'},
 {id:'alt',name:'Clean up when overdue for',type:'num',min:1,max:365,step:1,std:14,unit:'days'},
 {id:'laeuft',name:'Ask about “In progress” without a change for',type:'num',min:3,max:365,step:1,std:30,unit:'days'},
 {id:'doppelt',name:'Watch for similar steps',type:'bool',std:true}]});
fn({id:'gewicht',gr:G,name:'Weights',text:'Sub-items may count differently. The progress of a goal then follows the weights instead of the number of steps.',from:'Goalscape',std:true,opts:[
 {id:'fehlt',name:'Without its own weight',type:'wahl',options:{gleich:'Every step counts the same',punkt:'Every direct sub-item counts the same',stunden:'By planned hours'},std:'gleich'}]});
fn({id:'werkbank',gr:G,name:'Workbench',text:'One goal on the workbench: move shares, benefit, hours and dates with sliders and see at once what that changes. Nothing is saved until you apply it.',from:'Goalscape',std:true,needs:['gewicht'],view:'werkbank'});
fn({id:'bewertung',gr:G,name:'Rating',text:'Benefit, urgency, risk, certainty and enjoyment for each goal or step. Together they give a score that the planner sorts by.',from:'airfocus, Jira Product Discovery',std:true,opts:[
 {id:'formel',name:'Formula for the score',type:'wahl',options:{stunde:'Benefit times certainty per hour',wsjf:'WSJF: benefit, time pressure and risk per hour',rice:'RICE: reach, impact, certainty per hour',ice:'ICE: impact, certainty, ease',eisen:'Eisenhower: important before urgent',eigen:'Your own formula with weights'},std:'stunde',text:'Calculated per hour, long work without a date slips to the back. The feature “Minimum time per area” keeps a fixed share free for it.'},
 {id:'g_nu',name:'Own formula: weight of benefit',type:'num',min:-5,max:5,step:.5,std:3},
 {id:'g_dr',name:'Own formula: weight of urgency',type:'num',min:-5,max:5,step:.5,std:1},
 {id:'g_ri',name:'Own formula: weight of risk or opportunity',type:'num',min:-5,max:5,step:.5,std:1,text:'Below zero, risk lowers the score.'},
 {id:'g_si',name:'Own formula: weight of certainty',type:'num',min:-5,max:5,step:.5,std:1},
 {id:'g_fr',name:'Own formula: weight of enjoyment',type:'num',min:-5,max:5,step:.5,std:1},
 {id:'teilen',name:'Own formula: divide by the hours',type:'bool',std:true}]});
fn({id:'rangliste',gr:G,name:'Ranking',text:'All open steps by score, with the calculation behind it. You change values right in the row.',from:'airfocus, Taskwarrior',std:true,needs:['bewertung'],view:'rangliste'});
fn({id:'matrix',gr:G,name:'Matrix',text:'Goals and steps as dots: important and urgent, impact and effort, benefit and risk. You can drag the dots.',from:'TickTick',std:true,needs:['bewertung'],view:'matrix'});
fn({id:'budget',gr:G,name:'Hour budget',text:'You say how many hours you have. The planner finds the steps that together bring the most.',std:true,needs:['bewertung'],view:'budget'});
fn({id:'besterschritt',gr:G,name:'Best next step',text:'Sorts “Up next” by points for date, benefit, connections and the priority on the Mission Board, and gives the reasons.',from:'Taskwarrior, Obsidian Tasks',std:true,opts:[
 {id:'datum',name:'Points for the date',type:'num',min:0,max:30,step:1,std:12,text:'Rises over the last 14 days, full points from one week overdue.'},
 {id:'wert',name:'Points for the score',type:'num',min:0,max:30,step:1,std:6},
 {id:'rang',name:'Points for the priority on the Mission Board',type:'num',min:0,max:30,step:1,std:8,text:'Only once you have put your missions in an order of your own. The first gets all points, the last none.'},
 {id:'heute',name:'Points for “scheduled for today”',type:'num',min:0,max:30,step:1,std:8},
 {id:'laeuft',name:'Points for “already in progress”',type:'num',min:0,max:30,step:1,std:4},
 {id:'frei',name:'Points when others are waiting for it',type:'num',min:0,max:30,step:1,std:8},
 {id:'pflicht',name:'Points for must-do',type:'num',min:0,max:30,step:1,std:5},
 {id:'freude',name:'Points for enjoyment',type:'num',min:0,max:30,step:1,std:1},
 {id:'spaeter',name:'Deduction when the start is still ahead',type:'num',min:0,max:30,step:1,std:6}]});
fn({id:'pareto',gr:G,name:'80/20',text:'Shows the few steps that bring most of the benefit, and the long rest to park or postpone.',needs:['bewertung'],view:'pareto'});
fn({id:'grenznutzen',gr:G,name:'Next hour',text:'Shows for each goal which step makes the most progress in the next hour.',view:'grenznutzen'});
fn({id:'mindest',gr:G,name:'Minimum time per area',text:'Sets the lowest and highest share of your hours for an area and compares it with the plan and your tracked time.',from:'SkedPal, Amazing Marvin',view:'mindest'});
fn({id:'duell',gr:G,name:'Duels',text:'Two goals or steps side by side: Which matters more? Your answers create an order that you can apply as benefit.',from:'1000minds, OpinionX',needs:['bewertung'],view:'duell'});
fn({id:'entscheidung',gr:G,name:'Decision aid',text:'Rate options by criteria, shift the weights and see when the result flips.',from:'1000minds',view:'entscheidung'});

/* ==================== Values, own and derived ==================== */
const halb=v=>Math.max(.5,Math.round(v*2)/2),r1=v=>Math.round(v*10)/10;
const mitte=l=>{const s=[...l].sort((a,b)=>a-b),n=s.length;return n?(s[(n-1)>>1]+s[n>>1])/2:0};
/* Number and unit stay together when a line wraps */
const fP1=v=>fN(v,1)+'%',fH=v=>fN(v,v<20?1:0)+'\u00a0h',fS=v=>fN(v,v<20?1:0)+(r1(v)===1?' hour':' hours');
/* Rest of a shortened list. If only one were left, it is shown as well */
const wtr=n=>n===1?'1 more':n+' more',bisZu=(l,m)=>l.length===m+1?m+1:m;
const kurz=(t,n=60)=>t.length>n?t.slice(0,n-1).replace(/[\ud800-\udbff]$/,'').trimEnd()+'…':t;
/* Title in quotation marks, quotation marks inside become single ones */
const zt=(t,n=200)=>{const k=kurz(String(t),n);return'“'+(k.includes('„')?k.replace(/„/g,'‘').replace(/[“”]/g,'’'):k.replace(/“/g,'‘').replace(/”/g,'’'))+'”'};
const pfad=x=>anc(x).map(a=>a.t).reverse().join(', ');
/* Fields of other features only while those are on */
const geplant=x=>Object.hasOwn(FELD,'pd')&&on('heute')&&x.pd||'';
const fest=x=>Object.hasOwn(FELD,'fix')&&(!FELD.fix.fn||on(FELD.fix.fn))&&!!x.fix;
const wartet=x=>on('warten')&&!!x.ww&&!(x.wd&&x.wd<=today());
const wann=x=>geplant(x)||x.e;
/* With “Today”, a step has a planned day next to its deadline. Suggestions then set only the day, the deadline stays. */
const planbar=()=>Object.hasOwn(FELD,'pd')&&on('heute'),OHNEP={pd:'',ph:'',pt:''},altP=(x,bis)=>x.pd&&x.pd<=(bis||addD(today(),-1))?OHNEP:{};
const setzTag=(x,d,plan=planbar())=>!x?{}:plan?d===x.pd?{}:{pd:d,ph:''}:{e:d,s:x.s>d?d:x.s,...altP(x)};
/* New hours: the range for the best and the worst case moves in the same proportion */
const mitH=(x,v)=>{const r={h:v},f=x.h?v/x.h:1;for(const[k,g]of[['h1',Math.min],['h2',Math.max]])if(+x[k])r[k]=g(v,Math.max(.5,Math.round(x[k]*f*2)/2));return r};
/* Open steps below, for a step the step itself */
const offen=x=>P.leaves(x).filter(l=>l.st!=='fertig'&&!parked(l));
/* Open predecessors; the service may return entries or ids */
const vorg=x=>memo('mm-v|'+x.id,()=>(P.s.blockiert(x)||[]).map(z=>typeof z==='string'?it(z):z).filter(z=>z&&z.id&&z.id!==x.id));
const nachf=()=>memo('mm-n',()=>{const m=new Map();for(const y of P.open())for(const v of vorg(y)){if(!m.has(v.id))m.set(v.id,[]);m.get(v.id).push(y)}return m});
const macht=x=>nachf().get(x.id)||[];

/* Hours: own estimate, otherwise the median of similar steps (from three), otherwise two hours. More than 100,000 on one step is an error in the data. */
const eigH=x=>Math.min(x.h,1e5);
const gruppen=()=>memo('mm-med',()=>{const m=new Map(),da=(k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};for(const x of P.items())if(isLeaf(x)&&x.h){const v=eigH(x);da('p|'+x.p,v);da('z|'+root(x).id,v);da('b|'+area(x),v);da('*',v)}return new Map([...m].map(([k,l])=>[k,{v:halb(mitte(l)),n:l.length}]))});
function schaetz(x){const g=gruppen(),r=root(x);
 for(const[k,wo]of[['p|'+x.p,x.p&&x.p!==r.id?'in the same stage':'in the same goal'],['z|'+r.id,'in the same goal'],['b|'+area(x),'in the area '+AREA[area(x)]],['*','in the whole plan']]){const z=g.get(k);if(z&&z.n>=3)return{v:z.v,n:z.n,wo,q:'schnitt'}}
 return{v:2,n:0,q:'annahme'}}
const std=x=>{if(x.id&&kids(x.id).length)return memo('mm-h|'+x.id,()=>{const l=offen(x).map(std);return{v:sum(l,z=>z.v),q:l.every(z=>z.q==='eigen')?'eigen':'summe'}});return x.h?{v:eigH(x),q:'eigen'}:schaetz(x)};
/* Estimated hours always carry “est.” */
const ca=x=>std(x).q==='eigen'?'':'est.\u00a0';
/* Urgency from the date: today 10, in two weeks 8, in two months 4, after that toward 1 */
const druck=t=>t<=0?10:Math.max(1,r1(1+9*Math.exp(-t/60)));
/* A goal or stage is as urgent as the next date inside it. Its end is often years away and says nothing about that. */
const naechst=x=>memo('mm-nt|'+x.id,()=>offen(x).map(y=>y.e).filter(Boolean).sort()[0]||'');
function bw0(x){
 const a=anc(x),leer=!x.id||!kids(x.id).length,eig=f=>x[f]?{v:+x[f],q:'eigen'}:null,erb=f=>{const o=a.find(y=>y[f]);return o?{v:+o[f],q:'erbt',o}:null};
 const von=(f,s)=>{const r=eig(f)||erb(f);if(r)return r;if(!leer){const l=P.leaves(x).filter(y=>y[f]);if(l.length)return{v:r1(sum(l,y=>y[f])/l.length),q:'schritte'}}return{v:s,q:'annahme'}};
 const o=a.find(y=>y.e),nt=leer?'':naechst(x),tag=(d,m)=>({v:druck(diffD(today(),d)),q:'datum',...m});
 return{nu:von('nu',5),dr:eig('dr')||(nt?tag(nt,{nt}):x.e?tag(x.e):null)||erb('dr')||(o?tag(o.e,{o}):{v:2,q:'annahme'}),ri:von('ri',5),si:von('si',80),fr:von('fr',5),h:std(x),re:{v:1+macht(x).length,q:'plan'},mu:!!x.mu}}
const bw=x=>x.id&&it(x.id)===x?memo('mm-b|'+x.id,()=>bw0(x)):bw0(x);
const FE={nu:{name:'Benefit',min:1,max:10,step:1},dr:{name:'Urgency',min:1,max:10,step:1},ri:{name:'Risk or opportunity',min:1,max:10,step:1},si:{name:'Certainty',min:5,max:100,step:5},fr:{name:'Enjoyment',min:1,max:10,step:1},h:{name:'Hours',min:.5,max:20,step:.5},re:{name:'Reach',min:1,max:20,step:1}};
const zeig=(f,v)=>f==='si'?fP(v):f==='h'?fH(v):fN(v,1);
/* Where a value comes from: short for display, long for the hint */
const her=b=>({eigen:'',erbt:'inherited',datum:'from the date',schritte:'from the steps',schnitt:'estimated',summe:'partly estimated',annahme:'assumed',plan:'from the plan'})[b.q];
const herL=b=>b.q==='erbt'?`inherited from ${zt(b.o.t,40)}`:b.q==='datum'&&b.o?`from the date of ${zt(b.o.t,40)}`:b.q==='datum'&&b.nt?`from the next date inside it, ${fD(b.nt)}`:b.q==='schnitt'?`estimated, median of ${b.n} steps ${b.wo}`:b.q==='annahme'?'assumed until you enter something':her(b);

/* ==================== Score ==================== */
/* z: what a step brings in total. It is then divided by the hours where the formula calls for it. */
const leicht=v=>clamp(r1(8-2*Math.log2(Math.max(.25,v))),1,10);
const eigenG=()=>['nu','dr','ri','si','fr'].map(f=>[f,opt('bewertung.g_'+f)]).filter(([,g])=>g);
const F={
 stunde:{f:['nu','si','h'],z:b=>b.nu.v*b.si.v/100,t:true,text:b=>`Benefit ${zeig('nu',b.nu.v)} times certainty ${zeig('si',b.si.v)}`,wie:'Benefit times certainty, divided by the hours. A short step with a good benefit comes before a long one with the same benefit.'},
 wsjf:{f:['nu','dr','ri','h'],z:b=>b.nu.v+b.dr.v+b.ri.v,t:true,text:b=>`Benefit ${zeig('nu',b.nu.v)} plus urgency ${zeig('dr',b.dr.v)} plus risk or opportunity ${zeig('ri',b.ri.v)}`,wie:'Benefit, urgency and risk or opportunity added up, divided by the hours (weighted shortest job first).'},
 rice:{f:['nu','si','h'],z:b=>b.re.v*b.nu.v*b.si.v/100,t:true,text:b=>`Reach ${b.re.v} times benefit ${zeig('nu',b.nu.v)} times certainty ${zeig('si',b.si.v)}`,wie:'Reach times benefit times certainty, divided by the hours. Certainty is what RICE calls “Confidence”. Reach is 1 plus the number of steps waiting for this one.'},
 ice:{f:['nu','si','h'],z:b=>b.nu.v*b.si.v*leicht(b.h.v)/100,w:b=>b.nu.v*b.si.v/100,t:false,text:b=>`Benefit ${zeig('nu',b.nu.v)} times certainty ${zeig('si',b.si.v)} times ease ${fN(leicht(b.h.v))} (from ${fH(b.h.v)})`,wie:'Benefit times certainty times ease. Certainty is what ICE calls “Confidence”. Ease follows from the hours: half an hour is 10, two hours are 6, eleven hours or more are 1.'},
 eisen:{f:['nu','dr'],z:b=>b.nu.v+b.dr.v+(b.nu.v>=6?20:0)+(b.dr.v>=6?10:0),t:false,text:b=>`Benefit ${zeig('nu',b.nu.v)}${b.nu.v>=6?' plus 20 (important)':''} plus urgency ${zeig('dr',b.dr.v)}${b.dr.v>=6?' plus 10 (urgent)':''}`,wie:'Important and urgent first, then important, then urgent, then the rest. Important means a benefit of 6 or more, urgent means an urgency of 6 or more. Hours do not matter.'},
 eigen:{f:['nu','dr','ri','si','fr','h'],z:b=>{const g=eigenG(),s=sum(g,([,x])=>Math.abs(x));return s?sum(g,([f,x])=>x*(f==='si'?b.si.v/10:b[f].v))/s:0},t:null,text:b=>eigenG().map(([f,g])=>`${fN(g,1)} times ${FE[f].name.toLowerCase()} ${f==='si'?fN(b.si.v/10,1):zeig(f,b[f].v)}`).join(' plus ')||'no weights set',wie:'Your weights times the values, divided by the sum of the weights. Whether the result is then divided by the hours is set under “Features”.'}};
const formel=()=>F[opt('bewertung.formel')]||F.stunde,teilt=()=>{const f=formel();return f.t===null?opt('bewertung.teilen'):f.t};
const rechne=b=>{const z=formel().z(b);return{z,s:teilt()?z/Math.max(.25,b.h.v):z}};
/* What a step brings in total, regardless of how long it takes: for hour budget and 80/20 */
const ertrag=x=>memo('mm-e|'+x.id,()=>{const f=formel();return Math.max(0,(f.w||f.z)(bw(x)))});
const pkt=x=>x.id&&it(x.id)===x?memo('mm-p|'+x.id,()=>rechne(bw(x)).s):rechne(bw0(x)).s;
const fR=v=>fN(v,Math.abs(v)<10?2:1);
const rechnung=x=>{const b=bw0(x),f=formel();return`${f.text(b)}${teilt()?f.t===null?`, divided by ${fN(sum(eigenG(),([,g])=>Math.abs(g)),1)} and by ${fH(b.h.v)}`:`, divided by ${fH(b.h.v)}`:f.t===null?`, divided by ${fN(sum(eigenG(),([,g])=>Math.abs(g)),1)}`:''}, gives ${fR(rechne(b).s)}`};
const annahmen=x=>{const b=bw0(x);return formel().f.filter(f=>b[f].q!=='eigen').map(f=>`${FE[f].name} ${herL(b[f])}`)};
/* Are there own values yet? Without them, a formula that knows only benefit says next to nothing. */
const bewertet=()=>memo('mm-da',()=>P.items().some(x=>x.nu||x.si||x.dr||x.ri));
const zaehltNur=()=>!bewertet()&&['stunde','rice','ice'].includes(opt('bewertung.formel'));
const rang=()=>memo('mm-rang',()=>P.open().filter(x=>!vorg(x).length).map(x=>({x,s:pkt(x)})).sort((a,b)=>b.s-a.s||(a.x.e||'9').localeCompare(b.x.e||'9')||a.x.ord-b.x.ord));
const platz=()=>memo('mm-platz',()=>new Map(rang().map((z,i)=>[z.x.id,i+1])));
/* Service: 0 to 100, the best open step has 100. While nothing is rated, the default by date applies. */
P.provide('wert','bewertung',x=>{if(zaehltNur())return undefined;const m=memo('mm-max',()=>Math.max(0,...P.open().map(pkt)));return m>0?clamp(r1(pkt(x)/m*100),0,100):0});

/* Fields in the entry, in the table and in Excel. The faint text in an empty field shows the value used. */
const SEC='Weight and rating';let imDialog=null;
const merk=f=>x=>{imDialog=x;return!f||f(x)};
const blass=(f,g)=>Object.defineProperty(FELD[f],'ph',{enumerable:true,get:()=>{try{return imDialog?g(imDialog):''}catch(_){return''}}});
P.field({id:'w',fn:'gewicht',type:'num',min:0,max:1000,sec:SEC,name:'Weight',col:true,xl:'Weight',nur:merk(x=>!!x.p),help:'1 counts like an ordinary step, 2 counts twice as much.'});
P.field({id:'nu',fn:'bewertung',type:'num',min:1,max:10,step:1,sec:SEC,name:'Benefit, 1 to 10',col:true,xl:'Benefit',nur:merk(),help:'How much does it bring you? 10 is the most important.'});
P.field({id:'dr',fn:'bewertung',type:'num',min:1,max:10,step:1,sec:SEC,name:'Urgency, 1 to 10',col:true,xl:'Urgency',nur:merk(),help:'Leave empty and it follows from the date.'});
P.field({id:'ri',fn:'bewertung',type:'num',min:1,max:10,step:1,sec:SEC,name:'Risk or opportunity, 1 to 10',col:true,xl:'Risk or opportunity',nur:merk(),help:'What is at stake, or what does it open up?'});
P.field({id:'si',fn:'bewertung',type:'num',min:5,max:100,step:5,sec:SEC,name:'Certainty in %',col:true,xl:'Certainty %',nur:merk(),help:'How sure is it to bring the benefit you hope for?'});
P.field({id:'fr',fn:'bewertung',type:'num',min:1,max:10,step:1,sec:SEC,name:'Enjoyment, 1 to 10',col:true,xl:'Enjoyment',nur:merk(),help:'How much do you like doing it?'});
P.field({id:'mu',fn:'bewertung',type:'bool',sec:SEC,name:'Must-do',col:true,xl:'Must-do',nur:merk(x=>!!x.p&&!(x.id&&kids(x.id).length)),help:'Comes first in the hour budget once it is due, or if it has no date.'});
blass('w',x=>x.id&&it(x.id)?`now counts ${fP(anteil(it(x.id))*100)}`:'like one step');
for(const f of['nu','dr','ri','si','fr'])blass(f,x=>{const b=bw0(x)[f];return b.q==='eigen'?'':`${zeig(f,b.v)}, ${her(b)}`});
P.column({fn:'bewertung',id:'mm-rang',name:'Score',html:x=>isLeaf(x)&&x.st!=='fertig'&&!parked(x)?h`<span class="mm-zahl" data-tip="${rechnung(x)}">${fR(pkt(x))}</span>`:'',sort:x=>isLeaf(x)&&x.st!=='fertig'&&!parked(x)?pkt(x):-1e9});
P.badge('bewertung',(x,wo)=>x.mu&&x.st!=='fertig'?h`<span class="mk">Must-do</span>`:'');
P.slot('dialog','bewertung',x=>{if(!isLeaf(x)||x.st==='fertig'||parked(x))return'';const n=platz().get(x.id),a=annahmen(x);return h`<p class="mm-dia"><b>Score ${fR(pkt(x))}</b>${n?`, rank ${n} of ${rang().length}`:', waiting for another step'}. <span class="mut">${rechnung(x)}.${a.length?` ${a.join('. ')}.`:''}</span></p>`});
P.aktion({fn:'bewertung',id:'mm-pflicht',name:x=>x.mu?'No longer a must-do':'Mark as must-do',test:x=>isLeaf(x)&&x.st!=='fertig',run:x=>patch(x.id,{mu:x.mu?0:1},x.mu?'No longer a must-do':'Marked as must-do')});

/* ==================== Weights ==================== */
const lebt=p=>kids(p.id).filter(k=>k.st!=='geparkt');
/* Without its own weight, an item counts like its steps, like one step or by hours; 1 is always an ordinary step */
function grund(l,stunden){const n=l.map(k=>P.leaves(k).length),m=opt('gewicht.fehlt');if(m==='punkt')return l.map(()=>1);if(m==='gleich')return n;const hs=l.map(stunden),s=sum(hs),N=sum(n);return s>0&&N?hs.map(v=>v*N/s):n}
const alleStd=k=>sum(P.leaves(k),x=>std(x).v);
const anteile=p=>memo('mm-a|'+p.id,()=>{const l=lebt(p),g=grund(l,alleStd),u=l.map((k,i)=>k.w||g[i]),s=sum(u);return new Map(l.map((k,i)=>[k.id,s>0?u[i]/s:1/l.length]))});
const anteil=k=>{const p=par(k);return p?anteile(p).get(k.id)||0:1};
/* Share of a step in the whole goal */
const zielanteil=x=>[x,...anc(x)].reduce((a,k)=>a*anteil(k),1);
P.provide('gewicht','gewicht',x=>x.p?Math.max(1e-9,anteil(x)):1);
P.badge('gewicht',(x,wo)=>wo==='ziele'&&x.w&&x.p&&!parked(x)?h`<span class="mk" data-tip="Counts for ${fP(anteil(x)*100)} of ${zt(par(x)?.t||'')}">${fP(anteil(x)*100)}</span>`:'');
/* Splits T whole parts in the ratio r, the sum is always exact */
function verteil(T,r){const n=r.length;if(!n)return[];const s=sum(r),roh=r.map(v=>s>0?T*v/s:T/n),a=roh.map(v=>Math.floor(v+1e-9));let rest=T-sum(a);
 for(const[,i]of roh.map((v,i)=>[v-a[i],i]).sort((x,y)=>y[0]-x[0]||x[1]-y[1])){if(rest<=0)break;a[i]++;rest--}return a}
/* Sets part i to t. What is locked stays; the others even out in the ratio ref. */
function schieb(a,zu,i,t,ref=a){const T=sum(a),frei=a.map((_,j)=>j).filter(j=>j!==i&&!zu[j]),fix=sum(a.filter((_,j)=>j!==i&&zu[j])),r=[...a];if(!frei.length||zu[i])return r;
 r[i]=clamp(Math.round(t),0,T-fix);const v=verteil(T-fix-r[i],frei.map(j=>ref[j]));frei.forEach((j,k)=>r[j]=v[k]);return r}

/* ==================== Available time ==================== */
/* kapT()[n]: hours of the next n days from today, by your hours per weekday */
const KT=1900,kapT=()=>memo('mm-kap',()=>{const a=new Float64Array(KT+1);let d=today();for(let i=0;i<KT;i++){a[i+1]=a[i]+Math.max(0,+P.s.stundenAm(d)||0);d=addD(d,1)}return a});
const kapBis=d=>{const n=diffD(today(),d)+1,a=kapT();return n<=0?0:n<=KT?a[n]:a[KT]*n/KT};
const kapVon=(a,b)=>Math.max(0,kapBis(b)-(a>today()?kapBis(addD(a,-1)):0));
/* The day by which this many hours are done if this share of the time goes to it. Empty if that never happens. */
function tagNach(v,teil=1){const a=kapT(),z=v/Math.max(1e-6,teil);if(z<=1e-9)return today();if(a[KT]>=z){let l=1,r=KT;while(l<r){const m=(l+r)>>1;if(a[m]>=z-1e-9)r=m;else l=m+1}return addD(today(),l-1)}return a[KT]>0&&z/a[KT]<10?addD(today(),Math.round(KT*z/a[KT])):''}
/* Hours due per week (Monday as key), without the entries in ohne */
const lastW=ohne=>{const m=new Map();for(const x of P.open()){const d=wann(x);if(!d||d<today()||ohne?.has(x.id))continue;const k=montag(d);m.set(k,(m.get(k)||0)+std(x).v)}return m};
const nachDatum=(a,b)=>(a.e||'9').localeCompare(b.e||'9')||a.ord-b.ord,nachWert=(a,b)=>P.s.wert(b)-P.s.wert(a)||nachDatum(a,b);
/* Next free weeks for a list of steps, optionally only after the day ab, important ones first: map of step to the Sunday of the week */
function plaetze(l,ab=''){const von=ab?addD(ab,1):today(),m=lastW(new Set(l.map(x=>x.id))),mo=montag(von),w=[],r=new Map();for(let i=0;i<80;i++){const a=addD(mo,7*i),b=addD(a,6);w.push({b,h:Math.max(0,kapVon(a<von?von:a,b)-(m.get(a)||0))})}
 for(const x of[...l].sort(nachWert)){let n=std(x).v,k=0;for(;k<w.length-1;k++){const t=Math.min(n,w[k].h);w[k].h-=t;n-=t;if(n<=1e-9)break}r.set(x.id,w[k].b)}return r}
/* The first day between a and b by which this many hours add up */
const tagIm=(a,b,v)=>{for(let d=a;d<b;d=addD(d,1))if(kapVon(a,d)>=v-1e-9)return d;return b};
/* Planned days within the weeks from plaetze, as your hours fall */
const inWoche=(l,w,ab='')=>{const von=ab?addD(ab,1):today(),voll=new Map();return new Map(l.map(x=>{const b=w.get(x.id),a=addD(b,-6),n=(voll.get(b)||0)+std(x).v,d=tagIm(a<von?von:a,b,n);voll.set(b,n);return[x.id,x.s>d&&x.s<=b?x.s:d]}))};

/* ==================== Preview for several changes at once ====================
   l: [{id,name,wo,alt,c, typ:'date'|'num',v,min,max,step,un, taten:{lass:..},tat,mit:'neu'}]. mach(rows) returns operations for one step. */
let VS=null;
const vsAn=z=>z.taten?z.tat!=='lass':z.an;
const vsZeile=(z,i)=>h`<div class="mm-vz"${z.c?h` style="${z.c}"`:''}>${z.taten?h`<span class="pt"></span>`:h`<label class="ck"><input type="checkbox"${z.an?h` checked`:''} data-chg="mm.vs.an" data-i="${i}" aria-label="Apply: ${z.name}"></label>`}<span class="mm-vn"><b>${z.name}</b>${z.alt?h`<small class="mm-va">${z.alt}</small> `:''}${z.wo?h`<small>${z.wo}</small>`:''}</span><span class="mm-vw">${z.taten?h`<select class="f" data-chg="mm.vs.tat" data-i="${i}" aria-label="What to do with ${z.name}">${Object.entries(z.taten).map(([k,t])=>h`<option value="${k}"${z.tat===k?h` selected`:''}>${t}</option>`)}</select>`:''}${z.typ?h`<input class="f" type="${z.typ==='date'?'date':'number'}" value="${z.v}" data-chg="mm.vs.v" data-i="${i}" aria-label="${z.typ==='date'?'New date':'New value'} for ${z.name}"${z.typ==='num'?h` min="${z.min??0}" max="${z.max??1000}" step="${z.step||.5}" inputmode="decimal"`:''}${z.taten&&z.tat!==z.mit?h` hidden`:''}>${z.un?h`<i>${z.un}</i>`:''}`:''}</span></div>`;
function vorschau({title,text,l,mach,label,ok='Apply',extra,danach}){
 if(!l.length){P.toast('There is nothing to do here right now.');return}
 VS={z:l.map(x=>({an:true,...x})),mach,label,ok,danach};
 VS.b=sheet({title,wide:true,cls:'mm-vb',onClose:()=>VS=null,html:h`${text?h`<p class="mut mb">${text}</p>`:''}${extra?h`<div class="mm-vx">${extra}</div>`:''}${l.length>1&&!l[0].taten?h`<div class="row"><button type="button" class="b klein" data-act="mm.vs.alle" data-w="1">Select all</button><button type="button" class="b klein" data-act="mm.vs.alle" data-w="0">None</button></div>`:''}<div class="mm-vl">${VS.z.map(vsZeile)}</div><div class="mm-fu row"><button type="button" class="b pri" data-act="mm.vs.ok"></button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>`});vsZahl()}
function vsZahl(){const n=VS.z.filter(vsAn).length,b=$('[data-act="mm.vs.ok"]',VS.b.el);b.textContent=VS.z.length>1?`${VS.ok} (${n})`:VS.ok;b.disabled=!n}
chg('mm.vs.an',e=>{VS.z[+e.dataset.i].an=e.checked;vsZahl()});
chg('mm.vs.tat',e=>{const z=VS.z[+e.dataset.i];z.tat=Object.hasOwn(z.taten,e.value)?e.value:'lass';const i=$('[data-chg="mm.vs.v"]',e.closest('.mm-vz'));if(i)i.hidden=z.tat!==z.mit;vsZahl()});
chg('mm.vs.v',e=>{const z=VS.z[+e.dataset.i];if(z.typ==='date'){if(okD(e.value))z.v=e.value;else e.value=z.v}else{const v=+e.value;if(isFinite(v)&&e.value!=='')z.v=clamp(v,z.min??0,z.max??1000);e.value=z.v}});
act('mm.vs.alle',b=>{for(const z of VS.z)z.an=b.dataset.w==='1';for(const i of $$('[data-chg="mm.vs.an"]',VS.b.el))i.checked=b.dataset.w==='1';vsZahl()});
act('mm.vs.ok',()=>{const v=VS,z=v.z.filter(vsAn),ops=v.mach(z,v.b.el);v.b.close();if(ops.length&&save(ops,v.label(z.length)))v.danach?.();else P.toast('Nothing has changed.')});
/* Change entries: [id, fields] becomes operations on today’s state. What is already so drops out. */
const neuE=l=>{const m=new Map();for(const[id,f]of l){const x=m.get(id)||it(id);if(x)m.set(id,{...x,...f})}return[...m].filter(([id,x])=>JSON.stringify(P.norm(id,x))!==JSON.stringify(P.norm(id,it(id))))};
/* Move with everything below it. Completed steps and fixed dates stay, nothing open slips into the past.
   Overdue steps that would still lie in the past are spread between today and the next date. A planned day moves along. */
const rueck=(d,n)=>{if(!d||!n)return d;const v=okD(addD(d,n))||d;return n<0&&v<today()?(d<today()?d:today()):v};
function verschiebe(x,n){
 const t=today(),l=[x,...desc(x)].filter(y=>!done(y)&&!fest(y)&&(y.s||y.e||y.pd)),r=l.map(y=>({y,s:rueck(y.s,n),e:rueck(y.e,n)}));
 if(n>0){const alt=r.filter(q=>q.e&&q.e<t),z=alt.filter(q=>!kids(q.y.id).length).sort((a,b)=>a.e.localeCompare(b.e)||a.y.ord-b.y.ord),nach=r.map(q=>q.e).filter(e=>e>=t).sort()[0]||t,w=diffD(t,nach);
  z.forEach((q,j)=>q.e=addD(t,Math.round(w*(j+1)/(z.length+1))));for(const q of alt)if(kids(q.y.id).length)q.e=r.filter(k=>anc(k.y).includes(q.y)).map(k=>k.e).concat(q.e).sort().pop()}
 const plan=d=>{if(!d)return{};const v=rueck(d,n);return v<t?OHNEP:v===d?{}:{pd:v,ph:''}};
 return r.map(q=>[q.y.id,{s:q.s>q.e&&q.e?q.e:q.s,e:q.e,...plan(q.y.pd)}])}

/* ==================== Gaps in the plan ==================== */
/* Dates for steps without one: between the neighbors, otherwise at the end of the stage or goal. Neighbors more than 30 years ahead do not count. */
const ohneDatum=()=>memo('mm-od',()=>{const r=[],h0=today(),fern=addD(h0,11000),nah=d=>d&&d<=fern?d:'',wn=x=>nah(wann(x));
 for(const p of new Set(P.open().filter(x=>!wann(x)).map(x=>x.p))){const e=it(p),l=(e?lebt(e):P.open().filter(x=>x.p===p)).sort((a,b)=>a.ord-b.ord),o=e&&[e,...anc(e)].find(y=>nah(y.e)),grenze=o?.e>h0?o.e:'';
  for(let i=0;i<l.length;){if(wann(l[i])||!isLeaf(l[i])||done(l[i])){i++;continue}let j=i;while(j<l.length&&!wann(l[j])&&isLeaf(l[j])&&!done(l[j]))j++;
   const n=j-i,v=l.slice(0,i).reverse().find(wn),k=l.slice(j).find(wn),dv=v?wn(v):'',dk=k?wn(k):'';let a=[dv,nah(e?.s),h0].filter(Boolean).sort().pop(),b=dk>a?dk:grenze>a?grenze:'',g;
   if(dk&&b===dk)g=dv&&dv===a?`between ${zt(v.t,34)} and ${zt(k.t,34)}`:`before ${zt(k.t,40)}`;else if(b)g=`${dv&&dv===a?`after ${zt(v.t,34)}, `:''}before the end of ${zt(o.t,40)}`;else{b=addD(a,14*(n+1));g=dv&&dv===a?`after ${zt(v.t,40)}`:'in the next few weeks'}
   const t=diffD(a,b);for(let q=0;q<n;q++){const x=l[i+q];let d=addD(a,Math.max(1,Math.round(t*(q+1)/(n+(dk&&b===dk?1:0)))));if(d<h0)d=addD(h0,7);if(x.s>d)d=x.s;r.push({x,d,g})}
   i=j}}
 return r.sort((a,b)=>a.d.localeCompare(b.d))});
const datenPruefen=()=>vorschau({title:'Missing dates',text:'The suggestions follow the neighbors in the same goal. Change what does not fit, or clear the check mark.',l:ohneDatum().map(({x,d,g})=>({id:x.id,name:x.t,wo:pfad(x),alt:'Goes '+g,typ:'date',v:d,c:P.col(x)})),mach:z=>neuE(z.map(q=>[q.id,{e:q.v}])),label:n=>`${pl(n,'date','dates')} set`});
const ohneStd=()=>P.open().filter(x=>!x.h).sort(nachDatum);
const quelle=z=>z.q==='schnitt'?`Median of ${z.n} steps ${z.wo}`:'An assumption, because there are no similar steps yet';
const stundenPruefen=()=>vorschau({title:'Missing hours',text:'Each suggestion is the median of similar steps. These are estimates that you can change here and later.',l:ohneStd().map(x=>{const z=schaetz(x);return{id:x.id,name:x.t,wo:pfad(x),alt:quelle(z),typ:'num',v:z.v,min:.25,max:2000,step:.25,un:'h',c:P.col(x)}}),mach:z=>neuE(z.map(q=>[q.id,mitH(it(q.id)||{},q.v)])),label:n=>`Hours entered for ${pl(n,'step','steps')}`});
/* Overdue and stalled steps: new date, park, done or leave as is. If the deadline is later than the new day, it stays and only the planned day changes. */
function aufraeumen(l,title,text,ab=''){l=[...l].sort(nachDatum);const w=plaetze(l,ab),tg=inWoche(l,w,ab),nurP=(x,d)=>planbar()&&x.e>d;vorschau({title,text,ok:'Apply',l:l.map(x=>({id:x.id,name:x.t,wo:pfad(x),alt:nurP(x,tg.get(x.id))?`Still due on ${fD(x.e)}, the planned day is new`:x.e?'Currently due on '+fD(x.e):'Currently without a date',taten:{neu:'Move',park:'Park',fertig:'Is done',lass:'Leave as is'},tat:'neu',mit:'neu',typ:'date',v:(nurP(x,tg.get(x.id))?tg:w).get(x.id),c:P.col(x)})),
 mach:z=>neuE(z.map(q=>{const x=it(q.id);return[q.id,!x?{}:q.tat==='neu'?{...setzTag(x,q.v,nurP(x,q.v)),...(nurP(x,q.v)?{}:altP(x,ab))}:{st:q.tat==='park'?'geparkt':'fertig'}]})),label:n=>`${pl(n,'step','steps')} cleaned up`})}
const spaete=()=>P.open().filter(late);
/* Split into smaller steps: below the step if there is a level left, otherwise next to it */
async function teilen(x){
 const v=std(x).v,n=clamp(Math.ceil(v/4),2,6),zl=t=>t.split('\n').map(z=>z.trim().slice(0,200)).filter(Boolean),tief=P.dep(x)>1;
 const w=await P.form({title:'Split into smaller steps',text:`${zt(x.t)}${x.h?` is estimated at ${fS(x.h)}. The hours are split evenly`:''}${x.e?`${x.h?', and the':'. The'} dates run up to ${fD(x.e)}`:''}. ${tief?'The parts will stand next to the other steps.':'The parts will stand below this item.'}`,ok:'Split',fields:[{id:'l',name:'The parts, one per line',type:'area',max:4000}],values:{l:Array.from({length:n},(_,i)=>`${kurz(x.t,80)}, part ${i+1}`).join('\n')},check:w=>{const l=zl(w.l||'');return l.length<2?'Please enter at least two lines.':l.length>20?'At most 20 parts.':''}});
 const y=it(x.id);if(!w||!y)return;const l=zl(w.l),k=l.length,hs=y.h?verteil(Math.max(k,Math.round(y.h*2)),l.map(()=>1)).map(z=>z/2):l.map(()=>0),a=y.s>today()?y.s:today();
 const dat=i=>!y.e?'':i===k-1||y.e<=a?y.e:addD(a,Math.max(1,Math.round(diffD(a,y.e)*(i+1)/k))),mit={nu:y.nu,dr:y.dr,ri:y.ri,si:y.si,fr:y.fr,mu:y.mu,dp:y.dp},std1=i=>{const r=mitH(y,hs[i]);return hs[i]?r:{h:0,h1:0,h2:0}};
 if(!tief){if(save([[y.id,{...y,h:0,h1:0,h2:0,...OHNEP}],...l.map((t,i)=>P.neu({t,p:y.id,...std1(i),e:dat(i),...(i?{}:{pd:y.pd,pt:y.pt})},i))],`Split into ${k} parts`))S.open[y.id]=1;return}
 /* The first part is the current step. A fixed date applies to the last part, and whoever waited for the step then waits for all parts. */
 const neu=l.slice(1).map((t,i)=>P.neu({...mit,t,p:y.p,...std1(i+1),e:dat(i+1),...(i===k-2&&y.fix?{fix:y.fix}:{})},i)),warten=P.items().filter(z=>z.id!==y.id&&String(z.dp||'').split(' ').includes(y.id)).map(z=>[z.id,{...z,dp:[z.dp,...neu.map(n=>n[0])].join(' ')}]);
 save([[y.id,{...y,t:l[0],...std1(0),e:dat(0),fix:'',ph:''}],...neu,...warten],`Split into ${k} parts`)}
P.aktion({fn:'plancheck',id:'mm-teilen',name:'Split into smaller steps',test:x=>isLeaf(x)&&x.st!=='fertig'&&!parked(x),run:teilen});
/* Goals without an open step, active goals, conflicts */
const ohneSchritt=()=>kids('').filter(g=>!parked(g)&&!done(g)&&!offen(g).some(isLeaf));
async function naechsterSchritt(g){const w=await P.form({title:'Next step',text:`${zt(g.t)} has no open step yet. What is the first thing you can do for it?`,ok:'Create step',fields:[{id:'t',name:'Step',type:'text',max:200,pflicht:true,wide:true},{id:'e',name:'Deadline',type:'date'},{id:'h',name:'Hours',type:'num',min:0,max:2000}]});if(w&&it(g.id))save([P.neu({p:g.id,...w})],'Step created')}
const aktive=()=>memo('mm-ak',()=>{const bis=addD(today(),28);return kids('').filter(g=>!parked(g)&&!done(g)&&(g.st==='laeuft'||offen(g).some(x=>x.st==='laeuft'||wann(x)&&wann(x)<=bis)))});
const konflikte=()=>memo('mm-ko',()=>{const r=[];for(const x of P.items()){if(!x.p||done(x)||parked(x))continue;if(x.s&&x.e&&x.s>x.e)r.push({x,t:'The start is after the end.'});const o=anc(x).find(a=>a.e);if(o&&x.e>o.e)r.push({x,o,t:`Due on ${fD(x.e)}, but ${zt(o.t,40)} already ends on ${fD(o.e)}.`});if(isLeaf(x)&&x.e)for(const v of vorg(x))if(v.e>x.e)r.push({x,t:`Waits for ${zt(v.t,40)}, which is not due until ${fD(v.e)}.`})}return r});
/* Is there enough time? Hours due against free hours up to the end of the next three months, the tightest point counts */
const engste=()=>memo('mm-en',()=>{let r=null;for(let i=0;i<3;i++){const d=addM(P.zr('m',today()).bis,i),v=sum(P.open().filter(x=>wann(x)&&wann(x)<=d),x=>std(x).v),k=kapBis(d),q=k?v/k*100:v?999:0;if(!r||q>r.q)r={d,v,k,q}}return r});
const gr=k=>opt('plancheck.'+k);
const pruefungen=()=>memo('mm-pr',()=>{const o=P.open(),n=o.length,od=o.filter(x=>!wann(x)).length,oh=o.filter(x=>!x.h).length,sp=o.filter(late).length,ko=konflikte().length,os=ohneSchritt().length,ak=aktive().length,en=engste(),z=kids('').filter(g=>!parked(g)&&!done(g)).length;
 const ziel=on('auslastung')&&P.VIEW.auslastung?['View workload','auslastung']:on('budget')?['Open hour budget','budget']:['View months','monate'];
 return[{id:'datum',name:'Steps with a date',ok:!n||od/n*100<=gr('datum'),text:`${n-od} of ${n}`,zu:od&&'Suggest dates'},
 {id:'stunden',name:'Steps with hours',ok:!n||oh/n*100<=gr('stunden'),text:`${n-oh} of ${n}`,zu:oh&&'Suggest hours'},
 {id:'spaet',name:'Overdue',ok:sp<=gr('spaet'),text:sp?pl(sp,'step','steps'):'none',zu:sp&&'Clean up'},
 {id:'last',name:'Time for everything due',ok:en.q<=gr('last'),text:`${fH(en.v)} due, ${fH(en.k)} available until ${fD(en.d)}`,zu:en.q>gr('last')&&ziel[0],v:ziel[1]},
 {id:'konflikt',name:'Date conflicts',ok:!ko,text:ko?String(ko):'none',zu:ko&&'View'},
 {id:'schritt',name:'Goals with a next step',ok:!os,text:`${z-os} of ${z}`,zu:os&&'Create step'},
 {id:'ziele',name:'Goals at the same time',ok:ak<=gr('ziele'),text:`${ak} in the next four weeks, your limit is\u00a0${gr('ziele')}`,zu:ak>gr('ziele')&&'Choose'}]});
function zuViel(){vorschau({title:'Too many goals at once',text:`${aktive().length} goals are active in the next four weeks. Fewer goals at the same time get done faster. The one with the smallest benefit is at the top.`,l:[...aktive()].sort((a,b)=>bw(a).nu.v-bw(b).nu.v||nachDatum(b,a)).map(g=>({id:g.id,name:g.t,wo:AREA[area(g)],alt:`Benefit ${zeig('nu',bw(g).nu.v)}${her(bw(g).nu)?' ('+her(bw(g).nu)+')':''}, ${ca(g)}${fH(std(g).v)} left`,taten:{lass:'Keep going',spaeter:'Four weeks later',park:'Park'},tat:'lass',c:P.col(g)})),mach:z=>neuE(z.flatMap(q=>{const g=it(q.id);return!g?[]:q.tat==='park'?[[g.id,{st:'geparkt'}]]:verschiebe(g,28)})),label:n=>`${pl(n,'goal','goals')} postponed or parked`})}
const liste=(title,text,l,nach)=>sheet({title,html:()=>{const z=l();return z.length?h`<p class="mut mb">${text}</p>${z.map(nach)}`:h`<p>Nothing is open here anymore.</p>`}});
act('mm.pruef',b=>{const k=b.dataset.w;({datum:datenPruefen,stunden:stundenPruefen,spaet:()=>aufraeumen(spaete(),'Clean up overdue steps','The suggested dates fill the next free weeks, important ones first.'),last:()=>P.go(pruefungen().find(z=>z.id==='last').v),
 konflikt:()=>liste('Date conflicts','Tap an entry to change it.',konflikte,({x,t})=>h`${P.row(x,{wo:true,where:'pruefen'})}<p class="mm-un">${t}</p>`),schritt:()=>liste('Goals without a next step','A goal only moves forward once its next step is clear.',ohneSchritt,g=>h`<div class="r" style="${P.col(g)}"><span class="pt"></span><span class="rt">${P.tit(g)}</span><button type="button" class="b klein" data-act="mm.schritt" data-id="${g.id}">Create step</button></div>`),ziele:zuViel}[k])?.()});
act('mm.schritt',b=>{const g=it(b.dataset.id);b.closest('dialog')?.close();if(g)naechsterSchritt(g)});
/* Probably duplicates: almost the same words and the same numbers in the title */
const doppelt=()=>memo('mm-do',()=>{const l=P.open(),W=l.map(x=>new Set(x.t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>2||/\d/.test(w)))),m=new Map(),r=[];W.forEach((w,i)=>{for(const t of w){if(!m.has(t))m.set(t,[]);m.get(t).push(i)}});
 const zf=w=>[...w].filter(t=>/\d/.test(t)).sort().join(' ');
 for(let i=0;i<l.length&&r.length<40;i++){if(!W[i].size)continue;const c=new Map();for(const t of W[i]){const g=m.get(t);if(g.length<200)for(const j of g)if(j>i)c.set(j,(c.get(j)||0)+1)}for(const[j,n]of c)if(n/(W[i].size+W[j].size-n)>=.75&&(n>1||W[i].size===1)&&zf(W[i])===zf(W[j]))r.push([l[i],l[j]])}return r});
function doppelFrage(a,b){const k=x=>h`<div class="tafel mb" style="${P.col(x)}">${P.row(x,{wo:true,where:'pruefen'})}<p class="mut">${[x.h&&fH(x.h),x.n&&kurz(x.n,160),x.st==='laeuft'&&'already in progress'].filter(Boolean).join(', ')}</p><button type="button" class="b klein mt" data-act="mm.dop" data-id="${x.id}">Delete this one</button></div>`;
 sheet({title:'The same step twice?',html:()=>it(a.id)&&it(b.id)?h`<p class="mut mb">The titles are almost the same. Delete one of them, or hide this hint if you mean both.</p>${k(it(a.id))}${k(it(b.id))}<div class="row"><button type="button" class="b" data-act="mm.weg" data-id="pc-doppelt-${a.id}-${b.id}">Both are right</button></div>`:h`<p>Done, there is only one left.</p>`})}
act('mm.dop',b=>{const x=it(b.dataset.id);b.closest('dialog').close();if(x)save([[x.id,null]],'Deleted')});

/* ==================== Fill in one by one ==================== */
const AU={ziele:{name:'Benefit of goals',feld:'nu',frage:'How much will it bring you once you have reached it?',l:()=>kids('').filter(x=>!parked(x)&&!done(x)&&!x.nu)},h:{name:'Hours of steps',feld:'h',frage:'How many hours do you need for it?',l:ohneStd},nu:{name:'Benefit of steps',feld:'nu',frage:'How much does this step bring you?',l:()=>P.open().filter(x=>!x.nu).sort(nachDatum)}};
const auWahl=()=>Object.keys(AU).filter(k=>k==='h'||on('bewertung'));
let A=null;
function ausfuellen(art){if(!auWahl().includes(art))art=auWahl().find(k=>AU[k].l().length)||'h';if(A){A.art=art;A.ids=AU[art].l().map(x=>x.id);A.i=A.n=0;A.b.set(auHtml());return}
 A={art,ids:AU[art].l().map(x=>x.id),i:0,n:0};A.b=sheet({title:'Fill in one by one',cls:'mm-au',onClose:()=>A=null,html:auHtml()});
 A.b.el.addEventListener('keydown',e=>{if(!A||AU[A.art].feld!=='nu'||e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey||!/^\d$/.test(e.key))return;e.preventDefault();antwort(+e.key||10)})}
function auHtml(){while(A.i<A.ids.length&&!it(A.ids[A.i]))A.ids.splice(A.i,1);const a=AU[A.art],x=it(A.ids[A.i]),kopf=auWahl().length>1?P.seg('mm.au.art',Object.fromEntries(auWahl().map(k=>[k,`${AU[k].name} (${AU[k].l().length})`])),A.art,'What to fill in'):'';
 if(!x){const w=auWahl().find(k=>k!==A.art&&AU[k].l().length);return h`${kopf}<p class="mt">${A.n?`All done. ${pl(A.n,'value','values')} entered.`:'Nothing is missing here.'}</p><div class="row mt">${w?h`<button type="button" class="b pri" data-act="mm.au.art" data-w="${w}">Continue with: ${AU[w].name}</button>`:''}<button type="button" class="b" data-act="blatt.zu">Close</button></div>`}
 const nu=a.feld==='nu',v=x[a.feld],s=nu?bw(x).nu:schaetz(x),da=nu?(x.p?[]:kids('').filter(g=>g.nu&&g.id!==x.id&&!parked(g)).sort((p,q)=>q.nu-p.nu).slice(0,4)):[];
 return h`${kopf}<p class="mut mm-aun">${A.i+1} of ${A.ids.length}</p><div class="mm-auk" style="${P.col(x)}"><h3>${x.t}</h3><p class="mut">${[pfad(x)||AREA[area(x)],x.e&&'by '+fD(x.e)].filter(Boolean).join(', ')}</p>${x.n?h`<p class="mut">${kurz(x.n,200)}</p>`:''}</div><p class="mt mb"><b>${a.frage}</b></p>
 <div class="mm-zg${nu?'':' st'}" role="group" aria-label="${nu?'Benefit':'Hours'}">${(nu?[1,2,3,4,5,6,7,8,9,10]:[.5,1,1.5,2,3,4,5,6,8,10,15,20]).map(w=>h`<button type="button" class="b${!v&&w===s.v?' vs':''}" data-act="mm.au.v" data-w="${w}" aria-pressed="${v===w}">${fN(w)}</button>`)}</div>
 <p class="mut">${nu?`1 brings hardly anything, 5 is medium, 10 is the most important.${!x.p?' The benefit also applies to all steps below, as long as they have none of their own.':s.q==='erbt'?` For now it is ${zeig('nu',s.v)}, ${herL(s)}.`:''}`:s.q==='schnitt'?`Similar steps take about ${fH(s.v)}. ${quelle(s)}.`:'A rough estimate is enough.'}</p>${da.length?h`<p class="mut">For comparison: ${da.map(g=>`${fN(g.nu)} for ${zt(g.t,40)}`).join(', ')}.</p>`:''}
 ${nu?'':h`<form class="row mt" data-sub="mm.au.form"><label class="fe mm-auf"><span>Other number</span><input class="f" name="v" type="number" min="0.25" max="2000" step="any" inputmode="decimal"></label><button class="b" type="submit">Enter</button></form>`}
 <div class="row mt"><button type="button" class="b" data-act="mm.au.geh" data-w="-1"${A.i?'':h` disabled`}>Back</button><button type="button" class="b" data-act="mm.au.geh" data-w="1">${v?'Next':'Skip'}</button></div>`}
function antwort(v){const a=AU[A.art],x=it(A.ids[A.i]);if(!x){A.b.set(auHtml());return}v=a.feld==='nu'?clamp(Math.round(v),1,10):clamp(v,.25,2000);if(!x[a.feld])A.n++;patch(x.id,a.feld==='h'?mitH(x,v):{[a.feld]:v},a.feld==='nu'?'Benefit entered':'Hours entered',{quiet:true});A.i++;A.b.set(auHtml())}
act('mm.au',b=>{const k=b.dataset.w;b.closest('dialog')?.close();ausfuellen(k)});act('mm.au.v',b=>antwort(+b.dataset.w));act('mm.au.art',b=>ausfuellen(b.dataset.w));act('mm.au.geh',b=>{A.i=clamp(A.i+ +b.dataset.w,0,A.ids.length);A.b.set(auHtml())});
P.sub('mm.au.form',f=>{const v=P.num(f.elements.v.value);if(v)antwort(v)});
P.cmd({fn:'bewertung',name:'Fill in benefit and hours one by one',run:()=>ausfuellen()});

/* ==================== What changes? ==================== */
const GF={t:'Title',p:'Belongs to',b:'Area',s:'Start',e:'Deadline',st:'Status',h:'Hours',c:'Cost',n:'Note'};
function wieW(f,v){const F0=Object.hasOwn(FELD,f)?FELD[f]:null,ty=F0?.type;if(f==='p')return v?it(v)?.t||'new entry':'separate goal';if(f==='b')return Object.hasOwn(AREA,v)?AREA[v]:'none';if(f==='st')return P.ST[v];if(f==='s'||f==='e'||ty==='date')return v?fD(v):'no date';
 if(ty==='bool')return v?'yes':'no';if(v===''||v==null||v===0)return'empty';if(f==='h')return fH(v);if(f==='c')return P.fE(v);if(f==='si')return fP(v);if(ty==='ids')return String(v).split(' ').map(i=>it(i)?.t).filter(Boolean).map(t=>kurz(t,40)).join(', ');return typeof v==='number'?fN(v,2):kurz(String(v),80)}
/* Share of an item among its siblings if the operations apply. Weights alone tell nobody anything. */
const teilNeu=(ops,o)=>{const m=new Map(ops),l=lebt(par(o)).filter(k=>m.get(k.id)!==null&&m.get(k.id)?.st!=='geparkt'),g=grund(l,alleStd),u=l.map((k,i)=>+(m.get(k.id)||k).w||g[i]),s=sum(u),i=l.findIndex(k=>k.id===o.id);return s>0&&i>=0?u[i]/s:0};
/* Compares operations with today’s state: [{id,name,was,alt,neu}] */
function aend(ops){const r=[];let so=0;for(const[k,n]of ops){if(k.includes('/')){so++;continue}const o=it(k);if(!o&&!n)continue;if(!o||!n){r.push({id:k,name:(n||o).t,was:'Entry',alt:o?'exists':'',neu:n?'newly created':'deleted'});continue}
  const z=P.norm(k,{...o,...n});for(const f of[...Object.keys(GF),...Object.keys(FELD)]){const a=o[f]??'',b=z[f]??'';if((a||'')!==(b||''))r.push(f==='w'&&par(o)&&!parked(o)?{id:k,name:o.t,was:'Share',alt:fA(anteil(o)*1000),neu:fA(teilNeu(ops,o)*1000)}:{id:k,name:o.t,was:GF[f]||FELD[f].name.split(',')[0],alt:wieW(f,a),neu:wieW(f,b)})}}
 if(so)r.push({id:'',name:'Settings and records',was:pl(so,'entry','entries'),alt:'',neu:'changed'});return r}
const aendTafel=ops=>{const l=aend(ops);return l.length?h`<div class="scroll"><table class="mm-tb"><thead><tr><th>Entry</th><th>What</th><th>Now</th><th>After</th></tr></thead><tbody>${l.slice(0,200).map((z,i)=>h`<tr>${i&&l[i-1].id===z.id?h`<td></td>`:h`<th scope="row">${z.name}</th>`}<td>${z.was}</td><td class="mut">${z.alt}</td><td><b>${z.neu}</b></td></tr>`)}</tbody></table></div>${l.length>200?h`<p class="mut mt">And ${pl(l.length-200,'more change','more changes')}.</p>`:''}`:h`<p>There is nothing left to change here.</p>`};
/* Settings of several features in one window, without leaving the view */
async function einstellen(ids,title){const l=ids.filter(on).flatMap(i=>P.FN[i].opts.map(o=>({...o,id:i+'.'+o.id,o})));if(!l.length)return;
 const w=await P.form({title,fields:l.map(f=>({...f,help:f.text,pflicht:false,wide:f.type==='wahl'||f.type==='bool',ph:f.type==='num'?String(opt(f.id)):'',neg:f.min<0})),values:Object.fromEntries(l.map(f=>[f.id,opt(f.id)]))});
 if(!w)return;const n={};for(const f of l){let v=w[f.id];if(f.type==='num')v=v===''?f.std:clamp(+v,f.min,f.max);else if(f.type==='bool')v=!!v;if(String(v)!==String(opt(f.id)))n[f.id]=v}
 if(Object.keys(n).length)P.setFn(n,'Settings changed')}
act('mm.stell',b=>einstellen(b.dataset.w.split(' '),b.dataset.t||'Adjust'));

/* ==================== Own suggestions ==================== */
const woche=()=>memo('mm-wo',()=>kapBis(addD(today(),90))/13);
const nachVorn=(l,title,text)=>{const pb=planbar(),w=plaetze(l),v=pb?inWoche(l,w):w;vorschau({title,text:pb?text+' Each step gets a planned day, its deadline stays.':text,l:l.map(x=>({id:x.id,name:x.t,wo:pfad(x),alt:`${ca(x)}${fH(std(x).v)}${x.e?(pb?', due on ':', currently ')+fD(x.e):''}`,typ:'date',v:x.e&&x.e<v.get(x.id)?x.e:v.get(x.id),c:P.col(x)})),mach:z=>neuE(z.map(q=>[q.id,setzTag(it(q.id),q.v,pb)])),label:n=>`${pl(n,'step','steps')} ${pb?'scheduled':'brought forward'}`})};
const machbar=x=>!vorg(x).length&&!wartet(x)&&!fest(x);
P.hint({fn:'plancheck',id:'pc',run(){
 const r=[],o=P.open(),n=o.length,H=(id,art,titel,text,gewinn,go,m={})=>r.push({id,art,titel,text,gewinn,go,...m});if(!n)return ohneSchritt().slice(0,20).map(g=>({id:'pc-naechster-'+g.id,art:'Next step',titel:`${zt(g.t,80)} has no next step`,text:'A goal without an open step gets stuck. A small first step is enough.',gewinn:55,go:()=>naechsterSchritt(it(g.id))}));
 const od=ohneDatum().length,qd=od/n*100;if(od)H('pc-datum','Dates',`${pl(od,'step has','steps have')} no date`,'Without a date they are missing from months, workload and forecast. The suggested days lie between the neighbors in the same goal.',qd>gr('datum')?clamp(45+qd/2,45,82):22,datenPruefen,{stufe:od,weicht:'st-autoplan'});
 const oh=ohneStd().length,qh=oh/n*100;if(oh)H('pc-stunden','Hours',`${pl(oh,'step has','steps have')} no hours`,'Until you enter something, the planner uses the median of similar steps. You can check the suggestions and apply them together.',qh>gr('stunden')?clamp(42+qh/2,42,80):21,stundenPruefen,{stufe:oh});
 const alt=addD(today(),-gr('alt')),sp=spaete(),ls=sp.filter(x=>x.e<=alt);if(ls.length){const e=[...ls].sort(nachDatum)[0];H('pc-spaet','Clean up',`${pl(ls.length,'step has','steps have')} been overdue for at least ${pl(gr('alt'),'day','days')}`,`The oldest is ${zt(e.t,60)}, due on ${fD(e.e)}. Give it a new date, park it or check it off, and the plan is right again.`,clamp(70+ls.length*2,70,95),()=>aufraeumen(ls.map(x=>it(x.id)).filter(Boolean),'Clean up overdue steps','The suggested dates fill the next free weeks, important ones first.'),{stufe:ls.length})}
 for(const g of ohneSchritt())H('pc-naechster-'+g.id,'Next step',`${zt(g.t,80)} has no next step`,'A goal without an open step gets stuck. A small first step is enough.',55,()=>naechsterSchritt(it(g.id)));
 const bald=addD(today(),60);for(const x of o.filter(x=>x.h>=gr('gross')&&(x.st==='laeuft'||wann(x)&&wann(x)<=bald)).sort((a,b)=>b.h-a.h).slice(0,12)){const w=x.h/Math.max(.1,woche());H('pc-gross-'+x.id,'Split',`${zt(x.t,80)} is large at ${fS(x.h)}`,w>=1.5?`That is about ${fN(w)} weeks of all your time. In parts, you see earlier whether it moves forward.`:'Parts are easier to fit into a week, and you see earlier whether it moves forward.',clamp(38+x.h/2,38,64),()=>{const y=it(x.id);if(y)teilen(y)})}
 {const m=new Map();for(const{x,o:e}of konflikte())if(e&&isLeaf(x))m.set(e.id,[...(m.get(e.id)||[]),x]);for(const[id,l]of m){const e=it(id),d=l.map(x=>x.e).sort().pop();r.push({id:'pc-ende-'+id,art:'Dates',titel:`${zt(e.t,80)} ends before its steps`,text:`${pl(l.length,'step is','steps are')} after the end on ${fD(e.e)}. The end moves to ${fD(d)}.`,gewinn:58,label:'End adjusted',weicht:'st-kf-',ops:()=>[[id,{...it(id),e:d}]]})}}
 const ak=aktive().length;if(ak>gr('ziele'))H('pc-zuviel','Less at once',`${ak} goals are active at the same time`,`Your limit is ${gr('ziele')}. At ${fS(woche())} per week, each goal gets about ${fH(woche()/ak)}. Fewer goals at once get done faster.`,clamp(48+(ak-gr('ziele'))*4,48,75),zuViel,{stufe:ak});
 const lz=addD(today(),-gr('laeuft')),seit=x=>x.u?P.iso(new Date(x.u)):x.s,la=o.filter(x=>x.st==='laeuft'&&seit(x)&&seit(x)<=lz&&!P.s.minuten(x.id,lz,today()));if(la.length)H('pc-laeuft','Clean up',la.length===1?`${zt(la[0].t,80)} has been in progress for a long time`:`${la.length} steps have been in progress for a long time`,`Nothing has changed there for at least ${gr('laeuft')} days. Is it done, parked, or does it need a new date?`,46,()=>aufraeumen(la.map(x=>it(x.id)).filter(Boolean),'In progress for a long time','Decide for each step how it goes on.'),{stufe:la.length});
 const en=engste();if(en.q>gr('last'))H('pc-last','Time',`You will be about ${fS(en.v-en.k)} short by ${fD(en.d)}`,`Due: ${fH(en.v)}, available: ${fH(en.k)}. Postpone, shorten or park what brings the least.`,clamp(55+(en.q-100)/6,55,88),()=>P.go(on('budget')?'budget':'monate'),{stufe:Math.round(en.v-en.k),weicht:'st-glaetten'});
 return r}});
P.hint({fn:'plancheck',id:'pc-doppelt',run:()=>!gr('doppelt')?[]:doppelt().slice(0,20).map(([a,b])=>({id:`pc-doppelt-${a.id}-${b.id}`,art:'Duplicate',titel:'Almost the same step twice',text:`${zt(a.t,70)}${a.p!==b.p&&par(a)?` (${kurz(par(a).t,40)})`:''} and ${zt(b.t,70)}${a.p!==b.p&&par(b)?` (${kurz(par(b).t,40)})`:''}.`,gewinn:44,go:()=>{const x=it(a.id),y=it(b.id);if(x&&y)doppelFrage(x,y)}}))});
P.hint({fn:'optimierer',id:'op',run(){
 const r=[],o=P.open(),so=addD(montag(today()),6),mo=montag(today()),frei=kapVon(today(),so)-(lastW().get(mo)||0);
 /* Bring short steps forward while there is still room this week */
 const k=[];let v=0;for(const x of o.filter(x=>x.h&&x.h<=1&&machbar(x)&&(!wann(x)||wann(x)>so)&&!(x.s>so)).sort(nachWert))if(v+x.h<=frei&&k.length<5){k.push(x);v+=x.h}
 if(k.length>1)r.push({id:'op-schnell',stufe:k.length,weicht:'hz-woche-',art:'Bring forward',titel:`${k.length} short steps still fit into this week`,text:`They take ${fH(v)} together, and about ${fH(frei)} is free. Doing them now makes room later.`,gewinn:36+k.length*2,go:()=>nachVorn(k.map(x=>it(x.id)).filter(Boolean),'Bring short steps forward','The suggestion is the next week with free hours.')});
 /* Finish what is almost done */
 const bald=addD(today(),14);for(const e of P.items().filter(e=>kids(e.id).length&&!parked(e)&&!done(e))){const p=P.prog(e),l=offen(e);if(p.n<3||p.pc<70||!l.length||l.length>2||sum(l,x=>std(x).v)>woche()||!l.every(machbar)||l.some(x=>x.st==='laeuft'||wann(x)&&wann(x)<=bald||x.s>bald))continue;
  r.push({id:'op-fast-'+e.id,art:'Finish',titel:`${zt(e.t,80)} is almost done`,text:`Only ${l.map(x=>`${zt(x.t,60)}`).join(' and ')} ${l.length>1?'are':'is'} left, about ${fH(sum(l,x=>std(x).v))}.`,gewinn:clamp(34+p.pc/5,34,54),go:()=>nachVorn(l.map(x=>it(x.id)).filter(Boolean),'Finish what is almost done','The suggestion is the next week with free hours.')})}
 /* Steps that several others wait for */
 const vorn=new Set(P.s.naechste().slice(0,3).map(x=>x.id));for(const x of o){const m=macht(x);if(m.length<2||!machbar(x)||vorn.has(x.id)||x.st==='laeuft'||wann(x)&&wann(x)<=addD(today(),7))continue;r.push({id:'op-engpass-'+x.id,stufe:m.length,art:'Bottleneck',titel:`${m.length} steps are waiting for ${zt(x.t,80)}`,text:`This unblocks ${m.slice(0,3).map(y=>`${zt(y.t,50)}`).join(', ')}${m.length>3?` and ${wtr(m.length-3)}`:''}.`,gewinn:clamp(44+m.length*4,44,68),go:()=>{const y=it(x.id);if(y)nachVorn([y],'Bring bottleneck forward','The suggestion is the next week with free hours.')}})}
 return r}});
P.hint({fn:'bewertung',id:'be',run(){const z=kids('').filter(x=>!parked(x)&&!done(x)),l=z.filter(x=>!x.nu);if(!l.length)return[];const leer=l.length===z.length;
 return[{id:'be-ziele',stufe:l.length,art:'Rate',titel:leer?'Tell the planner what brings you the most':`${pl(l.length,'goal has','goals have')} no benefit value yet`,text:leer?'No goal has a benefit value yet, so the planner sorts almost only by date. One number per goal is enough, the steps below inherit it.':'Until then, the planner assumes 5 of 10. One number per goal is enough.',gewinn:leer?78:44,go:()=>ausfuellen('ziele')}]}});

/* ==================== Search in the background ====================
   Wait briefly after every change, then ask one feature after another in the browser’s idle time. If something changes in between, the search starts over. */
const OP={l:[],stand:'',um:'',n:0,weg:new Set()};let opT=0,opNr=0,opW='';
const opJetzt=()=>P.rev+'|'+today(),ruhe=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(()=>f({timeRemaining:()=>10}),60);
const frage=v=>{const l=v.run();return Array.isArray(l)?l.filter(z=>z&&z.id&&z.titel&&(typeof z.ops==='function'||typeof z.go==='function')).map(z=>({id:String(z.id),art:String(z.art||P.FN[v.fn]?.name||'Other'),titel:String(z.titel),text:String(z.text||''),gewinn:clamp(+z.gewinn||0,0,100),label:String(z.label||'Applied'),ops:z.ops,go:z.go,stufe:+z.stufe||0,weicht:z.weicht||'',v})):[]};
function sucheAn(){const s=opJetzt();if(!P.loaded||OP.stand===s||opW===s)return;opW=s;clearTimeout(opT);opT=setTimeout(suche,OP.stand?400:40)}
function suche(){const s=opJetzt(),nr=++opNr,q=P.aktiv(P.HINT),r=[];let i=0;
 const weiter=z=>{if(nr!==opNr)return;if(s!==opJetzt()){sucheAn();return}do{if(q[i])r.push(...frage(q[i]));i++}while(i<q.length&&z.timeRemaining()>5);if(i<q.length){ruhe(weiter);return}
  /* Own suggestions give way when another feature has something more precise on the same point */
  const da=new Set(),neu=r.filter(z=>!da.has(z.id)&&da.add(z.id)&&!(z.weicht&&r.some(y=>y.id.startsWith(z.weicht)))).sort((a,b)=>b.gewinn-a.gewinn||a.titel.localeCompare(b.titel,'en')),sig=l=>l.map(z=>z.id+z.titel+z.text+z.gewinn).join('\n'),anders=!OP.stand||sig(neu)!==sig(OP.l)||OP.weg.size>0,d=new Date();
  Object.assign(OP,{l:neu,stand:s,n:new Set(q.map(v=>v.fn)).size,um:p2(d.getHours())+':'+p2(d.getMinutes())});OP.weg.clear();zahlNeu();
  if(anders&&['optimierer','uebersicht'].includes(S.v))later();else{const e=$('#mm-um');if(e)e.textContent=opStand()}};
 ruhe(weiter)}
P.hook('draw','optimierer',sucheAn);
/* What was hidden comes back once it has become clearly worse */
const ig=()=>rec('o/ig')||{},verborgen=z=>{const o=ig();if(!Object.hasOwn(o,z.id))return false;const s=+String(o[z.id]).split('|')[1]||0;return!(s&&z.stufe>=Math.max(s+3,s*1.5))};
const schwelle=()=>({viel:0,normal:25,wenig:60})[opt('optimierer.menge')];
const alleV=()=>OP.l.filter(z=>!OP.weg.has(z.id)&&z.gewinn>=schwelle()&&!verborgen(z));
const opMehr=new Set();
/* Only the first few per kind, the rest is behind a button */
const jeArt=(l,ganz=opMehr)=>{const m=new Map(),je=opt('optimierer.je');return l.filter(z=>{const n=(m.get(z.art)||0)+1;m.set(z.art,n);return n<=je||ganz.has(z.art)})};
P.hook('zahl:minmax','optimierer',()=>jeArt(alleV(),new Set()).length);
/* The number on the tab changes without redrawing the page */
function zahlNeu(){const b=$('#tabs [data-nav="minmax"]');if(!b)return;const n=sum(P.hooks('zahl:minmax'),f=>f());let e=$('.nz',b);if(!n){e?.remove();return}if(!e){e=document.createElement('span');e.className='nz';b.append(' ',e)}e.textContent=n>99?'99+':n}
const opStand=()=>OP.stand?`Last checked at ${OP.um} with ${pl(OP.n,'feature','features')}.`:'The plan is being checked right now.';
function frisch(id){let z=OP.l.find(y=>y.id===id);if(z&&OP.stand!==opJetzt())z=frage(z.v).find(y=>y.id===id);if(!z){P.toast('This has already been taken care of.');OP.weg.add(id);later()}return z}
act('mm.op.ja',b=>{const id=b.dataset.id,z=frisch(id);b.closest('dialog')?.close();if(!z)return;if(z.go){z.go();return}const ops=z.ops();if(Array.isArray(ops)&&ops.length&&save(ops,z.label)){OP.weg.add(id);zahlNeu()}else P.toast('There is nothing left to change here.')});
act('mm.op.was',b=>{const z=frisch(b.dataset.id);if(!z)return;const ops=z.ops()||[];sheet({title:'What changes?',wide:true,html:h`<p class="mb"><b>${z.titel}</b></p>${aendTafel(ops)}<div class="mm-fu row"><button type="button" class="b pri" data-act="mm.op.ja" data-id="${z.id}"${ops.length?'':h` disabled`}>Apply</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>`})});
/* Hide: entries stay for a year at most, so the list does not grow forever */
act('mm.weg',b=>{const id=b.dataset.id,z=OP.l.find(y=>y.id===id),alt=addD(today(),-365),o=Object.fromEntries(Object.entries(ig()).filter(([,v])=>String(v).slice(0,10)>=alt));b.closest('dialog')?.close();o[id]=today()+(z?.stufe?'|'+z.stufe:'');save([['o/ig',o]],'Hidden');zahlNeu()});
act('mm.op.da',b=>{const o={...ig()};delete o[b.dataset.id];save([['o/ig',Object.keys(o).length?o:null]],'Will be shown again')});
act('mm.op.art',b=>{S.mmArt=b.dataset.w==='alle'?'':b.dataset.w;keep();later()});act('mm.op.mehr',b=>{opMehr.add(b.dataset.w);later()});

const vZeile=(z,weg)=>h`<article class="mm-v"><div class="mm-vt"><h4>${z.titel}</h4><p>${z.text}</p></div><span class="mk">${z.art}</span><div class="mm-vk">${weg?h`<button type="button" class="b klein" data-act="mm.op.da" data-id="${z.id}">Show again</button>`:h`${z.go?h`<button type="button" class="b klein pri" data-act="mm.op.ja" data-id="${z.id}">View</button>`:h`<button type="button" class="b klein pri" data-act="mm.op.ja" data-id="${z.id}">Apply</button><button type="button" class="b klein" data-act="mm.op.was" data-id="${z.id}">What changes?</button>`}<button type="button" class="b klein" data-act="mm.weg" data-id="${z.id}">Hide</button>`}</div></article>`;
const zustand=l=>h`<div class="mm-zu">${l.map(z=>h`<div class="mm-zz${z.ok?'':' nok'}"><i class="mm-ic" aria-hidden="true"></i><span class="mm-zn">${z.name}</span><span class="mm-zw">${z.text}</span><span class="mm-zo">${z.ok?'OK':'check'}</span><span class="mm-zk">${z.zu?h`<button type="button" class="b klein" data-act="mm.pruef" data-w="${z.id}">${z.zu}</button>`:''}</span></div>`)}</div>`;
P.view({id:'optimierer',fn:'optimierer',gr:G,name:'Optimizer',html(){
 const n=P.items().length,pc=on('plancheck'),pr=pc&&n?pruefungen():[],gut=pr.filter(z=>z.ok).length,a=alleV(),arten=[...new Set(a.map(z=>z.art))].sort((p,q)=>p.localeCompare(q,'en')),art=arten.includes(S.mmArt)?S.mmArt:'',l0=art?a.filter(z=>z.art===art):a,l=art?l0:jeArt(l0),rest=art?[]:arten.map(k=>[k,l0.filter(z=>z.art===k).length-l.filter(z=>z.art===k).length]).filter(([,m])=>m>0),vb=OP.l.filter(z=>verborgen(z)&&!OP.weg.has(z.id)),leise=OP.l.filter(z=>!verborgen(z)&&z.gewinn<schwelle()).length;
 if(!n)return h`<div class="kopf"><h2>Optimizer</h2></div>${P.empty('Suggestions appear here as soon as your plan has a goal with a few steps.',h`<button type="button" class="b pri" data-act="mm.neu">Create your first goal</button>`)}`;
 return h`<div class="kopf"><h2>Optimizer</h2><div class="row"><button type="button" class="b klein" data-act="mm.au">Fill in values</button><button type="button" class="b klein" data-act="mm.stell" data-w="optimierer plancheck" data-t="Adjust the optimizer">Adjust</button></div><p class="mut">Checks your plan after every change. Nothing changes until you tap it. <span id="mm-um">${opStand()}</span></p></div>
 ${pc?h`<details class="mm-kopf" data-auf="mm-zu"${P.auf('mm-zu',!matchMedia('(max-width:760px)').matches)}><summary><h3>State of the plan</h3><span class="mut">${gut} of ${pr.length} OK</span></summary>${zustand(pr)}</details>`:h`<p class="mut mb">“Plan check” is off. When it is on, you see here what is missing or contradictory in the plan. <button type="button" class="lnk" data-act="mm.an" data-w="plancheck">Turn on</button></p>`}
 <div class="mm-vs"><h3>${OP.stand?a.length?pl(a.length,'suggestion','suggestions'):'No suggestions':'Suggestions'}</h3>${arten.length>1?P.seg('mm.op.art',{alle:`All (${a.length})`,...Object.fromEntries(arten.map(k=>[k,`${k} (${a.filter(z=>z.art===k).length})`]))},art||'alle','Filter by kind'):''}</div>
 ${!OP.stand?h`<p class="mut">The plan is being checked right now, this takes a moment.</p>`:!a.length?h`<p class="mut mb">Right now there is nothing worth a tip.${leise?` ${pl(leise,'small suggestion is','small suggestions are')} hidden by your setting.`:''}${on('werkbank')?' On the workbench you can adjust shares, hours and dates yourself.':''}</p>${on('werkbank')?h`<button type="button" class="b" data-v="werkbank">Open workbench</button>`:''}`:''}
 ${[['Look at these first',z=>z.gewinn>=70],['Worth it',z=>z.gewinn<70&&z.gewinn>=40],['When you have time',z=>z.gewinn<40]].map(([t,f])=>{const g=l.filter(f);return g.length?h`<section class="mm-vg"><h3>${t}</h3>${g.map(z=>vZeile(z))}</section>`:''})}
 ${rest.length?h`<div class="row mt"><span class="mut">More of these:</span>${rest.map(([k,m])=>h`<button type="button" class="b klein" data-act="mm.op.mehr" data-w="${k}">${k} (${m})</button>`)}</div>`:''}
 ${vb.length?h`<details class="mt" data-auf="mm-ig"${P.auf('mm-ig')}><summary>${vb.length} hidden</summary>${vb.map(z=>vZeile(z,true))}</details>`:''}`}});
act('mm.neu',()=>P.erstes());act('mm.an',b=>P.schalte([b.dataset.w],true));
P.slot('uebersicht','optimierer',()=>{if(!P.items().length)return'';const pr=on('plancheck')?pruefungen():[],l=alleV().slice(0,3);return h`<section class="tafel"><h3>What makes the plan better</h3>${pr.length?h`<p class="mut mb">${pr.filter(z=>z.ok).length} of ${pr.length} checks OK.</p>`:''}${l.length?h`<ul class="mm-li">${l.map(z=>h`<li>${z.titel}</li>`)}</ul>`:h`<p class="mut">${OP.stand?'No suggestions right now.':'The plan is being checked right now.'}</p>`}<p class="mt"><button type="button" class="b klein" data-v="optimierer">Open optimizer</button></p></section>`});
P.cmd({fn:'optimierer',name:'Check and improve the plan',run:()=>P.go('optimierer')});
P.cmd({fn:'plancheck',name:'Suggest missing dates',run:datenPruefen});P.cmd({fn:'plancheck',name:'Suggest missing hours',run:stundenPruefen});P.cmd({fn:'plancheck',name:'Clean up overdue steps',run:()=>aufraeumen(spaete(),'Clean up overdue steps','The suggested dates fill the next free weeks, important ones first.')});

/* ==================== Workbench ====================
   Draft per goal or stage in S.mmE[id]: {w:{child:per mille}, nu:{child:benefit}, h:{child:hours}, d:{child:new date}, lo:{child:1 locked}, ez:1 move the end along}.
   It stays on this device only and is kept until it is applied or discarded. */
const EW=()=>{const o=S.mmE;return o&&typeof o==='object'&&!Array.isArray(o)?o:S.mmE={}};
/* The date a row hangs on: its own, for a stage without an end the latest step inside it */
const bezug=k=>k.e||offen(k).map(x=>x.e).filter(Boolean).sort().pop()||'';
const basisE=p=>memo('mm-ba|'+p.id,()=>verteil(1000,lebt(p).map(k=>anteile(p).get(k.id)||0)));
/* Read the draft and leave out everything that no longer fits or changes nothing */
function entwurf(p){
 const l=lebt(p),e=Object.hasOwn(EW(),p.id)?EW()[p.id]:null,r={w:null,nu:{},h:{},d:{},lo:{},ez:0};if(!e||typeof e!=='object')return r;
 const hol=(f,ok)=>{const o=e[f];if(o&&typeof o==='object')for(const k of l)if(Object.hasOwn(o,k.id)){const v=ok(o[k.id],k);if(v!==undefined)r[f][k.id]=v}};
 r.w={};hol('w',v=>+v>=0&&isFinite(+v)?+v:undefined);if(!Object.keys(r.w).length||einheiten(p,r).every((u,i)=>u===basisE(p)[i]))r.w=null;
 hol('nu',(v,k)=>{v=clamp(Math.round(+v)||1,1,10);const b=bw(k).nu;return b.q==='eigen'&&b.v===v?undefined:v});
 hol('h',(v,k)=>{if(!(+v>0)||!offen(k).length)return;v=clamp(+v,.25,5000);const b=std(k);return b.v===v&&(b.q==='eigen'||!isLeaf(k))?undefined:v});
 /* A draft may be days old: what has passed in the meantime counts from today */
 hol('d',(v,k)=>{v=okD(String(v));if(v&&v<today())v=today();return v&&v!==bezug(k)&&offen(k).length&&!(isLeaf(k)&&fest(k))?v:undefined});
 hol('lo',v=>v?1:undefined);r.ez=e.ez?1:0;return r}
const einheiten=(p,e)=>e.w?verteil(1000,lebt(p).map((k,i)=>Object.hasOwn(e.w,k.id)?e.w[k.id]:basisE(p)[i])):basisE(p);
const zahlAend=e=>(e.w?1:0)+['nu','h','d'].reduce((a,f)=>a+Object.keys(e[f]).length,0);
/* Spread T hours over steps, in half hours and in the same ratio as before, each keeps at least half an hour */
const stundenAuf=(l,T)=>verteil(Math.max(0,Math.round(T*2)-l.length),l.map(x=>Math.max(0,std(x).v-.5))).map(z=>(z+1)/2);
/* Hours per week for this goal: own number, otherwise what the plan has for the next 13 weeks */
const wVor=p=>memo('mm-wv|'+p.id,()=>{const bis=addD(today(),90),l=offen(p),n=sum(l.filter(x=>x.e&&x.e<=bis),x=>std(x).v)/13;if(n>=.5)return{v:clamp(halb(n),.5,Math.max(.5,Math.floor(woche()*2)/2)),t:'This is what the plan has for the next 13 weeks.'};return{v:Math.max(.5,halb(woche()/Math.max(1,aktive().length))),t:'Your time, split evenly across the active goals.'}});
const wStd=p=>{const v=S.mmWo&&typeof S.mmWo==='object'&&Object.hasOwn(S.mmWo,p.id)?+S.mmWo[p.id]:0;return v>0&&isFinite(v)?clamp(v,.5,100):wVor(p).v};

/* Everything the workbench shows, calculated for one draft */
function modell(p,e){
 const l=lebt(p),u=einheiten(p,e),fak=+P.s.faktor(area(p))||1,W=wStd(p),teil=W/Math.max(.1,woche());
 const z=l.map((k,i)=>{const off=offen(k),leaf=isLeaf(k),H=e.h[k.id],hs=H==null?off.map(x=>std(x).v):leaf?[H]:stundenAuf(off,H),b=bezug(k),n=b&&e.d[k.id]?diffD(b,e.d[k.id]):0,nuK=e.nu[k.id],neu=n?new Map(verschiebe(k,n)):null;
  const s=off.map((x,j)=>{const w=bw(x),q=[x,...anc(x)].find(y=>y===k||y.nu);return{x,i,h:hs[j],d:!x.e?(leaf&&e.d[k.id]||''):neu?.get(x.id)?.e||x.e,v:(q===k&&nuK!=null?nuK:w.nu.v)*w.si.v/100}});
  return{k,s,u:u[i],H:sum(s,y=>y.h),V:sum(s,y=>y.v),n,d:b?rueck(b,n):e.d[k.id]||'',nu:nuK??bw(k).nu.v,zu:!!e.lo[k.id],leaf,offen:off.length,f:'',spaet:false}});
 const a=z.flatMap(r=>r.s).sort((x,y)=>(x.d||'9999').localeCompare(y.d||'9999')||x.x.ord-y.x.ord);let c=0;
 for(const q of a){c+=q.h*fak;const f=tagNach(c,teil),r=z[q.i];r.f=f&&r.f!=='nie'?f:'nie';if(q.d&&(!f||f>q.d))r.spaet=true}
 const H=sum(a,q=>q.h),V=sum(a,q=>q.v),mit=a.filter(q=>q.d),Vm=sum(mit,q=>q.v),max=z.map(r=>r.d).filter(Boolean).sort().pop()||'',grenze=p.e||par(p)?.e||'',ende=e.ez&&grenze&&max>grenze?max:grenze||max;
 return{z,H,V,W,teil,max,grenze,ende,nach:grenze?z.filter(r=>r.d>grenze&&r.offen).length:0,vh:H?V/H:0,pg:sum(z,r=>r.u/1000*(r.leaf?(r.k.st==='fertig'?100:0):P.prog(r.k).pc)),
  fertig:!a.length?'':tagNach(c,teil)||'nie',noetig:!ende||!a.length?null:ende<today()?Infinity:H*fak/((diffD(today(),ende)+1)/7),mitte:Vm?addD(today(),Math.round(sum(mit,q=>q.v*diffD(today(),q.d))/Vm)):'',spaet:z.filter(r=>r.spaet).length}}
/* The draft becomes changes to entries */
function opsAus(p,e){
 const M=new Map(),setz=(id,f)=>M.set(id,{...M.get(id),...f}),l=lebt(p);
 if(e.w){const N=sum(grund(l,alleStd)),u=einheiten(p,e);l.forEach((k,i)=>setz(k.id,{w:Math.max(.001,Math.round(u[i]*N)/1000)}))}
 for(const k of l){const id=k.id,b=bezug(k);if(e.nu[id]!=null)setz(id,{nu:e.nu[id]});
  if(e.h[id]!=null){if(isLeaf(k))setz(id,mitH(k,e.h[id]));else{const o=offen(k),t=stundenAuf(o,e.h[id]);o.forEach((x,j)=>setz(x.id,mitH(x,t[j])))}}
  if(e.d[id]){if(b)for(const[i,f]of verschiebe(k,diffD(b,e.d[id])))setz(i,f);else setz(id,{e:e.d[id],s:k.s>e.d[id]?e.d[id]:k.s})}}
 const m=modell(p,e);if(e.ez&&p.e&&m.max>p.e)setz(p.id,{e:m.max});return neuE([...M])}

/* History of drafts, so that slider moves can be taken back too */
const WH=new Map(),merkeE=p=>{const l=WH.get(p.id)||[];l.push(JSON.stringify(EW()[p.id]||null));if(l.length>60)l.shift();WH.set(p.id,l)};
function legE(p,e){const leer=!zahlAend(e)&&!Object.keys(e.lo).length&&!e.ez;if(leer)delete EW()[p.id];else EW()[p.id]=e}

/* Goal on the workbench: the chosen one, otherwise the one with the most open steps in the next 90 days */
const wbKann=x=>!!x&&kids(x.id).length>0&&!parked(x);
function wbZiel(){const x=S.mmZiel?it(String(S.mmZiel)):null;if(wbKann(x))return x;const bis=addD(today(),90),l=kids('').filter(g=>wbKann(g)&&lebt(g).length).map(g=>({g,n:offen(g).filter(y=>wann(y)&&wann(y)<=bis).length+(done(g)?-1:0)})).sort((a,b)=>b.n-a.n);return l[0]?.g||null}
const versch=n=>{const a=Math.abs(n);return!n?'':`${a%7?pl(a,'day','days'):pl(a/7,'week','weeks')} ${n>0?'later':'earlier'}`};
/* The date slider counts weeks. Overdue dates jump to a day still ahead with the first step. */
const ueber=b=>b<today()?Math.ceil(diffD(b,today())/7):0,wochenVon=(b,n)=>{const o=ueber(b);return!n?0:o?Math.max(1,Math.round(n/7)-o+1):Math.round(n/7)},tageVon=(b,w)=>{const o=ueber(b);return!w?0:o?7*(o-1+w):7*w};
const fA=u=>fN(u/10,1)+'%',fT=d=>d==='nie'?'not in sight':d?fD(d):'open';

/* Texts and slider positions for drawing and for every move after it, so that both always show the same */
function bild(p,e){
 const m=modell(p,e),m0=modell(p,{w:null,nu:{},h:{},d:{},lo:{},ez:0}),bs=basisE(p),T={},V={},I={},frei=m.z.filter(r=>!r.zu).length,n=zahlAend(e),hoch=p.p?anteil(p):0;
 m.z.forEach((r,i)=>{const k=r.k,r0=m0.z[i],b=bw(k).nu,hq=std(k),bz=bezug(k),fs=r.leaf&&fest(k),weg=!r.offen,id=k.id,nurW=r.zu||frei<2;
  T['a'+i]=fA(r.u);T['uw'+i]=[r.u!==bs[i]?'before: '+fA(bs[i]):hoch?`${fP1(r.u/10*hoch)} of the whole goal`:'',nurW&&!r.zu&&(m.z.length>1?'only free row':'only row')].filter(Boolean).join(', ');
  T['un'+i]=weg?'':e.nu[id]!=null?`before: ${fN(r0.nu,1)}${her(b)?', '+her(b):''}`:her(b);
  T['uh'+i]=weg?'':e.h[id]!=null?`before: ${fH(r0.H)}${her(hq)?', '+her(hq):''}`:her(hq);
  T['ud'+i]=weg?'':fs?'fixed date':e.d[id]?(bz?`${versch(r.n)}, before: ${fD(bz)}`:'before: no date'):bz?(k.st!=='fertig'&&bz<today()?'overdue':''):'no date';
  T['m'+i]=[r.leaf?(k.st==='fertig'?'done':''):`${P.prog(k).d} of ${P.prog(k).n} done`,!weg&&`benefit per hour ${fN(r.H?r.V/r.H:0,2)}`,!weg&&(r.f==='nie'?'end not in sight':`done around ${fT(r.f)}`)].filter(Boolean).join(', ');
  T['z'+i]=[fA(r.u),!weg&&`benefit ${fN(r.nu,1)}`,!weg&&fH(r.H),r.d&&!weg&&'by '+fD(r.d)].filter(Boolean).join(', ');V['s'+i]=r.spaet;
  const z=r.zu||weg;I['rw'+i]={v:Math.round(r.u/10),dis:nurW,txt:fA(r.u)};I['nw'+i]={v:r1(r.u/10),dis:nurW};
  I['rn'+i]={v:Math.round(r.nu),dis:z,txt:fN(r.nu)+' of 10'};I['nn'+i]={v:r1(r.nu),dis:z};
  const hm=Math.max(20,Math.ceil(Math.max(r0.H*2,r.H)/10)*10);I['rh'+i]={v:r.H,max:hm,dis:z,txt:fS(r.H)};I['nh'+i]={v:Math.round(r.H*100)/100,dis:z};
  const w=bz?wochenVon(bz,r.n):0,mi=!bz||ueber(bz)?0:-Math.min(26,Math.floor(diffD(today(),bz)/7));I['rd'+i]={v:clamp(w,mi,26),min:mi,dis:z||fs||!bz,txt:r.d?`${fD(r.d)}${r.n?', '+versch(r.n):''}`:'no date'};I['nd'+i]={v:r.d,dis:z||fs}});
 const K=(id,a,b,f)=>{T['k'+id]=f(a);T['v'+id]=f(a)===f(b)?'unchanged':'before: '+f(b)};
 K('pg',m.pg,m0.pg,fP);K('h',m.H,m0.H,fH);K('vh',m.vh,m0.vh,v=>fN(v,2));K('fe',m.fertig,m0.fertig,d=>d?fT(d):'nothing open');K('no',m.noetig,m0.noetig,v=>v==null?'no end':v===Infinity?'end has passed':fH(r1(v)));K('mi',m.mitte,m0.mitte,d=>d?fD(d):'no date');
 V.no=m.noetig!=null&&m.noetig>m.W+.05;V.fe=m.fertig==='nie'||!!m.ende&&m.fertig>m.ende;
 T.sp=m.spaet?`${pl(m.spaet,'row misses its','rows miss their')} date${m.spaet>1?'s':''} at ${fH(m.W)} per week.`:`At ${fH(m.W)} per week, every date can be met.`;V.sp=m.spaet>0;
 T.na=`${pl(m.nach,'date is','dates are')} after the end on ${fD(m.grenze)}.`;V.na=m.nach>0;T.ez=`Move the end along to ${fD(m.max)}`;V.ez=m.nach>0&&!!p.e;
 T.n=n?`Apply (${n})`:'Apply';T.w=fH(m.W);V.n=n>0;return{T,V,I,m,n}}

const mw=(b,k,cls='')=>h`<span data-mw="${k}"${cls?h` class="${cls}"`:''}>${b.T[k]||''}</span>`;
const zelle=(b,c,i,un,k)=>{const r=b.I['r'+c+i],n=b.I['n'+c+i],nm=REG[c],t=`${nm} of ${zt(k.t,80)}`,d=c==='d',gr={w:[0,100,1,.1],n:[1,10,1,1],h:[.5,r.max,.5,.25],d:[r.min,26,1]}[c];
 return h`<div class="mm-z mm-sp-${c}"><input type="range" class="f mm-rg" id="mm-r${c}${i}" data-mi="r${c}${i}" data-inp="mm.w" data-chg="mm.w" data-z="${c}" data-i="${i}" min="${gr[0]}" max="${gr[1]}" step="${gr[2]}" value="${r.v}" aria-label="${t}" aria-valuetext="${r.txt}"${r.dis?h` disabled`:''}><span class="mm-ne"><input type="${d?'date':'number'}" class="f" id="mm-n${c}${i}" data-mi="n${c}${i}" data-inp="mm.w" data-chg="mm.w" data-z="${c}" data-i="${i}" value="${n.v}" aria-label="${t}"${d?h` min="${today()}"`:h` min="${gr[0]}" max="${c==='h'?5000:gr[1]}" step="${gr[3]}" inputmode="decimal"`}${n.dis?h` disabled`:''}>${un?h`<i>${un}</i>`:''}</span><small data-mw="u${c}${i}">${b.T['u'+c+i]}</small></div>`};
const REG={w:'Share',n:'Benefit',h:'Hours',d:'Date'},FZ={w:'w',n:'nu',h:'h',d:'d'};
/* Parts of the band: one color, every other one lighter, with the number of the row */
const band=(l,b)=>h`<div class="mm-bd" role="img" aria-label="Shares: ${b.m.z.map((r,i)=>`${i+1} ${fA(r.u)}`).join(', ')}">${l.map((k,i)=>h`<i class="${i%2?'zwei':''}" data-mb="${i}" style="flex-grow:${b.m.z[i].u}" data-tip="${i+1}. ${k.t}"><b>${i+1}</b></i>`)}</div>`;
const wKz=(b,id,name,tip,warn)=>h`<div class="kz mm-kz" data-tip="${tip}" tabindex="0"><span>${name}</span><b data-mw="k${id}"${warn?h` data-mk="${id}"${b.V[id]?h` class="late"`:''}`:''}>${b.T['k'+id]}</b><small data-mw="v${id}">${b.T['v'+id]}</small></div>`;
P.view({id:'werkbank',fn:'werkbank',gr:G,name:'Workbench',html(){
 const p=wbZiel();if(!p)return h`<div class="kopf"><h2>Workbench</h2></div>${P.empty(P.items().length?'The workbench needs a goal with sub-items. Create a few stages or steps below a goal.':'The workbench shows the sub-items of a goal with sliders. Create a goal first.',h`<button type="button" class="b pri" data-act="mm.neu">${P.items().length?'New entry':'Create your first goal'}</button>`)}`;
 const l=lebt(p),e=entwurf(p),b=bild(p,e),reg=Object.hasOwn(REG,S.mmReg)?S.mmReg:'w',gp=kids(p.id).filter(k=>k.st==='geparkt'),andere=Object.keys(EW()).map(it).filter(x=>wbKann(x)&&x.id!==p.id&&zahlAend(entwurf(x))),ul=l.filter(k=>!e.lo[k.id]),wv=wVor(p),wm=Math.max(5,Math.ceil(woche()),b.m.W),beste=ul.filter(k=>isLeaf(k)&&k.st!=='fertig'&&!fest(k)&&k.e).length>1;
 const opt1=x=>h`<option value="${x.id}"${x.id===p.id?h` selected`:''}>${x.p?'\u2003':''}${kurz(x.t,70)}</option>`;
 return h`<div class="kopf"><h2>Workbench</h2><label class="mm-wahl"><span>Goal or stage</span><select class="f" id="mm-ziel" data-chg="mm.w.ziel">${kids('').filter(wbKann).flatMap(g=>[g,...kids(g.id).filter(wbKann)]).map(opt1)}</select></label><p class="mut">Move the sliders and see at once what that changes. Your plan stays as it is until you apply it.</p>${andere.length?h`<p class="mut">Open drafts: ${P.join(andere.map(x=>h`<button type="button" class="lnk" data-act="mm.w.zu" data-id="${x.id}">${kurz(x.t,50)}</button>`),', ')}</p>`:''}</div>
 <div class="mm-wb" data-reg="${reg}" style="${P.col(p)}">
 <section class="mm-su" aria-label="Effect"><div class="mm-ks">${wKz(b,'fe','Done around','Open hours, one after the other, at your hours per week for this goal. An estimate.',1)}${wKz(b,'no','Needed per week','Open hours, spread over the time until the end.',1)}${wKz(b,'h','Open','Sum of the hours of all open steps. Missing ones are estimated.')}${wKz(b,'vh','Benefit per hour','Benefit times certainty of all open steps, divided by their hours.')}${wKz(b,'mi','Benefit on average by','Dates of the open steps, weighted by their benefit. The earlier this is, the sooner you get something out of it.')}${wKz(b,'pg','Progress','What is done, weighted by the shares.')}</div>
 <div class="row mm-kn"><button type="button" class="b klein pri" data-act="mm.w.ok" data-mw="n" data-mx="n"${b.n?'':h` disabled`}>${b.T.n}</button><button type="button" class="b klein" data-act="mm.w.liste" data-mx="n"${b.n?'':h` disabled`}>What changes?</button><button type="button" class="b klein" data-act="mm.w.zurueck"${WH.get(p.id)?.length?'':h` disabled`} id="mm-zur">Back</button><button type="button" class="b klein" data-act="mm.w.weg" data-mx="n"${b.n?'':h` disabled`}>Discard</button></div></section>
 ${l.length?h`<label class="mm-wo"><span>Hours per week for this goal</span><input type="range" class="f mm-rg" id="mm-wo" data-inp="mm.w.wo" data-chg="mm.w.wo" min="0.5" max="${wm}" step="0.5" value="${b.m.W}" aria-valuetext="${b.T.w}"><output data-mw="w">${b.T.w}</output><small>${S.mmWo&&Object.hasOwn(S.mmWo,p.id)?h`Just for trying out. <button type="button" class="lnk" data-act="mm.w.wo0">Back to ${fH(wv.v)}</button>`:wv.t}</small></label>
 <p class="mm-ho${b.V.sp?' late':''}" data-mw="sp" data-mk="sp">${b.T.sp}</p>
 <div class="mm-na" data-mv="na"${b.V.na?'':h` hidden`}><span class="late" data-mw="na">${b.T.na}</span><label class="chk" data-mv="ez"${b.V.ez?'':h` hidden`}><input type="checkbox" data-chg="mm.w.ez"${e.ez?h` checked`:''}><span data-mw="ez">${b.T.ez}</span></label></div>
 ${band(l,b)}
 <details class="mm-hi" data-auf="mm-hi"${P.auf('mm-hi',!matchMedia('(max-width:760px)').matches)}><summary>Distribute for me</summary><div class="mm-hf"><span class="row"><b>Shares</b>${[['gleich','All equal'],['std','By hours'],['nu','By benefit']].map(([k,t])=>h`<button type="button" class="b klein" data-act="mm.w.teil" data-w="${k}"${ul.length>1?'':h` disabled`}>${t}</button>`)}</span><span class="row"><b>Dates</b><button type="button" class="b klein" data-act="mm.w.folge"${beste?'':h` disabled data-tip="This needs at least two open steps with a date directly below this item."`}>Best first</button><button type="button" class="b klein" data-act="mm.w.gleich"${ul.some(k=>offen(k).length)?'':h` disabled`}>By hours per week</button></span><span class="row"><b>Hours</b><button type="button" class="b klein" data-act="mm.w.schaetz"${ul.some(k=>isLeaf(k)&&!k.h&&k.st!=='fertig'&&e.h[k.id]==null)?'':h` disabled`}>Estimate missing</button></span></div><p class="mut">Locked rows stay as they are. The shares always add up to 100%.</p></details>
 <div class="mm-rw">${P.seg('mm.w.reg',REG,reg,'Which slider')}</div>
 <div class="mm-wt"><div class="mm-wz mm-wk" aria-hidden="true"><span></span>${Object.values(REG).map(t=>h`<span>${t}</span>`)}</div>${l.map((k,i)=>{const zu=!!e.lo[k.id],weg=!offen(k).length;return h`<div class="mm-wz${weg?' done':''}"><div class="mm-wn"><button type="button" class="mm-sl" data-act="mm.w.lo" data-id="${k.id}" aria-pressed="${zu}" aria-label="Lock ${k.t}" data-tip="${zu?'Locked. Tap to free the sliders again.':'Lock: this row stays as it is.'}"></button><span class="mm-nr">${i+1}</span><div>${P.tit(k,'knapp')}${zu?h`<span class="mk">locked</span>`:''}</div></div>${zelle(b,'w',i,'%',k)}${zelle(b,'n',i,'',k)}${zelle(b,'h',i,'h',k)}${zelle(b,'d',i,'',k)}<div class="mm-wi"><small class="mm-kz2">${mw(b,'z'+i)}</small><small>${mw(b,'m'+i)}<span class="late" data-mv="s${i}"${b.V['s'+i]?'':h` hidden`}>, after the date</span></small>${isLeaf(k)?'':h`<button type="button" class="lnk" data-act="mm.w.zu" data-id="${k.id}">Edit sub-items</button>`}</div></div>`})}</div>`:P.empty('All sub-items are parked.')}
 ${p.p?h`<p class="mt"><button type="button" class="b klein" data-act="mm.w.zu" data-id="${p.p}">Back to ${zt(par(p)?.t||'',50)}</button></p>`:''}${gp.length?h`<p class="mut mt">Parked and not counted: ${gp.map(k=>k.t).join(', ')}.</p>`:''}
 <details class="mt" data-auf="mm-wr"${P.auf('mm-wr')}><summary>How this is calculated</summary><div class="mm-tx"><p>A share says how much of the goal a sub-item makes up. If you raise one, the others give way in the same ratio, and the sum stays 100%. Shares are applied as weights, where 1 counts like an ordinary step.</p><p>“Done around” works through the open steps by date, with your hours per week for this goal. Missing hours are estimated from similar steps, missing benefit is inherited or set to 5.</p><p>The hours of a stage are spread over its open steps in the same ratio as before. If you move a stage, its open steps move along. Fixed dates and completed steps stay, and nothing slips into the past.</p></div></details></div>`},
 after(el){const p=wbZiel(),w=$('.mm-wb',el);if(!p||!w){WB=null;return}const sam=a=>{const m=new Map();for(const x of $$(`[data-${a}]`,w)){const k=x.getAttribute('data-'+a);m.set(k,[...(m.get(k)||[]),x])}return m};WB={id:p.id,el:w,T:sam('mw'),V:sam('mv'),K:sam('mk'),I:sam('mi'),X:sam('mx'),B:sam('mb'),ref:WB?.id===p.id?WB.ref:null}}});
let WB=null,wbT=0;
/* Enter new values without redrawing. The element under the finger stays untouched. */
function wbZeig(aktiv){
 const p=it(WB.id);if(!p)return;const b=bild(p,entwurf(p));
 for(const[k,l]of WB.T){const t=b.T[k]||'';for(const x of l)if(x.textContent!==t)x.textContent=t}
 for(const[k,l]of WB.V)for(const x of l)x.hidden=!b.V[k];for(const[k,l]of WB.K)for(const x of l)x.classList.toggle('late',!!b.V[k]);for(const l of WB.X.values())for(const x of l)x.disabled=!b.n;
 for(const[k,[x]]of WB.I){const z=b.I[k];if(!z)continue;if(z.max!=null&&+x.max!==z.max&&x.type==='range')x.max=z.max;if(z.min!=null&&+x.min!==z.min&&x.type==='range')x.min=z.min;if(z.txt)x.setAttribute('aria-valuetext',z.txt);if(x!==aktiv&&x.value!==String(z.v)){x.value=z.v;x.defaultValue=x.value}}
 b.m.z.forEach((r,i)=>{const x=WB.B.get(String(i))?.[0];if(x)x.style.flexGrow=r.u});$('#mm-zur').disabled=!WH.get(p.id)?.length;return b}
const spaetKeep=()=>{clearTimeout(wbT);wbT=setTimeout(keep,300)};
/* One slider move. As long as the same share is moved, the others even out against the state at the start: there and back gives the same result. */
function wbSetz(p,e,c,i,roh){
 const l=lebt(p),k=l[i];if(!k||e.lo[k.id])return;const id=k.id;
 if(c==='w'){const key='w'+i;if(WB?.ref?.key!==key){const r={key,u:[...einheiten(p,e)]};if(WB)WB.ref=r;else return void(e.w=anteilSetz(p,e,r.u,i,roh*10))}e.w=anteilSetz(p,e,WB.ref.u,i,roh*10);return}
 if(WB)WB.ref=null;if(c==='n')e.nu[id]=clamp(Math.round(+roh)||1,1,10);
 if(c==='h'&&+roh>0){const o=offen(k);e.h[id]=isLeaf(k)?clamp(+roh,.25,5000):clamp(Math.round(roh*2)/2,o.length/2,5000)}
 if(c==='d'){const b=bezug(k);if(typeof roh==='number'){if(b){const n=tageVon(b,roh);if(n)e.d[id]=rueck(b,n);else delete e.d[id]}}else if(okD(roh)&&roh>=today())e.d[id]=roh;else if(!roh)delete e.d[id]}}
const anteilSetz=(p,e,u,i,t)=>{const l=lebt(p),zu=l.map(k=>!!e.lo[k.id]),s=sum(u.filter((_,j)=>j!==i&&!zu[j]));return Object.fromEntries(schieb(u,zu,i,t,s>0?u:basisE(p)).map((v,j)=>[l[j].id,v]))};
inp('mm.w',el=>{const p=WB&&it(WB.id);if(!p)return;const c=el.dataset.z,i=+el.dataset.i;if(el.value===''&&c!=='d')return;if(c==='d'&&el.type==='date'&&el.value&&!(okD(el.value)&&el.value>=today()))return;
 if(WB.los!==el.id){WB.los=el.id;merkeE(p)}const e=entwurf(p);wbSetz(p,e,c,i,el.type==='range'?+el.value:c==='d'?el.value:P.num(el.value));legE(p,e);const b=wbZeig(el);
 /* No further: the slider stops at the last possible point */
 if(c==='w'&&el.type==='range'&&b&&Math.abs(b.I['rw'+i].v-el.value)>=1)el.value=b.I['rw'+i].v;spaetKeep()});
/* A date field already reports while you type. It gets its valid value only once the focus leaves. */
const wbFest=el=>{if(!WB||!it(WB.id))return;const z=wbZeig(el)?.I[el.dataset.mi];if(z){el.value=z.v;el.defaultValue=el.value}};
chg('mm.w',el=>{if(!WB)return;WB.los='';if(el.type!=='date'||document.activeElement!==el)wbFest(el);keep()});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches?.('.mm-wb input[type=date]'))wbFest(el)});
inp('mm.w.wo',el=>{const p=WB&&it(WB.id);if(!p)return;if(!S.mmWo||typeof S.mmWo!=='object')S.mmWo={};S.mmWo[p.id]=clamp(+el.value,.5,100);el.setAttribute('aria-valuetext',fH(+el.value));wbZeig(el);spaetKeep()});
chg('mm.w.wo',el=>{el.defaultValue=el.value;keep();later()});act('mm.w.wo0',()=>{const p=wbZiel();if(p&&S.mmWo)delete S.mmWo[p.id];keep();later()});
chg('mm.w.ez',el=>{const p=wbZiel(),e=entwurf(p);merkeE(p);e.ez=el.checked?1:0;legE(p,e);wbZeig();keep()});
chg('mm.w.ziel',el=>{S.mmZiel=el.value;keep();later()});
const wbGeh=id=>{S.mmZiel=id;keep();P.go('werkbank')};
act('mm.w.zu',b=>{wbGeh(b.dataset.id);later()});act('mm.w.reg',b=>{S.mmReg=b.dataset.w;keep();later()});
/* Changes the draft and redraws */
const wbTu=f=>()=>{const p=wbZiel();if(!p)return;const e=entwurf(p),v=JSON.stringify(e);if(f(p,e,lebt(p))===false)return;if(JSON.stringify(e)===v){P.toast('It is already like that.');return}merkeE(p);legE(p,e);if(WB)WB.ref=null;keep();later()};
act('mm.w.lo',b=>wbTu((p,e)=>{const i=b.dataset.id;if(e.lo[i])delete e.lo[i];else e.lo[i]=1})());
act('mm.w.teil',b=>wbTu((p,e,l)=>{const u=einheiten(p,e),frei=l.map((_,i)=>i).filter(i=>!e.lo[l[i].id]),T=sum(frei,i=>u[i]),m=modell(p,e),r=frei.map(i=>{const k=l[i];return b.dataset.w==='gleich'?1:b.dataset.w==='nu'?m.z[i].nu:m.z[i].H+sum(P.leaves(k).filter(x=>x.st==='fertig'),x=>std(x).v)}),v=verteil(T,r),n=[...u];frei.forEach((i,j)=>n[i]=v[j]);e.w=n.some((x,i)=>x!==basisE(p)[i])?Object.fromEntries(l.map((k,i)=>[k.id,n[i]])):null})());
/* Best first: the same dates, but the step with the most benefit per hour gets the earliest one. Predecessors stay ahead of it, even if they belong to another goal. */
function besteFolge(p,e){
 const m=modell(p,e),l=m.z.filter(r=>r.leaf&&r.offen&&!r.zu&&!fest(r.k)&&r.d),tage=l.map(r=>r.d).sort(),da=new Set(),ids=new Set(l.map(r=>r.k.id)),r={},rest=l.sort((a,b)=>b.V/b.H-a.V/a.H||a.d.localeCompare(b.d)||a.k.ord-b.k.ord);
 const innen=q=>vorg(q.k).every(v=>!ids.has(v.id)||da.has(v.id)),aussen=(q,t)=>vorg(q.k).every(v=>ids.has(v.id)||!(v.e>t))&&!(wartet(q.k)&&q.k.wd>t);
 for(const t of tage){let i=rest.findIndex(q=>innen(q)&&aussen(q,t));if(i<0)i=Math.max(0,rest.findIndex(innen));const[q]=rest.splice(i,1);da.add(q.k.id);r[q.k.id]=t}return r}
const mitD=(p,e,neu)=>{for(const id in neu){const t=neu[id]<today()?today():neu[id];if(t===bezug(it(id))||neu[id]===bezug(it(id)))delete e.d[id];else e.d[id]=t}};
act('mm.w.folge',wbTu((p,e)=>mitD(p,e,besteFolge(p,e))));
/* Set dates so that the hours per week are enough for them, in the current order */
act('mm.w.gleich',wbTu((p,e)=>{const m=modell(p,e),fak=+P.s.faktor(area(p))||1,r={};let c=0;for(const z of m.z.filter(z=>z.offen).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')||a.k.ord-b.k.ord)){c+=z.H*fak;const t=tagNach(c,m.teil);if(!z.zu&&!(z.leaf&&fest(z.k))&&t)r[z.k.id]=t}mitD(p,e,r)}));
act('mm.w.schaetz',wbTu((p,e,l)=>{for(const k of l)if(isLeaf(k)&&!k.h&&k.st!=='fertig'&&!e.lo[k.id]&&e.h[k.id]==null)e.h[k.id]=schaetz(k).v}));
act('mm.w.zurueck',()=>{const p=wbZiel(),l=p&&WH.get(p.id);if(!l?.length)return;const jetzt=JSON.stringify(EW()[p.id]||null);let t;do t=l.pop();while(l.length&&t===jetzt);const v=JSON.parse(t);if(v)EW()[p.id]=v;else delete EW()[p.id];if(WB)WB.ref=null;keep();later()});
act('mm.w.weg',()=>{const p=wbZiel();if(!p)return;const lo=entwurf(p).lo;merkeE(p);legE(p,{w:null,nu:{},h:{},d:{},lo,ez:0});if(WB)WB.ref=null;keep();later();P.toast('Draft discarded. “Back” restores it.')});
function wbOk(){const p=wbZiel();if(!p)return;const e=entwurf(p),n=zahlAend(e),ops=opsAus(p,e);if(!ops.length){P.toast('There is nothing left to change here.');return}merkeE(p);if(save(ops,`${pl(n,'change','changes')} applied`)){legE(p,{w:null,nu:{},h:{},d:{},lo:e.lo,ez:0});if(WB)WB.ref=null;keep()}}
act('mm.w.ok',b=>{b.closest('dialog')?.close();wbOk()});
act('mm.w.liste',()=>{const p=wbZiel(),e=entwurf(p);sheet({title:'What changes?',wide:true,html:h`<p class="mut mb">Draft for ${zt(p.t)}. When you apply it, all of this becomes a single step that you can undo.</p>${aendTafel(opsAus(p,e))}<div class="mm-fu row"><button type="button" class="b pri" data-act="mm.w.ok">Apply</button><button type="button" class="b" data-act="blatt.zu">Close</button></div>`})});
P.aktion({fn:'werkbank',id:'mm-werkbank',name:'Open on the workbench',test:x=>wbKann(x)||!!x.p&&wbKann(par(x)),run:x=>{wbGeh(wbKann(x)?x.id:x.p);later()}});
/* While a slider is being dragged, a background sync must not redraw it: the core waits as long as a focused field is changed. */
document.addEventListener('pointerdown',e=>{if(!e.target.matches?.('input.mm-rg'))return;if(WB)WB.los='';e.target.focus({preventScroll:true})});
/* Suggestions: a better order, and shares that are far away from the hours */
P.hint({fn:'werkbank',id:'wb',run(){const r=[];
 for(const p of P.items().filter(x=>wbKann(x)&&!done(x))){const l=lebt(p),mit=l.filter(k=>isLeaf(k)&&k.st!=='fertig'&&k.e&&!fest(k));
  if(mit.length>2&&new Set(mit.map(k=>Math.round(bw(k).nu.v*bw(k).si.v))).size>1&&mit.filter(k=>k.nu||k.si).length>1&&!zahlAend(entwurf(p))){const e={w:null,nu:{},h:{},d:{},lo:{},ez:0},a=modell(p,e);mitD(p,e,besteFolge(p,e));const b=modell(p,e),t=a.mitte&&b.mitte?diffD(b.mitte,a.mitte):0;
   if(t>=7)r.push({id:'wb-folge-'+p.id,art:'Order',titel:`${zt(p.t,80)}: best first`,text:`In a different order, you get the benefit ${pl(t,'day','days')} earlier on average, with the same dates. The workbench shows the draft.`,gewinn:clamp(34+t/2,34,72),go:()=>{const q=it(p.id);if(!q)return;const n=entwurf(q);merkeE(q);mitD(q,n,besteFolge(q,n));legE(q,n);wbGeh(q.id);later()}})}
  if(l.length>1&&l.filter(k=>k.w).length>1){const an=anteile(p),hs=l.map(alleStd),H=sum(hs);if(H>4){const d=l.map((k,i)=>({k,a:an.get(k.id),b:hs[i]/H})).filter(z=>offen(z.k).length&&z.b-z.a>.3).sort((x,y)=>y.b-y.a-x.b+x.a)[0];if(d)r.push({id:'wb-gewicht-'+p.id,art:'Effort',titel:`${zt(d.k.t,80)} costs a lot and counts for little`,text:`It takes ${fP(d.b*100)} of the hours but counts for ${fP(d.a*100)} of ${zt(p.t,50)}. Cut it down, or should it count for more?`,gewinn:42,go:()=>{wbGeh(p.id);later()}})}}}
 return r}});

/* ==================== Sliders for one entry (ranking, matrix) ==================== */
/* While sliding, only the display changes. It is saved on release, one undo step each time */
const NEUN={nu:'Benefit',dr:'Urgency',ri:'Risk or opportunity',si:'Certainty',fr:'Enjoyment',h:'Hours'};
function regler(x,f,wo){const b=bw(x)[f],R=FE[f],max=f==='h'?Math.max(R.max,Math.ceil(b.v/10)*10):R.max,id=`mm-${wo}-${f}`;
 if(f==='h'&&kids(x.id).length)return h`<div class="mm-rr"><span>Hours</span><span class="mut">Sum of the open steps: ${fH(b.v)}</span></div>`;
 return h`<div class="mm-rr"><label for="${id}">${R.name}</label><input type="range" class="f mm-rg" id="${id}" data-inp="mm.v" data-chg="mm.v" data-id="${x.id}" data-z="${f}" min="${R.min}" max="${max}" step="${R.step}" value="${b.v}" aria-valuetext="${zeig(f,b.v)}"${P.dis()}><output>${zeig(f,b.v)}</output><small>${x[f]?h`<button type="button" class="lnk" data-act="mm.v.ab" data-id="${x.id}" data-z="${f}" aria-label="${R.name}: clear own value">Clear own value</button>`:herL(b)}</small></div>`}
inp('mm.v',el=>{const x=it(el.dataset.id),f=el.dataset.z;if(!x||!Object.hasOwn(NEUN,f))return;const v=+el.value;el.nextElementSibling.textContent=zeig(f,v);el.setAttribute('aria-valuetext',zeig(f,v));const y={...x,[f]:v},w=el.closest('[data-mlive]');
 if(w){const s=rechne(bw0(y)).s,r=$('[data-ml="r"]',w),t=$('[data-ml="s"]',w),n=$('[data-ml="p"]',w);if(r)r.textContent=rechnung(y)+'.';if(t)t.textContent=fR(s);if(n&&isLeaf(x))n.textContent=`rank ${1+rang().filter(z=>z.x.id!==x.id&&z.s>s).length} of ${rang().length}`}
 mxPunkt(x.id,y)});
chg('mm.v',el=>{const f=el.dataset.z,x=it(el.dataset.id);if(!x||!Object.hasOwn(NEUN,f))return;el.defaultValue=el.value;patch(x.id,f==='h'?mitH(x,+el.value):{[f]:+el.value},`${NEUN[f]} changed`,{quiet:true})});
act('mm.v.ab',b=>{const f=b.dataset.z;if(Object.hasOwn(NEUN,f))patch(b.dataset.id,{[f]:0},`${NEUN[f]} without its own value again`)});
chg('mm.v.mu',el=>patch(el.dataset.id,{mu:+el.checked},el.checked?'Marked as must-do':'No longer a must-do'));
chg('mm.formel',el=>P.setFn({'bewertung.formel':el.value},'Formula changed'));
const formelWahl=()=>{const o=P.FN.bewertung.opts[0];return h`<label class="mm-wahl"><span>Formula</span><select class="f" id="mm-formel" data-chg="mm.formel"${P.dis()}>${Object.entries(o.options).map(([k,t])=>h`<option value="${k}"${opt('bewertung.formel')===k?h` selected`:''}>${t}</option>`)}</select></label>`};
/* While nothing is rated, the order says little. That is stated here, with the shortest way to change it. */
const leerHinweis=t=>zaehltNur()?h`<div class="mm-le"><p><b>Nothing has its own benefit value yet.</b> ${t} One number per goal is enough to start with, the steps below inherit it.</p><button type="button" class="b pri klein" data-act="mm.au" data-w="ziele">Rate goals</button></div>`:'';
const formelText=()=>{const f=formel(),o=P.open(),n=o.length,z=k=>f.f.includes(k)?o.filter(x=>bw(x)[k].q!=='eigen').length:0;return h`<details class="mt" data-auf="mm-fw"${P.auf('mm-fw')}><summary>How this is calculated</summary><div class="mm-tx"><p>${f.wie}</p>${n?h`<p>Steps without a value of their own, out of ${n} open ones: ${f.f.filter(k=>k!=='re').map(k=>`${FE[k].name.toLowerCase()} ${z(k)}`).join(', ')}. What is missing comes from the goal, the date or similar steps. Otherwise benefit 5, risk 5, enjoyment 5 and certainty 80% apply.</p>`:''}${teilt()?h`<p>Because the result is divided by the hours, long work without a date slips to the back, even if it is important. ${on('mindest')?h`Under <button type="button" class="lnk" data-v="mindest">Minimum time</button> you can keep a fixed share free for it.`:h`The feature “Minimum time per area” keeps a fixed share free for it. <button type="button" class="lnk" data-act="mm.an" data-w="mindest">Turn on</button>`}</p>`:''}${opt('bewertung.formel')==='eigen'?h`<p><button type="button" class="b klein" data-act="mm.stell" data-w="bewertung" data-t="Your own formula">Adjust weights</button></p>`:''}</div></details>`};

/* ==================== Ranking ==================== */
let rlN=60,rlAuf='',rlFest=null;
/* Right edge of a row: value with bar, the date below or beside it */
const rand=(t,v,max,tip,x)=>h`<span class="mm-re"><span class="mm-sc"${tip?h` data-tip="${tip}"`:''}><b>${t}</b>${v==null?'':h`<i><u style="width:${Math.round(clamp(v/max,0,1)*100)}%"></u></i>`}</span>${x?h`<span class="mm-dt${late(x)?' late':''}">${wann(x)?fD(wann(x)):'no date'}</span>`:''}</span>`;
P.view({id:'rangliste',fn:'rangliste',gr:G,name:'Ranking',filter:true,html(){
 const r=rang(),pl0=platz(),alle=P.open();if(!alle.length)return h`<div class="kopf"><h2>Ranking</h2></div>${P.empty(P.items().length?'There are no open steps.':'All open steps appear here by score as soon as your plan has some.',h`<button type="button" class="b pri" data-act="mm.neu">${P.items().length?'New entry':'Create your first goal'}</button>`)}`;
 if(!r.some(z=>z.x.id===rlAuf)){rlAuf='';rlFest=null}
 /* While a row is open, the order stays put, otherwise the row would jump away under the finger */
 let l=r;if(rlFest){const p=new Map(rlFest.map((i,n)=>[i,n]));l=[...r].sort((a,b)=>(p.get(a.x.id)??1e9)-(p.get(b.x.id)??1e9))}
 l=l.filter(z=>P.passt(z.x));const max=Math.max(1e-9,r[0]?.s||0),zu=alle.filter(x=>vorg(x).length&&P.passt(x)).map(x=>({x,s:pkt(x)})).sort((a,b)=>b.s-a.s);
 return h`<div class="kopf"><h2>Ranking</h2><div class="row">${formelWahl()}<button type="button" class="b klein" data-act="mm.au" data-w="nu">Fill in values</button></div><p class="mut">${pl(r.length,'open step','open steps')}, highest score first. Open a row to see the calculation and change values.</p></div>
 ${leerHinweis(teilt()?'That is why only the shortest steps are at the top.':'That is why all of them are almost tied.')}
 ${l.length?h`<div class="mm-rl">${l.slice(0,rlN).map(({x,s})=>{const auf=x.id===rlAuf,n=pl0.get(x.id);return h`<div class="mm-rk${auf?' auf':''}">${P.row(x,{wo:true,where:'rang',due:false,vor:h`<button type="button" class="tg mm-tg" data-act="mm.rl" data-id="${x.id}" aria-expanded="${auf}" aria-label="Rank ${n}, calculation for ${x.t}"><span class="mm-pl">${n}</span></button>`,nach:rand(fR(s),s,max,rechnung(x),x)})}${auf?rlFeld(x,s,n):''}</div>`})}</div>${l.length>rlN?h`<p class="row mt"><button type="button" class="b" data-act="mm.rl.mehr">Show ${Math.min(100,l.length-rlN)} more</button><span class="mut">${rlN} of ${l.length}</span></p>`:''}`:h`<p class="mut">No step matches the search and filter.</p>`}
 ${zu.length?h`<details class="mt" data-auf="mm-rz"${P.auf('mm-rz',true)}><summary>${pl(zu.length,'step is waiting','steps are waiting')} for others</summary><div class="mm-rl">${zu.slice(0,bisZu(zu,60)).map(({x,s})=>h`<div class="mm-rk">${P.row(x,{wo:true,where:'rang',due:false,nach:rand(fR(s),null,1,'Score once it is free',x)})}<p class="mut mm-wa">waits for ${vorg(x).slice(0,3).map(v=>`${zt(v.t,50)}`).join(', ')}${vorg(x).length>3?` and ${wtr(vorg(x).length-3)}`:''}</p></div>`)}${zu.length>bisZu(zu,60)?h`<p class="mut">And ${zu.length-60} more.</p>`:''}</div></details>`:''}
 ${formelText()}`}});
function rlFeld(x,s,n){const f=formel().f.filter(k=>k!=='re'),r=['nu','dr','ri','si','fr','h'].filter(k=>!f.includes(k)),an=annahmen(x),alt=rlFest?rlFest.indexOf(x.id)+1:n;
 return h`<div class="mm-ra" data-mlive="1"><p><b>Score <span data-ml="s">${fR(s)}</span></b>, <span data-ml="p">rank ${n} of ${rang().length}</span>. <span class="mut" data-ml="r">${rechnung(x)}.</span></p>${an.length?h`<p class="mut">${an.join('. ')}.</p>`:''}
 ${f.map(k=>regler(x,k,'rl'))}<details data-auf="mm-rw"${P.auf('mm-rw')}><summary>More values</summary>${r.map(k=>regler(x,k,'rl'))}<label class="chk"><input type="checkbox" data-chg="mm.v.mu" data-id="${x.id}"${x.mu?h` checked`:''}${P.dis()}>Must-do, comes first in the hour budget</label></details>
 ${alt!==n?h`<p class="row"><button type="button" class="b klein" data-act="mm.rl.ordnen">Sort again</button><span class="mut">It was at rank ${alt} and is now at ${n}. The list stays put as long as the row is open.</span></p>`:''}</div>`}
act('mm.rl',b=>{const i=b.dataset.id;if(rlAuf===i){rlAuf='';rlFest=null}else{if(!rlAuf)rlFest=rang().map(z=>z.x.id);rlAuf=i}later()});
act('mm.rl.ordnen',()=>{const i=rlAuf;rlFest=rang().map(z=>z.x.id);const n=rlFest.indexOf(i);if(n>=rlN)rlN=n+20;P.toast(`Sorted again, now at rank ${n+1}`);later();setTimeout(()=>$('.mm-rk.auf')?.scrollIntoView({block:'center'}),60)});
act('mm.rl.mehr',()=>{rlN+=100;later()});

/* ==================== Matrix ==================== */
/* Hours are on the axis in doublings: 0.5 1 2 4 8 16 32 */
const lg=v=>Math.log2(clamp(v,.5,32));
const MX={eisen:{name:'Important and urgent',x:'dr',xn:'Urgency, more to the right',quad:['Schedule','Do now','Drop or park','Keep short or delegate']},
 aufwand:{name:'Impact and effort',x:'h',xn:'Hours, from 0.5 on the left to 32 on the right',quad:['Do first','Split and schedule','In between','Shorten or drop']},
 risiko:{name:'Benefit and risk',x:'ri',xn:'Risk or opportunity, more to the right',quad:['Take it','Secure and stay on it','On the side','Rethink']}};
/* The axes reach a little beyond the values so that no dot at the edge hangs over the field. Values go from a to b. */
const mxA=()=>Object.hasOwn(MX,S.mmMx)?S.mmMx:'eisen',mxAx=a=>MX[a].x==='h'?{min:-1.4,max:5.4,mid:2,a:-1,b:5}:{min:.5,max:10.5,mid:5.5,a:1,b:10},MY={min:.5,max:10.5,mid:5.5};
/* Position of an entry, counted from the bottom left. If one of the two values is only assumed, it has no place yet (da). */
const mxOrt=(x,a=mxA())=>{const b=x.id&&it(x.id)===x?bw(x):bw0(x),f=MX[a].x;return{x:f==='h'?lg(b.h.v):b[f].v,y:b.nu.v,da:b.nu.q!=='annahme'&&b[f].q!=='annahme',eig:b.nu.q==='eigen'&&(b[f].q==='eigen'||f==='dr'&&b.dr.q==='datum')}};
const mxQ=(o,a=mxA())=>MX[a].quad[(o.y>=5.5?0:2)+(o.x>=mxAx(a).mid?1:0)];
function mxListe(){const e=S.mmMe||'z',bis=z=>z.slice(0,60);if(e==='e')return bis(kids('').filter(g=>!parked(g)&&!done(g)).flatMap(g=>lebt(g).filter(k=>kids(k.id).length&&!done(k))).sort(nachDatum));if(e==='s')return[...P.open()].filter(x=>!vorg(x).length).sort(nachDatum).slice(0,30);
 const g=e!=='z'?it(String(e)):null;if(g&&kids(g.id).length)return bis(offen(g).filter(x=>x.id!==g.id).sort(nachDatum));return bis(kids('').filter(x=>!parked(x)&&!done(x)))}
let mxAn='',mxVor=[];
P.view({id:'matrix',fn:'matrix',gr:G,name:'Matrix',html(){
 const a=mxA(),M=MX[a],l=mxListe(),ax=mxAx(a),g=S.mmMe&&!['z','e','s'].includes(S.mmMe)?it(String(S.mmMe)):null,e=g?g.id:['e','s'].includes(S.mmMe)?S.mmMe:'z';
 const wahl=h`<label class="mm-wahl"><span>Show</span><select class="f" id="mm-me" data-chg="mm.m.e">${[['z','All goals'],['e','All stages'],['s','The next 30 steps']].map(([k,t])=>h`<option value="${k}"${e===k?h` selected`:''}>${t}</option>`)}${kids('').filter(x=>!parked(x)&&offen(x).some(isLeaf)).map(x=>h`<option value="${x.id}"${e===x.id?h` selected`:''}>Steps: ${kurz(x.t,60)}</option>`)}</select></label>`;
 const kopf=h`<div class="kopf"><h2>Matrix</h2>${P.items().length?wahl:''}<p class="mut">Drag each number to where it belongs, or tap it and use the sliders. Dashed or dotted means inherited or estimated.</p></div>`;
 if(!l.length)return h`${kopf}${P.items().length?h`${P.seg('mm.m.a',Object.fromEntries(Object.entries(MX).map(([k,m])=>[k,m.name])),a,'Axes')}<p class="mut">Nothing is open here. Choose something else above.</p>`:P.empty('The matrix sorts your goals by important and urgent. Create a goal first.',h`<button type="button" class="b pri" data-act="mm.neu">Create your first goal</button>`)}`;
 if(!l.some(x=>x.id===mxAn))mxAn='';
 /* Dots in the same place move apart on a spiral, always the same way */
 const da=new Map(),P0=l.map((x,i)=>{const o=mxOrt(x,a),k=r1(o.x)+'|'+r1(o.y),n=o.da&&da.get(k)||0;da.set(k,n+1);const r=n?.5*Math.sqrt(n):0,rein=(v,d,p,q)=>clamp(v+d<p||v+d>q?v-d:v+d,p,q);return{i,x:rein(o.x,Math.cos(n*2.4)*r*(ax.b-ax.a)/9,ax.a,ax.b),y:rein(o.y,Math.sin(n*2.4)*r,1,10),o,name:`${i+1}. ${x.t}, benefit ${zeig('nu',o.y)}, ${FE[M.x].name.toLowerCase()} ${zeig(M.x,bw(x)[M.x].v)}, ${mxQ(o,a)}`,tip:`${i+1}. ${x.t}\nBenefit ${zeig('nu',o.y)}, ${FE[M.x].name.toLowerCase()} ${zeig(M.x,bw(x)[M.x].v)}\n${mxQ(o,a)}`,color:`${P.chart.color(area(x))};counter-reset:p ${i+1}`,id:x.id,cls:(o.eig?'':'ab')+(x.id===mxAn?' an':'')}}),ab=P0.filter(z=>!z.o.da),offenG='Not placed yet';
 return h`${kopf}${P.seg('mm.m.a',Object.fromEntries(Object.entries(MX).map(([k,m])=>[k,m.name])),a,'Axes')}
 <div class="mm-mg"><div class="mm-mx">${P.chart.dots({points:P0.filter(z=>z.o.da),x:{name:M.xn,...ax},y:{name:'Benefit, more toward the top',...MY},quad:M.quad,h:matchMedia('(max-width:760px)').matches?360:460,act:'mm.m.pt',label:M.name})}${ab.length?h`<div class="mm-mt"><p class="mut">${ab.length===1?'This number has no place yet. Drag it':`These ${ab.length} numbers have no place yet. Drag them`} onto the chart.</p><div class="row">${ab.map(z=>h`<button type="button" class="mm-tc${z.id===mxAn?' an':''}" data-act="mm.m.pt" data-id="${z.id}" style="${P.col(l[z.i])}" data-tip="${l[z.i].t}" aria-label="${z.i+1}. ${l[z.i].t}, not placed yet">${z.i+1}</button>`)}</div></div>`:''}<p class="mut mm-mz" id="mm-mz" role="status">${M.x==='h'&&e!=='s'&&!g?'The hours of a goal are the sum of its steps, so the dots can only be dragged up and down here.':''}</p></div>
 <div class="mm-ml">${[...M.quad.map((q,k)=>[q,k]).sort((p,q)=>[1,0,3,2].indexOf(p[1])-[1,0,3,2].indexOf(q[1])),[offenG]].map(([q])=>{const z=l.map((x,i)=>({x,i,o:P0[i].o})).filter(z=>(z.o.da?mxQ(z.o,a):offenG)===q);return z.length?h`<section><h3>${q} <span class="mut">${z.length}</span></h3>${z.map(({x,i})=>h`<div class="mm-mr${x.id===mxAn?' auf':''}" style="${P.col(x)}"><button type="button" class="mm-mk" data-act="mm.m.w" data-id="${x.id}" aria-expanded="${x.id===mxAn}"><span class="mm-nr">${i+1}</span><span>${x.t}</span></button>${x.id===mxAn?h`<div class="mm-ra" data-mlive="1">${regler(x,'nu','mx')}${regler(x,M.x,'mx')}<p class="row"><button type="button" class="b klein" data-ed="${x.id}">Open</button>${wbKann(x)&&on('werkbank')?h`<button type="button" class="b klein" data-act="mm.w.zu" data-id="${x.id}">To the workbench</button>`:''}</p></div>`:''}</div>`)}</section>`:''})}</div></div>`}});
act('mm.m.a',b=>{S.mmMx=b.dataset.w;keep();later()});chg('mm.m.e',e=>{S.mmMe=e.value;keep();later()});
const mxWahl=id=>{mxAn=mxAn===id?'':id;later()};act('mm.m.w',b=>mxWahl(b.dataset.id));
act('mm.m.pt',b=>{if(performance.now()-mxZu<250)return;const zu=mxAn!==b.dataset.id;mxWahl(b.dataset.id);if(zu&&matchMedia('(max-width:900px)').matches)setTimeout(()=>$('.mm-mr.auf')?.scrollIntoView({block:'nearest'}),60)});
/* Move the dot along while a slider is moving */
/* On the phone numbers lie on each other quickly. They move apart until each can be read and hit, their real place stays in left and bottom. */
P.hook('draw','matrix',()=>{const w=S.v==='matrix'&&P.schmal()&&$('.mm-mx .pwf');if(!w)return;const r=w.getBoundingClientRect(),l=$$('.pp',w).map(p=>{p.style.translate='';const q=p.getBoundingClientRect(),x=q.left+q.width/2-r.left,y=q.top+q.height/2-r.top;return{p,x,y,x0:x,y0:y,d:q.width}});
 for(let n=0;n<240;n++){let ruhe=true;for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],m=a.d+2;let dx=b.x-a.x,dy=b.y-a.y,e=Math.hypot(dx,dy);if(e>=m)continue;ruhe=false;if(e<.5){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);e=1}const s=(m-e)/2/e;a.x-=dx*s;a.y-=dy*s;b.x+=dx*s;b.y+=dy*s}
  for(const z of l){z.x=clamp(z.x,z.d/2,r.width-z.d/2);z.y=clamp(z.y,z.d/2,r.height-z.d/2)}if(ruhe)break}
 for(const z of l)if(Math.hypot(z.x-z.x0,z.y-z.y0)>1)z.p.style.translate=`${Math.round(z.x-z.x0)}px ${Math.round(z.y-z.y0)}px`});
function mxPunkt(id,y){if(S.v!=='matrix')return;const p=$(`.mm-mx .pp[data-id="${CSS.escape(id)}"]`);if(!p)return;const o=mxOrt(y),ax=mxAx(mxA());p.style.left=clamp((o.x-ax.min)/(ax.max-ax.min),0,1)*100+'%';p.style.bottom=clamp((o.y-MY.min)/(MY.max-MY.min),0,1)*100+'%'}
/* Dragging: both values together are one undo step */
let mxZ=null,mxZu=-1e3;
document.addEventListener('pointerdown',e=>{const p=e.target.closest?.('.mm-mx :is(.pp,.mm-tc)');if(!p||e.button||!P.rw)return;const r=$('.mm-mx .pwf').getBoundingClientRect(),x=it(p.dataset.id);p.style.translate='';if(x)mxZ={p,r,x,tc:p.matches('.mm-tc'),ax:mxAx(mxA()),id:e.pointerId,x0:e.clientX,y0:e.clientY,l:p.style.left,b:p.style.bottom,an:false,f:MX[mxA()].x,nurY:MX[mxA()].x==='h'&&kids(x.id).length>0}});
document.addEventListener('pointermove',e=>{const z=mxZ;if(!z||e.pointerId!==z.id)return;if(!z.p.isConnected){mxZ=null;return}if(!z.an){if(Math.hypot(e.clientX-z.x0,e.clientY-z.y0)<5)return;z.an=true;z.p.classList.add('zg');z.p.setPointerCapture?.(z.id)}
 e.preventDefault();const{ax,r}=z,W=ax.max-ax.min,H=MY.max-MY.min,qx=clamp((e.clientX-r.left)/r.width,(ax.a-ax.min)/W,(ax.b-ax.min)/W),qy=clamp((r.bottom-e.clientY)/r.height,(1-MY.min)/H,(10-MY.min)/H);z.nu=clamp(Math.round(MY.min+qy*H),1,10);const vx=ax.min+qx*W;z.v=z.nurY?null:z.f==='h'?clamp(Math.round(2**vx*2)/2,.5,32):clamp(Math.round(vx),1,10);
 z.drin=!z.tc||e.clientX>r.left-14&&e.clientX<r.right+14&&e.clientY>r.top-14&&e.clientY<r.bottom+14;if(z.tc){z.p.style.transform=`translate(${Math.round(e.clientX-z.x0)}px,${Math.round(e.clientY-z.y0)}px)`;if(!z.drin){const t=$('#mm-mz');if(t)t.textContent='Release the number on the chart.';return}}else{if(!z.nurY)z.p.style.left=qx*100+'%';z.p.style.bottom=qy*100+'%'}const o={x:z.nurY?mxOrt(z.x).x:z.f==='h'?lg(z.v):z.v,y:z.nu},t=$('#mm-mz');if(t)t.textContent=`${kurz(z.x.t,60)}: benefit ${z.nu}${z.v!=null?`, ${FE[z.f].name.toLowerCase()} ${zeig(z.f,z.v)}`:''}, ${mxQ(o)}`});
function mxEnde(ok){const z=mxZ;mxZ=null;if(!z||!z.an)return;mxZu=performance.now();z.p.classList.remove('zg');z.p.style.transform='';if(!ok||!z.drin||!z.p.isConnected){z.p.style.left=z.l;z.p.style.bottom=z.b;const t=$('#mm-mz');if(t)t.textContent='';return}
 const w={nu:z.nu},x0=bw(z.x)[z.f];if(z.v!=null&&(z.v!==x0.v||x0.q==='annahme'))Object.assign(w,z.f==='h'?mitH(z.x,z.v):{[z.f]:z.v});if(!patch(z.x.id,w,`Benefit ${z.nu}${w[z.f]!=null?`, ${FE[z.f].name.toLowerCase()} ${zeig(z.f,w[z.f])}`:''}`))later()}
document.addEventListener('pointerup',e=>{if(mxZ&&e.pointerId===mxZ.id)mxEnde(true)});document.addEventListener('pointercancel',e=>{if(mxZ&&e.pointerId===mxZ.id)mxEnde(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mxZ?.an){e.preventDefault();e.stopPropagation();mxEnde(false)}},true);

/* ==================== Hour budget: the calculation ====================
   rucksack(l,C,{min,max}) finds the selection with the highest value that fits into C half hours. l: [{id,w half hours,v integer,tb priority on a tie 0 to 999,dp:[ids],g area}].
   A step goes in only together with its predecessors from l. min and max: half hours per area, first as little as possible is missing from them, then the value counts.
   The calculation uses exactly c half hours. Because predecessors come first, it is enough to remember the set of steps that are already ruled out because a predecessor is missing.
   This is exact for every tangle of links. Only above `grenze` states would it be cut short, and then exakt is false. */
function rucksack(l,C,{min=null,max=null,grenze=400}={}){
 C=Math.max(0,Math.floor(C));const n=l.length,ix=new Map(l.map((x,i)=>[x.id,i])),K=sum(l,x=>x.tb||0)+1,W=l.map(x=>Math.max(1,Math.ceil(x.w))),V=l.map(x=>x.v*K+(x.tb||0));let exakt=true;
 const vor=l.map((x,i)=>[...new Set((x.dp||[]).map(d=>ix.get(d)))].filter(j=>j!==undefined&&j!==i)),nach=l.map(()=>[]);vor.forEach((v,i)=>v.forEach(j=>nach[j].push(i)));
 /* Order: connected steps next to each other, with every predecessor before its successors. Cycles from foreign data are cut open. */
 const grad=vor.map(v=>v.length),o=[],da=new Uint8Array(n),gesehen=new Uint8Array(n);
 for(let a=0;a<n;a++){if(gesehen[a])continue;const teil=[a];gesehen[a]=1;for(let q=0;q<teil.length;q++)for(const j of[...vor[teil[q]],...nach[teil[q]]])if(!gesehen[j]){gesehen[j]=1;teil.push(j)}
  const st=teil.filter(i=>!grad[i]).reverse();let fertig=0;for(;;){while(st.length){const i=st.pop();if(da[i])continue;da[i]=1;fertig++;o.push(i);for(const j of nach[i])if(!--grad[j])st.push(j)}if(fertig===teil.length)break;
   const i=teil.find(i=>!da[i]);for(const j of vor[i])if(!da[j])nach[j]=nach[j].filter(k=>k!==i);vor[i]=vor[i].filter(j=>da[j]);grad[i]=0;st.push(i)}}
 const enge=!!(min||max),gr=enge?[...new Set(l.map(x=>x.g))]:[''],gl=(i,j)=>!enge||l[i].g===l[j].g;
 /* Predecessors in another area: calculate both cases, with and without it */
 const quer=enge?[...new Set(l.flatMap((_,i)=>vor[i].filter(j=>!gl(i,j))))]:[],zweig=quer.slice(0,6);if(quer.length>6)exakt=false;
 function gruppe(idx,zw){
  let Z=[{tot:[],A:new Float64Array(C+1).fill(-Infinity)}];Z[0].A[0]=0;const spur=[];
  for(const i of idx){const w=W[i],v=V[i],nm=new Map(),nz=[],nf=nach[i].filter(j=>gl(i,j)),verboten=zw.get(i)===0||vor[i].some(j=>!gl(i,j)&&zw.get(j)!==1);
   const zu=tot=>{const k=tot.join();let z=nm.get(k);if(!z){z={tot,A:new Float64Array(C+1).fill(-Infinity),B:new Int16Array(C+1)};nm.set(k,z);nz.push(z)}return z};
   Z.forEach((z,zi)=>{const A=z.A,ohne=z.tot.filter(j=>j!==i);
    if(zw.get(i)!==1){const t=zu(nf.length?[...new Set([...ohne,...nf])].sort((a,b)=>a-b):ohne),T=t.A,B=t.B;for(let c=0;c<=C;c++)if(A[c]>T[c]){T[c]=A[c];B[c]=zi*2}}
    if(!verboten&&ohne.length===z.tot.length){const t=zu(ohne),T=t.A,B=t.B;for(let c=w;c<=C;c++){const q=A[c-w]+v;if(q>T[c]){T[c]=q;B[c]=zi*2+1}}}});
   if(!nz.length)nz.push({tot:[],A:new Float64Array(C+1).fill(-Infinity),B:new Int16Array(C+1)});
   if(nz.length>grenze){exakt=false;const gut=z=>{let m=-Infinity;for(const a of z.A)if(a>m)m=a;return m};nz.sort((a,b)=>gut(b)-gut(a));nz.length=grenze}
   spur.push(nz.map(z=>z.B));Z=nz}
  return{A:Z[0].A,zurueck(c){const r=[];let z=0;for(let t=idx.length;t--;){const b=spur[t][z][c];if(b&1){r.push(idx[t]);c-=W[idx[t]]}z=b>>1}return r}}}
 let best=null;
 for(let bits=0;bits<1<<zweig.length;bits++){const zw=new Map(zweig.map((j,k)=>[j,bits>>k&1])),G=gr.map(g=>gruppe(enge?o.filter(i=>l[i].g===g):o,zw));
  let F=new Float64Array(C+1),A=G[0].A;const X=[];
  if(enge){A=new Float64Array(C+1).fill(-Infinity);A[0]=0;
   G.forEach((q,k)=>{const mn=Math.min(C,Math.max(0,min?.[gr[k]]??0)),mx=Math.min(C,Math.max(0,max?.[gr[k]]??C)),NF=new Float64Array(C+1).fill(Infinity),NA=new Float64Array(C+1).fill(-Infinity),NX=new Int32Array(C+1);
    for(let x=0;x<=mx;x++){const g=q.A[x];if(g===-Infinity)continue;const f=Math.max(0,mn-x);for(let c=x;c<=C;c++){const a=A[c-x];if(a===-Infinity)continue;const nf=F[c-x]+f,na=a+g;if(nf<NF[c]||nf===NF[c]&&na>NA[c]){NF[c]=nf;NA[c]=na;NX[c]=x}}}
    F=NF;A=NA;X.push(NX)})}
  let c=-1;for(let i=0;i<=C;i++)if(A[i]>-Infinity&&(c<0||F[i]<F[c]||F[i]===F[c]&&A[i]>A[c]))c=i;
  if(c<0||best&&!(F[c]<best.f||F[c]===best.f&&(A[c]>best.a||A[c]===best.a&&c<best.c)))continue;
  best={f:F[c],a:A[c],c,A,wahl(){let r=[],k=c;if(!enge)return G[0].zurueck(c);for(let g=G.length;g--;){const x=X[g][k];r=r.concat(G[g].zurueck(x));k-=x}return r}}}
 if(!best)return{wahl:new Set(),w:0,v:0,fehl:0,exakt,A:new Float64Array(C+1)};
 const w=best.wahl();return{wahl:new Set(w.map(i=>l[i].id)),w:best.c,v:sum(w,i=>l[i].v),fehl:best.f,exakt,A:best.A,K}}
/* Two stages: first everything that has to be done (muss 3 pinned, 2 must-do, 1 due), including prerequisites, then the best of the rest.
   If the first stage alone does not fit, the choice is made only from it: pinned before must-do before due, then by value. */
function waehle(l,C,{min=null,max=null}={}){
 const ix=new Map(l.map(x=>[x.id,x])),mb=new Set(),nimm=x=>{if(mb.has(x.id))return;mb.add(x.id);for(const d of x.dp||[])if(ix.has(d))nimm(ix.get(d))};for(const x of l)if(x.muss)nimm(x);
 const B=l.filter(x=>mb.has(x.id)),M=sum(B,x=>x.w);
 if(M>C){const S=sum(B,x=>x.v)+1,n2=B.filter(x=>x.muss===2).length+1,r=rucksack(B.map(x=>({...x,tb:0,v:x.v+(x.muss===3?S*n2:x.muss===2?S:0)})),C);return{wahl:r.wahl,w:r.w,v:sum(B.filter(x=>r.wahl.has(x.id)),x=>x.v),zuviel:M-C,muss:mb,M,fehl:0,exakt:r.exakt}}
 const hs={};for(const x of B)hs[x.g]=(hs[x.g]||0)+x.w;const ab=o=>o&&Object.fromEntries(Object.entries(o).map(([g,v])=>[g,Math.max(0,v-(hs[g]||0))]));
 const r=rucksack(l.filter(x=>!mb.has(x.id)),C-M,{min:ab(min),max:ab(max)});return{wahl:new Set([...mb,...r.wahl]),w:M+r.w,v:sum(B,x=>x.v)+r.v,zuviel:0,muss:mb,M,fehl:r.fehl,exakt:r.exakt}}
/* Highest value for every number of half hours from 0 to N. grenzen(c) returns min and max per area for c, if there are any. */
function wertkurve(l,N,grenzen,schritt=1){
 const r=[];if(grenzen){for(let c=0;c<=N;c+=schritt)r.push([c,waehle(l,c,grenzen(c)).v]);return r}
 const ix=new Map(l.map(x=>[x.id,x])),mb=new Set(),nimm=x=>{if(mb.has(x.id))return;mb.add(x.id);for(const d of x.dp||[])if(ix.has(d))nimm(ix.get(d))};for(const x of l)if(x.muss)nimm(x);
 const B=l.filter(x=>mb.has(x.id)),M=sum(B,x=>x.w),best=(q,n)=>{const z=rucksack(q.map(x=>({...x,tb:0})),n),a=new Float64Array(n+1);let m=0;for(let c=0;c<=n;c++){if(z.A[c]>m)m=z.A[c];a[c]=m}return a};
 const v0=sum(B,x=>x.v),a=N>=M?best(l.filter(x=>!mb.has(x.id)),N-M):null;for(let c=0;c<=N;c+=schritt)r.push([c,c>=M?v0+a[c-M]:waehle(l,c).v]);return r}
/* For comparison: one after the other as they are due, as long as it fits. Prerequisites first. */
function reihum(l,C){const ix=new Map(l.map(x=>[x.id,x])),da=new Set();let w=0,v=0;const huelle=(x,s=new Set())=>{if(!da.has(x.id)&&!s.has(x)){s.add(x);for(const d of x.dp||[])if(ix.has(d))huelle(ix.get(d),s)}return s};
 for(const x of[...l].sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')||(a.o||0)-(b.o||0))){const h=[...huelle(x)],q=sum(h,y=>y.w);if(!h.length||w+q>C)continue;for(const y of h)da.add(y.id);w+=q;v+=sum(h,y=>y.v)}return{wahl:da,w,v}}

/* ==================== Hour budget: view ==================== */
const BZ={w0:'This week',w1:'Next week',m0:'This month',m1:'Next month',q0:'This quarter'};
const buS=()=>{const s=S.mmBu&&typeof S.mmBu==='object'?S.mmBu:{};return{z:Object.hasOwn(BZ,s.z)?s.z:'w0',h:s.h&&typeof s.h==='object'?s.h:{},f:s.f!==0&&s.f!==false,weg:Array.isArray(s.weg)?s.weg:[],pin:Array.isArray(s.pin)?s.pin:[]}};
const buSetz=o=>{S.mmBu={...buS(),...o};keep()};
function raumZ(z){const t=today();let a,b;if(z[0]==='w'){a=addD(montag(t),z==='w1'?7:0);b=addD(a,6)}else if(z[0]==='m'){a=addM(t.slice(0,8)+'01',z==='m1'?1:0);b=P.zr('m',a).bis}else{const m=+t.slice(5,7)-1,q=m-m%3;a=t.slice(0,5)+p2(q+1)+'-01';b=P.zr('m',addM(a,2)).bis}return{a:a<t?t:a,b}}
const kost=x=>std(x).v*(+P.s.faktor(area(x))||1),kostH=x=>ca(x)+fH(kost(x));
const buVor=z=>{const r=raumZ(z);return Math.max(.5,Math.round(kapVon(r.a,r.b)*2)/2)};
const buH=s=>{const v=Object.hasOwn(s.h,s.z)?+s.h[s.z]:0;return v>0&&isFinite(v)?clamp(Math.round(v*2)/2,.5,2000):buVor(s.z)};
/* Which steps are eligible? Not included: left out, waiting, starting later, due earlier and everything that depends on them */
function kandidaten(s){
 const{a,b}=raumZ(s.z),weg=new Set(s.weg),pin=new Set(s.pin),t=today(),alle=P.open(),raus=new Map();
 for(const x of alle){const d=wann(x);if(weg.has(x.id))raus.set(x.id,'weg');else if(wartet(x))raus.set(x.id,'wartet');else if(x.s>b&&!pin.has(x.id))raus.set(x.id,'spaeter');else if(d&&d>=t&&d<a&&!pin.has(x.id))raus.set(x.id,'vorher')}
 for(let neu=true;neu;){neu=false;for(const x of alle)if(!raus.has(x.id)&&vorg(x).some(v=>raus.has(v.id)&&raus.get(v.id)!=='vorher')){raus.set(x.id,'gesperrt');neu=true}}
 const n=alle.length,l=alle.filter(x=>!raus.has(x.id)).map(x=>{const d=wann(x),fl=!!d&&d<=b;return{id:x.id,x,w:Math.max(1,Math.ceil(kost(x)*2-1e-9)),v:Math.round(ertrag(x)*1000),tb:d?Math.round(999*Math.exp(-Math.max(0,diffD(t,d))/120)/Math.max(1,n/50)):0,dp:vorg(x).filter(v=>!raus.has(v.id)).map(v=>v.id),g:area(x),d,o:x.ord,fl,muss:pin.has(x.id)?3:x.mu&&(fl||!d)?2:fl&&s.f?1:0}});
 return{l,raus,a,b}}
/* Targets per area from “Minimum time per area”, converted to c half hours */
const buGrenzen=()=>{if(!on('mindest'))return null;const z=mindestZ().filter(q=>q.mi>0||q.ma<100);return z.length?c=>({min:Object.fromEntries(z.filter(q=>q.mi>0).map(q=>[q.k,Math.round(c*q.mi/100)])),max:Object.fromEntries(z.filter(q=>q.ma<100).map(q=>[q.k,Math.floor(c*q.ma/100)]))}):null};
const buKey=(s,H)=>[s.z,H,s.f,s.weg.join(),s.pin.join(),bewertet()].join('|');
const buErg=(s,H)=>memo('mm-bu|'+buKey(s,H),()=>{const k=kandidaten(s),C=Math.round(H*2),g=buGrenzen(),r=waehle(k.l,C,g?g(C):{});return{...k,C,r,g,plan:reihum(k.l,C),ix:new Map(k.l.map(x=>[x.id,x]))}});
/* Just missed: what does it cost to take an unselected step anyway? For that, everything is calculated again with it pinned. */
const buKnapp=(s,H)=>memo('mm-bk|'+buKey(s,H),()=>{const E=buErg(s,H);if(E.r.zuviel)return[];const m=E.l.length>600?3:6;
 return E.l.filter(x=>!E.r.wahl.has(x.id)&&x.w<=E.C&&x.v>0).sort((a,b)=>b.v/b.w-a.v/a.w||b.tb-a.tb).slice(0,m).map(x=>{const r=waehle(E.l.map(y=>y===x?{...y,muss:3}:y),E.C,E.g?E.g(E.C):{});return{x,r,minus:E.r.v-r.v,raus:[...E.r.wahl].filter(i=>!r.wahl.has(i))}}).filter(z=>z.r.wahl.has(z.x.id)&&!z.r.zuviel).sort((a,b)=>a.minus-b.minus).slice(0,4)});
const buKurve=(s,H)=>memo('mm-bc|'+buKey(s,H),()=>{const E=buErg(s,H),N=Math.max(E.C+4,Math.ceil(E.C*1.5)),st=Math.max(1,Math.ceil(N/(E.g?24:48)));return wertkurve(E.l,Math.ceil(N/st)*st,E.g,st)});
const nz=v=>fN(v/1000,1),kaH=x=>ca(x.x)+fH(x.w/2);
const warumB=(E,x)=>{const f=[...E.r.wahl].map(i=>E.ix.get(i)).filter(y=>y&&y.dp.includes(x.id));return x.muss===3?'pinned by you':x.muss===2?'must-do':x.muss===1?geplant(x.x)&&!(x.x.e&&x.x.e<=E.b)?'already scheduled':late(x.x)?'overdue':'due in this period':E.r.muss.has(x.id)||!x.v?`needed for ${zt(f[0]?.x.t||'',50)}`:`benefit ${nz(x.v)}`};
/* Result below the sliders. knapp=true while sliding: without the parts that need several passes. */
function buZeig(s,H,knapp){
 const E=buErg(s,H),{r}=E,w=[...r.wahl].map(i=>E.ix.get(i)).sort((a,b)=>b.muss-a.muss||(a.d||'9999').localeCompare(b.d||'9999')||b.v/b.w-a.v/a.w),mehr=r.v-E.plan.v,frei=E.C-r.w,anz=k=>[...E.raus.values()].filter(z=>z===k).length,gesch=w.filter(x=>std(x.x).q!=='eigen').length,ohne=w.filter(x=>bw(x.x).nu.q==='annahme').length;
 if(!E.l.length)return h`<p class="mut">No open step is eligible for this period.</p>`;
 const mussH=sum(E.l.filter(x=>r.muss.has(x.id)),x=>x.w)/2,zn=(x,grund,knopf,lang)=>h`<div class="mm-br${lang?' lang':''}">${P.row(x.x,{wo:true,where:'budget',due:false})}<div class="mm-bw"><span class="mut">${grund}</span><b>${kaH(x)}</b>${knopf}</div></div>`;
 const satz=r.zuviel?h`<b>Not everything fits.</b> What is due, ${planbar()?'scheduled, ':''}must-do or pinned needs ${fH(mussH)}, which is ${fH(r.zuviel/2)} too much. The selection comes only from these steps, the ones that together bring the most.`
  :h`${mussH?`What has to be done comes first: ${fH(mussH)}. `:''}${w.length>r.muss.size?`${mussH?'For the remaining':'For'} ${fH((E.C-r.M)/2)}, the planner chose the steps that together bring the most.`:mussH?'After that, nothing else fits.':'No step fits into this time.'}${frei>1?` ${fH(frei/2)} stay free.`:''}`;
 return h`<p class="mm-sa">${satz}</p>
 <div class="kzn">${P.stat({name:'Selected',wert:pl(w.length,'step','steps'),zusatz:`${fH(r.w/2)} of ${fH(E.C/2)}`})}${P.stat({name:'Benefit',wert:nz(r.v),zusatz:'Sum of the selected steps',tip:formel().text===F.stunde.text?'Benefit times certainty of every step, added up.':'The numerator of your formula for each step, added up.'})}${P.stat({name:'Simply by date',wert:nz(E.plan.v),zusatz:Math.abs(mehr)<50?'brings the same':mehr>0?`the selection brings ${nz(mehr)} more`:`${nz(-mehr)} more, but leaves due steps undone`,tip:'For comparison: one after the other as they are due, as long as it fits into the time.'})}</div>
 ${E.g?buBereiche(E):''}
 ${w.length?h`<div class="mm-bl">${w.map(x=>zn(x,`${warumB(E,x)}${x.fl&&x.muss===1&&wann(x.x)?`, ${fD(wann(x.x))}`:''}`,h`<button type="button" class="b klein" data-act="mm.b.weg" data-id="${x.id}" aria-label="Leave out ${x.x.t}">Leave out</button>`))}</div><div class="row mt"><button type="button" class="b pri" data-act="mm.b.ok"${P.dis()}>Apply to the plan</button><span class="mut">You will see first what changes.</span></div>`:''}
 ${gesch||ohne?h`<p class="mut mt">${[gesch&&`${pl(gesch,'step has','steps have')} estimated hours (est.)`,ohne&&`${pl(ohne,'step uses','steps use')} the assumed benefit of 5`].filter(Boolean).join(', ')}. <button type="button" class="lnk" data-act="mm.au">Fill in values</button></p>`:''}
 ${r.exakt?'':h`<p class="mut mt">The predecessors are so entangled that not every possibility was checked. The selection is good, but maybe not the best.</p>`}
 ${knapp?'':buMehr(s,H,E,zn)}
 ${s.pin.length||s.weg.length?h`<p class="mt row"><span class="mut">${[s.pin.length&&`${s.pin.length} pinned`,s.weg.length&&`${s.weg.length} left out`].filter(Boolean).join(', ')}</span><button type="button" class="b klein" data-act="mm.b.neu">Reset choices</button></p>`:''}
 <details class="mt" data-auf="mm-br"${P.auf('mm-br')}><summary>How this is calculated</summary><div class="mm-tx"><p>Out of all combinations, the planner looks for the one whose steps together have the greatest benefit and fit into the hours, to the half hour. Steps that another step waits for are included together with it or not at all. On a tie, the earlier date wins.</p><p>${[`Eligible: ${E.l.length} of ${P.open().length} open steps`,anz('spaeter')&&`starting later: ${anz('spaeter')}`,anz('vorher')&&`due before this period: ${anz('vorher')}`,anz('wartet')+anz('gesperrt')&&`waiting for something: ${anz('wartet')+anz('gesperrt')}`].filter(Boolean).join(', ')}.</p>${teilt()?h`<p>Long work without a date rarely gets its turn this way. ${on('mindest')?'The minimum time per area is already included here.':'The feature “Minimum time per area” keeps a fixed share free for it.'}</p>`:''}</div></details>`}
const buBereiche=E=>{const g=E.g(E.C),hs={};for(const i of E.r.wahl){const x=E.ix.get(i);hs[x.g]=(hs[x.g]||0)+x.w}const l=[...new Set([...Object.keys(g.min),...Object.keys(g.max)])];return h`<ul class="mm-be">${l.map(k=>{const v=(hs[k]||0)/2,mi=(g.min[k]||0)/2,ma=g.max[k]!=null?g.max[k]/2:null,fehlt=v<mi,zuv=ma!=null&&v>ma;return h`<li style="${P.col(k)}"><span class="pt"></span>${AREA[k]}: ${fH(v)}${mi?`, at least ${fH(mi)}`:''}${ma!=null?`, at most ${fH(ma)}`:''}${fehlt?h` <span class="late">not enough suitable steps</span>`:zuv?h` <span class="late">more, because it is due or a must-do</span>`:h` <span class="gut">met</span>`}</li>`})}</ul>`};
function buMehr(s,H,E,zn){
 const kn=buKnapp(s,H),ku=buKurve(s,H),r=E.r,um=c=>{let v=0;for(const[x,y]of ku)if(x<=c)v=Math.max(v,y);return v},genau=c=>c<=0?0:waehle(E.l,c,E.g?E.g(c):{}).v,plus=genau(E.C+2)-r.v,minus=r.v-genau(E.C-2),gross=E.l.filter(x=>!r.wahl.has(x.id)&&x.w>E.C).sort((a,b)=>b.v-a.v).slice(0,3),liegt=r.zuviel?E.l.filter(x=>r.muss.has(x.id)&&!r.wahl.has(x.id)).sort((a,b)=>b.v/b.w-a.v/a.w):[];
 const i0=ku.findIndex(([c])=>c>=E.C);
 return h`${liegt.length?h`<section class="mt"><h3>No longer fits</h3><div class="mm-bl">${liegt.slice(0,bisZu(liegt,8)).map(x=>zn(x,warumB(E,x),h`<button type="button" class="b klein" data-act="mm.b.pin" data-id="${x.id}" aria-label="Take ${x.x.t} anyway">Take anyway</button>`))}</div>${liegt.length>bisZu(liegt,8)?h`<p class="mut">And ${liegt.length-8} more.</p>`:''}<div class="row mt"><button type="button" class="b klein" data-act="mm.b.auf">Suggest new dates</button></div></section>`:''}
 ${kn.length?h`<section class="mt"><h3>Just missed</h3><div class="mm-bl">${kn.map(z=>zn(z.x,`${z.raus.length?`This would push out ${z.raus.slice(0,3).map(i=>`${zt(E.ix.get(i).x.t,50)}`).join(', ')}${z.raus.length>3?` and ${wtr(z.raus.length-3)}`:''}. `:''}${z.minus>=50?`${nz(z.minus)} less benefit in total.`:'The same benefit in total.'}`,h`<button type="button" class="b klein" data-act="mm.b.pin" data-id="${z.x.id}" aria-label="Take ${z.x.x.t} anyway">Take anyway</button>`,true))}</div></section>`:''}
 ${gross.length&&!r.zuviel?h`<section class="mt"><h3>Too big for this time</h3><div class="mm-bl">${gross.map(x=>zn(x,`Benefit ${nz(x.v)}, needs more than your ${fH(E.C/2)}`,h`<button type="button" class="b klein" data-act="mm.b.teil" data-id="${x.id}" aria-label="Split ${x.x.t}">Split</button>`))}</div></section>`:''}
 ${ku.length>2&&ku[ku.length-1][1]>0?h`<section class="mt"><h3>What more time brings</h3><p class="mut mb">One hour more brings ${plus>=50?nz(plus)+' more benefit':'nothing yet, because no other step fits'}. One hour less costs ${minus>=50?nz(minus):'nothing'}.</p>${P.chart.line({id:'mm-bu',x:ku.map(([c])=>fN(c/2,1)+' h'),series:[{name:'up to your hours',color:'var(--act)',v:ku.map(([,v],i)=>i<=i0?um(ku[i][0])/1000:null)},{name:'with more hours',color:'var(--mut)',v:ku.map(([,v],i)=>i>=i0?um(ku[i][0])/1000:null)}],min:0,fmt:v=>fN(v,1),label:'Greatest benefit per number of hours',kopf:'Hours',h:170})}</section>`:''}`}
P.view({id:'budget',fn:'budget',gr:G,name:'Hour budget',html(){
 if(!P.open().length)return h`<div class="kopf"><h2>Hour budget</h2></div>${P.empty('The hour budget picks the best of your open steps for your time. For that, the plan needs a few steps first.',h`<button type="button" class="b pri" data-act="mm.neu">${P.items().length?'New entry':'Create your first goal'}</button>`)}`;
 const s=buS(),H=buH(s),{a,b}=raumZ(s.z),v0=buVor(s.z),mx=Math.max(20,Math.ceil(Math.max(v0*2,H)/10)*10);
 return h`<div class="kopf"><h2>Hour budget</h2><p class="mut">You say how many hours you have. The planner looks for the steps that together bring the most.</p></div>
 ${P.seg('mm.b.z',BZ,s.z,'Period')}
 <div class="mm-bk"><label for="mm-bh">Hours from ${P.fDk(a)} to ${fD(b)}</label><input type="range" class="f mm-rg" id="mm-bh" data-inp="mm.b.h" data-chg="mm.b.h" min="0.5" max="${mx}" step="0.5" value="${H}" aria-valuetext="${fS(H)}"><span class="mm-ne"><input type="number" class="f" id="mm-bn" data-chg="mm.b.h" min="0.5" max="2000" step="0.5" inputmode="decimal" value="${H}" aria-label="Hours in this period"><i>h</i></span><small>${H!==v0?h`Your plan has ${fH(v0)}. <button type="button" class="lnk" data-act="mm.b.h0">Back to ${fH(v0)}</button>`:'This is how many hours your plan gives you.'}</small>
 <label class="chk"><input type="checkbox" data-chg="mm.b.f"${s.f?h` checked`:''}>Due steps first</label></div>
 ${leerHinweis('That is why the selection with the most short steps wins.')}<div id="mm-bl">${buZeig(s,H)}</div>`}});
act('mm.b.z',b=>{buSetz({z:b.dataset.w});later()});chg('mm.b.f',e=>{buSetz({f:e.checked?1:0});later()});act('mm.b.h0',()=>{const s=buS();delete s.h[s.z];buSetz({h:s.h});later()});
inp('mm.b.h',e=>{const s=buS(),H=clamp(+e.value||.5,.5,2000);e.setAttribute('aria-valuetext',fS(H));const n=$('#mm-bn');if(n){n.value=H;n.defaultValue=n.value}const w=$('#mm-bl');if(w)P.set(w,buZeig(s,H,true))});
chg('mm.b.h',e=>{const v=P.num(e.value),s=buS();e.defaultValue=e.value;if(v)buSetz({h:{...s.h,[s.z]:clamp(Math.round(v*2)/2,.5,2000)}});later()});
act('mm.b.weg',b=>{const s=buS(),i=b.dataset.id;buSetz({weg:[...new Set([...s.weg,i])].slice(-300),pin:s.pin.filter(x=>x!==i)});P.toast('Left out. “Reset choices” brings it back.');later()});
act('mm.b.pin',b=>{const s=buS(),i=b.dataset.id;buSetz({pin:[...new Set([...s.pin,i])].slice(-300),weg:s.weg.filter(x=>x!==i)});P.toast('Pinned');later()});
act('mm.b.neu',()=>{buSetz({pin:[],weg:[]});P.toast('Choices reset');later()});
act('mm.b.teil',b=>{const x=it(b.dataset.id);if(x)teilen(x)});
act('mm.b.auf',()=>{const s=buS(),E=buErg(s,buH(s));aufraeumen(E.l.filter(x=>E.r.muss.has(x.id)&&!E.r.wahl.has(x.id)).map(x=>x.x),'What no longer fits',`The suggested dates are after ${fD(E.b)} and fill the next free weeks, important ones first.`,E.b)});
/* Apply: what is already in the period keeps its day. The rest is spread over the period as your hours fall.
   With “Today” that is a planned day and the deadline stays. Without “Today” there is only the date. */
act('mm.b.ok',()=>{
 const s=buS(),H=buH(s),E=buErg(s,H),{a,b}=E,pb=planbar(),ganz=kapVon(a,b)||1,l=[...E.r.wahl].map(i=>E.ix.get(i)).sort((x,y)=>y.muss-x.muss||(x.d||'9999').localeCompare(y.d||'9999')||y.v/y.w-x.v/x.w),nach=new Set(),folge=[];
 const leg=x=>{if(nach.has(x.id))return;nach.add(x.id);for(const d of x.dp)if(E.r.wahl.has(d))leg(E.ix.get(d));folge.push(x)};l.forEach(leg);
 let c=0;const frist=y=>y.e?(y.e<today()?'overdue since ':'due on ')+fD(y.e):'no deadline';
 const z=folge.map(x=>{c+=x.w/2;const y=x.x,d0=wann(y),drin=!!d0&&d0>=a&&d0<=b,steht=drin||!pb&&fest(y)&&!!y.e,d=tagIm(a,b,Math.min(ganz,c/Math.max(H,1e-6)*ganz));
  return{id:x.id,name:y.t,wo:pfad(y),alt:`${kaH(x)}, ${steht?'stays on '+fD(drin?d0:y.e):pb?frist(y):y.e?'currently '+fD(y.e):'currently without a date'}`,typ:'date',v:drin?d0:steht?y.e:y.s>d&&y.s<=b?y.s:d,plan:pb&&(!drin||!!geplant(y)),c:P.col(y)}});
 vorschau({title:'Apply to the plan',text:`${BZ[s.z]}: ${pl(z.length,'step','steps')} with ${fH(E.r.w/2)} in total. ${pb?'Each gets a planned day in this period, its deadline stays.':'New dates are spread over the period.'} What is already in the period keeps its day.`,l:z,extra:h`<label class="chk"><input type="checkbox" id="mm-lauf">Set all to “In progress”</label>`,
  mach:(q,el)=>{const lauf=$('#mm-lauf',el)?.checked;return neuE(q.map(y=>[y.id,{...setzTag(it(y.id),y.v,y.plan),...(lauf?{st:'laeuft'}:{})}]))},label:n=>`${pl(n,'step','steps')} applied to the plan`})});
P.hint({fn:'budget',id:'bu',run(){if(zaehltNur())return[];const z=P.wtag(today())<3?'w0':'w1',s={...buS(),z,weg:[],pin:[]},H=buVor(z),E=buErg(s,H);if(E.r.zuviel||E.C<4)return[];
 const drin=E.l.filter(x=>x.d&&x.d>=E.a&&x.d<=E.b),pv=reihum(drin,E.C).v,plus=E.r.v-pv;if(plus<Math.max(3000,pv*.2)||!E.r.wahl.size)return[];
 return[{id:'bu-'+z,art:'Use hours',titel:`${BZ[z]} can bring more`,text:`Steps with a total benefit of ${nz(E.r.v)} fit into ${fH(H)}. So far, ${nz(pv)} is scheduled.`,gewinn:clamp(38+plus/Math.max(1000,E.r.v)*40,38,74),go:()=>{buSetz({z});P.go('budget');later()}}]}});
P.cmd({fn:'budget',name:'Find the best steps for my hours',run:()=>P.go('budget')});

/* ==================== Best next step ==================== */
const pu=k=>opt('besterschritt.'+k),vzP=p=>(p<0?'−':'+')+fN(Math.abs(p),1);
/* Points with reasons. The date rises over the last 14 days and peaks one week after the deadline. */
function gruende(x){
 const r=[],t0=today(),pd=geplant(x),dazu=(t,p)=>{p=r1(p);if(p)r.push({t,p})};
 if(x.e){const t=diffD(t0,x.e);dazu(t<0?`overdue for ${pl(-t,'day','days')}`:t===0?'due today':t<=14?`due in ${pl(t,'day','days')}`:`due on ${fD(x.e)}`,pu('datum')*(t<=-7?1:t<=14?.2+(14-t)*.8/21:.2))}
 if(on('bewertung')&&!zaehltNur())dazu(`score ${fR(pkt(x))}`,pu('wert')*P.s.wert(x)/100);
 {const R=P.s.reihe(),n=R?.ids.length||0,k=R?R.ids.indexOf(P.root(x).id):-1;if(k>=0&&n>1)dazu(`priority ${k+1} of ${n} on the Mission Board`,pu('rang')*(1-k/(n-1)))}
 if(pd&&pd<=t0)dazu(pd===t0?'scheduled for today':'was already scheduled',pu('heute'));if(x.st==='laeuft')dazu('already in progress',pu('laeuft'));
 const n=macht(x).length;if(n)dazu(n===1?'one step is waiting for it':`${n} steps are waiting for it`,pu('frei')*Math.min(1,.5+.25*n));
 if(on('bewertung')){if(x.mu)dazu('must-do',pu('pflicht'));const f=bw(x).fr;if(f.q!=='annahme'&&f.v>5)dazu('enjoyable',pu('freude')*(f.v-5)/5)}
 const s=pd>t0?pd:x.s>t0?x.s:'';if(s)dazu(pd>t0?`not scheduled until ${fD(s)}`:`does not start until ${fD(s)}`,-pu('spaeter'));return r}
const beste=()=>memo('mm-bs',()=>P.open().filter(x=>!vorg(x).length&&!wartet(x)).map(x=>{const g=gruende(x);return{x,g,p:r1(sum(g,z=>z.p))}}).sort((a,b)=>b.p-a.p||nachDatum(a.x,b.x)));
P.provide('naechste','besterschritt',()=>beste().map(z=>z.x));P.provide('naechsteName','besterschritt',()=>'Best next steps');
const bsAus=new Set();
P.slot('heute-kopf','besterschritt',()=>{const l=beste();if(!l.length)return'';let z=l.find(z=>!bsAus.has(z.x.id));if(!z){bsAus.clear();z=l[0]}
 return h`<section class="tafel mm-bs" style="${P.col(z.x)}"><h3>Best next step</h3>${P.row(z.x,{wo:true,where:'bester'})}${z.g.length?h`<ul class="mm-gr" aria-label="Why">${z.g.map(g=>h`<li>${g.t} <b>${vzP(g.p)}</b></li>`)}<li class="mut">${fN(z.p,1)} points in total</li></ul>`:h`<p class="mut">No step has a special reason right now. This one comes next in the order of the plan.</p>`}<div class="row"><button type="button" class="b klein" data-act="mm.bs.neu" data-id="${z.x.id}">Show another one</button><button type="button" class="b klein" data-act="mm.stell" data-w="besterschritt" data-t="Adjust points">Adjust points</button></div></section>`});
act('mm.bs.neu',b=>{bsAus.add(b.dataset.id);later()});

/* ==================== 80/20 ==================== */
/* Sorted by benefit per hour, prerequisites before the step that needs them */
const paListe=()=>memo('mm-pa',()=>{const da=new Set(),r=[],leg=x=>{if(da.has(x.id))return;da.add(x.id);for(const v of vorg(x))if(isLeaf(v))leg(v);r.push(x)};for(const x of[...P.open()].sort((a,b)=>ertrag(b)/kost(b)-ertrag(a)/kost(a)||nachDatum(a,b)))leg(x);
 const V=sum(r,ertrag),H=sum(r,kost);let v=0,s=0;return{l:r.map(x=>({x,v:v+=ertrag(x),h:s+=kost(x)})),V,H}});
const paG=()=>clamp(+S.mmPa||80,50,95);
const paTeil=g=>{const{l,V,H}=paListe();let i=l.findIndex(z=>z.v>=V*g/100-1e-9);if(i<0)i=l.length-1;return{kopf:l.slice(0,i+1),rest:l.slice(i+1),V,H,hk:l[i]?.h||0}};
const paSatz=g=>{const t=paTeil(g),n=t.kopf.length,N=n+t.rest.length;return`${fP(g)} of the benefit comes from ${n} of ${N} open steps. They need ${fH(t.hk)} of ${fH(t.H)}, which is ${fP(t.H?t.hk/t.H*100:0)} of the hours.`};
P.view({id:'pareto',fn:'pareto',gr:G,name:'80/20',html(){
 const{l,V,H}=paListe(),g=paG();if(l.length<3)return h`<div class="kopf"><h2>80/20</h2></div>${P.empty('Here you see which few steps bring most of the benefit. For that, the plan needs at least three open steps.',h`<button type="button" class="b pri" data-act="mm.neu">${P.items().length?'New entry':'Create your first goal'}</button>`)}`;
 const t=paTeil(g),m=Math.min(40,l.length),pk=Array.from({length:m+1},(_,i)=>{const z=H*i/m;let v=0;for(const q of l){if(q.h>z+1e-9)break;v=q.v}return V?v/V*100:0}),zeile=z=>P.row(z.x,{wo:true,where:'pareto',due:false,nach:h`<span class="mm-dt" data-tip="Benefit per hour ${fN(ertrag(z.x)/kost(z.x),2)}">${kostH(z.x)}</span>`}),gesch=l.filter(z=>ca(z.x)).length;
 return h`<div class="kopf"><h2>80/20</h2><p class="mut">Sorted by benefit per hour: first what brings a lot for little time, at the end the long rest.</p></div>${leerHinweis('That is why the curve only shows which steps are short.')}
 <label class="mm-wo"><span>Share of the benefit</span><input type="range" class="f mm-rg" id="mm-pg" data-inp="mm.p.g" data-chg="mm.p.g" min="50" max="95" step="5" value="${g}" aria-valuetext="${fP(g)}"><output>${fP(g)}</output></label><p class="mm-sa" id="mm-ps">${paSatz(g)}</p>
 ${P.chart.line({id:'mm-pa',x:pk.map((_,i)=>fN(H*i/m,H<40?1:0)+' h'),series:[{name:'Benefit',color:'var(--act)',v:pk}],refs:[{name:'Limit',v:g}],min:0,max:100,fmt:fP,label:'Benefit by hours invested',kopf:'Hours'})}
 ${gesch?h`<p class="mut mt">${pl(gesch,'step has','steps have')} estimated hours (est.). <button type="button" class="lnk" data-act="mm.au">Fill in values</button></p>`:''}
 <div class="mm-zwei"><section><h3>This brings the most <span class="mut">${t.kopf.length}</span></h3>${t.kopf.slice(0,bisZu(t.kopf,12)).map(zeile)}${t.kopf.length>bisZu(t.kopf,12)?h`<p class="mut">And ${t.kopf.length-12} more.</p>`:''}</section>
 <section><h3>The long rest <span class="mut">${t.rest.length}</span></h3>${t.rest.length?h`<p class="mut mb">${fP(100-g)} of the benefit for ${fH(H-t.hk)}. Parked steps no longer count and can be brought back at any time.</p><div class="row mb"><button type="button" class="b klein" data-act="mm.p.rest" data-w="park">Park the rest</button><button type="button" class="b klein" data-act="mm.p.rest" data-w="spaeter">Postpone the rest</button><button type="button" class="b klein" data-act="mm.p.rest" data-w="einzeln">Decide one by one</button></div>${t.rest.slice(-bisZu(t.rest,12)).reverse().map(zeile)}${t.rest.length>bisZu(t.rest,12)?h`<p class="mut">And ${t.rest.length-12} more that bring more than these.</p>`:''}`:h`<p class="mut">At this limit, nothing is left over.</p>`}</section></div>`}});
inp('mm.p.g',e=>{const g=+e.value;S.mmPa=g;e.nextElementSibling.textContent=fP(g);e.setAttribute('aria-valuetext',fP(g));const s=$('#mm-ps');if(s)s.textContent=paSatz(g)});chg('mm.p.g',e=>{e.defaultValue=e.value;keep();later()});
/* k months later; overdue dates count from today, a date beyond the calendar stays as it is */
const weiter=(d,k,ab)=>{const v=ab&&d&&d<today()?today():d||'';return v&&(okD(addM(v,k))||v)};
/* Not preselected: must-do, in progress, due soon */
act('mm.p.rest',b=>{const w=b.dataset.w,bald=addD(today(),14),t=paTeil(paG()),l=t.rest.map(z=>it(z.x.id)).filter(Boolean).reverse(),schon=x=>x.mu||x.st==='laeuft'||x.e&&x.e<=bald&&!late(x),n=clamp(+S.mmPw||3,1,24),zeile=x=>({id:x.id,name:x.t,wo:pfad(x),alt:[kostH(x),x.e&&'by '+fD(x.e),x.mu&&'must-do',x.st==='laeuft'&&'in progress'].filter(Boolean).join(', '),c:P.col(x)});
 const um=(x,k)=>({s:weiter(x.s,k),e:weiter(x.e,k,true),...(x.pd?OHNEP:{})}),kann=x=>!!x.e&&!fest(x);
 if(w==='einzeln')return vorschau({title:'The long rest',text:'Decide for each step. What brings the least per hour is at the top.',l:l.map(x=>({...zeile(x),taten:{lass:'Leave as is',park:'Park',...(kann(x)?{spaeter:'Three months later'}:{}),weg:'Delete'},tat:'lass'})),mach:z=>z.flatMap(q=>{const x=it(q.id);return!x?[]:q.tat==='weg'?[[x.id,null]]:neuE([[x.id,q.tat==='park'?{st:'geparkt'}:um(x,3)]])}),label:n=>`${pl(n,'step','steps')} decided`});
 vorschau(w==='park'?{title:'Park the rest',text:'Parked steps count nowhere and can be brought back at any time. Must-dos, steps in progress and steps due soon are not selected.',l:l.map(x=>({...zeile(x),an:!schon(x)})),mach:z=>neuE(z.map(q=>[q.id,{st:'geparkt'}])),label:n=>`${pl(n,'step','steps')} parked`}
 :{title:'Postpone the rest',text:'All selected dates move back by the same number of months. Overdue dates count from today.',l:l.filter(kann).map(x=>({...zeile(x),an:!schon(x)})),extra:h`<label><b>By how many months</b><input class="f" type="number" id="mm-pn" min="1" max="24" step="1" value="${n}" inputmode="numeric"></label>`,mach:(z,el)=>{const k=clamp(Math.round(P.num($('#mm-pn',el)?.value))||n,1,24);S.mmPw=k;keep();return neuE(z.map(q=>{const x=it(q.id);return[q.id,x?um(x,k):{}]}))},label:n=>`${pl(n,'step','steps')} postponed`})});
P.hint({fn:'pareto',id:'pa',run(){if(zaehltNur())return[];const t=paTeil(80),n=t.rest.length;if(n<10||!t.H)return[];const q=(t.H-t.hk)/t.H*100;return q<40?[]:[{id:'pa-rest',stufe:n,art:'Leave out',titel:`${n} steps together bring only 20% of the benefit`,text:`But they need ${fP(q)} of the hours, about ${fH(t.H-t.hk)}. Parking or postponing them makes room for what matters.`,gewinn:clamp(28+q/2,28,66),go:()=>P.go('pareto')}]}});

/* ==================== Next hour ==================== */
/* Progress of the goal per hour: share of the step in the goal, divided by its hours */
const grenz=(mitN=!!S.mmGn)=>memo('mm-gn|'+mitN,()=>kids('').filter(g=>!parked(g)&&!done(g)).map(g=>{const l=offen(g).filter(x=>x.id!==g.id&&!vorg(x).length&&!wartet(x)).map(x=>({x,a:zielanteil(x)*100,h:kost(x)})).map(z=>({...z,je:z.a/z.h})).sort((a,b)=>b.je-a.je||nachDatum(a.x,b.x));return l.length?{g,z:l[0],l,nu:bw(g).nu,v:l[0].je*(mitN?bw(g).nu.v/10:1)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v));
P.view({id:'grenznutzen',fn:'grenznutzen',gr:G,name:'Next hour',html(){
 const l=grenz();if(!l.length)return h`<div class="kopf"><h2>Next hour</h2></div>${P.empty('For each goal, this shows the step that makes the most progress in one hour. It needs a goal with open steps.',h`<button type="button" class="b pri" data-act="mm.neu">${P.items().length?'New entry':'Create your first goal'}</button>`)}`;
 const max=l[0].v||1;return h`<div class="kopf"><h2>Next hour</h2>${P.seg('mm.g.n',{0:'Progress only',1:'Times benefit of the goal'},S.mmGn?'1':'0','Sort by')}<p class="mut">For each goal, the step that makes the most progress in one hour. At the top is the goal that is easiest to move forward right now.</p></div>
 <div class="mm-rl mm-mp">${l.map(({g,z,l,nu,v},i)=>h`<div class="mm-rk">${P.row(z.x,{wo:true,where:'grenz',due:false,vor:h`<span class="mm-pl">${i+1}</span>`,nach:rand(fP1(z.je),v,max,`${fP1(z.a)} of the goal, divided by ${fH(z.h)}`)})}<p class="mut mm-wa">Counts for ${fP1(z.a)} of ${zt(g.t,60)} and needs ${fH(z.h)}${std(z.x).q==='eigen'?'':' (estimated)'}.${S.mmGn?` Benefit of the goal: ${zeig('nu',nu.v)}${her(nu)?', '+her(nu):''}.`:''}${l[1]?` Then ${zt(l[1].x.t,50)} with ${fP1(l[1].je)} per hour.`:''}</p></div>`)}</div>
 <details class="mt" data-auf="mm-ng"${P.auf('mm-ng')}><summary>How this is calculated</summary><div class="mm-tx"><p>The share of a step in the goal follows from the weights. Without any, every step counts the same. Divided by its hours, that gives the progress one hour makes. Steps that are waiting for something are missing. Small goals move faster this way than big ones, which says nothing about how much they matter.</p></div></details>`}});
act('mm.g.n',b=>{S.mmGn=+b.dataset.w;keep();later()});

/* ==================== Minimum time per area ==================== */
const mindestZ=()=>{const o=rec('o/mm')||{},z=(k,d)=>{const v=Object.hasOwn(o,k)?+o[k]:NaN;return isFinite(v)?clamp(v,0,100):d};return Object.keys(AREA).map(k=>({k,mi:z('mi_'+k,0),ma:Math.max(z('mi_'+k,0),z('ma_'+k,100))}))};
const MW={4:'4 weeks',13:'13 weeks',52:'One year'},miW=()=>Object.hasOwn(MW,S.mmMw)?+S.mmMw:13;
/* Shares per area: planned hours of the next and tracked minutes of the last weeks */
const miStand=w=>memo('mm-ms|'+w,()=>{const t=today(),bis=addD(t,7*w-1),von=addD(t,-7*w),p={},m={};for(const k in AREA)p[k]=m[k]=0;for(const x of P.open()){const d=wann(x);if(d&&d<=bis)p[area(x)]+=kost(x)}for(const g of kids(''))m[area(g)]+=P.s.minuten(g.id,von,t)/60;return{p,m,P:sum(Object.values(p)),M:sum(Object.values(m)),kap:kapVon(t,bis)}});
P.view({id:'mindest',fn:'mindest',gr:G,name:'Minimum time',html(){
 const w=miW(),s=miStand(w),z=mindestZ(),su=sum(z,q=>q.mi),R=(q,f,name,min,max,v)=>h`<div class="mm-rr"><label for="mm-${f}-${q.k}">${name}</label><input type="range" class="f mm-rg" id="mm-${f}-${q.k}" data-inp="mm.i" data-chg="mm.i" data-z="${f}" data-w="${q.k}" min="0" max="100" step="5" value="${v}" aria-valuetext="${fP(v)}"${P.dis()}><output>${fP(v)}</output><small>${f==='mi'?(v?`${fH(s.kap*v/100/w)} per week`:'no minimum'):v<100?`${fH(s.kap*v/100/w)} per week`:'no limit'}</small></div>`;
 return h`<div class="kopf"><h2>Minimum time per area</h2>${P.seg('mm.i.w',MW,String(w),'Period')}<p class="mut">Keep a fixed part of your hours free for important areas. The hour budget sticks to it. ${fP(su)} is assigned in total.</p></div>
 <div class="mm-mi">${z.map(q=>{const pa=s.P?s.p[q.k]/s.P*100:0,ma=s.M?s.m[q.k]/s.M*100:0,nied=q.mi>0&&pa<q.mi-.5,hoch=q.ma<100&&pa>q.ma+.5,f=nied?(q.mi/100*Math.max(s.P,.1)-s.p[q.k]):0;return h`<section class="mm-mb" style="${P.col(q.k)}"><h3><span class="pt"></span>${AREA[q.k]}</h3>${R(q,'mi','At least',0,100,q.mi)}${R(q,'ma','At most',0,100,q.ma)}
 <div class="mm-ms"><span>Plan</span>${P.chart.meter(pa,{color:P.chart.color(q.k),pace:q.mi||null,name:'Share in the plan'})}<b>${fP(pa)}</b><small>${fH(s.p[q.k])}</small></div>${s.M?h`<div class="mm-ms"><span>Tracked</span>${P.chart.meter(ma,{color:P.chart.color(q.k),pace:q.mi||null,name:'Share of the tracked time'})}<b>${fP(ma)}</b><small>${fH(s.m[q.k])}</small></div>`:''}
 ${nied?h`<p class="late">The plan is about ${fH(f)} short.</p><button type="button" class="b klein" data-act="mm.i.vor" data-w="${q.k}">Bring steps forward</button>`:hoch?h`<p class="late">More than your limit.</p>`:q.mi>0||q.ma<100?h`<p class="gut">The plan fits.</p>`:''}</section>`})}</div>
 <p class="mut mt">Plan: hours due in the next ${MW[w]==='One year'?'twelve months':w+' weeks'}, ${fH(s.P)} in total. ${s.M?`Tracked: time from the last ${MW[w]==='One year'?'twelve months':w+' weeks'}, ${fH(s.M)} in total.`:on('timer')?'Tracked time appears here as soon as you log some.':'With time tracking, you also see here where your time really goes.'}</p>${on('budget')?h`<button type="button" class="b mt" data-v="budget">Open hour budget</button>`:''}`}});
act('mm.i.w',b=>{S.mmMw=b.dataset.w;keep();later()});
/* All minimum shares together are at most 100% */
const miRein=(f,k,v)=>{const z=mindestZ(),q=z.find(x=>x.k===k);if(!q)return null;v=clamp(v,0,100);if(f==='mi')v=Math.min(v,Math.floor((100-sum(z.filter(x=>x.k!==k),x=>x.mi))/5)*5);return{v,q}};
inp('mm.i',e=>{const r=miRein(e.dataset.z,e.dataset.w,+e.value);if(!r)return;if(r.v!==+e.value)e.value=r.v;e.nextElementSibling.textContent=fP(r.v);e.setAttribute('aria-valuetext',fP(r.v))});
chg('mm.i',e=>{const f=e.dataset.z,k=e.dataset.w,r=Object.hasOwn(AREA,k)&&miRein(f,k,+e.value);if(!r)return;e.value=r.v;e.defaultValue=e.value;const o={};if(f==='mi'){o['mi_'+k]=r.v||null;if(r.v>r.q.ma)o['ma_'+k]=r.v}else{o['ma_'+k]=r.v<100?r.v:null;if(r.v<r.q.mi)o['mi_'+k]=r.v||null}put('o/mm',o,`${AREA[k]}: ${f==='mi'?'at least':'at most'} ${fP(r.v)}`)});
act('mm.i.vor',b=>{const k=b.dataset.w,w=miW(),s=miStand(w),q=mindestZ().find(z=>z.k===k),bis=addD(today(),7*w-1);if(!q)return;let f=q.mi/100*s.P-s.p[k];const l=[];for(const z of rang()){if(f<=0||l.length>=20)break;if(area(z.x)!==k||!machbar(z.x)||wann(z.x)&&wann(z.x)<=bis)continue;l.push(z.x);f-=kost(z.x)}
 if(!l.length){P.toast(`There are no other open steps in “${AREA[k]}”.`);return}nachVorn(l,'Bring steps forward',`So that “${AREA[k]}” gets at least ${fP(q.mi)}. The suggestions are the next weeks with free hours.`)});
P.hint({fn:'mindest',id:'mi',run(){const s=miStand(13);if(s.P<5)return[];return mindestZ().filter(q=>q.mi>0&&s.p[q.k]/s.P*100<q.mi-2).map(q=>({id:'mi-'+q.k,art:'Minimum time',titel:`${AREA[q.k]} gets too little time`,text:`In the next 13 weeks it gets ${fP(s.p[q.k]/s.P*100)} of the planned hours, and you want at least ${fP(q.mi)}.`,gewinn:clamp(45+(q.mi-s.p[q.k]/s.P*100)*1.5,45,80),go:()=>{S.mmMw='13';keep();P.go('mindest')}}))}});

/* ==================== Duels ==================== */
const duK=(a,b)=>a<b?'du/'+a+'~'+b:'du/'+b+'~'+a;
/* All answers for a set: [i,j,s], s 1 i wins, 0 tie, -1 j wins */
function duAntw(ids){const ix=new Map(ids.map((x,i)=>[x,i])),r=[];for(const z of recs('du/')){const k=z.id.split('~');if(k.length!==2)continue;const i=ix.get(k[0]),j=ix.get(k[1]);if(i===undefined||j===undefined||i===j||![1,0,-1].includes(+z.s))continue;r.push([i,j,+z.s,z.key])}return r}
/* Strengths after Bradley and Terry: the chance that i wins against j is p(i) divided by p(i) plus p(j).
   Everyone starts with half a win and half a loss against an average opponent, so that few answers do not lead to extremes. */
function staerke(n,ant){let p=new Array(n).fill(1);const w=new Array(n).fill(.5),g=Array.from({length:n},()=>[]);for(const[i,j,s]of ant){w[i]+=(s+1)/2;w[j]+=(1-s)/2;g[i].push(j);g[j].push(i)}
 for(let r=0;r<300;r++){let d=0;const q=p.map((x,i)=>w[i]/(1/(x+1)+sum(g[i],j=>1/(x+p[j]))));for(let i=0;i<n;i++)d=Math.max(d,Math.abs(Math.log(q[i]/p[i])));p=q;if(d<1e-7)break}return p}
/* How often would i win against any other? 0 to 1 */
const siege=p=>p.map((x,i)=>p.length>1?sum(p.filter((_,j)=>j!==i),y=>x/(x+y))/(p.length-1):.5);
/* The next pair: not asked yet, few answers so far and an outcome as open as possible */
function paar(n,ant,p,aus=new Set()){const z=new Array(n).fill(0),da=new Set();for(const[i,j]of ant){z[i]++;z[j]++;da.add(Math.min(i,j)+'|'+Math.max(i,j))}let b=null,bv=-Infinity;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const k=i+'|'+j;if(da.has(k)||aus.has(k))continue;const q=p[i]/(p[i]+p[j]),v=q*(1-q)*4-(z[i]+z[j])*.35-Math.abs(z[i]-z[j])*.05;if(v>bv+1e-12){bv=v;b=[i,j]}}return b}
const duGr=()=>S.mmDu&&S.mmDu!=='z'?it(String(S.mmDu)):null,duL=()=>{const g=duGr();return(g&&kids(g.id).length?offen(g).filter(x=>x.id!==g.id):kids('').filter(x=>!parked(x)&&!done(x))).slice(0,60)};
let duAus=new Set(),duAusK='';
const duStand=()=>{const l=duL(),ids=l.map(x=>x.id),k=ids.join();if(k!==duAusK){duAusK=k;duAus=new Set()}const ant=duAntw(ids),p=staerke(l.length,ant),s=siege(p),e=ant.filter(z=>z[2]),stim=e.filter(([i,j,q])=>(p[i]-p[j])*q>0).length;return{l,ant,p,s,n:ant.length,ziel:Math.min(l.length*(l.length-1)/2,Math.ceil(l.length*1.5)),ein:e.length?stim/e.length:null,wider:e.filter(([i,j,q])=>(p[i]-p[j])*q<0).sort((a,b)=>Math.abs(Math.log(p[b[0]]/p[b[1]]))-Math.abs(Math.log(p[a[0]]/p[a[1]])))}};
let duP=null;
P.view({id:'duell',fn:'duell',gr:G,name:'Duels',html(){
 const g=duGr(),d=duStand(),wahl=h`<label class="mm-wahl"><span>Compare</span><select class="f" id="mm-du" data-chg="mm.d.e"><option value="z">Goals</option>${kids('').filter(x=>!parked(x)&&offen(x).filter(isLeaf).length>1).map(x=>h`<option value="${x.id}"${g?.id===x.id?h` selected`:''}>Steps: ${kurz(x.t,60)}</option>`)}</select></label>`,kopf=h`<div class="kopf"><h2>Duels</h2>${P.items().length?wahl:''}<p class="mut">Two side by side, and you say which one matters more to you. Your answers create an order, even if you do not answer every pair.</p></div>`;
 if(d.l.length<2)return h`${kopf}${P.empty(P.items().length?'Comparing needs at least two open entries. Choose something else above.':'Create at least two goals first.',P.items().length?'':h`<button type="button" class="b pri" data-act="mm.neu">Create your first goal</button>`)}`;
 duP=paar(d.l.length,d.ant,d.p,duAus);const kn=i=>{const x=d.l[i];return h`<button type="button" class="mm-dk" data-act="mm.d.w" data-w="${i===duP[0]?1:-1}" style="${P.col(x)}"><b>${x.t}</b><span>${[x.p?pfad(x):AREA[area(x)],x.e&&'by '+fD(x.e),ca(x)+fH(std(x).v)].filter(Boolean).join(', ')}</span></button>`},ord=d.l.map((x,i)=>({x,i})).sort((a,b)=>d.s[b.i]-d.s[a.i]||a.x.ord-b.x.ord);
 return h`${kopf}${duP?h`<section class="mm-du" aria-label="Which one matters more?"><h3>Which one matters more to you?</h3><div class="mm-dp">${kn(duP[0])}${kn(duP[1])}</div><div class="row mt"><button type="button" class="b" data-act="mm.d.w" data-w="0">Equally important</button><button type="button" class="b" data-act="mm.d.aus">Skip</button><span class="mut">${d.n} answered, after about ${d.ziel} the order is settled.</span></div></section>`:h`<p class="mm-sa">${duAus.size?'You have skipped all remaining pairs.':'All pairs are answered.'}</p>${duAus.size?h`<button type="button" class="b" data-act="mm.d.wieder">Show skipped pairs</button>`:''}`}
 ${d.n?h`<section class="mt"><h3>Order</h3><p class="mut mb">The number says how often an entry would win against the others.${d.ein!=null?` ${fP(d.ein*100)} of your answers fit this order.`:''}</p>${P.chart.rank(ord.map(({x,i},n)=>({name:`${n+1}. ${x.t}`,v:d.s[i]*100,color:P.chart.color(area(x)),ed:x.id,tip:`${pl(d.ant.filter(z=>z[0]===i||z[1]===i).length,'duel','duels')}`})),{fmt:fP,max:100})}
 <div class="row mt"><button type="button" class="b pri" data-act="mm.d.ok"${P.dis()}>Apply as benefit</button><button type="button" class="b" data-act="mm.d.leer"${P.dis()}>Delete answers</button></div></section>`:''}
 ${d.wider.length?h`<details class="mt" data-auf="mm-dw"${P.auf('mm-dw')}><summary>${pl(d.wider.length,'answer does','answers do')} not fit the rest</summary><p class="mut mb">That is not wrong. Ask yourself whether you would still give the same answer today.</p>${d.wider.slice(0,10).map(([i,j,q,k])=>h`<div class="mm-dz"><span>${zt(d.l[q>0?i:j].t)} mattered more to you than ${zt(d.l[q>0?j:i].t)}</span><button type="button" class="b klein" data-act="mm.d.neu" data-w="${k}">Ask again</button></div>`)}</details>`:''}
 <details class="mt" data-auf="mm-de"${P.auf('mm-de')}><summary>How this is calculated</summary><div class="mm-tx"><p>Every entry gets a strength that explains your answers best (Bradley and Terry model). The next pair is the one with the most open outcome and the fewest answers so far.</p></div></details>`}});
chg('mm.d.e',e=>{S.mmDu=e.value;keep();later()});
const duSag=s=>{const l=duL();if(!duP||!l[duP[0]]||!l[duP[1]])return;const a=l[duP[0]].id,b=l[duP[1]].id;put(duK(a,b),{s:a<b?s:-s,d:today()},s?`${zt((s>0?l[duP[0]]:l[duP[1]]).t,50)} matters more`:'Equally important',{quiet:true})};
act('mm.d.w',b=>duSag(+b.dataset.w));act('mm.d.aus',()=>{if(duP)duAus.add(duP[0]+'|'+duP[1]);later()});act('mm.d.wieder',()=>{duAus=new Set();later()});
act('mm.d.neu',b=>{const k=b.dataset.w;if(k.startsWith('du/')&&rec(k))save([[k,null]],'Answer deleted, the pair will come up again')});
document.addEventListener('keydown',e=>{if(S.v!=='duell'||e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]')||e.target.matches?.('input,select,textarea'))return;const s={ArrowLeft:1,ArrowRight:-1}[e.key];if(s){e.preventDefault();duSag(s)}});
act('mm.d.leer',async()=>{const d=duStand();if(await P.ask({title:'Delete answers',text:`Delete ${pl(d.n,'answer','answers')} for this selection? Any benefit you have already applied stays.`,ok:'Delete',bad:true}))save(d.ant.map(z=>[z[3],null]),'Answers deleted')});
/* Goals: 1 to 10 over the full range. The steps of a goal lie around the benefit of the goal. */
act('mm.d.ok',()=>{const d=duStand(),g=duGr(),m=g?bw(g).nu.v:0;vorschau({title:'Apply as benefit',text:g?`The order becomes the benefit from 1 to 10, with the benefit of the goal (${zeig('nu',m)}) in the middle. You can change every number.`:'The order becomes the benefit from 1 to 10. You can change every number.',
 l:d.l.map((x,i)=>({x,i,n:d.ant.filter(z=>z[0]===i||z[1]===i).length})).sort((a,b)=>d.s[b.i]-d.s[a.i]).map(({x,i,n})=>({id:x.id,name:x.t,wo:x.p?pfad(x):AREA[area(x)],alt:x.nu?`Currently ${fN(x.nu)}`:'Currently without its own benefit',an:n>0,typ:'num',v:clamp(Math.round(g?m+(d.s[i]-.5)*8:1+9*d.s[i]),1,10),min:1,max:10,step:1,c:P.col(x)})),mach:z=>neuE(z.map(q=>[q.id,{nu:Math.round(q.v)}])),label:n=>`Benefit applied to ${pl(n,'entry','entries')}`})});

/* ==================== Decision aid ==================== */
const eT=(s,n=80)=>typeof s==='string'?s.trim().slice(0,n):'',eN=(v,a,b,d)=>{v=+v;return isFinite(v)?clamp(v,a,b):d};
/* Read a record, everything checked and limited: at most 8 options and 12 criteria */
function eLies(r){if(!r)return null;const js=s=>{try{const v=JSON.parse(s);return Array.isArray(v)?v:[]}catch(_){return[]}},op=js(r.op).map(s=>eT(s)).filter(Boolean).slice(0,8),kr=js(r.kr).filter(k=>Array.isArray(k)&&eT(k[0])).slice(0,12).map(k=>[eT(k[0]),eN(k[1],0,10,5)]),pu=js(r.pu);
 return{id:r.id,key:r.key,t:eT(r.t,200)||'Untitled',op,kr,pu:op.map((_,i)=>kr.map((_,j)=>eN(Array.isArray(pu[i])?pu[i][j]:NaN,0,10,5))),ord:+r.ord||0}}
const eAlle=()=>recs('e/').map(eLies).filter(z=>z.op.length>1&&z.kr.length).sort((a,b)=>a.ord-b.ord);
const ePkt=z=>{const W=sum(z.kr,k=>k[1]);return z.pu.map(p=>W?p.reduce((a,v,j)=>a+v*z.kr[j][1],0)/W:0)};
/* From when does another option lead? For each weight and each score, the smallest change that flips the result */
function eKippt(z){const s=ePkt(z),o=s.map((v,i)=>i).sort((a,b)=>s[b]-s[a]||a-b),A=o[0],r=[];
 for(const B of o.slice(1)){const d=z.kr.map((k,j)=>z.pu[A][j]-z.pu[B][j]),D=sum(z.kr.map((k,j)=>k[1]*d[j]));
  z.kr.forEach(([,w],j)=>{if(d[j]){const g=w-D/d[j];if(g>1e-9&&g<10-1e-9&&Math.abs(g-w)>1e-9)r.push({art:'w',B,j,von:w,bis:g,weg:Math.abs(g-w)/10,st:Math.abs(d[j])})}
   if(w>0){const a=z.pu[A][j]-D/w,b=z.pu[B][j]+D/w;if(a>1e-9&&D>0)r.push({art:'a',B,j,von:z.pu[A][j],bis:a,weg:D/w/10});if(b<10-1e-9&&D>0)r.push({art:'b',B,j,von:z.pu[B][j],bis:b,weg:D/w/10})}})}
 const da=new Set(),l=r.sort((a,b)=>Math.abs(a.weg-b.weg)<1e-9?(b.st||0)-(a.st||0):a.weg-b.weg).filter(q=>{const k=q.art+q.j+(q.art==='b'?'|'+q.B:q.art==='w'?q.bis>q.von:'');if(da.has(k))return false;da.add(k);return true});return{s,o,l:[...l.filter(q=>q.art==='w').slice(0,3),...l.filter(q=>q.art!=='w').slice(0,3)]}}
const eZahl=v=>fN(v,1),eText=(z,A,q)=>{const k=`${zt(z.kr[q.j][0])}`,B=`${zt(z.op[q.B])}`;return q.art==='w'?`${B} leads as soon as ${k} has a weight of ${q.bis>q.von?'more than':'less than'} ${eZahl(q.bis)} instead of ${eZahl(q.von)}.`:q.art==='a'?`${B} leads as soon as ${zt(z.op[A])} gets fewer than ${eZahl(q.bis)} points instead of ${eZahl(q.von)} for ${k}.`:`${B} leads with more than ${eZahl(q.bis)} points instead of ${eZahl(q.von)} for ${k}.`};
function eErg(z){const k=eKippt(z),[A,B]=k.o,ab=k.s[A]-k.s[B];if(!sum(z.kr,q=>q[1]))return h`<p class="mut">All criteria have a weight of zero. Give at least one of them a weight.</p>`;
 return h`<p class="mm-sa">${ab<.05?h`<b>Tied:</b> ${zt(z.op[A])} and ${zt(z.op[B])} both have ${eZahl(k.s[A])}.`:h`<b>${zt(z.op[A])}</b> leads with ${eZahl(k.s[A])}, followed by ${zt(z.op[B])} with ${eZahl(k.s[B])}.${ab<.5?' The gap is small, so do not take the result too literally.':''}`}</p>${P.chart.rank(k.o.map(i=>({name:z.op[i],v:k.s[i],tip:z.kr.map(([t,w],j)=>`${t}: ${eZahl(z.pu[i][j])} times ${eZahl(w)}`).join('\n')})),{fmt:v=>fN(v,1),max:10})}
 <h4 class="mt">When the result flips</h4>${k.l.length&&ab>=.05?h`<ul class="mm-li">${k.l.map(q=>h`<li>${eText(z,A,q)}</li>`)}</ul>`:h`<p class="mut">${ab<.05?'Even a small change decides it.':'No single change to a weight or a score flips the result.'}</p>`}`}
const eJetzt=()=>{const l=eAlle();return l.find(z=>z.id===S.mmEn)||l[l.length-1]||null};
P.view({id:'entscheidung',fn:'entscheidung',gr:G,name:'Decision aid',html(){
 const l=eAlle(),z=eJetzt(),neu=h`<button type="button" class="b${z?'':' pri'}" data-act="mm.e.neu"${P.dis()}>New decision</button>`;if(!z)return h`<div class="kopf"><h2>Decision aid</h2></div>${P.empty('Write down what you can choose from and what matters to you. You give points and weights and see what leads and when the result flips.',neu)}`;
 const rg=(id,akt,v,t,j,i)=>h`<span class="mm-er"><input type="range" class="f mm-rg" id="mm-e${id}" data-inp="mm.e" data-chg="mm.e" data-z="${akt}" data-j="${j}" data-i="${i}" min="0" max="10" step="1" value="${v}" aria-label="${t}" aria-valuetext="${v} of 10"${P.dis()}><output>${fN(v)}</output></span>`;
 return h`<div class="kopf"><h2>Decision aid</h2><div class="row">${l.length>1?h`<label class="mm-wahl"><span>Decision</span><select class="f" id="mm-es" data-chg="mm.e.w">${l.map(q=>h`<option value="${q.id}"${q.id===z.id?h` selected`:''}>${kurz(q.t,60)}</option>`)}</select></label>`:''}${neu}</div></div>
 <section class="mm-en"><div class="kopf"><h3>${z.t}</h3><div class="row"><button type="button" class="b klein" data-act="mm.e.edit"${P.dis()}>Change options and criteria</button><button type="button" class="b klein" data-act="mm.e.als"${P.dis()}>Add result to the plan</button><button type="button" class="b klein bad" data-act="mm.e.weg"${P.dis()}>Delete</button></div></div>
 <div class="scroll" data-scroll="mm-em"><div class="mm-em" style="--n:${z.op.length+1}"><div class="mm-ez mm-ek" aria-hidden="true"><span>Criterion</span><span>Weight</span>${z.op.map(o=>h`<span>${o}</span>`)}</div>${z.kr.map(([t,w],j)=>h`<div class="mm-ez"><b>${t}</b><span class="mm-ew"><i>Weight</i>${rg('w'+j,'w',w,`Weight of ${t}`,j,0)}</span>${z.op.map((o,i)=>h`<span class="mm-ew"><i>${o}</i>${rg('p'+i+'-'+j,'p',z.pu[i][j],`${o} for ${t}`,j,i)}</span>`)}</div>`)}</div></div>
 <div class="mt" id="mm-erg">${eErg(z)}</div><details class="mt" data-auf="mm-eh"${P.auf('mm-eh')}><summary>How this is calculated</summary><div class="mm-tx"><p>Points times weight, added up and divided by the sum of the weights. 10 points is the best, so for costs that is the cheapest option. The result only sorts your own input. If it feels wrong, a criterion may be missing.</p></div></details></section>`}});
const eMit=(z,el)=>{const j=+el.dataset.j,i=+el.dataset.i,v=eN(Math.round(+el.value),0,10,5),n={...z,kr:z.kr.map(k=>[...k]),pu:z.pu.map(p=>[...p])};if(el.dataset.z==='w'){if(n.kr[j])n.kr[j][1]=v}else if(n.pu[i]&&j<n.kr.length)n.pu[i][j]=v;return n};
const ePack=z=>({t:z.t,op:JSON.stringify(z.op),kr:JSON.stringify(z.kr),pu:JSON.stringify(z.pu)});
inp('mm.e',e=>{const z=eJetzt();if(!z)return;const v=fN(+e.value);e.nextElementSibling.textContent=v;e.setAttribute('aria-valuetext',v+' of 10');const w=$('#mm-erg');if(w)P.set(w,eErg(eMit(z,e)))});
chg('mm.e',e=>{const z=eJetzt();if(!z)return;e.defaultValue=e.value;const n=eMit(z,e);put(z.key,ePack(n),e.dataset.z==='w'?'Weight changed':'Points changed',{quiet:true})});
chg('mm.e.w',e=>{S.mmEn=e.value;keep();later()});
async function eForm(z){const zl=t=>[...new Set(String(t||'').split('\n').map(s=>eT(s)).filter(Boolean))];
 const w=await P.form({title:z?'Options and criteria':'New decision',ok:z?'Save':'Create',fields:[{id:'t',name:'Question',type:'text',max:200,pflicht:true,wide:true,ph:'For example: Which course suits me?'},{id:'op',name:'Options, one per line',type:'area',max:1000,help:'Two to eight.'},{id:'kr',name:'Criteria, one per line',type:'area',max:1500,help:'Up to twelve, for example costs, effort or enjoyment.'}],values:z?{t:z.t,op:z.op.join('\n'),kr:z.kr.map(k=>k[0]).join('\n')}:{},
  check:w=>{const o=zl(w.op).length,k=zl(w.kr).length;return o<2?'Please enter at least two options.':o>8?'At most eight options.':k<1?'Please enter at least one criterion.':k>12?'At most twelve criteria.':''}});if(!w)return;
 /* What is renamed keeps its points: first the same name, otherwise the same line, as long as the number of lines stays the same */
 const op=zl(w.op),kr=zl(w.kr),wo=(neu,alt)=>neu.map((t,i)=>{const j=alt.indexOf(t);return j>=0?j:neu.length===alt.length&&!neu.includes(alt[i])?i:-1}),oi=z?wo(op,z.op):op.map(()=>-1),ki=z?wo(kr,z.kr.map(k=>k[0])):kr.map(()=>-1),id=z?z.id:P.uid('e');
 const n={t:w.t.trim(),op,kr:kr.map((t,j)=>[t,ki[j]>=0?z.kr[ki[j]][1]:5]),pu:op.map((_,i)=>kr.map((_,j)=>oi[i]>=0&&ki[j]>=0?z.pu[oi[i]][ki[j]]:5))};
 if(put('e/'+id,{...ePack(n),...(z?{}:{ord:Math.max(0,...eAlle().map(q=>q.ord))+1,d:today()})},z?'Decision changed':'Decision created')){S.mmEn=id;keep()}}
act('mm.e.neu',()=>eForm(null));act('mm.e.edit',()=>{const z=eJetzt();if(z)eForm(z)});act('mm.e.weg',()=>{const z=eJetzt();if(z)save([[z.key,null]],'Decision deleted')});
act('mm.e.als',()=>{const z=eJetzt();if(!z)return;const k=eKippt(z);P.openEd(null,'',{t:z.op[k.o[0]],n:`Decision ${zt(z.t)}: ${k.o.map(i=>`${z.op[i]} ${eZahl(k.s[i])}`).join(', ')}.`})});

/* ==================== For other modules and the tests ==================== */
P.mod.minmax={rucksack,waehle,wertkurve,reihum,verteil,schieb,schaetz,bw,pkt,ertrag,rechnung,annahmen,std,anteil,zielanteil,rang,platz,pruefungen,ohneDatum,doppelt,konflikte,plaetze,teilen,tagNach,kapVon,modell,entwurf,opsAus,besteFolge,aend,gruende,beste,kandidaten,mindestZ,staerke,siege,paar,eLies,ePkt,eKippt,sucheAn,get vorschlaege(){return OP.l},get stand(){return OP.stand}};
}
