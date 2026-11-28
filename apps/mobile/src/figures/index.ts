// Los dibujos: las personas son pictogramas (pictos.ts, decisión 0023) y el cuerpo por zonas de Tu cuerpo sale del cuerpo
// base de MakeHuman (recursos CC0), vuelto vector (tools/personas/README.md). Se lee al usarse, no al abrir la app.

/** Qué se dibuja: los tres días de gym, descanso y dos agarrados en kimono. Las poses están en pictos.ts. */
export type Pose = 'push' | 'pull' | 'legs' | 'rest' | 'bjj';

/** La caja donde va la persona del día (390 × 332): el pictograma va centrado adentro. */
export const FIGURE_BOX = { width: 390, height: 332 };

/** El cuerpo de frente y de espaldas, con el trazo de cada zona que se ve. En décimas de punto, caja de 190 × 350. */
export interface BodyView {
  sil: string;
  hair: string;
  shade: string;
  zones: Record<string, string>;
}
export const BODY_BOX = { width: 190, height: 350 };
export const bodyViews = () => require('./body.json') as Record<'front' | 'back', BodyView>;
