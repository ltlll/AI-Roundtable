import os,sys,tempfile
from pathlib import Path
from unittest.mock import patch
from subprocess import CompletedProcess
sys.path.insert(0,str(Path('src').resolve()))
import win_runtime as win

with tempfile.TemporaryDirectory() as tmp,patch.dict(os.environ,{'ProgramW6432':tmp},clear=True):
    root=Path(tmp)/'WorkBuddy/versions'
    for version in ['5.9.0','5.13.1','5.15.0']:
        d=root/version
        script=d/'resources/app.asar.unpacked/cli/dist/codebuddy-lite-wb.mjs'
        script.parent.mkdir(parents=True)
        script.touch()
        if version!='5.15.0':(d/'WorkBuddy-app.exe').touch()
    args=['codebuddy','--context-window','32768','--tools','','-p','test & echo %PATH%']
    with patch('shutil.which',return_value=None),patch('subprocess.run',return_value=CompletedProcess([],0,b'--tools',b'')) as probe:
        opts={}
        a=win.resolve_cli(args,opts)
        assert '5.13.1' in a[0] and a[1].endswith('codebuddy-lite-wb.mjs')
        assert a[2:]==args[3:] and opts['env']['ELECTRON_RUN_AS_NODE']=='1'
        assert 'ELECTRON_RUN_AS_NODE' not in os.environ
        assert probe.call_args.args[0]==a[:2]+['--help']
    with patch('shutil.which',return_value='codebuddy.exe'),patch('subprocess.run',return_value=CompletedProcess([],0,b'--context-window',b'')):
        opts={}
        assert win.resolve_cli(args,opts)==['codebuddy.exe',*args[1:]]
        assert not opts
    with patch('shutil.which',return_value=str(Path(tmp)/'codebuddy.cmd')):
        assert '5.13.1' in win.resolve_cli(['codebuddy','--version'],{})[0]
print('Windows WorkBuddy version selection, shim fallback and context flags passed')

# CodeBuddy can exit successfully while the model request failed.
import base64,json,subprocess
with tempfile.TemporaryDirectory() as td:
    home=Path(td).resolve()
    cli=home/'.local/bin/codebuddy'
    cli.parent.mkdir(parents=True)
    event={'type':'result','is_error':True,'subtype':'error_during_execution','errors':['401 Authentication required. Please use /login. PRIVATE_MARKER']}
    cli.write_text("#!/bin/sh\necho '"+json.dumps(event)+"'\n")
    cli.chmod(0o700)
    payload=dict(action='ask',who='CodeBuddy',root=str(home),input='',args=['-p','test'],level='low',progress=True)
    result=subprocess.run([sys.executable,'src/lan.py'],input=json.dumps(payload),text=True,capture_output=True,env=dict(os.environ,HOME=str(home)),timeout=20)
    reason=base64.b64decode(result.stdout.split('FINAL:')[-1]).decode()
    assert result.returncode==46 and '/login' in reason and 'PRIVATE_MARKER' not in reason
    print('exit 0 + 401 diagnostic passed')
