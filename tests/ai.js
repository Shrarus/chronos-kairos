/* Checks js/ai.js against the simulated provider: node tests/ai.js [einheit,anbieter,wechsel,fehler,strom,konto,liste] */
const T=require('./lib'),S=require('./ai-server'),{ok}=T;
const ALLE=['claude','openai','gemini','openrouter','lokal'],NETZ=ALLE.slice(0,4),J=JSON.stringify;
const W=[{name:'suche',text:'Searches the plan',form:{type:'object',properties:{q:{type:'string',maxLength:80},n:{type:'integer',minimum:1,maximum:50},art:{type:'string',enum:['ziel','schritt']}},required:['q']}},
 {name:'lesen',text:'Reads an entry',form:{type:'object',properties:{id:{type:'string'},tiefe:{type:['integer','null']},felder:{type:'array',items:{type:'object',properties:{feld:{type:'string'},wert:{type:'string'}},required:['feld']},maxItems:9}},required:['id']}}];
const FORM={name:'aufgaben',schema:{type:'object',properties:{titel:{type:'string'},notiz:{type:'string'},tage:{type:'array',items:{type:'integer',minimum:1}}},required:['titel']}};
const Q=[{titel:'First page',url:'https://beispiel.de/eins'},{titel:'Second page',url:'https://beispiel.de/zwei'}];
const REST=T.D.plan?{plan:'leer'}:{};
/* Open the page. In the page: frage(options) → {r} or {e}, plus texte, staende. Long waiting times are shortened and written down. */
async function auf(anb,o={}){S.zurueck();const t=await T.auf({...REST,netz:S.netz,lager:S.lager(anb,{alle:true,...o.lager}),...o});
 await t.p.evaluate(({W,FORM})=>{const s=setTimeout;window.warten=[];window.still=0;
  window.setTimeout=(f,ms,...a)=>{if(ms>=25e3)ms=still||ms;else if(ms>=700){warten.push(ms);ms=5}return s(f,ms,...a)};
  window.frage=async(o={})=>{const texte=[],staende=[],a={W,FORM};
   for(const k of['werkzeuge','form'])if(o[k]===true)o[k]=k==='form'?a.FORM:a.W;
   try{const r=await KI.frag({system:'You help with planning.',onText:x=>texte.push(x),onStand:(x,i)=>staende.push(x+(i?':'+i:'')),...o,...(o.nach?{signal:AbortSignal.timeout?((c)=>{s(()=>c.abort(),o.nach);return c.signal})(new AbortController()):null}:{})});return{r,texte,staende}}
   catch(e){return{e:{art:e.art,text:e.message,teil:e.teil,bis:e.text,name:e.name},texte,staende}}}},{W,FORM});
 t.frage=o=>t.p.evaluate(o=>frage(o),typeof o==='string'?{verlauf:[{rolle:'du',text:o}]}:o);
 t.waehle=o=>t.p.evaluate(o=>KI.waehle(o),o);
 t.sauber=n=>ok(n+': requests follow the rules',!S.fehler.length,S.fehler);
 return t}
const ohneKey=(n,x)=>{const t=typeof x==='string'?x:J(x)||'';return ok(n+': no key',!Object.values(S.SCHLUESSEL).some(k=>k&&(t.includes(k)||t.includes(k.slice(0,14)))),t.slice(0,300))};
const wachsend=l=>l.every((x,i)=>!i||x.startsWith(l[i-1]));

