"""Proceso de Whisper para la app del laboratorio (evals/src/lab-app).

Habla por stdin/stdout, un JSON por línea. Mantiene los modelos cargados entre pedidos,
para que solo el primero de cada modelo pague el tiempo de carga.

  → {"id": 1, "op": "transcribe", "path": "...", "model": "small", "prompt": "", "beam_size": 5, "vad": true}
  ← {"id": 1, "ok": true, "text": "...", "audio_s": 4.2, "seconds": 1.1, "load_s": 0.0}

  → {"id": 2, "op": "convert", "path": "in.webm", "out": "out.ogg"}   (a Ogg/Opus, sin ffmpeg)
  ← {"id": 2, "ok": true}

Cualquier error vuelve como {"id", "ok": false, "error"}; el proceso sigue vivo.
"""

import json
import sys
import time
import traceback

import av
from faster_whisper import WhisperModel

MODELS: dict[str, WhisperModel] = {}


def model(name: str) -> tuple[WhisperModel, float]:
    if name in MODELS:
        return MODELS[name], 0.0
    t = time.perf_counter()
    MODELS[name] = WhisperModel(name, device="cpu", compute_type="int8")
    return MODELS[name], time.perf_counter() - t


def transcribe(req: dict) -> dict:
    m, load_s = model(req["model"])
    t = time.perf_counter()
    segments, info = m.transcribe(
        req["path"],
        language="es",
        beam_size=req.get("beam_size", 5),
        vad_filter=req.get("vad", True),
        initial_prompt=req.get("prompt") or None,
    )
    text = " ".join(s.text.strip() for s in segments).strip()  # el generador decodifica aquí
    return {"text": text, "audio_s": round(info.duration, 3), "seconds": round(time.perf_counter() - t, 3), "load_s": round(load_s, 3)}


def convert(req: dict) -> dict:
    with av.open(req["path"]) as src, av.open(req["out"], "w", format="ogg") as dst:
        out = dst.add_stream("libopus", rate=48000)
        out.layout = "mono"
        resampler = av.AudioResampler(format="s16", layout="mono", rate=48000)
        for frame in src.decode(audio=0):
            for f in resampler.resample(frame):
                for packet in out.encode(f):
                    dst.mux(packet)
        for f in resampler.resample(None):
            for packet in out.encode(f):
                dst.mux(packet)
        for packet in out.encode(None):
            dst.mux(packet)
    return {}


OPS = {"transcribe": transcribe, "convert": convert}


def main() -> None:
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        if not line.strip():
            continue
        req = json.loads(line)
        try:
            res = {"id": req["id"], "ok": True, **OPS[req["op"]](req)}
        except Exception as e:  # el error viaja al servidor; el proceso no muere
            traceback.print_exc(file=sys.stderr)
            res = {"id": req.get("id"), "ok": False, "error": f"{type(e).__name__}: {e}"}
        print(json.dumps(res, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
