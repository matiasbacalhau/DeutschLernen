#!/usr/bin/env python3
"""Genera los audios de una unidad con Piper y la voz de Thorsten (CC0). Solo en Mac: usa afconvert para pasar a AAC.

Uso: python tools/build_audio.py <de_DE-thorsten-medium.onnx> palabras a1.u01 [a1.u02 ...]
Piper (pip install piper-tts, 1.5 o más nuevo) y la voz no van en el repo ni en la CI. La voz es la mediana de
https://huggingface.co/rhasspy/piper-voices (main): la versión vieja y la "high" derivan de una voz con licencia restringida.
Solo sintetiza lo que falta. data/audio.json dice qué audios tiene cada unidad; `palabras` es todo el léxico.
"""
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from piper_tts import PiperVoice

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "audio"
INDEX = ROOT / "data" / "audio.json"


def main(model, units):
    voice = PiperVoice.load(model)
    index = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    AUDIO.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "frase.wav"
        for unit in units:
            out = subprocess.run(["node", ROOT / "tools" / "audio_texts.mjs", unit], check=True, capture_output=True, text=True)
            items = json.loads(out.stdout)
            new = [i for i in items if not (AUDIO / f"{i['id']}.m4a").exists()]
            for item in new:
                with wave.open(str(wav), "wb") as w:
                    voice.synthesize_wav(item["text"], w)
                target = AUDIO / f"{item['id']}.m4a"
                subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", "--no-filler", wav, target], check=True)
            index[unit] = sorted(i["id"] for i in items)
            print(f"{unit}: {len(items)} frases, {len(new)} audios nuevos")
    INDEX.write_text(json.dumps(dict(sorted(index.items())), separators=(",", ":")) + "\n")
    # Un audio que ya no usa ninguna unidad (la frase cambió) se borra.
    used = {i for ids in index.values() for i in ids}
    for f in AUDIO.glob("*.m4a"):
        if f.stem not in used:
            f.unlink()


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
