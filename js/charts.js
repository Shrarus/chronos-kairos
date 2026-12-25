'use strict';
/* Charts made of HTML and SVG. Text stays the same size on every device, every value is in the tooltip and in the table below.
   Colors only come from the program, never from data: 'var(--act)' or P.chart.color('geld') for an area. */
P.chart=(()=>{
const{h,fN,clamp}=P;
const color=b=>`var(--m-${Object.hasOwn(P.AREA,b)?b:P.auffang()})`;
const pc=v=>Math.round(clamp(v,-5,105)*100)/100;
/* The numbers behind every chart that was drawn, so that a shake can say something true about it. Same numbers, same key: nothing is redrawn because of it. */
const SPEC=new Map(),merke=o=>{const t=JSON.stringify(o,(k,v)=>typeof v==='function'?undefined:v);let a=5381;for(let i=0;i<t.length;i++)a=a*33^t.charCodeAt(i);const k=o.art[0]+(a>>>0).toString(36);SPEC.delete(k);SPEC.set(k,o);if(SPEC.size>160)SPEC.delete(SPEC.keys().next().value);return k};
/* Round axis values */
function ticks(a,b,n=4){if(!(b>a))b=a+1;const r=(b-a)/n,e=10**Math.floor(Math.log10(r)),s=[1,2,2.5,5,10].map(f=>f*e).find(f=>f>=r-1e-9)||10*e;const t=[];for(let v=Math.floor(a/s+1e-9)*s;v<b+s*.999&&t.length<12;v+=s)t.push(Math.round(v*1e6)/1e6);return t}
const legende=l=>l.length<2?'':h`<ul class="leg">${l.map(s=>h`<li style="--k:${s.color}">${s.name}</li>`)}</ul>`;
function tabelle(id,x,series,fmt,kopf){return h`<details class="dt"${id?h` data-auf="dt-${id}"${P.auf('dt-'+id)}`:''}><summary>As a table</summary><div class="scroll"><table class="tb"><thead><tr><th>${kopf||''}</th>${series.map(s=>h`<th>${s.name}</th>`)}</tr></thead><tbody>${x.map((t,i)=>h`<tr><th>${t}</th>${series.map(s=>h`<td>${s.v[i]==null?'':fmt(s.v[i])}</td>`)}</tr>`)}</tbody></table></div></details>`}
function rahmen({t,y,hoehe,refs,fmt,innen,x,pos,label,schritt,ch}){const a=t[0],b=t[t.length-1],Y=v=>pc((v-a)/(b-a)*100);
 const st=schritt||Math.max(1,Math.ceil(x.length/(innerWidth<760?5:10)));
 return h`<div class="dia" role="img" data-ch="${ch}" aria-label="${label||''}"><div class="dy" style="height:${hoehe}px">${t.map(v=>h`<span style="bottom:${Y(v)}%">${(y||fmt)(v)}</span>`)}</div><div class="dp" style="height:${hoehe}px">${t.map(v=>h`<i class="dg" style="bottom:${Y(v)}%"></i>`)}${innen(Y)}${(refs||[]).filter(r=>r.v>=a&&r.v<=b).map(r=>h`<i class="dr" style="bottom:${Y(r.v)}%"><b>${r.name} ${fmt(r.v)}</b></i>`)}</div><div class="dx">${x.map((s,i)=>{const p=pos(i);return i%st?'':h`<span class="${String(s).length<7?'':p<3?'an':p>97?'en':p<14?'frueh':p>86?'spaet':''}" style="left:${pc(p)}%">${s}</span>`})}</div></div>`}
const tipText=(t,series,i,fmt,refs)=>[t,...series.filter(s=>s.v[i]!=null).map(s=>fmt(s.v[i])+(series.length>1?'  '+s.name:'')),...(refs||[]).map(r=>r.name+' '+fmt(r.v))].join('\n');
/* Lines: {id,x:['Jan',...],series:[{name,color,v:[number|null]}],refs:[{name,v}],min,max,fmt,h,label,kopf} */
function line({id,x,series,refs,min,max,fmt=v=>fN(v),y,h:hoehe=190,label,kopf,flaeche=series.length===1}){
 const alle=series.flatMap(s=>s.v).filter(v=>v!=null).concat((refs||[]).map(r=>r.v));if(!alle.length)return h``;
 const t=ticks(min??Math.min(0,...alle),max??Math.max(...alle)),n=x.length,X=i=>n>1?i/(n-1)*100:50;
 return h`<figure class="fig">${legende(series)}${rahmen({t,y,hoehe,refs,fmt,x,label,ch:merke({art:'linie',x,series,fmt}),pos:X,innen:Y=>h`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map(s=>{const seg=[];let c=[];s.v.forEach((v,i)=>{if(v==null){if(c.length)seg.push(c);c=[]}else c.push([pc(X(i)),pc(100-Y(v))])});if(c.length)seg.push(c);
  return seg.map(g=>{const d='M'+g.map(p=>p.join(' ')).join('L');return h`${flaeche&&g.length>1?h`<path d="${d}L${g[g.length-1][0]} 100L${g[0][0]} 100Z" style="fill:${s.color};opacity:.12"/>`:''}<path d="${g.length>1?d:d+'l.01 0'}" fill="none" style="stroke:${s.color}" class="dl"/>`})})}</svg>${x.map((s,i)=>{/* Halved at the edge so that nothing sticks out */const l=Math.max(0,X(i)-50/n),r=Math.min(100,X(i)+50/n);return h`<i class="hc" style="left:${pc(l)}%;width:${pc(r-l)}%;--m:${pc((X(i)-l)/(r-l)*100)}%" data-tip="${tipText(s,series,i,fmt,refs)}">${series.map(z=>z.v[i]==null?'':h`<u style="bottom:${Y(z.v[i])}%;--k:${z.color}"></u>`)}</i>`})}`})}${tabelle(id,x,series,fmt,kopf)}</figure>`}
/* Columns, stacked if there are several series: same options as line. an(i) can return attributes per column */
function cols({id,x,series,refs,max,fmt=v=>fN(v),y,h:hoehe=190,label,kopf}){
 const su=x.map((_,i)=>P.sum(series,s=>s.v[i])),alle=su.concat((refs||[]).map(r=>r.v));if(!alle.some(v=>v>0))return h``;
 const t=ticks(0,max??Math.max(...alle)),n=x.length;
 return h`<figure class="fig">${legende(series)}${rahmen({t,y,hoehe,refs,fmt,x,label,ch:merke({art:'saeule',x,series,fmt}),pos:i=>(i+.5)/n*100,innen:Y=>x.map((s,i)=>h`<i class="hc" style="left:${pc(i/n*100)}%;width:${pc(100/n)}%" data-tip="${tipText(s,series,i,fmt,refs)+(series.length>1?'\ntotal '+fmt(su[i]):'')}"><span class="sl" style="height:${Y(su[i])}%">${series.filter(z=>z.v[i]>0).map(z=>h`<em style="flex:${Math.round(z.v[i]*1000)/1000};background:${z.color}"></em>`)}</span></i>`)})}${tabelle(id,x,series,fmt,kopf)}</figure>`}
/* Ranking: [{name,v,color,ed:'id',tip,text}] */
function rank(l,{fmt=v=>fN(v),max}={}){const m=max??Math.max(1e-9,...l.map(z=>z.v)),br=Math.max(3,...l.map(z=>String(z.text??fmt(z.v)).length));
 return h`<div class="rk" data-ch="${merke({art:'rang',l:l.map(z=>({name:String(z.name),v:z.v,text:z.text})),fmt})}" style="--rw:${br+1}ch">${l.map(z=>h`<div class="rz"${z.tip?h` data-tip="${z.tip}"`:''}>${z.ed?h`<button class="ti" data-ed="${z.ed}">${z.name}</button>`:h`<span>${z.name}</span>`}<span class="rb"><i style="width:${pc(Math.max(0,z.v)/m*100)}%;background:${z.color||'var(--act)'}"></i></span><b>${z.text??fmt(z.v)}</b></div>`)}</div>`}
/* Calendar heat map: heat({von,bis,val:day=>({v:0..1|null,tip,cls}),act:'action'}) */
function heat({von,bis,val,act,color:c='var(--act)'}){const a=P.montag(von),w=Math.ceil((P.diffD(a,bis)+1)/7),mo=[];
 for(let i=0;i<w;i++){const d=P.addD(a,i*7),e=P.addD(d,6);if(i===0||e.slice(8)<='07')mo.push([i,P.MON[+e.slice(5,7)-1].slice(0,3)])}
 const z=[];for(let i=0;i<w*7;i++){const d=P.addD(a,i);if(d<von||d>bis){z.push(h`<i class="hz leer"></i>`);continue}const r=val(d)||{},st=r.v==null?'':`--v:${Math.round(clamp(r.v,0,1)*100)}%`;z.push(act?h`<button type="button" class="hz${r.v==null?' nix':''}${r.cls?' '+r.cls:''}" style="${st}" data-act="${act}" data-d="${d}" data-tip="${r.tip||P.fD(d)}" aria-label="${r.tip||P.fD(d)}" tabindex="-1"></button>`:h`<i class="hz${r.v==null?' nix':''}${r.cls?' '+r.cls:''}" style="${st}" data-tip="${r.tip||P.fD(d)}"></i>`)}
 return h`<div class="heat scroll" data-scroll="heat" style="--k:${c};--w:${w}"><div class="hm">${mo.map(([i,t],k)=>k&&i-mo[k-1][0]<3?'':h`<span style="grid-column:${i+1}">${t}</span>`)}</div><div class="hg">${z}</div></div>`}
/* Narrow windows show today’s end instead of the oldest day. Once more after the next frame: coming from the map, the width only changes then. */
const ende=el=>{const f=()=>{for(const e of el.querySelectorAll('.heat'))e.scrollLeft=e.scrollWidth};f();requestAnimationFrame(f)};
/* Ring: ring(65,{text:'65%',name:'Week'}) */
function ring(p,{text,name='',color:c='var(--act)',size=96}={}){const r=42,u=2*Math.PI*r,q=clamp(p||0,0,100);
 return h`<span class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${name} ${text??P.fP(p)}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" class="rg0"/><circle cx="50" cy="50" r="${r}" class="rg1" style="stroke:${c}" stroke-dasharray="${Math.round(u*q)/100} ${Math.round(u)+1}" transform="rotate(-90 50 50)"/></svg><b>${text??P.fP(p)}</b></span>`}
/* Small line without axes */
function spark(v,{color:c='var(--act)',tip}={}){const l=v.filter(x=>x!=null);if(l.length<2)return h``;const a=Math.min(...l),b=Math.max(...l),d='M'+v.map((x,i)=>x==null?null:[pc(i/(v.length-1)*100),pc(92-(b>a?(x-a)/(b-a):.5)*84)].join(' ')).filter(Boolean).join('L');
 return h`<svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none"${tip?h` data-tip="${tip}"`:''} aria-hidden="true"><path d="${d}" fill="none" class="dl" style="stroke:${c}"/></svg>`}
/* Scatter plot: dots({points:[{x,y,name,color,id,tip}],x:{name,min,max,mid},y:{...},quad:[lo,ro,lu,ru]}) */
function dots({points,x,y,quad,h:hoehe=420,act='',label}){const X=v=>pc((clamp(v,x.min,x.max)-x.min)/(x.max-x.min)*100),Y=v=>pc((clamp(v,y.min,y.max)-y.min)/(y.max-y.min)*100);
 return h`<div class="pw" role="group" aria-label="${label||''}"><span class="pwy">${y.name}</span><div class="pwf" style="height:${hoehe}px">${x.mid!=null?h`<i class="pmx" style="left:${X(x.mid)}%"></i>`:''}${y.mid!=null?h`<i class="pmy" style="bottom:${Y(y.mid)}%"></i>`:''}${quad?quad.map((q,i)=>h`<span class="pq q${i}">${q}</span>`):''}${points.map(p=>h`<button type="button" class="pp${p.cls?' '+p.cls:''}" style="left:${X(p.x)}%;bottom:${Y(p.y)}%;--k:${p.color||'var(--act)'}" ${act?h`data-act="${act}" data-id="${p.id}"`:h`data-ed="${p.id}"`} data-tip="${p.tip||p.name}" aria-label="${p.name}"></button>`)}</div><span class="pwx">${x.name}</span></div>`}
/* LED-style meter with target mark: meter(60,{pace:50,color,name}) */
const meter=(p,{pace,color:c='var(--act)',name='',cls=''}={})=>h`<span class="led ${cls}" style="--k:${c}" role="img" aria-label="${name} ${P.fP(p)}"><i style="width:${pc(clamp(p,0,100))}%"></i>${pace!=null?h`<u style="left:${pc(clamp(pace,0,100))}%"></u>`:''}</span>`;

/* ---- Shaken ----
   What a shake means for a chart: its bars, dots and lines come loose, settle again exactly where they were, and the value that stands out most is lit, with one sentence and its number.
   Standing out: in a series the greatest distance from the median, measured in the usual distance (median of the distances). In a series that only rises, the largest jump. In a ranking the first against the second.
   In a calendar the strongest day. When several share the highest value, the latest of them, and the sentence says how many there are. */
const median=l=>{const a=[...l].sort((x,y)=>x-y),m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
function auffallend(o){
 if(!o)return null;const{fmt}=o;
 if(o.art==='rang'){const l=o.l.map((z,i)=>({...z,i})).sort((a,b)=>b.v-a.v),a=l[0],b=l[1],t=z=>z.text??fmt(z.v);if(!a)return null;const n=a.name.replace(/^\d+\. /,''),m=b&&b.name.replace(/^\d+\. /,'');
  /* The value may be a phrase of its own (“1.8 days late”), so it stands after a colon */
  return{i:a.i,satz:!b?`“${n}” stands alone: ${t(a)}.`:t(a)===t(b)?`“${n}” and “${m}” have the same value: ${t(a)}.`:`“${n}” has the highest value: ${t(a)}. Next is “${m}”: ${t(b)}.`}}
 const S=o.art==='saeule'&&o.series.length>1?[{name:'',v:o.x.map((_,i)=>P.sum(o.series,s=>s.v[i]||0))}]:o.series;let best=null,gleich=null;
 for(const s of S){const w=s.v.map((v,i)=>[v,i]).filter(([v])=>v!=null&&isFinite(v)),name=S.length>1||s.name&&o.series.length>1?s.name:'';if(w.length<3)continue;const v=w.map(q=>q[0]),lo=Math.min(...v),hi=Math.max(...v);
  if(hi-lo<1e-9){gleich=gleich||{i:w[w.length-1][1],satz:`${name?name+': all':'All'} ${w.length} values are the same, ${fmt(hi)}.`};continue}
  const steigt=o.art==='linie'&&v.every((q,i)=>!i||q>=v[i-1]-1e-9);
  if(steigt){let k=1;for(let i=2;i<w.length;i++)if(v[i]-v[i-1]>v[k]-v[k-1])k=i;const d=v[k]-v[k-1],st=d/((hi-lo)/(w.length-1));if(!best||st>best.st)best={st,i:w[k][1],satz:`The largest step${name?' in “'+name+'”':''}: from ${fmt(v[k-1])} to ${fmt(v[k])} at ${o.x[w[k][1]]}.`};continue}
  const m=median(v),d=median(v.map(q=>Math.abs(q-m)))||(hi-lo)/4;for(const[q,i]of w){const st=Math.abs(q-m)/d;if(!best||st>best.st+1e-9)best={st,i,satz:`${o.x[i]} stands out${name?' in “'+name+'”':''}: ${fmt(q)}. Half of all ${w.length} values lie ${q>m?'at or below':'at or above'} ${fmt(m)}.`}}}
 return best||gleich}
/* Loosens elements and lets them settle where they were. Returns how long that takes, 0 without motion. */
function loese(els,kraft=.6){
 if(document.documentElement.dataset.mv!=='an'||matchMedia('(prefers-reduced-motion:reduce)').matches)return 0;const l=[...els].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>-40&&r.top<innerHeight+40}).slice(0,160),z=6+20*kraft,ms=700+500*kraft;
 l.forEach((e,i)=>{const a=(Math.random()-.5)*2*z,b=(Math.random()-.75)*1.3*z,w=(Math.random()-.5)*(e instanceof SVGElement?2:9)*kraft,f=(k,d=1)=>`translate(${(a*k).toFixed(1)}px,${(b*k*d).toFixed(1)}px) rotate(${(w*k).toFixed(2)}deg)`;
  e.animate([{transform:'none'},{transform:f(1),offset:.18},{transform:f(-.8,.6),offset:.36},{transform:f(.5),offset:.54},{transform:f(-.22,.5),offset:.74},{transform:'none'}],{duration:ms-120+Math.random()*120,delay:(i%12)*7,easing:'ease-out',composite:'add'})});
 return l.length?ms:0}
