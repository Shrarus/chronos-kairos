'use strict';
/* Mission Board: all goals on one board, in your own order. Two ways to look at it:
   Simple    a list from top to bottom. The first three are the main effort, each mission is a front line between you and its enemies.
   Complex   a mind map. Missions branch off from the middle, each stands in a group, everything can be moved by hand.
   Nothing is entered here. New goals appear by themselves, and what you change is only order, place and group.
   Order       the field ord of the goals, so it is the same everywhere in the planner
   Memory      mb/n/<goal>  {x, y place of the card, k group: a:<area>, the id of a group of your own or - for none}
               mb/c/<id>    {t name, x, y} group of your own
   Forecast    P.mod.vorhersage, the same numbers as on the battlefield */
{
const{h,set,$,$$,act,it,kids,save,rec,recs,later,clamp,pl,fDk,fD,AREA,S}=P,V=()=>P.mod.vorhersage,fP=p=>Math.round(p*100)+'%';
P.fn({id:'missionen',gr:'ansicht',name:'Mission Board',text:'All goals on one board that you put in order yourself: simple as a list from top to bottom, complex as a mind map with groups.',from:'Mind maps, Kanban',std:true,view:'missionen',opts:[
 {id:'vorn',name:'Missions in the main effort',type:'num',min:1,max:9,step:1,std:3}]});
/* The board always opens simple. The other mode lasts until the page is loaded again. */
let art='einfach';
const alle=()=>kids(''),ziele=()=>alle().filter(x=>!P.done(x)&&x.st!=='geparkt'),reserve=()=>alle().filter(x=>x.st==='geparkt'&&!P.done(x));
const lage=x=>P.memo('mb-'+x.id,()=>V()?.ziel(x.id)||null);
/* The next step: the first open one by date, a step that waits for others comes later */
const naechster=x=>P.leaves(x).filter(k=>k.st!=='fertig'&&!P.parked(k)&&k.id!==x.id).sort((a,b)=>(P.s.blockiert(a)||[]).length-(P.s.blockiert(b)||[]).length||(a.e||'9999').localeCompare(b.e||'9999')||a.ord-b.ord)[0];

/* ==================== Order ==================== */
/* Moves a mission so that it stands where the mission “ziel” stands now, or n places further */
function ordne(id,wohin){const l=ziele(),i=l.findIndex(x=>x.id===id),j=typeof wohin==='number'?i+wohin:l.findIndex(x=>x.id===wohin);if(i<0||j<0||j>=l.length||i===j)return;
 const plaetze=l.map(x=>x.ord),n=l.slice();n.splice(j,0,...n.splice(i,1));for(let k=1;k<plaetze.length;k++)if(plaetze[k]<=plaetze[k-1])plaetze[k]=plaetze[k-1]+1;
 save(n.flatMap((x,k)=>x.ord===plaetze[k]?[]:[[x.id,{...x,ord:plaetze[k]}]]),`“${it(id).t}” is now mission ${j+1}`)}
act('mb.hoch',b=>ordne(b.dataset.id,-1));act('mb.runter',b=>ordne(b.dataset.id,1));P.drop('mb',(id,w)=>ordne(id,w));

/* ==================== Shared parts ==================== */
const kopf=()=>{const l=ziele(),L=l.map(x=>[x,lage(x)]).filter(([,z])=>z),halt=L.filter(([,z])=>V().feinde(z.p)===0).length,arg=L.filter(([,z])=>V().feinde(z.p)).sort((a,b)=>b[1].p-a[1].p)[0];
 return h`<div class="kopf mb-kopf"><h2>Mission Board</h2><div class="seg" role="group" aria-label="Display"><button type="button" class="b klein" data-act="mb.art" data-w="einfach" data-k="mbe" aria-pressed="${art==='einfach'}">Simple</button><button type="button" class="b klein" data-act="mb.art" data-w="komplex" data-k="mbk" aria-pressed="${art==='komplex'}">Complex</button></div>
 ${L.length?h`<p class="mb-lage">${halt===L.length?h`<b>All ${L.length} missions will probably hold their dates.</b>`:h`<b>${halt} of ${pl(L.length,'mission','missions')} will probably hold.</b>`}${arg?h` Under the heaviest attack: ${arg[0].t}, ${arg[1].ueber?'its date has passed':fP(arg[1].p)+' chance of missing its date'}.`:''}</p>`:''}</div>`};
act('mb.art',b=>{art=b.dataset.w;later()});
const siegel=x=>h`<canvas class="mb-s" data-siegel="${P.area(x)}" width="1" height="1" aria-hidden="true"></canvas>`;
/* The front line: what is yours on the left, what the enemies hold on the right. The line stands at the chance of keeping the date. */
const front=z=>{const n=V().feinde(z.p),halt=1-z.p;return h`<div class="mb-f" role="img" aria-label="${z.ueber?'The date has passed':fP(halt)+' chance of keeping the date'}" style="--v:${Math.round(halt*100)}%"><i class="mb-wir"></i><i class="mb-sie"></i><i class="mb-li"></i>${n?h`<span class="fc-m">${Array.from({length:n},()=>h`<i></i>`)}</span>`:''}</div>`};

/* ==================== Simple ==================== */
function zeile(x,i,n){const z=lage(x),s=naechster(x),p=P.prog(x),q=z&&V().stufe(z.p,z.ueber);
 return h`<li><article class="mb-r${z&&V().feinde(z.p)>4?' eng':''}" style="${P.col(x)}" data-zieh="mb" data-ablage="mb" data-id="${x.id}" data-w="${x.id}"><span class="mb-nr" aria-label="Mission ${i+1}">${i+1}</span>${siegel(x)}
 <div class="mb-t"><button type="button" class="ti" data-ed="${x.id}" data-k="mbt${x.id}">${P.brk(x.t)}</button><small>${AREA[P.area(x)]}${p.n?`, ${p.d} of ${pl(p.n,'step','steps')} done`:', no steps yet'}${s?h`<br>Next: ${s.t}${s.e?h`, <span class="${P.late(s)?'late':''}">${fDk(s.e)}</span>`:''}`:''}</small></div>
 <div class="mb-w">${z?h`${front(z)}<button type="button" class="mb-q ${q.id}" data-act="mb.warum" data-id="${x.id}" data-k="mbw${x.id}"><b>${z.ueber?'Date missed':fP(1-z.p)+' to hold'}</b><span>${z.ueber?fD(z.soll):`${q.name}, ${fD(z.soll)}`}</span></button>`:h`<small class="mut">No date to hold yet. Give its steps deadlines and the front line appears.</small>`}</div>
 ${P.rw?h`<div class="mb-b"><button type="button" data-act="mb.hoch" data-id="${x.id}" data-k="mbh${x.id}" aria-label="Move “${x.t}” up"${i?'':h` disabled`}>↑</button><button type="button" data-act="mb.runter" data-id="${x.id}" data-k="mbr${x.id}" aria-label="Move “${x.t}” down"${i<n-1?'':h` disabled`}>↓</button></div>`:''}</article></li>`}
const block=(name,text,l,ab,n)=>l.length?h`<section class="mb-g"><h3>${name}<small>${text}</small></h3><ol>${l.map((x,i)=>zeile(x,ab+i,n))}</ol></section>`:'';
/* What the order does: the plan played through once more, with the hours going to the missions from top to bottom */
function wirkung(l){if(l.length<2||!V())return'';const offen=!!S.auf['mb-ord'];let i='';
 if(offen){const M=V().inReihe(l.map(x=>x.id)),L=l.map(x=>({x,...(M.get(x.id)||{ch:null})})).filter(z=>z.ch!==null&&z.jetzt!==null),a=L.filter(z=>Math.abs(z.ch-z.jetzt)>=3).sort((a,b)=>Math.abs(b.ch-b.jetzt)-Math.abs(a.ch-a.jetzt));
  i=h`<p>Normally the forecast gives your hours to whatever is due first. Here it gives them to your missions from top to bottom.</p>${a.length?h`<ul class="fc-g">${a.map(z=>h`<li><b>${z.x.t}</b>: enough hours in ${Math.round(z.ch)}% of the runs instead of ${Math.round(z.jetzt)}%</li>`)}</ul>`:h`<p>With your hours this makes no difference of more than three points for any mission.</p>`}`}
 return h`<details class="mt mb-o" data-auf="mb-ord"${P.auf('mb-ord')}><summary>What your order changes</summary>${i}</details>`}
document.addEventListener('toggle',e=>{if(e.target.dataset?.auf==='mb-ord'&&e.target.open&&!$('p',e.target))later()},true);
function einfach(){const l=ziele(),v=P.opt('missionen.vorn'),r=reserve(),f=alle().filter(P.done).length;
 return h`${block('Main effort','Your hours go here first',l.slice(0,v),0,l.length)}${block('Support','Runs alongside, as far as there is time',l.slice(v),v,l.length)}
 ${r.length?h`<section class="mb-g"><h3>Reserve<small>Parked, no enemies and no hours</small></h3><p class="mb-res">${r.map(x=>h`<button type="button" class="b klein" data-ed="${x.id}" style="${P.col(x)}">${x.t}</button>`)}</p></section>`:''}
 ${l.length>1&&P.rw?h`<p class="mut mt">${P.grob?'Hold a mission and drag it':'Drag a mission'} up or down, or use the arrows. The order counts everywhere in the planner.</p>`:''}${wirkung(l)}${f?h`<p class="mut mt">${pl(f,'mission is','missions are')} accomplished.</p>`:''}`}

/* ==================== Complex: the mind map ====================
   Places are in pixels around the middle at zoom 1. Cards without a place of their own are laid out in branches to the left and right. */
const BR=236,HO=104,ZW=28,ZB=176,RAND=20,KOPF=34,K={x:0,y:0,z:1,passt:true};let bau=null,zug=null;
const eng=()=>matchMedia('(max-width:760px)').matches,etappen=x=>{const l=kids(x.id).filter(k=>k.st!=='geparkt');if(l.length<8)return l;const n=new Set([...l.filter(k=>!P.done(k)),...l.filter(P.done)].slice(0,7));return l.filter(k=>n.has(k))};
const gruppeVon=x=>{const k=rec('mb/n/'+x.id)?.k;return k==='-'?'-':k&&(k.startsWith('a:')?Object.hasOwn(AREA,k.slice(2)):rec('mb/c/'+k))?k:'a:'+P.area(x)};
const eigene=()=>recs('mb/c/'),gName=k=>k.startsWith('a:')?AREA[k.slice(2)]:rec('mb/c/'+k)?.t||'';
function plane(){const l=ziele(),fest=recs('mb/n/').some(r=>r.x!==undefined),schmal=eng()&&!fest,G=new Map();
 l.forEach((x,i)=>{const g=gruppeVon(x),k=g==='-'?'-'+x.id:g;if(!G.has(k))G.set(k,[]);G.get(k).push({x,i,id:x.id,k:g,et:schmal?[]:etappen(x)})});
 const hoch=n=>Math.max(HO,n.et.length*ZW),seite=[0,0],N=[];
 const L=[...G].map(([k,m])=>({k,m,h:m.reduce((a,n)=>a+hoch(n)+16,0)+(k[0]==='-'?6:KOPF+RAND+18)})),ges=L.reduce((a,g)=>a+g.h,0);
 for(const g of L){const s=schmal?0:seite[0]<=seite[1]?0:1;g.s=s;g.y=seite[s];seite[s]+=g.h}
 for(const g of L){let y=schmal?92+g.y+(g.k[0]==='-'?0:KOPF+4):g.y-seite[g.s]/2+(g.k[0]==='-'?0:KOPF+4);for(const n of g.m){const H=hoch(n),r=rec('mb/n/'+n.id);n.h=H;n.px=schmal?-BR/2:g.s?-176-BR:176;n.py=y;if(r?.x!==undefined){n.px=r.x;n.py=r.y}y+=H+16;N.push(n)}}
 return bau={N,C:eigene().map(c=>({id:c.id,t:c.t,x:c.x||0,y:c.y||0})),schmal}}
const links=n=>n.px+BR/2<0;
/* Rectangle of a card with its stages, and of a group around its cards */
const kasten=n=>{const e=n.et.length?ZB+34:0,l=links(n);return[n.px-(l?e:0),n.py,n.px+BR+(l?0:e),n.py+n.h]};
const huelle=(k,ohne)=>{const m=bau.N.filter(n=>n.k===k&&n.id!==ohne);if(!m.length){const c=bau.C.find(c=>c.id===k);return c?[c.x,c.y,c.x+250,c.y+110]:null}const r=m.map(kasten);return[Math.min(...r.map(q=>q[0]))-RAND+6,Math.min(...r.map(q=>q[1]))-KOPF,Math.max(...r.map(q=>q[2]))+RAND-6,Math.max(...r.map(q=>q[3]))+RAND-4]};
const gruppen=()=>[...new Set([...bau.N.map(n=>n.k).filter(k=>k!=='-'),...bau.C.map(c=>c.id)])];
/* Branch from the middle to a card */
const ast=n=>{const l=links(n),mitte=bau.schmal||Math.abs(n.px+BR/2)<BR/2,x=mitte?n.px+BR/2:l?n.px+BR:n.px,y=mitte?n.py:n.py+HO/2-6,sx=mitte?0:l?-74:74,sy=mitte?44:0;return mitte?[sx,sy,sx,(sy+y)/2,x,(sy+y)/2,x,y]:[sx,sy,(sx+x)/2,sy,(sx+x)/2,y,x,y]};
const punkt=([a,b,c,d,e,f,g,i],t)=>{const u=1-t;return[u*u*u*a+3*u*u*t*c+3*u*t*t*e+t*t*t*g,u*u*u*b+3*u*u*t*d+3*u*t*t*f+t*t*t*i]};
const pfad=q=>`M${q[0]} ${q[1]}C${q.slice(2).join(' ')}`;
/* Missions that wait for each other: a step here has a predecessor there */
const bruecken=()=>{const da=new Set(bau.N.map(n=>n.id)),r=new Map();for(const n of bau.N)for(const s of P.leaves(n.x))if(s.dp&&s.st!=='fertig')for(const i of String(s.dp).split(/\s+/)){const v=it(i),g=v&&!P.done(v)&&P.root(v).id;if(g&&g!==n.id&&da.has(g))r.set(g+'>'+n.id,[g,n.id])}return[...r.values()]};
const netz=()=>{const B=new Map(bau.N.map(n=>[n.id,n]));return h`${bau.N.map(n=>{const q=ast(n),z=lage(n.x),f=z?V().feinde(z.p):0;return h`<g style="${P.col(n.x)}"><path class="mb-a" d="${pfad(q)}"/>${Array.from({length:f},(_,i)=>{const[x,y]=punkt(q,.93-.085*i);return h`<path class="mb-x" d="M${(x-5.5).toFixed(1)} ${(y-5).toFixed(1)}h11l-5.5 10z"/>`})}</g>`})}
 ${bruecken().map(([a,b])=>{const p=B.get(a),q=B.get(b),x1=p.px+BR/2,y1=p.py+HO/2,x2=q.px+BR/2,y2=q.py+HO/2;return h`<path class="mb-br" d="M${x1} ${y1}Q${(x1+x2)/2+(y2-y1)*.12} ${(y1+y2)/2-(x2-x1)*.12} ${x2} ${y2}"/>`})}`};
const feld=k=>{const r=huelle(k);if(!r)return'';const a=k.startsWith('a:'),leer=!bau.N.some(n=>n.k===k);return h`<div class="mb-h${a?'':' eigen'}" data-gruppe="${k}" style="left:${r[0]}px;top:${r[1]}px;width:${r[2]-r[0]}px;height:${r[3]-r[1]}px${a?`;--k:var(--${k.slice(2)})`:''}"><div class="mb-hk" data-greif="${k}"><b>${gName(k)}</b>${!a&&P.rw?h`<button type="button" data-act="mb.gruppe" data-id="${k}" data-k="mbg${k}" aria-label="Change the group ${gName(k)}">⋯</button>`:''}</div>${leer?h`<p>Drag missions in here</p>`:''}</div>`};
const karte=n=>{const x=n.x,z=lage(x),l=links(n),q=z&&V().stufe(z.p,z.ueber),p=P.prog(x);return h`<div class="mb-n${l?' li':''}" data-karte="${x.id}" style="left:${n.px}px;top:${n.py}px;${P.col(x)}">
 <article class="mb-c" tabindex="0" data-k="mbc${x.id}" aria-label="Mission ${n.i+1}: ${x.t}. ${z?z.ueber?'Date missed':fP(1-z.p)+' to hold':'No forecast'}. Arrow keys move the card."><span class="mb-nr">${n.i+1}</span><b>${x.t}</b>${P.rw?h`<button type="button" class="mb-m" data-act="mb.menue" data-id="${x.id}" data-k="mbm${x.id}" aria-label="More for ${x.t}">⋯</button>`:''}${z?front(z):''}<small class="${q?.id||''}">${z?z.ueber?'Date missed':`${fP(1-z.p)} to hold`:'No date'}<span>${p.n?`${p.d}/${p.n}`:''}</span></small></article>
 ${n.et.length?h`<svg class="mb-z" width="34" height="${n.h}" aria-hidden="true">${n.et.map((_,i)=>{const y=i*ZW+13;return h`<path d="${l?`M34 ${HO/2-6}C17 ${HO/2-6} 17 ${y} 0 ${y}`:`M0 ${HO/2-6}C17 ${HO/2-6} 17 ${y} 34 ${y}`}"/>`})}</svg><ul>${n.et.map(e=>{const s=P.done(e),w=s?0:Math.max(0,...P.leaves(e).map(k=>V()?.schritt(k.id)?.p||0));return h`<li><button type="button" data-ed="${e.id}" data-k="mbs${e.id}" class="${s?'ok':V()?.feinde(w)?'rot':''}" data-tip="${e.t}${s?'\nDone':w?`\nMost at risk: ${fP(w)}`:''}"><span>${e.t}</span></button></li>`})}</ul>`:''}</div>`};
function komplex(){plane();const l=bau.N,L=l.map(n=>lage(n.x)).filter(Boolean),m=L.length?L.reduce((a,z)=>a+1-z.p,0)/L.length:null;
 return h`<div class="mb-leiste"><button type="button" class="b klein" data-act="mb.neu" data-k="mbn">New group</button><button type="button" class="b klein" data-act="mb.ordnung" data-k="mbo">Tidy up</button><span></span><button type="button" class="b klein" data-act="mb.zoom" data-w="-1" data-k="mbz1" aria-label="Zoom out">−</button><button type="button" class="b klein" data-act="mb.zoom" data-w="1" data-k="mbz2" aria-label="Zoom in">+</button><button type="button" class="b klein" data-act="mb.zoom" data-w="0" data-k="mbz0">Fit</button></div>
 <div class="mb-feld" id="mbFeld" data-wisch="nein" aria-label="Mind map of your missions" role="group"><div class="mb-welt" style="transform:translate(${K.x}px,${K.y}px) scale(${K.z})">${gruppen().map(feld)}<svg class="mb-netz" width="2" height="2" aria-hidden="true">${netz()}</svg>
 <div class="mb-kern"><b>${pl(l.length,'mission','missions')}</b><span>${m===null?'no dates yet':fP(m)+' to hold on average'}</span></div>${l.map(karte)}</div></div>
 <p class="mut mt">${P.rw?'Drag a card anywhere. Dropped into a group it joins, dropped outside it stands alone. Drag the name of a group to move all of it. ':''}Red marks on a branch are the enemies in the way. Dashed lines join missions that wait for each other.</p>`}

/* Fit everything into the frame */
function einpassen(){const f=$('#mbFeld');if(!f||!bau||!f.clientWidth)return;const R=[[-90,-60,90,60],...bau.N.map(kasten),...gruppen().map(k=>huelle(k)).filter(Boolean)],a=Math.min(...R.map(r=>r[0])),b=Math.min(...R.map(r=>r[1])),c=Math.max(...R.map(r=>r[2])),d=Math.max(...R.map(r=>r[3])),W=f.clientWidth,H=f.clientHeight,s=bau.schmal?Math.min(1.1,(W-20)/(c-a)):clamp(Math.min((W-24)/(c-a),(H-24)/(d-b)),eng()?.45:.3,1.1);
 K.z=s;K.x=W/2-(a+c)/2*s;K.y=bau.schmal||(d-b)*s>H-20?14-b*s:H/2-(b+d)/2*s;stell()}
const stell=()=>{const w=$('.mb-welt');if(w)w.style.transform=`translate(${K.x}px,${K.y}px) scale(${K.z})`};
const zoome=(f,x,y)=>{const e=$('#mbFeld');if(!e)return;x??=e.clientWidth/2;y??=e.clientHeight/2;const z=clamp(K.z*f,.25,2),q=z/K.z;K.x=x-(x-K.x)*q;K.y=y-(y-K.y)*q;K.z=z;K.passt=false;stell()};
act('mb.zoom',b=>{const w=+b.dataset.w;if(w)zoome(w>0?1.25:.8);else{K.passt=true;einpassen()}});
P.hook('draw','missionen',()=>{if(S.v!=='missionen')return;for(const c of $$('#view canvas[data-siegel]')){const D=Math.min(2,devicePixelRatio||1),n=c.clientWidth||30,g=c.getContext('2d'),b=c.dataset.siegel;c.width=c.height=Math.round(n*D);g.setTransform(D,0,0,D,0,0);Staub.zeichne(g,AREA[b],n/2,n/2,n*.34,Look.f.bereich[Object.keys(AREA).indexOf(b)],Look.f.hell,1.4)}
 if(art==='komplex'){const f=$('#mbFeld');if(f&&K.passt)einpassen();if(f&&!f.dataset.da){f.dataset.da=1;horche(f)}}});
Look.neu(()=>{if(S.v==='missionen')later()});

/* ---- Moving by hand ---- */
const zeige=n=>{const e=$(`[data-karte="${CSS.escape(n.id)}"]`);if(!e)return;e.style.left=n.px+'px';e.style.top=n.py+'px'};
function neuNetz(){set($('.mb-netz'),netz());for(const e of $$('.mb-h')){const r=huelle(e.dataset.gruppe,zug?.art==='karte'?zug.n.id:undefined);if(!r)continue;Object.assign(e.style,{left:r[0]+'px',top:r[1]+'px',width:r[2]-r[0]+'px',height:r[3]-r[1]+'px'})}}
/* Which group a card belongs to when it is let go with its middle at x,y */
function wohin(n,x,y){for(const k of gruppen()){const r=huelle(k,n.id);if(r&&k!==n.k&&x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])return k}if(n.k==='-')return'-';
 const andere=bau.N.some(m=>m.k===n.k&&m.id!==n.id),r=huelle(n.k,n.id),rand=andere?60:40;/* an area with only this card moves with it */return!r||x>r[0]-rand&&x<r[2]+rand&&y>r[1]-rand&&y<r[3]+rand?n.k:'-'}
