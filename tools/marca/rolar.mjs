// La campaña de Rolar en Instagram (@rolar.app): la foto de perfil y las publicaciones, en 1080 × 1350 (4:5).
// El arte es el atardecer de la app con los monitos de figures/shapes.ts (disco.mjs). Lo importante de cada lámina va
// dentro del centro de 3:4, porque la cuadrícula del perfil recorta los lados.
// Uso: node rolar.mjs <carpeta de salida>   → <carpeta>/*.png (con Chrome sin ventana)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { C, disco } from './disco.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.argv[2] || path.join(AQUI, 'png-rolar'));
const HTML = path.join(OUT, 'html');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FUENTES = process.env.FUENTES || path.resolve(AQUI, '../../node_modules/@expo-google-fonts/inter');
fs.mkdirSync(HTML, { recursive: true });

const fuente = (peso, archivo) =>
  `@font-face{font-family:Inter;font-weight:${peso};src:url("${pathToFileURL(path.join(FUENTES, archivo)).href}")}`;
const SOL = `linear-gradient(180deg, ${C.sky[0]} 0%, ${C.sky[1]} 58%, ${C.sky[2]} 100%)`;
const GRANO = `radial-gradient(rgba(255,255,255,.07) 1px, transparent 1.2px) 0 0/6px 6px`;
const BASE = `${fuente(500, '500Medium/Inter_500Medium.ttf')}${fuente(600, '600SemiBold/Inter_600SemiBold.ttf')}${fuente(800, '800ExtraBold/Inter_800ExtraBold.ttf')}${fuente(900, '900Black/Inter_900Black.ttf')}
*{box-sizing:border-box}html,body{margin:0;overflow:hidden}
body{width:1080px;height:1350px;font-family:Inter,sans-serif;color:#fff;position:relative}
body.noche{background:${GRANO},radial-gradient(120% 70% at 85% 105%, rgba(255,143,69,.32), transparent 60%),#14102B}
body.sol{background:${GRANO},${SOL}}
.k{position:absolute;left:96px;top:132px;font-size:27px;font-weight:800;letter-spacing:6px;text-transform:uppercase;color:${C.rim}}
body.sol .k{color:#fff;opacity:.85}
h1{position:absolute;left:96px;right:96px;margin:0;font-weight:900;letter-spacing:-3.5px;line-height:1.02}
h1 em{font-style:normal;color:${C.rim}}
body.sol h1 em{color:#14102B}
.t{position:absolute;left:96px;right:96px;font-size:40px;line-height:1.38;font-weight:500;opacity:.9}
.t b{font-weight:800;opacity:1}
.pie{position:absolute;left:96px;right:96px;bottom:84px;display:flex;align-items:center;justify-content:space-between;font-size:24px;font-weight:800;letter-spacing:5px}
.pie .m{display:flex;align-items:center;gap:16px}.pie .m svg{width:46px;height:46px;border-radius:50%}
.pie .n{opacity:.6;letter-spacing:3px}
.disco{position:absolute}.disco svg{width:100%;height:100%;display:block;filter:drop-shadow(0 30px 80px rgba(255,140,80,.35))}
.tel{position:absolute;border-radius:54px;overflow:hidden;box-shadow:0 0 0 12px #0B0818,0 40px 120px rgba(0,0,0,.55)}
.tel img{display:block;width:100%}
.cita{position:absolute;left:96px;right:96px;top:250px;font-size:66px;line-height:1.2;font-weight:800;letter-spacing:-1.5px}
.cita:before{content:'«';position:absolute;left:-58px;top:-6px;color:${C.rim}}
.quien{position:absolute;left:96px;right:96px;font-size:34px;line-height:1.4;font-weight:600}
.quien span{display:block;font-weight:500;opacity:.65;font-size:28px}
.num{position:absolute;left:84px;top:200px;font-size:330px;font-weight:900;letter-spacing:-14px;line-height:1;color:${C.rim};opacity:.95}`;

const marca = (n, de) =>
  `<div class="pie"><div class="m">${disco('bjj', 'blue').replace('viewBox="0 0 200 200"', 'viewBox="30 46 140 140"')}ROLAR</div>${de ? `<div class="n">${n}/${de}</div>` : ''}</div>`;

