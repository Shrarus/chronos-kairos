# Starts the program on a real Windows: first from the build folder, then installed (twice, closed in between), then uninstalled, and last the portable version.
#   windows.ps1 <folder with the packages> <folder for pictures>
# Every part runs even if one before it fails. What is missing is counted at the end.
param([string]$Pakete, [string]$Bilder)
$ErrorActionPreference = 'Stop'
$script:schlecht = 0
New-Item -ItemType Directory -Force $Bilder | Out-Null
$Bilder = (Resolve-Path $Bilder).Path
$ablage = if ($env:RUNNER_TEMP) { $env:RUNNER_TEMP } else { $env:TEMP }

function Ok($wahr, $text) { if ($wahr) { Write-Host "ok    $text" } else { Write-Host "::error::$text"; $script:schlecht++ } }
function Teil($name, [scriptblock]$tu) {
  Write-Host "::group::$name"
  try { & $tu } catch { Ok $false "$name aborted: $_"; Write-Host $_.ScriptStackTrace }
  Write-Host '::endgroup::'
}
function Bild($name) {
  try {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $r = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $r.Width, $r.Height
    $g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($r.Location, [System.Drawing.Point]::Empty, $r.Size); $b.Save((Join-Path $Bilder "$name.png")); $g.Dispose(); $b.Dispose()
    Write-Host "Picture of the screen: $name, $($r.Width) x $($r.Height)"
  } catch { Write-Host "No picture of the screen: $_" }
}
function Eintrag { Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object { $_.PSObject.Properties['DisplayName'] -and $_.DisplayName -like 'ChronOS Kairos*' } | Select-Object -First 1 }
function Laufende { @(Get-Process -Name 'Kairos*' -ErrorAction SilentlyContinue) }
function Beende { # like a click on Close
  Laufende | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { $_.CloseMainWindow() | Out-Null }
  for ($i = 0; $i -lt 40 -and (Laufende).Count; $i++) { Start-Sleep -Milliseconds 500 }
  $von_selbst = -not (Laufende).Count
  if (-not $von_selbst) { Write-Host 'Does not close by itself, so it is stopped'; Laufende | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 2 }
  Start-Sleep 1; return $von_selbst
}
# Starts it, checks it through window.mjs, takes a picture of the whole screen and closes it again
function Lauf($exe, $name, $lauf, [string[]]$dazu = @()) {
  $aus = Join-Path $Bilder "$name-$lauf-output.txt"; $fehl = Join-Path $Bilder "$name-$lauf-errors.txt"
  $env:ELECTRON_ENABLE_LOGGING = '1'
  $p = Start-Process $exe -ArgumentList (@('--remote-debugging-port=9333') + $dazu) -PassThru -RedirectStandardOutput $aus -RedirectStandardError $fehl
  node (Join-Path $PSScriptRoot 'window.mjs') 9333 $Bilder $name $lauf; $gut = $LASTEXITCODE -eq 0
  if (-not $gut) { $script:schlecht++ }
  $f = Laufende | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
  Ok ($null -ne $f) "$name, $($lauf): Windows shows a window, title: $($f.MainWindowTitle)"
  Bild "$name-$lauf-screen"
  Laufende | Format-Table Id, ProcessName, @{n = 'MB'; e = { [int]($_.WorkingSet64 / 1MB) } }, MainWindowTitle -AutoSize | Out-String | Write-Host
  if (-not $gut) {
    Write-Host "Started process has ended: $($p.HasExited) $(if ($p.HasExited) { "with $($p.ExitCode)" })"
    Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Level = 1, 2; StartTime = (Get-Date).AddMinutes(-5) } -MaxEvents 8 -ErrorAction SilentlyContinue | Format-List TimeCreated, ProviderName, Message | Out-String | Write-Host
  }
  Ok (Beende) "$name, $($lauf): closes properly"
  Write-Host '--- Output of the program'; Get-Content $aus, $fehl -ErrorAction SilentlyContinue | Select-Object -First 40 | ForEach-Object { Write-Host "  $_" }
}