/* A card never ends up on top of another one: it slides below it */
function frei(n){for(let i=0;i<40;i++){const a=kasten(n),b=bau.N.map(m=>m===n?null:kasten(m)).find(b=>b&&a[0]<b[2]+8&&a[2]>b[0]-8&&a[1]<b[3]+8&&a[3]>b[1]-8);if(!b)return;n.py=b[3]+16}}
/* From the first move on every card has a place, so that nothing else jumps */
const alleOrte=(auch={})=>bau.N.map(n=>['mb/n/'+n.id,{...(rec('mb/n/'+n.id)||{}),x:Math.round(n.px),y:Math.round(n.py),k:n.k,...(auch[n.id]||{})}]);
const finger=new Map();
function horche(f){
 f.addEventListener('pointerdown',e=>{if(e.button)return;finger.set(e.pointerId,[e.clientX,e.clientY]);if(finger.size===2){const[a,b]=[...finger.values()];if(zug?.an)abbruch();zug={art:'zwei',d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};return}
  if(e.target.closest('button'))return;const c=e.target.closest('[data-karte]'),g=e.target.closest('[data-greif]');zug={id:e.pointerId,sx:e.clientX,sy:e.clientY,kx:K.x,ky:K.y,art:'feld'};
  if(P.rw&&c){const n=bau.N.find(n=>n.id===c.dataset.karte);Object.assign(zug,{art:'karte',n,px:n.px,py:n.py,el:c})}
  else if(P.rw&&g){const k=g.dataset.greif;Object.assign(zug,{art:'gruppe',k,m:bau.N.filter(n=>n.k===k).map(n=>[n,n.px,n.py]),c:bau.C.find(c=>c.id===k)});if(zug.c)zug.c0=[zug.c.x,zug.c.y]}
  try{f.setPointerCapture(e.pointerId)}catch(_){}});
 f.addEventListener('pointermove',e=>{if(finger.has(e.pointerId))finger.set(e.pointerId,[e.clientX,e.clientY]);if(!zug)return;const r=f.getBoundingClientRect();
  if(zug.art==='zwei'){if(finger.size<2)return;const[a,b]=[...finger.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;K.x+=x-zug.x;K.y+=y-zug.y;zoome(d/(zug.d||1),x-r.left,y-r.top);Object.assign(zug,{d,x,y});return}
  if(e.pointerId!==zug.id)return;const dx=e.clientX-zug.sx,dy=e.clientY-zug.sy;if(!zug.an&&Math.hypot(dx,dy)<6)return;zug.an=true;f.classList.add('zieht');
  if(zug.art==='feld'){K.x=zug.kx+dx;K.y=zug.ky+dy;K.passt=false;stell();return}K.passt=false;
  if(zug.art==='karte'){const n=zug.n,l=links(n);n.px=zug.px+dx/K.z;n.py=zug.py+dy/K.z;zug.el.classList.add('oben');zeige(n);if(links(n)!==l)zug.el.classList.toggle('li',links(n));const k=wohin(n,n.px+BR/2,n.py+HO/2);for(const q of $$('.mb-h'))q.classList.toggle('drauf',q.dataset.gruppe===k&&k!==n.k);zug.zu=k}
  else{for(const[n,x,y]of zug.m){n.px=x+dx/K.z;n.py=y+dy/K.z;zeige(n)}if(zug.c){zug.c.x=zug.c0[0]+dx/K.z;zug.c.y=zug.c0[1]+dy/K.z}}
  neuNetz()});
 const los=e=>{finger.delete(e.pointerId);const z=zug;if(!z)return;if(z.art==='zwei'){if(finger.size<2)zug=null;return}if(z.id!==e.pointerId)return;zug=null;f.classList.remove('zieht');if(!z.an||z.art==='feld')return;
  if(z.art==='karte'){const k=z.zu??z.n.k,w=k!==z.n.k;frei(z.n);save(alleOrte({[z.n.id]:{k}}),w?k==='-'?`“${z.n.x.t}” stands alone`:`“${z.n.x.t}” is now in ${gName(k)}`:'Card moved')}
  else save([...alleOrte(),...(z.c?[['mb/c/'+z.k,{...rec('mb/c/'+z.k),x:Math.round(z.c.x),y:Math.round(z.c.y)}]]:[])],'Group moved')};
 const abbruch=()=>{zug=null;f.classList.remove('zieht');later()};
 f.addEventListener('pointerup',los);f.addEventListener('pointercancel',e=>{finger.delete(e.pointerId);if(zug)abbruch()});
 f.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=f.getBoundingClientRect();zoome(Math.exp(-e.deltaY*.004),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 f.addEventListener('dblclick',e=>{const c=e.target.closest('[data-karte]');if(c&&!e.target.closest('button'))P.openEd(c.dataset.karte)});
 /* Keyboard: arrows move the card, the menu does the rest */
 f.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],c=e.target.closest?.('.mb-c');if(!c||e.target!==c)return;const id=c.parentElement.dataset.karte;if(e.key==='Enter'){e.preventDefault();menue(id);return}if(!d||!P.rw)return;e.preventDefault();const n=bau.N.find(n=>n.id===id);K.passt=false;n.px+=d[0]*24;n.py+=d[1]*24;zeige(n);neuNetz();clearTimeout(horche.t);horche.t=setTimeout(()=>{if(S.v==='missionen')save(alleOrte(),'Card moved')},600)})}

