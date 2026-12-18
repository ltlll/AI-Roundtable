// Native calls are serialized so a fast room switch cannot overtake the previous save.
let nativeQueue=Promise.resolve()
function sendNative(message){
 if(!globalThis.__TAURI__)return webkit.messageHandlers.host.postMessage(message)
 if(message.op==='poll')return
 nativeQueue=nativeQueue.then(()=>window.__TAURI__.core.invoke('dispatch',{message})).catch(error=>{
  $('desc').textContent=String(error)
  if(message.id)receive(message.id,String(error),true)
 })
}
if(globalThis.__TAURI__){
 const auth=$('sshChallenge'),inbox=[]
 function show(){
  if(!inbox.length||auth.open)return
  let item=inbox[0]
  $('challengeTitle').textContent=(item.confirm?'核对主机指纹 · ':'SSH 登录 · ')+item.target
  $('challengeText').textContent=item.prompt
  $('secretField').value='';$('secretField').hidden=item.confirm
  $('challengeAccept').textContent=item.confirm?'信任并连接':'登录'
  auth.showModal()
  if(!item.confirm)$('secretField').focus()
 }
 function reply(accepted){
  let item=inbox.shift()
  if(!item)return
  sendNative({op:'auth',id:item.id,answer:accepted?(item.confirm?'yes':$('secretField').value):''})
  $('secretField').value='';auth.close();show()
 }
 auth.oncancel=e=>{e.preventDefault();reply(false)}
 $('challengeCancel').onclick=()=>reply(false)
 $('challengeAccept').onclick=()=>reply(true)
 $('secretField').onkeydown=e=>{if(e.key==='Enter')reply(true)}
 window.roundEvent=e=>{
  if(e.op==='progress')onProgress(e.id,[e.row])
  else if(e.op==='auth'){inbox.push(e);show()}
  else if(e.op==='preview')preview(e.key,e.src)
  else if(e.op==='fatal')$('desc').textContent=e.msg
  else receive(e.id,e.msg,e.err)
 }
}
