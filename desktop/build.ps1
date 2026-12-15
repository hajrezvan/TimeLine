$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if(!(Test-Path sdk/lib/net462/Microsoft.Web.WebView2.Core.dll)){
 curl.exe -fsS https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -o sdk.zip
 Expand-Archive sdk.zip sdk
}
Add-Type -AssemblyName System.Drawing
$b=[Drawing.Bitmap]::new(128,128)
$g=[Drawing.Graphics]::FromImage($b)
$g.SmoothingMode='AntiAlias'
$g.FillEllipse([Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(16,103,95)),0,0,128,128)
$pen=[Drawing.Pen]::new([Drawing.Color]::White,8)
$pen.StartCap='Round'
$pen.EndCap='Round'
$g.DrawLine($pen,31,40,78,40)
$g.DrawLine($pen,45,64,98,64)
$g.DrawLine($pen,31,88,87,88)
$gold=[Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(242,188,110))
$g.FillEllipse($gold,68,30,20,20)
$g.FillEllipse($gold,35,54,20,20)
$g.FillEllipse($gold,77,78,20,20)
$ico=[Drawing.Icon]::FromHandle($b.GetHicon())
$out=[IO.File]::Create("$PSScriptRoot\Hamdore.ico")
$ico.Save($out)
$out.Close()
$opts=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/out:../dist/Hamdore.exe','/win32icon:Hamdore.ico','/r:System.Web.Extensions.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/resource:sdk/runtimes/win-x64/native/WebView2Loader.dll,WebView2Loader.dll')
foreach($n in 'Core','WinForms'){
 $file="Microsoft.Web.WebView2.$n.dll"
 $opts+="/r:sdk/lib/net462/$file"
 $opts+="/resource:sdk/lib/net462/$file,$file"
}
foreach($f in Get-ChildItem ../public -File){$opts+="/resource:$($f.FullName),web.$($f.Name)"}
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @opts Hamdore.cs
if($LASTEXITCODE){throw 'Build failed'}
Set-Location (Split-Path $PSScriptRoot)