/* ---- Menu of a card, groups ---- */
const waehlbar=()=>[...Object.keys(AREA).map(a=>'a:'+a),...eigene().map(c=>c.id),'-'];
function menue(id){const x=it(id);if(!x)return;P.sheet({title:x.t,cls:'mb-blatt',html:()=>{const x=it(id);if(!x)return h`<p>This goal no longer exists.</p>`;const i=ziele().findIndex(z=>z.id===id),k=gruppeVon(x);return h`<h3>Priority</h3><div class="row"><b>Mission ${i+1} of ${ziele().length}</b><button type="button" class="b klein" data-act="mb.hoch" data-id="${id}"${i>0?'':h` disabled`}>Higher</button><button type="button" class="b klein" data-act="mb.runter" data-id="${id}"${i<ziele().length-1?'':h` disabled`}>Lower</button></div>
 <h3>Group</h3><div class="seg" role="group" aria-label="Group">${waehlbar().map(w=>h`<button type="button" class="b klein" data-act="mb.in" data-id="${id}" data-w="${w}" aria-pressed="${w===k}">${w==='-'?'None':gName(w)}</button>`)}</div>
 <div class="row mt"><button type="button" class="b pri" data-ed="${id}">Open goal</button>${lage(x)?h`<button type="button" class="b" data-act="mb.warum" data-id="${id}">Why this forecast</button>`:''}</div>`}})}
