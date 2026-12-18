"""Windows-specific helpers. Never feed a user prompt to cmd.exe."""
import json, os, shutil, subprocess, sys
from pathlib import Path

def native_args(argv):
    found=shutil.which(argv[0])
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
