; Hooks of electron-builder's assisted Windows installer (nsis.include in build.ts). Keep this file ASCII: NSIS may read a
; script without a byte order mark as ANSI.
;
; 1049: the program goes into its own folder, App, inside the folder the person chose. The app puts its data beside
; it (electron/launch-profile/windowsDistribution.ts), so the uninstaller electron-builder makes, which removes
; $INSTDIR whole, on an uninstall and on every update, never reaches the data.
;
; A copy from before has its program in X:\AutoByteus, where its data is too. Its uninstaller must never run: this
; installer takes its uninstall entry away, installs into App like a first install, and deletes the old program files
; by name. Nothing is moved.

; The app's words for the two folders.
!define ABT_APP_FOLDER "App"
!define ABT_LINUX_FOLDER "Linux"

!macro abtTrimBackslash DIR
  StrCpy $R1 ${DIR} 1 -1
  ${If} $R1 == "\"
    StrCpy ${DIR} ${DIR} -1
  ${EndIf}
!macroend

; DIR: the folder the person chose. Out: the install folder that choice means. A final App below a folder with the
; app's name is dropped, so that a folder already installed into does not become App\App; the name is added when
; missing.
!macro abtInstallFolder DIR
  !insertmacro abtTrimBackslash ${DIR}
  ${GetFileName} ${DIR} $R1
  ${If} $R1 == "${ABT_APP_FOLDER}"
    ${GetParent} ${DIR} $R1
    ${StrContains} $R2 "${APP_FILENAME}" $R1
    ${If} $R2 != ""
      StrCpy ${DIR} $R1
    ${EndIf}
  ${EndIf}
  ${StrContains} $R2 "${APP_FILENAME}" ${DIR}
  ${If} $R2 == ""
    StrCpy ${DIR} "${DIR}\${APP_FILENAME}"
  ${EndIf}
!macroend

; The uninstaller that ROOT's copy registers, or "".
!macro abtReadUninstallString ROOT OUT
  ReadRegStr ${OUT} ${ROOT} "${UNINSTALL_REGISTRY_KEY}" UninstallString
  !ifdef UNINSTALL_REGISTRY_KEY_2
    ${If} ${OUT} == ""
      ReadRegStr ${OUT} ${ROOT} "${UNINSTALL_REGISTRY_KEY_2}" UninstallString
    ${EndIf}
  !endif
!macroend

; OUT: X:\AutoByteus when ROOT (HKLM or HKCU) registers a copy from before there, else "". Such a copy is registered
; in X:\AutoByteus itself, or already in its App without an uninstaller: a run of this installer was interrupted.
; Comparisons ignore case.
!macro abtFindOldFolder ROOT OUT
  StrCpy ${OUT} ""
  ReadRegStr $R0 ${ROOT} "${INSTALL_REGISTRY_KEY}" InstallLocation
  !insertmacro abtTrimBackslash $R0
  StrCpy $R1 $R0 "" 1
  ${If} $R1 == ":\AutoByteus"
    StrCpy ${OUT} $R0
  ${ElseIf} $R1 == ":\AutoByteus\${ABT_APP_FOLDER}"
    !insertmacro abtReadUninstallString ${ROOT} $R2
    ${If} $R2 == ""
      ${GetParent} $R0 ${OUT}
    ${EndIf}
  ${EndIf}
!macroend

