param($Pts)
# Asks Windows whether each tab/button is CLICK or DRAG, without clicking. Input: node checks/cdp.mjs checks/hit-points.js > <file>; then -Pts <file>.
Add-Type @'
using System; using System.Runtime.InteropServices;
public class H { public struct P{public int X,Y;}
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p);
[DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);}
'@
[void][H]::SetProcessDPIAware()
$w=(Get-Process Orca | Where-Object {$_.MainWindowHandle -ne 0} | Select-Object -First 1).MainWindowHandle
foreach($l in (Get-Content $Pts -Raw | ConvertFrom-Json) -split "`n"){ $a=$l.Split('|'); $p=New-Object H+P; $p.X=[int]$a[0]; $p.Y=[int]$a[1]; [void][H]::ClientToScreen($w,[ref]$p)
$lp=[IntPtr][int64]((($p.Y -band 0xffff) -shl 16) -bor ($p.X -band 0xffff)); $r=[IntPtr]::Zero
[void][H]::SendMessageTimeout($w,0x84,[IntPtr]::Zero,$lp,2,2000,[ref]$r); "$(if([int]$r -eq 1){'CLICK'}elseif([int]$r -eq 2){'DRAG '}else{[int]$r})  $($a[2])" }
