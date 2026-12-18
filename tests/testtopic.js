function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let r=room();r.memo='项目私有约束';$('target').value='0'
async function send(t){$('q').value=t;await run()}
await send('帮我设计应用图标');await send('继续优化这个图标');assert(!r.threads)
await send('请帮我规划北京旅游行程');assert.equal(r.threads.length,1);assert(!calls.at(-1).q.includes('项目私有约束'));assert(!calls.at(-1).q.includes('应用图标'))
receive('',saved);switchTask(0);r=room();assert.equal(r.memo,'项目私有约束');assert.equal(r.list.length,4)
$('target').value='0'
for(let j=0;j<100;j++)r.list.push({who:'我',text:'确认保留蓝色图标'})
await send('继续');assert(r.brief.includes('蓝色图标'));assert(calls.at(-1).q.includes('项目私有约束'));assert(calls.at(-1).q.includes('蓝色图标'));assert.equal(r.list.length,2)
await send('新任务：处理发票');assert(!calls.at(-1).q.includes('蓝色图标'));assert(!r.brief)
await send('继续整理');splitHere(r.list[2]);assert.equal(r.list.length,2);assert.equal(r.threads[0].list.length,2)
receive('',saved);assert.equal(room().threads.length,4);switchTask(0);assert.equal(room().list[0].text,'新任务：处理发票');console.log('threads passed')
})()`)
