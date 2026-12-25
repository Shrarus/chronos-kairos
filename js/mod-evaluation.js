'use strict';
/* Evaluation: at the press of a button the AI reads the whole situation, looks for anything new if wanted, and presents an assessment with changes.
   KI (ai.js) talks to the provider, KiPlan (ai-plan.js) describes and checks the plan, the card for applying comes from mod-ai.js.
   The web is searched only with neutral questions. The plan never goes into a request with web search.
   Without a key the same works by copy and paste.
   Records  cl/<time>  {a time, s focus, v 2, j checked texts, p proposal (KiPlan.pack), f search questions, q sources, m model, k cost in $,
                        u what was applied, l the rows of that time, weg discarded, sa step created}
            o/cl       {w what else the AI should know}
   Older records without v (vorschlaege, ziele, ue) stay readable, see ausAlt. */
{
const{h,$,set,fn,on,opt,act,chg,inp,sub,S,keep,it,later,toast,sheet,rec,recs,save,fD,fN,okD,okUrl,today,pl,p2,AREA}=P;
fn({id:'auswertung',gr:'ki',name:'Evaluation with the AI',text:'Checks your whole situation at the press of a button: is your progress enough, is the direction right, what has changed outside, what is the best next step? With three focuses and changes that you apply one by one.',std:true,needs:['ki'],view:'auswertung',opts:[
 {id:'suche',name:'Search the web for anything new',type:'bool',std:true,text:'It searches with neutral questions that contain none of your details.'},
 {id:'zeigen',name:'Show search questions before the search',type:'bool',std:false,text:'You can then change or drop them.'},
 {id:'anzahl',name:'Maximum number of changes',type:'num',std:12,min:2,max:40,text:'A guideline for the AI. Less is often more.'}]});

/* ==================== Three focuses ==================== */
const SP={
 tempo:{name:'Fastest progress',frage:'What gets you furthest per hour?',auftrag:'Focus “Fastest progress”: look for the greatest progress per hour invested. Which few steps unlock or speed up especially much? What costs hours and contributes little? What can be shortened, combined, brought forward or parked? Which deadlines will pass if nothing happens now?'},
 kraft:{name:'Energy and feasibility',frage:'Can you keep this up, and where does it get too tight?',auftrag:'Focus “Energy and feasibility”: check whether the hours are enough and where it gets too tight. Which weeks are overloaded, where is slack missing, which estimates are not credible? What can come later, smaller or not at all without the most important goals failing? Propose nothing that increases the load without saying what is dropped for it.'},
 kurs:{name:'New opportunities and direction',frage:'Is the direction right, and what is new?',auftrag:'Focus “New opportunities and direction”: question the direction honestly. Do these goals lead to what is behind them? Which developments change effort, benefit or prospects? Which new goals or other routes would be more worthwhile, and what would have to give way for them?'}};
const spW=()=>Object.hasOwn(SP,S.awS||'')?S.awS:'tempo';

/* ==================== What the AI gets ==================== */
const TX=d=>({type:'string',...(d&&{description:d})}),LI=(items,d)=>({type:'array',items,...(d&&{description:d})}),WA=(l,d)=>({type:'string',enum:l,description:d}),OB=p=>({type:'object',properties:p,required:Object.keys(p),additionalProperties:false});
const REICHT=['mehr als genug','genug','knapp','zu wenig','noch nicht zu beurteilen'],KURS=['beibehalten','nachstellen','ändern'];
/* The values stay German in the JSON contract and in stored evaluations. The page shows these words. */
const WORT={'mehr als genug':'more than enough',genug:'enough',knapp:'barely enough','zu wenig':'too little','noch nicht zu beurteilen':'too early to tell',beibehalten:'keep',nachstellen:'adjust','ändern':'change'};
const nenne=l=>l.map(u=>`"${u}" = ${WORT[u]}`).join(', ');
const formVorschlag=()=>{const{fragen:_,...p}=KiPlan.formAendern().properties;return OB(p)};
/* Evidence first, then the verdict: this way even small models judge by what they have read */
const form=()=>OB({
 faktoren:LI(OB({titel:TX('what is new or applies now'),text:TX('the finding with its date, only from <recherche>'),folge:TX('what this means for the plan'),quelle:TX('address from <recherche>, copied exactly')}),'at most 5, empty without research'),
 erfolg:OB({belege:LI(TX(),'at most 5 numbers or observations from the plan'),text:TX('Is what has been achieved enough, measured against deadlines and metrics?'),urteil:WA(REICHT,'Verdict on this: '+nenne(REICHT))}),
 richtung:OB({text:TX('Is the direction right, and why?'),wege:LI(OB({titel:TX(),text:TX('what speaks for it and what against it')}),'at most 3 other routes, otherwise empty'),urteil:WA(KURS,'Verdict on this: '+nenne(KURS))}),
 vorschlag:formVorschlag(),
 schritt:OB({nr:TX('P number of an open step or N number from the proposal, otherwise empty'),titel:TX('the best next step'),warum:TX('why this one in particular, with numbers from the plan'),anfang:TX('what to do in the first 15 minutes')}),
 fazit:TX('two to four sentences, the most important first, understandable without the rest'),
 fragen:LI(TX(),'at most three whose answer would change the verdict')});
const formFragen=()=>OB({fragen:LI(TX(),'at most 4 general questions, the most important first')});
const planText=um=>`<plan>\n${KiPlan.bestand(um)}\n</plan>`,ganz=()=>planText({umfang:'alles',tagebuch:!!S.awT}),dn=t=>String(t).replace(/</g,'‹').replace(/>/g,'›');
const auftragT=(sp,netz)=>`Evaluate my whole situation. ${SP[sp].auftrag}

Answer along the way: is what I have achieved so far enough? Is the direction right? Has anything changed outside? What is the best next step now?

In addition:
- Every verdict needs evidence from the plan. If there is not enough, set the verdict to "noch nicht zu beurteilen" (too early to tell) and say what is missing.
- ${netz?'As a development from outside, only what is in <recherche> and touches my plan counts, with the address from there.':'No web search was done. Leave faktoren empty and point out with deadlines, prices and rules that I have to check them.'}
- The proposal sums up all changes, at most ${opt('auswertung.anzahl')}, and only what really helps. If there is nothing to change, its lists stay empty.
- A new goal only if it is clearly more worthwhile than something that exists. Then say what is dropped for it.
- The next step is an open step with its number. If it does not exist yet, include it in the proposal with an N number.
- Judge honestly, even if it is uncomfortable, and do not repeat what I already declined from the last evaluation.`;
/* The last evaluation in a few lines, so that the new one builds on it */
function zuletztT(){
 const z=alle()[0];if(!z)return'';const x=vorschlagZu(z),ja=x.ue?`${pl(x.ue.n,'change','changes')} accepted.`:x.weg?'I discarded the proposal.':x.V.zeilen.length?'I did not accept the proposal.':'';
 const t=x.V.zeilen.slice(0,12).map(l=>`${l.titel}: ${l.feld}`).join('; ');
 return`\n\n<letzte_auswertung>\n${z.a.slice(0,10)}, ${SP[z.s].name}. ${dn(KiPlan.zeile(z.r.fazit,700))}\n${ja}${t?' It contained: '+dn(KiPlan.zeile(t,900)):''}\n</letzte_auswertung>`}
const rechercheT=l=>l.length?`\n\n<recherche>\n${l.map(r=>r.fehler?`Question: ${dn(r.frage)}\nThe search failed, this question stays open.`:`Question: ${dn(r.frage)}\n${dn(r.text)||'Nothing found.'}\nSources: ${r.quellen.map(q=>`${dn(q.titel)} ${dn(q.url)}`).join(' | ')||'none'}`).join('\n\n')}\n</recherche>`:'';
const nachricht=(sp,l=[])=>`${ganz()}${rechercheT(l)}${zuletztT()}\n\n<frage>\n${auftragT(sp,l.some(r=>!r.fehler))}\n</frage>`;
const fragenText=sp=>`${planText({umfang:'normal',notizen:false})}\n\n<frage>\nWhich facts from outside could change my plan: deadlines, admissions, laws, funding, prices, usual duration, demand? ${SP[sp].name==='New opportunities and direction'?'Think of new possibilities and other routes too.':'Think of what counts in the coming months.'} Write at most 4 questions about this for a web search.
The questions go to a public search. Word them so generally that nobody can tell who is asking: no names of people, own projects, companies or employers, no places, no amounts, no health details, no sentences from the plan, no “I”. You may name public institutions, degrees and laws. Write them in English unless the topic is local.
If nothing in the plan depends on such facts, the list stays empty.\n</frage>`;
/* Everything in one text for a chat elsewhere */
const handText=sp=>`${KiPlan.system('hand')}\n\n${ganz()}${zuletztT()}\n\n<frage>
${auftragT(sp,false).replace('No web search was done. Leave faktoren empty and point out','Search the web yourself if you can, for at most 4 points that could change the plan, and only with general terms without my details. Name the address of every source. If you cannot search, leave faktoren empty. Point out')}

This time write no text before or after. Answer with exactly one JSON block in this form. "vorschlag" is built like the JSON block above, without the questions. The values of "urteil" stay exactly as they are written here: ${nenne(REICHT)}; ${nenne(KURS)}:
\`\`\`json
{"faktoren":[{"titel":"…","text":"finding with its date","folge":"what this means for the plan","quelle":"https://…"}],
"erfolg":{"belege":["number from the plan"],"text":"…","urteil":"${REICHT.join(' | ')}"},
"richtung":{"text":"…","wege":[{"titel":"…","text":"…"}],"urteil":"${KURS.join(' | ')}"},
"vorschlag":{"titel":"…","grund":"…","neu":[],"aendern":[],"verschieben":[],"teilen":[],"messziele":[]},
"schritt":{"nr":"P12","titel":"…","warum":"…","anfang":"what to do in the first 15 minutes"},
"fazit":"two to four sentences, the most important first",
"fragen":["what you would need to know to judge better"]}
\`\`\`
</frage>`;

/* ==================== Check the answer ==================== */
/* The answer is foreign text: every field is read and limited one by one. Changes to the plan are checked by KiPlan alone. */
const ob=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},li=(v,n)=>Array.isArray(v)?v.slice(0,n):[],js=(t,std)=>{try{return JSON.parse(t)}catch(_){return std}};
const zl=(v,n)=>KiPlan.zeile(v,n),ab=(v,n)=>KiPlan.absatz(v,n).replace(/\*\*/g,'');
const eng=t=>String(t??'').toLowerCase().replace(/[^a-zäöüß]/g,''),urteil=(v,l)=>l.find(u=>eng(u)===eng(v)||eng(WORT[u])===eng(v))||'';
const web=u=>typeof u==='string'&&/^https?:\/\//i.test(u)&&u.length<600&&okUrl(u)?u:'',adr=u=>String(u||'').trim().replace(/^https?:\/\/(www\.)?/i,'').replace(/[?#].*$/,'').replace(/\/+$/,'').toLowerCase();
/* quellen: list of the pages really read. Only they count as evidence. null: pasted by hand, cannot be verified */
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
/* Limit stored data once more: it may come from the sync or a backup */
function liesAlt(o){o=ob(o);const s=ob(o.schritt),e=ob(o.erfolg),r=ob(o.richtung),i=typeof s.id==='string'&&/^[\w-]{1,80}$/.test(s.id)?s.id:'';
 return{fazit:ab(o.fazit,2000),schritt:{id:i,titel:zl(s.titel,300),warum:ab(s.warum,1200),anfang:ab(s.anfang,800)},erfolg:{urteil:urteil(e.urteil,REICHT),text:ab(e.text,1500),belege:li(e.belege,6).map(t=>zl(t,400)).filter(Boolean)},
  richtung:{urteil:urteil(r.urteil,KURS),text:ab(r.text,1500),wege:li(r.wege,3).map(ob).map(w=>({titel:zl(w.titel,300),text:ab(w.text,900)})).filter(w=>w.titel)},
  faktoren:li(o.faktoren,6).map(ob).map(f=>({titel:zl(f.titel,300),text:ab(f.text,1200),folge:ab(f.folge,800),quelle:web(f.quelle)})).filter(f=>f.titel),
  fragen:li(o.fragen,5).map(t=>zl(t,400)).filter(Boolean),rat:li(o.rat,12).map(ob).map(v=>({titel:zl(v.titel,300),text:ab(v.text,1000)})).filter(v=>v.titel)}}
