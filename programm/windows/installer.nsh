; Ergänzungen zum Installationsprogramm von electron-builder

; Immer nur für dieses Benutzerkonto. Die Frage „für alle oder nur für mich“ entfällt, und Administratorrechte sind nie nötig.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

; Beim Entfernen bleibt der Plan, außer jemand sagt ausdrücklich Ja. Beim Aktualisieren und mit /S kommt keine Frage.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ${if} ${FileExists} "$APPDATA\ChronOS Kairos\*.*"
      MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Soll auch dein Plan von diesem Rechner gelöscht werden?$\r$\n$\r$\nNein: Er bleibt hier liegen und ist nach einer neuen Installation wieder da.$\r$\nJa: Plan, Einstellungen und hinterlegte Schlüssel werden gelöscht. Was auf GitHub oder in einer Sicherung liegt, bleibt." /SD IDNO IDNO planBehalten
      RMDir /r "$APPDATA\ChronOS Kairos"
      planBehalten:
    ${endIf}
  ${endIf}
!macroend
