; Hooks of electron-builder's assisted Windows installer (nsis.include in build.ts). Keep this file ASCII: NSIS may read a
; script without a byte order mark as ANSI.

; An update installs without the setup pages (840-F4). The app already on the PC builds this installer's arguments,
; and one up to 1.5.17-beta.3 passes no /S, so the installer makes itself silent. Only electron-updater passes
; --updated: a first install keeps its pages.
;
; AutoByteus always installs for the current user (843), so a copy for all users is never replaced by hand: two
; copies must not exist. An update of that copy (--updated) goes on as before, and so does its elevated inner run
; (UAC_IsInnerInstance), which runs this hook again. A silent run without --updated quits with exit code 2.
; $hasPerMachineInstallation is set from HKLM by initMultiUser, which runs before this hook.
!macro customInit
  ${If} ${isUpdated}
    SetSilent silent
  ${EndIf}

  ${If} $hasPerMachineInstallation == "1"
  ${AndIfNot} ${isUpdated}
  ${AndIfNot} ${UAC_IsInnerInstance}
    ${If} ${Silent}
      SetErrorLevel 2
    ${Else}
      MessageBox MB_OK|MB_ICONINFORMATION "AutoByteus is installed for all users on this PC.$\r$\n$\r$\nTo install it just for you, first uninstall it in Settings > Apps (choose Keep: your agents, chats and settings stay), then run this installer again."
    ${EndIf}
    Quit
  ${EndIf}
!macroend

; 843: the install-mode page ("for all users" or "only for me") sets the current user and skips itself. Only the
; installer: the uninstaller keeps the template's own choice.
!macro customInstallMode
  !ifndef BUILD_UNINSTALLER
    StrCpy $isForceCurrentInstall "1"
  !endif
!macroend

; 843: before installing, the person must be able to write the chosen folder (for example D:\Program Files, not
; C:\Program Files). A plain page with a creator only, never shown: it probes the folder the installer will use
; (instFilesPre adds the app's subfolder when it is missing; $INSTDIR itself stays as chosen), removes what the
; probe made, and either skips itself or goes back to the folder page. Nothing is written after the go-back Abort.
!macro customPageAfterChangeDir
  Var abtTarget
  Var abtExisted
  Var abtFound

  Page custom abtFolderCheck

  Function abtFolderCheck
    ${If} ${isUpdated}
      Abort
    ${EndIf}

    StrCpy $abtTarget $INSTDIR
    ${StrContains} $abtFound "${APP_FILENAME}" $abtTarget
    ${If} $abtFound == ""
      StrCpy $abtTarget "$abtTarget\${APP_FILENAME}"
    ${EndIf}

    ${If} ${FileExists} "$abtTarget\*.*"
      StrCpy $abtExisted "1"
    ${Else}
      StrCpy $abtExisted "0"
    ${EndIf}

    ClearErrors
    CreateDirectory "$abtTarget"
    IfErrors abtRefuse
    FileOpen $0 "$abtTarget\.autobyteus-write-check" w
    IfErrors abtRefuse
    FileWrite $0 "x"
    FileClose $0
    Delete "$abtTarget\.autobyteus-write-check"
    IfErrors abtRefuse
    ${If} $abtExisted == "0"
      RMDir "$abtTarget"
    ${EndIf}
    Abort

    abtRefuse:
    Delete "$abtTarget\.autobyteus-write-check"
    ${If} $abtExisted == "0"
      RMDir "$abtTarget"
    ${EndIf}
    MessageBox MB_OK|MB_ICONEXCLAMATION "AutoByteus can't install in this folder without administrator rights.$\r$\n$\r$\nChoose a folder you can change, for example D:\Program Files or D:\AutoByteus."
    SendMessage $HWNDPARENT 0x408 -1 0
    Abort
  FunctionEnd
!macroend

; The updater also invokes the uninstaller. Only an interactive removal may discard user data.
!macro customUnInstall
  ${IfNot} ${isUpdated}
    IfSilent abtKeep
    SetRegView 64
    StrCpy $R0 0
    abtNext:
      EnumRegKey $R1 HKCU "Software\Microsoft\Windows\CurrentVersion\Lxss" $R0
      StrCmp $R1 "" abtKeep
      IntOp $R0 $R0 + 1
      ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Lxss\$R1" "DistributionName"
      StrCmp $R2 "AutoByteus" 0 abtNext
      ReadRegStr $R2 HKCU "Software\Microsoft\Windows\CurrentVersion\Lxss\$R1" "BasePath"
      StrCpy $R3 $R2 4
      StrCmp $R3 "\\?\" 0 +2
      StrCpy $R2 $R2 "" 4
      StrCpy $R3 $R2 2
      StrCmp $R2 "$R3\AutoByteus\Linux" 0 abtKeep
      MessageBox MB_YESNO|MB_DEFBUTTON2|MB_ICONEXCLAMATION "Remove Your AutoByteus and all its data?$\r$\n$\r$\nYes: Remove it permanently.$\r$\nNo: Keep it for the next install." IDNO abtKeep
      StrCpy $R4 "$SYSDIR\wsl.exe"
      IfFileExists "$WINDIR\Sysnative\wsl.exe" 0 +2
      StrCpy $R4 "$WINDIR\Sysnative\wsl.exe"
      nsExec::Exec '"$R4" --unregister AutoByteus'
      Pop $R4
      StrCmp $R4 "0" abtRemoved
      MessageBox MB_ICONSTOP "Windows could not remove Your AutoByteus. Its data has been kept."
      Goto abtKeep
    abtRemoved:
      SetShellVarContext current
      Delete "$APPDATA\AutoByteus\windows-shared-folders.json"
      ; Never recursively remove a user's other files from the chosen drive.
      RMDir "$R2"
      RMDir "$R3\AutoByteus\downloads"
      RMDir "$R3\AutoByteus"
    abtKeep:
    SetRegView lastused
  ${EndIf}
!macroend
