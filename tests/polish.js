/* The app on a phone: app bar, bar below with the button in the middle, filters, menu, sheets from below, gestures, backdrop, quick entry, table, board, months, the form,
   then every view at 360 and 412 px, with an empty plan, with large text and sideways.
   Parts: node tests/polish.js rahmen,filter,blatt,wischen,sync,hintergrund,eingabe,tabelle,brett,formular,kann,ansichten,leer,gross,quer */
const T=require('./lib'),{ok,D}=T,REICH=require('./data-rich'),WANN=D.HEUTE+'T10:00:00';
const HANDY={w:412,h:867,touch:true,dsf:1,mv:false},ruhe=(p,ms=250)=>p.waitForTimeout(ms);
/* One finger through the protocol of the browser */
const zug=async(t,x1,y1,x2,y2,{n=8,ms=12,halt=0}={})=>{const s=t.cdp||(t.cdp=await t.c.newCDPSession(t.p)),P=(x,y)=>[{x,y,id:0}];await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:P(x1,y1)});for(let i=1;i<=n;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:P(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n)});await t.p.waitForTimeout(ms)}if(halt)await t.p.waitForTimeout(halt);await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ruhe(t.p,320)};
const box=(p,s,i=0)=>p.evaluate(([s,i])=>{const e=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length)[i];if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height,b:r.bottom,r:r.right}},[s,i]);
/* What sticks out at the right edge or is cut off without a sign, in the view and in the bars. Whatever scrolls sideways by itself may do so. */
const rand=p=>p.evaluate(()=>{const o=[],rollt=e=>{for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX))return true;return false};
 if(document.documentElement.scrollWidth>innerWidth)o.push('page '+document.documentElement.scrollWidth);
 for(const e of document.querySelectorAll('#view *,#hn-bar *,#filter *,#leiste *,#tabs *')){if(!e.getClientRects().length||e.closest('svg,canvas,.vh'))continue;const r=e.getBoundingClientRect();if(r.width>2&&r.height>2&&r.right>innerWidth+1&&!rollt(e))o.push(e.tagName+'.'+e.className+' '+e.textContent.trim().slice(0,30))}
 return[...new Set(o)].slice(0,5)});
/* Android enlarges only the letters: first the line js/phone.js measures with, then every size as it is computed */
const grossText=(p,g)=>p.evaluate(async g=>{document.querySelector('#hn-mass').style.setProperty('font-size',10*g+'px','important');for(let i=0;i<60&&!document.documentElement.classList.contains('gross');i++)await new Promise(r=>requestAnimationFrame(r));
 const l=[...document.querySelectorAll('body,body *')].filter(e=>e.id!=='hn-mass'&&e.style&&(!(e instanceof SVGElement)||e.tagName==='text'));for(const e of l)if(e.hasAttribute('data-gz')){e.style.removeProperty('font-size');e.removeAttribute('data-gz')}
 const s=l.map(e=>parseFloat(getComputedStyle(e).fontSize));l.forEach((e,i)=>{e.style.setProperty('font-size',s[i]*g+'px','important');e.setAttribute('data-gz',1)})},g);
const alleAn=p=>p.evaluate(()=>{const l=Object.values(P.VIEW).filter(v=>v.fn&&!P.on(v.fn)).map(v=>v.fn);if(l.length)P.schalte(l,true)}),zuB=p=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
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
 await p.evaluate(()=>P.setFn({'akku.wann':'immer',akku:true}));await ruhe(p,300);ok('power saving stops it',await male()===0&&await p.evaluate(()=>Look.tempo())===4);await t.c.close()},
async eingabe(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(80),ansicht:'heute'}),p=t.p,neu=()=>p.evaluate(()=>P.items().at(-1)),V=()=>p.evaluate(()=>[...document.querySelectorAll('.bd-pw .chip')].map(b=>b.textContent.trim()));
 await p.tap('#hn-plus');await ruhe(p,350);const d=await box(p,'.bd-pal');ok('small sheet at the lower edge',Math.abs(d.b-740)<1&&d.h<340,d);ok('chips for date, hours, goal and the rest',await p.locator('.bd-pc .chip').count()===4);
 await p.fill('#bd-q','Call the garage tomorrow 2h');await ruhe(p);await p.tap('.bd-pc [data-w="e"]');await ruhe(p);ok('a chip unfolds its choices',(await V()).includes('Tomorrow'),await V());await p.tap('.bd-pw [data-w="'+await p.evaluate(()=>P.today())+'"]');await ruhe(p);
 ok('the keyboard stays: the field keeps the focus',await p.evaluate(()=>document.activeElement?.id)==='bd-q');await p.tap('.bd-kn .pri');await ruhe(p,400);const x=await neu();ok('added with what was tapped',x.t==='Call the garage'&&x.h===2&&x.e===await p.evaluate(()=>P.today()),x);ok('and closed',!await box(p,'.bd-pal'));
 await p.tap('#hn-plus');await ruhe(p,300);await p.fill('#bd-q','Buy paint');await ruhe(p);await p.tap('.bd-kn .b:not(.pri)');await ruhe(p,350);ok('add and next leaves the line open and empty',!!await box(p,'.bd-pal')&&await p.inputValue('#bd-q')===''&&(await neu()).t==='Buy paint');
 await t.c.close();const q=await T.auf({w:867,h:412,touch:true,dsf:1,mv:false,plan:REICH(80),ansicht:'heute'});await q.p.tap('#hn-plus');await ruhe(q.p,350);const b=await box(q.p,'.bd-pal .bd-kn'),i=await box(q.p,'#bd-q');ok('sideways line and buttons are visible together',i&&i.y>=0&&b.b<=412,{i,b});await q.c.close()},
