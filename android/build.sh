#!/usr/bin/env bash
# Gera o APK no Linux (GitHub Actions): aapt2 + javac + d8 + zipalign + apksigner
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"
JAR="$SDK/platforms/$(ls "$SDK/platforms" | sort -V | tail -1)/android.jar"
echo "build-tools: $BT"; echo "plataforma: $JAR"
OUT=build
rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/assets"
cp -r ../www "$OUT/assets/www"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml -A "$OUT/assets" --java "$OUT/gen" "$OUT/res.zip" --auto-add-overlay
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR" -classpath "$JAR" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
KS=volante.keystore
if [ -n "${KEYSTORE_B64:-}" ]; then echo "$KEYSTORE_B64" | base64 -d > "$KS"; fi
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass volante123 -keypass volante123 -alias volante \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Volante, O=Sertao, C=BR"
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:volante123 --key-pass pass:volante123 --out ../Volante-Fogo-na-Caatinga.apk "$OUT/aligned.apk"
"$BT/apksigner" verify ../Volante-Fogo-na-Caatinga.apk
ls -l ../Volante-Fogo-na-Caatinga.apk
