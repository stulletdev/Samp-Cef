param([switch]$Force)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$downloads = Join-Path $root 'downloads'
New-Item -ItemType Directory -Force $downloads | Out-Null

function Get-VerifiedFile($Url, $Path, $ExpectedHash) {
    if (!(Test-Path $Path)) {
        Write-Host "Baixando $Url"
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile "$Path.partial"
        Move-Item "$Path.partial" $Path
    }
    $hash = (Get-FileHash $Path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($ExpectedHash -and $hash -ne $ExpectedHash) { throw "SHA256 incorreto: $Path" }
    return $hash
}

$serverUrl = 'https://github.com/openmultiplayer/open.mp/releases/download/v1.6.7.3218/open.mp-win-x86.zip'
$serverZip = Join-Path $downloads 'open.mp-v1.6.7.3218-win-x86.zip'
$hash = Get-VerifiedFile $serverUrl $serverZip 'db44b6cedc78e79fa4c7470ec81186ad9e880ad34529ae78fddfea70ec603223'
$runtime = Join-Path $root 'GamemodeTest\server'
if (!(Test-Path (Join-Path $runtime '.upstream-installed'))) {
    if ((Test-Path $runtime) -and (Get-ChildItem $runtime -Force | Select-Object -First 1)) { throw 'Pasta server existente; nao sera sobrescrita.' }
    Expand-Archive $serverZip -DestinationPath $runtime
    Set-Content (Join-Path $runtime '.upstream-installed') "$serverUrl`nsha256:$hash"
}

$source = Join-Path $root 'PC\Windows\native\upstream'
if (!(Test-Path $source)) {
    & git clone https://github.com/zottce/samp-cef.git $source
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao baixar o codigo CEF.' }
    & git -C $source checkout --detach f14fe4fa7f0d036edf445ba02b4bddd4cccac377
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao selecionar a versao fixada do CEF.' }
    & git -C $source rev-parse HEAD | Set-Content (Join-Path $root 'PC\Windows\native\UPSTREAM_COMMIT.txt')
}
Write-Host 'Servidor e codigo-fonte CEF baixados. Nenhum arquivo do GTA foi alterado.'
