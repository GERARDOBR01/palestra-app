// El disco: de pesas en el gym, el círculo del tapete en jiu jitsu. Es lo único con color en cada pantalla (decisión 0015).
import { useId } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import type { Tone } from '@/theme';

/** `deep`: el degradado hondo, para cuando lleva texto blanco encima. */
export function Disc({ size, tone, deep, style }: { size: number; tone: Tone; deep?: boolean; style?: StyleProp<ViewStyle> }) {
  const id = useId();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={style} accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0.35" y1="0" x2="0.65" y2="1">
          <Stop offset="0" stopColor={deep ? tone.deep : tone.from} />
          <Stop offset="1" stopColor={tone.to} />
        </LinearGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
    </Svg>
  );
}
