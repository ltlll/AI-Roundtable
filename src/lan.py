import errno,re,time,os,sys,shutil,subprocess as sp,json,tempfile,concurrent.futures,signal
WIN=os.name=='nt'
if WIN:
 sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
 import win_runtime
def launch(argv,**kwargs):
 if WIN:
  argv=win_runtime.resolve_cli(argv,kwargs)
  kwargs.pop('start_new_session',None)
  kwargs['creationflags']=sp.CREATE_NO_WINDOW
  if '-p' in argv:
   i=argv.index('-p')+1
   text=argv[i]
   if len(text.encode('utf-16-le'))>50000:argv[i]=text[:3000]+'\n[历史过长，中间部分省略]\n'+text[-9000:]
 return sp.Popen(argv,**kwargs)
def launch_error(e):
 if getattr(e,'winerror',None):return 'WinError '+str(e.winerror)+' '+str(e.strerror or '')
 if e.errno:return errno.errorcode.get(e.errno,str(e.errno))
 if isinstance(e,FileNotFoundError):return '找不到可执行文件 '+os.path.basename(str(e))
 return str(e)[:120] or type(e).__name__
def terminate(pid,sig):
 if WIN:win_runtime.stop(pid)
 else:os.killpg(pid,sig)
home=os.path.expanduser("~")
os.environ["PATH"]=os.pathsep.join([home+"/"+s for s in [".local/bin",".kimi-code/bin",".npm-global/bin",".bun/bin"]]+["/usr/local/bin",os.environ["PATH"]])
tools={"Codex":"codex","Antigravity":"agy","CodeBuddy":"codebuddy","Kimi":"kimi"}
def detect(item):
 name,cmd=item
 path=cmd if WIN else shutil.which(cmd)
 if not path:return name,""
 try:
  opts={'creationflags':sp.CREATE_NO_WINDOW} if WIN else {}
  argv=win_runtime.resolve_cli([path,"--version"],opts) if WIN else [path,"--version"]
  p=sp.run(argv,**opts,encoding='utf-8',errors='replace',stdin=sp.DEVNULL,capture_output=True,text=True,timeout=14)
  if p.returncode==0:return name,(p.stdout.strip() or p.stderr.strip() or "已安装").splitlines()[-1][:65]
 except Exception:pass
 return name,""
d=json.loads(sys.stdin.readline())
if d["action"]=="scan":
 with concurrent.futures.ThreadPoolExecutor(4) as pool:print(json.dumps(dict(pool.map(detect,tools.items()))))
 sys.exit()
name=d["who"]
cmd=tools[name] if WIN else shutil.which(tools[name])
if not cmd:sys.exit(44)
root=d.get("root","")
if root and (not os.path.isabs(root) or not os.path.isdir(root) or os.path.normcase(os.path.realpath(root))!=os.path.normcase(root) or os.path.dirname(root)==root or not os.access(root,os.X_OK)):sys.exit(47)
args=d["args"]
vision=d["action"]=="vision"
debug=bool(root and d.get("access")=="debug" and d["action"]=="ask")
if debug:
 if name=="Codex":
  i=args.index("-s")
  args[i:i+2]=["--dangerously-bypass-approvals-and-sandbox"]
 elif name=="Kimi":
  try:ver=sp.run([cmd,"--version"],stdin=sp.DEVNULL,capture_output=True,text=True,timeout=5,creationflags=sp.CREATE_NO_WINDOW if WIN else 0).stdout.strip()
  except Exception:ver=""
  if not ("-p" in args and re.match(r"^(?:kimi\s+version\s+)?[2-9]\.",ver,re.I)):args.insert(0,"--yolo")
 elif name=="CodeBuddy":args.insert(0,"--dangerously-skip-permissions")

structured=bool(root and name=="Antigravity")
def action(event,key,status,title=None):
 if title:
  title=str(title).splitlines()[0][:160] if str(title).strip() else ''
  if re.search(r'(?i)secret|token|password|authorization|api.key|bearer|credential|://|private.key',title):title='操作详情已隐藏'
 event(action=str(key)[:100],status=status,title=title)
def plan(event,rows):
 if isinstance(rows,list):
  event(plan=[dict(text=str(x.get('content') or x.get('text') or x.get('step') or '')[:240],status=x.get('status','pending')) for x in rows[:30] if isinstance(x,dict)])
