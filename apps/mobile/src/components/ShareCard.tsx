// La tarjeta de una sesión para compartir: la marca y qué hiciste. Sin ranking ni comparaciones.
import { capitalize, sessionCard, type Activity } from '@palestra/core';
import { useRef, useState, type ComponentRef } from 'react';
import { Text, View } from 'react-native';

import { shareView } from '@/lib/share';
import { hairline, makeStyles, radius, space, type } from '@/theme';

import { Button } from './ui';

export function ShareCard({ activity, today }: { activity: Activity; today: string }) {
  const styles = useStyles();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [error, setError] = useState<string | null>(null);
  const card = sessionCard(activity, today);
  return (
    <View style={styles.wrap}>
      <View ref={ref} collapsable={false} style={styles.slab}>
        <Text style={styles.brand}>Palestra</Text>
        <Text style={styles.title}>{card.title}</Text>
        <Text style={styles.date}>{capitalize(card.date)}</Text>
        {card.lines.length > 0 && (
          <View style={styles.lines}>
            {card.lines.map((l, k) => (
              <View key={k} style={styles.line}>
                <Text style={styles.name} numberOfLines={1}>
                  {l.name}
                </Text>
                <Text style={styles.sets}>{l.sets}</Text>
              </View>
            ))}
          </View>
        )}
        {card.footer && <Text style={styles.footer}>{card.footer}</Text>}
      </View>
      <Button variant="secondary" label="Compartir esta sesión" onPress={async () => setError(await shareView(ref, card.title))} />
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles(({ color }) => ({
  wrap: { gap: space.md },
  slab: { backgroundColor: color.bg, borderRadius: radius.lg, padding: space.xl, gap: space.sm, borderWidth: hairline, borderColor: color.line },
  brand: { ...type.label, color: color.accent },
  title: { ...type.heading, color: color.text, marginTop: space.sm },
  date: { ...type.small, color: color.muted },
  lines: { gap: space.sm, marginTop: space.md, paddingTop: space.md, borderTopWidth: hairline, borderTopColor: color.line },
  line: { gap: 2 },
  name: { ...type.headline, color: color.text },
  sets: { ...type.small, color: color.muted },
  footer: { ...type.label, color: color.accent, marginTop: space.md },
  error: { ...type.small, color: color.danger },
}));