async tabelle(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(80),ansicht:'tabelle'}),p=t.p;ok('no empty date pattern, no fields in the cells',await p.locator('#tab.eng').count()===1&&await p.locator('#tab.eng tbody input[type=date],#tab.eng tbody select').count()===0);
 const n0=await box(p,'#tab.eng tbody th'),z=await box(p,'#tab.eng tbody .tz');ok('cells are easy to hit',z.h>=48&&z.w>=70,z);await p.evaluate(()=>{document.querySelector('.scroll:has(#tab.eng)').scrollLeft=200});await ruhe(p);const n1=await box(p,'#tab.eng tbody th');ok('the name stays while scrolling sideways',Math.abs(n0.x-n1.x)<1,[n0,n1]);await p.evaluate(()=>{document.querySelector('.scroll:has(#tab.eng)').scrollLeft=0});
 const id=await p.evaluate(()=>P.items().find(x=>P.isLeaf(x)&&x.st==='offen'&&document.querySelector(`.tz[data-id="${x.id}"]`)).id),zelle=async f=>{await p.evaluate(([i,f])=>{const b=document.querySelector(`.tz[data-id="${i}"][data-w="${f}"]`);b.scrollIntoView({block:'center',inline:'center'});b.click()},[id,f]);await ruhe(p,350)};
 await zelle('st');await p.tap('dialog[open] [data-act="tab.w"][data-w="laeuft"]');await ruhe(p,350);ok('status in a sheet',await p.evaluate(i=>P.it(i).st,id)==='laeuft');
 await zelle('h');const f=p.locator('dialog[open] input');ok('hours with the keyboard for numbers',await f.first().getAttribute('inputmode')==='decimal');await f.first().fill('3');await p.tap('dialog[open] .b.pri');await ruhe(p,350);ok('hours saved',await p.evaluate(i=>P.it(i).h,id)===3);await t.c.close()},
async brett(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(80),ansicht:'board'}),p=t.p;await p.evaluate(()=>{P.S.lv='s';P.keep();P.later()});await ruhe(p,350);ok('one status at a time, all four as tabs',await p.locator('.brett-t button').count()===4&&await p.locator('.brett-t [aria-pressed=true]').count()===1);
 const c=await box(p,'#view .cd.eng');ok('cards use the whole width',c.w>330,c);const id=await p.evaluate(()=>document.querySelector('[data-act="board.weg"]').dataset.id);await p.tap('[data-act="board.weg"]');await ruhe(p,300);await p.tap('dialog[open] [data-w="laeuft"]');await ruhe(p,350);ok('a card moves without dragging',await p.evaluate(i=>P.it(i).st,id)==='laeuft');
 await p.tap('.brett-t [data-w="laeuft"]');await ruhe(p,350);ok('and stands in the other tab',!!await p.evaluate(i=>document.querySelector(`[data-act="board.weg"][data-id="${i}"]`),id));
 await geh(p,'monate',400);const m=await p.evaluate(()=>document.querySelector('#mon>.m .hd').textContent),M=await p.evaluate(()=>new Date(P.today()+'T12:00').toLocaleString('en',{month:'long'}));ok('months begin with this one, the past is folded',m.includes(M)&&await p.evaluate(()=>!!document.querySelector('.mo-alt:not([open])')),m);await t.c.close()},
async formular(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(80),ansicht:'ziele'}),p=t.p;await p.evaluate(()=>P.openEd(P.items().find(x=>P.isLeaf(x)&&!x.s&&x.st!=='fertig').id));await ruhe(p,400);
 const F=await p.evaluate(()=>({h:document.querySelector('#e-h').inputMode,t:document.querySelector('#e-t').enterKeyHint,leer:document.querySelector('#e-s').classList.contains('hn-leer'),sagt:getComputedStyle(document.querySelector('#e-s'),'::before').content}));
 ok('numbers get the keyboard for numbers',F.h==='decimal',F);ok('an empty date says so',F.leer&&/No date/.test(F.sagt),F);const s=await box(p,'#edf .fuss .pri'),c=await box(p,'#edf .fuss [data-act]:not(.pri)');ok('Save is at the lower edge, at the right thumb',s.b>680&&s.b<=740&&s.h>=48&&s.x>100,{s,c});
 const e=await box(p,'#e-e'),a=await box(p,'#e-s');ok('two short fields side by side',Math.abs(e.y-a.y)<1&&e.x>a.x,{a,e});await t.c.close()},