T.teile({
async einheit(){
 const t=await auf('claude'),e=await t.p.evaluate(()=>{
  const{sse,schema,ohneNull,deute}=KI.intern,lauf=l=>{const r=[],p=sse((a,d)=>r.push([a,d]));l.forEach(x=>p.gib(x));p.ende();return r},gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b),aus={};
  const S=': hallo\r\nevent: eins\r\ndata: {"a":1}\r\n\r\ndata: x\ndata:  y\n\n: ping\n\nid: 5\nretry: 9\ndata\n\nevent: leer\n\rdata: ä😀\r\rdata: [DONE]\n\ndata: rest',soll=[['eins','{"a":1}'],['message','x\n y'],['message',''],['message','ä😀'],['message','[DONE]'],['message','rest']];
  aus.ganz=lauf([S]);aus.soll=gleich(aus.ganz,soll);
  aus.jeder=true;for(let i=0;i<=S.length;i++)for(const j of[i,i+1,i+4])if(!gleich(lauf([S.slice(0,i),S.slice(i,j),S.slice(j)]),soll))aus.jeder=i+'/'+j;
  aus.einzeln=gleich(lauf([...S].flatMap(c=>c.split(''))),soll);
  /* Bytes: split even in the middle of a character */
  const B=new TextEncoder().encode(S);aus.bytes=true;for(let n=1;n<9;n++){const d=new TextDecoder(),l=[];for(let i=0;i<B.length;i+=n)l.push(d.decode(B.slice(i,i+n),{stream:true}));l.push(d.decode());if(!gleich(lauf(l),soll))aus.bytes=n}
  const F={type:'object',title:'T',properties:{a:{type:'string',minLength:2,maxLength:9,pattern:'^x',default:'x'},b:{type:'integer',minimum:1,description:'Number'},c:{type:'string',enum:['x','y']},d:{type:'array',items:{type:'object',properties:{e:{type:'number'}}},minItems:1}},required:['a']};
  aus.nackt=schema(F);aus.pflicht=schema(F,true);aus.frei=schema({type:'object',properties:{x:{type:'object',additionalProperties:true}}});
  aus.ohne=ohneNull({a:'x',b:null,c:null,d:[{e:null}]},F);aus.bleibt=ohneNull({a:null},{type:'object',properties:{a:{type:['string','null']}}});
  aus.fremd=deute('openai',400,{error:{message:'Bad thing at https://x.example/?k=1 with sk-proj-abcdefghijklmnop <b>and</b> '+'wort '.repeat(80)}}).message;
  aus.kaputt=['','{}','null','[]','"x"','{"error":null}','{"error":"text"}','[{"error":{"code":429}}]'].map(x=>{let o;try{o=JSON.parse(x)}catch(_){}return ['claude','openai','gemini','openrouter','lokal'].every(a=>[0,400,401,402,403,404,413,418,429,500,529].every(s=>{const e=deute(a,s,o);return e.art&&e.message.length>20&&!/undefined|null|NaN|\[object/.test(e.message)}))}).every(Boolean);
  return aus});
 ok('SSE: events',e.soll,e.ganz);ok('SSE: split at every position',e.jeder===true,e.jeder);ok('SSE: character by character',e.einzeln);ok('SSE: bytes in pieces of 1 to 8',e.bytes===true,e.bytes);
 ok('Schema: nothing that strict mode rejects',!/minLength|minimum|pattern"|default|title|minItems/.test(J(e.nackt)),e.nackt);
 ok('Schema: limits are in the description',/2 to 9 characters/.test(e.nackt.properties.a.description)&&/^Number \(at least 1\)$/.test(e.nackt.properties.b.description),e.nackt);
 ok('Schema: required and null for OpenAI',J(e.pflicht.required)==='["a","b","c","d"]'&&J(e.pflicht.properties.c.enum)==='["x","y",null]'&&J(e.pflicht.properties.a.type)==='"string"'&&e.pflicht.properties.d.items.additionalProperties===false,e.pflicht);
 ok('Schema: free fields stay unchanged',e.frei.properties.x.additionalProperties===true,e.frei);
 ok('null is dropped again',J(e.ohne)==='{"a":"x","d":[{}]}'&&J(e.bleibt)==='{"a":null}',[e.ohne,e.bleibt]);
 ok('A message from outside is shortened and cleaned',e.fremd.length<230&&!/https|sk-proj|<b>/.test(e.fremd),e.fremd);ok('Every error response gives an English sentence',e.kaputt)},

async anbieter(){
 const t=await auf('claude');
 for(const a of ALLE){
  S.zurueck();await t.waehle({anb:a,modell:a==='lokal'?'qwen:8b':''});const v=[];
  /* simple */
  S.antworte([{text:'Size “ä” 😀\n\n- Point',nutzung:{ein:1000,aus:200,lesen:600}}]);v.push({rolle:'du',text:'Hello, how big?'});
  let x=await t.frage({verlauf:v,werkzeuge:true});if(!ok(a+': simple answer',x.r?.text==='Size “ä” 😀\n\n- Point'&&x.r.ende==='fertig'&&!x.r.rufe.length&&x.r.grund==='',x)){t.sauber(a);continue}
  ok(a+': text grows',x.texte.length>1&&wachsend(x.texte)&&x.texte.at(-1)===x.r.text,x.texte);ok(a+': state',x.staende[0]==='denkt'&&x.staende.at(-1)==='schreibt',x.staende);
  ok(a+': usage',x.r.nutzung.ein===1000&&x.r.nutzung.aus===200&&x.r.nutzung.cacheLesen===600&&typeof x.r.nutzung.kosten==='number',x.r.nutzung);
  ok(a+': system, level and tools arrive',S.fragen[0].system.startsWith('You help with planning.')&&J(S.fragen[0].werkzeuge)==='["suche","lesen"]'&&(a==='lokal'||S.fragen[0].stufe==='medium')&&S.fragen[0].letzte==='Hello, how big?',S.fragen[0]);v.push(x.r.eintrag);
  /* Tools, two calls */
  S.antworte([{text:'I will look it up.',rufe:[{name:'suche',ein:{q:'café'}},{name:'lesen',ein:{id:'a1',tiefe:null,felder:[{feld:'t'}]}}]},{text:'Found two.'}]);v.push({rolle:'du',text:'Search and read'});
  x=await t.frage({verlauf:v,werkzeuge:true});const r=x.r?.rufe||[];
  ok(a+': two calls',x.r?.ende==='werkzeug'&&r.length===2&&J(r.map(z=>[z.name,z.ein]))==='[["suche",{"q":"café"}],["lesen",{"id":"a1","tiefe":null,"felder":[{"feld":"t"}]}]]'&&r[0].id&&r[0].id!==r[1].id,x);
  ok(a+': the state names the tool',x.staende.includes('werkzeug:suche')&&x.staende.includes('werkzeug:lesen'),x.staende);v.push(x.r?.eintrag);
  /* Answers in a different order on purpose */
  v.push({rolle:'werkzeug',antworten:r.map(z=>({id:z.id,name:z.name,text:'Result '+z.name,fehler:z.name==='lesen'})).reverse()});x=await t.frage({verlauf:v,werkzeuge:true});
  const w=S.fragen.at(-1)?.verlauf.at(-1);ok(a+': results match the calls',x.r?.text==='Found two.'&&w?.antworten?.length===2&&/Result suche$/.test(w.antworten[0].text)&&/Result lesen$/.test(w.antworten[1].text),[x,w]);v.push(x.r?.eintrag);
  /* Web search */
  const netz=!['gemini','lokal'].includes(a);ok(a+': stand().suche',await t.p.evaluate(()=>KI.stand().suche)===netz);
  S.antworte([netz?{suche:['Weather Berlin','Rain'],quellen:Q,text:'According to the page.'}:{text:'Without the web.'}]);v.push({rolle:'du',text:'And the weather?'});const vor=S.fragen.length;x=await t.frage({verlauf:v,werkzeuge:true,suche:4});
  if(!netz){ok(a+': search is refused before sending',x.e?.art==='modell'&&/Web search is not possible/.test(x.e.text)&&S.fragen.length===vor,x);x=await t.frage({verlauf:v,werkzeuge:true,suche:0});ok(a+': it works without a search',x.r?.text==='Without the web.'&&!x.r.quellen.length,x)}
  else{ok(a+': sources',J(x.r?.quellen.map(q=>q.url))===J(Q.map(q=>q.url))&&(a==='openai'||x.r.quellen[0].titel==='First page'),x);ok(a+': search requested',S.fragen.at(-1).suche>0);
   if(a!=='openrouter')ok(a+': search queries',J(x.r?.suchen)==='["Weather Berlin","Rain"]'&&x.staende.some(s=>s.startsWith('sucht:Weather')),x)}v.push(x.r?.eintrag);
  /* Form */
  S.antworte([{form:{titel:'Test',tage:[1,2]}}]);v.push({rolle:'du',text:'As a form'});x=await t.frage({verlauf:v,form:true});ok(a+': form',J(x.r?.daten)==='{"titel":"Test","tage":[1,2]}'&&x.r.text===J(x.r.daten),x);v.push(x.r?.eintrag);
  S.antworte([{text:'This is not JSON'},{text:'```json\n{"titel":"Two"}\n```'}]);v.push({rolle:'du',text:'Once more'});x=await t.frage({verlauf:v,form:true});ok(a+': a wrong form is repeated once',x.r?.daten?.titel==='Two',x);
  S.antworte([{text:'Not JSON'},{text:'Not this time either'}]);x=await t.frage({verlauf:v,form:true});ok(a+': a wrong form twice is an error',x.e?.art==='anfrage'&&/required form/.test(x.e.text),x);
  /* Refusal and length */
  S.antworte([{text:'Half',ende:'abgelehnt'},{text:'A long text',ende:'laenge',rufe:[{name:'suche',ein:'{"q":"ab'}]}]);x=await t.frage({verlauf:v});ok(a+': refusal',x.r?.ende==='abgelehnt'&&x.r.text===''&&x.r.grund.length>10&&x.r.eintrag.roh===null,x);
  S.dazu([{text:'New topic.'}]);S.fragen.length=0;const ab=x.r?.eintrag;x=await t.frage({verlauf:v,werkzeuge:true});ok(a+': length',x.r?.ende==='laenge'&&x.r.text==='A long text'&&!x.r.rufe.length&&/too long/.test(x.r.grund),x);
  x=await t.frage({verlauf:[...v,ab,{rolle:'du',text:'Something else'}]});ok(a+': a refused question stays out',x.r?.text==='New topic.'&&!J(S.fragen.at(-1).verlauf).includes('Once more')&&J(S.fragen.at(-1).verlauf).includes('As a form')&&S.fragen.at(-1).letzte==='Something else',[x,S.fragen.at(-1)?.verlauf]);
  /* Broken JSON in the call */
  if(a!=='gemini'){S.antworte([{rufe:[{name:'suche',ein:'{"q":"abc'},{name:'lesen',ein:{id:'x'}}]},{text:'Good.'}]);x=await t.frage({verlauf:v,werkzeuge:true});const z=x.r?.rufe||[];ok(a+': broken JSON',z[0]?.ein===null&&/not valid JSON/.test(z[0].fehler)&&z[1]?.ein.id==='x',x);
   x=await t.frage({verlauf:[...v,x.r?.eintrag,{rolle:'werkzeug',antworten:z.map(q=>({id:q.id,name:q.name,text:q.fehler||'da',fehler:!!q.fehler}))}],werkzeuge:true});ok(a+': it continues afterwards',x.r?.text==='Good.',x)}
  /* Canceled calls without an answer, own limit, level */
  S.antworte([{rufe:[{name:'suche',ein:{q:'x'}}]},{text:'Go on.'}]);x=await t.frage({verlauf:v,werkzeuge:true});x=await t.frage({verlauf:[...v,x.r?.eintrag,{rolle:'du',text:'Never mind'}],werkzeuge:true,max:500,stufe:'low'});
  ok(a+': an open call is closed',x.r?.text==='Go on.'&&S.fragen.at(-1).letzte==='Never mind'&&/Not executed/.test(J(S.fragen.at(-1).verlauf)),[x,S.fragen.at(-1)?.verlauf]);ok(a+': level per question',a==='lokal'||S.fragen.at(-1).stufe==='low');
  /* Everything the page sees is free of the key */
  ohneKey(a,[v,x]);t.sauber(a);ok(a+': everything requested',!S.offen())}
 /* Only Claude: pause, fallback model, thoughts after a change */
 S.zurueck();await t.waehle({anb:'claude'});S.antworte([{text:'Part one.',suche:['a'],ende:'pause'},{text:'Part two.',suche:['b'],quellen:Q}]);let x=await t.frage({verlauf:[{rolle:'du',text:'x'}],suche:5});
 ok('claude: a pause is continued',x.r?.text==='Part one.\n\nPart two.'&&x.r.quellen.length===2&&x.r.nutzung.ein===240&&S.fragen.length===2&&wachsend(x.texte),x);
 S.antworte([{text:'Go on.'}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'},x.r?.eintrag,{rolle:'du',text:'y'}],suche:5});ok('claude: after the pause',x.r?.text==='Go on.'&&S.fragen.at(-1).leib.messages.filter(m=>m.role==='assistant').length===2,x);
 S.antworte([{text:'Fallback.',vertreten:'claude-opus-4-8'},{text:'Good.'}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'}]});ok('claude: another model steps in',x.r?.vertreten==='claude-opus-4-8'&&Math.abs(x.r.nutzung.kosten-(100*4+10*20+120*5+40*25)/1e6)<1e-9,x);
 x=await t.frage({verlauf:[{rolle:'du',text:'x'},x.r?.eintrag,{rolle:'du',text:'y'}]});ok('claude: it continues afterwards',x.r?.text==='Good.',x);
 /* Search with models typed in by hand: the provider decides. For other models OpenRouter always searches with Exa. */
 x=await t.p.evaluate(()=>[['claude','claude-neu-9'],['openai','gpt-neu'],['gemini','gemini-neu'],['openrouter','google/gemini-neu'],['lokal','neu:1b']].map(([anb,modell])=>{KI.waehle({anb,modell});const s=KI.stand().suche;KI.waehle({modell:''});return s}));ok('stand().suche for own models',J(x)==='[true,true,false,true,false]',x);
 for(const[m,e]of[['google/gemini-helium','exa'],['beispiel/klein-1','exa'],['anthropic/claude-sonnet-5.6',undefined]]){await t.waehle({anb:'openrouter',modell:m});S.antworte([{text:'Found.',quellen:Q}]);x=await t.frage({verlauf:[{rolle:'du',text:'x'}],suche:2});const w=S.fragen.at(-1).leib.tools[0].parameters;ok('openrouter: search with '+m,x.r?.quellen.length===2&&w.engine===e&&w.max_uses===2,[x,w])}
 ok('openrouter: the number of searches is limited',S.fragen.at(-1).leib.max_tool_calls===2,S.fragen.at(-1).leib);S.antworte([{text:'Without.'}]);await t.frage({verlauf:[{rolle:'du',text:'x'}],werkzeuge:true});ok('openrouter: no limit without a search',!('max_tool_calls'in S.fragen.at(-1).leib));
 /* After a proposal the next message follows at once: Mistral and some local models require an answer of the model in between */
 for(const[anb,modell]of[['openrouter','mistralai/mistral-5-flash'],['lokal','qwen:8b'],['openrouter','anthropic/claude-sonnet-5.6'],['claude','']]){await t.waehle({anb,modell});S.antworte([{text:'Here.',rufe:[{name:'suche',ein:{q:'x'}},{name:'lesen',ein:{id:'y'}}]},{text:'Go on.'}]);
  const v=[{rolle:'du',text:'x'}];x=await t.frage({verlauf:v,werkzeuge:true});const l=x.r?.rufe||[];v.push(x.r?.eintrag,{rolle:'werkzeug',antworten:l.map(r=>({id:r.id,name:r.name,text:'da'}))},{rolle:'du',text:'Shorter please'});x=await t.frage({verlauf:v,werkzeuge:true});
  const n=S.fragen.at(-1).leib.messages,vor=n.at(-2),streng=anb==='lokal'||/^mistral/.test(modell);ok((modell||anb)+': on after the proposal',x.r?.text==='Go on.'&&(!streng||vor.role==='assistant'&&vor.content.length>5&&!vor.tool_calls),[x,n]);
  if(modell.startsWith('mistralai/'))ok('Mistral: ids of nine characters, pairs match',n.filter(m=>m.tool_call_id).length===2&&J(n.flatMap(m=>(m.tool_calls||[]).map(r=>r.id)))===J(n.filter(m=>m.tool_call_id).map(m=>m.tool_call_id))&&n.every(m=>!m.tool_call_id||/^[A-Za-z0-9]{9}$/.test(m.tool_call_id)),n)}
 t.sauber('Order');await t.waehle({anb:'lokal',modell:''});
 await t.waehle({anb:'openrouter',modell:''});await t.waehle({anb:'claude'});
 /* Schema too large: once more without strict mode, the rest stays, and the session remembers it */
 S.fragen.length=0;S.antworte([{fehler:'komplex'},{text:'Works.'},{text:'Too.'}]);const g=[{rolle:'du',text:'x'}],zu=()=>S.fragen.map(f=>[f.leib.tools.some(t=>t.strict),f.stufe]);x=await t.frage({verlauf:g,werkzeuge:true});await t.frage({verlauf:g,werkzeuge:true});ok('claude: schema too large',x.r?.text==='Works.'&&J(zu())==='[[true,"medium"],[false,"medium"],[false,"medium"]]',zu());
 S.ruhe(t);t.sauber('claude')},

async wechsel(){
 /* A conversation with tools in which every answer comes from a different provider. After that the same conversation once more with each. */
 const t=await auf('claude'),v=[];
 for(const a of[...ALLE,...ALLE.slice().reverse()]){
  await t.waehle({anb:a});S.antworte([{text:'From '+a,rufe:[{name:'suche',ein:{q:a}},{name:'lesen',ein:{id:a}}],ohneId:v.length>9},{text:'Done '+a}]);
  v.push({rolle:'du',text:'Question to '+a});let x=await t.frage({verlauf:v,werkzeuge:true});if(!ok('Switch to '+a,x.r?.rufe.length===2,x))return t.sauber(a);v.push(x.r.eintrag);
  v.push({rolle:'werkzeug',antworten:x.r.rufe.map(r=>({id:r.id,name:r.name,text:'erg '+r.name}))});x=await t.frage({verlauf:v,werkzeuge:true});if(!ok('Switch, second round '+a,x.r?.text==='Done '+a,x))return t.sauber(a);v.push(x.r.eintrag);
  const f=S.fragen.at(-1);ok(a+': the whole history is there',f.verlauf.length===v.length-1&&f.verlauf.filter(e=>e.rolle==='ki').every((e,i)=>/^(From|Done) /.test(e.text)),f.verlauf)}
 t.sauber('Switch');
 for(const a of ALLE){await t.waehle({anb:a});S.antworte([{text:'End'}]);const x=await t.frage({verlauf:[...v,{rolle:'du',text:'Finish'}],werkzeuge:true});ok(a+': reads the mixed conversation',x.r?.text==='End',x)}
 /* Without tools: calls become text */
 for(const a of ALLE){await t.waehle({anb:a});S.antworte([{text:'End'}]);const x=await t.frage({verlauf:[...v,{rolle:'du',text:'Finish'}]});ok(a+': conversation without tools',x.r?.text==='End'&&/Result of suche: erg suche/.test(J(S.fragen.at(-1).verlauf)),x)}
 /* Same provider: the raw form stays, but not if system, tool, model or history has changed */
 for(const a of NETZ){await t.waehle({anb:a,modell:''});const g=[{rolle:'du',text:'One'}];S.antworte([{text:'A',rufe:[{name:'suche',ein:{q:'x'}}]}]);const x=await t.frage({verlauf:g,werkzeuge:true});g.push(x.r.eintrag,{rolle:'werkzeug',antworten:[{id:x.r.rufe[0].id,name:'suche',text:'da'}]});
  const roh=()=>/"signature"|"encrypted_content"|gsig|orsig/.test(J(S.fragen.at(-1).leib));
  const f=async(o,vl=g)=>{S.antworte([{text:'B'}]);const y=await t.frage({verlauf:vl,werkzeuge:true,...o});ok(a+': answer',y.r?.text==='B',y);return roh()};
  ok(a+': thoughts are sent along',await f({}));ok(a+': different system, no old thoughts',!await f({system:'New'}));ok(a+': different tools',!await f({werkzeuge:W.slice(0,1)}));
  ok(a+': changed history',!await f({},[{rolle:'du',text:'Two'},...g.slice(1)]));await t.waehle({modell:S.MODELLE[a][a==='openai'?0:1]});ok(a+': different model',!await f({}))}
 t.sauber('Raw form')},

async fehler(){
 const t=await auf('claude'),frei=()=>t.p.evaluate(()=>{warten.length=0});let alleTexte='';
 const ART={anfrage:'anfrage',schluessel:'schluessel',guthaben:'guthaben',limit:'guthaben',rechte:'schluessel',land:'schluessel',modell:'modell',gross:'anfrage',lang:'anfrage',viel:'viel',ueberlastet:'ueberlastet',defekt:'ueberlastet',suche:'anfrage',frist:'modell',wache:'anfrage',daten:'modell',wege:'modell',komplex:'anfrage',cors:'schluessel',tag:'viel',bezahlt:'guthaben',werkzeug:'modell',organisation:'schluessel'};
 for(const a of ALLE){await t.waehle({anb:a,modell:a==='lokal'?'qwen:8b':''});
  for(const f of S.FEHLER[a]){const nochmal=['viel','ueberlastet','defekt'].includes(f),zwei=['anfrage','wege','komplex'].includes(f);S.fragen.length=0;await frei();
   const art=a==='gemini'&&f==='land'?'guthaben':ART[f];S.antworte(Array(3).fill({fehler:f}));const x=await t.frage('Hello');alleTexte+=J(x);
   ok(`${a}, ${f}: kind`,x.e?.art===art,x);ok(`${a}, ${f}: English sentence`,/^[A-Z“]/.test(x.e?.text||'')&&/[.)”]$/.test(x.e?.text||'')&&x.e.text.length<330,x.e?.text);
   ok(`${a}, ${f}: number of attempts`,S.fragen.length===(nochmal?3:zwei?2:1),S.fragen.length)}
  /* After two errors it works, the waiting time from the header applies */
  S.antworte([{fehler:429,warten:7},{fehler:500},{text:'After all'}]);await frei();let x=await t.frage('Hello');const w=await t.p.evaluate(()=>warten);ok(a+': third attempt succeeds',x.r?.text==='After all'&&w[0]===7000&&w[1]>=2400&&w[1]<=3600,[x,w]);ok(a+': note while waiting',x.staende.some(s=>/trying again/.test(s)),x.staende);
  S.fragen.length=0;S.antworte([{fehler:429,warten:300}]);x=await t.frage('Hello');ok(a+': a long waiting time is not waited for',x.e?.art==='viel'&&/5 minutes/.test(x.e.text)&&S.fragen.length===1,x);
  /* Error in the middle of the text: never repeat, text stays */
  S.fragen.length=0;S.antworte([{text:'The beginning is already there.',fehler:'ueberlastet'}]);x=await t.frage('Hello');ok(a+': error in the middle of the stream',x.e?.art==='ueberlastet'&&x.e.bis?.startsWith('The beginning')&&x.e.teil.text===x.e.bis&&x.e.teil.nutzung?.aus>0&&S.fragen.length===1,x);
  S.fragen.length=0;S.antworte([{text:'The beginning is already there.',ende:'abriss'}]);x=await t.frage('Hello');ok(a+': stream ends too early',x.e?.art==='netz'&&/broke off/.test(x.e.text)&&x.e.bis.startsWith('The begin')&&S.fragen.length===1,x);
  /* No network */
  S.fragen.length=0;S.antworte(Array(3).fill({fehler:'netz'}));x=await t.frage('Hello');ok(a+': cannot be reached',x.e?.art==='netz'&&(a==='lokal'?/OLLAMA_ORIGINS/:/ad blocker/).test(x.e.text)&&S.fragen.length===(a==='lokal'?1:3),x);alleTexte+=J(x);
  /* Unreadable */
  for(const leib of['','data: not json\n\n','<html>Sign in to the Wi-Fi</html>','data: []\n\ndata: 5\n\ndata: {"type":"x"}\n\n','data: {"choices":5,"candidates":"x","type":"content_block_delta"}\n\n']){S.antworte([{leib}]);x=await t.frage('Hello');ok(a+': unreadable answer',['netz','anfrage'].includes(x.e?.art),[leib,x])}
  S.antworte([{http:200,typ:'text/html',leib:'<html>Sign in</html>'}]);x=await t.frage('Hello');ok(a+': foreign page instead of an answer',x.e?.art==='netz',x);S.dazu([]);S.antworte([]);
  t.log.splice(0,t.log.length,...t.log.filter(l=>!/TypeError/.test(l)))}
 /* Offline and canceling */
 await t.waehle({anb:'claude'});await t.c.setOffline(true);S.fragen.length=0;S.antworte([{fehler:'netz'}]);let x=await t.frage('Hello');ok('offline: clear message, no waiting',x.e?.art==='netz'&&/offline/.test(x.e.text),x);await t.c.setOffline(false);S.antworte([]);
 S.antworte([{text:'late',warte:1500}]);let a0=Date.now();x=await t.frage({verlauf:[{rolle:'du',text:'x'}],nach:150});ok('Canceled before the answer',x.e?.art==='abbruch'&&Date.now()-a0<1200,x);
 S.antworte([]);x=await t.p.evaluate(()=>{const c=new AbortController();c.abort();return KI.frag({verlauf:[{rolle:'du',text:'x'}],signal:c.signal}).catch(e=>e.art)});ok('Already canceled: no request',x==='abbruch');
 S.antworte([{fehler:429,warten:15}]);x=await t.p.evaluate(async()=>{const c=new AbortController(),s=window.setTimeout;window.setTimeout=(f,ms)=>ms===15000?(queueMicrotask(()=>c.abort()),1):s(f,ms);const r=await KI.frag({verlauf:[{rolle:'du',text:'x'}],signal:c.signal}).catch(e=>e.art);window.setTimeout=s;return r});ok('Canceled while waiting',x==='abbruch',x);
 /* Wrong calls */
 for(const v of[[],[{rolle:'du',text:'  '}],null,[{rolle:'du',text:'a'},{rolle:'ki',text:'b'}]]){x=await t.frage({verlauf:v});ok('No request without a question',x.e?.art==='anfrage'&&/question is missing/.test(x.e.text),x)}
 ohneKey('Error messages',alleTexte);ohneKey('Console',t.log);ohneKey('Addresses',t.fremd);S.ruhe(t);t.sauber('Errors')},

async strom(){
 S.zurueck();await S.start();const t=await auf('lokal'),{p}=t;
 S.antworte([{text:'Size “ä” 😀 and a few more words with ß, so that it gets long.',rufe:[{name:'suche',ein:{q:'ü€😀'}}]}]);let x=await t.frage({verlauf:[{rolle:'du',text:'x'}],werkzeuge:true});
 ok('In pieces: text and call',x.r?.text.startsWith('Size “ä” 😀 and')&&x.r.rufe[0]?.ein.q==='ü€😀'&&x.r.nutzung.ein===120&&x.r.nutzung.kosten===0,x);ok('In pieces: text grows',x.texte.length>4&&wachsend(x.texte)&&!x.texte.some(s=>s.includes('\ufffd')),x.texte);
 S.antworte([{text:'Only the answer.',think:true}]);x=await t.frage('x');ok('Thoughts in <think> are dropped',x.r?.text==='Only the answer.'&&x.texte.every(s=>!/think|briefly/i.test(s)),x);
 S.antworte([{text:'<b>not a thought</b>'}]);x=await t.frage('x');ok('Angle brackets stay',x.r?.text==='<b>not a thought</b>',x);
 /* Slow: arrives bit by bit, canceling closes the connection */
 S.antworte([{text:'Word '.repeat(60),langsam:15}]);const vor=S.abgebrochen;x=await t.frage({verlauf:[{rolle:'du',text:'x'}],nach:900});ok('Canceled in the middle of the text',x.e?.art==='abbruch'&&x.e.bis?.startsWith('Word ')&&x.e.bis.length<290&&x.e.teil.nutzung.geschaetzt,x);
 await p.waitForTimeout(200);ok('The server notices the cancellation',S.abgebrochen===vor+1,S.abgebrochen);
 S.antworte([{text:'Here the line breaks in the middle of the sentence.',ende:'abriss'}]);x=await t.frage('x');ok('Connection breaks off',x.e?.art==='netz'&&/broke off/.test(x.e.text)&&x.e.bis?.startsWith('Here the line'),x);
 await p.evaluate(()=>{still=400});S.antworte([{text:'And then nothing more comes.',ende:'still'}]);x=await t.frage('x');ok('Silence is ended',x.e?.art==='netz'&&/sent nothing for 10 minutes/.test(x.e.text)&&x.e.bis?.startsWith('And then'),x);
 S.antworte([{text:'Slowly but steadily. '.repeat(6),langsam:9}]);x=await t.frage('x');ok('A slow answer does not count as silence',x.r?.text.startsWith('Slowly'),x);await p.evaluate(()=>{still=0});
 /* Two questions at once do not disturb each other */
 S.antworte([f=>({text:'On '+f.letzte,langsam:1}),f=>({text:'On '+f.letzte,langsam:1})]);const z=await p.evaluate(()=>Promise.all(['one','two'].map(text=>KI.frag({verlauf:[{rolle:'du',text}]}).then(r=>r.text))));ok('Two questions at once',J(z)==='["On one","On two"]',z);
 await S.halt();S.antworte([{fehler:'netz'}]);x=await t.frage('x');ok('Server off',x.e?.art==='netz'&&/Nothing answers/.test(x.e.text)&&x.e.text.includes('OLLAMA_ORIGINS='+new URL(t.url).origin+')'),x);
 /* Opened as a file: no origin of its own */
 const d=await t.c.newPage();await d.goto('file://'+require('path').join(T.WURZEL,'index.html'));await d.waitForTimeout(500);const da=await d.evaluate(()=>typeof KI);if(ok('Opened as a file: KI is there',da==='object',da)){S.antworte([{fehler:'netz'}]);const m=await d.evaluate(()=>{KI.waehle({anb:'lokal',modell:'qwen:8b'});return KI.frag({verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.message)});ok('Opened as a file: hint for Ollama',/OLLAMA_ORIGINS=\*, but that allows every website\)/.test(m)&&!/null|file:/.test(m),m)}await d.close();
S.ruhe(t);t.sauber('Stream')},

async konto(){
 const t=await T.auf({...REST,netz:S.netz}),{p,c}=t;S.zurueck();const K=S.SCHLUESSEL,lese=()=>p.evaluate(()=>[localStorage.getItem('kairos2-ki')||'',sessionStorage.getItem('kairos2-ki')||'']);
 let s=await p.evaluate(()=>KI.stand());ok('Start',!s.bereit&&s.anb==='claude'&&s.modell==='claude-opus-5-6'&&s.stufe==='medium'&&!Object.values(s.hat).some(Boolean)&&s.verbrauch.kosten===0,s);
 ok('No request without a key',/There is no key/.test(await p.evaluate(()=>KI.frag({verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.art+e.message))));
 ok('Recognize',J(await p.evaluate(K=>[...Object.values(K),'  sk-ant-x  ','github_pat_1',null].map(k=>KI.erkenne(k)),K))==='["claude","openai","gemini","openrouter","","claude","",""]');
 const schlecht=await p.evaluate(()=>['','   ','sk-ant-a\nsk-ant-b','sk-ant-ä0000000','sk-ant','sk-or-test-0000router',undefined,'x'.repeat(2000)].map(k=>{try{KI.schluessel('claude',k);return'accepted'}catch(e){return e.art+(e.gehoert||'')}}));
 ok('Bad keys',J(schlecht)===J(['schluessel','schluessel','schluessel','schluessel','schluessel','schluesselopenrouter','schluessel','schluessel']),schlecht);ok('None of it saved',!/sk-/.test(J(await lese())));
 await p.evaluate(K=>{window.n=0;window.weg=KI.melde(()=>n++);KI.schluessel('claude','  '+K.claude+'\n')},K);s=await p.evaluate(()=>[KI.stand(),n]);ok('Remembered, without spaces',s[0].bereit&&s[0].merken&&s[0].ende.claude==='aude'&&s[1]===1&&JSON.parse((await lese())[0]).schluessel.claude===K.claude,s);ohneKey('stand()',s);
 await p.evaluate(K=>KI.schluessel('openai',K.openai,{merken:false}),K);let l=await lese();ok('Not remembered: only in this session',!l[0].includes(K.openai)&&l[1].includes(K.openai)&&await p.evaluate(()=>{KI.waehle({anb:'openai'});const s=KI.stand();return s.bereit&&!s.merken}),l);
 await p.reload();await p.waitForTimeout(500);ok('Still there after reloading',await p.evaluate(()=>KI.stand().hat.openai&&KI.stand().hat.claude&&KI.stand().anb==='openai'));
 /* Second tab */
 const p2=await c.newPage();await p2.goto(t.url+'#heute');await p2.waitForTimeout(500);s=await p2.evaluate(()=>{window.m=0;KI.melde(()=>m++);return KI.stand().hat});ok('Second tab: remembered yes, session no',s.claude&&!s.openai,s);
 await p.evaluate(()=>KI.waehle({anb:'claude',stufe:'high'}));await p2.waitForTimeout(150);ok('Second tab notices the change',await p2.evaluate(()=>m>0&&KI.stand().stufe==='high'));
 await p.evaluate(()=>KI.weg('claude'));await p2.waitForTimeout(150);ok('Key removed, everywhere',await p2.evaluate(()=>!KI.stand().hat.claude)&&!(await lese())[0].includes(K.claude));await p2.close();
 /* Settings */
 const w=await p.evaluate(()=>{const f=o=>{try{KI.waehle(o);return'ok'}catch(e){return e.message}};return[f({anb:'x'}),f({modell:'a b'}),f({modell:'<img>'}),f({stufe:'riesig'}),f({grenze:'abc'}),f({grenze:-1}),f({adresse:'http://192.168.0.4:11434'}),f({adresse:'https://localhost'}),f({adresse:'http://localhost.boese.de'}),f({adresse:'http://a:b@localhost'}),f({adresse:'localhost:1234'}),KI.stand().adresse,f({adresse:'http://127.0.0.1:8080/api/'}),KI.stand().adresse,f({grenze:'2.5'}),KI.stand().grenze,f({grenze:'2,5'}),KI.stand().grenze,f({grenze:'1,200.50'}),KI.stand().grenze,f({anb:'claude',modell:'claude-neu-9'}),KI.stand().modell,f({modell:''}),KI.stand().modell,f({stufe:'max'}),KI.stand().stufe,f({stufe:''}),KI.stand().stufe]});
 ok('Wrong settings are explained',w.slice(0,10).every(x=>x!=='ok'&&x.length>20),w);ok('Right settings',J(w.slice(10))===J(['ok','http://localhost:1234/v1','ok','http://127.0.0.1:8080/api','ok',2.5,'ok',2.5,'ok',1200.5,'ok','claude-neu-9','ok','claude-opus-5-6','ok','max','ok','medium']),w.slice(10));
 /* Usage and limit */
 await p.evaluate(K=>{KI.schluessel('claude',K.claude);KI.waehle({grenze:1})},K);S.antworte([{text:'a',nutzung:{ein:100000,aus:20000}},{text:'b',nutzung:{ein:100000,aus:1000}}]);const frag=()=>p.evaluate(()=>KI.frag({verlauf:[{rolle:'du',text:'x'}]}).then(r=>r.nutzung.kosten,e=>e.art+' '+e.message));
 let k=await frag();s=await p.evaluate(()=>KI.stand().verbrauch);ok('Costs',Math.abs(k-.8)<1e-9&&s.rufe===1&&s.ein===100000&&s.aus===20000&&Math.abs(s.kosten-.8)<1e-9,[k,s]);await frag();
 k=await frag();ok('The monthly limit stops it',/^grenze Your limit of \$1\.00/.test(k)&&S.fragen.length===2,k);await p.evaluate(()=>KI.waehle({grenze:.0001}));k=await frag();ok('A tiny limit stays a limit',/^grenze Your limit of \$0\.0001/.test(k)&&S.fragen.length===2,k);await p.evaluate(()=>KI.waehle({anb:'claude',grenze:1.5}));
 k=await p.evaluate(()=>KI.frag({system:'x '.repeat(3e5),verlauf:[{rolle:'du',text:'x'}]}).catch(e=>e.art+' '+e.message));ok('A question that is too large stops beforehand',/^grenze This question would/.test(k)&&S.fragen.length===2,k);
 await p.evaluate(()=>KI.waehle({grenze:0}));S.antworte([{text:'c',nutzung:{ein:10,aus:10}}]);k=await frag();ok('Without a limit it continues',typeof k==='number',k);
 S.antworte([{fehler:401}]);await frag();ok('Errors cost nothing',(await p.evaluate(()=>KI.stand().verbrauch.rufe))===3);
 s=await p.evaluate(()=>{const o={};for(let j=2024;j<2027;j++)for(let m=1;m<13;m++)o[j+'-'+String(m).padStart(2,'0')]={rufe:1,ein:1,aus:1,kosten:1};localStorage.setItem('kairos2-ki-nutzung',JSON.stringify(o));return Object.keys(KI.verlaufVerbrauch()).length});ok('13 months at most',s===13,s);
 s=await p.evaluate(()=>{for(const x of['{kaputt','[]','5','{"2026-12":7,"x":{}}'])for(const y of['kairos2-ki','kairos2-ki-nutzung']){localStorage.setItem(y,x);KI.stand();KI.schaetze({zeichen:5})}localStorage.setItem('kairos2-ki','{"anb":"__proto__","modell":{"claude":5},"grenze":"x","adresse":"http://boese.de","schluessel":{"claude":"a b","toString":"sk-ant-123456"}}');return KI.stand()});ok('Broken storage does no harm',s.anb==='claude'&&!s.hat.claude&&s.grenze===0&&s.adresse==='http://localhost:11434/v1',s);
 s=await p.evaluate(()=>[KI.schaetze({zeichen:26000,aus:1000}),KI.schaetze(),KI.PREISE_VOM]);ok('Estimate',s[0].ein===10000&&Math.abs(s[0].kosten-.06)<1e-9&&s[1].kosten>0&&/^\d{4}-\d\d-\d\d$/.test(s[2]),s);
 /* Passing on to a second device */
 s=await p.evaluate(K=>{KI.vergiss();KI.schluessel('claude',K.claude);KI.schluessel('gemini',K.gemini,{merken:false});KI.waehle({anb:'gemini',modell:'gemini-4-neon',stufe:'high',grenze:7});const o=JSON.parse(JSON.stringify(KI.exportiere()));KI.vergiss();const leer=KI.stand();KI.importiere(o);const da=KI.stand();let f='';try{KI.importiere('x')}catch(e){f=e.message}KI.importiere({anb:'boese',schluessel:{claude:'sk-or-falsch-123456'},adresse:'http://boese.de'});return{o,leer,da,f,danach:KI.stand(),alt:KI.exportiere().schluessel.claude}},K);
 ok('Export and import',s.o.schluessel.claude===K.claude&&s.o.schluessel.gemini===K.gemini&&!s.leer.hat.claude&&s.da.bereit&&s.da.anb==='gemini'&&s.da.modell==='gemini-4-neon'&&s.da.stufe==='high'&&s.da.grenze===7&&/cannot be read/.test(s.f)&&s.danach.anb==='gemini'&&s.alt===K.claude,s);
 /* Remove everything */
 await p.evaluate(()=>{localStorage.setItem('kairos2-ki-nutzung','{"2026-12":{"rufe":1,"kosten":1}}');Store.forget()});ok('Store.forget() deletes everything about the AI',await p.evaluate(()=>!Object.keys({...localStorage,...sessionStorage}).some(k=>k.startsWith('kairos2-ki'))&&!KI.stand().hat.claude));
 /* The button that removes all data */
 await p.evaluate(K=>{KI.schluessel('claude',K.claude);KI.schluessel('openai',K.openai,{merken:false});localStorage.setItem('kairos2-ki-nutzung','{"2026-12":{"rufe":1,"kosten":1}}');const b=document.querySelector('#c-out');b.click();window.vorher=1;b.click()},K);await p.waitForFunction(()=>!window.vorher&&typeof KI!=='undefined');
 l=await p.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]));ohneKey('After removing all data',l);ok('After removing all data nothing about the AI is left',!l.includes('kairos2-ki'),l.slice(0,600));
 ok('Prices are plausible',await p.evaluate(()=>Object.values(KI.ANB).every(a=>a.modelle.every(m=>m.ein>0&&m.aus>m.ein&&(m.lesen===null||m.lesen<m.ein)&&m.stufen.every(s=>[...Object.keys(KI.STUFEN),'max'].includes(s))&&m.text.endsWith('.')))));
 ohneKey('Addresses',t.fremd);S.ruhe(t);ok('Requests follow the rules',!S.fehler.length,S.fehler)},

async liste(){
 const t=await auf('claude'),{p}=t,pr=a=>p.evaluate(a=>KI.pruefe(a).catch(e=>({art:e.art,text:e.message})),a);
 for(const a of ALLE){const r=await pr(a);ok(a+': list',r.ok&&r.modelle.length>1&&!r.modelle.some(m=>/embed|image/.test(m))&&r.modelle[0]===(a==='lokal'?'llama:70b':await p.evaluate(a=>KI.ANB[a].modelle[0].id,a)),r)}
 ok('Checking costs nothing',(await p.evaluate(()=>KI.stand().verbrauch.rufe))===0&&!S.fragen.length);
 /* A model from OpenRouter chosen by hand gets its price from the list */
 ok('Price from the list',Math.abs(await p.evaluate(()=>{KI.waehle({anb:'openrouter',modell:'beispiel/klein-1'});return KI.schaetze({zeichen:3200,aus:1000}).kosten})-.003)<1e-9);
 ok('Unknown price',await p.evaluate(()=>{KI.waehle({anb:'openai',modell:'gpt-neu'});return KI.schaetze({zeichen:3200}).kosten===null}));
 S.antworte([{liste:true,fehler:'rechte'}]);let r=await pr('openai');ok('A restricted key at OpenAI is valid all the same',r.ok&&r.unvollstaendig&&r.modelle.includes('gpt-6.2-sol'),r);
 S.antworte([{liste:true,modelle:[]}]);r=await pr('lokal');ok('lokal: no model loaded',r.art==='modell',r);S.antworte([{liste:true,fehler:'netz'}]);r=await pr('lokal');ok('lokal: server off',r.art==='netz',r);
 S.antworte([{liste:true,modelle:['neu:1b']}]);await p.evaluate(()=>KI.waehle({anb:'lokal'}));r=await pr('lokal');ok('lokal: the first model is chosen',await p.evaluate(()=>KI.stand().modell==='neu:1b'&&KI.stand().bereit),r);
 await p.evaluate(()=>{for(const[a,k]of[['claude','sk-ant-falsch-000000'],['openai','sk-proj-falsch-00000'],['gemini','AIzaFalsch00000000'],['openrouter','sk-or-falsch-000000']])KI.schluessel(a,k)});
 for(const a of NETZ){r=await pr(a);ok(a+': wrong key',r.art==='schluessel'&&!/falsch-0|AIzaF/.test(r.text),r)}S.ruhe(t);t.sauber('List')}
});
