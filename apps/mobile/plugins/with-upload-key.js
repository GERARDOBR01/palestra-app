// La llave de subida de Google Play (decisión 0019): si la compilación trae las variables PALESTRA_UPLOAD_*, el
// `release` se firma con ella (el AAB que se sube a Play Console). Sin ellas, se queda la firma de depuración de la
// plantilla, como el APK de pruebas de siempre. La llave nunca va en el repo: llega como secreto de GitHub.
// Es un plugin de configuración porque android/ se genera en cada compilación (expo prebuild).
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING = `
        release {
            // Palestra: la llave de subida de Google Play, solo si la compilación la trae (secretos de GitHub).
            if (System.getenv('PALESTRA_UPLOAD_STORE_FILE')) {
                storeFile file(System.getenv('PALESTRA_UPLOAD_STORE_FILE'))
                storePassword System.getenv('PALESTRA_UPLOAD_STORE_PASSWORD')
                keyAlias System.getenv('PALESTRA_UPLOAD_KEY_ALIAS')
                keyPassword System.getenv('PALESTRA_UPLOAD_KEY_PASSWORD')
            }
        }`;

/** Agrega la firma `release` y hace que el build `release` la use cuando hay llave. Falla si la plantilla cambió. */
function withUploadKey(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes('PALESTRA_UPLOAD_STORE_FILE')) return cfg;
    const signing = /signingConfigs\s*\{\s*\n(\s*)debug\s*\{[\s\S]*?\n\1\}/;
    if (!signing.test(gradle)) throw new Error('with-upload-key: no encontré signingConfigs.debug en app/build.gradle');
    gradle = gradle.replace(signing, (block) => block + RELEASE_SIGNING);
    const release = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (!release.test(gradle)) throw new Error('with-upload-key: no encontré la firma del build release en app/build.gradle');
    gradle = gradle.replace(release, "$1signingConfig System.getenv('PALESTRA_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug");
    cfg.modResults.contents = gradle;
    return cfg;
  });
}

module.exports = withUploadKey;
