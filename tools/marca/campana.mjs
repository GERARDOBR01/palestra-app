// Piezas de la campaña «Tu gym no sabe que peleas»: perfil, 9 publicaciones, portadas de destacadas, una historia y
// la vista previa del perfil. El arte es el atardecer de la app (Persona.tsx, figures/pictos.ts), pintado aquí en SVG.
// Uso: node campana.mjs [Nombre]   → html/ y png/ (con Chrome sin ventana)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const NOMBRE = process.argv[2] || 'Palestra';
const { PICTOS, FLOOR } = JSON.parse(fs.readFileSync(path.join(AQUI, 'pictos.json'), 'utf8'));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FUENTES = process.env.FUENTES || path.resolve(AQUI, '../../node_modules/@expo-google-fonts/inter');
const CAPTURA = path.join(AQUI, 'hoy.png');

const C = {
  figure: '#FFFFFF', sky: ['#3B2BD9', '#C43AA8', '#FF8F45'], sun: ['#FFE3A3', '#FF7A59'], stripe: '#C43AA8',
  night: '#14102B', nightSoft: '#2A2350', rim: '#FFD2A1', ember: '#FFB36B', grain: '#FFFFFF',
};
const BELT = { white: '#FBFBFD', blue: '#1F5FD0', purple: '#6A3FB5', brown: '#6F4426', black: '#17171A' };
const RIM = [1.6, -1.6];

let uid = 0;
const line = ([x1, y1, x2, y2, w], stroke, o = 1, [dx, dy] = [0, 0]) =>
  `<line x1="${x1 + dx}" y1="${y1 + dy}" x2="${x2 + dx}" y2="${y2 + dy}" stroke="${stroke}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"/>`;

