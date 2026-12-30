# Puts an "Orca (wrapped tabs)" shortcut on your desktop. Run it once.
param([string]$Folder = [Environment]::GetFolderPath('Desktop'))
$exe = if ($env:ORCA_EXE) { $env:ORCA_EXE } else { Join-Path $env:LOCALAPPDATA "Programs\orca\Orca.exe" }
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $Folder 'Orca (wrapped tabs).lnk'))
$link.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$link.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $PSScriptRoot 'start-orca-wrapped.ps1') + '"'
$link.WindowStyle = 7
$link.IconLocation = "$exe,0"
$link.Save()
"Made: $($link.FullName)"
