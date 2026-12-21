"""Use fake local CLIs and a loopback SSH stub. No model calls or network."""
import base64, json, os, subprocess as sp, sys, tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as folder:
    home=Path(folder).resolve()
    directory=home/'.local/bin'
    directory.mkdir(parents=True)
    def stub(name,code):
        f=directory/name
        f.write_text('#!'+sys.executable+'\n'+code)
        f.chmod(0o700)
    stub('ssh',"""import os,sys
os.execv('/bin/sh',['sh','-c',sys.argv[-1]])
""")
    stub('codex',"""import sys,pathlib
a=sys.argv
assert 'read-only' in a and not any('bypass' in s for s in a)
files=[pathlib.Path(a[i+1]) for i,v in enumerate(a) if v=='--image']
assert [f.read_bytes()[-1] for f in files]==[1,2]
(pathlib.Path.home()/'last').write_text(str(files[0].parent))
pathlib.Path(a[a.index('-o')+1]).write_text('two pictures')
""")
    for cli in ['kimi','agy']:
        stub(cli,"""import json,sys,base64
for line in sys.stdin:
 x=json.loads(line)
 if 'method' not in x:continue
 result={'agentCapabilities':{'promptCapabilities':{'image':True}},'sessionId':'s'}
 if x['method']=='session/prompt':
  blocks=x['params']['prompt']
  assert [base64.b64decode(b['data'])[-1] for b in blocks if b['type']=='image']==[1,2]
  print(json.dumps(dict(method='session/update',params=dict(update=dict(sessionUpdate='agent_message_chunk',content=dict(text='two pictures'))))),flush=True)
 print(json.dumps(dict(id=x['id'],result=result)),flush=True)
""")
    data=[base64.b64encode(b'\x89PNG\r\n\x1a\n'+bytes([i])).decode() for i in (1,2)]
    env=dict(os.environ,HOME=str(home),ROUND_EXE='unused',PATH=str(directory)+os.pathsep+os.environ['PATH'])
    # SSH is stubbed, so no askpass listener is needed in offline test environments.
    harness="""import runpy, socket
from unittest.mock import MagicMock
listener=MagicMock()
listener.accept.side_effect=OSError()
listener.getsockname.return_value=('127.0.0.1',12345)
socket.socket=lambda:listener
runpy.run_path('src/bridge.py',run_name='__main__')
"""
    with sp.Popen([sys.executable,'-u','-c',harness],env=env,text=True,stdin=sp.PIPE,stdout=sp.PIPE) as worker:
        def call(**kw):
            worker.stdin.write(json.dumps(kw)+'\n')
            worker.stdin.flush()
            return json.loads(worker.stdout.readline())
        try:
            for remote in ['no','yes']:
                for name in ['Codex','Kimi','Antigravity']:
                    reply=call(id=remote+name,op='vision',who=name,remote=remote,server='test.example',login='demo',port='22',photos=data,q='test')
                    assert not reply['err'],reply
                    obj=json.loads(reply['msg'])
                    assert obj['text']=='two pictures'
                    assert not Path((home/'last').read_text()).exists()
                    for key,pic in zip(obj['keys'],data,strict=True):
                        assert call(op='photo',id='p',key=key)['msg'].endswith(pic)
            assert call(op='vision',who='Codex',id='bad',photos=['xxx'],q='')['err']
        finally:worker.stdin.close()
print('multi-image vision, local and simulated SSH, cleanup and validation passed')
