function Option(text,value){this.text=text;this.value=value}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){
 let n={children:[],lastElementChild:{},value:'',open:false,append(...items){this.children.push(...items)},prepend(...items){this.children.unshift(...items)},replaceChildren(){this.children=[]},close(){this.open=false},showModal(){this.open=true},focus(){this.focused=true},scrollIntoView(){},oninput(){}}
 Object.defineProperty(n,'id',{configurable:true,get(){return n._id||''},set(v){n._id=v;nodes[v]=n}})
 return n}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved='',pending=[]
const webkit={messageHandlers:{host:{postMessage(a){
 if(a.op==='load')receive('',a.remote==='yes'?'':saved)
 if(a.op==='save'&&a.remote==='no')saved=a.value
 if(['scan','team'].includes(a.op)){calls.push(a);pending.push(a.id)}
}}}}
const html=fs.readFileSync(process.argv[2],'utf8')

// Static annotations: column headers, fallback order explanation, and per-setting comments.
assert(html.includes('难度与适用场景')&&html.includes('<b>首选</b>')&&html.includes('<b>后备</b>')&&html.includes('<b>升级</b>'))
assert(html.includes('首选优先执行；不可用、限流或失败时切换后备，再切换升级。后备和升级可选「不使用」'))
assert(html.includes('总控 · 拆解任务并复核结果')&&html.includes('独立文件组最大并发 · 同时执行的文件组数量'))
assert(html.includes('允许同级改派')&&html.includes('自动切换/升级'))
assert(html.includes('id=policyCLI'))

eval(html.split('<script>')[1].split('</script>')[0]+`
;(async()=>{
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const reply=(result,err=false)=>receive(pending.shift(),result,err)
const policyCfg={lead:'Antigravity',backup:'Codex',parallel:2,allowOverride:true,escalate:true,
 routes:[['Kimi','hy4flash-free'],['glm-5.4'],['deepseek-v4.1-flash','gpt-6.3-astra'],['Codex'],['mimo-v2.6-pro']]}

// Complete initial local scan with only Kimi and CodeBuddy detected.
reply('{"Kimi":"/usr/local/bin/kimi","CodeBuddy":"/usr/local/bin/codebuddy"}');await tick()

// Clicking 派遣安排 opens the editable workbench with #policy expanded.
$('getPolicy').onclick();await tick()
assert.equal($('workbench').open,true)
let getCall=calls.at(-1)
assert.equal(getCall.op,'team')
assert.equal(JSON.parse(getCall.q).op,'get')
reply(JSON.stringify({cfg:policyCfg,rev:'r1',quota:'可用'}));await tick()
assert.equal($('policy').open,true)
assert.equal($('policyCLI').textContent,'当前可用 CLI：Kimi、CodeBuddy')

// Options are filtered by detected CLIs: Kimi and CodeBuddy models only.
const values=id=>$('priority'+id).children.map(o=>o.value)
let first=values('00')
assert(first.includes('Kimi')&&first.includes('deepseek-v4.1-flash')&&first.includes('glm-5.4')&&first.includes('hy4flash-free'))
assert(!first.includes('Codex')&&!first.includes('gpt-6.2-sol')&&!first.includes('gpt-6.3-astra')&&!first.includes('Antigravity'))

// Saved but undetected models stay selectable and are marked.
let backup2=$('priority21').children
assert(backup2.some(o=>o.value==='gpt-6.3-astra'&&o.text.includes('（当前未检测到 CLI）')))
assert(backup2.some(o=>o.value===''))
let lead3=$('priority30').children
assert(lead3.some(o=>o.value==='Codex'&&o.text.includes('（当前未检测到 CLI）')))
let common=$('priority00').children.find(o=>o.value==='glm-5.4')
assert(common.text.includes('CodeBuddy'))

// Every L row explains its difficulty level in Chinese.
const descs=['机械替换、样板生成、文本提取、格式整理','单文件小改动、简单脚本、补注释或小段代码','常规功能开发、文档编写、常见 Bug 调试','跨文件改造、复杂业务逻辑、疑难问题排查','核心架构设计、高难重构、深度根因与关键审查']
const names=['极简杂活','简单编码','日常开发','复杂调试','技术攻坚']
$('routes').children.forEach((line,i)=>{
 let text=line.children[0].children.map(x=>x.textContent).join(' ')
 assert(text.includes('L'+i+' · '+names[i])&&text.includes(descs[i]),text)
})

// Edit routes and save: op set carries the new routes, then UI state updates.
$('priority00').value='glm-5.4'
$('priority40').value='step-5'
let teamCalls=()=>calls.filter(c=>c.op==='team').length
$('savePolicy').onclick();await tick()
let setCall=calls.at(-1)
assert.equal(JSON.parse(setCall.q).op,'set')
let sent=JSON.parse(setCall.q).cfg
assert.equal(setCall.q.includes('"rev":"r1"'),true)
assert.deepEqual(sent.routes[0],['glm-5.4','hy4flash-free'])
assert.deepEqual(sent.routes[4],['step-5'])
reply(JSON.stringify({rev:'r2'}));await tick()
assert.equal($('feedback').textContent,'规则已保存。')
assert.deepEqual(activePolicy.routes[0],['glm-5.4','hy4flash-free'])
assert.equal($('policy').open,false)

// Duplicate choices in one row are blocked before sending.
$('priority10').value='Kimi';$('priority11').value='Kimi'
let before=teamCalls()
await $('savePolicy').onclick()
assert($('feedback').textContent.includes('同一行不能重复选择同一个模型'))
assert.equal(teamCalls(),before)

// 团队协作 keeps #policy collapsed by default.
$('crew').onclick();await tick()
assert.equal($('workbench').open,true)
assert.equal($('policy').open,false)
reply(JSON.stringify({cfg:policyCfg,rev:'r3',quota:'可用'}));await tick()
assert.equal($('policy').open,false)

// Unscanned machine falls back to listing every model with a hint.
found={}
$('getPolicy').onclick();await tick()
reply(JSON.stringify({cfg:policyCfg,rev:'r4',quota:'可用'}));await tick()
assert($('policyCLI').textContent.includes('尚未'))
let all=values('00')
assert(all.includes('Antigravity')&&all.includes('Codex')&&all.includes('gpt-6.3-astra')&&all.includes('Kimi')&&all.includes('kimi-k3.1-pro'))

console.log('policy editor passed')
})().catch(e=>{console.error(e);process.exit(1)})`)