act('mb.menue',b=>menue(b.dataset.id));
/* Into another group from the menu: the card also moves there, below the last one */
act('mb.in',b=>{const{id,w}=b.dataset,r=rec('mb/n/'+id)||{};if(!bau)plane();const n=bau.N.find(n=>n.id===id),g=w!=='-'&&huelle(w,id),neu={...r,k:w};if(r.x!==undefined&&g){const m=bau.N.filter(q=>q.k===w&&q.id!==id);neu.x=Math.round(m.length?m[0].px:g[0]+14);neu.y=Math.round(m.length?g[3]:g[1]+KOPF)}else if(r.x!==undefined&&n){neu.x=Math.round(n.px);neu.y=Math.round(n.py)}
 save([['mb/n/'+id,neu]],w==='-'?`“${it(id).t}” stands alone`:`“${it(id).t}” is now in ${gName(w)}`)});
act('mb.neu',async()=>{const w=await P.form({title:'New group',text:'For missions that belong together, whatever their area. Drag cards into it or choose it in the menu of a card.',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true,wide:true}],ok:'Create'});if(!w?.t?.trim())return;if(!bau)plane();
 const R=[...bau.N.map(kasten),...gruppen().map(k=>huelle(k)).filter(Boolean)],y=Math.max(70,...R.map(r=>r[3]))+34;K.passt=true;save([['mb/c/'+P.uid('g'),{t:w.t.trim(),x:-125,y:Math.round(y)}]],'Group created')});
