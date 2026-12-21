"""Windows-specific helpers. Never feed a user prompt to cmd.exe."""
import json, os, shutil, subprocess, sys
from pathlib import Path

def native_args(argv):
    found=shutil.which(argv[0])
    if not found and argv[0].lower()=='codebuddy' and os.environ.get('LOCALAPPDATA'):
        installed=Path(os.environ['LOCALAPPDATA'])/'codebuddy/bin/codebuddy.exe'
        if installed.is_file():found=str(installed)
    if not found:raise FileNotFoundError(argv[0])
    path=Path(found)
    result=[str(path),*argv[1:]]
    if path.suffix.lower() in ('.cmd','.bat','.ps1'):
        # Resolve npm-installed entry points directly through Node.
        directory=path.parent/'node_modules'
        packages=list(directory.glob('*/package.json'))+list(directory.glob('@*/*/package.json'))
        for p in packages:
            try:meta=json.loads(p.read_text(encoding='utf-8'))
            except (OSError,ValueError):continue
            bins=meta.get('bin',{})
            if isinstance(bins,str):bins={meta.get('name','').split('/')[-1]:bins}
            if not isinstance(bins,dict) or path.stem not in bins:continue
            entry=(p.parent/bins[path.stem]).resolve()
            if not entry.is_file() or not entry.is_relative_to(p.parent.resolve()):continue
            if entry.suffix.lower()=='.exe':result=[str(entry),*argv[1:]]
            else:result=[shutil.which('node.exe') or 'node.exe',str(entry),*argv[1:]]
            break
        else:raise OSError('Use an executable or npm-installed CLI')
    return result

def stop(pid):
    subprocess.run(['taskkill.exe','/F','/T','/PID',str(pid)],capture_output=True,creationflags=subprocess.CREATE_NO_WINDOW)

def project_lock(handle):
    import msvcrt
    handle.seek(0)
    try:msvcrt.locking(handle.fileno(),msvcrt.LK_NBLCK,1)
    except OSError as e:raise BlockingIOError() from e

def workbuddy_cli():
    """Find a matched app/CLI pair in a versioned or flat Windows installation."""
    roots=[Path(os.environ[k])/'WorkBuddy' for k in ('ProgramW6432','ProgramFiles','ProgramFiles(x86)') if os.environ.get(k)]
    if os.environ.get('LOCALAPPDATA'):
        local=Path(os.environ['LOCALAPPDATA'])
        roots.extend([local/'Programs/WorkBuddy',local/'WorkBuddy'])
    for root in dict.fromkeys(roots):
        versions=[p for p in (root/'versions').glob('*') if all(x.isdecimal() for x in p.name.split('.'))]
        versions.sort(key=lambda p:tuple(map(int,p.name.split('.'))),reverse=True)
        for folder in [*versions,root]:
            script=folder/'resources/app.asar.unpacked/cli/dist/codebuddy-lite-wb.mjs'
            if not script.is_file():continue
            for exe in ('WorkBuddy-app.exe','WorkBuddy.exe'):
                runtime=folder/exe
                if runtime.is_file():return [str(runtime),str(script)]
    return None

def resolve_cli(argv,kwargs):
    try:
        result=native_args(argv)
        if result[0]=='node.exe' and not shutil.which('node.exe'):
            raise FileNotFoundError('node.exe')
    except OSError as exc:
        if Path(argv[0]).stem.lower()!='codebuddy':raise
        pair=workbuddy_cli()
        if not pair:
            raise OSError('找不到可启动的 CodeBuddy，请检查 npm 入口、Node.js 或 WorkBuddy 安装目录') from exc
        kwargs['env']=dict(kwargs.get('env') or os.environ,ELECTRON_RUN_AS_NODE='1')
        result=[*pair,*argv[1:]]
    # Older CodeBuddy builds reject explicit context sizes. Probe before
    # dispatch, never retry a user task that may have made changes.
    if Path(argv[0]).stem.lower()=='codebuddy' and '--context-window' in argv:
        command=result[:len(result)-len(argv)+1]
        try:
            help_result=subprocess.run([*command,'--help'],env=kwargs.get('env'),
                stdin=subprocess.DEVNULL,capture_output=True,timeout=10,
                creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            supported=b'--context-window' in help_result.stdout+help_result.stderr
        except (OSError,subprocess.TimeoutExpired):
            supported=False
        if not supported:
            i=result.index('--context-window')
            del result[i:i+2]
    return result
