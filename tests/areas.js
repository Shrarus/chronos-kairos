/* The areas of the plan: own ones, names, colors, order, symbols, moving goals, undo, two devices, and one to twelve areas in every view.
   Parts: node tests/areas.js alt,daten,blatt,umzug,symbole,wahl,sync,text,feld,feld2,breit,handy,brett,looks,farben */
const T=require('./lib'),{ok,D}=T,{GitHub,ZU}=require('./github'),jetzt=D.HEUTE+'T10:00:00',SECHS=['beruf','studium','sicht','geld','projekt','leben'];
/* The clock of the page is simulated, but a dialog reports its closing in real time, on a busy computer late. A closed sheet that is still in the page has not reported yet. */
const lauf=async(p,ms=300)=>{await p.clock.runFor(ms);await p.waitForTimeout(30);for(let i=0;i<200&&await p.evaluate(()=>!!document.querySelector('dialog:not([open]):not([id])'));i++)await p.waitForTimeout(20);await p.clock.runFor(60)};
/* The order of properties does not count, the order of lists does */
const J=JSON.stringify,glatt=o=>Array.isArray(o)?o.map(glatt):o&&typeof o==='object'?Object.keys(o).sort().map(k=>[k,glatt(o[k])]):o,gleich=(a,b)=>J(glatt(a))===J(glatt(b));
/* Two sets that exist only here: signs from js/signs.js. The real ones are in js/symbols-1.js to symbols-3.js and may change without touching this test. */
const SAETZE=()=>{for(const[id,k,g]of[['test-a','europa','alchemie'],['test-b','china','asien']]){const L=Zeichen.LISTE.filter(z=>z.k===k).slice(0,16);Symbole.dazu({id,name:'Try '+k,gruppe:g,text:'Only for this test.',quelle:'js/signs.js',art:'drawn',z:L.map((z,i)=>`Sign ${i} ${k}|meaning ${i}|${z.d}`).join('\n')})}P.emit('bereiche')};
const NAMEN=['Health','Family and friends','Travel','Music','Garden','Reading list'];
/* A plan with n areas: more than six get own ones with a goal and four steps each, with fewer the goals move to those that are left */
function plan(n=6,m=90){const p=D.plan({n:m});for(let i=6;i<n;i++){const b='b-test00'+i,g='z'+i;p.x['ar/'+b]={t:NAMEN[i-6],f:'c'+(i+1),o:(i+1)*10,m:i};p.items[g]={t:'Goal for '+NAMEN[i-6],b,st:'offen',ord:9000+i};
  for(let j=0;j<4;j++)p.items[g+'-'+j]={t:'Step '+(j+1)+' for '+NAMEN[i-6],p:g,st:'offen',ord:9000+i+j/10,h:2+(i*3+j*5)%9,e:D.add(D.HEUTE,8+(i*37+j*61)%300)}}
 if(n<6)for(const b of SECHS.slice(n))p.x['ar/'+b]={weg:1};if(n<6)for(const k in p.items)if(SECHS.indexOf(p.items[k].b)>=n)p.items[k].b=SECHS[SECHS.indexOf(p.items[k].b)%n];return p}
const auf=(o={})=>T.auf({w:1440,h:900,mv:false,ruhe:true,jetzt,ansicht:'ziele',plan:plan(),...o});
const lies=p=>p.evaluate(()=>({l:[...P.BEREICHE],n:P.BEREICHE.map(b=>P.AREA[b]),x:Object.fromEntries(Object.entries(Store.data.x).filter(([k])=>k.startsWith('ar/')||k==='o/ar'))}));
const zeilen=p=>p.locator('dialog[open] .bz-l .bz-n b').allTextContents();
const klick=async(p,s)=>{await p.click('dialog[open] '+s);await lauf(p)};
const blatt=async p=>{await p.click('[data-act="bz.auf"]');await lauf(p)};
const undo=async p=>{await p.evaluate(()=>P.doUndo());await lauf(p)};
const ziele=p=>p.evaluate(()=>P.kids('').map(g=>[g.id,g.b]).sort());