/* Evaluations from earlier: proposals with their own ids become a present-day proposal, what was already applied is left out */
function ausAlt(o,ue){
 o=ob(o);const roh={titel:'Changes from this evaluation',neu:[],aendern:[],messziele:[]},rat=[];let n=0;const nr=i=>KiPlan.nr(String(i||''))||'P0',txt=v=>v===undefined?'':String(v);
 li(o.vorschlaege,12).map(ob).forEach((v,i)=>{const grund=[v.titel,v.warum].map(t=>zl(t,400)).filter(Boolean).join('. '),l=li(v.aenderungen,12).map(ob);if(ue.has('v'+i))return;if(!l.length)rat.push({titel:zl(v.titel,300),text:ab(v.warum,900)});
  for(const a of l){if(a.neu)roh.neu.push({nr:'N'+ ++n,unter:nr(a.unter),titel:a.neu,ende:txt(a.termin),stunden:txt(a.stunden),grund});else if(a.messziel)roh.messziele.push({nr:'N'+ ++n,titel:a.messziel,je:a.je,soll:a.soll,einheit:txt(a.einheit),grund});
   else{const f=[['termin','ende'],['beginn','start'],['stunden','stunden'],['nutzen','nutzen'],['status','status']].filter(([k])=>a[k]!==undefined).map(([k,feld])=>({feld,wert:txt(a[k])}));if(f.length)roh.aendern.push({nr:nr(a.id),felder:f,grund})}}});
 li(o.ziele,3).map(ob).forEach((z,i)=>{if(ue.has('z'+i))return;const g='N'+ ++n;roh.neu.push({nr:g,unter:'',bereich:z.bereich,titel:z.titel,ende:txt(z.bis),grund:zl(z.warum,480)});roh.aendern.push({nr:g,felder:[{feld:'status',wert:'geparkt'}],grund:''});
  for(const k of li(z.schritte,8).map(ob))roh.neu.push({nr:'N'+ ++n,unter:g,titel:k.titel,ende:txt(k.bis),stunden:txt(k.stunden),grund:''})});
 return{roh,rat}}

