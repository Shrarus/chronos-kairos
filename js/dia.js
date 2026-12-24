'use strict';
/* Diagramme aus HTML und SVG. Schrift bleibt auf jedem Gerät gleich groß, jeder Wert steht im Hinweis und in der Tabelle darunter.
   Farben kommen nur aus dem Programm, nie aus Daten: 'var(--act)' oder P.chart.color('geld') für einen Bereich. */
P.chart=(()=>{
const{h,fN,clamp}=P;
const color=b=>`var(--m-${Object.hasOwn(P.AREA,b)?b:'leben'})`;
const pc=v=>Math.round(clamp(v,-5,105)*100)/100;
/* Glatte Achsenwerte */
function ticks(a,b,n=4){if(!(b>a))b=a+1;const r=(b-a)/n,e=10**Math.floor(Math.log10(r)),s=[1,2,2.5,5,10].map(f=>f*e).find(f=>f>=r-1e-9)||10*e;const t=[];for(let v=Math.floor(a/s+1e-9)*s;v<b+s*.999&&t.length<12;v+=s)t.push(Math.round(v*1e6)/1e6);return t}
const legende=l=>l.length<2?'':h`<ul class="leg">${l.map(s=>h`<li style="--k:${s.color}">${s.name}</li>`)}</ul>`;
function tabelle(id,x,series,fmt,kopf){return h`<details class="dt"${id?h` data-auf="dt-${id}"${P.auf('dt-'+id)}`:''}><summary>Als Tabelle</summary><div class="scroll"><table class="tb"><thead><tr><th>${kopf||''}</th>${series.map(s=>h`<th>${s.name}</th>`)}</tr></thead><tbody>${x.map((t,i)=>h`<tr><th>${t}</th>${series.map(s=>h`<td>${s.v[i]==null?'':fmt(s.v[i])}</td>`)}</tr>`)}</tbody></table></div></details>`}
function rahmen({t,y,hoehe,refs,fmt,innen,x,pos,label,schritt}){const a=t[0],b=t[t.length-1],Y=v=>pc((v-a)/(b-a)*100);
 const st=schritt||Math.max(1,Math.ceil(x.length/(innerWidth<760?5:10)));
 return h`<div class="dia" role="img" aria-label="${label||''}"><div class="dy" style="height:${hoehe}px">${t.map(v=>h`<span style="bottom:${Y(v)}%">${(y||fmt)(v)}</span>`)}</div><div class="dp" style="height:${hoehe}px">${t.map(v=>h`<i class="dg" style="bottom:${Y(v)}%"></i>`)}${innen(Y)}${(refs||[]).filter(r=>r.v>=a&&r.v<=b).map(r=>h`<i class="dr" style="bottom:${Y(r.v)}%"><b>${r.name} ${fmt(r.v)}</b></i>`)}</div><div class="dx">${x.map((s,i)=>{const p=pos(i);return i%st?'':h`<span class="${String(s).length<7?'':p<3?'an':p>97?'en':''}" style="left:${pc(p)}%">${s}</span>`})}</div></div>`}
const tipText=(t,series,i,fmt,refs)=>[t,...series.filter(s=>s.v[i]!=null).map(s=>fmt(s.v[i])+(series.length>1?'  '+s.name:'')),...(refs||[]).map(r=>r.name+' '+fmt(r.v))].join('\n');
/* Linien: {id,x:['Jan',...],series:[{name,color,v:[Zahl|null]}],refs:[{name,v}],min,max,fmt,h,label,kopf} */
function line({id,x,series,refs,min,max,fmt=v=>fN(v),y,h:hoehe=190,label,kopf,flaeche=series.length===1}){
 const alle=series.flatMap(s=>s.v).filter(v=>v!=null).concat((refs||[]).map(r=>r.v));if(!alle.length)return h``;
 const t=ticks(min??Math.min(0,...alle),max??Math.max(...alle)),n=x.length,X=i=>n>1?i/(n-1)*100:50;
 return h`<figure class="fig">${legende(series)}${rahmen({t,y,hoehe,refs,fmt,x,label,pos:X,innen:Y=>h`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map(s=>{const seg=[];let c=[];s.v.forEach((v,i)=>{if(v==null){if(c.length)seg.push(c);c=[]}else c.push([pc(X(i)),pc(100-Y(v))])});if(c.length)seg.push(c);
  return seg.map(g=>{const d='M'+g.map(p=>p.join(' ')).join('L');return h`${flaeche&&g.length>1?h`<path d="${d}L${g[g.length-1][0]} 100L${g[0][0]} 100Z" style="fill:${s.color};opacity:.12"/>`:''}<path d="${g.length>1?d:d+'l.01 0'}" fill="none" style="stroke:${s.color}" class="dl"/>`})})}</svg>${x.map((s,i)=>{/* Am Rand halbiert, damit nichts übersteht */const l=Math.max(0,X(i)-50/n),r=Math.min(100,X(i)+50/n);return h`<i class="hc" style="left:${pc(l)}%;width:${pc(r-l)}%;--m:${pc((X(i)-l)/(r-l)*100)}%" data-tip="${tipText(s,series,i,fmt,refs)}">${series.map(z=>z.v[i]==null?'':h`<u style="bottom:${Y(z.v[i])}%;--k:${z.color}"></u>`)}</i>`})}`})}${tabelle(id,x,series,fmt,kopf)}</figure>`}
/* Säulen, bei mehreren Reihen gestapelt: gleiche Angaben wie line. an(i) liefert optional Attribute je Säule */
function cols({id,x,series,refs,max,fmt=v=>fN(v),y,h:hoehe=190,label,kopf}){
 const su=x.map((_,i)=>P.sum(series,s=>s.v[i])),alle=su.concat((refs||[]).map(r=>r.v));if(!alle.some(v=>v>0))return h``;
 const t=ticks(0,max??Math.max(...alle)),n=x.length;
 return h`<figure class="fig">${legende(series)}${rahmen({t,y,hoehe,refs,fmt,x,label,pos:i=>(i+.5)/n*100,innen:Y=>x.map((s,i)=>h`<i class="hc" style="left:${pc(i/n*100)}%;width:${pc(100/n)}%" data-tip="${tipText(s,series,i,fmt,refs)+(series.length>1?'\nzusammen '+fmt(su[i]):'')}"><span class="sl" style="height:${Y(su[i])}%">${series.filter(z=>z.v[i]>0).map(z=>h`<em style="flex:${Math.round(z.v[i]*1000)/1000};background:${z.color}"></em>`)}</span></i>`)})}${tabelle(id,x,series,fmt,kopf)}</figure>`}
/* Rangliste: [{name,v,color,ed:'id',tip,text}] */
function rank(l,{fmt=v=>fN(v),max}={}){const m=max??Math.max(1e-9,...l.map(z=>z.v)),br=Math.max(3,...l.map(z=>String(z.text??fmt(z.v)).length));
 return h`<div class="rk" style="--rw:${br+1}ch">${l.map(z=>h`<div class="rz"${z.tip?h` data-tip="${z.tip}"`:''}>${z.ed?h`<button class="ti" data-ed="${z.ed}">${z.name}</button>`:h`<span>${z.name}</span>`}<span class="rb"><i style="width:${pc(Math.max(0,z.v)/m*100)}%;background:${z.color||'var(--act)'}"></i></span><b>${z.text??fmt(z.v)}</b></div>`)}</div>`}
/* Kalenderfläche: heat({von,bis,val:tag=>({v:0..1|null,tip,cls}),act:'aktion'}) */
function heat({von,bis,val,act,color:c='var(--act)'}){const a=P.montag(von),w=Math.ceil((P.diffD(a,bis)+1)/7),mo=[];
 for(let i=0;i<w;i++){const d=P.addD(a,i*7),e=P.addD(d,6);if(i===0||e.slice(8)<='07')mo.push([i,P.MON[+e.slice(5,7)-1].slice(0,3)])}
 const z=[];for(let i=0;i<w*7;i++){const d=P.addD(a,i);if(d<von||d>bis){z.push(h`<i class="hz leer"></i>`);continue}const r=val(d)||{},st=r.v==null?'':`--v:${Math.round(clamp(r.v,0,1)*100)}%`;z.push(act?h`<button type="button" class="hz${r.v==null?' nix':''}${r.cls?' '+r.cls:''}" style="${st}" data-act="${act}" data-d="${d}" data-tip="${r.tip||P.fD(d)}" aria-label="${r.tip||P.fD(d)}" tabindex="-1"></button>`:h`<i class="hz${r.v==null?' nix':''}${r.cls?' '+r.cls:''}" style="${st}" data-tip="${r.tip||P.fD(d)}"></i>`)}
 return h`<div class="heat scroll" data-scroll="heat" style="--k:${c};--w:${w}"><div class="hm">${mo.map(([i,t],k)=>k&&i-mo[k-1][0]<3?'':h`<span style="grid-column:${i+1}">${t}</span>`)}</div><div class="hg">${z}</div></div>`}
/* Schmale Fenster zeigen das heutige Ende statt des ältesten Tages. Noch einmal nach dem nächsten Bild: Von der Karte kommend ändert sich die Breite erst dann. */
const ende=el=>{const f=()=>{for(const e of el.querySelectorAll('.heat'))e.scrollLeft=e.scrollWidth};f();requestAnimationFrame(f)};
/* Ring: ring(65,{text:'65 %',name:'Woche'}) */
function ring(p,{text,name='',color:c='var(--act)',size=96}={}){const r=42,u=2*Math.PI*r,q=clamp(p||0,0,100);
 return h`<span class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${name} ${text??P.fP(p)}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" class="rg0"/><circle cx="50" cy="50" r="${r}" class="rg1" style="stroke:${c}" stroke-dasharray="${Math.round(u*q)/100} ${Math.round(u)+1}" transform="rotate(-90 50 50)"/></svg><b>${text??P.fP(p)}</b></span>`}
/* Kleine Linie ohne Achsen */
function spark(v,{color:c='var(--act)',tip}={}){const l=v.filter(x=>x!=null);if(l.length<2)return h``;const a=Math.min(...l),b=Math.max(...l),d='M'+v.map((x,i)=>x==null?null:[pc(i/(v.length-1)*100),pc(92-(b>a?(x-a)/(b-a):.5)*84)].join(' ')).filter(Boolean).join('L');
 return h`<svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none"${tip?h` data-tip="${tip}"`:''} aria-hidden="true"><path d="${d}" fill="none" class="dl" style="stroke:${c}"/></svg>`}
/* Punktwolke: dots({points:[{x,y,name,color,id,tip}],x:{name,min,max,mid},y:{...},quad:[lo,ro,lu,ru]}) */
function dots({points,x,y,quad,h:hoehe=420,act='',label}){const X=v=>pc((clamp(v,x.min,x.max)-x.min)/(x.max-x.min)*100),Y=v=>pc((clamp(v,y.min,y.max)-y.min)/(y.max-y.min)*100);
 return h`<div class="pw" role="group" aria-label="${label||''}"><span class="pwy">${y.name}</span><div class="pwf" style="height:${hoehe}px">${x.mid!=null?h`<i class="pmx" style="left:${X(x.mid)}%"></i>`:''}${y.mid!=null?h`<i class="pmy" style="bottom:${Y(y.mid)}%"></i>`:''}${quad?quad.map((q,i)=>h`<span class="pq q${i}">${q}</span>`):''}${points.map(p=>h`<button type="button" class="pp${p.cls?' '+p.cls:''}" style="left:${X(p.x)}%;bottom:${Y(p.y)}%;--k:${p.color||'var(--act)'}" ${act?h`data-act="${act}" data-id="${p.id}"`:h`data-ed="${p.id}"`} data-tip="${p.tip||p.name}" aria-label="${p.name}"></button>`)}</div><span class="pwx">${x.name}</span></div>`}
/* Messbalken im LED-Stil mit Sollmarke: meter(60,{pace:50,color,name}) */
const meter=(p,{pace,color:c='var(--act)',name='',cls=''}={})=>h`<span class="led ${cls}" style="--k:${c}" role="img" aria-label="${name} ${P.fP(p)}"><i style="width:${pc(clamp(p,0,100))}%"></i>${pace!=null?h`<u style="left:${pc(clamp(pace,0,100))}%"></u>`:''}</span>`;
return{color,line,cols,rank,heat,ende,ring,spark,dots,meter,ticks}})();
