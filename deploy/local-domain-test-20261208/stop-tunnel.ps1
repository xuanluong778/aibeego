$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$stateDir = Join-Path $taskRoot 'tmp/local-domain-test-20261208'
New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
Set-Content -LiteralPath (Join-Path $stateDir 'tunnel.stop') -Value 'stop' -Encoding ascii
Write-Output 'Requested tunnel shutdown. The helper will close its SSH connection within a few seconds.'