# The clock measures CLI silence, never total runtime or UI polling.
IDLE_SECONDS=1800
def activity_reader(event):
 last=time.monotonic()
 if not WIN:signal.alarm(IDLE_SECONDS)
 def activity():
  nonlocal last
  if not WIN:signal.alarm(IDLE_SECONDS)
  now=time.monotonic()
  if now-last>=8:
   # Keep the Mac informed even for non-public events. Never forward their body.
   event(activity=True)
   last=now
 return activity

def stream_cli():
 import base64
 seq=0
 def event(**data):
  nonlocal seq
  seq+=1
  print('RT:'+json.dumps(dict(data,seq=seq)),flush=True)
 def done(msg,code):
  print('FINAL:'+base64.b64encode(msg.encode()).decode(),flush=True)
  sys.exit(code)
 with tempfile.TemporaryDirectory() as td, tempfile.TemporaryFile() as inp,tempfile.TemporaryFile() as err:
  inp.write(d['input'].encode());inp.seek(0)
  result=os.path.join(td,'answer')
  if name=='Codex':
   args[args.index('-o')+1]=result
   args.insert(1,'--json')
  else:
   args[:0]=['--output-format','stream-json']+(['--verbose','--include-partial-messages'] if name=='CodeBuddy' else [])
  try:p=launch([cmd]+args,cwd=root,stdin=inp,stdout=sp.PIPE,stderr=err,start_new_session=True)
  except OSError as e:done(name+' 启动失败 · '+launch_error(e),46)
  def stop(*_):
   try:terminate(p.pid,signal.SIGTERM)
   except ProcessLookupError:pass
   sys.exit(45)
  for sig in ([] if WIN else [signal.SIGHUP,signal.SIGTERM,signal.SIGALRM]):signal.signal(sig,stop)
  activity=activity_reader(event)
  text='';final='';partial=False;failed=False;failure_hint=''
  event(note=name+' 已启动，等待公开输出')
  for line in p.stdout:
   try:x=json.loads(line)
   except ValueError:continue
   if not isinstance(x,dict):continue
   kind=x.get('type','')
   if kind not in ('ping','heartbeat','keepalive'):activity()
   if name=='Codex':
    item=x.get('item',{});k=item.get('type')
    if k=='todo_list':plan(event,[dict(text=i.get('text'),status='completed' if i.get('completed') else 'pending') for i in item.get('items',[])])
    if k=='agent_message' and kind=='item.completed':event(delta=item.get('text','')+'\n')
    if k in ('command_execution','file_change','mcp_tool_call','web_search'):
     action(event,item.get('id',seq),item.get('status') or ('completed' if kind=='item.completed' else 'in_progress'),item.get('command') or item.get('tool') or k)
    continue
   if kind=='result':
    failed=bool(x.get('is_error')) or str(x.get('subtype','')).startswith('error')
    if failed:
     failure_hint=str(x.get('errors') or x.get('result') or x.get('error') or '')[:4096].lower()
    if isinstance(x.get('result'),str):final=x['result']
   if kind=='stream_event':
    part=x.get('event',{}).get('delta',{})
    if part.get('type')=='text_delta':
     piece=part.get('text','');event(delta=piece);text+=piece;partial=True
   msg=x.get('message') if isinstance(x.get('message'),dict) else x
   role=msg.get('role',kind)
   blocks=msg.get('content',[])
   if isinstance(blocks,str):blocks=[dict(type='text',text=blocks)]
   if not isinstance(blocks,list):continue
   for b in blocks:
    if not isinstance(b,dict):continue
    if b.get('type')=='text' and role=='assistant' and not partial:
     piece=b.get('text','');text+=piece;event(delta=piece)
    if b.get('type')=='tool_use':
     info=b.get('input') or {}
     if not isinstance(info,dict):info={}
     if 'todos' in info:plan(event,info['todos'])
     action(event,b.get('id',seq),'in_progress',info.get('command') or info.get('file_path') or b.get('name'))
    if b.get('type')=='tool_result':action(event,b.get('tool_use_id',seq),'failed' if b.get('is_error') else 'completed')
   for tool in msg.get('tool_calls') or []:action(event,tool.get('id',seq),'in_progress',tool.get('function',{}).get('name'))
   if role=='tool':action(event,msg.get('tool_call_id',seq),'completed')
  code=p.wait()
  if not WIN:signal.alarm(0)
  if name=='Codex' and os.path.isfile(result):final=open(result,encoding='utf8').read()
  if code or failed or not (final or text).strip():
   err.seek(0);e=err.read().lower()
   hint=failure_hint+' '+e[-4096:].decode('utf8','replace')
   why='未收到有效结果'
   if re.search('401|sign in|login|authentication required|未登录',hint):
    why='登录失效（401），请在当前电脑终端运行 codebuddy，输入 /login 后重试' if name=='CodeBuddy' and '401' in hint else '请检查 CLI 登录状态'
   elif re.search('429|quota|rate limit',hint):why='额度或速率受限'
   elif re.search('403|permission denied',hint):why='账号或模型未授权'
   elif re.search('unknown option|invalid flag|cannot combine',hint):why='当前 CLI 不支持所选参数'
   done(f'{name} · {why}（退出码 {code}）。请核对已执行的操作。',46)
  done(final or text,0)