T.teile({
/* A plan from before: nothing is added to it, nothing in it changes, and the page looks at the six exactly as it did */
async alt(){const vor=plan(),t=await auf({plan:vor}),p=t.p;
 ok('the six areas in their order',gleich(await lies(p),{l:SECHS,n:['Career','Degrees','Visibility','Money','My projects','Life'],x:{}}),await lies(p));
 ok('the plan is the same after loading',await p.evaluate(v=>{const s=o=>JSON.stringify(o,Object.keys(o).sort());return Object.keys(v.items).every(k=>s(v.items[k])===s(Store.data.items[k]))&&s(v.x)===s(Object.fromEntries(Object.entries(Store.data.x)))},vor));
 const g=Object.keys(vor.items).find(k=>vor.items[k].b==='geld');await p.evaluate(g=>P.save([[g,{...P.it(g),t:'Renamed'}]],'Test'),g);const n=await p.evaluate(()=>JSON.parse(JSON.stringify(Store.data)));
 ok('saving a goal writes only the goal',Object.keys(n.x).every(k=>k in vor.x||!/^(ar\/|o\/ar)/.test(k))&&n.items[g].b==='geld'&&!Object.keys(n.x).some(k=>/^ar\/|^o\/ar$/.test(k)));
 ok('no property is set on the page for the six',await p.evaluate(()=>!document.documentElement.getAttribute('style')?.includes('--beruf')&&![...document.adoptedStyleSheets].some(s=>[...s.cssRules].some(r=>/--mu:var\(--mu\d+\);--mk/.test(r.cssText)&&/style\*=/.test(r.cssText)))));
 ok('sectors as before: three on each side',gleich(await p.evaluate(()=>[...document.querySelectorAll('.fieldgrid .sect')].map(s=>[...s.children].map(e=>e.dataset.sector+' '+e.textContent.replace(/\s+/g,' ').trim().slice(0,16)))),await p.evaluate(()=>[['beruf','studium','sicht'],['geld','projekt','leben']].map((l,s)=>l.map((b,i)=>b+' '+[...document.querySelectorAll('.sector')][s*3+i].textContent.replace(/\s+/g,' ').trim().slice(0,16))))));
 ok('headings in the plan stay without a sign',await p.locator('#view .area').count()===6&&await p.locator('#view .area .bz').count()===0);
 ok('the example plan has the six and no records',await p.evaluate(()=>{const e=Beispiel.plan(),x=e.x||{};return!Object.keys(x).some(k=>/^ar\/|^o\/ar$/.test(k))}))},

/* What core.js makes of the records: ids, names, order, limits, areas this device does not know */
async daten(){const t=await auf({plan:{items:{z1:{t:'From another device',b:'b-unknown1',st:'offen'},z2:{t:'Wrong',b:'url(x)',st:'offen'},z3:{t:'Life',b:'leben',st:'offen'}},x:{}}}),p=t.p;
 ok('an unknown area is kept',await p.evaluate(()=>P.it('z1').b)==='b-unknown1');ok('and shown under Life',await p.evaluate(()=>P.area(P.it('z1')))==='leben');ok('something that is no id is dropped',await p.evaluate(()=>P.it('z2').b)==='');
 /* Editing such a goal must not move it: the form offers its area too */
 await p.evaluate(()=>P.openEd('z1'));await lauf(p);await p.fill('#e-t','From another device, edited');await p.evaluate(()=>document.querySelector('#ed form').requestSubmit());await lauf(p);
 ok('editing the goal keeps its area',gleich(await p.evaluate(()=>[Store.data.items.z1.t,Store.data.items.z1.b]),['From another device, edited','b-unknown1']),await p.evaluate(()=>Store.data.items.z1));
 await p.evaluate(()=>P.save([['ar/b-unknown1',{t:'Arrived later',f:'c9',o:70}]],'Test'));ok('when its area arrives, the goal is there',await p.evaluate(()=>P.area(P.it('z1')))==='b-unknown1'&&(await lies(p)).l.length===7);
 const r=await p.evaluate(()=>{const n={};for(const[k,v]of Object.entries({leer:'',zeichen:'  <b>A</b>\u0000\u202e B  ',lang:'x'.repeat(200),emoji:'🜂'.repeat(40)}))n[k]=P.nameB(v);return n});
 ok('names: no markup, no control characters, at most 24 letters',!/[<>\u0000\u202e]/.test(r.zeichen)&&r.lang.length===24&&[...r.emoji].length===24&&r.leer==='',r);
 await p.evaluate(()=>P.save([['ar/b-evil01',{t:'"><img src=x onerror=alert(1)>',f:'red;background:url(x)',z:'__proto__:0',o:'x',m:99}],['ar/__proto__',{t:'No'}],['ar/kaputt',{t:'No'}]],'Test'));const e=await lies(p);
 ok('a record with nonsense becomes an area with a free color and a seal',e.l.includes('b-evil01')&&!e.l.includes('kaputt')&&!e.l.includes('__proto__')&&await p.evaluate(()=>/^c\d+$/.test(P.mod.bereiche.farben().get('b-evil01'))&&P.bereich('b-evil01').zeichen===''&&!document.querySelector('img[src=x]')),e);
 /* More than twelve can come together from two devices */
 await p.evaluate(()=>P.save(Array.from({length:8},(_,i)=>['ar/b-viele0'+i,{t:'More '+i,o:200+i}]),'Test'));const v=await p.evaluate(()=>[P.BEREICHE.length,P.zuviel.length]);ok('twelve at most, the others are kept apart',gleich(v,[12,4]),v);
 await blatt(p);ok('the sheet says which ones do not fit',/4 more areas do not fit: More 5, More 6, More 7, /.test(await p.textContent('dialog[open] .bi')),await p.textContent('dialog[open] .bi'));ok('and does not offer a thirteenth',await p.isDisabled('dialog[open] [data-act="bz.neu"]')&&/Twelve areas are the most/.test(await p.textContent('dialog[open] .bi')));
 await p.evaluate(()=>P.save(P.BEREICHE.map(b=>['ar/'+b,{weg:1}]),'Test'));ok('there is always one area',(await lies(p)).l.length>=1)},

/* The sheet with the mouse and with the keyboard */
async blatt(){const t=await auf(),p=t.p;await blatt(p);ok('the button above the goals opens the sheet with six rows',(await zeilen(p)).join()==='Career,Degrees,Visibility,Money,My projects,Life');
 ok('with the number of goals',/2 goals/.test(await p.textContent('dialog[open] .bz-l li')),await p.textContent('dialog[open] .bz-l li'));
 /* Add */
 const vor=await p.evaluate(()=>P.mod.bereiche.freierTon());await klick(p,'[data-act="bz.neu"]');await klick(p,'button[type=submit]');ok('without a name nothing is added',(await lies(p)).l.length===6);
 await p.fill('dialog[open] [name=t]','career');await klick(p,'button[type=submit]');ok('a name can exist only once',/already is an area/.test(await p.textContent('dialog[open] [data-fehler]')));
 await p.fill('dialog[open] [name=t]','Health');await klick(p,'button[type=submit]');let r=await lies(p);const id=r.l[6];ok('own area at the end',r.l.length===7&&/^b-[a-z0-9]+$/.test(id)&&r.n[6]==='Health',r);
 ok('it takes the free tone farthest from the others',r.x['ar/'+id].f===vor&&!['c1','c2','c3','c4','c5','c6'].includes(vor),[r.x,vor]);ok('its row is in the sheet',(await zeilen(p)).length===7);ok('its color is a property of the page',await p.evaluate(id=>getComputedStyle(document.documentElement).getPropertyValue('--'+id).trim()!=='',id));
 /* Rename, color */
 await klick(p,'[data-act="bz.ed"][data-w="beruf"]');await p.fill('dialog[open] [name=t]','Work');await p.check('dialog[open] [name=f][value=c13]',{force:true});await lauf(p);await klick(p,'button[type=submit]');r=await lies(p);
 ok('one of the six renamed and colored',r.n[0]==='Work'&&gleich(r.x['ar/beruf'],{t:'Work',f:'c13'}),r.x);ok('the new color applies everywhere',await p.evaluate(()=>{const s=getComputedStyle(document.documentElement);return s.getPropertyValue('--beruf').trim()===s.getPropertyValue('--fk-13').trim()&&Look.f.bereich[0].toLowerCase()===s.getPropertyValue('--fk-13').trim().toLowerCase()}));
 ok('the new name stands in filter, sector and plan',await p.evaluate(()=>[document.querySelector('#fa option[value=beruf]').textContent,document.querySelector('.sector[data-sector=beruf] strong').textContent,document.querySelector('#view .area').textContent].every(x=>x==='Work')));
 await klick(p,'[data-act="bz.ed"][data-w="beruf"]');await p.fill('dialog[open] [name=t]','Career');await p.check('dialog[open] [name=f][value=c1]',{force:true});await lauf(p);await klick(p,'button[type=submit]');ok('back to the original leaves no record',!(await lies(p)).x['ar/beruf'],(await lies(p)).x);
 /* Order with the keyboard: the button keeps the focus, at the edge the other one takes it */
 await p.focus(`dialog[open] [data-act="bz.hoch"][data-w="${id}"]`);for(let i=0;i<6;i++){await p.keyboard.press('Enter');await lauf(p)}r=await lies(p);ok('moved to the top with the keyboard',r.l[0]===id,r.l);
 ok('the focus stays with the area',await p.evaluate(id=>document.activeElement.dataset.w===id&&document.activeElement.dataset.act==='bz.runter',id),await p.evaluate(()=>document.activeElement.outerHTML.slice(0,120)));
 ok('order in battlefield, filter and plan',await p.evaluate(id=>[document.querySelector('.sector').dataset.sector,document.querySelectorAll('#fa option')[1].value].every(x=>x===id)&&Look.f.bereich.length===7,id));
 await p.keyboard.press('Escape');await lauf(p);ok('Escape closes the sheet',await p.locator('dialog[open]').count()===0);
 for(let i=0;i<9;i++)await undo(p);ok('every step can be undone',gleich((await lies(p)).x,{})&&gleich((await lies(p)).l,SECHS),await lies(p));
 /* The other ways to the sheet */
 const wo=[];for(const v of await p.evaluate(()=>[...P.views('plan'),...P.views('minmax')].filter(v=>P.VIEW[v].filter))){await p.evaluate(v=>{location.hash=v},v);await lauf(p,200);wo.push([v,await p.locator('#filter [data-act="bz.auf"]').isVisible()])}await p.evaluate(()=>{location.hash='ziele'});await lauf(p);ok('the button stands beside the filter in every view that has one',wo.length>3&&wo.every(x=>x[1]),wo);
 await p.evaluate(()=>P.schalte(['befehle'],true));const C=await p.evaluate(()=>P.CMD.map(c=>c.name).filter(n=>/area/i.test(n)));ok('commands in the palette',['Areas: add, rename, order','New area','Symbols for the areas'].every(n=>C.includes(n)),C);
 await p.click('#new');await lauf(p);await p.evaluate(()=>{if(!document.querySelector('#ed').open)P.openEd(null,'')});await lauf(p);await p.selectOption('#e-b','+');await lauf(p);await p.fill('dialog[open] .bz-f [name=t]','Travel');await klick(p,'.bz-f button[type=submit]');
 ok('“New area…” in the form of an entry chooses the new area',await p.evaluate(()=>P.AREA[document.querySelector('#e-b').value])==='Travel');await p.fill('#e-t','See the sea');await p.evaluate(()=>document.querySelector('#ed form').requestSubmit());await lauf(p);
 ok('and the goal belongs to it',await p.evaluate(()=>P.AREA[P.area(P.kids('').find(g=>g.t==='See the sea'))])==='Travel')},

/* Removing: goals, metrics and rules move, one undo brings everything back */
async umzug(){const v=plan(8);v.x['m/m1']={t:'Weight',b:'b-test006',ty:'n',so:0,per:'w',un:'kg',s:'2027-01-01'};const t=await auf({plan:v}),p=t.p,G0=await ziele(p),X0=(await lies(p)).x,n6=G0.filter(g=>g[1]==='b-test006').length;await blatt(p);
 await klick(p,'[data-act="bz.ed"][data-w="b-test006"]');await klick(p,'[data-act="bz.weg"]');ok('with goals it asks where they go',/1 goal belongs to this area/.test(await p.textContent('dialog[open]:last-of-type'))&&!(await p.locator('dialog[open] select[name=n] option').allTextContents()).includes('Health'));
 await p.selectOption('dialog[open] select[name=n]','geld');await p.click('dialog[open]:last-of-type button[type=submit]');await lauf(p,500);let r=await lies(p);
 ok('the area is gone, its goals are under Money',!r.l.includes('b-test006')&&!r.x['ar/b-test006']&&(await ziele(p)).filter(g=>g[1]==='geld').length===G0.filter(g=>g[1]==='geld').length+n6,r.l);ok('its metric moved along',await p.evaluate(()=>P.rec('m/m1').b)==='geld');
 await undo(p);ok('one undo brings area, goals and metric back',gleich(await ziele(p),G0)&&gleich((await lies(p)).x,X0)&&await p.evaluate(()=>P.rec('m/m1').b)==='b-test006',(await lies(p)).x);
 /* One of the six */
 await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());P.mod.bereiche.weg('leben')});await lauf(p);ok('for Life another area is suggested',await p.inputValue('dialog[open] select[name=n]')==='beruf');await p.click('dialog[open] button[type=submit]');await lauf(p,500);r=await lies(p);
 ok('one of the six can be removed',!r.l.includes('leben')&&gleich(r.x['ar/leben'],{weg:1}),r);ok('goals without an area are shown under the last one',await p.evaluate(()=>P.auffang()===P.BEREICHE[P.BEREICHE.length-1]));
 await blatt(p);ok('the sheet names it',/Removed: Life\. It comes back with “Reset”/.test(await p.textContent('dialog[open] .bi')));
 /* An area without goals only needs a yes */
 await p.evaluate(()=>P.save([['ar/b-leer01',{t:'Empty',o:900}]],'Test'));await lauf(p);await p.evaluate(()=>{P.mod.bereiche.weg('b-leer01')});await lauf(p);ok('without goals there is no question where to',await p.locator('dialog[open] select[name=n]').count()===0);await p.click('dialog[open]:last-of-type [data-act="ask.ok"]');await lauf(p,400);ok('and it is gone',!(await lies(p)).l.includes('b-leer01'));
 /* Reset */
 const vor=await ziele(p),xv=(await lies(p)).x;await klick(p,'[data-act="bz.reset"]');await p.selectOption('dialog[open] select[name=n]','sicht');await p.click('dialog[open]:last-of-type button[type=submit]');await lauf(p,500);r=await lies(p);
 ok('“Reset” leaves the six and no records',gleich(r.l,SECHS)&&gleich(r.x,{}),r);ok('goals of own areas went where I said',(await ziele(p)).every(([id,b])=>SECHS.includes(b))&&await p.evaluate(()=>P.area(P.it('z7')))==='sicht');await undo(p);ok('undo brings the own areas back',gleich(await ziele(p),vor)&&gleich((await lies(p)).x,xv));
 await p.evaluate(()=>{for(const b of P.BEREICHE.slice(1))P.save([['ar/'+b,P.ERSTE[b]?{weg:1}:null]],'Test')});await lauf(p);await p.evaluate(()=>P.mod.bereiche.form(P.BEREICHE[0]));await lauf(p);ok('the last area cannot be removed',await p.isDisabled('dialog[open] [data-act="bz.weg"]'))},

