function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room(),api=webkit.messageHandlers.host,old=api.postMessage,req=[]
api.postMessage=a=>{
 if(a.op==='team'){let b=JSON.parse(a.q);req.push(b);return receive(a.id,JSON.stringify(b.op==='snapshot'?{files:{a:'sample'}}:{root:b.root}))}
 old(a)}
for(let [m,w,on] of [['normal','talk',false],['auto','talk',true],['direct','work',true],['code','work',true]]){
 r.dispatchMode=m;refreshMode();assert.equal($('dispatchMode').value,w);assert.equal($('autoWork').checked,on)}
r.dispatchMode='normal'
$('dispatchMode').value='work';$('dispatchMode').onchange()
$('bindRoot').value='/demo';$('access').value='auto';$('review').value='direct';await $('doBind').onclick()
assert.equal(r.dispatchMode,'direct');$('autoWork').checked=false;$('autoWork').onchange()
$('q').value='修改示例';await run();assert.equal(calls[0].workspace,'/demo');assert.equal(calls[0].remote,'no')
$('bindProject').onclick();$('access').value='ask';await $('doBind').onclick();$('q').value='测试';let promise=run();$('denyRun').onclick();await promise;assert.equal(calls.length,1)
$('bindProject').onclick();$('access').value='read';$('bindFiles').value='a';await $('doBind').onclick()
$('q').value='看看这个文件';await run();assert.equal(calls[1].workspace,'');assert(calls[1].q.includes('sample'))
$('bindProject').onclick();$('access').value='auto';$('review').value='review';await $('doBind').onclick()
assert.equal(r.dispatchMode,'code');assert(!automatic(r))
$('dispatchMode').value='talk';$('dispatchMode').onchange();assert.equal(r.dispatchMode,'normal')
$('dispatchMode').value='work';$('dispatchMode').onchange();assert.equal(r.dispatchMode,'code')
console.log('modes passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
