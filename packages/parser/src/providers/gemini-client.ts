import { ProviderError } from '../types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Una llamada a generateContent. Con `schema`, la respuesta viene como JSON con esa forma. */
export async function geminiGenerate(opts: {
  apiKey: string;
  model: string;
  system?: string;
  parts: GeminiPart[];
  schema?: Record<string, unknown>;
}): Promise<string> {
  const res = await fetch(`${BASE}/${opts.model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': opts.apiKey },
    body: JSON.stringify({
      ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
      contents: [{ role: 'user', parts: opts.parts }],
      generationConfig: {
        temperature: 0,
        ...(opts.schema ? { responseMimeType: 'application/json', responseJsonSchema: opts.schema } : {}),
      },
    }),
  });
  const body = (await res.json()) as GeminiResponse;
  if (!res.ok) {
    const retry = body.error?.details?.find((d) => d.retryDelay)?.retryDelay;
    throw new ProviderError(body.error?.message ?? `HTTP ${res.status}`, res.status, retry ? parseFloat(retry) : undefined);
  }
  return body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string; details?: { retryDelay?: string }[] };
}
