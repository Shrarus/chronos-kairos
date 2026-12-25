'use strict';
/* Data: earlier versions, exchange with Obsidian, calendar, reminders, report, metrics as a table, progress picture, data check and rules.
   Entry      al  reminder: '0','1','3','7','14' or '30' days before
   Rule       re/<id>  {t, au trigger, n days, st status, b area, g goal, tg tag, w word in the title, ak action, an number, at text, as status, am metric, fr ask first, aus, ord}
   Log        o/rl     {'<rule>~<entry>':'YYYY-MM-DD|<deadline after the action>'} */
{
const{h,fn,on,opt,S,keep,rec,recs,it,items,kids,par,anc,root,area,save,today,okD,addD,diffD,zr,wtag,montag,fD,fDk,fDw,fN,fMin,fP,num,sum,clamp,act,chg,inp,sub,sheet,later,toast,memo,AREA,ST,FELD,$,$$,p2,MON}=P;
const G='daten',ZT={'0':'On the day itself','1':'One day before','3':'Three days before','7':'One week before','14':'Two weeks before','30':'One month before'};
fn({id:'fassungen',gr:G,name:'Earlier versions',text:'Compares your plan with an earlier version and brings back single entries or everything.',from:'Notion, Google Docs',std:true,lean:true,go:'dt.fassungen',goName:'View'});
fn({id:'obsidian',gr:G,name:'Obsidian',text:'Writes your plan as notes with tasks and brings back what you check off or add there.',from:'Obsidian Tasks',std:true,view:'daten',opts:[
 {id:'form',name:'Date format',type:'wahl',options:{tasks:'Symbols of the Tasks plugin',dataview:'Fields for Dataview',text:'Text only'},std:'tasks'},
 {id:'teil',name:'Layout',type:'wahl',options:{ziel:'One note per goal',eine:'One single note'},std:'ziel'},
 {id:'fertig',name:'Include completed steps',type:'bool',std:true},{id:'park',name:'Include parked entries',type:'bool',std:false}]});
fn({id:'kalenderdatei',gr:G,name:'Calendar file',text:'Due steps, planned times and reminders as a file for Google, Apple or Outlook.',from:'Todoist, TickTick',std:true,go:'dt.ics',goName:'Download file',opts:[
 {id:'vorher',name:'Reminder in the calendar',type:'wahl',options:{...ZT,keine:'None'},std:'keine',text:'Applies to all steps where you do not set anything else.'},{id:'uhr',name:'Time of the reminder',type:'time',std:'09:00'},
 {id:'ziele',name:'Daily goals as repeating events',type:'bool',std:false},{id:'zeit',name:'Time for these',type:'time',std:'19:00'}]});
fn({id:'erinnerung',gr:G,name:'Reminders',text:'Notifications for due steps and open daily goals while the planner is open in a tab or as an app.',from:'Todoist, Streaks',local:true,go:'dt.erlaub',goName:'Allow notifications',opts:[
 {id:'wann',name:'Overview',type:'wahl',options:{beide:'Morning and evening',frueh:'Morning only',abend:'Evening only',nie:'No overview'},std:'beide'},{id:'frueh',name:'Morning at',type:'time',std:'08:00'},{id:'abend',name:'Evening at',type:'time',std:'20:00'},
 {id:'vor',name:'Before a planned time',type:'num',min:0,max:120,step:5,std:10,unit:'min'},{id:'titel',name:'Show titles in notifications',type:'bool',std:Programm.art==='android',text:Programm.art==='android'?'Otherwise only the number appears, and the buttons Done, Tomorrow and Start timer are missing. The lock screen hides the titles by itself.':'Otherwise only the number appears, on the lock screen too.'},{id:'zahl',name:'Number on the app icon',type:'bool',std:true}]});
fn({id:'bericht',gr:G,name:'Printable report',text:'Status, completed steps and next steps for a week, month or year, on paper or as a PDF.',from:'Microsoft Project, Exist',std:true,go:'dt.bericht',goName:'View'});
fn({id:'messdaten',gr:G,name:'Metrics as a table',text:'All daily values and tracked times as a CSV file for Excel.',from:'Loop Habit Tracker, Beeminder',go:'dt.messcsv',goName:'Download file'});
fn({id:'statusbild',gr:G,name:'Progress picture',text:'Your progress as a picture, to share or to use as a phone wallpaper.',from:'Strava, Duolingo',go:'dt.bild',goName:'View'});
fn({id:'datencheck',gr:G,name:'Data check',text:'Finds orphaned entries, impossible dates, duplicates and leftovers, and offers a fix.',from:'Microsoft Project',std:true,go:'dt.check',goName:'Check'});
fn({id:'regeln',gr:'bedien',name:'Rules',text:'When something happens, the planner does the next small thing for you, for example starting the following step.',from:'ClickUp, Trello, Notion',view:'regeln'});
P.field({id:'al',type:'wahl',sec:'Reminder',name:'Remind me',options:ZT,leer:'As in the settings',nur:()=>on('kalenderdatei')||on('erinnerung'),help:'Applies to the calendar file and to notifications.'});

const mehrzahl=(n,e,m)=>P.pl(n,e,m),zeitText=d=>`${fD(P.iso(d))}, ${p2(d.getHours())}:${p2(d.getMinutes())}`;
const baum=f=>{const l=[],go=x=>{if(f(x)!==false)l.push(x);kids(x.id).forEach(go)};kids('').forEach(go);return l};
const pfad=x=>anc(x).map(a=>a.t).reverse().join(', ');

/* ==================== Earlier versions ==================== */
const STILL=new Set(['id','u','ord','q','e0','d']),BN={t:'Title',p:'Belongs to',b:'Area',s:'Start',e:'Deadline',st:'Status',h:'Hours',c:'Cost',n:'Note'};
const ART=[['o/fn','Features and settings'],['m/','Metrics'],['l/','Metric values'],['t/','Tracked times'],['h/','Day plans'],['j/','Journal and letters'],['r/','Reviews'],['z/','Confidence'],['w/','Rewards'],['s/','Scenarios'],['b/','Plan snapshots'],['v/','Templates'],['f/','Custom fields'],['a/','Saved views'],['re/','Rules'],['du/','Comparisons'],['e/','Decisions'],['p/','Trash'],['mb/','Mission board'],['fc/','Forecast memory'],['','Other settings']];
const artVon=k=>ART.findIndex(([a])=>k.startsWith(a));
const feldName=k=>BN[k]||(Object.hasOwn(FELD,k)?FELD[k].name:k);
function feldWert(k,v,titel){
 if(!v)return'empty';if(k==='p')return titel(v);if(k==='b')return AREA[v]||v;if(k==='st')return ST[v]||v;if(k==='s'||k==='e')return fD(v);if(k==='h')return fN(v)+' h';if(k==='c')return P.fE(v);
 const f=Object.hasOwn(FELD,k)?FELD[k]:null;if(f?.type==='date')return fD(v);if(f?.type==='bool')return'yes';if(f?.type==='ids')return String(v).split(' ').map(titel).join(', ');if(f?.type==='wahl'){const o=typeof f.options==='function'?f.options():f.options;return Object.hasOwn(o,v)?o[v]:String(v)}
 const t=String(v);return t.length>90?t.slice(0,88)+' …':t}
const gleichR=(a,b)=>{const k=o=>JSON.stringify(Object.keys(o).sort().map(i=>[i,o[i]]));return k(a)===k(b)};
/* Difference between an earlier version d and now */
function vergleich(d){
 const alt={},r={alt,weg:[],anders:[],neu:[],x:[]};for(const id in d.items)alt[id]=P.norm(id,d.items[id]);
 for(const id in alt){const a=alt[id],n=it(id);if(!n){r.weg.push(a);continue}const f=[...new Set([...Object.keys(a),...Object.keys(n)])].filter(k=>!STILL.has(k)&&String(a[k]||'')!==String(n[k]||''));if(f.length)r.anders.push({a,n,f})}
 r.neu=items().filter(x=>!Object.hasOwn(alt,x.id));
 if(d.v!==1){const z=ART.map(()=>({alt:[],neu:0}));for(const k in d.x){const n=rec(k);if(!n||!gleichR(d.x[k],n))z[artVon(k)].alt.push(k)}for(const n of recs(''))if(!Object.hasOwn(d.x,n.key))z[artVon(n.key)].neu++;r.x=z.map((g,i)=>({...g,i,name:ART[i][1]})).filter(g=>g.alt.length||g.neu)}
 return r}
let fs=null;
const fsNeu=()=>fs?.b.neu();
async function fsLade(f){fs.fehler='';fs.lade=true;fsNeu();try{await f()}catch(e){if(fs)fs.fehler=e.message||'That did not work.'}if(fs){fs.lade=false;fsNeu()}}
act('dt.fassungen',()=>{
 fs={liste:[],seite:1,mehr:false,tag:'',d:null,sel:new Set(),lade:false,fehler:''};const f=fs;f.b=sheet({title:'Earlier versions',wide:true,html:fsHtml,onClose:()=>{if(fs===f)fs=null}});
 if(Store.cred)fsLade(async()=>{const l=await Store.verlauf();fs.liste=l;fs.mehr=l.length===60})});
act('dt.fmehr',()=>fsLade(async()=>{const l=await Store.verlauf({seite:++fs.seite});fs.liste.push(...l);fs.mehr=l.length===60}));
const fsZeig=k=>fsLade(async()=>{const d=await Store.fassung(k.sha);Object.assign(fs,{d,k,r:vergleich(d),sel:new Set()})});
act('dt.fzeig',b=>{const k=fs.liste.find(z=>z.sha===b.dataset.sha);if(k)fsZeig(k)});
const fsTag=v=>fsLade(async()=>{if(!okD(v))throw Error('Choose a date.');fs.tag=v;const l=await Store.verlauf({bis:new Date(v+'T23:59:59').toISOString(),zahl:1});if(!l.length)throw Error(`There is no version from before ${fD(v)} yet.`);const d=await Store.fassung(l[0].sha);Object.assign(fs,{d,k:l[0],r:vergleich(d),sel:new Set()})});
act('dt.ftag',b=>fsTag(b.dataset.d||$('#dt-ftag').value));
act('dt.fzur',()=>{fs.d=null;fsNeu()});
chg('dt.fsel',e=>{e.checked?fs.sel.add(e.value):fs.sel.delete(e.value);fsNeu()});
act('dt.falle',b=>{const l=b.dataset.w==='weg'?fs.r.weg.map(a=>a.id):fs.r.anders.map(z=>z.a.id),an=l.some(i=>!fs.sel.has(i));for(const i of l)an?fs.sel.add(i):fs.sel.delete(i);fsNeu()});
/* Bring back the selection: entries including parents that are missing now. For metric values and settings the old values apply, newer ones stay. */
act('dt.fhol',()=>{
 const{r,d,sel}=fs,ops=new Map();
 for(const s of sel){if(s.startsWith('x:')){const g=r.x.find(z=>'x:'+z.i===s);for(const k of g?.alt||[])ops.set(k,{...(rec(k)||{}),...d.x[k]})}
  else for(let a=r.alt[s],i=0;a&&i<4;a=r.alt[a.p],i++)if(a.id===s||!it(a.id))ops.set(a.id,a)}
 const n=[...ops.keys()].filter(k=>!k.includes('/')).length;if(ops.size&&save([...ops],n?`${mehrzahl(n,'entry','entries')} restored`:'Restored',{raw:true})){fs.r=vergleich(d);fs.sel=new Set();fsNeu()}});
act('dt.fganz',async()=>{
 const{r,d,k}=fs,w=zeitText(new Date(k.zeit));if(!await P.ask({title:'Restore the whole version?',text:`Your plan goes back to the version from ${w}. ${mehrzahl(r.weg.length+r.anders.length,'entry','entries')} will come back or change, ${mehrzahl(r.neu.length,'entry created since then','entries created since then')} will be removed. You can undo this.`,ok:'Restore'}))return;
 fs?.b.close();P.restore(d,`Version from ${w} restored`)});
function fsHtml(){
 if(!Store.cred)return P.empty('Earlier versions are kept as soon as the planner is connected to your private GitHub repository. Until then you have “Undo” and the backup under “Storage”.',h`<button type="button" class="b pri" data-act="dt.speicher">Open storage</button>`);
 const kopf=h`${fs.fehler?h`<p class="late mb" role="alert">${fs.fehler}</p>`:''}${fs.lade?h`<p class="mut mb" role="status">Loading</p>`:''}`;
 if(fs.d){const{r,k,sel}=fs,titel=i=>r.alt[i]?.t||it(i)?.t||'deleted entry',ber=a=>{for(let i=0;i<4&&r.alt[a.p];i++)a=r.alt[a.p];return a.b||P.auffang()},n=sel.size,nix=!r.weg.length&&!r.anders.length&&!r.neu.length&&!r.x.length;
  const block=(w,name,l,f)=>l.length?h`<section class="dt-bl"><div class="row zw"><h3>${name} (${l.length})</h3><button type="button" class="b klein" data-act="dt.falle" data-w="${w}">Select all</button></div>${l.slice(0,200).map(f)}${l.length>200?h`<p class="mut">And ${l.length-200} more. “Restore the whole version” brings back all of them.</p>`:''}</section>`:'';
  const haken=(v,t,z,c)=>h`<label class="dt-z"${c?h` style="${c}"`:''}><span class="ck"><input type="checkbox" value="${v}" data-k="fs${v}" data-chg="dt.fsel"${sel.has(v)?h` checked`:''}></span><span>${t}${z}</span></label>`;
  return h`${kopf}<div class="row zw mb"><p>Version from <b>${zeitText(new Date(k.zeit))}</b></p><button type="button" class="b klein" data-act="dt.fzur">Other version</button></div>
  ${nix?h`<p>This version matches your current plan.</p>`:h`<p class="mut mb">Choose what you want to bring back. Everything else stays as it is.</p>
  ${block('weg','Deleted since then',r.weg,a=>haken(a.id,a.t,h`<small>${a.p?titel(a.p):AREA[a.b]||''}${a.e?', by '+fD(a.e):''}</small>`,P.col(ber(a))))}
  ${block('anders','Changed since then',r.anders,({a,n,f})=>haken(a.id,n.t,f.slice(0,4).map(y=>h`<small>${feldName(y)}: was ${y==='t'?'“'+a.t+'”':feldWert(y,a[y],titel)}, now ${y==='t'?'“'+n.t+'”':feldWert(y,n[y],titel)}</small>`),P.col(n)))}
  ${r.x.some(g=>g.alt.length)?h`<section class="dt-bl"><h3>Metric values and more</h3><p class="mut">This brings back the values from that time. Anything added since then stays.</p>${r.x.filter(g=>g.alt.length).map(g=>haken('x:'+g.i,g.name,h`<small>${mehrzahl(g.alt.length,'record','records')} changed since then</small>`))}</section>`:''}
  ${r.neu.length?h`<details class="dt-bl" data-auf="dt-neu"${P.auf('dt-neu')}><summary>Created since then (${r.neu.length})</summary><ul class="dt-li">${r.neu.slice(0,200).map(x=>h`<li>${x.t}</li>`)}</ul></details>`:''}
  <div class="row mt"><button type="button" class="b pri" data-act="dt.fhol"${n&&P.rw?'':h` disabled`}>Restore selection${n?` (${n})`:''}</button><button type="button" class="b" data-act="dt.fganz"${P.dis()}>Restore the whole version</button></div>`}`}
 const tage=[];for(const z of fs.liste){const d=new Date(z.zeit),t=isNaN(d)?'':P.iso(d);if(!t)continue;const g=tage.find(y=>y.t===t);g?g.l.push(z):tage.push({t,l:[z]})}
 const uhr=(z,l)=>{const m=z.zeit.slice(0,16),s=l.filter(y=>y.zeit.slice(0,16)===m).length>1;return new Date(z.zeit).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',...(s?{second:'2-digit'}:{})})},T=today();
 return h`${kopf}<p class="mut mb">Everything you save to GitHub is kept there. Choose a version to compare it with your current plan. Viewing changes nothing.</p>
 <div class="row mb">${[[addD(T,-1),'Yesterday evening'],[addD(T,-7),'A week ago'],[P.addM(T,-1),'A month ago']].map(([d,t])=>h`<button type="button" class="b klein" data-act="dt.ftag" data-d="${d}">${t}</button>`)}<label class="row dt-lab">Version from <input class="f" type="date" id="dt-ftag" max="${T}" value="${fs.tag}"></label><button type="button" class="b klein" data-act="dt.ftag">View</button></div>
 ${tage.map((g,i)=>h`<details class="dt-bl" data-auf="dt-t${g.t}"${P.auf('dt-t'+g.t,i===0)}><summary>${g.t===T?'Today':g.t===addD(T,-1)?'Yesterday':fDw(g.t)+' '+g.t.slice(0,4)}, ${mehrzahl(g.l.length,'version','versions')}</summary><div class="chips mb">${g.l.map(z=>h`<button type="button" class="b klein" data-act="dt.fzeig" data-sha="${z.sha}" aria-label="View version from ${uhr(z,g.l)}">${uhr(z,g.l)}</button>`)}</div></details>`)}
 ${fs.mehr?h`<button type="button" class="b klein mt" data-act="dt.fmehr">Load older versions</button>`:''}${!fs.liste.length&&!fs.lade&&!fs.fehler?h`<p class="mut">No earlier version yet.</p>`:''}`}
act('dt.speicher',b=>{b.closest('dialog')?.close();$('#mem').click()});

/* ==================== Obsidian ====================
   Every note has properties (planner, planner-id) and a section between %% planner start %% and %% planner end %%.
   Only this section is replaced when writing. Your own text inside it moves below it.
   Notes from the German version (planer, planer-id, %% planer anfang %%) are read the same way. */
const Z={bis:'\u{1F4C5}',ab:'\u{1F6EB}',plan:'\u23F3',ok:'\u2705'},AN='%% planner start %%',EN='%% planner end %%',ANF=/%% (?:planner start|planer anfang) %%/,END=/%% (?:planner end|planer ende) %%/;
const INFO='> [!info] The planner writes this section. Put your own notes below it.',LEER='This goal is not in the planner at the moment, or it is parked or done.';
const HINW=new Set([INFO,LEER,'> [!info] Diesen Abschnitt schreibt der Planer. Eigene Notizen gehören darunter.','Dieses Ziel steht zurzeit nicht im Planer oder ist geparkt oder erledigt.']);
const md=t=>String(t).replace(/\s+/g,' ').trim().replace(/[\\`*_[\]<>#^|~$%]/g,'\\$&'),unmd=t=>t.replace(/\\([!-/:-@[-`{-~])/g,'$1');
const block=id=>' ^'+P.idText(id).replace(/_/g,'-');
const nid=n=>md(n.replace(/\r?\n/g,'\u0001')).replace(/\u0001/g,'<br>');
const daten=x=>{const f=opt('obsidian.form'),l=[['ab',x.s,'start'],['plan',x.pd||'','scheduled'],['bis',x.e,'due'],['ok',x.st==='fertig'?x.d:'','completion']].filter(z=>z[1]);
 return f==='text'?(x.e?` (by ${fD(x.e)})`:''):l.map(([a,v,b])=>f==='tasks'?` ${Z[a]} ${v}`:` [${b}:: ${v}]`).join('')};
const mit=x=>(opt('obsidian.park')||x.st!=='geparkt')&&(opt('obsidian.fertig')||!P.done(x));
function zeilen(g){
 const r=[],geh=(x,t)=>{const k=kids(x.id).filter(mit),tab='\t'.repeat(t);
  r.push(kids(x.id).length?`${tab}- **${md(x.t)}**${x.e?` (by ${fD(x.e)})`:''}${block(x.id)}`:`${tab}- [${{fertig:'x',laeuft:'/',geparkt:'-'}[x.st]||' '}] ${md(x.t)}${daten(x)}${block(x.id)}`);
  if(x.n)r.push(`${tab}\t- Note: ${nid(x.n)}`);k.forEach(y=>geh(y,t+1))};
 if(g.n)r.push('Note: '+nid(g.n),'');kids(g.id).filter(mit).forEach(x=>geh(x,0));return r}
const zielZeile=g=>{const p=P.prog(g);return[g.s&&g.e?`${fD(g.s)} to ${fD(g.e)}`:g.s?'from '+fD(g.s):g.e?'by '+fD(g.e):'',p.n?`${p.d} of ${mehrzahl(p.n,'step','steps')} done`:'No steps yet',P.parked(g)?'parked':''].filter(Boolean).join(', ')};
/* File names that Windows, macOS, Android and Obsidian understand */
const datei=t=>{let n=t.normalize('NFC').replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().replace(/^\.+|[. ]+$/g,'').slice(0,80).trim();return!n||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)?'Goal '+n:n};
const ziele=()=>baum(x=>!x.p||!it(x.p)).filter(g=>!g.p||!it(g.p)).filter(mit);
/* All notes: [{name,id,kopf,teil}] */
function notizen(eine=opt('obsidian.teil')==='eine',dir='Planner'){
 const l=ziele(),n=new Set(['planner','planer']),T=today();
 const uebersicht=(mitLink)=>Object.keys(AREA).flatMap(a=>{const z=l.filter(g=>area(g)===a);return z.length?[`## ${AREA[a]}`,'',...z.flatMap(g=>mitLink?[`- [[${g.dn}|${md(g.t)}]]: ${zielZeile(g)}`]:[`### ${md(g.t)}`,'',`%% planner-id: ${P.idText(g.id)} %%`,zielZeile(g),'',...zeilen(g),'']),'']:[]});
 for(const g of l){let d=datei(g.t),i=2;while(n.has(d.toLowerCase()))d=datei(g.t)+' '+i++;n.add(d.toLowerCase());g.dn=d}
 const frage=opt('obsidian.form')==='text'?[]:['## Next 14 days','','```tasks','not done','path includes '+dir,'due before in 14 days','sort by due','```',''];
 const kopf=(o)=>['---',...Object.entries(o).filter(z=>z[1]).map(([k,v])=>`${k}: ${typeof v==='number'||okD(v)?v:JSON.stringify(v)}`),'---'];
 const start={name:'Planner.md',id:'',kopf:kopf({planner:'overview'}),teil:[`# ChronOS Kairos`,'',`As of ${fD(T)}`,'',...uebersicht(!eine),...(eine?[]:frage)]};
 return eine?[start]:[start,...l.map(g=>({name:g.dn+'.md',id:g.id,kopf:kopf({planner:'goal','planner-id':g.id,aliases:g.dn===g.t?'':[g.t]}),teil:[zielZeile(g),'',...zeilen(g)]}))]}
const ganz=n=>[...n.kopf,AN,INFO,'',...n.teil,EN,''].join('\n');

/* What was changed in Obsidian: {id,art:'haken|e|t|n',v} and {art:'neu',p,t,e,st} */
const kern=t=>{const o={e:'',d:''},f=(re,k)=>{t=t.replace(re,(_,v)=>{if(k&&okD(v))o[k]=v;return' '})};
 f(/\u{1F4C5}\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'e');f(/[\u{1F6EB}\u23F3\u2795\u274C]\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'');f(/\u2705\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'d');f(/\[due:: ?(\d{4}-\d\d-\d\d)\]/g,'e');f(/\[completion:: ?(\d{4}-\d\d-\d\d)\]/g,'d');f(/\[(?:start|scheduled|created):: ?([\d-]{10})\]/g,'');
 const tag=(_,a,b,c)=>{const v=`${c}-${p2(+b||P.MON.findIndex(m=>m.slice(0,3)===b)+1)}-${p2(a)}`;if(okD(v))o.e=v;return' '};
 t=t.replace(/ \(by (\d{1,2}) ([A-Z][a-z]{2}) (\d{4})\)/,tag).replace(/ \(bis (\d{1,2})\.(\d{1,2})\.(\d{4})\)/,tag);
 o.t=unmd(t.replace(/\*\*/g,'')).replace(/\s+/g,' ').trim().slice(0,200);return o};
const NOT=/^(?:Note|Notiz): /;
function lies(text){
 const r=[],fremd=[],ids=memo('dt-ids',()=>{const m=new Map();for(const x of items())m.set(x.id.replace(/_/g,'-'),x.id);for(const x of items())m.set(x.id,x.id);return m});
 let ziel=(text.match(/^plann?er-id: "?([A-Za-z0-9_-]{1,80})"?\s*$/m)||[])[1]||'',in1=!ANF.test(text),st=[],letzt=null,zuletzt='';
 for(const l of text.split(/\r?\n/).slice(0,30000)){
  const mk=/^%% .* %%$/.test(l.trim());if(mk&&ANF.test(l)){in1=true;continue}if(mk&&END.test(l)){in1=false;continue}if(!in1||!l.trim())continue;
  const z=l.match(/^%% plann?er-id: ([A-Za-z0-9_-]{1,80}) %%$/);if(z){ziel=z[1];st=[];letzt=null;continue}
  const m=l.match(/^([ \t]*)[-*+] (?:\[(.)\] )?(.*)$/u),tiefe=m?[...m[1]].reduce((a,c)=>a+(c==='\t'?4:1),0):0;
  if(!m){const g=ziel&&it(ziel);if(g&&NOT.test(l)){const n=unmd(l.replace(NOT,'').replace(/<br>/g,'\u0001')).replace(/\u0001/g,'\n').trim();if(n!==g.n.replace(/\s*\n\s*/g,'\n').replace(/[ \t]+/g,' ').trim())r.push({id:ziel,art:'n',v:n})}
   else if(!(HINW.has(l)||/^(---|#{1,3} |plann?er(-id)?: |```|not done$|path includes |due before |sort by )/.test(l)||/^(As of|Stand vom) \d/.test(l)||g&&l===zielZeile(g)||/(steps? done|No steps yet|Schritt(en)? erledigt|Noch keine Schritte)(, (parked|geparkt))?$/.test(l)))fremd.push(l);continue}
  while(st.length&&st[st.length-1].t>=tiefe)st.pop();
  const b=m[3].match(/\s\^([A-Za-z0-9-]{1,80})\s*$/),id=b&&ids.get(b[1]),x=id&&it(id),k=kern(b?m[3].slice(0,b.index):m[3]);
  if(x){st.push({t:tiefe,id});letzt=x;const blatt=!kids(x.id).length;
   if(blatt&&m[2]&&/x/i.test(m[2])&&x.st!=='fertig')r.push({id,art:'haken',v:k.d&&k.d<=today()?k.d:today()});
   if(k.t&&k.t!==x.t.replace(/\s+/g,' ').trim())r.push({id,art:'t',v:k.t});if((k.e||opt('obsidian.form')!=='text'&&blatt)&&k.e!==x.e&&(blatt||k.e))r.push({id,art:'e',v:k.e});continue}
  if(b)continue;
  if(!m[2]&&NOT.test(m[3])&&letzt){const n=unmd(m[3].replace(NOT,'').replace(/<br>/g,'\u0001')).replace(/\u0001/g,'\n').trim();if(n!==letzt.n.replace(/\s*\n\s*/g,'\n').replace(/[ \t]+/g,' ').trim())r.push({id:letzt.id,art:'n',v:n});continue}
  if(!m[2]){if(!/^\[\[[^\]]+\]\]: /.test(m[3]))fremd.push(l);continue}
  if(!k.t)continue;let p=st.length?it(st[st.length-1].id):it(ziel);while(p&&anc(p).length>1)p=par(p);if(!p){fremd.push(l);continue}
  if(!kids(p.id).some(y=>y.t.toLowerCase()===k.t.toLowerCase())&&!r.some(y=>y.art==='neu'&&y.p===p.id&&y.t===k.t))r.push({art:'neu',p:p.id,t:k.t,e:k.e,st:/x/i.test(m[2])?'fertig':m[2]==='/'?'laeuft':'offen',d:k.d})}
 return{r,fremd}}

/* The version written last stays on this device. That shows what was changed since then in Obsidian and what was changed here.
   On devices that are not yours it is not kept. */
const idb=f=>new Promise((g,n)=>{const r=indexedDB.open('kairos2-ordner',1);r.onupgradeneeded=()=>r.result.createObjectStore('o');r.onerror=()=>n(r.error);r.onsuccess=()=>{const t=r.result.transaction('o','readwrite'),q=f(t.objectStore('o'));t.oncomplete=()=>{r.result.close();g(q.result)};t.onerror=()=>{r.result.close();n(t.error)}}});
const idVon=t=>(t.match(/^plann?er-id: "?([A-Za-z0-9_-]{1,80})"?\s*$/m)||[])[1]||'';
const merkStand=async l=>{if(!Store.cred||Store.cred.keep)try{await idb(s=>s.put(Object.fromEntries(l.map(n=>[n.id||n.name,ganz(n)])),'stand'))}catch(_){}};
const holStand=async()=>{try{return await idb(s=>s.get('stand'))||{}}catch(_){return{}}};
/* Differences that are already in the version written last come from the planner and do not count */
function unterschied(text,name,stand){const k=y=>[y.art,y.id||y.p,y.v??y.t].join('|'),i=[idVon(text)||name,...(/^plann?er\.md$/i.test(name)?['Planner.md','Planer.md']:[])].find(y=>Object.hasOwn(stand,y)),alt=i?new Set(lies(stand[i]).r.map(k)):null,z=lies(text);return{fremd:z.fremd,r:z.r.filter(y=>!alt?.has(k(y))).map(y=>({...y,klar:!!alt}))}}
/* Preview: what was certainly changed in Obsidian is ticked */
let ob=null;
const OT={haken:['Checked off',true],neu:['New steps',true],e:['Different deadline',false],t:['Different title',false],n:['Different note',false]};
function obVorschau(l,danach=null,fremd=0){
 const uniq=new Map();for(const z of l)uniq.set(z.art==='neu'?'neu'+z.p+z.t:z.art+z.id,z);ob={l:[...uniq.values()],danach,fremd};ob.sel=new Set(ob.l.map((z,i)=>OT[z.art][1]||z.klar?i:-1).filter(i=>i>=0));
 const o=ob;o.b=sheet({title:'Import from Obsidian',wide:true,html:obHtml,onClose:()=>{if(ob===o)ob=null}})}
const obHtml=()=>h`<p class="mut mb">${ob.danach?'Check what you changed in Obsidian. After that the planner rewrites the notes.':'Check what you changed in Obsidian.'}</p>${Object.entries(OT).map(([a,[name]])=>{const l=ob.l.map((z,i)=>({z,i})).filter(y=>y.z.art===a);return l.length?h`<section class="dt-bl"><h3>${name} (${l.length})</h3>${!OT[a][1]&&l.some(y=>!y.z.klar)?h`<p class="mut">Planner and Obsidian differ here. Tick the ones where Obsidian should win.</p>`:''}${l.map(({z,i})=>{const x=it(z.id||z.p);return x?h`<label class="dt-z" style="${P.col(x)}"><span class="ck"><input type="checkbox" value="${i}" data-k="ob${i}" data-chg="dt.obsel"${ob.sel.has(i)?h` checked`:''}></span><span>${z.art==='neu'?z.t:x.t}<small>${z.art==='haken'?'done on '+fD(z.v):z.art==='neu'?`under “${x.t}”${z.e?', by '+fD(z.e):''}${z.st==='fertig'?', already done':''}`:z.art==='e'?`Planner: ${fD(x.e)||'no deadline'}, Obsidian: ${fD(z.v)||'no deadline'}`:`Obsidian: ${z.v||'empty'}`}</small></span></label>`:''})}</section>`:''})}
 ${ob.fremd?h`<p class="mut mt">The planner’s sections contain text of your own (${mehrzahl(ob.fremd,'line','lines')}). It will be moved below the section.</p>`:''}
 <div class="row mt"><button type="button" class="b pri" data-act="dt.obok">${ob.danach?'Apply and write':'Apply'}${ob.l.length?` (${ob.sel.size})`:''}</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>`;
chg('dt.obsel',e=>{e.checked?ob.sel.add(+e.value):ob.sel.delete(+e.value);ob.b.neu()});
act('dt.obok',async()=>{
 const o=ob,ops=new Map(),neu=[];let i=0;
 for(const j of o.sel){const z=o.l[j],x=it(z.id||z.p);if(!x)continue;if(z.art==='neu'){neu.push(P.neu({p:z.p,t:z.t,e:z.e,st:z.st,d:z.st==='fertig'?z.d||today():''},i++));continue}
  const v=ops.get(x.id)||{...x};if(z.art==='haken'){v.st='fertig';v.d=z.v}else v[z.art]=z.v;ops.set(x.id,v)}
 const n=ops.size+neu.length;if(n)save([...ops,...neu],`${mehrzahl(n,'change','changes')} from Obsidian applied`);o.b.close();if(o.danach)await o.danach();else if(!n)toast('Nothing applied.')});
act('dt.oblies',()=>{const i=document.createElement('input');i.type='file';i.multiple=true;i.accept='.md,text/markdown,text/plain';i.onchange=async()=>{
 const l=[],stand=await holStand();let zu=0;for(const f of[...i.files].slice(0,300)){if(f.size>3e6){zu++;continue}l.push(...unterschied(await f.text(),f.name,stand).r)}
 if(zu)toast('Files over 3 MB were left out.');if(l.length)obVorschau(l);else if(!zu)toast('Nothing new in these notes.')};i.click()});

/* Zip without compression, for several files at once */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(const x of b)c=t[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}})();
function zip(l){
 const E=new TextEncoder(),teile=[],ende=[],j=new Date(),dt=((j.getFullYear()-1980)<<9)|((j.getMonth()+1)<<5)|j.getDate(),tm=(j.getHours()<<11)|(j.getMinutes()<<5)|(j.getSeconds()>>1);let pos=0;
 const kopf=(sig,v)=>{const b=new Uint8Array(v.reduce((a,z)=>a+z[1],0)+4),d=new DataView(b.buffer);d.setUint32(0,sig,true);let p=4;for(const[w,n]of v){n===2?d.setUint16(p,w,true):d.setUint32(p,w,true);p+=n}return b};
 for(const[name,text]of l){const n=E.encode(name),d=E.encode(text),c=CRC(d),g=[[20,2],[0x0800,2],[0,2],[tm,2],[dt,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
  const a=kopf(0x04034b50,g);teile.push(a,n,d);ende.push(kopf(0x02014b50,[[20,2],...g,[0,2],[0,2],[0,2],[0,4],[pos,4]]),n);pos+=a.length+n.length+d.length}
 const gr=ende.reduce((a,b)=>a+b.length,0);return new Blob([...teile,...ende,kopf(0x06054b50,[[0,2],[0,2],[l.length,2],[l.length,2],[gr,4],[pos,4],[0,2]])],{type:'application/zip'})}
act('dt.obdl',()=>{const l=notizen();merkStand(l);l.length===1?P.dl('Planner.md',ganz(l[0])):P.dl('chronos-kairos-obsidian.zip',zip(l.map(n=>['Planner/'+n.name,ganz(n)])));toast(l.length===1?'Note downloaded':`${l.length} notes downloaded`)});
act('dt.obtext',()=>navigator.clipboard.writeText(ganz(notizen(true)[0])).then(()=>toast('Copied. Paste it into an empty note in Obsidian.'),()=>toast('The browser did not allow copying.')));

/* Folder in the vault: only Chrome and Edge on a computer. The access is stored on this device and needs your consent once per session. */
const ORD='showDirectoryPicker'in window;
let ordner=null;const ordnerDa=async()=>{if(!ORD||ordner)return;try{ordner=await idb(o=>o.get('vault'))||null;if(ordner)later()}catch(_){}};
P.hook('start','obsidian',ordnerDa);P.hook('fn','obsidian',ordnerDa);
act('dt.obordner',async()=>{let o;try{o=await window.showDirectoryPicker({id:'planer-vault',mode:'readwrite'})}catch(e){if(e.name!=='AbortError')toast('The browser denied access.');return}ordner=o;try{await idb(s=>s.put(o,'vault'))}catch(_){}later();toast(`Folder “${o.name}” connected`)});
act('dt.obweg',async()=>{ordner=null;try{await idb(s=>s.delete('vault'))}catch(_){}later();toast('Folder disconnected. The notes stay there.')});
async function vault(){
 if(await ordner.queryPermission?.({mode:'readwrite'})!=='granted'&&ordner.requestPermission&&await ordner.requestPermission({mode:'readwrite'})!=='granted')throw Error('The planner cannot read the folder without your permission.');
 /* A folder from the German version is kept */
 const o=/^Plann?er$/.test(ordner.name)?ordner:await ordner.getDirectoryHandle('Planer').catch(()=>ordner.getDirectoryHandle('Planner',{create:true})),l=[];for await(const[n,f]of o.entries())if(f.kind==='file'&&/\.md$/i.test(n)&&l.length<500){const d=await f.getFile();if(d.size<3e6)l.push({n,f,text:await d.text()})}
 return{o,l}}
const teilen=t=>{const a=ANF.exec(t),r=a?a.index+a[0].length:0,e=a&&END.exec(t.slice(r));return e?{vor:t.slice(0,a.index),in:t.slice(r,r+e.index),nach:t.slice(r+e.index+e[0].length)}:null};
async function schreib(){
 const{o,l}=await vault(),not=notizen(undefined,o.name),benutzt=new Set();let n=0,raus=0;
 const setz=async(f,t)=>{const w=await f.createWritable();await w.write(t);await w.close();n++};
 for(const z of not){
  /* The same note, even after renaming it in Obsidian: by planner-id, otherwise by name if it comes from the planner */
  const d=l.find(y=>!benutzt.has(y)&&z.id&&idVon(y.text)===z.id)||l.find(y=>!benutzt.has(y)&&y.n.toLowerCase()===z.name.toLowerCase())||!z.id&&l.find(y=>y.n.toLowerCase()==='planer.md');
  if(!d){await setz(await o.getFileHandle(z.name,{create:true}),ganz(z));continue}
  benutzt.add(d);const a=teilen(d.text),fremd=a?lies(d.text).fremd:[],neuT=a?a.vor+[AN,INFO,'',...z.teil,EN].join('\n')+(fremd.length?'\n\n## From the planner section\n\n'+fremd.join('\n')+'\n':'')+a.nach:d.text.replace(/\s*$/,'')+'\n\n'+[AN,INFO,'',...z.teil,EN,''].join('\n');
  if(neuT!==d.text)await setz(d.f,neuT)}
 /* Notes for goals that no longer exist or are not included: take out the tasks, keep the file and your own text */
 for(const d of l)if(!benutzt.has(d)&&/^plann?er: "?(goal|ziel)"?\s*$/m.test(d.text)){const a=teilen(d.text);if(!a)continue;const t=a.vor+[AN,INFO,'',LEER,EN].join('\n')+a.nach;if(t!==d.text){await setz(d.f,t);raus++}}
 await merkStand(not);S.dtOb=new Date().toISOString();keep();later();toast(n?`${mehrzahl(n,'note','notes')} written${raus?`, ${raus} of them emptied`:''}`:'All notes are up to date')}
const obFehler=e=>{console.warn('Obsidian:',e);toast(e.name==='NotFoundError'?'The folder was not found. Connect it again.':e.message||'Writing did not work.')};
act('dt.obsync',async b=>{b.disabled=true;try{const{l}=await vault(),stand=await holStand(),r=[];let fremd=0;for(const d of l){if(!teilen(d.text))continue;const z=unterschied(d.text,d.n,stand);r.push(...z.r);fremd+=z.fremd.length}if(r.length||fremd)obVorschau(r,()=>schreib().catch(obFehler),fremd);else await schreib()}catch(e){obFehler(e)}b.disabled=false});

/* ==================== Calendar ==================== */
const uhrMin=t=>+t.slice(0,2)*60+ +t.slice(3,5),lokal=(d,m)=>{const t=addD(d,Math.floor(m/1440)),u=((m%1440)+1440)%1440;return t.replace(/-/g,'')+'T'+p2(Math.floor(u/60))+p2(u%60)+'00'};
const alarm=(text,trig)=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+P.ics.E(text),'TRIGGER:'+trig,'END:VALARM'];
P.hook('ics','kalenderdatei',x=>{const v=x.al||opt('kalenderdatei.vorher');if(v==='keine')return[];const m=uhrMin(opt('kalenderdatei.uhr'))-(+v)*1440;return alarm(x.t,(m<0?'-':'')+'PT'+Math.abs(m)+'M')});
P.hook('ics-ende','kalenderdatei',st=>{
 const r=[],T=today(),E=P.ics.E;
 for(const x of P.open())if(x.pd&&x.pd>=T&&x.pt){const m=uhrMin(x.pt),d=clamp(Math.round((x.h||1)*60),15,480);r.push('BEGIN:VEVENT','UID:'+P.idText(x.id)+'-plan@planer','DTSTAMP:'+st,'DTSTART:'+lokal(x.pd,m),'DTEND:'+lokal(x.pd,m+d),'SUMMARY:'+E('Planned: '+x.t),'DESCRIPTION:'+E(root(x).t),'END:VEVENT')}
 if(opt('kalenderdatei.ziele')&&on('messziele')){const m=uhrMin(opt('kalenderdatei.zeit'));for(const z of P.mod.messen.liste()){if(z.per!=='d'||z.st==='aus'||z.e&&z.e<T||z.ri==='max')continue;const tage=z.wd?[...String(z.wd)].map(i=>+i-1):[0,1,2,3,4,5,6];let s=z.s&&z.s>T?z.s:T;
  if(z.iv>1){while(z.s&&diffD(z.s,s)%z.iv)s=addD(s,1)}else{let i=0;while(!tage.includes(wtag(s))&&i++<7)s=addD(s,1)}
  r.push('BEGIN:VEVENT','UID:'+P.idText(z.id)+'-ziel@planer','DTSTAMP:'+st,'DTSTART:'+lokal(s,m),'DTEND:'+lokal(s,m+(z.ty==='min'?clamp(z.so,5,240):15)),'RRULE:'+(z.iv>1?'FREQ=DAILY;INTERVAL='+Math.round(z.iv):'FREQ=WEEKLY;BYDAY='+tage.map(i=>['MO','TU','WE','TH','FR','SA','SU'][i]).join(','))+(okD(z.e)?';UNTIL='+z.e.replace(/-/g,'')+'T235959':''),'SUMMARY:'+E(z.t),...alarm(z.t,'PT0M'),'END:VEVENT')}}
 return r});
act('dt.ics',()=>{P.export.ics();toast('Calendar file downloaded')});

/* ==================== Reminders ==================== */
const darf=()=>'Notification'in window&&Notification.permission==='granted';
act('dt.erlaub',async()=>{
 if(!('Notification'in window))return toast('This browser cannot show notifications. On an iPhone it works once you add the planner to your Home Screen.');
 const a=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;later();if(a==='granted')melde('Notifications are on','This is what your reminders look like.','probe');else toast(Programm.art==='android'?'Notifications are still off. You can allow them in the app’s settings.':'Notifications are blocked in the browser. You can allow them in the settings for this page.')});
async function melde(titel,text,tag){
 if(!darf())return false;const o={body:text,tag:'planer-'+tag,icon:'icons/192.png',badge:'icons/mono-512.png',lang:'en'};
 try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.showNotification(titel,o);return true}}catch(_){}
 try{const n=new Notification(titel,o);n.onclick=()=>{window.focus();Programm.zeigen();n.close()};return true}catch(_){return false}}
const offenHeute=()=>{const T=today();return P.open().filter(x=>x.e===T||x.pd===T)};
const zieleOffen=()=>P.s.messListe('d',today()).filter(z=>!z.auto&&!z.limit&&!z.ok);
const nenn=(l,f)=>opt('erinnerung.titel')&&l.length?': '+l.slice(0,3).map(f).join(', ')+(l.length>3?` and ${l.length-3} more`:''):'';
/* A reminder of its own is due today, or was due since the planner was last open (three days at most) */
const faelligeEr=()=>{const T=today();return P.open().filter(x=>{if(!x.al||!x.e||x.e<T)return false;const d=addD(x.e,-x.al);return d<=T&&d>=addD(T,-3)&&S.dtEr?.al?.[x.id]!==x.e})};
function erinnern(){
 if(!on('erinnerung')||!P.loaded)return;const T=today(),j=new Date(),m=j.getHours()*60+j.getMinutes(),w=opt('erinnerung.wann'),f=uhrMin(opt('erinnerung.frueh')),a=uhrMin(opt('erinnerung.abend'));
 if(opt('erinnerung.zahl')&&navigator.setAppBadge){const n=offenHeute().length+zieleOffen().length;n?navigator.setAppBadge(n).catch(()=>{}):navigator.clearAppBadge?.().catch(()=>{})}
 if(!darf()||Programm.kann?.('planen')&&on('melder'))return;let s={f:'',a:'',al:{},pt:{}};try{s={...s,...JSON.parse((sessionStorage.getItem('kairos2-ui')||localStorage.getItem('kairos2-ui')||'{}')).dtEr}}catch(_){}S.dtEr=s;let neu=false;
 if((w==='beide'||w==='frueh')&&s.f!==T&&m>=f&&m<f+300){s.f=T;neu=true;const l=offenHeute(),u=P.open().filter(P.late),z=zieleOffen();if(l.length||u.length||z.length)melde('Your day',[l.length?`${mehrzahl(l.length,'step','steps')} for today${nenn(l,x=>x.t)}`:'',z.length?`${mehrzahl(z.length,'daily goal','daily goals')}${nenn(z,x=>x.t)}`:'',u.length?`${u.length} overdue`:''].filter(Boolean).join('\n'),'frueh')}
 if((w==='beide'||w==='abend')&&s.a!==T&&m>=a){s.a=T;neu=true;const l=offenHeute(),z=zieleOffen();if(l.length||z.length)melde('Still open today',[z.length?`${mehrzahl(z.length,'daily goal','daily goals')}${nenn(z,x=>x.t)}`:'',l.length?`${mehrzahl(l.length,'step','steps')}${nenn(l,x=>x.t)}`:''].filter(Boolean).join('\n'),'abend')}
 if(m>=f){const l=faelligeEr();if(l.length){for(const x of l)s.al[x.id]=x.e;neu=true;melde('Deadline coming up',opt('erinnerung.titel')?l.slice(0,4).map(x=>`${x.t}, ${x.e===T?'today':'on '+fDk(x.e)}`).join('\n')+(l.length>4?`\nand ${l.length-4} more`:''):`${mehrzahl(l.length,'step','steps')} with a reminder`,'termin')}}
 const v=opt('erinnerung.vor');for(const x of P.open())if(x.pd===T&&x.pt){const t=uhrMin(x.pt)-v;if(m>=t&&m<=uhrMin(x.pt)+5&&s.pt[x.id]!==T+x.pt){s.pt[x.id]=T+x.pt;neu=true;melde(opt('erinnerung.titel')?x.t:'Planned step','Planned for '+x.pt,'plan-'+x.id)}}
 for(const k in s.al)if(s.al[k]<T)delete s.al[k];for(const k in s.pt)if(!s.pt[k].startsWith(T))delete s.pt[k];if(neu)keep()}
setInterval(()=>P.loaded&&erinnern(),30000);P.hook('draw','erinnerung',()=>setTimeout(erinnern,0));P.hook('fn','',()=>{if(!on('erinnerung'))navigator.clearAppBadge?.().catch(()=>{})});

/* ==================== Report ==================== */
const br={per:'m',d:'',teile:null},BT={zahlen:'Overview',ziele:'Progress of goals',erledigt:'Done',naechste:'Up next',messen:'Metrics',notizen:'Notes on goals'};
const brTitel=z=>br.per==='w'?`Week ${+P.kw(z.von).slice(6)}, ${fDk(z.von)} to ${fD(z.bis)}`:br.per==='m'?P.fMon(z.von):br.per==='j'?z.von.slice(0,4):`${z.von.slice(0,4)} to ${z.bis.slice(0,4)}`;
const brZr=()=>br.per==='g'?(([von,bis])=>({von,bis,tage:P.diffD(von,bis)+1}))(P.spanne()):zr(br.per,br.d);
function bericht(){
 const z=brZr(),T=today(),drin=v=>v&&v>=z.von&&v<=z.bis,ste=P.steps(),fert=ste.filter(x=>x.st==='fertig'&&drin(x.d)).sort((a,b)=>a.d.localeCompare(b.d)),offen=ste.filter(x=>x.st!=='fertig'&&drin(x.e)).sort((a,b)=>a.e.localeCompare(b.e)),nx=br.per==='g'||z.bis<T?P.open().filter(x=>x.e).sort((a,b)=>a.e.localeCompare(b.e)).slice(0,25):offen,min=P.s.minuten(null,z.von,z.bis),an=k=>br.teile[k],H=sum(fert,x=>x.h),C=sum(fert,x=>x.c);
 const mz=on('messziele')?P.mod.messen.liste().filter(m=>m.st!=='aus').map(m=>{const l=m.per==='g'?null:P.mod.messen.reihe(m).filter(p=>p.ok!==null&&p.von>=z.von&&p.von<=z.bis);return m.per==='g'?{m,g:P.mod.messen.stand(m,z.bis<T?z.bis:T)}:{m,n:l.length,ok:sum(l,p=>p.ok)}}).filter(y=>y.g?!y.g.frei:y.n):[];
 return h`<h1>ChronOS Kairos</h1><p class="dt-un">${brTitel(z)}, as of ${fD(T)}</p>
 ${an('zahlen')?h`<div class="kzn">${P.stat({name:'Done',wert:fN(fert.length),zusatz:fert.length===1?'step':'steps'})}${P.stat({name:'Still open in this period',wert:fN(offen.length),zusatz:`${offen.filter(P.late).length} overdue`})}${H?P.stat({name:'Estimated hours',wert:fN(H),zusatz:'of completed steps'}):''}${min?P.stat({name:'Tracked time',wert:fMin(min)}):''}${C?P.stat({name:'Costs',wert:P.fE(C),zusatz:'of completed steps'}):''}${P.stat({name:'Whole plan',wert:fP(ste.length?ste.filter(x=>x.st==='fertig').length/ste.length*100:0),zusatz:`${ste.filter(x=>x.st==='fertig').length} of ${ste.length} steps`})}</div>`:''}
 ${an('ziele')?h`<h2>Progress of goals</h2>${Object.keys(AREA).map(a=>{const l=kids('').filter(g=>area(g)===a&&!P.parked(g));return l.length?h`<h3>${AREA[a]}</h3><table class="dt-tb dt-tz"><tbody>${l.map(g=>{const p=P.prog(g);return h`<tr><td>${g.t}${an('notizen')&&g.n?h`<small>${g.n}</small>`:''}</td><td class="dt-bk"><span class="dt-ba" style="${P.col(g)}"><i style="width:${Math.round(p.pc)}%"></i></span></td><td class="dt-za">${p.n?`${p.d}/${p.n}`:'open'}</td><td class="dt-za">${fD(g.e)}</td></tr>`})}</tbody></table>`:''})}`:''}
 ${an('messen')&&mz.length?h`<h2>Metrics</h2><table class="dt-tb"><tbody>${mz.map(y=>h`<tr><td>${y.m.t}</td><td>${y.g?`${P.mod.messen.stText(y.m,y.g)}`:`${y.ok} of ${mehrzahl(y.n,{d:'day',w:'week',m:'month'}[y.m.per],{d:'days',w:'weeks',m:'months'}[y.m.per])} done`}</td><td class="dt-za">${fP(y.g?y.g.pc:y.ok/y.n*100)}</td></tr>`)}</tbody></table>`:''}
 ${an('erledigt')?h`<h2>Done</h2>${fert.length?h`<table class="dt-tb"><tbody>${fert.map(x=>h`<tr><td class="dt-za">${fD(x.d)}</td><td>${x.t}<small>${pfad(x)}</small></td></tr>`)}</tbody></table>`:h`<p>Nothing is marked as done in this period.</p>`}`:''}
 ${an('naechste')?h`<h2>${br.per==='g'||z.bis<T?'Up next':'Open in this period'}</h2>${nx.length?h`<table class="dt-tb"><tbody>${nx.map(x=>h`<tr><td class="dt-kr"></td><td class="dt-za">${fD(x.e)}</td><td>${x.t}<small>${pfad(x)}</small></td><td class="dt-za">${x.h?fN(x.h)+' h':''}</td></tr>`)}</tbody></table>`:h`<p>Nothing open.</p>`}`:''}`}
const brBlatt=()=>h`<div class="row mb">${P.seg('dt.brper',{w:'Week',m:'Month',j:'Year',g:'All'},br.per,'Period')}${br.per==='g'?'':h`<div class="row dt-nav"><button type="button" class="b klein" data-act="dt.brum" data-w="-1">Previous</button><b>${brTitel(brZr())}</b><button type="button" class="b klein" data-act="dt.brum" data-w="1">Next</button></div>`}</div>
 <div class="dt-wa mb">${Object.entries(BT).map(([k,t])=>h`<label class="chk"><input type="checkbox" value="${k}" data-k="br${k}" data-chg="dt.brteil"${br.teile[k]?h` checked`:''}>${t}</label>`)}</div>
 <div class="row mb"><button type="button" class="b pri" data-act="dt.brdruck">Print or save as PDF</button></div><div class="dt-seite">${bericht()}</div>`;
let brB=null;act('dt.bericht',()=>{br.d=today();br.teile=S.dtBr||{zahlen:1,ziele:1,erledigt:1,naechste:1,messen:1,notizen:0};const b=brB=sheet({title:'Report',wide:true,html:brBlatt,onClose:()=>{if(brB===b)brB=null}})});
act('dt.brper',b=>{br.per=b.dataset.w;brB.neu()});act('dt.brum',b=>{const n=+b.dataset.w;br.d=br.per==='w'?addD(br.d,7*n):P.addM(br.d.slice(0,8)+'01',br.per==='j'?12*n:n);brB.neu()});
chg('dt.brteil',e=>{br.teile={...br.teile,[e.value]:+e.checked};S.dtBr=br.teile;keep();brB.neu()});
act('dt.brdruck',()=>{let d=$('#dt-druck');if(!d){d=document.createElement('div');d.id='dt-druck';document.body.append(d)}P.set(d,bericht());brB?.close();document.documentElement.classList.add('dt-druckt');const alt=document.title;document.title='ChronOS Kairos, '+brTitel(brZr());
 addEventListener('afterprint',()=>{document.documentElement.classList.remove('dt-druckt');document.title=alt;d.remove()},{once:true});setTimeout(()=>print(),60)});

/* ==================== Metric values and times as a table ==================== */
function messTab(){
 const r=[['Type','Date','Name','Belongs to','Area','Value','Unit','Note']],z=v=>typeof v==='number'?P.csv.zahl(v)||'0':v;
 const M=Object.fromEntries(recs('m/').map(m=>[m.id,m]));
 const l=recs('l/').flatMap(e=>{const[i,mo]=e.id.split('/'),m=Object.hasOwn(M,i)?M[i]:null;return Object.keys(e).filter(k=>/^\d\d$/.test(k)).map(k=>['Metric',mo+'-'+k,m?.t||'Deleted metric',m?.g&&it(m.g)?it(m.g).t:'',AREA[m?.g&&it(m.g)?area(it(m.g)):m?.b]||'',e[k]==='s'?'skipped':z(e[k]),m?.ty==='ja'?'done':m?.ty==='min'?'minutes':m?.un||'',e['n'+k]||''])});
 const t=recs('t/').flatMap(e=>{const[i,mo]=e.id.split('/'),x=it(i);return Object.keys(e).filter(k=>/^\d\d$/.test(k)&&+e[k]).map(k=>['Time',mo+'-'+k,x?.t||'Deleted entry',x&&x.p?root(x).t:'',x?AREA[area(x)]:'',z(Math.round(+e[k])),'minutes',''])});
 return[...r,...[...l,...t].sort((a,b)=>a[1].localeCompare(b[1])||a[0].localeCompare(b[0]))]}
act('dt.messcsv',()=>{const r=messTab();if(r.length<2)return toast('No metric values or times entered yet.');P.dl('chronos-kairos-metrics.csv','\uFEFF'+r.map(z=>z.map(c=>P.csv.quote(c,P.csv.sep)).join(P.csv.sep)).join('\r\n'));toast(mehrzahl(r.length-1,'row','rows')+' downloaded')});

/* ==================== Progress picture ==================== */
const bi={gr:'hoch',titel:false},GRS={hoch:['Portrait',1080,1350],handy:['Phone wallpaper',1080,1920],quer:['Landscape',1600,900]};
async function male(c){
 const[,W,H]=GRS[bi.gr],g=c.getContext('2d'),cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue('--'+n).trim(),nacht=document.documentElement.dataset.look==='nacht';c.width=W;c.height=H;
 const fd=nacht?'"Big Shoulders Display"':'"Chakra Petch"',ft=nacht?'"Martian Mono"':'"IBM Plex Sans"',fg=nacht?900:700;try{await Promise.all([document.fonts.load(`${fg} 60px ${fd}`),document.fonts.load(`400 30px ${ft}`)])}catch(_){}
 const quer=bi.gr==='quer',R=quer?70:80,ste=P.steps(),d=ste.filter(x=>x.st==='fertig').length,pc=ste.length?d/ste.length*100:0;
 g.fillStyle=v('ground');g.fillRect(0,0,W,H);
 /* Backdrop from the day’s data: stays the same, not random on every opening */
 let z=[...today()].reduce((a,x)=>(a*31+x.charCodeAt(0))>>>0,7);const zu=()=>(z=(z*1664525+1013904223)>>>0)/4294967296;
 if(nacht){g.font=`400 22px ${ft}`;for(let x=0;x<W;x+=30){const o=zu()*H,n=6+zu()*16;for(let i=0;i<n;i++){g.globalAlpha=.05+.13*i/n;g.fillStyle=v('act');g.fillText(String.fromCharCode(0x30A0+Math.floor(zu()*90)),x,(o+i*28)%H)}}}
 else{for(let x=0;x<W;){const b=50+zu()*90,hh=H*(.08+zu()*.2);g.globalAlpha=1;g.fillStyle='#0a1222';g.fillRect(x,H-hh,b,hh);for(let a=x+10;a<x+b-10;a+=16)for(let y=H-hh+14;y<H-10;y+=22)if(zu()<.2){g.globalAlpha=.55;g.fillStyle=zu()<.75?v('leben'):v('sicht');g.fillRect(a,y,5,8)}x+=b+4}g.globalAlpha=.25;g.strokeStyle=v('act');g.lineWidth=1;for(let i=0;i<90;i++){const x=zu()*W,y=zu()*H,l=20+zu()*40;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.2,y+l);g.stroke()}}
 g.globalAlpha=1;const text=(t,x,y,s,f,farbe,a='left',w=400)=>{g.font=`${w} ${s}px ${f}`;g.fillStyle=farbe;g.textAlign=a;g.fillText(t,x,y)};
 const oben=bi.gr==='handy'?430:quer?130:150;g.shadowColor=v('act');g.shadowBlur=26;text('ChronOS Kairos',R,oben,quer?72:88,fd,v('ink'),'left',fg);g.shadowBlur=0;text(`As of ${fD(today())}`,R,oben+50,28,ft,v('mut'));
 /* Ring */
 const rx=quer?R+190:W/2,ry=quer?oben+330:oben+270,ra=quer?170:165;g.lineWidth=26;g.strokeStyle=v('soft2');g.beginPath();g.arc(rx,ry,ra,0,7);g.stroke();g.strokeStyle=v('act');g.shadowColor=v('act');g.shadowBlur=24;if(pc>0){g.beginPath();g.arc(rx,ry,ra,-Math.PI/2,-Math.PI/2+Math.PI*2*pc/100);g.stroke()}g.shadowBlur=0;
 text(Math.round(pc)+'%',rx,ry+22,84,fd,v('ink'),'center',fg);text(`${d} of ${ste.length} steps`,rx,ry+62,24,ft,v('mut'),'center');
 /* Areas or goals as LED bars */
 const l=bi.titel?kids('').filter(x=>!P.parked(x)&&P.prog(x).n).sort((a,b)=>P.prog(b).pc-P.prog(a).pc).slice(0,quer?8:bi.gr==='handy'?9:7).map(x=>({t:x.t,a:area(x),n:P.prog(x).n,d:P.prog(x).d,pc:P.prog(x).pc})):Object.keys(AREA).map(a=>{const y=ste.filter(x=>area(x)===a),k=y.filter(x=>x.st==='fertig').length;return{t:AREA[a],a,n:y.length,d:k,pc:y.length?k/y.length*100:0}}).filter(y=>y.n);
 const x0=quer?R+470:R,x1=W-R,y0=quer?oben+150:ry+ra+90,dy=Math.min(quer?92:100,(H-y0-(quer?60:bi.gr==='handy'?330:90))/Math.max(1,l.length));
 l.forEach((e,i)=>{const y=y0+i*dy;let t=e.t;g.font=`400 28px ${ft}`;while(t.length>4&&g.measureText(t).width>x1-x0-120)t=t.slice(0,-2).trimEnd()+'…'.replace(/^/,'');text(t,x0,y,28,ft,v('ink'));text(`${e.d}/${e.n}`,x1,y,26,ft,v('mut'),'right');
  const n=quer?48:44,b=(x1-x0+4)/n;for(let k=0;k<n;k++){const an=k<Math.round(e.pc/100*n);g.globalAlpha=an?1:.16;g.fillStyle=v(an?e.a:'mut');g.fillRect(x0+k*b,y+14,b-4,14)}g.globalAlpha=1});
 return c}
