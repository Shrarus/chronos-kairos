'use strict';
/* The enemies are chess pieces, turned into brutalist towers: raw slabs, overhangs, parts that float, light in the gaps. One piece per threat level, in the order of chess.
   Every piece keeps the one feature by which it is known on the board:
     1 pawn    small, a cube as its head, split plinth   2 knight  head and muzzle hang far out on a strut, stepped mane
     3 bishop  split into two blades, the slanted cut of the mitre glows   4 rook  stacked blocks, three towers as battlements
     5 queen   narrow waist, five blades fan out as a crown                6 king  stepped pyramid with a double tower, a cross of two beams on top
   Units: base at 0, up is negative, 1 is about half the width of a base. One description for canvas (js/enemies.js), marks and symbol key (js/mod-forecast.js) and the Mission Board (js/board.js).
   um  outlines, together the silhouette       fl  faces with a tone 0 dark to 2 lit      li  light slits as [x,y,x,y,…]
   st  struts      fe  windows [x,y,columns,rows]      fu  joints in the concrete. The last two only where the piece is large. */
const Figuren=(()=>{
const FINNE=(w,innen,aussen,b)=>{const s=Math.sin(w),c=-Math.cos(w),p=(r,q)=>[s*r-c*q,-2.62+c*r+s*q],m=innen+(aussen-innen)*.42;return[...p(innen,0),...p(m,-b),...p(aussen,0),...p(m,b)].map(v=>+v.toFixed(3))};
const KRONE=[[-.98,1.86],[-.5,2.24],[0,2.6],[.5,2.24],[.98,1.86]].map(([w,r])=>FINNE(w,.62,r,.2));
const ART=[
 {id:'pawn',name:'Pawn',h:2.75,b:.95,um:[[-.92,0,-.36,-1.22,-.08,-1.22,-.14,0],[.92,0,.36,-1.22,.08,-1.22,.14,0],[-.6,-1.22,-.6,-1.42,.6,-1.42,.6,-1.22],[0,-2.75,.62,-2.42,.62,-1.8,0,-1.48,-.62,-1.8,-.62,-2.42]],
  fl:[[2,0,-2.75,.62,-2.42,0,-2.1,-.62,-2.42],[1,-.62,-2.42,0,-2.1,0,-1.48,-.62,-1.8],[2,-.92,0,-.36,-1.22,-.2,-1.22,-.5,0]],li:[[-.62,-2.06,0,-1.74,.62,-2.06],[0,0,0,-1.2]],fe:[],fu:[]},
 {id:'knight',name:'Knight',h:3.95,b:1.55,um:[[-.86,0,-.86,-.3,1.04,-.3,1.04,0],[.94,-.3,.94,-1.75,.66,-1.75,.66,-2.5,.36,-2.5,.36,-3.2,.02,-3.2,-.2,-3.95,-.4,-3.1,-1.6,-2.42,-1.6,-1.78,-.3,-1.86,-.46,-.3]],
  fl:[[2,-1.6,-2.42,-.4,-3.1,-.2,-3.95,.02,-3.2,-.12,-2.5,-1.6,-2.1],[1,-1.6,-2.1,-.12,-2.5,-.3,-1.86,-1.6,-1.78],[1,-.3,-1.86,-.12,-2.5,.14,-2.1,.14,-.3,-.46,-.3]],li:[[-1.02,-2.5,-.46,-2.72]],st:[[-1.3,-1.8,-.62,-.3]],fe:[[.36,-1.5,3,5]],fu:[[.14,-1.2,.94,-1.2]]},
 {id:'bishop',name:'Bishop',h:4.4,b:.85,um:[[-.78,0,-.32,-1.5,-.68,-2.5,-.1,-4.4,.2,-3.6,-.18,-2.55,-.05,-1.5,-.12,0],[.1,0,.1,-1.5,.02,-2.5,.38,-3.42,.7,-2.5,.34,-1.5,.8,0],[-.62,-1.42,-.62,-1.64,.62,-1.64,.62,-1.42]],
  fl:[[2,-.78,0,-.32,-1.5,-.68,-2.5,-.1,-4.4,-.22,-2.6,-.18,-1.5,-.4,0],[1,.38,-3.42,.02,-2.5,.1,-1.5,.2,-1.5,.26,-2.5]],li:[[0,-.2,.02,-1.4],[.02,-1.7,-.08,-2.52,.29,-3.5]],fe:[],fu:[[-.6,-2.9,-.14,-2.9]]},
 {id:'rook',name:'Rook',h:3.5,b:1.3,um:[[-1,0,-1,-.86,1,-.86,1,0],[-.7,-.86,-.7,-1.4,.7,-1.4,.7,-.86],[-1.28,-1.4,-1.28,-3.2,-.68,-3.2,-.68,-2.42,-.3,-2.42,-.3,-2.95,.3,-2.95,.3,-2.42,.68,-2.42,.68,-3.5,1.28,-3.5,1.28,-1.4]],
  fl:[[2,-1.28,-1.4,-1.28,-3.2,-1,-3.2,-1,-2.3,.4,-2.3,.4,-1.4],[2,-.3,-2.42,-.3,-2.95,0,-2.95,0,-2.42],[2,.68,-2.42,.68,-3.5,.92,-3.5,.92,-2.42],[1,-1,0,-1,-.86,.3,-.86,.3,0]],li:[[-.6,-1.13,.6,-1.13]],fe:[[-1.05,-2.1,9,3],[-.8,-.62,6,2]],fu:[[-1.28,-1.86,1.28,-1.86],[-1,-.42,1,-.42]]},
 {id:'queen',name:'Queen',h:5.22,b:1.65,um:[[-1.02,0,-.46,-1.2,-.22,-2.5,.22,-2.5,.46,-1.2,1.02,0],[-.5,-2.5,-.78,-2.76,.78,-2.76,.5,-2.5],...KRONE],
  fl:[[2,-1.02,0,-.46,-1.2,-.22,-2.5,-.02,-2.5,-.06,-1.2,-.2,0],...KRONE.map(L=>[2,L[0],L[1],L[6],L[7],L[4],L[5]])],li:[[-.62,-2.92,.62,-2.92],[.1,-2.2,.1,-.5]],fe:[],fu:[[-.42,-1.4,.42,-1.4],[-.7,-.7,.7,-.7]]},
 {id:'king',name:'King',h:6,b:1.55,um:[[-1.5,0,-1.24,-.72,-1.02,-.72,-.74,-1.5,.74,-1.5,1.02,-.72,1.24,-.72,1.5,0],[-.6,-1.5,-.5,-3.4,-.1,-3.4,-.1,-1.5],[.6,-1.5,.5,-3.4,.1,-3.4,.1,-1.5],[-.5,-3.4,-1,-4.1,-1,-4.42,1,-4.42,1,-4.1,.5,-3.4],[-.17,-4.42,-.17,-6,.17,-6,.17,-4.42],[-.74,-5.1,-.74,-5.46,.74,-5.46,.74,-5.1]],
  fl:[[2,-1.5,0,-1.24,-.72,-1.02,-.72,-.74,-1.5,-.1,-1.5,-.2,-.72,-.3,0],[2,-.6,-1.5,-.5,-3.4,-.3,-3.4,-.34,-1.5],[2,-.5,-3.4,-1,-4.1,-1,-4.42,0,-4.42,0,-3.4],[2,-.17,-4.42,-.17,-6,-.02,-6,-.02,-4.42],[2,-.74,-5.28,-.74,-5.46,.74,-5.46,.74,-5.28]],li:[[0,-1.5,0,-3.4],[-.7,-4.1,.7,-4.1]],fe:[[-.9,-.5,9,2]],fu:[[-1.24,-.72,1.24,-.72]]}];
/* Who stands before a peak with one to seven enemies: the leader first, it is the threat level, then its escort */
const HEER=[[],[0],[1,0],[2,0,0],[3,1,0,0],[4,2,1,0,0],[5,3,2,0,0,0],[5,4,3,2,1,0,0]];
const stufe=n=>n?HEER[n][0]+1:0;
const r=v=>+v.toFixed(2),bahn=(L,k=1,x=0,y=0)=>{let d='';for(let i=0;i<L.length;i+=2)d+=(i?'L':'M')+r(L[i]*k+x)+' '+r(L[i+1]*k+y);return d+'Z'};
/* Silhouette as path data, scaled by k, standing on (x,y) */
const pfad=(art,k=1,x=0,y=0)=>ART[art].um.map(L=>bahn(L,k,x,y)).join('');
const licht=(art,k=1,x=0,y=0)=>ART[art].li.map(L=>bahn(L,k,x,y).slice(0,-1)).join('');
/* Small picture for text. Tall pieces stay taller, but less than on the battlefield, so that the pawn can still be read. gross  with faces and struts, from about 40 pixels */
const svg=(art,gross)=>{const f=ART[art],H=(f.h+6.2)/2,b=f.b+.12;return P.h`<svg class="fg" viewBox="${r(-b)} ${r(-H)} ${r(2*b)} ${r(H+.1)}" style="--b:${r(2*b/(H+.1))}" aria-hidden="true">${f.st&&gross?P.h`<path class="fg-s" d="${bahn(f.st[0]).slice(0,-1)}"/>`:''}<path class="fg-k" d="${pfad(art)}"/>${gross?f.fl.map(([t,...L])=>P.h`<path class="fg-${t}" d="${bahn(L)}"/>`):''}<path class="fg-l" d="${licht(art)}"/></svg>`};
/* On a canvas: base in the middle at (x,y), s pixels per unit. ton  alpha of the lead color per tone */
const TON=[.26,.4,.66],zug=(g,L,zu=true)=>{g.moveTo(L[0],L[1]);for(let i=2;i<L.length;i+=2)g.lineTo(L[i],L[i+1]);if(zu)g.closePath()};
function male(g,art,x,y,s,F,hell=1){const f=ART[art];g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='miter';g.miterLimit=3;g.lineCap='butt';
 if(f.st){g.globalAlpha=hell;g.beginPath();for(const L of f.st)zug(g,L,false);g.strokeStyle=F.dunkel;g.lineWidth=Math.min(4/s,.55);g.stroke();g.strokeStyle=F.rot;g.lineWidth=Math.min(.25,Math.max(1.4/s,.1));g.stroke()}
 g.globalAlpha=hell;g.beginPath();for(const L of f.um)zug(g,L);g.strokeStyle=F.dunkel;g.lineWidth=Math.min(4.2/s,.58);g.stroke();g.fillStyle=F.dunkel;g.fill();
 g.fillStyle=F.rot;g.globalAlpha=TON[0]*hell;g.fill();for(const[t,...L]of f.fl){g.globalAlpha=TON[t]*.8*hell;g.beginPath();zug(g,L);g.fill()}
 g.globalAlpha=hell;g.strokeStyle=F.rot;g.lineWidth=Math.min(1.25/s,.23);g.beginPath();for(const L of f.um)zug(g,L);g.stroke();
 if(s>=9){g.globalAlpha=.55*hell;g.strokeStyle=F.dunkel;g.lineWidth=.05;g.beginPath();for(const L of f.fu)zug(g,L,false);g.stroke();g.globalAlpha=.75*hell;g.fillStyle=F.gold;for(const[x,y,sp,ze]of f.fe)for(let i=0;i<sp*ze;i++)if((i*7+sp)%5>1)g.fillRect(x+(i%sp)*.21,y+(i/sp|0)*.22,.09,.1)}
 g.globalAlpha=hell;g.strokeStyle=F.gold;g.lineWidth=Math.min(.27,Math.max(1.5/s,.11));g.beginPath();for(const L of f.li)zug(g,L,false);g.stroke();g.restore()}
return{ART,HEER,stufe,pfad,licht,svg,male}})();
