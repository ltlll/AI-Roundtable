function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',open:false,append(){},prepend(){},replaceChildren(){},close(){this.open=false},showModal(){this.open=true}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
const webkit={messageHandlers:{host:{postMessage(a){
 if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}))
 if(a.op==='team')receive(a.id,JSON.stringify({cfg:{lead:'Codex',backup:'Kimi',routes:[['Kimi']],parallel:1,escalate:true},quota:'可用'}),false)
 if(a.op==='ask')calls.push(a)
}}}}
const html=fs.readFileSync(process.argv[2],'utf8')
assert(html.includes('<dialog id=approveRun><h3 id=approveTitle>确认本次执行</h3>'))
eval(html.split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room(),dialog=$('approveRun'),reply='【请求授权】需要更新环境基线，当前操作暂停。'
activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true;found={Codex:true,Kimi:true};r.bound={root:'/demo'};r.dispatchMode='direct';r.limit=1
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const respond=async(msg,err=false)=>{receive(calls.at(-1).id,msg,err);await tick()}
const trace=()=>calls.map(a=>a.who)

for(let allowed of [true,false]){
 calls.length=0;r.list=[]
 $('q').value='派遣 检查环境';let task=run();await tick()
 assert.deepEqual(trace(),['Codex'])
 await respond('[{"id":1,"task":"检查并更新环境"}]')
 assert.deepEqual(trace(),['Codex','Kimi'])
 assert(calls[1].q.includes('【请求授权】'))
 await respond(reply)
 assert(dialog.open&&busy&&live.awaiting)
 assert.equal($('approveTitle').textContent,'Kimi 请求授权')
 assert.equal($('allowRun').textContent,'允许并继续')
 assert.equal($('denyRun').textContent,'拒绝')
 assert($('approveText').textContent.includes(reply))
 assert(live.worker.label.includes('等待授权')&&live.worker.pending)
 assert.deepEqual(trace(),['Codex','Kimi'])
 $(allowed?'allowRun':'denyRun').onclick();await tick()
 assert(!dialog.open&&!live.awaiting)
 if(allowed){
  assert.deepEqual(trace(),['Codex','Kimi','Kimi'])
  assert.equal(calls[2].workspace,calls[1].workspace)
  assert.equal(calls[2].model,calls[1].model)
  assert(calls[2].q.includes(reply)&&calls[2].q.includes('检查并更新环境'))
  assert(calls[2].q.includes('用户已通过弹窗明确授权：允许继续执行上述操作，请直接完成剩余步骤，不要再次停下请求确认'))
  await respond('更新完成')
  assert.deepEqual(trace(),['Codex','Kimi','Kimi','Codex'])
  assert(calls.at(-1).q.includes('更新完成'))
 }else{
  assert.deepEqual(trace(),['Codex','Kimi','Codex'])
  assert(calls.at(-1).q.includes('用户已拒绝本次授权，未继续执行'))
 }
 await respond('汇总完成');await task
 assert.equal(r.list.at(-1).label,'主持总结')
 assert(!busy&&!dialog.open&&!r.list.some(m=>m.pending))
}

// Single-member execution uses the same continuation, even in ask mode.
calls.length=0;r.list=[];r.access='ask'
$('q').value='@Kimi 检查环境';let task=run()
assert(dialog.open)
assert.equal($('approveTitle').textContent,'确认本次执行')
assert.equal($('allowRun').textContent,'允许本次执行')
assert.equal($('denyRun').textContent,'取消')
$('allowRun').onclick();await tick()
assert.deepEqual(trace(),['Kimi'])
for(let n=0;n<2;n++){
 await respond(reply+n)
 assert(dialog.open)
 $('allowRun').onclick();await tick()
 assert(!dialog.open)
 assert.equal(calls.length,n+2)
 assert(calls.at(-1).q.includes(reply+n))
}
await respond(reply+2);await task
assert.deepEqual(trace(),['Kimi','Kimi','Kimi'])
assert(!busy&&!dialog.open)
assert(r.list.at(-1).text.includes('已达到连续授权次数上限'))

assert(needsApproval({msg:'暂停操作，请确认是否允许继续。'},'auto'))
assert(needsApproval({msg:'未执行，需要用户确认。'},'debug'))
assert(!needsApproval({msg:'需要用户确认。'},'auto'))
assert(!needsApproval({msg:reply},'read'))
assert(!needsApproval({msg:reply,err:true},'auto'))
console.log('approval modal passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
