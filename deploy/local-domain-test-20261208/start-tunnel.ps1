$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$stateDir = Join-Path $taskRoot 'tmp/local-domain-test-20261208'
New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
$pidFile = Join-Path $stateDir 'tunnel.pid'
if (Test-Path -LiteralPath $pidFile) {
    $existingPid = [int](Get-Content -LiteralPath $pidFile -Raw)
    $existingProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$existingPid"
    if ($existingProcess -and $existingProcess.CommandLine.Contains('local-domain-test-20261208\tunnel.py')) {
        Write-Output "Tunnel is already running (PID $existingPid)."
        exit 0
    }
}
$stopFile = Join-Path $stateDir 'tunnel.stop'
if (Test-Path -LiteralPath $stopFile) {
    Remove-Item -LiteralPath $stopFile
}
$pythonExe = (Get-Command python.exe).Source
$tunnelScript = Join-Path $PSScriptRoot 'tunnel.py'
$started = Start-Process -FilePath $pythonExe -ArgumentList @('-u', ('"' + $tunnelScript + '"')) -WindowStyle Hidden -RedirectStandardOutput (Join-Path $stateDir 'tunnel.log') -RedirectStandardError (Join-Path $stateDir 'tunnel-error.log') -PassThru
Write-Output "Started local HTTPS tunnel (PID $($started.Id))."