/* New goals cost hours that are already planned now. So they and everything below them are not preselected. */
function neueZieleAus(V){
 const aus=new Set(V.zeilen.filter(z=>z.gueltig&&z.op?.k==='neu'&&!z.op.d.p).map(z=>z.i));let mehr=aus.size>0;
 while(mehr){mehr=false;for(const z of V.zeilen)if(!aus.has(z.i)&&z.haengt?.some(i=>aus.has(i))){aus.add(z.i);mehr=true}}
 for(const z of V.zeilen)if(aus.has(z.i))z.an=false;return V}
const HINW='New goals are not preselected. Check them if you free up hours for them.';

/* ==================== Stored evaluations ==================== */
const A={lauf:null,fehler:null,zeig:'',netz:null,x:new Map()};
const alle=()=>P.memo('aw-l',()=>recs('cl/').map(r=>{const o=js(r.j,null);if(!o||typeof o!=='object')return null;
 const z={id:r.id,key:r.key,rec:r,a:String(r.a||''),s:Object.hasOwn(SP,r.s)?r.s:'tempo',q:li(js(r.q,[]),12).map(ob).map(q=>({url:web(q.url),titel:zl(q.titel||q.title,160)})).filter(q=>q.url),f:li(js(r.f,[]),6).map(ob).map(f=>({t:zl(f.t,260),nein:!!f.nein})).filter(f=>f.t),m:zl(r.m,80),k:r.k===undefined||r.k===''?null:+r.k||0,hand:!!r.hd};
 if(r.v)z.r=liesAlt(o);else{z.alt=o;z.ue=new Set(String(r.ue||'').split(' ').filter(Boolean));z.r=liesAlt({...o,rat:ausAlt(o,z.ue).rat})}
 return z}).filter(Boolean).sort((a,b)=>b.a.localeCompare(a.a)||b.id.localeCompare(a.id)));