const biHtml=()=>h`<div class="row mb">${P.seg('dt.bigr',Object.fromEntries(Object.entries(GRS).map(([k,z])=>[k,z[0]])),bi.gr,'Format')}</div><label class="chk mb"><input type="checkbox" data-chg="dt.biti"${bi.titel?h` checked`:''}>Show the names of your goals (otherwise only the areas)</label><canvas id="dt-bild" class="dt-bild" role="img" aria-label="Progress as a picture"></canvas><div class="row mt"><button type="button" class="b pri" data-act="dt.bidl">Download picture</button><button type="button" class="b" data-act="dt.biteil">Share</button></div>`;
let biB=null;const biNeu=()=>{biB.set(biHtml());male($('#dt-bild',biB.el))};act('dt.bild',()=>{biB=sheet({title:'Progress picture',html:biHtml()});male($('#dt-bild',biB.el))});
act('dt.bigr',b=>{bi.gr=b.dataset.w;biNeu()});chg('dt.biti',e=>{bi.titel=e.checked;biNeu()});
const biBlob=()=>new Promise(g=>$('#dt-bild').toBlob(g,'image/png'));
act('dt.bidl',async()=>{P.dl('chronos-kairos-progress.png',await biBlob());toast('Picture downloaded')});
act('dt.biteil',async()=>{const f=new File([await biBlob()],'chronos-kairos-progress.png',{type:'image/png'});try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else{await navigator.clipboard.write([new ClipboardItem({'image/png':f})]);toast('Picture copied')}}catch(e){if(e.name!=='AbortError')toast('Sharing does not work here. Download the picture instead.')}});

