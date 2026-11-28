// Tu cuerpo, de frente y de espaldas, con lo que traes cargado en color. Sin números: las palabras van debajo.
// Cada zona está fresca (sin color), recuperándose (claro) o cargada (lleno).
import { ZONE_NAME, ZONE_STATE_NAME, type Zone, type ZoneState } from '@palestra/core';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { BODY_BOX, bodyViews } from '@/figures';
import { makeStyles, space, useTheme } from '@/theme';

export function BodyMap({ zones, width = 150 }: { zones: { z: Zone; state: ZoneState }[]; width?: number }) {
  const styles = useStyles();
  const { color } = useTheme();
  const views = bodyViews();
  const said = zones.filter((z) => z.state !== 'fresh').map((z) => `${ZONE_NAME[z.z]}, ${ZONE_STATE_NAME[z.state].toLowerCase()}`);
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={said.length ? `Tu cuerpo: ${said.join('; ')}` : 'Tu cuerpo: todo fresco'}>
      {(['front', 'back'] as const).map((side) => (
        <Svg key={side} width={width} height={(width * BODY_BOX.height) / BODY_BOX.width} viewBox={`0 0 ${BODY_BOX.width} ${BODY_BOX.height}`}>
          <G scale={0.1}>
            <Path d={views[side].sil} fillRule="evenodd" fill={color.bodyBase} />
            {zones.map(({ z, state }) =>
              state !== 'fresh' && views[side].zones[z] ? (
                <Path key={z} d={views[side].zones[z]} fillRule="evenodd" fill={state === 'loaded' ? color.bodyFull : color.bodyMid} />
              ) : null,
            )}
            <Path d={views[side].hair} fillRule="evenodd" fill={color.bodyHair} />
            <Path d={views[side].shade} fillRule="evenodd" fill={color.bodyShade} />
          </G>
        </Svg>
      ))}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', justifyContent: 'center', gap: space.md, paddingVertical: space.sm },
}));
