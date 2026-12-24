'use strict';
/* ChronOS Kairos als Programm für Windows und Linux: ein Fenster um die Web-App aus dem Hauptordner.
   Die Seite kommt über das eigene Schema app://kairos/ aus dem Programmpaket. An dieser Herkunft hängt der Speicher
   mit dem Plan, darum dürfen Schema und Name sich nie ändern.
   Regeln: Die Seite läuft abgeschottet (sandbox, contextIsolation), bekommt nur, was preload.js zeigt, kommt nirgendwo anders hin,
   und fremde Adressen öffnet der Browser des Rechners. */
const {app,BrowserWindow,Menu,dialog,ipcMain,nativeImage,nativeTheme,protocol,screen,session,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path');

const HERKUNFT='app://kairos',START=HERKUNFT+'/index.html';
const WEB=path.join(__dirname,app.isPackaged?'web':'..');
const WIN=process.platform==='win32';
let fenster=null,gemeldet=false;/* gemeldet: Ein Absturz ist schon gemeldet oder gewollt */

/* ==================== Speicherort ==================== */
/* Immer derselbe Ordner, egal wie das Programm heißt. Zwei Ausnahmen: --user-data-dir (Prüfungen), und bei der tragbaren Fassung
   ein Ordner „Kairos-Daten“ neben der Datei. Wer ihn anlegt, nimmt seinen Plan auf dem Stick mit. */
if(!app.commandLine.hasSwitch('user-data-dir')){
 const neben=process.env.PORTABLE_EXECUTABLE_DIR&&path.join(process.env.PORTABLE_EXECUTABLE_DIR,'Kairos-Daten');
 app.setPath('userData',neben&&fs.existsSync(neben)?neben:path.join(app.getPath('appData'),app.isPackaged?'ChronOS Kairos':'ChronOS Kairos Entwicklung'))}
const ORDNER=app.getPath('userData');

/* Ein AppImage kann auf Systemen wie Ubuntu 24.04 keine abgeschottete Ansicht öffnen, der Starter hängt dann --no-sandbox an.
   Ohne Abschottung läuft Kairos nicht. Statt still zu scheitern, sagt es, welches Paket passt. */
const OHNE=!!process.env.APPIMAGE&&app.commandLine.hasSwitch('no-sandbox');
if(!OHNE)app.enableSandbox();
app.setAppUserModelId('io.github.shrarus.kairos');
nativeTheme.themeSource='dark';
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,codeCache:true}}]);

/* ==================== Dateien der Seite ==================== */
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
/* Nur diese Pfade gibt es. Ein Name beginnt mit einem Buchstaben oder einer Ziffer, „..“ passt nicht. */
const ERLAUBT=/^\/(?:index\.html|manifest\.webmanifest|(?:css|js|fonts|icons)\/\w[\w.-]*)$/;
const nichts=()=>new Response('Nicht gefunden',{status:404,headers:{'content-type':'text/plain; charset=utf-8'}});
async function liefere(q){
 let u;try{u=new URL(q.url)}catch(_){return nichts()}
 const p=u.pathname==='/'?'/index.html':u.pathname;
 if(q.method!=='GET'||u.host!=='kairos'||!ERLAUBT.test(p))return nichts();
 try{return new Response(await fs.promises.readFile(path.join(WEB,p)),{headers:{'content-type':TYP[path.extname(p)]||'application/octet-stream','x-content-type-options':'nosniff','content-security-policy':"frame-ancestors 'none'"}})}
 catch(_){return nichts()}}

