'use strict';
/* ChronOS Kairos as a program for Windows and Linux: a window around the web app from the main folder.
   The page comes out of the program package through its own scheme app://kairos/. The storage with the plan is tied to
   this origin, so the scheme and the name must never change.
   Rules: the page runs sandboxed (sandbox, contextIsolation), gets only what preload.js shows, cannot go anywhere else,
   and the computer's browser opens all other addresses. */
const {app,BrowserWindow,Menu,dialog,ipcMain,nativeImage,nativeTheme,protocol,screen,session,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path');

const HERKUNFT='app://kairos',START=HERKUNFT+'/index.html';
const WEB=path.join(__dirname,app.isPackaged?'web':'..');
const WIN=process.platform==='win32';
let fenster=null,gemeldet=false;/* gemeldet: a crash has already been reported or is intended */

/* ==================== Storage location ==================== */
/* Always the same folder, whatever the program is called. Two exceptions: --user-data-dir (tests), and for the portable version
   a folder “Kairos-Data” next to the file. If you create it, your plan travels with you on the stick. Earlier versions called it “Kairos-Daten”. */
if(!app.commandLine.hasSwitch('user-data-dir')){
 const dir=process.env.PORTABLE_EXECUTABLE_DIR,neben=dir&&['Kairos-Data','Kairos-Daten'].map(n=>path.join(dir,n)).find(p=>fs.existsSync(p));
 app.setPath('userData',neben||path.join(app.getPath('appData'),app.isPackaged?'ChronOS Kairos':'ChronOS Kairos Entwicklung'))}
const ORDNER=app.getPath('userData');

/* On systems such as Ubuntu 24.04 an AppImage cannot open a sandboxed view, so the launcher adds --no-sandbox.
   Kairos does not run without the sandbox. Instead of failing silently it says which package fits. */
const OHNE=!!process.env.APPIMAGE&&app.commandLine.hasSwitch('no-sandbox');
if(!OHNE)app.enableSandbox();
app.setAppUserModelId('io.github.shrarus.kairos');
/* Texts Chromium brings along (date fields, file buttons) are English, with the day first, Monday as the first day and 24 hours.
   Linux reads the language from the environment while starting. Afterwards the old value returns, so programs opened from here keep their language. */
const SPRACHE=process.env.LANGUAGE;
app.commandLine.appendSwitch('lang','en-GB');
if(!WIN)process.env.LANGUAGE='en_GB';
app.whenReady().then(()=>{if(WIN)return;if(SPRACHE===undefined)delete process.env.LANGUAGE;else process.env.LANGUAGE=SPRACHE});
nativeTheme.themeSource='dark';
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,codeCache:true}}]);

/* ==================== Files of the page ==================== */
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
/* Only these paths exist. A name starts with a letter or a digit, “..” does not match. */
const ERLAUBT=/^\/(?:index\.html|manifest\.webmanifest|(?:css|js|fonts|icons)\/\w[\w.-]*)$/;
const nichts=()=>new Response('Not found',{status:404,headers:{'content-type':'text/plain; charset=utf-8'}});
async function liefere(q){
 let u;try{u=new URL(q.url)}catch(_){return nichts()}
 const p=u.pathname==='/'?'/index.html':u.pathname;
 if(q.method!=='GET'||u.host!=='kairos'||!ERLAUBT.test(p))return nichts();
 try{return new Response(await fs.promises.readFile(path.join(WEB,p)),{headers:{'content-type':TYP[path.extname(p)]||'application/octet-stream','x-content-type-options':'nosniff','content-security-policy':"frame-ancestors 'none'"}})}
 catch(_){return nichts()}}

