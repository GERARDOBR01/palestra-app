import { parseModelJson } from '../json';
import { gymLogJsonSchema, gymSystemPrompt } from '../prompt';
import { ProviderError, type GymParser, type JsonBrain } from '../types';

/** Lo mínimo del binding de Workers AI (`env.AI`) que hace falta, para poder probarlo sin Cloudflare. */
export interface WorkersAi {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface CloudflareModelOptions {
  /**
   * Solo modelos que razonan con la API tipo Responses (GPT-OSS). Menos razonamiento es más rápido, gasta menos cuota
   * y se traba menos. Sin esto se usa el chat normal, que razona a su manera.
   */
  reasoning?: 'low' | 'medium' | 'high';
  /** Para modelos con razonamiento opcional (GLM, Qwen): false lo apaga. */
  thinking?: boolean;
}

const parserName = (model: string, o: CloudflareModelOptions) =>
  `cloudflare:${model.replace(/^@cf\//, '')}${o.reasoning ? `:${o.reasoning}` : ''}${o.thinking === false ? ':nothink' : ''}`;

interface Ask {
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
  /** Un campo que la respuesta debe traer: sirve para encontrarla si viene después del razonamiento. */
  key: string;
  maxTokens?: number;
}

function chatInput(a: Ask, o: CloudflareModelOptions): Record<string, unknown> {
  const messages = [
    { role: 'system', content: a.system },
    { role: 'user', content: a.user },
  ];
  const max = a.maxTokens ?? 2048;
  if (o.reasoning) {
    return {
      input: messages,
      reasoning: { effort: o.reasoning },
      text: { format: { type: 'json_schema', name: a.schemaName, schema: a.schema } },
      temperature: 0,
      max_output_tokens: max,
    };
  }
  return {
    messages,
    response_format: { type: 'json_schema', json_schema: a.schema },
    temperature: 0,
    max_tokens: max,
    ...(o.thinking === false ? { chat_template_kwargs: { enable_thinking: false } } : {}),
  };
}

const gymAsk = (transcript: string, context: { aliases?: Parameters<typeof gymSystemPrompt>[0] } = {}): Ask => ({
  system: gymSystemPrompt(context.aliases),
  user: transcript,
  schemaName: 'gym_log',
  schema: gymLogJsonSchema(),
  key: 'exercises',
});

interface ChatResult {
  response?: unknown;
  output_text?: string;
  choices?: { message?: { content?: string } }[];
  /** API tipo Responses: el razonamiento y el mensaje vienen como piezas separadas. */
  output?: { type?: string; content?: { text?: string }[] }[];
}

function chatOutput(result: ChatResult | undefined, key = 'exercises'): unknown {
  const message = result?.output
    ?.filter((o) => o.type === 'message')
    .flatMap((o) => o.content ?? [])
    .find((c) => c.text)?.text;
  // Algunos modelos devuelven el objeto ya parseado, otros el texto JSON y otros el JSON después de su razonamiento.
  return parseModelJson(result?.response ?? result?.choices?.[0]?.message?.content ?? result?.output_text ?? message, key);
}

type RestOptions = { accountId: string; apiToken: string; model: string } & CloudflareModelOptions;

async function restRun(opts: RestOptions, a: Ask): Promise<unknown> {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${opts.accountId}/ai/run/${opts.model}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${opts.apiToken}` },
    body: JSON.stringify(chatInput(a, opts)),
  });
  const body = (await res.json()) as { success?: boolean; errors?: { message: string }[]; result?: ChatResult };
  if (!res.ok || !body.success) {
    throw new ProviderError(body.errors?.map((e) => e.message).join('; ') || `HTTP ${res.status}`, res.status);
  }
  return chatOutput(body.result, a.key);
}

/** Cerebro de Workers AI llamado por la API REST (desde Node o desde una Edge Function). */
export function cloudflareParser(opts: RestOptions): GymParser {
  return { name: parserName(opts.model, opts), parseText: (transcript, context) => restRun(opts, gymAsk(transcript, context)) };
}

/** El mismo modelo para cualquier pregunta con respuesta en JSON (el entrenador). */
export function cloudflareBrain(opts: RestOptions): JsonBrain {
  return { name: parserName(opts.model, opts), ask: (input) => restRun(opts, { ...input, maxTokens: 700 }) };
}

/** El mismo cerebro, llamado desde dentro de un Worker con el binding `env.AI`: no necesita claves. */
export function workersAiParser(ai: WorkersAi, model: string, o: CloudflareModelOptions = {}): GymParser {
  return {
    name: parserName(model, o),
    async parseText(transcript, context) {
      return chatOutput((await ai.run(model, chatInput(gymAsk(transcript, context), o))) as ChatResult);
    },
  };
}