/* ==================== Absender und Adressen prüfen ==================== */
/* Nur die Seite selbst darf etwas verlangen: Hauptrahmen des einen Fensters, geladen von app://kairos/ */
const eigen=u=>typeof u==='string'&&u.startsWith(HERKUNFT+'/');
function darf(e){const f=e?.senderFrame;return!!f&&!!fenster&&!fenster.isDestroyed()&&f===fenster.webContents.mainFrame&&eigen(f.url)}
/* Dieselben Arten von Adressen, die die Seite als Verweis zulässt (okUrl in js/kern.js). Alles, was nicht ins Netz führt, wird vorher gefragt. */
function nachDraussen(u){
 let z;try{z=new URL(u)}catch(_){return}
 const weiter=()=>shell.openExternal(z.href).catch(()=>{});
 if(/^https?:$/.test(z.protocol)){if(!z.username&&!z.password)weiter();return}
 if(!/^(mailto|obsidian):$/.test(z.protocol)||!fenster)return;
 dialog.showMessageBox(fenster,{type:'question',title:'Kairos',message:z.protocol==='mailto:'?'E-Mail-Programm öffnen?':'Obsidian öffnen?',detail:z.href.slice(0,300),buttons:['Öffnen','Abbrechen'],defaultId:0,cancelId:1,noLink:true}).then(r=>{if(r.response===0)weiter()})}
app.on('web-contents-created',(_,w)=>{
 w.on('will-attach-webview',e=>e.preventDefault());
 for(const n of['will-navigate','will-frame-navigate','will-redirect'])w.on(n,e=>{if(!eigen(e.url))e.preventDefault()});
 w.setWindowOpenHandler(({url})=>{nachDraussen(url);return{action:'deny'}})});

const RECHTE=new Set(['notifications','clipboard-sanitized-write','persistent-storage']);
function sichere(s){
 s.setPermissionRequestHandler((_,recht,antwort,d)=>antwort(RECHTE.has(recht)&&eigen(d.requestingUrl)));
 s.setPermissionCheckHandler((_,recht,herkunft)=>RECHTE.has(recht)&&/^app:\/\/kairos\/?$/.test(herkunft));
 s.setDevicePermissionHandler(()=>false);
 s.setSpellCheckerLanguages([]);s.setSpellCheckerEnabled(false);/* lüde sonst Wörterbücher von einem fremden Rechner */
 s.on('will-download',(e,d)=>{
  if(!d.getURL().startsWith('blob:'+HERKUNFT+'/')){e.preventDefault();return}
  const n=d.getFilename(),art=path.extname(n).slice(1);
  d.setSaveDialogOptions({title:'Speichern unter',defaultPath:path.join(app.getPath('downloads'),n),filters:[...(art?[{name:art.toUpperCase()+'-Datei',extensions:[art]}]:[]),{name:'Alle Dateien',extensions:['*']}]})})}

/* ==================== Fenster ==================== */
/* Größe und Ort stehen in fenster.json. Liegt der alte Platz auf keinem Bildschirm mehr, geht das Fenster in der Mitte auf. */
const MERK=path.join(ORDNER,'fenster.json');
function gemerkt(){
 let m={};try{m=JSON.parse(fs.readFileSync(MERK,'utf8'))||{}}catch(_){}
 const z=['x','y','width','height'].every(k=>Number.isInteger(m[k]))?m:null,flaeche=screen.getPrimaryDisplay().workArea;
 const da=z&&screen.getAllDisplays().some(({workArea:a})=>z.x<a.x+a.width-80&&z.x+z.width>a.x+80&&z.y>=a.y-10&&z.y<a.y+a.height-60);
 return{ort:{width:Math.max(380,z?.width||Math.min(1440,flaeche.width)),height:Math.max(480,z?.height||Math.min(940,flaeche.height)),...(da&&{x:z.x,y:z.y})},gross:m.gross===true||!z&&flaeche.width<=1440}}
function merke(){
 if(!fenster||fenster.isDestroyed()||fenster.isFullScreen())return;
 try{fs.mkdirSync(ORDNER,{recursive:true});fs.writeFileSync(MERK,JSON.stringify({...fenster.getNormalBounds(),gross:fenster.isMaximized()}))}catch(_){}}

