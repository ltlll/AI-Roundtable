function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room();activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true;found={Codex:true,Kimi:true,Antigravity:true};r.chair=3;r.members=[3,1,0];r.bound={root:'/demo'};r.dispatchMode='direct';r.limit=1
const api=webkit.messageHandlers.host,orig=api.postMessage;let trace=[]
api.postMessage=a=>{
 if(a.op==='team')return setImmediate(()=>receive(a.id,JSON.stringify({cfg:{lead:'Antigravity',backup:'Codex',routes:[['Kimi']],parallel:1,escalate:true},quota:'耗尽'}),false))
 if(a.op==='ask'){
 assert.equal(a.workspace,trace.length===1?'/demo':'');trace.push(a.who);return setImmediate(()=>receive(a.id,trace.length===1?'[{"id":1,"task":"检查设计"}]':'验收完成',false))}
 return orig(a)}
$('q').value='@Antigravity 继续同步归档并检查结果';await run()
assert.deepEqual(trace,['Antigravity','Codex','Antigravity']);assert(r.list.some(m=>m.text.includes('@Codex')));assert(r.list.at(-1).label==='主持总结');assert(!busy)
console.log('remote delegation passed')
})()`)