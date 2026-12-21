function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true;found={Antigravity:true};room().bound={root:'/demo'};room().dispatchMode='direct';room().chair=3
const api=webkit.messageHandlers.host,old=api.postMessage
api.postMessage=a=>{if(a.op!=='ask')old(a)}
$('q').value='查看工作区'
let task=run(),id=live.id,m=live.worker
let rows=[{seq:1,plan:[{text:'检查',status:'in_progress'}]},{seq:2,delta:'准备'},{seq:3,action:'cmd',title:'pwd',status:'in_progress'}].map(x=>JSON.stringify(x))
onProgress(id,rows)
assert.equal(m.text,'准备');assert.equal(m.progress.plan.length,1);assert(m.pending)
onProgress(id,rows.concat([JSON.stringify({seq:4,delta:'检查'}),JSON.stringify({seq:5,action:'cmd',status:'completed'})]))
assert.equal(m.text,'准备检查');assert.equal(m.progress.actions.length,1);assert.equal(m.progress.actions[0].status,'completed')
assert.equal(live.counts.all,1);assert.equal(live.counts.done,1)
assert.equal($('livePanel').hidden,false)
live.lastAt=Date.now()-65000;syncStatus()
assert.equal($('runPhase').textContent,'等待新输出')
onProgress(id,rows);assert.equal($('runPhase').textContent,'等待新输出')
onProgress(id,[JSON.stringify({seq:6,activity:true})])
assert.equal($('runPhase').textContent,'执行中')
assert.equal(m.progress.actions[0].title,'pwd')
let many=Array.from({length:101},(_,n)=>JSON.stringify({seq:7+n,action:'tool'+n,status:'failed'}))
onProgress(id,many)
assert.equal(m.progress.actions.length,100);assert.equal(live.counts.all,102)
assert.equal(live.counts.failed,101)
receive(id,'完成',false);await task
assert($('livePanel').hidden)
assert.equal(m.text,'完成');assert(!m.pending);assert.equal(m.progress.count,102)
console.log('progress passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
