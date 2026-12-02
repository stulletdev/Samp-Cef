$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$server = Join-Path $root 'GamemodeTest\server\Server'
$source = Join-Path $root 'GamemodeTest\filterscripts\sampcef.pwn'
$enabled = Test-Path (Join-Path $server 'plugins\sampcef.dll')
$buildConfig = if ($enabled) { '#define SAMPCEF_ENABLED' } else { '// CEF desabilitado: compile o modulo nativo para habilitar.' }
Set-Content (Join-Path $root 'GamemodeTest\filterscripts\build_config.inc') $buildConfig -Encoding ASCII
Copy-Item (Join-Path $root 'PC\Windows\native\upstream\server\cef.inc') (Join-Path $root 'GamemodeTest\include\cef.inc')
$compiler = Join-Path $server 'qawno\pawncc.exe'
if (!(Test-Path $compiler)) { throw 'Servidor nao encontrado. Execute tools/download-dependencies.ps1.' }
& $compiler $source "-i$(Join-Path $server 'qawno\include')" "-i$(Join-Path $root 'GamemodeTest\include')" "-o$(Join-Path $server 'filterscripts\sampcef.amx')" '-d2'
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar filterscript Pawn.' }
$configPath = Join-Path $server 'config.json'
if (!(Test-Path "$configPath.upstream")) { Copy-Item $configPath "$configPath.upstream" }
$config = Get-Content $configPath -Raw | ConvertFrom-Json
$config.name = 'Samp Cef | Cidade de testes'
$config.language = 'Portugues'
$config.announce = $false
$config.max_players = 50
$config.network.bind = '127.0.0.1'
$config.network.port = 7777
$config.network.use_lan_mode = $true
$config.pawn.main_scripts = @('gungame 1')
$config.pawn.side_scripts = @('filterscripts/sampcef')
if ($enabled) { $config.pawn.legacy_plugins = @('sampcef') } else { $config.pawn.legacy_plugins = @() }
$config.rcon.enable = $false
if ($config.rcon.password -eq 'changeme1') { $config.rcon.password = [Guid]::NewGuid().ToString('N') }
$config | ConvertTo-Json -Depth 20 | Set-Content $configPath -Encoding UTF8
Write-Host "Configurado: GunGame original + Samp Cef. CEF habilitado: $enabled. Bind local 127.0.0.1."
