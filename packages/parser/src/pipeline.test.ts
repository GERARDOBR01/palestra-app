import { CATALOG_VERSION } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { isSilence, processRecording, toParseRow } from './pipeline';
import { PARSER_VERSION } from './prompt';
import type { GymParser, ParseContext, SpeechToText } from './types';

const GOOD = { exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }] }] };
const AUDIO = new Uint8Array([1, 2, 3]);

function ear(answer: string | Error): SpeechToText & { prompts: string[] } {
  const e = {
    name: 'oido-falso',
    prompts: [] as string[],
    async transcribe(_a: Uint8Array, _m: string, opts: { prompt: string }) {
      e.prompts.push(opts.prompt);
      if (answer instanceof Error) throw answer;
      return answer;
    },
  };
  return e;
}

function brain(name: string, answer: unknown | Error): GymParser & { calls: number; contexts: (ParseContext | undefined)[] } {
  const b = {
    name,
    calls: 0,
    contexts: [] as (ParseContext | undefined)[],
    async parseText(_t: string, context?: ParseContext) {
      b.calls++;
      b.contexts.push(context);
      if (answer instanceof Error) throw answer;
      return answer;
    },
  };
  return b;
}

describe('processRecording', () => {
  it('saca un registro anclado y dice quién respondió', async () => {
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear('press banca 80 kilos por 8')], brains: [brain('a', GOOD)] });
    expect(r.errors).toEqual([]);
    expect(r.transcript).toBe('press banca 80 kilos por 8');
    expect(r.parserName).toBe('a');
    expect(r.log?.exercises[0]?.exercise_id).toBe('bench_press');
    expect(r.raw).toEqual(GOOD);
    expect(r.parserVersion).toBe(PARSER_VERSION);
    expect(r.catalogVersion).toBe(CATALOG_VERSION);
  });

  it('el anclaje quita lo que no se dijo', async () => {
    const withRpe = { exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 9 }] }] };
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear('press banca 80 kilos por 8')], brains: [brain('a', withRpe)] });
    expect(r.log?.exercises[0]?.sets[0]?.rpe).toBeUndefined();
    expect(r.notes.length).toBeGreaterThan(0);
  });

  it('pasa al respaldo si el principal falla', async () => {
    const r = await processRecording({
      audio: AUDIO,
      mime: 'audio/m4a',
      ears: [ear('press banca 80 kilos por 8')],
      brains: [brain('a', new Error('caído')), brain('b', GOOD)],
    });
    expect(r.parserName).toBe('b');
    expect(r.fallbackReason).toBeTruthy();
    expect(r.attempts.map((a) => a.brain)).toEqual(['a', 'a', 'b']);
  });

  it('los alias del usuario llegan al oído, al cerebro y al anclaje', async () => {
    const e = ear('la maquina de gerardo 50 por 10');
    const pulldown = { exercises: [{ exercise_id: 'lat_pulldown', sets: [{ reps: 10, weight: 50, unit: 'kg' }] }] };
    const b = brain('a', pulldown);
    // Del más reciente al más antiguo.
    const aliases = [
      { term: 'la maquina de gerardo', exercise_id: 'lat_pulldown' },
      { term: 'el pec deck viejo', exercise_id: 'chest_fly' },
    ];
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [e], brains: [b], aliases });
    // En la pista del oído, lo más reciente va al final, que es lo que Whisper conserva.
    expect(e.prompts[0]!.endsWith('el pec deck viejo, la maquina de gerardo')).toBe(true);
    expect(b.contexts[0]).toEqual({ aliases });
    // Lo nombrado con un alias suyo no se vuelve a preguntar.
    expect(r.log?.exercises[0]?.confidence).toBeUndefined();
    expect(r.notes).toEqual([]);
  });

  it('sin alias, lo mismo queda como dudoso', async () => {
    const pulldown = { exercises: [{ exercise_id: 'lat_pulldown', sets: [{ reps: 10, weight: 50, unit: 'kg' }] }] };
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear('la maquina de gerardo 50 por 10')], brains: [brain('a', pulldown)] });
    expect(r.log?.exercises[0]?.confidence).toBe('doubtful');
  });

  it('con silencio no llama al cerebro', async () => {
    const b = brain('a', GOOD);
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear(' . ')], brains: [b] });
    expect(b.calls).toBe(0);
    expect(r.log).toBeNull();
    expect(r.errors).toEqual(['No se oyó nada en el audio.']);
  });

  it('si ningún oído responde, lo dice y no llama al cerebro', async () => {
    const b = brain('a', GOOD);
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear(new Error('HTTP 503'))], brains: [b] });
    expect(b.calls).toBe(0);
    expect(r.transcript).toBeNull();
    expect(r.errors[0]).toContain('HTTP 503');
  });

  it('pasa al oído de respaldo si el principal falla (p. ej., sin cuota)', async () => {
    const principal = { ...ear(new Error('sin cuota')), name: 'whisper' };
    const r = await processRecording({
      audio: AUDIO,
      mime: 'audio/m4a',
      ears: [principal, { ...ear('press banca 80 kilos por 8'), name: 'gemini' }],
      brains: [brain('a', GOOD)],
    });
    expect(r.sttProvider).toBe('gemini');
    expect(r.sttFallbackReason).toContain('sin cuota');
    expect(r.log).not.toBeNull();
  });

  it('si ningún cerebro responde, guarda los intentos y el error', async () => {
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear('press banca 80 por 8')], brains: [brain('a', 'no es json')] });
    expect(r.log).toBeNull();
    expect(r.attempts).toHaveLength(2);
    expect(r.errors[0]).toMatch(/Ningún cerebro/);
  });

  it('sin cerebros configurados no gasta el oído', async () => {
    const e = ear('press banca');
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [e], brains: [] });
    expect(e.prompts).toHaveLength(0);
    expect(r.errors).toHaveLength(1);
  });
});

describe('isSilence', () => {
  it('distingue silencio de algo dicho', () => {
    expect(isSilence('')).toBe(true);
    expect(isSilence(' ... ')).toBe(true);
    expect(isSilence('sí')).toBe(true);
    expect(isSilence('banca 80')).toBe(false);
  });
});

describe('toParseRow', () => {
  it('lleva todo lo necesario para la tabla parses', async () => {
    const r = await processRecording({ audio: AUDIO, mime: 'audio/m4a', ears: [ear('press banca 80 kilos por 8')], brains: [brain('a', GOOD)] });
    const row = toParseRow(r, { recordingId: 'rec-1', userId: 'user-1' });
    expect(row).toMatchObject({
      recording_id: 'rec-1',
      user_id: 'user-1',
      stt_provider: 'oido-falso',
      parser_name: 'a',
      parser_version: PARSER_VERSION,
      catalog_version: CATALOG_VERSION,
      raw_json: GOOD,
      errors: [],
    });
    expect(row.log_json?.exercises).toHaveLength(1);
    expect(row.duration_ms).toBeGreaterThanOrEqual(0);
  });
});
