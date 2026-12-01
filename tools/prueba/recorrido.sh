#!/usr/bin/env bash
# El recorrido de Rolar en un Android de verdad (decisión 0029): la app compilada con la Supabase de mentira
# (apps/mobile/dobles, ROLAR_DOBLES=1) se abre en varios días, se toca como lo harías tú y se fotografía cada pantalla.
# Falla si un texto que debe salir no sale o si la app se cierra. Lo corre .github/workflows/recorrido.yml.
# Necesita un emulador con root (imagen google_apis) para cambiar la fecha. Uso: tools/prueba/recorrido.sh rolar.apk
set -euo pipefail

APK=${1:?Falta el APK}
PKG=com.gerardobr01.rolar
AQUI=$(cd "$(dirname "$0")" && pwd)
OUT=${OUT:-capturas}
mkdir -p "$OUT"
n=0

foto() { n=$((n + 1)); adb exec-out screencap -p > "$OUT/$(printf '%02d' $n)-$1.png"; }
leer() { adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true; adb pull /sdcard/ui.xml ui.xml > /dev/null; }
viva() { adb shell pidof $PKG > /dev/null || { echo "::error::La app se cerró ($1)."; foto "cerrada"; exit 1; }; }
# Espera hasta 20 s a que aparezca un texto; si no, falla con foto.
hay() {
  for _ in $(seq 1 10); do leer; python3 "$AQUI/ui.py" hay "$1" ui.xml && return 0; sleep 2; done
  echo "::error::No apareció «$1»."; foto "falta"; exit 1
}
toca() {
  hay "$1"
  read -r x y < <(python3 "$AQUI/ui.py" donde "$1" ui.xml)
  adb shell input tap "$x" "$y"
  sleep 2
  viva "después de tocar «$1»"
}
atras() { adb shell input keyevent 4; sleep 2; }
# La fecha del teléfono (YYYY-MM-DD) a las 10 de la mañana; la app se abre de cero para que lo tome.
dia() {
  local y=${1:0:4} m=${1:5:2} d=${1:8:2}
  adb shell date "${m}${d}1000${y}.00" > /dev/null
  abrir
}
abrir() {
  adb shell am force-stop $PKG
  adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1
  sleep 10
  viva "al abrir"
}

adb root > /dev/null; adb wait-for-device
adb shell settings put global auto_time 0
adb install -r "$APK" > /dev/null
adb logcat -c

# ── Los días: jiu jitsu (martes y jueves), gym (lunes, miércoles, viernes) y descanso, cada uno con su lugar ──
dia 2026-12-01; hay "Jiu jitsu"; hay "Anotar jiu jitsu"; foto hoy-martes-jiu-jitsu
dia 2026-12-03; hay "Jiu jitsu"; foto hoy-jueves-jiu-jitsu
dia 2026-12-08; hay "Jiu jitsu"; foto hoy-martes-otro-lugar
dia 2026-12-04; hay "Ver la hoja"; foto hoy-viernes-gym
dia 2026-12-07; hay "Ver la hoja"; foto hoy-lunes-gym
dia 2026-12-06; hay "Descanso"; foto hoy-domingo-descanso
dia 2026-12-12; hay "Descanso"; foto hoy-sabado-descanso

# Deslizar cambia el monito por el de la otra opción del día.
dia 2026-12-02; hay "Ver la hoja"; foto hoy-miercoles-gym
adb shell input swipe 900 600 150 600 300; sleep 2; viva "al deslizar"; foto hoy-otra-opcion

# ── Un entreno de principio a fin ──
toca "Ver la hoja"; hay "Salió como en la hoja"; foto la-hoja
toca "Salió como en la hoja"; sleep 3; hay "Hecho."; foto hecho
toca "Listo"; hay "Listo"; foto hoy-listo

# ── Diario y jiu jitsu ──
toca "Diario"; hay "Sesiones"; foto diario
dia 2026-12-01; toca "Anotar jiu jitsu"; hay "Qué fue"; foto anotar-jiu-jitsu; atras

# ── Los tres estilos: Lugares, Atardecer y Emblema ──
toca "Tú"; hay "Estilo"; foto tu
toca "Lugares"; toca "Atardecer"; toca "Hoy"; foto hoy-atardecer
toca "Tú"; toca "Atardecer"; toca "Emblema"; toca "Hoy"; foto hoy-emblema
toca "Tú"; toca "Emblema"; toca "Lugares"; toca "Hoy"; hay "Jiu jitsu"

# ── En oscuro ──
adb shell cmd uimode night yes; abrir; hay "Jiu jitsu"; foto hoy-oscuro
toca "Tú"; foto tu-oscuro
adb shell cmd uimode night no

adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|TypeError)" "$OUT/logcat.txt" | grep -v "Warning" | head -20; then
  echo "::error::Hubo errores de la app en el registro (logcat.txt)."; exit 1
fi
echo "Recorrido completo: $n fotos."
