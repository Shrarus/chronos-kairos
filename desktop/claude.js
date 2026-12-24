'use strict';
/* Connection to Claude Code on this computer. js/ai.js uses it for the provider “abo”, description: docs/ai.md.
   It starts the unmodified Claude Code that the person installed and signed in to themselves.
   This program signs nobody in, reads no credentials, does not ship Claude Code and changes nothing in it.
   Rules for every call:
   - Nothing from the plan goes into the command line, the environment or a log, because other programs could read those.
     The input goes through stdin, the instructions through a private file that disappears once it has been read.
   - No tool except web search, if it is requested. Never files, commands or MCP, never a switch that turns off confirmations.
   - An empty folder of its own, none of the person's settings, hooks or CLAUDE.md, no stored history.
   - No keys from the environment, so that the subscription really pays. What paid is in the result. */
const{spawn,spawnSync}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{StringDecoder}=require('node:string_decoder');

const MINDESTENS=[2,1,205];/* from this version on Claude Code itself checks answers with a fixed form */
const ZEIT={start:120,ruhe:240,ganz:1800,fassung:25,anmeldung:25,nach:2};/* seconds */
const GRENZEN={zugleich:4,system:4e5,eingabe:4e6,stuecke:3000,schema:28000,zeile:16e6,text:2e6,fehler:20000};
const STUFEN=['low','medium','high','xhigh','max'];
const objekt=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const zahl=n=>Number.isFinite(n)&&n>0?n:0;
const kuerze=(t,n)=>{t=String(t??'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-2).replace(/\s\S*$/,'')+' …':t};
const fehler=(art,grund,text,mehr)=>({ok:false,art,grund,text,...mehr});

/* ==================== Environment ==================== */
/* Removed: everything that points Claude Code to other credentials, reveals a surrounding session or comes from Electron and AppImage.
   Kept: what people use to set up their own Claude Code, that is the folder, a separate sign-in for scripts, certificates, proxy. */
const FORT=/^(ANTHROPIC|CLAUDE|CCR_|ELECTRON|BUN_|MCP_|NODE_OPTIONS$|NODE_PATH$|NODE_CHANNEL|MAX_THINKING_TOKENS$|APPIMAGE$|APPDIR$|ARGV0$|OWD$|CHROME_DESKTOP$|PORTABLE_EXECUTABLE)/i;
const BLEIBT=/^CLAUDE_(CONFIG_DIR|CODE_(OAUTH_TOKEN|GIT_BASH_PATH|CERT_STORE|CLIENT_CERT|CLIENT_KEY|CLIENT_KEY_PASSPHRASE|PROXY_RESOLVES_HOSTS))$/i;
const SETZT={CLAUDE_CODE_DISABLE_ATTACHMENTS:'1',/* otherwise “@/path” in a text would be replaced with the content of the file */
 CLAUDE_CODE_DISABLE_CLAUDE_MDS:'1',CLAUDE_CODE_DISABLE_AUTO_MEMORY:'1',CLAUDE_CODE_SKIP_PROMPT_HISTORY:'1',CLAUDE_CODE_DISABLE_TERMINAL_TITLE:'1',CLAUDE_CODE_MAX_RETRIES:'4',MAX_STRUCTURED_OUTPUT_RETRIES:'3'};
const pfadName=(env,win)=>win?Object.keys(env).find(k=>k.toUpperCase()==='PATH')||'Path':'PATH';
function umgebung(env,{plattform,vorn='',still=true}){
 const win=plattform==='win32',trenn=win?';':':',e={},app=env.APPDIR||'';
 for(const k of Object.keys(env))if(!FORT.test(k)||BLEIBT.test(k))e[k]=env[k];
 /* An AppImage puts its own folder into these lists. Other programs should not load anything from there. */
 if(app)for(const k of['PATH','LD_LIBRARY_PATH','XDG_DATA_DIRS','GSETTINGS_SCHEMA_DIR'])if(e[k]){const l=e[k].split(':').filter(x=>x&&x!==app&&!x.startsWith(app+'/'));if(l.length)e[k]=l.join(':');else delete e[k]}
 const p=pfadName(e,win);if(vorn)e[p]=[vorn,...String(e[p]||'').split(trenn).filter(x=>x&&x!==vorn)].join(trenn);
 return still?{...e,...SETZT}:e}

/* ==================== Find Claude Code ==================== */
/* A program from the start menu often has a shorter search path than a terminal. So the places the usual installers use come after it. */
function orte({env,plattform,heim,liste=o=>{try{return fs.readdirSync(o)}catch(_){return[]}}}){
 const win=plattform==='win32',P=win?path.win32:path.posix,L=[],namen=win?['claude.exe','claude.cmd']:['claude'];
 const ordner=(...o)=>{if(o.every(Boolean)){const d=P.join(...o);if(P.isAbsolute(d))for(const n of namen)L.push(P.join(d,n))}};
 for(const d of String(env[pfadName(env,win)]||'').split(win?';':':')){const o=d.trim().replace(/^"(.*)"$/,'$1');
  if(!o||!P.isAbsolute(o)||win&&/\\Microsoft\\WindowsApps\\?$/i.test(o))continue;/* at most the Claude app is there */ordner(o)}
 ordner(heim,'.local','bin');
 if(win){
  const lokal=env.LOCALAPPDATA||P.join(heim,'AppData','Local'),roam=env.APPDATA||P.join(heim,'AppData','Roaming'),pakete=P.join(lokal,'Microsoft','WinGet','Packages');
  ordner(lokal,'Microsoft','WinGet','Links');for(const p of liste(pakete))if(/^Anthropic\.ClaudeCode/i.test(p))ordner(pakete,p);
  ordner(roam,'npm');ordner(env.PNPM_HOME||P.join(lokal,'pnpm'));ordner(heim,'.bun','bin');ordner(env.VOLTA_HOME||P.join(lokal,'Volta'),'bin');ordner(heim,'scoop','shims')
 }else{
  ordner(heim,'.claude','local');ordner(heim,'.npm-global','bin');ordner(heim,'.npm-packages','bin');ordner(env.PNPM_HOME||P.join(heim,'.local','share','pnpm'));
  ordner(heim,'.bun','bin');ordner(env.VOLTA_HOME||P.join(heim,'.volta'),'bin');ordner(heim,'.asdf','shims');ordner(heim,'.local','share','mise','shims');
  const nvm=P.join(env.NVM_DIR||P.join(heim,'.nvm'),'versions','node');for(const v of liste(nvm).sort().reverse())ordner(nvm,v,'bin');
  const fnm=P.join(heim,'.local','share','fnm','node-versions');for(const v of liste(fnm).sort().reverse())ordner(fnm,v,'installation','bin');
  ordner('/usr/local/bin');ordner('/usr/bin');ordner('/opt/claude-code/bin');ordner('/home/linuxbrew/.linuxbrew/bin');ordner('/snap/bin')}
 return[...new Set(L)]}
/* On Windows npm creates a small .cmd file. Starting it would mean putting a shell in between. Instead we read in it what it starts. */
function ziel(datei){
 let t='';try{t=fs.readFileSync(datei,'utf8').slice(0,20000)}catch(_){return null}
 const l=[...t.matchAll(/"(?:%~dp0|%dp0%)[\\/]?([^"%\r\n]+?\.(?:exe|[cm]?js))"/gi)].map(m=>path.resolve(path.dirname(datei),m[1].replace(/\\/g,path.sep))).filter(p=>!/^node\.exe$/i.test(path.basename(p)));
 return l.length&&da(l[l.length-1])?l[l.length-1]:null}
const da=p=>{try{return fs.statSync(p).isFile()}catch(_){return false}};
const stempel=p=>{try{const s=fs.statSync(p);return s.size+' '+s.mtimeMs}catch(_){return''}};
const mindestens=f=>{const a=f.split('.').map(Number);for(let i=0;i<3;i++)if(a[i]!==MINDESTENS[i])return a[i]>MINDESTENS[i];return true};

/* ==================== Input ==================== */
/* Second safeguard besides CLAUDE_CODE_DISABLE_ATTACHMENTS: an @ in front of something that looks like a path loses its meaning. */
const entschaerft=t=>String(t).replace(/(^|[^\p{L}\p{N}_.+-])@(?=["'~\\/]|[^\s@]*[\\/:]|[^\s@]*\.\p{L})/gu,'$1@ ');
function putze(a){
 if(!objekt(a)||!Number.isSafeInteger(a.nr)||a.nr<0)return null;
 const stuecke=(Array.isArray(a.eingabe)?a.eingabe:[a.eingabe]).filter(t=>typeof t==='string'&&t.trim());
 if(!stuecke.length||stuecke.length>GRENZEN.stuecke||stuecke.reduce((n,t)=>n+t.length,0)>GRENZEN.eingabe)return null;
 if(typeof a.system!=='string'||a.system.length>GRENZEN.system)return null;
 if(a.modell&&!(typeof a.modell==='string'&&/^[a-z][\w.:[\]-]{0,79}$/i.test(a.modell)))return null;
 if(a.form!=null&&!objekt(a.form))return null;
 let form='';if(a.form){form=JSON.stringify(a.form);if(form.length+(form.match(/["\\]/g)||[]).length>GRENZEN.schema)return null}
 const eingabe=stuecke.map(entschaerft);if(/^\s*[/!#@]/.test(eingabe[0]))eingabe[0]='Input:\n'+eingabe[0];
 return{nr:a.nr,system:a.system,eingabe,modell:a.modell||'',stufe:STUFEN.includes(a.stufe)?a.stufe:'',suche:Math.min(20,Math.max(0,Math.floor(+a.suche||0))),form}}
function argumente(A,datei){
 return['-p','--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages',
  '--strict-mcp-config','--setting-sources','','--disable-slash-commands','--no-session-persistence','--system-prompt-file',datei,
  '--tools',A.suche?'WebSearch':'',...(A.suche?['--allowedTools','WebSearch']:[]),
  ...(A.form?['--json-schema',A.form]:[]),...(A.modell?['--model',A.modell]:[]),...(A.stufe?['--effort',A.stufe]:[]),
  '--max-turns',String(A.suche+(A.form?5:2))]}
const nachricht=A=>JSON.stringify({type:'user',message:{role:'user',content:A.eingabe.map(text=>({type:'text',text}))},parent_tool_use_id:null,session_id:''})+'\n';

/* ==================== Read the output ====================
   One line is one event. Text arrives in pieces (stream_event) and then once more in full (assistant).
   Every message to the page gives the position in the whole text as “von”. If Claude Code starts over after a break, this overwrites instead of appending. */
const VERBOTEN=/^(Bash|PowerShell|Read|Write|Edit|MultiEdit|NotebookEdit|Glob|Grep|LS|WebFetch|Task|Agent|Skill|mcp__)/;
const ANTWORT='StructuredOutput';
function grenzeAus(i,jetzt=Date.now()){
 if(!objekt(i))return null;const u=objekt(i.unifiedWindows)?i.unifiedWindows:{};
 const f=x=>objekt(x)&&Number.isFinite(x.utilization)?{anteil:Math.min(1,Math.max(0,x.utilization)),bis:zahl(x.resetsAt)*1000}:null;
 return{status:String(i.status||''),fenster:String(i.rateLimitType||''),bis:zahl(i.resetsAt)*1000,fuenf:f(u.five_hour),woche:f(u.seven_day),zusatz:i.isUsingOverage===true,zeit:jetzt}}
function leser(A,melde){
 const Z={angefangen:false,fertig:false,quelle:'',modell:'',text:'',daten:null,funde:[],suchen:[],grenze:null,meldung:null,ergebnis:null,verboten:'',versuch:0};
 let fest='',M=null,imText=false,json='',bau='',nachDaten=false;const gesehen=new Set();
 /* Two pieces of text in the same answer are separated by a paragraph */
 const naht=t=>t&&!/\n\s*$/.test(t)?t+'\n\n':t;
 const gib=t=>{if(!t)return;const von=Z.text.length;Z.text+=t;melde({art:'text',von,text:t})};
 function strom(e){
  if(e.type==='message_start'){
   if(M&&!M.zu&&Z.text!==fest){Z.text=fest;melde({art:'text',von:fest.length,text:''})}
   M={id:e.message?.id||'',zu:false};if(M.id)gesehen.add(M.id);if(e.message?.model)Z.modell=e.message.model;imText=false;json='';return}
  if(e.type==='content_block_start'){
   const b=e.content_block||{};imText=b.type==='text';json='';bau='';
   if(b.type==='thinking'||b.type==='redacted_thinking')melde({art:'stand',was:'denkt'});
   if(b.type==='tool_use'){bau=String(b.name||'');if(bau===ANTWORT){nachDaten=true;melde({art:'daten',von:0,text:''})}}
   if(imText&&!nachDaten&&Z.text){const v=naht(Z.text).slice(Z.text.length);if(v)gib(v)}
   if(imText&&!nachDaten)gib(b.text||'');return}
  if(e.type==='content_block_delta'){
   const d=e.delta||{};
   if(d.type==='text_delta'&&!nachDaten)gib(String(d.text||''));
   if(d.type==='input_json_delta'&&bau===ANTWORT&&d.partial_json){melde({art:'daten',von:json.length,text:d.partial_json});json+=d.partial_json}
   return}
  if(e.type==='message_delta'){if(e.delta?.stop_reason)Z.stop=e.delta.stop_reason;return}
  if(e.type==='message_stop'&&M){M.zu=true;fest=Z.text}}
 function ganz(o){
  const m=o.message||{},inhalt=Array.isArray(m.content)?m.content:[];
  if(o.error||o.is_api_error_message||m.model==='<synthetic>'){
   Z.meldung={art:String(o.error||''),code:String(o.api_error||''),status:o.api_error_status||0,text:inhalt.map(c=>c?.type==='text'?c.text:'').join(' ').trim()};return}
  for(const c of inhalt){
   if(c?.type==='text'&&c.text&&m.id&&!gesehen.has(m.id)&&!nachDaten){if(Z.text)gib(naht(Z.text).slice(Z.text.length));gib(c.text);fest=Z.text}
   if(c?.type!=='tool_use')continue;
   if(c.name===ANTWORT){nachDaten=true;if(objekt(c.input))Z.letzteDaten=c.input}
   else if(c.name==='WebSearch'){const q=kuerze(c.input?.query,200);if(q&&!Z.suchen.includes(q))Z.suchen.push(q);melde({art:'stand',was:'sucht',text:q})}
   else Z.verboten=String(c.name)}}
 function suchergebnis(o){
  const n=(t,u)=>{if(typeof u==='string'&&/^https?:\/\//.test(u)&&u.length<2000&&Z.funde.length<60&&!Z.funde.some(q=>q.url===u))Z.funde.push({titel:kuerze(t,200)||u,url:u})};
  const r=o.tool_use_result;if(objekt(r)&&Array.isArray(r.results)){for(const x of r.results)for(const q of Array.isArray(x?.content)?x.content:[])n(q?.title,q?.url);return}
  /* older versions: only the text for the model */
  for(const c of Array.isArray(o.message?.content)?o.message.content:[])if(c?.type==='tool_result'){const t=typeof c.content==='string'?c.content:(Array.isArray(c.content)?c.content:[]).map(x=>x?.text||'').join('\n');
   const m=/^Links: (\[.*\])\s*$/m.exec(t);if(m)try{for(const q of JSON.parse(m[1]))n(q?.title,q?.url)}catch(_){}}}
 return{Z,ereignis(o){
  if(!objekt(o))return;
  if(o.type==='system'&&o.subtype==='init'){
   Z.angefangen=true;Z.quelle=String(o.apiKeySource||'');Z.modell=String(o.model||'');
   const v=(Array.isArray(o.tools)?o.tools:[]).find(t=>VERBOTEN.test(t));if(v)Z.verboten=String(v);melde({art:'stand',was:'denkt'})}
  else if(o.type==='system'&&o.subtype==='thinking_tokens')melde({art:'stand',was:'denkt'});
  else if(o.type==='system'&&o.subtype==='api_retry'){Z.versuch=zahl(o.attempt);melde({art:'stand',was:'wartet',text:o.error_status?'Overloaded, trying again':'No connection, trying again'})}
  else if(o.type==='stream_event'&&objekt(o.event)&&!o.parent_tool_use_id){Z.gesendet=true;strom(o.event)}
  else if(o.type==='assistant'&&!o.parent_tool_use_id)ganz(o);
  else if(o.type==='user')suchergebnis(o);
  else if(o.type==='rate_limit_event'){const g=grenzeAus(o.rate_limit_info);if(g&&(g.fuenf||g.woche||g.bis)){Z.grenze=g;melde({art:'grenze',grenze:g})}}
  else if(o.type==='result'){Z.fertig=true;Z.ergebnis=o;if(objekt(o.structured_output))Z.daten=o.structured_output}}}}

/* ==================== Errors ==================== */
/* Times the way the person reads them: today only the time, otherwise with the day */
function wann(ms,jetzt=Date.now()){
 if(!ms)return'';const d=new Date(ms),h=new Date(jetzt),zeit=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
 const TAG=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],tage=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(h.getFullYear(),h.getMonth(),h.getDate()))/864e5);
 return tage<=0?`at ${zeit}`:tage===1?`tomorrow at ${zeit}`:`on ${TAG[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}, at ${zeit}`}
const HILFE={
 fehlt:'Claude Code is not installed on this computer. “Connection” shows how to install it.',
 abgemeldet:'Claude Code is not signed in yet. Open Claude Code and sign in there with your Claude account.',
 abgelaufen:'Your sign-in to Claude Code is no longer valid. Open Claude Code and sign in there again.',
 alt:'Your Claude Code is too old for this feature. Enter “claude update” in a terminal, then try again.',
 kaputt:'Claude Code is installed but does not start. Install it again. The steps are under “Connection”.'};
function deute({Z,stderr='',code=0,modell='',jetzt=Date.now()}){
 const m=Z.meldung||{},r=Z.ergebnis||{},status=+(m.status||r.api_error_status)||0,art=m.art||'',c=String(m.code||r.api_error||''),text=String(m.text||r.result||(Array.isArray(r.errors)?r.errors.join(' '):'')||''),alles=text+' '+stderr,g=Z.grenze;
 const F=(a,grund,t,mehr)=>fehler(a,grund,t,{status,...mehr});
 if(!Z.angefangen&&/unknown (option|argument|command)/i.test(stderr)||/version \S+ or newer is required/i.test(text))return F('schluessel','alt',HILFE.alt);
 if(c==='no_credential'||/not logged in|please run \/login/i.test(text)&&!/expired|revoked|invalid/i.test(text))return F('schluessel','abgemeldet',HILFE.abgemeldet);
 if(art==='oauth_org_not_allowed'||/disabled Claude subscription access|can't use your Claude subscription|account_on_hold|account is on hold/i.test(alles+c))
  return F('schluessel','gesperrt','Claude Code cannot use your subscription right now. Usually it has ended or a payment is due. You can check on claude.ai under Settings, Billing.');
 if(art==='authentication_failed'||status===401)return F('schluessel','abgelaufen',HILFE.abgelaufen);
 if(/spend(ing)? limit/i.test(text))return F('guthaben','ausgaben','Your Claude account has reached its spending limit. You can change it on claude.ai under Settings, Usage.');
 if(art==='billing_error'||status===402||/credit balance|usage credits?|extra usage/i.test(text)&&!/limit/i.test(text))return F('guthaben','guthaben','This model or this account needs extra credit from Anthropic. Choose another model under “Connection”.');
 if(c==='usage_limit_reached'||art==='rate_limit'&&g?.status==='rejected'&&g.bis||/hit your .*limit|usage limit reached/i.test(text)){
  const bis=g?.bis||0,w=wann(bis,jetzt),weiter=w?` You can continue ${w}.`:' You can continue once it resets.',f=g?.fenster||'';
  const name=/opus/.test(f)?'Opus':/sonnet/.test(f)?'Sonnet':/fable/.test(f)?'Fable':(/hit your (Opus|Sonnet|Haiku|Fable) limit/i.exec(text)||[])[1]||'';
  if(name)return F('guthaben','modellgrenze',`Your subscription has reached its limit for ${name}.${weiter} With another model you may be able to continue right away.`,{bis});
  if(f==='seven_day'||/weekly/i.test(text))return F('guthaben','woche',`Your subscription has reached its weekly limit.${weiter}`,{bis});
  return F('guthaben','fuenf',`Your subscription has reached its five-hour limit.${weiter}`,{bis})}
 if(status===429||art==='rate_limit')return F('viel','viel','Anthropic is not accepting more requests right now. This has nothing to do with your plan limits. Try again in a few minutes.');
 if(c==='connection_failed'||/unable to connect|can't reach|connection (refused|error|timed out)|ECONN|ENOTFOUND|ETIMEDOUT|certificate/i.test(text))
  return F('netz','netz','Claude Code cannot reach Anthropic. Check your internet connection. On a company network, a proxy or a firewall may be blocking the address.');
 if(status===529||status>=500||art==='overloaded'||/overloaded/i.test(text))return F('ueberlastet','ueberlastet','Anthropic is overloaded or has a disruption right now. Try again in a few minutes or use another model.');
 if(status===404||art==='model_not_found'||/not available with|issue with the selected model|does not exist/i.test(text))return F('modell','modell',`The model ${modell?`“${modell}” `:''}is not part of your subscription. Choose another one under “Connection”.`);
 if(status===413||/prompt is too long|too large|context window/i.test(text))return F('anfrage','lang','The request is too large for this model. Start a new chat or include less of your plan.');
 if(/usage policy|unable to respond to this request|safeguards/i.test(text))return F('anfrage','abgelehnt','Anthropic’s safety system stopped the answer. Rephrase the question or use another model.',{abgelehnt:true});
 if(r.subtype==='error_max_turns')return F('anfrage','runden','Claude Code took too many turns and was stopped. Ask the question again or make it narrower.');
 if(!Z.fertig&&!text)return F('netz','ende',`Claude Code quit in the middle of its work${code?` (exit code ${code})`:''}. Try again.${stderr.trim()?` Message: “${kuerze(stderr,160)}”`:''}`);
 return F('anfrage','unbekannt',`Claude Code reports an error${text?`: “${kuerze(text,200)}”`:'.'}`)}

/* ==================== Processes ==================== */
function werkbank({plattform=process.platform,env=process.env,heim=os.homedir(),ordner,zeit={},starte=spawn,wo=orte}){
 const win=plattform==='win32',T={...ZEIT,...zeit},LAUF=new Map(),leer=path.join(ordner,'leer'),ablage=path.join(ordner,'auftrag');
 let fund=null,sucht=null,letzte=null,grenze=null,zahlt='';

 /* End everything that belongs to this call. On Linux every call is a group of its own, on Windows taskkill clears the whole tree. */
 const taskkill=path.win32.join(env.SystemRoot||env.SYSTEMROOT||'C:\\Windows','System32','taskkill.exe');
 function beende(k,sofort){
  if(!k?.pid)return;
  if(win){if(k.exitCode!==null)return;const a=['/pid',String(k.pid),'/T','/F'],o={windowsHide:true,stdio:'ignore'};
   if(sofort)spawnSync(taskkill,a,{...o,timeout:4000});else spawn(taskkill,a,o).on('error',()=>k.kill());return}
  const alle=s=>{try{process.kill(-k.pid,s)}catch(_){}};
  if(sofort)return alle('SIGKILL');alle('SIGTERM');setTimeout(()=>alle('SIGKILL'),1500).unref()}
 const anfang=(w,args,o)=>starte(w.kommando,[...w.vor,...args],{cwd:leer,windowsHide:true,shell:false,detached:!win,stdio:['pipe','pipe','pipe'],...o});

 /* Short call without input: version and sign-in */
 const kurz=(w,args,sek)=>new Promise(gut=>{
  let k,aus='',err='',fertig=false;const ende=(code,grund='')=>{if(fertig)return;fertig=true;clearTimeout(t);gut({code,aus,err,grund})};
  const t=setTimeout(()=>{beende(k);ende(-1,'zeit')},sek*1000);
  try{k=anfang(w,args,{env:umgebung(env,{plattform,vorn:path.dirname(w.datei)})})}catch(e){return ende(-1,e.code||'start')}
  k.stdin.on('error',()=>{});k.stdin.end();k.stdout.setEncoding('utf8');k.stderr.setEncoding('utf8');
  k.stdout.on('data',d=>{if(aus.length<2e5)aus+=d});k.stderr.on('data',d=>{if(err.length<2e4)err+=d});
  k.on('error',e=>ende(-1,e.code||'start'));k.on('close',c=>ende(c))});

 function aufbau(datei){
  if(!win||!/\.cmd$/i.test(datei))return{datei,kommando:datei,vor:[]};
  const z=ziel(datei);if(!z)return null;if(/\.exe$/i.test(z))return{datei,kommando:z,vor:[]};
  const p=[path.dirname(datei),...String(env[pfadName(env,true)]||'').split(';')].filter(d=>d&&path.isAbsolute(d)).map(d=>path.join(d,'node.exe')).find(da);
  return p?{datei,kommando:p,vor:[z]}:null}
 async function suche(){
  let alt=null,kaputt=null;fs.mkdirSync(leer,{recursive:true,mode:0o700});const schon=new Set();
  for(const datei of wo({env,plattform,heim})){
   if(!da(datei))continue;let echt=datei;try{echt=fs.realpathSync(datei)}catch(_){}
   if(schon.has(echt))continue;schon.add(echt);
   const w=aufbau(datei);if(!w){kaputt=kaputt||{datei};continue}
   const r=await kurz(w,['--version'],T.fassung),m=/^\s*(\d+\.\d+\.\d+)\S*\s+\(Claude Code\)/.exec(r.aus);
   if(!m){kaputt=kaputt||{datei};continue}
   const f={...w,fassung:m[1],stempel:stempel(datei)};if(mindestens(m[1]))return f;alt=alt||{...f,alt:true}}
  return alt||(kaputt?{...kaputt,kaputt:true}:null)}
 function finde(frisch){
  if(fund&&!fund.alt&&!fund.kaputt&&!frisch&&stempel(fund.datei)===fund.stempel)return Promise.resolve(fund);
  return sucht=sucht||suche().then(f=>fund=f,()=>fund=null).finally(()=>{sucht=null})}

 /* Is anyone signed in? Claude Code itself says so. Only what the page shows is kept from the answer: no address, no organization. */
 async function anmeldung(w){
  for(const vor of[['--setting-sources',''],[]]){
   const r=await kurz(w,[...vor,'auth','status'],T.anmeldung);let o=null;try{o=JSON.parse(r.aus)}catch(_){}
   if(!objekt(o))continue;
   const m=String(o.authMethod||''),erste=!o.apiProvider||o.apiProvider==='firstParty',plan=String(o.subscriptionType||'').toLowerCase();
   return{angemeldet:o.loggedIn===true,art:o.loggedIn!==true?'':erste&&(m==='claude.ai'||m==='oauth_token')?'abo':/^api_key/.test(m)?'schluessel':'andere',abo:/^[a-z_]{2,20}$/.test(plan)?plan:''}}
  return null}
 async function stand({frisch=false}={}){
  if(!frisch&&letzte&&Date.now()-letzte.zeit<60000)return{...letzte.wert,grenze,zahlt};
  const f=await finde(frisch),wert={da:!!f,pfad:f?.datei||'',fassung:f?.fassung||'',angemeldet:false,art:'',abo:'',grund:'',fehler:''};
  const sag=g=>{wert.grund=g;wert.fehler=HILFE[g]};
  if(!f)sag('fehlt');else if(f.kaputt)sag('kaputt');
  else{const a=await anmeldung(f);
   if(a)Object.assign(wert,a);
   if(f.alt)sag('alt');else if(!a)sag('kaputt');else if(!a.angemeldet)sag('abgemeldet')}
  letzte={zeit:Date.now(),wert};return{...wert,grenze,zahlt}}

 /* Leftovers of a crash: the folder belongs to this program alone, and only one instance runs at a time */
 function raeume(){try{fs.rmSync(ablage,{recursive:true,force:true,maxRetries:2})}catch(_){}}

 async function frag(roh,melde=()=>{}){
  const A=putze(roh);if(!A)return fehler('anfrage','form','This request is too large or does not have the right form.');
  if(LAUF.has(A.nr))return fehler('anfrage','form','This request is already running.');
  if(LAUF.size>=GRENZEN.zugleich)return fehler('viel','zugleich','Several requests are already running through Claude Code. Wait until one is done.');
  const L={kind:null,halt:'',ende:null};LAUF.set(A.nr,L);let ort='';
  const abgebrochen=()=>fehler('abbruch','abbruch','Canceled.');
  try{
   const w=await finde();if(L.halt)return abgebrochen();
   if(!w)return fehler('schluessel','fehlt',HILFE.fehlt);if(w.kaputt)return fehler('schluessel','kaputt',HILFE.kaputt);if(w.alt)return fehler('schluessel','alt',HILFE.alt);
   fs.mkdirSync(ablage,{recursive:true,mode:0o700});ort=fs.mkdtempSync(path.join(ablage,'a-'));
   const datei=path.join(ort,'auftrag.txt');fs.writeFileSync(datei,A.system||' ',{mode:0o600,flag:'wx'});
   return await new Promise(gut=>{
    const R=leser(A,x=>{if(!L.halt)try{melde({nr:A.nr,...x})}catch(_){}}),Z=R.Z,dec=new StringDecoder('utf8');
    let k,rest='',zuLang=false,err='',uhr=0,ganz=0,geduld=0,fertig=false,dateiDa=true,ausgang=0;
    const datenWeg=()=>{if(dateiDa){dateiDa=false;fs.rm(ort,{recursive:true,force:true,maxRetries:3},()=>{})}};
    const ergebnis=()=>{
     if(L.halt==='abbruch')return abgebrochen();
     if(L.halt==='still')return fehler('netz','still',`Claude Code sent nothing for ${geduld>=90?Math.round(geduld/60)+' minutes':geduld+' seconds'} and was stopped. Try again or choose a faster level.`);
     if(L.halt==='lange')return fehler('anfrage','lange','The answer took too long and was stopped. Make the question narrower or choose a faster level.');
     if(L.halt==='werkzeug')return fehler('anfrage','werkzeug','Claude Code tried to use a tool that is not allowed here. The request was stopped.');
     if(L.halt==='gross')return fehler('anfrage','gross','The answer was far too long and was stopped.');
     if(L.halt==='start')return fehler('schluessel','kaputt',HILFE.kaputt);
     const r=Z.ergebnis,nurSuche=r?.subtype==='error_max_turns'&&A.suche&&Z.text.trim();
     if(!r||r.is_error&&r.subtype!=='error_max_structured_output_retries'&&!nurSuche)return deute({Z,stderr:err,code:ausgang,modell:A.modell});
     const u=objekt(r.usage)?r.usage:{},M=objekt(r.modelUsage)?Object.values(r.modelUsage):[],stop=String(r.stop_reason||Z.stop||'');
     const formFehlt=!!A.form&&!Z.daten;
     return{ok:true,text:Z.text.trim(),daten:Z.daten,ende:stop==='refusal'?'abgelehnt':stop==='max_tokens'||stop==='model_context_window_exceeded'||nurSuche?'laenge':formFehlt?'schema':'fertig',modell:Z.modell,funde:Z.funde,suchen:Z.suchen,
      nutzung:{ein:zahl(u.input_tokens)+zahl(u.cache_read_input_tokens)+zahl(u.cache_creation_input_tokens),lesen:zahl(u.cache_read_input_tokens),schreiben:zahl(u.cache_creation_input_tokens),aus:zahl(u.output_tokens),suchen:M.reduce((n,m)=>n+zahl(m?.webSearchRequests),0)||Z.suchen.length,dollar:zahl(r.total_cost_usd)}}};
    const schluss=()=>{if(fertig)return;fertig=true;clearTimeout(uhr);clearTimeout(ganz);datenWeg();
     const e=ergebnis();if(Z.grenze)grenze=Z.grenze;
     const bez=!Z.angefangen?'':Z.grenze?.zusatz?'zusatz':Z.quelle&&Z.quelle!=='none'?'schluessel':Z.grenze?'abo':'';if(bez)zahlt=bez;
     if(['abgemeldet','abgelaufen','gesperrt','kaputt'].includes(e.grund))letzte=null;
     gut({...e,zahlt:bez,grenze:Z.grenze,...(e.ok?{}:{teil:Z.text})})};
    const halt=grund=>{if(L.halt||fertig)return;L.halt=grund;beende(k);schluss()};L.ende=halt;
    const stell=s=>{geduld=s;clearTimeout(uhr);uhr=setTimeout(()=>halt('still'),s*1000)};
    const zeile=z=>{if(!z.trim())return;let o;try{o=JSON.parse(z)}catch(_){return}
     R.ereignis(o);if(Z.gesendet)datenWeg();if(Z.verboten)return halt('werkzeug');if(Z.text.length>GRENZEN.text)return halt('gross');
     if(Z.fertig){setTimeout(()=>beende(k),T.nach*1000).unref();schluss()}};
    const lies=t=>{for(let i;(i=t.indexOf('\n'))>=0;){const z=rest+t.slice(0,i);rest='';t=t.slice(i+1);if(!zuLang)zeile(z);zuLang=false;if(fertig)return}
     if(zuLang)return;rest+=t;if(rest.length>GRENZEN.zeile){rest='';zuLang=true}};
    try{k=L.kind=anfang(w,argumente(A,datei),{env:umgebung(env,{plattform,vorn:path.dirname(w.datei)})})}catch(_){return halt('start')}
    stell(T.start);ganz=setTimeout(()=>halt('lange'),T.ganz*1000);
    k.on('error',()=>halt('start'));k.stdin.on('error',()=>{});
    k.stdout.on('data',d=>{if(fertig)return;stell(T.ruhe);lies(dec.write(d))});
    k.stderr.setEncoding('utf8');k.stderr.on('data',d=>{if(err.length<GRENZEN.fehler)err+=d});
    k.on('exit',c=>{ausgang=c||0;setTimeout(()=>schluss(),1500).unref()});
    k.on('close',()=>{if(!fertig){lies(dec.end()+'\n');schluss()}});
    k.stdin.end(nachricht(A))})
  }catch(e){return fehler('anfrage','ablage',`The request could not be prepared. Is there still space on the drive? (${kuerze(e.code||'Error',40)})`)}
  finally{LAUF.delete(A.nr);if(ort)fs.rm(ort,{recursive:true,force:true,maxRetries:3},()=>{})}}
 function abbruch(nr){const L=LAUF.get(nr);if(!L)return false;if(L.ende)L.ende('abbruch');else L.halt='abbruch';return true}
 const alle=()=>{for(const nr of[...LAUF.keys()])abbruch(nr)};
 /* When quitting there is no time to be gentle */
 function ende(){for(const L of LAUF.values()){const k=L.kind;L.halt=L.halt||'abbruch';beende(k,true)}raeume()}

 /* ==================== Terminal ==================== */
 /* “start” opens Claude Code itself, where the person signs in. “leer” only opens a terminal for the install command. */
 async function terminal(was){
  const w=was==='start'?await finde():null;if(was==='start'&&(!w||w.kaputt))return{ok:false,text:w?HILFE.kaputt:HILFE.fehlt};
  fs.mkdirSync(leer,{recursive:true,mode:0o700});
  const e=umgebung(env,{plattform,vorn:w?path.dirname(w.datei):'',still:false}),cwd=w?leer:heim;
  for(const[k,a,verbatim]of terminals({plattform,env,w})){
   const ok=await new Promise(gut=>{
    let p;try{p=starte(k,a,{cwd,env:e,stdio:'ignore',detached:!win,windowsHide:true,shell:false,windowsVerbatimArguments:!!verbatim})}catch(_){return gut(false)}
    /* Whatever still runs after a short time or came back without an error has opened a window */
    const t=setTimeout(()=>gut(true),1200);p.on('error',()=>{clearTimeout(t);gut(false)});p.on('exit',c=>{clearTimeout(t);gut(c===0)});p.unref()});
   if(ok){letzte=null;return{ok:true}}}
  return{ok:false,text:'No terminal could be opened. Open one yourself and enter the command there.'}}

 raeume();
 return{stand,frag,abbruch,alle,ende,terminal,finde}}

function terminals({plattform,env,w}){
 if(plattform==='win32'){
  /* “start” gives the window its own console. The location of Claude Code comes first in the search path, so the name is enough here and no path has to be escaped. */
  const cmd=path.win32.join(env.SystemRoot||env.SYSTEMROOT||'C:\\Windows','System32','cmd.exe');
  return[[cmd,w?['/d','/c','start','""','cmd.exe','/d','/k','claude']:['/d','/c','start','""','powershell.exe','-NoLogo','-NoExit'],true]]}
 const b=w?[w.kommando,...w.vor]:[],mit=(k,...vor)=>[k,b.length?[...vor,...b]:[]],l=[];
 if(env.TERMINAL&&/^[\w./-]+$/.test(env.TERMINAL))l.push(mit(env.TERMINAL,'-e'));
 l.push(mit('xdg-terminal-exec'),mit('x-terminal-emulator','-e'),mit('konsole','-e'),mit('gnome-terminal','--'),mit('ptyxis','--'),mit('kgx','--'),mit('alacritty','-e'),mit('kitty'),mit('foot'),mit('ghostty','-e'),mit('wezterm','start','--'),
  mit('xfce4-terminal','-x'),mit('tilix','-e'),mit('mate-terminal','-x'),mit('terminator','-x'),mit('lxterminal','-e'),mit('qterminal','-e'),mit('xterm','-e'));
 return l}

/* ==================== Connection to main.js ==================== */
/* darf(e) is only true for the main frame of app://kairos/ */
function verbinde({ipcMain,app,darf}){
 const B=werkbank({ordner:path.join(app.getPath('userData'),'claude')}),bewacht=new WeakSet();
 /* If the page reloads or crashes or the window closes, nobody is waiting for an answer any more */
 const wache=w=>{if(bewacht.has(w))return;bewacht.add(w);w.on('destroyed',B.alle);w.on('render-process-gone',B.alle);w.on('did-start-navigation',e=>{if(e.isMainFrame&&!e.isSameDocument)B.alle()})};
 const nur=f=>(e,...a)=>{if(!darf(e))throw Error('No access');wache(e.sender);return f(e.sender,...a)};
 ipcMain.handle('claude:stand',nur((_,o)=>B.stand({frisch:o?.frisch===true})));
 ipcMain.handle('claude:frag',nur((w,a)=>B.frag(a,x=>{if(!w.isDestroyed())w.send('claude:ereignis',x)})));
 ipcMain.handle('claude:abbruch',nur((_,nr)=>B.abbruch(nr)));
 ipcMain.handle('claude:terminal',nur((_,was)=>B.terminal(was==='leer'?'leer':'start')));
 app.on('will-quit',B.ende);
 return B}

module.exports={verbinde,intern:{werkbank,umgebung,orte,ziel,putze,argumente,nachricht,leser,deute,wann,terminals,entschaerft,mindestens,grenzeAus}};
