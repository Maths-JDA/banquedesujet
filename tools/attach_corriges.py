"""Découpe les corrigés APMEP aux coordonnées exactes et les attache aux exercices.

Nécessite : node tools/download_corriges.js et python tools/segment_pdfs.py
Usage : python tools/attach_corriges.py
"""

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import pymupdf as fitz

from segment_pdfs import detect_headers, segment_bounds, write_cropped_pdf

ROOT = Path(__file__).resolve().parent.parent
EX_JSON = ROOT / "exercises.json"
EX_DATA_JS = ROOT / "exercises-data.js"
MANIFEST = ROOT / "corriges" / "manifest.json"
OUT = ROOT / "exos_corriges"


def match_segments(group, headers):
    """Associe les exercices du sujet aux segments du corrigé."""
    if len(group) == len(headers):
        return list(zip(group, headers))

    # Repli lorsque les nombres d'en-têtes diffèrent : numéro + occurrence.
    pairs = []
    corr_occ = Counter()
    for ex in group:
        corr_occ[ex["exerciseNumber"]] += 1
        target = corr_occ[ex["exerciseNumber"]]
        seen = 0
        for h in headers:
            if h["num"] != ex["exerciseNumber"]:
                continue
            seen += 1
            if seen == target:
                pairs.append((ex, h))
                break
    return pairs


def main():
    for stale in OUT.glob("*.pdf"):
        stale.unlink()
    OUT.mkdir(exist_ok=True)

    exercises = json.loads(EX_JSON.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    groups = defaultdict(list)
    for ex in exercises:
        groups[ex["file"]].append(ex)

    matched_groups = 0
    attached = 0
    failed = 0

    for rel_file, group in groups.items():
        year = str(group[0]["year"])
        subject = Path(rel_file).name
        corr_names = manifest.get(year, {}).get(subject, [])
        if not corr_names:
            continue
        matched_groups += 1

        for c, corr_name in enumerate(corr_names):
            corr_rel = f"corriges/{year}/{corr_name}"
            path = ROOT / corr_rel
            try:
                doc = fitz.open(path)
                headers = detect_headers(doc)
                bounds = segment_bounds(headers, doc.page_count, doc[0].rect.height, doc)
            except Exception as exc:
                failed += 1
                print(f"Lecture impossible {corr_rel} : {exc}")
                continue

            for ex, h in match_segments(group, headers):
                bnd = bounds[headers.index(h)]
                suffix = "" if c == 0 else f"_corrige{c + 1}"
                out_rel = f"exos_corriges/{ex['id']}{suffix}.pdf"
                try:
                    write_cropped_pdf(doc, bnd, ROOT / out_rel)
                    if c == 0:
                        ex["corrigePdf"] = out_rel
                        ex["corrigeFullPdf"] = corr_rel
                        attached += 1
                    ex.setdefault("corrigePdfs", []).append(out_rel)
                except Exception as exc:
                    failed += 1
                    print(f"Découpage impossible {out_rel} : {exc}")
            doc.close()

    EX_JSON.write_text(json.dumps(exercises, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    EX_DATA_JS.write_text(
        "window.EXERCISES_DATA = " + json.dumps(exercises, ensure_ascii=False, separators=(",", ":")) + ";",
        encoding="utf-8",
    )
    print(f"{matched_groups} sujets appariés, {attached} exercices avec corrigé, {failed} échecs.")


if __name__ == "__main__":
    main()