/* ==================== Check senders and addresses ==================== */
/* Only the page itself may ask for anything: the main frame of the one window, loaded from app://kairos/ */
const eigen=u=>typeof u==='string'&&u.startsWith(HERKUNFT+'/');
function darf(e){const f=e?.senderFrame;return!!f&&!!fenster&&!fenster.isDestroyed()&&f===fenster.webContents.mainFrame&&eigen(f.url)}
/* The same kinds of addresses the page accepts as a link (okUrl in js/core.js). Anything that does not lead to the web asks first. */
function nachDraussen(u){
 let z;try{z=new URL(u)}catch(_){return}
 const weiter=()=>shell.openExternal(z.href).catch(()=>{});
 if(/^https?:$/.test(z.protocol)){if(!z.username&&!z.password)weiter();return}
 if(!/^(mailto|obsidian):$/.test(z.protocol)||!fenster)return;
 dialog.showMessageBox(fenster,{type:'question',title:'Kairos',message:z.protocol==='mailto:'?'Open your email program?':'Open Obsidian?',detail:z.href.slice(0,300),buttons:['Open','Cancel'],defaultId:0,cancelId:1,noLink:true}).then(r=>{if(r.response===0)weiter()})}
app.on('web-contents-created',(_,w)=>{
 w.on('will-attach-webview',e=>e.preventDefault());
 for(const n of['will-navigate','will-frame-navigate','will-redirect'])w.on(n,e=>{if(!eigen(e.url))e.preventDefault()});
 w.setWindowOpenHandler(({url})=>{nachDraussen(url);return{action:'deny'}})});

const RECHTE=new Set(['notifications','clipboard-sanitized-write','persistent-storage']);
function sichere(s){
 s.setPermissionRequestHandler((_,recht,antwort,d)=>antwort(RECHTE.has(recht)&&eigen(d.requestingUrl)));
 s.setPermissionCheckHandler((_,recht,herkunft)=>RECHTE.has(recht)&&/^app:\/\/kairos\/?$/.test(herkunft));
 s.setDevicePermissionHandler(()=>false);
 s.setSpellCheckerLanguages([]);s.setSpellCheckerEnabled(false);/* would otherwise load dictionaries from someone else's server */
 s.on('will-download',(e,d)=>{
  if(!d.getURL().startsWith('blob:'+HERKUNFT+'/')){e.preventDefault();return}
  const n=d.getFilename(),art=path.extname(n).slice(1);
  d.setSaveDialogOptions({title:'Save as',defaultPath:path.join(app.getPath('downloads'),n),filters:[...(art?[{name:art.toUpperCase()+' file',extensions:[art]}]:[]),{name:'All files',extensions:['*']}]})})}

/* ==================== Window ==================== */
/* Size and position are in fenster.json. If the old place is no longer on any screen, the window opens in the middle. */
const MERK=path.join(ORDNER,'fenster.json');
function gemerkt(){
 let m={};try{m=JSON.parse(fs.readFileSync(MERK,'utf8'))||{}}catch(_){}
 const z=['x','y','width','height'].every(k=>Number.isInteger(m[k]))?m:null,flaeche=screen.getPrimaryDisplay().workArea;
 const da=z&&screen.getAllDisplays().some(({workArea:a})=>z.x<a.x+a.width-80&&z.x+z.width>a.x+80&&z.y>=a.y-10&&z.y<a.y+a.height-60);
 return{ort:{width:Math.max(380,z?.width||Math.min(1440,flaeche.width)),height:Math.max(480,z?.height||Math.min(940,flaeche.height)),...(da&&{x:z.x,y:z.y})},gross:m.gross===true||!z&&flaeche.width<=1440}}
function merke(){
 if(!fenster||fenster.isDestroyed()||fenster.isFullScreen())return;
 try{fs.mkdirSync(ORDNER,{recursive:true});fs.writeFileSync(MERK,JSON.stringify({...fenster.getNormalBounds(),gross:fenster.isMaximized()}))}catch(_){}}

/* Does this system write 2,5 or 2.5? The page itself always runs in English, but Excel reads exported tables in the language of the system. */
function komma(){try{return(1.5).toLocaleString(app.getSystemLocale())[1]===','}catch(_){return false}}

