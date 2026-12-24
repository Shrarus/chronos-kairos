'use strict';
/* Tests desktop/claude.js with an imitation of Claude Code, on Windows as on Linux, without a sign-in and without a network.
   Usage: node desktop/tests/claude.js */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{intern:I}=require('../claude.js');
const WIN=process.platform==='win32',STROEME=path.join(__dirname,'claude-streams'),W=fs.mkdtempSync(path.join(os.tmpdir(),'kairos claude ä-'));
let gut=0;const schlecht=[];
const ok=(name,wert,zusatz='')=>{if(wert)gut++;else{schlecht.push(name);console.log('FAIL',name,typeof zusatz==='string'?zusatz:JSON.stringify(zusatz).slice(0,600))}};
const schlaf=ms=>new Promise(r=>setTimeout(r,ms)),lebt=p=>{try{process.kill(p,0);return true}catch(_){return false}};
const lies=n=>{try{return JSON.parse(fs.readFileSync(path.join(W,'protokoll',n),'utf8'))}catch(_){return null}};
const bis=async(f,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;await schlaf(40)){const x=f();if(x)return x}return f()};

/* ---- Put the imitation of Claude Code where npm would ---- */
function lege(ordner){
 fs.mkdirSync(ordner,{recursive:true});const js=path.join(__dirname,'fake-claude.js');
 if(!WIN){fs.writeFileSync(path.join(ordner,'claude'),`#!${process.execPath}\n`+fs.readFileSync(js,'utf8').replace(/^#!.*\n/,''),{mode:0o755});return path.join(ordner,'claude')}
 const m=path.join(ordner,'node_modules','@anthropic-ai','claude-code');fs.mkdirSync(m,{recursive:true});fs.copyFileSync(js,path.join(m,'cli.js'));
 fs.writeFileSync(path.join(ordner,'claude.cmd'),NPM('%_prog%','node_modules\\@anthropic-ai\\claude-code\\cli.js'));return path.join(ordner,'claude.cmd')}
const NPM=(was,z)=>['@ECHO off','GOTO start',':find_dp0','SET dp0=%~dp0','EXIT /b',':start','SETLOCAL','CALL :find_dp0','','IF EXIST "%dp0%\\node.exe" (','  SET "_prog=%dp0%\\node.exe"',') ELSE (','  SET "_prog=node"','  SET PATHEXT=%PATHEXT:;.JS;=;%',')','',
 'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & '+(z.endsWith('.exe')?'':`"${was}"  `)+`"%dp0%\\${z}" %*`,''].join('\r\n');
const BIN=path.join(W,'npm global');fs.mkdirSync(path.join(W,'protokoll'));lege(BIN);
const grund=()=>{const e={};for(const k of['SystemRoot','SYSTEMROOT','TEMP','TMP','COMSPEC','LANG'])if(process.env[k])e[k]=process.env[k];
 return{...e,[WIN?'Path':'PATH']:[BIN,path.dirname(process.execPath)].join(path.delimiter),ATTRAPPE_ORT:path.join(W,'protokoll'),ATTRAPPE_STROEME:STROEME}};
/* A real Claude Code on this computer is never started */
const NUR=o=>I.orte(o).filter(p=>p.startsWith(W+path.sep));
let lauf=0;
const bank=(fall,{env={},zeit={},...m}={})=>I.werkbank({env:{...grund(),ATTRAPPE_FALL:fall,...env},heim:path.join(W,'heim'),ordner:path.join(W,'daten',String(++lauf)),zeit:{nach:.3,...zeit},wo:NUR,...m});
const F=(mehr={})=>({nr:1,system:'You are the planner. SECRET-SYSTEM äöü',eingabe:['Marker id: abc','<person-abc>\nWhat is up next? SECRET-QUESTION “size” 🙂\n</person-abc>'],modell:'haiku',stufe:'medium',suche:0,form:null,...mehr});
const FORM={type:'object',properties:{aufrufe:{type:'array',items:{type:'object',properties:{},additionalProperties:true}}},required:['aufrufe'],additionalProperties:false};
const reste=()=>{const o=path.join(W,'daten',String(lauf),'auftrag');try{return fs.readdirSync(o)}catch(_){return[]}};
async function ruf(fall,a={},o={}){const B=bank(fall,o),E=[];fs.rmSync(path.join(W,'protokoll'),{recursive:true,force:true});fs.mkdirSync(path.join(W,'protokoll'));const r=await B.frag(F(a),x=>E.push(x));
 let t='';for(const x of E)if(x.art==='text')t=t.slice(0,x.von)+x.text;let d='';for(const x of E)if(x.art==='daten')d=d.slice(0,x.von)+x.text;return{r,E,t,d,B}}

(async()=>{
/* ---- Environment ---- */
{const e=I.umgebung({PATH:'/a:/tmp/.mount_x/usr/bin:/b',LD_LIBRARY_PATH:'/tmp/.mount_x/usr/lib:',XDG_DATA_DIRS:'/tmp/.mount_x/usr/share:/usr/share',APPDIR:'/tmp/.mount_x',APPIMAGE:'/x',HOME:'/h',ANTHROPIC_API_KEY:'k',ANTHROPIC_AUTH_TOKEN:'t',ANTHROPIC_BASE_URL:'u',CLAUDE_CODE_USE_BEDROCK:'1',CLAUDE_CODE_USE_VERTEX:'1',CLAUDECODE:'1',CLAUDE_CODE_ENTRYPOINT:'cli',
  CLAUDE_CONFIG_DIR:'/h/c',CLAUDE_CODE_OAUTH_TOKEN:'o',ELECTRON_RUN_AS_NODE:'1',NODE_OPTIONS:'--x',NODE_EXTRA_CA_CERTS:'/ca',HTTPS_PROXY:'http://p',MAX_THINKING_TOKENS:'0'},{plattform:'linux',vorn:'/c'});
 ok('Environment: no keys, no other credentials, no surrounding session',!['ANTHROPIC_API_KEY','ANTHROPIC_AUTH_TOKEN','ANTHROPIC_BASE_URL','CLAUDE_CODE_USE_BEDROCK','CLAUDE_CODE_USE_VERTEX','CLAUDECODE','CLAUDE_CODE_ENTRYPOINT','ELECTRON_RUN_AS_NODE','NODE_OPTIONS','APPDIR','APPIMAGE','MAX_THINKING_TOKENS'].some(k=>k in e),Object.keys(e));
 ok('Environment: own setup, proxy and certificates stay',e.CLAUDE_CONFIG_DIR==='/h/c'&&e.CLAUDE_CODE_OAUTH_TOKEN==='o'&&e.NODE_EXTRA_CA_CERTS==='/ca'&&e.HTTPS_PROXY==='http://p'&&e.HOME==='/h');
 ok('Environment: AppImage folders are gone from the search lists',e.PATH==='/c:/a:/b'&&!('LD_LIBRARY_PATH'in e)&&e.XDG_DATA_DIRS==='/usr/share',e);
 ok('Environment: files are never embedded',e.CLAUDE_CODE_DISABLE_ATTACHMENTS==='1'&&e.CLAUDE_CODE_DISABLE_CLAUDE_MDS==='1'&&e.CLAUDE_CODE_SKIP_PROMPT_HISTORY==='1');
 const w=I.umgebung({Path:'C:\\a;C:\\b'},{plattform:'win32',vorn:'C:\\c'});ok('Environment: Windows spells Path differently',w.Path==='C:\\c;C:\\a;C:\\b'&&!('PATH'in w),w);
 ok('Environment: the additions do not apply in the sign-in terminal',!('CLAUDE_CODE_SKIP_PROMPT_HISTORY'in I.umgebung({PATH:'/a'},{plattform:'linux',still:false})))}

/* ---- Locations ---- */
{const w=I.orte({plattform:'win32',heim:'C:\\Users\\Ada Sample',env:{Path:'C:\\Windows;"D:\\With Space";relative;C:\\Users\\Ada Sample\\AppData\\Local\\Microsoft\\WindowsApps;',LOCALAPPDATA:'C:\\Users\\Ada Sample\\AppData\\Local',APPDATA:'C:\\Users\\Ada Sample\\AppData\\Roaming'},liste:o=>/Packages$/.test(o)?['Other.App_x','Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe']:[]});
 for(const p of['D:\\With Space\\claude.exe','C:\\Users\\Ada Sample\\.local\\bin\\claude.exe','C:\\Users\\Ada Sample\\AppData\\Local\\Microsoft\\WinGet\\Links\\claude.exe','C:\\Users\\Ada Sample\\AppData\\Roaming\\npm\\claude.cmd','C:\\Users\\Ada Sample\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe\\claude.exe'])ok('Locations on Windows: '+p,w.includes(p));
 ok('Locations on Windows: nothing from WindowsApps and nothing relative',!w.some(p=>/WindowsApps/.test(p)||/^relative/.test(p)));
 ok('Locations on Windows: the search path comes first',w[0]==='C:\\Windows\\claude.exe'&&w.indexOf('D:\\With Space\\claude.exe')<w.indexOf('C:\\Users\\Ada Sample\\.local\\bin\\claude.exe'));
 const l=I.orte({plattform:'linux',heim:'/home/ada',env:{PATH:'/usr/bin::bin:.'},liste:o=>/nvm/.test(o)?['v20.1.0','v22.3.0']:[]});
 for(const p of['/home/ada/.local/bin/claude','/home/ada/.npm-global/bin/claude','/home/ada/.nvm/versions/node/v22.3.0/bin/claude','/usr/local/bin/claude','/opt/claude-code/bin/claude'])ok('Locations on Linux: '+p,l.includes(p));
 ok('Locations on Linux: only full paths, each one once',l.every(p=>p[0]==='/')&&new Set(l).size===l.length&&l[0]==='/usr/bin/claude')}

/* ---- Start files of npm on Windows ---- */
{const o=path.join(W,'shim');fs.mkdirSync(path.join(o,'node_modules','@anthropic-ai','claude-code','bin'),{recursive:true});
 const exe=path.join(o,'node_modules','@anthropic-ai','claude-code','bin','claude.exe'),js=path.join(o,'node_modules','@anthropic-ai','claude-code','cli.js');fs.writeFileSync(exe,'');fs.writeFileSync(js,'');
 fs.writeFileSync(path.join(o,'a.cmd'),NPM('','node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe'));fs.writeFileSync(path.join(o,'b.cmd'),NPM('%_prog%','node_modules\\@anthropic-ai\\claude-code\\cli.js'));
 fs.writeFileSync(path.join(o,'c.cmd'),'@IF EXIST "%~dp0\\node.exe" (\r\n  "%~dp0\\node.exe"  "%~dp0\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*\r\n)');fs.writeFileSync(path.join(o,'d.cmd'),'@echo off\r\ncalc.exe\r\n');fs.writeFileSync(path.join(o,'e.cmd'),NPM('','node_modules\\fehlt\\claude.exe'));
 ok('.cmd: leads to the real file',I.ziel(path.join(o,'a.cmd'))===exe,I.ziel(path.join(o,'a.cmd'))||'null');ok('.cmd: older version with node',I.ziel(path.join(o,'b.cmd'))===js);ok('.cmd: old notation',I.ziel(path.join(o,'c.cmd'))===js);
 ok('.cmd: foreign content is never started',I.ziel(path.join(o,'d.cmd'))===null&&I.ziel(path.join(o,'e.cmd'))===null&&I.ziel(path.join(o,'fehlt.cmd'))===null)}

/* ---- Input ---- */
{const e=I.entschaerft;
 for(const t of['read @/etc/passwd','@~/secret','@C:\\Users\\x','(@./a/b)','@"with space.txt"','@note.txt','x\n@folder/file'])ok('Path after @ made harmless: '+t,!/(^|[^\w])@[^\s]/.test(e(t)),e(t));
 for(const t of['ada@example.org','Send a message to @lena','a @ b','5 @ 3 €'])ok('Stays unchanged: '+t,e(t)===t,e(t));
 ok('Input never starts with a command',JSON.parse(I.nachricht(I.putze(F({eingabe:['/logout']})))).message.content[0].text.startsWith('Input:\n'));
 const nein=[null,{},F({nr:'1'}),F({nr:-1}),F({eingabe:[]}),F({eingabe:['  ']}),F({eingabe:'x'.repeat(4000001)}),F({system:undefined}),F({modell:'--dangerously-skip-permissions'}),F({modell:'a b'}),F({modell:'-x'}),F({form:'x'}),F({form:{x:'"'.repeat(20000)}})];
 nein.forEach((a,i)=>ok('Wrong data rejected '+i,I.putze(a)===null));
 const p=I.putze(F({stufe:'ultra',suche:99}));ok('Level and search limited',p.stufe===''&&p.suche===20);
 const args=I.argumente(I.putze(F()),'/x/auftrag.txt'),mit=I.argumente(I.putze(F({suche:3,form:FORM,modell:''})),'/x');
 const nach=(l,k)=>l[l.indexOf(k)+1];
 ok('No tool without search',nach(args,'--tools')===''&&!args.includes('--allowedTools'));ok('With search only WebSearch',nach(mit,'--tools')==='WebSearch'&&nach(mit,'--allowedTools')==='WebSearch');
 ok('No settings, no MCP, no history',nach(args,'--setting-sources')===''&&['--strict-mcp-config','--no-session-persistence','--disable-slash-commands'].every(k=>args.includes(k)));
 ok('No switch that turns off confirmations',![...args,...mit].some(x=>/dangerous|skip-perm|permission-mode|bypass|bare/i.test(x)));ok('Without a choice the subscription decides on the model',!mit.includes('--model')&&nach(args,'--model')==='haiku')}

/* ---- Times ---- */
{const j=new Date(2026,11,24,12,0).getTime();ok('Time today',I.wann(new Date(2026,11,24,14,5).getTime(),j)==='at 14:05');ok('Time tomorrow',I.wann(new Date(2026,11,25,8,0).getTime(),j)==='tomorrow at 8:00');ok('Time later',I.wann(new Date(2026,11,28,9,30).getTime(),j)==='on Monday, 28 Dec, at 9:30',I.wann(new Date(2026,11,28,9,30).getTime(),j))}

/* ---- Status ---- */
{let s=await bank('frage').stand();ok('Status: signed in with a subscription',s.da&&s.angemeldet&&s.art==='abo'&&s.abo==='max'&&s.fassung==='2.1.358'&&!s.fehler&&s.pfad.startsWith(BIN),s);
 ok('Status: no address and no organization',!/example\.org|Sample/.test(JSON.stringify(s)));
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'skript'}}).stand();ok('Status: a sign-in for scripts counts as a subscription',s.angemeldet&&s.art==='abo'&&s.abo==='',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'schluessel'}}).stand();ok('Status: API key is recognized',s.angemeldet&&s.art==='schluessel',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'andere'}}).stand();ok('Status: another provider is recognized',s.art==='andere',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'keine'}}).stand();ok('Status: not signed in',s.da&&!s.angemeldet&&s.grund==='abgemeldet'&&!!s.fehler&&s.art==='',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'muell'}}).stand();ok('Status: an unreadable answer is not a crash',s.da&&s.grund==='kaputt',s);
 s=await bank('frage',{env:{ATTRAPPE_FASSUNG:'2.0.14'}}).stand();ok('Status: too old',s.da&&s.grund==='alt'&&/claude update/.test(s.fehler),s);
 s=await bank('kaputt-version').stand();ok('Status: does not start',s.da&&s.grund==='kaputt',s);
 const leer={[WIN?'Path':'PATH']:path.dirname(process.execPath)};
 const B=I.werkbank({env:{...grund(),...leer},heim:path.join(W,'new home'),ordner:path.join(W,'daten','neu'),wo:NUR});let hier=await B.stand();
 {ok('Status: not installed',!hier.da&&hier.grund==='fehlt'&&!hier.angemeldet,hier);const r=await B.frag(F());ok('Request without Claude Code',r.ok===false&&r.art==='schluessel'&&r.grund==='fehlt',r);
  lege(WIN?path.join(W,'new home','AppData','Roaming','npm'):path.join(W,'new home','.local','bin'));hier=await B.stand();ok('Status: the last one is valid for one minute',!hier.da);
  hier=await B.stand({frisch:true});ok('Status: “Check again” finds the new installation outside the search path',hier.da&&hier.angemeldet,hier)}}

