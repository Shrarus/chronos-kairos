'use strict';
/* Handling: more views of the same plan (calendar, goal wheel, quarters, mind map, free list) and faster ways to enter, find and sort.
   Template      v/<id>  {t, j: JSON [{t,l level 0 to 2,s,e days from start,h,c,n,tg,cl,lk}], ord}
   Custom field  f/<id>  {t name, ty:'text|num|wahl|bool|date', op: JSON [[key,text]], un unit, ord}   appears on the entry as u_<id>
   View          a/<id>  {t, v view, q,a,y,p,so,sp,lv, j: JSON own state, ord}
   Trash         p/<id>  {j: JSON of the entry, d deleted on, b batch, a area, o place}
   On the entry: tg tags, lk link, cl checklist as lines "[ ] Text" and "[x] Text" */
{
const{h,set,fn,on,opt,view,save,patch,put,neu,act,chg,inp,sub,hook,slot,badge,S,keep,FELD,AREA,ST,YRS,MON,WT,WTL,p2,dim,it,items,kids,par,anc,root,area,desc,isLeaf,prog,parked,done,eff,late,recs,today,okD,addD,addM,diffD,wtag,montag,kw,fD,fDk,fDw,fMon,fN,fP,fE,pl,num,sum,clamp,memo,col,row,sheet,toast,later,seg,empty,$,$$}=P;
const GA='ansicht',GB='bedien';
fn({id:'kalender',gr:GA,name:'Calendar',text:'A month sheet with everything that is due or planned, plus the hours per day and week.',from:'TickTick, Google Calendar',std:true,view:'kalender',opts:[{id:'ende',name:'Also show the ends of goals and stages',type:'bool',std:true}]});
fn({id:'zielrad',gr:GA,name:'Goal wheel',text:'Your whole plan as a wheel: areas, goals, stages and steps in rings, filled by progress.',from:'DaisyDisk',std:true,view:'zielrad'});
fn({id:'quartale',gr:GA,name:'Quarters',text:'Goals and stages in one column per quarter, sorted by area and movable.',from:'Productboard, Jira',view:'quartale'});
fn({id:'gedankenkarte',gr:GA,name:'Mind map',text:'See one goal or the whole plan as a tree, expand and collapse it, and add or rename sub-items in place.',from:'XMind, MindNode',view:'gedankenkarte'});
fn({id:'liste',gr:GA,name:'Free list',text:'All steps grouped and sorted by area, goal, month, status, tag or another field, with totals.',from:'Notion, Airtable',view:'liste'});
fn({id:'dichte',gr:GA,name:'Density and font',text:'Line height and font size to your taste.',from:'Gmail, Todoist',local:true,opts:[{id:'zeilen',name:'Lines',type:'wahl',options:{eng:'Tight',normal:'Normal',weit:'Wide'},std:'eng',text:'Tight only works with a mouse. On a phone the lines stay large enough to tap.'},{id:'schrift',name:'Font size',type:'range',min:85,max:130,step:5,std:100,unit:' %'}]});
fn({id:'startseite',gr:GA,name:'Start view',text:'Sets which view appears first when you open the planner.',from:'Todoist, TickTick',local:true,opts:[{id:'wo',name:'Show on opening',type:'wahl',get options(){return startWahl()},get std(){return 'schlachtfeld'}}]});
fn({id:'befehle',gr:GB,name:'Command search',text:'Finds entries, views, commands and features with a few letters. On a computer with Ctrl+K, on a phone with the magnifying glass at the top.',from:'Linear, Obsidian',std:true,go:'bd.such',goName:'Search'});
fn({id:'kuerzel',gr:GB,name:'Keyboard shortcuts',text:'Single keys for everything you need often. The question mark shows the overview.',from:'Linear, Todoist',std:true,go:'bd.tasten',goName:'Overview'});
fn({id:'schnell',gr:GB,name:'Quick entry',text:'One line is enough: “Read chapter tomorrow 2h #study” becomes a step with a date, hours and a tag. Opens with “New entry”.',from:'Todoist, TickTick',std:true,go:'bd.neu',goName:'Try it',opts:[{id:'wohin',name:'When no goal is named',type:'wahl',options:{eingang:'Into the goal “Inbox”',zuletzt:'Into the goal used last',ziel:'As a separate goal'},std:'eingang',text:'The Inbox is an ordinary goal. It is created with the first entry you put into it.'}]});
fn({id:'listeneingabe',gr:GB,name:'Paste a list',text:'Turns indented text or a Markdown list into goals, stages and steps, with a preview.',from:'Todoist, Workflowy',std:true,go:'bd.einf',goName:'Paste a list'});
fn({id:'tags',gr:GB,name:'Tags',text:'Mark entries with your own words such as #study or #errands and filter by them.',from:'Todoist, Obsidian',std:true,go:'bd.tags',goName:'Manage'});
fn({id:'verweise',gr:GB,name:'Links',text:'Attach a web page, an email address or a note from Obsidian to an entry and open it from the row.',from:'Notion, Obsidian',std:true,opts:[{id:'vault',name:'Name of your Obsidian vault',type:'text',max:80,std:'',text:'A vault is the folder with your notes. With its name, [[Note]] becomes a link that opens Obsidian.'}]});
fn({id:'checkliste',gr:GB,name:'Checklist in a step',text:'Small items to check off that do not need an entry of their own.',from:'Trello, TickTick',std:true});
fn({id:'mehrfach',gr:GB,name:'Edit several',text:'Select entries and change date, status, goal, tags or hours in one go.',from:'Todoist, Notion',std:true});
fn({id:'duplizieren',gr:GB,name:'Duplicate and move',text:'Copy entries with everything below them, put them into another goal and change their order.',from:'Notion, ClickUp',std:true});
fn({id:'vorlagen',gr:GB,name:'Templates',text:'Save a goal or stage with all its steps as a pattern and insert it with a new start.',from:'Asana, ClickUp',std:true,go:'bd.vorl',goName:'View'});
fn({id:'suche',gr:GB,name:'Precise search',text:'Ask exact questions in the search field, for example “area:money by<1/6 -tax”.',from:'Gmail, Todoist, Jira',go:'bd.hilfe',goName:'Help and examples'});
fn({id:'ansichten',gr:GB,name:'Saved views',text:'Save a view with its filters, search, sorting and columns under a name and bring it back.',from:'Notion, Linear',go:'bd.anl',goName:'Manage'});
fn({id:'eigenefelder',gr:GB,name:'Custom fields',text:'Your own details such as place or contact person on every entry, also in the table, Excel and the free list.',from:'Notion, ClickUp',go:'bd.felder',goName:'Set up fields'});
fn({id:'papierkorb',gr:GB,name:'Trash',text:'Keeps deleted entries for a while so that you can put them back in their place.',from:'Notion, Trello',std:true,go:'bd.korb',goName:'View',opts:[{id:'tage',name:'Keep for',type:'num',min:1,max:365,step:1,std:30,unit:'days'}]});
fn({id:'ohnefertig',gr:GB,name:'Hide completed',text:'A switch in the filter row that hides completed steps.',from:'Todoist, TickTick',std:true});

/* ==================== Tools ==================== */
const schmal=()=>innerWidth<=760,/* the quick entry of the phone, upright and sideways */kleinPal=()=>matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)').matches,bewegt=()=>document.documentElement.dataset.mv!=='aus'&&matchMedia('(prefers-reduced-motion:no-preference)').matches;
const merk=w=>{Object.assign(S,w);keep();later()};
const pfad=x=>anc(x).map(a=>a.t).reverse().join(', ');
const hat=f=>Object.hasOwn(FELD,f)&&(!FELD[f].fn||on(FELD[f].fn));
const optn=f=>typeof f.options==='function'?f.options():f.options||{};
/* "Wed 3 Feb", and in another year "Wed 3 Feb 2028" */
const fDj=v=>okD(v)?fDw(v)+(v.slice(0,4)===today().slice(0,4)?'':' '+v.slice(0,4)):'';
const fDl=v=>WTL[wtag(v)]+', '+(+v.slice(8))+' '+fMon(v);
const nah=v=>({0:'today',1:'tomorrow',2:'in 2 days','-1':'yesterday'}[diffD(today(),v)]||'');
const kurz=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
/* Levels: 0 goal, 1 stage, 2 step. hoehe: how many levels are below x? */
const ebene=x=>anc(x).length,hoehe=x=>{let m=0;for(const k of kids(x.id))m=Math.max(m,1+hoehe(k));return m};
const EN=['Goal','Stage','Step'];
/* May x sit under p? Empty means yes, otherwise the reason. */
function darf(x,p,hh=hoehe(x)){const z=p?it(p):null;if(p&&!z)return'This goal no longer exists.';if(z&&(z.id===x.id||anc(z).some(a=>a.id===x.id)))return'An entry cannot sit under itself.';if((z?ebene(z)+1:0)+hh>2)return'That would make more than three levels.';return''}
/* Also when editing: "Belongs to" offers stages that an entry with its own steps does not fit into. If the place does not change, nothing is held up. */
hook('pruefen','',p=>{const x=it(p.id),g=x&&x.p!==(p.p||'')?darf(x,p.p):'';return/levels/.test(g)?`${g} ${hoehe(x)>1?'This entry must stay a goal.':'Choose a goal instead of a stage.'}`:g});
const unter=(x,p)=>({...x,p,b:p?'':area(x),ord:P.nextOrd()});
/* Set search and filters, also in the filter row */
const filtern=w=>{for(const[k,i]of[['q','#q'],['a','#fa'],['y','#fy']])if(k in w){S[k]=w[k];$(i).value=w[k]}if('p'in w){S.p=!!w.p;$('#fp').checked=S.p}keep();later()};
/* Show an entry in "Goals": expand what is above it and clear filters that hide it */
let danach=null;
function zeig(id){const x=it(id);if(!x)return;if(!P.passt(x)||S.q){S.bdOf=0;S.bdTg='';filtern({q:'',a:'',y:'',p:S.p||parked(x)})}for(const a of anc(x))S.open[a.id]=1;keep();
 danach=()=>{const e=$(`#view [data-ed="${CSS.escape(id)}"]`);if(!e)return;const r=e.closest('.r')||e;r.scrollIntoView({block:'center'});r.classList.add('bd-blitz');setTimeout(()=>r.classList.remove('bd-blitz'),2600);e.focus({preventScroll:true})};P.go('ziele')}
hook('draw','',()=>{if(danach&&S.v==='ziele'){const f=danach;danach=null;f()}});
/* Entries opened last, only on this device */
const vorn=(k,id,n)=>{S[k]=[id,...(Array.isArray(S[k])?S[k]:[]).filter(i=>i!==id)].slice(0,n);keep()};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ed]');if(b&&!wahlDa()&&it(b.dataset.ed))vorn('bdZl',b.dataset.ed,8)},true);
/* Dragging with a finger: the long press would otherwise also open the context menu */
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('zieht')){e.preventDefault();e.stopPropagation()}},true);