function oeffne(){
 const{ort,gross}=gemerkt();
 fenster=new BrowserWindow({...ort,minWidth:380,minHeight:480,show:false,title:'Kairos',backgroundColor:'#000000',
  ...(!WIN&&{icon:path.join(WEB,'icons','512.png')}),
  webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,spellcheck:false,devTools:!app.isPackaged,
   additionalArguments:['--kairos='+encodeURIComponent(JSON.stringify({fassung:app.getVersion(),system:WIN?'windows':'linux',ordner:ORDNER}))]}});
 const w=fenster.webContents;fenster.setMenuBarVisibility(false);
 fenster.once('ready-to-show',()=>{if(gross)fenster.maximize();fenster.show()});
 fenster.on('page-title-updated',e=>e.preventDefault());
 let t;for(const n of['resize','move','maximize','unmaximize'])fenster.on(n,()=>{clearTimeout(t);t=setTimeout(merke,600)});
 fenster.on('close',()=>{clearTimeout(t);merke();sichereSpeicher()});
 fenster.on('closed',()=>{clearTimeout(t);fenster=null});
 /* Chromium schreibt den Speicher der Seite mit etwas Verzug. Sobald das Fenster nicht mehr vorn ist oder Windows herunterfährt, soll alles auf der Platte sein. */
 for(const n of['blur','minimize','query-session-end','session-end'])fenster.on(n,sichereSpeicher);

 /* Die Seite hält das Schließen auf, wenn etwas noch nicht gesichert ist */
 w.on('will-prevent-unload',e=>{if(dialog.showMessageBoxSync(fenster,{type:'warning',title:'Kairos',message:'Noch nicht alles ist gesichert',detail:'Die letzten Änderungen sind noch nicht angekommen. Lass das Fenster einen Moment offen, oder lade unter „Speicher“ eine Sicherung herunter.',buttons:['Offen lassen','Trotzdem schließen'],defaultId:0,cancelId:0,noLink:true})===1)e.preventDefault()});
 w.on('render-process-gone',(_,d)=>{if(d.reason!=='clean-exit')abgestuerzt()});
 /* Nach „Offen lassen“ meldet Electron fünf Sekunden später auch ein Fenster, das längst wieder läuft. Darum erst die Ansicht selbst fragen. */
 const lebt=()=>Promise.race([w.executeJavaScript('1').then(()=>true,()=>false),new Promise(r=>setTimeout(r,2000,false))]);
 let warten=null;
 fenster.on('unresponsive',async()=>{if(warten)return;const a=warten=new AbortController();
  if(await lebt()||a.signal.aborted||gemeldet||!fenster){warten=null;return}
  const r=await dialog.showMessageBox(fenster,{type:'question',title:'Kairos',message:'Kairos antwortet gerade nicht',detail:'Vielleicht rechnet es noch. Neu laden hilft, wenn es so bleibt. Was du schon gespeichert hast, bleibt erhalten.',buttons:['Warten','Neu laden'],defaultId:0,cancelId:0,noLink:true,signal:a.signal});
  warten=null;if(r.response===1&&!a.signal.aborted&&fenster){gemeldet=true;w.once('render-process-gone',()=>{gemeldet=false;w.reload()});w.forcefullyCrashRenderer()}});
 fenster.on('responsive',()=>warten?.abort());
 w.on('context-menu',(_,d)=>kontext(d));
 w.on('zoom-changed',(_,r)=>zoom(r==='in'?1:-1));
 w.loadURL(START)}

const sichereSpeicher=()=>{try{session.defaultSession.flushStorageData()}catch(_){}};
async function abgestuerzt(){
 if(gemeldet||!fenster)return;gemeldet=true;
 const r=await dialog.showMessageBox(fenster,{type:'error',title:'Kairos',message:'Die Anzeige ist abgestürzt',detail:'Dein Plan liegt weiter auf diesem Rechner. Lade die Ansicht neu, um weiterzuarbeiten. Kommt das öfter vor, melde es bitte unter „Speicher“, „Programm“.',buttons:['Neu laden','Beenden'],defaultId:0,cancelId:0,noLink:true});
 gemeldet=false;if(r.response===1)app.quit();else fenster?.webContents.reload()}

