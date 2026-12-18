function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
assert.equal(room().name,'旧群');assert.deepEqual(room().members,[0,1])
let n=rooms.length;receive('',saved);assert.equal(rooms.length,n)
edit(-1);$('nick').value='评委';$('model').value='glm-5.4';$('role').value='审稿';$('commit').onclick();assert.equal(idx,n)
editGroup(-1);$('titlebox').value='新群';selected=[n,0,1,2];$('chair').value=n;$('limit').value=2;$('confirmBtn').onclick();assert.equal($('dispatchMode').value,'work');$('dispatchMode').value='talk';$('dispatchMode').onchange()
$('rounds').value='2';$('q').value='test';let p=run();assert.equal(calls.length,2);await p;assert.equal(calls.length,8);assert.equal(calls[0].model,'glm-5.4');assert(calls[4].q.includes('replyCodex'));await run(null,true);assert.equal(calls[8].model,'glm-5.4')
$('q').value='stop';let r=run();$('go').onclick();await r;assert(!room().list.some(m=>m.pending));let original=idx;let messages=room().list.length;room().draft='草稿';editGroup(idx);$('dropGroup').onclick();$('keep').onclick();assert(!room().deleted);$('dropGroup').onclick();$('deleteNow').onclick();assert(rooms[original].deleted);assert.notEqual(idx,original);receive('',saved);assert.equal($('trash').hidden,false);restore(original);assert.equal(room().draft,'草稿');assert.equal(room().list.length,messages);assert.equal(room().chair,n);assert.equal($('trash').hidden,true);while(!room().channel){editGroup(idx);$('deleteNow').onclick()}assert(room().channel);receive('',saved);restore(original);assert.equal(room().list.length,messages);console.log('passed')})()`)
