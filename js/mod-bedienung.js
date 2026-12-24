'use strict';
/* Bedienung: weitere Ansichten auf denselben Plan (Kalender, Zielrad, Quartale, Gedankenkarte, Freie Liste) und schneller eingeben, finden, ordnen.
   Vorlage      v/<id>  {t, j: JSON [{t,l Ebene 0 bis 2,s,e Tage ab Beginn,h,c,n,tg,cl,lk}], ord}
   Eigenes Feld f/<id>  {t Name, ty:'text|num|wahl|bool|date', op: JSON [[Schlüssel,Text]], un Einheit, ord}   erscheint als u_<id> am Eintrag
   Ansicht      a/<id>  {t, v Ansicht, q,a,y,p,so,sp,lv, j: JSON eigener Zustand, ord}
   Papierkorb   p/<id>  {j: JSON des Eintrags, d gelöscht am, b Stapel, a Bereich, o Ort}
   Am Eintrag: tg Schlagworte, lk Verknüpfung, cl Checkliste als Zeilen „[ ] Text“ und „[x] Text“ */
{
const{h,set,fn,on,opt,view,save,patch,put,neu,act,chg,inp,sub,hook,slot,badge,S,keep,FELD,AREA,ST,YRS,MON,WT,WTL,p2,dim,it,items,kids,par,anc,root,area,desc,isLeaf,prog,parked,done,eff,late,recs,today,okD,addD,addM,diffD,wtag,montag,kw,fD,fDk,fDw,fMon,fN,fP,fE,pl,num,sum,clamp,memo,col,row,sheet,toast,later,seg,empty,$,$$}=P;
const GA='ansicht',GB='bedien';
fn({id:'kalender',gr:GA,name:'Kalender',text:'Monatsblatt mit allem, was fällig oder eingeplant ist, dazu die Stunden je Tag und Woche.',from:'TickTick, Google Kalender',std:true,view:'kalender',opts:[{id:'ende',name:'Auch Enden von Zielen und Etappen zeigen',type:'bool',std:true}]});
fn({id:'zielrad',gr:GA,name:'Zielrad',text:'Dein ganzer Plan als Rad: Bereiche, Ziele, Etappen und Schritte in Ringen, gefüllt nach Fortschritt.',from:'DaisyDisk',std:true,view:'zielrad'});
fn({id:'quartale',gr:GA,name:'Quartale',text:'Ziele und Etappen in Spalten je Quartal, nach Bereich geordnet und verschiebbar.',from:'Productboard, Jira',view:'quartale'});
fn({id:'gedankenkarte',gr:GA,name:'Gedankenkarte',text:'Ein Ziel oder den ganzen Plan als Baum sehen, auf- und zuklappen, Unterpunkte an Ort und Stelle anlegen und umbenennen.',from:'XMind, MindNode',view:'gedankenkarte'});
fn({id:'liste',gr:GA,name:'Freie Liste',text:'Alle Schritte nach Bereich, Ziel, Monat, Status, Schlagwort oder einem anderen Feld gruppiert und sortiert, mit Summen.',from:'Notion, Airtable',view:'liste'});
fn({id:'dichte',gr:GA,name:'Dichte und Schrift',text:'Zeilenhöhe und Schriftgröße nach deinem Geschmack.',from:'Gmail, Todoist',local:true,opts:[{id:'zeilen',name:'Zeilen',type:'wahl',options:{eng:'Eng',normal:'Normal',weit:'Weit'},std:'eng',text:'Eng wirkt nur mit der Maus. Am Handy bleiben die Zeilen groß genug zum Tippen.'},{id:'schrift',name:'Schriftgröße',type:'range',min:85,max:130,step:5,std:100,unit:' %'}]});
fn({id:'startseite',gr:GA,name:'Startansicht',text:'Legt fest, welche Ansicht beim Öffnen des Planers zuerst erscheint.',from:'Todoist, TickTick',local:true,opts:[{id:'wo',name:'Beim Öffnen zeigen',type:'wahl',get options(){return startWahl()},get std(){return 'schlachtfeld'}}]});
fn({id:'befehle',gr:GB,name:'Befehlssuche',text:'Findet Einträge, Ansichten, Befehle und Funktionen mit wenigen Buchstaben. Strg+K, am Handy der runde Knopf unten rechts.',from:'Linear, Obsidian',std:true,go:'bd.such',goName:'Suchen'});
fn({id:'kuerzel',gr:GB,name:'Tastenkürzel',text:'Einzelne Tasten für alles, was du oft brauchst. Das Fragezeichen zeigt die Übersicht.',from:'Linear, Todoist',std:true,go:'bd.tasten',goName:'Übersicht'});
fn({id:'schnell',gr:GB,name:'Schnelleingabe',text:'Eine Zeile genügt: „Kapitel lesen morgen 2h #lernen“ wird zum Schritt mit Datum, Stunden und Schlagwort. Öffnet sich mit „Neuer Eintrag“.',from:'Todoist, TickTick',std:true,go:'bd.neu',goName:'Ausprobieren',opts:[{id:'wohin',name:'Ohne genanntes Ziel',type:'wahl',options:{eingang:'In das Ziel „Eingang“',zuletzt:'Zum zuletzt gewählten Ziel',ziel:'Als eigenes Ziel'},std:'eingang',text:'Der Eingang ist ein gewöhnliches Ziel. Es entsteht mit dem ersten Eintrag, den du hineinlegst.'}]});
fn({id:'listeneingabe',gr:GB,name:'Liste einfügen',text:'Aus eingerücktem Text oder einer Markdown-Liste werden Ziele, Etappen und Schritte, mit Vorschau.',from:'Todoist, Workflowy',std:true,go:'bd.einf',goName:'Liste einfügen'});
fn({id:'tags',gr:GB,name:'Schlagworte',text:'Einträge mit eigenen Worten wie #lernen oder #unterwegs kennzeichnen und danach filtern.',from:'Todoist, Obsidian',std:true,go:'bd.tags',goName:'Verwalten'});
fn({id:'verweise',gr:GB,name:'Verknüpfungen',text:'Eine Webseite, eine Mailadresse oder eine Notiz aus Obsidian an einen Eintrag hängen und aus der Zeile öffnen.',from:'Notion, Obsidian',std:true,opts:[{id:'vault',name:'Name deines Vaults in Obsidian',type:'text',max:80,std:'',text:'Ein Vault ist der Ordner mit deinen Notizen. Mit dem Namen wird aus [[Notiz]] eine Verknüpfung, die Obsidian öffnet.'}]});
fn({id:'checkliste',gr:GB,name:'Checkliste im Schritt',text:'Kleine Punkte zum Abhaken, die keinen eigenen Eintrag brauchen.',from:'Trello, TickTick',std:true});
fn({id:'mehrfach',gr:GB,name:'Mehrere ändern',text:'Einträge ankreuzen und Datum, Status, Ziel, Schlagworte oder Stunden in einem Zug ändern.',from:'Todoist, Notion',std:true});
fn({id:'duplizieren',gr:GB,name:'Duplizieren und verschieben',text:'Einträge mit allem darunter kopieren, in ein anderes Ziel legen und ihre Reihenfolge ändern.',from:'Notion, ClickUp',std:true});
fn({id:'vorlagen',gr:GB,name:'Vorlagen',text:'Ein Ziel oder eine Etappe mit allen Schritten als Muster merken und mit neuem Beginn einfügen.',from:'Asana, ClickUp',std:true,go:'bd.vorl',goName:'Ansehen'});
fn({id:'suche',gr:GB,name:'Genaue Suche',text:'Im Suchfeld genau fragen, zum Beispiel „bereich:geld bis<1.6. -steuer“.',from:'Gmail, Todoist, Jira',go:'bd.hilfe',goName:'Hilfe und Beispiele'});
fn({id:'ansichten',gr:GB,name:'Gespeicherte Ansichten',text:'Ansicht, Filter, Suche, Sortierung und Spalten unter einem Namen merken und zurückholen.',from:'Notion, Linear',go:'bd.anl',goName:'Verwalten'});
fn({id:'eigenefelder',gr:GB,name:'Eigene Felder',text:'Eigene Angaben wie Ort oder Ansprechperson an jedem Eintrag, auch in Tabelle, Excel und Freier Liste.',from:'Notion, ClickUp',go:'bd.felder',goName:'Felder festlegen'});
fn({id:'papierkorb',gr:GB,name:'Papierkorb',text:'Hält Gelöschtes eine Zeit lang bereit, damit du es an seinen Platz zurückholen kannst.',from:'Notion, Trello',std:true,go:'bd.korb',goName:'Ansehen',opts:[{id:'tage',name:'Aufheben für',type:'num',min:1,max:365,step:1,std:30,unit:'Tage'}]});
fn({id:'ohnefertig',gr:GB,name:'Erledigtes ausblenden',text:'Ein Schalter in der Filterzeile, der Erledigtes verschwinden lässt.',from:'Todoist, TickTick',std:true});

/* ==================== Werkzeuge ==================== */
const schmal=()=>innerWidth<=760,bewegt=()=>document.documentElement.dataset.mv!=='aus'&&matchMedia('(prefers-reduced-motion:no-preference)').matches;
const merk=w=>{Object.assign(S,w);keep();later()};
const pfad=x=>anc(x).map(a=>a.t).reverse().join(', ');
const hat=f=>Object.hasOwn(FELD,f)&&(!FELD[f].fn||on(FELD[f].fn));
const optn=f=>typeof f.options==='function'?f.options():f.options||{};
/* „Mi 3.2.“ und bei einem anderen Jahr „Mi 3.2.2028“ */
const fDj=v=>okD(v)?fDw(v)+(v.slice(0,4)===today().slice(0,4)?'':v.slice(0,4)):'';
const fDl=v=>WTL[wtag(v)]+', '+(+v.slice(8))+'. '+fMon(v);
const nah=v=>({0:'heute',1:'morgen',2:'übermorgen','-1':'gestern'}[diffD(today(),v)]||'');
const kurz=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
/* Ebenen: 0 Ziel, 1 Etappe, 2 Schritt. hoehe: wie viele Ebenen liegen unter x? */
const ebene=x=>anc(x).length,hoehe=x=>{let m=0;for(const k of kids(x.id))m=Math.max(m,1+hoehe(k));return m};
const EN=['Ziel','Etappe','Schritt'];
/* Darf x unter p liegen? Leer heißt ja, sonst steht da der Grund. */
function darf(x,p,hh=hoehe(x)){const z=p?it(p):null;if(p&&!z)return'Dieses Ziel gibt es nicht mehr.';if(z&&(z.id===x.id||anc(z).some(a=>a.id===x.id)))return'Ein Eintrag kann nicht unter sich selbst liegen.';if((z?ebene(z)+1:0)+hh>2)return'Das ergäbe mehr als drei Ebenen.';return''}
/* Auch beim Bearbeiten: „Gehört zu“ bietet Etappen an, in die ein Eintrag mit eigenen Schritten nicht passt. Wer den Platz nicht ändert, wird nicht aufgehalten. */
hook('pruefen','',p=>{const x=it(p.id),g=x&&x.p!==(p.p||'')?darf(x,p.p):'';return/Ebenen/.test(g)?`${g} ${hoehe(x)>1?'„Gehört zu“ muss „Eigenes Ziel“ bleiben.':'Wähle ein Ziel statt einer Etappe.'}`:g});
const unter=(x,p)=>({...x,p,b:p?'':area(x),ord:P.nextOrd()});
/* Suche und Filter setzen, auch in der Filterzeile */
const filtern=w=>{for(const[k,i]of[['q','#q'],['a','#fa'],['y','#fy']])if(k in w){S[k]=w[k];$(i).value=w[k]}if('p'in w){S.p=!!w.p;$('#fp').checked=S.p}keep();later()};
/* Eintrag in „Ziele“ zeigen: aufklappen, was darüber liegt, und Filter lösen, die ihn verdecken */
let danach=null;
function zeig(id){const x=it(id);if(!x)return;if(!P.passt(x)||S.q){S.bdOf=0;S.bdTg='';filtern({q:'',a:'',y:'',p:S.p||parked(x)})}for(const a of anc(x))S.open[a.id]=1;keep();
 danach=()=>{const e=$(`#view [data-ed="${CSS.escape(id)}"]`);if(!e)return;const r=e.closest('.r')||e;r.scrollIntoView({block:'center'});r.classList.add('bd-blitz');setTimeout(()=>r.classList.remove('bd-blitz'),2600);e.focus({preventScroll:true})};P.go('ziele')}
hook('draw','',()=>{if(danach&&S.v==='ziele'){const f=danach;danach=null;f()}});
/* Zuletzt geöffnete Einträge, nur auf diesem Gerät */
const vorn=(k,id,n)=>{S[k]=[id,...(Array.isArray(S[k])?S[k]:[]).filter(i=>i!==id)].slice(0,n);keep()};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ed]');if(b&&!wahlDa()&&it(b.dataset.ed))vorn('bdZl',b.dataset.ed,8)},true);
/* Beim Ziehen mit dem Finger öffnet das lange Halten sonst zugleich das Kontextmenü */
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('zieht')){e.preventDefault();e.stopPropagation()}},true);

/* Text zum Vergleichen: klein, ohne Akzente, aber gleich lang, damit Fundstellen zum Original passen */
const FM=new Map();
const falte=s=>{let r='';for(const c of String(s)){let z=FM.get(c);if(z===undefined){z=c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');z=c==='ß'?'s':z.length===c.length?z:c;if(FM.size<4000)FM.set(c,z)}r+=z}return r};
const BU=/[\p{L}\p{N}]/u,anfang=(z,i)=>!i||!BU.test(z[i-1]);
/* Wie gut passt ein Wort? Wortanfang vor Wortmitte vor Buchstaben in Reihenfolge. Liefert [Punkte, Stellen] oder null. */
function passung(w,z){
 const i=z.indexOf(w);
 if(i>=0){let a=-1;for(let k=i;k>=0;k=z.indexOf(w,k+1))if(anfang(z,k)){a=k;break}
  const s=a>=0?a:i,e=s+w.length;return[(a>=0?100:60)+(s===0?14:0)+(e>=z.length||!BU.test(z[e])?8:0)-Math.min(10,s/8),Array.from({length:w.length},(_,k)=>s+k)]}
 if(w.length<2)return null;
 let p=-1;for(let k=0;k<w.length;k++){p=z.indexOf(w[k],p+1);if(p<0)return null}
 /* Buchstaben der Reihe nach, der erste an einem Wortanfang. Anfangsbuchstaben zählen am meisten: „as“ findet „Antrag stellen“. */
 let gut=null;for(let s=z.indexOf(w[0]);s>=0;s=z.indexOf(w[0],s+1)){if(!anfang(z,s))continue;const st=[s];let alle=true;
  for(let k=1;k<w.length;k++){const v=st[k-1];let q=z[v+1]===w[k]?v+1:-1;if(q<0)for(let j=z.indexOf(w[k],v+1);j>=0;j=z.indexOf(w[k],j+1)){if(q<0)q=j;if(anfang(z,j)){q=j;break}}if(q<0)break;st.push(q);alle=alle&&anfang(z,q)}
  const br=st[st.length-1]-s+1;if(st.length<w.length||!alle&&(w.length<3||br>w.length*3+4))continue;
  let g=22-(br-w.length)*(alle?.1:.6);st.forEach((q,k)=>{g+=anfang(z,q)?6:k&&st[k-1]===q-1?3:0});if(!gut||g>gut[0])gut=[Math.min(56,g),st]}
 return gut}
const worte=q=>falte(q).split(/\s+/).filter(Boolean).slice(0,8).map(w=>{const v=w.replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/ss/g,'s');return v!==w?[w,v]:[w]});
/* Alle Wörter müssen vorkommen, im Titel oder (schwächer) im Text daneben */
function punkte(ws,titel,neben=''){let s=0;const st=[];
 for(const w of ws){let b=null;for(const v of w){const a=passung(v,titel);if(a&&(!b||a[0]>b[0]))b=a}
  if(!b||b[0]<58)for(const v of w){const n=neben?neben.indexOf(v):-1;if(n>=0){const c=anfang(neben,n)?46:32;if(!b||c>b[0])b=[c,[]]}}
  if(!b)return null;s+=b[0];st.push(...b[1])}
 return[s/ws.length,st]}
const hell=(t,st)=>{if(!st||!st.length)return t;const m=new Set(st),r=[];let c='',an=false;const ab=()=>{if(c)r.push(an?h`<b class="bd-tr">${c}</b>`:c);c=''};for(let i=0;i<t.length;i++){const z=m.has(i);if(z!==an){ab();an=z}c+=t[i]}ab();return r};
/* Höchstens max Tippfehler zwischen zwei Wörtern, vertauschte Nachbarn zählen als einer */
function fastGleich(a,b,max){if(Math.abs(a.length-b.length)>max)return false;let v2=null,v=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const z=[i];let m=i;for(let j=1;j<=b.length;j++){let c=Math.min(v[j]+1,z[j-1]+1,v[j-1]+(a[i-1]===b[j-1]?0:1));if(v2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c=Math.min(c,v2[j-2]+1);z.push(c);if(c<m)m=c}if(m>max)return false;v2=v;v=z}
 return v[b.length]<=max}

/* ==================== Deutsche Zeitangaben lesen ====================
   w ist eine Liste von Wörtern {r roh, f gefaltet, fest: steht in Anführungszeichen}. Heute ist h0. */
const ZW={ein:1,eine:1,einem:1,einen:1,einer:1,zwei:2,zwo:2,drei:3,vier:4,funf:5,fuenf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwolf:12,zwoelf:12};
const OZ={zweite:2,zweiten:2,zweiter:2,zweites:2,dritte:3,dritten:3,dritter:3,drittes:3,vierte:4,vierten:4,vierter:4,viertes:4};
const zahl=f=>/^\d{1,4}$/.test(f)?+f:Object.hasOwn(ZW,f)?ZW[f]:0;
const MF=MON.map(falte),WF=WTL.map(falte);
const monat=f=>{f=f.replace(/\.$/,'');if(f.length<3)return 0;if(f==='maerz'||f==='mrz')return 3;return MF.findIndex(m=>m===f||f.length<=4&&m.startsWith(f))+1};
const jahr=f=>/^20\d\d$/.test(f)?+f:0;
const einheit=f=>/^tag(e|en)?$/.test(f)?'t':/^wochen?$/.test(f)?'w':/^monat(e|en|s)?$/.test(f)?'m':/^quartal(e|en|s)?$/.test(f)?'q':/^jahr(e|en|es)?$/.test(f)?'j':'';
const bau=(y,m,d)=>okD(y+'-'+p2(m)+'-'+p2(d));
/* Ohne Jahr gilt das nächste Mal, dass es diesen Tag gibt */
const ohneJ=(m,d,h0)=>{for(let j=0;j<9;j++){const v=bau(+h0.slice(0,4)+j,m,d);if(v&&v>=h0)return v}return''};
const spM=(y,m)=>({von:bau(y,m,1),bis:bau(y,m,dim(y,m))}),spW=mo=>({von:mo,bis:addD(mo,6)}),spQ=(y,q)=>({von:bau(y,q*3-2,1),bis:bau(y,q*3,dim(y,q*3))}),spJ=y=>({von:y+'-01-01',bis:y+'-12-31'});
const plus=(v,n,u)=>u==='t'?addD(v,n):u==='w'?addD(v,7*n):addM(v,n*(u==='q'?3:u==='j'?12:1));
const spanne=(v,u)=>{const y=+v.slice(0,4),m=+v.slice(5,7);return u==='t'?{von:v,bis:v}:u==='w'?spW(montag(v)):u==='m'?spM(y,m):u==='q'?spQ(y,Math.ceil(m/3)):spJ(y)};
const kwTag=(y,n)=>{const v=addD(montag(y+'-01-04'),(n-1)*7);return n>0&&kw(v)===y+'-W'+p2(n)?v:''};
/* Kurzformen nur großgeschrieben, „So“ nur nach einem Vorwort: sonst wäre jedes „so“ ein Sonntag */
const wotag=(a,vor)=>{const i=WF.indexOf(a.f);if(i>=0)return i;if(a.f==='sonnabend')return 5;const r=a.r.replace(/[.,;:!?)]+$/,''),k=WT.indexOf(r);return k>=0&&(k<6||vor)?k:-1};
const NAE=/^(na|nae)chste[nrsm]?$/,KOM=/^kommende[nrsm]?$/,DIE=/^diese[nrsm]?$/;
function zeit(w,i,h0,vor){
 const a=w[i];if(!a||a.fest)return null;const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f:'',f=a.f,b=g(1),c=g(2),Y=+h0.slice(0,4);
 const tg=(v,n=1,o)=>v?{n,von:v,bis:v,...o}:null,sp=(z,n,o)=>z&&z.von&&z.bis?{n,...z,...o}:null;let m;
 if(f==='heute')return tg(h0);if(f==='morgen')return tg(addD(h0,1));if(f==='ubermorgen'||f==='uebermorgen')return tg(addD(h0,2));
 /* 3.5. und 3.5.2027, 2027-05-03, 3.5.-10.5., 3.-10.5. */
 const eins=s=>{const q=/^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?$/.exec(s);return!q?null:q[3]?{v:bau(q[3].length===2?'20'+q[3]:q[3],q[2],q[1])}:{v:ohneJ(+q[2],+q[1],h0),oj:true}};
 if(/^\d{4}-\d\d-\d\d$/.test(f))return tg(okD(f),1,{fix:true});
 if((m=eins(f))){const y=m.oj&&jahr(b),v=y?bau(y,...f.split('.').slice(0,2).reverse()):m.v;return tg(v,y?2:1,{oj:m.oj&&!y,fix:true})}
 if(vor&&/^\d{1,2}\.\d{1,2}$/.test(f)&&(m=eins(f+'.'))&&m.v)return tg(m.v,1,{oj:true,fix:true});
 if((m=/^(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?)[-–](\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})?)$/.exec(f))){const p=eins(m[1]),q=eins(m[2]);return reihe2(p.v,p.oj,q.v,q.oj,1)}
 if((m=/^(\d{1,2})\.?[-–](\d{1,2}\.)(\d{1,2}\.(?:\d{4}|\d{2})?)$/.exec(f))){const p=eins(m[1]+'.'+m[3]),q=eins(m[2]+m[3]);return reihe2(p?.v,p?.oj,q?.v,q?.oj,1)}
 /* 3. Mai 2027, 3. bis 10. Mai */
 if((m=/^(\d{1,2})\.?$/.exec(f))){
  if(monat(b)){const y=jahr(c),v=y?bau(y,monat(b),m[1]):ohneJ(monat(b),m[1],h0);return tg(v,y?3:2,{oj:!y,fix:true})}
  const e=/^(\d{1,2})\.$/.exec(c);if(f.endsWith('.')&&/^(bis|-|–)$/.test(b)&&e&&monat(g(3))){const y=jahr(g(4)),mo=monat(g(3)),p=y?bau(y,mo,m[1]):ohneJ(mo,m[1],h0),q=y?bau(y,mo,e[1]):ohneJ(mo,e[1],h0);return reihe2(p,!y,q,!y,y?5:4)}}
 const wt=wotag(a,vor);
 if(wt>=0){const nx=zeit(w,/^(den|dem)$/.test(b)?i+2:i+1,h0,true);if(nx?.fix)return{...nx,n:nx.n+(/^(den|dem)$/.test(b)?2:1)};let v=addD(montag(h0),wt);if(v<=h0)v=addD(v,7);return tg(v,1,{wt:true})}
 const art=NAE.test(f)?1:KOM.test(f)?2:DIE.test(f)?0:-1;
 if(art>=0&&b){const u=einheit(b);if(u&&u!=='t')return sp(spanne(plus(h0,art?1:0,u),u),2);
  if(b==='wochenende'){const s=addD(montag(h0),5+(art===1?7:0));return sp({von:s,bis:addD(s,1)},2)}
  const t=wotag(w[i+1],true);if(t>=0){let v=addD(montag(h0),t+(art===1?7:0));if(art===2&&v<=h0||!art&&v<h0)v=addD(v,7);return tg(v,2)}return null}
 /* Anfang März, Mitte 2028, Ende des Monats */
 if(/^(anfang|mitte|ende)$/.test(f)){let k=1,na=0;while(k<4&&/^(des|der|vom|von)$/.test(g(k)))k++;if(NAE.test(g(k))||KOM.test(g(k))){na=1;k++}else if(DIE.test(g(k)))k++;
  const z=g(k),y2=jahr(g(k+1)),u=einheit(z);let q=null;
  if(monat(z)){const mo=monat(z);let y=y2||Y;if(!y2&&spM(y,mo).bis<h0)y++;q=spM(y,mo);if(y2)k++}else if(jahr(z))q=spJ(jahr(z));else if(u&&u!=='t'&&(k>1||u!=='j'))q=spanne(plus(h0,na,u),u);
  if(!q)return null;const l=diffD(q.von,q.bis)+1,x=l>300?[30,181,l-1,300]:l>80?[14,45,l-1,75]:l>20?[9,14,l-1,24]:[1,2,l-1,4];
  return{n:k+1,von:f==='anfang'?q.von:addD(q.von,f==='mitte'?x[1]:x[3]),bis:addD(q.von,f==='anfang'?x[0]:f==='mitte'?x[1]:x[2])}}
 if(/^(monats|quartals|jahres)ende$/.test(f)){const u=f[0],y=u==='j'&&jahr(b);const z=y?spJ(y):spanne(h0,u);return tg(z.bis,y?2:1)}
 if(f==='wochenende'&&vor){const s=addD(montag(h0),5);return sp({von:s<h0?h0:s,bis:addD(montag(h0),6)},1)}
 /* KW 12, Q3 2027, 3. Quartal */
 m=/^(?:kw|kalenderwoche)\.?(\d{1,2})?$/.exec(f);if(m){const n=+(m[1]||(/^\d{1,2}$/.test(b)?b:0)),k=m[1]?1:2,y=jahr(g(k));if(!n)return null;let v=kwTag(y||Y,n);if(!y&&v&&addD(v,6)<h0)v=kwTag(Y+1,n);return v?sp(spW(v),y?k+1:k):null}
 m=/^q([1-4])(?:[/.-]?(20\d\d))?$/.exec(f)||(/^[1-4]\.$/.test(f)&&/^quartal$/.test(b)?[0,f[0],'',1]:null);
 if(m){const k=m[3]?2:1,y=+m[2]||jahr(g(k)),q=+m[1];let z=spQ(y||Y,q);if(!y&&z.bis<h0)z=spQ(Y+1,q);return sp(z,!m[2]&&y?k+1:k)}
 if(monat(f)&&(vor||jahr(b))){const y=jahr(b);let z=spM(y||Y,monat(f));if(!y&&z.bis<h0)z=spM(Y+1,monat(f));return sp(z,y?2:1,{oj:!y,mon:true})}
 if(vor&&jahr(f))return sp(spJ(+f),1);if(vor&&f==='jahr'&&jahr(b))return sp(spJ(+b),2);
 return null}
/* Zeitraum aus zwei Tagen. Fehlt ein Jahr, kommt es vom anderen Ende. */
function reihe2(s,sj,e,ej,n){if(!s||!e)return null;const mit=(v,y)=>bau(y,+v.slice(5,7),+v.slice(8));
 if(sj&&!ej){let v=mit(s,e.slice(0,4));if(v>e)v=mit(s,+e.slice(0,4)-1);s=v}for(let k=0;k<8&&ej&&e<s;k++)e=mit(e,+e.slice(0,4)+1)||e;
 return s&&e&&s<=e?{n,s,e}:null}
/* „Mo bis Mi“: der zweite Wochentag folgt auf den ersten */
const nach=(a,b)=>{let e=b.bis;if(b.wt)while(e<a.von)e=addD(e,7);return e};
/* Frist mit Vorwort: „bis Freitag“, „ab 3.5.“, „in 3 Wochen“, „von Mo bis Mi“. Liefert {n, s?, e?} oder null. */
function frist(w,i,h0){
 const f=k=>w[k]&&!w[k].fest?w[k].f:'';let j=i,vor=false,ab=false;
 if(f(i)==='von'||f(i)==='vom'){const a=zeit(w,i+1,h0,true);if(!a||a.s)return a?.s?{...a,n:a.n+1}:null;let k=i+1+a.n;if(!/^(bis|-|–)$/.test(f(k)))return null;k++;if(/^(zum|zur)$/.test(f(k)))k++;const b=zeit(w,k,h0,true);return b&&!b.s?reihe2(a.von,a.oj,nach(a,b),b.oj,k+b.n-i):null}
 if(f(j)==='ab'){ab=vor=true;j++}else{if(/^(fallig|faellig|spatestens|spaetestens|frist|deadline)$/.test(f(j))){j++;vor=true}if(/^(bis|am|im|in|zum|zur)$/.test(f(j))){
  if(f(j)==='in'){const n=zahl(f(j+1)),u=einheit(f(j+2));if(n&&u){const v=plus(h0,n,u);return v>'2100'?null:{n:j+3-i,e:v}}}j++;vor=true}}
 if(vor&&/^(zum|zur|zu|den|dem|der)$/.test(f(j)))j++;
 const a=zeit(w,j,h0,vor);if(!a)return null;const n=j+a.n-i;if(a.s)return{n,s:a.s,e:a.e};
 if(ab)return{n,s:a.von,oj:a.oj};
 if(/^(bis|-|–)$/.test(f(i+n))){let k=i+n+1;if(/^(zum|zur)$/.test(f(k)))k++;const b=zeit(w,k,h0,true);if(b&&!b.s){const r=reihe2(a.von,a.oj,nach(a,b),b.oj,k+b.n-i);if(r)return r}}
 return{n,e:a.bis,oj:a.oj}}
/* „2h“, „1,5 Stunden“, „90min“, „1:30 h“, „1 h 30 min“, „eine halbe Stunde“. Liefert {n, h}. */
function dauer(w,i,innen){
 const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f.replace(/\.$/,''):'',f=g(0),b=g(1),K=v=>+String(v).replace(',','.');let m,r=null;
 if(!innen&&/^(fur|fuer|ca|circa|etwa|rund|ungefahr)$/.test(f)){const d=dauer(w,i+1,true);return d&&{n:d.n+1,h:d.h}}
 if((m=/^(\d{1,3}(?:[.,]\d{1,2})?)(h|std|stunden?)$/.exec(f)))r={n:1,h:K(m[1])};else if((m=/^(\d{1,2})h([0-5]\d)$/.exec(f)))r={n:1,h:+m[1]+m[2]/60};else if((m=/^(\d{1,4})(min|minuten?)$/.exec(f)))r={n:1,h:m[1]/60,min:1};
 else if((m=/^(\d{1,2}):([0-5]\d)(h)?$/.exec(f))&&(m[3]||/^(h|std|stunden?)$/.test(b)))r={n:m[3]?1:2,h:+m[1]+m[2]/60};
 else if(/^(h|std|stunden?)$/.test(b)&&(/^\d{1,3}([.,]\d{1,2})?$/.test(f)||Object.hasOwn(ZW,f)))r={n:2,h:Object.hasOwn(ZW,f)?ZW[f]:K(f)};else if(/^(min|minuten?)$/.test(b)&&zahl(f))r={n:2,h:zahl(f)/60,min:1};
 else if(/^halben?$/.test(f)&&b==='stunde')r={n:2,h:.5};else if(/^eine[nr]?$/.test(f)&&/^halben?$/.test(b)&&g(2)==='stunde')r={n:3,h:.5};else if(/^(anderthalb|eineinhalb)$/.test(f)&&/^(stunden|std|h)$/.test(b))r={n:2,h:1.5};
 if(r&&!r.min){const d=dauer(w,i+r.n,true);if(d?.min&&d.h<1){r.n+=d.n;r.h+=d.h}}
 return r&&r.h>0&&r.h<=2000?r:null}
function kosten(w,i){const f=w[i].f,b=w[i+1]&&!w[i+1].fest?w[i+1].f:'',W=/^(€|eur|euro)$/;let m=/^([\d.]{1,11})(?:,(\d{1,2}))?(€|eur|euro)?$/.exec(f);if(!m||!m[3]&&!W.test(b))return null;
 const z=/^\d{1,3}(\.\d{3})+$/.test(m[1])?m[1].replace(/\./g,''):m[1];if(!/^\d{1,8}$/.test(z))return null;const c=+(z+'.'+(m[2]||0));return c>0?{n:m[3]?1:2,c}:null}

/* ==================== Schnelleingabe ====================
   lies() zerlegt eine Zeile. Was erkannt wird, kommt nach teile, alles Übrige bleibt Wort für Wort im Titel. */