/* ==================== Data check ==================== */
function pruefe(){return memo('dt-ck',()=>{
 const r=[],l=items(),neu=(id,schwer,titel,text,x,fix,name)=>r.push({id,schwer,titel,text,x,fix,name}),ops=(a,f)=>a.map(x=>[x.id,{...x,...f(x)}]);
 const waise=l.filter(x=>x.p&&!it(x.p));if(waise.length)neu('waise',2,mehrzahl(waise.length,'entry belongs','entries belong')+' to a deleted goal','They appear as goals of their own.',waise,()=>ops(waise,x=>({p:'',b:x.b||P.auffang()})),'Keep as separate goals');
 /* The core already breaks up loops when loading. Here this is only written down. */
 const kreis=l.filter(x=>!x.p&&Store.data.items[x.id]?.p);if(kreis.length)neu('kreis',2,mehrzahl(kreis.length,'entry was','entries were')+' nested in a loop','The planner shows them as separate goals so that nothing disappears.',kreis,()=>ops(kreis,x=>({p:'',b:x.b||P.auffang()})),'Keep as separate goals');
 const tief=l.filter(x=>anc(x).length>2);if(tief.length)neu('tief',1,mehrzahl(tief.length,'entry sits','entries sit')+' deeper than three levels','The planner shows goal, stage and step.',tief,()=>ops(tief,x=>({p:anc(x).at(-2).id})),'Move up one level');
 const dreh=l.filter(x=>x.s&&x.e&&x.s>x.e);if(dreh.length)neu('dreh',2,'Start after the end',mehrzahl(dreh.length,'entry','entries')+' with swapped dates.',dreh,()=>ops(dreh,x=>({s:x.e,e:x.s,e0:x.e0})),'Swap start and end');
 const spaet=l.filter(x=>kids(x.id).length&&x.e&&!P.parked(x)&&!P.done(x)).map(x=>({x,e:kids(x.id).filter(k=>!P.parked(k)).map(k=>k.e).filter(Boolean).sort().pop()||''})).filter(z=>z.e>z.x.e);if(spaet.length)neu('spaet',1,'Steps end after their goal',mehrzahl(spaet.length,'goal or stage ends','goals and stages end')+' before the steps inside.',spaet.map(z=>z.x),()=>spaet.map(z=>[z.x.id,{...z.x,e:z.e}]),'Adjust the end');
 const halb=l.filter(x=>x.st==='fertig'&&kids(x.id).length&&P.prog(x).n>P.prog(x).d);if(halb.length)neu('halb',1,'Marked as done, but steps are still open',mehrzahl(halb.length,'entry','entries')+'.',halb,()=>ops(halb,()=>({st:'laeuft',d:''})),'Set back to “In progress”');
 const map=new Map();for(const x of l){const k=x.p+'|'+x.t.trim().toLowerCase();map.set(k,[...(map.get(k)||[]),x])}const dop=[...map.values()].filter(z=>z.length>1).flat();if(dop.length)neu('doppelt',1,'Same title in the same goal',mehrzahl(dop.length,'entry','entries')+'. Check whether one of them can go.',dop);
 const rest=recs('').filter(z=>{const[a,b]=z.key.split('/');return a==='t'||a==='z'?!it(b):a==='l'?!rec('m/'+b):a==='m'?false:a==='re'?z.g&&!it(z.g):false});if(rest.length)neu('rest',0,'Leftovers of deleted entries',mehrzahl(rest.length,'record belongs','records belong')+' to something that no longer exists.',null,()=>rest.map(z=>[z.key,null]),'Remove');
 return r.sort((a,b)=>b.schwer-a.schwer)})}
