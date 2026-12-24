/* Seite „KI“: Verbindung, Gespräch, Vorschlag, Kopieren und Einfügen. Den Anbieter spielt tests/ki-server.js.
   node tests/mod-ki.js            alle Teile
   node tests/mod-ki.js weg,fehler nur diese */
const T=require('./lib'),S=require('./ki-server'),{ok,D}=T,JETZT=D.HEUTE+'T10:00:00';
const LEER={titel:'',grund:'',neu:[],aendern:[],verschieben:[],teilen:[],messziele:[],werte:[],stunden_je_woche:0,fragen:[]};
const NEU={start:'',stunden:'',nach:'',notiz:'',bereich:'',grund:''};
const auf=async(o={})=>{S.zurueck();const t=await T.auf({w:1440,h:1000,plan:D.plan({n:120}),jetzt:JETZT,ansicht:'ki',netz:S.netz,lager:S.lager('claude'),...o}),p=t.p;
 /* Die Uhr der Seite steht still, also läuft sie mit, bis die Bedingung gilt */
 t.bis=async(name,f,x,max=12000)=>{for(let n=0;n<max;n+=100){if(await p.evaluate(f,x))return ok(name,true);await p.clock.runFor(100)}return ok(name,false,await p.evaluate(()=>document.querySelector('.ki-log')?.innerText.slice(-300)))};
 t.frag=async q=>{await p.fill('#ki-t',q);await p.press('#ki-t','Control+Enter')};
 t.fertig=()=>t.bis('Antwort fertig',()=>document.querySelector('.ki-lauf').hidden);
 t.text=s=>p.evaluate(s=>document.querySelector(s)?.innerText||'',s);
 t.nr=n=>p.evaluate(n=>P.open().filter(x=>x.e&&x.h&&!x.fix).sort((a,b)=>a.e.localeCompare(b.e)).slice(0,n).map(x=>({id:x.id,nr:KiPlan.nr(x.id),e:x.e,t:x.t,vs:x.vs||0})),n);
 return t};
/* Letzte Nachricht der Person, wie sie beim Anbieter ankommt */
const letzte=()=>S.fragen.at(-1)?.letzte||'',J=JSON.stringify;

T.teile({
/* Der Plan ändert sich an anderer Stelle, während ein Vorschlag offen ist */
veraltet:async()=>{
 const t=await auf({w:390,h:844,touch:true}),p=t.p,l=(await t.nr(40)).filter(x=>!x.vs).slice(0,3),z=()=>p.evaluate(()=>[...document.querySelectorAll('.kv-z')].map(e=>[e.querySelector('input')?.checked,e.querySelector('input')?.disabled,e.querySelector('.kv-no')?.textContent||''])),knopf=()=>p.evaluate(()=>{const b=document.querySelector('[data-act="kv.nimm"]');return[b.textContent,b.disabled]});
 S.antworte([{text:'Hier.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Mehr Luft',aendern:l.map((x,i)=>({nr:x.nr,felder:[{feld:'ende',wert:'2027-10-'+(20+i)}],grund:'Luft'}))}}]}]);await t.frag('Verschiebe drei Schritte.');await t.fertig();
 ok('drei Änderungen gewählt',(await knopf())[0].startsWith('3 '),await knopf());
 await p.evaluate(({a,b})=>{P.patch(a,{e:'2027-10-02'},'Termin');P.patch(b,{st:'fertig'},'Erledigt')},{a:l[0].id,b:l[1].id});await p.clock.runFor(500);let q=await z();
 ok('Was nicht mehr geht, verliert den Haken und nennt den Grund',q.filter(r=>!r[0]&&r[1]).length===2&&q.some(r=>/inzwischen geändert \(jetzt 2\.10\.2027\)/.test(r[2]))&&q.some(r=>/inzwischen fertig/.test(r[2])),q);ok('Der Knopf zählt nur, was geht',J(await knopf())==='["1 Änderung übernehmen",false]',await knopf());
 await p.evaluate(()=>P.doUndo());await p.clock.runFor(400);q=await z();ok('Zurückgenommen: der Haken ist wieder da',q.filter(r=>r[0]&&!r[1]).length===2&&(await knopf())[0].startsWith('2 '),[q,await knopf()]);
 await p.evaluate(a=>P.patch(a,{st:'fertig'},'Erledigt'),l[1].id);await p.clock.runFor(400);await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(500);
 ok('Übernommen wird der Rest, das Ausgelassene steht dabei',/1 Änderung übernommen, 2 ausgelassen/.test(await t.text('.kv-ok'))&&await p.evaluate(({a,b,c})=>P.it(a).e==='2027-10-02'&&P.it(b).st==='fertig'&&P.it(c).e==='2027-10-22',{a:l[0].id,b:l[1].id,c:l[2].id}),await t.text('.kv-ok'));
 S.antworte([{text:'Gut.'}]);await t.frag('Weiter.');await t.fertig();ok('Die KI erfährt, was nicht ging',/Ging nicht: 1 \(.*2 \(/.test(letzte()),/<entscheidungen>[^]*/.exec(letzte())?.[0]);
 /* Alles veraltet: nichts zu übernehmen, und der Knopf sagt es */
 S.antworte([{text:'Hier.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Noch einer',aendern:[{nr:l[2].nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:''}]}}]}]);await t.frag('Noch einmal.');await t.fertig();await p.evaluate(c=>P.patch(c,{e:'2027-11-02'},'Termin'),l[2].id);await p.clock.runFor(500);ok('Alles veraltet: Knopf gesperrt',await p.evaluate(()=>[...document.querySelectorAll('[data-act="kv.nimm"]')].at(-1).disabled));
 S.ruhe(t)},

