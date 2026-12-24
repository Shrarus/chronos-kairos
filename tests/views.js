/* All views: no message in the console, no sideways overflow. Usage: node tests/views.js 1440 arkan [height] */
const T=require('./lib'),{ok,D}=T,W=+process.argv[2]||1440,LK=process.argv[3]||'arkan',H=+process.argv[4]||(W<600?844:1000);
T.run(async()=>{const t=await T.auf({w:W,h:H,look:LK,mv:false,ruhe:true,touch:W<1000,plan:D.plan({n:120}),jetzt:D.HEUTE+'T10:00:00'}),p=t.p,V=await p.evaluate(()=>Object.keys(P.VIEW));console.log(V.length,'views');
 for(const v of V){await p.evaluate(v=>{location.hash=v},v);await p.clock.runFor(400);const u=await t.ueber();ok(v+' without overflow',u<=0,u);ok(v+' without a message',!t.log.length,t.log.splice(0).slice(0,3))}});
