# Guarda la imagen del portapapeles como Descargas\togra-<clave>.png (Chrome bloquea las descargas de Gemini).
param([Parameter(Mandatory = $true)][string]$Clave)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
for ($i = 0; $i -lt 20; $i++) {
  $img = [System.Windows.Forms.Clipboard]::GetImage()
  if ($null -ne $img) { break }
  Start-Sleep -Milliseconds 500
}
if ($null -eq $img) { Write-Output "sin imagen en el portapapeles"; exit 1 }
$dst = Join-Path $env:USERPROFILE "Downloads\togra-$Clave.png"
$img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
[System.Windows.Forms.Clipboard]::Clear()
Write-Output "$Clave $($img.Width)x$($img.Height)"
