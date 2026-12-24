/* Simulierter KI-Anbieter für Tests. Spricht alle fünf Protokolle von js/ki.js, prüft jede Anfrage und antwortet nach Drehbuch.
   const T=require('./lib'),S=require('./ki-server');
   const t=await T.auf({netz:S.netz,lager:S.lager('claude')});       // Schlüssel und Anbieter sind schon eingetragen
   S.antworte([{text:'Hallo'},{rufe:[{name:'suche',ein:{q:'x'}}]},{fehler:429}]);   // je Anfrage ein Schritt, der Reihe nach
   …; ok('Anfragen gültig',!S.fehler.length,S.fehler);

   Schritte (Angaben lassen sich verbinden):
     {text:'…'}                     Antwort.  denk:'…' eigener Gedanke, denk:'' ohne
     {rufe:[{name,ein}],text}       Werkzeugaufrufe. ein als Text wird roh gesendet, so entsteht kaputtes JSON
     {suche:['Frage'],quellen:[{titel,url}],text}    Websuche mit Quellen (claude, openai, openrouter)
     {form:{…}}                     Antwort in der verlangten Form
     {text,ende:'laenge'|'abgelehnt'|'pause'|'schema'|'abriss'|'still'}   abriss: Verbindung reißt mitten im Text. still: Es kommt nichts mehr (nur mit start())
     {fehler:401}                   auch 400 402 403 404 413 429 500 529 oder ein Name aus FEHLER unten. warten:3 schickt „retry-after“
     {fehler:529,text:'…'}          Fehler mitten im Strom, nach diesem Text
     {fehler:'netz'}                keine Verbindung (offline, Werbeblocker)
     {warte:500}                    Millisekunden bis zur Antwort.  langsam:30 Millisekunden je Stück (nur mit start())
     {vertreten:'claude-opus-4-8'}  ein anderes Modell springt ein (nur claude)
     {nutzung:{ein,aus,lesen}}      Verbrauch.  {http:200,leib:'…'} ganz roh
     f=>({text:f.letzte})           Funktion: bekommt die Frage in neutraler Form (siehe S.fragen)
   S.dazu([…]) hängt an. S.sonst={…} gilt, wenn das Drehbuch leer ist, sonst wird das ein Eintrag in S.fehler.
   S.fragen   [{anb,modell,system,stufe,suche,form,werkzeuge:[Namen],verlauf:[{rolle,text,rufe,antworten}],letzte,leib,kopf}]
   S.fehler   Verstöße gegen die Regeln des Anbieters (falsche Kopfzeile, verbotene Angabe, Aufruf ohne Antwort, veränderte Gedanken …)
   S.offen()  Schritte, die noch nicht dran waren.  S.zurueck() leert alles.  S.abgebrochen zählt Verbindungen, die die Seite beendet hat
   S.lager(anb,{modell,stufe,grenze,alle:true})  Wert für „lager“ in T.auf; alle: Schlüssel für alle Anbieter
   S.SCHLUESSEL[anb]  der gültige Schlüssel. Jeder andere bekommt 401.
   S.ruhe(t)  Nach gewollten Fehlern: nimmt „Failed to load resource“ des Browsers aus t.log, damit der Test nicht daran scheitert
   await S.start()    echter Server auf diesem Rechner für „lokal“: Der Text kommt Stück für Stück, an unbequemen Stellen getrennt.
                      Danach S.lager('lokal') benutzen. Die anderen vier Anbieter liefert Playwright immer in einem Stück. */
const http=require('http'),{createHash}=require('crypto');
const J=JSON.stringify,obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const sort=o=>Array.isArray(o)?o.map(sort):obj(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sort(o[k])])):o;
const kurz=(...x)=>createHash('sha1').update(J(sort(x))).digest('hex').slice(0,20);
const stueck=(t,n=9)=>{const l=[];for(let i=0;i<t.length;i+=n)l.push(t.slice(i,i+n));return l};
const S=module.exports={fragen:[],fehler:[],sonst:null,abgebrochen:0};
S.SCHLUESSEL={claude:'sk-ant-test-0000claude',openai:'sk-proj-test-0000openai',gemini:'AIzaTest0000gemini',openrouter:'sk-or-test-0000router',lokal:''};
S.MODELLE={claude:['claude-opus-5-6','claude-sonnet-5-6','claude-haiku-5-5','claude-fable-5-2','claude-opus-4-8'],
 openai:['gpt-6.3-astra','gpt-6.2-sol','gpt-6.1-terra','gpt-6-luna','gpt-image-3','text-embedding-4'],
 gemini:['gemini-helium','gemini-4-neon','gemini-4-carbon','gemini-3.5-flash-lite','gemini-embedding-2'],
 openrouter:['anthropic/claude-sonnet-5.6','anthropic/claude-opus-5.6','openai/gpt-6.3-astra','google/gemini-helium','mistralai/mistral-5-flash','beispiel/klein-1'],
 lokal:['qwen:8b','llama:70b','nomic-embed-text']};
let buch=[],ausgabe=new Map(),nr=0,srv=null,adresse='http://localhost:11434/v1';
S.antworte=l=>{buch=[...l]};S.dazu=l=>{buch.push(...l)};S.offen=()=>buch.length;
S.zurueck=()=>{buch=[];S.fragen.length=0;S.fehler.length=0;S.sonst=null;S.abgebrochen=0;ausgabe=new Map();nr=0};
S.ruhe=t=>{const l=t.log.filter(x=>!/^Failed to load resource/.test(x));t.log.length=0;t.log.push(...l)};
S.lager=(anb,o={})=>({'kairos2-ki':{v:1,anb,modell:{lokal:'qwen:8b',...(o.modell?{[anb]:o.modell}:{})},stufe:o.stufe||'',grenze:o.grenze||0,adresse,
 schluessel:o.alle?Object.fromEntries(Object.entries(S.SCHLUESSEL).filter(x=>x[1])):S.SCHLUESSEL[anb]?{[anb]:S.SCHLUESSEL[anb]}:{}}});

