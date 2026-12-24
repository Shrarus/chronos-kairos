/* Years follow the current day and the plan: selection, views, limits for the AI. Also the starting value of ten hours. */
const T=require('./lib'),{ok}=T;
const ziel=(s,e,mehr={})=>({items:{g1:{t:'Garden shed',b:'projekt',st:'offen',ord:10,s,e},s1:{t:'Pour the foundation',p:'g1',st:'offen',ord:20,e,h:3,c:20},...mehr},x:{}});
const FAELLE={
 'empty, today 2026':{heute:'2026-12-24',plan:null,jahre:'2026 2027 2028 2029 2030',von:'2026-12-01'},
 'empty, today 2027':{heute:'2027-06-15',plan:null,jahre:'2027 2028 2029 2030 2031',von:'2027-06-01'},
 'empty, today 2031':{heute:'2031-01-01',plan:null,jahre:'2031 2032 2033 2034 2035',von:'2031-01-01'},
 'old plan':{heute:'2026-12-24',jahre:'2022 2023 2024 2025 2026 2027 2028 2029 2030',von:'2022-03-01',
  plan:ziel('2022-03-05','2023-06-30',{s2:{t:'Finished',p:'g1',st:'fertig',d:'2022-05-02',e:'2022-05-01',h:2,ord:30}})},
 'long plan':{heute:'2027-06-15',plan:ziel('2027-02-10','2038-10-01'),jahre:'2027 2028 2029 2030 2031 2032 2033 2034 2035 2036 2037 2038',von:'2027-02-01'},
 'typos':{heute:'2027-06-15',jahre:'2027 2028 2029 2030 2031',von:'2027-03-01',
  plan:ziel('2027-03-05','2028-06-30',{s2:{t:'Mistyped',p:'g1',st:'offen',e:'2087-05-01',h:2,c:30,ord:30},s3:{t:'Also mistyped',p:'g1',st:'offen',e:'1027-05-01',h:2,ord:40}})}};
const auf=(f,o={})=>T.auf({plan:f.plan||'leer',jetzt:f.heute+'T10:00:00',ansicht:'heute',ui:{start:{weg:1,neu:1,hin:1}},...o});
T.run(async()=>{
 for(const[n,f]of Object.entries(FAELLE)){
  const t=await auf(f,n==='long plan'?{w:390,h:844,touch:true}:{}),p=t.p,ende=f.jahre.slice(-4)+'-12-31';
  const z=await p.evaluate(()=>({j:P.YRS.join(' '),s:P.spanne(),w:[...document.querySelectorAll('#fy option')].map(o=>o.textContent).join(' '),e:P.spanne('2028')}));
  ok(n+': years',z.j===f.jahre,z.j);ok(n+': span',z.s.join()===[f.von,ende].join(),z.s);ok(n+': selection',z.w==='All years '+f.jahre,z.w);ok(n+': one year',z.e.join()==='2028-01-01,2028-12-31',z.e);
  const ki=await p.evaluate(e=>[P.addD(e,1),e].map(d=>KiPlan.vorschlag({neu:[{nr:'N1',unter:'',bereich:'leben',titel:'Swimming',ende:d,grund:'weil'}]}).zeilen[0].gueltig),ende);
  ok(n+': the AI stays within these years',!ki[0]&&ki[1],ki);
  for(const v of['zeitplan','monate','quartale','kalender','kosten','auslastung','sollist']){await p.evaluate(v=>{P.schalte(Object.keys(P.FN),true);location.hash=v},v);await p.clock.runFor(300);
   ok(`${n}: ${v} without overflow`,await t.ueber()<=0&&await p.evaluate(v=>P.S.v===v,v))}
  await t.c.close()}
 /* ---------- Both typos stay in the plan but stretch nothing ---------- */
 let t=await auf(FAELLE.typos),p=t.p;ok('the mistyped step is still there',await p.evaluate(()=>P.it('s2').e==='2087-05-01'&&P.it('s3').e==='1027-05-01'));
 await p.evaluate(()=>location.hash='quartale');await p.clock.runFor(300);ok('quarters end with the plan',await p.evaluate(()=>document.querySelectorAll('#view th[scope=col]').length)<=22);
 /* ---------- The selected year disappears with its last entry ---------- */
 await p.evaluate(()=>{P.patch('s1',{e:'2034-05-01'},'Deadline changed');P.S.y='2034';P.later()});await p.clock.runFor(200);ok('the new year can be selected',await p.evaluate(()=>document.querySelector('#fy').value)==='2034');
 await p.evaluate(()=>{P.patch('s1',{e:'2028-05-01'},'Deadline changed')});await p.clock.runFor(200);ok('all years again afterwards',await p.evaluate(()=>P.S.y+'|'+document.querySelector('#fy').value+'|'+P.YRS.length)==='||5');await t.c.close();
 /* ---------- Left open over New Year's Eve ---------- */
 t=await auf({heute:'2026-12-31',plan:null},{jetzt:'2026-12-31T23:58:00'});p=t.p;await p.clock.fastForward(180000);await p.evaluate(()=>P.later());await p.clock.runFor(200);
 ok('the new year begins after midnight',await p.evaluate(()=>P.YRS.join(' ')+[...document.querySelectorAll('#fy option')].length)==='2027 2028 2029 2030 20316',await p.evaluate(()=>P.YRS.join(' ')));await t.c.close();
 /* ---------- Ten hours as the starting value ---------- */
 t=await auf(FAELLE['empty, today 2027']);p=t.p;ok('empty plan: ten hours',await p.evaluate(()=>P.cap)===10);
 await p.evaluate(()=>{P.schalte(Object.keys(P.FN),true);location.hash='messen'});await p.clock.runFor(300);
 const std=()=>p.evaluate(()=>/Hours this week/.test(document.body.innerText));ok('no hour target without entries',!await std());
 await p.evaluate(()=>{P.save([P.neu({t:'Swimming',b:'leben'})],'Created')});await p.clock.runFor(300);ok('it is there with the first entry',await std());await t.c.close();
 t=await auf({heute:'2027-06-15',plan:{cap:13,...ziel('2027-02-10','2027-10-01')}});ok('a plan keeps its value',await t.p.evaluate(()=>P.cap)===13);await t.c.close();
});
