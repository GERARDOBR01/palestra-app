// Cliente del proceso de Whisper (evals/lab-stt/worker.py): un JSON por línea en cada sentido.
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

export interface TranscribeResult {
  text: string;
  audio_s: number;
  seconds: number;
  load_s: number;
}

type Pending = { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void };

export class WhisperWorker {
  private proc: ChildProcessWithoutNullStreams;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  readonly ready: Promise<void>;

  constructor(labDir: string) {
    const python =
      process.platform === 'win32' ? join(labDir, '.venv', 'Scripts', 'python.exe') : join(labDir, '.venv', 'bin', 'python');
    if (!existsSync(python)) {
      throw new Error(`No encuentro ${python}. Crea el entorno: ver evals/lab-stt/README.md ("Cómo correrlo").`);
    }
    this.proc = spawn(python, [join(labDir, 'worker.py')], { cwd: labDir });
    this.proc.stderr.on('data', (d: Buffer) => {
      const line = d.toString().trim();
      if (line && !/warn/i.test(line)) console.error(`[whisper] ${line}`);
    });
    let markReady!: () => void;
    this.ready = new Promise((r) => (markReady = r));
    createInterface({ input: this.proc.stdout }).on('line', (line) => {
      const msg = JSON.parse(line) as Record<string, unknown>;
      if (msg.ready) return markReady();
      const p = this.pending.get(msg.id as number);
      if (!p) return;
      this.pending.delete(msg.id as number);
      if (msg.ok) p.resolve(msg);
      else p.reject(new Error(String(msg.error)));
    });
    this.proc.on('exit', (code) => {
      const err = new Error(`El proceso de Whisper terminó (código ${code})`);
      for (const p of this.pending.values()) p.reject(err);
      this.pending.clear();
    });
  }

  private call(op: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.proc.stdin.write(`${JSON.stringify({ id, op, ...args })}\n`);
    });
  }

  async transcribe(path: string, model: string, prompt: string): Promise<TranscribeResult> {
    const r = await this.call('transcribe', { path, model, prompt, beam_size: 5, vad: true });
    return { text: String(r.text), audio_s: Number(r.audio_s), seconds: Number(r.seconds), load_s: Number(r.load_s) };
  }

  async convert(path: string, out: string): Promise<void> {
    await this.call('convert', { path, out });
  }

  stop(): void {
    this.proc.kill();
  }
}