/** El disco del atardecer, como en la app (sunset() de Persona.tsx), en una caja de 200. */
function disco(pose, belt = 'white', aro = false) {
  const p = PICTOS[pose];
  const id = `d${uid++}`;
  const todo = [...p.back, ...p.front, ...(p.other?.segs ?? [])];
  const cabezas = [p.head, ...(p.other ? [p.other.head] : [])];
  const props = [
    ...(p.rects ?? []).map(([x, y, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${C.night}" fill-opacity="${p.faintProps ? 0.6 : 1}"/>`),
    ...(p.bar ? [line(p.bar, C.night)] : []),
  ].join('');
  const plato = p.plate
    ? `<circle cx="${p.plate[0]}" cy="${p.plate[1]}" r="${p.plate[2]}" fill="${C.night}"/><circle cx="${p.plate[0]}" cy="${p.plate[1]}" r="${p.plate[2] * 0.7}" fill="none" stroke="${C.ember}" stroke-opacity=".6" stroke-width="2"/>`
    : '';
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky[0]}"/><stop offset=".55" stop-color="${C.sky[1]}"/><stop offset="1" stop-color="${C.sky[2]}"/></linearGradient>
<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sun[0]}"/><stop offset="1" stop-color="${C.sun[1]}"/></linearGradient>
<pattern id="${id}g" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".6" fill="${C.grain}" fill-opacity=".1"/></pattern>
<clipPath id="${id}c"><circle cx="100" cy="100" r="92"/></clipPath>
</defs>
<circle cx="100" cy="100" r="92" fill="url(#${id}s)"/>
<g clip-path="url(#${id}c)">
<circle cx="100" cy="126" r="48" fill="url(#${id}u)"/>
${[132, 140, 147, 153, 158].map((y, k) => `<rect x="40" y="${y}" width="120" height="${2 + k * 0.8}" fill="${C.stripe}" fill-opacity=".85"/>`).join('')}
<rect width="200" height="200" fill="url(#${id}g)"/>
<rect y="${FLOOR}" width="200" height="40" fill="${C.night}"/>
${props}${plato}
${todo.map((s) => line(s, C.rim, 1, RIM)).join('')}
${cabezas.map(([x, y]) => `<circle cx="${x + RIM[0]}" cy="${y + RIM[1]}" r="11" fill="${C.rim}"/>`).join('')}
${p.back.map((s) => line(s, C.nightSoft)).join('')}
${p.front.map((s) => line(s, C.night)).join('')}
${p.belt ? line(p.belt, BELT[belt], belt === 'black' ? 0.9 : 0.8) : ''}
<circle cx="${p.head[0]}" cy="${p.head[1]}" r="11" fill="${C.night}"/>
${p.other ? p.other.segs.map((s) => line(s, C.nightSoft)).join('') + `<circle cx="${p.other.head[0]}" cy="${p.other.head[1]}" r="11" fill="${C.nightSoft}"/>` : ''}
</g>
<circle cx="100" cy="100" r="92" fill="none" stroke="${C.figure}" stroke-opacity=".18" stroke-width="2"/>
${aro ? `<circle cx="100" cy="100" r="96" fill="none" stroke="${C.night}" stroke-width="7"/>` : ''}
</svg>`;
}

const fuente = (peso, archivo) =>
  `@font-face{font-family:Inter;font-weight:${peso};src:url("${pathToFileURL(path.join(FUENTES, archivo)).href}")}`;
const BASE = `${fuente(500, '500Medium/Inter_500Medium.ttf')}${fuente(600, '600SemiBold/Inter_600SemiBold.ttf')}${fuente(700, '700Bold/Inter_700Bold.ttf')}${fuente(800, '800ExtraBold/Inter_800ExtraBold.ttf')}${fuente(900, '900Black/Inter_900Black.ttf')}
*{box-sizing:border-box}html,body{margin:0;overflow:hidden}body{font-family:Inter,sans-serif;color:#fff;position:relative}
.grano{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.2px);background-size:6px 6px;pointer-events:none}
.sol{background:linear-gradient(180deg,${C.sun[0]},${C.sun[1]});-webkit-background-clip:text;background-clip:text;color:transparent}
.marca{position:absolute;left:84px;bottom:78px;display:flex;align-items:center;gap:18px;font-weight:700;font-size:30px;letter-spacing:7px;text-transform:uppercase;opacity:.92}
.marca svg{width:58px;height:58px}
.disco{position:absolute}.disco svg{width:100%;height:100%;display:block;filter:drop-shadow(0 40px 90px rgba(255,140,80,.35))}
h1{margin:0;font-weight:900;letter-spacing:-4px;line-height:.98}
p{margin:0}`;

// Los fondos: noche (con un brillo cálido abajo) y atardecer (el cielo de la app).
const FONDO = {
  noche: `background:radial-gradient(120% 70% at 75% 100%,rgba(196,58,168,.45),transparent 60%),radial-gradient(90% 60% at 20% 0%,rgba(59,43,217,.35),transparent 60%),${C.night}`,
  sol: `background:linear-gradient(170deg,${C.sky[0]} 0%,${C.sky[1]} 58%,${C.sky[2]} 100%)`,
};

const marca = () => `<div class="marca">${disco('bjj')}<span>${NOMBRE}</span></div>`;

/** Una publicación de 1080 × 1350: frase grande arriba, el disco abajo a la derecha. */
function post({ fondo, h1, sol, nota, remate, pose, belt, tam = 112, discoTam = 600 }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1350px;${FONDO[fondo]}}
h1{position:absolute;left:84px;right:84px;top:110px;font-size:${tam}px}
.nota{position:absolute;left:86px;right:400px;top:${110 + (h1.split('<br>').length + (sol ? sol.split('<br>').length : 0)) * tam * 0.98 + 44}px;font-size:40px;line-height:1.3;font-weight:500;opacity:.88}
.disco{right:-40px;bottom:70px;width:${discoTam}px;height:${discoTam}px}
.remate{position:absolute;left:86px;top:${110 + (h1.split('<br>').length + (sol ? sol.split('<br>').length : 0)) * tam * 0.98 + 40}px;font-size:66px;font-weight:800;letter-spacing:-2px}
</style></head><body><div class="grano"></div>
<h1>${h1}${sol ? `<br><span class="sol">${sol}</span>` : ''}</h1>${nota ? `<p class="nota">${nota}</p>` : ''}${remate ? `<p class="remate sol">${remate}</p>` : ''}
<div class="disco">${disco(pose, belt, fondo === 'sol')}</div>${marca()}</body></html>`;
}

/** La semana de quien pela: siete discos pequeños, gym y tapete. */
function semana() {
  const dias = [['L', 'push'], ['M', 'bjj'], ['M', 'rest'], ['J', 'legs'], ['V', 'bjj'], ['S', 'pull'], ['D', 'rest']];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1350px;${FONDO.noche}}
h1{position:absolute;left:84px;right:84px;top:110px;font-size:112px}
.fila{position:absolute;left:60px;right:60px;top:690px;display:flex;justify-content:space-between}
.dia{width:128px;text-align:center;font-weight:700;font-size:30px;opacity:.9}.dia svg{width:128px;height:128px;display:block;margin-top:16px}
.nota{position:absolute;left:86px;right:86px;top:930px;font-size:38px;line-height:1.3;font-weight:500;opacity:.86}
</style></head><body><div class="grano"></div>
<h1>Tu gym,<br><span class="sol">acomodado<br>a tu tapete.</span></h1>
<div class="fila">${dias.map(([d, p]) => `<div class="dia">${d}${disco(p)}</div>`).join('')}</div>
<p class="nota">El día antes de rolar, nada pesado de pierna ni de agarre. El día después, te pregunta cómo te fue.</p>
${marca()}</body></html>`;
}

/** La pantalla real de Hoy en un teléfono. */
function telefono() {
  const img = `data:image/png;base64,${fs.readFileSync(CAPTURA).toString('base64')}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1350px;${FONDO.noche}}
