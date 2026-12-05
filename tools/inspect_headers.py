"""Inspecte en détail les en-têtes d'un fichier sujet : détectés vs bruts avec positions."""

import re
import sys
import io
from pathlib import Path

import pymupdf as fitz

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from segment_pdfs import detect_headers  # noqa: E402

BROAD_RX = re.compile(r"(?:EXERCICE|EXERCICES|Exercice)\s*(?:N[°o]\s*)?(\d+)", re.I)


def inspect(rel):
    path = ROOT / rel
    doc = fitz.open(path)
    detected = detect_headers(doc)
    print(f"\n=== {rel} ({doc.page_count} pages) ===")
    print("DÉTECTÉS :")
    for h in detected:
        print(f"  ex{h['num']:>2} p{h['page']:>2} y={h['y']:7.1f}  {h['header'][:70]!r}")

    print("OCCURRENCES BRUTES (lignes) :")
    for pno, page in enumerate(doc):
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                text = "".join(span["text"] for span in line["spans"]).strip()
                m = BROAD_RX.match(text)
                if m:
                    x0, y0 = line["bbox"][0], line["bbox"][1]
                    known = any(h["page"] == pno and abs(h["y"] - y0) < 2 and h["num"] == int(m.group(1)) for h in detected)
                    flag = "OK" if known else "MANQUÉ"
                    print(f"  {flag:>7} ex{m.group(1):>2} p{pno:>2} x={x0:6.1f} y={y0:7.1f}  {text[:70]!r}")
    doc.close()


if __name__ == "__main__":
    for rel in sys.argv[1:]:
        inspect(rel)
