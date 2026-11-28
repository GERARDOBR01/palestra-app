# Lector estático de APK

Lo usamos para analizar Strong y Wispr Flow ([informe](../../docs/research/apps-de-referencia.md), con los límites de la [decisión 0007](../../docs/decisions/0007-analisis-de-apps-de-referencia.md)).

**Qué hace.** Lee dos cosas de un APK, sin ejecutar nada de él:
- el manifiesto binario: permisos, componentes, servicios y metadatos;
- las tablas de cadenas y de tipos de los `.dex`: qué clases y librerías trae.

No decompila métodos. Solo usa la librería estándar de Python.

```bash
python3 -I tools/apk-read/apkread.py ruta/app.apk carpeta-de-salida
```

Deja en la carpeta de salida:
- `manifest.json`: resumen del manifiesto;
- `strings.txt`: todas las cadenas de los `.dex`;
- `classes.txt`: los nombres de clase;
- `packages.txt`: cuántas clases hay por paquete, para ver de un vistazo qué librerías usa.

**Reglas:**
- El APK y la carpeta de salida van **fuera del repo**: la carpeta temporal de la sesión o una carpeta propia.
- `-I` evita que Python cargue módulos de la carpeta actual. El APK es un dato no confiable.
- Para buscar en lo extraído: `grep -i realm carpeta/classes.txt`, `grep -c . carpeta/strings.txt`.

## REA

[REA](https://github.com/morluto/rea) (`rea-agents` en npm) es un servidor MCP y CLI de análisis de apps. Así lo usamos:

```bash
mkdir rea-tools && cd rea-tools && npm init -y
npm install --ignore-scripts rea-agents@6.8.0
npx rea --help
npx rea inspect-apk-signature ruta/app.apk --format json   # firma: confirma que el APK es genuino
```

- **Funcionó sin nada más:** `inspect-apk-signature`.
- **Necesitan JADX:** las herramientas de manifiesto, clases, decompilación y referencias. La variable `REA_JADX_MCP_JAR` debe apuntar a un JAR de `jadx-headless-mcp` 0.7.1.
- En la sesión en la nube no se pudo bajar JADX. En una PC propia, con Java 17 o más, sí.