/* ==================== Menü, Zoom, rechte Maustaste ==================== */
function zoom(n){const w=fenster?.webContents;if(w)w.setZoomLevel(n?Math.max(-3,Math.min(5,w.getZoomLevel()+n*.5)):0)}
/* Eine Menüzeile gibt es nicht zu sehen, sie trägt nur die Kürzel. Alles andere steht in der Seite, siehe Abschnitt „Programm“ unter „Speicher“. */
const kuerzel=(accelerator,click)=>({label:accelerator,accelerator,click,acceleratorWorksWhenHidden:true});
const menue=()=>Menu.buildFromTemplate([{label:'Kairos',submenu:[
 ...['Ctrl+Plus','Ctrl+=','Ctrl+numadd'].map(k=>kuerzel(k,()=>zoom(1))),...['Ctrl+-','Ctrl+numsub'].map(k=>kuerzel(k,()=>zoom(-1))),...['Ctrl+0','Ctrl+num0'].map(k=>kuerzel(k,()=>zoom(0))),
 kuerzel('F11',()=>fenster?.setFullScreen(!fenster.isFullScreen())),kuerzel('F5',()=>fenster?.webContents.reload()),kuerzel('Ctrl+Q',()=>app.quit()),
 ...(app.isPackaged?[]:[kuerzel('F12',()=>fenster?.webContents.toggleDevTools())])]}]);
function kontext(d){
 const f=d.editFlags,z=[];
 if(d.isEditable)z.push({label:'Ausschneiden',role:'cut',enabled:f.canCut},{label:'Kopieren',role:'copy',enabled:f.canCopy},{label:'Einfügen',role:'paste',enabled:f.canPaste},{type:'separator'},{label:'Alles markieren',role:'selectAll',enabled:f.canSelectAll});
 else if(d.selectionText.trim())z.push({label:'Kopieren',role:'copy'});
 if(/^https?:/.test(d.linkURL))z.push(...(z.length?[{type:'separator'}]:[]),{label:'Link im Browser öffnen',click:()=>nachDraussen(d.linkURL)},{label:'Adresse kopieren',click:()=>require('electron').clipboard.writeText(d.linkURL)});
 if(z.length)Menu.buildFromTemplate(z).popup({window:fenster})}

/* ==================== Was die Seite verlangen darf ==================== */
/* Offene Punkte am Symbol: unter Windows ein kleines Bild von der Seite (höchstens 64 Bildpunkte breit), unter Linux die Zahl, wo der Schreibtisch sie zeigt */
ipcMain.handle('kairos:zahl',(e,n,bild)=>{
 if(!darf(e)||!Number.isInteger(n)||n<0||n>9999)return;
 if(!WIN){app.setBadgeCount(n);return}
 let b=null;if(n&&typeof bild==='string'&&bild.length<20000&&bild.startsWith('data:image/png;base64,')){b=nativeImage.createFromDataURL(bild);const g=b.getSize();if(b.isEmpty()||g.width>64||g.height>64)b=null}
 fenster.setOverlayIcon(b,n?n+' offen':'')});
ipcMain.handle('kairos:ordner',e=>darf(e)?shell.openPath(ORDNER):undefined);
ipcMain.handle('kairos:zeigen',e=>{if(!darf(e))return;if(fenster.isMinimized())fenster.restore();fenster.show();fenster.focus()});

/* ==================== Start ==================== */
process.on('uncaughtException',f=>{console.error(f);if(app.isReady())dialog.showErrorBox('Kairos hat einen Fehler gemeldet',`Dein Plan ist davon nicht betroffen. Wenn das Programm nicht mehr richtig läuft, starte es neu.\n\n${String(f?.stack||f).slice(0,900)}`)});
if(OHNE)app.whenReady().then(()=>{dialog.showErrorBox('Kairos startet hier nicht als AppImage','Dieses System lässt nicht zu, dass ein AppImage seine Ansicht abschottet, und ohne diesen Schutz startet Kairos nicht. Nimm unter Ubuntu und Debian das deb-Paket. Es liegt neben dieser Datei auf der Seite mit den Veröffentlichungen:\n\nhttps://github.com/Shrarus/chronos-kairos/releases');app.exit(1)});
else if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',()=>{if(!fenster)return;if(fenster.isMinimized())fenster.restore();fenster.show();fenster.focus()});
 app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(()=>{
  protocol.handle('app',liefere);sichere(session.defaultSession);Menu.setApplicationMenu(menue());
  /* Verbindung zu Claude Code auf diesem Rechner. Fehlt die Datei oder scheitert sie, läuft alles andere trotzdem. */
  try{require('./claude').verbinde({ipcMain,app,shell,darf})}catch(f){if(f.code!=='MODULE_NOT_FOUND')console.error(f)}
  oeffne()})}