const jetzt=()=>{const l=alle();return l.find(z=>z.id===A.zeig)||l[0]||null};
/* The card needs the same object across every redraw. If the plan has changed, the proposal is checked again, the selection stays. */
function vorschlagZu(z){
 let x=A.x.get(z.id);const r=z.rec;if(!x)A.x.set(z.id,x={});if(x.rev===P.rev)return x;
 /* l and u are in the record as soon as something was applied, perhaps on another device */
 if(r.l){if(!x.ue){const u=ob(js(r.u,null));Object.assign(x,{V:lesbar(r.l),w:li(u.w,80).map(Number),ue:{n:+u.n||0,ids:li(u.ids,99).filter(i=>typeof i==='string'),aus:li(u.aus,80).map(ob).map(a=>({i:+a.i,grund:zl(a.grund,300)})),z:+u.z||Date.parse(z.a)||0}})}}
 else{const w=x.w&&!x.ue?new Set(x.w):null;delete x.ue;delete x.w;
  x.V=z.alt?neueZieleAus(KiPlan.vorschlag(ausAlt(z.alt,z.ue).roh)):KiPlan.entpack(js(r.p,{}));if(x.V.zeilen.some(l=>l.gueltig&&l.an===false&&l.art==='neu'&&l.ebene===0))x.V.hinweise.push(HINW);
  if(w)x.w=x.V.zeilen.filter(l=>l.gueltig&&w.has(l.i)&&l.haengt.every(i=>w.has(i))).map(l=>l.i)}
 x.weg=!!r.weg;x.rev=P.rev;return x}
/* Applied rows are kept the way they looked. Measured against today’s plan they would otherwise say “is already like this”. */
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

/* ==================== Run ==================== */
const direkt=()=>KI.stand().bereit&&!(S.kiHand&&on('ki-hand'));
const mitNetz=()=>opt('auswertung.suche')&&on('ki-web')&&KiPlan.kannSuchen();
const modellName=(s=KI.stand())=>KI.ANB[s.anb]?.modelle?.find(m=>m.id===s.modell)?.name||s.modell||'';
const art=(t,a)=>Object.assign(Error(t),{art:a});
const SCHLUSS=['schluessel','guthaben','grenze','abbruch'];
async function starte(sp){
 if(A.lauf||!P.rw||!KI.stand().bereit)return;
 const L=A.lauf={i:0,sp,netz:mitNetz(),ab:new AbortController(),t:Date.now(),fragen:[],raus:0,n:0,was:'',k:0,probe:!!Store.inProbe},signal=L.ab.signal;A.fehler=null;later();
 const weiter=i=>{L.i=i;L.was='';zeigLauf(true)},zaehl=r=>{const k=r?.nutzung?.kosten;L.k=L.k===null||k===null||k===undefined?null:L.k+k;return r};
 const onStand=s=>{L.was=s==='denkt'?'The AI is thinking.':s==='sucht'?'The AI is reading the web.':'';zeigLauf()};
 const uhr=setInterval(()=>{const e=$('#aw-zeit');if(e)e.textContent=dauer(L)},1000);let wach=null;
 try{wach=await navigator.wakeLock?.request('screen')}catch(_){/* Only a help: the screen stays on */}
 try{
  await new Promise(r=>setTimeout(r,30));const system=KiPlan.system('auswertung');let netz=[];
  if(A.netz&&A.netz.sp===sp&&Date.now()-A.netz.t<18e5&&L.netz){netz=A.netz.l;L.fragen=netz.map(n=>({t:n.frage,da:!n.fehler,nein:!!n.fehler,n:n.quellen?.length||0}));L.schon=true}
  else if(L.netz){
   weiter(1);const r=zaehl(await KI.frag({system,verlauf:[{rolle:'du',text:fragenText(sp)}],form:{name:'suchfragen',schema:formFragen()},stufe:'low',max:1500,signal,onStand}));
   let l=li(r.daten?.fragen,8).map(f=>KiPlan.neutral(f)),gut=l.filter(f=>f.v).map(f=>f.v).slice(0,4);L.raus=l.length-l.filter(f=>f.v).length;
   if(opt('auswertung.zeigen')&&gut.length){
    const w=await P.form({title:'This will be searched on the web',text:'These questions go to the web search, nothing else. You can change or delete them, one question per line.',fields:[{id:'f',name:'Search questions',type:'area',max:2000}],values:{f:gut.join('\n')},ok:'Search',check:w=>w.f.split('\n').filter(t=>t.trim()).map(t=>KiPlan.neutral(t)).find(f=>f.fehler)?.fehler});
    if(!w||signal.aborted)throw art('','abbruch');gut=w.f.split('\n').filter(t=>t.trim()).map(t=>KiPlan.neutral(t).v).filter(Boolean).slice(0,6)}
   L.fragen=gut.map(t=>({t}));
   if(gut.length){weiter(2);for(const f of L.fragen){f.an=true;zeigLauf(true);try{const r=zaehl(await KiPlan.recherche(f.t,{signal,onStand}));netz.push(r);f.da=true;f.n=r.quellen.length}catch(e){if(signal.aborted||SCHLUSS.includes(e?.art))throw e;f.nein=true;netz.push({frage:f.t,fehler:true})}f.an=false}
    A.netz={sp,t:Date.now(),l:netz}}}
  weiter(3);
  const verlauf=[{rolle:'du',text:nachricht(sp,netz)}],r=zaehl(await KI.frag({system,verlauf,form:{name:'auswertung',schema:form()},max:14e3,signal,onStand,onText:t=>{if(Math.abs(t.length-L.n)>250||!t.length){L.n=t.length;L.was='';zeigLauf()}}}));
  if(r.ende==='laenge')throw art('The answer got too long and breaks off. Set fewer changes under “Features” or choose a lower thoroughness.','laenge');
  if(r.ende==='abgelehnt'||!r.daten)throw art('The AI declined this evaluation.'+(r.grund?' '+zl(r.grund,200):''),'abgelehnt');
  let V=KiPlan.vorschlag(ob(r.daten.vorschlag));const nein=V=>V.zeilen.filter(z=>!z.gueltig).length;
  /* If a larger part does not fit the plan, the AI may improve it once */
  if(V.zuviel||nein(V)>1&&nein(V)>V.zeilen.length/4)try{
   L.n=0;L.was='Part of the proposal does not fit the plan. The AI is improving it.';L.nach=true;zeigLauf(true);
   const a=await KiPlan.fuehre({name:'plan_aendern',ein:r.daten.vorschlag},{signal}),r2=zaehl(await KI.frag({system,verlauf:[...verlauf,r.eintrag,{rolle:'du',text:`${a.text}\nAnswer only with the whole improved proposal.`}],form:{name:'vorschlag',schema:formVorschlag()},max:1e4,signal}));
   const V2=r2.daten&&KiPlan.vorschlag(r2.daten);if(V2&&V2.zeilen.length-nein(V2)>=Math.max(1,V.zeilen.length-nein(V)))V=V2}
  catch(e){if(signal.aborted||e?.art==='abbruch')throw e}
  if(signal.aborted)throw art('','abbruch');
  if(!!Store.inProbe!==L.probe)throw art('The plan was switched during the evaluation. Start it again.','plan');
  const d=lies(r.daten,V,netz.flatMap(n=>n.quellen||[]));if(!d.fazit&&!d.schritt.titel&&!V.zeilen.length)throw art('There was no evaluation in the answer. Try again or use another model.','leer');
  hebAuf({sp,r:d,V:neueZieleAus(V),netz,m:[zl(r.vertreten,60)||modellName(),KI.STUFEN[KI.stand().stufe]?.toLowerCase()].filter(Boolean).join(', '),k:L.k});A.netz=null;toast('The evaluation is ready')
 }catch(e){
  if(signal.aborted||e?.art==='abbruch')toast('Evaluation canceled');
  else{A.fehler={t:e?.art?e.message:'That did not work. Try again.',a:e?.art||''};if(!e?.art)console.error('Evaluation:',e)}}
 clearInterval(uhr);try{wach?.release()}catch(_){}
 A.lauf=null;sag('');later()}
