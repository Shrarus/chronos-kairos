'use strict';
/* ==================== Phone: bar at the bottom, back button, two fingers, keyboard ====================
   The bar is the same as on a computer (#tabs), css/phone.css puts it at the bottom edge. What does not fit there is in the “More” sheet. */
{
const{$,$$,h}=P,R=document.documentElement;
const klein=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)'),FLACH=matchMedia('(max-height:500px) and (max-width:1199px) and (orientation:landscape)');
/* The group comes first in the list on phones, see features.js */
P.group('handy','Phone','What only makes sense on a phone. Applies to this device only.');
/* Two sections on the left of the plus, three on the right. If the Mission Board is switched off, the AI takes the place that becomes free, and without the AI the forecast. */
const imBalken=()=>{const l=bereiche().map(n=>n.id);return new Set(['schlachtfeld','missionen','heute','plan',...(l.includes('missionen')?[]:[l.includes('ki')?'ki':'strategie'])])};
const bereiche=()=>Object.values(P.NAV).filter(n=>P.views(n.id).length),zahl=i=>P.sum(P.hooks('zahl:'+i),f=>f());
const rest=()=>{const u=imBalken();return bereiche().filter(n=>!u.has(n.id))};
const hier=()=>P.VIEW[P.S.v]?.gr;
/* The one button for something new. Order and place come from css/phone.css. */
P.slot('tabs','',()=>h`<button type="button" id="hn-plus" data-act="hn.neu" aria-label="Add new"></button>`);
P.slot('tabs','',()=>{const l=rest(),n=P.sum(l,z=>zahl(z.id)),an=!hier()||l.some(z=>z.id===hier());return h`<button type="button" id="hn-mehr" data-act="hn.mehr" aria-haspopup="dialog" aria-pressed="${an}">More${n?h` <span class="nz">${n>99?'99+':n}</span>`:''}</button>`});
const sig=e=>e?getComputedStyle(e).getPropertyValue('--sig').trim():'';
let blatt=null;
P.act('hn.mehr',()=>{
 const wert=s=>$(s)?.textContent.trim()||'',knopf=(ziel,t,u='',aus=false)=>h`<button type="button" data-act="hn.tu" data-w="${ziel}" style="--sig:${sig($(ziel))}"${aus?h` disabled`:''}><span>${t}${u?h`<small>${u}</small>`:''}</span></button>`;
 blatt=P.sheet({title:'More',cls:'hn-blatt',onClose:()=>{blatt=null},html:()=>h`<p class="hn-name">ChronOS <b>Kairos</b></p><div class="hn-g">${rest().map(z=>{const n=zahl(z.id);return h`<button type="button" data-act="hn.zu" data-w="${z.id}" style="--sig:${sig($(`#tabs [data-nav="${z.id}"]`))}"${z.id===hier()?h` aria-current="page"`:''}>${z.name}${n?h` <span class="nz">${n>99?'99+':n}</span>`:''}</button>`})}</div>
 <div class="hn-g">${P.grob?h`<button type="button" class="hn-kn" data-act="hn.kann"><span>What the phone can do<small>Gestures, voice, widgets, saving power</small></span></button>`:''}${knopf('#opt','Features','Turn on and off')}${knopf('#mem','Storage',$('#mem').dataset.tip||wert('#sync'))}${knopf('#lk','Look',wert('#lk').replace(/^Look: /,''))}${knopf('#mv','Motion',/ on$/.test(wert('#mv'))?'Is on':'Is off')}${knopf('#undo','Undo',P.undo.at(-1)?.label||'Nothing to undo',!P.undo.length)}</div>`})});
/* What the phone can do: the touches first, then everything the group "Phone" offers here, each with its switch and a way to try it */
const GRIFF=[['Hold a title','Opens everything you can do with this entry.'],['Hold a row','Selects several entries in Goals, Table and Free list.','mehrfach'],['Hold a card','Picks it up, on the board and in the calendar. Drop it on a column or a day.'],['Drag a window down','Closes it.'],['Tap the open tab again','Back to the top of the page.']];
const kannZeigen=()=>P.sheet({title:'What the phone can do',cls:'hn-blatt hn-kann',html:()=>{const vorn=['wischen','blaettern','ziehsync'],rg=f=>vorn.includes(f.id)?vorn.indexOf(f.id):f.id==='akku'?99:50,l=Object.values(P.FN).filter(f=>f.gr==='handy').sort((a,b)=>rg(a)-rg(b));
 return h`${P.mod.system?.kannSprechen?.()?h`<div class="hn-gr"><b>Hold the plus</b><p>Say what is to be done. The words land in the line, you add them with a tap.</p></div>`:''}${GRIFF.filter(g=>!g[2]||P.on(g[2])).map(([t,x])=>h`<div class="hn-gr"><b>${t}</b><p>${x}</p></div>`)}${l.map(P.mod.optionen.zeile)}<p class="mut mt">All of it is also under Features, Phone. Each switch applies only to this device.</p>`}});
