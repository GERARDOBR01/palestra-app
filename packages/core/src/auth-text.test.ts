import { describe, expect, it } from 'vitest';

import { authErrorText, needsConfirmation } from './auth-text';

describe('authErrorText', () => {
  it('traduce los códigos de Supabase Auth', () => {
    expect(authErrorText({ code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 })).toBe(
      'El correo o la contraseña no coinciden.',
    );
    expect(authErrorText({ code: 'user_already_exists', message: 'User already registered' })).toMatch(/^Ya hay una cuenta/);
    expect(authErrorText({ code: 'email_address_not_authorized', message: 'Email address "a@b.com" not authorized' })).toMatch(
      /no podemos mandar correos/,
    );
    expect(authErrorText({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded', status: 429 })).toMatch(/Espera un rato/);
  });

  it('sin código, lo deduce del mensaje', () => {
    expect(authErrorText({ message: 'Invalid login credentials' })).toBe('El correo o la contraseña no coinciden.');
    expect(authErrorText({ message: 'Email not confirmed' })).toMatch(/^Falta confirmar/);
    expect(authErrorText({ message: 'Password should be at least 6 characters.' })).toBe('La contraseña necesita 6 caracteres o más.');
    expect(authErrorText({ message: 'For security purposes, you can only request this after 42 seconds.', status: 429 })).toBe(
      'Espera 42 segundos y vuelve a intentar.',
    );
  });

  it('sin internet lo dice así, no con el error de fetch', () => {
    expect(authErrorText({ name: 'AuthRetryableFetchError', message: 'Network request failed', status: 0 })).toBe(
      'Sin conexión. Revisa tu internet y vuelve a intentar.',
    );
    expect(authErrorText({ message: 'TypeError: Failed to fetch' })).toMatch(/^Sin conexión/);
  });

  it('lo desconocido: el servidor caído, o el mensaje tal cual', () => {
    expect(authErrorText({ code: 'unexpected_failure', message: 'Internal error', status: 500 })).toMatch(/^El servidor/);
    expect(authErrorText({ code: 'algo_nuevo', message: 'Something new', status: 400 })).toBe('Something new');
    expect(authErrorText({})).toBe('Algo falló. Vuelve a intentar.');
  });
});

describe('needsConfirmation', () => {
  it('solo cuando falta confirmar el correo', () => {
    expect(needsConfirmation({ code: 'email_not_confirmed' })).toBe(true);
    expect(needsConfirmation({ message: 'Email not confirmed' })).toBe(true);
    expect(needsConfirmation({ code: 'invalid_credentials' })).toBe(false);
  });
});