async kann(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(40),ansicht:'heute'}),p=t.p;await p.tap('#hn-mehr');await ruhe(p,300);await p.tap('[data-act="hn.kann"]');await ruhe(p,350);const l=await p.evaluate(()=>({n:document.querySelector('dialog[open] h2').textContent,z:document.querySelectorAll('dialog[open] input[type=checkbox]').length,f:Object.values(P.FN).filter(f=>f.gr==='handy').length}));ok('every feature of the group with its switch',l.n==='What the phone can do'&&l.z>=l.f&&l.f>4,l);
 await zuB(p);await geh(p,'funktionen',400);ok('features: the group for the phone is the first',await p.evaluate(()=>/^Phone/.test([...document.querySelectorAll('#view details summary')].find(e=>e.getClientRects().length).textContent.trim())));ok('no hints for keys',await p.evaluate(()=>![...document.querySelectorAll('.nur-maus,kbd')].some(e=>e.getClientRects().length)));await t.c.close()},
async ansichten(){
 for(const[w,h]of[[360,740],[412,867]]){const t=await T.auf({...HANDY,w,h,plan:REICH(120),ansicht:'heute',stumm:true}),p=t.p,aus=[],spaet=[];await alleAn(p);
  for(const v of await p.evaluate(()=>Object.keys(P.VIEW))){await geh(p,v,160);const r=await rand(p);if(r.length)aus.push(v,...r);if(v!=='schlachtfeld'){const y=await p.evaluate(()=>{const e=[...document.querySelectorAll('#view :is(p,h2,h3,b,button,label,select,input,.r)')].find(e=>e.getClientRects().length&&e.getBoundingClientRect().height>4);return e?Math.round(e.getBoundingClientRect().top):999});if(y>270)spaet.push(v+' '+y)}}
  ok(w+' no view sticks out at the right',!aus.length,aus);ok(w+' content begins in the upper third',!spaet.length,spaet);ok(w+' no errors',!t.log.length,t.log.slice(0,4));await t.c.close()}},
async leer(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:'leer',ansicht:'heute',stumm:true}),p=t.p,aus=[],stumm=[];await zuB(p);await alleAn(p);for(const v of await p.evaluate(()=>Object.keys(P.VIEW).filter(v=>v!=='schlachtfeld'))){await geh(p,v,130);const r=await rand(p);if(r.length)aus.push(v,...r);if(await p.evaluate(()=>document.querySelector('#view').innerText.trim().length)<25)stumm.push(v)}
 ok('empty plan: nothing sticks out',!aus.length,aus);ok('and every view says something',!stumm.length,stumm);ok('no errors',!t.log.length,t.log.slice(0,4));await t.c.close()},
async gross(){
 const t=await T.auf({...HANDY,w:360,h:740,plan:REICH(120),ansicht:'heute',stumm:true}),p=t.p,aus=[];await alleAn(p);
 for(const v of await p.evaluate(()=>Object.keys(P.VIEW).filter(v=>v!=='schlachtfeld'))){await geh(p,v,130);await grossText(p,2);const r=await rand(p);if(r.length)aus.push(v,...r)}
 ok('200 %: no view sticks out',!aus.length,aus);await geh(p,'heute');await grossText(p,2);const k=await p.evaluate(()=>[...document.querySelectorAll('#tabs button')].filter(b=>b.getClientRects().length&&b.scrollWidth>b.clientWidth+1).map(b=>b.textContent));ok('the labels of the bar still fit',!k.length,k);const i=await box(p,'#hn-menue');ok('the signs of the app bar are there',i&&i.r<=360,i);
 await p.evaluate(()=>P.openEd(P.open()[0].id));await ruhe(p,300);await grossText(p,2);const d=await p.evaluate(()=>{const b=document.querySelector('#ed');return[b.scrollWidth-b.clientWidth,...['#e-s','#e-e'].map(s=>document.querySelector(s).getBoundingClientRect().right)]});ok('the form too',d[0]<=1&&d.slice(1).every(x=>x<=360),d);await t.c.close()},
async quer(){
 const t=await T.auf({w:867,h:412,touch:true,dsf:1,mv:false,plan:REICH(120),ansicht:'heute',stumm:true}),p=t.p,aus=[],l=await box(p,'#tabs'),n=await box(p,'#hn-titel');ok('bar at the side, name beside it',l.x===0&&l.h===412&&n.x>=l.r-1,{l,n});
 const a=await box(p,'#view .hz-haupt'),b=await box(p,'#view .hz-neben');ok('Today in two columns',b&&b.x>=a.r&&Math.abs(b.y-a.y)<20,{a,b});await alleAn(p);for(const v of await p.evaluate(()=>Object.keys(P.VIEW))){await geh(p,v,130);const r=await rand(p);if(r.length)aus.push(v,...r)}ok('no view sticks out',!aus.length,aus);
 await p.evaluate(()=>P.openEd(P.open()[0].id));await ruhe(p,300);const s=await box(p,'#edf .fuss .pri');ok('Save is in sight',s.b<=412,s);ok('no errors',!t.log.length,t.log.slice(0,4));await t.c.close()}
});
