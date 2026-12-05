"""Détecte les lignes de texte coupées par les limites de rognage des exercices.

Pour chaque exercice, on vérifie si une ligne de texte du PDF source traverse
la frontière basse (ey) du segment : cela signifie que le crop coupe du texte.

Usage : python tools/check_cut_lines.py
"""

import json
import re
import sys
import io
from pathlib import Path

import pymupdf as fitz

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from segment_pdfs import detect_headers, segment_bounds  # noqa: E402

EX = json.loads((ROOT / "exercises.json").read_text(encoding="utf-8"))


def main():
    cut_issues = []
    truncated_text = []

    for ex in EX:
        src = ROOT / ex["file"]
        if not src.exists():
            continue
        doc = fitz.open(src)
        headers = detect_headers(doc)
        bounds = segment_bounds(headers, doc.page_count, doc[0].rect.height, doc)
        # retrouver l'index de cet exercice
        idx = None
        for i, h in enumerate(headers):
            if h["num"] == ex["exerciseNumber"] and h["page"] >= 0:
                # heuristique : correspondance par page approximative
                idx = i
                break
        if idx is None:
            doc.close()
            continue

        (sp, sy), (ep, ey) = bounds[idx]

        # Vérifier les lignes qui traversent la frontière basse sur la page de fin
        if ep < doc.page_count:
            page = doc[ep]
            for block in page.get_text("dict")["blocks"]:
                for line in block.get("lines", []):
                    y0, y1 = line["bbox"][1], line["bbox"][3]
                    # Une ligne qui commence avant ey et finit après ey est coupée
                    if y0 < ey < y1:
                        text = "".join(s["text"] for s in line["spans"]).strip()
                        cut_issues.append((ex["id"], ep, round(y0, 1), round(ey, 1), round(y1, 1), text[:60]))

        doc.close()

        # Texte se terminant abruptement (pas de ponctuation finale)
        t = ex.get("text", "").rstrip()
        if t and t[-1] not in ".!?):;,}”’\"'":
            truncated_text.append((ex["id"], t[-60:]))

    print(f"Lignes coupées par le crop : {len(cut_issues)}")
    for item in cut_issues[:30]:
        print("  ", item)
    print(f"\nTextes se terminant abruptement : {len(truncated_text)}")
    for item in truncated_text[:20]:
        print("  ", item)


if __name__ == "__main__":
    main()