Write-Host "Windows: $([Environment]::OSVersion.VersionString), PowerShell $($PSVersionTable.PSVersion)"
$setup = Get-ChildItem $Pakete -Filter 'Kairos-Setup-*.exe' | Select-Object -First 1
$tragbar = Get-ChildItem $Pakete -Filter 'Kairos-*-portable.exe' | Select-Object -First 1
$offen = Join-Path $Pakete 'win-unpacked/Kairos.exe'
Ok ($null -ne $setup) 'the installer is built'; Ok ($null -ne $tragbar) 'the portable version is built'
foreach ($d in @($setup, $tragbar) | Where-Object { $_ }) { Write-Host ('{0}  {1:N1} MB  version {2}  signature {3}  SHA-256 {4}' -f $d.Name, ($d.Length / 1MB), $d.VersionInfo.FileVersion, (Get-AuthenticodeSignature $d.FullName).Status, (Get-FileHash $d.FullName -Algorithm SHA256).Hash.ToLower()) }

if (Test-Path $offen) { Teil 'From the build folder' { Lauf (Resolve-Path $offen).Path 'build-folder' 'only' @("--user-data-dir=$(Join-Path $ablage 'kairos-probe')") } }

$script:exe = $null
if ($setup) {
  Teil 'Install' {
    $p = Start-Process $setup.FullName -ArgumentList '/S' -PassThru
    if (-not $p.WaitForExit(180000)) { throw 'The installer does not finish' }
    Ok ($p.ExitCode -eq 0) "The installer ends with $($p.ExitCode)"
    $e = Eintrag; Ok ($null -ne $e) 'is in the list of programs'
    $e | Format-List DisplayName, DisplayVersion, Publisher, DisplayIcon, UninstallString, EstimatedSize | Out-String | Write-Host
    $script:exe = Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter 'Kairos.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
    Ok ($null -ne $script:exe) "The program is in $($script:exe.FullName)"
    $kurz = @(@("$env:APPDATA\Microsoft\Windows\Start Menu\Programs", [Environment]::GetFolderPath('Desktop')) | ForEach-Object { Get-ChildItem $_ -Recurse -Filter '*Kairos*.lnk' -ErrorAction SilentlyContinue })
    Ok ($kurz.Count -ge 2) "Shortcuts: $($kurz.FullName -join ', ')"
  }
}
if ($script:exe) {
  foreach ($l in 'first', 'second') { Teil "Installed, $l run" { Lauf $script:exe.FullName 'installed' $l } }
  Teil 'Installed, all checks of the shell' {
    $env:BILD = Join-Path $Bilder 'shell-installed'
    node (Join-Path $PSScriptRoot '../../desktop/tests/shell.js') --program $script:exe.FullName
    Ok ($LASTEXITCODE -eq 0) 'shell.js with the installed program'
    Remove-Item Env:BILD
  }
  Teil 'Uninstall' {
    $weg = Get-ChildItem $script:exe.DirectoryName -Filter 'Uninstall*.exe' | Select-Object -First 1
    Ok ($null -ne $weg) "Uninstaller: $($weg.Name)"
    if (-not $weg) { return }
    # The uninstaller copies itself elsewhere and returns at once, so wait until the folder is empty
    Start-Process $weg.FullName -ArgumentList '/currentuser', '/S'
    for ($i = 0; $i -lt 90 -and ((Test-Path $script:exe.FullName) -or (Eintrag)); $i++) { Start-Sleep 1 }
    Ok (-not (Test-Path $script:exe.FullName)) 'the program is gone'; Ok ($null -eq (Eintrag)) 'no longer in the list of programs'
    Ok (Test-Path "$env:APPDATA\ChronOS Kairos\Local Storage\leveldb") 'the plan stays'
  }
}
if ($tragbar) {
  # Kairos-Daten is the folder of the older German version. It still counts, so that a plan on a stick stays there.
  foreach ($d in 'Kairos-Data', 'Kairos-Daten') {
    Teil "Portable version with $d" {
      $ordner = Join-Path $ablage "stick-$d"; New-Item -ItemType Directory -Force "$ordner\$d" | Out-Null; Copy-Item $tragbar.FullName $ordner
      Lauf (Join-Path $ordner $tragbar.Name) "portable-$d" 'only'
      Ok (Test-Path "$ordner\$d\Local Storage\leveldb") "the data is next to the program in $d"
    }
  }
}
Write-Host "Pictures: $((Get-ChildItem $Bilder -Filter '*.png').Name -join ', ')"
if ($script:schlecht) { Write-Host "::error::Windows: $script:schlecht checks bad"; exit 1 }
Write-Host 'Windows: all good'; exit 0