P.act('hn.kann',b=>{b.closest('dialog')?.close();kannZeigen()});if(P.grob)P.cmd({name:'What the phone can do',run:kannZeigen});
P.act('hn.zu',b=>{const t=$(`#tabs [data-nav="${b.dataset.w}"]`);blatt?.close();t?.click()});
P.act('hn.tu',b=>{const z=b.dataset.w;/* Look and motion can be cycled through here, everything else leads on */if(z!=='#lk'&&z!=='#mv')blatt?.close();$(z)?.click();blatt?.neu()});

/* ---- Power saving ---- Automatic: the app reports the battery saver, a browser at least the level of the battery. */
P.fn({id:'akku',gr:'handy',name:'Save power',text:'Backdrop, map and lenses stand still while power is short. Nothing else changes.',std:true,local:true,opts:[{id:'wann',name:'When',type:'wahl',std:'auto',options:{auto:'When the phone saves power or the battery is below 15 %',immer:'Always'}}]});
{let app=false,leer=false;const sparen=()=>Look.sparen(P.on('akku')&&(P.opt('akku.wann')==='immer'||app||leer));
 Programm.vom?.('sparsam',e=>{app=!!e?.an;sparen()});navigator.getBattery?.().then(b=>{const f=()=>{leer=!b.charging&&b.level<=.15;sparen()};b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f);f()},()=>{});P.hook('fn','',sparen);P.hook('start','',sparen)}

/* ---- Sheets from below ----
   P.mod.handy.blatt(el,{stufen:[.18,.55,.95],stufe:0,onStufe(i,px),…}) makes an element a sheet that can be dragged: at the lower edge, above the bar, with a handle.
   Steps are parts of the free height (at most 1) or pixels. The element itself scrolls, or the one inside named by “innen”, and only at the highest step.
   kopf: selector of the part that can also be dragged with the mouse and swiped sideways   onQuer(1|-1): swiped sideways on it, 1 is to the next
   onZug(px): visible height while it moves   onZu(): dragged out at the bottom. Without onZu it stays at the lowest step.
   Returns {stufe(i) sets, without i it tells, hoehe() visible pixels, neu() after a change of size or steps (neu(true) glides there), zu() turns it back into an ordinary element}.
   Sideways (flat screen) it rests: class and position go, and the ordinary styles of the element apply.
   eigen: the element keeps its own place (its styles say where the lower edge is). Then only --blatt (visible height in pixels) and data-stufe are set, parts count from the height of the positioned parent.
   rollt: from this step on the content scrolls by itself, normally only at the highest */
