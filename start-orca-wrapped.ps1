# Starts Orca with wrapped tabs. Restarts Orca once if it is running without the debug port,
# then keeps the style applied (re-injects after a window reload) until Orca closes.
$exe  = if ($env:ORCA_EXE) { $env:ORCA_EXE } else { Join-Path $env:LOCALAPPDATA "Programs\orca\Orca.exe" }
if (-not (Test-Path $exe)) { Write-Error "Orca not found at $exe. Set ORCA_EXE to its full path."; exit 1 }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Error "Node.js 22 or later is needed and was not found."; exit 1 }
$here = $PSScriptRoot
$log  = Join-Path $here "last-run.log"
"start $(Get-Date -Format s)" | Out-File $log
function Get-OrcaMain { Get-CimInstance Win32_Process -Filter "Name='Orca.exe'" | Where-Object { $_.ExecutablePath -eq $exe -and $_.CommandLine -notmatch '--type=' -and $_.CommandLine -notmatch 'plugin-host-entry' } }
$main = Get-OrcaMain
if ($main -and -not ($main | Where-Object { $_.CommandLine -match 'remote-debugging-port' })) {
  "restarting Orca without port" | Out-File $log -Append
  foreach ($p in $main) { taskkill /PID $p.ProcessId | Out-Null }
  for ($i=0; $i -lt 20 -and (Get-OrcaMain); $i++) { Start-Sleep -Milliseconds 500 }
  foreach ($p in (Get-OrcaMain)) { taskkill /F /PID $p.ProcessId | Out-Null }
  Start-Sleep -Seconds 2
  $main = $null
}
if (-not $main) { Start-Process $exe -ArgumentList '--remote-debugging-port=9333','--remote-debugging-address=127.0.0.1'; "launched" | Out-File $log -Append }
# Keep it applied while Orca runs.
$missed = 0
while ($true) {
  Start-Sleep -Seconds 4
  node (Join-Path $here 'inject.mjs') *> $null
  if ($LASTEXITCODE -eq 2) { $missed++ } else { $missed = 0 }
  if ($missed -ge 15) { "Orca gone, stopping $(Get-Date -Format s)" | Out-File $log -Append; break }
}