if root and d.get('progress') and not structured:stream_cli()
def interactive():
 import base64,uuid
 def finish(text,code):
  if vision:
   print(text.replace("Antigravity",name) if code else text,flush=True)
   raise SystemExit(code)
  print("FINAL:"+base64.b64encode(text.encode()).decode(),flush=True)
  raise SystemExit(code)
 remembered=set()
 denied=[]
 seq=0
 def event(**obj):
  nonlocal seq
  if vision:return
  seq+=1
  print("RT:"+json.dumps(dict(obj,seq=seq)),flush=True)
 p=launch([cmd]+(['--dangerously-skip-permissions'] if debug else [])+['acp'],cwd=root,stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL,start_new_session=True)
 def stop(*_):
  # Signal handlers unwind through finally. Terminate the group only once.
  if _:raise SystemExit(45)
  if not WIN:signal.alarm(0)
  if p.poll() is None:
   try:terminate(p.pid,signal.SIGTERM)
   except ProcessLookupError:pass
 if not WIN:signal.signal(signal.SIGHUP,stop)
 signal.signal(signal.SIGTERM,stop)
 if not WIN:signal.signal(signal.SIGALRM,stop)
 activity=activity_reader(event)
 def send(**kw):
  p.stdin.write((json.dumps(dict(jsonrpc='2.0',**kw))+'\n').encode());p.stdin.flush()
 def permission(params):
  if vision:return dict(outcome='cancelled')
  if debug:
   for option in params.get('options',[]):
    if option.get('kind')=='allow_once':
     event(note='远程完整权限 · 已批准工具调用')
     return dict(outcome='selected',optionId=option['optionId'])
   return dict(outcome='cancelled')
  tool=params.get('toolCall',{})
  raw=tool.get('rawInput') or tool.get('args') or {}
  line=raw.get('CommandLine') if isinstance(raw,dict) else None
  cwd=raw.get('Cwd',root)
  simple=tool.get('name')=='run_command' and isinstance(line,str) and cwd==root and set(raw)<=set(['CommandLine','WaitMsBeforeAsync','toolSummary','Cwd']) and (not tool.get('args') or tool['args']==raw)
  repeatable=simple and bool(re.fullmatch(r'[a-zA-Z0-9_./:= +,@%一-鿿-]{1,800}',line))
  auto=simple and (line in ('pwd','pwd -P','ls','ls -la','ls -l','ls -a','ls -al','whoami','uname -m','uname -s') or line in remembered)
  if simple and not auto and re.fullmatch(r'(?:ls(?: -[alh]{1,3})?|test -[defr]) [a-zA-Z0-9_一-鿿][a-zA-Z0-9_./一-鿿-]*',line):
   rel=line.split()[-1]
   auto=not any(x.startswith('.') for x in rel.split('/')) and os.path.realpath(os.path.join(root,rel)).startswith(root+'/')
  if d.get('access')=='ask':auto=repeatable=False
  opt=next((x['optionId'] for x in params.get('options',[]) if x['kind']=='allow_once'),None)
  if opt is None:return {'outcome':'cancelled'}
  if auto:event(note='自动允许 · '+line)
  else:
   nonce=uuid.uuid4().hex
   event(permit=nonce,repeatable=repeatable,detail=json.dumps(dict(tool=tool.get('name'),title=tool.get('title'),input=raw),ensure_ascii=False,indent=2))
   answer=sys.stdin.readline().strip()
   activity();event(activity=True)
   if answer==nonce+' repeat' and repeatable:remembered.add(line)
   elif answer!=nonce+' yes':
    denied.append(True)
    reject=next((x['optionId'] for x in params['options'] if x['kind']=='reject_once'),None)
    if reject is not None:return {'outcome':'selected','optionId':reject}
    return {'outcome':'cancelled'}
  return {'outcome':'selected','optionId':opt}
 def call(i,m,**kw):
  send(id=i,method=m,params=kw)
  chunks=[]
  for line in p.stdout:
   x=json.loads(line)
   if x.get('method')!='ping':activity()
   if 'method' not in x:
    if x.get('id')!=i:continue
    if 'error' in x:finish('Antigravity 接口失败 · '+m+' · '+str(x['error'].get('code','')),46)
    return ''.join(chunks) if m=='session/prompt' else x.get('result',{})
   params=x.get('params',{})
   if 'id' in x:
    if x['method']=='session/request_permission':send(id=x['id'],result=dict(outcome=permission(params)))
    else:send(id=x['id'],error=dict(code=-32601,message='Unsupported'))
   elif x['method']=='session/update':
    u=params.get('update',{})
    kind=u.get('sessionUpdate')
    if kind=='agent_message_chunk':
     piece=u.get('content',{}).get('text','')
     if piece:chunks.append(piece);event(delta=piece)
    if kind=='plan':plan(event,u.get('entries',[]))
    if kind in ('tool_call','tool_call_update'):
     raw=u.get('rawInput') or u.get('args') or {}
     title=raw.get('CommandLine') if isinstance(raw,dict) else None
     action(event,u.get('toolCallId',seq),u.get('status') or 'in_progress',title or u.get('title') or u.get('name'))
  finish('Antigravity 连接结束，未收到完成信号。请检查远端状态。',46)
 try:
  init=call(1,'initialize',protocolVersion=1,clientCapabilities={})
  if vision and not init.get('agentCapabilities',{}).get('promptCapabilities',{}).get('image'):
   finish(name+' 当前 CLI 未声明支持图片，请切换识图成员。',46)
  s=call(2,'session/new',cwd=root,mcpServers=[])
  sid=s['sessionId']
  modes=[m['id'] for m in s.get('modes',{}).get('availableModes',[])]
  mode='auto' if not vision and not debug and 'auto' in modes and d.get('access')!='ask' else 'default'
  if mode=='auto':call(3,'session/set_mode',sessionId=sid,modeId=mode)
  event(note='完整权限' if debug else '逐次确认' if d.get('access')=='ask' else '原生 Auto' if mode=='auto' else '基础查询自动允许 · 其他授权在星枢确认')
  for opt in s.get('configOptions',[]):
   if opt.get('id') in ('effort','thought_level','thinking_level') and d['level'] in [v.get('value') for v in opt.get('options',[])]:
    call(4,'session/set_config_option',sessionId=sid,configId=opt['id'],value=d['level'])
    break
  blocks=[dict(type='text',text=args[args.index('-p')+1])]
  if vision:blocks.extend(dict(type='image',mimeType='image/png',data=photo) for photo in d['photos'])
  answer=call(5,'session/prompt',sessionId=sid,prompt=blocks)
  if denied:answer='已拒绝 '+str(len(denied))+' 次工具请求。此前已完成的操作不会回滚。\n'+answer
  finish(answer or 'Antigravity 未返回正文，请检查远端状态。',0 if answer else 46)
 except Exception as e:finish('Antigravity 交互异常 · '+type(e).__name__+'，请检查远端状态。',46)
 finally:stop()
