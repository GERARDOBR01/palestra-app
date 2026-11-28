// Tu cinta, de lado a lado de la pantalla: la tela con sus costuras y la punta.
import { BELT_NAME, type Belt } from '@palestra/core';
import { View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';

import { beltColors, light, makeStyles, shade } from '@/theme';

const TALL = 68;
const STITCHES = 6;

export function BeltBand({ belt }: { belt: Belt }) {
  const styles = useStyles();
  const c = beltColors[belt];
  return (
    <View style={styles.band} accessible accessibilityRole="image" accessibilityLabel={`Cinta ${BELT_NAME[belt].toLowerCase()}`}>
      <Svg width="100%" height={TALL}>
        <Defs>
          <LinearGradient id="luz" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={light} stopOpacity="0.28" />
            <Stop offset="0.3" stopColor={light} stopOpacity="0" />
            <Stop offset="0.64" stopColor={shade} stopOpacity="0" />
            <Stop offset="1" stopColor={shade} stopOpacity="0.14" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={TALL} fill={c.cloth} />
        {Array.from({ length: STITCHES }, (_, k) => (
          <Line key={k} x1="0" x2="100%" y1={14 + k * 8} y2={14 + k * 8} stroke={c.stitch} strokeWidth={1} />
        ))}
        <Rect x="62%" width="26%" height={TALL} fill={c.tip} />
        <Rect width="100%" height={TALL} fill="url(#luz)" />
      </Svg>
    </View>
  );
}

const useStyles = makeStyles(({ color, scheme }) => ({
  band: {
    height: TALL,
    backgroundColor: color.cell,
    shadowColor: color.shadow,
    shadowOpacity: scheme === 'light' ? 0.14 : 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
}));