const dauer=L=>{const s=Math.max(0,Math.round((Date.now()-L.t)/1000));return`${Math.floor(s/60)}:${p2(s%60)}`};
/* While it is running, only the list changes. Inputs and the cancel button stay. */
function zeigLauf(laut){const e=$('#aw-lauf');if(e&&A.lauf)set(e,laufHtml(A.lauf));if(laut&&A.lauf)sag(STUFE[A.lauf.i])}
const sag=t=>{const e=$('#aw-sagt');if(e)e.textContent=t};

/* ==================== Controls ==================== */
act('aw.sp',b=>{S.awS=b.dataset.w;keep();later()});
chg('aw.n',e=>{S.awN=e.checked;keep();later()});chg('aw.t',e=>{S.awT=e.checked;keep();later()});chg('aw.web',e=>P.setFn({'auswertung.suche':e.checked}));
act('aw.los',()=>starte(spW()));act('aw.ab',()=>A.lauf?.ab.abort());act('aw.hand',b=>{S.kiHand=b.dataset.w==='1';A.fehler=null;keep();later()});
sub('aw.w',f=>{const w=f.elements.w.value.trim().slice(0,3000);save([['o/cl',{...(rec('o/cl')||{}),w}]],w?'Saved':'Deleted')});
act('aw.sehen',()=>sheet({title:'What the AI gets',wide:true,html:h`<p class="mb">Added to this are fixed instructions that explain the planner to the AI. None of this text goes into the web search.</p><pre class="aw-pre" tabindex="0">${nachricht(spW())}</pre>`}));
async function kopiere(t){try{await navigator.clipboard.writeText(t);return true}catch(_){const e=document.createElement('textarea');e.value=t;e.className='aw-weg';e.readOnly=true;(document.querySelector('dialog[open]')||document.body).append(e);e.select();let r=false;try{r=document.execCommand('copy')}catch(_){}e.remove();return r}}
act('aw.kop',async()=>{const t=handText(spW());if(await kopiere(t)){A.kop=true;toast('Text copied');later()}else sheet({title:'Copy text',wide:true,html:h`<p class="mb">The browser does not allow copying here. Select the text and copy it yourself.</p><textarea class="f aw-ein" readonly>${t}</textarea>`})});
/* Pasted answer: the whole evaluation, or at least a proposal with text */
function liesHand(t,sp){
 const b=KiPlan.json(t),q=b.find(x=>['fazit','erfolg','richtung','schritt','faktoren'].some(k=>Object.hasOwn(x.v,k)));let V,d;
 if(q){V=KiPlan.vorschlag(ob(q.v.vorschlag));d=lies(q.v,V,null);if(q.offen)V.hinweise.unshift('The answer was cut off at the end. Something may be missing.')}
 else{const a=KiPlan.ausText(t);V=a.vorschlaege[0];if(!V)throw Error('There is no evaluation in this answer. Copy the whole answer, with the block that starts with { and ends with }.');d=lies({fazit:a.text},V,null)}
 if(!d.fazit&&!d.schritt.titel&&!V.zeilen.length)throw Error('The evaluation in this answer is empty. Ask the AI to write it again in full.');
 hebAuf({sp,r:d,V:neueZieleAus(V),hand:true})}
function einlesen(nurGut){
 const f=$('#aw-ein'),z=$('#aw-ein-f');if(!f)return;if(!P.rw)return;
 try{liesHand(f.value,spW());f.value='';f.blur();A.kop=false;toast('Evaluation imported');later()}catch(e){if(!nurGut)z.textContent=e.message}}
