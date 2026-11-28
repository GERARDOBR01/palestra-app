// El tema de Palestra (decisión 0015): claro u oscuro según el teléfono, la escala de letra de iOS y un solo color que
// camina del azul al morado según qué tan cerca está tu tapete (packages/core/src/mat.ts).
// Todo color, fuente y espacio de la app sale de aquí: cambiar la paleta es cambiar este archivo. Ver docs/ESENCIA.md.
import type { Belt } from '@palestra/core';
import { StyleSheet, useColorScheme, type TextStyle } from 'react-native';

const claro = {
  /** Fondo de Hoy y de lo que va a pantalla completa. */
  bg: '#FFFFFF',
  /** Fondo de las listas agrupadas (Diario, Tú, la hoja). */
  grouped: '#F2F2F7',
  /** Bloque de una lista agrupada. */
  cell: '#FFFFFF',
  /** Bloque suelto sobre `bg`: avisos. */
  card: '#F2F2F7',
  /** Relleno de botones y campos que no son el principal. */
  fill: '#E9E9EE',
  /** Lo mismo, presionado. */
  fillPressed: '#DBDBE1',
  /** El segmento elegido. */
  thumb: '#FFFFFF',
  /** La hoja que sube desde abajo. */
  sheet: '#F2F2F7',
  /** Barras y botones que flotan. Sólido: en Android desenfocar en vivo sale caro. */
  floating: '#FFFFFF',
  floatingLine: 'rgba(0, 0, 0, 0.07)',
  /** La pestaña elegida, dentro de la barra. */
  floatingOn: '#E9E9ED',
  shadow: '#000000',
  /** Para lo que deja ver el fondo. */
  clear: 'transparent',
  /** Detrás de un menú o panel: oscurece lo demás sin taparlo. */
  scrim: 'rgba(0, 0, 0, 0.28)',
  line: 'rgba(60, 60, 67, 0.17)',
  text: '#0A0A0C',
  muted: '#66666D',
  // Solo para líneas y marcas, nunca para texto: no llega al contraste mínimo.
  faint: '#B9B9BF',
  /** Índigo: ligas, lo elegido y el botón principal donde no hay un día que le dé color. */
  accent: '#4A3DEB',
  accentSolid: '#4E46EA',
  accentText: '#FFFFFF',
  accentSoft: 'rgba(78, 70, 234, 0.11)',
  ok: '#1E7B34',
  warn: '#A35A00',
  danger: '#D70015',
  // Tu cuerpo (components/BodyMap.tsx).
  bodyBase: '#E4E4E8',
  bodyHair: '#C4C4CA',
  bodyMid: '#8F96FF',
  bodyFull: '#6D2BE0',
  bodyShade: 'rgba(0, 0, 0, 0.1)',
};

export type Palette = typeof claro;
export type Scheme = 'light' | 'dark';

const oscuro: Palette = {
  bg: '#000000',
  grouped: '#000000',
  cell: '#1C1C1E',
  card: '#1C1C1E',
  fill: '#26262A',
  fillPressed: '#36363B',
  thumb: '#636369',
  sheet: '#121214',
  floating: '#222226',
  floatingLine: 'rgba(255, 255, 255, 0.13)',
  floatingOn: '#3C3C41',
  shadow: '#000000',
  clear: 'transparent',
  scrim: 'rgba(0, 0, 0, 0.6)',
  line: 'rgba(84, 84, 88, 0.6)',
  text: '#FFFFFF',
  muted: '#9C9CA3',
  faint: '#5A5A60',
  accent: '#A3A6FF',
  accentSolid: '#5B50F0',
  accentText: '#FFFFFF',
  accentSoft: 'rgba(130, 144, 255, 0.22)',
  ok: '#5BD07B',
  warn: '#F0A94A',
  danger: '#FF6961',
  bodyBase: '#48484E',
  bodyHair: '#5C5C63',
  bodyMid: '#8F96FF',
  bodyFull: '#7A3BEA',
  bodyShade: 'rgba(0, 0, 0, 0.16)',
};

export interface Theme {
  scheme: Scheme;
  color: Palette;
}

const THEMES: Record<Scheme, Theme> = { light: { scheme: 'light', color: claro }, dark: { scheme: 'dark', color: oscuro } };

/** El color de la ventana, fuera de React: lo que se ve mientras carga una pantalla (app/_layout.tsx). */
export const nativeBackground: Record<Scheme, string> = { light: claro.bg, dark: oscuro.bg };

