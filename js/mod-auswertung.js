'use strict';
/* Auswertung: Die KI liest auf Knopfdruck den ganzen Stand, sucht auf Wunsch nach Neuem und legt eine Einschätzung mit Änderungen vor.
   KI (ki.js) spricht mit dem Anbieter, KiPlan (ki-plan.js) beschreibt und prüft den Plan, die Karte zum Übernehmen kommt aus mod-ki.js.
   Im Web wird nur mit neutralen Fragen gesucht. Der Plan geht nie in eine Anfrage mit Websuche.
   Ohne Schlüssel geht dasselbe über Kopieren und Einfügen.
   Datensätze  cl/<Zeit>  {a Zeitpunkt, s Schwerpunkt, v 2, j geprüfte Texte, p Vorschlag (KiPlan.pack), f Suchfragen, q Quellen, m Modell, k Kosten in $,
                           u was übernommen wurde, l die Zeilen von damals, weg verworfen, sa angelegter Schritt}
               o/cl       {w was die KI außerdem wissen soll}
   Ältere Datensätze ohne v (vorschlaege, ziele, ue) bleiben lesbar, siehe ausAlt. */
{
const{h,$,set,fn,on,opt,act,chg,inp,sub,S,keep,it,later,toast,sheet,rec,recs,save,fD,fN,okD,okUrl,today,pl,p2,AREA}=P;
fn({id:'auswertung',gr:'ki',name:'Auswertung mit der KI',text:'Prüft auf Knopfdruck deinen ganzen Stand: Reichen die Erfolge, stimmt die Richtung, was hat sich draußen geändert, was ist der beste nächste Schritt? Mit drei Schwerpunkten und Änderungen, die du einzeln übernimmst.',std:true,needs:['ki'],view:'auswertung',opts:[
 {id:'suche',name:'Im Web nach Neuem suchen',type:'bool',std:true,text:'Gesucht wird mit neutralen Fragen ohne deine Angaben.'},
 {id:'zeigen',name:'Suchfragen vor der Suche zeigen',type:'bool',std:false,text:'Du kannst sie dann ändern oder streichen.'},
 {id:'anzahl',name:'Höchstens so viele Änderungen',type:'num',std:12,min:2,max:40,text:'Vorgabe an die KI. Weniger ist oft mehr.'}]});

/* ==================== Drei Schwerpunkte ==================== */
const SP={
 tempo:{name:'Schnellster Fortschritt',frage:'Womit kommst du je Stunde am weitesten?',auftrag:'Schwerpunkt „Schnellster Fortschritt“: Such den größten Fortschritt je eingesetzter Stunde. Welche wenigen Schritte öffnen oder beschleunigen besonders viel? Was kostet Stunden und trägt wenig bei? Was lässt sich kürzen, zusammenlegen, vorziehen oder parken? Welche Fristen verfallen, wenn jetzt nichts geschieht?'},
 kraft:{name:'Kraft und Machbarkeit',frage:'Hältst du das durch, und wo wird es zu eng?',auftrag:'Schwerpunkt „Kraft und Machbarkeit“: Prüf, ob die Stunden reichen und wo es zu eng wird. Welche Wochen sind überladen, wo fehlen Puffer, welche Schätzungen sind unglaubwürdig? Was kann später, kleiner oder gar nicht kommen, ohne dass die wichtigsten Ziele kippen? Schlag nichts vor, das die Last erhöht, ohne zu sagen, was dafür wegfällt.'},
 kurs:{name:'Neue Chancen und Kurs',frage:'Stimmt die Richtung, und was ist neu dazugekommen?',auftrag:'Schwerpunkt „Neue Chancen und Kurs“: Stell die Richtung ehrlich infrage. Führen diese Ziele zu dem, was dahintersteht? Welche Entwicklungen ändern Aufwand, Nutzen oder Aussichten? Welche neuen Ziele oder anderen Wege wären lohnender, und was müsste dafür weichen?'}};
const spW=()=>Object.hasOwn(SP,S.awS||'')?S.awS:'tempo';

/* ==================== Was die KI bekommt ==================== */
const TX=d=>({type:'string',...(d&&{description:d})}),LI=(items,d)=>({type:'array',items,...(d&&{description:d})}),WA=(l,d)=>({type:'string',enum:l,description:d}),OB=p=>({type:'object',properties:p,required:Object.keys(p),additionalProperties:false});
const REICHT=['mehr als genug','genug','knapp','zu wenig','noch nicht zu beurteilen'],KURS=['beibehalten','nachstellen','ändern'];
const formVorschlag=()=>{const{fragen:_,...p}=KiPlan.formAendern().properties;return OB(p)};
/* Erst die Belege, dann das Urteil: So urteilen auch kleine Modelle nach dem, was sie gelesen haben */
const form=()=>OB({
 faktoren:LI(OB({titel:TX('was neu ist oder jetzt gilt'),text:TX('der Befund mit Stand, nur aus <recherche>'),folge:TX('was das für den Plan heißt'),quelle:TX('Adresse aus <recherche>, genau abgeschrieben')}),'höchstens 5, leer ohne Recherche'),
 erfolg:OB({belege:LI(TX(),'höchstens 5 Zahlen oder Beobachtungen aus dem Plan'),text:TX('Reicht das Erreichte, gemessen an Fristen und Messwerten?'),urteil:WA(REICHT,'Urteil dazu')}),
 richtung:OB({text:TX('Stimmt die Richtung, und warum?'),wege:LI(OB({titel:TX(),text:TX('was dafür und was dagegen spricht')}),'höchstens 3 andere Wege, sonst leer'),urteil:WA(KURS,'Urteil dazu')}),
 vorschlag:formVorschlag(),
 schritt:OB({nr:TX('P-Nummer eines offenen Schritts oder N-Nummer aus dem Vorschlag, sonst leer'),titel:TX('der beste nächste Schritt'),warum:TX('warum gerade dieser, mit Zahlen aus dem Plan'),anfang:TX('was in den ersten 15 Minuten zu tun ist')}),
 fazit:TX('zwei bis vier Sätze, das Wichtigste zuerst, verständlich ohne den Rest'),
 fragen:LI(TX(),'höchstens drei, deren Antwort das Urteil ändern würde')});
const formFragen=()=>OB({fragen:LI(TX(),'höchstens 4 allgemeine Fragen, die wichtigste zuerst')});
const planText=um=>`<plan>\n${KiPlan.bestand(um)}\n</plan>`,ganz=()=>planText({umfang:'alles',tagebuch:!!S.awT}),dn=t=>String(t).replace(/</g,'‹').replace(/>/g,'›');
const auftragT=(sp,netz)=>`Werte meinen ganzen Stand aus. ${SP[sp].auftrag}

Beantworte dabei: Reicht, was ich bisher geschafft habe? Stimmt die Richtung? Hat sich außerhalb etwas geändert? Was ist jetzt der beste nächste Schritt?

Dazu:
- Jedes Urteil braucht Belege aus dem Plan. Reichen sie nicht, urteile „noch nicht zu beurteilen“ und sag, was fehlt.
- ${netz?'Als Entwicklung von außen zählt nur, was in <recherche> steht und meinen Plan berührt, mit der Adresse von dort.':'Es wurde nicht im Web gesucht. Lass faktoren leer und sag bei Fristen, Preisen und Regeln dazu, dass ich sie prüfen muss.'}
- Der Vorschlag fasst alle Änderungen zusammen, höchstens ${opt('auswertung.anzahl')}, und nur, was wirklich hilft. Gibt es nichts zu ändern, bleiben seine Listen leer.
- Ein neues Ziel nur, wenn es klar lohnender ist als etwas Bestehendes. Sag dann, was dafür wegfällt.
- Der nächste Schritt ist ein offener Schritt mit seiner Nummer. Gibt es ihn noch nicht, nimm ihn mit einer N-Nummer in den Vorschlag auf.
- Urteile ehrlich, auch wenn es unbequem ist, und wiederhole nicht, was ich aus der letzten Auswertung schon abgelehnt habe.`;
/* Die letzte Auswertung in wenigen Zeilen, damit die neue darauf aufbaut */
function zuletztT(){
 const z=alle()[0];if(!z)return'';const x=vorschlagZu(z),ja=x.ue?`${pl(x.ue.n,'Änderung','Änderungen')} übernommen.`:x.weg?'Den Vorschlag habe ich verworfen.':x.V.zeilen.length?'Den Vorschlag habe ich nicht übernommen.':'';
 const t=x.V.zeilen.slice(0,12).map(l=>`${l.titel}: ${l.feld}`).join('; ');
 return`\n\n<letzte_auswertung>\n${z.a.slice(0,10)}, ${SP[z.s].name}. ${dn(KiPlan.zeile(z.r.fazit,700))}\n${ja}${t?' Darin stand: '+dn(KiPlan.zeile(t,900)):''}\n</letzte_auswertung>`}
const rechercheT=l=>l.length?`\n\n<recherche>\n${l.map(r=>r.fehler?`Frage: ${dn(r.frage)}\nDie Suche ist fehlgeschlagen, diese Frage bleibt offen.`:`Frage: ${dn(r.frage)}\n${dn(r.text)||'Nichts gefunden.'}\nQuellen: ${r.quellen.map(q=>`${dn(q.titel)} ${dn(q.url)}`).join(' | ')||'keine'}`).join('\n\n')}\n</recherche>`:'';
const nachricht=(sp,l=[])=>`${ganz()}${rechercheT(l)}${zuletztT()}\n\n<frage>\n${auftragT(sp,l.some(r=>!r.fehler))}\n</frage>`;
const fragenText=sp=>`${planText({umfang:'normal',notizen:false})}\n\n<frage>\nWelche Tatsachen von außen könnten meinen Plan ändern: Fristen, Zulassungen, Gesetze, Förderungen, Preise, übliche Dauer, Nachfrage? ${SP[sp].name==='Neue Chancen und Kurs'?'Denk dabei auch an neue Möglichkeiten und andere Wege.':'Denk an das, was in den nächsten Monaten zählt.'} Stell dazu höchstens 4 Fragen für eine Websuche.
Die Fragen gehen an eine öffentliche Suche. Formuliere sie so allgemein, dass niemand erkennt, wer fragt: keine Namen von Personen, eigenen Projekten, Firmen oder Arbeitgebern, keine Orte, keine Beträge, keine Gesundheitsangaben, keine Sätze aus dem Plan, kein „ich“. Öffentliche Einrichtungen, Abschlüsse und Gesetze darfst du nennen.
Hängt im Plan nichts von solchen Tatsachen ab, bleibt die Liste leer.\n</frage>`;
/* Alles in einem Text für ein fremdes Gespräch */
const handText=sp=>`${KiPlan.system('hand')}\n\n${ganz()}${zuletztT()}\n\n<frage>
${auftragT(sp,false).replace('Es wurde nicht im Web gesucht. Lass faktoren leer und sag','Such selbst im Web, wenn du es kannst, nach höchstens 4 Punkten, die den Plan ändern könnten, und nur mit allgemeinen Begriffen ohne meine Angaben. Nenne die Adresse jeder Quelle. Kannst du nicht suchen, lass faktoren leer. Sag')}

Schreib diesmal keinen Text davor oder danach. Antworte mit genau einem JSON-Block in dieser Form. „vorschlag“ ist aufgebaut wie der JSON-Block oben, ohne die Fragen:
\`\`\`json
{"faktoren":[{"titel":"…","text":"Befund mit Stand","folge":"was das für den Plan heißt","quelle":"https://…"}],
"erfolg":{"belege":["Zahl aus dem Plan"],"text":"…","urteil":"${REICHT.join(' | ')}"},
"richtung":{"text":"…","wege":[{"titel":"…","text":"…"}],"urteil":"${KURS.join(' | ')}"},
"vorschlag":{"titel":"…","grund":"…","neu":[],"aendern":[],"verschieben":[],"teilen":[],"messziele":[]},
"schritt":{"nr":"P12","titel":"…","warum":"…","anfang":"was in den ersten 15 Minuten zu tun ist"},
"fazit":"zwei bis vier Sätze, das Wichtigste zuerst",
"fragen":["was du wissen müsstest, um besser zu urteilen"]}
\`\`\`
</frage>`;

/* ==================== Antwort prüfen ==================== */
/* Die Antwort ist fremder Text: Jedes Feld wird einzeln gelesen und begrenzt. Änderungen am Plan prüft allein KiPlan. */
const ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},li=(v,n)=>Array.isArray(v)?v.slice(0,n):[],js=(t,std)=>{try{return JSON.parse(t)}catch(_){return std}};
const zl=(v,n)=>KiPlan.zeile(v,n),ab=(v,n)=>KiPlan.absatz(v,n).replace(/\*\*/g,'');
const eng=t=>String(t??'').toLowerCase().replace(/[^a-zäöüß]/g,''),urteil=(v,l)=>l.find(u=>eng(u)===eng(v))||'';
const web=u=>typeof u==='string'&&/^https?:\/\//i.test(u)&&u.length<600&&okUrl(u)?u:'',adr=u=>String(u||'').trim().replace(/^https?:\/\/(www\.)?/i,'').replace(/[?#].*$/,'').replace(/\/+$/,'').toLowerCase();
/* quellen: Liste der wirklich gelesenen Seiten. Nur sie gelten als Beleg. null: von Hand eingefügt, nicht nachprüfbar */
function lies(d,V,quellen){
 d=ob(d);const neu=new Map((V?.zeilen||[]).filter(z=>z.art==='neu'&&z.kurz).map(z=>[z.kurz.toLowerCase(),z])),namen=new Map([...neu].map(([k,z])=>[k,z.titel]));
 const T=(v,n)=>KiPlan.klartext(ab(v,n),namen),Z=(v,n)=>KiPlan.klartext(zl(v,n),namen).replace(/\*\*/g,'');
 const beleg=u=>{if(!web(u))return'';if(!quellen)return u;return(quellen.find(q=>q.url===u)||quellen.find(q=>adr(q.url)===adr(u)))?.url||''};
 const s=ob(d.schritt),e=ob(d.erfolg),r=ob(d.richtung),n=zl(s.nr,20),nz=neu.get(n.toLowerCase().replace(/^\W+|\W+$/g,'')),i=nz?nz.op?.id||'':n?KiPlan.id(n):'';
 return{fazit:T(d.fazit,1400),schritt:{id:i&&(nz||it(i))?i:'',titel:Z(s.titel,200)||it(i)?.t||'',warum:T(s.warum,900),anfang:T(s.anfang,500)},
  erfolg:{urteil:urteil(e.urteil,REICHT),text:T(e.text,1000),belege:li(e.belege,6).map(t=>Z(t,300)).filter(Boolean)},
  richtung:{urteil:urteil(r.urteil,KURS),text:T(r.text,1000),wege:li(r.wege,3).map(ob).map(w=>({titel:Z(w.titel,200),text:T(w.text,600)})).filter(w=>w.titel)},
  faktoren:li(d.faktoren,6).map(ob).map(f=>({titel:Z(f.titel,200),text:T(f.text,800),folge:T(f.folge,500),quelle:beleg(f.quelle)})).filter(f=>f.titel),
  fragen:li(d.fragen,4).map(t=>Z(t,300)).filter(Boolean)}}