/* Sets of symbols */
async symbole(){const t=await auf({plan:plan(8)}),p=t.p;ok('without a set every sign is a seal',await p.evaluate(()=>P.BEREICHE.every(b=>P.bereich(b).zeichen===''&&P.bereich(b).satz==='')));await p.evaluate(SAETZE);await blatt(p);await klick(p,'[data-act="bz.saetze"]');
 ok('the first entry is “Computed seals” and chosen',await p.locator('dialog[open] .bz-zs b').first().textContent()==='Computed seals'&&await p.locator('dialog[open] .bz-zs input').first().isChecked());
 ok('groups in their order',gleich(await p.locator('dialog[open] .bz-sl h3').allTextContents(),await p.evaluate(()=>Object.keys(Symbole.GRUPPEN).filter(g=>Symbole.SETS.some(s=>s.gruppe===g)).map(g=>Symbole.GRUPPEN[g]))));
 const x0=(await lies(p)).x,bild=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open] .bz-vor li path')].map(e=>e.getAttribute('d')));const a=await bild();
 await p.evaluate(()=>document.querySelector('dialog[open] .bz-zs input[value="test-a"]').scrollIntoView({block:'center'}));await lauf(p);ok('twelve symbols are drawn when the row is in view',await p.locator('dialog[open] [data-satz="test-a"] svg').count()===12);
 await p.check('dialog[open] input[value="test-a"]');await lauf(p);const b=await bild();ok('choosing shows the set on my eight areas at once',b.length===8&&b.every((d,i)=>d!==a[i])&&new Set(b).size===8);ok('and saves nothing yet',gleich((await lies(p)).x,x0));
 const dran=()=>p.evaluate(()=>{const l=[...document.querySelectorAll('dialog[open] .bz-zs input')];return l.findIndex(e=>e.checked)}),i0=await dran();await p.keyboard.press('ArrowDown');await lauf(p);ok('arrow keys walk through the sets',await dran()===i0+1&&!gleich(await bild(),b));await p.keyboard.press('ArrowUp');await lauf(p);
 await klick(p,'[data-act="bz.nutze"]');const z=await p.evaluate(()=>P.BEREICHE.map(b=>[...P.mod.bereiche.zeichen()].find(([k])=>k===b)[1]));ok('the six take the lines 0 to 5, own ones the next',gleich(z,Array.from({length:8},(_,i)=>'test-a:'+i)),z);
 const r=(await lies(p)).x;ok('stored: the set, and for own areas their symbol',gleich(r['o/ar'],{set:'test-a'})&&!r['ar/beruf']&&r['ar/b-test006'].z==='test-a:6',r);
 ok('P.bereich gives the strokes',await p.evaluate(()=>{const b=P.bereich('geld');return b.i===3&&b.name==='Money'&&b.satz==='test-a'&&b.zeichen===Symbole.von('test-a:3').d&&b.farbe==='var(--geld)'&&P.bereich('nix')===null}));
 ok('the sign stands beside the eye, in the plan and in the picker',await p.evaluate(()=>{const d=b=>{const e=document.createElement('div');P.set(e,P.bzeichen(b,40));return e.querySelector('path').getAttribute('d')};return P.BEREICHE.every(b=>document.querySelector(`.sector[data-sector="${b}"] svg path`).getAttribute('d')===d(b))&&[...document.querySelectorAll('#view .area .bz path')].length===8}));
 /* Another symbol of the same set for one area, then one from another set */
 await klick(p,'[data-act="bz.ed"][data-w="geld"]');ok('only symbols of the chosen set are offered',await p.locator('dialog[open] .bz-gi button').count()===await p.evaluate(()=>Symbole.set('test-a').z.length));ok('taken ones say by whom',/used by Career/.test(await p.getAttribute('dialog[open] .bz-gi button','aria-label')));
 await klick(p,'[data-act="bz.z"][data-w="test-a:9"]');await klick(p,'button[type=submit]');ok('one area with another symbol of the set',(await lies(p)).x['ar/geld'].z==='test-a:9'&&await p.evaluate(()=>P.bereich('geld').zeichen===Symbole.von('test-a:9').d));
 await klick(p,'[data-act="bz.ed"][data-w="sicht"]');await klick(p,'[data-act="bz.alle"]');await p.fill('dialog[open]:last-of-type [type=search]','sign 7 china');await lauf(p,500);await klick(p,'[data-w="test-b:7"]');await klick(p,'.bz-f button[type=submit]');ok('“Any symbol…” mixes on request',(await lies(p)).x['ar/sicht'].z==='test-b:7'&&/some from other sets/.test(await p.textContent('dialog[open] .bz-satz')));
 /* A new area takes the next free symbol */
 await p.evaluate(()=>P.mod.bereiche.form());await lauf(p);await p.fill('dialog[open] .bz-f [name=t]','Music');await klick(p,'.bz-f button[type=submit]');const m=await p.evaluate(()=>{const b=P.BEREICHE[P.BEREICHE.length-1];return P.rec('ar/'+b).z});ok('a new area gets the next free symbol',m==='test-a:8',m);
 /* Search */
 await klick(p,'[data-act="bz.saetze"]');await p.fill('dialog[open]:last-of-type [type=search]','meaning 3 euröpa');await lauf(p,500);ok('search in names and meanings, accents do not matter',gleich(await p.locator('dialog[open] .bz-zs b').allTextContents(),['Try europa']));await p.fill('dialog[open]:last-of-type [type=search]','zzz');await lauf(p,500);ok('nothing found is said',/No set matches/.test(await p.textContent('dialog[open] .bz-sl')));
 await p.fill('dialog[open]:last-of-type [type=search]','');await lauf(p,500);await p.check('dialog[open] .bz-zs input[value=""]');await lauf(p);await klick(p,'[data-act="bz.nutze"]');const e=await lies(p);ok('back to the seals clears every symbol',!e.x['o/ar']&&!e.x['ar/geld']&&!e.x['ar/sicht']&&!Object.values(e.x).some(r=>r.z),e.x);
 /* A plan that names a set this version does not have */
 await p.evaluate(()=>P.save([['o/ar',{set:'later-set'}]],'Test'));await lauf(p);ok('an unknown set shows the seals and stays stored',await p.evaluate(()=>P.bereich('beruf').zeichen===''&&P.rec('o/ar').set==='later-set'))},