const RM=matchMedia('(prefers-reduced-motion:reduce)'),bewegt=()=>R.dataset.mv!=='aus'&&!RM.matches,hoch=()=>klein.matches&&!FLACH.matches;
const unten=()=>parseFloat(getComputedStyle($('#oben')).getPropertyValue('--hn-frei'))||($('#tabs').getBoundingClientRect().top>innerHeight/2?innerHeight-$('#tabs').getBoundingClientRect().top:0);
/* What a finger does there must not move the sheet */
const EIGEN='input[type=range],textarea,select,[data-zieh],canvas,[data-scroll],.scroll',quer=(e,bis)=>{for(;e&&e!==bis;e=e.parentElement)if(e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true;return false};
function bogen(el,o={}){
 const m={stufen:[.18,.55,.95],stufe:0,...o};let i=m.stufe,H=0,P0=[],y=0,an=false,zug=null,weg=false,lauf=0;
 const griff=document.createElement('button');griff.type='button';griff.className='hn-griff';
 const rolle=()=>m.innen&&$(m.innen,el)||el,oben=()=>i===P0.length-1,frei=()=>i>=(m.rollt??P0.length-1);
 const mess=()=>{const f=m.eigen?(el.offsetParent||el.parentElement).clientHeight:innerHeight-unten();P0=(typeof m.stufen==='function'?m.stufen():m.stufen).map(s=>Math.round(Math.min(f,s>1?s:s*f))).sort((a,b)=>a-b);H=P0[P0.length-1]};
 const lege=(px,gleit)=>{if(m.eigen){cancelAnimationFrame(lauf);const a=y,t0=performance.now(),setz=v=>{y=v;el.style.setProperty('--blatt',Math.round(v)+'px');m.onZug?.(v)},geh=()=>{const t=Math.min(1,(performance.now()-t0)/240);setz(a+(px-a)*(1-(1-t)**3));if(t<1)lauf=requestAnimationFrame(geh)};gleit&&bewegt()&&a?geh():setz(px);return}
  y=px;el.style.transition=gleit&&bewegt()?'transform .26s cubic-bezier(.2,.8,.2,1)':'none';el.style.transform=`translate3d(0,${Math.round(H-px)}px,0)`;m.onZug?.(px)};
 const zeig=(gleit=true)=>{i=P.clamp(i,0,P0.length-1);if(!m.eigen)el.style.height=H+'px';el.dataset.stufe=i;el.classList.toggle('voll',frei());if(!frei())rolle().scrollTop=0;griff.setAttribute('aria-label',oben()&&P0.length>1?'Make the panel smaller':'Make the panel larger');griff.setAttribute('aria-expanded',i>0);lege(P0[i],gleit);if(!m.eigen)R.style.setProperty('--hn-bogen',P0[i]+'px')};
 const setz=(n,gleit)=>{const a=i;i=P.clamp(n,0,P0.length-1);zeig(gleit);if(a!==i){m.onStufe?.(i,P0[i]);eckig()}};
 const dran=()=>{if(an&&el.firstElementChild!==griff)el.prepend(griff)};
 const lage=g=>{if(weg)return;const soll=hoch();if(soll&&!an){an=true;el.classList.add('hn-bogen');el.classList.toggle('eigen',!!m.eigen);dran()}else if(!soll&&an){an=false;ab()}if(an){mess();zeig(g===true)}};
 const ab=()=>{cancelAnimationFrame(lauf);griff.remove();el.classList.remove('hn-bogen','voll','zieht-blatt','eigen');delete el.dataset.stufe;for(const k of['transform','transition','height'])el.style[k]='';el.style.removeProperty('--blatt');y=0;R.style.removeProperty('--hn-bogen')};
 const los=(x,yy,ziel,art)=>{zug={x,y:yy,t:performance.now(),ly:yy,v:0,s:y,ziel,art,kopf:!!ziel.closest('.hn-griff'+(m.kopf?','+m.kopf:'')),nur:0}};
 /* true: the sheet follows the finger */
 const zieh=(x,yy)=>{const z=zug,dx=x-z.x,dy=yy-z.y;if(!z.nur){if(Math.hypot(dx,dy)<6)return false;
   if(Math.abs(dx)>Math.abs(dy)*1.2)z.nur=z.kopf&&m.onQuer?3:2;else z.nur=!z.kopf&&(z.ziel.closest(EIGEN)||frei()&&(dy<0||rolle().scrollTop>0))?2:1;if(z.nur===1){z.y=yy;el.classList.add('zieht-blatt')}}
  if(z.nur===3){z.dx=dx;return true}if(z.nur!==1)return false;
  const t=performance.now(),d=t-z.t;if(d>0){z.v=.6*z.v+.4*(z.ly-yy)/d;z.t=t;z.ly=yy}
  let px=z.s+z.y-yy;if(px>H)px=H+(px-H)*.15;const min=P0[0];if(px<min&&!m.onZu)px=min-(min-px)*.25;lege(px,false);return true};
 const aus=()=>{const z=zug;zug=null;if(!z)return;el.classList.remove('zieht-blatt');if(z.nur===3){if(Math.abs(z.dx)>50)m.onQuer(z.dx<0?1:-1);return}if(z.nur!==1)return;
  const v=performance.now()-z.t>90?0:z.v;/* where the swing would carry it */const w=y+v*180;let n=P0.reduce((b,h,k)=>Math.abs(h-w)<Math.abs(P0[b]-w)?k:b,0);
  if(Math.abs(v)>.45){n=v>0?P0.findIndex(h=>h>y+4):P0.findLastIndex(h=>h<y-4);if(n<0)n=v>0?P0.length-1:m.onZu?-1:0}else if(m.onZu&&y<P0[0]*.6)n=-1;
  if(n<0){m.onZu();return}if(n!==i)P.mod.handy.spuere('tick');setz(n)};
 const ts=e=>{if(!an||e.touches.length>1){zug=null;return}const t=e.touches[0];if(quer(e.target,el))return;los(t.clientX,t.clientY,e.target,'t')},tm=e=>{if(!zug||zug.art!=='t')return;const t=e.touches[0];if(zieh(t.clientX,t.clientY)&&e.cancelable)e.preventDefault()};
 const pd=e=>{if(!an||e.pointerType==='touch'||e.button)return;if(!e.target.closest('.hn-griff'+(m.kopf?','+m.kopf:'')))return;los(e.clientX,e.clientY,e.target,'m')},pm=e=>{if(zug?.art==='m')zieh(e.clientX,e.clientY)};
 let still=0;const pu=()=>{if(zug?.art==='m'){if(zug.nur)still=performance.now();aus()}},te=()=>{if(zug?.nur)still=performance.now();aus()};
 /* The tap after a drag does not count */
 const kl=e=>{if(performance.now()-still<60){e.preventDefault();e.stopPropagation()}};
 griff.onclick=()=>setz(oben()?0:i+1);
 el.addEventListener('touchstart',ts,{passive:true});el.addEventListener('touchmove',tm,{passive:false});el.addEventListener('touchend',te);el.addEventListener('touchcancel',te);
 el.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);el.addEventListener('click',kl,true);
 /* Whoever moves into the hidden part with the keyboard sees it */
 const fi=e=>{if(!an||oben()||e.target===griff||!e.target.matches(':focus-visible'))return;if(e.target.getBoundingClientRect().bottom>innerHeight-unten())setz(P0.length-1)};el.addEventListener('focusin',fi);
 const mo=new MutationObserver(dran);mo.observe(el,{childList:true});addEventListener('resize',lage);lage();
 return{el,stufe(n,gleit=true){if(n===undefined)return i;if(an)setz(n,gleit);else i=n;return i},hoehe:()=>an?y:0,neu:lage,
  zu(){if(weg)return;weg=true;mo.disconnect();removeEventListener('resize',lage);removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);el.removeEventListener('touchstart',ts);el.removeEventListener('touchmove',tm);el.removeEventListener('touchend',te);el.removeEventListener('touchcancel',te);el.removeEventListener('pointerdown',pd);el.removeEventListener('click',kl,true);el.removeEventListener('focusin',fi);if(an){an=false;ab()}}}}