/* Aufgehobenes noch einmal begrenzen: Es kann aus dem Abgleich oder einer Sicherung kommen */
function liesAlt(o){o=ob(o);const s=ob(o.schritt),e=ob(o.erfolg),r=ob(o.richtung),i=typeof s.id==='string'&&/^[\w-]{1,80}$/.test(s.id)?s.id:'';
 return{fazit:ab(o.fazit,2000),schritt:{id:i,titel:zl(s.titel,300),warum:ab(s.warum,1200),anfang:ab(s.anfang,800)},erfolg:{urteil:urteil(e.urteil,REICHT),text:ab(e.text,1500),belege:li(e.belege,6).map(t=>zl(t,400)).filter(Boolean)},
  richtung:{urteil:urteil(r.urteil,KURS),text:ab(r.text,1500),wege:li(r.wege,3).map(ob).map(w=>({titel:zl(w.titel,300),text:ab(w.text,900)})).filter(w=>w.titel)},
  faktoren:li(o.faktoren,6).map(ob).map(f=>({titel:zl(f.titel,300),text:ab(f.text,1200),folge:ab(f.folge,800),quelle:web(f.quelle)})).filter(f=>f.titel),
  fragen:li(o.fragen,5).map(t=>zl(t,400)).filter(Boolean),rat:li(o.rat,12).map(ob).map(v=>({titel:zl(v.titel,300),text:ab(v.text,1000)})).filter(v=>v.titel)}}
