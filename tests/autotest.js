function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room();r.dispatchMode='auto';r.limit=1
const api=webkit.messageHandlers.host,orig=api.postMessage;let trace=[]
api.postMessage=a=>{
 if(a.op==='team')return setImmediate(()=>receive(a.id,JSON.stringify({cfg:{lead:'Antigravity',backup:'Codex',routes:[['Kimi']],parallel:1,escalate:true},quota:'可用'}),false))
 if(a.op==='ask'){
 trace.push(a.who);return setImmediate(()=>receive(a.id,trace.length===1?'[{"id":1,"task":"检查设计"}]':'验收完成',false))}
 return orig(a)}
$('q').value='检查方案';await run()
assert.deepEqual(trace,['Codex','Kimi','Codex']);assert(r.list.some(m=>m.text.includes('@Kimi')));assert(r.list.at(-1).label==='主持总结');assert(!busy)
$('q').value='看看现在的派遣安排';await run();assert(r.list.at(-1).text.includes('Kimi'));assert.equal(trace.length,3)
$('q').value='停止测试';let job=run();$('go').onclick();await job;assert(!busy);assert(!live);assert.equal(trace.length,3);console.log('dispatch, query, stop passed')
})()`)
