"""Segmente les sujets par exercice au moyen des coordonnées du texte.

Contrairement à l'ancien découpage par pages, chaque PDF d'exercice est rogné
à la hauteur exacte de l'énoncé : plus de chevauchement ni de texte tronqué.
Les sujets « Année ... » (plusieurs sujets dans un seul PDF) produisent des
identifiants uniques par occurrence.

Usage : python tools/segment_pdfs.py
"""

import json
import os
import re
from collections import Counter
from pathlib import Path

import pymupdf as fitz

ROOT = Path(__file__).resolve().parent.parent
SUJETS = ROOT / "sujets"
OUT = ROOT / "exos"
EX_JSON = ROOT / "exercises.json"
EX_DATA_JS = ROOT / "exercises-data.js"

HEADER_RX = re.compile(r"^\s*(?:EXERCICE|Exercice)\s*(?:N°\s*)?(\d+)", re.I)

CHAPTER_RULES = [
    ("Suites numériques et récurrence", [r"\bsuite\b", r"\bu_n\b", r"\bv_n\b", r"\brécurrence\b", r"\bconvergence\b", r"\bconvergente\b", r"\bdivergente\b", r"\bmajorée\b", r"\bminorée\b", r"\bgéométrique\b", r"\barithmétique\b", r"\bmonotone\b", r"\braison\b"]),
    ("Dérivation et convexité", [r"\bdérivée\b", r"\bdérivable\b", r"\bvariation\b", r"\btangente\b", r"\bconvexité\b", r"\bconvexe\b", r"\bconcave\b", r"\binflexion\b", r"\bvaleurs intermédiaires\b", r"\bcontinuité\b", r"\bcontinue\b", r"\basymptote\b", r"\bextremum\b", r"\bmaximum\b", r"\bminimum\b"]),
    ("Logarithme népérien", [r"\blogarithme\b", r"\bln\s*\(", r"\bexponentielle\b", r"\bexp\s*\("]),
    ("Primitives et intégrales", [r"\bprimitive\b", r"\bintégrale\b", r"\bintégration\b", r"\béquation différentielle\b", r"\béquations différentielles\b", r"\baires?\b", r"\bencadrement d'aire\b"]),
    ("Loi binomiale et loi des grands nombres", [r"\bprobabilité\b", r"\bprobabilités\b", r"\barbre pondéré\b", r"\bconditionnelle\b", r"\bvariable aléatoire\b", r"\bespérance\b", r"\bvariance\b", r"\bécart-type\b", r"\bloi binomiale\b", r"\bbernoulli\b", r"\bloi des grands nombres\b", r"\btchebychev\b", r"\bbienaymé\b", r"\bindépendant"]),
    ("Géométrie dans l'espace", [r"\bespace\b", r"\bvecteur\b", r"\borthogonal", r"\bproduit scalaire\b", r"\bplan\b", r"\breprésentation paramétrique\b", r"\béquation cartésienne\b", r"\bprojeté orthogonal\b", r"\btétraèdre\b", r"\bcube\b", r"\bpavé\b", r"\bcoplanaires\b", r"\bnormal\b"]),
    ("Algorithmique et Python", [r"\bpython\b", r"\balgorithme\b", r"\bdef\s+[a-z_]", r"\bwhile\b", r"\breturn\b"]),
]


def detect_headers(doc):
    """Renvoie les en-têtes d'exercice : (numéro, page, y, texte)."""
    found = []
    for pno, page in enumerate(doc):
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                text = "".join(span["text"] for span in line["spans"]).strip()
                m = HEADER_RX.match(text)
                if m and line["bbox"][0] < 160:
                    found.append({
                        "num": int(m.group(1)),
                        "page": pno,
                        "y": line["bbox"][1],
                        "header": re.sub(r"\s+", " ", text)[:120],
                    })
    return found


def segment_bounds(headers, total_pages, page_height, doc=None):
    """Délimite chaque segment : (début page/y, fin page/y).

    La frontière est placée à 0,5 pt au-dessus de l'en-tête suivant :
    assez près pour inclure la dernière ligne de l'exercice précédent
    (même lorsque sa boîte est haute, ex. un numéro de question sur une
    formule), sans jamais inclure l'en-tête de l'exercice suivant.
    """
    bounds = []
    for i, h in enumerate(headers):
        start = (h["page"], max(0.0, h["y"] - 1))
        if i + 1 < len(headers):
            nxt = headers[i + 1]
            end = (nxt["page"], max(0.0, nxt["y"] - 0.5))
        else:
            end = (total_pages - 1, page_height)
        bounds.append((start, end))
    return bounds


def segment_text(doc, bounds):
    (sp, sy), (ep, ey) = bounds
    parts = []
    for pno in range(sp, ep + 1):
        page = doc[pno]
        rect = fitz.Rect(0, sy if pno == sp else 0, page.rect.width, ey if pno == ep else page.rect.height)
        if rect.height > 2:
            parts.append(page.get_textbox(rect).strip())
    return "\n".join(p for p in parts if p)