/* Die geschätzten Kosten wachsen mit der Gründlichkeit, denn auch das Nachdenken wird bezahlt */
kosten:async()=>{
 const t=await auf(),p=t.p,k=async s=>{await p.evaluate(s=>KI.waehle({stufe:s}),s);await p.clock.runFor(400);return p.evaluate(()=>[document.querySelector('.ki-gr').textContent,KI.schaetze({zeichen:0,aus:1e4}).kosten])},l=[];
 for(const s of['low','medium','high','xhigh'])l.push((await k(s))[0]);const z=l.map(x=>+(/(\d+)\sUS-Cent/.exec(x)?.[1]||0));ok('Schätzung steigt mit der Stufe',z.every((n,i)=>!i||n>z[i-1])&&z[3]>=20,l);S.ruhe(t)},

/* Vom leeren Plan bis zur zweiten Frage */
weg:async()=>{
 const t=await auf({w:360,h:740,touch:true,plan:'leer',lager:{}}),p=t.p;
 ok('zwei Wege ohne Schlüssel',await p.evaluate(()=>document.querySelectorAll('.ki-weg1').length===2));
 ok('neues Ziel zuerst',(await t.text('.ki-erst')).includes('Neues Ziel'));
 await p.tap('.ki-weg1 [data-act="ki.verb"]');await p.clock.runFor(400);
 /* Falscher Anbieter, falscher Schlüssel, richtiger Schlüssel */
 await p.fill('#kb-k',S.SCHLUESSEL.openai);await p.clock.runFor(300);
 ok('Anbieter am Schlüssel erkannt',await p.evaluate(()=>document.querySelector('[name="kb-a"]:checked').value==='openai'));
 ok('Schlüssel bleibt beim Umschalten im Feld',await p.inputValue('#kb-k')===S.SCHLUESSEL.openai);
 await p.fill('#kb-k','sk-ant-falsch-0000000000');await p.clock.runFor(300);await p.tap('[data-sub="kb.los"] [type=submit]');
 await t.bis('falscher Schlüssel gemeldet',()=>!!document.querySelector('.kb-erg.bad'));S.ruhe(t);
 ok('falscher Schlüssel nicht behalten',await p.evaluate(()=>!KI.stand().hat.claude&&!localStorage['kairos2-ki']?.includes('falsch')));
 await p.fill('#kb-k',S.SCHLUESSEL.claude);await p.tap('[data-sub="kb.los"] [type=submit]');
 await t.bis('verbunden',()=>!!document.querySelector('.kb-erg.gut'));
 const html=await p.evaluate(()=>document.documentElement.outerHTML+JSON.stringify(P.S)+(localStorage['kairos2-daten']||''));
 ok('Schlüssel steht nirgends in der Seite',!html.includes(S.SCHLUESSEL.claude));
 ok('nur die letzten vier Zeichen',(await t.text('.kb-main')).includes('endet auf '+S.SCHLUESSEL.claude.slice(-4)));
 ok('Breite Verbindung',await t.ueber()<=0,await t.ueber());
 await p.fill('#kb-g','5');await p.press('#kb-g','Enter');await p.clock.runFor(300);ok('Grenze gespeichert',await p.evaluate(()=>KI.stand().grenze===5));
 /* Neues Ziel */
 await p.tap('.kb-erg.gut + .b');await p.clock.runFor(400);await p.tap('.ki-erst');await p.clock.runFor(200);
 ok('Anfang steht im Feld',(await p.inputValue('#ki-t')).startsWith('Ich will'));
 S.antworte([{text:'Ich habe daraus ein Ziel gemacht.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Zehn Kilometer laufen',grund:'Drei Schritte bis zum Lauf.',neu:[
  {...NEU,nr:'N1',unter:'',bereich:'leben',titel:'Zehn Kilometer laufen',ende:'2028-03-31'},
  {...NEU,nr:'N2',unter:'N1',titel:'Laufschuhe kaufen',ende:'2027-10-01',stunden:'2'},
  {...NEU,nr:'N3',unter:'N1',titel:'Fünf Kilometer schaffen',ende:'2027-12-01',stunden:'6',nach:'N2'},
  {...NEU,nr:'N4',unter:'N1',titel:'Lauf anmelden',ende:'2028-01-15',stunden:'1'}]}}]}]);
 await p.locator('#ki-t').press('End');await p.locator('#ki-t').pressSequentially('zehn Kilometer laufen');await p.tap('.ki-ein [type=submit]');await t.fertig();
 ok('Vorschlag mit vier Zeilen',await p.evaluate(()=>document.querySelectorAll('.kv-z').length===4));
 ok('noch nichts geändert',await p.evaluate(()=>P.items().length===0));ok('Breite Vorschlag',await t.ueber()<=0,await t.ueber());
 /* Eine Zeile abwählen, danach übernehmen */
 await p.tap('.kv-z:last-child .kl');await p.clock.runFor(700);ok('Knopf zählt mit',(await t.text('[data-act="kv.nimm"]')).startsWith('3 Änderungen'),await t.text('[data-act="kv.nimm"]'));
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(500);
 ok('drei Einträge übernommen',await p.evaluate(()=>P.items().map(x=>x.t).sort().join()==='Fünf Kilometer schaffen,Laufschuhe kaufen,Zehn Kilometer laufen'),await p.evaluate(()=>P.items().map(x=>x.t)));
 ok('Links zu den Einträgen',await p.evaluate(()=>document.querySelectorAll('.kv.fertig .kv-l').length===3));
 await p.tap('[data-act="kv.zur"]');await p.clock.runFor(400);ok('ein Schritt zurück',await p.evaluate(()=>P.items().length===0&&!!document.querySelector('[data-act="kv.nimm"]')));
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(400);
 S.antworte([{text:'Gut, dann ohne Anmeldung.'}]);await p.fill('#ki-t','Wie weiter?');await p.tap('.ki-ein [type=submit]');await t.fertig();
 ok('Entscheidung geht mit',/<entscheidungen>[\s\S]*Zehn Kilometer laufen[\s\S]*<\/entscheidungen>/.test(letzte()),letzte().slice(-500));
 ok('neuer Stand geht mit',letzte().includes('<plan>')&&letzte().includes('Laufschuhe kaufen'));
 /* Neu laden */
 await p.reload();await p.clock.runFor(1500);ok('Gespräch nach dem Neuladen da',(await t.text('.ki-log')).includes('Gut, dann ohne Anmeldung.')&&await p.evaluate(()=>document.querySelectorAll('.kv.fertig').length===1));
 ok('Regeln des Anbieters',!S.fehler.length,S.fehler)},

