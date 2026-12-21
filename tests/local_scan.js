function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {children:[],lastElementChild:{},value:'',append(...items){this.children.push(...items)},prepend(...items){this.children.unshift(...items)},replaceChildren(){this.children=[]},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved='',pending=[]
const webkit={messageHandlers:{host:{postMessage(a){
 if(a.op==='load')receive('',a.remote==='yes'?'':saved)
 if(a.op==='save'&&a.remote==='no')saved=a.value
 if(a.op==='scan'){calls.push(a);pending.push(a.id)}
}}}}
const html=fs.readFileSync(process.argv[2],'utf8')
assert(html.includes('<button id=scanLocal title="扫描本机已安装的 AI CLI">'))
eval(html.split('<script>')[1].split('</script>')[0]+`
;(async()=>{
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const reply=(result,err=false)=>receive(pending.shift(),result,err)
const visible=()=>$('friends').children.map(b=>b.children[1].textContent)
const button=$('scanLocal')

// The first load renders immediately and scans without SSH parameters.
assert.equal(room().name,'我的智囊团')
assert.deepEqual(room().members,[0,1,2,3])
assert.equal(calls.length,1)
for(let key of ['remote','server','login','port','auth'])assert(!(key in calls[0]))
room().chair=1
reply('{"Codex":"/usr/local/bin/codex"}');await tick()
assert.deepEqual(visible(),['Codex'])
assert(rooms.filter(r=>r.channel&&r.channel!=='Codex').every(r=>r.deleted))
assert.equal(rooms[0].deleted,false)
assert.deepEqual(room().members,[0])
assert.equal(room().chair,0)
assert.deepEqual(rooms.at(-1).members,[])
assert.equal(rooms.at(-1).chair,undefined)
assert.deepEqual(JSON.parse(saved).rooms[4].members,[0])
assert(button.textContent.includes('本机检测到 1 个 AI：Codex'))

// A new CLI appears on a manual scan, retaining the filtered group membership.
let scan=button.onclick()
reply('{"Codex":"/usr/local/bin/codex","Antigravity":"/usr/local/bin/agy"}')
await scan
assert.equal(rooms[3].deleted,false)
assert.equal(JSON.parse(saved).rooms[3].deleted,false)
assert.deepEqual(visible(),['Codex','Antigravity'])
assert.deepEqual(room().members,[0])
assert(found.Antigravity&&button.textContent.includes('2 个 AI：Codex、Antigravity'))

// Invalid responses preserve the previous state and explain manual failures.
scan=button.onclick();reply('invalid JSON');await scan
assert(button.textContent.includes('扫描失败：扫描结果无法读取'))
assert.deepEqual(visible(),['Codex','Antigravity'])
scan=button.onclick();reply('CLI unavailable',true);await scan
assert(button.textContent.includes('CLI unavailable'))
scan=scanLocal(true);reply('unavailable',true);await scan
assert.equal(button.textContent,'↻　扫描本机 AI')

// Losing the selected CLI falls back to a group, even when none are installed.
enter(3)
scan=button.onclick()
busy=true
reply('{}');await scan
assert.equal(idx,3)
assert(!rooms[3].deleted)
busy=false;draw();await tick()
assert(rooms[3].deleted)
assert.equal(room().name,'我的智囊团')
assert.deepEqual(room().members,[])
assert.equal(room().chair,undefined)
assert.deepEqual(visible(),[])

// Switching workspaces invalidates a pending local scan.
scan=button.onclick()
candidate={server:'test.example',login:'demo',port:'22',auth:'key'};detected={Kimi:'2.9.1'}
switchSSH(true)
assert(button.hidden)
reply('{"Codex":"stale"}');await scan
assert.deepEqual(found,{Kimi:'2.9.1'})
let count=calls.length
await button.onclick();assert.equal(calls.length,count)
switchSSH(false)
assert(!button.hidden)
assert.equal(calls.length,count+1)
reply('{"Codex":"installed"}');await tick()
assert.deepEqual(visible(),['Codex'])
assert.deepEqual(found,{Codex:'installed'})
scanNotice()
console.log('local scan passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
