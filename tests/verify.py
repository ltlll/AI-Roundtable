import runpy,subprocess,tempfile,json
from pathlib import Path
r=Path('src')
for name in ('lan.py','team.py'):compile((r/name).read_text(),name,'exec')
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp).resolve()
 run=runpy.run_path(str(r/'team.py'))['run']
 f=root/'demo.txt';f.write_text('one')
 assert '未找到可读的 Git 仓库' in run(dict(op='projectStatus',root=str(root)))['note']
 assert run(dict(op='snapshot',root=str(root),paths=['demo.txt']))['files']=={'demo.txt':'one'}
 try:run(dict(op='snapshot',root=str(root),paths=['../test']))
 except ValueError:pass
 else:raise AssertionError()
 subprocess.run(['git','init','-q',str(root)],check=True)
 status=run(dict(op='projectStatus',root=str(root)))
 assert status['untracked']==1 and status['total']==1 and status['files']==['??  demo.txt']
 subprocess.run(['git','-C',str(root),'add','demo.txt'],check=True)
 (root/'extra.txt').write_text('two')
 status=run(dict(op='projectStatus',root=str(root)))
 assert status['staged']==1 and status['untracked']==1 and status['total']==2
 g=run.__globals__;base=root/'settings'
 participants=[]
 def mock(w,p,level=2):
  participants.append(w)
  return {'approved':True,'comment':'OK'} if '独立审查实际' in p else {'edits':[dict(file='demo.txt',old='one',new='two')]}
 g.update(base=base,cfgfile=base/'dispatch.json',model=mock)
 d=dict(op='run',solo=True,root=str(root),paths=['demo.txt'],task='edit',test='',defaults={x:(r/x).read_text() for x in ['TEAM.md','dispatch.json']})
 a=run(d)
 assert a['ready'] and f.read_text()=='one' and len(set(participants))==1
 run(dict(d,op='apply',stamp=a['stamp'],new=a['new'],diff=a['diff']))
 assert f.read_text()=='two'
 print('snapshot and approval passed')

route=g['deep_route']
order=['Kimi','deepseek-v4.1-flash','Codex']
assert route(order,'deepseek-auto',2)==order
assert route(order,'deepseek-auto',3)==['Kimi','deepseek-v4-pro','Codex']
assert route(order,'deepseek-v4.1-flash',4)==order
assert route(['Codex'],'deepseek-auto',4)==['Codex']

validate=g['validate']
def cfg(routes,**kw):
 d=dict(lead='Antigravity',backup='Codex',parallel=1,allowOverride=True,escalate=True,routes=routes);d.update(kw);return d
good=cfg([['Antigravity'],['Kimi'],['Codex','gpt-6.2-sol','gpt-6.3-astra'],['glm-5.4','deepseek-v4-pro','hy4std'],['kimi-k3.1-pro','minimax-m4','step-5']])
assert validate(good) is good
def rejected(routes,**kw):
 try:validate(cfg(routes,**kw))
 except ValueError:return
 raise AssertionError(routes)
rejected([['Antigravity'],['Kimi'],['gpt-9'],['glm-5.4'],['Kimi']])
rejected([['Antigravity'],['Kimi'],['GLM-5.4'],['glm-5.4'],['Kimi']])
rejected([['glm-5.4','glm-5.4'],['Kimi'],['Codex'],['Kimi'],['Antigravity']])
rejected([['Antigravity'],['Kimi'],['Codex'],['Kimi']])
rejected([['Antigravity'],[],['Codex'],['Kimi'],['Kimi']])
rejected([['Kimi']]*5,parallel=5)
rejected([['Kimi']]*5,lead='Kimi',backup='Codex')
print('route validation passed')
