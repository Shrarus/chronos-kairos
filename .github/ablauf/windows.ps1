# Startet das Programm auf einem echten Windows: erst aus dem Bauordner, dann installiert (zweimal, dazwischen geschlossen), dann entfernt, zuletzt die tragbare Fassung.
#   windows.ps1 <ordner mit den paketen> <ordner für bilder>
# Jeder Teil läuft auch dann, wenn einer davor misslingt. Was fehlt, steht am Ende zusammengezählt.
param([string]$Pakete, [string]$Bilder)
$ErrorActionPreference = 'Stop'
$script:schlecht = 0
New-Item -ItemType Directory -Force $Bilder | Out-Null
$Bilder = (Resolve-Path $Bilder).Path
$ablage = if ($env:RUNNER_TEMP) { $env:RUNNER_TEMP } else { $env:TEMP }

function Ok($wahr, $text) { if ($wahr) { Write-Host "ok      $text" } else { Write-Host "::error::$text"; $script:schlecht++ } }
function Teil($name, [scriptblock]$tu) {
  Write-Host "::group::$name"
  try { & $tu } catch { Ok $false "$name abgebrochen: $_"; Write-Host $_.ScriptStackTrace }
  Write-Host '::endgroup::'
}
function Bild($name) {
  try {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $r = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $r.Width, $r.Height
    $g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($r.Location, [System.Drawing.Point]::Empty, $r.Size); $b.Save((Join-Path $Bilder "$name.png")); $g.Dispose(); $b.Dispose()
    Write-Host "Bild vom Bildschirm: $name, $($r.Width) x $($r.Height)"
  } catch { Write-Host "Kein Bild vom Bildschirm: $_" }
}
function Eintrag { Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object { $_.PSObject.Properties['DisplayName'] -and $_.DisplayName -like 'ChronOS Kairos*' } | Select-Object -First 1 }
function Laufende { @(Get-Process -Name 'Kairos*' -ErrorAction SilentlyContinue) }
function Beende { # wie ein Klick auf Schließen
  Laufende | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { $_.CloseMainWindow() | Out-Null }
  for ($i = 0; $i -lt 40 -and (Laufende).Count; $i++) { Start-Sleep -Milliseconds 500 }
  $von_selbst = -not (Laufende).Count
  if (-not $von_selbst) { Write-Host 'Schließt nicht von selbst, wird beendet'; Laufende | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2 }
  Start-Sleep 1; return $von_selbst
}
# Startet, prüft über fenster.mjs, macht ein Bild vom ganzen Bildschirm und schließt wieder
function Lauf($exe, $name, $lauf, [string[]]$dazu = @()) {
  $aus = Join-Path $Bilder "$name-$lauf-ausgabe.txt"; $fehl = Join-Path $Bilder "$name-$lauf-fehler.txt"
  $env:ELECTRON_ENABLE_LOGGING = '1'
  $p = Start-Process $exe -ArgumentList (@('--remote-debugging-port=9333') + $dazu) -PassThru -RedirectStandardOutput $aus -RedirectStandardError $fehl
  node (Join-Path $PSScriptRoot 'fenster.mjs') 9333 $Bilder $name $lauf; $gut = $LASTEXITCODE -eq 0
  if (-not $gut) { $script:schlecht++ }
  $f = Laufende | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
  Ok ($null -ne $f) "$name, $($lauf): Windows zeigt ein Fenster, Titel: $($f.MainWindowTitle)"
  Bild "$name-$lauf-bildschirm"
  Laufende | Format-Table Id, ProcessName, @{n = 'MB'; e = { [int]($_.WorkingSet64 / 1MB) } }, MainWindowTitle -AutoSize | Out-String | Write-Host
  if (-not $gut) {
    Write-Host "Gestarteter Prozess beendet: $($p.HasExited) $(if ($p.HasExited) { "mit $($p.ExitCode)" })"
    Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Level = 1, 2; StartTime = (Get-Date).AddMinutes(-5) } -MaxEvents 8 -ErrorAction SilentlyContinue | Format-List TimeCreated, ProviderName, Message | Out-String | Write-Host
  }
  Ok (Beende) "$name, $($lauf): schließt sich ordentlich"
  Write-Host '--- Ausgabe des Programms'; Get-Content $aus, $fehl -ErrorAction SilentlyContinue | Select-Object -First 40 | ForEach-Object { Write-Host "  $_" }
}

