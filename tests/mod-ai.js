/* The “AI” page: connection, chat, proposal, copy and paste. tests/ai-server.js plays the provider.
   node tests/mod-ai.js            all parts
   node tests/mod-ai.js weg,fehler only these */
const T=require('./lib'),S=require('./ai-server'),{ok,D}=T,JETZT=D.HEUTE+'T10:00:00';
const LEER={titel:'',grund:'',neu:[],aendern:[],verschieben:[],teilen:[],messziele:[],werte:[],stunden_je_woche:0,fragen:[]};
const NEU={start:'',stunden:'',nach:'',notiz:'',bereich:'',grund:''};
const auf=async(o={})=>{S.zurueck();const t=await T.auf({w:1440,h:1000,plan:D.plan({n:120}),jetzt:JETZT,ansicht:'ki',netz:S.netz,lager:S.lager('claude'),...o}),p=t.p;
 /* The clock of the page stands still, so it runs along until the condition is met. A real server (t.echt) needs real time as well, a fast machine would otherwise be through before it has spoken. */
 t.bis=async(name,f,x,max=12000)=>{for(let n=0;n<max;n+=100){if(await p.evaluate(f,x))return ok(name,true);await p.clock.runFor(100);if(t.echt)await new Promise(g=>setTimeout(g,40))}return ok(name,false,await p.evaluate(()=>document.querySelector('.ki-log')?.innerText.slice(-300)))};
 t.frag=async q=>{await p.fill('#ki-t',q);await p.press('#ki-t','Control+Enter')};
 t.fertig=()=>t.bis('Answer finished',()=>document.querySelector('.ki-lauf').hidden);
 t.text=s=>p.evaluate(s=>document.querySelector(s)?.innerText||'',s);
 t.nr=n=>p.evaluate(n=>P.open().filter(x=>x.e&&x.h&&!x.fix).sort((a,b)=>a.e.localeCompare(b.e)).slice(0,n).map(x=>({id:x.id,nr:KiPlan.nr(x.id),e:x.e,t:x.t,vs:x.vs||0})),n);
 return t};
/* Last message from the person as it reaches the provider */
const letzte=()=>S.fragen.at(-1)?.letzte||'',J=JSON.stringify;