/* Text for comparing: lower case, no accents, but the same length, so that matches fit the original */
const FM=new Map();
const falte=s=>{let r='';for(const c of String(s)){let z=FM.get(c);if(z===undefined){z=c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');z=c==='ß'?'s':z.length===c.length?z:c;if(FM.size<4000)FM.set(c,z)}r+=z}return r};
const BU=/[\p{L}\p{N}]/u,anfang=(z,i)=>!i||!BU.test(z[i-1]);
/* How well does a word fit? Start of a word before the middle of a word before letters in order. Returns [points, positions] or null. */
function passung(w,z){
 const i=z.indexOf(w);
 if(i>=0){let a=-1;for(let k=i;k>=0;k=z.indexOf(w,k+1))if(anfang(z,k)){a=k;break}
  const s=a>=0?a:i,e=s+w.length;return[(a>=0?100:60)+(s===0?14:0)+(e>=z.length||!BU.test(z[e])?8:0)-Math.min(10,s/8),Array.from({length:w.length},(_,k)=>s+k)]}
 if(w.length<2)return null;
 let p=-1;for(let k=0;k<w.length;k++){p=z.indexOf(w[k],p+1);if(p<0)return null}
 /* Letters in order, the first one at the start of a word. First letters count most: "sa" finds "Submit application". */
 let gut=null;for(let s=z.indexOf(w[0]);s>=0;s=z.indexOf(w[0],s+1)){if(!anfang(z,s))continue;const st=[s];let alle=true;
  for(let k=1;k<w.length;k++){const v=st[k-1];let q=z[v+1]===w[k]?v+1:-1;if(q<0)for(let j=z.indexOf(w[k],v+1);j>=0;j=z.indexOf(w[k],j+1)){if(q<0)q=j;if(anfang(z,j)){q=j;break}}if(q<0)break;st.push(q);alle=alle&&anfang(z,q)}
  const br=st[st.length-1]-s+1;if(st.length<w.length||!alle&&(w.length<3||br>w.length*3+4))continue;
  let g=22-(br-w.length)*(alle?.1:.6);st.forEach((q,k)=>{g+=anfang(z,q)?6:k&&st[k-1]===q-1?3:0});if(!gut||g>gut[0])gut=[Math.min(56,g),st]}
 return gut}
const worte=q=>falte(q).split(/\s+/).filter(Boolean).slice(0,8).map(w=>{const v=w.replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/ss/g,'s');return v!==w?[w,v]:[w]});
/* All words must occur, in the title or (weaker) in the text next to it */
function punkte(ws,titel,neben=''){let s=0;const st=[];
 for(const w of ws){let b=null;for(const v of w){const a=passung(v,titel);if(a&&(!b||a[0]>b[0]))b=a}
  if(!b||b[0]<58)for(const v of w){const n=neben?neben.indexOf(v):-1;if(n>=0){const c=anfang(neben,n)?46:32;if(!b||c>b[0])b=[c,[]]}}
  if(!b)return null;s+=b[0];st.push(...b[1])}
 return[s/ws.length,st]}
const hell=(t,st)=>{if(!st||!st.length)return t;const m=new Set(st),r=[];let c='',an=false;const ab=()=>{if(c)r.push(an?h`<b class="bd-tr">${c}</b>`:c);c=''};for(let i=0;i<t.length;i++){const z=m.has(i);if(z!==an){ab();an=z}c+=t[i]}ab();return r};
/* At most max typos between two words, swapped neighbors count as one */
function fastGleich(a,b,max){if(Math.abs(a.length-b.length)>max)return false;let v2=null,v=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const z=[i];let m=i;for(let j=1;j<=b.length;j++){let c=Math.min(v[j]+1,z[j-1]+1,v[j-1]+(a[i-1]===b[j-1]?0:1));if(v2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c=Math.min(c,v2[j-2]+1);z.push(c);if(c<m)m=c}if(m>max)return false;v2=v;v=z}
 return v[b.length]<=max}

/* ==================== Read dates and times, English and German ====================
   w is a list of words {r raw, f folded, fest: stands in quotes}. Today is h0. */
const ZW={ein:1,eine:1,einem:1,einen:1,einer:1,zwei:2,zwo:2,drei:3,vier:4,funf:5,fuenf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwolf:12,zwoelf:12,a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
const OZ={zweite:2,zweiten:2,zweiter:2,zweites:2,dritte:3,dritten:3,dritter:3,drittes:3,vierte:4,vierten:4,vierter:4,viertes:4,other:2,second:2,third:3,fourth:4};
const zahl=f=>/^\d{1,4}$/.test(f)?+f:Object.hasOwn(ZW,f)?ZW[f]:0;
const MDE=['januar','februar','marz','april','mai','juni','juli','august','september','oktober','november','dezember'],MEN=MON.map(falte),WDE=['montag','dienstag','mittwoch','donnerstag','freitag','samstag','sonntag'],WEN=WTL.map(falte),WKD=['Mo','Di','Mi','Do','Fr','Sa','So'],WKE={mon:0,tue:1,tues:1,wed:2,weds:2,thu:3,thur:3,thurs:3,fri:4,sat:5,sun:6};
const mIn=(l,f)=>l.findIndex(m=>m===f||f.length<=4&&m.startsWith(f))+1;
const monat=f=>{f=f.replace(/\.$/,'');return f.length<3?0:f==='maerz'||f==='mrz'?3:f==='sept'?9:mIn(MDE,f)||mIn(MEN,f)},monatEn=f=>{f=f.replace(/\.$/,'');return f.length>2&&mIn(MEN,f)>0},nurEn=f=>monatEn(f)&&!mIn(MDE,f.replace(/\.$/,''));
const tagNr=f=>{const i=WDE.indexOf(f);return i>=0?i:WEN.indexOf(f)};
const jahr=f=>/^20\d\d$/.test(f)?+f:0;
const einheit=f=>/^(tag(e|en)?|days?)$/.test(f)?'t':/^(wochen?|weeks?)$/.test(f)?'w':/^(monat(e|en|s)?|months?)$/.test(f)?'m':/^(quartal(e|en|s)?|quarters?)$/.test(f)?'q':/^(jahr(e|en|es)?|years?)$/.test(f)?'j':'';
const STD=/^(h|std|stunden?|hrs?|hours?)$/,MIN=/^(min|mins|minuten?|minutes?)$/,BIS=/^(bis|-|–|to|until|till|til|through|thru)$/,TAG=/^(\d{1,2})(?:st|nd|rd|th|\.)?$/;
/* A number in front of one of these is an amount, not a date */
const mass=f=>STD.test(f)||MIN.test(f)||!!einheit(f)||/^(€|eur|euros?|%|percent|prozent|of)$/.test(f);
const bau=(y,m,d)=>okD(y+'-'+p2(m)+'-'+p2(d));
/* Without a year, the next time this day occurs counts */
const ohneJ=(m,d,h0)=>{for(let j=0;j<9;j++){const v=bau(+h0.slice(0,4)+j,m,d);if(v&&v>=h0)return v}return''};
const spM=(y,m)=>({von:bau(y,m,1),bis:bau(y,m,dim(y,m))}),spW=mo=>({von:mo,bis:addD(mo,6)}),spQ=(y,q)=>({von:bau(y,q*3-2,1),bis:bau(y,q*3,dim(y,q*3))}),spJ=y=>({von:y+'-01-01',bis:y+'-12-31'});
const plus=(v,n,u)=>u==='t'?addD(v,n):u==='w'?addD(v,7*n):addM(v,n*(u==='q'?3:u==='j'?12:1));
const spanne=(v,u)=>{const y=+v.slice(0,4),m=+v.slice(5,7);return u==='t'?{von:v,bis:v}:u==='w'?spW(montag(v)):u==='m'?spM(y,m):u==='q'?spQ(y,Math.ceil(m/3)):spJ(y)};
const kwTag=(y,n)=>{const v=addD(montag(y+'-01-04'),(n-1)*7);return n>0&&kw(v)===y+'-W'+p2(n)?v:''};
/* Short forms: German ones only with a capital, "So" only after a preposition: otherwise every "so" would be a Sunday. English ones that are also words need a capital or a preposition. */
const wotag=(a,vor)=>{const i=tagNr(a.f);if(i>=0)return i;if(a.f==='sonnabend')return 5;const r=a.r.replace(/[.,;:!?)]+$/,''),k=WKD.indexOf(r),f=a.f.replace(/\.$/,'');if(k>=0&&(k<6||vor))return k;return Object.hasOwn(WKE,f)&&(vor||/^[A-Z]/.test(r)||!/^(mon|tue|wed|sat|sun)$/.test(f))?WKE[f]:-1};
/* "Do", "Sat" and "Sun" are weekdays and English words. Without a preposition, "Do the laundry", "To Do" and "Sun cream" stay text. */
const keinTag=(f,vorher,b,c)=>f==='do'?vorher===null?!(/^(um|bis|und)$/.test(b)||c==='uhr'):/^(to|i|we|you|must|can|should|please|and)$/.test(vorher):/^(sat|sun)$/.test(f)&&vorher===null&&/^\p{L}/u.test(b)&&!/^(at|to|until|till|from|for|and)$/.test(b);
const NAE=/^((na|nae)chste[nrsm]?|next)$/,KOM=/^(kommende[nrsm]?|coming|upcoming)$/,DIE=/^(diese[nrsm]?|this)$/,RAND={anfang:0,mitte:1,ende:2,beginning:0,start:0,early:0,middle:1,mid:1,end:2,late:2};
/* vor: true after a preposition, 'en' after an English one. There 3.5 can be a decimal number. */
function zeit(w,i,h0,vor){
 const a=w[i];if(!a||a.fest)return null;const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f:'',f=a.f,b=g(1),c=g(2),Y=+h0.slice(0,4);
 const tg=(v,n=1,o)=>v?{n,von:v,bis:v,...o}:null,sp=(z,n,o)=>z&&z.von&&z.bis?{n,...z,...o}:null;let m;
 if(/^(heute|today|tonight)$/.test(f))return tg(h0);if(f==='morgen'||f==='tomorrow')return tg(addD(h0,1));if(f==='ubermorgen'||f==='uebermorgen')return tg(addD(h0,2));if(f==='day'&&b==='after'&&c==='tomorrow')return tg(addD(h0,2),3);
 if((m=/^mid-(\p{L}{3,9}|20\d\d)$/u.exec(f))){const z=zeit([...w.slice(0,i),{r:'mid',f:'mid'},{r:m[1],f:m[1]},...w.slice(i+1)],i,h0,vor);return z&&{...z,n:z.n-1}}
 /* 3.5. and 3.5.2027, 3/5 and 3/5/2027, always the day first, 2027-05-03, 3.5.-10.5., 3/5-10/5, 3.-10.5. */
 const eins=s=>{const q=/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?$/.exec(s)||/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\.?$/.exec(s);return!q?null:q[3]?{v:bau(q[3].length===2?'20'+q[3]:q[3],q[2],q[1])}:{v:ohneJ(+q[2],+q[1],h0),oj:true}};
 if(/^\d{4}-\d\d-\d\d$/.test(f))return tg(okD(f),1,{fix:true});
 if((m=eins(f))){if(f.includes('/')&&m.oj&&(mass(b)||f==='24/7'&&!vor))return null;const y=m.oj&&jahr(b),v=y?bau(y,...f.split(/[./]/).slice(0,2).reverse()):m.v;return tg(v,y?2:1,{oj:m.oj&&!y,fix:true})}
 if(vor&&/^\d{1,2}\.\d{1,2}$/.test(f)&&!mass(b)&&!(vor==='en'&&/^\p{L}/u.test(b)&&!/^(for|about|at|to|until|till|and)$/.test(b))&&(m=eins(f+'.'))&&m.v)return tg(m.v,1,{oj:true,fix:true});
 if((m=/^(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?)[-–](\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?)$/.exec(f))){const p=eins(m[1]),q=eins(m[2]);return reihe2(p.v,p.oj,q.v,q.oj,1)}
 if((m=/^(\d{1,2}\/\d{1,2}(?:\/(?:\d{4}|\d{2}))?)[-–](\d{1,2}\/\d{1,2}(?:\/(?:\d{4}|\d{2}))?)$/.exec(f))){const p=eins(m[1]),q=eins(m[2]);return reihe2(p.v,p.oj,q.v,q.oj,1)}
 if((m=/^(\d{1,2})\.?[-–](\d{1,2}\.)(\d{1,2}\.(?:\d{4}|\d{2})?)$/.exec(f))){const p=eins(m[1]+'.'+m[3]),q=eins(m[2]+m[3]);return reihe2(p?.v,p?.oj,q?.v,q?.oj,1)}
 /* 3 May 2027, 3rd of May, 3 to 10 May, 3-10 May, May 3, 2027, May 3-10, 3. Mai 2027, 3. bis 10. Mai */
 const mt=(mo,d,y)=>y?bau(y,mo,d):ohneJ(mo,d,h0),mSpanne=(mo,d,e,y,n)=>reihe2(mt(mo,d,y),!y,mt(mo,e,y),!y,n);
 if((m=TAG.exec(f))){const o=b==='of'?1:0,mo=monat(g(1+o));
  if(mo){const y=jahr(g(2+o));return tg(mt(mo,m[1],y),(y?3:2)+o,{oj:!y,fix:true})}
  const e=TAG.exec(c),o2=g(3)==='of'?1:0,z=g(3+o2);if(e&&monat(z)&&(f.endsWith('.')&&c.endsWith('.')&&/^(bis|-|–)$/.test(b)||/^(to|until|till)$/.test(b)||/^[-–]$/.test(b)&&monatEn(z))){const y=jahr(g(4+o2));return mSpanne(monat(z),m[1],e[1],y,(y?5:4)+o2)}}
 if((m=/^(\d{1,2})(?:st|nd|rd|th)?[-–](\d{1,2})(?:st|nd|rd|th)?$/.exec(f))&&monatEn(b)){const y=jahr(c);return mSpanne(monat(b),m[1],m[2],y,y?3:2)}
 /* The month first is English: in "im April 3 Kapitel" the 3 is not a day */
 if(monatEn(f)&&g(-1)!=='in'&&(nurEn(f)||!/^(im|bis|ab|am|vom|von|zum|zur)$/.test(g(-1)))&&!mass(c)){const mo=monat(f),y=jahr(c);
  if((m=TAG.exec(b))&&/^(to|until|till|-|–)$/.test(c)&&TAG.test(g(3))&&!monat(g(4))&&!mass(g(4)))return mSpanne(mo,m[1],parseInt(g(3)),jahr(g(4)),jahr(g(4))?5:4);
  if((m=TAG.exec(b))&&!(b.endsWith('.')&&c))return tg(mt(mo,m[1],y),y?3:2,{oj:!y,fix:true});
  if((m=/^(\d{1,2})[-–](\d{1,2})$/.exec(b)))return mSpanne(mo,m[1],m[2],y,y?3:2)}
 const wt=wotag(a,vor);
 if(wt>=0){const k=/^(den|dem|the)$/.test(b)?2:1,nx=zeit(w,i+k,h0,WDE.includes(f)||f==='sonnabend'||WKD[wt]===a.r.replace(/[.,;:!?)]+$/,'')?true:'en');if(nx?.fix)return{...nx,n:nx.n+k};if(!vor&&keinTag(f,i?g(-1):null,b,c))return null;let v=addD(montag(h0),wt);if(v<=h0)v=addD(v,7);return tg(v,1,{wt:true})}
 const art=NAE.test(f)?1:KOM.test(f)?2:DIE.test(f)?0:-1;
 if(art>=0&&b){const u=einheit(b);if(u&&u!=='t')return sp(spanne(plus(h0,art?1:0,u),u),2);
  if(b==='wochenende'||b==='weekend'){const s=addD(montag(h0),5+(art===1?7:0));return sp({von:s,bis:addD(s,1)},2)}
  const t=wotag(w[i+1],true);if(t>=0){let v=addD(montag(h0),t+(art===1?7:0));if(art===2&&v<=h0||!art&&v<h0)v=addD(v,7);return tg(v,2)}return null}
 /* end of March, mid 2028, early next week, end of the month, and the same in German. "Start the week" stays text. */
 if(Object.hasOwn(RAND,f)){const r=RAND[f],en=!/^(anfang|mitte|ende)$/.test(f);let k=1,na=0,von=false;while(k<4&&/^(des|der|vom|von|of|the)$/.test(g(k)))von=g(k++)==='of'||von;if(en&&!von&&!vor&&!/^(early|mid|late)$/.test(f))return null;
  if(en&&vor&&r===2&&g(k)==='day')return tg(h0,k+1);if(NAE.test(g(k))||KOM.test(g(k))){na=1;k++}else if(DIE.test(g(k)))k++;
  const z=g(k),y2=jahr(g(k+1)),u=einheit(z);let q=null;
  if(monat(z)){const mo=monat(z);let y=y2||Y;if(!y2&&spM(y,mo).bis<h0)y++;q=spM(y,mo);if(y2)k++}else if(jahr(z))q=spJ(jahr(z));else if(u&&u!=='t'&&(k>1||u!=='j'&&!en))q=spanne(plus(h0,na,u),u);else if(en&&/^q[1-4]/.test(z)){q=zeit(w,i+k,h0,true);if(q)k+=q.n-1}
  if(!q)return null;const l=diffD(q.von,q.bis)+1,x=l>300?[30,181,l-1,300]:l>80?[14,45,l-1,75]:l>20?[9,14,l-1,24]:[1,2,l-1,4];
  return{n:k+1,von:r?addD(q.von,r===1?x[1]:x[3]):q.von,bis:addD(q.von,x[r])}}
 if(/^(monats|quartals|jahres)ende$/.test(f)){const u=f[0],y=u==='j'&&jahr(b);const z=y?spJ(y):spanne(h0,u);return tg(z.bis,y?2:1)}
 if(vor&&(m=/^(month|quarter|year)(-?end)?$/.exec(f))&&(m[2]||b==='end')){const n=m[2]?1:2,u=einheit(m[1]),y=u==='j'&&jahr(g(n)),z=y?spJ(y):spanne(h0,u);return tg(z.bis,y?n+1:n)}
 if((f==='wochenende'||f==='weekend')&&vor){const s=addD(montag(h0),5);return sp({von:s<h0?h0:s,bis:addD(montag(h0),6)},1)}
 /* W12, week 12 after a preposition, Q3 2027, 3rd quarter, KW 12, 3. Quartal */
 m=/^(?:kw|cw|kalenderwoche)\.?(\d{1,2})?$/.exec(f)||(vor||/^W\d\d/.test(a.r))&&/^w(\d{1,2})$/.exec(f)||(/^(week|wk)$/.test(f)&&/^\d{1,2}$/.test(b)&&(vor||jahr(c))?[f]:null);if(m){const n=+(m[1]||(/^\d{1,2}$/.test(b)?b:0)),k=m[1]?1:2,y=jahr(g(k));if(!n)return null;let v=kwTag(y||Y,n);if(!y&&v&&addD(v,6)<h0)v=kwTag(Y+1,n);return v?sp(spW(v),y?k+1:k):null}
 m=/^q([1-4])(?:[/.-]?(20\d\d))?$/.exec(f)||(/^[1-4]\.$/.test(f)&&b==='quartal'||/^[1-4](st|nd|rd|th)$/.test(f)&&b==='quarter'?[0,f[0],'',1]:vor&&b==='quarter'&&/^(first|second|third|fourth)$/.test(f)?[0,{first:1,second:2,third:3,fourth:4}[f],'',1]:null);
 if(m){let k=m[3]?2:1;if(g(k)==='of'&&jahr(g(k+1)))k++;const y=+m[2]||jahr(g(k)),q=+m[1];let z=spQ(y||Y,q);if(!y&&z.bis<h0)z=spQ(Y+1,q);return sp(z,!m[2]&&y?k+1:k)}
 if(monat(f)&&(vor||jahr(b))){const y=jahr(b);let z=spM(y||Y,monat(f));if(!y&&z.bis<h0)z=spM(Y+1,monat(f));return sp(z,y?2:1,{oj:!y,mon:true})}
 if(vor&&jahr(f))return sp(spJ(+f),1);if(vor&&/^(jahr|year)$/.test(f)&&jahr(b))return sp(spJ(+b),2);
 return null}
/* Period from two days. If a year is missing, it comes from the other end. */
function reihe2(s,sj,e,ej,n){if(!s||!e)return null;const mit=(v,y)=>bau(y,+v.slice(5,7),+v.slice(8));
 if(sj&&!ej){let v=mit(s,e.slice(0,4));if(v>e)v=mit(s,+e.slice(0,4)-1);s=v}for(let k=0;k<8&&ej&&e<s;k++)e=mit(e,+e.slice(0,4)+1)||e;
 return s&&e&&s<=e?{n,s,e}:null}
/* "Mon to Wed": the second weekday follows the first */
const nach=(a,b)=>{let e=b.bis;if(b.wt)while(e<a.von)e=addD(e,7);return e};
/* Deadline with a preposition: "by Friday", "from 3 May", "in 3 weeks", "from Mon to Wed". Returns {n, s?, e?} or null. */
function frist(w,i,h0){
 const f=k=>w[k]&&!w[k].fest?w[k].f:'',zu=k=>/^(zum|zur|the)$/.test(f(k))?k+1:k;let j=i,vor=false,ab=false;
 if(/^(von|vom|from)$/.test(f(i))){const en=f(i)==='from',v0=en?zu(i+1):i+1,a=zeit(w,v0,h0,en?'en':true);if(!a||a.s)return a?.s?{...a,n:v0+a.n-i}:null;const k=v0+a.n,nur=en&&!jahr(f(v0))?{n:k-i,s:a.von,oj:a.oj}:null;if(!BIS.test(f(k)))return nur;const e=zu(k+1),b=zeit(w,e,h0,en?'en':true);return b&&!b.s&&reihe2(a.von,a.oj,nach(a,b),b.oj,e+b.n-i)||nur}
 if(/^(ab|starting)$/.test(f(j))||f(j)==='as'&&f(j+1)==='of'){ab=true;vor=f(j)==='ab'||'en';j+=f(j)==='as'?2:1;if(vor==='en'&&f(j)==='on')j++}
 else{if(/^(fallig|faellig|spatestens|spaetestens|frist|deadline|due)$/.test(f(j))){vor=f(j)==='due'?'en':true;j++}
  if(/^(at|over|for)$/.test(f(j))&&/^(weekend|end|beginning|start)$/.test(f(zu(j+1)))){j++;vor='en'}
  else if(f(j)==='for')j++;
  else if(/^(bis|am|im|in|zum|zur|by|on|until|till|til)$/.test(f(j))){
   if(f(j)==='in'){const n=zahl(f(j+1)),u=einheit(f(j+2));if(n&&u){const v=plus(h0,n,u);return v>'2100'?null:{n:j+3-i,e:v}}}vor=/^(in|by|on|until|till|til)$/.test(f(j))?'en':true;j++}}
 if(vor&&/^(zum|zur|zu|den|dem|der|the)$/.test(f(j))||!vor&&f(j)==='the'&&/^(\d|(day|start|beginning|middle|end)$)/.test(f(j+1)))j++;
 const a=zeit(w,j,h0,vor);if(!a)return null;const n=j+a.n-i;if(a.s)return{n,s:a.s,e:a.e};
 /* "Work on March report" is about March, "on" needs a day */
 if(f(i)==='on'&&diffD(a.von,a.bis)>1)return null;
 if(ab)return{n,s:a.von,oj:a.oj};
 if(BIS.test(f(i+n))){const k=zu(i+n+1),b=zeit(w,k,h0,true);if(b&&!b.s){const r=reihe2(a.von,a.oj,nach(a,b),b.oj,k+b.n-i);if(r)return r}}
 return{n,e:a.bis,oj:a.oj}}
/* "2h", "1.5 hours", "90min", "1:30 h", "1 h 30 min", "half an hour". Returns {n, h}. */
function dauer(w,i,innen){
 const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f.replace(/\.$/,''):'',f=g(0),b=g(1),K=v=>+String(v).replace(',','.'),halb=k=>g(k)==='and'&&g(k+1)==='a'&&g(k+2)==='half',zw=Object.hasOwn(ZW,f)&&(!/^an?$/.test(f)||/^(hour|hr|minute|min)$/.test(b));let m,r=null;
 if(!innen&&/^(fur|fuer|ca|circa|etwa|rund|ungefahr|for|about|around|roughly|approx|approximately|est)$/.test(f)){const d=dauer(w,i+1,true);return d&&{n:d.n+(g(d.n+1)==='of'?2:1),h:d.h}}
 if((m=/^(\d{1,3}(?:[.,]\d{1,2})?)(h|std|stunden?|hrs?|hours?)$/.exec(f)))r={n:1,h:K(m[1])};else if((m=/^(\d{1,2})h([0-5]\d)(?:m|min)?$/.exec(f)))r={n:1,h:+m[1]+m[2]/60};else if((m=/^(\d{1,4})(min|mins|minuten?|minutes?)$/.exec(f)||innen&&/^(\d{1,2})m$/.exec(f)))r={n:1,h:m[1]/60,min:1};
 else if((m=/^(\d{1,2}):([0-5]\d)(h)?$/.exec(f))&&(m[3]||STD.test(b)))r={n:m[3]?1:2,h:+m[1]+m[2]/60};
 else if(STD.test(b)&&(/^\d{1,3}([.,]\d{1,2})?$/.test(f)||zw))r={n:2,h:zw?ZW[f]:K(f)};else if(MIN.test(b)&&(zw||/^\d/.test(f))&&zahl(f))r={n:2,h:zahl(f)/60,min:1};
 else if(/^halben?$/.test(f)&&b==='stunde'||f==='half'&&b==='hour')r={n:2,h:.5};else if(f==='half-hour')r={n:1,h:.5};else if(/^eine[nr]?$/.test(f)&&/^halben?$/.test(b)&&g(2)==='stunde'||f==='half'&&b==='an'&&g(2)==='hour'||f==='a'&&b==='half'&&g(2)==='hour')r={n:3,h:.5};else if(/^(anderthalb|eineinhalb)$/.test(f)&&/^(stunden|std|h)$/.test(b))r={n:2,h:1.5};
 else if(zahl(f)&&!/^an?$/.test(f)&&halb(1)&&STD.test(g(4)))r={n:5,h:zahl(f)+.5};
 if(r&&!r.min&&/hour|hr/.test(g(r.n-1))&&halb(r.n)){r.n+=3;r.h+=.5}
 else if(r&&!r.min){const u=g(r.n)==='and'?1:0,d=dauer(w,i+r.n+u,true);if(d?.min&&d.h<1){r.n+=d.n+u;r.h+=d.h}}
 if(r&&!innen&&g(r.n)==='of')r.n++;return r&&r.h>0&&r.h<=2000?r:null}
/* 50 €, €50, 1.234,50 € and €1,234.50. Three digits after a single sign are thousands. */
const betrag=s=>/^\d{1,3}(?:(?:\.\d{3})+|(?:,\d{3})+)$/.test(s)?+s.replace(/[.,]/g,''):/^(?:\d{1,8}|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(s)?+s.replace(/\./g,'').replace(',','.'):/^(?:\d{1,8}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s)?+s.replace(/,/g,''):0;
function kosten(w,i){const f=w[i].f,b=w[i+1]&&!w[i+1].fest?w[i+1].f:'',W=/^(€|eur|euros?)$/;let m=/^([\d.,]{1,14})(€|eur|euros?)?$/.exec(f);
 if(m){const c=(m[2]||W.test(b))&&betrag(m[1]);return c>0?{n:m[2]?1:2,c}:null}
 m=/^(?:€|eur)([\d.,]{1,14})$/.exec(f);const s=m?m[1]:/^(€|eur)$/.test(f)?b:'',c=betrag(s);return c>0?{n:m?1:2,c}:null}

/* ==================== Quick entry ====================
   lies() takes a line apart. What is recognized goes into teile, everything else stays in the title word for word. */
const EINGANG='eingang';
const ohneZ=s=>s.replace(/["„“”»«]/g,'');
const zielListe=()=>memo('bd-zl',()=>{const l=[],go=x=>{if(ebene(x)<2){const z=falte(x.t);l.push({x,z,o:ohneZ(z).trim(),p:falte(pfad(x))});kids(x.id).forEach(go)}};kids('').forEach(go);return l});
/* Best goals and stages for a name. Goals before stages, open before done. At least one word must match in the name itself. */
function zielSuche(q,n=6){const ws=worte(q);const r=[];for(const z of zielListe()){const p=ws.length?punkte(ws,z.z,z.p):[0,[]];if(p&&(!ws.length||p[1].length))r.push({...z,st:p[1],s:p[0]-(z.x.p?kids(z.x.id).length?6:14:0)-(parked(z.x)?25:0)-(done(z.x)?12:0)})}
 return r.sort((a,b)=>b.s-a.s).slice(0,n)}
const wName=()=>hat('nu')?FELD.nu.name.split(',')[0]:'Benefit';
function lies(text,o={}){
 const h0=o.h0||today(),aus=o.aus||new Set(),teile=[],hinw=[],v={},frei=[];let txt=String(text).slice(0,3000),note='',wied=null,bisW=false;
 const nz=/(^|\s)\/\/(\s|$)/.exec(txt);if(nz&&!aus.has('n')){note=txt.slice(nz.index+nz[0].length).trim();txt=txt.slice(0,nz.index);if(note){v.n=note;teile.push({k:'n',art:'Note',wert:kurz(note,60),roh:'//'})}}
 const w=[...txt.matchAll(/\S+/g)].map(m=>({r:m[0],f:falte(m[0]).replace(/^[([]+(?=.)|(?<=.)[,;:!?)\]]+$/g,'')}));
 /* Nothing is interpreted inside quotes */
 let zu=null,ab=0;w.forEach((a,i)=>{if(!zu){const q=/^[([]*(["„“»«])/.exec(a.r);if(q){const e={'"':'"','„':'“”"','“':'”“"','»':'«','«':'»'}[q[1]],r=a.r.slice(q[0].length);a.fest=true;if(![...e].some(c=>r.includes(c))){zu=e;ab=i}}}else{a.fest=true;if([...zu].some(c=>a.r.includes(c)))zu=null}});if(zu)for(let i=ab;i<w.length;i++)w[i].fest=false;
 const da=(i,n)=>w.slice(i,i+n).map(a=>a.r).join(' ');
 const dazu=(i,n,k,art,wert,setz)=>{const roh=da(i,n),key=k+':'+falte(roh);if(aus.has(key)){for(let j=0;j<n;j++)frei.push(w[i+j].r);return n}setz();teile.push({k:key,art,wert,roh});return n};
 const text1=(i,n,hin)=>{for(let j=0;j<n;j++)frei.push(w[i+j].r);if(hin)hinw.push(hin);return n};
 const eins=i=>{
  const a=w[i];if(a.fest)return 0;const r=a.r.replace(/[,;:!?)]+$/,''),f=a.f;let m;
  if(/^(https?:\/\/|obsidian:\/\/|mailto:|www\.)/i.test(r)&&on('verweise')){const u=linkRein(r);if(u){if(v.lk)return text1(i,1,{t:`A second link stays in the name: ${kurz(r,40)}`});return dazu(i,1,'lk','Link',linkName(u),()=>{v.lk=u})}}
  if((m=/^#([\p{L}\d_][\p{L}\p{N}_/-]*)$/u.exec(r))&&/\p{L}/u.test(m[1])){if(!on('tags'))return text1(i,1,{t:`“${r}” stays in the name because tags are switched off.`,fn:'tags'});const t=P.rein(FELD.tg,m[1]),da=v.tg?v.tg.split(' '):[];if(m[1].length>30||da.length>19&&!da.includes(t))return text1(i,1,{t:`“${kurz(r,40)}” stays in the name. ${m[1].length>30?'A tag can have at most 30 characters.':'More than 20 tags are not possible.'}`});return dazu(i,1,'tg','Tag','#'+t,()=>{v.tg=P.rein(FELD.tg,(v.tg||'')+' '+t)})}
  if((m=/^!(\d{1,2})$/.exec(r))){const n=+m[1];if(n<1||n>10)return text1(i,1,{t:`“${r}” stays in the name. Allowed are !1 to !10.`});if(!hat('nu'))return text1(i,1,P.FN.bewertung?{t:`“${r}” stays in the name because “${P.FN.bewertung.name}” is switched off.`,fn:'bewertung'}:{t:`“${r}” stays in the name.`});if(v.nu)return text1(i,1);return dazu(i,1,'nu',wName(),n+' of 10',()=>{v.nu=n})}
  if(r[0]==='@'&&r.length>1&&!o.ohneZiel){const z=zielAt(i);if(z){if(v.ziel)return text1(i,z.n,{t:`A second goal stays in the name: ${da(i,z.n)}`});return dazu(i,z.n,'p','Goal',z.x.t,()=>{v.ziel=z.x.id})}return text1(i,1,{t:`No goal matches “${r}”. It stays in the name.`})}
  const wi=wieder(w,i);if(wi){if(!hat('rc'))return text1(i,wi.n,P.FN.wiederholen?{t:`“${da(i,wi.n)}” stays in the name because “${P.FN.wiederholen.name}” is switched off.`,fn:'wiederholen'}:{t:`“${da(i,wi.n)}” stays in the name.`});const c=rcWert(wi);if(c&&!v.rc)return dazu(i,wi.n,'rc','Repeats',c.name,()=>{Object.assign(v,c.felder);wied=c});return text1(i,wi.n)}
  if(hat('pt')&&(m=uhr(w,i)))return v.pt?text1(i,m.n):dazu(i,m.n,'pt','Time',''+m.pt,()=>{v.pt=m.pt})
  if(f==='in'&&w[i+1]&&w[i+2]&&(zahl(w[i+1].f)||/^\d+[.,]\d+$/.test(w[i+1].f))&&(STD.test(w[i+2].f)||MIN.test(w[i+2].f)))return text1(i,3);
  if(f==='from'&&(m=uhr(w,i+1))){const k=i+2+m.n,z=w[k]&&BIS.test(w[k-1].f)&&uhr(w,k);if(z)return text1(i,k+z.n-i)}
  const d=frist(w,i,h0);if(d){if(d.s&&v.s||d.e&&v.e)return text1(i,d.n,{t:`A second date stays in the name: ${da(i,d.n)}`});
   let e=d.e;if(e&&v.s&&!d.s&&e<v.s&&d.oj)for(let k=0;k<8&&e<v.s;k++)e=bau(+e.slice(0,4)+1,+e.slice(5,7),+e.slice(8))||e;if(e&&v.s&&!d.s&&e<v.s||d.s&&!e&&v.e&&d.s>v.e)return text1(i,d.n,{t:`“${da(i,d.n)}” stays in the name because the end would be before the start.`});
   return dazu(i,d.n,'e',d.s?e?'Period':'From':'Due',d.s?fDj(d.s)+(e?' to '+fDj(e):''):fDj(e)+(nah(e)?`, ${nah(e)}`:''),()=>{if(d.s)v.s=d.s;if(e)v.e=e;if(/^(bis|by|until|till|til)$/.test(f)&&!d.s)bisW=true})}
  const k=kosten(w,i);if(k)return v.c?text1(i,k.n):dazu(i,k.n,'c','Cost',fE(k.c),()=>{v.c=k.c});
  const z=dauer(w,i);if(z)return v.h?text1(i,z.n,{t:`A second duration stays in the name: ${da(i,z.n)}`}):dazu(i,z.n,'h','Hours',fN(z.h,2)+' h',()=>{v.h=Math.round(z.h*100)/100});
  return 0};
 /* @name, also with several words: the longest exact match wins, otherwise the most similar goal */
 const zielAt=i=>{const s=k=>ohneZ(da(i,k)).replace(/^@/,'').replace(/_/g,' ').replace(/[,;:!?)]+$/,'');const L=zielListe();
  for(let k=Math.min(12,w.length-i);k>0;k--){const q=falte(s(k)).trim();if(!q)continue;const g=L.find(z=>z.o===q);if(g)return{n:k,x:g.x};if(k>1&&q.length>3){const p=L.find(z=>z.o.startsWith(q)&&!BU.test(z.o[q.length]));if(p)return{n:k,x:p.x}}}
  const b=zielSuche(s(1),1)[0];return b&&b.s>=24?{n:1,x:b.x}:null};
 for(let i=0;i<w.length;){const n=eins(i);if(n)i+=n;else{frei.push(w[i].r);i++}}
 let t=frei.join(' ');if(teile.length)t=t.replace(/[\s,;:–-]+$/,'').replace(/^[\s,;:–-]+/,'');
 /* A repetition without a date starts on the next matching day, "until" then ends the repetition */
 let mehr=[];if(wied){if(bisW&&v.e&&hat('rb')){v.rb=v.e;delete v.e;const z=teile.find(z=>z.k.startsWith('e:'));if(z)z.art='Repeat until'}if(!v.e){[v.e,...mehr]=wied.erst(v.s||h0);delete v.s}}
 if(v.pt&&v.e&&hat('pd'))v.pd=v.e;
 if(t.length>200){v.n=t+(v.n?'\n'+v.n:'');t=kurz(t.slice(0,199),199);hinw.push({t:'The name is longer than 200 characters. The full text is in the note.'})}
 return{t,v,teile,hinw,mehr}}
/* "at 3pm", "at 15:30", "um 15 Uhr", "15:30 Uhr" */
function uhr(w,i){let k=i,um='';const g=j=>w[j]&&!w[j].fest?w[j].f:'';if(/^(um|at)$/.test(g(k)))um=g(k++);if(um==='at'&&g(k)==='noon')return{n:2,pt:'12:00'};
 /* "9 am Montag" is German: there "am" belongs to the day */
 const deutsch=j=>g(j)==='am'&&um!=='at'&&!!w[j+1]&&(/^\d{1,2}\.(\d{1,2}\.)?/.test(g(j+1))||/^(anfang|ende|wochenende|monatsende|quartalsende|jahresende)$/.test(g(j+1))||[...WDE,'sonnabend'].includes(g(j+1))||WKD.includes(w[j+1].r.replace(/[.,;:!?)]+$/,'')));
 let m=/^(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?(am|pm|a\.m\.?|p\.m\.?)?$/.exec(g(k));if(m){const z=m[3]||(/^(am|pm|a\.m\.?|p\.m\.?)$/.test(g(k+1))&&!deutsch(k+1)?g(k+1):'');if(z)return{n:k-i+(m[3]?1:2),pt:p2(+m[1]%12+(z[0]==='p'?12:0))+':'+(m[2]||'00')}}
 m=/^([01]?\d|2[0-3])(?:([:.])([0-5]\d))?$/.exec(g(k));if(!m)return null;const u=/^(uhr|o['’]?clock)$/.test(g(k+1));if(!u&&!(um&&m[3]&&(um==='um'||m[2]===':')))return null;return{n:k-i+1+(u?1:0),pt:p2(+m[1])+':'+(m[3]||'00')}}
/* Turns a repetition into the fields of the module "heute". erst(ab) returns the first dates, one per day for several weekdays. */
function rcWert(z){
 const O=optn(FELD.rc),tage=z.tage||[],werk=tage.length===5&&tage.every((d,k)=>d===k)&&z.je===1,k=z.art==='t'?'tag':z.art==='m'?'monat':z.art==='j'?'jahr':werk?'werktag':'woche';if(!Object.hasOwn(O,k)||z.je>1&&!hat('rn'))return null;
 const an=(ab,d)=>{const v=addD(montag(ab),d);return v<ab?addD(v,7):v},E={t:['day','days','daily'],w:['week','weeks','weekly'],m:['month','months','monthly'],j:['year','years','yearly']}[z.art],L=tage.map(d=>WTL[d]);
 return{felder:{rc:k,...(z.je>1?{rn:z.je}:{})},name:werk?'Monday to Friday':(z.je>1?`every ${z.je} ${E[1]}`:E[2])+(L.length?' on '+L.join(' and '):'')+(L.length>1?`, that makes ${L.length} steps`:''),
  erst:ab=>werk?[wtag(ab)>4?an(ab,0):ab]:tage.length?tage.map(d=>an(ab,d)).sort():[ab]}}
/* "every Monday", "daily", "every 2 weeks", "weekdays": {n, art:'t|w|m|j', je, tage:[0..6]} */
function wieder(w,i){
 const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f:'',f=g(0),b=g(1);let m;
 if(/^(taglich|taeglich)$/.test(f))return{n:1,art:'t',je:1};if(/^(wochentlich|woechentlich)$/.test(f))return{n:1,art:'w',je:1};if(f==='monatlich')return{n:1,art:'m',je:1};if(/^(jahrlich|jaehrlich)$/.test(f))return{n:1,art:'j',je:1};
 /* In "weekly report" the word describes the report, in "report weekly" it repeats */
 if(Object.hasOwn(TAKT,f)&&(/[,;:]$/.test(w[i].r)||!/^\p{L}/u.test(b)||/^(at|on|in|by|for|about|from|starting|until|till|til)$/.test(b)))return{n:1,...TAKT[f]};
 if(f==='on'){const z=/^(weekdays|\p{L}+days)$/u.test(b)?wieder(w,i+1):null;return z&&{...z,n:z.n+1}}
 if(f==='werktags'||f==='weekdays')return{n:1,art:'w',je:1,tage:[0,1,2,3,4]};
 const ms=x=>x.endsWith('s')?tagNr(x.slice(0,-1)):-1;if(ms(f)>=0){const t=[ms(f)];let n=1;while(/^(und|and|,)$/.test(g(n))&&ms(g(n+1))>=0){t.push(ms(g(n+1)));n+=2}return{n,art:'w',je:1,tage:t}}
 const jede=/^(jede[nrsm]?|every|each)$/.test(f);
 if((f==='alle'||jede&&f[0]==='e')&&zahl(b)>0&&einheit(g(2))){const u=einheit(g(2)),z=zahl(b);return z>99?null:u==='q'?{n:3,art:'m',je:z*3}:{n:3,art:u,je:z}}
 if(jede){let k=1,je=1;if(Object.hasOwn(OZ,b)){je=OZ[b];k=2}else if((m=/^([2-9]|1\d)(?:\.|nd|rd|th)$/.exec(b))){je=+m[1];k=2}
  const u=einheit(g(k));if(u)return u==='q'?{n:k+1,art:'m',je:je*3}:{n:k+1,art:u,je};if(/^(werktag|weekday)$/.test(g(k)))return{n:k+1,art:'w',je:1,tage:[0,1,2,3,4]};
  const t=[];let n=k;for(;;){const d=w[i+n]&&!w[i+n].fest?wotag(w[i+n],true):-1;if(d<0)break;t.push(d);n++;if(/^(und|and)$/.test(g(n))&&w[i+n+1]&&wotag(w[i+n+1],true)>=0)n++;else if(!/,$/.test(w[i+n-1].r))break}
  return t.length?{n,art:'w',je,tage:[...new Set(t)].sort()}:null}
 return null}
const TAKT={daily:{art:'t',je:1},weekly:{art:'w',je:1},fortnightly:{art:'w',je:2},monthly:{art:'m',je:1},quarterly:{art:'m',je:3},yearly:{art:'j',je:1},annually:{art:'j',je:1}};

/* ==================== Tags ==================== */
P.field({id:'tg',fn:'tags',type:'tags',sec:'Tags and link',name:'Tags',ph:'study errands',help:'Separate several with spaces.',wide:true,col:true,xl:'Tags'});
const tagsVon=x=>x.tg?String(x.tg).split(' ').filter(Boolean):[];
/* [[tag, count]], frequent ones first */
const alleTags=()=>memo('bd-tg',()=>{const m=new Map();for(const x of items())for(const t of tagsVon(x))m.set(t,(m.get(t)||0)+1);return[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en'))});
/* A tag on a goal also applies to everything below it */
const hatTag=(x,t)=>[x,...anc(x)].some(y=>tagsVon(y).includes(t));
badge('tags',(x,wo)=>{if(!x.tg||wo==='zeitplan')return'';const l=tagsVon(x),n=wo==='ziele'?schmal()?1:2:4;return h`${l.slice(0,n).map(t=>h`<button type="button" class="bd-tg" data-act="bd.tagfilter" data-w="${t}" aria-pressed="${S.bdTg===t}" data-tip="${S.bdTg===t?'Clear filter':'Show only #'+t}">#${t}</button>`)}${l.length>n?h`<span class="mk" data-tip="${l.map(t=>'#'+t).join(' ')}">+${l.length-n}</span>`:''}`});
act('bd.tagfilter',b=>{const an=S.bdTg!==b.dataset.w;merk({bdTg:an?b.dataset.w:''});if(an&&!P.VIEW[S.v]?.filter)P.go('ziele')});
P.filter({fn:'tags',id:'bd-tags',chip:()=>S.bdTg&&[S.bdTg==='-'?'Without a tag':'#'+S.bdTg,()=>merk({bdTg:''})],test:x=>{const t=S.bdTg;return!t||(t==='-'?![x,...anc(x)].some(y=>y.tg):hatTag(x,t))},html:()=>{const l=alleTags(),t=S.bdTg||'';if(!l.length&&!t)return'';
 return h`<select class="f" id="bd-ft" aria-label="Tag" data-chg="bd.ft"><option value="">All tags</option><option value="-"${t==='-'?h` selected`:''}>Without a tag</option>${(t&&t!=='-'&&!l.some(z=>z[0]===t)?[[t,0],...l]:l).map(([w,n])=>h`<option value="${w}"${t===w?h` selected`:''}>#${w} (${n})</option>`)}<option value="*">Manage tags</option></select>`}});
chg('bd.ft',e=>{if(e.value==='*'){e.value=S.bdTg||'';tagBlatt();return}merk({bdTg:e.value})});
function tagBlatt(){sheet({title:'Tags',html:()=>{const l=alleTags();return l.length?h`<p class="mut mb">When you filter, a tag on a goal also applies to everything below it.</p>${l.map(([t,n])=>h`<div class="bd-zl"><button type="button" class="ti" data-act="bd.tagzeig" data-w="${t}">#${t}</button><span class="due">${pl(n,'entry','entries')}</span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.tagname" data-w="${t}">Rename</button><button type="button" class="b klein bad" data-act="bd.tagweg" data-w="${t}">Remove</button></span></div>`)}`:h`<p>No tags yet. Type something like #study in the quick entry, or open an entry and add some under “Tags and link”.</p>`}})}
act('bd.tags',()=>tagBlatt());act('bd.tagzeig',b=>{b.closest('dialog').close();merk({bdTg:b.dataset.w});if(!P.VIEW[S.v]?.filter)P.go('ziele')});
/* Replaces a tag everywhere. If the entry already has the new one, the two become one. */
const tagTausch=(a,b)=>items().filter(x=>tagsVon(x).includes(a)).map(x=>[x.id,{...x,tg:P.rein(FELD.tg,tagsVon(x).map(t=>t===a?b:t).filter(Boolean).join(' '))}]);
act('bd.tagname',async b=>{const a=b.dataset.w,n=tagTausch(a,'').length,rg=recs('re/').filter(r=>r.tg===a).length;
 const w=await P.form({title:`Rename #${a}`,text:`Affects ${pl(n,'entry','entries')}. If the new name already exists, the two are merged.${rg?` ${pl(rg,'rule uses','rules use')} this tag. Adjust them afterwards.`:''}`,fields:[{id:'t',name:'New name',type:'text',max:30,pflicht:true,wide:true}],values:{t:a},ok:'Rename',check:w=>{const t=P.rein(FELD.tg,w.t);return!t||t.includes(' ')?'Please enter a single word without spaces.':''}});
 if(!w)return;const t=P.rein(FELD.tg,w.t);if(t===a)return;if(S.bdTg===a){S.bdTg=t;keep()}const da=alleTags().some(z=>z[0]===t);save(tagTausch(a,t),da?`#${a} and #${t} merged`:`#${a} is now called #${t}`)});
act('bd.tagweg',async b=>{const a=b.dataset.w,o=tagTausch(a,'');if(await P.ask({title:`Remove #${a}`,text:`The tag disappears from ${pl(o.length,'entry','entries')}. The entries themselves stay.`,ok:'Remove',bad:true})){if(S.bdTg===a){S.bdTg='';keep()}save(o,`#${a} removed`)}});
/* Choice for one entry: tap, type a new one, apply all together */
P.aktion({fn:'tags',id:'bd-tags',name:'Set tags',run:x=>{const an=new Set(tagsVon(x));
 const inhalt=()=>h`<p class="mut mb">${x.t}</p><div class="chips" role="group" aria-label="Tags">${[...new Set([...an,...alleTags().map(z=>z[0])])].slice(0,80).map(t=>h`<button type="button" class="b klein" data-act="bd.ts" data-w="${t}" aria-pressed="${an.has(t)}">#${t}</button>`)}</div>`;
 const b=sheet({title:'Set tags',html:h`<form data-sub="bd.tsok"><div class="bd-tsl">${inhalt()}</div><label class="fe mt"><span>New tag</span><input class="f" name="neu" maxlength="200" autocomplete="off"></label><div class="row mt"><button type="submit" class="b pri">Apply</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`});
 b.el.tagz={um(t){an.has(t)?an.delete(t):an.add(t);const f=P.fokus($('.bd-tsl',b.el));set($('.bd-tsl',b.el),inhalt());f()},ok(f){const v=it(x.id);b.close();if(v)patch(x.id,{tg:P.rein(FELD.tg,[...an].join(' ')+' '+f.elements.neu.value)},'Tags set')}}}});
act('bd.ts',b=>b.closest('dialog').tagz.um(b.dataset.w));sub('bd.tsok',f=>f.closest('dialog').tagz.ok(f));

/* ==================== Links ==================== */
P.field({id:'lk',fn:'verweise',type:'text',max:1000,sec:'Tags and link',name:'Link',ph:'https://, email address or [[Note]]',wide:true,col:true,xl:'Link'});
/* Turns an input into an address that P.link may open, otherwise '' */
function linkRein(v){
 v=String(v||'').trim().slice(0,1000);const o=/^\[\[([^[\]|]{1,300})(?:\|[^[\]]{0,300})?\]\]$/.exec(v);
 if(o){const va=opt('verweise.vault').trim();return va?P.okUrl(`obsidian://open?vault=${encodeURIComponent(va)}&file=${encodeURIComponent(o[1].trim())}`.replace(/'/g,'%27')):''}
 if(/^www\./i.test(v)||/^[\w.-]{1,200}\.[a-z]{2,12}(\/\S*)?$/i.test(v))v='https://'+v;else if(/^[^\s@:/<>]{1,100}@[\w.-]{1,150}\.[a-z]{2,12}$/i.test(v))v='mailto:'+v;
 return P.okUrl(v.replace(/ /g,'%20'))}
const linkName=u=>{try{if(/^mailto:/i.test(u))return decodeURIComponent(u.slice(7).split('?')[0]);if(/^obsidian:/i.test(u)){const f=/[?&]file=([^&]*)/.exec(u);return f?decodeURIComponent(f[1]).split('/').pop():'Obsidian'}return new URL(u).hostname.replace(/^www\./,'')}catch(_){return'Link'}};
const linkMark=x=>!x.lk?'':P.okUrl(x.lk)?h`<span class="bd-lk" data-tip="${kurz(x.lk,200)}">${P.link(x.lk,linkName(x.lk))}</span>`:h`<span class="mk warnt" data-tip="${kurz(x.lk,200)}\nThis is not an address that can be opened.">Check link</span>`;
badge('verweise',(x,wo)=>['ziele','board'].includes(wo)?linkMark(x):'');hook('zeile','verweise',x=>linkMark(x));
hook('ops','verweise',ops=>{for(const[k,n]of ops)if(n&&n.lk&&!k.includes('/')){const r=linkRein(n.lk);if(r)n.lk=r}});
hook('pruefen','verweise',p=>!p.lk||linkRein(p.lk)?'':/^\[\[/.test(p.lk)?'[[Note]] needs the name of your vault. Enter it under “Features” at “Links”.':'The link cannot be opened. Allowed are addresses with https://, email addresses and notes from Obsidian.');
P.aktion({fn:'verweise',id:'bd-link',name:x=>'Open link: '+kurz(linkName(x.lk),40),test:x=>!!P.okUrl(x.lk),run:x=>{const s=document.createElement('span');set(s,P.link(x.lk,'Link'));s.firstElementChild?.click()}});

/* ==================== Checklist in a step ==================== */
/* A text field for new entries, afterwards the section with checkboxes in the entry takes over */
P.field({id:'cl',fn:'checkliste',type:'area',max:8000,sec:'Checklist',name:'Items, one per line',nur:x=>!x.id,xl:'Checklist'});
const CLN=200,CLM=8000,clAlle=v=>String(v||'').split(/\r?\n/).map(z=>{const m=/^\s*(?:[-*+]\s+)?\[([ xX/-])\]\s?(.*)$/.exec(z);return m?{an:/x/i.test(m[1]),t:m[2].trim()}:{an:false,t:z.replace(/^\s*[-*+]\s+/,'').trim()}}).filter(z=>z.t);
const clText=l=>l.map(z=>(z.an?'[x] ':'[ ] ')+z.t).join('\n');
/* A checklist holds 200 items and 8,000 characters. Returns what fits and the rest. Nothing is ever cut silently: the rest goes into the note, or a message says why it is not possible. */
const clTeilen=l=>{let n=0,i=0;for(;i<l.length&&i<CLN;i++){n+=l[i].t.length+5;if(n>CLM+1)break}return[l.slice(0,i),l.slice(i)]};
const clLies=v=>clTeilen(clAlle(v))[0],CLV='A checklist holds 200 items and 8,000 characters. This is more, so nothing was changed.';
const clRest=l=>l.map(z=>(z.an?'- [x] ':'- ')+z.t).join('\n'),anNotiz=(n,t)=>n&&t?n+'\n'+t:n||t;
const clVon=x=>x.cl?clLies(x.cl):[];
/* Whoever presses "Save" in the entry without adding the typed item means to include it */
let clMit=null;
hook('ops','checkliste',ops=>{for(const[k,n]of ops)if(n&&!k.includes('/')){if(clMit&&clMit.id===k){n.cl=clMit.f(n.cl);clMit=null}if(!n.cl)continue;const[l,r]=clTeilen(clAlle(n.cl));n.cl=clText(l);if(r.length)n.n=anNotiz(n.n,clRest(r))}});
document.addEventListener('submit',e=>{if(e.target.id!=='edf')return;const s=$('#ed .bd-cw'),v=$('#bd-cn',s||e.target)?.value.trim(),r=s&&$('.bd-ct',s);clMit=s&&(v||r)?{id:s.dataset.id,f:r?()=>r.value:cl=>(cl?cl+'\n':'')+v}:null},true);
document.addEventListener('submit',()=>{const m=clMit;clMit=null;if(m&&!$('#ed').open&&it(m.id))patch(m.id,{cl:m.f(it(m.id).cl)},'Saved')});
const clPunkte=(x,l)=>l.map((z,i)=>h`<label class="bd-cp${z.an?' done':''}"><input type="checkbox" class="kl" data-chg="bd.cl" data-id="${x.id}" data-i="${i}" data-k="cl${i}|${x.id}"${z.an?h` checked`:''}${P.dis()}><span>${z.t}</span></label>`);
badge('checkliste',(x,wo)=>{const l=clVon(x);if(!l.length||wo==='zeitplan')return'';const n=l.filter(z=>z.an).length,auf=!!S.bdCa?.[x.id];
 return h`<button type="button" class="mk bd-cz${n===l.length?' gutt':''}" data-act="bd.clauf" data-id="${x.id}" data-k="cz${x.id}" aria-expanded="${auf}" aria-label="Checklist, ${n} of ${l.length} done" data-tip="${auf?'Collapse':'Expand'} checklist">${n}/${l.length}</button>${auf?h`<span class="bd-cl" role="group" aria-label="Checklist">${clPunkte(x,l)}</span>`:''}`});
act('bd.clauf',b=>{const m={...(S.bdCa||{})},i=b.dataset.id;m[i]?delete m[i]:m[i]=1;merk({bdCa:m})});
chg('bd.cl',e=>{const x=it(e.dataset.id),l=x?clVon(x):[],z=l[+e.dataset.i];if(!z)return;z.an=e.checked;patch(x.id,{cl:clText(l)},z.an?'Item checked off':'Item open again')});
P.column({fn:'checkliste',id:'bd-cl',name:'Checklist',html:x=>{const l=clVon(x);return l.length?h`<span class="mut">${l.filter(z=>z.an).length} of ${l.length}</span>`:''},sort:x=>clVon(x).filter(z=>!z.an).length});
let clRoh='';
const clTeil=x=>{const l=clVon(x),n=l.filter(z=>z.an).length;return h`<h3>Checklist${l.length?h` <span class="mut">${n} of ${l.length} done</span>`:''}</h3>
 ${clRoh===x.id?h`<label class="fe"><span>One item per line, done items with [x]</span><textarea class="f bd-ct" rows="${clamp(l.length+1,4,12)}">${x.cl||''}</textarea></label><p class="bad" role="alert" data-clv></p><div class="row mt"><button type="button" class="b klein pri" data-act="bd.clroh" data-id="${x.id}" data-w="ok">Apply</button><button type="button" class="b klein" data-act="bd.clroh" data-id="${x.id}">Cancel</button></div>`
 :h`${l.map((z,i)=>h`<div class="bd-cr">${clPunkte(x,l)[i]}<button type="button" class="zu" data-act="bd.clweg" data-id="${x.id}" data-i="${i}" aria-label="Remove ${z.t}"${P.dis()}></button></div>`)}<div class="row bd-cn"><input class="f" id="bd-cn" data-id="${x.id}" placeholder="${l.length?'Another item':'First item, for example copy documents'}" aria-label="New item" autocomplete="off"${P.dis()}><button type="button" class="b" data-act="bd.cldazu" data-id="${x.id}"${P.dis()}>Add</button>${l.length?h`<button type="button" class="b klein" data-act="bd.clroh" data-id="${x.id}" data-w="an">Edit as text</button>`:''}</div><p class="bad" role="alert" data-clv></p>`}`};
slot('dialog','checkliste',x=>{clRoh='';return kids(x.id).length&&!x.cl?'':h`<section class="bd-cw" data-id="${x.id}">${clTeil(x)}</section>`});
const clNeu=()=>{const s=$('#ed .bd-cw'),x=s&&it(s.dataset.id);if(!x)return;const f=P.fokus(s),v=$('#bd-cn',s)?.value||'';set(s,clTeil(x));const i=$('#bd-cn',s);if(i&&v)i.value=v;f()};
hook('saved','checkliste',()=>{if($('#ed').open&&!$('#ed .bd-ct'))clNeu()});
/* Several lines at once become several items */
const clVoll=()=>{const e=$('#ed [data-clv]');if(e){e.textContent=CLV;e.scrollIntoView({block:'nearest'})}return false};
const clDazu=(id,text)=>{const x=it(id),n=clAlle(text);if(!x||!n.length)return false;const l=[...clVon(x),...n];if(clTeilen(l)[1].length)return clVoll();return patch(id,{cl:clText(l)},n.length>1?`${n.length} items added`:'Item added')};
/* The field is only cleared once the item is saved */
const clFeld=(id,text,i=$('#bd-cn'))=>{const v=i.value;i.value='';if(!clDazu(id,text??v)){const j=$('#bd-cn');if(j)j.value=v}$('#bd-cn')?.focus()};
act('bd.cldazu',b=>clFeld(b.dataset.id));
act('bd.clweg',b=>{const x=it(b.dataset.id),l=x?clVon(x):[];l.splice(+b.dataset.i,1);if(x)patch(x.id,{cl:clText(l)},'Item removed')});
act('bd.clroh',b=>{const x=it(b.dataset.id),t=$('#ed .bd-ct');if(!x)return;if(b.dataset.w==='ok'&&t){const[l,r]=clTeilen(clAlle(t.value));if(r.length)return clVoll();clRoh='';patch(x.id,{cl:clText(l)},'Checklist changed')}else clRoh=b.dataset.w==='an'?x.id:'';clNeu();(clRoh?$('#ed .bd-ct'):$('#bd-cn'))?.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bd-cn'&&!e.isComposing){e.preventDefault();e.stopPropagation();clFeld(e.target.dataset.id)}});
document.addEventListener('paste',e=>{if(e.target.id!=='bd-cn')return;const t=e.clipboardData?.getData('text/plain')||'';if(!/\n/.test(t.trim()))return;e.preventDefault();clFeld(e.target.dataset.id,t)});

/* ==================== Hide completed ==================== */
P.filter({fn:'ohnefertig',id:'bd-of',chip:()=>S.bdOf&&['Completed hidden',()=>merk({bdOf:0})],test:x=>!S.bdOf||!done(x),html:()=>h`<label class="chk"><input type="checkbox" id="bd-of" data-chg="bd.of"${S.bdOf?h` checked`:''}>Hide completed</label>`});
chg('bd.of',e=>merk({bdOf:e.checked?1:0}));

/* ==================== Round button: enter and search ====================
   One window with one line and two modes: "Add new" (schnell) and "Search" (befehle). Both share the text. */
let pal=null,wahl=null;
const palArten=()=>({...(on('schnell')?{neu:'Add new'}:{}),...(on('befehle')?{such:'Search'}:{})});
slot('schwebend','',()=>{if(wahlDa())return wahlLeiste();const a=palArten(),n=Object.keys(a);if(!n.length||!P.loaded)return'';const t=n.length>1?'Add new or search':n[0]==='neu'?'Quick add':'Search';
 return h`<button type="button" class="bd-fab${n[0]==='neu'?'':' su'}" data-act="bd.auf" data-k="fab" aria-label="${t}" data-tip="${t}${on('kuerzel')&&on('schnell')?'\nKey N':''}${on('befehle')?'\nSearch with Ctrl+K':''}"></button>`});
/* "New entry" in the header opens the same window, the full form is there under "All fields" */
hook('neu','schnell',()=>palAuf('neu'));
act('bd.auf',()=>palAuf(Object.keys(palArten())[0]));act('bd.such',()=>palAuf('such'));act('bd.neu',()=>palAuf('neu'));
/* Button and selection bar make room for other floating bars, for example the running timer. The button rises above a message, the message above the selection bar. */
const ausweichen=()=>{const s=$('#schwebend'),f=s&&$('.bd-fab,.bd-wb',s);if(!f)return;const R=document.documentElement.style,wb=f.matches('.bd-wb'),hoch=r=>Math.ceil(innerHeight-r.top),px=(k,v)=>R.setProperty(k,v+'px'),m=$('#toast'),t=m.getBoundingClientRect();
 let o=0;for(const e of s.children)if(e!==f){const r=e.getBoundingClientRect();if(r.height>0&&r.height<innerHeight/2&&r.top>innerHeight/2&&(wb||r.right>innerWidth-92))o=Math.max(o,hoch(r))}px('--bd-u',o);
 if(wb)px('--bd-w',hoch(f.getBoundingClientRect()));px('--bd-t',!wb&&!m.hidden&&t.height&&t.top>innerHeight/2&&t.right>f.getBoundingClientRect().left-6?hoch(t):0)};
hook('draw','',ausweichen);addEventListener('resize',ausweichen);hook('start','',()=>new ResizeObserver(ausweichen).observe($('#toast')));
/* What is typed but not added yet stays if the window closes by accident. Only on this device. */
const entwurf=t=>{t=t.trim()?t:undefined;if(S.bdEw!==t){S.bdEw=t;keep()}};
const palMerk=p=>{const q=p.art==='neu'?p.q:p.nq||'';if(!p.weg&&(q.trim()||p.ew&&p.art==='neu'))entwurf(q)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pal)palMerk(pal)});
function palAuf(art,o={}){
 const A=palArten();if(!Object.hasOwn(A,art))art=Object.keys(A)[0];if(!art)return;
 if(pal?.bl?.el.open){if(o.q!==undefined)pal.q=pal.i.value=o.q;Object.assign(pal,o.z||{});palArt(art);pal.i.select();return}
 if($('dialog[open]'))return;
 const p=pal={art,q:o.q||'',l:[],sel:0,akt:null,aus:new Set(),ziel:null,b:'',vals:{},vor:[],vi:0,zu:'',meld:'',fest:!!o.z,...(o.z||{})};
 p.bl=sheet({title:'Enter and search',cls:'bd-pal',onClose:()=>{visualViewport?.removeEventListener('resize',mass);visualViewport?.removeEventListener('scroll',mass);palMerk(p);if(pal===p)pal=null},
  html:h`<input class="f" id="bd-q" type="text" autofocus autocomplete="off" autocapitalize="sentences" spellcheck="false" maxlength="3000" value="${p.q}" data-inp="bd.q"><div id="bd-erg" role="listbox" aria-label="Results"></div><div id="bd-neu"></div>`});
 const el=p.bl.el,mass=()=>{const v=visualViewport;if(v){el.style.setProperty('--bd-h',Math.round(v.height)+'px');el.style.setProperty('--bd-o',Math.round(v.offsetTop)+'px')}};mass();visualViewport?.addEventListener('resize',mass);visualViewport?.addEventListener('scroll',mass);
 p.i=$('#bd-q',el);p.kopf=document.createElement('div');p.kopf.className='bd-ps';$('.bk',el).insertBefore(p.kopf,$('.bk .zu',el));
 /* A tap on a button does not take the keyboard away */
 if(P.grob)el.addEventListener('mousedown',e=>{if(document.activeElement===p.i&&!e.target.closest('input,select,textarea,summary'))e.preventDefault()});
 if(kannSprechen()){const m=document.createElement('button');Object.assign(m,{type:'button',className:'bd-mik'});m.dataset.act='bd.mik';m.setAttribute('aria-label','Speak');p.i.after(m)}
 el.addEventListener('keydown',palTaste);el.addEventListener('pointermove',e=>{const z=e.pointerType!=='touch'&&(e.movementX||e.movementY)&&e.target.closest('.bd-op');if(z&&+z.dataset.i!==p.sel)palWahl(+z.dataset.i,false)});
 palArt(art);p.i.focus();if(p.q&&!p.alt)p.i.setSelectionRange(p.q.length,p.q.length)}
/* Speech becomes text in the same line. The app hands it over, a browser would send the sound away. */
const kannSprechen=()=>!!P.mod.system?.kannSprechen?.();
async function sprich(){if(!kannSprechen())return;if(!pal)palAuf('neu');const t=String(await P.mod.system.sprich()||'').trim();if(!t||!pal)return;pal.q=pal.i.value=(pal.i.value.trim()+' '+t).trim().slice(0,3000);pal.alt=false;palNeu()}
act('bd.mik',()=>sprich());
function palArt(art){const p=pal,i=p.i,A=palArten();p.art=art;p.akt=null;p.sel=0;p.bl.el.dataset.art=art;
 set(p.kopf,Object.keys(A).length>1?seg('bd.art',A,art,'What would you like to do'):h`<b>${A[art]}</b>`);
 const s=art==='such';i.placeholder=s?'Entry, view or command':'What needs to be done?';i.setAttribute('aria-label',s?'Search':'New entry in one line');i.setAttribute('enterkeyhint',s?'go':'done');
 for(const[k,v]of Object.entries({role:'combobox','aria-expanded':'true','aria-controls':'bd-erg','aria-autocomplete':'list'}))s?i.setAttribute(k,v):i.removeAttribute(k);if(!s)i.removeAttribute('aria-activedescendant');
 $('#bd-erg').hidden=!s;$('#bd-neu').hidden=s;if(!s&&!p.q&&!p.fest&&typeof S.bdEw==='string'&&S.bdEw){p.q=i.value=S.bdEw;p.ew=p.alt=true;i.select()}palNeu()}
const palNeu=()=>{if(pal)pal.art==='such'?palSuche():palZeile()};
act('bd.art',b=>{palArt(b.dataset.w);pal.i.focus()});
inp('bd.q',e=>{if(!pal)return;pal.q=e.value;pal.sel=0;pal.zu='';pal.meld='';pal.alt=false;palNeu()});
/* When data arrives from the other device while the window is open */
hook('draw','',()=>{if(pal&&!pal.akt)palNeu()});

/* ---- Search ---- */
const index=()=>memo('bd-ix',()=>items().map(x=>({x,z:falte(x.t),p:falte(pfad(x)+' '+(x.tg?'#'+x.tg.split(' ').join(' #'):'')),ab:done(x)?14:parked(x)?20:x.p?0:-5})));
function befehlListe(){
 const l=[],b=(name,run,sub='',k='')=>l.push({name,run,sub,k});
 for(const c of P.aktiv(P.CMD))b(c.name,c.run);
 b('New entry with all fields',()=>P.openEd(null));
 if(P.undo.length)b('Undo: '+(P.undo[P.undo.length-1].label||'last change'),P.doUndo,'','Ctrl+Z');if(P.redo.length)b('Redo: '+(P.redo[P.redo.length-1].label||'last change'),P.doRedo,'','Ctrl+Y');
 if(S.q||S.a||S.y||S.bdTg)b('Reset search and filters',()=>{S.bdTg='';filtern({q:'',a:'',y:''})});
 b(S.p?'Hide parked':'Show parked',()=>filtern({p:!S.p}));if(on('ohnefertig'))b(S.bdOf?'Show completed again':'Hide completed',()=>merk({bdOf:S.bdOf?0:1}));
 for(const[k,t]of Object.entries(AREA))if(S.a!==k)b(`Show only ${t}`,()=>{filtern({a:k});if(!P.VIEW[S.v]?.filter)P.go('ziele')},'Filter by area');
 b('Expand all goals',()=>{for(const x of items())if(kids(x.id).length)S.open[x.id]=1;keep();P.go('ziele');later()});b('Collapse all goals',()=>{S.open={};keep();P.go('ziele');later()});
 b('Copy plan for Excel',()=>P.export.tsv());b('Download plan as a CSV file',()=>P.export.csv());b('Download dates for calendar',()=>P.export.ics());b('Download backup',()=>$('#c-save').click());b('Storage and connection',()=>$('#mem').click());
 b('Switch features on and off',()=>P.go('funktionen'));b('Show another look',()=>$('#lk').click());b(document.documentElement.dataset.mv==='aus'?'Turn motion on':'Turn motion off',()=>$('#mv').click());
 return l}
const ansichtListe=()=>Object.values(P.NAV).flatMap(n=>P.views(n.id).map(i=>({name:P.VIEW[i].name,sub:P.VIEW[i].name===n.name?'':n.name,id:i})));
function palGruppen(q){
 const G=[],dazu=(name,l,max=99)=>{if(l.length)G.push({name,l:l.slice(0,max),s:Math.max(...l.map(z=>z.s||0))})},E=(x,st,s)=>({art:'e',x,name:x.t,sub:pfad(x)||AREA[area(x)],st,s,run:()=>{vorn('bdZl',x.id,8);P.openEd(x.id)}});
 const an=(l,f)=>l.sort((a,b)=>b.s-a.s).map(f),V=z=>({art:'v',name:z.name,sub:z.sub,st:z.st,s:z.s,run:()=>P.go(z.id),nach:z.id===S.v?h`<span class="due">here</span>`:''}),B=z=>({art:'b',name:z.name,sub:z.sub,st:z.st,s:z.s,run:z.run,nach:z.k?h`<kbd>${z.k}</kbd>`:''});
 if(!q){const zl=(Array.isArray(S.bdZl)?S.bdZl:[]).map(it).filter(Boolean).slice(0,5);if(zl.length)dazu('Opened last',zl.map(x=>E(x)));else dazu('Up next',P.s.naechste().slice(0,4).map(x=>E(x)));
  if(on('ansichten'))dazu('Saved views',anListe().map(a=>({art:'v',name:a.t,sub:P.VIEW[a.v]?.name,run:()=>anHol(a.id)})),6);dazu('Commands',befehlListe().map(B),9);dazu('Views',ansichtListe().map(V));return G}
 const ws=worte(q),zl=Array.isArray(S.bdZl)?S.bdZl:[],pass=(l,plusP,text)=>{const r=[];for(const z of l){const p=punkte(ws,falte(z.name),text?falte(text(z)||''):'');if(p)r.push({...z,st:p[1],s:p[0]+plusP})}return r};
 let e=[];for(const z of index()){const p=punkte(ws,z.z,z.p);if(p){const k=zl.indexOf(z.x.id);e.push({x:z.x,st:p[1],s:p[0]-z.ab+(k<0?0:8-k)})}}
 let nahe=false;if(!e.length){const lang=ws.map(w=>w[0]);if(lang.some(w=>w.length>3)){for(const z of index()){const W=z.z.split(/[^\p{L}\p{N}]+/u);if(lang.every(w=>W.some(t=>t===w||t.startsWith(w)||w.length>3&&(fastGleich(w,t,w.length>7?2:1)||t.length>w.length&&fastGleich(w,t.slice(0,w.length),1)))))e.push({x:z.x,st:[],s:30-z.ab/4})}nahe=e.length>0}}
 const n=e.length;dazu(nahe?'Similar spelling':'Entries',an(e,z=>E(z.x,z.st,z.s)),8);
 dazu('Views',an(pass(ansichtListe(),6),V),5);if(on('ansichten'))dazu('Saved views',an(pass(anListe().map(a=>({...a,name:a.t})),6),a=>({art:'v',name:a.name,st:a.st,s:a.s,run:()=>anHol(a.id)})),5);
 dazu('Commands',an(pass(befehlListe(),2),B),6);
 dazu('Features',an(pass(Object.values(P.FN),-14,q.length>2?f=>f.text:null),f=>({art:'f',name:f.name,sub:f.text,st:f.st,s:f.s,nach:h`<span class="due${P.swi(f)?' gut':''}">${P.swi(f)?'on':'off'}</span>`,run:()=>P.schalte([f.id],!P.swi(f)),wort:P.swi(f)?'Switch off':'Switch on'})),4);
 G.sort((a,b)=>b.s-a.s);const ql=q.trim().toLowerCase(),m=n>8?items().filter(x=>P.s.treffer(x,ql)).length:0,mehr=[];
 if(m)mehr.push({art:'b',name:`Show all results for “${kurz(q.trim(),30)}” in goals`,run:()=>{filtern({q:q.trim()});P.go('ziele')}});
 if(on('schnell'))mehr.push({art:'n',name:`Add “${kurz(q.trim(),50)}” as new`,bleibt:true,run:()=>{palArt('neu');pal.i.focus()}});
 if(mehr.length)G.push({name:G.length?'Also':'Nothing found',l:mehr});return G}
/* What can be done with an entry */
function palAktionen(x){const l=[{name:'Open',run:()=>P.openEd(x.id)}],f=done(x);
 if(!parked(x))l.push({name:f?'Reopen':kids(x.id).length?`Done, with ${desc(x).length} sub-items`:'Done',run:()=>P.setSt(x.id,f?'offen':'fertig')});
 l.push({name:'Show in goals',run:()=>zeig(x.id)});if(ebene(x)<2)l.push({name:'Add sub-item',bleibt:on('schnell'),run:()=>{if(!on('schnell'))return P.openEd(null,x.id);pal.ziel=x.id;pal.q=pal.i.value='';palArt('neu');pal.i.focus()}});
 return[...l,...P.aktionen(x).map(a=>({name:a.name,run:()=>a.run(x)}))].map(z=>({art:'b',...z}))}
function palSuche(){
 const p=pal,x=p.akt&&it(p.akt),q=p.q.trim();let G;
 if(x){const ws=worte(q);G=[{name:x.t,l:palAktionen(x).map(z=>{const r=ws.length?punkte(ws,falte(z.name)):[0,[]];return r&&{...z,st:r[1]}}).filter(Boolean)}]}else G=palGruppen(q);
 p.l=G.flatMap(g=>g.l);p.sel=clamp(p.sel,0,Math.max(0,p.l.length-1));let i=0;
 set($('#bd-erg'),h`${x?h`<button type="button" class="b klein bd-zk" data-act="bd.zurueck">Back to search</button>`:''}${G.map(g=>h`<div role="group" aria-label="${g.name}"><p class="bd-og" aria-hidden="true">${g.name}</p>${g.l.map(z=>{const k=i++;return h`<div class="bd-op" role="option" id="bd-o${k}" aria-selected="${k===p.sel}" data-act="bd.op" data-i="${k}"${z.x?h` style="${col(z.x)}"`:''}>${z.x?h`<span class="pt"></span>`:h`<span class="bd-oi ${{v:'iv',f:'if',n:'in'}[z.art]||'ib'}" aria-hidden="true"></span>`}<span class="bd-on"><span>${hell(z.name,z.st)}</span>${z.sub?h`<small>${kurz(z.sub,110)}</small>`:''}</span>${z.x&&z.x.e?h`<span class="due${late(z.x)?' late':''}">${done(z.x)?'done':fD(z.x.e)}</span>`:''}${z.nach||''}${z.x?h`<button type="button" class="bd-oa" tabindex="-1" data-act="bd.opakt" data-i="${k}" aria-label="Actions for ${z.name}"></button>`:''}</div>`})}</div>`)}${p.l.length?'':h`<p class="mut">Nothing found.</p>`}<p class="bd-hi">${x?'Enter runs the action, Esc goes back.':'Arrow keys select, Enter opens, Tab shows what you can do with an entry.'}</p>`);
 palWahl(p.sel)}
function palWahl(i,roll=true){const p=pal,e=$('#bd-erg');p.sel=i;for(const o of $$('.bd-op',e))o.setAttribute('aria-selected',+o.dataset.i===i);const o=$('#bd-o'+i);p.l.length?p.i.setAttribute('aria-activedescendant','bd-o'+i):p.i.removeAttribute('aria-activedescendant');if(roll&&o){if(!i)e.scrollTop=0;else o.scrollIntoView({block:'nearest'})}}
function palTu(i){const p=pal,z=p.l[i];if(!z)return;if(z.bleibt)return z.run();p.bl.close();z.run()}
const palInAkt=i=>{const p=pal,z=p.l[i];if(!z?.x)return false;p.akt=z.x.id;p.qv=p.q;p.sv=i;p.q=p.i.value='';p.sel=0;p.i.placeholder='Search actions';palSuche();p.i.focus();return true};
const palRaus=()=>{const p=pal;p.akt=null;p.q=p.i.value=p.qv||'';p.sel=p.sv||0;p.i.placeholder='Entry, view or command';palSuche();p.i.focus()};
act('bd.op',(b,e)=>{e.stopImmediatePropagation();palTu(+b.dataset.i)});act('bd.opakt',(b,e)=>{e.stopImmediatePropagation();palInAkt(+b.dataset.i)});act('bd.zurueck',()=>palRaus());
function palTaste(e){
 const p=pal;if(!p||e.isComposing)return;const k=e.key,feld=e.target===p.i,strg=e.ctrlKey||e.metaKey;if(!feld&&!(k==='Escape'&&p.akt))return;const weg=()=>{e.preventDefault();e.stopPropagation()};
 if(p.art==='such'){const n=p.l.length;
  if(k==='ArrowDown'||k==='ArrowUp'){weg();if(n)palWahl((p.sel+(k==='ArrowDown'?1:-1)+n)%n)}else if(k==='PageDown'||k==='PageUp'){weg();if(n)palWahl(clamp(p.sel+(k==='PageDown'?6:-6),0,n-1))}
  else if(k==='Enter'){weg();palTu(p.sel)}else if(k==='Tab'&&!e.shiftKey&&!p.akt){if(palInAkt(p.sel))weg()}else if(k==='ArrowRight'&&!p.akt&&!strg&&p.i.selectionStart===p.i.value.length&&p.q){if(palInAkt(p.sel))weg()}
  else if(p.akt&&(k==='Escape'||k==='Backspace'&&!p.i.value)){weg();palRaus()}return}
 const vor=p.vor.length;
 if(vor&&(k==='ArrowDown'||k==='ArrowUp')){weg();p.vi=(p.vi+(k==='ArrowDown'?1:-1)+vor)%vor;palVor()}
 else if(vor&&(k==='Enter'&&!strg&&!e.shiftKey||k==='Tab'&&!e.shiftKey)){weg();palNimm(p.vi)}
 else if(vor&&k==='Escape'){weg();p.zu=p.vt;p.vor=[];palVor()}
 else if(k==='Enter'){weg();anlegen(strg||e.shiftKey)}}

/* ---- Add new ---- */
/* Where does the entry go? A goal in the text comes before the chosen one, then the setting. */
function wohin(p,r){const id=r.v.ziel||p.ziel,x=id?it(id):null;if(x&&ebene(x)<2)return{id:x.id,name:x.t,x};if(id===EINGANG)return{id,name:'Inbox'};if(id==='')return{id,name:'Separate goal'};
 const w=opt('schnell.wohin'),l=w==='zuletzt'&&letzteZiele()[0],e=it(EINGANG);if(l)return{id:l.id,name:l.t,x:l};if(w==='ziel'||e&&ebene(e)>1)return{id:'',name:'Separate goal'};return{id:EINGANG,name:e?e.t:'Inbox',x:e}}
const letzteZiele=()=>(Array.isArray(S.bdPl)?S.bdPl:[]).map(it).filter(x=>x&&ebene(x)<2&&!parked(x));
function palZeile(){
 const p=pal,i=p.i,bis=i.value.slice(0,i.selectionStart??i.value.length);p.nq=p.q;p.r=lies(p.q,{aus:p.aus});p.vor=[];p.vi=0;p.vt='';let m=/(^|\s)@([^@]{0,60})$/.exec(bis);
 if(m&&!m[2].endsWith(' ')){const q=m[2].replace(/["„“”]/g,'').replace(/_/g,' ');let l=q?zielSuche(q,6).filter(z=>z.s>=20):[...letzteZiele().map(x=>({x})),...kids('').filter(x=>!parked(x)&&!done(x)).map(x=>({x}))].filter((z,k,a)=>a.findIndex(y=>y.x===z.x)===k).slice(0,6);
  if(l.length&&falte(q)!==falte(l[0].x.t)){p.vt=m[2];p.va=m.index+m[1].length;p.vor=l.map(z=>({x:z.x,name:z.x.t,sub:pfad(z.x),st:z.st}))}}
 else if(on('tags')&&(m=/(^|\s)#([\p{L}\p{N}_/-]{0,30})$/u.exec(bis))){const q=falte(m[2]),l=alleTags().filter(([t])=>falte(t).startsWith(q)).slice(0,6);if(l.length&&!(m[2]&&l.some(([t])=>t===m[2].toLowerCase()))){p.vt='#'+m[2];p.va=m.index+m[1].length;p.vor=l.map(([t,n])=>({tag:t,name:'#'+t,sub:pl(n,'entry','entries'),st:Array.from({length:q.length},(_,k)=>k+1)}))}}
 if(p.vt===p.zu&&p.zu)p.vor=[];p.ve=bis.length;palVor()}
const BSP=['Read chapter tomorrow 2h','Hand in documents by 3 May #paperwork','Check invoices in 2 weeks 90min'];
/* On the phone the window is a sheet above the keyboard: the line, below it chips for date, hours and goal, then the buttons. A chip unfolds its choices in place, so the keyboard stays. */
const nurZeile=(p,k)=>{const l=p.r.teile.filter(t=>t.k.startsWith(k+':'));for(const t of l)p.q=p.q.replace(t.roh,'');if(l.length)p.i.value=p.q=p.q.replace(/ {2,}/g,' ').trim()};
const palEng=(p,r,z,v,vorl,oben,vorschau)=>{
 const h0=today(),so=addD(montag(h0),6),an=p.wahl,ch=(k,t,da)=>h`<button type="button" class="chip${da?' an':''}" data-act="bd.pw" data-w="${k}" data-k="pw${k}" aria-expanded="${an===k}">${t}</button>`;
 const tage=[['Today',h0],['Tomorrow',addD(h0,1)],...(so>addD(h0,1)?[['Sunday',so]]:[]),['Next Monday',addD(so,1)],['In two weeks',addD(h0,14)],['In a month',addM(h0,1)]],std=[.25,.5,1,1.5,2,3,4,6,8];
 return h`${oben}${vorl}${vorschau}
 ${an==='e'?h`<div class="chips bd-pw" role="group" aria-label="Due">${tage.map(([t,d])=>h`<button type="button" class="chip" data-act="bd.pe" data-w="${d}" aria-pressed="${v.e===d}">${t}</button>`)}<label class="chip bd-pd">Another day<input type="date" value="${v.e||h0}" data-chg="bd.pd" aria-label="Another day"></label>${v.e?h`<button type="button" class="chip" data-act="bd.pe" data-w="">No date</button>`:''}</div>`
 :an==='h'?h`<div class="chips bd-pw" role="group" aria-label="Hours">${std.map(n=>h`<button type="button" class="chip" data-act="bd.ph" data-w="${n}" aria-pressed="${+v.h===n}">${n<1?n*60+' min':fN(n)+' h'}</button>`)}${v.h?h`<button type="button" class="chip" data-act="bd.ph" data-w="0">No estimate</button>`:''}</div>`
 :an==='z'?h`<div class="chips bd-pw" role="group" aria-label="Goes into">${[[EINGANG,it(EINGANG)?.t||'Inbox'],...letzteZiele().slice(0,4).filter(x=>x.id!==EINGANG).map(x=>[x.id,x.t]),['','Separate goal']].map(([i,t])=>h`<button type="button" class="chip" data-act="bd.wohin" data-w="${i}" aria-pressed="${z.id===i}">${kurz(t,28)}</button>`)}<button type="button" class="chip" data-act="bd.wohinwahl">All goals</button>${z.id===''?h`<select class="f" aria-label="Area" data-chg="bd.nb">${Object.entries(AREA).map(([k,t])=>h`<option value="${k}"${(p.b||S.a||'leben')===k?h` selected`:''}>${t}</option>`)}</select>`:''}</div>`
 :an==='m'?h`<div class="bd-pw bd-pm"><button type="button" class="mz" data-act="bd.voll">All fields</button>${on('listeneingabe')?h`<button type="button" class="mz" data-act="bd.einf">Paste a list</button>`:''}${on('vorlagen')?h`<button type="button" class="mz" data-act="bd.vorl">Insert template</button>`:''}<details data-auf="bd-versteht"${P.auf('bd-versteht')}><summary>What the line understands</summary><dl class="bd-dl">${versteht().map(([a,b])=>h`<dt>${a}</dt><dd>${b}</dd>`)}</dl></details></div>`:''}
 <div class="chips bd-pc" role="group" aria-label="Details">${ch('e',v.e?fDj(v.e):'Date',v.e)}${ch('h',v.h?fN(v.h)+' h':'Hours',v.h)}${ch('z',kurz(z.name,24),z.id!==EINGANG)}${ch('m','More',false)}</div>
 ${p.fehl?h`<p class="late" role="alert">${p.fehl}</p>`:''}
 <div class="bd-kn"><button type="button" class="b" data-act="bd.anlegen" data-w="1">Add and next</button><button type="button" class="b pri" data-act="bd.anlegen">Add</button></div>`};
act('bd.pw',b=>{const p=pal;p.wahl=p.wahl===b.dataset.w?'':b.dataset.w;palVor()});
const palSetz=(k,w)=>{const p=pal;nurZeile(p,k);if(w)p.vals={...p.vals,[k]:w};else{const{[k]:_,...r}=p.vals;p.vals=r}p.wahl='';palZeile()};
act('bd.pe',b=>palSetz('e',b.dataset.w));act('bd.ph',b=>palSetz('h',+b.dataset.w));chg('bd.pd',e=>{if(okD(e.value))palSetz('e',e.value)});
const palVor=()=>{
 const p=pal,r=p.r,z=wohin(p,r),leer=!p.q.trim(),v={...p.vals,...r.v},wahlZ=[...new Map([z.x&&z.id!==EINGANG?[z.id,z.x]:null,...letzteZiele().map(x=>[x.id,x])].filter(Boolean)).values()].slice(0,schmal()?2:3);
 const kn=(id,t,an)=>h`<button type="button" class="b klein" data-act="bd.wohin" data-w="${id}" data-k="wo${id}" aria-pressed="${an}">${kurz(t,schmal()?22:30)}</button>`;
 const chip=(k,art,w)=>h`<span class="chip"><span><i>${art}</i> ${w}</span><button type="button" data-act="bd.chip" data-w="${k}" aria-label="Do not apply ${art} ${w}"></button></span>`;
 if(kleinPal()){const vorl=p.vor.length?h`<div class="bd-vl" role="listbox" aria-label="Suggestions">${p.vor.slice(0,4).map((o,i)=>h`<div class="bd-op" role="option" aria-selected="${i===p.vi}" data-act="bd.nimm" data-i="${i}"${o.x?h` style="${col(o.x)}"`:''}>${o.x?h`<span class="pt"></span>`:''}<span class="bd-on"><span>${hell(o.name,o.st)}</span>${o.sub?h`<small>${o.sub}</small>`:''}</span></div>`)}</div>`:'';
  const oben=h`${p.alt?h`<p class="bd-me alt"><span>Not added yet</span><button type="button" class="b klein" data-act="bd.leer">Clear</button></p>`:''}${p.meld?h`<p class="bd-me" role="status"><span>${p.meld}</span><button type="button" class="b klein" data-act="bd.zuruecknehmen">Undo</button></p>`:''}`;
  /* What the line has understood, only if there is something besides the name */
  const mehrT=r.teile.filter(t=>!(/^[hp]:/.test(t.k)||/^e:/.test(t.k)&&!r.v.s)),vs=!leer&&(r.teile.length||r.hinw.length)?h`<div class="bd-vs" style="${z.x?col(z.x):col(p.b||S.a||'leben')}"><p class="bd-vt">${r.t||h`<span class="mut">The name is still missing</span>`}</p>${mehrT.length?h`<div class="chips" aria-label="Understood as">${mehrT.map(t=>chip(t.k,t.art,t.wert))}</div>`:''}${r.hinw.map(n=>h`<p class="mut bd-hn">${n.t}${n.fn?h` <button type="button" class="b klein" data-act="bd.fnan" data-w="${n.fn}">Switch on</button>`:''}</p>`)}</div>`:'';
  const warn=v.s&&v.e&&v.s>v.e?h`<p class="late">The start is after the end.</p>`:v.e&&v.e<today()?h`<p class="late">The date is in the past.</p>`:z.x&&parked(z.x)&&z.id!==EINGANG?h`<p class="mut">“${z.name}” is parked. The entry only appears with “Show parked”.</p>`:'';
  const bsp=leer&&!p.meld&&!p.alt&&!p.wahl?h`<p class="mut bd-ps1">For example: ${BSP[new Date().getDate()%BSP.length]}</p>`:'';
  set($('#bd-neu'),palEng(p,r,z,v,vorl,oben,h`${vs}${warn}${bsp}`));p.fehl='';return}
 set($('#bd-neu'),h`${p.vor.length?h`<div class="bd-vl" role="listbox" aria-label="Suggestions">${p.vor.map((o,i)=>h`<div class="bd-op" role="option" aria-selected="${i===p.vi}" data-act="bd.nimm" data-i="${i}"${o.x?h` style="${col(o.x)}"`:''}>${o.x?h`<span class="pt"></span>`:''}<span class="bd-on"><span>${hell(o.name,o.st)}</span>${o.sub?h`<small>${o.sub}</small>`:''}</span></div>`)}<p class="bd-hi">Enter accepts the suggestion, Esc closes the list.</p></div>`:''}
 ${p.alt?h`<p class="bd-me alt"><span>Not added yet</span><button type="button" class="b klein" data-act="bd.leer">Clear</button></p>`:''}
 ${p.meld?h`<p class="bd-me" role="status"><span>${p.meld}</span><button type="button" class="b klein" data-act="bd.zuruecknehmen">Undo</button></p>`:''}
 ${leer&&!Object.keys(p.vals).length?p.meld?'':h`<div class="bd-bs"><p class="mut">Write in one line what needs to be done. Date, hours and tags can go anywhere in it.</p>${BSP.map((t,i)=>h`<button type="button" class="ti" data-act="bd.bsp" data-i="${i}">${t}</button>`)}</div>`
  :h`<div class="bd-vs" style="${z.x?col(z.x):col(p.b||S.a||'leben')}"><p class="bd-vt">${r.t||h`<span class="mut">The name is still missing</span>`}</p>${r.teile.length||p.vals.e?h`<div class="chips" aria-label="Understood as">${p.vals.e&&!r.v.e?chip('vals','Due',fDj(p.vals.e)):''}${[...r.teile].sort((a,b)=>(a.k==='n')-(b.k==='n')).map(t=>chip(t.k,t.art,t.wert))}</div>`:''}${v.s&&v.e&&v.s>v.e?h`<p class="late">The start is after the end.</p>`:v.e&&v.e<today()?h`<p class="late">The date is in the past.</p>`:''}${r.hinw.map(n=>h`<p class="mut bd-hn">${n.t}${n.fn?h` <button type="button" class="b klein" data-act="bd.fnan" data-w="${n.fn}">Switch on</button>`:''}</p>`)}</div>`}
 <div class="bd-zi" role="group" aria-label="Goes into"><span>Goes into</span>${kn(EINGANG,it(EINGANG)?.t||'Inbox',z.id===EINGANG)}${wahlZ.filter(x=>x.id!==EINGANG).map(x=>kn(x.id,x.t,z.id===x.id))}${kn('','Separate goal',z.id==='')}<button type="button" class="b klein" data-act="bd.wohinwahl">Choose</button>${z.id===''?h`<select class="f" aria-label="Area" data-chg="bd.nb">${Object.entries(AREA).map(([k,t])=>h`<option value="${k}"${(p.b||S.a||'leben')===k?h` selected`:''}>${t}</option>`)}</select>`:''}</div>${z.x&&parked(z.x)&&z.id!==EINGANG?h`<p class="mut">“${z.name}” is parked. The entry only appears with “Show parked”.</p>`:''}
 ${p.fehl?h`<p class="late" role="alert">${p.fehl}</p>`:''}
 <div class="row bd-kn"><button type="button" class="b pri" data-act="bd.anlegen">Add</button><button type="button" class="b" data-act="bd.anlegen" data-w="1" data-tip="Shift and Enter">Add and continue</button><button type="button" class="b" data-act="bd.voll">All fields</button></div>
 <div class="row bd-mehr">${on('listeneingabe')?h`<button type="button" class="b klein" data-act="bd.einf">Paste a list</button>`:''}${on('vorlagen')?h`<button type="button" class="b klein" data-act="bd.vorl">Insert template</button>`:''}<details data-auf="bd-versteht"${P.auf('bd-versteht')}><summary>What the line understands</summary><dl class="bd-dl">${versteht().map(([a,b])=>h`<dt>${a}</dt><dd>${b}</dd>`)}</dl></details></div>`);p.fehl=''};
const versteht=()=>[['Date','today, tomorrow, Friday, 3 May '+(+today().slice(0,4)+2)+', 3/5 or 3.5. (day, then month), in 3 weeks, end of March, W12, Q3 '+(+today().slice(0,4)+1)],['Period','3 May to 10 May, from Monday, from Mon to Wed'],['Hours','2h, 1.5 hours, 90min'],['Cost','€50'],...(on('tags')?[['Tag','#study']]:[]),['Goal','@ and the first letters'],...(hat('nu')?[[wName(),'!1 to !10']]:[]),...(hat('rc')?[['Repeat','every Monday, daily, every 2 weeks, monthly']]:[]),...(hat('pt')?[['Time','at 3pm, at 15:30']]:[]),...(on('verweise')?[['Link','the full address with https://']]:[]),['Note','everything after two slashes: // text'],['Literal','“inside quotes” nothing is interpreted']];
const palNimm=i=>{const p=pal,o=p.vor[i],t=p.i.value;if(!o)return;let a=t.slice(0,p.va),b=t.slice(p.ve);if(o.x){p.ziel=o.x.id;a=a.trimEnd()+(a.trim()?' ':'');b=b.trimStart()}else{a+=o.name+' ';b=b.trimStart()}p.q=p.i.value=a+b;p.i.focus();p.i.setSelectionRange(a.length,a.length);palZeile()};
act('bd.nimm',b=>palNimm(+b.dataset.i));act('bd.bsp',b=>{pal.q=pal.i.value=BSP[+b.dataset.i];pal.i.focus();palZeile()});
/* Treat a piece as text after all */
act('bd.chip',b=>{const p=pal,k=b.dataset.w;if(k==='vals')p.vals={};else p.aus.add(k);p.i.focus();palZeile()});
act('bd.leer',()=>{const p=pal;p.q=p.i.value='';p.alt=false;p.aus.clear();entwurf('');p.i.focus();palZeile()});
act('bd.fnan',b=>P.schalte([b.dataset.w],true));act('bd.zuruecknehmen',()=>{P.doUndo();pal.meld='';pal.i.focus();palZeile()});chg('bd.nb',e=>{pal.b=e.value;palVor()});
/* If the text already contains an @goal, the choice replaces it */
const zielSetzen=id=>{const p=pal,z=p.r.teile.find(t=>t.k.startsWith('p:'));if(z){p.q=p.q.replace(z.roh,'').replace(/ {2,}/g,' ').trim();p.i.value=p.q}p.ziel=id;palZeile()};
act('bd.wohin',b=>{zielSetzen(b.dataset.w===EINGANG&&!it(EINGANG)?EINGANG:b.dataset.w);if(!matchMedia('(pointer:coarse)').matches)pal.i.focus()});
act('bd.wohinwahl',async()=>{const r=await P.pick({title:'Where should it go',filter:x=>ebene(x)<2});if(r&&pal)zielSetzen(r[0])});
act('bd.anlegen',b=>anlegen(!!b.dataset.w));
act('bd.voll',()=>{const p=pal,r=p.r,z=wohin(p,r),{ziel:_,...v}={...p.vals,...r.v},n=P.rev;palMerk(p);p.weg=true;p.bl.close();$('#ed').addEventListener('close',()=>{if(P.rev!==n)entwurf('')},{once:true});P.openEd(null,it(z.id)?z.id:'',{...v,t:r.t,...(z.id?{}:{b:p.b||S.a||'leben'})})});
/* Creates the Inbox if it does not exist yet, and brings it back if it is parked or done */
const eingangOps=()=>{const e=it(EINGANG);return!e?[neu({id:EINGANG,t:'Inbox',b:'leben',n:'This is where quick notes collect. Move them into a goal when you have time.'})]:e.st==='offen'||e.st==='laeuft'?[]:[[EINGANG,{...e,st:'offen'}]]};
function anlegen(weiter){
 const p=pal,r=p.r=lies(p.q,{aus:p.aus}),z=wohin(p,r),{ziel:_,...v}={...p.vals,...r.v};if(!r.t){p.fehl='Please also write what needs to be done.';palVor();p.i.focus();return}
 if(v.s&&v.e&&v.s>v.e){p.fehl='The start is after the end. Change one of the two dates.';palVor();p.i.focus();return}
 const ops=z.id===EINGANG?eingangOps():[],ts=[v.e||'',...r.mehr];for(const e of ts)ops.push(neu({...v,...(v.pd?{pd:e}:{}),e,t:r.t,p:z.id,b:z.id?'':p.b||S.a||'leben'},ops.length));
 const wo=z.id?`to “${kurz(z.name,30)}”`:'as a separate goal';if(!save(ops,(ts.length>1?`${ts.length} entries added `:'Added ')+wo,{quiet:weiter}))return;
 if(z.id){S.open[z.id]=1;const x=it(z.id);if(x?.p)S.open[x.p]=1;if(z.id!==EINGANG)vorn('bdPl',z.id,6);else keep()}
 entwurf('');if(!weiter){p.weg=true;p.bl.close();return}
 p.meld=`Added ${wo}: ${kurz(r.t,60)}${v.e?', by '+fDj(v.e):''}`;p.q=p.i.value='';p.alt=false;p.aus.clear();p.i.focus();palZeile()}
/* Pasting several lines: the preview of the list is made for that */
document.addEventListener('paste',e=>{if(!pal||e.target!==pal.i||pal.art!=='neu'||!on('listeneingabe'))return;const t=e.clipboardData?.getData('text/plain')||'';if(t.trim().split(/\r?\n/).filter(z=>z.trim()).length<2&&t.length+pal.q.length<=3000)return;e.preventDefault();const p=pal,z=wohin(p,p.r);p.bl.close();einfBlatt(t,it(z.id)?z.id:undefined)});
P.hint({fn:'schnell',id:'bd-eingang',run:()=>{const e=it(EINGANG),n=e&&!parked(e)?kids(EINGANG).filter(x=>!done(x)).length:0;return n<3?[]:[{id:'bd-eingang',art:'Inbox',titel:`${n} entries are waiting in the Inbox`,text:'Put them into their goals, then they count there.',gewinn:20,go:()=>{S.open[EINGANG]=1;zeig(EINGANG)}}]}});

/* ==================== Paste a list ====================
   Headings and indentation give the levels. Without bullets every line is an entry,
   with bullets, lines without one belong to the item above as a note. */
const LMAX=500,STZ={' ':'offen',x:'fertig',X:'fertig','/':'laeuft','-':'geparkt'};
const ohneMd=t=>{for(const z of['**','==','~~'])if(t.split(z).length>2)t=t.split(z).join('');return t.replace(/\s\^[a-z0-9-]{4,40}$/i,'').trim()};
/* Date signs of the Tasks plugin and fields for Dataview */
const TZ=[['e',/(?:\u{1F4C5}|\u{1F4C6}|\u{1F5D3})\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['e',/[[(]due::\s?(\d{4}-\d\d-\d\d)[\])]/],['s',/\u{1F6EB}\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['s',/[[(]start::\s?(\d{4}-\d\d-\d\d)[\])]/],['pd',/\u23F3\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['pd',/[[(]scheduled::\s?(\d{4}-\d\d-\d\d)[\])]/],['d',/\u2705\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['d',/[[(]completion::\s?(\d{4}-\d\d-\d\d)[\])]/]];
function zeileLies(t,deuten,oben){
 const v={};let mehr=[];for(const[k,re]of TZ){const m=re.exec(t);if(m&&okD(m[1])&&!v[k]&&(k!=='pd'||hat('pd'))){v[k]=m[1];t=t.replace(m[0],' ')}}
 if(on('verweise')){const a=/\[([^[\]]{1,300})\]\(([^()\s]{1,900})\)/.exec(t);if(a&&linkRein(a[2])){v.lk=linkRein(a[2]);t=t.replace(a[0],()=>a[1])}const o=/\[\[([^[\]|]{1,300})(?:\|([^[\]]{1,300}))?\]\]/.exec(t);if(o){const u=v.lk?'':linkRein(o[0]);if(u)v.lk=u;if(u||v.lk&&!o[2])t=t.replace(o[0],()=>o[2]||o[1])}}
 t=ohneMd(t).replace(/\s{2,}/g,' ');/* If a link or date is already set, a second one stays as text in the name. What has sub-items does not repeat. */
 if(deuten&&t.length<=3000){const aus=new Set(),nein=(z,r)=>z.k.startsWith('rc:')?oben:z.k.startsWith('lk:')?v.lk&&r.v.lk!==v.lk:z.k.startsWith('e:')&&(v.e&&r.v.e&&r.v.e!==v.e||v.s&&r.v.s&&r.v.s!==v.s);let r,z,i=0;
  do{r=lies(t,{ohneZiel:true,aus});z=r.teile.filter(z=>nein(z,r));z.forEach(z=>aus.add(z.k))}while(z.length&&++i<20);if(r.t&&!z.length){t=r.t;mehr=r.mehr;const{ziel:_,...w}=r.v;Object.assign(v,{...w,...v})}}
 if(v.s&&v.e&&v.s>v.e){v.n=anNotiz('Start '+fD(v.s),v.n);v.s=''}
 if(t.length>200){v.n=anNotiz(t,v.n);t=kurz(t,199)}return{t,v,mehr}}
function listeLies(text,o={}){
 const L=String(text).slice(0,200000).split(/\r?\n/).map(z=>z.replace(/\t/g,'    ').trimEnd()),hin=[];let i=0;
 if(L[0]==='---'){const e=L.indexOf('---',1);if(e>0&&e<80){i=e+1;hin.push('The front matter of the note was left out.')}}
 const PU=/^(?:[-*+\u2022\u2013]|\d{1,3}[.)])\s+(.*)$/,z=[];for(;i<L.length;i++){const t=L[i].trim(),k=t.replace(/\s/g,'');if(!t||/^```\s*[\w+#.-]*$/.test(t)||k.length>2&&/^(-+|\*+|_+)$/.test(k)||/^(?:[-*+\u2022\u2013]|\d{1,3}[.)])?\s*(?:\[[ xX/-]?\])?$|^#{1,6}$/.test(t))continue;z.push({t,ein:L[i].length-L[i].trimStart().length,h:/^(#{1,6})\s+(.*)$/.exec(t),p:PU.exec(t),q:/^>\s?(.*)$/.exec(t)})}
 const strich=z.some(a=>a.p),st=[],kn=[];let zuviel=0;
 z.forEach((a,k)=>{if(zuviel){zuviel++;return}const vor=kn[kn.length-1],nx=z[k+1];let t=a.t,art='';
  if(a.h){t=a.h[2];while(st.length&&(!st[st.length-1].h||st[st.length-1].h>=a.h[1].length))st.pop();art=a.h[1].length}
  else if(a.q&&vor){vor.n=anNotiz(vor.n,a.q[1]);return}
  else if(strich&&!a.p&&!/^\[[ xX/-]\]\s/.test(t)){if(nx?.p&&nx.ein>=a.ein&&!(vor&&!vor.h&&a.ein>vor.ein)){while(st.length&&(!st[st.length-1].h||st[st.length-1].h>=7))st.pop();art=7}else if(vor){vor.n=anNotiz(vor.n,t);return}else art=7}
  else{if(a.p)t=a.p[1];while(st.length&&!st[st.length-1].h&&st[st.length-1].ein>=a.ein)st.pop()}
  if(kn.length>=LMAX){zuviel++;return}
  const m=/^\[([ xX/-])\]\s+(.*)$/.exec(t);if(m)t=m[2];st.push({h:art||0,ein:a.ein});kn.push({roh:t,tf:st.length-1,st:m?STZ[m[1]]:'offen',h:!!a.h,ein:a.ein,n:''})});
 if(String(text).length>200000)hin.push('The text is too long. Everything after 200,000 characters is missing. Paste the rest afterwards.');if(zuviel)hin.push(`${pl(zuviel,'more line does not fit','more lines do not fit')} in here. Paste the rest afterwards.`);
 return{kn,hin,tief:Math.max(0,...kn.map(k=>k.tf))}}
/* Places the lines in the plan. ziel: entry, or '' for separate goals. What is deeper than a step becomes a checklist or a step of its own. */
function listePlan(B,o){
 const x=o.ziel?it(o.ziel):null,basis=o.ziel?x?ebene(x)+1:1:0,r=[],cl=o.tief!=='flach'&&on('checkliste');let ausTf=99,letzter=null;const da=new Set((x?kids(x.id):o.ziel?[]:kids('')).map(k=>falte(k.t)));
 B.kn.forEach((k,i)=>{const drin=k.tf<=ausTf&&!o.aus.has(i);if(k.tf<=ausTf)ausTf=o.aus.has(i)?k.tf:99;let l=basis+k.tf;
  if(l>2&&cl&&letzter){const p={an:k.st==='fertig',t:ohneMd(k.roh)},zuviel=letzter.cl.length>=CLN||letzter.cz+p.t.length+5>CLM+1,n=[zuviel&&clRest([p]),k.n&&(zuviel?k.n:p.t+': '+k.n)].filter(Boolean).join('\n');
   /* What does not fit into the checklist, and notes on an item, go into the note of the step */
   if(drin){if(!zuviel){letzter.cl.push(p);letzter.cz+=p.t.length+5}letzter.v.n=anNotiz(letzter.v.n,n)}r.push({i,k,l:3,punkt:true,drin,t:p.t,v:n?{n}:{}});return}
  l=Math.min(l,2);const y={i,k,l,drin,...zeileLies(k.roh,o.deuten,l<2&&B.kn[i+1]?.tf>k.tf),cl:[],cz:0};if(k.n)y.v.n=anNotiz(y.v.n,k.n);y.doppelt=k.tf===0&&da.has(falte(y.t));if(l===2)letzter=y;else letzter=null;r.push(y)});
 /* "every Mon and Thu" becomes two steps, each with the whole checklist */
 for(let i=r.length-1;i>=0;i--){const y=r[i];if(!y.mehr?.length)continue;let j=i+1;while(r[j]?.punkt)j++;r.splice(j,0,...y.mehr.map(e=>({...y,mehr:[],v:{...y.v,e,...(y.v.pd?{pd:e}:{})}})))}
 return r}
let ei=null;
const einfPlan=()=>{const e=ei;e.B=listeLies(e.text);const z=e.ziel??(e.B.tief?'':EINGANG);e.zl=z;e.l=listePlan(e.B,{...e,ziel:z});return e};
const einfVorschau=()=>{const e=einfPlan(),l=e.l,d=l.filter(y=>y.drin&&!y.punkt),c=l.filter(y=>y.drin&&y.punkt).length,je=n=>d.filter(y=>y.l===n).length,dop=d.filter(y=>y.doppelt).length;e.n=d.length;
 set($('#bd-ev'),!l.length?h`<p class="mut">Here you see what your text turns into. Headings and indentation give the levels, for example:</p><pre class="bd-pr"># Training
## Basics
- Read chapter 1 tomorrow 2h
- [x] Get the book
## Exam
- Book a date by 3 May</pre>`:h`<p>${pl(d.length,'entry','entries')}: ${[[je(0),'goal','goals'],[je(1),'stage','stages'],[je(2),'step','steps']].filter(z=>z[0]).map(z=>pl(...z)).join(', ')||'nothing selected'}${c?`, plus ${pl(c,'item','items')} in checklists`:''}</p>${[...e.B.hin,dop?`${pl(dop,'entry has','entries have')} the same name as something that is already there.`:''].filter(Boolean).map(t=>h`<p class="late">${t}</p>`)}<div class="bd-vb">${l.map(y=>h`<label class="bd-vr l${y.l}${y.drin?'':' aus'}${y.punkt?' pk':''}"><input type="checkbox" class="kl" data-chg="bd.eaus" value="${y.i}"${y.drin?h` checked`:''}><span><span>${y.t}</span>${y.k.st!=='offen'?h`<span class="mk">${y.punkt?'checked off':ST[y.k.st]}</span>`:''}${y.v.s?h`<span class="mk">from ${fDj(y.v.s)}</span>`:''}${y.v.e?h`<span class="mk">by ${fDj(y.v.e)}</span>`:''}${y.v.h?h`<span class="mk">${fN(y.v.h,2)} h</span>`:''}${y.v.c?h`<span class="mk">${fE(y.v.c)}</span>`:''}${y.v.tg?h`<span class="mk">${y.v.tg.split(' ').map(t=>'#'+t).join(' ')}</span>`:''}${y.v.lk?h`<span class="mk">Link</span>`:''}${y.v.n?h`<span class="mk">Note</span>`:''}${y.doppelt?h`<span class="mk warnt">already exists</span>`:''}</span></label>`)}</div>`);
 const k=$('#bd-eo');k.disabled=!d.length;k.textContent=d.length?`Add ${pl(d.length,'entry','entries')}`:'Add';$('#bd-ez').value=e.zl;$('#bd-etf').hidden=!l.some(y=>y.punkt)&&e.tief==='cl'};
let einfAlt='';
function einfBlatt(text='',ziel){
 /* Here too the text stays if the window closes by accident. "Cancel" discards it. */
 const alt=!text.trim()&&einfAlt;if(alt)text=alt;const e=ei={text,ziel,deuten:true,tief:on('checkliste')?'cl':'flach',aus:new Set()};
 sheet({title:'Paste a list',wide:true,cls:'bd-eb',onClose:()=>{if(ei===e)ei=null;if(e.weg)einfAlt='';else if(e.text.trim()||alt)einfAlt=e.text},html:h`<div class="bd-ei"><div>${alt?h`<p class="bd-me alt"><span>Not added yet</span><button type="button" class="b klein" data-act="bd.eleer">Clear</button></p>`:''}<label class="fe"><span>Your text, for example from a note</span><textarea class="f" id="bd-et" autofocus spellcheck="false" placeholder="One line per entry. Indent to make sub-items." data-inp="bd.et">${text}</textarea></label>
 <div class="gitter mt"><label class="fe"><span>Goes into</span><select class="f" id="bd-ez" data-chg="bd.ez"><option value="">Separate goals</option><option value="${EINGANG}">${it(EINGANG)?.t||'Inbox'}</option>${kids('').filter(g=>g.id!==EINGANG).flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}">${x.p?'\u2003':''}${x.t}</option>`)}</select></label><label class="fe" id="bd-etf" hidden><span>Deeper levels become</span><select class="f" data-chg="bd.etf"><option value="cl">Checklist</option><option value="flach">Separate steps</option></select></label><label class="chk wide"><input type="checkbox" data-chg="bd.ed" checked>Recognize dates, hours and tags in the text</label></div></div><div id="bd-ev" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="button" class="b pri" id="bd-eo" data-act="bd.eok">Add</button><button type="button" class="b" data-act="bd.eab">Cancel</button></div>`});if(alt)$('#bd-et').select();einfVorschau()}
act('bd.eab',b=>{if(ei)ei.weg=true;b.closest('dialog').close()});act('bd.eleer',b=>{b.closest('.bd-me').remove();ei.text=$('#bd-et').value='';ei.aus.clear();$('#bd-et').focus();einfVorschau()});
let eit=0;inp('bd.et',e=>{if(!ei)return;ei.text=e.value;ei.aus.clear();clearTimeout(eit);eit=setTimeout(()=>ei&&einfVorschau(),ei.text.length>4000?250:60)});
chg('bd.ez',e=>{ei.ziel=e.value;einfVorschau()});chg('bd.etf',e=>{ei.tief=e.value;einfVorschau()});chg('bd.ed',e=>{ei.deuten=e.checked;einfVorschau()});
chg('bd.eaus',e=>{const i=+e.value;e.checked?ei.aus.delete(i):ei.aus.add(i);const f=P.fokus($('#bd-ev')),b=$('.bd-vb').scrollTop;einfVorschau();$('.bd-vb').scrollTop=b;f()});
act('bd.eok',b=>{clearTimeout(eit);const e=einfPlan(),l=e.l.filter(y=>y.drin&&!y.punkt);if(!l.length)return;const ops=e.zl===EINGANG?eingangOps():[],pid=[e.zl||'','',''],auf=[];if(e.zl)pid.fill(e.zl);
 for(const y of l){const p=y.l?pid[y.l]||e.zl||'':'',o=neu({...y.v,t:y.t||'Untitled',p,b:p?'':S.a||'leben',st:y.k.st,...(y.cl.length?{cl:clText(y.cl)}:{})},ops.length);ops.push(o);if(y.l<2){pid[y.l+1]=o[0];if(y.l===0)pid[2]=o[0];auf.push(o[0])}}
 b.closest('dialog').close();if(save(ops,`${pl(l.length,'entry','entries')} added`)){e.weg=true;for(const i of[...auf,e.zl])if(i)S.open[i]=1;const erst=ops.find(o=>o[0]!==EINGANG);if(erst)zeig(erst[0])}});
act('bd.einf',()=>{const q=pal?.art==='neu'?pal.q:'',z=pal?wohin(pal,pal.r||lies('')).id:undefined;if(q.trim()){pal.weg=true;entwurf('')}pal?.bl.close();einfBlatt(q,z&&it(z)&&z!==EINGANG?z:undefined)});
P.cmd({fn:'listeneingabe',name:'Paste a list',run:()=>einfBlatt()});

/* ==================== Move a date ==================== */
/* art: 'f' due (field e), 'p' planned (field pd). If the start would be after the new end, it moves along and the duration stays. */
function verlege(id,art,d){const x=it(id);if(!x)return;if(art==='p')return patch(id,{pd:d},d?`Planned for ${fDj(d)}`:'No longer planned');
 return patch(id,{e:d,...(d&&x.s&&x.s>d?{s:x.e?addD(x.s,diffD(x.e,d)):d}:{})},d?`Moved to ${fDj(d)}`:'Date removed')}
function schiebBlatt(x,art='f'){
 /* From an existing date, "later" counts from that day, for overdue entries from today */
 const alt=(art==='p'?x.pd:x.e)||'',h0=today(),so=addD(montag(h0),6),l=[['Today',h0],['Tomorrow',addD(h0,1)],['End of the week',so],['Monday next week',addD(so,1)],...(alt>=h0?[['One week later',addD(alt,7)],['Two weeks later',addD(alt,14)],['One month later',addM(alt,1)]]:[['In two weeks',addD(h0,14)],['End of the month',P.zr('m',h0).bis],['In one month',addM(h0,1)]])].filter(([,d],i,a)=>d!==alt&&a.findIndex(z=>z[1]===d)===i);
 const b=sheet({title:alt?'Move':'Set date',cls:'menue',html:h`<p class="mb"><b>${x.t}</b><br><span class="mut">${alt?(art==='p'?'Planned for ':'Due ')+fDl(alt):art==='p'?'Not planned yet':'No date yet'}${kids(x.id).length?'. The entries below keep their dates.':''}</span></p>${l.map(([t,d])=>h`<button type="button" class="mz bd-mz" data-act="bd.schiebauf" data-id="${x.id}" data-a="${art}" data-w="${d}"><span>${t}</span><span class="due">${fDj(d)}</span></button>`)}<form class="bd-sf" data-sub="bd.schiebform" data-id="${x.id}" data-a="${art}"><input class="f" type="date" name="d" value="${alt||h0}" aria-label="Another day" required><button class="b pri" type="submit">Apply</button></form>${alt?h`<button type="button" class="mz" data-act="bd.schiebauf" data-id="${x.id}" data-a="${art}" data-w="">${art==='p'?'No longer plan it':'Remove date'}</button>`:''}`});return b}
act('bd.schieb',b=>{const x=it(b.dataset.id);if(x)schiebBlatt(x,b.dataset.a)});
act('bd.schiebauf',b=>{const{id,a,w}=b.dataset;b.closest('dialog').close();verlege(id,a,okD(w))});
sub('bd.schiebform',f=>{const d=okD(f.elements.d.value);if(!d)return;const{id,a}=f.dataset;f.closest('dialog').close();verlege(id,a,d)});

/* ==================== Calendar ==================== */
const kalMonat=()=>{let m=/^\d{4}-(0[1-9]|1[0-2])$/.test(S.bdKm||'')?S.bdKm:today().slice(0,7);if(S.y&&m.slice(0,4)!==S.y)m=S.y+'-'+m.slice(5);return m};
/* Per day: f due, g planned, e ends, h hours. Whatever is planned for another day counts there with its hours. */
function kalDaten(von,bis){
 const m=new Map(),T=d=>{let t=m.get(d);if(!t)m.set(d,t={f:[],g:[],e:[],h:0,ohne:0});return t},pd=hat('pd'),ph=hat('ph'),en=opt('kalender.ende');
 const zaehl=(t,x,n)=>{if(done(x)&&!x.h)return;n?t.h+=n:t.ohne++};
 for(const x of items()){const inE=x.e&&x.e>=von&&x.e<=bis,inP=pd&&x.pd&&x.pd>=von&&x.pd<=bis;if(!inE&&!inP)continue;const k=kids(x.id).length;if(k&&!(inE&&en)||!P.passt(x))continue;
  if(k){T(x.e).e.push(x);continue}if(inP&&x.pd!==x.e){const t=T(x.pd);t.g.push(x);zaehl(t,x,ph&&+x.ph||x.h)}if(inE){const t=T(x.e);t.f.push(x);if(!(pd&&x.pd&&x.pd!==x.e))zaehl(t,x,x.h)}}
 const o=(a,b)=>done(a)-done(b)||a.ord-b.ord;for(const t of m.values()){t.f.sort(o);t.g.sort(o);t.e.sort(o)}return m}
const LT={f:[],g:[],e:[],h:0,ohne:0},wocheH=mo=>{let s=0;for(let i=0;i<7;i++)s+=P.s.stundenAm(addD(mo,i))||0;return s};
const tagTitel=(d,t)=>[fDl(d),t.f.length&&pl(t.f.length,'due entry','due entries'),t.g.length&&`${t.g.length} planned`,t.e.length&&pl(t.e.length,'end','ends'),t.h&&fN(t.h)+(t.h===1?' hour':' hours')].filter(Boolean).join(', ');
function tagInhalt(d){const t=kalDaten(d,d).get(d)||LT,zl=(l,a,name)=>l.length?h`<h3 class="bd-h3">${name}</h3>${l.map(x=>h`<div class="bd-kz" data-zieh="bd-kal" data-id="${a}:${x.id}">${row(x,{wo:true,where:'kalender',due:false,nach:P.rw?h`<button type="button" class="b klein" data-act="bd.schieb" data-id="${x.id}" data-a="${a}" data-k="sb${a}${x.id}" aria-label="Move ${x.t}">Move</button>`:''})}</div>`)}`:'';
 return h`${t.f.length||t.g.length||t.e.length?h`<p class="mut">${t.h?`${fN(t.h)} h on this day. You have ${fN(wocheH(montag(d)))} h in the week.`:'No hours estimated yet.'}${t.ohne&&t.h?` ${pl(t.ohne,'entry','entries')} without an estimate.`:''}</p>`:h`<p class="mut">Nothing is planned for this day.</p>`}${zl(t.f,'f','Due')}${zl(t.g,'p','Planned')}${zl(t.e,'f','Ends here')}${P.rw?h`<div class="row mt"><button type="button" class="b" data-act="bd.tagneu" data-w="${d}">Entry for this day</button></div>`:''}`}
const chev=(a,t,r)=>h`<button type="button" class="b bd-ch hn-da${r?' re':''}" data-act="${a}" data-w="${r?1:-1}" data-k="${a}${r}" aria-label="${t}"></button>`;
view({id:'kalender',fn:'kalender',gr:'plan',name:'Calendar',filter:true,html(){
 const M=kalMonat(),z=P.zr('m',M+'-01'),a=montag(z.von),e=addD(montag(z.bis),6),D=kalDaten(a,e),h0=today(),hd=schmal();
 let nF=0,nD=0,H=0,oh=0;for(const[d,t]of D)if(d>=z.von&&d<=z.bis){nF+=t.f.length+t.g.length;nD+=t.f.filter(done).length+t.g.filter(done).length;H+=t.h;oh+=t.ohne}
 const ms=[];for(let[v,b]=P.spanne();v<=b;v=addM(v,1))ms.push(v.slice(0,7));if(!ms.includes(M))ms.unshift(M);
 const wo=[];for(let v=a;v<=e;v=addD(v,7))wo.push(v);const tage=mo=>Array.from({length:7},(_,i)=>addD(mo,i));
 const kopf=h`<div class="kopf"><div class="row">${chev('bd.kalgeh','Previous month',false)}<label class="bd-km"><span class="bd-vh">Month</span><select class="f" id="bd-km" data-chg="bd.km">${ms.map(m=>h`<option value="${m}"${m===M?h` selected`:''}>${fMon(m+'-01')}</option>`)}</select></label>${chev('bd.kalgeh','Next month',true)}${hd&&M===h0.slice(0,7)?'':h`<button type="button" class="b hn-da" data-act="bd.kalgeh" data-w="0">Today</button>`}</div><span class="mut">${nF?`${pl(nF,'step','steps')}, ${nD} done${H?`, ${fN(H)} h`:''}${oh?`, ${oh} without an estimate`:''}`:D.size?'No step in this month':''}</span></div>`;
 let leer='';if(!D.size){const nx=items().filter(x=>x.e>z.bis&&P.passt(x)).map(x=>x.e).sort()[0];leer=h`<div class="bd-le"><p class="mut">There is nothing in this month yet.${P.rw?' Choose a day to add something there.':''}</p>${nx?h`<button type="button" class="b klein" data-act="bd.km" data-w="${nx.slice(0,7)}">Go to the next date in ${fMon(nx)}</button>`:''}</div>`}
 const T=d=>D.get(d)||LT,pz=(h1,w)=>w>0?Math.round(clamp(h1/w*100,0,100)):h1?100:0;
 if(hd){const s=okD(S.bdKt)&&S.bdKt.startsWith(M)?S.bdKt:h0.startsWith(M)?h0:[...D.keys()].filter(d=>d.startsWith(M)).sort()[0]||z.von;
  return h`${kopf}${leer}<div class="bd-kg" role="group" aria-label="${fMon(z.von)}">${WT.map(w=>h`<span class="bd-kw" aria-hidden="true">${w}</span>`)}${wo.flatMap(mo=>{const w=wocheH(mo);return tage(mo).map(d=>{const t=T(d),pt=[...t.e,...t.f,...t.g];return h`<button type="button" class="bd-hz${d.startsWith(M)?'':' aus'}${d===h0?' heu':''}" data-act="bd.kt" data-w="${d}" data-ablage="bd-kal" data-k="kt${d}" aria-pressed="${d===s}" aria-label="${tagTitel(d,t)}"><b>${+d.slice(8)}</b><span class="bd-pu">${pt.slice(0,4).map(x=>h`<i class="${done(x)?'ok':''}${t.g.includes(x)?' gp':''}" style="${col(x)}"></i>`)}</span>${t.h?h`<i class="bd-tb${t.h>w?' ov':''}" style="--p:${pz(t.h,w)}%"></i>`:''}</button>`})})}</div><section class="bd-kl"><h2>${s===h0?'Today, ':''}${fDl(s).replace(' '+h0.slice(0,4),'')}</h2>${tagInhalt(s)}</section>${ohneDatum()}`}
 const eintrag=(x,a,z1)=>h`<button type="button" class="bd-ke${z1}${done(x)?' ok':''}${late(x)&&a==='f'?' lt':''}" data-ed="${x.id}" data-zieh="bd-kal" data-id="${a}:${x.id}" data-k="ke${a}${x.id}" style="${col(x)}" data-tip="${x.t}\n${[pfad(x),z1===' gp'?'planned'+(x.e?', due '+fDj(x.e):''):z1===' en'?'End':done(x)?'done':late(x)?'overdue':'due',x.h?fN(x.h)+' h':''].filter(Boolean).join('\n')}">${x.t}${late(x)&&a==='f'?h`<span class="bd-vh"> (overdue)</span>`:''}</button>`;
 return h`${kopf}${leer}<table class="bd-ktb"><caption class="bd-vh">${fMon(z.von)}, drag an entry to move it to another day</caption><thead><tr><th>Wk</th>${WTL.map((w,i)=>h`<th><span class="bd-wl">${w}</span><span class="bd-wkz" aria-hidden="true">${WT[i]}</span></th>`)}</tr></thead><tbody>${wo.map(mo=>{const w=wocheH(mo),S1=sum(tage(mo),d=>T(d).h),ov=S1>w+.01;
  return h`<tr><th scope="row" data-tip="${S1?`${fN(S1)} h in this week, you have ${fN(w)} h`:'No hours in this week'}"><b>${+kw(mo).slice(6)}</b>${S1?h`<span class="${ov?'late':''}">${fN(S1)} h</span>${ov?h`<small class="late">of ${fN(w)}</small>`:''}`:''}</th>${tage(mo).map(d=>{const t=T(d),n=t.e.length+t.f.length+t.g.length,l=[...t.e.map(x=>eintrag(x,'f',' en')),...t.f.map(x=>eintrag(x,'f','')),...t.g.map(x=>eintrag(x,'p',' gp'))],mx=n>4?3:4;
   return h`<td class="${d.startsWith(M)?'':'aus'}${d===h0?' heu':''}${n<3?' we':''}" data-ablage="bd-kal" data-w="${d}" data-act="bd.tag"><div class="bd-tk"><button type="button" class="bd-tn" data-act="bd.tag" data-w="${d}" data-k="tn${d}" aria-label="${tagTitel(d,t)}">${+d.slice(8)}</button>${t.h?h`<span class="bd-th" data-tip="${fN(t.h)} h on this day, that is ${fP(w?t.h/w*100:100)} of your hours in this week">${fN(t.h)} h</span>`:''}</div>${t.h?h`<i class="bd-tb${t.h>w?' ov':''}" style="--p:${pz(t.h,w)}%"></i>`:''}${l.slice(0,mx)}${n>mx?h`<button type="button" class="bd-kme" data-act="bd.tag" data-w="${d}">${n-mx} more</button>`:''}</td>`})}</tr>`})}</tbody></table><p class="mut bd-kf">Filled: due. Dashed: planned. With a border: end of a goal or stage. The bar shows the hours of the day in relation to your week. Drag to move. A click on the day opens the list with buttons for moving.</p>${ohneDatum()}`}});
/* Steps without a date, to drag onto a day or set with a button */
const ohneDatum=()=>{const l=P.open().filter(x=>!x.e&&!(hat('pd')&&x.pd)&&P.passt(x));return l.length?h`<details class="mt" data-auf="bd-od"${P.auf('bd-od')}><summary>No date: ${pl(l.length,'step','steps')}</summary>${l.slice(0,60).map(x=>h`<div class="bd-kz" data-zieh="bd-kal" data-id="f:${x.id}">${row(x,{wo:true,where:'kalender',due:false,nach:P.rw?h`<button type="button" class="b klein" data-act="bd.schieb" data-id="${x.id}" data-a="f" data-k="so${x.id}" aria-label="Set a date for ${x.t}">Set date</button>`:''})}</div>`)}${l.length>60?h`<p class="mut">The first 60. Filter by area or search to see others.</p>`:''}</details>`:''};
const kalGeh=m=>{S.bdKm=m;S.bdKt='';const y=m.slice(0,4);if(S.y&&y!==S.y)filtern({y:YRS.includes(y)?y:''});else merk({})};
act('bd.kalgeh',b=>kalGeh(+b.dataset.w?addM(kalMonat()+'-01',+b.dataset.w).slice(0,7):today().slice(0,7)));act('bd.km',b=>kalGeh(b.dataset.w));chg('bd.km',e=>kalGeh(e.value));
act('bd.kt',b=>{const d=b.dataset.w,m=d.slice(0,7);if(m!==kalMonat())kalGeh(m);merk({bdKt:d})});
act('bd.tag',(b,e)=>{if(e.target.closest('[data-ed]'))return;const d=b.dataset.w;sheet({title:fDl(d),html:()=>tagInhalt(d)})});
act('bd.tagneu',b=>{const d=b.dataset.w;b.closest('dialog')?.close();if(on('schnell'))palAuf('neu',{z:{vals:{e:d}}});else P.openEd(null,'',{e:d})});
P.drop('bd-kal',(id,d)=>{const[a,i]=[id[0],id.slice(2)];verlege(i,a==='p'?'p':'f',okD(d))});
document.addEventListener('keydown',e=>{const f=e.target;if(!f.matches?.('.bd-tn,.bd-hz'))return;const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!n)return;const l=$$(f.matches('.bd-tn')?'.bd-tn':'.bd-hz'),z=l[l.indexOf(f)+n];if(z){e.preventDefault();z.focus()}});

/* ==================== Goal wheel ====================
   Rings from inside to outside: areas, goals, stages, steps. The drawing is only for the eye,
   the list next to it shows the same and works with keyboard and screen reader. */
const TAU=Math.PI*2,r2=v=>Math.round(v*100)/100;
const RART={w:'Weight',h:'Hours',n:'Number'};
/* Tree with shares: every node lies between a and z on a circle from 0 to 1. e: ring (0 everything, 1 area, 2 goal, 3 stage, 4 step) */
function radBaum(art){
 const hs=P.steps().filter(x=>x.h).map(x=>x.h).sort((a,b)=>a-b),mitte=hs.length?hs[Math.floor(hs.length/2)]:1,gew=x=>Math.max(1e-6,+P.s.gewicht(x)||1),nach=new Map();let ohne=0,gleich=true;
 const kn=(x,e)=>{const k=e<4?kids(x.id).filter(y=>S.p||!parked(y)).map(y=>kn(y,e+1)).filter(Boolean):[];if(!k.length&&!P.passt(x))return null;const p=prog(x),blatt=!k.length,g=gew(x);if(e===2&&g!==1)gleich=false;
  const n={id:x.id,t:x.t,x,e,k,w:g,n:p.n||1,d:p.n?p.d:+(x.st==='fertig'),pc:p.n?p.pc:x.st==='fertig'?100:0};if(blatt&&art==='h'&&!x.h)ohne++;n.g=blatt?art==='h'?x.h||mitte:1:sum(k,y=>y.g);nach.set(n.id,n);return n};
 const wz={id:'',t:'Your plan',e:0,k:[]};
 for(const[b,t]of Object.entries(AREA)){const k=kids('').filter(x=>area(x)===b&&(S.p||!parked(x))).map(x=>kn(x,2)).filter(Boolean);if(!k.length)continue;const n={id:'b:'+b,b,t,e:1,k,g:sum(k,y=>y.g),w:sum(k,y=>y.w)};wz.k.push(n);nach.set(n.id,n)}
 wz.g=sum(wz.k,y=>y.g);for(const n of[wz,...wz.k]){const l=n.b?n.k:wz.k.flatMap(y=>y.k);n.n=sum(l,y=>y.n);n.d=sum(l,y=>y.d);n.pc=n.n?n.d/n.n*100:0}
 /* By weight, siblings share the space of their parent, otherwise the sum below counts */
 const leg=(n,a,z)=>{n.a=a;n.z=z;const s=sum(n.k,y=>art==='w'?y.w:y.g);let v=a;for(const y of n.k){y.o=n;const b=v+(s?(art==='w'?y.w:y.g)/s:0)*(z-a);leg(y,v,b);v=b}};leg(wz,0,1);nach.set('',wz);
 return{wz,nach,ohne,mitte,gleich}}
/* Ring widths as a share of the radius, depending on how many rings are visible */
const RB={1:[.3,.94],2:[.23,.67,1],3:[.2,.57,.79,1],4:[.225,.325,.69,.845,1]};
/* On a small wheel, goals are shown only as numbers. The space goes to the ring of the areas so that their names fit. */
const RBK={...RB,4:[.27,.42,.68,.84,1]};
const radTiefe=n=>n.k.length?1+Math.max(...n.k.map(radTiefe)):0;
function radLage(F,R){const n=clamp(radTiefe(F),1,4),b=(R<230?RBK:RB)[n],ring=k=>{const i=k-F.e;return i<=0?[0,i===0?b[0]*R:0]:i>n?[R,R]:[b[i-1]*R+(i>1?1.5:0),b[i]*R]};
 return{f0:F.a,f1:F.z,ring,n,R}}
const winkel=(L,v)=>clamp((v-L.f0)/(L.f1-L.f0||1),0,1)*TAU;
const pkt=(C,r,a)=>r2(C+r*Math.sin(a))+' '+r2(C-r*Math.cos(a));
/* Ring segment, all the way around as a ring with a hole. bogen: only the line. */
function sektor(C,a1,a2,a,b){if(b-a<1e-5||a2-a1<.05)return'';const A=r2(a2),I=r2(a1);if(b-a>TAU-1e-4)return`M${pkt(C,A,0)}A${A} ${A} 0 1 1 ${pkt(C,A,Math.PI)}A${A} ${A} 0 1 1 ${pkt(C,A,0)}ZM${pkt(C,I,0)}A${I} ${I} 0 1 0 ${pkt(C,I,Math.PI)}A${I} ${I} 0 1 0 ${pkt(C,I,0)}Z`;const g=b-a>Math.PI?1:0;return`M${pkt(C,I,a)}L${pkt(C,A,a)}A${A} ${A} 0 ${g} 1 ${pkt(C,A,b)}L${pkt(C,I,b)}A${I} ${I} 0 ${g} 0 ${pkt(C,I,a)}Z`}
const bogen=(C,r,a,b,rueck)=>{if(b-a<1e-4||r<=0)return'';b=Math.min(b,a+TAU-1e-3);const q=r2(r),g=b-a>Math.PI?1:0;return rueck?`M${pkt(C,q,b)}A${q} ${q} 0 ${g} 0 ${pkt(C,q,a)}`:`M${pkt(C,q,a)}A${q} ${q} 0 ${g} 1 ${pkt(C,q,b)}`};
/* The three parts of a piece: base, fill by progress, band of light at the outer edge */
function stueck(C,i1,i2,a,b,pc,blatt){const l=(b-a)*(i1+i2)/2,s=b-a>TAU-1e-4?0:Math.min(1/Math.max(1,(i1+i2)/2),(b-a)*.18);a+=s;b-=s;const v=a+(b-a)*clamp(pc,0,100)/100,B=clamp((i2-i1)*.14,3,6);
 return[sektor(C,i1,i2,a,b),pc>0?sektor(C,i1,i2,a,v):'',!blatt&&pc>0&&l>6?bogen(C,i2-B/2,a,v):'',r2(B)]}
/* Measure text width so that names fit into their piece */
let mx=null;const MB=new Map(),radFont=(gr,fett)=>document.documentElement.dataset.look==='nacht'?`${fett?900:800} ${r2(gr*1.16)}px "Big Shoulders Display",Zeichen,sans-serif`:`${fett?600:500} ${gr}px "IBM Plex Sans",Zeichen,sans-serif`;
const breite=(t,f)=>{const k=f+'|'+t;let b=MB.get(k);if(b===undefined){mx=mx||document.createElement('canvas').getContext('2d');mx.font=f;b=mx.measureText(t).width;if(MB.size>5000)MB.clear();MB.set(k,b)}return b};
/* Wraps by words, also after hyphens and at soft hyphens. Returns lines and whether everything fit. */
function umbruch(t,b,n,f){const W=t.replace(/([-/])(?=\p{L}{3})/gu,'$1\u0001').split(/(\s+|\u0001|\u00AD)/),z=[];let c='';const passt=s=>breite(s,f)<=b;
 for(let i=0;i<W.length;i+=2){const tr=i?W[i-1]:'',v=c?c+(tr==='\u0001'||tr==='\u00AD'?'':' ')+W[i]:W[i];if(passt(v)){c=v;continue}
  if(z.length===n-1||!c){let s=z.length===n-1?v:W[i];while(s.length>1&&!passt(s.trimEnd()+'…'))s=s.slice(0,-1);z.push(s.trimEnd()+'…');return{z,ganz:false,n:z.join('').length}}
  z.push(tr==='\u00AD'?c+'-':c);c='';i-=2}
 if(c)z.push(c);return{z,ganz:true,n:t.length}}
/* Hyphenation points for the long area names on a small wheel */
const TRENN={studium:'De\u00ADgrees',sicht:'Visi\u00ADbility'};
/* Label of a piece: along the circle if it is wider than deep, otherwise pointing outward */
function radText(C,n,i1,i2,a,b,gr,nr,k){
 /* Areas have a narrow ring. If the name does not fit, the font gets a little smaller. */
 const name=n.e===1&&TRENN[n.b]||n.t;if(n.e===1)while(gr>10.5&&!umbruch(name,(b-a)*(i1+i2)/2-8,Math.max(1,Math.floor((i2-i1)/(gr*1.18))),radFont(gr,true)).ganz)gr-=.5;
 const m=(a+b)/2,dick=i2-i1-(n.e>1&&n.k.length?6:0),rm=i1+dick/2,lang=(b-a)*rm;if(nr)return lang>13&&dick>13?h`<text class="nr" x="${r2(C+rm*Math.sin(m))}" y="${r2(C-rm*Math.cos(m))}" dy=".35em">${nr}</text>`:'';
 /* If a name does not quite fit, the font may get a little smaller once */
 const T={C,n,i1,dick,a,b,k,m,rm,lang,name},v=radWort(T,gr);if(v?.ganz||gr<=11.4)return v?v.z:'';const w=radWort(T,Math.max(11,gr*.87));return w&&(w.ganz||!v)?w.z:v?v.z:''}
function radWort({C,n,i1,dick,a,b,k,m,rm,lang,name},gr){
 const f=radFont(gr,n.e===1),lh=gr*1.18;
 if(lang>dick*1.1&&dick>=gr*1.25){const mz=Math.max(1,Math.floor(dick/lh)-(dick>60?1:0)),u=umbruch(name,Math.min(n.e===1?lang-8:Math.max(lang*.92-10,lang-14),dick>60?220:1e3),Math.min(3,mz),f);if(u.ganz||u.n>=(n.e>2?12:n.e>1?9:7)){
   const voll=b-a>4.8,mm=voll?0:m,unten=Math.cos(mm)<-.05,z=u.z.length;return{ganz:u.ganz,z:u.z.map((t,j)=>{const w=Math.min(b-a,(breite(t,f)+16)/rm),off=(unten?j-(z-1)/2:(z-1)/2-j)*lh,r=rm+off+(unten?.35:-.35)*gr,id=`bd-b${k}-${j}`;return h`<path id="${id}" d="${bogen(C,r,mm-w/2,mm+w/2,unten)}" fill="none"/><text style="font:${f}"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`})}}}
 const ha=Math.tan(Math.min(1.4,(b-a)/2));let best=null;for(let z=1;z<=4;z++){const ab=Math.max(i1+5,(z*lh/2+1)/ha),L=i1+dick-4-ab;if(L<gr*2.6)break;const u=umbruch(n.t,L,z,f);if(!best||u.ganz&&!best.u.ganz||!best.u.ganz&&u.n>best.u.n)best={u,ab,L};if(u.ganz)break}
 if(!best||!best.u.ganz&&best.u.n<(n.e>2?12:7))return null;const r=best.ab+best.L/2,li=Math.sin(m)<0,g=r2((m*360/TAU+(li?90:-90))),z=best.u.z.length;
 return{ganz:best.u.ganz,z:h`<text style="font:${f}" transform="translate(${r2(C+r*Math.sin(m))} ${r2(C-r*Math.cos(m))}) rotate(${g})">${best.u.z.map((t,j)=>h`<tspan x="0" y="${r2((j-(z-1)/2)*lh+gr*.35)}">${t}</tspan>`)}</text>`}}
const radTip=(n,F)=>`${n.t}\n${n.k.length||n.n>1?`${n.d} of ${pl(n.n,'step','steps')} done, ${fP(n.pc)}`:n.pc?'Done':n.x?.e?(late(n.x)?'Overdue since ':'Due ')+fDj(n.x.e):'Open'}\nShare ${F.g?fN(n.g===undefined?0:(n.z-n.a)/(F.z-F.a||1)*100,1):0}%`;
let radJ=null,radVor=null;
function radSvg(B,F,W,nr){
 const C=W/2,R=C-3,L=radLage(F,R),T=[],l=[];let k=0;
 const stk=(n,i1,i2,a,b,o)=>{const blatt=!n.k?.length,p=stueck(C,i1,i2,a,b,n.pc,blatt);l.push({n,pc:n.pc,blatt});T.push(h`<g class="bd-ra${blatt?' bl':''}" data-act="bd.rad" data-ri="${o||n.id}" style="--k:${P.chart.color(n.b||area(n.x||n.o.x))}" data-tip="${o!==undefined?`${pl(n.zahl,'small entry','small entries')} in “${n.o.t}”`:radTip(n,F)}"><path class="g" d="${p[0]}"/><path class="f" d="${p[1]}"/><path class="l" d="${p[2]}" stroke-width="${p[3]}"/></g>`)};const tx=[];
 const geh=n=>{let sam=null;const raus=()=>{if(!sam)return;const[i1,i2]=L.ring(sam.e);stk(sam,i1,i2,winkel(L,sam.a),winkel(L,sam.z),n.id);sam=null};
  for(const y of n.k){const[i1,i2]=L.ring(y.e),a=winkel(L,y.a),b=winkel(L,y.z);
   /* What would be narrower than one and a half pixels is combined into one piece */
   if((b-a)*i2<1.5){if(!sam)sam={e:y.e,a:y.a,z:y.z,d:0,n:0,zahl:0,k:[],o:n,x:y.x,b:y.b};sam.z=y.z;sam.zahl++;sam.d+=y.d;sam.n+=y.n;sam.pc=sam.n?sam.d/sam.n*100:0;continue}
   raus();stk(y,i1,i2,a,b);const gr=clamp((i2-i1)/9,11.5,F.e>1?15:13);tx.push(radText(C,y,i1,i2,a,b,y.e===1?Math.min(gr,i2-i1<20?11:14):gr,nr&&y.e===2?nr.get(y.id):'',k++));geh(y)}raus()};geh(F);
 radJ={L,C,l,id:F.id};const r0=L.ring(F.e)[1];
 return h`<svg class="bd-rs" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" aria-hidden="true" focusable="false">${T}<g class="bd-rx">${tx}</g><g class="bd-rm${F.o?' zk':''}"${F.o?h` data-act="bd.rad" data-ri="${F.o.id}" data-tip="Back to “${F.o.t}”"`:''}><circle cx="${C}" cy="${C}" r="${r2(r0-3)}"/><text class="p" x="${C}" y="${C}" dy="${F.o&&r0>44?'.1em':'.35em'}" style="font-size:${r2(clamp(r0*.46,17,34))}px">${fP(F.pc)}</text>${F.o&&r0>44?h`<text class="z" x="${C}" y="${r2(C+r0*.44)}">back</text>`:''}</g></svg>`}
const radWahl=B=>{const n=B.nach.get(S.bdRz||'');return n&&n.k.length?n:B.wz};
const inhaltB=()=>{const w=innerWidth;return(Math.min(1280,w-(w<=1330&&w>760?32:0))-2*Math.max(16,w*.03))/bdF};
view({id:'zielrad',fn:'zielrad',gr:'plan',name:'Goal wheel',filter:true,html(){
 const art=Object.hasOwn(RART,S.bdRg||'')?S.bdRg:'w',B=radBaum(art);if(!B.wz.k.length)return P.items().length?empty('No entry matches the search and filters.',h`<button type="button" class="b" data-act="bd.frei">Reset search and filters</button>`):empty('No goal yet. As soon as you create one, it appears here as part of the wheel.',P.rw?h`<button type="button" class="b pri" data-act="bd.erst">Create your first goal</button>`:'');
 const F=radWahl(B),I=inhaltB(),W=Math.floor(I>=900?Math.min(640,I*.54,Math.max(460,(innerHeight-($('#oben')?.offsetHeight||0)-30)/bdF)):Math.min(I,560)),alle=F.e===0?F.k.flatMap(b=>b.k):F.e===1?F.k:[],nr=W<460&&F.e<2?new Map(alle.map((n,i)=>[n.id,i+1])):null;
 const weg=[];for(let n=F;n;n=n.o)weg.unshift(n);const ant=n=>fP((n.z-n.a)/(F.z-F.a||1)*100);
 const zeile=n=>{const z=n.k.length>0,s=!z&&n.x&&isLeaf(n.x);return h`<div class="bd-rr${n.pc===100?' done':''}" data-ri="${n.id}" style="${col(n.x)}">${s?P.box(n.x):h`<span class="bd-nr">${nr?nr.get(n.id):h`<span class="pt"></span>`}</span>`}<span class="rt"><button type="button" class="ti"${z?h` data-act="bd.rad" data-ri="${n.id}"`:h` data-ed="${n.id}"`} data-k="rr${n.id}">${n.t}</button>${z?h`<small>${n.d} of ${n.n} done</small>`:n.x.e?h`<small${late(n.x)?h` class="late"`:''}>${late(n.x)?'overdue, ':''}by ${fDj(n.x.e)}</small>`:''}</span><b data-tip="Share of “${F.t}” by ${RART[art].toLowerCase()}">${ant(n)}</b>${z?h`<button type="button" class="b klein" data-ed="${n.id}" data-k="ro${n.id}">Open</button>`:''}</div>`};
 return h`<div class="kopf"><nav class="bd-pf" aria-label="Path">${weg.map((n,i)=>i<weg.length-1?h`<button type="button" data-act="bd.rad" data-ri="${n.id}" data-k="pf${n.id}">${kurz(n.t,40)}</button>`:h`<b aria-current="true">${n.t}</b>`)}</nav><div class="row"><span class="mut">Size by</span>${seg('bd.radart',RART,art,'Size of the pieces')}</div></div>
 <div class="bd-rw"><div class="bd-rd" style="width:${W}px">${radSvg(B,F,W,nr)}</div>
 <div class="bd-rl"><div class="bd-rk"><div><h2>${F.t}</h2><p class="mut">${F.d} of ${pl(F.n,'step','steps')} done, ${fP(F.pc)}${F.x&&F.x.e?`, by ${fDj(F.x.e)}`:''}</p></div>${F.x?h`<button type="button" class="b klein" data-ed="${F.x.id}">Open</button>`:''}</div>
 ${F.e===0?F.k.map(b=>h`<button type="button" class="area cond bd-rb" data-act="bd.rad" data-ri="${b.id}" data-k="rb${b.b}" style="--c:var(--${b.b})"><span>${b.t}</span><span>${ant(b)}</span></button>${b.k.map(zeile)}`):F.k.map(zeile)}
 <details class="mt" data-auf="bd-rg"${P.auf('bd-rg')}><summary>How this is calculated</summary><p class="mut">${art==='w'?`${B.gleich?'Every goal has the same size.':'Goals share the circle by their weight.'} Stages and steps share the space of their goal ${hat('w')?`by weight. Where none is entered, the default of the feature “${P.FN[FELD.w.fn]?.name||'Weights'}” applies.`:'in equal parts.'}`:art==='h'?`Every step counts with its estimated hours.${B.ohne?` ${pl(B.ohne,'entry','entries')} without an estimate ${B.ohne===1?'counts':'count'} as ${fN(B.mitte)} h, the median of your estimates.`:''}`:'Every step counts the same, so a goal with many steps is large.'} The fill shows the share of completed steps.${S.p?'':' Parked entries are missing while “Show parked” is off.'}</p></details></div></div>`},
 after(el,neuDa){const s=$('.bd-rs',el);if(!s)return;const vor=radVor;radVor=radJ&&{L:radJ.L,id:radJ.id};if(!neuDa&&vor&&vor.id!==radJ.id&&bewegt())radLauf(s,vor.L,radJ);
  if(!schriftDa){schriftDa=true;document.fonts?.ready.then(()=>{MB.clear();if(S.v==='zielrad')later()})}}});
let schriftDa=false,radNr=0;
/* Transition when going in: every piece moves from its old place to its new one */
function radLauf(s,A,J){const nr=++radNr,g=$$('.bd-ra',s),t0=performance.now(),X=$('.bd-rx',s),{C,L,l}=J;X.style.opacity=0;const st=l.map(({n})=>{const[p,q]=A.ring(n.e),[u,v]=L.ring(n.e);return{a:[winkel(A,n.a),winkel(L,n.a)],b:[winkel(A,n.z),winkel(L,n.z)],i:[p,u],o:[q,v]}});
 const z=(w,t)=>w[0]+(w[1]-w[0])*t,bild=t=>{if(nr!==radNr||!s.isConnected)return;const f=clamp((t-t0)/420,0,1),e=1-(1-f)**3;g.forEach((k,i)=>{const w=st[i],p=stueck(C,z(w.i,e),z(w.o,e),z(w.a,e),z(w.b,e),l[i].pc,l[i].blatt);for(let j=0;j<3;j++)k.children[j].setAttribute('d',p[j])});if(f<1)requestAnimationFrame(bild);else X.style.opacity=''};bild(t0);requestAnimationFrame(bild)}
act('bd.rad',(b,e)=>{e.stopImmediatePropagation();const x=it(b.dataset.ri);if(x&&(!kids(x.id).length||!radBaum('n').nach.get(x.id)?.k.length)){vorn('bdZl',x.id,8);P.openEd(x.id);return}merk({bdRz:b.dataset.ri});$('#tip').hidden=true;if(b.closest('.bd-rl')&&schmal())$('#view').scrollIntoView({block:'start'})});
act('bd.radart',b=>merk({bdRg:b.dataset.w}));act('bd.frei',()=>{S.bdTg='';S.bdOf=0;filtern({q:'',a:'',y:'',p:true})});act('bd.erst',()=>P.erstes());
/* Pointing at a piece or row highlights both */
document.addEventListener('pointerover',e=>{if(S.v!=='zielrad'||e.pointerType==='touch')return;const i=e.target.closest?.('.bd-ra,.bd-rr,.bd-rb')?.dataset.ri;for(const z of $$('#view .an[data-ri]'))if(z.dataset.ri!==i)z.classList.remove('an');if(i)for(const z of $$(`#view [data-ri="${CSS.escape(i)}"]`))if(z.matches('.bd-ra,.bd-rr,.bd-rb'))z.classList.add('an')});
new MutationObserver(()=>{if(S.v==='zielrad'){document.fonts?.ready.then(()=>{MB.clear();later()})}}).observe(document.documentElement,{attributeFilter:['data-look']});

/* ==================== Quarters ==================== */
const qVon=d=>d.slice(0,4)+'-'+Math.ceil(+d.slice(5,7)/3),qNr=q=>+q.slice(0,4)*4+ +q.slice(5)-1,qAus=n=>Math.floor(n/4)+'-'+(n%4+1),qName=q=>`Q${q.slice(5)} ${q.slice(0,4)}`,qBis=q=>P.zr('m',q.slice(0,4)+'-'+p2(+q.slice(5)*3)+'-01').bis;
/* End of a goal. Without a date of its own, the latest date below it counts. */
const qEnde=x=>x.e||memo('bd-q'+x.id,()=>desc(x).filter(y=>!parked(y)).reduce((m,y)=>y.e>m?y.e:m,''));
const QE={z:'Goals',e:'Stages',b:'Both'};
view({id:'quartale',fn:'quartale',gr:'plan',name:'Quarters',filter:true,html(){
 const art=Object.hasOwn(QE,S.bdQe||'')?S.bdQe:'z',l=items().filter(x=>(x.p?art!=='z'&&kids(x.id).length:art!=='e')&&P.passt(x)).map(x=>({x,d:qEnde(x)})),jetzt=qNr(qVon(today()));
 const kopf=h`<div class="kopf">${seg('bd.qart',QE,art,'What to show')}${l.length?h`<span class="mut">${pl(l.length,'entry','entries')}, sorted by the quarter in which they should end</span>`:''}</div>`;
 if(!l.length)return h`${kopf}${empty(P.items().length?art==='e'?'No stage matches. A stage is created when you give a step sub-items.':'No entry matches the search and filters.':'No goal yet. As soon as one has a date, it appears here in its quarter.',P.items().length?h`<button type="button" class="b" data-act="bd.frei">Reset search and filters</button>`:h`<button type="button" class="b pri" data-act="bd.erst">Create your first goal</button>`)}`;
 const ns=l.filter(z=>z.d).map(z=>qNr(qVon(z.d))),off=l.filter(z=>z.d&&!done(z.x)).map(z=>qNr(qVon(z.d)));let a=Math.min(jetzt,...off),b=Math.min(qNr(YRS[YRS.length-1]+'-4'),Math.max(jetzt+3,...ns));if(S.y){a=qNr(S.y+'-1');b=a+3}a=Math.max(a,Math.min(jetzt,b-31));
 const Q=[];for(let n=a;n<=b;n++)Q.push(qAus(n));const vorher=l.filter(z=>z.d&&qNr(qVon(z.d))<a),nachher=l.filter(z=>z.d&&qNr(qVon(z.d))>b),in0=q=>l.filter(z=>z.d&&qVon(z.d)===q),ohne=l.filter(z=>!z.d);
 const st=memo('bd-qh',()=>{const m=new Map();for(const x of P.open())if(x.e&&x.h){const q=qVon(x.e);m.set(q,(m.get(q)||0)+x.h)}return m}),voll=P.cap*13;
 const last=q=>{const H=st.get(q);return H?h`<span class="${H>voll?'late':'mut'}" data-tip="Open steps due in this quarter: ${fN(H)} h. In 13 weeks you have ${fN(voll)} h.">${fN(H,0)} of\u00a0${fN(voll,0)}\u00a0h</span>`:''};
 const o=(p,q)=>p.d.localeCompare(q.d)||p.x.ord-q.x.ord;
 const karte=({x,d})=>{const p=prog(x);return h`<article class="bd-qk${done(x)?' done':''}${late(x)?' lt':''}" style="${col(x)}" data-zieh="bd-q" data-id="${x.id}">${x.p?h`<small>${kurz(root(x).t,60)}</small>`:''}<button type="button" class="ti" data-ed="${x.id}" data-k="qk${x.id}">${x.t}</button><span class="bd-qm"><span>${p.n?`${p.d} of ${p.n}`:ST[eff(x)]}${d?x.e?`, by ${fDk(x.e)}`:h`, <span data-tip="No date of its own. This is the latest date below it.">steps by ${fDk(d)}</span>`:''}</span>${P.rw?d?h`<span class="bd-qp">${[[-1,'earlier'],[1,'later']].map(([w,t])=>h`<button type="button" class="b bd-ch${w>0?' re':''}" data-act="bd.qgeh" data-id="${x.id}" data-w="${w}" data-k="qg${w}${x.id}" aria-label="${x.t}, one quarter ${t}"></button>`)}</span>`:h`<button type="button" class="b klein" data-act="bd.qwahl" data-id="${x.id}">Choose quarter</button>`:''}</span></article>`};
 if(schmal())return h`${kopf}${[...(ohne.length?[['ohne',ohne]]:[]),...(vorher.length?[['vor',vorher]]:[]),...Q.map(q=>[q,in0(q)]),...(nachher.length?[['nach',nachher]]:[])].filter(([q,z])=>z.length||q===qAus(jetzt)).map(([q,z])=>h`<section class="bd-qs"${q==='vor'||q==='nach'?'':h` data-ablage="bd-q" data-w="${q}"`}><div class="bd-qh"><h2>${q==='ohne'?'No date':q==='vor'?'Earlier':q==='nach'?'Later':qName(q)}</h2>${q.length>5?last(q):''}</div>${z.length?z.sort(o).map(karte):h`<p class="mut">Nothing ends in this quarter.</p>`}</section>`)}`;
 /* Empty quarters are narrow so that more of the filled ones is visible */
 const sp=[...(ohne.length?['ohne']:[]),...(vorher.length?['vor']:[]),...Q,...(nachher.length?['nach']:[])],br=sp.map(q=>q.length<6||in0(q).length?210:st.get(q)?document.documentElement.dataset.look==='nacht'?140:122:98),cl=q=>q==='ohne'?'No date':q==='vor'?'Earlier':q==='nach'?'Later':qName(q);
 return h`${kopf}<div class="scroll bd-qw" data-scroll="bd-q"><table class="bd-qt" style="width:${sum(br,b=>b)}px"><colgroup>${br.map(b=>h`<col style="width:${b}px">`)}</colgroup><thead><tr>${sp.map(q=>h`<th scope="col"${q===qAus(jetzt)?h` class="heu" aria-current="date"`:''}><span>${cl(q)}</span>${q.length>5?last(q):''}</th>`)}</tr></thead>${Object.entries(AREA).map(([k,t])=>{const m=l.filter(z=>area(z.x)===k);return m.length?h`<tbody style="--c:var(--${k})"><tr><th colspan="${sp.length}" scope="colgroup" class="bd-ql"><span>${t}</span></th></tr><tr>${sp.map(q=>{const z=m.filter(z=>q==='ohne'?!z.d:q==='vor'?z.d&&qNr(qVon(z.d))<a:q==='nach'?z.d&&qNr(qVon(z.d))>b:z.d&&qVon(z.d)===q).sort(o);return h`<td${q==='vor'||q==='nach'?'':h` data-ablage="bd-q" data-w="${q}"`}${q===qAus(jetzt)?h` class="heu"`:''}>${z.map(karte)}</td>`})}</tr></tbody>`:''})}</table></div><p class="mut mt">Drag a card or use its arrows to move it by whole quarters. If there are dates below it, you see beforehand what changes.</p>`},
 after(el,neuDa){if(!neuDa)return;const s=$('.bd-qw',el),h0=$('th.heu',el);if(s&&h0&&h0.offsetLeft>s.clientWidth*.6)s.scrollLeft=h0.offsetLeft-120}});
act('bd.qart',b=>merk({bdQe:b.dataset.w}));
/* Moves by n quarters. If dates hang below, a preview asks what moves along. */
function qSchieb(x,n){
 const d=qEnde(x);if(!n||!d)return;const mo=v=>addM(v,3*n),unter=desc(x).filter(y=>!done(y)&&!parked(y)&&(y.e||y.s)),ziel=qName(qAus(qNr(qVon(d))+n)),selbst=()=>({...x,e:x.e?mo(x.e):'',s:x.s?mo(x.s):''});
 if(!unter.length){save([[x.id,selbst()]],`Moved to ${ziel}`);return}
 const b=sheet({title:`Move to ${ziel}`,html:h`<p class="mb"><b>${x.t}</b>${x.e?h`, so far by ${fD(x.e)}, new by ${fD(mo(x.e))}`:''}</p><p class="mut">${pl(unter.length,'open entry','open entries')} with a date below it:</p><div class="scroll"><table class="tb bd-vn"><thead><tr><th>Entry</th><th>Before</th><th>New</th></tr></thead><tbody>${unter.slice(0,12).map(y=>h`<tr><th>${y.t}</th><td>${fD(y.e||y.s)}</td><td>${fD(mo(y.e||y.s))}</td></tr>`)}</tbody></table></div>${unter.length>12?h`<p class="mut">and ${unter.length-12} more</p>`:''}<div class="row mt"><button type="button" class="b pri" data-act="bd.qok" data-w="1">Move everything by ${pl(Math.abs(n),'quarter','quarters')}</button><button type="button" class="b" data-act="bd.qok">Only the end of “${kurz(x.t,24)}”</button></div>`});
 b.el.qok=mit=>{b.close();const v=it(x.id);if(!v)return;const eig={...v,e:v.e?mo(v.e):mit?'':qBis(qAus(qNr(qVon(d))+n)),s:v.s?mo(v.s):''};if(eig.s&&eig.e&&eig.s>eig.e)eig.s='';save(mit?[[v.id,eig],...unter.map(y=>it(y.id)).filter(Boolean).map(y=>[y.id,{...y,s:y.s?mo(y.s):'',e:y.e?mo(y.e):''}])]:[[v.id,eig]],`Moved to ${ziel}${mit?`, with ${pl(unter.length,'entry','entries')} below`:''}`)}}
act('bd.qok',b=>b.closest('dialog').qok(!!b.dataset.w));act('bd.qgeh',b=>{const x=it(b.dataset.id);if(x)qSchieb(x,+b.dataset.w)});
const qSetz=(id,q)=>{const x=it(id);if(!x)return;if(q==='ohne'){if(x.e)patch(id,{e:''},'Date removed');return}if(!/^\d{4}-[1-4]$/.test(q))return;const d=qEnde(x);if(d)qSchieb(x,qNr(q)-qNr(qVon(d)));else patch(id,{e:qBis(q)},`Date set in ${qName(q)}`)};
P.drop('bd-q',qSetz);
act('bd.qwahl',b=>{const x=it(b.dataset.id),n=qNr(qVon(today()));if(!x)return;sheet({title:'Choose quarter',cls:'menue',html:h`<p class="mb"><b>${x.t}</b></p>${Array.from({length:Math.max(4,qNr(YRS[YRS.length-1]+'-4')-n+1)},(_,i)=>qAus(n+i)).map(q=>h`<button type="button" class="mz bd-mz" data-act="bd.qda" data-id="${x.id}" data-w="${q}"><span>${qName(q)}</span><span class="due">by ${fD(qBis(q))}</span></button>`)}`})});
act('bd.qda',b=>{const{id,w}=b.dataset;b.closest('dialog').close();qSetz(id,w)});
/* At the edge of the wide view it scrolls sideways while dragging */
let rollt=0;document.addEventListener('pointermove',e=>{clearInterval(rollt);if(!document.body.classList.contains('zieht'))return;const s=$('.bd-qw,.bd-gw');if(!s)return;const r=s.getBoundingClientRect(),v=e.clientX<r.left+60?-16:e.clientX>r.right-60?16:0;if(v&&e.clientY>r.top&&e.clientY<r.bottom)rollt=setInterval(()=>{if(!document.body.classList.contains('zieht'))return clearInterval(rollt);s.scrollLeft+=v},16)});

/* ==================== Mind map ==================== */
let gk={sel:'',ed:''};const gkOffen=(id,e)=>S.bdGa?.[id]??(S.bdGz?true:e<2);
const gkFeld=(id,t,name)=>h`<input class="f bd-gi" id="bd-gi" data-id="${id}" maxlength="200" size="${clamp(t.length+2,18,44)}" value="${t}" aria-label="${name}" placeholder="${name}" autocomplete="off">`;
view({id:'gedankenkarte',fn:'gedankenkarte',gr:'plan',name:'Mind map',filter:true,html(){
 const Z=kids('').filter(g=>S.p||!parked(g)),eins=S.bdGz&&it(S.bdGz)&&!it(S.bdGz).p?it(S.bdGz):null;if(!P.items().length)return empty('No goal yet. Create the first one and the tree starts growing here.',h`<button type="button" class="b pri" data-act="bd.erst">Create your first goal</button>`);
 const sehen=memoSicht(),kn=(x,e)=>{const k=kids(x.id).filter(y=>sehen(y)),auf=gkOffen(x.id,e),um=gk.sel===x.id&&gk.ed==='um',nw=gk.sel===x.id&&gk.ed==='neu',sel=gk.sel===x.id&&!gk.ed,p=prog(x);
  return h`<li style="${col(x)}"><div class="bd-gn e${ebene(x)}${done(x)?' done':''}${parked(x)?' park':''}${sel?' sel':''}"${um?'':h` data-zieh="bd-gk" data-id="${x.id}"`} data-ablage="bd-gk" data-w="${x.id}">${um?gkFeld(x.id,x.t,'Name'):h`<button type="button" class="bd-gt" data-act="bd.gk" data-id="${x.id}" data-k="gk${x.id}" aria-pressed="${sel}">${P.brk(x.t)}${p.n?h` <span class="cnt">${p.d}/${p.n}</span>`:''}</button>`}${k.length?h`<button type="button" class="bd-gf" data-act="bd.gkauf" data-id="${x.id}" data-e="${e}" data-k="gf${x.id}" aria-expanded="${auf}" aria-label="${x.t} ${auf?'collapse':'expand'}">${auf?'':k.length}</button>`:''}${sel&&P.rw?h`<span class="bd-gz"><button type="button" class="b klein" data-act="bd.gkum">Rename</button>${ebene(x)<2?h`<button type="button" class="b klein" data-act="bd.gkneu">Sub-item</button>`:''}<button type="button" class="b klein" data-ed="${x.id}">Open</button></span>`:''}</div>${auf&&k.length||nw?h`<ul>${auf?k.map(y=>kn(y,e+1)):''}${nw?h`<li><div class="bd-gn neu">${gkFeld(x.id,'',ebene(x)?'New step':'New stage or step')}</div></li>`:''}</ul>`:''}</li>`};
 const l=eins?[eins]:Z,g=l.filter(x=>sehen(x)),baum=eins?g.map(x=>kn(x,1)):Object.entries(AREA).map(([k,t])=>{const m=g.filter(x=>area(x)===k),auf=S.bdGa?.['b:'+k]??true;return m.length?h`<li style="--c:var(--${k})"><div class="bd-gn be"><button type="button" class="bd-gt" data-act="bd.gkauf" data-id="b:${k}" data-e="1" data-k="gb${k}" aria-expanded="${auf}">${t}${auf?'':h` <span class="cnt">${m.length}</span>`}</button></div>${auf?h`<ul>${m.map(x=>kn(x,2))}</ul>`:''}</li>`:''});
 return h`<div class="kopf"><label class="bd-gs"><span class="bd-vh">Goal</span><select class="f" data-chg="bd.gkziel" id="bd-gkz"><option value="">All goals</option>${Z.map(x=>h`<option value="${x.id}"${eins===x?h` selected`:''}>${x.t}</option>`)}</select></label><div class="row"><button type="button" class="b klein" data-act="bd.gkalle" data-w="1">Expand all</button><button type="button" class="b klein" data-act="bd.gkalle" data-w="0">Collapse all</button></div></div>
 ${g.length?h`<div class="scroll bd-gw" data-scroll="bd-gk"><ul class="bd-gk">${baum}</ul></div>`:empty('No entry matches the search and filters.',h`<button type="button" class="b" data-act="bd.frei">Reset search and filters</button>`)}<p class="mut mt">Tap an item to select it, tap it again to rename it. Drag it onto another item to attach it there.${P.grob?'':' With the keyboard: arrow keys move, Enter renames, Insert adds a sub-item.'}</p>`},
 after(){const i=$('#bd-gi');if(i&&document.activeElement!==i){i.focus();i.setSelectionRange(i.value.length,i.value.length);i.scrollIntoView({block:'nearest',inline:'nearest'})}}});
/* Visible is what matches itself or has something matching below it */
const memoSicht=()=>{const m=new Map(),f=x=>{let r=m.get(x.id);if(r===undefined){r=(S.p||!parked(x))&&(kids(x.id).some(f)||P.passt(x));m.set(x.id,r)}return r};return f};
act('bd.gkziel',()=>{});chg('bd.gkziel',e=>{gk={sel:'',ed:''};merk({bdGz:e.value})});
act('bd.gkauf',b=>{const i=b.dataset.id,a=i.startsWith('b:')?S.bdGa?.[i]??true:gkOffen(i,+b.dataset.e);merk({bdGa:{...(S.bdGa||{}),[i]:!a}})});
act('bd.gkalle',b=>{const w=b.dataset.w==='1',m={};for(const x of items())if(kids(x.id).length)m[x.id]=w;for(const k in AREA)m['b:'+k]=w;merk({bdGa:m})});
act('bd.gk',b=>{const i=b.dataset.id;gk=gk.sel===i&&P.rw?{sel:i,ed:'um'}:{sel:i,ed:''};later()});
act('bd.gkum',()=>{gk.ed='um';later()});const gkNeu=()=>{const x=it(gk.sel);if(!x||ebene(x)>1)return;gk.ed='neu';S.bdGa={...(S.bdGa||{}),[x.id]:true};keep();later()};act('bd.gkneu',gkNeu);
/* Typing in place: Enter saves, Esc cancels, leaving the field saves as well */
function gkEnde(i,wie){if(!gk.ed)return;const art=gk.ed,id=i.dataset.id,t=i.value.trim(),x=it(id);i.defaultValue=i.value;
 if(art==='um'){gk={sel:id,ed:''};if(wie!=='ab'&&t&&x&&t!==x.t)patch(id,{t},'Renamed');else later();return}
 if(wie==='ab'||!t||!x){gk={sel:id,ed:''};later();return}if(wie==='weg')gk={sel:id,ed:''};else{i.value=i.defaultValue=''}save([neu({p:id,t})],'Added');}
document.addEventListener('keydown',e=>{const f=e.target;if(f.id==='bd-gi'){if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();gkEnde(f,'ok')}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gkEnde(f,'ab')}return}
 if(!f.matches?.('.bd-gt')||e.ctrlKey||e.metaKey||e.altKey)return;const l=$$('.bd-gk .bd-gt'),i=l.indexOf(f),id=f.dataset.id;let z=null;
 if(e.key==='ArrowDown')z=l[i+1];else if(e.key==='ArrowUp')z=l[i-1];else if(e.key==='ArrowLeft'){const a=f.closest('li').querySelector(':scope>.bd-gn [aria-expanded=true]');if(a&&a!==f){e.preventDefault();a.click();return}z=f.closest('ul')?.closest('li')?.querySelector('.bd-gt')}else if(e.key==='ArrowRight'){const a=f.closest('li').querySelector(':scope>.bd-gn [aria-expanded=false]');if(a){e.preventDefault();a.click();return}z=f.closest('li').querySelector(':scope>ul .bd-gt')}
 else if(e.key==='Insert'&&it(id)&&P.rw){e.preventDefault();gk={sel:id,ed:''};gkNeu();return}else if(e.key==='F2'&&it(id)&&P.rw){e.preventDefault();gk={sel:id,ed:'um'};later();return}else return;if(z){e.preventDefault();z.focus()}});
document.addEventListener('focusout',e=>{if(e.target.id==='bd-gi'&&e.target.isConnected&&!document.hidden)setTimeout(()=>{if(document.activeElement!==e.target&&e.target.isConnected)gkEnde(e.target,'weg')},0)});
P.drop('bd-gk',(id,p)=>haenge(id,p));
/* Attaches an entry under another one, with a check of the levels */
function haenge(id,p){const x=it(id);if(!x||x.p===p||id===p)return false;const f=darf(x,p)||P.hooks('pruefen').map(g=>g({...x,p})).find(Boolean);if(f){toast(f);return false}S.open[p]=1;keep();return save([[id,unter(x,p)]],p?`Moved to “${kurz(it(p).t,40)}”`:'Is now a separate goal')}

/* ==================== Free list ====================
   All steps, grouped and sorted by any attribute. An attribute provides
   w(x): value or '', g(x): [[key, name, rank]] for groups, z(w,x): display */
const feldArt=f=>f.type==='range'?'num':f.type||'text';
const feldText=(f,v)=>{const a=feldArt(f);return v===''||v==null||v===0?'':a==='wahl'?Object.hasOwn(optn(f),v)?optn(f)[v]:'':a==='bool'?'Ja':a==='num'?fN(v,2)+(f.unit?' '+f.unit:''):a==='date'?fDj(v):a==='ids'?String(v).split(' ').map(it).filter(Boolean).map(y=>y.t).join(', '):kurz(String(v),80)};
const MERK={
 b:{name:'Area',w:x=>AREA[area(x)],g:x=>[[area(x),AREA[area(x)],Object.keys(AREA).indexOf(area(x))]]},
 z:{name:'Goal',w:x=>root(x).t,g:x=>{const r=root(x);return[[r.id,r.t,Object.keys(AREA).indexOf(area(x))*1e7+r.ord]]}},
 w:{name:'Week',nurG:true,g:x=>x.e?[[montag(x.e),`W${+kw(x.e).slice(6)}, ${fDk(montag(x.e))} to ${fD(addD(montag(x.e),6))}`,montag(x.e)]]:[]},
 m:{name:'Month',nurG:true,g:x=>x.e?[[x.e.slice(0,7),fMon(x.e),x.e.slice(0,7)]]:[]},
 j:{name:'Year',nurG:true,g:x=>x.e?[[x.e.slice(0,4),x.e.slice(0,4),x.e.slice(0,4)]]:[]},
 e:{name:'Date',nurS:true,w:x=>x.e},t:{name:'Name',nurS:true,w:x=>x.t},ord:{name:'Order in the plan',nurS:true,w:x=>planRang().get(x.id)},
 st:{name:'Status',w:x=>eff(x),v:x=>ST[eff(x)],g:x=>[[eff(x),ST[eff(x)],Object.keys(ST).indexOf(eff(x))]]},
 h:{name:'Hours',nurS:true,num:true,w:x=>x.h||'',v:x=>x.h?fN(x.h,2)+' h':''},c:{name:'Cost',nurS:true,num:true,w:x=>x.c||'',v:x=>x.c?fE(x.c):''}};
const planRang=()=>memo('bd-pr',()=>{const m=new Map(),go=x=>{m.set(x.id,m.size);kids(x.id).forEach(go)};kids('').slice().sort((a,b)=>Object.keys(AREA).indexOf(area(a))-Object.keys(AREA).indexOf(area(b))||a.ord-b.ord).forEach(go);return m});
/* Fields of the enabled features and columns of other modules belong to it */
const merkmale=()=>memo('bd-mk',()=>{const m=new Map(Object.entries(MERK).map(([k,v])=>[k,{id:k,...v}]));
 if(on('tags'))m.set('tg',{id:'tg',name:'Tag',nurG:true,mehr:true,g:x=>[...new Set([x,...anc(x)].flatMap(tagsVon))].map(t=>[t,'#'+t,t])});
 for(const f of Object.values(FELD)){const a=feldArt(f);if(!hat(f.id)||f.versteckt||!f.name||['area','url','tags'].includes(a)||['lk','cl'].includes(f.id))continue;const O=a==='wahl'?Object.keys(optn(f)):null;
  m.set('f:'+f.id,{id:'f:'+f.id,name:f.name,num:a==='num',nurS:a==='ids',w:x=>a==='wahl'?x[f.id]?O.indexOf(x[f.id]):'':x[f.id]||'',v:x=>feldText(f,x[f.id]),g:x=>{const v=x[f.id];if(!v)return[];if(a==='date')return[[v.slice(0,7),fMon(v),v.slice(0,7)]];return[[String(v),feldText(f,v)||String(v),a==='wahl'?O.indexOf(String(v)):a==='num'?-v:String(v).toLowerCase()]]}})}
 for(const c of P.aktiv(P.COL))m.set('s:'+c.id,{id:'s:'+c.id,name:c.name,spalte:true,nurS:true,w:x=>c.sort(x)??'',v:x=>c.html(x)});return m});
let lz=300;
const listeDaten=()=>{const M=merkmale(),G=M.get(S.bdLg??'b'),g=G&&!G.nurS?G:S.bdLg===''?null:M.get('b'),s0=M.get(S.bdLs||'e'),s=s0&&!s0.nurG?s0:M.get('e'),zeigt=(Array.isArray(S.bdLf)?S.bdLf:['h']).map(i=>M.get(i)).filter(m=>m&&m.v),ab=!!S.bdLr;return{M,g,s,ab,zeigt:s.v&&!zeigt.includes(s)?[...zeigt,s]:zeigt}};
/* Empty values always come last, no matter which way the list is sorted */
function sortiert(l,s,ab){const r=planRang(),W=new Map(l.map(x=>[x.id,s.w(x)])),um=ab?-1:1;return l.sort((a,b)=>{const p=W.get(a.id),q=W.get(b.id),pl=p===''||p==null,ql=q===''||q==null;if(pl||ql)return pl-ql||r.get(a.id)-r.get(b.id);const d=typeof p==='number'&&typeof q==='number'?p-q:String(p).localeCompare(String(q),'en',{numeric:true});return d*um||r.get(a.id)-r.get(b.id)})}
badge('liste',(x,wo)=>{if(wo!=='liste')return'';const{zeigt,g}=listeDaten();return zeigt.map(m=>{const v=m===g?'':m.v(x);return v===''||v==null||v===false?'':h`<span class="bd-lw"><i>${m.name}</i> ${v}</span>`})});
const listeSumme=l=>{const f=l.filter(done).length,H=sum(l,x=>x.h),C=sum(l,x=>x.c),o=l.filter(x=>!x.h&&!done(x)).length;return[pl(l.length,'entry','entries')+(f?`, ${f} done`:''),H&&fN(H)+' h',C&&fE(C),o&&`${o} without an estimate`].filter(Boolean)};
view({id:'liste',fn:'liste',gr:'plan',name:'Free list',filter:true,html(){
 if(!P.items().length)return empty('No goal yet. As soon as you add steps, you can sort them here by any detail.',P.rw?h`<button type="button" class="b pri" data-act="bd.erst">Create your first goal</button>`:'');
 const{M,g,s,ab}=listeDaten(),l=sortiert(items().filter(x=>!kids(x.id).length&&P.passt(x)),s,ab),wahlF=(id,name,von,v,dazu='')=>h`<label class="bd-la"><span>${name}</span><select class="f" id="bd-${id}" data-chg="bd.${id}">${dazu}${[...M.values()].filter(von).map(m=>h`<option value="${m.id}"${m.id===v?h` selected`:''}>${m.name}</option>`)}</select></label>`;
 const kopf=h`<div class="kopf bd-lx">${wahlF('lg','Groups',m=>!m.nurS,g?g.id:'',h`<option value=""${g?'':h` selected`}>None</option>`)}${wahlF('ls','Sorted by',m=>!m.nurG,s.id)}<button type="button" class="b" data-act="bd.lr" data-k="lr" aria-pressed="${ab}">${ab?'Descending':'Ascending'}</button><button type="button" class="b" data-act="bd.lf">Details${(S.bdLf||['h']).length?` (${(S.bdLf||['h']).length})`:''}</button>${wahlKnopf()}</div>`;
 if(!l.length)return h`${kopf}${empty('No step matches the search and filters.',h`<button type="button" class="b" data-act="bd.frei">Reset search and filters</button>`)}`;
 const zeile=x=>row(x,{wo:!(g&&g.id==='z'&&ebene(x)<2),where:'liste'});let rest=lz;const nimm=a=>{const r=a.slice(0,rest);rest-=r.length;return r};let inhalt;
 if(!g)inhalt=h`<div class="bd-lz">${nimm(l).map(zeile)}</div>`;else{
  const m=new Map(),leer=[];for(const x of l){const k=g.g(x);if(!k.length)leer.push(x);for(const[i,t,r]of k){let z=m.get(i);if(!z)m.set(i,z={i,t,r,l:[]});z.l.push(x)}}
  const o=[...m.values()].sort((a,b)=>typeof a.r==='number'&&typeof b.r==='number'?a.r-b.r:String(a.r).localeCompare(String(b.r),'en'));if(leer.length)o.push({i:'-',t:{w:'No date',m:'No date',j:'No date',tg:'Without a tag'}[g.id]||`${g.name}: not set`,l:leer});
  inhalt=o.map(z=>{const k=g.id+':'+z.i,zu=!!(S.bdLe&&Object.hasOwn(S.bdLe,k)),r=zu?[]:nimm(z.l);return h`<section class="bd-lg"${g.id==='b'?h` style="${col(z.i)}"`:g.id==='z'?h` style="${col(z.l[0])}"`:''}><h2><button type="button" data-act="bd.lzu" data-w="${k}" data-k="lz${k}" aria-expanded="${!zu}">${z.t}</button></h2><p class="mut">${listeSumme(z.l).join(', ')}</p>${zu?'':h`<div class="bd-lz">${r.map(zeile)}</div>${r.length<z.l.length?h`<p class="mut">${z.l.length-r.length} more in this group</p>`:''}`}</section>`})}
 return h`${kopf}<p class="mut mb">${listeSumme(l).join(', ')}${g?.mehr?'. Entries with several tags appear in every matching group.':''}</p>${inhalt}${l.length>lz&&rest<=0?h`<p class="mt row"><button type="button" class="b" data-act="bd.lm">Show 300 more</button></p>`:''}`}});
chg('bd.lg',e=>merk({bdLg:e.value}));chg('bd.ls',e=>{const m=merkmale().get(e.value);merk({bdLs:e.value,bdLr:m?.num?1:0})});act('bd.lr',()=>merk({bdLr:S.bdLr?0:1}));act('bd.lm',()=>{lz+=300;later()});
act('bd.lzu',b=>{const m={...(S.bdLe||{})},k=b.dataset.w;if(Object.hasOwn(m,k))delete m[k];else m[k]=1;merk({bdLe:m})});
act('bd.lf',()=>{const an=()=>Array.isArray(S.bdLf)?S.bdLf:['h'];sheet({title:'Details in the list',html:()=>h`<p class="mut mb">What is shown next to the name. The date is always at the end of the row.</p>${[...merkmale().values()].filter(m=>m.v).map(m=>h`<label class="chk"><input type="checkbox" value="${m.id}" data-chg="bd.lfa"${an().includes(m.id)?h` checked`:''}>${m.name}</label>`)}`})});
chg('bd.lfa',e=>{const l=(Array.isArray(S.bdLf)?S.bdLf:['h']).filter(i=>i!==e.value);merk({bdLf:e.checked?[...l,e.value]:l})});

/* ==================== Density and font ==================== */
/* The font size enlarges view and windows as a whole so that spacing and drawings grow with it */
let bdF=1;
function dichte(){const R=document.documentElement,an=on('dichte'),z=an?opt('dichte.zeilen'):'normal',f=an?clamp(+opt('dichte.schrift')||100,85,schmal()?115:130):100;
 if(z==='normal')delete R.dataset.bdz;else R.dataset.bdz=z;if(f===100)delete R.dataset.bdf;else R.dataset.bdf='1';R.style.setProperty('--bds',f/100);if(bdF!==f/100){bdF=f/100;return true}return false}
hook('start','',dichte);hook('draw','',dichte);hook('fn','',()=>{if(dichte())later()});

/* ==================== Start view ==================== */
function startWahl(){const o={zuletzt:'View opened last'};for(const n of Object.values(P.NAV))for(const i of P.views(n.id))o[i]=P.VIEW[i].name;return o}
/* Only when opening without a view in the address, otherwise a reload would change the view */
hook('start','startseite',()=>{const v=opt('startseite.wo');if(Object.hasOwn(P.VIEW,location.hash.slice(1))||v==='zuletzt'||!Object.hasOwn(P.VIEW,v))return;const V=P.VIEW[v];if(V.fn&&!on(V.fn))return;S.v=v;if(V.gr)S.gr[V.gr]=v});

/* ==================== Edit several ====================
   wahl is null or the set of selected ids. The checkboxes for selecting come through the badges next to the name,
   in the table they are in the first column. */
let wahlA='',wahlF='',tabL=[],umsch=false;
const wahlKnopf=()=>on('mehrfach')&&P.rw?h`<button type="button" class="b" data-act="bd.wahl" data-k="wahl" aria-pressed="${!!wahl}">Edit several</button>`:'';
slot('ziele-kopf','mehrfach',wahlKnopf);slot('tabelle-kopf','mehrfach',l=>{tabL=l.map(x=>x.id);return wahlKnopf()});
const wahlBox=x=>h`<label class="bd-wk"><input type="checkbox" class="kl" data-chg="bd.wk" data-id="${x.id}" data-k="wk${x.id}"${wahl.has(x.id)?h` checked`:''} aria-label="Select: ${x.t}"></label>`;
/* Selecting works in goals, table and free list. In other views the selection rests and is there again when you come back. */
const wahlDa=()=>!!wahl&&on('mehrfach')&&['ziele','tabelle','liste'].includes(S.v);
badge('mehrfach',(x,wo)=>wahlDa()&&(wo==='ziele'||wo==='liste')?wahlBox(x):'');
function wahlAn(an,ids=[]){wahl=an?new Set(ids):null;wahlA=ids[0]||'';wahlF='';later();if(an)setTimeout(()=>{if(wahl&&!$('#view .bd-wk')&&S.v!=='ziele')P.go('ziele')},60)}
act('bd.wahl',()=>wahlAn(!wahl));act('bd.wzu',()=>wahlAn(false));P.cmd({fn:'mehrfach',name:'Edit several',run:()=>wahlAn(true)});
P.aktion({fn:'mehrfach',id:'bd-wahl',name:'Select to edit several',run:x=>{wahlAn(true,[x.id]);if(!wahlDa())zeig(x.id)}});
hook('draw','',()=>{if(wahl&&!on('mehrfach'))wahl=null;const an=wahlDa();document.body.classList.toggle('bd-wahl',an);if(!an)return;for(const i of wahl)if(!it(i))wahl.delete(i);
 if(S.v==='tabelle'){for(const z of $$('#tab tbody tr')){const x=it($('[data-id]',z)?.dataset.id),s=$('.sw',z);if(x&&s)set(s,wahlBox(x))}if(wahlF){const f=wahlF;wahlF='';if(document.activeElement===document.body)$(`#tab .bd-wk [data-id="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}}
 const b=$('.bd-wb');if(b)set(b,wahlInnen())});
/* All entries of the shown list, in the table also those not drawn yet */
const sichtbar=()=>S.v==='tabelle'?tabL.filter(it):[...new Set($$('#view .bd-wk input').map(e=>e.dataset.id))];
/* With Shift, everything between the last and this entry is selected */
function waehle(id,an){const l=sichtbar(),a=l.indexOf(wahlA),b=l.indexOf(id);for(const i of umsch&&a>=0&&b>=0?l.slice(Math.min(a,b),Math.max(a,b)+1):[id])an?wahl.add(i):wahl.delete(i);wahlA=id;wahlNeu()}
const wahlNeu=()=>{for(const e of $$('.bd-wk input'))e.checked=wahl.has(e.dataset.id);const b=$('.bd-wb');if(b){const f=P.fokus(b);set(b,wahlInnen());f()}};
for(const t of['pointerdown','keydown','keyup'])document.addEventListener(t,e=>{umsch=e.shiftKey},true);
chg('bd.wk',e=>{if(!wahl)return;if(S.v==='tabelle')wahlF=e.dataset.id;waehle(e.dataset.id,e.checked)});
/* While selecting, a tap on the name also selects instead of opening the entry */
document.addEventListener('click',e=>{if(!wahlDa())return;const b=e.target.closest?.('#view [data-ed]');if(!b||b.matches('.b')||!$(`#view .bd-wk [data-id="${CSS.escape(b.dataset.ed)}"]`))return;e.preventDefault();e.stopImmediatePropagation();waehle(b.dataset.ed,!wahl.has(b.dataset.ed))},true);
document.addEventListener('keydown',e=>{if(!wahlDa()||$('dialog[open]')||e.target.matches?.('input:not([type=checkbox]),textarea,select'))return;if(e.key==='Escape'&&!document.body.classList.contains('zieht'))wahlAn(false);else if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='a'){e.preventDefault();sichtbar().forEach(i=>wahl.add(i));wahlNeu()}});
const wahlInnen=()=>{const l=[...wahl].filter(it),n=l.length,d=new Set(l.flatMap(i=>desc(it(i)).map(x=>x.id)).filter(i=>!wahl.has(i))).size,s=sichtbar(),alle=s.length>0&&s.every(i=>wahl.has(i));
 return h`<p role="status"><b>${n?`${n} selected`:'Nothing selected'}</b>${d?h`<small>${d} below</small>`:''}</p><span class="row"><button type="button" class="b klein" data-act="bd.walle" data-w="${alle?0:1}" data-k="walle"${s.length?'':h` disabled`}>${alle?h`<span class="bd-br">Select </span>None`:h`Select<span class="bd-br"> all</span> ${s.length}`}</button><button type="button" class="b klein pri" data-act="bd.waend" data-k="waend"${n?'':h` disabled`}>Change</button><button type="button" class="b klein bad" data-act="bd.wweg" data-k="wweg"${n?'':h` disabled`}>Delete</button><button type="button" class="b klein" data-act="bd.wzu" data-k="wzu">Done</button></span>`};
const wahlLeiste=()=>h`<section class="bd-wb" aria-label="Edit several">${wahlInnen()}</section>`;
act('bd.walle',b=>{b.dataset.w==='1'?sichtbar().forEach(i=>wahl.add(i)):wahl.clear();wahlNeu()});
act('bd.wweg',async()=>{const da=[...wahl].map(it).filter(Boolean),sel=new Set(da.map(x=>x.id)),alle=new Set([...sel,...da.flatMap(desc).map(x=>x.id)]),d=alle.size-sel.size,n=da.length;if(!n)return;
 if(await P.ask({title:`Delete ${pl(n,'entry','entries')}`,text:`${d?`This includes ${d===1?'one entry':`${d} entries`} below. `:''}Affected: ${da.slice(0,4).map(x=>`“${kurz(x.t,50)}”`).join(', ')}${n>4?` and ${n-4} more`:''}. ${on('papierkorb')?`Everything stays in the trash for ${pl(opt('papierkorb.tage'),'day','days')}.`:'You can undo it right afterwards.'}`,ok:`Delete ${pl(alle.size,'entry','entries')}`,bad:true})){wahlAn(false);save([...alle].map(i=>[i,null]),`${pl(alle.size,'entry','entries')} deleted`)}});

/* ---- What changes ----
   mehrPlan only calculates and writes nothing: m new entries, z rows of the preview, n reasons why something is not possible */
const MW={t:'days',w:'weeks',m:'months'},vorn0=v=>Math.round(v*100)/100;
function mehrPlan(ids,o){
 const da=ids.map(it).filter(Boolean),sel=new Set(da.map(x=>x.id)),m=new Map(),nicht=[],hol=x=>{let y=m.get(x.id);if(!y)m.set(x.id,y={...x});return y},nein=(x,g)=>{if(sel.has(x.id))nicht.push({x,g})};
 const weit=o.drunter?[...da,...new Map(da.flatMap(desc).filter(y=>!sel.has(y.id)).map(y=>[y.id,y])).values()]:da,ruht=x=>!sel.has(x.id)&&done(x);
 if(o.d)for(const x of weit){if(ruht(x))continue;if(hat('fix')&&x.fix&&x.e){nein(x,'fixed date');continue}
  if(o.d==='weg'){if(x.e||x.s){const y=hol(x);y.e=y.s=''}continue}
  if(o.d==='setz'){if(!okD(o.tag))continue;const y=hol(x);y.e=o.tag;if(x.s&&x.s>o.tag)y.s=x.e?addD(x.s,diffD(x.e,o.tag)):o.tag}
  else if(o.n){if(!x.e&&!x.s){nein(x,'no date');continue}const y=hol(x),v=d=>d?plus(d,o.n,o.u):'';y.s=v(x.s);y.e=v(x.e)}}
 if(o.st)for(const x of weit){const k=desc(x).filter(y=>y.st!=='geparkt');
  if(['offen','laeuft'].includes(o.st)){if(anc(x).some(a=>(m.get(a.id)||a).st==='geparkt')){nein(x,'the goal above is parked');continue}if(!o.drunter&&k.length&&done(x)&&x.st!=='fertig'){nein(x,'everything below is done');continue}}
  hol(x).st=o.st;if(o.st==='fertig'&&!o.drunter)for(const c of k)hol(c).st='fertig'}
 if(o.p!==undefined&&o.p!=='*'){let i=0;for(const x of da){if(anc(x).some(a=>sel.has(a.id))||x.p===o.p)continue;const g=darf(x,o.p);if(g){nein(x,g.replace(/\.$/,'').replace(/^(An|That|This) /,z=>z.toLowerCase()));continue}Object.assign(hol(x),{p:o.p,b:o.p?'':area(x),ord:P.nextOrd()+10*i++})}}
 if(o.b)for(const x of da){if((m.get(x.id)||x).p)nein(x,'the area comes from the goal');else hol(x).b=o.b}
 if(o.dazu||o.ab){const a=P.rein(FELD.tg,o.dazu||''),w=new Set(P.rein(FELD.tg,o.ab||'').split(' '));for(const x of da)hol(x).tg=P.rein(FELD.tg,[...tagsVon(x).filter(t=>!w.has(t)),a].join(' '))}
 if(o.h)for(const x of weit){if(ruht(x))continue;if(o.h==='setz')hol(x).h=o.hw;else if(o.h==='weg')hol(x).h=0;else if(o.hw>0){if(!x.h)nein(x,'no estimate');else hol(x).h=vorn0(x.h*o.hw)}}
 const f=o.f&&hat(o.f)?FELD[o.f]:null;if(f)for(const x of weit){if(f.nur&&!f.nur(x))nein(x,`“${f.name}” does not exist here`);else hol(x)[f.id]=o.fw}
 /* What a module would reject when saving stays as it is */
 const z=[],pr=P.hooks('pruefen'),T=v=>v?fDj(v):'',F=[['p','Belongs to',v=>v?kurz(it(v)?.t||'',40):'Separate goal'],['b','Area',v=>AREA[v]||''],['s','Start',T],['e','Deadline',T],['st','Status',v=>ST[v]],['h','Hours',v=>v?fN(v,2)+' h':''],['tg','Tags',v=>v?v.split(' ').map(t=>'#'+t).join(' '):''],...(f?[[f.id,f.name,v=>feldText(f,v)]]:[])];let gleich=0;
 for(const[id,y]of m){const x=it(id),n=P.norm(id,y);if(n.s&&n.e&&n.s>n.e){nein(x,'the start would be after the end');m.delete(id);continue}
  const g=pr.map(p=>p(n)).find(Boolean);if(g&&!pr.map(p=>p(x)).find(Boolean)){nein(x,g.replace(/\.$/,''));m.delete(id);continue}
  const l=F.filter(([k])=>(x[k]??'')!==(n[k]??'')&&!(k==='b'&&x.p!==n.p)).map(([k,t,w])=>[t,w(x[k]??''),w(n[k]??'')]);if(l.length)z.push({x,l});else{m.delete(id);if(sel.has(id))gleich++}}
 return{m,z,n:nicht,gleich,neben:z.filter(y=>!sel.has(y.x.id)).length}}
let mf=null;
const mfLies=()=>{const e=$('.bd-mf form').elements,w=k=>e[k]?.value??'',d=w('d'),f=w('f'),F=f&&FELD[f],o={d,tag:w('tag'),n:clamp(Math.trunc(+w('n')||0),-3650,3650),u:Object.hasOwn(MW,w('u'))?w('u'):'t',st:w('st'),p:w('p'),b:w('b'),dazu:w('dazu'),ab:w('ab'),h:w('h'),hw:num(w('hw')),f};
 if(F&&e['bd-fw'])o.fw=F.type==='bool'?+(w('bd-fw')==='1'):P.rein(F,w('bd-fw'));if(mf.beruehrt===undefined)e.drunter.checked=d==='schieb'||d==='weg';o.drunter=e.drunter.checked;return o};
function mfNeu(){const o=mfLies(),e=$('.bd-mf form'),zeig=(k,an)=>{const l=$(`[data-t="${k}"]`,e);if(l)l.hidden=!an};zeig('tag',o.d==='setz');zeig('n',o.d==='schieb');zeig('hw',o.h==='setz'||o.h==='mal');$('[data-t=hw]>span',e).textContent=o.h==='mal'?'Factor':'Hours';
 const r=mf.r=mehrPlan(mf.ids,o),k=$('.bd-mok',e),n=r.z.length,gr=new Map();for(const z of r.n){const l=gr.get(z.g)||[];l.push(z.x);gr.set(z.g,l)}k.disabled=!n;k.textContent=n?`Change ${pl(n,'entry','entries')}`:'Change';
 set($('.bd-mv',e),h`${n?h`<p><b>${pl(n,'entry changes','entries change')}</b>${r.neben?`, ${r.neben} of them below`:''}${r.gleich?`. ${r.gleich} ${r.gleich===1?'stays':'stay'} the same`:''}.</p><table class="bd-v4"><thead><tr><th>Field</th><th>Before</th><th>New</th></tr></thead>${r.z.slice(0,12).map(({x,l})=>h`<tbody><tr><th colspan="3" scope="rowgroup">${kurz(x.t,90)}</th></tr>${l.map(([t,a,b])=>h`<tr><td>${t}</td><td>${a||'empty'}</td><td><b>${b||'empty'}</b></td></tr>`)}</tbody>`)}</table>${n>12?h`<p class="mut">and ${n-12} more</p>`:''}`:h`<p class="mut">${mf.etwas?'This changes nothing.':'Choose what should change. Here you see the result beforehand.'}</p>`}${[...gr].map(([g,l])=>h`<p class="late">${pl(l.length,'entry is','entries are')} left out, ${g}: <span class="mut">${l.slice(0,3).map(x=>`“${kurz(x.t,40)}”`).join(', ')}${l.length>3?` and ${l.length-3} more`:''}</span></p>`)}`)}
const mehrFelder=()=>Object.values(FELD).filter(f=>hat(f.id)&&!f.versteckt&&f.name&&['wahl','bool','num','range','date','text'].includes(feldArt(f))&&!['lk'].includes(f.id));
function mehrBlatt(){
 const ids=[...wahl].filter(it),n=ids.length;if(!n)return;const sel=new Set(ids),d=new Set(ids.flatMap(i=>desc(it(i)).map(x=>x.id)).filter(i=>!sel.has(i))).size,op=(o,leer='Do not change')=>h`<option value="">${leer}</option>${Object.entries(o).map(([k,t])=>h`<option value="${k}">${t}</option>`)}`,fe=(name,html,k)=>h`<label class="fe"${k?h` data-t="${k}" hidden`:''}><span>${name}</span>${html}</label>`;
 const m=mf={ids,r:null,etwas:false};sheet({title:`Change ${pl(n,'entry','entries')}`,wide:true,cls:'bd-mf',onClose:()=>{if(mf===m)mf=null},html:h`<form data-sub="bd.mok" data-inp="bd.mf" data-chg="bd.mf"><div class="bd-ei"><div class="gitter">
 ${fe('Date',h`<select class="f" name="d">${op({setz:'Set to a day',schieb:'Move',weg:'Remove'})}</select>`)}${fe('New day',h`<input class="f" type="date" name="tag" value="${today()}">`,'tag')}<div class="fe" data-t="n" hidden><span>By</span><span class="bd-mn"><input class="f" type="number" name="n" value="1" step="1" min="-3650" max="3650" aria-label="Number, negative means earlier"><select class="f" name="u" aria-label="Unit">${Object.entries(MW).map(([k,t])=>h`<option value="${k}"${k==='w'?h` selected`:''}>${t}</option>`)}</select></span><small>A minus moves it earlier.</small></div>
 ${fe('Status',h`<select class="f" name="st">${op(ST)}</select>`)}
 ${fe('Belongs to',h`<select class="f" name="p"><option value="*">Do not change</option><option value="">Separate goal</option>${kids('').flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}">${x.p?'\u2003':''}${x.t}</option>`)}</select>`)}
 ${fe('Area, only for goals',h`<select class="f" name="b">${op(AREA)}</select>`)}
 ${on('tags')?h`${fe('Add tags',h`<input class="f" name="dazu" maxlength="200" list="bd-tl" autocomplete="off">`)}${fe('Remove tags',h`<input class="f" name="ab" maxlength="200" list="bd-tl" autocomplete="off">`)}<datalist id="bd-tl">${alleTags().slice(0,60).map(([t])=>h`<option value="${t}"></option>`)}</datalist>`:''}
 ${fe('Hours',h`<select class="f" name="h">${op({setz:'Set to a value',mal:'Multiply by a factor',weg:'Remove'})}</select>`)}${fe('Hours',h`<input class="f" type="number" name="hw" min="0" max="2000" step="any" inputmode="decimal" value="1">`,'hw')}
 ${mehrFelder().length?h`${fe('Other field',h`<select class="f" name="f">${op(Object.fromEntries(mehrFelder().map(f=>[f.id,f.name])))}</select>`)}<div data-t="fw" hidden></div>`:''}
 <label class="chk wide"${d?'':h` hidden`}><input type="checkbox" name="drunter">Also for ${pl(d,'entry','entries')} below</label><p class="mut wide"${d?'':h` hidden`}>Applies to date, status, hours and the other field. Completed entries below keep their date and hours.</p></div><div class="bd-mv" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="submit" class="b pri bd-mok" disabled>Change</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`});mfNeu()}
act('bd.waend',()=>mehrBlatt());
const mfWas=(f,e)=>{const t=e.target;if(!mf||!t.name)return;mf.etwas=true;if(t.name==='drunter')mf.beruehrt=true;if(t.name==='f'&&e.type==='change'){const w=$('[data-t=fw]',f),F=t.value&&FELD[t.value];w.hidden=!F;set(w,!F?'':F.type==='bool'?h`<label class="fe"><span>New value</span><select class="f" name="bd-fw"><option value="1">Yes</option><option value="0">No</option></select></label>`:P.input({...F,id:'bd-fw',name:'New value, empty removes it',help:'',wide:false,std:undefined,pflicht:false,leer:'Empty'},'',{id:'bd-fw'}))}mfNeu()};
inp('bd.mf',mfWas);chg('bd.mf',mfWas);
sub('bd.mok',()=>{mfNeu();const r=mf?.r;if(!r?.z.length)return;$('.bd-mf').close();wahlAn(false);save([...r.m],`${pl(r.z.length,'entry','entries')} changed`)});

/* ==================== Duplicate, move, sort ==================== */
/* A copy does not take along what belongs to exactly this run */
const FRISCH={d:'',e0:'',u:0,pd:'',pt:'',ph:'',vs:'',ww:'',wd:'',rv:'',rt:'',pl:'',q:'eigen'};
/* Place right after x: between its order and that of the next sibling */
const ordNach=x=>{const n=kids(x.p&&it(x.p)?x.p:'').map(y=>y.ord).filter(o=>o>x.ord).sort((a,b)=>a-b)[0];return n===undefined?P.nextOrd():(x.ord+n)/2};
const frueh=x=>[x,...desc(x)].flatMap(y=>[y.s,y.e]).filter(Boolean).sort()[0]||'';
/* o: t name, d 'gleich|neu|ohne', s new start, auf reopen completed entries */
function kopie(x,o){
 const ab=frueh(x),um=o.d==='neu'&&ab?diffD(ab,o.s):0,v=d=>!d||o.d==='ohne'?'':um?addD(d,um):d,neuId=new Map(),ops=[];
 const geh=(y,p)=>{const id=P.uid()+ops.length;neuId.set(y.id,id);const{id:_,...z}=y,w=o.auf||y.st!=='fertig';ops.push([id,P.norm(id,{...z,...FRISCH,p,b:p?'':area(x),s:v(y.s),e:v(y.e),st:o.auf&&y.st==='fertig'?'offen':y.st,ord:y===x?ordNach(x):y.ord,...(y===x?{t:o.t}:{}),...(o.auf&&y.cl?{cl:clText(clLies(y.cl).map(k=>({...k,an:false})))}:{}),d:w?'':y.d})]);kids(y.id).forEach(k=>geh(k,id))};geh(x,x.p);
 /* Predecessors within the copy point to the copy, others are dropped */
 for(const[,n]of ops)if(n.dp)n.dp=String(n.dp).split(' ').map(i=>neuId.get(i)).filter(Boolean).join(' ');return ops}
P.aktion({fn:'duplizieren',id:'bd-dup',name:'Duplicate',run:async x=>{
 const n=desc(x).length,ab=frueh(x),w=await P.form({title:'Duplicate',text:`${n?`With ${pl(n,'entry','entries')} below. `:''}${ab?`The earliest date is ${fD(ab)}.`:'There are no dates yet.'}`,fields:[{id:'t',name:'Name of the copy',type:'text',max:200,pflicht:true,wide:true},...(ab?[{id:'d',name:'Dates',type:'wahl',options:{gleich:'Keep',neu:'Move to a new start',ohne:'Leave out'},std:'gleich'},{id:'s',name:'New start',type:'date',help:'All intervals stay the same.'}]:[]),{id:'auf',name:'Reopen completed entries in the copy',type:'bool',wide:true}],values:{t:kurz(x.t,190)+' (copy)',s:today(),auf:1},ok:'Duplicate',check:w=>w.d==='neu'&&!w.s?'Please enter the new start.':''});
 const y=w&&it(x.id);if(!y)return;const ops=kopie(y,{...w,t:w.t.trim()||y.t});if(save(ops,n?`Duplicated, with ${pl(n,'entry','entries')} below`:'Duplicated'))zeig(ops[0][0])}});
P.aktion({fn:'duplizieren',id:'bd-hin',name:'Move to another goal',test:()=>P.items().length>1,run:async x=>{const hh=hoehe(x),r=await P.pick({title:`Move “${kurz(x.t,40)}” to`,filter:p=>!darf(x,p.id,hh)&&p.id!==x.p,not:[x.id]});const y=it(x.id);if(r&&y&&haenge(y.id,r[0]))zeig(y.id)}});
P.aktion({fn:'duplizieren',id:'bd-raus',name:'Turn into a separate goal',test:x=>!!x.p,run:x=>{if(haenge(x.id,''))zeig(x.id)}});
/* Siblings in the order shown. Goals are listed per area, below that the date counts first. */
const reiheVon=x=>x.p&&it(x.p)?kids(x.p):kids('').filter(g=>area(g)===area(x)),tauschbar=(a,b)=>!!a&&!!b&&(!a.p||(a.e||'')===(b.e||''));
function ordOps(l){const o=l.map(x=>x.ord).sort((a,b)=>a-b),fest=o.every((v,i)=>!i||v>o[i-1]);return l.map((x,i)=>[x,fest?o[i]:vorn0(o[0]+i*.01)]).filter(([x,v])=>x.ord!==v).map(([x,v])=>[x.id,{...x,ord:v}])}
function ordne(id,vor){const x=it(id);if(!x)return;const l=reiheVon(x),i=l.indexOf(x),j=typeof vor==='number'?i+vor:l.findIndex(y=>y.id===vor);if(i<0||j<0||j>=l.length||i===j)return;
 const n=l.slice();n.splice(i,1);n.splice(j,0,x);if(x.p&&!tauschbar(x,l[j])){toast('Entries with different dates are sorted by date. Change the date instead.');return}save(ordOps(n),'Order changed')}
P.aktion({fn:'duplizieren',id:'bd-ord',name:'Change order',test:x=>reiheVon(x).length>1,run:x=>ordBlatt(x)});
function ordBlatt(x0){sheet({title:'Change order',html:()=>{const x=it(x0.id);if(!x)return h`<p>This entry no longer exists.</p>`;const l=reiheVon(x);return h`<p class="mut mb">${x.p?`In “${it(x.p).t}”. Entries with a date are sorted by date. You can move entries that have the same date or none.`:`Goals in the area ${AREA[area(x)]}.`}</p>${l.map((y,i)=>h`<div class="bd-ob${y===x?' an':''}" data-zieh="bd-ord" data-id="${y.id}" data-ablage="bd-ord" data-w="${y.id}"><span class="ti">${y.t}${y.p&&y.e?h` <span class="due">${fD(y.e)}</span>`:''}</span>${[[-1,'up'],[1,'down']].map(([w,t])=>h`<button type="button" class="b bd-ch ${w<0?'ho':'ru'}" data-act="bd.ord" data-id="${y.id}" data-w="${w}" data-k="or${w}${y.id}" aria-label="Move ${y.t} ${w<0?'up':'down'}"${tauschbar(y,l[i+w])?'':h` disabled`}></button>`)}</div>`)}`}})}
act('bd.ord',b=>ordne(b.dataset.id,+b.dataset.w));P.drop('bd-ord',(id,z)=>ordne(id,z));

/* ==================== Templates ====================
   A pattern is a list of items {l level from 0, t, s and e days from the start, h, c, n, tg, cl, lk}. The built-in ones are examples with guide values. */
const MITG=[
['pruefung','Exam','Twelve weeks from reading the exam rules to the day of the exam.',[[0,'Pass the exam',0,84],[1,'Prepare',0,14],[2,'Read the exam rules and topics',,3,1],[2,'Register for the exam',,5,.5],[2,'Get materials and past exams',,10,2],[2,'Spread the material over the weeks',,14,1],[1,'Study',14,63],[2,'Work through the first third',,30,15],[2,'Work through the second third',,46,15],[2,'Work through the last third',,63,15],[1,'Practice',63,83],[2,'First mock exam under real conditions',,69,3],[2,'Close the gaps',,76,8],[2,'Second mock exam',,79,3],[2,'Sum up the essentials on one page',,82,2],[1,'Take the exam',,84,3]]],
['bewerbung','Job application','Six weeks from the job ad to the decision.',[[0,'Job application',0,42],[1,'Documents',0,10],[2,'Analyze the job ad',,1,1],[2,'Update the resume',,4,2],[2,'Write the cover letter',,7,2],[2,'Gather certificates',,8,1],[2,'Have the documents proofread',,10,.5],[1,'Send the application',,11,.5],[1,'Interview',14,35],[2,'Follow up if there is no answer',,25,.25],[2,'Read up on the employer',,28,1.5],[2,'Practice answers to common questions',,31,2],[2,'Write down your own questions',,32,.5],[2,'Have the interview',,35,1.5],[1,'Decide',36,42],[2,'Check the offer',,39,1],[2,'Accept or decline',,42,.25]]],
['projekt','Personal project','Ten weeks from the idea to publication.',[[0,'Personal project',0,70],[1,'Clarify',0,7],[2,'Write down in one sentence what will exist at the end',,2,.5],[2,'Look at three comparable solutions',,5,2],[2,'Decide what is not part of it',,7,.5],[1,'First version',7,35],[2,'Sketch the smallest usable version',,12,2],[2,'Build the core',,28,16],[2,'Use it yourself for a week',,35,1],[1,'Improve',35,60],[2,'Ask three people for feedback',,42,1],[2,'Put the most important points into practice',,55,8],[2,'Write short instructions',,60,2],[1,'Publish',60,70],[2,'Prepare a page or repository',,65,2],[2,'Publish it and tell people about it',,70,1]]],
['umzug','Moving house','Twelve weeks until moving day, then two to settle in.',[[0,'Moving house',0,98],[1,'Plan',0,28],[2,'Set the moving day',,7,.5],[2,'Give notice on the old apartment',,7,.5,'A notice period of three months is common. Check your lease.'],[2,'Estimate the costs',,14,1],[2,'Ask moving companies or helpers',,28,1.5],[1,'Prepare',28,70],[2,'Set up mail forwarding',,56,.5],[2,'Transfer electricity and internet',,56,1],[2,'Sort things out',,63,6],[2,'Get moving boxes',,63,1],[1,'Move',70,88],[2,'Pack',,82,12],[2,'Moving day',,84,10],[2,'Hand over the old apartment',,88,2],[1,'Settle in',85,98],[2,'Register the new address',,98,1,'In Germany within two weeks of moving in.'],[2,'Give the new address to the bank, employer and insurers',,98,1]]]]
.map(([id,t,text,k])=>({id,t,text,mit:true,k:k.map(([l,t,s,e,h=0,n=''])=>({l,t,s:s??null,e:e??null,h,c:0,n,tg:'',cl:'',lk:''}))}));
/* Pattern from the file: check every value, levels at most one deeper than before */
function vorlLies(j){let a;try{a=JSON.parse(String(j||'').slice(0,300000))}catch(_){return null}if(!Array.isArray(a))return null;const r=[],tg=v=>Number.isInteger(v)&&Math.abs(v)<=3650?v:null,T=(v,n)=>typeof v==='string'?v.slice(0,n):'';
 for(const z of a.slice(0,400)){if(!z||typeof z!=='object')continue;const t=T(z.t,200).trim();if(!t)continue;const l=r.length?clamp(Math.trunc(+z.l)||0,1,Math.min(2,r[r.length-1].l+1)):0,e=tg(z.e);let s=tg(z.s);if(s!==null&&e!==null&&s>e)s=null;r.push({l,t,s,e,h:Math.min(2000,num(z.h)),c:Math.min(1e8,num(z.c)),n:T(z.n,5000),tg:P.rein(FELD.tg,T(z.tg,600)),cl:clText(clLies(T(z.cl,8000))),lk:P.okUrl(T(z.lk,1000))})}
 return r.length?r:null}
const vorlagen=()=>memo('bd-vl',()=>recs('v/').map(r=>({id:r.id,t:String(r.t||'Template').slice(0,60),ord:+r.ord||0,k:vorlLies(r.j)})).filter(v=>v.k).sort((a,b)=>a.ord-b.ord||a.t.localeCompare(b.t,'en')));
const vorlLang=k=>Math.max(0,...k.map(z=>Math.max(z.e??0,z.s??0)));
const vorlInfo=v=>{const d=vorlLang(v.k),H=sum(v.k,z=>z.h);return[pl(v.k.length,'entry','entries'),d&&(d>=14?pl(Math.round(d/7),'week','weeks'):pl(d,'day','days')),H&&fN(H)+'\u00a0h'].filter(Boolean).join(', ')};
function vorlVon(x,o={}){const ab=frueh(x),r=[],off=d=>d&&ab?clamp(diffD(ab,d),0,3650):undefined,geh=(y,l)=>{const z={l,t:y.t};for(const[k,v]of[['s',off(y.s)],['e',off(y.e)],['h',o.std===0?0:y.h],['c',y.c],['n',o.not===0?'':y.n],['tg',y.tg],['cl',y.cl&&clText(clLies(y.cl).map(p=>({...p,an:false})))],['lk',y.lk]])if(v||v===0&&(k==='s'||k==='e'))z[k]=v;r.push(z);for(const k of kids(y.id))if(k.st!=='geparkt')geh(k,l+1)};geh(x,0);return r}
P.aktion({fn:'vorlagen',id:'bd-vorl',name:'Save as template',test:x=>kids(x.id).length>0,run:async x=>{
 const k=vorlVon(x);if(k.length>400){toast('A template holds at most 400 entries.');return}
 const w=await P.form({title:'Save as template',text:`${pl(k.length,'entry','entries')} with their intervals from the first date. Completed entries are open again in the template, parked ones are left out.`,fields:[{id:'t',name:'Name of the template',type:'text',max:60,pflicht:true,wide:true},{id:'std',name:'Include hours',type:'bool'},{id:'not',name:'Include notes',type:'bool'}],values:{t:kurz(x.t,60),std:1,not:1},ok:'Save as template'});
 const y=w&&it(x.id);if(!y)return;const j=JSON.stringify(vorlVon(y,w));if(j.length>250000){toast('The template is too large. Leave out the notes.');return}put('v/'+P.uid('v'),{t:w.t.trim(),j,ord:recs('v/').length+1},`Template “${w.t.trim()}” saved`)}});
function vorlBlatt(ziel){const b=sheet({title:'Templates',cls:'bd-vo',html:()=>{const l=vorlagen(),zeile=v=>h`<div class="bd-zl"><span class="ti"><b>${v.t}</b>${v.text?h`<small>${v.text}</small>`:''}<small>${vorlInfo(v)}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.vein" data-id="${v.id}">Insert</button>${v.mit?'':h`<button type="button" class="b klein" data-act="bd.vname" data-id="${v.id}">Rename</button><button type="button" class="b klein bad" data-act="bd.vweg" data-id="${v.id}">Remove</button>`}</span></div>`;
 return h`<h3>Your templates</h3>${l.length?l.map(zeile):h`<p class="mut">None yet. Open a goal or a stage and choose “Save as template”.</p>`}<h3 class="mt">Built-in templates</h3><p class="mut">General patterns to adapt. Intervals and hours are guide values.</p>${MITG.map(zeile)}`}});b.el.ziel=ziel}
const vorlHol=id=>vorlagen().find(v=>v.id===id)||MITG.find(v=>v.id===id);
act('bd.vorl',()=>{const z=pal?wohin(pal,pal.r||lies('')).id:'';pal?.bl.close();vorlBlatt(z&&it(z)&&z!==EINGANG?z:'')});P.cmd({fn:'vorlagen',name:'Insert template',run:()=>vorlBlatt()});
act('bd.vname',async b=>{const v=vorlHol(b.dataset.id);if(!v||v.mit)return;const w=await P.form({title:'Rename template',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:v.t},ok:'Rename'});if(w)put('v/'+v.id,{t:w.t.trim()},'Template renamed')});
act('bd.vweg',async b=>{const v=vorlHol(b.dataset.id);if(v&&!v.mit&&await P.ask({title:'Remove template',text:`“${v.t}” disappears from your templates. What you already created from it stays.`,ok:'Remove',bad:true}))save([['v/'+v.id,null]],'Template removed')});
/* Where does an item go in the plan? If there is not enough depth, steps move next to their stage and the heading in between is dropped. */
function vorlPlan(k,o){const z=o.p?it(o.p):null,basis=z?ebene(z)+1:0,L=l=>Math.min(basis+l,2),lang=vorlLang(k)||1,von=o.von||(o.bis?addD(o.bis,-lang):''),f=o.von&&o.bis?Math.max(0,diffD(o.von,o.bis))/lang:1,tag=v=>v===null||!von?'':addD(von,Math.round(v*f));let ausL=99,flach=false;
 const r=k.map((y,i)=>{const n=k[i+1],weg=!!n&&n.l>y.l&&L(n.l)===L(y.l);if(weg)flach=true;const drin=y.l<=ausL&&!o.aus.has(i);if(y.l<=ausL)ausL=drin?99:y.l;return{i,y,l:L(y.l),weg,drin,s:tag(y.s),e:tag(y.e)}});return{r,flach,von,bis:von?addD(von,Math.round(vorlLang(k)*f)):''}}
let vf=null;
function vorlForm(v,ziel=''){
 const f=vf={v,aus:new Set()};sheet({title:`Insert template “${v.t}”`,wide:true,cls:'bd-vf',onClose:()=>{if(vf===f)vf=null},html:h`<form data-sub="bd.vok" data-inp="bd.vf" data-chg="bd.vf"><div class="bd-ei"><div class="gitter">
 <label class="fe wide"><span>Name</span><input class="f" name="t" maxlength="200" value="${v.mit?v.k[0].t:v.t}" required autocomplete="off"></label>
 <label class="fe"><span>Goes into</span><select class="f" name="p"><option value="">Separate goal</option>${kids('').flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}"${x.id===ziel?h` selected`:''}>${x.p?'\u2003':''}${x.t}</option>`)}</select></label>
 <label class="fe" data-t="b"><span>Area</span><select class="f" name="b">${Object.entries(AREA).map(([a,t])=>h`<option value="${a}"${(S.a||{pruefung:'studium',bewerbung:'beruf',projekt:'projekt'}[v.mit?v.id:'']||'leben')===a?h` selected`:''}>${t}</option>`)}</select></label>
 <label class="fe"><span>Start</span><input class="f" type="date" name="von" value="${today()}"></label><label class="fe"><span>End</span><input class="f" type="date" name="bis"></label>
 <p class="mut wide">If you only know the end, clear the start and it is calculated backwards. With both dates the intervals shrink or stretch.</p>
 <label class="chk wide"><input type="checkbox" name="std" checked>${v.mit?'Include guide values for hours':'Include hours'}</label></div><div class="bd-vv" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="submit" class="b pri bd-mok">Insert</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`});vfNeu()}
const vfLies=()=>{const e=$('.bd-vf form').elements;return{t:e.t.value.trim(),p:it(e.p.value)?e.p.value:'',b:Object.hasOwn(AREA,e.b.value)?e.b.value:'leben',von:okD(e.von.value),bis:okD(e.bis.value),std:e.std.checked,aus:vf.aus}};
function vfNeu(){const o=vfLies(),{k}=vf.v,r=vorlPlan(k,o),d=r.r.filter(z=>z.drin&&!z.weg),H=o.std?sum(d,z=>z.y.h):0,fe=$('.bd-vf form'),um=o.von&&o.bis&&o.bis<o.von;$('[data-t=b]',fe).hidden=!!o.p;const kn=$('.bd-mok',fe);kn.disabled=!d.length||um;kn.textContent=d.length?`Insert ${pl(d.length,'entry','entries')}`:'Insert';vf.r=r;vf.o=o;
 const st=$('.bd-vb',fe)?.scrollTop||0,f=P.fokus($('.bd-vv',fe));set($('.bd-vv',fe),h`<p><b>${pl(d.length,'entry','entries')}</b>${H?`, ${fN(H)} h`:''}${r.von?`, ${fD(r.von)} to ${fD(r.bis)}`:', without dates'}</p>${um?h`<p class="late">The end is before the start.</p>`:r.von&&r.von<today()?h`<p class="late">The start is in the past. With a later start the intervals shrink.</p>`:''}${r.flach?h`<p class="mut">There is not enough room for all levels under “${kurz(it(o.p).t,40)}”. That is why steps are placed directly below it.</p>`:''}<div class="bd-vb">${r.r.filter(z=>!z.weg).map(z=>h`<label class="bd-vr l${z.l}${z.drin?'':' aus'}"><input type="checkbox" class="kl" name="z" value="${z.i}" data-k="vz${z.i}"${z.drin?h` checked`:''}><span><span>${z.i?z.y.t:o.t||z.y.t}</span>${z.s?h`<span class="mk">from ${fDj(z.s)}</span>`:''}${z.e?h`<span class="mk">by ${fDj(z.e)}</span>`:''}${o.std&&z.y.h?h`<span class="mk">${fN(z.y.h,2)} h</span>`:''}</span></label>`)}</div>`);f();const l=$('.bd-vb',fe);if(l)l.scrollTop=st}
const vfWas=(f,e)=>{if(!vf)return;const t=e.target;if(t.name==='z'){if(e.type!=='change')return;t.checked?vf.aus.delete(+t.value):vf.aus.add(+t.value)}vfNeu()};inp('bd.vf',vfWas);chg('bd.vf',vfWas);
act('bd.vein',b=>{const v=vorlHol(b.dataset.id),d=b.closest('dialog'),z=d.ziel||'';d.close();if(v)vorlForm(v,z)});
function vorlOps(r,o){const pid=['','',''],ops=[];for(const z of r){if(!z.drin||z.weg)continue;const{y}=z,p=pid.slice(0,z.l).reverse().find(Boolean)||o.p||'';
  const n=neu({t:z.i?y.t:o.t||y.t,p,b:p?'':o.b,s:z.s,e:z.e,h:o.std?y.h:0,c:y.c,n:y.n,tg:y.tg,cl:y.cl,lk:y.lk},ops.length);ops.push(n);pid[z.l]=n[0];for(let i=z.l+1;i<3;i++)pid[i]=''}return ops}
sub('bd.vok',()=>{vfNeu();const{r,o,v}=vf;if(o.von&&o.bis&&o.bis<o.von)return;const ops=vorlOps(r.r,o);if(!ops.length)return;$('.bd-vf').close();if(save(ops,`Template “${v.t}” inserted, ${pl(ops.length,'entry','entries')}`)){for(const[i,x]of ops)if(ebene(it(i))<2&&!x.p)S.open[i]=1;if(o.p)S.open[o.p]=1;zeig(ops[0][0])}});

/* ==================== Precise search ====================
   All words must occur. "or", "-", brackets and quotes work as usual, plus keywords such as area:money or h>2, in English and German.
   What cannot be interpreted is searched as a word. qBaum returns {k:'und|oder|nicht|wort|test', t explanation, fremd: searched as a word}. */
const fz=s=>falte(s).replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/ss/g,'s').replace(/[^a-z0-9]/g,'');
const HATS={datum:['a date',x=>x.e],termin:0,beginn:['a start',x=>x.s],stunden:['hours',x=>x.h],schatzung:0,kosten:['costs',x=>x.c],notiz:['a note',x=>x.n],schlagwort:['a tag',x=>x.tg],tag:0,link:['a link',x=>x.lk],checkliste:['a checklist',x=>x.cl],schritte:['entries below',x=>kids(x.id).length],unterpunkte:0};
HATS.termin=HATS.datum;HATS.schatzung=HATS.stunden;HATS.tag=HATS.schlagwort;HATS.unterpunkte=HATS.schritte;
/* English words next to the German ones. The German ones come first so that searches saved with the German version keep their meaning. */
const HATE={date:HATS.datum,start:HATS.beginn,hours:HATS.stunden,estimate:HATS.stunden,cost:HATS.kosten,costs:HATS.kosten,note:HATS.notiz,notes:HATS.notiz,tags:HATS.tag,checklist:HATS.checkliste,steps:HATS.schritte,subitems:HATS.schritte};
const STS={offen:'offen',lauft:'laeuft',fertig:'fertig',erledigt:'fertig',geparkt:'geparkt'},STE={open:'offen',progress:'laeuft',inprogress:'laeuft',running:'laeuft',done:'fertig',completed:'fertig',parked:'geparkt'};
const ISTS={uberfallig:['overdue',late],ziel:['a goal',x=>!x.p],etappe:['a stage',x=>!!x.p&&kids(x.id).length>0],schritt:['a step',isLeaf],heute:['up today',x=>!done(x)&&(x.e===today()||hat('pd')&&x.pd===today())],woche:['due this week',x=>x.e>=montag(today())&&x.e<=addD(montag(today()),6)],vorschlag:['a suggestion',x=>x.q==='vorschlag']};
const ISTE={overdue:ISTS.uberfallig,goal:ISTS.ziel,stage:ISTS.etappe,step:ISTS.schritt,today:ISTS.heute,week:ISTS.woche,suggestion:ISTS.vorschlag};
const SE={area:'bereich',is:'ist',with:'mit',has:'mit',without:'ohne',no:'ohne'};
/* The value under a word: first an exact match in any list, then the first list with a word that starts like it */
const finde=(w,...l)=>{if(!w)return;for(const o of l)if(Object.hasOwn(o,w))return o[w];for(const o of l){const k=Object.keys(o).find(k=>k.startsWith(w));if(k)return o[k]}};
/* German names of areas, fields and choices, for searches from German plans */
const BDE={beruf:'beruf',studium:'abschlusse',sicht:'sichtbarkeit',geld:'geld',projekt:'eigeneprojekte projects',leben:'leben'};
const FDE={w:'gewicht',nu:'nutzen1bis10 nutzen',dr:'dringlichkeit1bis10 dringlichkeit',ri:'risikooderchance1bis10 risikooderchance',si:'sicherheitin sicherheit',fr:'freude1bis10 freude',mu:'pflicht',pd:'eingeplantam eingeplant',ph:'davonandiesemtag',pt:'beginnum uhrzeit',en:'notigeenergie energie',rc:'wiederholen',rn:'abstand',rb:'wiederholenbis',ra:'abdemtagdererledigungzahlen aberledigung',ww:'wartetauf',wd:'nachfassenam',wy:'warumistdirdaswichtig warum',zv:'zuversichtvon0bis10 zuversicht',ei:'wasstehtaufdemspiel einsatz',wn:'wenndannplan wenndann',pi:'prufenalle prufenallewochen',pl:'zuletztgepruftam zuletztgepruft',dp:'mussvorherfertigsein vorganger',fix:'terminstehtfest festertermin',h1:'stundenwennesgutlauft stundenbesterfall',h2:'stundenwennesschlechtlauft stundenschlechtesterfall',al:'erinnern',cl:'punkteeinerjezeile punkte checkliste',lk:'link'};
const ODE={en:{1:'niedrig',2:'mittel',3:'hoch'},rc:{tag:'taglich',werktag:'montagbisfreitag',woche:'wochentlich',monat:'monatlich',jahr:'jahrlich'},al:{0:'amtagselbst',1:'einentagvorher',3:'dreitagevorher',7:'einewochevorher',14:'zweiwochenvorher',30:'einenmonatvorher'}};
/* Keywords one can ask for: fixed ones and those of the enabled features, by name and id */
const suchFelder=()=>memo('bd-sf',()=>{const m=new Map(),T=(n,name,typ,hol,f)=>n.forEach(k=>m.has(k)||m.set(k,{name,typ,hol,f}));
 T(['bis','fallig','ende','termin'],'Due','date',x=>x.e);T(['ab','beginn','von'],'Start','date',x=>x.s);T(['erledigt','fertigam'],'Done','date',x=>x.d);T(['h','stunden','std'],'Hours','num',x=>x.h);T(['kosten','euro','c'],'Cost','num',x=>x.c);
 T(['titel','name'],'Name','text',x=>x.t);T(['notiz'],'Note','text',x=>x.n);T(['ziel'],'Goal','text',x=>root(x).t);T(['in','unter'],'Under','text',x=>[x,...anc(x)].map(y=>y.t).join('\n'));if(on('tags'))T(['tag','schlagwort'],'Tag','tags',x=>[x,...anc(x)].flatMap(tagsVon));
 const F=Object.values(FELD).filter(f=>hat(f.id)&&!f.versteckt&&f.name&&f.id!=='tg'),nimm=(f,n)=>{const a=feldArt(f);T(n.filter(Boolean),f.name.split(',')[0],a==='area'||a==='url'||a==='time'?'text':a,x=>x[f.id]||'',f)},eig=f=>f.id.startsWith('u_'),namen=f=>[fz(f.name),fz(f.name.split(',')[0]),fz(f.xl||''),f.id.replace(/^u_/,'')];
 /* Order: German names, own fields, English words, English names. A field someone called "Note" keeps its name. */
 for(const f of F)if(!eig(f))nimm(f,[...(FDE[f.id]||'').split(' ').map(fz),f.id]);for(const f of F)if(eig(f))nimm(f,namen(f));
 for(const[k,n]of[['bis','by due until end deadline date'],['ab','from start'],['erledigt','done completed'],['h','hours hour hrs'],['kosten','cost costs'],['titel','title'],['notiz','note notes'],['ziel','goal'],['in','under'],['tag','tags']]){const z=m.get(k);if(z)for(const w of n.split(' ').map(fz))if(!m.has(w))m.set(w,z)}
 for(const f of F)if(!eig(f))nimm(f,namen(f));return m});
const OPT={'<':'before','>':'after','<=':'by','>=':'from'},OPN={'<':'under','>':'over','<=':'at most','>=':'at least'};
/* A single word with a keyword: "by<1/6/2027", "h>2", the "-" is already gone. Returns a test or null. */
function qAngabe(r){
 const i=r.search(/[:<>=]/);if(i<1||i===r.length-1&&r.length<2)return null;const n0=fz(r.slice(0,i)),name=Object.hasOwn(SE,n0)&&!suchFelder().has(n0)?SE[n0]:n0,op0=/^:?(<=|>=|<|>|=)?/.exec(r.slice(i)),op=(op0[1]||'').replace(/^=$/,''),w=r.slice(i+op0[0].length).trim(),fw=fz(w);
 if(!w)return['bereich','b','status','ist','mit','ohne'].includes(name)||suchFelder().has(name)?{k:'test',leer:true,f:()=>true,t:''}:null;const ja=(t,f)=>({k:'test',t,f}),vor=(o,de={})=>Object.keys(o).filter(k=>[fz(k),fz(String(o[k])),...(de[k]||'').split(' ').map(fz)].some(z=>z.startsWith(fw)));
 if(!op){
  if(name==='bereich'||name==='b'){const l=vor(AREA,BDE);return l.length&&fw?ja('Area '+l.map(k=>AREA[k]).join(' or '),x=>l.includes(area(x))):null}
  if(name==='status'){const k=finde(fw,STS,STE);return k?ja('Status '+ST[k],x=>eff(x)===k):null}
  if(name==='ist'){const k=finde(fw,ISTS,STS,ISTE,STE);return!k?null:Array.isArray(k)?ja('is '+k[0],k[1]):ja('is '+ST[k].toLowerCase(),x=>eff(x)===k)}
  if(name==='mit'||name==='ohne'){const kurz=(...l)=>finde(fw,...l.map(o=>fw.length>2||Object.hasOwn(o,fw)?o:{})),z=suchFelder().get(fw),k=kurz(HATS)||(z?.f?.id.startsWith('u_')?null:kurz(HATE)),F=!k&&z,g=k?k[1]:F&&(x=>Array.isArray(F.hol(x))?F.hol(x).length:F.hol(x));if(!g)return null;const n=k?k[0]:'“'+F.name+'”';return name==='mit'?ja('with '+n,x=>!!g(x)):ja('without '+n.replace(/^an? /,''),x=>!g(x))}}
 const F=suchFelder().get(name);if(!F)return null;
 if(F.typ==='num'){const m=/^(\d+(?:[.,]\d+)?)(?:-(\d+(?:[.,]\d+)?))?$/.exec(w);if(!m)return null;const a=+m[1].replace(',','.'),b=m[2]?+m[2].replace(',','.'):a,v=x=>+F.hol(x)||0;return op?ja(`${F.name} ${OPN[op]} ${fN(a,2)}`,{'<':x=>v(x)&&v(x)<a,'>':x=>v(x)>a,'<=':x=>v(x)&&v(x)<=a,'>=':x=>v(x)>=a}[op]):ja(`${F.name} ${fN(a,2)}${m[2]?' to '+fN(b,2):''}`,x=>v(x)>=a&&v(x)<=b)}
 if(F.typ==='date'){const W=w.split(/\s+/).map(r=>({r,f:falte(r)})),z=zeit(W,0,today(),true)||(z=>z&&{von:z.e||z.s,bis:z.e||z.s})(frist(W,0,today()));if(!z||!z.von)return null;const d=F.hol,t=op==='<'||op==='>='?fD(z.von):op?fD(z.bis):z.von===z.bis?fD(z.von):fD(z.von)+' to '+fD(z.bis);
  return ja(op?`${F.name} ${OPT[op]} ${t}`:`${F.name} ${z.von===z.bis?'on ':''}${t}`,{'<':x=>d(x)&&d(x)<z.von,'>':x=>d(x)>z.bis,'<=':x=>d(x)&&d(x)<=z.bis,'>=':x=>d(x)>=z.von,'':x=>d(x)>=z.von&&d(x)<=z.bis}[op])}
 if(op)return null;if(F.typ==='tags')return ja('Tag #'+w,x=>F.hol(x).some(t=>fz(t).startsWith(fw)));
 if(F.typ==='bool'){const an=!/^(nein|0|aus|no|off)$/.test(fw);return ja(`${F.name} ${an?'yes':'no'}`,x=>!!F.hol(x)===an)}
 if(F.typ==='wahl'){const o=optn(F.f),l=vor(o,ODE[F.f.id]);return l.length&&fw?ja(`${F.name} ${l.map(k=>o[k]).join(' or ')}`,x=>l.includes(String(F.hol(x)))):null}
 const g=falte(w);return ja(`${F.name} contains “${w}”`,x=>falte(F.typ==='ids'?feldText(F.f,F.hol(x)):F.hol(x)).includes(g))}
const ZU={'"':'"','„':'“”"','“':'”"“','»':'«','«':'»'};
function qTeile(q){const t=[];let i=0,tief=0;while(i<q.length&&t.length<120){const c=q[i];if(/\s/.test(c)){i++;continue}if(c==='('){t.push({k:'('});tief++;i++;continue}if(c===')'&&tief){t.push({k:')'});tief--;i++;continue}
  let r='',zitat=false,j=i;while(j<q.length){const d=q[j];if(Object.hasOwn(ZU,d)){let e=j+1;while(e<q.length&&!ZU[d].includes(q[e]))e++;if(e<q.length){if(!r||r==='-')zitat=true;r+=q.slice(j+1,e);j=e+1;continue}j++;continue}if(/\s/.test(d)||d===')'&&tief)break;if(d==='('&&r==='-')break;r+=d;j++}
  i=Math.max(j,i+1);if(r==='-'&&q[i]==='(')t.push({k:'-'});else if(r.startsWith('-')&&r.length>1){t.push({k:'-'});t.push({k:'w',r:r.slice(1),zitat})}else if(r&&r!=='-')t.push({k:'w',r,zitat})}return t}
function qBaum(q){
 const T=qTeile(String(q||'').toLowerCase().slice(0,400));let i=0,fremd=[];const wort=(r)=>({k:'wort',w:worte(r.replace(/\s+/g,'\u0001')).map(l=>l.map(z=>z.replace(/\u0001/g,' ')))[0]||[''],t:'“'+r+'”'}),istW=(z,l)=>z&&z.k==='w'&&!z.zitat&&l.includes(z.r);
 const atom=()=>{const z=T[i];if(!z)return null;if(z.k==='-'||istW(z,['nicht','not'])&&T[i+1]&&T[i+1].k!==')'){i++;const x=atom();return x&&(x.leer?x:{k:'nicht',x,t:'not '+(x.k==='oder'||x.k==='und'?`(${x.t})`:x.t)})}
  if(z.k==='('){i++;const x=oder();if(T[i]?.k===')')i++;return x}if(z.k===')'){i++;return atom()}i++;if(z.zitat)return wort(z.r);
  if(/^#[\p{L}\d_/-]+$/u.test(z.r)&&on('tags')){const g=falte(z.r.slice(1));return{k:'test',t:'Tag '+z.r,f:x=>[x,...anc(x)].some(y=>tagsVon(y).some(t=>falte(t)===g||falte(t).startsWith(g+'/')))}}
  const a=qAngabe(z.r);if(a)return a;if(/^[\p{L}_]+(:|[<>]=?)/u.test(z.r))fremd.push(z.r);return wort(z.r)};
 const verb=(l,k,w)=>{l=l.filter(x=>x&&!x.leer);return l.length<2?l[0]||null:{k,l,t:l.map(x=>x.k==='oder'&&k==='und'?`(${x.t})`:x.t).join(w)}};
 const und=()=>{const l=[];while(T[i]&&T[i].k!==')'){if(istW(T[i],['oder','or','|'])&&l.length)break;if(istW(T[i],['und','and','&'])&&l.length&&T[i+1]){i++;continue}const x=atom();if(x)l.push(x)}return verb(l,'und',' and ')};
 const oder=()=>{const l=[und()];while(istW(T[i],['oder','or','|'])){i++;l.push(und())}return verb(l,'oder',' or ')};
 const l=[];while(i<T.length){const v=i,x=oder();if(x)l.push(x);if(i===v)i++}const b=verb(l,'und',' and ');const nurW=x=>!x||x.k==='wort'||x.k==='und'&&x.l.every(nurW);return{b,fremd,einfach:!T.some(z=>z.zitat)&&nurW(b)}}
/* Text of an entry together with everything above it: if the goal matches, its steps match too */
const qText=()=>memo('bd-qt',()=>{const m=new Map(),f=x=>{let r=m.get(x.id);if(r===undefined){const p=par(x);r=falte(x.t+'\n'+x.n+(x.tg?'\n#'+x.tg.split(' ').join(' #'):''))+(p?'\n'+f(p):'');m.set(x.id,r)}return r};items().forEach(f);return m});
const qPasst=(b,x)=>!b?true:b.k==='und'?b.l.every(y=>qPasst(y,x)):b.k==='oder'?b.l.some(y=>qPasst(y,x)):b.k==='nicht'?!qPasst(b.x,x):b.k==='wort'?(z=>b.w.some(w=>z.includes(w)))(qText().get(x.id)||''):!!b.f(x);
const qFrage=q=>memo('bd-q:'+q,()=>qBaum(q));
P.provide('treffer','suche',(x,q)=>qPasst(qFrage(q).b,x));
/* The core shows everything below each result. With "status:open" that would be wrong, so the filter checks every entry itself once more. */
P.filter({fn:'suche',id:'bd-suche',test:x=>{const q=S.q.trim().toLowerCase();return!q||qPasst(qFrage(q).b,x)},html:()=>{const q=S.q.trim().toLowerCase(),r=q?qFrage(q):null;return h`<button type="button" class="b klein" data-act="bd.hilfe">Search help</button>${r&&(!r.einfach||r.fremd.length)?h`<p class="mut bd-sv">${r.b&&!r.einfach?`Searching for: ${r.b.t}.`:''}${r.fremd.length?` Searched as a word because it is unknown: ${r.fremd.map(z=>`“${z}”`).join(', ')}.`:''}</p>`:''}`}});
const qBsp=()=>{const d=addM(today().slice(0,8)+'01',2);return[['area:money status:open','Everything open in the area Money'],[`by<${d} without:hours`,`Due before ${fD(d)}, no estimate yet`],['is:overdue','Everything that is overdue'],['h>4 is:step','Steps over 4 hours'],['(application or form) -tax','One of the two words, but not “tax”'],['"first version"','Exactly these words in this order'],...(on('tags')?[['#'+(alleTags()[0]?.[0]||'study'),'Everything with this tag']]:[]),['by:'+falte(MON[+addM(today(),1).slice(5,7)-1]),'Due in this month']]};
/* The keywords of the enabled features, each once under the shortest name that the search understands: "Repeat until" becomes repeatUntil */
const qNamen=()=>{const m=suchFelder();return[...new Set([...m.values()].map(z=>z.f).filter(Boolean))].map(f=>[f.xl,f.name.split(',')[0],f.name].find(n=>n&&m.get(fz(n))?.f===f)).filter(Boolean).map(n=>n.split(/[^\p{L}\d]+/u).filter(Boolean).map((w,i)=>i?w[0].toUpperCase()+w.slice(1):w.toLowerCase()).join('')+':')};
act('bd.hilfe',()=>{const eig=qNamen();sheet({title:'Search help',html:h`<p class="mut">Tap an example to try it.</p>${qBsp().map(([q,t])=>h`<button type="button" class="mz bd-qb" data-act="bd.qbsp" data-w="${q}"><code>${q}</code><small>${t}</small></button>`)}
 <h3 class="mt">What the search understands</h3><dl class="bd-dl">${[['Several words','must all occur, in the name, in the note or in what is above it'],['or','one of the two is enough, brackets group them'],['-word','does not occur'],['"two words"','appear exactly like this'],['area: status: goal: in:','for example status:progress or in:"chapter one"'],['by from done','with : < > and a date, also today, march, 2028 or q3. In 3/5 the day comes first.'],['h cost',h`with : < > and a number, <span class="bd-nb">h:2-5</span> means from 2 to 5`],['is:','open, progress, done, parked, overdue, goal, stage, step, today, week'],['with: without:','date, start, hours, cost, note, tag, link, checklist']].map(([a,b])=>h`<dt><code>${a}</code></dt><dd>${b}</dd>`)}${eig.length?h`<dt>More keywords</dt><dd>${eig.join(' ')}</dd>`:''}</dl>`})});
act('bd.qbsp',b=>{const q=b.dataset.w;b.closest('dialog').close();const los=()=>{filtern({q});if(!P.VIEW[S.v]?.filter)P.go('ziele')};if(on('suche'))los();else P.ask({title:'Precise search',text:'“Precise search” is switched off. Do you want to switch it on?',ok:'Switch on'}).then(ja=>{if(ja){P.schalte(['suche'],true);los()}})});

/* ==================== Saved views ====================
   Saved is what defines the filter row and the view itself. When it is brought back, every value is checked. */
const AZ={bdTg:'text',bdOf:'zahl',bdLg:'text',bdLs:'text',bdLr:'zahl',bdLf:'liste',bdRg:'text',bdQe:'text',bdGz:'text'};
const anJetzt=()=>{const j={};for(const k in AZ)if(S[k]!==undefined&&S[k]!==''&&S[k]!==0)j[k]=S[k];return{v:S.v,q:S.q.trim(),a:S.a,y:S.y,p:S.p?1:0,so:S.so,sp:S.sp.join(' '),lv:S.lv,j:JSON.stringify(j)}};
const anListe=()=>memo('bd-an',()=>recs('a/').filter(r=>typeof r.v==='string'&&Object.hasOwn(P.VIEW,r.v)).map(r=>({...r,t:String(r.t||'Unnamed').slice(0,60)})).sort((a,b)=>(+a.ord||0)-(+b.ord||0)||a.t.localeCompare(b.t,'en')));
const anGleich=(a,b)=>['v','q','a','y','so','sp','lv','j'].every(k=>String(a[k]??'')===String(b[k]??''))&&!!a.p===!!b.p,anAktiv=()=>{const j=anJetzt();return anListe().find(a=>anGleich(a,j))};
function anHol(id){const a=anListe().find(z=>z.id===id);if(!a)return;const V=P.VIEW[a.v];if(V.fn&&!on(V.fn)){P.ask({title:a.t,text:`This view needs “${P.FN[V.fn].name}”. The feature is switched off. Do you want to switch it on?`,ok:'Switch on'}).then(ja=>{if(ja){P.schalte([V.fn],true);anHol(id)}});return}
 let j={};try{const z=JSON.parse(String(a.j||'{}').slice(0,5000));if(z&&typeof z==='object')j=z}catch(_){}
 for(const[k,art]of Object.entries(AZ)){const v=Object.hasOwn(j,k)?j[k]:undefined;S[k]=art==='zahl'?(v?1:0):art==='liste'?(Array.isArray(v)?v.filter(i=>typeof i==='string').slice(0,30):undefined):typeof v==='string'?v.slice(0,80):undefined;if(S[k]===undefined)delete S[k]}
 S.so=String(a.so||'plan').slice(0,40);S.sp=String(a.sp||'').split(' ').filter(Boolean).slice(0,40);S.lv=['0','1','s'].includes(a.lv)?a.lv:'1';filtern({q:String(a.q||'').slice(0,400),a:Object.hasOwn(AREA,a.a||'')?a.a:'',y:YRS.includes(a.y)?a.y:'',p:!!a.p});P.go(a.v)}
async function anSichern(){const w=await P.form({title:'Save view',text:`Saves “${P.VIEW[S.v].name}” with search, filters, sorting and columns.`,fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:S.q.trim()||(S.a?AREA[S.a]:'')},ok:'Save'});if(!w)return;const t=w.t.trim(),alt=anListe().find(a=>a.t===t);
 if(alt&&!await P.ask({title:'Name already taken',text:`“${t}” already exists. Do you want to overwrite the view with the current state?`,ok:'Overwrite'}))return;save([['a/'+(alt?alt.id:P.uid('a')),{t,...anJetzt(),ord:alt?+alt.ord||0:anListe().length+1}]],alt?`View “${t}” overwritten`:`View “${t}” saved`)}
P.filter({fn:'ansichten',id:'bd-ansichten',test:()=>true,html:()=>{const l=anListe(),an=anAktiv();return h`<select class="f" id="bd-fa" aria-label="Saved views" data-chg="bd.fa"><option value="">${l.length?'Saved views':'Save view'}</option>${l.map(a=>h`<option value="o:${a.id}"${an===a?h` selected`:''}>${a.t}</option>`)}<option value="*neu">Save this view</option>${l.length?h`<option value="*alle">Manage views</option>`:''}</select>`}});
chg('bd.fa',e=>{const w=e.value;if(w.startsWith('o:'))return anHol(w.slice(2));later();if(w==='*neu')anSichern();else if(w==='*alle')anBlatt()});
function anBlatt(){sheet({title:'Saved views',html:()=>{const l=anListe();return h`${l.length?l.map(a=>h`<div class="bd-zl"><button type="button" class="ti" data-act="bd.anauf" data-id="${a.id}"><b>${a.t}</b><small>${[P.VIEW[a.v].name,a.q&&`search “${kurz(a.q,40)}”`,a.a&&AREA[a.a],a.y].filter(Boolean).join(', ')}</small></button><span class="bd-zb"><button type="button" class="b klein" data-act="bd.anname" data-id="${a.id}">Rename</button><button type="button" class="b klein bad" data-act="bd.anweg" data-id="${a.id}">Remove</button></span></div>`):h`<p>None yet. Set up a view the way you often need it and save it under a name.</p>`}<div class="row mt"><button type="button" class="b" data-act="bd.anneu">Save current view</button></div>`}})}
act('bd.anl',()=>anBlatt());act('bd.anneu',b=>{b.closest('dialog').close();anSichern()});act('bd.anauf',b=>{b.closest('dialog').close();anHol(b.dataset.id)});
act('bd.anname',async b=>{const a=anListe().find(z=>z.id===b.dataset.id);if(!a)return;const w=await P.form({title:'Rename view',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:a.t},ok:'Rename'});if(w)put('a/'+a.id,{t:w.t.trim()},'View renamed')});
act('bd.anweg',b=>{const a=anListe().find(z=>z.id===b.dataset.id);if(a)save([['a/'+a.id,null]],`View “${a.t}” removed`)});
P.cmd({fn:'ansichten',name:'Save this view',run:()=>anSichern()});P.cmd({fn:'ansichten',name:'Manage saved views',run:()=>anBlatt()});

/* ==================== Custom fields ====================
   The definitions come from the file and are checked before they become a field. */
const EA={text:'Text',num:'Number',wahl:'Choice',bool:'Yes or no',date:'Date'},EF={'':'All entries',z:'Only goals',s:'Only stages and steps'};
const EXCEL=['id','belongs to','level','area','what','start','deadline','hours','cost','note','gehört zu','ebene','bereich','was','beginn','bis','status','stunden','kosten','notiz'];
function feldLies(r){
 if(!/^[a-z0-9]{1,20}$/.test(r.id)||typeof r.t!=='string'||!r.t.trim()||!Object.hasOwn(EA,r.ty))return null;const o=new Map();
 if(r.ty==='wahl'){let l;try{l=JSON.parse(String(r.op||'[]').slice(0,20000))}catch(_){return null}if(!Array.isArray(l))return null;for(const z of l.slice(0,40))if(Array.isArray(z)&&/^[a-z0-9]{1,12}$/i.test(z[0])&&typeof z[1]==='string'&&z[1].trim()&&!o.has(z[0]))o.set(z[0],z[1].trim().slice(0,60));if(!o.size)return null}
 return{id:r.id,t:r.t.trim().slice(0,40),ty:r.ty,op:o,un:r.ty==='num'&&typeof r.un==='string'?r.un.trim().slice(0,12):'',fu:Object.hasOwn(EF,r.fu||'')?r.fu||'':'',ord:+r.ord||0}}
const eigFelder=()=>recs('f/').map(feldLies).filter(Boolean).sort((a,b)=>a.ord-b.ord||a.t.localeCompare(b.t,'en')).slice(0,40);
let feldSig='';
function felderLaden(){
 const l=eigFelder(),sig=JSON.stringify(l.map(f=>[f.id,f.t,f.ty,[...f.op],f.un,f.fu]));if(sig===feldSig)return;feldSig=sig;for(const k of Object.keys(FELD))if(k.startsWith('u_'))delete FELD[k];
 const da=new Set([...EXCEL,...Object.values(FELD).map(f=>(f.xl||'').toLowerCase())]);
 for(const f of l){let xl=f.t;for(let i=2;da.has(xl.toLowerCase());i++)xl=`${f.t} (custom field${i>2?' '+(i-1):''})`;da.add(xl.toLowerCase());
  P.field({id:'u_'+f.id,fn:'eigenefelder',type:f.ty,sec:'Custom fields',name:f.t,col:true,xl,unit:f.un||undefined,...(f.ty==='wahl'?{options:Object.fromEntries(f.op)}:{}),...(f.ty==='text'?{max:300}:{}),...(f.ty==='num'?{min:-1e9,max:1e9}:{}),...(f.fu?{nur:x=>f.fu==='z'?!x.p:!!x.p}:{})})}
 /* Read the entries again so that their values match the current definition */
 if(P.loaded){P.take(Store.data);later()}}
hook('start','',felderLaden);hook('draw','',felderLaden);hook('saved','',ops=>{if(ops.some(([k])=>k.startsWith('f/')))felderLaden()});
const feldNutzer=id=>items().filter(x=>x['u_'+id]);
function feldBlatt(){sheet({title:'Custom fields',html:()=>{const l=eigFelder();return h`<p class="mut mb">They appear in the entry, in the table, in the exchange with Excel and in the free list.</p>${l.map(f=>h`<div class="bd-zl"><span class="ti"><b>${f.t}</b><small>${[EA[f.ty]+(f.un?` in ${f.un}`:''),f.ty==='wahl'&&[...f.op.values()].slice(0,6).join(', ')+(f.op.size>6?' …':''),f.fu&&EF[f.fu],feldNutzer(f.id).length?`Filled in for ${pl(feldNutzer(f.id).length,'entry','entries')}`:'Not filled in anywhere yet'].filter(Boolean).join('. ')}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.feld" data-id="${f.id}">Change</button><button type="button" class="b klein bad" data-act="bd.feldweg" data-id="${f.id}">Remove</button></span></div>`)}${l.length?'':h`<p>None yet. Examples: place, contact person, room number, difficulty.</p>`}<div class="row mt"><button type="button" class="b pri" data-act="bd.feld">Create field</button></div>`}})}
act('bd.felder',()=>feldBlatt());P.cmd({fn:'eigenefelder',name:'Set up custom fields',run:()=>feldBlatt()});
slot('tabelle-kopf','eigenefelder',()=>P.rw?h`<button type="button" class="b" data-act="bd.felder">Custom fields</button>`:'');
/* Match lines to the old choices: the same text keeps its key, changed in the same position means renamed */
function wahlOrdnen(alt,zeilen){const nachText=new Map([...alt].map(([k,t])=>[t.toLowerCase(),k])),L=[...alt.keys()],bleibt=new Set(zeilen.map(t=>nachText.get(t.toLowerCase())).filter(Boolean)),benutzt=new Set(bleibt);
 return zeilen.map((t,i)=>{let k=nachText.get(t.toLowerCase());if(!k&&L[i]&&!bleibt.has(L[i])&&!benutzt.has(L[i]))k=L[i];if(!k){let n=1;while(alt.has('w'+n)||benutzt.has('w'+n))n++;k='w'+n}benutzt.add(k);return[k,t]})}
act('bd.feld',async b=>{
 const f=b.dataset.id?eigFelder().find(z=>z.id===b.dataset.id):null;if(b.dataset.id&&!f)return;const nutz=f?feldNutzer(f.id):[],fest=nutz.length>0;
 const w=await P.form({title:f?`Change field “${f.t}”`:'Create field',text:fest?`Filled in for ${pl(nutz.length,'entry','entries')}. The type therefore stays “${EA[f.ty]}”.`:'',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true},...(fest?[]:[{id:'ty',name:'Type',type:'wahl',options:EA,std:'text'}]),...(!fest||f.ty==='wahl'?[{id:'op',name:'Choices, one per line',type:'area',max:2500,help:'Only for the type “Choice”.'}]:[]),...(!fest||f.ty==='num'?[{id:'un',name:'Unit',type:'text',max:12,help:'Only for the type “Number”, for example km.'}]:[]),{id:'fu',name:'Applies to',type:'wahl',options:EF,std:''}],
  values:f?{t:f.t,ty:f.ty,op:[...f.op.values()].join('\n'),un:f.un,fu:f.fu}:{ty:'text'},ok:f?'Save':'Create',check:w=>{const ty=fest?f.ty:w.ty,t=w.t.trim().toLowerCase(),l=zl(w.op);
   if(EXCEL.includes(t)||Object.values(FELD).some(z=>z.id!=='u_'+f?.id&&((z.xl||'').toLowerCase()===t||(z.name||'').toLowerCase()===t)))return'This name already exists. Please choose another one.';
   if(ty!=='wahl')return'';if(!l.length)return'Please enter at least one choice.';if(l.length>40)return'At most 40 choices.';if(l.some(z=>z.length>60))return'A choice can have at most 60 characters.';if(new Set(l.map(z=>z.toLowerCase())).size<l.length)return'One choice is listed twice.';
   if(f?.ty==='wahl'){const da=new Set(wahlOrdnen(f.op,l).map(z=>z[0]));for(const[k,name]of f.op){const n=da.has(k)?0:nutz.filter(x=>x['u_'+f.id]===k).length;if(n)return`“${name}” is set for ${pl(n,'entry','entries')}. Change them first or keep the choice.`}}return''}});
 if(!w)return;const ty=fest?f.ty:w.ty,id=f?f.id:(Date.now().toString(36)+Math.random().toString(36).slice(2,6)).slice(0,20);
 if(save([['f/'+id,{t:w.t.trim(),ty,...(ty==='wahl'?{op:JSON.stringify(wahlOrdnen(f?.ty==='wahl'?f.op:new Map(),zl(w.op)))}:{}),...(ty==='num'?{un:w.un.trim()}:{}),fu:w.fu,ord:f?f.ord:Math.max(0,...eigFelder().map(z=>z.ord))+1}]],f?'Field changed':`Field “${w.t.trim()}” created`)&&!f){S.sp=[...new Set([...S.sp,'u_'+id])];keep()}});
const zl=v=>[...String(v||'').split(/\r?\n/).map(z=>z.trim()).filter(Boolean)];
act('bd.feldweg',async b=>{const f=eigFelder().find(z=>z.id===b.dataset.id),n=f?feldNutzer(f.id).length:0;if(f&&await P.ask({title:`Remove field “${f.t}”`,text:n?`It is filled in for ${pl(n,'entry','entries')}. These values will no longer be visible. “Undo” brings back the field and the values.`:'The field is not filled in anywhere.',ok:'Remove',bad:true}))save([['f/'+f.id,null]],`Field “${f.t}” removed`)});

/* ==================== Trash ====================
   Every deleted entry becomes a record p/<id>. b connects what was deleted together. */
const korbAlt=d=>okD(d)?diffD(d,today()):0;
hook('ops','papierkorb',ops=>{
 const tage=opt('papierkorb.tage'),T=today(),mehr=[],weg=ops.filter(([k,n])=>!n&&!k.includes('/')&&it(k)),b=Date.now().toString(36);
 for(const[k]of weg.slice(0,3000)){const x=it(k),{id:_,u:_u,...d}=x;mehr.push(['p/'+k,{j:JSON.stringify(d),d:T,b,a:area(x),o:pfad(x).slice(0,300)}])}
 /* Cleaning up happens along the way: what is too old and what exists again */
 const neuDa=new Set(ops.filter(([k,n])=>n&&!k.includes('/')).map(([k])=>k)),da=new Set(ops.map(([k])=>k));for(const r of recs('p/')){if(da.has(r.key)||mehr.some(m=>m[0]===r.key))continue;if(korbAlt(r.d)>=tage||neuDa.has(r.id)||it(r.id)&&!weg.some(([k])=>k===r.id))mehr.push([r.key,null])}
 return mehr});
const korbLies=r=>{let j;try{j=JSON.parse(String(r.j||'').slice(0,200000))}catch(_){return null}if(!j||typeof j!=='object'||Array.isArray(j)||!/^[A-Za-z0-9_-]{1,80}$/.test(r.id))return null;return{id:r.id,x:P.norm(r.id,j),d:okD(r.d),b:String(r.b||''),a:Object.hasOwn(AREA,r.a||'')?r.a:'leben',o:String(r.o||'').slice(0,300)}};
const korb=()=>memo('bd-pk',()=>new Map(recs('p/').filter(r=>!it(r.id)).map(korbLies).filter(Boolean).map(z=>[z.id,z])));
/* Everything that was below id and was deleted together */
const korbDrunter=(id,K=korb(),b=K.get(id)?.b,tief=0)=>tief>3?[]:[...K.values()].filter(z=>z.x.p===id&&z.b===b).sort((p,q)=>(p.x.e||'9999').localeCompare(q.x.e||'9999')||p.x.ord-q.x.ord).flatMap(z=>[z,...korbDrunter(z.id,K,b,tief+1)]);
/* Back to the old place. If the goal above is missing, it comes back too, and if it no longer exists here either, the entry becomes a separate goal. */
function korbOps(ids){const K=korb(),r=new Map(),hol=id=>{const z=K.get(id);if(!z||r.has(id))return;if(z.x.p&&!it(z.x.p)&&K.has(z.x.p)&&!r.has(z.x.p))hol(z.x.p);r.set(id,{...z.x})};ids.forEach(hol);let los=0;
 const tiefe=(id,n=0)=>{const y=r.get(id)||it(id);return!y||!y.p||n>9?0:1+tiefe(y.p,n+1)};for(const[id,x]of r){const oben=x.p&&(r.get(x.p)||it(x.p));if(x.p&&!oben||tiefe(id)>2){x.p='';los++}if(!x.p)x.b=x.b||K.get(id).a;else x.b=''}
 return{ops:[...[...r].map(([id,x])=>[id,x]),...[...r.keys()].map(id=>['p/'+id,null])],n:r.size,los}}
function korbZurueck(ids){const{ops,n,los}=korbOps(ids);if(!ops.length)return;if(save(ops,`${pl(n,'entry','entries')} restored${los?'. The goal above is missing, so this is now a separate goal':''}`))for(const[k]of ops){const x=it(k);if(x?.p)S.open[x.p]=1}keep()}
const korbBlatt=()=>{sheet({title:'Trash',cls:'bd-pb',html:()=>{const K=korb(),tage=opt('papierkorb.tage'),oben=[...K.values()].filter(z=>!(z.x.p&&K.has(z.x.p)&&K.get(z.x.p).b===z.b)).sort((a,b)=>b.d.localeCompare(a.d)||b.b.localeCompare(a.b)||a.x.ord-b.x.ord);let tag='';
 return h`<p class="mut mb">Deleted entries stay here for ${pl(tage,'day','days')}. After that they disappear as soon as you save something again. You set the time under “Features”.</p>${oben.slice(0,200).map(z=>{const k=korbDrunter(z.id),rest=tage-korbAlt(z.d),kopf=z.d!==tag?h`<h3 class="bd-h3">${z.d===today()?'Deleted today':z.d?`Deleted on ${fD(z.d)}`:'Deleted earlier'}</h3>`:'';tag=z.d;
  return h`${kopf}<div class="bd-zl" style="${col(z.a)}"><span class="pt"></span><span class="ti">${z.x.t}<small>${[EN[z.x.p?k.length?1:2:0],z.o&&`in ${kurz(z.o,80)}`,k.length&&`with ${pl(k.length,'entry','entries')} below`,rest<=7&&(rest>0?`${pl(rest,'day','days')} left`:'disappears with the next save')].filter(Boolean).join(', ')}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.kzur" data-id="${z.id}">Restore</button><button type="button" class="b klein bad" data-act="bd.kweg" data-id="${z.id}">Delete for good</button></span></div>${k.length?h`<details class="bd-kd" data-auf="bd-k-${z.id}"${P.auf('bd-k-'+z.id)}><summary>Restore one by one</summary>${k.slice(0,100).map(y=>h`<div class="bd-zl${y.x.p===z.id?'':' bd-ein'}"><span class="ti">${y.x.t}</span><button type="button" class="b klein" data-act="bd.kein" data-id="${y.id}">Restore</button></div>`)}</details>`:''}`})}${oben.length>200?h`<p class="mut">The latest 200 deletions.</p>`:''}${K.size?h`<div class="row mt"><button type="button" class="b bad" data-act="bd.kleer">Empty trash</button></div>`:h`<p>The trash is empty.</p>`}`}})};
act('bd.korb',b=>{b.closest('#cfg')?.close();korbBlatt()});P.cmd({fn:'papierkorb',name:'Open trash',run:()=>korbBlatt()});
act('bd.kzur',b=>korbZurueck([b.dataset.id,...korbDrunter(b.dataset.id).map(z=>z.id)]));act('bd.kein',b=>korbZurueck([b.dataset.id]));
act('bd.kweg',async b=>{const z=korb().get(b.dataset.id);if(!z)return;const l=[z,...korbDrunter(z.id)];if(await P.ask({title:'Delete for good',text:`“${kurz(z.x.t,80)}”${l.length>1?` and ${pl(l.length-1,'entry','entries')} below`:''} can then only be brought back with “Undo”, as long as the page is open.`,ok:'Delete for good',bad:true}))save(l.map(y=>['p/'+y.id,null]),'Deleted for good')});
act('bd.kleer',async()=>{const l=recs('p/');if(l.length&&await P.ask({title:'Empty trash',text:`Delete ${pl(l.length,'entry','entries')} for good?`,ok:'Empty trash',bad:true}))save(l.map(r=>[r.key,null]),'Trash emptied')});
slot('speicher','papierkorb',()=>{const n=korb().size;return h`<div class="row"><button type="button" class="b" data-act="bd.korb">Open trash${n?` (${n})`:''}</button></div>`});

/* ==================== Keyboard shortcuts ==================== */
const reiter=()=>Object.values(P.NAV).filter(n=>P.views(n.id).length);
const geheNav=n=>{const l=P.views(n.id);P.go(l.includes(S.gr[n.id])?S.gr[n.id]:l[0])};
/* The entry that currently has the focus */
const dran=()=>{const a=document.activeElement;if(!a||!$('#view').contains(a))return null;const z=a.closest('[data-ed],[data-ri],[data-ck],[data-id]');if(!z)return null;const d=z.dataset;return it(d.ed||d.ck||d.ri||String(d.id).replace(/^[fp]:/,''))};
const mitDran=f=>()=>{const x=dran();x?f(x):toast('Go to an entry with J or K first.')};
const eintraege=()=>{const l=$$('#view .ti[data-ed],#view .ti[data-ri],#view .bd-ke,#view .bd-gt');return(l.length?l:$$('#view [data-ed]:not([tabindex="-1"])')).filter(e=>e.offsetParent)};
const wandern=n=>{const l=eintraege();if(!l.length)return;const a=document.activeElement;let i=l.indexOf(a);if(i<0){const r=a?.closest?.('.r,.bd-rr,tr,article,li'),j=r?l.findIndex(e=>r.contains(e)):-1;i=j>=0?j:n>0?l.findIndex(e=>e.getBoundingClientRect().bottom>90)-1:l.length}const z=l[clamp(i+n,0,l.length-1)];z.focus({preventScroll:true});z.scrollIntoView({block:'nearest'});const o=$('#oben').getBoundingClientRect(),r=z.getBoundingClientRect();if(r.top<o.bottom+8&&o.height<innerHeight/2)scrollBy(0,r.top-o.bottom-12)};
const naechsteAnsicht=n=>{const g=P.VIEW[S.v]?.gr;if(!g)return P.go(P.views(reiter()[0].id)[0]);const l=P.views(g),i=l.indexOf(S.v);P.go(l[(i+n+l.length)%l.length])};
const aktionenZu=x=>{if(on('befehle')){palAuf('such');if(pal){pal.akt=x.id;pal.qv='';pal.sv=0;pal.q=pal.i.value='';pal.i.placeholder='Search actions';palSuche()}}else document.activeElement.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))};
const KZ=[['n','Add new','Everywhere',()=>on('schnell')?palAuf('neu'):P.openEd(null)],['s','Search','Everywhere',()=>on('befehle')?palAuf('such'):$('#q').focus()],['/','Jump to the search in the filter row','Everywhere',()=>{if($('#filter').hidden)P.go('ziele');setTimeout(()=>{$('#q').focus();$('#q').select()},60)}],['?','Show this overview','Everywhere',()=>tastenBlatt()],
 ['0','Battlefield','Everywhere',()=>P.go('schlachtfeld')],...[1,2,3,4,5,6].map(i=>[String(i),'Open tab '+i,'Everywhere',()=>{const n=reiter()[i];if(n)geheNav(n)}]),[',','Previous view in the tab','Everywhere',()=>naechsteAnsicht(-1)],['.','Next view in the tab','Everywhere',()=>naechsteAnsicht(1)],
 ['j','To the next entry','On an entry',()=>wandern(1)],['k','To the previous entry','On an entry',()=>wandern(-1)],['x','Done or open again','On an entry',mitDran(x=>P.setSt(x.id,done(x)?'offen':'fertig'))],['t','Move date','On an entry',mitDran(x=>schiebBlatt(x))],['a','Show all actions','On an entry',mitDran(aktionenZu)],['o','Expand or collapse','On an entry',()=>{const b=document.activeElement?.closest('.r,.tl,li,.bd-lg');(b&&$('.tg:not(.no),.bd-gf,[aria-expanded]',b))?.click()}],
 ['e','Hide or show completed','List',()=>on('ohnefertig')?merk({bdOf:S.bdOf?0:1}):toast('“Hide completed” is switched off.')],['m','Edit several','List',()=>on('mehrfach')?wahlAn(!wahl):toast('“Edit several” is switched off.')]];
for(const[k,name,,run]of KZ)P.key(k,'kuerzel',name,run);
P.key('Strg+k','befehle','Search and commands',()=>pal?palArt('such'):palAuf('such'));
const tastenName=k=>k.replace(/^Strg\+(.)$/,(_,z)=>'Ctrl+'+z.toUpperCase()).replace(/^[a-z]$/,z=>z.toUpperCase());
function tastenBlatt(){const l=P.aktiv(P.KEY),da=new Set(),G=new Map([['Everywhere',[]],['On an entry',[]],['List',[]],['From other features',[]]]),R=reiter();
 for(const z of l){const e=KZ.find(k=>k[0]===z.k&&k[1]===z.name),dopp=da.has(z.k);da.add(z.k);let name=z.name;if(e&&/^[1-6]$/.test(z.k)){const n=R[+z.k];if(!n)continue;name='Tab “'+n.name+'”'}G.get(e?e[2]:z.k==='Strg+k'?'Everywhere':'From other features').push([z.k,name,dopp])}
 G.get('Everywhere').push(['Ctrl+Z','Undo'],['Ctrl+Y','Redo'],['Esc','Close window']);
 sheet({title:'Keyboard shortcuts',wide:true,html:h`<div class="bd-tz">${[...G].filter(g=>g[1].length).map(([t,k])=>h`<section><h3>${t==='List'?'In the list':t}</h3><dl>${k.map(([a,b,dopp])=>h`<dt><kbd>${tastenName(a)}</kbd></dt><dd>${b}${dopp?h` <span class="mk warnt">assigned twice</span>`:''}</dd>`)}</dl></section>`)}<section><h3>While adding and searching</h3><dl><dt><kbd>Enter</kbd></dt><dd>Add or open</dd><dt><kbd>Shift+Enter</kbd></dt><dd>Add and write the next one right away</dd><dt><kbd>Tab</kbd></dt><dd>Accept a suggestion, in search: show actions</dd><dt><kbd>Esc</kbd></dt><dd>One step back</dd></dl></section><section><h3>Calendar and mind map</h3><dl><dt><kbd>Arrows</kbd></dt><dd>From day to day or from item to item</dd><dt><kbd>Insert</kbd></dt><dd>Add sub-item, only in the mind map</dd></dl></section></div><p class="mut mt">Single keys only work while you are not typing and no window is open.</p>`})}
act('bd.tasten',()=>tastenBlatt());if(!P.grob)P.cmd({fn:'kuerzel',name:'Show keyboard shortcuts',run:()=>tastenBlatt()});

/* For tests */
P.mod.bedienung={sprich,palAuf,wahlAn,wahlDa,lies,frist,zeit,listeLies,listePlan,darf,verlege,kalDaten,radBaum,mehrPlan,kopie,ordne,vorlLies,vorlVon,vorlPlan,vorlOps,vorlagen,MITG,qBaum,qPasst,anListe,anHol,anJetzt,feldLies,wahlOrdnen,korb,korbOps,linkRein,falte,punkte,worte,
 oeffne:palAuf,schieb:schiebBlatt,zeig,waehle:ids=>wahlAn(true,ids)};
}
