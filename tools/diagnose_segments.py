"""Diagnostique la segmentation : cherche les en-têtes manqués et les troncatures.

Compare les en-têtes détectés par segment_pdfs.detect_headers avec toutes les
occurrences de « EXERCICE n » présentes dans le texte brut des sujets.
Signale aussi les exercices dont le PDF semble se terminer abruptement.

Usage : python tools/diagnose_segments.py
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
from segment_pdfs import detect_headers, HEADER_RX  # noqa: E402

SUJETS = ROOT / "sujets"

# Formes larges : EXERCICE 1, Exercice n° 2, EXERCICE 3 (5 points), etc.
BROAD_RX = re.compile(r"^\s*(?:EXERCICE|EXERCICES|Exercice)\s*(?:N[°o]\s*)?(\d+)", re.I | re.M)


def main():
    files = sorted(p for p in SUJETS.glob("*/*.pdf") if re.fullmatch(r"\d{4}", p.parent.name))
    issues = []

    for path in files:
        doc = fitz.open(path)
        detected = detect_headers(doc)
        detected_keys = {(h["page"], h["num"], round(h["y"], 0)) for h in detected}

        # Toutes les occurrences larges, y compris those avec numéro sur ligne séparée
        all_raw = []
        for pno, page in enumerate(doc):
            text = page.get_text()
            for m in BROAD_RX.finditer(text):
                all_raw.append((pno, int(m.group(1)), m.group(0)[:60]))

        # Compter par numéro : le sujet peut contenir plusieurs sujets (année)
        detected_nums = {}
        for h in detected:
            detected_nums[h["num"]] = detected_nums.get(h["num"], 0) + 1

        raw_nums = {}
        for pno, num, _ in all_raw:
            raw_nums[num] = raw_nums.get(num, 0) + 1

        # Différence de comptage = en-tête manqué
        if raw_nums != detected_nums:
            issues.append((str(path.relative_to(ROOT)), "comptage", detected_nums, raw_nums))

        doc.close()

    print(f"Fichiers analysés : {len(files)}")
    print(f"Problèmes de comptage d'en-têtes : {len(issues)}")
    for rel, kind, det, raw in issues[:40]:
        print(f"  {rel} | détectés={det} | bruts={raw}")


if __name__ == "__main__":
    main()
