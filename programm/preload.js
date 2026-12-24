'use strict';
/* Das Einzige, was die Seite vom Programm sieht: window.kairosProgramm. js/programm.js macht daraus „Programm“.
   Alles hier sind schlichte Werte und feste Anfragen. main.js und claude.js prüfen bei jeder den Absender und die Angaben. */
const{contextBridge,ipcRenderer}=require('electron');
let info={};try{info=JSON.parse(decodeURIComponent(process.argv.find(a=>a.startsWith('--kairos=')).slice(9)))}catch(_){}

contextBridge.exposeInMainWorld('kairosProgramm',{
 art:'desktop',fassung:String(info.fassung||''),system:String(info.system||''),ordner:String(info.ordner||''),
 zahl:(n,bild)=>ipcRenderer.invoke('kairos:zahl',n,bild),
 ordnerZeigen:()=>ipcRenderer.invoke('kairos:ordner'),
 zeigen:()=>ipcRenderer.invoke('kairos:zeigen'),
 claude:{
  stand:o=>ipcRenderer.invoke('claude:stand',o),
  frag:a=>ipcRenderer.invoke('claude:frag',a),
  abbruch:nr=>ipcRenderer.invoke('claude:abbruch',nr),
  terminal:was=>ipcRenderer.invoke('claude:terminal',was),
  hoer(f){const l=(_,x)=>f(x);ipcRenderer.on('claude:ereignis',l);return()=>{ipcRenderer.removeListener('claude:ereignis',l)}}}});