/* Anhalten mitten in der Antwort, dann weiterfragen. Dafür spricht ein echter Server Stück für Stück. */
strom:async()=>{
 await S.start();const t=await auf({lager:S.lager('lokal')}),p=t.p,lang='Das ist ein langer Satz über deinen Plan. '.repeat(30);
 S.antworte([{text:lang,langsam:25},{text:'Kurz gesagt: ja.'}]);await t.frag('Erzähl mir etwas');
 await t.bis('Text wächst',()=>document.querySelector('.ki-lauf .ki-tx').innerText.length>60);
 ok('Frage steht oben',await p.evaluate(()=>{const r=document.querySelector('.ki-du').getBoundingClientRect(),o=document.querySelector('#oben').getBoundingClientRect();return r.top<o.bottom+60||r.top<200}));
 await p.click('[data-act="ki.halt"]');await t.fertig();
 const da=await t.text('.ki-log');ok('Teil bleibt stehen',da.includes('langer Satz')&&da.includes('Angehalten')&&da.length<lang.length,da.length);
 await t.frag('Und in kurz?');await t.fertig();ok('danach geht es weiter',(await t.text('.ki-log')).includes('Kurz gesagt'));
 ok('der Teil gehört zum Verlauf',S.fragen.at(-1).verlauf.some(e=>e.rolle==='ki'&&e.text.includes('langer Satz')));ok('Regeln des Anbieters',!S.fehler.length,S.fehler)},

