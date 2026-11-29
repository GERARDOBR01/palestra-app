// La persona del día (decisión 0023): un pictograma sobre el disco, en el estilo que elijas en Tú.
// - Atardecer: siluetas tinta con luz de borde contra un cielo de atardecer, con sol, franjas y grano.
// - Emblema: la figura en blanco sobre el disco con el color de qué tan cerca está el tapete.
// Las poses son datos (figures/pictos.ts) y cada hueso se rellena con músculo (figures/shapes.ts). Se pintan en la misma
// caja de 390 × 332 que los dibujos de antes, así nada se movió en las pantallas.
import type { Belt } from '@rolar/core';
import { memo, useId, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { FIGURE_BOX, type Pose } from '@/figures';
import { FLOOR, PICTOS, type Picto, type Seg } from '@/figures/pictos';
import { figureShapes } from '@/figures/shapes';
import { useArt, type Art } from '@/lib/prefs';
import { beltColors, pictoColors as C, type Tone } from '@/theme';

const ALT: Record<Pose, string> = {
  push: 'Una persona en press de banca, con la barra arriba',
  pull: 'Una persona hace una dominada',
  legs: 'Una persona en sentadilla, con la barra en la espalda',
  rest: 'Una persona sentada en la banca, descansando',
  bjj: 'Dos personas en kimono se agarran de pie',
};

/** La caja de 200 de los pictogramas, centrada y agrandada dentro de la de 390 × 332. */
const SCALE = 1.6;
const OX = (FIGURE_BOX.width - 200 * SCALE) / 2;
const OY = (FIGURE_BOX.height - 200 * SCALE) / 2;
/** Hacia dónde cae la luz de borde en el atardecer: arriba a la derecha, de donde viene el sol. */
const RIM: [number, number] = [1.6, -1.6];
/** La línea fina donde una parte pasa sobre otra (el brazo sobre el tronco): define el músculo sin volverlo maniquí. */
const CUT: [number, number] = [0.9, -0.9];

const shapes = (ds: string[], fill: string, key: string) => ds.map((d, k) => <Path key={`${key}${k}`} d={d} fill={fill} />);

/** Cada parte con su línea de luz tenue atrás, en orden: así se ve dónde termina el brazo y empieza el tronco. */
const layered = (ds: string[], fill: string, key: string) =>
  ds.map((d, k) => (
    <G key={`${key}${k}`}>
      <G transform={`translate(${CUT[0]} ${CUT[1]})`}>
        <Path d={d} fill={C.rim} fillOpacity={0.5} />
      </G>
      <Path d={d} fill={fill} />
    </G>
  ));

const lines = (segs: Seg[], stroke: string, key: string, opacity = 1, [dx, dy]: [number, number] = [0, 0]) =>
  segs.map(([x1, y1, x2, y2, w], k) => (
    <Line key={`${key}${k}`} x1={x1 + dx} y1={y1 + dy} x2={x2 + dx} y2={y2 + dy} stroke={stroke} strokeWidth={w} strokeOpacity={opacity} strokeLinecap="round" />
  ));

/** Banca y barra. */
function props(p: Picto, fill: string, key: string): ReactNode[] {
  const out: ReactNode[] = (p.rects ?? []).map(([x, y, w, h, r], k) => (
    <Rect key={`${key}r${k}`} x={x} y={y} width={w} height={h} rx={r} fill={fill} fillOpacity={p.faintProps ? 0.6 : 1} />
  ));
  if (p.bar) out.push(...lines([p.bar], fill, `${key}b`));
  return out;
}

/** El disco de pesas visto de lado: claro sobre el emblema, tinta con aro encendido en el atardecer. */
function plate(p: Picto, dark: boolean): ReactNode {
  if (!p.plate) return null;
  const [x, y, r] = p.plate;
  return dark ? (
    <G key="plate">
      <Circle cx={x} cy={y} r={r} fill={C.night} />
      <Circle cx={x} cy={y} r={r * 0.7} fill="none" stroke={C.ember} strokeOpacity={0.6} strokeWidth={2} />
    </G>
  ) : (
    <G key="plate">
      <Circle cx={x} cy={y} r={r} fill={C.figure} fillOpacity={0.24} />
      <Circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={C.figure} strokeOpacity={0.45} strokeWidth={3} />
      <Circle cx={x} cy={y} r={r * 0.2} fill={C.figure} fillOpacity={0.85} />
    </G>
  );
}

/** La figura en claro: para el emblema, el sello y sobre un disco grande. */
export function lightFigure(pose: Pose, belt: Belt): ReactNode {
  const p = PICTOS[pose];
  const f = figureShapes(p);
  return (
    <>
      {props(p, C.figure, 'p')}
      {plate(p, false)}
      {f.other && (
        <>
          {shapes(f.other, C.ink, 'o')}
          {p.other && lines([p.other.belt], C.figure, 'ob', 0.7)}
        </>
      )}
      <G opacity={0.55}>{shapes(f.back, C.figure, 'b')}</G>
      {shapes(f.front, C.figure, 'f')}
      {p.belt && lines([p.belt], belt === 'white' ? C.beltOnLight : beltColors[belt].cloth, 'c')}
    </>
  );
}

/** La escena del atardecer: cielo, sol con franjas, grano, horizonte y las siluetas con luz de borde. */
function sunset(pose: Pose, belt: Belt, id: string): ReactNode {
  const p = PICTOS[pose];
  const f = figureShapes(p);
  const everything = [...(f.other ?? []), ...f.back, ...f.front];
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.sky[0]} />
          <Stop offset="0.55" stopColor={C.sky[1]} />
          <Stop offset="1" stopColor={C.sky[2]} />
        </LinearGradient>
        <LinearGradient id={`${id}u`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={C.sun[0]} />
          <Stop offset="1" stopColor={C.sun[1]} />
        </LinearGradient>
        <Pattern id={`${id}g`} width={4} height={4} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={0.6} fill={C.grain} fillOpacity={0.1} />
        </Pattern>
        <ClipPath id={`${id}c`}>
          <Circle cx={100} cy={100} r={92} />
        </ClipPath>
      </Defs>
      <Circle cx={100} cy={100} r={92} fill={`url(#${id}s)`} />
      <G clipPath={`url(#${id}c)`}>
        <Circle cx={100} cy={126} r={48} fill={`url(#${id}u)`} />
        {[132, 140, 147, 153, 158].map((y, k) => (
          <Rect key={`st${k}`} x={40} y={y} width={120} height={2 + k * 0.8} fill={C.stripe} fillOpacity={0.85} />
        ))}
        <Rect x={0} y={0} width={200} height={200} fill={`url(#${id}g)`} />
        <Rect x={0} y={FLOOR} width={200} height={40} fill={C.night} />
        {props(p, C.night, 'p')}
        {plate(p, true)}
        <G transform={`translate(${RIM[0]} ${RIM[1]})`}>{shapes(everything, C.rim, 'r')}</G>
        {f.other && layered(f.other, C.nightSoft, 'o')}
        {p.other && lines([p.other.belt], C.figure, 'ob', 0.5)}
        {layered(f.back, C.nightSoft, 'b')}
        {layered(f.front, C.night, 'f')}
        {p.belt && lines([p.belt], beltColors[belt].cloth, 'c', belt === 'black' ? 0.9 : 0.8)}
      </G>
      <Circle cx={100} cy={100} r={92} fill="none" stroke={C.figure} strokeOpacity={0.18} strokeWidth={2} />
    </>
  );
}