Write-Host "Windows: $([Environment]::OSVersion.VersionString), PowerShell $($PSVersionTable.PSVersion)"
$setup = Get-ChildItem $Pakete -Filter 'Kairos-Setup-*.exe' | Select-Object -First 1
$tragbar = Get-ChildItem $Pakete -Filter 'Kairos-*-portable.exe' | Select-Object -First 1
$offen = Join-Path $Pakete 'win-unpacked/Kairos.exe'
Ok ($null -ne $setup) 'Installer ist gebaut'; Ok ($null -ne $tragbar) 'tragbare Fassung ist gebaut'
foreach ($d in @($setup, $tragbar) | Where-Object { $_ }) { Write-Host ('{0}  {1:N1} MB  Fassung {2}  Unterschrift {3}  SHA-256 {4}' -f $d.Name, ($d.Length / 1MB), $d.VersionInfo.FileVersion, (Get-AuthenticodeSignature $d.FullName).Status, (Get-FileHash $d.FullName -Algorithm SHA256).Hash.ToLower()) }

if (Test-Path $offen) { Teil 'Aus dem Bauordner' { Lauf (Resolve-Path $offen).Path 'bauordner' 'nur' @("--user-data-dir=$(Join-Path $ablage 'kairos-probe')") } }

$script:exe = $null
if ($setup) {
  Teil 'Installieren' {
    $p = Start-Process $setup.FullName -ArgumentList '/S' -PassThru
    if (-not $p.WaitForExit(180000)) { throw 'Der Installer wird nicht fertig' }
    Ok ($p.ExitCode -eq 0) "Installer endet mit $($p.ExitCode)"
    $e = Eintrag; Ok ($null -ne $e) 'steht in der Liste der Programme'
    $e | Format-List DisplayName, DisplayVersion, Publisher, DisplayIcon, UninstallString, EstimatedSize | Out-String | Write-Host
    $script:exe = Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter 'Kairos.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
    Ok ($null -ne $script:exe) "Programm liegt in $($script:exe.FullName)"
    $kurz = @(@("$env:APPDATA\Microsoft\Windows\Start Menu\Programs", [Environment]::GetFolderPath('Desktop')) | ForEach-Object { Get-ChildItem $_ -Recurse -Filter '*Kairos*.lnk' -ErrorAction SilentlyContinue })
    Ok ($kurz.Count -ge 2) "Verknüpfungen: $($kurz.FullName -join ', ')"
  }
}
if ($script:exe) {
  foreach ($l in 'erster', 'zweiter') { Teil "Installiert, $l Lauf" { Lauf $script:exe.FullName 'installiert' $l } }
  Teil 'Installiert, alle Prüfungen der Hülle' {
    $env:BILD = Join-Path $Bilder 'huelle-installiert'
    node (Join-Path $PSScriptRoot '../../programm/tests/huelle.js') --programm $script:exe.FullName
    Ok ($LASTEXITCODE -eq 0) 'huelle.js mit dem installierten Programm'
    Remove-Item Env:BILD
  }
  Teil 'Entfernen' {
    $weg = Get-ChildItem $script:exe.DirectoryName -Filter 'Uninstall*.exe' | Select-Object -First 1
    Ok ($null -ne $weg) "Deinstallation: $($weg.Name)"
    if (-not $weg) { return }
    # Das Deinstallationsprogramm kopiert sich weg und kehrt sofort zurück, darum warten, bis der Ordner leer ist
    Start-Process $weg.FullName -ArgumentList '/currentuser', '/S'
    for ($i = 0; $i -lt 90 -and ((Test-Path $script:exe.FullName) -or (Eintrag)); $i++) { Start-Sleep 1 }
    Ok (-not (Test-Path $script:exe.FullName)) 'Programm ist weg'; Ok ($null -eq (Eintrag)) 'nicht mehr in der Liste der Programme'
    Ok (Test-Path "$env:APPDATA\ChronOS Kairos\Local Storage\leveldb") 'der Plan bleibt liegen'
  }
}
if ($tragbar) {
  Teil 'Tragbare Fassung' {
    $ordner = Join-Path $ablage 'stick'; New-Item -ItemType Directory -Force "$ordner\Kairos-Daten" | Out-Null; Copy-Item $tragbar.FullName $ordner
    Lauf (Join-Path $ordner $tragbar.Name) 'tragbar' 'nur'
    Ok (Test-Path "$ordner\Kairos-Daten\Local Storage\leveldb") 'Daten liegen neben dem Programm'
  }
}
Write-Host "Bilder: $((Get-ChildItem $Bilder -Filter '*.png').Name -join ', ')"
if ($script:schlecht) { Write-Host "::error::Windows: $script:schlecht Punkte schlecht"; exit 1 }
Write-Host 'Windows: alles gut'; exit 0
