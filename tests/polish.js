/* The app on a phone: app bar, bar below with the button in the middle, filters, menu, sheets from below, gestures, backdrop, large text.
   Parts: node tests/polish.js rahmen,filter,blatt,wischen,sync,gross,quer,ansichten,leer,tisch */
const T=require('./lib'),{ok,D}=T,REICH=require('./data-rich'),WANN=D.HEUTE+'T10:00:00';
const HANDY={w:412,h:867,touch:true,dsf:1,mv:false},ruhe=(p,ms=250)=>p.waitForTimeout(ms);
/* One finger through the protocol of the browser */
const zug=async(t,x1,y1,x2,y2,{n=8,ms=12,halt=0}={})=>{const s=t.cdp||(t.cdp=await t.c.newCDPSession(t.p)),P=(x,y)=>[{x,y,id:0}];await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:P(x1,y1)});for(let i=1;i<=n;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:P(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n)});await t.p.waitForTimeout(ms)}if(halt)await t.p.waitForTimeout(halt);await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ruhe(t.p,320)};
const box=(p,s,i=0)=>p.evaluate(([s,i])=>{const e=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length)[i];if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,b:r.bottom,r:r.right}},[s,i]);
const geh=async(p,v,ms=250)=>{await p.evaluate(v=>{location.hash=v},v);await ruhe(p,ms)};
T.teile({
async rahmen(){
 for(const[w,h]of[[360,740],[412,867]]){const t=await T.auf({...HANDY,w,h,plan:REICH(80),ansicht:'zeitplan'}),p=t.p,n=w+' ';
  const o=await box(p,'#hn-bar'),u=await box(p,'#tabs'),pl=await box(p,'#hn-plus');
  ok(n+'one app bar with the name of the view',o.y===0&&o.h===52&&await p.textContent('#hn-titel b')==='Timeline',o);
  ok(n+'button in the middle of the bar below',Math.abs(pl.x+pl.w/2-w/2)<1&&pl.h>=56&&pl.w>=56,pl);ok(n+'no other round button',!await box(p,'.bd-fab'));
  const L=await p.evaluate(()=>[...document.querySelectorAll('#tabs button')].filter(b=>b.getClientRects().length&&b.id!=='hn-plus').map(b=>[b.textContent.trim(),b.scrollWidth-b.clientWidth,parseFloat(getComputedStyle(b).fontSize)]));ok(n+'labels fit and are readable',L.length===5&&L.every(z=>z[1]<=0&&z[2]>=11),L);
  const f=await box(p,'#filter #q');ok(n+'content begins early',f.y<110,f);
  await p.evaluate(()=>scrollTo(0,600));await ruhe(p);ok(n+'app bar leaves while scrolling down',(await box(p,'#hn-bar')).b<=1);await p.evaluate(()=>scrollBy(0,-60));await ruhe(p);ok(n+'and comes back while scrolling up',(await box(p,'#hn-bar')).y===0);
  await p.tap('#hn-titel');await ruhe(p);ok(n+'the name opens the other views',(await p.locator('dialog[open] [data-act="hn.auf"]').count())>5);await p.tap('dialog[open] [data-w="ziele"]');await ruhe(p,350);ok(n+'and goes there',await p.evaluate(()=>P.S.v)==='ziele');
  await geh(p,'tabelle');await p.tap('#hn-menue');await ruhe(p);const M=await p.evaluate(()=>[...document.querySelectorAll('dialog[open] .hn-l button')].map(b=>b.textContent));ok(n+'buttons of the view are in its menu',M.some(z=>/CSV/.test(z))&&M.some(z=>/Undo/.test(z)),M);
  await p.evaluate(()=>document.querySelector('dialog[open]').close());await p.tap('#hn-plus');await ruhe(p);ok(n+'the middle button opens the quick entry',await box(p,'.bd-pal'));await p.evaluate(()=>document.querySelector('dialog[open]').close());
  await p.tap('#hn-suche');await ruhe(p);ok(n+'the magnifying glass opens the search',await p.evaluate(()=>!document.querySelector('#bd-erg').hidden));await p.evaluate(()=>document.querySelector('dialog[open]').close());
  await p.tap('#hn-sync');await ruhe(p);ok(n+'the sign of the storage opens it',await p.evaluate(()=>document.querySelector('#cfg').open));await p.evaluate(()=>document.querySelector('#cfg').close());
  await geh(p,'schlachtfeld',400);const k=await box(p,'#hn-suche');ok(n+'on the battlefield only two signs float',(await p.evaluate(()=>document.querySelector('#oben').offsetHeight))===0&&k.h===44&&!await box(p,'#hn-titel'),k);
  await t.c.close()}
 const t=await T.auf({w:1440,h:900,plan:REICH(80),ansicht:'zeitplan',mv:false}),p=t.p;ok('computer: nothing of it',!await box(p,'#hn-bar')&&!await box(p,'#hn-plus')&&!await box(p,'#hn-fb')&&!!await box(p,'#fa')&&!!await box(p,'#kn'));await geh(p,'optimierer');ok('computer: heads stay',await p.evaluate(()=>getComputedStyle(document.querySelector('#view .kopf h2')).display!=='none'));await t.c.close()},
async filter(){
 const t=await T.auf({...HANDY,plan:REICH(80),ansicht:'ziele'}),p=t.p;ok('one line before the content',!await box(p,'#fa')&&!await box(p,'#fy')&&!!await box(p,'#hn-fb'));
 await p.tap('#hn-fb');await ruhe(p);await p.tap('[data-act="hn.fa"][data-w="geld"]');await ruhe(p);await p.tap('dialog #fp');await ruhe(p);const n=await p.textContent('.hn-fuss .pri');ok('the sheet counts what is left',/^Show \d+ steps?$/.test(n),n);
 await p.tap('.hn-fuss .pri');await ruhe(p,350);const c=await p.evaluate(()=>({t:document.querySelector('#hn-fb').textContent,c:[...document.querySelectorAll('#hn-chips .chip')].map(b=>b.textContent),fx:document.querySelector('#fp').closest('#filter')!==null,a:P.S.a}));ok('active filters stand as chips',c.t==='Filter 2'&&c.c.length===2&&c.c[0]==='Money'&&c.a==='geld',c);ok('the fields are back in their place',c.fx);
 await p.tap('#hn-chips .chip');await ruhe(p);ok('a tap removes one',await p.evaluate(()=>P.S.a)===''&&await p.locator('#hn-chips .chip').count()===1);
 await p.tap('#hn-fb');await ruhe(p);await p.tap('[data-act="hn.fnull"]');await ruhe(p);ok('reset removes all',await p.evaluate(()=>!P.S.p&&!document.querySelector('#hn-chips .chip')));await t.c.close()},
async blatt(){
 const t=await T.auf({...HANDY,plan:REICH(60),ansicht:'heute',mv:true}),p=t.p;
 await p.evaluate(()=>P.sheet({title:'Sheet',html:P.h`${Array.from({length:40},(_,i)=>P.h`<p>Line ${i}</p>`)}`}));await ruhe(p,400);const d=await box(p,'dialog[open]');ok('windows come from below',Math.abs(d.b-867)<1&&d.w===412&&d.y>30,d);
 await zug(t,200,500,200,300);ok('the content scrolls',await p.evaluate(()=>document.querySelector('dialog[open] .bi').scrollTop)>50);await zug(t,200,300,200,420);ok('scrolling back does not close it',!!await box(p,'dialog[open]'));
 await zug(t,200,d.y+30,200,d.y+330);ok('pulling the head down does',!await box(p,'dialog[open]'));
 await p.evaluate(()=>P.openEd(P.open()[0].id));await ruhe(p,400);await zug(t,200,70,200,400);ok('the entry closes the same way',!await box(p,'dialog[open]'));
 await p.evaluate(()=>{const d=document.createElement('div');d.id='probe';for(let i=0;i<60;i++){const z=document.createElement('p');z.textContent='Line '+i;d.append(z)}document.querySelector('main').append(d);window.b=P.mod.handy.blatt(d,{stufen:[.2,.55,.95]})});
 const S=()=>p.evaluate(()=>b.stufe()),y=()=>p.evaluate(()=>Math.round(document.querySelector('#probe').getBoundingClientRect().top));
 ok('three steps: low',await S()===0);await zug(t,200,await y()+30,200,await y()-60,{n:4});ok('middle',await S()===1);await p.tap('#probe .hn-griff');await ruhe(p,350);ok('the handle goes one up',await S()===2);await zug(t,200,600,200,300);ok('at the top the content scrolls',await p.evaluate(()=>document.querySelector('#probe').scrollTop)>100&&await S()===2);
 await t.c.close()},
async wischen(){
 const t=await T.auf({...HANDY,plan:REICH(80),ansicht:'monate'}),p=t.p,mitte=async()=>p.evaluate(()=>{const e=[...document.querySelectorAll('#view .r:not(.done)')].find(e=>e.querySelector('[data-ck]'));e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return{y:r.top+r.height/2,id:e.querySelector('[data-ck]').dataset.ck}});
 let z=await mitte();await zug(t,120,z.y,170,z.y);ok('a short movement does nothing',await p.evaluate(i=>P.it(i).st,z.id)!=='fertig');
 await zug(t,120,z.y,300,z.y);ok('swiped right: done',await p.evaluate(i=>P.it(i).st,z.id)==='fertig');ok('with undo in the message',await p.evaluate(()=>!document.querySelector('#toast').hidden&&!document.querySelector('#toast button').hidden));await p.tap('#toast button');await ruhe(p);ok('which takes it back',await p.evaluate(i=>P.it(i).st,z.id)!=='fertig');
 z=await mitte();await zug(t,300,z.y,120,z.y);ok('swiped left: planned for tomorrow, the deadline stays',await p.evaluate(i=>{const x=P.it(i);return x.pd===P.addD(P.today(),1)&&P.undo.at(-1).back.find(b=>b[0]===i)[1].e===x.e},z.id));
 z=await mitte();await zug(t,200,z.y,205,z.y-200);ok('up and down still scrolls',await p.evaluate(i=>P.it(i).st,z.id)!=='fertig');
 await p.evaluate(()=>P.setFn({wischen:false}));z=await mitte();await zug(t,120,z.y,300,z.y);ok('switched off: nothing happens',await p.evaluate(i=>P.it(i).st,z.id)!=='fertig');
 const N=await p.evaluate(()=>P.views('strategie').slice(0,2));await geh(p,N[0],400);const k=await box(p,'#view');await zug(t,300,k.y+20,60,k.y+20);ok('sideways on the content: next view of the section',await p.evaluate(()=>P.S.v)===N[1],await p.evaluate(()=>P.S.v));await zug(t,60,k.y+20,330,k.y+20);ok('and back',await p.evaluate(()=>P.S.v)===N[0],await p.evaluate(()=>P.S.v));
 await geh(p,'ziele',400);await p.evaluate(()=>{const b=document.querySelector('#view .ti[data-ed]');b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))});await ruhe(p);ok('holding a row starts the selection',await p.evaluate(()=>document.body.classList.contains('bd-wahl')&&document.querySelectorAll('.bd-wk input:checked').length===1));await t.c.close()},
async sync(){
 const t=await T.auf({...HANDY,plan:REICH(40),ansicht:'monate'}),p=t.p;await zug(t,200,300,200,620);ok('without a connection pulling does nothing',!await p.evaluate(()=>document.querySelector('#hn-zug')||window.__s));await t.c.close()},
async hintergrund(){
 const t=await T.auf({...HANDY,plan:REICH(40),ansicht:'heute',mv:true}),p=t.p,male=()=>p.evaluate(async()=>{const c=document.querySelector('#rain').getContext('2d'),a=c.clearRect;let n=0;c.clearRect=function(...x){n++;return a.apply(this,x)};await new Promise(g=>setTimeout(g,700));delete c.clearRect;return n});
 ok('no rain outside the battlefield',!await box(p,'#rain')&&await male()===0);await geh(p,'schlachtfeld',500);ok('it falls there',!!await box(p,'#rain')&&await male()>3);
 await p.evaluate(()=>P.setFn({'akku.wann':'immer',akku:true}));await ruhe(p,300);ok('power saving stops it',await male()===0&&await p.evaluate(()=>Look.tempo())===4);await t.c.close()}
});
