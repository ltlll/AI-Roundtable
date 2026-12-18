"""Record CLI argv in disposable HOME without invoking a real AI."""
import json, os, subprocess, sys, tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    home = Path(tmp).resolve()
    folder = home/'.local/bin'
    folder.mkdir(parents=True)
    for name, exe, flag in [
        ('Antigravity', 'agy', '--dangerously-skip-permissions'),
        ('Codex', 'codex', '--dangerously-bypass-approvals-and-sandbox'),
        ('Kimi', 'kimi', '--yolo'),
        ('CodeBuddy', 'codebuddy', '--dangerously-skip-permissions'),
    ]:
        stub = folder/exe
        stub.write_text('#!/bin/sh\nprintf "%s\\n" "$@" > "$HOME/argv"\n')
        stub.chmod(0o700)
        for lab, access in [(True,'debug'), (False,'debug'), (True,'auto'), (True,'ask')]:
            args = ['exec','-s','workspace-write','-o','reply','-'] if exe=='codex' else ['-p','test']
            data = dict(who=name,lab=lab,access=access,action='ask',root=str(home),
                        args=args,interactive=exe=='agy',progress=True,input='',level='low')
            log = home/'argv'
            if log.exists(): log.unlink()
            subprocess.run([sys.executable,'src/lan.py'],input=json.dumps(data)+'\n',
                           text=True,env=dict(os.environ,HOME=str(home)),capture_output=True,timeout=45)
            argv = log.read_text().splitlines()
            enabled = lab and access=='debug'
            assert (flag in argv)==enabled, (name, lab, access, argv)
            if exe=='codex': assert ('workspace-write' in argv)!=enabled
print('16 CLI permission checks passed')