/* Many sets open fast: rows are drawn only in view */
async wahl(){const t=await auf(),p=t.p;await p.evaluate(()=>{const L=Zeichen.LISTE,G=Object.keys(Symbole.GRUPPEN);for(let i=0;i<50;i++)Symbole.dazu({id:'viel-'+i,name:'Set '+i,gruppe:G[i%G.length],text:'Many.',quelle:'js/signs.js',art:'drawn',z:Array.from({length:14},(_,j)=>`S${j}|m|${L[(i*7+j)%L.length].d}`).join('\n')})});
 const ms=await p.evaluate(()=>{const a=performance.now();P.mod.bereiche.browser(false);return performance.now()-a});await lauf(p,400);const n=await p.evaluate(()=>[document.querySelectorAll('dialog[open] .bz-zs').length,[...document.querySelectorAll('dialog[open] [data-satz]')].filter(e=>e.firstElementChild).length]);
 ok('all sets are listed, only those near the view are drawn',n[0]>50&&n[1]>2&&n[1]<20,n);ok('the sheet opens fast',ms<600,ms);for(let i=0;i<4;i++){await p.evaluate(()=>{const b=document.querySelector('dialog[open] .bi');b.scrollTop=b.scrollHeight});await lauf(p,100)}ok('the last row is drawn when it is reached',await p.evaluate(()=>[...document.querySelectorAll('dialog[open] [data-satz]')].pop().children.length===12))},

