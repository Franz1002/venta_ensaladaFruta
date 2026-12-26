#!/bin/bash
# Genera VentasFrutas.apk. Uso: ANDROID_JAR=/ruta/android.jar ./compilar.sh
# Necesita: JDK, aapt2, zipalign, apksigner, dalvik-exchange (paquetes de Ubuntu).
# android.jar: org.robolectric:android-all:14-robolectric-10818077 en Maven Central, o el del SDK de Android (API 34).
set -euo pipefail
cd "$(dirname "$0")"
rm -rf build && mkdir -p build/clases
aapt2 compile --dir res -o build/res.zip
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets -o build/base.apk build/res.zip
javac -nowarn --release 8 -encoding UTF-8 -cp "$ANDROID_JAR" -d build/clases src/app/ventasfruta/*.java
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/clases
(cd build && zip -qj base.apk classes.dex)
zipalign -f 4 build/base.apk build/alineada.apk
# firma.jks y firma.clave (su contrasena) identifican la app y no estan en Git.
# Con otra firma, el celular no deja actualizar: habria que desinstalar y se pierden los datos.
if [ ! -f firma.jks ] || [ ! -f firma.clave ]; then
  echo "Faltan firma.jks y firma.clave. Copialas del respaldo .zip a esta carpeta." >&2
  exit 1
fi
apksigner sign --ks firma.jks --ks-pass file:firma.clave --out VentasFrutas.apk build/alineada.apk
rm -rf build VentasFrutas.apk.idsig
