#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

JAVA_HOME=${JAVA_HOME:-/opt/jdk}
ANDROID_SDK=${ANDROID_SDK:-/opt/android-sdk}
BT="$ANDROID_SDK/build-tools/35.0.0"
PLATFORM="$ANDROID_SDK/platforms/android-35/android.jar"
export JAVA_HOME
export PATH="$JAVA_HOME/bin:$BT:$PATH"
KEYSTORE_PASS=${KEYSTORE_PASS:-securolocal2026}
export KEYSTORE_PASS

# Certificado autofirmado local para el callback OAuth (https://localhost:8443/callback)
if [ ! -f assets/callback.p12 ]; then
  echo "[0/6] Generando certificado local de callback..."
  mkdir -p build/cert assets
  openssl req -x509 -newkey rsa:2048 -nodes -keyout build/cert/key.pem -out build/cert/cert.pem -days 825 \
    -subj "/CN=localhost/O=SecuroLocal" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
    -addext "basicConstraints=critical,CA:FALSE" \
    -addext "keyUsage=critical,digitalSignature,keyEncipherment" \
    -addext "extendedKeyUsage=serverAuth" 2>/dev/null
  openssl pkcs12 -export -in build/cert/cert.pem -inkey build/cert/key.pem -out assets/callback.p12 \
    -name callback -passout pass:localcallback 2>/dev/null
  rm -rf build/cert
fi

# Clave de firma de la app (si no existe, se crea una local)
if [ ! -f keystore/release.p12 ]; then
  echo "[0/6] Generando clave de firma local..."
  mkdir -p keystore
  keytool -genkeypair -alias securolocal -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Securo Local, O=SecuroLocal" -storetype PKCS12 \
    -keystore keystore/release.p12 -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" -noprompt 2>/dev/null
fi

rm -rf build/classes build/gen build/dex build/res.zip build/base.apk build/unaligned.apk build/aligned.apk build/dex.zip
mkdir -p build/classes build/gen build/dex dist

echo "[1/6] Compilando recursos..."
qemu-x86_64-static -L /usr/x86_64-linux-gnu "$BT/aapt2" compile --dir res -o build/res.zip

echo "[2/6] Enlazando APK base y generando R.java..."
qemu-x86_64-static -L /usr/x86_64-linux-gnu "$BT/aapt2" link -I "$PLATFORM" --manifest AndroidManifest.xml -o build/base.apk \
  --java build/gen -A assets --min-sdk-version 26 --target-sdk-version 35 \
  --version-code 31 --version-name 1.5.11 --auto-add-overlay build/res.zip

echo "[3/6] Compilando Java..."
javac -source 11 -target 11 -classpath "$PLATFORM" -d build/classes java/com/securolocal/app/*.java $(find build/gen -name '*.java')

echo "[4/6] Generando classes.dex..."
find build/classes -name '*.class' -print0 | xargs -0 "$BT/d8" --release --lib "$PLATFORM" --output build/dex

echo "[5/6] Empaquetando y alineando..."
python3 - <<'PY'
import zipfile, os
with zipfile.ZipFile('build/base.apk', 'a', zipfile.ZIP_DEFLATED) as z:
    z.write('build/dex/classes.dex', 'classes.dex')
PY
qemu-x86_64-static -L /usr/x86_64-linux-gnu "$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk

echo "[6/6] Firmando..."
apksigner sign --ks keystore/release.p12 --ks-key-alias securolocal \
  --ks-pass env:KEYSTORE_PASS --key-pass env:KEYSTORE_PASS \
  --out dist/SecuroLocal.apk build/aligned.apk
apksigner verify --verbose dist/SecuroLocal.apk | head -12
ls -lh dist/SecuroLocal.apk
