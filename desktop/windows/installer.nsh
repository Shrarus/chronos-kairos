; Additions to the installer of electron-builder

; Always for this user account only. The question “for everyone or only for me” is skipped, and administrator rights are never needed.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

; Uninstalling keeps the plan unless someone explicitly says Yes. There is no question when updating or with /S.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ${if} ${FileExists} "$APPDATA\ChronOS Kairos\*.*"
      MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Do you also want to delete your plan from this computer?$\r$\n$\r$\nNo: It stays here and is back after you install Kairos again.$\r$\nYes: Your plan, settings and stored keys are deleted. Anything on GitHub or in a backup is kept." /SD IDNO IDNO planBehalten
      RMDir /r "$APPDATA\ChronOS Kairos"
      planBehalten:
    ${endIf}
  ${endIf}
!macroend
