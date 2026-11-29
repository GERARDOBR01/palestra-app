// La página de Rolar: una sola página, estática, para GitHub Pages. Mismo arte que la campaña.
// Uso: node sitio.mjs <carpeta-de-salida>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { C, disco } from './disco.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2] || path.join(AQUI, 'sitio'));
const URL_SITIO = 'https://gerardobr01.github.io/rolar/';
const CORREO = 'palestra.dev@gmail.com';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CAPTURAS = path.resolve(AQUI, '../../docs/capturas');
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

for (const f of ['hoy.jpg', 'me-duele.jpg', 'hoja.jpg', 'hecho.jpg']) fs.copyFileSync(path.join(CAPTURAS, f), path.join(OUT, 'img', f));
fs.copyFileSync(path.join(AQUI, 'pantalla.jpg'), path.join(OUT, 'img', 'pantalla.jpg'));
fs.writeFileSync(path.join(OUT, 'favicon.svg'), disco('bjj'));
// Las páginas legales (privacidad, borrar cuenta, cuenta confirmada) salen de web/legal: la app y Supabase enlazan a /legal/.
fs.cpSync(path.resolve(AQUI, '../../web/legal'), path.join(OUT, 'legal'), { recursive: true });

const probar = `mailto:${CORREO}?subject=${encodeURIComponent('Avísame cuando salga Rolar')}&body=${encodeURIComponent('Avísame cuando salga. Entreno: jiu jitsu / MMA / los dos\n')}`;

const tarjetas = [
  ['legs', 'white', 'Mañana ruedas.', 'El día antes de rolar no te pone nada pesado de pierna ni de agarre. Llegas al tapete con piernas y con manos.'],
  ['push', 'white', '¿Te duele el hombro?', 'Un toque en «Me duele» y lo que carga esa zona sale de tu rutina. Entra un ejercicio parecido que no la cargue.'],
  ['bjj', 'blue', 'Para la próxima.', 'Al salir de clase anotas qué te falta mejorar. Antes de la siguiente, te lo recuerda.'],
  ['rest', 'white', 'Dormiste 5 horas.', 'Con tu sueño y tu pulso de Health Connect sabe cómo llegas y ajusta el día. Esos datos no salen de tu teléfono.'],
];

