import { describe, expect, it } from 'vitest';

import { parseWithFallback } from './fallback';
import { ProviderError, type GymParser, type ParseContext } from './types';

const GOOD = { exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }] }] };

function brain(name: string, answers: (unknown | Error | 'slow')[]): GymParser & { calls: number } {
  const b = {
    name,
    calls: 0,
    async parseText() {
      const a = answers[Math.min(b.calls++, answers.length - 1)];
      if (a instanceof Error) throw a;
      if (a === 'slow') return new Promise(() => {});
      return a;
    },
  };
  return b;
}

describe('parseWithFallback', () => {
  it('pasa lo que se sabe de quien habla a cada cerebro', async () => {
    const seen: (ParseContext | undefined)[] = [];
    const spy = (name: string, answer: unknown): GymParser => ({
      name,
      async parseText(_t, context) {
        seen.push(context);
        if (answer instanceof Error) throw answer;
        return answer;
      },
    });
    const context = { aliases: [{ term: 'la de gerardo', exercise_id: 'lat_pulldown' }] };
    await parseWithFallback([spy('a', new Error('caído')), spy('b', GOOD)], 'banca', { context });
    expect(seen).toEqual([context, context, context]);
  });

  it('si el primero responde bien, no hay respaldo', async () => {
    const a = brain('a', [GOOD]);
    const r = await parseWithFallback([a, brain('b', [GOOD])], 'banca');
    expect(r.ok && r.brain).toBe('a');
    expect(r.ok && r.fallbackReason).toBeNull();
    expect(a.calls).toBe(1);
  });

  it('reintenta el primero una vez y luego pasa al respaldo, diciendo por qué', async () => {
    const a = brain('a', [new ProviderError('upstream request failed', 502), { exercises: 'banca' }]);
    const b = brain('b', [GOOD]);
    const r = await parseWithFallback([a, b], 'banca');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.brain).toBe('b');
    expect(a.calls).toBe(2);
    expect(r.fallbackReason).toContain('upstream request failed');
    expect(r.fallbackReason).toContain('registro inválido');
    expect(r.attempts).toHaveLength(3);
  });

  it('un cerebro que tarda demasiado cuenta como fallo', async () => {
    const r = await parseWithFallback([brain('lento', ['slow']), brain('b', [GOOD])], 'banca', { timeoutMs: 20, firstBrainTries: 1 });
    expect(r.ok && r.brain).toBe('b');
    expect(r.ok && r.fallbackReason).toContain('tardó');
  });

  it('un registro con texto en bucle no se acepta', async () => {
    const loop = { exercises: [], unknown: [{ text: 'hack '.repeat(40) }] };
    const r = await parseWithFallback([brain('a', [loop]), brain('b', [GOOD])], 'hack');
    expect(r.ok && r.brain).toBe('b');
  });

  it('si todos fallan, devuelve ok: false con el motivo de cada uno', async () => {
    const r = await parseWithFallback([brain('a', [new Error('x')]), brain('b', [new Error('y')])], 'banca');
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.attempts).toHaveLength(3);
    expect(r.reason).toContain('b: y');
  });
});