const groesse=()=>{const n=new TextEncoder().encode(Store.pack()).length;return{n,pc:n*2/5e6*100}};
let ckB=null;act('dt.check',()=>{const b=ckB=sheet({title:'Data check',wide:true,html:ckHtml,onClose:()=>{if(ckB===b)ckB=null}})});
const ckHtml=()=>{const r=pruefe(),g=groesse(),jahre=recs('l/').length+recs('t/').length;return h`${r.length?r.map(z=>h`<section class="dt-bl"><div class="row zw"><div><h3>${z.titel}</h3><p class="mut">${z.text}</p></div>${z.fix?h`<button type="button" class="b klein" data-act="dt.fix" data-w="${z.id}"${P.dis()}>${z.name}</button>`:''}</div>${z.x?h`<div class="dt-li2">${z.x.slice(0,12).map(x=>P.row(x,{wo:true}))}${z.x.length>12?h`<p class="mut">And ${z.x.length-12} more.</p>`:''}</div>`:''}</section>`):h`<p class="gut">Everything is fine. ${mehrzahl(items().length,'entry','entries')} checked.</p>`}
 <section class="dt-bl"><h3>Storage space</h3><p>Your plan takes up ${g.n<1e6?fN(g.n/1e3,0)+' KB':fN(g.n/1e6)+' MB'}${jahre?`, including ${mehrzahl(jahre,'record','records')} of metric values and times`:''}. ${g.pc<70?`On this device that is about ${fP(Math.max(1,g.pc))} of the space ${Programm.art?'the program':'the browser'} provides.`:h`<span class="late">Space ${Programm.art?'':'in the browser '}is running low. Remove old metric values or leftovers.</span>`}</p></section>`};
