/* Jahre folgen dem heutigen Tag und dem Plan: Auswahl, Ansichten, Grenzen für die KI. Dazu der Ausgangswert von zehn Stunden. */
const T=require('./lib'),{ok}=T;
const ziel=(s,e,mehr={})=>({items:{g1:{t:'Gartenhaus',b:'projekt',st:'offen',ord:10,s,e},s1:{t:'Fundament gießen',p:'g1',st:'offen',ord:20,e,h:3,c:20},...mehr},x:{}});
const FAELLE={
 'leer, heute 2026':{heute:'2026-12-24',plan:null,jahre:'2026 2027 2028 2029 2030',von:'2026-12-01'},
 'leer, heute 2027':{heute:'2027-06-15',plan:null,jahre:'2027 2028 2029 2030 2031',von:'2027-06-01'},
 'leer, heute 2031':{heute:'2031-01-01',plan:null,jahre:'2031 2032 2033 2034 2035',von:'2031-01-01'},
 'alter Plan':{heute:'2026-12-24',jahre:'2022 2023 2024 2025 2026 2027 2028 2029 2030',von:'2022-03-01',
  plan:ziel('2022-03-05','2023-06-30',{s2:{t:'Fertig',p:'g1',st:'fertig',d:'2022-05-02',e:'2022-05-01',h:2,ord:30}})},
 'langer Plan':{heute:'2027-06-15',plan:ziel('2027-02-10','2038-10-01'),jahre:'2027 2028 2029 2030 2031 2032 2033 2034 2035 2036 2037 2038',von:'2027-02-01'},
 'Tippfehler':{heute:'2027-06-15',jahre:'2027 2028 2029 2030 2031',von:'2027-03-01',
  plan:ziel('2027-03-05','2028-06-30',{s2:{t:'Vertippt',p:'g1',st:'offen',e:'2087-05-01',h:2,c:30,ord:30},s3:{t:'Auch vertippt',p:'g1',st:'offen',e:'1027-05-01',h:2,ord:40}})}};
const auf=(f,o={})=>T.auf({plan:f.plan||'leer',jetzt:f.heute+'T10:00:00',ansicht:'heute',ui:{start:{weg:1,neu:1,hin:1}},...o});
T.run(async()=>{
 for(const[n,f]of Object.entries(FAELLE)){
  const t=await auf(f,n==='langer Plan'?{w:390,h:844,touch:true}:{}),p=t.p,ende=f.jahre.slice(-4)+'-12-31';
  const z=await p.evaluate(()=>({j:P.YRS.join(' '),s:P.spanne(),w:[...document.querySelectorAll('#fy option')].map(o=>o.textContent).join(' '),e:P.spanne('2028')}));
  ok(n+': Jahre',z.j===f.jahre,z.j);ok(n+': Spanne',z.s.join()===[f.von,ende].join(),z.s);ok(n+': Auswahl',z.w==='Alle Jahre '+f.jahre,z.w);ok(n+': ein Jahr',z.e.join()==='2028-01-01,2028-12-31',z.e);
  const ki=await p.evaluate(e=>[P.addD(e,1),e].map(d=>KiPlan.vorschlag({neu:[{nr:'N1',unter:'',bereich:'leben',titel:'Schwimmen',ende:d,grund:'weil'}]}).zeilen[0].gueltig),ende);
  ok(n+': die KI bleibt in diesen Jahren',!ki[0]&&ki[1],ki);
  for(const v of['zeitplan','monate','quartale','kalender','kosten','auslastung','sollist']){await p.evaluate(v=>{P.schalte(Object.keys(P.FN),true);location.hash=v},v);await p.clock.runFor(300);
   ok(`${n}: ${v} ohne Überlauf`,await t.ueber()<=0&&await p.evaluate(v=>P.S.v===v,v))}
  await t.c.close()}
 /* ---------- Beide Tippfehler bleiben im Plan, dehnen aber nichts ---------- */
 let t=await auf(FAELLE.Tippfehler),p=t.p;ok('der vertippte Schritt ist noch da',await p.evaluate(()=>P.it('s2').e==='2087-05-01'&&P.it('s3').e==='1027-05-01'));
 await p.evaluate(()=>location.hash='quartale');await p.clock.runFor(300);ok('Quartale enden mit dem Plan',await p.evaluate(()=>document.querySelectorAll('#view th[scope=col]').length)<=22);
 /* ---------- Das gewählte Jahr verschwindet mit seinem letzten Eintrag ---------- */
 await p.evaluate(()=>{P.patch('s1',{e:'2034-05-01'},'Frist geändert');P.S.y='2034';P.later()});await p.clock.runFor(200);ok('neues Jahr steht zur Wahl',await p.evaluate(()=>document.querySelector('#fy').value)==='2034');
 await p.evaluate(()=>{P.patch('s1',{e:'2028-05-01'},'Frist geändert')});await p.clock.runFor(200);ok('danach wieder alle Jahre',await p.evaluate(()=>P.S.y+'|'+document.querySelector('#fy').value+'|'+P.YRS.length)==='||5');await t.c.close();
 /* ---------- Über Silvester offen gelassen ---------- */
 t=await auf({heute:'2026-12-31',plan:null},{jetzt:'2026-12-31T23:58:00'});p=t.p;await p.clock.fastForward(180000);await p.evaluate(()=>P.later());await p.clock.runFor(200);
 ok('nach Mitternacht beginnt das neue Jahr',await p.evaluate(()=>P.YRS.join(' ')+[...document.querySelectorAll('#fy option')].length)==='2027 2028 2029 2030 20316',await p.evaluate(()=>P.YRS.join(' ')));await t.c.close();
 /* ---------- Zehn Stunden als Ausgangswert ---------- */
 t=await auf(FAELLE['leer, heute 2027']);p=t.p;ok('leerer Plan: zehn Stunden',await p.evaluate(()=>P.cap)===10);
 await p.evaluate(()=>{P.schalte(Object.keys(P.FN),true);location.hash='messen'});await p.clock.runFor(300);
 const std=()=>p.evaluate(()=>/Stunden der Woche/.test(document.body.innerText));ok('ohne Einträge kein Stundenziel',!await std());
 await p.evaluate(()=>{P.save([P.neu({t:'Schwimmen',b:'leben'})],'Angelegt')});await p.clock.runFor(300);ok('mit dem ersten Eintrag ist es da',await std());await t.c.close();
 t=await auf({heute:'2027-06-15',plan:{cap:13,...ziel('2027-02-10','2027-10-01')}});ok('ein Plan behält seinen Wert',await t.p.evaluate(()=>P.cap)===13);await t.c.close();
});