/* Jeder Fehler nennt den nächsten Schritt */
fehler:async()=>{
 const t=await auf(),p=t.p,knopf=()=>p.evaluate(()=>[...document.querySelectorAll('.ki-fe .b')].map(b=>b.textContent).join());
 S.antworte([{fehler:401}]);await t.frag('Eins');await t.fertig();S.ruhe(t);ok('Schlüssel falsch',await knopf()==='Schlüssel prüfen',await knopf());
 S.antworte([{fehler:'netz'},{fehler:'netz'},{fehler:'netz'},{text:'Jetzt klappt es.'}]);await t.frag('Zwei');await t.bis('offline gemeldet',()=>document.querySelectorAll('.ki-i.ki-fe').length===2,null,20000);S.ruhe(t);
 ok('nur der letzte Fehler hat Knöpfe',await knopf()==='Noch einmal',await knopf());await p.click('[data-act="ki.noch"]');await t.fertig();ok('Wiederholen geht',(await t.text('.ki-log')).includes('Jetzt klappt es.'));
 ok('Frage steht nur einmal im Verlauf',S.fragen.at(-1).letzte.split('Zwei').length===2,S.fragen.at(-1).letzte.slice(-200));
 await p.evaluate(()=>KI.waehle({grenze:.01}));const n=S.fragen.length;await t.frag('Drei');await t.fertig();ok('Grenze hält an, bevor etwas gesendet wird',S.fragen.length===n&&(await knopf()).includes('Grenze ändern'),await knopf());
 await p.click('.ki-fe [data-act="ki.verb"]');await p.clock.runFor(400);ok('Weg zur Verbindung',await p.evaluate(()=>P.S.v==='ki-verbindung'));
 /* Immer neue Aufrufe enden nach acht Runden */
 await p.evaluate(()=>{KI.waehle({grenze:0});P.go('ki')});await p.clock.runFor(400);S.zurueck();S.sonst={rufe:[{name:'plan_lesen',ein:{nummern:'P1',suche:'',von:'',bis:'',auswertung:'keine',hilfe:''}}]};
 await t.frag('Lies immer weiter');await t.fertig();ok('nach acht Runden Schluss',S.fragen.length===8&&(await knopf())==='Weitermachen',[S.fragen.length,await knopf()]);
 S.sonst=null;S.antworte([{text:'Jetzt habe ich alles.'}]);await p.click('[data-act="ki.weiter"]');await t.fertig();ok('Weitermachen geht',(await t.text('.ki-log')).includes('Jetzt habe ich alles.'));ok('Regeln des Anbieters',!S.fehler.length,S.fehler)},

