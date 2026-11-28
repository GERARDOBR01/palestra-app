// Tu foto de perfil: la eliges de tu galería (el selector de fotos de Android, sin pedir permiso de archivos) y se copia
// a la carpeta de la app. No sube a la nube: es tuya y se queda en este teléfono.
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

/** Elige y recorta en cuadrado; devuelve dónde quedó, o null si cancelaste. */
export async function pickAvatar(userId: string): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
  const asset = r.canceled ? null : r.assets[0];
  if (!asset) return null;
  // Un nombre nuevo cada vez: la imagen en pantalla no se queda con la foto anterior guardada en memoria.
  const dest = new File(Paths.document, `perfil-${userId}-${Date.now()}.jpg`);
  new File(asset.uri).copy(dest);
  return dest.uri;
}

/** Borra la foto anterior; si ya no está, no pasa nada. */
export function removeAvatar(uri: string | null) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Ya no estaba.
  }
}