/** Una lámina: fondo, contenido y el pie con la marca y el número. */
const lamina = (fondo, cuerpo, n, de) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}</style></head><body class="${fondo}">${cuerpo}${marca(n, de)}</body></html>`;

/** El disco grande, de esquina o centrado. */
const discoEn = (pose, { right, left, top, bottom, size, belt = 'blue' }) => {
  const pos = [right != null ? `right:${right}px` : '', left != null ? `left:${left}px` : '', top != null ? `top:${top}px` : '', bottom != null ? `bottom:${bottom}px` : ''].filter(Boolean).join(';');
  return `<div class="disco" style="${pos};width:${size}px;height:${size}px">${disco(pose, belt)}</div>`;
};

/** La pantalla de Hoy, con el disco de ahora encima del de la captura (la app se ve así con los monitos nuevos). */
function telefono(captura, { left, top, width }, { cx, cy, r, pose }) {
  const s = width / 720;
  const img = pathToFileURL(path.join(AQUI, captura)).href;
  return `<div class="tel" style="left:${left}px;top:${top}px;width:${width}px;height:${Math.round(width * 1.62)}px">
<img src="${img}"><div class="disco" style="left:${(cx - r) * s}px;top:${(cy - r) * s}px;width:${2 * r * s}px;height:${2 * r * s}px">${disco(pose, 'blue')}</div></div>`;
}

const PIEZAS = {};

// ——— Foto de perfil: los dos agarrados contra el sol, de cerca. Instagram la recorta en círculo.
PIEZAS.perfil = {
  w: 1080,
  h: 1080,
  html: `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:1080px;height:1080px;overflow:hidden;background:#14102B}svg{width:1080px;height:1080px;display:block}</style></head><body>${disco('bjj', 'blue').replace('viewBox="0 0 200 200"', 'viewBox="30 46 140 140"')}</body></html>`,
};

// ——— A. La fuerza sí importa (debate: para comentar y mandar).
const A = 4;
PIEZAS['a1-fuerza'] = lamina('sol', `<div class="k">En el tapete se dice</div>
<h1 style="top:206px;font-size:104px">«La técnica le gana a la fuerza.»</h1>
<div class="t" style="top:560px;right:430px">Y es cierto. Pero el entrenador de Gordon Ryan piensa distinto.</div>
${discoEn('pull', { right: -60, bottom: 150, size: 560 })}`, 1, A);
PIEZAS['a2-cita'] = lamina('noche', `<div class="k">John Danaher</div>
<div class="cita">Siempre he creído que la fuerza es una ventaja. Sé que en jiu jitsu se supone que digamos que no importa. Pero sí importa.»</div>
<div class="quien" style="top:900px">John Danaher<span>Entrenador de Gordon Ryan. Entrevista con BJJEE; la traducción es mía.</span></div>`, 2, A);
PIEZAS['a3-estudio'] = lamina('noche', `<div class="k">Y no es solo su opinión</div>
<h1 style="top:206px;font-size:76px">Competidores de jiu jitsu que sumaron <em>fuerza máxima</em> a sus clases:</h1>
<div class="t" style="top:500px;font-size:54px;line-height:1.3;font-weight:800">+15% en sentadilla<br>+11% en press de banca<br>+9% de salto</div>
<div class="t" style="top:770px">Los que solo entrenaron jiu jitsu en ese tiempo no mejoraron.</div>
<div class="t" style="top:920px;font-size:30px;opacity:.6">NTNU (Noruega), 2018, con 14 competidores. Es un estudio chico, pero va en la línea de Danaher. El enlace va en la descripción.</div>`, 3, A);
PIEZAS['a4-cierre'] = lamina('sol', `<div class="k">Entonces</div>
<h1 style="top:206px;font-size:100px">La fuerza suma.<br><em>Si no te deja muerto para rolar.</em></h1>
<div class="t" style="top:640px;right:420px">Pierna pesada un día antes de rolar es llegar al tapete sin piernas.</div>
<div class="t" style="top:900px;right:420px;font-weight:800">¿Tú qué dices: técnica o fuerza?</div>
${discoEn('legs', { right: -70, bottom: 150, size: 520 })}`, 4, A);

