'use strict';
/* Interface: navigation, basic views, editing an entry, exchange with Excel and calendar, storage dialog */
{
const{$,$$,h,set,S,keep,AREA,ST,YRS,FELD,MON,p2,today,okD,D,iso,addM,fD,fDk,num,fN,it,kids,par,anc,dep,root,area,desc,prog,parked,done,eff,late,save,patch,neu,on,fn,view,act,chg,inp,sub,later,toast,sheet,input,rein,col,dis,box,tit,badges,due}=P;

/* ==================== Filter ==================== */
const ySpan=P.spanne;
let vis=new Set();
const hit=(x,q)=>!q||!!P.s.treffer(x,q);
const inY=(x,y=S.y)=>{if(!y)return true;const[a,b]=ySpan(y);return!!(x.s||x.e)&&(x.s||x.e)<=b&&(x.e||x.s)>=a};
const extra=()=>{const f=P.aktiv(P.FILTER).map(z=>z.test);return x=>f.every(t=>t(x)!==false)};
function filter(parkAll,y=S.y){
 vis=new Set();const q=S.q.trim().toLowerCase(),ex=extra();
 const go=(x,up)=>{const t=up||hit(x,q);let c=false;for(const k of kids(x.id))c=go(k,t)||c;const ok=c||(t&&inY(x,y)&&(parkAll||S.p||!parked(x))&&ex(x));if(ok)vis.add(x.id);return ok};
 for(const g of kids(''))if(!S.a||area(g)===S.a)go(g,false)}
/* For modules: does the filter let this entry through? */
P.passt=(x,o={})=>{const q=S.q.trim().toLowerCase();return(!S.a||area(x)===S.a)&&inY(x)&&(o.park||S.p||!parked(x))&&(!q||[x,...anc(x)].some(y=>hit(y,q)))&&extra()(x)};
const goals=()=>kids('').filter(g=>vis.has(g.id)),vk=x=>kids(x.id).filter(k=>vis.has(k.id));
const nothing=()=>P.empty(!P.loaded?'Loading your plan.':P.items().length?'No entry matches your search and filters.':'No goals yet. Create the first one and your plan will grow here.',P.loaded&&!P.items().length&&P.rw?h`<button type="button" class="b pri" data-act="erstes">Create your first goal</button>`:'');
const tog=(x,has)=>h`<button class="tg${has?'':' no'}" data-tg="${x.id}" data-k="tg${x.id}" aria-expanded="${!!S.open[x.id]}" aria-label="Expand ${x.t}"></button>`;
const jeBereich=(g,f)=>Object.keys(AREA).map(k=>{const l=g.filter(x=>area(x)===k);return l.length?h`<div class="area cond" style="--c:var(--${k})">${P.bzeichen?.(k,22,true)}${AREA[k]}</div>${l.map(f)}`:''});

/* ==================== Features of the basic views ==================== */
P.nav('schlachtfeld','Battlefield');P.nav('missionen','Mission Board');P.nav('heute','Today');P.nav('plan','Plan');P.nav('minmax','Min-Max');P.nav('strategie','Forecast');P.nav('messen','Measure');P.nav('rueck','Review');
view({id:'schlachtfeld',gr:'schlachtfeld',name:'Battlefield',html:()=>''});
P.group('messen','Measure','Set, check off and follow daily, weekly and monthly targets.');
P.group('heute','Day and week','Plan days and weeks, match them with your hours, leave nothing behind.');
P.group('zeit','Time and focus','Track time, work with focus, use spare minutes.');
P.group('minmax','Min-Max','Weigh and rate steps and get the most out of your hours.');
P.group('strategie','Planning and forecast','Dependencies, buffers, workload and what-if.');
P.group('rueck','Review','Evaluate the week, month and year, keep a journal, spot patterns.');
P.group('antrieb','Motivation','Points, badges and rewards.');
P.group('ansicht','Views','Different views of the same plan.');
P.group('bedien','Controls','Enter, find and sort things faster.');
P.group('daten','Data and reminders','Calendar, Obsidian, earlier versions and printing.');
fn({id:'v-zeitplan',gr:'ansicht',name:'Timeline',text:'All goals as bars across the years.',from:'Microsoft Project, TickTick',std:true,lean:true});
fn({id:'v-tabelle',gr:'ansicht',name:'Table',text:'Change, copy and paste all entries as in Excel.',from:'Notion, Excel',std:true,lean:true});
fn({id:'v-monate',gr:'ansicht',name:'Months',text:'What is due in which month, compared with your hours.',std:true,lean:true});
fn({id:'v-board',gr:'ansicht',name:'Board',text:'Move cards between Open, In progress, Done and Parked.',from:'Trello, Notion',std:true});

/* ==================== Basic views ==================== */
view({id:'zeitplan',fn:'v-zeitplan',gr:'plan',name:'Timeline',filter:true,html(){
 filter();const[a,b]=ySpan(S.y),T=v=>D(v).getTime(),A=T(a),W=T(b)-A,pos=v=>Math.max(0,Math.min(100,(T(v)-A)/W*100));
 let marks=[];if(S.y){for(let i=0;i<12;i++){const v=addM(a,i);marks.push([pos(v),MON[+v.slice(5,7)-1].slice(0,innerWidth<760?1:3)])}}else{/* From the right: year numbers that would touch are left out */
  const eng=innerWidth<760?14:5;let r=100+eng*.2;marks=YRS.map(y=>[pos(y+'-01-01'),y]).reverse().map(([p,y])=>{if(r-p<eng)return[p,''];r=p;return[p,y]}).reverse()}
 const t=today(),gl=h`${marks.map(m=>h`<span class="gl" style="left:${m[0]}%"></span>`)}${t>=a&&t<=b?h`<span class="now" style="left:${pos(t)}%"></span>`:''}`,inR=v=>v&&v>=a&&v<=b;
 /* If a stage has no date of its own, the dates below it count */
 const drunter=id=>kids(id).filter(c=>vis.has(c.id)).flatMap(c=>c.e||!kids(c.id).length?[c]:[c,...drunter(c.id)]);
 const row=(x,d)=>{
  const k=vk(x),has=k.length>0,dr=has?drunter(x.id):[],p=prog(x),pc=p.n?p.pc:done(x)?100:0;
  const s=x.s||(d<2&&dr.map(c=>c.s||c.e).filter(Boolean).sort()[0])||'',e=x.e||(d<2&&dr.map(c=>c.e).filter(Boolean).sort().pop())||'';
  const balken=s&&e&&s<=b&&e>=a&&s<e?h`<button class="bar" tabindex="-1" data-ed="${x.id}" aria-label="${x.t}" data-tip="${x.t}\n${fD(s)} to ${fD(e)}" style="left:${pos(s)}%;width:${pos(e)-pos(s)}%"><i style="width:${pc}%"></i></button>`:'';
  const pts=(has?dr:[x]).filter(c=>inR(c.e)).map(c=>h`<button class="dot${done(c)?' ok':''}${late(c)?' lt':''}" tabindex="-1" data-ed="${c.id}" aria-label="${c.t}" data-tip="${c.t}\n${fD(c.e)}" style="left:${pos(c.e)}%"></button>`);
  return h`<div class="tl d${d}${parked(x)?' park':''}${done(x)?' done':''}" style="${col(x)}"><div class="nm">${tog(x,has)}${tit(x,'zeitplan')}${!has&&d>0?box(x):p.n?h`<span class="cnt">${p.d}/${p.n}</span>`:''}</div><div class="trk">${gl}${balken}${pts}${P.slots('zeitplan',x,{pos,von:a,bis:b})}</div></div>${has&&S.open[x.id]?k.map(c=>row(c,Math.min(2,d+1))):''}`};
 const g=goals();if(!g.length)return nothing();
 return h`<div class="axis"><div></div><div class="trk">${marks.map(m=>h`<span style="left:${m[0]}%">${m[1]}</span>`)}</div></div>${jeBereich(g,x=>row(x,0))}<p class="mut mt">Bars: time span, filled by progress. Dots: dates below. Red line: today. ${P.grob?'Tap a name':'Click'} to open an entry.</p>`}});

view({id:'ziele',gr:'plan',name:'Goals',filter:true,html(){
 filter();const g=goals();if(!g.length)return nothing();
 const node=(x,d)=>{
  const k=vk(x),all=kids(x.id).length,p=prog(x),op=S.open[x.id];
  return h`<div class="r r${d}${done(x)?' done':''}${parked(x)?' park':''}">${d<2?tog(x,true):''}${all?h`<span class="cnt"${Math.round(p.pc)!==Math.round(p.d/p.n*100)?h` data-tip="${P.fP(p.pc)} by weight"`:''}>${p.d}/${p.n}</span>`:box(x)}${tit(x,'ziele')}${parked(x)&&!d?h`<span class="vor">Parked</span>`:''}${due(x)}${!d&&all&&P.schmal()?h`<i class="gm" style="--p:${p.pc}%"></i>`:''}</div>${(op||d===2)&&x.n?h`<p class="note n${d}">${x.n}</p>`:''}${op&&d===0?P.slots('ziel',x):''}${op?h`${k.map(c=>node(c,d+1))}${P.rw&&d<2?h`<form class="add a${d}" data-add="${x.id}"><input class="f" id="add-${x.id}" data-k="ad${x.id}" placeholder="${d?'New step':'New stage or step'}" aria-label="New sub-item" maxlength="200" required><button class="b">Add</button></form>`:''}`:''}`};
 return h`<div class="seg"><button class="b" data-all="1">Expand all</button><button class="b" data-all="0">Collapse all</button>${P.slots('ziele-kopf')}</div>${jeBereich(g,x=>h`<section class="goal" style="${col(x)}"><div class="d0">${node(x,0)}</div></section>`)}`}});

/* Table: fixed columns, plus optional ones from the features that are on */
const extraCols=()=>[...Object.values(FELD).filter(f=>f.col&&(!f.fn||on(f.fn))).map(f=>({id:f.id,name:f.name,feld:f,sort:x=>x[f.id]??''})),...P.aktiv(P.COL)];
const fcell=(x,f,ex='')=>{const v=x[f.id]??'',a=h`data-f="${f.id}" data-id="${x.id}" data-k="${f.id}|${x.id}" aria-label="${f.name}"${ex}${dis()}`,o=typeof f.options==='function'?f.options():f.options;
 return f.type==='wahl'?h`<select class="f" ${a}><option value=""></option>${Object.entries(o).map(([k,t])=>h`<option value="${k}"${String(v)===k?h` selected`:''}>${t}</option>`)}</select>`
 :f.type==='bool'?h`<input type="checkbox" class="kl" ${a}${v?h` checked`:''}>`:f.type==='ids'?h`<span class="mut">${String(v).split(' ').map(it).filter(Boolean).map(y=>y.t).join(', ')}</span>`
 :h`<input class="f" type="${{num:'number',range:'number',date:'date',time:'time'}[f.type]||'text'}" value="${v}" ${a}${f.type==='num'||f.type==='range'?h` min="${f.min??0}"${f.max!=null?h` max="${f.max}"`:''} step="any"`:''}>`};
/* The phone shows values instead of fields: the name stays at the left, the rest scrolls sideways. A tap on a value opens just this one field. */
const TF={s:{name:'Start',type:'date'},e:{name:'Deadline',type:'date'},st:{name:'Status',type:'wahl',options:ST,std:'offen'},h:{name:'Hours',type:'num',min:0,step:.5},c:{name:'Cost €',type:'num',min:0},n:{name:'Note',type:'area',max:2000}};
const tfeld=f=>TF[f]||FELD[f],optn=F=>typeof F.options==='function'?F.options():F.options;
const wertT=(x,f)=>{const F=tfeld(f),v=x[f];return!v?'':F.type==='date'?fDk(v)+(v.slice(0,4)===today().slice(0,4)?'':' '+v.slice(2,4)):F.type==='num'||F.type==='range'?fN(v,2):F.type==='wahl'?optn(F)[v]||'':F.type==='bool'?'yes':F.type==='ids'?String(v).split(' ').map(it).filter(Boolean).map(y=>y.t).join(', '):String(v)};
const zelle=(x,f)=>{const w=wertT(x,f);return h`<td><button type="button" class="tz${f==='e'&&late(x)?' late':''}" data-act="tab.z" data-id="${x.id}" data-w="${f}" data-k="tz${f}${x.id}"${dis()} aria-label="${tfeld(f).name}: ${w||'empty'}">${w||h`<i>·</i>`}</button></td>`};
act('tab.z',async b=>{const x=it(b.dataset.id),f=b.dataset.w,F=tfeld(f);if(!x||!F)return;
 if(F.type==='wahl')return wahlBlatt(x,f,F);
 const w=await P.form({title:F.name,text:x.t,fields:[{...F,id:f}],values:{[f]:x[f]||''}});if(w&&it(x.id))patch(x.id,{[f]:w[f]},'Saved')});
/* One tap on the new value is enough */
const wahlBlatt=(x,f,F)=>sheet({title:F.name,cls:'hn-blatt',html:h`<p class="mut mb">${x.t}</p><div class="hn-l">${[...(F.std===undefined&&!F.pflicht?[['','Not set']]:[]),...Object.entries(optn(F))].map(([k,t])=>h`<button type="button" data-act="tab.w" data-id="${x.id}" data-f="${f}" data-w="${k}"${String((f==='st'?eff(x):x[f])??'')===k?h` aria-current="true"`:''}>${t}</button>`)}</div>`});
act('tab.w',b=>{const{id,f,w}=b.dataset;b.closest('dialog').close();f==='st'?setSt(id,w):patch(id,{[f]:w},'Saved')});
act('board.weg',b=>{const x=it(b.dataset.id);if(x)wahlBlatt(x,'st',{...TF.st,name:'Move to'})});act('board.spalte',b=>{S.bs=b.dataset.w;keep();later()});
/* Very long tables come in pieces so that every change shows at once. Copying and CSV always take everything. */
let tz=250;act('tab.mehr',()=>{tz+=250;later()});
view({id:'tabelle',fn:'v-tabelle',gr:'plan',name:'Table',filter:true,html(){
 filter();const l=[],go=x=>{if(vis.has(x.id)){l.push(x);kids(x.id).forEach(go)}};kids('').forEach(go);
 const so=S.so,flat=so!=='plan',ec=extraCols(),sp=ec.filter(c=>S.sp.includes(c.id)),es=sp.find(c=>'x:'+c.id===so);
 if(so==='e')l.sort((a,b)=>(a.e||'9999').localeCompare(b.e||'9999'));if(so==='t')l.sort((a,b)=>a.t.localeCompare(b.t,'en'));if(so==='st')l.sort((a,b)=>Object.keys(ST).indexOf(eff(a))-Object.keys(ST).indexOf(eff(b)));if(so==='h')l.sort((a,b)=>b.h-a.h);if(so==='c')l.sort((a,b)=>b.c-a.c);
 if(es)l.sort((a,b)=>{const p=es.sort(a),q=es.sort(b);return typeof p==='number'||typeof q==='number'?(+q||0)-(+p||0):String(p||'\uffff').localeCompare(String(q||'\uffff'),'en')});
 const cell=(x,f,ty,v,ex='')=>h`<input class="f ${f==='t'?'tt':''}" data-f="${f}" data-id="${x.id}" data-k="${f}${x.id}" type="${ty}" value="${v}" ${ex}${dis()}>`;
 const th=(k,t)=>h`<th aria-sort="${so===k?(['h','c'].includes(k)?'descending':'ascending'):'none'}">${k?h`<button data-so="${k}">${t}${so===k?' ▾':''}</button>`:h`<button disabled>${t}</button>`}</th>`;
 const act=l.filter(x=>!parked(x)),H=P.sum(act,x=>x.h),C=P.sum(act,x=>x.c),mehr=l.length>tz?h`<p class="mt row"><button type="button" class="b" data-act="tab.mehr">Show ${Math.min(250,l.length-tz)} more</button><span class="mut">${tz} of ${l.length} entries</span></p>`:'';
 return h`<div id="ex"><button class="b" data-x="tsv">Copy for Excel</button><button class="b" data-x="imp"${dis()}>Paste from Excel</button><button class="b" data-x="csv">Download CSV file</button><button class="b" data-x="ics">Download dates for calendar</button>${ec.length?h`<button class="b" data-act="tab.spalten">Columns${sp.length?` (${sp.length} more)`:''}</button>`:''}${P.slots('tabelle-kopf',l)}</div>
 <div id="imp" hidden><label for="impt"><b>Paste the table here</b> <span class="mut">In Excel, copy the whole table including the header row. Rows with a known ID are changed, rows without an ID are added. Nothing is deleted.</span></label><textarea class="f" id="impt"></textarea><div class="seg" style="margin:0"><button class="b" data-x="chk">Check</button><button class="b pri" data-x="go" hidden>Apply</button><button class="b" data-x="noimp">Close</button><span id="impm" role="status"></span></div></div>
 ${l.length&&P.schmal()?h`<p class="mut tab-n">${P.pl(l.length,'entry','entries')}${H?`, ${fN(H)} h`:''}${C?`, ${P.fE(C)}`:''}</p><div class="scroll" data-scroll="tab"><table id="tab" class="eng"><thead><tr><th></th>${th('plan','What')}${th('e','Deadline')}${th('st','Status')}${th('h','Hours')}${th('c','Cost €')}${th('','Start')}${sp.map(c=>th('x:'+c.id,c.name))}${th('','Note')}</tr></thead><tbody>${l.slice(0,tz).map(x=>h`<tr class="t${flat?1:dep(x)}${done(x)?' done':''}" style="${col(x)}"><td class="sw"></td><th scope="row"><button type="button" class="ti" data-ed="${x.id}" data-id="${x.id}" data-k="tt${x.id}">${x.t}</button></th>${['e','st','h','c','s'].map(f=>zelle(x,f))}${sp.map(c=>c.feld?zelle(x,c.id):h`<td>${c.html(x)}</td>`)}${zelle(x,'n')}</tr>`)}</tbody></table></div>${mehr}`:l.length?h`<p class="mut mb">${P.pl(l.length,'entry','entries')}, ${fN(H)} estimated hours, ${P.fE(C)} cost (without parked)</p><div class="scroll" data-scroll="tab"><table id="tab" style="min-width:${1080+sp.length*110}px"><thead><tr><th></th>${th('plan','What')}${th('','Start')}${th('e','Deadline')}${th('st','Status')}${th('h','Hours')}${th('c','Cost €')}${sp.map(c=>th('x:'+c.id,c.name))}${th('','Note')}<th></th></tr></thead><tbody>${l.slice(0,tz).map(x=>h`<tr class="t${flat?1:dep(x)}" style="${col(x)}"><td class="sw"></td><td style="width:34%">${cell(x,'t','text',x.t,h`aria-label="What" maxlength="200"`)}</td><td>${cell(x,'s','date',x.s,h`aria-label="Start"`)}</td><td>${cell(x,'e','date',x.e,h`aria-label="Deadline"`)}</td><td><select class="f" data-f="st" data-id="${x.id}" data-k="st${x.id}" aria-label="Status"${dis()}>${Object.entries(ST).map(([k,t])=>h`<option value="${k}"${x.st===k?h` selected`:''}>${t}</option>`)}</select></td><td style="width:76px">${cell(x,'h','number',x.h||'',h`min="0" step="0.5" aria-label="Hours"`)}</td><td style="width:90px">${cell(x,'c','number',x.c||'',h`min="0" aria-label="Cost"`)}</td>${sp.map(c=>h`<td>${c.feld?fcell(x,c.feld):c.html(x)}</td>`)}<td style="width:22%">${cell(x,'n','text',x.n,h`aria-label="Note" maxlength="2000"`)}</td><td><button class="b" data-ed="${x.id}" aria-label="Open ${x.t}">Open</button></td></tr>`)}</tbody></table></div>${mehr}`:nothing()}`}});
act('tab.spalten',()=>{sheet({title:'Table columns',html:h`<p class="mut mb">Additional columns from the features you have turned on.</p>${extraCols().map(c=>h`<label class="chk"><input type="checkbox" value="${c.id}" data-chg="tab.sp"${S.sp.includes(c.id)?h` checked`:''}>${c.name}</label>`)}`})});
chg('tab.sp',e=>{S.sp=e.checked?[...S.sp,e.value]:S.sp.filter(i=>i!==e.value);keep();later()});

/* On the phone it starts with this month. What is behind and what is done folds up. */
const monateEng=({ms,all,lim,j1,j2})=>{const M=today().slice(0,7),zl=x=>h`<div class="r${done(x)?' done':''}" style="${col(x)}">${box(x)}<span class="pt"></span>${tit(x,'knapp')}<span class="due${late(x)?' late':''}">${fDk(x.e)}</span></div>`,
 mon=m=>{const l=all.filter(x=>x.e.startsWith(m)).sort((a,b)=>a.e.localeCompare(b.e)),f=l.filter(done),H=P.sum(l.filter(x=>!parked(x)),x=>x.h),ov=H>lim;
  return h`<section class="m"><div class="hd"><h3>${MON[+m.slice(5)-1]}${j1!==j2?' '+m.slice(0,4):''}</h3><span class="due${ov?' late':''}">${H?fN(H)+' of '+Math.round(lim)+' h':l.length?'':'nothing due'}</span></div>${H?h`<div class="ld${ov?' ov':''}"><i style="width:${Math.min(100,H/lim*100)}%"></i></div>`:''}${l.filter(x=>!done(x)).map(zl)}${f.length?h`<details data-auf="mo${m}"${P.auf('mo'+m)}><summary>${f.length} done</summary>${f.map(zl)}</details>`:''}</section>`},
 alt=ms.filter(m=>m<M),neu=ms.filter(m=>m>=M),la=all.filter(x=>alt.includes(x.e.slice(0,7))),of=la.filter(x=>!done(x)).length,nm=m=>MON[+m.slice(5)-1];
 return h`${P.slots('monate-kopf',ms)}<div id="mon">${alt.length?h`<details class="mo-alt" data-auf="mo-alt"${P.auf('mo-alt',!neu.length)}><summary><span>${alt.length>1?`${nm(alt[0])} to ${nm(alt.at(-1))}`:nm(alt[0])}</span>${of?h` <span class="due late">${of} open</span>`:la.length?h` <span class="mut">all done</span>`:''}</summary>${alt.map(mon)}</details>`:''}${neu.map(mon)}</div>`};
P.hook('hn-menue','',()=>S.v==='monate'&&P.rw?[{name:'Time for your goals',sub:`${fN(P.cap)} hours per week`,run:async()=>{const w=await P.form({title:'Time for your goals',text:'Only steps with an estimate count against it.',fields:[{id:'h',name:'Hours per week',type:'num',min:1,max:80,step:.5,pflicht:true}],values:{h:P.cap}});if(w)P.setCap(w.h)}}]:[]);
view({id:'monate',fn:'v-monate',gr:'plan',name:'Months',filter:true,html(){
 /* Without a selection, the current year. In November and December, the last quarter and the next year */
 filter();const T=today(),J=+T.slice(0,4),ende=T.slice(5)>='11',ab=J+(ende?'-10-01':'-01-01'),[v0]=ySpan(),[von,bis]=S.y?ySpan(S.y):[ab>v0?ab:v0,J+ende+'-12-31'],j1=von.slice(0,4),j2=bis.slice(0,4),ms=[];for(let m=von;m<=bis;m=addM(m,1))ms.push(m.slice(0,7));const cap=P.cap,lim=cap*52/12;
 const all=[...vis].map(it).filter(x=>x&&x.p&&x.e&&!kids(x.id).length&&(S.p||!parked(x)));
 if(P.schmal())return P.items().length?monateEng({ms,all,lim,j1,j2}):nothing();
 return h`<div class="cap"><h2>${j1===j2?j1:`${j1} and ${j2}`}</h2><label class="row">Time for your goals <input class="f" id="cap" data-k="cap" type="number" min="1" max="80" step="0.5" value="${cap}"${dis()}> hours per week</label><span class="mut">The starting value is 10 hours, change it here. Only steps with an estimate count.</span></div>${P.slots('monate-kopf',ms)}<div id="mon">${ms.map(m=>{
  const l=all.filter(x=>x.e.startsWith(m)).sort((a,b)=>a.e.localeCompare(b.e)),H=P.sum(l.filter(x=>!parked(x)),x=>x.h),ov=H>lim;
  return h`<section class="m"><div class="hd"><h3>${MON[+m.slice(5)-1]}${j1!==j2&&(m===ms[0]||m.endsWith('-01'))?' '+m.slice(0,4):''}</h3><span class="due${ov?' late':''}">${H?fN(H)+' of '+Math.round(lim)+' h':''}</span></div>${H?h`<div class="ld${ov?' ov':''}"><i style="width:${Math.min(100,H/lim*100)}%"></i></div>`:''}${l.length?l.map(x=>h`<div class="r${done(x)?' done':''}" style="${col(x)}">${box(x)}<span class="pt" data-tip="${AREA[area(x)]}"></span>${tit(x,'knapp')}<span class="due${late(x)?' late':''}">${fDk(x.e)}</span></div>`):h`<p class="mut">Nothing due</p>`}</section>`})}</div>`}});

view({id:'board',fn:'v-board',gr:'plan',name:'Board',filter:true,html(){
 filter(true);if(!P.items().length)return nothing();const l=[...vis].map(it).filter(x=>S.lv==='s'?x.p&&!kids(x.id).length:dep(x)===+S.lv).sort((a,b)=>(a.e||'9999').localeCompare(b.e||'9999'));
 /* On the phone one column at a time. The tabs with the numbers are also where a held card can be dropped. */
 if(P.schmal()){const b=ST[S.bs]?S.bs:'offen',L=k=>l.filter(x=>eff(x)===k),c=L(b);return h`<div class="seg brett-l" role="group" aria-label="Level">${[['0','Goals'],['1','Stages'],['s','Steps']].map(([k,t])=>h`<button class="b" data-lv="${k}" aria-pressed="${S.lv===k}">${t}</button>`)}</div><div class="brett-t" role="group" aria-label="Status">${Object.entries(ST).map(([k,t])=>h`<button type="button" data-act="board.spalte" data-w="${k}" data-ablage="board" aria-pressed="${k===b}"><b>${L(k).length}</b>${t}</button>`)}</div>
  ${c.length?c.map(x=>h`<article class="cd eng" data-zieh="board" data-id="${x.id}" style="${col(x)}"><div class="rt">${x.p?h`<div class="of">${P.brk(root(x).t)}</div>`:''}${tit(x,'board')}<div>${due(x)}</div></div><button type="button" class="brett-w" data-act="board.weg" data-id="${x.id}" data-k="bw${x.id}"${dis()} aria-label="Move ${x.t} to another status"></button></article>`):h`<p class="mut mt">Nothing here.</p>`}`}
 return h`<div class="seg" role="group" aria-label="Level">${[['0','Goals'],['1','Stages'],['s','Steps']].map(([k,t])=>h`<button class="b" data-lv="${k}" aria-pressed="${S.lv===k}">${t}</button>`)}</div><div id="brett" data-scroll="board">${Object.entries(ST).map(([k,t])=>{const c=l.filter(x=>eff(x)===k);return h`<section class="col" data-ablage="board" data-w="${k}"><h2><span>${t}</span><span>${c.length}</span></h2>${c.map(x=>h`<article class="cd" data-zieh="board" data-id="${x.id}" style="${col(x)}">${x.p?h`<div class="of">${P.brk(root(x).t)}</div>`:''}${tit(x,'board')}<div>${due(x)}</div><select class="f" data-f="st" data-id="${x.id}" data-k="bs${x.id}" aria-label="Status of ${x.t}"${dis()}>${Object.entries(ST).map(([a,b])=>h`<option value="${a}"${eff(x)===a?h` selected`:''}>${b}</option>`)}</select></article>`)}</section>`})}</div>`}});

/* ==================== Drawing ==================== */
const NAVS=()=>Object.values(P.NAV).map(n=>({...n,l:P.views(n.id)})).filter(n=>n.l.length);
const groupOf=v=>P.VIEW[v]?.gr;
/* Does the view still exist? Otherwise the next one that is turned on */
const gueltig=v=>{const V=P.VIEW[v];return V&&(!V.fn||on(V.fn))};
const start0=()=>{const n=NAVS();return n[0]?.l[0]||'ziele'};
/* Focus and unsaved input survive a redraw */
let zuletzt='';
function fokus(){
 return P.fokus(document.activeElement?.closest('#tabs,#sub,#fx,#leiste,#view,#next,#schwebend'))}
/* The choice of years follows the plan */
function jahrWahl(){const f=$('#fy');ySpan();const l=YRS.join();if(f.dataset.j!==l){f.dataset.j=l;set(f,h`<option value="">All years</option>${YRS.map(y=>h`<option>${y}</option>`)}`)}if(S.y&&P.loaded&&!YRS.includes(S.y))S.y='';f.value=S.y}
function draw(){
 if(!gueltig(S.v))S.v=start0();jahrWahl();
 const ae=document.activeElement,box=$('#view'),inV=box.contains(ae),V=P.VIEW[S.v];
 if(inV&&zuletzt===S.v&&(ae.matches('.add input,#impt,textarea')&&ae.value&&ae.value!==ae.defaultValue||ae.matches('input.f')&&ae.value!==ae.defaultValue)){ae.addEventListener('blur',later,{once:true});head();return}
 if($('#imp')&&!$('#imp').hidden&&S.v==='tabelle'){head();return}
 const zurueck=fokus(),sc=$$('[data-scroll]').map(e=>[e.dataset.scroll,e.scrollLeft,e.scrollTop]);
 let html;try{html=V.html()}catch(e){console.error('View '+S.v+':',e);html=P.empty('This view could not be drawn. Your data is not affected.')}
 set(box,html);box.dataset.v=S.v;head();
 if(zuletzt===S.v)for(const[n,x,y]of sc){const e=$(`[data-scroll="${CSS.escape(n)}"]`);if(e){e.scrollLeft=x;e.scrollTop=y}}
 try{V.after?.(box,zuletzt!==S.v)}catch(e){console.error('View '+S.v+':',e)}
 zurueck();
 if(zuletzt!==S.v){zuletzt=S.v;const t=$('#sub [aria-pressed=true]');if(t){const u=$('#sub');u.scrollLeft=t.offsetLeft-u.offsetLeft-40}
  /* On the phone the selected section stays fully visible */
  const b=$('#tabs [aria-pressed=true]');if(b){const u=$('#tabs'),l=b.offsetLeft-u.offsetLeft-40,r=l+b.offsetWidth+80-u.clientWidth;u.scrollLeft=Math.min(l,Math.max(r,u.scrollLeft))}}
 P.emit('draw')}
P.onDraw(draw);
/* Number on the tab: P.hook('zahl:minmax','funktion',()=>3) */
const zahlen=i=>{const n=P.sum(P.hooks('zahl:'+i),f=>f());return n?h` <span class="nz">${n>99?'99+':n}</span>`:''};
function head(){
 const n=NAVS(),g=groupOf(S.v);
 set($('#tabs'),n.map(z=>h`<button data-nav="${z.id}" aria-pressed="${z.id===g}">${z.name}${zahlen(z.id)}</button>`).concat(P.slots('tabs')));
 const l=g?P.views(g):[];$('#sub').hidden=l.length<2;
 set($('#sub'),l.length<2?'':l.map(i=>h`<button data-v="${i}" aria-pressed="${i===S.v}">${P.VIEW[i].name}</button>`));
 if(S.v==='funktionen'&&!S.opt){S.opt=1;keep()}$('#opt').classList.toggle('neu',!S.opt&&!P.rec('o/fn'));$('#opt').setAttribute('aria-pressed',S.v==='funktionen');const leer=P.loaded&&!P.items().length;$('#filter').hidden=leer||!P.VIEW[S.v]?.filter;$('.queue').hidden=leer;
 const fx=P.aktiv(P.FILTER).filter(f=>f.html);set($('#fx'),fx.map(f=>f.html()));
 const L=P.steps(),d=L.filter(x=>x.st==='fertig').length,lt=L.filter(late).length;
 if(P.loaded){set($('#sum'),L.length?h`${d} of ${L.length} steps done${lt?`, ${lt} overdue`:''}.<span class="lg"> Big goals, stages and small steps in one place.</span>`:'Your plan of goals, stages and small steps will grow here.');
  /* On the phone “Today” already shows the same */
  $('.nx').classList.toggle('ph',on('heute'));
  $('#nxh').textContent=P.s.naechsteName();
  const nx=P.s.naechste().slice(0,3);set($('#next'),nx.length?nx.map(x=>h`<li>${box(x)}<button data-ed="${x.id}">${x.t}</button><span class="due${late(x)?' late':''}">${x.e===today()?'today':fD(x.e)}</span></li>`):h`<li>No open dates.</li>`)}
 const le=P.slots('leiste').filter(Boolean);set($('#leiste'),le);$('#leiste').hidden=!le.length;
 const fu=P.slots('schwebend');set($('#schwebend'),fu);
 status()}
const SY={lokal:'only here',sendet:'saving',ok:'saved',offline:'offline',fehler:'Error'},SYL={lokal:'Only on this device',sendet:'Saving',ok:'Saved',offline:'Offline, will sync later',fehler:'Not synced'};
function status(){const s=$('#sync');s.textContent=SY[Store.mode];s.dataset.m=Store.mode;$('#mem').dataset.tip=SYL[Store.mode];const z=$('#hn-sync');z.dataset.m=Store.mode;z.setAttribute('aria-label','Storage: '+SYL[Store.mode]);$('#undo').disabled=!P.undo.length;const f=Store.mode==='fehler';$('#bant').textContent=f?Store.msg:'';$('#ban').hidden=!f||!Store.msg;}

/* ==================== Editing an entry ==================== */
const F=['t','p','b','s','e','st','h','c','n'];let edId=null,xf=[],edAlt={};
const sektionen=x=>{const m=new Map();for(const f of Object.values(FELD))if((!f.fn||on(f.fn))&&!f.versteckt&&(!f.nur||f.nur(x)))m.set(f.sec,[...(m.get(f.sec)||[]),f]);return m};
/* Up to six actions are visible, more than that fold together */
const aktBox=x=>{const l=P.aktionen(x),b=h`<div class="row">${l.map(a=>h`<button type="button" class="b klein" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`)}</div>`;return l.length>6?h`<details class="sek" data-auf="ed-akt"${P.auf('ed-akt')}><summary>Actions <span class="mut">${l.length}</span></summary>${b}</details>`:l.length?b:''};
/* The area picker of the form, with what other modules add at its end (js/areas.js: a new area) */
const bereichWahl=b=>set($('#e-b'),h`${P.bOpt(b)}${P.slots('bereich-wahl')}`);
function openEd(id,pid='',vals){
 const x=id&&it(id);if(id&&!x)return;edId=id||null;const bad=new Set(x?[x.id,...desc(x).map(d=>d.id)]:[]);
 set($('#e-p'),h`<option value="">Nothing, it is a goal</option>${kids('').flatMap(g=>[g,...kids(g.id)]).filter(o=>!bad.has(o.id)).map(o=>h`<option value="${o.id}">${o.p?'\u2003':''}${o.t}</option>`)}`);
 const v=vals?{t:'',p:pid,b:S.a||P.auffang(),s:'',e:'',st:'offen',h:'',c:'',n:'',...vals}:x?{...x,h:x.h||'',c:x.c||''}:{t:'',p:pid,b:S.a||P.auffang(),s:'',e:'',st:'offen',h:'',c:'',n:''};
 bereichWahl(v.b);for(const f of F)$('#e-'+f).value=v[f]??'';if(!$('#e-b').value)$('#e-b').value=P.auffang();
 const y=x||{id:'',p:pid,...v};xf=[];
 set($('#e-mehr'),[...sektionen(y)].map(([sec,l])=>{xf.push(...l);const n=l.filter(f=>y[f.id]).length;return h`<details class="sek" data-auf="ed-${sec}"${P.auf('ed-'+sec)}><summary>${sec}${n?h` <span class="mut">${n} filled in</span>`:''}</summary><div class="gitter">${l.map(f=>input(f,y[f.id],{id:'x-'+f.id,dis:!P.rw}))}</div></details>`}));
 for(const w of $$('#e-mehr .ids'))w.dataset.ohne=x?[x.id,...anc(x).map(a=>a.id),...desc(x).map(a=>a.id)].join(' '):'';
 set($('#e-info2'),x?h`${P.rw?aktBox(x):''}${P.slots('dialog',x)}`:'');
 $('#edh').textContent=x?(P.rw?'Edit':'View'):pid?'New sub-item':'New entry';
 $('#e-sh').value=1;$('#e-info').textContent=x?[AREA[area(x)],x.d&&'Done on '+fD(x.d),x.e0&&'Originally due '+fD(x.e0),x.q==='vorschlag'&&'Proposal from an AI, check it before you rely on it'].filter(Boolean).join('. '):'';
 $('#shift').hidden=$('#e-del').hidden=!x||!P.rw;$('#e-sub').hidden=!x||!P.rw||dep(x)>1;$('#e-del').textContent='Delete';$('#e-del').dataset.a='';$('#lb').hidden=!!$('#e-p').value;
 for(const e of $('#edf').elements)if(e.id!=='e-x')e.disabled=!P.rw;
 /* Otherwise the keyboard would open on the phone as soon as you only look at an entry */
 const nurAn=!!x&&innerWidth<700;$('#edh').toggleAttribute('autofocus',nurAn);$('#e-t').toggleAttribute('autofocus',!nurAn);
 edAlt=formular();if(!$('#ed').open)$('#ed').showModal();$('#edf').scrollTop=0}
P.openEd=openEd;
/* Empty plan: the short way to the first goal (start.js), otherwise the full form */
P.erstes=()=>P.items().length||!P.mod.start?.ziel?openEd(null):P.mod.start.ziel();P.act('erstes',()=>P.erstes());
/* Actions: in the entry, by right click or long press on a title */
act('aktion',b=>{const x=it(b.dataset.id),a=x&&P.aktionen(x).find(a=>a.id===b.dataset.w);b.closest('dialog')?.close();a?.run(x)});
document.addEventListener('contextmenu',e=>{const b=e.target.closest?.('[data-ed]'),x=b&&it(b.dataset.ed);if(!x||!P.rw||b.matches('.b'))return;const l=P.aktionen(x);if(!l.length)return;e.preventDefault();
 sheet({title:x.t,cls:'menue',html:h`${[...l,{id:'',name:'Edit'}].map(a=>a.id?h`<button type="button" class="mz" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`:h`<button type="button" class="mz" data-act="aktion.ed" data-id="${x.id}">${a.name}</button>`)}`})});
act('aktion.ed',b=>{const id=b.dataset.id;b.closest('dialog').close();openEd(id)});
$('#e-p').onchange=e=>$('#lb').hidden=!!e.target.value;
$('#e-x').onclick=()=>$('#ed').close();
/* If an invalid field sits in a folded section, the section opens, otherwise “Save” would stay silent */
document.addEventListener('invalid',e=>{for(let d=e.target.closest?.('details');d;d=d.parentElement?.closest('details'))d.open=true},true);
const formular=()=>{
 const g=f=>$('#e-'+f).value,p={t:g('t').trim(),p:g('p'),b:g('p')?'':g('b'),s:okD(g('s')),e:okD(g('e')),st:g('st'),h:num(g('h')),c:num(g('c')),n:g('n').trim()};
 for(const f of xf){const i=$('#x-'+f.id);if(i)p[f.id]=f.type==='bool'?+i.checked:rein(f,i.value)}return p};
$('#edf').onsubmit=ev=>{
 ev.preventDefault();const p=formular(),info=t=>{$('#e-info').textContent=t;$('#e-info').scrollIntoView({block:'center'})};if(!p.t)return;
 /* Another device can delete the entry while it is open here. What was typed must not disappear then. */
 if(edId&&!it(edId)){edId=null;$('#edh').textContent='New entry';$('#shift').hidden=$('#e-del').hidden=$('#e-sub').hidden=true;set($('#e-info2'),'');return info('This entry has been deleted in the meantime. “Save” creates it again, “Cancel” leaves it out.')}
 if(!edId&&p.p&&!it(p.p)){p.p='';p.b=$('#e-b').value}
 if(p.s&&p.e&&p.s>p.e)return info('The start is after the deadline. Please change one of the dates.');
 const fehler=P.hooks('pruefen').map(f=>f({id:edId||'',...p})).find(Boolean);if(fehler)return info(fehler);
 /* Only what was changed here. Otherwise an open window would overwrite what has come from another device in the meantime. */
 if(edId)patch(edId,Object.fromEntries(Object.entries(p).filter(([k,v])=>v!==edAlt[k])),'Saved');else{if(p.p)S.open[p.p]=1;const o=it(p.p);if(o?.p)S.open[o.p]=1;save([neu(p)],'Created')}
 $('#ed').close()};
$('#e-sub').onclick=()=>{const id=edId;$('#ed').close();openEd(null,id)};
$('#e-del').onclick=e=>{const x=it(edId);if(!x)return $('#ed').close();const d=desc(x);if(!e.target.dataset.a){e.target.dataset.a=1;e.target.textContent=d.length?`Delete with ${P.pl(d.length,'sub-item','sub-items')}?`:'Really delete?';return}$('#ed').close();save([x,...d].map(y=>[y.id,null]),'Deleted')};
$('#e-sh').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#e-shb').click()}};
$('#e-shb').onclick=()=>{const n=Math.max(-120,Math.min(120,Math.trunc(+$('#e-sh').value||0))),x=it(edId);if(!n||!x)return;$('#ed').close();save([x,...desc(x)].filter(y=>!done(y)&&(y.s||y.e)).map(y=>[y.id,{...y,s:addM(y.s,n),e:addM(y.e,n)}]),`Moved by ${n} month${Math.abs(n)===1?'':'s'}`)};

/* ==================== Exchange with Excel and calendar ==================== */
const HD=['ID','Belongs to','Level','Area','What','Start','Deadline','Status','Hours','Cost','Note'];
/* Headers and values of tables from the German version are still accepted when pasting */
const HDE={'Belongs to':'gehört zu',Level:'ebene',Area:'bereich',What:'was',Start:'beginn',Deadline:'bis',Hours:'stunden',Cost:'kosten',Note:'notiz'},
 XDE={tg:'schlagworte',cl:'checkliste',pd:'eingeplant',pt:'uhrzeit',en:'energie',rc:'wiederholen',rn:'abstand',rb:'wiederholen bis',ra:'ab erledigung',ww:'wartet auf',wd:'nachfassen am',w:'gewicht',nu:'nutzen',dr:'dringlichkeit',ri:'risiko oder chance',si:'sicherheit %',fr:'freude',mu:'pflicht',wy:'warum',zv:'zuversicht',ei:'einsatz',wn:'wenn-dann',pi:'prüfen alle wochen',pl:'zuletzt geprüft',dp:'vorgänger',fix:'fester termin',h1:'stunden bester fall',h2:'stunden schlechtester fall'},
 WDE={'läuft':'laeuft','abschlüsse':'studium',sichtbarkeit:'sicht','eigene projekte':'projekt','täglich':'tag','montag bis freitag':'werktag','wöchentlich':'woche',monatlich:'monat','jährlich':'jahr',niedrig:'1',mittel:'2',hoch:'3'};
/* Excel reads numbers and separators the way its language writes them. The language of the browser is the best guess for that. */
const KOMMA=Programm.komma??(1.5).toLocaleString()[1]===',',SEP=KOMMA?';':',',zahl=n=>n?(KOMMA?String(n).replace('.',','):String(n)):'';
const xlF=()=>Object.values(FELD).filter(f=>f.xl&&(!f.fn||on(f.fn)));
const optOf=f=>typeof f.options==='function'?f.options():f.options||{};
function rows(){
 const l=[],go=x=>{l.push(x);kids(x.id).forEach(go)};kids('').forEach(go);const fs=xlF();
 const zelle=(f,v)=>v==null||v===''?'':f.type==='num'||f.type==='range'?zahl(v):f.type==='wahl'?optOf(f)[v]||'':f.type==='bool'?(v?'yes':''):String(v);
 return[[...HD,...fs.map(f=>f.xl)],...l.map(x=>[x.id,x.p,['Goal','Stage','Step'][dep(x)],AREA[area(x)],x.t,x.s,x.e,ST[x.st],zahl(x.h),zahl(x.c),x.n,...fs.map(f=>zelle(f,x[f.id]))])]}
/* Cells that Excel would read as a formula get an apostrophe */
const safe=s=>/^[=+@\t\r-]/.test(s)?"'"+s:s,quote=(s,sep)=>{s=safe(String(s));return s.includes(sep)||/["\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function parse(t){t=t.replace(/^\uFEFF/,'');const f=t.split('\n')[0],sep=f.includes('\t')?'\t':f.includes(';')?';':',',R=[[]];let c='',Q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(Q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else Q=false}else c+=ch}else if(ch==='"'&&c==='')Q=true;else if(ch===sep){R[R.length-1].push(c);c=''}else if(ch==='\n'){R[R.length-1].push(c);c='';R.push([])}else if(ch!=='\r')c+=ch}R[R.length-1].push(c);return R.filter(r=>r.some(v=>v.trim()))}
P.csv={quote,parse,sep:SEP,zahl};
const MO=['jan','feb','mar mär mrz','apr','may mai','jun','jul','aug','sep','oct okt','nov','dec dez'].map(z=>z.split(' '));
function readImp(){
 const R=parse($('#impt').value),kopf=(R.shift()||[]).map(v=>v.trim().toLowerCase()),fs=Object.values(FELD).filter(f=>f.xl),alt=kopf.includes('was')&&!kopf.includes('what'),ix=Object.fromEntries([...HD.map(k=>[k,HDE[k]]),...fs.map(f=>[f.xl,XDE[f.id]])].map(([k,d])=>[k,kopf.indexOf(alt&&d||k.toLowerCase())])),err=[],si=FELD.si?.xl;if(si&&ix[si]<0)ix[si]=kopf.indexOf('confidence %');if(ix.What<0)return{err:['The header row with the “What” column is missing.'],ops:[]};
 const dt=(v,n)=>{v=v.trim();if(!v)return'';const m=v.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/)||v.match(/^(\d{1,2})\.?[\s-]+([a-zä]{3})[a-z]*\.?[\s-]+(\d{4})/i),mo=m&&(+m[2]||MO.findIndex(z=>z.includes(m[2].toLowerCase()))+1);const o=m?`${m[3]}-${p2(mo)}-${p2(m[1])}`:v.slice(0,10);if(!okD(o)){err.push(`Row ${n}: cannot read the date “${v}”`);return null}return o};
 const wahl=(o,v)=>{v=v.trim().toLowerCase();return Object.keys(o).find(k=>o[k].toLowerCase()===v||k===v)??(Object.hasOwn(WDE,v)&&Object.hasOwn(o,WDE[v])?WDE[v]:undefined)};
 const ops=[];let nw=0,ch=0,ord=P.nextOrd();const ids=new Set([...P.items().map(x=>x.id),...R.map(r=>(r[ix.ID]||'').trim()).filter(Boolean)]);
 /* 1.234 and 1,234: which sign is the decimal point depends on the language of the table */
 const dez=alt||KOMMA?',':'.',raw=n=>{const m=/^(\d{1,3})([.,])(\d{3})$/.exec(n.trim());return num(!m?n:m[2]===dez||m[1]==='0'?m[1]+'.'+m[3]+'0':m[1]+m[3])};
 R.forEach((r,i)=>{const n=i+2,g=k=>ix[k]<0?null:(r[ix[k]]??'').replace(/^'(?=[=+@-])/,'');let id=(g('ID')||'').trim();if(id&&!/^[A-Za-z0-9_-]{1,80}$/.test(id)){err.push(`Row ${n}: ID “${id}” is not valid`);return}
  const o=it(id),p={};if(!(g('What')||'').trim())return;p.t=g('What').trim();if(g('Belongs to')!=null){p.p=g('Belongs to').trim();if(p.p&&(!ids.has(p.p)||p.p===id)){err.push(`Row ${n}: “Belongs to” does not name a known ID`);return}}
  if(g('Start')!=null){p.s=dt(g('Start'),n);if(p.s===null)return}if(g('Deadline')!=null){p.e=dt(g('Deadline'),n);if(p.e===null)return}
  if(g('Status')){p.st=wahl(ST,g('Status'));if(!p.st){err.push(`Row ${n}: unknown status “${g('Status')}”`);return}}if(g('Hours')!=null)p.h=raw(g('Hours'));if(g('Cost')!=null)p.c=raw(g('Cost'));if(g('Note')!=null)p.n=g('Note').trim();
  for(const f of fs){const w=g(f.xl);if(w==null)continue;const v=w.trim();if(!v){p[f.id]='';continue}const z=f.type==='num'||f.type==='range'?raw(v):f.type==='date'?dt(v,n):f.type==='wahl'?wahl(optOf(f),v):f.type==='bool'?+/^(yes|ja|x|1|true|wahr)$/i.test(v):v;if(z===null)return;if(z===undefined){err.push(`Row ${n}: “${v}” does not fit ${f.xl}`);return}p[f.id]=rein(f,z)}
  const b=wahl(AREA,g('Area')||'');if(!(p.p??o?.p)){p.b=b||o?.b||P.auffang()}
  if(o){const z=P.norm(id,{...o,...p});if(JSON.stringify(z)!==JSON.stringify(o)){ch++;ops.push([id,z])}}else{id=id||P.uid()+i;nw++;ops.push([id,P.norm(id,{...p,q:'eigen',ord:ord+=10})])}});
 const up=Object.fromEntries(ops),PA=i=>(up[i]||it(i))?.p;for(const[id]of ops){let y=PA(id),c=0;while(y&&c++<9){if(y===id)c=99;y=PA(y)}if(c>2){err.push(`“${up[id].t}”: ${c>9?'belongs to itself':'more than three levels'}`)}}
 return{ops,err,nw,ch}}
const E=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
const fold=s=>{const o=[];let c='',n=0;for(const ch of s){const b=new TextEncoder().encode(ch).length;if(n+b>73){o.push(c);c=' ';n=1}c+=ch;n+=b}o.push(c);return o.join('\r\n')};
function ics(){const l=P.open().filter(x=>x.e>=today()),st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ChronOS Kairos//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:ChronOS Kairos',...l.flatMap(x=>['BEGIN:VEVENT','UID:'+P.idText(x.id)+'@planer','DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+x.e.replace(/-/g,''),'DTEND;VALUE=DATE:'+P.addD(x.e,1).replace(/-/g,''),'SUMMARY:'+E(x.t),'DESCRIPTION:'+E(root(x).t+(x.n?'\n'+x.n:'')),'TRANSP:TRANSPARENT',...P.hooks('ics').flatMap(f=>f(x)||[]),'END:VEVENT']),...P.hooks('ics-ende').flatMap(f=>f(st)||[]),'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
P.ics={E,fold,datei:ics};
let imp=null;const X={
 tsv(){navigator.clipboard.writeText(rows().map(r=>r.map(c=>quote(c,'\t')).join('\t')).join('\n')).then(()=>toast('Copied. Paste it into cell A1 in Excel.'),()=>toast('The browser refused to copy.'))},
 csv(){P.dl('chronos-kairos.csv','\uFEFF'+rows().map(r=>r.map(c=>quote(c,SEP)).join(SEP)).join('\r\n'))},
 ics(){P.dl('chronos-kairos.ics',ics())},
 imp(){$('#imp').hidden=false;$('#impt').focus()},
 noimp(){$('#imp').hidden=true;$('#impt').value='';imp=null;draw()},
 chk(){imp=readImp();$('[data-x=go]').hidden=!!imp.err.length||!imp.ops.length;$('#impm').textContent=imp.err.length?imp.err.slice(0,3).join('. ')+(imp.err.length>3?` and ${imp.err.length-3} more`:''):imp.ops.length?`${imp.ch} changed, ${imp.nw} new`:'No changes found.'},
 go(){if(!imp)return;$('#imp').hidden=true;$('#impt').value='';const o=imp.ops;imp=null;save(o,`${P.pl(o.length,'entry','entries')} imported`)}};
P.export=X;

/* ==================== Events ==================== */
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.nav){const l=P.views(d.nav);location.hash=l.includes(S.gr[d.nav])?S.gr[d.nav]:l[0]}
 else if(d.v)location.hash=d.v;else if(d.ed)openEd(d.ed);
 else if(d.tg){S.open[d.tg]?delete S.open[d.tg]:S.open[d.tg]=1;keep();draw()}
 else if(d.all){S.open={};if(d.all==='1')for(const id of vis)S.open[id]=1;keep();draw()}
 else if(d.so){S.so=d.so;keep();draw()}else if(d.lv){S.lv=d.lv;keep();draw()}else if(d.x)X[d.x]?.()});
document.addEventListener('input',e=>{if(e.target.id==='impt'){imp=null;$('[data-x=go]').hidden=true;$('#impm').textContent=''}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(d.ck)patch(d.ck,{st:t.checked?'fertig':'offen'},t.checked?'Done':'Open again');
 else if(d.f&&d.id){const f=FELD[d.f];let v=f?(f.type==='bool'?+t.checked:rein(f,t.value)):t.value;if(d.f==='h'||d.f==='c')v=num(v);if(d.f==='t'&&!v.trim()){t.value=it(d.id).t;return}t.defaultValue=t.value;d.f==='st'?setSt(d.id,v):patch(d.id,{[d.f]:v},'Saved')}
 else if(t.id==='cap'){t.defaultValue=t.value;P.setCap(t.value)}});
function setSt(id,v){
 const x=it(id);if(!x||eff(x)===v&&x.st===v)return;const k=desc(x);
 if(v==='fertig'&&k.length){save([x,...k].filter(y=>y.st!=='geparkt'||y===x).map(y=>[y.id,{...y,st:'fertig'}]),`Done, with ${P.pl(k.length,'sub-item','sub-items')}`);return}
 if(v!=='geparkt'&&parked(x)&&x.st!=='geparkt'){toast('The goal above it is parked. Change its status first.');later();return}
 if(v!=='fertig'&&v!=='geparkt'&&done(x)&&k.length){toast('All sub-items are done. Open one of them again.');later();return}
 patch(id,{st:v},'Status: '+ST[v]);later()}
P.setSt=setSt;
document.addEventListener('submit',e=>{const p=e.target.dataset.add;if(!p)return;e.preventDefault();const i=$('input',e.target),t=i.value.trim();if(!t)return;i.value='';save([neu({p,t})],`Created. ${P.grob?'Tap':'Click'} it to set a date.`)});
P.drop('board',(id,st)=>setSt(id,st));
const tippt=e=>e.target.matches?.('input:not([type=checkbox]):not([type=range]):not([type=radio]),textarea,select')||!!$('dialog[open]');
document.addEventListener('keydown',e=>{
 const strg=e.ctrlKey||e.metaKey;
 if(strg&&!tippt(e)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?P.doRedo():P.doUndo();return}
 if(strg&&!tippt(e)&&e.key.toLowerCase()==='y'){e.preventDefault();P.doRedo();return}
 for(const z of P.aktiv(P.KEY)){const[m,k]=z.k.includes('+')&&z.k.length>1?z.k.split('+'):['',z.k];
  if(m==='Ctrl'||m==='Strg'?strg&&!e.altKey&&e.key.toLowerCase()===k.toLowerCase():!m&&!strg&&!e.altKey&&!tippt(e)&&e.key===k){e.preventDefault();z.run(e);return}}});
$('#undo').onclick=P.doUndo;$('#toast button').onclick=()=>{$('#toast').hidden=true;P.doUndo()};$('#new').onclick=()=>{const f=P.hooks('neu')[0];f?f():openEd(null)};
$('#opt').onclick=()=>{location.hash=S.v==='funktionen'?(gueltig(S.vor)?S.vor:start0()):'funktionen'};
$('#q').oninput=e=>{S.q=e.target.value;later()};$('#fa').onchange=e=>{S.a=e.target.value;keep();draw()};$('#fy').onchange=e=>{S.y=e.target.value;keep();draw()};$('#fp').onchange=e=>{S.p=e.target.checked;keep();draw()};
/* P.go('ziele') switches the view */
P.go=v=>{if(location.hash.slice(1)!==v)location.hash=v;else if(S.v===v)draw();else route()};
/* #neu comes from the “New entry” shortcut of the installed app */
const neuPerLink=()=>{history.replaceState(null,'','#'+S.v);if(!Store.inProbe&&!$('dialog[open]'))$('#new').click()};
const route=()=>{const v=location.hash.slice(1)||'schlachtfeld';if(v==='neu')return neuPerLink();if(!P.VIEW[v]||v===S.v&&zuletzt===v)return;if(!gueltig(v)){const f=P.VIEW[v].fn;history.replaceState(null,'','#'+S.v);P.ask({title:P.VIEW[v].name,text:`“${P.FN[f].name}” is turned off. Do you want to turn it on?`,ok:'Turn on'}).then(ja=>{if(ja){P.schalte([f],true);P.go(v)}});return}
 if(S.v!=='funktionen')S.vor=S.v;S.v=v;const g=groupOf(v);if(g)S.gr[g]=v;keep();draw();const o=$('#oben');if(scrollY>o.offsetTop)scrollTo(0,o.offsetTop)};
addEventListener('hashchange',route);
let rz,bw=innerWidth;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==bw){bw=innerWidth;draw()}},200)});