/* Auswertungen von früher: Vorschläge mit eigenen Kennungen werden zu einem heutigen Vorschlag, schon Übernommenes bleibt weg */
function ausAlt(o,ue){
 o=ob(o);const roh={titel:'Änderungen aus dieser Auswertung',neu:[],aendern:[],messziele:[]},rat=[];let n=0;const nr=i=>KiPlan.nr(String(i||''))||'P0',txt=v=>v===undefined?'':String(v);
 li(o.vorschlaege,12).map(ob).forEach((v,i)=>{const grund=[v.titel,v.warum].map(t=>zl(t,400)).filter(Boolean).join('. '),l=li(v.aenderungen,12).map(ob);if(ue.has('v'+i))return;if(!l.length)rat.push({titel:zl(v.titel,300),text:ab(v.warum,900)});
  for(const a of l){if(a.neu)roh.neu.push({nr:'N'+ ++n,unter:nr(a.unter),titel:a.neu,ende:txt(a.termin),stunden:txt(a.stunden),grund});else if(a.messziel)roh.messziele.push({nr:'N'+ ++n,titel:a.messziel,je:a.je,soll:a.soll,einheit:txt(a.einheit),grund});
   else{const f=[['termin','ende'],['beginn','start'],['stunden','stunden'],['nutzen','nutzen'],['status','status']].filter(([k])=>a[k]!==undefined).map(([k,feld])=>({feld,wert:txt(a[k])}));if(f.length)roh.aendern.push({nr:nr(a.id),felder:f,grund})}}});
 li(o.ziele,3).map(ob).forEach((z,i)=>{if(ue.has('z'+i))return;const g='N'+ ++n;roh.neu.push({nr:g,unter:'',bereich:z.bereich,titel:z.titel,ende:txt(z.bis),grund:zl(z.warum,480)});roh.aendern.push({nr:g,felder:[{feld:'status',wert:'geparkt'}],grund:''});
  for(const k of li(z.schritte,8).map(ob))roh.neu.push({nr:'N'+ ++n,unter:g,titel:k.titel,ende:txt(k.bis),stunden:txt(k.stunden),grund:''})});
 return{roh,rat}}

/* Neue Ziele kosten Stunden, die jetzt schon verplant sind. Sie und alles darunter sind darum nicht vorausgewählt. */
function neueZieleAus(V){
 const aus=new Set(V.zeilen.filter(z=>z.gueltig&&z.op?.k==='neu'&&!z.op.d.p).map(z=>z.i));let mehr=aus.size>0;
 while(mehr){mehr=false;for(const z of V.zeilen)if(!aus.has(z.i)&&z.haengt?.some(i=>aus.has(i))){aus.add(z.i);mehr=true}}
 for(const z of V.zeilen)if(aus.has(z.i))z.an=false;return V}
const HINW='Neue Ziele sind nicht vorausgewählt. Hake sie an, wenn du dafür Stunden frei machst.';

/* ==================== Aufgehobene Auswertungen ==================== */
const A={lauf:null,fehler:null,zeig:'',netz:null,x:new Map()};
const alle=()=>P.memo('aw-l',()=>recs('cl/').map(r=>{const o=js(r.j,null);if(!o||typeof o!=='object')return null;
 const z={id:r.id,key:r.key,rec:r,a:String(r.a||''),s:Object.hasOwn(SP,r.s)?r.s:'tempo',q:li(js(r.q,[]),12).map(ob).map(q=>({url:web(q.url),titel:zl(q.titel||q.title,160)})).filter(q=>q.url),f:li(js(r.f,[]),6).map(ob).map(f=>({t:zl(f.t,260),nein:!!f.nein})).filter(f=>f.t),m:zl(r.m,80),k:r.k===undefined||r.k===''?null:+r.k||0,hand:!!r.hd};
 if(r.v)z.r=liesAlt(o);else{z.alt=o;z.ue=new Set(String(r.ue||'').split(' ').filter(Boolean));z.r=liesAlt({...o,rat:ausAlt(o,z.ue).rat})}
 return z}).filter(Boolean).sort((a,b)=>b.a.localeCompare(a.a)||b.id.localeCompare(a.id)));
