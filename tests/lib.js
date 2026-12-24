/* Test helper. Starts a small server on this computer and opens the app in Chromium (Playwright).
   const T=require('./lib'),{ok}=T;
   T.run(async()=>{const t=await T.auf({w:1440,h:1000,look:'arkan',plan:'leer'|{items,x},ansicht:'heute',jetzt:'2027-03-10T10:00:00',linse:'bruch',mv:true}),p=t.p;…})
   More settings: touch, dsf, ruhe, ui {state of the device}, lager {localStorage key:value}, sw:true (with service worker),
   datei:'/path/Kairos.html' opens this file instead of the app on the small server,
   netz: async(route,url)=>… answers requests to other hosts. Without “netz” every such request is blocked and reported as an error.
   T.teile({zonen:async()=>{…},netz:async()=>{…}}) splits a long test: node tests/faults.js runs all parts, node tests/faults.js zonen,netz only these.
   NUR=ai,mod-ai  takes only these files (name without extension) from the working folder, everything else from STAND (frozen copy). */
const{chromium}=require('playwright'),path=require('path'),fs=require('fs'),http=require('http');
const WURZEL=path.join(__dirname,'..'),STAND=process.env.STAND||path.join(WURZEL,'..','kairos-stand'),NUR=process.env.NUR?process.env.NUR.split(','):null,BILD=process.env.BILD||path.join(WURZEL,'.bild');
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.md':'text/plain; charset=utf-8'};
const datei=f=>{const n=path.basename(f).replace(/\.\w+$/,'');return path.join(NUR&&!NUR.includes(n)&&fs.existsSync(path.join(STAND,f))?STAND:WURZEL,f)};
let srv=null,url='';
function server(){return srv?Promise.resolve(url):new Promise(r=>{srv=http.createServer((q,a)=>{const u=new URL(q.url,'http://x');let f=path.normalize(decodeURIComponent(u.pathname)).replace(/^[/\\]+/,'');if(!f||f==='.')f='index.html';const d=datei(f);
 if(f.startsWith('..')||!fs.existsSync(d)||!fs.statSync(d).isFile()){a.writeHead(404);return a.end()}
 a.writeHead(200,{'content-type':TYP[path.extname(d)]||'application/octet-stream','cache-control':'no-store'});a.end(fs.readFileSync(d))}).listen(0,'127.0.0.1',()=>{url='http://localhost:'+srv.address().port+'/';r(url)})})}
let gut=0,schlecht=0,b=null;const offen=[],seiten=new Set();
const ok=(n,w,z='')=>{if(w)gut++;else{schlecht++;console.log('FAIL',n,z===''?'':JSON.stringify(z)?.slice(0,400))}return!!w};
async function auf(o={}){b=b||await chromium.launch();const U=o.datei?'file://'+o.datei:await server();
 const c=o.kontext||await b.newContext({viewport:{width:o.w||1440,height:o.h||1000},deviceScaleFactor:o.dsf||1,hasTouch:!!o.touch,isMobile:!!o.touch,reducedMotion:o.ruhe?'reduce':'no-preference',locale:'en-GB',timezoneId:'Europe/Berlin',serviceWorkers:o.sw?'allow':'block'});
 seiten.add(c);c.on('close',()=>seiten.delete(c));const p=await c.newPage(),log=[],fremd=[];if(!o.stumm)offen.push(log);p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/Service Worker registration blocked/.test(m.text()))log.push(m.text())});p.on('pageerror',e=>log.push('Page: '+e.message));
 await c.route(x=>x.origin!==new URL(U).origin&&x.protocol.startsWith('http'),async r=>{const q=new URL(r.request().url());fremd.push(r.request().method()+' '+q.href);if(o.netz)return o.netz(r,q);log.push('Foreign request: '+q.href);return r.abort()});
 if(o.jetzt)await p.clock.install({time:new Date(o.jetzt)});
 const plan=o.plan==='leer'||!o.plan?null:{cap:13,x:{},...o.plan};
 /* With file:// the storage is sometimes empty during the first milliseconds of a page and accepts nothing, see tools/onefile.py */
 await p.addInitScript(a=>{if(a.datei)for(let i=0,x=0;i<6e7;i++)x+=i%7;if(sessionStorage.getItem('test-da'))return;sessionStorage.setItem('test-da','1');localStorage.setItem('kairos2-look',JSON.stringify({look:a.look,mv:a.mv}));if(a.plan)localStorage.setItem('kairos2-daten',JSON.stringify({d:a.plan,b:null}));if(a.ui)localStorage.setItem('kairos2-ui',JSON.stringify(a.ui));for(const[k,v]of Object.entries(a.lager||{}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))},{look:o.look||'arkan',mv:o.mv!==false,plan,ui:o.ui,lager:o.lager,datei:!!o.datei});
 await p.goto(U+(o.suche||'')+'#'+(o.ansicht||'schlachtfeld'));if(o.jetzt)await p.clock.runFor(1500);else await p.waitForTimeout(o.warte||700);
 if(o.linse){await p.evaluate(id=>Linsen.auf(id,document.querySelector(`[data-linse="${id}"]`)),o.linse);if(o.jetzt)await p.clock.runFor(1600);else await p.waitForTimeout(1500)}
 const bild=(n,x={})=>{fs.mkdirSync(BILD,{recursive:true});return p.screenshot({path:path.join(BILD,n+'.png'),...x})};
 return{p,c,log,fremd,url:U,bild,ueber:()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)}}
async function run(f){const a=Date.now();try{await f()}catch(e){schlecht++;console.log('ABORTED',e.stack?.slice(0,900))}for(const l of offen)ok('no message in the console',!l.length,l.slice(0,4));await b?.close();srv?.close();console.log(path.basename(process.argv[1])+': '+gut+' good, '+schlecht+' bad, '+((Date.now()-a)/1000).toFixed(1)+' s');process.exit(schlecht?1:0)}
function teile(o,wahl=process.argv[2]){if(wahl==='--parts'){console.log(Object.keys(o).join(' '));process.exit(0)}
 return run(async()=>{for(const n of wahl?wahl.split(','):Object.keys(o)){if(!Object.hasOwn(o,n))throw Error('There is no such part: '+n+'. Available: '+Object.keys(o).join(', '));await o[n]();for(const c of[...seiten])await c.close()}})}
module.exports={auf,run,teile,ok,server,BILD,WURZEL,D:require('./data')};
