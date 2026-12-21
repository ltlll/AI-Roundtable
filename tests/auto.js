function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true;found={Antigravity:true};room().bound={root:'/demo'};room().dispatchMode='direct';room().chair=3
let sent=[],api=webkit.messageHandlers.host,old=api.postMessage
api.postMessage=a=>{if(a.op==='ask'||a.op==='permit')sent.push(a);else old(a)}
for(let choice of ['yes','no']){
 $('q').value='查看工作区'
 let task=run(),id=live.id
 assert(id)
 let row=JSON.stringify({seq:1,permit:'a'.repeat(32),detail:'pwd -P'})
 onProgress(id,[row]);assert(pendingPermit)
 $(choice==='yes'?'grantOnce':'denyOnce').onclick()
 assert.equal(sent.at(-1).decision,choice)
 onProgress(id,[row]);assert(!pendingPermit)
 receive(id,'ok',false);await task
}
console.log('approval UI passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
