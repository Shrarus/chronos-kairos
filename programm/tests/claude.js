'use strict';
/* Prüft programm/claude.js mit einem nachgemachten Claude Code, unter Windows wie unter Linux, ohne Anmeldung und ohne Netz.
   Aufruf: node programm/tests/claude.js */
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{intern:I}=require('../claude.js');
const WIN=process.platform==='win32',STROEME=path.join(__dirname,'claude-stroeme'),W=fs.mkdtempSync(path.join(os.tmpdir(),'kairos claude ä-'));
let gut=0;const schlecht=[];
const ok=(name,wert,zusatz='')=>{if(wert)gut++;else{schlecht.push(name);console.log('FEHLER',name,typeof zusatz==='string'?zusatz:JSON.stringify(zusatz).slice(0,600))}};
const schlaf=ms=>new Promise(r=>setTimeout(r,ms)),lebt=p=>{try{process.kill(p,0);return true}catch(_){return false}};
const lies=n=>{try{return JSON.parse(fs.readFileSync(path.join(W,'protokoll',n),'utf8'))}catch(_){return null}};
const bis=async(f,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;await schlaf(40)){const x=f();if(x)return x}return f()};

/* ---- Das nachgemachte Claude Code so hinlegen, wie npm es täte ---- */
function lege(ordner){
 fs.mkdirSync(ordner,{recursive:true});const js=path.join(__dirname,'claude-attrappe.js');
 if(!WIN){fs.writeFileSync(path.join(ordner,'claude'),`#!${process.execPath}\n`+fs.readFileSync(js,'utf8').replace(/^#!.*\n/,''),{mode:0o755});return path.join(ordner,'claude')}
 const m=path.join(ordner,'node_modules','@anthropic-ai','claude-code');fs.mkdirSync(m,{recursive:true});fs.copyFileSync(js,path.join(m,'cli.js'));
 fs.writeFileSync(path.join(ordner,'claude.cmd'),NPM('%_prog%','node_modules\\@anthropic-ai\\claude-code\\cli.js'));return path.join(ordner,'claude.cmd')}
const NPM=(was,z)=>['@ECHO off','GOTO start',':find_dp0','SET dp0=%~dp0','EXIT /b',':start','SETLOCAL','CALL :find_dp0','','IF EXIST "%dp0%\\node.exe" (','  SET "_prog=%dp0%\\node.exe"',') ELSE (','  SET "_prog=node"','  SET PATHEXT=%PATHEXT:;.JS;=;%',')','',
 'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & '+(z.endsWith('.exe')?'':`"${was}"  `)+`"%dp0%\\${z}" %*`,''].join('\r\n');
const BIN=path.join(W,'npm global');fs.mkdirSync(path.join(W,'protokoll'));lege(BIN);
const grund=()=>{const e={};for(const k of['SystemRoot','SYSTEMROOT','TEMP','TMP','COMSPEC','LANG'])if(process.env[k])e[k]=process.env[k];
 return{...e,[WIN?'Path':'PATH']:[BIN,path.dirname(process.execPath)].join(path.delimiter),ATTRAPPE_ORT:path.join(W,'protokoll'),ATTRAPPE_STROEME:STROEME}};
/* Ein echtes Claude Code auf diesem Rechner wird nie gestartet */
const NUR=o=>I.orte(o).filter(p=>p.startsWith(W+path.sep));
let lauf=0;
const bank=(fall,{env={},zeit={},...m}={})=>I.werkbank({env:{...grund(),ATTRAPPE_FALL:fall,...env},heim:path.join(W,'heim'),ordner:path.join(W,'daten',String(++lauf)),zeit:{nach:.3,...zeit},wo:NUR,...m});
const F=(mehr={})=>({nr:1,system:'Du bist der Planer. GEHEIM-SYSTEM äöü',eingabe:['Kennung der Marken: abc','<person-abc>\nWas steht an? GEHEIM-FRAGE „Größe“ 🙂\n</person-abc>'],modell:'haiku',stufe:'medium',suche:0,form:null,...mehr});
const FORM={type:'object',properties:{aufrufe:{type:'array',items:{type:'object',properties:{},additionalProperties:true}}},required:['aufrufe'],additionalProperties:false};
const reste=()=>{const o=path.join(W,'daten',String(lauf),'auftrag');try{return fs.readdirSync(o)}catch(_){return[]}};
async function ruf(fall,a={},o={}){const B=bank(fall,o),E=[];fs.rmSync(path.join(W,'protokoll'),{recursive:true,force:true});fs.mkdirSync(path.join(W,'protokoll'));const r=await B.frag(F(a),x=>E.push(x));
 let t='';for(const x of E)if(x.art==='text')t=t.slice(0,x.von)+x.text;let d='';for(const x of E)if(x.art==='daten')d=d.slice(0,x.von)+x.text;return{r,E,t,d,B}}

(async()=>{
/* ---- Umgebung ---- */
{const e=I.umgebung({PATH:'/a:/tmp/.mount_x/usr/bin:/b',LD_LIBRARY_PATH:'/tmp/.mount_x/usr/lib:',XDG_DATA_DIRS:'/tmp/.mount_x/usr/share:/usr/share',APPDIR:'/tmp/.mount_x',APPIMAGE:'/x',HOME:'/h',ANTHROPIC_API_KEY:'k',ANTHROPIC_AUTH_TOKEN:'t',ANTHROPIC_BASE_URL:'u',CLAUDE_CODE_USE_BEDROCK:'1',CLAUDE_CODE_USE_VERTEX:'1',CLAUDECODE:'1',CLAUDE_CODE_ENTRYPOINT:'cli',
  CLAUDE_CONFIG_DIR:'/h/c',CLAUDE_CODE_OAUTH_TOKEN:'o',ELECTRON_RUN_AS_NODE:'1',NODE_OPTIONS:'--x',NODE_EXTRA_CA_CERTS:'/ca',HTTPS_PROXY:'http://p',MAX_THINKING_TOKENS:'0'},{plattform:'linux',vorn:'/c'});
 ok('Umgebung: keine Schlüssel, keine anderen Zugänge, keine umgebende Sitzung',!['ANTHROPIC_API_KEY','ANTHROPIC_AUTH_TOKEN','ANTHROPIC_BASE_URL','CLAUDE_CODE_USE_BEDROCK','CLAUDE_CODE_USE_VERTEX','CLAUDECODE','CLAUDE_CODE_ENTRYPOINT','ELECTRON_RUN_AS_NODE','NODE_OPTIONS','APPDIR','APPIMAGE','MAX_THINKING_TOKENS'].some(k=>k in e),Object.keys(e));
 ok('Umgebung: eigene Einrichtung, Proxy und Zertifikate bleiben',e.CLAUDE_CONFIG_DIR==='/h/c'&&e.CLAUDE_CODE_OAUTH_TOKEN==='o'&&e.NODE_EXTRA_CA_CERTS==='/ca'&&e.HTTPS_PROXY==='http://p'&&e.HOME==='/h');
 ok('Umgebung: AppImage-Ordner sind aus den Suchlisten verschwunden',e.PATH==='/c:/a:/b'&&!('LD_LIBRARY_PATH'in e)&&e.XDG_DATA_DIRS==='/usr/share',e);
 ok('Umgebung: Dateien werden nie eingebettet',e.CLAUDE_CODE_DISABLE_ATTACHMENTS==='1'&&e.CLAUDE_CODE_DISABLE_CLAUDE_MDS==='1'&&e.CLAUDE_CODE_SKIP_PROMPT_HISTORY==='1');
 const w=I.umgebung({Path:'C:\\a;C:\\b'},{plattform:'win32',vorn:'C:\\c'});ok('Umgebung: Windows schreibt Path anders',w.Path==='C:\\c;C:\\a;C:\\b'&&!('PATH'in w),w);
 ok('Umgebung: Im Terminal für die Anmeldung gelten die Zusätze nicht',!('CLAUDE_CODE_SKIP_PROMPT_HISTORY'in I.umgebung({PATH:'/a'},{plattform:'linux',still:false})))}

/* ---- Orte ---- */
{const w=I.orte({plattform:'win32',heim:'C:\\Users\\Ada Muster',env:{Path:'C:\\Windows;"D:\\Mit Leer";relativ;C:\\Users\\Ada Muster\\AppData\\Local\\Microsoft\\WindowsApps;',LOCALAPPDATA:'C:\\Users\\Ada Muster\\AppData\\Local',APPDATA:'C:\\Users\\Ada Muster\\AppData\\Roaming'},liste:o=>/Packages$/.test(o)?['Andere.App_x','Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe']:[]});
 for(const p of['D:\\Mit Leer\\claude.exe','C:\\Users\\Ada Muster\\.local\\bin\\claude.exe','C:\\Users\\Ada Muster\\AppData\\Local\\Microsoft\\WinGet\\Links\\claude.exe','C:\\Users\\Ada Muster\\AppData\\Roaming\\npm\\claude.cmd','C:\\Users\\Ada Muster\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe\\claude.exe'])ok('Orte Windows: '+p,w.includes(p));
 ok('Orte Windows: nichts aus WindowsApps und nichts Relatives',!w.some(p=>/WindowsApps/.test(p)||/^relativ/.test(p)));
 ok('Orte Windows: Der Suchpfad kommt zuerst',w[0]==='C:\\Windows\\claude.exe'&&w.indexOf('D:\\Mit Leer\\claude.exe')<w.indexOf('C:\\Users\\Ada Muster\\.local\\bin\\claude.exe'));
 const l=I.orte({plattform:'linux',heim:'/home/ada',env:{PATH:'/usr/bin::bin:.'},liste:o=>/nvm/.test(o)?['v20.1.0','v22.3.0']:[]});
 for(const p of['/home/ada/.local/bin/claude','/home/ada/.npm-global/bin/claude','/home/ada/.nvm/versions/node/v22.3.0/bin/claude','/usr/local/bin/claude','/opt/claude-code/bin/claude'])ok('Orte Linux: '+p,l.includes(p));
 ok('Orte Linux: nur ganze Pfade, jeder einmal',l.every(p=>p[0]==='/')&&new Set(l).size===l.length&&l[0]==='/usr/bin/claude')}

/* ---- Startdateien von npm unter Windows ---- */
{const o=path.join(W,'shim');fs.mkdirSync(path.join(o,'node_modules','@anthropic-ai','claude-code','bin'),{recursive:true});
 const exe=path.join(o,'node_modules','@anthropic-ai','claude-code','bin','claude.exe'),js=path.join(o,'node_modules','@anthropic-ai','claude-code','cli.js');fs.writeFileSync(exe,'');fs.writeFileSync(js,'');
 fs.writeFileSync(path.join(o,'a.cmd'),NPM('','node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe'));fs.writeFileSync(path.join(o,'b.cmd'),NPM('%_prog%','node_modules\\@anthropic-ai\\claude-code\\cli.js'));
 fs.writeFileSync(path.join(o,'c.cmd'),'@IF EXIST "%~dp0\\node.exe" (\r\n  "%~dp0\\node.exe"  "%~dp0\\node_modules\\@anthropic-ai\\claude-code\\cli.js" %*\r\n)');fs.writeFileSync(path.join(o,'d.cmd'),'@echo off\r\ncalc.exe\r\n');fs.writeFileSync(path.join(o,'e.cmd'),NPM('','node_modules\\fehlt\\claude.exe'));
 ok('.cmd: führt zur echten Datei',I.ziel(path.join(o,'a.cmd'))===exe,I.ziel(path.join(o,'a.cmd'))||'null');ok('.cmd: ältere Fassung mit node',I.ziel(path.join(o,'b.cmd'))===js);ok('.cmd: alte Schreibweise',I.ziel(path.join(o,'c.cmd'))===js);
 ok('.cmd: fremder Inhalt wird nie gestartet',I.ziel(path.join(o,'d.cmd'))===null&&I.ziel(path.join(o,'e.cmd'))===null&&I.ziel(path.join(o,'fehlt.cmd'))===null)}

/* ---- Eingabe ---- */
{const e=I.entschaerft;
 for(const t of['lies @/etc/passwd','@~/geheim','@C:\\Users\\x','(@./a/b)','@"mit leer.txt"','@notiz.txt','x\n@ordner/datei'])ok('Pfad hinter @ entschärft: '+t,!/(^|[^\w])@[^\s]/.test(e(t)),e(t));
 for(const t of['ada@example.org','Nachricht an @lena schicken','a @ b','5 @ 3 €'])ok('Bleibt unverändert: '+t,e(t)===t,e(t));
 ok('Eingabe beginnt nie mit einem Befehl',JSON.parse(I.nachricht(I.putze(F({eingabe:['/logout']})))).message.content[0].text.startsWith('Eingabe:\n'));
 const nein=[null,{},F({nr:'1'}),F({nr:-1}),F({eingabe:[]}),F({eingabe:['  ']}),F({eingabe:'x'.repeat(4000001)}),F({system:undefined}),F({modell:'--dangerously-skip-permissions'}),F({modell:'a b'}),F({modell:'-x'}),F({form:'x'}),F({form:{x:'"'.repeat(20000)}})];
 nein.forEach((a,i)=>ok('Falsche Angaben abgelehnt '+i,I.putze(a)===null));
 const p=I.putze(F({stufe:'ultra',suche:99}));ok('Stufe und Suche begrenzt',p.stufe===''&&p.suche===20);
 const args=I.argumente(I.putze(F()),'/x/auftrag.txt'),mit=I.argumente(I.putze(F({suche:3,form:FORM,modell:''})),'/x');
 const nach=(l,k)=>l[l.indexOf(k)+1];
 ok('Ohne Suche kein Werkzeug',nach(args,'--tools')===''&&!args.includes('--allowedTools'));ok('Mit Suche nur WebSearch',nach(mit,'--tools')==='WebSearch'&&nach(mit,'--allowedTools')==='WebSearch');
 ok('Keine Einstellungen, kein MCP, kein Verlauf',nach(args,'--setting-sources')===''&&['--strict-mcp-config','--no-session-persistence','--disable-slash-commands'].every(k=>args.includes(k)));
 ok('Kein Schalter, der Rückfragen abstellt',![...args,...mit].some(x=>/dangerous|skip-perm|permission-mode|bypass|bare/i.test(x)));ok('Ohne Wahl entscheidet das Abo über das Modell',!mit.includes('--model')&&nach(args,'--model')==='haiku')}

/* ---- Zeiten ---- */
{const j=new Date(2026,11,24,12,0).getTime();ok('Zeit heute',I.wann(new Date(2026,11,24,14,5).getTime(),j)==='um 14:05 Uhr');ok('Zeit morgen',I.wann(new Date(2026,11,25,8,0).getTime(),j)==='morgen um 8:00 Uhr');ok('Zeit später',I.wann(new Date(2026,11,28,9,30).getTime(),j)==='am Montag, 28.12., um 9:30 Uhr',I.wann(new Date(2026,11,28,9,30).getTime(),j))}

/* ---- Stand ---- */
{let s=await bank('frage').stand();ok('Stand: angemeldet mit Abo',s.da&&s.angemeldet&&s.art==='abo'&&s.abo==='max'&&s.fassung==='2.1.358'&&!s.fehler&&s.pfad.startsWith(BIN),s);
 ok('Stand: keine Adresse und keine Organisation',!/example\.org|Beispiel/.test(JSON.stringify(s)));
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'skript'}}).stand();ok('Stand: Anmeldung für Skripte zählt als Abo',s.angemeldet&&s.art==='abo'&&s.abo==='',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'schluessel'}}).stand();ok('Stand: API-Schlüssel wird erkannt',s.angemeldet&&s.art==='schluessel',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'andere'}}).stand();ok('Stand: anderer Anbieter wird erkannt',s.art==='andere',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'keine'}}).stand();ok('Stand: nicht angemeldet',s.da&&!s.angemeldet&&s.grund==='abgemeldet'&&!!s.fehler&&s.art==='',s);
 s=await bank('frage',{env:{ATTRAPPE_ANMELDUNG:'muell'}}).stand();ok('Stand: unlesbare Antwort ist kein Absturz',s.da&&s.grund==='kaputt',s);
 s=await bank('frage',{env:{ATTRAPPE_FASSUNG:'2.0.14'}}).stand();ok('Stand: zu alt',s.da&&s.grund==='alt'&&/claude update/.test(s.fehler),s);
 s=await bank('kaputt-version').stand();ok('Stand: lässt sich nicht starten',s.da&&s.grund==='kaputt',s);
 const leer={[WIN?'Path':'PATH']:path.dirname(process.execPath)};
 const B=I.werkbank({env:{...grund(),...leer},heim:path.join(W,'neues heim'),ordner:path.join(W,'daten','neu'),wo:NUR});let hier=await B.stand();
 {ok('Stand: nicht installiert',!hier.da&&hier.grund==='fehlt'&&!hier.angemeldet,hier);const r=await B.frag(F());ok('Frage ohne Claude Code',r.ok===false&&r.art==='schluessel'&&r.grund==='fehlt',r);
  lege(WIN?path.join(W,'neues heim','AppData','Roaming','npm'):path.join(W,'neues heim','.local','bin'));hier=await B.stand();ok('Stand: der letzte gilt eine Minute',!hier.da);
  hier=await B.stand({frisch:true});ok('Stand: „Erneut prüfen“ findet die neue Installation außerhalb des Suchpfads',hier.da&&hier.angemeldet,hier)}}

