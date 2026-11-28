// Compartir una vista como imagen: se toma una foto de ella (react-native-view-shot) y se abre el menú del teléfono.
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Devuelve un texto si no se pudo; null si se abrió el menú. */
export async function shareView(ref: RefObject<ComponentRef<typeof View> | null>, title: string): Promise<string | null> {
  try {
    if (!ref.current || !(await Sharing.isAvailableAsync())) return 'Este teléfono no deja compartir desde aquí.';
    const uri = await captureRef(ref.current, { format: 'png', quality: 1, result: 'tmpfile' });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title, UTI: 'public.png' });
    return null;
  } catch {
    return 'No se pudo armar la imagen. Inténtalo otra vez.';
  }
}
