$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$env:RUSTUP_HOME = Join-Path $root 'tools\toolchains\rustup'
$env:CARGO_HOME = Join-Path $root 'tools\toolchains\cargo'
$env:PATH = "$env:CARGO_HOME\bin;$env:PATH"
$downloads = Join-Path $root 'downloads'
New-Item -ItemType Directory -Force $downloads | Out-Null
if (!(Test-Path "$env:CARGO_HOME\bin\rustup.exe")) {
    $installer = Join-Path $downloads 'rustup-init.exe'
    Invoke-WebRequest -UseBasicParsing 'https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe' -OutFile $installer
    & $installer -y --no-modify-path --default-host x86_64-pc-windows-msvc --default-toolchain stable --profile minimal
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar Rust local.' }
}
& rustup target add i686-pc-windows-msvc
if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar alvo x86.' }
$dx = Join-Path $downloads 'microsoft.dxsdk.d3dx.9.29.952.8.zip'
if (!(Test-Path $dx)) {
    Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.dxsdk.d3dx/9.29.952.8/microsoft.dxsdk.d3dx.9.29.952.8.nupkg' -OutFile $dx
}
if ((Get-FileHash $dx -Algorithm SHA256).Hash.ToLowerInvariant() -ne 'ead0906ae8a26c18a7525da7490127a2110f7c58f18293738283e30e97c6ea4b') { throw 'SHA256 incorreto no pacote Microsoft D3DX.' }
$dxOut = Join-Path $root 'tools\toolchains\d3dx'
if (!(Test-Path $dxOut)) { Expand-Archive $dx $dxOut }
Write-Host 'Toolchain Rust local preparada; PATH global nao foi alterado.'
