Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
Name "星枢"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Xingshu"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "..\src-tauri\icons\icon.ico"
!define MUI_UNICON "..\src-tauri\icons\icon.ico"
!define MUI_WELCOMEPAGE_TITLE "安装星枢"
!define MUI_WELCOMEPAGE_TEXT "星枢将安装到当前用户的应用目录。请先退出正在运行的星枢。$\r$\n$\r$\n需要 Microsoft Edge WebView2 运行时。请另行安装并登录所需的 AI 命令行工具。$\r$\n$\r$\n工作群默认使用当前账号完整权限。请只在可信项目中启用直接修改。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\星枢.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Xingshu"

Function .onInit
 ${IfNot} ${RunningX64}
  MessageBox MB_OK "星枢需要 64 位 Windows。"
  Abort
 ${EndIf}
FunctionEnd

Section "星枢"
 SetOutPath "$INSTDIR"
 File /r "${PAYLOAD}/*"
 File /oname=Xingshu.ico "..\src-tauri\icons\icon.ico"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$DESKTOP\星枢.lnk" "$INSTDIR\星枢.exe" "" "$INSTDIR\Xingshu.ico" 0
 CreateShortcut "$SMPROGRAMS\星枢.lnk" "$INSTDIR\星枢.exe" "" "$INSTDIR\Xingshu.ico" 0
 WriteRegStr HKCU "${UNKEY}" "DisplayName" "星枢"
 WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "4.1.1"
 WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\星枢.exe"
 WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
 Delete "$DESKTOP\星枢.lnk"
 Delete "$SMPROGRAMS\星枢.lnk"
 Delete "$INSTDIR\Xingshu.ico"
 Delete "$INSTDIR\星枢.exe"
 Delete "$INSTDIR\WebView2Loader.dll"
 Delete "$INSTDIR\libunwind.dll"
 Delete "$INSTDIR\LLVM-LICENSE.txt"
 RMDir /r "$INSTDIR\backend"
 RMDir /r "$INSTDIR\runtime"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "${UNKEY}"
SectionEnd
