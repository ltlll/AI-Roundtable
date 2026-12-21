// Parse locally. Never navigate the privileged webview or fetch embedded resources.
const markdownParser=createMarkdown({html:false,breaks:true,linkify:false})
markdownParser.renderer.rules.link_open=()=>'<span class="mdLink">'
markdownParser.renderer.rules.link_close=()=>'</span>'
markdownParser.renderer.rules.image=(tokens,i)=>markdownParser.utils.escapeHtml('[图片：'+(tokens[i].content||'未加载')+']')
markdownParser.renderer.rules.table_open=()=>'<div class="mdScroll" tabindex="0"><table>'
markdownParser.renderer.rules.table_close=()=>'</table></div>'
function renderMarkdown(text){
 const node=el('div','','mdBody')
 try{node.innerHTML=markdownParser.render(text)}catch{node.textContent=text;node.style.whiteSpace='pre-wrap'}
 return node
}
const markdownCache=new WeakMap()
function messageBody(m,text){
 if(!text||m.err||m.image)return document.createTextNode(text||'')
 const cached=markdownCache.get(m)
 if(cached?.text===text)return cached.node
 const node=renderMarkdown(text)
 markdownCache.set(m,{text,node})
 return node
}
$('mdOpen').onclick=()=>$('mdFile').click()
$('mdClose').onclick=()=>$('mdDialog').close()
$('mdDialog').onclose=()=>$('mdContent').replaceChildren()
$('mdFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 $('mdTitle').textContent=file.name
 const view=$('mdContent')
 view.textContent='正在打开…'
 $('mdDialog').showModal()
 try{
  if(file.size>5*1024*1024)throw Error('仅支持预览 5 MB 以内的 Markdown 文档。')
  const text=await file.text()
  if($('mdDialog').open){view.replaceChildren(renderMarkdown(text));view.scrollTop=0}
 }catch(err){view.textContent=err.message}
}
