param([Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$upstream = Join-Path $root 'PC\Windows\native\upstream'
$stage = Join-Path $root ('downloads\native-source-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force "$stage\PC\Windows\native\upstream","$stage\tools","$stage\GamemodeTest" | Out-Null
try {
    Get-ChildItem $upstream -Force | Where-Object { $_.Name -notin @('.git','target','third_party') } | ForEach-Object { Copy-Item $_.FullName "$stage\PC\Windows\native\upstream" -Recurse }
    Copy-Item "$root\PC\Windows\native\UPSTREAM_COMMIT.txt" "$stage\PC\Windows\native"
    foreach ($file in @('build-native.ps1','prepare-native-toolchain.ps1','download-dependencies.ps1','finalize-runtime.cjs','configure-server.ps1','apply-server-plugin.ps1')) { Copy-Item (Join-Path $PSScriptRoot $file) "$stage\tools" }
    Copy-Item "$root\README.md","$root\THIRD-PARTY.md" $stage
    Copy-Item "$root\GamemodeTest\include" "$stage\GamemodeTest" -Recurse -Force
    Copy-Item "$root\GamemodeTest\filterscripts" "$stage\GamemodeTest" -Recurse -Force
    Compress-Archive -Path "$stage\*" -DestinationPath $Destination -Force
} finally { Remove-Item $stage -Recurse -Force }