/* ==================== Frame ====================
   One app bar: name of the view (opens the views of this section), search, storage, menu. One button for something new in the middle of the bar below.
   What a view has in its head besides its main button goes to the menu, its name to the app bar. The desktop does not know any of this. */
const S=P.S,ansicht=()=>P.VIEW[S.v]||{},stell=(q,v)=>{const e=$(q);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
/* .hn-da on a button of a head: stays there. .hn-m anywhere in a view: goes to the menu */
const KOPF=':is(#view>.kopf:first-child,#view>:first-child>.kopf:first-child)',INS=`${KOPF}>.row:not(.rb-nv)>.b:not(.pri,.hn-da),${KOPF}>.b:not(.pri,.hn-da),#view>#ex .b,#view>.seg:first-child>:is([data-all],[data-act="bd.wahl"]),#view .hn-m`;
const kurzName=b=>(b.getAttribute('aria-label')||b.textContent).replace(/\s+/g,' ').trim();
let erkl='',war='';
function kopf(){
 const V=ansicht(),b=$('#hn-titel');if(!klein.matches)return;$('b',b).textContent=V.name||'';b.setAttribute('aria-label',(V.name||'')+', other views');b.disabled=!V.gr;
 /* What the view explains about itself is shown the first two times, later behind its name */
 const neu=war!==S.v,B=S.hnB=S.hnB||{};if(neu){war=S.v;R.classList.remove('hn-ab');B[S.v]=Math.min(9,(B[S.v]||0)+1);P.keep()}
 const k=$(KOPF),t=k&&$(':scope>h2',k),p=k&&$(':scope>p.mut:not(.hn-da)',k);if(t&&!t.children.length)t.classList.add('hn-weg');
 erkl=p?p.textContent.trim():'';if(p&&B[S.v]>2)p.classList.add('hn-weg');
 for(const e of $$(INS))e.classList.add('hn-weg');
 /* Rows and heads that are empty now take no space */
 for(const e of $$(`${KOPF}>.row,#view>#ex,#view>.seg:first-child,${KOPF}`))e.classList.toggle('hn-weg',![...e.children].some(c=>!c.classList.contains('hn-weg')&&c.getClientRects().length));
 /* A row of choices that is wider than the screen shows the chosen one */
 for(const s of $$('#view .seg'))if(s.scrollWidth>s.clientWidth+4){const b=$('[aria-pressed=true]',s);if(b)s.scrollLeft=b.offsetLeft-(s.clientWidth-b.offsetWidth)/2}
 chips()}
P.hook('draw','',kopf);
/* In an entry the lower edge holds only Save and Cancel. A new entry below it and Delete stand at the end of the form. */
const edPlatz=()=>{const s=$('#e-sub'),d=$('#e-del');if(klein.matches){let z=$('#hn-ed2');if(!z){z=document.createElement('div');z.id='hn-ed2';z.className='wide row';$('#shift').after(z)}z.append(s,d)}else $('#edf .fuss').append(s,d)};klein.addEventListener('change',edPlatz);edPlatz();
/* An empty date field says so instead of showing mm/dd/yyyy */
if(P.grob){let dran=false;const leer=()=>{if(dran)return;dran=true;requestAnimationFrame(()=>{dran=false;for(const e of $$('input[type=date],input[type=time]'))e.classList.toggle('hn-leer',!e.value)})};
 new MutationObserver(leer).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});for(const n of['input','change','focusout'])document.addEventListener(n,leer);leer()}
