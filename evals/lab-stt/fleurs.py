"""Experimento 1: baja un subconjunto fijo de FLEURS (español latinoamericano, split test).

Sirve para calibrar la regla de medir: con audio limpio y una referencia conocida,
el WER de cada modelo debe salir en el orden publicado. Si no, el error está en
nuestra medición, no en el modelo.

Reproducible: misma revisión del dataset + misma semilla = mismos clips.
Escribe data/fleurs/<id>.wav y data/fleurs/manifest.json.
"""

import csv
import io
import json
import random
import tarfile
import urllib.request
from pathlib import Path

REVISION = "70bb2e84b976b7e960aa89f1c648e09c59f894dd"  # commit de google/fleurs (CC-BY-4.0)
LANG = "es_419"
SPLIT = "test"
N_CLIPS = 100
SEED = 0

BASE = f"https://huggingface.co/datasets/google/fleurs/resolve/{REVISION}/data/{LANG}"
OUT = Path(__file__).parent / "data" / "fleurs"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    with urllib.request.urlopen(f"{BASE}/{SPLIT}.tsv") as r:
        text = r.read().decode("utf-8")
    rows = list(csv.reader(io.StringIO(text), delimiter="\t", quoting=csv.QUOTE_NONE))

    # Una grabación por frase: FLEURS repite cada frase con varias voces, y queremos 100 frases distintas.
    by_sentence: dict[str, list[list[str]]] = {}
    for row in rows:
        by_sentence.setdefault(row[0], []).append(row)
    rng = random.Random(SEED)
    sentence_ids = rng.sample(sorted(by_sentence), N_CLIPS)
    chosen = {}
    for sid in sentence_ids:
        row = rng.choice(sorted(by_sentence[sid], key=lambda r: r[1]))
        chosen[row[1]] = {
            "id": f"fleurs-{sid}",
            "file": f"{sid}.wav",
            "reference": row[2],  # transcripción original, con cifras y puntuación; wer.ts normaliza
            "gender": row[6],
            "samples": int(row[5]),
        }

    # El tar pesa ~580 MB: se lee en streaming y solo se guardan los clips elegidos.
    pending = set(chosen)
    with urllib.request.urlopen(f"{BASE}/audio/{SPLIT}.tar.gz") as r:
        with tarfile.open(fileobj=r, mode="r|gz") as tar:
            for member in tar:
                name = Path(member.name).name
                if name not in pending:
                    continue
                data = tar.extractfile(member)
                assert data is not None
                (OUT / chosen[name]["file"]).write_bytes(data.read())
                pending.remove(name)
                if not pending:
                    break
    if pending:
        raise SystemExit(f"Faltaron {len(pending)} clips en el tar: {sorted(pending)[:3]}...")

    manifest = {
        "dataset": "google/fleurs",
        "revision": REVISION,
        "lang": LANG,
        "split": SPLIT,
        "seed": SEED,
        "clips": sorted(chosen.values(), key=lambda c: c["id"]),
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    total_s = sum(c["samples"] for c in chosen.values()) / 16000
    print(f"{len(chosen)} clips, {total_s / 60:.1f} min de audio en {OUT}")


if __name__ == "__main__":
    main()
