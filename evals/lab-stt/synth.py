"""Experimento 2: convierte los 38 casos de evals/gym/cases.json en audio con Piper (voces de México).

Para qué sirve: probar si el vocabulario en el initial_prompt ayuda a escribir bien los
términos de gym (RDL, hip thrust, press francés...).
Para qué NO sirve: estimar cuánto acierta el oído con tu voz en el gym. La voz sintética
es limpia, sin ruido y sin acento real; eso solo lo miden tus audios (experimento 3).

Escribe data/synth/<caso>@<voz>.wav y data/synth/manifest.json.
"""

import json
import urllib.request
import wave
from pathlib import Path

from piper import PiperVoice

REVISION = "e7229f7d33a10e145e109b886d661984201ac3c4"  # commit de rhasspy/piper-voices
VOICES = {
    "ald": "es/es_MX/ald/medium/es_MX-ald-medium",
    "claude": "es/es_MX/claude/high/es_MX-claude-high",
}
HERE = Path(__file__).parent
CASES = HERE.parent / "gym" / "cases.json"
OUT = HERE / "data" / "synth"
VOICE_DIR = HERE / "data" / "voices"


def fetch(rel: str) -> Path:
    dest = VOICE_DIR / Path(rel).name
    if not dest.exists():
        url = f"https://huggingface.co/rhasspy/piper-voices/resolve/{REVISION}/{rel}"
        with urllib.request.urlopen(url) as r:
            dest.write_bytes(r.read())
    return dest


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    cases = json.loads(CASES.read_text(encoding="utf-8"))

    clips = []
    for voice_name, rel in VOICES.items():
        model = fetch(f"{rel}.onnx")
        fetch(f"{rel}.onnx.json")
        voice = PiperVoice.load(model)
        for case in cases:
            name = f"{case['id']}@{voice_name}.wav"
            with wave.open(str(OUT / name), "wb") as wav:
                voice.synthesize_wav(case["transcript"], wav)
            clips.append({"id": f"{case['id']}@{voice_name}", "file": name, "reference": case["transcript"]})

    manifest = {"source": "evals/gym/cases.json", "tts": "piper", "revision": REVISION, "voices": VOICES, "clips": clips}
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(clips)} clips en {OUT}")


if __name__ == "__main__":
    main()
