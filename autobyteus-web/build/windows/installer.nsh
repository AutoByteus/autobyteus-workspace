; An update installs without the setup pages (840-F4). The app already on the PC builds this installer's arguments,
; and one up to 1.5.17-beta.3 passes no /S, so the installer makes itself silent. Only electron-updater passes
; --updated: a first install keeps its pages.
!macro customInit
  ${If} ${isUpdated}
    SetSilent silent
  ${EndIf}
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
