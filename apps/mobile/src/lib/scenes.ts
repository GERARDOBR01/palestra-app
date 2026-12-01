// Qué lugar sale hoy de cada tipo (decisión 0029): el teléfono recuerda el último que salió de cada tipo y, en un día
// nuevo, pasa al siguiente (nextScene, en packages/core). Así cada día de gym es otro lugar de gym, aunque en medio haya
// días de jiu jitsu o de descanso. Lo leen Hoy y cada monito (Persona), y todos ven el mismo.
import { localDate, nextScene, type SceneKind, type SceneTurn } from '@rolar/core';

import { SCENES, type Scene } from '@/figures/scenes';

import { readCache, writeCache } from './cache';

const key = (kind: SceneKind) => `escena:${kind}`;

/** El lugar de un tipo para hoy. La primera vez que se pide en un día, avanza al siguiente y lo recuerda. */
export function sceneFor(kind: SceneKind, today = localDate(new Date())): Scene {
  const options = SCENES.filter((s) => s.kind === kind);
  const last = readCache<SceneTurn>(key(kind))?.value ?? null;
  const turn = nextScene(last, today, options.length);
  // Pedirlo otra vez el mismo día no escribe nada: es seguro llamarlo al pintar.
  if (!last || last.date !== turn.date || last.index !== turn.index) writeCache(key(kind), turn);
  return options[turn.index]!;
}