/* Ohne Schlüssel: Text kopieren, Antwort einfügen */
hand:async()=>{
 const t=await auf({w:390,h:844,touch:true,lager:{}}),p=t.p,[x]=await t.nr(1);
 await p.evaluate(()=>{window.kopie='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.kopie=t}}})});
 await p.tap('.ki-auf [data-w="pruefen"]');await p.clock.runFor(500);const k=await p.evaluate(()=>window.kopie);ok('Plan und Auftrag kopiert',k.includes('<plan>')&&k.includes('Prüfe meinen Plan')&&k.includes(x.t));
 await p.fill('.ki-hd textarea','nichts drin');await p.tap('[data-act="ki.lies"]');await p.clock.runFor(300);ok('Antwort ohne Vorschlag',(await t.text('.ki-log')).includes('kein Vorschlag'));
 await p.fill('#ki-t','Verschieb den ersten');await p.tap('.ki-ein [type=submit]');await p.clock.runFor(500);
 await p.fill('.ki-hd textarea','Das würde ich ändern.\n```json\n'+JSON.stringify({titel:'Luft schaffen',grund:'Der Termin ist zu eng.',aendern:[{nr:x.nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:'Mehr Zeit.'}]})+'\n```');
 await p.tap('[data-act="ki.lies"]');await p.clock.runFor(800);ok('Vorschlag aus dem Text',await p.evaluate(()=>document.querySelectorAll('.kv-z').length===1));ok('kein JSON zu sehen',!(await t.text('.ki-log')).includes('"felder"'));ok('Breite',await t.ueber()<=0,await t.ueber());
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(400);ok('Termin geändert',await p.evaluate(i=>P.it(i).e==='2027-11-20',x.id));
 await p.fill('#ki-t','Noch etwas');await p.tap('.ki-ein [type=submit]');await p.clock.runFor(400);ok('Entscheidung steht im nächsten Text',(await p.evaluate(()=>window.kopie)).includes('Luft schaffen'));ok('keine Anfrage an einen Anbieter',!S.fragen.length)},

/* Der Text der KI ist fremd: Er darf nichts ausführen und nichts vortäuschen */
fremd:async()=>{
 const t=await auf(),p=t.p,[x]=await t.nr(1);
 S.antworte([{text:`<img src=x onerror="window.boese=1"> <b>fett</b>\n\n[klick](javascript:alert(1)) und [gut](https://example.org/a) und **${x.t}** [${x.nr}], dazu [P99999].\n\n| a | b |\n|---|---:|\n| <script>window.boese=2</script> | 3 |\n\n\`\`\`\n</code><script>window.boese=3</script>\n\`\`\``,rufe:[{name:'plan_aendern',ein:{...LEER,titel:'<img src=x onerror=window.boese=4>',grund:'"><script>',aendern:[{nr:x.nr,felder:[{feld:'titel',wert:'<svg onload=window.boese=5>'}],grund:'<b>x</b>'},{nr:'P88888',felder:[{feld:'ende',wert:'2027-12-01'}],grund:''},{nr:x.nr,felder:[{feld:'stunden',wert:'4'}],grund:''},{nr:x.nr,felder:[{feld:'nutzen',wert:'7'}],grund:''}]}}]}]);
 await t.frag('Zeig her');await t.fertig();
 const e=await p.evaluate(()=>{const l=document.querySelector('.ki-log');return{b:window.boese,el:l.querySelectorAll('img,script,svg,iframe').length,a:[...l.querySelectorAll('a')].map(a=>a.getAttribute('href')+a.rel),ref:[...l.querySelectorAll('.ki-ref')].map(b=>b.textContent),t:l.innerText}});
 ok('nichts ausgeführt',e.b===undefined&&!e.el,e);ok('nur sichere Links',e.a.length===1&&e.a[0].startsWith('https://example.org/a')&&e.a[0].includes('noopener'),e.a);
 ok('hinter dem Link steht, wohin er führt',e.t.includes('gut (example.org)'),e.t.slice(0,200));
 ok('Titel und Nummer werden ein Knopf',e.ref.length===1&&e.ref[0]===x.t&&!e.t.includes('['+x.nr+']')&&!e.t.includes('P99999'),e.ref);
 ok('ungültige Zeile gesperrt',await p.evaluate(()=>document.querySelectorAll('.kv-z.nein .kl:disabled').length===1&&/Geht nicht/.test(document.querySelector('.kv-z.nein').innerText)));
 await p.click('.ki-ref');await p.clock.runFor(300);ok('Knopf öffnet den Eintrag',await p.evaluate(()=>!!document.querySelector('dialog[open]')))},

/* 60 Zeilen am kleinsten Handy */
gross:async()=>{
 const t=await auf({w:360,h:740,touch:true}),p=t.p,l=await t.nr(60);
 S.antworte([{text:'Hier ist alles.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Alles ordnen',grund:'Zwei Wochen mehr Luft.',aendern:l.map(x=>({nr:x.nr,felder:[{feld:'stunden',wert:'2'}],grund:'Kürzer.'}))}}]}]);await t.frag('Alles');await t.fertig();
 const z=await p.evaluate(()=>({z:document.querySelectorAll('.kv-z').length,g:document.querySelectorAll('.kv-g').length,auf:document.querySelectorAll('.kv-g details[open]').length,k:[...document.querySelectorAll('.ki-g .b,.kv-gk summary')].filter(b=>b.offsetParent&&b.offsetHeight<40).length}));
 ok('viele Zeilen in Gruppen, nur eine offen',z.z>40&&z.g>5&&z.auf===1,z);ok('Tasten groß genug',!z.k,z);ok('Breite',await t.ueber()<=0,await t.ueber());
 await p.evaluate(()=>document.querySelector('[data-act="kv.alle"][data-w=""]').click());await p.clock.runFor(500);ok('keine gewählt',await p.evaluate(()=>document.querySelector('[data-act="kv.nimm"]').disabled));
 await p.evaluate(()=>document.querySelector('.kv-gk>.kl').click());await p.clock.runFor(500);const n=await p.evaluate(()=>document.querySelectorAll('.kv-z .kl:checked').length);ok('eine Gruppe gewählt',n>0&&n<z.z&&(await t.text('[data-act="kv.nimm"]')).startsWith(n+' '),n);
 const ms=await p.evaluate(()=>{const a=performance.now(),k=document.querySelectorAll('.kv-z .kl:not(:disabled)');return new Promise(g=>{for(let i=0;i<5;i++)k[i].click();g((performance.now()-a)/5)})});ok('Haken reagiert schnell',ms<60,ms);
 await p.evaluate(()=>document.querySelector('[data-act="kv.weg"]').click());await p.clock.runFor(300);ok('verworfen, nichts geändert',await p.evaluate(()=>!P.undo.length&&!!document.querySelector('.kv.weg')));
 /* Wer aus dem Eingabefeld heraus tippt, trifft den Knopf, obwohl die Eingabe dabei kleiner wird */
 await p.click('[data-act="kv.wieder"]');await p.evaluate(()=>{document.querySelector('#ki-t').focus();document.querySelector('[data-act="kv.nimm"]').scrollIntoView({block:'end'})});await p.clock.runFor(500);await p.click('[data-act="kv.nimm"]',{delay:60});await p.clock.runFor(600);ok('Knopf rutscht nicht weg',await p.evaluate(()=>P.undo.length===1&&!!document.querySelector('.kv.fertig')))},