/* Two devices */
async sync(){const gh=new GitHub(),A={w:1200,h:800,ansicht:'ziele',mv:false,ruhe:true,warte:350,netz:gh.netz,stumm:true,lager:{'kairos2-zugang':ZU}},a=await T.auf({...A,plan:plan(7,40)}),s=t=>t.p.evaluate(async()=>{await Store.sync();return Store.mode});await s(a);const b=await T.auf({...A,plan:'leer'});await s(b);
 ok('the second device gets the own area',gleich((await lies(a.p)).l,(await lies(b.p)).l)&&(await lies(b.p)).n[6]==='Health',await lies(b.p));ok('and shows it',await b.p.locator('.sector[data-sector="b-test006"]').count()===1);
 await a.p.evaluate(()=>P.save([['ar/b-test006',{...P.rec('ar/b-test006'),t:'Body'}]],'Test'));await b.p.evaluate(()=>P.save([['ar/b-test006',{...P.rec('ar/b-test006'),f:'c14'}]],'Test'));await s(a);await s(b);await s(a);const x=await lies(a.p),y=await lies(b.p);
 ok('name from one device, color from the other: both stay',x.x['ar/b-test006'].t==='Body'&&x.x['ar/b-test006'].f==='c14'&&gleich(x.x['ar/b-test006'],y.x['ar/b-test006']),[x.x,y.x]);
 /* Removed here, a new goal in it there */
 await a.p.evaluate(()=>P.save([...P.kids('').filter(g=>g.b==='b-test006').map(g=>[g.id,{...g,b:'geld'}]),['ar/b-test006',null]],'Test'));await b.p.evaluate(()=>P.save([['neu-1',{t:'New there',b:'b-test006',st:'offen'}]],'Test'));await s(a);await s(b);await s(a);
 const g=await a.p.evaluate(()=>[Store.data.items['neu-1']?.b,P.area(P.it('neu-1')),P.BEREICHE.length]);ok('a goal whose area was removed elsewhere keeps it and is shown under Life',gleich(g,['b-test006','leben',6]),g);
 await b.p.evaluate(()=>P.save([['neu-1',{...P.it('neu-1'),t:'New there, edited'}]],'Test'));await s(b);await s(a);ok('also after editing it',await a.p.evaluate(()=>Store.data.items['neu-1'].b)==='b-test006');
 /* Both add until there are more than twelve */
 for(const[t,k]of[[a,'a'],[b,'c']])await t.p.evaluate(k=>P.save([1,2,3,4].map(i=>[`ar/b-${k}00000${i}`,{t:k+i,o:100+i}]),'Test'),k);await s(a);await s(b);await s(a);const[u,v]=[await lies(a.p),await lies(b.p)];ok('both devices show the same twelve',u.l.length===12&&gleich(u.l,v.l),[u.l,v.l]);
 ok('and the same colors and patterns',gleich(...await Promise.all([a,b].map(t=>t.p.evaluate(()=>[[...P.mod.bereiche.farben()],[...P.mod.bereiche.muster()]])))))},