const EINGANG='eingang';
const ohneZ=s=>s.replace(/["„“”»«]/g,'');
const zielListe=()=>memo('bd-zl',()=>{const l=[],go=x=>{if(ebene(x)<2){const z=falte(x.t);l.push({x,z,o:ohneZ(z).trim(),p:falte(pfad(x))});kids(x.id).forEach(go)}};kids('').forEach(go);return l});
/* Beste Ziele und Etappen zu einem Namen. Ziele vor Etappen, Offenes vor Erledigtem. Im eigenen Namen muss mindestens ein Wort passen. */
function zielSuche(q,n=6){const ws=worte(q);const r=[];for(const z of zielListe()){const p=ws.length?punkte(ws,z.z,z.p):[0,[]];if(p&&(!ws.length||p[1].length))r.push({...z,st:p[1],s:p[0]-(z.x.p?kids(z.x.id).length?6:14:0)-(parked(z.x)?25:0)-(done(z.x)?12:0)})}
 return r.sort((a,b)=>b.s-a.s).slice(0,n)}
const wName=()=>hat('nu')?FELD.nu.name.split(',')[0]:'Nutzen';
function lies(text,o={}){
 const h0=o.h0||today(),aus=o.aus||new Set(),teile=[],hinw=[],v={},frei=[];let txt=String(text).slice(0,3000),note='',wied=null,bisW=false;
 const nz=/(^|\s)\/\/(\s|$)/.exec(txt);if(nz&&!aus.has('n')){note=txt.slice(nz.index+nz[0].length).trim();txt=txt.slice(0,nz.index);if(note){v.n=note;teile.push({k:'n',art:'Notiz',wert:kurz(note,60),roh:'//'})}}
 const w=[...txt.matchAll(/\S+/g)].map(m=>({r:m[0],f:falte(m[0]).replace(/^[([]+(?=.)|(?<=.)[,;:!?)\]]+$/g,'')}));
 /* In Anführungszeichen wird nichts gedeutet */
 let zu=null,ab=0;w.forEach((a,i)=>{if(!zu){const q=/^[([]*(["„“»«])/.exec(a.r);if(q){const e={'"':'"','„':'“”"','“':'”“"','»':'«','«':'»'}[q[1]],r=a.r.slice(q[0].length);a.fest=true;if(![...e].some(c=>r.includes(c))){zu=e;ab=i}}}else{a.fest=true;if([...zu].some(c=>a.r.includes(c)))zu=null}});if(zu)for(let i=ab;i<w.length;i++)w[i].fest=false;
 const da=(i,n)=>w.slice(i,i+n).map(a=>a.r).join(' ');
 const dazu=(i,n,k,art,wert,setz)=>{const roh=da(i,n),key=k+':'+falte(roh);if(aus.has(key)){for(let j=0;j<n;j++)frei.push(w[i+j].r);return n}setz();teile.push({k:key,art,wert,roh});return n};
 const text1=(i,n,hin)=>{for(let j=0;j<n;j++)frei.push(w[i+j].r);if(hin)hinw.push(hin);return n};
 const eins=i=>{
  const a=w[i];if(a.fest)return 0;const r=a.r.replace(/[,;:!?)]+$/,''),f=a.f;let m;
  if(/^(https?:\/\/|obsidian:\/\/|mailto:|www\.)/i.test(r)&&on('verweise')){const u=linkRein(r);if(u){if(v.lk)return text1(i,1,{t:`Ein zweiter Link bleibt im Namen: ${kurz(r,40)}`});return dazu(i,1,'lk','Link',linkName(u),()=>{v.lk=u})}}
  if((m=/^#([\p{L}\d_][\p{L}\p{N}_/-]*)$/u.exec(r))&&/\p{L}/u.test(m[1])){if(!on('tags'))return text1(i,1,{t:`„${r}“ bleibt im Namen, weil Schlagworte ausgeschaltet sind.`,fn:'tags'});const t=P.rein(FELD.tg,m[1]),da=v.tg?v.tg.split(' '):[];if(m[1].length>30||da.length>19&&!da.includes(t))return text1(i,1,{t:`„${kurz(r,40)}“ bleibt im Namen. ${m[1].length>30?'Ein Schlagwort hat höchstens 30 Zeichen.':'Mehr als 20 Schlagworte gehen nicht.'}`});return dazu(i,1,'tg','Schlagwort','#'+t,()=>{v.tg=P.rein(FELD.tg,(v.tg||'')+' '+t)})}
  if((m=/^!(\d{1,2})$/.exec(r))){const n=+m[1];if(n<1||n>10)return text1(i,1,{t:`„${r}“ bleibt im Namen. Erlaubt sind !1 bis !10.`});if(!hat('nu'))return text1(i,1,P.FN.bewertung?{t:`„${r}“ bleibt im Namen, weil „${P.FN.bewertung.name}“ ausgeschaltet ist.`,fn:'bewertung'}:{t:`„${r}“ bleibt im Namen.`});if(v.nu)return text1(i,1);return dazu(i,1,'nu',wName(),n+' von 10',()=>{v.nu=n})}
  if(r[0]==='@'&&r.length>1&&!o.ohneZiel){const z=zielAt(i);if(z){if(v.ziel)return text1(i,z.n,{t:`Ein zweites Ziel bleibt im Namen: ${da(i,z.n)}`});return dazu(i,z.n,'p','Ziel',z.x.t,()=>{v.ziel=z.x.id})}return text1(i,1,{t:`Kein Ziel passt zu „${r}“. Es bleibt im Namen.`})}
  const wi=wieder(w,i);if(wi){if(!hat('rc'))return text1(i,wi.n,P.FN.wiederholen?{t:`„${da(i,wi.n)}“ bleibt im Namen, weil „${P.FN.wiederholen.name}“ ausgeschaltet ist.`,fn:'wiederholen'}:{t:`„${da(i,wi.n)}“ bleibt im Namen.`});const c=rcWert(wi);if(c&&!v.rc)return dazu(i,wi.n,'rc','Wiederholt sich',c.name,()=>{Object.assign(v,c.felder);wied=c});return text1(i,wi.n)}
  if(hat('pt')&&(m=uhr(w,i)))return v.pt?text1(i,m.n):dazu(i,m.n,'pt','Uhrzeit',m.pt+' Uhr',()=>{v.pt=m.pt})
  if(f==='in'&&w[i+1]&&w[i+2]&&zahl(w[i+1].f)&&/^(h|std|stunden?|min|minuten?)$/.test(w[i+2].f))return text1(i,3);
  const d=frist(w,i,h0);if(d){if(d.s&&v.s||d.e&&v.e)return text1(i,d.n,{t:`Ein zweiter Termin bleibt im Namen: ${da(i,d.n)}`});
   let e=d.e;if(e&&v.s&&!d.s&&e<v.s&&d.oj)for(let k=0;k<8&&e<v.s;k++)e=bau(+e.slice(0,4)+1,+e.slice(5,7),+e.slice(8))||e;if(e&&v.s&&!d.s&&e<v.s||d.s&&!e&&v.e&&d.s>v.e)return text1(i,d.n,{t:`„${da(i,d.n)}“ bleibt im Namen, weil das Ende sonst vor dem Beginn liegt.`});
   return dazu(i,d.n,'e',d.s?e?'Zeitraum':'Ab':'Bis',d.s?fDj(d.s)+(e?' bis '+fDj(e):''):fDj(e)+(nah(e)?`, ${nah(e)}`:''),()=>{if(d.s)v.s=d.s;if(e)v.e=e;if(f==='bis'&&!d.s)bisW=true})}
  const k=kosten(w,i);if(k)return v.c?text1(i,k.n):dazu(i,k.n,'c','Kosten',fE(k.c),()=>{v.c=k.c});
  const z=dauer(w,i);if(z)return v.h?text1(i,z.n,{t:`Eine zweite Dauer bleibt im Namen: ${da(i,z.n)}`}):dazu(i,z.n,'h','Stunden',fN(z.h,2)+' h',()=>{v.h=Math.round(z.h*100)/100});
  return 0};
 /* @Name, auch mit mehreren Wörtern: das längste genau passende Stück gewinnt, sonst das ähnlichste Ziel */
 const zielAt=i=>{const s=k=>ohneZ(da(i,k)).replace(/^@/,'').replace(/_/g,' ').replace(/[,;:!?)]+$/,'');const L=zielListe();
  for(let k=Math.min(12,w.length-i);k>0;k--){const q=falte(s(k)).trim();if(!q)continue;const g=L.find(z=>z.o===q);if(g)return{n:k,x:g.x};if(k>1&&q.length>3){const p=L.find(z=>z.o.startsWith(q)&&!BU.test(z.o[q.length]));if(p)return{n:k,x:p.x}}}
  const b=zielSuche(s(1),1)[0];return b&&b.s>=24?{n:1,x:b.x}:null};
 for(let i=0;i<w.length;){const n=eins(i);if(n)i+=n;else{frei.push(w[i].r);i++}}
 let t=frei.join(' ');if(teile.length)t=t.replace(/[\s,;:–-]+$/,'').replace(/^[\s,;:–-]+/,'');
 /* Eine Wiederholung ohne Termin beginnt am nächsten passenden Tag, „bis“ beendet dann die Wiederholung */
 let mehr=[];if(wied){if(bisW&&v.e&&hat('rb')){v.rb=v.e;delete v.e;const z=teile.find(z=>z.k.startsWith('e:'));if(z)z.art='Wiederholen bis'}if(!v.e){[v.e,...mehr]=wied.erst(v.s||h0);delete v.s}}
 if(v.pt&&v.e&&hat('pd'))v.pd=v.e;
 if(t.length>200){v.n=t+(v.n?'\n'+v.n:'');t=kurz(t.slice(0,199),199);hinw.push({t:'Der Name ist länger als 200 Zeichen. Der ganze Text steht in der Notiz.'})}
 return{t,v,teile,hinw,mehr}}
/* „um 15 Uhr“, „15:30 Uhr“, „um 9:15“ */
function uhr(w,i){let k=i,um=false;const g=j=>w[j]&&!w[j].fest?w[j].f:'';if(g(k)==='um'){um=true;k++}const m=/^([01]?\d|2[0-3])(?:[:.]([0-5]\d))?$/.exec(g(k));if(!m)return null;const u=g(k+1)==='uhr';if(!u&&!(um&&m[2]))return null;return{n:k-i+1+(u?1:0),pt:p2(+m[1])+':'+(m[2]||'00')}}
/* Übersetzt eine Wiederholung in die Felder des Moduls „heute“. erst(ab) liefert die ersten Termine, bei mehreren Wochentagen einen je Tag. */
function rcWert(z){
 const O=optn(FELD.rc),tage=z.tage||[],werk=tage.length===5&&tage.every((d,k)=>d===k)&&z.je===1,k=z.art==='t'?'tag':z.art==='m'?'monat':z.art==='j'?'jahr':werk?'werktag':'woche';if(!Object.hasOwn(O,k)||z.je>1&&!hat('rn'))return null;
 const an=(ab,d)=>{const v=addD(montag(ab),d);return v<ab?addD(v,7):v},E={t:['Tag','Tage','täglich'],w:['Woche','Wochen','wöchentlich'],m:['Monat','Monate','monatlich'],j:['Jahr','Jahre','jährlich']}[z.art],L=tage.map(d=>WTL[d]);
 return{felder:{rc:k,...(z.je>1?{rn:z.je}:{})},name:werk?'Montag bis Freitag':(z.je>1?`alle ${z.je} ${E[1]}`:E[2])+(L.length?' am '+L.join(' und '):'')+(L.length>1?`, das werden ${L.length} Schritte`:''),
  erst:ab=>werk?[wtag(ab)>4?an(ab,0):ab]:tage.length?tage.map(d=>an(ab,d)).sort():[ab]}}
/* „jeden Montag“, „täglich“, „alle 2 Wochen“, „werktags“: {n, art:'t|w|m|j', je, tage:[0..6]} */
function wieder(w,i){
 const g=k=>w[i+k]&&!w[i+k].fest?w[i+k].f:'',f=g(0),b=g(1);let m;
 if(/^(taglich|taeglich)$/.test(f))return{n:1,art:'t',je:1};if(/^(wochentlich|woechentlich)$/.test(f))return{n:1,art:'w',je:1};if(f==='monatlich')return{n:1,art:'m',je:1};if(/^(jahrlich|jaehrlich)$/.test(f))return{n:1,art:'j',je:1};
 if(f==='werktags')return{n:1,art:'w',je:1,tage:[0,1,2,3,4]};
 const ms=x=>WF.findIndex(d=>d+'s'===x);if(ms(f)>=0){const t=[ms(f)];let n=1;while(/^(und|,)$/.test(g(n))&&ms(g(n+1))>=0){t.push(ms(g(n+1)));n+=2}return{n,art:'w',je:1,tage:t}}
 if(f==='alle'&&zahl(b)>0&&einheit(g(2))){const u=einheit(g(2)),z=zahl(b);return z>99?null:u==='q'?{n:3,art:'m',je:z*3}:{n:3,art:u,je:z}}
 if(/^jede[nrsm]?$/.test(f)){let k=1,je=1;if(Object.hasOwn(OZ,b)){je=OZ[b];k=2}else if((m=/^([2-9]|1\d)\.$/.exec(b))){je=+m[1];k=2}
  const u=einheit(g(k));if(u)return u==='q'?{n:k+1,art:'m',je:je*3}:{n:k+1,art:u,je};if(g(k)==='werktag')return{n:k+1,art:'w',je:1,tage:[0,1,2,3,4]};
  const t=[];let n=k;for(;;){const d=w[i+n]&&!w[i+n].fest?wotag(w[i+n],true):-1;if(d<0)break;t.push(d);n++;if(g(n)==='und'&&w[i+n+1]&&wotag(w[i+n+1],true)>=0)n++;else if(!/,$/.test(w[i+n-1].r))break}
  return t.length?{n,art:'w',je,tage:[...new Set(t)].sort()}:null}
 return null}

/* ==================== Schlagworte ==================== */
P.field({id:'tg',fn:'tags',type:'tags',sec:'Schlagworte und Link',name:'Schlagworte',ph:'lernen unterwegs',help:'Mehrere mit Leerzeichen trennen.',wide:true,col:true,xl:'Schlagworte'});
const tagsVon=x=>x.tg?String(x.tg).split(' ').filter(Boolean):[];
/* [[Schlagwort, Anzahl]], häufige zuerst */
const alleTags=()=>memo('bd-tg',()=>{const m=new Map();for(const x of items())for(const t of tagsVon(x))m.set(t,(m.get(t)||0)+1);return[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'de'))});
/* Ein Schlagwort am Ziel gilt auch für alles darunter */
const hatTag=(x,t)=>[x,...anc(x)].some(y=>tagsVon(y).includes(t));
badge('tags',(x,wo)=>{if(!x.tg||wo==='zeitplan')return'';const l=tagsVon(x),n=wo==='ziele'?schmal()?1:2:4;return h`${l.slice(0,n).map(t=>h`<button type="button" class="bd-tg" data-act="bd.tagfilter" data-w="${t}" aria-pressed="${S.bdTg===t}" data-tip="${S.bdTg===t?'Filter lösen':'Nur #'+t+' zeigen'}">#${t}</button>`)}${l.length>n?h`<span class="mk" data-tip="${l.map(t=>'#'+t).join(' ')}">+${l.length-n}</span>`:''}`});
act('bd.tagfilter',b=>{const an=S.bdTg!==b.dataset.w;merk({bdTg:an?b.dataset.w:''});if(an&&!P.VIEW[S.v]?.filter)P.go('ziele')});
P.filter({fn:'tags',id:'bd-tags',test:x=>{const t=S.bdTg;return!t||(t==='-'?![x,...anc(x)].some(y=>y.tg):hatTag(x,t))},html:()=>{const l=alleTags(),t=S.bdTg||'';if(!l.length&&!t)return'';
 return h`<select class="f" id="bd-ft" aria-label="Schlagwort" data-chg="bd.ft"><option value="">Alle Schlagworte</option><option value="-"${t==='-'?h` selected`:''}>Ohne Schlagwort</option>${(t&&t!=='-'&&!l.some(z=>z[0]===t)?[[t,0],...l]:l).map(([w,n])=>h`<option value="${w}"${t===w?h` selected`:''}>#${w} (${n})</option>`)}<option value="*">Schlagworte verwalten</option></select>`}});
chg('bd.ft',e=>{if(e.value==='*'){e.value=S.bdTg||'';tagBlatt();return}merk({bdTg:e.value})});
function tagBlatt(){sheet({title:'Schlagworte',html:()=>{const l=alleTags();return l.length?h`<p class="mut mb">Ein Schlagwort an einem Ziel gilt beim Filtern auch für alles darunter.</p>${l.map(([t,n])=>h`<div class="bd-zl"><button type="button" class="ti" data-act="bd.tagzeig" data-w="${t}">#${t}</button><span class="due">${pl(n,'Eintrag','Einträge')}</span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.tagname" data-w="${t}">Umbenennen</button><button type="button" class="b klein bad" data-act="bd.tagweg" data-w="${t}">Entfernen</button></span></div>`)}`:h`<p>Noch keine Schlagworte. Schreibe in der Schnelleingabe zum Beispiel #lernen, oder öffne einen Eintrag und trage unter „Schlagworte und Link“ welche ein.</p>`}})}
act('bd.tags',()=>tagBlatt());act('bd.tagzeig',b=>{b.closest('dialog').close();merk({bdTg:b.dataset.w});if(!P.VIEW[S.v]?.filter)P.go('ziele')});
/* Ersetzt ein Schlagwort überall. Gibt es das neue schon am Eintrag, fallen beide zusammen. */
const tagTausch=(a,b)=>items().filter(x=>tagsVon(x).includes(a)).map(x=>[x.id,{...x,tg:P.rein(FELD.tg,tagsVon(x).map(t=>t===a?b:t).filter(Boolean).join(' '))}]);
act('bd.tagname',async b=>{const a=b.dataset.w,n=tagTausch(a,'').length,rg=recs('re/').filter(r=>r.tg===a).length;
 const w=await P.form({title:`#${a} umbenennen`,text:`Betrifft ${pl(n,'Eintrag','Einträge')}. Gibt es den neuen Namen schon, werden beide zusammengeführt.${rg?` ${pl(rg,'Regel nutzt','Regeln nutzen')} dieses Schlagwort. Passe sie danach an.`:''}`,fields:[{id:'t',name:'Neuer Name',type:'text',max:30,pflicht:true,wide:true}],values:{t:a},ok:'Umbenennen',check:w=>{const t=P.rein(FELD.tg,w.t);return!t||t.includes(' ')?'Bitte ein einzelnes Wort ohne Leerzeichen eingeben.':''}});
 if(!w)return;const t=P.rein(FELD.tg,w.t);if(t===a)return;if(S.bdTg===a){S.bdTg=t;keep()}const da=alleTags().some(z=>z[0]===t);save(tagTausch(a,t),da?`#${a} und #${t} zusammengeführt`:`#${a} heißt jetzt #${t}`)});
act('bd.tagweg',async b=>{const a=b.dataset.w,o=tagTausch(a,'');if(await P.ask({title:`#${a} entfernen`,text:`Das Schlagwort verschwindet von ${pl(o.length,'Eintrag','Einträgen')}. Die Einträge selbst bleiben.`,ok:'Entfernen',bad:true})){if(S.bdTg===a){S.bdTg='';keep()}save(o,`#${a} entfernt`)}});
/* Auswahl für einen Eintrag: antippen, Neues eintippen, zusammen übernehmen */
P.aktion({fn:'tags',id:'bd-tags',name:'Schlagworte setzen',run:x=>{const an=new Set(tagsVon(x));
 const inhalt=()=>h`<p class="mut mb">${x.t}</p><div class="chips" role="group" aria-label="Schlagworte">${[...new Set([...an,...alleTags().map(z=>z[0])])].slice(0,80).map(t=>h`<button type="button" class="b klein" data-act="bd.ts" data-w="${t}" aria-pressed="${an.has(t)}">#${t}</button>`)}</div>`;
 const b=sheet({title:'Schlagworte setzen',html:h`<form data-sub="bd.tsok"><div class="bd-tsl">${inhalt()}</div><label class="fe mt"><span>Neues Schlagwort</span><input class="f" name="neu" maxlength="200" autocomplete="off"></label><div class="row mt"><button type="submit" class="b pri">Übernehmen</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`});
 b.el.tagz={um(t){an.has(t)?an.delete(t):an.add(t);const f=P.fokus($('.bd-tsl',b.el));set($('.bd-tsl',b.el),inhalt());f()},ok(f){const v=it(x.id);b.close();if(v)patch(x.id,{tg:P.rein(FELD.tg,[...an].join(' ')+' '+f.elements.neu.value)},'Schlagworte gesetzt')}}}});
act('bd.ts',b=>b.closest('dialog').tagz.um(b.dataset.w));sub('bd.tsok',f=>f.closest('dialog').tagz.ok(f));

/* ==================== Verknüpfungen ==================== */
P.field({id:'lk',fn:'verweise',type:'text',max:1000,sec:'Schlagworte und Link',name:'Link',ph:'https://, Mailadresse oder [[Notiz]]',wide:true,col:true,xl:'Link'});
/* Macht aus einer Eingabe eine Adresse, die P.link öffnen darf, sonst '' */
function linkRein(v){
 v=String(v||'').trim().slice(0,1000);const o=/^\[\[([^[\]|]{1,300})(?:\|[^[\]]{0,300})?\]\]$/.exec(v);
 if(o){const va=opt('verweise.vault').trim();return va?P.okUrl(`obsidian://open?vault=${encodeURIComponent(va)}&file=${encodeURIComponent(o[1].trim())}`.replace(/'/g,'%27')):''}
 if(/^www\./i.test(v)||/^[\w.-]{1,200}\.[a-z]{2,12}(\/\S*)?$/i.test(v))v='https://'+v;else if(/^[^\s@:/<>]{1,100}@[\w.-]{1,150}\.[a-z]{2,12}$/i.test(v))v='mailto:'+v;
 return P.okUrl(v.replace(/ /g,'%20'))}
const linkName=u=>{try{if(/^mailto:/i.test(u))return decodeURIComponent(u.slice(7).split('?')[0]);if(/^obsidian:/i.test(u)){const f=/[?&]file=([^&]*)/.exec(u);return f?decodeURIComponent(f[1]).split('/').pop():'Obsidian'}return new URL(u).hostname.replace(/^www\./,'')}catch(_){return'Link'}};
const linkMark=x=>!x.lk?'':P.okUrl(x.lk)?h`<span class="bd-lk" data-tip="${kurz(x.lk,200)}">${P.link(x.lk,linkName(x.lk))}</span>`:h`<span class="mk warnt" data-tip="${kurz(x.lk,200)}\nDas ist keine Adresse, die sich öffnen lässt.">Link prüfen</span>`;
badge('verweise',(x,wo)=>['ziele','board'].includes(wo)?linkMark(x):'');hook('zeile','verweise',x=>linkMark(x));
hook('ops','verweise',ops=>{for(const[k,n]of ops)if(n&&n.lk&&!k.includes('/')){const r=linkRein(n.lk);if(r)n.lk=r}});
hook('pruefen','verweise',p=>!p.lk||linkRein(p.lk)?'':/^\[\[/.test(p.lk)?'Für [[Notiz]] fehlt der Name deines Vaults. Du trägst ihn unter „Funktionen“ bei „Verknüpfungen“ ein.':'Der Link lässt sich nicht öffnen. Erlaubt sind Adressen mit https://, Mailadressen und Notizen aus Obsidian.');
P.aktion({fn:'verweise',id:'bd-link',name:x=>'Link öffnen: '+kurz(linkName(x.lk),40),test:x=>!!P.okUrl(x.lk),run:x=>{const s=document.createElement('span');set(s,P.link(x.lk,'Link'));s.firstElementChild?.click()}});

/* ==================== Checkliste im Schritt ==================== */
/* Für neue Einträge ein Textfeld, danach übernimmt der Abschnitt im Eintrag mit Kästchen */
P.field({id:'cl',fn:'checkliste',type:'area',max:8000,sec:'Checkliste',name:'Punkte, einer je Zeile',nur:x=>!x.id,xl:'Checkliste'});
const CLN=200,CLM=8000,clAlle=v=>String(v||'').split(/\r?\n/).map(z=>{const m=/^\s*(?:[-*+]\s+)?\[([ xX/-])\]\s?(.*)$/.exec(z);return m?{an:/x/i.test(m[1]),t:m[2].trim()}:{an:false,t:z.replace(/^\s*[-*+]\s+/,'').trim()}}).filter(z=>z.t);
const clText=l=>l.map(z=>(z.an?'[x] ':'[ ] ')+z.t).join('\n');
/* Eine Checkliste fasst 200 Punkte und 8.000 Zeichen. Liefert, was hineinpasst, und den Rest. Gekürzt wird nie still: Der Rest kommt in die Notiz, oder es steht da, warum es nicht geht. */
const clTeilen=l=>{let n=0,i=0;for(;i<l.length&&i<CLN;i++){n+=l[i].t.length+5;if(n>CLM+1)break}return[l.slice(0,i),l.slice(i)]};
const clLies=v=>clTeilen(clAlle(v))[0],CLV='Eine Checkliste fasst 200 Punkte und 8.000 Zeichen. Das hier ist mehr, deshalb wurde nichts geändert.';
const clRest=l=>l.map(z=>(z.an?'- [x] ':'- ')+z.t).join('\n'),anNotiz=(n,t)=>n&&t?n+'\n'+t:n||t;
const clVon=x=>x.cl?clLies(x.cl):[];
/* Wer im Eintrag „Speichern“ drückt, ohne den getippten Punkt hinzuzufügen, meint ihn mit */
let clMit=null;
hook('ops','checkliste',ops=>{for(const[k,n]of ops)if(n&&!k.includes('/')){if(clMit&&clMit.id===k){n.cl=clMit.f(n.cl);clMit=null}if(!n.cl)continue;const[l,r]=clTeilen(clAlle(n.cl));n.cl=clText(l);if(r.length)n.n=anNotiz(n.n,clRest(r))}});
document.addEventListener('submit',e=>{if(e.target.id!=='edf')return;const s=$('#ed .bd-cw'),v=$('#bd-cn',s||e.target)?.value.trim(),r=s&&$('.bd-ct',s);clMit=s&&(v||r)?{id:s.dataset.id,f:r?()=>r.value:cl=>(cl?cl+'\n':'')+v}:null},true);
document.addEventListener('submit',()=>{const m=clMit;clMit=null;if(m&&!$('#ed').open&&it(m.id))patch(m.id,{cl:m.f(it(m.id).cl)},'Gespeichert')});
const clPunkte=(x,l)=>l.map((z,i)=>h`<label class="bd-cp${z.an?' done':''}"><input type="checkbox" class="kl" data-chg="bd.cl" data-id="${x.id}" data-i="${i}" data-k="cl${i}|${x.id}"${z.an?h` checked`:''}${P.dis()}><span>${z.t}</span></label>`);
badge('checkliste',(x,wo)=>{const l=clVon(x);if(!l.length||wo==='zeitplan')return'';const n=l.filter(z=>z.an).length,auf=!!S.bdCa?.[x.id];
 return h`<button type="button" class="mk bd-cz${n===l.length?' gutt':''}" data-act="bd.clauf" data-id="${x.id}" data-k="cz${x.id}" aria-expanded="${auf}" aria-label="Checkliste, ${n} von ${l.length} erledigt" data-tip="Checkliste ${auf?'zuklappen':'aufklappen'}">${n}/${l.length}</button>${auf?h`<span class="bd-cl" role="group" aria-label="Checkliste">${clPunkte(x,l)}</span>`:''}`});
act('bd.clauf',b=>{const m={...(S.bdCa||{})},i=b.dataset.id;m[i]?delete m[i]:m[i]=1;merk({bdCa:m})});
chg('bd.cl',e=>{const x=it(e.dataset.id),l=x?clVon(x):[],z=l[+e.dataset.i];if(!z)return;z.an=e.checked;patch(x.id,{cl:clText(l)},z.an?'Punkt abgehakt':'Punkt wieder offen')});
P.column({fn:'checkliste',id:'bd-cl',name:'Checkliste',html:x=>{const l=clVon(x);return l.length?h`<span class="mut">${l.filter(z=>z.an).length} von ${l.length}</span>`:''},sort:x=>clVon(x).filter(z=>!z.an).length});
let clRoh='';
const clTeil=x=>{const l=clVon(x),n=l.filter(z=>z.an).length;return h`<h3>Checkliste${l.length?h` <span class="mut">${n} von ${l.length} erledigt</span>`:''}</h3>
 ${clRoh===x.id?h`<label class="fe"><span>Ein Punkt je Zeile, Erledigtes mit [x]</span><textarea class="f bd-ct" rows="${clamp(l.length+1,4,12)}">${x.cl||''}</textarea></label><p class="bad" role="alert" data-clv></p><div class="row mt"><button type="button" class="b klein pri" data-act="bd.clroh" data-id="${x.id}" data-w="ok">Übernehmen</button><button type="button" class="b klein" data-act="bd.clroh" data-id="${x.id}">Abbrechen</button></div>`
 :h`${l.map((z,i)=>h`<div class="bd-cr">${clPunkte(x,l)[i]}<button type="button" class="zu" data-act="bd.clweg" data-id="${x.id}" data-i="${i}" aria-label="${z.t} entfernen"${P.dis()}></button></div>`)}<div class="row bd-cn"><input class="f" id="bd-cn" data-id="${x.id}" placeholder="${l.length?'Weiterer Punkt':'Erster Punkt, zum Beispiel Unterlagen kopieren'}" aria-label="Neuer Punkt" autocomplete="off"${P.dis()}><button type="button" class="b" data-act="bd.cldazu" data-id="${x.id}"${P.dis()}>Hinzufügen</button>${l.length?h`<button type="button" class="b klein" data-act="bd.clroh" data-id="${x.id}" data-w="an">Als Text bearbeiten</button>`:''}</div><p class="bad" role="alert" data-clv></p>`}`};
slot('dialog','checkliste',x=>{clRoh='';return kids(x.id).length&&!x.cl?'':h`<section class="bd-cw" data-id="${x.id}">${clTeil(x)}</section>`});
const clNeu=()=>{const s=$('#ed .bd-cw'),x=s&&it(s.dataset.id);if(!x)return;const f=P.fokus(s),v=$('#bd-cn',s)?.value||'';set(s,clTeil(x));const i=$('#bd-cn',s);if(i&&v)i.value=v;f()};
hook('saved','checkliste',()=>{if($('#ed').open&&!$('#ed .bd-ct'))clNeu()});
/* Mehrere Zeilen auf einmal werden mehrere Punkte */
const clVoll=()=>{const e=$('#ed [data-clv]');if(e){e.textContent=CLV;e.scrollIntoView({block:'nearest'})}return false};
const clDazu=(id,text)=>{const x=it(id),n=clAlle(text);if(!x||!n.length)return false;const l=[...clVon(x),...n];if(clTeilen(l)[1].length)return clVoll();return patch(id,{cl:clText(l)},n.length>1?`${n.length} Punkte hinzugefügt`:'Punkt hinzugefügt')};
/* Das Feld wird erst geleert, wenn der Punkt gespeichert ist */
const clFeld=(id,text,i=$('#bd-cn'))=>{const v=i.value;i.value='';if(!clDazu(id,text??v)){const j=$('#bd-cn');if(j)j.value=v}$('#bd-cn')?.focus()};
act('bd.cldazu',b=>clFeld(b.dataset.id));
act('bd.clweg',b=>{const x=it(b.dataset.id),l=x?clVon(x):[];l.splice(+b.dataset.i,1);if(x)patch(x.id,{cl:clText(l)},'Punkt entfernt')});
act('bd.clroh',b=>{const x=it(b.dataset.id),t=$('#ed .bd-ct');if(!x)return;if(b.dataset.w==='ok'&&t){const[l,r]=clTeilen(clAlle(t.value));if(r.length)return clVoll();clRoh='';patch(x.id,{cl:clText(l)},'Checkliste geändert')}else clRoh=b.dataset.w==='an'?x.id:'';clNeu();(clRoh?$('#ed .bd-ct'):$('#bd-cn'))?.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bd-cn'&&!e.isComposing){e.preventDefault();e.stopPropagation();clFeld(e.target.dataset.id)}});
document.addEventListener('paste',e=>{if(e.target.id!=='bd-cn')return;const t=e.clipboardData?.getData('text/plain')||'';if(!/\n/.test(t.trim()))return;e.preventDefault();clFeld(e.target.dataset.id,t)});

/* ==================== Erledigtes ausblenden ==================== */
P.filter({fn:'ohnefertig',id:'bd-of',test:x=>!S.bdOf||!done(x),html:()=>h`<label class="chk"><input type="checkbox" id="bd-of" data-chg="bd.of"${S.bdOf?h` checked`:''}>Erledigtes ausblenden</label>`});
chg('bd.of',e=>merk({bdOf:e.checked?1:0}));

/* ==================== Runder Knopf: eingeben und suchen ====================
   Ein Fenster mit einer Zeile und zwei Arten: „Neu anlegen“ (schnell) und „Suchen“ (befehle). Beide teilen sich den Text. */
let pal=null,wahl=null;
const palArten=()=>({...(on('schnell')?{neu:'Neu anlegen'}:{}),...(on('befehle')?{such:'Suchen'}:{})});
slot('schwebend','',()=>{if(wahlDa())return wahlLeiste();const a=palArten(),n=Object.keys(a);if(!n.length||!P.loaded)return'';const t=n.length>1?'Neu anlegen oder suchen':n[0]==='neu'?'Schnell anlegen':'Suchen';
 return h`<button type="button" class="bd-fab${n[0]==='neu'?'':' su'}" data-act="bd.auf" data-k="fab" aria-label="${t}" data-tip="${t}${on('kuerzel')&&on('schnell')?'\nTaste N':''}${on('befehle')?'\nSuche mit Strg+K':''}"></button>`});
/* „Neuer Eintrag“ in der Kopfzeile öffnet dasselbe Fenster, das volle Formular steht darin unter „Alle Felder“ */
hook('neu','schnell',()=>palAuf('neu'));
act('bd.auf',()=>palAuf(Object.keys(palArten())[0]));act('bd.such',()=>palAuf('such'));act('bd.neu',()=>palAuf('neu'));
/* Knopf und Auswahlleiste weichen anderen schwebenden Leisten aus, zum Beispiel der laufenden Zeit. Der Knopf steigt über eine Meldung, die Meldung über die Auswahlleiste. */
const ausweichen=()=>{const s=$('#schwebend'),f=s&&$('.bd-fab,.bd-wb',s);if(!f)return;const R=document.documentElement.style,wb=f.matches('.bd-wb'),hoch=r=>Math.ceil(innerHeight-r.top),px=(k,v)=>R.setProperty(k,v+'px'),m=$('#toast'),t=m.getBoundingClientRect();
 let o=0;for(const e of s.children)if(e!==f){const r=e.getBoundingClientRect();if(r.height>0&&r.height<innerHeight/2&&r.top>innerHeight/2&&(wb||r.right>innerWidth-92))o=Math.max(o,hoch(r))}px('--bd-u',o);
 if(wb)px('--bd-w',hoch(f.getBoundingClientRect()));px('--bd-t',!wb&&!m.hidden&&t.height&&t.top>innerHeight/2&&t.right>f.getBoundingClientRect().left-6?hoch(t):0)};
hook('draw','',ausweichen);addEventListener('resize',ausweichen);hook('start','',()=>new ResizeObserver(ausweichen).observe($('#toast')));
/* Was getippt, aber noch nicht angelegt ist, bleibt stehen, wenn das Fenster aus Versehen zugeht. Nur auf diesem Gerät. */
const entwurf=t=>{t=t.trim()?t:undefined;if(S.bdEw!==t){S.bdEw=t;keep()}};
const palMerk=p=>{const q=p.art==='neu'?p.q:p.nq||'';if(!p.weg&&(q.trim()||p.ew&&p.art==='neu'))entwurf(q)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pal)palMerk(pal)});
function palAuf(art,o={}){
 const A=palArten();if(!Object.hasOwn(A,art))art=Object.keys(A)[0];if(!art)return;
 if(pal?.bl?.el.open){if(o.q!==undefined)pal.q=pal.i.value=o.q;Object.assign(pal,o.z||{});palArt(art);pal.i.select();return}
 if($('dialog[open]'))return;
 const p=pal={art,q:o.q||'',l:[],sel:0,akt:null,aus:new Set(),ziel:null,b:'',vals:{},vor:[],vi:0,zu:'',meld:'',fest:!!o.z,...(o.z||{})};
 p.bl=sheet({title:'Eingeben und suchen',cls:'bd-pal',onClose:()=>{visualViewport?.removeEventListener('resize',mass);visualViewport?.removeEventListener('scroll',mass);palMerk(p);if(pal===p)pal=null},
  html:h`<input class="f" id="bd-q" type="text" autofocus autocomplete="off" autocapitalize="sentences" spellcheck="false" maxlength="3000" value="${p.q}" data-inp="bd.q"><div id="bd-erg" role="listbox" aria-label="Treffer"></div><div id="bd-neu"></div>`});
 const el=p.bl.el,mass=()=>{const v=visualViewport;if(v){el.style.setProperty('--bd-h',Math.round(v.height)+'px');el.style.setProperty('--bd-o',Math.round(v.offsetTop)+'px')}};mass();visualViewport?.addEventListener('resize',mass);visualViewport?.addEventListener('scroll',mass);
 p.i=$('#bd-q',el);p.kopf=document.createElement('div');p.kopf.className='bd-ps';$('.bk',el).insertBefore(p.kopf,$('.bk .zu',el));
 el.addEventListener('keydown',palTaste);el.addEventListener('pointermove',e=>{const z=e.pointerType!=='touch'&&(e.movementX||e.movementY)&&e.target.closest('.bd-op');if(z&&+z.dataset.i!==p.sel)palWahl(+z.dataset.i,false)});
 palArt(art);p.i.focus();if(p.q&&!p.alt)p.i.setSelectionRange(p.q.length,p.q.length)}
function palArt(art){const p=pal,i=p.i,A=palArten();p.art=art;p.akt=null;p.sel=0;
 set(p.kopf,Object.keys(A).length>1?seg('bd.art',A,art,'Was möchtest du tun'):h`<b>${A[art]}</b>`);
 const s=art==='such';i.placeholder=s?'Eintrag, Ansicht oder Befehl':'Was ist zu tun?';i.setAttribute('aria-label',s?'Suchen':'Neuer Eintrag in einer Zeile');i.setAttribute('enterkeyhint',s?'go':'done');
 for(const[k,v]of Object.entries({role:'combobox','aria-expanded':'true','aria-controls':'bd-erg','aria-autocomplete':'list'}))s?i.setAttribute(k,v):i.removeAttribute(k);if(!s)i.removeAttribute('aria-activedescendant');
 $('#bd-erg').hidden=!s;$('#bd-neu').hidden=s;if(!s&&!p.q&&!p.fest&&typeof S.bdEw==='string'&&S.bdEw){p.q=i.value=S.bdEw;p.ew=p.alt=true;i.select()}palNeu()}
const palNeu=()=>{if(pal)pal.art==='such'?palSuche():palZeile()};
act('bd.art',b=>{palArt(b.dataset.w);pal.i.focus()});
inp('bd.q',e=>{if(!pal)return;pal.q=e.value;pal.sel=0;pal.zu='';pal.meld='';pal.alt=false;palNeu()});
/* Kommen Daten vom anderen Gerät, während das Fenster offen ist */
hook('draw','',()=>{if(pal&&!pal.akt)palNeu()});

/* ---- Suchen ---- */
const index=()=>memo('bd-ix',()=>items().map(x=>({x,z:falte(x.t),p:falte(pfad(x)+' '+(x.tg?'#'+x.tg.split(' ').join(' #'):'')),ab:done(x)?14:parked(x)?20:x.p?0:-5})));
function befehlListe(){
 const l=[],b=(name,run,sub='',k='')=>l.push({name,run,sub,k});
 for(const c of P.aktiv(P.CMD))b(c.name,c.run);
 b('Neuer Eintrag mit allen Feldern',()=>P.openEd(null));
 if(P.undo.length)b('Rückgängig: '+(P.undo[P.undo.length-1].label||'letzte Änderung'),P.doUndo,'','Strg+Z');if(P.redo.length)b('Wiederherstellen: '+(P.redo[P.redo.length-1].label||'letzte Änderung'),P.doRedo,'','Strg+Y');
 if(S.q||S.a||S.y||S.bdTg)b('Suche und Filter zurücksetzen',()=>{S.bdTg='';filtern({q:'',a:'',y:''})});
 b(S.p?'Geparktes ausblenden':'Geparktes zeigen',()=>filtern({p:!S.p}));if(on('ohnefertig'))b(S.bdOf?'Erledigtes wieder zeigen':'Erledigtes ausblenden',()=>merk({bdOf:S.bdOf?0:1}));
 for(const[k,t]of Object.entries(AREA))if(S.a!==k)b(`Nur ${t} zeigen`,()=>{filtern({a:k});if(!P.VIEW[S.v]?.filter)P.go('ziele')},'Filter nach Bereich');
 b('Alle Ziele aufklappen',()=>{for(const x of items())if(kids(x.id).length)S.open[x.id]=1;keep();P.go('ziele');later()});b('Alle Ziele zuklappen',()=>{S.open={};keep();P.go('ziele');later()});
 b('Plan für Excel kopieren',()=>P.export.tsv());b('Plan als CSV-Datei laden',()=>P.export.csv());b('Termine für Kalender laden',()=>P.export.ics());b('Sicherung herunterladen',()=>$('#c-save').click());b('Speicher und Verbindung',()=>$('#mem').click());
 b('Funktionen ein- und ausschalten',()=>P.go('funktionen'));b('Anderen Look zeigen',()=>$('#lk').click());b(document.documentElement.dataset.mv==='aus'?'Bewegung einschalten':'Bewegung ausschalten',()=>$('#mv').click());
 return l}
const ansichtListe=()=>Object.values(P.NAV).flatMap(n=>P.views(n.id).map(i=>({name:P.VIEW[i].name,sub:P.VIEW[i].name===n.name?'':n.name,id:i})));
function palGruppen(q){
 const G=[],dazu=(name,l,max=99)=>{if(l.length)G.push({name,l:l.slice(0,max),s:Math.max(...l.map(z=>z.s||0))})},E=(x,st,s)=>({art:'e',x,name:x.t,sub:pfad(x)||AREA[area(x)],st,s,run:()=>{vorn('bdZl',x.id,8);P.openEd(x.id)}});
 const an=(l,f)=>l.sort((a,b)=>b.s-a.s).map(f),V=z=>({art:'v',name:z.name,sub:z.sub,st:z.st,s:z.s,run:()=>P.go(z.id),nach:z.id===S.v?h`<span class="due">hier</span>`:''}),B=z=>({art:'b',name:z.name,sub:z.sub,st:z.st,s:z.s,run:z.run,nach:z.k?h`<kbd>${z.k}</kbd>`:''});
 if(!q){const zl=(Array.isArray(S.bdZl)?S.bdZl:[]).map(it).filter(Boolean).slice(0,5);if(zl.length)dazu('Zuletzt geöffnet',zl.map(x=>E(x)));else dazu('Als Nächstes',P.s.naechste().slice(0,4).map(x=>E(x)));
  if(on('ansichten'))dazu('Gespeicherte Ansichten',anListe().map(a=>({art:'v',name:a.t,sub:P.VIEW[a.v]?.name,run:()=>anHol(a.id)})),6);dazu('Befehle',befehlListe().map(B),9);dazu('Ansichten',ansichtListe().map(V));return G}
 const ws=worte(q),zl=Array.isArray(S.bdZl)?S.bdZl:[],pass=(l,plusP,text)=>{const r=[];for(const z of l){const p=punkte(ws,falte(z.name),text?falte(text(z)||''):'');if(p)r.push({...z,st:p[1],s:p[0]+plusP})}return r};
 let e=[];for(const z of index()){const p=punkte(ws,z.z,z.p);if(p){const k=zl.indexOf(z.x.id);e.push({x:z.x,st:p[1],s:p[0]-z.ab+(k<0?0:8-k)})}}
 let nahe=false;if(!e.length){const lang=ws.map(w=>w[0]);if(lang.some(w=>w.length>3)){for(const z of index()){const W=z.z.split(/[^\p{L}\p{N}]+/u);if(lang.every(w=>W.some(t=>t===w||t.startsWith(w)||w.length>3&&(fastGleich(w,t,w.length>7?2:1)||t.length>w.length&&fastGleich(w,t.slice(0,w.length),1)))))e.push({x:z.x,st:[],s:30-z.ab/4})}nahe=e.length>0}}
 const n=e.length;dazu(nahe?'Ähnlich geschrieben':'Einträge',an(e,z=>E(z.x,z.st,z.s)),8);
 dazu('Ansichten',an(pass(ansichtListe(),6),V),5);if(on('ansichten'))dazu('Gespeicherte Ansichten',an(pass(anListe().map(a=>({...a,name:a.t})),6),a=>({art:'v',name:a.name,st:a.st,s:a.s,run:()=>anHol(a.id)})),5);
 dazu('Befehle',an(pass(befehlListe(),2),B),6);
 dazu('Funktionen',an(pass(Object.values(P.FN),-14,q.length>2?f=>f.text:null),f=>({art:'f',name:f.name,sub:f.text,st:f.st,s:f.s,nach:h`<span class="due${P.swi(f)?' gut':''}">${P.swi(f)?'an':'aus'}</span>`,run:()=>P.schalte([f.id],!P.swi(f)),wort:P.swi(f)?'Ausschalten':'Einschalten'})),4);
 G.sort((a,b)=>b.s-a.s);const ql=q.trim().toLowerCase(),m=n>8?items().filter(x=>P.s.treffer(x,ql)).length:0,mehr=[];
 if(m)mehr.push({art:'b',name:`Alle Treffer für „${kurz(q.trim(),30)}“ in den Zielen zeigen`,run:()=>{filtern({q:q.trim()});P.go('ziele')}});
 if(on('schnell'))mehr.push({art:'n',name:`„${kurz(q.trim(),50)}“ neu anlegen`,bleibt:true,run:()=>{palArt('neu');pal.i.focus()}});
 if(mehr.length)G.push({name:G.length?'Außerdem':'Nichts gefunden',l:mehr});return G}
/* Was sich mit einem Eintrag tun lässt */
function palAktionen(x){const l=[{name:'Öffnen',run:()=>P.openEd(x.id)}],f=done(x);
 if(!parked(x))l.push({name:f?'Wieder öffnen':kids(x.id).length?`Erledigt, mit ${desc(x).length} Unterpunkten`:'Erledigt',run:()=>P.setSt(x.id,f?'offen':'fertig')});
 l.push({name:'In den Zielen zeigen',run:()=>zeig(x.id)});if(ebene(x)<2)l.push({name:'Unterpunkt anlegen',bleibt:on('schnell'),run:()=>{if(!on('schnell'))return P.openEd(null,x.id);pal.ziel=x.id;pal.q=pal.i.value='';palArt('neu');pal.i.focus()}});
 return[...l,...P.aktionen(x).map(a=>({name:a.name,run:()=>a.run(x)}))].map(z=>({art:'b',...z}))}
function palSuche(){
 const p=pal,x=p.akt&&it(p.akt),q=p.q.trim();let G;
 if(x){const ws=worte(q);G=[{name:x.t,l:palAktionen(x).map(z=>{const r=ws.length?punkte(ws,falte(z.name)):[0,[]];return r&&{...z,st:r[1]}}).filter(Boolean)}]}else G=palGruppen(q);
 p.l=G.flatMap(g=>g.l);p.sel=clamp(p.sel,0,Math.max(0,p.l.length-1));let i=0;
 set($('#bd-erg'),h`${x?h`<button type="button" class="b klein bd-zk" data-act="bd.zurueck">Zurück zur Suche</button>`:''}${G.map(g=>h`<div role="group" aria-label="${g.name}"><p class="bd-og" aria-hidden="true">${g.name}</p>${g.l.map(z=>{const k=i++;return h`<div class="bd-op" role="option" id="bd-o${k}" aria-selected="${k===p.sel}" data-act="bd.op" data-i="${k}"${z.x?h` style="${col(z.x)}"`:''}>${z.x?h`<span class="pt"></span>`:h`<span class="bd-oi ${{v:'iv',f:'if',n:'in'}[z.art]||'ib'}" aria-hidden="true"></span>`}<span class="bd-on"><span>${hell(z.name,z.st)}</span>${z.sub?h`<small>${kurz(z.sub,110)}</small>`:''}</span>${z.x&&z.x.e?h`<span class="due${late(z.x)?' late':''}">${done(z.x)?'erledigt':fD(z.x.e)}</span>`:''}${z.nach||''}${z.x?h`<button type="button" class="bd-oa" tabindex="-1" data-act="bd.opakt" data-i="${k}" aria-label="Aktionen zu ${z.name}"></button>`:''}</div>`})}</div>`)}${p.l.length?'':h`<p class="mut">Nichts gefunden.</p>`}<p class="bd-hi">${x?'Enter führt aus, Esc geht zurück.':'Pfeiltasten wählen, Enter öffnet, Tab zeigt, was sich mit einem Eintrag tun lässt.'}</p>`);
 palWahl(p.sel)}
function palWahl(i,roll=true){const p=pal,e=$('#bd-erg');p.sel=i;for(const o of $$('.bd-op',e))o.setAttribute('aria-selected',+o.dataset.i===i);const o=$('#bd-o'+i);p.l.length?p.i.setAttribute('aria-activedescendant','bd-o'+i):p.i.removeAttribute('aria-activedescendant');if(roll&&o){if(!i)e.scrollTop=0;else o.scrollIntoView({block:'nearest'})}}
function palTu(i){const p=pal,z=p.l[i];if(!z)return;if(z.bleibt)return z.run();p.bl.close();z.run()}
const palInAkt=i=>{const p=pal,z=p.l[i];if(!z?.x)return false;p.akt=z.x.id;p.qv=p.q;p.sv=i;p.q=p.i.value='';p.sel=0;p.i.placeholder='Aktion suchen';palSuche();p.i.focus();return true};
const palRaus=()=>{const p=pal;p.akt=null;p.q=p.i.value=p.qv||'';p.sel=p.sv||0;p.i.placeholder='Eintrag, Ansicht oder Befehl';palSuche();p.i.focus()};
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

/* ---- Neu anlegen ---- */
/* Wohin kommt der Eintrag? Ein Ziel im Text gilt vor dem gewählten, dann die Einstellung. */
function wohin(p,r){const id=r.v.ziel||p.ziel,x=id?it(id):null;if(x&&ebene(x)<2)return{id:x.id,name:x.t,x};if(id===EINGANG)return{id,name:'Eingang'};if(id==='')return{id,name:'Eigenes Ziel'};
 const w=opt('schnell.wohin'),l=w==='zuletzt'&&letzteZiele()[0],e=it(EINGANG);if(l)return{id:l.id,name:l.t,x:l};if(w==='ziel'||e&&ebene(e)>1)return{id:'',name:'Eigenes Ziel'};return{id:EINGANG,name:e?e.t:'Eingang',x:e}}
const letzteZiele=()=>(Array.isArray(S.bdPl)?S.bdPl:[]).map(it).filter(x=>x&&ebene(x)<2&&!parked(x));
function palZeile(){
 const p=pal,i=p.i,bis=i.value.slice(0,i.selectionStart??i.value.length);p.nq=p.q;p.r=lies(p.q,{aus:p.aus});p.vor=[];p.vi=0;p.vt='';let m=/(^|\s)@([^@]{0,60})$/.exec(bis);
 if(m&&!m[2].endsWith(' ')){const q=m[2].replace(/["„“”]/g,'').replace(/_/g,' ');let l=q?zielSuche(q,6).filter(z=>z.s>=20):[...letzteZiele().map(x=>({x})),...kids('').filter(x=>!parked(x)&&!done(x)).map(x=>({x}))].filter((z,k,a)=>a.findIndex(y=>y.x===z.x)===k).slice(0,6);
  if(l.length&&falte(q)!==falte(l[0].x.t)){p.vt=m[2];p.va=m.index+m[1].length;p.vor=l.map(z=>({x:z.x,name:z.x.t,sub:pfad(z.x),st:z.st}))}}
 else if(on('tags')&&(m=/(^|\s)#([\p{L}\p{N}_/-]{0,30})$/u.exec(bis))){const q=falte(m[2]),l=alleTags().filter(([t])=>falte(t).startsWith(q)).slice(0,6);if(l.length&&!(m[2]&&l.some(([t])=>t===m[2].toLowerCase()))){p.vt='#'+m[2];p.va=m.index+m[1].length;p.vor=l.map(([t,n])=>({tag:t,name:'#'+t,sub:pl(n,'Eintrag','Einträge'),st:Array.from({length:q.length},(_,k)=>k+1)}))}}
 if(p.vt===p.zu&&p.zu)p.vor=[];p.ve=bis.length;palVor()}
const BSP=['Kapitel lesen morgen 2h','Unterlagen abgeben bis 3.5. #papierkram','Rechnungen prüfen in 2 Wochen 90min'];
const palVor=()=>{
 const p=pal,r=p.r,z=wohin(p,r),leer=!p.q.trim(),v={...p.vals,...r.v},wahlZ=[...new Map([z.x&&z.id!==EINGANG?[z.id,z.x]:null,...letzteZiele().map(x=>[x.id,x])].filter(Boolean)).values()].slice(0,schmal()?2:3);
 const kn=(id,t,an)=>h`<button type="button" class="b klein" data-act="bd.wohin" data-w="${id}" data-k="wo${id}" aria-pressed="${an}">${kurz(t,schmal()?22:30)}</button>`;
 const chip=(k,art,w)=>h`<span class="chip"><span><i>${art}</i> ${w}</span><button type="button" data-act="bd.chip" data-w="${k}" aria-label="${art} ${w} nicht übernehmen"></button></span>`;
 set($('#bd-neu'),h`${p.vor.length?h`<div class="bd-vl" role="listbox" aria-label="Vorschläge">${p.vor.map((o,i)=>h`<div class="bd-op" role="option" aria-selected="${i===p.vi}" data-act="bd.nimm" data-i="${i}"${o.x?h` style="${col(o.x)}"`:''}>${o.x?h`<span class="pt"></span>`:''}<span class="bd-on"><span>${hell(o.name,o.st)}</span>${o.sub?h`<small>${o.sub}</small>`:''}</span></div>`)}<p class="bd-hi">Enter übernimmt den Vorschlag, Esc schließt die Liste.</p></div>`:''}
 ${p.alt?h`<p class="bd-me alt"><span>Noch nicht angelegt</span><button type="button" class="b klein" data-act="bd.leer">Leeren</button></p>`:''}
 ${p.meld?h`<p class="bd-me" role="status"><span>${p.meld}</span><button type="button" class="b klein" data-act="bd.zuruecknehmen">Rückgängig</button></p>`:''}
 ${leer&&!Object.keys(p.vals).length?p.meld?'':h`<div class="bd-bs"><p class="mut">Schreib in einer Zeile, was zu tun ist. Datum, Stunden und Schlagworte dürfen dazwischen stehen.</p>${BSP.map((t,i)=>h`<button type="button" class="ti" data-act="bd.bsp" data-i="${i}">${t}</button>`)}</div>`
  :h`<div class="bd-vs" style="${z.x?col(z.x):col(p.b||S.a||'leben')}"><p class="bd-vt">${r.t||h`<span class="mut">Der Name fehlt noch</span>`}</p>${r.teile.length||p.vals.e?h`<div class="chips" aria-label="Verstanden als">${p.vals.e&&!r.v.e?chip('vals','Bis',fDj(p.vals.e)):''}${[...r.teile].sort((a,b)=>(a.k==='n')-(b.k==='n')).map(t=>chip(t.k,t.art,t.wert))}</div>`:''}${v.s&&v.e&&v.s>v.e?h`<p class="late">Der Beginn liegt nach dem Ende.</p>`:v.e&&v.e<today()?h`<p class="late">Das Datum liegt in der Vergangenheit.</p>`:''}${r.hinw.map(n=>h`<p class="mut bd-hn">${n.t}${n.fn?h` <button type="button" class="b klein" data-act="bd.fnan" data-w="${n.fn}">Einschalten</button>`:''}</p>`)}</div>`}
 <div class="bd-zi" role="group" aria-label="Kommt in"><span>Kommt in</span>${kn(EINGANG,it(EINGANG)?.t||'Eingang',z.id===EINGANG)}${wahlZ.filter(x=>x.id!==EINGANG).map(x=>kn(x.id,x.t,z.id===x.id))}${kn('','Eigenes Ziel',z.id==='')}<button type="button" class="b klein" data-act="bd.wohinwahl">Auswählen</button>${z.id===''?h`<select class="f" aria-label="Bereich" data-chg="bd.nb">${Object.entries(AREA).map(([k,t])=>h`<option value="${k}"${(p.b||S.a||'leben')===k?h` selected`:''}>${t}</option>`)}</select>`:''}</div>${z.x&&parked(z.x)&&z.id!==EINGANG?h`<p class="mut">„${z.name}“ ist geparkt. Der Eintrag erscheint erst mit „Geparktes zeigen“.</p>`:''}
 ${p.fehl?h`<p class="late" role="alert">${p.fehl}</p>`:''}
 <div class="row bd-kn"><button type="button" class="b pri" data-act="bd.anlegen">Anlegen</button><button type="button" class="b" data-act="bd.anlegen" data-w="1" data-tip="Umschalt und Enter">Anlegen und weiter</button><button type="button" class="b" data-act="bd.voll">Alle Felder</button></div>
 <div class="row bd-mehr">${on('listeneingabe')?h`<button type="button" class="b klein" data-act="bd.einf">Liste einfügen</button>`:''}${on('vorlagen')?h`<button type="button" class="b klein" data-act="bd.vorl">Vorlage einfügen</button>`:''}<details data-auf="bd-versteht"${P.auf('bd-versteht')}><summary>Was die Zeile versteht</summary><dl class="bd-dl">${versteht().map(([a,b])=>h`<dt>${a}</dt><dd>${b}</dd>`)}</dl></details></div>`);p.fehl=''};
const versteht=()=>[['Termin','heute, morgen, Freitag, 3.5., 3. Mai '+(+today().slice(0,4)+2)+', in 3 Wochen, Ende März, KW 12, Q3 '+(+today().slice(0,4)+1)],['Zeitraum','3.5. bis 10.5., ab Montag, von Mo bis Mi'],['Stunden','2h, 1,5 Stunden, 90min'],['Kosten','50 €'],...(on('tags')?[['Schlagwort','#lernen']]:[]),['Ziel','@ und die ersten Buchstaben'],...(hat('nu')?[[wName(),'!1 bis !10']]:[]),...(hat('rc')?[['Wiederholung','jeden Montag, täglich, alle 2 Wochen, monatlich']]:[]),...(hat('pt')?[['Uhrzeit','um 15 Uhr']]:[]),...(on('verweise')?[['Link','die ganze Adresse mit https://']]:[]),['Notiz','alles nach zwei Schrägstrichen: // Text'],['Wörtlich','„in Anführungszeichen“ wird nichts gedeutet']];
const palNimm=i=>{const p=pal,o=p.vor[i],t=p.i.value;if(!o)return;let a=t.slice(0,p.va),b=t.slice(p.ve);if(o.x){p.ziel=o.x.id;a=a.trimEnd()+(a.trim()?' ':'');b=b.trimStart()}else{a+=o.name+' ';b=b.trimStart()}p.q=p.i.value=a+b;p.i.focus();p.i.setSelectionRange(a.length,a.length);palZeile()};
act('bd.nimm',b=>palNimm(+b.dataset.i));act('bd.bsp',b=>{pal.q=pal.i.value=BSP[+b.dataset.i];pal.i.focus();palZeile()});
/* Ein Stück doch als Text behandeln */
act('bd.chip',b=>{const p=pal,k=b.dataset.w;if(k==='vals')p.vals={};else p.aus.add(k);p.i.focus();palZeile()});
act('bd.leer',()=>{const p=pal;p.q=p.i.value='';p.alt=false;p.aus.clear();entwurf('');p.i.focus();palZeile()});
act('bd.fnan',b=>P.schalte([b.dataset.w],true));act('bd.zuruecknehmen',()=>{P.doUndo();pal.meld='';pal.i.focus();palZeile()});chg('bd.nb',e=>{pal.b=e.value;palVor()});
/* Steht im Text schon ein @Ziel, ersetzt die Wahl es */
const zielSetzen=id=>{const p=pal,z=p.r.teile.find(t=>t.k.startsWith('p:'));if(z){p.q=p.q.replace(z.roh,'').replace(/ {2,}/g,' ').trim();p.i.value=p.q}p.ziel=id;palZeile()};
act('bd.wohin',b=>{zielSetzen(b.dataset.w===EINGANG&&!it(EINGANG)?EINGANG:b.dataset.w);if(!matchMedia('(pointer:coarse)').matches)pal.i.focus()});
act('bd.wohinwahl',async()=>{const r=await P.pick({title:'Wohin damit',filter:x=>ebene(x)<2});if(r&&pal)zielSetzen(r[0])});
act('bd.anlegen',b=>anlegen(!!b.dataset.w));
act('bd.voll',()=>{const p=pal,r=p.r,z=wohin(p,r),{ziel:_,...v}={...p.vals,...r.v},n=P.rev;palMerk(p);p.weg=true;p.bl.close();$('#ed').addEventListener('close',()=>{if(P.rev!==n)entwurf('')},{once:true});P.openEd(null,it(z.id)?z.id:'',{...v,t:r.t,...(z.id?{}:{b:p.b||S.a||'leben'})})});
/* Legt den Eingang an, falls es ihn noch nicht gibt, und holt ihn zurück, falls er geparkt oder erledigt ist */
const eingangOps=()=>{const e=it(EINGANG);return!e?[neu({id:EINGANG,t:'Eingang',b:'leben',n:'Hier sammelt sich, was du schnell notierst. Verschiebe es in ein Ziel, wenn du Zeit hast.'})]:e.st==='offen'||e.st==='laeuft'?[]:[[EINGANG,{...e,st:'offen'}]]};
function anlegen(weiter){
 const p=pal,r=p.r=lies(p.q,{aus:p.aus}),z=wohin(p,r),{ziel:_,...v}={...p.vals,...r.v};if(!r.t){p.fehl='Schreib noch dazu, was zu tun ist.';palVor();p.i.focus();return}
 if(v.s&&v.e&&v.s>v.e){p.fehl='Der Beginn liegt nach dem Ende. Ändere eines der beiden Daten.';palVor();p.i.focus();return}
 const ops=z.id===EINGANG?eingangOps():[],ts=[v.e||'',...r.mehr];for(const e of ts)ops.push(neu({...v,...(v.pd?{pd:e}:{}),e,t:r.t,p:z.id,b:z.id?'':p.b||S.a||'leben'},ops.length));
 const wo=z.id?`in „${kurz(z.name,30)}“`:'als eigenes Ziel';if(!save(ops,(ts.length>1?`${ts.length} Einträge angelegt `:'Angelegt ')+wo,{quiet:weiter}))return;
 if(z.id){S.open[z.id]=1;const x=it(z.id);if(x?.p)S.open[x.p]=1;if(z.id!==EINGANG)vorn('bdPl',z.id,6);else keep()}
 entwurf('');if(!weiter){p.weg=true;p.bl.close();return}
 p.meld=`Angelegt ${wo}: ${kurz(r.t,60)}${v.e?', bis '+fDj(v.e):''}`;p.q=p.i.value='';p.alt=false;p.aus.clear();p.i.focus();palZeile()}
/* Mehrere Zeilen einfügen: dafür gibt es die Vorschau der Liste */
document.addEventListener('paste',e=>{if(!pal||e.target!==pal.i||pal.art!=='neu'||!on('listeneingabe'))return;const t=e.clipboardData?.getData('text/plain')||'';if(t.trim().split(/\r?\n/).filter(z=>z.trim()).length<2&&t.length+pal.q.length<=3000)return;e.preventDefault();const p=pal,z=wohin(p,p.r);p.bl.close();einfBlatt(t,it(z.id)?z.id:undefined)});
P.hint({fn:'schnell',id:'bd-eingang',run:()=>{const e=it(EINGANG),n=e&&!parked(e)?kids(EINGANG).filter(x=>!done(x)).length:0;return n<3?[]:[{id:'bd-eingang',art:'Eingang',titel:`${n} Einträge warten im Eingang`,text:'Leg sie in ihre Ziele, dann zählen sie dort mit.',gewinn:20,go:()=>{S.open[EINGANG]=1;zeig(EINGANG)}}]}});

/* ==================== Liste einfügen ====================
   Überschriften und Einrückung ergeben die Ebenen. Ohne Spiegelstriche ist jede Zeile ein Eintrag,
   mit Spiegelstrichen gehören Zeilen ohne Strich als Notiz zum Punkt darüber. */
const LMAX=500,STZ={' ':'offen',x:'fertig',X:'fertig','/':'laeuft','-':'geparkt'};
const ohneMd=t=>{for(const z of['**','==','~~'])if(t.split(z).length>2)t=t.split(z).join('');return t.replace(/\s\^[a-z0-9-]{4,40}$/i,'').trim()};
/* Datumszeichen des Plugins Tasks und Felder für Dataview */
const TZ=[['e',/(?:\u{1F4C5}|\u{1F4C6}|\u{1F5D3})\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['e',/[[(]due::\s?(\d{4}-\d\d-\d\d)[\])]/],['s',/\u{1F6EB}\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['s',/[[(]start::\s?(\d{4}-\d\d-\d\d)[\])]/],['pd',/\u23F3\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['pd',/[[(]scheduled::\s?(\d{4}-\d\d-\d\d)[\])]/],['d',/\u2705\uFE0F?\s?(\d{4}-\d\d-\d\d)/u],['d',/[[(]completion::\s?(\d{4}-\d\d-\d\d)[\])]/]];
function zeileLies(t,deuten,oben){
 const v={};let mehr=[];for(const[k,re]of TZ){const m=re.exec(t);if(m&&okD(m[1])&&!v[k]&&(k!=='pd'||hat('pd'))){v[k]=m[1];t=t.replace(m[0],' ')}}
 if(on('verweise')){const a=/\[([^[\]]{1,300})\]\(([^()\s]{1,900})\)/.exec(t);if(a&&linkRein(a[2])){v.lk=linkRein(a[2]);t=t.replace(a[0],()=>a[1])}const o=/\[\[([^[\]|]{1,300})(?:\|([^[\]]{1,300}))?\]\]/.exec(t);if(o){const u=v.lk?'':linkRein(o[0]);if(u)v.lk=u;if(u||v.lk&&!o[2])t=t.replace(o[0],()=>o[2]||o[1])}}
 t=ohneMd(t).replace(/\s{2,}/g,' ');/* Steht schon ein Link oder Datum fest, bleibt ein zweites als Text im Namen. Was Unterpunkte hat, wiederholt sich nicht. */
 if(deuten&&t.length<=3000){const aus=new Set(),nein=(z,r)=>z.k.startsWith('rc:')?oben:z.k.startsWith('lk:')?v.lk&&r.v.lk!==v.lk:z.k.startsWith('e:')&&(v.e&&r.v.e&&r.v.e!==v.e||v.s&&r.v.s&&r.v.s!==v.s);let r,z,i=0;
  do{r=lies(t,{ohneZiel:true,aus});z=r.teile.filter(z=>nein(z,r));z.forEach(z=>aus.add(z.k))}while(z.length&&++i<20);if(r.t&&!z.length){t=r.t;mehr=r.mehr;const{ziel:_,...w}=r.v;Object.assign(v,{...w,...v})}}
 if(v.s&&v.e&&v.s>v.e){v.n=anNotiz('Beginn '+fD(v.s),v.n);v.s=''}
 if(t.length>200){v.n=anNotiz(t,v.n);t=kurz(t,199)}return{t,v,mehr}}
function listeLies(text,o={}){
 const L=String(text).slice(0,200000).split(/\r?\n/).map(z=>z.replace(/\t/g,'    ').trimEnd()),hin=[];let i=0;
 if(L[0]==='---'){const e=L.indexOf('---',1);if(e>0&&e<80){i=e+1;hin.push('Die Kopfdaten der Notiz sind ausgelassen.')}}
 const PU=/^(?:[-*+\u2022\u2013]|\d{1,3}[.)])\s+(.*)$/,z=[];for(;i<L.length;i++){const t=L[i].trim(),k=t.replace(/\s/g,'');if(!t||/^```\s*[\w+#.-]*$/.test(t)||k.length>2&&/^(-+|\*+|_+)$/.test(k)||/^(?:[-*+\u2022\u2013]|\d{1,3}[.)])?\s*(?:\[[ xX/-]?\])?$|^#{1,6}$/.test(t))continue;z.push({t,ein:L[i].length-L[i].trimStart().length,h:/^(#{1,6})\s+(.*)$/.exec(t),p:PU.exec(t),q:/^>\s?(.*)$/.exec(t)})}
 const strich=z.some(a=>a.p),st=[],kn=[];let zuviel=0;
 z.forEach((a,k)=>{if(zuviel){zuviel++;return}const vor=kn[kn.length-1],nx=z[k+1];let t=a.t,art='';
  if(a.h){t=a.h[2];while(st.length&&(!st[st.length-1].h||st[st.length-1].h>=a.h[1].length))st.pop();art=a.h[1].length}
  else if(a.q&&vor){vor.n=anNotiz(vor.n,a.q[1]);return}
  else if(strich&&!a.p&&!/^\[[ xX/-]\]\s/.test(t)){if(nx?.p&&nx.ein>=a.ein&&!(vor&&!vor.h&&a.ein>vor.ein)){while(st.length&&(!st[st.length-1].h||st[st.length-1].h>=7))st.pop();art=7}else if(vor){vor.n=anNotiz(vor.n,t);return}else art=7}
  else{if(a.p)t=a.p[1];while(st.length&&!st[st.length-1].h&&st[st.length-1].ein>=a.ein)st.pop()}
  if(kn.length>=LMAX){zuviel++;return}
  const m=/^\[([ xX/-])\]\s+(.*)$/.exec(t);if(m)t=m[2];st.push({h:art||0,ein:a.ein});kn.push({roh:t,tf:st.length-1,st:m?STZ[m[1]]:'offen',h:!!a.h,ein:a.ein,n:''})});
 if(String(text).length>200000)hin.push('Der Text ist zu lang, nach 200.000 Zeichen fehlt der Rest. Füge ihn danach ein.');if(zuviel)hin.push(`${pl(zuviel,'weitere Zeile passt','weitere Zeilen passen')} nicht mehr hinein. Füge den Rest danach ein.`);
 return{kn,hin,tief:Math.max(0,...kn.map(k=>k.tf))}}
/* Ordnet die Zeilen in den Plan ein. ziel: Eintrag oder '' für eigene Ziele. Was tiefer als ein Schritt liegt, wird Checkliste oder eigener Schritt. */
function listePlan(B,o){
 const x=o.ziel?it(o.ziel):null,basis=o.ziel?x?ebene(x)+1:1:0,r=[],cl=o.tief!=='flach'&&on('checkliste');let ausTf=99,letzter=null;const da=new Set((x?kids(x.id):o.ziel?[]:kids('')).map(k=>falte(k.t)));
 B.kn.forEach((k,i)=>{const drin=k.tf<=ausTf&&!o.aus.has(i);if(k.tf<=ausTf)ausTf=o.aus.has(i)?k.tf:99;let l=basis+k.tf;
  if(l>2&&cl&&letzter){const p={an:k.st==='fertig',t:ohneMd(k.roh)},zuviel=letzter.cl.length>=CLN||letzter.cz+p.t.length+5>CLM+1,n=[zuviel&&clRest([p]),k.n&&(zuviel?k.n:p.t+': '+k.n)].filter(Boolean).join('\n');
   /* Was nicht in die Checkliste passt, und Notizen zu einem Punkt, stehen in der Notiz des Schritts */
   if(drin){if(!zuviel){letzter.cl.push(p);letzter.cz+=p.t.length+5}letzter.v.n=anNotiz(letzter.v.n,n)}r.push({i,k,l:3,punkt:true,drin,t:p.t,v:n?{n}:{}});return}
  l=Math.min(l,2);const y={i,k,l,drin,...zeileLies(k.roh,o.deuten,l<2&&B.kn[i+1]?.tf>k.tf),cl:[],cz:0};if(k.n)y.v.n=anNotiz(y.v.n,k.n);y.doppelt=k.tf===0&&da.has(falte(y.t));if(l===2)letzter=y;else letzter=null;r.push(y)});
 /* „jeden Mo und Do“ werden zwei Schritte, jeder mit der ganzen Checkliste */
 for(let i=r.length-1;i>=0;i--){const y=r[i];if(!y.mehr?.length)continue;let j=i+1;while(r[j]?.punkt)j++;r.splice(j,0,...y.mehr.map(e=>({...y,mehr:[],v:{...y.v,e,...(y.v.pd?{pd:e}:{})}})))}
 return r}
let ei=null;
const einfPlan=()=>{const e=ei;e.B=listeLies(e.text);const z=e.ziel??(e.B.tief?'':EINGANG);e.zl=z;e.l=listePlan(e.B,{...e,ziel:z});return e};
const einfVorschau=()=>{const e=einfPlan(),l=e.l,d=l.filter(y=>y.drin&&!y.punkt),c=l.filter(y=>y.drin&&y.punkt).length,je=n=>d.filter(y=>y.l===n).length,dop=d.filter(y=>y.doppelt).length;e.n=d.length;
 set($('#bd-ev'),!l.length?h`<p class="mut">Hier siehst du, was aus deinem Text wird. Überschriften und Einrückungen ergeben die Ebenen, zum Beispiel:</p><pre class="bd-pr"># Fortbildung
## Grundlagen
- Kapitel 1 lesen morgen 2h
- [x] Buch besorgen
## Prüfung
- Termin buchen bis 3.5.</pre>`:h`<p>${pl(d.length,'Eintrag','Einträge')}: ${[[je(0),'Ziel','Ziele'],[je(1),'Etappe','Etappen'],[je(2),'Schritt','Schritte']].filter(z=>z[0]).map(z=>pl(...z)).join(', ')||'nichts ausgewählt'}${c?`, dazu ${pl(c,'Punkt','Punkte')} in Checklisten`:''}</p>${[...e.B.hin,dop?`${pl(dop,'Eintrag heißt','Einträge heißen')} wie etwas, das dort schon steht.`:''].filter(Boolean).map(t=>h`<p class="late">${t}</p>`)}<div class="bd-vb">${l.map(y=>h`<label class="bd-vr l${y.l}${y.drin?'':' aus'}${y.punkt?' pk':''}"><input type="checkbox" class="kl" data-chg="bd.eaus" value="${y.i}"${y.drin?h` checked`:''}><span><span>${y.t}</span>${y.k.st!=='offen'?h`<span class="mk">${y.punkt?'abgehakt':ST[y.k.st]}</span>`:''}${y.v.s?h`<span class="mk">ab ${fDj(y.v.s)}</span>`:''}${y.v.e?h`<span class="mk">bis ${fDj(y.v.e)}</span>`:''}${y.v.h?h`<span class="mk">${fN(y.v.h,2)} h</span>`:''}${y.v.c?h`<span class="mk">${fE(y.v.c)}</span>`:''}${y.v.tg?h`<span class="mk">${y.v.tg.split(' ').map(t=>'#'+t).join(' ')}</span>`:''}${y.v.lk?h`<span class="mk">Link</span>`:''}${y.v.n?h`<span class="mk">Notiz</span>`:''}${y.doppelt?h`<span class="mk warnt">gibt es schon</span>`:''}</span></label>`)}</div>`);
 const k=$('#bd-eo');k.disabled=!d.length;k.textContent=d.length?`${pl(d.length,'Eintrag','Einträge')} anlegen`:'Anlegen';$('#bd-ez').value=e.zl;$('#bd-etf').hidden=!l.some(y=>y.punkt)&&e.tief==='cl'};
let einfAlt='';
function einfBlatt(text='',ziel){
 /* Auch hier bleibt der Text stehen, wenn das Fenster aus Versehen zugeht. „Abbrechen“ verwirft ihn. */
 const alt=!text.trim()&&einfAlt;if(alt)text=alt;const e=ei={text,ziel,deuten:true,tief:on('checkliste')?'cl':'flach',aus:new Set()};
 sheet({title:'Liste einfügen',wide:true,cls:'bd-eb',onClose:()=>{if(ei===e)ei=null;if(e.weg)einfAlt='';else if(e.text.trim()||alt)einfAlt=e.text},html:h`<div class="bd-ei"><div>${alt?h`<p class="bd-me alt"><span>Noch nicht angelegt</span><button type="button" class="b klein" data-act="bd.eleer">Leeren</button></p>`:''}<label class="fe"><span>Dein Text, zum Beispiel aus einer Notiz</span><textarea class="f" id="bd-et" autofocus spellcheck="false" placeholder="Eine Zeile je Eintrag. Einrücken macht Unterpunkte." data-inp="bd.et">${text}</textarea></label>
 <div class="gitter mt"><label class="fe"><span>Kommt in</span><select class="f" id="bd-ez" data-chg="bd.ez"><option value="">Eigene Ziele</option><option value="${EINGANG}">${it(EINGANG)?.t||'Eingang'}</option>${kids('').filter(g=>g.id!==EINGANG).flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}">${x.p?'\u2003':''}${x.t}</option>`)}</select></label><label class="fe" id="bd-etf" hidden><span>Tiefere Ebenen werden</span><select class="f" data-chg="bd.etf"><option value="cl">Checkliste</option><option value="flach">Eigene Schritte</option></select></label><label class="chk wide"><input type="checkbox" data-chg="bd.ed" checked>Daten, Stunden und Schlagworte im Text erkennen</label></div></div><div id="bd-ev" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="button" class="b pri" id="bd-eo" data-act="bd.eok">Anlegen</button><button type="button" class="b" data-act="bd.eab">Abbrechen</button></div>`});if(alt)$('#bd-et').select();einfVorschau()}
act('bd.eab',b=>{if(ei)ei.weg=true;b.closest('dialog').close()});act('bd.eleer',b=>{b.closest('.bd-me').remove();ei.text=$('#bd-et').value='';ei.aus.clear();$('#bd-et').focus();einfVorschau()});
let eit=0;inp('bd.et',e=>{if(!ei)return;ei.text=e.value;ei.aus.clear();clearTimeout(eit);eit=setTimeout(()=>ei&&einfVorschau(),ei.text.length>4000?250:60)});
chg('bd.ez',e=>{ei.ziel=e.value;einfVorschau()});chg('bd.etf',e=>{ei.tief=e.value;einfVorschau()});chg('bd.ed',e=>{ei.deuten=e.checked;einfVorschau()});
chg('bd.eaus',e=>{const i=+e.value;e.checked?ei.aus.delete(i):ei.aus.add(i);const f=P.fokus($('#bd-ev')),b=$('.bd-vb').scrollTop;einfVorschau();$('.bd-vb').scrollTop=b;f()});
act('bd.eok',b=>{clearTimeout(eit);const e=einfPlan(),l=e.l.filter(y=>y.drin&&!y.punkt);if(!l.length)return;const ops=e.zl===EINGANG?eingangOps():[],pid=[e.zl||'','',''],auf=[];if(e.zl)pid.fill(e.zl);
 for(const y of l){const p=y.l?pid[y.l]||e.zl||'':'',o=neu({...y.v,t:y.t||'Ohne Titel',p,b:p?'':S.a||'leben',st:y.k.st,...(y.cl.length?{cl:clText(y.cl)}:{})},ops.length);ops.push(o);if(y.l<2){pid[y.l+1]=o[0];if(y.l===0)pid[2]=o[0];auf.push(o[0])}}
 b.closest('dialog').close();if(save(ops,`${pl(l.length,'Eintrag','Einträge')} angelegt`)){e.weg=true;for(const i of[...auf,e.zl])if(i)S.open[i]=1;const erst=ops.find(o=>o[0]!==EINGANG);if(erst)zeig(erst[0])}});
act('bd.einf',()=>{const q=pal?.art==='neu'?pal.q:'',z=pal?wohin(pal,pal.r||lies('')).id:undefined;if(q.trim()){pal.weg=true;entwurf('')}pal?.bl.close();einfBlatt(q,z&&it(z)&&z!==EINGANG?z:undefined)});
P.cmd({fn:'listeneingabe',name:'Liste einfügen',run:()=>einfBlatt()});

/* ==================== Termin verlegen ==================== */
/* art: 'f' fällig (Feld e), 'p' eingeplant (Feld pd). Läge der Beginn nach dem neuen Ende, wandert er mit und die Dauer bleibt. */
function verlege(id,art,d){const x=it(id);if(!x)return;if(art==='p')return patch(id,{pd:d},d?`Eingeplant für ${fDj(d)}`:'Nicht mehr eingeplant');
 return patch(id,{e:d,...(d&&x.s&&x.s>d?{s:x.e?addD(x.s,diffD(x.e,d)):d}:{})},d?`Verschoben auf ${fDj(d)}`:'Termin entfernt')}
function schiebBlatt(x,art='f'){
 /* Von einem Termin aus zählt „später“ ab diesem Tag, bei Überfälligem ab heute */
 const alt=(art==='p'?x.pd:x.e)||'',h0=today(),so=addD(montag(h0),6),l=[['Heute',h0],['Morgen',addD(h0,1)],['Ende der Woche',so],['Montag nächster Woche',addD(so,1)],...(alt>=h0?[['Eine Woche später',addD(alt,7)],['Zwei Wochen später',addD(alt,14)],['Einen Monat später',addM(alt,1)]]:[['In zwei Wochen',addD(h0,14)],['Ende des Monats',P.zr('m',h0).bis],['In einem Monat',addM(h0,1)]])].filter(([,d],i,a)=>d!==alt&&a.findIndex(z=>z[1]===d)===i);
 const b=sheet({title:alt?'Verschieben':'Termin setzen',cls:'menue',html:h`<p class="mb"><b>${x.t}</b><br><span class="mut">${alt?(art==='p'?'Eingeplant für ':'Fällig ')+fDl(alt):art==='p'?'Noch nicht eingeplant':'Noch ohne Termin'}${kids(x.id).length?'. Die Einträge darunter behalten ihre Termine.':''}</span></p>${l.map(([t,d])=>h`<button type="button" class="mz bd-mz" data-act="bd.schiebauf" data-id="${x.id}" data-a="${art}" data-w="${d}"><span>${t}</span><span class="due">${fDj(d)}</span></button>`)}<form class="bd-sf" data-sub="bd.schiebform" data-id="${x.id}" data-a="${art}"><input class="f" type="date" name="d" value="${alt||h0}" aria-label="Anderer Tag" required><button class="b pri" type="submit">Übernehmen</button></form>${alt?h`<button type="button" class="mz" data-act="bd.schiebauf" data-id="${x.id}" data-a="${art}" data-w="">${art==='p'?'Nicht mehr einplanen':'Termin entfernen'}</button>`:''}`});return b}
act('bd.schieb',b=>{const x=it(b.dataset.id);if(x)schiebBlatt(x,b.dataset.a)});
act('bd.schiebauf',b=>{const{id,a,w}=b.dataset;b.closest('dialog').close();verlege(id,a,okD(w))});
sub('bd.schiebform',f=>{const d=okD(f.elements.d.value);if(!d)return;const{id,a}=f.dataset;f.closest('dialog').close();verlege(id,a,d)});

/* ==================== Kalender ==================== */
const kalMonat=()=>{let m=/^\d{4}-(0[1-9]|1[0-2])$/.test(S.bdKm||'')?S.bdKm:today().slice(0,7);if(S.y&&m.slice(0,4)!==S.y)m=S.y+'-'+m.slice(5);return m};
/* Je Tag: f fällig, g eingeplant, e Enden, h Stunden. Wer für einen anderen Tag eingeplant ist, zählt mit seinen Stunden dort. */
function kalDaten(von,bis){
 const m=new Map(),T=d=>{let t=m.get(d);if(!t)m.set(d,t={f:[],g:[],e:[],h:0,ohne:0});return t},pd=hat('pd'),ph=hat('ph'),en=opt('kalender.ende');
 const zaehl=(t,x,n)=>{if(done(x)&&!x.h)return;n?t.h+=n:t.ohne++};
 for(const x of items()){const inE=x.e&&x.e>=von&&x.e<=bis,inP=pd&&x.pd&&x.pd>=von&&x.pd<=bis;if(!inE&&!inP)continue;const k=kids(x.id).length;if(k&&!(inE&&en)||!P.passt(x))continue;
  if(k){T(x.e).e.push(x);continue}if(inP&&x.pd!==x.e){const t=T(x.pd);t.g.push(x);zaehl(t,x,ph&&+x.ph||x.h)}if(inE){const t=T(x.e);t.f.push(x);if(!(pd&&x.pd&&x.pd!==x.e))zaehl(t,x,x.h)}}
 const o=(a,b)=>done(a)-done(b)||a.ord-b.ord;for(const t of m.values()){t.f.sort(o);t.g.sort(o);t.e.sort(o)}return m}
const LT={f:[],g:[],e:[],h:0,ohne:0},wocheH=mo=>{let s=0;for(let i=0;i<7;i++)s+=P.s.stundenAm(addD(mo,i))||0;return s};
const tagTitel=(d,t)=>[fDl(d),t.f.length&&pl(t.f.length,'fälliger Eintrag','fällige Einträge'),t.g.length&&`${t.g.length} eingeplant`,t.e.length&&pl(t.e.length,'Ende','Enden'),t.h&&fN(t.h)+(t.h===1?' Stunde':' Stunden')].filter(Boolean).join(', ');
function tagInhalt(d){const t=kalDaten(d,d).get(d)||LT,zl=(l,a,name)=>l.length?h`<h3 class="bd-h3">${name}</h3>${l.map(x=>h`<div class="bd-kz" data-zieh="bd-kal" data-id="${a}:${x.id}">${row(x,{wo:true,where:'kalender',due:false,nach:P.rw?h`<button type="button" class="b klein" data-act="bd.schieb" data-id="${x.id}" data-a="${a}" data-k="sb${a}${x.id}">Verschieben</button>`:''})}</div>`)}`:'';
 return h`${t.f.length||t.g.length||t.e.length?h`<p class="mut">${t.h?`${fN(t.h)} h an diesem Tag, in der Woche hast du ${fN(wocheH(montag(d)))} h.`:'Noch keine Stunden geschätzt.'}${t.ohne&&t.h?` ${pl(t.ohne,'Eintrag','Einträge')} ohne Schätzung.`:''}</p>`:h`<p class="mut">An diesem Tag steht nichts an.</p>`}${zl(t.f,'f','Fällig')}${zl(t.g,'p','Eingeplant')}${zl(t.e,'f','Hier endet')}${P.rw?h`<div class="row mt"><button type="button" class="b" data-act="bd.tagneu" data-w="${d}">Eintrag für diesen Tag</button></div>`:''}`}
const chev=(a,t,r)=>h`<button type="button" class="b bd-ch${r?' re':''}" data-act="${a}" data-w="${r?1:-1}" data-k="${a}${r}" aria-label="${t}"></button>`;
view({id:'kalender',fn:'kalender',gr:'plan',name:'Kalender',filter:true,html(){
 const M=kalMonat(),z=P.zr('m',M+'-01'),a=montag(z.von),e=addD(montag(z.bis),6),D=kalDaten(a,e),h0=today(),hd=schmal();
 let nF=0,nD=0,H=0,oh=0;for(const[d,t]of D)if(d>=z.von&&d<=z.bis){nF+=t.f.length+t.g.length;nD+=t.f.filter(done).length+t.g.filter(done).length;H+=t.h;oh+=t.ohne}
 const ms=[];for(let[v,b]=P.spanne();v<=b;v=addM(v,1))ms.push(v.slice(0,7));if(!ms.includes(M))ms.unshift(M);
 const wo=[];for(let v=a;v<=e;v=addD(v,7))wo.push(v);const tage=mo=>Array.from({length:7},(_,i)=>addD(mo,i));
 const kopf=h`<div class="kopf"><div class="row">${chev('bd.kalgeh','Voriger Monat',false)}<label class="bd-km"><span class="bd-vh">Monat</span><select class="f" id="bd-km" data-chg="bd.km">${ms.map(m=>h`<option value="${m}"${m===M?h` selected`:''}>${fMon(m+'-01')}</option>`)}</select></label>${chev('bd.kalgeh','Nächster Monat',true)}<button type="button" class="b" data-act="bd.kalgeh" data-w="0">Heute</button></div><span class="mut">${nF?`${pl(nF,'Schritt','Schritte')}, ${nD} erledigt${H?`, ${fN(H)} h`:''}${oh?`, ${oh} ohne Schätzung`:''}`:D.size?'Kein Schritt in diesem Monat':''}</span></div>`;
 let leer='';if(!D.size){const nx=items().filter(x=>x.e>z.bis&&P.passt(x)).map(x=>x.e).sort()[0];leer=h`<div class="bd-le"><p class="mut">In diesem Monat steht noch nichts.${P.rw?' Wähle einen Tag, um dort etwas einzutragen.':''}</p>${nx?h`<button type="button" class="b klein" data-act="bd.km" data-w="${nx.slice(0,7)}">Zum nächsten Termin im ${fMon(nx)}</button>`:''}</div>`}
 const T=d=>D.get(d)||LT,pz=(h1,w)=>w>0?Math.round(clamp(h1/w*100,0,100)):h1?100:0;
 if(hd){const s=okD(S.bdKt)&&S.bdKt.startsWith(M)?S.bdKt:h0.startsWith(M)?h0:[...D.keys()].filter(d=>d.startsWith(M)).sort()[0]||z.von;
  return h`${kopf}${leer}<div class="bd-kg" role="group" aria-label="${fMon(z.von)}">${WT.map(w=>h`<span class="bd-kw" aria-hidden="true">${w}</span>`)}${wo.flatMap(mo=>{const w=wocheH(mo);return tage(mo).map(d=>{const t=T(d),pt=[...t.e,...t.f,...t.g];return h`<button type="button" class="bd-hz${d.startsWith(M)?'':' aus'}${d===h0?' heu':''}" data-act="bd.kt" data-w="${d}" data-ablage="bd-kal" data-k="kt${d}" aria-pressed="${d===s}" aria-label="${tagTitel(d,t)}"><b>${+d.slice(8)}</b><span class="bd-pu">${pt.slice(0,4).map(x=>h`<i class="${done(x)?'ok':''}${t.g.includes(x)?' gp':''}" style="${col(x)}"></i>`)}</span>${t.h?h`<i class="bd-tb${t.h>w?' ov':''}" style="--p:${pz(t.h,w)}%"></i>`:''}</button>`})})}</div><section class="bd-kl"><h2>${fDl(s)}${s===h0?', heute':''}</h2>${tagInhalt(s)}</section>${ohneDatum()}`}
 const eintrag=(x,a,z1)=>h`<button type="button" class="bd-ke${z1}${done(x)?' ok':''}${late(x)&&a==='f'?' lt':''}" data-ed="${x.id}" data-zieh="bd-kal" data-id="${a}:${x.id}" data-k="ke${a}${x.id}" style="${col(x)}" data-tip="${x.t}\n${[pfad(x),z1===' gp'?'eingeplant'+(x.e?', fällig '+fDj(x.e):''):z1===' en'?'Ende':done(x)?'erledigt':late(x)?'überfällig':'fällig',x.h?fN(x.h)+' h':''].filter(Boolean).join('\n')}">${x.t}${late(x)&&a==='f'?h`<span class="bd-vh"> (überfällig)</span>`:''}</button>`;
 return h`${kopf}${leer}<table class="bd-ktb"><caption class="bd-vh">${fMon(z.von)}, ziehen verschiebt einen Eintrag auf einen anderen Tag</caption><thead><tr><th>KW</th>${WTL.map((w,i)=>h`<th><span class="bd-wl">${w}</span><span class="bd-wkz" aria-hidden="true">${WT[i]}</span></th>`)}</tr></thead><tbody>${wo.map(mo=>{const w=wocheH(mo),S1=sum(tage(mo),d=>T(d).h),ov=S1>w+.01;
  return h`<tr><th scope="row" data-tip="${S1?`${fN(S1)} h in dieser Woche, du hast ${fN(w)} h`:'Keine Stunden in dieser Woche'}"><b>${+kw(mo).slice(6)}</b>${S1?h`<span class="${ov?'late':''}">${fN(S1)} h</span>${ov?h`<small class="late">statt ${fN(w)}</small>`:''}`:''}</th>${tage(mo).map(d=>{const t=T(d),n=t.e.length+t.f.length+t.g.length,l=[...t.e.map(x=>eintrag(x,'f',' en')),...t.f.map(x=>eintrag(x,'f','')),...t.g.map(x=>eintrag(x,'p',' gp'))],mx=n>4?3:4;
   return h`<td class="${d.startsWith(M)?'':'aus'}${d===h0?' heu':''}${n<3?' we':''}" data-ablage="bd-kal" data-w="${d}" data-act="bd.tag"><div class="bd-tk"><button type="button" class="bd-tn" data-act="bd.tag" data-w="${d}" data-k="tn${d}" aria-label="${tagTitel(d,t)}">${+d.slice(8)}</button>${t.h?h`<span class="bd-th" data-tip="${fN(t.h)} h an diesem Tag, das sind ${fP(w?t.h/w*100:100)} deiner Stunden in dieser Woche">${fN(t.h)} h</span>`:''}</div>${t.h?h`<i class="bd-tb${t.h>w?' ov':''}" style="--p:${pz(t.h,w)}%"></i>`:''}${l.slice(0,mx)}${n>mx?h`<button type="button" class="bd-kme" data-act="bd.tag" data-w="${d}">${n-mx} weitere</button>`:''}</td>`})}</tr>`})}</tbody></table><p class="mut bd-kf">Gefüllt: fällig. Gestrichelt: eingeplant. Mit Rahmen: Ende eines Ziels oder einer Etappe. Der Balken zeigt die Stunden des Tages im Verhältnis zu deiner Woche. Ziehen verschiebt, ein Klick auf den Tag öffnet die Liste mit Knöpfen zum Verschieben.</p>${ohneDatum()}`}});
/* Schritte ohne Termin, zum Ziehen auf einen Tag oder mit Knopf */
const ohneDatum=()=>{const l=P.open().filter(x=>!x.e&&!(hat('pd')&&x.pd)&&P.passt(x));return l.length?h`<details class="mt" data-auf="bd-od"${P.auf('bd-od')}><summary>Ohne Termin: ${pl(l.length,'Schritt','Schritte')}</summary>${l.slice(0,60).map(x=>h`<div class="bd-kz" data-zieh="bd-kal" data-id="f:${x.id}">${row(x,{wo:true,where:'kalender',due:false,nach:P.rw?h`<button type="button" class="b klein" data-act="bd.schieb" data-id="${x.id}" data-a="f" data-k="so${x.id}">Termin setzen</button>`:''})}</div>`)}${l.length>60?h`<p class="mut">Die ersten 60. Ein Filter nach Bereich oder Suche zeigt weitere.</p>`:''}</details>`:''};
const kalGeh=m=>{S.bdKm=m;S.bdKt='';const y=m.slice(0,4);if(S.y&&y!==S.y)filtern({y:YRS.includes(y)?y:''});else merk({})};
act('bd.kalgeh',b=>kalGeh(+b.dataset.w?addM(kalMonat()+'-01',+b.dataset.w).slice(0,7):today().slice(0,7)));act('bd.km',b=>kalGeh(b.dataset.w));chg('bd.km',e=>kalGeh(e.value));
act('bd.kt',b=>{const d=b.dataset.w,m=d.slice(0,7);if(m!==kalMonat())kalGeh(m);merk({bdKt:d})});
act('bd.tag',(b,e)=>{if(e.target.closest('[data-ed]'))return;const d=b.dataset.w;sheet({title:fDl(d),html:()=>tagInhalt(d)})});
act('bd.tagneu',b=>{const d=b.dataset.w;b.closest('dialog')?.close();if(on('schnell'))palAuf('neu',{z:{vals:{e:d}}});else P.openEd(null,'',{e:d})});
P.drop('bd-kal',(id,d)=>{const[a,i]=[id[0],id.slice(2)];verlege(i,a==='p'?'p':'f',okD(d))});
document.addEventListener('keydown',e=>{const f=e.target;if(!f.matches?.('.bd-tn,.bd-hz'))return;const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!n)return;const l=$$(f.matches('.bd-tn')?'.bd-tn':'.bd-hz'),z=l[l.indexOf(f)+n];if(z){e.preventDefault();z.focus()}});

/* ==================== Zielrad ====================
   Ringe von innen nach außen: Bereiche, Ziele, Etappen, Schritte. Die Zeichnung ist nur für das Auge,
   die Liste daneben zeigt dasselbe und lässt sich mit Tastatur und Vorlesehilfe bedienen. */
const TAU=Math.PI*2,r2=v=>Math.round(v*100)/100;
const RART={w:'Gewicht',h:'Stunden',n:'Anzahl'};
/* Baum mit Anteilen: jeder Knoten liegt zwischen a und z auf einem Kreis von 0 bis 1. e: Ring (0 alles, 1 Bereich, 2 Ziel, 3 Etappe, 4 Schritt) */
function radBaum(art){
 const hs=P.steps().filter(x=>x.h).map(x=>x.h).sort((a,b)=>a-b),mitte=hs.length?hs[Math.floor(hs.length/2)]:1,gew=x=>Math.max(1e-6,+P.s.gewicht(x)||1),nach=new Map();let ohne=0,gleich=true;
 const kn=(x,e)=>{const k=e<4?kids(x.id).filter(y=>S.p||!parked(y)).map(y=>kn(y,e+1)).filter(Boolean):[];if(!k.length&&!P.passt(x))return null;const p=prog(x),blatt=!k.length,g=gew(x);if(e===2&&g!==1)gleich=false;
  const n={id:x.id,t:x.t,x,e,k,w:g,n:p.n||1,d:p.n?p.d:+(x.st==='fertig'),pc:p.n?p.pc:x.st==='fertig'?100:0};if(blatt&&art==='h'&&!x.h)ohne++;n.g=blatt?art==='h'?x.h||mitte:1:sum(k,y=>y.g);nach.set(n.id,n);return n};
 const wz={id:'',t:'Dein Plan',e:0,k:[]};
 for(const[b,t]of Object.entries(AREA)){const k=kids('').filter(x=>area(x)===b&&(S.p||!parked(x))).map(x=>kn(x,2)).filter(Boolean);if(!k.length)continue;const n={id:'b:'+b,b,t,e:1,k,g:sum(k,y=>y.g),w:sum(k,y=>y.w)};wz.k.push(n);nach.set(n.id,n)}
 wz.g=sum(wz.k,y=>y.g);for(const n of[wz,...wz.k]){const l=n.b?n.k:wz.k.flatMap(y=>y.k);n.n=sum(l,y=>y.n);n.d=sum(l,y=>y.d);n.pc=n.n?n.d/n.n*100:0}
 /* Nach Gewicht teilen sich Geschwister den Platz ihres Elternteils, sonst zählt die Summe darunter */
 const leg=(n,a,z)=>{n.a=a;n.z=z;const s=sum(n.k,y=>art==='w'?y.w:y.g);let v=a;for(const y of n.k){y.o=n;const b=v+(s?(art==='w'?y.w:y.g)/s:0)*(z-a);leg(y,v,b);v=b}};leg(wz,0,1);nach.set('',wz);
 return{wz,nach,ohne,mitte,gleich}}
/* Ringbreiten als Anteil des Radius, je nachdem wie viele Ringe zu sehen sind */
const RB={1:[.3,.94],2:[.23,.67,1],3:[.2,.57,.79,1],4:[.225,.325,.69,.845,1]};
/* Auf einem kleinen Rad stehen Ziele nur als Nummer. Der Platz geht an den Ring der Bereiche, damit deren Namen hineinpassen. */
const RBK={...RB,4:[.27,.42,.68,.84,1]};
const radTiefe=n=>n.k.length?1+Math.max(...n.k.map(radTiefe)):0;
function radLage(F,R){const n=clamp(radTiefe(F),1,4),b=(R<230?RBK:RB)[n],ring=k=>{const i=k-F.e;return i<=0?[0,i===0?b[0]*R:0]:i>n?[R,R]:[b[i-1]*R+(i>1?1.5:0),b[i]*R]};
 return{f0:F.a,f1:F.z,ring,n,R}}
const winkel=(L,v)=>clamp((v-L.f0)/(L.f1-L.f0||1),0,1)*TAU;
const pkt=(C,r,a)=>r2(C+r*Math.sin(a))+' '+r2(C-r*Math.cos(a));
/* Ringstück, ganz herum als Ring mit Loch. bogen: nur die Linie. */
function sektor(C,a1,a2,a,b){if(b-a<1e-5||a2-a1<.05)return'';const A=r2(a2),I=r2(a1);if(b-a>TAU-1e-4)return`M${pkt(C,A,0)}A${A} ${A} 0 1 1 ${pkt(C,A,Math.PI)}A${A} ${A} 0 1 1 ${pkt(C,A,0)}ZM${pkt(C,I,0)}A${I} ${I} 0 1 0 ${pkt(C,I,Math.PI)}A${I} ${I} 0 1 0 ${pkt(C,I,0)}Z`;const g=b-a>Math.PI?1:0;return`M${pkt(C,I,a)}L${pkt(C,A,a)}A${A} ${A} 0 ${g} 1 ${pkt(C,A,b)}L${pkt(C,I,b)}A${I} ${I} 0 ${g} 0 ${pkt(C,I,a)}Z`}
const bogen=(C,r,a,b,rueck)=>{if(b-a<1e-4||r<=0)return'';b=Math.min(b,a+TAU-1e-3);const q=r2(r),g=b-a>Math.PI?1:0;return rueck?`M${pkt(C,q,b)}A${q} ${q} 0 ${g} 0 ${pkt(C,q,a)}`:`M${pkt(C,q,a)}A${q} ${q} 0 ${g} 1 ${pkt(C,q,b)}`};
/* Die drei Teile eines Stücks: Grund, Füllung nach Fortschritt, Lichtband am äußeren Rand */
function stueck(C,i1,i2,a,b,pc,blatt){const l=(b-a)*(i1+i2)/2,s=b-a>TAU-1e-4?0:Math.min(1/Math.max(1,(i1+i2)/2),(b-a)*.18);a+=s;b-=s;const v=a+(b-a)*clamp(pc,0,100)/100,B=clamp((i2-i1)*.14,3,6);
 return[sektor(C,i1,i2,a,b),pc>0?sektor(C,i1,i2,a,v):'',!blatt&&pc>0&&l>6?bogen(C,i2-B/2,a,v):'',r2(B)]}
/* Schriftbreite messen, damit Namen in ihr Stück passen */
let mx=null;const MB=new Map(),radFont=(gr,fett)=>document.documentElement.dataset.look==='nacht'?`${fett?900:800} ${r2(gr*1.16)}px "Big Shoulders Display",Zeichen,sans-serif`:`${fett?600:500} ${gr}px "IBM Plex Sans",Zeichen,sans-serif`;
const breite=(t,f)=>{const k=f+'|'+t;let b=MB.get(k);if(b===undefined){mx=mx||document.createElement('canvas').getContext('2d');mx.font=f;b=mx.measureText(t).width;if(MB.size>5000)MB.clear();MB.set(k,b)}return b};
/* Bricht nach Wörtern um, auch hinter Bindestrichen und an weichen Trennstellen. Liefert Zeilen und ob alles hineinpasste. */
function umbruch(t,b,n,f){const W=t.replace(/([-/])(?=\p{L}{3})/gu,'$1\u0001').split(/(\s+|\u0001|\u00AD)/),z=[];let c='';const passt=s=>breite(s,f)<=b;
 for(let i=0;i<W.length;i+=2){const tr=i?W[i-1]:'',v=c?c+(tr==='\u0001'||tr==='\u00AD'?'':' ')+W[i]:W[i];if(passt(v)){c=v;continue}
  if(z.length===n-1||!c){let s=z.length===n-1?v:W[i];while(s.length>1&&!passt(s.trimEnd()+'…'))s=s.slice(0,-1);z.push(s.trimEnd()+'…');return{z,ganz:false,n:z.join('').length}}
  z.push(tr==='\u00AD'?c+'-':c);c='';i-=2}
 if(c)z.push(c);return{z,ganz:true,n:t.length}}
/* Trennstellen für die langen Bereichsnamen auf einem kleinen Rad */
const TRENN={studium:'Ab\u00ADschlüsse',sicht:'Sicht\u00ADbarkeit'};
/* Beschriftung eines Stücks: am Kreis entlang, wenn es breiter als tief ist, sonst nach außen */
function radText(C,n,i1,i2,a,b,gr,nr,k){
 /* Bereiche haben einen schmalen Ring. Passt der Name nicht, wird die Schrift etwas kleiner. */
 const name=n.e===1&&TRENN[n.b]||n.t;if(n.e===1)while(gr>10.5&&!umbruch(name,(b-a)*(i1+i2)/2-8,Math.max(1,Math.floor((i2-i1)/(gr*1.18))),radFont(gr,true)).ganz)gr-=.5;
 const m=(a+b)/2,dick=i2-i1-(n.e>1&&n.k.length?6:0),rm=i1+dick/2,lang=(b-a)*rm;if(nr)return lang>13&&dick>13?h`<text class="nr" x="${r2(C+rm*Math.sin(m))}" y="${r2(C-rm*Math.cos(m))}" dy=".35em">${nr}</text>`:'';
 /* Passt ein Name nicht ganz, darf die Schrift einmal etwas kleiner werden */
 const T={C,n,i1,dick,a,b,k,m,rm,lang,name},v=radWort(T,gr);if(v?.ganz||gr<=11.4)return v?v.z:'';const w=radWort(T,Math.max(11,gr*.87));return w&&(w.ganz||!v)?w.z:v?v.z:''}
function radWort({C,n,i1,dick,a,b,k,m,rm,lang,name},gr){
 const f=radFont(gr,n.e===1),lh=gr*1.18;
 if(lang>dick*1.1&&dick>=gr*1.25){const mz=Math.max(1,Math.floor(dick/lh)-(dick>60?1:0)),u=umbruch(name,Math.min(n.e===1?lang-8:Math.max(lang*.92-10,lang-14),dick>60?220:1e3),Math.min(3,mz),f);if(u.ganz||u.n>=(n.e>2?12:n.e>1?9:7)){
   const voll=b-a>4.8,mm=voll?0:m,unten=Math.cos(mm)<-.05,z=u.z.length;return{ganz:u.ganz,z:u.z.map((t,j)=>{const w=Math.min(b-a,(breite(t,f)+16)/rm),off=(unten?j-(z-1)/2:(z-1)/2-j)*lh,r=rm+off+(unten?.35:-.35)*gr,id=`bd-b${k}-${j}`;return h`<path id="${id}" d="${bogen(C,r,mm-w/2,mm+w/2,unten)}" fill="none"/><text style="font:${f}"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`})}}}
 const ha=Math.tan(Math.min(1.4,(b-a)/2));let best=null;for(let z=1;z<=4;z++){const ab=Math.max(i1+5,(z*lh/2+1)/ha),L=i1+dick-4-ab;if(L<gr*2.6)break;const u=umbruch(n.t,L,z,f);if(!best||u.ganz&&!best.u.ganz||!best.u.ganz&&u.n>best.u.n)best={u,ab,L};if(u.ganz)break}
 if(!best||!best.u.ganz&&best.u.n<(n.e>2?12:7))return null;const r=best.ab+best.L/2,li=Math.sin(m)<0,g=r2((m*360/TAU+(li?90:-90))),z=best.u.z.length;
 return{ganz:best.u.ganz,z:h`<text style="font:${f}" transform="translate(${r2(C+r*Math.sin(m))} ${r2(C-r*Math.cos(m))}) rotate(${g})">${best.u.z.map((t,j)=>h`<tspan x="0" y="${r2((j-(z-1)/2)*lh+gr*.35)}">${t}</tspan>`)}</text>`}}
const radTip=(n,F)=>`${n.t}\n${n.k.length||n.n>1?`${n.d} von ${pl(n.n,'Schritt','Schritten')} erledigt, ${fP(n.pc)}`:n.pc?'Erledigt':n.x?.e?(late(n.x)?'Überfällig seit ':'Fällig ')+fDj(n.x.e):'Offen'}\nAnteil ${F.g?fN(n.g===undefined?0:(n.z-n.a)/(F.z-F.a||1)*100,1):0} %`;
let radJ=null,radVor=null;
function radSvg(B,F,W,nr){
 const C=W/2,R=C-3,L=radLage(F,R),T=[],l=[];let k=0;
 const stk=(n,i1,i2,a,b,o)=>{const blatt=!n.k?.length,p=stueck(C,i1,i2,a,b,n.pc,blatt);l.push({n,pc:n.pc,blatt});T.push(h`<g class="bd-ra${blatt?' bl':''}" data-act="bd.rad" data-ri="${o||n.id}" style="--k:${P.chart.color(n.b||area(n.x||n.o.x))}" data-tip="${o!==undefined?`${pl(n.zahl,'kleiner Eintrag','kleine Einträge')} in „${n.o.t}“`:radTip(n,F)}"><path class="g" d="${p[0]}"/><path class="f" d="${p[1]}"/><path class="l" d="${p[2]}" stroke-width="${p[3]}"/></g>`)};const tx=[];
 const geh=n=>{let sam=null;const raus=()=>{if(!sam)return;const[i1,i2]=L.ring(sam.e);stk(sam,i1,i2,winkel(L,sam.a),winkel(L,sam.z),n.id);sam=null};
  for(const y of n.k){const[i1,i2]=L.ring(y.e),a=winkel(L,y.a),b=winkel(L,y.z);
   /* Was schmaler als anderthalb Pixel wäre, wird zu einem Stück zusammengefasst */
   if((b-a)*i2<1.5){if(!sam)sam={e:y.e,a:y.a,z:y.z,d:0,n:0,zahl:0,k:[],o:n,x:y.x,b:y.b};sam.z=y.z;sam.zahl++;sam.d+=y.d;sam.n+=y.n;sam.pc=sam.n?sam.d/sam.n*100:0;continue}
   raus();stk(y,i1,i2,a,b);const gr=clamp((i2-i1)/9,11.5,F.e>1?15:13);tx.push(radText(C,y,i1,i2,a,b,y.e===1?Math.min(gr,i2-i1<20?11:14):gr,nr&&y.e===2?nr.get(y.id):'',k++));geh(y)}raus()};geh(F);
 radJ={L,C,l,id:F.id};const r0=L.ring(F.e)[1];
 return h`<svg class="bd-rs" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" aria-hidden="true" focusable="false">${T}<g class="bd-rx">${tx}</g><g class="bd-rm${F.o?' zk':''}"${F.o?h` data-act="bd.rad" data-ri="${F.o.id}" data-tip="Zurück zu „${F.o.t}“"`:''}><circle cx="${C}" cy="${C}" r="${r2(r0-3)}"/><text class="p" x="${C}" y="${C}" dy="${F.o&&r0>44?'.1em':'.35em'}" style="font-size:${r2(clamp(r0*.46,17,34))}px">${fP(F.pc)}</text>${F.o&&r0>44?h`<text class="z" x="${C}" y="${r2(C+r0*.44)}">zurück</text>`:''}</g></svg>`}
const radWahl=B=>{const n=B.nach.get(S.bdRz||'');return n&&n.k.length?n:B.wz};
const inhaltB=()=>{const w=innerWidth;return(Math.min(1280,w-(w<=1330&&w>760?32:0))-2*Math.max(16,w*.03))/bdF};
view({id:'zielrad',fn:'zielrad',gr:'plan',name:'Zielrad',filter:true,html(){
 const art=Object.hasOwn(RART,S.bdRg||'')?S.bdRg:'w',B=radBaum(art);if(!B.wz.k.length)return P.items().length?empty('Kein Eintrag passt zu Suche und Filter.',h`<button type="button" class="b" data-act="bd.frei">Suche und Filter zurücksetzen</button>`):empty('Noch kein Ziel. Sobald du eines anlegst, erscheint es hier als Teil des Rades.',P.rw?h`<button type="button" class="b pri" data-act="bd.erst">Erstes Ziel anlegen</button>`:'');
 const F=radWahl(B),I=inhaltB(),W=Math.floor(I>=900?Math.min(640,I*.54,Math.max(460,(innerHeight-($('#oben')?.offsetHeight||0)-30)/bdF)):Math.min(I,560)),alle=F.e===0?F.k.flatMap(b=>b.k):F.e===1?F.k:[],nr=W<460&&F.e<2?new Map(alle.map((n,i)=>[n.id,i+1])):null;
 const weg=[];for(let n=F;n;n=n.o)weg.unshift(n);const ant=n=>fP((n.z-n.a)/(F.z-F.a||1)*100);
 const zeile=n=>{const z=n.k.length>0,s=!z&&n.x&&isLeaf(n.x);return h`<div class="bd-rr${n.pc===100?' done':''}" data-ri="${n.id}" style="${col(n.x)}">${s?P.box(n.x):h`<span class="bd-nr">${nr?nr.get(n.id):h`<span class="pt"></span>`}</span>`}<span class="rt"><button type="button" class="ti"${z?h` data-act="bd.rad" data-ri="${n.id}"`:h` data-ed="${n.id}"`} data-k="rr${n.id}">${n.t}</button>${z?h`<small>${n.d} von ${n.n} erledigt</small>`:n.x.e?h`<small${late(n.x)?h` class="late"`:''}>${late(n.x)?'überfällig, ':''}bis ${fDj(n.x.e)}</small>`:''}</span><b data-tip="Anteil an „${F.t}“ nach ${RART[art]}">${ant(n)}</b>${z?h`<button type="button" class="b klein" data-ed="${n.id}" data-k="ro${n.id}">Öffnen</button>`:''}</div>`};
 return h`<div class="kopf"><nav class="bd-pf" aria-label="Pfad">${weg.map((n,i)=>i<weg.length-1?h`<button type="button" data-act="bd.rad" data-ri="${n.id}" data-k="pf${n.id}">${kurz(n.t,40)}</button>`:h`<b aria-current="true">${n.t}</b>`)}</nav><div class="row"><span class="mut">Größe nach</span>${seg('bd.radart',RART,art,'Größe der Stücke')}</div></div>
 <div class="bd-rw"><div class="bd-rd" style="width:${W}px">${radSvg(B,F,W,nr)}</div>
 <div class="bd-rl"><div class="bd-rk"><div><h2>${F.t}</h2><p class="mut">${F.d} von ${pl(F.n,'Schritt','Schritten')} erledigt, ${fP(F.pc)}${F.x&&F.x.e?`, bis ${fDj(F.x.e)}`:''}</p></div>${F.x?h`<button type="button" class="b klein" data-ed="${F.x.id}">Öffnen</button>`:''}</div>
 ${F.e===0?F.k.map(b=>h`<button type="button" class="area cond bd-rb" data-act="bd.rad" data-ri="${b.id}" data-k="rb${b.b}" style="--c:var(--${b.b})"><span>${b.t}</span><span>${ant(b)}</span></button>${b.k.map(zeile)}`):F.k.map(zeile)}
 <details class="mt" data-auf="bd-rg"${P.auf('bd-rg')}><summary>So wird gerechnet</summary><p class="mut">${art==='w'?`${B.gleich?'Jedes Ziel ist gleich groß.':'Ziele teilen sich den Kreis nach ihrem Gewicht.'} Etappen und Schritte teilen sich den Platz ihres Ziels ${hat('w')?`nach Gewicht. Wo keins eingetragen ist, gilt die Vorgabe der Funktion „${P.FN[FELD.w.fn]?.name||'Gewichte'}“.`:'zu gleichen Teilen.'}`:art==='h'?`Jeder Schritt zählt mit seinen geschätzten Stunden.${B.ohne?` ${pl(B.ohne,'Eintrag','Einträge')} ohne Schätzung ${B.ohne===1?'zählt':'zählen'} mit ${fN(B.mitte)} h, dem mittleren Wert deiner Schätzungen.`:''}`:'Jeder Schritt zählt gleich viel, ein Ziel mit vielen Schritten ist also groß.'} Die Füllung zeigt den Anteil erledigter Schritte.${S.p?'':' Geparktes fehlt, solange „Geparktes zeigen“ aus ist.'}</p></details></div></div>`},
 after(el,neuDa){const s=$('.bd-rs',el);if(!s)return;const vor=radVor;radVor=radJ&&{L:radJ.L,id:radJ.id};if(!neuDa&&vor&&vor.id!==radJ.id&&bewegt())radLauf(s,vor.L,radJ);
  if(!schriftDa){schriftDa=true;document.fonts?.ready.then(()=>{MB.clear();if(S.v==='zielrad')later()})}}});
let schriftDa=false,radNr=0;
/* Übergang beim Hineingehen: jedes Stück wandert von seinem alten an seinen neuen Platz */
function radLauf(s,A,J){const nr=++radNr,g=$$('.bd-ra',s),t0=performance.now(),X=$('.bd-rx',s),{C,L,l}=J;X.style.opacity=0;const st=l.map(({n})=>{const[p,q]=A.ring(n.e),[u,v]=L.ring(n.e);return{a:[winkel(A,n.a),winkel(L,n.a)],b:[winkel(A,n.z),winkel(L,n.z)],i:[p,u],o:[q,v]}});
 const z=(w,t)=>w[0]+(w[1]-w[0])*t,bild=t=>{if(nr!==radNr||!s.isConnected)return;const f=clamp((t-t0)/420,0,1),e=1-(1-f)**3;g.forEach((k,i)=>{const w=st[i],p=stueck(C,z(w.i,e),z(w.o,e),z(w.a,e),z(w.b,e),l[i].pc,l[i].blatt);for(let j=0;j<3;j++)k.children[j].setAttribute('d',p[j])});if(f<1)requestAnimationFrame(bild);else X.style.opacity=''};bild(t0);requestAnimationFrame(bild)}
act('bd.rad',(b,e)=>{e.stopImmediatePropagation();const x=it(b.dataset.ri);if(x&&(!kids(x.id).length||!radBaum('n').nach.get(x.id)?.k.length)){vorn('bdZl',x.id,8);P.openEd(x.id);return}merk({bdRz:b.dataset.ri});$('#tip').hidden=true;if(b.closest('.bd-rl')&&schmal())$('#view').scrollIntoView({block:'start'})});
act('bd.radart',b=>merk({bdRg:b.dataset.w}));act('bd.frei',()=>{S.bdTg='';S.bdOf=0;filtern({q:'',a:'',y:'',p:true})});act('bd.erst',()=>P.erstes());
/* Zeigen auf Stück oder Zeile hebt beide hervor */
document.addEventListener('pointerover',e=>{if(S.v!=='zielrad'||e.pointerType==='touch')return;const i=e.target.closest?.('.bd-ra,.bd-rr,.bd-rb')?.dataset.ri;for(const z of $$('#view .an[data-ri]'))if(z.dataset.ri!==i)z.classList.remove('an');if(i)for(const z of $$(`#view [data-ri="${CSS.escape(i)}"]`))if(z.matches('.bd-ra,.bd-rr,.bd-rb'))z.classList.add('an')});
new MutationObserver(()=>{if(S.v==='zielrad'){document.fonts?.ready.then(()=>{MB.clear();later()})}}).observe(document.documentElement,{attributeFilter:['data-look']});

/* ==================== Quartale ==================== */
const qVon=d=>d.slice(0,4)+'-'+Math.ceil(+d.slice(5,7)/3),qNr=q=>+q.slice(0,4)*4+ +q.slice(5)-1,qAus=n=>Math.floor(n/4)+'-'+(n%4+1),qName=q=>`Q${q.slice(5)} ${q.slice(0,4)}`,qBis=q=>P.zr('m',q.slice(0,4)+'-'+p2(+q.slice(5)*3)+'-01').bis;
/* Ende eines Ziels. Ohne eigenes Datum gilt der späteste Termin darunter. */
const qEnde=x=>x.e||memo('bd-q'+x.id,()=>desc(x).filter(y=>!parked(y)).reduce((m,y)=>y.e>m?y.e:m,''));
const QE={z:'Ziele',e:'Etappen',b:'Beides'};
view({id:'quartale',fn:'quartale',gr:'plan',name:'Quartale',filter:true,html(){
 const art=Object.hasOwn(QE,S.bdQe||'')?S.bdQe:'z',l=items().filter(x=>(x.p?art!=='z'&&kids(x.id).length:art!=='e')&&P.passt(x)).map(x=>({x,d:qEnde(x)})),jetzt=qNr(qVon(today()));
 const kopf=h`<div class="kopf">${seg('bd.qart',QE,art,'Was zeigen')}${l.length?h`<span class="mut">${pl(l.length,'Eintrag','Einträge')}, geordnet nach dem Quartal, in dem sie enden sollen</span>`:''}</div>`;
 if(!l.length)return h`${kopf}${empty(P.items().length?art==='e'?'Keine Etappe passt. Eine Etappe entsteht, wenn du einem Schritt Unterpunkte gibst.':'Kein Eintrag passt zu Suche und Filter.':'Noch kein Ziel. Sobald eines einen Termin hat, erscheint es hier in seinem Quartal.',P.items().length?h`<button type="button" class="b" data-act="bd.frei">Suche und Filter zurücksetzen</button>`:h`<button type="button" class="b pri" data-act="bd.erst">Erstes Ziel anlegen</button>`)}`;
 const ns=l.filter(z=>z.d).map(z=>qNr(qVon(z.d))),off=l.filter(z=>z.d&&!done(z.x)).map(z=>qNr(qVon(z.d)));let a=Math.min(jetzt,...off),b=Math.min(qNr(YRS[YRS.length-1]+'-4'),Math.max(jetzt+3,...ns));if(S.y){a=qNr(S.y+'-1');b=a+3}a=Math.max(a,Math.min(jetzt,b-31));
 const Q=[];for(let n=a;n<=b;n++)Q.push(qAus(n));const vorher=l.filter(z=>z.d&&qNr(qVon(z.d))<a),nachher=l.filter(z=>z.d&&qNr(qVon(z.d))>b),in0=q=>l.filter(z=>z.d&&qVon(z.d)===q),ohne=l.filter(z=>!z.d);
 const st=memo('bd-qh',()=>{const m=new Map();for(const x of P.open())if(x.e&&x.h){const q=qVon(x.e);m.set(q,(m.get(q)||0)+x.h)}return m}),voll=P.cap*13;
 const last=q=>{const H=st.get(q);return H?h`<span class="${H>voll?'late':'mut'}" data-tip="Offene Schritte, die in diesem Quartal fällig sind: ${fN(H)} h. In 13 Wochen hast du ${fN(voll)} h.">${fN(H,0)} von\u00a0${fN(voll,0)}\u00a0h</span>`:''};
 const o=(p,q)=>p.d.localeCompare(q.d)||p.x.ord-q.x.ord;
 const karte=({x,d})=>{const p=prog(x);return h`<article class="bd-qk${done(x)?' done':''}${late(x)?' lt':''}" style="${col(x)}" data-zieh="bd-q" data-id="${x.id}">${x.p?h`<small>${kurz(root(x).t,60)}</small>`:''}<button type="button" class="ti" data-ed="${x.id}" data-k="qk${x.id}">${x.t}</button><span class="bd-qm"><span>${p.n?`${p.d} von ${p.n}`:ST[eff(x)]}${d?x.e?`, bis ${fDk(x.e)}`:h`, <span data-tip="Kein eigener Termin. Das ist der späteste Termin darunter.">Schritte bis ${fDk(d)}</span>`:''}</span>${P.rw?d?h`<span class="bd-qp">${[[-1,'früher'],[1,'später']].map(([w,t])=>h`<button type="button" class="b bd-ch${w>0?' re':''}" data-act="bd.qgeh" data-id="${x.id}" data-w="${w}" data-k="qg${w}${x.id}" aria-label="${x.t} ein Quartal ${t}"></button>`)}</span>`:h`<button type="button" class="b klein" data-act="bd.qwahl" data-id="${x.id}">Quartal wählen</button>`:''}</span></article>`};
 if(schmal())return h`${kopf}${[...(ohne.length?[['ohne',ohne]]:[]),...(vorher.length?[['vor',vorher]]:[]),...Q.map(q=>[q,in0(q)]),...(nachher.length?[['nach',nachher]]:[])].filter(([q,z])=>z.length||q===qAus(jetzt)).map(([q,z])=>h`<section class="bd-qs"${q==='vor'||q==='nach'?'':h` data-ablage="bd-q" data-w="${q}"`}><div class="bd-qh"><h2>${q==='ohne'?'Ohne Termin':q==='vor'?'Früher':q==='nach'?'Später':qName(q)}</h2>${q.length>5?last(q):''}</div>${z.length?z.sort(o).map(karte):h`<p class="mut">In diesem Quartal endet nichts.</p>`}</section>`)}`;
 /* Leere Quartale sind schmal, damit mehr von dem zu sehen ist, was drinsteht */
 const sp=[...(ohne.length?['ohne']:[]),...(vorher.length?['vor']:[]),...Q,...(nachher.length?['nach']:[])],br=sp.map(q=>q.length<6||in0(q).length?210:st.get(q)?document.documentElement.dataset.look==='nacht'?140:122:98),cl=q=>q==='ohne'?'Ohne Termin':q==='vor'?'Früher':q==='nach'?'Später':qName(q);
 return h`${kopf}<div class="scroll bd-qw" data-scroll="bd-q"><table class="bd-qt" style="width:${sum(br,b=>b)}px"><colgroup>${br.map(b=>h`<col style="width:${b}px">`)}</colgroup><thead><tr>${sp.map(q=>h`<th scope="col"${q===qAus(jetzt)?h` class="heu" aria-current="date"`:''}><span>${cl(q)}</span>${q.length>5?last(q):''}</th>`)}</tr></thead>${Object.entries(AREA).map(([k,t])=>{const m=l.filter(z=>area(z.x)===k);return m.length?h`<tbody style="--c:var(--${k})"><tr><th colspan="${sp.length}" scope="colgroup" class="bd-ql"><span>${t}</span></th></tr><tr>${sp.map(q=>{const z=m.filter(z=>q==='ohne'?!z.d:q==='vor'?z.d&&qNr(qVon(z.d))<a:q==='nach'?z.d&&qNr(qVon(z.d))>b:z.d&&qVon(z.d)===q).sort(o);return h`<td${q==='vor'||q==='nach'?'':h` data-ablage="bd-q" data-w="${q}"`}${q===qAus(jetzt)?h` class="heu"`:''}>${z.map(karte)}</td>`})}</tr></tbody>`:''})}</table></div><p class="mut mt">Ziehen oder die Pfeile an einer Karte verschieben um ganze Quartale. Liegen Termine darunter, siehst du vorher, was sich ändert.</p>`},
 after(el,neuDa){if(!neuDa)return;const s=$('.bd-qw',el),h0=$('th.heu',el);if(s&&h0&&h0.offsetLeft>s.clientWidth*.6)s.scrollLeft=h0.offsetLeft-120}});
act('bd.qart',b=>merk({bdQe:b.dataset.w}));
/* Verschiebt um n Quartale. Hängen Termine darunter, fragt eine Vorschau, was mitwandert. */
function qSchieb(x,n){
 const d=qEnde(x);if(!n||!d)return;const mo=v=>addM(v,3*n),unter=desc(x).filter(y=>!done(y)&&!parked(y)&&(y.e||y.s)),ziel=qName(qAus(qNr(qVon(d))+n)),selbst=()=>({...x,e:x.e?mo(x.e):'',s:x.s?mo(x.s):''});
 if(!unter.length){save([[x.id,selbst()]],`Verschoben auf ${ziel}`);return}
 const b=sheet({title:`Verschieben auf ${ziel}`,html:h`<p class="mb"><b>${x.t}</b>${x.e?h`, bisher bis ${fD(x.e)}, neu bis ${fD(mo(x.e))}`:''}</p><p class="mut">${pl(unter.length,'offener Eintrag','offene Einträge')} darunter mit Termin:</p><div class="scroll"><table class="tb bd-vn"><thead><tr><th>Eintrag</th><th>Bisher</th><th>Neu</th></tr></thead><tbody>${unter.slice(0,12).map(y=>h`<tr><th>${y.t}</th><td>${fD(y.e||y.s)}</td><td>${fD(mo(y.e||y.s))}</td></tr>`)}</tbody></table></div>${unter.length>12?h`<p class="mut">und ${unter.length-12} weitere</p>`:''}<div class="row mt"><button type="button" class="b pri" data-act="bd.qok" data-w="1">Alles um ${pl(Math.abs(n),'Quartal','Quartale')} verschieben</button><button type="button" class="b" data-act="bd.qok">Nur das Ende von „${kurz(x.t,24)}“</button></div>`});
 b.el.qok=mit=>{b.close();const v=it(x.id);if(!v)return;const eig={...v,e:v.e?mo(v.e):mit?'':qBis(qAus(qNr(qVon(d))+n)),s:v.s?mo(v.s):''};if(eig.s&&eig.e&&eig.s>eig.e)eig.s='';save(mit?[[v.id,eig],...unter.map(y=>it(y.id)).filter(Boolean).map(y=>[y.id,{...y,s:y.s?mo(y.s):'',e:y.e?mo(y.e):''}])]:[[v.id,eig]],`Verschoben auf ${ziel}${mit?`, mit ${pl(unter.length,'Eintrag','Einträgen')} darunter`:''}`)}}
act('bd.qok',b=>b.closest('dialog').qok(!!b.dataset.w));act('bd.qgeh',b=>{const x=it(b.dataset.id);if(x)qSchieb(x,+b.dataset.w)});
const qSetz=(id,q)=>{const x=it(id);if(!x)return;if(q==='ohne'){if(x.e)patch(id,{e:''},'Termin entfernt');return}if(!/^\d{4}-[1-4]$/.test(q))return;const d=qEnde(x);if(d)qSchieb(x,qNr(q)-qNr(qVon(d)));else patch(id,{e:qBis(q)},`Termin im ${qName(q)}`)};
P.drop('bd-q',qSetz);
act('bd.qwahl',b=>{const x=it(b.dataset.id),n=qNr(qVon(today()));if(!x)return;sheet({title:'Quartal wählen',cls:'menue',html:h`<p class="mb"><b>${x.t}</b></p>${Array.from({length:Math.max(4,qNr(YRS[YRS.length-1]+'-4')-n+1)},(_,i)=>qAus(n+i)).map(q=>h`<button type="button" class="mz bd-mz" data-act="bd.qda" data-id="${x.id}" data-w="${q}"><span>${qName(q)}</span><span class="due">bis ${fD(qBis(q))}</span></button>`)}`})});
act('bd.qda',b=>{const{id,w}=b.dataset;b.closest('dialog').close();qSetz(id,w)});
/* Am Rand der breiten Ansicht rollt sie beim Ziehen seitlich mit */
let rollt=0;document.addEventListener('pointermove',e=>{clearInterval(rollt);if(!document.body.classList.contains('zieht'))return;const s=$('.bd-qw,.bd-gw');if(!s)return;const r=s.getBoundingClientRect(),v=e.clientX<r.left+60?-16:e.clientX>r.right-60?16:0;if(v&&e.clientY>r.top&&e.clientY<r.bottom)rollt=setInterval(()=>{if(!document.body.classList.contains('zieht'))return clearInterval(rollt);s.scrollLeft+=v},16)});

/* ==================== Gedankenkarte ==================== */
let gk={sel:'',ed:''};const gkOffen=(id,e)=>S.bdGa?.[id]??(S.bdGz?true:e<2);
const gkFeld=(id,t,name)=>h`<input class="f bd-gi" id="bd-gi" data-id="${id}" maxlength="200" size="${clamp(t.length+2,18,44)}" value="${t}" aria-label="${name}" placeholder="${name}" autocomplete="off">`;
view({id:'gedankenkarte',fn:'gedankenkarte',gr:'plan',name:'Gedankenkarte',filter:true,html(){
 const Z=kids('').filter(g=>S.p||!parked(g)),eins=S.bdGz&&it(S.bdGz)&&!it(S.bdGz).p?it(S.bdGz):null;if(!P.items().length)return empty('Noch kein Ziel. Lege das erste an, dann wächst hier der Baum.',h`<button type="button" class="b pri" data-act="bd.erst">Erstes Ziel anlegen</button>`);
 const sehen=memoSicht(),kn=(x,e)=>{const k=kids(x.id).filter(y=>sehen(y)),auf=gkOffen(x.id,e),um=gk.sel===x.id&&gk.ed==='um',nw=gk.sel===x.id&&gk.ed==='neu',sel=gk.sel===x.id&&!gk.ed,p=prog(x);
  return h`<li style="${col(x)}"><div class="bd-gn e${ebene(x)}${done(x)?' done':''}${parked(x)?' park':''}${sel?' sel':''}"${um?'':h` data-zieh="bd-gk" data-id="${x.id}"`} data-ablage="bd-gk" data-w="${x.id}">${um?gkFeld(x.id,x.t,'Name'):h`<button type="button" class="bd-gt" data-act="bd.gk" data-id="${x.id}" data-k="gk${x.id}" aria-pressed="${sel}">${P.brk(x.t)}${p.n?h` <span class="cnt">${p.d}/${p.n}</span>`:''}</button>`}${k.length?h`<button type="button" class="bd-gf" data-act="bd.gkauf" data-id="${x.id}" data-e="${e}" data-k="gf${x.id}" aria-expanded="${auf}" aria-label="${x.t} ${auf?'zuklappen':'aufklappen'}">${auf?'':k.length}</button>`:''}${sel&&P.rw?h`<span class="bd-gz"><button type="button" class="b klein" data-act="bd.gkum">Umbenennen</button>${ebene(x)<2?h`<button type="button" class="b klein" data-act="bd.gkneu">Unterpunkt</button>`:''}<button type="button" class="b klein" data-ed="${x.id}">Öffnen</button></span>`:''}</div>${auf&&k.length||nw?h`<ul>${auf?k.map(y=>kn(y,e+1)):''}${nw?h`<li><div class="bd-gn neu">${gkFeld(x.id,'',ebene(x)?'Neuer Schritt':'Neue Etappe oder Schritt')}</div></li>`:''}</ul>`:''}</li>`};
 const l=eins?[eins]:Z,g=l.filter(x=>sehen(x)),baum=eins?g.map(x=>kn(x,1)):Object.entries(AREA).map(([k,t])=>{const m=g.filter(x=>area(x)===k),auf=S.bdGa?.['b:'+k]??true;return m.length?h`<li style="--c:var(--${k})"><div class="bd-gn be"><button type="button" class="bd-gt" data-act="bd.gkauf" data-id="b:${k}" data-e="1" data-k="gb${k}" aria-expanded="${auf}">${t}${auf?'':h` <span class="cnt">${m.length}</span>`}</button></div>${auf?h`<ul>${m.map(x=>kn(x,2))}</ul>`:''}</li>`:''});
 return h`<div class="kopf"><label class="bd-gs"><span class="bd-vh">Ziel</span><select class="f" data-chg="bd.gkziel" id="bd-gkz"><option value="">Alle Ziele</option>${Z.map(x=>h`<option value="${x.id}"${eins===x?h` selected`:''}>${x.t}</option>`)}</select></label><div class="row"><button type="button" class="b klein" data-act="bd.gkalle" data-w="1">Alles aufklappen</button><button type="button" class="b klein" data-act="bd.gkalle" data-w="0">Alles zuklappen</button></div></div>
 ${g.length?h`<div class="scroll bd-gw" data-scroll="bd-gk"><ul class="bd-gk">${baum}</ul></div>`:empty('Kein Eintrag passt zu Suche und Filter.',h`<button type="button" class="b" data-act="bd.frei">Suche und Filter zurücksetzen</button>`)}<p class="mut mt">Antippen wählt einen Punkt aus, noch einmal antippen benennt ihn um. Ziehen auf einen anderen Punkt hängt ihn dort ein. Mit der Tastatur: Pfeiltasten wandern, Enter benennt um, Einfg legt einen Unterpunkt an.</p>`},
 after(){const i=$('#bd-gi');if(i&&document.activeElement!==i){i.focus();i.setSelectionRange(i.value.length,i.value.length);i.scrollIntoView({block:'nearest',inline:'nearest'})}}});
/* Sichtbar ist, was selbst passt oder etwas Passendes unter sich hat */
const memoSicht=()=>{const m=new Map(),f=x=>{let r=m.get(x.id);if(r===undefined){r=(S.p||!parked(x))&&(kids(x.id).some(f)||P.passt(x));m.set(x.id,r)}return r};return f};
act('bd.gkziel',()=>{});chg('bd.gkziel',e=>{gk={sel:'',ed:''};merk({bdGz:e.value})});
act('bd.gkauf',b=>{const i=b.dataset.id,a=i.startsWith('b:')?S.bdGa?.[i]??true:gkOffen(i,+b.dataset.e);merk({bdGa:{...(S.bdGa||{}),[i]:!a}})});
act('bd.gkalle',b=>{const w=b.dataset.w==='1',m={};for(const x of items())if(kids(x.id).length)m[x.id]=w;for(const k in AREA)m['b:'+k]=w;merk({bdGa:m})});
act('bd.gk',b=>{const i=b.dataset.id;gk=gk.sel===i&&P.rw?{sel:i,ed:'um'}:{sel:i,ed:''};later()});
act('bd.gkum',()=>{gk.ed='um';later()});const gkNeu=()=>{const x=it(gk.sel);if(!x||ebene(x)>1)return;gk.ed='neu';S.bdGa={...(S.bdGa||{}),[x.id]:true};keep();later()};act('bd.gkneu',gkNeu);
/* Eingabe an Ort und Stelle: Enter speichert, Esc bricht ab, Verlassen speichert ebenfalls */
function gkEnde(i,wie){if(!gk.ed)return;const art=gk.ed,id=i.dataset.id,t=i.value.trim(),x=it(id);i.defaultValue=i.value;
 if(art==='um'){gk={sel:id,ed:''};if(wie!=='ab'&&t&&x&&t!==x.t)patch(id,{t},'Umbenannt');else later();return}
 if(wie==='ab'||!t||!x){gk={sel:id,ed:''};later();return}if(wie==='weg')gk={sel:id,ed:''};else{i.value=i.defaultValue=''}save([neu({p:id,t})],'Angelegt');}
document.addEventListener('keydown',e=>{const f=e.target;if(f.id==='bd-gi'){if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();gkEnde(f,'ok')}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gkEnde(f,'ab')}return}
 if(!f.matches?.('.bd-gt')||e.ctrlKey||e.metaKey||e.altKey)return;const l=$$('.bd-gk .bd-gt'),i=l.indexOf(f),id=f.dataset.id;let z=null;
 if(e.key==='ArrowDown')z=l[i+1];else if(e.key==='ArrowUp')z=l[i-1];else if(e.key==='ArrowLeft'){const a=f.closest('li').querySelector(':scope>.bd-gn [aria-expanded=true]');if(a&&a!==f){e.preventDefault();a.click();return}z=f.closest('ul')?.closest('li')?.querySelector('.bd-gt')}else if(e.key==='ArrowRight'){const a=f.closest('li').querySelector(':scope>.bd-gn [aria-expanded=false]');if(a){e.preventDefault();a.click();return}z=f.closest('li').querySelector(':scope>ul .bd-gt')}
 else if(e.key==='Insert'&&it(id)&&P.rw){e.preventDefault();gk={sel:id,ed:''};gkNeu();return}else if(e.key==='F2'&&it(id)&&P.rw){e.preventDefault();gk={sel:id,ed:'um'};later();return}else return;if(z){e.preventDefault();z.focus()}});
document.addEventListener('focusout',e=>{if(e.target.id==='bd-gi'&&e.target.isConnected&&!document.hidden)setTimeout(()=>{if(document.activeElement!==e.target&&e.target.isConnected)gkEnde(e.target,'weg')},0)});
P.drop('bd-gk',(id,p)=>haenge(id,p));
/* Hängt einen Eintrag unter einen anderen, mit Prüfung der Ebenen */
function haenge(id,p){const x=it(id);if(!x||x.p===p||id===p)return false;const f=darf(x,p)||P.hooks('pruefen').map(g=>g({...x,p})).find(Boolean);if(f){toast(f);return false}S.open[p]=1;keep();return save([[id,unter(x,p)]],p?`Verschoben in „${kurz(it(p).t,40)}“`:'Ist jetzt ein eigenes Ziel')}

/* ==================== Freie Liste ====================
   Alle Schritte, gruppiert und sortiert nach einem beliebigen Merkmal. Ein Merkmal liefert
   w(x): Wert oder '' · g(x): [[Schlüssel, Name, Rang]] für Gruppen · z(w,x): Anzeige */
const feldArt=f=>f.type==='range'?'num':f.type||'text';
const feldText=(f,v)=>{const a=feldArt(f);return v===''||v==null||v===0?'':a==='wahl'?Object.hasOwn(optn(f),v)?optn(f)[v]:'':a==='bool'?'Ja':a==='num'?fN(v,2)+(f.unit?' '+f.unit:''):a==='date'?fDj(v):a==='ids'?String(v).split(' ').map(it).filter(Boolean).map(y=>y.t).join(', '):kurz(String(v),80)};
const MERK={
 b:{name:'Bereich',w:x=>AREA[area(x)],g:x=>[[area(x),AREA[area(x)],Object.keys(AREA).indexOf(area(x))]]},
 z:{name:'Ziel',w:x=>root(x).t,g:x=>{const r=root(x);return[[r.id,r.t,Object.keys(AREA).indexOf(area(x))*1e7+r.ord]]}},
 w:{name:'Woche',nurG:true,g:x=>x.e?[[montag(x.e),`KW ${+kw(x.e).slice(6)}, ${fDk(montag(x.e))} bis ${fD(addD(montag(x.e),6))}`,montag(x.e)]]:[]},
 m:{name:'Monat',nurG:true,g:x=>x.e?[[x.e.slice(0,7),fMon(x.e),x.e.slice(0,7)]]:[]},
 j:{name:'Jahr',nurG:true,g:x=>x.e?[[x.e.slice(0,4),x.e.slice(0,4),x.e.slice(0,4)]]:[]},
 e:{name:'Termin',nurS:true,w:x=>x.e},t:{name:'Name',nurS:true,w:x=>x.t},ord:{name:'Reihenfolge im Plan',nurS:true,w:x=>planRang().get(x.id)},
 st:{name:'Status',w:x=>eff(x),v:x=>ST[eff(x)],g:x=>[[eff(x),ST[eff(x)],Object.keys(ST).indexOf(eff(x))]]},
 h:{name:'Stunden',nurS:true,num:true,w:x=>x.h||'',v:x=>x.h?fN(x.h,2)+' h':''},c:{name:'Kosten',nurS:true,num:true,w:x=>x.c||'',v:x=>x.c?fE(x.c):''}};
const planRang=()=>memo('bd-pr',()=>{const m=new Map(),go=x=>{m.set(x.id,m.size);kids(x.id).forEach(go)};kids('').slice().sort((a,b)=>Object.keys(AREA).indexOf(area(a))-Object.keys(AREA).indexOf(area(b))||a.ord-b.ord).forEach(go);return m});
/* Felder der eingeschalteten Funktionen und Spalten anderer Module gehören dazu */
const merkmale=()=>memo('bd-mk',()=>{const m=new Map(Object.entries(MERK).map(([k,v])=>[k,{id:k,...v}]));
 if(on('tags'))m.set('tg',{id:'tg',name:'Schlagwort',nurG:true,mehr:true,g:x=>[...new Set([x,...anc(x)].flatMap(tagsVon))].map(t=>[t,'#'+t,t])});
 for(const f of Object.values(FELD)){const a=feldArt(f);if(!hat(f.id)||f.versteckt||!f.name||['area','url','tags'].includes(a)||['lk','cl'].includes(f.id))continue;const O=a==='wahl'?Object.keys(optn(f)):null;
  m.set('f:'+f.id,{id:'f:'+f.id,name:f.name,num:a==='num',nurS:a==='ids',w:x=>a==='wahl'?x[f.id]?O.indexOf(x[f.id]):'':x[f.id]||'',v:x=>feldText(f,x[f.id]),g:x=>{const v=x[f.id];if(!v)return[];if(a==='date')return[[v.slice(0,7),fMon(v),v.slice(0,7)]];return[[String(v),feldText(f,v)||String(v),a==='wahl'?O.indexOf(String(v)):a==='num'?-v:String(v).toLowerCase()]]}})}
 for(const c of P.aktiv(P.COL))m.set('s:'+c.id,{id:'s:'+c.id,name:c.name,spalte:true,nurS:true,w:x=>c.sort(x)??'',v:x=>c.html(x)});return m});
let lz=300;
const listeDaten=()=>{const M=merkmale(),G=M.get(S.bdLg??'b'),g=G&&!G.nurS?G:S.bdLg===''?null:M.get('b'),s0=M.get(S.bdLs||'e'),s=s0&&!s0.nurG?s0:M.get('e'),zeigt=(Array.isArray(S.bdLf)?S.bdLf:['h']).map(i=>M.get(i)).filter(m=>m&&m.v),ab=!!S.bdLr;return{M,g,s,ab,zeigt:s.v&&!zeigt.includes(s)?[...zeigt,s]:zeigt}};
/* Leere Werte stehen immer am Ende, egal in welcher Richtung sortiert wird */
function sortiert(l,s,ab){const r=planRang(),W=new Map(l.map(x=>[x.id,s.w(x)])),um=ab?-1:1;return l.sort((a,b)=>{const p=W.get(a.id),q=W.get(b.id),pl=p===''||p==null,ql=q===''||q==null;if(pl||ql)return pl-ql||r.get(a.id)-r.get(b.id);const d=typeof p==='number'&&typeof q==='number'?p-q:String(p).localeCompare(String(q),'de',{numeric:true});return d*um||r.get(a.id)-r.get(b.id)})}
badge('liste',(x,wo)=>{if(wo!=='liste')return'';const{zeigt,g}=listeDaten();return zeigt.map(m=>{const v=m===g?'':m.v(x);return v===''||v==null||v===false?'':h`<span class="bd-lw"><i>${m.name}</i> ${v}</span>`})});
const listeSumme=l=>{const f=l.filter(done).length,H=sum(l,x=>x.h),C=sum(l,x=>x.c),o=l.filter(x=>!x.h&&!done(x)).length;return[pl(l.length,'Eintrag','Einträge')+(f?`, ${f} erledigt`:''),H&&fN(H)+' h',C&&fE(C),o&&`${o} ohne Schätzung`].filter(Boolean)};
view({id:'liste',fn:'liste',gr:'plan',name:'Freie Liste',filter:true,html(){
 if(!P.items().length)return empty('Noch kein Ziel. Sobald du Schritte anlegst, kannst du sie hier nach jedem Merkmal ordnen.',P.rw?h`<button type="button" class="b pri" data-act="bd.erst">Erstes Ziel anlegen</button>`:'');
 const{M,g,s,ab}=listeDaten(),l=sortiert(items().filter(x=>!kids(x.id).length&&P.passt(x)),s,ab),wahlF=(id,name,von,v,dazu='')=>h`<label class="bd-la"><span>${name}</span><select class="f" id="bd-${id}" data-chg="bd.${id}">${dazu}${[...M.values()].filter(von).map(m=>h`<option value="${m.id}"${m.id===v?h` selected`:''}>${m.name}</option>`)}</select></label>`;
 const kopf=h`<div class="kopf bd-lx">${wahlF('lg','Gruppen',m=>!m.nurS,g?g.id:'',h`<option value=""${g?'':h` selected`}>Keine</option>`)}${wahlF('ls','Sortiert nach',m=>!m.nurG,s.id)}<button type="button" class="b" data-act="bd.lr" data-k="lr" aria-pressed="${ab}">${ab?'Absteigend':'Aufsteigend'}</button><button type="button" class="b" data-act="bd.lf">Angaben${(S.bdLf||['h']).length?` (${(S.bdLf||['h']).length})`:''}</button>${wahlKnopf()}</div>`;
 if(!l.length)return h`${kopf}${empty('Kein Schritt passt zu Suche und Filter.',h`<button type="button" class="b" data-act="bd.frei">Suche und Filter zurücksetzen</button>`)}`;
 const zeile=x=>row(x,{wo:!(g&&g.id==='z'&&ebene(x)<2),where:'liste'});let rest=lz;const nimm=a=>{const r=a.slice(0,rest);rest-=r.length;return r};let inhalt;
 if(!g)inhalt=h`<div class="bd-lz">${nimm(l).map(zeile)}</div>`;else{
  const m=new Map(),leer=[];for(const x of l){const k=g.g(x);if(!k.length)leer.push(x);for(const[i,t,r]of k){let z=m.get(i);if(!z)m.set(i,z={i,t,r,l:[]});z.l.push(x)}}
  const o=[...m.values()].sort((a,b)=>typeof a.r==='number'&&typeof b.r==='number'?a.r-b.r:String(a.r).localeCompare(String(b.r),'de'));if(leer.length)o.push({i:'-',t:{w:'Ohne Termin',m:'Ohne Termin',j:'Ohne Termin',tg:'Ohne Schlagwort'}[g.id]||`${g.name}: ohne Angabe`,l:leer});
  inhalt=o.map(z=>{const k=g.id+':'+z.i,zu=!!(S.bdLe&&Object.hasOwn(S.bdLe,k)),r=zu?[]:nimm(z.l);return h`<section class="bd-lg"${g.id==='b'?h` style="${col(z.i)}"`:g.id==='z'?h` style="${col(z.l[0])}"`:''}><h2><button type="button" data-act="bd.lzu" data-w="${k}" data-k="lz${k}" aria-expanded="${!zu}">${z.t}</button></h2><p class="mut">${listeSumme(z.l).join(', ')}</p>${zu?'':h`<div class="bd-lz">${r.map(zeile)}</div>${r.length<z.l.length?h`<p class="mut">${z.l.length-r.length} weitere in dieser Gruppe</p>`:''}`}</section>`})}
 return h`${kopf}<p class="mut mb">${listeSumme(l).join(', ')}${g?.mehr?'. Was mehrere Schlagworte hat, steht in jeder passenden Gruppe.':''}</p>${inhalt}${l.length>lz&&rest<=0?h`<p class="mt row"><button type="button" class="b" data-act="bd.lm">Weitere 300 zeigen</button></p>`:''}`}});
chg('bd.lg',e=>merk({bdLg:e.value}));chg('bd.ls',e=>{const m=merkmale().get(e.value);merk({bdLs:e.value,bdLr:m?.num?1:0})});act('bd.lr',()=>merk({bdLr:S.bdLr?0:1}));act('bd.lm',()=>{lz+=300;later()});
act('bd.lzu',b=>{const m={...(S.bdLe||{})},k=b.dataset.w;if(Object.hasOwn(m,k))delete m[k];else m[k]=1;merk({bdLe:m})});
act('bd.lf',()=>{const an=()=>Array.isArray(S.bdLf)?S.bdLf:['h'];sheet({title:'Angaben in der Liste',html:()=>h`<p class="mut mb">Was neben dem Namen steht. Der Termin steht immer am Ende der Zeile.</p>${[...merkmale().values()].filter(m=>m.v).map(m=>h`<label class="chk"><input type="checkbox" value="${m.id}" data-chg="bd.lfa"${an().includes(m.id)?h` checked`:''}>${m.name}</label>`)}`})});
chg('bd.lfa',e=>{const l=(Array.isArray(S.bdLf)?S.bdLf:['h']).filter(i=>i!==e.value);merk({bdLf:e.checked?[...l,e.value]:l})});

/* ==================== Dichte und Schrift ==================== */
/* Die Schriftgröße vergrößert Ansicht und Fenster im Ganzen, damit Abstände und Zeichnungen mitwachsen */
let bdF=1;
function dichte(){const R=document.documentElement,an=on('dichte'),z=an?opt('dichte.zeilen'):'normal',f=an?clamp(+opt('dichte.schrift')||100,85,schmal()?115:130):100;
 if(z==='normal')delete R.dataset.bdz;else R.dataset.bdz=z;if(f===100)delete R.dataset.bdf;else R.dataset.bdf='1';R.style.setProperty('--bds',f/100);if(bdF!==f/100){bdF=f/100;return true}return false}
hook('start','',dichte);hook('draw','',dichte);hook('fn','',()=>{if(dichte())later()});

/* ==================== Startansicht ==================== */
function startWahl(){const o={zuletzt:'Zuletzt geöffnete Ansicht'};for(const n of Object.values(P.NAV))for(const i of P.views(n.id))o[i]=P.VIEW[i].name;return o}
/* Nur beim Öffnen ohne genannte Ansicht in der Adresse, sonst würde ein Neuladen die Ansicht wechseln */
hook('start','startseite',()=>{const v=opt('startseite.wo');if(Object.hasOwn(P.VIEW,location.hash.slice(1))||v==='zuletzt'||!Object.hasOwn(P.VIEW,v))return;const V=P.VIEW[v];if(V.fn&&!on(V.fn))return;S.v=v;if(V.gr)S.gr[V.gr]=v});

/* ==================== Mehrere ändern ====================
   wahl ist null oder die Menge der angekreuzten Kennungen. Die Kästchen zum Auswählen kommen über die Marken neben dem Namen,
   in der Tabelle stehen sie in der ersten Spalte. */
let wahlA='',wahlF='',tabL=[],umsch=false;
const wahlKnopf=()=>on('mehrfach')&&P.rw?h`<button type="button" class="b" data-act="bd.wahl" data-k="wahl" aria-pressed="${!!wahl}">Mehrere ändern</button>`:'';
slot('ziele-kopf','mehrfach',wahlKnopf);slot('tabelle-kopf','mehrfach',l=>{tabL=l.map(x=>x.id);return wahlKnopf()});
const wahlBox=x=>h`<label class="bd-wk"><input type="checkbox" class="kl" data-chg="bd.wk" data-id="${x.id}" data-k="wk${x.id}"${wahl.has(x.id)?h` checked`:''} aria-label="Auswählen: ${x.t}"></label>`;
/* Ausgewählt wird in Zielen, Tabelle und Freier Liste. In anderen Ansichten ruht die Auswahl und ist beim Zurückkommen wieder da. */
const wahlDa=()=>!!wahl&&on('mehrfach')&&['ziele','tabelle','liste'].includes(S.v);
badge('mehrfach',(x,wo)=>wahlDa()&&(wo==='ziele'||wo==='liste')?wahlBox(x):'');
function wahlAn(an,ids=[]){wahl=an?new Set(ids):null;wahlA=ids[0]||'';wahlF='';later();if(an)setTimeout(()=>{if(wahl&&!$('#view .bd-wk')&&S.v!=='ziele')P.go('ziele')},60)}
act('bd.wahl',()=>wahlAn(!wahl));act('bd.wzu',()=>wahlAn(false));P.cmd({fn:'mehrfach',name:'Mehrere ändern',run:()=>wahlAn(true)});
P.aktion({fn:'mehrfach',id:'bd-wahl',name:'Auswählen, um mehrere zu ändern',run:x=>{wahlAn(true,[x.id]);if(!wahlDa())zeig(x.id)}});
hook('draw','',()=>{if(wahl&&!on('mehrfach'))wahl=null;const an=wahlDa();document.body.classList.toggle('bd-wahl',an);if(!an)return;for(const i of wahl)if(!it(i))wahl.delete(i);
 if(S.v==='tabelle'){for(const z of $$('#tab tbody tr')){const x=it($('[data-id]',z)?.dataset.id),s=$('.sw',z);if(x&&s)set(s,wahlBox(x))}if(wahlF){const f=wahlF;wahlF='';if(document.activeElement===document.body)$(`#tab .bd-wk [data-id="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}}
 const b=$('.bd-wb');if(b)set(b,wahlInnen())});
/* Alle Einträge der gezeigten Liste, bei der Tabelle auch die noch nicht gezeichneten */
const sichtbar=()=>S.v==='tabelle'?tabL.filter(it):[...new Set($$('#view .bd-wk input').map(e=>e.dataset.id))];
/* Mit Umschalt wird alles zwischen dem letzten und diesem Eintrag angekreuzt */
function waehle(id,an){const l=sichtbar(),a=l.indexOf(wahlA),b=l.indexOf(id);for(const i of umsch&&a>=0&&b>=0?l.slice(Math.min(a,b),Math.max(a,b)+1):[id])an?wahl.add(i):wahl.delete(i);wahlA=id;wahlNeu()}
const wahlNeu=()=>{for(const e of $$('.bd-wk input'))e.checked=wahl.has(e.dataset.id);const b=$('.bd-wb');if(b){const f=P.fokus(b);set(b,wahlInnen());f()}};
for(const t of['pointerdown','keydown','keyup'])document.addEventListener(t,e=>{umsch=e.shiftKey},true);
chg('bd.wk',e=>{if(!wahl)return;if(S.v==='tabelle')wahlF=e.dataset.id;waehle(e.dataset.id,e.checked)});
/* Beim Auswählen kreuzt auch ein Tipp auf den Namen an, statt den Eintrag zu öffnen */
document.addEventListener('click',e=>{if(!wahlDa())return;const b=e.target.closest?.('#view [data-ed]');if(!b||b.matches('.b')||!$(`#view .bd-wk [data-id="${CSS.escape(b.dataset.ed)}"]`))return;e.preventDefault();e.stopImmediatePropagation();waehle(b.dataset.ed,!wahl.has(b.dataset.ed))},true);
document.addEventListener('keydown',e=>{if(!wahlDa()||$('dialog[open]')||e.target.matches?.('input:not([type=checkbox]),textarea,select'))return;if(e.key==='Escape'&&!document.body.classList.contains('zieht'))wahlAn(false);else if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='a'){e.preventDefault();sichtbar().forEach(i=>wahl.add(i));wahlNeu()}});
const wahlInnen=()=>{const l=[...wahl].filter(it),n=l.length,d=new Set(l.flatMap(i=>desc(it(i)).map(x=>x.id)).filter(i=>!wahl.has(i))).size,s=sichtbar(),alle=s.length>0&&s.every(i=>wahl.has(i));
 return h`<p role="status"><b>${n?`${n} ausgewählt`:'Nichts ausgewählt'}</b>${d?h`<small>${d} darunter</small>`:''}</p><span class="row"><button type="button" class="b klein" data-act="bd.walle" data-w="${alle?0:1}" data-k="walle"${s.length?'':h` disabled`}>${alle?h`Keine<span class="bd-br"> wählen</span>`:h`Alle ${s.length}<span class="bd-br"> wählen</span>`}</button><button type="button" class="b klein pri" data-act="bd.waend" data-k="waend"${n?'':h` disabled`}>Ändern</button><button type="button" class="b klein bad" data-act="bd.wweg" data-k="wweg"${n?'':h` disabled`}>Löschen</button><button type="button" class="b klein" data-act="bd.wzu" data-k="wzu">Fertig</button></span>`};
const wahlLeiste=()=>h`<section class="bd-wb" aria-label="Mehrere ändern">${wahlInnen()}</section>`;
act('bd.walle',b=>{b.dataset.w==='1'?sichtbar().forEach(i=>wahl.add(i)):wahl.clear();wahlNeu()});
act('bd.wweg',async()=>{const da=[...wahl].map(it).filter(Boolean),sel=new Set(da.map(x=>x.id)),alle=new Set([...sel,...da.flatMap(desc).map(x=>x.id)]),d=alle.size-sel.size,n=da.length;if(!n)return;
 if(await P.ask({title:`${pl(n,'Eintrag','Einträge')} löschen`,text:`${d?`Dazu ${d===1?'gehört ein Eintrag':`gehören ${d} Einträge`} darunter. `:''}Betroffen: ${da.slice(0,4).map(x=>`„${kurz(x.t,50)}“`).join(', ')}${n>4?` und ${n-4} weitere`:''}. ${on('papierkorb')?`Im Papierkorb bleibt alles ${pl(opt('papierkorb.tage'),'Tag','Tage')} erhalten.`:'Gleich danach kannst du es rückgängig machen.'}`,ok:`${pl(alle.size,'Eintrag','Einträge')} löschen`,bad:true})){wahlAn(false);save([...alle].map(i=>[i,null]),`${pl(alle.size,'Eintrag','Einträge')} gelöscht`)}});

/* ---- Was sich ändert ----
   mehrPlan rechnet nur und schreibt nichts: m neue Einträge, z Zeilen der Vorschau, n Gründe, warum etwas nicht geht */
const MW={t:'Tage',w:'Wochen',m:'Monate'},vorn0=v=>Math.round(v*100)/100;
function mehrPlan(ids,o){
 const da=ids.map(it).filter(Boolean),sel=new Set(da.map(x=>x.id)),m=new Map(),nicht=[],hol=x=>{let y=m.get(x.id);if(!y)m.set(x.id,y={...x});return y},nein=(x,g)=>{if(sel.has(x.id))nicht.push({x,g})};
 const weit=o.drunter?[...da,...new Map(da.flatMap(desc).filter(y=>!sel.has(y.id)).map(y=>[y.id,y])).values()]:da,ruht=x=>!sel.has(x.id)&&done(x);
 if(o.d)for(const x of weit){if(ruht(x))continue;if(hat('fix')&&x.fix&&x.e){nein(x,'hat einen festen Termin');continue}
  if(o.d==='weg'){if(x.e||x.s){const y=hol(x);y.e=y.s=''}continue}
  if(o.d==='setz'){if(!okD(o.tag))continue;const y=hol(x);y.e=o.tag;if(x.s&&x.s>o.tag)y.s=x.e?addD(x.s,diffD(x.e,o.tag)):o.tag}
  else if(o.n){if(!x.e&&!x.s){nein(x,'hat keinen Termin');continue}const y=hol(x),v=d=>d?plus(d,o.n,o.u):'';y.s=v(x.s);y.e=v(x.e)}}
 if(o.st)for(const x of weit){const k=desc(x).filter(y=>y.st!=='geparkt');
  if(['offen','laeuft'].includes(o.st)){if(anc(x).some(a=>(m.get(a.id)||a).st==='geparkt')){nein(x,'das Ziel darüber ist geparkt');continue}if(!o.drunter&&k.length&&done(x)&&x.st!=='fertig'){nein(x,'alles darunter ist erledigt');continue}}
  hol(x).st=o.st;if(o.st==='fertig'&&!o.drunter)for(const c of k)hol(c).st='fertig'}
 if(o.p!==undefined&&o.p!=='*'){let i=0;for(const x of da){if(anc(x).some(a=>sel.has(a.id))||x.p===o.p)continue;const g=darf(x,o.p);if(g){nein(x,g.replace(/\.$/,'').replace(/^Ein/,'ein').replace(/^Das/,'das'));continue}Object.assign(hol(x),{p:o.p,b:o.p?'':area(x),ord:P.nextOrd()+10*i++})}}
 if(o.b)for(const x of da){if((m.get(x.id)||x).p)nein(x,'der Bereich kommt vom Ziel');else hol(x).b=o.b}
 if(o.dazu||o.ab){const a=P.rein(FELD.tg,o.dazu||''),w=new Set(P.rein(FELD.tg,o.ab||'').split(' '));for(const x of da)hol(x).tg=P.rein(FELD.tg,[...tagsVon(x).filter(t=>!w.has(t)),a].join(' '))}
 if(o.h)for(const x of weit){if(ruht(x))continue;if(o.h==='setz')hol(x).h=o.hw;else if(o.h==='weg')hol(x).h=0;else if(o.hw>0){if(!x.h)nein(x,'hat keine Schätzung');else hol(x).h=vorn0(x.h*o.hw)}}
 const f=o.f&&hat(o.f)?FELD[o.f]:null;if(f)for(const x of weit){if(f.nur&&!f.nur(x))nein(x,`„${f.name}“ gibt es hier nicht`);else hol(x)[f.id]=o.fw}
 /* Was ein Modul beim Speichern ablehnen würde, bleibt, wie es ist */
 const z=[],pr=P.hooks('pruefen'),T=v=>v?fDj(v):'',F=[['p','Gehört zu',v=>v?kurz(it(v)?.t||'',40):'Eigenes Ziel'],['b','Bereich',v=>AREA[v]||''],['s','Beginn',T],['e','Bis',T],['st','Status',v=>ST[v]],['h','Stunden',v=>v?fN(v,2)+' h':''],['tg','Schlagworte',v=>v?v.split(' ').map(t=>'#'+t).join(' '):''],...(f?[[f.id,f.name,v=>feldText(f,v)]]:[])];let gleich=0;
 for(const[id,y]of m){const x=it(id),n=P.norm(id,y);if(n.s&&n.e&&n.s>n.e){nein(x,'der Beginn läge nach dem Ende');m.delete(id);continue}
  const g=pr.map(p=>p(n)).find(Boolean);if(g&&!pr.map(p=>p(x)).find(Boolean)){nein(x,g.replace(/\.$/,''));m.delete(id);continue}
  const l=F.filter(([k])=>(x[k]??'')!==(n[k]??'')&&!(k==='b'&&x.p!==n.p)).map(([k,t,w])=>[t,w(x[k]??''),w(n[k]??'')]);if(l.length)z.push({x,l});else{m.delete(id);if(sel.has(id))gleich++}}
 return{m,z,n:nicht,gleich,neben:z.filter(y=>!sel.has(y.x.id)).length}}
let mf=null;
const mfLies=()=>{const e=$('.bd-mf form').elements,w=k=>e[k]?.value??'',d=w('d'),f=w('f'),F=f&&FELD[f],o={d,tag:w('tag'),n:clamp(Math.trunc(+w('n')||0),-3650,3650),u:Object.hasOwn(MW,w('u'))?w('u'):'t',st:w('st'),p:w('p'),b:w('b'),dazu:w('dazu'),ab:w('ab'),h:w('h'),hw:num(w('hw')),f};
 if(F&&e['bd-fw'])o.fw=F.type==='bool'?+(w('bd-fw')==='1'):P.rein(F,w('bd-fw'));if(mf.beruehrt===undefined)e.drunter.checked=d==='schieb'||d==='weg';o.drunter=e.drunter.checked;return o};
function mfNeu(){const o=mfLies(),e=$('.bd-mf form'),zeig=(k,an)=>{const l=$(`[data-t="${k}"]`,e);if(l)l.hidden=!an};zeig('tag',o.d==='setz');zeig('n',o.d==='schieb');zeig('hw',o.h==='setz'||o.h==='mal');$('[data-t=hw]>span',e).textContent=o.h==='mal'?'Faktor':'Stunden';
 const r=mf.r=mehrPlan(mf.ids,o),k=$('.bd-mok',e),n=r.z.length,gr=new Map();for(const z of r.n){const l=gr.get(z.g)||[];l.push(z.x);gr.set(z.g,l)}k.disabled=!n;k.textContent=n?`${pl(n,'Eintrag','Einträge')} ändern`:'Ändern';
 set($('.bd-mv',e),h`${n?h`<p><b>${pl(n,'Eintrag ändert','Einträge ändern')} sich</b>${r.neben?`, davon ${r.neben} darunter`:''}${r.gleich?`. ${r.gleich} ${r.gleich===1?'bleibt':'bleiben'} gleich`:''}.</p><table class="bd-v4"><thead><tr><th>Angabe</th><th>Bisher</th><th>Neu</th></tr></thead>${r.z.slice(0,12).map(({x,l})=>h`<tbody><tr><th colspan="3" scope="rowgroup">${kurz(x.t,90)}</th></tr>${l.map(([t,a,b])=>h`<tr><td>${t}</td><td>${a||'leer'}</td><td><b>${b||'leer'}</b></td></tr>`)}</tbody>`)}</table>${n>12?h`<p class="mut">und ${n-12} weitere</p>`:''}`:h`<p class="mut">${mf.etwas?'Damit ändert sich nichts.':'Wähle, was sich ändern soll. Hier siehst du vorher, was herauskommt.'}</p>`}${[...gr].map(([g,l])=>h`<p class="late">${pl(l.length,'Eintrag bleibt','Einträge bleiben')} außen vor, ${g}: <span class="mut">${l.slice(0,3).map(x=>`„${kurz(x.t,40)}“`).join(', ')}${l.length>3?` und ${l.length-3} weitere`:''}</span></p>`)}`)}
const mehrFelder=()=>Object.values(FELD).filter(f=>hat(f.id)&&!f.versteckt&&f.name&&['wahl','bool','num','range','date','text'].includes(feldArt(f))&&!['lk'].includes(f.id));
function mehrBlatt(){
 const ids=[...wahl].filter(it),n=ids.length;if(!n)return;const sel=new Set(ids),d=new Set(ids.flatMap(i=>desc(it(i)).map(x=>x.id)).filter(i=>!sel.has(i))).size,op=(o,leer='Nicht ändern')=>h`<option value="">${leer}</option>${Object.entries(o).map(([k,t])=>h`<option value="${k}">${t}</option>`)}`,fe=(name,html,k)=>h`<label class="fe"${k?h` data-t="${k}" hidden`:''}><span>${name}</span>${html}</label>`;
 const m=mf={ids,r:null,etwas:false};sheet({title:`${pl(n,'Eintrag','Einträge')} ändern`,wide:true,cls:'bd-mf',onClose:()=>{if(mf===m)mf=null},html:h`<form data-sub="bd.mok" data-inp="bd.mf" data-chg="bd.mf"><div class="bd-ei"><div class="gitter">
 ${fe('Termin',h`<select class="f" name="d">${op({setz:'Auf einen Tag setzen',schieb:'Verschieben',weg:'Entfernen'})}</select>`)}${fe('Neuer Tag',h`<input class="f" type="date" name="tag" value="${today()}">`,'tag')}<div class="fe" data-t="n" hidden><span>Um</span><span class="bd-mn"><input class="f" type="number" name="n" value="1" step="1" min="-3650" max="3650" aria-label="Anzahl, negativ heißt früher"><select class="f" name="u" aria-label="Einheit">${Object.entries(MW).map(([k,t])=>h`<option value="${k}"${k==='w'?h` selected`:''}>${t}</option>`)}</select></span><small>Mit Minus geht es nach vorn.</small></div>
 ${fe('Status',h`<select class="f" name="st">${op(ST)}</select>`)}
 ${fe('Gehört zu',h`<select class="f" name="p"><option value="*">Nicht ändern</option><option value="">Eigenes Ziel</option>${kids('').flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}">${x.p?'\u2003':''}${x.t}</option>`)}</select>`)}
 ${fe('Bereich, nur bei Zielen',h`<select class="f" name="b">${op(AREA)}</select>`)}
 ${on('tags')?h`${fe('Schlagworte dazu',h`<input class="f" name="dazu" maxlength="200" list="bd-tl" autocomplete="off">`)}${fe('Schlagworte weg',h`<input class="f" name="ab" maxlength="200" list="bd-tl" autocomplete="off">`)}<datalist id="bd-tl">${alleTags().slice(0,60).map(([t])=>h`<option value="${t}"></option>`)}</datalist>`:''}
 ${fe('Stunden',h`<select class="f" name="h">${op({setz:'Auf einen Wert setzen',mal:'Mit einem Faktor malnehmen',weg:'Entfernen'})}</select>`)}${fe('Stunden',h`<input class="f" type="number" name="hw" min="0" max="2000" step="any" inputmode="decimal" value="1">`,'hw')}
 ${mehrFelder().length?h`${fe('Weitere Angabe',h`<select class="f" name="f">${op(Object.fromEntries(mehrFelder().map(f=>[f.id,f.name])))}</select>`)}<div data-t="fw" hidden></div>`:''}
 <label class="chk wide"${d?'':h` hidden`}><input type="checkbox" name="drunter">Auch für ${pl(d,'Eintrag','Einträge')} darunter</label><p class="mut wide"${d?'':h` hidden`}>Gilt für Termin, Status, Stunden und die weitere Angabe. Erledigtes darunter behält Termin und Stunden.</p></div><div class="bd-mv" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="submit" class="b pri bd-mok" disabled>Ändern</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`});mfNeu()}
act('bd.waend',()=>mehrBlatt());
const mfWas=(f,e)=>{const t=e.target;if(!mf||!t.name)return;mf.etwas=true;if(t.name==='drunter')mf.beruehrt=true;if(t.name==='f'&&e.type==='change'){const w=$('[data-t=fw]',f),F=t.value&&FELD[t.value];w.hidden=!F;set(w,!F?'':F.type==='bool'?h`<label class="fe"><span>Neuer Wert</span><select class="f" name="bd-fw"><option value="1">Ja</option><option value="0">Nein</option></select></label>`:P.input({...F,id:'bd-fw',name:'Neuer Wert, leer entfernt',help:'',wide:false,std:undefined,pflicht:false,leer:'Leer'},'',{id:'bd-fw'}))}mfNeu()};
inp('bd.mf',mfWas);chg('bd.mf',mfWas);
sub('bd.mok',()=>{mfNeu();const r=mf?.r;if(!r?.z.length)return;$('.bd-mf').close();wahlAn(false);save([...r.m],`${pl(r.z.length,'Eintrag','Einträge')} geändert`)});

/* ==================== Duplizieren, verschieben, ordnen ==================== */
/* Was zu genau diesem Durchgang gehört, nimmt eine Kopie nicht mit */
const FRISCH={d:'',e0:'',u:0,pd:'',pt:'',ph:'',vs:'',ww:'',wd:'',rv:'',rt:'',pl:'',q:'eigen'};
/* Platz direkt nach x: zwischen seiner Reihenfolge und der des nächsten Geschwisters */
const ordNach=x=>{const n=kids(x.p&&it(x.p)?x.p:'').map(y=>y.ord).filter(o=>o>x.ord).sort((a,b)=>a-b)[0];return n===undefined?P.nextOrd():(x.ord+n)/2};
const frueh=x=>[x,...desc(x)].flatMap(y=>[y.s,y.e]).filter(Boolean).sort()[0]||'';
/* o: t Name, d 'gleich|neu|ohne', s neuer Beginn, auf Erledigtes wieder öffnen */
function kopie(x,o){
 const ab=frueh(x),um=o.d==='neu'&&ab?diffD(ab,o.s):0,v=d=>!d||o.d==='ohne'?'':um?addD(d,um):d,neuId=new Map(),ops=[];
 const geh=(y,p)=>{const id=P.uid()+ops.length;neuId.set(y.id,id);const{id:_,...z}=y,w=o.auf||y.st!=='fertig';ops.push([id,P.norm(id,{...z,...FRISCH,p,b:p?'':area(x),s:v(y.s),e:v(y.e),st:o.auf&&y.st==='fertig'?'offen':y.st,ord:y===x?ordNach(x):y.ord,...(y===x?{t:o.t}:{}),...(o.auf&&y.cl?{cl:clText(clLies(y.cl).map(k=>({...k,an:false})))}:{}),d:w?'':y.d})]);kids(y.id).forEach(k=>geh(k,id))};geh(x,x.p);
 /* Vorgänger innerhalb der Kopie zeigen auf die Kopie, andere entfallen */
 for(const[,n]of ops)if(n.dp)n.dp=String(n.dp).split(' ').map(i=>neuId.get(i)).filter(Boolean).join(' ');return ops}
P.aktion({fn:'duplizieren',id:'bd-dup',name:'Duplizieren',run:async x=>{
 const n=desc(x).length,ab=frueh(x),w=await P.form({title:'Duplizieren',text:`${n?`Mit ${pl(n,'Eintrag','Einträgen')} darunter. `:''}${ab?`Das früheste Datum ist der ${fD(ab)}.`:'Termine gibt es noch keine.'}`,fields:[{id:'t',name:'Name der Kopie',type:'text',max:200,pflicht:true,wide:true},...(ab?[{id:'d',name:'Termine',type:'wahl',options:{gleich:'Übernehmen',neu:'Auf einen neuen Beginn legen',ohne:'Weglassen'},std:'gleich'},{id:'s',name:'Neuer Beginn',type:'date',help:'Alle Abstände bleiben gleich.'}]:[]),{id:'auf',name:'Erledigtes in der Kopie wieder öffnen',type:'bool',wide:true}],values:{t:kurz(x.t,190)+' (Kopie)',s:today(),auf:1},ok:'Duplizieren',check:w=>w.d==='neu'&&!w.s?'Bitte den neuen Beginn angeben.':''});
 const y=w&&it(x.id);if(!y)return;const ops=kopie(y,{...w,t:w.t.trim()||y.t});if(save(ops,n?`Dupliziert, mit ${pl(n,'Eintrag','Einträgen')} darunter`:'Dupliziert'))zeig(ops[0][0])}});
P.aktion({fn:'duplizieren',id:'bd-hin',name:'In ein anderes Ziel verschieben',test:()=>P.items().length>1,run:async x=>{const hh=hoehe(x),r=await P.pick({title:`„${kurz(x.t,40)}“ verschieben nach`,filter:p=>!darf(x,p.id,hh)&&p.id!==x.p,not:[x.id]});const y=it(x.id);if(r&&y&&haenge(y.id,r[0]))zeig(y.id)}});
P.aktion({fn:'duplizieren',id:'bd-raus',name:'Zum eigenen Ziel machen',test:x=>!!x.p,run:x=>{if(haenge(x.id,''))zeig(x.id)}});
/* Geschwister in der gezeigten Reihenfolge. Ziele stehen je Bereich, darunter zählt zuerst der Termin. */
const reiheVon=x=>x.p&&it(x.p)?kids(x.p):kids('').filter(g=>area(g)===area(x)),tauschbar=(a,b)=>!!a&&!!b&&(!a.p||(a.e||'')===(b.e||''));
function ordOps(l){const o=l.map(x=>x.ord).sort((a,b)=>a-b),fest=o.every((v,i)=>!i||v>o[i-1]);return l.map((x,i)=>[x,fest?o[i]:vorn0(o[0]+i*.01)]).filter(([x,v])=>x.ord!==v).map(([x,v])=>[x.id,{...x,ord:v}])}
function ordne(id,vor){const x=it(id);if(!x)return;const l=reiheVon(x),i=l.indexOf(x),j=typeof vor==='number'?i+vor:l.findIndex(y=>y.id===vor);if(i<0||j<0||j>=l.length||i===j)return;
 const n=l.slice();n.splice(i,1);n.splice(j,0,x);if(x.p&&!tauschbar(x,l[j])){toast('Einträge mit verschiedenen Terminen stehen nach Datum. Ändere dafür den Termin.');return}save(ordOps(n),'Reihenfolge geändert')}
P.aktion({fn:'duplizieren',id:'bd-ord',name:'Reihenfolge ändern',test:x=>reiheVon(x).length>1,run:x=>ordBlatt(x)});
function ordBlatt(x0){sheet({title:'Reihenfolge ändern',html:()=>{const x=it(x0.id);if(!x)return h`<p>Diesen Eintrag gibt es nicht mehr.</p>`;const l=reiheVon(x);return h`<p class="mut mb">${x.p?`In „${it(x.p).t}“. Einträge mit Termin stehen nach Datum geordnet. Verschieben lässt sich, was denselben oder keinen Termin hat.`:`Ziele im Bereich ${AREA[area(x)]}.`}</p>${l.map((y,i)=>h`<div class="bd-ob${y===x?' an':''}" data-zieh="bd-ord" data-id="${y.id}" data-ablage="bd-ord" data-w="${y.id}"><span class="ti">${y.t}${y.p&&y.e?h` <span class="due">${fD(y.e)}</span>`:''}</span>${[[-1,'hoch'],[1,'runter']].map(([w,t])=>h`<button type="button" class="b bd-ch ${w<0?'ho':'ru'}" data-act="bd.ord" data-id="${y.id}" data-w="${w}" data-k="or${w}${y.id}" aria-label="${y.t} nach ${w<0?'oben':'unten'}"${tauschbar(y,l[i+w])?'':h` disabled`}></button>`)}</div>`)}`}})}
act('bd.ord',b=>ordne(b.dataset.id,+b.dataset.w));P.drop('bd-ord',(id,z)=>ordne(id,z));

/* ==================== Vorlagen ====================
   Ein Muster ist eine Liste von Punkten {l Ebene ab 0, t, s und e Tage ab Beginn, h, c, n, tg, cl, lk}. Die mitgelieferten sind Beispiele mit Richtwerten. */
const MITG=[
['pruefung','Prüfung','Zwölf Wochen vom Durchlesen der Prüfungsordnung bis zum Prüfungstag.',[[0,'Prüfung ablegen',0,84],[1,'Vorbereiten',0,14],[2,'Prüfungsordnung und Themen lesen',,3,1],[2,'Zur Prüfung anmelden',,5,.5],[2,'Unterlagen und alte Prüfungen besorgen',,10,2],[2,'Stoff auf die Wochen verteilen',,14,1],[1,'Lernen',14,63],[2,'Erstes Drittel durcharbeiten',,30,15],[2,'Zweites Drittel durcharbeiten',,46,15],[2,'Letztes Drittel durcharbeiten',,63,15],[1,'Üben',63,83],[2,'Erste Probeprüfung unter echten Bedingungen',,69,3],[2,'Lücken schließen',,76,8],[2,'Zweite Probeprüfung',,79,3],[2,'Das Wichtigste auf einer Seite zusammenfassen',,82,2],[1,'Prüfung schreiben',,84,3]]],
['bewerbung','Bewerbung','Sechs Wochen von der Anzeige bis zur Entscheidung.',[[0,'Bewerbung',0,42],[1,'Unterlagen',0,10],[2,'Stellenanzeige auswerten',,1,1],[2,'Lebenslauf aktualisieren',,4,2],[2,'Anschreiben verfassen',,7,2],[2,'Zeugnisse zusammenstellen',,8,1],[2,'Unterlagen gegenlesen lassen',,10,.5],[1,'Bewerbung abschicken',,11,.5],[1,'Gespräch',14,35],[2,'Nachfragen, falls keine Antwort kommt',,25,.25],[2,'Über den Arbeitgeber informieren',,28,1.5],[2,'Antworten auf häufige Fragen üben',,31,2],[2,'Eigene Fragen aufschreiben',,32,.5],[2,'Gespräch führen',,35,1.5],[1,'Entscheiden',36,42],[2,'Angebot prüfen',,39,1],[2,'Zusagen oder absagen',,42,.25]]],
['projekt','Eigenes Projekt','Zehn Wochen von der Idee bis zur Veröffentlichung.',[[0,'Eigenes Projekt',0,70],[1,'Klären',0,7],[2,'In einem Satz aufschreiben, was am Ende da ist',,2,.5],[2,'Drei vergleichbare Lösungen ansehen',,5,2],[2,'Festlegen, was nicht dazugehört',,7,.5],[1,'Erste Fassung',7,35],[2,'Kleinste brauchbare Fassung skizzieren',,12,2],[2,'Den Kern bauen',,28,16],[2,'Eine Woche lang selbst benutzen',,35,1],[1,'Verbessern',35,60],[2,'Drei Leute um Rückmeldung bitten',,42,1],[2,'Das Wichtigste daraus umsetzen',,55,8],[2,'Kurze Anleitung schreiben',,60,2],[1,'Veröffentlichen',60,70],[2,'Seite oder Ablage vorbereiten',,65,2],[2,'Veröffentlichen und davon erzählen',,70,1]]],
['umzug','Umzug','Zwölf Wochen bis zum Umzugstag, danach zwei zum Ankommen.',[[0,'Umzug',0,98],[1,'Planen',0,28],[2,'Umzugstag festlegen',,7,.5],[2,'Alte Wohnung kündigen',,7,.5,'Oft gelten drei Monate Frist. Sieh im Mietvertrag nach.'],[2,'Kosten überschlagen',,14,1],[2,'Umzugsfirma oder Helfer anfragen',,28,1.5],[1,'Vorbereiten',28,70],[2,'Nachsendeauftrag stellen',,56,.5],[2,'Strom und Internet ummelden',,56,1],[2,'Aussortieren',,63,6],[2,'Kartons besorgen',,63,1],[1,'Umziehen',70,88],[2,'Packen',,82,12],[2,'Umzugstag',,84,10],[2,'Alte Wohnung übergeben',,88,2],[1,'Ankommen',85,98],[2,'Wohnsitz anmelden',,98,1,'In Deutschland innerhalb von zwei Wochen nach dem Einzug.'],[2,'Neue Adresse an Bank, Arbeitgeber und Versicherungen melden',,98,1]]]]
.map(([id,t,text,k])=>({id,t,text,mit:true,k:k.map(([l,t,s,e,h=0,n=''])=>({l,t,s:s??null,e:e??null,h,c:0,n,tg:'',cl:'',lk:''}))}));
/* Muster aus der Datei: jede Angabe prüfen, Ebenen höchstens eine tiefer als davor */
function vorlLies(j){let a;try{a=JSON.parse(String(j||'').slice(0,300000))}catch(_){return null}if(!Array.isArray(a))return null;const r=[],tg=v=>Number.isInteger(v)&&Math.abs(v)<=3650?v:null,T=(v,n)=>typeof v==='string'?v.slice(0,n):'';
 for(const z of a.slice(0,400)){if(!z||typeof z!=='object')continue;const t=T(z.t,200).trim();if(!t)continue;const l=r.length?clamp(Math.trunc(+z.l)||0,1,Math.min(2,r[r.length-1].l+1)):0,e=tg(z.e);let s=tg(z.s);if(s!==null&&e!==null&&s>e)s=null;r.push({l,t,s,e,h:Math.min(2000,num(z.h)),c:Math.min(1e8,num(z.c)),n:T(z.n,5000),tg:P.rein(FELD.tg,T(z.tg,600)),cl:clText(clLies(T(z.cl,8000))),lk:P.okUrl(T(z.lk,1000))})}
 return r.length?r:null}
const vorlagen=()=>memo('bd-vl',()=>recs('v/').map(r=>({id:r.id,t:String(r.t||'Vorlage').slice(0,60),ord:+r.ord||0,k:vorlLies(r.j)})).filter(v=>v.k).sort((a,b)=>a.ord-b.ord||a.t.localeCompare(b.t,'de')));
const vorlLang=k=>Math.max(0,...k.map(z=>Math.max(z.e??0,z.s??0)));
const vorlInfo=v=>{const d=vorlLang(v.k),H=sum(v.k,z=>z.h);return[pl(v.k.length,'Eintrag','Einträge'),d&&(d>=14?pl(Math.round(d/7),'Woche','Wochen'):pl(d,'Tag','Tage')),H&&fN(H)+'\u00a0h'].filter(Boolean).join(', ')};
function vorlVon(x,o={}){const ab=frueh(x),r=[],off=d=>d&&ab?clamp(diffD(ab,d),0,3650):undefined,geh=(y,l)=>{const z={l,t:y.t};for(const[k,v]of[['s',off(y.s)],['e',off(y.e)],['h',o.std===0?0:y.h],['c',y.c],['n',o.not===0?'':y.n],['tg',y.tg],['cl',y.cl&&clText(clLies(y.cl).map(p=>({...p,an:false})))],['lk',y.lk]])if(v||v===0&&(k==='s'||k==='e'))z[k]=v;r.push(z);for(const k of kids(y.id))if(k.st!=='geparkt')geh(k,l+1)};geh(x,0);return r}
P.aktion({fn:'vorlagen',id:'bd-vorl',name:'Als Vorlage speichern',test:x=>kids(x.id).length>0,run:async x=>{
 const k=vorlVon(x);if(k.length>400){toast('Eine Vorlage fasst höchstens 400 Einträge.');return}
 const w=await P.form({title:'Als Vorlage speichern',text:`${pl(k.length,'Eintrag','Einträge')} mit ihren Abständen zum ersten Termin. Erledigtes wird in der Vorlage wieder offen, Geparktes bleibt weg.`,fields:[{id:'t',name:'Name der Vorlage',type:'text',max:60,pflicht:true,wide:true},{id:'std',name:'Stunden mitnehmen',type:'bool'},{id:'not',name:'Notizen mitnehmen',type:'bool'}],values:{t:kurz(x.t,60),std:1,not:1},ok:'Als Vorlage speichern'});
 const y=w&&it(x.id);if(!y)return;const j=JSON.stringify(vorlVon(y,w));if(j.length>250000){toast('Die Vorlage ist zu groß. Lass die Notizen weg.');return}put('v/'+P.uid('v'),{t:w.t.trim(),j,ord:recs('v/').length+1},`Vorlage „${w.t.trim()}“ gespeichert`)}});
function vorlBlatt(ziel){const b=sheet({title:'Vorlagen',cls:'bd-vo',html:()=>{const l=vorlagen(),zeile=v=>h`<div class="bd-zl"><span class="ti"><b>${v.t}</b>${v.text?h`<small>${v.text}</small>`:''}<small>${vorlInfo(v)}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.vein" data-id="${v.id}">Einfügen</button>${v.mit?'':h`<button type="button" class="b klein" data-act="bd.vname" data-id="${v.id}">Umbenennen</button><button type="button" class="b klein bad" data-act="bd.vweg" data-id="${v.id}">Entfernen</button>`}</span></div>`;
 return h`<h3>Eigene Vorlagen</h3>${l.length?l.map(zeile):h`<p class="mut">Noch keine. Öffne ein Ziel oder eine Etappe und wähle „Als Vorlage speichern“.</p>`}<h3 class="mt">Mitgelieferte Vorlagen</h3><p class="mut">Allgemeine Muster zum Anpassen. Abstände und Stunden sind Richtwerte.</p>${MITG.map(zeile)}`}});b.el.ziel=ziel}
const vorlHol=id=>vorlagen().find(v=>v.id===id)||MITG.find(v=>v.id===id);
act('bd.vorl',()=>{const z=pal?wohin(pal,pal.r||lies('')).id:'';pal?.bl.close();vorlBlatt(z&&it(z)&&z!==EINGANG?z:'')});P.cmd({fn:'vorlagen',name:'Vorlage einfügen',run:()=>vorlBlatt()});
act('bd.vname',async b=>{const v=vorlHol(b.dataset.id);if(!v||v.mit)return;const w=await P.form({title:'Vorlage umbenennen',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:v.t},ok:'Umbenennen'});if(w)put('v/'+v.id,{t:w.t.trim()},'Vorlage umbenannt')});
act('bd.vweg',async b=>{const v=vorlHol(b.dataset.id);if(v&&!v.mit&&await P.ask({title:'Vorlage entfernen',text:`„${v.t}“ verschwindet aus deinen Vorlagen. Was du daraus schon angelegt hast, bleibt.`,ok:'Entfernen',bad:true}))save([['v/'+v.id,null]],'Vorlage entfernt')});
/* Wo steht ein Punkt im Plan? Reicht die Tiefe nicht, rücken Schritte neben ihre Etappe, und die Überschrift dazwischen entfällt. */
function vorlPlan(k,o){const z=o.p?it(o.p):null,basis=z?ebene(z)+1:0,L=l=>Math.min(basis+l,2),lang=vorlLang(k)||1,von=o.von||(o.bis?addD(o.bis,-lang):''),f=o.von&&o.bis?Math.max(0,diffD(o.von,o.bis))/lang:1,tag=v=>v===null||!von?'':addD(von,Math.round(v*f));let ausL=99,flach=false;
 const r=k.map((y,i)=>{const n=k[i+1],weg=!!n&&n.l>y.l&&L(n.l)===L(y.l);if(weg)flach=true;const drin=y.l<=ausL&&!o.aus.has(i);if(y.l<=ausL)ausL=drin?99:y.l;return{i,y,l:L(y.l),weg,drin,s:tag(y.s),e:tag(y.e)}});return{r,flach,von,bis:von?addD(von,Math.round(vorlLang(k)*f)):''}}
let vf=null;
function vorlForm(v,ziel=''){
 const f=vf={v,aus:new Set()};sheet({title:`Vorlage „${v.t}“ einfügen`,wide:true,cls:'bd-vf',onClose:()=>{if(vf===f)vf=null},html:h`<form data-sub="bd.vok" data-inp="bd.vf" data-chg="bd.vf"><div class="bd-ei"><div class="gitter">
 <label class="fe wide"><span>Name</span><input class="f" name="t" maxlength="200" value="${v.mit?v.k[0].t:v.t}" required autocomplete="off"></label>
 <label class="fe"><span>Kommt in</span><select class="f" name="p"><option value="">Eigenes Ziel</option>${kids('').flatMap(g=>[g,...kids(g.id)]).map(x=>h`<option value="${x.id}"${x.id===ziel?h` selected`:''}>${x.p?'\u2003':''}${x.t}</option>`)}</select></label>
 <label class="fe" data-t="b"><span>Bereich</span><select class="f" name="b">${Object.entries(AREA).map(([a,t])=>h`<option value="${a}"${(S.a||{pruefung:'studium',bewerbung:'beruf',projekt:'projekt'}[v.mit?v.id:'']||'leben')===a?h` selected`:''}>${t}</option>`)}</select></label>
 <label class="fe"><span>Beginn</span><input class="f" type="date" name="von" value="${today()}"></label><label class="fe"><span>Ende</span><input class="f" type="date" name="bis"></label>
 <p class="mut wide">Kennst du nur das Ende, leere den Beginn, dann wird zurückgerechnet. Mit beiden Daten rücken die Abstände zusammen oder auseinander.</p>
 <label class="chk wide"><input type="checkbox" name="std" checked>${v.mit?'Richtwerte für Stunden übernehmen':'Stunden übernehmen'}</label></div><div class="bd-vv" aria-live="polite"></div></div>
 <div class="row bd-ef"><button type="submit" class="b pri bd-mok">Einfügen</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`});vfNeu()}
const vfLies=()=>{const e=$('.bd-vf form').elements;return{t:e.t.value.trim(),p:it(e.p.value)?e.p.value:'',b:Object.hasOwn(AREA,e.b.value)?e.b.value:'leben',von:okD(e.von.value),bis:okD(e.bis.value),std:e.std.checked,aus:vf.aus}};
function vfNeu(){const o=vfLies(),{k}=vf.v,r=vorlPlan(k,o),d=r.r.filter(z=>z.drin&&!z.weg),H=o.std?sum(d,z=>z.y.h):0,fe=$('.bd-vf form'),um=o.von&&o.bis&&o.bis<o.von;$('[data-t=b]',fe).hidden=!!o.p;const kn=$('.bd-mok',fe);kn.disabled=!d.length||um;kn.textContent=d.length?`${pl(d.length,'Eintrag','Einträge')} einfügen`:'Einfügen';vf.r=r;vf.o=o;
 const st=$('.bd-vb',fe)?.scrollTop||0,f=P.fokus($('.bd-vv',fe));set($('.bd-vv',fe),h`<p><b>${pl(d.length,'Eintrag','Einträge')}</b>${H?`, ${fN(H)} h`:''}${r.von?`, ${fD(r.von)} bis ${fD(r.bis)}`:', ohne Termine'}</p>${um?h`<p class="late">Das Ende liegt vor dem Beginn.</p>`:r.von&&r.von<today()?h`<p class="late">Der Beginn liegt in der Vergangenheit. Mit einem späteren Beginn rücken die Abstände zusammen.</p>`:''}${r.flach?h`<p class="mut">Unter „${kurz(it(o.p).t,40)}“ ist nicht für alle Ebenen Platz. Schritte stehen deshalb direkt darunter.</p>`:''}<div class="bd-vb">${r.r.filter(z=>!z.weg).map(z=>h`<label class="bd-vr l${z.l}${z.drin?'':' aus'}"><input type="checkbox" class="kl" name="z" value="${z.i}" data-k="vz${z.i}"${z.drin?h` checked`:''}><span><span>${z.i?z.y.t:o.t||z.y.t}</span>${z.s?h`<span class="mk">ab ${fDj(z.s)}</span>`:''}${z.e?h`<span class="mk">bis ${fDj(z.e)}</span>`:''}${o.std&&z.y.h?h`<span class="mk">${fN(z.y.h,2)} h</span>`:''}</span></label>`)}</div>`);f();const l=$('.bd-vb',fe);if(l)l.scrollTop=st}
const vfWas=(f,e)=>{if(!vf)return;const t=e.target;if(t.name==='z'){if(e.type!=='change')return;t.checked?vf.aus.delete(+t.value):vf.aus.add(+t.value)}vfNeu()};inp('bd.vf',vfWas);chg('bd.vf',vfWas);
act('bd.vein',b=>{const v=vorlHol(b.dataset.id),d=b.closest('dialog'),z=d.ziel||'';d.close();if(v)vorlForm(v,z)});
function vorlOps(r,o){const pid=['','',''],ops=[];for(const z of r){if(!z.drin||z.weg)continue;const{y}=z,p=pid.slice(0,z.l).reverse().find(Boolean)||o.p||'';
  const n=neu({t:z.i?y.t:o.t||y.t,p,b:p?'':o.b,s:z.s,e:z.e,h:o.std?y.h:0,c:y.c,n:y.n,tg:y.tg,cl:y.cl,lk:y.lk},ops.length);ops.push(n);pid[z.l]=n[0];for(let i=z.l+1;i<3;i++)pid[i]=''}return ops}
sub('bd.vok',()=>{vfNeu();const{r,o,v}=vf;if(o.von&&o.bis&&o.bis<o.von)return;const ops=vorlOps(r.r,o);if(!ops.length)return;$('.bd-vf').close();if(save(ops,`Vorlage „${v.t}“ eingefügt, ${pl(ops.length,'Eintrag','Einträge')}`)){for(const[i,x]of ops)if(ebene(it(i))<2&&!x.p)S.open[i]=1;if(o.p)S.open[o.p]=1;zeig(ops[0][0])}});

/* ==================== Genaue Suche ====================
   Wörter müssen alle vorkommen, „oder“, „-“, Klammern und Anführungszeichen gelten wie gewohnt, dazu Angaben wie bereich:geld oder h>2.
   Was sich nicht deuten lässt, wird als Wort gesucht. qBaum liefert {k:'und|oder|nicht|wort|test', t Erklärung, fremd: gesucht als Wort}. */
const fz=s=>falte(s).replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/ss/g,'s').replace(/[^a-z0-9]/g,'');
const HATS={datum:['einen Termin',x=>x.e],termin:0,beginn:['einen Beginn',x=>x.s],stunden:['Stunden',x=>x.h],schatzung:0,kosten:['Kosten',x=>x.c],notiz:['eine Notiz',x=>x.n],schlagwort:['ein Schlagwort',x=>x.tg],tag:0,link:['einen Link',x=>x.lk],checkliste:['eine Checkliste',x=>x.cl],schritte:['Einträge darunter',x=>kids(x.id).length],unterpunkte:0};
HATS.termin=HATS.datum;HATS.schatzung=HATS.stunden;HATS.tag=HATS.schlagwort;HATS.unterpunkte=HATS.schritte;
const STS={offen:'offen',lauft:'laeuft',fertig:'fertig',erledigt:'fertig',geparkt:'geparkt'};
const ISTS={uberfallig:['überfällig',late],ziel:['ein Ziel',x=>!x.p],etappe:['eine Etappe',x=>!!x.p&&kids(x.id).length>0],schritt:['ein Schritt',isLeaf],heute:['heute dran',x=>!done(x)&&(x.e===today()||hat('pd')&&x.pd===today())],woche:['diese Woche fällig',x=>x.e>=montag(today())&&x.e<=addD(montag(today()),6)],vorschlag:['ein Vorschlag',x=>x.q==='vorschlag']};
/* Angaben, nach denen sich fragen lässt: feste und die der eingeschalteten Funktionen, unter Name und Kennung */
const suchFelder=()=>memo('bd-sf',()=>{const m=new Map(),T=(n,name,typ,hol,f)=>n.forEach(k=>m.has(k)||m.set(k,{name,typ,hol,f}));
 T(['bis','fallig','ende','termin'],'Bis','date',x=>x.e);T(['ab','beginn','von'],'Beginn','date',x=>x.s);T(['erledigt','fertigam'],'Erledigt am','date',x=>x.d);T(['h','stunden','std'],'Stunden','num',x=>x.h);T(['kosten','euro','c'],'Kosten','num',x=>x.c);
 T(['titel','name'],'Name','text',x=>x.t);T(['notiz'],'Notiz','text',x=>x.n);T(['ziel'],'Ziel','text',x=>root(x).t);T(['in','unter'],'Unter','text',x=>[x,...anc(x)].map(y=>y.t).join('\n'));if(on('tags'))T(['tag','schlagwort'],'Schlagwort','tags',x=>[x,...anc(x)].flatMap(tagsVon));
 for(const f of Object.values(FELD)){if(!hat(f.id)||f.versteckt||!f.name||f.id==='tg')continue;const a=feldArt(f),n=[fz(f.name),fz(f.name.split(',')[0]),fz(f.xl||''),f.id.replace(/^u_/,'')].filter(Boolean);T(n,f.name.split(',')[0],a==='area'||a==='url'||a==='time'?'text':a,x=>x[f.id]||'',f)}return m});
const OPT={'<':'vor','>':'nach','<=':'bis','>=':'ab'},OPN={'<':'unter','>':'über','<=':'höchstens','>=':'mindestens'};
/* Ein einzelnes Wort mit Angabe: „bis<1.6.2027“, „h>2“, „-“ ist schon weg. Liefert einen Test oder null. */
function qAngabe(r){
 const i=r.search(/[:<>=]/);if(i<1||i===r.length-1&&r.length<2)return null;const name=fz(r.slice(0,i)),op0=/^:?(<=|>=|<|>|=)?/.exec(r.slice(i)),op=(op0[1]||'').replace(/^=$/,''),w=r.slice(i+op0[0].length).trim(),fw=fz(w);
 if(!w)return['bereich','b','status','ist','mit','ohne'].includes(name)||suchFelder().has(name)?{k:'test',leer:true,f:()=>true,t:''}:null;const ja=(t,f)=>({k:'test',t,f}),vor=(o,l)=>Object.keys(o).filter(k=>fz(k).startsWith(fw)||fz(String(l?l(o[k]):o[k])).startsWith(fw));
 if(!op){
  if(name==='bereich'||name==='b'){const l=vor(AREA);return l.length&&fw?ja('Bereich '+l.map(k=>AREA[k]).join(' oder '),x=>l.includes(area(x))):null}
  if(name==='status'){const k=Object.keys(STS).find(k=>k.startsWith(fw));return k&&fw?ja('Status '+ST[STS[k]],x=>eff(x)===STS[k]):null}
  if(name==='ist'){const k=Object.keys(ISTS).find(k=>k.startsWith(fw)),s=Object.keys(STS).find(k=>k.startsWith(fw));if(!fw)return null;if(k)return ja('ist '+ISTS[k][0],ISTS[k][1]);return s?ja('ist '+ST[STS[s]].toLowerCase(),x=>eff(x)===STS[s]):null}
  if(name==='mit'||name==='ohne'){const k=Object.keys(HATS).find(k=>k===fw)||Object.keys(HATS).find(k=>fw.length>2&&k.startsWith(fw)),F=!k&&suchFelder().get(fw),g=k?HATS[k][1]:F&&(x=>Array.isArray(F.hol(x))?F.hol(x).length:F.hol(x));if(!g)return null;const n=k?HATS[k][0]:'„'+F.name+'“';return name==='mit'?ja('mit '+n,x=>!!g(x)):ja('ohne '+n.replace(/^eine?n? /,''),x=>!g(x))}}
 const F=suchFelder().get(name);if(!F)return null;
 if(F.typ==='num'){const m=/^(\d+(?:[.,]\d+)?)(?:-(\d+(?:[.,]\d+)?))?$/.exec(w);if(!m)return null;const a=+m[1].replace(',','.'),b=m[2]?+m[2].replace(',','.'):a,v=x=>+F.hol(x)||0;return op?ja(`${F.name} ${OPN[op]} ${fN(a,2)}`,{'<':x=>v(x)&&v(x)<a,'>':x=>v(x)>a,'<=':x=>v(x)&&v(x)<=a,'>=':x=>v(x)>=a}[op]):ja(`${F.name} ${fN(a,2)}${m[2]?' bis '+fN(b,2):''}`,x=>v(x)>=a&&v(x)<=b)}
 if(F.typ==='date'){const W=w.split(/\s+/).map(r=>({r,f:falte(r)})),z=zeit(W,0,today(),true)||(z=>z&&{von:z.e||z.s,bis:z.e||z.s})(frist(W,0,today()));if(!z||!z.von)return null;const d=F.hol,t=op==='<'||op==='>='?fD(z.von):op?fD(z.bis):z.von===z.bis?fD(z.von):fD(z.von)+' bis '+fD(z.bis);
  return ja(op?`${F.name} ${OPT[op]} ${t}`:`${F.name} ${z.von===z.bis?'am ':''}${t}`,{'<':x=>d(x)&&d(x)<z.von,'>':x=>d(x)>z.bis,'<=':x=>d(x)&&d(x)<=z.bis,'>=':x=>d(x)>=z.von,'':x=>d(x)>=z.von&&d(x)<=z.bis}[op])}
 if(op)return null;if(F.typ==='tags')return ja('Schlagwort #'+w,x=>F.hol(x).some(t=>fz(t).startsWith(fw)));
 if(F.typ==='bool'){const an=!/^(nein|0|aus)$/.test(fw);return ja(`${F.name} ${an?'ja':'nein'}`,x=>!!F.hol(x)===an)}
 if(F.typ==='wahl'){const o=optn(F.f),l=vor(o);return l.length&&fw?ja(`${F.name} ${l.map(k=>o[k]).join(' oder ')}`,x=>l.includes(String(F.hol(x)))):null}
 const g=falte(w);return ja(`${F.name} enthält „${w}“`,x=>falte(F.typ==='ids'?feldText(F.f,F.hol(x)):F.hol(x)).includes(g))}
const ZU={'"':'"','„':'“”"','“':'”"“','»':'«','«':'»'};
function qTeile(q){const t=[];let i=0,tief=0;while(i<q.length&&t.length<120){const c=q[i];if(/\s/.test(c)){i++;continue}if(c==='('){t.push({k:'('});tief++;i++;continue}if(c===')'&&tief){t.push({k:')'});tief--;i++;continue}
  let r='',zitat=false,j=i;while(j<q.length){const d=q[j];if(Object.hasOwn(ZU,d)){let e=j+1;while(e<q.length&&!ZU[d].includes(q[e]))e++;if(e<q.length){if(!r||r==='-')zitat=true;r+=q.slice(j+1,e);j=e+1;continue}j++;continue}if(/\s/.test(d)||d===')'&&tief)break;if(d==='('&&r==='-')break;r+=d;j++}
  i=Math.max(j,i+1);if(r==='-'&&q[i]==='(')t.push({k:'-'});else if(r.startsWith('-')&&r.length>1){t.push({k:'-'});t.push({k:'w',r:r.slice(1),zitat})}else if(r&&r!=='-')t.push({k:'w',r,zitat})}return t}
function qBaum(q){
 const T=qTeile(String(q||'').toLowerCase().slice(0,400));let i=0,fremd=[];const wort=(r)=>({k:'wort',w:worte(r.replace(/\s+/g,'\u0001')).map(l=>l.map(z=>z.replace(/\u0001/g,' ')))[0]||[''],t:'„'+r+'“'}),istW=(z,l)=>z&&z.k==='w'&&!z.zitat&&l.includes(z.r);
 const atom=()=>{const z=T[i];if(!z)return null;if(z.k==='-'||istW(z,['nicht','not'])&&T[i+1]&&T[i+1].k!==')'){i++;const x=atom();return x&&(x.leer?x:{k:'nicht',x,t:'nicht '+(x.k==='oder'||x.k==='und'?`(${x.t})`:x.t)})}
  if(z.k==='('){i++;const x=oder();if(T[i]?.k===')')i++;return x}if(z.k===')'){i++;return atom()}i++;if(z.zitat)return wort(z.r);
  if(/^#[\p{L}\d_/-]+$/u.test(z.r)&&on('tags')){const g=falte(z.r.slice(1));return{k:'test',t:'Schlagwort '+z.r,f:x=>[x,...anc(x)].some(y=>tagsVon(y).some(t=>falte(t)===g||falte(t).startsWith(g+'/')))}}
  const a=qAngabe(z.r);if(a)return a;if(/^[\p{L}_]+(:|[<>]=?)/u.test(z.r))fremd.push(z.r);return wort(z.r)};
 const verb=(l,k,w)=>{l=l.filter(x=>x&&!x.leer);return l.length<2?l[0]||null:{k,l,t:l.map(x=>x.k==='oder'&&k==='und'?`(${x.t})`:x.t).join(w)}};
 const und=()=>{const l=[];while(T[i]&&T[i].k!==')'){if(istW(T[i],['oder','or','|'])&&l.length)break;if(istW(T[i],['und','and','&'])&&l.length&&T[i+1]){i++;continue}const x=atom();if(x)l.push(x)}return verb(l,'und',' und ')};
 const oder=()=>{const l=[und()];while(istW(T[i],['oder','or','|'])){i++;l.push(und())}return verb(l,'oder',' oder ')};
 const l=[];while(i<T.length){const v=i,x=oder();if(x)l.push(x);if(i===v)i++}const b=verb(l,'und',' und ');const nurW=x=>!x||x.k==='wort'||x.k==='und'&&x.l.every(nurW);return{b,fremd,einfach:!T.some(z=>z.zitat)&&nurW(b)}}
/* Text eines Eintrags samt allem darüber: Passt das Ziel, passen auch seine Schritte */
const qText=()=>memo('bd-qt',()=>{const m=new Map(),f=x=>{let r=m.get(x.id);if(r===undefined){const p=par(x);r=falte(x.t+'\n'+x.n+(x.tg?'\n#'+x.tg.split(' ').join(' #'):''))+(p?'\n'+f(p):'');m.set(x.id,r)}return r};items().forEach(f);return m});
const qPasst=(b,x)=>!b?true:b.k==='und'?b.l.every(y=>qPasst(y,x)):b.k==='oder'?b.l.some(y=>qPasst(y,x)):b.k==='nicht'?!qPasst(b.x,x):b.k==='wort'?(z=>b.w.some(w=>z.includes(w)))(qText().get(x.id)||''):!!b.f(x);
const qFrage=q=>memo('bd-q:'+q,()=>qBaum(q));
P.provide('treffer','suche',(x,q)=>qPasst(qFrage(q).b,x));
/* Der Kern zeigt zu jedem Treffer alles darunter. Bei „status:offen“ wäre das falsch, deshalb prüft der Filter jeden Eintrag noch einmal selbst. */
P.filter({fn:'suche',id:'bd-suche',test:x=>{const q=S.q.trim().toLowerCase();return!q||qPasst(qFrage(q).b,x)},html:()=>{const q=S.q.trim().toLowerCase(),r=q?qFrage(q):null;return h`<button type="button" class="b klein" data-act="bd.hilfe">Suchhilfe</button>${r&&(!r.einfach||r.fremd.length)?h`<p class="mut bd-sv">${r.b&&!r.einfach?`Gesucht wird: ${r.b.t}.`:''}${r.fremd.length?` Als Wort gesucht, weil unbekannt: ${r.fremd.map(z=>`„${z}“`).join(', ')}.`:''}</p>`:''}`}});
const qBsp=()=>{const d=addM(today().slice(0,8)+'01',2);return[['bereich:geld status:offen','Offenes im Bereich Geld'],[`bis<${fD(d)} ohne:stunden`,`Bis vor den ${fD(d)}, noch ohne Schätzung`],['ist:überfällig','Alles, was überfällig ist'],['h>4 ist:schritt','Schritte über 4 Stunden'],['(antrag oder formular) -steuer','Eines der beiden Wörter, aber nicht „steuer“'],['"erste fassung"','Genau diese Wortfolge'],...(on('tags')?[['#'+(alleTags()[0]?.[0]||'lernen'),'Alles mit diesem Schlagwort']]:[]),['bis:'+falte(MON[+addM(today(),1).slice(5,7)-1]),'Fällig in diesem Monat']]};
/* Die Angaben der eingeschalteten Funktionen, jede einmal unter dem kürzesten Namen, den die Suche auch versteht: „Wiederholen bis“ wird wiederholenBis */
const qNamen=()=>{const m=suchFelder();return[...new Set([...m.values()].map(z=>z.f).filter(Boolean))].map(f=>[f.xl,f.name.split(',')[0],f.name].find(n=>n&&m.get(fz(n))?.f===f)).filter(Boolean).map(n=>n.split(/[^\p{L}\d]+/u).filter(Boolean).map((w,i)=>i?w[0].toUpperCase()+w.slice(1):w.toLowerCase()).join('')+':')};
act('bd.hilfe',()=>{const eig=qNamen();sheet({title:'Suchhilfe',html:h`<p class="mut">Tippe auf ein Beispiel, um es auszuprobieren.</p>${qBsp().map(([q,t])=>h`<button type="button" class="mz bd-qb" data-act="bd.qbsp" data-w="${q}"><code>${q}</code><small>${t}</small></button>`)}
 <h3 class="mt">Was die Suche versteht</h3><dl class="bd-dl">${[['Mehrere Wörter','müssen alle vorkommen, im Namen, in der Notiz oder in dem, was darüber liegt'],['oder','eines von beiden genügt, Klammern fassen zusammen'],['-wort','kommt nicht vor'],['"zwei wörter"','stehen genau so da'],['bereich: status: ziel: in:','zum Beispiel status:läuft oder in:"kapitel eins"'],['bis ab erledigt','mit : < > und einem Datum, auch heute, märz, 2028 oder q3'],['h kosten',h`mit : < > und einer Zahl, <span class="bd-nb">h:2-5</span> heißt von 2 bis 5`],['ist:','offen, läuft, fertig, geparkt, überfällig, ziel, etappe, schritt, heute, woche'],['mit: ohne:','datum, beginn, stunden, kosten, notiz, schlagwort, link, checkliste']].map(([a,b])=>h`<dt><code>${a}</code></dt><dd>${b}</dd>`)}${eig.length?h`<dt>Weitere Angaben</dt><dd>${eig.join(' ')}</dd>`:''}</dl>`})});
act('bd.qbsp',b=>{const q=b.dataset.w;b.closest('dialog').close();const los=()=>{filtern({q});if(!P.VIEW[S.v]?.filter)P.go('ziele')};if(on('suche'))los();else P.ask({title:'Genaue Suche',text:'„Genaue Suche“ ist ausgeschaltet. Willst du sie einschalten?',ok:'Einschalten'}).then(ja=>{if(ja){P.schalte(['suche'],true);los()}})});

/* ==================== Gespeicherte Ansichten ====================
   Gemerkt wird, was die Filterzeile und die Ansicht selbst ausmacht. Beim Zurückholen wird jede Angabe geprüft. */
const AZ={bdTg:'text',bdOf:'zahl',bdLg:'text',bdLs:'text',bdLr:'zahl',bdLf:'liste',bdRg:'text',bdQe:'text',bdGz:'text'};
const anJetzt=()=>{const j={};for(const k in AZ)if(S[k]!==undefined&&S[k]!==''&&S[k]!==0)j[k]=S[k];return{v:S.v,q:S.q.trim(),a:S.a,y:S.y,p:S.p?1:0,so:S.so,sp:S.sp.join(' '),lv:S.lv,j:JSON.stringify(j)}};
const anListe=()=>memo('bd-an',()=>recs('a/').filter(r=>typeof r.v==='string'&&Object.hasOwn(P.VIEW,r.v)).map(r=>({...r,t:String(r.t||'Ohne Namen').slice(0,60)})).sort((a,b)=>(+a.ord||0)-(+b.ord||0)||a.t.localeCompare(b.t,'de')));
const anGleich=(a,b)=>['v','q','a','y','so','sp','lv','j'].every(k=>String(a[k]??'')===String(b[k]??''))&&!!a.p===!!b.p,anAktiv=()=>{const j=anJetzt();return anListe().find(a=>anGleich(a,j))};
function anHol(id){const a=anListe().find(z=>z.id===id);if(!a)return;const V=P.VIEW[a.v];if(V.fn&&!on(V.fn)){P.ask({title:a.t,text:`Diese Ansicht braucht „${P.FN[V.fn].name}“. Die Funktion ist ausgeschaltet. Willst du sie einschalten?`,ok:'Einschalten'}).then(ja=>{if(ja){P.schalte([V.fn],true);anHol(id)}});return}
 let j={};try{const z=JSON.parse(String(a.j||'{}').slice(0,5000));if(z&&typeof z==='object')j=z}catch(_){}
 for(const[k,art]of Object.entries(AZ)){const v=Object.hasOwn(j,k)?j[k]:undefined;S[k]=art==='zahl'?(v?1:0):art==='liste'?(Array.isArray(v)?v.filter(i=>typeof i==='string').slice(0,30):undefined):typeof v==='string'?v.slice(0,80):undefined;if(S[k]===undefined)delete S[k]}
 S.so=String(a.so||'plan').slice(0,40);S.sp=String(a.sp||'').split(' ').filter(Boolean).slice(0,40);S.lv=['0','1','s'].includes(a.lv)?a.lv:'1';filtern({q:String(a.q||'').slice(0,400),a:Object.hasOwn(AREA,a.a||'')?a.a:'',y:YRS.includes(a.y)?a.y:'',p:!!a.p});P.go(a.v)}
async function anSichern(){const w=await P.form({title:'Ansicht speichern',text:`Merkt sich „${P.VIEW[S.v].name}“ mit Suche, Filter, Sortierung und Spalten.`,fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:S.q.trim()||(S.a?AREA[S.a]:'')},ok:'Speichern'});if(!w)return;const t=w.t.trim(),alt=anListe().find(a=>a.t===t);
 if(alt&&!await P.ask({title:'Name schon vergeben',text:`„${t}“ gibt es schon. Willst du die Ansicht mit dem jetzigen Stand überschreiben?`,ok:'Überschreiben'}))return;save([['a/'+(alt?alt.id:P.uid('a')),{t,...anJetzt(),ord:alt?+alt.ord||0:anListe().length+1}]],alt?`Ansicht „${t}“ überschrieben`:`Ansicht „${t}“ gespeichert`)}
P.filter({fn:'ansichten',id:'bd-ansichten',test:()=>true,html:()=>{const l=anListe(),an=anAktiv();return h`<select class="f" id="bd-fa" aria-label="Gespeicherte Ansichten" data-chg="bd.fa"><option value="">${l.length?'Gespeicherte Ansichten':'Ansicht speichern'}</option>${l.map(a=>h`<option value="o:${a.id}"${an===a?h` selected`:''}>${a.t}</option>`)}<option value="*neu">Diese Ansicht speichern</option>${l.length?h`<option value="*alle">Ansichten verwalten</option>`:''}</select>`}});
chg('bd.fa',e=>{const w=e.value;if(w.startsWith('o:'))return anHol(w.slice(2));later();if(w==='*neu')anSichern();else if(w==='*alle')anBlatt()});
function anBlatt(){sheet({title:'Gespeicherte Ansichten',html:()=>{const l=anListe();return h`${l.length?l.map(a=>h`<div class="bd-zl"><button type="button" class="ti" data-act="bd.anauf" data-id="${a.id}"><b>${a.t}</b><small>${[P.VIEW[a.v].name,a.q&&`Suche „${kurz(a.q,40)}“`,a.a&&AREA[a.a],a.y].filter(Boolean).join(', ')}</small></button><span class="bd-zb"><button type="button" class="b klein" data-act="bd.anname" data-id="${a.id}">Umbenennen</button><button type="button" class="b klein bad" data-act="bd.anweg" data-id="${a.id}">Entfernen</button></span></div>`):h`<p>Noch keine. Stell eine Ansicht so ein, wie du sie öfter brauchst, und speichere sie unter einem Namen.</p>`}<div class="row mt"><button type="button" class="b" data-act="bd.anneu">Jetzige Ansicht speichern</button></div>`}})}
act('bd.anl',()=>anBlatt());act('bd.anneu',b=>{b.closest('dialog').close();anSichern()});act('bd.anauf',b=>{b.closest('dialog').close();anHol(b.dataset.id)});
act('bd.anname',async b=>{const a=anListe().find(z=>z.id===b.dataset.id);if(!a)return;const w=await P.form({title:'Ansicht umbenennen',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true,wide:true}],values:{t:a.t},ok:'Umbenennen'});if(w)put('a/'+a.id,{t:w.t.trim()},'Ansicht umbenannt')});
act('bd.anweg',b=>{const a=anListe().find(z=>z.id===b.dataset.id);if(a)save([['a/'+a.id,null]],`Ansicht „${a.t}“ entfernt`)});
P.cmd({fn:'ansichten',name:'Diese Ansicht speichern',run:()=>anSichern()});P.cmd({fn:'ansichten',name:'Gespeicherte Ansichten verwalten',run:()=>anBlatt()});

/* ==================== Eigene Felder ====================
   Die Festlegungen kommen aus der Datei und werden geprüft, bevor daraus ein Feld wird. */
const EA={text:'Text',num:'Zahl',wahl:'Auswahl',bool:'Ja oder nein',date:'Datum'},EF={'':'Alle Einträge',z:'Nur Ziele',s:'Nur Etappen und Schritte'};
const EXCEL=['id','gehört zu','ebene','bereich','was','beginn','bis','status','stunden','kosten','notiz'];
function feldLies(r){
 if(!/^[a-z0-9]{1,20}$/.test(r.id)||typeof r.t!=='string'||!r.t.trim()||!Object.hasOwn(EA,r.ty))return null;const o=new Map();
 if(r.ty==='wahl'){let l;try{l=JSON.parse(String(r.op||'[]').slice(0,20000))}catch(_){return null}if(!Array.isArray(l))return null;for(const z of l.slice(0,40))if(Array.isArray(z)&&/^[a-z0-9]{1,12}$/i.test(z[0])&&typeof z[1]==='string'&&z[1].trim()&&!o.has(z[0]))o.set(z[0],z[1].trim().slice(0,60));if(!o.size)return null}
 return{id:r.id,t:r.t.trim().slice(0,40),ty:r.ty,op:o,un:r.ty==='num'&&typeof r.un==='string'?r.un.trim().slice(0,12):'',fu:Object.hasOwn(EF,r.fu||'')?r.fu||'':'',ord:+r.ord||0}}
const eigFelder=()=>recs('f/').map(feldLies).filter(Boolean).sort((a,b)=>a.ord-b.ord||a.t.localeCompare(b.t,'de')).slice(0,40);
let feldSig='';
function felderLaden(){
 const l=eigFelder(),sig=JSON.stringify(l.map(f=>[f.id,f.t,f.ty,[...f.op],f.un,f.fu]));if(sig===feldSig)return;feldSig=sig;for(const k of Object.keys(FELD))if(k.startsWith('u_'))delete FELD[k];
 const da=new Set([...EXCEL,...Object.values(FELD).map(f=>(f.xl||'').toLowerCase())]);
 for(const f of l){let xl=f.t;for(let i=2;da.has(xl.toLowerCase());i++)xl=`${f.t} (eigenes Feld${i>2?' '+(i-1):''})`;da.add(xl.toLowerCase());
  P.field({id:'u_'+f.id,fn:'eigenefelder',type:f.ty,sec:'Eigene Felder',name:f.t,col:true,xl,unit:f.un||undefined,...(f.ty==='wahl'?{options:Object.fromEntries(f.op)}:{}),...(f.ty==='text'?{max:300}:{}),...(f.ty==='num'?{min:-1e9,max:1e9}:{}),...(f.fu?{nur:x=>f.fu==='z'?!x.p:!!x.p}:{})})}
 /* Die Einträge neu lesen, damit ihre Werte zur jetzigen Festlegung passen */
 if(P.loaded){P.take(Store.data);later()}}
hook('start','',felderLaden);hook('draw','',felderLaden);hook('saved','',ops=>{if(ops.some(([k])=>k.startsWith('f/')))felderLaden()});
const feldNutzer=id=>items().filter(x=>x['u_'+id]);
function feldBlatt(){sheet({title:'Eigene Felder',html:()=>{const l=eigFelder();return h`<p class="mut mb">Sie erscheinen im Eintrag, in der Tabelle, beim Austausch mit Excel und in der Freien Liste.</p>${l.map(f=>h`<div class="bd-zl"><span class="ti"><b>${f.t}</b><small>${[EA[f.ty]+(f.un?` in ${f.un}`:''),f.ty==='wahl'&&[...f.op.values()].slice(0,6).join(', ')+(f.op.size>6?' …':''),f.fu&&EF[f.fu],feldNutzer(f.id).length?`Bei ${pl(feldNutzer(f.id).length,'Eintrag','Einträgen')} ausgefüllt`:'Noch nirgends ausgefüllt'].filter(Boolean).join('. ')}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.feld" data-id="${f.id}">Ändern</button><button type="button" class="b klein bad" data-act="bd.feldweg" data-id="${f.id}">Entfernen</button></span></div>`)}${l.length?'':h`<p>Noch keine. Beispiele: Ort, Ansprechperson, Raumnummer, Schwierigkeit.</p>`}<div class="row mt"><button type="button" class="b pri" data-act="bd.feld">Feld anlegen</button></div>`}})}
act('bd.felder',()=>feldBlatt());P.cmd({fn:'eigenefelder',name:'Eigene Felder festlegen',run:()=>feldBlatt()});
slot('tabelle-kopf','eigenefelder',()=>P.rw?h`<button type="button" class="b" data-act="bd.felder">Eigene Felder</button>`:'');
/* Zeilen den alten Auswahlen zuordnen: gleicher Text behält seinen Schlüssel, an derselben Stelle geändert heißt umbenannt */
function wahlOrdnen(alt,zeilen){const nachText=new Map([...alt].map(([k,t])=>[t.toLowerCase(),k])),L=[...alt.keys()],bleibt=new Set(zeilen.map(t=>nachText.get(t.toLowerCase())).filter(Boolean)),benutzt=new Set(bleibt);
 return zeilen.map((t,i)=>{let k=nachText.get(t.toLowerCase());if(!k&&L[i]&&!bleibt.has(L[i])&&!benutzt.has(L[i]))k=L[i];if(!k){let n=1;while(alt.has('w'+n)||benutzt.has('w'+n))n++;k='w'+n}benutzt.add(k);return[k,t]})}
act('bd.feld',async b=>{
 const f=b.dataset.id?eigFelder().find(z=>z.id===b.dataset.id):null;if(b.dataset.id&&!f)return;const nutz=f?feldNutzer(f.id):[],fest=nutz.length>0;
 const w=await P.form({title:f?`Feld „${f.t}“ ändern`:'Feld anlegen',text:fest?`Bei ${pl(nutz.length,'Eintrag','Einträgen')} ausgefüllt. Die Art bleibt deshalb „${EA[f.ty]}“.`:'',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true},...(fest?[]:[{id:'ty',name:'Art',type:'wahl',options:EA,std:'text'}]),...(!fest||f.ty==='wahl'?[{id:'op',name:'Auswahl, eine je Zeile',type:'area',max:2500,help:'Nur für die Art „Auswahl“.'}]:[]),...(!fest||f.ty==='num'?[{id:'un',name:'Einheit',type:'text',max:12,help:'Nur für die Art „Zahl“, zum Beispiel km.'}]:[]),{id:'fu',name:'Gilt für',type:'wahl',options:EF,std:''}],
  values:f?{t:f.t,ty:f.ty,op:[...f.op.values()].join('\n'),un:f.un,fu:f.fu}:{ty:'text'},ok:f?'Speichern':'Anlegen',check:w=>{const ty=fest?f.ty:w.ty,t=w.t.trim().toLowerCase(),l=zl(w.op);
   if(EXCEL.includes(t)||Object.values(FELD).some(z=>z.id!=='u_'+f?.id&&((z.xl||'').toLowerCase()===t||(z.name||'').toLowerCase()===t)))return'Diesen Namen gibt es schon. Bitte einen anderen wählen.';
   if(ty!=='wahl')return'';if(!l.length)return'Bitte mindestens eine Auswahl eintragen.';if(l.length>40)return'Höchstens 40 Auswahlen.';if(l.some(z=>z.length>60))return'Eine Auswahl hat höchstens 60 Zeichen.';if(new Set(l.map(z=>z.toLowerCase())).size<l.length)return'Eine Auswahl steht doppelt da.';
   if(f?.ty==='wahl'){const da=new Set(wahlOrdnen(f.op,l).map(z=>z[0]));for(const[k,name]of f.op){const n=da.has(k)?0:nutz.filter(x=>x['u_'+f.id]===k).length;if(n)return`„${name}“ ist bei ${pl(n,'Eintrag','Einträgen')} gesetzt. Ändere sie zuerst oder lass die Auswahl stehen.`}}return''}});
 if(!w)return;const ty=fest?f.ty:w.ty,id=f?f.id:(Date.now().toString(36)+Math.random().toString(36).slice(2,6)).slice(0,20);
 if(save([['f/'+id,{t:w.t.trim(),ty,...(ty==='wahl'?{op:JSON.stringify(wahlOrdnen(f?.ty==='wahl'?f.op:new Map(),zl(w.op)))}:{}),...(ty==='num'?{un:w.un.trim()}:{}),fu:w.fu,ord:f?f.ord:Math.max(0,...eigFelder().map(z=>z.ord))+1}]],f?'Feld geändert':`Feld „${w.t.trim()}“ angelegt`)&&!f){S.sp=[...new Set([...S.sp,'u_'+id])];keep()}});
const zl=v=>[...String(v||'').split(/\r?\n/).map(z=>z.trim()).filter(Boolean)];
act('bd.feldweg',async b=>{const f=eigFelder().find(z=>z.id===b.dataset.id),n=f?feldNutzer(f.id).length:0;if(f&&await P.ask({title:`Feld „${f.t}“ entfernen`,text:n?`Bei ${pl(n,'Eintrag','Einträgen')} ist es ausgefüllt. Diese Angaben sind danach nicht mehr zu sehen. Mit „Rückgängig“ kommen Feld und Angaben zurück.`:'Das Feld ist nirgends ausgefüllt.',ok:'Entfernen',bad:true}))save([['f/'+f.id,null]],`Feld „${f.t}“ entfernt`)});

/* ==================== Papierkorb ====================
   Jeder gelöschte Eintrag wird ein Datensatz p/<id>. b verbindet, was zusammen gelöscht wurde. */
const korbAlt=d=>okD(d)?diffD(d,today()):0;
hook('ops','papierkorb',ops=>{
 const tage=opt('papierkorb.tage'),T=today(),mehr=[],weg=ops.filter(([k,n])=>!n&&!k.includes('/')&&it(k)),b=Date.now().toString(36);
 for(const[k]of weg.slice(0,3000)){const x=it(k),{id:_,u:_u,...d}=x;mehr.push(['p/'+k,{j:JSON.stringify(d),d:T,b,a:area(x),o:pfad(x).slice(0,300)}])}
 /* Aufgeräumt wird nebenbei: zu Altes und was es wieder gibt */
 const neuDa=new Set(ops.filter(([k,n])=>n&&!k.includes('/')).map(([k])=>k)),da=new Set(ops.map(([k])=>k));for(const r of recs('p/')){if(da.has(r.key)||mehr.some(m=>m[0]===r.key))continue;if(korbAlt(r.d)>=tage||neuDa.has(r.id)||it(r.id)&&!weg.some(([k])=>k===r.id))mehr.push([r.key,null])}
 return mehr});
const korbLies=r=>{let j;try{j=JSON.parse(String(r.j||'').slice(0,200000))}catch(_){return null}if(!j||typeof j!=='object'||Array.isArray(j)||!/^[A-Za-z0-9_-]{1,80}$/.test(r.id))return null;return{id:r.id,x:P.norm(r.id,j),d:okD(r.d),b:String(r.b||''),a:Object.hasOwn(AREA,r.a||'')?r.a:'leben',o:String(r.o||'').slice(0,300)}};
const korb=()=>memo('bd-pk',()=>new Map(recs('p/').filter(r=>!it(r.id)).map(korbLies).filter(Boolean).map(z=>[z.id,z])));
/* Alles, was unter id lag und zusammen gelöscht wurde */
const korbDrunter=(id,K=korb(),b=K.get(id)?.b,tief=0)=>tief>3?[]:[...K.values()].filter(z=>z.x.p===id&&z.b===b).sort((p,q)=>(p.x.e||'9999').localeCompare(q.x.e||'9999')||p.x.ord-q.x.ord).flatMap(z=>[z,...korbDrunter(z.id,K,b,tief+1)]);
/* Zurück an den alten Platz. Fehlt das Ziel darüber, kommt es mit zurück, und wenn es das auch hier nicht mehr gibt, wird daraus ein eigenes Ziel. */
function korbOps(ids){const K=korb(),r=new Map(),hol=id=>{const z=K.get(id);if(!z||r.has(id))return;if(z.x.p&&!it(z.x.p)&&K.has(z.x.p)&&!r.has(z.x.p))hol(z.x.p);r.set(id,{...z.x})};ids.forEach(hol);let los=0;
 const tiefe=(id,n=0)=>{const y=r.get(id)||it(id);return!y||!y.p||n>9?0:1+tiefe(y.p,n+1)};for(const[id,x]of r){const oben=x.p&&(r.get(x.p)||it(x.p));if(x.p&&!oben||tiefe(id)>2){x.p='';los++}if(!x.p)x.b=x.b||K.get(id).a;else x.b=''}
 return{ops:[...[...r].map(([id,x])=>[id,x]),...[...r.keys()].map(id=>['p/'+id,null])],n:r.size,los}}
function korbZurueck(ids){const{ops,n,los}=korbOps(ids);if(!ops.length)return;if(save(ops,`${pl(n,'Eintrag','Einträge')} wiederhergestellt${los?'. Das Ziel darüber fehlt, deshalb jetzt ein eigenes Ziel':''}`))for(const[k]of ops){const x=it(k);if(x?.p)S.open[x.p]=1}keep()}
const korbBlatt=()=>{sheet({title:'Papierkorb',cls:'bd-pb',html:()=>{const K=korb(),tage=opt('papierkorb.tage'),oben=[...K.values()].filter(z=>!(z.x.p&&K.has(z.x.p)&&K.get(z.x.p).b===z.b)).sort((a,b)=>b.d.localeCompare(a.d)||b.b.localeCompare(a.b)||a.x.ord-b.x.ord);let tag='';
 return h`<p class="mut mb">Gelöschtes bleibt ${pl(tage,'Tag','Tage')} hier und verschwindet danach, sobald du wieder etwas speicherst. Die Dauer stellst du unter „Funktionen“ ein.</p>${oben.slice(0,200).map(z=>{const k=korbDrunter(z.id),rest=tage-korbAlt(z.d),kopf=z.d!==tag?h`<h3 class="bd-h3">${z.d===today()?'Heute gelöscht':z.d?`Gelöscht am ${fD(z.d)}`:'Früher gelöscht'}</h3>`:'';tag=z.d;
  return h`${kopf}<div class="bd-zl" style="${col(z.a)}"><span class="pt"></span><span class="ti">${z.x.t}<small>${[EN[z.x.p?k.length?1:2:0],z.o&&`in ${kurz(z.o,80)}`,k.length&&`mit ${pl(k.length,'Eintrag','Einträgen')} darunter`,rest<=7&&(rest>0?`noch ${pl(rest,'Tag','Tage')}`:'verschwindet beim nächsten Speichern')].filter(Boolean).join(', ')}</small></span><span class="bd-zb"><button type="button" class="b klein" data-act="bd.kzur" data-id="${z.id}">Wiederherstellen</button><button type="button" class="b klein bad" data-act="bd.kweg" data-id="${z.id}">Endgültig löschen</button></span></div>${k.length?h`<details class="bd-kd" data-auf="bd-k-${z.id}"${P.auf('bd-k-'+z.id)}><summary>Einzeln zurückholen</summary>${k.slice(0,100).map(y=>h`<div class="bd-zl${y.x.p===z.id?'':' bd-ein'}"><span class="ti">${y.x.t}</span><button type="button" class="b klein" data-act="bd.kein" data-id="${y.id}">Wiederherstellen</button></div>`)}</details>`:''}`})}${oben.length>200?h`<p class="mut">Die neuesten 200 Löschungen.</p>`:''}${K.size?h`<div class="row mt"><button type="button" class="b bad" data-act="bd.kleer">Papierkorb leeren</button></div>`:h`<p>Der Papierkorb ist leer.</p>`}`}})};
act('bd.korb',b=>{b.closest('#cfg')?.close();korbBlatt()});P.cmd({fn:'papierkorb',name:'Papierkorb öffnen',run:()=>korbBlatt()});
act('bd.kzur',b=>korbZurueck([b.dataset.id,...korbDrunter(b.dataset.id).map(z=>z.id)]));act('bd.kein',b=>korbZurueck([b.dataset.id]));
act('bd.kweg',async b=>{const z=korb().get(b.dataset.id);if(!z)return;const l=[z,...korbDrunter(z.id)];if(await P.ask({title:'Endgültig löschen',text:`„${kurz(z.x.t,80)}“${l.length>1?` und ${pl(l.length-1,'Eintrag','Einträge')} darunter`:''} lässt sich danach nur noch mit „Rückgängig“ zurückholen, solange die Seite offen ist.`,ok:'Endgültig löschen',bad:true}))save(l.map(y=>['p/'+y.id,null]),'Endgültig gelöscht')});
act('bd.kleer',async()=>{const l=recs('p/');if(l.length&&await P.ask({title:'Papierkorb leeren',text:`${pl(l.length,'Eintrag','Einträge')} endgültig löschen?`,ok:'Papierkorb leeren',bad:true}))save(l.map(r=>[r.key,null]),'Papierkorb geleert')});
slot('speicher','papierkorb',()=>{const n=korb().size;return h`<div class="row"><button type="button" class="b" data-act="bd.korb">Papierkorb öffnen${n?` (${n})`:''}</button></div>`});

/* ==================== Tastenkürzel ==================== */
const reiter=()=>Object.values(P.NAV).filter(n=>P.views(n.id).length);
const geheNav=n=>{const l=P.views(n.id);P.go(l.includes(S.gr[n.id])?S.gr[n.id]:l[0])};
/* Der Eintrag, auf dem gerade der Fokus liegt */
const dran=()=>{const a=document.activeElement;if(!a||!$('#view').contains(a))return null;const z=a.closest('[data-ed],[data-ri],[data-ck],[data-id]');if(!z)return null;const d=z.dataset;return it(d.ed||d.ck||d.ri||String(d.id).replace(/^[fp]:/,''))};
const mitDran=f=>()=>{const x=dran();x?f(x):toast('Geh zuerst mit J oder K auf einen Eintrag.')};
const eintraege=()=>{const l=$$('#view .ti[data-ed],#view .ti[data-ri],#view .bd-ke,#view .bd-gt');return(l.length?l:$$('#view [data-ed]:not([tabindex="-1"])')).filter(e=>e.offsetParent)};
const wandern=n=>{const l=eintraege();if(!l.length)return;const a=document.activeElement;let i=l.indexOf(a);if(i<0){const r=a?.closest?.('.r,.bd-rr,tr,article,li'),j=r?l.findIndex(e=>r.contains(e)):-1;i=j>=0?j:n>0?l.findIndex(e=>e.getBoundingClientRect().bottom>90)-1:l.length}const z=l[clamp(i+n,0,l.length-1)];z.focus({preventScroll:true});z.scrollIntoView({block:'nearest'});const o=$('#oben').getBoundingClientRect(),r=z.getBoundingClientRect();if(r.top<o.bottom+8&&o.height<innerHeight/2)scrollBy(0,r.top-o.bottom-12)};
const naechsteAnsicht=n=>{const g=P.VIEW[S.v]?.gr;if(!g)return P.go(P.views(reiter()[0].id)[0]);const l=P.views(g),i=l.indexOf(S.v);P.go(l[(i+n+l.length)%l.length])};
const aktionenZu=x=>{if(on('befehle')){palAuf('such');if(pal){pal.akt=x.id;pal.qv='';pal.sv=0;pal.q=pal.i.value='';pal.i.placeholder='Aktion suchen';palSuche()}}else document.activeElement.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))};
const KZ=[['n','Neu anlegen','Überall',()=>on('schnell')?palAuf('neu'):P.openEd(null)],['s','Suchen','Überall',()=>on('befehle')?palAuf('such'):$('#q').focus()],['/','In die Suche der Filterzeile springen','Überall',()=>{if($('#filter').hidden)P.go('ziele');setTimeout(()=>{$('#q').focus();$('#q').select()},60)}],['?','Diese Übersicht zeigen','Überall',()=>tastenBlatt()],
 ['0','Schlachtfeld','Überall',()=>P.go('schlachtfeld')],...[1,2,3,4,5,6].map(i=>[String(i),i+'. Reiter öffnen','Überall',()=>{const n=reiter()[i];if(n)geheNav(n)}]),[',','Vorige Ansicht im Reiter','Überall',()=>naechsteAnsicht(-1)],['.','Nächste Ansicht im Reiter','Überall',()=>naechsteAnsicht(1)],
 ['j','Zum nächsten Eintrag','Am Eintrag',()=>wandern(1)],['k','Zum vorigen Eintrag','Am Eintrag',()=>wandern(-1)],['x','Erledigt oder wieder offen','Am Eintrag',mitDran(x=>P.setSt(x.id,done(x)?'offen':'fertig'))],['t','Termin verschieben','Am Eintrag',mitDran(x=>schiebBlatt(x))],['a','Alle Aktionen zeigen','Am Eintrag',mitDran(aktionenZu)],['o','Auf- oder zuklappen','Am Eintrag',()=>{const b=document.activeElement?.closest('.r,.tl,li,.bd-lg');(b&&$('.tg:not(.no),.bd-gf,[aria-expanded]',b))?.click()}],
 ['e','Erledigtes ausblenden oder zeigen','Liste',()=>on('ohnefertig')?merk({bdOf:S.bdOf?0:1}):toast('„Erledigtes ausblenden“ ist ausgeschaltet.')],['m','Mehrere ändern','Liste',()=>on('mehrfach')?wahlAn(!wahl):toast('„Mehrere ändern“ ist ausgeschaltet.')]];
for(const[k,name,,run]of KZ)P.key(k,'kuerzel',name,run);
P.key('Strg+k','befehle','Suchen und Befehle',()=>pal?palArt('such'):palAuf('such'));
const tastenName=k=>k.replace(/^Strg\+(.)$/,(_,z)=>'Strg+'+z.toUpperCase()).replace(/^[a-z]$/,z=>z.toUpperCase());
function tastenBlatt(){const l=P.aktiv(P.KEY),da=new Set(),G=new Map([['Überall',[]],['Am Eintrag',[]],['Liste',[]],['Aus anderen Funktionen',[]]]),R=reiter();
 for(const z of l){const e=KZ.find(k=>k[0]===z.k&&k[1]===z.name),dopp=da.has(z.k);da.add(z.k);let name=z.name;if(e&&/^[1-6]$/.test(z.k)){const n=R[+z.k];if(!n)continue;name='Reiter „'+n.name+'“'}G.get(e?e[2]:z.k==='Strg+k'?'Überall':'Aus anderen Funktionen').push([z.k,name,dopp])}
 G.get('Überall').push(['Strg+Z','Rückgängig'],['Strg+Y','Wiederherstellen'],['Esc','Fenster schließen']);
 sheet({title:'Tastenkürzel',wide:true,html:h`<div class="bd-tz">${[...G].filter(g=>g[1].length).map(([t,k])=>h`<section><h3>${t==='Liste'?'In der Liste':t}</h3><dl>${k.map(([a,b,dopp])=>h`<dt><kbd>${tastenName(a)}</kbd></dt><dd>${b}${dopp?h` <span class="mk warnt">doppelt vergeben</span>`:''}</dd>`)}</dl></section>`)}<section><h3>Beim Anlegen und Suchen</h3><dl><dt><kbd>Enter</kbd></dt><dd>Anlegen oder öffnen</dd><dt><kbd>Umschalt+Enter</kbd></dt><dd>Anlegen und gleich den nächsten schreiben</dd><dt><kbd>Tab</kbd></dt><dd>Vorschlag übernehmen, beim Suchen: Aktionen zeigen</dd><dt><kbd>Esc</kbd></dt><dd>Einen Schritt zurück</dd></dl></section><section><h3>Kalender und Gedankenkarte</h3><dl><dt><kbd>Pfeile</kbd></dt><dd>Von Tag zu Tag oder von Punkt zu Punkt</dd><dt><kbd>Einfg</kbd></dt><dd>Unterpunkt anlegen, nur in der Gedankenkarte</dd></dl></section></div><p class="mut mt">Einzelne Tasten wirken nur, solange du nicht schreibst und kein Fenster offen ist.</p>`})}
act('bd.tasten',()=>tastenBlatt());P.cmd({fn:'kuerzel',name:'Tastenkürzel zeigen',run:()=>tastenBlatt()});

/* Für Prüfungen */
P.mod.bedienung={lies,frist,zeit,listeLies,listePlan,darf,verlege,kalDaten,radBaum,mehrPlan,kopie,ordne,vorlLies,vorlVon,vorlPlan,vorlOps,vorlagen,MITG,qBaum,qPasst,anListe,anHol,anJetzt,feldLies,wahlOrdnen,korb,korbOps,linkRein,falte,punkte,worte,
 oeffne:palAuf,schieb:schiebBlatt,zeig,waehle:ids=>wahlAn(true,ids)};
}