const jetzt=()=>{const l=alle();return l.find(z=>z.id===A.zeig)||l[0]||null};
/* Die Karte braucht über jedes Neuzeichnen dasselbe Objekt. Hat sich der Plan geändert, wird der Vorschlag neu geprüft, die Auswahl bleibt. */
function vorschlagZu(z){
 let x=A.x.get(z.id);const r=z.rec;if(!x)A.x.set(z.id,x={});if(x.rev===P.rev)return x;
 /* l und u stehen im Datensatz, sobald etwas übernommen ist, vielleicht auf einem anderen Gerät */
 if(r.l){if(!x.ue){const u=ob(js(r.u,null));Object.assign(x,{V:lesbar(r.l),w:li(u.w,80).map(Number),ue:{n:+u.n||0,ids:li(u.ids,99).filter(i=>typeof i==='string'),aus:li(u.aus,80).map(ob).map(a=>({i:+a.i,grund:zl(a.grund,300)})),z:+u.z||Date.parse(z.a)||0}})}}
 else{const w=x.w&&!x.ue?new Set(x.w):null;delete x.ue;delete x.w;
  x.V=z.alt?neueZieleAus(KiPlan.vorschlag(ausAlt(z.alt,z.ue).roh)):KiPlan.entpack(js(r.p,{}));if(x.V.zeilen.some(l=>l.gueltig&&l.an===false&&l.art==='neu'&&l.ebene===0))x.V.hinweise.push(HINW);
  if(w)x.w=x.V.zeilen.filter(l=>l.gueltig&&w.has(l.i)&&l.haengt.every(i=>w.has(i))).map(l=>l.i)}
 x.weg=!!r.weg;x.rev=P.rev;return x}
/* Übernommene Zeilen werden so aufgehoben, wie sie aussahen. Am Plan von heute gemessen stünde da sonst „steht schon so“. */
const LF=['feld','vorher','nachher'],sicht=V=>JSON.stringify({titel:V.titel,grund:V.grund,zeilen:V.zeilen.map(({i,art,gueltig,fehler,titel,ort,feld,vorher,nachher,felder,ids,ebene,bereich,ziel,warum})=>({i,art,gueltig,fehler,titel,ort,feld,vorher,nachher,felder,ids,ebene,bereich,ziel,warum}))});
function lesbar(t){const o=ob(js(t,{})),f=q=>Object.fromEntries(LF.map(k=>[k,zl(q[k],400)]));
 return{id:'',titel:zl(o.titel,160),grund:ab(o.grund,1200),fragen:[],hinweise:[],zeilen:li(o.zeilen,80).map(ob).map((z,n)=>({i:+z.i||n+1,art:zl(z.art,20),gueltig:z.gueltig!==false,fehler:zl(z.fehler,300),titel:zl(z.titel,200),ort:zl(z.ort,300),...f(z),felder:li(z.felder,20).map(ob).map(f),ids:li(z.ids,20).filter(i=>typeof i==='string'),ebene:+z.ebene||0,bereich:Object.hasOwn(AREA,z.bereich)?z.bereich:'',ziel:zl(z.ziel,80),warum:ab(z.warum,600),warnung:'',haengt:[]}))}}
function merkeWahl(id,x,was){
 const r=rec('cl/'+id);if(!r||was==='wahl')return;const{u:_u,l:_l,weg:_w,...n}=r;
 if(was==='gut')Object.assign(n,{u:JSON.stringify({n:x.ue.n,ids:x.ue.ids,aus:x.ue.aus,z:x.ue.z,w:x.w}),l:sicht(x.V)});if(was==='weg')n.weg=1;
 save([['cl/'+id,n]],'',{undo:true,quiet:true})}
const still={undo:true,quiet:true},BEHALTEN=10;
function hebAuf({sp,r,V,netz=[],m='',k=null,hand=false}){
 let id=new Date().toISOString().replace(/\D/g,'').slice(0,14);while(rec('cl/'+id))id+='a';
 const q=[...new Map(netz.flatMap(n=>n.quellen||[]).map(q=>[q.url,{url:q.url,titel:zl(q.titel,140)}])).values()].slice(0,12),f=netz.map(n=>({t:n.frage,...(n.fehler?{nein:1}:{})}));
 save([['cl/'+id,{v:2,a:new Date().toISOString(),s:sp,j:JSON.stringify(r),p:JSON.stringify(KiPlan.pack(V)),...(q.length&&{q:JSON.stringify(q)}),...(f.length&&{f:JSON.stringify(f)}),...(m&&{m}),...(k!==null&&{k}),...(hand&&{hd:1})}],...alle().slice(BEHALTEN-1).map(z=>[z.key,null])],'',still);
 A.zeig=id;A.hin=true;later()}

