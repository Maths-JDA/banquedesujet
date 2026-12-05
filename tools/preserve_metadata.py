"""Sauvegarde les métadonnées enrichies (titres, résumés) avant régénération.

Usage : python tools/preserve_metadata.py save   |   python tools/preserve_metadata.py restore
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EX = ROOT / "exercises.json"
SAVED = ROOT / "tools" / "metadata_saved.json"
EX_DATA_JS = ROOT / "exercises-data.js"
FIELDS = ("title", "summary")


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "save"
    data = json.loads(EX.read_text(encoding="utf-8"))

    if mode == "save":
        saved = {ex["id"]: {k: ex[k] for k in FIELDS if k in ex} for ex in data}
        SAVED.write_text(json.dumps(saved, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{len(saved)} métadonnées sauvegardées dans {SAVED.relative_to(ROOT)}")
    elif mode == "restore":
        saved = json.loads(SAVED.read_text(encoding="utf-8"))
        restored = 0
        for ex in data:
            meta = saved.get(ex["id"])
            if meta:
                for k, v in meta.items():
                    ex[k] = v
                restored += 1
        EX.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        EX_DATA_JS.write_text(
            "window.EXERCISES_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";",
            encoding="utf-8",
        )
        print(f"{restored} métadonnées restaurées")
    else:
        print("Usage : python tools/preserve_metadata.py save|restore")


if __name__ == "__main__":
    main()
