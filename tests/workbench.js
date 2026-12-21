function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {children:[],lastElementChild:{},value:'',open:false,append(...items){this.children.push(...items)},prepend(...items){this.children.unshift(...items)},replaceChildren(){this.children=[]},close(){this.open=false},showModal(){this.open=true},focus(){this.focused=true},oninput(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved='',pending=[]
const webkit={messageHandlers:{host:{postMessage(a){
 if(a.op==='load')receive('',a.remote==='yes'?'':saved)
 if(a.op==='save'&&a.remote==='no')saved=a.value
 if(['scan','team','project','terminal','revealProject'].includes(a.op)){calls.push(a);pending.push(a.id)}
}}}}
const html=fs.readFileSync(process.argv[2],'utf8')
assert(html.includes('<button id=project title="查看当前群的工作区、Git 改动，或启动 AI 终端">↗　项目工作台</button>'))
eval(html.split('<script>')[1].split('</script>')[0]+`
;(async()=>{
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const reply=(result,err=false)=>receive(pending.shift(),result,err)

// Complete initial local scan.
reply('{"Codex":"/usr/local/bin/codex","Kimi":"/usr/local/bin/kimi"}');await tick()

// Unbound group shows binding option and hides reveal/refresh/review.
$('project').onclick()
assert($('remoteFolder').open)
assert.equal($('projectBind').hidden,false)
assert.equal($('projectBind').textContent,'绑定工作区')
assert.equal($('projectReveal').hidden,true)
assert.equal($('projectRefresh').hidden,true)
assert.equal($('projectReview').hidden,true)
assert.equal($('launch').textContent,'启动本机 AI 终端')
$('folderClose').onclick()
assert.equal($('remoteFolder').open,false)

// Bound group fetches Git status and appends review prompt without overwriting existing draft.
room().bound={root:'/tmp/demo-repo',paths:[],test:''}
$('project').onclick()
assert.equal($('projectBind').textContent,'切换工作区')
assert.equal($('projectReveal').hidden,false)
assert.equal($('projectRefresh').hidden,false)
let statusCall=calls.at(-1)
assert.equal(statusCall.op,'team')
assert.deepEqual(JSON.parse(statusCall.q),{op:'projectStatus',root:'/tmp/demo-repo'})
reply(JSON.stringify({branch:'main',staged:1,modified:2,untracked:1,total:4,files:['M   src/a.js','??  b.txt']}))
await tick()
assert.equal($('projectBranch').textContent,'Git · main')
assert($('projectStats').textContent.includes('已暂存 1'))
assert($('projectFiles').textContent.includes('另有 2 项'))
assert.equal($('projectReview').hidden,false)

$('q').value='先看构建脚本'
$('projectReview').onclick()
assert($('q').value.startsWith('先看构建脚本\\n请只读审查当前工作区的 Git 改动'))
assert.equal($('remoteFolder').open,false)
assert($('q').focused)

// Reveal project and launch local AI terminal handle errors and success.
$('project').onclick()
reply(JSON.stringify({branch:'main',staged:0,modified:0,untracked:0,total:0,files:[]}))
await tick()
assert.equal($('projectReview').hidden,true)
let reveal=$('projectReveal').onclick()
assert.equal(calls.at(-1).op,'revealProject')
reply('ok');await reveal
assert.equal($('remoteFolder').open,false)

$('project').onclick()
reply(JSON.stringify({branch:'main',staged:0,modified:0,untracked:0,total:0,files:[]}))
await tick()
$('program').value='Codex';$('folder').value='/tmp/demo-repo'
let launch=$('launch').onclick()
assert.equal(calls.at(-1).op,'project')
assert.equal(calls.at(-1).who,'Codex')
reply('工作区不可访问',true);await launch
assert.equal($('projectError').textContent,'工作区不可访问')
assert.equal($('remoteFolder').open,true)
$('folderClose').onclick()

// 1-on-1 DM hides workspace binding button.
enter(0)
$('project').onclick()
assert.equal($('projectBind').hidden,true)
assert($('projectPath').textContent.includes('单聊'))
$('folderClose').onclick()

console.log('project workbench passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