const mas = [
  ['Funciona sin internet', 'En el gym del sótano también: lo que anotas se sube cuando vuelve la señal.'],
  ['Más de 150 ejercicios', 'Con cómo se hacen y qué evitar, incluidos agarre, cuello y cargas para el tapete.'],
  ['Tu racha cuenta semanas', 'Descansar no la rompe. Récords e insignias por hitos de verdad.'],
  ['Tus rutinas o la de tu coach', 'Crea la tuya, pega la de tu entrenador tal cual o toma un programa del libro.'],
  ['Tu próximo torneo', 'Campamento y puesta a punto, con menos volumen las últimas semanas.'],
  ['Sin anuncios', 'Tus datos son tuyos: no se venden, y puedes borrar tu cuenta y todo lo tuyo cuando quieras.'],
];

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rolar · Tu gym, acomodado a tu jiu jitsu</title>
<meta name="description" content="La app de gym para quien entrena jiu jitsu o MMA: qué entrenar hoy según cuándo ruedas, cómo llegas y lo que te duele.">
<meta name="theme-color" content="${C.night}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="Rolar · Tu gym no sabe que peleas. Rolar sí.">
<meta property="og:description" content="La app de gym para jiu jitsu y MMA. Muy pronto en Google Play.">
<meta property="og:image" content="${URL_SITIO}og.png">
<meta property="og:url" content="${URL_SITIO}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:${C.night};color:#fff;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.5}
a{color:inherit}
.envoltura{max-width:1120px;margin:0 auto;padding:0 24px}
.sol{background:linear-gradient(180deg,${C.sun[0]},${C.sun[1]});-webkit-background-clip:text;background-clip:text;color:transparent}
.grano{position:fixed;inset:0;background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.2px);background-size:6px 6px;pointer-events:none;z-index:0}
main,header,footer{position:relative;z-index:1}
.disco svg{display:block;width:100%;height:auto}
header{display:flex;align-items:center;justify-content:space-between;padding:22px 0}
.marca{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:6px;font-size:18px;text-decoration:none}
.marca .disco{width:38px}
.boton{display:inline-block;background:linear-gradient(135deg,${C.sun[0]},${C.sun[1]});color:${C.night};font-weight:800;text-decoration:none;padding:16px 28px;border-radius:999px;font-size:17px;box-shadow:0 12px 40px rgba(255,122,89,.35);transition:transform .15s}
.boton:hover{transform:translateY(-2px)}
.boton.chico{padding:10px 18px;font-size:14px;box-shadow:none}
.cielo{position:absolute;left:0;right:0;top:-200px;height:1100px;z-index:0;background:radial-gradient(60% 55% at 75% 40%,rgba(196,58,168,.45),transparent 70%),radial-gradient(45% 45% at 15% 10%,rgba(59,43,217,.45),transparent 70%);pointer-events:none}
.heroe{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;padding:56px 0 96px;position:relative}
.antetitulo{font-weight:700;font-size:14px;letter-spacing:3px;text-transform:uppercase;color:${C.rim};margin:0 0 18px}
h1{font-size:clamp(46px,7vw,92px);line-height:.98;letter-spacing:-.045em;font-weight:900;margin:0 0 26px}
.entrada{font-size:clamp(18px,2vw,21px);color:rgba(255,255,255,.82);max-width:520px;margin:0 0 34px}
.nota{display:block;margin-top:16px;font-size:14px;color:rgba(255,255,255,.6)}
.arte{position:relative;min-height:520px}
.arte .disco{position:absolute;width:88%;right:-4%;top:0;filter:drop-shadow(0 40px 90px rgba(255,140,80,.35))}
.telefono{position:absolute;left:0;bottom:-30px;width:46%;border-radius:34px;border:8px solid #07060f;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.06)}
.telefono img{display:block;width:100%}
section{padding:88px 0}
h2{font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.04em;font-weight:900;margin:0 0 16px}
.sub{color:rgba(255,255,255,.72);font-size:19px;max-width:640px;margin:0 0 44px}
.tarjetas{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.tarjeta{background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.08);border-radius:28px;padding:26px 22px 28px}
.tarjeta .disco{width:120px;margin:0 0 20px}
.tarjeta h3{font-size:23px;letter-spacing:-.02em;margin:0 0 8px;font-weight:800}
.tarjeta p{margin:0;color:rgba(255,255,255,.72);font-size:16px}
.capturas{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:12px}
.capturas img{width:250px;flex:none;border-radius:24px;scroll-snap-align:start;box-shadow:0 20px 60px rgba(0,0,0,.45)}
.mas{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 36px}
.mas h3{font-size:19px;margin:0 0 6px;font-weight:800}
.mas p{margin:0;color:rgba(255,255,255,.7);font-size:16px}
.probar{background:linear-gradient(165deg,${C.sky[0]} 0%,${C.sky[1]} 58%,${C.sky[2]} 100%);border-radius:40px;padding:64px 56px;display:grid;grid-template-columns:1.2fr .8fr;gap:30px;align-items:center;overflow:hidden}
.probar .disco{width:100%;max-width:340px;justify-self:end}
.probar p{font-size:19px;color:rgba(255,255,255,.92);max-width:520px;margin:0 0 30px}
.probar .boton{background:${C.night};color:#fff;box-shadow:0 12px 40px rgba(20,16,43,.4)}
.nombre{display:grid;grid-template-columns:.6fr 1.4fr;gap:40px;align-items:center}
.nombre .disco{max-width:260px}
.nombre p{font-size:19px;color:rgba(255,255,255,.78);margin:0;max-width:620px}
footer{border-top:1px solid rgba(255,255,255,.08);padding:36px 0 56px;color:rgba(255,255,255,.55);font-size:14px}
footer .fila{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between}
footer a{text-decoration:none;color:rgba(255,255,255,.75)}
@media (max-width:900px){
  .heroe{grid-template-columns:1fr;padding:24px 0 64px}
  .arte{min-height:0;height:430px;order:-1}
  .arte .disco{width:76%;right:0}
  .telefono{width:44%;bottom:0}
  .tarjetas{grid-template-columns:1fr 1fr}
  .mas{grid-template-columns:1fr 1fr}
  .probar{grid-template-columns:1fr;padding:44px 28px}
  .probar .disco{max-width:220px;justify-self:start;order:-1}
  .nombre{grid-template-columns:1fr}
  .nombre .disco{max-width:180px}
}
@media (max-width:560px){
  .tarjetas,.mas{grid-template-columns:1fr}
  .arte{height:360px}
  section{padding:64px 0}
  header .boton{display:none}
}
</style>
</head>
<body>
<div class="grano"></div>
<div class="cielo"></div>
<div class="envoltura">
<header>
  <a class="marca" href="#"><span class="disco">${disco('bjj')}</span>ROLAR</a>
  <a class="boton chico" href="#probar">Avísame</a>
</header>
<main>
  <div class="heroe">
    <div>
      <p class="antetitulo">App de gym para jiu jitsu y MMA</p>
      <h1>Tu gym no sabe que peleas. <span class="sol">Rolar sí.</span></h1>
      <p class="entrada">Te dice qué entrenar hoy según cuándo ruedas, cómo llegas y lo que te duele. Si algo duele, la rutina cambia sola.</p>
      <a class="boton" href="#probar">Avísame cuando salga</a>
      <span class="nota">Para Android · gratis · muy pronto en Google Play</span>
    </div>
    <div class="arte" aria-hidden="true">
      <div class="disco">${disco('bjj')}</div>
      <div class="telefono"><img src="img/pantalla.jpg" alt="La pantalla Hoy de Rolar: qué toca hoy y lo de mañana en el tapete"></div>
    </div>
  </div>

  <section>
    <h2>Lo que pocas apps de gym hacen.</h2>
    <p class="sub">Las apps de gym cuentan series. Las de jiu jitsu traen un programa fijo. Rolar junta las dos cosas: tu gym, acomodado a tu tapete.</p>
    <div class="tarjetas">
      ${tarjetas.map(([p, b, t, d]) => `<article class="tarjeta"><div class="disco">${disco(p, b)}</div><h3>${t}</h3><p>${d}</p></article>`).join('\n      ')}
    </div>
  </section>

  <section>
    <h2>Abres, ves lo que toca <span class="sol">y entrenas.</span></h2>
    <p class="sub">Una cosa por pantalla. Sin relojes ni avisos que no pediste.</p>
    <div class="capturas">
      <img src="img/hoy.jpg" alt="Qué toca hoy, en una frase">
      <img src="img/me-duele.jpg" alt="Si algo duele, la rutina cambia sola">
      <img src="img/hoja.jpg" alt="Todo el día de un vistazo">
      <img src="img/hecho.jpg" alt="Cada entreno cuenta">
    </div>
  </section>

  <section>
    <div class="mas">
      ${mas.map(([t, d]) => `<div><h3>${t}</h3><p>${d}</p></div>`).join('\n      ')}
    </div>
  </section>

  <section id="probar">
    <div class="probar">
      <div>
        <h2>Muy pronto en Google Play.</h2>
        <p>Escríbeme y te aviso el día que salga. Si entrenas jiu jitsu o MMA y tienes una idea para la app, también cuéntamela.</p>
        <a class="boton" href="${probar}">Avísame</a>
      </div>
      <div class="disco">${disco('legs', 'white', true)}</div>
    </div>
  </section>

  <section class="nombre">
    <div class="disco">${disco('bjj', 'blue')}</div>
    <div>
      <h2>¿Por qué <span class="sol">Rolar?</span></h2>
      <p>Porque así se le dice en el tapete al sparring: probar lo que entrenaste contra alguien que no se deja. Es el momento de la verdad, y todo lo demás, el gym incluido, está para llegar bien ahí.</p>
    </div>
  </section>
</main>
<footer>
  <div class="fila">
    <span>© 2026 Gerardo Barrera. Rolar no diagnostica: si algo duele fuerte o dura más de una semana, que lo vea un profesional.</span>
    <span><a href="https://gerardobr01.github.io/rolar/legal/">Privacidad</a> · <a href="https://github.com/GERARDOBR01/rolar-app">Código</a> · <a href="mailto:${CORREO}">Contacto</a></span>
  </div>
</footer>
</div>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// La imagen para cuando se comparte el enlace (1200 × 630).
const og = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:900;src:url("${pathToFileURL(path.join(process.env.FUENTES || path.resolve(AQUI, '../../node_modules/@expo-google-fonts/inter'), '900Black/Inter_900Black.ttf')).href}")}
@font-face{font-family:Inter;font-weight:700;src:url("${pathToFileURL(path.join(process.env.FUENTES || path.resolve(AQUI, '../../node_modules/@expo-google-fonts/inter'), '700Bold/Inter_700Bold.ttf')).href}")}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Inter}
body{background:radial-gradient(70% 90% at 80% 60%,rgba(196,58,168,.5),transparent 70%),radial-gradient(50% 60% at 10% 0%,rgba(59,43,217,.45),transparent 70%),${C.night};color:#fff;position:relative}
h1{position:absolute;left:72px;top:150px;margin:0;font-size:84px;line-height:.98;letter-spacing:-3px;font-weight:900;width:640px}
.sol{background:linear-gradient(180deg,${C.sun[0]},${C.sun[1]});-webkit-background-clip:text;background-clip:text;color:transparent}
.m{position:absolute;left:74px;bottom:62px;font-weight:700;letter-spacing:6px;font-size:22px;opacity:.9}
.d{position:absolute;right:40px;top:65px;width:500px}.d svg{width:100%;display:block}
</style></head><body><h1>Tu gym no sabe que peleas. <span class="sol">Rolar sí.</span></h1><div class="m">ROLAR</div><div class="d">${disco('bjj')}</div></body></html>`;
const ogHtml = path.join(AQUI, 'html', 'og.html');
fs.writeFileSync(ogHtml, og);
execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
  '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${path.join(OUT, 'og.png')}`, pathToFileURL(ogHtml).href], { stdio: 'ignore' });
console.log('ok', OUT);