act('mb.gruppe',async b=>{const k=b.dataset.id,c=rec('mb/c/'+k);if(!c)return;const w=await P.form({title:'Group',fields:[{id:'t',name:'Name',type:'text',max:40,wide:true},{id:'weg',name:'Dissolve this group',type:'bool',help:'Its missions go back to their areas. Nothing is deleted.'}],values:{t:c.t},ok:'Save'});if(!w)return;
 if(w.weg)save([['mb/c/'+k,null],...recs('mb/n/').filter(r=>r.k===k).map(r=>{const{key,id,k:_,...z}=r;return[key,Object.keys(z).length?z:null]})],'Group dissolved');else if(w.t.trim())save([['mb/c/'+k,{...c,t:w.t.trim()}]],'Group renamed')});
/* Lays all cards out again. Groups stay as they are. */
act('mb.ordnung',()=>{const ops=recs('mb/n/').filter(r=>r.x!==undefined).map(({key,id,x,y,...z})=>[key,Object.keys(z).length?z:null]);K.passt=true;if(ops.length)save(ops,'Board tidied up');else einpassen()});
P.hook('ops','',ops=>{const mehr=[];for(const[k,n]of ops)if(!n&&!k.includes('/')&&rec('mb/n/'+k))mehr.push(['mb/n/'+k,null]);return mehr});