; An update installs without the setup pages (840-F4). The app already on the PC builds this installer's arguments,
; and one up to 1.5.17-beta.3 passes no /S, so the installer makes itself silent. Only electron-updater passes
; --updated: a first install keeps its pages.
;
; AutoByteus always installs for the current user (843), so a copy for all users is never replaced by hand: two
; copies must not exist. An update of that copy (--updated) goes on as before, and so does its elevated inner run
; (UAC_IsInnerInstance), which runs this hook again. A silent run without --updated quits with exit code 2.
; $hasPerMachineInstallation is set from HKLM by initMultiUser, which runs before this hook. With a copy from before
; on the PC (1049), uninstalling first could delete its data, so that message says to update from the app.
;
; The last block sets the program's folder where no folder page asks for it. An update keeps the folder of the copy,
; except of one from before, which goes into App. A silent first install goes into App inside the folder it was given.
; (A silent update of a copy for all users reads the folder from HKLM again in its elevated run.)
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
      !insertmacro abtFindOldFolder HKLM $R3
      !insertmacro abtFindOldFolder HKCU $R4
      ${If} "$R3$R4" == ""
        MessageBox MB_OK|MB_ICONINFORMATION "AutoByteus is installed for all users on this PC.$\r$\n$\r$\nTo install it just for you, first uninstall it in Settings > Apps (choose Keep: your agents, chats and settings stay), then run this installer again."
      ${Else}
        MessageBox MB_OK|MB_ICONEXCLAMATION "AutoByteus is already installed for all users on this PC.$\r$\n$\r$\nDon't uninstall it: that could delete your agents, chats and settings. Open AutoByteus and install the update from there."
      ${EndIf}
    ${EndIf}
    Quit
  ${EndIf}

  ${If} ${isUpdated}
    ${If} $hasPerMachineInstallation != "1"
      !insertmacro abtFindOldFolder HKCU $R3
      ${If} $R3 != ""
        StrCpy $INSTDIR "$R3\${ABT_APP_FOLDER}"
      ${EndIf}
    ${EndIf}
  ${ElseIf} ${Silent}
    !insertmacro abtInstallFolder $INSTDIR
    StrCpy $INSTDIR "$INSTDIR\${ABT_APP_FOLDER}"
  ${EndIf}
!macroend

; 843: the install-mode page ("for all users" or "only for me") sets the current user and skips itself. Only the
; installer: the uninstaller keeps the template's own choice.
!macro customInstallMode
  !ifndef BUILD_UNINSTALLER
    StrCpy $isForceCurrentInstall "1"
  !endif
!macroend

; 1049: takes a copy from before out of the way of the section that installs: with no UninstallString, the template
; runs no old uninstaller. Without KeepShortcuts it makes the shortcuts anew. FOLDER keeps the copy's folder.
!macro abtTakeOldEntry ROOT FOLDER
  !insertmacro abtFindOldFolder ${ROOT} ${FOLDER}
  ${If} ${FOLDER} != ""
    DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY}" UninstallString
    DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY}" QuietUninstallString
    !ifdef UNINSTALL_REGISTRY_KEY_2
      DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY_2}" UninstallString
      DeleteRegValue ${ROOT} "${UNINSTALL_REGISTRY_KEY_2}" QuietUninstallString
    !endif
    DeleteRegValue ${ROOT} "${INSTALL_REGISTRY_KEY}" KeepShortcuts
    !insertmacro abtReadUninstallString ${ROOT} $R0
    ${If} $R0 != ""
      MessageBox MB_OK|MB_ICONSTOP "AutoByteus can't be updated in this folder. Nothing was changed. Restart your PC, then run this installer again."
      SetErrorLevel 2
      Quit
    ${EndIf}
  ${EndIf}
!macroend

; 1049: a section defined here runs before the template's section "install".
!macro customHeader
  !ifndef BUILD_UNINSTALLER
    Var abtOldMachine
    Var abtOldUser

    Section "-abtOldCopy"
      ; The template installs for all users when a copy for all users exists, also when one for this user exists too.
      ${If} $hasPerMachineInstallation == "1"
        ; A run without admin rights only starts the elevated run, which comes here again.
        ${IfNot} ${UAC_IsAdmin}
          Return
        ${EndIf}
        !insertmacro abtTakeOldEntry HKLM $abtOldMachine
        ${If} $abtOldMachine != ""
          ; The template reads the program's folder from here again.
          WriteRegStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "$abtOldMachine\${ABT_APP_FOLDER}"
        ${EndIf}
        !insertmacro abtTakeOldEntry HKCU $abtOldUser
        ${If} $abtOldUser != ""
          ; The copy for all users replaces this one.
          DeleteRegValue HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
        ${EndIf}
      ${Else}
        !insertmacro abtTakeOldEntry HKCU $abtOldUser
      ${EndIf}
    SectionEnd
  !endif
!macroend

