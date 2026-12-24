/* Invented plan for tests and pictures, unrelated to real entries. plan({heute:'2027-09-15',n:220,saat:1}) → {items,x,cap}
   Contains open, completed (on time and late), overdue, postponed and parked steps, predecessors, costs, time logs, steps without a date and without an estimate. */
const M=new Function(require('fs').readFileSync(require('path').join(__dirname,'../js/maths.js'),'utf8')+';return Mathe')();
const add=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const VERB=['Check template','Agree on a date','Write draft','Sort documents','Get feedback','Shorten list','Do a trial run','Hand in version','Compare offers','Transfer notes','Recheck numbers','Book a room'];
const ZIEL={beruf:['Set up workshop','Train the team'],studium:['Statistics course','Language exam','Final thesis'],sicht:['Give a talk','Renew website'],geld:['Build savings','Sort contracts'],projekt:['Garden shed','Radio set','Photo book'],leben:['Half marathon','Paint apartment']};
function plan({heute='2027-09-15',n=220,saat=1}={}){const r=M.rng(saat),items={},x={},an={};let k=0,ord=0;
 for(const f of['timer','verschoben','abhaengig','kritisch','kapazitaet','bewertung','besterschritt','gewicht','heute','puffertage'])an[f]=1;x['o/fn']=an;x['o/std']={w1:2,w2:2,w3:2,w4:2,w5:0,w6:5,w7:0};
 const Z=Object.entries(ZIEL).flatMap(([b,l])=>l.map(t=>({b,t}))),je=Math.max(1,Math.round(n/Z.length));
 for(const z of Z){const g='g'+(++k),mies=z.t==='Photo book'||z.t==='Give a talk'?.62:.2;items[g]={t:z.t,b:z.b,st:'offen',ord:ord+=10,q:'eigen'};let last='',et='';
  for(let i=0;i<je;i++){if(i%5===0){et='e'+(++k);items[et]={t:'Stage '+(i/5+1),p:g,st:'offen',ord:ord+=10}}
   const id='s'+(++k),tag=Math.round((i/je-.42+.12*(r()-.5))*620),frist=r()<.9?add(heute,tag):'',s={t:VERB[Math.floor(r()*VERB.length)]+' '+(i+1),p:et,st:'offen',ord:ord+=10,e:frist,h:r()<.86?Math.round((.5+r()*r()*12)*2)/2:0,nu:1+Math.floor(r()*10),si:40+Math.floor(r()*60),ri:1+Math.floor(r()*10)};
   if(r()<.12)s.c=Math.round(r()*400);if(last&&r()<.55)s.dp=last;
   if(frist&&tag<0){if(r()>mies*.55){s.st='fertig';const spaet=r()<mies;s.d=add(frist,spaet?1+Math.floor(r()*18):-Math.floor(r()*6));if(s.d>heute)s.d=heute;if(s.h&&r()<.75)zeit(id,s.d,s.h*(.55+r()*(spaet?1.7:.9)))}else if(r()<.35)s.st='geparkt';else s.vs=Math.floor(r()*6)}
   else{if(r()<mies*.5)s.vs=1+Math.floor(r()*4);if(frist&&tag<40&&s.h&&r()<.3)zeit(id,add(heute,-Math.floor(r()*20)),s.h*(.3+r()*1.6));if(frist&&tag<21&&r()<.4)s.pd=add(heute,Math.round(tag*r())-1)}
   items[id]=s;last=id}}
 function zeit(id,bis,std){let m=Math.round(std*60),d=bis;while(m>0){const q=Math.min(m,30+Math.floor(r()*110)),key='t/'+id+'/'+d.slice(0,7);x[key]=x[key]||{};x[key][d.slice(8)]=(x[key][d.slice(8)]||0)+q;m-=q;d=add(d,-1-Math.floor(r()*2))}}
 return{items,x,cap:13}}
module.exports={plan,add,HEUTE:'2027-09-15'};
