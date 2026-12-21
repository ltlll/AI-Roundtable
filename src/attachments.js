// Unsent images belong to a task, never to the global input or serialized history.
const photoDrafts=new WeakMap()
function photoDraft(){
 const list=room().list
 if(!photoDrafts.has(list))photoDrafts.set(list,{items:[],loading:false,error:'',reader:''})
 return photoDrafts.get(list)
}
function readers(r){
 const members=r.members?r.members.map(i=>rooms[i]?.channel):[r.channel]
 const channels=['Codex','Kimi','Antigravity'].filter(c=>found[c]||(!remoteMode&&!Object.keys(found).length&&members.includes(c)))
 return [...channels.filter(c=>members.includes(c)),...channels.filter(c=>!members.includes(c))]
}
function photoView(src,label){
 const img=el('img')
 img.src=src;img.alt=label;img.title='点击预览'
 img.onclick=()=>{$('photoLarge').src=src;$('photoDialog').showModal()}
 return img
}
const outgoingPhotos=new WeakMap()
function cancelPhotoRun(){
 for(const m of room().list)if(m.photoStatus==='识图中…')Object.assign(m,{photoStatus:'已停止识图',err:true})
}
function restorePhotos(m){
 const d=photoDraft(),original=outgoingPhotos.get(m)
 if(!original||busy)return
 if(d.loading||d.items.length||$('q').value.trim()){
  d.error='请先处理输入框里的草稿，再恢复这条消息。';drawPhotos();return
 }
 Object.assign(d,{...original,error:''})
 outgoingPhotos.delete(m)
 $('q').value=room().draft=m.text
 room().list.splice(room().list.indexOf(m),1)
 save();draw();$('q').focus?.()
}
function showPhotos(m,section){
 if(!m.photos?.length)return
 const row=el('div','','photoRow')
 for(const [i,photo] of m.photos.entries()){
  const img=photoView(photo.thumb,'查看附图')
  img.onclick=async()=>{
   if(!photo.key){
    $('photoLarge').src=outgoingPhotos.get(m)?.items[i]?.src||photo.thumb
    $('photoDialog').showModal();return
   }
   const id='photo'+(++seq)
   const reply=await new Promise(resolve=>{jobs[id]=resolve;host('photo',{id,key:photo.key})})
   $('photoLarge').src=reply.err?photo.thumb:reply.msg
   if(!$('photoDialog').open)$('photoDialog').showModal()
  }
  row.append(img)
 }
 if(m.photoStatus)row.append(el('span',m.photoStatus,'photoStatus'))
 if(m.err&&!busy&&outgoingPhotos.has(m)){
  const retry=el('button','恢复到输入框')
  retry.onclick=()=>restorePhotos(m);row.append(retry)
 }
 section.append(row)
}
function drawPhotos(){
 const d=photoDraft(),row=$('photoTray'),bar=$('photoBar')
 row.replaceChildren();bar.replaceChildren()
 row.hidden=!d.items.length;bar.hidden=!d.loading&&!d.items.length&&!d.error
 $('addPhoto').disabled=d.loading||d.items.length>=6
 for(const [i,p] of d.items.entries()){
  const box=el('div'),remove=el('button','×')
  remove.type='button';remove.title='移除第 '+(i+1)+' 张';remove.disabled=d.loading
  remove.onclick=()=>{d.items.splice(i,1);d.error='';drawPhotos()}
  box.append(photoView(p.src,'图 '+(i+1)),remove);row.append(box)
 }
 if(d.items.length){
  const channels=readers(room()),select=el('select')
  if(!channels.includes(d.reader))d.reader=channels[0]||''
  for(const name of channels){const o=el('option',name);o.value=name;select.append(o)}
  select.value=d.reader;select.disabled=d.loading;select.title='选择接收图片的 AI'
  select.onchange=()=>{d.reader=select.value;d.error='';drawPhotos()}
  bar.append(el('span',d.items.length+'/6 · '+(remoteMode?'远端':'本机')+'识图'),select,el('span',channels.length?'仅此 AI 接收图片，文字结果共享':'未检测到识图 CLI，请重新扫描'))
 }
 if(d.loading||d.error)bar.append(el('span',d.loading?'正在处理图片…':d.error,'photoNotice'))
}
async function preparePhoto(file){
 if(!/^image\/(png|jpeg|webp|gif|bmp)$/i.test(file.type)||file.size>24*1024*1024)throw Error('请选择 24 MB 以内的 PNG、JPEG、WebP、GIF 或 BMP 图片。')
 const url=URL.createObjectURL(file),img=new Image()
 try{
  img.src=url;await img.decode()
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>64000000)throw Error('图片分辨率过高，请先裁剪。')
  const canvas=document.createElement('canvas')
  function scale(edge){
   const ratio=Math.min(1,edge/Math.max(img.naturalWidth,img.naturalHeight))
   canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   return canvas.toDataURL('image/png')
  }
  let src=scale(2560)
  if(src.length>11000000)src=scale(1600)
  if(!src.startsWith('data:image/png;base64,'))throw Error('无法转换图片，请重新选择。')
  return {src,thumb:scale(144)}
 }finally{URL.revokeObjectURL(url)}
}
async function addPhotos(files){
 const d=photoDraft()
 if(d.loading||!files.length)return
 d.loading=true;d.error='';drawPhotos()
 try{
  for(const file of Array.from(files)){
   if(d.items.length>=6)throw Error('每次最多 6 张。')
   const p=await preparePhoto(file)
   if(d.items.reduce((n,x)=>n+x.src.length,p.src.length)>22*1024*1024)throw Error('图片总量过大，请分批发送。')
   d.items.push(p)
  }
 }catch(e){d.error=e.name==='Error'?e.message:'图片读取失败，请换一张重试。'}
 finally{d.loading=false;if(room()?.list&&photoDraft()===d)drawPhotos()}
}
$('addPhoto').onclick=()=>$('photoInput').click()
$('photoInput').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';addPhotos(files)}
$('photoClose').onclick=()=>$('photoDialog').close()
$('photoDialog').onclose=()=>$('photoLarge').removeAttribute('src')
$('q').onpaste=e=>{
 const files=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'))
 if(files.length){e.preventDefault();addPhotos(files)}
}
document.ondragover=e=>{if(Array.from(e.dataTransfer?.types||[]).includes('Files')){e.preventDefault();$('composer').classList.add('photoHover')}}
document.ondragleave=e=>{if(!e.relatedTarget)$('composer').classList.remove('photoHover')}
document.ondrop=e=>{e.preventDefault();$('composer').classList.remove('photoHover');if(!document.querySelector?.('dialog[open]'))addPhotos(e.dataTransfer.files)}
async function readPhotos(d,question,postQuestion){
 if(d.reader&&!readers(room()).includes(d.reader)){d.error='识图成员已变更，请确认后重发。';drawPhotos();return}
 if(!d.reader){d.error='请先安装并扫描 Codex、Kimi 或 Antigravity。';drawPhotos();return}
 const {items,reader}=d
 Object.assign(d,{items:[],error:''})
 const message=postQuestion()
 message.photos=items.map(({thumb})=>({thumb}))
 message.photoStatus='识图中…'
 outgoingPhotos.set(message,{items,reader})
 const key=beginRun(reader+' 正在识别 '+items.length+' 张图片 · '+machine())
 save()
 const id='vision'+(++seq)
 const res=await new Promise(resolve=>{
  jobs[id]=resolve
  host('vision',{id,who:reader,q:question,remote:remoteMode?'yes':'no',photos:items.map(p=>p.src.split(',')[1])})
 })
 if(key!==epoch)return false
 try{
  if(res.err)throw Error()
  const {keys,text}=JSON.parse(res.msg)
  if(!text||keys.length!==items.length)throw Error()
  message.photos=items.map((p,i)=>({thumb:p.thumb,key:keys[i]}))
  outgoingPhotos.delete(message)
  delete message.photoStatus
  room().list.push({who:reader,label:'识图 · '+items.length+' 张 · 共享给本轮成员',text})
  return true
 }catch{
  message.err=true
  message.photoStatus='识图失败 · '+(res.err?res.msg:'未收到完整识图结果')
  return false
 }finally{doneRun()}
}