; 1049: the old program's files, as Electron and electron-builder name them. The data and a person's own files are
; beside them, so nothing else is named. What Windows still holds stays.
!macro abtDeleteOldProgram DIR
  Delete "${DIR}\${APP_EXECUTABLE_FILENAME}"
  Delete "${DIR}\${UNINSTALL_FILENAME}"
  Delete "${DIR}\uninstallerIcon.ico"
  Delete "${DIR}\chrome_100_percent.pak"
  Delete "${DIR}\chrome_200_percent.pak"
  Delete "${DIR}\d3dcompiler_47.dll"
  Delete "${DIR}\dxcompiler.dll"
  Delete "${DIR}\dxil.dll"
  Delete "${DIR}\ffmpeg.dll"
  Delete "${DIR}\icudtl.dat"
  Delete "${DIR}\libEGL.dll"
  Delete "${DIR}\libGLESv2.dll"
  Delete "${DIR}\LICENSE.electron.txt"
  Delete "${DIR}\LICENSES.chromium.html"
  Delete "${DIR}\resources.pak"
  Delete "${DIR}\snapshot_blob.bin"
  Delete "${DIR}\v8_context_snapshot.bin"
  Delete "${DIR}\vk_swiftshader.dll"
  Delete "${DIR}\vk_swiftshader_icd.json"
  Delete "${DIR}\vulkan-1.dll"
  RMDir /r "${DIR}\locales"
  RMDir /r "${DIR}\resources"
!macroend

; Runs at the end of the section that installs, when the new program is there.
!macro customInstall
  ${If} $abtOldMachine != ""
    !insertmacro abtDeleteOldProgram $abtOldMachine
  ${EndIf}
  ${If} $abtOldUser != ""
    !insertmacro abtDeleteOldProgram $abtOldUser
  ${EndIf}
!macroend

; 843: before installing, the person must be able to write the chosen folder (for example D:\Program Files, not
; C:\Program Files). A plain page with a creator only, never shown: it probes the install folder the choice means,
; removes what the probe made, and either skips itself with $INSTDIR set to App inside that folder (1049), or goes
; back to the folder page with $INSTDIR as chosen. Nothing is written after the go-back Abort.
!macro customPageAfterChangeDir
  Var abtTarget
  Var abtExisted

  Page custom abtFolderCheck

  Function abtFolderCheck
    ${If} ${isUpdated}
      Abort
    ${EndIf}

    ; Also after customInit: the install-mode page reads the folder from the registry again.
    StrCpy $abtTarget $INSTDIR
    !insertmacro abtInstallFolder $abtTarget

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
    StrCpy $INSTDIR "$abtTarget\${ABT_APP_FOLDER}"
    Abort

    abtRefuse:
    Delete "$abtTarget\.autobyteus-write-check"
    ${If} $abtExisted == "0"
      RMDir "$abtTarget"
    ${EndIf}
    MessageBox MB_OK|MB_ICONEXCLAMATION "AutoByteus can't install in this folder without administrator rights.$\r$\n$\r$\nChoose a folder you can change, for example D:\Program Files or D:\Apps."
    SendMessage $HWNDPARENT 0x408 -1 0
    Abort
  FunctionEnd
!macroend

; The updater also invokes the uninstaller. Only an interactive removal may discard user data. The template has
; removed the program's folder, $INSTDIR, by now.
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
      ; The disk is in "Linux" in the data folder, wherever the app put that.
      ${GetFileName} $R2 $R3
      StrCmp $R3 "${ABT_LINUX_FOLDER}" 0 abtKeep
      ${GetParent} $R2 $R3
      MessageBox MB_YESNO|MB_DEFBUTTON2|MB_ICONEXCLAMATION "Remove Your AutoByteus and all its data?$\r$\n$\r$\nThe data is in $R3.$\r$\n$\r$\nYes: Remove it permanently.$\r$\nNo: Keep it for the next install." IDNO abtKeep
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
      RMDir "$R3\downloads"
      RMDir "$R3"
    abtKeep:
    SetRegView lastused
    ; 1049: App, which the template can't remove while it is the working folder, and the folder around it when
    ; nothing else is in it.
    SetOutPath $TEMP
    RMDir "$INSTDIR"
    ${GetFileName} $INSTDIR $R0
    ${If} $R0 == "${ABT_APP_FOLDER}"
      ${GetParent} $INSTDIR $R0
      RMDir "$R0"
    ${EndIf}
  ${EndIf}
!macroend