/* Heights of the fixed bars: --ob at the top on a computer, --unten on the phone */
const mass=()=>{const m=matchMedia('(max-width:760px)').matches,l=$('#leiste'),R=document.documentElement.style;R.setProperty('--ob',m?'0px':$('#oben').offsetHeight+'px');R.setProperty('--unten',m&&!l.hidden?l.offsetHeight+'px':'0px')};
const ro=new ResizeObserver(mass);ro.observe($('#oben'));ro.observe($('#leiste'));

/* Take over a whole state (backup or earlier version), with undo. Version 1 only knows entries, so everything else stays. */
P.restore=(d,was)=>{
 const ops=[];for(const id in d.items){const x=P.norm(id,d.items[id]),o=it(id);if(!o||JSON.stringify({...x,u:0})!==JSON.stringify({...o,u:0}))ops.push([id,x])}for(const x of P.items())if(!d.items[x.id])ops.push([x.id,null]);
 if(d.v!==1){for(const k in d.x)if(k.includes('/')&&JSON.stringify(d.x[k])!==JSON.stringify(P.rec(k)))ops.push([k,d.x[k]]);for(const r of P.recs(''))if(!d.x[r.key])ops.push([r.key,null])}
 if(d.cap!==P.cap)P.setCap(d.cap);if(!ops.length)return 0;save(ops,was,{raw:true,zeit:true});return ops.length};

