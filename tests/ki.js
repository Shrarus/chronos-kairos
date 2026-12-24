/* Prüft js/ki.js gegen den simulierten Anbieter: node tests/ki.js [einheit,anbieter,wechsel,fehler,strom,konto,liste] */
const T=require('./lib'),S=require('./ki-server'),{ok}=T;
const ALLE=['claude','openai','gemini','openrouter','lokal'],NETZ=ALLE.slice(0,4),J=JSON.stringify;
const W=[{name:'suche',text:'Durchsucht den Plan',form:{type:'object',properties:{q:{type:'string',maxLength:80},n:{type:'integer',minimum:1,maximum:50},art:{type:'string',enum:['ziel','schritt']}},required:['q']}},
 {name:'lesen',text:'Liest einen Eintrag',form:{type:'object',properties:{id:{type:'string'},tiefe:{type:['integer','null']},felder:{type:'array',items:{type:'object',properties:{feld:{type:'string'},wert:{type:'string'}},required:['feld']},maxItems:9}},required:['id']}}];
const FORM={name:'aufgaben',schema:{type:'object',properties:{titel:{type:'string'},notiz:{type:'string'},tage:{type:'array',items:{type:'integer',minimum:1}}},required:['titel']}};
const Q=[{titel:'Erste Seite',url:'https://beispiel.de/eins'},{titel:'Zweite Seite',url:'https://beispiel.de/zwei'}];
const REST=T.D.plan?{plan:'leer'}:{};
/* Seite öffnen. In der Seite: frage(angaben) → {r} oder {e}, dazu texte, staende. Lange Wartezeiten werden verkürzt und mitgeschrieben. */
async function auf(anb,o={}){S.zurueck();const t=await T.auf({...REST,netz:S.netz,lager:S.lager(anb,{alle:true,...o.lager}),...o});
 await t.p.evaluate(({W,FORM})=>{const s=setTimeout;window.warten=[];window.still=0;
  window.setTimeout=(f,ms,...a)=>{if(ms>=25e3)ms=still||ms;else if(ms>=700){warten.push(ms);ms=5}return s(f,ms,...a)};
  window.frage=async(o={})=>{const texte=[],staende=[],a={W,FORM};
   for(const k of['werkzeuge','form'])if(o[k]===true)o[k]=k==='form'?a.FORM:a.W;
   try{const r=await KI.frag({system:'Du hilfst beim Planen.',onText:x=>texte.push(x),onStand:(x,i)=>staende.push(x+(i?':'+i:'')),...o,...(o.nach?{signal:AbortSignal.timeout?((c)=>{s(()=>c.abort(),o.nach);return c.signal})(new AbortController()):null}:{})});return{r,texte,staende}}
   catch(e){return{e:{art:e.art,text:e.message,teil:e.teil,bis:e.text,name:e.name},texte,staende}}}},{W,FORM});
 t.frage=o=>t.p.evaluate(o=>frage(o),typeof o==='string'?{verlauf:[{rolle:'du',text:o}]}:o);
 t.waehle=o=>t.p.evaluate(o=>KI.waehle(o),o);
 t.sauber=n=>ok(n+': Anfragen halten die Regeln ein',!S.fehler.length,S.fehler);
 return t}
const ohneKey=(n,x)=>{const t=typeof x==='string'?x:J(x)||'';return ok(n+': kein Schlüssel',!Object.values(S.SCHLUESSEL).some(k=>k&&(t.includes(k)||t.includes(k.slice(0,14)))),t.slice(0,300))};
const wachsend=l=>l.every((x,i)=>!i||x.startsWith(l[i-1]));