function oeffne(){
 const{ort,gross}=gemerkt();
 fenster=new BrowserWindow({...ort,minWidth:380,minHeight:480,show:false,title:'Kairos',backgroundColor:'#000000',
  ...(!WIN&&{icon:path.join(WEB,'icons','512.png')}),
  webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,spellcheck:false,devTools:!app.isPackaged,
   additionalArguments:['--kairos='+encodeURIComponent(JSON.stringify({fassung:app.getVersion(),system:WIN?'windows':'linux',ordner:ORDNER,komma:komma()}))]}});
 const w=fenster.webContents;fenster.setMenuBarVisibility(false);
 fenster.once('ready-to-show',()=>{if(gross)fenster.maximize();fenster.show()});
 fenster.on('page-title-updated',e=>e.preventDefault());
 let t;for(const n of['resize','move','maximize','unmaximize'])fenster.on(n,()=>{clearTimeout(t);t=setTimeout(merke,600)});
 fenster.on('close',()=>{clearTimeout(t);merke();sichereSpeicher()});
 fenster.on('closed',()=>{clearTimeout(t);fenster=null});
 /* Chromium writes the page's storage with some delay. As soon as the window is no longer in front or Windows shuts down, everything should be on disk. */
 for(const n of['blur','minimize','query-session-end','session-end'])fenster.on(n,sichereSpeicher);

 /* The page holds up closing when something is not saved yet */
 w.on('will-prevent-unload',e=>{if(dialog.showMessageBoxSync(fenster,{type:'warning',title:'Kairos',message:'Not everything is saved yet',detail:'The latest changes have not arrived yet. Leave the window open for a moment, or download a backup under “Storage”.',buttons:['Keep open','Close anyway'],defaultId:0,cancelId:0,noLink:true})===1)e.preventDefault()});
 w.on('render-process-gone',(_,d)=>{if(d.reason!=='clean-exit')abgestuerzt()});
 /* After “Keep open” Electron reports the window as unresponsive five seconds later, even if it has long been running again. So ask the view itself first. */
 const lebt=()=>Promise.race([w.executeJavaScript('1').then(()=>true,()=>false),new Promise(r=>setTimeout(r,2000,false))]);
 let warten=null;
 fenster.on('unresponsive',async()=>{if(warten)return;const a=warten=new AbortController();
  if(await lebt()||a.signal.aborted||gemeldet||!fenster){warten=null;return}
  const r=await dialog.showMessageBox(fenster,{type:'question',title:'Kairos',message:'Kairos is not responding',detail:'It may still be calculating. If this lasts, reloading helps. Everything you have already saved is kept.',buttons:['Wait','Reload'],defaultId:0,cancelId:0,noLink:true,signal:a.signal});
  warten=null;if(r.response===1&&!a.signal.aborted&&fenster){gemeldet=true;w.once('render-process-gone',()=>{gemeldet=false;w.reload()});w.forcefullyCrashRenderer()}});
 fenster.on('responsive',()=>warten?.abort());
 w.on('context-menu',(_,d)=>kontext(d));
 w.on('zoom-changed',(_,r)=>zoom(r==='in'?1:-1));
 w.loadURL(START)}

const sichereSpeicher=()=>{try{session.defaultSession.flushStorageData()}catch(_){}};
async function abgestuerzt(){
 if(gemeldet||!fenster)return;gemeldet=true;
 const r=await dialog.showMessageBox(fenster,{type:'error',title:'Kairos',message:'The view has crashed',detail:'Your plan is still on this computer. Reload the view to continue. If this happens often, please report it under “Storage”, “Program”.',buttons:['Reload','Quit'],defaultId:0,cancelId:0,noLink:true});
 gemeldet=false;if(r.response===1)app.quit();else fenster?.webContents.reload()}

