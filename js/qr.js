'use strict';
/* QR: QR-Codes nach ISO/IEC 18004, Bytemodus, Fassungen 1 bis 40, Fehlerkorrektur L und M. Ohne Bibliothek und ohne Zugriff auf die Seite.
   QR.matrix(text,{stufe:'M'}) → {n: Module je Seite, v: Fassung, stufe, maske, an(x,y): dunkel?}
   QR.pfad(m) → dunkle Module als SVG-Pfad in Modulmaßen. Ringsum gehören vier helle Module Rand. */
const QR=(()=>{
/* Prüfwörter je Block und Zahl der Blöcke, Stelle = Fassung − 1 */
const PRUEF={L:[7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
 M:[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28]};
const BLOECKE={L:[1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
 M:[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]};
/* Module, die für Daten und Prüfwörter übrig bleiben */
const roh=v=>{let r=(16*v+128)*v+64;if(v>1){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>6)r-=36}return r};
const woerter=v=>roh(v)>>3,daten=(v,s)=>woerter(v)-PRUEF[s][v-1]*BLOECKE[s][v-1];
/* Bytes, die in eine Fassung passen: ohne Kennung (4 Bit) und Länge (8 oder 16 Bit) */
const platz=(v,s)=>Math.floor((daten(v,s)*8-4-(v<10?8:16))/8);

/* ---- Reed-Solomon über GF(256), Polynom 0x11D ---- */
const mal=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=z<<1^(z>>>7)*0x11D;z^=(b>>>i&1)*a}return z};
function teiler(grad){
 const r=new Uint8Array(grad);r[grad-1]=1;let w=1;
 for(let i=0;i<grad;i++){for(let j=0;j<grad;j++){r[j]=mal(r[j],w);if(j+1<grad)r[j]^=r[j+1]}w=mal(w,2)}
 return r}
function rest(d,t){
 const r=new Uint8Array(t.length);
 for(const b of d){const f=b^r[0];r.copyWithin(0,1);r[r.length-1]=0;for(let i=0;i<t.length;i++)r[i]^=mal(t[i],f)}
 return r}

/* ---- Text zu Codewörtern: Kennung, Länge, Bytes, Auffüllen, in Blöcken verschachtelt ---- */
function codewoerter(b,v,s){
 const bits=[],leg=(w,n)=>{for(let i=n-1;i>=0;i--)bits.push(w>>>i&1)},voll=daten(v,s)*8;
 leg(4,4);leg(b.length,v<10?8:16);for(const x of b)leg(x,8);
 leg(0,Math.min(4,voll-bits.length));leg(0,(8-bits.length%8)%8);for(let f=0xEC;bits.length<voll;f^=0xEC^0x11)leg(f,8);
 const D=Uint8Array.from({length:voll/8},(_,i)=>parseInt(bits.slice(i*8,i*8+8).join(''),2));
 const nb=BLOECKE[s][v-1],np=PRUEF[s][v-1],ges=woerter(v),kurz=nb-ges%nb,lang=Math.floor(ges/nb)-np,t=teiler(np),B=[];
 for(let i=0,k=0;i<nb;i++){const d=D.slice(k,k+=lang+(i<kurz?0:1));B.push({d,p:rest(d,t)})}
 const o=[];
 for(let i=0;i<=lang;i++)for(const z of B)if(i<z.d.length)o.push(z.d[i]);
 for(let i=0;i<np;i++)for(const z of B)o.push(z.p[i]);
 return o}

/* ---- Feste Muster ---- */
const ausricht=v=>{if(v===1)return[];const n=Math.floor(v/7)+2,s=v===32?26:Math.ceil((v*4+4)/(n*2-2))*2,r=[6];for(let p=v*4+10;r.length<n;p-=s)r.splice(1,0,p);return r};
const MASKE=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
function matrix(text,{stufe='M'}={}){
 const b=new TextEncoder().encode(text);let v=1;while(v<=40&&platz(v,stufe)<b.length)v++;
 if(v>40)throw Error('Der Text ist zu lang für einen QR-Code.');
 const n=v*4+17,M=new Uint8Array(n*n),fest=new Uint8Array(n*n),setz=(x,y,w)=>{M[y*n+x]=w?1:0;fest[y*n+x]=1};
 for(let i=0;i<n;i++){setz(6,i,i%2===0);setz(i,6,i%2===0)}
 for(const[cx,cy]of[[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<n&&y>=0&&y<n)setz(x,y,d!==2&&d!==4)}
 const A=ausricht(v),e=A.length-1;
 A.forEach((x,i)=>A.forEach((y,j)=>{if(i===0&&j===0||i===0&&j===e||i===e&&j===0)return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)setz(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
 if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>>11)*0x1F25;const w=v<<12|r;for(let i=0;i<18;i++){const a=n-11+i%3,c=Math.floor(i/3),k=w>>>i&1;setz(a,c,k);setz(c,a,k)}}
 /* Formatangabe: Fehlerkorrektur und Maske, durch BCH gesichert */
 const format=m=>{
  const d=(stufe==='L'?1:0)<<3|m;let r=d;for(let i=0;i<10;i++)r=r<<1^(r>>>9)*0x537;const w=(d<<10|r)^0x5412,bit=i=>w>>>i&1;
  for(let i=0;i<=5;i++)setz(8,i,bit(i));setz(8,7,bit(6));setz(8,8,bit(7));setz(7,8,bit(8));for(let i=9;i<15;i++)setz(14-i,8,bit(i));
  for(let i=0;i<8;i++)setz(n-1-i,8,bit(i));for(let i=8;i<15;i++)setz(8,n-15+i,bit(i));setz(8,n-8,1)};
 format(0);
 /* Daten im Zickzack von rechts unten, je zwei Spalten */
 const C=codewoerter(b,v,stufe);let i=0;
 for(let r=n-1;r>=1;r-=2){if(r===6)r=5;for(let k=0;k<n;k++)for(let j=0;j<2;j++){const x=r-j,y=(r+1&2)===0?n-1-k:k;if(!fest[y*n+x]&&i<C.length*8){M[y*n+x]=C[i>>3]>>>7-(i&7)&1;i++}}}
 const wende=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fest[y*n+x]&&MASKE[m](x,y)===0)M[y*n+x]^=1};
 let best=0,min=Infinity;for(let m=0;m<8;m++){wende(m);format(m);const s=strafe(M,n);if(s<min){min=s;best=m}wende(m)}
 wende(best);format(best);
 return{n,v,stufe,maske:best,an:(x,y)=>M[y*n+x]===1}}
/* Bewertung einer Maske: lange Läufe, Blöcke, Muster wie ein Suchzeichen, Ungleichgewicht von hell und dunkel */
function strafe(M,n){
 let s=0,dunkel=0;
 for(let a=0;a<n;a++)for(const f of[k=>M[a*n+k],k=>M[k*n+a]]){
  let lauf=0,alt=-1,reihe=0;
  for(let k=0;k<n;k++){
   const w=f(k);if(w===alt){lauf++;if(lauf===5)s+=3;else if(lauf>5)s++}else{alt=w;lauf=1}
   reihe=(reihe<<1|w)&0x7FF;if(k>9&&(reihe===0x05D||reihe===0x5D0))s+=40}}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const w=M[y*n+x];dunkel+=w;if(x<n-1&&y<n-1&&w===M[y*n+x+1]&&w===M[(y+1)*n+x]&&w===M[(y+1)*n+x+1])s+=3}
 return s+Math.floor(Math.abs(dunkel*20-n*n*10)/(n*n))*10}
const pfad=m=>{let d='';for(let y=0;y<m.n;y++)for(let x=0;x<m.n;x++){if(!m.an(x,y))continue;let l=1;while(x+l<m.n&&m.an(x+l,y))l++;d+=`M${x} ${y}h${l}v1h-${l}z`;x+=l}return d};
return{matrix,pfad,platz}
})();
