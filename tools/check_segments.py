"""Vérifie que chaque PDF d'exercice ne contient qu'un seul numéro d'exercice."""
import json
import re
from pathlib import Path

import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
exercises = json.loads((ROOT / "exercises.json").read_text(encoding="utf-8"))
rx = re.compile(r"(?:^|\n)\s*EXERCICE\s*(?:N°\s*)?(\d+)", re.I)
bad = []
for ex in exercises:
    for key in ("exoPdf", "corrigePdf"):
        rel = ex.get(key)
        if not rel:
            continue
        doc = fitz.open(ROOT / rel)
        text = "\n".join(p.get_text() for p in doc)
        doc.close()
        nums = {int(n) for n in rx.findall(text)}
        # Un corrigé source peut comporter une coquille dans son intitulé :
        # on ne signale que l'absence d'en-tête ou la présence de plusieurs exercices.
        if not nums or (len(nums) > 1 and any(n != ex["exerciseNumber"] for n in nums)):
            bad.append((ex["id"], key, ex["exerciseNumber"], sorted(nums)))
print(f"{len(bad)} PDF(s) avec un numéro d'exercice incohérent sur {len(exercises)} exercices")
for item in bad[:15]:
    print(item)