act('aw.ein',()=>einlesen());inp('aw.ein',()=>{$('#aw-ein-f').textContent=''});
document.addEventListener('paste',e=>{const f=e.target;if(f?.id==='aw-ein'&&!f.value)setTimeout(()=>{if(f.value.length>200)einlesen(true)},0)});
chg('aw.zeig',e=>{A.zeig=e.value;later()});
act('aw.heute',b=>{const x=it(b.dataset.id);if(x)P.patch(x.id,{pd:today()},'Planned for today')});
act('aw.schritt',()=>{const z=jetzt(),s=z?.r.schritt;if(!s?.titel)return;const E=it('eingang'),ops=E?[]:[P.neu({id:'eingang',t:'Inbox',b:P.auffang(),n:'This is where quick notes collect. Move them into a goal when you have time.'})],o=P.neu({t:s.titel,p:'eingang',pd:today(),q:'ki',n:[s.warum,s.anfang&&'How to start: '+s.anfang].filter(Boolean).join('\n')},1);
 save([...ops,o,[z.key,{...rec(z.key),sa:o[0]}]],'Step for today created')});
act('aw.antwort',()=>{const z=jetzt();if(z)P.mod.ki.oeffne({von:'auswertung',text:`In the evaluation you asked:\n${z.r.fragen.map(t=>'- '+t).join('\n')}\n\nMy answer: `})});
act('aw.weg',async()=>{const z=jetzt();if(z&&await P.ask({title:'Delete evaluation',text:'What you applied from it stays in the plan.',ok:'Delete',bad:true})){A.zeig='';save([[z.key,null]],'Evaluation deleted')}});