// ——— B. El día antes de rolar (útil: para guardar).
const B = 6;
PIEZAS['b1-portada'] = lamina('sol', `<div class="k">Para guardar</div>
<h1 style="top:206px;font-size:128px">Mañana rolas.</h1>
<h1 style="top:350px;font-size:92px"><em>¿Qué haces hoy en el gym?</em></h1>
${discoEn('legs', { right: -60, bottom: 150, size: 560 })}`, 1, B);
PIEZAS['b2-si'] = lamina('noche', `<div class="k">Sí</div>
<h1 style="top:206px;font-size:96px">Torso, sin llegar al fallo.</h1>
<div class="t" style="top:470px">Empuje y jalón, dejando <b>2 o 3 repeticiones</b> en la reserva. Sales con energía, no vacío.</div>
${discoEn('push', { right: -80, bottom: 150, size: 480 })}`, 2, B);
PIEZAS['b3-pierna'] = lamina('noche', `<div class="k">No</div>
<h1 style="top:206px;font-size:96px">Pierna pesada.</h1>
<div class="t" style="top:350px">Sentadilla o peso muerto pesados hoy, y mañana pasas guardia con las piernas de gelatina.</div>
${discoEn('legs', { right: -80, bottom: 150, size: 480 })}`, 3, B);
PIEZAS['b4-agarre'] = lamina('noche', `<div class="k">No</div>
<h1 style="top:206px;font-size:96px">Quemar el agarre.</h1>
<div class="t" style="top:350px">Dominadas al fallo, remos pesados, caminata del granjero. Mañana necesitas las manos para las solapas.</div>
${discoEn('pull', { right: -80, bottom: 150, size: 480 })}`, 4, B);
PIEZAS['b5-cansado'] = lamina('noche', `<div class="k">Si llegas cansado</div>
<h1 style="top:206px;font-size:96px">20 minutos también cuentan.</h1>
<div class="t" style="top:470px">Movilidad de cadera y hombro, y a dormir temprano. Rola mejor el que llega entero.</div>
${discoEn('rest', { right: -80, bottom: 150, size: 480 })}`, 5, B);
PIEZAS['b6-cierre'] = lamina('sol', `<div class="k">Esto lo hace Rolar</div>
<h1 style="top:206px;font-size:96px">Le dices qué días rolas. <em>Acomoda tu semana sola.</em></h1>
<div class="t" style="top:640px;right:420px">El día antes de rolar, nada pesado de pierna ni de agarre.</div>
<div class="t" style="top:900px;right:420px;font-weight:800">Guárdalo para tu próximo día de gym.</div>
${discoEn('bjj', { right: -70, bottom: 150, size: 520 })}`, 6, B);

// ——— C. Quién hace esto (la fijada: qué es y para quién, en primera persona).
const CC = 4;
PIEZAS['c1-hola'] = lamina('noche', `<div class="k">Hola</div>
<h1 style="top:206px;font-size:100px">Hago jiu jitsu y gym.</h1>
<h1 style="top:430px;font-size:100px"><em>Ninguna app sabía las dos cosas.</em></h1>
<div class="t" style="top:760px;right:470px;font-weight:800;font-size:46px">Así que la estoy haciendo.</div>
${discoEn('bjj', { right: -70, bottom: 150, size: 540 })}`, 1, CC);
PIEZAS['c2-hoy'] = lamina('noche', `<div class="k">Hoy</div>
<h1 style="top:206px;right:520px;font-size:76px">Abres y ya sabes qué toca.</h1>
<div class="t" style="top:600px;right:540px;font-size:36px">Según tu semana, cómo llegas y cuándo rolas. Si mañana rolas, hoy nada pesado de pierna.</div>
${telefono('hoy.png', { left: 590, top: 150, width: 420 }, { cx: 360, cy: 528, r: 159, pose: 'legs' })}`, 2, CC);
PIEZAS['c3-duele'] = lamina('noche', `<div class="k">Me duele</div>
<h1 style="top:206px;font-size:88px">Si algo duele, <em>la rutina cambia.</em></h1>
<div class="t" style="top:470px">Un toque en «Me duele» y lo que carga esa zona sale del día. Entra algo parecido que no la cargue.</div>
<div class="t" style="top:760px;font-size:30px;opacity:.6">No diagnostica: si algo duele fuerte o dura más de una semana, que lo vea un profesional.</div>
${discoEn('rest', { right: -80, bottom: 150, size: 420 })}`, 3, CC);
PIEZAS['c4-beta'] = lamina('sol', `<div class="k">Beta en Android</div>
<h1 style="top:206px;font-size:92px">Busco gente que entrene jiu jitsu o MMA.</h1>
<div class="t" style="top:560px;right:420px">Para probarla antes que nadie. Lo que me digas cambia la app.</div>
<h1 style="top:860px;right:420px;font-size:64px"><em>Mándame «beta» por mensaje.</em></h1>
${discoEn('bjj', { right: -70, bottom: 150, size: 500 })}`, 4, CC);

const solo = process.argv.slice(3);
for (const [nombre, pieza] of Object.entries(PIEZAS)) {
  if (solo.length && !solo.some((s) => nombre.startsWith(s))) continue;
  const { html, w = 1080, h = 1350 } = typeof pieza === 'string' ? { html: pieza } : pieza;
  const archivo = path.join(HTML, `${nombre}.html`);
  fs.writeFileSync(archivo, html);
  execFileSync(CHROME, ['--headless=new', `--user-data-dir=${path.join(OUT, '.chrome')}`, '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
    `--window-size=${w},${h}`, '--virtual-time-budget=3000', `--screenshot=${path.join(OUT, `${nombre}.png`)}`, pathToFileURL(archivo).href], { stdio: 'ignore' });
  console.log(nombre);
}