/* Websuche: Die Frage ist vorher zu sehen, geht ohne den Plan hinaus und lässt sich ablehnen */
web:async()=>{
 const t=await auf(),p=t.p,ruf=f=>({rufe:[{name:'recherche',ein:{frage:f}}]});
 S.antworte([{text:'Ohne Suche.'}]);await t.frag('Was gibt es Neues?');await t.fertig();ok('ohne Schalter keine Websuche',!S.fragen[0].werkzeuge.includes('recherche'));
 await p.click('[data-act="ki.web"]');S.antworte([ruf('Welche Fristen gelten 2027 für die Anmeldung zu Volksläufen?'),{suche:['Fristen Volkslauf 2027'],quellen:[{titel:'Laufkalender',url:'https://example.org/lauf'}],text:'Meist vier Wochen vorher.'},{text:'Melde dich vier Wochen vorher an.'}]);
 await t.frag('Und jetzt mit Suche');await t.bis('Suchfrage steht im Dialog',()=>/Volksläufen/.test(document.querySelector('dialog[open] textarea')?.value||''));
 await p.fill('dialog[open] textarea','Welche Anmeldefristen haben Volksläufe 2027 üblicherweise?');await p.click('dialog[open] [type=submit]');await t.fertig();
 const q=S.fragen.find(f=>f.suche);ok('geänderte Frage geht hinaus, der Plan nicht',!!q&&q.letzte.includes('üblicherweise')&&!q.letzte.includes('<plan>')&&!q.system.includes('<plan>')&&q.verlauf.length===1,q?.letzte);
 ok('Quellen stehen offen da, mit Adresse',await p.evaluate(()=>{const e=[...document.querySelectorAll('.ki-log a')].find(a=>a.href==='https://example.org/lauf');return e.getBoundingClientRect().height>5&&e.closest('li').textContent==='Laufkalender (example.org)'}));
 ok('Quelle steht da',await p.evaluate(()=>[...document.querySelectorAll('.ki-log a')].some(a=>a.href==='https://example.org/lauf'&&a.rel.includes('noopener'))));ok('Antwort danach',(await t.text('.ki-log')).includes('vier Wochen vorher an'));
 S.antworte([ruf('Welche Strecken sind 2027 für Volksläufe geplant?'),{text:'Gut, dann ohne.'}]);const n=S.fragen.filter(f=>f.suche).length;await t.frag('Noch eine');await t.bis('zweite Frage',()=>!!document.querySelector('dialog[open] textarea'));await p.keyboard.press('Escape');await t.fertig();
 ok('abgelehnt heißt nicht gesucht',S.fragen.filter(f=>f.suche).length===n&&(await t.text('.ki-log')).includes('Ohne Websuche weiter')&&(await t.text('.ki-log')).includes('dann ohne'));
 ok('Kosten der Suche zählen mit',await p.evaluate(()=>{const g=JSON.parse(localStorage['kairos2-ki-verlauf'])[0],s=g.i.filter(x=>x.a==='nu').reduce((a,x)=>a+x.k,0);return Math.abs(s-KI.stand().verbrauch.kosten)<1e-6}));ok('Regeln des Anbieters',!S.fehler.length,S.fehler)},

/* Dieselbe Karte in einer anderen Ansicht, die x selbst aufhebt */
karte:async()=>{
 const t=await auf(),p=t.p,[x,y]=await t.nr(2);
 await p.evaluate(([a,b])=>{const V=KiPlan.fuehre;window.rufe=[];return V({id:'1',name:'plan_aendern',ein:{titel:'Fremd',grund:'Von nebenan.',neu:[],aendern:[a,b].map(z=>({nr:z.nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:'Mehr Zeit.'})),verschieben:[],teilen:[],messziele:[],werte:[],stunden_je_woche:0,fragen:[]}},{}).then(r=>{window.x={V:r.vorschlag};
  P.view({id:'probe-karte',fn:'ki',gr:'ki',name:'Probe',html:()=>P.h`<div>${P.mod.ki.karte(window.x,{nach:(x,w)=>{rufe.push(w);P.later()}})}</div>`});P.go('probe-karte')})},[x,y]);await p.clock.runFor(600);
 ok('Karte steht mit Bild',await p.evaluate(()=>document.querySelectorAll('#view .kv-z').length===2&&document.querySelector('#view canvas[data-band]').width>300));
 await p.click('#view .kv-z .kl[data-i="2"]');await p.clock.runFor(900);ok('Wahl gemeldet und gemerkt',await p.evaluate(()=>rufe.join()==='wahl'&&window.x.w.length===1&&document.querySelectorAll('#view .kv-z .kl:checked').length===1),await p.evaluate(()=>rufe));
 await p.click('#view [data-act="kv.nimm"]');await p.clock.runFor(600);ok('übernommen',await p.evaluate(i=>rufe.at(-1)==='gut'&&P.it(i[0]).e==='2027-11-20'&&P.it(i[1]).e!=='2027-11-20'&&!!document.querySelector('#view .kv.fertig'),[x.id,y.id]));
 await p.evaluate(()=>P.doUndo());await p.clock.runFor(600);ok('Rückgängig von anderswo öffnet sie wieder',await p.evaluate(()=>rufe.at(-1)==='zur'&&!window.x.ue&&!!document.querySelector('#view [data-act="kv.nimm"]')),await p.evaluate(()=>rufe));
 await p.click('#view [data-act="kv.weg"]');await p.clock.runFor(400);ok('verworfen',await p.evaluate(()=>rufe.at(-1)==='weg'&&!!document.querySelector('#view .kv.weg')))},

