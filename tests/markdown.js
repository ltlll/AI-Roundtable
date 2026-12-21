function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {lastElementChild:{},value:'',append(){},prepend(){},replaceChildren(){},close(){},showModal(){}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({rooms:['Codex','Kimi','旧群'].map(name=>({name,list:[],draft:''})),idx:2}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
const pipeTable=['| 方案 | 成本 | 功能保留 | 改造量 | 可行性 |','|---|---:|---|---|---|','| A. 云开发 | **0 元** | 保留 | 无 | 高 |','| B. 本地 | 低 | a\\\\|b | 小 | 高 |'].join('\\n')
const msg={text:pipeTable}
const html=messageBody(msg,msg.text).innerHTML
assert(html.includes('<table>') && html.includes('<strong>0 元</strong>'))
assert.equal((html.match(/<td[ >]/g)||[]).length,10)
assert(html.includes('a|b') && html.includes('text-align:right'))
assert(messageBody(msg,'# 新标题').innerHTML.includes('<h1>新标题</h1>'))
const unsafe=renderMarkdown('<img src=x onerror=alert(1)> ![图](https://example.com/x) [点击](javascript:alert(1))').innerHTML
assert(!/<img|<script|href=|<a /.test(unsafe))
assert(renderMarkdown('~~~js\\nfoo()\\n~~~').innerHTML.includes('<pre><code'))
;(async()=>{
 let preview
 const input={files:[{name:'方案.md',size:500,text:async()=>pipeTable}],value:'demo'}
 $('mdDialog').showModal=()=>{$('mdDialog').open=true}
 $('mdContent').replaceChildren=x=>preview=x
 const before=saved
 await $('mdFile').onchange({target:input})
 assert.equal($('mdTitle').textContent,'方案.md')
 assert.equal(preview.innerHTML,html)
 assert.equal(input.value,'')
 assert.equal(calls.length,0)
 assert.equal(saved,before)
 $('mdDialog').onclose()
 assert.equal(preview,undefined)
 console.log('local Markdown preview passed')
})().catch(err=>{console.error(err);process.exit(1)})
console.log('Markdown table, inline styles, code and inert HTML passed')
`)