h1{position:absolute;left:84px;right:84px;top:100px;font-size:96px;letter-spacing:-3px}
.tel{position:absolute;left:440px;top:400px;width:500px;border-radius:60px;overflow:hidden;border:12px solid #07060f;box-shadow:0 40px 120px rgba(196,58,168,.5)}
.tel img{display:block;width:100%}
.nota{position:absolute;left:86px;width:320px;top:440px;font-size:40px;line-height:1.3;font-weight:500;opacity:.88}
</style></head><body><div class="grano"></div>
<h1>Qué toca hoy,<br><span class="sol">en una frase.</span></h1>
<p class="nota">Según tu semana, cómo llegas, cuándo ruedas y lo que te duele.</p>
<div class="tel"><img src="${img}"></div>${marca()}</body></html>`;
}

/** Foto de perfil: el disco de jiu jitsu, grande, sobre la noche. Instagram la recorta en círculo. */
const perfil = () => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1080px;background:radial-gradient(circle at 50% 50%,#2A2350,${C.night} 70%)}
.disco{left:90px;top:90px;width:900px;height:900px}</style></head><body><div class="disco">${disco('bjj')}</div></body></html>`;

/** Portada de historia destacada: el disco al centro (Instagram la recorta en círculo). */
const portada = (pose) => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1920px;background:${C.night}}
.disco{left:240px;top:660px;width:600px;height:600px}</style></head><body><div class="disco">${disco(pose)}</div></body></html>`;

/** Historia de estreno: la frase de la marca, en grande. */
const historia = () => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1920px;${FONDO.noche}}
h1{position:absolute;left:84px;right:84px;top:250px;font-size:136px;letter-spacing:-5px}
.remate{position:absolute;left:88px;top:830px;font-size:96px;font-weight:900;letter-spacing:-4px}
.disco{left:220px;bottom:250px;width:640px;height:640px}
.marca{bottom:120px}</style></head><body><div class="grano"></div>
<h1>Tu gym<br>no sabe<br>que peleas.</h1>
<p class="remate sol">${NOMBRE} sí.</p>
<div class="disco">${disco('bjj')}</div>${marca()}</body></html>`;

