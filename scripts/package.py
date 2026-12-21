"""Package signed universal macOS or portable Windows x64 builds."""
import hashlib, os, shutil, subprocess as sp, sys, tempfile, zipfile
from pathlib import Path

root=Path(__file__).resolve().parents[1]
src=root/'src'
build=root/'build'
target=root/'src-tauri/target'
def backend(parent):
    dest=parent/'backend'
    dest.mkdir()
    shutil.copy2(src/'vendor/markdown-it.LICENSE',dest)
    for path in ('bridge.py','team.py','lan.py','win_runtime.py','dispatch.json','TEAM.md'):
        shutil.copy2(src/path,dest)

def mac(stage):
    bundle=stage/'星枢.app'
    contents=bundle/'Contents'
    resources=contents/'Resources'
    resources.mkdir(parents=True)
    binary=contents/'MacOS/Round'
    binary.parent.mkdir()
    shutil.copy2(src/'Info.plist',contents)
    shutil.copy2(src/'assets/Round.icns',resources)
    backend(resources)
    intel=target/'x86_64-apple-darwin/release/airoundtable'
    if not intel.exists() and os.uname().machine=='x86_64':intel=target/'release/airoundtable'
    sp.run(['lipo','-create',intel,target/'aarch64-apple-darwin/release/airoundtable','-output',binary],check=True)
    binary.chmod(0o755)
    sp.run(['codesign','-fs','-',bundle],check=True)
    sp.run(['codesign','--verify','--strict',bundle],check=True)
    import plistlib
    version=plistlib.loads((contents/'Info.plist').read_bytes())['CFBundleShortVersionString']
    spec=stage.parent/'star-components.plist'
    spec.write_bytes(plistlib.dumps([dict(BundleIsRelocatable=False, BundleIsVersionChecked=True,
        BundleHasStrictIdentifier=True, BundleOverwriteAction='upgrade',RootRelativeBundlePath=bundle.name)]))
    sp.run(['pkgbuild','--root',stage,'--component-plist',spec,'--install-location','/Applications',
            '--identifier','app.xingshu.desktop.pkg','--version',version,'--ownership','recommended',
            build/'星枢-macOS.pkg'],check=True)

def windows(stage):
    llvm=Path(os.environ['LLVM_MINGW'])
    runtime=Path(os.environ['PY_WIN_ZIP'])
    if hashlib.sha256(runtime.read_bytes()).hexdigest()!='91d828c2da3a029b41699e918674a0cb379c02cf20dab9c501306885f837402a':
        raise ValueError('Expected CPython 3.13.9 embedded x64')
    win=target/'x86_64-pc-windows-gnu/release'
    dest=stage/'Xingshu'
    dest.mkdir()
    backend(dest)
    shutil.copy2(win/'airoundtable.exe',dest/'星枢.exe')
    shutil.copy2(win/'WebView2Loader.dll',dest)
    shutil.copy2(llvm/'x86_64-w64-mingw32/bin/libunwind.dll',dest)
    shutil.copy2(llvm/'LICENSE.TXT',dest/'LLVM-LICENSE.txt')
    with zipfile.ZipFile(runtime) as z:z.extractall(dest/'runtime')
    sp.run([os.environ.get('MAKENSIS','makensis'),'-V2','-INPUTCHARSET','UTF8',
            '-DPAYLOAD='+str(dest),'-DOUTPUT='+str(build/'星枢-Windows.exe'),
            str(root/'scripts/setup.nsi')],check=True)

with tempfile.TemporaryDirectory(dir=build) as td:
    {'mac':mac,'windows':windows}[sys.argv[1]](Path(td))