/* ==================== Page ==================== */
const wann=z=>{const d=new Date(z.a);return isNaN(d)?'':`${fD(P.iso(d))}, ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const geld=x=>x<.01?'under 1\u00a0US\u00a0cent':x<1?`${fN(x*100,0)}\u00a0US\u00a0cent${Math.round(x*100)===1?'':'s'}`:'$'+fN(x,2).replace(/\.\d$/,'$&0');
const LAGE={'mehr als genug':'gutt',genug:'gutt',knapp:'warnt','zu wenig':'warnt','ändern':'warnt',beibehalten:'gutt'},marke=u=>u?h`<span class="mk ${LAGE[u]||''}">${WORT[u][0].toUpperCase()+WORT[u].slice(1)}</span>`:'';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(_){return'Source'}};
const absaetze=(t,k='')=>t.split(/\n+/).filter(Boolean).map(a=>h`<p${k?h` class="${k}"`:''}>${a}</p>`);
const STUFE=['Gather the current state','Think up search questions','Search the web','Evaluate and propose changes'];
function laufHtml(L){
 const zu=i=>i===2&&L.fragen.length?h`<ul class="aw-fg">${L.fragen.map(f=>h`<li class="${f.an?'an':''}">${f.t}${f.da?h` <small>${f.n?pl(f.n,'source','sources'):'nothing found'}</small>`:f.nein?h` <small>failed</small>`:''}</li>`)}</ul>`
  :i===1&&L.i>1&&L.raus?h`<small>${pl(L.raus,'question left out, it contained','questions left out, they contained')} details from your plan</small>`:i===2&&L.i===3&&!L.schon?h`<small>no questions that can be looked up</small>`:'';
 const jetztT=L.was||(L.i===3&&L.n?`${L.nach?'New proposal':'Answer'}: ${fN(L.n/1000)} thousand characters`:'');
 return h`<ol>${STUFE.map((t,i)=>!L.netz&&(i===1||i===2)?'':h`<li class="${i<L.i?'fertig':i===L.i?'jetzt':''}"><span>${t}</span>${zu(i)}${i===L.i&&jetztT?h`<small>${jetztT}</small>`:''}</li>`)}</ol>`}
function schrittHtml(z){
 const s=z.r.schritt,x=it(s.id),sa=it(z.rec.sa),off=x&&!P.done(x);if(!s.titel)return'';
 const knopf=off?h`${P.isLeaf(x)?x.pd===today()?h`<span class="mk gutt">Planned for today</span>`:h`<button type="button" class="b pri" data-act="aw.heute" data-id="${x.id}"${P.dis()}>Plan for today</button>`:''}<button type="button" class="b" data-ed="${x.id}">Open</button>`
  :x?h`<span class="mk gutt">Done</span>`:sa||z.ue?.has('s')?h`<span class="mk gutt">Created</span>`:s.id&&vorschlagZu(z).V.zeilen.some(l=>l.op?.id===s.id)?h`<p class="mut">Is a new step in the proposal below.</p>`:h`<button type="button" class="b pri" data-act="aw.schritt"${P.dis()}>Create for today</button>`;
 return h`<section class="tafel aw-ns"${x?h` style="${P.col(x)}"`:''}><h3>The next step</h3><p class="aw-gr">${s.titel}</p>${absaetze(s.warum)}${s.anfang?h`<p class="mut"><b>How to start:</b> ${s.anfang}</p>`:''}<div class="row mt">${knopf}</div></section>`}
function ergebnis(z){
 const r=z.r,x=vorschlagZu(z),l=alle();
 return h`<section class="aw-erg" aria-label="Result">
 <div class="aw-ek"><div><h3>${SP[z.s].name}</h3><small>${[wann(z),z.hand?'pasted by hand':z.m,z.k?geld(z.k):''].filter(Boolean).join(', ')}</small></div>${l.length>1?h`<label class="aw-fr"><span>Earlier evaluations</span><select class="f" data-chg="aw.zeig">${l.map(a=>h`<option value="${a.id}"${a.id===z.id?h` selected`:''}>${wann(a)}, ${SP[a.s].name}</option>`)}</select></label>`:''}</div>
 ${absaetze(r.fazit,'aw-fz')}${schrittHtml(z)}
 <div class="aw-zw">${r.erfolg.text?h`<section class="tafel"><h3>Is your progress enough? ${marke(r.erfolg.urteil)}</h3>${absaetze(r.erfolg.text)}${r.erfolg.belege.length?h`<ul>${r.erfolg.belege.map(t=>h`<li>${t}</li>`)}</ul>`:''}</section>`:''}
 ${r.richtung.text?h`<section class="tafel"><h3>Is the direction right? ${marke(r.richtung.urteil)}</h3>${absaetze(r.richtung.text)}${r.richtung.wege.map(w=>h`<p><b>${w.titel}.</b> ${w.text}</p>`)}</section>`:''}</div>
 <h3 class="aw-h">Proposed changes</h3>${x.V.zeilen.length?P.mod.ki.karte(x,{nach:(x,was)=>merkeWahl(z.id,x,was)}):h`<p class="mut">${z.ue?.size?'Everything from this has already been applied.':'The AI would not change anything in your plan right now.'}</p>`}
 ${r.rat.length?h`<h3 class="aw-h">Advice without a change</h3>${r.rat.map(v=>h`<article class="aw-v"><h4>${v.titel}</h4>${absaetze(v.text)}</article>`)}`:''}
 <h3 class="aw-h">What has changed outside</h3>${r.faktoren.length?h`${r.faktoren.map(f=>h`<article class="aw-v"><h4>${f.titel}</h4>${absaetze(f.text)}${f.folge?h`<p class="aw-gw">${f.folge}</p>`:''}<p class="aw-qu">${f.quelle?P.link(f.quelle,host(f.quelle)):h`<span class="mk warnt">No source</span>`}</p></article>`)}${z.hand?h`<p class="mut">These sources are named by the AI. The planner has not verified them.</p>`:''}`:h`<p class="mut">${z.f.length?'The search found nothing that changes your plan.':z.alt||z.hand?'The AI says nothing about this.':'No web search was done this time.'}</p>`}
 ${z.f.length||z.q.length?h`<details class="mt" data-auf="aw-q"${P.auf('aw-q')}><summary>${[z.f.length&&pl(z.f.length,'search question','search questions'),z.q.length&&pl(z.q.length,'page read','pages read')].filter(Boolean).join(', ')}</summary><div class="aw-q">${z.f.length?h`<ul>${z.f.map(f=>h`<li>${f.t}${f.nein?h` <small class="mut">failed</small>`:''}</li>`)}</ul>`:''}${z.q.length?h`<ul>${z.q.map(k=>h`<li>${P.link(k.url,k.titel||host(k.url))}</li>`)}</ul>`:''}</div></details>`:''}
 ${r.fragen.length?h`<h3 class="aw-h">What the AI would like to know</h3><ul>${r.fragen.map(t=>h`<li>${t}</li>`)}</ul><button type="button" class="b klein mt" data-act="aw.antwort">Answer in the chat</button>`:''}
 <p class="mut mt">The AI can be wrong. Check deadlines and rules at the source before you act on them. <button type="button" class="lnk" data-act="aw.weg"${P.dis()}>Delete this evaluation</button></p></section>`}
const wohin=()=>h`<details data-auf="aw-wo"${P.auf('aw-wo')}><summary>What goes where</summary><div class="aw-wo"><p>${direkt()?h`Sent to ${KI.stand().anb==='lokal'?'the model on your computer':KI.stand().anb==='abo'?'Anthropic, through the Claude Code installed on this computer':KI.ANB[KI.stand().anb].firma}:`:'The copied text contains'} goals, stages and steps with dates, hours and ratings, plus metrics, progress and workload. Notes and journal only if the box is checked.</p><p>Only general questions go to the web search, in separate requests without your plan. The planner drops questions with email addresses, long numbers, amounts of money or sentences from your plan. The questions that were asked are listed below the result.</p><p>${!direkt()?'':KI.stand().anb==='lokal'?'This costs nothing. ':KI.stand().anb==='abo'?'Every evaluation counts towards the plan limits of your subscription. ':'Every evaluation costs money at your provider, and the search is added to that. '}The result is in your plan and goes into the sync with it.</p></div></details>`;
const ORTE=[['Claude','https://claude.ai/new'],['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/app']];
const handHtml=()=>h`<section class="aw-ohne"><ol class="ki-hd"><li class="${A.kop?'da':''}"><b>${A.kop?'Text copied':'Copy text'}</b><p>Task, plan and instructions in one piece.</p><div class="row"><button type="button" class="b${A.kop?' klein':' pri'}" data-act="aw.kop">${A.kop?'Copy again':'Copy text'}</button><button type="button" class="lnk" data-act="aw.sehen">See what the AI gets</button></div></li>
 <li><b>Paste it into your AI</b><p>Open a new chat, paste the text and send it. Turn on web search and thorough thinking there if they are available.</p><div class="row">${ORTE.map(([t,u])=>h`<a class="b klein" href="${u}" target="_blank" rel="noopener noreferrer">Open ${t}</a>`)}</div></li>
 <li><label for="aw-ein"><b>Paste the whole answer here</b></label><textarea class="f" id="aw-ein" rows="3" maxlength="300000" data-inp="aw.ein" placeholder="Paste answer"${P.dis()}></textarea><p class="bad" role="alert" id="aw-ein-f"></p><button type="button" class="b klein" data-act="aw.ein"${P.dis()}>Import</button></li></ol>
 ${KI.stand().bereit?h`<p class="mut">You have connected an AI. <button type="button" class="lnk" data-act="aw.hand" data-w="0">Evaluate directly again</button></p>`:h`<p class="mut">${KI.ANB.abo?'With your Claude subscription through Claude Code or a key of your own':'With a key of your own'} this takes one tap, and the planner searches the web itself. <button type="button" class="lnk" data-v="ki-verbindung">Connect an AI</button></p>`}</section>`;
const startHtml=()=>h`<div class="row aw-st"><button type="button" class="b pri" data-act="aw.los"${P.dis()}>Evaluate now</button>${on('ki-web')&&KiPlan.kannSuchen()?h`<label class="chk"><input type="checkbox" data-chg="aw.web"${opt('auswertung.suche')?h` checked`:''}${P.dis()}>Search the web for anything new</label>`:''}<button type="button" class="aw-ko" id="aw-ko" data-act="aw.sehen">See what the AI gets</button></div>
 ${on('ki-web')&&opt('auswertung.suche')&&!KiPlan.kannSuchen()?h`<p class="mut mb">Web search is not possible here with ${modellName()}. Developments from outside will then be missing.</p>`:''}${on('ki-hand')&&KI.stand().anb!=='abo'?h`<p class="mut">At no extra cost through your subscription: <button type="button" class="lnk" data-act="aw.hand" data-w="1">Copy text and paste the answer</button></p>`:''}`;
const fehlerHtml=f=>h`<div class="aw-fe" role="alert"><p class="bad">${f.t}</p><div class="row">${['schluessel','guthaben','grenze','modell'].includes(f.a)?h`<button type="button" class="b klein" data-v="ki-verbindung">Open Connection</button>`:''}${A.netz?h`<p class="mut">The results of the web search are still there. The next try uses them.</p>`:''}</div></div>`;
P.view({id:'auswertung',fn:'auswertung',gr:'ki',name:'Evaluation',html(){
 const sp=A.lauf?.sp||spW(),L=A.lauf,z=jetzt(),leer=!P.items().length,w=String(rec('o/cl')?.w||'');
 if(leer&&!z)return h`${P.mod.ki.leiste('auswertung')}<p class="mb">Here the AI evaluates your whole plan. It is still empty. Describe a goal to the AI, and it turns it into stages and steps.</p><button type="button" class="b pri" data-v="ki">Create a goal with the AI</button>`;
 return h`${P.mod.ki.leiste('auswertung')}
 <div class="aw-sp" role="group" aria-label="Focus">${Object.entries(SP).map(([k,s])=>h`<button type="button" class="aw-k" data-act="aw.sp" data-w="${k}" aria-pressed="${k===sp}"${L?h` disabled`:''}><b>${s.name}</b><span>${s.frage}</span></button>`)}</div>
 ${A.fehler&&!L?fehlerHtml(A.fehler):''}<p class="vh" role="status" id="aw-sagt"></p>
 ${L?h`<section class="tafel aw-lf" aria-label="Evaluation running"><div id="aw-lauf">${laufHtml(L)}</div><div class="row"><button type="button" class="b klein" data-act="aw.ab">Cancel</button><span class="mut"><span id="aw-zeit">${dauer(L)}</span> minutes. You can work elsewhere in the meantime, but keep the planner open.</span></div></section>`
 :direkt()?startHtml():on('ki-hand')?handHtml():h`<section class="tafel aw-ohne"><p>The planner needs a connection to an AI for the evaluation.</p><button type="button" class="b pri mt" data-v="ki-verbindung">Connect an AI</button></section>`}
 ${L?'':h`<div class="aw-dt"><details data-auf="aw-mehr"${P.auf('aw-mehr')}><summary>What the AI should know</summary><div class="aw-mehr"><label class="chk"><input type="checkbox" data-chg="aw.n"${S.awN!==false?h` checked`:''}>Send notes too</label><label class="chk"><input type="checkbox" data-chg="aw.t"${S.awT?h` checked`:''}>Send journal, mood and reviews too</label>
 <form data-sub="aw.w"><label class="fe wide"><span>What else matters</span><textarea class="f" name="w" maxlength="3000" placeholder="What has changed, what is coming up, what worries you?">${w}</textarea></label><button type="submit" class="b klein mt"${P.dis()}>Save</button></form></div></details>${wohin()}</div>`}
 ${z&&!L?ergebnis(z):!L?h`<p class="mut mt">The next step, an assessment of your progress and direction, news from outside with sources, and changes that you apply one by one will appear here.</p>`:''}`},
 after(el){
  /* A fresh evaluation comes into view if nobody is typing */
  if(A.hin){A.hin=false;const e=$('.aw-erg',el),a=document.activeElement;if(e&&!a?.matches('input:not([type=checkbox]),textarea')&&!$('dialog[open]')){const o=$('#oben');scrollTo(0,e.getBoundingClientRect().top+scrollY-(getComputedStyle(o).position==='sticky'?o.offsetHeight:0))}}
  /* Size and price need the whole text. They follow later, so that the page is there at once. */
  clearTimeout(A.kz);A.kz=setTimeout(()=>{const e=$('#aw-ko');if(!e)return;const n=P.memo('aw-n'+[spW(),S.awN,S.awT],()=>nachricht(spW()).length+KiPlan.system('auswertung').length),s=KI.schaetze({zeichen:n,aus:{low:4e3,medium:7e3,high:12e3,xhigh:2e4,max:3e4}[KI.stand().stufe]||7e3}),t=s.ein<1e4?fN(s.ein/1000,1):fN(s.ein/1000,0);
   e.textContent=`${t}k tokens${s.kosten?', about '+geld(s.kosten*(mitNetz()?1.4:1)):''}`;e.title='See what the AI gets'},60)}});
P.cmd({fn:'auswertung',name:'AI: evaluate the whole plan',run:()=>P.go('auswertung')});
P.mod.auswertung={SP,A,alle,lies,liesHand,ausAlt,vorschlagZu,nachricht,fragenText,handText,form,starte};
}
