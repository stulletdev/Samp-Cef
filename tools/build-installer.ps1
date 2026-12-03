param([string]$Compiler = $env:ISCC_PATH)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (!$Compiler) {
    $Compiler = @("${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (!$Compiler -or !(Test-Path $Compiler)) { throw 'Instale Inno Setup 6 ou informe -Compiler com o caminho de ISCC.exe.' }
& node (Join-Path $PSScriptRoot 'build-launcher.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o launcher.' }
$release = Get-Content (Join-Path $root 'PC\Windows\dist\current-release.json') -Raw | ConvertFrom-Json
$source = Join-Path $root "PC\Windows\dist\builds\$($release.directory)\SampCef-win32-x64"
& $Compiler "/DAppSource=$source" "/DAppVersion=$($release.version)" (Join-Path $PSScriptRoot 'installer.iss')
if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar o instalador.' }