/* ==================== Menu, zoom, right mouse button ==================== */
function zoom(n){const w=fenster?.webContents;if(w)w.setZoomLevel(n?Math.max(-3,Math.min(5,w.getZoomLevel()+n*.5)):0)}
/* There is no visible menu bar, it only carries the shortcuts. Everything else is in the page, see the section “Program” under “Storage”. */
const kuerzel=(accelerator,click)=>({label:accelerator,accelerator,click,acceleratorWorksWhenHidden:true});
const menue=()=>Menu.buildFromTemplate([{label:'Kairos',submenu:[
 ...['Ctrl+Plus','Ctrl+=','Ctrl+numadd'].map(k=>kuerzel(k,()=>zoom(1))),...['Ctrl+-','Ctrl+numsub'].map(k=>kuerzel(k,()=>zoom(-1))),...['Ctrl+0','Ctrl+num0'].map(k=>kuerzel(k,()=>zoom(0))),
 kuerzel('F11',()=>fenster?.setFullScreen(!fenster.isFullScreen())),kuerzel('F5',()=>fenster?.webContents.reload()),kuerzel('Ctrl+Q',()=>app.quit()),
 ...(app.isPackaged?[]:[kuerzel('F12',()=>fenster?.webContents.toggleDevTools())])]}]);
function kontext(d){
 const f=d.editFlags,z=[];
 if(d.isEditable)z.push({label:'Cut',role:'cut',enabled:f.canCut},{label:'Copy',role:'copy',enabled:f.canCopy},{label:'Paste',role:'paste',enabled:f.canPaste},{type:'separator'},{label:'Select all',role:'selectAll',enabled:f.canSelectAll});
 else if(d.selectionText.trim())z.push({label:'Copy',role:'copy'});
 if(/^https?:/.test(d.linkURL))z.push(...(z.length?[{type:'separator'}]:[]),{label:'Open link in browser',click:()=>nachDraussen(d.linkURL)},{label:'Copy address',click:()=>require('electron').clipboard.writeText(d.linkURL)});
 if(z.length)Menu.buildFromTemplate(z).popup({window:fenster})}

/* ==================== What the page may ask for ==================== */
/* Open items on the icon: on Windows a small picture from the page (at most 64 pixels wide), on Linux the number where the desktop shows it */
ipcMain.handle('kairos:zahl',(e,n,bild)=>{
 if(!darf(e)||!Number.isInteger(n)||n<0||n>9999)return;
 if(!WIN){app.setBadgeCount(n);return}
 let b=null;if(n&&typeof bild==='string'&&bild.length<20000&&bild.startsWith('data:image/png;base64,')){b=nativeImage.createFromDataURL(bild);const g=b.getSize();if(b.isEmpty()||g.width>64||g.height>64)b=null}
 fenster.setOverlayIcon(b,n?n+' open':'')});
ipcMain.handle('kairos:ordner',e=>darf(e)?shell.openPath(ORDNER):undefined);
ipcMain.handle('kairos:zeigen',e=>{if(!darf(e))return;if(fenster.isMinimized())fenster.restore();fenster.show();fenster.focus()});

/* ==================== Start ==================== */
process.on('uncaughtException',f=>{console.error(f);if(app.isReady())dialog.showErrorBox('Kairos reported an error',`Your plan is not affected. If the program no longer works properly, restart it.\n\n${String(f?.stack||f).slice(0,900)}`)});
if(OHNE)app.whenReady().then(()=>{dialog.showErrorBox('Kairos does not start as an AppImage here','This system does not let an AppImage sandbox its view, and Kairos does not start without that protection. On Ubuntu and Debian, use the deb package. You will find it next to this file on the releases page:\n\nhttps://github.com/Shrarus/chronos-kairos/releases');app.exit(1)});
else if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',()=>{if(!fenster)return;if(fenster.isMinimized())fenster.restore();fenster.show();fenster.focus()});
 app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(()=>{
  protocol.handle('app',liefere);sichere(session.defaultSession);Menu.setApplicationMenu(menue());
  /* Connection to Claude Code on this computer. If the file is missing or fails, everything else still runs. */
  try{require('./claude').verbinde({ipcMain,app,shell,darf})}catch(f){if(f.code!=='MODULE_NOT_FOUND')console.error(f)}
  oeffne()})}
