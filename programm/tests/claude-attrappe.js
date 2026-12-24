#!/usr/bin/env node
'use strict';
/* Ein nachgemachtes Claude Code für tests/claude.js. Es spielt aufgezeichnete Ausgaben aus claude-stroeme/ ab und schreibt auf, wie es gerufen wurde.
   Gesteuert über die Umgebung: ATTRAPPE_FALL, ATTRAPPE_FASSUNG, ATTRAPPE_ANMELDUNG, ATTRAPPE_ORT (dorthin kommt das Protokoll), ATTRAPPE_STROEME. */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const a=process.argv.slice(2),E=process.env,fall=E.ATTRAPPE_FALL||'frage',ort=E.ATTRAPPE_ORT;
const merke=(n,o)=>{if(ort)fs.writeFileSync(path.join(ort,n),JSON.stringify(o))};
const schlaf=ms=>new Promise(r=>setTimeout(r,ms)),raus=b=>new Promise(r=>process.stdout.write(b,r));
(async()=>{
 if(a.includes('--version')){if(fall==='kaputt-version'){process.stderr.write('Segmentation fault\n');process.exit(3)}console.log((E.ATTRAPPE_FASSUNG||'2.1.358')+' (Claude Code)');return}
 if(a.includes('auth')){
  const w=E.ATTRAPPE_ANMELDUNG||'abo';if(w==='muell'){console.log('kein JSON');process.exit(1)}
  const o={abo:{loggedIn:true,authMethod:'claude.ai',apiProvider:'firstParty',subscriptionType:'max',email:'person@example.org',organization:'Beispiel'},skript:{loggedIn:true,authMethod:'oauth_token',apiProvider:'firstParty'},
   schluessel:{loggedIn:true,authMethod:'api_key',apiProvider:'firstParty'},andere:{loggedIn:true,authMethod:'third_party',apiProvider:'bedrock'},keine:{loggedIn:false,authMethod:'none',apiProvider:'firstParty'}}[w];
  console.log(JSON.stringify(o,null,1));process.exitCode=o.loggedIn?0:1;return}
 /* Ab hier wie „claude -p“ */
 const ein=[];for await(const d of process.stdin)ein.push(d);
 const i=a.indexOf('--system-prompt-file'),datei=i<0?'':a[i+1];let system='',modus=0;try{system=fs.readFileSync(datei,'utf8');modus=fs.statSync(datei).mode&0o777}catch(_){}
 merke('ruf.json',{args:a,env:E,cwd:process.cwd(),inhalt:fs.readdirSync(process.cwd()),ein:Buffer.concat(ein).toString('utf8'),system,datei,modus,pid:process.pid});
 const strom=n=>fs.readFileSync(path.join(E.ATTRAPPE_STROEME,n+'.jsonl'));
 const kopf='{"type":"system","subtype":"init","tools":[],"model":"claude-haiku-5-5","apiKeySource":"none"}\n';
 if(fall==='flagge'){process.stderr.write("error: unknown option '--json-schema'\n");process.exit(1)}
 if(fall==='absturz'){await raus(kopf);process.stderr.write('panic: etwas ging schief\n');process.exit(7)}
 if(fall==='stumm')process.exit(0);
 if(fall==='haengt'||fall==='haengt-kind'){
  const kind=fall==='haengt-kind'?spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'}):null;
  merke('pids.json',[process.pid,kind?.pid].filter(Boolean));process.on('SIGTERM',()=>{});await raus(kopf);setInterval(()=>{},1000);return}
 if(fall==='werkzeug'){await raus(kopf.replace('[]','["Bash","Read"]'));setInterval(()=>{},1000);return}
 if(fall==='riesig'){await raus(kopf);await raus('{"type":"system","subtype":"unfug","x":"'+'ä'.repeat(9e6)+'"}\n');await raus(strom('frage'));return}
 if(fall==='endlos'){await raus(kopf+'{"type":"stream_event","event":{"type":"message_start","message":{"id":"m1"}}}\n{"type":"stream_event","event":{"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}}\n');
  const z=JSON.stringify({type:'stream_event',event:{type:'content_block_delta',index:0,delta:{type:'text_delta',text:'viel Text '.repeat(1e4)}}})+'\n';for(;;)await raus(z)}
 if(fall==='nachlauf'){await raus(strom('frage'));merke('pids.json',[process.pid]);process.on('SIGTERM',()=>{});setInterval(()=>{},1000);return}
 if(fall==='neuanfang'){
  /* Verbindung reißt mitten in der Antwort, Claude Code beginnt die Nachricht neu */
  const s=o=>JSON.stringify({type:'stream_event',event:o})+'\n',T=(id,t)=>s({type:'message_start',message:{id}})+s({type:'content_block_start',index:0,content_block:{type:'text',text:''}})+s({type:'content_block_delta',index:0,delta:{type:'text_delta',text:t}});
  await raus(kopf+T('m1','Ein halber Sa')+'{"type":"system","subtype":"api_retry","attempt":1,"max_retries":4,"error_status":529,"error":"overloaded"}\n'+T('m2','Ein ganzer Satz.')+s({type:'message_stop'})+'{"type":"result","subtype":"success","is_error":false,"result":"Ein ganzer Satz.","stop_reason":"end_turn","usage":{"input_tokens":5,"output_tokens":6}}\n');return}
 if(fall==='zusatz'){await raus(strom('frage').toString().replace('"isUsingOverage":false','"isUsingOverage":true'));return}
 if(fall==='anderer-zahler'){await raus(strom('frage').toString().replace('"apiKeySource":"none"','"apiKeySource":"/login managed key"').split('\n').filter(z=>!z.includes('rate_limit_event')).join('\n'));return}
 if(fall==='zerhackt'){
  /* in winzigen Stücken, auch mitten in Umlauten */
  const b=strom('aendern');for(let p=0,n=1;p<b.length;p+=n){n=1+(p*7)%911;await raus(b.subarray(p,p+n));if(p%13===0)await schlaf(1)}return}
 if(fall==='ohne-ende'){const b=strom('frage');await raus(b.subarray(0,b.length-1));return}
 const b=strom(fall);await raus(b);if(/"is_error":true/.test(b))process.exitCode=1})();