/* ==================== Why a mission stands where it stands ==================== */
act('mb.warum',b=>{const id=b.dataset.id,x=it(id);if(!x)return;P.sheet({title:x.t,cls:'fc-blatt',html:()=>{const x=it(id),z=x&&lage(x);if(!z)return h`<p>There is no forecast for this goal.</p>`;const q=V().stufe(z.p,z.ueber),l=z.l.filter(s=>V().feinde(s.p)).slice(0,6);
 return h`<p class="fc-kopf ${q.id}">${V().marken(z.p,z.ueber)}<b>${q.name}</b><span>${z.ueber?`since ${fD(z.soll)}`:`${fP(z.p)} chance of missing ${fD(z.soll)}`}</span></p>
 ${z.ueber?'':h`<div class="fc-b"><span>Experience</span><i style="--v:${Math.round(z.pE*100)}%"></i><b>${fP(z.pE)}</b><small>your habits with deadlines, over all open steps</small></div><div class="fc-b"><span>Hours</span><i style="--v:${Math.round(z.pK*100)}%"></i><b>${fP(z.pK)}</b><small>runs in which the time is not enough</small></div>`}
 ${l.length?h`<h3>The enemies stand here</h3>${l.map(s=>h`<button type="button" class="mb-st" data-act="fc.zeig" data-id="${s.x.id}">${V().marken(s.p,s.ueber)}<span><b>${s.x.t}</b><small>${V().gruende(s)[0]?.t||''}</small></span><i>${s.ueber?'missed':fP(s.p)}</i></button>`)}`:h`<p class="mt">No single step stands out. The risk comes from the sum of many small ones.</p>`}
 <div class="row mt"><button type="button" class="b" data-act="fc.weg">How this is calculated</button></div>`}})});

P.view({id:'missionen',fn:'missionen',gr:'schlachtfeld',name:'Mission Board',html(){
 if(!alle().length)return h`<div class="kopf"><h2>Mission Board</h2></div>${P.empty('No missions yet','Every goal you enter appears here by itself. Then you put them in order.')}`;
 return h`${kopf()}<div class="mb ${art}">${art==='einfach'?einfach():komplex()}</div>`}});
P.cmd({fn:'missionen',name:'Mission Board, simple',run:()=>{art='einfach';P.go('missionen');later()}});P.cmd({fn:'missionen',name:'Mission Board, complex',run:()=>{art='komplex';P.go('missionen');later()}});
P.mod.board={ordne,ziele,plane,wohin,gruppen:()=>gruppen(),huelle:(...a)=>huelle(...a),kamera:K,get art(){return art},set art(a){art=a;later()}};
}