/* Einstiege: Karte, Eintrag, Linse. Und ausgeschaltet bleibt nichts übrig. */
einstieg:async()=>{
 const t=await auf({ansicht:'schlachtfeld'}),p=t.p,[x]=await t.nr(1);await p.click('#kiZ');await p.clock.runFor(500);
 ok('Spalte neben der Karte',await p.evaluate(()=>P.S.v==='schlachtfeld'&&!document.querySelector('#ki-neben').hidden&&!!document.querySelector('#ki-neben .ki-g')));ok('Karte macht Platz',await p.evaluate(()=>document.querySelector('#theatre').getBoundingClientRect().right<=document.querySelector('#ki-neben').getBoundingClientRect().left+1));ok('Breite',await t.ueber()<=0,await t.ueber());
 S.antworte([{text:'Eine Antwort neben der Karte.'}]);await t.frag('Was siehst du?');await t.fertig();ok('Antwort in der Spalte',(await t.text('#ki-neben')).includes('neben der Karte'));
 await p.click('[data-act="ki.nebenzu"]');await p.clock.runFor(300);
 await p.evaluate(i=>P.mod.ki.oeffne({ids:[i],von:'eintrag'}),x.id);await p.clock.runFor(300);ok('Eintrag als Umfang, neues Gespräch',await p.evaluate(t=>document.querySelector('.ki-um .chip').textContent.includes(t.slice(0,20))&&!document.querySelector('.ki-i'),x.t));
 S.antworte([{text:'Nur dazu.'}]);await t.frag('Und das?');await t.fertig();ok('nur dieser Umfang geht mit',letzte().includes(x.t)&&letzte().includes('Es geht um '+x.nr)&&letzte().length<9000,letzte().length);
 await p.click('[data-act="ki.nebenzu"]');await p.evaluate(()=>Linsen.auf('bruch',document.querySelector('[data-linse="bruch"]')));await p.clock.runFor(1500);await p.click('[data-act="ki.linse"]');await p.clock.runFor(400);ok('Linse gibt ihren Satz mit',(await p.inputValue('#ki-t')).includes('Bruchzonen'));
 await p.evaluate(()=>P.setFn({ki:false}));await p.clock.runFor(600);
 const r=await p.evaluate(i=>({tab:!!document.querySelector('[data-nav="ki"]'),karte:document.querySelector('#kiZ')?.offsetParent!=null,neben:!document.querySelector('#ki-neben').hidden,linse:!!document.querySelector('[data-act="ki.linse"]'),akt:P.aktionen(P.it(i)).some(a=>a.id==='ki')}),x.id);
 ok('ausgeschaltet keine Spur',!Object.values(r).some(Boolean),r)},