act('dt.fix',b=>{const z=pruefe().find(y=>y.id===b.dataset.w);if(z?.fix)save(z.fix(),z.name,{raw:true})});

/* ==================== Rules ==================== */
const AU={fertig:'a step is completed',ganz:'a stage or a goal is fully completed',neu:'a step is created',status:'the status changes',spaet:'a step is overdue',vorher:'a deadline is getting close'},ZEIT=new Set(['spaet','vorher']);
const AK={naechster:'set the next open step to “In progress”',status:'change the status',schieb:'move the deadline',termin:'set a deadline if there is none',heute:'plan it for today',tag:'add a tag',folge:'create a new step',mess:'count it toward a metric'};
const kann=k=>k==='heute'?Object.hasOwn(FELD,'pd')&&on('heute'):k==='tag'?Object.hasOwn(FELD,'tg')&&on(FELD.tg.fn||'regeln'):k==='mess'?on('messziele')&&P.mod.messen.liste().some(m=>!m.au):true;
const passtAk=(au,ak)=>!(au==='fertig'&&['schieb','termin','heute'].includes(ak)||au==='ganz'&&!['folge','mess','naechster'].includes(ak)||ZEIT.has(au)&&['naechster','mess'].includes(ak));
const regeln=()=>memo('dt-re',()=>recs('re/').filter(r=>r.t&&Object.hasOwn(AU,r.au)&&Object.hasOwn(AK,r.ak)).sort((a,b)=>(a.ord||0)-(b.ord||0)));
const inZiel=(x,g)=>x.id===g||anc(x).some(a=>a.id===g);
const trifft=(r,x)=>(!r.b||area(x)===r.b)&&(!r.g||inZiel(x,r.g))&&(!r.tg||(' '+(x.tg||'')+' ').includes(' '+r.tg+' '))&&(!r.w||x.t.toLowerCase().includes(String(r.w).toLowerCase()));
/* Action as changes. sicht(id) returns the entry as it looks after the changes already under way. */
function tu(r,x,sicht){
 const T=today(),n=Math.round(+r.an||0),setz=p=>[[x.id,{...x,...p}]];
 if(r.ak==='naechster'){let z=null;for(const p of anc(x)){z=kids(p.id).map(k=>sicht(k.id)).filter(k=>k&&k.id!==x.id&&!kids(k.id).length&&k.st==='offen'&&(k.e||'9999')>=(kids(p.id).some(y=>y.id===x.id)?x.e||'':''))[0]||kids(p.id).flatMap(P.desc).map(k=>sicht(k.id)).filter(k=>k&&k.id!==x.id&&P.isLeaf(k)&&k.st==='offen')[0];if(z)break}return z?[[z.id,{...z,st:'laeuft'}]]:[]}
 if(r.ak==='status')return x.st===r.as?[]:setz({st:r.as,d:r.as==='fertig'?T:''});
 if(r.ak==='schieb')return x.e&&n?setz({e:addD(x.e,n),s:x.s?addD(x.s,n):'',e0:x.e0||x.e}):[];
 if(r.ak==='termin')return x.e?[]:setz({e:addD(T,n)});if(r.ak==='heute')return x.pd===T?[]:setz({pd:T});
 if(r.ak==='tag'){const t=P.rein(FELD.tg,(x.tg||'')+' '+(r.at||''));return t===(x.tg||'')?[]:setz({tg:t})}
 if(r.ak==='folge'){const p=kids(x.id).length||!x.p?x:it(x.p),t=String(r.at||'Check on “{title}”').replace(/\{tit(?:le|el)\}/g,()=>x.t).slice(0,200);let z=p;while(z&&anc(z).length>1)z=par(z);return z&&!kids(z.id).some(k=>k.t===t&&k.st!=='fertig')?[P.neu({p:z.id,t,e:n?addD(T,n):''})]:[]}
 if(r.ak==='mess'){const m=P.mod.messen.liste().find(y=>y.id===r.am);if(!m||m.au)return[];const k='l/'+m.id+'/'+T.slice(0,7),v=sicht(k)||{},a=+v[T.slice(8)]||0;return[[k,{...v,[T.slice(8)]:m.ty==='ja'?1:a+(n||1)}]]}
 return[]}
