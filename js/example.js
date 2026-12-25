'use strict';
/* Example: an invented plan over a good two years, to look at on the first start. It has nothing to do with a real person.
   All days count from today, so it always looks current. Beispiel.plan(heute) → {items,x,cap} as in storage.
   It is only shown through Store.probe, so it is never saved and never synced (see start.js). */
const Beispiel=(()=>{
/* Goal: [short id, title, area, why, stages]. Stage: [title, steps].
   Step: [title, deadline in days from today, hours, details]. Details:
   f done this many days after the deadline, z tracked time as a share of the estimate, v postponed this often, p planned in days from today, k cost,
   n benefit, r risk, j enjoyment (1 to 10), s confidence in percent, m must-do, x fixed date, a numbers of the predecessors in the same goal,
   b best and c worst case in hours, i note, q parked */
const ZIELE=[
['bau','Build a garden shed','projekt','Space for bikes and tools, and a dry place to work in summer.',[
 ['Planning',[
  ['Measure the space and draw a sketch',-128,2,{f:-2,z:1.1}],
  ['Ask the building office about the distance to the boundary',-118,1,{f:6,z:.8}],
  ['Compare three kits',-105,3,{f:0,z:1.5}],
  ['Order the kit',-92,1,{f:-1,z:1,k:1480}]]],
 ['Foundation',[
  ['Mark out the area and remove the turf',-60,5,{f:-1,z:1.2}],
  ['Have gravel and slabs delivered',-48,1,{f:3,k:260}],
  ['Spread and compact the gravel',-30,8,{f:11,z:1.6}],
  ['Pour the concrete footings',-6,7,{z:.9,v:3,p:2,a:[7],n:8,r:7,s:80,b:5,c:12,i:'Concrete dries slowly below 5\u00a0°C.'}],
  ['Check the heights and level them',5,2,{a:[8],n:7,s:90}]]],
 ['Assembly',[
  ['Ask for helpers on two weekends',3,.5,{p:0,n:8,j:7}],
  ['Stain the boards',31,5,{n:5,j:4,b:4,c:8}],
  ['Lay the floor frame',30,4,{a:[9],n:7}],
  ['Put up the walls',44,10,{a:[10,12],n:8,r:5,s:80,b:7,c:15,x:1}],
  ['Fit the roof beams and panels',58,9,{a:[13],n:8,r:6,b:7,c:14}],
  ['Lay the roofing felt',66,5,{a:[14],k:120,n:8}],
  ['Install the door and windows',72,4,{a:[14],n:7}]]],
 ['Interior',[
  ['Build a shelf and a workbench',100,8,{a:[16],k:140,n:6,j:9}],
  ['Connect the gutter and rain barrel',106,3,{a:[15],k:75,n:5}],
  ['Have an electrician install power',128,0,{a:[16],k:390,n:6}],
  ['Move in the bikes and tools',140,2,{a:[17],n:7,j:8}],
  ['Collect ideas for the lighting','',0,{n:3,j:8}]]]]],
['spa','Pass the B1 Spanish exam','studium','Understand more than the menu on vacation, and have a certificate for later.',[
 ['Basics',[
  ['Take the placement test',-225,1,{f:0,z:1}],
  ['Book an evening course',-214,.5,{f:-3,k:168}],
  ['Textbook, chapters 1 to 4',-170,14,{f:-1,z:1.1}],
  ['Textbook, chapters 5 to 8',-110,16,{f:12,z:1.3}],
  ['Textbook, chapters 9 to 12',-45,16,{f:4,z:1.2}]]],
 ['Speaking and listening',[
  ['Find a tandem partner',-150,2,{f:20,z:.9}],
  ['Have ten tandem conversations',26,10,{z:.7,a:[6],n:8,j:8,b:8,c:14}],
  ['Listen to three audiobooks in Spanish',30,6,{z:.3,n:6,j:7}],
  ['Write five letters and have them corrected',33,6,{v:1,n:7,j:4}]]],
 ['Exam',[
  ['Register for the exam',-3,.5,{p:0,k:190,n:10,r:9,s:95,m:1,i:'The form asks for a copy of your ID card.'}],
  ['Take practice test 1 against the clock',20,3,{a:[5],n:9,s:85}],
  ['Review mistakes and close gaps',40,5,{a:[11],n:9,b:3,c:9}],
  ['Take practice test 2 against the clock',56,3,{a:[12],n:8}],
  ['Rehearse the oral exam',64,5,{a:[7],n:8,r:6}],
  ['Take the exam',75,4,{a:[10,13,14],n:10,r:8,s:70,m:1,x:1}]]]]],
['lau','Run a half marathon','leben','Finish the whole distance once and stay fit afterwards.',[
 ['Build endurance',[
  ['See a sports doctor for a checkup',-172,1,{f:8,k:90}],
  ['Buy running shoes with expert advice',-160,1.5,{f:-4,z:.8,k:140}],
  ['Run 5 kilometers without a break',-130,10,{f:-6,z:.75}],
  ['Run 10 kilometers without a break',-70,18,{f:-2,z:1.1}],
  ['Run 15 kilometers without a break',-12,20,{f:-1,z:1.15}],
  ['Choose strength exercises for twice a week',-20,1,{v:4,n:6,j:2}]]],
 ['Race',[
  ['Secure a starting place',-40,.5,{f:-9,z:.5,k:55}],
  ['Run 18 kilometers without a break',17,14,{z:.35,a:[5],n:8,j:7,b:11,c:18}],
  ['Do four speed sessions',29,6,{z:.2,n:6,j:5}],
  ['Test run at the planned pace',50,3,{a:[8],n:8,s:80}],
  ['Run less for two weeks',65,5,{a:[10],n:7}],
  ['Run the half marathon',68,3,{a:[7,11],n:10,r:6,s:75,j:10,m:1,x:1}],
  ['Look for a second race in the fall',110,1,{q:1}]]]]],
['git','Learn guitar','leben','Do more than listen at the campfire.',[
 ['First songs',[
  ['Borrow a guitar and tune it',-115,1,{f:0,z:1}],
  ['Play six basic chords cleanly',-75,15,{f:14,z:1.4}],
  ['Accompany three songs while singing',19,12,{z:.8,v:1,a:[2],n:7,j:10}]]],
 ['Fingerpicking',[
  ['Learn picking patterns from the exercise book',112,14,{a:[3],n:6,j:8}],
  ['Play one piece from memory',165,12,{a:[4],n:6,j:9}]]],
 ['Performance',[
  ['Buy my own guitar',175,2,{k:320,n:7,j:10}],
  ['Choose a program of six pieces',205,2,{n:5,j:9}],
  ['Practice six pieces',285,40,{a:[5,7],n:7,j:8,b:30,c:60}],
  ['Play for friends',310,2,{a:[8],n:9,r:5,j:7}]]]]],
['web','Website with my own photos','sicht','The best pictures should not stay on a hard drive.',[
 ['Selection',[
  ['Look through old hard drives for photos',-85,6,{f:16,z:2.1}],
  ['Choose forty photos',-50,4,{f:9,z:1.7}],
  ['Edit the photos in one style',-8,10,{z:1.7,v:2,p:1,a:[2],n:7,j:6,b:8,c:20}],
  ['Ask two friends for feedback',10,1,{a:[3],n:6}]]],
 ['Build the site',[
  ['Reserve the name and address',14,1,{k:18,n:7}],
  ['Sketch a layout with three pages',26,2,{n:7,j:8}],
  ['Build the pages in the site builder',88,12,{a:[4,5,6],n:8,b:8,c:20}],
  ['Write texts for the pictures',94,6,{a:[2],n:6,j:4}],
  ['Add legal notice and privacy policy',99,2,{n:6,r:6,j:1}],
  ['Publish the site',104,1,{a:[7,8,9],n:9,j:9}]]],
 ['Show it',[
  ['Ask a café about a small exhibition',125,1,{a:[10],n:7,r:4}],
  ['Print and frame twelve pictures',178,6,{a:[11],k:210,n:6,j:8}],
  ['Open the exhibition',198,4,{a:[12],n:8,j:9}]]]]],
['spa2','Build savings of €3,000','geld','A broken washing machine should not be a drama.',[
 ['Overview',[
  ['Write down three months of spending',-230,4,{f:5,z:.9}],
  ['Compare insurance policies',-190,3,{f:22,z:1.3}],
  ['Cancel the phone contract and switch',-150,1,{f:-5,z:1}],
  ['Compare electricity rates',-35,1,{f:-2,z:.7}]]],
 ['Saving',[
  ['Set up a standing order for €150',-205,.5,{f:0}],
  ['Go through subscriptions and cancel three',-14,1,{v:2,n:8,j:3}],
  ['Sell the old bike and a lens',9,3,{p:3,n:7,j:4}],
  ['Check progress so far',60,1,{n:5}],
  ['Move the savings to a savings account',75,1,{a:[8],n:7}],
  ['Decide on the next savings plan',225,1.5,{a:[9],n:6}]]]]],
['ein','Onboard new colleagues better','beruf','The first week should no longer depend on chance.',[
 ['Take stock',[
  ['Ask four people about their first weeks',-66,3,{f:-2,z:.7}],
  ['Collect existing documents',-52,2,{f:-1,z:1.1}],
  ['List the gaps',-40,2,{f:-1,z:.7}]]],
 ['Write a guide',[
  ['Agree on the outline with management',-18,1,{f:0,z:1}],
  ['Write the chapter for the first week',6,6,{z:.45,p:1,a:[4],n:8,j:6,b:4,c:9}],
  ['Write the chapter for the first month',36,5,{a:[5],n:7}],
  ['Checklist for accounts and devices',38,2,{n:8}],
  ['Have two people proofread it',48,1,{a:[6,7],n:7}]]],
 ['Trial run',[
  ['Use it to onboard one person',115,8,{a:[8],n:9,r:5}],
  ['Work in the feedback',130,4,{a:[9],n:7}],
  ['Present the result to the team',145,3,{a:[10],n:8,r:4,m:1}]]]]]];
/* Metrics: [short id, details, start, how often something is logged (0 to 1), value(r)] */
const MESS=[
 ['gitarre',{t:'Practice guitar',per:'d',ty:'min',so:20,sch:10,b:'leben',g:'git'},-90,.72,r=>10*Math.round(1+3*r())],
 ['vokabeln',{t:'Review vocabulary',per:'d',ty:'ja',so:1,wd:'12345',b:'studium',g:'spa'},-120,.8,()=>1],
 ['laufen',{t:'Running',per:'w',ty:'ja',so:3,b:'leben',g:'lau'},-150,.4,()=>1]];
const TAGEBUCH=[[-41,'Five days of rain. The gravel is still in front of the garage, but the photo selection is finished.'],
 [-19,'Spoke only Spanish for half an hour in the tandem for the first time. I was tired afterwards, but it worked.'],
 [-13,'Fifteen kilometers, the last two against the wind.'],
 [-4,'Too much at once: foundation, photos and registration. Tomorrow registration first.']];

function plan(heute=P.today()){
 const r=Mathe.rng(20),items={},x={},tag=n=>P.addD(heute,n),id=(z,n)=>'bsp-'+z+(n?'-'+n:'');let ord=0;
 /* Tracked time: backwards from the last day in blocks of up to two hours, with free days in between */
 const zeit=(i,bis,min)=>{for(let d=bis;min>0;d-=1+Math.floor(r()*3)){const m=Math.min(min,25+5*Math.floor(r()*20)),t=tag(d),k='t/'+i+'/'+t.slice(0,7);x[k]??={};x[k][t.slice(8)]=(x[k][t.slice(8)]||0)+m;min-=m}};
 for(const[z,titel,b,wy,etappen]of ZIELE){
  const g=id(z);let nr=0;const alle=etappen.flatMap(e=>e[1]).map(s=>s[1]).filter(d=>d!=='');
  items[g]={t:titel,b,st:'offen',ord:ord+=10,s:tag(Math.min(...alle)-12),e:tag(Math.max(...alle)),wy};
  etappen.forEach(([name,schritte],j)=>{
   const e=id(z,'e'+(j+1)),tage=schritte.map(s=>s[1]).filter(d=>d!=='');
   items[e]={t:name,p:g,st:'offen',ord:ord+=10,s:tag(Math.min(...tage)-9),e:tag(Math.max(...tage))};
   for(const[t,frist,h,o]of schritte){
    const i=id(z,++nr),s={t,p:e,st:o.q?'geparkt':'offen',ord:ord+=10,e:frist===''?'':tag(frist),h};
    if(o.f!==undefined){s.st='fertig';s.d=tag(Math.min(0,frist+o.f))}
    if(o.z){zeit(i,o.f!==undefined?Math.min(0,frist+o.f):-1,Math.round(h*o.z*12)*5);if(s.st==='offen')s.st='laeuft'}
    if(o.v){s.vs=o.v;s.e0=tag(frist-7*o.v)}
    if(o.p!==undefined)s.pd=tag(o.p);
    if(o.a)s.dp=o.a.map(n=>id(z,n)).join(' ');
    for(const[von,nach]of[['k','c'],['n','nu'],['r','ri'],['j','fr'],['s','si'],['m','mu'],['x','fix'],['b','h1'],['c','h2'],['i','n']])if(o[von])s[nach]=o[von];
    items[i]=s}})}
 MESS.forEach(([k,m,ab,oft,w],i)=>{x['m/bsp-'+k]={...m,g:id(m.g),s:tag(ab),ord:i+1};
  for(let d=ab;d<0;d++){const t=tag(d);if(m.wd&&!m.wd.includes(P.wtag(t)+1)||r()>oft)continue;const key='l/bsp-'+k+'/'+t.slice(0,7);x[key]??={};x[key][t.slice(8)]=w(r)}});
 /* Total with a monthly entry and two special items */
 x['m/bsp-ruecklage']={t:'Saved',per:'g',ty:'n',so:3000,un:'€',sch:50,b:'geld',g:id('spa2'),s:tag(-205),e:tag(240),ord:4};
 for(const[d,w]of[[-203,150],[-172,150],[-142,150],[-120,85],[-111,150],[-81,150],[-50,150],[-28,120],[-20,150]]){const t=tag(d),k='l/bsp-ruecklage/'+t.slice(0,7);x[k]??={};x[k][t.slice(8)]=w}
 for(const[d,t]of TAGEBUCH)x['j/'+tag(d)]={t};
 /* Mission Board: exam and race stand together in a group of its own, everything else in its area */
 x['mb/c/bsp-tage']={t:'Big days',x:-125,y:420};for(const z of['spa','lau'])x['mb/n/'+id(z)]={k:'bsp-tage'};
 x['o/std']={w1:1.5,w2:1.5,w3:1.5,w4:1.5,w5:0,w6:4,w7:2};
 return{items,x,cap:12}}
return{plan}})();
