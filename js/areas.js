'use strict';
/* The areas of the plan: colors, symbols, sectors beside the eye, and the sheets in which the person adds, names, orders and draws their own ones.
   What an area is and where it is stored: js/core.js (records ar/<id> and o/ar). Here is everything that shows it.
   For other files
     P.bereich(id)            → {id,name,farbe,zeichen,satz,i}: color as CSS value var(--id), strokes of the chosen symbol as in js/signs.js or '', id of the chosen set or '', place in P.BEREICHE.
                                The color for a canvas is Look.f.bereich[i].
     P.bzeichen(id,size,nur)  → P.h template with the sign of an area as SVG in currentColor. Without a chosen symbol it is the seal; with nur nothing comes then.
     P.bmale(g,id,x,y,r,color,hell,lw) the same sign on a canvas, r half its height
     P.hook('bereiche-neu','',f) runs after areas were added, renamed, moved, colored or drawn differently. Colors, patterns and .sector are up to date then. */
{
const{$,$$,h,set,S,it,kids,rec,recs,save,act,chg,inp,sub,sheet,toast,later,AREA,BEREICHE,ERSTE,MAXB,NAMB,nameB,pl}=P,W=document.documentElement;

/* ==================== Colors, patterns, symbols of each area ==================== */
/* Sixteen tones per look, css/areas.css. The first six are those of the areas the planner comes with. */
const TOENE=Array.from({length:16},(_,i)=>'c'+(i+1)),EIGEN=Object.keys(ERSTE),okF=f=>TOENE.includes(f),nr=f=>f.slice(1),satzVon=()=>{const s=rec('o/ar')?.set;return s?Symbole.set(String(s)):null};
const ton=f=>getComputedStyle(W).getPropertyValue('--fk-'+nr(f)).trim();
/* Distance of two colors as the eye sees it (OKLab) */
const lab=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return[0,0,0];const[r,g,b]=[0,2,4].map(i=>{const v=parseInt(m[1].slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),q=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return[.2104542553*l+.793617785*q-.0040720468*s,1.9779984951*l-2.428592205*q+.4505937099*s,.0259040371*l+.7827717662*q-.808675766*s]};
/* The free tone farthest from those in use */
function freierTon(weg=farben()){const da=new Set(weg.values()),l=TOENE.filter(f=>!da.has(f)),A=[...da].map(f=>lab(ton(f)));if(!A.length)return l[0];
 return l.map(f=>[f,Math.min(...A.map(a=>Math.hypot(...lab(ton(f)).map((v,k)=>v-a[k]))))]).sort((a,b)=>b[1]-a[1])[0]?.[0]||TOENE[0]}
/* Color of each area. An own one without a valid color takes the first free tone, on every device the same. */
const farben=()=>P.memo('bz-f',()=>{const m=new Map(),da=new Set();for(const b of BEREICHE){const f=rec('ar/'+b)?.f;if(okF(f)){m.set(b,f);da.add(f)}else if(EIGEN.includes(b)){const s='c'+(EIGEN.indexOf(b)+1);m.set(b,s);da.add(s)}else m.set(b,'')}
 for(const[b,f]of m)if(!f){const n=TOENE.find(t=>!da.has(t))||TOENE[0];m.set(b,n);da.add(n)}return m});
/* Pattern of each area, a number in Muster.FORM. The six keep theirs, own ones get the ones made for them first. */
const muster=()=>P.memo('bz-m',()=>{const m=new Map(),da=new Set();for(const b of BEREICHE)if(EIGEN.includes(b)){const i=EIGEN.indexOf(b);m.set(b,i);da.add(i)}
 for(const b of BEREICHE)if(!m.has(b)){const v=rec('ar/'+b)?.m;if(Number.isInteger(v)&&v>=0&&v<MAXB&&!da.has(v)){m.set(b,v);da.add(v)}}
 for(const b of BEREICHE)if(!m.has(b)){const v=freieForm(da);m.set(b,v);da.add(v)}return m});
const freieForm=da=>[6,7,8,9,10,11,0,1,2,3,4,5].find(i=>!da.has(i))??6;
/* Symbols of a set for all areas: the first six lines belong to the six, own areas get the next free ones in their order. fest: what is stored already and stays. */
function verteile(s,fest=()=>null){const m=new Map(),da=new Set();if(!s)return m;const nimm=(b,i)=>{m.set(b,s.id+':'+i);da.add(i)};
 for(const b of BEREICHE){const z=fest(b);if(z){m.set(b,z);const v=Symbole.von(z);if(v?.s===s)da.add(v.i)}}
 for(const b of BEREICHE)if(!m.has(b)&&EIGEN.includes(b)&&!da.has(EIGEN.indexOf(b)))nimm(b,EIGEN.indexOf(b));
 const frei=[...s.z.keys()].sort((a,b)=>(a<6)-(b<6)||a-b);for(const b of BEREICHE)if(!m.has(b)){const i=frei.find(i=>!da.has(i));if(i!==undefined)nimm(b,i)}return m}
const gemerkt=b=>{const z=rec('ar/'+b)?.z;return z==='siegel'||z&&Symbole.von(z)?String(z):null};
const zeichen=()=>P.memo('bz-z'+Symbole.SETS.length,()=>{const s=satzVon();if(s)return verteile(s,gemerkt);const m=new Map();for(const b of BEREICHE){const z=gemerkt(b);if(z)m.set(b,z)}return m});
const symbol=b=>{const z=zeichen().get(b);return z&&z!=='siegel'?Symbole.von(z):null};
const gewaehlt=()=>[...zeichen().values()].some(z=>z!=='siegel');

P.bereich=id=>{const i=BEREICHE.indexOf(id),z=i<0?null:symbol(id);return i<0?null:{id,name:AREA[id],farbe:`var(--${id})`,zeichen:z?.d||'',satz:z?.s.id||'',i}};

/* ---------- Drawing ---------- */
/* k: a symbol with many strokes gets thinner ones, otherwise a sigil with ten times the line of a rune runs together when it is small */
const BILD=new Map(),linien=d=>{let l=BILD.get(d);if(!l){if(BILD.size>900)BILD.clear();l=Zeichen.striche(d);const s=l.reduce((a,L)=>a+L.slice(1).reduce((b,p,i)=>b+Math.hypot(p[0]-L[i][0],p[1]-L[i][1]),0),0);l.k=Math.min(1,Math.max(.5,(100/(s||1))**.7));BILD.set(d,l)}return l};
const pfad=L=>L.map(l=>l.length>1?'M'+l.map(p=>p.map(v=>+v.toFixed(2)).join(' ')).join('L'):`M${l[0].map(v=>+v.toFixed(2)).join(' ')}h.01`).join('');
/* The six seals the planner starts with stand in index.html */
const UR=new Map($$('.sector').map(e=>[e.dataset.sector,$('svg',e).cloneNode(true)])),SVG=new Map([...UR].map(([b,e])=>[b,$('path',e).getAttribute('d')]));
/* Computed seal of an own area: its name as a path over the magic square, the same as in the eye */
const siegel=n=>{const s=Staub.siegel(n);return[...[-1,1].map(v=>s.map(([x,y])=>[v*x*8.4,y*8.4])),[[0,-10],[0,10]],[[0,-10]]]};
const strich=px=>Math.round(.36*Math.sqrt(px)*100)/100;
const bild=(d,px,k=1)=>h`<svg class="bz" width="${px}" height="${px}" viewBox="-11.5 -11.5 23 23" style="stroke-width:${Math.round(strich(px)*k*2300/px)/100}" aria-hidden="true"><path d="${d}"/></svg>`;
const symBild=(z,px)=>{const l=linien(z.d);return bild(pfad(l),px,l.k)};
const siegelBild=(b,px,name=AREA[b])=>SVG.has(b)?h`<svg class="bz" width="${px}" height="${px}" viewBox="0 0 48 48" style="stroke-width:${Math.round(strich(px)*480/px)/10}" aria-hidden="true"><path d="${SVG.get(b)}"/></svg>`:bild(pfad(siegel(name||'?')),px);
P.bzeichen=(id,px=24,nur=false)=>{if(nur&&!gewaehlt()||!Object.hasOwn(AREA,id))return'';const z=symbol(id);return z?symBild(z,px):siegelBild(id,px)};
/* On a canvas. The seal of a name is the one of js/eye.js, so nothing changes as long as no symbol is chosen. */
const maleStriche=(g,d,x,y,r,farbe,lw=1.4)=>{const k=r/10;lw*=linien(d).k;g.strokeStyle=g.fillStyle=farbe;g.lineWidth=lw;g.lineJoin=g.lineCap='round';g.setLineDash([]);g.beginPath();for(const L of linien(d)){if(L.length===1)continue;L.forEach((p,i)=>i?g.lineTo(x+p[0]*k,y+p[1]*k):g.moveTo(x+p[0]*k,y+p[1]*k))}g.stroke();
 for(const L of linien(d))if(L.length===1){g.beginPath();g.arc(x+L[0][0]*k,y+L[0][1]*k,Math.max(lw*.85,r*.085),0,Math.PI*2);g.fill()}};
P.bmale=(g,id,x,y,r,farbe,hell=farbe,lw=1.2)=>{const z=symbol(id);z?maleStriche(g,z.d,x,y,r*1.18,farbe,lw):Staub.zeichne(g,AREA[id]||String(id),x,y,r,farbe,hell,lw)};

/* ==================== Showing it everywhere ==================== */
let gesetzt=new Set(),blatt=null;
const standard=()=>BEREICHE.join()===EIGEN.join();
/* The rules of css/arcane.css know the six by name and place. For any other list the same rules are written here. */
function regeln(){if(!document.adoptedStyleSheets)return;if(!blatt){if(standard())return;blatt=new CSSStyleSheet();document.adoptedStyleSheets=[...document.adoptedStyleSheets,blatt]}
 const A=':root[data-look=arkan] ';blatt.replaceSync(standard()?'':BEREICHE.map((b,i)=>`${A}:is([style*="${b}"],[data-axis^="p${i}-"],[data-axis="r${i}"]){--bf:var(--${b});--bd:var(--fkd-${nr(farben().get(b))});--mu:var(--mu${i});--mk:var(--mk${i});--mz:var(--mz${i})}
${A}.leg:not(.st-tl) li:not(.st-lk,.rb-ls)[style*="${b}"]::before{background:var(--mk) 50% 50%,var(--bd)}
${A}.bd-ra[style*="${b}"] .f{fill:url(#mu-p${i})}`).join('\n'))}
function werte(){const da=new Set();for(const[b,f]of farben()){if(EIGEN.includes(b)&&f==='c'+(EIGEN.indexOf(b)+1))continue;for(const[k,v]of[['--'+b,'--fk-'],['--m-'+b,'--fkm-']]){W.style.setProperty(k,`var(${v}${nr(f)})`);da.add(k)}}
 for(const k of gesetzt)if(!da.has(k))W.style.removeProperty(k);gesetzt=da;Muster.setze(BEREICHE.map(b=>muster().get(b)));regeln()}
/* Sectors beside the eye: the first half on the left, the rest on the right. Elements that are there already stay the same ones, so whoever listens to them keeps listening. */
const zwei=n=>String(n).padStart(2,'0');
function sektoren(){const T=$$('.fieldgrid .sect'),alt=new Map($$('.sector').map(e=>[e.dataset.sector,e])),n=BEREICHE.length,L=Math.ceil(n/2);
 const neu=BEREICHE.map((b,i)=>{let e=alt.get(b);if(!e){e=document.createElement('div');e.className='sector';e.setAttribute('role','button');e.tabIndex=0;e.setAttribute('aria-pressed','false');e.dataset.sector=b;
   set(e,h`<svg></svg> <div class="sname"><span></span><strong></strong></div><div class="snum"></div> <div class="cipher" aria-hidden="true"></div><div class="splot" aria-hidden="true"></div><div class="sdata"></div><span class="sphase" aria-hidden="true"></span>`)}
  e.style.setProperty('--k',`var(--${b})`);$('.sname span',e).textContent=zwei(i+1)+' / ';$('strong',e).textContent=AREA[b];
  let s;if(!symbol(b)&&UR.has(b))s=UR.get(b).cloneNode(true);else{const t=document.createElement('div');set(t,P.bzeichen(b,52));s=t.firstElementChild;/* The size comes from the sector */s.removeAttribute('width');s.removeAttribute('height')}
  if($('svg',e).outerHTML!==s.outerHTML)$('svg',e).replaceWith(s);return e});
 T.forEach((t,s)=>{const l=s?neu.slice(L):neu.slice(0,L);if(l.length!==t.children.length||l.some((e,i)=>t.children[i]!==e))t.replaceChildren(...l);/* --zn rows on both sides, so that they line up; --zs columns in the bar above a lens */t.style.setProperty('--zn',Math.max(3,L));t.style.setProperty('--zs',Math.max(1,l.length))});
 T[0].parentElement.classList.toggle('eng',n>7);$('#bereicheZ').textContent=BEREICHE.map((b,i)=>zwei(i+1)+' '+AREA[b]).join(', ')}
const lage=()=>JSON.stringify([BEREICHE,BEREICHE.map(b=>AREA[b]),...[farben,muster,zeichen].map(f=>[...f()])]);
/* As long as nothing differs from the six, nothing is touched and nothing is drawn twice */
let war=JSON.stringify([EIGEN,EIGEN.map(b=>ERSTE[b]),EIGEN.map((b,i)=>[b,'c'+(i+1)]),EIGEN.map((b,i)=>[b,i]),[]]);
P.hook('bereiche','',()=>{const n=lage();if(n===war)return;war=n;werte();sektoren();P.emit('bereiche-neu');Look.frisch()});

/* ==================== Sheet: all areas ==================== */
const zahl=b=>kids('').filter(g=>P.area(g)===b).length;
const eigen=b=>!EIGEN.includes(b);
/* A record without what goes without saying. An empty one is removed, so a plan that is back to the six looks like one that never had others. */
const satz=(b,p)=>{const r={...(rec('ar/'+b)||{}),...p};if(!eigen(b)){const i=EIGEN.indexOf(b);if(r.t===ERSTE[b])delete r.t;if(r.o===(i+1)*10)delete r.o;if(r.f==='c'+(i+1))delete r.f}for(const k in r)if(r[k]===undefined||r[k]===''||r[k]===null)delete r[k];return['ar/'+b,Object.keys(r).length?r:null]};
const folge=l=>l.map((b,i)=>[b,(i+1)*10]).filter(([b,o])=>{const v=rec('ar/'+b)?.o;return(v??(eigen(b)?null:(EIGEN.indexOf(b)+1)*10))!==o}).map(([b,o])=>satz(b,{o}));
let bl=null;
function auf(){bl=sheet({title:'Areas',cls:'bz-bl',onClose:()=>{bl=null},html:()=>{const n=BEREICHE.length,s=satzVon(),weg=EIGEN.filter(b=>rec('ar/'+b)?.weg),geaendert=recs('ar/').length||rec('o/ar'),dis=P.dis();
 return h`<p class="mut bz-hin">Every goal belongs to one area. Add your own, rename them and put them in the order you like. The number on the battlefield follows the order.</p>
 <button type="button" class="bz-satz" data-act="bz.saetze" data-k="bzs"${dis}><span class="bz-reihe">${BEREICHE.slice(0,6).map(b=>h`<i style="${P.col(b)}">${P.bzeichen(b,26)}</i>`)}</span><span><b>Symbols</b><small>${s?s.name:'Computed seals'}${s&&BEREICHE.some(b=>{const z=symbol(b);return z&&z.s!==s})?', some from other sets':''}</small></span><em>Choose</em></button>
 <ol class="bz-l">${BEREICHE.map((b,i)=>h`<li style="${P.col(b)}"><button type="button" class="bz-n" data-act="bz.ed" data-w="${b}" data-k="bzn${b}" aria-label="Edit ${AREA[b]}">${P.bzeichen(b,34)}<span><b>${AREA[b]}</b><small>${pl(zahl(b),'goal','goals')}</small></span></button>
  <button type="button" class="b klein bz-p" data-act="bz.hoch" data-w="${b}" data-k="bzh${b}" aria-label="Move ${AREA[b]} up"${i&&P.rw?'':h` disabled`}>↑</button><button type="button" class="b klein bz-p" data-act="bz.runter" data-w="${b}" data-k="bzr${b}" aria-label="Move ${AREA[b]} down"${i<n-1&&P.rw?'':h` disabled`}>↓</button></li>`)}</ol>
 ${P.zuviel.length?h`<p class="mt">${pl(P.zuviel.length,'more area does','more areas do')} not fit: ${P.zuviel.map(z=>z.t).join(', ')}. ${P.zuviel.length===1?'It came':'They came'} from another device. ${P.zuviel.length===1?'Its':'Their'} goals are shown under ${AREA[P.auffang()]} until you remove one of the areas above.</p>`:''}
 <div class="row mt"><button type="button" class="b pri" data-act="bz.neu" data-k="bzneu"${n>=MAXB||!P.rw?h` disabled`:''}>New area</button>${geaendert&&P.rw?h`<button type="button" class="b" data-act="bz.reset" data-k="bzreset">Reset</button>`:''}</div>
 ${n>=MAXB?h`<p class="mut mt">Twelve areas are the most. More rows would not fit beside the eye and on the battlefield, and their colors could no longer be told apart. Remove one to add another.</p>`:''}
 ${weg.length?h`<p class="mut mt">Removed: ${weg.map(b=>nameB(rec('ar/'+b).t)||ERSTE[b]).join(', ')}. ${weg.length===1?'It comes':'They come'} back with “Reset”.</p>`:''}`}})}
act('bz.auf',()=>auf());
const ruecke=(b,d)=>{const l=[...BEREICHE],i=l.indexOf(b),j=i+d;if(i<0||j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];save(folge(l),`${AREA[b]} moved ${d<0?'up':'down'}`,{quiet:true});
 /* At the edge the button that was pressed is switched off: then the other one gets the focus */
 setTimeout(()=>{const n=$(`[data-act="${d<0?'bz.hoch':'bz.runter'}"][data-w="${b}"]`);(n?.disabled?$(`[data-act="${d<0?'bz.runter':'bz.hoch'}"][data-w="${b}"]`):n)?.focus()},40)};
act('bz.hoch',b=>ruecke(b.dataset.w,-1));act('bz.runter',b=>ruecke(b.dataset.w,1));

/* ---------- One area ---------- */
let ed=null;
const wort=v=>v?`${v.n}${v.b?', '+v.b:''}`:'';
/* The form shows its state from ed, and only its parts are drawn again, so the name keeps the cursor */
function maske(){const e=ed,z=e.z&&e.z!=='siegel'?Symbole.von(e.z):null,s=satzVon(),F=farben(),name=nameB(e.t);
 set($('.bz-gross',e.b.el),z?symBild(z,112):e.id?siegelBild(e.id,112,name||AREA[e.id]):bild(pfad(siegel(name||'New area')),112));$('.bz-gross',e.b.el).style.setProperty('--c',`var(--fk-${nr(e.f)})`);
 $('.bz-was',e.b.el).textContent=z?`${wort(z)}. ${z.s.name}`:e.id&&!eigen(e.id)?'Seal':'Seal, computed from the name';
 const zf=P.fokus(e.b.el);set($('.bz-ton',e.b.el),TOENE.map((f,i)=>{const wer=[...F].find(([b,v])=>v===f&&b!==e.id)?.[0];return h`<label style="--c:var(--fk-${i+1})"><input type="radio" name="f" value="${f}" data-chg="bz.f"${e.f===f?h` checked`:''} aria-label="Color ${i+1}${wer?', used by '+AREA[wer]:''}"><i></i>${wer?h`<small aria-hidden="true">${P.bzeichen(wer,18)}</small>`:''}</label>`}));
 const l=s?s.z:[],wo=new Map([...zeichen()].filter(([b])=>b!==e.id).map(([b,z])=>[z,b]));
 set($('.bz-sy',e.b.el),h`${s?h`<div class="bz-gi" role="group" aria-label="Symbols of ${s.name}">${l.map(v=>{const w=s.id+':'+v.i,b=wo.get(w);return h`<button type="button" data-act="bz.z" data-w="${w}" data-k="bzz${w}" aria-pressed="${e.z===w}" aria-label="${wort(v)}${b?', used by '+AREA[b]:''}" data-tip="${wort(v)}${b?'\nUsed by '+AREA[b]:''}"${b?h` class="da"`:''}>${symBild(v,30)}</button>`})}</div>`:h`<p class="mut">Your areas use computed seals. Choose a set for all of them under “Symbols”, or a single symbol here.</p>`}
 <div class="row"><button type="button" class="b klein" data-act="bz.alle" data-k="bzalle">Any symbol…</button>${z?h`<button type="button" class="b klein" data-act="bz.z" data-w="siegel" data-k="bzsiegel">Use the seal</button>`:''}</div>`);zf()}
function form(id,fertig){if(!P.rw||id&&!Object.hasOwn(AREA,id))return;if(!id&&BEREICHE.length>=MAXB){toast('Twelve areas are the most.');return}
 const s=satzVon(),frei=()=>{if(!s)return'';const da=new Set([...zeichen().values()]);return[...s.z].sort((a,b)=>(a.i<6)-(b.i<6)||a.i-b.i).map(v=>s.id+':'+v.i).find(z=>!da.has(z))||''},r=id&&rec('ar/'+id);
 const e=ed={id:id||'',t:id?AREA[id]:'',f:id?farben().get(id):freierTon(),z:id?zeichen().get(id)||'':frei(),fertig,ok:false};e.alt=e.z;
 e.b=sheet({title:id?'Edit area':'New area',cls:'bz-fo',onClose:()=>{if(ed===e)ed=null;e.fertig?.(e.ok)},html:h`<form data-sub="bz.ok" class="bz-f"><div class="bz-kopf"><div class="bz-gross"></div><p class="mut bz-was"></p></div><div class="bz-teile">
 <label class="fe"><span>Name</span><input class="f" name="t" maxlength="${NAMB}" value="${e.t}" autocomplete="off" required data-inp="bz.t"></label><p class="bad" role="alert" data-fehler></p>
 <fieldset><legend>Color</legend><div class="bz-ton"></div></fieldset><fieldset><legend>Symbol</legend><div class="bz-sy"></div></fieldset></div>
 <div class="row bz-fuss"><button type="submit" class="b pri">${id?'Save':'Add area'}</button><button type="button" class="b" data-act="blatt.zu">Cancel</button>${id?h`<button type="button" class="b bad" data-act="bz.weg" data-w="${id}"${BEREICHE.length<2?h` disabled`:''}>Remove</button>`:''}</div></form>`});maske();if(!id&&!P.schmal())$('[name=t]',e.b.el).focus()}
act('bz.neu',()=>form());act('bz.ed',b=>form(b.dataset.w));
/* The computed seal follows the name while it is being typed */
inp('bz.t',e=>{if(!ed)return;ed.t=e.value;$('[data-fehler]',ed.b.el).textContent='';if(!ed.z||ed.z==='siegel')maske()});chg('bz.f',e=>{if(ed&&okF(e.value)){ed.f=e.value;maske()}});
act('bz.z',b=>{if(!ed)return;const z=b.dataset.w;ed.z=z==='siegel'||Symbole.von(z)?z:'';maske()});
sub('bz.ok',()=>{const e=ed;if(!e)return;const t=nameB(e.t),nein=m=>{$('[data-fehler]',e.b.el).textContent=m;$('[name=t]',e.b.el).focus()};if(!t)return nein('Please give the area a name.');
 /* Search, tables and imports know an area by its name */
 if(BEREICHE.some(b=>b!==e.id&&AREA[b].toLowerCase()===t.toLowerCase()))return nein(`There already is an area called “${t}”.`);
 if(e.id&&!Object.hasOwn(AREA,e.id)){toast('This area has been removed in the meantime.');e.b.close();return}
 if(!e.id&&BEREICHE.length>=MAXB){e.b.close();return toast('Twelve areas are the most.')}
 /* What a set gives anyway is only stored for own areas. Otherwise an area that came later on another device would take the same symbol. */
 const z=e.z===e.alt&&e.id?undefined:e.z==='siegel'&&!satzVon()?'':e.z||'';
 if(e.id){const o=satz(e.id,{t,f:e.f,...(z===undefined?{}:{z})});if(JSON.stringify(o[1])!==JSON.stringify(rec(o[0]))&&(o[1]||rec(o[0])))save([o],`${t} saved`)}
 else{const id=P.uid('b');e.ok=id;const max=Math.max(0,...BEREICHE.map((b,i)=>rec('ar/'+b)?.o??(eigen(b)?1e4:(EIGEN.indexOf(b)+1)*10)));save([['ar/'+id,{t,f:e.f,o:Math.min(max,9990)+10,m:freieForm(new Set(muster().values())),...(z?{z}:{})}]],`Area “${t}” added`)}
 e.b.close()});

/* ---------- Remove, reset ---------- */
/* Everything that belongs to an area: goals, and metrics and rules that name it. Goals keep the rest of what they are. */
const umzug=(von,nach)=>{const w=b=>typeof nach==='string'?nach:nach.get(b);return[...kids('').filter(g=>von.includes(P.area(g))).map(g=>[g.id,{...g,b:w(P.area(g))}]),...['m/','re/'].flatMap(p=>recs(p).filter(r=>von.includes(r.b)).map(({key,id,...r})=>[key,{...rec(key),b:w(r.b)}]))]};
async function weg(b){if(!P.rw||BEREICHE.length<2||!Object.hasOwn(AREA,b))return;const t=AREA[b],n=zahl(b),ziele=Object.fromEntries(BEREICHE.filter(x=>x!==b).map(x=>[x,AREA[x]]));let nach='';
 if(n){const w=await P.form({title:`Remove “${t}”`,text:`${pl(n,'goal belongs','goals belong')} to this area. Where should ${n===1?'it':'they'} go? “Undo” brings everything back.`,fields:[{id:'n',name:'Move to',type:'wahl',options:ziele,pflicht:true,std:b!=='leben'&&ziele.leben?'leben':Object.keys(ziele)[0],wide:true}],ok:'Move and remove',bad:true});if(!w)return;nach=w.n}
 else if(!await P.ask({title:`Remove “${t}”`,text:'No goal belongs to this area. “Undo” brings it back.',ok:'Remove',bad:true}))return;
 if(!Object.hasOwn(AREA,b)||BEREICHE.length<2)return;nach=Object.hasOwn(AREA,nach)&&nach!==b?nach:BEREICHE.find(x=>x!==b&&x==='leben')||BEREICHE.find(x=>x!==b);
 ed?.b.close();save([...umzug([b],nach),eigen(b)?['ar/'+b,null]:['ar/'+b,{...(rec('ar/'+b)||{}),weg:1}]],n?`“${t}” removed, ${pl(n,'goal','goals')} moved to ${AREA[nach]}`:`Area “${t}” removed`)}
act('bz.weg',b=>weg(b.dataset.w));
act('bz.reset',async()=>{const l=BEREICHE.filter(eigen),n=l.reduce((a,b)=>a+zahl(b),0),text='Career, Degrees, Visibility, Money, My projects and Life come back with their names, colors, order and seals.'+(l.length?` ${pl(l.length,'own area is','own areas are')} removed: ${l.map(b=>AREA[b]).join(', ')}.`:'')+' “Undo” brings everything back.';let nach='leben';
 if(n){const w=await P.form({title:'Reset areas',text:`${text} Where should the ${pl(n,'goal','goals')} of your own areas go?`,fields:[{id:'n',name:'Move to',type:'wahl',options:ERSTE,pflicht:true,std:'leben',wide:true}],ok:'Reset',bad:true});if(!w)return;nach=w.n}
 else if(!await P.ask({title:'Reset areas',text,ok:'Reset',bad:true}))return;
 if(!Object.hasOwn(ERSTE,nach))nach='leben';save([...umzug(BEREICHE.filter(eigen),nach),...recs('ar/').map(r=>[r.key,null]),...(rec('o/ar')?[['o/ar',null]]:[])],'Areas reset')});

/* ==================== Sheet: sets of symbols ====================
   Two uses: choose a set for all areas (radio buttons, so the arrow keys walk through the sets and every one is shown on the person's own areas at once),
   or a single symbol out of all sets. A row draws its symbols only when it comes into view. */
let br=null;
const nurText=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const suchText=s=>s._q??=nurText([s.name,Symbole.GRUPPEN[s.gruppe],s.text,...s.z.map(v=>v.n+' '+v.b)].join(' '));
/* The first six areas of the planner, drawn once for the row of the computed seals */
const ersteReihe=()=>EIGEN.map(b=>h`<i>${siegelBild(b,24)}</i>`);
function reihen(){const q=nurText(br.q).trim().split(/\s+/).filter(Boolean),ein=br.ein;let n=0;
 const l=Object.entries(Symbole.GRUPPEN).map(([g,name])=>{const m=Symbole.SETS.filter(s=>s.gruppe===g&&q.every(w=>suchText(s).includes(w)));n+=m.length;return m.length?h`<h3>${name}</h3>${m.map(s=>ein?h`<section class="bz-zs"><b>${s.name}</b><small>${s.text}</small><div class="bz-gi" data-satz="${s.id}" data-alle="1" style="min-height:${Math.ceil(s.z.length/6)*44}px"></div></section>`
  :h`<label class="bz-zs"><input type="radio" name="satz" value="${s.id}" data-chg="bz.satz"${br.s===s.id?h` checked`:''}><b>${s.name}</b><small>${s.text}</small><span class="bz-zwoelf" data-satz="${s.id}"></span></label>`)}`:''});
 return h`${!ein&&!q.length?h`<label class="bz-zs"><input type="radio" name="satz" value="" data-chg="bz.satz"${br.s?'':h` checked`}><b>Computed seals</b><small>What the planner starts with. The six areas have drawn seals, an own area gets one computed from its name: its letters as a path over a magic square.</small><span class="bz-zwoelf">${ersteReihe()}</span></label>`:''}${l}${n?'':h`<p class="mut">${Symbole.SETS.length?'No set matches your search.':'There are no sets here yet.'}</p>`}`}
function zeige(){const w=$('.bz-sl',br.b.el);br.io?.disconnect();set(w,reihen());br.io=new IntersectionObserver(l=>{for(const e of l)if(e.isIntersecting){br?.io.unobserve(e.target);male(e.target)}},{root:br.b.el.querySelector('.bi'),rootMargin:'300px'});for(const e of $$('[data-satz]',w))br.io.observe(e)}
function male(e){const s=Symbole.set(e.dataset.satz);if(!s)return;const alle=e.dataset.alle;e.style.minHeight='';set(e,s.z.slice(0,alle?99:12).map(v=>alle?h`<button type="button" data-act="bz.nimm" data-w="${s.id+':'+v.i}" aria-label="${wort(v)}" data-tip="${wort(v)}">${symBild(v,30)}</button>`:h`<i data-tip="${wort(v)}">${symBild(v,24)}</i>`))}
/* The person's own areas with the set that is chosen right now */
function vorschau(){const s=br.s?Symbole.set(br.s):null,m=verteile(s);set($('.bz-vor',br.b.el),h`<div class="bz-vt"><b>${s?s.name:'Computed seals'}</b>${s?.quelle?h`<small>${s.art==='computed'?'Computed: ':'After '}${s.quelle}</small>`:''}</div><ul>${BEREICHE.map(b=>{const z=m.get(b),v=z&&Symbole.von(z);return h`<li style="${P.col(b)}">${v?symBild(v,56):siegelBild(b,56)}<span>${AREA[b]}</span></li>`})}</ul><button type="button" class="b pri" data-act="bz.nutze"${!P.rw||(br.s||'')===(satzVon()?.id||'')&&!recs('ar/').some(r=>r.z&&Symbole.von(r.z)?.s.id!==br.s)?h` disabled`:''}>${s?'Use this set':'Use the seals'}</button>`)}
function browser(ein,fertig){br={q:'',s:satzVon()?.id||'',ein,fertig};const x=br;br.b=sheet({title:ein?'Any symbol':'Symbols',wide:true,cls:'bz-br'+(ein?' ein':''),onClose:()=>{x.io?.disconnect();if(br===x)br=null},
  html:h`<div class="bz-zwei"><div class="bz-li"><div class="bz-su"><input class="f" type="search" placeholder="Search sets and symbols" aria-label="Search sets and symbols" data-inp="bz.q"></div>${ein?h`<p class="mut mt">Symbols of one set belong together. A single one from another set can still be the right one for you.</p>`:''}<div class="bz-sl"${ein?'':h` role="radiogroup" aria-label="Sets of symbols"`}></div></div>${ein?'':h`<div class="bz-vor" aria-live="polite"></div>`}</div>`});zeige();if(!ein){vorschau();if(br.s)$('.bz-sl input:checked',br.b.el)?.closest('label').scrollIntoView({block:'center'})}}
act('bz.saetze',()=>browser(false));act('bz.alle',()=>browser(true));
inp('bz.q',e=>{if(!br)return;br.q=e.value;clearTimeout(br.t);br.t=setTimeout(()=>{if(br)zeige()},90)});
chg('bz.satz',e=>{if(!br)return;br.s=Symbole.set(e.value)?e.value:'';vorschau()});
act('bz.nimm',b=>{const z=b.dataset.w;br?.b.close();if(ed&&Symbole.von(z)){ed.z=z;maske()}});
/* A set replaces what single areas had chosen before. The six follow the set by themselves, own areas store their symbol, so it stays when others come or go. */
act('bz.nutze',()=>{if(!br||!P.rw)return;const s=br.s?Symbole.set(br.s):null,m=verteile(s),ops=[['o/ar',s?{...(rec('o/ar')||{}),set:s.id}:null]];
 for(const b of BEREICHE){const z=s&&(eigen(b)||m.get(b)!==s.id+':'+EIGEN.indexOf(b))?m.get(b)||'':'',o=satz(b,{z});if(JSON.stringify(o[1])!==JSON.stringify(rec(o[0])))ops.push(o)}
 br.b.close();save(ops.filter(([k,n])=>n||rec(k)),s?`Symbols: ${s.name}`:'Symbols: computed seals')});

/* ==================== Ways to get here ==================== */
/* Beside the filter for areas, so it is there in every view that has one. On the phone it is in the menu of the view and in the sheet “Filter”. */
P.filter({fn:'',id:'bz',test:()=>true,html:()=>h`<button type="button" class="b" data-act="bz.auf">Areas</button>`});
P.cmd({fn:'',name:'Areas: add, rename, order',run:()=>auf()});P.cmd({fn:'',name:'New area',run:()=>form()});P.cmd({fn:'',name:'Symbols for the areas',run:()=>browser(false)});
P.hook('hn-menue','',()=>P.VIEW[S.v]?.gr==='plan'||S.v==='schlachtfeld'?[{name:'Areas',sub:AREA&&BEREICHE.map(b=>AREA[b]).slice(0,3).join(', ')+' …',run:auf}]:[]);
/* Entry form: the sign beside the field, and a new area as its last choice */
P.slot('bereich-wahl','',()=>P.rw&&BEREICHE.length<MAXB?h`<option value="+">New area…</option>`:'');
{const f=$('#e-b'),z=$('#e-bz');let war='';const zeig=()=>{const b=Object.hasOwn(AREA,f.value)?f.value:P.auffang();z.style.cssText=P.col(b);set(z,P.bzeichen(b,30))};
 f.addEventListener('change',()=>{if(f.value!=='+'){war=f.value;zeig();return}f.value=war&&[...f.options].some(o=>o.value===war)?war:P.auffang();const b=f.value;form('',id=>{if(id&&Object.hasOwn(AREA,id)){set(f,h`${P.bOpt(id)}${P.slots('bereich-wahl')}`);f.value=id}else f.value=b;war=f.value;zeig()})});
 new MutationObserver(()=>{if($('#ed').open){war=f.value;zeig()}}).observe($('#ed'),{attributes:true,attributeFilter:['open']});
 /* An undo or another device can change the list while the form is open: what is chosen there stays chosen */
 P.hook('bereiche-neu','',()=>{if(!$('#ed').open)return;const v=f.value;set(f,h`${P.bOpt(v)}${P.slots('bereich-wahl')}`);f.value=v;if(!f.value)f.value=P.auffang();zeig()})}

P.mod.bereiche={auf,form,weg,browser,verteile,farben,muster,zeichen,freierTon,TOENE,satz};
}