/* The goal strip lies above the page on the desktop. On the phone it stands under the views of Today and Goals and scrolls away. */
const leistePlatz=()=>{const l=$('#leiste');klein.matches?$('#sub').after(l):$('#oben').append(l)};klein.addEventListener('change',leistePlatz);leistePlatz();
P.act('hn.sicht',()=>{const V=ansicht(),n=P.NAV[V.gr];if(!n)return;
 P.sheet({title:n.name,cls:'hn-blatt',html:h`<div class="hn-l">${P.views(V.gr).map(i=>h`<button type="button" data-act="hn.auf" data-w="${i}"${i===S.v?h` aria-current="page"`:''}>${P.VIEW[i].name}</button>`)}</div>${erkl?h`<p class="mut hn-erk"><b>${V.name}</b> ${erkl}</p>`:''}`})});
P.act('hn.auf',b=>{b.closest('dialog').close();P.go(b.dataset.w)});
P.act('hn.neu',()=>{if(P.rw)$('#new').click()});
/* Held down it listens, in the app. Tapped it opens the line. */
{let t=0,lang=0;const los=e=>{const b=e.target.closest?.('#hn-plus');clearTimeout(t);if(!b||!P.rw||!P.mod.system?.kannSprechen?.())return;t=setTimeout(()=>{lang=performance.now();P.mod.handy.spuere('schwer');P.mod.bedienung.sprich()},420)};
 const T=$('#tabs');T.addEventListener('pointerdown',los);for(const n of['pointerup','pointercancel','pointerleave'])T.addEventListener(n,()=>clearTimeout(t));T.addEventListener('contextmenu',e=>e.preventDefault());
 T.addEventListener('click',e=>{if(performance.now()-lang<900&&e.target.closest('#hn-plus')){e.stopPropagation();e.preventDefault()}},true)}
P.act('hn.sync',()=>$('#mem').click());
P.act('hn.suche',()=>{if(P.on('befehle'))P.mod.bedienung.palAuf('such');else{if(!ansicht().filter)P.go('ziele');setTimeout(()=>{scrollTo(0,0);$('#q').focus()},60)}});
/* Menu of the view: its own buttons from the head, then what other modules add: P.hook('hn-menue',feature,()=>[{name,sub,run}]) */
let men=[];
P.act('hn.menue',()=>{
 men=[...$$(INS).map(b=>{const t=kurzName(b);return{name:t,aus:b.disabled,run:()=>($$(INS).find(z=>kurzName(z)===t)||b).click()}}),...P.hooks('hn-menue').flatMap(f=>f()||[])];
 const u=P.undo.at(-1);men.push({name:'Undo',sub:u?.label||'Nothing to undo',aus:!u,run:()=>P.doUndo()});
 P.sheet({title:ansicht().name,cls:'hn-blatt menue',html:h`<div class="hn-l">${men.map((m,i)=>h`<button type="button" data-act="hn.mtu" data-w="${i}"${m.aus?h` disabled`:''}><span>${m.name}${m.sub?h`<small>${m.sub}</small>`:''}</span></button>`)}</div>`})});
P.act('hn.mtu',b=>{b.closest('dialog').close();men[+b.dataset.w]?.run()});

/* ---- Filters ---- In the view there is only the search line and what is active. The fields themselves move into the sheet and back, so there is only one of each. */
let fiB=null,chl=[];
function chips(){
 chl=[];if(P.AREA[S.a])chl.push([P.AREA[S.a],()=>stell('#fa','')]);if(S.y)chl.push([S.y,()=>stell('#fy','')]);if(S.p)chl.push(['With parked',()=>{$('#fp').click()}]);
 for(const f of P.aktiv(P.FILTER)){const c=f.chip?.();if(c)chl.push(c)}
 const n=chl.length,c=$('#hn-chips'),b=$('#hn-fb');b.textContent=n?`Filter ${n}`:'Filter';b.classList.toggle('an',n>0);b.setAttribute('aria-label',n?`Filter, ${n} active`:'Filter');
 c.hidden=!n;P.set(c,chl.map(([t],i)=>h`<button type="button" class="chip" data-act="hn.chip" data-w="${i}" aria-label="Remove filter ${t}">${t}</button>`));fiNeu()}
