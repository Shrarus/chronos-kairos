/* Erster Start: Auswahl, Beispiel (nie gespeichert, nie abgeglichen), erstes Ziel, Hinweise. NUR=start,beispiel,handy node tests/start.js */
const T=require('./lib'),{ok,D}=T;
/* Alles, was der Browser für diese Seite aufhebt */
const lager=p=>p.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]));
const da=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return!!e&&!e.hidden&&e.getClientRects().length>0},s);
const ruhe=(p,ms=400)=>p.waitForTimeout(ms);
T.run(async()=>{
 /* ---------- Der Beispielplan selbst ---------- */
 let t=await T.auf({plan:'leer'}),p=t.p;
 const B=await p.evaluate(()=>{const r=[];for(const h of['2026-01-31','2026-12-24','2028-02-29','2027-10-31']){const b=Beispiel.plan(h),i=b.items,l=Object.entries(i);
  r.push({n:l.length,bereiche:new Set(l.filter(([,x])=>!x.p).map(([,x])=>x.b)).size,lose:l.filter(([,x])=>x.p&&!i[x.p]||String(x.dp||'').split(' ').filter(Boolean).some(d=>!i[d])).length,
   datum:l.filter(([,x])=>[x.s,x.e,x.d,x.pd].some(d=>d&&!P.okD(d))).length,spaet:l.filter(([,x])=>x.p&&x.e&&x.e<h&&x.st!=='fertig').length,kunft:l.filter(([,x])=>x.d&&x.d>h).length,id:l.every(([k])=>k.startsWith('bsp-')),adresse:/@|https?:/.test(JSON.stringify(b))})}return r});
 for(const b of B)ok('Beispiel ist stimmig',b.n>80&&b.bereiche===6&&!b.lose&&!b.datum&&b.spaet>=3&&!b.kunft&&b.id&&!b.adresse,b);
 /* ---------- Auswahl ---------- */
 ok('Auswahl ist da',await da(p,'#anfang[open]'));ok('dahinter lebt die Karte',await p.evaluate(()=>P.steps().length>60&&!document.querySelector('#field').hidden));
 ok('drei oder vier Wege',[3,4].includes(await p.locator('.anf-w').count()));ok('nichts vom Beispiel im Gerät',!/bsp-/.test(await lager(p)));
 await p.click('[data-act="anf.holen"]');ok('drei Quellen',await p.locator('[data-act="anf.von"]').count()===3);await p.keyboard.press('Escape');await ruhe(p,100);ok('Escape führt zurück',await da(p,'[data-act="anf.ansehen"]'));
 await p.keyboard.press('Escape');await ruhe(p,900);ok('Escape zeigt das Beispiel',!await da(p,'#anfang')&&await da(p,'#anf-leiste.probe'));
 /* ---------- Hinweise ---------- */
 ok('höchstens drei Hinweise',await p.locator('.anf-h:visible').count()===3,await p.locator('.anf-h:visible').count());
 await p.click('.anf-h[data-h="punkt"] .zu');ok('einzeln auszublenden',await p.locator('.anf-h').count()===2);
 await p.click('.spans button[data-days="84"]');ok('benutzt heißt verstanden',await p.locator('.anf-h[data-h="zeit"]').count()===0);
 /* ---------- Im Beispiel arbeiten ---------- */
 await p.evaluate(()=>{const x=P.open()[0];P.patch(x.id,{st:'fertig'},'Erledigt');P.put('j/2026-01-01',{t:'Probe'},'Tagebuch');P.setCap(40);P.S.open[x.id]=1;P.S.q='Probe';P.keep()});await ruhe(p);
 ok('Änderungen bleiben im Arbeitsspeicher',!/bsp-|Probe/.test(await lager(p)));ok('Marke in jeder Ansicht',await p.evaluate(async()=>{const r=[];for(const v of['heute','zeitplan','tabelle','prognose','daten']){location.hash=v;await new Promise(g=>setTimeout(g,120));r.push(!!document.querySelector('#anf-leiste.probe')?.getClientRects().length)}return r.every(Boolean)}));
 ok('Verbinden ist gesperrt',/Beispiel/.test(await p.evaluate(()=>Store.connect({owner:'a',repo:'b',token:'x',keep:true}).then(()=>'',e=>e.message))));
 ok('Sicherung laden ist gesperrt',await p.evaluate(()=>P.restore({v:2,items:{y:{t:'Fremd',b:'geld'}},x:{}},'geladen'))===false);
 await p.evaluate(()=>Store.sync());await ruhe(p,200);ok('keine Anfrage nach außen',!t.fremd.length,t.fremd);
 await p.click('#mem');await ruhe(p,200);ok('Speicher fragt zuerst',/Beispiel/.test(await p.locator('dialog[open]').innerText())&&!await da(p,'#cfg'));await p.keyboard.press('Escape');await ruhe(p,200);
 /* ---------- Neu laden im selben Tab ---------- */
 await p.evaluate(()=>location.hash='heute');await ruhe(p,200);await p.reload();await ruhe(p,900);
 ok('nach dem Neuladen weiter im Beispiel',await da(p,'#anf-leiste.probe')&&!await da(p,'#anfang')&&await p.evaluate(()=>P.S.v==='heute'));
 await p.evaluate(()=>location.hash='schlachtfeld');await ruhe(p,900);ok('Hinweise kommen nicht wieder',await p.locator('.anf-h').count()===0);
 /* ---------- Beenden ---------- */
 await p.evaluate(()=>{P.patch(P.open()[0].id,{st:'fertig'},'Erledigt');P.S.a='geld';P.S.v='heute';location.hash='heute'});await ruhe(p,200);await p.click('[data-act="anf.ende"]');await ruhe(p,500);
 ok('Beenden führt zur Auswahl',await da(p,'#anfang[open]')&&await p.evaluate(()=>P.S.v)==='schlachtfeld');
 const rest=await p.evaluate(()=>{P.mod.start.ende();return{n:P.items().length,x:P.recs('').length,u:P.undo.length+P.redo.length,a:P.S.a,cap:P.cap,probe:Store.inProbe}});ok('danach ist der eigene Plan leer',!rest.n&&!rest.x&&!rest.u&&!rest.a&&rest.cap===13&&!rest.probe,rest);ok('keine Reste',!/bsp-|"kairos2-beispiel"/.test(await lager(p)));
 await p.click('#undo',{force:true}).catch(()=>{});await ruhe(p,200);ok('Rückgängig holt nichts aus dem Beispiel',await p.evaluate(()=>P.items().length)===0);
 /* ---------- Erstes Ziel ---------- */
 await p.reload();await ruhe(p,900);ok('leer beginnt es wieder mit der Auswahl',await da(p,'#anfang[open]'));
 await p.click('[data-act="anf.ziel"]');await ruhe(p,200);ok('dahinter ist jetzt der leere Plan',await p.evaluate(()=>!P.items().length&&!Store.inProbe));
 await p.keyboard.press('Escape');await ruhe(p,400);ok('Abbrechen führt zur Auswahl zurück',await da(p,'#anfang[open]'));
 await p.click('[data-act="anf.ziel"]');await ruhe(p,200);await p.click('.anf-ziel [type=submit]');ok('Name wird verlangt',/Namen/.test(await p.locator('.anf-ziel [data-fehler]').innerText()));
 await p.fill('.anf-ziel [name=t]','Schwimmen lernen');await p.keyboard.press('Enter');ok('Bereich wird verlangt',/Bereich/.test(await p.locator('.anf-ziel [data-fehler]').innerText()));
 await p.check('.anf-ziel [value=leben]',{force:true});await p.click('.anf-ziel [data-w="12"]');await p.fill('.anf-ziel [name=s]','Kurs suchen');await p.click('.anf-ziel [type=submit]');await ruhe(p,700);
 const z=await p.evaluate(()=>({n:P.items().map(x=>[x.t,x.b,x.e,!!x.p]),h:P.today(),g:JSON.parse(localStorage.getItem('kairos2-daten')).d.items,karte:Karte.zustand().zellen.some(c=>c.visible)}));
 ok('Ziel und Schritt sind angelegt',z.n.length===2&&z.n.some(x=>x[0]==='Schwimmen lernen'&&x[1]==='leben'&&x[2].slice(0,4)===String(+z.h.slice(0,4)+1)&&!x[3])&&z.n.some(x=>x[0]==='Kurs suchen'&&x[3]),z.n);
 ok('und nur sie liegen im Gerät',Object.keys(z.g).length===2&&!/bsp-/.test(JSON.stringify(z.g)));ok('der Schritt steht auf der Karte',z.karte);ok('keine Leiste, keine Auswahl',!await da(p,'#anf-leiste')&&!await da(p,'#anfang'));
 await p.click('#toast button');await ruhe(p,500);ok('ein Schritt zurück nimmt beides weg',await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('kairos2-daten')).d.items).length)===0&&await da(p,'#anfang[open]'));await t.c.close();
 /* ---------- Ohne Ziel weiter ---------- */
 t=await T.auf({w:390,h:844,touch:true,plan:'leer'});p=t.p;await p.tap('[data-act="anf.ziel"]');await ruhe(p,200);await p.tap('[data-act="anf.weg"]');await ruhe(p,500);ok('leere Karte mit Wegweiser',await da(p,'#anf-leiste.leer')&&!await da(p,'#anfang'));
 await p.reload();await ruhe(p,800);ok('und die Auswahl drängt sich nicht wieder auf',!await da(p,'#anfang'));await p.tap('#anf-leiste [data-act="anf.ansehen"]');await ruhe(p,1000);ok('Beispiel von der Leiste aus',await da(p,'#anf-leiste.probe'));ok('kein Überlauf',await t.ueber()<=0);await p.evaluate(()=>location.hash='verlauf');await ruhe(p,400);ok('der Jahreskalender steht am Handy am heutigen Ende',await p.evaluate(()=>{const e=document.querySelector('#view .heat');return!!e&&e.scrollWidth>e.clientWidth&&e.scrollLeft>e.scrollWidth-e.clientWidth-2}));await t.c.close();
 /* ---------- Wer das nie sieht ---------- */
 t=await T.auf({plan:D.plan({n:30}),warte:1300});ok('vorhandener Plan: keine Auswahl, kein Beispiel, keine Hinweise',!await da(t.p,'#anfang')&&!await da(t.p,'#anf-leiste')&&!await t.p.locator('.anf-h').count()&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'koppeln=AAAA.BBBB',stumm:true,warte:900});ok('Kopplungslink: keine Auswahl',!await da(t.p,'#anfang')&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'neu',warte:900});ok('Kurzbefehl „Neuer Eintrag“: keine Auswahl davor',!await da(t.p,'#anfang')&&await da(t.p,'dialog[open]')&&await t.p.evaluate(()=>!Store.inProbe));await t.c.close();
 t=await T.auf({plan:'leer',ansicht:'heute',warte:900});ok('andere Ansicht direkt geöffnet: keine Auswahl',!await da(t.p,'#anfang'));
 for(const v of['heute','zeitplan','board','prognose','uebersicht']){await t.p.evaluate(v=>location.hash=v,v);await ruhe(t.p,250);await t.p.locator('#view button:text-is("Erstes Ziel anlegen")').first().click({timeout:3000}).catch(()=>{});await ruhe(t.p,200);
  ok(v+': der Knopf öffnet das kurze Fenster',await da(t.p,'dialog[open] .anf-ziel, dialog.anf-ziel[open]')&&!await da(t.p,'#filter')&&!await da(t.p,'.queue'));await t.p.keyboard.press('Escape');await ruhe(t.p,250);ok(v+': Escape bleibt in der Ansicht',!await da(t.p,'dialog[open]')&&await t.p.evaluate(()=>P.S.v)===v)}
 await t.p.evaluate(()=>location.hash='schlachtfeld');await ruhe(t.p,500);ok('erst auf der Karte',await da(t.p,'#anfang[open]'));await t.c.close();
 t=await T.auf({plan:'leer',lager:{'kairos2-zugang':{owner:'muster',repo:'plan',token:'nur-im-test',keep:true}},stumm:true,warte:1200,netz:r=>r.fulfill({status:404,contentType:'application/json',body:'{}'})});
 ok('verbundenes Gerät: keine Auswahl, kein Beispiel',!await da(t.p,'#anfang')&&await t.p.evaluate(()=>!Store.inProbe&&!!Store.cred));
 await t.p.evaluate(()=>P.mod.start.los());ok('auch nicht auf Umwegen',await t.p.evaluate(()=>!Store.inProbe&&Store.probe(Beispiel.plan())===false&&!Store.inProbe));ok('nichts geht hinaus',!t.fremd.some(f=>/^(PUT|POST|PATCH)/.test(f)),t.fremd);
});
