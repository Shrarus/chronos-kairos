/* Echte Klicks und Tipps auf die fünf Strukturpunkte. HANDY=1 LOOK=stadt LEER=1 node tests/klick.js */
const T=require('./lib'),{ok,D}=T,H=!!process.env.HANDY,look=process.env.LOOK||'arkan',plan=process.env.LEER?'leer':D.plan({n:120});
T.run(async()=>{const t=await T.auf(H?{w:390,h:844,touch:true,look,plan,warte:1200,jetzt:0}:{w:1440,h:1000,look,plan,warte:1200}),p=t.p;
 if(await p.evaluate(()=>!!document.querySelector('dialog[open]'))){await p.keyboard.press('Escape');await p.waitForTimeout(300)}
 for(const id of['bruch','wasser','visier','gefuege','chronik']){
  const b=p.locator(`[data-linse="${id}"]`);await(H?b.tap():b.click());await p.waitForTimeout(1700);
  ok(id+' offen',await p.evaluate(i=>Linsen.offen?.id===i&&!Linsen.O.m.fehler,id));ok(id+' Tafel',await p.evaluate(()=>document.querySelector('#linsenTafel').textContent.length>60));ok(id+' Breite',await t.ueber()<=0,await t.ueber())}
 await p.keyboard.press('Escape');await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForTimeout(500);ok('zurück zur Karte',await p.evaluate(()=>!Linsen.offen))});