const merk=(l,T,e)=>T+'|'+(e||'');
P.hook('ops','regeln',(ops)=>{
 const R=regeln().filter(r=>!r.aus&&!ZEIT.has(r.au));if(!R.length)return;const neu=new Map(ops),sicht=k=>neu.has(k)?neu.get(k)&&(k.includes('/')?neu.get(k):P.norm(k,neu.get(k))):k.includes('/')?rec(k):it(k),aus=[],log={},T=today();let namen=[];
 const lauf=(r,x)=>{if(!trifft(r,x))return;const o=tu(r,x,sicht);if(!o.length)return;for(const[k,v]of o)neu.set(k,v);aus.push(...o);log[r.id+'~'+x.id]=T+'|';namen.push(r.t)};
 const fertigNeu=ops.filter(([k,n])=>n&&!k.includes('/')&&n.st==='fertig'&&it(k)&&it(k).st!=='fertig').map(([k])=>k);
 for(const r of R)for(const[k,n]of ops.slice()){if(!n||k.includes('/'))continue;const alt=it(k),x=P.norm(k,n);
  if(r.au==='fertig'&&alt&&!kids(k).length&&x.p&&x.st==='fertig'&&alt.st!=='fertig'||r.au==='neu'&&!alt&&x.p||r.au==='status'&&alt&&alt.st!==x.st&&(!r.st||x.st===r.st))lauf(r,x)}
 if(fertigNeu.length)for(const r of R.filter(y=>y.au==='ganz')){const oben=new Map();for(const k of fertigNeu){for(const p of anc(it(k)))oben.set(p.id,p);if(kids(k).length)oben.set(k,it(k))}
  for(const p of oben.values()){const b=P.leaves(p).filter(y=>y.id!==p.id&&y.st!=='geparkt');if(b.length&&!P.done(p)&&b.every(y=>sicht(y.id)?.st==='fertig'))lauf(r,sicht(p.id))}}
 if(!aus.length)return;aus.push(['o/rl',logNeu(log)]);setTimeout(()=>{const t=$('#toast');if(!t.hidden)t.firstElementChild.textContent+=`. Rule: ${[...new Set(namen)].slice(0,2).join(', ')}`},0);return aus});
