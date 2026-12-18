function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
let deep=rooms.find(r=>r.name==='DeepSeek')
assert.equal(deep.model,'deepseek-auto')
assert.equal(selectModel(deep,'@DeepSeek 整理死锁排查记录').model,'deepseek-v4.1-flash')
assert.equal(selectModel(deep,'定位 SRIO 偶发丢包根因').model,'deepseek-v4-pro')
assert.equal(selectModel(deep,'检查文件',3).model,'deepseek-v4-pro')
assert.equal(selectModel(deep,'整理死锁报告',1).model,'deepseek-v4.1-flash')
assert.equal(selectModel({...deep,model:'deepseek-v4.1-flash'},'重构',4).model,'deepseek-v4.1-flash')
let previous=JSON.parse(saved)
let oldFriend=previous.rooms.find(r=>r.name==='DeepSeek')
delete oldFriend.flashDefaultApplied;delete oldFriend.deepRoutingV1
oldFriend.model='deepseek-v4-pro'
receive('',JSON.stringify(previous))
assert.equal(rooms.find(r=>r.name==='DeepSeek').model,'deepseek-auto')
rooms.find(r=>r.name==='DeepSeek').model='deepseek-v4-pro'
save();receive('',saved)
assert.equal(rooms.find(r=>r.name==='DeepSeek').model,'deepseek-v4-pro')

assert.equal(room().name,'旧群');assert.deepEqual(room().members,[0,1])
let n=rooms.length;receive('',saved);assert.equal(rooms.length,n)
edit(-1);$('nick').value='评委';$('model').value='glm-5.4';$('role').value='审稿';$('commit').onclick();assert.equal(idx,n)
editGroup(-1);$('titlebox').value='新群';selected=[n,0,1,2];$('chair').value=n;$('limit').value=2;$('confirmBtn').onclick();assert.equal($('dispatchMode').value,'work');$('dispatchMode').value='talk';$('dispatchMode').onchange()
$('rounds').value='2';$('q').value='test';let p=run();assert.equal(calls.length,2);await p;assert.equal(calls.length,8);assert.equal(calls[0].model,'glm-5.4');assert(calls[4].q.includes('replyCodex'));await run(null,true);assert.equal(calls[8].model,'glm-5.4')
$('q').value='stop';let r=run();$('go').onclick();await r;assert(!room().list.some(m=>m.pending));let original=idx;let messages=room().list.length;room().draft='草稿';editGroup(idx);$('dropGroup').onclick();$('keep').onclick();assert(!room().deleted);$('dropGroup').onclick();$('deleteNow').onclick();assert(rooms[original].deleted);assert.notEqual(idx,original);receive('',saved);assert.equal($('trash').hidden,false);restore(original);assert.equal(room().draft,'草稿');assert.equal(room().list.length,messages);assert.equal(room().chair,n);assert.equal($('trash').hidden,true);while(!room().channel){editGroup(idx);$('deleteNow').onclick()}assert(room().channel);receive('',saved);restore(original);assert.equal(room().list.length,messages);$('handoff').checked=true
let a=rooms[n];assert.equal(delegate(room(),{text:'转交 @Codex：测试',uid:n}).uid,0);assert(!delegate(room(),{text:'转交 @陌生人：测试',uid:n}));assert(!delegate(room(),{text:'转交 @Codex：测试',uid:0}));let base=calls.length
$('q').value='@评委 测试';await run();assert.equal(calls.length,base+1);assert(calls.at(-1).q.includes('转交 @'));assert.equal(calls.at(-1).effort,'low')
edit(n);$('effort').value='max';$('budget').value='64';$('commit').onclick();receive('',saved);assert.equal(room().effort,'max')
$('notes').value='只用于评委的记忆';$('remember').onclick()
$('q').value='你好';await run();assert.equal(calls.at(-1).effort,'max');assert.equal(calls.at(-1).window,'65536');assert(calls.at(-1).q.includes('只用于评委的记忆'))
let u={memo:'保留记忆',list:[{who:'我',text:'重要约束'} ,...Array.from({length:80},()=>({who:'A',text:'甲'.repeat(3000)})),{who:'我',text:'最新问题'}]}
let z=contextFor({budget:'32',channel:'Codex'},u,'最新问题')
assert(z.tag.includes('已摘录'));assert(z.ctx.includes('重要约束')&&z.ctx.includes('最新问题')&&z.ctx.includes('保留记忆'));assert(units(z.ctx)<32768)
assert.equal(tune({channel:'Kimi'},'复杂决策',false,1,0).effort,'max');assert.equal(tune({channel:'Codex'},'架构设计',false,1,0).effort,'xhigh')
enter(original);await forward(room(),[{uid:0,text:'转交 @评委：检查',label:'回答'}],epoch);assert.equal(calls.at(-1).effort,'max');assert.equal(calls.at(-1).window,'65536');assert(!calls.at(-1).q.includes('只用于评委的记忆'));assert(calls.every(c=>!c.q.includes('400字')));console.log('passed')})()`)
