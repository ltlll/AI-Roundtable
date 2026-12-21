function Option(){} 
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
const fixtureRoom={name:'任意群',members:[0,1]}
assert.equal(workAccess(fixtureRoom),'debug')
activeSSH={server:'test.example',login:'demo',port:'22',auth:'key'};remoteMode=true
assert.equal(workAccess(fixtureRoom),'debug')
assert.equal(workAccess({...fixtureRoom,bound:{root:'/tmp/project'},access:'auto'}),'debug')
assert.equal(workAccess({name:'单聊'}),'auto')
for(const access of ['read','ask','debug'])assert.equal(workAccess({...fixtureRoom,access}),access)
assert.equal(workAccess({...fixtureRoom,access:'auto',accessExplicit:true}),'auto')
for(const change of [{login:'other'},{server:'other'},{port:'2222'}]){
 activeSSH={server:'host',login:'demo',port:'22',...change}
 assert.equal(workAccess(fixtureRoom),'debug')
 assert.equal(workAccess({...fixtureRoom,access:'debug'}),'debug')
}
console.log('access UI passed')
`)
