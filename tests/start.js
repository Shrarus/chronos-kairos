/* First start: choice, example (never saved, never synced), first goal, hints. NUR=start,beispiel,handy node tests/start.js */
const T=require('./lib'),{ok,D}=T;
/* Everything the browser keeps for this page */
const lager=p=>p.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]));
const da=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return!!e&&!e.hidden&&e.getClientRects().length>0},s);
const ruhe=(p,ms=400)=>p.waitForTimeout(ms);
T.run(async()=>{
 /* ---------- The example plan itself ---------- */
 let t=await T.auf({plan:'leer'}),p=t.p;
 const B=await p.evaluate(()=>{const r=[];for(const h of['2026-01-31','2026-12-24','2028-02-29','2027-10-31']){const b=Beispiel.plan(h),i=b.items,l=Object.entries(i);
  r.push({n:l.length,bereiche:new Set(l.filter(([,x])=>!x.p).map(([,x])=>x.b)).size,lose:l.filter(([,x])=>x.p&&!i[x.p]||String(x.dp||'').split(' ').filter(Boolean).some(d=>!i[d])).length,
   datum:l.filter(([,x])=>[x.s,x.e,x.d,x.pd].some(d=>d&&!P.okD(d))).length,spaet:l.filter(([,x])=>x.p&&x.e&&x.e<h&&x.st!=='fertig').length,kunft:l.filter(([,x])=>x.d&&x.d>h).length,id:l.every(([k])=>k.startsWith('bsp-')),adresse:/@|https?:/.test(JSON.stringify(b))})}return r});
 for(const b of B)ok('example is consistent',b.n>80&&b.bereiche===6&&!b.lose&&!b.datum&&b.spaet>=3&&!b.kunft&&b.id&&!b.adresse,b);
 /* ---------- Choice ---------- */
 ok('choice is there',await da(p,'#anfang[open]'));ok('the map lives behind it',await p.evaluate(()=>P.steps().length>60&&!document.querySelector('#field').hidden));
 ok('three or four ways',[3,4].includes(await p.locator('.anf-w').count()));ok('nothing of the example on the device',!/bsp-/.test(await lager(p)));
 await p.click('[data-act="anf.holen"]');ok('three sources',await p.locator('[data-act="anf.von"]').count()===3);await p.keyboard.press('Escape');await ruhe(p,100);ok('Escape leads back',await da(p,'[data-act="anf.ansehen"]'));
 await p.keyboard.press('Escape');await ruhe(p,900);ok('Escape shows the example',!await da(p,'#anfang')&&await da(p,'#anf-leiste.probe'));
 /* ---------- Hints ---------- */
 ok('three hints at most',await p.locator('.anf-h:visible').count()===3,await p.locator('.anf-h:visible').count());
 await p.hover('[data-linse="visier"]');await ruhe(p,700);ok('they step aside while Targeting is drawn',await p.locator('.anf-h:visible').count()===0);await p.mouse.move(5,5);await ruhe(p,500);
 await p.click('.anf-h[data-h="punkt"] .zu');ok('can be hidden one by one',await p.locator('.anf-h').count()===2);
 await p.click('.spans button[data-days="84"]');ok('used means understood',await p.locator('.anf-h[data-h="zeit"]').count()===0);
 /* ---------- Working in the example ---------- */
 await p.evaluate(()=>{const x=P.open()[0];P.patch(x.id,{st:'fertig'},'Done');P.put('j/2026-01-01',{t:'Sample'},'Journal');P.setCap(40);P.S.open[x.id]=1;P.S.q='Sample';P.keep()});await ruhe(p);
 ok('changes stay in memory',!/bsp-|Sample/.test(await lager(p)));ok('marker in every view',await p.evaluate(async()=>{const r=[];for(const v of['heute','zeitplan','tabelle','prognose','daten']){location.hash=v;await new Promise(g=>setTimeout(g,120));r.push(!!document.querySelector('#anf-leiste.probe')?.getClientRects().length)}return r.every(Boolean)}));
 ok('connecting is locked',/example/.test(await p.evaluate(()=>Store.connect({owner:'a',repo:'b',token:'x',keep:true}).then(()=>'',e=>e.message))));
 ok('loading a backup is locked',await p.evaluate(()=>P.restore({v:2,items:{y:{t:'Foreign',b:'geld'}},x:{}},'geladen'))===false);
 await p.evaluate(()=>Store.sync());await ruhe(p,200);ok('no request to the outside',!t.fremd.length,t.fremd);
 await p.click('#mem');await ruhe(p,200);ok('storage asks first',/example/.test(await p.locator('dialog[open]').innerText())&&!await da(p,'#cfg'));await p.keyboard.press('Escape');await ruhe(p,200);
 /* ---------- Reloading in the same tab ---------- */
 await p.evaluate(()=>location.hash='heute');await ruhe(p,200);await p.reload();await ruhe(p,900);
 ok('still in the example after reloading',await da(p,'#anf-leiste.probe')&&!await da(p,'#anfang')&&await p.evaluate(()=>P.S.v==='heute'));
 await p.evaluate(()=>location.hash='schlachtfeld');await ruhe(p,900);ok('hints do not come back',await p.locator('.anf-h').count()===0);
 /* ---------- Ending ---------- */
 await p.evaluate(()=>{P.patch(P.open()[0].id,{st:'fertig'},'Done');P.S.a='geld';P.S.v='heute';location.hash='heute'});await ruhe(p,200);await p.click('[data-act="anf.ende"]');await ruhe(p,500);
 ok('ending leads to the choice',await da(p,'#anfang[open]')&&await p.evaluate(()=>P.S.v)==='schlachtfeld');
 const rest=await p.evaluate(()=>{P.mod.start.ende();return{n:P.items().length,x:P.recs('').length,u:P.undo.length+P.redo.length,a:P.S.a,cap:P.cap,probe:Store.inProbe}});ok('after that your own plan is empty',!rest.n&&!rest.x&&!rest.u&&!rest.a&&rest.cap===10&&!rest.probe,rest);ok('no leftovers',!/bsp-|"kairos2-beispiel"/.test(await lager(p)));
 await p.click('#undo',{force:true}).catch(()=>{});await ruhe(p,200);ok('Undo brings back nothing from the example',await p.evaluate(()=>P.items().length)===0);
 /* ---------- First goal ---------- */
 await p.reload();await ruhe(p,900);ok('empty, it starts with the choice again',await da(p,'#anfang[open]'));
 await p.click('[data-act="anf.ziel"]');await ruhe(p,200);ok('behind it is now the empty plan',await p.evaluate(()=>!P.items().length&&!Store.inProbe));
 await p.keyboard.press('Escape');await ruhe(p,400);ok('Cancel leads back to the choice',await da(p,'#anfang[open]'));
 await p.click('[data-act="anf.ziel"]');await ruhe(p,200);await p.click('.anf-ziel [type=submit]');ok('name is required',/name/.test(await p.locator('.anf-ziel [data-fehler]').innerText()));
 await p.fill('.anf-ziel [name=t]','Learn to swim');await p.keyboard.press('Enter');ok('area is required',/area/.test(await p.locator('.anf-ziel [data-fehler]').innerText()));
 await p.check('.anf-ziel [value=leben]',{force:true});await p.click('.anf-ziel [data-w="12"]');await p.fill('.anf-ziel [name=s]','Find a course');await p.click('.anf-ziel [type=submit]');await ruhe(p,700);
 const z=await p.evaluate(()=>({n:P.items().map(x=>[x.t,x.b,x.e,!!x.p]),h:P.today(),g:JSON.parse(localStorage.getItem('kairos2-daten')).d.items,karte:Karte.zustand().zellen.some(c=>c.visible)}));
 ok('goal and step are created',z.n.length===2&&z.n.some(x=>x[0]==='Learn to swim'&&x[1]==='leben'&&x[2].slice(0,4)===String(+z.h.slice(0,4)+1)&&!x[3])&&z.n.some(x=>x[0]==='Find a course'&&x[3]),z.n);
 ok('and only they are on the device',Object.keys(z.g).length===2&&!/bsp-/.test(JSON.stringify(z.g)));ok('the step is on the map',z.karte);ok('no bar, no choice',!await da(p,'#anf-leiste')&&!await da(p,'#anfang'));
 await p.click('#toast button');await ruhe(p,500);ok('one step back takes both away',await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('kairos2-daten')).d.items).length)===0&&await da(p,'#anfang[open]'));await t.c.close();
 /* ---------- Continue without a goal ---------- */
 t=await T.auf({w:390,h:844,touch:true,plan:'leer'});p=t.p;await p.tap('[data-act="anf.ziel"]');await ruhe(p,200);await p.tap('[data-act="anf.weg"]');await ruhe(p,500);ok('empty map with a signpost',await da(p,'#anf-leiste.leer')&&!await da(p,'#anfang'));
 await p.reload();await ruhe(p,800);ok('and the choice does not push itself forward again',!await da(p,'#anfang'));await p.tap('#anf-leiste [data-act="anf.ansehen"]');await ruhe(p,1000);ok('example from the bar',await da(p,'#anf-leiste.probe'));ok('no overflow',await t.ueber()<=0);await p.evaluate(()=>location.hash='verlauf');await ruhe(p,400);ok('on the phone the year calendar is at today’s end',await p.evaluate(()=>{const e=document.querySelector('#view .heat');return!!e&&e.scrollWidth>e.clientWidth&&e.scrollLeft>e.scrollWidth-e.clientWidth-2}));await t.c.close();
 /* ---------- Who never sees it ---------- */
 t=await T.auf({plan:D.plan({n:30}),warte:1300});ok('existing plan: no choice, no example, no hints',!await da(t.p,'#anfang')&&!await da(t.p,'#anf-leiste')&&!await t.p.locator('.anf-h').count()&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'koppeln=AAAA.BBBB',stumm:true,warte:900});ok('pairing link: no choice',!await da(t.p,'#anfang')&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'neu',warte:900});ok('shortcut “New entry”: no choice in front of it',!await da(t.p,'#anfang')&&await da(t.p,'dialog[open]')&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'heute',warte:900});ok('another view opened directly: no choice',!await da(t.p,'#anfang'));
 for(const v of['heute','zeitplan','board','prognose','uebersicht']){await t.p.evaluate(v=>location.hash=v,v);await ruhe(t.p,250);await t.p.locator('#view button:text-is("Create your first goal")').first().click({timeout:3000}).catch(()=>{});await ruhe(t.p,200);
  ok(v+': the button opens the short window',await da(t.p,'dialog[open] .anf-ziel, dialog.anf-ziel[open]')&&!await da(t.p,'#filter')&&!await da(t.p,'.queue'));await t.p.keyboard.press('Escape');await ruhe(t.p,250);ok(v+': Escape stays in the view',!await da(t.p,'dialog[open]')&&await t.p.evaluate(()=>P.S.v)===v)}
 await t.p.evaluate(()=>location.hash='schlachtfeld');await ruhe(t.p,500);ok('only on the map',await da(t.p,'#anfang[open]'));await t.c.close();
 t=await T.auf({plan:'leer',lager:{'kairos2-zugang':{owner:'muster',repo:'plan',token:'nur-im-test',keep:true}},stumm:true,warte:1200,netz:r=>r.fulfill({status:404,contentType:'application/json',body:'{}'})});
 ok('connected device: no choice, no example',!await da(t.p,'#anfang')&&await t.p.evaluate(()=>!Store.inProbe&&!!Store.cred));
 await t.p.evaluate(()=>P.mod.start.los());ok('not in a roundabout way either',await t.p.evaluate(()=>!Store.inProbe&&Store.probe(Beispiel.plan())===false&&!Store.inProbe));ok('nothing goes out',!t.fremd.some(f=>/^(PUT|POST|PATCH)/.test(f)),t.fremd);
});
