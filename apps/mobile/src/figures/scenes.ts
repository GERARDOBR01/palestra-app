// Generado por tools/escenas/build.mjs: no se edita a mano (decisión 0029).
// Los lugares de Hoy: escenas impresas en papel, sin personaje. El monito va encima, parado en `ground` y centrado en
// `x`, medidos en la caja de la escena (SCENE_BOX). Cuál sale hoy lo decide lib/scenes.ts (nextScene, en packages/core).
import type { SceneKind } from '@rolar/core';

export interface Scene {
  id: string;
  kind: SceneKind;
  name: string;
  ground: number;
  x: number;
  /** La imagen empaquetada en la app (lo que devuelve `require`). */
  image: number;
}

export const SCENE_BOX = { width: 390, height: 400 };

export const SCENES: readonly Scene[] = [
  { id: 'japon', kind: 'bjj', name: 'Japón', ground: 368, x: 196, image: require('../../assets/escenas/japon.webp') },
  { id: 'brasil', kind: 'bjj', name: 'Brasil', ground: 368, x: 200, image: require('../../assets/escenas/brasil.webp') },
  { id: 'california', kind: 'bjj', name: 'California', ground: 366, x: 118, image: require('../../assets/escenas/california.webp') },
  { id: 'playa', kind: 'gym', name: 'Playa', ground: 372, x: 200, image: require('../../assets/escenas/playa.webp') },
  { id: 'miami', kind: 'gym', name: 'Miami', ground: 370, x: 214, image: require('../../assets/escenas/miami.webp') },
  { id: 'azotea', kind: 'gym', name: 'Azotea', ground: 372, x: 196, image: require('../../assets/escenas/azotea.webp') },
  { id: 'lago', kind: 'rest', name: 'Lago', ground: 370, x: 160, image: require('../../assets/escenas/lago.webp') },
  { id: 'hamaca', kind: 'rest', name: 'Hamaca', ground: 372, x: 210, image: require('../../assets/escenas/hamaca.webp') },
];

/** El atardecer en un disco, para el estilo «Atardecer»: cuadrado de `size`. */
export const SUNSET = { size: 300, ground: 236, x: 150, image: require('../../assets/escenas/atardecer.webp') as number };