P.act('hn.chip',b=>chl[+b.dataset.w]?.[1]());
function fiNeu(){if(!fiB)return;const e=fiB.el,f=P.fokus(e),wahl=(a,l,w)=>l.map(([k,t,c])=>h`<button type="button" class="chip" data-act="${a}" data-w="${k}" data-k="${a}${k}" aria-pressed="${String(w)===k}"${c?h` style="--c:var(--${c})"`:''}>${c?P.bzeichen(c,18,true)||h`<i></i>`:''}${t}</button>`);
 P.set($('.hn-fa',e),h`<h3>Area</h3><div class="chips">${wahl('hn.fa',[['','All'],...Object.entries(P.AREA).map(([k,t])=>[k,t,k])],S.a||'')}</div><h3>Period</h3><div class="chips">${wahl('hn.fy',[['','All years'],...P.YRS.map(y=>[y,y])],S.y||'')}</div><h3>Also</h3>`);
 const m=P.items().filter(x=>x.p&&!P.kids(x.id).length&&P.passt(x)).length;P.set($('.hn-fuss',e),h`<button type="button" class="b" data-act="hn.fnull"${chl.length||S.q?'':h` disabled`}>Reset</button><button type="button" class="b pri" data-act="blatt.zu">Show ${P.pl(m,'step','steps')}</button>`);f()}
P.act('hn.fa',b=>stell('#fa',b.dataset.w));P.act('hn.fy',b=>stell('#fy',b.dataset.w));
P.act('hn.fnull',()=>{for(const c of chl)c[1]();S.q=$('#q').value='';P.later()});
P.act('hn.filter',()=>{const F=$('#filter'),l=[$('#fx'),$('#fp').closest('label')];
 fiB=P.sheet({title:'Filter',cls:'hn-fi',html:h`<div class="hn-fa"></div><div class="hn-fx"></div><div class="hn-fuss"></div>`,onClose:()=>{fiB=null;for(const e of l)F.insertBefore(e,$('#hn-chips'))}});$('.hn-fx',fiB.el).append(...l);fiNeu()});

/* ---- The app bar leaves while reading on and comes back with the first move up ---- */
{let y0=0,von=0,ri=0;addEventListener('scroll',()=>{if(!klein.matches||document.body.classList.contains('atWar'))return;const y=Math.max(0,scrollY),d=y-y0;if(!d)return;if(Math.sign(d)!==ri){ri=Math.sign(d);von=y0}y0=y;
  const ab=R.classList.contains('hn-ab');if(ab?y<60||von-y>14:y>90&&y-von>26)R.classList.toggle('hn-ab',!ab)},{passive:true});
 $('#hn-bar').addEventListener('focusin',()=>R.classList.remove('hn-ab'))}
/* The place that is open already: a tap on it goes to the top */
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-nav][aria-pressed=true]');if(b&&klein.matches&&scrollY>40){e.stopPropagation();e.preventDefault();scrollTo({top:0,behavior:bewegt()?'smooth':'auto'})}},true);

/* ---- Windows from below ---- On the phone every window sits at the lower edge. Dragging it down closes it, from its head or when its content is at the top. */
const FEST='#anfang,.hz-fokus',ROLLT='.bi,#edf,#cfgf,.warbody';
/* The way out: glides down, then the same as the back button */
function hinaus(d,vonY=0){const zu=()=>{d.style.transform=d.style.transition='';if(!d.open)return;if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()};
 if(!bewegt()||!hoch()||d.matches(FEST))return zu();d.style.transition='transform .18s cubic-bezier(.4,0,1,1)';d.style.transform=`translateY(${d.offsetHeight+8}px)`;setTimeout(zu,170)}
{let z=null;
 document.addEventListener('touchstart',e=>{z=null;if(!hoch()||e.touches.length>1)return;const d=e.target.closest?.('dialog[open]');if(!d||d.matches(FEST)||R.classList.contains('tastatur'))return;const t=e.touches[0],kopf=!!e.target.closest('.bk,#edh,.warDialog form')||e.target===d;
  if(!kopf&&(e.target.closest(EIGEN)||quer(e.target,d)))return;let r=e.target;const rolle=[];for(;r&&r!==d.parentElement;r=r.parentElement)if(r.scrollHeight>r.clientHeight+2&&/auto|scroll/.test(getComputedStyle(r).overflowY))rolle.push(r);
  z={d,x:t.clientX,y:t.clientY,ly:t.clientY,t:performance.now(),v:0,kopf,rolle,an:0,w:0}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!z||z.an===2)return;const t=e.touches[0],dx=t.clientX-z.x,dy=t.clientY-z.y;
  if(!z.an){if(Math.hypot(dx,dy)<8)return;if(dy<=0||Math.abs(dx)>dy||!z.kopf&&z.rolle.some(r=>r.scrollTop>0)||document.body.classList.contains('zieht')){z.an=2;return}z.an=1;z.y=t.clientY;z.d.style.transition='none'}
  if(e.cancelable)e.preventDefault();const n=performance.now(),d=n-z.t;if(d>0){z.v=.6*z.v+.4*(t.clientY-z.ly)/d;z.t=n;z.ly=t.clientY}z.w=Math.max(0,t.clientY-z.y);z.d.style.transform=`translateY(${z.w}px)`},{passive:false});
 const ende=()=>{const a=z;z=null;if(a?.an!==1)return;const v=performance.now()-a.t>90?0:a.v;if(a.w>Math.min(140,a.d.offsetHeight*.35)||v>.5&&a.w>24){hinaus(a.d);return}a.d.style.transition=bewegt()?'transform .2s cubic-bezier(.2,.8,.2,1)':'';a.d.style.transform='';setTimeout(()=>{a.d.style.transition=''},220)};
 document.addEventListener('touchend',ende);document.addEventListener('touchcancel',ende)}

