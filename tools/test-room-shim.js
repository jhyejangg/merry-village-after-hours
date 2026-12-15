(()=>{const me=Math.random().toString(36).slice(2,10),bc=new BroadcastChannel("mvtest"),peers=new Map;let mine={},subs=[];
const snap=()=>Object.freeze([{peer:me,by:null,isMe:true,sameTab:true,kind:"viewer",guest:false,presence:mine,updatedAt:Date.now()},...[...peers.values()]]);
let cur=snap();const fire=()=>{cur=snap();subs.forEach(f=>f({peers:cur,joined:[],left:[],updated:[]}))};
bc.onmessage=e=>{const d=e.data;if(d.t==="bye"){peers.delete(d.peer)}else{peers.set(d.peer,{peer:d.peer,by:null,isMe:false,sameTab:false,kind:"viewer",guest:false,presence:d.p,updatedAt:Date.now()});if(d.t==="hello")bc.postMessage({t:"p",peer:me,p:mine})}fire()};
const room={presence:async p=>{mine={...mine,...p};for(const k in p)if(p[k]===null)delete mine[k];bc.postMessage({t:"p",peer:me,p:mine});fire()},peers:()=>cur,onPeers:f=>{subs.push(f);setTimeout(()=>f({peers:cur,joined:cur,left:[],updated:[]}));return()=>{}},connected:()=>true};
bc.postMessage({t:"hello",peer:me,p:mine});addEventListener("beforeunload",()=>bc.postMessage({t:"bye",peer:me}));
window.claude={use:async n=>n==="room"?room:null};"shim "+me})()