def write_cropped_pdf(src, bounds, dest):
    (sp, sy), (ep, ey) = bounds
    out = fitz.open()
    for pno in range(sp, ep + 1):
        out.insert_pdf(src, from_page=pno, to_page=pno)
        page = out[-1]
        top = sy if pno == sp else 0.0
        bottom = ey if pno == ep else page.rect.height
        if top > 0.5 or bottom < page.rect.height - 0.5:
            page.set_cropbox(fitz.Rect(0, top, page.rect.width, bottom))
    out.save(dest, garbage=3, deflate=True)
    out.close()


def chapters_for(text):
    scores = []
    for name, patterns in CHAPTER_RULES:
        hits = sum(len(re.findall(p, text, re.I)) for p in patterns)
        if hits:
            scores.append((name, hits))
    scores.sort(key=lambda x: -x[1])
    return [name for name, _ in scores] or ["Autre / Transversal"]


def difficulty_for(text, points):
    score = 2
    if points is not None:
        score += 1 if points <= 4 else (2 if points <= 5.5 else 3)
    subq = len(re.findall(r"(?:^|\n)\s*(?:\d+\.|[a-z]\))", text))
    if subq >= 10:
        score += 2
    elif subq >= 6:
        score += 1
    if re.search(r"\bPartie\s+[B-D]\b", text, re.I):
        score += 1
    if len(re.findall(r"\b(démontrer|justifier|en déduire|conjecturer|montrer que)\b", text, re.I)) >= 5:
        score += 1
    return ("Facile" if score <= 2 else "Difficile" if score >= 5 else "Moyen"), subq


def points_for(header, text):
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*points?", header + "\n" + text[:200], re.I)
    return float(m.group(1).replace(",", ".")) if m else None


def center_for(filename):
    f = filename.lower()
    rules = [
        (r"metropole|metro", "Métropole"),
        (r"amerique_?du_?nord|amerique_?n|ame_rique_?n", "Amérique du Nord"),
        (r"ameri_?du_?sud|amerique_?sud|ame_du_sud|am_du_sud", "Amérique du Sud"),
        (r"asie", "Asie"),
        (r"polynesie", "Polynésie"),
        (r"etranger|centres_?etrangers", "Centres étrangers"),
        (r"caledonie", "Nouvelle-Calédonie"),
        (r"reunion", "La Réunion"),
        (r"madagascar", "Madagascar"),
        (r"antilles", "Antilles-Guyane"),
        (r"suede", "Suède"),
        (r"epreuve_0|exercices_0|annee_", "Sujet 0 / Année"),
    ]
    for pattern, label in rules:
        if re.search(pattern, f):
            return label
    return "Autre"


def main():
    for stale in OUT.glob("*.pdf"):
        stale.unlink()
    OUT.mkdir(exist_ok=True)

    exercises = []
    files = sorted(p for p in SUJETS.glob("*/*.pdf") if re.fullmatch(r"\d{4}", p.parent.name))
    for path in files:
        year = int(path.parent.name)
        stem = path.stem
        doc = fitz.open(path)
        headers = detect_headers(doc)
        if not headers:
            print(f"Attention : aucun exercice détecté dans {path}")
            doc.close()
            continue
        bounds = segment_bounds(headers, doc.page_count, doc[0].rect.height, doc)
        occurrences = Counter()
        center = center_for(stem)

        for h, bnd in zip(headers, bounds):
            occurrences[h["num"]] += 1
            occ = occurrences[h["num"]]
            suffix = "" if sum(1 for x in headers if x["num"] == h["num"]) == 1 else f"_{occ}"
            ex_id = f"{year}_{stem}_ex{h['num']}{suffix}"
            text = segment_text(doc, bnd)
            points = points_for(h["header"], text)
            chapters = chapters_for(text)
            difficulty, question_count = difficulty_for(text, points)
            write_cropped_pdf(doc, bnd, OUT / f"{ex_id}.pdf")

            exercises.append({
                "id": ex_id,
                "year": year,
                "file": f"sujets/{year}/{path.name}",
                "exerciseNumber": h["num"],
                "occurrence": occ,
                "center": center,
                "header": h["header"],
                "points": points,
                "primaryChapter": chapters[0],
                "chapters": chapters,
                "difficulty": difficulty,
                "questionCount": question_count,
                "excerpt": re.sub(r"\s+", " ", text)[:240] + "...",
                "text": text,
                "exoPdf": f"exos/{ex_id}.pdf",
            })
        doc.close()

    EX_JSON.write_text(json.dumps(exercises, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    EX_DATA_JS.write_text(
        "window.EXERCISES_DATA = " + json.dumps(exercises, ensure_ascii=False, separators=(",", ":")) + ";",
        encoding="utf-8",
    )
    print(f"{len(exercises)} exercices segmentés depuis {len(files)} sujets.")


if __name__ == "__main__":
    main()
