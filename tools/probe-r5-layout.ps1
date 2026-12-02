$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$reference = Join-Path $root 'PC\Windows\native\reference\SAMP-API'
if (!(Test-Path "$reference\include\sampapi\0.3.7-R5-1\CNetGame.h")) { throw 'Referencia SAMP-API R5 nao encontrada.' }
$vcvars = Get-ChildItem 'C:\Program Files (x86)\Microsoft Visual Studio','C:\Program Files\Microsoft Visual Studio' -Filter vcvarsall.bat -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (!$vcvars) { throw 'MSVC x86 nao encontrado.' }
$environment = & cmd /d /c "call `"$vcvars`" x86 >nul && set"
foreach ($line in $environment) { if ($line -match '^([^=]+)=(.*)$') { [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process') } }
$output = Join-Path $root 'downloads\r5-abi-probe'
New-Item -ItemType Directory -Force $output | Out-Null
& cl.exe /nologo /std:c++17 /EHsc /MT "/I$reference\include" "/Fo$output\probe.obj" "/Fe$output\probe.exe" (Join-Path $PSScriptRoot 'r5-layout-probe.cpp')
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o verificador de ABI R5.' }
& "$output\probe.exe" | Set-Content "$output\layout.json" -Encoding ASCII
if ($LASTEXITCODE -ne 0) { throw 'Falha ao executar o verificador de ABI R5.' }
Get-Content "$output\layout.json"