if vision and name in ('Antigravity','Kimi'):
 with tempfile.TemporaryDirectory(prefix='round-vision-') as root:interactive()
if structured and d.get('interactive'):interactive()

if structured:args=["--output-format","stream-json"]+args
if name=="Kimi" and d["level"] in ("low","high","max"):os.environ["KIMI_MODEL_THINKING_EFFORT"]=d["level"]
with tempfile.TemporaryDirectory(prefix="round-") as tmp:
 result=os.path.join(tmp,"answer")
 if name=="Codex":args[args.index("-o")+1]=result
 if vision:
  import base64
  def cancel_vision(*_):raise SystemExit(45)
  if not WIN:signal.signal(signal.SIGHUP,cancel_vision)
  signal.signal(signal.SIGTERM,cancel_vision)
  for index,encoded in enumerate(d['photos']):
   path=os.path.join(tmp,'image-%d.png'%index)
   with open(path,'xb') as f:f.write(base64.b64decode(encoded,validate=True))
   i=args.index('-o')
   args[i:i]=['--image',path]

 start=time.monotonic()
 def fail(reason,status):
  print(f"{name} · {reason}（{status}，耗时 {int(time.monotonic()-start)} 秒）。请先核对远端状态，已执行的操作不会回滚。" if root else f"{name} · {reason}（{status}）")
  sys.exit(46)
 if name!="Codex" and "-p" in args:
  i=args.index("-p")+1
  b=args[i].encode()
  if len(b)>120000:
   args[i]=b[:12000].decode("utf8","ignore")+"\n[历史过长，中间部分已省略]\n"+b[-106000:].decode("utf8","ignore")
 try:
  proc=launch([cmd]+args,cwd=root or tmp,stdout=sp.PIPE,stderr=sp.PIPE,stdin=sp.PIPE,start_new_session=True)
 except OSError as e:
  fail("命令参数过长" if e.errno==errno.E2BIG else "无法启动 CLI",launch_error(e))
 def stop(*_):
  try:terminate(proc.pid,getattr(signal,"SIGKILL",signal.SIGTERM))
  except ProcessLookupError:pass
  sys.exit(45)
 if not WIN:signal.signal(signal.SIGHUP,stop)
 signal.signal(signal.SIGTERM,stop)
 try:out,err=proc.communicate(d["input"].encode(),timeout=580 if root or d["level"] in ("high","xhigh","max") else 285)
 except sp.TimeoutExpired:stop()
 if structured:
  session=""
  response=""
  for line in out.splitlines():
   try:event=json.loads(line)
   except (ValueError,UnicodeError):continue
   if not isinstance(event,dict):continue
   result=event.get("result")
   if not isinstance(result,dict):result={}
   session=result.get("conversation_id") or event.get("conversation_id") or session
   if isinstance(result.get("response"),str):response=result["response"]
   if result.get("status") and result["status"]!="SUCCESS":
    err+=line
    if not proc.returncode:proc.returncode=1
  out=response.encode()
  if b"auto-denied" in err or b"headless mode cannot prompt" in err:
   token=" [AGY:"+session+"]" if re.fullmatch("[0-9a-fA-F-]{36}",session) else ""
   print("Antigravity 需要交互授权，后台模式已拒绝工具请求。请在远程终端核对已完成的步骤，再要求继续并逐项确认。星枢不会自动重试。"+token)
   sys.exit(46)
 if name=="Codex" and not proc.returncode:
  out=open(result,"rb").read() if os.path.isfile(result) else b""
 if proc.returncode or not out.strip():
  diagnostic=(err[-8192:]+b"\n"+out[-4096:]).decode("utf8","replace").lower()
  reasons=[
   ("429|quota|rate.limit|resource.exhausted","额度或速率受限"),
   ("401|unauthenticated|login required|not logged in|authentication required|sign in to your account|/login","请在当前 Windows 用户下登录 CodeBuddy CLI 后重试" if WIN and name=="CodeBuddy" else "请重新检查 CLI 登录"),
   ("403|permission denied|not permitted|approval required|not trusted|access denied","权限或项目授权受限，请打开远程项目核对"),
   ("context length|context window|too many tokens|prompt too long","上下文过长，请新建任务"),
   ("timeout|timed out|deadline exceeded","CLI 或模型响应超时"),
   ("503|502|overloaded|unavailable|capacity","模型服务暂不可用"),
   ("connection|network|no such host|tls handshake","远端网络连接异常"),
   ("invalid flag|unknown option|unknown flag|invalid argument|unsupported|cannot combine","CLI 参数或模型不兼容"),
   ("no space left","远端磁盘空间不足")]
  reason=next((msg for pattern,msg in reasons if re.search(pattern,diagnostic)),None)
  fail(reason or ("进程被信号终止" if proc.returncode<0 else "CLI 未正常结束，请在远程终端查看详情" if proc.returncode else "CLI 没有返回正文"),"退出码 "+str(proc.returncode))
 sys.stdout.buffer.write(out)