/** Una lámina de carrusel: el número grande, la idea y una línea de cuidado. */
function lamina({ serie, n, total, titulo, texto, ojo }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1350px;${FONDO.noche}}
.serie{position:absolute;left:86px;right:86px;top:96px;font-size:28px;font-weight:700;letter-spacing:3px;text-transform:uppercase;opacity:.8;display:flex;justify-content:space-between}
.num{position:absolute;left:78px;top:170px;font-size:300px;font-weight:900;letter-spacing:-12px;line-height:1}
h1{position:absolute;left:84px;right:84px;top:520px;font-size:92px;letter-spacing:-3px}
.texto{position:absolute;left:86px;right:86px;top:${titulo.split('<br>').length * 92 + 580}px;font-size:46px;line-height:1.3;font-weight:500;opacity:.92}
.ojo{position:absolute;left:86px;right:86px;bottom:190px;font-size:36px;line-height:1.3;font-weight:600;color:${C.rim}}
</style></head><body><div class="grano"></div>
<div class="serie"><span>${serie}</span><span>${n}/${total}</span></div>
<div class="num sol">${n}</div><h1>${titulo}</h1><p class="texto">${texto}</p>${ojo ? `<p class="ojo">${ojo}</p>` : ''}${marca()}</body></html>`;
}

/** Cierre de carrusel: guárdalo, y la app. */
const cierre = ({ fondo, serie, titulo, texto, pose, belt }) => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}
body{width:1080px;height:1350px;${FONDO[fondo]}}
.serie{position:absolute;left:86px;top:96px;font-size:28px;font-weight:700;letter-spacing:3px;text-transform:uppercase;opacity:.8}
h1{position:absolute;left:84px;right:84px;top:190px;font-size:100px}
.texto{position:absolute;left:86px;right:420px;top:${titulo.split('<br>').length * 98 + 250}px;font-size:42px;line-height:1.3;font-weight:500;opacity:.92}
.disco{right:-40px;bottom:70px;width:540px;height:540px}
</style></head><body><div class="grano"></div><div class="serie">${serie}</div>
<h1>${titulo}</h1><p class="texto">${texto}</p><div class="disco">${disco(pose, belt, fondo === 'sol')}</div>${marca()}</body></html>`;

// Los tres carruseles: lo que más se guarda en Instagram. Los ejercicios y lo que se evita salen del catálogo de la app.
const CARRUSELES = {
  'dia-antes': {
    fondo: 'sol',
    serie: 'El día antes de rolar',
    portada: { h1: 'El día antes<br>de rolar:', sol: 'qué sí y qué no<br>en el gym.', pose: 'legs', tam: 100 },
    laminas: [
      ['No: pierna<br>pesada.', 'Sentadilla y peso muerto pesados te dejan las piernas cargadas para el tapete.', null],
      ['No: agarre<br>hasta el fallo.', 'Dominadas, remo y granjero hasta no poder: llegas a clase sin manos.', null],
      ['Sí: empuje<br>y tronco.', 'Press, hombro y abdomen, sin llegar al fallo.', null],
      ['Sí: moverte<br>suave.', 'Movilidad y cardio ligero. Llegas suelto, no cansado.', null],
    ],
    cierre: { titulo: 'Guárdalo para<br>tu próximo<br><span class="sol">día de gym.</span>', texto: `${NOMBRE} lo acomoda solo: sabe cuándo ruedas.`, pose: 'bjj' },
  },
  tapete: {
    fondo: 'sol',
    serie: 'Gym que se nota en el tapete',
    portada: { h1: '5 ejercicios', sol: 'que se notan<br>en el tapete.', pose: 'pull', tam: 112 },
    laminas: [
      ['Dominadas<br>con toalla', 'Agarre de solapa y jalón: lo que usas para controlar.', 'Evita: hacerla el día antes de rolar fuerte.'],
      ['Paseo del<br>granjero', 'Agarre que aguanta y tronco firme bajo carga.', 'Evita: encorvarte.'],
      ['Peso muerto<br>rumano', 'Cadera fuerte para levantar, derribar y aguantar la postura.', 'Evita: redondear la espalda para bajar más.'],
      ['Empuje<br>de cadera', 'El puente que usas para sacarte a alguien de encima.', 'Evita: arquear la espalda baja en vez de extender la cadera.'],
      ['Levantada<br>turca', 'Del suelo a de pie, con control y con peso.', 'Evita: apresurarla.'],
    ],
    cierre: { titulo: 'Guárdalo y<br>mándaselo a tu<br><span class="sol">compañero.</span>', texto: `${NOMBRE} trae más de 150 ejercicios con cómo se hacen y qué evitar.`, pose: 'pull' },
  },
  apuntes: {
    fondo: 'sol',
    serie: 'Para la próxima',
    portada: { h1: 'Sal de clase', sol: 'con esto<br>anotado.', pose: 'bjj', belt: 'blue', tam: 112 },
    laminas: [
      ['¿Qué técnica<br>vimos?', 'Una línea basta: «Salida de la montada con codo y rodilla».', null],
      ['¿Dónde<br>me ganaron?', 'La posición, no el nombre: «Me pasaron la media guardia».', null],
      ['¿Qué intento<br>la próxima?', 'Una sola cosa: «Enmarcar antes de que me pasen».', null],
    ],
    cierre: { titulo: 'Lo que no<br>se anota,<br><span class="sol">se olvida.</span>', texto: `${NOMBRE} te lo recuerda antes de tu siguiente clase.`, pose: 'bjj', belt: 'blue' },
  },
};

