// Tocar un ejercicio en la hoja o en la lista (decisión 0014): así aprende la app de ti, sin preguntarte nada sola.
//   Cambiar      → los parecidos (ExercisePicker), solo por hoy. Lo que repites pesa solo en las siguientes rutinas.
//   Me duele     → eliges dónde; se anota el dolor (como en Dolores) y hoy entra uno que no lo cargue.
//   No me gusta  → hoy entra un parecido y no vuelve a salir; se deshace en Tú.
//   Quitar hoy   → fuera de la rutina de hoy, nada más.
//   Cómo se hace → la ficha del libro (app/ejercicio/[id].tsx), si es del catálogo.
// En la hoja sale como menú junto a la fila; desde la lista o el foco, como hoja desde abajo.
import { capitalize, catalogItem, exerciseName, JOINT, jointsOf } from '@palestra/core';
import type { Joint } from '@palestra/catalog';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { makeStyles, space, type, useTheme } from '@/theme';

import { Icon } from './Icon';
import { Menu, type Anchor, type MenuItem } from './Menu';
import { BottomSheet, Group, Muted } from './ui';

export type ExerciseAction = 'replace' | 'hurt' | 'dislike' | 'remove';

const ASK = '¿Dónde te duele? Se anota en Dolores y la rutina aparta lo que carga esa zona.';

export function ExerciseActions({
  exerciseId,
  anchor = null,
  preview,
  onAction,
  onClose,
}: {
  /** El ejercicio tocado, o null si está cerrado. */
  exerciseId: string | null;
  /** Dónde está su fila. Sin esto, sale desde abajo. */
  anchor?: Anchor | null;
  /** La fila tocada, para verla levantada. */
  preview?: ReactNode;
  /** En «Me duele», `joint` dice dónde. */
  onAction: (action: ExerciseAction, joint?: Joint) => void;
  onClose: () => void;
}) {
  const styles = useStyles();
  const { color } = useTheme();
  const [askJoint, setAskJoint] = useState(false);
  const joints = exerciseId ? jointsOf(exerciseId) : [];

  function close() {
    setAskJoint(false);
    onClose();
  }

  function act(action: ExerciseAction, joint?: Joint) {
    setAskJoint(false);
    onAction(action, joint);
  }

  // Si el ejercicio no dice qué carga (uno propio), «Me duele» lo cambia sin preguntar dónde.
  const hurt = () => (joints.length === 1 ? act('hurt', joints[0]) : joints.length ? setAskJoint(true) : act('hurt'));

  const items: MenuItem[] = askJoint
    ? joints.map((j) => ({ label: capitalize(JOINT[j].name), onPress: () => act('hurt', j) }))
    : [
        { icon: 'swap', label: 'Cambiar', help: 'Por uno parecido, solo hoy.', onPress: () => act('replace') },
        { icon: 'hurt', label: 'Me duele', help: 'Lo cambio por uno que no cargue esa zona.', onPress: hurt },
        { icon: 'nope', label: 'No me gusta', help: 'Lo cambio y no vuelve a salir. Se deshace en Tú.', onPress: () => act('dislike') },
        { icon: 'minus', label: 'Quitar hoy', help: 'Solo de la rutina de hoy.', danger: true, onPress: () => act('remove') },
      ];
  // La ficha va arriba: en el gym es lo primero que se busca. Lo propio no tiene.
  if (!askJoint && exerciseId && catalogItem(exerciseId)) {
    items.unshift({
      icon: 'book',
      label: 'Cómo se hace',
      help: 'Los pasos, qué evitar y tus marcas.',
      onPress: () => {
        close();
        router.push({ pathname: '/ejercicio/[id]', params: { id: exerciseId } });
      },
    });
  }

  if (anchor) return <Menu visible={exerciseId !== null} anchor={anchor} items={items} preview={preview} {...(askJoint ? { note: ASK } : {})} onClose={close} />;

  return (
    <BottomSheet visible={exerciseId !== null} title={exerciseId ? exerciseName(exerciseId) : ''} onClose={close}>
      {askJoint && <Muted style={styles.note}>{ASK}</Muted>}
      <Group inset={askJoint ? space.lg : 56}>
        {items.map((i) => (
          <Pressable key={i.label} accessibilityRole="button" onPress={i.onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            {i.icon && <Icon name={i.icon} color={i.danger ? color.danger : color.text} size={23} width={1.9} />}
            <View style={styles.text}>
              <Text style={[styles.label, i.danger && { color: color.danger }]}>{i.label}</Text>
              {i.help ? <Text style={styles.help}>{i.help}</Text> : null}
            </View>
          </Pressable>
        ))}
      </Group>
    </BottomSheet>
  );
}

const useStyles = makeStyles(({ color }) => ({
  note: { paddingHorizontal: space.sm },
  row: { minHeight: 54, paddingHorizontal: space.lg + 2, paddingVertical: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md + 2 },
  pressed: { backgroundColor: color.fillPressed },
  text: { flex: 1 },
  label: { ...type.body, lineHeight: 22, color: color.text },
  help: { ...type.small, color: color.muted },
}));