/* „Noch einmal“ stellt die Frage wirklich noch einmal, auch nach einer halben oder abgelehnten Antwort */
nochmal:async()=>{
 const t=await auf(),p=t.p,log=()=>t.text('.ki-log');
 for(const[n,s]of[['Abriss',{text:'Ein halber Satz, der noch weitergehen sollte und dann abbricht, ohne Ende.',ende:'abriss'}],['abgelehnt',{text:'',ende:'abgelehnt'}],['leer',{text:''}]]){
  S.antworte([s,{text:'Jetzt klappt es.',nutzung:{ein:1000,lesen:600,aus:50}}]);await t.frag('Frage zu '+n);await t.fertig();await t.bis(n+': Knopf',()=>!!document.querySelector('.ki-fe [data-act="ki.noch"]'));
  await p.click('.ki-fe [data-act="ki.noch"]');await t.fertig();const x=S.fragen.at(-1);
  ok(n+': dieselbe Frage geht noch einmal hinaus',!S.offen()&&x.letzte.includes('Frage zu '+n)&&!x.verlauf.some(v=>/halber Satz/.test(v.text||'')),[S.offen(),x.letzte.slice(-80)]);
  ok(n+': nur die neue Antwort steht da',(await log()).includes('Jetzt klappt es.')&&!/halber Satz|Es fehlt eine Frage/.test(await log()),await log());await p.click('[data-act="ki.neu"]');await p.clock.runFor(300)}
 ok('Gelesenes zählt nur einmal',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf'])[0].i.at(-1).ein===1000));ok('Regeln des Anbieters',!S.fehler.length,S.fehler);
 /* Seite mitten in der Antwort neu geladen */
 S.antworte([{text:'Kommt nie an.',warte:4000}]);await t.frag('Mittendrin');await p.clock.runFor(200);await p.reload();await p.clock.runFor(1500);S.ruhe(t);
 ok('nach dem Neuladen fehlt sichtbar etwas',/Mittendrin/.test(await log())&&/Hier fehlt die Antwort/.test(await log()),await log());
 S.antworte([{text:'Beim zweiten Mal.'}]);await p.click('.ki-fe [data-act="ki.noch"]');await t.fertig();ok('und lässt sich nachholen',/Beim zweiten Mal/.test(await log())&&!/Hier fehlt/.test(await log()),await log())},

/* Ein Gespräch in zwei Fenstern, und der Beispielplan mitten in einer Antwort */
fenster:async()=>{
 const t=await auf({jetzt:null}),p=t.p,q=await t.c.newPage(),bis=(p,x)=>p.waitForFunction(x=>document.querySelector('.ki-log')?.innerText.includes(x),x,{timeout:9000}).then(()=>p.waitForTimeout(200)),frag=async(p,x)=>{await p.bringToFront();await p.fill('#ki-t',x);await p.press('#ki-t','Control+Enter')};
 S.antworte([{text:'Eins.'},{text:'Zwei.'},{text:'Drei.'}]);await frag(p,'A');await bis(p,'Eins.');await q.goto(t.url+'#ki');await bis(q,'Eins.');
 await frag(q,'B');await bis(q,'Zwei.');await bis(p,'Zwei.');await frag(p,'C');await bis(p,'Drei.');
 const da=()=>p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).map(g=>g.i.filter(x=>x.a==='du'||x.a==='ki').map(x=>x.t).join(' ')));
 ok('keine Frage geht verloren',JSON.stringify(await da())==='["A Eins. B Zwei. C Drei."]',await da());await q.close();
 S.antworte([{text:'Zu spät.',warte:900}]);await frag(p,'D');await p.waitForTimeout(200);await p.evaluate(()=>Store.probe(Beispiel.plan()));await p.waitForTimeout(1200);
 ok('Beispielplan hält die Antwort an',await p.evaluate(()=>!document.querySelector('.ki-log')?.innerText.includes('Zu spät.')));ok('Beispiel kommt nicht ins Gerät',(await da()).length===1&&!(await da())[0].includes('Zu spät.'),await da());
 await p.evaluate(()=>{Store.probe(null);P.go('heute')});await p.waitForTimeout(300);await p.evaluate(()=>P.go('ki'));await bis(p,'Hier fehlt die Antwort');ok('eigenes Gespräch ist wieder da',(await t.text('.ki-log')).includes('Drei.'));S.ruhe(t)},

/* Vergessen räumt alles weg, Einstellung „nicht merken“ gilt sofort */
merken:async()=>{
 const t=await auf(),p=t.p;S.antworte([{text:'Eins.'},{text:'Zwei.'}]);await t.frag('Erste');await t.fertig();ok('gemerkt',await p.evaluate(()=>localStorage['kairos2-ki-verlauf']?.includes('Eins.')));ok('ohne Schlüssel',await p.evaluate(k=>!localStorage['kairos2-ki-verlauf'].includes(k),S.SCHLUESSEL.claude));
 ok('nicht im Plan',await p.evaluate(()=>!(localStorage['kairos2-daten']||'').includes('Eins.')));
 await p.click('[data-act="ki.neu"]');await p.clock.runFor(300);await t.frag('Zweite');await t.fertig();
 /* Gemerkt ist sofort, die Randspalte zeichnet erst einen Augenblick später neu */
 ok('beide sofort auf dem Gerät',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).map(g=>g.i.findLast(x=>x.a==='ki')?.t).join()==='Zwei.,Eins.'),await p.evaluate(()=>localStorage['kairos2-ki-verlauf'].slice(0,300)));
 await t.bis('zwei Gespräche',()=>document.querySelectorAll('.ki-rand .ki-ge').length===2);
 await p.click('.ki-rand li:not(.an) .ki-ge');await p.clock.runFor(400);ok('zurück zum ersten',(await t.text('.ki-log')).includes('Eins.'));
 await p.click('.ki-rand li.an .zu');await p.clock.runFor(300);ok('eines gelöscht',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).length===1));
 await p.evaluate(()=>Store.forget());ok('Vergessen löscht Gespräche',await p.evaluate(()=>!localStorage['kairos2-ki-verlauf']))}
});
