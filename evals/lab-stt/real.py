"""Experimento 3: arma el manifiesto de tus audios reales, con las mismas reglas que run-audio.ts.

  gym-XXX.<ext>   leíste el caso gym-XXX → referencia = su "transcript" en evals/gym/cases.json
  libre-XXX.<ext> + libre-XXX.txt → referencia = el .txt, palabra por palabra

Uso:
  .venv/bin/python real.py [--dir ../audio/gym]
  .venv/bin/python transcribe.py ../audio/gym/manifest.lab.json --models small,large-v3-turbo --vocab data/synth/vocab.json --name real
"""

import argparse
import json
from pathlib import Path

HERE = Path(__file__).parent
EXTS = {".m4a", ".mp3", ".wav", ".ogg", ".flac", ".aac"}


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--dir", type=Path, default=HERE.parent / "audio" / "gym")
    p.add_argument("--cases", type=Path, default=HERE.parent / "gym" / "cases.json")
    args = p.parse_args()

    cases = {c["id"]: c["transcript"] for c in json.loads(args.cases.read_text(encoding="utf-8"))}
    clips, skipped = [], []
    for f in sorted(args.dir.iterdir()):
        if f.suffix.lower() not in EXTS:
            continue
        txt = f.with_suffix(".txt")
        if f.stem in cases:
            reference = cases[f.stem]
        elif txt.exists():
            reference = txt.read_text(encoding="utf-8").strip()
        else:
            skipped.append(f.name)
            continue
        clips.append({"id": f.stem, "file": f.name, "reference": reference})

    for name in skipped:
        print(f"⚠ {name}: no es un caso de cases.json ni tiene .txt; se salta")
    if not clips:
        raise SystemExit(f"No hay audios utilizables en {args.dir}")
    out = args.dir / "manifest.lab.json"
    out.write_text(json.dumps({"source": str(args.dir), "clips": clips}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(clips)} clips → {out}")


if __name__ == "__main__":
    main()
