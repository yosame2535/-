param(
  [Parameter(Mandatory=$true)][string]$ImgPath,
  [string]$LangTag = "zh-Hant-TW"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Runtime.WindowsRuntime

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq "AsTask" -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -like "IAsyncOperation*"
})[0]

function Await-WinRt($WinRtTask, $ResultType) {
  $netTask = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime] | Out-Null
[Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrResult, Windows.Media.Ocr, ContentType=WindowsRuntime] | Out-Null

# Upscale small screenshots 2x for sharper OCR on small digits and rank letters
$srcBmp = [System.Drawing.Bitmap]::FromFile($ImgPath)
$scale = if ($srcBmp.Width -lt 1400) { 2 } else { 1 }
$dstW = [Math]::Min(4000, $srcBmp.Width * $scale)
$dstH = [Math]::Min(4000, $srcBmp.Height * $scale)

$ms = New-Object System.IO.MemoryStream
if ($scale -gt 1) {
  $scaled = New-Object System.Drawing.Bitmap $dstW, $dstH
  $g = [System.Drawing.Graphics]::FromImage($scaled)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($srcBmp, 0, 0, $dstW, $dstH)
  $g.Dispose()
  $scaled.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $scaled.Dispose()
} else {
  $srcBmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
}
$srcBmp.Dispose()

$ms.Position = 0
$ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms)

$dec = Await-WinRt ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
$sb = Await-WinRt ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])

$lang = [Windows.Globalization.Language]::new($LangTag)
$eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
if (-not $eng) {
  $eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
}

$res = Await-WinRt ($eng.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult])
$lines = @()
foreach ($ln in $res.Lines) {
  # Reconstruct line with spaces preserved nicely
  $lines += $ln.Text
}

$ras.Dispose()
$ms.Dispose()

$payload = @{ lines = $lines; text = $res.Text }
Write-Output ($payload | ConvertTo-Json -Compress)