/* Typing, searching, the text for the AI, files */
async text(){const v=plan(8);v.x['ar/b-test007'].t='Émile & Söhne';const t=await auf({plan:v}),p=t.p;await p.evaluate(()=>P.schalte(Object.keys(P.FN),true));await lauf(p);const f=q=>p.evaluate(q=>{const B=P.mod.bedienung,r=B.qBaum(q);return{n:P.items().filter(x=>B.qPasst(r.b,x)).length,t:r.b?.t,f:r.fremd.length}},q),n7=await p.evaluate(()=>P.items().filter(x=>P.area(x)==='b-test006').length);
 for(const q of['area:health','area:heal','bereich:health'])ok(q+' finds the own area',gleich(await f(q),{n:n7,t:'Area Health',f:0}),[await f(q),n7]);ok('names with accents and signs',(await f('area:emile')).n===5,await f('area:emile'));ok('the six are found as before',(await f('area:money')).n===(await f('bereich:geld')).n&&(await f('area:money')).n>0);
 await p.selectOption('#fa','b-test006');await lauf(p);ok('the filter shows only its goal',gleich(await p.locator('#view .area').allTextContents(),['Health']));await p.evaluate(()=>P.save([['z6',{...P.it('z6'),b:'geld'}],['ar/b-test006',null]],'Test'));await lauf(p);ok('a filter on a removed area is dropped',await p.evaluate(()=>P.S.a===''&&document.querySelector('#fa').value===''));await undo(p);
 const ki=await p.evaluate(()=>{const v=KiPlan.vorschlag({titel:'x',grund:'x',neu:[{nr:'N1',unter:'',bereich:'health',titel:'Sleep well',start:'',ende:'',stunden:'',nach:'',notiz:'',grund:'x'},{nr:'N2',unter:'',bereich:'nowhere',titel:'Lost',start:'',ende:'',stunden:'',nach:'',notiz:'',grund:'x'}]}),s=KiPlan.system(),t=typeof s==='string'?s:JSON.stringify(s);return{t,l:t.length,z:v.zeilen.map(z=>[z.gueltig,z.bereich,z.op?.[1]?.b??z.op?.felder?.b??'',z.warnung])}});
 ok('the AI hears of own areas by name, not by id',/eight areas/.test(ki.t)&&/health/.test(ki.t)&&!/b-test00/.test(ki.t),ki.t.slice(0,600));ok('the forms for the AI hold no area names, they are visible in the list of processes',await p.evaluate(()=>!/health|b-test/i.test(JSON.stringify(KiPlan.formAendern()))));ok('and can put a goal into one',ki.z[0]?.[1]==='b-test006',ki.z);ok('an area that does not exist becomes Life, with a hint',ki.z[1]?.[1]==='leben'&&/does not exist/.test(ki.z[1][3]),ki.z);
 const c=await p.evaluate(()=>P.mod.bereiche&&[...document.querySelectorAll('#fa option')].map(o=>o.textContent));ok('names with signs appear as text',c.includes('Émile & Söhne'),c)},