/* ---- Back button ---- Chrome on Android closes windows by itself. For the lenses a CloseWatcher registers.
   Where there is none, an entry lies in the history: Back then closes the topmost thing. If it is left over, the next Back skips it. */
const oberstes=()=>$$('dialog[open]').pop()||(Linsen.offen?'linse':Karte.handy?.auf||$('#theatre').classList.contains('expanded')?'gross':null);
function schliesse(){const o=oberstes();if(!o)return false;if(o==='linse')Linsen.zu();else if(o==='gross')Karte.handy?.zurueck?.()||$('#expandZ').click();else if(o.dispatchEvent(new Event('cancel',{cancelable:true})))o.close();return true}
/* The Android app has no back button for the page. It calls P.zurueck() and learns whether there was something to close. */
P.zurueck=schliesse;

/* ---- Large text ---- Android enlarges only the letters, the layout stays in pixels. Even 1em keeps its old length in the app, so real letters are
   measured, against the same ones in a canvas, which Android leaves alone.
   From 1.3 on the class “gross” makes room; short labels in bars and charts are divided by --gross, so that they grow only as far as their place allows. */
{const m=document.createElement('i'),t='0123456789'.repeat(4);m.id='hn-mass';m.textContent=t;m.setAttribute('aria-hidden','true');document.body.append(m);
 const c=document.createElement('canvas').getContext('2d');c.font='500 10px sans-serif';const w=c.measureText(t).width;
 const f=()=>{const g=Math.round(m.getBoundingClientRect().width/w*10)/10||1;R.classList.toggle('gross',g>=1.3);if(g===1)R.style.removeProperty('--gross');else R.style.setProperty('--gross',g)};
 if(window.ResizeObserver)new ResizeObserver(f).observe(m);f()}
if(Programm.art!=='android'&&(klein.matches||matchMedia('(pointer:coarse)').matches)){
 let wache=null,war=false;
 const pruefe=()=>{const o=oberstes();
  if(window.CloseWatcher){const n=o==='linse'||o==='gross';if(n&&!wache){wache=new CloseWatcher();wache.onclose=()=>{wache=null;const o=oberstes();if(o==='linse'||o==='gross')schliesse();pruefe()}}else if(!n&&wache&&!$('dialog[open]')){const w=wache;wache=null;w.onclose=null;w.destroy()}}
  else if(!!o!==war){war=!!o;if(o&&!history.state?.ebene)history.pushState({ebene:1},'')}};
 const seh=(e,o)=>new MutationObserver(pruefe).observe(e,o);seh(document.body,{subtree:true,attributes:true,attributeFilter:['open']});seh(document.body,{childList:true});seh($('#theatre'),{attributes:true,attributeFilter:['class']});
 if(!window.CloseWatcher)addEventListener('popstate',()=>{if(history.state?.ebene){if(!oberstes())history.back();return}if(schliesse()){war=false;pruefe()}});
}

/* ---- Two fingers on the map and a lens: zoom and pan ---- */
for(const[id,los,tu]of[['topo',()=>Karte.loslassen?.(),(...a)=>Karte.finger?.(...a)],['linse',()=>Linsen.loslassen?.(),(...a)=>Linsen.finger?.(...a)]]){
 const c=$('#'+id),F=new Map();let alt=null;const mitte=()=>{const[a,b]=[...F.values()],r=c.getBoundingClientRect();return{x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))}};
 c.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});if(F.size===2){los();alt=mitte();e.stopImmediatePropagation()}},true);
 c.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(F.size<2||!alt)return;e.stopImmediatePropagation();const n=mitte();tu(n.d/alt.d,n.x-alt.x,n.y-alt.y,n.x,n.y);alt=n},true);
 const weg=e=>{if(!F.delete(e.pointerId))return;if(alt){e.stopImmediatePropagation();if(!F.size)alt=null}};c.addEventListener('pointerup',weg,true);c.addEventListener('pointercancel',weg,true);
 /* With two fingers the page does not scroll along */
 for(const t of['touchstart','touchmove'])c.addEventListener(t,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false})}