/* Chart nearest to the middle of the window. {satz, el lit element, teile loose parts} or null */
function schuettle(root){
 const l=[...root.querySelectorAll('[data-ch],.heat')].filter(e=>e.offsetParent&&!e.closest('details:not([open])')).map(e=>{const r=e.getBoundingClientRect();return{e,d:Math.abs((r.top+r.bottom)/2-innerHeight*.42)}}).sort((a,b)=>a.d-b.d);
 for(const{e}of l){let q=null,el=null,teile=[];
  if(e.matches('.heat')){const T=[...e.querySelectorAll('.hz[style*="--v"]')],v=z=>parseFloat(z.style.getPropertyValue('--v'))||0,mx=Math.max(0,...T.map(v)),G=T.filter(z=>v(z)===mx);el=G[G.length-1];if(!el||!mx)continue;const t=(el.dataset.tip||'').split('\n')[0].replace(/\.$/,'');q={satz:G.length>1?`${G.length} of ${T.length} days share the highest value. The latest is ${t}.`:`The strongest of ${T.length} days: ${t}.`};teile=T.slice(-120)}
  else{q=auffallend(SPEC.get(e.dataset.ch));if(!q)continue;if(e.matches('.rk')){el=e.children[q.i];teile=e.querySelectorAll('.rb i,.rz b')}else{el=e.querySelectorAll('.dp>.hc')[q.i];teile=e.querySelectorAll('.dp .sl,.dp .hc u,.dp svg path')}}
  if(el)return{satz:q.satz,el,teile}}
 return null}
return{color,line,cols,rank,heat,ende,ring,spark,dots,meter,ticks,schuettle,loese,auffallend}})();
