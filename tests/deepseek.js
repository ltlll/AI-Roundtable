function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room(),i=rooms.findIndex(a=>a.name==='DeepSeek')
activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true;found={Antigravity:true,CodeBuddy:true}
r.chair=3;r.members=[3,i];r.bound={root:'/demo'};r.dispatchMode='direct'
let trace=[],level=3
webkit.messageHandlers.host.postMessage=a=>{
 if(a.op==='team')return setImmediate(()=>receive(a.id,JSON.stringify({quota:'可用'}),false))
 if(a.op!=='ask')return
 trace.push(a)
 setImmediate(()=>receive(a.id,trace.length===1?JSON.stringify([{id:i,task:'检查驱动',level}]):'完成',false))
}
for(let difficulty of [3,1]){
 level=difficulty;trace=[]
 $('q').value='分析 SRIO 偶发丢包根因';await run()
 let expected=level===3?'deepseek-v4-pro':'deepseek-v4.1-flash'
 assert.equal(trace[1].model,expected)
 assert(r.list.some(m=>m.choice?.includes(expected)))
 assert.equal(rooms[i].model,'deepseek-auto')
}
trace=[];$('q').value='@DeepSeek 分析偶发死锁';await run()
assert.equal(trace[0].model,'deepseek-v4-pro')
console.log('DeepSeek routing passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