/* ---- Fragen ---- */
{const{r,t,E}=await ruf('frage');ok('Antwort',r.ok&&r.text==='2+2 ist 4.'&&t===r.text&&r.ende==='fertig'&&r.zahlt==='abo',r);
 ok('Verbrauch',r.nutzung.ein===662&&r.nutzung.schreiben===660&&r.nutzung.aus>0&&r.nutzung.suchen===0,r.nutzung);
 ok('Stand des Abos',r.grenze.fuenf.anteil===.35&&r.grenze.woche.anteil===.2&&r.grenze.fuenf.bis===1798123800000&&E.some(x=>x.art==='grenze'),r.grenze);
 const p=lies('ruf.json'),sichtbar=JSON.stringify([p.args,p.env,p.cwd]);
 ok('Nichts aus Plan und Auftrag in Kommandozeile oder Umgebung',!/GEHEIM|Größe/.test(sichtbar));ok('Eingabe kommt vollständig über stdin',/GEHEIM-FRAGE „Größe“ 🙂/.test(p.ein)&&JSON.parse(p.ein).message.content.length===2);
 ok('Auftrag kommt über eine private Datei',p.system==='Du bist der Planer. GEHEIM-SYSTEM äöü'&&(WIN||p.modus===0o600),p.modus);
 ok('Der Arbeitsordner ist leer und gehört dem Programm',p.inhalt.length===0&&p.cwd.endsWith('leer')&&p.cwd.includes('daten'),p.cwd);
 ok('Die Datei ist danach weg',await bis(()=>!fs.existsSync(p.datei)&&!reste().length))}
{const{r,t,d,E}=await ruf('aendern',{form:FORM});ok('Werkzeuge: erst Text, dann Angaben',r.ok&&r.text.length>20&&t.trim()===r.text&&r.daten.aufrufe[0].werkzeug==='plan_aendern'&&r.ende==='fertig',r);
 ok('Werkzeuge: Angaben kommen auch in Stücken',JSON.stringify(JSON.parse(d))===JSON.stringify(r.daten));ok('Werkzeuge: Kein JSON im Text',!/aufrufe|\{/.test(r.text));ok('Denken wird gemeldet',E.some(x=>x.art==='stand'&&x.was==='denkt'));
 const z=await ruf('zerhackt',{form:FORM});ok('Zerhackt, auch mitten in Umlauten: dasselbe Ergebnis',z.r.ok&&z.r.text===r.text&&JSON.stringify(z.r.daten)===JSON.stringify(r.daten)&&!/\ufffd/.test(z.t+z.d)&&z.t===t)}
{const{r}=await ruf('leer',{form:FORM});ok('Ohne Werkzeug bleibt die Liste leer',r.ok&&r.daten.aufrufe.length===0&&r.text.length>20,r)}
{const{r}=await ruf('frage',{form:FORM});ok('Verlangte Form fehlt',r.ok&&r.ende==='schema',r)}
{const{r,E}=await ruf('suche',{suche:3});ok('Suche: Text, Fundstellen, Anzahl',r.ok&&/Stadtlauf/.test(r.text)&&r.funde.length===3&&r.funde[0].url==='https://lauf.example.org/termin'&&r.suchen.length===1&&r.nutzung.suchen===1,r);ok('Suche wird gemeldet',E.some(x=>x.was==='sucht'&&x.text===r.suchen[0]))}
{const{r}=await ruf('ohne-ende');ok('Letzte Zeile ohne Umbruch',r.ok&&r.text==='2+2 ist 4.',r)}
{const{r,t}=await ruf('neuanfang');ok('Neuer Anfang nach einem Abriss überschreibt den halben Text',r.ok&&r.text==='Ein ganzer Satz.'&&t==='Ein ganzer Satz.',[r,t])}
{const{r}=await ruf('riesig');ok('Riesige Zeile wird übersprungen',r.ok&&r.text==='2+2 ist 4.',r)}
{const{r}=await ruf('endlos');ok('Endloser Text wird angehalten',!r.ok&&r.grund==='gross',{...r,teil:''})}
{const{r}=await ruf('zusatz');ok('Zusätzliches Guthaben wird genannt',r.ok&&r.zahlt==='zusatz'&&r.grenze.zusatz===true,r)}
{const{r,B}=await ruf('anderer-zahler');ok('Ein Schlüssel als Zahler wird genannt, mit Betrag',r.ok&&r.zahlt==='schluessel'&&r.nutzung.dollar>0&&(await B.stand()).zahlt==='schluessel',r)}

/* ---- Fehler, wie Claude Code sie wirklich meldet ---- */
for(const[fall,art,grund,muster]of[['abgemeldet','schluessel','abgemeldet',/noch nicht angemeldet/],['abgelaufen','schluessel','abgelaufen',/gilt nicht mehr/],['schluessel','schluessel','abgelaufen',/./],['gesperrt','schluessel','gesperrt',/claude\.ai/],['alt','schluessel','alt',/claude update/],['flagge','schluessel','alt',/claude update/],
 ['fuenf','guthaben','fuenf',/Fünf-Stunden-Kontingent.*Weiter geht es (um|morgen|am) .*Uhr/],['woche','guthaben','woche',/Wochenkontingent.*Weiter geht es/],['opus','guthaben','modellgrenze',/für Opus/],['guthaben','guthaben','guthaben',/Guthaben/],
 ['viel','viel','viel',/nichts zu tun/],['voll','ueberlastet','ueberlastet',/überlastet/],['kaputt','ueberlastet','ueberlastet',/gestört/],['netz','netz','netz',/Internetverbindung/],['dns','netz','netz',/Internetverbindung/],['modell','modell','modell',/anderes/],['lang','anfrage','lang',/neues Gespräch/],
 ['absturz','netz','ende',/Kennzahl 7.*panic/],['stumm','netz','ende',/beendet/]]){
 const{r,E}=await ruf(fall);ok('Fehler '+fall,!r.ok&&r.art===art&&r.grund===grund&&muster.test(r.text),r);
 if(fall==='voll')ok('Neue Versuche werden gemeldet',E.filter(x=>x.was==='wartet').length===2);
 ok('Fehler '+fall+': keine Reste',await bis(()=>!reste().length))}
{const{r}=await ruf('werkzeug');ok('Ein unerlaubtes Werkzeug hält alles an',!r.ok&&r.grund==='werkzeug',r)}

/* ---- Anhalten ---- */
{const{r}=await ruf('haengt',{},{zeit:{start:1.5,ruhe:.6}});ok('Stille wird beendet',!r.ok&&r.art==='netz'&&r.grund==='still',r);const p=lies('pids.json');ok('Stille: Prozess ist weg',await bis(()=>!lebt(p[0])),p)}
{const B=bank('haengt-kind'),E=[];fs.rmSync(path.join(W,'protokoll','pids.json'),{force:true});const v=B.frag(F({nr:7}),x=>E.push(x));const p=await bis(()=>lies('pids.json')&&E.length&&lies('pids.json'));
 const doppelt=await B.frag(F({nr:7}));ok('Dieselbe Nummer läuft nicht zweimal',!doppelt.ok&&doppelt.grund==='form');
 const t=Date.now();ok('Abbrechen trifft die richtige Anfrage',B.abbruch(8)===false&&B.abbruch(7)===true);const r=await v;ok('Abbrechen antwortet sofort',r.art==='abbruch'&&Date.now()-t<1500,r);
 ok('Abbrechen beendet auch Kindprozesse',await bis(()=>p.every(x=>!lebt(x))),p);ok('Abbrechen: keine Reste',await bis(()=>!reste().length))}
{const B=bank('haengt');const v=[1,2,3,4].map(nr=>B.frag(F({nr})));const r=await B.frag(F({nr:5}));ok('Höchstens vier zugleich',!r.ok&&r.art==='viel',r);await schlaf(300);B.ende();const l=await Promise.all(v.map(x=>Promise.race([x,schlaf(4000).then(()=>null)])));ok('Beenden des Programms räumt alles ab',l.every(x=>x&&x.art==='abbruch')&&await bis(()=>!lebt(lies('pids.json')[0])),l)}
{const B=bank('haengt');const v=B.frag(F());B.alle();const r=await v;ok('Abbrechen, bevor etwas gestartet ist',r.art==='abbruch',r)}
{const{r}=await ruf('nachlauf');ok('Antwort kommt, auch wenn der Prozess nicht endet',r.ok&&r.text==='2+2 ist 4.',r);const p=await bis(()=>lies('pids.json'));ok('Nachlaufender Prozess wird beendet',await bis(()=>!lebt(p[0])),p)}

/* ---- Terminal ---- */
{const w={datei:'/a/claude',kommando:'/a b/claude',vor:[]},l=I.terminals({plattform:'linux',env:{TERMINAL:'kitty'},w});ok('Terminal Linux: eigenes zuerst, dann die üblichen',l[0][0]==='kitty'&&['konsole','gnome-terminal','alacritty','foot','xterm'].every(n=>l.some(x=>x[0]===n))&&l.every(x=>x[1][x[1].length-1]==='/a b/claude'));
 ok('Terminal Linux: zum Installieren ohne Befehl',I.terminals({plattform:'linux',env:{TERMINAL:'x; rm -rf /'},w:null}).every(x=>x[1].length===0&&/^[\w-]+$/.test(x[0])));
 const v=I.terminals({plattform:'win32',env:{SystemRoot:'C:\\Windows'},w});ok('Terminal Windows: ohne Pfad in der Befehlszeile',v[0][0]==='C:\\Windows\\System32\\cmd.exe'&&!v[0][1].join(' ').includes('/a')&&v[0][1].join(' ')==='/d /c start "" cmd.exe /d /k claude',v);
 const rufe=[],starte=(k,a,o)=>{const E=new(require('node:events'))();E.unref=()=>{};E.stdin=E.stdout=E.stderr=null;if(o.stdio!=='ignore')return require('node:child_process').spawn(k,a,o);rufe.push([k,a,o]);setImmediate(()=>rufe.length<3?E.emit('error',Error('ENOENT')):E.emit('exit',0));return E};
 const B=bank('frage',{starte,plattform:process.platform,env:{ANTHROPIC_API_KEY:'nicht weitergeben'}}),r=await B.terminal('start');ok('Terminal: probiert der Reihe nach',WIN?r.ok===false&&rufe.length===1:r.ok&&rufe.length===3,r);ok('Terminal: ohne Schlüssel aus der Umgebung, ohne Shell',rufe.every(x=>!('ANTHROPIC_API_KEY'in x[2].env)&&x[2].shell===false))}

/* ---- Anschluss ---- */
{const H={},ipcMain={handle:(n,f)=>H[n]=f},app={getPath:()=>path.join(W,'anschluss'),on(n,f){H['app:'+n]=f}};let erlaubt=false;require('../claude.js').verbinde({ipcMain,app,darf:()=>erlaubt});
 ok('Anschluss: alle Kanäle sind da',['claude:stand','claude:frag','claude:abbruch','claude:terminal','app:will-quit'].every(k=>typeof H[k]==='function'));
 let nein=0;for(const k of['claude:stand','claude:frag','claude:abbruch','claude:terminal'])try{await H[k]({sender:{}},{})}catch(_){nein++}ok('Anschluss: Fremde Absender bekommen nichts',nein===4)}

await schlaf(200);fs.rmSync(W,{recursive:true,force:true,maxRetries:5,retryDelay:200});
console.log(`${gut} von ${gut+schlecht.length} Prüfungen bestanden`);process.exit(schlecht.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