/* One to twelve rows on the battlefield, sectors beside the eye, medallions, table, lenses */
async feld(){await felder([1,2,5,6])},
async feld2(){await felder([7,9,12])},

/* Every view with one, seven and twelve areas */
async breit(){await ueberall(1440,900)},
async handy(){await ueberall(360,740)},
/* The Mission Board draws every frame by itself, so it has a part of its own */
async brett(){for(const[w,h]of[[1440,900],[360,740]])for(const n of[1,12]){const t=await auf({w,h,touch:w<1000,plan:plan(n),ansicht:'missionen'});await lauf(t.p,1500);ok(`${n} at ${w}, Mission Board: no message`,!t.log.length,t.log.splice(0).slice(0,3));await t.c.close()}},

/* All looks with twelve areas: colors, patterns and names in all of them, changed while the page is open */
async looks(){const t=await auf({plan:plan(12),ansicht:'schlachtfeld'}),p=t.p;for(const l of['stadt','nacht','ultra','arkan']){await p.click('#lk');await lauf(p,600);const r=await p.evaluate(()=>({l:Look.ultra?'ultra':document.documentElement.dataset.look,f:Look.f.bereich.map(c=>c.toLowerCase()),t:P.BEREICHE.map((b,i)=>getComputedStyle(document.documentElement).getPropertyValue('--fk-'+(i+1)).trim().toLowerCase())}));
  ok(l+': the twelve tones of this look',r.l===l&&gleich(r.f,r.t)&&new Set(r.f).size===12,r);for(const v of['ziele','uebersicht','schlachtfeld']){await p.evaluate(v=>{location.hash=v},v);await lauf(p,500)}ok(l+': no message',!t.log.length,t.log.splice(0).slice(0,3))}
 const m=await p.evaluate(()=>Array.from({length:12},(_,i)=>getComputedStyle(document.documentElement).getPropertyValue('--mu'+i)).filter(Boolean));ok('twelve patterns, all different',m.length===12&&new Set(m).size===12,m.map(x=>x.length))},

/* Palettes: readable, apart from each other and from the red that is reserved for danger; the first six are the colors the six always had */
async farben(){for(const l of['arkan','nacht','stadt']){const t=await auf({look:l,plan:plan(6,20)}),r=await t.p.evaluate(()=>{const k=document.createElement('canvas');k.width=k.height=1;const g=k.getContext('2d',{willReadFrequently:true}),s=getComputedStyle(document.documentElement),e=document.createElement('i');document.body.append(e);
   const rgb=v=>{e.style.color='';e.style.color=v;g.clearRect(0,0,1,1);g.fillStyle=getComputedStyle(e).color;g.fillRect(0,0,1,1);return[...g.getImageData(0,0,1,1).data].slice(0,3)},lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,h=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]),K=(a,b)=>{const[x,y]=[h(a),h(b)].sort((a,b)=>b-a);return(x+.05)/(y+.05)};
   const lab=c=>{const[R,G,B]=c.map(lin),l=Math.cbrt(.4122214708*R+.5363325363*G+.0514459929*B),m=Math.cbrt(.2119034982*R+.6806995451*G+.1073969566*B),q=Math.cbrt(.0883024619*R+.2817188376*G+.6299787005*B);return[.2104542553*l+.793617785*m-.0040720468*q,1.9779984951*l-2.428592205*m+.4505937099*q,.0259040371*l+.7827717662*m-.808675766*q]},d=(a,b)=>Math.hypot(...lab(a).map((v,i)=>v-lab(b)[i]));
   const F=Array.from({length:16},(_,i)=>rgb(`var(--fk-${i+1})`)),M=Array.from({length:16},(_,i)=>rgb(`var(--fkm-${i+1})`)),bg=[rgb('var(--bg)'),rgb('var(--ground)')],rot=rgb('var(--warn)');
   return{k:Math.min(...F.flatMap(f=>bg.map(b=>K(f,b)))),m:Math.min(...M.flatMap(f=>bg.map(b=>K(f,b)))),d:Math.min(...F.flatMap((a,i)=>F.slice(i+1).map(b=>d(a,b)))),rot:Math.min(...F.slice(6).map(f=>d(f,rot))),gleich:['beruf','studium','sicht','geld','projekt','leben'].every((b,i)=>String(rgb(`var(--${b})`))===String(F[i])),gleichM:['beruf','studium','sicht','geld','projekt','leben'].map((b,i)=>[rgb(`var(--m-${b})`),M[i]]).filter(([a,b])=>String(a)!==String(b))}});
  ok(l+': every tone at least 4.5 to 1',r.k>=4.5,r);ok(l+': surfaces at least 3 to 1',r.m>=3,r);ok(l+': no two tones alike',r.d>.055,r.d);ok(l+': the ten new ones keep away from red',r.rot>.1,r.rot);ok(l+': the first six are the colors of the six',r.gleich&&!r.gleichM.length,r);await t.c.close()}}
});