T.teile({
/* The plan changes somewhere else while a proposal is open */
veraltet:async()=>{
 const t=await auf({w:390,h:844,touch:true}),p=t.p,l=(await t.nr(40)).filter(x=>!x.vs).slice(0,3),z=()=>p.evaluate(()=>[...document.querySelectorAll('.kv-z')].map(e=>[e.querySelector('input')?.checked,e.querySelector('input')?.disabled,e.querySelector('.kv-no')?.textContent||''])),knopf=()=>p.evaluate(()=>{const b=document.querySelector('[data-act="kv.nimm"]');return[b.textContent,b.disabled]});
 S.antworte([{text:'Here.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'More room',aendern:l.map((x,i)=>({nr:x.nr,felder:[{feld:'ende',wert:'2027-10-'+(20+i)}],grund:'Room'}))}}]}]);await t.frag('Move three steps.');await t.fertig();
 ok('three changes selected',(await knopf())[0].startsWith('Apply 3 '),await knopf());
 await p.evaluate(({a,b})=>{P.patch(a,{e:'2027-10-02'},'Date');P.patch(b,{st:'fertig'},'Done')},{a:l[0].id,b:l[1].id});await p.clock.runFor(500);let q=await z();
 ok('What no longer works loses its check mark and gives the reason',q.filter(r=>!r[0]&&r[1]).length===2&&q.some(r=>/has been changed in the meantime \(now 2 Oct 2027\)/.test(r[2]))&&q.some(r=>/done in the meantime/.test(r[2])),q);ok('The button counts only what works',J(await knopf())==='["Apply 1 change",false]',await knopf());
 await p.evaluate(()=>P.doUndo());await p.clock.runFor(400);q=await z();ok('Taken back: the check mark is there again',q.filter(r=>r[0]&&!r[1]).length===2&&(await knopf())[0].startsWith('Apply 2 '),[q,await knopf()]);
 await p.evaluate(a=>P.patch(a,{st:'fertig'},'Done'),l[1].id);await p.clock.runFor(400);await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(500);
 ok('The rest is applied, what was left out is listed',/1 change applied, 2 left out/.test(await t.text('.kv-ok'))&&await p.evaluate(({a,b,c})=>P.it(a).e==='2027-10-02'&&P.it(b).st==='fertig'&&P.it(c).e==='2027-10-22',{a:l[0].id,b:l[1].id,c:l[2].id}),await t.text('.kv-ok'));
 S.antworte([{text:'Good.'}]);await t.frag('Go on.');await t.fertig();ok('The AI learns what did not work',/Did not work: 1 \(.*2 \(/.test(letzte()),/<entscheidungen>[^]*/.exec(letzte())?.[0]);
 /* Everything outdated: nothing to apply, and the button says so */
 S.antworte([{text:'Here.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'One more',aendern:[{nr:l[2].nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:''}]}}]}]);await t.frag('Once more.');await t.fertig();await p.evaluate(c=>P.patch(c,{e:'2027-11-02'},'Date'),l[2].id);await p.clock.runFor(500);ok('Everything outdated: button disabled',await p.evaluate(()=>[...document.querySelectorAll('[data-act="kv.nimm"]')].at(-1).disabled));
 S.ruhe(t)},

/* The estimated cost grows with thoroughness, because thinking is paid for as well */
kosten:async()=>{
 const t=await auf(),p=t.p,k=async s=>{await p.evaluate(s=>KI.waehle({stufe:s}),s);await p.clock.runFor(400);return p.evaluate(()=>[document.querySelector('.ki-gr').textContent,KI.schaetze({zeichen:0,aus:1e4}).kosten])},l=[];
 for(const s of['low','medium','high','xhigh'])l.push((await k(s))[0]);const z=l.map(x=>+(/(\d+)\sUS\scents?/.exec(x)?.[1]||0));ok('Estimate rises with the level',z.every((n,i)=>!i||n>z[i-1])&&z[3]>=20,l);S.ruhe(t)},

/* From the empty plan to the second question */
weg:async()=>{
 const t=await auf({w:360,h:740,touch:true,plan:'leer',lager:{}}),p=t.p;
 ok('two ways without a key',await p.evaluate(()=>document.querySelectorAll('.ki-weg1').length===2));
 ok('new goal first',(await t.text('.ki-erst')).includes('new goal'));
 await p.tap('.ki-weg1 [data-act="ki.verb"]');await p.clock.runFor(400);
 /* Wrong provider, wrong key, right key */
 await p.fill('#kb-k',S.SCHLUESSEL.openai);await p.clock.runFor(300);
 ok('provider recognized from the key',await p.evaluate(()=>document.querySelector('[name="kb-a"]:checked').value==='openai'));
 ok('key stays in the field when switching',await p.inputValue('#kb-k')===S.SCHLUESSEL.openai);
 await p.fill('#kb-k','sk-ant-falsch-0000000000');await p.clock.runFor(300);await p.tap('[data-sub="kb.los"] [type=submit]');
 await t.bis('wrong key reported',()=>!!document.querySelector('.kb-erg.bad'));S.ruhe(t);
 ok('wrong key not kept',await p.evaluate(()=>!KI.stand().hat.claude&&!localStorage['kairos2-ki']?.includes('falsch')));
 await p.fill('#kb-k',S.SCHLUESSEL.claude);await p.tap('[data-sub="kb.los"] [type=submit]');
 await t.bis('connected',()=>!!document.querySelector('.kb-erg.gut'));
 const html=await p.evaluate(()=>document.documentElement.outerHTML+JSON.stringify(P.S)+(localStorage['kairos2-daten']||''));
 ok('key appears nowhere in the page',!html.includes(S.SCHLUESSEL.claude));
 ok('only the last four characters',(await t.text('.kb-main')).includes('ends in '+S.SCHLUESSEL.claude.slice(-4)));
 ok('Width of the connection page',await t.ueber()<=0,await t.ueber());
 await p.fill('#kb-g','5');await p.press('#kb-g','Enter');await p.clock.runFor(300);ok('Limit saved',await p.evaluate(()=>KI.stand().grenze===5));
 /* New goal */
 await p.tap('.kb-erg.gut + .b');await p.clock.runFor(400);await p.tap('.ki-erst');await p.clock.runFor(200);
 ok('Beginning is in the field',(await p.inputValue('#ki-t')).startsWith('I want to'));
 S.antworte([{text:'I have turned this into a goal.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Run ten kilometers',grund:'Three steps to the race.',neu:[
  {...NEU,nr:'N1',unter:'',bereich:'leben',titel:'Run ten kilometers',ende:'2028-03-31'},
  {...NEU,nr:'N2',unter:'N1',titel:'Buy running shoes',ende:'2027-10-01',stunden:'2'},
  {...NEU,nr:'N3',unter:'N1',titel:'Run five kilometers',ende:'2027-12-01',stunden:'6',nach:'N2'},
  {...NEU,nr:'N4',unter:'N1',titel:'Sign up for the race',ende:'2028-01-15',stunden:'1'}]}}]}]);
 await p.locator('#ki-t').press('End');await p.locator('#ki-t').pressSequentially('run ten kilometers');await p.tap('.ki-ein [type=submit]');await t.fertig();
 ok('Proposal with four lines',await p.evaluate(()=>document.querySelectorAll('.kv-z').length===4));
 ok('nothing changed yet',await p.evaluate(()=>P.items().length===0));ok('Width of the proposal',await t.ueber()<=0,await t.ueber());
 /* Clear one line, then apply */
 await p.tap('.kv-z:last-child .kl');await p.clock.runFor(700);ok('Button counts along',(await t.text('[data-act="kv.nimm"]')).startsWith('Apply 3 changes'),await t.text('[data-act="kv.nimm"]'));
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(500);
 ok('three entries applied',await p.evaluate(()=>P.items().map(x=>x.t).sort().join()==='Buy running shoes,Run five kilometers,Run ten kilometers'),await p.evaluate(()=>P.items().map(x=>x.t)));
 ok('Links to the entries',await p.evaluate(()=>document.querySelectorAll('.kv.fertig .kv-l').length===3));
 await p.tap('[data-act="kv.zur"]');await p.clock.runFor(400);ok('one step back',await p.evaluate(()=>P.items().length===0&&!!document.querySelector('[data-act="kv.nimm"]')));
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(400);
 S.antworte([{text:'Good, then without signing up.'}]);await p.fill('#ki-t','What next?');await p.tap('.ki-ein [type=submit]');await t.fertig();
 ok('Decision is sent along',/<entscheidungen>[\s\S]*Run ten kilometers[\s\S]*<\/entscheidungen>/.test(letzte()),letzte().slice(-500));
 ok('new state is sent along',letzte().includes('<plan>')&&letzte().includes('Buy running shoes'));
 /* Reload */
 await p.reload();await p.clock.runFor(1500);ok('Chat is there after reloading',(await t.text('.ki-log')).includes('Good, then without signing up.')&&await p.evaluate(()=>document.querySelectorAll('.kv.fertig').length===1));
 ok('Rules of the provider',!S.fehler.length,S.fehler)},

/* Stop in the middle of the answer, then ask on. A real server speaks piece by piece for this. */
strom:async()=>{
 await S.start();const t=await auf({lager:S.lager('lokal')}),p=t.p;t.echt=true;const lang='This is a long sentence about your plan. '.repeat(30);
 S.antworte([{text:lang,langsam:25},{text:'In short: yes.'}]);await t.frag('Tell me something');
 await t.bis('Text grows',()=>document.querySelector('.ki-lauf .ki-tx').innerText.length>60);
 ok('Question is at the top',await p.evaluate(()=>{const r=document.querySelector('.ki-du').getBoundingClientRect(),o=document.querySelector('#oben').getBoundingClientRect();return r.top<o.bottom+60||r.top<200}));
 await p.click('[data-act="ki.halt"]');await t.fertig();
 const da=await t.text('.ki-log');ok('Part stays',da.includes('long sentence')&&da.includes('Stopped')&&da.length<lang.length,da.length);
 await t.frag('And in short?');await t.fertig();ok('it goes on afterwards',(await t.text('.ki-log')).includes('In short'));
 ok('the part belongs to the history',S.fragen.at(-1).verlauf.some(e=>e.rolle==='ki'&&e.text.includes('long sentence')));ok('Rules of the provider',!S.fehler.length,S.fehler)},

/* Every error names the next step */
fehler:async()=>{
 const t=await auf(),p=t.p,knopf=()=>p.evaluate(()=>[...document.querySelectorAll('.ki-fe .b')].map(b=>b.textContent).join());
 S.antworte([{fehler:401}]);await t.frag('Question one');await t.fertig();S.ruhe(t);ok('Key wrong',await knopf()==='Check key',await knopf());
 S.antworte([{fehler:'netz'},{fehler:'netz'},{fehler:'netz'},{text:'Now it works.'}]);await t.frag('Question two');await t.bis('offline reported',()=>document.querySelectorAll('.ki-i.ki-fe').length===2,null,20000);S.ruhe(t);
 ok('only the last error has buttons',await knopf()==='Try again',await knopf());await p.click('[data-act="ki.noch"]');await t.fertig();ok('Trying again works',(await t.text('.ki-log')).includes('Now it works.'));
 ok('Question is in the history only once',S.fragen.at(-1).letzte.split('Question two').length===2,S.fragen.at(-1).letzte.slice(-200));
 await p.evaluate(()=>KI.waehle({grenze:.01}));const n=S.fragen.length;await t.frag('Question three');await t.fertig();ok('Limit stops before anything is sent',S.fragen.length===n&&(await knopf()).includes('Change limit'),await knopf());
 await p.click('.ki-fe [data-act="ki.verb"]');await p.clock.runFor(400);ok('Way to the connection page',await p.evaluate(()=>P.S.v==='ki-verbindung'));
 /* Endless calls stop after eight rounds */
 await p.evaluate(()=>{KI.waehle({grenze:0});P.go('ki')});await p.clock.runFor(400);S.zurueck();S.sonst={rufe:[{name:'plan_lesen',ein:{nummern:'P1',suche:'',von:'',bis:'',auswertung:'keine',hilfe:''}}]};
 await t.frag('Keep reading');await t.fertig();ok('the end after eight rounds',S.fragen.length===8&&(await knopf())==='Continue',[S.fragen.length,await knopf()]);
 S.sonst=null;S.antworte([{text:'Now I have everything.'}]);await p.click('[data-act="ki.weiter"]');await t.fertig();ok('Continuing works',(await t.text('.ki-log')).includes('Now I have everything.'));ok('Rules of the provider',!S.fehler.length,S.fehler)},

/* Without a key: copy text, paste answer */
hand:async()=>{
 const t=await auf({w:390,h:844,touch:true,lager:{}}),p=t.p,[x]=await t.nr(1);
 await p.evaluate(()=>{window.kopie='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.kopie=t}}})});
 await p.tap('.ki-auf [data-w="pruefen"]');await p.clock.runFor(500);const k=await p.evaluate(()=>window.kopie);ok('Plan and task copied',k.includes('<plan>')&&k.includes('Check my plan')&&k.includes(x.t));
 await p.fill('.ki-hd textarea','nothing in here');await p.tap('[data-act="ki.lies"]');await p.clock.runFor(300);ok('Answer without a proposal',(await t.text('.ki-log')).includes('no proposal'));
 await p.fill('#ki-t','Move the first one');await p.tap('.ki-ein [type=submit]');await p.clock.runFor(500);
 await p.fill('.ki-hd textarea','This is what I would change.\n```json\n'+JSON.stringify({titel:'Make some room',grund:'The date is too tight.',aendern:[{nr:x.nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:'More time.'}]})+'\n```');
 await p.tap('[data-act="ki.lies"]');await p.clock.runFor(800);ok('Proposal from the text',await p.evaluate(()=>document.querySelectorAll('.kv-z').length===1));ok('no JSON to be seen',!(await t.text('.ki-log')).includes('"felder"'));ok('Width',await t.ueber()<=0,await t.ueber());
 await p.tap('[data-act="kv.nimm"]');await p.clock.runFor(400);ok('Date changed',await p.evaluate(i=>P.it(i).e==='2027-11-20',x.id));
 await p.fill('#ki-t','One more thing');await p.tap('.ki-ein [type=submit]');await p.clock.runFor(400);ok('Decision is in the next text',(await p.evaluate(()=>window.kopie)).includes('Make some room'));ok('no request to a provider',!S.fragen.length)},

/* The AI’s text is foreign: it must not run anything and must not fake anything */
fremd:async()=>{
 const t=await auf(),p=t.p,[x]=await t.nr(1);
 S.antworte([{text:`<img src=x onerror="window.boese=1"> <b>bold</b>\n\n[click](javascript:alert(1)) and [good](https://example.org/a) and **${x.t}** [${x.nr}], also [P99999].\n\n| a | b |\n|---|---:|\n| <script>window.boese=2</script> | 3 |\n\n\`\`\`\n</code><script>window.boese=3</script>\n\`\`\``,rufe:[{name:'plan_aendern',ein:{...LEER,titel:'<img src=x onerror=window.boese=4>',grund:'"><script>',aendern:[{nr:x.nr,felder:[{feld:'titel',wert:'<svg onload=window.boese=5>'}],grund:'<b>x</b>'},{nr:'P88888',felder:[{feld:'ende',wert:'2027-12-01'}],grund:''},{nr:x.nr,felder:[{feld:'stunden',wert:'4'}],grund:''},{nr:x.nr,felder:[{feld:'nutzen',wert:'7'}],grund:''}]}}]}]);
 await t.frag('Show me');await t.fertig();
 const e=await p.evaluate(()=>{const l=document.querySelector('.ki-log');return{b:window.boese,el:l.querySelectorAll('img,script,svg,iframe').length,a:[...l.querySelectorAll('a')].map(a=>a.getAttribute('href')+a.rel),ref:[...l.querySelectorAll('.ki-ref')].map(b=>b.textContent),t:l.innerText}});
 ok('nothing executed',e.b===undefined&&!e.el,e);ok('only safe links',e.a.length===1&&e.a[0].startsWith('https://example.org/a')&&e.a[0].includes('noopener'),e.a);
 ok('the link is followed by where it leads',e.t.includes('good (example.org)'),e.t.slice(0,200));
 ok('Title and number become a button',e.ref.length===1&&e.ref[0]===x.t&&!e.t.includes('['+x.nr+']')&&!e.t.includes('P99999'),e.ref);
 ok('invalid line blocked',await p.evaluate(()=>document.querySelectorAll('.kv-z.nein .kl:disabled').length===1&&/Not possible/.test(document.querySelector('.kv-z.nein').innerText)));
 await p.click('.ki-ref');await p.clock.runFor(300);ok('Button opens the entry',await p.evaluate(()=>!!document.querySelector('dialog[open]')))},

/* 60 lines on the smallest phone */
gross:async()=>{
 const t=await auf({w:360,h:740,touch:true}),p=t.p,l=await t.nr(60);
 S.antworte([{text:'Here is everything.',rufe:[{name:'plan_aendern',ein:{...LEER,titel:'Sort everything',grund:'Two weeks more room.',aendern:l.map(x=>({nr:x.nr,felder:[{feld:'stunden',wert:'2'}],grund:'Shorter.'}))}}]}]);await t.frag('Everything');await t.fertig();
 const z=await p.evaluate(()=>({z:document.querySelectorAll('.kv-z').length,g:document.querySelectorAll('.kv-g').length,auf:document.querySelectorAll('.kv-g details[open]').length,k:[...document.querySelectorAll('.ki-g .b,.kv-gk summary')].filter(b=>b.offsetParent&&b.offsetHeight<40).length}));
 ok('many lines in groups, only one open',z.z>40&&z.g>5&&z.auf===1,z);ok('Buttons large enough',!z.k,z);ok('Width',await t.ueber()<=0,await t.ueber());
 await p.evaluate(()=>document.querySelector('[data-act="kv.alle"][data-w=""]').click());await p.clock.runFor(500);ok('none selected',await p.evaluate(()=>document.querySelector('[data-act="kv.nimm"]').disabled));
 await p.evaluate(()=>document.querySelector('.kv-gk>.kl').click());await p.clock.runFor(500);const n=await p.evaluate(()=>document.querySelectorAll('.kv-z .kl:checked').length);ok('one group selected',n>0&&n<z.z&&(await t.text('[data-act="kv.nimm"]')).startsWith('Apply '+n+' '),n);
 const ms=await p.evaluate(()=>{const a=performance.now(),k=document.querySelectorAll('.kv-z .kl:not(:disabled)');return new Promise(g=>{for(let i=0;i<5;i++)k[i].click();g((performance.now()-a)/5)})});ok('Check mark reacts quickly',ms<60,ms);
 await p.evaluate(()=>document.querySelector('[data-act="kv.weg"]').click());await p.clock.runFor(300);ok('discarded, nothing changed',await p.evaluate(()=>!P.undo.length&&!!document.querySelector('.kv.weg')));
 /* Whoever taps out of the input field hits the button, although the input gets smaller at that moment */
 await p.click('[data-act="kv.wieder"]');await p.evaluate(()=>{document.querySelector('#ki-t').focus();document.querySelector('[data-act="kv.nimm"]').scrollIntoView({block:'end'})});await p.clock.runFor(500);await p.click('[data-act="kv.nimm"]',{delay:60});await p.clock.runFor(600);ok('Button does not slip away',await p.evaluate(()=>P.undo.length===1&&!!document.querySelector('.kv.fertig')))},

/* Web search: the question is visible beforehand, goes out without the plan and can be declined */
web:async()=>{
 const t=await auf(),p=t.p,ruf=f=>({rufe:[{name:'recherche',ein:{frage:f}}]});
 S.antworte([{text:'Without a search.'}]);await t.frag('What is new?');await t.fertig();ok('no web search without the switch',!S.fragen[0].werkzeuge.includes('recherche'));
 await p.click('[data-act="ki.web"]');S.antworte([ruf('Which deadlines apply in 2027 for registering for fun runs?'),{suche:['Deadlines fun run 2027'],quellen:[{titel:'Race calendar',url:'https://example.org/lauf'}],text:'Usually four weeks before.'},{text:'Sign up four weeks before.'}]);
 await t.frag('And now with a search');await t.bis('Search question is in the dialog',()=>/fun runs/.test(document.querySelector('dialog[open] textarea')?.value||''));
 await p.fill('dialog[open] textarea','Which registration deadlines do fun runs usually have in 2027?');await p.click('dialog[open] [type=submit]');await t.fertig();
 const q=S.fragen.find(f=>f.suche);ok('changed question goes out, the plan does not',!!q&&q.letzte.includes('usually')&&!q.letzte.includes('<plan>')&&!q.system.includes('<plan>')&&q.verlauf.length===1,q?.letzte);
 ok('Sources are openly visible, with their address',await p.evaluate(()=>{const e=[...document.querySelectorAll('.ki-log a')].find(a=>a.href==='https://example.org/lauf');return e.getBoundingClientRect().height>5&&e.closest('li').textContent==='Race calendar (example.org)'}));
 ok('Source is there',await p.evaluate(()=>[...document.querySelectorAll('.ki-log a')].some(a=>a.href==='https://example.org/lauf'&&a.rel.includes('noopener'))));ok('Answer afterwards',(await t.text('.ki-log')).includes('four weeks before'));
 S.antworte([ruf('Which routes are planned for fun runs in 2027?'),{text:'Fine, then without.'}]);const n=S.fragen.filter(f=>f.suche).length;await t.frag('One more');await t.bis('second question',()=>!!document.querySelector('dialog[open] textarea'));await p.keyboard.press('Escape');await t.fertig();
 ok('declined means not searched',S.fragen.filter(f=>f.suche).length===n&&(await t.text('.ki-log')).includes('Continuing without a web search')&&(await t.text('.ki-log')).includes('then without'));
 ok('Cost of the search counts',await p.evaluate(()=>{const g=JSON.parse(localStorage['kairos2-ki-verlauf'])[0],s=g.i.filter(x=>x.a==='nu').reduce((a,x)=>a+x.k,0);return Math.abs(s-KI.stand().verbrauch.kosten)<1e-6}));ok('Rules of the provider',!S.fehler.length,S.fehler)},

/* The same card in another view that keeps x itself */
karte:async()=>{
 const t=await auf(),p=t.p,[x,y]=await t.nr(2);
 await p.evaluate(([a,b])=>{const V=KiPlan.fuehre;window.rufe=[];return V({id:'1',name:'plan_aendern',ein:{titel:'Foreign',grund:'From next door.',neu:[],aendern:[a,b].map(z=>({nr:z.nr,felder:[{feld:'ende',wert:'2027-11-20'}],grund:'More time.'})),verschieben:[],teilen:[],messziele:[],werte:[],stunden_je_woche:0,fragen:[]}},{}).then(r=>{window.x={V:r.vorschlag};
  P.view({id:'probe-karte',fn:'ki',gr:'ki',name:'Trial',html:()=>P.h`<div>${P.mod.ki.karte(window.x,{nach:(x,w)=>{rufe.push(w);P.later()}})}</div>`});P.go('probe-karte')})},[x,y]);await p.clock.runFor(600);
 ok('Card appears with its picture',await p.evaluate(()=>document.querySelectorAll('#view .kv-z').length===2&&document.querySelector('#view canvas[data-band]').width>300));
 await p.click('#view .kv-z .kl[data-i="2"]');await p.clock.runFor(900);ok('Choice reported and remembered',await p.evaluate(()=>rufe.join()==='wahl'&&window.x.w.length===1&&document.querySelectorAll('#view .kv-z .kl:checked').length===1),await p.evaluate(()=>rufe));
 await p.click('#view [data-act="kv.nimm"]');await p.clock.runFor(600);ok('applied',await p.evaluate(i=>rufe.at(-1)==='gut'&&P.it(i[0]).e==='2027-11-20'&&P.it(i[1]).e!=='2027-11-20'&&!!document.querySelector('#view .kv.fertig'),[x.id,y.id]));
 await p.evaluate(()=>P.doUndo());await p.clock.runFor(600);ok('Undo from somewhere else opens it again',await p.evaluate(()=>rufe.at(-1)==='zur'&&!window.x.ue&&!!document.querySelector('#view [data-act="kv.nimm"]')),await p.evaluate(()=>rufe));
 await p.click('#view [data-act="kv.weg"]');await p.clock.runFor(400);ok('discarded',await p.evaluate(()=>rufe.at(-1)==='weg'&&!!document.querySelector('#view .kv.weg')))},

/* Entry points: map, entry, lens. And when turned off nothing remains. */
einstieg:async()=>{
 const t=await auf({ansicht:'schlachtfeld'}),p=t.p,[x]=await t.nr(1);await p.click('#kiZ');await p.clock.runFor(500);
 ok('Column next to the map',await p.evaluate(()=>P.S.v==='schlachtfeld'&&!document.querySelector('#ki-neben').hidden&&!!document.querySelector('#ki-neben .ki-g')));ok('Map makes room',await p.evaluate(()=>document.querySelector('#theatre').getBoundingClientRect().right<=document.querySelector('#ki-neben').getBoundingClientRect().left+1));ok('Width',await t.ueber()<=0,await t.ueber());
 S.antworte([{text:'An answer next to the map.'}]);await t.frag('What do you see?');await t.fertig();ok('Answer in the column',(await t.text('#ki-neben')).includes('next to the map'));
 await p.click('[data-act="ki.nebenzu"]');await p.clock.runFor(300);
 await p.evaluate(i=>P.mod.ki.oeffne({ids:[i],von:'eintrag'}),x.id);await p.clock.runFor(300);ok('Entry as the scope, new chat',await p.evaluate(t=>document.querySelector('.ki-um .chip').textContent.includes(t.slice(0,20))&&!document.querySelector('.ki-i'),x.t));
 S.antworte([{text:'Only about this.'}]);await t.frag('And this?');await t.fertig();ok('only this scope is sent along',letzte().includes(x.t)&&letzte().includes('This is about '+x.nr)&&letzte().length<9000,letzte().length);
 await p.click('[data-act="ki.nebenzu"]');await p.evaluate(()=>Linsen.auf('bruch',document.querySelector('[data-linse="bruch"]')));await p.clock.runFor(1500);await p.click('[data-act="ki.linse"]');await p.clock.runFor(400);ok('Lens passes on its sentence',(await p.inputValue('#ki-t')).includes('Fault zones'));
 await p.evaluate(()=>P.setFn({ki:false}));await p.clock.runFor(600);
 const r=await p.evaluate(i=>({tab:!!document.querySelector('[data-nav="ki"]'),karte:document.querySelector('#kiZ')?.offsetParent!=null,neben:!document.querySelector('#ki-neben').hidden,linse:!!document.querySelector('[data-act="ki.linse"]'),akt:P.aktionen(P.it(i)).some(a=>a.id==='ki')}),x.id);
 ok('no trace when turned off',!Object.values(r).some(Boolean),r)},

/* “Try again” really asks the question again, even after half an answer or a declined one */
nochmal:async()=>{
 const t=await auf(),p=t.p,log=()=>t.text('.ki-log');
 for(const[n,s]of[['Break',{text:'Half a sentence that was meant to go on and then breaks off, without an end.',ende:'abriss'}],['declined',{text:'',ende:'abgelehnt'}],['empty',{text:''}]]){
  S.antworte([s,{text:'Now it works.',nutzung:{ein:1000,lesen:600,aus:50}}]);await t.frag('Question about '+n);await t.fertig();await t.bis(n+': button',()=>!!document.querySelector('.ki-fe [data-act="ki.noch"]'));
  await p.click('.ki-fe [data-act="ki.noch"]');await t.fertig();const x=S.fragen.at(-1);
  ok(n+': the same question goes out again',!S.offen()&&x.letzte.includes('Question about '+n)&&!x.verlauf.some(v=>/Half a sentence/.test(v.text||'')),[S.offen(),x.letzte.slice(-80)]);
  ok(n+': only the new answer is there',(await log()).includes('Now it works.')&&!/Half a sentence|A question is missing/.test(await log()),await log());await p.click('[data-act="ki.neu"]');await p.clock.runFor(300)}
 ok('What was read counts only once',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf'])[0].i.at(-1).ein===1000));ok('Rules of the provider',!S.fehler.length,S.fehler);
 /* Page reloaded in the middle of the answer */
 S.antworte([{text:'Never arrives.',warte:4000}]);await t.frag('Halfway through');await p.clock.runFor(200);await p.reload();await p.clock.runFor(1500);S.ruhe(t);
 ok('after reloading something is visibly missing',/Halfway through/.test(await log())&&/The answer is missing here/.test(await log()),await log());
 S.antworte([{text:'On the second try.'}]);await p.click('.ki-fe [data-act="ki.noch"]');await t.fertig();ok('and can be fetched later',/On the second try/.test(await log())&&!/is missing here/.test(await log()),await log())},

/* One chat in two windows, and the example plan in the middle of an answer */
fenster:async()=>{
 const t=await auf({jetzt:null}),p=t.p,q=await t.c.newPage(),bis=(p,x)=>p.waitForFunction(x=>document.querySelector('.ki-log')?.innerText.includes(x),x,{timeout:9000}).then(()=>p.waitForTimeout(200)),frag=async(p,x)=>{await p.bringToFront();await p.fill('#ki-t',x);await p.press('#ki-t','Control+Enter')};
 S.antworte([{text:'One.'},{text:'Two.'},{text:'Three.'}]);await frag(p,'A');await bis(p,'One.');await q.goto(t.url+'#ki');await bis(q,'One.');
 await frag(q,'B');await bis(q,'Two.');await bis(p,'Two.');await frag(p,'C');await bis(p,'Three.');
 const da=()=>p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).map(g=>g.i.filter(x=>x.a==='du'||x.a==='ki').map(x=>x.t).join(' ')));
 ok('no question gets lost',JSON.stringify(await da())==='["A One. B Two. C Three."]',await da());await q.close();
 S.antworte([{text:'Too late.',warte:900}]);await frag(p,'D');await p.waitForTimeout(200);await p.evaluate(()=>Store.probe(Beispiel.plan()));await p.waitForTimeout(1200);
 ok('Example plan stops the answer',await p.evaluate(()=>!document.querySelector('.ki-log')?.innerText.includes('Too late.')));ok('Example does not get onto the device',(await da()).length===1&&!(await da())[0].includes('Too late.'),await da());
 await p.evaluate(()=>{Store.probe(null);P.go('heute')});await p.waitForTimeout(300);await p.evaluate(()=>P.go('ki'));await bis(p,'The answer is missing here');ok('own chat is back',(await t.text('.ki-log')).includes('Three.'));S.ruhe(t)},

/* Forgetting clears everything, the setting “do not remember” applies at once */
merken:async()=>{
 const t=await auf(),p=t.p;S.antworte([{text:'One.'},{text:'Two.'}]);await t.frag('First');await t.fertig();ok('remembered',await p.evaluate(()=>localStorage['kairos2-ki-verlauf']?.includes('One.')));ok('without the key',await p.evaluate(k=>!localStorage['kairos2-ki-verlauf'].includes(k),S.SCHLUESSEL.claude));
 ok('not in the plan',await p.evaluate(()=>!(localStorage['kairos2-daten']||'').includes('One.')));
 await p.click('[data-act="ki.neu"]');await p.clock.runFor(300);await t.frag('Second');await t.fertig();
 /* Remembering is immediate, the side column redraws a moment later */
 ok('both on the device at once',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).map(g=>g.i.findLast(x=>x.a==='ki')?.t).join()==='Two.,One.'),await p.evaluate(()=>localStorage['kairos2-ki-verlauf'].slice(0,300)));
 await t.bis('two chats',()=>document.querySelectorAll('.ki-rand .ki-ge').length===2);
 await p.click('.ki-rand li:not(.an) .ki-ge');await p.clock.runFor(400);ok('back to the first',(await t.text('.ki-log')).includes('One.'));
 await p.click('.ki-rand li.an .zu');await p.clock.runFor(300);ok('one deleted',await p.evaluate(()=>JSON.parse(localStorage['kairos2-ki-verlauf']).length===1));
 /* A chat stored by the German version */
 {const u=await auf({ui:{v:'ki',kiG:'alt1'},lager:{...S.lager('claude'),'kairos2-ki-verlauf':JSON.stringify([{id:'alt1',t:'Was zuerst?',z:1,v:[{rolle:'du',text:'Was zuerst?'},{rolle:'werkzeug',ergebnisse:[]}],i:[{a:'du',t:'Was zuerst?'},{a:'ki',t:'Zuerst „Alt“ [P1].'},{a:'tat',t:'Angehalten.'}],ids:[],web:false,ph:''}])}}),x=await u.text('.ki-log');
  ok('stored German chat opens unchanged',x.includes('Was zuerst?')&&x.includes('Angehalten.')&&!x.includes('The answer is missing here')&&!x.includes('[P1]'),x)}
 await p.evaluate(()=>Store.forget());ok('Forgetting deletes chats',await p.evaluate(()=>!localStorage['kairos2-ki-verlauf']))}
});
