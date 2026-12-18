# Gera o APK do jogo sem Gradle: aapt2 + javac + d8 + zipalign + apksigner
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt = "$sdk\build-tools\36.1.0"
$jar = (Get-ChildItem "$sdk\platforms" | Sort-Object Name -Descending | Select-Object -First 1).FullName + "\android.jar"
$jdk = "C:\Program Files\Android\Android Studio\jbr\bin"
$env:JAVA_HOME = Split-Path $jdk
$env:PATH = "$jdk;$env:PATH"
$out = "$here\build"
Remove-Item -Recurse -Force $out -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force "$out\res", "$out\gen", "$out\classes", "$out\dex", "$out\assets\www" | Out-Null

# ícone: chapéu de couro meia-lua com estrela, sobre fundo de pôr do sol
Add-Type -AssemblyName System.Drawing
foreach ($d in @(@{n='mdpi';s=48}, @{n='hdpi';s=72}, @{n='xhdpi';s=96}, @{n='xxhdpi';s=144}, @{n='xxxhdpi';s=192})) {
  $s = $d.s; $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.SmoothingMode = 'AntiAlias'
  $rect = New-Object System.Drawing.Rectangle 0, 0, $s, $s
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, ([System.Drawing.Color]::FromArgb(255,232,120,50)), ([System.Drawing.Color]::FromArgb(255,90,30,20)), 90
  $g.FillEllipse($bg, 0, 0, $s - 1, $s - 1)
  $leather = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255,107,68,38))
  $dark = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255,60,36,18))
  $g.FillPie($leather, [int]($s*0.12), [int]($s*0.2), [int]($s*0.76), [int]($s*0.76), 180, 180)
  $g.FillRectangle($dark, [int]($s*0.1), [int]($s*0.56), [int]($s*0.8), [int]($s*0.07))
  $gold = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255,240,194,74))
  $pts = @(); $cx = $s*0.5; $cy = $s*0.4
  for ($i = 0; $i -lt 12; $i++) { $a = $i/12*2*[Math]::PI - [Math]::PI/2; $r = if ($i % 2) { $s*0.07 } else { $s*0.14 }; $pts += New-Object System.Drawing.PointF ([single]($cx + [Math]::Cos($a)*$r)), ([single]($cy + [Math]::Sin($a)*$r)) }
  $g.FillPolygon($gold, [System.Drawing.PointF[]]$pts)
  $g.FillRectangle($gold, [int]($s*0.25), [int]($s*0.72), [int]($s*0.5), [int]($s*0.05))
  New-Item -ItemType Directory -Force "$here\res\mipmap-$($d.n)" | Out-Null
  $bmp.Save("$here\res\mipmap-$($d.n)\ic_launcher.png", [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

Write-Host "1/6 recursos"
& "$bt\aapt2.exe" compile --dir "$here\res" -o "$out\res.zip"; if ($LASTEXITCODE) { throw 'aapt2 compile' }
Copy-Item -Recurse "$here\..\www\*" "$out\assets\www\"
Write-Host "2/6 link"
& "$bt\aapt2.exe" link -o "$out\base.apk" -I $jar --manifest "$here\AndroidManifest.xml" --java "$out\gen" "$out\res.zip" --auto-add-overlay; if ($LASTEXITCODE) { throw 'aapt2 link' }
Write-Host "3/6 javac"
$srcs = @(Get-ChildItem -Recurse "$here\src", "$out\gen" -Filter *.java | ForEach-Object { $_.FullName })
& "$jdk\javac.exe" -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $jar -classpath $jar -d "$out\classes" @srcs; if ($LASTEXITCODE) { throw 'javac' }
Write-Host "4/6 d8"
$classes = @(Get-ChildItem -Recurse "$out\classes" -Filter *.class | ForEach-Object { $_.FullName })
& "$bt\d8.bat" --release --min-api 24 --lib $jar --output "$out\dex" @classes; if ($LASTEXITCODE) { throw 'd8' }
Push-Location "$out\dex"; & "$bt\aapt.exe" add "$out\base.apk" classes.dex | Out-Null; Pop-Location
# assets com barras normais (o aapt2 no Windows grava barras invertidas)
& "$jdk\jar.exe" --update --no-manifest --file "$out\base.apk" -C "$out" assets; if ($LASTEXITCODE) { throw 'jar assets' }
Write-Host "5/6 zipalign"
& "$bt\zipalign.exe" -f -p 4 "$out\base.apk" "$out\aligned.apk"; if ($LASTEXITCODE) { throw 'zipalign' }
Write-Host "6/6 assinatura"
$ks = "$here\volante.keystore"
if (!(Test-Path $ks)) { & "$jdk\keytool.exe" -genkeypair -keystore $ks -storepass volante123 -keypass volante123 -alias volante -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Volante, O=Sertao, C=BR" | Out-Null }
& "$bt\apksigner.bat" sign --ks $ks --ks-pass pass:volante123 --key-pass pass:volante123 --out "$here\..\Volante-Fogo-na-Caatinga.apk" "$out\aligned.apk"; if ($LASTEXITCODE) { throw 'apksigner' }
& "$bt\apksigner.bat" verify "$here\..\Volante-Fogo-na-Caatinga.apk"; if ($LASTEXITCODE) { throw 'verify' }
Write-Host "APK pronto:" (Get-Item "$here\..\Volante-Fogo-na-Caatinga.apk").Length "bytes"
