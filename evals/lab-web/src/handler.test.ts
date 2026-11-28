import { describe, expect, it } from 'vitest';

import { speechPrompt, workersAiParser } from '@palestra/parser';

import { vocabVariants } from '../../src/lab-variants';
import { handle, WHISPER_MODEL, type AiLike, type KvLike } from './handler';

function fakeKv(): KvLike & { store: Map<string, { value: ArrayBuffer; metadata: unknown; ttl?: number }> } {
  const store = new Map<string, { value: ArrayBuffer; metadata: unknown; ttl?: number }>();
  return {
    store,
    async get(key) {
      return store.get(key)?.value ?? null;
    },
    async getWithMetadata<M>(key: string) {
      const v = store.get(key);
      return { value: v?.value ?? null, metadata: (v?.metadata as M) ?? null };
    },
    async put(key, value, opts) {
      store.set(key, { value, metadata: opts?.metadata, ttl: opts?.expirationTtl });
    },
    async list<M>({ prefix }: { prefix: string }) {
      const keys = [...store.entries()].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata as M }));
      return { keys, list_complete: true };
    },
  };
}

const BRAIN_MODEL = '@cf/openai/gpt-oss-120b';
const BRAIN = 'cloudflare:openai/gpt-oss-120b';
const set80 = { reps: 8, weight: 80, unit: 'kg' };
const BANCA_4X8 = { exercises: [{ exercise_id: 'bench_press', sets: [set80, set80, set80, set80] }] };

// `brainSays` es lo que responde el modelo de lenguaje; el resto de llamadas son a Whisper.
function setup(text = 'hoy pecho banca 4 de 8 con 80 kilos', brainSays: unknown = BANCA_4X8) {
  const calls: { model: string; input: Record<string, unknown> }[] = [];
  const ai: AiLike = {
    async run(model, input) {
      calls.push({ model, input });
      if (model === BRAIN_MODEL) return { choices: [{ message: { content: JSON.stringify(brainSays) } }] };
      return { text, transcription_info: { duration: 3.2 } };
    },
  };
  const kv = fakeKv();
  const deps = { ai, kv, brains: [workersAiParser(ai, BRAIN_MODEL)], labKey: 'clave-de-prueba' };
  const call = (path: string, init: RequestInit = {}, key = 'clave-de-prueba') =>
    handle(new Request(`https://lab.test${path}`, { ...init, headers: { 'x-lab-key': key, ...(init.headers ?? {}) } }), deps);
  const upload = async () => {
    const res = await call('/api/audio', { method: 'POST', headers: { 'content-type': 'audio/webm;codecs=opus' }, body: new Uint8Array([1, 2, 3]) });
    return ((await res.json()) as { audioId: string }).audioId;
  };
  const post = (path: string, body: unknown) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { calls, kv, call, upload, post };
}