/* ==================== Ablauf ==================== */
const direkt=()=>KI.stand().bereit&&!(S.kiHand&&on('ki-hand'));
const mitNetz=()=>opt('auswertung.suche')&&on('ki-web')&&KiPlan.kannSuchen();
const modellName=(s=KI.stand())=>KI.ANB[s.anb]?.modelle?.find(m=>m.id===s.modell)?.name||s.modell||'';
const art=(t,a)=>Object.assign(Error(t),{art:a});
const SCHLUSS=['schluessel','guthaben','grenze','abbruch'];
async function starte(sp){
 if(A.lauf||!P.rw||!KI.stand().bereit)return;
 const L=A.lauf={i:0,sp,netz:mitNetz(),ab:new AbortController(),t:Date.now(),fragen:[],raus:0,n:0,was:'',k:0,probe:!!Store.inProbe},signal=L.ab.signal;A.fehler=null;later();
 const weiter=i=>{L.i=i;L.was='';zeigLauf(true)},zaehl=r=>{const k=r?.nutzung?.kosten;L.k=L.k===null||k===null||k===undefined?null:L.k+k;return r};
 const onStand=s=>{L.was=s==='denkt'?'Die KI denkt nach.':s==='sucht'?'Die KI liest im Web.':'';zeigLauf()};
 const uhr=setInterval(()=>{const e=$('#aw-zeit');if(e)e.textContent=dauer(L)},1000);let wach=null;
 try{wach=await navigator.wakeLock?.request('screen')}catch(_){/* Nur eine Hilfe: Der Bildschirm bleibt an */}
 try{
  await new Promise(r=>setTimeout(r,30));const system=KiPlan.system('auswertung');let netz=[];
  if(A.netz&&A.netz.sp===sp&&Date.now()-A.netz.t<18e5&&L.netz){netz=A.netz.l;L.fragen=netz.map(n=>({t:n.frage,da:!n.fehler,nein:!!n.fehler,n:n.quellen?.length||0}));L.schon=true}
  else if(L.netz){
   weiter(1);const r=zaehl(await KI.frag({system,verlauf:[{rolle:'du',text:fragenText(sp)}],form:{name:'suchfragen',schema:formFragen()},stufe:'low',max:1500,signal,onStand}));
   let l=li(r.daten?.fragen,8).map(f=>KiPlan.neutral(f)),gut=l.filter(f=>f.v).map(f=>f.v).slice(0,4);L.raus=l.length-l.filter(f=>f.v).length;
   if(opt('auswertung.zeigen')&&gut.length){
    const w=await P.form({title:'Damit wird im Web gesucht',text:'Diese Fragen gehen an die Websuche, sonst nichts. Du kannst sie ändern oder löschen, eine Frage je Zeile.',fields:[{id:'f',name:'Suchfragen',type:'area',max:2000}],values:{f:gut.join('\n')},ok:'Suchen',check:w=>w.f.split('\n').filter(t=>t.trim()).map(t=>KiPlan.neutral(t)).find(f=>f.fehler)?.fehler});
    if(!w||signal.aborted)throw art('','abbruch');gut=w.f.split('\n').filter(t=>t.trim()).map(t=>KiPlan.neutral(t).v).filter(Boolean).slice(0,6)}
   L.fragen=gut.map(t=>({t}));
   if(gut.length){weiter(2);for(const f of L.fragen){f.an=true;zeigLauf(true);try{const r=zaehl(await KiPlan.recherche(f.t,{signal,onStand}));netz.push(r);f.da=true;f.n=r.quellen.length}catch(e){if(signal.aborted||SCHLUSS.includes(e?.art))throw e;f.nein=true;netz.push({frage:f.t,fehler:true})}f.an=false}
    A.netz={sp,t:Date.now(),l:netz}}}
  weiter(3);
  const verlauf=[{rolle:'du',text:nachricht(sp,netz)}],r=zaehl(await KI.frag({system,verlauf,form:{name:'auswertung',schema:form()},max:14e3,signal,onStand,onText:t=>{if(Math.abs(t.length-L.n)>250||!t.length){L.n=t.length;L.was='';zeigLauf()}}}));
  if(r.ende==='laenge')throw art('Die Antwort wurde zu lang und bricht ab. Stell unter „Funktionen“ weniger Änderungen ein oder wähle eine niedrigere Gründlichkeit.','laenge');
  if(r.ende==='abgelehnt'||!r.daten)throw art('Die KI hat diese Auswertung abgelehnt.'+(r.grund?' '+zl(r.grund,200):''),'abgelehnt');
  let V=KiPlan.vorschlag(ob(r.daten.vorschlag));const nein=V=>V.zeilen.filter(z=>!z.gueltig).length;
  /* Passt ein größerer Teil nicht zum Plan, darf die KI einmal nachbessern */
  if(V.zuviel||nein(V)>1&&nein(V)>V.zeilen.length/4)try{
   L.n=0;L.was='Ein Teil des Vorschlags passt nicht zum Plan. Die KI bessert ihn nach.';L.nach=true;zeigLauf(true);
   const a=await KiPlan.fuehre({name:'plan_aendern',ein:r.daten.vorschlag},{signal}),r2=zaehl(await KI.frag({system,verlauf:[...verlauf,r.eintrag,{rolle:'du',text:`${a.text}\nAntworte nur mit dem ganzen verbesserten Vorschlag.`}],form:{name:'vorschlag',schema:formVorschlag()},max:1e4,signal}));
   const V2=r2.daten&&KiPlan.vorschlag(r2.daten);if(V2&&V2.zeilen.length-nein(V2)>=Math.max(1,V.zeilen.length-nein(V)))V=V2}
  catch(e){if(signal.aborted||e?.art==='abbruch')throw e}
  if(signal.aborted)throw art('','abbruch');
  if(!!Store.inProbe!==L.probe)throw art('Der Plan wurde während der Auswertung gewechselt. Starte sie noch einmal.','plan');
  const d=lies(r.daten,V,netz.flatMap(n=>n.quellen||[]));if(!d.fazit&&!d.schritt.titel&&!V.zeilen.length)throw art('In der Antwort stand keine Auswertung. Versuche es noch einmal oder mit einem anderen Modell.','leer');
  hebAuf({sp,r:d,V:neueZieleAus(V),netz,m:[zl(r.vertreten,60)||modellName(),KI.STUFEN[KI.stand().stufe]?.toLowerCase()].filter(Boolean).join(', '),k:L.k});A.netz=null;toast('Die Auswertung ist fertig')
 }catch(e){
  if(signal.aborted||e?.art==='abbruch')toast('Auswertung abgebrochen');
  else{A.fehler={t:e?.art?e.message:'Das hat nicht geklappt. Versuche es noch einmal.',a:e?.art||''};if(!e?.art)console.error('Auswertung:',e)}}
 clearInterval(uhr);try{wach?.release()}catch(_){}
 A.lauf=null;sag('');later()}
const dauer=L=>{const s=Math.max(0,Math.round((Date.now()-L.t)/1000));return`${Math.floor(s/60)}:${p2(s%60)}`};
/* Während es läuft, ändert sich nur die Liste. Eingaben und der Knopf zum Abbrechen bleiben stehen. */
function zeigLauf(laut){const e=$('#aw-lauf');if(e&&A.lauf)set(e,laufHtml(A.lauf));if(laut&&A.lauf)sag(STUFE[A.lauf.i])}
const sag=t=>{const e=$('#aw-sagt');if(e)e.textContent=t};

/* ==================== Bedienen ==================== */
act('aw.sp',b=>{S.awS=b.dataset.w;keep();later()});
chg('aw.n',e=>{S.awN=e.checked;keep();later()});chg('aw.t',e=>{S.awT=e.checked;keep();later()});chg('aw.web',e=>P.setFn({'auswertung.suche':e.checked}));
act('aw.los',()=>starte(spW()));act('aw.ab',()=>A.lauf?.ab.abort());act('aw.hand',b=>{S.kiHand=b.dataset.w==='1';A.fehler=null;keep();later()});
sub('aw.w',f=>{const w=f.elements.w.value.trim().slice(0,3000);save([['o/cl',{...(rec('o/cl')||{}),w}]],w?'Gemerkt':'Gelöscht')});
act('aw.sehen',()=>sheet({title:'Das bekommt die KI',wide:true,html:h`<p class="mb">Dazu kommt eine feste Anleitung, die der KI den Planer erklärt. In die Websuche geht von diesem Text nichts.</p><pre class="aw-pre" tabindex="0">${nachricht(spW())}</pre>`}));
async function kopiere(t){try{await navigator.clipboard.writeText(t);return true}catch(_){const e=document.createElement('textarea');e.value=t;e.className='aw-weg';e.readOnly=true;(document.querySelector('dialog[open]')||document.body).append(e);e.select();let r=false;try{r=document.execCommand('copy')}catch(_){}e.remove();return r}}
act('aw.kop',async()=>{const t=handText(spW());if(await kopiere(t)){A.kop=true;toast('Text kopiert');later()}else sheet({title:'Text kopieren',wide:true,html:h`<p class="mb">Der Browser erlaubt das Kopieren hier nicht. Markiere den Text und kopiere ihn selbst.</p><textarea class="f aw-ein" readonly>${t}</textarea>`})});
/* Eingefügte Antwort: die ganze Auswertung, oder wenigstens ein Vorschlag mit Text */
function liesHand(t,sp){
 const b=KiPlan.json(t),q=b.find(x=>['fazit','erfolg','richtung','schritt','faktoren'].some(k=>Object.hasOwn(x.v,k)));let V,d;
 if(q){V=KiPlan.vorschlag(ob(q.v.vorschlag));d=lies(q.v,V,null);if(q.offen)V.hinweise.unshift('Die Antwort war am Ende abgeschnitten. Vielleicht fehlt etwas.')}
 else{const a=KiPlan.ausText(t);V=a.vorschlaege[0];if(!V)throw Error('In dieser Antwort steht keine Auswertung. Kopiere die ganze Antwort, mit dem Block, der mit { beginnt und mit } endet.');d=lies({fazit:a.text},V,null)}
 if(!d.fazit&&!d.schritt.titel&&!V.zeilen.length)throw Error('Die Auswertung in dieser Antwort ist leer. Bitte die KI, sie noch einmal vollständig zu schreiben.');
 hebAuf({sp,r:d,V:neueZieleAus(V),hand:true})}
