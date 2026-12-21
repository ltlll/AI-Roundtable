function Option(){}
const fs=require('fs'),assert=require('assert'),nodes={},calls=[]
function node(){return {children:[],lastElementChild:{},value:'',append(...x){this.children.push(...x)},prepend(...x){this.children.unshift(...x)},replaceChildren(){this.children=[]},close(){},showModal(){},focus(){this.focused=true}}}
const document={createElement:node,createTextNode:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:()=>[]}
let saved
const webkit={messageHandlers:{host:{postMessage(a){if(a.op==='load')receive('',JSON.stringify({v:4,idx:2,rooms:[
 {name:'Codex',channel:'Codex',role:'技术总监',list:[],draft:''},
 {name:'Kimi',channel:'Kimi',role:'研究分析师',list:[],draft:''},
 {name:'旧群',members:[0,1],chair:0,limit:2,list:[],draft:''}]}));if(a.op==='save')saved=a.value;if(a.op==='ask'){calls.push(a);setImmediate(()=>receive(a.id,'reply'+a.who,false))}}}}}
eval(fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0]+`
;(async()=>{
 assert(room().members,'group room expected')
 const q=$('q'),menu=$('mentionMenu')
 const type=(v,pos)=>{q.value=v;q.selectionStart=pos===undefined?v.length:pos;q.oninput()}
 const key=(k,extra)=>{let e={key:k,prevented:false,preventDefault(){e.prevented=true},...extra};$('q').onkeydown(e);return e}
 const names=()=>menu.children.map(b=>b.children[1].textContent)
 // typing @ lists all undeleted members
 type('@')
 assert(mentionOpen());assert.equal(menu.hidden,false);assert.deepEqual(names(),['Codex','Kimi'])
 assert.equal(menu.children[0].className,'active');assert.equal(menu.children[1].className,'')
 // case-insensitive prefix filter
 type('@k');assert.deepEqual(names(),['Kimi'])
 // full-width ＠ also triggers
 type('＠cod');assert.deepEqual(names(),['Codex'])
 // role/channel subtitle matching
 type('@技术');assert.deepEqual(names(),['Codex'])
 type('@codex');assert.deepEqual(names(),['Codex'])
 // @ after punctuation mid-text
 type('你好，@k');assert.deepEqual(names(),['Kimi'])
 // email-like a@b does not open
 type('a@b');assert(!mentionOpen());assert.equal(menu.hidden,true)
 // whitespace after @ closes the query
 type('@k x');assert(!mentionOpen())
 // no match hides the menu
 type('@zzz');assert(!mentionOpen())
 // ArrowDown/ArrowUp cycle the highlight
 type('@')
 key('ArrowDown');assert.equal(mentionSel,1);assert.equal(menu.children[1].className,'active');assert.equal(menu.children[0].className,'')
 key('ArrowDown');assert.equal(mentionSel,0)
 key('ArrowUp');assert.equal(mentionSel,1)
 // Enter inserts "@成员名 " and never sends
 let e=key('Enter')
 assert(e.prevented);assert.equal(q.value,'@Kimi ');assert.equal(room().draft,'@Kimi ')
 assert(!mentionOpen());assert.equal(menu.hidden,true)
 assert.equal(calls.length,0);assert.equal(room().list.length,0)
 // Tab inserts the filtered item
 type('@cod');e=key('Tab')
 assert(e.prevented);assert.equal(q.value,'@Codex ');assert.equal(room().draft,'@Codex ');assert.equal(calls.length,0)
 // IME composing Enter neither picks nor sends
 type('@');e=key('Enter',{isComposing:true})
 assert(mentionOpen());assert.equal(q.value,'@');assert.equal(calls.length,0)
 // Escape closes the menu
 e=key('Escape');assert(e.prevented);assert(!mentionOpen());assert.equal(menu.hidden,true)
 // clicking a candidate inserts and keeps focus
 type('@');menu.children[0].onmousedown({preventDefault(){}})
 assert.equal(q.value,'@Codex ');assert(q.focused);assert(!mentionOpen())
 // switching rooms closes the menu
 type('@');assert(mentionOpen());enter(2);assert(!mentionOpen())
 // single chat never opens
 enter(0);assert(!room().members)
 type('@');assert(!mentionOpen())
 type('@Cod');assert(!mentionOpen());assert.equal(menu.hidden,true)
 // menu closed: Enter still sends
 enter(2);$('rounds').value='1';type('大家好');assert(!mentionOpen())
 key('Enter');assert.equal(room().list.filter(m=>m.who==='我').length,1)
 for(let i=0;i<20&&busy;i++)await new Promise(r=>setImmediate(r))
 assert.equal(calls.length,2)
 console.log('mention passed')
})()`)