/* Log: the last 90 days at most */
const logNeu=l=>{const g=addD(today(),-90),o={};for(const[k,v]of Object.entries({...(rec('o/rl')||{}),...l}))if(String(v).slice(0,10)>=g)o[k]=v;return o};
/* Rules with dates: only once per entry and deadline, at most once a day */
const wartet=r=>{const T=today(),L=rec('o/rl')||{},n=Math.max(0,+r.n||0);return P.open().filter(x=>{if(!x.e||!trifft(r,x))return false;const a=diffD(x.e,T);if(r.au==='spaet'?a<Math.max(1,n):a>0||-a>n)return false;const v=String(L[r.id+'~'+x.id]||''),[t,e]=v.split('|');return!v||t!==T&&e!==x.e})};
const warteliste=()=>on('regeln')?memo('dt-wa',()=>regeln().filter(r=>!r.aus&&ZEIT.has(r.au)&&kann(r.ak)).map(r=>({r,l:wartet(r)})).filter(z=>z.l.length)):[];
function fuehre(r,l,tun=true){const T=today(),neu=new Map(),sicht=k=>neu.has(k)?neu.get(k):k.includes('/')?rec(k):it(k),log={};let n=0;for(const x of l){const o=tun?tu(r,x,sicht):[];for(const[k,v]of o)neu.set(k,v);if(o.length)n++;log[r.id+'~'+x.id]=T+'|'+((neu.get(x.id)||x).e||'')}/* The log is not part of undo, otherwise the rule would run again right afterwards */
 save([['o/rl',logNeu(log)]],'',{undo:true,raw:true});if(n)save([...neu],`Rule “${r.t}” applied to ${mehrzahl(n,'step','steps')}`)}
let laeuft=false;P.hook('draw','regeln',()=>{if(laeuft||!P.rw||!P.loaded||!['ok','lokal','offline'].includes(Store.mode)||$('dialog[open]'))return;const z=warteliste().find(y=>!y.r.fr);if(!z)return;laeuft=true;setTimeout(()=>{try{fuehre(z.r,z.l)}finally{laeuft=false}},400)});
P.slot('heute-kopf','regeln',()=>{const l=warteliste().filter(z=>z.r.fr);return l.length?h`<section class="tafel"><h3>Rules waiting for your OK</h3>${l.map(({r,l})=>h`<div class="row zw dt-wr"><span>${r.t}<small class="mut">${mehrzahl(l.length,'step','steps')}</small></span><button type="button" class="b klein" data-act="dt.rewart" data-id="${r.id}">View</button></div>`)}</section>`:''});
let rw1=null;const rwHtml=()=>{const z=warteliste().find(y=>y.r.id===rw1.id);if(!z)return h`<p>Nothing is left to do here.</p>`;return h`<p class="mb">${satz(z.r)}</p>${z.l.slice(0,60).map(x=>P.row(x,{wo:true}))}${z.l.length>60?h`<p class="mut">And ${z.l.length-60} more.</p>`:''}<div class="row mt"><button type="button" class="b pri" data-act="dt.reja">Apply to all</button><button type="button" class="b" data-act="dt.renein">Not this time</button></div>`};
act('dt.rewart',b=>{const r=regeln().find(y=>y.id===b.dataset.id);if(r){rw1={id:r.id};rw1.b=sheet({title:r.t,wide:true,html:rwHtml})}});
for(const[a,t]of[['dt.reja',true],['dt.renein',false]])act(a,()=>{const z=warteliste().find(y=>y.r.id===rw1.id);rw1.b.close();if(z)fuehre(z.r,z.l,t)});

function satz(r){
 const wo=[r.b&&`in the area “${AREA[r.b]}”`,r.g&&`in “${it(r.g)?.t||'deleted goal'}”`,r.tg&&`with #${r.tg}`,r.w&&`with “${r.w}” in the title`].filter(Boolean).join(' and '),n=Math.round(+r.an||0),tg=(v,a='day',b='days')=>P.pl(v,a,b);
 const w=r.au==='status'?`the status changes${r.st?` to “${ST[r.st]}”`:''}`:r.au==='spaet'?`a step has been overdue for ${tg(Math.max(1,+r.n||1),'day','days')}`:r.au==='vorher'?`a step is due in ${+r.n?`${tg(+r.n,'day','days')} or less`:'less than a day'}`:AU[r.au];
 const d=r.ak==='status'?`set the status to “${ST[r.as]||'In progress'}”`:r.ak==='schieb'?`move the deadline ${tg(Math.abs(n))} ${n<0?'earlier':'later'}`:r.ak==='termin'?`set a deadline in ${tg(n,'day','days')} if there is none`:r.ak==='tag'?`add the tag #${r.at||''}`:r.ak==='folge'?`create the step “${String(r.at||'Check on “{title}”').replace(/„([^“]*)“|“([^”]*)”/g,(_,a,b)=>`‘${a??b}’`)}”${n?`, due in ${tg(n,'day','days')}`:''}`:r.ak==='mess'?`count ${n>1?fN(n)+' ':''}toward “${P.mod.messen?.liste().find(m=>m.id===r.am)?.t||'deleted metric'}”`:AK[r.ak];
 return`When ${w}${wo?` (${wo})`:''}: ${d}.`}
