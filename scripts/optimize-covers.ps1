param(
  [string]$CoversDir = (Join-Path $PSScriptRoot "..\public\books\covers"),
  [int]$MaxWidth = 360,
  [long]$Quality = 84
)

Add-Type -AssemblyName System.Drawing

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1

if (-not $jpegCodec) {
  Write-Error "JPEG encoder not found."
  exit 1
}

$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
  [System.Drawing.Imaging.Encoder]::Quality,
  $Quality
)

$pngFiles = Get-ChildItem -Path $CoversDir -Filter "*.png" | Sort-Object Name
$beforeBytes = ($pngFiles | Measure-Object -Property Length -Sum).Sum
$converted = 0
$failed = 0
$convertedList = @()

foreach ($file in $pngFiles) {
  $jpgPath = [System.IO.Path]::ChangeExtension($file.FullName, ".jpg")
  $srcImg = $null
  $destBmp = $null
  $gfx = $null

  try {
    $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
    $ms = New-Object System.IO.MemoryStream(, $bytes)
    $srcImg = [System.Drawing.Image]::FromStream($ms)

    $targetW = if ($srcImg.Width -gt $MaxWidth) { $MaxWidth } else { $srcImg.Width }
    $targetH = [int][Math]::Max(1, [Math]::Round($srcImg.Height * ($targetW / [double]$srcImg.Width)))

    $destBmp = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $gfx = [System.Drawing.Graphics]::FromImage($destBmp)
    $gfx.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $gfx.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $gfx.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $gfx.Clear([System.Drawing.Color]::White)
    $gfx.DrawImage($srcImg, 0, 0, $targetW, $targetH)

    $destBmp.Save($jpgPath, $jpegCodec, $encParams)

    $jpgInfo = Get-Item $jpgPath -ErrorAction SilentlyContinue
    if ($jpgInfo -and $jpgInfo.Length -gt 0) {
      $convertedList += $file.FullName
      $converted++
    } else {
      $failed++
      Write-Warning "Failed empty output for $($file.Name)"
    }
  } catch {
    $failed++
    Write-Warning "Error converting $($file.Name): $_"
  } finally {
    if ($gfx) { $gfx.Dispose() }
    if ($destBmp) { $destBmp.Dispose() }
    if ($srcImg) { $srcImg.Dispose() }
    if ($ms) { $ms.Dispose() }
  }
}

if ($failed -eq 0 -and $converted -gt 0) {
  foreach ($pngPath in $convertedList) {
    Remove-Item -Path $pngPath -Force
  }
}

$jpgFiles = Get-ChildItem -Path $CoversDir -Filter "*.jpg"
$afterBytes = ($jpgFiles | Measure-Object -Property Length -Sum).Sum

Write-Output ("PNG count processed: {0}, failed: {1}" -f $converted, $failed)
Write-Output ("Total JPG files now: {0}" -f $jpgFiles.Count)
Write-Output ("Before (PNGs): {0:N2} MB -> After (JPGs): {1:N2} MB" -f ($beforeBytes / 1MB), ($afterBytes / 1MB))

if ($failed -gt 0) {
  exit 1
}
