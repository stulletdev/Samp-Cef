param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'PC\Windows\dist'
$pointer = Join-Path $dist 'current-release.json'
if (!(Test-Path $pointer)) { exit 2 }
try {
    $release = Get-Content $pointer -Raw | ConvertFrom-Json
    if ($release.directory -notmatch '^release-[a-f0-9]{32}$') { throw 'Referencia de cliente invalida.' }
    $folder = Join-Path $dist "builds\$($release.directory)\SampCef-win32-x64"
    $exe = Join-Path $folder 'SampCef.exe'
    if (!(Test-Path "$folder\.release-ready") -or !(Test-Path $exe)) { throw 'O cliente publicado esta incompleto. Compile novamente.' }
    if ($CheckOnly) { Write-Output $exe } else { Start-Process -FilePath $exe -WorkingDirectory $folder }
} catch { Write-Error $_; exit 1 }