/* A rule taken over in the German version keeps its name */
const VORLDE=['Nächsten Schritt starten','Nach einer Etappe zurückblicken','Neues bekommt einen Termin','Lange Überfälliges parken','Eine Woche vorher einplanen'];
const VORL=[{t:'Start the next step',au:'fertig',ak:'naechster'},{t:'Look back after a stage',au:'ganz',ak:'folge',at:'What did I learn from “{title}”?',an:3},{t:'Give new steps a deadline',au:'neu',ak:'termin',an:30},{t:'Park long overdue steps',au:'spaet',n:60,ak:'status',as:'geparkt',fr:1},{t:'Plan one week ahead',au:'vorher',n:7,ak:'heute',fr:1}];
P.view({id:'regeln',fn:'regeln',name:'Rules',html(){
 const l=regeln(),L=Object.entries(rec('o/rl')||{}).map(([k,v])=>{const i=k.indexOf('~');return{r:l.find(r=>r.id===k.slice(0,i)),x:it(k.slice(i+1)),d:String(v).slice(0,10)}}).filter(z=>z.r&&z.x).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,15),v=VORL.filter((z,i)=>kann(z.ak)&&!l.some(r=>r.t===z.t||r.t===VORLDE[i])),w=warteliste();
 return h`<div class="kopf"><h2>Rules</h2><button type="button" class="b pri" data-act="dt.reneu"${P.dis()}>New rule</button><p class="mut">A rule runs as part of the same step that triggers it. “Undo” reverts both. Rules do not trigger other rules.</p></div>
 ${l.length?l.map(r=>h`<div class="dt-re${r.aus?' aus':''}"><label class="ck"><input type="checkbox" data-chg="dt.rean" value="${r.id}" data-k="re${r.id}"${r.aus?'':h` checked`} aria-label="${r.t} active"></label><div><button type="button" class="ti" data-act="dt.reed" data-id="${r.id}">${r.t}</button><p class="mut">${satz(r)}${kann(r.ak)?'':' Paused because the feature it needs is off.'}${ZEIT.has(r.au)?r.fr?' Asks first.':' Runs on its own.':''}</p></div>${w.some(z=>z.r.id===r.id&&r.fr)?h`<button type="button" class="b klein" data-act="dt.rewart" data-id="${r.id}">View ${mehrzahl(w.find(z=>z.r.id===r.id).l.length,'step','steps')}</button>`:''}</div>`):P.empty('No rule yet. Use an example below or create your own.')}
 ${v.length?h`<h3 class="mt">Examples to use</h3>${v.map(z=>h`<div class="dt-re"><div><b>${z.t}</b><p class="mut">${satz(z)}</p></div><button type="button" class="b klein" data-act="dt.revor" data-w="${VORL.indexOf(z)}"${P.dis()}>Use</button></div>`)}`:''}
 ${L.length?h`<h3 class="mt">Recently run</h3><ul class="dt-li">${L.map(z=>h`<li><span class="due">${fDk(z.d)}</span> ${z.r.t}: ${z.x.t}</li>`)}</ul>`:''}`}});
chg('dt.rean',e=>P.put('re/'+e.value,{aus:e.checked?null:1},e.checked?'Rule turned on':'Rule turned off'));
act('dt.revor',b=>{const z=VORL[+b.dataset.w];if(z)save([['re/'+P.uid('re'),{...z,ord:Date.now()%1e9}]],`Rule “${z.t}” added`)});
/* Form: the fields follow the trigger and the action */
let rf=null;const RZ=()=>Object.fromEntries(P.mod.messen?P.mod.messen.liste().filter(m=>!m.au).map(m=>[m.id,m.t]):[]);
const rfFelder=()=>{const w=rf.w,aks=Object.fromEntries(Object.entries(AK).filter(([k])=>passtAk(w.au,k)&&(kann(k)||k===w.ak)));if(!Object.hasOwn(aks,w.ak))w.ak=Object.keys(aks)[0];
 return[{id:'t',name:'Name of the rule',type:'text',max:80,pflicht:true,wide:true,ph:'For example: Start the next step'},{id:'au',name:'When',type:'wahl',options:AU,pflicht:true,wide:true},
 ...(w.au==='status'?[{id:'st',name:'New status',type:'wahl',options:ST,leer:'Any status'}]:[]),...(ZEIT.has(w.au)?[{id:'n',name:w.au==='spaet'?'Overdue for how many days':'How many days before',type:'num',min:w.au==='spaet'?1:0,max:365,step:1}]:[]),
 {id:'b',name:'Only in the area',type:'wahl',options:AREA,leer:'All areas'},{id:'g',name:'Only in this goal',type:'wahl',options:Object.fromEntries(kids('').flatMap(g=>[g,...kids(g.id).filter(k=>kids(k.id).length)]).map(x=>[x.id,(x.p?'\u2003':'')+x.t])),leer:'All goals'},...(Object.hasOwn(FELD,'tg')?[{id:'tg',name:'Only with the tag',type:'text',max:30}]:[]),{id:'w',name:'Only with this word in the title',type:'text',max:60},
 {id:'ak',name:'Then',type:'wahl',options:aks,pflicht:true,wide:true},...(w.ak==='status'?[{id:'as',name:'Status',type:'wahl',options:ST,pflicht:true}]:[]),...(w.ak==='tag'?[{id:'at',name:'Tag',type:'text',max:30,pflicht:true}]:[]),...(w.ak==='folge'?[{id:'at',name:'Title of the new step',type:'text',max:160,wide:true,pflicht:true,help:'{title} stands for the entry that triggers the rule.'}]:[]),...(w.ak==='mess'?[{id:'am',name:'Metric',type:'wahl',options:RZ(),pflicht:true}]:[]),
 ...(['schieb','termin','folge','mess'].includes(w.ak)?[{id:'an',name:{schieb:'By how many days (minus moves it earlier)',termin:'In how many days',folge:'Due in days',mess:'Increase by'}[w.ak],type:'num',neg:w.ak==='schieb',min:w.ak==='schieb'?-365:0,max:365,step:1}]:[]),...(ZEIT.has(w.au)?[{id:'fr',name:'Ask first',type:'bool',help:'Otherwise the rule runs on its own as soon as a step matches.'}]:[])]};
const rfHtml=()=>{const f=rfFelder();rf.f=f;return h`<form data-sub="dt.reok" class="gitter">${f.map(z=>P.input(z,rf.w[z.id],{attr:['au','ak'].includes(z.id)?h` data-chg="dt.reum"`:''}))}<p class="wide mut" aria-live="polite">${rf.w.t||rf.id?satz(rf.w):''}</p><p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button type="submit" class="b pri">Save</button><button type="button" class="b" data-act="blatt.zu">Cancel</button>${rf.id?h`<button type="button" class="b bad" data-act="dt.reweg">Delete</button>`:''}</div></form>`};
const rfLies=()=>Object.assign(rf.w,P.read($('form',rf.b.el),rf.f));
const rfAuf=(id,w)=>{const r=rf={id,w:{au:'fertig',ak:'naechster',as:'laeuft',fr:1,...w}};r.b=sheet({title:id?'Edit rule':'New rule',html:rfHtml(),onClose:()=>{if(rf===r)rf=null}})};
act('dt.reneu',()=>rfAuf('',{}));act('dt.reed',b=>{const r=regeln().find(z=>z.id===b.dataset.id);if(r)rfAuf(r.id,{...r})});
chg('dt.reum',()=>{rfLies();rf.b.set(rfHtml())});
act('dt.reweg',()=>{const i=rf.id;rf.b.close();save([['re/'+i,null]],'Rule deleted')});
sub('dt.reok',()=>{rfLies();const w=rf.w,leer=rf.f.find(f=>f.pflicht&&!w[f.id]);const m=leer?`Please fill in “${leer.name}”.`:w.ak==='schieb'&&!w.an?'Please fill in the number of days.':'';if(m){$('[data-fehler]',rf.b.el).textContent=m;return}
 const o={ord:w.ord||Date.now()%1e9,...(w.aus?{aus:1}:{})};for(const f of rf.f)if(w[f.id])o[f.id]=w[f.id];const id=rf.id||P.uid('re'),alt=!!rf.id;rf.b.close();save([['re/'+id,o]],alt?'Rule changed':'Rule saved')});

/* ==================== View: everything in one place ==================== */
P.view({id:'daten',name:'Data and exchange',html(){
 const t=(id,name,text,inhalt)=>on(id)?h`<section class="tafel dt-ka"><h3>${name}</h3><p class="mut">${text}</p>${inhalt}</section>`:'',kn=(a,n,pri)=>h`<button type="button" class="b klein${pri?' pri':''}" data-act="${a}">${n}</button>`,ck=on('datencheck')?pruefe():[],wi=ck.filter(z=>z.schwer).length;
 const l=[t('fassungen','Earlier versions','Compare versions and bring back what was lost or changed since then.',h`<div class="row">${kn('dt.fassungen','View versions')}</div>`),
 t('obsidian','Obsidian',ordner?`Connected to the folder “${ordner.name}”${S.dtOb?`, last synced on ${zeitText(new Date(S.dtOb))}`:''}. The planner writes only to its own section of the notes in its subfolder.`:ORD?`Connect the folder of your vault. After that, one ${P.grob?'button':'click'} brings back your check marks and rewrites the notes.`:'Download your notes and put them into your vault. Only Chrome and Edge on a computer can write directly to the folder.',
  h`<div class="row">${ORD?ordner?h`${kn('dt.obsync','Sync',true)}${kn('dt.obweg','Disconnect folder')}`:kn('dt.obordner','Connect folder'):''}${kn('dt.obdl','Download notes')}${kn('dt.oblies','Import from notes')}${kn('dt.obtext','Copy as text')}</div>`),
 t('kalenderdatei','Calendar','A snapshot of your dates. Download it again after larger changes, ideally into a separate calendar that you empty first.',h`<div class="row">${kn('dt.ics','Download calendar file')}</div>`),
 t('erinnerung','Reminders',darf()?`Notifications are allowed on this device. They arrive ${Programm.kann?.('planen')&&on('melder')?'even when Kairos is closed':'while the planner is open'}.`:'Allow notifications so that reminders can reach you.',h`<div class="row">${kn('dt.erlaub',darf()?'Show a test':'Allow notifications')}</div>`),
 t('bericht','Report','Status, completed steps and next steps, to print or as a PDF.',h`<div class="row">${kn('dt.bericht','View report')}</div>`),
 t('messdaten','Metric values','Daily values and tracked times for Excel.',h`<div class="row">${kn('dt.messcsv','Download CSV file')}</div>`),
 t('statusbild','Progress picture','Your progress as a picture, without the names of your goals if you like.',h`<div class="row">${kn('dt.bild','View picture')}</div>`),
 t('datencheck','Data check',ck.length?`${mehrzahl(ck.length,'note','notes')} about your data${wi?'':', nothing important'}.`:'Everything is fine.',h`<div class="row">${kn('dt.check','View check')}</div>`),
 t('regeln','Rules',regeln().length?`${mehrzahl(regeln().filter(r=>!r.aus).length,'rule is','rules are')} active.`:'No rule created yet.',h`<div class="row"><button type="button" class="b klein" data-v="regeln">Open rules</button></div>`)].filter(z=>String(z));
 return h`<div class="kopf"><h2>Data and exchange</h2><div class="row">${kn('dt.speicher','Storage and backup')}</div></div>${l.length?h`<div class="karten">${l}</div>`:P.empty('All features in this group are turned off.',h`<button type="button" class="b" data-v="funktionen">Open features</button>`)}`}});
P.slot('speicher','',()=>['fassungen','obsidian','kalenderdatei','erinnerung','bericht','messdaten','statusbild','datencheck'].some(on)?h`<p>Earlier versions, Obsidian, calendar, report and data check.</p><button type="button" class="b" data-act="dt.auf">Open data and exchange</button>`:'');
act('dt.auf',b=>{b.closest('dialog')?.close();P.go('daten')});
const klick=a=>()=>{const b=document.createElement('button');b.dataset.act=a;document.body.append(b);b.click();b.remove()};
for(const[f,name,a]of[['fassungen','View earlier versions','dt.fassungen'],['obsidian','Download notes for Obsidian','dt.obdl'],['kalenderdatei','Download calendar file','dt.ics'],['bericht','Print report','dt.bericht'],['messdaten','Download metrics as CSV','dt.messcsv'],['statusbild','View progress picture','dt.bild'],['datencheck','Check data','dt.check']])P.cmd({fn:f,name,run:klick(a)});
P.mod.daten={vergleich,notizen,ganz,lies,zip,pruefe,messTab,satz,regeln,warteliste,erinnern,bericht:()=>String(bericht())};
}