const carrusel = (id) => {
  const c = CARRUSELES[id];
  const total = c.laminas.length;
  return [
    [`carrusel-${id}-0-portada`, () => post({ fondo: c.fondo, ...c.portada })],
    ...c.laminas.map(([titulo, texto, ojo], k) => [`carrusel-${id}-${k + 1}`, () => lamina({ serie: c.serie, n: k + 1, total, titulo, texto, ojo })]),
    [`carrusel-${id}-${total + 1}-cierre`, () => cierre({ fondo: c.fondo, serie: c.serie, ...c.cierre })],
  ];
};

// La cuadrícula, de arriba a la izquierda hacia abajo a la derecha. Se publica al revés: la 9 primero.
// La mezcla que funciona: carruseles útiles (se guardan), uno para mandar a un compañero (se comparte) y la marca.
const GRID = [
  ['1-dia-antes', () => post({ fondo: 'sol', ...CARRUSELES['dia-antes'].portada })],
  ['2-semana', semana],
  ['3-racha', () => post({ fondo: 'sol', h1: 'Descansar', sol: 'no rompe<br>tu racha.', nota: 'Cuenta semanas, no días.', pose: 'rest' })],
  ['4-hoy', telefono],
  ['5-apuntes', () => post({ fondo: 'sol', ...CARRUSELES.apuntes.portada })],
  ['6-profe', () => post({ fondo: 'noche', h1: 'Tu profe:<br>«hoy, rolas<br>fuertes».', sol: 'Tu gym, ayer:<br>pierna pesada.', pose: 'legs', tam: 92 })],
  ['7-tapete', () => post({ fondo: 'sol', ...CARRUSELES.tapete.portada })],
  ['8-hombro', () => post({ fondo: 'noche', h1: '¿Te duele<br>el hombro?', sol: 'La rutina<br>cambia sola.', pose: 'push', tam: 104 })],
  ['9-manifiesto', () => post({ fondo: 'sol', h1: 'Tu gym<br>no sabe<br>que peleas.', remate: `${NOMBRE} sí.`, pose: 'bjj', tam: 128 })],
];

const PIEZAS = [
  ...GRID.map(([n, f]) => [`post-${n}`, f, 1080, 1350]),
  ...['dia-antes', 'tapete', 'apuntes'].flatMap(carrusel).map(([n, f]) => [n, f, 1080, 1350]),
  ['perfil', perfil, 1080, 1080],
  ['destacada-que-es', () => portada('bjj'), 1080, 1920],
  ['destacada-gym', () => portada('push'), 1080, 1920],
  ['destacada-me-duele', () => portada('rest'), 1080, 1920],
  ['destacada-ejercicios', () => portada('pull'), 1080, 1920],
  ['historia-estreno', historia, 1080, 1920],
];

const HTML = path.join(AQUI, 'html');
const PNG = path.join(AQUI, 'png');
fs.mkdirSync(HTML, { recursive: true });
fs.mkdirSync(PNG, { recursive: true });
const solo = process.argv[3];
for (const [n, f, w, h] of PIEZAS) {
  if (solo && !n.includes(solo)) continue;
  const archivo = path.join(HTML, `${n}.html`);
  fs.writeFileSync(archivo, f());
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
    `--window-size=${w},${h}`, '--virtual-time-budget=3000', `--screenshot=${path.join(PNG, `${n}.png`)}`, pathToFileURL(archivo).href], { stdio: 'ignore' });
  console.log('ok', n);
}
