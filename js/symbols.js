'use strict';
/* Sets of symbols for the areas of the plan. Each set follows one idea and keeps to it. The sets themselves are in js/symbols-1.js to symbols-3.js, where each comes from is in docs/symbols.md.
   Symbole.dazu({id,name,gruppe,text,quelle,art,z}) adds a set:
     id      short and permanent, it is stored in plans: a-z, 0-9 and -
     name    “Elder Futhark”     gruppe  one of Symbole.GRUPPEN     text  the idea of the set in one or two sentences
     quelle  where the forms come from     art  'drawn' (after a source) or 'computed' (calculated from a rule that the text names)
     z       one line per symbol: name|what it stands for|strokes. Strokes as in js/signs.js, field −10 to 10, y points down.
             The first six lines belong to the six areas the app starts with, in the order Career, Degrees, Visibility, Money, My projects, Life. At least twelve lines.
   Symbole.von('runes:3') → {s:set,i:3,n:name,b:meaning,d:strokes} or null. The number is the position in the set, so lines may be added at the end but never moved. */
const Symbole=(()=>{
const GRUPPEN={alchemie:'Alchemy and the laboratory',himmel:'Stars and planets',magie:'Grimoires and sigils',schrift:'Runes and old scripts',afrika:'Africa and the Caribbean',orient:'Egypt and the Near East',asien:'Asia',zahl:'Numbers and geometry',bau:'Builders and monks',raetsel:'Unread, secret and folk signs'};
const SETS=[],NACH=new Map();
function dazu(s){const z=s.z.trim().split('\n').map((l,i)=>{const[n,b,d]=l.split('|');return{s,i,n,b,d}});s.z=z;SETS.push(s);NACH.set(s.id,s);return s}
const von=r=>{const[a,i]=String(r||'').split(':');return NACH.get(a)?.z[+i]||null};
return{GRUPPEN,SETS,dazu,set:id=>NACH.get(id)||null,von}})();