/* ==================== Start ==================== */
/* Filled again when areas are added, renamed or removed. A filter on an area that is gone is dropped, but only when the plan is there: before that nobody knows the own areas. */
const bereichFilter=()=>{if(P.loaded&&S.a&&!Object.hasOwn(AREA,S.a)){S.a='';keep()}const e=$('#fa');set(e,h`<option value="">All areas</option>${Object.entries(AREA).map(([k,t])=>h`<option value="${k}">${t}</option>`)}`);e.value=S.a};
P.hook('bereiche','',bereichFilter);
P.start=()=>{
 const hv=location.hash.slice(1);
 bereichWahl();bereichFilter();
set($('#e-st'),Object.entries(ST).map(([k,t])=>h`<option value="${k}">${t}</option>`));
 $('#q').value=S.q;$('#fa').value=S.a;$('#fp').checked=S.p;
 P.rw=true;$('#new').disabled=false;P.take(Store.data);bereichFilter();
 if(gueltig(hv))S.v=hv;else if(!gueltig(S.v)||!on('startseite'))S.v='schlachtfeld';
 Store.sub(d=>{if(d){P.take(d);later()}status()});P.emit('start');draw();
 if(Store.cred)Store.sync();else if(!P.items().length&&!P.mod.geraete.wartet&&hv!=='neu')(P.mod.start?.los||P.speicher)();
 if(hv==='neu')neuPerLink()};
addEventListener('DOMContentLoaded',P.start);
}
