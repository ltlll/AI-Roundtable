function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
const r=room()
r.members=[0,1];r.dispatchMode='normal'
found={Codex:true,Kimi:true}
const draft=photoDraft()
draft.items=[{src:'data:image/png;base64,RAW_ONE',thumb:'thumb1'},{src:'data:image/png;base64,RAW_TWO',thumb:'thumb2'}]
draw()
assert.equal(draft.reader,'Codex')
const api=webkit.messageHandlers.host,orig=api.postMessage
let fail=true
api.postMessage=a=>{
 if(a.op==='vision'){
  assert.equal(a.who,'Codex');assert.deepEqual(a.photos,['RAW_ONE','RAW_TWO'])
  assert.equal(a.remote,fail?'no':'yes')
  return setImmediate(()=>receive(a.id,fail?'failed':JSON.stringify({keys:['id1','id2'],text:'识图结果 12345'}),fail))
 }
 orig(a)
}
$('q').value='分析截图';$('target').value='';$('rounds').value='1'
const first=run()
assert.equal(r.list.at(-1).text,'分析截图')
assert.equal(r.list.at(-1).photos.length,2)
assert.equal($('q').value,'');assert.equal(draft.items.length,0)
assert.equal($('photoTray').hidden,true)
await first
assert.equal(calls.length,0);assert(r.list.at(-1).err)
restorePhotos(r.list.at(-1))
assert.equal(draft.items.length,2);assert.equal($('q').value,'分析截图')
fail=false;activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true
const second=run()
assert.equal($('q').value,'')
$('q').value='下一条';$('q').oninput()
await second
assert.equal($('q').value,'下一条')
assert.equal(r.draft,'下一条')
assert.equal(r.list.filter(m=>m.photos).length,1)
assert.equal(calls.length,2)
for(const a of calls){assert(a.q.includes('识图结果 12345'));assert(!a.q.includes('RAW_ONE'))}
assert.equal(r.list.find(m=>m.photos).photos.length,2)
assert(!saved.includes('RAW_TWO'));assert.equal(draft.items.length,0)
console.log('image routing, retries and group context passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
