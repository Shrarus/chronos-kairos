'use strict';
/* Core: tools, data model, feature registry and connection points for the modules in js/mod-*.js */
const P=(()=>{
/* ==================== Tools ==================== */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Safe templates: h`<b>${text}</b>` escapes every value. Only results of h and lists of them pass through unchanged.
   HTML enters the page only through P.set, and that accepts nothing but results of h. */
class Html{constructor(s){this.s=s}toString(){return this.s}}
const teil=v=>v==null||v===false||v===true?'':v instanceof Html?v.s:Array.isArray(v)?v.map(teil).join(''):esc(v);
/* In attributes such as aria-pressed="${an}" booleans are written out, everywhere else they are dropped (h`${an&&h`...`}`) */
const h=(t,...v)=>new Html(t.reduce((a,s,i)=>{const w=v[i-1];return a+(typeof w==='boolean'&&/=["']$/.test(t[i-1])?String(w):teil(w))+s}));
const join=(l,sep)=>new Html(l.filter(x=>teil(x)!=='').map(teil).join(teil(sep)));
const tt=window.trustedTypes?.createPolicy?.('planer',{createHTML:s=>s,createScriptURL:s=>{if(s==='sw.js')return s;throw TypeError('Unknown script')}});
const set=(el,html)=>{const s=teil(html instanceof Html||Array.isArray(html)?html:String(html??''));el.innerHTML=tt?tt.createHTML(s):s;return el};
/* Links from data: only web, mail and Obsidian */
const okUrl=u=>/^(https?:\/\/|mailto:|obsidian:\/\/)[^\s"'<>]+$/i.test(u||'')?u:'';
const link=(u,t)=>okUrl(u)?h`<a class="lnk" href="${u}" target="_blank" rel="noopener noreferrer">${t||u}</a>`:h``;

/* Numbers */
/* Typed numbers: 2.5 and 2,5 are the same, 1,234 is one thousand two hundred and thirty-four. With both signs the last one is the decimal point. */
const num=v=>{let t=String(v??'').replace(/[\s€]/g,'');
 if(typeof v==='string'){const z=/^[\d.,]*\d/.exec(t)?.[0]||'',r=t.slice(z.length),k=z.lastIndexOf(','),p=z.lastIndexOf('.');
  t=(k>=0&&p>=0?k>p?z.replace(/\./g,'').replace(',','.'):z.replace(/,/g,''):/^[1-9]\d{0,2}(,\d{3})+$/.test(z)?z.replace(/,/g,''):/^\d{1,3}(\.\d{3}){2,}$/.test(z)?z.replace(/\./g,''):z.replace(',','.'))+r}
 const x=parseFloat(t);return isFinite(x)&&x>0?x:0};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sum=(l,f=x=>x)=>l.reduce((a,x)=>a+(+f(x)||0),0);
const fN=(n,s=1)=>(Math.round(n*10**s)/10**s).toLocaleString('en-US',{maximumFractionDigits:s});
/* Non-breaking spaces: number and unit always stay on the same line */
const fP=n=>Math.round(n)+'%',fE=n=>(n=Math.round(n),(n<0?'-':'')+'€'+Math.abs(n).toLocaleString('en-US'));
const fMin=m=>{m=Math.round(m);return m<60?m+'\u00a0min':Math.floor(m/60)+':'+p2(m%60)+'\u00a0h'};
/* Two durations compared, always in the same unit: “15 of 30 min” or “1:15 of 0:30 h” */
const fMin2=(a,b)=>{a=Math.round(a);b=Math.round(b);const f=m=>Math.floor(m/60)+':'+p2(m%60);return a<60&&b<60?`${a} of ${b}\u00a0min`:`${f(a)} of ${f(b)}\u00a0h`};
const pl=(n,ein,mehr)=>fN(n)+' '+(n===1?ein:mehr);

/* Days as text YYYY-MM-DD in local time */
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],WT=['Mo','Tu','We','Th','Fr','Sa','Su'],WTL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const p2=n=>String(n).padStart(2,'0'),dim=(y,m)=>new Date(y,m,0).getDate();
const iso=d=>{const y=d.getFullYear();return y>9999||isNaN(y)?'9999-12-31':String(y).padStart(4,'0')+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())},today=()=>iso(new Date());
const okD=v=>/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v||'')&&+v.slice(8)<=dim(+v.slice(0,4),+v.slice(5,7))?v:'';
const D=v=>new Date(v+'T12:00');
const addD=(v,n)=>{if(!okD(v))return v;const d=D(v);d.setDate(d.getDate()+n);return iso(d)};
const addM=(v,n)=>{if(!okD(v))return v;let[y,m,d]=v.split('-').map(Number);const end=d===dim(y,m);const t=y*12+m-1+n;y=Math.floor(t/12);m=t%12+1;if(!(y>=0&&y<1e4))return y<0?'0001-01-01':'9999-12-31';return String(y).padStart(4,'0')+'-'+p2(m)+'-'+p2(end?dim(y,m):Math.min(d,dim(y,m)))};
const diffD=(a,b)=>Math.round((D(b)-D(a))/864e5);
const wtag=v=>(D(v).getDay()+6)%7,montag=v=>addD(v,-wtag(v));
const kw=v=>{const d=D(addD(montag(v),3)),j=d.getFullYear();return j+'-W'+p2(1+Math.floor(diffD(j+'-01-01',iso(d))/7))};
const fD=v=>okD(v)?fDk(v)+' '+v.slice(0,4):'',fDk=v=>okD(v)?+v.slice(8)+' '+MON[+v.slice(5,7)-1].slice(0,3):'';
const fDw=v=>okD(v)?WTL[wtag(v)].slice(0,3)+' '+fDk(v):'',fMon=v=>MON[+v.slice(5,7)-1]+' '+v.slice(0,4);
/* Period around a day: d day, w week from Monday, m month, j year */
const zr=(per,v)=>{const von=per==='w'?montag(v):per==='m'?v.slice(0,8)+'01':per==='j'?v.slice(0,5)+'01-01':v;
 const bis=per==='w'?addD(von,6):per==='m'?v.slice(0,8)+p2(dim(+v.slice(0,4),+v.slice(5,7))):per==='j'?v.slice(0,5)+'12-31':v;return{von,bis,tage:diffD(von,bis)+1,um:diffD(von,v)+1}};
/* For files that other programs read (Obsidian, calendar): an id there is only letters, digits, - and _, whatever a loaded file claims */
const idText=id=>String(id).replace(/[^A-Za-z0-9_-]/g,'-');
const uid=(a='e')=>a+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ==================== State of this device ==================== */
const S={v:'',q:'',a:'',y:'',p:false,lv:'1',so:'plan',open:{},auf:{},sp:[],fn:{},gr:{}};
/* On other people’s devices (without “stay signed in”) nothing of this remains after closing either */
try{const s=JSON.parse(sessionStorage.getItem('kairos2-ui')||localStorage.getItem('kairos2-ui')||'{}');for(const k in s)if(s[k]!=null&&k!=='__proto__')S[k]=s[k]}catch(_){}
const keep=()=>{if(Store.inProbe)return;try{(Store.cred&&!Store.cred.keep?sessionStorage:localStorage).setItem('kairos2-ui',JSON.stringify(S))}catch(_){}};

/* ==================== Data ==================== */
const AREA={beruf:'Career',studium:'Degrees',sicht:'Visibility',geld:'Money',projekt:'My projects',leben:'Life'};
/* The same areas as a list, in the order they are shown in. Both are live: whoever keeps a reference sees areas that are added later. Look.f.bereich has the same order. */
const BEREICHE=Object.keys(AREA);
/* The six the planner comes with and everything the person made of it. Records ar/<id>: t name, f color c1 to c16, z symbol 'set:index', o order, m pattern, weg:1 for one of the six that was removed.
   Without such records everything is as it was before they existed. js/areas.js draws and edits them, here is only what the data needs. */
const ERSTE={...AREA},MAXB=12,NAMB=24;
/* An id of an area: one of the six or an own one from P.uid('b'). A goal keeps it even if its area is not known (yet): it may come later from another device. */
const okB=v=>typeof v==='string'&&(Object.hasOwn(ERSTE,v)||/^b-[a-z0-9]{6,24}$/.test(v));
const nameB=v=>[...String(v??'').replace(/[\p{C}<>]/gu,' ').replace(/\s+/g,' ').trim()].slice(0,NAMB).join('').trim();
/* A goal without an area or with an unknown one is shown under Life, or under the last area if Life was removed */
const auffang=()=>Object.hasOwn(AREA,'leben')?'leben':BEREICHE[BEREICHE.length-1];
let zuviel=[],bzStand='';
/* Fills AREA and BEREICHE again, in place. Runs with every change of the data; the modules hear of it only when something about the areas is different. */
function bereiche(){
 const l=[],R=recs('ar/');let i=0;for(const id in ERSTE){i++;const r=rec('ar/'+id);if(!r?.weg)l.push({id,t:nameB(r?.t)||ERSTE[id],o:isFinite(r?.o)&&r?.o!=null?+r.o:i*10})}
 for(const r of R)if(!Object.hasOwn(ERSTE,r.id)&&okB(r.id)&&!r.weg)l.push({id:r.id,t:nameB(r.t)||'Unnamed',o:isFinite(r.o)&&r.o!=null?+r.o:1e4});
 /* Two devices can remove one half each */
 if(!l.length)l.push({id:'leben',t:nameB(rec('ar/leben')?.t)||ERSTE.leben,o:0});
 l.sort((a,b)=>a.o-b.o||(a.id<b.id?-1:1));zuviel=l.splice(MAXB);
 const neu=JSON.stringify([l,R.map(r=>[r.id,r.f,r.z,r.m]).sort(),rec('o/ar')]);if(neu===bzStand)return false;bzStand=neu;
 for(const k in AREA)delete AREA[k];BEREICHE.length=0;for(const x of l){AREA[x.id]=x.t;BEREICHE.push(x.id)}return true}
const ST={offen:'Open',laeuft:'In progress',fertig:'Done',geparkt:'Parked'};
/* Years for selection and timeline: from the first date, today at the latest, to the last one, at least four years ahead.
   Anything more than ten years back or fifteen ahead does not count, otherwise a typo such as 2087 would stretch every view.
   P.spanne() returns [first day, last day] of it, P.spanne('2028') one year. */
const YRS=[];let yAb='',yTag='';
function jahre(){
 const T=yTag=today(),j=+T.slice(0,4);let a=T,b=j+4;
 for(const x of Object.values(IT))for(const d of[x.s,x.e,x.d])if(d){const n=+d.slice(0,4);if(n<j-10||n>j+15)continue;if(d<a)a=d;if(n>b)b=n}
 yAb=a.slice(0,8)+'01';YRS.length=0;for(let y=+a.slice(0,4);y<=b;y++)YRS.push(String(y))}
const spanne=y=>{if(yTag!==today())jahre();return y?[y+'-01-01',y+'-12-31']:[yAb,YRS[YRS.length-1]+'-12-31']};
let IT={},X={},K={},cap=10,rw=false,loaded=false,rev=0,undo=[],redo=[];
const memo={prog:new Map(),on:new Map()};

/* Extra fields on entries. They are kept even when their feature is off. 0 and empty count as not set. */
const FELD={};
const REIN={
 num:(v,f)=>{v=+v;return isFinite(v)&&v?clamp(v,f.min??0,f.max??1e6):0},
 text:(v,f)=>String(v).slice(0,f.max||500),area:(v,f)=>String(v).slice(0,f.max||5000),
 url:v=>okUrl(String(v).trim().slice(0,1000)),date:v=>okD(String(v)),time:v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:'',
 bool:v=>v?1:0,wahl:(v,f)=>Object.hasOwn(typeof f.options==='function'?f.options():f.options,v)?String(v):'',
 ids:v=>[...new Set(String(v).split(/\s+/).filter(i=>/^[A-Za-z0-9_-]{1,80}$/.test(i)))].join(' '),
 tags:v=>[...new Set(String(v).toLowerCase().split(/[\s,#]+/).filter(Boolean).map(t=>t.slice(0,30)))].slice(0,20).join(' ')};
REIN.range=REIN.num;
const field=f=>{FELD[f.id]={type:'text',sec:'More',...f}};
const rein=(f,v)=>v==null||v===''?'':REIN[f.type](v,f);
const BASIS=new Set(['id','p','t','b','s','e','e0','st','h','c','n','q','ord','d','u']);
const norm=(id,d)=>{
 const o={id,p:String(d.p||''),t:String(d.t||'Untitled'),b:okB(d.b)?d.b:'',s:okD(d.s),e:okD(d.e),e0:okD(d.e0),st:Object.hasOwn(ST,d.st)?d.st:'offen',h:Math.min(num(d.h),1e5),c:Math.min(num(d.c),1e9),n:String(d.n||''),q:String(d.q||''),ord:+d.ord||0,d:okD(d.d),u:+d.u||0};
 for(const k in d)if(!BASIS.has(k)&&/^[a-z]\w{0,24}$/i.test(k)){const v=Object.hasOwn(FELD,k)?rein(FELD[k],d[k]):['string','number','boolean'].includes(typeof d[k])?d[k]:'';if(v)o[k]=v}
 return o};
/* Records in x: flat, only text, number or boolean */
const flach=d=>{const o={};for(const k in d)if(k!=='__proto__'&&['string','number','boolean'].includes(typeof d[k])&&d[k]!=='')o[k]=d[k];return Object.keys(o).length?o:null};
function index(){
 const neu=bereiche();
 K=Object.create(null);for(const x of Object.values(IT)){const p=x.p&&Object.hasOwn(IT,x.p)?x.p:'';(K[p]=K[p]||[]).push(x)}
 for(const k in K)K[k].sort((a,b)=>k===''?a.ord-b.ord:(a.e||'9999').localeCompare(b.e||'9999')||a.ord-b.ord);
 rev++;memo.prog.clear();memo.on.clear();jahre();if(neu)emit('bereiche')}
function take(d){
 const n={},x={};for(const id in d.items)n[id]=norm(id,d.items[id]);for(const k in d.x||{}){const r=flach(d.x[k]);if(r)x[k]=r}
 /* A loop (A belongs to B, B to A) can only come from foreign or merged data. It is cut open, otherwise the entries would be invisible.
    The same goes for endless chains: after nine levels a new goal begins, otherwise they would stall every view. */
 const tief=new Map(),ueber=y=>y.p&&Object.hasOwn(n,y.p)?n[y.p]:null;
 for(const id in n){let weg,y;do{weg=new Set();for(y=n[id];y&&!tief.has(y.id)&&!weg.has(y);y=ueber(y))weg.add(y);if(weg.has(y))y.p=''}while(weg.has(y));
  let t=y?tief.get(y.id):0;for(const z of[...weg].reverse()){if(++t>9){z.p='';t=1}tief.set(z.id,t)}}
 IT=n;X=x;cap=Math.min(num(d.cap)||10,168);loaded=true;index()}

/* Expensive calculations: P.memo('schluessel',()=>...) is valid until data, switches or the day change */
let ms=new Map(),msr=-1,mst='';const memoF=(k,f)=>{const t=today();if(msr!==rev||mst!==t){ms=new Map();msr=rev;mst=t}if(!ms.has(k))ms.set(k,f());return ms.get(k)};
const it=id=>Object.hasOwn(IT,id)?IT[id]:null,kids=id=>K[id]||[],par=x=>x.p?it(x.p):null;
const anc=x=>{const r=[];let y=par(x);while(y&&r.length<9){r.push(y);y=par(y)}return r};
const dep=x=>Math.min(2,anc(x).length),root=x=>anc(x).pop()||x,area=x=>{const b=root(x).b;return Object.hasOwn(AREA,b)?b:auffang()};
const desc=x=>kids(x.id).flatMap(k=>[k,...desc(k)]);
const leaves=x=>kids(x.id).length?kids(x.id).flatMap(k=>k.st==='geparkt'?[]:leaves(k)):[x];
const isLeaf=x=>!!x.p&&!kids(x.id).length;
/* Progress: n steps, d done, pc percent. Weights count only while the feature is on. */
const prog=x=>{
 let r=memo.prog.get(x.id);if(r)return r;let n=0,d=0,w=0,wd=0;
 const geh=(y,f)=>{for(const k of kids(y.id)){if(k.st==='geparkt')continue;const g=f*(+s.gewicht(k)||1);if(kids(k.id).length)geh(k,g);else{n++;w+=g;if(k.st==='fertig'){d++;wd+=g}}}};
 geh(x,1);r={n,d,pc:w?wd/w*100:0};memo.prog.set(x.id,r);return r};
const parked=x=>x.st==='geparkt'||anc(x).some(a=>a.st==='geparkt');
const done=x=>{if(x.st==='fertig')return true;const p=prog(x);return p.n>0&&p.n===p.d};
const eff=x=>parked(x)?'geparkt':done(x)?'fertig':x.st==='laeuft'||prog(x).d?'laeuft':'offen';
const late=x=>!!x.e&&x.e<today()&&!done(x)&&!parked(x);
const items=()=>Object.values(IT);
const steps=()=>items().filter(x=>isLeaf(x)&&!parked(x)),open=()=>steps().filter(x=>x.st!=='fertig');
const rest=x=>sum(leaves(x).filter(k=>k.st!=='fertig'&&!parked(k)),k=>k.h);

/* Records: P.rec('m/abc'), P.recs('m/') */
const rec=k=>Object.hasOwn(X,k)?X[k]:null;
const recs=pre=>{const r=[];for(const k in X)if(k.startsWith(pre))r.push({...X[k],key:k,id:k.slice(pre.length)});return r};

/* ==================== Saving and undo ==================== */
/* ops: [[key, record or null]]. Keys without a slash are entries, keys with a slash are records.
   o.quiet: no message. o.raw: backup or undo, derive nothing. o.zeit: entries keep the time of their last change. */
const alt=k=>k.includes('/')?rec(k):it(k),stand=l=>l.map(([k])=>[k,alt(k)]);
function save(ops,label='',o={}){
 if(!rw||!ops.length)return false;
 ops=ops.map(([k,n])=>[k,n?{...n}:null]);
 if(!o.raw){
  for(const[k,n]of ops)if(n&&!k.includes('/')){const v=it(k);
   if(v&&(n.e||'')!==v.e){n.e0=v.e0||v.e;if(n.e0===n.e)n.e0=''}
   if(n.st!=='fertig')n.d='';else if(!n.d&&(!v||v.st!=='fertig'))n.d=today()}
  for(const f of hooks('ops')){const mehr=f(ops,{label});if(Array.isArray(mehr))ops.push(...mehr)}}
 const back=stand(ops);
 for(const[k,n]of ops){
  if(k.includes('/')){const r=n&&flach(n);if(r)X[k]=r;else delete X[k]}
  else if(n)IT[k]={...norm(k,n),u:o.zeit&&+n.u||Date.now()};else delete IT[k]}
 if(!o.undo){undo.push({back,nach:new Map(stand(ops)),label});if(undo.length>80)undo.shift();redo=[]}
 index();Store.put([...new Set(ops.map(([k])=>k))].map(k=>{const x=alt(k);if(!x||k.includes('/'))return[k,x];const{id:_,...d}=x;return[k,d]}));
 later();if(label&&!o.quiet)toast(label,!o.undo);emit('saved',ops);return true}
function patch(id,p,label,o){const v=it(id);if(!v)return false;const n=norm(id,{...v,...p});if(JSON.stringify(n)===JSON.stringify(v))return false;return save([[id,n]],label,o)}
function put(key,p,label,o){return save([[key,p&&{...(rec(key)||{}),...p}]],label,o)}
/* Only what the step changed goes back (nach: the state right after it). What another device has changed on the same entries in the meantime stays.
   mod-today.js takes care of time accounts and the running timer. */
const zurueck=u=>u.back.map(([k,v])=>{
 const j=alt(k),n=u.nach.get(k);if(!v||!j||/^(t\/|o\/lz$|o\/lauf$)/.test(k))return[k,v];if(!n)return[k,j];
 const o={...j};for(const f of new Set([...Object.keys(v),...Object.keys(n)]))if(v[f]!==n[f]){if(v[f]===undefined)delete o[f];else o[f]=v[f]}
 return[k,o]});
function doUndo(){const u=undo.pop();if(!u)return;const vor=stand(u.back);save(zurueck(u),'Undone'+(u.label?': '+u.label:''),{undo:true,raw:true});redo.push({back:vor,nach:new Map(stand(vor)),label:u.label})}
function doRedo(){const u=redo.pop();if(!u)return;const vor=stand(u.back);const r=redo;save(zurueck(u),'Redone'+(u.label?': '+u.label:''),{undo:true,raw:true});redo=r;undo.push({back:vor,nach:new Map(stand(vor)),label:u.label})}
const nextOrd=()=>Math.max(0,...items().map(x=>x.ord))+10;
/* New entry as an operation: P.save([P.neu({t:'Title',p:ziel})],'Created') */
const neu=(d,i=0)=>{const id=d.id||uid();return[id,norm(id,{q:'eigen',ord:nextOrd()+i*10,...d,id:undefined})]};
function setCap(v){cap=Math.min(num(v)||10,168);Store.cap(cap);index();later()}

/* ==================== Features, on and off ==================== */
const GR={},FN={},HOOK={},STD={},IMPL={},s={};
const group=(id,name,text)=>{GR[id]={id,name,text}};
/* f: {id, gr, name, text, from, std, lean, needs:[ids], opts:[{id,name,type,std,min,max,step,options,text}], local, view, setup} */
const fn=f=>{FN[f.id]={std:false,needs:[],opts:[],...f}};
const swi=f=>{const v=f.local?S.fn[f.id]:rec('o/fn')?.[f.id];return v===undefined?!!f.std:!!v};
const on=id=>{let r=memo.on.get(id);if(r===undefined){const f=FN[id];memo.on.set(id,false);r=!!f&&swi(f)&&f.needs.every(on);memo.on.set(id,r)}return r};
const opt=k=>{const[i,o]=k.split('.'),f=FN[i],d=f?.opts.find(z=>z.id===o);if(!d)return undefined;const v=f.local?S.fn[k]:rec('o/fn')?.[k];if(v===undefined)return d.std;
 if(d.type==='bool')return!!v;if(d.type==='wahl')return Object.hasOwn(d.options,v)?v:d.std;if(d.type==='num'||d.type==='range')return isFinite(+v)?clamp(+v,d.min??0,d.max??1e6):d.std;return String(v)};
/* Sets several switches or values together: {'streaks':true,'streaks.joker':2} */
function setFn(w,label=''){
 const r={...(rec('o/fn')||{})};let l=false,g=false;
 for(const[k,v]of Object.entries(w)){const i=k.split('.')[0],z=typeof v==='boolean'?+v:v;if(!FN[i])continue;if(FN[i].local){S.fn[k]=z;l=true}else{r[k]=z;g=true}}
 if(l){keep();memo.on.clear();later()}if(g)save([['o/fn',r]],label);else if(l&&label)toast(label);emit('fn')}

/* Connection points. An error in one feature never stops the whole planner. */
const schutz=(id,f)=>(...a)=>{try{return f(...a)}catch(e){console.error('Feature '+id+':',e);return undefined}};
const hook=(name,id,f)=>{(HOOK[name]=HOOK[name]||[]).push({fn:id,f:schutz(id,f)})};
const hooks=name=>(HOOK[name]||[]).filter(z=>!z.fn||on(z.fn)).map(z=>z.f);
const emit=(name,...a)=>{for(const f of hooks(name))f(...a)};
/* Services between modules: the default is here, the better answer comes from the module while its feature is on */
const service=(name,std)=>{STD[name]=std;s[name]=(...a)=>{const i=IMPL[name];if(i&&on(i.fn)){const r=i.f(...a);if(r!==undefined)return r}return STD[name](...a)}};
const provide=(name,id,f)=>{IMPL[name]={fn:id,f:schutz(id,f)}};
service('naechste',()=>{const T=today(),l=open().filter(x=>x.e).map(x=>[x,diffD(T,x.e)+s.vorzug(x)]);return l.sort(([a,p],[b,q])=>p-q||a.ord-b.ord).map(z=>z[0])});service('naechsteName',()=>'Up next');
/* Search: q is lower case and has no space at either end */
service('treffer',(x,q)=>(x.t+' '+x.n+(x.tg?' #'+x.tg.split(' ').join(' #'):'')).toLowerCase().includes(q));
service('gewicht',()=>1);
service('wert',x=>{if(!x.e)return 10;const t=diffD(today(),x.e);return t<=0?100:Math.round(100*Math.exp(-t/90))});
service('blockiert',()=>[]);service('puffer',()=>null);service('minuten',()=>0);service('faktor',()=>1);
/* Priorities from the Mission Board: the missions in order and how many days of deadline one place is worth (0: strictly from top to bottom). null: nobody has set any, then only deadlines count.
   vorzug tells for one step by how many days its deadline counts as later because of the place of its mission. */
service('reihe',()=>null);service('vorzug',x=>{const r=s.reihe();if(!r)return 0;const m=memoF('platz',()=>new Map(r.ids.map((g,i)=>[g,i])));return(m.get(root(x).id)??r.ids.length)*(r.tage||30)});
{const w0=s.wert;s.wert=x=>{const w=w0(x),d=w>0?s.vorzug(x):0;return d?Math.max(1,Math.round(w*Math.exp(-d/90)*10)/10):w}}
service('stundenAm',()=>cap/7);service('messTage',()=>null);service('messListe',()=>[]);

const VIEW={},NAV={};
const nav=(id,name)=>{NAV[id]={id,name,v:[]}};
const view=v=>{VIEW[v.id]=v;if(v.gr)NAV[v.gr].v.push(v.id)};
const views=g=>NAV[g].v.filter(i=>!VIEW[i].fn||on(VIEW[i].fn));
const badge=(id,f)=>hook('badge',id,f),slot=(name,id,f)=>hook('slot:'+name,id,f);
const slots=(name,...a)=>hooks('slot:'+name).map(f=>f(...a));
const CMD=[],KEY=[],HINT=[],FILTER=[],COL=[];
const cmd=c=>CMD.push({...c,run:schutz(c.fn,c.run)}),key=(k,id,name,run)=>KEY.push({k,fn:id,name,run:schutz(id,run)});
const hint=z=>HINT.push({...z,run:schutz(z.fn,z.run)}),filter=f=>FILTER.push({...f,test:schutz(f.fn,f.test),html:f.html&&schutz(f.fn,f.html)}),column=c=>COL.push({...c,html:schutz(c.fn,c.html),sort:schutz(c.fn,c.sort||(()=>0))});
const aktiv=l=>l.filter(z=>!z.fn||on(z.fn));
/* Action on an entry: {fn,id,name|name(x),test(x),run(x)}. Appears in the entry, in the context menu and in the command search. */
const AKT=[],aktion=a=>AKT.push({...a,run:schutz(a.fn,a.run),test:a.test?schutz(a.fn,a.test):()=>true});
const aktionen=x=>aktiv(AKT).filter(a=>a.test(x)).map(a=>({...a,name:typeof a.name==='function'?a.name(x):a.name}));

/* ==================== Events ==================== */
const TUN={click:{},change:{},input:{},submit:{}};
for(const[typ,attr]of[['click','act'],['change','chg'],['input','inp'],['submit','sub']])document.addEventListener(typ,e=>{
 const b=e.target.closest?.('[data-'+attr+']');if(!b||b.disabled)return;const f=TUN[typ][b.dataset[attr]];if(typ==='submit')e.preventDefault();if(f)schutz(b.dataset[attr],f)(b,e)});
const act=(n,f)=>{TUN.click[n]=f},chg=(n,f)=>{TUN.change[n]=f},inp=(n,f)=>{TUN.input[n]=f},sub=(n,f)=>{TUN.submit[n]=f};
/* What is unfolded stays unfolded: h`<details data-auf="schluessel"${P.auf('schluessel')}>` */
const auf=(k,std)=>(S.auf[k]??std)?h` open`:'';
document.addEventListener('toggle',e=>{const k=e.target.dataset?.auf;if(k&&S.auf[k]!==e.target.open){S.auf[k]=e.target.open;keep()}},true);

/* app.js registers the drawing */
let q1=0,zeichne=()=>{};/* While something is being dragged, drawing waits: otherwise the dragged item would vanish when something finishes in the background */
let spaeter=false;const later=()=>{if(!q1)q1=setTimeout(()=>{q1=0;if(zg){spaeter=true;return}zeichne()},0)};
const onDraw=f=>{zeichne=f};
/* New day: redraw daily values and deadlines */
let tag=today();const tagNeu=()=>{if(today()!==tag){tag=today();index();emit('tag');later()}};
setInterval(tagNeu,20000);document.addEventListener('visibilitychange',tagNeu);

/* ==================== Message, tip, sheet ==================== */
/* Above an open window only its own content is visible: the message moves into it, and out again when it closes */
document.addEventListener('close',e=>{const t=$('#toast',e.target);if(t)document.body.append(t)},true);
let ttm;function toast(t,u){const e=$('#toast'),wo=document.activeElement?.closest('dialog[open]')||$$('dialog[open]').pop()||document.body;if(e.parentElement!==wo)wo.append(e);e.firstElementChild.textContent=t;e.lastElementChild.hidden=!u;e.hidden=false;clearTimeout(ttm);ttm=setTimeout(()=>e.hidden=true,u?6000:4000)}
/* data-tip="text" shows a tip on hover and on focus. Separate lines with \n. */
/* P.grob: the finger is the main tool here. Then nothing floats next to it: no tip on focus, and a tap on a mark explains it at the lower edge (css/phone.css). */
const grob=matchMedia('(pointer:coarse)').matches;
let tipEl=null;const tip=()=>$('#tip');
const tipAt=(el,x,y)=>{const t=tip();if(!el||!el.dataset.tip){t.hidden=true;tipEl=null;return}tipEl=el;t.textContent=el.dataset.tip;t.classList.toggle('unten',grob);t.hidden=false;const host=el.closest('dialog')||document.body;if(t.parentElement!==host)host.append(t);const r=t.getBoundingClientRect();t.style.left=clamp(x+14,8,innerWidth-r.width-8)+'px';t.style.top=(y+18+r.height>innerHeight?Math.max(8,y-r.height-12):y+18)+'px'};
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;tipAt(e.target.closest?.('[data-tip]'),e.clientX,e.clientY)},{passive:true});
document.addEventListener('focusin',e=>{const el=e.target.closest?.('[data-tip]');if(el&&!grob&&el.matches(':focus-visible')){const r=el.getBoundingClientRect();tipAt(el,r.left,r.bottom-12)}else tipAt(null)});
document.addEventListener('focusout',()=>tipAt(null));let finger=false;document.addEventListener('pointerdown',e=>{finger=e.pointerType==='touch';if(!finger||tipEl&&!tipEl.contains(e.target))tipAt(null)});
/* On the phone: a tap shows the tip, except on buttons and links */
document.addEventListener('click',e=>{if(!finger)return;const el=e.target.closest?.('[data-tip]');if(el&&!e.target.closest('button,a,label,select,input'))tipAt(el,e.clientX,e.clientY)});
addEventListener('scroll',()=>{if(tipEl)tipAt(null)},{passive:true,capture:true});

/* Remember the focus: const zurueck=P.fokus(behaelter); redraw; zurueck() */
const fokus=w=>{const a=document.activeElement;if(!a||!w?.contains(a)||a===w)return()=>{};
 const sel=a.id?'#'+CSS.escape(a.id):a.tagName+[...a.attributes].filter(z=>(z.name.startsWith('data-')&&z.name!=='data-tip')||z.name==='name'||z.name==='value').map(z=>`[${z.name}="${CSS.escape(z.value)}"]`).join(''),i=$$(sel,w).indexOf(a);
 return()=>{if(!document.activeElement||document.activeElement===document.body||document.activeElement.matches('dialog'))$$(sel,w)[i]?.focus({preventScroll:true})}};
/* Sheet: window above the page. const b=P.sheet({title,html,wide}); b.set(html); b.close()
   If html is a function, the sheet redraws itself on every change of the data, except during input. */
const BL=new Set(),eingabe=w=>{const a=document.activeElement;return!!a&&w.contains(a)&&a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea')&&a.value!==a.defaultValue};
function sheet({title,html,wide=false,cls='',onClose}){
 const d=document.createElement('dialog');d.className='blatt '+(wide?'breit ':'')+cls;const id='bl-'+Math.random().toString(36).slice(2,8);d.setAttribute('aria-labelledby',id);
 set(d,h`<div class="bk"><h2 id="${id}">${title}</h2><button type="button" class="zu" data-act="blatt.zu" aria-label="Close"></button></div><div class="bi"></div>`);
 const i=$('.bi',d),a={el:d,set(x){const st=i.scrollTop,sc=$$('[data-scroll]',i).map(e=>[e.dataset.scroll,e.scrollLeft]),z=fokus(i);if(typeof x==='function')a.f=x;set(i,a.f&&typeof x==='function'?x():x);i.scrollTop=st;for(const[n,l]of sc){const e=$(`[data-scroll="${CSS.escape(n)}"]`,i);if(e)e.scrollLeft=l}z();return a},title(x){$('h2',d).textContent=x;return a},close(){d.close()},
  neu(){if(!a.f)return;if(eingabe(i)){document.activeElement.addEventListener('blur',()=>later(),{once:true});return}a.set(a.f)}};BL.add(a);
 d.addEventListener('close',()=>{const t=$('#tip',d);if(t){t.hidden=true;document.body.append(t)}d.remove();BL.delete(a);onClose?.()});
 d.addEventListener('click',e=>{if(e.target===d)d.close()});
 a.set(html);document.body.append(d);d.showModal();return a}
act('blatt.zu',b=>b.closest('dialog').close());
hook('draw','',()=>{for(const a of BL)a.neu()});

/* Dragging with mouse, finger and pen. Source: data-zieh="<name>" data-id="..."; target: data-ablage="<name>" data-w="...".
   P.drop('name',(id,wert,el)=>...) receives it. On the phone dragging starts after a short hold. There must always be a way without dragging too. */
let zu=-1e3;document.addEventListener('click',e=>{if(performance.now()-zu<60){e.stopPropagation();e.preventDefault()}},true);
const DROP={},drop=(n,f)=>{DROP[n]=schutz(n,f)};let zg=null;
const zielAt=(x,y)=>{const e=document.elementFromPoint(x,y)?.closest('[data-ablage]');return e&&e.dataset.ablage===zg.n?e:null};
/* The preview is a popover so that it also lies above open windows */
function ziehLos(){const q=zg.el,r=q.getBoundingClientRect(),k=q.cloneNode(true),g=document.createElement('div');k.removeAttribute('data-zieh');g.className='geist';g.append(k);Object.assign(g.style,{width:r.width+'px',left:r.left+'px',top:r.top+'px'});g.inert=true;document.body.append(g);if(g.showPopover){g.popover='manual';g.showPopover()}q.classList.add('gezogen');Object.assign(zg,{g,dx:zg.x-r.left,dy:zg.y-r.top,an:true});document.body.classList.add('zieht')}
function ziehEnde(ab){const z=zg;if(!z)return;zg=null;if(spaeter){spaeter=false;later()}clearTimeout(z.t);clearInterval(z.sc);if(!z.an)return;z.g.remove();z.el.classList.remove('gezogen');document.body.classList.remove('zieht');const o=z.o;o?.classList.remove('drauf');zu=performance.now();if(!ab&&o)DROP[z.n]?.(z.el.dataset.id,o.dataset.w,o)}
document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('[data-zieh]');if(!el||e.button||!rw||e.target.closest('input,select,textarea,label'))return;zg={el,n:el.dataset.zieh,x:e.clientX,y:e.clientY,id:e.pointerId,maus:e.pointerType!=='touch'};if(!zg.maus)zg.t=setTimeout(()=>{if(zg){ziehLos();navigator.vibrate?.(15)}},280)});
document.addEventListener('pointermove',e=>{if(!zg||e.pointerId!==zg.id)return;if(!zg.an){if(Math.hypot(e.clientX-zg.x,e.clientY-zg.y)<6)return;if(!zg.maus){ziehEnde(true);return}ziehLos()}
 zg.g.style.left=e.clientX-zg.dx+'px';zg.g.style.top=e.clientY-zg.dy+'px';const o=zielAt(e.clientX,e.clientY);if(o!==zg.o){zg.o?.classList.remove('drauf');o?.classList.add('drauf');zg.o=o}
 const v=e.clientY<90?-14:e.clientY>innerHeight-90?14:0;clearInterval(zg.sc);if(v)zg.sc=setInterval(()=>scrollBy(0,v),16)});
document.addEventListener('pointerup',e=>{if(zg&&e.pointerId===zg.id)ziehEnde(false)});document.addEventListener('pointercancel',()=>ziehEnde(true));
document.addEventListener('touchmove',e=>{if(zg?.an)e.preventDefault()},{passive:false});document.addEventListener('dragstart',e=>{if(e.target.closest?.('[data-zieh]'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&zg?.an){e.stopPropagation();e.preventDefault();ziehEnde(true)}},true);

/* Input field for a description: {id,name,type,min,max,step,options,help,ph} */
let fnr=0;
function input(f,v,o={}){
 const id=o.id||'f-'+f.id+'-'+(++fnr),a=h`id="${id}" name="${f.id}"${o.attr||''}${o.dis?h` disabled`:''}`,ph=f.ph?h` placeholder="${f.ph}"`:'',n=h`${f.min!=null?h` min="${f.min}"`:''}${f.max!=null?h` max="${f.max}"`:''}`;
 const opts=typeof f.options==='function'?f.options():f.options||{};
 if(f.type==='bool'){const l=h`<label class="chk"><input type="checkbox" ${a}${v?h` checked`:''}>${f.name}</label>`;return f.help?h`<div class="fe${f.wide?' wide':''}">${l}<small>${f.help}</small></div>`:l}
 const k=f.type==='wahl'?h`<select class="f" ${a}>${f.std===undefined&&!f.pflicht?h`<option value="">${f.leer||'Not set'}</option>`:''}${Object.entries(opts).map(([w,t])=>h`<option value="${w}"${String(v??f.std??'')===w?h` selected`:''}>${t}</option>`)}</select>`
  :f.type==='area'?h`<textarea class="f" ${a}${ph} maxlength="${f.max||5000}">${v||''}</textarea>`
  :f.type==='range'?h`<span class="rg"><input type="range" ${a}${n} step="${f.step||1}" value="${v||f.std||f.min||0}" data-inp="rg"><output>${fN(v||f.std||f.min||0,2)}${f.unit||''}</output></span>`
  :f.type==='num'?h`<input class="f" type="number" inputmode="decimal" ${a}${n}${ph} step="${f.step||'any'}" value="${v||(v===0&&o.zero?0:'')}">`
  :f.type==='ids'?h`<span class="ids" data-ids="${id}"><input type="hidden" ${a} value="${v||''}">${idsChips(v)}</span>`
  :h`<input class="f" type="${{date:'date',time:'time',url:'url'}[f.type]||'text'}" ${a}${ph}${f.type==='date'?h` min="2000-01-01" max="2099-12-31"`:''} maxlength="${f.type==='text'||!f.type?f.max||200:1000}" value="${v||''}">`;
 return h`<label class="fe${f.wide||f.type==='area'||f.type==='ids'?' wide':''}"><span>${f.name}${f.unit&&f.type!=='range'?h` <i>${f.unit}</i>`:''}</span>${k}${f.help?h`<small>${f.help}</small>`:''}</label>`}
inp('rg',e=>{e.nextElementSibling.textContent=fN(+e.value,2)+(e.nextElementSibling.dataset.u||'')});
const idsChips=v=>h`<span class="chips">${String(v||'').split(' ').map(it).filter(Boolean).map(x=>h`<span class="chip" style="${col(x)}">${x.t}<button type="button" data-act="ids.weg" data-id="${x.id}" aria-label="Remove ${x.t}"></button></span>`)}<button type="button" class="b klein" data-act="ids.dazu">Choose</button></span>`;
const idsSet=(w,v)=>{const i=$('input',w);i.value=v;$('.chips',w).remove();const t=document.createElement('span');set(t,idsChips(v));w.append(...t.childNodes);i.dispatchEvent(new Event('change',{bubbles:true}))};
act('ids.weg',(b,e)=>{e.preventDefault();const w=b.closest('.ids');idsSet(w,$('input',w).value.split(' ').filter(i=>i!==b.dataset.id).join(' '))});
act('ids.dazu',async(b,e)=>{e.preventDefault();const w=b.closest('.ids'),v=$('input',w).value.split(' ').filter(Boolean),aus=w.dataset.ohne?.split(' ')||[];const r=await pick({title:'Choose entries',multi:true,sel:v,not:aus});if(r)idsSet(w,r.join(' '))});
/* Read the values of a form, cleaned according to the field description */
const read=(form,fields)=>Object.fromEntries(fields.map(f=>{const e=form.elements[f.id];return[f.id,!e?'':f.type==='bool'?+e.checked:f.type==='num'&&f.neg?(e.value===''?'':+e.value):rein(f,e.value)]}));
/* const w=await P.form({title,text,fields,values,ok}); w is null when canceled */
function form({title,text,fields,values={},ok='Save',bad=false,check,wide}){return new Promise(gut=>{let r=null;
 const b=sheet({title,wide,onClose:()=>gut(r),html:h`<form data-sub="form.ok" class="gitter">${text?h`<p class="wide mut">${text}</p>`:''}${fields.map(f=>input(f,values[f.id]))}<p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button class="b ${bad?'bad':'pri'}" type="submit">${ok}</button><button class="b" type="button" data-act="blatt.zu">Cancel</button></div></form>`});
 $('form',b.el).fertig=()=>{const w=read($('form',b.el),fields),leer=fields.find(f=>f.pflicht&&(w[f.id]===''||w[f.id]===0&&f.type!=='bool'));const m=leer?`Please fill in “${leer.name}”.`:check?.(w);if(m){$('[data-fehler]',b.el).textContent=m;return}r=w;b.close()}})}
sub('form.ok',f=>f.fertig());
/* if(await P.ask({title,text,ok})) ... */
const ask=({title,text,ok='Yes',bad=false})=>new Promise(gut=>{let r=false;const b=sheet({title,onClose:()=>gut(r),html:h`<p>${text}</p><div class="row mt"><button class="b ${bad?'bad':'pri'}" type="button" data-act="ask.ok">${ok}</button><button class="b" type="button" data-act="blatt.zu">Cancel</button></div>`});b.el.ja=()=>{r=true;b.close()}});
act('ask.ok',b=>b.closest('dialog').ja());
/* Choose entries: const ids=await P.pick({title,multi,filter:x=>bool,sel:[],not:[]}) */
function pick({title,multi=false,filter:nur=()=>true,sel=[],not=[]}){return new Promise(gut=>{let r=null,q='';const w=new Set(sel),nein=new Set(not);
 const liste=()=>{const l=[],go=x=>{if(!nein.has(x.id)&&nur(x)&&(!q||(x.t+' '+anc(x).map(a=>a.t).join(' ')).toLowerCase().includes(q)))l.push(x);kids(x.id).forEach(go)};kids('').forEach(go);
  return h`${l.slice(0,300).map(x=>h`<label class="pz t${dep(x)}" style="${col(x)}"><input type="${multi?'checkbox':'radio'}" name="pz" value="${x.id}" data-chg="pick.w"${w.has(x.id)?h` checked`:''}><span class="pt"></span><span>${x.t}${x.p?h`<small>${anc(x).map(a=>a.t).reverse().join(', ')}</small>`:''}</span></label>`)}${l.length>300?h`<p class="mut">Only the first 300. Search more precisely.</p>`:!l.length?h`<p class="mut">Nothing found.</p>`:''}`};
 const b=sheet({title,onClose:()=>gut(r),html:h`<input class="f" type="search" placeholder="Search" aria-label="Search" data-inp="pick.q"><div class="pl">${liste()}</div>${multi?h`<div class="row mt"><button class="b pri" type="button" data-act="pick.ok">Apply</button><button class="b" type="button" data-act="blatt.zu">Cancel</button></div>`:''}`});
 b.el.pick={q(v){q=v.trim().toLowerCase();set($('.pl',b.el),liste())},w(i,an){if(!multi){r=[i];b.close();return}an?w.add(i):w.delete(i)},ok(){r=[...w];b.close()}}})}
inp('pick.q',e=>e.closest('dialog').pick.q(e.value));chg('pick.w',e=>e.closest('dialog').pick.w(e.value,e.checked));act('pick.ok',b=>b.closest('dialog').pick.ok());

/* ==================== Building blocks ==================== */
const col=x=>`--c:var(--${typeof x==='string'?(Object.hasOwn(AREA,x)?x:auffang()):area(x)})`;
const dis=()=>rw?'':h` disabled`;
/* Options of a field that picks an area. An area this device does not know (yet) is offered too, otherwise saving would quietly move the goal somewhere else. */
const bOpt=v=>h`${Object.entries(AREA).map(([k,t])=>h`<option value="${k}"${k===v?h` selected`:''}>${t}</option>`)}${okB(v)&&!Object.hasOwn(AREA,v)?h`<option value="${v}" selected>${AREA[auffang()]}, its own area is missing here</option>`:''}`;
const schmal=()=>matchMedia('(max-width:760px)').matches;
const box=x=>h`<label class="ck"><input type="checkbox" data-ck="${x.id}" data-k="ck${x.id}"${x.st==='fertig'?h` checked`:''}${dis()} aria-label="Done: ${x.t}"></label>`;
const badges=(x,wo='')=>hooks('badge').map(f=>f(x,wo));
/* A line may break after a slash, otherwise “Reading/Writing” falls apart in the middle of a word */
const brk=t=>{const l=String(t??'').split('/');return l.length<2?t:l.map((s,i)=>i?h`/<wbr>${s}`:s)};
const tit=(x,wo='')=>h`<button class="ti" data-ed="${x.id}" data-k="ti${x.id}">${brk(x.t)}${x.q==='vorschlag'&&wo!=='knapp'?h`<span class="vor">Proposal</span>`:''}</button>${wo==='knapp'?'':badges(x,wo)}`;
const due=x=>x.e?h`<span class="due${late(x)?' late':''}"${x.e0?h` data-tip="Originally ${fD(x.e0)}"`:''}>${late(x)?'overdue, ':''}${fD(x.e)}${x.e0?' (postponed)':''}</span>`:'';
/* One line for a step, the same everywhere: P.row(x,{wo:true shows the goal, vor, nach}) */
const row=(x,o={})=>h`<div class="r${done(x)?' done':''}${parked(x)?' park':''}${o.cls?' '+o.cls:''}" style="${col(x)}"${o.attr||''}>${o.vor||''}${kids(x.id).length?h`<span class="cnt">${prog(x).d}/${prog(x).n}</span>`:box(x)}<span class="pt" data-tip="${AREA[area(x)]}"></span><span class="rt">${tit(x,o.where||'')}${o.wo&&x.p?h`<small>${anc(x).map(a=>a.t).reverse().join(', ')}</small>`:''}</span>${o.nach||''}${hooks('zeile').map(f=>f(x,o.where||''))}${o.due===false?'':due(x)}</div>`;
const empty=(t,aktion)=>h`<div class="empty"><p>${t}</p>${aktion||''}</div>`;
/* Key figure: P.stat({name,wert,zusatz,tip}) */
const stat=z=>h`<div class="kz"${z.tip?h` data-tip="${z.tip}" tabindex="0"`:''}><span>${z.name}</span><b>${z.wert}</b>${z.zusatz?h`<small>${z.zusatz}</small>`:''}</div>`;
/* Switch: P.seg('aktion',{a:'Day',b:'Week'},wert) */
const seg=(aktion,opts,v,name='')=>h`<div class="seg" role="group"${name?h` aria-label="${name}"`:''}>${Object.entries(opts).map(([k,t])=>h`<button type="button" class="b klein" data-act="${aktion}" data-w="${k}" aria-pressed="${String(v)===k}" data-k="${aktion+k}">${t}</button>`)}</div>`;

/* File to download */
function dl(name,data){const u=URL.createObjectURL(new Blob([data],{type:/\.ics$/.test(name)?'text/calendar;charset=utf-8':'application/octet-stream'})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}

return{$,$$,esc,h,join,set,link,okUrl,num,clamp,sum,fN,fP,fE,fMin,fMin2,pl,MON,WT,WTL,p2,dim,iso,today,okD,D,addD,addM,diffD,wtag,montag,kw,fD,fDk,fDw,fMon,zr,uid,idText,
 S,keep,AREA,BEREICHE,ERSTE,MAXB,NAMB,nameB,okB,auffang,ST,YRS,spanne,FELD,field,rein,norm,take,index,it,kids,par,anc,dep,root,area,desc,leaves,isLeaf,prog,parked,done,eff,late,items,steps,open,rest,rec,recs,
 save,patch,put,doUndo,doRedo,neu,nextOrd,setCap,memo:memoF,
 GR,FN,group,fn,swi,on,opt,setFn,hook,hooks,emit,s,service,provide,NAV,VIEW,nav,view,views,badge,slot,slots,CMD,KEY,HINT,FILTER,COL,cmd,key,hint,filter,column,aktiv,aktion,aktionen,drop,fokus,
 act,chg,inp,sub,auf,later,onDraw,toast,schmal,grob,sheet,brk,input,read,form,ask,pick,col,dis,bOpt,box,tit,badges,due,row,empty,stat,seg,dl,tt,mod:{},
 get zuviel(){return zuviel},get cap(){return cap},get rw(){return rw},set rw(v){rw=v},get loaded(){return loaded},get rev(){return rev},get undo(){return undo},get redo(){return redo}};
})();
