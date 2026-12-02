$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$server = Join-Path $root 'GamemodeTest\server\Server'
$pending = Join-Path $server 'pending-plugins\sampcef.dll'
if (Test-Path $pending) {
    try {
        Copy-Item $pending (Join-Path $server 'plugins\sampcef.dll') -Force
        Write-Host 'Plugin CEF atualizado. A nova versao sera usada na proxima inicializacao do servidor.'
    } catch [System.IO.IOException] {
        Write-Warning 'Servidor em uso: a DLL nova ficou em pending-plugins. Feche o servidor e execute Iniciar-Servidor.bat para aplicar. Nenhum processo sera encerrado automaticamente.'
    }
}
