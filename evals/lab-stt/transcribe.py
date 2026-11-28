"""Transcribe un conjunto de clips con faster-whisper local y guarda las hipótesis.

Solo transcribe: el WER lo calcula evals/src/score-lab.ts con el mismo wer.ts que usa
el banco de audio. Una sola regla de medir para todo.

Uso:
  .venv/bin/python transcribe.py data/fleurs/manifest.json --models tiny,base,small,large-v3-turbo
  .venv/bin/python transcribe.py data/synth/manifest.json --models large-v3-turbo --vocab data/vocab.json

El manifiesto es {"clips": [{"id", "file", "reference"}]}; "file" es relativo al manifiesto.
--vocab apunta a {"variantes": {"A": "", "B": "...", ...}}: cada texto va como initial_prompt.
Sin --vocab se corre una sola variante, "-" (sin prompt).
"""

import argparse
import json
import platform
import time
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

from faster_whisper import WhisperModel

RESULTS = Path(__file__).resolve().parents[1] / "results"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("manifest", type=Path)
    p.add_argument("--models", default="large-v3-turbo")
    p.add_argument("--vocab", type=Path, help="JSON con las variantes de initial_prompt")
    p.add_argument("--variants", help="solo estas variantes, separadas por coma")
    p.add_argument("--compute-type", default="int8")
    p.add_argument("--beam-size", type=int, default=5)
    p.add_argument("--no-vad", action="store_true", help="sin filtro de voz (Cloudflare lo usa activado)")
    p.add_argument("--name", help="sufijo del archivo de resultados")
    args = p.parse_args()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    base_dir = args.manifest.parent
    clips = manifest["clips"]

    variants: dict[str, str] = {"-": ""}
    if args.vocab:
        variants = json.loads(args.vocab.read_text(encoding="utf-8"))["variantes"]
    if args.variants:
        keep = args.variants.split(",")
        variants = {k: v for k, v in variants.items() if k in keep}

    rows = []
    for model_name in args.models.split(","):
        t0 = time.perf_counter()
        model = WhisperModel(model_name, device="cpu", compute_type=args.compute_type)
        load_s = time.perf_counter() - t0
        print(f"[{model_name}] cargado en {load_s:.1f}s")
        for variant, prompt in variants.items():
            audio_s = proc_s = 0.0
            for clip in clips:
                t = time.perf_counter()
                segments, info = model.transcribe(
                    str(base_dir / clip["file"]),
                    language="es",
                    beam_size=args.beam_size,
                    vad_filter=not args.no_vad,
                    initial_prompt=prompt or None,
                )
                hypothesis = " ".join(s.text.strip() for s in segments).strip()  # generador: aquí se decodifica
                seconds = time.perf_counter() - t
                audio_s += info.duration
                proc_s += seconds
                rows.append({
                    "id": clip["id"],
                    "model": model_name,
                    "variant": variant,
                    "reference": clip["reference"],
                    "hypothesis": hypothesis,
                    "audio_s": round(info.duration, 3),
                    "seconds": round(seconds, 3),
                })
            print(f"[{model_name} / {variant}] {len(clips)} clips, RTF {proc_s / audio_s:.3f}")
        del model

    RESULTS.mkdir(exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    out = RESULTS / f"lab-{args.name or args.manifest.parent.name}-{stamp}.json"
    out.write_text(json.dumps({
        "manifest": str(args.manifest),
        "settings": {
            "compute_type": args.compute_type,
            "beam_size": args.beam_size,
            "vad_filter": not args.no_vad,
            "language": "es",
            "faster_whisper": version("faster-whisper"),
            "ctranslate2": version("ctranslate2"),
            "cpu": platform.processor() or platform.machine(),
        },
        "variants": variants,
        "rows": rows,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"→ {out}")


if __name__ == "__main__":
    main()
