"""Exercise the real stream readers with short timers and local test doubles."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

source = Path('src/lan.py').read_text().replace('IDLE_SECONDS=1800', 'IDLE_SECONDS=2')
assert 'IDLE_SECONDS=2' in source
with tempfile.TemporaryDirectory() as td:
    root = Path(td).resolve()
    tools = root / '.local/bin'
    tools.mkdir(parents=True)
    for name, command in [('CodeBuddy', 'codebuddy'), ('Antigravity', 'agy')]:
        path = tools / command
        path.write_text('#!' + sys.executable + '\n' + """
import json, time, sys, os
def emit(**kw):
    print(json.dumps(kw), flush=True)
if os.environ.get('QUIET') == 'yes':
    time.sleep(5)
    sys.exit()
if 'acp' in sys.argv:
    for line in sys.stdin:
        q=json.loads(line)
        if q['method']=='session/prompt':
            for _ in range(4):
                time.sleep(.7)
                emit(method='session/update',params={'update':{'sessionUpdate':'agent_message_chunk','content':{'text':'ok'}}})
        emit(id=q['id'],result={'sessionId':'test'})
else:
    for _ in range(4):
        time.sleep(.7)
        emit(type='assistant',message={'role':'assistant','content':'ok'})
""")
        path.chmod(0o700)
        payload = dict(action='ask', who=name, root=str(root), input='', args=['-p','test'],
                       level='low', interactive=name=='Antigravity', progress=True)
        for quiet in ('no','yes'):
            result = subprocess.run([sys.executable,'-c',source], env=dict(os.environ, HOME=str(root), QUIET=quiet),
                                    input=json.dumps(payload), text=True, capture_output=True, timeout=9)
            assert result.returncode == (45 if quiet=='yes' else 0), (name, quiet, result.stderr)
            if quiet=='no':
                assert result.stdout.count('"delta"')==4 and 'FINAL:' in result.stdout
print('active streams renewed and silent streams stopped')