function einlesen(nurGut){
 const f=$('#aw-ein'),z=$('#aw-ein-f');if(!f)return;if(!P.rw)return;
 try{liesHand(f.value,spW());f.value='';f.blur();A.kop=false;toast('Auswertung eingelesen');later()}catch(e){if(!nurGut)z.textContent=e.message}}
act('aw.ein',()=>einlesen());inp('aw.ein',()=>{$('#aw-ein-f').textContent=''});
document.addEventListener('paste',e=>{const f=e.target;if(f?.id==='aw-ein'&&!f.value)setTimeout(()=>{if(f.value.length>200)einlesen(true)},0)});
chg('aw.zeig',e=>{A.zeig=e.value;later()});
act('aw.heute',b=>{const x=it(b.dataset.id);if(x)P.patch(x.id,{pd:today()},'Für heute eingeplant')});
act('aw.schritt',()=>{const z=jetzt(),s=z?.r.schritt;if(!s?.titel)return;const E=it('eingang'),ops=E?[]:[P.neu({id:'eingang',t:'Eingang',b:'leben',n:'Hier sammelt sich, was du schnell notierst. Verschiebe es in ein Ziel, wenn du Zeit hast.'})],o=P.neu({t:s.titel,p:'eingang',pd:today(),q:'ki',n:[s.warum,s.anfang&&'Anfang: '+s.anfang].filter(Boolean).join('\n')},1);
 save([...ops,o,[z.key,{...rec(z.key),sa:o[0]}]],'Schritt für heute angelegt')});
act('aw.antwort',()=>{const z=jetzt();if(z)P.mod.ki.oeffne({von:'auswertung',text:`In der Auswertung hast du gefragt:\n${z.r.fragen.map(t=>'- '+t).join('\n')}\n\nMeine Antwort: `})});
act('aw.weg',async()=>{const z=jetzt();if(z&&await P.ask({title:'Auswertung löschen',text:'Was du daraus übernommen hast, bleibt im Plan.',ok:'Löschen',bad:true})){A.zeig='';save([[z.key,null]],'Auswertung gelöscht')}});