T.teile({
async einheit(){
 const t=await auf('claude'),e=await t.p.evaluate(()=>{
  const{sse,schema,ohneNull,deute}=KI.intern,lauf=l=>{const r=[],p=sse((a,d)=>r.push([a,d]));l.forEach(x=>p.gib(x));p.ende();return r},gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b),aus={};
  const S=': hallo\r\nevent: eins\r\ndata: {"a":1}\r\n\r\ndata: x\ndata:  y\n\n: ping\n\nid: 5\nretry: 9\ndata\n\nevent: leer\n\rdata: ä😀\r\rdata: [DONE]\n\ndata: rest',soll=[['eins','{"a":1}'],['message','x\n y'],['message',''],['message','ä😀'],['message','[DONE]'],['message','rest']];
  aus.ganz=lauf([S]);aus.soll=gleich(aus.ganz,soll);
  aus.jeder=true;for(let i=0;i<=S.length;i++)for(const j of[i,i+1,i+4])if(!gleich(lauf([S.slice(0,i),S.slice(i,j),S.slice(j)]),soll))aus.jeder=i+'/'+j;
  aus.einzeln=gleich(lauf([...S].flatMap(c=>c.split(''))),soll);
  /* Bytes: auch mitten in einem Zeichen getrennt */
  const B=new TextEncoder().encode(S);aus.bytes=true;for(let n=1;n<9;n++){const d=new TextDecoder(),l=[];for(let i=0;i<B.length;i+=n)l.push(d.decode(B.slice(i,i+n),{stream:true}));l.push(d.decode());if(!gleich(lauf(l),soll))aus.bytes=n}
  const F={type:'object',title:'T',properties:{a:{type:'string',minLength:2,maxLength:9,pattern:'^x',default:'x'},b:{type:'integer',minimum:1,description:'Zahl'},c:{type:'string',enum:['x','y']},d:{type:'array',items:{type:'object',properties:{e:{type:'number'}}},minItems:1}},required:['a']};
  aus.nackt=schema(F);aus.pflicht=schema(F,true);aus.frei=schema({type:'object',properties:{x:{type:'object',additionalProperties:true}}});
  aus.ohne=ohneNull({a:'x',b:null,c:null,d:[{e:null}]},F);aus.bleibt=ohneNull({a:null},{type:'object',properties:{a:{type:['string','null']}}});
  aus.fremd=deute('openai',400,{error:{message:'Bad thing at https://x.example/?k=1 with sk-proj-abcdefghijklmnop <b>and</b> '+'wort '.repeat(80)}}).message;
  aus.kaputt=['','{}','null','[]','"x"','{"error":null}','{"error":"text"}','[{"error":{"code":429}}]'].map(x=>{let o;try{o=JSON.parse(x)}catch(_){}return ['claude','openai','gemini','openrouter','lokal'].every(a=>[0,400,401,402,403,404,413,418,429,500,529].every(s=>{const e=deute(a,s,o);return e.art&&e.message.length>20&&!/undefined|null|NaN|\[object/.test(e.message)}))}).every(Boolean);
  return aus});
 ok('SSE: Ereignisse',e.soll,e.ganz);ok('SSE: an jeder Stelle getrennt',e.jeder===true,e.jeder);ok('SSE: Zeichen für Zeichen',e.einzeln);ok('SSE: Bytes in Stücken von 1 bis 8',e.bytes===true,e.bytes);
 ok('Schema: nichts, was der strenge Modus ablehnt',!/minLength|minimum|pattern"|default|title|minItems/.test(J(e.nackt)),e.nackt);
 ok('Schema: Grenzen stehen in der Beschreibung',/2 bis 9 Zeichen/.test(e.nackt.properties.a.description)&&/^Zahl \(mindestens 1\)$/.test(e.nackt.properties.b.description),e.nackt);
 ok('Schema: Pflicht und null für OpenAI',J(e.pflicht.required)==='["a","b","c","d"]'&&J(e.pflicht.properties.c.enum)==='["x","y",null]'&&J(e.pflicht.properties.a.type)==='"string"'&&e.pflicht.properties.d.items.additionalProperties===false,e.pflicht);
 ok('Schema: freie Felder bleiben unverändert',e.frei.properties.x.additionalProperties===true,e.frei);
 ok('null fällt wieder weg',J(e.ohne)==='{"a":"x","d":[{}]}'&&J(e.bleibt)==='{"a":null}',[e.ohne,e.bleibt]);
 ok('Fremde Meldung wird gekürzt und gereinigt',e.fremd.length<230&&!/https|sk-proj|<b>/.test(e.fremd),e.fremd);ok('Jede Fehlerantwort ergibt einen deutschen Satz',e.kaputt)},

async anbieter(){
 const t=await auf('claude');
 for(const a of ALLE){
  S.zurueck();await t.waehle({anb:a,modell:a==='lokal'?'qwen:8b':''});const v=[];
  /* einfach */
  S.antworte([{text:'Größe „ä“ 😀\n\n- Punkt',nutzung:{ein:1000,aus:200,lesen:600}}]);v.push({rolle:'du',text:'Hallo, wie groß?'});
  let x=await t.frage({verlauf:v,werkzeuge:true});if(!ok(a+': einfache Antwort',x.r?.text==='Größe „ä“ 😀\n\n- Punkt'&&x.r.ende==='fertig'&&!x.r.rufe.length&&x.r.grund==='',x)){t.sauber(a);continue}
  ok(a+': Text wächst',x.texte.length>1&&wachsend(x.texte)&&x.texte.at(-1)===x.r.text,x.texte);ok(a+': Stand',x.staende[0]==='denkt'&&x.staende.at(-1)==='schreibt',x.staende);
  ok(a+': Verbrauch',x.r.nutzung.ein===1000&&x.r.nutzung.aus===200&&x.r.nutzung.cacheLesen===600&&typeof x.r.nutzung.kosten==='number',x.r.nutzung);
  ok(a+': System, Stufe und Werkzeuge kommen an',S.fragen[0].system.startsWith('Du hilfst beim Planen.')&&J(S.fragen[0].werkzeuge)==='["suche","lesen"]'&&(a==='lokal'||S.fragen[0].stufe==='medium')&&S.fragen[0].letzte==='Hallo, wie groß?',S.fragen[0]);v.push(x.r.eintrag);
  /* Werkzeuge, zwei Aufrufe */
  S.antworte([{text:'Ich sehe nach.',rufe:[{name:'suche',ein:{q:'Größe'}},{name:'lesen',ein:{id:'a1',tiefe:null,felder:[{feld:'t'}]}}]},{text:'Zwei gefunden.'}]);v.push({rolle:'du',text:'Suche und lies'});
  x=await t.frage({verlauf:v,werkzeuge:true});const r=x.r?.rufe||[];
  ok(a+': zwei Aufrufe',x.r?.ende==='werkzeug'&&r.length===2&&J(r.map(z=>[z.name,z.ein]))==='[["suche",{"q":"Größe"}],["lesen",{"id":"a1","tiefe":null,"felder":[{"feld":"t"}]}]]'&&r[0].id&&r[0].id!==r[1].id,x);
  ok(a+': Stand nennt das Werkzeug',x.staende.includes('werkzeug:suche')&&x.staende.includes('werkzeug:lesen'),x.staende);v.push(x.r?.eintrag);
  /* Antworten absichtlich in anderer Reihenfolge */
  v.push({rolle:'werkzeug',antworten:r.map(z=>({id:z.id,name:z.name,text:'Ergebnis '+z.name,fehler:z.name==='lesen'})).reverse()});x=await t.frage({verlauf:v,werkzeuge:true});
  const w=S.fragen.at(-1)?.verlauf.at(-1);ok(a+': Ergebnisse passen zu den Aufrufen',x.r?.text==='Zwei gefunden.'&&w?.antworten?.length===2&&/Ergebnis suche$/.test(w.antworten[0].text)&&/Ergebnis lesen$/.test(w.antworten[1].text),[x,w]);v.push(x.r?.eintrag);
  /* Suche im Netz */
  const netz=!['gemini','lokal'].includes(a);ok(a+': stand().suche',await t.p.evaluate(()=>KI.stand().suche)===netz);
  S.antworte([netz?{suche:['Wetter Berlin','Regen'],quellen:Q,text:'Laut Seite.'}:{text:'Ohne Netz.'}]);v.push({rolle:'du',text:'Und das Wetter?'});const vor=S.fragen.length;x=await t.frage({verlauf:v,werkzeuge:true,suche:4});
  if(!netz){ok(a+': Suche wird vor dem Senden abgelehnt',x.e?.art==='modell'&&/keine Websuche/.test(x.e.text)&&S.fragen.length===vor,x);x=await t.frage({verlauf:v,werkzeuge:true,suche:0});ok(a+': ohne Suche geht es',x.r?.text==='Ohne Netz.'&&!x.r.quellen.length,x)}
  else{ok(a+': Quellen',J(x.r?.quellen.map(q=>q.url))===J(Q.map(q=>q.url))&&(a==='openai'||x.r.quellen[0].titel==='Erste Seite'),x);ok(a+': Suche verlangt',S.fragen.at(-1).suche>0);
   if(a!=='openrouter')ok(a+': Suchanfragen',J(x.r?.suchen)==='["Wetter Berlin","Regen"]'&&x.staende.some(s=>s.startsWith('sucht:Wetter')),x)}v.push(x.r?.eintrag);
  /* Form */
  S.antworte([{form:{titel:'Test',tage:[1,2]}}]);v.push({rolle:'du',text:'Als Form'});x=await t.frage({verlauf:v,form:true});ok(a+': Form',J(x.r?.daten)==='{"titel":"Test","tage":[1,2]}'&&x.r.text===J(x.r.daten),x);v.push(x.r?.eintrag);
  S.antworte([{text:'Das ist kein JSON'},{text:'```json\n{"titel":"Zwei"}\n```'}]);v.push({rolle:'du',text:'Noch einmal'});x=await t.frage({verlauf:v,form:true});ok(a+': falsche Form wird einmal wiederholt',x.r?.daten?.titel==='Zwei',x);
  S.antworte([{text:'Kein JSON'},{text:'Wieder keins'}]);x=await t.frage({verlauf:v,form:true});ok(a+': zweimal falsche Form ist ein Fehler',x.e?.art==='anfrage'&&/verlangte Form/.test(x.e.text),x);
  /* Ablehnung und Länge */
  S.antworte([{text:'Halb',ende:'abgelehnt'},{text:'Ein langer Text',ende:'laenge',rufe:[{name:'suche',ein:'{"q":"ab'}]}]);x=await t.frage({verlauf:v});ok(a+': Ablehnung',x.r?.ende==='abgelehnt'&&x.r.text===''&&x.r.grund.length>10&&x.r.eintrag.roh===null,x);
  S.dazu([{text:'Neues Thema.'}]);S.fragen.length=0;const ab=x.r?.eintrag;x=await t.frage({verlauf:v,werkzeuge:true});ok(a+': Länge',x.r?.ende==='laenge'&&x.r.text==='Ein langer Text'&&!x.r.rufe.length&&/zu lang/.test(x.r.grund),x);
  x=await t.frage({verlauf:[...v,ab,{rolle:'du',text:'Etwas anderes'}]});ok(a+': abgelehnte Frage bleibt draußen',x.r?.text==='Neues Thema.'&&!J(S.fragen.at(-1).verlauf).includes('Noch einmal')&&J(S.fragen.at(-1).verlauf).includes('Als Form')&&S.fragen.at(-1).letzte==='Etwas anderes',[x,S.fragen.at(-1)?.verlauf]);
  /* Kaputtes JSON im Aufruf */
  if(a!=='gemini'){S.antworte([{rufe:[{name:'suche',ein:'{"q":"abc'},{name:'lesen',ein:{id:'x'}}]},{text:'Gut.'}]);x=await t.frage({verlauf:v,werkzeuge:true});const z=x.r?.rufe||[];ok(a+': kaputtes JSON',z[0]?.ein===null&&/kein gültiges JSON/.test(z[0].fehler)&&z[1]?.ein.id==='x',x);
   x=await t.frage({verlauf:[...v,x.r?.eintrag,{rolle:'werkzeug',antworten:z.map(q=>({id:q.id,name:q.name,text:q.fehler||'da',fehler:!!q.fehler}))}],werkzeuge:true});ok(a+': danach geht es weiter',x.r?.text==='Gut.',x)}
  /* Abgebrochene Aufrufe ohne Antwort, eigene Grenze, Stufe */
  S.antworte([{rufe:[{name:'suche',ein:{q:'x'}}]},{text:'Weiter.'}]);x=await t.frage({verlauf:v,werkzeuge:true});x=await t.frage({verlauf:[...v,x.r?.eintrag,{rolle:'du',text:'Doch nicht'}],werkzeuge:true,max:500,stufe:'low'});
  ok(a+': offener Aufruf wird geschlossen',x.r?.text==='Weiter.'&&S.fragen.at(-1).letzte==='Doch nicht'&&/Nicht ausgeführt/.test(J(S.fragen.at(-1).verlauf)),[x,S.fragen.at(-1)?.verlauf]);ok(a+': Stufe je Frage',a==='lokal'||S.fragen.at(-1).stufe==='low');
  /* Alles, was die Seite sieht, ist frei vom Schlüssel */
  ohneKey(a,[v,x]);t.sauber(a);ok(a+': alles abgefragt',!S.offen())}
 /* Nur Claude: Pause, Ersatzmodell, Gedanken nach einer Änderung */
 S.zurueck();await t.waehle({anb:'claude'});S.antworte([{text:'Teil eins.',suche:['a'],ende:'pause'},{text:'Teil zwei.',suche:['b'],quellen:Q}]);let x=await t.frage({verlauf:[{rolle:'du',text:'x'}],suche:5});
 ok('claude: Pause wird fortgesetzt',x.r?.text==='Teil eins.\n\nTeil zwei.'&&x.r.quellen.length===2&&x.r.nutzung.ein===240&&S.fragen.length===2&&wachsend(x.texte),x);
 S.antworte([{text:'Weiter.'}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'},x.r?.eintrag,{rolle:'du',text:'y'}],suche:5});ok('claude: nach der Pause',x.r?.text==='Weiter.'&&S.fragen.at(-1).leib.messages.filter(m=>m.role==='assistant').length===2,x);
 S.antworte([{text:'Ersatz.',vertreten:'claude-opus-4-8'},{text:'Gut.'}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'}]});ok('claude: anderes Modell springt ein',x.r?.vertreten==='claude-opus-4-8'&&Math.abs(x.r.nutzung.kosten-(100*4+10*20+120*5+40*25)/1e6)<1e-9,x);
 x=await t.frage({verlauf:[{rolle:'du',text:'x'},x.r?.eintrag,{rolle:'du',text:'y'}]});ok('claude: danach geht es weiter',x.r?.text==='Gut.',x);
 /* Suche bei selbst eingetragenen Modellen: Der Anbieter entscheidet. OpenRouter sucht für fremde Modelle fest mit Exa. */
 x=await t.p.evaluate(()=>[['claude','claude-neu-9'],['openai','gpt-neu'],['gemini','gemini-neu'],['openrouter','google/gemini-neu'],['lokal','neu:1b']].map(([anb,modell])=>{KI.waehle({anb,modell});const s=KI.stand().suche;KI.waehle({modell:''});return s}));ok('stand().suche bei eigenen Modellen',J(x)==='[true,true,false,true,false]',x);
 for(const[m,e]of[['google/gemini-helium','exa'],['beispiel/klein-1','exa'],['anthropic/claude-sonnet-5.6',undefined]]){await t.waehle({anb:'openrouter',modell:m});S.antworte([{text:'Gefunden.',quellen:Q}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'}],suche:2});const w=S.fragen.at(-1).leib.tools[0].parameters;ok('openrouter: Suche mit '+m,x.r?.quellen.length===2&&w.engine===e&&w.max_uses===2,[x,w])}
 ok('openrouter: Zahl der Suchen ist begrenzt',S.fragen.at(-1).leib.max_tool_calls===2,S.fragen.at(-1).leib);S.antworte([{text:'Ohne.'}]);await t.frage({verlauf:[{rolle:'du',text:'x'}],werkzeuge:true});ok('openrouter: ohne Suche keine Grenze',!('max_tool_calls'in S.fragen.at(-1).leib));
 /* Nach einem Vorschlag kommt sofort die nächste Nachricht: Mistral und manche lokale Modelle verlangen dazwischen eine Antwort des Modells */
 for(const[anb,modell]of[['openrouter','mistralai/mistral-5-flash'],['lokal','qwen:8b'],['openrouter','anthropic/claude-sonnet-5.6'],['claude','']]){await t.waehle({anb,modell});S.antworte([{text:'Hier.',rufe:[{name:'suche',ein:{q:'x'}},{name:'lesen',ein:{id:'y'}}]},{text:'Weiter.'}]);
  const v=[{rolle:'du',text:'x'}];x=await t.frage({verlauf:v,werkzeuge:true});const l=x.r?.rufe||[];v.push(x.r?.eintrag,{rolle:'werkzeug',antworten:l.map(r=>({id:r.id,name:r.name,text:'da'}))},{rolle:'du',text:'Kürzer bitte'});x=await t.frage({verlauf:v,werkzeuge:true});
  const n=S.fragen.at(-1).leib.messages,vor=n.at(-2),streng=anb==='lokal'||/^mistral/.test(modell);ok((modell||anb)+': nach dem Vorschlag weiter',x.r?.text==='Weiter.'&&(!streng||vor.role==='assistant'&&vor.content.length>5&&!vor.tool_calls),[x,n]);
  if(modell.startsWith('mistralai/'))ok('Mistral: Kennungen aus neun Zeichen, Paare passen',n.filter(m=>m.tool_call_id).length===2&&J(n.flatMap(m=>(m.tool_calls||[]).map(r=>r.id)))===J(n.filter(m=>m.tool_call_id).map(m=>m.tool_call_id))&&n.every(m=>!m.tool_call_id||/^[A-Za-z0-9]{9}$/.test(m.tool_call_id)),n)}
 t.sauber('Reihenfolge');await t.waehle({anb:'lokal',modell:''});
 await t.waehle({anb:'openrouter',modell:''});await t.waehle({anb:'claude'});
 /* Schema zu groß: ohne strengen Modus noch einmal, der Rest bleibt, und das merkt sich die Sitzung */
 S.fragen.length=0;S.antworte([{fehler:'komplex'},{text:'Geht.'},{text:'Auch.'}]);const g=[{rolle:'du',text:'x'}],zu=()=>S.fragen.map(f=>[f.leib.tools.some(t=>t.strict),f.stufe]);x=await t.frage({verlauf:g,werkzeuge:true});await t.frage({verlauf:g,werkzeuge:true});ok('claude: zu großes Schema',x.r?.text==='Geht.'&&J(zu())==='[[true,"medium"],[false,"medium"],[false,"medium"]]',zu());
 S.ruhe(t);t.sauber('claude')},

async wechsel(){
 /* Ein Gespräch mit Werkzeugen, bei dem jede Antwort von einem anderen Anbieter kommt. Danach dasselbe Gespräch noch einmal bei jedem. */
 const t=await auf('claude'),v=[];
 for(const a of[...ALLE,...ALLE.slice().reverse()]){
  await t.waehle({anb:a});S.antworte([{text:'Von '+a,rufe:[{name:'suche',ein:{q:a}},{name:'lesen',ein:{id:a}}],ohneId:v.length>9},{text:'Fertig '+a}]);
  v.push({rolle:'du',text:'Frage an '+a});let x=await t.frage({verlauf:v,werkzeuge:true});if(!ok('Wechsel zu '+a,x.r?.rufe.length===2,x))return t.sauber(a);v.push(x.r.eintrag);
  v.push({rolle:'werkzeug',antworten:x.r.rufe.map(r=>({id:r.id,name:r.name,text:'erg '+r.name}))});x=await t.frage({verlauf:v,werkzeuge:true});if(!ok('Wechsel, zweite Runde '+a,x.r?.text==='Fertig '+a,x))return t.sauber(a);v.push(x.r.eintrag);
  const f=S.fragen.at(-1);ok(a+': der ganze Verlauf ist da',f.verlauf.length===v.length-1&&f.verlauf.filter(e=>e.rolle==='ki').every((e,i)=>/^(Von|Fertig) /.test(e.text)),f.verlauf)}
 t.sauber('Wechsel');
 for(const a of ALLE){await t.waehle({anb:a});S.antworte([{text:'Ende'}]);const x=await t.frage({verlauf:[...v,{rolle:'du',text:'Schluss'}],werkzeuge:true});ok(a+': liest das gemischte Gespräch',x.r?.text==='Ende',x)}
 /* Ohne Werkzeuge: Aufrufe werden zu Text */
 for(const a of ALLE){await t.waehle({anb:a});S.antworte([{text:'Ende'}]);const x=await t.frage({verlauf:[...v,{rolle:'du',text:'Schluss'}]});ok(a+': Gespräch ohne Werkzeuge',x.r?.text==='Ende'&&/Ergebnis von suche: erg suche/.test(J(S.fragen.at(-1).verlauf)),x)}
 /* Gleicher Anbieter: Rohfassung bleibt, bei geändertem System, Werkzeug, Modell oder Verlauf nicht */
 for(const a of NETZ){await t.waehle({anb:a,modell:''});const g=[{rolle:'du',text:'Eins'}];S.antworte([{text:'A',rufe:[{name:'suche',ein:{q:'x'}}]}]);const x=await t.frage({verlauf:g,werkzeuge:true});g.push(x.r.eintrag,{rolle:'werkzeug',antworten:[{id:x.r.rufe[0].id,name:'suche',text:'da'}]});
  const roh=()=>/"signature"|"encrypted_content"|gsig|orsig/.test(J(S.fragen.at(-1).leib));
  const f=async(o,vl=g)=>{S.antworte([{text:'B'}]);const y=await t.frage({verlauf:vl,werkzeuge:true,...o});ok(a+': Antwort',y.r?.text==='B',y);return roh()};
  ok(a+': Gedanken gehen mit',await f({}));ok(a+': anderes System, keine alten Gedanken',!await f({system:'Neu'}));ok(a+': andere Werkzeuge',!await f({werkzeuge:W.slice(0,1)}));
  ok(a+': geänderter Verlauf',!await f({},[{rolle:'du',text:'Zwei'},...g.slice(1)]));await t.waehle({modell:S.MODELLE[a][a==='openai'?0:1]});ok(a+': anderes Modell',!await f({}))}
 t.sauber('Rohfassung')},

async fehler(){
 const t=await auf('claude'),frei=()=>t.p.evaluate(()=>{warten.length=0});let alleTexte='';
 const ART={anfrage:'anfrage',schluessel:'schluessel',guthaben:'guthaben',limit:'guthaben',rechte:'schluessel',land:'schluessel',modell:'modell',gross:'anfrage',lang:'anfrage',viel:'viel',ueberlastet:'ueberlastet',defekt:'ueberlastet',suche:'anfrage',frist:'modell',wache:'anfrage',daten:'modell',wege:'modell',komplex:'anfrage',cors:'schluessel',tag:'viel',bezahlt:'guthaben',werkzeug:'modell',organisation:'schluessel'};
 for(const a of ALLE){await t.waehle({anb:a,modell:a==='lokal'?'qwen:8b':''});
  for(const f of S.FEHLER[a]){const nochmal=['viel','ueberlastet','defekt'].includes(f),zwei=['anfrage','wege','komplex'].includes(f);S.fragen.length=0;await frei();
   const art=a==='gemini'&&f==='land'?'guthaben':ART[f];S.antworte(Array(3).fill({fehler:f}));const x=await t.frage('Hallo');alleTexte+=J(x);
   ok(`${a}, ${f}: Art`,x.e?.art===art,x);ok(`${a}, ${f}: Satz auf Deutsch`,/^[A-ZÄÖÜ„]/.test(x.e?.text||'')&&/[.)“]$/.test(x.e?.text||'')&&x.e.text.length<330,x.e?.text);
   ok(`${a}, ${f}: Zahl der Versuche`,S.fragen.length===(nochmal?3:zwei?2:1),S.fragen.length)}
  /* Nach zwei Fehlern klappt es, die Wartezeit aus der Kopfzeile gilt */
  S.antworte([{fehler:429,warten:7},{fehler:500},{text:'Doch noch'}]);await frei();let x=await t.frage('Hallo');const w=await t.p.evaluate(()=>warten);ok(a+': dritter Versuch gelingt',x.r?.text==='Doch noch'&&w[0]===7000&&w[1]>=2400&&w[1]<=3600,[x,w]);ok(a+': Hinweis beim Warten',x.staende.some(s=>/neuer Versuch/.test(s)),x.staende);
  S.fragen.length=0;S.antworte([{fehler:429,warten:300}]);x=await t.frage('Hallo');ok(a+': lange Wartezeit wird nicht abgewartet',x.e?.art==='viel'&&/5 Minuten/.test(x.e.text)&&S.fragen.length===1,x);
  /* Fehler mitten im Text: nie wiederholen, Text bleibt */
  S.fragen.length=0;S.antworte([{text:'Der Anfang steht schon da.',fehler:'ueberlastet'}]);x=await t.frage('Hallo');ok(a+': Fehler mitten im Strom',x.e?.art==='ueberlastet'&&x.e.bis?.startsWith('Der Anfang')&&x.e.teil.text===x.e.bis&&x.e.teil.nutzung?.aus>0&&S.fragen.length===1,x);
  S.fragen.length=0;S.antworte([{text:'Der Anfang steht schon da.',ende:'abriss'}]);x=await t.frage('Hallo');ok(a+': Strom endet zu früh',x.e?.art==='netz'&&/abgerissen/.test(x.e.text)&&x.e.bis.startsWith('Der Anf')&&S.fragen.length===1,x);
  /* Netz weg */
  S.fragen.length=0;S.antworte(Array(3).fill({fehler:'netz'}));x=await t.frage('Hallo');ok(a+': nicht erreichbar',x.e?.art==='netz'&&(a==='lokal'?/OLLAMA_ORIGINS/:/Werbeblocker/).test(x.e.text)&&S.fragen.length===(a==='lokal'?1:3),x);alleTexte+=J(x);
  /* Unlesbares */
  for(const leib of['','data: kein json\n\n','<html>Anmeldung im WLAN</html>','data: []\n\ndata: 5\n\ndata: {"type":"x"}\n\n','data: {"choices":5,"candidates":"x","type":"content_block_delta"}\n\n']){S.antworte([{leib}]);x=await t.frage('Hallo');ok(a+': unlesbare Antwort',['netz','anfrage'].includes(x.e?.art),[leib,x])}
  S.antworte([{http:200,typ:'text/html',leib:'<html>Anmeldung</html>'}]);x=await t.frage('Hallo');ok(a+': fremde Seite statt Antwort',x.e?.art==='netz',x);S.dazu([]);S.antworte([]);
  t.log.splice(0,t.log.length,...t.log.filter(l=>!/TypeError/.test(l)))}
 /* Offline und Abbruch */
 await t.waehle({anb:'claude'});await t.c.setOffline(true);S.fragen.length=0;S.antworte([{fehler:'netz'}]);let x=await t.frage('Hallo');ok('offline: klare Meldung, kein Warten',x.e?.art==='netz'&&/offline/.test(x.e.text),x);await t.c.setOffline(false);S.antworte([]);
 S.antworte([{text:'spät',warte:1500}]);let a0=Date.now();x=await t.frage({verlauf:[{rolle:'du',text:'x'}],nach:150});ok('Abbruch vor der Antwort',x.e?.art==='abbruch'&&Date.now()-a0<1200,x);
 S.antworte([]);x=await t.p.evaluate(()=>{const c=new AbortController();c.abort();return KI.frag({verlauf:[{rolle:'du',text:'x'}],signal:c.signal}).catch(e=>e.art)});ok('Schon abgebrochen: keine Anfrage',x==='abbruch');
 S.antworte([{fehler:429,warten:15}]);x=await t.p.evaluate(async()=>{const c=new AbortController(),s=window.setTimeout;window.setTimeout=(f,ms)=>ms===15000?(queueMicrotask(()=>c.abort()),1):s(f,ms);const r=await KI.frag({verlauf:[{rolle:'du',text:'x'}],signal:c.signal}).catch(e=>e.art);window.setTimeout=s;return r});ok('Abbruch in der Wartezeit',x==='abbruch',x);
 /* Falsche Aufrufe */
 for(const v of[[],[{rolle:'du',text:'  '}],null,[{rolle:'du',text:'a'},{rolle:'ki',text:'b'}]]){x=await t.frage({verlauf:v});ok('Ohne Frage keine Anfrage',x.e?.art==='anfrage'&&/fehlt eine Frage/.test(x.e.text),x)}
 ohneKey('Fehlermeldungen',alleTexte);ohneKey('Konsole',t.log);ohneKey('Adressen',t.fremd);S.ruhe(t);t.sauber('Fehler')},

async strom(){
 S.zurueck();await S.start();const t=await auf('lokal'),{p}=t;
 S.antworte([{text:'Größe „ä“ 😀 und noch ein paar Wörter mit ß, damit es lang wird.',rufe:[{name:'suche',ein:{q:'ü€😀'}}]}]);let x=await t.frage({verlauf:[{rolle:'du',text:'x'}],werkzeuge:true});
 ok('In Stücken: Text und Aufruf',x.r?.text.startsWith('Größe „ä“ 😀 und')&&x.r.rufe[0]?.ein.q==='ü€😀'&&x.r.nutzung.ein===120&&x.r.nutzung.kosten===0,x);ok('In Stücken: Text wächst',x.texte.length>4&&wachsend(x.texte)&&!x.texte.some(s=>s.includes('\ufffd')),x.texte);
 S.antworte([{text:'Nur die Antwort.',think:true}]);x=await t.frage('x');ok('Gedanken in <think> fallen weg',x.r?.text==='Nur die Antwort.'&&x.texte.every(s=>!/think|überlegt/i.test(s)),x);
 S.antworte([{text:'<b>kein Gedanke</b>'}]);x=await t.frage('x');ok('Spitze Klammern bleiben',x.r?.text==='<b>kein Gedanke</b>',x);
 /* Langsam: kommt nach und nach, Abbruch schließt die Verbindung */
 S.antworte([{text:'Wort '.repeat(60),langsam:15}]);const vor=S.abgebrochen;x=await t.frage({verlauf:[{rolle:'du',text:'x'}],nach:900});ok('Abbruch mitten im Text',x.e?.art==='abbruch'&&x.e.bis?.startsWith('Wort ')&&x.e.bis.length<290&&x.e.teil.nutzung.geschaetzt,x);
 await p.waitForTimeout(200);ok('Der Server merkt den Abbruch',S.abgebrochen===vor+1,S.abgebrochen);
 S.antworte([{text:'Hier reißt die Leitung mitten im Satz ab.',ende:'abriss'}]);x=await t.frage('x');ok('Verbindung reißt ab',x.e?.art==='netz'&&/abgerissen/.test(x.e.text)&&x.e.bis?.startsWith('Hier reißt'),x);
 await p.evaluate(()=>{still=400});S.antworte([{text:'Und dann kommt nichts mehr.',ende:'still'}]);x=await t.frage('x');ok('Stille wird beendet',x.e?.art==='netz'&&/10 Minuten lang nichts/.test(x.e.text)&&x.e.bis?.startsWith('Und dann'),x);
 S.antworte([{text:'Langsam, aber stetig. '.repeat(6),langsam:9}]);x=await t.frage('x');ok('Langsame Antwort gilt nicht als Stille',x.r?.text.startsWith('Langsam'),x);await p.evaluate(()=>{still=0});
 /* Zwei Fragen zugleich stören sich nicht */
 S.antworte([f=>({text:'Zu '+f.letzte,langsam:1}),f=>({text:'Zu '+f.letzte,langsam:1})]);const z=await p.evaluate(()=>Promise.all(['eins','zwei'].map(text=>KI.frag({verlauf:[{rolle:'du',text}]}).then(r=>r.text))));ok('Zwei Fragen zugleich',J(z)==='["Zu eins","Zu zwei"]',z);
 await S.halt();S.antworte([{fehler:'netz'}]);x=await t.frage('x');ok('Server aus',x.e?.art==='netz'&&/antwortet nichts/.test(x.e.text)&&x.e.text.includes('OLLAMA_ORIGINS='+new URL(t.url).origin+')'),x);
 /* Als Datei geöffnet: keine eigene Herkunft */
 const d=await t.c.newPage();await d.goto('file://'+require('path').join(T.WURZEL,'index.html'));await d.waitForTimeout(500);const da=await d.evaluate(()=>typeof KI);if(ok('Als Datei geöffnet: KI ist da',da==='object',da)){S.antworte([{fehler:'netz'}]);const m=await d.evaluate(()=>{KI.waehle({anb:'lokal',modell:'qwen:8b'});return KI.frag({verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.message)});ok('Als Datei geöffnet: Hinweis zu Ollama',/OLLAMA_ORIGINS=\*, das lässt aber jede Webseite zu\)/.test(m)&&!/null|file:/.test(m),m)}await d.close();
S.ruhe(t);t.sauber('Strom')},

async konto(){
 const t=await T.auf({...REST,netz:S.netz}),{p,c}=t;S.zurueck();const K=S.SCHLUESSEL,lese=()=>p.evaluate(()=>[localStorage.getItem('kairos2-ki')||'',sessionStorage.getItem('kairos2-ki')||'']);
 let s=await p.evaluate(()=>KI.stand());ok('Anfang',!s.bereit&&s.anb==='claude'&&s.modell==='claude-opus-5-6'&&s.stufe==='medium'&&!Object.values(s.hat).some(Boolean)&&s.verbrauch.kosten===0,s);
 ok('Ohne Schlüssel keine Anfrage',/fehlt der Schlüssel/.test(await p.evaluate(()=>KI.frag({verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.art+e.message))));
 ok('Erkennen',J(await p.evaluate(K=>[...Object.values(K),'  sk-ant-x  ','github_pat_1',null].map(k=>KI.erkenne(k)),K))==='["claude","openai","gemini","openrouter","","claude","",""]');
 const schlecht=await p.evaluate(()=>['','   ','sk-ant-a\nsk-ant-b','sk-ant-ä0000000','sk-ant','sk-or-test-0000router',undefined,'x'.repeat(2000)].map(k=>{try{KI.schluessel('claude',k);return'angenommen'}catch(e){return e.art+(e.gehoert||'')}}));
 ok('Schlechte Schlüssel',J(schlecht)===J(['schluessel','schluessel','schluessel','schluessel','schluessel','schluesselopenrouter','schluessel','schluessel']),schlecht);ok('Nichts davon gespeichert',!/sk-/.test(J(await lese())));
 await p.evaluate(K=>{window.n=0;window.weg=KI.melde(()=>n++);KI.schluessel('claude','  '+K.claude+'\n')},K);s=await p.evaluate(()=>[KI.stand(),n]);ok('Gemerkt, ohne Leerraum',s[0].bereit&&s[0].merken&&s[0].ende.claude==='aude'&&s[1]===1&&JSON.parse((await lese())[0]).schluessel.claude===K.claude,s);ohneKey('stand()',s);
 await p.evaluate(K=>KI.schluessel('openai',K.openai,{merken:false}),K);let l=await lese();ok('Nicht gemerkt: nur in dieser Sitzung',!l[0].includes(K.openai)&&l[1].includes(K.openai)&&await p.evaluate(()=>{KI.waehle({anb:'openai'});const s=KI.stand();return s.bereit&&!s.merken}),l);
 await p.reload();await p.waitForTimeout(500);ok('Nach dem Neuladen noch da',await p.evaluate(()=>KI.stand().hat.openai&&KI.stand().hat.claude&&KI.stand().anb==='openai'));
 /* Zweiter Reiter */
 const p2=await c.newPage();await p2.goto(t.url+'#heute');await p2.waitForTimeout(500);s=await p2.evaluate(()=>{window.m=0;KI.melde(()=>m++);return KI.stand().hat});ok('Zweiter Reiter: gemerkt ja, Sitzung nein',s.claude&&!s.openai,s);
 await p.evaluate(()=>KI.waehle({anb:'claude',stufe:'high'}));await p2.waitForTimeout(150);ok('Zweiter Reiter merkt die Änderung',await p2.evaluate(()=>m>0&&KI.stand().stufe==='high'));
 await p.evaluate(()=>KI.weg('claude'));await p2.waitForTimeout(150);ok('Schlüssel entfernt, überall',await p2.evaluate(()=>!KI.stand().hat.claude)&&!(await lese())[0].includes(K.claude));await p2.close();
 /* Angaben */
 const w=await p.evaluate(()=>{const f=o=>{try{KI.waehle(o);return'ok'}catch(e){return e.message}};return[f({anb:'x'}),f({modell:'a b'}),f({modell:'<img>'}),f({stufe:'riesig'}),f({grenze:'abc'}),f({grenze:-1}),f({adresse:'http://192.168.0.4:11434'}),f({adresse:'https://localhost'}),f({adresse:'http://localhost.boese.de'}),f({adresse:'http://a:b@localhost'}),f({adresse:'localhost:1234'}),KI.stand().adresse,f({adresse:'http://127.0.0.1:8080/api/'}),KI.stand().adresse,f({grenze:'2,5'}),KI.stand().grenze,f({anb:'claude',modell:'claude-neu-9'}),KI.stand().modell,f({modell:''}),KI.stand().modell,f({stufe:'max'}),KI.stand().stufe,f({stufe:''}),KI.stand().stufe]});
 ok('Falsche Angaben werden erklärt',w.slice(0,10).every(x=>x!=='ok'&&x.length>20),w);ok('Richtige Angaben',J(w.slice(10))===J(['ok','http://localhost:1234/v1','ok','http://127.0.0.1:8080/api','ok',2.5,'ok','claude-neu-9','ok','claude-opus-5-6','ok','max','ok','medium']),w.slice(10));
 /* Verbrauch und Grenze */
 await p.evaluate(K=>{KI.schluessel('claude',K.claude);KI.waehle({grenze:1})},K);S.antworte([{text:'a',nutzung:{ein:100000,aus:20000}},{text:'b',nutzung:{ein:100000,aus:1000}}]);const frag=()=>p.evaluate(()=>KI.frag({verlauf:[{rolle:'du',text:'x'}]}).then(r=>r.nutzung.kosten,e=>e.art+' '+e.message));
 let k=await frag();s=await p.evaluate(()=>KI.stand().verbrauch);ok('Kosten',Math.abs(k-.8)<1e-9&&s.rufe===1&&s.ein===100000&&s.aus===20000&&Math.abs(s.kosten-.8)<1e-9,[k,s]);await frag();
 k=await frag();ok('Monatsgrenze hält an',/^grenze Dein Limit von 1,00/.test(k)&&S.fragen.length===2,k);await p.evaluate(()=>KI.waehle({grenze:.0001}));k=await frag();ok('Ein winziges Limit bleibt ein Limit',/^grenze Dein Limit von 0,0001/.test(k)&&S.fragen.length===2,k);await p.evaluate(()=>KI.waehle({anb:'claude',grenze:1.5}));
 k=await p.evaluate(()=>KI.frag({system:'x '.repeat(3e5),verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.art+' '+e.message));ok('Eine zu große Frage hält vorher an',/^grenze Diese Frage würde/.test(k)&&S.fragen.length===2,k);
 await p.evaluate(()=>KI.waehle({grenze:0}));S.antworte([{text:'c',nutzung:{ein:10,aus:10}}]);k=await frag();ok('Ohne Grenze geht es weiter',typeof k==='number',k);
 S.antworte([{fehler:401}]);await frag();ok('Fehler kosten nichts',(await p.evaluate(()=>KI.stand().verbrauch.rufe))===3);
 s=await p.evaluate(()=>{const o={};for(let j=2024;j<2027;j++)for(let m=1;m<13;m++)o[j+'-'+String(m).padStart(2,'0')]={rufe:1,ein:1,aus:1,kosten:1};localStorage.setItem('kairos2-ki-nutzung',JSON.stringify(o));return Object.keys(KI.verlaufVerbrauch()).length});ok('Höchstens 13 Monate',s===13,s);
 s=await p.evaluate(()=>{for(const x of['{kaputt','[]','5','{"2026-12":7,"x":{}}'])for(const y of['kairos2-ki','kairos2-ki-nutzung']){localStorage.setItem(y,x);KI.stand();KI.schaetze({zeichen:5})}localStorage.setItem('kairos2-ki','{"anb":"__proto__","modell":{"claude":5},"grenze":"x","adresse":"http://boese.de","schluessel":{"claude":"a b","toString":"sk-ant-123456"}}');return KI.stand()});ok('Kaputte Ablage schadet nicht',s.anb==='claude'&&!s.hat.claude&&s.grenze===0&&s.adresse==='http://localhost:11434/v1',s);
 s=await p.evaluate(()=>[KI.schaetze({zeichen:26000,aus:1000}),KI.schaetze(),KI.PREISE_VOM]);ok('Schätzung',s[0].ein===10000&&Math.abs(s[0].kosten-.06)<1e-9&&s[1].kosten>0&&/^\d{4}-\d\d-\d\d$/.test(s[2]),s);
 /* Weitergabe an ein zweites Gerät */
 s=await p.evaluate(K=>{KI.vergiss();KI.schluessel('claude',K.claude);KI.schluessel('gemini',K.gemini,{merken:false});KI.waehle({anb:'gemini',modell:'gemini-4-neon',stufe:'high',grenze:7});const o=JSON.parse(JSON.stringify(KI.exportiere()));KI.vergiss();const leer=KI.stand();KI.importiere(o);const da=KI.stand();let f='';try{KI.importiere('x')}catch(e){f=e.message}KI.importiere({anb:'boese',schluessel:{claude:'sk-or-falsch-123456'},adresse:'http://boese.de'});return{o,leer,da,f,danach:KI.stand(),alt:KI.exportiere().schluessel.claude}},K);
 ok('Export und Import',s.o.schluessel.claude===K.claude&&s.o.schluessel.gemini===K.gemini&&!s.leer.hat.claude&&s.da.bereit&&s.da.anb==='gemini'&&s.da.modell==='gemini-4-neon'&&s.da.stufe==='high'&&s.da.grenze===7&&/nicht lesbar/.test(s.f)&&s.danach.anb==='gemini'&&s.alt===K.claude,s);
 /* Alles entfernen */
 await p.evaluate(()=>{localStorage.setItem('kairos2-ki-nutzung','{"2026-12":{"rufe":1,"kosten":1}}');Store.forget()});ok('Store.forget() löscht alles zur KI',await p.evaluate(()=>!Object.keys({...localStorage,...sessionStorage}).some(k=>k.startsWith('kairos2-ki'))&&!KI.stand().hat.claude));
 /* Der Knopf zum Entfernen aller Daten */
 await p.evaluate(K=>{KI.schluessel('claude',K.claude);KI.schluessel('openai',K.openai,{merken:false});localStorage.setItem('kairos2-ki-nutzung','{"2026-12":{"rufe":1,"kosten":1}}');const b=document.querySelector('#c-out');b.click();window.vorher=1;b.click()},K);await p.waitForFunction(()=>!window.vorher&&typeof KI!=='undefined');
 l=await p.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]));ohneKey('Nach dem Entfernen aller Daten',l);ok('Nach dem Entfernen aller Daten bleibt nichts zur KI',!l.includes('kairos2-ki'),l.slice(0,600));
 ok('Preise sind plausibel',await p.evaluate(()=>Object.values(KI.ANB).every(a=>a.modelle.every(m=>m.ein>0&&m.aus>m.ein&&(m.lesen===null||m.lesen<m.ein)&&m.stufen.every(s=>[...Object.keys(KI.STUFEN),'max'].includes(s))&&m.text.endsWith('.')))));
 ohneKey('Adressen',t.fremd);S.ruhe(t);ok('Anfragen halten die Regeln ein',!S.fehler.length,S.fehler)},

async liste(){
 const t=await auf('claude'),{p}=t,pr=a=>p.evaluate(a=>KI.pruefe(a).catch(e=>({art:e.art,text:e.message})),a);
 for(const a of ALLE){const r=await pr(a);ok(a+': Liste',r.ok&&r.modelle.length>1&&!r.modelle.some(m=>/embed|image/.test(m))&&r.modelle[0]===(a==='lokal'?'llama:70b':await p.evaluate(a=>KI.ANB[a].modelle[0].id,a)),r)}
 ok('Prüfen kostet nichts',(await p.evaluate(()=>KI.stand().verbrauch.rufe))===0&&!S.fragen.length);
 /* Ein selbst gewähltes Modell von OpenRouter bekommt seinen Preis aus der Liste */
 ok('Preis aus der Liste',Math.abs(await p.evaluate(()=>{KI.waehle({anb:'openrouter',modell:'beispiel/klein-1'});return KI.schaetze({zeichen:3200,aus:1000}).kosten})-.003)<1e-9);
 ok('Unbekannter Preis',await p.evaluate(()=>{KI.waehle({anb:'openai',modell:'gpt-neu'});return KI.schaetze({zeichen:3200}).kosten===null}));
 S.antworte([{liste:true,fehler:'rechte'}]);let r=await pr('openai');ok('Eingeschränkter Schlüssel bei OpenAI gilt trotzdem',r.ok&&r.unvollstaendig&&r.modelle.includes('gpt-6.2-sol'),r);
 S.antworte([{liste:true,modelle:[]}]);r=await pr('lokal');ok('lokal: kein Modell geladen',r.art==='modell',r);S.antworte([{liste:true,fehler:'netz'}]);r=await pr('lokal');ok('lokal: Server aus',r.art==='netz',r);
 S.antworte([{liste:true,modelle:['neu:1b']}]);await p.evaluate(()=>KI.waehle({anb:'lokal'}));r=await pr('lokal');ok('lokal: erstes Modell wird gewählt',await p.evaluate(()=>KI.stand().modell==='neu:1b'&&KI.stand().bereit),r);
 await p.evaluate(()=>{for(const[a,k]of[['claude','sk-ant-falsch-000000'],['openai','sk-proj-falsch-00000'],['gemini','AIzaFalsch00000000'],['openrouter','sk-or-falsch-000000']])KI.schluessel(a,k)});
 for(const a of NETZ){r=await pr(a);ok(a+': falscher Schlüssel',r.art==='schluessel'&&!/falsch-0|AIzaF/.test(r.text),r)}S.ruhe(t);t.sauber('Liste')}
});