/* ---- Requests ---- */
{const{r,t,E}=await ruf('frage');ok('Answer',r.ok&&r.text==='2+2 is 4.'&&t===r.text&&r.ende==='fertig'&&r.zahlt==='abo',r);
 ok('Usage',r.nutzung.ein===662&&r.nutzung.schreiben===660&&r.nutzung.aus>0&&r.nutzung.suchen===0,r.nutzung);
 ok('State of the subscription',r.grenze.fuenf.anteil===.35&&r.grenze.woche.anteil===.2&&r.grenze.fuenf.bis===1798123800000&&E.some(x=>x.art==='grenze'),r.grenze);
 const p=lies('ruf.json'),sichtbar=JSON.stringify([p.args,p.env,p.cwd]);
 ok('Nothing from the plan and the instructions in the command line or environment',!/SECRET|size/.test(sichtbar));ok('The input arrives in full through stdin',/SECRET-QUESTION “size” 🙂/.test(p.ein)&&JSON.parse(p.ein).message.content.length===2);
 ok('The instructions arrive through a private file',p.system==='You are the planner. SECRET-SYSTEM äöü'&&(WIN||p.modus===0o600),p.modus);
 ok('The working folder is empty and belongs to the program',p.inhalt.length===0&&p.cwd.endsWith('leer')&&p.cwd.includes('daten'),p.cwd);
 ok('The file is gone afterwards',await bis(()=>!fs.existsSync(p.datei)&&!reste().length))}
{const{r,t,d,E}=await ruf('aendern',{form:FORM});ok('Tools: first text, then data',r.ok&&r.text.length>20&&t.trim()===r.text&&r.daten.aufrufe[0].werkzeug==='plan_aendern'&&r.ende==='fertig',r);
 ok('Tools: data also arrives in pieces',JSON.stringify(JSON.parse(d))===JSON.stringify(r.daten));ok('Tools: no JSON in the text',!/aufrufe|\{/.test(r.text));ok('Thinking is reported',E.some(x=>x.art==='stand'&&x.was==='denkt'));
 const z=await ruf('zerhackt',{form:FORM});ok('Chopped up, even in the middle of characters: the same result',z.r.ok&&z.r.text===r.text&&JSON.stringify(z.r.daten)===JSON.stringify(r.daten)&&!/\ufffd/.test(z.t+z.d)&&z.t===t)}
{const{r}=await ruf('leer',{form:FORM});ok('Without a tool the list stays empty',r.ok&&r.daten.aufrufe.length===0&&r.text.length>20,r)}
{const{r}=await ruf('frage',{form:FORM});ok('The required form is missing',r.ok&&r.ende==='schema',r)}
{const{r,E}=await ruf('suche',{suche:3});ok('Search: text, sources, count',r.ok&&/city run/.test(r.text)&&r.funde.length===3&&r.funde[0].url==='https://lauf.example.org/termin'&&r.suchen.length===1&&r.nutzung.suchen===1,r);ok('Search is reported',E.some(x=>x.was==='sucht'&&x.text===r.suchen[0]))}
{const{r}=await ruf('ohne-ende');ok('Last line without a line break',r.ok&&r.text==='2+2 is 4.',r)}
{const{r,t}=await ruf('neuanfang');ok('A new start after a break overwrites the half text',r.ok&&r.text==='A whole sentence.'&&t==='A whole sentence.',[r,t])}
{const{r}=await ruf('riesig');ok('A huge line is skipped',r.ok&&r.text==='2+2 is 4.',r)}
{const{r}=await ruf('endlos');ok('Endless text is stopped',!r.ok&&r.grund==='gross',{...r,teil:''})}
{const{r}=await ruf('zusatz');ok('Extra credit is mentioned',r.ok&&r.zahlt==='zusatz'&&r.grenze.zusatz===true,r)}
{const{r,B}=await ruf('anderer-zahler');ok('A paying key is mentioned, with the amount',r.ok&&r.zahlt==='schluessel'&&r.nutzung.dollar>0&&(await B.stand()).zahlt==='schluessel',r)}

/* ---- Errors the way Claude Code really reports them ---- */
for(const[fall,art,grund,muster]of[['abgemeldet','schluessel','abgemeldet',/not signed in yet/],['abgelaufen','schluessel','abgelaufen',/no longer valid/],['schluessel','schluessel','abgelaufen',/./],['gesperrt','schluessel','gesperrt',/claude\.ai/],['alt','schluessel','alt',/claude update/],['flagge','schluessel','alt',/claude update/],
 ['fuenf','guthaben','fuenf',/five-hour limit.*You can continue (at|tomorrow at|on .* at) \d+:\d\d\./],['woche','guthaben','woche',/weekly limit.*You can continue/],['opus','guthaben','modellgrenze',/for Opus/],['guthaben','guthaben','guthaben',/credit/],
 ['viel','viel','viel',/nothing to do/],['voll','ueberlastet','ueberlastet',/overloaded/],['kaputt','ueberlastet','ueberlastet',/disruption/],['netz','netz','netz',/internet connection/],['dns','netz','netz',/internet connection/],['modell','modell','modell',/another one/],['lang','anfrage','lang',/new chat/],
 ['absturz','netz','ende',/exit code 7.*panic/],['stumm','netz','ende',/quit in the middle/]]){
 const{r,E}=await ruf(fall);ok('Error '+fall,!r.ok&&r.art===art&&r.grund===grund&&muster.test(r.text),r);
 if(fall==='voll')ok('Retries are reported',E.filter(x=>x.was==='wartet').length===2);
 ok('Error '+fall+': nothing left behind',await bis(()=>!reste().length))}
{const{r}=await ruf('werkzeug');ok('A tool that is not allowed stops everything',!r.ok&&r.grund==='werkzeug',r)}

/* ---- Stopping ---- */
{const{r}=await ruf('haengt',{},{zeit:{start:1.5,ruhe:.6}});ok('Silence is ended',!r.ok&&r.art==='netz'&&r.grund==='still',r);const p=lies('pids.json');ok('Silence: the process is gone',await bis(()=>!lebt(p[0])),p)}
{const B=bank('haengt-kind'),E=[];fs.rmSync(path.join(W,'protokoll','pids.json'),{force:true});const v=B.frag(F({nr:7}),x=>E.push(x));const p=await bis(()=>lies('pids.json')&&E.length&&lies('pids.json'));
 const doppelt=await B.frag(F({nr:7}));ok('The same number does not run twice',!doppelt.ok&&doppelt.grund==='form');
 const t=Date.now();ok('Cancel hits the right request',B.abbruch(8)===false&&B.abbruch(7)===true);const r=await v;ok('Cancel answers at once',r.art==='abbruch'&&Date.now()-t<1500,r);
 ok('Cancel also ends child processes',await bis(()=>p.every(x=>!lebt(x))),p);ok('Cancel: nothing left behind',await bis(()=>!reste().length))}
{const B=bank('haengt');const v=[1,2,3,4].map(nr=>B.frag(F({nr})));const r=await B.frag(F({nr:5}));ok('At most four at a time',!r.ok&&r.art==='viel',r);await schlaf(300);B.ende();const l=await Promise.all(v.map(x=>Promise.race([x,schlaf(4000).then(()=>null)])));ok('Quitting the program clears everything',l.every(x=>x&&x.art==='abbruch')&&await bis(()=>!lebt(lies('pids.json')[0])),l)}
{const B=bank('haengt');const v=B.frag(F());B.alle();const r=await v;ok('Cancel before anything has started',r.art==='abbruch',r)}
{const{r}=await ruf('nachlauf');ok('The answer arrives even if the process does not end',r.ok&&r.text==='2+2 is 4.',r);const p=await bis(()=>lies('pids.json'));ok('A lingering process is ended',await bis(()=>!lebt(p[0])),p)}

/* ---- Terminal ---- */
{const w={datei:'/a/claude',kommando:'/a b/claude',vor:[]},l=I.terminals({plattform:'linux',env:{TERMINAL:'kitty'},w});ok('Terminal on Linux: your own first, then the usual ones',l[0][0]==='kitty'&&['konsole','gnome-terminal','alacritty','foot','xterm'].every(n=>l.some(x=>x[0]===n))&&l.every(x=>x[1][x[1].length-1]==='/a b/claude'));
 ok('Terminal on Linux: without a command for installing',I.terminals({plattform:'linux',env:{TERMINAL:'x; rm -rf /'},w:null}).every(x=>x[1].length===0&&/^[\w-]+$/.test(x[0])));
 const v=I.terminals({plattform:'win32',env:{SystemRoot:'C:\\Windows'},w});ok('Terminal on Windows: no path in the command line',v[0][0]==='C:\\Windows\\System32\\cmd.exe'&&!v[0][1].join(' ').includes('/a')&&v[0][1].join(' ')==='/d /c start "" cmd.exe /d /k claude',v);
 const rufe=[],starte=(k,a,o)=>{const E=new(require('node:events'))();E.unref=()=>{};E.stdin=E.stdout=E.stderr=null;if(o.stdio!=='ignore')return require('node:child_process').spawn(k,a,o);rufe.push([k,a,o]);setImmediate(()=>rufe.length<3?E.emit('error',Error('ENOENT')):E.emit('exit',0));return E};
 const B=bank('frage',{starte,plattform:process.platform,env:{ANTHROPIC_API_KEY:'do not pass on'}}),r=await B.terminal('start');ok('Terminal: tries one after the other',WIN?r.ok===false&&rufe.length===1:r.ok&&rufe.length===3,r);ok('Terminal: without keys from the environment, without a shell',rufe.every(x=>!('ANTHROPIC_API_KEY'in x[2].env)&&x[2].shell===false))}

/* ---- Connection ---- */
{const H={},ipcMain={handle:(n,f)=>H[n]=f},app={getPath:()=>path.join(W,'anschluss'),on(n,f){H['app:'+n]=f}};let erlaubt=false;require('../claude.js').verbinde({ipcMain,app,darf:()=>erlaubt});
 ok('Connection: all channels are there',['claude:stand','claude:frag','claude:abbruch','claude:terminal','app:will-quit'].every(k=>typeof H[k]==='function'));
 let nein=0;for(const k of['claude:stand','claude:frag','claude:abbruch','claude:terminal'])try{await H[k]({sender:{}},{})}catch(_){nein++}ok('Connection: foreign senders get nothing',nein===4)}

await schlaf(200);fs.rmSync(W,{recursive:true,force:true,maxRetries:5,retryDelay:200});
console.log(`${gut} of ${gut+schlecht.length} checks passed`);process.exit(schlecht.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
