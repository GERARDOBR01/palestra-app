import { describe, expect, it } from 'vitest';

import { cleanKey, cleanUrl } from './env';

describe('variables de Supabase', () => {
  it('acepta una URL https y le quita espacios y la diagonal final', () => {
    expect(cleanUrl('  https://abc.supabase.co/\n')).toBe('https://abc.supabase.co');
  });
  it('rechaza lo que no es una URL: la app abre y lo dice, no truena', () => {
    expect(cleanUrl('\r\n\r\nsb_publishable_abc\r\n')).toBeUndefined();
    expect(cleanUrl('https://abc.supabase.co\nsb_publishable_abc')).toBeUndefined();
    expect(cleanUrl('http://abc.supabase.co')).toBeUndefined();
    expect(cleanUrl('')).toBeUndefined();
    expect(cleanUrl(undefined)).toBeUndefined();
  });
  it('limpia la llave', () => {
    expect(cleanKey(' sb_publishable_abc\r\n')).toBe('sb_publishable_abc');
    expect(cleanKey('a b')).toBeUndefined();
    expect(cleanKey('   ')).toBeUndefined();
  });
});
