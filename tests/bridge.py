"""Exercise native IPC without sending data to any installed AI."""
import json, os, subprocess as sp, tempfile, sys
from pathlib import Path

with tempfile.TemporaryDirectory() as td:
    home=Path(td).resolve()
    cli=home/'.local/bin/codebuddy'
    cli.parent.mkdir(parents=True)
    cli.write_text('#!/bin/sh\nif [ "$1" = "--output-format" ];then echo \'{"type":"result","result":"模拟任务"}\';else echo OK;fi\n')
    cli.chmod(0o700)
    worker=sp.Popen([sys.executable,'-I','-u','-X','utf8','src/bridge.py'],env=dict(os.environ,HOME=td,APPDATA=td),text=True,stdin=sp.PIPE,stdout=sp.PIPE)
    def submit(op,**kw):
        worker.stdin.write(json.dumps(dict(op=op,**kw))+'\n')
        worker.stdin.flush()
    def reply():
        while True:
            x=json.loads(worker.stdout.readline())
            if x.get('op')=='progress':continue
            assert not x.get('err'),x
            return x['msg']
    submit('load')
    assert reply()==''
    submit('save',value='{"v":4}')
    submit('load')
    assert reply()=='{"v":4}'
    profile=dict(server='mock',port='22',login='demo',auth='password',remote='yes')
    submit('remember',id='1',**profile)
    assert reply()=='ok'
    submit('profiles',id='2')
    assert json.loads(reply())[0]['auth']=='password'
    submit('load',**profile)
    assert reply()==''
    if os.name!='nt':
        for root,expected in [('', 'OK'),(str(home),'模拟任务')]:
            submit('ask',who='CodeBuddy',q='测试',workspace=root,id='demo'+expected)
            assert reply()==expected
    submit('team',id='test',q=json.dumps(dict(op='workspace',root=td)))
    assert json.loads(reply())['root']==str(home)
    worker.stdin.close()
    assert worker.wait(timeout=5)==0
print('V4 broker passed')