/* ==================== Regeln der Anbieter ==================== */
const FORMAT=['date-time','time','date','duration','email','hostname','ipv4','ipv6','uuid'],WORT=['type','enum','const','anyOf','allOf','$ref','$defs','properties','required','additionalProperties','items','description','format'];
/* Strenger Modus: kein unbekanntes Wort, jedes Objekt geschlossen. alle: jedes Feld ist Pflicht (OpenAI) */
function streng(s,alle,n,weg='$'){
 if(!obj(s))return n(weg+': kein Schema');for(const k in s)if(!WORT.includes(k))n(`${weg}: „${k}“ wird im strengen Modus abgelehnt`);
 if(s.format&&!FORMAT.includes(s.format))n(weg+': unbekanntes format '+s.format);
 if([].concat(s.type||[]).includes('object')){const F=Object.keys(s.properties||{}),R=s.required||[];if(s.additionalProperties!==false)n(weg+': additionalProperties:false fehlt');
  for(const r of R)if(!F.includes(r))n(`${weg}: required nennt „${r}“, das es nicht gibt`);if(alle&&F.some(f=>!R.includes(f)))n(weg+': nicht alle Felder in required')}
 for(const k in s.properties||{})streng(s.properties[k],alle,n,weg+'.'+k);if(s.items)streng(s.items,alle,n,weg+'[]');for(const k of['anyOf','allOf'])for(const x of s[k]||[])streng(x,alle,n,weg+'|');for(const k in s.$defs||{})streng(s.$defs[k],alle,n,weg+'#'+k)}