describe('lab-web handler', () => {
  it('sin clave o con clave mala responde 401 y no toca nada', async () => {
    const { call, calls } = setup();
    expect((await call('/api/config', {}, '')).status).toBe(401);
    expect((await call('/api/config', {}, 'otra-clave-de-prueba')).status).toBe(401);
    expect(calls).toHaveLength(0);
  });

  it('rechaza formatos que no son audio', async () => {
    const { call } = setup();
    const res = await call('/api/audio', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' });
    expect(res.status).toBe(415);
  });

  it('el audio temporal vence en una hora', async () => {
    const { upload, kv } = setup();
    const id = await upload();
    expect(kv.store.get(`tmp:${id}`)?.ttl).toBe(3600);
  });

  it('manda a Workers AI el initial_prompt exacto de la variante D, la de producción, y mide con wer.ts', async () => {
    const { upload, post, calls } = setup();
    const audioId = await upload();
    const res = await post('/api/run', {
      audioId,
      ear: 'cf:whisper-large-v3-turbo',
      variant: 'D',
      reference: 'hoy pecho, banca 4 de 8 con 80 kilos',
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { text: string; score: { wer: number } };
    expect(body.score.wer).toBe(0);
    expect(calls[0]!.model).toBe(WHISPER_MODEL);
    expect(calls[0]!.input).toMatchObject({ language: 'es', vad_filter: true, audio: 'AQID' });
    expect(calls[0]!.input.initial_prompt).toBe(speechPrompt());
    expect(vocabVariants().variants.find((v) => v.id === 'D')!.prompt).toBe(speechPrompt());
  });

  it('la variante A no manda initial_prompt', async () => {
    const { upload, post, calls } = setup();
    await post('/api/run', { audioId: await upload(), ear: 'cf:whisper-large-v3-turbo', variant: 'A' });
    expect(calls[0]!.input).not.toHaveProperty('initial_prompt');
  });

  it('guarda con nombre válido, rechaza nombres raros y no pisa uno existente sin permiso', async () => {
    const { upload, post, kv, call } = setup();
    const audioId = await upload();
    expect((await post('/api/save', { audioId, target: '../x' })).status).toBe(400);
    expect((await post('/api/save', { audioId, target: 'libre-001' })).status).toBe(400); // falta el texto
    expect((await post('/api/save', { audioId, target: 'gym-001' })).status).toBe(200);
    expect((await post('/api/save', { audioId, target: 'gym-001' })).status).toBe(409);
    expect((await post('/api/save', { audioId, target: 'gym-001', overwrite: true })).status).toBe(200);
    expect(kv.store.get('audio:gym-001')?.metadata).toMatchObject({ mime: 'audio/webm', ext: '.webm', reference: null });

    const config = (await (await call('/api/config')).json()) as { targets: { id: string; saved: string | null }[] };
    expect(config.targets.find((t) => t.id === 'gym-001')!.saved).toBe('gym-001.webm');
  });

  it('un error de Workers AI llega a la página como 502 con su mensaje', async () => {
    const kv = fakeKv();
    const deps = { ai: { run: () => Promise.reject(new Error('cuota agotada')) }, kv, brains: [], labKey: 'k' };
    const req = (path: string, init: RequestInit) => handle(new Request(`https://lab.test${path}`, { ...init, headers: { 'x-lab-key': 'k', ...(init.headers ?? {}) } }), deps);
    const up = await req('/api/audio', { method: 'POST', headers: { 'content-type': 'audio/ogg' }, body: new Uint8Array([1]) });
    const { audioId } = (await up.json()) as { audioId: string };
    const res = await req('/api/run', { method: 'POST', body: JSON.stringify({ audioId, ear: 'cf:whisper-large-v3-turbo', variant: 'A' }) });
    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toContain('cuota agotada');
  });

  it('interpreta lo que oyó y lo compara con el registro del caso', async () => {
    const { post, calls } = setup();
    const res = await post('/api/parse', { text: 'hoy pecho banca 4 de 8 con 80 kilos', brain: BRAIN, target: 'gym-001' });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { log: unknown; against: string; score: { perfect: boolean } };
    expect(body.against).toBe('case');
    expect(body.score.perfect).toBe(true);
    expect(calls[0]!.model).toBe(BRAIN_MODEL);
    expect(JSON.stringify(calls[0]!.input.messages)).toContain('hoy pecho banca 4 de 8 con 80 kilos');
  });

  it('un número mal oído sale como diferencia, aunque el registro sea válido', async () => {
    const set18 = { ...set80, weight: 18 };
    const { post } = setup('x', { exercises: [{ exercise_id: 'bench_press', sets: [set18, set18, set18, set18] }] });
    const body = (await (await post('/api/parse', { text: 'banca 4 de 8 con 18 kilos', brain: BRAIN, target: 'gym-001' })).json()) as {
      score: { perfect: boolean; diffs: string[] };
    };
    expect(body.score.perfect).toBe(false);
    expect(body.score.diffs[0]).toContain('bench_press');
  });

  it('sin caso, compara con el registro que manda la página, y un id inventado no tira el resto', async () => {
    const { post } = setup('x', { exercises: [...BANCA_4X8.exercises, { exercise_id: 'press_inventado', sets: [] }] });
    const res = await post('/api/parse', { text: 'banca 4 de 8 con 80', brain: BRAIN, against: { source: 'corrected', log: BANCA_4X8 } });
    const body = (await res.json()) as { log: { exercises: unknown[]; unknown: unknown[] }; warnings: string[]; against: string; score: { perfect: boolean } };
    expect(body.log.exercises).toHaveLength(1);
    expect(body.log.unknown).toHaveLength(1);
    expect(body.warnings).toHaveLength(1);
    expect(body.against).toBe('corrected');
    expect(body.score.perfect).toBe(false); // sobra un desconocido

    const rescored = await post('/api/score', { against: { source: 'corrected', log: BANCA_4X8 }, log: BANCA_4X8 });
    expect(((await rescored.json()) as { score: { perfect: boolean } }).score.perfect).toBe(true);
  });

  it('rechaza un registro de comparación inválido, un cerebro desconocido y un texto vacío', async () => {
    const { post, calls } = setup();
    const bad = { source: 'corrected', log: { exercises: [{ exercise_id: 'no_existe', sets: [] }] } };
    expect((await post('/api/parse', { text: 'banca', brain: BRAIN, against: bad })).status).toBe(400);
    expect((await post('/api/parse', { text: 'banca', brain: 'otro' })).status).toBe(400);
    expect((await post('/api/parse', { text: '  ', brain: BRAIN })).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('si el cerebro falla o responde basura, la página recibe el error y no un 500', async () => {
    const { post } = setup('x', { ejercicios: 'banca' });
    const body = (await (await post('/api/parse', { text: 'banca', brain: BRAIN })).json()) as { log: unknown; errors: string[] };
    expect(body.log).toBeNull();
    expect(body.errors.length).toBeGreaterThan(0);
  });

  it('si el cerebro se traba, reintenta y lo dice', async () => {
    let n = 0;
    const kv = fakeKv();
    const ai: AiLike = {
      async run() {
        n++;
        return { choices: [{ message: { content: n === 1 ? '!'.repeat(300) : JSON.stringify(BANCA_4X8) } }] };
      },
    };
    const res = await handle(
      new Request('https://lab.test/api/parse', {
        method: 'POST',
        headers: { 'x-lab-key': 'k' },
        body: JSON.stringify({ text: 'hoy pecho banca 4 de 8 con 80 kilos', target: 'gym-001' }),
      }),
      { ai, kv, brains: [workersAiParser(ai, BRAIN_MODEL)], labKey: 'k' },
    );
    const body = (await res.json()) as { fallback: string; outcome: string; attempts: unknown[] };
    expect(n).toBe(2);
    expect(body.attempts).toHaveLength(2);
    expect(body.fallback).toContain('se trabó');
    expect(body.outcome).toBe('perfect');
  });

  it('lo que no se dijo se quita y queda como pregunta', async () => {
    const pyramid = { exercises: [{ exercise_id: 'bench_press', sets: [{ weight: 60, unit: 'kg', rpe: 10 }] }] };
    const { post } = setup('x', pyramid);
    const body = (await (await post('/api/parse', { text: 'banca, 60 por 10', brain: BRAIN })).json()) as {
      log: { exercises: { sets: unknown[]; confidence?: string }[] };
      notes: string[];
    };
    expect(body.log.exercises[0]!.sets).toEqual([{ weight: 60, unit: 'kg' }]);
    expect(body.log.exercises[0]!.confidence).toBe('doubtful');
    expect(body.notes.join(' ')).toContain('RPE');
  });

  it('el día a día: después de los 15 hay nombres nuevos, y lo guardado aparece en la lista', async () => {
    const { upload, post, call } = setup();
    type Config = { nextDaily: string; targets: { id: string; base: boolean; saved: string | null }[] };
    const before = (await (await call('/api/config')).json()) as Config;
    expect(before.nextDaily).toBe('libre-006');
    expect(before.targets.every((t) => t.base)).toBe(true);
    const audioId = await upload();
    expect((await post('/api/save', { audioId, target: 'libre-006', reference: 'banca 1 de 8 con 80' })).status).toBe(200);
    const after = (await (await call('/api/config')).json()) as Config;
    expect(after.nextDaily).toBe('libre-007');
    expect(after.targets.at(-1)).toMatchObject({ id: 'libre-006', base: false, saved: 'libre-006.webm' });
  });

  it('un audio libre se guarda con su registro correcto, y lab:pull puede bajarlo todo', async () => {
    const { upload, post, call } = setup();
    const audioId = await upload();
    const badExpected = { exercises: [{ exercise_id: 'no_existe', sets: [] }] };
    expect((await post('/api/save', { audioId, target: 'libre-001', reference: 'banca 4 de 8 con 80', expected: badExpected })).status).toBe(400);
    expect((await post('/api/save', { audioId, target: 'libre-001', reference: 'banca 4 de 8 con 80', expected: BANCA_4X8 })).status).toBe(200);

    const config = (await (await call('/api/config')).json()) as { brains: { id: string }[]; targets: { id: string; expected: unknown }[] };
    expect(config.brains).toEqual([{ id: BRAIN, label: BRAIN }]);
    expect(config.targets.find((t) => t.id === 'libre-001')!.expected).toEqual({ ...BANCA_4X8, unknown: [] });
    expect(config.targets.find((t) => t.id === 'gym-001')!.expected).toBeTruthy();

    const { saved } = (await (await call('/api/saved')).json()) as { saved: Record<string, unknown>[] };
    expect(saved).toEqual([expect.objectContaining({ target: 'libre-001', ext: '.webm', reference: 'banca 4 de 8 con 80', expected: { ...BANCA_4X8, unknown: [] } })]);
    const audio = await call('/api/saved/libre-001');
    expect(audio.headers.get('content-type')).toBe('audio/webm');
    expect(new Uint8Array(await audio.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect((await call('/api/saved/libre-002')).status).toBe(404);
  });
});