document.addEventListener('gesturestart',e=>{if(e.target.closest?.('#theatre'))e.preventDefault()});

/* ---- On-screen keyboard ---- The bar at the bottom makes room, windows adapt to the visible rest, the field stays in view. */
{const v=window.visualViewport;let hoch=0,breit=0;
 const feld=()=>{const a=document.activeElement;return a?.matches?.('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]),[contenteditable=true]')?a:null};
 const lage=()=>{if(!v)return;if(innerWidth!==breit){breit=innerWidth;hoch=0}hoch=Math.max(hoch,v.height);const an=klein.matches&&!!feld()&&v.height*v.scale<hoch-120;
  R.classList.toggle('tastatur',an);if(an){R.style.setProperty('--vh',Math.round(v.height)+'px');R.style.setProperty('--vt',Math.round(v.offsetTop)+'px')}else{R.style.removeProperty('--vh');R.style.removeProperty('--vt')}
  return an};
 let t=0;const sicht=()=>{if(!lage())return;clearTimeout(t);t=setTimeout(()=>{const f=feld();if(!f)return;const r=f.getBoundingClientRect(),d=f.closest('dialog'),u=d?.querySelector('.fuss,.bd-ef,.mm-fu')?.offsetHeight||0;if(r.top<v.offsetTop+50||r.bottom>v.offsetTop+v.height-u-8)f.scrollIntoView({block:'center'})},60)};
 v?.addEventListener('resize',sicht);v?.addEventListener('scroll',lage);document.addEventListener('focusin',()=>setTimeout(sicht,250));document.addEventListener('focusout',()=>setTimeout(lage,80))}
/* ---- Lower edge ---- One thing above the other, never on top of it: bar, rows of the battlefield, lens panel, running time, selection bar, then the hint of js/motion.js, then the message.
   --frei-u: first free height above everything that stands there. --toast-u: the same above the hint. Both are kept up to date while a hint or a message is to be seen. */
const SOCKEL='#tabs,#male,#signalZ,#cameraZ,#werkZ,#linsenTafel.hn-bogen,.hz-lauf,.bd-wb,.mm-su',sieht=e=>{if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null};
const ecke=()=>{const t=sieht($('body>#toast')),e=$('body>.bw-karte'),k=sieht(e),v=(n,x)=>{if(R.style.getPropertyValue(n)!==x)x?R.style.setProperty(n,x):R.style.removeProperty(n)};if(!t&&!k)return;if(!klein.matches){v('--frei-u','');v('--toast-u','');return}
 const h=innerHeight,leiste=sieht($('#tabs'));let u=0;for(const r of $$(SOCKEL).map(sieht).filter(r=>r&&r.bottom>h*.4&&r.width>100).sort((a,b)=>b.bottom-a.bottom))if(r.bottom>=h-u-24)u=Math.max(u,h-r.top);
 /* The diamond of the bar stands out a little */
 const frei=Math.min(u+(leiste&&u&&u<=h-leiste.top?20:10),h-190);v('--frei-u',Math.round(frei)+'px');v('--toast-u',Math.round(Math.min(k?parseFloat(getComputedStyle(e).bottom)+e.offsetHeight+10:frei,h-76))+'px')};
let eckZ=0;const eckig=()=>{ecke();clearTimeout(eckZ);eckZ=setTimeout(ecke,320)};
new MutationObserver(eckig).observe($('#toast'),{attributes:true,attributeFilter:['hidden']});new MutationObserver(eckig).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});addEventListener('resize',eckig);P.hook('draw','',eckig);

/* ---- Focus frame ---- With fingers there is none: neither after Back nor when a window closes and its button gets the focus again. With a real keyboard, Tab or an arrow key brings it back (css/phone.css). */
addEventListener('keydown',e=>{if(e.key==='Tab'||/^Arrow/.test(e.key)&&!e.target.matches?.('input,textarea,select,[contenteditable=true]'))R.classList.add('tasten')},true);
for(const t of['pointerdown','touchstart'])addEventListener(t,()=>R.classList.remove('tasten'),{capture:true,passive:true});

P.mod.handy={klein:()=>klein.matches,hoch,blatt:bogen,bewegt,hinaus,ecke:eckig,spuere:(a,k)=>P.mod.motion?.spuere?.(a,k)};
}
