# Regenerates assets/og-image.png — the 1200x630 link-preview card used by
# LinkedIn, Facebook, WhatsApp, Slack and X (see the og: meta tags in index.html).
#
# Run from the project root:
#   powershell -ExecutionPolicy Bypass -File .\tools\make-og-image.ps1
#
# Edit the DrawString calls below to change the text, then re-run and push.
# After pushing, force LinkedIn to re-scrape via https://www.linkedin.com/post-inspector/

Add-Type -AssemblyName System.Drawing

$W = 1200
$H = 630
$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g   = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

# ---- Background: diagonal gradient (deep navy -> lighter slate) ----
$rect = New-Object System.Drawing.Rectangle(0, 0, $W, $H)
$c1 = [System.Drawing.Color]::FromArgb(255, 8, 15, 30)
$c2 = [System.Drawing.Color]::FromArgb(255, 20, 38, 64)
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 35.0)
$g.FillRectangle($bgBrush, $rect)

# ---- Subtle grid lines (infrastructure feel) ----
$gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(16, 148, 190, 235), 1)
for ($x = 0; $x -lt $W; $x += 48) { $g.DrawLine($gridPen, $x, 0, $x, $H) }
for ($y = 0; $y -lt $H; $y += 48) { $g.DrawLine($gridPen, 0, $y, $W, $y) }

# ---- Accent glow, top-right ----
$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(820, -220, 620, 620)
$glow = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glow.CenterColor = [System.Drawing.Color]::FromArgb(70, 56, 189, 248)
$glow.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 56, 189, 248))
$g.FillPath($glow, $glowPath)

# ---- Left accent bar ----
$barRect = New-Object System.Drawing.Rectangle(0, 0, 10, $H)
$barBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $barRect,
    [System.Drawing.Color]::FromArgb(255, 56, 189, 248),
    [System.Drawing.Color]::FromArgb(255, 3, 105, 161),
    90.0)
$g.FillRectangle($barBrush, $barRect)

# ---- Fonts ----
$fName  = New-Object System.Drawing.Font('Segoe UI', 76, [System.Drawing.FontStyle]::Bold,   [System.Drawing.GraphicsUnit]::Pixel)
$fRole  = New-Object System.Drawing.Font('Segoe UI', 33, [System.Drawing.FontStyle]::Regular,[System.Drawing.GraphicsUnit]::Pixel)
$fSkill = New-Object System.Drawing.Font('Consolas', 24, [System.Drawing.FontStyle]::Regular,[System.Drawing.GraphicsUnit]::Pixel)
$fUrl   = New-Object System.Drawing.Font('Consolas', 25, [System.Drawing.FontStyle]::Bold,   [System.Drawing.GraphicsUnit]::Pixel)
$fTag   = New-Object System.Drawing.Font('Segoe UI', 21, [System.Drawing.FontStyle]::Bold,   [System.Drawing.GraphicsUnit]::Pixel)

$white  = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 240, 246, 252))
$sky    = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 56, 189, 248))
$muted  = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 150, 168, 195))
$dark   = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 8, 18, 32))

# ---- "Available" pill ----
$pillTxt = 'SYSTEMS  /  CLOUD  INFRASTRUCTURE'
$pillSize = $g.MeasureString($pillTxt, $fTag)
$pillW = [int]$pillSize.Width + 44
$pillH = 46
$pillPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$px = 78; $py = 92; $r = 23
$pillPath.AddArc($px, $py, $r*2, $pillH, 90, 180)
$pillPath.AddArc($px + $pillW - $r*2, $py, $r*2, $pillH, 270, 180)
$pillPath.CloseFigure()
$g.FillPath($sky, $pillPath)
$g.DrawString($pillTxt, $fTag, $dark, ($px + 22), ($py + 10))

# ---- Name ----
$g.DrawString('AMALDEV V S', $fName, $white, 72, 168)

# Non-ASCII glyphs built from code points so the script is encoding-proof.
$dot  = [char]0x00B7   # middle dot
$dash = [char]0x2013   # en dash

# ---- Role ----
$g.DrawString("L3 Systems Engineer  $dot  Cloud Administrator", $fRole, $sky, 78, 282)

# ---- Divider ----
$divPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 120, 150, 190), 2)
$g.DrawLine($divPen, 80, 356, 700, 356)

# ---- Skills, two lines ----
$g.DrawString("Linux  $dot  AWS  $dot  Terraform  $dot  Docker  $dot  Ansible", $fSkill, $muted, 78, 386)
$g.DrawString("cPanel  $dot  Plesk  $dot  Cisco Routing  $dot  Python", $fSkill, $muted, 78, 424)

# ---- AWS certification line ----
$g.DrawString("AWS Certified Solutions Architect $dash Associate", $fSkill, $sky, 78, 484)

# ---- URL bottom-left ----
$g.DrawString('amaldevvs.github.io', $fUrl, $white, 78, 540)

# ---- Save ----
$outDir = 'd:\Portfolio\assets'
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }
$out = Join-Path $outDir 'og-image.png'
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose(); $bmp.Dispose()

$fi = Get-Item $out
"Saved: $($fi.FullName)"
"Size:  $([Math]::Round($fi.Length/1KB,1)) KB"
$img = [System.Drawing.Image]::FromFile($out)
"Dims:  $($img.Width) x $($img.Height)"
$img.Dispose()