export function useTheme(): Theme {
  return THEMES[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

// ── El color del día ─────────────────────────────────────────────────────────

/** De qué día se habla: el de descanso va apagado. */
export type ToneKind = 'train' | 'rest';

export interface Tone {
  /** Degradado del disco, de arriba a abajo. */
  from: string;
  to: string;
  /** Degradado del disco cuando lleva texto encima: más hondo, para que el blanco se lea. */
  deep: string;
  /** Botón principal y aros. */
  solid: string;
  /** Texto y marcas sobre el fondo. */
  text: string;
  /** Aro de lo que viene. */
  soft: string;
}

const mix = (a: string, b: string, t: number) => {
  const part = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
};

/** Azul lejos del tapete, índigo a un par de días, morado en el tapete. */
const RAMP = {
  from: ['#46A5FF', '#8290FF', '#B583FF'],
  to: ['#0F5BF2', '#4A3DEB', '#7427DE'],
  solid: ['#0F62F5', '#4E46EA', '#7A32E0'],
  textLight: ['#0B57E3', '#4A3DEB', '#7427DE'],
  textDark: ['#6BB3FF', '#A3A6FF', '#C9A2FF'],
} as const;

/** El color para una cercanía de 0 a 1 (`near`, en packages/core/src/mat.ts). */
export function toneOf(near: number, scheme: Scheme, kind: ToneKind = 'train'): Tone {
  const u = Math.max(0, Math.min(1, near));
  const at = (r: readonly [string, string, string]) => (u <= 0.5 ? mix(r[0], r[1], u * 2) : mix(r[1], r[2], (u - 0.5) * 2));
  const dark = scheme === 'dark';
  const from = at(RAMP.from);
  const to = at(RAMP.to);
  const solid = at(RAMP.solid);
  const tone = { deep: mix(from, to, 0.55), solid, text: at(dark ? RAMP.textDark : RAMP.textLight), soft: mix(solid, dark ? '#000000' : '#FFFFFF', dark ? 0.25 : 0.5) };
  if (kind === 'train') return { from, to, ...tone };
  return dark ? { from: mix(from, '#2A2A33', 0.45), to: mix(to, '#101016', 0.55), ...tone } : { from: mix(from, '#FFFFFF', 0.62), to: mix(to, '#FFFFFF', 0.66), ...tone };
}

// ── Las personas (components/Persona.tsx) ────────────────────────────────────

/** Color de cada parte del dibujo. Las que terminan en 2 son de quien está enfrente en jiu jitsu. */
export type FigurePart =
  | 'skin' | 'hair' | 'tee' | 'shorts' | 'sock' | 'shoe' | 'sole' | 'jacket' | 'pants' | 'lapel' | 'belt' | 'prop'
  | 'skin2' | 'hair2' | 'jacket2' | 'pants2' | 'lapel2' | 'belt2' | 'shade';

const PERSONA: Record<Scheme, Record<FigurePart, string>> = {
  light: {
    skin: '#B98660', hair: '#241E1B', tee: '#26262B', shorts: '#36363C', sock: '#EDEDF0', shoe: '#26262B', sole: '#DADADF', prop: '#B9B9C0',
    jacket: '#29292E', pants: '#29292E', lapel: '#43434A', belt: '#FFFFFF',
    skin2: '#D9A884', hair2: '#2B2320', jacket2: '#F5F5F7', pants2: '#EAEAEE', lapel2: '#D6D6DC', belt2: '#26262B',
    shade: 'rgba(0, 0, 0, 0.16)',
  },
  dark: {
    skin: '#B98660', hair: '#3A312C', tee: '#56565E', shorts: '#44444B', sock: '#EDEDF0', shoe: '#56565E', sole: '#DADADF', prop: '#6A6A72',
    jacket: '#3C3C43', pants: '#3C3C43', lapel: '#57575F', belt: '#FFFFFF',
    skin2: '#D9A884', hair2: '#3D332E', jacket2: '#F5F5F7', pants2: '#E6E6EA', lapel2: '#CFCFD6', belt2: '#2A2A30',
    shade: 'rgba(0, 0, 0, 0.22)',
  },
};

export const figureColors = (scheme: Scheme) => PERSONA[scheme];

/** Luz y sombra de los dibujos (la sombra en el piso, el brillo de la cinta, el disco sobre otro disco). */
export const light = '#FFFFFF';
export const shade = '#000000';

/**
 * Los pictogramas (decisión 0023). Emblema: la figura en blanco sobre el disco del tapete, la segunda persona en tinta.
 * Atardecer: siluetas tinta con luz de borde contra un cielo de atardecer, sol con franjas y grano.
 */
export const pictoColors = {
  figure: '#FFFFFF',
  ink: '#1B1830',
  grain: '#FFFFFF',
  sky: ['#3B2BD9', '#C43AA8', '#FF8F45'] as const,
  sun: ['#FFE3A3', '#FF7A59'] as const,
  stripe: '#C43AA8',
  night: '#14102B',
  nightSoft: '#2A2350',
  rim: '#FFD2A1',
  ember: '#FFB36B',
  /** La cinta blanca sobre una figura blanca: un gris lila para que se vea. */
  beltOnLight: '#D9D6EE',
};

/** El dibujo del sello: blanco sobre el disco; en jiu jitsu, uno oscuro y uno claro. */
export const stampColors = { one: '#FFFFFF', dark: '#101014', soft: 'rgba(255, 255, 255, 0.3)', prop: 'rgba(255, 255, 255, 0.55)' };

// ── La cinta ─────────────────────────────────────────────────────────────────

/** El color de cada cinta: la tela, sus costuras y la punta (la de la negra es roja). */
export const beltColors: Record<Belt, { cloth: string; stitch: string; tip: string }> = {
  white: { cloth: '#FBFBFD', stitch: 'rgba(0, 0, 0, 0.12)', tip: '#17171A' },
  blue: { cloth: '#1F5FD0', stitch: 'rgba(255, 255, 255, 0.2)', tip: '#111114' },
  purple: { cloth: '#6A3FB5', stitch: 'rgba(255, 255, 255, 0.2)', tip: '#111114' },
  brown: { cloth: '#6F4426', stitch: 'rgba(255, 255, 255, 0.18)', tip: '#111114' },
  black: { cloth: '#17171A', stitch: 'rgba(255, 255, 255, 0.16)', tip: '#B31525' },
};

// ── Letra, espacios y formas ─────────────────────────────────────────────────

// Inter para todo. Se carga en _layout.tsx. En Android cada peso es su propia familia: nunca se combina fontFamily con fontWeight.
export const font = {
  text: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_600SemiBold',
  heavy: 'Inter_700Bold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 40 };
/** Esquinas: campos y filas, bloques agrupados, hojas y menús, y cápsula. */
export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };
export const hairline = StyleSheet.hairlineWidth;
/** Lo que ocupa la barra flotante, para que el final de cada pestaña no quede tapado. */
/** `room`: lo que tapa la barra. `live`: lo que suma «Seguir» cuando hay un entreno empezado. */
export const TAB_BAR = { height: 62, gap: 14, room: 108, live: 68 };

/** Escala de texto de iOS, sin color: cada estilo agrega el suyo. */
export const type = {
  large: { fontFamily: font.heavy, fontSize: 34, lineHeight: 41, letterSpacing: -0.9 },
  title: { fontFamily: font.heavy, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  heading: { fontFamily: font.heavy, fontSize: 22, lineHeight: 28, letterSpacing: -0.55 },
  headline: { fontFamily: font.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.35 },
  body: { fontFamily: font.text, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  callout: { fontFamily: font.text, fontSize: 16, lineHeight: 21, letterSpacing: -0.25 },
  sub: { fontFamily: font.text, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  /** Encabezado de una sección o de una lista. */
  label: { fontFamily: font.bold, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  small: { fontFamily: font.text, fontSize: 13, lineHeight: 18, letterSpacing: -0.1 },
  caption: { fontFamily: font.bold, fontSize: 12, lineHeight: 15 },
  data: { fontFamily: font.medium, fontSize: 17, letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

/** Resorte suave, sin rebote: el único movimiento de la app. Para withSpring de reanimated. */
export const SPRING = { duration: 520, dampingRatio: 1 };

/** Lo que acepta StyleSheet.create. RN 0.88 ya no exporta NamedStyles. */
type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * Estilos con los colores del tema: se arman una vez por modo (claro y oscuro) y el hook devuelve el que toca.
 *   const useStyles = makeStyles((t) => ({ screen: { backgroundColor: t.color.bg } }));
 *   const styles = useStyles();
 * El `& Styles` es el mismo truco de StyleSheet.create: da el tipo esperado a cada estilo para que 'row' siga
 * siendo 'row' y no se ensanche a string.
 */
export function makeStyles<T extends Styles>(build: (t: Theme) => T & Styles): () => Readonly<T> {
  const sheets: Partial<Record<Scheme, Readonly<T>>> = {};
  return function useStyles() {
    const theme = useTheme();
    return (sheets[theme.scheme] ??= StyleSheet.create(build(theme)));
  };
}