const nurDiese=(o,l,n,wo)=>{for(const k in o)if(!l.includes(k))n(`${wo}: Angabe „${k}“ gehört nicht in die Anfrage`)};
const STUFE=['low','medium','high','xhigh','max'];
const REGEL={
 claude(b,h,n){
  if(h['anthropic-version']!=='2026-10-21')n('anthropic-version fehlt');if(h['anthropic-dangerous-direct-browser-access']!=='true')n('Freigabe für Browser fehlt');
  nurDiese(b,['model','max_tokens','messages','system','tools','stream','cache_control','output_config','fallbacks','container'],n,'claude');
  if(b.fallbacks&&!/server-side-fallback-2026-07-01/.test(h['anthropic-beta']||''))n('fallbacks ohne Beta-Kopfzeile');
  if(!(b.max_tokens>0&&b.max_tokens<=128e3))n('max_tokens '+b.max_tokens);if(b.output_config?.effort&&!STUFE.includes(b.output_config.effort))n('effort '+b.output_config.effort);
  if(b.output_config?.format)streng(b.output_config.format.schema,false,n,'format');
  for(const t of b.tools||[])if(t.type){if(t.type!=='web_search_20260318')n('Werkzeug '+t.type)}else{if(t.strict)streng(t.input_schema,false,n,t.name);else if(t.input_schema?.type!=='object')n(t.name+': input_schema ist kein Objekt')}
  const M=b.messages||[],da=new Set();if(M[0]?.role!=='user')n('Der Verlauf beginnt nicht mit user');
  if(M.at(-1)?.role!=='user'&&!M.at(-1)?.content?.some?.(c=>c.type==='server_tool_use'||c.type==='web_search_tool_result'))n('Der Verlauf endet mit assistant');
  let offen=[];M.forEach((m,i)=>{const C=typeof m.content==='string'?[{type:'text',text:m.content}]:m.content;if(!C?.length)return n('leere Nachricht '+i);
   for(const c of C)if(c.type==='text'&&!c.text?.trim())n('leerer Textblock in Nachricht '+i);
   if(m.role==='user'){const a=C.filter(c=>c.type==='tool_result').map(c=>c.tool_use_id);if(J([...a].sort())!==J([...offen].sort()))n(`tool_result passt nicht zu tool_use: ${a} statt ${offen}`);if(a.length&&C.slice(0,a.length).some(c=>c.type!=='tool_result'))n('tool_result steht nicht vorn');offen=[]}
   else{if(offen.length)n('tool_use ohne tool_result');offen=C.filter(c=>c.type==='tool_use').map(c=>c.id);for(const id of offen){if(!/^[a-zA-Z0-9_-]+$/.test(id))n('Kennung '+id);if(da.has(id))n('Kennung doppelt '+id);da.add(id)}
    const g=C.map(c=>c.type).lastIndexOf('fallback');if(g>0&&C.slice(0,g).some(c=>/thinking|^tool_use/.test(c.type)))n('Gedanken oder Aufrufe vor dem Wechsel des Modells');
    for(const c of C)if(c.type==='thinking'){const s=c.signature;if(g<0&&s!==sigClaude(b,M.slice(0,i),c.thinking))n('Gedanken passen nicht zum Verlauf davor (Nachricht '+i+')');else if(g<0&&ausgabe.get(s)&&ausgabe.get(s)!==kurz(C))n('Antwort mit Gedanken wurde verändert')}}});
  if(offen.length)n('tool_use ohne tool_result am Ende')},
 openai(b,h,n){
  nurDiese(b,['model','input','instructions','tools','stream','store','include','reasoning','text','max_output_tokens','max_tool_calls'],n,'openai');
  if(b.store!==false)n('store:false fehlt');if(b.reasoning&&!STUFE.includes(b.reasoning.effort))n('effort '+b.reasoning.effort);if(!(b.max_output_tokens>=16&&b.max_output_tokens<=128e3))n('max_output_tokens '+b.max_output_tokens);
  if(b.text?.format){if(!/^[\w-]{1,64}$/.test(b.text.format.name))n('Name der Form');if(b.text.format.strict)streng(b.text.format.schema,true,n,'format')}
  for(const t of b.tools||[])if(t.type==='function'){if(typeof t.strict!=='boolean')n(t.name+': strict fehlt');if(t.strict)streng(t.parameters,true,n,t.name)}else if(t.type!=='web_search')n('Werkzeug '+t.type);
  const ruf=new Set(),fertig=new Set();(b.input||[]).forEach((x,i)=>{const t=x.type||'message';
   if(t==='function_call'){if(ruf.has(x.call_id))n('call_id doppelt');if(x.call_id.length>64)n('call_id zu lang');ruf.add(x.call_id)}
   else if(t==='function_call_output'){if(!ruf.has(x.call_id)||fertig.has(x.call_id))n('function_call_output ohne Aufruf '+x.call_id);fertig.add(x.call_id);if(typeof x.output!=='string')n('output ist kein Text')}
   else if(t==='reasoning'){if(ausgabe.get(x.encrypted_content)!==kurz(x))n('Gedanken wurden verändert');const w=b.input[i+1];if(!w||w.role==='user')n('Gedanken ohne die Ausgabe danach')}
   else if(t==='message'&&!['user','assistant'].includes(x.role))n('Rolle '+x.role)});
  for(const r of ruf)if(!fertig.has(r))n('function_call ohne Ausgabe '+r);if((b.input||[]).at(-1)?.role==='assistant')n('endet mit assistant')},
 gemini(b,h,n){
  nurDiese(b,['contents','systemInstruction','tools','toolConfig','generationConfig'],n,'gemini');const g=b.generationConfig||{};nurDiese(g,['maxOutputTokens','thinkingConfig','responseFormat'],n,'generationConfig');
  if(!(g.maxOutputTokens>0&&g.maxOutputTokens<=65536))n('maxOutputTokens '+g.maxOutputTokens);if(g.thinkingConfig&&!['MINIMAL','LOW','MEDIUM','HIGH','XHIGH'].includes(g.thinkingConfig.thinkingLevel))n('thinkingLevel');
  nurDiese(b.toolConfig||{},['functionCallingConfig'],n,'toolConfig');/* Die Suche von Google ist mit Absicht aus, siehe docs/ki.md */
  for(const t of b.tools||[])nurDiese(t,['functionDeclarations'],n,'tools');
  for(const t of b.tools||[])for(const d of t.functionDeclarations||[]){if(!/^[a-zA-Z_][\w.:-]{0,127}$/.test(d.name))n('Name '+d.name);if(d.parametersJsonSchema?.type!=='object')n(d.name+': Schema ist kein Objekt')}
  const C=b.contents||[];if(C[0]?.role!=='user')n('beginnt nicht mit user');if(C.at(-1)?.role!=='user')n('endet nicht mit user');
  let zug=0;C.forEach((c,i)=>{if(c.role==='user'&&c.parts.some(p=>p.text))zug=i});let offen=[];
  C.forEach((c,i)=>{if(!c.parts?.length)return n('leere Nachricht');for(const p of c.parts)if(p.text===''&&!p.thoughtSignature)n('leerer Text');
   if(c.role==='model'){offen=c.parts.filter(p=>p.functionCall).map(p=>p.functionCall);const e=c.parts.find(p=>p.functionCall);
    if(e&&i>zug&&!e.thoughtSignature)n('Function call is missing a thought_signature');for(const p of c.parts)if(p.thoughtSignature&&p.thoughtSignature!=='skip_thought_signature_validator'&&!ausgabe.has(p.thoughtSignature))n('unbekannte Signatur')}
   else{const a=c.parts.filter(p=>p.functionResponse).map(p=>p.functionResponse);if(a.length!==offen.length||a.some((x,k)=>x.name!==offen[k].name||x.id!==offen[k].id))n('functionResponse passt nicht zu functionCall');for(const x of a)if(!obj(x.response))n('response ist kein Objekt');offen=[]}});
  if(offen.length)n('functionCall ohne Antwort')},
 chat(b,h,n,anb){
  const or=anb==='openrouter';nurDiese(b,['model','messages','stream','tools','response_format',...(or?['max_completion_tokens','max_tool_calls','provider','reasoning']:['stream_options','max_tokens'])],n,anb);
  if(or){if(b.provider?.data_collection!=='deny')n('data_collection:deny fehlt');if(h['http-referer']||h['x-title']||h['x-openrouter-title'])n('Kopfzeilen nennen die App');if(b.reasoning&&!STUFE.includes(b.reasoning.effort))n('effort')}
  if(b.response_format?.json_schema)streng(b.response_format.json_schema.schema,true,n,'format');
  for(const t of b.tools||[])if(t.type==='function'){if(t.function?.parameters?.type!=='object')n('Schema ist kein Objekt')}else if(!or||t.type!=='openrouter:web_search')n('Werkzeug '+t.type);else if(!/^(anthropic|openai)\//.test(b.model)&&t.parameters.engine!=='exa')n('Suche ohne festes engine:exa');
  /* Mistral und manche Vorlagen auf dem eigenen Rechner: nach „tool“ muss „assistant“ kommen. Mistral prüft auch die Form der Kennungen. */
  const mi=/^mistralai\//.test(b.model);if(!or||mi)(b.messages||[]).forEach((m,i)=>{if(m.role==='user'&&b.messages[i-1]?.role==='tool')n("Unexpected role 'user' after role 'tool'")});
  if(mi)for(const m of b.messages||[])for(const id of[m.tool_call_id,...(m.tool_calls||[]).map(t=>t.id)])if(id&&!/^[a-zA-Z0-9]{9}$/.test(id))n('Tool call id was '+id+' but must be a-z, A-Z, 0-9, with a length of 9.');
  if(or&&(b.tools||[]).some(t=>t.type==='openrouter:web_search')&&!(b.max_tool_calls>0&&b.max_tool_calls<=30))n('Suche ohne Obergrenze max_tool_calls');
  let offen=[];(b.messages||[]).forEach((m,i)=>{if(m.role==='system'){if(i)n('system nicht am Anfang');return}
   if(m.role==='tool'){const k=offen.indexOf(m.tool_call_id);if(k<0)n('tool ohne Aufruf '+m.tool_call_id);else offen.splice(k,1);if(typeof m.content!=='string')n('tool ohne Text');return}
   if(offen.length)n('Aufruf ohne Antwort '+offen);offen=(m.tool_calls||[]).map(t=>{try{JSON.parse(t.function.arguments)}catch(_){n('arguments ist kein JSON')}return t.id});
   if(m.role==='assistant'&&!m.content&&!offen.length)n('leere Antwort im Verlauf');for(const d of m.reasoning_details||[])if(!ausgabe.has(kurz(d)))n('reasoning_details verändert')});
  if(offen.length)n('Aufruf ohne Antwort');if((b.messages||[]).at(-1)?.role==='assistant')n('endet mit assistant')}};
REGEL.openrouter=(b,h,n)=>REGEL.chat(b,h,n,'openrouter');REGEL.lokal=(b,h,n)=>REGEL.chat(b,h,n,'lokal');
const sigClaude=(b,davor,denk)=>'sig'+kurz(b.model,b.system?.map?.(s=>s.text),b.tools,davor,denk);

/* ==================== Fehlermeldungen, wie die Anbieter sie schicken ==================== */
const NUMMER={400:'anfrage',401:'schluessel',402:'guthaben',403:'rechte',404:'modell',413:'gross',429:'viel',500:'defekt',502:'defekt',503:'ueberlastet',504:'defekt',529:'ueberlastet'};
const cl=(status,type,message,mehr)=>[status,{type:'error',error:{type,message,...mehr},request_id:'req_test'}],oa=(status,code,message,type='invalid_request_error')=>[status,{error:{message,type,param:null,code}}],
 ge=(status,s,message,details)=>[status,{error:{code:status,message,status:s,...(details?{details}:{})}}],or=(status,message,metadata)=>[status,{error:{code:status,message,...(metadata?{metadata}:{})}}];
/* Absichtlich steht in einigen Meldungen ein Schlüssel: Er darf nie auf der Seite erscheinen */
const FEHLER={
 claude:k=>({anfrage:cl(400,'invalid_request_error','foo: Extra inputs are not permitted'),schluessel:cl(401,'authentication_error','invalid x-api-key '+k),guthaben:cl(400,'invalid_request_error','Your credit balance is too low to access the Anthropic API.'),limit:cl(429,'rate_limit_error','You have reached your specified API usage limits.',{details:{error_code:'enforced_spend_limit_reached'}}),rechte:cl(403,'permission_error','Your API key does not have permission to use the specified resource.'),modell:cl(404,'not_found_error','model: claude-x'),gross:cl(413,'request_too_large','Request exceeds the maximum size'),lang:cl(400,'invalid_request_error','prompt is too long: 1200000 tokens > 1000000 maximum'),viel:cl(429,'rate_limit_error','This request would exceed your rate limit'),ueberlastet:cl(529,'overloaded_error','Overloaded'),defekt:cl(500,'api_error','Internal server error'),suche:cl(400,'invalid_request_error','Web search is not enabled for this organization.'),cors:cl(401,'authentication_error','CORS requests are not allowed for this Organization.'),komplex:cl(400,'invalid_request_error','Schema is too complex for compilation.'),frist:cl(400,'invalid_request_error','This model requires a data retention period of at least 30 days.'),organisation:cl(400,'invalid_request_error','This API key is scoped to the organization. Requests must name a workspace in the anthropic-workspace-id header.')}),
 openai:k=>({anfrage:oa(400,'unknown_parameter',"Unknown parameter: 'foo'."),schluessel:oa(401,'invalid_api_key','Incorrect API key provided: '+k.slice(0,8)+'********. You can find your API key at https://platform.openai.com/account/api-keys.'),guthaben:oa(429,'credit_balance_exhausted','You exceeded your current quota, please check your plan and billing details.','insufficient_quota'),limit:oa(429,'project_spend_limit_exceeded','Project spend limit exceeded.','insufficient_quota'),rechte:oa(403,null,'You have insufficient permissions for this operation. Missing scopes: api.model.read.'),land:oa(403,'unsupported_country_region_territory','Country, region, or territory not supported','request_forbidden'),modell:oa(404,'model_not_found','The model `gpt-x` does not exist or you do not have access to it.'),gross:oa(400,'context_length_exceeded','Your input exceeds the context window of this model.'),viel:oa(429,'rate_limit_exceeded','Rate limit reached for requests','requests'),ueberlastet:oa(503,'server_is_overloaded','The server is currently overloaded.','service_unavailable_error'),defekt:oa(500,null,'The server had an error','server_error')}),
 gemini:k=>({anfrage:ge(400,'INVALID_ARGUMENT','Invalid JSON payload received. Unknown name "foo": Cannot find field.'),schluessel:ge(400,'INVALID_ARGUMENT','API key not valid. Please pass a valid API key.',[{reason:'API_KEY_INVALID'}]),guthaben:ge(402,'RESOURCE_EXHAUSTED','Your prepayment credits are depleted.'),land:ge(400,'FAILED_PRECONDITION','User location is not supported for the API use without a billing account linked.'),rechte:ge(403,'PERMISSION_DENIED','The caller does not have permission'),modell:ge(404,'NOT_FOUND','models/gemini-x is not found for API version v1beta'),gross:ge(400,'INVALID_ARGUMENT','The input token count (1200000) exceeds the maximum number of tokens allowed (1048576).'),viel:ge(429,'RESOURCE_EXHAUSTED','You exceeded your current quota.',[{'@type':'type.googleapis.com/google.rpc.RetryInfo',retryDelay:'2s'}]),tag:ge(429,'RESOURCE_EXHAUSTED','You exceeded your current quota.',[{'@type':'type.googleapis.com/google.rpc.QuotaFailure',violations:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier'}]}]),bezahlt:ge(429,'RESOURCE_EXHAUSTED','Quota exceeded for metric: free_tier_requests, limit: 0, model: gemini-x'),ueberlastet:ge(503,'UNAVAILABLE','The model is overloaded.'),defekt:ge(500,'INTERNAL','An internal error has occurred.')}),
 openrouter:k=>({anfrage:or(400,'Invalid request: '+k),schluessel:or(401,'No auth credentials found'),guthaben:or(402,'Insufficient credits. Add more using https://openrouter.ai/settings/credits'),rechte:or(403,'Key does not have permission'),wache:or(403,'Your input was flagged',{reasons:['violence'],flagged_input:'…'}),modell:or(400,'beispiel/x is not a valid model ID'),daten:or(404,'No endpoints found matching your data policy.'),wege:or(404,'No endpoints found that support the requested parameters.'),werkzeug:or(404,'No endpoints found that support tool use.'),gross:or(413,'Request too large'),viel:or(429,'Rate limit exceeded'),ueberlastet:or(503,'No available provider'),defekt:or(502,'Provider returned error')}),
 lokal:()=>({anfrage:oa(400,null,'invalid format'),werkzeug:oa(400,null,'registry/x does not support tools'),schluessel:oa(401,null,'unauthorized'),modell:oa(404,'model_not_found','model "x" not found, try pulling it first'),gross:oa(400,null,'prompt is too long; exceeds context window'),viel:oa(429,null,'too many requests','rate_limit_error'),ueberlastet:oa(503,null,'server busy, please try again','api_error'),defekt:oa(500,null,'model requires more system memory (12 GiB) than is available','api_error')})};
function meldung(anb,f){const l=FEHLER[anb](S.SCHLUESSEL[anb]||'geheim'),name=typeof f==='number'?NUMMER[f]:f;if(!l[name])throw Error(`${anb} kennt den Fehler „${f}“ nicht. Es gibt: netz, ${Object.keys(l).join(', ')}`);return l[name]}
S.FEHLER=Object.fromEntries(Object.keys(FEHLER).map(a=>[a,Object.keys(FEHLER[a]('')||{})]));

/* ==================== Frage in neutraler Form ==================== */
const parse=t=>{try{return JSON.parse(t)}catch(_){return null}},ant=a=>({id:a.id,name:a.name,text:a.text,fehler:!!a.fehler});
const LESE={
 claude:b=>({system:(b.system||[]).map(s=>s.text).join('\n'),stufe:b.output_config?.effort||'',suche:(b.tools||[]).find(t=>t.type)?.max_uses||0,form:b.output_config?.format?.schema||null,werkzeuge:(b.tools||[]).filter(t=>!t.type).map(t=>t.name),
  verlauf:b.messages.map(m=>{const c=m.content;return m.role==='assistant'?{rolle:'ki',text:c.filter(x=>x.type==='text').map(x=>x.text).join(''),rufe:c.filter(x=>x.type==='tool_use').map(x=>({id:x.id,name:x.name,ein:x.input}))}:c[0]?.type==='tool_result'?{rolle:'werkzeug',antworten:c.map(x=>ant({id:x.tool_use_id,text:x.content,fehler:x.is_error}))}:{rolle:'du',text:c.map(x=>x.text).join('\n')}})}),
 openai:b=>{const v=[];for(const x of b.input){const l=v.at(-1);if(x.role==='user')v.push({rolle:'du',text:x.content});else if(x.type==='function_call_output'){if(l?.rolle==='werkzeug')l.antworten.push(ant({id:x.call_id,text:x.output}));else v.push({rolle:'werkzeug',antworten:[ant({id:x.call_id,text:x.output})]})}
   else{const k=l?.rolle==='ki'?l:(v.push({rolle:'ki',text:'',rufe:[]}),v.at(-1));if(x.type==='function_call')k.rufe.push({id:x.call_id,name:x.name,ein:parse(x.arguments)});else if(x.role==='assistant')k.text+=typeof x.content==='string'?x.content:x.content.map(c=>c.text||'').join('')}}
  return{system:b.instructions||'',stufe:b.reasoning?.effort||'',suche:(b.tools||[]).some(t=>t.type==='web_search')?b.max_tool_calls:0,form:b.text?.format?.schema||null,werkzeuge:(b.tools||[]).filter(t=>t.type==='function').map(t=>t.name),verlauf:v}},
 gemini:b=>({system:(b.systemInstruction?.parts||[]).map(p=>p.text).join('\n'),stufe:(b.generationConfig?.thinkingConfig?.thinkingLevel||'').toLowerCase(),suche:0,form:b.generationConfig?.responseFormat?.text?.schema||null,werkzeuge:(b.tools||[]).flatMap(t=>t.functionDeclarations||[]).map(d=>d.name),
  verlauf:b.contents.map(c=>c.role==='model'?{rolle:'ki',text:c.parts.filter(p=>!p.thought).map(p=>p.text||'').join(''),rufe:c.parts.filter(p=>p.functionCall).map(p=>({id:p.functionCall.id,name:p.functionCall.name,ein:p.functionCall.args}))}:c.parts[0].functionResponse?{rolle:'werkzeug',antworten:c.parts.map(p=>p.functionResponse).map(f=>ant({id:f.id,name:f.name,text:f.response.result??f.response.error,fehler:f.response.error!==undefined}))}:{rolle:'du',text:c.parts.map(p=>p.text).join('\n')})}),
 chat:b=>{const v=[],T=c=>typeof c==='string'?c:(c||[]).map(x=>x.text).join('');for(const m of b.messages){const l=v.at(-1);if(m.role==='user')v.push({rolle:'du',text:T(m.content)});else if(m.role==='tool'){const a=ant({id:m.tool_call_id,text:m.content});if(l?.rolle==='werkzeug')l.antworten.push(a);else v.push({rolle:'werkzeug',antworten:[a]})}else if(m.role==='assistant')v.push({rolle:'ki',text:T(m.content),rufe:(m.tool_calls||[]).map(t=>({id:t.id,name:t.function.name,ein:parse(t.function.arguments)}))})}
  return{system:T(b.messages.find(m=>m.role==='system')?.content),stufe:b.reasoning?.effort||'',suche:(b.tools||[]).find(t=>t.type==='openrouter:web_search')?.parameters.max_uses||0,form:b.response_format?.json_schema?.schema||null,werkzeuge:(b.tools||[]).filter(t=>t.type==='function').map(t=>t.function.name),verlauf:v}}};

/* ==================== Antworten als Datenstrom ==================== Liste von Textstücken, je Ereignis eines */
const DENK='Kurz überlegt: Größe prüfen, dann antworten.';
const mitForm=(f,s)=>{if(!obj(s?.properties))return f;const o={};for(const k in s.properties)o[k]=f[k]===undefined?null:f[k];return o};
const antwortText=(s,f)=>s.form?J(f.form&&(f.anb==='openai'||f.anb==='openrouter'||f.anb==='lokal')?mitForm(s.form,f.form):s.form):s.text||'';
const STROM={
 claude(s,f,b){const l=[],ev=o=>l.push(`event: ${o.type}\ndata: ${J(o)}\n\n`),inhalt=[],t=antwortText(s,f),u=s.nutzung||{},ein=(u.ein??120)-(u.lesen||0),aus=u.aus??40;
  const block=(b,deltas)=>{const i=inhalt.length;inhalt.push(b);const kopf={...b};if(b.type==='text')kopf.text='';if(b.type==='thinking'){kopf.thinking='';kopf.signature=''}if(/tool_use$/.test(b.type))kopf.input={};delete kopf.citations;ev({type:'content_block_start',index:i,content_block:kopf});for(const d of deltas)ev({type:'content_block_delta',index:i,delta:d});ev({type:'content_block_stop',index:i})};
  ev({type:'message_start',message:{id:'msg_test',type:'message',role:'assistant',model:f.modell,content:[],stop_reason:null,usage:{input_tokens:ein,cache_read_input_tokens:u.lesen||0,cache_creation_input_tokens:0,output_tokens:1}}});ev({type:'ping'});
  if(s.vertreten){block({type:'text',text:'Halber Satz'},[{type:'text_delta',text:'Halber Satz'}]);block({type:'fallback',from:{model:f.modell},to:{model:s.vertreten}},[])}
  const denk=s.denk??DENK;if(denk){const sig=sigClaude(b,b.messages,denk);block({type:'thinking',thinking:denk,signature:sig},[...stueck(denk,11).map(thinking=>({type:'thinking_delta',thinking})),{type:'signature_delta',signature:sig}])}
  for(const q of s.suche||[]){const id='srvtoolu_'+(++nr);block({type:'server_tool_use',id,name:'web_search',input:{query:q}},stueck(J({query:q}),6).map(partial_json=>({type:'input_json_delta',partial_json})));if(s.ende!=='pause')block({type:'web_search_tool_result',tool_use_id:id,content:(s.quellen||[]).map(x=>({type:'web_search_result',url:x.url,title:x.titel,encrypted_content:'x'}))},[])}
  if(t){const Z=(s.quellen||[]).map(x=>({type:'web_search_result_location',url:x.url,title:x.titel,encrypted_index:'x',cited_text:'…'}));block({type:'text',text:t,...(Z.length?{citations:Z}:{})},[...stueck(t).map(text=>({type:'text_delta',text})),...Z.map(citation=>({type:'citations_delta',citation}))])}
  let heil=true;for(const r of s.rufe||[]){const roh=typeof r.ein==='string';if(roh)heil=false;const a=roh?r.ein:J(r.ein||{});block({type:'tool_use',id:r.id||'toolu_'+(++nr),name:r.name,input:roh?{}:r.ein||{}},(a==='{}'?['']:stueck(a,7)).map(partial_json=>({type:'input_json_delta',partial_json})))}
  if(denk&&heil)ausgabe.set(sigClaude(b,b.messages,denk),kurz(inhalt));
  const grund={laenge:'max_tokens',abgelehnt:'refusal',pause:'pause_turn',schema:'schema_enforcement_failed'}[s.ende]||(s.rufe?'tool_use':'end_turn');
  ev({type:'message_delta',delta:{stop_reason:grund,stop_sequence:null,...(grund==='refusal'?{stop_details:{type:'refusal',category:s.bereich||null}}:{})},usage:{input_tokens:ein,cache_read_input_tokens:u.lesen||0,output_tokens:aus,...(s.suche?{server_tool_use:{web_search_requests:s.suche.length}}:{}),
   ...(s.vertreten?{iterations:[{type:'message',model:f.modell,input_tokens:100,output_tokens:10,cache_read_input_tokens:0,cache_creation_input_tokens:0},{type:'fallback_message',model:s.vertreten,input_tokens:ein,output_tokens:aus,cache_read_input_tokens:0,cache_creation_input_tokens:0}]}:{})}});ev({type:'message_stop'});return l},
 openai(s,f){const l=[],aus=[];let n=0;const ev=(type,o)=>l.push(`event: ${type}\ndata: ${J({type,sequence_number:n++,...o})}\n\n`),u=s.nutzung||{},t=antwortText(s,f);
  const teil=(x,mitte=()=>{})=>{const i=aus.length;aus.push(x);ev('response.output_item.added',{output_index:i,item:{...x,status:'in_progress',...(x.type==='message'?{content:[]}:{}),...(x.type==='function_call'?{arguments:''}:{})}});mitte(i);ev('response.output_item.done',{output_index:i,item:x})};
  ev('response.created',{response:{id:'resp_test',status:'in_progress',output:[]}});
  if(s.denk!==''){const x={id:'rs_'+(++nr),type:'reasoning',summary:[],encrypted_content:'enc'+nr};ausgabe.set(x.encrypted_content,kurz(x));teil(x)}
  for(const q of s.suche||[])teil({id:'ws_'+(++nr),type:'web_search_call',status:'completed',action:{type:'search',query:q,queries:[q],sources:(s.quellen||[]).map(x=>({type:'url',url:x.url}))}});
  if(s.ende==='abgelehnt'){const w=s.text||'Dabei kann ich nicht helfen.';teil({id:'msg_'+(++nr),type:'message',role:'assistant',status:'completed',content:[{type:'refusal',refusal:w}]},i=>{for(const delta of stueck(w))ev('response.refusal.delta',{output_index:i,content_index:0,delta})})}
  else if(t)teil({id:'msg_'+(++nr),type:'message',role:'assistant',status:'completed',phase:s.rufe?'commentary':'final_answer',content:[{type:'output_text',text:t,annotations:(s.quellen||[]).map(x=>({type:'url_citation',start_index:0,end_index:3,url:x.url,title:x.titel}))}]},i=>{for(const delta of stueck(t))ev('response.output_text.delta',{output_index:i,content_index:0,delta});ev('response.output_text.done',{output_index:i,content_index:0,text:t})});
  for(const r of s.rufe||[]){const a=typeof r.ein==='string'?r.ein:J(f.schemas?.[r.name]?mitForm(r.ein||{},f.schemas[r.name]):r.ein||{});teil({id:'fc_'+(++nr),type:'function_call',status:'completed',call_id:r.id||'call_'+nr,name:r.name,arguments:a},i=>{for(const delta of stueck(a,7))ev('response.function_call_arguments.delta',{output_index:i,delta})})}
  const halb=s.ende==='laenge',status=halb?'incomplete':'completed';
  ev('response.'+status,{response:{id:'resp_test',status,incomplete_details:halb?{reason:'max_output_tokens'}:null,output:aus,usage:{input_tokens:u.ein??120,input_tokens_details:{cached_tokens:u.lesen||0,cache_write_tokens:0},output_tokens:u.aus??40,output_tokens_details:{reasoning_tokens:20}}}});return l},
 gemini(s,f){const l=[],u=s.nutzung||{},t=antwortText(s,f),um={promptTokenCount:u.ein??120,cachedContentTokenCount:u.lesen||0,candidatesTokenCount:(u.aus??40)-20,thoughtsTokenCount:20};const ev=(parts,mehr)=>l.push('data: '+J({candidates:[{content:{role:'model',parts},index:0,...mehr}],usageMetadata:um,modelVersion:f.modell})+'\r\n\r\n');
  const sig=()=>{const x='gsig'+(++nr);ausgabe.set(x,1);return x};
  if(s.denk!=='')ev([{text:s.denk||DENK,thought:true}]);
  for(const x of stueck(t,17))ev([{text:x}]);
  (s.rufe||[]).forEach((r,i)=>ev([{functionCall:{...(s.ohneId?{}:{id:r.id||'fc'+(++nr)}),name:r.name,args:obj(r.ein)?r.ein:{}},...(i?{}:{thoughtSignature:sig()})}]));
  ev([{text:'',...(s.rufe?{}:{thoughtSignature:sig()})}],{finishReason:{laenge:'MAX_TOKENS',abgelehnt:'SAFETY',schema:'MALFORMED_FUNCTION_CALL'}[s.ende]||'STOP'});return l},
 chat(s,f){const or=f.anb==='openrouter',l=[],u=s.nutzung||{},t=antwortText(s,f),ev=(delta,mehr)=>l.push('data: '+J({id:'gen-test',object:'chat.completion.chunk',model:f.modell,choices:[{index:0,delta,finish_reason:null,...mehr}]})+'\n\n');
  if(or)l.push(': OPENROUTER PROCESSING\n\n',': OPENROUTER PROCESSING\n\n');
  if(s.denk!==''){const x=s.denk||DENK;if(or){const d={type:'reasoning.text',text:x,signature:'orsig'+(++nr),format:'anthropic-claude-v1',index:0};ausgabe.set(kurz(d),1);for(const y of stueck(x,15))ev({role:'assistant',content:'',reasoning:y,reasoning_details:[{type:d.type,text:y,format:d.format,index:0}]});ev({content:'',reasoning_details:[{type:d.type,signature:d.signature,format:d.format,index:0}]})}else if(s.think)for(const y of stueck('<think>\n'+x+'\n</think>\n\n',5))ev({content:y});else for(const y of stueck(x,15))ev({role:'assistant',content:'',reasoning:y})}
  for(const y of stueck(t))ev({content:y});if(s.quellen)ev({content:'',annotations:s.quellen.map(x=>({type:'url_citation',url_citation:{url:x.url,title:x.titel,content:'…'}}))});
  if(s.ende==='abgelehnt'&&!or)ev({refusal:'Dabei kann ich nicht helfen.'});
  (s.rufe||[]).forEach((r,i)=>{const id=r.id||(or?'toolu_or_'+(++nr):`functions.${r.name}:${nr++}`),a=typeof r.ein==='string'?r.ein:J(r.ein||{});if(or){ev({tool_calls:[{index:i,id,type:'function',function:{name:r.name,arguments:''}}]});for(const y of stueck(a,7))ev({tool_calls:[{index:i,function:{arguments:y}}]})}else ev({tool_calls:[{index:i,id,type:'function',function:{name:r.name,arguments:a}}]})});
  ev({content:''},{finish_reason:{laenge:'length',abgelehnt:'content_filter'}[s.ende]||(s.rufe?'tool_calls':'stop')});
  l.push('data: '+J({id:'gen-test',object:'chat.completion.chunk',model:f.modell,choices:[],usage:{prompt_tokens:u.ein??120,completion_tokens:u.aus??40,prompt_tokens_details:{cached_tokens:u.lesen||0},...(or?{cost:u.kosten??.0123,...(s.suche?{server_tool_use_details:{web_search_requests:s.suche.length}}:{})}:{})}})+'\n\n','data: [DONE]\n\n');return l}};
/* Fehler mitten im Strom */
const mitten=(anb,f)=>{const o=meldung(anb,f)[1];return anb==='claude'?`event: error\ndata: ${J(o)}\n\n`:anb==='openai'?`event: error\ndata: ${J({type:'error',code:o.error.code,message:o.error.message,param:null})}\n\n`:anb==='gemini'?`data: ${J(o)}\r\n\r\n`:`data: ${J({id:'gen-test',choices:[{index:0,delta:{content:''},finish_reason:'error'}],...o})}\n\n`};

/* ==================== Eine Anfrage beantworten ==================== → {status,typ,kopf,stuecke:[…],riss,still,warte,langsam} oder 'netz' */
const wem=u=>({'api.anthropic.com':'claude','api.openai.com':'openai','generativelanguage.googleapis.com':'gemini','openrouter.ai':'openrouter',localhost:'lokal','127.0.0.1':'lokal'})[u.hostname]||'';
async function antwort(methode,u,kopf,text){
 const anb=wem(u),json=(status,o,mehr={})=>({status,typ:'application/json',stuecke:[typeof o==='string'?o:J(o)],...mehr}),regel=x=>S.fehler.push(anb+': '+x),key=S.SCHLUESSEL[anb];
 if(!anb){S.fehler.push('fremder Rechner '+u.host);return'netz'}
 if(kopf.referer||kopf.cookie)regel('referer oder cookie mitgeschickt');for(const k of Object.values(S.SCHLUESSEL))if(k&&(u.href.includes(k)||(text||'').includes(k)))regel('Schlüssel in Adresse oder Inhalt');
 for(const h of['x-api-key','authorization','x-goog-api-key'])if(kopf[h]&&h!=={claude:'x-api-key',gemini:'x-goog-api-key'}[anb]&&!(h==='authorization'&&!['claude','gemini'].includes(anb)))regel('falsche Kopfzeile '+h);
 const gab=(kopf['x-api-key']||kopf['x-goog-api-key']||kopf.authorization||'').replace(/^Bearer /,'');
 if(gab!==key&&!(anb==='openrouter'&&/\/models/.test(u.pathname)))return json(...meldung(anb,'schluessel'));
 if(methode==='GET'){
  const naechste=buch[0]?.liste?buch.shift():null;if(naechste?.fehler==='netz')return'netz';if(naechste?.fehler){const[a,b]=meldung(anb,naechste.fehler);return json(a,b)}
  const M=naechste?.modelle||S.MODELLE[anb],p=u.pathname;
  if(anb==='claude'&&p==='/v1/models')return json(200,{data:M.map(id=>({type:'model',id,display_name:id})),has_more:false});
  if(anb==='openai'&&p==='/v1/models'||anb==='lokal'&&p==='/v1/models')return json(200,{object:'list',data:M.map(id=>({id,object:'model'}))});
  if(anb==='gemini'&&p==='/v1beta/models')return json(200,{models:M.map(id=>({name:'models/'+id,displayName:id,supportedGenerationMethods:/embed/.test(id)?['embedContent']:['generateContent','countTokens']}))});
  if(anb==='openrouter'&&p==='/api/v1/key')return json(200,{data:{label:'Test',limit_remaining:5}});
  if(anb==='openrouter'&&p==='/api/v1/models')return json(200,{data:M.map(id=>({id,name:id,pricing:{prompt:'0.000001',completion:'0.000002',input_cache_read:'0.0000001'}}))});
  regel('unbekannte Adresse '+u.href);return json(404,{error:{message:'not found'}})}
 const b=parse(text);if(!obj(b)){regel('Anfrage ist kein JSON');return json(400,{})}
 const pfad={claude:/^\/v1\/messages$/,openai:/^\/v1\/responses$/,gemini:/^\/v1beta\/models\/([^/:]+):streamGenerateContent$/,openrouter:/^\/api\/v1\/chat\/completions$/,lokal:/^\/v1\/chat\/completions$/}[anb].exec(u.pathname);
 if(!pfad||methode!=='POST'){regel('unbekannte Adresse '+u.pathname);return json(404,{})}
 if(kopf['content-type']!=='application/json')regel('content-type');if(anb==='gemini'?u.search!=='?alt=sse':u.search||b.stream!==true)regel('nicht als Strom verlangt');
 const f={anb,modell:pfad[1]?decodeURIComponent(pfad[1]):b.model,leib:b,kopf};Object.assign(f,LESE[LESE[anb]?anb:'chat'](b));const z=f.verlauf.at(-1);f.letzte=z?.text??(z?.antworten||[]).map(a=>a.text).join('\n');
 if(anb==='openai')f.schemas=Object.fromEntries((b.tools||[]).filter(t=>t.strict).map(t=>[t.name,t.parameters]));
 S.fragen.push(f);if(!S.MODELLE[anb].includes(f.modell))return json(...meldung(anb,'modell'));
 const vor=S.fehler.length;REGEL[anb](b,kopf,regel);if(S.fehler.length>vor)return json(...cl(400,'invalid_request_error',S.fehler[vor]));
 let s=buch.length?buch.shift():S.sonst;if(typeof s==='function')s=await s(f);if(!s){regel('Das Drehbuch ist zu Ende');s={text:'Ohne Drehbuch.'}}
 if(s.warte)await new Promise(r=>setTimeout(r,s.warte));if(s.fehler==='netz')return'netz';
 if(s.leib!==undefined)return{status:s.http||200,typ:s.typ||'text/event-stream',stuecke:[].concat(s.leib)};
 if(s.fehler&&s.text===undefined){const[status,o]=meldung(anb,s.fehler);return json(typeof s.fehler==='number'&&s.fehler>=500?s.fehler:status,o,{kopf:s.warten?{'retry-after':String(s.warten)}:{}})}
 let l=STROM[STROM[anb]?anb:'chat'](s,f,b);const halb=s.fehler||s.ende==='abriss'||s.ende==='still';
 if(halb){/* bis kurz hinter das Ende des Textes */const T=stueck(s.text||'').length+2;let i=l.findIndex(x=>/text_delta|output_text\.delta|"content":"[^"]|"text":"[^"]*"\}\]/.test(x));if(i<0)i=l.length;l=l.slice(0,Math.min(l.length-2,i+T-(s.fehler?2:4)));if(s.fehler)l.push(mitten(anb,s.fehler))}
 return{status:200,typ:'text/event-stream; charset=utf-8',stuecke:l,riss:s.ende==='abriss',still:s.ende==='still',langsam:s.langsam||0}}
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*, authorization','access-control-allow-methods':'*','access-control-allow-private-network':'true','access-control-expose-headers':'*'};
S.netz=async(route,u)=>{const q=route.request();
 if(srv&&u.host===srv.host)return route.continue();
 if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:CORS});
 const a=await antwort(q.method(),u,await q.allHeaders(),q.postData());
 try{if(a==='netz')await route.abort('connectionrefused');else await route.fulfill({status:a.status,headers:{...CORS,'content-type':a.typ,...a.kopf},body:a.stuecke.join('')})}catch(_){S.abgebrochen++}};
/* Unbequeme Längen, damit Zeichen, Zeilen und Ereignisse zerteilt ankommen */
const LAENGEN=[1,2,64,3,17,5,200,1,31];
S.start=()=>srv?Promise.resolve(adresse):new Promise(g=>{let zu=0;
 const s=http.createServer((q,r)=>{let t='';q.setEncoding('utf8');q.on('data',x=>t+=x).on('end',async()=>{
  if(q.method==='OPTIONS'){r.writeHead(204,CORS);return r.end()}
  let weg=false;r.on('close',()=>{if(!r.writableFinished){weg=true;if(!r.absicht)S.abgebrochen++}});
  const a=await antwort(q.method,new URL(q.url,'http://localhost'),q.headers,t);if(a==='netz'){r.absicht=true;return r.destroy()}if(weg)return;
  r.writeHead(a.status,{...CORS,'content-type':a.typ,...a.kopf});
  const B=Buffer.from(a.stuecke.join(''));
  for(let i=0;i<B.length&&!weg;){const n=LAENGEN[zu++%LAENGEN.length];r.write(B.subarray(i,i+n));i+=n;if(a.langsam)await new Promise(x=>setTimeout(x,a.langsam));else await new Promise(setImmediate)}
  if(weg||a.still)return;if(a.riss){r.absicht=true;return void setTimeout(()=>r.destroy(),80)}r.end()})});
 s.listen(0,'127.0.0.1',()=>{const p=s.address().port;srv={s,host:'localhost:'+p};adresse=`http://localhost:${p}/v1`;g(adresse)})});
S.halt=()=>new Promise(r=>{if(!srv)return r();srv.s.closeAllConnections();srv.s.close(()=>{srv=null;adresse='http://localhost:11434/v1';r()})});
