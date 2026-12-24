'use strict';
/* Beispiel: ein erfundener Plan über gut zwei Jahre, zum Ansehen beim ersten Start. Kein Bezug zu einer wirklichen Person.
   Alle Tage zählen ab heute, deshalb sieht er immer aktuell aus. Beispiel.plan(heute) → {items,x,cap} wie im Speicher.
   Gezeigt wird er nur über Store.probe, also nie gespeichert und nie abgeglichen (siehe start.js). */
const Beispiel=(()=>{
/* Ziel: [Kürzel, Titel, Bereich, Warum, Etappen]. Etappe: [Titel, Schritte].
   Schritt: [Titel, Frist in Tagen ab heute, Stunden, Angaben]. Angaben:
   f erledigt so viele Tage nach der Frist, z erfasste Zeit als Anteil der Schätzung, v so oft verschoben, p geplant in Tagen ab heute, k Kosten,
   n Nutzen, r Risiko, j Freude (1 bis 10), s Sicherheit in Prozent, m Pflicht, x fester Termin, a Nummern der Vorgänger im selben Ziel,
   b bester und c schlechtester Fall in Stunden, i Notiz, q geparkt */
const ZIELE=[
['bau','Gartenhaus bauen','projekt','Platz für Räder und Werkzeug und im Sommer ein trockener Arbeitsplatz.',[
 ['Planung',[
  ['Platz ausmessen und Skizze zeichnen',-128,2,{f:-2,z:1.1}],
  ['Abstand zur Grenze beim Bauamt erfragen',-118,1,{f:6,z:.8}],
  ['Drei Bausätze vergleichen',-105,3,{f:0,z:1.5}],
  ['Bausatz bestellen',-92,1,{f:-1,z:1,k:1480}]]],
 ['Fundament',[
  ['Fläche abstecken und Rasen abtragen',-60,5,{f:-1,z:1.2}],
  ['Kies und Platten liefern lassen',-48,1,{f:3,k:260}],
  ['Kies einbauen und verdichten',-30,8,{f:11,z:1.6}],
  ['Punktfundamente setzen',-6,7,{z:.9,v:3,p:2,a:[7],n:8,r:7,s:80,b:5,c:12,i:'Beton trocknet langsam, wenn es unter 5 Grad hat.'}],
  ['Höhen nachmessen und ausgleichen',5,2,{a:[8],n:7,s:90}]]],
 ['Aufbau',[
  ['Helfer für zwei Wochenenden anfragen',3,.5,{p:0,n:8,j:7}],
  ['Bretter lasieren',31,9,{n:5,j:4,b:7,c:13}],
  ['Bodenrahmen legen',30,4,{a:[9],n:7}],
  ['Wände aufstellen',44,10,{a:[10,12],n:8,r:5,s:80,b:7,c:15,x:1}],
  ['Dachbalken und Platten montieren',58,9,{a:[13],n:8,r:6,b:7,c:14}],
  ['Dachpappe verlegen',66,5,{a:[14],k:120,n:8}],
  ['Tür und Fenster einsetzen',72,4,{a:[14],n:7}]]],
 ['Ausbau',[
  ['Regal und Werkbank bauen',100,8,{a:[16],k:140,n:6,j:9}],
  ['Regenrinne und Tonne anschließen',106,3,{a:[15],k:75,n:5}],
  ['Strom vom Elektriker legen lassen',128,0,{a:[16],k:390,n:6}],
  ['Räder und Werkzeug einräumen',140,2,{a:[17],n:7,j:8}],
  ['Ideen für die Beleuchtung sammeln','',0,{n:3,j:8}]]]]],
['spa','Spanisch-Prüfung B1','studium','Im Urlaub mehr verstehen als die Speisekarte, und ein Nachweis für später.',[
 ['Grundlagen',[
  ['Einstufungstest machen',-225,1,{f:0,z:1}],
  ['Kurs an der Volkshochschule buchen',-214,.5,{f:-3,k:168}],
  ['Lehrbuch, Kapitel 1 bis 4',-170,14,{f:-1,z:1.1}],
  ['Lehrbuch, Kapitel 5 bis 8',-110,16,{f:12,z:1.3}],
  ['Lehrbuch, Kapitel 9 bis 12',-45,16,{f:4,z:1.2}]]],
 ['Sprechen und Hören',[
  ['Partner für ein Tandem finden',-150,2,{f:20,z:.9}],
  ['Zehn Gespräche im Tandem führen',26,10,{z:.7,a:[6],n:8,j:8,b:8,c:14}],
  ['Drei Hörbücher auf Spanisch hören',30,12,{z:.3,n:6,j:7}],
  ['Fünf Briefe schreiben und korrigieren lassen',33,6,{v:1,n:7,j:4}]]],
 ['Prüfung',[
  ['Zur Prüfung anmelden',-3,.5,{p:0,k:190,n:10,r:9,s:95,m:1,i:'Das Formular verlangt eine Kopie des Ausweises.'}],
  ['Modelltest 1 unter Zeitdruck schreiben',20,3,{a:[5],n:9,s:85}],
  ['Fehler auswerten und Lücken füllen',40,8,{a:[11],n:9,b:5,c:14}],
  ['Modelltest 2 unter Zeitdruck schreiben',56,3,{a:[12],n:8}],
  ['Mündliche Prüfung proben',64,5,{a:[7],n:8,r:6}],
  ['Prüfung ablegen',75,4,{a:[10,13,14],n:10,r:8,s:70,m:1,x:1}]]]]],
['lau','Halbmarathon laufen','leben','Einmal die ganze Strecke schaffen und danach fit bleiben.',[
 ['Ausdauer aufbauen',[
  ['Untersuchung beim Sportarzt',-172,1,{f:8,k:90}],
  ['Laufschuhe mit Beratung kaufen',-160,1.5,{f:-4,z:.8,k:140}],
  ['Fünf Kilometer am Stück laufen',-130,10,{f:-6,z:.75}],
  ['Zehn Kilometer am Stück laufen',-70,18,{f:-2,z:.7}],
  ['Fünfzehn Kilometer am Stück laufen',-12,20,{f:-1,z:.75}],
  ['Kraftübungen für zweimal die Woche festlegen',-20,1,{v:4,n:6,j:2}]]],
 ['Wettkampf',[
  ['Startplatz sichern',-40,.5,{f:-9,z:.5,k:55}],
  ['Achtzehn Kilometer am Stück laufen',17,14,{z:.35,a:[5],n:8,j:7,b:11,c:18}],
  ['Vier Einheiten mit Tempo laufen',29,6,{z:.2,n:6,j:5}],
  ['Testlauf im geplanten Tempo',50,3,{a:[8],n:8,s:80}],
  ['Zwei Wochen ruhiger laufen',65,5,{a:[10],n:7}],
  ['Halbmarathon laufen',68,3,{a:[7,11],n:10,r:6,s:75,j:10,m:1,x:1}],
  ['Zweites Rennen im Herbst suchen',110,1,{q:1}]]]]],
['git','Gitarre lernen','leben','Am Lagerfeuer nicht nur zuhören.',[
 ['Erste Lieder',[
  ['Gitarre ausleihen und stimmen',-115,1,{f:0,z:1}],
  ['Sechs Grundakkorde sicher greifen',-75,15,{f:14,z:1.4}],
  ['Drei Lieder mit Gesang begleiten',19,12,{z:.8,v:1,a:[2],n:7,j:10}]]],
 ['Zupfen',[
  ['Zupfmuster aus dem Übungsheft lernen',112,14,{a:[3],n:6,j:8}],
  ['Ein Stück auswendig spielen',165,12,{a:[4],n:6,j:9}]]],
 ['Auftritt',[
  ['Eigene Gitarre kaufen',175,2,{k:320,n:7,j:10}],
  ['Programm aus sechs Stücken wählen',205,2,{n:5,j:9}],
  ['Sechs Stücke einüben',285,40,{a:[5,7],n:7,j:8,b:30,c:60}],
  ['Im Freundeskreis vorspielen',310,2,{a:[8],n:9,r:5,j:7}]]]]],
['web','Website mit eigenen Fotos','sicht','Die besten Bilder sollen nicht auf einer Festplatte liegen bleiben.',[
 ['Auswahl',[
  ['Alte Festplatten nach Fotos durchsehen',-85,6,{f:16,z:2.1}],
  ['Vierzig Fotos auswählen',-50,4,{f:9,z:1.7}],
  ['Fotos einheitlich bearbeiten',-8,10,{z:1.7,v:2,p:1,a:[2],n:7,j:6,b:8,c:20}],
  ['Zwei Freunde um Rückmeldung bitten',10,1,{a:[3],n:6}]]],
 ['Seite bauen',[
  ['Namen und Adresse reservieren',14,1,{k:18,n:7}],
  ['Aufbau mit drei Seiten skizzieren',26,2,{n:7,j:8}],
  ['Seite im Baukasten umsetzen',88,12,{a:[4,5,6],n:8,b:8,c:20}],
  ['Texte zu den Bildern schreiben',94,6,{a:[2],n:6,j:4}],
  ['Impressum und Datenschutz ergänzen',99,2,{n:6,r:6,j:1}],
  ['Seite veröffentlichen',104,1,{a:[7,8,9],n:9,j:9}]]],
 ['Zeigen',[
  ['Café wegen einer kleinen Ausstellung anfragen',125,1,{a:[10],n:7,r:4}],
  ['Zwölf Abzüge drucken und rahmen',178,6,{a:[11],k:210,n:6,j:8}],
  ['Ausstellung eröffnen',198,4,{a:[12],n:8,j:9}]]]]],
['spa2','Rücklage von 3.000 € aufbauen','geld','Eine kaputte Waschmaschine soll kein Drama sein.',[
 ['Überblick',[
  ['Ausgaben von drei Monaten aufschreiben',-230,4,{f:5,z:.9}],
  ['Versicherungen vergleichen',-190,3,{f:22,z:1.3}],
  ['Handyvertrag kündigen und wechseln',-150,1,{f:-5,z:1}],
  ['Stromtarif vergleichen',-35,1,{f:-2,z:.7}]]],
 ['Sparen',[
  ['Dauerauftrag über 150 € einrichten',-205,.5,{f:0}],
  ['Abos durchgehen und drei kündigen',-14,1,{v:2,n:8,j:3}],
  ['Altes Fahrrad und Objektiv verkaufen',9,3,{p:3,n:7,j:4}],
  ['Zwischenstand nachrechnen',60,1,{n:5}],
  ['Rücklage auf ein Tagesgeldkonto legen',75,1,{a:[8],n:7}],
  ['Nächsten Sparplan festlegen',225,1.5,{a:[9],n:6}]]]]],
['ein','Neue im Team besser einarbeiten','beruf','Die erste Woche soll nicht mehr vom Zufall abhängen.',[
 ['Bestand aufnehmen',[
  ['Vier Leute nach ihren ersten Wochen fragen',-66,3,{f:-2,z:.7}],
  ['Vorhandene Unterlagen sammeln',-52,2,{f:-1,z:1.1}],
  ['Lücken in einer Liste festhalten',-40,2,{f:-1,z:.7}]]],
 ['Leitfaden schreiben',[
  ['Gliederung mit der Leitung abstimmen',-18,1,{f:0,z:1}],
  ['Kapitel für die erste Woche schreiben',6,6,{z:.45,p:1,a:[4],n:8,j:6,b:4,c:9}],
  ['Kapitel für den ersten Monat schreiben',36,8,{a:[5],n:7}],
  ['Checkliste für Zugänge und Geräte',38,2,{n:8}],
  ['Zwei Leute gegenlesen lassen',48,1,{a:[6,7],n:7}]]],
 ['Probelauf',[
  ['Eine Einarbeitung damit begleiten',115,8,{a:[8],n:9,r:5}],
  ['Rückmeldung einarbeiten',130,4,{a:[9],n:7}],
  ['Ergebnis im Team vorstellen',145,3,{a:[10],n:8,r:4,m:1}]]]]]];
/* Messziele: [Kürzel, Angaben, Beginn, wie oft etwas eingetragen ist (0 bis 1), Wert(r)] */
const MESS=[
 ['gitarre',{t:'Gitarre üben',per:'d',ty:'min',so:20,sch:10,b:'leben',g:'git'},-90,.72,r=>10*Math.round(1+3*r())],
 ['vokabeln',{t:'Vokabeln wiederholen',per:'d',ty:'ja',so:1,wd:'12345',b:'studium',g:'spa'},-120,.8,()=>1],
 ['laufen',{t:'Laufen',per:'w',ty:'ja',so:3,b:'leben',g:'lau'},-150,.4,()=>1]];
const TAGEBUCH=[[-41,'Fünf Tage Regen. Der Kies liegt noch vor der Garage, dafür ist die Fotoauswahl fertig geworden.'],
 [-19,'Beim Tandem das erste Mal eine halbe Stunde nur Spanisch gesprochen. Danach war ich müde, aber es ging.'],
 [-13,'Fünfzehn Kilometer, die letzten zwei gegen den Wind.'],
 [-4,'Zu viel auf einmal: Fundament, Fotos und Anmeldung. Morgen zuerst die Anmeldung.']];

function plan(heute=P.today()){
 const r=Mathe.rng(20),items={},x={},tag=n=>P.addD(heute,n),id=(z,n)=>'bsp-'+z+(n?'-'+n:'');let ord=0;
 /* Erfasste Zeit: rückwärts vom letzten Tag in Blöcken bis zwei Stunden, dazwischen freie Tage */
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
 /* Gesamtziel mit monatlichem Eintrag und zwei Sonderposten */
 x['m/bsp-ruecklage']={t:'Zurückgelegt',per:'g',ty:'n',so:3000,un:'€',sch:50,b:'geld',g:id('spa2'),s:tag(-205),e:tag(240),ord:4};
 for(const[d,w]of[[-203,150],[-172,150],[-142,150],[-120,85],[-111,150],[-81,150],[-50,150],[-28,120],[-20,150]]){const t=tag(d),k='l/bsp-ruecklage/'+t.slice(0,7);x[k]??={};x[k][t.slice(8)]=w}
 for(const[d,t]of TAGEBUCH)x['j/'+tag(d)]={t};
 x['o/std']={w1:1.5,w2:1.5,w3:1.5,w4:1.5,w5:0,w6:4,w7:2};
 return{items,x,cap:12}}
return{plan}})();