async function ueberall(w,h){for(const n of[1,7,12]){const t=await auf({w,h,touch:w<1000,plan:plan(n)}),p=t.p;await p.evaluate(()=>P.schalte(Object.keys(P.FN),true));await lauf(p);await p.evaluate(SAETZE);if(n>1)await p.evaluate(()=>P.save([['o/ar',{set:'test-a'}]],'Test'));await lauf(p);t.log.splice(0);
  for(const v of await p.evaluate(()=>Object.keys(P.VIEW).filter(v=>v!=='missionen'))){await p.evaluate(v=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());location.hash=v},v);await lauf(p,400);const u=await t.ueber();ok(`${n} at ${w}, ${v}: no overflow`,u<=0,u);ok(`${n} at ${w}, ${v}: no message`,!t.log.length,t.log.splice(0).slice(0,3))}
  /* The sheets themselves */
  for(const[k,f]of[['all areas',()=>P.mod.bereiche.auf()],['one area',()=>P.mod.bereiche.form('beruf')],['symbols',()=>P.mod.bereiche.browser(false)]]){await p.evaluate(f);await lauf(p,400);const r=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop(),b=d.querySelector('.bi')||d;return{u:b.scrollWidth-b.clientWidth,r:d.getBoundingClientRect().right-innerWidth,klein:innerWidth>760?[]:[...d.querySelectorAll('button,input[type=radio]')].filter(e=>e.offsetParent&&(e.closest('label')||e).getBoundingClientRect().height<39.5).map(e=>e.outerHTML.slice(0,80))}});
   ok(`${n} at ${w}, sheet ${k}: nothing sticks out`,r.u<=0&&r.r<=0,r);ok(`${n} at ${w}, sheet ${k}: big enough for a finger`,!r.klein.length,r.klein);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await lauf(p)}
  await t.c.close()}}

async function felder(l){for(const n of l){const t=await auf({plan:plan(n),ansicht:'schlachtfeld'}),p=t.p,N=n+(n===1?' area: ':' areas: ');const r=await p.evaluate(()=>{const q=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom}},S=[...document.querySelectorAll('.sector')].filter(e=>e.offsetParent),T=q(document.querySelector('#theatre')),g=S.map(q),I=Karte.innen;
   return{n:S.length,raus:g.filter(a=>a.t<T.t-1||a.b>T.b+1||a.l<T.l-1||a.r>T.r+1).length,ueber:g.flatMap((a,i)=>g.slice(i+1).filter(b=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1)).length,innen:S.filter(e=>{const a=q(e);return[...e.children].some(c=>{const b=q(c);return b.b>b.t&&b.r>b.l&&getComputedStyle(c).overflow!=='hidden'&&(b.b>a.b+3||b.t<a.t-3||b.r>a.r+3)})}).map(e=>e.dataset.sector),hoehe:g.map(a=>Math.round(a.b-a.t)),
    zeilen:[...document.querySelectorAll('[data-axis]')].filter(e=>/^r\d+$/.test(e.dataset.axis)).length,knopf:document.querySelectorAll('#teams button').length,felder:I.zellen.length,farbe:Look.f.bereich.length,feind:Math.round(Math.max(0,...Karte.feinde.bestand.flatMap(z=>z.E.map(e=>Math.hypot(e.x-z.o.p[0],e.y-z.o.p[1])))))}});
  ok(N+'one sector each',r.n===n,r);ok(N+'none cut off, none on another',!r.raus&&!r.ueber,r);ok(N+'nothing sticks out of a sector',!r.innen.length,r.innen);ok(N+'as many rows in the table and on the field',r.zeilen===n&&r.knopf===n&&r.felder===n&&r.farbe===n,r);ok(N+'no sideways overflow',await t.ueber()<=0);ok(N+'enemies stand at their own peak',r.feind>0&&r.feind<170,r.feind);
  /* Choosing a row on both sides of the eye */
  for(const i of[0,n-1]){await p.locator('.sector').nth(i).click();await lauf(p);ok(N+'row '+(i+1)+' can be chosen',await p.locator('.sector').nth(i).getAttribute('aria-pressed')==='true');/* The report of the row may lie on the sector now, so it is closed with the keyboard */await p.locator('.sector').nth(i).focus();await p.keyboard.press('Enter');await lauf(p);ok(N+'and closed again with the keyboard',await p.locator('.sector').nth(i).getAttribute('aria-pressed')==='false')}
  if([1,7,12].includes(n))for(const l of await p.evaluate(()=>[...document.querySelectorAll('[data-linse]')].map(e=>e.dataset.linse).filter((v,i,a)=>a.indexOf(v)===i))){await p.evaluate(id=>Linsen.auf(id,document.querySelector(`[data-linse="${id}"]`)),l);await lauf(p,1600);ok(N+'lens '+l+' without a message',!t.log.length,t.log.splice(0).slice(0,3));await p.keyboard.press('Escape');await lauf(p,900)}
  await t.c.close()}}