/** El emblema: el disco del tapete con aro interior, grano y la figura en blanco. */
function emblem(pose: Pose, tone: Tone, belt: Belt, id: string): ReactNode {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}d`} x1="0.3" y1="0" x2="0.7" y2="1">
          <Stop offset="0" stopColor={tone.from} />
          <Stop offset="1" stopColor={tone.to} />
        </LinearGradient>
        <Pattern id={`${id}g`} width={4} height={4} patternUnits="userSpaceOnUse">
          <Circle cx={1} cy={1} r={0.6} fill={C.grain} fillOpacity={0.08} />
        </Pattern>
        <ClipPath id={`${id}c`}>
          <Circle cx={100} cy={100} r={92} />
        </ClipPath>
      </Defs>
      <Circle cx={100} cy={100} r={92} fill={`url(#${id}d)`} />
      <Circle cx={100} cy={100} r={80} fill="none" stroke={C.figure} strokeOpacity={0.14} strokeWidth={2} />
      <G clipPath={`url(#${id}c)`}>
        <Rect x={0} y={0} width={200} height={200} fill={`url(#${id}g)`} />
        <Line x1={0} y1={FLOOR} x2={200} y2={FLOOR} stroke={C.figure} strokeOpacity={0.35} strokeWidth={2} />
        {lightFigure(pose, belt)}
      </G>
    </>
  );
}

export const Persona = memo(function Persona({
  pose,
  tone,
  width,
  belt = 'white',
  ghost,
  style,
}: {
  pose: Pose;
  tone: Tone;
  width: number;
  /** El color de tu cinta, en jiu jitsu. */
  belt?: Belt;
  /** Ya no se usa: los pictogramas llevan su piso. Se queda para no tocar a quien lo pasa. */
  shadow?: boolean;
  /** Sobre un disco grande que ya está pintado: solo la figura, en claro. */
  ghost?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const art: Art = useArt();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={style} accessible accessibilityRole="image" accessibilityLabel={ALT[pose]}>
      <Svg width={width} height={(width * FIGURE_BOX.height) / FIGURE_BOX.width} viewBox={`0 0 ${FIGURE_BOX.width} ${FIGURE_BOX.height}`}>
        {/* El halo detrás del disco: que no se vea plano. Cálido en el atardecer, del color del tapete en el emblema. */}
        {ghost ? null : (
          <>
            <Defs>
              <RadialGradient id={`${id}h`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0.55" stopColor={art === 'atardecer' ? C.ember : tone.to} stopOpacity={0.28} />
                <Stop offset="1" stopColor={art === 'atardecer' ? C.ember : tone.to} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={FIGURE_BOX.width / 2} cy={FIGURE_BOX.height / 2} r={FIGURE_BOX.height / 2} fill={`url(#${id}h)`} />
          </>
        )}
        <G transform={`translate(${OX} ${OY}) scale(${SCALE})`}>
          {ghost ? lightFigure(pose, belt) : art === 'atardecer' ? sunset(pose, belt, id) : emblem(pose, tone, belt, id)}
        </G>
      </Svg>
    </View>
  );
});