/* ==================== Seite ==================== */
const wann=z=>{const d=new Date(z.a);return isNaN(d)?'':`${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const geld=x=>x<.01?'unter 1\u00a0US-Cent':x<1?`${fN(x*100,0)}\u00a0US-Cent`:`${fN(x,2)}\u00a0$`;
const LAGE={'mehr als genug':'gutt',genug:'gutt',knapp:'warnt','zu wenig':'warnt','ändern':'warnt',beibehalten:'gutt'},marke=u=>u?h`<span class="mk ${LAGE[u]||''}">${u[0].toUpperCase()+u.slice(1)}</span>`:'';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(_){return'Quelle'}};
const absaetze=(t,k='')=>t.split(/\n+/).filter(Boolean).map(a=>h`<p${k?h` class="${k}"`:''}>${a}</p>`);
const STUFE=['Stand zusammenstellen','Suchfragen überlegen','Im Web nachsehen','Auswerten und Änderungen vorschlagen'];
function laufHtml(L){
 const zu=i=>i===2&&L.fragen.length?h`<ul class="aw-fg">${L.fragen.map(f=>h`<li class="${f.an?'an':''}">${f.t}${f.da?h` <small>${f.n?pl(f.n,'Quelle','Quellen'):'nichts gefunden'}</small>`:f.nein?h` <small>fehlgeschlagen</small>`:''}</li>`)}</ul>`
  :i===1&&L.i>1&&L.raus?h`<small>${pl(L.raus,'Frage weggelassen, sie enthielt','Fragen weggelassen, sie enthielten')} Angaben aus deinem Plan</small>`:i===2&&L.i===3&&!L.schon?h`<small>keine Fragen, die sich nachsehen lassen</small>`:'';
 const jetztT=L.was||(L.i===3&&L.n?`${L.nach?'Neuer Vorschlag':'Antwort'}: ${fN(L.n/1000)} Tausend Zeichen`:'');
 return h`<ol>${STUFE.map((t,i)=>!L.netz&&(i===1||i===2)?'':h`<li class="${i<L.i?'fertig':i===L.i?'jetzt':''}"><span>${t}</span>${zu(i)}${i===L.i&&jetztT?h`<small>${jetztT}</small>`:''}</li>`)}</ol>`}
function schrittHtml(z){
 const s=z.r.schritt,x=it(s.id),sa=it(z.rec.sa),off=x&&!P.done(x);if(!s.titel)return'';
 const knopf=off?h`${P.isLeaf(x)?x.pd===today()?h`<span class="mk gutt">Für heute eingeplant</span>`:h`<button type="button" class="b pri" data-act="aw.heute" data-id="${x.id}"${P.dis()}>Für heute einplanen</button>`:''}<button type="button" class="b" data-ed="${x.id}">Öffnen</button>`
  :x?h`<span class="mk gutt">Erledigt</span>`:sa||z.ue?.has('s')?h`<span class="mk gutt">Angelegt</span>`:s.id&&vorschlagZu(z).V.zeilen.some(l=>l.op?.id===s.id)?h`<p class="mut">Steht als neuer Schritt im Vorschlag weiter unten.</p>`:h`<button type="button" class="b pri" data-act="aw.schritt"${P.dis()}>Für heute anlegen</button>`;
 return h`<section class="tafel aw-ns"${x?h` style="${P.col(x)}"`:''}><h3>Der nächste Schritt</h3><p class="aw-gr">${s.titel}</p>${absaetze(s.warum)}${s.anfang?h`<p class="mut"><b>So fängst du an:</b> ${s.anfang}</p>`:''}<div class="row mt">${knopf}</div></section>`}
function ergebnis(z){
 const r=z.r,x=vorschlagZu(z),l=alle();
 return h`<section class="aw-erg" aria-label="Ergebnis">
 <div class="aw-ek"><div><h3>${SP[z.s].name}</h3><small>${[wann(z),z.hand?'von Hand eingefügt':z.m,z.k?geld(z.k):''].filter(Boolean).join(', ')}</small></div>${l.length>1?h`<label class="aw-fr"><span>Frühere Auswertungen</span><select class="f" data-chg="aw.zeig">${l.map(a=>h`<option value="${a.id}"${a.id===z.id?h` selected`:''}>${wann(a)}, ${SP[a.s].name}</option>`)}</select></label>`:''}</div>
 ${absaetze(r.fazit,'aw-fz')}${schrittHtml(z)}
 <div class="aw-zw">${r.erfolg.text?h`<section class="tafel"><h3>Reichen die Erfolge? ${marke(r.erfolg.urteil)}</h3>${absaetze(r.erfolg.text)}${r.erfolg.belege.length?h`<ul>${r.erfolg.belege.map(t=>h`<li>${t}</li>`)}</ul>`:''}</section>`:''}
 ${r.richtung.text?h`<section class="tafel"><h3>Stimmt die Richtung? ${marke(r.richtung.urteil)}</h3>${absaetze(r.richtung.text)}${r.richtung.wege.map(w=>h`<p><b>${w.titel}.</b> ${w.text}</p>`)}</section>`:''}</div>
 <h3 class="aw-h">Vorgeschlagene Änderungen</h3>${x.V.zeilen.length?P.mod.ki.karte(x,{nach:(x,was)=>merkeWahl(z.id,x,was)}):h`<p class="mut">${z.ue?.size?'Alles daraus ist schon übernommen.':'Die KI würde an deinem Plan gerade nichts ändern.'}</p>`}
 ${r.rat.length?h`<h3 class="aw-h">Rat ohne Änderung</h3>${r.rat.map(v=>h`<article class="aw-v"><h4>${v.titel}</h4>${absaetze(v.text)}</article>`)}`:''}
 <h3 class="aw-h">Was sich draußen geändert hat</h3>${r.faktoren.length?h`${r.faktoren.map(f=>h`<article class="aw-v"><h4>${f.titel}</h4>${absaetze(f.text)}${f.folge?h`<p class="aw-gw">${f.folge}</p>`:''}<p class="aw-qu">${f.quelle?P.link(f.quelle,host(f.quelle)):h`<span class="mk warnt">Ohne Quelle</span>`}</p></article>`)}${z.hand?h`<p class="mut">Diese Quellen nennt die KI. Der Planer hat sie nicht nachgeprüft.</p>`:''}`:h`<p class="mut">${z.f.length?'Die Suche hat nichts ergeben, was deinen Plan ändert.':z.alt||z.hand?'Dazu nennt die KI nichts.':'Diesmal wurde nicht im Web gesucht.'}</p>`}
 ${z.f.length||z.q.length?h`<details class="mt" data-auf="aw-q"${P.auf('aw-q')}><summary>${[z.f.length&&pl(z.f.length,'Suchfrage','Suchfragen'),z.q.length&&pl(z.q.length,'gelesene Seite','gelesene Seiten')].filter(Boolean).join(', ')}</summary><div class="aw-q">${z.f.length?h`<ul>${z.f.map(f=>h`<li>${f.t}${f.nein?h` <small class="mut">fehlgeschlagen</small>`:''}</li>`)}</ul>`:''}${z.q.length?h`<ul>${z.q.map(k=>h`<li>${P.link(k.url,k.titel||host(k.url))}</li>`)}</ul>`:''}</div></details>`:''}
 ${r.fragen.length?h`<h3 class="aw-h">Das wüsste die KI gern</h3><ul>${r.fragen.map(t=>h`<li>${t}</li>`)}</ul><button type="button" class="b klein mt" data-act="aw.antwort">Im Gespräch antworten</button>`:''}
 <p class="mut mt">Die KI kann sich irren. Prüfe Fristen und Regeln an der Quelle, bevor du danach handelst. <button type="button" class="lnk" data-act="aw.weg"${P.dis()}>Diese Auswertung löschen</button></p></section>`}
const wohin=()=>h`<details data-auf="aw-wo"${P.auf('aw-wo')}><summary>Was wohin geht</summary><div class="aw-wo"><p>${direkt()?h`An ${KI.stand().anb==='lokal'?'das Modell auf deinem Rechner':KI.stand().anb==='abo'?'Anthropic, über Claude Code auf diesem Rechner,':KI.ANB[KI.stand().anb].firma} gehen`:'Im kopierten Text stehen'} Ziele, Etappen und Schritte mit Terminen, Stunden und Bewertungen, dazu Messwerte, Erfolge und Auslastung. Notizen und Tagebuch nur, wenn der Haken gesetzt ist.</p><p>An die Websuche gehen nur allgemeine Fragen, in getrennten Anfragen ohne deinen Plan. Fragen mit Mailadressen, langen Zahlen, Geldbeträgen oder Sätzen aus deinem Plan streicht der Planer. Welche Fragen gestellt wurden, steht unter dem Ergebnis.</p><p>${!direkt()?'':KI.stand().anb==='lokal'?'Kosten entstehen dabei keine. ':KI.stand().anb==='abo'?'Jede Auswertung zählt zum Kontingent deines Abos. ':'Jede Auswertung kostet bei deinem Anbieter Geld, die Suche kommt dazu. '}Das Ergebnis liegt in deinem Plan und geht mit ihm in den Abgleich.</p></div></details>`;
const ORTE=[['Claude','https://claude.ai/new'],['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/app']];
const handHtml=()=>h`<section class="aw-ohne"><ol class="ki-hd"><li class="${A.kop?'da':''}"><b>${A.kop?'Text ist kopiert':'Text kopieren'}</b><p>Auftrag, Plan und Anleitung in einem Stück.</p><div class="row"><button type="button" class="b${A.kop?' klein':' pri'}" data-act="aw.kop">${A.kop?'Noch einmal kopieren':'Text kopieren'}</button><button type="button" class="lnk" data-act="aw.sehen">Ansehen, was die KI bekommt</button></div></li>
 <li><b>Bei deiner KI einfügen</b><p>Öffne ein neues Gespräch, füge den Text ein und sende ihn ab. Schalte dort Websuche und gründliches Nachdenken ein, wenn es das gibt.</p><div class="row">${ORTE.map(([t,u])=>h`<a class="b klein" href="${u}" target="_blank" rel="noopener noreferrer">${t} öffnen</a>`)}</div></li>
 <li><label for="aw-ein"><b>Ganze Antwort hier einfügen</b></label><textarea class="f" id="aw-ein" rows="3" maxlength="300000" data-inp="aw.ein" placeholder="Antwort einfügen"${P.dis()}></textarea><p class="bad" role="alert" id="aw-ein-f"></p><button type="button" class="b klein" data-act="aw.ein"${P.dis()}>Einlesen</button></li></ol>
 ${KI.stand().bereit?h`<p class="mut">Du hast eine KI verbunden. <button type="button" class="lnk" data-act="aw.hand" data-w="0">Wieder direkt auswerten</button></p>`:h`<p class="mut">${KI.ANB.abo?'Mit deinem Claude-Abo über Claude Code oder einem eigenen Schlüssel':'Mit einem eigenen Schlüssel'} läuft das mit einem Tipp, und der Planer sucht selbst im Web. <button type="button" class="lnk" data-v="ki-verbindung">KI verbinden</button></p>`}</section>`;
const startHtml=()=>h`<div class="row aw-st"><button type="button" class="b pri" data-act="aw.los"${P.dis()}>Jetzt auswerten</button>${on('ki-web')&&KiPlan.kannSuchen()?h`<label class="chk"><input type="checkbox" data-chg="aw.web"${opt('auswertung.suche')?h` checked`:''}${P.dis()}>Im Web nach Neuem suchen</label>`:''}<button type="button" class="aw-ko" id="aw-ko" data-act="aw.sehen">Ansehen, was die KI bekommt</button></div>
 ${on('ki-web')&&opt('auswertung.suche')&&!KiPlan.kannSuchen()?h`<p class="mut mb">Mit ${modellName()} geht hier keine Websuche. Entwicklungen von außen fehlen dann.</p>`:''}${on('ki-hand')&&KI.stand().anb!=='abo'?h`<p class="mut">Ohne Zusatzkosten über dein Abo: <button type="button" class="lnk" data-act="aw.hand" data-w="1">Text kopieren und Antwort einfügen</button></p>`:''}`;
const fehlerHtml=f=>h`<div class="aw-fe" role="alert"><p class="bad">${f.t}</p><div class="row">${['schluessel','guthaben','grenze','modell'].includes(f.a)?h`<button type="button" class="b klein" data-v="ki-verbindung">Verbindung öffnen</button>`:''}${A.netz?h`<p class="mut">Die Ergebnisse der Websuche sind noch da. Der nächste Versuch benutzt sie.</p>`:''}</div></div>`;
P.view({id:'auswertung',fn:'auswertung',gr:'ki',name:'Auswertung',html(){
 const sp=A.lauf?.sp||spW(),L=A.lauf,z=jetzt(),leer=!P.items().length,w=String(rec('o/cl')?.w||'');
 if(leer&&!z)return h`${P.mod.ki.leiste('auswertung')}<p class="mb">Hier wertet die KI deinen ganzen Plan aus. Noch ist er leer. Beschreib ihr ein Ziel, dann macht sie daraus Etappen und Schritte.</p><button type="button" class="b pri" data-v="ki">Ziel mit der KI anlegen</button>`;
 return h`${P.mod.ki.leiste('auswertung')}
 <div class="aw-sp" role="group" aria-label="Schwerpunkt">${Object.entries(SP).map(([k,s])=>h`<button type="button" class="aw-k" data-act="aw.sp" data-w="${k}" aria-pressed="${k===sp}"${L?h` disabled`:''}><b>${s.name}</b><span>${s.frage}</span></button>`)}</div>
 ${A.fehler&&!L?fehlerHtml(A.fehler):''}<p class="vh" role="status" id="aw-sagt"></p>
 ${L?h`<section class="tafel aw-lf" aria-label="Auswertung läuft"><div id="aw-lauf">${laufHtml(L)}</div><div class="row"><button type="button" class="b klein" data-act="aw.ab">Abbrechen</button><span class="mut"><span id="aw-zeit">${dauer(L)}</span> Minuten. Du kannst inzwischen woanders weiterarbeiten, aber lass den Planer offen.</span></div></section>`
 :direkt()?startHtml():on('ki-hand')?handHtml():h`<section class="tafel aw-ohne"><p>Für die Auswertung braucht der Planer eine Verbindung zu einer KI.</p><button type="button" class="b pri mt" data-v="ki-verbindung">KI verbinden</button></section>`}
 ${L?'':h`<div class="aw-dt"><details data-auf="aw-mehr"${P.auf('aw-mehr')}><summary>Das soll die KI wissen</summary><div class="aw-mehr"><label class="chk"><input type="checkbox" data-chg="aw.n"${S.awN!==false?h` checked`:''}>Notizen mitschicken</label><label class="chk"><input type="checkbox" data-chg="aw.t"${S.awT?h` checked`:''}>Tagebuch, Stimmung und Rückblicke mitschicken</label>
 <form data-sub="aw.w"><label class="fe wide"><span>Was sonst noch wichtig ist</span><textarea class="f" name="w" maxlength="3000" placeholder="Was hat sich geändert, was steht bevor, was macht dir Sorgen?">${w}</textarea></label><button type="submit" class="b klein mt"${P.dis()}>Merken</button></form></div></details>${wohin()}</div>`}
 ${z&&!L?ergebnis(z):!L?h`<p class="mut mt">Hier stehen dann der nächste Schritt, eine Einschätzung deiner Erfolge und der Richtung, Neues von außen mit Quellen und Änderungen, die du einzeln übernimmst.</p>`:''}`},
 after(el){
  /* Eine frische Auswertung kommt ins Bild, wenn niemand gerade tippt */
  if(A.hin){A.hin=false;const e=$('.aw-erg',el),a=document.activeElement;if(e&&!a?.matches('input:not([type=checkbox]),textarea')&&!$('dialog[open]')){const o=$('#oben');scrollTo(0,e.getBoundingClientRect().top+scrollY-(getComputedStyle(o).position==='sticky'?o.offsetHeight:0))}}
  /* Größe und Preis brauchen den ganzen Text. Sie kommen nach, damit die Seite sofort da ist. */
  clearTimeout(A.kz);A.kz=setTimeout(()=>{const e=$('#aw-ko');if(!e)return;const n=P.memo('aw-n'+[spW(),S.awN,S.awT],()=>nachricht(spW()).length+KiPlan.system('auswertung').length),s=KI.schaetze({zeichen:n,aus:{low:4e3,medium:7e3,high:12e3,xhigh:2e4,max:3e4}[KI.stand().stufe]||7e3}),t=s.ein<1e4?fN(s.ein/1000,1):fN(s.ein/1000,0);
   e.textContent=`${t}\u00a0Tsd. Token${s.kosten?', etwa '+geld(s.kosten*(mitNetz()?1.4:1)):''}`;e.title='Ansehen, was die KI bekommt'},60)}});
P.cmd({fn:'auswertung',name:'KI: ganzen Plan auswerten',run:()=>P.go('auswertung')});
P.mod.auswertung={SP,A,alle,lies,liesHand,ausAlt,vorschlagZu,nachricht,fragenText,handText,form,starte};
}
