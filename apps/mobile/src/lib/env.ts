// Las variables públicas de Supabase, limpias. Fuera de supabase.ts para poder probarlas sin cargar el cliente.

/** La URL del proyecto si de verdad es una URL https; si no, undefined. */
export function cleanUrl(raw: string | undefined): string | undefined {
  const s = raw?.trim();
  if (!s || /\s/.test(s)) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && u.hostname.includes('.') ? s.replace(/\/+$/, '') : undefined;
  } catch {
    return undefined;
  }
}

/** La llave publicable sin espacios ni saltos de línea alrededor; undefined si queda vacía o trae espacios en medio. */
export function cleanKey(raw: string | undefined): string | undefined {
  const s = raw?.trim();
  return s && !/\s/.test(s) ? s : undefined;
}
