function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
const seen=[]
webkit.messageHandlers.host.postMessage=a=>{
 seen.push(a)
 if(a.op==='profiles')receive(a.id,'[]')
 if(a.op==='remember')receive(a.id,'ok')
 if(a.op==='scan')receive(a.id,a.server==='bad'?'unavailable':'{"Kimi":"2.9.1"}',a.server==='bad')
}
await $('network').onclick();assert.equal($('sshLogin').value,'');assert.equal($('sshServer').value,'');assert.equal(knownSSH.length,0)
fillSSH({server:'Server.Example',login:'user',port:'2222',auth:'password'})
await scanLAN();assert(!remoteMode);assert(!found.Kimi)
$('connect').onclick();assert.equal(machine(),'user@server.example:2222');assert.equal(seen.at(-1).auth,'password');assert(found.Kimi)
fillSSH({server:'bad',login:'two'});await scanLAN();assert(!candidate);assert(found.Kimi)
save();assert.equal(seen.at(-1).server,'server.example')
fillSSH({server:'host2',login:'two'});await scanLAN();$('connect').onclick()
assert.equal(seen.at(-2).server,'server.example');assert.equal(seen.at(-1).server,'host2')
$('returnLocal').onclick();assert(!remoteMode);assert.equal(seen.at(-1).remote,'no')
console.log('server switch passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
