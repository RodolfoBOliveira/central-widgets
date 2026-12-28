Unicode true
!include "MUI2.nsh"
Name "Central Widgets"
OutFile "..\dist\CentralWidgets-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Central Widgets"
RequestExecutionLevel user
SetCompressor zlib
!define MUI_FINISHPAGE_RUN "$INSTDIR\Central Widgets.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Portuguese"
Section
  nsExec::Exec 'taskkill /F /IM "Central Widgets.exe"'
  Sleep 1000
  SetOutPath "$INSTDIR"
  File /r "..\dist\Central Widgets-win32-x64\*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\Central Widgets.lnk" "$INSTDIR\Central Widgets.exe"
  CreateShortcut "$DESKTOP\Central Widgets.lnk" "$INSTDIR\Central Widgets.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CentralWidgets" "DisplayName" "Central Widgets"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CentralWidgets" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "Central Widgets.exe"'
  Sleep 1000
  Delete "$SMPROGRAMS\Central Widgets.lnk"
  Delete "$DESKTOP\Central Widgets.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.Central Widgets"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CentralWidgets"
  RMDir /r "$INSTDIR"
SectionEnd
