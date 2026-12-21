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
        for access in ['debug','read','auto','ask']:
            args = ['exec','-s','workspace-write','-o','reply','-'] if exe=='codex' else ['-p','test']
            data = dict(who=name,access=access,action='ask',root=str(home),
                        args=args,interactive=exe=='agy',progress=True,input='',level='low')
            log = home/'argv'
            if log.exists(): log.unlink()
            subprocess.run([sys.executable,'src/lan.py'],input=json.dumps(data)+'\n',
                           text=True,env=dict(os.environ,HOME=str(home)),capture_output=True,timeout=45)
            argv = log.read_text().splitlines()
            enabled = access=='debug'
            assert (flag in argv)==enabled, (name, access, argv)
            if exe=='codex': assert ('workspace-write' in argv)!=enabled
    # Kimi 2.x forbids combining --yolo with -p; verify --yolo is omitted.
    kimi_stub = folder/'kimi'
    kimi_stub.write_text('#!/bin/sh\nif [ "$1" = "--version" ]; then echo "2.10.1"; exit 0; fi\nprintf "%s\\n" "$@" > "$HOME/argv"\n')
    kimi_stub.chmod(0o700)
    log = home/'argv'
    if log.exists(): log.unlink()
    data = dict(who='Kimi',lab=True,access='debug',action='ask',root=str(home),
                args=['-p','test'],interactive=False,progress=True,input='',level='low')
    subprocess.run([sys.executable,'src/lan.py'],input=json.dumps(data)+'\n',
                   text=True,env=dict(os.environ,HOME=str(home)),capture_output=True,timeout=45)
    argv = log.read_text().splitlines()
    assert '--yolo' not in argv and '-p' in argv, argv
print('17 CLI permission checks passed')
