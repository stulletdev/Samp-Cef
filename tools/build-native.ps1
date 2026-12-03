param([switch]$Test, [string]$R5DllPath)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$upstream = Join-Path $root 'PC\Windows\native\upstream'
$env:RUSTUP_HOME = Join-Path $root 'tools\toolchains\rustup'
$env:CARGO_HOME = Join-Path $root 'tools\toolchains\cargo'
$env:PATH = "$env:CARGO_HOME\bin;$env:PATH"
$env:CEF_PATH = Join-Path $upstream 'third_party\cef'
if (!(Get-Command cargo -ErrorAction SilentlyContinue)) { throw 'Execute tools/prepare-native-toolchain.ps1 antes de compilar.' }
if (!(Test-Path "$env:CEF_PATH\Release\libcef.lib")) { throw 'Baixe o CEF com node scripts/download-cef.mjs --output third_party/cef dentro de native/upstream.' }
$vswhere = 'C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe'
$vs = if (Test-Path $vswhere) { & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath }
$vcvars = if ($vs) { Join-Path $vs 'VC\Auxiliary\Build\vcvarsall.bat' }
if (!$vcvars -or !(Test-Path $vcvars)) {
    $vcvars = Get-ChildItem 'C:\Program Files (x86)\Microsoft Visual Studio','C:\Program Files\Microsoft Visual Studio' -Filter vcvarsall.bat -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
}
if (!$vcvars) { throw 'Instale Visual Studio Build Tools com C++ x86 e Windows SDK.' }
$dx = Join-Path $root 'tools\toolchains\d3dx\build\native\release\lib\x86'
if (!(Test-Path "$dx\d3dx9.lib")) { throw 'Execute tools/prepare-native-toolchain.ps1 para obter a biblioteca D3DX.' }
# Importa apenas neste processo o ambiente MSVC; nenhuma configuracao global e alterada.
$environment = & cmd /d /c "call `"$vcvars`" x86 >nul && set"
if ($LASTEXITCODE -ne 0) { throw 'Falha ao carregar o ambiente MSVC.' }
foreach ($line in $environment) { if ($line -match '^([^=]+)=(.*)$') { [Environment]::SetEnvironmentVariable($matches[1], $matches[2], 'Process') } }
$env:LIB = "$dx;$env:LIB"
Push-Location $upstream
try {
    & cargo build --release --target i686-pc-windows-msvc -p cef-client -p cef-renderer -p cef-loader -p cef-server
    if ($LASTEXITCODE -ne 0) { throw 'Compilacao nativa falhou.' }
    if ($Test) {
        $env:PATH = "$env:CEF_PATH\Release;$env:PATH"
        & cargo test --release --target i686-pc-windows-msvc -p client-api --lib -- --test-threads=1
        if ($LASTEXITCODE -ne 0) { throw 'Testes de ABI/identificacao do adaptador R5 falharam.' }
        if ($R5DllPath) {
            $env:SAMPCEF_R5_DLL = $R5DllPath
            & cargo test --release --target i686-pc-windows-msvc -p client-api recognizes_known_r5_file -- --ignored --test-threads=1
            if ($LASTEXITCODE -ne 0) { throw 'A DLL R5 informada nao corresponde ao perfil reconhecido.' }
        }
        & cargo test --release --target i686-pc-windows-msvc -p cef-client -- --test-threads=1
        if ($LASTEXITCODE -ne 0) { throw 'Testes do cliente (sessao, entrada, pausa/AFK e desenho) falharam.' }
    }
    $packageId = 'runtime-' + [Guid]::NewGuid().ToString('N')
    $packageOutput = Join-Path $root "PC\Windows\native\packages\$packageId"
    & node scripts/package-client.mjs --cef $env:CEF_PATH --output $packageOutput
    if ($LASTEXITCODE -ne 0) { throw 'Empacotamento nativo falhou.' }
    # D3DX e VC runtime sao dependencias nativas, nao arquivos web da cidade.
    $d3dxDll = Get-ChildItem (Join-Path $root 'tools\toolchains\d3dx') -Filter 'D3DX9_43.dll' -Recurse | Where-Object { $_.FullName -match '\\x86\\' } | Select-Object -First 1
    if (!$d3dxDll) { throw 'Runtime D3DX9 x86 nao encontrado.' }
    Copy-Item $d3dxDll.FullName (Join-Path $packageOutput 'cef\D3DX9_43.dll')
    & node (Join-Path $root 'tools\finalize-runtime.cjs') $packageOutput
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao finalizar manifesto.' }
    if ($Test) {
        $previousSmokeRuntime = $env:SAMPCEF_SMOKE_RUNTIME
        try {
            $env:SAMPCEF_SMOKE_RUNTIME = $packageOutput
            & node (Join-Path $root 'tools\smoke-native-cef.cjs')
            if ($LASTEXITCODE -ne 0) { throw 'Smoke real do CEF falhou; o runtime anterior continua publicado.' }
        } finally { $env:SAMPCEF_SMOKE_RUNTIME = $previousSmokeRuntime }
    }
    & node (Join-Path $root 'tools\finalize-runtime.cjs') $packageOutput --publish
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao publicar runtime validado.' }
    $runtime = Join-Path $root 'GamemodeTest\server\Server'
    New-Item -ItemType Directory -Force "$runtime\plugins","$runtime\pending-plugins" | Out-Null
    Copy-Item 'target\i686-pc-windows-msvc\release\cef_server.dll' "$runtime\pending-plugins\sampcef.dll"
} finally { Pop-Location }
& (Join-Path $PSScriptRoot 'apply-server-plugin.ps1')
& (Join-Path $PSScriptRoot 'configure-server.ps1')
if (!$?) { throw 'Falha ao configurar o servidor.' }
Write-Host 'Cliente CEF x86 e plugin compilados. Pacote completo publicado sem alterar runtimes em uso.'
